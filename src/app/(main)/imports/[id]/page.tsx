import { idParam } from "@/lib/params";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq, inArray, isNull, ne } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireSession } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { itemStocks } from "@/lib/ledger";
import { today } from "@/lib/calc";
import { PageHeader } from "@/components/Field";
import { ImportForm, type ImportInitial, type ImpItem } from "@/components/imports/ImportForm";
import { RemitPanel } from "@/components/imports/RemitPanel";

export default async function ImportPage({ params }: { params: Promise<{ id: string }> }) {
  await requireSession("voucher.purchase");
  const { id } = await params;
  const isNew = id === "new";
  const settings = await getSettings();
  const [partners, warehouses] = await Promise.all([
    db.select({ id: schema.partners.id, name: schema.partners.name, currency: schema.partners.currency }).from(schema.partners)
      .where(and(eq(schema.partners.active, true), ne(schema.partners.kind, "sales"))).orderBy(asc(schema.partners.kind), asc(schema.partners.name)),
    db.select({ id: schema.warehouses.id, name: schema.warehouses.name, isDefault: schema.warehouses.isDefault }).from(schema.warehouses).where(eq(schema.warehouses.active, true)).orderBy(asc(schema.warehouses.code)),
  ]);
  // 수입처(해외)를 먼저
  const kinds = new Map((await db.select({ id: schema.partners.id, kind: schema.partners.kind }).from(schema.partners)).map((p) => [p.id, p.kind]));
  partners.sort((a, b) => (kinds.get(a.id) === "import" ? 0 : 1) - (kinds.get(b.id) === "import" ? 0 : 1));

  let initial: ImportInitial;
  let rems: { id: number; date: string; foreignAmount: number; rate: number; krwActual: number; booked: number; memo: string | null }[] = [];
  let foreignTotal = 0;
  if (isNew) {
    initial = {
      id: null, no: null, partnerId: null, status: "ordered", currency: settings.importCurrency, exchangeRate: settings.defaultExchangeRate,
      incoterms: "", orderDate: today(), shipDate: "", etaDate: "", arrivalDate: "", clearDate: "", receivedDate: null,
      blNo: "", invoiceNo: "", declNo: "", warehouseId: null, memo: "", voucherNo: null, lines: [], costs: [],
    };
  } else {
    const im = await db.query.imports.findFirst({ where: and(eq(schema.imports.id, idParam(id)), isNull(schema.imports.deletedAt)) });
    if (!im) notFound();
    const [lines, costs, remRows, voucher] = await Promise.all([
      db.select().from(schema.importLines).where(eq(schema.importLines.importId, im.id)).orderBy(asc(schema.importLines.lineNo)),
      db.select().from(schema.importCosts).where(eq(schema.importCosts.importId, im.id)).orderBy(asc(schema.importCosts.id)),
      db.select().from(schema.importRemittances).where(and(eq(schema.importRemittances.importId, im.id), isNull(schema.importRemittances.deletedAt))).orderBy(asc(schema.importRemittances.date)),
      im.voucherId ? db.query.vouchers.findFirst({ where: eq(schema.vouchers.id, im.voucherId) }) : Promise.resolve(undefined),
    ]);
    const ids = lines.map((l) => l.itemId);
    const [items, stocks] = await Promise.all([
      ids.length ? db.select().from(schema.items).where(inArray(schema.items.id, ids)) : Promise.resolve([]),
      itemStocks({ ids }),
    ]);
    const im2 = new Map(items.map((i) => [i.id, i]));
    // 입고 완료 건은 '기존 원가'가 이미 이번 입고원가로 바뀌었으므로, 직전 원가 비교 대신 현재값 표시
    const toItem = (iid: number): ImpItem => {
      const it = im2.get(iid)!;
      return { id: it.id, code: it.code, name: it.name, spec: it.spec, brand: it.brand, unit: it.unit, boxQty: it.boxQty, boxUnit: it.boxUnit,
        cost: im.status === "received" ? null : it.purchasePrice, foreignPrice: it.foreignPrice, wholesale: it.price2, stock: stocks.get(it.id) ?? 0 };
    };
    initial = {
      id: im.id, no: im.no, partnerId: im.partnerId, status: im.status, currency: im.currency, exchangeRate: im.exchangeRate,
      incoterms: im.incoterms ?? "", orderDate: im.orderDate, shipDate: im.shipDate ?? "", etaDate: im.etaDate ?? "", arrivalDate: im.arrivalDate ?? "",
      clearDate: im.clearDate ?? "", receivedDate: im.receivedDate, blNo: im.blNo ?? "", invoiceNo: im.invoiceNo ?? "", declNo: im.declNo ?? "",
      warehouseId: im.warehouseId, memo: im.memo ?? "", voucherNo: voucher?.no ?? null,
      lines: lines.map((l) => ({ item: toItem(l.itemId), qty: l.qty, foreignPrice: l.foreignPrice, weight: l.weight, memo: l.memo })),
      costs: costs.map((c) => ({ kind: c.kind, amount: c.amount, alloc: c.alloc, include: c.include, vendor: c.vendor, date: c.date, memo: c.memo })),
    };
    foreignTotal = lines.reduce((a, l) => a + l.qty * l.foreignPrice, 0);
    rems = remRows.map((r) => ({ id: r.id, date: r.date, foreignAmount: r.foreignAmount, rate: r.rate, krwActual: r.krwActual, booked: Math.round(r.foreignAmount * im.exchangeRate), memo: r.memo }));
  }

  return (
    <div className="max-w-7xl space-y-3">
      <PageHeader title={isNew ? "수입 건 등록" : `수입 건 ${initial.no}`} desc="품목: 한두 글자 + Enter · Enter로 다음 칸 · F9 저장">
        {initial.voucherNo && <span className="self-center text-xs text-slate-500">매입 전표 {initial.voucherNo}</span>}
        <Link href="/imports" className="btn-secondary">목록</Link>
      </PageHeader>
      <ImportForm key={id + initial.status + (initial.voucherNo ?? "")} initial={initial} partners={partners} warehouses={warehouses} />
      {!isNew && <RemitPanel importId={initial.id!} currency={initial.currency} bookRate={initial.exchangeRate} foreignTotal={foreignTotal} rems={rems} />}
    </div>
  );
}
