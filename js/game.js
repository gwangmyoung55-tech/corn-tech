// 던전 브레이커 — 게임 규칙: 방 · 플레이어 · 타격 · 몬스터 · 투사체 · 한 프레임 진행
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요.
/* ───────── 게임 상태 ───────── */
let scene = 'title', G = null;
// dg: 전직 체험 방 · 전직 시험 (JOB_DG). 없으면 마을에서 고른 던전
function newGame(dg) {
  if (G && scene === 'game') bank();
  DUNGEON = dg || DUNGEONS[TOWN.dg]; DIFF = dg ? DIFFS[0] : DIFFS[TOWN.diff]; if (realRun()) JOB_TRY = '';
  scene = 'game'; paused = false; useSlot(SAVE.cur); G = null;
  // 장비 능력치는 여기서 한 번만 계산해서 이번 판 내내 쓴다
  const gs = gearStats(slot()), P0 = CFG.player;
  P0.hp = Math.round(P0.hp * hpMul()); P0.mp = Math.round(P0.mp + gs.mp); P0.mpRegen *= 1 + gs.mpr / 100; P0.speed *= (1 + gs.spd / 100) * (1 + enSum(slot()).spd / 100); if ((gs.sets.gale || 0) >= 2) P0.dodgeCd *= .8; if ((gs.sets.hunt || 0) >= 2) P0.dodgeCd *= .85; if (gs.ux.includes('fleet')) P0.dodgeCd *= MY.fleet; if (jobIs('heavy')) P0.speed *= .92;
  const pet0 = petOf(slot());   // 이번 판 내내 이 펫 (pet.js)
  G = { pet: pet0, mode: 'play', banked: false, playT: 0, endT: 0, gap: -1, waveBanner: 0, bannerText: '', enemies: [], projs: [], fx: [], nums: [], parts: [], items: [], stuck: [], zones: [], pz: [], echo: [], efx: [],
        hitstop: 0, shake: 0, camX: 0, slowT: 0, jdFlash: 0, awk: null, awkFx: [], combo: 0, comboT: 0, maxCombo: 0, comboPop: 0, hitsTaken: 0, flashRed: 0, denyK: null, denyT: 0, result: null,
        rooms: (DUNGEON.special === 'tower' ? [{ id: 't0', gx: TOWER_FROM - 1, gy: 0, w: 1300, foes: [], towerNext: true }] : DUNGEON.special ? DUNGEON.rooms.map(r => ({ ...r })) : DAILY_NEXT ? withSeed(DAILY_NEXT.seed, () => genRooms(DUNGEON)) : genRooms(DUNGEON)).map(r => ({ ...r, cleared: false, visited: false })), room: null, trans: null, doorLock: 0, gold: 0, msg: '', msgT: 0, gs, loot: [], ens: enSum(slot()) };
  G.p = { x: 200, y: DOOR_Y, z: 0, vx: 0, vy: 0, vz: 0, face: 1, state: 'idle', st: 0, move: null, mt: 0, hitSet: new Set(), nextQ: false, fired: 0, actIdx: -1, chargeT: 0, chargeKey: null, parried: false, iframe: false,
          hp: CFG.player.hp, mp: CFG.player.mp, inv: 0, cds: { A: 0, S: 0, D: 0, F: 0 }, dodgeCd: 0, airUsed: false, stunT: 0, running: 0, jit: 0,
          bufAtk: 0, bufSk: null, bufSkT: 0, bufJump: 0, bufDodge: 0, dmgMul: 1, cdMax: { A: 1, S: 1, D: 1, F: 1 }, potCd: 0, awk: 0, jd: 0, jdUsed: false,
          chain: 0, hitAny: false, tpN: 0, tpHit: null, tpDone: false, ammo: XB_AMMO, reloadT: 0, powerAmmo: 0, lastShot: 0 };
  G.traps = []; G.habit = newHabit(); G.rsh = 0;   // 균열: 버릇 기록 · 이번 판 조각
  if (DAILY_NEXT) G.daily = { day: DAILY_NEXT.day, rules: DAILY_NEXT.rules.slice() };   // 오늘의 던전 (quest.js)
  // 출정 주문서: 던전 · 탑에 들어갈 때 다 써요 (체험 · 시험은 안 씀)
  { const sl = slot(); G.scr = {}; if (realRun()) { G.scr = { ...sl.scr }; sl.scr = {}; writeSave(); } }
  if (DUNGEON.special === 'tower') G.tower = { f: TOWER_FROM - 1, start: TOWER_FROM, rule: '', ess: 0, best0: slot().tower || 0 };
  memBegin(); voidBegin();   // 기억의 균열 (memory.js) · 공허의 틈 (void.js)
  mathBegin();   // 봉인 상자 · 보스방 문제 (mathui.js)
  enterRoom(G.rooms[0], null);
  G.bannerText = DIFF.id === 'n' ? DUNGEON.name : `${DUNGEON.name} · ${DIFF.name}`; G.waveBanner = 1.8;
  if (DUNGEON.special) { G.bannerText = `${DUNGEON.name} · ${jobName()}`; G.dmgLog = []; G.dojoT = 0; }
  if (DUNGEON.special === 'dojo') G.tipQ = ['C 키로 두 갈래를 바꿔 써 볼 수 있어요 · P → Enter로 마을'];
  if (G.daily) { G.bannerText = `오늘의 던전 · ${DUNGEON.name}`; G.waveBanner = 2.2; G.tipQ = [`오늘의 규칙 — ${G.daily.rules.map(k => `${DRULES[k].n}(${DRULES[k].d})`).join(' · ')}`]; }
  if (G.mem) memBanner();
  if (G.void) { G.bannerText = '공허의 틈'; G.waveBanner = 1.6; G.tipQ = ['바닥이 하얗게 빛나면 곧 지워져요 — 비켜서거나 뛰어요']; }
  if (G.tower) { towerBanner(); G.tipQ = ['도전의 탑 — 층을 깰 때마다 정수 · 골드를 받아요 · P → Enter로 언제든 마을로 (얻은 건 그대로)']; }
  duelBegin();   // 결투장 (duel.js)
  if (!storyEnter(tutStart)) tutStart();   // 처음 들어가면 이야기 (story.js) → 끝나면 조작 안내 (tut.js)
}
// 같은 곳에서 다시 (R)
const replay = () => G && G.void ? startVoid() : G && G.mem ? startMemory(G.mem.id) : G && G.tower ? startTower(G.tower.start) : G && G.daily ? startDaily() : newGame(DUNGEON && DUNGEON.special ? DUNGEON : undefined);
/* ───────── 전직: 체험 방 · 시험 ───────── */
function dojoSwap() {
  const bs = JOBS[CH.id], i = bs.findIndex(b => b.id === JOB_TRY), nb = bs[(i + 1) % bs.length], p = G.p;
  JOB_TRY = nb.id; refreshMoves(); for (const k in p.cds) p.cds[k] = 0; p.mp = CFG.player.mp; p.awk = 100; G.dmgLog = [];
  if (['move'].includes(p.state)) { p.state = 'idle'; p.move = null; }
  G.bannerText = `${DUNGEON.name} · ${nb.name}`; G.waveBanner = 1.4; sfx('charge');
}
const DOJO_FOES = ['gob', 'shield', 'sling', 'knight', 'boar', 'frostgob'];
function updateDojo(dt) {
  const p = G.p; p.hp = CFG.player.hp; if (p.mp < CFG.player.mp * .3) p.mp = CFG.player.mp * .3;   // 체험 방에선 안 죽고 MP도 바닥나지 않아요
  if (pressed.has('char')) dojoSwap();
  if (!G.enemies.some(e => !e.dead && !ETYPES[e.t].dummy)) {
    G.dojoT += dt;
    if (G.dojoT > 2) { G.dojoT = 0; for (let i = 0; i < 3; i++) { const t = DOJO_FOES[Math.floor(Math.random() * DOJO_FOES.length)], e = makeEnemy(t, p.x < RW / 2 ? RW - 120 - i * 90 : 120 + i * 90, rand(CFG.floorTop + 20, CFG.floorBot - 10)); e.atkCd = 2.5 + i; G.enemies.push(e); } }
  }
  for (const e of G.enemies) if (ETYPES[e.t].dummy) {
    if (e.hx === undefined) e.hx = e.x;
    if (G.playT - (e.lastHit || 0) > 3) { e.hp = e.maxHp; if (e.state === 'idle') e.x += (e.hx - e.x) * Math.min(1, dt * 2); }
  }
  const now = G.playT; G.dmgLog = G.dmgLog.filter(([t]) => now - t < 5);
}
const dojoDps = () => { const L = G.dmgLog || []; if (!L.length) return 0; return Math.round(L.reduce((a, [, d]) => a + d, 0) / Math.max(1, Math.min(5, G.playT - L[0][0] + .5))); };
function finishExam() {
  G.mode = 'clear'; G.endT = 0; const sl = slot(), b = jobOf(CH.id, JOB_TRY || sl.job) || JOBS[CH.id][0];
  const was = sl.job; sl.job = b.id; JOB_TRY = ''; refreshMoves(); writeSave(); openJobCards(was, b.id, .9);   // 「전직 완료」를 잠깐 보여 주고 카드 장면으로
  G.result = { job: b }; sfx('clear'); sfx('roar'); voice('job'); bank();
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; G.parts.push({ wx: G.p.x, wy: G.p.y - 50, vx: Math.cos(a) * 520, vy: Math.sin(a) * 380, life: .8, max: .8, c: b.color, len: 18 }); }
  const p = G.p; if (!['dead', 'down'].includes(p.state)) { p.state = 'victory'; p.st = 0; p.move = null; p.vx = 0; p.vz = Math.min(p.vz, 0); }
}
/* ───────── 무작위 지도: 판마다 방 배치 · 순서가 바뀌고, 보스방은 가장 먼 막다른 방 ───────── */
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// 방 그림판 좌우 뒤집기: 적 자리 · 빙판 · 용암도 함께
const flipRange = (L, w) => L && L.map(([x0, x1, ...rest]) => [w - x1, w - x0, ...rest]);
const flipRoom = r => ({ ...r, foes: r.foes.map(([t, x, el]) => [t, r.w - x, el]), ice: flipRange(r.ice, r.w), lava: flipRange(r.lava, r.w), water: flipRange(r.water, r.w), current: r.current && r.current.map(([x0, x1, dir, k]) => [r.w - x1, r.w - x0, -dir, k]) });
function genCells(n) {
  const key = c => c.x + ',' + c.y;
  for (let tries = 0; tries < 200; tries++) {
    const cells = [{ x: 0, y: Math.floor(Math.random() * MAP_H) }], at = new Set([key(cells[0])]);
    for (let g = 0; cells.length < n && g < 500; g++) {
      const c = cells[Math.floor(Math.random() * cells.length)], [dx, dy] = [[1, 0], [1, 0], [0, 1], [0, -1], [-1, 0]][Math.floor(Math.random() * 5)], q = { x: c.x + dx, y: c.y + dy };
      if (q.x < 0 || q.y < 0 || q.x >= MAP_W || q.y >= MAP_H || at.has(key(q))) continue;
      cells.push(q); at.add(key(q));
    }
    if (cells.length < n) continue;
    const nb = c => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: c.x + dx, y: c.y + dy })).filter(q => at.has(key(q)));
    const dist = new Map([[key(cells[0]), 0]]), Q = [cells[0]];
    while (Q.length) { const c = Q.shift(); for (const q of nb(c)) if (!dist.has(key(q))) { dist.set(key(q), dist.get(key(c)) + 1); Q.push(cells.find(o => key(o) === key(q))); } }
    // 보스방: 문이 하나뿐인 막다른 방 중 가장 먼 곳 (시작에서 3칸 이상)
    const leaves = cells.slice(1).filter(c => nb(c).length === 1).sort((a, b) => dist.get(key(b)) - dist.get(key(a)));
    if (!leaves.length || dist.get(key(leaves[0])) < 3) continue;
    const boss = leaves[0]; return { start: cells[0], boss, rest: cells.filter(c => c !== cells[0] && c !== boss) };
  }
  return null;
}
function genRooms(D) {
  if (isRift()) D = { ...D, rooms: D.rooms.map(r => ({ ...r, foes: r.foes.map(f => [riftId(f[0]), ...f.slice(1)]) })) };   // 균열: 같은 방 · 균열 몬스터 (rift.js)
  const tpl = D.rooms.filter(r => !r.boss), bossT = D.rooms.find(r => r.boss), n = DIFF.rooms;
  const L = genCells(n + 1); if (!L) return D.rooms.map(r => ({ ...r }));
  // 첫 방은 늘 1번 방(쉬운 방), 나머지는 섞고, 모자라면 뒤집어서 한 번 더 써요
  const pool = shuffle(tpl.slice(1)), list = [tpl[0], ...pool];
  for (let i = 0; list.length < n; i++) list.push({ ...flipRoom(pool[i % pool.length]), id: pool[i % pool.length].id + 'b' });
  const cells = [L.start, ...shuffle(L.rest)];
  const rooms = list.slice(0, n).map((t, i) => { let r = i > 0 && Math.random() < .5 ? { ...flipRoom(t), id: t.id } : { ...t }; return { ...r, gx: cells[i].x, gy: cells[i].y }; });
  rooms.push({ ...bossT, gx: L.boss.x, gy: L.boss.y });
  // 난이도: 적 더 넣기 · 정예 정하기
  const pick = a => a[Math.floor(Math.random() * a.length)], [eP, eP2, eN] = DIFF.elite;
  const affixes = () => isRift() ? riftAffixes() : shuffle(Object.keys(AFFIX)).slice(0, eN);
  for (const r of rooms) {
    if (r.boss) {
      r.foes = r.foes.slice();
      for (let i = 0; i < DIFF.bossGuard; i++) r.foes.push([pick(tpl.flatMap(t => t.foes.map(f => f[0]))), 600 + i * 200, affixes()]);
      continue;
    }
    { const dr = DAILY_NEXT ? DAILY_NEXT.rules : []; decorateRoom(r, dr.includes('horde') ? Math.ceil(r.foes.length * .5) : 0, dr.includes('elite') ? 1 : 0); }
  }
  return rooms;
}
// 난이도대로 적을 더 넣고 정예를 정한다 (more: 더 넣을 적 수 · moreElite: 정예 하나 더)
function decorateRoom(r, more = 0, moreElite = 0) {
  const pick = a => a[Math.floor(Math.random() * a.length)], [eP, eP2, eN] = DIFF.elite, affixes = () => isRift() ? riftAffixes() : shuffle(Object.keys(AFFIX)).slice(0, eN);
  const types = r.foes.map(f => f[0]), foes = r.foes.map(f => [f[0], f[1]]);
  for (let i = 0; i < DIFF.extra + more; i++) foes.push([pick(types), Math.round(rand(260, r.w - 160))]);
  const ne = Math.min(foes.length, (Math.random() < eP ? 1 : 0) + (Math.random() < eP2 ? 1 : 0) + moreElite);
  shuffle(foes.map((f, i) => i)).slice(0, ne).forEach(i => { foes[i] = [foes[i][0], foes[i][1], affixes()]; });
  r.foes = foes;
}
/* ───────── 도전의 탑: 한 층 = 방 하나. 5층마다 보스, 5층씩 던전이 바뀌고 26층부터는 다시 숲부터 더 세게 ───────── */
const TOWER = { id: 'tower', special: 'tower', name: '도전의 탑', boss: 'boss', gold: 1, tint: null, rooms: [] };
const TRULES = TRULES_BASE;
const towerTier = f => Math.floor((f - 1) / 5) % DUNGEONS.length;
// 지금 판의 규칙: 탑 층 규칙 또는 오늘의 던전 규칙 (quest.js)
const ruleOn = k => !!(G && ((G.tower && G.tower.rule === k) || (G.daily && G.daily.rules.includes(k))));
const towerRule = ruleOn;
function towerDiff(f) {
  const k = f - 1;
  return { id: 't', name: f + '층', hp: 1.15 + .1 * k, dmg: 1.1 + .06 * k, spd: Math.min(1.8, 1.05 + .025 * k), gold: 1 + .06 * k, col: '#c89cff', rooms: 1,
    extra: 1 + Math.floor(f / 5), elite: [f < 2 ? 0 : Math.min(1, .35 + .04 * f), f < 7 ? 0 : Math.min(.9, .2 + .03 * f), f >= 12 ? 2 : 1, 2.4 + .04 * f], bossGuard: f >= 15 ? 2 : f >= 5 ? 1 : 0 };
}
// from: 몇 층부터 오를지 (이어 오르기 = 최고 기록 다음 층)
let TOWER_FROM = 1;
function startTower(from = TOWER_FROM) { TOWER_FROM = Math.max(1, from | 0); TOWN.dg = 0; newGame(TOWER); }
// 다음 층 방을 만든다 (빈 방 r에 채워 넣고, 그 오른쪽에 다음 층 자리를 둔다)
function towerFloor(r) {
  const T = G.tower, f = ++T.f, D = DUNGEONS[towerTier(f)], boss = f % 5 === 0;
  DUNGEON = { ...D, special: 'tower', name: '도전의 탑' }; DIFF = towerDiff(f);
  const tpl = boss ? D.rooms.find(q => q.boss) : D.rooms.filter(q => !q.boss)[Math.floor(Math.random() * (D.rooms.length - 1))];
  const base = !boss && Math.random() < .5 ? flipRoom(tpl) : { ...tpl };
  T.rule = !boss && f >= 3 && Math.random() < .75 ? shuffle(Object.keys(TRULES))[0] : '';
  Object.assign(r, base, { id: 'f' + f, gx: f - 1, gy: 0, towerNext: false, cleared: false, boss });
  if (boss) { r.foes = r.foes.slice(); for (let i = 0; i < DIFF.bossGuard; i++) { const ty = D.rooms.filter(q => !q.boss).flatMap(q => q.foes.map(x => x[0])); r.foes.push([ty[Math.floor(Math.random() * ty.length)], 600 + i * 200, shuffle(Object.keys(AFFIX)).slice(0, DIFF.elite[2])]); } }
  else decorateRoom(r, T.rule === 'horde' ? Math.ceil(r.foes.length * .5) : 0, T.rule === 'elite' ? 1 : 0);
  G.rooms = [r, { id: 't' + f, gx: f, gy: 0, w: 1300, foes: [], towerNext: true, cleared: false, visited: false }];
  if (f > T.start) towerBanner();
}
function towerBanner() { const T = G.tower, R = TRULES[T.rule]; G.bannerText = `도전의 탑 ${T.f}층${T.f % 5 === 0 ? ' · 보스' : R ? ` · ${R.n}: ${R.d}` : ''}`; G.waveBanner = 2; }
// 층을 깼다: 정수 · 골드, 체력 조금 회복, 최고 기록
function towerClear() {
  const T = G.tower, f = T.f, sl = slot(), p = G.p;
  let ess = Math.round((1 + Math.floor(f / 3) + (f % 5 === 0 ? 5 : 0)) * (hasScr('gain') ? 1.3 : 1)); const gold = Math.round(30 * f * (1 + GS().gold / 100));
  let rec = '';
  if (f > (sl.tower || 0)) { sl.tower = f; rec = '  최고 기록!'; if (f % 5 === 0 && f > T.best0) { ess += 10 + f; rec = `  최고 기록! 보너스 정수 +${10 + f}`; } }
  sl.ess += ess; T.ess += ess; G.gold += gold; writeSave();
  p.hp = Math.min(CFG.player.hp, p.hp + Math.round(CFG.player.hp * .15)); p.mp = Math.min(CFG.player.mp, p.mp + CFG.player.mp * .5);
  G.bannerText = `${f}층 돌파!  정수 +${ess} · ${gold} G${rec}`; G.waveBanner = 2.2;
  G.msg = '오른쪽 문 → 다음 층   ·   P → Enter 마을로'; G.msgT = 4; sfx('clear');
  achCheck(); qEvent('tower');
}
/* ───────── 정예 몬스터 ───────── */
let CUR_E = null;   // 지금 움직이는 적 (정예가 때린 피해 · 흡혈 계산용)
const hasAf = (e, k) => !!(e && e.elite && e.elite.includes(k));
function makeElite(e, affs) {
  e.elite = affs; e.hp = e.maxHp = Math.round(e.maxHp * DIFF.elite[3]); e.atkCd += .6;
  return e;
}
// 정예 속도 배수: 질풍 · 광폭(체력 절반 아래)
const eSpd = e => (e.slowT > 0 ? SLOW_K : 1) * (hasAf(e, 'swift') ? 1.35 : 1) * (e.raged ? 1.3 : 1) * (towerRule('swift') ? 1.3 : 1) * (e.cmdK || 1) * waterEK(e);
function updateElite(e, dt) {
  if (hasAf(e, 'regen') && G.playT - (e.lastHit || 0) > 2 && e.hp < e.maxHp) { e.hp = Math.min(e.maxHp, e.hp + e.maxHp * .05 * dt); e.regenT = (e.regenT || 0) + dt; }
  if (e.elite.some(k => RAFFIX[k])) riftElite(e, dt);   // 균열 정예 특성 (brain.js)
  if (hasAf(e, 'rage') && !e.raged && e.hp < e.maxHp * .5) { e.raged = true; G.nums.push({ wx: e.x, wy: e.y - 120 * ETYPES[e.t].r, v: '광폭!', t: 0, c: '#ff5a3a', small: true }); sfx('roar'); }
}
const roomAt = (gx, gy) => G.rooms.find(r => r.gx === gx && r.gy === gy);
function doorsOf(r) { return { L: roomAt(r.gx - 1, r.gy), R: roomAt(r.gx + 1, r.gy), U: roomAt(r.gx, r.gy - 1), D: roomAt(r.gx, r.gy + 1) }; }
function enterRoom(r, via) {
  const p = G.p;
  if (r.towerNext) towerFloor(r);
  if (G.items) for (const it of G.items) if (it.k === 'gold' && !it.got) G.gold += it.v;
  sweepGear();
  const fresh = !r.visited; G.room = r; RW = r.w; r.visited = true; memRoom(r); voidRoom(r);
  G.ice = (r.ice || []).map(([x0, x1, y0, y1]) => ({ x0, x1, y0: y0 || CFG.floorTop - 6, y1: y1 || CFG.floorBot + 6, life: Infinity, seed: x0 * 7 + x1 })); G.icT = r.icicle ? r.icicle * .8 : 0; p.chillT = 0;
  G.lava = (r.lava || []).map(([x0, x1, y0, y1]) => ({ x0, x1, y0: y0 || CFG.floorTop - 6, y1: y1 || CFG.floorBot + 6, life: Infinity, seed: x0 * 5 + x1 })); G.vtT = r.vent ? r.vent * .8 : 0; p.burnT = 0;
  waterRoom(r);   // 신전 물웅덩이 · 해류 (water.js)
  stormRoom(r);   // 첨탑 돌풍 · 낙뢰 (storm.js)
  G.enemies = []; G.projs = []; G.tw = []; G.sum = []; G.link = null; G.zaps = []; G.sticky = []; G.smoke = []; G.items = []; G.parts = []; G.fx = []; G.nums = []; G.stuck = []; G.zones = []; G.pz = []; G.echo = []; G.efx = []; G.pfx = [];
  if (via === 'R') { p.x = 70; p.y = DOOR_Y; p.face = 1; }
  else if (via === 'L') { p.x = RW - 70; p.y = DOOR_Y; p.face = -1; }
  else if (via === 'U') { p.x = RW / 2; p.y = CFG.floorBot - 8; }
  else if (via === 'D') { p.x = RW / 2; p.y = CFG.floorTop + 8; }
  p.vx = p.vy = p.vz = 0; p.z = 0; p.running = 0; if (['move', 'jump', 'dodge'].includes(p.state)) { p.state = 'idle'; p.move = null; }
  if (!r.cleared) {
    for (const [t, x0, el] of r.foes) {
      let x = x0; if (Math.abs(x - p.x) < 260) x = RW - x0;
      const e = makeEnemy(t, clamp(x, 60, RW - 60), rand(CFG.floorTop + 20, CFG.floorBot - 10)); if (el) makeElite(e, el);
      G.enemies.push(e);
    }
    const ne = G.enemies.filter(e => e.elite).length;
    if (ne && !r.boss) { G.bannerText = ne > 1 ? `정예 몬스터 ${ne}마리!` : `정예 몬스터 — ${G.enemies.find(e => e.elite).elite.map(k => afOf(k).n).join(' · ')}`; G.waveBanner = 1.4; }
    if (ne && !G.seenElite) { G.seenElite = true; (G.tipQ = G.tipQ || []).push('정예 몬스터 — 체력이 많고 특성이 있어요 · 쓰러뜨리면 장비를 꼭 떨궈요'); }
    if (r.boss) { G.bannerText = 'BOSS · ' + ETYPES[isRift() && DUNGEON.rboss || DUNGEON.boss].name; G.waveBanner = 1.8; }
    G.seen = G.seen || new Set();
    G.tipQ = G.tipQ || [];
    if (!DUNGEON.special && !G.daily) for (const [t] of r.foes) if (!G.seen.has(t)) { G.seen.add(t); if (ETIPS[t]) G.tipQ.push(ETIPS[t]); }
  }
  G.doorLock = .5; G.gap = -1; G.msgT = 0;
  petRoom(p, fresh);   // 아기 거북: 새 방 회복 (pet.js)
  mythRoom(p);   // 수호 보호막 · 늦은 효과 비우기 (myth.js)
  if (isRift()) riftRoom();   // 균열 방패 잇기 · 신호 비우기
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
  if (noReward()) return;
  const g = ETYPES[e.t].gold, boss = isBoss(e), n = boss ? 8 : e.elite ? 4 : 1 + (Math.random() < .4 ? 1 : 0), gm = DUNGEON.gold * DIFF.gold * (1 + GS().gold / 100) * voidMul(e.t, 'gold');
  // 장비: 보스는 영웅 이상 확정, 졸개는 난이도마다 7 · 9 · 12%
  // 지옥 보스는 하나 더
  const ng = e.noBox ? 0 : boss ? (diffIdx() >= 2 ? 2 : 1) : e.elite ? (hasU('lucky') ? 2 : 1) : Math.random() < GEAR_DROP_D[diffIdx()] ? 1 : 0;   // 전설 '행운': 정예 장비 2배
  const myth = ng > 0 && Math.random() < mythRoll(e);   // 신화 (2장-2a): 첫 장비가 신화로
  const bk = boss ? 'boss' : e.elite ? 'elite' : 'mob';   // 장비는 상자로 (box.js)
  for (let i = 0; i < ng; i++) { const b = boxRoll(bk, i === 0 && myth ? 5 : rollRarity(dropW(bk)), itemLv()); if (b) G.items.push({ k: 'box', b, x: e.x + i * 30, y: e.y, z: 20, vx: rand(-60, 60), vz: 460, t: 0 }); }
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
      if (it.k === 'box') pickBox(it);
      else if (it.k === 'gold') { G.gold += it.v; G.nums.push({ wx: p.x, wy: p.y - 80, v: '+' + it.v + 'G', t: 0, c: '#ffd84a', small: true }); sfx('coin'); }
      else { p.hp = Math.min(CFG.player.hp, p.hp + it.v); G.nums.push({ wx: p.x, wy: p.y - 80, v: '+' + it.v, t: 0, c: '#7dff8a' }); sfx('potion'); }
    }
  }
  G.items = G.items.filter(it => !it.got);
}
// 상자 줍기: 상자 칸에 쌓고 이름을 띄운다 (등급은 열 때까지 비밀)
function pickBox(it) {
  const p = G.p, B = BOX[it.b.k], big = it.b.k !== 'mob';
  boxAdd(slot(), it.b); G.loot.push(it.b);
  G.nums.push({ wx: p.x, wy: p.y - 100, v: B.n, t: 0, c: B.col, small: !big, big });
  sfx(big ? 'open' : 'coin');
}
// 방을 나가거나 판이 끝날 때 바닥에 남은 상자를 챙긴다
function sweepGear() {
  if (!G || !G.items) return;
  for (const it of G.items) if (it.k === 'box' && !it.got) { it.got = true; boxAdd(slot(), it.b); G.loot.push(it.b); }
}
// 클리어 상자: 랭크가 높을수록 좋은 장비가 잘 나온다
// [일반, 희귀, 영웅, 전설, 세트]
const CHEST_W = { D: [60, 35, 5, 0, 0], C: [60, 35, 5, 0, 0], B: [50, 40, 9.3, 0, .7], A: [30, 48, 18.5, 1.4, 2.1], S: [10, 46, 36.3, 3.5, 4.2], SS: [0, 40, 46, 6.3, 7.7], SSS: [0, 25, 55.4, 9.1, 10.5] };
function makeEnemy(t, x, y) { const d = ETYPES[t], hp = Math.round(d.hp * DIFF.hp * (d.dummy ? 1 : MON.hp) * (!d.dummy && ruleOn('tough') ? 1.4 : 1) * voidMul(t, 'hp')); return { t, x, y, z: 0, vx: 0, vz: 0, face: -1, hp, maxHp: hp, state: 'enter', st: 0, atkCd: .8 + Math.random() * 1.2, flash: 0, jug: 0, bounced: false, yOff: (Math.random() - .5) * 40, inv: 0, stunT: 0, downHits: 0, summoned: !!d.rift, dead: false, deadT: 0, walking: false, hitDone: false, tx: 0, ty: 0, sx: 0, sy: 0, atkType: '', jit: 0 }; }
function finish() {
  if (DUNGEON.special === 'exam') return finishExam();
  G.mode = 'clear'; G.endT = 0;
  const t = G.playT, mc = G.maxCombo, h = G.hitsTaken;
  const s = (t < 180 ? 40 : t < 300 ? 30 : t < 420 ? 20 : 10) + (mc >= 40 ? 35 : mc >= 25 ? 28 : mc >= 15 ? 20 : mc >= 8 ? 12 : 5) + (h === 0 ? 25 : h <= 4 ? 20 : h <= 10 ? 12 : h <= 18 ? 6 : 0);
  const rank = s >= 95 ? 'SSS' : s >= 85 ? 'SS' : s >= 75 ? 'S' : s >= 60 ? 'A' : s >= 45 ? 'B' : s >= 30 ? 'C' : 'D';
  const bonus = Math.round({ SSS: 300, SS: 240, S: 180, A: 120, B: 80, C: 50, D: 30 }[rank] * DUNGEON.gold * (G.mem ? MR.bonus : DIFF.gold));
  const lv0 = slot().lv, xb = Math.round(150 * xpMul() * { SSS: 2, SS: 1.7, S: 1.5, A: 1.3, B: 1.15, C: 1, D: .9 }[rank] * (G.mem ? MR.bonus : 1)); gainXp(xb);
  G.result = { t, mc, h, rank, s, bonus, xp: G.xp, xpBonus: xb, lvUp: slot().lv > lv0 }; sfx('clear'); if (!G.void && (!G.mem || !G.mem.first)) voice('win');
  sweepGear();
  const chest = boxRoll('clear', rollRarity(CHEST_W[rank]), itemLv());
  if (chest) { boxAdd(slot(), chest); G.loot.push(chest); G.result.chest = chest; }
  const sl = slot(), rec = G.mem || G.void ? { c: 2, best: 'SSS' } : dgRec(sl, DUNGEON.id, DIFF.id); sl.clears++; rec.c++; if (G.mem) memFinish(rank); if (G.void) voidFinish(rank);   // 기억은 던전 기록에 안 남겨요
  if (RANKS.indexOf(rank) > RANKS.indexOf(rec.best)) { rec.best = rank; G.result.newBest = true; }
  if (RANKS.indexOf(rank) > RANKS.indexOf(sl.best)) sl.best = rank;
  const nx = DUNGEONS.find(D => D.need === DUNGEON.id); if (nx && rec.c === 1 && DIFF.id === 'n') G.result.unlock = nx.name;
  { const fi = DIFFS.indexOf(DIFF); if (rec.c === 1 && DIFFS[fi + 1] && !isOp(sl) && !lockReason(sl, DUNGEON, fi + 1)) G.result.unlockD = `${DUNGEON.name} ${DIFFS[fi + 1].name}`; }
  if (isRift()) { G.rsh = (G.rsh || 0) + RSH.rank[rank]; G.result.rsh = G.rsh; }   // 균열 조각: 랭크 + 정예 (bank에서 넣어요)
  bank(bonus);
  if (G.daily) dailyFinish(G.result);   // 오늘의 던전 점수 (quest.js)
  recFinish(G.result);   // 최고 콤보 · 안 맞고 · SSS → 업적 (records.js)
  if (voidHold()) return;   // 왕이 쓰러지는 걸 보고 나서 엔딩 · 클리어 화면 (void.js)
  if (memHold()) return;   // 기억을 처음 찾음: 클리어 화면 대신 고요한 기억으로 (memory.js)
  storyBoss();   // 처음 깨면 클리어 화면 전에 이야기 (story.js)
  const p = G.p; if (!['dead', 'down'].includes(p.state)) { p.state = 'victory'; p.st = 0; p.move = null; p.vx = 0; p.vz = Math.min(p.vz, 0); }
}
function gameOver() { if (G.duel) return; G.p.state = 'dead'; G.mode = 'over'; G.endT = 0; voice('die'); bank(); }
// 이번 판에 주운 골드를 캐릭터 지갑에 넣는다 (한 판에 한 번만)
function bank(bonus = 0) {
  if (!G || G.banked) return; G.banked = true; sweepGear();
  slot().gold += Math.round((G.gold + bonus) * (hasScr('gain') ? 1.3 : 1)); if (G.rsh) slot().rsh += G.rsh; writeSave();   // 풍요의 주문서: 골드 +30%
}

/* ───────── 플레이어 ───────── */
function bufferInput(dt) {
  const p = G.p, m = p.state === 'move' && p.move ? MOVES[p.move] : null;
  p.bufAtk = pressed.has('atk') ? .2 : Math.max(0, p.bufAtk - dt);
  // 기술 도중 미리 누른 입력은 끊을 수 있는 순간까지 기다려 준다
  for (const k of ['A', 'S', 'D', 'F']) if (pressed.has(k)) { p.bufSk = k; p.bufSkT = .35; }
  if (p.bufSkT > 0) { if (!(m && p.mt < cancelAt(m))) p.bufSkT -= dt; } else p.bufSk = null;
  p.bufJump = pressed.has('jump') ? .12 : m && m.jc && p.mt < m.lastAct ? p.bufJump : Math.max(0, p.bufJump - dt);
  p.bufDodge = pressed.has('dodge') ? .15 : m && !m.air && p.mt < m.act[0] ? p.bufDodge : Math.max(0, p.bufDodge - dt);
}
/* ───────── 잡기: 적에게 바짝 붙어 앞(→ 또는 ←)을 누른 채 Z ───────── */
// hold: 붙잡고 있는 시간 · end: 동작 전체 · row: 던질 때 쓰는 그림 줄
const GRAB = {
  aren:  { name: '잡아 던지기', hold: .3,  end: .72, row: 's3',       dmg: 34, aoe: 22, seq: [[0, 0], [.08, 1], [.18, 2], [.26, 3], [.3, 4], [.42, 5], [.6, 6]] },  // 들어 올려 등 뒤로 내던짐 → 떨어진 자리 둘레까지 띄움
  mujin: { name: '업어치기',   hold: .26, end: .66, row: 'atk3',     dmg: 30, cut: 16, seq: [[0, 0], [.06, 1], [.13, 2], [.2, 3], [.26, 4], [.4, 5], [.55, 6]] },  // 어깨 너머로 메쳐 띄움 → 늦게 베인 자국
  serin: { name: '걷어차기',   hold: .14, end: .62, row: 'backstep', dmg: 16, arrow: 12, seq: [[0, 0], [.05, 1], [.12, 2], [.19, 3], [.24, 4], [.32, 5], [.46, 6]] } // 걷어차 띄워 보내고 뒤로 뛰며 두 발
};
const GRAB_CD = 1.2;
const GRAB_M = (dmg, o) => ({ dmg, kb: 200, stun: .5, stop: .08, shake: 6, heavy: true, pierceGuard: true, ...o });
// 잡을 수 있는 적: 바로 앞, 같은 줄, 서 있는 적 (보스는 무력화된 동안만)
function grabTarget(p) {
  let best = null, bd = 1e9;
  for (const e of G.enemies) {
    if (e.dead || e.z > 2 || e.inv > 0) continue;
    const d = ETYPES[e.t], dx = (e.x - p.x) * p.face, dy = Math.abs(e.y - p.y);
    if (dx < 8 || dx > 54 + Math.max(0, d.r - .8) * 45 || dy > 20) continue;
    if (d.boss ? !(e.brokenT > 0) : ['down', 'getup', 'air', 'held', 'charge', 'leap', 'prep'].includes(e.state)) continue;
    if (dx < bd) { bd = dx; best = e; }
  }
  return best;
}
function startGrab(p, e) {
  const g = GRAB[CH.id];
  p.state = 'grab'; p.st = 0; p.vx = 0; p.vy = 0; p.grabE = e; p.grabDone = false; p.grabShots = null; p.grabCd = GRAB_CD; p.move = null;
  p.inv = Math.max(p.inv, g.end + .05); p.dmgMul = atkMul() * (1 + GS().basic / 100);   // 잡는 동안은 맞지 않는다
  e.state = 'held'; e.st = 0; e.vx = 0; e.vz = 0; e.root = 0;
  G.hitstop = Math.max(G.hitstop, .06); sfx('block');
  G.nums.push({ wx: p.x, wy: p.y - 112, v: g.name, t: 0, c: '#ffe9a8', small: true });
}
function updateGrab(p, dt) {
  const g = GRAB[CH.id], e = p.grabE, f = p.face;
  if (e && !e.dead && e.state === 'held') { // 붙잡은 적: 앞에서 살짝 들려 있다
    const k = Math.min(1, p.st / g.hold); e.x = clamp(p.x + f * (CH.id === 'serin' ? 46 : 40 - 14 * k), 20, RW - 20); e.y = p.y + .1; e.z = CH.id === 'serin' ? 0 : 26 * k; e.face = -f;
  }
  if (!p.grabDone && p.st >= g.hold) { p.grabDone = true; grabRelease(p, g, e); }
  if (p.grabShots) { // 세린: 뒤로 뛰며 쏘기
    p.vx *= Math.exp(-2.5 * dt);
    while (p.grabShots.length && p.st - g.hold >= p.grabShots[0]) {
      p.grabShots.shift();
      G.projs.push({ own: 'p', kind: 'arrow', x: p.x + f * 34, y: p.y, z: p.z + 46, vx: f * 900, vy: 0, life: .6, m: GRAB_M(g.arrow, { kb: 120, heavy: false, shake: 1, stop: .04, stun: .35 }), mul: p.dmgMul, hit: new Set(), pierce: false });
      sfx('shoot');
    }
  }
  if (p.st >= g.end && p.z <= 0) { p.state = 'idle'; p.st = 0; p.grabE = null; p.grabShots = null; }
}
function grabRelease(p, g, e) {
  if (!e || e.dead || e.state !== 'held') return;
  const f = p.face;
  if (CH.id === 'aren') {
    e.state = 'air'; e.st = 0; e.x = clamp(p.x + f * 8, 20, RW - 20); e.z = 70; e.vz = 520; e.vx = -f * 240; e.bounced = false; e.jug = 0;
    e.thrown = { m: GRAB_M(g.dmg, { lift: 300 }), aoe: GRAB_M(g.aoe, { lift: 380, kb: 160 }), mul: p.dmgMul };
    p.face = -f; sfx('swing'); G.shake = Math.max(G.shake, 3);
  } else if (CH.id === 'mujin') {
    e.x = clamp(p.x - f * 62, 20, RW - 20); e.z = 0; e.state = 'hurt'; e.st = 0; e.stunT = .3;
    hitEnemy(e, GRAB_M(g.dmg, { lift: 600, kb: 60, shake: 8, stop: .12 }), -f, p.dmgMul);
    if (!e.dead) G.echo.push({ t: .25, e, dir: -f, mul: p.dmgMul, m: GRAB_M(g.cut, { lift: 0, kb: 40, stop: .06, shake: 4 }), fx: 'cut' });
    dust(e.x, e.y, 12); pxSpawn('land', 0, e.x, e.y + 2, SC * .7); p.face = -f;
  } else {
    e.z = 0; e.state = 'hurt'; e.st = 0; e.stunT = .3;
    hitEnemy(e, GRAB_M(g.dmg, { lift: 380, kb: 380 }), f, p.dmgMul);
    p.vx = -f * 380; p.vz = 420; p.z = .1; p.grabShots = [.12, .26]; sfx('jump');
  }
}
// 내던진 적이 땅에 닿으면: 그 적과 둘레 적이 함께 튀어 오른다
function thrownLand(e) {
  const T = e.thrown; e.thrown = null;
  G.shake = Math.max(G.shake, 9); sfx('thud'); dust(e.x, e.y, 14); pxSpawn('land', 0, e.x, e.y + 2, SC * .75);
  for (const o of G.enemies) if (o !== e && !o.dead && Math.abs(o.x - e.x) < 90 && Math.abs(o.y - e.y) < 40 && o.z < 40) hitEnemy(o, T.aoe, Math.sign(o.x - e.x) || 1, T.mul);
  hitEnemy(e, T.m, Math.sign(e.vx) || 1, T.mul);
}
function startMove(name) {
  const p = G.p, m = MOVES[name], ix = axisX();
  if (ix && !m.air) p.face = ix;
  const sk = keyOf(name), gs = GS(); p.dmgMul = atkMul() * (m.dk || 1) * (sk && m.skill ? skDmg(sk) * chainMul(p) * (1 + gs.skill / 100) : m.skill ? 1 + gs.skill / 100 : 1 + gs.basic / 100) * (p.jd > 0 ? (hasU('mirage') ? 1.5 : 1.3) : 1)
    * (m.skill && p.galeT > 0 ? 1.25 : 1) * (setN('wall') >= 4 && p.hp < CFG.player.hp * .5 ? 1.15 : 1) * (p.brewT > 0 ? 1.2 : 1);
  p.manaHit = false; jobStart(p, m);
  p.state = 'move'; p.st = 0; p.move = name; p.mt = 0; p.hitSet = new Set(); p.nextQ = false; p.fired = 0; p.actIdx = -1; p.chargeT = 0; p.parried = false; p.iframe = false; p.hitAny = false; p.tpDone = false; p.loops = 0;
  if (!m.air) { p.vx = 0; p.vy = 0; }
  if (m.smoke) spawnSmoke(p, m.smoke);
  if (m.hop) { p.vz = m.hop; p.z = Math.max(p.z, .1); p.vx = p.face * 90; }
  if (m.reloadNow) { p.ammo = XB_AMMO; p.reloadT = 0; p.powerAmmo = m.reloadNow; sfx('charge'); G.nums.push({ wx: p.x, wy: p.y - 120, v: '강화 볼트 ' + m.reloadNow, t: 0, c: '#ffd84a', small: true }); }
  if (m.clones) for (const s of [-1, 1]) G.efx.push({ k: 'after', wx: p.x + s * 70, wy: p.y, face: -s, f: jobFrame(heroFrame(p, 0)), t: 0, dur: m.dur * .9 });   // 분신 난무: 양옆 분신
  sfx(m.shoot || m.rain ? 'draw' : swingKey(m));
  riftMove(m);   // 균열 바위 6세트: 지진 (brain.js)
  if (m.skill) voice('sk');   // 기합은 스킬에만 (평타 · 대시 공격 · 잡기는 없음)
  mythStart(p, m);
}
// 베기 소리: 찌르기 기술 · 무진(빠른 칼) · 나머지(무거운 베기)
const swingKey = m => m.stab ? 'stab' : CH.id === 'mujin' ? 'swingM' : 'swing';
// 연계: 스킬을 스킬로 끊어 이으면 한 번마다 피해 +10% (최대 +30%)
const chainMul = p => 1 + (setN('chain') >= 4 ? .2 : .1) * Math.min(3, p.chain);
// 공중 스킬: 점프 중 스킬 키. 한 번 뛸 때 한 번 · 따로 쿨타임
function tryAirSkill(cancel) {
  const p = G.p, m = MOVES.as; p.bufSk = null;
  if (!m || p.airSkUsed) return false;
  if (p.airCd > 0 || p.mp < m.mp) { G.denyK = 'air'; G.denyT = .4; sfx('deny'); return false; }
  const fromSk = cancel ? !!(p.move && MOVES[p.move].skill) : !!p.jcSk; p.jcSk = false; // 스킬로 띄우고 점프로 끊은 뒤면 연계로 친다
  p.chain = fromSk ? p.chain + 1 : 0; if (p.chain > 0) { G.chainPop = 1; G.chainT = 1.2; }
  p.mp -= m.mp; p.airCd = p.airCdMax = m.cd * (1 - GS().cdr / 100); p.airSkUsed = true; p.airUsed = true;
  startMove('as'); p.dmgMul *= chainMul(p); p.vz = Math.max(p.vz, 120);
  return true;
}
function trySkill(k, cancel) {
  const p = G.p, m = MOVES[SK[k]];
  if (p.z > 0) return tryAirSkill(cancel);
  if (jobRecast(k)) return true;   // 그림자 표창: 다시 누르면 이동 (jobskill.js)
  p.bufSk = null;
  if (p.cds[k] > 0 || p.mp < m.mp) { G.denyK = k; G.denyT = .4; sfx('deny'); return false; }
  p.mp -= m.mp; p.cds[k] = p.cdMax[k] = m.cd * skCd(k) * (1 - GS().cdr / 100);
  const from = cancel && p.move && MOVES[p.move];
  p.chain = mythChainNext(p, from);   // 피의 춤이면 스킬이 끝난 뒤 1초까지 이어요
  if (p.chain > 0) { G.chainPop = 1; G.chainT = 1.2; if (hasU('flow')) for (const o in p.cds) if (o !== k) p.cds[o] = Math.max(0, p.cds[o] - 1); }
  p.tpN = 1; p.tpHit = new Set(); p.reN = 1;
  startMove(SK[k]); p.chargeKey = k;
  return true;
}
// Space: 백스텝 — 언제나 뒤로 빠진다
function startDodge() {
  const p = G.p;
  p.state = 'dodge'; p.st = 0; p.jdUsed = false; p.vx = -p.face * 560 * waterDodgeK(p); p.vy = 0; p.inv = .32; p.dodgeCd = CFG.player.dodgeCd; petDodge(p); sfx('dodge');
  if (setN('gale') >= 4) p.galeT = 2;
  if (setN('hunt') >= 6) { p.huntT = 2; p.huntUsed = false; }   // 사냥 본능 6세트
  habitDodge(-p.face);   // 균열: 회피 버릇 (brain.js)
  mythDodge(p);
}
function updatePlayer(dt) {
  const p = G.p, P = CFG.player, can = G.mode === 'play' && !duelOff();
  p.inv = Math.max(0, p.inv - dt); p.dodgeCd = Math.max(0, p.dodgeCd - dt); p.potCd = Math.max(0, p.potCd - dt); p.grabCd = Math.max(0, (p.grabCd || 0) - dt); p.airCd = Math.max(0, (p.airCd || 0) - dt); if (p.z <= 0 && p.state !== 'move') { p.airSkUsed = false; if (p.state !== 'jump') p.jcSk = false; } p.jd = Math.max(0, p.jd - dt); p.galeT = Math.max(0, (p.galeT || 0) - dt); p.huntT = Math.max(0, (p.huntT || 0) - dt); p.brewT = Math.max(0, (p.brewT || 0) - dt);
  riftSetUpdate(p, dt);   // 균열 바위 갑옷이 천천히 빠져요 (brain.js)
  if (pressed.has('awk') && can) tryAwk();
  for (const t of ['hp', 'mp']) if (pressed.has(POT[t].key) && can) usePotion(t);
  for (const k in p.cds) p.cds[k] = Math.max(0, p.cds[k] - dt);
  if (p.state !== 'dead') p.mp = Math.min(P.mp, p.mp + P.mpRegen * dt);
  p.st += dt;
  const ix = axisX(), iy = axisY();
  if (p.state !== 'move') p.iframe = false;
  p.chillT = Math.max(0, (p.chillT || 0) - dt); p.rageT = Math.max(0, (p.rageT || 0) - dt); p.shadeT = Math.max(0, (p.shadeT || 0) - dt); p.windT = Math.max(0, (p.windT || 0) - dt); jobTick(p, dt);
  if (jobIs('xbow')) updateAmmo(p, dt);
  const chk = (p.chillT > 0 ? .6 : 1) * frenzySpd() * mythMoveK(p) * waterK(p) * (p.lvRoot > 0 ? 0 : 1), slip = p.z <= 0 && onIce(p.x, p.y);
  switch (p.state) {
    case 'idle': case 'walk':
      if (!can) { p.vx = 0; p.vy = 0; p.state = 'idle'; p.running = 0; break; }
      if (runReq) { p.running = runReq; runReq = 0; }
      if (p.running && ix !== p.running) p.running = 0;
      p.vx = ix * P.speed * petSpd(p) * (p.running ? P.runMul : 1) * chk; p.vy = iy * P.depthSpeed * chk; if (ix) p.face = ix;
      if (slip) { const a = 1 - Math.exp(-ICE_FRICTION * dt); const ix = p.ivx || 0, iy = p.ivy || 0; p.vx = ix + ((p.vx || 0) - ix) * a; p.vy = iy + ((p.vy || 0) - iy) * a; } // 빙판: 바로 서지 못하고 미끄러진다
      p.state = (ix || iy) ? 'walk' : 'idle';
      if (p.bufSk && trySkill(p.bufSk)) { p.running = 0; break; }
      if (p.bufAtk > 0 || (jobIs('xbow') && keys.has('atk') && p.ammo > 0 && !keys.has('down'))) {   // 석궁: 누르고 있으면 장전이 끝나는 대로 다시 쏜다
        p.bufAtk = 0; const r = p.running; p.running = 0;
        const ge = !r && ix && !keys.has('down') && !(p.grabCd > 0) ? grabTarget(p) : null; // 적에게 붙어서 →+Z: 잡기
        if (ge) { startGrab(p, ge); break; }
        if (jobIs('xbow') && !keys.has('down') && !r && p.ammo <= 0) { ammoDeny(); break; }
        startMove(keys.has('down') ? 'stomp' : r ? 'runatk' : 'atk1'); break;
      }
      if (p.bufJump > 0) { p.bufJump = 0; p.state = 'jump'; p.st = 0; p.vz = P.jumpV; p.airUsed = false; sfx('jump'); break; }
      if (p.bufDodge > 0 && p.dodgeCd <= 0) { p.bufDodge = 0; startDodge(); }
      break;
    case 'jump':
      if (p.running && ix !== p.running) p.running = 0;
      p.vx = ix * P.speed * petSpd(p) * (p.running ? P.runMul : .9) * chk; p.vy = iy * P.depthSpeed * .5 * chk; if (ix) p.face = ix;
      if (can && p.bufSk) { tryAirSkill(false); break; }
      if (can && p.bufAtk > 0 && !p.airUsed) { p.bufAtk = 0; p.airUsed = true; startMove('air'); }
      break;
    case 'move': updateMove(p, dt); break;
    case 'grab': updateGrab(p, dt); break;
    case 'dodge': p.vx *= Math.exp(-(slip ? 1.5 : 5) * dt); if (p.st >= .34) { p.state = 'idle'; tideDodgeWave(p); } break;
    case 'hurt': p.vx *= Math.exp(-(slip ? 2 : 8) * dt); if (p.st >= p.stunT) p.state = 'idle'; break;
    case 'down': p.vx *= Math.exp(-(slip ? 1.5 : 5) * dt); if (p.z <= 0 && p.st >= .9) { if (p.hp <= 0) gameOver(); else { p.state = 'getup'; p.st = 0; p.inv = 1; } } break;
    case 'getup': p.vx = 0; if (p.st >= .4) { p.state = G.mode === 'clear' ? 'victory' : 'idle'; p.st = 0; } break;
    case 'dead': p.vx *= Math.exp(-5 * dt); break;
    case 'victory': p.vx = 0; p.vy = 0; break;
    case 'awk': p.vx = 0; p.vy = 0; break;
  }
  p.x += p.vx * dt; p.y += p.vy * dt; p.ivx = p.vx; p.ivy = p.vy;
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
  if (G.duel) { G.denyK = P.key; G.denyT = .4; G.msg = '결투에서는 물약을 못 써요'; G.msgT = 1.4; sfx('deny'); return; }
  if (ruleOn('nopot')) { G.denyK = P.key; G.denyT = .4; G.msg = G.tower ? '갈증의 층 — 물약을 못 써요' : '갈증 — 물약을 못 써요'; G.msgT = 1.4; sfx('deny'); return; }
  if (sl.pot[t] <= 0 || p[t] >= max) { G.denyK = P.key; G.denyT = .4; sfx('deny'); return; }
  if (DUNGEON.special !== 'dojo') { sl.pot[t]--; writeSave(); } p.potCd = 1; G.potUsed = true; habitPot();
  const v = Math.round(max * P.heal * (1 + GS().pot / 100)); p[t] = Math.min(max, p[t] + v);
  if (hasU('brew')) { p.brewT = 5; G.nums.push({ wx: p.x, wy: p.y - 116, v: '독한 물약! 피해 +20%', t: 0, c: '#ffa53a', small: true }); } sfx('potion');
  G.nums.push({ wx: p.x, wy: p.y - 90, v: '+' + v, t: 0, c: t === 'hp' ? '#7dff8a' : '#8fd0ff' });
  for (let i = 0; i < 14; i++) G.parts.push({ wx: p.x + rand(-24, 24), wy: p.y - rand(0, 90), vx: rand(-20, 20), vy: rand(-160, -60), life: rand(.3, .6), max: .6, c: t === 'hp' ? '#9dffb0' : '#a8dcff', len: 6 });
}
function onLand(p) {
  dust(p.x, p.y, 4); mythLand(p);
  if (p.state === 'jump') { p.state = 'idle'; p.st = 0; }
  else if (p.state === 'move' && MOVES[p.move].air) { p.state = 'idle'; p.move = null; p.st = 0; }
  else if (p.state === 'move' && MOVES[p.move].hop) { G.shake = Math.max(G.shake, 2); }
  else if (p.state === 'down' || p.state === 'dead') { G.shake = Math.max(G.shake, 3); sfx('thud'); }
}
// 광도객 「광기」: 콤보 1당 +1% (최대 +30%) · 피의 반격 버프 +20%
const frenzySpd = () => jobIs('frenzy') ? (1 + Math.min(.3, G.combo * .01) + (G.p.rageT > 0 ? .2 : 0)) * jobSpd(G.p) : 1;
function updateMove(p, dt) {
  const m = MOVES[p.move]; p.mt += dt * frenzySpd() * mythSpd(p, m);
  // 끝없는 난무: 키를 누르고 있으면 MP를 쓰며 베는 구간을 되풀이한다
  if (m.hold && p.mt >= m.holdT[1] && p.loops < m.hold.max && keys.has(p.chargeKey) && p.mp >= m.hold.mp) { p.mt = m.holdT[0]; p.actIdx = -1; p.mp -= m.hold.mp; p.loops++; }
  jobMove(p, m);   // 변신한 뽑기 스킬 (jobskill.js)
  if (m.hang && p.mt < m.hang && p.z > 0) p.vz = Math.max(p.vz * .5, 0); // 공중 스킬: 잠깐 공중에 머문다
  // 차지: 스킬 키를 누르고 있으면 활을 당기는 프레임을 반복한다
  if (m.charge && p.mt >= m.chargeT[0] && p.fired === 0 && keys.has(p.chargeKey) && p.chargeT < m.charge.max) {
    p.chargeT += dt; if (p.mt >= m.chargeT[1]) p.mt -= m.chargeT[1] - m.chargeT[0];
    if (Math.random() < .6) { const a = rand(0, Math.PI * 2); G.parts.push({ wx: p.x + p.face * 40 + Math.cos(a) * 30, wy: p.y - 50 + Math.sin(a) * 24, vx: -Math.cos(a) * 140, vy: -Math.sin(a) * 110, life: .2, max: .2, c: p.chargeT >= m.charge.max ? '#fff3b0' : '#ffd24a', len: 8 }); }
  }
  if (m.goT && p.mt >= m.goT[0] && p.mt <= m.goT[1]) { p.vx = p.face * m.goV; if (Math.random() < .5) G.parts.push({ wx: p.x - Math.sign(m.goV) * p.face * 20, wy: p.y - rand(10, 60), vx: -Math.sign(m.goV) * p.face * 300, vy: 0, life: .2, max: .2, c: '#bfe9ff', len: 26 }); }
  else if (!m.air) p.vx *= Math.exp(-14 * dt);
  else if (m.goT && p.mt > m.goT[1]) p.vx *= Math.exp(-10 * dt); // 공중에서 미끄러진 뒤엔 멈춘다
  if (!m.air) p.vy = 0;
  p.iframe = !!(m.invT && p.mt >= m.invT[0] && p.mt <= m.invT[1]);
  if (m.tp && !p.tpDone && p.mt >= m.tpT) { p.tpDone = true; teleport(p, m); }
  // 근접 타격: ★프레임마다 한 번씩 판정
  for (let i = 0; i < m.acts.length; i++) {
    const a = m.acts[i];
    if (p.mt >= a[0] && p.mt <= a[1]) {
      if (p.actIdx !== i) {
        p.actIdx = i; p.hitSet.clear(); mythAct(p, m, i); jobAct(p, m, i);
        if (i > 0) sfx(swingKey(m));
        if (m.snd) sfx(m.snd);
        if (m.parry && p.parried) { G.nums.push({ wx: p.x, wy: p.y - 110, v: '반격!', t: 0, c: '#d9b8ff', small: true }); }
        if (i === 0 && m.pull) pullIn(p, m.pull);
        if (i === 0 && m.echo && m.echo.fx === 'line') { const w = m.range[1] - m.range[0]; G.efx.push({ k: 'line', wx: p.x + p.face * (m.range[0] + m.range[1]) / 2, wy: p.y, w, face: p.face, t: -m.echo.delay, dur: .25 }); }
        if (i === m.acts.length - 1) {
          if (m.boom) aoe(p.x + p.face * 40, p.y, m.boom, p.dmgMul * jobBoomK(p, m), m);
          if (m.titan) spawnTitan(p, m);
          if (m.finWave) shootWave(p, { ...m, ...m.finWave }, m.finWave, m.finWave.kind || 'xwave');
          if (m.twister) spawnTwister(p, m);
          endParts(p, m);
          if (m.zone && m.zone.at !== 'hit') spawnZone(p, m);
          if (m.finShock) shootShock(p, { ...m, ...m.finShock }, m.finShock);
          const cb = m.charge && !m.shoot && (m.boomFull && p.chargeT >= m.charge.max * .999 ? m.boomFull : m.boomAny);   // 다 모으면 큰 폭발, 덜 모으면 진동 회전 폭발
          if (cb) aoe(p.x, p.y, cb, p.dmgMul * (1 + Math.min(1, p.chargeT / m.charge.max) * (m.charge.k || 0)), m);
        }
      }
      meleeCheck(p, m, i === m.acts.length - 1);
    }
  }
  // 화살 · 화살비
  const shots = m.shoot || m.rain;
  if (shots) while (p.fired < shots.length && p.mt >= (shots[p.fired] - 1) / m.fps) { if (m.rain) arrowRain(p, m); else if (m.gshock) shootShock(p, m, m.gshock); else if (m.wave) (m.wave.dmg || m.wave.grow ? jobWave(p, m) : shootWave(p, m, m.wave)); else shootArrow(p, m); if (m.hopShot) p.vz = Math.max(p.vz, m.hopShot); p.fired++; if (p.fired === shots.length && !(m.hits && m.hits.length)) endParts(p, m); }
  if (p.bufAtk > 0 && m.next) { p.nextQ = true; p.bufAtk = 0; }
  if (m.autoFire && keys.has('atk')) p.nextQ = true;   // 석궁: 누르고 있으면 연발
  // 스킬로 끊기: 평타는 타격 순간부터, 스킬은 마지막 타격이 끝난 뒤부터
  if (p.bufSk && SK[p.bufSk] !== p.move && p.mt >= cancelAt(m) && trySkill(p.bufSk, true)) return;
  // 회피로 끊기: 타격 순간이 지나면 Space로 언제든 빠진다
  if (p.bufDodge > 0 && p.dodgeCd <= 0 && !m.air && p.z <= 0 && p.mt >= m.act[0] && G.mode === 'play') { p.bufDodge = 0; p.move = null; p.chain = 0; startDodge(); return; }
  // 점프로 끊기: 높이 띄운 기술은 맞힌 뒤 X로 끊고 따라 뛴다
  if (p.bufJump > 0 && m.jc && p.hitAny && p.z <= 0 && p.mt >= m.lastAct && G.mode === 'play') { p.bufJump = 0; p.move = null; p.jcSk = !!m.skill; if (!m.skill) p.chain = 0; p.state = 'jump'; p.st = 0; p.vz = CFG.player.jumpV; p.airUsed = false; sfx('jump'); return; }
  if (p.nextQ && p.mt >= m.cancel && !(m.autoFire && p.ammo <= 0)) { startMove(m.next); return; }
  if (p.mt >= m.dur) {
    // 잔영참 Lv3: 다음 적이 있으면 한 번 더 파고든다 (MP · 쿨타임 없이)
    if (m.tpChain && p.tpN < m.tpChain && tpTarget(p, m)) { const n = p.tpN + 1; startMove(p.move); p.tpN = n; return; }
    if (m.reDash && p.bufSk && SK[p.bufSk] === p.move && (p.reN || 1) < m.reDash) { const n = (p.reN || 1) + 1, ck = p.chargeKey; p.bufSk = null; const ne = nearFoe(p, 400); if (ne && !axisX()) p.face = Math.sign(ne.x - p.x) || p.face; startMove(p.move); p.reN = n; p.chargeKey = ck; return; }
    // 끝나는 순간 눌러 둔 스킬이 있으면 바로 이어서 (연계로 친다)
    if (p.bufSk && SK[p.bufSk] !== p.move && trySkill(p.bufSk, true)) return;
    mythChainEnd(p, m); p.move = null; p.st = 0; p.iframe = false; p.chain = 0; if (p.z > 0) { p.state = 'jump'; p.airUsed = true; } else p.state = 'idle';
  }
}
// 끊을 수 있는 순간: 평타는 타격 순간부터, 스킬은 마지막 타격이 끝난 뒤부터
const cancelAt = m => m.skill ? m.lastAct : m.act[0];
function meleeCheck(p, m, last) {
  let hm = last && m.final ? { ...m, ...m.final } : m, rg = m.range;
  if (m.charge && !m.shoot) { const ch = Math.min(1, p.chargeT / m.charge.max); if (ch > 0) hm = { ...hm, dmg: hm.dmg * (1 + ch * (m.charge.k || 1)), shake: (hm.shake || 0) + ch * 4, kb: hm.kb * (1 + ch * .5) }; }
  if (m.parry && p.parried) { hm = { ...hm, dmg: hm.dmg * 2, shake: 7, stop: .14 }; if (m.parryWide) { hm.lift = 560; hm.kb = 200; rg = [-110, 115]; } }
  const tol = m.depthTol || CFG.depthTol, zr = m.zr || [-40, 130];
  for (const e of G.enemies) {
    if (e.dead || e.inv > 0 || p.hitSet.has(e)) continue;
    if (m.downOnly && !(['down', 'getup'].includes(e.state) && e.z <= 4)) continue;
    const big = Math.max(0, ETYPES[e.t].r - 1) * 40;
    const dx = (e.x - p.x) * p.face, dy = Math.abs(e.y - p.y), dz = e.z - p.z;
    if (dx < rg[0] - big || dx > rg[1] + big) continue;
    if (dy > tol * (big > 0 ? 1.6 : 1)) continue;
    if (dz < zr[0] || dz > zr[1]) continue;
    p.hitSet.add(e); p.hitAny = true;
    const dir = Math.sign(e.x - p.x) || p.face;
    hitEnemy(e, hm, dir, p.dmgMul * (p.beatK || 1));
    if (m.echo) G.echo.push({ t: m.echo.delay, e, dir, mul: p.dmgMul * m.echo.mul, m: { ...hm, lift: m.echo.lift ?? hm.lift, kb: m.echo.kb ?? hm.kb, stop: .06, shake: 4, ...(m.echo.m || {}) }, fx: m.echo.fx });
    if (m.blade && !m.skill) { // 도객 평타: 맞은 자리에 칼이 지나간 방향으로 짧은 베인 선
      const A = m.sw ? m.sw[Math.min(p.actIdx, m.sw.length - 1)] : { cut: 0 };
      G.efx.push({ k: 'nick', wx: e.x, wy: e.y - e.z - 46 * ETYPES[e.t].r, a: p.face > 0 ? A.cut : -A.cut, t: 0, dur: m.heavy ? .26 : .18, L: m.heavy ? 96 : 66 });
    }
  }
}
// 가장 가까운 살아 있는 적
const nearFoe = (p, r) => { let b = null, bd = r; for (const e of G.enemies) { const d = Math.abs(e.x - p.x) + Math.abs(e.y - p.y); if (!e.dead && d < bd) { bd = d; b = e; } } return b; };
// 잔영참: 가까운 적(앞쪽 우선)을 고른다. 이미 파고든 적은 빼고
function tpTarget(p, m) {
  let best = null, bd = 1e9;
  for (const e of G.enemies) {
    if (e.dead || e.z > 160 || (p.tpHit && p.tpHit.has(e))) continue;
    const dx = e.x - p.x, d = Math.abs(dx) + Math.abs(e.y - p.y) * 1.5 + (Math.sign(dx) === p.face ? 0 : 140);
    if (Math.abs(dx) <= m.tp && Math.abs(e.y - p.y) < 120 && d < bd) { bd = d; best = e; }
  }
  return best;
}
function teleport(p, m) {
  const e = tpTarget(p, m), x0 = p.x;
  G.efx.push({ k: 'after', wx: p.x, wy: p.y, face: p.face, f: jobFrame(heroFrame(p, 0)), t: 0, dur: .4 });
  if (e) {
    const side = Math.sign(e.x - p.x) || p.face, big = Math.max(0, ETYPES[e.t].r - 1) * 40;
    p.x = clamp(e.x + side * (58 + big), 30, RW - 30); p.y = e.y; p.face = Math.sign(e.x - p.x) || -side; p.tpHit.add(e);
  } else p.x = clamp(p.x + p.face * m.tpNone, 30, RW - 30);
  p.vx = 0; sfx('flash');
  G.efx.push({ k: 'dash', x0, x1: p.x, wy: p.y, t: 0, dur: .22 });
}
// 둘레 폭발: 타원 안의 적을 모두 친다
function aoe(x, y, o, mul, base) {
  const m = { ...base, dmg: o.dmg, lift: o.lift || 0, kb: o.kb || 220, stun: .6, stop: .08, shake: 7, heavy: true, skill: true, pierceGuard: true, final: null, execK: 0, spike: false };
  G.efx.push({ k: 'ring', wx: x, wy: y, rx: o.rx, ry: o.ry, col: o.col || '#ffd27a', t: 0, dur: .38 });
  for (const e of G.enemies) {
    if (e.dead || e.z > 150) continue;
    const big = Math.max(0, ETYPES[e.t].r - 1) * 40, nx = (e.x - x) / (o.rx + big), ny = (e.y - y) / o.ry;
    if (nx * nx + ny * ny <= 1) hitEnemy(e, m, Math.sign(e.x - x) || 1, mul);
  }
  G.shake = Math.max(G.shake, 7); sfx('heavy'); dust(x, y, 12);
}
// 끌어오기: 둘레의 일반 적을 앞으로 당긴다 (보스는 안 끌려온다)
function pullIn(p, r) {
  const tx = p.x + p.face * 48;
  for (const e of G.enemies) {
    if (e.dead || isBoss(e) || e.z > 90 || Math.abs(e.x - p.x) > r || Math.abs(e.y - p.y) > 90) continue;
    for (let i = 0; i < 5; i++) G.parts.push({ wx: lerp(e.x, tx, i / 5), wy: e.y - 40 + rand(-10, 10), vx: (tx - e.x) * 2.4, vy: 0, life: .18, max: .18, c: '#bfe9ff', len: 18 });
    e.x = lerp(e.x, tx, .78); e.y = lerp(e.y, p.y, .7); e.vx = 0;
  }
  sfx('wave');
}
// 밧줄 화살: 맞은 일반 적(wide면 그 둘레도)을 주인공 앞으로 끌어와요 (보스는 안 끌려와요)
function yankIn(e0, o) {
  const p = G.p, tx = p.x + p.face * 60;
  for (const e of G.enemies) {
    if (e.dead || isBoss(e) || !(e === e0 || (o.wide && Math.abs(e.x - e0.x) < o.wide && Math.abs(e.y - e0.y) < 70))) continue;
    for (let i = 0; i < 6; i++) G.parts.push({ wx: lerp(e.x, tx, i / 6), wy: e.y - 40, vx: (tx - e.x) * 2, vy: 0, life: .2, max: .2, c: '#d8c08a', len: 16 });
    e.x = clamp(tx + (e.x - e0.x) * .3, 30, RW - 30); e.y = lerp(e.y, p.y, .6); e.vx = 0;
    if (o.lift) { e.state = 'air'; e.z = Math.max(e.z, 1); e.vz = o.lift; e.st = 0; e.bounced = false; }
  }
  sfx('wave');
}
// 잔상 타격: 늦게 한 번 더 친다
function updateEcho(dt) {
  for (const q of G.echo) {
    q.t -= dt;
    if (q.t > 0 || q.done) continue;
    q.done = true; if (q.e.dead) continue;
    if (q.fx === 'pillar') G.efx.push({ k: 'pillar', wx: q.e.x, wy: q.e.y, t: 0, dur: .32 });
    if (q.fx === 'cut') G.efx.push({ k: 'cut', wx: q.e.x, wy: q.e.y - q.e.z - 46 * ETYPES[q.e.t].r, t: 0, dur: .3, a: rand(-.35, .35) });
    hitEnemy(q.e, q.m, q.dir, q.mul); sfx('flash');
  }
  G.echo = G.echo.filter(q => !q.done);
}
// 덩굴: 화살이 맞거나 멈춘 자리에 깔린다. 안의 적은 묶이고 0.5초마다 조금씩 다친다
const VINE_TICK = { dmg: 5, kb: 0, lift: 0, stun: .3, stop: 0, shake: 0, skill: true, pierceGuard: true, tick: true };
function spawnVine(q) {
  if (q.vined) return; q.vined = true;
  const v = q.m.vine; G.pz.push({ x: clamp(q.x, 40, RW - 40), y: q.y, rx: v.rx, ry: v.ry, dur: v.dur, vuln: v.vuln, t: 0, tick: .25, mul: q.mul, seed: Math.random() * 9 });
  sfx('block'); dust(q.x, q.y, 8);
}
function updatePz(dt) {
  for (const z of G.pz) {
    z.t += dt; z.tick -= dt; const tick = z.tick <= 0; if (tick) z.tick = .5;
    for (const e of G.enemies) {
      if (e.dead || e.z > 40) continue;
      const big = Math.max(0, ETYPES[e.t].r - 1) * 40, nx = (e.x - z.x) / (z.rx + big), ny = (e.y - z.y) / z.ry;
      if (nx * nx + ny * ny > 1) continue;
      if (!(e.root > 0)) { e.rootT = 0; e.rootOff = undefined; }
      e.root = Math.max(e.root || 0, .3); e.vulnK = Math.max(e.vulnK || 0, z.vuln);
      if (tick) hitEnemy(e, VINE_TICK, Math.sign(e.x - z.x) || 1, z.mul);
    }
  }
  G.pz = G.pz.filter(z => z.t < z.dur);
}
// 검기: 앞으로 날아가며 꿰뚫는다 (n발이면 0.14초 간격)
// o.both: 앞뒤로 · o.vys: 줄마다 위아래로 퍼지는 빠르기 (여러 발이면 차례로)
function shootWave(p, m, o, kind) {
  const sc = o.scale || 1, wind = jobIs('wind'), life = o.life * (wind ? 1.3 : 1), mul = p.dmgMul * (wind ? 1.15 : 1);   // 풍검사 「바람의 칼날」
  const dirs = o.both ? [p.face, -p.face] : [p.face], from = G.projs.length;
  for (const f of dirs) for (let i = 0; i < (o.n || 1); i++) {
    const vy = o.vys ? o.vys[i % o.vys.length] : 0;
    G.projs.push({ own: 'p', kind: kind || o.kind || 'swave', x: p.x + f * 40, y: p.y, z: p.z + 44, vx: f * o.speed, vy, life, delay: (o.vys ? Math.floor(i / o.vys.length) : i) * .14, dz: o.down || 0, m, mul, hit: new Set(), pierce: true, sc, hw: 30 * sc, hd: 34 * (sc > 1.2 ? 1.4 : 1) });
  }
  jobWaveAfter(p, from); sfx('wave'); G.shake = Math.max(G.shake, 2 + sc);
}
// 광검사: 땅을 타고 기어가는 충격파 (땅 가까이 있는 적만 맞는다)
function shootShock(p, m, o) {
  const sc = o.scale || 1;
  for (let i = 0; i < (o.n || 1); i++)
    G.projs.push({ own: 'p', kind: 'gshock', ground: true, x: p.x + p.face * 46, y: p.y + (o.n > 1 ? (i - (o.n - 1) / 2) * 50 : 0), z: 0, vx: p.face * o.speed, life: o.life, delay: 0, m, mul: p.dmgMul, hit: new Set(), pierce: true, sc, hw: 34 * sc, hd: 30 * sc });
  sfx('heavy'); G.shake = Math.max(G.shake, 5 + sc * 2); dust(p.x + p.face * 50, p.y, 10);
}
// 풍검사: 그 자리에 잠깐 남아 안의 적을 계속 띄우는 회오리
function spawnTwister(p, m) {
  const o = m.twister; G.tw = G.tw || [];
  G.tw.push({ x: p.x + p.face * (o.off || 70), y: p.y, t: 0, dur: o.dur, rx: o.rx, ry: o.ry, tick: 0, m: { dmg: o.dmg, kb: 0, lift: o.lift, stun: .5, stop: 0, shake: 0, skill: true, tick: true, pierceGuard: true, mark: m.twMark }, mul: p.dmgMul, pull: o.pull || 0 });
  sfx('wave');
}
// 소환: 소환물 n개가 주인공 둘레를 돌다가 every초마다 가까운 적에게 날아가 한 번 치고 돌아와요 (방을 나가면 사라져요)
function spawnSummon(p, m) {
  const o = m.summon; G.sum = G.sum || [];
  const hm = { dmg: o.dmg, kb: o.kb || 60, lift: o.lift || 0, stun: .3, stop: .02, shake: 0, skill: true, pierceGuard: true, mark: o.mark, ...(o.mk || {}) };
  for (let i = 0; i < o.n; i++) G.sum.push({ kind: o.kind || 'sword', i, n: o.n, t: 0, dur: o.dur, cd: .2 + i * o.every / o.n, every: o.every, range: o.range || 420, x: p.x, y: p.y, z: 60, m: hm, mul: p.dmgMul, fin: o.finale || null, col: o.col || '#9fe8ff', tgt: null, st: 0, face: p.face, boom: o.boom || null, mimic: o.mimic || 0, wv: o.wv ? { ...o.wv, life: o.wv.life * (jobIs('wind') ? 1.3 : 1) } : null, hunt: o.hunt || null, src: o });
  sfx('wave');
}
// 기술 끝(마지막 타격 · 타격이 없으면 마지막 화살)에 생기는 것: 소환 · 놓는 덫
function endParts(p, m) {
  if (m.summon) spawnSummon(p, m);
  mythEnd(p, m);
  if (m.trapAt) for (let k = 0; k < (m.trapAt.n || 1); k++) placeTrap({ x: p.x + p.face * (m.trapAt.off + Math.sign(m.trapAt.off || 1) * k * 60), y: p.y, trap: m.trap, m, mul: p.dmgMul });
}
// 분신: 내 타격(틱 · 분신 타격 빼고)마다 분신 하나가 조금 늦게 한 번 더 쳐요
function mimicHit(e, m, dir, mul) {
  if (m.tick || m.clone) return;
  jobAvaHit(e, m, dir, mul); if (!G.sum) return;
  let i = 0; for (const q of G.sum) if (q.kind === 'clone' && q.t < q.dur && !(q.mySk && !m.skill)) {   // 그림자 동료(신화)는 스킬만 따라 해요
    i++; G.echo.push({ t: .08 * i, e, m: { ...m, clone: true, echo: undefined, ...(q.hunt ? { kb: 0 } : {}) }, dir: q.hunt ? e.face : dir, mul: mul * q.mimic, fx: 'cut' }); }
}
function updateSummon(dt) {
  if (!G.sum || !G.sum.length) return;
  const p = G.p;
  for (const q of G.sum) {
    q.t += dt; q.cd -= dt;
    if (q.kind === 'clone' && jobHunt(q, dt)) { /* 영귀 군단: 적 뒤에 서요 (jobskill.js) */ }
    else if (q.kind === 'clone') {   // 분신: 주인공 뒤에 줄 서서 따라와요 (치는 건 mimicHit)
      const k = Math.min(1, dt * 8); q.x += (p.x - p.face * (55 + 45 * q.i) - q.x) * k; q.y += (p.y + (q.i % 2 ? 14 : -14) - q.y) * k; q.z = p.z; q.face = p.face;
    } else if (q.tgt) {   // 날아가 치기
      q.st += dt; const e = q.tgt, k = Math.min(1, q.st / .12);
      q.x += (e.x - q.x) * k; q.y += (e.y - q.y) * k; q.z += (Math.max(30, e.z + 40) - q.z) * k; q.face = Math.sign(e.x - p.x) || q.face;
      if (q.st >= .12) { if (!e.dead) { hitEnemy(e, q.m, Math.sign(e.x - p.x) || 1, q.mul); if (q.boom) aoe(e.x, e.y, q.boom, q.mul, { ...q.m, boom: undefined }); } q.tgt = null; q.st = 0; }
    } else {
      const a = q.t * 2.4 + q.i / q.n * 6.283, k = Math.min(1, dt * 10);
      q.x += (p.x + Math.cos(a) * 46 - p.face * 10 - q.x) * k; q.y += (p.y + Math.sin(a) * 14 - q.y) * k; q.z += (p.z + 72 + Math.sin(a * 1.7) * 8 - q.z) * k;
      if (q.cd <= 0 && q.t < q.dur) {
        let best = null, bd = q.range;
        for (const e of G.enemies) { if (e.dead || e.z > 220) continue; const d = Math.hypot(e.x - q.x, (e.y - q.y) * 2); if (d < bd) { bd = d; best = e; } }
        if (best && (q.src.cross || q.src.drop)) jobHawk(q, best); else if (best && q.wv) jobSumShot(q, best); else if (best) { q.tgt = best; q.st = 0; q.cd = q.every; } else q.cd = .2;
      }
    }
    if (q.t >= q.dur && !q.done) { q.done = true; jobHawkEnd(q); if (q.fin && q.i === 0) aoe(p.x + p.face * 60, p.y, q.fin, q.mul, q.m); }
  }
  G.sum = G.sum.filter(q => q.t < q.dur + .2);
}
// 지속 영역 (회오리를 넓힌 것): rx · ry 안의 적을 every초마다 쳐요. follow면 주인공을 따라다니고, at: 'hit'이면 화살이 맞은 자리에 생겨요
function spawnZone(p, m, x, y, mul) {
  const o = m.zone; G.tw = G.tw || [];
  G.tw.push({ x: x !== undefined ? x : p.x + p.face * (o.off || 0), y: y !== undefined ? y : p.y, t: 0, dur: o.dur, rx: o.rx, ry: o.ry, tick: 0, every: o.every || .4, follow: !!o.follow, off: o.off || 0,
    zone: true, col: o.col || null, look: o.look || 'swirl', fin: o.finale || null, pull: o.pull || 0, mul: mul !== undefined ? mul : p.dmgMul,
    m: { dmg: o.dmg, kb: o.kb || 0, lift: o.lift || 0, stun: .4, stop: 0, shake: 0, skill: true, tick: true, pierceGuard: true, mark: o.mark, bossK: o.bossK }, wv: o.wv || null, burst: o.burst || 0, guard: o.guard || 0, src: o });
  sfx('wave');
}
function updateTwister(dt) {
  jobSerin(dt);   // 사슬 · 번개 · 붙은 폭탄 (jobskill.js)
  if (!G.tw) return;
  for (const q of G.tw) {
    q.t += dt; q.tick -= dt; jobZone(q, dt); jobTitan(q);
    if (q.follow) { q.x = G.p.x + G.p.face * q.off; q.y = G.p.y; }
    if (q.fin && q.t >= q.dur && !q.done) { q.done = true; aoe(q.x, q.y, q.fin, q.mul, { ...q.m, tick: false }); }
    for (const e of G.enemies) { if (e.dead || isBoss(e)) continue; const dx = q.x - e.x; if (q.pull && Math.abs(dx) < q.rx * 2.2 && Math.abs(e.y - q.y) < 90) { e.x += Math.sign(dx) * Math.min(Math.abs(dx), q.pull * dt); } }
    if (q.tick <= 0 && q.t < q.dur) {
      q.tick = q.every || .16;
      for (const e of G.enemies) {
        if (e.dead) continue; const big = Math.max(0, ETYPES[e.t].r - 1) * 40, nx = (e.x - q.x) / (q.rx + big), ny = (e.y - q.y) / q.ry;
        if (nx * nx + ny * ny <= 1 && e.z < 220) hitEnemy(e, q.m, Math.sign(e.x - q.x) || 1, q.mul);
      }
    }
  }
  G.tw = G.tw.filter(q => q.t < q.dur + .25);
}
/* ── 석궁사: 탄창 · 장전 · 덫 ── */
const XB_AMMO = 8, XB_RELOAD = 1.0;
function updateAmmo(p, dt) {
  if (p.reloadT > 0) { p.reloadT -= dt; if (p.reloadT <= 0) { p.reloadT = 0; p.ammo = XB_AMMO; sfx('block'); } }
  else if (p.ammo < XB_AMMO && G.playT - p.lastShot > 1.2 && p.state !== 'move') p.reloadT = .6;   // 쉬면 알아서 채운다
}
function ammoDeny() { if (!(G.p.denyAmmo > G.playT)) { G.p.denyAmmo = G.playT + .6; G.nums.push({ wx: G.p.x, wy: G.p.y - 120, v: '장전 중', t: 0, c: '#e0c070', small: true }); sfx('deny'); } }
function placeTrap(pr) {
  G.traps = G.traps.filter(q => !q.done).slice(-2);   // 덫은 세 개까지
  G.traps.push({ x: clamp(pr.x, 40, RW - 40), y: pr.y, t: 0, o: pr.trap, m: pr.m, mul: pr.mul });
  dust(pr.x, pr.y, 4); sfx('block');
}
function updateTraps(dt) {
  for (const q of G.traps || []) {
    q.t += dt; if (q.done) continue;
    const hit = q.t > .3 && G.enemies.some(e => !e.dead && e.z < 40 && Math.abs(e.x - q.x) < q.o.rx * .6 && Math.abs(e.y - q.y) < q.o.ry);
    if (hit || q.t > 8) { q.done = true; aoe(q.x, q.y, q.o, q.mul, q.o.root ? { ...q.m, rootHit: q.o.root } : q.m); if (hit) jobTrap(q); }
  }
  if (G.traps) G.traps = G.traps.filter(q => !q.done);
}
function shootArrow(p, m) {
  const a = m.arrow || {}, ch = m.charge ? Math.min(1, p.chargeT / m.charge.max) : 0;
  let hm = ch ? { ...m, dmg: Math.round(m.dmg * (1 + ch * (m.charge.k || 1.4))), kb: m.kb * (1 + ch * .5), shake: (m.shake || 0) + ch * 4, stop: m.stop + ch * .05 } : m;
  if (m.fullCrit && ch >= .999) hm = { ...hm, critSure: true };            // 일격 저격: 다 모으면 치명타 확정
  let boom = m.boomFull && ch >= .999 ? m.boomFull : m.boomHit || null, pierce = !!a.pierce, life = a.life || .6, kind = m.star ? 'star' : a.vine ? 'vine' : a.big ? 'big' : m.bolt ? 'bolt' : 'arrow', power = ch;
  if (m.fullPierce && ch >= .999) { pierce = true; life = 1.6; }
  if (m.bolt) {   // 석궁 기본공격: 탄창을 쓴다 · 강화 볼트면 더 세고 꿰뚫고 터진다
    p.ammo--; p.lastShot = G.playT; if (p.ammo <= 0) { p.reloadT = XB_RELOAD; G.nums.push({ wx: p.x, wy: p.y - 120, v: '장전!', t: 0, c: '#e0c070', small: true }); }
    if (p.powerAmmo > 0) { p.powerAmmo--; hm = { ...hm, dmg: Math.round(hm.dmg * 1.6), kb: hm.kb * 1.4 }; pierce = true; boom = m.powerBoom || null; power = 1; }
  }
  const n = m.spread || 1, from = G.projs.length;
  for (let i = 0; i < n; i++)
    G.projs.push({ own: 'p', zone: m.zone && m.zone.at === 'hit' ? m.zone : null, airShot: p.z > 20, kind, x: p.x + p.face * 34, y: p.y + (m.spray ? rand(-m.spray, m.spray) * .2 : 0), z: p.z + 46, vx: p.face * (a.speed || 900), vy: n > 1 ? (i - (n - 1) / 2) * 160 : m.spray ? rand(-m.spray, m.spray) : 0, life, m: hm, mul: p.dmgMul, hit: new Set(), pierce, power, vine: !!a.vine, boom, x0: p.x, trap: m.trap || null, back: m.back || null });
  jobArrows(p, m, from, ch); mythArrows(p, m, from);   // 갈래 화살 · 바람 걸음 (myth.js)
  sfx(a.big ? 'wave' : 'shoot');
  if (a.big) G.shake = Math.max(G.shake, 2 + ch * 3);
}
function arrowRain(p, m) {
  const r = m.rainArea; sfx('wave');
  // 세 발에 한 발은 앞쪽 적을 노린다 (가까이 붙은 적도 맞게)
  const tg = G.enemies.filter(e => !e.dead && (e.x - p.x) * p.face > -30 && (e.x - p.x) * p.face < r.to + 40 && Math.abs(e.y - p.y) < 90);
  G.projs.push({ own: 'p', kind: 'up', x: p.x + p.face * 20, y: p.y, z: 70, vx: p.face * 120, vz: 1400, life: .35, m, mul: p.dmgMul, hit: new Set() });
  for (let i = 0; i < r.count; i++) {
    const e = tg.length && i % 3 === 0 ? tg[(i / 3) % tg.length] : null;
    const x = e ? e.x + rand(-22, 22) : p.x + p.face * rand(r.from, r.to), y = clamp(e ? e.y + rand(-12, 12) : p.y + rand(-55, 55), CFG.floorTop, CFG.floorBot);
    G.projs.push({ own: 'p', kind: 'fall', x, y, z: 460, vz: -1300, vx: p.face * 70, delay: .35 + i / r.count * r.dur + rand(0, .08), life: 4, m, mul: p.dmgMul, hit: new Set() });
  }
  // 화살비 Lv5: 마지막에 큰 화살 한 방
  if (m.rainFin) G.projs.push({ own: 'p', kind: 'fall', big: true, boom: m.rainFin, x: p.x + p.face * (r.from + r.to) / 2, y: p.y, z: 620, vz: -1500, vx: 0, delay: .5 + r.dur, life: 4, m, mul: p.dmgMul, hit: new Set() });
}

/* ───────── 타격 처리: 히트스톱 · 흔들림 · 넉백 · 띄우기 ───────── */
/* ───────── 보스 무력화 ───────── */
// 때릴 때마다 게이지가 깎이고 (피해 ÷ 최대 체력 × 100 × k), 다 깎이면 time초 동안 쓰러져서 마음껏 띄울 수 있어요.
// 안 맞으면 regenWait초 뒤부터 초당 regen씩 다시 차요. 무력화가 끝나면 게이지가 가득 차고, 다음 게이지는 grow만큼 길어져요.
const BRK = { k: 4, skill: 1.3, tick: .4, regenWait: 2.5, regen: 6, time: 4.5, dmgUp: 1.3, grow: .25 };
const brkMax = e => 100 * (1 + BRK.grow * (e.brkN || 0));
function bossBreak(e, dir) {
  const r = ETYPES[e.t].r;
  e.brokenT = BRK.time; e.brk = 0; e.brkN = (e.brkN || 0) + 1; clearPattern(e); e.phaseRoar = false;
  e.state = 'air'; e.st = 0; e.vz = 300; e.z = Math.max(1, e.z); e.vx = dir * 140; e.bounced = false; e.jug = 0; e.relift = false; e.dazed = 0;
  G.hitstop = Math.max(G.hitstop, .28); G.shake = Math.max(G.shake, 12); sfx('heavy'); sfx('thud');
  G.nums.push({ wx: e.x, wy: e.y - e.z - 140 * r, v: '무력화!', t: 0, c: '#ffd23a', big: true });
  pxSpawn('burst', 3, e.x, e.y - e.z - 50 * r, SC * .55);
}
function hitEnemy(e, m, dir, mul = 1) {
  if (duelOff() || G.duel && (e.inv > 0 || G.duel.live && e.hp <= 0)) return;   // 결투: 판 사이 · 일어나는 동안은 안 맞아요
  if (e.fake) { fakePop(e); return; }   // 균열 보스 분신: 맞으면 사라져요 (보상 없음)
  if (riftParry(e, m)) return;          // 균열 흑철 기사단장 받아치기 자세 (brain.js)
  if (riftWallBlock(e, m)) return;      // 균열 서리 거인 왕 얼음 거울: 벽 너머 적은 안 맞아요
  const d = ETYPES[e.t], boss = !!d.boss, r = d.r, strong = !!(m.heavy || m.skill) && !m.tick, lift = m.lift || 0;
  const guard = d.guard && !m.pierceGuard && dir === -e.face && e.z <= 0 && ['idle', 'enter', 'wind', 'act', 'rec'].includes(e.state);
  if (guard && lift <= 0) {
    e.vx = dir * 140; e.flash = 0; G.hitstop = Math.max(G.hitstop, .04);
    G.nums.push({ wx: e.x, wy: e.y - 70 * r, v: '막음', t: 0, c: '#9fd3ff', small: true });
    sparks(e.x + e.face * 12, e.y - 34 * r, dir, false, '#bfe6ff'); sfx('block'); return;
  }
  if (guard) G.nums.push({ wx: e.x, wy: e.y - 100 * r, v: '가드 브레이크!', t: 0, c: '#ff9a5a', small: true });
  const airNow = e.z > 0 || e.state === 'air';
  let dmg = m.dmg * mul * (.9 + Math.random() * .2);
  if (e.state === 'down' && !m.downOnly && !(e.brokenT > 0)) dmg *= .6;
  if (airNow) dmg *= Math.max(.5, 1 - .03 * e.jug);              // 띄우기 보정: 오래 띄울수록 약해진다
  if (e.root > 0 && e.vulnK) dmg *= 1 + e.vulnK;                  // 덩굴 화살 Lv5: 묶인 적은 더 아프다
  if (e.markT > 0) dmg *= 1 + MARK.k;                             // 특성 표식: 더 아프다
  dmg *= petDmg(G.p);                                             // 고슴도치 (pet.js)
  dmg *= jobHitK(e, m, airNow, dir);                                    // 처형 · 표식 적 +10% (jobskill.js)
  dmg *= stormTailK(dir);                                         // 폭풍 4세트: 뒤바람 피해 +15% (storm.js)
  dmg *= crabBackK(e, dir);                                        // 게 방패병: 등 뒤는 더 아프다 (water.js)
  const gs = GS();
  if (boss) dmg *= 1 + gs.boss / 100;
  if (boss && e.brokenT > 0) dmg *= BRK.dmgUp;                       // 무력화된 보스는 더 아프다
  if (airNow) dmg *= 1 + gs.air / 100;
  if (gs.ux.includes('exec') && e.hp < e.maxHp * .3) dmg *= 1.25;
  const shade = jobIs('shade') && ((e.markT > 0 && dir === e.face) || G.p.shadeCrit);
  if (shade && G.p.shadeCrit) { G.p.shadeCrit = false; G.p.shadeT = 0; }
  if (jobIs('xbow') && m.arrow) { e.xbN = G.playT - (e.xbT || -9) < 1 ? Math.min(5, (e.xbN || 0) + 1) : 0; e.xbT = G.playT; dmg *= 1 + e.xbN * .04; }   // 석궁사 「연발 장치」
  const sm = !m.tick && !m.clone && G.smoke && G.smoke.find(q => !q.used && inSmoke(q, G.p.x, G.p.y));
  if (sm) { sm.used = true; dmg *= 1.5; G.nums.push({ wx: e.x, wy: e.y - e.z - 128 * r, v: '기습!', t: 0, c: '#c8c8d8', small: true }); }
  const crit = shade || m.critSure || riftCritSure(m) || Math.random() * 100 < critRate() + (airNow && gs.ux.includes('sky') ? 20 : 0);                    // 치명타
  if (crit) dmg *= 1 + critDmg() / 100;
  dmg = mythHit(e, m, dmg);   // 일섬 · 저격 · 땅울림 · 업화 (myth.js)
  dmg = riftHitMul(e, m, dir, dmg);   // 사냥 본능 · 균열 방패 · 보스 부하 · 반사 (brain.js)
  if (hasAf(e, 'iron')) dmg *= .65;
  if (towerRule('glass')) dmg *= 1.5;
  dmg = memHit(e, dmg);   // 약속의 종 힘 (memory.js)
  if (hasScr('atk')) dmg *= 1.15;                                    // 힘의 주문서
  dmg = G.duel ? duelIn(e, m, dmg) : Math.max(1, Math.round(dmg));
  if (e.elite) e.lastHit = G.playT;
  if (!G.awk && !m.tick) G.p.awk = Math.min(100, G.p.awk + (m.skill ? 1.6 : 1.1) * (boss ? 1.3 : 1) * (1 + gs.awk / 100));
  if (G.duel && G.duel.live) liveHitOut(e, m, dmg, dir); else e.hp -= dmg;   // 실시간: 체력은 맞는 쪽이 정해요 (live.js)
  voidClamp(e); e.flash = .1; e.jit = m.stop; G.p.jit = m.stop * .5;
  if (G.dmgLog) G.dmgLog.push([G.playT, dmg]);
  if (d.dummy) { e.lastHit = G.playT; if (e.hp <= 0) e.hp = e.maxHp; }
  if (m.rootHit && !isBoss(e) && !e.dead) { if (!(e.root > 0)) { e.rootT = 0; e.rootOff = undefined; } e.root = Math.max(e.root || 0, m.rootHit); e.vulnK = Math.max(e.vulnK || 0, m.rootVuln || 0); }
  if (m.poison && !e.dead) { poisonE(e, m.poison, mul); if (m.poisonSpread) for (const o of G.enemies) if (o !== e && !o.dead && Math.abs(o.x - e.x) < m.poisonSpread.rx && Math.abs(o.y - e.y) < 60) poisonE(o, m.poison, mul); }
  if (m.mark) { if (!(e.markT > 0)) G.nums.push({ wx: e.x, wy: e.y - e.z - 112 * r, v: '표식', t: 0, c: '#ff8ab0', small: true }); e.markT = MARK.t; }
  if (jobIs('frenzy') && G.p.hp > 0 && !m.tick) G.p.hp = Math.min(CFG.player.hp, G.p.hp + dmg * .03);
  if (m.leech && G.p.hp > 0) { const P = CFG.player, h = Math.max(1, Math.round(dmg * m.leech)); G.p.hp = Math.min(P.hp, G.p.hp + h); if (Math.random() < .35) G.nums.push({ wx: G.p.x, wy: G.p.y - 96, v: '+' + h, t: 0, c: '#7fe08a', small: true }); }
  jobHit(e, m); uniqOnHit(m, crit); mythAfterHit(e, m, dir, mul, crit); petHit(e, m);
  if (crit && !m.tick && G.playT - (G.critFxAt || -9) > .12) { G.critFxAt = G.playT; pxSpawn('crit', 0, e.x, e.y - e.z - 44 * r, SC / .8); }
  if (crit) G.nums.push({ wx: e.x + rand(-10, 10), wy: e.y - e.z - 92 * r, v: dmg + '!', t: 0, c: '#ff5a3c', big: !m.tick, crit: true });
  else G.nums.push({ wx: e.x + rand(-10, 10), wy: e.y - e.z - 86 * r, v: dmg, t: 0, c: strong ? '#ffb43c' : '#ffe27a', big: strong });
  G.combo++; G.comboT = CFG.comboReset; G.maxCombo = Math.max(G.maxCombo, G.combo); G.comboPop = 1;
  if (m.tick) { for (let i = 0; i < 4; i++) G.parts.push({ wx: e.x + rand(-14, 14), wy: e.y - rand(0, 30), vx: rand(-40, 40), vy: rand(-120, -40), life: .3, max: .3, c: '#8fe07a', len: 7 }); }
  else { sparks(e.x, e.y - e.z - 44 * r, dir, strong); sfx(crit ? 'crit' : m.shoot ? 'arrowhit' : strong ? 'heavy' : 'hit'); }
  G.hitstop = Math.max(G.hitstop, m.stop); G.shake = Math.max(G.shake, m.shake || 0);
  mimicHit(e, m, dir, mul);
  jobShare(e, m, dmg);
  if (e.hp <= 0) { jobKill(m); kill(e, dir); jobKillArea(e); return; }
  if (boss && !(e.brokenT > 0)) {
    if (e.brk === undefined) e.brk = brkMax(e);
    e.brk -= dmg / e.maxHp * 100 * BRK.k * (m.tick ? BRK.tick : m.skill || m.heavy ? BRK.skill : 1); e.brkAt = G.playT;
    if (e.brk <= 0) { bossBreak(e, dir); return; }
    e.vx = dir * m.kb * .15;
    if (!['wind', 'act', 'slamPrep', 'leap', 'roar', 'prep', 'charge', 'kpose', 'kneel', 'ksteal', ...(e.tri ? ['shockPrep'] : []), ...PAT_STATES].includes(e.state)) { e.state = 'hurt'; e.st = 0; e.stunT = .14; }
    return;
  }
  if ((e.state === 'prep' || e.state === 'charge') && lift <= 0) return;
  // 바위 갑옷: 평타로는 움찔하지 않는다 (스킬 · 강공격 · 띄우기는 통한다)
  if (d.armor && !strong && !(lift > 0) && !['down', 'getup', 'air'].includes(e.state) && e.z <= 0) { e.vx = dir * m.kb * .1; return; }
  const air = e.z > 0 || e.state === 'air';
  if (e.state === 'down' || e.state === 'getup') {
    if (m.downOnly) { e.state = 'air'; e.vz = 230; e.z = 1; e.jug = Math.max(e.jug, 8); e.vx = dir * 40; e.bounced = true; dust(e.x, e.y, 8); return; }
    if (lift > 0 && (!e.relift || e.brokenT > 0)) { e.relift = true; e.state = 'air'; e.vz = e.brokenT > 0 ? Math.max(300, lift * .8) : 300; e.z = 1; e.jug = Math.max(e.jug, 4); e.vx = dir * m.kb * .4; e.bounced = false; e.inv = 0; }
    else if (e.downHits < 3) { e.downHits++; e.st = Math.max(0, e.st - .15); }
    return;
  }
  if (lift > 0 || air) {
    const sc = Math.max(0, 1 - .1 * e.jug); e.jug++;
    if (sc > .15) e.vz = Math.max(e.vz, lift > 0 ? lift * sc : (m.interval ? 220 : 300) * sc);
    else if (!e.jugMsg) { e.jugMsg = true; G.nums.push({ wx: e.x, wy: e.y - e.z - 110, v: '더 안 떠요', t: 0, c: '#b8c4d0', small: true }); }
    if (!air) e.z = 1;
    e.vx = dir * m.kb * .5; e.state = 'air'; e.st = 0; e.bounced = false;
    if (m.spike && air) { e.vz = -760; e.jug = Math.max(0, e.jug - 2); G.nums.push({ wx: e.x, wy: e.y - e.z - 120, v: '내리꽂기!', t: 0, c: '#ffcf6a', small: true }); }
  } else { e.state = 'hurt'; e.st = 0; e.stunT = m.stun; e.vx = dir * m.kb; e.jug = 0; }
}
// 연막: 안의 적은 주인공을 놓쳐요 (공격 안 함 · 헤맴). 연기 안에서 주인공의 첫 타격 +50%
function spawnSmoke(p, o) {
  G.smoke = G.smoke || [];
  G.smoke.push({ x: p.x, y: p.y, rx: o.rx, ry: o.ry, t: 0, dur: o.dur, used: !!o.mist, mist: o.mist || 0, drink: o.drink || 0, follow: !!o.follow, hide: !!o.hide, mark: !!o.mark, again: !!o.again, poison: o.poison || null, tk: 0, mul: p.dmgMul, seed: Math.random() * 9 });
  dust(p.x, p.y, 14); sfx('wave');
}
const inSmoke = (q, x, y) => { const nx = (x - q.x) / q.rx, ny = (y - q.y) / q.ry; return nx * nx + ny * ny <= 1; };
function updateSmoke(dt) {
  if (!G.smoke || !G.smoke.length) return;
  for (const q of G.smoke) {
    q.t += dt; q.tk -= dt; const tick = q.poison && q.tk <= 0; if (tick) q.tk = .5;
    if (jobSmoke(q, dt)) continue;   // 피안개 (jobskill.js)
    for (const e of G.enemies) {
      if (e.dead || !inSmoke(q, e.x, e.y)) continue;
      e.lostT = .3; if (e.state === 'wind') toIdle(e);
      if (tick) poisonE(e, q.poison, q.mul);
    }
  }
  G.smoke = G.smoke.filter(q => q.t < q.dur);
}
// 독: 쌓일수록(최대 3) 아파요. 0.5초마다 중첩 × 한 번 피해 (보스 · 정예도 걸려요)
const POISON_TICK = { kb: 0, lift: 0, stun: 0, stop: 0, shake: 0, skill: true, tick: true, pierceGuard: true };
function poisonE(e, o, mul) {
  if (!(e.poisN > 0)) { e.poisTk = POISON.tick; G.nums.push({ wx: e.x, wy: e.y - e.z - 100 * ETYPES[e.t].r, v: '독', t: 0, c: '#9ef06a', small: true }); }
  e.poisN = Math.min(POISON.max, (e.poisN || 0) + (o.n || 1)); e.poisT = Math.max(e.poisT || 0, o.dur); e.poisD = o.dmg; e.poisMul = mul; e.poisV = o.vuln || 0; e.poisB = !!o.burst; e.poisO = o;
}
function updatePoison(e, dt) {
  if (!(e.poisN > 0)) return;
  e.poisT -= dt; e.poisTk -= dt;
  if (e.poisTk <= 0) { e.poisTk += POISON.tick; hitEnemy(e, { ...POISON_TICK, dmg: e.poisD * e.poisN }, 1, e.poisMul); }
  if (e.poisT <= 0 || e.dead) e.poisN = 0;
}
// 전설 고유 효과: 맞혔을 때
function uniqOnHit(m, crit) {
  const p = G.p, gs = GS();
  if (crit && gs.ux.includes('vamp') && G.playT - (G.vampAt || -9) > .25) { G.vampAt = G.playT; const v = Math.max(1, Math.round(CFG.player.hp * .015)); p.hp = Math.min(CFG.player.hp, p.hp + v); G.nums.push({ wx: p.x, wy: p.y - 84, v: '+' + v, t: 0, c: '#ff7a9a', small: true }); }
  if (m.skill && !m.tick && !p.manaHit && gs.ux.includes('mana')) { p.manaHit = true; p.mp = Math.min(CFG.player.mp, p.mp + 6); }
}
// 가시 갑주: 맞으면 주변 적에게 반격 (0.6초에 한 번)
const THORN_M = { dmg: 30, kb: 160, stun: .25, stop: .04, shake: 2, tick: true };
function thornBurst(p) {
  if (G.playT - (G.thornAt || -9) < .6) return; G.thornAt = G.playT;
  for (const e of G.enemies) if (!e.dead && Math.abs(e.x - p.x) < 130 && Math.abs(e.y - p.y) < 50) hitEnemy(e, THORN_M, Math.sign(e.x - p.x) || p.face, atkMul());
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; G.parts.push({ wx: p.x, wy: p.y - 40, vx: Math.cos(a) * 300, vy: Math.sin(a) * 200, life: .25, max: .25, c: '#ffa53a', len: 10 }); }
}
/* ───────── 캐릭터 레벨 · 경험치 ───────── */
const XP_DG = [1, 1.5, 2.1, 2.8, 3.6, 4.6, 5.8], XP_DF = [1, 1.6, 2.4, 3.4];
const xpMul = () => G && (G.mem || G.void) ? XP_DG[6] : G && G.tower ? (XP_DG[towerTier(G.tower.f)] || 1) * (1 + .04 * G.tower.f) : (XP_DG[DUNGEONS.indexOf(DUNGEON)] || 1) * (XP_DF[DIFFS.indexOf(DIFF)] || 1);
const xpOf = e => Math.max(1, Math.round(ETYPES[e.t].hp / 8 * xpMul() * (G.mem ? memXp(e) : voidMul(e.t, 'xp')) * (e.elite ? 3 : e.small ? .3 : 1)));
function gainXp(n) {
  if (noReward()) return;
  const sl = slot(); G.xp = (G.xp || 0) + n; if (sl.lv >= LV_MAX) return;
  sl.xp += n;
  while (sl.lv < LV_MAX && sl.xp >= xpNeed(sl.lv)) { sl.xp -= xpNeed(sl.lv); sl.lv++; levelUp(sl.lv); }
  if (sl.lv >= LV_MAX) sl.xp = 0;
}
function levelUp(lv) {
  const p = G.p, P = CFG.player, k = lvHp(lv) / lvHp(lv - 1);
  P.hp = Math.round(P.hp * k); p.hp = Math.min(P.hp, Math.round(p.hp * k + P.hp * .3)); p.mp = Math.min(P.mp, p.mp + P.mp * .3);
  refreshMoves(); G.lvPop = 2.4; G.lvUps = (G.lvUps || 0) + 1; sfx('lvup');
  for (let i = 0; i < 18; i++) G.parts.push({ wx: p.x + rand(-26, 26), wy: p.y - rand(0, 80), vx: rand(-60, 60), vy: rand(-260, -120), life: .7, max: .7, c: i % 2 ? '#ffe27a' : '#fff6c8', len: 8 });
  for (const t of jobLvt(CH.id, curJob(), lv)) if (t.L === lv) (G.tipQ = G.tipQ || []).unshift(`갈래 성장 — ${jobName()} Lv${lv}: ${t.n} (${t.d})`);
  for (const key of ['A', 'S', 'D', 'F']) TRAIT_LV[key].forEach((L, i) => { const t = traitsOf(CH.id, CH.keys[key])[i]; if (L === lv && t) (G.tipQ = G.tipQ || []).unshift(`특성 열림 — ${CH.moves[CH.keys[key]].name}: ${t.n} (${t.d})`); });
  { const i = JOB_NTRAIT.indexOf(lv), L = i < 0 ? [] : SKEYS.map(k => SK[k]).filter(id => jobMorph(CH.id, curJob(), id)); for (const id of L) (G.tipQ = G.tipQ || []).unshift(`특성 열림 — ${MOVES[id].name}: ${traitsFor(CH.id, id, curJob())[i].n} (${traitsFor(CH.id, id, curJob())[i].d})`); }   // 끼운 뽑기 스킬만 알려요
}
function kill(e, dir) {
  if (G.duel) { e.state = 'air'; e.st = 0; e.z = Math.max(1, e.z); e.vz = 380; e.vx = dir * 260; e.bounced = true; return; }   // 결투: 보상 없이 쓰러지기만
  if (ETYPES[e.t].deathLava) lavaSpot(e.x, e.y, 70, 5); // 용암 골렘: 쓰러진 자리에 용암
  coralBurst(e);   // 산호 골렘: 산호 조각 (water.js)
  rockBurst(e);    // 돌 포탑: 돌 조각 (storm.js)
  if (e.t === 'titan') stormClearBoss();   // 거신이 쓰러지면 돌풍 · 회오리 · 폭풍의 눈도 끝
  if (e.t === 'priestess') waterClearBoss();   // 무녀가 쓰러지면 밀물 · 소용돌이도 끝
  e.dead = true; e.deadT = 0; e.state = 'dying'; e.vz = 520; sfx('edie'); dropLoot(e); e.z = Math.max(e.z, 1); e.vx = dir * 260; gainXp(xpOf(e));
  if (hasAf(e, 'split')) for (const s of [-1, 1]) {   // 분열: 작은 졸개 둘
    const c = makeEnemy(e.t, clamp(e.x + s * 50, 60, RW - 60), clamp(e.y + s * 16, CFG.floorTop + 10, CFG.floorBot - 10)); c.hp = c.maxHp = Math.max(1, Math.round(c.maxHp * .4)); c.small = true; c.noBox = e.noBox; c.atkCd = 1.2 + Math.random();
    G.enemies.push(c);
  }
  if (isBoss(e)) { petJoy('game'); G.hitstop = .4; G.shake = 16; sfx('roar'); }
  else if (ruleOn('boom') && !e.small) castZone(e.x, e.y, 46, .7, 14, 'bomb');   // 오늘의 던전 '폭발'
  mythKill(e);   // 독의 숲 · 피의 흥분 (myth.js)
  riftKill(e);   // 균열 씨앗 · 방패 풀기 · 조각 (brain.js)
  voidKill(e);   // 공허의 왕: 바로 저장 → 엔딩 (void.js)
  memKill(e);   // 기억: 규칙 밀어내기 · 그림자 뒤 치우기 (memory.js)
  recKill(e);   // 도감 · 업적 (records.js)
}
/* ───────── 얼음 동굴: 빙판 · 냉기 · 고드름 ───────── */
const ICE_FRICTION = 2.2;   // 빙판에서 원하는 속도로 붙는 빠르기 (작을수록 더 미끄러움)
const onIce = (x, y) => G.ice && G.ice.some(q => q.r ? ((x - q.x) / q.r) ** 2 + ((y - q.y) / (q.r * .45)) ** 2 < 1 : x >= q.x0 && x <= q.x1 && y >= q.y0 && y <= q.y1);
function iceSpot(x, y, r, life) { if (G.ice && G.ice.filter(q => q.r).length < 14) G.ice.push({ x: clamp(x, 30, RW - 30), y: clamp(y, CFG.floorTop, CFG.floorBot), r, life, t: 0, seed: Math.floor(x) }); }
function chillP(sec) { const p = G.p; if (!(sec > 0)) return; if (!(p.chillT > 0)) G.nums.push({ wx: p.x, wy: p.y - 110, v: '냉기', t: 0, c: '#9fdcff', small: true }); p.chillT = Math.max(p.chillT || 0, sec); }
const ICICLE_M = () => GRAB_M(26, { lift: 300, kb: 60, stun: .6, shake: 4 });
function updateIce(dt) {
  if (!G.ice) return;
  for (const q of G.ice) if (q.r) q.t += dt;
  G.ice = G.ice.filter(q => !q.r || q.t < q.life);
  const r = G.room; if (!r.icicle || G.mode !== 'play' || r.cleared) return;
  G.icT -= dt;
  if (G.icT <= 0) { // 고드름: 플레이어 근처에 하나, 가끔 적 위에도 하나
    G.icT = r.icicle * rand(.8, 1.2); const p = G.p;
    castZone(p.x + p.vx * .5 + rand(-50, 50), p.y + rand(-14, 14), 44, 1.05, 14, 'icicle');
    const al = G.enemies.filter(e => !e.dead && !isBoss(e));
    if (al.length && Math.random() < .5) { const e = al[Math.floor(Math.random() * al.length)]; castZone(e.x, e.y, 44, 1.05, 14, 'icicle'); }
  }
}
/* ───────── 용암 심연: 용암 웅덩이 · 화상 · 용암 분출 ───────── */
const BURN = { tick: .5, dmg: 4, lavaE: .035 };   // 화상: .5초마다 4 (난이도 공격력 배율) · 용암에 선 적: .5초마다 최대 체력의 3.5%
const onLava = (x, y) => G.lava && G.lava.some(q => q.r ? ((x - q.x) / q.r) ** 2 + ((y - q.y) / (q.r * .45)) ** 2 < 1 : x >= q.x0 && x <= q.x1 && y >= q.y0 && y <= q.y1);
function lavaSpot(x, y, r, life) { if (G.lava && G.lava.filter(q => q.r).length < 18) G.lava.push({ x: clamp(x, 30, RW - 30), y: clamp(y, CFG.floorTop, CFG.floorBot), r, life, t: 0, seed: Math.floor(x) }); }
function burnP(sec) {
  const p = G.p; if (!(sec > 0) || G.mode !== 'play' || ['dead', 'victory', 'awk'].includes(p.state)) return;
  if (!(p.burnT > 0)) { G.nums.push({ wx: p.x, wy: p.y - 110, v: '화상', t: 0, c: '#ffb07a', small: true }); p.burnTk = BURN.tick; }
  p.burnT = Math.max(p.burnT || 0, sec);
}
function statP(o) { chillP(o.chill); burnP(o.burn); }
function updateLava(dt) {
  if (!G.lava) return;
  for (const q of G.lava) if (q.r) q.t += dt;
  G.lava = G.lava.filter(q => !q.r || q.t < q.life);
  const p = G.p; if (G.mode !== 'play') return;
  if (p.z <= 0 && onLava(p.x, p.y) && p.state !== 'dead') burnP(1);   // 용암 위에 서 있으면 계속 탄다 (점프하면 괜찮아요)
  if (p.burnT > 0) {
    p.burnT -= dt; p.burnTk -= dt;
    if (Math.random() < dt * 14) G.parts.push({ wx: p.x + rand(-16, 16), wy: p.y - rand(10, 70), vx: rand(-20, 20), vy: rand(-120, -60), life: .45, max: .45, c: Math.random() < .5 ? '#ff8a3a' : '#ffd27a', len: 5 });
    if (p.burnTk <= 0 && p.hp > 1) { // 화상은 밀려나지 않고 조금씩 깎여요. 화상만으로는 쓰러지지 않아요
      p.burnTk += BURN.tick; const dm = Math.min(p.hp - 1, Math.max(1, Math.round(BURN.dmg * DIFF.dmg * defMul())));
      p.hp -= dm; G.nums.push({ wx: p.x + rand(-10, 10), wy: p.y - p.z - 80, v: dm, t: 0, c: '#ff9a4a', small: true });
    }
  }
  for (const e of G.enemies) { // 불 속성이 아닌 적도 용암에 데어요 (보스는 빼고)
    if (e.dead || e.z > 0 || isBoss(e) || ETYPES[e.t].fire || ETYPES[e.t].dummy || !onLava(e.x, e.y)) continue;
    e.lavaT = (e.lavaT || 0) - dt; if (e.lavaT > 0) continue; e.lavaT = BURN.tick;
    const dm = Math.max(4, Math.round(e.maxHp * BURN.lavaE)); e.hp -= dm; e.flash = .08;
    G.nums.push({ wx: e.x, wy: e.y - 80 * ETYPES[e.t].r, v: dm, t: 0, c: '#ff9a4a', small: true });
    if (e.hp <= 0) kill(e, e.face * -1);
  }
  const r = G.room; if (!r.vent || r.cleared) return;
  G.vtT -= dt;
  if (G.vtT <= 0) { // 용암 분출: 플레이어 근처에 하나, 가끔 적 위에도 하나
    G.vtT = r.vent * rand(.8, 1.2);
    castZone(p.x + p.vx * .5 + rand(-50, 50), p.y + rand(-14, 14), 48, 1.1, 16, 'erupt');
    const al = G.enemies.filter(e => !e.dead && !isBoss(e) && !ETYPES[e.t].fire);
    if (al.length && Math.random() < .5) { const e = al[Math.floor(Math.random() * al.length)]; castZone(e.x, e.y, 48, 1.1, 16, 'erupt'); }
  }
}
// 화염 군주 불기둥 행진: 세 줄 중 두 줄을 따라 불기둥이 보스 앞에서 플레이어 쪽으로 차례로 솟아요. 빈 줄로 옮겨 피해요
function flameMarch(e, d) {
  const p = G.p, dm = Math.round(d.dmg * .7), dir = Math.sign(p.x - e.x) || e.face, gap = Math.floor(Math.random() * 3);
  G.shake = Math.max(G.shake, 8); sfx('heavy'); pxSpawn('land', 0, e.x, e.y + 2, SC * .8);
  const mid = clamp(p.y, CFG.floorTop + 70, CFG.floorBot - 70);
  [-70, 0, 70].forEach((o, L) => { if (L === gap) return; for (let i = 0; i < 9; i++) castZone(e.x + dir * (70 + i * 80), mid + o, 46, .65 + i * .12, dm, 'erupt'); });
}
// 화염 군주 용암 해일: 바닥 네 줄을 따라 용암 파도가 양쪽으로 밀려와요. 한 줄은 비어 있어요 (두 번). 점프로도 넘을 수 있어요
function lavaTide(e, d) {
  G.shake = Math.max(G.shake, 10); sfx('heavy'); sfx('thud'); dust(e.x, e.y, 16); pxSpawn('land', 0, e.x, e.y + 2, SC * .8);
  const dm = Math.round(d.dmg * .65), lanes = [0, 1, 2, 3].map(i => CFG.floorTop + 18 + i * 38);
  for (let v = 0; v < 2; v++) {
    const gap = Math.floor(Math.random() * 4);
    lanes.forEach((y, L) => { if (L === gap) return; for (const s of [1, -1]) G.projs.push({ own: 'e', kind: 'wave', lava: true, x: e.x + s * 50, y, z: 0, vx: s * 430, life: 2.6, dmg: dm, rot: 0, delay: v * .9, burn: 1.6 }); });
  }
}
function hurtPlayer(dmg, dir, down) {
  const p = G.p; if (memSafe() || duelOff()) return false;
  if (G.mode === 'play' && p.state === 'dodge' && p.st < .22 && !p.jdUsed) { justDodge(dir); return false; }
  if (G.mode !== 'play' || p.inv > 0 || ['dodge', 'down', 'getup', 'dead', 'victory', 'awk'].includes(p.state)) return false;
  if (p.iframe) { // 무적 프레임: 흘려베기면 막아내고 반격 준비
    if (p.move && MOVES[p.move].parry && !p.parried) {
      const pm = MOVES[p.move], pk = keyOf(p.move);
      if (pm.parryMp) { p.mp = Math.min(CFG.player.mp, p.mp + pm.parryMp); G.nums.push({ wx: p.x, wy: p.y - 74, v: '+' + pm.parryMp + ' MP', t: 0, c: '#8fd0ff', small: true }); }
      if (pm.parryCd && pk) p.cds[pk] *= pm.parryCd;
      if (pm.parryBoom) { aoe(p.x, p.y, pm.parryBoom, p.dmgMul, { ...pm, mark: pm.parryBoom.mark, rootHit: pm.parryBoom.root || pm.rootHit }); G.efx.push({ k: 'after', wx: p.x - p.face * 50, wy: p.y, face: p.face, f: jobFrame(heroFrame(p, 0)), t: 0, dur: .5 }); G.efx.push({ k: 'after', wx: p.x + p.face * 50, wy: p.y, face: -p.face, f: jobFrame(heroFrame(p, 0)), t: 0, dur: .5 }); }
      if (pm.parryHeal) { const h = Math.round(CFG.player.hp * pm.parryHeal * (p.bloodT > 0 ? 2 : 1)); p.hp = Math.min(CFG.player.hp, p.hp + h); G.nums.push({ wx: p.x, wy: p.y - 120, v: '+' + h, t: 0, c: '#7fe08a', small: true }); }
      if (pm.parryRage) { p.rageT = pm.parryRage; G.nums.push({ wx: p.x, wy: p.y - 136, v: '광폭!', t: 0, c: '#ff6a6a', small: true }); }
      jobParry(p, pm); p.parried = true; sfx('block'); G.hitstop = Math.max(G.hitstop, .08); sparks(p.x + p.face * 20, p.y - 50, -dir, true, '#e6d4ff'); G.nums.push({ wx: p.x, wy: p.y - 96, v: '흘려냄', t: 0, c: '#d9b8ff', small: true }); }
    return false;
  }
  if (CUR_E && CUR_E.elite) dmg *= CUR_E.raged ? 1.6 : 1.25;
  if (towerRule('glass')) dmg *= 1.5;
  dmg *= MON.dmg;   // 몬스터 전체 세기 (config.js)
  if (CUR_E) dmg *= voidMul(CUR_E.t, 'dmg');   // 공허의 틈: 원래 던전에 맞춘 세기 (투사체 · 바닥은 voidTag)
  if (hasScr('def')) dmg *= .85;   // 수호의 주문서
  dmg *= tideHurtK(p);   // 심해 4세트: 물 위 받는 피해 -20% (water.js)
  dmg = Math.max(1, Math.round(dmg * DIFF.dmg * defMul() * (setN('wall') >= 4 && p.hp < CFG.player.hp * .5 ? .8 : 1) * (jobIs('heavy') ? .9 : 1) * jobHurtK()));
  if (hasU('thorn')) thornBurst(p);
  dmg = riftHurt(p, dmg);   // 균열 바위 4세트 (brain.js)
  dmg = mythHurt(p, dmg); if (dmg <= 0) { G.hitstop = Math.max(G.hitstop, .04); sfx('block'); return false; }   // 수호 보호막이 다 막음
  if (G.duel) dmg = duelCap('me', dmg);   // 결투: 1초에 깎이는 양 (duel.js)
  if (hasAf(CUR_E, 'vamp') && !CUR_E.dead) { const h = Math.round(CUR_E.maxHp * .06); CUR_E.hp = Math.min(CUR_E.maxHp, CUR_E.hp + h); G.nums.push({ wx: CUR_E.x, wy: CUR_E.y - 100, v: '+' + h, t: 0, c: '#ff7ab0', small: true }); }
  p.hp = Math.max(voidMinHp(), p.hp - dmg); mythAfterHurt(p); petHurt(p); G.hitsTaken++; G.flashRed = .5; p.awk = Math.min(100, p.awk + 4);
  G.shake = Math.max(G.shake, down ? 9 : 5); G.hitstop = Math.max(G.hitstop, down ? .08 : .05);
  G.nums.push({ wx: p.x, wy: p.y - p.z - 84, v: dmg, t: 0, c: '#ff5a4a', big: down });
  if (jobIs('heavy') && p.state === 'move' && p.move && MOVES[p.move].skill && p.hp > 0) { // 철갑: 안 밀린다
    G.nums.push({ wx: p.x, wy: p.y - p.z - 110, v: '철갑', t: 0, c: '#ffb05a', small: true }); sfx('block'); return true;
  }
  if (G.duel && !CUR_E && !down && p.hp > 0 && duelFlinch()) return true;   // 결투: 화살은 잠깐에 한 번만 멈칫
  p.move = null; p.vy = 0; p.chain = 0;
  if (down || p.hp <= 0) { p.state = 'down'; p.st = 0; p.vx = dir * 260; p.vz = Math.max(p.vz, 380); }
  else { p.state = 'hurt'; p.st = 0; p.stunT = .32; p.vx = dir * 200; windPushK(p, dir); }   // 바람 기사 찌르기는 크게 밀려요 (storm.js)
  sfx('hurt'); if (p.hp > 0) voice('hurt'); return true;
}

// 저스트 회피: 백스텝 직후 0.22초 안에 공격이 닿으면 시간이 느려지고 반격이 강해진다
function justDodge(dir) {
  const p = G.p; p.jdUsed = true; p.jd = hasU('mirage') ? 4 : 2.5; p.inv = Math.max(p.inv, .5);
  if (jobIs('shade')) { p.shadeT = 1.5; p.shadeCrit = true; p.inv = Math.max(p.inv, 1.2); G.nums.push({ wx: p.x, wy: p.y - 130, v: '은신', t: 0, c: '#b48cff', small: true }); }
  p.mp = Math.min(CFG.player.mp, p.mp + 10); p.awk = Math.min(100, p.awk + 8);
  G.slowT = .55; G.jdFlash = .5; sfx('block'); sfx('flash');
  G.nums.push({ wx: p.x, wy: p.y - 112, v: '저스트 회피!', t: 0, c: '#9fe8ff', big: true }); mythJust(p);
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; G.parts.push({ wx: p.x, wy: p.y - 46, vx: Math.cos(a) * 420, vy: Math.sin(a) * 300, life: .3, max: .3, c: '#bff3ff', len: 14 }); }
}
// 각성기
function tryAwk() {
  const p = G.p;
  if (G.duel && (duelOff() || G.duel.awkMe)) { G.denyK = 'V'; G.denyT = .4; if (!duelOff()) { G.msg = '각성기는 한 경기에 한 번이에요'; G.msgT = 1.4; } sfx('deny'); return; }
  if (G.awk || p.awk < 100 || p.z > 0 || !['idle', 'walk', 'move', 'hurt'].includes(p.state)) { if (p.awk < 100) { G.denyK = 'V'; G.denyT = .4; sfx('deny'); } return; }
  p.awk = 0; p.state = 'awk'; p.st = 0; p.move = null; p.vx = 0; p.iframe = false;
  G.awk = { t: 0, d: awkOf(), done: new Set() }; G.awkFx = []; G.waveBanner = 0; G.tipT = 0;
  sfx('roar'); sfx('charge'); voice('awk'); G.shake = 6;
  if (G.duel) { G.duel.awkMe = true; G.duel.awkD = 0; return; }
  recStat('awk'); qEvent('awk');
}
function awkTargets() { return G.enemies.filter(e => !e.dead && e.x > G.camX - 40 && e.x < G.camX + W + 40); }
function awkHit(m, k) {
  const p = G.p;
  for (const e of awkTargets()) {
    hitEnemy(e, m, Math.sign(e.x - p.x) || p.face, atkMul() * k * awkK());
    sparks(e.x + rand(-14, 14), e.y - e.z - 44, Math.sign(e.x - p.x) || 1, true, G.awk.d.col2);
  }
}
function updateAwk(dt) {
  const A = G.awk, d = A.d, p = G.p, t0 = A.t; A.t += dt; const t = A.t;
  const at = x => t0 < x && t >= x, S = AWK_STY[d.sty] || {};
  if (at(AWK_CUT)) { sfx('flash'); G.shake = 8; }
  if (S.step) S.step(A, at, t0, t);
  if (d.hits) d.hits.forEach((h, i) => { if (at(h)) {
    awkHit(AWK_HIT, d.hitK || 1); sfx(i % 2 ? 'hit' : 'heavy');
    const y = rand(CFG.floorTop - 120, CFG.floorTop + 60), a = CH.id === 'mujin' ? 0 : rand(-.5, .5);
    if (S.line) G.awkFx.push({ x: G.camX + W / 2, y, a, t: 0, dur: CH.id === 'mujin' ? .35 : .22, w: CH.id === 'mujin' ? 9 : 5 });
  } });
  if (d.rain && t >= d.rain[0] && t < d.rain[1]) {
    const n = d.rain[2], k0 = Math.floor((t0 - d.rain[0]) / (d.rain[1] - d.rain[0]) * n), k1 = Math.floor((t - d.rain[0]) / (d.rain[1] - d.rain[0]) * n);
    for (let k = Math.max(0, k0 + 1); k <= k1; k++) {
      const tg = awkTargets(), e = tg.length && k % 2 ? tg[k % tg.length] : null;
      const x = e ? e.x + rand(-20, 20) : G.camX + rand(40, W - 40), y = e ? e.y : rand(CFG.floorTop, CFG.floorBot);
      G.projs.push({ own: 'p', kind: 'fall', x, y, z: 520, vz: -1500, vx: 60, delay: 0, life: 4, m: AWK_HIT, mul: atkMul() * .7 * awkK(), hit: new Set() });
      if (k % 4 === 0) sfx('shoot');
    }
  }
  if (at(d.fin)) {
    awkHit(AWK_FIN, d.finK || 1); sfx('awkboom'); G.hitstop = .22; G.shake = 16;
    if (S.line) G.awkFx.push({ x: G.camX + W / 2, y: CFG.floorTop - 30, a: 0, t: 0, dur: .5, w: 26, fin: true });
  }
  for (const f of G.awkFx) f.t += dt; G.awkFx = G.awkFx.filter(f => f.t < f.dur);
  if (t >= AWK_END) { G.awk = null; p.state = 'idle'; p.st = 0; p.inv = .6; p.z = 0; p.vz = 0; }
}

/* ───────── 몬스터 ───────── */
function walkTo(e, tx, ty, sp, dt) {
  const ddx = tx - e.x, ddy = ty - e.y;
  sp *= eSpd(e);
  e.vx = Math.abs(ddx) > 6 ? Math.sign(ddx) * sp : 0;
  if (Math.abs(ddy) > 3) e.y += Math.sign(ddy) * sp * .6 * dt;
  e.walking = e.vx !== 0 || Math.abs(ddy) > 3;
}
const attackers = () => G.enemies.filter(o => !o.dead && ETYPES[o.t].ai === 'gob' && (o.state === 'wind' || o.state === 'act')).length;
function toIdle(e) { e.state = 'idle'; e.st = 0; e.vx = 0; e.relift = false; }
function updateEnemy(e, dt) {
  const d = ETYPES[e.t], p = G.p;
  aquaTick(e, dt);   // 신전: 상어 숨기 · 물 위 회복 (water.js)
  stormTick(e, dt);  // 첨탑: 포탑 고정 · 그리폰 내려앉기 (storm.js)
  // 덩굴에 묶임: 일반 적은 꼼짝 못 하고, 보스는 느려진다
  if (e.rootOff !== undefined && !(e.root > 0)) e.rootOff += dt; // 풀린 덩굴이 부서지는 시간
  if (e.root > 0 && !e.dead) {
    e.rootT = (e.rootT || 0) + dt; e.root -= dt; if (e.root <= 0) { e.vulnK = 0; e.rootOff = 0; }
    if (d.boss) dt *= .55;
    else if (['idle', 'enter', 'wind', 'rec', 'hurt', 'prep', 'charge'].includes(e.state)) { if (e.state !== 'hurt') { e.state = 'hurt'; e.st = 0; } e.stunT = Math.max(e.stunT || 0, e.st + .1); e.vx *= .5; }
  }
  e.st += dt; e.markT = Math.max(0, (e.markT || 0) - dt); e.flash = Math.max(0, e.flash - dt); e.inv = Math.max(0, e.inv - dt); e.atkCd -= dt * DIFF.spd * eSpd(e); if (e.elite && !e.dead) updateElite(e, dt); e.walking = false; e.dazed = Math.max(0, (e.dazed || 0) - dt); e.lostT = Math.max(0, (e.lostT || 0) - dt);
  if (e.dead) { // 사라지기 시작할 때 연기 (보스는 영혼이 떠오름)
    const was = e.deadT; e.deadT += dt; physicsE(e, dt);
    if (was < .7 && e.deadT >= .7) { const r = ETYPES[e.t].r; isBoss(e) ? pxSpawn('soul', 0, e.x, e.y, SC * .7 / r) : pxSpawn('poof', 0, e.x, e.y - e.z, SC * 1.1 / r); }
    return;
  }
  updatePoison(e, dt); if (e.dead) return;
  const dx = p.x - e.x, dy = p.y - e.y, adx = Math.abs(dx);
  const alive = G.mode === 'play' && p.state !== 'dead';
  const boss = !!d.boss, enr = boss && e.hp < e.maxHp * .3;
  if (boss) { // 무력화 시간 · 게이지 회복
    if (e.brk === undefined) e.brk = brkMax(e);
    if (e.brokenT > 0) { e.brokenT -= dt; if (e.brokenT <= 0) { e.brokenT = 0; e.brk = brkMax(e); G.nums.push({ wx: e.x, wy: e.y - 130 * d.r, v: '일어남', t: 0, c: '#ffb0a0', small: true }); } }
    else if (e.brk < brkMax(e) && G.playT - (e.brkAt || 0) > BRK.regenWait) e.brk = Math.min(brkMax(e), e.brk + BRK.regen * dt);
  }
  if (enr && !e.enraged && !d.void) { e.enraged = true; G.msg = `${d.name} — 분노!`; G.msgT = 2; G.shake = 8; sfx('roar'); }
  if (boss && PHASES[e.t] && !(e.brokenT > 0) && e.z <= 0 && ['idle', 'rec', 'hurt', 'enter'].includes(e.state)) {
    const ph = e.phase || 0, P = PHASES[e.t][ph];
    if (P && e.hp < e.maxHp * P.at) {
      e.phase = ph + 1; clearPattern(e); e.state = 'roar'; e.st = 0; e.phaseRoar = true; e.inv = 1; e.vx = 0; e.forceP = P.k;
      G.msg = `${d.name} ${ph + 2}단계 — ${P.name}!`; G.msgT = 2.4; G.shake = 10; sfx('roar');
      if (d.rift) { popFakes(e); riftPhase(e, P, ph + 1); }   // 균열 보스: 부하 · 폭주 (brain.js)
    }
  }
  switch (e.state) {
    case 'enter': e.face = dx >= 0 ? 1 : -1; walkTo(e, p.x - Math.sign(dx) * 90, p.y + e.yOff, d.speed * 1.2, dt); if (e.st > .7) toIdle(e); break;
    case 'idle': think(e, d, dx, dy, adx, dt, alive, enr); break;
    case 'wind': e.vx = 0; if (e.st >= (e.fastWind ? .3 : d.wind * (enr ? .7 : 1) * (e.windMul || 1))) { e.state = 'act'; e.st = 0; e.hitDone = false; e.fastWind = false; e.windMul = 1; } break;
    case 'act':
      if (!e.hitDone) {
        e.hitDone = true;
        if (d.ai === 'sling') { if (!riftThrow(e, d)) throwProj(e, d); }
        else if (d.ai === 'mage') { castZone(p.x + p.vx * .35, p.y, 62, .9, d.dmg, d.zone || 'magic', d.chill); sfx('wave'); }
        else { const ddx = (p.x - e.x) * e.face; if (ddx > -10 && ddx < d.reach && Math.abs(dy) < CFG.depthTol * (boss ? 1.6 : 1) && p.z < 70 && hurtPlayer(d.dmg, e.shoveDir || e.face, boss || d.armor || !!e.shoveDir)) statP(d); e.shoveDir = 0; if (boss) { G.shake = Math.max(G.shake, 4); sfx('heavy'); } }
      }
      if (e.st >= .12 && !riftCombo(e, d)) { e.state = 'rec'; e.st = 0; e.recRow = 'attack'; }
      break;
    case 'rec': if (e.blinkLeft > 0 && e.st >= .3) { e.blinkLeft--; blinkOut(e); } else if (e.st >= d.rec * (enr ? .7 : 1)) toIdle(e); break;
    case 'kpose': kingPose(e, d, dt); break;   // 공허의 왕 (void.js)
    case 'kneel': e.vx = 0; if (e.st >= e.kneelT) toIdle(e); break;
    case 'ksteal': break;
    case 'hurt': e.vx *= Math.exp(-(e.z <= 0 && onIce(e.x, e.y) ? 1.3 : 9) * dt); if (e.st >= e.stunT) toIdle(e); break;
    case 'down': e.vx *= Math.exp(-(onIce(e.x, e.y) ? 1.1 : 8) * dt); if (e.st >= .85 && !(e.brokenT > 0)) { e.state = 'getup'; e.st = 0; e.inv = .4; } break;
    case 'getup': e.vx = 0; if (e.st >= .35) { toIdle(e); e.atkCd = Math.min(e.atkCd, .3); e.downHits = 0; } break;
    case 'slamPrep': e.vx = 0; if (e.st >= .45 * (enr ? .7 : 1)) { e.state = 'leap'; e.st = 0; e.sx = e.x; e.sy = e.y; e.tx = p.x; e.ty = p.y; } break;
    case 'leap': {
      const T = .75, k = Math.min(1, e.st / T);
      e.x = lerp(e.sx, e.tx, k); e.y = lerp(e.sy, e.ty, k); e.z = Math.sin(Math.PI * k) * 220; e.vx = 0; e.vz = 0;
      if (k >= 1) {
        e.z = 0; G.shake = 13; sfx('heavy'); sfx('thud'); dust(e.x, e.y, 18);
        d.draw === 'golem' && boss ? pxSpawn('quake', 0, e.x, e.y + 4, .8) : pxSpawn('land', 0, e.x, e.y + 2, SC * .75);
        if (Math.abs(p.x - e.x) < 115 && Math.abs(p.y - e.y) < 45 && p.z < 50 && hurtPlayer(d.slam, Math.sign(p.x - e.x) || 1, true)) statP(d);
        if (d.moves && d.moves.fallKind === 'icicle') for (const s of [1, -1]) iceSpot(e.x + s * 70, e.y, 60, 7); // 얼음 거인이 내려찍은 자리는 빙판
        if (boss && d.fire) for (const s of [1, -1]) lavaSpot(e.x + s * 75, e.y, 52, 4.5); // 화염 군주가 내려찍은 자리는 용암
        if (e.leapLeft > 0) { e.leapLeft--; e.state = 'slamPrep'; e.st = .45 * (enr ? .7 : 1) - .25; e.face = p.x >= e.x ? 1 : -1; } // 연속 찍기
        else { e.state = 'rec'; e.st = 0; e.recRow = 'slam'; }
      }
      break;
    }
    case 'prep': e.vx = 0; sharkDive(e); griffonSoar(e); if (Math.random() < .3) dust(e.x - e.face * 12, e.y, 1); if (e.st >= d.charge.prep * (enr ? .7 : 1)) { e.state = 'charge'; e.st = 0; e.hitDone = false; sfx('charge'); } break;
    case 'charge': {
      e.vx = e.face * d.charge.speed * (enr ? 1.15 : 1) * sharkK(e); e.walking = true;
      if (!e.hitDone && !e.fake && Math.abs(p.x - e.x) < 30 * Math.max(1, d.r) && Math.abs(dy) < CFG.depthTol * (boss ? 1.5 : 1) && p.z < 45 && hurtPlayer(boss ? d.dmg * 1.2 : d.dmg, e.face, true)) { e.hitDone = true; statP(d); }
      if (Math.random() < .5) dust(e.x - e.face * 22, e.y, 1);
      if (d.trail && (e.trT = (e.trT || 0) - dt) <= 0) { e.trT = .14; lavaSpot(e.x - e.face * 24, e.y, 30, 2.4); } // 화염 사냥개: 달린 자리에 불길
      if (e.x <= 24 || e.x >= RW - 24) { e.chargeLeft = 0; e.vx = -e.face * 120; e.state = 'hurt'; e.st = 0; e.stunT = boss ? .9 : 1.4; e.dazed = e.stunT; G.shake = Math.max(G.shake, 7); sfx('thud'); dust(e.x, e.y, 10); }
      else if (e.st >= d.charge.dur) {
        if (e.chargeLeft > 0) { e.chargeLeft--; e.state = 'prep'; e.st = d.charge.prep * (enr ? .7 : 1) - .3; e.vx = 0; e.face = p.x >= e.x ? 1 : -1; } // 연속 돌진
        else if (e.fake) fakePop(e);   // 분신 돌진의 가짜는 끝나면 사라져요
        else if (d.rmove === 'turn' && !e.turned) riftTurn(e, d);   // 균열 멧돼지: 한 번 꺾어 다시
        else { e.state = 'rec'; e.st = 0; e.vx = 0; e.recRow = 'attack'; e.turned = false; if (d.rift && d.boss) popFakes(e); }
      }
      break;
    }
    case 'shockPrep': e.vx = 0; if (e.st >= .6 * (enr ? .7 : 1)) { if (e.tri) { e.tri = false; triWave(e, d); } else if (e.tide) { e.tide = false; lavaTide(e, d); } else bossShock(e, d); e.state = 'rec'; e.st = 0; e.recRow = d.shockRow || 'attack'; } break;
    case 'held': e.vx = 0; if (G.p.state !== 'grab' || G.p.grabE !== e) { e.state = 'hurt'; e.st = 0; e.stunT = .3; e.z = Math.max(e.z, .1); } break; // 놓치면 풀려남
    case 'spinPrep': e.vx = 0; if (e.st >= .6) { e.state = 'spin'; e.st = 0; e.spinHit = 0; sfx('charge'); } break;
    case 'spin': { // 도끼 회오리: 빙글빙글 돌며 쫓아온다 (0.4초마다 한 번 맞음)
      walkTo(e, p.x, p.y, d.speed * 1.7, dt); e.face = Math.floor(e.st * 14) % 2 ? 1 : -1; e.spinHit -= dt;
      if (e.spinHit <= 0 && Math.abs(p.x - e.x) < 100 && Math.abs(p.y - e.y) < 40 && p.z < 60 && hurtPlayer(Math.round(d.dmg * .55), Math.sign(p.x - e.x) || 1, false)) e.spinHit = .4;
      if (Math.random() < .4) dust(e.x + rand(-40, 40), e.y, 1);
      if (e.st >= 1.8) { e.state = 'rec'; e.st = 0; e.vx = 0; e.recRow = 'attack'; e.face = p.x >= e.x ? 1 : -1; }
      break;
    }
    case 'rainPrep': e.vx = 0; if (e.st >= .7) { if (e.ring) { e.ring = false; iceRing(e, d); } else if (e.march) { e.march = false; flameMarch(e, d); } else rockRain(e, d); e.state = 'rec'; e.st = 0; e.recRow = d.shockRow || 'attack'; } break;
    case 'blinkOut': e.vx = 0; if (e.st >= .35) {
      const s = p.face || 1; e.x = clamp(p.x - s * 95, 40, RW - 40); e.y = p.y; e.face = p.x >= e.x ? 1 : -1;
      e.state = 'blinkIn'; e.st = 0; pxSpawn('poof', 0, e.x, e.y, SC * .9); sfx('flash');
    } break;
    case 'rrush': brainRush(e, d, dt); break;   // 균열: 버릇 노리기 몰아치기
    case 'rblink': riftBlink(e, dt); break;
    case 'rburrow': riftBurrow(e, dt); break;   // 균열 광부: 땅파기
    case 'rheal': riftHeal(e, dt); break;       // 균열 주술사: 치유
    case 'rpounce': riftPounce(e, dt); break;   // 균열 화염 사냥개: 덮치기
    case 'rblast': riftBlast(e, dt); break;     // 균열 불꽃 고블린: 자폭
    case 'rparry': riftParryUpd(e, dt); break;  // 균열 흑철 기사단장: 받아치기 자세     // 균열 정예: 차원 도약
    case 'blinkIn': e.vx = 0; if (e.st >= .28) { e.state = 'wind'; e.st = 0; e.fastWind = true; } break;
    case 'roar': e.vx = 0; if (e.st >= 1 && e.phaseRoar) { e.phaseRoar = false; toIdle(e); e.atkCd = 0; break; }
      if (e.st >= 1) { for (const s of [1, -1]) G.enemies.push(makeEnemy(d.moves.summon, clamp(p.x + s * 520, 60, RW - 60), rand(CFG.floorTop + 20, CFG.floorBot - 10))); toIdle(e); } break;
  }
  if (e.state !== 'leap' && e.state !== 'held') physicsE(e, dt);
}
/* ───────── 보스 단계 패턴 ───────── */
// 체력이 at 아래로 내려가면 포효하고 새 패턴이 열려요 (2단계 70% · 3단계 30%)
const PHASES = {
  boss:       [{ at: .7, name: '연속 돌진', k: 'multiCharge' }, { at: .3, name: '도끼 회오리', k: 'spin' }],
  rockking:   [{ at: .7, name: '낙석 비', k: 'rockRain' },     { at: .3, name: '연속 찍기', k: 'multiLeap' }],
  darkknight: [{ at: .7, name: '삼연 검기', k: 'triWave' },    { at: .3, name: '그림자 베기', k: 'blink' }],
  icelord:    [{ at: .7, name: '고드름 비', k: 'rockRain' },     { at: .3, name: '얼음 감옥', k: 'iceRing' }],
  flamelord:  [{ at: .7, name: '불기둥 행진', k: 'flameMarch' }, { at: .3, name: '용암 해일', k: 'lavaTide' }],
  examiner:   [{ at: .7, name: '삼연 검기', k: 'triWave' },    { at: .3, name: '그림자 베기', k: 'blink' }],
  // 균열 보스 3단계 (70 · 40 · 15%): 단계마다 부하를 부르고 15%는 폭주 (brain.js riftPhase)
  r_boss:     [{ at: .7, name: '분신 돌진', k: 'cloneCharge' }, { at: .4, name: '연속 돌진', k: 'multiCharge' }, { at: .15, name: '균열 폭주', k: 'spin', frenzy: true }],
  r_rockking: [{ at: .7, name: '땅 가르기', k: 'fissure' }, { at: .4, name: '낙석 비', k: 'rockRain' }, { at: .15, name: '균열 폭주', k: 'multiLeap', frenzy: true }],
  r_darkknight: [{ at: .7, name: '받아치기 자세', k: 'parry' }, { at: .4, name: '삼연 검기', k: 'triWave' }, { at: .15, name: '균열 폭주', k: 'blink', frenzy: true }],
  r_icelord:  [{ at: .7, name: '얼음 거울', k: 'mirrorWall' }, { at: .4, name: '고드름 비', k: 'rockRain' }, { at: .15, name: '균열 폭주', k: 'iceRing', frenzy: true }],
  titan:      [{ at: .7, name: '번개 기둥', k: 'boltLine' }, { at: .4, name: '회오리', k: 'tornado' }, { at: .15, name: '폭풍의 눈', k: 'eye' }],   // 폭풍 거신 (storm.js)
  priestess:  [{ at: .7, name: '물기둥', k: 'geyser' }, { at: .4, name: '밀물', k: 'tide' }, { at: .15, name: '소용돌이', k: 'whirl' }],   // 심해의 무녀 (water.js)
  r_flamelord: [{ at: .7, name: '균열 화산', k: 'volcano' }, { at: .4, name: '용암 해일', k: 'lavaTide' }, { at: .15, name: '균열 폭주', k: 'flameMarch', frenzy: true }]
};
const PAT_STATES = ['spinPrep', 'spin', 'rainPrep', 'blinkOut', 'blinkIn'];
function clearPattern(e) { e.chargeLeft = 0; e.leapLeft = 0; e.blinkLeft = 0; e.tri = false; e.ring = false; e.march = false; e.tide = false; e.fastWind = false; }
function startPattern(e, d, k) {
  const p = G.p, adx = Math.abs(p.x - e.x);
  e.face = p.x >= e.x ? 1 : -1; e.vx = 0; e.st = 0;
  if (k === 'multiCharge') { if (adx < 120) return false; e.state = 'prep'; e.chargeLeft = 2; e.atkCd = 2.6; }
  else if (k === 'spin') { e.state = 'spinPrep'; e.atkCd = 3; sfx('charge'); }
  else if (k === 'rockRain') { e.state = 'rainPrep'; e.atkCd = 2.8; sfx('charge'); }
  else if (k === 'multiLeap') { e.state = 'slamPrep'; e.leapLeft = 2; e.atkCd = 3; }
  else if (k === 'triWave') { e.state = 'shockPrep'; e.tri = true; e.atkCd = 2.8; sfx('charge'); }
  else if (k === 'blink') { blinkOut(e); e.blinkLeft = 1; e.atkCd = 2.8; }
  else if (k === 'iceRing') { e.state = 'rainPrep'; e.ring = true; e.atkCd = 3; sfx('charge'); }
  else if (k === 'flameMarch') { e.state = 'rainPrep'; e.march = true; e.atkCd = 2.8; sfx('charge'); }
  else if (k === 'cloneCharge') { if (!cloneCharge(e, d)) return false; }
  else if (k === 'fissure') riftFissure(e, d);
  else if (k === 'parry') riftParryStart(e);
  else if (k === 'mirrorWall') { if (!riftMirror(e, d)) return false; }
  else if (k === 'volcano') riftVolcano(e, d);
  else if (k === 'geyser') geyserMarch(e, d);
  else if (k === 'tide') tideStart(e, d);
  else if (k === 'whirl') whirlStart(e, d);
  else if (k === 'boltLine') boltLine(e, d);
  else if (k === 'tornado') tornadoStart(e, d);
  else if (k === 'eye') eyeStart(e, d);
  else if (k === 'lavaTide') { e.state = 'shockPrep'; e.tide = true; e.atkCd = 3.2; sfx('charge'); }
  else return false;
  return true;
}
// 골렘 왕 낙석 비: 보스 앞에서 플레이어 쪽으로 줄지어 떨어지고, 플레이어 자리에도 세 번 떨어져요
function rockRain(e, d) {
  G.shake = Math.max(G.shake, 8); sfx('heavy'); pxSpawn('land', 0, e.x, e.y + 2, SC * .8);
  const dir = Math.sign(G.p.x - e.x) || e.face, dm = Math.round(d.dmg * .7), kd = d.moves.fallKind || 'rock';
  for (let i = 0; i < 8; i++) castZone(e.x + dir * (80 + i * 85), rand(CFG.floorTop + 10, CFG.floorBot - 10), 52, .7 + i * .13, dm, kd);
  for (let i = 0; i < 3; i++) castZone(G.p.x + rand(-30, 30), G.p.y, 50, 1.4 + i * .45, dm, kd);
}
// 서리 거인 왕 얼음 감옥: 플레이어를 둘러싼 고드름 고리(빈칸 하나) → 가운데로 큰 고드름. 빈칸으로 빠져나가거나 점프
function iceRing(e, d) {
  const p = G.p, dm = Math.round(d.dmg * .7), gap = Math.floor(Math.random() * 8);
  G.shake = Math.max(G.shake, 8); sfx('heavy'); pxSpawn('land', 0, e.x, e.y + 2, SC * .8);
  for (let i = 0; i < 8; i++) if (i !== gap) { const a = i / 8 * Math.PI * 2; castZone(p.x + Math.cos(a) * 140, p.y + Math.sin(a) * 52, 46, .95, dm, 'icicle', 1.5); }
  castZone(p.x, p.y, 70, 1.65, Math.round(d.dmg * .9), 'icicle', 2);
  for (const s of [1, -1]) iceSpot(p.x + s * 230, p.y, 70, 8);
}
// 흑철 기사단장 삼연 검기: 줄 세 개 → 사이 줄 네 개 → 다시 세 개. 빈 줄로 옮겨 피해요
function triWave(e, d) {
  G.shake = Math.max(G.shake, 10); sfx('heavy'); sfx('thud'); dust(e.x, e.y, 16); pxSpawn('land', 0, e.x, e.y + 2, SC * .8);
  [[0, -60, 60], [-30, 30, -90, 90], [0, -60, 60]].forEach((lanes, v) => lanes.forEach(o => {
    const y = e.y + o; if (y < CFG.floorTop - 4 || y > CFG.floorBot + 4) return;
    G.projs.push({ own: 'e', kind: 'wave', fx: 'e_wave', x: e.x + e.face * 50, y, z: 0, vx: e.face * 480, life: 2.4, dmg: Math.round(d.dmg * .7), rot: 0, delay: v * .55 });
  }));
}
// 그림자 베기: 연기 속으로 사라졌다가 플레이어 등 뒤에서 나타나 바로 벤다
function blinkOut(e) { e.state = 'blinkOut'; e.st = 0; e.vx = 0; e.inv = .4; pxSpawn('poof', 0, e.x, e.y, SC * .9); sfx('flash'); }
function think(e, d, dx, dy, adx, dt, alive, enr) {
  if (d.ai === 'shield') { const want = dx >= 0 ? 1 : -1; if (want !== e.face) { e.turnT = (e.turnT || 0) + dt; if (e.turnT >= d.turn) { e.face = want; e.turnT = 0; } } else e.turnT = 0; }
  else e.face = dx >= 0 ? 1 : -1;
  if (!alive || d.ai === 'dummy' || G.tut) { e.vx = 0; if (d.ai === 'dummy') e.face = -1; return; }   // G.tut: 조작 안내 중엔 제자리
  if (e.lostT > 0) { // 연막 속: 주인공을 놓치고 헤매요
    if (!((e.wanderT -= dt) > 0)) { e.wanderT = 1; e.wanderD = Math.random() < .5 ? -1 : 1; }
    e.face = e.wanderD; e.vx = e.wanderD * d.speed * .4; e.walking = true; return;
  }
  if (d.void) return kingThink(e, d, dt);   // 공허의 왕 (void.js)
  if (d.rift) return brainThink(e, d, dt);   // 균열 몬스터: 공통 두뇌 (brain.js)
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
    const PH = PHASES[e.t], ph = e.phase || 0;
    if (e.forceP) { const k = e.forceP; e.forceP = null; if (startPattern(e, d, k)) return; }  // 단계가 바뀌면 새 패턴부터 한 번
    if (PH && e.atkCd <= 0) {
      if (ph >= 2 && Math.random() < .016 && startPattern(e, d, PH[1].k)) return;
      if (ph >= 1 && Math.random() < .013 && startPattern(e, d, PH[0].k)) return;
    }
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
  if (d.proj === 'bomb' || d.proj === 'magma') {
    const vz = 520, T = 2 * vz / CFG.gravity + .05, tx = clamp(p.x + p.vx * .3, x - 520, x + 520);
    G.projs.push({ own: 'e', kind: 'bomb', magma: d.proj === 'magma', x, y: e.y, z: 40, vx: (tx - x) / T, vy: (p.y - e.y) / T, vz, life: 3, dmg: d.dmg, rot: 0 });
  } else if (d.proj === 'arrow') G.projs.push({ own: 'e', kind: 'arrow', fea: !!d.gale, x, y: e.y, z: 46, vx: e.face * 640, life: 1.4, dmg: d.dmg, rot: 0 });
  else if (d.proj === 'ice') G.projs.push({ own: 'e', kind: 'ice', x, y: e.y, z: 40, vx: e.face * 430, life: 1.3, dmg: d.dmg, rot: 0, chill: d.chill });
  else G.projs.push({ own: 'e', x, y: e.y, z: 40, vx: e.face * 380, life: 1.6, dmg: d.dmg, rot: 0 });
}
// 바닥 위험 지역: 빨간 원이 delay 동안 보인 뒤 터진다 (폭탄 · 마법진 · 낙석)
function castZone(x, y, r, delay, dmg, kind, chill) {
  G.zones.push({ x: clamp(x, 30, RW - 30), y: clamp(y, CFG.floorTop, CFG.floorBot), r, delay, t: 0, dmg, kind, chill: chill || (kind === 'icicle' ? .8 : 0), burn: FIRE(kind) ? 1.6 : 0 });
}
const COLD = k => k === 'ice' || k === 'icicle';
const FIRE = k => k === 'erupt' || k === 'fire' || k === 'magma';
function updateZones(dt) {
  const p = G.p;
  for (const z of G.zones) {
    z.t += dt;
    if (!z.done && z.t >= z.delay) {
      z.done = true; G.shake = Math.max(G.shake, z.kind === 'rock' || z.kind === 'icicle' ? 5 : 4); sfx(z.kind === 'magic' || z.kind === 'ice' ? 'flash' : 'heavy');
      sparks(z.x, z.y - 10, 1, true, z.kind === 'magic' ? '#c58cff' : z.kind === 'bolt' ? '#fff8b0' : COLD(z.kind) ? '#cfeeff' : '#ffb04a'); dust(z.x, z.y, 8);
      const dx = (p.x - z.x) / z.r, dy = (p.y - z.y) / (z.r * .45);
      if (dx * dx + dy * dy < 1 && p.z < 60 && hurtPlayer(z.dmg, Math.sign(p.x - z.x) || 1, z.kind !== 'icicle' && z.kind !== 'erupt' && z.kind !== 'bolt')) statP(z);
      if (z.kind === 'ice') iceSpot(z.x, z.y, z.r * 1.05, 6);
      if (z.kind === 'shock') waterShock(z);   // 해파리 번개가 물에 닿으면 감전 (water.js)
      if (FIRE(z.kind)) lavaSpot(z.x, z.y, z.r * (z.kind === 'erupt' ? .8 : .9), z.kind === 'erupt' ? 3.5 : 4.5);
      if (z.kind === 'icicle' || z.kind === 'erupt' || z.kind === 'bolt') for (const e of G.enemies) { // 낙뢰도 적을 맞혀요 (gale 적 빼고) // 고드름 · 용암 분출은 적도 맞힌다 (보스 · 불 속성 적은 빼고)
        if (e.dead || isBoss(e) || e.z > 60 || (z.kind === 'erupt' && ETYPES[e.t].fire) || (z.kind === 'bolt' && (ETYPES[e.t].gale || e.inv))) continue; const ex = (e.x - z.x) / (z.r + 10), ey = (e.y - z.y) / ((z.r + 10) * .45);
        if (ex * ex + ey * ey < 1) hitEnemy(e, ICICLE_M(), Math.sign(e.x - z.x) || 1, 1);
      }
    }
  }
  G.zones = G.zones.filter(z => z.t < z.delay + .35);
}
// 보스 땅치기: 바닥을 타고 가는 충격파 (+ 골렘 왕은 낙석)
function bossShock(e, d) {
  G.shake = Math.max(G.shake, 10); sfx('heavy'); sfx('thud'); dust(e.x, e.y, 16); pxSpawn('land', 0, e.x, e.y + 2, SC * .8);
  const dirs = d.moves.shock === 'both' ? [1, -1] : [e.face];
  for (const s of dirs) G.projs.push({ own: 'e', kind: 'wave', fx: d.aqua ? 'e_twave' : d.moves.shock === 'both' ? 'e_shock' : 'e_wave', x: e.x + s * 50, y: e.y, z: 0, vx: s * 470, life: 2.2, dmg: Math.round(d.dmg * .8), rot: 0 });
  for (let i = 0; i < (d.moves.rockfall || 0); i++) {
    const x = i ? G.p.x + rand(-240, 240) : G.p.x, y = i ? rand(CFG.floorTop + 10, CFG.floorBot - 10) : G.p.y;
    castZone(x, y, 50, .9 + i * .18, Math.round(d.dmg * .7), d.moves.fallKind || 'rock');
  }
}
function physicsE(e, dt) {
  e.x += e.vx * dt;
  if (e.z > 0 || e.vz > 0) {
    e.vz -= CFG.gravity * (e.state === 'air' ? 1 + Math.max(0, e.jug - 5) * .12 : 1) * dt; e.z += e.vz * dt;
    if (e.z <= 0) {
      e.z = 0;
      if (e.thrown && !e.dead) { e.vz = 0; e.state = 'air'; e.z = .1; e.bounced = true; thrownLand(e); }
      else if (e.dead) { e.vz = 0; e.vx *= .3; dust(e.x, e.y, 6); }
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
        pr.life = 0; dust(pr.x, pr.y, 1); G.stuck.push({ x: pr.x, y: pr.y, f: Math.sign(pr.vx) || 1, t: 0, big: pr.big });
        if (pr.boom) { aoe(pr.x, pr.y, pr.boom, pr.mul, pr.m); continue; }
        for (const e of G.enemies) {
          if (e.dead) continue;
          const r = ETYPES[e.t].r;
          if (Math.abs(e.x - pr.x) < 30 + Math.max(0, r - 1) * 40 && Math.abs(e.y - pr.y) < 30 * (r > 1 ? 1.5 : 1) && e.z < 120) hitEnemy(e, pr.m, Math.sign(pr.vx) || 1, pr.mul);
        }
      }
      continue;
    }
    if (pr.own === 'p') {
      jobProj(pr);   // 회오리를 지난 검기 · 내려오는 검기 (jobskill.js)
      if (pr.vy) pr.y = clamp(pr.y + pr.vy * dt, CFG.floorTop - 10, CFG.floorBot + 10);
      if (pr.ground && Math.random() < .5) { const f = Math.sign(pr.vx) || 1; G.parts.push({ wx: pr.x - f * 20, wy: pr.y - rand(0, 10), vx: -f * rand(40, 120), vy: rand(-220, -80), life: .3, max: .3, c: '#ffb05a', len: 6 }); }
      for (const e of G.enemies) {
        if (e.dead || pr.hit.has(e) || pr.life <= 0) continue;
        const r = ETYPES[e.t].r;
        if (Math.abs(e.x - pr.x) < (pr.hw || 26) + Math.max(0, r - 1) * 40 && Math.abs(e.y - pr.y) < (pr.hd || 34) * (r > 1 ? 1.5 : 1) && (pr.ground ? e.z < 40 : pr.airShot ? Math.abs(e.z - (pr.z - 46)) < 95 : e.z < 130)) {
          pr.hit.add(e); hitEnemy(e, pr.m, Math.sign(pr.vx), pr.mul * jobVolK(pr, e) * (jobIs('bow') && pr.x0 !== undefined ? 1 + clamp((Math.abs(e.x - pr.x0) - 100) / 400, 0, 1) * .25 : 1));   // 명궁 「명중」: 멀수록 세다
          jobArrowHit(pr, e);
          if (pr.trap && !pr.trapped) { pr.trapped = true; aoe(e.x, e.y, pr.trap, pr.mul, pr.m); }
          if (pr.boom && !pr.boomed) { pr.boomed = true; aoe(e.x, e.y, pr.boom, pr.mul, pr.m); }
          if (pr.zone && !pr.zoned) { pr.zoned = true; spawnZone(G.p, pr, e.x, e.y, pr.mul); }
          if (pr.m.yank && !pr.yanked) { pr.yanked = true; yankIn(e, pr.m.yank); }
          if (pr.vine) { pr.x = e.x; pr.y = e.y; spawnVine(pr); pr.life = 0; }
          else if (!pr.pierce) pr.life = 0;
        }
      }
      if (pr.vine && pr.life <= 0) spawnVine(pr);
      if (pr.trap && pr.life <= 0 && !pr.trapped) { pr.trapped = true; placeTrap(pr); }
      if (pr.zone && pr.life <= 0 && !pr.zoned) { pr.zoned = true; spawnZone(G.p, pr, pr.x, pr.y, pr.mul); }
    } else {
      pr.rot += dt * 14;
      const p = G.p;
      if (pr.kind === 'bomb') {
        pr.y += pr.vy * dt; pr.vz -= CFG.gravity * dt; pr.z += pr.vz * dt;
        if (pr.z <= 0) { pr.life = 0; castZone(pr.x, pr.y, 70, .45, pr.dmg, pr.magma ? 'magma' : 'bomb'); }
        continue;
      }
      if (pr.kind === 'wave') { if (Math.random() < .5) dust(pr.x, pr.y, 1); if (Math.abs(p.x - pr.x) < 28 && Math.abs(p.y - pr.y) < (pr.lava ? 20 : CFG.depthTol * 1.6) && p.z < 28 && hurtPlayer(pr.dmg, Math.sign(pr.vx), true)) { pr.life = 0; burnP(pr.burn); } continue; }
      if (Math.abs(p.x - pr.x) < 22 && Math.abs(p.y - pr.y) < CFG.depthTol && p.z < 55 && hurtPlayer(pr.dmg, Math.sign(pr.vx), false)) { pr.life = 0; pr.hitP = true; statP(pr); }
      if (pr.kind === 'ice' && pr.life <= 0 && !pr.hitP) { iceSpot(pr.x, pr.y, 46, 6); sparks(pr.x, pr.y - 6, 1, false, '#bfe6ff'); } // 빗나간 얼음 → 빙판
    }
  }
  for (const q of G.projs) if (q.vine && !q.vined && (q.x <= -60 || q.x >= RW + 60)) q.life = 0;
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
  for (const f of G.efx) f.t += dt;
  G.efx = G.efx.filter(f => f.t < f.dur);
  pxUpdate(dt);
  G.chainPop = Math.max(0, (G.chainPop || 0) - dt * 4); G.chainT = Math.max(0, (G.chainT || 0) - dt);
  for (const q of G.parts) { q.wx += q.vx * dt; q.wy += q.vy * dt; q.vx *= Math.exp(-4 * dt); q.vy *= Math.exp(-4 * dt); q.life -= dt; }
  G.parts = G.parts.filter(q => q.life > 0);
  for (const s of G.stuck) s.t += dt; G.stuck = G.stuck.filter(s => s.t < 1);
  for (const n of G.nums) n.t += dt;
  G.nums = G.nums.filter(n => n.t < .9);
}

/* ───────── 한 프레임 진행 ───────── */
function step(dt) {
  voidStep();   // 이름을 빼앗긴 동안 잠금 (void.js)
  memStep();   // 고요한 기억: 걷기만 (memory.js)
  const live = !!(G.duel && G.duel.live);   // 실시간 결투: R은 끝난 뒤 '한 판 더', 나가기는 Enter만 (live_round.js)
  if (pressed.has('restart')) { if (live) liveAgain(); else { replay(); return; } }
  if (G.mode !== 'play' && G.endT > 1 && (pressed.has('start') || pressed.has('atk') && !live)) { goTown(); return; }
  mathStep(dt); if (G.mq) return;   // 수학 문제 (mathui.js)
  G.shake = Math.max(0, G.shake - dt * 30); G.flashRed = Math.max(0, G.flashRed - dt * 2.5);
  G.comboPop = Math.max(0, G.comboPop - dt * 5); G.denyT = Math.max(0, G.denyT - dt);
  bufferInput(dt);
  tutUpdate(dt);
  if (G.trans) {
    G.trans.t += dt;
    if (G.trans.t >= .22 && !G.trans.done) { G.trans.done = true; enterRoom(G.trans.to, G.trans.via); }
    if (G.trans.t >= .44) G.trans = null;
    return;
  }
  if (G.hitstop > 0) { G.hitstop -= dt; for (const e of G.enemies) e.jit = Math.max(0, (e.jit || 0) - dt); G.p.jit = Math.max(0, G.p.jit - dt); return; }
  for (const e of G.enemies) e.jit = 0; G.p.jit = 0;
  G.jdFlash = Math.max(0, G.jdFlash - dt);
  if (G.awk) { updateAwk(dt); if (G.awk && G.awk.t < AWK_CUT && !(G.duel && G.duel.live)) { updateFx(dt); return; } }   // 실시간 결투는 안 멈춰요
  else if (G.awkFx.length) { for (const f of G.awkFx) f.t += dt; G.awkFx = G.awkFx.filter(f => f.t < f.dur); }   // 각성이 끝난 뒤에도 남은 효과(광검사 마무리 그림 등)는 끝까지 흐르고 사라져요
  if (G.mode === 'play') G.playT += dt; else G.endT += dt;
  updatePlayer(dt); mythUpdate(dt); petUpdate(dt);
  if (isRift()) riftUpdate(dt);   // 균열: 신호 · 버릇 · 몰아치기 (brain.js)
  for (const e of G.enemies.slice()) { CUR_E = e; const n = G.projs.length, m = G.zones.length; if (G.duel) duelFoe(e, dt); else updateEnemy(e, dt); voidTag(e, n, m); } CUR_E = null;
  separate(dt);
  updateProjs(dt); updateTwister(dt); updateSummon(dt); updateSmoke(dt); updateTraps(dt); updateZones(dt); updateIce(dt); updateLava(dt); updateWater(dt); updateStorm(dt); memUpdate(dt); voidUpdate(dt); if (!G || scene !== 'game') return; updatePz(dt); updateEcho(dt); updateFx(dt); updateItems(dt);
  if (G.combo > 0) { G.comboT -= dt; if (G.comboT <= 0) G.combo = 0; }
  G.enemies = G.enemies.filter(e => !(e.dead && e.deadT > 1.4));
  if (G.waveBanner > 0) G.waveBanner -= dt;
  if (G.lvPop > 0) G.lvPop -= dt;
  if (G.msgT > 0) G.msgT -= dt;
  if (G.tipT > 0) G.tipT -= dt;
  else if (G.tipQ && G.tipQ.length && !G.tut && !voidQuiet()) { G.tip = G.tipQ.shift(); G.tipT = 3.5; }   // 조작 안내 중엔 기다려요
  G.doorLock = Math.max(0, G.doorLock - dt);
  if (G.mode === 'play' && !G.room.cleared && G.enemies.every(e => e.dead)) {
    if (G.gap < 0) G.gap = G.room.boss ? 1.8 : .5;
    G.gap -= dt;
    if (G.gap <= 0) {
      G.gap = -1; G.room.cleared = true;
      if (G.tower) towerClear();
      else if (G.room.boss) finish();
      else { sfx('gate'); G.msg = '문이 열렸다'; G.msgT = 1.6; }
    }
  }
  if (G.duel) duelStep(dt); else if (G.mode === 'play') tryDoors();
  if (DUNGEON.special === 'dojo' && G.mode === 'play') updateDojo(dt);
  const target = clamp(G.p.x - W / 2, 0, RW - W);
  G.camX += (target - G.camX) * Math.min(1, dt * 7);
}

