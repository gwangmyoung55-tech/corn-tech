// 경매 규칙: 숫자와 검사만 (서버 없이 시험할 수 있어요). 가격 숫자는 js/gear.js의 RARITY · gearPrice와 같아야 해요
export const R = {
  fee: .1, maxList: 5, hours: [12, 24, 48], stepPct: .05, stepMin: 10,
  extend: 5 * 60e3, maxPrice: 1e8, nickMin: 2, nickMax: 8,
};
export const PRICE = [20, 60, 150, 400, 250, 900];
const SLOTS = ['wpn', 'head', 'body', 'feet', 'acc', 'glove', 'belt'], CLS = ['aren', 'mujin', 'serin'];
export const isInt = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
export const okId = v => typeof v === 'string' && /^[A-Za-z0-9_-]{8,40}$/.test(v);
const word = v => typeof v === 'string' && /^[A-Za-z0-9_]{1,16}$/.test(v);

export const floorPrice = it => Math.max(1, Math.round(Math.round(PRICE[it.r] * (1 + .25 * (it.lv - 1))) / 2));
export const feeOf = p => Math.floor(p * R.fee);
// 다음에 낼 수 있는 가장 낮은 값 (즉시 구매가를 넘지 않아요)
export function nextBid(l) {
  const n = l.top ? Math.max(l.price + R.stepMin, Math.ceil(l.price * (1 + R.stepPct))) : l.start;
  return l.buy ? Math.min(n, l.buy) : n;
}
export function cleanNick(v) {
  const n = String(v || '').normalize('NFC').replace(/[^0-9A-Za-z가-힣ㄱ-ㅎㅏ-ㅣ ]/g, '').replace(/\s+/g, ' ').trim();
  return n.length >= R.nickMin && n.length <= R.nickMax ? n : '';
}
// 장비: 아는 칸만 골라 담아요. 틀리면 null
export function cleanItem(q) {
  if (!q || typeof q !== 'object' || !SLOTS.includes(q.s) || !CLS.includes(q.ch) || !isInt(q.r, 0, 5) || !isInt(q.lv, 1, 40) || !isInt(q.b, 0, 99) || !okId(q.uid) || q.lk) return null;
  if (typeof q.n !== 'string' || !q.n || q.n.length > 20 || !Array.isArray(q.o) || q.o.length > 4) return null;
  if (!q.o.every(x => Array.isArray(x) && x.length === 2 && word(x[0]) && isInt(x[1], 0, 99))) return null;
  const g = { uid: q.uid, s: q.s, r: q.r, lv: q.lv, b: q.b, o: q.o.map(x => [x[0], x[1]]), ch: q.ch, n: q.n };
  for (const [k, max] of [['en', 15], ['ki', 1000], ['rr', 999], ['rk', 3]]) if (q[k] !== undefined && q[k] !== null) { if (!isInt(q[k], 0, max)) return null; g[k] = q[k]; }
  for (const k of ['u', 'set', 'm']) if (q[k] !== undefined && q[k] !== null) { if (!word(q[k])) return null; g[k] = q[k]; }
  if (q.brk) g.brk = true;
  return g;
}
