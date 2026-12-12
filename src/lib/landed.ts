/**
 * 수입 원가(랜딩 코스트) 계산 — 화면과 서버가 같이 사용
 *  물품 원화가 = 수량 × 외화단가 × 장부환율
 *  부대비용은 비용마다 배분 기준(금액/수량/무게)에 따라 각 줄에 나눔
 *  입고 단가 = (물품 원화가 + 배분 비용) ÷ 수량
 * 원 단위로 나눌 때 끝수는 '큰 나머지' 방식으로 맞춰서 합계가 정확히 일치
 */
export type AllocT = "amount" | "qty" | "weight";
export type LandedLineIn = { qty: number; foreignPrice: number; weight: number };
export type LandedCostIn = { amount: number; alloc: AllocT; include: boolean };
export type LandedLineOut = { foreignAmount: number; goodsKrw: number; allocated: number; landed: number; unitCost: number; unitGoods: number };

export const ALLOC_LABEL: Record<AllocT, string> = { amount: "금액 비율", qty: "수량 비율", weight: "무게 비율" };
export const COST_KINDS = ["해상운임", "항공운임", "보험료", "관세", "통관수수료", "내륙운송", "창고료", "수입부가세", "기타"] as const;
export const STATUS_LABEL = { ordered: "발주", shipped: "선적", arrived: "입항", cleared: "통관", received: "입고완료", cancelled: "취소" } as const;

/** total 을 weights 비율로 정수 분배 (합계 정확히 일치) */
export function distribute(total: number, weights: number[]): number[] {
  const sumW = weights.reduce((a, b) => a + b, 0);
  if (!weights.length) return [];
  if (sumW <= 0) return distribute(total, weights.map(() => 1));
  const t = Math.round(total);
  const raw = weights.map((w) => (t * w) / sumW);
  const base = raw.map((r) => Math.floor(r));
  let rest = t - base.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => ({ i, f: r - Math.floor(r) })).sort((a, b) => b.f - a.f);
  for (let k = 0; rest > 0; k = (k + 1) % order.length, rest--) base[order[k].i]++;
  return base;
}

export function computeLanded(lines: LandedLineIn[], costs: LandedCostIn[], rate: number) {
  const foreign = lines.map((l) => l.qty * l.foreignPrice);
  const goods = distribute(foreign.reduce((a, b) => a + b, 0) * rate, foreign); // 원화 물품가 (합계 기준으로 끝수 정리)
  const alloc = lines.map(() => 0);
  let costTotal = 0, excluded = 0;
  for (const c of costs) {
    if (!c.include) { excluded += c.amount; continue; }
    costTotal += c.amount;
    let w = c.alloc === "qty" ? lines.map((l) => l.qty) : c.alloc === "weight" ? lines.map((l) => l.weight) : goods;
    if (w.reduce((a, b) => a + b, 0) <= 0) w = goods; // 무게 미입력 시 금액 비율로
    distribute(c.amount, w).forEach((v, i) => (alloc[i] += v));
  }
  const out: LandedLineOut[] = lines.map((l, i) => {
    const landed = goods[i] + alloc[i];
    return {
      foreignAmount: foreign[i], goodsKrw: goods[i], allocated: alloc[i], landed,
      unitCost: l.qty ? Math.round((landed / l.qty) * 100) / 100 : 0,
      unitGoods: l.qty ? Math.round((goods[i] / l.qty) * 100) / 100 : 0,
    };
  });
  const goodsTotal = goods.reduce((a, b) => a + b, 0);
  return {
    lines: out,
    foreignTotal: foreign.reduce((a, b) => a + b, 0),
    goodsTotal, costTotal, excluded,
    landedTotal: goodsTotal + costTotal,
    costRate: goodsTotal ? costTotal / goodsTotal : 0, // 부대비용률
  };
}
