import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { AccountKind, PayMethod } from "@/db/schema";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export const ACCOUNT_KIND_LABEL: Record<AccountKind, string> = { cash: "현금", bank: "통장", card: "카드", bill: "어음" };
export const methodToKind = (m: PayMethod): AccountKind => (m === "cash" ? "cash" : m === "card" ? "card" : m === "bill" ? "bill" : "bank");
export const kindToMethod = (k: AccountKind): PayMethod => (k === "cash" ? "cash" : k === "card" ? "card" : k === "bill" ? "bill" : "bank");

/** 결제방법의 기본 계좌 (같은 종류 중 '기본' 표시 → 없으면 첫 계좌) */
export async function defaultAccountId(tx: Tx | typeof db, method: PayMethod): Promise<number | null> {
  const [a] = await tx.select({ id: schema.accounts.id }).from(schema.accounts)
    .where(and(eq(schema.accounts.kind, methodToKind(method)), eq(schema.accounts.active, true)))
    .orderBy(sql`${schema.accounts.isDefault} desc`, asc(schema.accounts.id)).limit(1);
  return a?.id ?? null;
}

/** 계좌가 비어 있는 예전 입출금은 결제방법의 기본 계좌로 계산 */
export const PAY_ACCOUNT = sql.raw(`coalesce(y.account_id, (select a.id from accounts a where a.kind = (case y.method when 'cash' then 'cash' when 'card' then 'card' when 'bill' then 'bill' else 'bank' end)::account_kind order by a.active desc, a.is_default desc, a.id limit 1))`);

/** 수입 송금으로 나간 출금은 장부환율 금액 대신 실제 나간 원화 */
export const PAY_CASH = sql.raw(`coalesce((select r.krw_actual from import_remittances r where r.payment_id = y.id and r.deleted_at is null limit 1), y.amount)`);

/**
 * 계좌 잔고 = 시작잔고 + 거래처 입금 − 거래처 출금 + 기타수입 − 경비 + 이체 받음(수수료 뺀 금액) − 이체 보냄
 * until 을 주면 그날까지
 */
export async function accountBalances(until?: string): Promise<Map<number, number>> {
  const d = until ? sql`and date <= ${until}` : sql``;
  const r = await db.execute<{ id: number; bal: number }>(sql`
    with pay as (
      select ${PAY_ACCOUNT} as aid, sum(case when y.direction = 'in' then ${PAY_CASH} else -${PAY_CASH} end) as v
      from payments y where y.deleted_at is null and not y.adjust ${until ? sql`and y.date <= ${until}` : sql``} group by 1
    ), ent as (
      select account_id as aid, sum(case when kind = 'income' then amount else -amount end) as v from cash_entries where deleted_at is null ${d} group by 1
    ), tin as (
      select to_account_id as aid, sum(amount - fee) as v from transfers where deleted_at is null ${d} group by 1
    ), tout as (
      select from_account_id as aid, sum(-amount) as v from transfers where deleted_at is null ${d} group by 1
    )
    select a.id, (a.opening_balance + coalesce(pay.v,0) + coalesce(ent.v,0) + coalesce(tin.v,0) + coalesce(tout.v,0))::float as bal
    from accounts a left join pay on pay.aid = a.id left join ent on ent.aid = a.id left join tin on tin.aid = a.id left join tout on tout.aid = a.id`);
  return new Map(r.rows.map((x) => [x.id, x.bal]));
}

export const EXPENSE_CATEGORIES = [
  "급여", "상여금", "복리후생비", "임차료", "운반비", "수입 부대비용", "지급수수료", "통신비", "수도광열비", "차량유지비",
  "소모품비", "사무용품비", "접대비", "광고선전비", "보험료", "세금과공과", "수선비", "여비교통비", "교육훈련비", "잡비",
] as const;
export const INCOME_CATEGORIES = ["이자수익", "잡이익", "임대수익", "환차익", "기타"] as const;

export type MoveKind = "in" | "out" | "adjust" | "expense" | "income" | "transfer";
export type Move = {
  src: "payment" | "entry" | "transfer"; id: number; date: string; kind: MoveKind; dir: "in" | "out" | null;
  partnerId: number | null; partnerName: string | null; accountId: number | null; toAccountId: number | null;
  category: string | null; vendor: string | null; amount: number; booked: number; vat: number; fee: number; memo: string | null;
  voucherId: number | null; voucherNo: string | null; voucherType: string | null; importId: number | null;
  userId: number | null; userName: string | null;
};

export const MOVE_LABEL: Record<MoveKind, string> = { in: "입금", out: "출금", adjust: "잔액조정", expense: "경비", income: "기타수입", transfer: "이체" };

/** 기간 중 돈의 움직임 (거래처 입출금·잔액조정·경비·기타수입·이체) */
export async function moneyMoves(from: string, to: string, opts: { userId?: number; partnerOnly?: boolean } = {}): Promise<Move[]> {
  const mine = opts.userId ? sql`and y.user_id = ${opts.userId}` : sql``;
  const r = await db.execute<Move>(sql`
    select * from (
      select 'payment' as src, y.id, y.date, case when y.adjust then 'adjust' else y.direction::text end as kind, y.direction::text as dir,
        y.partner_id as "partnerId", p.name as "partnerName", case when y.adjust then null else ${PAY_ACCOUNT} end as "accountId", null::int as "toAccountId",
        null as category, null as vendor, ${PAY_CASH}::float as amount, y.amount::float as booked, 0::float as vat, 0::float as fee, y.memo,
        y.voucher_id as "voucherId", v.no as "voucherNo", v.type::text as "voucherType",
        (select r.import_id from import_remittances r where r.payment_id = y.id and r.deleted_at is null limit 1) as "importId",
        y.user_id as "userId", u.name as "userName", y.created_at
      from payments y left join partners p on p.id = y.partner_id left join vouchers v on v.id = y.voucher_id left join users u on u.id = y.user_id
      where y.deleted_at is null and y.date between ${from} and ${to} ${mine}
      ${opts.partnerOnly ? sql`` : sql`
      union all
      select 'entry', e.id, e.date, e.kind::text, null, null, null, e.account_id, null, e.category, e.vendor, e.amount::float, e.amount::float, e.vat::float, 0, e.memo,
        null, null, null, e.import_id, e.user_id, u.name, e.created_at
      from cash_entries e left join users u on u.id = e.user_id where e.deleted_at is null and e.date between ${from} and ${to}
      union all
      select 'transfer', t.id, t.date, 'transfer', null, null, null, t.from_account_id, t.to_account_id, null, null, t.amount::float, t.amount::float, 0, t.fee::float, t.memo,
        null, null, null, null, t.user_id, u.name, t.created_at
      from transfers t left join users u on u.id = t.user_id where t.deleted_at is null and t.date between ${from} and ${to}`}
    ) m order by date desc, created_at desc`);
  return r.rows;
}

/** 움직임 하나가 각 계좌에 주는 영향 (+ 들어옴 / − 나감) */
export function moveEffects(m: Move): [number, number][] {
  if (m.kind === "adjust" || m.accountId == null) return [];
  if (m.kind === "transfer") return [[m.accountId, -m.amount], ...(m.toAccountId ? [[m.toAccountId, m.amount - m.fee] as [number, number]] : [])];
  const inflow = m.kind === "in" || m.kind === "income";
  return [[m.accountId, inflow ? m.amount : -m.amount]];
}
