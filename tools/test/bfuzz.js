const { chromium } = require('playwright'); const fs = require('fs');
const src = fs.readFileSync('/home/user/dungeon-breaker/index.html', 'utf8').replace('</body>', '<script>window.__d={get G(){return G},set sel(v){sel=v},set JT(v){JOB_TRY=v}};</script></body>');
fs.writeFileSync('/home/user/dungeon-breaker/_fuzz.html', src);
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.stack.slice(0, 300)));
  const W = ms => pg.waitForTimeout(ms), ev = (f, a) => pg.evaluate(f, a);
  await pg.goto('file:///home/user/dungeon-breaker/_fuzz.html'); await ev(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload(); await W(600); await pg.focus('#game');
  const keys = ['KeyZ','KeyX','KeyC','KeyA','KeyS','KeyD','KeyF','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
  for (const [c, jt] of [['aren','heavy'],['mujin','shade'],['mujin','frenzy'],['serin','bow'],['serin','xbow']]) {
    await ev(([c, jt]) => { useChar(c); __d.sel = ORDER.indexOf(c); const s = slot(); s.lv = 20; for (const q of 'ASDF') s.sk[q] = 3; __d.JT = jt; newGame(DUNGEONS[2]); __d.G.p.hp = __d.G.p.maxHp = 99999; }, [c, jt]);
    const st = new Set();
    for (let i = 0; i < 160; i++) { const k = keys[Math.floor(Math.random() * keys.length)]; await pg.keyboard.down(k); await W(60 + Math.random() * 120); await pg.keyboard.up(k); if (i % 10 == 0) st.add(await ev(() => __d.G.p.state)); }
    console.log(c, jt, [...st].join(','));
  }
  console.log('ERR', errs); await b.close();
})();
