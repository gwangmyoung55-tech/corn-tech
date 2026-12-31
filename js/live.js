// 던전 브레이커 — 실시간 결투의 싸움: 상대 꼭두각시 · 서로 때리기 (live_net.js 다음)
// 모든 파일은 같은 전역 공간을 써요. 규칙과 숫자는 duel_core.js · duel.js를 그대로 써요.
/* 각자 자기 캐릭터를 맡아요. 상대는 G.duel.e(결투 적)를 "받은 상태대로 움직이는 꼭두각시"로 써요: 0.1초 뒤를 이어 그려요.
   때리기: 내 화면에서 닿으면 h를 보냄 → 맞는 쪽이 구르기 · 흘려내기를 보고 정함(liveHitIn) → a로 답 → 그때 상대 체력이 줄어요.
   G.duel.live = { host, n 보낸 번호, fn 받은 번호, hitN, buf 받은 자리들, trk 받은 그림들, off 두 시계 차이, pre 맞는 모습 미리 보이기, awkTook 각성기로 맞은 양 } */
const LV = { every: 1000 / 15, lag: 100, ahead: 100, pre: .25, frMax: 8, num: .3 };
const LV_ST = ['idle', 'hurt', 'air', 'down', 'getup', 'dodge', 'move', 'awk'];
const liveOn = () => !!(G && G.duel && G.duel.live && scene === 'game');
/* ───────── 말 모양 (lnClean이 검사해요) ───────── */
const lvFr = v => Array.isArray(v) && v.length <= LV.frMax && v.every(q => Array.isArray(q) && Number.isFinite(q[0]) && typeof q[1] === 'string' && Number.isInteger(q[2])) ? v.map(q => [clamp(q[0], 0, 1000), q[1], q[2], q[3] === -1 ? -1 : 1]) : undefined;
const lvId = v => typeof v === 'string' && v.length < 24 ? v : undefined, lvDir = v => v === 1 || v === -1 ? v : undefined;
Object.assign(LN_K, {
  s: { q: lnNum(0, 1e9), n: lnNum(0, 1e9), t: lnNum(0, 1e12), et: lnNum(0, 1e12), eh: lnNum(0, 1e5), x: lnNum(0, 4000), y: lnNum(-1000, 2000), z: lnNum(0, 900), vx: lnNum(-2000, 2000), vy: lnNum(-2000, 2000), fc: lvDir, st: lnNum(0, LV_ST.length - 1), fr: lvFr, mv: lvId, mt: lnNum(0, 20), hp: lnNum(0, 1), awk: lnNum(0, 100), inv: lnNum(0, 1), pn: lnNum(0, 1e9) },
  h: { i: lnNum(0, 1e9), dmg: lnNum(0, 1e6), dir: lvDir, lift: lnNum(0, 700), kb: lnNum(0, 420), stun: lnNum(0, .6), far: lnNum(0, 1), tk: lnNum(0, 1), awk: lnNum(0, 1) },
  a: { q: lnNum(0, 1e9), i: lnNum(0, 1e9), n: lnNum(0, 1e9), r: lnNum(0, 2), hp: lnNum(0, 1) },
});
/* ───────── 시작 ───────── */
// f: 상대 캐릭터(duelClean을 거친 것), who: { nick }
function liveStart(f, who = LN.foe || {}) { DUEL_NOW = { foe: { id: 'live', nick: who.nick || '친구', f }, onEnd: null, live: true }; newGame(JOB_DG.duel); LN.on = liveGot; }
const liveNew = () => ({ host: LN.host, n: 0, fn: -1, hitN: 0, buf: [], trk: [], fr: [], off: null, at: lnNow(), sendAt: 0, pre: 0, awkTook: 0, numAt: 0, ...liveRoundNew() });
// 손님은 오른쪽에서 시작해요 (두 화면의 무대가 같아야 자리가 맞아요)
function liveSide() { const p = G.p, e = G.duel.e, L = G.duel.live; if (!L.host) { [p.x, e.x] = [e.x, p.x]; p.face = -1; e.face = 1; } L.buf = []; L.trk = []; L.fr = []; L.pre = 0; L.rep = { me: null, foe: null }; L.fn = -1; p.airHit = false; p.jug = 0; lfReset(L); }
const liveHp = () => Math.max(0, G.p.hp) / CFG.player.hp;
/* ───────── 내 상태 보내기 ───────── */
const liveSt = p => LV_ST.indexOf(p.state === 'hurt' ? (p.airHit ? 'air' : 'hurt') : p.state === 'grab' ? 'move' : p.state === 'dead' ? 'down' : LV_ST.includes(p.state) ? p.state : 'idle');
function liveState() {
  const p = G.p, L = G.duel.live, mv = p.state === 'move' && p.move || '';
  return { k: 's', q: lrEp(), et: L.sT || 0, eh: Math.round(lnNow() - L.sAt), n: ++L.n, t: Math.round(lnNow()), x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10, z: Math.round(Math.max(0, p.z)), vx: Math.round(p.vx || 0), vy: Math.round(p.vy || 0), fc: p.face < 0 ? -1 : 1, st: Math.max(0, liveSt(p)), fr: L.fr.map(q => [Math.round(lnNow() - q[0]), q[1], q[2], q[3]]), mv, mt: Math.round((mv ? p.mt : 0) * 1000) / 1000, hp: liveHp(), awk: Math.round(p.awk || 0), pn: L.pullGot, inv: ['down', 'getup'].includes(p.state) || p.inv > .3 ? 1 : 0 };
}
// 한 화면마다 (맞아서 잠깐 멈춘 동안에도): 그림이 바뀌면 적어 두고 1초에 15번 보내요
function liveTick() {
  const D = G.duel, L = D.live, p = G.p, t = lnNow(), f = heroFrame(p, t / 1000), q = L.fr[L.fr.length - 1], dt = Math.min(.1, (t - L.at) / 1000); L.at = t; G.slowT = 0;   // 실시간에서는 시간이 느려지지 않아요
  if (!q || q[1] !== f[0] || q[2] !== f[1] || q[3] !== (f[2] || 1)) { L.fr.push([t, f[0], f[1], f[2] || 1]); if (L.fr.length > LV.frMax) L.fr.shift(); }
  lfOut(dt); lfStep(dt); liveRoundTick(dt); if (!G || !G.duel || G.duel !== D) return;
  // 연속으로 맞는 시간은 진짜 시간으로 재요 (맞을 때마다 잠깐 멈춰서 게임 시간은 더 느려요)
  if (D.ph === 'fight' && p.hp > 0 && duelLock(p, p.state === 'hurt', dt)) { duelFree(p); Object.assign(p, { state: 'down', st: 0, move: null, vz: 380, inv: 1, airHit: false }); }
  if (t - L.sendAt < LV.every - 1) return; L.sendAt = t; lfStatOut(); lnSend(liveState()); L.fr = L.fr.slice(-1);
}
/* ───────── 받기 ───────── */
function liveGot(m) {
  if (!G || !G.duel || !G.duel.live) return; const L = G.duel.live;
  if (m.k === 's') liveSeen(L, m); else if (m.k === 'h') liveHitIn(m); else if (m.k === 'a') liveAns(L, m); else if (m.k === 'x') lfIn(m); else if (m.k === 'e') lfStatIn(m); else liveRoundGot(m);
}
function liveSetHp(L, m) { if (m.q === lrEp() && m.n > L.fn) { L.fn = m.n; const e = G.duel.e; e.hp = m.hp * e.maxHp; } }
function liveSeen(L, m) {
  L.sAt = lnNow(); L.sT = m.t; if (m.et > 0) { const r = Math.max(0, (lnNow() - m.et - m.eh) / 2); L.lat = L.lat ? L.lat + (r - L.lat) * .1 : r; }   // 가는 데 걸리는 시간
  if (m.q !== lrEp()) return;   // 지난 판의 말
  const d = lnNow() - m.t; L.off = L.off === null || Math.abs(d - L.off) > 2000 ? d : Math.min(L.off + .5, d);   // 가장 빨리 온 말을 기준으로 (시계가 어긋나면 천천히 따라가요)
  if (L.buf.length && m.n <= L.buf[L.buf.length - 1].n) return; L.buf.push(m); if (L.buf.length > 30) L.buf.shift();
  for (const q of m.fr) { const t = m.t - q[0]; if (!L.trk.length || t > L.trk[L.trk.length - 1].t) L.trk.push({ t, f: [q[1], q[2], q[3]] }); } if (L.trk.length > 60) L.trk.splice(0, L.trk.length - 60);
  liveSetHp(L, m); G.duel.e.awk = m.awk;
}
/* ───────── 꼭두각시: 받은 자리 사이를 0.1초 뒤에서 이어요 ───────── */
const liveFrOk = f => { const R = CHARS[G.duel.foe.f.cls].rows; return Object.hasOwn(R, f[0]) && !!R[f[0]][f[1]]; };
function liveFoe(e, dt) {
  const D = G.duel, L = D.live, p = G.p; for (const k of ['flash', 'markT', 'lostT']) e[k] = Math.max(0, (e[k] || 0) - dt); L.pre = Math.max(0, L.pre - dt); e.walking = false;
  // 내가 맞고 있는 시간 · 떠 있다가 떨어지기
  if (p.airHit) { if (p.state !== 'hurt') p.airHit = false; else if (p.z <= 0 && p.vz <= 0) { p.airHit = false; Object.assign(p, { state: 'down', st: 0, move: null }); } }
  if (p.state !== 'hurt') p.jug = 0;
  if (lfHold(e, dt) || !L.buf.length) return; const rt = lnNow() - L.off - LV.lag, B = L.buf; let i = B.length - 1; while (i > 0 && B[i].t > rt) i--; const a = B[i], b = B[i + 1]; L.pnA = a.pn; L.pnB = b ? b.pn : a.pn; L.pnK = 0;
  if (b && b.t > a.t && rt > a.t && Math.abs(b.x - a.x) < 160) { const k = L.pnK = Math.min(1, (rt - a.t) / (b.t - a.t)); for (const q of ['x', 'y', 'z']) e[q] = a[q] + (b[q] - a[q]) * k; }
  else { const s = b ? 0 : clamp(rt - a.t, 0, LV.ahead) / 1000; e.x = a.x + a.vx * s; e.y = a.y + a.vy * s; e.z = a.z; }
  lfShift(e);
  const st = LV_ST[Math.round(a.st)]; if (st !== e.state) { e.st = 0; if (st === 'awk') { G.msg = `${D.foe.nick}의 ${duelAwkOf().name} — 뛰거나 백스텝!`; G.msgT = 1.2; G.shake = 6; sfx('roar'); } } else e.st += dt; e.state = st; e.face = a.fc; e.vx = 0; e.vz = 0; e.inv = a.inv && st !== 'dodge' ? .1 : 0; if (st !== 'air') e.jug = 0;
  const M = D.st.moves; e.move = st === 'move' && Object.hasOwn(M, a.mv) ? a.mv : null; e.mt = a.mt + clamp(rt - a.t, 0, 100) / 1000;
  while (L.trk.length > 1 && L.trk[1].t <= rt) L.trk.shift(); if (L.trk.length && liveFrOk(L.trk[0].f)) e.lf = L.trk[0].f;
}
const liveFrame = e => G.duel.live.pre > 0 && !['down', 'getup', 'air'].includes(e.state) ? ['hit', 0] : e.lf || ['idle', 0];
/* ───────── 때리기 ───────── */
// 내 공격이 닿음: 효과는 hitEnemy가 바로 보이고, 체력은 답이 와야 줄어요
function liveHitOut(e, m, dmg, dir) {
  const L = G.duel.live; L.pre = LV.pre;
  lnSend({ k: 'h', i: ++L.hitN, dmg, dir: dir < 0 ? -1 : 1, lift: Math.max(0, m.lift || 0), kb: Math.abs(m.kb || 0), stun: m.stun || 0, far: m.arrow || m.tick ? 1 : 0, tk: m.tick && !m.lift && !(m.stun > .1) ? 1 : 0, awk: G.awk || m === AWK_HIT || m === AWK_FIN ? 1 : 0 }, true);
}
// 맞는 쪽의 마지막 결정. 돌려주는 값: hit · dodge · block
function liveHitIn(h) {
  const D = G.duel, p = G.p, L = D.live, P = CFG.player; let r = 'dodge';
  if (h.tk) D.flT = Math.max(D.flT || 0, G.playT + .001);   // 독 · 화상: 아프기만 하고 안 멈칫해요
  if (D.ph === 'fight' && G.mode === 'play' && p.hp > 0 && !(h.awk && p.z > 20 && !p.airHit)) {   // 각성기는 뛰어서도 피해요
    const out = p.inv > 0 || ['dodge', 'down', 'getup', 'dead', 'victory', 'awk'].includes(p.state) || p.iframe && !(p.move && MOVES[p.move].parry), left = Math.floor(P.hp * DUEL.awkCap) - L.awkTook, was = p.hp;
    L.awkHit = !!h.awk && left > 0; const dmg = L.awkHit ? Math.min(h.dmg, left) : h.dmg;
    CUR_E = h.far ? null : D.e; const ok = hurtPlayer(dmg / (MON.dmg * DIFF.dmg * defMul()), h.dir, false); CUR_E = null; if (L.awkHit) L.awkTook += Math.max(0, was - p.hp); L.awkHit = false;
    r = ok ? 'hit' : out ? 'dodge' : 'block';
    if (ok && p.state === 'hurt') liveKnock(p, h);
  }
  L.hr.set(h.i, r); if (L.hr.size > 60) L.hr.delete(L.hr.keys().next().value);
  lnSend({ k: 'a', q: lrEp(), i: h.i, n: ++L.n, r: ['hit', 'dodge', 'block'].indexOf(r), hp: liveHp() }, true); return r;
}
// 밀리기 · 뜨기: 적이 맞을 때(hitEnemy)와 같은 느낌으로. 오래 띄울수록 덜 떠요
function liveKnock(p, h) {
  p.vx = h.dir * h.kb * (h.lift > 0 || p.airHit ? .5 : 1);
  if (h.lift > 0 || p.airHit) { const k = Math.max(0, 1 - .1 * (p.jug || 0)); p.jug = (p.jug || 0) + 1; if (k > .15) p.vz = Math.max(p.vz, (h.lift > 0 ? h.lift : 260) * k); p.z = Math.max(p.z, 1); p.airHit = true; p.stunT = 9; }
  else p.stunT = Math.max(.12, h.stun);
}
function liveAns(L, m) {
  liveSetHp(L, m); const e = G.duel.e, r = Math.round(m.r); if (r === 0) return; L.pre = 0; if (m.i === L.stI) { e.root = 0; e.vulnK = 0; e.poisN = 0; e.burnT = 0; L.rootWas = L.poisWas = 0; }   // 피했으면 묶기 · 독도 안 걸려요
  if (lnNow() - L.numAt < LV.num * 1000) return; L.numAt = lnNow(); G.nums.push({ wx: e.x, wy: e.y - e.z - 118, v: r === 1 ? '회피' : '막음', t: 0, c: '#9fd3ff', small: true });
}
