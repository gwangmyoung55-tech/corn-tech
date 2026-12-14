// 8-3a 전직 시스템
const { chromium } = require('playwright'); const fs = require('fs');
const src = fs.readFileSync('/home/user/dungeon-breaker/index.html', 'utf8').replace('</body>', '<script>window.__d={get G(){return G},makeEnemy,TOWN,set sel(v){sel=v},get CH(){return CH},get MOVES(){return MOVES},get JT(){return JOB_TRY},get DG(){return DUNGEON}};</script></body>');
fs.writeFileSync('/home/user/dungeon-breaker/_fuzz.html', src);
const OUT = '/tmp/db-test/job/'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  const k = pg.keyboard, W = ms => pg.waitForTimeout(ms), ev = (f, a) => pg.evaluate(f, a);
  await pg.goto('file:///home/user/dungeon-breaker/_fuzz.html'); await ev(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload(); await W(700); await pg.focus('#game');
  await k.press('Enter'); await W(300);
  // 전직 탭 (Lv1): 시험 잠김
  await ev(() => { __d.TOWN.tab = 5; __d.TOWN.idx = 1; }); await k.press('KeyZ'); await W(200);
  console.log('pick', await ev(() => __d.TOWN.jobSel), errs);
  await ev(() => { __d.TOWN.idx = 3; }); await k.press('KeyZ'); await W(200);
  console.log('exam locked msg', await ev(() => [__d.TOWN.msg, scene]));
  await ev(() => { __d.TOWN.idx = 1; }); await W(200); await pg.screenshot({ path: OUT + 'tab_lv1.png' });
  // 체험 방
  await ev(() => { __d.TOWN.idx = 2; }); await k.press('KeyZ'); await W(1500);
  console.log('dojo', await ev(() => ({ scene, dg: __d.DG.id, jt: __d.JT, job: jobName(), foes: __d.G.enemies.map(e => e.t).join(',') })));
  // 인형 때리기
  for (let i = 0; i < 12; i++) { await k.press('KeyZ'); await W(120); }
  await ev(() => { const p = __d.G.p, e = __d.G.enemies[0]; p.x = e.x - 60; p.y = e.y; p.face = 1; });
  for (let i = 0; i < 16; i++) { await k.press('KeyZ'); await W(110); }
  await k.press('KeyA'); await W(700);
  const d1 = await ev(() => ({ dps: dojoDps(), hp: __d.G.enemies.filter(e => ETYPES[e.t].dummy).map(e => e.hp + '/' + e.maxHp).join(' '), php: __d.G.p.hp, pot: slot().pot.hp }));
  console.log('dojo hit', JSON.stringify(d1));
  await ev(() => { const e = __d.G.enemies[0]; e.hp = 5; hitEnemy(e, Object.values(__d.MOVES)[0], 1); }); console.log('dummy alive', await ev(() => [__d.G.enemies[0].dead, __d.G.enemies[0].hp]));
  await W(3500); console.log('foes spawned', await ev(() => __d.G.enemies.map(e => e.t).join(',')));
  await pg.screenshot({ path: OUT + 'dojo.png' });
  await k.press('KeyC'); await W(400); console.log('swap', await ev(() => [__d.JT, jobName(), scene]));
  await pg.screenshot({ path: OUT + 'dojo2.png' });
  await ev(() => { __d.G.p.hp = 1; usePotion('hp'); }); console.log('pot kept', await ev(() => slot().pot.hp));
  // 마을로
  await k.press('KeyP'); await W(100); await k.press('Enter'); await W(400);
  console.log('back', await ev(() => [scene, __d.JT, jobName(), slot().job, slot().gold]));
  // Lv20 → 시험: 한 번 → 확인 메시지, 두 번 → 시작
  await ev(() => { slot().lv = 20; __d.TOWN.tab = 5; __d.TOWN.idx = 3; }); await k.press('KeyZ'); await W(200);
  console.log('confirm1', await ev(() => [__d.TOWN.msg, scene]));
  await pg.screenshot({ path: OUT + 'tab_confirm.png' });
  await k.press('KeyZ'); await W(1200);
  console.log('exam', await ev(() => [scene, __d.DG.id, __d.JT, jobName(), __d.G.enemies.map(e => e.t).join(',')]));
  // 실패
  await ev(() => { gameOver(); }); await W(1200); await pg.screenshot({ path: OUT + 'exam_fail.png' });
  console.log('fail', await ev(() => [slot().job, __d.G.mode]));
  await k.press('KeyR'); await W(1000); console.log('retry', await ev(() => [__d.DG.id, __d.JT, __d.G.mode]));
  // 시험 승리: 방 1 정리 → 보스방 → 보스 처치
  await ev(() => { const G = __d.G; G.enemies.forEach(e => { e.hp = 1; }); G.enemies.forEach(e => hitEnemy(e, Object.values(__d.MOVES)[0], 1)); });
  await W(2500);
  await ev(() => { const G = __d.G; G.trans = { t: 0, to: G.rooms[1], via: 'R', done: false }; }); await W(2000);
  console.log('boss room', await ev(() => [__d.G.room.id, __d.G.enemies.map(e => e.t + ':' + e.hp).join(',')]));
  await pg.screenshot({ path: OUT + 'exam_boss.png' });
  await ev(() => { const e = __d.G.enemies.find(e => e.t === 'examiner'); __d.G.enemies.forEach(x => { x.hp = 1; hitEnemy(x, Object.values(__d.MOVES)[0], 1); }); });
  await W(3500);
  console.log('done', await ev(() => [__d.G.mode, slot().job, jobName(), JSON.parse(localStorage.getItem(SAVE_KEY)).slots[0].job]));
  await pg.screenshot({ path: OUT + 'exam_clear.png' });
  await k.press('Enter'); await W(500);
  await ev(() => { __d.TOWN.tab = 5; __d.TOWN.idx = 1; }); await k.press('KeyZ'); await W(200);
  console.log('after', await ev(() => [scene, jobName(), __d.TOWN.msg]));
  await pg.screenshot({ path: OUT + 'tab_done.png' });
  await pg.reload(); await W(700); await pg.screenshot({ path: OUT + 'title.png' });
  console.log('reload', await ev(() => SAVE.slots[0].job));
  console.log('ERRORS', errs); await b.close();
})();
