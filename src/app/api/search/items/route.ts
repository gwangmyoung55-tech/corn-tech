import { and, asc, eq, or } from "drizzle-orm";
import { db, schema } from "@/db";
import { getSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { freeSearch } from "@/lib/search";
import { itemStocks, lastPrices } from "@/lib/ledger";
import { resolvePrice } from "@/lib/pricing";

/** GET /api/search/items?q=&type=&partnerId=&warehouseId= */
export async function GET(req: Request) {
  const s = await getSession();
  if (!s) return Response.json([], { status: 401 });
  const u = new URL(req.url);
  const q = (u.searchParams.get("q") ?? "").trim();
  const type = (u.searchParams.get("type") ?? "sale") as "sale" | "purchase" | "quote";
  const partnerId = Number(u.searchParams.get("partnerId")) || 0;
  const warehouseId = Number(u.searchParams.get("warehouseId")) || undefined;
  const it = schema.items;

  // 바코드/코드 정확히 일치하면 그 품목 하나만
  let rows = q ? await db.select().from(it).where(and(eq(it.active, true), or(eq(it.barcode, q), eq(it.code, q)))) : [];
  if (!rows.length) {
    rows = await db.select().from(it)
      .where(and(eq(it.active, true), ...freeSearch(q, [it.name, it.spec, it.code, it.brand, it.model, it.barcode])))
      .orderBy(asc(it.name), asc(it.spec)).limit(50);
  }
  const ids = rows.map((r) => r.id);
  const [stocks, last, partner] = await Promise.all([
    itemStocks({ ids, warehouseId }),
    partnerId ? lastPrices(partnerId, type === "purchase" ? "purchase" : "sale", ids) : Promise.resolve(new Map<number, number>()),
    partnerId ? db.query.partners.findFirst({ where: eq(schema.partners.id, partnerId) }) : Promise.resolve(undefined),
  ]);
  const showCost = can(s.role, "cost.view");
  return Response.json(rows.map((r) => {
    const { price, source } = resolvePrice(r, type, partner?.priceGrade ?? 1, last.get(r.id));
    return {
      id: r.id, code: r.code, name: r.name, spec: r.spec, brand: r.brand, unit: r.unit,
      boxUnit: r.boxUnit, boxQty: r.boxQty, taxFree: r.taxFree, stock: stocks.get(r.id) ?? 0,
      price, priceSource: source, cost: showCost ? r.purchasePrice : null,
      foreignPrice: showCost ? r.foreignPrice : null, wholesale: r.price2,
    };
  }));
}
