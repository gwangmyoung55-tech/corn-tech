import { db, schema } from "@/db";
import { eq } from "drizzle-orm";

export type CompanyInfo = {
  name: string; bizNo: string; ceo: string; bizType: string; bizItem: string;
  address: string; phone: string; fax: string; email: string; bankAccount: string;
};
export type Modules = { import: boolean; as: boolean; barcode: boolean };

export type AppSettings = {
  company: CompanyInfo;
  priceGradeNames: string[]; // 단가등급 1~5 이름
  modules: Modules;
  baseCurrency: string;
  importCurrency: string; // 주 수입 통화
  defaultExchangeRate: number; // 1 외화당 원 (JPY는 1엔당, 예: 9.2)
};

export const DEFAULT_SETTINGS: AppSettings = {
  company: { name: "", bizNo: "", ceo: "", bizType: "도소매", bizItem: "공구", address: "", phone: "", fax: "", email: "", bankAccount: "" },
  priceGradeNames: ["소매가", "도매가", "대리점가", "특판가", "기타"],
  modules: { import: true, as: false, barcode: false },
  baseCurrency: "KRW",
  importCurrency: "JPY",
  defaultExchangeRate: 9.2,
};

export async function getSettings(): Promise<AppSettings> {
  const rows = await db.select().from(schema.settings).where(eq(schema.settings.key, "app"));
  const v = (rows[0]?.value ?? {}) as Partial<AppSettings>;
  return {
    ...DEFAULT_SETTINGS,
    ...v,
    company: { ...DEFAULT_SETTINGS.company, ...(v.company ?? {}) },
    modules: { ...DEFAULT_SETTINGS.modules, ...(v.modules ?? {}) },
  };
}

export async function saveSettings(s: AppSettings) {
  await db
    .insert(schema.settings)
    .values({ key: "app", value: s })
    .onConflictDoUpdate({ target: schema.settings.key, set: { value: s, updatedAt: new Date() } });
}
