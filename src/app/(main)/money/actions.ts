"use server";
import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { audit } from "@/lib/audit";
import { kindToMethod } from "@/lib/money";

export type MoneyResult = { ok: true; id: number } | { ok: false; error: string };
const dateZ = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "날짜를 확인하세요.");
const fail = (e: unknown): MoneyResult => ({ ok: false, error: e instanceof Error ? e.message : String(e) });

/* ── 거래처 입금·출금·잔액조정 ── */
const payZ = z.object({
  id: z.number().int().nullable(),
  date: dateZ,
  partnerId: z.number().int().positive("거래처를 선택하세요."),
  direction: z.enum(["in", "out"]),
  adjust: z.boolean(),
  accountId: z.number().int().nullable(),
  amount: z.number().refine((n) => n !== 0, "금액을 입력하세요."),
  memo: z.string().max(300).nullable(),
});

export async function savePayment(input: z.infer<typeof payZ>): Promise<MoneyResult> {
  const s = await requireSession();
  const p = payZ.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0].message };
  const v = p.data;
  // 영업 직원은 수금(입금)만
  if (!can(s.role, "money.manage") && !(can(s.role, "money.collect") && v.direction === "in" && !v.adjust)) return { ok: false, error: "이 입출금을 입력할 권한이 없습니다." };
  try {
    let method: "cash" | "bank" | "card" | "bill" | "etc" = "etc";
    if (!v.adjust) {
      if (!v.accountId) return { ok: false, error: "계좌(현금/통장 등)를 선택하세요." };
      const a = await db.query.accounts.findFirst({ where: eq(schema.accounts.id, v.accountId) });
      if (!a) return { ok: false, error: "계좌가 없습니다." };
      method = kindToMethod(a.kind);
    }
    const row = { date: v.date, partnerId: v.partnerId, direction: v.direction, adjust: v.adjust, accountId: v.adjust ? null : v.accountId, method, amount: v.amount, memo: v.memo, userId: s.uid };
    let id = v.id;
    if (id) {
      const before = await db.query.payments.findFirst({ where: and(eq(schema.payments.id, id), isNull(schema.payments.deletedAt)) });
      if (!before) return { ok: false, error: "입출금 기록이 없습니다." };
      if (before.voucherId) return { ok: false, error: "전표에서 함께 입력한 입금입니다. 해당 전표에서 수정하세요." };
      if (await isRemittance(id)) return { ok: false, error: "수입 송금 기록입니다. 수입 관리에서 수정하세요." };
      await db.update(schema.payments).set({ ...row, updatedAt: new Date() }).where(eq(schema.payments.id, id));
      await audit(s.uid, "update", "payment", id, { before });
    } else {
      [{ id }] = await db.insert(schema.payments).values(row).returning({ id: schema.payments.id });
      await audit(s.uid, "create", "payment", id, row);
    }
    revalidatePath("/money");
    return { ok: true, id: id! };
  } catch (e) {
    return fail(e);
  }
}

async function isRemittance(paymentId: number) {
  const r = await db.select({ id: schema.importRemittances.id }).from(schema.importRemittances)
    .where(and(eq(schema.importRemittances.paymentId, paymentId), isNull(schema.importRemittances.deletedAt))).limit(1);
  return r.length > 0;
}

/* ── 경비·기타수입 ── */
const entryZ = z.object({
  id: z.number().int().nullable(),
  date: dateZ,
  kind: z.enum(["expense", "income"]),
  category: z.string().min(1, "계정과목을 고르세요.").max(30),
  accountId: z.number().int().positive("계좌를 선택하세요."),
  amount: z.number().positive("금액을 입력하세요."),
  vat: z.number().min(0),
  vendor: z.string().max(60).nullable(),
  importId: z.number().int().nullable(),
  memo: z.string().max(300).nullable(),
});

export async function saveEntry(input: z.infer<typeof entryZ>): Promise<MoneyResult> {
  const s = await requireSession("money.manage");
  const p = entryZ.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0].message };
  const v = p.data;
  if (v.vat > v.amount) return { ok: false, error: "부가세가 금액보다 클 수 없습니다." };
  try {
    const { id: _id, ...row } = v;
    let id = _id;
    if (id) {
      await db.update(schema.cashEntries).set({ ...row, updatedAt: new Date() }).where(eq(schema.cashEntries.id, id));
      await audit(s.uid, "update", "cash_entry", id, row);
    } else {
      [{ id }] = await db.insert(schema.cashEntries).values({ ...row, userId: s.uid }).returning({ id: schema.cashEntries.id });
      await audit(s.uid, "create", "cash_entry", id, row);
    }
    revalidatePath("/money");
    return { ok: true, id: id! };
  } catch (e) {
    return fail(e);
  }
}

/* ── 계좌 이체 ── */
const trZ = z.object({
  id: z.number().int().nullable(),
  date: dateZ,
  fromAccountId: z.number().int().positive("보내는 계좌를 고르세요."),
  toAccountId: z.number().int().positive("받는 계좌를 고르세요."),
  amount: z.number().positive("금액을 입력하세요."),
  fee: z.number().min(0),
  memo: z.string().max(300).nullable(),
});

export async function saveTransfer(input: z.infer<typeof trZ>): Promise<MoneyResult> {
  const s = await requireSession("money.manage");
  const p = trZ.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0].message };
  const v = p.data;
  if (v.fromAccountId === v.toAccountId) return { ok: false, error: "보내는 계좌와 받는 계좌가 같습니다." };
  if (v.fee >= v.amount) return { ok: false, error: "수수료가 금액보다 클 수 없습니다." };
  try {
    const { id: _id, ...row } = v;
    let id = _id;
    if (id) {
      await db.update(schema.transfers).set({ ...row, updatedAt: new Date() }).where(eq(schema.transfers.id, id));
      await audit(s.uid, "update", "transfer", id, row);
    } else {
      [{ id }] = await db.insert(schema.transfers).values({ ...row, userId: s.uid }).returning({ id: schema.transfers.id });
      await audit(s.uid, "create", "transfer", id, row);
    }
    revalidatePath("/money");
    return { ok: true, id: id! };
  } catch (e) {
    return fail(e);
  }
}

/* ── 삭제 (기록은 남김) ── */
export async function deleteMoney(kind: "payment" | "entry" | "transfer", id: number): Promise<MoneyResult> {
  const s = await requireSession();
  try {
    if (kind === "payment") {
      const p = await db.query.payments.findFirst({ where: eq(schema.payments.id, id) });
      if (!p) return { ok: false, error: "기록이 없습니다." };
      if (p.voucherId) return { ok: false, error: "전표에서 함께 입력한 입금입니다. 해당 전표에서 수정하세요." };
      if (await isRemittance(id)) return { ok: false, error: "수입 송금 기록입니다. 수입 관리에서 지우세요." };
      if (!can(s.role, "money.manage") && !(can(s.role, "money.collect") && p.direction === "in" && p.userId === s.uid)) return { ok: false, error: "권한이 없습니다." };
      await db.update(schema.payments).set({ deletedAt: new Date() }).where(eq(schema.payments.id, id));
    } else {
      if (!can(s.role, "money.manage")) return { ok: false, error: "권한이 없습니다." };
      const t = kind === "entry" ? schema.cashEntries : schema.transfers;
      await db.update(t).set({ deletedAt: new Date() }).where(eq(t.id, id));
    }
    await audit(s.uid, "delete", kind, id);
    revalidatePath("/money");
    return { ok: true, id };
  } catch (e) {
    return fail(e);
  }
}

/* ── 계좌 관리 ── */
export async function saveAccount(id: number | null, fd: FormData) {
  const s = await requireSession("money.manage");
  const kind = z.enum(["cash", "bank", "card", "bill"]).parse(fd.get("kind"));
  const row = {
    kind,
    name: String(fd.get("name") ?? "").trim() || "이름 없음",
    bankName: String(fd.get("bankName") ?? "").trim() || null,
    accountNo: String(fd.get("accountNo") ?? "").trim() || null,
    openingBalance: Number(String(fd.get("openingBalance") ?? "0").replace(/,/g, "")) || 0,
    isDefault: fd.get("isDefault") === "on",
    active: id ? fd.get("active") === "on" : true,
    memo: String(fd.get("memo") ?? "").trim() || null,
  };
  if (row.isDefault) await db.update(schema.accounts).set({ isDefault: false }).where(eq(schema.accounts.kind, kind));
  if (id) await db.update(schema.accounts).set(row).where(eq(schema.accounts.id, id));
  else await db.insert(schema.accounts).values(row);
  await audit(s.uid, id ? "update" : "create", "account", id, row);
  revalidatePath("/accounts");
}
