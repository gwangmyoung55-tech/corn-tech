// 운영자 모드 시험: node tools/test/op.js [pw,tools,mix,block,save,phone]
const { chromium } = require('playwright'), fs = require('fs');
const R = '/home/user/dungeon-breaker', OUT = '/tmp/db-test/op'; fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(R + '/_fuzz.html', fs.readFileSync(R + '/index.html', 'utf8'));
const ONLY = process.argv[2] ? process.argv[2].split(',') : null, on = k => !ONLY || ONLY.includes(k);
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }), errs = [], ok = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  const open = async (o = {}) => {
    const pg = await (await b.newContext({ viewport: { width: 960, height: 540 }, ...o })).newPage(); pg.on('pageerror', e => errs.push(e.message));
    await pg.goto('file://' + R + '/_fuzz.html'); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload(); await pg.waitForTimeout(800); return pg;
  };
  const row = pg => pg.evaluate(() => { if (!OPT_OPEN) openOpt(); optChange(OPT_ROWS.findIndex(q => q.k === 'op'), 1); });
  const pwSet = async pg => { await row(pg); await pg.fill('#opPw', 'abcd1'); await pg.fill('#opPw2', 'abcd1'); await pg.keyboard.press('Enter'); await pg.waitForFunction(() => OPM.on); };
  // 화면에서 직접: 비밀번호 → 운영자 캐릭터 만들기 → 마을
  const makeOp = async pg => { await pwSet(pg); await pg.click('#opMake'); await pg.fill('#nameIn', '운영'); await pg.keyboard.press('Enter'); await pg.waitForFunction(() => slot().op && SEL.mode === 'list'); await pg.evaluate(() => { slot().sto = STORY_KEYS.slice(); enterSlot(SAVE.cur); }); };
  const msg = pg => pg.textContent('#opMsg');

  if (on('pw')) {
    const pg = await open(); await row(pg); await pg.fill('#opPw', 'abc'); await pg.fill('#opPw2', 'abc'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(100); ok(/4글자/.test(await msg(pg)), '짧은 비밀번호 막기');
    await pg.fill('#opPw', 'zxas1'); await pg.fill('#opPw2', 'zxas2'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(100); ok(/달라요/.test(await msg(pg)), '두 비밀번호 비교');
    ok(await pg.evaluate(() => scene === 'title' && !OPM.on && SEL.mode === 'list'), '글자를 칠 때 게임이 안 움직여요');
    await pg.fill('#opPw2', 'zxas1'); await pg.keyboard.press('Enter'); await pg.waitForFunction(() => OPM.on); ok(!(await pg.evaluate(() => localStorage.getItem('db_op'))).includes('zxas1'), '비밀번호를 그대로 저장하지 않아요');
    await pg.reload(); await pg.waitForTimeout(700); ok(await pg.evaluate(() => !OPM.on), '새로 열면 꺼짐'); await row(pg); await pg.screenshot({ path: OUT + '/pw.png' });
    await pg.fill('#opPw', 'nope1'); await pg.keyboard.press('Enter'); await pg.waitForFunction(() => /달라요/.test(document.getElementById('opMsg').textContent)); ok(await pg.evaluate(() => !OPM.on), '틀리면 안 켜져요');
    await pg.fill('#opPw', 'zxas1'); await pg.keyboard.press('Enter'); await pg.waitForFunction(() => OPM.on); ok(!await pg.$('#opLvU'), '키우던 캐릭터에는 도구가 없어요');
    const s = await pg.evaluate(() => { useSlot(0); goTown(); const a = JSON.stringify(slot()); return [opLevel(40), opGold(5), opBoxes(3, 5), opReset(), a === JSON.stringify(slot())]; }); ok(!s[0] && !s[1] && !s[2] && !s[3] && s[4], '함수로 불러도 키우던 캐릭터는 그대로 ' + s);
    await pg.evaluate(() => { opClose(); opOpen(); }); await pg.keyboard.press('Escape'); ok(await pg.evaluate(() => !opIsOpen() && OPT_OPEN), 'Esc는 운영자 창만 닫아요');
    await row(pg); await pg.click('#opOff'); await pg.evaluate(() => { closeOpt(); goSelect(); openCreate(); }); ok(await pg.evaluate(() => createBtns().length === 2), '끄면 만들기 단추도 없어요'); await pg.close();
  }
  if (on('tools')) {
    const pg = await open(); await makeOp(pg); await row(pg); const g = f => pg.evaluate(f);
    await pg.click('#opLv40'); ok(await g(() => slot().lv === 40 && slot().xp === 0), 'Lv40'); await pg.click('#opLvU'); ok(await g(() => slot().lv === 40), '40이 끝'); await pg.click('#opLvD'); ok(await g(() => slot().lv === 39), '하나 내리기');
    await pg.click('#opG1000000'); await pg.click('#opG10000'); ok(await g(() => slot().gold === 1010000), '골드 더하기'); await g(() => { slot().gold = 999999999; opDraw(); }); await pg.click('#opG1000000'); ok(await g(() => slot().gold === 1e9), '10억까지'); await pg.click('#opG0'); ok(await g(() => slot().gold === 0), '0으로'); await pg.click('#opG1000000');
    for (let r = 0; r < 6; r++) { await pg.selectOption('#opR', String(r)); await pg.selectOption('#opN', '5'); await pg.click('#opBox'); } ok(await g(() => boxCount(slot()) === 30), '상자 30개'); await pg.screenshot({ path: OUT + '/tools.png' });
    const o = await g(() => { const s = slot(); s.box = cleanBox(s.box); s.bag = []; const L = []; for (let i = 0; i < 30 && s.box.length; i++) { s.bag = []; const x = boxOpenOne(s, 0); L.push([x.r, x.lv]); } return L; });
    ok(o.length === 30 && o.every((x, i) => x[0] === Math.floor(i / 5) && x[1] === 39), '등급 · 레벨대로 열려요 ' + JSON.stringify(o));
    ok(await g(() => { boxAdd(slot(), { k: 'op', dg: 'op', d: 'op', r: 0, lv: 1 }); const n = opBoxes(0, 50); while (opBoxes(0, 50)); return n === 50 && boxCount(slot()) === 999; }), '999개까지');
    await pg.click('#opLv1'); ok(await g(() => slot().lv === 1), 'Lv1');
    await g(() => { slot().job = JOBS[slot().cls][0].id; for (const v of [1, 19, 20, 40]) opLevel(v); });   // 전직한 채 레벨을 내려도 오류가 없어요
    await pg.click('#opReset'); ok(await g(() => slot().gold > 0), '처음으로는 한 번 더 물어요'); await pg.click('#opReset'); ok(await g(() => { const s = slot(); return s.lv === 1 && !s.gold && !s.job && !s.bag.length && !boxCount(s) && s.op && s.name === '운영'; }), '처음으로');
    await g(() => { opClose(); closeOpt(); slot().sto = STORY_KEYS.slice(); goSelect(); }); await pg.waitForTimeout(300); await pg.screenshot({ path: OUT + '/select.png' });
    await g(() => { openCreate(); }); await pg.waitForTimeout(200); await pg.mouse.click(165, 477); ok(await g(() => OPM.make && nameIn.style.display === 'block'), '만들기 화면 단추'); await pg.waitForTimeout(200); await pg.screenshot({ path: OUT + '/create.png' });
    await g(() => { closeCreate(); useSlot(3); TOWN.dg = 0; TOWN.diff = 0; newGame(); paused = true; const l = slot().lv; if (opLevel(9) || slot().lv !== l) throw new Error('던전에서 바뀜'); }); await row(pg); ok(!await pg.$('#opLvU') && !await pg.$('#opMake'), '던전에서는 안내만'); await pg.close();
  }
  if (on('mix')) {
    const pg = await open(); await pg.evaluate(() => { useSlot(0); goTown(); SAVE.store.n = STORE_STEP; SAVE.store.items = []; writeSave(); }); await makeOp(pg);
    const r = await pg.evaluate(() => {
      const o = {}, J = () => JSON.stringify(OP_SHARED.map(k => JSON.parse(localStorage.getItem(SAVE_KEY))[k])), was = J(), pick = OP_SHARED.map(k => OP_REAL[k]);
      opLevel(40); opGold(5e6); const e = { t: BOOK_IDS[0] }; for (let i = 0; i < 500; i++) recKill(e); recFinish({ mc: 999, h: 0, rank: 'SSS' }); recStat('myth', 9); achCheck();
      SAVE.book[BOOK_IDS[0]] = 777; SAVE.ach.lv20 = 1; SAVE.daily.stamps = 90; SAVE.store.items.push(makeGear(40, 3, slot().cls)); slot().job = JOBS[slot().cls][0].id; writeSave(); o.disk = J() === was;
      loadSave(); o.reload = J() === was && isOp() && !SAVE.store.items.length && SAVE.book[BOOK_IDS[0]] !== 777;
      SAVE.book[BOOK_IDS[0]] = 55; useSlot(0); o.back = JSON.stringify(OP_SHARED.map(k => SAVE[k])) === was && !OP_REAL; achCheck(); o.noAch = !SAVE.ach.lv20;
      recKill(e); o.real = SAVE.book[BOOK_IDS[0]] === 1; useSlot(3); o.keep = JSON.parse(localStorage.getItem(SAVE_KEY)).book[BOOK_IDS[0]] === 1; deleteSlot(3); o.del = !isOp() && !OP_REAL && SAVE.book[BOOK_IDS[0]] === 1; return o;
    }); for (const k in r) ok(r[k], 'mix ' + k); await pg.close();
  }
  if (on('block')) {
    const pg = await open(); await makeOp(pg);
    const r = await pg.evaluate(() => { stOpen(); const a = !TOWN.st; let c = true, d = true; if (typeof auOpen === 'function') { auOpen(); c = !auIsOpen(); const g0 = SAVE.slots[0].gold, o0 = slot().gold; auRestore({ who: '운영', gold: 70, item: null }); d = slot().gold === o0 && SAVE.slots[0].gold === g0 + 70; } useSlot(0); goTown(); stOpen(); return { a, c, d, e: !!TOWN.st }; });
    for (const k in r) ok(r[k], 'block ' + k); await pg.close();
  }
  if (on('save')) {
    const pg = await open(); await makeOp(pg);
    const r = await pg.evaluate(async () => { opLevel(33); opBoxes(5, 5); SAVE.book[BOOK_IDS[0]] = 888; const ns = await bkDecode(await bkEncode(saveOut())), i = ns.slots.findIndex(s => s.op); const o = { op: i === 3 && ns.slots[3].lv === 33 && boxCount(ns.slots[3]) === 5, real: !ns.book[BOOK_IDS[0]], plain: ns.slots.slice(0, 3).every(s => !('op' in s)) }; bkApply(ns); o.in = isOp() && !!OP_REAL && !OP_REAL.book[BOOK_IDS[0]]; return o; });
    for (const k in r) ok(r[k], 'save ' + k); await pg.close();
  }
  if (on('phone')) {
    const pg = await open({ viewport: { width: 740, height: 360 }, hasTouch: true, isMobile: true }); await makeOp(pg); await row(pg); await pg.waitForTimeout(200); await pg.tap('#opLv20');
    const o = await pg.evaluate(() => { const w = document.querySelector('#op .win'), q = w.getBoundingClientRect(); return { fit: q.top >= 0 && q.bottom <= innerHeight && w.scrollWidth <= w.clientWidth + 1, scroll: w.scrollHeight - w.clientHeight, lv: slot().lv, opt: optRowY(OPT_ROWS.length) + 30 }; });
    ok(o.fit && o.lv === 20 && o.opt <= 540, 'phone ' + JSON.stringify(o)); await pg.screenshot({ path: OUT + '/phone.png' });
    await pg.evaluate(() => opClose()); await pg.waitForTimeout(200); await pg.screenshot({ path: OUT + '/opt.png' }); await pg.close();
  }
  await b.close(); console.log('ERRORS', JSON.stringify(errs)); process.exit(errs.length ? 1 : 0);
})();
