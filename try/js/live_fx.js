// 던전 브레이커 — 실시간 결투: 상대의 화살 · 회오리 · 소환수 · 효과를 내 화면에 그리기, 묶기 · 끌기 · 잡기 전하기 (live.js 다음)
// 모든 파일은 같은 전역 공간을 써요.
/* 보내기 lfOut: G의 목록(LF_L)에 새로 생긴 것을 그림에 쓰는 값만 추려 보내요. 두 쪽이 같은 셈(lfMove)으로 움직이고, 어긋난 것만 자리를 다시 알려요.
   받기 lfIn: L.gh(원래 G를 뒤에 둔 가짜 G)의 같은 이름 목록에만 넣어요. 그림일 뿐이라 맞고 안 맞고에는 안 써요.
   그리기: lfAs가 잠깐 상대의 캐릭터 · 갈래 · 기술표로 바꿔 놓고 원래 그리기 함수를 그대로 불러요. 그리다 오류가 나는 것은 버려요. */
const LF_L = ['projs', 'pz', 'tw', 'sum', 'traps', 'smoke', 'efx', 'awkFx', 'stuck', 'sticky', 'zaps'];
const LF = { max: 120, every: 30, off: 20, n: 24, u: 40, d: 60, keep: ['pz', 'tw', 'sum', 'traps', 'smoke', 'sticky'], tail: { tw: .25, sum: .2 }, root: 1.2, slow: 2, pull: 260 };
const LF_SKIP = new Set(['hit', 'm', 'mul', 'vol', 'own', 'e', 'tgt', 'cd', 'every', 'range', 'boom', 'fin', 'tick', 'zone', 'trap', 'hw', 'hd', 'pierce']), LF_BIG = { n: [0, 60], sc: [-6, 6], sx: [-6, 6], r: [0, 900], rx: [0, 900], ry: [0, 900], r0: [0, 900], r1: [0, 900], w: [-1200, 1200], h: [-1200, 1200], len: [0, 1200], pow: [0, 900], grow: [-20, 20], loop: [0, 60] };
/* ───────── 추리기: 보낼 때와 받을 때 똑같이 ───────── */
const lfN = (k, v) => { v = Number.isNaN(v) ? 0 : clamp(v, -1e5, 1e5); const B = LF_BIG[k]; return Math.round((B ? clamp(v, B[0], B[1]) : v) * 100) / 100; };
const lfPrim = (k, v) => typeof v === 'number' ? lfN(k, v) : typeof v === 'boolean' ? v : typeof v === 'string' && v.length <= 40 ? v : undefined;
function lfPack(q, deep) {
  const o = {}; let c = 0; for (const k of Object.keys(q)) {
    if (LF_SKIP.has(k) || k === '__proto__' || k.length > 8 || ++c > 32) continue; const v = q[k]; let r = lfPrim(k, v);
    if (r === undefined && Array.isArray(v) && v.length <= 12) { r = v.map(x => lfPrim('', x)); if (r.includes(undefined)) continue; }
    else if (r === undefined && k === 'o' && !deep && v && typeof v === 'object') r = lfPack(v, true);
    if (r !== undefined && r !== false) o[k] = r;
  } return o;
}
const lfInt = v => Number.isInteger(v) && v >= 0 && v < 1e9;
Object.assign(LN_K, {
  x: {
    n: v => Array.isArray(v) && v.length <= LF.n ? v.filter(q => Array.isArray(q) && lfInt(q[0]) && LF_L[q[0]] && lfInt(q[1]) && q[2] && typeof q[2] === 'object' && !Array.isArray(q[2])).map(q => [q[0], q[1], lfPack(q[2])]) : undefined,
    u: v => Array.isArray(v) && v.length <= LF.u ? v.filter(q => Array.isArray(q) && lfInt(q[0]) && q.length === 9 && q.every(Number.isFinite)).map(q => [q[0], ...q.slice(1).map(x => lfN('', x))]) : undefined,
    d: v => Array.isArray(v) && v.length <= LF.d ? v.filter(lfInt) : undefined,
  },
  e: { q: lnNum(0, 1e9), c: lnNum(0, 1e9), i: lnNum(0, 1e9), rt: lnNum(0, LF.root), sl: lnNum(0, LF.slow), px: lnNum(-LF.pull, LF.pull), py: lnNum(-120, 120), gr: lnNum(0, 1), no: lnNum(0, 1) },
});
/* ───────── 같은 셈으로 움직이기. false면 끝난 것 ───────── */
function lfMove(k, q, dt) {
  if (k === 'projs') { if (q.delay > 0) { q.delay -= dt; return true; } q.x += (q.vx || 0) * dt; q.y += (q.kind === 'fall' ? 0 : q.vy || 0) * dt; q.z += (q.vz || 0) * dt; q.life -= dt; q.rot = (q.rot || 0) + dt * 14; return q.life > 0 && !(q.kind === 'fall' && q.z <= 0); }
  q.t = (q.t || 0) + dt; return k === 'stuck' ? q.t < 1 : k === 'zaps' ? q.t < .16 : k === 'traps' || k === 'sticky' ? q.t < 60 : q.t < (q.dur || 1) + (LF.tail[k] || 0);
}
/* ───────── 보내기: 한 화면마다 (liveTick) ───────── */
function lfOut(dt) {
  const L = G.duel.live, S = L.fxS || (L.fxS = { id: L.fxId || 0, m: new Map(), at: 0 }), t = lnNow(); for (const r of S.m.values()) r.on = lfMove(r.k, r, dt) && r.on;
  const go = t - S.at >= LF.every; if (go) S.at = t; const n = [], u = [], d = [], seen = new Set(); let keep = false;
  LF_L.forEach((k, ki) => { for (const q of G[k] || []) {
    if (q.own && q.own !== 'p' || k === 'zaps' && q.x0 === undefined) continue; const r = S.m.get(q);
    if (!r) { if (n.length >= LF.n) continue; const o = lfPack(q); if (q.m && typeof q.m.icon === 'string') o.icon = q.m.icon; n.push([ki, ++S.id, o]); S.m.set(q, { k, id: S.id, on: true, t: q.t || 0, dur: q.dur, kind: q.kind, delay: q.delay || 0, life: q.life, x: q.x, y: q.y, z: q.z || 0, vx: q.vx, vy: q.vy, vz: q.vz }); seen.add(q); if (LF.keep.includes(k)) keep = true; continue; }
    seen.add(q); if (!go || q.x === undefined || u.length >= LF.u || Math.abs(q.x - r.x) + Math.abs(q.y - r.y) + Math.abs((q.z || 0) - r.z) < LF.off && !(q.done && !r.done)) continue;
    r.x = q.x; r.y = q.y; r.z = q.z || 0; r.vx = q.vx; r.vy = q.vy; r.vz = q.vz; r.done = !!q.done; u.push([r.id, q.x, q.y, r.z, q.vx || 0, q.vy || 0, q.vz || 0, q.face || q.f || 1, q.done ? 1 : 0].map((x, i) => i ? lfN('', x) : x));
  } });
  for (const [q, r] of S.m) if (!seen.has(q)) { if (r.on && d.length < LF.d) d.push(r.id); S.m.delete(q); }
  L.fxId = S.id; if (n.length + u.length + d.length) lnSend({ k: 'x', n, u, d }, keep || d.length > 0);
}
/* ───────── 받기 ───────── */
// 가짜 G: 목록과 주인공만 상대 것이고 나머지는 지금 판을 봐요
function lfG(L) { if (L.gh) return L.gh; const g = L.gh = Object.create(G); for (const k of LF_L) g[k] = []; for (const k of ['enemies', 'zones', 'fx', 'parts', 'items', 'nums']) g[k] = []; g.awk = null; g.link = null; g.p = { state: 'idle', st: 0, move: null, mt: 0, loops: 0, fired: 0, actIdx: -1, vx: 0, vy: 0, hp: 1, x: 0, y: 0, z: 0, face: 1 }; L.ghN = new Map(); L.sk = { X: [], G: null, R: null, T: 0, W: {}, S: new WeakMap() }; return g; }
function lfIn(o) {
  const L = G.duel.live, g = lfG(L), N = L.ghN;
  for (const [ki, id, q] of o.n) {
    const k = LF_L[ki]; if (N.size >= LF.max || N.has(id)) continue; for (const f of ['x', 'y', 'z', 'life']) if (k === 'projs' && !Number.isFinite(q[f])) q[f] = 0;
    if (q.dur !== undefined && !(q.dur > 0)) q.dur = .3; if (k === 'projs') q.own = 'p'; if (k === 'traps') q.m = { icon: q.icon }; if (k === 'sticky') q.e = { z: 0 }; if (k === 'awkFx' && !q.k) q.x = G.camX + W / 2;   // 화면을 가로지르는 줄은 내 화면 가운데에
    q.lfK = k; q.lfId = id; q.ex = q.ey = q.ez = 0; g[k].push(q); N.set(id, q);
  }
  for (const [id, x, y, z, vx, vy, vz, f, done] of o.u) { const q = N.get(id); if (!q) continue; q.ex = q.x - x; q.ey = q.y - y; q.ez = (q.z || 0) - z; if (Math.abs(q.ex) > 260) q.ex = q.ey = q.ez = 0; Object.assign(q, { x: x + q.ex, y: y + q.ey, z: z + q.ez, vx, vy, vz }); if (q.lfK === 'sum') q.face = f < 0 ? -1 : 1; if (done) q.done = true; }
  for (const id of o.d) { const q = N.get(id); if (q) lfDrop(L, q); }
}
function lfDrop(L, q) { const A = L.gh[q.lfK], i = A.indexOf(q); if (i >= 0) A.splice(i, 1); L.ghN.delete(q.lfId); }
function lfStep(dt) {
  const D = G.duel, L = D.live, e = D.e; if (!L.gh) lfG(L); const p = L.gh.p, m = e.move && D.st.moves[e.move];
  for (const q of [...L.ghN.values()]) { if (!lfMove(q.lfK, q, dt)) { lfDrop(L, q); continue; } if (q.ex || q.ey || q.ez) { const k = Math.min(1, dt * 14); for (const [a, b] of [['x', 'ex'], ['y', 'ey'], ['z', 'ez']]) { q[a] -= q[b] * k; q[b] *= 1 - k; if (Math.abs(q[b]) < .3) q[b] = 0; } } }
  // 상대의 몸: 기술 효과(skillfx.js)가 진행을 보고 그려요
  if (m) { if (p.move !== e.move || e.mt < p.mt - .15) { p.mt = 0; p.loops++; sfx(m.shoot || m.rain ? 'draw' : m.stab ? 'stab' : D.foe.f.cls === 'mujin' ? 'swingM' : 'swing'); } p.mt = Math.max(p.mt, e.mt); p.actIdx = (m.acts || []).reduce((a, q, i) => p.mt >= q[0] ? i : a, -1); p.fired = (m.shoot || []).filter(q => p.mt >= (q - 1) / m.fps).length; }
  Object.assign(p, { x: e.x, y: e.y, z: e.z, face: e.face, st: e.st, state: m ? 'move' : e.state, move: m ? e.move : null, lf: liveFrame(e) });
}
/* ───────── 그리기 ───────── */
function lfAs(fn, q) {
  const D = G.duel, L = D.live, g = lfG(L), K = L.sk, was = [G, CH, MOVES, JOB_TRY, SKX, SK_G, SK_ROOM, SK_T, SK_WAS, SK_SEEN], M = ctx.getTransform(), a = ctx.globalAlpha, o = ctx.globalCompositeOperation; ctx.save();
  G = g; CH = CHARS[D.foe.f.cls]; MOVES = D.st.moves; JOB_TRY = D.foe.f.job || '-'; [SKX, SK_G, SK_ROOM, SK_T, SK_WAS, SK_SEEN] = [K.X, K.G, K.R, K.T, K.W, K.S];
  try { fn(); } catch (x) { L.lfBad = (L.lfBad || 0) + 1; L.lfWhy = String(x && x.stack).slice(0, 300); if (q) lfDrop(L, q); else SKX = []; ctx.restore(); ctx.save(); ctx.setTransform(M); ctx.globalAlpha = a; ctx.globalCompositeOperation = o; }
  L.sk = { X: SKX, G: SK_G, R: SK_ROOM, T: SK_T, W: SK_WAS, S: SK_SEEN }; [G, CH, MOVES, JOB_TRY, SKX, SK_G, SK_ROOM, SK_T, SK_WAS, SK_SEEN] = was; ctx.restore();
}
const lfEach = (k, fn) => { for (const q of [...G.duel.live.gh[k]]) lfAs(() => fn(q), q); };
// 바닥에 깔리는 것
function lfUnder(cam, t) {
  if (!G.duel.live.gh) return; lfAs(() => skTick()); lfEach('pz', q => drawVine(q, cam, t)); lfEach('efx', f => { if (f.k === 'ring' && !skHide(f)) drawRing(f, cam); });
  for (const q of G.duel.live.gh.projs) if (!(q.delay > 0) && q.kind !== 'up') ell(q.x - cam, q.y, 12, 3.5, 'rgba(0,0,0,.3)');
}
// 캐릭터와 앞뒤를 따지는 것
function lfList(list, cam, t) {
  const g = G.duel.live.gh; if (!g) return;
  for (const q of g.projs) list.push({ y: q.y + .1, d: () => lfAs(() => drawProj(q, cam, t), q) });
  for (const s of g.stuck) list.push({ y: s.y + .05, d: () => lfAs(() => drawStuck(s, cam), s) });
  const own = []; lfAs(() => skList(own, cam)); for (const o of own) list.push({ y: o.y, d: () => lfAs(o.d) });
}
// 캐릭터 위
function lfOver(cam, t) {
  const L = G.duel.live, p = G.p; if (p.lvRoot > 0 || p.lvRootOff < 1.1) drawRoot({ t: 'duel', x: p.x, y: p.y, z: 0, root: p.lvRoot, rootT: p.lvRootT, rootOff: p.lvRootOff, vulnK: 0 }, cam, t); if (!L.gh) return;
  lfEach('efx', f => { if (f.k !== 'ring' && f.t >= 0 && !skHide(f)) drawSkillFx(f, cam, t); }); lfEach('tw', q => drawTwister(q, cam, t)); lfEach('sum', q => drawSummon(q, cam, t)); lfAs(() => drawSerinFx(cam, t));
  lfEach('smoke', q => { drawSmoke(q, cam, t); if (q.mist) drawMist(q, cam, t); }); lfEach('traps', q => drawTrap(q, cam, t));
}
const lfAwk = cam => { if (G.duel.live.gh) lfEach('awkFx', f => { if (!(f.t < 0)) lfAwkOne(f, cam); }); };
function lfAwkOne(f, cam) { if (f.k) return awkFxDraw(f, cam); const D = f.t / f.dur; awkLine(f, D, cam, duelAwkOf().col); }
/* ───────── 묶기 · 느려짐 · 끌기 · 잡기 ───────── */
// 내 기술이 꼭두각시에 건 것을 모아 상대에게 알려요 (liveTick, 자리 보낼 때)
function lfStatOut(force) {
  const D = G.duel, L = D.live, e = D.e, o = { rt: 0, sl: 0, px: 0, py: 0, gr: 0, no: 0 }; let any = false;
  if (e.root > (L.rootWas || 0) + .02) { o.rt = Math.min(LF.root, e.root); any = true; } if (e.poisN > (L.poisWas || 0)) L.stI = L.hitN; L.rootWas = e.root || 0; L.poisWas = e.poisN || 0;
  if (e.slowT > 0) { o.sl = Math.min(LF.slow, e.slowT); e.slowT = 0; any = true; }
  if (Math.abs(L.pullX) + Math.abs(L.pullY) > 1) { o.px = clamp(Math.round(L.pullX), -LF.pull, LF.pull); o.py = clamp(Math.round(L.pullY), -120, 120); any = true; } L.pullX = L.pullY = 0;
  if (L.grab === 1) { L.grab = 2; o.gr = 1; any = true; } if (L.grabNo) { L.grabNo = false; o.no = 1; any = true; }
  if (any) { if (o.rt || o.sl) L.stI = L.hitN; const id = ++L.pullN; for (const q of L.pulls) if (!q[3]) q[3] = id; lnSend({ k: 'e', q: lrEp(), c: id, i: L.hitN > L.hitSent ? L.hitN : 0, ...o }, true); } L.hitSent = L.hitN;
}
const lfSafe = p => p.hp <= 0 || p.inv > 0 || p.iframe || ['dodge', 'down', 'getup', 'dead', 'victory', 'awk', 'grab'].includes(p.state);
function lfStatIn(m) {
  const D = G.duel, L = D.live, p = G.p; L.pullGot = Math.max(L.pullGot, m.c); if (m.no && p.state === 'grab') { p.state = 'idle'; p.st = 0; p.grabE = null; p.grabShots = null; p.inv = Math.min(p.inv, .1); G.nums.push({ wx: p.x, wy: p.y - 118, v: '풀렸어요', t: 0, c: '#9fd3ff', small: true }); }
  if (m.q !== lrEp() || D.ph !== 'fight' || G.mode !== 'play') return; const ok = m.i > 0 && L.hr && L.hr.has(m.i) ? L.hr.get(m.i) === 'hit' : !lfSafe(p);
  if (m.gr) { if (lfSafe(p) || p.z > 2) L.grabNo = true; else { L.heldT = GRAB[D.foe.f.cls].hold + .12; Object.assign(p, { state: 'hurt', st: 0, stunT: L.heldT, move: null, vx: 0, vy: 0, airHit: false }); sfx('block'); } }
  if (!ok) return;
  if (m.rt > 0) { if (!(p.lvRoot > 0)) p.lvRootT = 0; p.lvRoot = Math.max(p.lvRoot || 0, m.rt); p.lvRootOff = undefined; } if (m.sl > 0) chillP(m.sl);
  if (m.px || m.py) { p.x = clamp(p.x + m.px, 20, RW - 20); p.y = clamp(p.y + m.py, CFG.floorTop, CFG.floorBot); L.heldT = 0; }
}
// 꼭두각시를 옮기기 전(liveFoe 처음): 내 기술이 옮긴 거리 재기 · 던지기 · 붙잡고 있기. true면 이번엔 받은 자리를 안 써요
function lfHold(e, dt) {
  const D = G.duel, L = D.live, p = G.p; if (e.root > 0) { e.root = Math.min(LF.root, e.root) - dt; e.rootT = (e.rootT || 0) + dt; if (e.root <= 0) { e.vulnK = 0; e.rootOff = 0; } } else if (e.rootOff !== undefined) e.rootOff += dt;
  if (D.ph === 'fight') updatePoison(e, dt); p.lvRoot = p.state === 'dodge' ? 0 : Math.max(0, (p.lvRoot || 0) - dt); if (p.lvRoot > 0) { p.lvRootT = (p.lvRootT || 0) + dt; p.lvRootOff = undefined; } else p.lvRootOff = p.lvRootOff === undefined && p.lvRootT > 0 ? 0 : p.lvRootOff + dt;
  if (L.heldT > 0) { L.heldT -= dt; if (p.state === 'hurt' && p.hp > 0) { p.x = clamp(e.x + e.face * 34, 20, RW - 20); p.y = e.y; p.vx = 0; } else L.heldT = 0; }
  if (e.state === 'held' && p.state === 'grab' && p.grabE === e) { if (!L.grab) L.grab = 1; L.ex = e.x; L.ey = e.y; return true; }
  if (L.ex !== undefined) { const dx = e.x - L.ex, dy = e.y - L.ey; if (Math.abs(dx) + Math.abs(dy) > .01 && !(L.grab && e.thrown)) { L.pullX = (L.pullX || 0) + dx; L.pullY = (L.pullY || 0) + dy; L.pulls.push([lnNow() + 1000, dx, dy, 0]); } }
  L.grab = 0; if (e.thrown) { const T = e.thrown; e.thrown = null; hitEnemy(e, { ...T.m, kb: 300, lift: 520 }, Math.sign(e.vx) || 1, T.mul); }
  return false;
}
// 끌어당긴 만큼은 상대가 답할 때까지 먼저 보여 줘요
function lfShift(e) { const L = G.duel.live, t = lnNow(); L.pulls = L.pulls.filter(q => q[0] > t && !(q[3] && q[3] <= L.pnA)); for (const q of L.pulls) { const w = q[3] && q[3] <= L.pnB ? 1 - L.pnK : 1; e.x += q[1] * w; e.y += q[2] * w; } e.x = clamp(e.x, 20, RW - 20); e.y = clamp(e.y, CFG.floorTop, CFG.floorBot); L.ex = e.x; L.ey = e.y; }
function lfReset(L) { const p = G.p; Object.assign(L, { gh: null, ghN: null, fxS: null, ex: undefined, ey: undefined, pullX: 0, pullY: 0, pulls: [], pullN: L.pullN || 0, pullGot: L.pullGot || 0, pnA: 0, pnB: 0, pnK: 0, grab: 0, grabNo: false, heldT: 0, rootWas: 0, poisWas: 0, stI: 0, hitSent: L.hitN || 0, hr: new Map() }); Object.assign(p, { lvRoot: 0, lvRootT: 0, lvRootOff: undefined }); }
