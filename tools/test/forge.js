// 대장간: 낀 장비 강화 · 실패 · 정수 · 예전 강화 환불 · 능력치 반영
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = [], ok = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  // 예전 저장: 무기 +3 · 갑옷 +2 → 골드로 돌려받기
  await pg.goto('file:///home/user/dungeon-breaker/index.html');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('db_save_v2', JSON.stringify({ v: 2, cur: 0, slots: [{ cls: 'aren', name: '테스트', gold: 100, wpn: 3, arm: 2 }] })); });
  await pg.reload(); await pg.waitForTimeout(500);
  const ref = await pg.evaluate(() => { const s = slot(); return [s.gold, s.wpn, s.arm, s.refund]; });
  console.log('refund', ref); ok(ref[0] === 100 + 80 + 120 + 170 + 70 + 100 && ref[1] === 0 && ref[3] > 0, 'refund');
  await pg.evaluate(() => { useSlot(0); goTown(); }); await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => TOWN.msg.includes('돌려받았어요') && !slot().refund), 'refund msg');
  // 무기 · 갑옷을 끼고 강화
  const r = await pg.evaluate(() => {
    const tb = () => { forgeStart(); const H = TOWN.ham; if (H) { if (H.deep) { H.ph = 'beat'; H.t = 0; } forgeStrike(true); for (let q = 0; q < 200 && TOWN.ham && TOWN.ham.ph !== 'res'; q++) forgeInput(.05); TOWN.ham = null; } };   // 망치 타이밍을 건너뛰고 바로 결과 (+9부터는 세 번 두드리기)
    const s = slot(); s.gold = 1e6; s.ess = 1000; s.eq.wpn = makeGear(5, 2, 'aren', 'wpn'); s.eq.body = makeGear(5, 1, 'aren', 'body'); delete s.eq.head;
    setTab(0); const a0 = atkMul(), h0 = hpMul(), d0 = defMul(), c0 = critRate();
    const o = { cells: [0, 1, 2].map(i => !!fgAt(i)) };
    fgSel(0); for (let i = 0; i < 5; i++) tb();   // +0~+4 는 늘 성공
    o.wen = s.eq.wpn.en; o.atk = [a0, atkMul()];
    fgSel(2); tb(); o.ben = s.eq.body.en; o.def = [d0, defMul()]; o.hp = [h0, hpMul()];
    fgSel(1); const g0 = s.gold; tb(); o.emptyNoCost = s.gold === g0;
    // 실패: 성공률 0으로 고정해 보기
    const R = EN_RATE.slice(); EN_RATE[5] = 0; fgSel(0); s.eq.wpn.en = 5; delete s.eq.wpn.ki; /* 대성공(+2)이 앞에서 나와도 +5에서 시험 */ const e0 = s.ess, gg = s.gold; tb(); o.fail = [s.eq.wpn.en, gg - s.gold, e0 - s.ess, TOWN.msg]; EN_RATE[5] = R[5];
    TOWN.prot = { down: true, brk: true }; s.ess = 1e6; for (let i = 0; i < 200 && s.eq.wpn.en < EN_MAX; i++) tb(); o.max = s.eq.wpn.en; tb(); o.maxMsg = TOWN.msg;
    o.name = gnm(s.eq.wpn); o.lines = gearLines(s.eq.wpn).slice(-1)[0];
    // 장비를 벗으면 강화 힘도 빠짐
    const w = s.eq.wpn; delete s.eq.wpn; o.atkOff = atkMul(); s.eq.wpn = w;
    // 가방 장비도 강화 (끼지 않아도) · 일괄 분해는 강화한 장비를 남김
    const bg = makeGear(5, 0, 'aren', 'wpn'), pl = makeGear(5, 0, 'aren', 'wpn'); s.bag = [bg, pl]; fgSel(NEQ + fgBag().indexOf(bg)); tb(); tb(); o.bag = [bg.en, pl.en || 0]; o.bulk = [bulkList(s).includes(bg), bulkList(s).includes(pl)]; s.bag = [];
    // 저장 · 다시 불러오기
    writeSave(); return o;
  });
  console.log(JSON.stringify(r));
  ok(r.cells.join() === 'true,false,true', 'cells'); ok(r.bag[0] >= 2 && r.bag[1] === 0, 'bag forge ' + r.bag); ok(!r.bulk[0] && r.bulk[1], 'bulk keeps enhanced ' + r.bulk);
  ok(r.wen === 5 && r.atk[1] > r.atk[0] * 1.3, 'wpn en');
  ok(r.ben === 1 && r.def[1] < r.def[0] && r.hp[1] > r.hp[0], 'body en'); ok(r.emptyNoCost, 'empty');
  ok(r.fail[0] === 5 && r.fail[1] > 0 && r.fail[2] === 6 && r.fail[3].includes('실패'), 'fail'); ok(r.max === 15 && r.maxMsg.includes('최대'), 'max');
  ok(r.name.startsWith('+15 '), 'name'); ok(r.atkOff < r.atk[0] * 1.01, 'unequip');
  await pg.evaluate(() => { fgSel(0); TOWN.msgT = 0; }); await pg.waitForTimeout(200);
  await pg.screenshot({ path: '/tmp/db-test/shots/forge.png' });
  await pg.reload(); await pg.waitForTimeout(400);
  ok(await pg.evaluate(() => slot().eq.wpn.en === 15 && slot().eq.body.en === 1), 'persist');
  // 던전 안에서도 반영: 이동 속도 · 공격력
  await pg.evaluate(() => { useSlot(0); TOWN.dg = 0; TOWN.diff = 0; newGame(); }); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => G.ens.atk === 105), 'in game');
  console.log('ERRORS', errs); await b.close();
})();
