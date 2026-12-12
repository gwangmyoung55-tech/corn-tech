import Link from "next/link";
import { sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { won } from "@/lib/format";
import { getSettings } from "@/lib/settings";

export default async function Home() {
  const s = await requireSession();
  const settings = await getSettings();
  const [counts] = await db.execute<{ partners: number; items: number; low: number; ar: number; ap: number }>(sql`
    select
      (select count(*)::int from ${schema.partners} where active) as partners,
      (select count(*)::int from ${schema.items} where active) as items,
      (select count(*)::int from ${schema.items} where active and safety_stock > 0 and opening_stock < safety_stock) as low,
      (select coalesce(sum(opening_balance) filter (where opening_balance > 0), 0)::float from ${schema.partners} where active) as ar,
      (select coalesce(-sum(opening_balance) filter (where opening_balance < 0), 0)::float from ${schema.partners} where active) as ap
  `).then((r) => r.rows);

  const showMoney = can(s.role, "partner.balance");
  const tiles = [
    { label: "거래처", value: `${counts.partners}곳`, href: "/partners" },
    { label: "품목", value: `${counts.items}개`, href: "/items" },
    { label: "안전재고 미달", value: `${counts.low}개`, href: "/items?low=1", warn: counts.low > 0 },
    ...(showMoney
      ? [
          { label: "받을 돈 (미수금)", value: `${won(counts.ar)}원`, href: "/partners?bal=ar" },
          { label: "줄 돈 (미지급금)", value: `${won(counts.ap)}원`, href: "/partners?bal=ap" },
        ]
      : []),
  ];

  const missingCompany = !settings.company.name;

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold">안녕하세요, {s.name}님</h1>
      {missingCompany && can(s.role, "settings.edit") && (
        <Link href="/settings" className="block rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
          ⚠️ 회사 정보가 아직 없습니다. <b>환경설정</b>에서 상호·사업자번호를 입력하세요. (거래명세표에 인쇄됩니다)
        </Link>
      )}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} className="card p-4 hover:border-blue-300">
            <div className="text-xs text-slate-500">{t.label}</div>
            <div className={`mt-1 text-lg font-bold tabular-nums ${t.warn ? "text-red-600" : ""}`}>{t.value}</div>
          </Link>
        ))}
      </div>
      <p className="text-xs text-slate-400">* 지금은 이월(시작) 재고·잔액 기준입니다. 2단계에서 매출·매입 전표가 생기면 실시간으로 바뀝니다.</p>

      <section className="card p-4">
        <h2 className="mb-3 font-semibold">개발 진행 상황</h2>
        <ol className="space-y-2 text-sm">
          {[
            ["1단계", "로그인·권한, 거래처·품목·창고 등록, 엑셀 일괄 등록", "완료"],
            ["2단계", "매출·매입 거래명세표, 재고 자동 반영, 미수·미지급, 명세표 인쇄", "다음"],
            ["3단계", "수입 관리 (일본 엔화, 부대비용 배분 → 입고원가)", "예정"],
            ["4단계", "입금·출금, 자금, 보고서, 대시보드", "예정"],
            ["5단계", "전자세금계산서, 알림톡·문자, 바코드", "예정"],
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
