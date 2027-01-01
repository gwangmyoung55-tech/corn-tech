// 던전 브레이커 — 주인공 스킬 효과 (Eteru 시트 + 도트 조각). 그림만 맡아요: 스킬 진행을 보고 그리기만 하고 전투 값 · 게임 난수는 건드리지 않아요.
// 시트를 못 읽으면 예전 그림이 그대로 나와요. (bossfx.js 다음 · awk.js 앞)
/* ───────── 시트 ───────── */
Object.assign(ETE, {
  s_twist: { w: 122, h: 130, n: 8, cols: 5, px: 58, py: 116, a: .74 }, s_ftwist: { w: 90, h: 109, n: 8, cols: 5, px: 45, py: 98, a: .6 }, s_toxic: { w: 104, h: 113, n: 8, cols: 5, px: 52, py: 88 },
  s_x_shade: { w: 128, h: 110, n: 9, cols: 5, px: 66, py: 56 }, s_x_frenzy: { w: 128, h: 110, n: 9, cols: 5, px: 66, py: 56 }, s_claw: { w: 118, h: 91, n: 9, cols: 5, px: 56, py: 46 },
  s_stab_wind: { w: 103, h: 65, n: 7, cols: 5, px: 53, py: 30 }, s_stab_heavy: { w: 124, h: 82, n: 7, cols: 5, px: 64, py: 34 },
  s_slash_heavy: { w: 128, h: 120, n: 10, cols: 5, px: 64, py: 56, seq: [0, 1, 4, 6, 7, 8, 9], slim: .72 },
  s_nova_bow: { w: 145, h: 147, n: 10, cols: 5, px: 74, py: 73, seq: [3, 4, 5, 6, 7, 8], a: .56 },
});
for (const k in ETE) if (k.startsWith('s_')) { const im = new Image(); im.src = 'img/ete/' + k + '.png'; ETE[k].img = im; }
/* ───────── 갈래마다의 색과 그림 ───────── */
// c: 도트 색 [어두운, 가운데, 밝은] · slash 베기 · boom 둘레 폭발 [시트, 배율(반지름 100일 때), 발밑 기준인가]
const SKT = {
  wind:   { c: ['#2b7fd0', '#8fe0ff', '#ffffff'], slash: 'slash_wind', ro: 1.15, fw: .32, sm: .8, stab: 's_stab_wind',  boom: ['nova_wind', 1.35, 0] },
  heavy:  { c: ['#a83208', '#ff9420', '#fff2b0'], slash: 's_slash_heavy', sq: [4, 4, 6, 7, 8, 9], stab: 's_stab_heavy', boom: ['heavy_blast', .74, 1], bq: [1, 2, 3, 4, 5, 6, 8, 10, 13, 16] },
  shade:  { c: ['#4a1c9a', '#a45cff', '#f3e6ff'], slash: 'slash_shade', sq: [4, 4, 6, 7, 8, 9], x: 's_x_shade',  boom: ['nova_shade', 1.35, 0] },
  frenzy: { c: ['#8a0a18', '#ff3a3a', '#ffd8b8'], slash: 'slash_frenzy', sq: [4, 4, 6, 7, 8, 9], x: 's_x_frenzy', claw: 's_claw', boom: ['nova_frenzy', 1.35, 0] },
  bow:    { c: ['#2a8a34', '#9cf070', '#fbffd8'], slash: 's_nova_bow', boom: ['s_nova_bow', 1.35, 0] },
  xbow:   { c: ['#b04a08', '#ffb43a', '#fff6c8'], slash: 'boom_xbow',  boom: ['boom_xbow', 1.5, 1] },
};
const SKT_BASE = { aren: 'wind', mujin: 'shade', serin: 'bow' };
const skTh = () => { const T = SKT[curJob()] || SKT[SKT_BASE[CH.id]]; return T && eteOk(T.slash) && eteOk(T.boom[0]) ? T : null; };
/* ───────── 지켜보기 ───────── */
let SKX = [], SK_G = null, SK_ROOM = null, SK_T = 0, SK_WAS = {}, SK_SEEN = new WeakMap();
const skx = o => { if (SKX.length < 70) SKX.push({ t: 0, fade: .3, ...o }); };
const sEte = (name, x, y, sc, dur, o) => { if (eteOk(name)) skx({ k: 'ete', name, x, y, sc, dur, ...o }); };
const skDeb = (x, y, n, pow, dir, c, dur = .55) => skx({ k: 'debris', x, y, n, pow, dir, seed: Math.round(x) + n, dur, c });
function skTick() {
  const T = G.playT + G.endT; if (G !== SK_G || G.room !== SK_ROOM || T < SK_T) { SK_G = G; SK_ROOM = G.room; SKX = []; SK_SEEN = new WeakMap(); SK_WAS = {}; SK_T = T; }
  const dt = Math.min(.1, T - SK_T), p = G.p, Q = skTh(); SK_T = T; for (const f of SKX) f.t += dt; SKX = SKX.filter(f => f.t < f.dur);
  if (!Q) { SK_WAS = {}; return; }
  const m = p.state === 'move' && p.move ? MOVES[p.move] : null, w = SK_WAS;
  if (m && m.skill) {
    const fresh = w.mv !== p.move || p.mt < w.mt - .001 || w.loops !== p.loops;
    if (p.actIdx >= 0 && (fresh || w.idx !== p.actIdx)) skSwing(p, m, p.actIdx, Q);
    if (p.parried && !w.par) { sEte(Q.boom[0], p.x + p.face * 22, p.y - (Q.boom[2] ? 10 : 50), Q.boom[1] * .7, .4, {}); skDeb(p.x + p.face * 26, p.y - 30, 14, 330, p.face, Q.c); }
    if (m.shoot && p.fired > (fresh ? 0 : w.fired || 0) && CH.id === 'serin') { const x = p.x + p.face * 44, y = p.y - p.z - 48; skx({ k: 'spark', x, y, big: false, c: Q.c, dir: p.face, dur: .16, r: 34 }); }
  }
  SK_WAS = m ? { mv: p.move, mt: p.mt, idx: p.actIdx, loops: p.loops, par: p.parried, fired: p.fired } : {};
  const see = o => { if (SK_SEEN.has(o)) return false; SK_SEEN.set(o, { x: o.x, y: o.y, z: o.z, X: o.x }); return true; };
  for (const f of G.fx) if (see(f)) skStar(f, p, Q);
  for (const f of G.efx) if (see(f)) skMark(f, p, Q);
  for (const s of G.stuck) if (see(s) && s.big) { sEte(Q.boom[0], s.x, s.y - (Q.boom[2] ? 0 : 20), Q.boom[1] * .8, .45, { big: true }); skDeb(s.x, s.y, 14, 360, 0, Q.c); }
  for (const q of G.projs) if (q.own === 'p') {
    if (see(q)) continue; const o = SK_SEEN.get(q);
    if (q.kind === 'gshock' && !(q.delay > 0) && Math.abs(q.x - o.X) >= 38) { o.X = q.x; sEte('heavy_pop', q.x, q.y + 6, .95 * (q.sc || 1), .38, { flip: q.x % 2 > 1 }); }   // 땅을 가르며 줄지어 터져요
  }
  for (const e of G.enemies) { const on = e.poisN > 0 && !e.dead, o = SK_SEEN.get(e) || {}; if (on && !o.poi) sEte('s_toxic', e.x, e.y + 10, .62 * ETYPES[e.t].r, .9, { loop: 12, fade: .5, big: true }); SK_SEEN.set(e, { poi: on }); }
}
// 스킬의 타격 순간마다 한 번
function skSwing(p, m, i, Q) {
  const f = p.face, y = p.y - p.z, L = m.range || [0, 90], last = i === m.acts.length - 1, big = last || m.heavy, dn = i % 2;
  if (!skOwn(m, Q)) return;
  if (m.flashLine || m.lineFx) {   // 일섬: 지나간 자리를 가로지르는 긴 칼빛
    const w = L[1] - L[0], x = p.x + f * (L[0] + L[1]) / 2; skx({ k: 'lane', x, y: y - 44, w: w * 1.12, d: f, c: Q.c, dur: .34 });
    sEte(Q.slash, x + f * w * .18, y - 46, w / 120, .3, { flip: f < 0, rot: f * (Q.ro ? 0 : .5), sy: .62, seq: Q.sq, over: true, fade: .4 }); skDeb(x, p.y, 14, 280, f, Q.c);
  } else if (m.xslash || Q.claw && m.acts.length > 2 && !m.ring) {   // 난무: X자와 갈래 칼자국을 번갈아
    const n = Q.claw && dn ? Q.claw : dn && !last ? Q.slash : Q.x, x = p.x + f * 64;
    sEte(n, x, y - 48 + (dn ? 6 : -4), (last ? 1.35 : .92) * (m.arc ? Math.max(1, m.arc.r / 92) : 1), last ? .38 : .24, { flip: f < 0 !== (dn === 1), seq: n === Q.x ? [2, 2, 3, 4, 5, 6, 7] : n === Q.slash ? Q.sq : [1, 2, 3, 4, 5, 6], over: true, fade: .4 });
  } else if (m.stab && Q.stab) {   // 찌르기: 앞으로 뻗는 창끝 같은 빛
    const w = L[1] - Math.max(0, L[0]); sEte(Q.stab, p.x + f * w * .52, y - 46 + (m.acts.length > 2 ? (i % 3 - 1) * 12 : 0), w / 78, big ? .3 : .22, { flip: f < 0, rot: f * .62, over: true, fade: .4 });
    if (big) skx({ k: 'lane', x: p.x + f * w * .6, y: y - 46, w, d: f, c: Q.c, dur: .22 });
  } else if (m.arc) {
    const r = m.arc.r, mid = (m.arc.a0 + m.arc.a1) / 2, up = m.lift > 300 || mid < -.5, s = Math.max(r, 78) / (big ? 72 : 82);
    sEte(Q.slash, p.x + f * r * (.5 + (Q.fw || 0)), y - 50 + (up ? -10 : 6), s * 1.08 * (Q.sm || 1), big ? .32 : .26, { flip: f < 0, rot: f * ((Q.ro || 0) + (up ? -.25 : clampA(mid) + dn * .35)), seq: Q.sq, over: true, fade: .4 });
    if (big && p.z < 30) skDeb(p.x + f * r * .7, p.y + 2, m.heavy ? 12 : 7, m.heavy ? 330 : 240, f, Q.c);
  }
}
const clampA = v => Math.max(-.5, Math.min(.5, v));
// 이 스킬의 칼 그림을 새것으로 바꿔 그리나 (아니면 예전 궤적)
const skOwn = (m, Q) => !!m.skill && !!Q && CH.id !== 'serin' && !m.ring && !!(m.flashLine || m.lineFx || m.xslash && Q.x || m.arc);
const skSwingOk = (p, m) => { const Q = skTh(); return skOwn(m, Q) || !!(m.skill && m.ring && Q && CH.id !== 'serin'); };
// 하얀 별 대신 갈래 색 불꽃: 적을 맞힌 자리만 (주인공이 맞은 자리 · 막힌 자리는 그대로)
function skStar(f, p, Q) {
  if (BF_STAR.has(f) || Math.abs(f.wx - p.x) < 24 && Math.abs(f.wy - (p.y - 50)) < 24 && p.state === 'hurt') return;
  if (!G.enemies.some(e => (e.flash > 0 || e.dead) && Math.abs(e.x - f.wx) < 26 && Math.abs(e.y - e.z - 44 * ETYPES[e.t].r - f.wy) < 60)) return;
  BF_STAR.add(f); skx({ k: 'spark', x: f.wx, y: f.wy, big: f.big, c: Q.c, dir: Math.sign(f.wx - p.x) || 1, dur: f.big ? .26 : .19, r: f.big ? 62 : 42 });
}
// 둘레 폭발 고리 · 순간이동 줄 · 늦게 터지는 베기 · 검기 기둥
function skMark(f, p, Q) {
  if (f.k === 'ring') {
    const s = f.rx / 100, n = Q.boom; BF_STAR.add(f); sEte(n[0], f.wx, f.wy + (n[2] ? 8 : -24 * Math.min(1.4, s)), n[1] * Math.max(.6, Math.min(1.7, s)), .46, { big: true, seq: Q.bq });
    skx({ k: 'shock', x: f.wx, y: f.wy, r0: f.rx * .3, r1: f.rx * 1.08, w: 11, col: Q.c[1], dur: .4, big: true }); skDeb(f.wx, f.wy, Math.min(22, 10 + Math.round(s * 7)), 300 + 90 * Math.min(2, s), 0, Q.c, .7);
  } else if (f.k === 'dash') { BF_STAR.add(f); skx({ k: 'lane', x: (f.x0 + f.x1) / 2, y: f.wy - 46, w: Math.abs(f.x1 - f.x0) + 20, d: Math.sign(f.x1 - f.x0) || 1, c: Q.c, dur: .3, h: 34 }); }
  else if (f.k === 'cut') { BF_STAR.add(f); const n = Q.x || Q.slash; sEte(n, f.wx, f.wy, CH.id === 'serin' ? .5 : .72, .26, { flip: f.a > 0, seq: Q.x ? [2, 3, 4, 5, 6, 7] : undefined, over: true, fade: .4 }); }
  else if (f.k === 'pillar') { BF_STAR.add(f); if (Q === SKT.heavy) sEte('heavy_pillar', f.wx, f.wy + 8, .95, .5, { big: true }); else sEte('s_twist', f.wx, f.wy + 8, .95, .45, { loop: 18, big: true }); skDeb(f.wx, f.wy, 14, 380, 0, Q.c); }
}
const skHide = f => BF_STAR.has(f);
/* ───────── 그리기 ───────── */
// 타격 불꽃: 뾰족한 도트 빛살이 튀는 쪽으로 길게 뻗었다가 끊어져요
function skSpark(f, cam) {
  const k = f.t / f.dur, x = f.x - cam, u = 1 / SC, o = 1 - (1 - k) ** 2.4; ctx.save();
  if (k < .45) { const s = (f.big ? 20 : 13) * (1 - k * 1.6); for (const [w, h, c] of [[2.4, .55, f.c[1]], [.55, 2, f.c[1]], [1.5, .8, f.c[2]], [.8, 1.4, f.c[2]]]) eteDot(x, f.y, s * w, s * h, c, .95); }
  const n = f.big ? 11 : 7;
  for (let i = 0; i < n; i++) {
    const h = eteHash(f.x + i * 7.3), h2 = eteHash(f.y + i * 3.1), a = (i / n) * Math.PI * 2 + h * .5, fw = .62 + .55 * Math.max(0, Math.cos(a) * f.dir), R = f.r * fw * (.65 + .5 * h2), r1 = R * o + 6, r0 = r1 - R * .55 * (1 - k * .75), cs = Math.cos(a), sn = Math.sin(a) * .85;
    for (let r = Math.max(4, r0); r < r1; r += u * 2) { const q = (r - r0) / (r1 - r0), s = (f.big ? 6.5 : 4.5) * (1 - k * .7) * (1 - Math.abs(q - .4)); eteDot(x + cs * r, f.y + sn * r, s, s, q > .7 ? f.c[0] : q > .4 ? f.c[1] : f.c[2], 1); }
  }
  ctx.restore();
}
// 지나간 자리의 긴 칼빛: 가운데가 두껍고 끝이 뾰족한 도트 띠, 뒤에서부터 끊겨 사라져요
function skLane(f, cam) {
  const k = f.t / f.dur, u = 2 / SC, n = Math.floor(f.w / u), H = (f.h || 30) * (1 - k) ** 1.4, x0 = f.x - cam - f.d * f.w / 2, hd = Math.min(1, k / .18); ctx.save();
  for (const [hk, c] of [[1, f.c[0]], [.58, f.c[1]], [.24, f.c[2]]]) for (let i = 0; i < n * hd; i++) {
    const q = i / n, h = H * hk * Math.sin(Math.PI * q ** 1.5) ** .7 * (.72 + .28 * Math.sin(i * .7 + f.t * 60)); if (h < 1 || q < (k - .35) * 1.5 && eteHash(i >> 2) > .3) continue;
    eteDot(x0 + f.d * i * u, f.y + Math.sin(i * .23 + f.t * 30) * 1.6, u + .4, h, c, hk === 1 ? .7 : 1);
  }
  ctx.restore();
}
// 화살 · 검기 꼬리: 날아온 쪽으로 가늘어지는 도트 띠 (그림보다 뒤에)
function skTrail(q, cam) {
  const Q = q.own === 'p' && !(q.delay > 0) && q.kind !== 'gshock' && q.kind !== 'hawk' && skTh(); if (!Q) return;
  const o = SK_SEEN.get(q); if (!o) return; const vert = q.kind === 'fall' || q.kind === 'up', d = vert ? (q.kind === 'fall' ? 1 : -1) : Math.sign(q.vx) || 1;
  const gone = vert ? Math.abs(q.z - o.z) : Math.abs(q.x - o.x), wv = q.kind === 'swave' || q.kind === 'xwave', s = wv ? (q.sc || 1) : q.kind === 'big' || q.big ? 1.6 : q.power ? 1.25 : 1, L = Math.min(gone, (wv ? 90 : 105) * s), x = q.x - cam, y = q.y - q.z; if (L < 8) return;
  const n = Math.ceil(L / 9); ctx.save();
  if (wv) for (let j = 0; j < 7; j++) {   // 검기: 갈라지는 바람 줄
    const h = eteHash(j + 2), l = L * (.35 + .65 * eteHash(j * 3 + Math.floor(SK_T * 20))), yy = y + (j - 3) * 17 * s; eteDot(x - d * (l / 2 + 14 * s + Math.abs(j - 3) * 6), yy, l, 2 + 2.5 * h, Q.c[j % 2], .75);
  } else for (const [w, c, a] of [[8, Q.c[0], .6], [4.5, Q.c[1], .95]]) for (let i = 0; i < n; i++) {
    const k = i / n, j = (eteHash(i + Math.floor(SK_T * 30)) - .5) * 3 * k * s, ww = Math.max(1.5, w * s * (1 - k)); vert ? eteDot(x + j, y - d * (i * 9 + 8), ww, 10, c, a * (1 - k * .6)) : eteDot(x - d * (i * 9 + 8), y + j, 10, ww, c, a * (1 - k * .6));
  }
  ctx.restore();
}
// X자 검기: 갈래 색 X가 잔상을 끌며 날아가요
function skXWave(q, cam) {
  const Q = skTh(); if (!Q || !Q.x || !eteOk(Q.x)) return false; const d = Math.sign(q.vx) || 1, s = (q.sc || 1) * .8;
  for (const [o, i, a] of [[44, 5, .35], [22, 4, .55], [0, 2 + Math.floor(SK_T * 16) % 2, 1]]) { ctx.save(); ctx.globalAlpha = 1; eteDraw({ name: Q.x, x: q.x - d * o * s, y: q.y - q.z, sc: s * (1 - o / 220), dur: 1, t: 1 - a, seq: [i], fade: 1, flip: d < 0 }, cam); ctx.restore(); }
  return true;
}
// 회전 스킬: 몸을 감싸고 도는 갈래 색 칼바람 (뒤쪽 절반은 몸 뒤에)
function skSpin(p, m, Q, cam, back) {
  const S = ETE[Q.slash], t = p.mt, x = p.x - cam, y = p.y - p.z, k = Math.min(1, (t - m.acts[0][0]) * 7 + .4), R = Math.max(.75, Math.min(1.25, (m.range ? m.range[1] : 110) / 115)); ctx.save(); ctx.imageSmoothingEnabled = false;
  ctx.beginPath(); ctx.rect(x - 220, back ? y - 300 : y - 44, 440, back ? 256 : 200); ctx.clip();
  for (let i = 0; i < 4; i++) {
    const lay = i >> 1, sq = S.seq || [3, 4, 5, 6], i0 = sq[Math.min(sq.length - 1, 1 + lay)], a = p.face * (t * (17 - lay * 3) + (i % 2) * Math.PI + lay * .8), sc = (1.15 - lay * .22) * k * R;
    ctx.save(); ctx.translate(x, y - 38 - lay * 24); ctx.scale(1.1 * p.face, .42); ctx.rotate(a * p.face); ctx.globalAlpha = .95 - lay * .2; ctx.scale(sc / SC, sc / SC); ctx.translate(18, 0);
    ctx.drawImage(S.img, (i0 % S.cols) * S.w, Math.floor(i0 / S.cols) * S.h, S.w, S.h, -S.px, -S.py, S.w, S.h); ctx.restore();
  }
  ctx.restore();
}
// 힘 모으기: 갈래 색 조각이 무기로 빨려 들어가고, 다 모이면 밝게 튀어요
function skCharge(p, m, Q, cam) {
  const k = Math.min(1, p.chargeT / m.charge.max), x = p.x - cam + p.face * 34, y = p.y - p.z - 50; ctx.save();
  for (let i = 0; i < 12 + 16 * k; i++) { const h = eteHash(i + 3), q = (SK_T * (1.6 + k) + h) % 1, a = i * 2.4 + q * 1.8, D = (1 - q) * (34 + 44 * k) + 4, s = 2 + 3.5 * q; eteDot(x + Math.cos(a) * D, y + Math.sin(a) * D * .8, s, s, Q.c[q > .65 ? 2 : k >= 1 ? 1 : i % 2], Math.min(1, q * 2)); }
  const s = 6 + 12 * k + (Math.floor(SK_T * 24) % 2) * 3; eteDot(x, y, s * 1.7, s * .5, Q.c[1], .8); eteDot(x, y, s * .5, s * 1.7, Q.c[1], .8); eteDot(x, y, s * .8, s * .8, Q.c[2], 1);
  ctx.restore();
}
// 회오리 장판: 시트가 있으면 true
function skTwist(q, cam) {
  if (['blades', 'saw', 'gravity', 'titan'].includes(q.look) || !eteOk('s_twist') || !eteOk('s_ftwist')) return false;
  const k = q.t < .15 ? Math.max(0, q.t / .15) : q.t > q.dur ? Math.max(0, 1 - (q.t - q.dur) / .25) : 1, fi = q.look === 'fire', S = fi ? 's_ftwist' : 's_twist', s = Math.max(.9, Math.min(1.7, q.rx / 62)); if (k <= 0) return true;
  ctx.save(); ctx.globalAlpha = 1;
  if (fi) for (const o of [-.55, .55]) eteDraw({ name: S, x: q.x + q.rx * o, y: q.y + 8, sc: s * .6 * k, dur: 1, t: SK_T + 9 + o, loop: 15, fade: 0, flip: o > 0 }, cam);
  eteDraw({ name: S, x: q.x + Math.sin(SK_T * 7) * 4, y: q.y + 14, sc: s * k, dur: 1e9, t: SK_T + 5, loop: 15, fade: 0 }, cam); ctx.restore(); return !fi;   // 불은 예전 불꽃도 함께 (불똥이 게임 난수를 써서 건너뛰면 안 돼요)
}
function skList(list, cam) {
  const p = G.p, Q = skTh(), top = p.y - .6, m = p.state === 'move' && p.move ? MOVES[p.move] : null;
  for (const f of SKX) if (f.t >= 0 && f.x > cam - 300 && f.x < cam + W + 300) list.push({ y: f.over || f.k === 'spark' || f.k === 'lane' ? 1e4 : Math.min(top, f.y + (f.big ? -14 : 1)), d: () => f.k === 'ete' ? eteDraw(f, cam) : f.k === 'spark' ? skSpark(f, cam) : f.k === 'lane' ? skLane(f, cam) : f.k === 'shock' ? eteShock(f, cam) : bfxDebris(f, cam) });
  if (Q) for (const q of G.projs) if (q.own === 'p') list.push({ y: q.y + .05, d: () => skTrail(q, cam) });
  if (Q && m && m.skill) {
    if (m.ring && CH.id !== 'serin' && p.mt >= m.acts[0][0] && p.mt <= m.lastAct + .08) { list.push({ y: p.y - .1, d: () => skSpin(p, m, Q, cam, true) }); list.push({ y: p.y + .3, d: () => skSpin(p, m, Q, cam, false) }); }
    if (m.charge && p.chargeT > 0 && p.fired === 0 && p.actIdx < 0) list.push({ y: p.y + .3, d: () => skCharge(p, m, Q, cam) });
  }
  if (SKX.some(f => f.k === 'ete')) list.push({ y: 1e4 + 1, d: () => bfxWarn(cam, SK_T, SKX) });   // 바닥 예고는 늘 효과 위에
}
