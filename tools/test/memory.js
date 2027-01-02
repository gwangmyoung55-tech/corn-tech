// 기억의 균열 (3장): 여는 순서 · 저장 · 규칙 다섯 · 그림자 뒤 · 고요한 기억 · 보상 · 마을 장면 · 메뉴 · 휴대폰 (캡처 /tmp/db-test/memory/)
// 부분만: node tools/test/memory.js open,save,rules,quiet,reward,town,menu,play,shots,phone
const fs = require('fs'), { chromium } = require('playwright');
const ROOT = '/home/user/dungeon-breaker/', OUT = '/tmp/db-test/memory/'; fs.mkdirSync(OUT, { recursive: true });
const PARTS = (process.argv[2] || 'open,save,rules,quiet,reward,town,menu,play,shots,phone').split(',');
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => { errs.push(m); console.log('FAIL', m); };
  const setup = async (o = {}) => {
    const c = await b.newContext({ viewport: { width: 960, height: 540 }, ...o }), pg = await c.newPage();
    pg.on('pageerror', e => fail('page: ' + e.message)); pg.on('console', m => { if (m.type() === 'error') fail('console: ' + m.text()); });
    await pg.goto('file://' + ROOT + 'index.html'); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload(); await pg.waitForTimeout(700);
    await pg.evaluate(() => { hasFocus = true; window.M = {
      // n = 이미 찾은 조각 수, 본 장면은 home까지(+찾은 만큼)
      fresh: (i, n = 0, sto) => { OPT.walk = true; TALK = null; ENDING = null; G = null; paused = false; useSlot(i); SAVE.cur = i; const s = slot(); s.lv = 34; s.xp = 0; s.gold = 0; s.bag = []; s.box = []; for (const D of DUNGEONS) s.dg[D.id].n.c = 1; s.mem = {}; MEM.slice(0, n).forEach(m => s.mem[m.id] = 'A');
        const L = STORY_KEYS.slice(0, STORY_KEYS.indexOf('home') + 1), w = { 1: ['mem_forest', 'forget'], 2: ['mem_mine'], 3: ['mem_fort', 'leave'], 4: ['mem_ice'], 5: ['mem_lava', 'record'] }; for (let k = 1; k <= n; k++) L.push(...w[k]); s.sto = sto || L; SAVE.daily.gifts = []; return s; },
      run: (sec, f) => { for (let i = 0; i < sec * 60 && G; i++) { if (f) f(); step(1 / 60); pressed.clear(); if (TALK) break; } },
      wipe: () => { for (const e of G.enemies.slice()) if (!e.dead) { e.hp = 1; hitEnemy(e, { ...MOVES.a1, dmg: 5 }, 1, 9); if (!e.dead) { e.hp = 0; kill(e, 1); } } },
      go: k => { while (G.rooms.indexOf(G.room) < k) { M.wipe(); M.run(3); enterRoom(G.rooms[G.rooms.indexOf(G.room) + 1], 'R'); } },
      skip: () => { pressed.add('esc'); talkInput(.016); pressed.clear(); } }; });
    return pg;
  };
  let pg = await setup(); const W = ms => pg.waitForTimeout(ms), ev = (f, a) => pg.evaluate(f, a);
  const part = async (n, f) => { if (!PARTS.includes(n)) return; const k = errs.length; try { await f(); } catch (e) { fail(n + ': ' + e.message.split('\n').slice(0, 3).join(' ')); } if (errs.length === k) console.log('ok', n); };
  const check = (n, f) => part(n, async () => { for (const m of await ev(f)) fail(n + ': ' + m); });
  // 게임 고리를 멈춰 두고 step을 직접 돌려요
  const stop = () => ev(() => { hasFocus = false; });
  await stop();
  await check('open', () => {
    const o = []; let s = M.fresh(0, 0, STORY_KEYS.slice(0, 16)); const rows = () => { TOWN.tab = DG_TAB; TOWN.open = true; TOWN.idx = 0; return townItems(); }; scene = 'town';
    if (rows().some(r => r.memory)) o.push('home 전인데 보임'); s = M.fresh(0); if (!rows().some(r => r.memory) || rows().some(r => r.soon)) o.push('줄');
    for (let n = 0; n <= 5; n++) { s = M.fresh(0, n); const can = MEM.map((m, i) => memCan(s, i)).join(); const want = MEM.map((m, i) => i <= n).join(); if (can !== want) o.push(n + '조각 ' + can); if (rows().some(r => r.void) !== n >= 3) o.push('공허 줄 ' + n); const R = tpRow(rows().length); if (TP.itemY + rows().length * (R.h + R.g) > TP.y + 384) o.push('줄이 넘침 ' + rows().length); }
    M.fresh(0, 1); scene = 'town'; TOWN.idx = rows().findIndex(r => r.memory); townBuy(); if (!TOWN.memAsk || TOWN.memAsk.i !== 1) o.push('창'); memAskGo(3); if (G || !TOWN.memAsk) o.push('잠긴 곳에 들어감'); drawTown(1); drawMemAsk();
    const r = memRow(1); memAskClick(r.x + 5, r.y + 5); if (!G || !G.mem || G.mem.id !== 'mine' || TOWN.memAsk) o.push('들어가기'); if (G.rooms.length !== 4 || !G.rooms[3].quiet || !G.rooms[2].boss || G.rooms.slice(0, 2).some(q => q.boss)) o.push('방 차례'); if (TALK) o.push('들어갈 때 이야기');
    startMemory('forest'); if (G.rooms.length !== 3) o.push('다시 가기 방 수'); for (let i = 0; i < 30; i++) { startMemory('lava'); if (G.rooms[0].id === 'l1' || G.rooms[0].id === G.rooms[1].id) { o.push('방 뽑기 ' + G.rooms.map(q => q.id)); break; } } return o; });
  await check('save', () => {
    const o = []; const s = M.fresh(0, 2); s.mem.lava = 'S'; const c = cleanSlot(JSON.parse(JSON.stringify(s)), 'aren'); if (JSON.stringify(c.mem) !== '{"forest":"A","mine":"A"}') o.push('건너뛴 조각 ' + JSON.stringify(c.mem));
    for (const bad of [null, 3, 'x', [], { forest: 'Z' }, { mine: 'S' }]) if (JSON.stringify(cleanMem(bad)) !== '{}') o.push('나쁜 값 ' + JSON.stringify(bad)); const d = cleanSlot({ name: '옛칸' }, 'aren'); if (JSON.stringify(d.mem) !== '{}') o.push('옛 저장');
    SAVE.daily.gifts = ['mem', 'leg', 'x']; if (normDaily(SAVE.daily).gifts.join() !== 'mem,leg') o.push('선물 저장'); SAVE.daily.gifts = [];
    M.fresh(0, 1); startMemory('mine'); G.gold = 0; const before = JSON.stringify(slot().dg.mine); M.go(2); M.wipe(); M.run(3); const back = normSave(JSON.parse(JSON.stringify(SAVE))); if (!back.slots[0].mem.mine) o.push('그림자 순간 저장'); if (JSON.stringify(slot().dg.mine) !== before) o.push('원래 던전 기록이 바뀜'); return o; });
  await check('rules', () => {
    const o = [], calm = () => { for (const e of G.enemies) { e.state = 'idle'; e.st = 0; e.atkCd = 99; e.x = G.p.x + 600; } }, near = (a, c, d = .02) => Math.abs(a - c) < d;
    M.fresh(0, 0); startMemory('forest'); for (let i = 0; i < 270; i++) { calm(); memUpdate(1 / 60); } if (!(memAlpha(G.enemies[0]) < .1)) o.push('안 흐려짐 ' + memAlpha(G.enemies[0])); G.enemies[0].hp--; memUpdate(1 / 60); memUpdate(.3); if (!(memAlpha(G.enemies[0]) > .9)) o.push('맞아도 흐림'); G.enemies[1].state = 'windup'; memUpdate(.3); if (!(memAlpha(G.enemies[1]) > .9)) o.push('공격 준비인데 흐림'); G.room.cleared = true; if (memAlpha(G.enemies[2]) !== 1) o.push('비운 뒤');
    M.fresh(0, 1); startMemory('mine'); const Q = G.mem; Q.bell.t = 3.01; memUpdate(.02); if (!Q.bell.on) o.push('종 알림'); G.p.x = Q.bell.x; G.p.y = Q.bell.y; G.p.hp = 10; Q.bell.t = .01; memUpdate(.02); if (!(G.p.hp > 10) || G.p.bellT !== MR.bellT || !near(Q.bell.t, MR.bell)) o.push('종 안 ' + G.p.hp); if (!near(memHit(G.enemies[0], 100), 120)) o.push('종 힘'); Q.bell.t = .01; Q.bell.on = true; Q.bell.x = G.p.x + 400; G.p.hp = 10; G.p.bellT = 0; memUpdate(.02); if (G.p.hp !== 10 || G.p.bellT > 0) o.push('종 밖 벌');
    M.fresh(0, 2); startMemory('fort'); for (let i = 0; i < 600; i++) memUpdate(1 / 60); const l = G.mem.lit; if (!(l < .8 && l > .6)) o.push('빛 ' + l); kill(G.enemies[0], 1); if (!(G.mem.lit > l + .2)) o.push('처치 빛'); M.go(2); G.mem.lit = .3; for (let i = 0; i < 8; i++) memHit(G.enemies.find(isBoss), 1); if (!near(G.mem.lit, .44)) o.push('보스 빛 ' + G.mem.lit);
    M.fresh(0, 3); startMemory('ice'); if (G.mem.fires.length !== 2) o.push('모닥불'); G.p.x = G.mem.fires[0] + 300; for (let i = 0; i < 300; i++) memUpdate(1 / 60); if (G.p.chillT > 0) o.push('너무 빨리 얼음'); for (let i = 0; i < 90; i++) memUpdate(1 / 60); if (!(G.p.chillT > 0)) o.push('안 얼음'); G.p.x = G.mem.fires[0]; memUpdate(1 / 60); if (G.p.chillT > 0) o.push('불 옆인데 얼음');
    M.fresh(0, 4); startMemory('lava'); G.p.x = 40; for (let i = 0; i < 60 * 90; i++) memUpdate(1 / 60); if (RW - G.mem.wall * 2 < 671) o.push('너무 좁아짐 ' + (RW - G.mem.wall * 2)); if (!(G.p.x > G.mem.wall + 20) || G.p.hp < 1) o.push('안으로 안 밀림'); const w = G.mem.wall; kill(G.enemies[0], 1); if (!(G.mem.wall < w)) o.push('벽 안 밀림'); M.wipe(); const wl = G.mem.wall; memUpdate(1); if (G.mem.wall !== wl) o.push('비운 뒤에도 좁아짐'); return o; });
  await check('quiet', () => {
    const o = []; for (let i = 0; i < 3; i++) for (let n = 0; n < 5; n++) {
      const s = M.fresh(i, n), id = MEM[n].id, tag = CH.id + ' ' + id + ' '; startMemory(id); M.go(2); G.enemies.push(makeEnemy('gob', 300, 400)); castZone(G.p.x, G.p.y, 80, 3, 500, 'magic'); G.p.burnT = 5; const B = G.enemies.find(isBoss); kill(B, 1); if (G.zones.length || G.enemies.some(e => !e.dead)) o.push(tag + '남은 것'); M.run(4);
      if (!s.mem[id] || G.mode !== 'play' || !G.mem.held) { o.push(tag + '문 ' + G.mode); continue; } if (hurtPlayer(999, 1)) o.push(tag + '다침'); enterRoom(G.rooms[3], 'R'); if (!memQuiet()) { o.push(tag + '고요한 기억 아님'); continue; }
      const k = Object.keys(G.p.cds); for (const q of ['atk', 'jump', 'dodge', ...k, 'awk']) pressed.add(q); step(1 / 60); if (['move', 'jump', 'dodge', 'awk'].includes(G.p.state)) o.push(tag + '공격됨 ' + G.p.state); pressed.clear();
      let said = 0, at = -1; keys.add('right'); M.run(14, () => { if (G.mem.at !== at) { at = G.mem.at; if (G.mem.spots[at].who) said++; } drawWorld(G.camX, 1); memUI(G.camX, 1); }); keys.delete('right'); const walk = G.mem.spots.length - 1; if (said !== walk || walk < 2) o.push(tag + '줄 ' + said + '/' + walk); if (!TALK) { o.push(tag + '끝 대화 없음 x=' + G.p.x); continue; } drawTalk(1); if (TALK.lines.length + walk !== storyLines(s, 'mem_' + id).length) o.push(tag + '줄 잃음');
      if (n < 4 && storyLines(s, 'mem_' + id).some(q => q.text.includes('하람') || (SPK[q.who] || { n: '' }).n === '하람')) o.push(tag + '이름이 먼저'); M.skip(); if (G.mode !== 'clear' || !s.sto.includes('mem_' + id)) o.push(tag + '클리어 ' + G.mode); if (G.result.mem !== n + 1) o.push(tag + '조각 수'); G.endT = 2; drawEnd(1);
    }
    // 건너뛰기 · 나가기 · 다시 시작
    let s = M.fresh(0, 0); startMemory('forest'); M.go(2); M.wipe(); M.run(3); const g0 = s.bag.length; replay(); if (G.mem.first) o.push('R로 첫 보상 또'); M.fresh(0, 0); startMemory('forest'); M.go(2); M.wipe(); M.run(3); enterRoom(G.rooms[3], 'R'); memSkip(); if (G.mode !== 'clear' || TALK) o.push('건너뛰기'); 
    s = M.fresh(0, 0); startMemory('forest'); M.go(2); M.wipe(); M.run(3); enterRoom(G.rooms[3], 'R'); goTown(); if (!TALK || TALK.lines[0].who !== 'child2' || !s.sto.includes('mem_forest')) o.push('나가면 마을에서'); M.skip(); if (TALK) o.push('또 뜸'); return o; });
  await check('reward', () => {
    const o = []; const s = M.fresh(0, 0); startMemory('forest'); M.go(2); M.wipe(); M.run(3); const leg = s.bag.filter(g => g.r === 3 && g.lv === 34); if (!leg.length) o.push('전설 없음'); if (s.bag.length !== 1) o.push('선물만 바로 가방에 ' + s.bag.length); if (!s.box.length || s.box.some(x => x.d !== 'm' || x.dg !== 'forest' || x.q.some(q => q[1] < 30 || q[1] > 34))) o.push('상자 ' + JSON.stringify(s.box)); if (boxWhere(s.box[0]) !== '숲의 기억' || JSON.stringify(cleanBox(s.box)) !== JSON.stringify(s.box)) o.push('상자 이름 · 저장'); if (!G.result.memGear) o.push('화면 글');
    goTown(); M.fresh(0, 0); while (slot().bag.length < BAG_MAX) slot().bag.push(makeGear(1, 0, 'aren')); startMemory('forest'); M.go(2); M.wipe(); M.run(3); if (SAVE.daily.gifts.join() !== 'mem') o.push('미루기 ' + SAVE.daily.gifts); if (slot().bag.length > BAG_MAX) o.push('넘침'); G = null; slot().bag = []; giftTry(); if (!(slot().bag[0] && slot().bag[0].r === 3 && slot().bag[0].lv === 34)) o.push('나중에 받기');
    M.fresh(0, 1); startMemory('forest'); slot().mem.forest = 'D'; M.go(2); M.wipe(); M.run(3); if (G.mode !== 'clear' || G.result.mem || SAVE.daily.gifts.length) o.push('다시 가기'); if (slot().mem.forest === 'D') o.push('최고 랭크');
    SAVE.ach = {}; M.fresh(0, 5); achCheck(); if (!SAVE.ach.mem1 || !SAVE.ach.mem5) o.push('업적 ' + JSON.stringify(SAVE.ach).slice(0, 80));
    // 한 판 경험치 · 골드가 첨탑 보통의 60%쯤 (몬스터 골드 평균값 + 보너스 A)
    const S = DUNGEONS.find(D => D.id === 'spire'), mid = q => (ETYPES[q].gold[0] + ETYPES[q].gold[1]) / 2, sum = (R, f) => R.reduce((a, r) => a + r.foes.reduce((x, q) => x + f(q[0]), 0), 0), T = { x: 0, g: 0 }, N = 40;
    for (let i = 0; i < N; i++) { const R = genRooms(S); DUNGEON = S; DIFF = DIFFS[0]; G = null; T.x += sum(R, q => ETYPES[q].hp / 8 * 5.8) + 150 * 5.8 * 1.3; T.g += sum(R, q => mid(q) * S.gold) + 120 * S.gold; }
    const out = {}; for (const m of MEM) { let x = 0, g = 0; for (let i = 0; i < N; i++) { startMemory(m.id); const R = G.rooms.filter(r => !r.quiet); for (const r of R) { DIFF = memDiff(m, !!r.boss); x += sum([r], q => xpOf(makeEnemy(q, 0, 0))); g += sum([r], q => mid(q) * DUNGEON.gold * DIFF.gold); } x += 150 * 5.8 * 1.3 * MR.bonus; g += 120 * S.gold * MR.bonus; } out[m.id] = [Math.round(x / T.x * 100), Math.round(g / T.g * 100)]; if (out[m.id].some(v => v < 48 || v > 72)) o.push('보상 비율 ' + m.id + ' ' + out[m.id]); }
    window.RW_OUT = JSON.stringify(out); return o; });
  if (PARTS.includes('reward')) console.log('보상 % [경험치, 골드]', await ev(() => window.RW_OUT));
  await check('town', () => {
    const o = []; for (let i = 0; i < 3; i++) {
      let s = M.fresh(i, 1); s.sto = s.sto.filter(k => k !== 'forget'); goTown(); if (TALK) o.push('forget이 거리에서'); vPlace('forge', 150, 394, 1); TOWN.lockT = 0; townInput(.016); if (!TALK || TALK.lines[1].who !== 'duchil' || !VT.cast) { o.push('forget 없음'); continue; } drawVillage(1); drawTalk(1); M.skip(); TOWN.lockT = 0; townInput(.016); if (TALK) o.push('forget 두 번');
      s = M.fresh(i, 3); s.sto = s.sto.filter(k => k !== 'leave'); if (folkStage(s) !== 7) o.push('때 7 ' + folkStage(s)); goTown(); if (!TALK || TALK.lines[0].who !== 'hanseol' || !VT.dawn || VT.cast.length !== 4 || VT.cast.some(q => q.who === s.cls)) { o.push('leave ' + (VT.cast || []).length); continue; } drawVillage(1); drawTalk(1); M.skip(); if (VT.dawn || VT.cast || TALK) o.push('leave 뒤'); if (folkStage(s) !== 8) o.push('때 8'); for (const id of FOLK_IDS) { const L = folkLines(s, id); if (L.length !== 1 || !L[0].text) o.push('말 ' + id); } if (!memVoid(s)) o.push('공허 줄');
      s = M.fresh(i, 5); s.sto = s.sto.filter(k => k !== 'record'); goTown(); if (TALK) o.push('record가 거리에서'); vPlace('chief', 150, 394, 1); TOWN.lockT = 0; townInput(.016); if (!TALK || TALK.lines[0].who !== 'euncho') { o.push('record 없음'); continue; } drawVillage(1); drawTalk(1); TALK.i = 1; drawTalk(1); M.skip(); if (s.sto.length !== STORY_KEYS.indexOf('record') + 1) o.push('다 본 장면 ' + s.sto.length);
      s = M.fresh(i, 3); s.sto = s.sto.filter(k => !k.startsWith('mem_') && k !== 'leave' && k !== 'forget'); goTown(); for (const w of ['child2', 'youth', 'light', 'hanseol']) { if (!TALK || TALK.lines[0].who !== w) o.push('이어 보기 ' + w); M.skip(); } if (TALK) o.push('더 뜸');
      s = M.fresh(i, 0, [...STORY_KEYS]); goTown(); townInput(.016); if (TALK) o.push('다 본 옛 칸'); if (folkStage(s) !== 10 || memVoid(s)) o.push('다 본 칸 때'); } return o; });
  await check('menu', () => { const o = []; let s = M.fresh(1, 1); s.sto = s.sto.filter(k => k !== 'forget'); OPT.walk = false; goTown(); TOWN.lockT = 0; if (!TOWN.open) o.push('메뉴'); if (TOWN.tab === 0) setTab(1); townInput(.016); if (TALK) o.push('다른 탭에서'); setTab(0); townInput(.016); if (!TALK) o.push('forget'); M.skip(); if (!TOWN.open) o.push('메뉴로');
    s = M.fresh(1, 5); s.sto = s.sto.filter(k => k !== 'record'); OPT.walk = false; goTown(); TOWN.lockT = 0; townInput(.016); if (!TALK || TALK.lines[0].who !== 'euncho') o.push('record'); M.skip(); s = M.fresh(1, 3); s.sto = s.sto.filter(k => k !== 'leave'); OPT.walk = false; goTown(); if (!TALK) o.push('leave'); M.skip(); if (!TOWN.open || TALK) o.push('leave 뒤 메뉴'); OPT.walk = true; return o; });
  await part('play', async () => {   // 진짜 화면 고리로 마구 누르기 (캐릭터 셋 × 다섯 곳)
    await ev(() => { hasFocus = true; }); for (let n = 0; n < 5; n++) { await ev(n => { M.fresh(n % 3, n); startMemory(MEM[n].id); G.p.hp = 1e6; CFG.player.hp = 1e6; }, n);
      for (let k = 0; k < 3; k++) { for (let i = 0; i < 14; i++) { const key = ['KeyZ', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyX', 'Space', 'ArrowRight', 'ArrowLeft', 'KeyV'][Math.floor(Math.random() * 10)]; await pg.keyboard.down(key); await W(45); await pg.keyboard.up(key); } if (k < 2) await ev(k => { if (G.rooms.indexOf(G.room) <= k) { M.go(k + 1); G.p.hp = 1e6; } }, k); }
      if (await ev(() => !G || !G.mem || G.mode === 'over' || !isFinite(G.p.x))) fail('play ' + n); } await stop(); });
  const shot = async n => { await W(160); await pg.screenshot({ path: OUT + n + '.png' }); };
  await part('shots', async () => {
    await ev(() => { hasFocus = true; });
    for (let n = 0; n < 5; n++) {
      await ev(n => { M.fresh(n % 3, n); startMemory(MEM[n].id); G.p.hp = CFG.player.hp = 1e5; G.waveBanner = 0; G.p.x = 500; G.enemies.forEach((e, i) => { e.x = 640 + i * 70; e.memT = 9; }); const Q = G.mem; Q.bell.t = 2.2; Q.lit = .25; Q.wall = 200; Q.cold = 5; if (n === 0) Object.assign(G.enemies[1], { state: 'windup' }); }, n); await W(700); await shot('fight' + n);
      await ev(() => { M.go(2); G.waveBanner = 0; G.p.x = 700; G.p.hp = 1e5; G.mem.lit = .5; const e = G.enemies[0]; e.x = 900; }); await W(400); await shot('boss' + n);
      await ev(() => { M.wipe(); M.run(3); enterRoom(G.rooms[3], 'R'); G.p.x = 380; }); await ev(() => { M.run(.2, () => { G.p.x = G.mem.spots[0].x - 30; }); }); await W(700); await shot('quiet' + n);
      await ev(() => { G.p.x = 1210; G.mem.at = G.mem.spots.length - 2; }); await W(600); await ev(() => { TALK && (TALK.c = 99); }); await shot('end' + n);
      if (n === 1) { await ev(() => { M.skip(); }); await W(1300); await shot('clear'); } }
    await ev(() => { const s = M.fresh(0, 3); s.sto = s.sto.filter(k => k !== 'leave'); goTown(); TALK.i = 4; TALK.c = 99; }); await shot('leave');
    await ev(() => { const s = M.fresh(2, 1); s.sto = s.sto.filter(k => k !== 'forget'); goTown(); vPlace('forge', 150, 394, 1); }); await W(300); await ev(() => { TALK.i = 5; TALK.c = 99; }); await shot('forget');
    await ev(() => { const s = M.fresh(0, 5); s.sto = s.sto.filter(k => k !== 'record'); goTown(); vPlace('chief', 150, 394, 1); }); await W(300); await ev(() => { TALK.i = 2; TALK.c = 99; }); await shot('record');
    await ev(() => { M.fresh(0, 3); goTown(); openTown(DG_TAB); TOWN.idx = 8; }); await shot('rows'); await ev(() => { memAskOpen(); }); await shot('pick');
    await ev(() => { TOWN.memAsk = null; for (const id of ['child', 'youth', 'light', 'oldman', 'granny', 'letter']) TALK = null; talkStart([{ who: 'granny', text: '저기… 여기 누가 있다고 들었는데.', f: 0 }]); TALK.c = 99; }); await shot('granny'); await ev(() => { TALK = null; }); });
  await part('phone', async () => {
    pg = await setup({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); await ev(() => { M.fresh(0, 0); startMemory('forest'); M.go(2); M.wipe(); M.run(3); enterRoom(G.rooms[3], 'R'); G.p.x = 480; dispatchEvent(new Event('touchstart')); }); await W(700); await shot('phone');
    if (await ev(() => getComputedStyle(document.querySelector('#touch .btns')).display !== 'none')) fail('phone: 공격 단추가 보임'); const p = await ev(() => { const r = cv.getBoundingClientRect(); return [r.left + (MSKIP.x + 60) / viewW() * r.width, r.top + (MSKIP.y + 16) / viewH() * r.height]; }); await pg.touchscreen.tap(...p); await W(300); if (await ev(() => G.mode) !== 'clear') fail('phone: 건너뛰기'); await stop(); });
  await b.close(); console.log('ERRORS', JSON.stringify(errs));
})();
