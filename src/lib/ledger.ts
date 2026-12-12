import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";

/**
 * 거래처 잔액 (+ 받을 돈 / − 줄 돈)
 *  = 이월잔액 + 매출합계 − 매입합계 − 입금 + 출금
 */
export async function partnerBalances(ids?: number[]): Promise<Map<number, number>> {
  if (ids && ids.length === 0) return new Map();
  const filter = ids ? sql`where p.id in (${sql.join(ids.map((i) => sql`${i}`), sql`, `)})` : sql``;
  const r = await db.execute<{ id: number; bal: number }>(sql`
    select p.id,
      (p.opening_balance
        + coalesce((select sum(case when v.type = 'sale' then v.total_amount else -v.total_amount end)
                    from vouchers v where v.partner_id = p.id and v.deleted_at is null and v.type in ('sale','purchase')), 0)
        + coalesce((select sum(case when y.direction = 'out' then y.amount else -y.amount end)
                    from payments y where y.partner_id = p.id and y.deleted_at is null), 0)
      )::float as bal
    from partners p ${filter}`);
  return new Map(r.rows.map((x) => [x.id, x.bal]));
}

export async function partnerBalance(id: number) {
  return (await partnerBalances([id])).get(id) ?? 0;
}

/**
 * 품목 현재고 = 이월재고(기본 창고) + 매입수량 − 매출수량
 * warehouseId 를 주면 그 창고만
 */
export async function itemStocks(opts: { ids?: number[]; warehouseId?: number } = {}): Promise<Map<number, number>> {
  const { ids, warehouseId } = opts;
  if (ids && ids.length === 0) return new Map();
  const filter = ids ? sql`where i.id in (${sql.join(ids.map((x) => sql`${x}`), sql`, `)})` : sql``;
  const wh = warehouseId ? sql`and v.warehouse_id = ${warehouseId}` : sql``;
  const openingWh = warehouseId
    ? sql`case when exists (select 1 from warehouses w where w.id = ${warehouseId} and w.is_default) then i.opening_stock else 0 end`
    : sql`i.opening_stock`;
  const r = await db.execute<{ id: number; stock: number }>(sql`
    select i.id,
      (${openingWh} + coalesce((
        select sum(case when v.type = 'purchase' then l.qty else -l.qty end)
        from voucher_lines l join vouchers v on v.id = l.voucher_id
        where l.item_id = i.id and v.deleted_at is null and v.type in ('sale','purchase') ${wh}
      ), 0))::float as stock
    from items i ${filter}`);
  return new Map(r.rows.map((x) => [x.id, x.stock]));
}

/** 거래처별 마지막 거래 단가 (같은 종류 전표 기준) */
export async function lastPrices(partnerId: number, type: "sale" | "purchase", itemIds: number[]) {
  if (!itemIds.length) return new Map<number, number>();
  const r = await db.execute<{ item_id: number; unit_price: number }>(sql`
    select distinct on (l.item_id) l.item_id, l.unit_price::float as unit_price
    from voucher_lines l join vouchers v on v.id = l.voucher_id
    where v.partner_id = ${partnerId} and v.type = ${type} and v.deleted_at is null
      and l.item_id in (${sql.join(itemIds.map((x) => sql`${x}`), sql`, `)}) and l.qty > 0
    order by l.item_id, v.date desc, v.id desc`);
  return new Map(r.rows.map((x) => [x.item_id, x.unit_price]));
}

/** 특정 전표 직전 시점의 거래처 잔액 (명세표의 '전잔액') */
export async function balanceBefore(partnerId: number, date: string, voucherId: number) {
  const r = await db.execute<{ bal: number }>(sql`
    select (p.opening_balance
      + coalesce((select sum(case when v.type = 'sale' then v.total_amount else -v.total_amount end) from vouchers v
          where v.partner_id = p.id and v.deleted_at is null and v.type in ('sale','purchase')
            and (v.date < ${date} or (v.date = ${date} and v.id < ${voucherId}))), 0)
      + coalesce((select sum(case when y.direction = 'out' then y.amount else -y.amount end) from payments y
          left join vouchers v2 on v2.id = y.voucher_id
          where y.partner_id = p.id and y.deleted_at is null
            and (y.date < ${date} or (y.date = ${date} and v2.id is not null and v2.id < ${voucherId}))), 0)
    )::float as bal
    from partners p where p.id = ${partnerId}`);
  return r.rows[0]?.bal ?? 0;
}

/** 입고 예정 수량 (진행 중인 수입 건: 발주~통관) */
export async function incomingQty(ids?: number[]): Promise<Map<number, number>> {
  if (ids && ids.length === 0) return new Map();
  const filter = ids ? sql`and l.item_id in (${sql.join(ids.map((x) => sql`${x}`), sql`, `)})` : sql``;
  const r = await db.execute<{ id: number; q: number }>(sql`
    select l.item_id as id, sum(l.qty)::float as q from import_lines l join imports i on i.id = l.import_id
    where i.deleted_at is null and i.status in ('ordered','shipped','arrived','cleared') ${filter}
    group by l.item_id`);
  return new Map(r.rows.map((x) => [x.id, x.q]));
}
