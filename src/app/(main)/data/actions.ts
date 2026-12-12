"use server";
import { eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { requireSession } from "@/lib/session";
import { audit } from "@/lib/audit";
import { ITEM_COLS, PARTNER_COLS, readWorkbook, type Col } from "@/lib/excel";
import type { PartnerKind } from "@/db/schema";

export type ImportResult = { ok: boolean; message: string; errors?: string[] };

const KIND: Record<string, PartnerKind> = {
  매출처: "sales", 매출: "sales", 매입처: "purchase", 매입: "purchase",
  수입처: "import", "수입처(해외)": "import", 수입: "import", 해외: "import",
  겸용: "both", "매출·매입": "both", "매출매입": "both",
  sales: "sales", purchase: "purchase", import: "import", both: "both",
};

function parseNums(data: Record<string, string>, cols: Col[], row: number, errors: string[]) {
  const out: Record<string, number> = {};
  for (const c of cols.filter((c) => c.num)) {
    const raw = data[c.key];
    if (raw === undefined || raw === "") continue;
    const n = Number(raw.replace(/[,₩원\s]/g, ""));
    if (!Number.isFinite(n)) errors.push(`${row}행 [${c.header}] 숫자가 아닙니다: "${raw}"`);
    else out[c.key] = n;
  }
  return out;
}
const s = (v: string | undefined) => (v && v.trim() ? v.trim() : null);

/** 기존 자료 수정 시: 엑셀에서 값이 있는 칸만 바꿈 (빈 칸은 기존 값 유지) */
function pickProvided<T extends Record<string, unknown>>(v: T, data: Record<string, string>, extra: Record<string, string> = {}) {
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(v)) {
    const src = extra[k] ?? k;
    if (data[src] !== undefined && data[src] !== "") out[k] = v[k];
  }
  return out as Partial<T>;
}

export async function importExcel(_: ImportResult | null, fd: FormData): Promise<ImportResult> {
  const sess = await requireSession("data.import");
  const kind = fd.get("kind");
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "엑셀 파일을 선택하세요." };
  if (!file.name.toLowerCase().endsWith(".xlsx")) return { ok: false, message: ".xlsx 형식만 됩니다. 엑셀에서 '다른 이름으로 저장 → Excel 통합 문서'로 저장하세요." };

  try {
    if (kind === "partners") return await importPartners(await readWorkbook(await file.arrayBuffer(), PARTNER_COLS), sess.uid);
    if (kind === "items") return await importItems(await readWorkbook(await file.arrayBuffer(), ITEM_COLS), sess.uid);
    return { ok: false, message: "종류를 선택하세요." };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : String(e) };
  }
}

type Rows = { row: number; data: Record<string, string> }[];

async function importPartners(rows: Rows, uid: number): Promise<ImportResult> {
  const errors: string[] = [];
  const seen = new Set<string>();
  const existing = await db.select({ code: schema.partners.code }).from(schema.partners);
  let auto = existing.reduce((m, r) => Math.max(m, Number(r.code.match(/^[CSJ](\d+)$/)?.[1] ?? 0)), 0);

  const values = rows.map(({ row, data }) => {
    if (!data.name && !data.code) errors.push(`${row}행 상호가 비어 있습니다.`);
    const kind = data.kind ? KIND[data.kind.replace(/\s/g, "")] : "sales";
    if (!kind) errors.push(`${row}행 구분을 알 수 없습니다: "${data.kind}" (매출처/매입처/수입처/겸용)`);
    const n = parseNums(data, PARTNER_COLS, row, errors);
    const code = data.code || `${kind === "import" ? "J" : kind === "purchase" ? "S" : "C"}${String(++auto).padStart(4, "0")}`;
    if (seen.has(code)) errors.push(`${row}행 관리코드 중복: ${code}`);
    seen.add(code);
    return {
      code, name: data.name, kind: kind ?? "sales",
      ceo: s(data.ceo), bizNo: s(data.bizNo), bizType: s(data.bizType), bizItem: s(data.bizItem),
      phone: s(data.phone), mobile: s(data.mobile), fax: s(data.fax), email: s(data.email),
      zip: s(data.zip), address: s(data.address), contactName: s(data.contactName),
      priceGrade: Math.min(5, Math.max(1, n.priceGrade ?? 1)),
      creditLimit: n.creditLimit ?? 0, openingBalance: n.openingBalance ?? 0,
      country: (s(data.country) ?? (kind === "import" ? "JP" : "KR")).toUpperCase(),
      currency: (s(data.currency) ?? (kind === "import" ? "JPY" : "KRW")).toUpperCase(),
      memo: s(data.memo),
      _data: data, _row: row,
    };
  });
  if (errors.length) return { ok: false, message: "오류가 있어 아무것도 저장하지 않았습니다. 고친 뒤 다시 올려주세요.", errors: errors.slice(0, 100) };
  if (!values.length) return { ok: false, message: "입력된 행이 없습니다." };

  const codes = new Set((await db.select({ code: schema.partners.code }).from(schema.partners)
    .where(inArray(schema.partners.code, values.map((v) => v.code)))).map((r) => r.code));
  const missingName = values.find((v) => !v.name && !codes.has(v.code));
  if (missingName) return { ok: false, message: `${missingName._row}행: 새 거래처는 상호가 필요합니다. 아무것도 저장하지 않았습니다.` };
  await db.transaction(async (tx) => {
    for (const { _data, _row, ...v } of values) {
      if (codes.has(v.code)) {
        await tx.update(schema.partners).set({ ...pickProvided(v, _data), updatedAt: new Date() }).where(eq(schema.partners.code, v.code));
      } else {
        await tx.insert(schema.partners).values(v);
      }
    }
  });
  const upd = values.filter((v) => codes.has(v.code)).length;
  await audit(uid, "import", "partner", null, { count: values.length, updated: upd });
  revalidatePath("/partners");
  return { ok: true, message: `거래처 ${values.length}건 저장 (신규 ${values.length - upd}, 수정 ${upd})` };
}

async function importItems(rows: Rows, uid: number): Promise<ImportResult> {
  const errors: string[] = [];
  const seen = new Set<string>();
  const existing = await db.select({ code: schema.items.code }).from(schema.items);
  let auto = existing.reduce((m, r) => Math.max(m, Number(r.code.match(/^P(\d+)$/)?.[1] ?? 0)), 0);

  const parsed = rows.map(({ row, data }) => {
    if (!data.name && !data.code) errors.push(`${row}행 품명이 비어 있습니다.`);
    const n = parseNums(data, ITEM_COLS, row, errors);
    const code = data.code || `P${String(++auto).padStart(5, "0")}`;
    if (seen.has(code)) errors.push(`${row}행 관리코드 중복: ${code}`);
    seen.add(code);
    return { row, data, category: s(data.category), v: {
      code, name: data.name, spec: s(data.spec), brand: s(data.brand), model: s(data.model),
      unit: s(data.unit) ?? "EA", boxUnit: s(data.boxUnit) ?? "BOX", boxQty: Math.max(1, Math.round(n.boxQty ?? 1)),
      barcode: s(data.barcode), purchasePrice: n.purchasePrice ?? 0,
      price1: n.price1 ?? 0, price2: n.price2 ?? 0, price3: n.price3 ?? 0, price4: n.price4 ?? 0, price5: n.price5 ?? 0,
      openingStock: n.openingStock ?? 0, openingCost: n.openingCost ?? n.purchasePrice ?? 0, safetyStock: n.safetyStock ?? 0,
      originCountry: s(data.originCountry)?.toUpperCase() ?? null, hsCode: s(data.hsCode),
      foreignCurrency: s(data.foreignCurrency)?.toUpperCase() ?? null, foreignPrice: n.foreignPrice ?? 0,
      memo: s(data.memo),
    } };
  });
  if (errors.length) return { ok: false, message: "오류가 있어 아무것도 저장하지 않았습니다. 고친 뒤 다시 올려주세요.", errors: errors.slice(0, 100) };
  if (!parsed.length) return { ok: false, message: "입력된 행이 없습니다." };

  const codes = new Set((await db.select({ code: schema.items.code }).from(schema.items)
    .where(inArray(schema.items.code, parsed.map((p) => p.v.code)))).map((r) => r.code));
  const missingName = parsed.find((p) => !p.v.name && !codes.has(p.v.code));
  if (missingName) return { ok: false, message: `${missingName.row}행: 새 품목은 품명이 필요합니다. 아무것도 저장하지 않았습니다.` };
  await db.transaction(async (tx) => {
    const catNames = [...new Set(parsed.map((p) => p.category).filter((c): c is string => !!c))];
    if (catNames.length) await tx.insert(schema.categories).values(catNames.map((name) => ({ name, sortOrder: 999 }))).onConflictDoNothing();
    const cats = new Map((await tx.select().from(schema.categories)).map((c) => [c.name, c.id]));
    for (const { data, category, v } of parsed) {
      const row = { ...v, categoryId: category ? cats.get(category) ?? null : null };
      if (codes.has(v.code)) {
        const set = pickProvided(row, data, { categoryId: "category" });
        await tx.update(schema.items).set({ ...set, updatedAt: new Date() }).where(eq(schema.items.code, v.code));
      } else {
        await tx.insert(schema.items).values(row);
      }
    }
  });
  const upd = parsed.filter((p) => codes.has(p.v.code)).length;
  await audit(uid, "import", "item", null, { count: parsed.length, updated: upd });
  revalidatePath("/items");
  return { ok: true, message: `품목 ${parsed.length}건 저장 (신규 ${parsed.length - upd}, 수정 ${upd})` };
}
