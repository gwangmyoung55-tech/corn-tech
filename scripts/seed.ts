/**
 * 초기 데이터 생성
 *   npm run seed          → 관리자 계정, 기본 창고, 기본 분류, 환경설정
 *   npm run seed:sample   → 위 + 테스트용 샘플 거래처/품목 (실제 자료 넣기 전 연습용)
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "../src/db/schema";
import { DEFAULT_SETTINGS } from "../src/lib/settings";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema });
const sample = process.argv.includes("--sample");

async function main() {
  // 1) 관리자 계정
  const exists = await db.query.users.findFirst();
  if (!exists) {
    await db.insert(schema.users).values({
      loginId: "admin",
      name: "관리자",
      role: "admin",
      passwordHash: await bcrypt.hash("admin1234", 10),
    });
    console.log("관리자 계정 생성: 아이디 admin / 비밀번호 admin1234  (로그인 후 꼭 변경하세요)");
  }

  // 2) 환경설정
  await db.insert(schema.settings).values({ key: "app", value: DEFAULT_SETTINGS }).onConflictDoNothing();

  // 3) 기본 창고
  await db
    .insert(schema.warehouses)
    .values([{ code: "W01", name: "본사 창고", isDefault: true }])
    .onConflictDoNothing();

  // 3-1) 기본 자금 계좌
  if (!(await db.query.accounts.findFirst())) {
    await db.insert(schema.accounts).values([
      { kind: "cash", name: "현금 시재", isDefault: true },
      { kind: "bank", name: "주거래 통장", isDefault: true },
      { kind: "card", name: "카드 매출 (카드사 미수)", isDefault: true },
      { kind: "bill", name: "받을 어음", isDefault: true },
    ]);
  }

  // 4) 기본 분류
  const cats = ["전동공구", "수공구", "절삭공구", "측정공구", "공압공구", "철물", "안전용품", "소모품", "부품"];
  await db
    .insert(schema.categories)
    .values(cats.map((name, i) => ({ name, sortOrder: i + 1 })))
    .onConflictDoNothing();

  if (sample) await seedSample();
  console.log("완료");
}

async function seedSample() {
  const catRows = await db.select().from(schema.categories);
  const cat = (n: string) => catRows.find((c) => c.name === n)?.id ?? null;

  await db
    .insert(schema.partners)
    .values([
      { code: "C001", name: "(샘플)대한공구상사", kind: "sales", ceo: "김대한", phone: "02-111-2222", bizNo: "123-45-67890", priceGrade: 2, creditLimit: 5000000, openingBalance: 1200000, address: "서울시 구로구 공구상가 1동 101호" },
      { code: "C002", name: "(샘플)한빛건설 자재팀", kind: "sales", ceo: "이한빛", phone: "031-333-4444", priceGrade: 4, creditLimit: 20000000, openingBalance: 3500000 },
      { code: "C003", name: "(샘플)동네철물점", kind: "sales", ceo: "박동네", mobile: "010-5555-6666", priceGrade: 1 },
      { code: "S001", name: "(샘플)국내공구유통", kind: "purchase", ceo: "최유통", phone: "02-777-8888", openingBalance: -800000 },
      { code: "J001", name: "(샘플)Tokyo Tool Trading Co.", kind: "import", country: "JP", currency: "JPY", contactName: "Tanaka", email: "sample@example.com" },
      { code: "J002", name: "(샘플)Osaka Hardware Ltd.", kind: "import", country: "JP", currency: "JPY", contactName: "Suzuki" },
    ])
    .onConflictDoNothing();

  type S = typeof schema.items.$inferInsert;
  const jp = (o: S): S => ({ originCountry: "JP", foreignCurrency: "JPY", ...o });
  await db
    .insert(schema.items)
    .values([
      jp({ code: "T-0001", name: "충전 임팩트 드라이버", spec: "18V 본체", brand: "샘플브랜드A", model: "ID-18X", categoryId: cat("전동공구"), foreignPrice: 15800, purchasePrice: 168000, price1: 239000, price2: 205000, price3: 198000, price4: 192000, safetyStock: 5, openingStock: 12, openingCost: 168000, serialTracked: true, hsCode: "8467.29" }),
      jp({ code: "T-0002", name: "충전 드릴 드라이버", spec: "18V 2.0Ah 세트", brand: "샘플브랜드A", model: "DD-18S", categoryId: cat("전동공구"), foreignPrice: 22000, purchasePrice: 231000, price1: 329000, price2: 285000, price3: 275000, price4: 268000, safetyStock: 3, openingStock: 6, openingCost: 231000, serialTracked: true, hsCode: "8467.21" }),
      jp({ code: "H-0101", name: "라쳇 핸들", spec: "1/2\"", brand: "샘플브랜드B", model: "RH4", categoryId: cat("수공구"), foreignPrice: 4200, purchasePrice: 43000, price1: 65000, price2: 55000, price3: 52000, price4: 50000, safetyStock: 10, openingStock: 25, openingCost: 43000, hsCode: "8204.11" }),
      jp({ code: "H-0102", name: "복스 소켓", spec: "1/2\" 17mm", brand: "샘플브랜드B", model: "S4-17", categoryId: cat("수공구"), unit: "EA", boxUnit: "BOX", boxQty: 10, foreignPrice: 520, purchasePrice: 5400, price1: 9000, price2: 7500, price3: 7000, price4: 6800, safetyStock: 30, openingStock: 120, openingCost: 5400 }),
      jp({ code: "H-0201", name: "드라이버 비트", spec: "+2 x 65mm", brand: "샘플브랜드C", model: "B-265", categoryId: cat("소모품"), unit: "EA", boxUnit: "BOX", boxQty: 10, foreignPrice: 180, purchasePrice: 1900, price1: 3500, price2: 2800, price3: 2600, price4: 2500, safetyStock: 100, openingStock: 400, openingCost: 1900 }),
      jp({ code: "C-0301", name: "초경 엔드밀", spec: "4날 10mm", brand: "샘플브랜드D", model: "EM4-10", categoryId: cat("절삭공구"), foreignPrice: 3900, purchasePrice: 40000, price1: 62000, price2: 52000, price3: 49000, price4: 47000, safetyStock: 5, openingStock: 8, openingCost: 40000 }),
      { code: "M-0401", name: "줄자", spec: "5.5m x 25mm", brand: "국산샘플", categoryId: cat("측정공구"), unit: "EA", boxUnit: "BOX", boxQty: 12, purchasePrice: 4200, price1: 8000, price2: 6000, price3: 5600, price4: 5400, safetyStock: 24, openingStock: 60, openingCost: 4200, barcode: "8800000000011" },
      { code: "F-0501", name: "육각 볼트", spec: "M10 x 30", brand: "국산샘플", categoryId: cat("철물"), unit: "EA", boxUnit: "BOX", boxQty: 100, purchasePrice: 60, price1: 150, price2: 100, price3: 90, price4: 85, safetyStock: 500, openingStock: 2000, openingCost: 60 },
      { code: "P-0601", name: "안전장갑", spec: "L 코팅", brand: "국산샘플", categoryId: cat("안전용품"), unit: "켤레", boxUnit: "타", boxQty: 12, purchasePrice: 700, price1: 1500, price2: 1100, price3: 1000, price4: 950, safetyStock: 120, openingStock: 50, openingCost: 700 },
    ])
    .onConflictDoNothing();
  console.log("샘플 거래처 6곳, 품목 9개 생성 (이름 앞에 '(샘플)' 표시 또는 샘플브랜드)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => pool.end());
