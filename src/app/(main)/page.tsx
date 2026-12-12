import Link from "next/link";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { won } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { itemStocks, partnerBalances } from "@/lib/ledger";
import { today, VOUCHER_LABEL } from "@/lib/calc";
import { accountBalances } from "@/lib/money";

export default async function Home() {
  const s = await requireSession();
  const settings = await getSettings();
  const td = today();
  const month = td.slice(0, 8) + "01";
  const showMoney = can(s.role, "partner.balance");
  const showCost = can(s.role, "cost.view");
  const canSale = can(s.role, "voucher.sale");

  const [[agg], items, bals, recent] = await Promise.all([
    db.execute<{ today_sales: number; month_sales: number; month_supply: number; month_cost: number; month_purchase: number; today_count: number }>(sql`
      select
        coalesce(sum(total_amount) filter (where type='sale' and date = ${td}), 0)::float as today_sales,
        count(*) filter (where type='sale' and date = ${td})::int as today_count,
        coalesce(sum(total_amount) filter (where type='sale' and date >= ${month}), 0)::float as month_sales,
        coalesce(sum(supply_amount) filter (where type='sale' and date >= ${month}), 0)::float as month_supply,
        coalesce(sum(cost_amount) filter (where type='sale' and date >= ${month}), 0)::float as month_cost,
        coalesce(sum(total_amount) filter (where type='purchase' and date >= ${month}), 0)::float as month_purchase
      from vouchers where deleted_at is null`).then((r) => r.rows),
    db.select({ id: schema.items.id, safety: schema.items.safetyStock }).from(schema.items).where(eq(schema.items.active, true)),
    showMoney ? partnerBalances() : Promise.resolve(new Map<number, number>()),
    canSale
      ? db.select({ id: schema.vouchers.id, type: schema.vouchers.type, no: schema.vouchers.no, date: schema.vouchers.date, total: schema.vouchers.totalAmount, partner: schema.partners.name })
          .from(schema.vouchers).innerJoin(schema.partners, eq(schema.partners.id, schema.vouchers.partnerId))
          .where(and(isNull(schema.vouchers.deletedAt), can(s.role, "voucher.purchase") ? undefined : sql`${schema.vouchers.type} <> 'purchase'`))
          .orderBy(desc(schema.vouchers.id)).limit(8)
      : Promise.resolve([]),
  ]);
  const stocks = await itemStocks({ ids: items.map((i) => i.id) });
  const [imp] = (await db.execute<{ open: number; late: number }>(sql`
    select count(*)::int as open, count(*) filter (where eta_date < ${td})::int as late
    from imports where deleted_at is null and status in ('ordered','shipped','arrived','cleared')`)).rows;
  const low = items.filter((i) => i.safety > 0 && (stocks.get(i.id) ?? 0) < i.safety).length;
  const manageMoney = can(s.role, "money.manage");
  let cash = 0, bank = 0;
  if (manageMoney) {
    const accs = await db.select({ id: schema.accounts.id, kind: schema.accounts.kind }).from(schema.accounts).where(eq(schema.accounts.active, true));
    const ab = await accountBalances();
    for (const a of accs) { if (a.kind === "cash") cash += ab.get(a.id) ?? 0; else if (a.kind === "bank") bank += ab.get(a.id) ?? 0; }
  }
  let ar = 0, ap = 0;
  for (const b of bals.values()) { if (b > 0) ar += b; else ap -= b; }

  const tiles = [
    ...(canSale ? [
      { label: `오늘 매출 (${agg.today_count}건)`, value: `${won(agg.today_sales)}원`, href: `/v/sale?from=${td}&to=${td}` },
      { label: "이번 달 매출", value: `${won(agg.month_sales)}원`, href: "/v/sale" },
    ] : []),
    ...(showCost ? [{ label: "이번 달 이익", value: `${won(agg.month_supply - agg.month_cost)}원`, sub: agg.month_supply ? `이익률 ${(((agg.month_supply - agg.month_cost) / agg.month_supply) * 100).toFixed(1)}%` : "", href: "/v/sale" }] : []),
    ...(showMoney ? [
      { label: "받을 돈 (미수금)", value: `${won(ar)}원`, href: "/balances?tab=ar" },
      { label: "줄 돈 (미지급금)", value: `${won(ap)}원`, href: "/balances?tab=ap" },
    ] : []),
    ...(manageMoney ? [{ label: "현금 · 통장 잔고", value: `${won(cash + bank)}원`, sub: `현금 ${won(cash)} · 통장 ${won(bank)}`, href: "/accounts" }] : []),
    { label: "안전재고 미달", value: `${low}개`, href: "/stock?low=1", warn: low > 0 },
    ...(can(s.role, "voucher.purchase") && settings.modules.import ? [{ label: "진행 중 수입", value: `${imp.open}건`, sub: imp.late ? `입항 지연 ${imp.late}건` : "", href: "/imports", warn: imp.late > 0 }] : []),
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-xl font-bold">안녕하세요, {s.name}님</h1>
        <div className="ml-auto flex gap-2">
          {canSale && <Link href="/v/sale/new" className="btn-primary">+ 매출 입력</Link>}
          {can(s.role, "voucher.purchase") && <Link href="/v/purchase/new" className="btn-secondary">+ 매입 입력</Link>}
          {can(s.role, "money.collect") && <Link href="/money" className="btn-secondary">+ 입금·출금</Link>}
        </div>
      </div>
      {!settings.company.name && can(s.role, "settings.edit") && (
        <Link href="/settings" className="block rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
          ⚠️ 회사 정보가 아직 없습니다. <b>환경설정</b>에서 상호·사업자번호를 입력하세요. (거래명세표에 인쇄됩니다)
        </Link>
      )}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} className="card p-4 hover:border-blue-300">
            <div className="text-xs text-slate-500">{t.label}</div>
            <div className={`mt-1 text-lg font-bold tabular-nums ${"warn" in t && t.warn ? "text-red-600" : ""}`}>{t.value}</div>
            {"sub" in t && t.sub && <div className="text-xs text-slate-400">{t.sub}</div>}
          </Link>
        ))}
      </div>

      {recent.length > 0 && (
        <section className="card p-4">
          <h2 className="mb-2 font-semibold">최근 전표</h2>
          <ul className="divide-y divide-slate-100 text-sm">
            {recent.map((r) => (
              <li key={r.id}>
                <Link href={`/v/${r.type}/${r.id}`} className="flex items-center gap-2 py-1.5 hover:bg-slate-50">
                  <span className={`badge ${r.type === "sale" ? "bg-blue-100 text-blue-700" : r.type === "purchase" ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-600"}`}>{VOUCHER_LABEL[r.type]}</span>
                  <span className="text-slate-400">{r.date}</span>
                  <span className="truncate font-medium">{r.partner}</span>
                  <span className="ml-auto tabular-nums">{won(r.total)}원</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card p-4">
        <h2 className="mb-3 font-semibold">개발 진행 상황</h2>
        <ol className="space-y-2 text-sm">
          {[
            ["1단계", "로그인·권한, 거래처·품목·창고 등록, 엑셀 일괄 등록", "완료"],
            ["2단계", "매출·매입·견적 전표, 재고 자동 반영, 미수·미지급, 명세표 인쇄", "완료"],
            ["3단계", "수입 관리 (일본 엔화, 부대비용 배분 → 입고원가, 송금·환차)", "완료"],
            ["4단계", "입금·출금, 경비, 계좌·자금 관리, 보고서 (자금 일보·일계표·매출 분석·손익)", "완료"],
            ["5단계", "전자세금계산서, 알림톡·문자, 바코드", "다음"],
            ["추후", "A/S 수리 접수 (환경설정에서 켜기)", "예정"],
          ].map(([step, text, st]) => (
            <li key={step} className="flex items-start gap-2">
              <span className={`badge ${st === "완료" ? "bg-green-100 text-green-700" : st === "다음" ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-500"}`}>{st}</span>
              <span><b>{step}</b> · {text}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
