import Link from "next/link";
import { asc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireSession } from "@/lib/session";
import { partnerBalances } from "@/lib/ledger";
import { won } from "@/lib/format";
import { PageHeader } from "@/components/Field";

/** 미수금(받을 돈)·미지급금(줄 돈) 현황 */
export default async function Balances({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await requireSession("partner.balance");
  const { tab = "ar" } = await searchParams;
  const partners = await db.select().from(schema.partners).where(eq(schema.partners.active, true)).orderBy(asc(schema.partners.name));
  const bal = await partnerBalances(partners.map((p) => p.id));
  const last = new Map((await db.execute<{ pid: number; d: string }>(sql`
    select partner_id as pid, max(date) as d from vouchers where deleted_at is null and type in ('sale','purchase') group by partner_id`)).rows.map((r) => [r.pid, r.d]));
  const lastPay = new Map((await db.execute<{ pid: number; d: string }>(sql`
    select partner_id as pid, max(date) as d from payments where deleted_at is null group by partner_id`)).rows.map((r) => [r.pid, r.d]));

  const all = partners.map((p) => ({ ...p, bal: bal.get(p.id) ?? 0 }));
  const ar = all.filter((p) => p.bal > 0).sort((a, b) => b.bal - a.bal);
  const ap = all.filter((p) => p.bal < 0).sort((a, b) => a.bal - b.bal);
  const rows = tab === "ap" ? ap : ar;
  const total = (xs: typeof all) => xs.reduce((a, p) => a + Math.abs(p.bal), 0);

  return (
    <div className="max-w-5xl">
      <PageHeader title="미수·미지급 현황" desc="거래처를 누르면 원장(거래 내역)이 나옵니다." />
      <div className="mb-3 flex gap-2">
        <Link href="?tab=ar" className={tab !== "ap" ? "btn-primary" : "btn-secondary"}>받을 돈 (미수금) {won(total(ar))}원 · {ar.length}곳</Link>
        <Link href="?tab=ap" className={tab === "ap" ? "btn-primary" : "btn-secondary"}>줄 돈 (미지급금) {won(total(ap))}원 · {ap.length}곳</Link>
      </div>
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>거래처</th><th>전화</th><th className="num">{tab === "ap" ? "줄 돈" : "받을 돈"}</th>{tab !== "ap" && <th className="num">외상한도</th>}<th>최근 거래</th><th>최근 입출금</th></tr></thead>
          <tbody>
            {rows.map((p) => {
              const over = tab !== "ap" && p.creditLimit > 0 && p.bal > p.creditLimit;
              return (
                <tr key={p.id} className={over ? "bg-red-50" : ""}>
                  <td><Link href={`/partners/${p.id}/ledger`} className="font-medium text-blue-700 hover:underline">{p.name}</Link></td>
                  <td>{(p.phone || p.mobile) && <a href={`tel:${p.phone || p.mobile}`}>{p.phone || p.mobile}</a>}</td>
                  <td className={`num font-semibold ${over ? "text-red-600" : ""}`}>{won(Math.abs(p.bal))}</td>
                  {tab !== "ap" && <td className="num text-slate-500">{p.creditLimit ? `${won(p.creditLimit)}${over ? " 초과" : ""}` : "-"}</td>}
                  <td className="text-slate-500">{last.get(p.id) ?? "-"}</td>
                  <td className="text-slate-500">{lastPay.get(p.id) ?? "-"}</td>
                </tr>
              );
            })}
            {rows.length === 0 && <tr><td colSpan={6} className="py-10 text-center text-slate-400">없습니다.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
