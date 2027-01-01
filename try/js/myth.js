// 던전 브레이커 — 2장-2a 장비 힘: 신화 힘 18 · 세트(서리 · 업화) · 새 전설 효과(메아리 ~ 과부하)가 전투에 붙는 자리
// 규칙 표(MYTH · SETS · UNIQ)는 gear.js. game.js는 여기 훅을 한 줄씩 불러요 (game.js 다음에 읽혀요).
// 효과가 만든 타격에는 m.myth를 붙여서 다른 효과를 또 부르지 않게 해요 (끝없이 이어지지 않게).
const MY_U = 20;   // 설명의 '공격력 100%' = 피해 20 × atkMul() (평타 한 번 반쯤)
const MY = {
  wave: 3, waveK: .6, pullCd: 8, pullR: 300, ripK: 2.5, bladeMax: 3, bladeT: 10, bladeK: .4, quakeK: .8, quakeCd: .5, undyHp: .3, undyHeal: .2, undyInv: 2,
  afterT: .6, afterK: 1, iaiT: 4, iaiK: 2.5, danceK: .05, danceMax: .2, danceHold: 1, shadowCd: 20, shadowT: 8, shadowMimic: .5, smokeCd: 10,
  splitK: .4, sniperK: .5, trapCd: 5, trapK: 1.2, hawkEvery: 3, hawkK: 1, galeDmg: .2, galeSpd: .15,
  frostK: .5, slowT: 1, blazeT: 3, blazeK: .15, echoP: .12, echoK: .5, quakeU: .3, fleet: .6, thrillT: 3, thrillK: .12, aegis: .15, surgeMp: .7, surgeK: .2
};
const SLOW_K = .55;   // 느려진 적의 빠르기 (eSpd)
const BURN_TICK = { dmg: 3, kb: 0, lift: 0, stun: 0, stop: 0, shake: 0, skill: true, tick: true, pierceGuard: true, myth: true };
const myOwn = m => !m.tick && !m.clone && !m.myth;   // 내가 직접 친 타격 (틱 · 분신 · 효과 타격 빼고)
const myNum = (v, c, o = {}) => { const p = G.p; G.nums.push({ wx: p.x, wy: p.y - (o.h || 120), v, t: 0, c, small: !o.big, big: !!o.big }); };
const myMoving = p => G.playT - (p.walkAt ?? -9) < .35;

/* ───────── 동작 시작 · 빠르기 ───────── */
function mythStart(p, m) {
  p.frostDone = false; p.stormDone = false;
  // 과부하: 스킬을 쓰기 전 MP가 70% 이상이면 (trySkill이 MP를 먼저 빼서 되돌려 봐요)
  if (m.skill && hasU('surge') && p.mp + (m.mp || 0) >= CFG.player.mp * MY.surgeMp) p.dmgMul *= 1 + MY.surgeK;
}
// 동작 빠르기 배수 (updateMove의 mt): 피의 춤 · 피의 흥분 · 바람 걸음(평타)
function mythSpd(p, m) {
  let k = 1;
  if (hasM('m_dance')) k *= 1 + Math.min(MY.danceMax, MY.danceK * (p.chain || 0));
  if (p.thrillT > 0) k *= 1 + MY.thrillK;
  if (hasM('m_gale') && !m.skill && myMoving(p)) k *= 1 + MY.galeSpd;
  return k;
}
const mythMoveK = p => p.thrillT > 0 ? 1 + MY.thrillK : 1;   // 걷기 빠르기 (피의 흥분)
// 피의 춤: 스킬이 끝나도 1초 동안 연계를 이어요
function mythChainEnd(p, m) { if (hasM('m_dance') && m.skill && p.chain > 0) { p.chainHold = MY.danceHold; p.chainKeep = p.chain; } }
function mythChainNext(p, from) { const n = from && from.skill ? p.chain + 1 : p.chainHold > 0 ? (p.chainKeep || 0) + 1 : 0; p.chainHold = 0; return n; }

/* ───────── 타격 칸 · 기술 끝 · 착지 ───────── */
// 타격 칸 i가 처음 켜질 때
function mythAct(p, m, i) {
  if (i !== 0) return;
  if (hasM('m_wave') && !m.skill && !m.air && p.move !== 'stomp') {   // 검성의 손목: 평타 3번째마다 검풍
    p.waveN = (p.waveN || 0) + 1;
    if (p.waveN % MY.wave === 0) shootWave(p, { dmg: MY_U * MY.waveK, kb: 60, stun: .3, stop: .02, shake: 1, myth: true }, { speed: 760, life: .45, scale: .75 }, 'swave');
  }
  if (hasM('m_quake') && p.move === 'stomp') mythQuake(p);
}
// 대지의 분노: 충격파 (0.5초에 한 번)
function mythQuake(p) {
  if (G.playT - (p.quakeAt ?? -9) < MY.quakeCd) return; p.quakeAt = G.playT;
  aoe(p.x, p.y, { dmg: MY_U * MY.quakeK, rx: 160, ry: 56, lift: 280, kb: 160, col: '#e0b070' }, atkMul(), { myth: true });
}
function mythLand(p) { if (hasM('m_quake') && p.state === 'move' && MOVES[p.move] && MOVES[p.move].air) mythQuake(p); }
// 기술 끝 (endParts): 폭풍의 눈
function mythEnd(p, m) {
  if (hasM('m_pull') && m.skill && G.playT - (p.pullAt ?? -99) >= MY.pullCd) {
    p.pullAt = G.playT; pullIn(p, MY.pullR);
    G.efx.push({ k: 'ring', wx: p.x + p.face * 48, wy: p.y, rx: MY.pullR * .6, ry: 60, col: '#bfe9ff', t: 0, dur: .38 }); myNum('폭풍의 눈', '#bfe9ff');
  }
}

/* ───────── 피해 배수 · 맞힌 뒤 ───────── */
// hitEnemy의 치명타 뒤: 고친 피해를 돌려줘요
function mythHit(e, m, dmg) {
  const p = G.p;
  if (hasM('m_iaido') && myOwn(m)) {   // 일섬의 극의: 4초 동안 안 때렸으면 이번 한 번 ×2.5
    if (G.playT - (p.iaiT ?? -99) >= MY.iaiT) { dmg *= MY.iaiK; G.nums.push({ wx: e.x, wy: e.y - e.z - 140 * ETYPES[e.t].r, v: '일섬!', t: 0, c: '#d9b8ff', small: true }); }
    p.iaiT = G.playT; p.iaiReady = false;
  }
  if (hasM('m_sniper') && !m.tick) dmg *= 1 + MY.sniperK * clamp((Math.abs(e.x - p.x) - 150) / 450, 0, 1);   // 저격수의 눈: 600px쯤에서 +50%
  if (hasU('quake') && (e.state === 'down' || e.state === 'getup')) dmg *= 1 + MY.quakeU;               // 땅울림
  if (setN('blaze') >= 4 && e.burnT > 0) dmg *= 1 + MY.blazeK;                                           // 업화 4세트
  return dmg;
}
// hitEnemy 끝 (쓰러졌는지 보기 전)
function mythAfterHit(e, m, dir, mul, crit) {
  const p = G.p, own = myOwn(m), basic = own && !m.skill;
  // 떠도는 검: 스킬이 맞히면 한 자루 (최대 3), 평타가 맞으면 검들이 같이 찔러요
  if (hasM('m_blades')) {
    G.sum = G.sum || [];
    const bl = G.sum.filter(q => q.myB && q.t < q.dur);
    if (own && m.skill && G.playT - (p.bladeAt ?? -9) > .25) {
      p.bladeAt = G.playT;
      if (bl.length < MY.bladeMax) G.sum.push({ kind: 'sword', i: 0, n: 1, t: 0, dur: MY.bladeT, cd: 1e9, every: 1e9, range: 0, x: p.x, y: p.y, z: 60, m: {}, mul: 1, fin: null, col: '#ff9aa8', tgt: null, st: 0, face: p.face, boom: null, mimic: 0, myB: true });
      else bl.reduce((a, q) => q.t > a.t ? q : a).t = 0;   // 가득이면 가장 오래된 검을 새로
      G.sum.filter(q => q.myB).forEach((q, i, L) => { q.i = i; q.n = L.length; });
    }
    if (basic) bl.forEach((q, j) => G.echo.push({ t: .05 * (j + 1), e, dir, mul, m: { ...m, dmg: m.dmg * MY.bladeK, clone: true, myth: true, echo: undefined, stop: .02, shake: 0 }, fx: 'cut' }));
  }
  if (hasM('m_venom') && basic && e.hp > 0) poisonE(e, { n: 1, dur: 4, dmg: 3 }, mul);   // 독 칼날
  // 서리 4세트: 평타 동작이 4번 맞을 때마다 얼음 파편 3개
  stormSetHit(e, basic);   // 폭풍 6세트: 평타 8번마다 낙뢰 (storm.js)
  if (setN('frost') >= 4 && basic && !p.frostDone) { p.frostDone = true; p.frostN = (p.frostN || 0) + 1; if (p.frostN % 4 === 0) frostShards(e, dir); }
  if (setN('blaze') >= 4 && m.skill && !m.tick && e.hp > 0) { if (!(e.burnT > 0)) { e.burnTk = .5; e.burnMul = 0; } e.burnT = MY.blazeT; e.burnMul = Math.max(e.burnMul || 0, atkMul()); }   // 업화 4세트: 화상
  if (hasU('echo') && own && m.skill && !m.echoU && Math.random() < MY.echoP) G.echo.push({ t: .14, e, dir, mul: mul * MY.echoK, m: { ...m, echoU: true, clone: true, echo: undefined }, fx: 'cut' });   // 메아리
  if (hasU('chill') && crit && !m.tick) e.slowT = Math.max(e.slowT || 0, MY.slowT);   // 한기
}
// 얼음 파편: 맞은 적 둘레에서 가까운 적 3마리(없으면 그 적)에게 날아가 맞히고 1초 느리게
function frostShards(e0, dir) {
  const L = G.enemies.filter(o => !o.dead && Math.hypot(o.x - e0.x, (o.y - e0.y) * 2) < 300).sort((a, b) => Math.abs(a.x - e0.x) - Math.abs(b.x - e0.x)).slice(0, 3);
  for (let k = 0; k < 3; k++) {
    const t = L[k % Math.max(1, L.length)] || e0, a = -1.2 + k * 1.2;
    for (let i = 0; i < 6; i++) G.parts.push({ wx: lerp(e0.x, t.x, i / 6) + Math.cos(a) * 20, wy: e0.y - 50 + Math.sin(a) * 18, vx: Math.cos(a) * 260, vy: Math.sin(a) * 160, life: .25, max: .25, c: '#bfefff', len: 10 });
    if (!t.dead) { hitEnemy(t, { dmg: MY_U * MY.frostK, kb: 50, stun: .25, stop: .02, shake: 1, myth: true, clone: true }, Math.sign(t.x - e0.x) || dir, atkMul()); t.slowT = Math.max(t.slowT || 0, MY.slowT); }
  }
  sfx('block');
}

/* ───────── 회피 · 저스트 회피 ───────── */
function mythDodge(p) {
  G.myq = G.myq || [];
  if (hasM('m_after')) {   // 잔상 걸음
    G.efx.push({ k: 'after', wx: p.x, wy: p.y, face: p.face, f: jobFrame(heroFrame(p, 0)), t: 0, dur: MY.afterT + .15 });
    G.myq.push({ t: MY.afterT, k: 'after', x: p.x, y: p.y, face: p.face });
  }
  if (hasM('m_trapper') && G.playT - (p.trapAt ?? -99) >= MY.trapCd) {   // 덫 사냥꾼
    p.trapAt = G.playT;
    placeTrap({ x: p.x, y: p.y, trap: { rx: 100, ry: 44, dmg: MY_U * MY.trapK, kb: 80, lift: 0, root: 1, col: '#c0d0ff' }, m: { myth: true }, mul: atkMul() });
  }
}
function mythJust(p) {
  if (hasM('m_riposte')) {   // 반격의 맹세
    aoe(p.x + p.face * 60, p.y, { dmg: MY_U * MY.ripK, rx: 140, ry: 55, lift: 380, kb: 240, col: '#bfe9ff' }, atkMul(), { myth: true });
    G.efx.push({ k: 'after', wx: p.x + p.face * 40, wy: p.y, face: p.face, f: jobFrame(heroFrame(p, 0)), t: 0, dur: .4 }); myNum('반격의 맹세!', '#bfe9ff', { h: 140 });
  }
  if (hasM('m_smoke') && G.playT - (p.smokeAt ?? -99) >= MY.smokeCd) { p.smokeAt = G.playT; spawnSmoke(p, { rx: 120, ry: 50, dur: 3.5 }); }   // 연막 걸음
}

/* ───────── 쓰러뜨림 · 방 · 맞음 ───────── */
function mythKill(e) {
  const p = G.p;
  if (hasM('m_plague') && e.poisN > 0) {   // 독의 숲: 둘레 적에게 독이 퍼져요
    for (const o of G.enemies) if (o !== e && !o.dead && Math.abs(o.x - e.x) < 170 && Math.abs(o.y - e.y) < 70) poisonE(o, { n: e.poisN, dur: 4, dmg: e.poisD || 3 }, e.poisMul || atkMul());
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; G.parts.push({ wx: e.x, wy: e.y - 30, vx: Math.cos(a) * 220, vy: Math.sin(a) * 90, life: .4, max: .4, c: '#8fe07a', len: 8 }); }
  }
  if (hasU('thrill')) p.thrillT = MY.thrillT;   // 피의 흥분
}
function mythRoom(p) {
  G.myq = [];
  if (hasU('aegis')) { p.shield = Math.max(p.shield || 0, Math.round(CFG.player.hp * MY.aegis)); p.shieldMax = Math.round(CFG.player.hp * MY.aegis); }   // 수호
}
// 수호 보호막이 먼저 받아요 → 남은 피해
function mythHurt(p, dmg) {
  if (!(p.shield > 0)) return dmg;
  const a = Math.min(p.shield, dmg); p.shield -= a;
  G.nums.push({ wx: p.x, wy: p.y - p.z - 96, v: '보호막 -' + a, t: 0, c: '#9fd3ff', small: true }); if (p.shield <= 0) sfx('block');
  return dmg - a;
}
// 불굴: HP 30% 아래(쓰러질 피해 포함) → 2초 무적 + 20% 회복, 한 판에 한 번
function mythAfterHurt(p) {
  const P = CFG.player;
  if (!hasM('m_undying') || G.undyUsed || p.hp >= P.hp * MY.undyHp) return;
  G.undyUsed = true; p.hp = Math.min(P.hp, p.hp + Math.round(P.hp * MY.undyHeal)); p.inv = Math.max(p.inv, MY.undyInv);
  myNum('불굴!', '#ffd84a', { big: true, h: 140 }); G.shake = Math.max(G.shake, 6); sfx('roar');
  for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; G.parts.push({ wx: p.x, wy: p.y - 46, vx: Math.cos(a) * 300, vy: Math.sin(a) * 220, life: .4, max: .4, c: '#ffe27a', len: 12 }); }
}

/* ───────── 화살 ───────── */
// shootArrow가 이번에 만든 화살들 (from번째부터)
function mythArrows(p, m, from) {
  const L = G.projs.slice(from);
  if (hasM('m_gale') && myMoving(p)) for (const q of L) q.mul *= 1 + MY.galeDmg;   // 바람 걸음
  if (hasM('m_split') && !m.rain) for (const q of L) for (const s of [-1, 1])     // 갈래 화살
    G.projs.push({ ...q, vy: (q.vy || 0) + s * 170, mul: q.mul * MY.splitK, hit: new Set(), pierce: false, boom: null, trap: null, zone: null, vine: false, side: true });
}

/* ───────── 매 걸음 (step) ───────── */
function mythUpdate(dt) {
  const p = G.p; if (!p) return;
  if (['walk', 'jump', 'dodge'].includes(p.state) || (p.state === 'idle' && (axisX() || axisY()))) p.walkAt = G.playT;
  p.thrillT = Math.max(0, (p.thrillT || 0) - dt); p.chainHold = Math.max(0, (p.chainHold || 0) - dt);
  // 늦게 터지는 것: 잔상
  if (G.myq && G.myq.length) {
    for (const q of G.myq) { q.t -= dt; if (q.t <= 0 && !q.done) { q.done = true;
      if (q.k === 'after') { aoe(q.x, q.y, { dmg: MY_U * MY.afterK, rx: 100, ry: 46, kb: 140, col: '#b48cff' }, atkMul(), { myth: true }); G.efx.push({ k: 'cut', wx: q.x, wy: q.y - 50, t: 0, dur: .3, a: rand(-.35, .35) }); sfx('flash'); }
    } }
    G.myq = G.myq.filter(q => !q.done);
  }
  const alive = G.enemies.some(e => !e.dead);
  G.sum = G.sum || [];
  if (hasM('m_shadow') && G.mode === 'play') {   // 그림자 동료: 20초마다 (적이 있을 때) 분신 8초
    p.shadowCd = Math.max(0, (p.shadowCd ?? 3) - dt);
    if (p.shadowCd <= 0 && alive) { p.shadowCd = MY.shadowCd; G.sum.push({ kind: 'clone', i: 0, n: 1, t: 0, dur: MY.shadowT, cd: 1e9, every: 99, range: 0, x: p.x - p.face * 55, y: p.y, z: 0, m: {}, mul: 1, fin: null, col: '#b89cff', tgt: null, st: 0, face: p.face, boom: null, mimic: MY.shadowMimic, mySk: true }); myNum('그림자 동료', '#b89cff'); sfx('flash'); }
  }
  if (hasM('m_hawk') && !G.sum.some(q => q.myH))   // 매의 벗: 늘 곁에 (방을 옮기면 다시 불러요)
    G.sum.push({ kind: 'hawk', src: {}, i: 0, n: 1, t: 0, dur: 1e9, cd: 1, every: MY.hawkEvery, range: 520, x: p.x, y: p.y, z: 60, m: { dmg: MY_U * MY.hawkK, kb: 60, lift: 0, stun: .3, stop: .02, shake: 0, skill: true, pierceGuard: true, myth: true }, mul: atkMul(), fin: null, col: '#ffd27a', tgt: null, st: 0, face: p.face, boom: null, mimic: 0, myH: true });
  if (hasM('m_iaido') && !p.iaiReady && G.playT - (p.iaiT ?? -99) >= MY.iaiT && alive) { p.iaiReady = true; myNum('일섬 준비', '#d9b8ff', { h: 128 }); }
  // 적: 느림 · 화상
  for (const e of G.enemies.slice()) {
    if (e.slowT > 0) e.slowT -= dt;
    if (e.burnT > 0 && !e.dead) {
      e.burnT -= dt; e.burnTk -= dt;
      if (Math.random() < .3) G.parts.push({ wx: e.x + rand(-14, 14), wy: e.y - e.z - rand(10, 50), vx: rand(-20, 20), vy: rand(-140, -60), life: .3, max: .3, c: Math.random() < .5 ? '#ff8a3a' : '#ffd27a', len: 6 });
      if (e.burnTk <= 0) { e.burnTk += .5; hitEnemy(e, BURN_TICK, 1, e.burnMul || 1); }
    }
  }
}
