import Link from "next/link";
import { and, asc, eq, or } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { freeSearch } from "@/lib/search";
import { partnerBalances } from "@/lib/ledger";
import { PARTNER_KIND_LABELS, won } from "@/lib/format";
import { PageHeader } from "@/components/Field";
import { SearchBar } from "@/components/SearchBar";
import type { PartnerKind } from "@/db/schema";

type SP = Promise<{ q?: string; kind?: string; off?: string }>;

export default async function PartnersPage({ searchParams }: { searchParams: SP }) {
  const s = await requireSession();
  const sp = await searchParams;
  const p = schema.partners;
  const showBal = can(s.role, "partner.balance");

  const conds = [
    eq(p.active, sp.off !== "1"),
    ...freeSearch(sp.q, [p.name, p.code, p.phone, p.mobile, p.ceo, p.contactName, p.bizNo, p.memo, p.address]),
  ];
  if (sp.kind && sp.kind in PARTNER_KIND_LABELS) {
    const k = sp.kind as PartnerKind;
    conds.push(k === "sales" || k === "purchase" ? or(eq(p.kind, k), eq(p.kind, "both"))! : eq(p.kind, k));
  }
  const raw = await db.select().from(p).where(and(...conds)).orderBy(asc(p.name)).limit(500);
  const bals = showBal ? await partnerBalances(raw.map((r) => r.id)) : new Map<number, number>();
  const rows = raw.map((r) => ({ ...r, balance: bals.get(r.id) ?? 0 }));

  return (
    <div>
      <PageHeader title="거래처" desc="상호·코드·전화·대표자·담당자·주소 어느 글자로든 검색됩니다. ( / 키 = 검색창)">
        {can(s.role, "partner.edit") && <Link href="/partners/new" className="btn-primary">+ 거래처 등록</Link>}
      </PageHeader>
      <SearchBar defaultValue={sp.q} placeholder="거래처 검색 (예: 대한, 010-1234)">
        <select name="kind" defaultValue={sp.kind ?? ""} className="input w-auto">
          <option value="">전체 구분</option>
          {Object.entries(PARTNER_KIND_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <label className="flex items-center gap-1 text-xs text-slate-500">
          <input type="checkbox" name="off" value="1" defaultChecked={sp.off === "1"} /> 사용중지만
        </label>
      </SearchBar>

      {/* 스마트폰: 카드 목록 (전화번호 누르면 바로 전화) */}
      <div className="space-y-2 md:hidden">
        {rows.map((r) => (
          <div key={r.id} className="card p-3">
            <div className="flex items-start gap-2">
              <Link href={`/partners/${r.id}`} className="min-w-0 flex-1">
                <div className="font-medium text-blue-700">{r.name}</div>
                <div className="text-xs text-slate-400">{[r.code, r.ceo, r.contactName && `담당 ${r.contactName}`].filter(Boolean).join(" · ")}</div>
              </Link>
              <KindBadge kind={r.kind} />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
              {r.mobile && <a href={`tel:${r.mobile}`} className="btn-secondary px-2 py-1">📱 {r.mobile}</a>}
              {r.phone && <a href={`tel:${r.phone}`} className="btn-secondary px-2 py-1">☎ {r.phone}</a>}
              {showBal && r.balance !== 0 && (
                <span className={`ml-auto tabular-nums ${r.balance < 0 ? "text-red-600" : ""}`}>잔액 {won(r.balance)}원</span>
              )}
            </div>
          </div>
        ))}
        {rows.length === 0 && <p className="py-10 text-center text-slate-400">거래처가 없습니다.</p>}
      </div>

      <div className="card hidden overflow-x-auto md:block">
        <table className="table">
          <thead>
            <tr>
              <th>코드</th><th>상호</th><th>구분</th><th>대표자</th><th>전화</th><th>휴대폰</th><th>담당자</th><th>단가등급</th>
              {showBal && <><th className="num">현재 잔액</th><th className="num">외상한도</th></>}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="text-slate-500">{r.code}</td>
                <td><Link href={`/partners/${r.id}`} className="font-medium text-blue-700 hover:underline">{r.name}</Link></td>
                <td><KindBadge kind={r.kind} /></td>
                <td>{r.ceo}</td>
                <td>{r.phone && <a href={`tel:${r.phone}`}>{r.phone}</a>}</td>
                <td>{r.mobile && <a href={`tel:${r.mobile}`}>{r.mobile}</a>}</td>
                <td>{r.contactName}</td>
                <td className="text-center">{r.kind === "import" ? r.currency : r.priceGrade}</td>
                {showBal && (
                  <>
                    <td className={`num ${r.balance < 0 ? "text-red-600" : ""}`}><Link href={`/partners/${r.id}/ledger`} className="hover:underline">{won(r.balance)}</Link></td>
                    <td className="num text-slate-500">{r.creditLimit ? won(r.creditLimit) : "-"}</td>
                  </>
                )}
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={10} className="py-10 text-center text-slate-400">거래처가 없습니다.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-slate-400">{rows.length}곳{rows.length === 500 && " (최대 500곳까지 표시, 검색어로 좁혀주세요)"}</p>
    </div>
  );
}

function KindBadge({ kind }: { kind: PartnerKind }) {
  const c = { sales: "bg-blue-100 text-blue-700", purchase: "bg-amber-100 text-amber-700", import: "bg-purple-100 text-purple-700", both: "bg-slate-100 text-slate-700" }[kind];
  return <span className={`badge ${c}`}>{PARTNER_KIND_LABELS[kind]}</span>;
}
