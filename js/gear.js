// 던전 브레이커 — 장비: 5칸 · 등급 · 옵션 · 드롭 · 가방
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요.
/* ───────── 장비 칸 · 등급 ───────── */
// 칸마다 기본 능력치가 하나 붙는다 (아이템 레벨이 높을수록 크다)
const GSLOTS = ['wpn', 'head', 'body', 'feet', 'acc'];
const GSLOT = {
  wpn:  { name: '무기',   base: 'atk',  bv: lv => 3 + 1.5 * lv },
  head: { name: '투구',   base: 'hp',   bv: lv => 3 + 1.2 * lv },
  body: { name: '갑옷',   base: 'def',  bv: lv => 2 + .8 * lv },
  feet: { name: '신발',   base: 'spd',  bv: lv => 2 + .5 * lv },
  acc:  { name: '장신구', base: 'crit', bv: lv => 2 + .5 * lv }
};
// 캐릭터마다 무기 이름이 다르다
const WPN_NAME = { aren: '장검', mujin: '태도', serin: '장궁' };
const GNAME = { head: ['두건', '투구', '머리띠'], body: ['가죽옷', '사슬 갑옷', '판금 갑옷'], feet: ['짚신', '가죽 장화', '철 장화'], acc: ['반지', '목걸이', '부적'] };
// 등급: 일반 · 희귀 · 영웅 · 전설 (세트는 6-2에서)
const RARITY = [
  { name: '일반', col: '#d6d6d6', opts: 0, pre: ['낡은', '평범한'], price: 20 },
  { name: '희귀', col: '#5aa8ff', opts: 2, pre: ['단단한', '날렵한'], price: 60 },
  { name: '영웅', col: '#c77dff', opts: 3, pre: ['영웅의', '빛나는'], price: 150 },
  { name: '전설', col: '#ffa53a', opts: 3, pre: ['전설의', '태고의'], price: 400 }
];
/* ───────── 옵션 ───────── */
// 단계 Ⅰ (아이템 Lv1~3) · Ⅱ (Lv4~6) · Ⅲ (Lv7~9): [최소, 최대]
const GOPT = {
  atk:   { name: '공격력',        unit: '%', t: [[2, 4], [4, 7], [7, 10]] },
  hp:    { name: '최대 HP',       unit: '%', t: [[3, 5], [5, 8], [8, 12]] },
  def:   { name: '받는 피해 감소', unit: '%', t: [[1, 3], [3, 5], [5, 7]] },
  crit:  { name: '치명타 확률',    unit: '%', t: [[2, 4], [4, 6], [6, 8]] },
  critD: { name: '치명타 피해',    unit: '%', t: [[8, 14], [14, 22], [22, 30]] },
  skill: { name: '스킬 피해',      unit: '%', t: [[3, 6], [6, 9], [9, 13]] },
  basic: { name: '평타 피해',      unit: '%', t: [[4, 8], [8, 12], [12, 16]] },
  boss:  { name: '보스 피해',      unit: '%', t: [[4, 7], [7, 11], [11, 15]] },
  air:   { name: '공중 적 피해',   unit: '%', t: [[4, 7], [7, 11], [11, 15]] },
  cdr:   { name: '쿨타임 감소',    unit: '%', t: [[2, 3], [3, 5], [5, 7]] },
  mp:    { name: '최대 MP',        unit: '',  t: [[6, 10], [10, 16], [16, 24]] },
  mpr:   { name: 'MP 회복',        unit: '%', t: [[6, 10], [10, 16], [16, 24]] },
  spd:   { name: '이동 속도',      unit: '%', t: [[2, 3], [3, 5], [5, 7]] },
  awk:   { name: '각성 게이지',    unit: '%', t: [[5, 8], [8, 12], [12, 16]] },
  gold:  { name: '골드 획득',      unit: '%', t: [[5, 9], [9, 14], [14, 20]] },
  pot:   { name: '물약 회복',      unit: '%', t: [[6, 10], [10, 15], [15, 20]] }
};
const OPT_KEYS = Object.keys(GOPT);
// 합칠 때 넘지 않는 선
const GCAP = { def: 50, cdr: 30, crit: 60, spd: 30 };
const TIER_NAME = ['Ⅰ', 'Ⅱ', 'Ⅲ'];
const tierOf = lv => lv >= 7 ? 2 : lv >= 4 ? 1 : 0;
const pick = a => a[Math.floor(Math.random() * a.length)];
// 아이템 레벨: 던전 순서 × 3 + 난이도 + 1 → 1~9
const itemLv = () => clamp(DUNGEONS.indexOf(DUNGEON) * 3 + DIFFS.indexOf(DIFF) + 1, 1, 9);
let GUID = Date.now() % 1e6;
function makeGear(lv, r, ch, s) {
  s = s || pick(GSLOTS); ch = ch || CH.id;
  const ti = tierOf(lv), keys = OPT_KEYS.filter(k => k !== GSLOT[s].base), o = [];
  const good = r === 3 ? .5 : 0;                                    // 전설은 옵션이 위쪽 절반에서 굴러간다
  for (let i = 0; i < RARITY[r].opts; i++) {
    const k = keys.splice(Math.floor(Math.random() * keys.length), 1)[0], [a, b] = GOPT[k].t[ti];
    o.push([k, Math.round(a + (b - a) * (good + Math.random() * (1 - good)))]);
  }
  const b = Math.round(GSLOT[s].bv(lv) * (r === 3 ? 1.25 : r === 2 ? 1.12 : 1));
  const base = s === 'wpn' ? WPN_NAME[ch] : GNAME[s][Math.min(2, ti)];
  return { id: ++GUID, s, r, lv, b, o, ch, lk: false, n: `${pick(RARITY[r].pre)} ${base}` };
}
// 등급 굴리기: [일반, 희귀, 영웅, 전설] 무게
const DROP_W = { mob: [55, 33, 10, 2], boss: [0, 0, 85, 15] };
function rollRarity(w) { let x = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < w.length; i++) { x -= w[i]; if (x < 0) return i; } return 0; }
// 85%는 지금 캐릭터 것, 15%는 다른 동료 것 (그 동료 가방으로 간다)
const dropOwner = () => Math.random() < .85 ? CH.id : pick(ORDER.filter(id => id !== CH.id));
/* ───────── 능력치 합치기 ───────── */
function gearStats(sl) {
  const s = {}; for (const k of OPT_KEYS) s[k] = 0;
  for (const k of GSLOTS) { const it = sl && sl.eq && sl.eq[k]; if (!it) continue; s[GSLOT[k].base] += it.b; for (const [ok, v] of it.o) s[ok] += v; }
  for (const k in GCAP) s[k] = Math.min(GCAP[k], s[k]);
  return s;
}
// 게임 중엔 시작할 때 한 번 계산해 둔 값을 쓴다
const GS = () => (G && G.gs) || gearStats(slot());
const CRIT0 = 5, CRITD0 = 50;                                         // 기본 치명타: 5% · 피해 +50%
const critRate = () => CRIT0 + GS().crit, critDmg = () => CRITD0 + GS().critD;
/* ───────── 가방 ───────── */
const BAG_MAX = 24;
const fmtOpt = (k, v) => `${GOPT[k].name} +${v}${GOPT[k].unit}`;
const gearLines = it => [fmtOpt(GSLOT[it.s].base, it.b), ...it.o.map(([k, v]) => fmtOpt(k, v))];
const gearPrice = it => Math.round(RARITY[it.r].price * (1 + .25 * (it.lv - 1)));
// 장비를 주인 캐릭터 가방에 넣는다. 가득 차면 false
function bagPut(it) {
  const sl = SAVE.chars[it.ch] || slot(); if (sl.bag.length >= BAG_MAX) return false;
  sl.bag.push(it); return true;
}
// 저장된 장비가 이상하면 버린다
function cleanGear(it, ch) {
  if (!it || typeof it !== 'object' || !GSLOTS.includes(it.s)) return null;
  const r = int(it.r, 0, 3), lv = int(it.lv, 1, 9), o = Array.isArray(it.o) ? it.o.filter(x => Array.isArray(x) && GOPT[x[0]]).slice(0, 4).map(([k, v]) => [k, int(v, 0, 99)]) : [];
  return { id: int(it.id, 0, 1e9) || ++GUID, s: it.s, r, lv, b: int(it.b, 0, 99), o, ch, lk: !!it.lk, n: String(it.n || GSLOT[it.s].name).slice(0, 20) };
}
