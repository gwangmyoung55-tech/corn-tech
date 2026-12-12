// 던전 브레이커 — 게임 규칙: 방 · 플레이어 · 타격 · 몬스터 · 투사체 · 한 프레임 진행
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요.
/* ───────── 게임 상태 ───────── */
let scene = 'title', G = null;
function newGame() {
  if (G && scene === 'game') bank();
  DUNGEON = DUNGEONS[TOWN.dg]; DIFF = DIFFS[TOWN.diff];
  scene = 'game'; paused = false; useChar(ORDER[sel]); CFG.player.hp = Math.round(CFG.player.hp * hpMul());
  G = { mode: 'play', banked: false, playT: 0, endT: 0, gap: -1, waveBanner: 0, bannerText: '', enemies: [], projs: [], fx: [], nums: [], parts: [], items: [], stuck: [], zones: [],
        hitstop: 0, shake: 0, camX: 0, slowT: 0, jdFlash: 0, awk: null, awkFx: [], combo: 0, comboT: 0, maxCombo: 0, comboPop: 0, hitsTaken: 0, flashRed: 0, denyK: null, denyT: 0, result: null,
        rooms: DUNGEON.rooms.map(r => ({ ...r, cleared: false, visited: false })), room: null, trans: null, doorLock: 0, gold: 0, msg: '', msgT: 0 };
  G.p = { x: 200, y: DOOR_Y, z: 0, vx: 0, vy: 0, vz: 0, face: 1, state: 'idle', st: 0, move: null, mt: 0, hitSet: new Set(), nextQ: false, fired: 0, actIdx: -1, chargeT: 0, chargeKey: null, parried: false, iframe: false,
          hp: CFG.player.hp, mp: CFG.player.mp, inv: 0, cds: { A: 0, S: 0, D: 0, F: 0 }, dodgeCd: 0, airUsed: false, stunT: 0, running: 0, jit: 0,
          bufAtk: 0, bufSk: null, bufSkT: 0, bufJump: 0, bufDodge: 0, dmgMul: 1, cdMax: { A: 1, S: 1, D: 1, F: 1 }, potCd: 0, awk: 0, jd: 0, jdUsed: false };
  enterRoom(G.rooms[0], null);
  G.bannerText = DIFF.id === 'n' ? DUNGEON.name : `${DUNGEON.name} · ${DIFF.name}`; G.waveBanner = 1.8;
}
const roomAt = (gx, gy) => G.rooms.find(r => r.gx === gx && r.gy === gy);
function doorsOf(r) { return { L: roomAt(r.gx - 1, r.gy), R: roomAt(r.gx + 1, r.gy), U: roomAt(r.gx, r.gy - 1), D: roomAt(r.gx, r.gy + 1) }; }
function enterRoom(r, via) {
  const p = G.p;
  if (G.items) for (const it of G.items) if (it.k === 'gold' && !it.got) G.gold += it.v;
  G.room = r; RW = r.w; r.visited = true;
  G.enemies = []; G.projs = []; G.items = []; G.parts = []; G.fx = []; G.nums = []; G.stuck = []; G.zones = [];
  if (via === 'R') { p.x = 70; p.y = DOOR_Y; p.face = 1; }
  else if (via === 'L') { p.x = RW - 70; p.y = DOOR_Y; p.face = -1; }
  else if (via === 'U') { p.x = RW / 2; p.y = CFG.floorBot - 8; }
  else if (via === 'D') { p.x = RW / 2; p.y = CFG.floorTop + 8; }
  p.vx = p.vy = p.vz = 0; p.z = 0; p.running = 0; if (['move', 'jump', 'dodge'].includes(p.state)) { p.state = 'idle'; p.move = null; }
  if (!r.cleared) {
    for (const [t, x0] of r.foes) {
      let x = x0; if (Math.abs(x - p.x) < 260) x = RW - x0;
      G.enemies.push(makeEnemy(t, clamp(x, 60, RW - 60), rand(CFG.floorTop + 20, CFG.floorBot - 10)));
    }
    if (r.boss) { G.bannerText = 'BOSS · ' + ETYPES[DUNGEON.boss].name; G.waveBanner = 1.8; }
    const TIPS = { sling: '투석 고블린 — 돌은 점프나 회피로 피하세요', boar: '멧돼지 — 위아래로 줄을 바꿔 돌진을 피하세요', shield: '방패병 — 뒤를 치거나 띄우는 공격으로 깨세요',
      bomber: '폭탄 고블린 — 빨간 원이 터지기 전에 빠져나오세요', golem: '바위 골렘 — 약한 공격엔 안 움찔해요 · 스킬과 띄우기로', knight: '성채 기사 — 방패를 들고 빨리 돌아봐요 · 뒤를 노리세요',
      archer: '성채 궁수 — 화살이 빨라요 · 줄을 바꿔 피하세요', mage: '주술사 — 발밑 마법진이 보이면 바로 움직이세요', rockking: '골렘 왕 — 땅을 치면 충격파가 바닥을 타고 와요 · 점프로 넘으세요',
      darkknight: '흑철 기사단장 — 검기는 점프로, 돌진은 줄을 바꿔 피하세요' };
    G.seen = G.seen || new Set();
    G.tipQ = G.tipQ || [];
    for (const [t] of r.foes) if (!G.seen.has(t)) { G.seen.add(t); if (TIPS[t]) G.tipQ.push(TIPS[t]); }
  }
  G.doorLock = .5; G.gap = -1; G.msgT = 0;
  G.camX = clamp(p.x - W / 2, 0, RW - W);
}
function tryDoors() {
  if (G.doorLock > 0 || G.trans || !G.room.cleared) return;
  const p = G.p, d = doorsOf(G.room), ix = axisX(), iy = axisY();
  let via = null;
  if (d.R && ix > 0 && p.x >= RW - 42 && Math.abs(p.y - DOOR_Y) < 42) via = 'R';
  else if (d.L && ix < 0 && p.x <= 42 && Math.abs(p.y - DOOR_Y) < 42) via = 'L';
  else if (d.U && iy < 0 && p.y <= CFG.floorTop + 2 && Math.abs(p.x - RW / 2) < 50) via = 'U';
  else if (d.D && iy > 0 && p.y >= CFG.floorBot - 2 && Math.abs(p.x - RW / 2) < 50) via = 'D';
  if (via && p.z <= 0 && ['idle', 'walk'].includes(p.state)) { G.trans = { t: 0, to: d[via], via, done: false }; sfx('door'); }
}
function dropLoot(e) {
  const g = ETYPES[e.t].gold, boss = isBoss(e), n = boss ? 8 : 1 + (Math.random() < .4 ? 1 : 0), gm = DUNGEON.gold * DIFF.gold;
  for (let i = 0; i < n; i++) G.items.push({ k: 'gold', v: Math.round(rand(g[0], g[1]) * gm / (boss ? 8 : 1)), x: e.x, y: clamp(e.y + rand(-14, 14), CFG.floorTop, CFG.floorBot), z: 20, vx: rand(-120, 120), vz: rand(250, 420), t: 0 });
  if (Math.random() < (boss ? 1 : .14)) G.items.push({ k: 'hp', v: 70, x: e.x, y: e.y, z: 20, vx: rand(-80, 80), vz: 380, t: 0 });
}
function updateItems(dt) {
  const p = G.p;
  for (const it of G.items) {
    it.t += dt; it.x = clamp(it.x + it.vx * dt, 24, RW - 24);
    if (it.z > 0 || it.vz > 0) { it.vz -= CFG.gravity * .8 * dt; it.z += it.vz * dt; if (it.z <= 0) { it.z = 0; it.vz = Math.abs(it.vz) > 200 ? -it.vz * .35 : 0; it.vx *= .5; } }
    else it.vx *= Math.exp(-6 * dt);
    const dx = p.x - it.x, dy = p.y - it.y;
    if (it.t > .4 && Math.abs(dx) < 90 && Math.abs(dy) < 40) { it.x += dx * Math.min(1, dt * 8); it.y += dy * Math.min(1, dt * 8); }
    if (it.t > .4 && Math.abs(dx) < 16 && Math.abs(dy) < 14 && p.state !== 'dead') {
      it.got = true;
      if (it.k === 'gold') { G.gold += it.v; G.nums.push({ wx: p.x, wy: p.y - 80, v: '+' + it.v + 'G', t: 0, c: '#ffd84a', small: true }); sfx('coin'); }
      else { p.hp = Math.min(CFG.player.hp, p.hp + it.v); G.nums.push({ wx: p.x, wy: p.y - 80, v: '+' + it.v, t: 0, c: '#7dff8a' }); sfx('potion'); }
    }
  }
  G.items = G.items.filter(it => !it.got);
}
function makeEnemy(t, x, y) { const d = ETYPES[t], hp = Math.round(d.hp * DIFF.hp); return { t, x, y, z: 0, vx: 0, vz: 0, face: -1, hp, maxHp: hp, state: 'enter', st: 0, atkCd: .8 + Math.random() * 1.2, flash: 0, jug: 0, bounced: false, yOff: (Math.random() - .5) * 40, inv: 0, stunT: 0, downHits: 0, summoned: false, dead: false, deadT: 0, walking: false, hitDone: false, tx: 0, ty: 0, sx: 0, sy: 0, atkType: '', jit: 0 }; }
function finish() {
  G.mode = 'clear'; G.endT = 0;
  const t = G.playT, mc = G.maxCombo, h = G.hitsTaken;
  const s = (t < 180 ? 40 : t < 300 ? 30 : t < 420 ? 20 : 10) + (mc >= 40 ? 35 : mc >= 25 ? 28 : mc >= 15 ? 20 : mc >= 8 ? 12 : 5) + (h === 0 ? 25 : h <= 4 ? 20 : h <= 10 ? 12 : h <= 18 ? 6 : 0);
  const rank = s >= 95 ? 'SSS' : s >= 85 ? 'SS' : s >= 75 ? 'S' : s >= 60 ? 'A' : s >= 45 ? 'B' : s >= 30 ? 'C' : 'D';
  const bonus = Math.round({ SSS: 300, SS: 240, S: 180, A: 120, B: 80, C: 50, D: 30 }[rank] * DUNGEON.gold * DIFF.gold);
  G.result = { t, mc, h, rank, bonus }; sfx('clear');
  const sl = slot(), rec = dgRec(sl, DUNGEON.id, DIFF.id); sl.clears++; rec.c++;
  if (RANKS.indexOf(rank) > RANKS.indexOf(rec.best)) { rec.best = rank; G.result.newBest = true; }
  if (RANKS.indexOf(rank) > RANKS.indexOf(sl.best)) sl.best = rank;
  const nx = DUNGEONS.find(D => D.need === DUNGEON.id); if (nx && rec.c === 1 && DIFF.id === 'n') G.result.unlock = nx.name;
  if (rec.c === 1 && DIFF.id !== 'x') G.result.unlockD = `${DUNGEON.name} ${DIFFS[DIFFS.indexOf(DIFF) + 1].name}`;
  bank(bonus);
  const p = G.p; if (!['dead', 'down'].includes(p.state)) { p.state = 'victory'; p.st = 0; p.move = null; p.vx = 0; p.vz = Math.min(p.vz, 0); }
}
function gameOver() { G.p.state = 'dead'; G.mode = 'over'; G.endT = 0; bank(); }
// 이번 판에 주운 골드를 캐릭터 지갑에 넣는다 (한 판에 한 번만)
function bank(bonus = 0) {
  if (!G || G.banked) return; G.banked = true;
  slot().gold += G.gold + bonus; writeSave();
}

/* ───────── 플레이어 ───────── */
function bufferInput(dt) {
  const p = G.p;
  p.bufAtk = pressed.has('atk') ? .2 : Math.max(0, p.bufAtk - dt);
  for (const k of ['A', 'S', 'D', 'F']) if (pressed.has(k)) { p.bufSk = k; p.bufSkT = .35; }
  if (p.bufSkT > 0) p.bufSkT -= dt; else p.bufSk = null;
  p.bufJump = pressed.has('jump') ? .12 : Math.max(0, p.bufJump - dt);
  p.bufDodge = pressed.has('dodge') ? .15 : Math.max(0, p.bufDodge - dt);
}
function startMove(name) {
  const p = G.p, m = MOVES[name], ix = axisX();
  if (ix && !m.air) p.face = ix;
  const sk = keyOf(name); p.dmgMul = atkMul() * (sk && m.skill ? skDmg(sk) : 1) * (p.jd > 0 ? 1.3 : 1);
  p.state = 'move'; p.st = 0; p.move = name; p.mt = 0; p.hitSet = new Set(); p.nextQ = false; p.fired = 0; p.actIdx = -1; p.chargeT = 0; p.parried = false; p.iframe = false;
  if (!m.air) { p.vx = 0; p.vy = 0; }
  if (m.hop) { p.vz = m.hop; p.z = Math.max(p.z, .1); p.vx = p.face * 90; }
  sfx(m.shoot || m.rain ? 'draw' : 'swing');
}
function trySkill(k) {
  const p = G.p, m = MOVES[SK[k]];
  p.bufSk = null;
  if (p.z > 0) return false;
  if (p.cds[k] > 0 || p.mp < m.mp) { G.denyK = k; G.denyT = .4; sfx('deny'); return false; }
  p.mp -= m.mp; p.cds[k] = p.cdMax[k] = m.cd * skCd(k);
  startMove(SK[k]); p.chargeKey = k;
  return true;
}
// Space: 백스텝 — 언제나 뒤로 빠진다
function startDodge() {
  const p = G.p;
  p.state = 'dodge'; p.st = 0; p.jdUsed = false; p.vx = -p.face * 560; p.vy = 0; p.inv = .32; p.dodgeCd = CFG.player.dodgeCd; sfx('dodge');
}
function updatePlayer(dt) {
  const p = G.p, P = CFG.player, can = G.mode === 'play';
  p.inv = Math.max(0, p.inv - dt); p.dodgeCd = Math.max(0, p.dodgeCd - dt); p.potCd = Math.max(0, p.potCd - dt); p.jd = Math.max(0, p.jd - dt);
  if (pressed.has('awk') && can) tryAwk();
  for (const t of ['hp', 'mp']) if (pressed.has(POT[t].key) && can) usePotion(t);
  for (const k in p.cds) p.cds[k] = Math.max(0, p.cds[k] - dt);
  if (p.state !== 'dead') p.mp = Math.min(P.mp, p.mp + P.mpRegen * dt);
  p.st += dt;
  const ix = axisX(), iy = axisY();
  if (p.state !== 'move') p.iframe = false;
  switch (p.state) {
    case 'idle': case 'walk':
      if (!can) { p.vx = 0; p.vy = 0; p.state = 'idle'; p.running = 0; break; }
      if (runReq) { p.running = runReq; runReq = 0; }
      if (p.running && ix !== p.running) p.running = 0;
      p.vx = ix * P.speed * (p.running ? P.runMul : 1); p.vy = iy * P.depthSpeed; if (ix) p.face = ix;
      p.state = (ix || iy) ? 'walk' : 'idle';
      if (p.bufSk && trySkill(p.bufSk)) { p.running = 0; break; }
      if (p.bufAtk > 0) { p.bufAtk = 0; const r = p.running; p.running = 0; startMove(keys.has('down') ? 'stomp' : r ? 'runatk' : 'atk1'); break; }
      if (p.bufJump > 0) { p.bufJump = 0; p.state = 'jump'; p.st = 0; p.vz = P.jumpV; p.airUsed = false; sfx('jump'); break; }
      if (p.bufDodge > 0 && p.dodgeCd <= 0) { p.bufDodge = 0; startDodge(); }
      break;
    case 'jump':
      if (p.running && ix !== p.running) p.running = 0;
      p.vx = ix * P.speed * (p.running ? P.runMul : .9); p.vy = iy * P.depthSpeed * .5; if (ix) p.face = ix;
      if (can && p.bufAtk > 0 && !p.airUsed) { p.bufAtk = 0; p.airUsed = true; startMove('air'); }
      break;
    case 'move': updateMove(p, dt); break;
    case 'dodge': p.vx *= Math.exp(-5 * dt); if (p.st >= .34) p.state = 'idle'; break;
    case 'hurt': p.vx *= Math.exp(-8 * dt); if (p.st >= p.stunT) p.state = 'idle'; break;
    case 'down': p.vx *= Math.exp(-5 * dt); if (p.z <= 0 && p.st >= .9) { if (p.hp <= 0) gameOver(); else { p.state = 'getup'; p.st = 0; p.inv = 1; } } break;
    case 'getup': p.vx = 0; if (p.st >= .4) { p.state = G.mode === 'clear' ? 'victory' : 'idle'; p.st = 0; } break;
    case 'dead': p.vx *= Math.exp(-5 * dt); break;
    case 'victory': p.vx = 0; p.vy = 0; break;
    case 'awk': p.vx = 0; p.vy = 0; break;
  }
  p.x += p.vx * dt; p.y += p.vy * dt;
  if (p.z > 0 || p.vz > 0) {
    p.vz -= CFG.gravity * dt; p.z += p.vz * dt;
    if (p.z <= 0) { p.z = 0; p.vz = 0; onLand(p); }
  }
  p.x = clamp(p.x, 30, RW - 30); p.y = clamp(p.y, CFG.floorTop, CFG.floorBot);
  if (!['idle', 'walk', 'jump'].includes(p.state)) p.running = 0;
  runReq = 0;
}
function usePotion(t) {
  const p = G.p, P = POT[t], sl = slot(), max = t === 'hp' ? CFG.player.hp : CFG.player.mp;
  if (p.state === 'dead' || p.potCd > 0) return;
  if (sl.pot[t] <= 0 || p[t] >= max) { G.denyK = P.key; G.denyT = .4; sfx('deny'); return; }
  sl.pot[t]--; writeSave(); p.potCd = 1;
  const v = Math.round(max * P.heal); p[t] = Math.min(max, p[t] + v); sfx('potion');
  G.nums.push({ wx: p.x, wy: p.y - 90, v: '+' + v, t: 0, c: t === 'hp' ? '#7dff8a' : '#8fd0ff' });
  for (let i = 0; i < 14; i++) G.parts.push({ wx: p.x + rand(-24, 24), wy: p.y - rand(0, 90), vx: rand(-20, 20), vy: rand(-160, -60), life: rand(.3, .6), max: .6, c: t === 'hp' ? '#9dffb0' : '#a8dcff', len: 6 });
}
function onLand(p) {
  dust(p.x, p.y, 4);
  if (p.state === 'jump') { p.state = 'idle'; p.st = 0; }
  else if (p.state === 'move' && MOVES[p.move].air) { p.state = 'idle'; p.move = null; p.st = 0; }
  else if (p.state === 'move' && MOVES[p.move].hop) { G.shake = Math.max(G.shake, 2); }
  else if (p.state === 'down' || p.state === 'dead') { G.shake = Math.max(G.shake, 3); sfx('thud'); }
}
function updateMove(p, dt) {
  const m = MOVES[p.move]; p.mt += dt;
  // 차지: 스킬 키를 누르고 있으면 활을 당기는 프레임을 반복한다
  if (m.charge && p.mt >= m.chargeT[1] && p.fired === 0 && keys.has(p.chargeKey) && p.chargeT < m.charge.max) {
    p.chargeT += dt; p.mt -= m.chargeT[1] - m.chargeT[0];
    if (Math.random() < .6) { const a = rand(0, Math.PI * 2); G.parts.push({ wx: p.x + p.face * 40 + Math.cos(a) * 30, wy: p.y - 50 + Math.sin(a) * 24, vx: -Math.cos(a) * 140, vy: -Math.sin(a) * 110, life: .2, max: .2, c: p.chargeT >= m.charge.max ? '#fff3b0' : '#ffd24a', len: 8 }); }
  }
  if (m.goT && p.mt >= m.goT[0] && p.mt <= m.goT[1]) { p.vx = p.face * m.goV; if (Math.random() < .5) G.parts.push({ wx: p.x - Math.sign(m.goV) * p.face * 20, wy: p.y - rand(10, 60), vx: -Math.sign(m.goV) * p.face * 300, vy: 0, life: .2, max: .2, c: '#bfe9ff', len: 26 }); }
  else if (!m.air) p.vx *= Math.exp(-14 * dt);
  if (!m.air) p.vy = 0;
  p.iframe = !!(m.invT && p.mt >= m.invT[0] && p.mt <= m.invT[1]);
  // 근접 타격: ★프레임마다 한 번씩 판정
  for (let i = 0; i < m.acts.length; i++) {
    const a = m.acts[i];
    if (p.mt >= a[0] && p.mt <= a[1]) {
      if (p.actIdx !== i) {
        p.actIdx = i; p.hitSet.clear();
        if (i > 0) sfx('swing');
        if (m.snd) sfx(m.snd);
        if (m.parry && p.parried) { G.nums.push({ wx: p.x, wy: p.y - 110, v: '반격!', t: 0, c: '#d9b8ff', small: true }); }
      }
      meleeCheck(p, m, i === m.acts.length - 1);
    }
  }
  // 화살 · 화살비
  const shots = m.shoot || m.rain;
  if (shots) while (p.fired < shots.length && p.mt >= (shots[p.fired] - 1) / m.fps) { if (m.rain) arrowRain(p, m); else shootArrow(p, m); p.fired++; }
  if (p.bufAtk > 0 && m.next) { p.nextQ = true; p.bufAtk = 0; }
  // 스킬로 끊기: 평타는 타격 순간부터, 스킬은 마지막 타격이 끝난 뒤부터
  if (p.bufSk && SK[p.bufSk] !== p.move && p.mt >= (m.skill ? m.lastAct : m.act[0]) && trySkill(p.bufSk)) return;
  if (p.nextQ && p.mt >= m.cancel) { startMove(m.next); return; }
  if (p.mt >= m.dur) { p.move = null; p.st = 0; p.iframe = false; if (p.z > 0) { p.state = 'jump'; p.airUsed = true; } else p.state = 'idle'; }
}
function meleeCheck(p, m, last) {
  let hm = last && m.final ? { ...m, ...m.final } : m;
  if (m.parry && p.parried) hm = { ...hm, dmg: hm.dmg * 2, shake: 7, stop: .14 };
  const tol = m.depthTol || CFG.depthTol, zr = m.zr || [-40, 130];
  for (const e of G.enemies) {
    if (e.dead || e.inv > 0 || p.hitSet.has(e)) continue;
    if (m.downOnly && !(['down', 'getup'].includes(e.state) && e.z <= 4)) continue;
    const big = Math.max(0, ETYPES[e.t].r - 1) * 40;
    const dx = (e.x - p.x) * p.face, dy = Math.abs(e.y - p.y), dz = e.z - p.z;
    if (dx < m.range[0] - big || dx > m.range[1] + big) continue;
    if (dy > tol * (big > 0 ? 1.6 : 1)) continue;
    if (dz < zr[0] || dz > zr[1]) continue;
    p.hitSet.add(e);
    hitEnemy(e, hm, Math.sign(e.x - p.x) || p.face, p.dmgMul);
  }
}
function shootArrow(p, m) {
  const a = m.arrow || {}, ch = m.charge ? Math.min(1, p.chargeT / m.charge.max) : 0;
  const hm = ch ? { ...m, dmg: Math.round(m.dmg * (1 + ch * 1.7)), kb: m.kb * (1 + ch * .5), shake: (m.shake || 0) + ch * 4, stop: m.stop + ch * .05 } : m;
  G.projs.push({ own: 'p', kind: a.big ? 'big' : 'arrow', x: p.x + p.face * 34, y: p.y, z: p.z + 46, vx: p.face * (a.speed || 900), life: a.life || .6, m: hm, mul: p.dmgMul, hit: new Set(), pierce: !!a.pierce, power: ch });
  sfx(a.big ? 'wave' : 'shoot');
  if (a.big) G.shake = Math.max(G.shake, 2 + ch * 3);
}
function arrowRain(p, m) {
  const r = m.rainArea; sfx('wave');
  G.projs.push({ own: 'p', kind: 'up', x: p.x + p.face * 20, y: p.y, z: 70, vx: p.face * 120, vz: 1400, life: .35, m, mul: p.dmgMul, hit: new Set() });
  for (let i = 0; i < r.count; i++) {
    const x = p.x + p.face * rand(r.from, r.to), y = clamp(p.y + rand(-55, 55), CFG.floorTop, CFG.floorBot);
    G.projs.push({ own: 'p', kind: 'fall', x, y, z: 460, vz: -1300, vx: p.face * 70, delay: .35 + i / r.count * r.dur + rand(0, .08), life: 4, m, mul: p.dmgMul, hit: new Set() });
  }
}

/* ───────── 타격 처리: 히트스톱 · 흔들림 · 넉백 · 띄우기 ───────── */
function hitEnemy(e, m, dir, mul = 1) {
  const d = ETYPES[e.t], boss = !!d.boss, r = d.r, strong = !!(m.heavy || m.skill);
  const guard = d.guard && !m.pierceGuard && dir === -e.face && e.z <= 0 && ['idle', 'enter', 'wind', 'act', 'rec'].includes(e.state);
  if (guard && m.lift <= 0) {
    e.vx = dir * 140; e.flash = 0; G.hitstop = Math.max(G.hitstop, .04);
    G.nums.push({ wx: e.x, wy: e.y - 70 * r, v: '막음', t: 0, c: '#9fd3ff', small: true });
    sparks(e.x + e.face * 12, e.y - 34 * r, dir, false, '#bfe6ff'); sfx('block'); return;
  }
  if (guard) G.nums.push({ wx: e.x, wy: e.y - 100 * r, v: '가드 브레이크!', t: 0, c: '#ff9a5a', small: true });
  const airNow = e.z > 0 || e.state === 'air';
  let dmg = m.dmg * mul * (.9 + Math.random() * .2);
  if (e.state === 'down' && !m.downOnly) dmg *= .6;
  if (airNow) dmg *= Math.max(.5, 1 - .03 * e.jug);              // 띄우기 보정: 오래 띄울수록 약해진다
  dmg = Math.max(1, Math.round(dmg));
  if (!G.awk) G.p.awk = Math.min(100, G.p.awk + (m.skill ? 1.6 : 1.1) * (boss ? 1.3 : 1));
  e.hp -= dmg; e.flash = .1; e.jit = m.stop; G.p.jit = m.stop * .5;
  G.nums.push({ wx: e.x + rand(-10, 10), wy: e.y - e.z - 86 * r, v: dmg, t: 0, c: strong ? '#ffb43c' : '#ffe27a', big: strong });
  G.combo++; G.comboT = CFG.comboReset; G.maxCombo = Math.max(G.maxCombo, G.combo); G.comboPop = 1;
  sparks(e.x, e.y - e.z - 44 * r, dir, strong);
  G.hitstop = Math.max(G.hitstop, m.stop); G.shake = Math.max(G.shake, m.shake);
  sfx(strong ? 'heavy' : 'hit');
  if (e.hp <= 0) { kill(e, dir); return; }
  if (boss) {
    e.vx = dir * m.kb * .15;
    if (!['wind', 'act', 'slamPrep', 'leap', 'roar', 'prep', 'charge'].includes(e.state)) { e.state = 'hurt'; e.st = 0; e.stunT = .14; }
    return;
  }
  if ((e.state === 'prep' || e.state === 'charge') && m.lift <= 0) return;
  // 바위 갑옷: 평타로는 움찔하지 않는다 (스킬 · 강공격 · 띄우기는 통한다)
  if (d.armor && !strong && !(m.lift > 0) && !['down', 'getup', 'air'].includes(e.state) && e.z <= 0) { e.vx = dir * m.kb * .1; return; }
  const air = e.z > 0 || e.state === 'air';
  if (e.state === 'down' || e.state === 'getup') {
    if (m.downOnly) { e.state = 'air'; e.vz = 230; e.z = 1; e.jug = Math.max(e.jug, 8); e.vx = dir * 40; e.bounced = true; dust(e.x, e.y, 8); return; }
    if (m.lift > 0 && !e.relift) { e.relift = true; e.state = 'air'; e.vz = 300; e.z = 1; e.jug = Math.max(e.jug, 4); e.vx = dir * m.kb * .4; e.bounced = false; e.inv = 0; }
    else if (e.downHits < 3) { e.downHits++; e.st = Math.max(0, e.st - .15); }
    return;
  }
  if (m.lift > 0 || air) {
    const sc = Math.max(0, 1 - .1 * e.jug); e.jug++;
    if (sc > .15) e.vz = Math.max(e.vz, m.lift > 0 ? m.lift * sc : (m.interval ? 220 : 300) * sc);
    else if (!e.jugMsg) { e.jugMsg = true; G.nums.push({ wx: e.x, wy: e.y - e.z - 110, v: '더 안 떠요', t: 0, c: '#b8c4d0', small: true }); }
    if (!air) e.z = 1;
    e.vx = dir * m.kb * .5; e.state = 'air'; e.st = 0; e.bounced = false;
  } else { e.state = 'hurt'; e.st = 0; e.stunT = m.stun; e.vx = dir * m.kb; e.jug = 0; }
}
function kill(e, dir) {
  e.dead = true; e.deadT = 0; e.state = 'dying'; e.vz = 520; dropLoot(e); e.z = Math.max(e.z, 1); e.vx = dir * 260;
  if (isBoss(e)) { G.hitstop = .4; G.shake = 16; sfx('roar'); }
}
function hurtPlayer(dmg, dir, down) {
  const p = G.p;
  if (G.mode === 'play' && p.state === 'dodge' && p.st < .22 && !p.jdUsed) { justDodge(dir); return false; }
  if (G.mode !== 'play' || p.inv > 0 || ['dodge', 'down', 'getup', 'dead', 'victory', 'awk'].includes(p.state)) return false;
  if (p.iframe) { // 무적 프레임: 흘려베기면 막아내고 반격 준비
    if (p.move && MOVES[p.move].parry && !p.parried) { p.parried = true; sfx('block'); G.hitstop = Math.max(G.hitstop, .08); sparks(p.x + p.face * 20, p.y - 50, -dir, true, '#e6d4ff'); G.nums.push({ wx: p.x, wy: p.y - 96, v: '흘려냄', t: 0, c: '#d9b8ff', small: true }); }
    return false;
  }
  dmg = Math.max(1, Math.round(dmg * DIFF.dmg * defMul()));
  p.hp = Math.max(0, p.hp - dmg); G.hitsTaken++; G.flashRed = .5; p.awk = Math.min(100, p.awk + 4);
  G.shake = Math.max(G.shake, down ? 9 : 5); G.hitstop = Math.max(G.hitstop, down ? .08 : .05);
  G.nums.push({ wx: p.x, wy: p.y - p.z - 84, v: dmg, t: 0, c: '#ff5a4a', big: down });
  p.move = null; p.vy = 0;
  if (down || p.hp <= 0) { p.state = 'down'; p.st = 0; p.vx = dir * 260; p.vz = Math.max(p.vz, 380); }
  else { p.state = 'hurt'; p.st = 0; p.stunT = .32; p.vx = dir * 200; }
  sfx('hurt'); return true;
}

// 저스트 회피: 백스텝 직후 0.22초 안에 공격이 닿으면 시간이 느려지고 반격이 강해진다
function justDodge(dir) {
  const p = G.p; p.jdUsed = true; p.jd = 2.5; p.inv = Math.max(p.inv, .5);
  p.mp = Math.min(CFG.player.mp, p.mp + 10); p.awk = Math.min(100, p.awk + 8);
  G.slowT = .55; G.jdFlash = .5; sfx('block'); sfx('flash');
  G.nums.push({ wx: p.x, wy: p.y - 112, v: '저스트 회피!', t: 0, c: '#9fe8ff', big: true });
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; G.parts.push({ wx: p.x, wy: p.y - 46, vx: Math.cos(a) * 420, vy: Math.sin(a) * 300, life: .3, max: .3, c: '#bff3ff', len: 14 }); }
}
// 각성기
function tryAwk() {
  const p = G.p;
  if (G.awk || p.awk < 100 || p.z > 0 || !['idle', 'walk', 'move', 'hurt'].includes(p.state)) { if (p.awk < 100) { G.denyK = 'V'; G.denyT = .4; sfx('deny'); } return; }
  p.awk = 0; p.state = 'awk'; p.st = 0; p.move = null; p.vx = 0; p.iframe = false;
  G.awk = { t: 0, d: AWK[CH.id], done: new Set() }; G.awkFx = []; G.waveBanner = 0; G.tipT = 0;
  sfx('roar'); sfx('charge'); G.shake = 6;
}
function awkTargets() { return G.enemies.filter(e => !e.dead && e.x > G.camX - 40 && e.x < G.camX + W + 40); }
function awkHit(m, k) {
  const p = G.p;
  for (const e of awkTargets()) {
    hitEnemy(e, m, Math.sign(e.x - p.x) || p.face, atkMul() * k);
    sparks(e.x + rand(-14, 14), e.y - e.z - 44, Math.sign(e.x - p.x) || 1, true, G.awk.d.col2);
  }
}
function updateAwk(dt) {
  const A = G.awk, d = A.d, p = G.p, t0 = A.t; A.t += dt; const t = A.t;
  const at = x => t0 < x && t >= x;
  if (at(AWK_CUT)) { sfx('flash'); G.shake = 8; }
  if (d.hits) d.hits.forEach((h, i) => { if (at(h)) {
    awkHit(AWK_HIT, 1); sfx(i % 2 ? 'hit' : 'heavy');
    const y = rand(CFG.floorTop - 120, CFG.floorTop + 60), a = CH.id === 'mujin' ? 0 : rand(-.5, .5);
    G.awkFx.push({ x: G.camX + W / 2, y, a, t: 0, dur: CH.id === 'mujin' ? .35 : .22, w: CH.id === 'mujin' ? 9 : 5 });
  } });
  if (d.rain && t >= d.rain[0] && t < d.rain[1]) {
    const n = d.rain[2], k0 = Math.floor((t0 - d.rain[0]) / (d.rain[1] - d.rain[0]) * n), k1 = Math.floor((t - d.rain[0]) / (d.rain[1] - d.rain[0]) * n);
    for (let k = Math.max(0, k0 + 1); k <= k1; k++) {
      const tg = awkTargets(), e = tg.length && k % 2 ? tg[k % tg.length] : null;
      const x = e ? e.x + rand(-20, 20) : G.camX + rand(40, W - 40), y = e ? e.y : rand(CFG.floorTop, CFG.floorBot);
      G.projs.push({ own: 'p', kind: 'fall', x, y, z: 520, vz: -1500, vx: 60, delay: 0, life: 4, m: AWK_HIT, mul: atkMul() * .7, hit: new Set() });
      if (k % 4 === 0) sfx('shoot');
    }
  }
  if (at(d.fin)) {
    awkHit(AWK_FIN, 1); sfx('heavy'); sfx('roar'); G.hitstop = .22; G.shake = 16;
    G.awkFx.push({ x: G.camX + W / 2, y: CFG.floorTop - 30, a: 0, t: 0, dur: .5, w: 26, fin: true });
  }
  for (const f of G.awkFx) f.t += dt; G.awkFx = G.awkFx.filter(f => f.t < f.dur);
  if (t >= AWK_END) { G.awk = null; p.state = 'idle'; p.st = 0; p.inv = .6; }
}

/* ───────── 몬스터 ───────── */
function walkTo(e, tx, ty, sp, dt) {
  const ddx = tx - e.x, ddy = ty - e.y;
  e.vx = Math.abs(ddx) > 6 ? Math.sign(ddx) * sp : 0;
  if (Math.abs(ddy) > 3) e.y += Math.sign(ddy) * sp * .6 * dt;
  e.walking = e.vx !== 0 || Math.abs(ddy) > 3;
}
const attackers = () => G.enemies.filter(o => !o.dead && ETYPES[o.t].ai === 'gob' && (o.state === 'wind' || o.state === 'act')).length;
function toIdle(e) { e.state = 'idle'; e.st = 0; e.vx = 0; e.relift = false; }
function updateEnemy(e, dt) {
  const d = ETYPES[e.t], p = G.p;
  e.st += dt; e.flash = Math.max(0, e.flash - dt); e.inv = Math.max(0, e.inv - dt); e.atkCd -= dt * DIFF.spd; e.walking = false; e.dazed = Math.max(0, (e.dazed || 0) - dt);
  if (e.dead) { e.deadT += dt; physicsE(e, dt); return; }
  const dx = p.x - e.x, dy = p.y - e.y, adx = Math.abs(dx);
  const alive = G.mode === 'play' && p.state !== 'dead';
  const boss = !!d.boss, enr = boss && e.hp < e.maxHp * .3;
  if (enr && !e.enraged) { e.enraged = true; G.msg = `${d.name} — 분노!`; G.msgT = 2; G.shake = 8; sfx('roar'); }
  switch (e.state) {
    case 'enter': e.face = dx >= 0 ? 1 : -1; walkTo(e, p.x - Math.sign(dx) * 90, p.y + e.yOff, d.speed * 1.2, dt); if (e.st > .7) toIdle(e); break;
    case 'idle': think(e, d, dx, dy, adx, dt, alive, enr); break;
    case 'wind': e.vx = 0; if (e.st >= d.wind * (enr ? .7 : 1)) { e.state = 'act'; e.st = 0; e.hitDone = false; } break;
    case 'act':
      if (!e.hitDone) {
        e.hitDone = true;
        if (d.ai === 'sling') throwProj(e, d);
        else if (d.ai === 'mage') { castZone(p.x + p.vx * .35, p.y, 62, .9, d.dmg, 'magic'); sfx('wave'); }
        else { const ddx = (p.x - e.x) * e.face; if (ddx > -10 && ddx < d.reach && Math.abs(dy) < CFG.depthTol * (boss ? 1.6 : 1) && p.z < 70) hurtPlayer(d.dmg, e.face, boss || d.armor); if (boss) { G.shake = Math.max(G.shake, 4); sfx('heavy'); } }
      }
      if (e.st >= .12) { e.state = 'rec'; e.st = 0; e.recRow = 'attack'; }
      break;
    case 'rec': if (e.st >= d.rec * (enr ? .7 : 1)) toIdle(e); break;
    case 'hurt': e.vx *= Math.exp(-9 * dt); if (e.st >= e.stunT) toIdle(e); break;
    case 'down': e.vx *= Math.exp(-8 * dt); if (e.st >= .85) { e.state = 'getup'; e.st = 0; e.inv = .4; } break;
    case 'getup': e.vx = 0; if (e.st >= .35) { toIdle(e); e.atkCd = Math.min(e.atkCd, .3); e.downHits = 0; } break;
    case 'slamPrep': e.vx = 0; if (e.st >= .45 * (enr ? .7 : 1)) { e.state = 'leap'; e.st = 0; e.sx = e.x; e.sy = e.y; e.tx = p.x; e.ty = p.y; } break;
    case 'leap': {
      const T = .75, k = Math.min(1, e.st / T);
      e.x = lerp(e.sx, e.tx, k); e.y = lerp(e.sy, e.ty, k); e.z = Math.sin(Math.PI * k) * 220; e.vx = 0; e.vz = 0;
      if (k >= 1) {
        e.z = 0; G.shake = 13; sfx('heavy'); sfx('thud'); dust(e.x, e.y, 18);
        if (Math.abs(p.x - e.x) < 115 && Math.abs(p.y - e.y) < 45 && p.z < 50) hurtPlayer(d.slam, Math.sign(p.x - e.x) || 1, true);
        e.state = 'rec'; e.st = 0; e.recRow = 'slam';
      }
      break;
    }
    case 'prep': e.vx = 0; if (Math.random() < .3) dust(e.x - e.face * 12, e.y, 1); if (e.st >= d.charge.prep * (enr ? .7 : 1)) { e.state = 'charge'; e.st = 0; e.hitDone = false; sfx('charge'); } break;
    case 'charge': {
      e.vx = e.face * d.charge.speed * (enr ? 1.15 : 1); e.walking = true;
      if (!e.hitDone && Math.abs(p.x - e.x) < 30 * Math.max(1, d.r) && Math.abs(dy) < CFG.depthTol * (boss ? 1.5 : 1) && p.z < 45 && hurtPlayer(boss ? d.dmg * 1.2 : d.dmg, e.face, true)) e.hitDone = true;
      if (Math.random() < .5) dust(e.x - e.face * 22, e.y, 1);
      if (e.x <= 24 || e.x >= RW - 24) { e.vx = -e.face * 120; e.state = 'hurt'; e.st = 0; e.stunT = boss ? .9 : 1.4; e.dazed = e.stunT; G.shake = Math.max(G.shake, 7); sfx('thud'); dust(e.x, e.y, 10); }
      else if (e.st >= d.charge.dur) { e.state = 'rec'; e.st = 0; e.vx = 0; e.recRow = 'attack'; }
      break;
    }
    case 'shockPrep': e.vx = 0; if (e.st >= .6 * (enr ? .7 : 1)) { bossShock(e, d); e.state = 'rec'; e.st = 0; e.recRow = d.shockRow || 'attack'; } break;
    case 'roar': e.vx = 0; if (e.st >= 1) { for (const s of [1, -1]) G.enemies.push(makeEnemy(d.moves.summon, clamp(p.x + s * 520, 60, RW - 60), rand(CFG.floorTop + 20, CFG.floorBot - 10))); toIdle(e); } break;
  }
  if (e.state !== 'leap') physicsE(e, dt);
}
function think(e, d, dx, dy, adx, dt, alive, enr) {
  if (d.ai === 'shield') { const want = dx >= 0 ? 1 : -1; if (want !== e.face) { e.turnT = (e.turnT || 0) + dt; if (e.turnT >= d.turn) { e.face = want; e.turnT = 0; } } else e.turnT = 0; }
  else e.face = dx >= 0 ? 1 : -1;
  if (!alive) { e.vx = 0; return; }
  if (d.ai === 'gob') {
    if (adx < d.reach && Math.abs(dy) < 18) {
      e.vx = 0;
      if (e.atkCd <= 0 && attackers() < 2) { e.state = 'wind'; e.st = 0; e.atkCd = 1.3 + Math.random() * 1.2; }
    } else walkTo(e, G.p.x - Math.sign(dx) * 62, G.p.y, d.speed, dt);
  } else if (d.ai === 'shield') {
    if (adx < d.reach && Math.abs(dy) < 18 && Math.sign(dx) === e.face) {
      e.vx = 0;
      if (e.atkCd <= 0) { e.state = 'wind'; e.st = 0; e.atkCd = 1.6 + Math.random(); }
    } else walkTo(e, G.p.x - Math.sign(dx) * 56, G.p.y, d.speed, dt);
  } else if (d.ai === 'boar') {
    if (e.atkCd <= 0 && adx > 110 && adx < 640 && Math.abs(dy) < 24) { e.state = 'prep'; e.st = 0; e.vx = 0; e.atkCd = 2.6 + Math.random(); return; }
    walkTo(e, clamp(G.p.x - Math.sign(dx) * 280, 40, RW - 40), G.p.y, d.speed, dt);
  } else if (d.ai === 'sling' || d.ai === 'mage') {
    const want = clamp(G.p.x - Math.sign(dx) * d.keep, 40, RW - 40);
    if (Math.abs(e.x - want) > 40 || Math.abs(dy) > 14) walkTo(e, want, G.p.y, d.speed, dt); else e.vx = 0;
    if (e.atkCd <= 0 && Math.abs(dy) < 40 && adx < 560) { e.state = 'wind'; e.st = 0; e.atkCd = 2.2 + Math.random(); }
  } else {
    if (!e.summoned && e.hp < e.maxHp * .55) { e.summoned = true; e.state = 'roar'; e.st = 0; G.shake = 9; sfx('roar'); return; }
    if (e.atkCd <= 0) {
      if (adx < d.reach && Math.abs(dy) < 40) { e.state = 'wind'; e.st = 0; e.atkCd = enr ? .9 : 1.5; return; }
      if (d.moves.shock && adx > 140 && Math.random() < .02) { e.state = 'shockPrep'; e.st = 0; e.atkCd = enr ? 1.3 : 2.2; sfx('charge'); return; }
      if (d.moves.charge && adx > 200 && Math.abs(dy) < 28 && Math.random() < .025) { e.state = 'prep'; e.st = 0; e.vx = 0; e.atkCd = enr ? 1.4 : 2.4; return; }
      if (d.moves.leap && Math.random() < (adx > 220 ? .02 : .008)) { e.state = 'slamPrep'; e.st = 0; e.atkCd = enr ? 1.4 : 2.2; return; }
    }
    walkTo(e, G.p.x - Math.sign(dx) * 110, G.p.y, d.speed * (enr ? 1.45 : 1), dt);
  }
}
// 서 있는 적끼리 완전히 겹치지 않게 살짝 밀어낸다
function separate(dt) {
  const L = G.enemies.filter(e => !e.dead && e.z <= 0 && !['leap', 'charge', 'air'].includes(e.state));
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j], dx = b.x - a.x, dy = b.y - a.y;
    if (Math.abs(dx) > 34 || Math.abs(dy) > 14) continue;
    const sx = (dx || (i % 2 ? 1 : -1)) > 0 ? 1 : -1, sy = (dy || (j % 2 ? 1 : -1)) > 0 ? 1 : -1, k = 90 * dt;
    a.x -= sx * k; b.x += sx * k; a.y -= sy * k * .5; b.y += sy * k * .5;
    for (const e of [a, b]) { e.x = clamp(e.x, 20, RW - 20); e.y = clamp(e.y, CFG.floorTop, CFG.floorBot); }
  }
}
// 적이 던지는 것: 돌 · 화살은 곧게, 폭탄은 포물선으로 날아가 떨어진 자리에서 터진다
function throwProj(e, d) {
  const p = G.p, x = e.x + e.face * 22;
  if (d.proj === 'bomb') {
    const vz = 520, T = 2 * vz / CFG.gravity + .05, tx = clamp(p.x + p.vx * .3, x - 520, x + 520);
    G.projs.push({ own: 'e', kind: 'bomb', x, y: e.y, z: 40, vx: (tx - x) / T, vy: (p.y - e.y) / T, vz, life: 3, dmg: d.dmg, rot: 0 });
  } else if (d.proj === 'arrow') G.projs.push({ own: 'e', kind: 'arrow', x, y: e.y, z: 46, vx: e.face * 640, life: 1.4, dmg: d.dmg, rot: 0 });
  else G.projs.push({ own: 'e', x, y: e.y, z: 40, vx: e.face * 380, life: 1.6, dmg: d.dmg, rot: 0 });
}
// 바닥 위험 지역: 빨간 원이 delay 동안 보인 뒤 터진다 (폭탄 · 마법진 · 낙석)
function castZone(x, y, r, delay, dmg, kind) {
  G.zones.push({ x: clamp(x, 30, RW - 30), y: clamp(y, CFG.floorTop, CFG.floorBot), r, delay, t: 0, dmg, kind });
}
function updateZones(dt) {
  const p = G.p;
  for (const z of G.zones) {
    z.t += dt;
    if (!z.done && z.t >= z.delay) {
      z.done = true; G.shake = Math.max(G.shake, z.kind === 'rock' ? 5 : 4); sfx(z.kind === 'magic' ? 'flash' : 'heavy');
      sparks(z.x, z.y - 10, 1, true, z.kind === 'magic' ? '#c58cff' : '#ffb04a'); dust(z.x, z.y, 8);
      const dx = (p.x - z.x) / z.r, dy = (p.y - z.y) / (z.r * .45);
      if (dx * dx + dy * dy < 1 && p.z < 60) hurtPlayer(z.dmg, Math.sign(p.x - z.x) || 1, true);
    }
  }
  G.zones = G.zones.filter(z => z.t < z.delay + .35);
}
// 보스 땅치기: 바닥을 타고 가는 충격파 (+ 골렘 왕은 낙석)
function bossShock(e, d) {
  G.shake = Math.max(G.shake, 10); sfx('heavy'); sfx('thud'); dust(e.x, e.y, 16);
  const dirs = d.moves.shock === 'both' ? [1, -1] : [e.face];
  for (const s of dirs) G.projs.push({ own: 'e', kind: 'wave', fx: d.moves.shock === 'both' ? 'e_shock' : 'e_wave', x: e.x + s * 50, y: e.y, z: 0, vx: s * 470, life: 2.2, dmg: Math.round(d.dmg * .8), rot: 0 });
  for (let i = 0; i < (d.moves.rockfall || 0); i++) {
    const x = i ? G.p.x + rand(-240, 240) : G.p.x, y = i ? rand(CFG.floorTop + 10, CFG.floorBot - 10) : G.p.y;
    castZone(x, y, 50, .9 + i * .18, Math.round(d.dmg * .7), 'rock');
  }
}
function physicsE(e, dt) {
  e.x += e.vx * dt;
  if (e.z > 0 || e.vz > 0) {
    e.vz -= CFG.gravity * (e.state === 'air' ? 1 + Math.max(0, e.jug - 5) * .12 : 1) * dt; e.z += e.vz * dt;
    if (e.z <= 0) {
      e.z = 0;
      if (e.dead) { e.vz = 0; e.vx *= .3; dust(e.x, e.y, 6); }
      else if (e.state === 'air') {
        if (!e.bounced && e.vz < -400) { e.vz = -e.vz * .35; e.z = .1; e.bounced = true; e.vx *= .6; sfx('thud'); G.shake = Math.max(G.shake, 2); dust(e.x, e.y, 6); }
        else { e.vz = 0; e.state = 'down'; e.st = 0; e.jug = 0; e.jugMsg = false; e.downHits = 0; e.vx *= .4; }
      } else e.vz = 0;
    }
  }
  if (e.dead && e.z <= 0) e.vx *= Math.exp(-6 * dt);
  e.x = clamp(e.x, 20, RW - 20); e.y = clamp(e.y, CFG.floorTop, CFG.floorBot);
}

/* ───────── 투사체 · 효과 ───────── */
function updateProjs(dt) {
  for (const pr of G.projs) {
    if (pr.delay > 0) { pr.delay -= dt; continue; }
    pr.x += pr.vx * dt; pr.life -= dt;
    if (pr.kind === 'up') { pr.z += pr.vz * dt; continue; }
    if (pr.kind === 'fall') {
      pr.z += pr.vz * dt;
      if (pr.z <= 0) {
        pr.life = 0; dust(pr.x, pr.y, 1); G.stuck.push({ x: pr.x, y: pr.y, f: Math.sign(pr.vx) || 1, t: 0 });
        for (const e of G.enemies) {
          if (e.dead) continue;
          const r = ETYPES[e.t].r;
          if (Math.abs(e.x - pr.x) < 30 + Math.max(0, r - 1) * 40 && Math.abs(e.y - pr.y) < 30 * (r > 1 ? 1.5 : 1) && e.z < 120) hitEnemy(e, pr.m, Math.sign(pr.vx) || 1, pr.mul);
        }
      }
      continue;
    }
    if (pr.own === 'p') {
      for (const e of G.enemies) {
        if (e.dead || pr.hit.has(e) || pr.life <= 0) continue;
        const r = ETYPES[e.t].r;
        if (Math.abs(e.x - pr.x) < 26 + Math.max(0, r - 1) * 40 && Math.abs(e.y - pr.y) < 34 * (r > 1 ? 1.5 : 1) && e.z < 130) {
          pr.hit.add(e); hitEnemy(e, pr.m, Math.sign(pr.vx), pr.mul);
          if (!pr.pierce) pr.life = 0;
        }
      }
    } else {
      pr.rot += dt * 14;
      const p = G.p;
      if (pr.kind === 'bomb') {
        pr.y += pr.vy * dt; pr.vz -= CFG.gravity * dt; pr.z += pr.vz * dt;
        if (pr.z <= 0) { pr.life = 0; castZone(pr.x, pr.y, 70, .45, pr.dmg, 'bomb'); }
        continue;
      }
      if (pr.kind === 'wave') { if (Math.random() < .5) dust(pr.x, pr.y, 1); if (Math.abs(p.x - pr.x) < 28 && Math.abs(p.y - pr.y) < CFG.depthTol * 1.6 && p.z < 28 && hurtPlayer(pr.dmg, Math.sign(pr.vx), true)) pr.life = 0; continue; }
      if (Math.abs(p.x - pr.x) < 22 && Math.abs(p.y - pr.y) < CFG.depthTol && p.z < 55 && hurtPlayer(pr.dmg, Math.sign(pr.vx), false)) pr.life = 0;
    }
  }
  G.projs = G.projs.filter(q => q.life > 0 && q.x > -60 && q.x < RW + 60);
}
function sparks(x, y, dir, big, col) {
  G.fx.push({ k: 'burst', wx: x, wy: y, t: 0, dur: big ? .12 : .08, big });
  const n = big ? 14 : 8;
  for (let i = 0; i < n; i++) {
    const a = (Math.random() - .5) * Math.PI * 1.3 + (dir > 0 ? 0 : Math.PI), sp = rand(220, big ? 680 : 460);
    G.parts.push({ wx: x, wy: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(.12, .25), max: .25, c: col || (big ? '#ffcf6a' : '#fff6d8'), len: big ? 18 : 12 });
  }
}
function dust(x, y, n) { for (let i = 0; i < n; i++) G.parts.push({ wx: x + rand(-20, 20), wy: y - rand(0, 6), vx: rand(-90, 90), vy: rand(-60, -10), life: rand(.3, .5), max: .5, c: 'rgba(170,160,130,.6)', puff: rand(4, 9) }); }
function updateFx(dt) {
  for (const f of G.fx) f.t += dt;
  G.fx = G.fx.filter(f => f.t < f.dur);
  for (const q of G.parts) { q.wx += q.vx * dt; q.wy += q.vy * dt; q.vx *= Math.exp(-4 * dt); q.vy *= Math.exp(-4 * dt); q.life -= dt; }
  G.parts = G.parts.filter(q => q.life > 0);
  for (const s of G.stuck) s.t += dt; G.stuck = G.stuck.filter(s => s.t < 1);
  for (const n of G.nums) n.t += dt;
  G.nums = G.nums.filter(n => n.t < .9);
}

/* ───────── 한 프레임 진행 ───────── */
function step(dt) {
  if (pressed.has('restart')) { newGame(); return; }
  if (G.mode !== 'play' && G.endT > 1 && (pressed.has('start') || pressed.has('atk'))) { goTown(); return; }
  G.shake = Math.max(0, G.shake - dt * 30); G.flashRed = Math.max(0, G.flashRed - dt * 2.5);
  G.comboPop = Math.max(0, G.comboPop - dt * 5); G.denyT = Math.max(0, G.denyT - dt);
  bufferInput(dt);
  if (G.trans) {
    G.trans.t += dt;
    if (G.trans.t >= .22 && !G.trans.done) { G.trans.done = true; enterRoom(G.trans.to, G.trans.via); }
    if (G.trans.t >= .44) G.trans = null;
    return;
  }
  if (G.hitstop > 0) { G.hitstop -= dt; for (const e of G.enemies) e.jit = Math.max(0, (e.jit || 0) - dt); G.p.jit = Math.max(0, G.p.jit - dt); return; }
  for (const e of G.enemies) e.jit = 0; G.p.jit = 0;
  G.jdFlash = Math.max(0, G.jdFlash - dt);
  if (G.awk) { updateAwk(dt); if (G.awk && G.awk.t < AWK_CUT) { updateFx(dt); return; } }
  if (G.mode === 'play') G.playT += dt; else G.endT += dt;
  updatePlayer(dt);
  for (const e of G.enemies.slice()) updateEnemy(e, dt);
  separate(dt);
  updateProjs(dt); updateZones(dt); updateFx(dt); updateItems(dt);
  if (G.combo > 0) { G.comboT -= dt; if (G.comboT <= 0) G.combo = 0; }
  G.enemies = G.enemies.filter(e => !(e.dead && e.deadT > 1.4));
  if (G.waveBanner > 0) G.waveBanner -= dt;
  if (G.msgT > 0) G.msgT -= dt;
  if (G.tipT > 0) G.tipT -= dt;
  else if (G.tipQ && G.tipQ.length) { G.tip = G.tipQ.shift(); G.tipT = 3.5; }
  G.doorLock = Math.max(0, G.doorLock - dt);
  if (G.mode === 'play' && !G.room.cleared && G.enemies.every(e => e.dead)) {
    if (G.gap < 0) G.gap = G.room.boss ? 1.8 : .5;
    G.gap -= dt;
    if (G.gap <= 0) {
      G.gap = -1; G.room.cleared = true;
      if (G.room.boss) finish();
      else { sfx('open'); G.msg = '문이 열렸다'; G.msgT = 1.6; }
    }
  }
  if (G.mode === 'play') tryDoors();
  const target = clamp(G.p.x - W / 2, 0, RW - W);
  G.camX += (target - G.camX) * Math.min(1, dt * 7);
}

