// 던전 브레이커 — 2장-2b 균열: 상수 · 균열 몬스터(r_) 종류 · 균열 정예 특성 · 균열 조각 값
// config.js 바로 다음에 읽혀요 (sprites.js가 ETYPES를 훑어 그림을 빌리기 전에 r_ 종류가 있어야 해요).
// 두뇌 · 버릇 · 정예 · 보스 · 세트 전투는 brain.js, 그리기는 riftfx.js. 설계 docs/superpowers/specs/2026-12-20-rift-design.md
/* ───────── 숫자 한 곳 ───────── */
// 균열 장비 레벨 (그 던전 균열에서 ±1) · 열린 균열 (2 · 3단계에서 늘려요). RIFT_LV(= LV_MAX)는 gear.js에 있어요
const RIFT_GLV = { forest: 32, mine: 34, fort: 36, ice: 38, lava: 40 };
const RIFT_OPEN = ['forest'];
const isRift = () => typeof DIFF !== 'undefined' && !!(DIFF && DIFF.rift);
/* ───────── 균열 몬스터: 예전 몬스터가 "자라면서 균열에 물든" 모습 하나 ───────── */
// 새 그림(ESHEETS.r_<id>)이 오기 전엔 원래 그림을 크게(×1.12) · 보랏빛으로 물들여 쓰고 아우라를 둘러요 (riftfx.js)
const RIFT_K = 1.12;
const RIFT_SKIN = { hue: '#7a3aff', a: .55, lift: 'rgba(30,0,50,.22)' };
// rmove: 원래 몬스터에 더한 새 행동 하나 (brain.js)
const RIFT_MON = {
  gob:    { name: '균열 고블린', rmove: 'pincer', charge: { speed: 520, dur: .28, prep: .4 } },
  sling:  { name: '균열 투석병', rmove: 'predict' },
  boar:   { name: '균열 멧돼지', rmove: 'turn' },
  shield: { name: '균열 방패병', rmove: 'cover' },
  boss:   { name: '균열 고블린 대장', rmove: 'clone' }
};
for (const id in RIFT_MON) {
  const o = ETYPES[id], m = RIFT_MON[id];
  ETYPES['r_' + id] = { ...o, ...m, rift: true, base: id, r: o.r * RIFT_K, speed: Math.round(o.speed * 1.1), wind: (o.wind || .5) * .9,
    gold: o.gold.map(v => Math.round(v * 1.4)), skin: { base: id, ...RIFT_SKIN }, ...(o.moves ? { moves: { ...o.moves, summon: 'r_gob' } } : {}) };
}
// 균열 보스 (마을 배너 · 도감 · 단계): 1단계는 숲만
DUNGEONS[0].rboss = 'r_boss';
const riftId = t => isRift() && ETYPES['r_' + t] ? 'r_' + t : t;
/* ───────── 균열 정예 특성 (균열에서만) — 균열 정예 = 균열 특성 1개 + 예전 AFFIX 1~2개 ───────── */
const RAFFIX = {
  blink:  { n: '차원 도약', c: '#c07aff', d: '사라졌다 등 뒤에서 나타나요 (보라 틈이 먼저 보여요)' },
  ward:   { n: '균열 방패', c: '#9a7aff', d: '동료 하나에게 보호막 (둘 사이 선 — 건 놈부터)' },
  cmd:    { n: '지휘관',   c: '#ffcf5a', d: '주변 공격 차례 +1 · 함께 몰아쳐요 (⚑ — 먼저 잡기)' },
  mirror: { n: '반사',     c: '#e8eef8', d: '빛나는 동안 때리면 피해가 돌아와요 (은빛 — 멈추기)' },
  seed:   { n: '균열 씨앗', c: '#d05aff', d: '쓰러진 자리에 2초 뒤 터지는 틈 (보라 원 — 비키기)' },
  hunter: { n: '사냥꾼',   c: '#ff8a5a', d: '물약 · 회피 버릇을 더 빨리 노려요 (◎ — 버릇 바꾸기)' }
};
const afOf = k => AFFIX[k] || RAFFIX[k] || { n: k, c: '#ffffff', d: '' };
/* ───────── 균열 조각: 클리어 랭크마다 · 정예마다. 잡화점에서 조각 cost개로 그 던전 균열 세트 한 개 ───────── */
const RSH = { rank: { SSS: 8, SS: 7, S: 6, A: 5, B: 4, C: 3, D: 3 }, elite: 1, cost: 60 };
/* ───────── 균열 세트 맞추기 (잡화점): 조각 RSH.cost개 → 고른 칸의 그 던전 균열 세트 한 개 (장비 Lv = RIFT_GLV) ───────── */
// 세트는 깬 균열 중 가장 뒤 던전 (없으면 숲)
const riftShopDg = sl => (DUNGEONS.filter(D => RIFT_OPEN.includes(D.id) && sl.dg[D.id].r && sl.dg[D.id].r.c > 0).pop() || DUNGEONS[0]).id;
function rshBuy(sl, dg, sk) {
  if (!sl || (sl.rsh || 0) < RSH.cost || sl.bag.length >= BAG_MAX || !GSLOT[sk]) return null;
  const k = RSET_KEYS.find(q => SETS[q].dg === dg) || RSET_KEYS[0], g = makeGear(RIFT_GLV[dg] || GLV_MAX, 4, sl.cls, sk);
  g.set = k; g.n = `${SETS[k].name}의 ${sk === 'wpn' ? WPN_NAME[sl.cls] : GNAME[sk][Math.min(4, tierOf(g.lv))]}`;
  sl.rsh -= RSH.cost; sl.bag.push(g); return g;
}
