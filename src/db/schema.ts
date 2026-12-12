import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  numeric,
  timestamp,
  jsonb,
  pgEnum,
  index,
} from "drizzle-orm/pg-core";

/* ───────────── 공통 ───────────── */

const money = (name: string) => numeric(name, { precision: 18, scale: 2, mode: "number" });
const qty = (name: string) => numeric(name, { precision: 18, scale: 3, mode: "number" });
const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
};

/* ───────────── 사용자 / 권한 ───────────── */

// admin=사장(관리자), accounting=경리, sales=영업, warehouse=창고
export const roleEnum = pgEnum("user_role", ["admin", "accounting", "sales", "warehouse"]);

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  loginId: text("login_id").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: roleEnum("role").notNull().default("sales"),
  phone: text("phone"),
  active: boolean("active").notNull().default(true),
  ...timestamps,
});

/* ───────────── 환경설정 (회사정보, 모듈 켜기/끄기, 단가등급 이름 등) ───────────── */

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

/* ───────────── 거래처 ───────────── */

// sales=매출처, purchase=매입처(국내), import=수입처(해외), both=매출·매입 겸용
export const partnerKindEnum = pgEnum("partner_kind", ["sales", "purchase", "import", "both"]);

export const partners = pgTable(
  "partners",
  {
    id: serial("id").primaryKey(),
    code: text("code").notNull().unique(), // 관리코드
    name: text("name").notNull(), // 상호
    kind: partnerKindEnum("kind").notNull().default("sales"),
    bizNo: text("biz_no"), // 사업자번호
    ceo: text("ceo"), // 대표자
    bizType: text("biz_type"), // 업태
    bizItem: text("biz_item"), // 종목
    phone: text("phone"),
    mobile: text("mobile"),
    fax: text("fax"),
    email: text("email"), // 세금계산서·명세표 수신 메일
    zip: text("zip"),
    address: text("address"),
    contactName: text("contact_name"), // 담당자
    priceGrade: integer("price_grade").notNull().default(1), // 단가등급 1~5
    creditLimit: money("credit_limit").notNull().default(0), // 외상한도 (0 = 제한없음)
    openingBalance: money("opening_balance").notNull().default(0), // 이월잔액 (+미수 / -미지급)
    country: text("country").notNull().default("KR"),
    currency: text("currency").notNull().default("KRW"), // 수입처는 JPY 등
    salesRepId: integer("sales_rep_id").references(() => users.id), // 담당 영업사원
    memo: text("memo"),
    active: boolean("active").notNull().default(true),
    ...timestamps,
  },
  (t) => [index("partners_name_idx").on(t.name)],
);

/* ───────────── 품목 ───────────── */

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(), // 대분류: 전동공구, 수공구, 절삭공구, 철물 ...
  sortOrder: integer("sort_order").notNull().default(0),
});

export const items = pgTable(
  "items",
  {
    id: serial("id").primaryKey(),
    code: text("code").notNull().unique(), // 관리코드 (품번)
    name: text("name").notNull(), // 품명
    spec: text("spec"), // 규격 (예: 10mm, 1/2")
    brand: text("brand"), // 브랜드/제조사
    model: text("model"), // 모델명
    categoryId: integer("category_id").references(() => categories.id),
    unit: text("unit").notNull().default("EA"), // 기본(낱개) 단위
    boxUnit: text("box_unit").notNull().default("BOX"), // 묶음 단위
    boxQty: integer("box_qty").notNull().default(1), // 묶음 1개 = 낱개 몇 개
    barcode: text("barcode"),
    hsCode: text("hs_code"), // 수입 HS코드
    originCountry: text("origin_country"), // 원산지 (JP 등)
    purchasePrice: money("purchase_price").notNull().default(0), // 최근 입고원가(원)
    foreignCurrency: text("foreign_currency"), // 수입 통화 (JPY)
    foreignPrice: money("foreign_price").notNull().default(0), // 수입 외화단가
    price1: money("price1").notNull().default(0), // 단가등급1 (기본: 소매가)
    price2: money("price2").notNull().default(0), // 단가등급2 (기본: 도매가)
    price3: money("price3").notNull().default(0),
    price4: money("price4").notNull().default(0),
    price5: money("price5").notNull().default(0),
    safetyStock: qty("safety_stock").notNull().default(0), // 안전(적정)재고
    openingStock: qty("opening_stock").notNull().default(0), // 이월재고
    openingCost: money("opening_cost").notNull().default(0), // 이월단가(원가)
    serialTracked: boolean("serial_tracked").notNull().default(false), // 시리얼 관리 (A/S 대비)
    taxFree: boolean("tax_free").notNull().default(false), // 면세품
    memo: text("memo"),
    active: boolean("active").notNull().default(true),
    ...timestamps,
  },
  (t) => [index("items_name_idx").on(t.name), index("items_barcode_idx").on(t.barcode)],
);

/* ───────────── 창고 ───────────── */

export const warehouses = pgTable("warehouses", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  isDefault: boolean("is_default").notNull().default(false),
  memo: text("memo"),
  active: boolean("active").notNull().default(true),
});

/* ───────────── 작업 이력 (누가 언제 무엇을 바꿨는지) ───────────── */

export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  action: text("action").notNull(), // create / update / deactivate / import / login
  entity: text("entity").notNull(), // partner / item / ...
  entityId: integer("entity_id"),
  detail: jsonb("detail"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type Partner = typeof partners.$inferSelect;
export type Item = typeof items.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Warehouse = typeof warehouses.$inferSelect;
export type Role = (typeof roleEnum.enumValues)[number];
export type PartnerKind = (typeof partnerKindEnum.enumValues)[number];
