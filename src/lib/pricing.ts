import "server-only";
import type { Item } from "@/db/schema";

/** 단가 결정: 마지막 거래 단가 → (매출) 거래처 단가등급 단가 / (매입) 최근 입고원가 */
export function resolvePrice(item: Item, type: "sale" | "purchase" | "quote", grade: number, last?: number) {
  if (last && last > 0) return { price: last, source: "최종단가" as const };
  if (type === "purchase") return { price: item.purchasePrice, source: "입고원가" as const };
  const key = `price${Math.min(5, Math.max(1, grade))}` as "price1";
  const p = item[key] || item.price1;
  return { price: p, source: (item[key] ? "단가등급" : "기본단가") as "단가등급" | "기본단가" };
}
