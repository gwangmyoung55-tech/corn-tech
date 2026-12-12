import Link from "next/link";
import { and, asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { freeSearch } from "@/lib/search";
import { itemStocks } from "@/lib/ledger";
import { getSettings } from "@/lib/settings";
import { num, won } from "@/lib/format";
import { PageHeader } from "@/components/Field";
import { SearchBar } from "@/components/SearchBar";

type SP = Promise<{ q?: string; cat?: string; low?: string; off?: string }>;

export default async function ItemsPage({ searchParams }: { searchParams: SP }) {
  const s = await requireSession();
  const sp = await searchParams;
  const it = schema.items;
  const showCost = can(s.role, "cost.view");
  const settings = await getSettings();
  const cats = await db.select().from(schema.categories).orderBy(asc(schema.categories.sortOrder), asc(schema.categories.name));
  const catName = new Map(cats.map((c) => [c.id, c.name]));

  const conds = [
    eq(it.active, sp.off !== "1"),
    ...freeSearch(sp.q, [it.name, it.spec, it.code, it.brand, it.model, it.barcode, it.memo]),
  ];
  if (sp.cat) conds.push(eq(it.categoryId, Number(sp.cat)));
  const raw = await db.select().from(it).where(and(...conds)).orderBy(asc(it.name), asc(it.spec)).limit(500);
  const stocks = await itemStocks({ ids: raw.map((r) => r.id) });
  let rows = raw.map((r) => ({ ...r, stock: stocks.get(r.id) ?? 0 }));
  if (sp.low === "1") rows = rows.filter((r) => r.safetyStock > 0 && r.stock < r.safetyStock);
  const g = settings.priceGradeNames;

  return (
    <div>
      <PageHeader title="품목" desc="품명·규격·코드·브랜드·모델·바코드 어느 글자로든 검색. 띄어쓰기로 여러 단어 (예: 소켓 17)">
        <Link href="/items/categories" className="btn-secondary">분류 관리</Link>
        {can(s.role, "item.edit") && <Link href="/items/new" className="btn-primary">+ 품목 등록</Link>}
      </PageHeader>
      <SearchBar defaultValue={sp.q} placeholder="품목 검색 (예: 임팩트 18V)">
        <select name="cat" defaultValue={sp.cat ?? ""} className="input w-auto">
          <option value="">전체 분류</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <label className="flex items-center gap-1 text-xs text-slate-500">
          <input type="checkbox" name="low" value="1" defaultChecked={sp.low === "1"} /> 안전재고 미달
        </label>
        <label className="flex items-center gap-1 text-xs text-slate-500">
          <input type="checkbox" name="off" value="1" defaultChecked={sp.off === "1"} /> 사용중지만
        </label>
      </SearchBar>

      {/* 스마트폰: 카드 목록 */}
      <div className="space-y-2 md:hidden">
        {rows.map((r) => {
          const low = r.safetyStock > 0 && r.stock < r.safetyStock;
          return (
            <Link key={r.id} href={`/items/${r.id}`} className="card block p-3">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-blue-700">{r.name} <span className="text-slate-600">{r.spec}</span>
                    {r.originCountry === "JP" && <span className="badge ml-1 bg-red-50 text-red-600">JP</span>}</div>
                  <div className="text-xs text-slate-400">{[r.code, r.brand, r.categoryId && catName.get(r.categoryId)].filter(Boolean).join(" · ")}</div>
                </div>
                <div className={`text-right text-sm tabular-nums ${low ? "font-semibold text-red-600" : ""}`}>
                  {num(r.stock)} <span className="text-xs text-slate-400">{r.unit}</span>
                </div>
              </div>
              <div className="mt-1 flex gap-3 text-xs tabular-nums text-slate-600">
                <span>{g[0]} {won(r.price1)}</span><span>{g[1]} {won(r.price2)}</span>
                {showCost && <span className="text-slate-400">원가 {won(r.purchasePrice)}</span>}
              </div>
            </Link>
          );
        })}
        {rows.length === 0 && <p className="py-10 text-center text-slate-400">품목이 없습니다.</p>}
      </div>

      <div className="card hidden overflow-x-auto md:block">
        <table className="table">
          <thead>
            <tr>
              <th>코드</th><th>품명</th><th>규격</th><th>브랜드</th><th>분류</th><th>단위</th>
              <th className="num">재고</th><th className="num">안전재고</th>
              <th className="num">{g[0]}</th><th className="num">{g[1]}</th>
              {showCost && <><th className="num">원가</th><th className="num">마진({g[1]})</th></>}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const low = r.safetyStock > 0 && r.stock < r.safetyStock;
              const margin = r.price2 > 0 && r.purchasePrice > 0 ? ((r.price2 - r.purchasePrice) / r.price2) * 100 : null;
              return (
                <tr key={r.id}>
                  <td className="text-slate-500">{r.code}</td>
                  <td>
                    <Link href={`/items/${r.id}`} className="font-medium text-blue-700 hover:underline">{r.name}</Link>
                    {r.originCountry === "JP" && <span className="badge ml-1 bg-red-50 text-red-600">JP</span>}
                  </td>
                  <td>{r.spec}</td>
                  <td className="text-slate-600">{r.brand}</td>
                  <td className="text-slate-500">{r.categoryId ? catName.get(r.categoryId) : ""}</td>
                  <td className="text-slate-500">{r.unit}{r.boxQty > 1 && ` (${r.boxUnit}=${r.boxQty})`}</td>
                  <td className={`num ${low ? "font-semibold text-red-600" : ""}`}>{num(r.stock)}</td>
                  <td className="num text-slate-400">{r.safetyStock ? num(r.safetyStock) : ""}</td>
                  <td className="num">{won(r.price1)}</td>
                  <td className="num">{won(r.price2)}</td>
                  {showCost && (
                    <>
                      <td className="num text-slate-600">{won(r.purchasePrice)}</td>
                      <td className={`num ${margin !== null && margin < 10 ? "text-red-600" : "text-slate-600"}`}>{margin === null ? "" : `${margin.toFixed(1)}%`}</td>
                    </>
                  )}
                </tr>
              );
            })}
            {rows.length === 0 && <tr><td colSpan={12} className="py-10 text-center text-slate-400">품목이 없습니다.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-slate-400">{rows.length}개{rows.length === 500 && " (최대 500개까지 표시, 검색어로 좁혀주세요)"}</p>
    </div>
  );
}
