import Link from "next/link";
import { and, asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { freeSearch } from "@/lib/search";
import { incomingQty, itemStocks } from "@/lib/ledger";
import { num, won } from "@/lib/format";
import { PageHeader } from "@/components/Field";
import { SearchBar } from "@/components/SearchBar";

type SP = Promise<{ q?: string; wh?: string; cat?: string; low?: string }>;

export default async function StockPage({ searchParams }: { searchParams: SP }) {
  const s = await requireSession();
  const sp = await searchParams;
  const showCost = can(s.role, "cost.view");
  const it = schema.items;
  const [whs, cats] = await Promise.all([
    db.select().from(schema.warehouses).where(eq(schema.warehouses.active, true)).orderBy(asc(schema.warehouses.code)),
    db.select().from(schema.categories).orderBy(asc(schema.categories.sortOrder)),
  ]);
  const conds = [eq(it.active, true), ...freeSearch(sp.q, [it.name, it.spec, it.code, it.brand, it.model, it.barcode])];
  if (sp.cat) conds.push(eq(it.categoryId, Number(sp.cat)));
  const items = await db.select().from(it).where(and(...conds)).orderBy(asc(it.name), asc(it.spec)).limit(1000);
  const whId = Number(sp.wh) || undefined;
  const [stocks, incoming] = await Promise.all([itemStocks({ ids: items.map((i) => i.id), warehouseId: whId }), incomingQty(items.map((i) => i.id))]);
  let rows = items.map((i) => ({ ...i, stock: stocks.get(i.id) ?? 0 }));
  if (sp.low === "1") rows = rows.filter((r) => r.safetyStock > 0 && r.stock < r.safetyStock);
  const totalValue = rows.reduce((a, r) => a + Math.max(0, r.stock) * r.purchasePrice, 0);
  const lowCount = rows.filter((r) => r.safetyStock > 0 && r.stock < r.safetyStock).length;

  return (
    <div>
      <PageHeader title="재고 현황" desc="이월재고 + 매입 − 매출. 입고예정 = 진행 중인 수입 건 수량. 품목을 누르면 수불부가 나옵니다." />
      <SearchBar defaultValue={sp.q} placeholder="품목 검색">
        <select name="wh" defaultValue={sp.wh ?? ""} className="input w-auto">
          <option value="">전체 창고</option>
          {whs.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
        <select name="cat" defaultValue={sp.cat ?? ""} className="input w-auto">
          <option value="">전체 분류</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <label className="flex items-center gap-1 text-xs text-slate-500"><input type="checkbox" name="low" value="1" defaultChecked={sp.low === "1"} /> 안전재고 미달</label>
      </SearchBar>
      <div className="mb-3 flex flex-wrap gap-4 text-sm">
        <span>{rows.length}개 품목</span>
        <span className={lowCount ? "font-semibold text-red-600" : ""}>안전재고 미달 {lowCount}개</span>
        {showCost && <span>재고 금액(원가) <b>{won(totalValue)}원</b></span>}
      </div>
      <div className="card overflow-x-auto">
        <table className="table">
          <thead>
            <tr><th>코드</th><th>품목</th><th>규격</th><th className="num">현재고</th><th>단위</th><th className="hidden md:table-cell num">묶음 환산</th><th className="num">안전재고</th><th className="num">입고예정</th>
              {showCost && <><th className="num">원가</th><th className="num">재고금액</th></>}</tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const low = r.safetyStock > 0 && r.stock < r.safetyStock;
              return (
                <tr key={r.id}>
                  <td className="text-slate-500">{r.code}</td>
                  <td><Link href={`/stock/${r.id}`} className="font-medium text-blue-700 hover:underline">{r.name}</Link></td>
                  <td>{r.spec}</td>
                  <td className={`num font-semibold ${r.stock < 0 ? "text-red-700" : low ? "text-red-600" : ""}`}>{num(r.stock)}</td>
                  <td className="text-slate-500">{r.unit}</td>
                  <td className="hidden md:table-cell num text-slate-500">{r.boxQty > 1 ? `${Math.floor(r.stock / r.boxQty)}${r.boxUnit} ${num(r.stock % r.boxQty)}${r.unit}` : ""}</td>
                  <td className="num text-slate-400">{r.safetyStock ? num(r.safetyStock) : ""}</td>
                  <td className="num text-purple-700">{incoming.get(r.id) ? `+${num(incoming.get(r.id)!)}` : ""}</td>
                  {showCost && <><td className="num text-slate-500">{won(r.purchasePrice)}</td><td className="num">{won(Math.max(0, r.stock) * r.purchasePrice)}</td></>}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
