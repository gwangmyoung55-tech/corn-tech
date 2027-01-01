// 던전 브레이커 — 결투장 싸움: 3판 2선승 진행 · 분신 움직임 · 공격 · 그리기
// 모든 파일은 같은 전역 공간을 써요. (awk.js 다음. 규칙은 duel_core.js, 창은 duelui.js)
/* G.duel = { foe 상대 {id, nick, f}, me · st 두 사람 능력치, e 분신, L 지난 판 결과, t 남은 시간, ph 'ready' · 'fight' · 'end', phT, awkMe · awkFoe 각성기를 썼나, awkD 이번 각성기 피해, res 경기 결과 }
   분신은 G.enemies 안의 적(e.t === 'duel')이라서 주인공의 기술이 모두 그대로 통해요. 다른 판에서는 G.duel이 없어요 */
let DUEL_NOW = null;   // 지금 상대 { foe, onEnd } — R로 다시 싸울 때도 써요
const DU_READY = 1.5, DU_END = 1.6;
function duelStart(foe, onEnd) { DUEL_NOW = { foe, onEnd }; newGame(JOB_DG.duel); }
// newGame 끝에서: 체력을 결투용으로 바꾸고 첫 판을 열어요
function duelBegin() {
  if (DUNGEON.special !== 'duel' || !DUEL_NOW) return;
  const mine = duelSnap(slot()), me = duelStats(DUEL_NOW.live ? duelClean(mine) : mine), foe = DUEL_NOW.foe, st = duelStats(foe.f), hk = duelHpK(me, st);
  CFG.player.hp = Math.round(CH.stats.hp * me.hp * hk);
  const e = makeEnemy('duel', 0, 0); e.maxHp = Math.round(CHARS[foe.f.cls].stats.hp * st.hp * hk);
  G.duel = { foe, me, st, e, onEnd: DUEL_NOW.onEnd, L: [], t: DUEL.T, ph: 'ready', phT: 0, awkMe: false, awkFoe: false, awkD: 0, res: '', live: DUEL_NOW.live ? liveNew() : null, inK: me.atk / atkMul() * me.norm * st.def * DUEL.dmgK };
  G.enemies = [e]; G.p.awk = 0; e.awk = 0; duelReset();
}
// 새 판: 둘 다 제자리 · 체력 가득. 각성 게이지는 이어져요
function duelReset() {
  const D = G.duel, p = G.p, e = D.e; for (const k of ['projs', 'zones', 'pz', 'echo', 'tw', 'sum', 'traps', 'smoke', 'sticky', 'zaps', 'stuck']) G[k] = []; G.link = null; G.awk = null; G.awkFx = []; G.combo = 0; G.slowT = 0;
  Object.assign(p, { x: RW / 2 - 230, y: DOOR_Y, z: 0, vx: 0, vy: 0, vz: 0, face: 1, state: 'idle', st: 0, move: null, hp: CFG.player.hp, mp: CFG.player.mp, inv: 0, dodgeCd: 0, airCd: 0, chain: 0, stunT: 0, lockT: 0, freeT: 0, chillT: 0, burnT: 0, jd: 0, running: 0, bufSk: null, bufAtk: 0 }); for (const k in p.cds) p.cds[k] = 0;
  Object.assign(e, { x: RW / 2 + 230, y: DOOR_Y, z: 0, vx: 0, vy: 0, vz: 0, face: -1, state: 'idle', st: 0, move: null, hp: e.maxHp, inv: 0, dead: false, jug: 0, jugMsg: false, bounced: false, relift: false, downHits: 0, root: 0, vulnK: 0, markT: 0, thrown: null, poison: null, lockT: 0, freeT: 0, flash: 0 }); duelFoeReset(e); if (D.live) liveSide();
  Object.assign(D, { t: DUEL.T, ph: 'ready', phT: 0, took: { me: [], foe: [] } }); G.bannerText = `${D.L.length + 1}판`; G.waveBanner = DU_READY; G.camX = clamp(RW / 2 - W / 2, 0, RW - W); sfx('gate');
}
const duelOff = () => !!G.duel && G.duel.ph !== 'fight';   // 싸우는 중이 아님: 아무도 안 다치고 못 움직여요
// 주인공 → 분신 피해 (hitEnemy): 배수 절반 · 각성기는 한 번에 최대 체력의 35%까지
function duelIn(e, m, dmg) {
  const D = G.duel; dmg = Math.max(1, Math.round(dmg * D.inK)); if (!(G.awk || m === AWK_HIT || m === AWK_FIN)) return duelCap('foe', dmg);
  dmg = Math.min(dmg, Math.max(0, Math.floor(e.maxHp * DUEL.awkCap) - D.awkD)); D.awkD += dmg; return dmg;
}
// 1초 동안 깎이는 양은 최대 체력의 DUEL.burst까지: 장비 차이가 커도 한두 방에 안 끝나요 (각성기는 따로 정해요)
function duelCap(who, dmg) {
  const D = G.duel, e = D.e; if (who === 'me' && (D.live ? D.live.awkHit : e.state === 'awk')) return dmg;
  const L = D.took[who] = D.took[who].filter(q => q[0] > G.playT - 1), left = (who === 'me' ? CFG.player.hp : e.maxHp) * DUEL.burst - L.reduce((a, q) => a + q[1], 0);
  dmg = Math.max(1, Math.min(dmg, Math.floor(left))); L.push([G.playT, dmg]); return dmg;
}
function duelRoundEnd(live) {
  const D = G.duel, e = D.e, p = G.p, r = live || duelRound(Math.max(0, p.hp) / CFG.player.hp, Math.max(0, e.hp) / e.maxHp);
  D.L.push(r); D.ph = 'end'; D.phT = 0; G.projs = []; G.zones = []; G.waveBanner = DU_END; G.bannerText = r === 'draw' ? '비겼어요' : r === 'me' ? '이겼어요!' : '졌어요'; G.shake = 8; sfx(r === 'me' ? 'clear' : 'thud');
}
function duelFinish(r) {
  const D = G.duel, p = G.p; D.res = r; G.mode = 'clear'; G.endT = 0; p.move = null; p.vx = 0; if (p.hp > 0) { p.state = r === 'me' ? 'victory' : 'idle'; p.st = 0; }
  if (r === 'me') { sfx('clear'); voice('win'); } if (D.onEnd) D.onEnd(r);
}
// 한 프레임 끝에서: 쓰러짐 · 시간 · 판 바꾸기
function duelStep(dt) {
  const D = G.duel; if (G.mode !== 'play' || D.live) return; D.phT += dt;   // 실시간은 liveRoundTick이 맡아요
  if (D.ph === 'ready') { if (D.phT >= DU_READY) { D.ph = 'fight'; D.phT = 0; } return; }
  if (D.ph === 'end') { if (D.phT < DU_END) return; const r = duelMatch(D.L); if (r) duelFinish(r); else duelReset(); return; }
  D.t = Math.max(0, D.t - dt); if (G.p.hp <= 0 || D.e.hp <= 0 || D.t <= 0) duelRoundEnd();
}
/* ───────── 분신: 능력 · 상태 ─────────
   e.state는 몬스터와 같은 이름(hurt · air · down · getup · held)을 써서 hitEnemy가 그대로 통하고, 스스로 움직일 때는 idle · move · dodge · awk */
const DF = { think: .18, sk: .6, next: .85, seeDodge: .3, react: .2, awkHp: .6, awkWarn: .9, awkDmg: .3, near: 260, far: 380, shot: 560, melee: 1.8, shotK: 1.3, volley: 55, bolt: .6, flee: .6, fleeCd: 2, flinch: 1.2 };   // melee · shotK: 가까이 · 멀리서 싸우는 분신의 피해 배수 (균형 시험으로 맞췄어요)
function duelFoeReset(e) { const f = G.duel.foe.f, g = G.duel.st.gs; Object.assign(e, { mpMax: CHARS[f.cls].stats.mp + g.mp, cds: { A: 0, S: 0, D: 0, F: 0 }, dodgeCd: 0, thinkT: .3, plan: null, dodgeIn: -1, sawMove: null, awk: e.awk || 0, mt: 0, hits: new Set(), fired: 0, hitAny: false, poisN: 0, lostT: 0, ammo: XB_AMMO, reloadT: 0, fleeT: 0, fleeCd: 0 }); e.mp = e.mpMax; }
const duelRange = () => G.duel.foe.f.cls === 'serin';   // 멀리서 쏘는 상대
// 피해 하나: 분신의 공격력 · 스킬 레벨 · 치명타. 돌려주는 값은 hurtPlayer가 다시 곱할 것(몬스터 세기 · 방어)을 미리 나눈 값
const duelRaw = x => x * G.duel.st.atk * G.duel.me.def * DUEL.dmgK / (MON.dmg * DIFF.dmg * defMul());
function duelDmg(m, base = m.dmg) {
  const S = G.duel.st, id = G.duel.e.move, lv = m.skill ? G.duel.foe.f.skl[id] || 1 : 1;
  return duelRaw(base * S.norm * (duelRange() ? DF.shotK : DF.melee) * (m.dk || 1) * (m.skill ? (1 + .15 * (lv - 1)) * (1 + S.gs.skill / 100) : 1 + S.gs.basic / 100) * (Math.random() * 100 < S.crit ? 1 + S.critD / 100 : 1) * (.9 + Math.random() * .2));
}
function duelHurt(dmg, dir, down) { if (!hurtPlayer(dmg, dir, down)) return false; const e = G.duel.e; e.hitAny = true; e.awk = Math.min(100, e.awk + 5); return true; }
// 화살 멈칫은 DF.flinch초에 한 번 (쏟아지는 화살에 밀려 못 다가가는 일이 없게). true면 피해만 받아요
function duelFlinch() { const D = G.duel; if (G.playT < (D.flT || 0)) return true; D.flT = G.playT + DF.flinch; return false; }
/* ───────── 생각: 지금 할 일 하나 (상태를 안 바꿔요) ───────── */
// 이 기술이 지금 닿나
function duelReach(m, adx, ady) {
  if (m.shoot || m.rain) return adx < (m.wave || m.gshock ? 380 : 470) && ady < CFG.depthTol * .8;
  if (m.tp) return adx < m.tp && ady < 100;
  return adx < Math.max(m.range[1], 40) + Math.max(0, m.go ? m.go[2] : 0) * .7 && ady < CFG.depthTol * .8;
}
function duelThink(e, p, rnd = Math.random) {
  const D = G.duel, S = D.st, dx = p.x - e.x, dy = p.y - e.y, adx = Math.abs(dx), ady = Math.abs(dy), to = Math.sign(dx) || e.face, r = { go: [0, 0], run: false, act: '' };
  if (!D.awkFoe && e.awk >= 100 && e.hp < e.maxHp * DF.awkHp) { r.act = 'awk'; return r; }
  const down = ['down', 'getup'].includes(p.state) || p.inv > .3;   // 못 때리는 동안은 기다려요
  if (!down) {
    const can = SKEYS.filter(k => { const m = S.moves[S.sk[k]]; return m && (m.dmg > 0 || m.boom) && !(e.cds[k] > 0) && e.mp >= m.mp && duelReach(m, adx, ady); });
    if (can.length && rnd() < DF.sk) { r.act = can[Math.min(can.length - 1, Math.floor(rnd() * can.length))]; return r; }
  }
  if (duelRange()) {
    if (adx < 150 && !(e.fleeCd > 0)) { const wall = to > 0 ? e.x < 90 : e.x > RW - 90; if (!wall) { r.go = [-to, 0]; r.run = true; return r; } }
    if (!down && !(e.reloadT > 0) && adx < DF.shot && ady < CFG.depthTol * .8) { r.act = 'atk1'; return r; }
    r.go = [adx > DF.far ? to : adx < DF.near && (to > 0 ? e.x > 90 : e.x < RW - 90) ? -to : 0, ady > 12 ? Math.sign(dy) : 0]; return r;
  }
  if (!down && adx < 74 && ady < CFG.depthTol * .8) { r.act = 'atk1'; return r; }
  r.go = [down ? (adx < 110 ? -to : 0) : adx > 58 ? to : 0, ady > 12 ? Math.sign(dy) : 0]; r.run = adx > 200; return r;
}
/* ───────── 움직임 ───────── */
function duelMove(e, id) {
  const S = G.duel.st, m = S.moves[id], k = SKEYS.find(q => S.sk[q] === id); if (!m) return;
  if (k) { const lv = G.duel.foe.f.skl[id] || 1; e.mp -= m.mp; e.cds[k] = m.cd * (1 - .06 * (lv - 1)) * (1 - S.gs.cdr / 100); }
  if (id === 'atk1' || k) e.face = Math.sign(G.p.x - e.x) || e.face;
  Object.assign(e, { state: 'move', st: 0, move: id, mt: 0, hits: new Set(), fired: 0, tpOk: false, hitAny: false, vx: 0 }); if (m.hop) { e.vz = m.hop; e.z = Math.max(e.z, .1); }
  sfx(m.shoot || m.rain ? 'draw' : m.stab ? 'stab' : G.duel.foe.f.cls === 'mujin' ? 'swingM' : 'swing');
}
function duelDodge(e) { Object.assign(e, { state: 'dodge', st: 0, move: null, vx: -e.face * 560, inv: .32, dodgeCd: BASE_P.dodgeCd * 2 }); sfx('dodge'); }
function duelAwk(e) { const D = G.duel, a = duelAwkOf(); D.awkFoe = true; Object.assign(e, { state: 'awk', st: 0, move: null, vx: 0, inv: DF.awkWarn + .5, awk: 0, awkHit: false }); G.msg = `${D.foe.nick}의 ${a.name} — 뛰거나 백스텝!`; G.msgT = DF.awkWarn; G.shake = 6; sfx('roar'); }
const duelAwkOf = () => { const f = G.duel.foe.f, b = jobOf(f.cls, f.job); return b && b.awk ? { ...AWK[f.cls], ...b.awk } : AWK[f.cls]; };
function duelStepMove(e, dt) {
  const m = G.duel.st.moves[e.move], p = G.p, t0 = e.mt; e.mt += dt;
  e.vx = m.goT && e.mt >= m.goT[0] && e.mt <= m.goT[1] ? e.face * m.goV : e.vx * Math.exp(-14 * dt);
  if (m.invT && e.mt >= m.invT[0] && e.mt <= m.invT[1]) e.inv = Math.max(e.inv, .03);
  if (m.tp && !e.tpOk && e.mt >= m.tpT) { e.tpOk = true; const s = Math.sign(p.x - e.x) || e.face; if (Math.abs(p.x - e.x) <= m.tp && Math.abs(p.y - e.y) < 120) { pxSpawn('poof', 0, e.x, e.y, SC * .9); e.x = clamp(p.x + s * 58, 30, RW - 30); e.y = p.y; e.face = -s; sfx('flash'); } }
  m.acts.forEach((a, i) => {   // 타격 구간마다 한 번
    const last = i === m.acts.length - 1; if (t0 < a[0] && e.mt >= a[0]) { if (i) sfx('swing'); if (last) { if (m.boom) duelBoom(e, m); if (m.finWave) duelShot(e, m, m.finWave.dmg || m.dmg * .5, 'wave', m.finWave.speed); } }
    if (e.mt < a[0] || e.mt > a[1] || e.hits.has(i)) return; const dx = (p.x - e.x) * e.face, zr = m.zr || [-40, 130], dz = p.z - e.z;
    if (dx < m.range[0] || dx > m.range[1] || Math.abs(p.y - e.y) > (m.depthTol || CFG.depthTol) || dz < zr[0] || dz > zr[1]) return;
    e.hits.add(i); const h = last && m.final ? { ...m, ...m.final } : m; duelHurt(duelDmg(m, h.dmg), Math.sign(p.x - e.x) || e.face, last && !!(h.lift > 0 || h.heavy));
  });
  const L = m.shoot || m.rain; while (L && e.state === 'move' && e.fired < L.length && e.mt >= (L[e.fired] - 1) / m.fps) { e.fired++;
    if (m.bolt && --e.ammo <= 0) { e.ammo = XB_AMMO; e.reloadT = XB_RELOAD; G.nums.push({ wx: e.x, wy: e.y - 120, v: '장전!', t: 0, c: '#e0c070', small: true }); }
    if (m.rain) { for (const o of [0, -80, 80]) castZone(p.x + p.vx * .3 + o, p.y, 58, .7 + Math.abs(o) / 400, duelDmg(m, m.dmg * 1.6), 'magic'); sfx('shoot'); }
    else if (m.wave || m.gshock) duelShot(e, m, m.dmg, 'wave', (m.wave || m.gshock).speed);
    else {   // 여러 발 기술: 한 번에 3발까지, 다 맞아도 DF.volley만큼 (원래 화살은 여러 적에게 나뉘어요)
      const n = Math.min(3, m.spread || 1), all = m.dmg * (m.spread || 1) * L.length; for (let i = 0; i < n; i++) duelShot(e, m, (L.length * (m.spread || 1) > 1 ? Math.min(all, DF.volley) / (n * L.length) : m.dmg), 'arrow', (m.arrow || {}).speed, i * .06);
    } }
  if (m.next && e.mt >= m.cancel && e.link === undefined) e.link = Math.random() < (m.bolt ? DF.bolt : DF.next) && Math.abs(p.x - e.x) < (duelRange() ? DF.shot : 130);
  if (e.reloadT > 0 && m.bolt) e.link = false;   // 석궁: 장전하는 동안은 못 쏴요
  if (m.next && e.link && e.mt >= m.cancel) { e.link = undefined; duelMove(e, m.next); return; }
  if (e.mt >= m.dur && e.z <= 0) { e.link = undefined; e.state = 'idle'; e.move = null; e.st = 0; e.thinkT = .08 + Math.random() * .12; }
}
function duelShot(e, m, dmg, kind, speed = 900, delay = 0) { G.projs.push({ own: 'e', duel: true, kind, x: e.x + e.face * 34, y: e.y, z: kind === 'wave' ? 0 : 34, vx: e.face * Math.min(760, speed), life: kind === 'wave' ? .7 : .8, dmg: duelDmg(m, dmg), rot: 0, delay }); if (!delay) sfx(kind === 'wave' ? 'wave' : 'shoot'); }
function duelBoom(e, m) { const o = m.boom, p = G.p, x = e.x + e.face * 40, nx = (p.x - x) / o.rx, ny = (p.y - e.y) / o.ry; G.efx.push({ k: 'ring', wx: x, wy: e.y, rx: o.rx, ry: o.ry, col: o.col || '#ff8a5a', t: 0, dur: .38 }); sfx('heavy'); dust(x, e.y, 10); if (nx * nx + ny * ny <= 1 && p.z < 150) duelHurt(duelDmg(m, o.dmg), Math.sign(p.x - x) || 1, true); }
// 연속으로 맞은 시간: 0.3초 넘게 풀려 있으면 0으로. DUEL.lockT가 되면 넘어지면서 무적
function duelLock(o, held, dt) { if (held) { o.freeT = 0; o.lockT += dt; return o.lockT >= DUEL.lockT; } o.freeT += dt; if (o.freeT > .3) o.lockT = 0; return false; }
const duelFree = o => { o.lockT = 0; G.nums.push({ wx: o.x, wy: o.y - 118, v: '빠져나옴!', t: 0, c: '#9fe8ff', small: true }); };
function duelFoe(e, dt) {
  if (G.duel.live) { liveFoe(e, dt); return; }   // 실시간: 받은 상태대로 (live.js)
  const D = G.duel, p = G.p, S = D.st, fight = D.ph === 'fight'; e.st += dt; e.walking = false;
  for (const k of ['flash', 'inv', 'markT', 'lostT', 'dodgeCd', 'reloadT', 'fleeCd']) e[k] = Math.max(0, (e[k] || 0) - dt); for (const k in e.cds) e.cds[k] = Math.max(0, e.cds[k] - dt);
  if (e.root > 0) { e.root -= dt; e.rootT = (e.rootT || 0) + dt; if (e.root <= 0) { e.vulnK = 0; e.rootOff = 0; } } else if (e.rootOff !== undefined) e.rootOff += dt;
  if (fight) { e.mp = Math.min(e.mpMax, e.mp + BASE_P.mpRegen * (1 + S.gs.mpr / 100) * dt); updatePoison(e, dt); }
  if (fight && p.hp > 0 && duelLock(p, p.state === 'hurt', dt)) { duelFree(p); Object.assign(p, { state: 'down', st: 0, move: null, vz: 380, inv: 1 }); }
  if (fight && e.hp > 0 && duelLock(e, ['hurt', 'air', 'held', 'down'].includes(e.state) && !(e.inv > 0), dt)) { duelFree(e); Object.assign(e, { state: 'air', st: 0, z: Math.max(1, e.z), vz: Math.min(e.vz, 200), bounced: true, inv: 2, jug: 0 }); }
  switch (e.state) {
    case 'hurt': e.vx *= Math.exp(-9 * dt); if (e.st >= e.stunT) duelIdle(e); break;
    case 'down': e.vx *= Math.exp(-8 * dt); if (e.st >= .85 && e.hp > 0) { e.state = 'getup'; e.st = 0; e.inv = Math.max(e.inv, .6); } break;
    case 'getup': e.vx = 0; if (e.st >= .35) { duelIdle(e); e.downHits = 0; } break;
    case 'held': e.vx = 0; if (p.state !== 'grab' || p.grabE !== e) { e.state = 'hurt'; e.st = 0; e.stunT = .3; e.z = Math.max(e.z, .1); } break;
    case 'air': break;
    case 'dodge': e.vx *= Math.exp(-5 * dt); if (e.st >= .34) duelIdle(e); break;
    case 'move': if (fight) duelStepMove(e, dt); else duelIdle(e); break;
    case 'awk': e.vx = 0; if (!e.awkHit && e.st >= DF.awkWarn) { e.awkHit = true; G.shake = 16; G.hitstop = .12; sfx('awkboom'); if (p.z <= 20) hurtPlayer(DF.awkDmg * CFG.player.hp / (MON.dmg * DIFF.dmg * defMul()), Math.sign(p.x - e.x) || 1, true); } if (e.st >= DF.awkWarn + .5) duelIdle(e); break;
    default: duelRoam(e, dt, fight);
  }
  if (e.state !== 'held') physicsE(e, dt);
}
function duelIdle(e) { e.state = 'idle'; e.st = 0; e.move = null; e.vx = 0; e.relift = false; e.jug = 0; }
function duelRoam(e, dt, fight) {
  const p = G.p, D = G.duel; e.vx = 0; if (!fight || D.foeOff || e.hp <= 0) return;
  if (e.lostT > 0) { e.plan = null; return; }   // 연막: 놓치고 멈춰요
  // 주인공이 기술을 시작하면 가끔 백스텝
  if (p.state !== 'move') e.sawMove = null; else if (e.sawMove !== p.move) { e.sawMove = p.move; if (Math.abs(p.x - e.x) < 170 && e.dodgeCd <= 0 && Math.random() < DF.seeDodge) e.dodgeIn = DF.react; }
  if (e.dodgeIn >= 0 && (e.dodgeIn -= dt) < 0) { e.face = Math.sign(p.x - e.x) || e.face; duelDodge(e); return; }
  if ((e.thinkT -= dt) <= 0 || !e.plan) { e.thinkT = DF.think; e.plan = duelThink(e, p); }
  const a = e.plan, sp = BASE_P.speed * (1 + D.st.gs.spd / 100); e.face = a.run && a.go[0] ? a.go[0] : Math.sign(p.x - e.x) || e.face;
  if (a.act) { e.plan = null; if (a.act === 'awk') duelAwk(e); else duelMove(e, D.st.sk[a.act] || a.act); return; }
  if (duelRange() && a.run && a.go[0] === -Math.sign(p.x - e.x) && (e.fleeT += dt) > DF.flee) { e.fleeT = 0; e.fleeCd = DF.fleeCd; e.plan = null; }   // 달아나는 건 잠깐만: 따라잡을 틈이 생겨요
  if (e.root > 0) return; e.run = a.run; e.vx = a.go[0] * sp * (a.run ? BASE_P.runMul : 1); e.y += a.go[1] * BASE_P.depthSpeed * dt; e.walking = !!(a.go[0] || a.go[1]);
}
/* ───────── 그리기 ───────── */
function duelFrame(e, t) {
  if (G.duel.live) return liveFrame(e);
  const c = CHARS[G.duel.foe.f.cls], R = c.rows, loop = (r, f) => [r, Math.floor(t * f) % R[r].length], seq = (r, k) => [r, clamp(Math.floor(k * R[r].length), 0, R[r].length - 1)];
  switch (e.state) {
    case 'move': { const m = G.duel.st.moves[e.move]; return m.frames[clamp(Math.floor(e.mt * m.fps), 0, m.frames.length - 1)]; }
    case 'dodge': return seq('backstep', e.st / .34);
    case 'hurt': return seq('hit', e.st / Math.max(.1, e.stunT)); case 'held': return ['hit', 0];
    case 'air': return ['down', clamp(Math.floor(e.st / .12), 0, R.down.length - 3)]; case 'down': return ['down', R.down.length - 1];
    case 'getup': return seq('getup', e.st / .35);
    case 'awk': return R.awk ? ['awk', e.st < DF.awkWarn ? 0 : R.awk.length - 1] : ['idle', 0];
  }
  if (G.duel.res === 'foe' && R.victory) return ['victory', R.victory.length - 1];
  return e.walking ? loop(e.run ? 'run' : 'walk', e.run ? 14 : 12) : loop('idle', 8);
}
function drawDuelFoe(e, cam, t) {
  const f = G.duel.foe.f, x = e.x - cam + (e.jit > 0 ? (Math.random() - .5) * 3 : 0), y = e.y - e.z; if (!imgReady(f.cls)) return;
  ctx.save(); ctx.globalAlpha = .8; ctx.strokeStyle = '#ff5a4a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(x, e.y + 2, 27, 8, 0, 0, 7); ctx.stroke(); ctx.restore();   // 발밑 붉은 고리: 상대 표시
  if (e.state === 'awk') { const c = duelAwkOf().col, k = Math.min(1, e.st / DF.awkWarn); ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y - 40, 4, x, y - 40, 50 + 60 * k); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = .7; ctx.fillStyle = g; ctx.fillRect(x - 110, y - 150, 220, 220); ctx.restore(); }
  const alpha = e.state === 'dodge' || e.inv > 0 && Math.floor(t * 20) % 2 ? .6 : 1, fr = jobRowFor(f.cls, f.job, duelFrame(e, t));
  drawHeroSprite(f.cls, fr, x, y, e.face * (fr[2] || 1), alpha, e.flash > 0, null, 0, 1, dyeOf(f));
  // 상대 화살: 어두운 벽에서도 보이게 붉은 꼬리
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; for (const q of G.projs) if (q.duel && q.kind === 'arrow' && !(q.delay > 0)) for (const [w, c] of [[7, 'rgba(255,80,50,.35)'], [2.5, 'rgba(255,210,170,.9)']]) { const qx = q.x - cam, qy = q.y - q.z, f = Math.sign(q.vx); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(qx - f * 46, qy); ctx.lineTo(qx, qy); ctx.stroke(); } ctx.restore();
  if (e.state === 'move' && e.move) duelSwing(e, x, y);
}
// 베기 궤적: 상대 색(붉은빛)의 초승달
function duelSwing(e, x, y) {
  const m = G.duel.st.moves[e.move]; for (const a of m.acts) { if (e.mt < a[0] || e.mt > a[1] + .1) continue; const q = clamp((e.mt - a[0]) / (a[1] - a[0] + .1), 0, 1), r = Math.max(50, Math.min(120, m.range[1])) * .8;
    ctx.save(); ctx.translate(x, y - 42); ctx.scale(e.face, 1); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - q; ctx.lineCap = 'round';
    for (const [w, c] of [[14, 'rgba(255,90,60,.5)'], [5, '#ffe2c8']]) { ctx.lineWidth = w * (1 - q * .6); ctx.strokeStyle = c; ctx.beginPath(); ctx.ellipse(4, 0, r, r * .55, 0, -1.2 + q * .5, -.6 + q * 1.7); ctx.stroke(); } ctx.restore(); }
}
// 위 가운데: 두 사람 체력 · 이긴 판 · 남은 시간
function drawDuelHud() {
  const D = G.duel, bw = 250, y = 44, wins = k => D.L.filter(r => r === k).length, one = (x, k, name, f, col) => {
    const L = x < W / 2; rr(x - 3, y - 3, bw + 6, 20, 5, '#050c0a'); rr(x, y, bw, 14, 3, '#2a2220'); if (k > 0) rr(L ? x + bw * (1 - k) : x, y, bw * k, 14, 3, col);
    ctx.textAlign = L ? 'right' : 'left'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.font = `bold 15px ${FONT}`; const tx = L ? x + bw - 42 : x + 42; ctx.strokeText(name, tx, y + 33); ctx.fillStyle = '#fff'; ctx.fillText(name, tx, y + 33);   // 이름은 막대 아래: 위에는 화면 버튼이 있어요
    for (let i = 0; i < DUEL.need; i++) { const cx = L ? x + bw - 8 - i * 18 : x + 8 + i * 18; ctx.beginPath(); ctx.arc(cx, y + 27, 6, 0, 7); ctx.fillStyle = i < wins(f) ? '#ffd84a' : 'rgba(0,0,0,.55)'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#ffd84a'; ctx.stroke(); }
  };
  ctx.save(); one(W / 2 - 40 - bw, clamp(G.p.hp / CFG.player.hp, 0, 1), heroName(), 'me', '#4fb04f'); one(W / 2 + 40, clamp(D.e.hp / D.e.maxHp, 0, 1), `${D.foe.nick} Lv${D.foe.f.lv}`, 'foe', '#e04848');
  ctx.textAlign = 'center'; bigText(String(Math.ceil(D.t)), W / 2, y + 17, 28, D.t <= 10 ? '#ff8a6a' : '#fff1dc'); ctx.restore(); if (D.live) drawLiveHud();
}
function drawDuelEnd(t) {
  const D = G.duel, a = clamp(G.endT / .6, 0, 1), r = D.res, n = k => D.L.filter(x => x === k).length; ctx.save(); ctx.globalAlpha = a; panel(.62); ctx.textAlign = 'center';
  bigText(r === 'me' ? '승리!' : r === 'foe' ? '패배' : r === 'void' ? '무효' : '무승부', W / 2, 190, 66, r === 'me' ? '#ffd84a' : r === 'foe' ? '#ff8a7a' : '#cfe0d8');
  ctx.font = `bold 22px ${FONT}`; ctx.fillStyle = '#e8efe9'; ctx.fillText(`${heroName()}  ${n('me')} : ${n('foe')}  ${D.foe.nick}`, W / 2, 250);
  ctx.font = `bold 17px ${FONT}`; ctx.fillStyle = '#9fffe0'; ctx.fillText(D.note || '져도 잃는 것은 없어요', W / 2, 290);
  if (G.endT > 1) { ctx.globalAlpha = .6 + .4 * Math.sin(t * 4); bigText(!D.live ? 'Enter 결투장으로   ·   R 다시 싸우기' : D.live.left || LN.ph !== 'on' ? 'Enter 나가기' : D.live.again ? '상대를 기다리는 중   ·   Enter 나가기' : 'R 한 판 더   ·   Enter 나가기', W / 2, 440, 22, '#ffb05a'); } ctx.restore();
}
