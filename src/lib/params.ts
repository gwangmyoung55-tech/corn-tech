import { notFound } from "next/navigation";

/** 주소의 번호 → 숫자. 숫자가 아니면 '페이지 없음' (오류 화면 대신) */
export function idParam(s: string): number {
  if (!/^\d{1,9}$/.test(s)) notFound();
  return Number(s);
}
