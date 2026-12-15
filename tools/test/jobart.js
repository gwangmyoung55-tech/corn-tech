// 갈래 새 동작 그림 확인: node jobart.js aren wind ASD
const { chromium } = require('playwright'); const fs = require('fs');
const src = fs.readFileSync('/home/user/dungeon-breaker/index.html', 'utf8').replace('</body>', '<script>window.__d={get G(){return G},makeEnemy,set sel(v){sel=v},set JT(v){JOB_TRY=v}};</script></body>');
fs.writeFileSync('/home/user/dungeon-breaker/_fuzz.html', src);
const [CHR, JT, KEYS] = process.argv.slice(2); const OUT = '/tmp/db-test/jobart/'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.stack.slice(0, 300)));
  const W = ms => pg.waitForTimeout(ms), ev = (f, a) => pg.evaluate(f, a);
  await pg.goto('file:///home/user/dungeon-breaker/_fuzz.html'); await ev(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload(); await W(600); await pg.focus('#game');
  const setup = () => ev(([c, jt]) => { useChar(c); __d.sel = ORDER.indexOf(c); const s = slot(); s.lv = 20; for (const q of 'ASDF') s.skl[SK[q]].lv = 5; __d.JT = jt; newGame(JOB_DG.dojo); updateDojo = () => {}; const G = __d.G; G.waveBanner = 0; G.tipQ = []; G.enemies = [];
      for (let i = 0; i < 3; i++) { const e = __d.makeEnemy(i ? 'gob' : 'dummy', 640 + i * 60, 380 + i * 14); e.state = 'idle'; e.hp = e.maxHp = 1e6; e.atkCd = 99; G.enemies.push(e); }
      const p = G.p; p.x = 440; p.y = 390; p.face = 1; p.mp = 999; G.camX = 160; }, [CHR, JT]);
  const shots = [];
  for (const key of KEYS) {
    await setup(); await W(200);
    await pg.keyboard.down('Key' + key); await W(40); await pg.keyboard.up('Key' + key);
    for (let i = 0; i < 6; i++) { const f = OUT + `${JT}_${key}_${i}.png`; await pg.screenshot({ path: f, clip: { x: 200, y: 180, width: 560, height: 300 } }); shots.push(f); await W(90); }
  }
  await setup(); await W(200); await ev(() => { __d.G.p.awk = 9999; tryAwk(); }); await W(450); await pg.screenshot({ path: OUT + `${JT}_awk.png` });
  console.log('ERR', errs); await b.close();
})();
