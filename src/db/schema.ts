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

/* ═════════════ 2단계: 전표 (거래명세표) ═════════════ */

// sale=매출, purchase=매입, quote=견적서(재고·잔액에 영향 없음)
export const voucherTypeEnum = pgEnum("voucher_type", ["sale", "purchase", "quote"]);
// separate=부가세 별도, included=부가세 포함, none=부가세 없음(면세/영세)
export const vatModeEnum = pgEnum("vat_mode", ["separate", "included", "none"]);

export const vouchers = pgTable(
  "vouchers",
  {
    id: serial("id").primaryKey(),
    type: voucherTypeEnum("type").notNull(),
    no: text("no").notNull().unique(), // 전표번호 S-20261212-001
    date: text("date").notNull(), // YYYY-MM-DD
    partnerId: integer("partner_id").notNull().references(() => partners.id),
    warehouseId: integer("warehouse_id").references(() => warehouses.id),
    vatMode: vatModeEnum("vat_mode").notNull().default("separate"),
    supplyAmount: money("supply_amount").notNull().default(0), // 공급가액
    vatAmount: money("vat_amount").notNull().default(0), // 부가세
    totalAmount: money("total_amount").notNull().default(0), // 합계
    costAmount: money("cost_amount").notNull().default(0), // 원가 합계 (매출 이익 계산용)
    salesRepId: integer("sales_rep_id").references(() => users.id),
    userId: integer("user_id").references(() => users.id), // 작성자
    sourceId: integer("source_id"), // 견적서에서 전환된 경우 원본
    importId: integer("import_id"), // 수입 입고로 자동 생성된 매입 전표 (수입 관리에서만 수정)
    memo: text("memo"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [index("vouchers_date_idx").on(t.type, t.date), index("vouchers_partner_idx").on(t.partnerId)],
);

export const voucherLines = pgTable(
  "voucher_lines",
  {
    id: serial("id").primaryKey(),
    voucherId: integer("voucher_id").notNull().references(() => vouchers.id, { onDelete: "cascade" }),
    lineNo: integer("line_no").notNull(),
    itemId: integer("item_id").notNull().references(() => items.id),
    itemName: text("item_name").notNull(), // 당시 품명 (나중에 품목명이 바뀌어도 명세표 그대로)
    spec: text("spec"),
    unit: text("unit"),
    qty: qty("qty").notNull(), // 낱개 기준 수량. 음수 = 반품
    unitPrice: money("unit_price").notNull().default(0),
    supply: money("supply").notNull().default(0),
    vat: money("vat").notNull().default(0),
    unitCost: money("unit_cost").notNull().default(0), // 당시 원가
    memo: text("memo"),
  },
  (t) => [index("voucher_lines_item_idx").on(t.itemId)],
);

/* ═════════════ 입금·출금 (2단계는 전표 동시 입금만, 4단계에서 별도 화면) ═════════════ */

export const payDirEnum = pgEnum("pay_dir", ["in", "out"]); // in=입금(받음), out=출금(지급)
export const payMethodEnum = pgEnum("pay_method", ["cash", "bank", "card", "bill", "etc"]);

export const payments = pgTable(
  "payments",
  {
    id: serial("id").primaryKey(),
    date: text("date").notNull(),
    partnerId: integer("partner_id").notNull().references(() => partners.id),
    direction: payDirEnum("direction").notNull(),
    method: payMethodEnum("method").notNull().default("cash"),
    amount: money("amount").notNull(),
    voucherId: integer("voucher_id").references(() => vouchers.id),
    accountId: integer("account_id"), // 돈이 오간 계좌 (없으면 결제방법의 기본 계좌)
    adjust: boolean("adjust").notNull().default(false), // 할인·잔액조정 (돈은 안 움직이고 잔액만)
    userId: integer("user_id").references(() => users.id),
    memo: text("memo"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [index("payments_partner_idx").on(t.partnerId)],
);

export type Voucher = typeof vouchers.$inferSelect;
export type VoucherLine = typeof voucherLines.$inferSelect;
export type VoucherType = (typeof voucherTypeEnum.enumValues)[number];
export type VatMode = (typeof vatModeEnum.enumValues)[number];
export type PayMethod = (typeof payMethodEnum.enumValues)[number];

/* ═════════════ 3단계: 수입 관리 ═════════════ */

// ordered=발주, shipped=선적, arrived=입항, cleared=통관, received=입고완료, cancelled=취소
export const importStatusEnum = pgEnum("import_status", ["ordered", "shipped", "arrived", "cleared", "received", "cancelled"]);
export const allocMethodEnum = pgEnum("alloc_method", ["amount", "qty", "weight"]);

export const imports = pgTable("imports", {
  id: serial("id").primaryKey(),
  no: text("no").notNull().unique(), // IM-20261212-001
  partnerId: integer("partner_id").notNull().references(() => partners.id), // 수입처
  status: importStatusEnum("status").notNull().default("ordered"),
  currency: text("currency").notNull().default("JPY"),
  exchangeRate: numeric("exchange_rate", { precision: 14, scale: 6, mode: "number" }).notNull(), // 장부 환율: 1 외화당 원
  incoterms: text("incoterms"), // FOB, CIF, EXW ...
  orderDate: text("order_date").notNull(),
  shipDate: text("ship_date"), // 선적(ETD)
  etaDate: text("eta_date"), // 입항 예정
  arrivalDate: text("arrival_date"),
  clearDate: text("clear_date"), // 통관
  receivedDate: text("received_date"), // 입고
  blNo: text("bl_no"),
  invoiceNo: text("invoice_no"),
  declNo: text("decl_no"), // 수입신고번호
  warehouseId: integer("warehouse_id").references(() => warehouses.id),
  voucherId: integer("voucher_id"), // 입고 시 생성된 매입 전표
  userId: integer("user_id").references(() => users.id),
  memo: text("memo"),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  ...timestamps,
});

export const importLines = pgTable("import_lines", {
  id: serial("id").primaryKey(),
  importId: integer("import_id").notNull().references(() => imports.id, { onDelete: "cascade" }),
  lineNo: integer("line_no").notNull(),
  itemId: integer("item_id").notNull().references(() => items.id),
  qty: qty("qty").notNull(),
  foreignPrice: numeric("foreign_price", { precision: 18, scale: 4, mode: "number" }).notNull(), // 외화 단가
  weight: numeric("weight", { precision: 14, scale: 3, mode: "number" }).notNull().default(0), // 이 줄 총중량 kg
  memo: text("memo"),
});

export const importCosts = pgTable("import_costs", {
  id: serial("id").primaryKey(),
  importId: integer("import_id").notNull().references(() => imports.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(), // 해상운임, 관세, 통관수수료 ...
  amount: money("amount").notNull(), // 원화
  alloc: allocMethodEnum("alloc").notNull().default("amount"),
  include: boolean("include").notNull().default(true), // 원가 포함 여부 (수입부가세는 제외)
  vendor: text("vendor"), // 청구처 (운송사, 관세사)
  date: text("date"),
  memo: text("memo"),
});

export const importRemittances = pgTable("import_remittances", {
  id: serial("id").primaryKey(),
  importId: integer("import_id").notNull().references(() => imports.id),
  date: text("date").notNull(),
  foreignAmount: money("foreign_amount").notNull(),
  rate: numeric("rate", { precision: 14, scale: 6, mode: "number" }).notNull(), // 실제 송금 환율 (1 외화당 원)
  krwActual: money("krw_actual").notNull(), // 실제 나간 원화
  paymentId: integer("payment_id").references(() => payments.id), // 장부환율로 잡힌 출금
  memo: text("memo"),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export type Import = typeof imports.$inferSelect;
export type ImportStatus = (typeof importStatusEnum.enumValues)[number];
export type AllocMethod = (typeof allocMethodEnum.enumValues)[number];

/* ═════════════ 4단계: 자금 ═════════════ */

// cash=현금, bank=통장, card=카드(카드사 미수), bill=어음 보관
export const accountKindEnum = pgEnum("account_kind", ["cash", "bank", "card", "bill"]);

export const accounts = pgTable("accounts", {
  id: serial("id").primaryKey(),
  kind: accountKindEnum("kind").notNull(),
  name: text("name").notNull(),
  bankName: text("bank_name"),
  accountNo: text("account_no"),
  openingBalance: money("opening_balance").notNull().default(0), // 시작 잔고
  isDefault: boolean("is_default").notNull().default(false), // 같은 종류 중 기본 계좌
  active: boolean("active").notNull().default(true),
  memo: text("memo"),
});

// expense=경비(일반관리비), income=기타수입(이자 등)
export const entryKindEnum = pgEnum("entry_kind", ["expense", "income"]);

export const cashEntries = pgTable(
  "cash_entries",
  {
    id: serial("id").primaryKey(),
    date: text("date").notNull(),
    kind: entryKindEnum("kind").notNull(),
    category: text("category").notNull(), // 계정과목: 급여, 임차료, 운반비 ...
    accountId: integer("account_id").notNull().references(() => accounts.id),
    amount: money("amount").notNull(), // 실제 오간 금액 (부가세 포함)
    vat: money("vat").notNull().default(0), // 그중 부가세 (매입세액 공제분)
    vendor: text("vendor"), // 거래처/상대방
    importId: integer("import_id"), // 수입 부대비용 지급이면 해당 수입 건
    userId: integer("user_id").references(() => users.id),
    memo: text("memo"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [index("cash_entries_date_idx").on(t.date)],
);

export const transfers = pgTable("transfers", {
  id: serial("id").primaryKey(),
  date: text("date").notNull(),
  fromAccountId: integer("from_account_id").notNull().references(() => accounts.id),
  toAccountId: integer("to_account_id").notNull().references(() => accounts.id),
  amount: money("amount").notNull(), // 보낸 금액
  fee: money("fee").notNull().default(0), // 수수료 (받는 쪽은 amount - fee)
  userId: integer("user_id").references(() => users.id),
  memo: text("memo"),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  ...timestamps,
});

export type Account = typeof accounts.$inferSelect;
export type AccountKind = (typeof accountKindEnum.enumValues)[number];
