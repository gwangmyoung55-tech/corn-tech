import { idParam } from "@/lib/params";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { num, won } from "@/lib/format";
import { VOUCHER_LABEL } from "@/lib/calc";
import { PageHeader } from "@/components/Field";

/** 품목 수불부: 언제 누구에게 얼마나 들어오고 나갔는지 */
export default async function ItemLedger({ params }: { params: Promise<{ itemId: string }> }) {
  const s = await requireSession();
  const { itemId } = await params;
  const item = await db.query.items.findFirst({ where: eq(schema.items.id, idParam(itemId)) });
  if (!item) notFound();
  const showCost = can(s.role, "cost.view");
  const canSale = can(s.role, "voucher.sale"), canPurchase = can(s.role, "voucher.purchase");
  const rows = (await db.execute<{ vid: number; type: "sale" | "purchase"; no: string; date: string; partner: string; wh: string | null; qty: number; price: number }>(sql`
    select v.id as vid, v.type, v.no, v.date, p.name as partner, w.name as wh, l.qty::float as qty, l.unit_price::float as price
    from voucher_lines l join vouchers v on v.id = l.voucher_id join partners p on p.id = v.partner_id
    left join warehouses w on w.id = v.warehouse_id
    where l.item_id = ${item.id} and v.deleted_at is null and v.type in ('sale','purchase')
    order by v.date, v.id, l.line_no`)).rows;
  let bal = item.openingStock;
  const withBal = rows.map((r) => { const inQ = r.type === "purchase" ? r.qty : 0, outQ = r.type === "sale" ? r.qty : 0; bal += inQ - outQ; return { ...r, inQ, outQ, bal }; });

  return (
    <div className="max-w-5xl">
      <PageHeader title={`수불부: ${item.name} ${item.spec ?? ""}`} desc={`${item.code} · 단위 ${item.unit}${item.boxQty > 1 ? ` · 1${item.boxUnit}=${item.boxQty}${item.unit}` : ""}`}>
        <Link href="/stock" className="btn-secondary">재고 현황</Link>
        <Link href={`/items/${item.id}`} className="btn-secondary">품목 정보</Link>
      </PageHeader>
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>날짜</th><th>구분</th><th>전표</th><th>거래처</th><th>창고</th><th className="num">입고</th><th className="num">출고</th><th className="num">재고</th><th className="num">단가</th></tr></thead>
          <tbody>
            <tr className="bg-slate-50"><td colSpan={7} className="text-slate-500">이월재고</td><td className="num font-semibold">{num(item.openingStock)}</td><td /></tr>
            {withBal.map((r, i) => {
              const canOpen = r.type === "sale" ? canSale : canPurchase;
              const showPrice = r.type === "sale" || showCost;
              return (
                <tr key={i}>
                  <td>{r.date}</td>
                  <td><span className={`badge ${r.type === "sale" ? "bg-blue-100 text-blue-700" : "bg-amber-100 text-amber-700"}`}>{VOUCHER_LABEL[r.type]}{r.qty < 0 ? " 반품" : ""}</span></td>
                  <td>{canOpen ? <Link href={`/v/${r.type}/${r.vid}`} className="text-blue-700 hover:underline">{r.no}</Link> : r.no}</td>
                  <td>{r.partner}</td>
                  <td className="text-slate-500">{r.wh}</td>
                  <td className="num">{r.inQ ? num(r.inQ) : ""}</td>
                  <td className="num">{r.outQ ? num(r.outQ) : ""}</td>
                  <td className={`num font-semibold ${r.bal < 0 ? "text-red-600" : ""}`}>{num(r.bal)}</td>
                  <td className="num text-slate-500">{showPrice ? won(r.price) : ""}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
