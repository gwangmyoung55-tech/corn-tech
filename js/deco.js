// 던전 브레이커 — 꾸미기 2단계: 등 뒤에 떠다니는 빛 장식 · 머리 위 이름표 (자료 · 저장 정리 · 그리기)
// 모든 파일은 같은 전역 공간을 써요. (back_data.js 다음, save.js 앞. 고르는 창은 mirror.js)
/* DECO[id] = { n 이름, a 업적 또는 g 골드 (둘 다 없으면 무료) } · b_ 등 장식 · f_ 이름표 틀(bg 바탕 · ed 테 · tt 칭호) · n_ 이름 색(col)
   저장: slot.deco = { b, f, n } (없으면 기본) · SAVE.decos = { 산 것: 1 } (모든 캐릭터가 함께) */
const DECO = {
  b_petal: { n: '벚꽃잎' }, b_ice: { n: '얼음 결정', a: 'dg_ice' }, b_ember: { n: '불씨 고리', a: 'dg_lava' }, b_star: { n: '별 고리', a: 'dg_spire' }, b_sword: { n: '빛의 검', g: 150000 }, b_wing: { n: '빛 날개', g: 300000 },
  f_none: { n: '글자만', tt: '#cfe0d8' }, f_wood: { n: '나무', bg: '#5a3a20', ed: '#a9713f', tt: '#ecc08c' }, f_silver: { n: '은', bg: '#434d59', ed: '#c6d0dc', tt: '#dbe4ee', a: 'lv30' }, f_gold: { n: '금', bg: '#5e4310', ed: '#ffd24a', tt: '#ffdf80', g: 200000 },
  f_arena: { n: '결투장', bg: '#3a1420', ed: '#ff8a5a', tt: '#ffc09a', a: 'duel10' },
  f_ice: { n: '얼음', bg: '#17395c', ed: '#8fdcff', tt: '#a9e4ff', a: 'dg_ice' }, f_lava: { n: '용암', bg: '#4a120c', ed: '#ff7a3a', tt: '#ffa06c', a: 'dg_lava' }, f_star: { n: '별', bg: '#2a1c58', ed: '#b79cff', tt: '#cbb8ff', a: 'dg_spire' },
  n_white: { n: '흰색', col: '#fff6e6' }, n_gold: { n: '금색', col: '#ffd84a' }, n_sky: { n: '하늘', col: '#9fe0ff' }, n_pink: { n: '분홍', col: '#ffb3d4' }, n_lime: { n: '연두', col: '#c6f28a' }, n_orange: { n: '주황', col: '#ffb46a' },
};
const DECO_K = ['b', 'f', 'n'], DECO_DEF = { b: null, f: 'f_wood', n: 'n_white' };
const DECO_LIST = { b: [null, ...Object.keys(DECO).filter(k => k[0] === 'b')], f: Object.keys(DECO).filter(k => k[0] === 'f'), n: Object.keys(DECO).filter(k => k[0] === 'n') };
const decoHas = (k, id) => typeof id === 'string' && DECO_LIST[k].includes(id);
function cleanDeco(o) { const d = {}; if (o && typeof o === 'object') for (const k of DECO_K) if (decoHas(k, o[k]) && o[k] !== DECO_DEF[k]) d[k] = o[k]; return d; }
function cleanDecos(o) { const d = {}; if (o && typeof o === 'object') for (const id in DECO) if (DECO[id].g && o[id]) d[id] = 1; return d; }
const decoOwn = id => { const q = DECO[id]; return !id || (!!q && (q.a ? !!SAVE.ach[q.a] : q.g ? !!SAVE.decos[id] : true)); };
function decoBuy(sl, id) {
  const q = DECO[id]; if (!sl || !q || !q.g || decoOwn(id) || sl.gold < q.g) return false;
  sl.gold -= q.g; SAVE.decos[id] = 1; writeSave(); return true;
}
// 이 캐릭터가 지금 보여 줄 것. 잃은 것은 기본으로 (운영자 칸은 산 목록이 따로라 그대로). all: 거울에서 미리 보기
function decoOf(sl, all) { const d = (sl && sl.deco) || {}, o = {}; for (const k of DECO_K) o[k] = d[k] && DECO[d[k]] && (all || sl.op || decoOwn(d[k])) ? d[k] : DECO_DEF[k]; return o; }

/* ───────── 등 장식 ─────────
   P(색, 진하기, x, y, 폭, 높이): 등 자리가 0,0 · 왼쪽(-)이 등 뒤. 빛 번짐 · 바닥 표시는 스킬과 적 신호가 쓰는 모양이라 안 써요 */
const BACK_ART = {
  b_wing(P, t) {
    const fl = Math.sin(t * 2.2) * .09;
    for (const [len, up, c] of [[34, .75, '#c9f0ff'], [30, .3, '#8fd8ff'], [22, -.2, '#6fb8f0']]) for (let i = 0; i < len; i += 2) {
      const q = i / len, a = up + fl * (1 + q), x = -4 - i * Math.cos(a), y = -4 - i * Math.sin(a) * (1.25 - q * .55); P(c, .88 - .35 * q, x, y, 2, Math.max(1, Math.round(6 * Math.sin(Math.PI * (.22 + q * .78))))); P('#fff', .85 - .4 * q, x, y, 2, 1);
    }
  },
  b_sword(P, t) { for (let k = 0; k < 3; k++) { const x = -13 - k * 8, y = -15 + k * 5 + Math.sin(t * 1.8 + k) * 2; P('#a8c8ff', .85, x, y + 1, 2, 16); P('#fff', .85, x, y, 1, 14); P('#ffd98a', .9, x - 2, y + 15, 6, 1); P('#ffd98a', .85, x, y + 16, 2, 3); } },
  b_ice(P, t) { [[-13, -14, 5], [-22, -3, 7], [-14, 9, 4]].forEach(([x, c, r], k) => { const y = c + Math.sin(t * 1.6 + k * 2) * 2; for (let i = -r; i <= r; i++) { const w = Math.max(1, Math.round((r - Math.abs(i)) * .7)); P('#7fc8f4', .8, x - w, y + i, w, 1); P('#e6faff', .9, x, y + i, w, 1); } }); },
  b_ember(P, t) {
    for (let i = 0; i < 36; i++) { const a = i / 36 * 6.283 + t * .7, r = 23 + Math.sin(i * 2.4 + t * 3) * 1.8, b = i % 3 ? 2 : 3; P(['#ff7a2c', '#ffc24c', '#e2481c'][i % 3], .9, -9 + Math.cos(a) * r, -1 + Math.sin(a) * r, b, b); }
    for (let i = 0; i < 6; i++) { const q = (i * .37 + t * .6) % 1, a = i * 1.05 + 3.3; P('#ffe08a', .85 * (1 - q), -9 + Math.cos(a) * 22, -8 + Math.sin(a) * 18 - q * 14, 1, 2); }
  },
  b_star(P, t) {
    for (let i = 0; i < 32; i++) { const a = i / 32 * 6.283; P('#b8a0f0', .45, -6 + Math.cos(a) * 24, Math.sin(a) * 8 - 4, 1, 1); }
    for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283 + t * .8, x = -6 + Math.cos(a) * 24, y = Math.sin(a) * 8 - 4; P('#ffe9a0', .95, x - 2, y, 5, 1); P('#ffe9a0', .95, x, y - 2, 1, 5); P('#fff', 1, x, y, 1, 1); }
  },
  b_petal(P, t) { for (let i = 0; i < 16; i++) { const q = (i * .618 + t * .16) % 1, x = -9 - q * 30 + Math.sin(i * 3 + t) * 3, y = -20 + ((i * 7) % 30) + q * 8, a = .98 * Math.min(1, q * 8, (1 - q) * 3); P('#f48fb6', a, x, y, 3, 2); P('#ffd6e4', a, x + (Math.sin(t * 3 + i) > 0 ? 1 : 0), y - 1, 2, 2); } },
};
// 등 자리를 부드럽게 따라가요: key마다 하나 (마을 · 던전 …). 처음 · 오래 쉼 · 순간 이동이면 바로 옮겨요
const BACK_F = {};
const backSpot = (cls, f) => { const c = SHEETS[cls][f[0]] && SHEETS[cls][f[0]][f[1]]; return (c && BACK_POS[cls] && BACK_POS[cls][c[0] + '_' + c[1]]) || [-8, -40]; };
function backFollow(key, cls, f, face, wx, wy, a = 1) {
  const now = performance.now() / 1000, [bx, by] = backSpot(cls, f), tx = bx * (face > 0 ? 1 : -1); let F = BACK_F[key];
  if (!F || F.cls !== cls || now - F.t > .3 || now < F.t || Math.hypot(wx - F.wx, wy - F.wy) > 60) F = BACK_F[key] = { cls, x: tx, y: by, lx: 0, ly: 0, a, wx, wy, t: now };
  const dt = now - F.t, k = 1 - Math.exp(-dt * 13), m = Math.exp(-dt * 12);
  F.x += (tx - F.x) * k; F.y += (by - F.y) * k; F.a += (a - F.a) * (1 - Math.exp(-dt * 5));
  F.lx = clamp((F.lx - (wx - F.wx) * SC) * m, -7, 7); F.ly = clamp((F.ly - (wy - F.wy) * SC) * m, -7, 7); F.wx = wx; F.wy = wy; F.t = now; return F;
}
// (x, y): 발 자리(그 화면의 좌표) · s: 도트 한 칸 크기 · o = { wx, wy 세상 자리(따라오는 느낌), a 진하기 목표 }
function decoBack(g, key, id, cls, f, x, y, face, s = 1, alpha = 1, o = {}) {
  if (!BACK_ART[id] || !f) return; const F = backFollow(key, cls, f, face, o.wx ?? x, o.wy ?? y, o.a ?? 1), A = alpha * F.a; if (A < .02) return;
  const X = x + Math.round(F.x + F.lx) * s, Y = y + Math.round(F.y + F.ly) * s;
  g.save(); BACK_ART[id]((c, a, px, py, w, h) => { g.globalAlpha = clamp(A * a, 0, 1); g.fillStyle = c; const q = Math.round(px); g.fillRect(X + (face > 0 ? q : -q - w) * s, Y + Math.round(py) * s, w * s, h * s); }, performance.now() / 1000); g.restore();
}
// 도트 화면(마을 · 던전)에 내 캐릭터의 장식을. drawHeroSprite 바로 앞에 불러요
function decoWorld(key, sl, f, x, y, face, alpha = 1, o) {
  const id = decoOf(sl).b; if (!id || !imgReady(sl.cls)) return;
  wctx.save(); wctx.setTransform(1, 0, 0, 1, 0, 0); decoBack(wctx, key, id, sl.cls, f, Math.round(x * SC) + SHX, Math.round(y * SC) + SHY, face, 1, alpha, o); wctx.restore();
}
// 던전에서 장식의 진하기: 싸움을 가리지 않게
const decoDim = p => p.state === 'dead' || p.state === 'down' ? 0 : p.state === 'move' || p.state === 'awk' ? .4 : .78;

/* ───────── 이름표 ───────── */
// 가운데 아래(cx, by)에 이름표. T = titleOf(sl) 또는 null · d = decoOf(sl) → 그린 자리
function drawPlate(cx, by, name, T, d, o = {}) {
  const q = DECO[d.f] || DECO.f_wood, col = (DECO[d.n] || DECO.n_white).col, max = o.max || 190, fs = o.size || 15, tt = T ? `${T.star ? '★ ' : ''}「${T.n}」` : '';
  ctx.save(); ctx.globalAlpha *= o.a ?? 1; ctx.textAlign = 'center'; ctx.font = `bold ${fs}px ${FONT}`; let w = ctx.measureText(name).width;
  if (tt) { ctx.font = `bold 11px ${FONT}`; w = Math.max(w, ctx.measureText(tt).width); }
  w = Math.round(clamp(w + 24, 64, max)); const h = tt ? 38 : 24, x = Math.round(cx - w / 2), y = Math.round(by - h);
  if (q.bg) {
    ctx.fillStyle = q.bg; ctx.fillRect(x + 3, y, w - 6, h); ctx.fillRect(x, y + 3, w, h - 6); ctx.fillStyle = q.ed; const R = (...L) => L.forEach(r => ctx.fillRect(...r)), m = Math.round(x + w / 2);
    R([x + 3, y, w - 6, 2], [x + 3, y + h - 2, w - 6, 2], [x, y + 3, 2, h - 6], [x + w - 2, y + 3, 2, h - 6]);
    if (d.f === 'f_wood') R([x + 5, y + h / 2 - 1, 3, 3], [x + w - 8, y + h / 2 - 1, 3, 3]);
    else if (d.f === 'f_gold') R([m - 6, y - 3, 12, 3], [m - 2, y - 6, 4, 3]);
    else if (d.f === 'f_ice') R([x + 9, y - 3, 3, 5], [x + 15, y - 6, 3, 8], [x + 21, y - 3, 3, 5]);
    else if (d.f === 'f_lava') R([x + w * .14, y + h, 3, 3], [x + w * .38, y + h, 3, 5], [x + w * .84, y + h, 3, 4]);
    else if (d.f === 'f_star') for (const [a, b] of [[x + 1, y + 1], [x + w - 2, y + h - 2]]) R([a - 4, b, 9, 1], [a, b - 4, 1, 9], [a - 1, b - 1, 3, 3]);
  }
  const put = (s, yy, size, min, c) => { ctx.fillStyle = c; if (!q.bg) { ctx.shadowColor = 'rgba(0,0,0,.95)'; ctx.shadowBlur = 3; fitText(s, cx, yy, w - 12, size, min, true); } fitText(s, cx, yy, w - 12, size, min, true); };
  if (tt) put(tt, y + 14, 11, 8, q.tt); put(name, y + h - 7, fs, 9, col); ctx.restore(); return { x, y, w, h };
}
// 걷는 마을: 내 머리 위. 주민 이름 · 말풍선과 겹치면 흐리게, 이야기 중에는 숨겨요 (village.js, 주민 이름보다 먼저 그려요)
let PLATE = null;   // 이번에 그린 자리 (시험에서 봐요)
function villagePlate(cam) {
  PLATE = null; const s = slot(); if (!s || TALK || VT.cast || VT.fade || TOWN.open) return;
  const T = titleOf(s), cx = clamp(VT.x - cam, 100, W - 100), by = VT.y + (BACK_TOP[s.cls + '/' + (s.job || '')] ?? -66) / SC - 8, w = 130, h = T ? 38 : 24;
  const hit = vThings().some(q => q.folk && Math.abs(q.x - cam - cx) < (VT.bub && VT.bub.id === q.folk ? 150 : 90) && Math.abs(q.y - FOLK[q.folk].look.h - 18 - (by - h / 2)) < h / 2 + 20);
  PLATE = { ...drawPlate(cx, by, shownName(s), T, decoOf(s), { a: hit ? .35 : 1 }), dim: hit };
}
