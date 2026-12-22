const { chromium } = require('playwright'); const fs = require('fs');
const src = fs.readFileSync('/home/user/dungeon-breaker/index.html', 'utf8').replace('</body>', '<script>window.__d={get G(){return G},finish};</script></body>');
fs.writeFileSync('/home/user/dungeon-breaker/_fuzz.html', src);
const OUT = '/tmp/db-test/shots/';
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto('file:///home/user/dungeon-breaker/_fuzz.html'); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload(); await pg.waitForTimeout(800); await pg.focus('#game');
  const k = pg.keyboard, W = ms => pg.waitForTimeout(ms), ev = f => pg.evaluate(f);
  await k.press('Enter'); await W(300); await ev(() => { TOWN.tab = 3; TOWN.idx = 0; }); await k.press('Enter'); await W(800);
  await ev(() => { const G = __d.G; G.waveBanner = 0; G.enemies.forEach(e => { e.hp = 1e5; e.atkCd = 99; e.x += 300; }); for (let r = 0; r < 5; r++) G.items.push({ k: 'box', b: { k: Object.keys(BOX)[r % 4], dg: 'forest', d: 'n', r, lv: 2 + r }, x: G.p.x + 120 + r * 85, y: G.p.y + (r % 2) * 24, z: 0, vx: 0, vz: 0, t: 1 }); });
  await W(500); await pg.screenshot({ path: OUT + 'p1_beams.png' });
  await ev(() => { const G = __d.G, it = G.items.find(i => i.k === 'box' && i.b.r === 3); G.p.x = it.x; G.p.y = it.y; }); await W(250); await pg.screenshot({ path: OUT + 'p2_burst.png' });
  await ev(() => { const G = __d.G; G.items = []; G.gs.crit = 100; const e = G.enemies[0]; G.p.x = e.x - 60; G.p.y = e.y; G.p.face = 1; G.p.state = 'idle'; });
  await k.press('KeyZ'); await pg.waitForFunction(() => (__d.G.pfx || []).some(f => f.k === 'crit')); await W(90); await pg.screenshot({ path: OUT + 'p3_crit.png' });
  await ev(() => { __d.G.gs.crit = 0; __d.finish(); }); await W(2600); await pg.screenshot({ path: OUT + 'p4_chest.png' });
  console.log(errs); await b.close();
})();
