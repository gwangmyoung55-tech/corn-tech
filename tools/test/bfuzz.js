const { chromium } = require('playwright'); const fs = require('fs');
const src = fs.readFileSync('/home/user/dungeon-breaker/index.html', 'utf8').replace('</body>', '<script>window.__d={get G(){return G},set sel(v){sel=v},set JT(v){JOB_TRY=v}};</script></body>');
fs.writeFileSync('/home/user/dungeon-breaker/_fuzz.html', src);
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.stack.slice(0, 300)));
  const W = ms => pg.waitForTimeout(ms), ev = (f, a) => pg.evaluate(f, a);
  await pg.goto('file:///home/user/dungeon-breaker/_fuzz.html'); await ev(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload(); await W(600); await pg.focus('#game');
  const keys = ['KeyZ','KeyX','KeyC','KeyA','KeyS','KeyD','KeyF','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
  // 새 스킬 6개를 세 개씩 두 판에 나눠 S·D·F에 끼워요 (그 판은 쿨타임 0 · MP 가득으로 마구 누르기: 덫 · 연막 · 분신이 쌓여도 괜찮은지)
  const NEW = { aren: [['n_thrust','n_swords','n_dive'], ['n_guard','n_lance','n_ward']], mujin: [['n_star','n_gale','n_trip'], ['n_smoke','n_btrap','n_clone']], serin: [['n_pierce','n_whirl','n_venom'], ['n_rope','n_bomb','n_hawk']] };
  for (const [c, jt, nw] of [['aren','heavy'],['mujin','shade'],['mujin','frenzy'],['serin','bow'],['serin','xbow'],['aren','',1],['aren','',2],['mujin','',1],['mujin','',2],['serin','',1],['serin','',2]]) {
    await ev(([c, jt, nw, NEW]) => { useChar(c); __d.sel = ORDER.indexOf(c); const s = slot(); s.lv = 20; for (const q of 'ASDF') s.skl[SK[q]].lv = 3; if (nw) { NEW[c][nw - 1].forEach((m, i) => { s.skl[m] = { lv: 5, pc: 0 }; setLoad('SDF'[i], m); }); } __d.JT = jt || ''; newGame(DUNGEONS[2]); __d.G.p.hp = __d.G.p.maxHp = 99999; }, [c, jt, nw, NEW]);
    const st = new Set();
    for (let i = 0; i < 160; i++) { const k = keys[Math.floor(Math.random() * keys.length)]; await pg.keyboard.down(k); await W(60 + Math.random() * 120); await pg.keyboard.up(k); if (nw) await ev(() => { __d.G.p.cds = {}; __d.G.p.mp = 999; }); if (i % 10 == 0) st.add(await ev(() => __d.G.p.state)); }
    console.log(c, jt || ('new:' + Object.values(await ev(() => SK)).join('/')), [...st].join(','));
  }
  console.log('ERR', errs); await b.close();
})();
