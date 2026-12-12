import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq, gte, ilike, isNull, lte, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { today, VOUCHER_LABEL } from "@/lib/calc";
import { won } from "@/lib/format";
import { PageHeader } from "@/components/Field";
import type { VoucherType } from "@/db/schema";

type SP = Promise<{ from?: string; to?: string; q?: string }>;

export default async function VoucherList({ params, searchParams }: { params: Promise<{ type: string }>; searchParams: SP }) {
  const { type: t } = await params;
  if (!(t in VOUCHER_LABEL)) notFound();
  const type = t as VoucherType;
  const s = await requireSession(type === "purchase" ? "voucher.purchase" : undefined);
  const sp = await searchParams;
  const td = today();
  const from = sp.from || td.slice(0, 8) + "01";
  const to = sp.to || td;
  const showCost = can(s.role, "cost.view");
  const canEdit = can(s.role, type === "purchase" ? "voucher.purchase" : "voucher.sale");
  const v = schema.vouchers, p = schema.partners;

  const conds = [eq(v.type, type), isNull(v.deletedAt), gte(v.date, from), lte(v.date, to)];
  if (sp.q) conds.push(ilike(p.name, `%${sp.q.replace(/[\\%_]/g, (m) => "\\" + m)}%`));
  const rows = await db.select({
    id: v.id, no: v.no, date: v.date, partner: p.name, supply: v.supplyAmount, vat: v.vatAmount, total: v.totalAmount,
    cost: v.costAmount, memo: v.memo, user: schema.users.name,
    firstItem: sql<string>`(select item_name from voucher_lines where voucher_id = ${v.id} order by line_no limit 1)`,
    lineCount: sql<number>`(select count(*)::int from voucher_lines where voucher_id = ${v.id})`,
    paid: sql<number>`(select coalesce(sum(amount),0)::float from payments where voucher_id = ${v.id} and deleted_at is null)`,
  }).from(v).innerJoin(p, eq(p.id, v.partnerId)).leftJoin(schema.users, eq(schema.users.id, v.userId))
    .where(and(...conds)).orderBy(desc(v.date), desc(v.id)).limit(1000);

  const sum = rows.reduce((a, r) => ({ supply: a.supply + r.supply, vat: a.vat + r.vat, total: a.total + r.total, paid: a.paid + r.paid, profit: a.profit + (r.supply - r.cost) }), { supply: 0, vat: 0, total: 0, paid: 0, profit: 0 });
  const label = VOUCHER_LABEL[type];
  const summary = (r: (typeof rows)[number]) => `${r.firstItem ?? ""}${r.lineCount > 1 ? ` 외 ${r.lineCount - 1}건` : ""}`;

  return (
    <div>
      <PageHeader title={`${label} 전표`} desc={type === "quote" ? "견적서는 재고·잔액에 영향이 없습니다. 열어서 '매출 전표로 전환' 가능" : undefined}>
        {canEdit && <Link href={`/v/${type}/new`} className="btn-primary">+ {label} 입력</Link>}
      </PageHeader>
      <form className="mb-3 flex flex-wrap items-center gap-2">
        <input type="date" name="from" defaultValue={from} className="input w-auto" />
        <span className="text-slate-400">~</span>
        <input type="date" name="to" defaultValue={to} className="input w-auto" />
        <input name="q" defaultValue={sp.q} placeholder="거래처 이름" className="input w-40" />
        <button className="btn-secondary">조회</button>
      </form>

      <div className="mb-3 grid grid-cols-2 gap-2 md:grid-cols-5">
        <Tile k="건수" v={`${rows.length}건`} />
        <Tile k="공급가액" v={won(sum.supply)} />
        <Tile k="합계" v={won(sum.total)} />
        {type !== "quote" && <Tile k={type === "sale" ? "동시 입금" : "동시 지급"} v={won(sum.paid)} />}
        {showCost && type === "sale" && <Tile k="이익 (공급가-원가)" v={`${won(sum.profit)} (${sum.supply ? ((sum.profit / sum.supply) * 100).toFixed(1) : 0}%)`} />}
      </div>

      <div className="space-y-2 md:hidden">
        {rows.map((r) => (
          <Link key={r.id} href={`/v/${type}/${r.id}`} className="card block p-3">
            <div className="flex justify-between text-sm"><b className="text-blue-700">{r.partner}</b><b className="tabular-nums">{won(r.total)}</b></div>
            <div className="flex justify-between text-xs text-slate-400"><span>{r.date} · {r.no}</span><span>{summary(r)}</span></div>
          </Link>
        ))}
      </div>
      <div className="card hidden overflow-x-auto md:block">
        <table className="table">
          <thead>
            <tr>
              <th>날짜</th><th>전표번호</th><th>거래처</th><th>품목</th><th className="num">공급가액</th><th className="num">부가세</th><th className="num">합계</th>
              {type !== "quote" && <th className="num">{type === "sale" ? "입금" : "지급"}</th>}
              {showCost && type === "sale" && <th className="num">이익</th>}
              <th>작성</th><th />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.date}</td>
                <td><Link href={`/v/${type}/${r.id}`} className="text-blue-700 hover:underline">{r.no}</Link></td>
                <td className="font-medium">{r.partner}</td>
                <td className="max-w-64 truncate text-slate-600">{summary(r)}</td>
                <td className="num">{won(r.supply)}</td>
                <td className="num text-slate-500">{won(r.vat)}</td>
                <td className="num font-medium">{won(r.total)}</td>
                {type !== "quote" && <td className="num text-slate-600">{r.paid ? won(r.paid) : ""}</td>}
                {showCost && type === "sale" && <td className={`num ${r.supply - r.cost < 0 ? "text-red-600" : "text-slate-600"}`}>{won(r.supply - r.cost)}</td>}
                <td className="text-xs text-slate-400">{r.user}</td>
                <td><a href={`/print/${r.id}`} target="_blank" className="text-xs text-slate-500 hover:underline">인쇄</a></td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={11} className="py-10 text-center text-slate-400">이 기간에 전표가 없습니다.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Tile({ k, v }: { k: string; v: string }) {
  return <div className="card p-3"><div className="text-xs text-slate-500">{k}</div><div className="font-bold tabular-nums">{v}</div></div>;
}
