import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { requireSession } from "@/lib/session";
import { STATUS_LABEL } from "@/lib/landed";
import { won } from "@/lib/format";
import { PageHeader } from "@/components/Field";

type Row = { id: number; no: string; status: keyof typeof STATUS_LABEL; partner: string; currency: string; rate: number; order_date: string; eta_date: string | null;
  received_date: string | null; bl_no: string | null; foreign_total: number; cost_total: number; remitted: number; line_count: number; first_item: string | null };

const BADGE: Record<string, string> = { ordered: "bg-slate-100 text-slate-700", shipped: "bg-sky-100 text-sky-700", arrived: "bg-indigo-100 text-indigo-700", cleared: "bg-amber-100 text-amber-700", received: "bg-green-100 text-green-700", cancelled: "bg-red-100 text-red-600" };

export default async function Imports({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await requireSession("voucher.purchase");
  const { tab = "open" } = await searchParams;
  const filter = tab === "open" ? sql`and i.status not in ('received','cancelled')` : tab === "done" ? sql`and i.status in ('received','cancelled')` : sql``;
  const rows = (await db.execute<Row>(sql`
    select i.id, i.no, i.status, p.name as partner, i.currency, i.exchange_rate::float as rate, i.order_date, i.eta_date, i.received_date, i.bl_no,
      coalesce((select sum(qty * foreign_price) from import_lines where import_id = i.id), 0)::float as foreign_total,
      coalesce((select sum(amount) from import_costs where import_id = i.id and include), 0)::float as cost_total,
      coalesce((select sum(foreign_amount) from import_remittances where import_id = i.id and deleted_at is null), 0)::float as remitted,
      (select count(*)::int from import_lines where import_id = i.id) as line_count,
      (select it.name from import_lines l join items it on it.id = l.item_id where l.import_id = i.id order by l.line_no limit 1) as first_item
    from imports i join partners p on p.id = i.partner_id
    where i.deleted_at is null ${filter}
    order by case when i.status in ('received','cancelled') then 1 else 0 end, coalesce(i.eta_date, i.order_date), i.id desc
    limit 500`)).rows;
  const fx = (r: Row) => (r.currency === "JPY" ? `¥${Math.round(r.foreign_total).toLocaleString("ko-KR")}` : `${r.currency} ${r.foreign_total.toLocaleString("ko-KR")}`);
  const unremitted = rows.filter((r) => r.status !== "cancelled").reduce((a, r) => a + (r.currency === "JPY" ? r.foreign_total - r.remitted : 0), 0);

  return (
    <div>
      <PageHeader title="수입 관리" desc="발주 → 선적 → 입항 → 통관 → 입고. 입고 처리하면 매입 전표·재고·원가가 자동으로 반영됩니다.">
        <Link href="/imports/new" className="btn-primary">+ 수입 건 등록</Link>
      </PageHeader>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {[["open", "진행 중"], ["done", "완료·취소"], ["all", "전체"]].map(([k, l]) => (
          <Link key={k} href={`?tab=${k}`} className={tab === k ? "btn-primary" : "btn-secondary"}>{l}</Link>
        ))}
        {unremitted > 0 && <span className="ml-auto text-sm">미송금 합계 <b className="text-red-600">¥{Math.round(unremitted).toLocaleString("ko-KR")}</b></span>}
      </div>
      <div className="space-y-2 md:hidden">
        {rows.map((r) => (
          <Link key={r.id} href={`/imports/${r.id}`} className="card block p-3">
            <div className="flex items-center gap-2 text-sm"><span className={`badge ${BADGE[r.status]}`}>{STATUS_LABEL[r.status]}</span><b>{r.partner}</b><span className="ml-auto tabular-nums">{fx(r)}</span></div>
            <div className="text-xs text-slate-400">{r.no} · {r.first_item}{r.line_count > 1 ? ` 외 ${r.line_count - 1}` : ""} · ETA {r.eta_date ?? "-"}</div>
          </Link>
        ))}
      </div>
      <div className="card hidden overflow-x-auto md:block">
        <table className="table">
          <thead><tr><th>번호</th><th>상태</th><th>수입처</th><th>품목</th><th>발주일</th><th>입항 예정</th><th>입고일</th><th>B/L</th><th className="num">외화 금액</th><th className="num">환율</th><th className="num">원화(물품+비용)</th><th className="num">미송금</th></tr></thead>
          <tbody>
            {rows.map((r) => {
              const late = r.eta_date && r.status !== "received" && r.status !== "cancelled" && r.eta_date < new Date().toISOString().slice(0, 10);
              const remain = r.foreign_total - r.remitted;
              return (
                <tr key={r.id}>
                  <td><Link href={`/imports/${r.id}`} className="text-blue-700 hover:underline">{r.no}</Link></td>
                  <td><span className={`badge ${BADGE[r.status]}`}>{STATUS_LABEL[r.status]}</span></td>
                  <td className="font-medium">{r.partner}</td>
                  <td className="max-w-56 truncate text-slate-600">{r.first_item}{r.line_count > 1 ? ` 외 ${r.line_count - 1}건` : ""}</td>
                  <td>{r.order_date}</td>
                  <td className={late ? "font-semibold text-red-600" : ""}>{r.eta_date ?? "-"}{late && " 지연"}</td>
                  <td>{r.received_date ?? ""}</td>
                  <td className="text-xs text-slate-500">{r.bl_no}</td>
                  <td className="num">{fx(r)}</td>
                  <td className="num text-slate-500">{r.currency === "JPY" ? `${(r.rate * 100).toFixed(2)}/100` : r.rate}</td>
                  <td className="num">{won(Math.round(r.foreign_total * r.rate) + r.cost_total)}</td>
                  <td className={`num ${remain > 0.005 && r.status !== "cancelled" ? "text-red-600" : "text-slate-400"}`}>{remain > 0.005 ? Math.round(remain).toLocaleString("ko-KR") : "완납"}</td>
                </tr>
              );
            })}
            {rows.length === 0 && <tr><td colSpan={12} className="py-10 text-center text-slate-400">수입 건이 없습니다.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
