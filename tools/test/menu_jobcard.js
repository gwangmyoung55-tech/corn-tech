// 전직 카드 장면 시험 + 사진: node test/jobcard.js 폴더
const { chromium } = require('playwright'), path = require('path');
(async () => { const D = process.argv[2], b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 2 }), errs = [], out = []; pg.on('pageerror', e => errs.push(e.message));
  const ok = (n, c, x) => out.push(`${c ? 'ok' : 'FAIL'} ${n} ${x === undefined ? '' : JSON.stringify(x)}`), st = () => pg.evaluate(() => ({ on: !!JC && !(JC.wait > 0), n: JC && JC.n, len: JC && JC.list.length, scene, end: G && +G.endT.toFixed(2) }));
  await pg.goto('file://' + path.resolve(__dirname, '../../index.html')); await pg.waitForTimeout(1500);
  const exam = (cls, owned) => pg.evaluate(([cls, owned]) => { JC = null; useChar(cls); const s = slot(); s.job = ''; s.lv = 20; for (const k in s.skl) if (k.startsWith('n_')) delete s.skl[k]; const N = Object.keys(CH.moves).filter(k => k.startsWith('n_')); N.slice(0, owned).forEach((k, i) => { s.skl[k] = { lv: 1 + i % 5, pc: 0 }; }); s.load = { ...CH.keys }; if (owned) s.load.A = N[0]; applyChar(cls); JOB_TRY = JOBS[cls][1].id; newGame(JOB_DG.exam); TALK = null; paused = false; hasFocus = true; G.tut = null; finishExam(); TALK = null; }, [cls, owned]).catch(e => errs.push('exam ' + e.message));
  await exam('aren', 6); await pg.waitForTimeout(400); let q = await st(); ok('합격 직후에는 전직 완료 화면', !q.on, q);
  await pg.waitForTimeout(900); q = await st(); ok('그다음 카드가 뜸', q.on && q.len === 10, q); await pg.screenshot({ path: D + '/mid0.png' });
  await pg.waitForTimeout(900); await pg.screenshot({ path: D + '/mid1.png' }); const e0 = (await st()).end;
  await pg.waitForTimeout(3600); q = await st(); ok('모두 뒤집힘 · 게임은 멈춰 있음', q.n === 10 && q.end === e0, q); await pg.screenshot({ path: D + '/end_aren.png' });
  await pg.evaluate(() => pressed.add('atk')); await pg.waitForTimeout(150); q = await st(); ok('누르면 닫히고 결과 화면 (마을로 안 튕김)', !q.on && q.scene === 'game', q);
  await exam('mujin', 0); await pg.waitForTimeout(1700); await pg.evaluate(() => pressed.add('atk')); await pg.waitForTimeout(120); q = await st(); ok('한 번 누르면 모두 뒤집기 (뽑은 스킬 없음: 4장)', q.on && q.n === 4 && q.len === 4, q); await pg.waitForTimeout(700); await pg.screenshot({ path: D + '/end_none.png' });
  await pg.mouse.click(480, 300); await pg.waitForTimeout(120); q = await st(); ok('화면을 눌러도 닫힘', !q.on && q.scene === 'game', q);
  await exam('aren', 6); await pg.waitForTimeout(200); await pg.evaluate(() => { goTown(); TALK = null; }); await pg.waitForTimeout(1200); q = await st(); ok('기다리는 동안 마을로 가면 취소', !q.on, q);
  const town = pre => pg.evaluate(pre => { useChar('serin'); const s = slot(); s.job = 'bow'; s.lv = 33; s.gold = 9e8; for (const k in CH.moves) if (k.startsWith('n_')) s.skl[k] = { lv: 5, pc: 0 }; applyChar('serin'); goTown(); TALK = null; TOWN.open = true; TOWN.lockT = 0; TOWN.tab = JOB_TAB; const i = jbActs().findIndex(r => r.k === pre); jbDo(i); if (pre !== 'done') jbDo(i); return [i, slot().job, JC && JC.list.map(c => c.a + '>' + c.z)]; }, pre);
  let r = await town('done'); ok('전직 탭 다시 보기', r[0] >= 0 && r[2] && r[2].some(x => x === '관통 화살>천리시'), r[2]); await pg.evaluate(() => { JC = null; }); await pg.waitForTimeout(200); await pg.screenshot({ path: D + '/town.png' });
  r = await town('change'); ok('갈래 바꾸기: 옛 변신 → 새 변신', r[1] === 'xbow' && r[2].some(x => x === '천리시>벽력 볼트'), r[2]); await pg.waitForTimeout(5400); await pg.screenshot({ path: D + '/end_serin.png' });
  await pg.evaluate(() => { pressed.add('atk'); }); await pg.waitForTimeout(150); q = await st(); ok('마을에서도 닫힘', !q.on && q.scene === 'town');
  console.log(out.join('\n')); console.log('errors', errs); await b.close(); })();
