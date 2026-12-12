import "server-only";
import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { itemStocks, partnerBalance } from "./ledger";
import type { VoucherInitial, ItemOpt, PartnerOpt } from "@/components/voucher/VoucherForm";
import { today } from "./calc";
import type { VoucherType } from "@/db/schema";

/** 전표 화면 초기값 만들기 (새 전표 / 수정 / 견적서에서 전환) */
export async function loadVoucherInitial(opts: {
  type: VoucherType; id?: number; fromId?: number; showCost: boolean; showBalance: boolean;
}): Promise<VoucherInitial | null> {
  const srcId = opts.id ?? opts.fromId;
  if (!srcId) {
    return { id: null, no: null, date: today(), partner: null, warehouseId: null, vatMode: "separate", memo: "", sourceId: null, lines: [], payment: null, prevBalance: null };
  }
  const v = await db.query.vouchers.findFirst({ where: and(eq(schema.vouchers.id, srcId), isNull(schema.vouchers.deletedAt)) });
  if (!v) return null;
  if (opts.id && v.type !== opts.type) return null;
  const [lines, p, pay] = await Promise.all([
    db.select().from(schema.voucherLines).where(eq(schema.voucherLines.voucherId, v.id)).orderBy(asc(schema.voucherLines.lineNo)),
    db.query.partners.findFirst({ where: eq(schema.partners.id, v.partnerId) }),
    db.select().from(schema.payments).where(and(eq(schema.payments.voucherId, v.id), isNull(schema.payments.deletedAt))),
  ]);
  const itemIds = [...new Set(lines.map((l) => l.itemId))];
  const [items, stocks] = await Promise.all([
    itemIds.length ? db.select().from(schema.items).where(inArray(schema.items.id, itemIds)) : Promise.resolve([]),
    itemStocks({ ids: itemIds, warehouseId: v.warehouseId ?? undefined }),
  ]);
  const im = new Map(items.map((i) => [i.id, i]));

  const isEdit = !!opts.id;
  // 수정 시 전잔액 = 현재 잔액에서 이 전표 효과를 뺀 값
  let prevBalance: number | null = null;
  if (opts.showBalance && p) {
    const cur = await partnerBalance(p.id);
    if (isEdit && v.type !== "quote") {
      const paid = pay.reduce((s, y) => s + y.amount, 0);
      prevBalance = v.type === "sale" ? cur - v.totalAmount + paid : cur + v.totalAmount - paid;
    } else prevBalance = cur;
  }
  const partner: PartnerOpt | null = p ? {
    id: p.id, code: p.code, name: p.name, ceo: p.ceo, phone: p.phone || p.mobile, priceGrade: p.priceGrade,
    balance: prevBalance, creditLimit: opts.showBalance ? p.creditLimit : null,
  } : null;

  return {
    id: isEdit ? v.id : null,
    no: isEdit ? v.no : null,
    date: isEdit ? v.date : today(),
    partner, warehouseId: v.warehouseId, vatMode: v.vatMode, memo: isEdit ? v.memo ?? "" : `견적 ${v.no}`,
    sourceId: isEdit ? v.sourceId : v.id,
    lines: lines.map((l) => {
      const it = im.get(l.itemId)!;
      // 수정 시 재고에는 이 전표 수량이 이미 반영되어 있음 → 되돌려서 보여줌
      const own = isEdit ? (v.type === "sale" ? l.qty : v.type === "purchase" ? -l.qty : 0) : 0;
      const item: ItemOpt = {
        id: it.id, code: it.code, name: l.itemName, spec: l.spec, brand: it.brand, unit: it.unit, boxUnit: it.boxUnit, boxQty: it.boxQty,
        taxFree: it.taxFree, stock: (stocks.get(it.id) ?? 0) + own, price: l.unitPrice, cost: opts.showCost ? it.purchasePrice : null,
      };
      return { item, qty: l.qty, unitPrice: l.unitPrice, memo: l.memo };
    }),
    payment: isEdit && pay[0] ? { amount: pay[0].amount, method: pay[0].method } : null,
    prevBalance,
  };
}
