// 스킬 뽑기 · 칸 끼우기 · 새 부품 · 새 스킬 (10단계)
const { chromium } = require('playwright');
const ONLY = process.argv[2] || '';   // 예: node tools/test/gacha.js migrate
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = [], ok = (c, m) => { if (!c) errs.push('FAIL ' + m); }, S = '/tmp/db-test/shots/';
  const run = n => !ONLY || ONLY.split(',').includes(n);
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  const ev = (f, a) => pg.evaluate(f, a).catch(e => { errs.push('EVAL ' + e.message.split('\n')[0]); return {}; });
  const fresh = async () => { await pg.goto('file:///home/user/dungeon-breaker/index.html'); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload(); await pg.waitForTimeout(400); };
  await fresh();

  if (run('migrate')) {   // 예전 저장(키별 레벨)을 불러오면 레벨 · 갈래 그대로
    await ev(() => { useSlot(0); const s = slot(); s.sk = { A: 4, S: 2, D: 5, F: 1 }; delete s.skl; delete s.load; s.job = 'wind'; s.lv = 20; writeSave(); });
    await pg.reload(); await pg.waitForTimeout(400);
    const r = await ev(() => { useSlot(0); const s = slot(); return { skl: s.skl, load: s.load, SK, name: MOVES.s1.name, jn: jobBase(CH, 's1', 'wind').name, dA: skDmg('A'), cD: skCd('D'), pity: s.pity, pityL: s.pityL }; });
    console.log('migrate', JSON.stringify(r));
    ok(r.skl && r.skl.s1.lv === 4 && r.skl.s3.lv === 5 && r.skl.s5.lv === 2 && r.skl.s4.lv === 1, 'migrate lv');
    ok(r.SK.A === 's1' && r.load && r.load.A === 's1' && r.name === r.jn, 'migrate job');
    ok(Math.abs(r.dA - 1.45) < 1e-9 && Math.abs(r.cD - .76) < 1e-9 && r.pity === 0 && r.pityL === 0, 'migrate dmg/cd');
    await fresh();
  }
  if (run('swap')) {   // 칸 바꾸기: 다른 칸에 있으면 서로 바꿈, 안 가진 스킬은 안 됨
    const r = await ev(() => { useSlot(0); const a = setLoad('A', 's3'), o = { a, A: SK.A, D: SK.D, saved: slot().load.A }; o.bad = setLoad('S', 'nope'); o.S = SK.S; o.mv = MOVES[SK.A].name; return o; });
    console.log('swap', JSON.stringify(r));
    ok(r.a === true && r.A === 's3' && r.D === 's1' && r.saved === 's3' && r.bad === false && r.S === 's5' && r.mv === '올려베기', 'swap');
  }
  if (run('switch')) {   // 캐릭터 칸을 바꾸면 그 칸의 끼운 스킬로
    const r = await ev(() => { useSlot(1); setLoad('S', 's3'); const o = { m1: SK.S }; useSlot(0); o.a = SK.A; o.cls = CH.id; useSlot(1); o.m2 = SK.S; return o; });
    console.log('switch', JSON.stringify(r));
    ok(r.m1 === 's3' && r.cls === 'aren' && ['s1', 's3'].includes(r.a) && r.m2 === 's3', 'switch');
  }
  console.log('ERRORS', errs); await b.close();
})();
