import { idParam } from "@/lib/params";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { won } from "@/lib/format";
import { PAY_METHOD_LABEL, today } from "@/lib/calc";
import { PageHeader } from "@/components/Field";

type Row = { kind: "sale" | "purchase" | "in" | "out"; date: string; ord: number; vid: number | null; no: string | null; text: string | null; amount: number; method: string | null; adjust: boolean };

/** 거래처 원장: 기간 중 매출·매입·입금·출금과 잔액 흐름 */
export default async function PartnerLedger({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const s = await requireSession("partner.balance");
  const { id } = await params;
  const sp = await searchParams;
  const p = await db.query.partners.findFirst({ where: eq(schema.partners.id, idParam(id)) });
  if (!p) notFound();
  const td = today();
  const from = sp.from || td.slice(0, 5) + "01-01";
  const to = sp.to || td;

  const [{ bal: opening }] = (await db.execute<{ bal: number }>(sql`
    select (${p.openingBalance}::numeric
      + coalesce((select sum(case when type='sale' then total_amount else -total_amount end) from vouchers
          where partner_id = ${p.id} and deleted_at is null and type in ('sale','purchase') and date < ${from}), 0)
      + coalesce((select sum(case when direction='out' then amount else -amount end) from payments
          where partner_id = ${p.id} and deleted_at is null and date < ${from}), 0))::float as bal`)).rows;

  const rows = (await db.execute<Row>(sql`
    select type::text as kind, date, id * 2 as ord, id as vid, no,
      (select item_name from voucher_lines where voucher_id = v.id order by line_no limit 1) || coalesce(' 외 ' || nullif((select count(*) from voucher_lines where voucher_id = v.id) - 1, 0) || '건', '') as text,
      total_amount::float as amount, null as method, false as adjust
    from vouchers v where partner_id = ${p.id} and deleted_at is null and type in ('sale','purchase') and date between ${from} and ${to}
    union all
    select direction::text, y.date, coalesce(y.voucher_id * 2 + 1, 999999999), y.voucher_id, null, y.memo, y.amount::float, y.method::text, y.adjust
    from payments y where partner_id = ${p.id} and deleted_at is null and date between ${from} and ${to}
    order by date, ord`)).rows;

  let bal = opening;
  const lines = rows.map((r) => {
    bal += r.kind === "sale" || r.kind === "out" ? r.amount : -r.amount;
    return { ...r, bal };
  });
  const sum = (k: Row["kind"]) => rows.filter((r) => r.kind === k).reduce((a, r) => a + r.amount, 0);
  const canOpen = (k: string) => (k === "sale" ? can(s.role, "voucher.sale") : can(s.role, "voucher.purchase"));
  const balText = (b: number) => (b >= 0 ? won(b) : `-${won(-b)}`);

  return (
    <div className="max-w-5xl">
      <PageHeader title={`거래처 원장: ${p.name}`} desc="잔액: + 받을 돈 / − 줄 돈">
        <Link href={`/partners/${p.id}`} className="btn-secondary">거래처 정보</Link>
        <Link href="/balances" className="btn-secondary">미수·미지급 현황</Link>
      </PageHeader>
      <form className="mb-3 flex flex-wrap items-center gap-2">
        <input type="date" name="from" defaultValue={from} className="input w-auto" />
        <span className="text-slate-400">~</span>
        <input type="date" name="to" defaultValue={to} className="input w-auto" />
        <button className="btn-secondary">조회</button>
      </form>
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>날짜</th><th>구분</th><th>내용</th><th className="num">매출</th><th className="num">매입</th><th className="num">입금</th><th className="num">출금</th><th className="num">잔액</th></tr></thead>
          <tbody>
            <tr className="bg-slate-50"><td>{from}</td><td colSpan={6} className="text-slate-500">전기 이월</td><td className="num font-semibold">{balText(opening)}</td></tr>
            {lines.map((r, i) => (
              <tr key={i}>
                <td>{r.date}</td>
                <td>{r.adjust ? <span className="text-amber-700">잔액조정</span> : <>{{ sale: "매출", purchase: "매입", in: "입금", out: "출금" }[r.kind]}{r.method && <span className="text-xs text-slate-400"> ({PAY_METHOD_LABEL[r.method as keyof typeof PAY_METHOD_LABEL]})</span>}</>}</td>
                <td className="max-w-72 truncate text-slate-600">
                  {r.no && (canOpen(r.kind) ? <Link href={`/v/${r.kind}/${r.vid}`} className="mr-1 text-blue-700 hover:underline">{r.no}</Link> : <span className="mr-1">{r.no}</span>)}
                  {r.text}
                </td>
                <td className="num">{r.kind === "sale" ? won(r.amount) : ""}</td>
                <td className="num">{r.kind === "purchase" ? won(r.amount) : ""}</td>
                <td className="num">{r.kind === "in" ? won(r.amount) : ""}</td>
                <td className="num">{r.kind === "out" ? won(r.amount) : ""}</td>
                <td className={`num font-semibold ${r.bal < 0 ? "text-red-600" : ""}`}>{balText(r.bal)}</td>
              </tr>
            ))}
            <tr className="bg-slate-50 font-semibold">
              <td colSpan={3}>기간 합계</td>
              <td className="num">{won(sum("sale"))}</td><td className="num">{won(sum("purchase"))}</td>
              <td className="num">{won(sum("in"))}</td><td className="num">{won(sum("out"))}</td>
              <td className={`num ${bal < 0 ? "text-red-600" : ""}`}>{balText(bal)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
