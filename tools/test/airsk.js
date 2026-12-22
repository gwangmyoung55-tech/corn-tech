// 7-4 공중 스킬: 띄운 적에게 점프 → 스킬 키, 맞는지 · 한 번만 · 땅에선 원래 스킬
const { chromium } = require('playwright'); const fs = require('fs');
const src = fs.readFileSync('/home/user/dungeon-breaker/index.html', 'utf8').replace('</body>', '<script>window.__d={get G(){return G},makeEnemy,TOWN,set sel(v){sel=v},get CH(){return CH},get MOVES(){return MOVES}};</script></body>');
fs.writeFileSync('/home/user/dungeon-breaker/_fuzz.html', src);
const OUT = '/tmp/db-test/airsk/'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  await pg.goto('file:///home/user/dungeon-breaker/_fuzz.html'); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload(); await pg.waitForTimeout(800); await pg.focus('#game');
  const k = pg.keyboard, W = ms => pg.waitForTimeout(ms), ev = (f, a) => pg.evaluate(f, a);
  for (const ci of [0, 1, 2]) {
    await ev(() => { const o = window.updateEnemy; if (!o.__w) { window.updateEnemy = (e, dt) => { e.atkCd = 99; return o(e, dt); }; window.updateEnemy.__w = 1; } });
    await ev(ci => { __d.sel = ci; }, ci);
    await k.press('Enter'); await W(300); await pg.mouse.click(689, 95); await ev(() => __d.TOWN.idx = 0); await k.press('Enter'); await W(1000);
    await ev(() => { const G = __d.G, p = G.p; G.waveBanner = 0; G.enemies = []; G.projs = []; G.room.cleared = false; p.x = 400; p.y = 400; p.face = 1; p.state = 'idle'; p.mp = 999; p.airCd = 0;
      const e = __d.makeEnemy('gob', 470, 400); e.hp = e.maxHp = 5000; e.state = 'air'; e.z = 30; e.vz = 640; G.enemies.push(e);
      window.__S = { ps: new Set(), es: new Set(), ez: 0, pz: 0, bounce: 0 }; clearInterval(window.__iv);
      window.__iv = setInterval(() => { const G = __d.G, e = G.enemies[0], p = G.p; __S.ps.add(p.state + (p.move ? ':' + p.move : '')); __S.es.add(e.state); __S.ez = Math.max(__S.ez, e.z); __S.pz = Math.max(__S.pz, p.z); if (e.state === 'air' && e.vz < -600) __S.bounce = 1; }, 20); });
    await k.press('KeyX'); await W(160); await k.press('KeyA'); await W(250);
    await pg.screenshot({ path: OUT + `c${ci}_a.png` }); await W(250); await pg.screenshot({ path: OUT + `c${ci}_b.png` });
    await k.press('KeyS'); // 같은 점프에서 두 번째 → 안 됨
    await W(1600);
    const r = await ev(() => { const G = __d.G, e = G.enemies[0], p = G.p; return { ps: [...__S.ps].join(' '), es: [...__S.es].join(','), dmg: e.maxHp - e.hp, ez: Math.round(__S.ez), pz: Math.round(__S.pz), spike: __S.bounce, airCd: +(p.airCd || 0).toFixed(1), mp: p.mp, state: p.state }; });
    // 땅에서 A → 원래 스킬
    await ev(() => { const p = __d.G.p; p.state = 'idle'; p.z = 0; for (const k in p.cds) p.cds[k] = 0; }); await k.press('KeyA'); await W(80);
    const ground = await ev(() => __d.G.p.move);
    console.log(await ev(() => __d.CH.id), JSON.stringify(r), 'groundA', ground);
    await pg.goto('file:///home/user/dungeon-breaker/_fuzz.html'); await W(800); await pg.focus('#game');
  }
  console.log('ERRORS', errs); await b.close();
})();
