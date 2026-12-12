import "server-only";
import { sql } from "drizzle-orm";
import type { db as DB } from "@/db";

type Tx = Parameters<Parameters<typeof DB.transaction>[0]>[0];

/** 날짜별 일련번호 (예: S-20261212-003). 트랜잭션 안에서 잠금을 걸어 동시 입력해도 겹치지 않음 */
export async function nextNo(tx: Tx, table: "vouchers" | "imports", prefix: string, date: string) {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${"no-" + table}))`);
  const p = `${prefix}-${date.replace(/-/g, "")}-`;
  const [r] = (await tx.execute<{ n: number }>(sql`
    select coalesce(max(substring(no from ${p.length + 1})::int), 0) + 1 as n from ${sql.identifier(table)} where no like ${p + "%"}`)).rows;
  return p + String(r.n).padStart(3, "0");
}
