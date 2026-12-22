// 골드 쓰는 곳: 장비 상자 · 출정 주문서 · 강화 축복
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = [], ok = (c, m) => { if (!c) errs.push('FAIL ' + m); }, S = '/tmp/db-test/shots/';
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await pg.goto('file:///home/user/dungeon-breaker/index.html'); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload(); await pg.waitForTimeout(500);
  // 상자: 값 · 등급 · 가방
  const bx = await pg.evaluate(() => {
    useSlot(0); goTown(); const s = slot(); s.gold = 1e7; s.dg.mine.h.c = 1; setTab(2);
    const rows = townItems(), o = { n: rows.length, lv: boxLv(s), prices: rows.filter(r => r.box).map(r => r.cost) };
    const cnt = {}; for (let k = 0; k < 3; k++) { TOWN.idx = 2 + k; for (let i = 0; i < 6; i++) { s.bag = []; townBuy(); const g = s.bag[0]; cnt[k] = (cnt[k] || []).concat(g ? g.r : 'x'); } }
    o.cnt = cnt; s.bag = new Array(BAG_MAX).fill(0).map(() => makeGear(1, 0)); TOWN.idx = 2; const g0 = s.gold; townBuy(); o.fullNoCost = s.gold === g0 && TOWN.msg.includes('가득'); s.bag = [];
    return o; });
  console.log('box', JSON.stringify(bx));
  ok(bx.n === 9 && bx.lv === 5, 'rows/lv'); ok(bx.cnt[2].every(r => r >= 1), 'box rarity'); ok(bx.fullNoCost, 'bag full');
  // 주문서: 사기 · 두 번 못 삼 · 던전에 들어가면 써짐 · 효과
  const sc = await pg.evaluate(() => {
    const s = slot(), o = {}; TOWN.idx = 5; townBuy(); TOWN.idx = 6; townBuy(); TOWN.idx = 7; townBuy(); const g0 = s.gold; townBuy(); o.twice = s.gold === g0;
    o.saved = JSON.stringify(s.scr); writeSave(); return o; });
  ok(sc.twice && sc.saved === '{"atk":true,"def":true,"gain":true}', 'scroll buy ' + JSON.stringify(sc));
  await pg.evaluate(() => { TOWN.idx = 5; TOWN.msgT = 0; }); await pg.waitForTimeout(200); await pg.screenshot({ path: S + 'shop.png' });
  await pg.reload(); await pg.waitForTimeout(400);
  const ef = await pg.evaluate(() => {
    useSlot(0); const o = {}; o.kept = Object.keys(slot().scr).length; const MR = Math.random; Math.random = () => .5;
    TOWN.dg = 0; TOWN.diff = 0; newGame(); o.used = Object.keys(G.scr).length; o.left = Object.keys(slot().scr).length;
    const e = makeEnemy('gob', 700, 400); G.enemies.push(e); let h = e.hp; hitEnemy(e, { dmg: 100, stop: 0 }, 1); o.hit = h - e.hp;
    const p = G.p; p.inv = 0; p.state = 'idle'; h = p.hp; hurtPlayer(20, 1, false); o.hurt = h - p.hp;
    G.gold = 100; const g0 = slot().gold; bank(); o.bank = slot().gold - g0;
    // 다음 판엔 효과 없음
    newGame(); const e2 = makeEnemy('gob', 700, 400); G.enemies.push(e2); h = e2.hp; hitEnemy(e2, { dmg: 100, stop: 0 }, 1); o.hit2 = h - e2.hp;
    Math.random = MR; return o; });
  console.log('scroll', JSON.stringify(ef));
  ok(ef.kept === 3 && ef.used === 3 && ef.left === 0, 'consume'); ok(ef.hit > ef.hit2 * 1.1, 'atk'); ok(ef.bank === 130, 'gain'); ok(ef.hurt < 30, 'def ' + ef.hurt);
  await pg.waitForTimeout(300); await pg.screenshot({ path: S + 'shop_hud.png' });
  // 축복: 성공률 · 비용
  const bl = await pg.evaluate(() => {
    goTown(); const s = slot(); s.gold = 1e7; s.ess = 999; s.eq.wpn = makeGear(5, 2, 'aren', 'wpn'); s.eq.wpn.en = 9; setTab(0);
    const o = {}; const r0 = townItems()[0]; o.off = [r0.cost, r0.desc]; const bi = townItems().findIndex(x => x.blessRow); TOWN.idx = bi; townBuy(); const r1 = townItems()[0]; o.on = [r1.cost, r1.desc]; o.row = townItems()[bi].lv;
    // 성공률 0%여도 축복이면 15%
    const R = EN_RATE[9]; EN_RATE[9] = 0; const MR = Math.random; Math.random = () => .1; TOWN.idx = 0; townBuy(); forgeStrike(true); TOWN.ham = null; o.blessOk = s.eq.wpn.en === 10; Math.random = MR; EN_RATE[9] = R;
    TOWN.idx = 0; return o; });
  console.log('bless', JSON.stringify(bl));
  ok(bl.on[0] === bl.off[0] * 2 && bl.on[1].includes('65%') && bl.off[1].includes('50%') && bl.row === '켜짐' && bl.blessOk, 'bless');
  await pg.waitForTimeout(200); await pg.screenshot({ path: S + 'forge_bless.png' });
  console.log('ERRORS', errs); await b.close();
})();
