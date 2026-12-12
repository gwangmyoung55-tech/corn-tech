/** 1234500 → "일백이십삼만사천오백" (거래명세표 합계 한글 표기) */
export function toKoreanAmount(n: number): string {
  const neg = n < 0;
  let x = Math.floor(Math.abs(n));
  if (x === 0) return "영";
  const digits = ["", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구"];
  const small = ["", "십", "백", "천"];
  const big = ["", "만", "억", "조", "경"];
  let out = "";
  let bi = 0;
  while (x > 0) {
    const chunk = x % 10000;
    if (chunk) {
      let s = "";
      let c = chunk;
      for (let i = 0; i < 4 && c > 0; i++) {
        const d = c % 10;
        if (d) s = digits[d] + small[i] + s;
        c = Math.floor(c / 10);
      }
      out = s + big[bi] + out;
    }
    x = Math.floor(x / 10000);
    bi++;
  }
  return (neg ? "마이너스 " : "") + out;
}
