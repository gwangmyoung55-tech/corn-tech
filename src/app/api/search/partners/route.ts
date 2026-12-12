import { and, asc, eq, ne, or } from "drizzle-orm";
import { db, schema } from "@/db";
import { getSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { freeSearch } from "@/lib/search";
import { partnerBalances } from "@/lib/ledger";

/** GET /api/search/partners?q=&type=sale|purchase|quote */
export async function GET(req: Request) {
  const s = await getSession();
  if (!s) return Response.json([], { status: 401 });
  const u = new URL(req.url);
  const q = u.searchParams.get("q") ?? "";
  const type = u.searchParams.get("type");
  const p = schema.partners;
  const conds = [eq(p.active, true), ...freeSearch(q, [p.name, p.code, p.phone, p.mobile, p.ceo, p.contactName, p.bizNo])];
  // 매출·견적은 매입처/수입처를 제외, 매입은 매출처 제외
  if (type === "sale" || type === "quote") conds.push(or(eq(p.kind, "sales"), eq(p.kind, "both"))!);
  if (type === "purchase") conds.push(ne(p.kind, "sales"));
  const rows = await db.select().from(p).where(and(...conds)).orderBy(asc(p.name)).limit(50);
  const showBal = can(s.role, "partner.balance");
  const bal = showBal ? await partnerBalances(rows.map((r) => r.id)) : new Map<number, number>();
  return Response.json(rows.map((r) => ({
    id: r.id, code: r.code, name: r.name, ceo: r.ceo, phone: r.phone || r.mobile, kind: r.kind,
    priceGrade: r.priceGrade, currency: r.currency,
    balance: showBal ? bal.get(r.id) ?? 0 : null, creditLimit: showBal ? r.creditLimit : null,
  })));
}
