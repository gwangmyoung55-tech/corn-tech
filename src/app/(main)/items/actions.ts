"use server";
import { eq, and, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { requireSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { audit } from "@/lib/audit";
import { safe, type FormState } from "@/lib/action";
import { toNum, toStr } from "@/lib/format";

export async function saveItem(id: number | null, _prev: FormState, fd: FormData): Promise<FormState> {
  return safe(async () => {
  const s = await requireSession("item.edit");
  const showCost = can(s.role, "cost.view");
  const v = {
    code: String(fd.get("code") ?? "").trim(),
    name: String(fd.get("name") ?? "").trim(),
    spec: toStr(fd.get("spec")), brand: toStr(fd.get("brand")), model: toStr(fd.get("model")),
    categoryId: toNum(fd.get("categoryId")) || null,
    unit: toStr(fd.get("unit")) ?? "EA",
    boxUnit: toStr(fd.get("boxUnit")) ?? "BOX",
    boxQty: Math.max(1, Math.round(toNum(fd.get("boxQty")) || 1)),
    barcode: toStr(fd.get("barcode")),
    hsCode: toStr(fd.get("hsCode")),
    originCountry: toStr(fd.get("originCountry"))?.toUpperCase() ?? null,
    price1: toNum(fd.get("price1")), price2: toNum(fd.get("price2")), price3: toNum(fd.get("price3")),
    price4: toNum(fd.get("price4")), price5: toNum(fd.get("price5")),
    safetyStock: toNum(fd.get("safetyStock")),
    openingStock: toNum(fd.get("openingStock")),
    serialTracked: fd.get("serialTracked") === "on",
    taxFree: fd.get("taxFree") === "on",
    memo: toStr(fd.get("memo")),
    ...(showCost
      ? {
          purchasePrice: toNum(fd.get("purchasePrice")),
          openingCost: toNum(fd.get("openingCost")),
          foreignCurrency: toStr(fd.get("foreignCurrency"))?.toUpperCase() ?? null,
          foreignPrice: toNum(fd.get("foreignPrice")),
        }
      : {}),
  };
  if (!v.name) throw new Error("품명을 입력하세요.");
  if (!v.code) v.code = await nextItemCode();

  const dup = await db.select({ id: schema.items.id }).from(schema.items)
    .where(id ? and(eq(schema.items.code, v.code), ne(schema.items.id, id)) : eq(schema.items.code, v.code));
  if (dup.length) throw new Error(`관리코드 ${v.code} 는 이미 사용 중입니다.`);

  if (id) {
    await db.update(schema.items).set({ ...v, updatedAt: new Date() }).where(eq(schema.items.id, id));
    await audit(s.uid, "update", "item", id, v);
  } else {
    const [row] = await db.insert(schema.items).values(v).returning({ id: schema.items.id });
    await audit(s.uid, "create", "item", row.id, v);
  }
  revalidatePath("/items");
  redirect(fd.get("_next") === "new" ? "/items/new?saved=1" : "/items");
  });
}

export async function setItemActive(id: number, active: boolean) {
  const s = await requireSession("item.edit");
  await db.update(schema.items).set({ active, updatedAt: new Date() }).where(eq(schema.items.id, id));
  await audit(s.uid, active ? "activate" : "deactivate", "item", id);
  revalidatePath("/items");
  redirect("/items");
}

async function nextItemCode() {
  const [r] = await db.execute<{ n: number }>(sql`select count(*)::int + 1 as n from ${schema.items}`).then((x) => x.rows);
  let n = r.n;
  for (;;) {
    const code = `P${String(n).padStart(5, "0")}`;
    const e = await db.select({ id: schema.items.id }).from(schema.items).where(eq(schema.items.code, code));
    if (!e.length) return code;
    n++;
  }
}

/* ── 분류 ── */
export async function addCategory(fd: FormData) {
  const s = await requireSession("item.edit");
  const name = String(fd.get("name") ?? "").trim();
  if (!name) return;
  await db.insert(schema.categories).values({ name, sortOrder: 999 }).onConflictDoNothing();
  await audit(s.uid, "create", "category", null, { name });
  revalidatePath("/items/categories");
}

export async function renameCategory(id: number, fd: FormData) {
  const s = await requireSession("item.edit");
  const name = String(fd.get("name") ?? "").trim();
  const sortOrder = toNum(fd.get("sortOrder"));
  if (!name) return;
  await db.update(schema.categories).set({ name, sortOrder }).where(eq(schema.categories.id, id));
  await audit(s.uid, "update", "category", id, { name, sortOrder });
  revalidatePath("/items/categories");
}

export async function deleteCategory(id: number) {
  const s = await requireSession("item.edit");
  const used = await db.select({ id: schema.items.id }).from(schema.items).where(eq(schema.items.categoryId, id)).limit(1);
  if (used.length) throw new Error("이 분류를 쓰는 품목이 있어 삭제할 수 없습니다. 품목의 분류를 먼저 바꾸세요.");
  await db.delete(schema.categories).where(eq(schema.categories.id, id));
  await audit(s.uid, "delete", "category", id);
  revalidatePath("/items/categories");
}
