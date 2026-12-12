"use server";
import { eq, and, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { audit } from "@/lib/audit";
import { safe, type FormState } from "@/lib/action";
import { toNum, toStr } from "@/lib/format";

const kinds = ["sales", "purchase", "import", "both"] as const;

export async function savePartner(id: number | null, _prev: FormState, fd: FormData): Promise<FormState> {
  return safe(async () => {
  const s = await requireSession("partner.edit");
  const v = {
    code: String(fd.get("code") ?? "").trim(),
    name: String(fd.get("name") ?? "").trim(),
    kind: z.enum(kinds).parse(fd.get("kind")),
    bizNo: toStr(fd.get("bizNo")), ceo: toStr(fd.get("ceo")),
    bizType: toStr(fd.get("bizType")), bizItem: toStr(fd.get("bizItem")),
    phone: toStr(fd.get("phone")), mobile: toStr(fd.get("mobile")), fax: toStr(fd.get("fax")),
    email: toStr(fd.get("email")), zip: toStr(fd.get("zip")), address: toStr(fd.get("address")),
    contactName: toStr(fd.get("contactName")),
    priceGrade: Math.min(5, Math.max(1, toNum(fd.get("priceGrade")) || 1)),
    country: (toStr(fd.get("country")) ?? "KR").toUpperCase(),
    currency: (toStr(fd.get("currency")) ?? "KRW").toUpperCase(),
    salesRepId: toNum(fd.get("salesRepId")) || null,
    memo: toStr(fd.get("memo")),
    ...(can(s.role, "partner.balance")
      ? { creditLimit: toNum(fd.get("creditLimit")), openingBalance: toNum(fd.get("openingBalance")) }
      : {}),
  };
  if (!v.name) throw new Error("상호를 입력하세요.");
  if (!v.code) v.code = await nextPartnerCode(v.kind);

  const dup = await db.select({ id: schema.partners.id }).from(schema.partners)
    .where(id ? and(eq(schema.partners.code, v.code), ne(schema.partners.id, id)) : eq(schema.partners.code, v.code));
  if (dup.length) throw new Error(`관리코드 ${v.code} 는 이미 사용 중입니다.`);

  if (id) {
    await db.update(schema.partners).set({ ...v, updatedAt: new Date() }).where(eq(schema.partners.id, id));
    await audit(s.uid, "update", "partner", id, v);
  } else {
    const [row] = await db.insert(schema.partners).values(v).returning({ id: schema.partners.id });
    id = row.id;
    await audit(s.uid, "create", "partner", id, v);
  }
  revalidatePath("/partners");
  redirect(fd.get("_next") === "new" ? "/partners/new?saved=1" : "/partners");
  });
}

export async function setPartnerActive(id: number, active: boolean) {
  const s = await requireSession("partner.edit");
  await db.update(schema.partners).set({ active, updatedAt: new Date() }).where(eq(schema.partners.id, id));
  await audit(s.uid, active ? "activate" : "deactivate", "partner", id);
  revalidatePath("/partners");
  redirect("/partners");
}

/** 자동 관리코드: 매출처 C0001, 매입처 S0001, 수입처 J0001 */
async function nextPartnerCode(kind: (typeof kinds)[number]) {
  const prefix = kind === "import" ? "J" : kind === "purchase" ? "S" : "C";
  const rows = await db.select({ code: schema.partners.code }).from(schema.partners);
  const max = rows
    .map((r) => r.code.match(new RegExp(`^${prefix}(\\d+)$`))?.[1])
    .filter(Boolean)
    .reduce((m, n) => Math.max(m, Number(n)), 0);
  return `${prefix}${String(max + 1).padStart(4, "0")}`;
}
