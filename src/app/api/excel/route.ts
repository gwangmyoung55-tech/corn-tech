import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { getSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { buildWorkbook, ITEM_COLS, PARTNER_COLS } from "@/lib/excel";
import { PARTNER_KIND_LABELS } from "@/lib/format";

/** GET /api/excel?kind=partners|items&mode=template|export */
export async function GET(req: Request) {
  const s = await getSession();
  if (!s) return new Response("로그인이 필요합니다.", { status: 401 });
  const url = new URL(req.url);
  const kind = url.searchParams.get("kind");
  const mode = url.searchParams.get("mode") ?? "template";
  const date = new Date().toISOString().slice(0, 10);

  let buf: Buffer, name: string;
  if (kind === "partners") {
    const showBal = can(s.role, "partner.balance");
    const cols = showBal ? PARTNER_COLS : PARTNER_COLS.filter((c) => c.key !== "creditLimit" && c.key !== "openingBalance");
    const rows = mode === "export"
      ? (await db.select().from(schema.partners).orderBy(asc(schema.partners.code))).map((p) => ({ ...p, kind: PARTNER_KIND_LABELS[p.kind] }))
      : [{ name: "(예시)OO공구상사", kind: "매출처", ceo: "홍길동", phone: "02-000-0000", priceGrade: 2, openingBalance: 150000 }];
    buf = await buildWorkbook("거래처", cols, rows, true);
    name = mode === "export" ? `거래처목록_${date}.xlsx` : "거래처_등록양식.xlsx";
  } else if (kind === "items") {
    const showCost = can(s.role, "cost.view");
    const costKeys = ["purchasePrice", "openingCost", "foreignPrice", "foreignCurrency"];
    const cols = showCost ? ITEM_COLS : ITEM_COLS.filter((c) => !costKeys.includes(c.key));
    let rows: Record<string, unknown>[];
    if (mode === "export") {
      const cats = new Map((await db.select().from(schema.categories)).map((c) => [c.id, c.name]));
      rows = (await db.select().from(schema.items).orderBy(asc(schema.items.code)))
        .map((i) => ({ ...i, category: i.categoryId ? cats.get(i.categoryId) : "" }));
    } else {
      rows = [{ name: "(예시)복스 소켓", spec: '1/2" 17mm', brand: "OO", category: "수공구", unit: "EA", boxUnit: "BOX", boxQty: 10, price1: 9000, price2: 7500, openingStock: 120, originCountry: "JP", foreignCurrency: "JPY", foreignPrice: 520 }];
    }
    buf = await buildWorkbook("품목", cols, rows, true);
    name = mode === "export" ? `품목목록_${date}.xlsx` : "품목_등록양식.xlsx";
  } else {
    return new Response("kind 오류", { status: 400 });
  }
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(name)}`,
    },
  });
}
