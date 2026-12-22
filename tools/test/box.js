// 전리품 상자: node tools/test/box.js [data,save,stack,order,full,cap,set,drop,myth,ui,click,shots] — 캡처 /tmp/db-test/box/
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), F = ROOT + '/_fuzz.html';
fs.writeFileSync(F, fs.readFileSync(ROOT + '/index.html', 'utf8'));
const OUT = '/tmp/db-test/box/'; fs.mkdirSync(OUT, { recursive: true });
const PARTS = (process.argv[2] || 'data,save,stack,order,full,cap,set,drop,myth,ui,click,shots').split(',');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  await pg.goto('file://' + F); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload(); await pg.waitForTimeout(800);
  const W = ms => pg.waitForTimeout(ms);
  await pg.click('#game', { position: { x: 5, y: 5 } }); await W(200);
  const part = async (n, f, a) => { if (!PARTS.includes(n)) return; try { for (const m of await pg.evaluate(f, a)) { errs.push(n + ': ' + m); console.log('FAIL', n, m); } } catch (e) { errs.push(n + ': ' + e.message.split('\n')[0]); } };
  await pg.evaluate(() => {
    window.T = {
      B: (k = 'boss', r = 2, lv = 5, dg = 'forest', d = 'n') => ({ k, dg, d, r, lv }),
      reset: () => { useSlot(0); const s = slot(); s.box = []; s.bag = []; s.eq = {}; TOWN.bx = null; return s; },
      go: (dg, diff) => { TOWN.dg = dg; TOWN.diff = diff; newGame(); TALK = null; G.tut = null; G.enemies = []; G.p.x = 400; G.p.y = DOOR_Y; G.p.state = 'idle'; },
      win: () => { goTown(); TALK = null; openTown(GEAR_TAB); TOWN.lockT = 0; TOWN.gc = NEQ; },
      key: (k, dt = .016) => { pressed.clear(); if (k) pressed.add(k); townInput(dt); pressed.clear(); }
    };
  });
  await part('data', () => {
    const o = [], sum = w => Math.abs(w.reduce((a, b) => a + b, 0) - 100) < 1e-6;
    for (const k in DROP_W) for (const w of DROP_W[k]) if (!sum(w)) o.push(k + ' sum ' + w);
    for (const k in CHEST_W) if (!sum(CHEST_W[k])) o.push(k + ' sum');
    if (JSON.stringify(DROP_W.boss) !== '[[0,0,73,9,18],[0,0,68,12,20],[0,0,62,15,23],[0,0,57,17,26]]') o.push('boss table');
    if (JSON.stringify(CHEST_W.SSS) !== '[0,25,55.4,9.1,10.5]') o.push('SSS'); return o;
  });
  await part('save', async () => {
    const o = [], c = v => normSave({ slots: [{ cls: 'aren', name: 'A', box: v }] }).slots[0].box;
    if (JSON.stringify(c(undefined)) !== '[]' || JSON.stringify(c('x')) !== '[]') o.push('old save');
    const ok = [{ k: 'boss', dg: 'forest', d: 'n', q: [[2, 5], [5, 3]] }, { k: 'mob', dg: 'tower', d: 't', q: [[0, 4]] }];
    if (JSON.stringify(c(ok)) !== JSON.stringify(ok)) o.push('keep ' + JSON.stringify(c(ok)));
    if (c([{ k: 'zz', dg: 'forest', d: 'n', q: [[1, 1]] }, { k: 'mob', dg: 'no', d: 'n', q: [[1, 1]] }, { k: 'mob', dg: 'forest', d: 't', q: [[1, 1]] }, { k: 'mob', dg: 'forest', d: 'n', q: [] }, null]).length) o.push('bad kept');
    if (JSON.stringify(c([{ k: 'mob', dg: 'forest', d: 'n', q: [[9, 999], 3] }])[0].q) !== '[[5,40]]') o.push('clamp');
    if (c([{ k: 'mob', dg: 'forest', d: 'n', q: Array(1500).fill([0, 1]) }])[0].q.length !== 999) o.push('cap');
    const n = normSave({ slots: [{ cls: 'aren', name: 'A', box: ok }] }), back = normSave(await bkDecode(await bkEncode(n)));
    if (JSON.stringify(back.slots[0].box) !== JSON.stringify(ok)) o.push('backup'); return o;
  });
  await part('stack', () => {
    const o = [], s = T.reset(); boxAdd(s, T.B()); boxAdd(s, T.B('boss', 3)); boxAdd(s, T.B('mob', 0)); boxAdd(s, T.B('boss', 2, 5, 'forest', 'h'));
    if (s.box.length !== 3 || s.box.find(x => x.k === 'boss' && x.d === 'n').q.length !== 2 || boxCount(s) !== 4) o.push(JSON.stringify(s.box)); return o;
  });
  await part('order', () => {
    const o = [], s = T.reset(); [2, 3, 5, 0].forEach(r => boxAdd(s, T.B('boss', r, 7))); writeSave(); loadSave(); useSlot(0);
    const s2 = slot(), got = []; for (let i = 0; i < 4; i++) { const g = boxOpenOne(s2, 0); got.push(g.r); if (g.lv !== 7 || g.ch !== s2.cls) o.push('gear'); }
    if (got.join() !== '2,3,5,0') o.push('order ' + got); if (s2.box.length || s2.bag.length !== 4) o.push('left'); return o;
  });
  await part('full', () => {
    const o = [], s = T.reset(); boxAdd(s, T.B()); s.bag = Array(BAG_MAX).fill(0).map(() => makeGear(1, 0, s.cls));
    if (boxOpenOne(s, 0) !== null || boxCount(s) !== 1 || s.bag.length !== BAG_MAX) o.push('opened');
    T.win(); T.key('awk'); T.key('atk'); if (TOWN.bx.ph !== 'list' || boxCount(s) !== 1) o.push('ui opened'); return o;
  });
  await part('cap', () => {
    const o = []; T.reset(); T.go(0, 0); const s = slot(); s.box = [{ k: 'mob', dg: 'forest', d: 'n', q: Array(998).fill([0, 1]) }];
    const a = boxRoll('mob', 0, 1); if (!a) o.push('999th'); G.items = [{ k: 'box', b: a }]; if (boxRoll('mob', 0, 1)) o.push('1000th (one on the floor)'); s.box = []; return o;
  });
  await part('set', () => {
    const o = []; const s = T.reset(); T.go(1, 0);
    for (const [dg, d, want] of [['forest', 'n', SET_KEYS.find(k => SETS[k].dg === 'forest')], ['lava', 'x', 'blaze'], ['ice', 'r', 'rfrost'], ['spire', 'h', 'storm']]) { s.bag = []; s.box = []; boxAdd(s, T.B('boss', 4, 9, dg, d)); const g = boxOpenOne(s, 0); if (g.set !== want) o.push(dg + d + ' ' + g.set); }
    s.box = []; boxAdd(s, T.B('boss', 4, 9, 'tower', 't')); if (!SET_KEYS.includes(boxOpenOne(s, 0).set)) o.push('tower'); return o;
  });
  await part('drop', () => {
    const o = []; const s = T.reset(); T.go(0, 2); G.items = []; dropLoot(makeEnemy(DUNGEON.boss, 500, DOOR_Y));
    let L = G.items.filter(i => i.k === 'box'); if (L.length !== 2 || L.some(i => i.b.k !== 'boss' || i.b.d !== 'x' || i.b.dg !== 'forest' || i.b.r < 2)) o.push('hell boss ' + JSON.stringify(L.map(i => i.b)));
    if (G.items.some(i => i.k === 'gear')) o.push('raw gear'); if (!G.items.some(i => i.k === 'gold')) o.push('gold');
    sweepGear(); if (boxCount(s) !== 2 || G.loot.length !== 2 || s.bag.length) o.push('sweep'); sweepGear(); if (boxCount(s) !== 2) o.push('twice');
    G.items = []; const e = makeEnemy(DUNGEON.rooms[0].foes[0][0], 500, DOOR_Y); makeElite(e, ['swift']); dropLoot(e); L = G.items.filter(i => i.k === 'box'); if (L.length !== 1 || L[0].b.k !== 'elite') o.push('elite');
    L[0].t = 1; L[0].z = 0; L[0].vz = 0; L[0].x = G.p.x; L[0].y = G.p.y; updateItems(.01); if (boxCount(s) !== 3) o.push('pick');
    G.items = []; finish(); if (s.box.filter(x => x.k === 'clear').length !== 1 || s.bag.length) o.push('clear'); TALK = null;
    T.go(0, 0); G.tower = { f: 20 }; const tb = boxRoll('boss', 3, 13); G.tower = null; if (tb.dg !== 'tower' || tb.d !== 't') o.push('tower key'); return o;
  });
  await part('myth', () => {
    const o = [], s = T.reset(), n0 = SAVE.stats.myth || 0; T.go(0, 2); G.items = [{ k: 'box', b: T.B('boss', 5, 9), x: 0, y: 0 }]; sweepGear(); if ((SAVE.stats.myth || 0) !== n0) o.push('counted early');
    const g = boxOpenOne(s, 0); if (!g.m || SAVE.stats.myth !== n0 + 1) o.push('not counted'); return o;
  });
  await part('ui', () => {
    const o = []; const s = T.reset(); T.win(); T.key('awk'); if (TOWN.bx) o.push('open with none');
    boxAdd(s, T.B('boss', 3)); boxAdd(s, T.B('boss', 2)); boxAdd(s, T.B('mob', 1)); T.key('awk'); if (!TOWN.bx || TOWN.bx.ph !== 'list') return ['V'];
    T.key('atk'); if (TOWN.bx.ph !== 'shake' || boxCount(s) !== 3 || s.bag.length) o.push('shake'); closeTown(); if (TOWN.bx || boxCount(s) !== 3) o.push('close mid shake');
    T.win(); T.key('awk'); T.key('atk'); T.key('', .7); if (TOWN.bx.ph !== 'open' || TOWN.bx.g.r !== 3 || s.bag.length !== 1) o.push('open ' + TOWN.bx.ph);
    T.key('S'); if (s.bag.length !== 1) o.push('legend gone in one press'); T.key('S'); if (s.bag.length !== 0) o.push('dismantle');
    T.key('S'); T.key('atk'); T.key('atk'); if (TOWN.bx.ph !== 'open' || TOWN.bx.g.r !== 2) o.push('skip shake'); const g = TOWN.bx.g; T.key('A'); if (s.eq[g.s] !== g || s.bag.length) o.push('equip'); T.key('A'); if (s.eq[g.s] !== g) o.push('equip twice');
    T.key('atk'); T.key('atk'); if (boxCount(s) !== 0 || TOWN.bx.g.r !== 1) o.push('next stack'); T.key('atk'); if (TOWN.bx) o.push('should close when empty');
    boxAdd(s, T.B()); T.key('awk'); T.key('jump'); if (TOWN.bx || !TOWN.open) o.push('X closes only the box window'); s.box = []; return o;
  });
  await part('click', () => {
    const o = []; const s = T.reset(); T.win(); for (const d of ['forest', 'mine', 'fort', 'ice', 'lava', 'temple', 'spire', 'tower']) boxAdd(s, T.B('mob', 1, 3, d, d === 'tower' ? 't' : 'n'));
    const mid = r => townClick(r.x + r.w / 2, r.y + r.h / 2); mid(BXBTN()); if (!TOWN.bx) return ['button'];
    mid(bxRow(1)); if (TOWN.bx.i !== 1) o.push('select'); mid(bxRow(1)); if (TOWN.bx.ph !== 'shake') o.push('open'); townClick(100, 200); if (TOWN.bx.ph !== 'open') o.push('skip');
    mid(bxBtns()[0]); if (TOWN.bx.ph !== 'shake') o.push('next'); townClick(100, 200); mid(bxBtns()[3]); if (TOWN.bx.ph !== 'list') o.push('list');
    for (let i = 0; i < 9; i++) T.key('down'); drawTown(1); s.box = []; return o;
  });
  if (PARTS.includes('shots')) {
    const shot = n => pg.screenshot({ path: OUT + n + '.png' });
    await pg.evaluate(() => { const s = T.reset(); s.eq.body = makeGear(5, 1, s.cls, 'body'); for (const [k, r, dg, d, n] of [['boss', 3, 'forest', 'n', 3], ['elite', 2, 'mine', 'h', 1], ['mob', 1, 'forest', 'n', 5], ['clear', 4, 'spire', 'x', 2], ['mob', 0, 'tower', 't', 12]]) for (let i = 0; i < n; i++) boxAdd(s, T.B(k, r, 9, dg, d)); for (let i = 0; i < 9; i++) s.bag.push(makeGear(5, i % 5, s.cls)); T.win(); });
    await W(200); await shot('1_tab'); await pg.keyboard.press('v'); await W(200); await shot('2_list'); await pg.keyboard.press('z'); await W(350); await shot('3_shake'); await W(450); await shot('4_legend'); await W(900); await shot('5_card');
    await pg.evaluate(() => { TOWN.bx = null; const s = slot(); T.go(0, 0); G.waveBanner = 0; ['mob', 'elite', 'boss', 'clear'].forEach((k, i) => G.items.push({ k: 'box', b: T.B(k, 2), x: G.p.x + 100 + i * 80, y: G.p.y, z: 0, vx: 0, vz: 0, t: 1 })); G.room.cleared = true; });
    await W(300); await shot('6_ground'); await pg.evaluate(() => { sweepGear(); G.items = []; finish(); TALK = null; }); await W(2500); await shot('7_result');
    await pg.evaluate(() => { OPT.walk = true; goTown(); TALK = null; closeTown(); VT.at = 'inn'; VT.x = 265; VT.y = 400; }); await W(1200); await shot('8_inn'); await pg.evaluate(() => { OPT.walk = false; });
  }
  await b.close(); fs.rmSync(F, { force: true }); console.log('ERRORS', JSON.stringify(errs));
})();
