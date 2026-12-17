// 10-6 전직 3단계: 피해 배율 · 갈래 성장 · 뽑기 보너스 · 전직 변경서
// node tools/test/jobup.js [bal,lvt,nb,chg]  — 마지막 줄 ERRORS [] 면 통과
const { chromium } = require('playwright'); const fs = require('fs');
const src = fs.readFileSync('/home/user/dungeon-breaker/index.html', 'utf8').replace('</body>', '<script>window.__d={TOWN,get G(){return G},get MOVES(){return MOVES}};</script></body>');
fs.writeFileSync('/home/user/dungeon-breaker/_fuzz.html', src);
const PARTS = (process.argv[2] || 'bal,lvt,nb,chg').split(',');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  const W = ms => pg.waitForTimeout(ms), ev = (f, a) => pg.evaluate(f, a);
  const ok = (name, c, v) => { if (!c) errs.push('FAIL ' + name + ' ' + JSON.stringify(v)); console.log((c ? 'ok   ' : 'FAIL ') + name, c ? '' : JSON.stringify(v)); };
  await pg.goto('file:///home/user/dungeon-breaker/_fuzz.html'); await ev(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload(); await W(700);
  if (PARTS.includes('bal')) {
    const r = await ev(() => { const L = () => 5; return { sh: movesAt(CHARS.mujin, L, 20, 'shade').s5.dk, want: (JOB_BAL.shade || {}).s5, base: movesAt(CHARS.mujin, L, 20, '').s5.dk,
      hv: movesAt(CHARS.aren, L, 20, 'heavy').s4.dk, hw: (JOB_BAL.heavy || {}).s4 }; });
    ok('bal shade A dk', r.want > 1 && r.sh === r.want, r); ok('bal heavy F dk', r.hw > 1 && r.hv === r.hw, r); ok('bal base no dk', r.base === undefined, r);
  }
  if (PARTS.includes('lvt')) {
    const r = await ev(() => { const L = () => 5, m = (lv, j) => movesAt(CHARS.aren, L, lv, j);
      const s = slot(); useChar('aren'); const s2 = slot(); const j0 = s2.job, l0 = s2.lv;
      s2.job = 'wind'; s2.lv = 29; const k29 = awkK(); s2.lv = 30; const k30 = awkK(); s2.job = ''; const k0 = awkK(); s2.job = j0; s2.lv = l0;
      return { c21: m(21, 'wind').s1.cd, c20: m(20, 'wind').s1.cd, c22: m(22, 'wind').s1.cd, k29, k30, k0, n22: jobLvt('aren', 'wind', 22).length, n30: jobLvt('aren', 'wind', 30).length, n0: jobLvt('aren', '', 30).length,
        all: ORDER.every(id => JOBS[id].every(b => b.lvt && b.lvt.length === 4 && b.lvt.map(t => t.L).join() === JOB_LVT.join())) }; });
    ok('lvt lv21 same', r.c21 === r.c20, r); ok('lvt lv22 cd -10%', Math.abs(r.c22 - r.c20 * .9) < 1e-9, r);
    ok('lvt awkK', r.k29 === 1 && r.k30 === 1.3 && r.k0 === 1, r); ok('lvt count', r.n22 === 1 && r.n30 === 4 && r.n0 === 0 && r.all, r);
  }
  if (PARTS.includes('nb')) {
    const r = await ev(() => { const L = () => 1;
      return { star: movesAt(CHARS.mujin, L, 20, 'shade').n_star.mark, star0: movesAt(CHARS.mujin, L, 20, '').n_star.mark,
        pl: movesAt(CHARS.serin, L, 20, 'bow').n_venom.arrow, pl0: movesAt(CHARS.serin, L, 20, '').n_venom.arrow,
        sp: movesAt(CHARS.serin, L, 20, 'xbow').n_venom.spread, bomb: movesAt(CHARS.serin, L, 20, 'xbow').n_bomb.dk,
        fw: !!movesAt(CHARS.aren, L, 20, 'wind').n_thrust.finWave, hb: movesAt(CHARS.aren, L, 20, 'heavy').n_thrust.dk,
        fz: [movesAt(CHARS.mujin, L, 20, 'frenzy').n_trip.fps, movesAt(CHARS.mujin, L, 20, '').n_trip.fps],
        all: ORDER.every(id => JOBS[id].every(b => b.nb && b.nb.n && b.nb.d)) }; });
    ok('nb shade mark', r.star === true && !r.star0, r); ok('nb bow pierce', r.pl.pierce === true && r.pl.life > r.pl0.life && !r.pl0.pierce, r);
    ok('nb xbow spread', r.sp === 2 && r.bomb > 1, r); ok('nb wind wave', r.fw, r); ok('nb heavy dk', r.hb >= 1.15, r); ok('nb frenzy fps', r.fz[0] > r.fz[1], r); ok('nb all', r.all, r);
  }
  if (PARTS.includes('chg')) {
    await pg.focus('#game'); await pg.keyboard.press('Enter'); await W(300);
    const setup = g => ev(g => { useChar('aren'); const s = slot(); s.lv = 24; s.job = 'wind'; s.gold = g; s.skl.s1.lv = 4; writeSave(); refreshMoves(); __d.TOWN.tab = JOB_TAB; __d.TOWN.idx = townItems().findIndex(q => q.jobAct === 'change'); }, g);
    const st = () => ev(() => { const s = slot(); return { job: s.job, lv: s.lv, gold: s.gold, sk: s.skl.s1.lv, mv: MOVES.s1.name, idx: __d.TOWN.idx }; });
    await setup(100); await pg.keyboard.press('KeyZ'); await pg.keyboard.press('KeyZ'); await W(100);
    let r = await st(); ok('chg poor', r.idx >= 0 && r.job === 'wind' && r.gold === 100, r);
    await setup(await ev(() => JOB_CHANGE + 7)); await pg.keyboard.press('KeyZ'); await W(100);
    r = await st(); ok('chg confirm first', r.job === 'wind', r);
    await pg.keyboard.press('KeyZ'); await W(100);
    r = await st(); ok('chg done', r.job === 'heavy' && r.lv === 24 && r.sk === 4 && r.gold === 7 && r.mv === '대지 가르기', r);
  }
  await b.close(); console.log('ERRORS', JSON.stringify(errs));
})();
