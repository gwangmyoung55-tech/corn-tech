// 가방 · 창고: node tools/test/bag.js [save,key,dungeon,grow,shop,scroll,buy,move,rule,full,share,backup,reload,click,inn,phone,fuzz,shots] — 캡처 /tmp/db-test/bag/
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), F = ROOT + '/_fuzz.html';
fs.writeFileSync(F, fs.readFileSync(ROOT + '/index.html', 'utf8'));
const OUT = '/tmp/db-test/bag/'; fs.mkdirSync(OUT, { recursive: true });
const PARTS = (process.argv[2] || 'save,key,dungeon,grow,shop,scroll,buy,move,rule,full,share,backup,reload,click,inn,phone,fuzz,shots').split(',');
(async () => {
  const b = await chromium.launch(); let pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = [], hook = p => p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); hook(pg);
  const boot = async p => { await p.goto('file://' + F); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await p.reload(); await p.waitForTimeout(800); };
  await boot(pg); const W = ms => pg.waitForTimeout(ms);
  await pg.click('#game', { position: { x: 5, y: 5 } }); await W(200);
  const helpers = () => { window.T = {
    g: (lv = 1, r = 1, ch = 'aren', s = 'acc') => makeGear(lv, r, ch, s),
    reset: (cur = 0) => { useSlot(cur); for (const s of SAVE.slots) { s.bag = []; s.eq = {}; s.bagN = 24; s.gold = 0; s.lv = 10; s.box = []; } SAVE.store = newStore(); TOWN.st = TOWN.bx = TOWN.rf = null; TOWN.bagT = 0; TOWN.gTop = 0; return slot(); },
    win: () => { goTown(); TALK = null; openTown(GEAR_TAB); TOWN.lockT = 0; TOWN.gc = NEQ; },
    key: (k, dt = .016) => { pressed.clear(); if (k) pressed.add(k); townInput(dt); pressed.clear(); },
    keys: (...a) => a.forEach(k => T.key(k)),
    tap: r => { TOWN.lockT = 0; townClick(r.x + (r.s || r.w) / 2, r.y + (r.s || r.h) / 2); } }; };
  await pg.evaluate(helpers);
  const add = (n, L) => { for (const m of L) { errs.push(n + ': ' + m); console.log('FAIL', n, m); } };
  const part = async (n, f, a) => { if (!PARTS.includes(n)) return; try { add(n, await pg.evaluate(f, a)); } catch (e) { errs.push(n + ': ' + e.message.split('\n')[0]); } };
  const on = async (n, f) => { if (!PARTS.includes(n)) return; const L = []; try { await f((ok, m) => { if (!ok) L.push(m); }); } catch (e) { L.push(e.message.split('\n')[0]); } add(n, L); };
  await part('save', () => {
    const o = [], N = (q, st) => normSave({ slots: [{ cls: 'aren', name: 'A', ...q }], store: st }), G40 = Array(60).fill(0).map(() => T.g());
    if (N({ bag: G40 }).slots[0].bagN !== 24 || N({ bag: G40 }).slots[0].bag.length !== 24) o.push('old save');
    for (const [v, w] of [[30, 30], [48, 48], [47, 42], [999, 48], [-3, 24], ['x', 24]]) { const s = N({ bag: G40, bagN: v }).slots[0]; if (s.bagN !== w || s.bag.length !== w) o.push(`bagN ${v} → ${s.bagN}/${s.bag.length}`); }
    if (JSON.stringify(N({}).store) !== '{"n":0,"items":[]}' || JSON.stringify(N({}, 'x').store) !== '{"n":0,"items":[]}') o.push('no store');
    const m = T.g(3, 5, 'serin'), st = N({}, { n: 30, items: [m, null, { s: 'zz', ch: 'aren' }, { ...m, ch: 'nobody' }, ...G40] }).store;
    if (st.n !== 24 || st.items.length !== 24) o.push('store clean ' + st.n + '/' + st.items.length);
    if (st.items[0].ch !== 'serin' || st.items[0].m !== m.m) o.push('class kept'); return o;
  });
  await on('key', async ok => {
    await pg.evaluate(() => { T.reset(); OPT.walk = true; goTown(); TALK = null; TOWN.lockT = 0; }); await W(200);
    const st = () => pg.evaluate(() => [TOWN.open, TOWN.tab === GEAR_TAB]);
    await pg.keyboard.press('i'); await W(200); let s = await st(); ok(s[0] && s[1], 'I open');
    await pg.keyboard.press('i'); await W(300); s = await st(); ok(!s[0], 'I close');
    await pg.keyboard.press('m'); await W(250); await pg.evaluate(() => { TOWN.tab = 2; TOWN.idx = 0; }); await pg.keyboard.press('i'); await W(200); s = await st(); ok(s[0] && s[1], 'I from shop');
    await pg.keyboard.press('q'); await W(200); ok(await pg.evaluate(() => !!TOWN.st), 'Q store'); await pg.keyboard.press('i'); await W(200); ok(await pg.evaluate(() => !TOWN.open && !TOWN.st), 'I closes store');
    ok(await pg.evaluate(() => { T.win(); slot().bag = [T.g(1, 2)]; slot().ess = 99; T.key('D'); const r = !!TOWN.rf; T.key('bag'); const k = TOWN.open && !!TOWN.rf; TOWN.rf = null; return r && k; }), 'refine blocks I');
    await pg.evaluate(() => { OPT.walk = false; });
  });
  await on('dungeon', async ok => {
    await pg.evaluate(() => { T.reset(); TOWN.dg = 0; TOWN.diff = 0; newGame(); TALK = null; G.tut = null; G.enemies = []; G.waveBanner = 0; ACH_Q.length = 0; paused = false; hasFocus = true; }); await W(100);
    await pg.keyboard.press('i'); await W(150); ok(await pg.evaluate(() => scene === 'game' && !paused && G.msg.includes('마을에서') && G.msgT > 0), 'message');
    await pg.screenshot({ path: OUT + 'dungeon.png' }); await pg.evaluate(() => { goTown(); TALK = null; });
  });
  await part('grow', () => {
    const o = [], s = T.reset(); T.win(); s.gold = 4999; bagPlus(); bagPlus(); if (s.bagN !== 24 || s.gold !== 4999) o.push('poor');
    s.gold = 235000; for (const [n, g] of [[30, 230000], [36, 210000], [42, 150000], [48, 0]]) { bagPlus(); if (s.bagN === n) o.push('no confirm ' + n); bagPlus(); if (s.bagN !== n || s.gold !== g) o.push(`grow ${n}: ${s.bagN} ${s.gold}`); }
    s.gold = 1e6; bagPlus(); bagPlus(); if (s.bagN !== 48 || s.gold !== 1e6) o.push('over top');
    if (SAVE.slots[1].bagN !== 24) o.push('other char'); return o;
  });
  await part('shop', () => {
    const o = [], s = T.reset(); T.win(); TOWN.tab = 2; const i = townItems().findIndex(r => r.bagRow); TOWN.idx = i; townBuy(); if (s.bagN !== 24) o.push('poor');
    s.gold = 5000; townBuy(); if (s.bagN !== 30 || s.gold !== 0) o.push('buy'); if (townItems()[i].cost !== 20000) o.push('next price');
    s.bagN = 48; if (townItems().some(r => r.bagRow)) o.push('row at top'); return o;
  });
  await part('scroll', () => {
    const o = [], s = T.reset(); s.bagN = 48; s.bag = Array(48).fill(0).map(() => T.g()); T.win();
    const vis = () => { const r = gCell(TOWN.gc); return r.y >= GL.bagY && r.y + r.s <= GL.bagY + BGH() + 1; };
    for (let i = 0; i < 9; i++) { T.key('down'); if (!vis()) o.push('down ' + i); } if (TOWN.gc !== NEQ + 42 && TOWN.gc !== NEQ + 47) o.push('last row ' + TOWN.gc);
    if (bagTop() !== 4) o.push('top ' + bagTop()); const g = s.bag[TOWN.gc - NEQ]; T.key('atk'); if (s.eq.acc !== g) o.push('equip scrolled');
    for (let i = 0; i < 9; i++) { T.key('up'); if (TOWN.gc >= NEQ && !vis()) o.push('up ' + i); } if (TOWN.gc >= NEQ) o.push('to equip');
    T.key('down'); const b = BGBAR(); for (let i = 0; i < 6; i++) townClick(b.x + 5, b.y + b.h - 8); if (bagTop() !== 4) o.push('bar down ' + bagTop()); for (let i = 0; i < 6; i++) townClick(b.x + 5, b.y + 8); if (bagTop() !== 0) o.push('bar up');
    TOWN.gc = NEQ + 47; bagTop(); useSlot(1); if (gCell(NEQ).y !== GL.bagY || TOWN.gc >= NEQ + 24) o.push('smaller bag'); useSlot(0); return o;
  });
  await part('buy', () => {
    const o = [], s = T.reset(); T.win(); s.bag = [T.g()]; T.key('Q'); T.keys('atk', 'atk'); if (SAVE.store.n || s.bag.length !== 1) o.push('poor');
    s.gold = 500000; T.key('atk'); if (SAVE.store.n) o.push('confirm'); T.key('atk'); if (SAVE.store.n !== 24 || s.gold !== 450000) o.push('first');
    T.keys('F', 'F'); if (SAVE.store.n !== 48 || s.gold !== 300000) o.push('second'); T.keys('F', 'F'); if (SAVE.store.n !== 72 || s.gold !== 0) o.push('third');
    s.gold = 1e6; T.keys('F', 'F'); if (SAVE.store.n !== 72 || s.gold !== 1e6) o.push('top'); return o;
  });
  await part('move', () => {
    const o = [], s = T.reset(), g = T.g(5, 2); Object.assign(g, { en: 7, lk: true, rr: 2, rk: 0, ki: 1 }); const j = JSON.stringify(g); SAVE.store.n = 24; s.bag = [g, T.g()]; T.win(); T.keys('Q', 'atk');
    if (s.bag.length !== 1 || SAVE.store.items[0] !== g) o.push('put'); T.key('left'); if (TOWN.st.side !== 'store') o.push('side'); T.keys('left', 'left', 'left', 'left', 'left', 'left', 'left'); if (TOWN.st.i !== 0) o.push('cursor ' + TOWN.st.i);
    T.key('S'); T.key('D'); if (SAVE.store.items.length !== 1 || TOWN.rf) o.push('dismantle in store'); T.key('atk'); if (SAVE.store.items.length || JSON.stringify(s.bag[1]) !== j) o.push('take changed');
    T.key('X'); T.key('jump'); if (TOWN.st || !TOWN.open) o.push('X closes store only'); stOpen(); openTown(0); if (TOWN.st) o.push('left open in other shop'); return o;
  });
  await part('rule', () => {
    const o = [], s = T.reset(0); s.lv = 10; const S = SAVE.store; S.n = 24; const it = [T.g(5, 1, 'mujin', 'wpn'), T.g(5, 5, 'serin', 'acc'), T.g(11, 1, 'mujin', 'acc'), T.g(10, 3, 'mujin', 'acc'), T.g(5, 5, 'aren', 'acc'), T.g(5, 1, 'aren', 'wpn')]; S.items = it.slice();
    const r = it.map(g => !storeNo(g, s)); if (JSON.stringify(r) !== '[false,false,false,true,true,true]') o.push('rules ' + r);
    if (storeTake(s, 0) || storeTake(s, 2)) o.push('forced'); storeTake(s, 3); if (s.bag[0].ch !== 'aren' || s.bag[0].u !== it[3].u) o.push('convert'); s.lv = 11; if (storeNo(it[2], s)) o.push('level reached');
    s.lv = 4; s.bag = [T.g(5, 1)]; T.win(); T.keys('Q', 'atk'); if (!s.bag.length || !TOWN.msg.includes('Lv5')) o.push('no warning'); T.key('atk'); if (s.bag.length) o.push('second press'); return o;
  });
  await part('full', () => {
    const o = [], s = T.reset(); SAVE.store = { n: 24, items: Array(24).fill(0).map(() => T.g()) }; s.bag = [T.g()]; T.win(); T.keys('Q', 'atk'); if (s.bag.length !== 1 || SAVE.store.items.length !== 24) o.push('store full');
    s.bag = Array(24).fill(0).map(() => T.g()); T.keys('left', 'atk'); if (s.bag.length !== 24 || SAVE.store.items.length !== 24) o.push('bag full'); s.bagN = 30; T.key('atk'); if (s.bag.length !== 25) o.push('bigger bag');
    s.bag = Array(29).fill(0).map(() => T.g()); if (!bagPut(T.g()) || bagPut(T.g())) o.push('bagPut limit'); return o;
  });
  await part('share', () => {
    const o = [], a = T.reset(0), g = T.g(3, 2); SAVE.store.n = 24; a.bag = [g]; storePut(a, 0); useSlot(1); const m = slot(); if (!storeTake(m, 0) || m.bag[0].id !== g.id || m.bag[0].ch !== m.cls) o.push('other char'); storePut(m, 0);
    const keep = JSON.stringify(SAVE.slots); deleteSlot(1); if (SAVE.store.items.length !== 1 || SAVE.store.n !== 24) o.push('delete'); SAVE.slots = JSON.parse(keep); useSlot(0); return o;
  });
  await part('backup', async () => {
    const o = [], s = T.reset(); s.bagN = 36; s.bag = Array(33).fill(0).map(() => T.g()); SAVE.store = { n: 48, items: Array(30).fill(0).map(() => T.g(4, 3, 'serin')) };
    const ns = await bkDecode(await bkEncode(SAVE)); const J = S => JSON.stringify([S.n, S.items.map(g => [g.id, g.s, g.r, g.lv, g.b, g.o, g.ch, g.n, g.u, !!g.lk])]); if (J(ns.store) !== J(SAVE.store)) o.push('store'); if (ns.slots[0].bagN !== 36 || ns.slots[0].bag.length !== 33) o.push('bag'); return o;
  });
  await on('reload', async ok => {
    await pg.evaluate(() => { const s = T.reset(); s.bagN = 48; s.bag = Array(48).fill(0).map(() => T.g()); SAVE.store = { n: 24, items: [T.g(2, 2, 'mujin', 'wpn')] }; writeSave(); }); await pg.reload(); await W(800);
    ok(await pg.evaluate(() => SAVE.slots[0].bagN === 48 && SAVE.slots[0].bag.length === 48 && SAVE.store.n === 24 && SAVE.store.items[0].ch === 'mujin'), 'kept'); await pg.click('#game', { position: { x: 5, y: 5 } }); await pg.evaluate(helpers);
  });
  await part('click', () => {
    const o = [], s = T.reset(); s.gold = 60000; s.bag = [T.g(), T.g()]; T.win(); const q = k => BGBTN().find(x => x.k === k);
    T.tap(q('plus')); T.tap(q('plus')); if (s.bagN !== 30) o.push('plus'); T.tap(q('store')); if (!TOWN.st) o.push('store btn'); T.tap(stBtn()); T.tap(stBtn()); if (SAVE.store.n !== 24) o.push('buy btn');
    T.tap(gCell(NEQ + 1)); T.tap(gCell(NEQ + 1)); if (SAVE.store.items.length !== 1) o.push('put'); T.tap(stCell(0)); if (TOWN.st.side !== 'store') o.push('select'); T.tap(stCell(0)); if (SAVE.store.items.length || s.bag.length !== 2) o.push('take');
    SAVE.store.n = 72; for (let i = 0; i < 7; i++) { const r = stBar(); townClick(r.x + 5, r.y + r.h - 6); } if (stTop() !== 5) o.push('store scroll ' + stTop()); T.tap(VMB); if (TOWN.st || !TOWN.open) o.push('close'); return o;
  });
  await on('inn', async ok => {
    await pg.evaluate(() => { T.reset(); OPT.walk = true; goTown(); TALK = null; TOWN.lockT = 0; closeTown(); vPlace('inn', 520, 390, 1); VT.fade = null; }); await W(500);
    ok(await pg.evaluate(() => VT.near && VT.near.act === 'store'), 'near'); await pg.screenshot({ path: OUT + 'inn.png' });
    await pg.keyboard.press('z'); await W(250); ok(await pg.evaluate(() => TOWN.open && TOWN.tab === GEAR_TAB && !!TOWN.st), 'open'); await pg.evaluate(() => { closeTown(); OPT.walk = false; });
  });
  await on('phone', async ok => {
    const c = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }), p = await c.newPage(); hook(p); await boot(p);
    await p.evaluate(() => { useSlot(0); OPT.walk = true; goTown(); TALK = null; TOWN.lockT = 0; closeTown(); }); await p.waitForTimeout(500);
    await p.screenshot({ path: OUT + 'phone.png' }); await p.tap('#touch .vb'); await p.waitForTimeout(300); ok(await p.evaluate(() => TOWN.open && TOWN.tab === GEAR_TAB), 'bag button'); await c.close();
  });
  await part('fuzz', () => {
    const o = [], K = ['left', 'right', 'up', 'down', 'atk', 'F', 'Q', 'bag', 'jump', 'A', 'S', 'awk'], s = T.reset(); s.gold = 1e7; s.lv = 5; s.bag = Array(20).fill(0).map((_, i) => T.g(1 + i % 8, i % 6, 'aren')); SAVE.store = { n: 24, items: Array(20).fill(0).map((_, i) => T.g(1 + i % 8, i % 6, ORDER[i % 3])) };
    const all = () => [...s.bag, ...Object.values(s.eq), ...SAVE.store.items].map(g => g.id);
    for (let i = 0; i < 6000; i++) { if (!TOWN.open || TOWN.tab !== GEAR_TAB || scene !== 'town') { T.win(); } TOWN.lockT = 0; T.key(K[Math.floor(Math.random() * K.length)]); const L = all(); if (new Set(L).size !== L.length) { o.push('copied gear at ' + i); break; } if (s.bag.length > s.bagN || SAVE.store.items.length > SAVE.store.n) { o.push('over'); break; } if (TOWN.gc >= NEQ + bagMax(s) || (TOWN.st && TOWN.st.i >= Math.max(1, SAVE.store.n))) { o.push('cursor'); break; } }
    return o;
  });
  await on('shots', async () => {
    const shot = async (n, f) => { await pg.evaluate(f); await W(200); await pg.screenshot({ path: OUT + n + '.png' }); };
    await shot('bag48', () => { const s = T.reset(); s.gold = 123456; s.ess = 12345; s.lv = 12; s.bagN = 48; s.bag = Array(40).fill(0).map((_, i) => makeGear(1 + i % 15, i % 6, 'aren')); s.box = [{ k: 'boss', dg: 'forest', d: 'n', q: Array(120).fill([2, 5]) }]; T.win(); TOWN.gc = NEQ + 20; });
    await shot('buy', () => { TOWN.msgT = 0; T.key('Q'); });
    await shot('store', () => { SAVE.store = { n: 48, items: Array(37).fill(0).map((_, i) => makeGear(1 + i % 20, i % 6, ORDER[i % 3])) }; TOWN.st.side = 'store'; TOWN.st.i = 10; T.key('atk'); });
    await shot('put', () => { TOWN.st.side = 'bag'; TOWN.gc = NEQ + 14; TOWN.msgT = 0; T.key('atk'); });
    await shot('ask', () => { T.reset(); slot().gold = 60000; T.win(); T.keys('Q', 'atk'); }); await shot('shop', () => { TOWN.st = null; TOWN.tab = 2; const s = slot(); s.rsh = 70; s.bagN = 24; s.bag = []; for (const D of DUNGEONS) for (const f of DIFFS) dgRec(s, D.id, f.id).c = 1; s.lv = 40; TOWN.idx = 8; s.gold = 123456; ACH_Q.length = 0; TOWN.msgT = 0; window.NROW = townItems().length; }); console.log('잡화점 줄', await pg.evaluate(() => NROW));
  });
  await b.close(); fs.rmSync(F, { force: true }); console.log('ERRORS', JSON.stringify(errs));
})();
