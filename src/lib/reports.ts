import "server-only";
import { asc, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { accountBalances, moneyMoves, moveEffects, MOVE_LABEL, ACCOUNT_KIND_LABEL } from "./money";

/** 보고서는 모두 '표' 묶음으로 만들어 화면과 엑셀이 같은 데이터를 씁니다 */
export type RCol = { key: string; label: string; num?: boolean; pct?: boolean; width?: number };
export type RRow = { [k: string]: string | number | null | undefined; _style?: "sub" | "total" | "head" };
export type RTable = { title?: string; cols: RCol[]; rows: RRow[]; total?: RRow; note?: string };
export type Report = { title: string; period: string; tables: RTable[] };

const prevDay = (d: string) => {
  const t = new Date(d + "T00:00:00Z");
  t.setUTCDate(t.getUTCDate() - 1);
  return t.toISOString().slice(0, 10);
};
const sumBy = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((a, x) => a + (f(x) || 0), 0);
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 1000) / 10 : null);

/* ───────── 자금 일보 ───────── */
export async function dailyReport(date: string): Promise<Report> {
  const accounts = await db.select().from(schema.accounts).orderBy(asc(schema.accounts.kind), asc(schema.accounts.id));
  const [before, after, moves] = await Promise.all([accountBalances(prevDay(date)), accountBalances(date), moneyMoves(date, date)]);
  const io = new Map<number, { in: number; out: number }>();
  for (const m of moves) for (const [aid, v] of moveEffects(m)) {
    const x = io.get(aid) ?? { in: 0, out: 0 };
    v > 0 ? (x.in += v) : (x.out -= v);
    io.set(aid, x);
  }
  const accRows = accounts
    .filter((a) => a.active || before.get(a.id) || after.get(a.id) || io.has(a.id))
    .map((a) => ({ kind: ACCOUNT_KIND_LABEL[a.kind], name: a.name, before: before.get(a.id) ?? 0, in: io.get(a.id)?.in ?? 0, out: io.get(a.id)?.out ?? 0, after: after.get(a.id) ?? 0 }));
  const accName = new Map(accounts.map((a) => [a.id, a.name]));

  const vt = (await db.execute<{ type: string; n: number; supply: number; vat: number; total: number }>(sql`
    select type::text, count(*)::int as n, sum(supply_amount)::float as supply, sum(vat_amount)::float as vat, sum(total_amount)::float as total
    from vouchers where deleted_at is null and type in ('sale','purchase') and date = ${date} group by type order by type desc`)).rows;

  return {
    title: "자금 일보", period: date,
    tables: [
      {
        title: "계좌별 잔고",
        cols: [{ key: "kind", label: "종류" }, { key: "name", label: "계좌" }, { key: "before", label: "전일 잔고", num: true }, { key: "in", label: "들어온 돈", num: true }, { key: "out", label: "나간 돈", num: true }, { key: "after", label: "당일 잔고", num: true }],
        rows: accRows,
        total: { kind: "합계", name: "", before: sumBy(accRows, (r) => r.before), in: sumBy(accRows, (r) => r.in), out: sumBy(accRows, (r) => r.out), after: sumBy(accRows, (r) => r.after) },
      },
      {
        title: "입출금 내역",
        cols: [{ key: "kind", label: "구분" }, { key: "who", label: "거래처 / 계정" }, { key: "acc", label: "계좌" }, { key: "in", label: "들어온 돈", num: true }, { key: "out", label: "나간 돈", num: true }, { key: "memo", label: "메모" }],
        rows: [...moves].reverse().map((m) => {
          const eff = moveEffects(m);
          const inflow = m.kind === "in" || m.kind === "income";
          return {
            kind: MOVE_LABEL[m.kind], who: [m.partnerName ?? m.category, m.vendor].filter(Boolean).join(" · "),
            acc: m.kind === "transfer" ? `${accName.get(m.accountId!)} → ${accName.get(m.toAccountId!)}` : m.accountId ? accName.get(m.accountId) ?? "" : "(돈 이동 없음)",
            in: m.kind === "transfer" ? null : inflow ? m.amount : null,
            out: m.kind === "transfer" ? (m.fee || null) : eff.length && !inflow ? m.amount : null,
            memo: [m.voucherNo && `${m.voucherNo} 동시입금`, m.kind === "transfer" && m.fee ? `이체 ${m.amount.toLocaleString("ko-KR")} 중 수수료` : null, m.kind === "adjust" ? `잔액조정 ${m.amount.toLocaleString("ko-KR")}` : null, m.memo].filter(Boolean).join(" "),
          };
        }),
      },
      {
        title: "당일 거래",
        cols: [{ key: "type", label: "구분" }, { key: "n", label: "건수", num: true }, { key: "supply", label: "공급가액", num: true }, { key: "vat", label: "부가세", num: true }, { key: "total", label: "합계", num: true }],
        rows: vt.map((r) => ({ ...r, type: r.type === "sale" ? "매출" : "매입" })),
      },
    ],
  };
}

/* ───────── 일계표 / 월계표 ───────── */
export async function summaryReport(from: string, to: string, unit: "day" | "month"): Promise<Report> {
  const len = unit === "day" ? 10 : 7;
  const r = (await db.execute<{ k: string; sale: number; saleSupply: number; cost: number; purchase: number; pin: number; pout: number; expense: number; income: number; fee: number }>(sql`
    with v as (
      select substr(date, 1, ${len}) as k,
        sum(case when type = 'sale' then total_amount else 0 end) as sale,
        sum(case when type = 'sale' then supply_amount else 0 end) as sale_supply,
        sum(case when type = 'sale' then cost_amount else 0 end) as cost,
        sum(case when type = 'purchase' then total_amount else 0 end) as purchase
      from vouchers where deleted_at is null and type in ('sale','purchase') and date between ${from} and ${to} group by 1
    ), p as (
      select substr(date, 1, ${len}) as k,
        sum(case when direction = 'in' and not adjust then amount else 0 end) as pin,
        sum(case when direction = 'out' and not adjust then amount else 0 end) as pout
      from payments where deleted_at is null and date between ${from} and ${to} group by 1
    ), e as (
      select substr(date, 1, ${len}) as k,
        sum(case when kind = 'expense' then amount else 0 end) as expense,
        sum(case when kind = 'income' then amount else 0 end) as income
      from cash_entries where deleted_at is null and date between ${from} and ${to} group by 1
    ), t as (
      select substr(date, 1, ${len}) as k, sum(fee) as fee from transfers where deleted_at is null and date between ${from} and ${to} group by 1
    ), ks as (select k from v union select k from p union select k from e union select k from t)
    select ks.k, coalesce(v.sale,0)::float as sale, coalesce(v.sale_supply,0)::float as "saleSupply", coalesce(v.cost,0)::float as cost,
      coalesce(v.purchase,0)::float as purchase, coalesce(p.pin,0)::float as pin, coalesce(p.pout,0)::float as pout,
      coalesce(e.expense,0)::float as expense, coalesce(e.income,0)::float as income, coalesce(t.fee,0)::float as fee
    from ks left join v using (k) left join p using (k) left join e using (k) left join t using (k) order by ks.k`)).rows;
  const rows = r.map((x) => ({ k: x.k, sale: x.sale, purchase: x.purchase, profit: x.saleSupply - x.cost, margin: pct(x.saleSupply - x.cost, x.saleSupply), pin: x.pin, pout: x.pout, expense: x.expense + x.fee, income: x.income }));
  const S = (f: (x: (typeof rows)[number]) => number) => sumBy(rows, f);
  const tSupply = sumBy(r, (x) => x.saleSupply);
  return {
    title: unit === "day" ? "일계표" : "월계표", period: `${from} ~ ${to}`,
    tables: [{
      cols: [{ key: "k", label: unit === "day" ? "날짜" : "월" }, { key: "sale", label: "매출 (합계)", num: true }, { key: "purchase", label: "매입 (합계)", num: true }, { key: "profit", label: "매출이익", num: true }, { key: "margin", label: "이익률", pct: true }, { key: "pin", label: "수금 (입금)", num: true }, { key: "pout", label: "지급 (출금)", num: true }, { key: "expense", label: "경비·수수료", num: true }, { key: "income", label: "기타수입", num: true }],
      rows,
      total: { k: "합계", sale: S((x) => x.sale), purchase: S((x) => x.purchase), profit: S((x) => x.profit), margin: pct(S((x) => x.profit), tSupply), pin: S((x) => x.pin), pout: S((x) => x.pout), expense: S((x) => x.expense), income: S((x) => x.income) },
      note: "매출이익 = 공급가액 − 판매 당시 원가. 수금·지급은 잔액조정을 뺀 실제 입출금 (수입 송금은 장부환율 금액).",
    }],
  };
}

/* ───────── 매출 분석 ───────── */
export type SalesBy = "partner" | "item" | "category" | "rep";
export const SALES_BY_LABEL: Record<SalesBy, string> = { partner: "거래처별", item: "품목별", category: "분류별", rep: "영업사원별" };

export async function salesReport(from: string, to: string, by: SalesBy): Promise<Report> {
  const key = {
    partner: sql`p.code || ' ' || p.name`,
    item: sql`i.code || ' ' || i.name || coalesce(' ' || i.spec, '')`,
    category: sql`coalesce(c.name, '(분류 없음)')`,
    rep: sql`coalesce(u.name, '(담당 없음)')`,
  }[by];
  const r = (await db.execute<{ name: string; n: number; qty: number; supply: number; cost: number }>(sql`
    select ${key} as name, count(distinct v.id)::int as n, sum(l.qty)::float as qty, sum(l.supply)::float as supply, sum(l.qty * l.unit_cost)::float as cost
    from voucher_lines l join vouchers v on v.id = l.voucher_id
      join partners p on p.id = v.partner_id join items i on i.id = l.item_id
      left join categories c on c.id = i.category_id left join users u on u.id = coalesce(v.sales_rep_id, p.sales_rep_id)
    where v.deleted_at is null and v.type = 'sale' and v.date between ${from} and ${to}
    group by 1 order by supply desc nulls last`)).rows;
  const tot = sumBy(r, (x) => x.supply);
  const rows = r.map((x, i) => ({ rank: i + 1, name: x.name, n: x.n, qty: by === "item" ? x.qty : null, supply: x.supply, share: pct(x.supply, tot), cost: Math.round(x.cost), profit: Math.round(x.supply - x.cost), margin: pct(x.supply - x.cost, x.supply) }));
  const tCost = sumBy(rows, (x) => x.cost);
  return {
    title: `매출 분석 (${SALES_BY_LABEL[by]})`, period: `${from} ~ ${to}`,
    tables: [{
      cols: [{ key: "rank", label: "순위", num: true }, { key: "name", label: SALES_BY_LABEL[by].replace("별", "") }, { key: "n", label: "전표 수", num: true },
        ...(by === "item" ? [{ key: "qty", label: "수량", num: true }] : []),
        { key: "supply", label: "매출 (공급가)", num: true }, { key: "share", label: "비중", pct: true }, { key: "cost", label: "원가", num: true }, { key: "profit", label: "이익", num: true }, { key: "margin", label: "이익률", pct: true }],
      rows,
      total: { rank: null, name: "합계", n: null, qty: null, supply: tot, share: rows.length ? 100 : null, cost: tCost, profit: tot - tCost, margin: pct(tot - tCost, tot) },
      note: "반품(− 수량)은 빼고 계산합니다. 원가는 판매 당시의 평균 원가입니다.",
    }],
  };
}

/* ───────── 간이 손익 ───────── */
export async function plReport(from: string, to: string): Promise<Report> {
  const [{ supply, cost }] = (await db.execute<{ supply: number; cost: number }>(sql`
    select coalesce(sum(supply_amount),0)::float as supply, coalesce(sum(cost_amount),0)::float as cost
    from vouchers where deleted_at is null and type = 'sale' and date between ${from} and ${to}`)).rows;
  const ent = (await db.execute<{ kind: string; category: string; v: number }>(sql`
    select kind::text, category, sum(amount - vat)::float as v from cash_entries
    where deleted_at is null and date between ${from} and ${to} group by 1, 2 order by 3 desc`)).rows;
  const [{ fee }] = (await db.execute<{ fee: number }>(sql`select coalesce(sum(fee),0)::float as fee from transfers where deleted_at is null and date between ${from} and ${to}`)).rows;
  const [{ fx }] = (await db.execute<{ fx: number }>(sql`
    select coalesce(sum(y.amount - r.krw_actual),0)::float as fx from import_remittances r join payments y on y.id = r.payment_id
    where r.deleted_at is null and y.deleted_at is null and r.date between ${from} and ${to}`)).rows;

  const exp = ent.filter((e) => e.kind === "expense");
  const inc = ent.filter((e) => e.kind === "income");
  const gross = supply - cost;
  const expTotal = sumBy(exp, (e) => e.v) + fee;
  const op = gross - expTotal;
  const incTotal = sumBy(inc, (e) => e.v);
  const net = op + incTotal + fx;
  const L = (name: string, amount: number | null, style?: RRow["_style"]): RRow => ({ name, amount, ratio: amount == null ? null : pct(amount, supply), _style: style });

  return {
    title: "간이 손익", period: `${from} ~ ${to}`,
    tables: [{
      cols: [{ key: "name", label: "항목" }, { key: "amount", label: "금액", num: true }, { key: "ratio", label: "매출 대비", pct: true }],
      rows: [
        L("Ⅰ. 매출액 (공급가)", supply, "head"),
        L("Ⅱ. 매출원가 (판매 당시 원가)", cost, "head"),
        L("Ⅲ. 매출총이익", gross, "total"),
        L("Ⅳ. 판매비와 관리비 (부가세 제외)", expTotal, "head"),
        ...exp.map((e) => L(`　${e.category}`, e.v, "sub")),
        ...(fee ? [L("　이체·카드 수수료", fee, "sub")] : []),
        L("Ⅴ. 영업이익", op, "total"),
        L("Ⅵ. 영업외 수익 (부가세 제외)", incTotal, "head"),
        ...inc.map((e) => L(`　${e.category}`, e.v, "sub")),
        L("Ⅶ. 수입 송금 환차손익", fx, "head"),
        L("Ⅷ. 이익 (세전, 간이)", net, "total"),
      ],
      note: "세무 신고용 재무제표가 아닌 경영 참고용입니다. 감가상각·재고 평가손실·법인세는 반영하지 않습니다. 환차손익은 장부환율과 실제 송금환율의 차이(+ 이익 / − 손실)입니다.",
    }],
  };
}
