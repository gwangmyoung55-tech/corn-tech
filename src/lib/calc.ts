/** 화면(브라우저)과 서버가 똑같이 쓰는 계산 — 결과가 어긋나지 않도록 한 곳에 둠 */
export type VatModeT = "separate" | "included" | "none";

/** 한 줄 금액 계산. included 는 단가가 부가세 포함 가격 */
export function lineAmounts(qty: number, unitPrice: number, mode: VatModeT, taxFree = false) {
  const gross = Math.round(qty * unitPrice);
  if (mode === "none" || taxFree) return { supply: gross, vat: 0 };
  if (mode === "included") {
    const supply = Math.round(gross / 1.1);
    return { supply, vat: gross - supply };
  }
  return { supply: gross, vat: Math.round(gross * 0.1) };
}

export function sumLines(lines: { supply: number; vat: number }[]) {
  const supply = lines.reduce((s, l) => s + l.supply, 0);
  const vat = lines.reduce((s, l) => s + l.vat, 0);
  return { supply, vat, total: supply + vat };
}

/** 박스 + 낱개 → 총 낱개 수량 */
export const totalQty = (box: number, ea: number, boxQty: number) => box * Math.max(1, boxQty) + ea;

export const VOUCHER_LABEL = { sale: "매출", purchase: "매입", quote: "견적서" } as const;
export const VAT_LABEL = { separate: "부가세 별도", included: "부가세 포함", none: "부가세 없음" } as const;
export const PAY_METHOD_LABEL = { cash: "현금", bank: "통장", card: "카드", bill: "어음", etc: "기타" } as const;

export const today = () => {
  const d = new Date();
  const k = new Date(d.getTime() + 9 * 3600 * 1000); // 한국시간
  return k.toISOString().slice(0, 10);
};
