// 던전 브레이커 — 보스 공격 효과 (Eteru 시트 + 도트 조각). 그림만 맡아요: 보스 상태를 보고 그리기만 하고 전투 값 · 게임 난수는 건드리지 않아요.
// 효과는 늘 주인공 뒤에 그려요. 시트를 못 읽으면 예전 그림이 나오고 도트 조각만 더해져요. (etefx.js 다음 · awk.js 앞)
/* ───────── 시트 ───────── */
Object.assign(ETE, {
  b_slash_red: { w: 122, h: 104, n: 10, cols: 5, px: 58, py: 40 }, b_slash_dark: { w: 121, h: 97, n: 10, cols: 5, px: 57, py: 34 }, b_slash_fire: { w: 128, h: 104, n: 10, cols: 5, px: 64, py: 40 },
  b_earth: { w: 122, h: 119, n: 10, cols: 5, px: 62, py: 88 }, b_ice: { w: 103, h: 99, n: 12, cols: 5, px: 39, py: 88 }, b_crys: { w: 99, h: 105, n: 12, cols: 5, px: 53, py: 96 }, b_thorn: { w: 81, h: 88, n: 10, cols: 5, px: 44, py: 81 },
  b_icepop: { w: 79, h: 76, n: 10, cols: 5, px: 44, py: 62 }, b_water: { w: 155, h: 159, n: 12, cols: 5, px: 75, py: 123 }, b_bolt: { w: 119, h: 152, n: 12, cols: 5, px: 58, py: 126 },
});
for (const k in ETE) if (k.startsWith('b_')) { const im = new Image(); im.src = 'img/ete/' + k + '.png'; ETE[k].img = im; }
for (const k of ['b_slash_red', 'b_slash_dark', 'b_slash_fire']) Object.assign(ETE[k], { seq: [3, 4, 5, 6, 7, 8], slim: .62 });
/* ───────── 보스마다의 속성 ───────── */
// c: 도트 조각 색 [어두운, 가운데, 밝은] · hit: 휘두르기(칼) 또는 앞땅 내려치기 · land: 뛰어내려 찍기 · wave: 충격파를 바꿔 그릴 시트 · nova: 단계가 바뀔 때
const BTH = {
  red:   { c: ['#8a1a10', '#ff5a2a', '#ffe0a8'], slash: 'b_slash_red',  land: 'b_earth', lsc: 1.5 },
  rock:  { c: ['#6b4430', '#e0a050', '#fff0c0'], hit: 'b_earth', hsc: 1.1, land: 'b_earth', lsc: 1.8 },
  dark:  { c: ['#3a1470', '#a050ff', '#f0e0ff'], slash: 'b_slash_dark', land: 'b_thorn', lsc: 1.7, multi: true, nova: 'nova_shade' },
  ice:   { c: ['#2a68b8', '#7adcff', '#ffffff'], hit: 'b_ice', hsc: 1.05, land: 'b_ice', lsc: 1.75, multi: true, wave: 'b_ice', nova: 'nova_wind' },
  fire:  { c: ['#b8300a', '#ff8a1c', '#fff2a8'], slash: 'b_slash_fire', land: 'heavy_blast', lsc: 1.05, nova: 'nova_frenzy' },
  water: { c: ['#1773ce', '#4ad4ff', '#f0ffff'], hit: 'b_water', hsc: .75, land: 'b_water', lsc: 1.2, nova: 'nova_wind' },
  storm: { c: ['#a87010', '#ffe26a', '#ffffff'], hit: 'b_bolt', hsc: .85, land: 'b_bolt', lsc: 1.7, wave: 'b_bolt', nova: 'nova_wind' },
  crys:  { c: ['#5212a9', '#b070ff', '#f6e6ff'], hit: 'b_crys', hsc: .85, land: 'b_crys', lsc: 1.35, multi: true, nova: 'nova_shade' },
};
const BOSS_TH = { boss: 'red', rockking: 'rock', darkknight: 'dark', examiner: 'dark', icelord: 'ice', flamelord: 'fire', priestess: 'water', titan: 'storm', king: 'dark', r_boss: 'dark', r_rockking: 'crys', r_darkknight: 'dark', r_icelord: 'ice', r_flamelord: 'fire' };
const bossTh = e => BTH[BOSS_TH[e.t]];
/* ───────── 상태 지켜보기 ───────── */
let BFX = [], BF_G = null, BF_ROOM = null, BF_T = 0, BF_SEEN = new WeakMap(), BF_STAR = new WeakSet(), BF_TH = null;
const bfx = o => { if (BFX.length < 60) BFX.push({ t: 0, fade: .3, ...o }); };
const bEte = (name, x, y, sc, dur, o) => { if (eteOk(name)) bfx({ k: 'ete', name, x, y, sc, dur, ...o }); };
const BF_SMALL = { b_ice: [2, 3, 5, 6, 7, 8, 9, 10], b_crys: [2, 3, 5, 6, 7, 8, 9, 10], b_thorn: [1, 3, 4, 5, 6, 7, 8, 9] };   // 짧게 솟았다 부서지기
const BF_LAND = { b_ice: [1, 2, 4, 5, 5, 6, 7, 8, 9, 10, 11], b_crys: [1, 2, 4, 5, 5, 6, 7, 8, 9, 10, 11], b_thorn: [1, 2, 4, 5, 5, 6, 7, 8, 9], heavy_blast: ETE.heavy_blast.small };   // 첫 칸(흐릿한 칸)은 빼요
function bfxTick() {
  const T = G.playT + G.endT; if (G !== BF_G || G.room !== BF_ROOM || T < BF_T) { BF_G = G; BF_ROOM = G.room; BFX = []; BF_SEEN = new WeakMap(); BF_T = T; }
  const dt = Math.min(.1, T - BF_T); BF_T = T; for (const f of BFX) f.t += dt; BFX = BFX.filter(f => f.t < f.dur);
  BF_TH = null;
  for (const e of G.enemies) { const B = ETYPES[e.t].boss && bossTh(e); if (!B) continue; if (!e.dead) BF_TH = B; bfxBoss(e, B, dt); }
  if (!BF_TH) return;
  for (const z of G.zones) if (z.done && !BF_SEEN.has(z)) { BF_SEEN.set(z, 1); bfxZone(z); }
  for (const q of G.projs) if (q.own === 'e' && q.kind === 'wave' && !(q.delay > 0) && bWave(q)) { const w = BF_SEEN.get(q); if (w === undefined || Math.abs(q.x - w) >= 40) { BF_SEEN.set(q, q.x); if (w !== undefined) bEte(bWave(q), q.x - Math.sign(q.vx) * 26, q.y + 4, .5, .4, { seq: bWave(q) === 'b_bolt' ? [4, 5, 7, 9, 11] : [5, 6, 7, 8, 9, 10], flip: Math.floor(q.x / 40) % 2 > 0 }); } }
  if (G.void) for (const h of G.void.haz) if (h.t >= h.warn && !BF_SEEN.has(h)) { BF_SEEN.set(h, 1); bfxHaz(h); }
}
function bfxBoss(e, B, dt) {
  const was = BF_SEEN.get(e) || { s: e.state, st: e.st, tr: [] }, s = e.state, d = ETYPES[e.t], fresh = s !== was.s || e.st < was.st, tr = was.tr, r = d.r, y = e.y + 4;
  BF_SEEN.set(e, { s, st: e.st, tr });
  for (const q of tr) q.t += dt; while (tr.length && tr[0].t > .42) tr.shift();
  if (e.dead) return;
  if ((s === 'charge' || s === 'rrush') && (!tr.length || Math.abs(tr[tr.length - 1].x - e.x) > 12)) { tr.push({ x: e.x - e.face * 16, y: e.y, t: 0 }); if (tr.length > 40) tr.shift(); }
  if (d.void && s === 'kpose' && e.k === 'blink') for (const f of G.pfx || []) if (f.k === 'poof' && f.t < .1 && Math.abs(f.x - e.x) < 2 && !BF_STAR.has(f)) bfxPoof(e);
  if (!fresh) return;
  if ((s === 'act' || (was.s === 'wind' && s === 'rec')) && !d.void) bfxHit(e, B, d);
  if (was.s === 'leap' && s !== 'leap') {
    const x = e.x; bEte(B.land, x, y + 6, B.lsc, B.land === 'heavy_blast' ? .8 : .7, { seq: BF_LAND[B.land], tall: B.land === 'b_bolt', big: true });
    if (B.multi) for (const [o, q, t] of [[-88, .62, -.03], [88, .62, -.03], [-46, .5, 0], [46, .5, 0]]) bEte(B.land, x + o, y + (Math.abs(o) > 60 ? -4 : 16), B.lsc * q, .55, { seq: BF_SMALL[B.land], t, flip: o > 0 });
    bfx({ k: 'debris', x, y, n: 26, pow: 480, dir: 0, seed: Math.round(x) + 11, dur: .85, c: B.c });
  }
  if (was.s === 'shockPrep' && s === 'rec') bEte(B === BTH.dark ? 'nova_shade' : B.hit || B.land, e.x + (d.moves.shock === 'both' ? 0 : e.face * 34), y + (B === BTH.dark ? -30 : 4), B === BTH.dark ? 1 : B.hit ? B.hsc * 1.35 : .8, .55, { big: true });
  if (was.s === 'rainPrep' && s === 'rec') { bEte(B.land, e.x, y + 4, B.lsc * .75, .6, { big: true, seq: BF_LAND[B.land] }); bfx({ k: 'debris', x: e.x, y, n: 16, pow: 380, dir: 0, seed: Math.round(e.x) + 5, dur: .75, c: B.c }); }
  if (s === 'blinkOut' || s === 'blinkIn') bfxPoof(e);
  if (s === 'roar') { if (B.nova) bEte(B.nova, e.x, e.y - 40, 1.7, .6, { big: true }); else bEte(B.land, e.x, y + 4, 1.9, .7, { big: true }); bfx({ k: 'debris', x: e.x, y, n: 20, pow: 420, dir: 0, seed: 77, dur: .8, c: B.c }); }
}
// 하얀 연기 대신 어둠이 솟아요 (그림자처럼 사라졌다 나타날 때)
function bfxPoof(e) {
  if (!eteOk('b_thorn') || !eteOk('charge_shade')) return;
  for (const f of G.pfx || []) if (f.k === 'poof' && f.t < .1 && Math.abs(f.x - e.x) < 2) BF_STAR.add(f);
  bEte('charge_shade', e.x, e.y - 50, 1.3, .42, { fade: .5, seq: [6, 8, 10, 11, 12, 13] }); bEte('b_thorn', e.x, e.y + 6, 1.15, .4, { seq: [5, 7, 8, 9] });
  bfx({ k: 'debris', x: e.x, y: e.y, n: 14, pow: 330, dir: 0, seed: Math.round(e.x) + 3, dur: .6, c: BTH.dark.c });
}
function bfxHit(e, B, d) {
  const f = e.face, R = d.reach;
  if (B.slash) bEte(B.slash, e.x + f * R * .5, e.y - 46, R / 82, .3, { flip: f < 0, sy: 1.05, fade: .4 });
  else bEte(B.hit, e.x + f * R * .62, e.y + 8, B.hsc, B.hit === 'b_bolt' ? .4 : .5, { seq: BF_SMALL[B.hit], flip: f < 0 });
  bfx({ k: 'debris', x: e.x + f * R * .6, y: e.y + 4, n: B.slash ? 7 : 12, pow: B.slash ? 260 : 340, dir: f, seed: Math.round(e.x) + 31, dur: .6, c: B.c });
}
function bfxZone(z) {   // 바닥 예고가 터질 때
  const fl = z.x % 2 > 1;
  if (eteOk('b_earth')) for (const f of G.fx) if (f.big && f.wx === z.x && f.wy === z.y - 10) BF_STAR.add(f);   // 하얀 별 도형은 숨겨요
  if (z.kind === 'rock') bEte('b_earth', z.x, z.y + 6, z.r / 62, .5, { flip: fl });
  else if (z.kind === 'icicle') { bEte('b_ice', z.x, z.y + 6, z.r / 78, .5, { seq: [5, 6, 7, 8, 9, 10], flip: fl }); bEte('b_icepop', z.x, z.y + 4, z.r / 44, .5, { flip: !fl }); }
  else if (z.kind === 'erupt') bEte('heavy_pop', z.x, z.y + 8, z.r / 42, .5, { flip: fl });
  else if (z.kind === 'geyser') bEte('b_water', z.x, z.y + 6, z.r / 78, .55, { flip: fl });
  else if (z.kind === 'bolt') bEte('b_bolt', z.x, z.y + 6, z.r / 64, .55, { seq: [4, 5, 6, 7, 8, 9, 10, 11], flip: fl });
  else if (z.fis) bEte('b_crys', z.x, z.y + 6, z.r / 60, .5, { seq: BF_SMALL.b_crys, flip: fl });
}
function bfxHaz(h) {   // 공허의 왕 (void.js의 위험 칸)
  if (h.k === 'sweep') { const x = (h.x0 + h.x1) / 2; bEte('b_slash_dark', x, (h.y0 + h.y1) / 2 - 40, 1.75, .34, { flip: h.f < 0, fade: .4 }); }
  else if (h.k === 'slam') { bEte('nova_shade', h.x, h.y - 26, 1.35, .5, { big: true }); for (const o of [-70, 70, -30, 30]) bEte('b_thorn', h.x + o, h.y + (Math.abs(o) > 50 ? 2 : 20), .75, .5, { seq: BF_SMALL.b_thorn, flip: o > 0 }); }
  else if (h.k === 'root') { bEte('b_thorn', h.x, h.y + 8, .95, .42, { seq: BF_SMALL.b_thorn, flip: h.x % 2 > 1 }); }
  else if (h.k === 'blade') for (let i = 0; i < 4; i++) bEte('b_slash_dark', G.camX + 110 + i * 250, (h.y0 + h.y1) / 2 - 8, 1.7, .32, { t: -i * .035, rot: Math.PI / 4, sy: .8, fade: .4 });
}
/* ───────── 그리기 ───────── */
const bWave = q => q.fx === 'e_shock' && BF_TH && BF_TH.wave && eteOk(BF_TH.wave) ? BF_TH.wave : null;
// 충격파 머리: 얼음 거인은 솟는 얼음, 폭풍 거신은 땅을 기는 번개 (맞는 자리와 같은 곳)
function bfxWave(q, cam, t) {
  const n = bWave(q); if (!n) return false; const f = Math.floor(t * 18) % 3;
  eteDraw({ name: n, x: q.x, y: q.y + 6, sc: n === 'b_ice' ? .72 : .6, dur: 1, t: 0, seq: [n === 'b_ice' ? 2 + f : f], fade: 0, flip: q.vx < 0 }, cam); return true;
}
const bfxStar = f => BF_STAR.has(f);
// 기 모으기: 도트 조각이 보스에게 빨려 들어가요 (공격이 온다는 신호)
function bfxGather(e, B, cam) {
  const T = { wind: .4, shockPrep: .6, rainPrep: .7, slamPrep: .45, spinPrep: .6, prep: .5 }[e.state]; if (!T) return;
  const k = Math.min(1, e.st / T), r = ETYPES[e.t].r, x = e.x - cam, y = e.y - e.z - 48 * r, n = e.state === 'wind' ? 14 : 30; ctx.save();
  for (let i = 0; i < n; i++) {
    const h = eteHash(i + 3), q = (k * 1.6 + h) % 1, a = i * 2.4 + q * 1.4, D = (1 - q) * (70 + eteHash(i + 60) * 60) * r + 10, s = 2.5 + 4 * q; if (k < h * .4) continue;
    eteDot(x + Math.cos(a) * D, y + Math.sin(a) * D * .7, s, s, B.c[q > .7 ? 2 : 1], Math.min(1, q * 2) * .9); eteDot(x + Math.cos(a - .12) * (D + 9), y + Math.sin(a - .12) * (D + 9) * .7, s * .7, s * .7, B.c[0], q * .7);
  }
  ctx.restore();
}
// 돌진 꼬리: 몸 뒤로 길게 끌리는 속성 색 불길 (몸 쪽은 밝고 두껍게, 끝은 어둡고 가늘게)
function bfxTrail(e, B, tr, cam) {
  if (tr.length < 2) return; const r = ETYPES[e.t].r, on = e.state === 'charge' || e.state === 'rrush', q = tr[tr.length - 1], d = Math.sign(q.x - tr[0].x) || e.face, x1 = (on ? e.x : q.x) - d * 6, L = Math.min(330, Math.abs(x1 - tr[0].x) + 30), u = 2 / SC, n = Math.floor(L / u), fd = on ? 1 : Math.max(0, 1 - q.t / .42), T = Math.floor(BF_T * 30);
  ctx.save();
  const wob = (v, m) => .5 + .28 * Math.sin(v * .31 + BF_T * 41 + m) + .22 * Math.sin(v * .83 + BF_T * 67 + m * 2);   // 앞으로 흐르는 일렁임
  for (const [hk, c, a, len] of [[1, B.c[0], .75, 1], [.7, B.c[1], .9, .82], [.34, B.c[2], 1, .55]]) for (let i = 0; i < n * len; i++) {
    const k = i / (n * len), H = 118 * r * hk * (1 - k) ** .7; if (k > .55 && eteHash((i >> 1) * 1.7 + T) < (k - .55) * 1.6) continue;
    const mid = q.y - 48 * r - k * 14, up = H * (.22 + .5 * wob(i, 0)), dn = H * (.18 + .4 * wob(i, 4)); eteDot(x1 - d * i * u - cam, mid + (dn - up) / 2, u + .4, up + dn, c, a * fd * (1 - k * .45));
  }
  if (on) for (let i = 0; i < 6; i++) { const h = eteHash(i + 5), k = (BF_T * 5 + h) % 1; eteDot(e.x - cam - d * (k * 170 - 50), e.y - 8 - i * 17 * r, 50 * (1 - k) + 6, 2, B.c[2], (1 - k) * .8); }   // 갈라지는 바람 줄
  ctx.restore();
}
// 도끼 회오리: 붉은 칼바람이 바닥에 누워 돌아요
const bfxSpinOk = e => { const B = bossTh(e); return !!B && eteOk(B.slash || 'b_slash_dark'); };
function bfxSpin(e, B, cam, back) {
  const S = ETE[B.slash || 'b_slash_dark'], t = e.st, x = e.x - cam; ctx.save(); ctx.imageSmoothingEnabled = false; ctx.beginPath(); ctx.rect(x - 200, back ? e.y - 300 : e.y - 46, 400, back ? 254 : 200); ctx.clip();
  for (let i = 0; i < 6; i++) {
    const lay = i >> 1, i0 = 3 + lay, a = t * (15 - lay * 2) + (i % 2) * Math.PI + lay * .7, sc = (1.3 - lay * .16) * Math.min(1, .5 + t * 3);
    ctx.save(); ctx.translate(x, e.y - 40 - lay * 26); ctx.scale(1.12, .42); ctx.rotate(a); ctx.globalAlpha = .95 - lay * .2; ctx.scale(sc / SC, sc / SC); ctx.translate(18, 0);
    ctx.drawImage(S.img, (i0 % S.cols) * S.w, Math.floor(i0 / S.cols) * S.h, S.w, S.h, -S.px, -S.py, S.w, S.h); ctx.restore();
  }
  ctx.restore();
}
function bfxDebris(f, cam) {   // 속성 색 조각이 튀어 올랐다 떨어져요
  ctx.save();
  for (let i = 0; i < f.n; i++) {
    const h = eteHash(f.seed + i), h2 = eteHash(f.seed + i + 50), h3 = eteHash(f.seed + i + 99), vx = (h - .5) * 2 * f.pow * .75 + f.dir * f.pow * .25, vy = f.pow * (.4 + h2 * .7), t = f.t, z = vy * t - 700 * t * t; if (z < 0) continue;
    const q = t / (vy / 700), s = 2.5 + h3 * 4, x = f.x - cam + (h3 - .5) * 60 + vx * t, y = f.y + (h3 - .5) * 26 - z; eteDot(x, y, s, s, f.c[q < .35 ? 2 : q < .7 ? 1 : 0], 1); eteDot(x - vx * .02, y + (vy - 1400 * t) * .02, s * .7, s * .7, f.c[0], .7);
  }
  ctx.restore();
}
// 효과에 덮인 바닥 예고를 효과 위(주인공 아래)에 한 번 더
function bfxWarn(cam, t, X = BFX) {
  const L = X.filter(f => f.k === 'ete' && f.t >= 0); if (!L.length) return;
  const ring = (x, y, rx, ry, c, k) => {
    if (!L.some(f => Math.abs(f.x - x) < rx + ETE[f.name].w * f.sc * .75 && y > f.y - ETE[f.name].h * f.sc * 1.6 && y - ry < f.y + 40)) return;
    ctx.fillStyle = `rgba(${c},.2)`; ctx.strokeStyle = `rgba(${c},${.75 + .25 * Math.sin(t * 20)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x - cam, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = `rgba(${c},.25)`; ctx.beginPath(); ctx.ellipse(x - cam, y, rx * k, ry * k, 0, 0, Math.PI * 2); ctx.fill();
  };
  ctx.save();
  for (const z of G.zones) if (!z.done) ring(z.x, z.y, z.r, z.r * .45, zoneRGB(z), Math.min(1, z.t / z.delay));
  for (const e of G.enemies) if (!e.dead && e.state === 'leap') ring(e.tx, e.ty, 115, 45, '255,74,50', Math.min(1, e.st / .75));
  if (G.void) for (const h of G.void.haz) if (h.ell && h.t >= 0 && h.t < h.warn) ring(h.x, h.y, h.rx, h.ry, '190,120,255', h.t / h.warn);
  ctx.restore();
}
// drawWorld의 앞뒤 차례 목록에 끼워 넣기: 효과는 주인공보다 늘 뒤
function bfxList(list, cam, t) {
  if (!BF_TH && !BFX.length) return; const top = G.p.y - .7, key = y => Math.min(y, top);
  for (const f of BFX) if (f.t >= 0 && f.x > cam - 260 && f.x < cam + W + 260) list.push({ y: key(f.y + (f.big ? -14 : 1)), d: () => f.k === 'ete' ? eteDraw(f, cam) : bfxDebris(f, cam) });
  for (const e of G.enemies) {
    const B = ETYPES[e.t].boss && bossTh(e), q = B && BF_SEEN.get(e); if (!q) continue;
    if (q.tr.length) list.push({ y: key(e.y - .3), d: () => bfxTrail(e, B, q.tr, cam) });
    if (e.dead) continue;
    if (e.state === 'spin' && bfxSpinOk(e)) { list.push({ y: e.y - .2, d: () => bfxSpin(e, B, cam, true) }); list.push({ y: key(e.y + .2), d: () => bfxSpin(e, B, cam, false) }); }
    list.push({ y: key(e.y - .4), d: () => bfxGather(e, B, cam) });
  }
  if (BFX.length) list.push({ y: top + .05, d: () => bfxWarn(cam, t) });
}
