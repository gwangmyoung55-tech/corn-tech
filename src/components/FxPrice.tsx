"use client";
import { useState } from "react";

/** 수입 외화단가 입력 + 참고 원화 환산 표시 (환율은 환경설정 기본값) */
export function FxPrice({ currency, price, rate }: { currency: string; price: number; rate: number }) {
  const [cur, setCur] = useState(currency);
  const [p, setP] = useState(price ? String(price) : "");
  const krw = Number(p.replace(/,/g, "")) * rate;
  return (
    <>
      <div>
        <label className="label" htmlFor="foreignCurrency">수입 통화</label>
        <input id="foreignCurrency" name="foreignCurrency" className="input" value={cur} onChange={(e) => setCur(e.target.value)} placeholder="JPY" />
      </div>
      <div>
        <label className="label" htmlFor="foreignPrice">수입 외화단가</label>
        <input id="foreignPrice" name="foreignPrice" className="input text-right tabular-nums" inputMode="decimal" value={p} onChange={(e) => setP(e.target.value)} />
        <p className="mt-0.5 text-[11px] text-slate-400">
          {krw > 0 && cur.toUpperCase() === "JPY" ? `≈ ${Math.round(krw).toLocaleString("ko-KR")}원 (1엔=${rate}원, 관세·운임 제외)` : "물품대금만. 실제 입고원가는 3단계 수입관리에서 계산"}
        </p>
      </div>
    </>
  );
}
