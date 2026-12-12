export const won = (n: number | null | undefined) =>
  (n ?? 0).toLocaleString("ko-KR", { maximumFractionDigits: 0 });

export const num = (n: number | null | undefined, digits = 3) =>
  (n ?? 0).toLocaleString("ko-KR", { maximumFractionDigits: digits });

export const PARTNER_KIND_LABELS = {
  sales: "매출처",
  purchase: "매입처",
  import: "수입처(해외)",
  both: "매출·매입",
} as const;

/** 폼 값 → 숫자 (콤마 허용, 빈값 0) */
export function toNum(v: FormDataEntryValue | null | undefined): number {
  if (v == null) return 0;
  const n = Number(String(v).replace(/,/g, "").trim());
  return Number.isFinite(n) ? n : 0;
}

export function toStr(v: FormDataEntryValue | null | undefined): string | null {
  const s = v == null ? "" : String(v).trim();
  return s === "" ? null : s;
}
