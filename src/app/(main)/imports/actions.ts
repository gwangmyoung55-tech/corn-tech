"use server";
import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireSession } from "@/lib/session";
import { audit } from "@/lib/audit";
import { nextNo } from "@/lib/numbering";
import { computeLanded } from "@/lib/landed";
import { defaultAccountId } from "@/lib/money";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
export type ImportResult = { ok: true; id: number; no: string } | { ok: false; error: string };

const dateZ = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable();
const payloadZ = z.object({
  id: z.number().int().nullable(),
  partnerId: z.number().int().positive("수입처를 선택하세요."),
  status: z.enum(["ordered", "shipped", "arrived", "cleared", "received", "cancelled"]),
  currency: z.string().min(3).max(3),
  exchangeRate: z.number().positive("환율을 입력하세요."),
  incoterms: z.string().max(10).nullable(),
  orderDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "발주일을 입력하세요."),
  shipDate: dateZ, etaDate: dateZ, arrivalDate: dateZ, clearDate: dateZ,
  blNo: z.string().max(60).nullable(), invoiceNo: z.string().max(60).nullable(), declNo: z.string().max(60).nullable(),
  warehouseId: z.number().int().nullable(),
  memo: z.string().max(1000).nullable(),
  lines: z.array(z.object({
    itemId: z.number().int().positive(),
    qty: z.number().positive("수량은 0보다 커야 합니다."),
    foreignPrice: z.number().min(0),
    weight: z.number().min(0),
    memo: z.string().max(200).nullable(),
  })).min(1, "품목을 1개 이상 입력하세요."),
  costs: z.array(z.object({
    kind: z.string().min(1).max(30),
    amount: z.number(),
    alloc: z.enum(["amount", "qty", "weight"]),
    include: z.boolean(),
    vendor: z.string().max(60).nullable(),
    date: dateZ,
    memo: z.string().max(200).nullable(),
  })),
});
export type ImportPayload = z.infer<typeof payloadZ>;

const fail = (e: unknown): ImportResult => ({ ok: false, error: e instanceof Error ? e.message : String(e) });

export async function saveImport(input: ImportPayload): Promise<ImportResult> {
  const s = await requireSession("voucher.purchase");
  const parsed = payloadZ.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "입력값 오류" };
  const v = parsed.data;
  try {
    const res = await db.transaction(async (tx) => {
      let id = v.id;
      let no: string;
      const header = {
        partnerId: v.partnerId, currency: v.currency.toUpperCase(), exchangeRate: v.exchangeRate, incoterms: v.incoterms,
        orderDate: v.orderDate, shipDate: v.shipDate, etaDate: v.etaDate, arrivalDate: v.arrivalDate, clearDate: v.clearDate,
        blNo: v.blNo, invoiceNo: v.invoiceNo, declNo: v.declNo, warehouseId: v.warehouseId, memo: v.memo,
      };
      if (id) {
        const before = await tx.query.imports.findFirst({ where: and(eq(schema.imports.id, id), isNull(schema.imports.deletedAt)) });
        if (!before) throw new Error("수입 건이 없습니다.");
        const received = before.status === "received";
        if (received) {
          // 입고 후에는 품목·수량·거래처는 고정 (바꾸려면 입고 취소). 환율·부대비용은 수정 가능 → 원가 재계산
          const old = await tx.select().from(schema.importLines).where(eq(schema.importLines.importId, id)).orderBy(asc(schema.importLines.lineNo));
          const same = old.length === v.lines.length && old.every((o, i) => o.itemId === v.lines[i].itemId && o.qty === v.lines[i].qty);
          if (!same || before.partnerId !== v.partnerId) throw new Error("입고 완료된 건은 품목·수량·수입처를 바꿀 수 없습니다. 먼저 '입고 취소'를 하세요.");
        }
        const status = received ? "received" : v.status === "received" ? before.status : v.status; // 입고완료는 '입고 처리' 버튼으로만
        await tx.update(schema.imports).set({ ...header, status, updatedAt: new Date() }).where(eq(schema.imports.id, id));
        no = before.no;
        await audit(s.uid, "update", "import", id, { before });
      } else {
        no = await nextNo(tx, "imports", "IM", v.orderDate);
        const status = v.status === "received" ? "ordered" : v.status;
        const [row] = await tx.insert(schema.imports).values({ ...header, no, status, userId: s.uid }).returning({ id: schema.imports.id });
        id = row.id;
        await audit(s.uid, "create", "import", id, { no });
      }
      await tx.delete(schema.importLines).where(eq(schema.importLines.importId, id));
      await tx.insert(schema.importLines).values(v.lines.map((l, i) => ({ ...l, importId: id!, lineNo: i + 1 })));
      await tx.delete(schema.importCosts).where(eq(schema.importCosts.importId, id));
      const costs = v.costs.filter((c) => c.amount !== 0);
      if (costs.length) await tx.insert(schema.importCosts).values(costs.map((c) => ({ ...c, importId: id! })));

      await syncReceived(tx, id);
      await syncRemittances(tx, id);
      return { id: id!, no };
    });
    revalidatePath("/imports");
    return { ok: true, ...res };
  } catch (e) {
    return fail(e);
  }
}

/** 입고 처리: 매입 전표 생성 → 재고 증가, 품목 원가 = 입고원가 */
export async function receiveImport(id: number, date: string): Promise<ImportResult> {
  const s = await requireSession("voucher.purchase");
  try {
    const res = await db.transaction(async (tx) => {
      const im = await tx.query.imports.findFirst({ where: and(eq(schema.imports.id, id), isNull(schema.imports.deletedAt)) });
      if (!im) throw new Error("수입 건이 없습니다.");
      if (im.status === "received") throw new Error("이미 입고 처리되었습니다.");
      if (im.status === "cancelled") throw new Error("취소된 건입니다.");
      const vno = await nextNo(tx, "vouchers", "P", date);
      const [vrow] = await tx.insert(schema.vouchers).values({
        type: "purchase", no: vno, date, partnerId: im.partnerId, warehouseId: im.warehouseId, vatMode: "none",
        userId: s.uid, importId: im.id, memo: `수입 ${im.no}${im.blNo ? ` B/L ${im.blNo}` : ""}`,
      }).returning({ id: schema.vouchers.id });
      await tx.update(schema.imports).set({ status: "received", receivedDate: date, voucherId: vrow.id, updatedAt: new Date() }).where(eq(schema.imports.id, id));
      await syncReceived(tx, id);
      await audit(s.uid, "receive", "import", id, { voucher: vno });
      return { id, no: im.no };
    });
    revalidatePath("/imports");
    return { ok: true, ...res };
  } catch (e) {
    return fail(e);
  }
}

export async function cancelReceive(id: number): Promise<ImportResult> {
  const s = await requireSession("voucher.purchase");
  try {
    const im = await db.query.imports.findFirst({ where: eq(schema.imports.id, id) });
    if (!im || im.status !== "received" || !im.voucherId) return { ok: false, error: "입고 완료된 건이 아닙니다." };
    await db.transaction(async (tx) => {
      await tx.update(schema.vouchers).set({ deletedAt: new Date() }).where(eq(schema.vouchers.id, im.voucherId!));
      await tx.update(schema.imports).set({ status: "cleared", receivedDate: null, voucherId: null, updatedAt: new Date() }).where(eq(schema.imports.id, id));
    });
    await audit(s.uid, "cancel_receive", "import", id, { voucherId: im.voucherId });
    revalidatePath("/imports");
    return { ok: true, id, no: im.no };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteImport(id: number): Promise<ImportResult> {
  const s = await requireSession("voucher.purchase");
  const im = await db.query.imports.findFirst({ where: and(eq(schema.imports.id, id), isNull(schema.imports.deletedAt)) });
  if (!im) return { ok: false, error: "수입 건이 없습니다." };
  if (im.status === "received") return { ok: false, error: "입고 완료된 건은 먼저 입고 취소를 하세요." };
  const rem = await db.select().from(schema.importRemittances).where(and(eq(schema.importRemittances.importId, id), isNull(schema.importRemittances.deletedAt)));
  if (rem.length) return { ok: false, error: "송금 기록이 있어 삭제할 수 없습니다. 송금 기록을 먼저 지우세요." };
  await db.update(schema.imports).set({ deletedAt: new Date() }).where(eq(schema.imports.id, id));
  await audit(s.uid, "delete", "import", id, { no: im.no });
  revalidatePath("/imports");
  return { ok: true, id, no: im.no };
}

/** 송금: 장부환율로 출금(거래처 잔액 정리) + 실제 원화·환차 기록 */
export async function addRemittance(importId: number, r: { date: string; foreignAmount: number; rate: number; memo: string | null }): Promise<ImportResult> {
  const s = await requireSession("voucher.purchase");
  if (!(r.foreignAmount > 0) || !(r.rate > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(r.date)) return { ok: false, error: "송금일, 외화 금액, 환율을 확인하세요." };
  try {
    const im = await db.query.imports.findFirst({ where: and(eq(schema.imports.id, importId), isNull(schema.imports.deletedAt)) });
    if (!im) return { ok: false, error: "수입 건이 없습니다." };
    await db.transaction(async (tx) => {
      const [pay] = await tx.insert(schema.payments).values({
        date: r.date, partnerId: im.partnerId, direction: "out", method: "bank", accountId: await defaultAccountId(tx, "bank"),
        amount: Math.round(r.foreignAmount * im.exchangeRate), userId: s.uid,
        memo: `${im.no} 송금 ${im.currency} ${r.foreignAmount.toLocaleString("ko-KR")}`,
      }).returning({ id: schema.payments.id });
      await tx.insert(schema.importRemittances).values({
        importId, date: r.date, foreignAmount: r.foreignAmount, rate: r.rate,
        krwActual: Math.round(r.foreignAmount * r.rate), paymentId: pay.id, memo: r.memo,
      });
    });
    await audit(s.uid, "remit", "import", importId, r);
    revalidatePath("/imports");
    return { ok: true, id: importId, no: im.no };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteRemittance(remId: number): Promise<ImportResult> {
  const s = await requireSession("voucher.purchase");
  const r = await db.query.importRemittances.findFirst({ where: eq(schema.importRemittances.id, remId) });
  if (!r || r.deletedAt) return { ok: false, error: "송금 기록이 없습니다." };
  await db.transaction(async (tx) => {
    await tx.update(schema.importRemittances).set({ deletedAt: new Date() }).where(eq(schema.importRemittances.id, remId));
    if (r.paymentId) await tx.update(schema.payments).set({ deletedAt: new Date() }).where(eq(schema.payments.id, r.paymentId));
  });
  await audit(s.uid, "delete_remit", "import", r.importId, r);
  revalidatePath("/imports");
  return { ok: true, id: r.importId, no: "" };
}

/* ── 내부: 입고 전표·품목 원가를 현재 수입 건 내용으로 맞춤 ── */
async function syncReceived(tx: Tx, importId: number) {
  const im = await tx.query.imports.findFirst({ where: eq(schema.imports.id, importId) });
  if (!im || im.status !== "received" || !im.voucherId) return;
  const lines = await tx.select().from(schema.importLines).where(eq(schema.importLines.importId, importId)).orderBy(asc(schema.importLines.lineNo));
  const costs = await tx.select().from(schema.importCosts).where(eq(schema.importCosts.importId, importId));
  const items = new Map((await tx.select().from(schema.items).where(inArray(schema.items.id, lines.map((l) => l.itemId)))).map((i) => [i.id, i]));
  const calc = computeLanded(lines, costs, im.exchangeRate);

  await tx.delete(schema.voucherLines).where(eq(schema.voucherLines.voucherId, im.voucherId));
  await tx.insert(schema.voucherLines).values(lines.map((l, i) => {
    const it = items.get(l.itemId)!;
    const c = calc.lines[i];
    return {
      voucherId: im.voucherId!, lineNo: i + 1, itemId: l.itemId, itemName: it.name, spec: it.spec, unit: it.unit,
      qty: l.qty, unitPrice: c.unitGoods, supply: c.goodsKrw, vat: 0, unitCost: c.unitCost, memo: l.memo,
    };
  }));
  await tx.update(schema.vouchers).set({
    partnerId: im.partnerId, warehouseId: im.warehouseId, date: im.receivedDate ?? im.orderDate,
    supplyAmount: calc.goodsTotal, vatAmount: 0, totalAmount: calc.goodsTotal, costAmount: calc.landedTotal, updatedAt: new Date(),
  }).where(eq(schema.vouchers.id, im.voucherId));

  // 품목 원가 = 입고원가 (이 수입 입고가 그 품목의 가장 최근 매입일 때)
  for (const [i, l] of lines.entries()) {
    const [latest] = (await tx.execute<{ id: number }>(sql`
      select v.id from voucher_lines vl join vouchers v on v.id = vl.voucher_id
      where vl.item_id = ${l.itemId} and v.type = 'purchase' and v.deleted_at is null and vl.qty > 0
      order by v.date desc, v.id desc limit 1`)).rows;
    if (latest?.id !== im.voucherId) continue;
    await tx.update(schema.items).set({
      purchasePrice: Math.round(calc.lines[i].unitCost), foreignPrice: l.foreignPrice, foreignCurrency: im.currency, updatedAt: new Date(),
    }).where(eq(schema.items.id, l.itemId));
  }
}

/** 장부환율이 바뀌면 송금 출금액(장부 기준)도 맞춤 */
async function syncRemittances(tx: Tx, importId: number) {
  const im = await tx.query.imports.findFirst({ where: eq(schema.imports.id, importId) });
  if (!im) return;
  const rems = await tx.select().from(schema.importRemittances).where(and(eq(schema.importRemittances.importId, importId), isNull(schema.importRemittances.deletedAt)));
  for (const r of rems) {
    if (r.paymentId) await tx.update(schema.payments).set({ amount: Math.round(r.foreignAmount * im.exchangeRate), partnerId: im.partnerId, updatedAt: new Date() }).where(eq(schema.payments.id, r.paymentId));
  }
}
