"use server";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { audit } from "@/lib/audit";
import { lineAmounts, sumLines } from "@/lib/calc";

const payloadZ = z.object({
  id: z.number().int().nullable(),
  type: z.enum(["sale", "purchase", "quote"]),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "날짜 형식이 잘못되었습니다."),
  partnerId: z.number().int().positive("거래처를 선택하세요."),
  warehouseId: z.number().int().nullable(),
  vatMode: z.enum(["separate", "included", "none"]),
  memo: z.string().max(500).nullable(),
  sourceId: z.number().int().nullable().optional(),
  lines: z.array(z.object({
    itemId: z.number().int().positive(),
    qty: z.number().refine((n) => n !== 0, "수량이 0인 줄이 있습니다."),
    unitPrice: z.number().min(0, "단가는 0 이상이어야 합니다."),
    memo: z.string().max(200).nullable(),
  })).min(1, "품목을 1개 이상 입력하세요.").max(300),
  payment: z.object({ amount: z.number(), method: z.enum(["cash", "bank", "card", "bill", "etc"]) }).nullable(),
});
export type VoucherPayload = z.infer<typeof payloadZ>;
export type SaveResult = { ok: true; id: number; no: string } | { ok: false; error: string };

const PREFIX = { sale: "S", purchase: "P", quote: "Q" } as const;

export async function saveVoucher(input: VoucherPayload): Promise<SaveResult> {
  const s = await requireSession();
  const parsed = payloadZ.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "입력값 오류" };
  const v = parsed.data;
  const perm = v.type === "purchase" ? "voucher.purchase" : "voucher.sale";
  if (!can(s.role, perm)) return { ok: false, error: "이 전표를 입력할 권한이 없습니다." };

  try {
    const result = await db.transaction(async (tx) => {
      const partner = await tx.query.partners.findFirst({ where: eq(schema.partners.id, v.partnerId) });
      if (!partner) throw new Error("거래처가 없습니다.");
      const itemRows = await tx.select().from(schema.items).where(inArray(schema.items.id, [...new Set(v.lines.map((l) => l.itemId))]));
      const items = new Map(itemRows.map((i) => [i.id, i]));

      // 서버에서 금액을 다시 계산 (화면 값은 믿지 않음)
      const lines = v.lines.map((l, i) => {
        const it = items.get(l.itemId);
        if (!it) throw new Error(`${i + 1}번째 줄 품목을 찾을 수 없습니다.`);
        const a = lineAmounts(l.qty, l.unitPrice, v.vatMode, it.taxFree);
        return {
          lineNo: i + 1, itemId: it.id, itemName: it.name, spec: it.spec, unit: it.unit,
          qty: l.qty, unitPrice: l.unitPrice, supply: a.supply, vat: a.vat,
          unitCost: v.type === "purchase" ? (v.vatMode === "included" ? Math.round(l.unitPrice / 1.1) : l.unitPrice) : it.purchasePrice,
          memo: l.memo,
        };
      });
      const t = sumLines(lines);
      const costAmount = lines.reduce((s2, l) => s2 + Math.round(l.unitCost * l.qty), 0);
      const header = {
        type: v.type, date: v.date, partnerId: v.partnerId, warehouseId: v.warehouseId, vatMode: v.vatMode,
        supplyAmount: t.supply, vatAmount: t.vat, totalAmount: t.total, costAmount,
        salesRepId: partner.salesRepId, memo: v.memo, sourceId: v.sourceId ?? null,
      };

      let id = v.id;
      let no: string;
      if (id) {
        const before = await tx.query.vouchers.findFirst({ where: and(eq(schema.vouchers.id, id), isNull(schema.vouchers.deletedAt)) });
        if (!before) throw new Error("전표가 없거나 삭제되었습니다.");
        if (before.type !== v.type) throw new Error("전표 종류는 바꿀 수 없습니다.");
        const beforeLines = await tx.select().from(schema.voucherLines).where(eq(schema.voucherLines.voucherId, id));
        await tx.update(schema.vouchers).set({ ...header, updatedAt: new Date() }).where(eq(schema.vouchers.id, id));
        await tx.delete(schema.voucherLines).where(eq(schema.voucherLines.voucherId, id));
        no = before.no;
        await audit(s.uid, "update", "voucher", id, { before: { ...before, lines: beforeLines } });
      } else {
        // 같은 날 같은 종류 전표번호를 차례로 (동시 입력해도 겹치지 않게 잠금)
        await tx.execute(sql`select pg_advisory_xact_lock(hashtext('voucher-no'))`);
        const prefix = `${PREFIX[v.type]}-${v.date.replace(/-/g, "")}-`;
        const [r] = (await tx.execute<{ n: number }>(sql`
          select coalesce(max(substring(no from ${prefix.length + 1})::int), 0) + 1 as n
          from vouchers where no like ${prefix + "%"}`)).rows;
        no = prefix + String(r.n).padStart(3, "0");
        const [row] = await tx.insert(schema.vouchers).values({ ...header, no, userId: s.uid }).returning({ id: schema.vouchers.id });
        id = row.id;
        await audit(s.uid, "create", "voucher", id, { no, total: t.total });
      }
      await tx.insert(schema.voucherLines).values(lines.map((l) => ({ ...l, voucherId: id! })));

      // 동시 입금/지급
      const pay = v.type === "quote" ? null : v.payment;
      const existing = await tx.select().from(schema.payments)
        .where(and(eq(schema.payments.voucherId, id), isNull(schema.payments.deletedAt)));
      if (pay && pay.amount !== 0) {
        const row = {
          date: v.date, partnerId: v.partnerId, direction: (v.type === "sale" ? "in" : "out") as "in" | "out",
          method: pay.method, amount: pay.amount, voucherId: id, userId: s.uid, memo: `${no} 동시${v.type === "sale" ? "입금" : "지급"}`,
        };
        if (existing[0]) await tx.update(schema.payments).set({ ...row, updatedAt: new Date() }).where(eq(schema.payments.id, existing[0].id));
        else await tx.insert(schema.payments).values(row);
      } else if (existing.length) {
        await tx.update(schema.payments).set({ deletedAt: new Date() }).where(eq(schema.payments.voucherId, id));
      }

      // 매입: 품목의 '최근 입고원가' 갱신 (이 전표가 그 품목의 가장 최근 매입일 때만)
      if (v.type === "purchase") {
        for (const l of lines) {
          if (l.qty <= 0 || l.unitCost <= 0) continue;
          const [latest] = (await tx.execute<{ id: number }>(sql`
            select v.id from voucher_lines l join vouchers v on v.id = l.voucher_id
            where l.item_id = ${l.itemId} and v.type = 'purchase' and v.deleted_at is null and l.qty > 0
            order by v.date desc, v.id desc limit 1`)).rows;
          if (latest?.id === id) await tx.update(schema.items).set({ purchasePrice: l.unitCost }).where(eq(schema.items.id, l.itemId));
        }
      }
      return { id: id!, no };
    });
    revalidatePath("/v");
    return { ok: true, ...result };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export async function deleteVoucher(id: number): Promise<SaveResult> {
  const s = await requireSession();
  const v = await db.query.vouchers.findFirst({ where: and(eq(schema.vouchers.id, id), isNull(schema.vouchers.deletedAt)) });
  if (!v) return { ok: false, error: "전표가 없거나 이미 삭제되었습니다." };
  if (!can(s.role, v.type === "purchase" ? "voucher.purchase" : "voucher.sale")) return { ok: false, error: "권한이 없습니다." };
  const lines = await db.select().from(schema.voucherLines).where(eq(schema.voucherLines.voucherId, id));
  await db.transaction(async (tx) => {
    await tx.update(schema.vouchers).set({ deletedAt: new Date() }).where(eq(schema.vouchers.id, id));
    await tx.update(schema.payments).set({ deletedAt: new Date() }).where(eq(schema.payments.voucherId, id));
  });
  await audit(s.uid, "delete", "voucher", id, { before: { ...v, lines } });
  revalidatePath("/v");
  return { ok: true, id, no: v.no };
}
