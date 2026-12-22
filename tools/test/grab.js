// 7-3 잡기: 붙어서 →+Z면 잡기, 그냥 Z면 평타, 보스는 무력화 때만
const { chromium } = require('playwright'); const fs = require('fs');
const src = fs.readFileSync('/home/user/dungeon-breaker/index.html', 'utf8').replace('</body>', '<script>window.__d={get G(){return G},makeEnemy,TOWN,set sel(v){sel=v},get CH(){return CH}};</script></body>');
fs.writeFileSync('/home/user/dungeon-breaker/_fuzz.html', src);
const OUT = '/tmp/db-test/grab/'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  await pg.goto('file:///home/user/dungeon-breaker/_fuzz.html'); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload(); await pg.waitForTimeout(800); await pg.focus('#game');
  const k = pg.keyboard, W = ms => pg.waitForTimeout(ms), ev = (f, a) => pg.evaluate(f, a);
  await ev(() => { const o = window.updateEnemy; window.updateEnemy = (e, dt) => { e.atkCd = 99; return o(e, dt); }; });
  for (const ci of [0, 1, 2]) {
    await ev(ci => { __d.sel = ci; }, ci);
    await k.press('Enter'); await W(300); await pg.mouse.click(689, 95); await ev(() => __d.TOWN.idx = 0); await k.press('Enter'); await W(1000);
    const setup = (t, extra) => ev(([t, extra]) => { const G = __d.G, p = G.p; G.waveBanner = 0; G.enemies = []; G.projs = []; G.room.cleared = false; p.x = 400; p.y = 400; p.face = 1; p.state = 'idle'; p.grabCd = 0; p.inv = 0;
      const e = __d.makeEnemy(t, 442, 400); e.hp = e.maxHp = 5000; e.state = 'idle'; G.enemies.push(e);
      if (extra) { const o = __d.makeEnemy('gob', extra, 400); o.hp = o.maxHp = 5000; o.state = 'idle'; G.enemies.push(o); }
      window.__S = { p: new Set(), e: new Set(), z: 0 }; clearInterval(window.__iv);
      window.__iv = setInterval(() => { const G = __d.G, e = G.enemies[0]; if (!e) return; __S.p.add(G.p.state); __S.e.add(e.state); __S.z = Math.max(__S.z, e.z); }, 30); }, [t, extra]);
    const res = () => ev(() => { const G = __d.G; return { p: [...__S.p].join(','), e: [...__S.e].join(','), z: Math.round(__S.z), dmg: G.enemies.map(e => e.maxHp - e.hp), ex: Math.round(G.enemies[0].x), px: Math.round(G.p.x) }; });
    // 1) →+Z 잡기 (아렌은 뒤쪽에 다른 적을 두고 던짐 범위 확인)
    await setup('gob', 270);
    await k.down('ArrowRight'); await W(40); await k.press('KeyZ'); await W(60); await k.up('ArrowRight');
    await W(200); await pg.screenshot({ path: OUT + `c${ci}_hold.png` }); await W(350); await pg.screenshot({ path: OUT + `c${ci}_rel.png` });
    await W(1400); const g1 = await res();
    // 2) 그냥 Z는 평타
    await setup('gob'); await k.press('KeyZ'); await W(500); const g2 = await res();
    // 3) 보스: 무력화 아니면 잡기 안 됨 / 무력화면 잡힘
    await setup('boss'); await k.down('ArrowRight'); await W(40); await k.press('KeyZ'); await W(60); await k.up('ArrowRight'); await W(700); const g3 = await res();
    await setup('boss'); await ev(() => { const e = __d.G.enemies[0]; e.brokenT = 3; e.state = 'down'; });
    await k.down('ArrowRight'); await W(40); await k.press('KeyZ'); await W(60); await k.up('ArrowRight'); await W(900); const g4 = await res();
    console.log(await ev(() => __d.CH.id), '\n grab', JSON.stringify(g1), '\n plainZ', JSON.stringify(g2), '\n boss', JSON.stringify(g3), '\n brokenBoss', JSON.stringify(g4));
    await pg.goto('file:///home/user/dungeon-breaker/_fuzz.html'); await W(800); await pg.focus('#game');
    await ev(() => { const o = window.updateEnemy; window.updateEnemy = (e, dt) => { e.atkCd = 99; return o(e, dt); }; });
  }
  console.log('ERRORS', errs); await b.close();
})();
