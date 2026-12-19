// 10-8 긴장감: 강화 하락 · 파괴 · 복구 · 보호 · 장인의 기운 · 대성공 · 망치 타이밍 / 뽑기 카드 뒤집기 · 10연차 보장 · 천장 막대
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = [], ok = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await pg.goto('file:///home/user/dungeon-breaker/index.html');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); });
  await pg.reload(); await pg.waitForTimeout(500);
  await pg.evaluate(() => { useSlot(0); goTown(); }); await pg.waitForTimeout(200);
  // ── 강화 규칙 (enTry: r = [성공 굴림, 대성공 굴림, 파괴 굴림])
  const r = await pg.evaluate(() => {
    const w = (en, ex = {}) => ({ ...makeGear(5, 2, 'aren', 'wpn'), en, ...ex }), o = {};
    let it = w(5); o.f5 = [enTry(it, { r: [.999, 1, 1] }).res, it.en, it.ki];
    o.rate = [enRate(w(5)), enRate(w(5, { ki: 10 })), enRate(w(5, { ki: 10 }), { bonus: 5, bless: true })];
    it = w(5, { ki: 10 }); enTry(it, { r: [0, 1, 1] }); o.okKi = [it.en, it.ki || 0];
    it = w(11); o.down = [enTry(it, { r: [.999, 1, 1] }).res, it.en];
    it = w(11); o.downP = [enTry(it, { r: [.999, 1, 1], pDown: true }).res, it.en];
    it = w(9); o.noDown = [enTry(it, { r: [.999, 1, 1] }).res, it.en];
    it = w(13); o.brk = [enTry(it, { r: [.999, 1, 0] }).res, it.en, !!it.brk];
    it = w(13); o.brkP = [enTry(it, { r: [.999, 1, 0], pBrk: true }).res, it.en, !!it.brk];
    it = w(13); o.brkPP = [enTry(it, { r: [.999, 1, 0], pBrk: true, pDown: true }).res, it.en, !!it.brk];
    it = w(13); o.notBrk = [enTry(it, { r: [.999, 1, .9] }).res, it.en];
    it = w(5); o.great = [enTry(it, { r: [0, 0, 1] }).res, it.en];
    it = w(14); o.great14 = [enTry(it, { r: [0, 0, 1] }).res, it.en];
    // 부서진 장비: 힘 0 · 이름 · 복구 · 저장
    const s = slot(); s.eq.wpn = w(13, { brk: true }); o.name = gnm(s.eq.wpn);
    const gsB = gearStats(s).atk, enB = enSum(s).atk; s.eq.wpn.brk = false; o.gs = [gsB, gearStats(s).atk, enB, enSum(s).atk]; s.eq.wpn.brk = true;
    o.clean = (() => { const g = cleanGear({ ...s.eq.wpn, ki: 15 }, 'aren'); return [!!g.brk, g.ki, g.en]; })();
    o.rep = enRepCost(); enRepair(s.eq.wpn); o.repaired = [s.eq.wpn.en, !!s.eq.wpn.brk];
    // 망치 타이밍 칸
    o.zone = [forgeZone(.5), forgeZone(.56), forgeZone(.1)];
    return o;
  });
  console.log(JSON.stringify(r));
  ok(r.f5[0] === 'fail' && r.f5[1] === 5 && r.f5[2] === 5, 'fail keeps · ki +5');
  ok(r.rate[0] === 90 && r.rate[1] === 100 && r.rate[2] === 100, 'rate ki');
  ok(r.okKi[0] === 6 && r.okKi[1] === 0, 'success resets ki');
  ok(r.down[0] === 'down' && r.down[1] === 10, 'down at 11');
  ok(r.downP[0] === 'fail' && r.downP[1] === 11, 'down protect');
  ok(r.noDown[0] === 'fail' && r.noDown[1] === 9, 'no down under 10');
  ok(r.brk[0] === 'break' && r.brk[2], 'break');
  ok(r.brkP[0] === 'down' && r.brkP[1] === 12 && !r.brkP[2], 'break protect → down');
  ok(r.brkPP[0] === 'fail' && r.brkPP[1] === 13, 'both protect');
  ok(r.notBrk[0] === 'down' && r.notBrk[1] === 12, 'down not break');
  ok(r.great[0] === 'great' && r.great[1] === 7, 'great +2');
  ok(r.great14[1] === 15, 'great cap 15');
  ok(r.name.startsWith('부서진'), 'broken name');
  ok(r.gs[0] === 0 && r.gs[1] > 0 && r.gs[2] === 0 && r.gs[3] > 0, 'broken gives nothing');
  ok(r.clean[0] && r.clean[1] === 15 && r.clean[2] === 13, 'save keeps brk ki');
  ok(r.rep.gold > 0 && r.rep.ess > 0 && r.repaired[0] === 10 && !r.repaired[1], 'repair');
  ok(r.zone[0] === 5 && r.zone[1] === 2 && r.zone[2] === 0, 'zones');
  // ── 대장간 흐름: 망치 → 결과 · 보호 줄 · 부서진 장비 복구
  const f = await pg.evaluate(() => {
    const s = slot(), o = {}; s.gold = 1e7; s.ess = 1e4; s.eq.wpn = { ...makeGear(5, 2, 'aren', 'wpn'), en: 3 }; setTab(0);
    const rows = townItems(); o.rows = rows.map(x => x.name); TOWN.idx = 0; const g0 = s.gold;
    townBuy(); o.aim = TOWN.ham && TOWN.ham.ph; o.noPay = s.gold === g0;
    forgeStrike(); o.after = [s.eq.wpn.en, s.gold < g0, TOWN.ham && TOWN.ham.ph];
    TOWN.ham = null;
    const pi = rows.findIndex(x => x.protRow === 'down'); TOWN.idx = pi; townBuy(); o.prot = TOWN.prot.down;
    s.eq.wpn.en = 11; TOWN.idx = 0; o.desc = townItems()[0].desc;
    s.eq.wpn.brk = true; s.eq.wpn.en = 13; const it0 = townItems()[0]; o.brkRow = [it0.repair, it0.desc];
    TOWN.idx = 0; townBuy(); o.rep = [s.eq.wpn.en, !!s.eq.wpn.brk, !TOWN.ham];
    return o;
  });
  console.log(JSON.stringify(f));
  ok(f.rows.length === 10 && f.rows.some(n => n.includes('하락')) && f.rows.some(n => n.includes('파괴')), 'forge rows');
  ok(f.aim === 'aim' && f.noPay, 'aim first, pay later');
  ok(f.after[0] >= 4 && f.after[1] && f.after[2] === 'hit', 'strike');
  ok(f.prot === true && f.desc.includes('하락 방지'), 'protect toggle');
  ok(f.brkRow[0] && f.brkRow[1].includes('복구'), 'broken row');
  ok(f.rep[0] === 10 && !f.rep[1] && f.rep[2], 'repair flow');
  // 망치 화면을 끝까지 돌려 보기 (키 입력)
  await pg.evaluate(() => { const s = slot(); s.eq.wpn.en = 4; TOWN.prot = {}; TOWN.idx = 0; townBuy(); });
  await pg.waitForTimeout(300); await pg.screenshot({ path: '/tmp/db-test/shots/ten_aim.png' });
  await pg.keyboard.press('z'); await pg.waitForTimeout(450); await pg.screenshot({ path: '/tmp/db-test/shots/ten_hit.png' });
  await pg.waitForTimeout(900); await pg.screenshot({ path: '/tmp/db-test/shots/ten_res.png' });
  const fin = await pg.evaluate(() => [slot().eq.wpn.en, TOWN.ham && TOWN.ham.ph]);
  await pg.keyboard.press('z'); await pg.waitForTimeout(200);
  const closed = await pg.evaluate(() => !TOWN.ham);
  console.log('keys', fin, closed); ok(fin[0] >= 5 && fin[1] === 'res' && closed, 'key flow');
  // 파괴 연출 캡처
  await pg.evaluate(() => { const s = slot(); s.eq.wpn.en = 13; const R = EN_RATE.slice(); EN_RATE[13] = 0; EN_BRK = 1; TOWN.idx = 0; townBuy(); forgeStrike(); EN_RATE[13] = R[13]; EN_BRK = .2; });
  await pg.waitForTimeout(1300); await pg.screenshot({ path: '/tmp/db-test/shots/ten_break.png' });
  ok(await pg.evaluate(() => !!slot().eq.wpn.brk), 'break by flow');
  await pg.evaluate(() => { TOWN.ham = null; });
  // ── 뽑기: 10연차 보장 · 카드 뒤집기 · 천장 막대
  const g = await pg.evaluate(() => {
    const s = slot(), o = {}; s.gold = 1e8; setTab(1);
    const T = tierRaw; tierRaw = () => 0; const L = drawSkills(10); tierRaw = T;
    o.guar = [L.filter(q => q.r >= 1).length, L[9].r];
    o.bar = townItems().find(x => x.gacha === 10).desc;
    TOWN.idx = townItems().findIndex(x => x.gacha === 10); townBuy();
    o.open0 = TOWN.gres.open.filter(Boolean).length; o.fake = Array.isArray(TOWN.gres.show);
    return o;
  });
  await pg.waitForTimeout(400); await pg.screenshot({ path: '/tmp/db-test/shots/ten_cards0.png' });
  await pg.keyboard.press('z'); await pg.waitForTimeout(400);
  const one = await pg.evaluate(() => TOWN.gres && TOWN.gres.open.filter(Boolean).length);
  await pg.keyboard.press('x'); await pg.waitForTimeout(700); await pg.screenshot({ path: '/tmp/db-test/shots/ten_cards1.png' });
  const all = await pg.evaluate(() => TOWN.gres && TOWN.gres.open.every(Boolean));
  await pg.keyboard.press('z'); await pg.waitForTimeout(100); await pg.keyboard.press('z'); await pg.waitForTimeout(200);
  const gone = await pg.evaluate(() => !TOWN.gres);
  // 가짜 낮은 색: 영웅 · 전설만, 한 단계 아래
  const fk = await pg.evaluate(() => { let n = 0, bad = 0; for (let i = 0; i < 400; i++) { const L = [{ r: 3 }, { r: 2 }, { r: 1 }, { r: 0 }], sh = gresShow(L); sh.forEach((v, j) => { if (v !== L[j].r) { n++; if (L[j].r < 2 || v !== L[j].r - 1) bad++; } }); } return [n, bad]; });
  console.log(JSON.stringify(g), one, all, gone, fk);
  ok(g.guar[0] >= 1 && g.guar[1] >= 1, '10 pull guarantee'); ok(g.bar.includes('▮'), 'pity bar');
  ok(g.open0 === 0 && g.fake, 'cards start closed'); ok(one === 1, 'flip one'); ok(all, 'flip all'); ok(gone, 'close');
  ok(fk[0] > 100 && fk[1] === 0, 'fake colors');
  console.log('ERRORS', JSON.stringify(errs)); await b.close();
})();
