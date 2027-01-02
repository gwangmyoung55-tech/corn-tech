// 일일 문제 의뢰 게시판: node tools/test/mboard.js [save,make,day,pay,fail,resume,hint,share,keys,ui,street,phone,shots] — 캡처 /tmp/db-test/mboard/
const { chromium, devices } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), F = ROOT + '/_fuzz.html'; fs.writeFileSync(F, fs.readFileSync(ROOT + '/index.html', 'utf8'));
const OUT = '/tmp/db-test/mboard/'; fs.mkdirSync(OUT, { recursive: true });
const PARTS = (process.argv[2] || 'save,make,day,pay,fail,resume,hint,share,keys,ui,street,phone,shots').split(',');
const LIB = () => { window.B = {
  fresh(gold = 0) { SAVE.mbd = normMbd({}); MBD.q = null; G = null; TALK = null; useSlot(0); SAVE.slots.forEach(s => { s.gold = gold; }); goTown(); TALK = null; openTown(QUEST_TAB); QST.sub = 2; TOWN.lockT = 0; hasFocus = true; },
  put(good) { const q = MBD.q, p = q.p, [n, d] = p.ans; q.lock = 0; q.in = p.form === 'dec' ? { w: '', n: '', d: '', t: good ? String(new MNum(n, d, 'd')) : String(90001 + q.tries) } : { t: '', w: good && d === 1 ? String(n) : good ? '' : String(9001 + q.tries), n: good && d > 1 ? String(n) : '', d: good && d > 1 ? String(d) : '' }; mqKey('ok'); },
  next() { MBD.q.lock = 0; mqKey('ok'); },
  all(st, L) { mbOpen(st); L.forEach(g => { if (g) B.put(true); else { B.put(false); B.put(false); } B.next(); }); },
}; };
(async () => {
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 960, height: 540 } }), errs = [];
  pg.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); const fail = m => { errs.push(m); console.log('FAIL', m); };
  const boot = async () => { await pg.reload(); await pg.waitForTimeout(700); await pg.evaluate(LIB); };
  await pg.goto('file://' + F); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await boot();
  const part = async (n, f, a) => { if (!PARTS.includes(n)) return; try { for (const m of await pg.evaluate(f, a) || []) fail(n + ': ' + m); } catch (e) { fail(n + ': ' + e.message.split('\n')[0]); } };
  await part('save', async () => { const o = [], j = JSON.stringify;
    const n = normMbd({ day: '2026-12-23', sd: 77, b: { 1: { r: [1, 2, 9, 'x', 1, 1, 1, 1], tries: 5, hint: 'y' }, 2: 'bad', 9: {} } });
    if (j(n) !== j({ day: '2026-12-23', sd: 77, b: { 1: { r: [1, 2, 1, 1, 1], tries: 0, hint: 0 }, 2: { r: [], tries: 0, hint: 0 }, 3: { r: [], tries: 0, hint: 0 } } })) o.push(j(n));
    for (const bad of [null, 3, 'x', [], { b: null, day: 4, sd: -1 }]) if (normMbd(bad).day !== '' || normMbd(bad).b[3].r.length) o.push('bad ' + j(bad));
    if (!normSave({ slots: [] }).mbd.b[1]) o.push('old save'); if (!OP_SHARED.includes('mbd')) o.push('op');
    B.fresh(); B.all(1, [1]); const k = await bkDecode(await bkEncode(SAVE)); if (normSave(k).mbd.b[1].r.length !== 1) o.push('backup'); return o; });
  await part('make', () => { const o = []; for (let s = 0; s < 60; s++) for (const st of [1, 2, 3]) { SAVE.mbd = normMbd({ sd: s * 7919 + 1 }); const L = [0, 1, 2, 3, 4].map(i => mbProblem(st, i)); if (L.some(p => p.stage !== st)) o.push('stage'); if (new Set(L.map(p => p.id)).size !== 5) o.push(`same kind ${st} ${L.map(p => p.id)}`); if (JSON.stringify(mbProblem(st, 3)) !== JSON.stringify(L[3])) o.push('not stable'); } return o.slice(0, 4); });
  await part('day', () => { const o = []; B.fresh(); B.all(1, [1, 1]); const sd = SAVE.mbd.sd; mbEnsure(); if (SAVE.mbd.sd !== sd || SAVE.mbd.b[1].r.length !== 2) o.push('reset same day');
    mbOpen(1); SAVE.mbd.day = '2020-01-01'; const g = slot().gold; B.put(true); if (slot().gold !== g + 5000) o.push('midnight pay'); B.next(); if (MBD.q) o.push('midnight next should go back to list'); if (SAVE.mbd.day !== todayKey() || SAVE.mbd.b[1].r.length || SAVE.mbd.sd === sd) o.push('no new day'); return o; });
  await part('pay', () => { const o = []; for (const [st, one, all] of [[1, 5000, 20000], [2, 10000, 40000], [3, 20000, 80000]]) { B.fresh(); mbOpen(st); for (let i = 1; i <= 5; i++) { B.put(true); const w = one * i + (i === 5 ? all : 0); if (slot().gold !== w) o.push(`${st}-${i} ${slot().gold} != ${w}`); mqKey('ok'); B.next(); } if (MBD.q) o.push('still open'); if (mbOpen(st)) o.push('opens again'); if (slot().gold !== one * 5 + all) o.push('paid twice'); } return o; });
  await part('fail', () => { const o = []; B.fresh(); mbOpen(1); B.put(false); if (MBD.q.ph !== 'ask' || SAVE.mbd.b[1].tries !== 1) o.push('first'); const l = JSON.stringify(MBD.q.in); MBD.q.lock = 0; mqKey('ok'); if (MBD.q.ph !== 'ask') o.push('same answer counted ' + l); B.put(false); if (MBD.q.ph !== 'sol') o.push('second'); B.next(); if (!MBD.q || SAVE.mbd.b[1].tries !== 0) o.push('next'); for (let i = 0; i < 4; i++) { B.put(true); B.next(); } if (slot().gold !== 20000) o.push('gold ' + slot().gold); if (SAVE.mbd.b[1].r.join() !== '2,1,1,1,1') o.push('r ' + SAVE.mbd.b[1].r); return o; });
  if (PARTS.includes('resume')) {
    const q0 = await pg.evaluate(() => { B.fresh(9999); mbOpen(2); B.put(true); B.next(); B.put(false); MBD.q.lock = 0; mqKey('hint'); return [MBD.q.p.q.join(), slot().gold]; }); await boot();
    const v = await pg.evaluate(() => { useSlot(0); goTown(); TALK = null; mbOpen(2); return [MBD.q.p.q.join(), slot().gold, MBD.q.tries, MBD.q.hint, SAVE.mbd.b[2].r.join()]; }); if (v[0] !== q0[0] || v[1] !== q0[1] || v[1] !== 18999 || v[2] !== 1 || !v[3] || v[4] !== '1') fail('resume ' + JSON.stringify([q0, v]));
  }
  await part('hint', () => { const o = []; for (const [st, c] of [[1, 500], [2, 1000], [3, 2000]]) { B.fresh(c); mbOpen(st); MBD.q.lock = 0; mqKey('hint'); mqKey('hint'); if (slot().gold !== 0 || !MBD.q.hint) o.push(`${st} ${slot().gold}`); B.fresh(c - 1); mbOpen(st); MBD.q.lock = 0; mqKey('hint'); if (slot().gold !== c - 1 || MBD.q.hint) o.push('poor ' + st); } return o; });
  await part('share', () => { const o = []; B.fresh(); B.all(1, [1, 1, 1, 1, 1]); useSlot(1); goTown(); TALK = null; if (mbOpen(1)) o.push('other hero again'); if (slot().gold) o.push('gold leaked'); mbOpen(2); B.put(true); if (slot().gold !== 10000 || SAVE.slots[0].gold !== 45000) o.push('gold owner'); useSlot(0); goTown(); if (MBD.q) o.push('window stayed'); return o; });
  if (PARTS.includes('keys')) {
    await pg.evaluate(() => { B.fresh(); QST.mi = 0; }); const K = async (...L) => { for (const k of L) { await pg.keyboard.press(k); await pg.waitForTimeout(90); } };
    await pg.evaluate(() => { QST.sub = 0; }); await K('KeyD', 'ArrowDown', 'Enter'); await pg.waitForTimeout(600); let v = await pg.evaluate(() => [QST.sub, MBD.q && MBD.q.stage].join()); if (v !== '2,2') fail('keys open ' + v);
    await K('Digit1', 'Digit2'); v = await pg.evaluate(() => Object.values(MBD.q.in).join('')); if (v !== '12') fail('keys type ' + v); await K('KeyX'); v = await pg.evaluate(() => [!!MBD.q, TOWN.open, SAVE.mbd.b[2].tries, SAVE.mbd.b[2].r.length].join()); if (v !== 'false,true,0,0') fail('keys quit ' + v);
  }
  await part('ui', () => { const o = []; B.fresh(); for (const st of [1, 2, 3]) { const r = mbCard(st - 1); QST.mi = (st + 1) % 3; townClick(r.x + 20, r.y + 40); if (QST.mi !== st - 1 || MBD.q) o.push('select ' + st); townClick(r.x + 20, r.y + 40); if (!MBD.q || MBD.q.stage !== st) o.push('open ' + st); MBD.q = null; TOWN.lockT = 0; } return o; });
  await part('street', () => { const o = []; OPT.walk = true; B.fresh(); closeTown(); TOWN.lockT = 0; VT.at = 'street'; const t = VIL.street.things.find(q => q.act === 'mboard'), q = VIL.street.things.find(q => q.n === '의뢰판'); if (!t) return ['no board']; for (const u of VIL.street.things) if (u !== t && !u.folk && Math.abs(u.x - t.x) < 96) o.push('too close ' + u.n); for (const b of VBLD) { if (b.id === 'gate') continue; const r = vBldRect(b); if (t.x + 46 > r.x && t.x - 46 < r.x + r.w) o.push('on ' + b.n); } for (const x of VLAMP) if (Math.abs(x - t.x) < 56) o.push('on lamp ' + x);
    VT.x = t.x; VT.y = t.y + 10; if (vFindNear() !== t) o.push('near'); vUse(t); if (!TOWN.open || TOWN.tab !== QUEST_TAB || QST.sub !== 2) o.push('use'); closeTown(); vUse(q); if (QST.sub !== 0) o.push('quest board shows ' + QST.sub); closeTown(); return o; });
  if (PARTS.includes('phone')) {
    const c2 = await b.newContext({ ...devices['iPhone 13 landscape'] }), p2 = await c2.newPage(); p2.on('pageerror', e => errs.push('phone ' + e.message)); await p2.goto('file://' + F); await p2.evaluate(() => localStorage.setItem('db_test_seed', '1')); await p2.reload(); await p2.waitForTimeout(700); await p2.evaluate(LIB); await p2.evaluate(() => { B.fresh(); QST.mi = 0; });
    const tap = async f => { const p = await p2.evaluate(f), r = await p2.evaluate(() => { const c = cv.getBoundingClientRect(); const k = c.width / VW; return [c.left + (VW - 960) / 2 * k, c.top, 960 * k, c.height]; }); await p2.touchscreen.tap(r[0] + p[0] / 960 * r[2], r[1] + p[1] / 540 * r[3]); await p2.waitForTimeout(650); };
    await tap(() => { const r = mbCard(0); return [r.x + 60, r.y + 60]; }); await tap(() => { const r = mqBtns().find(b => b.k === '7'); return [r.x + 30, r.y + 20]; }); const v = await p2.evaluate(() => [Object.values(MBD.q.in).join(''), document.querySelector('#touch').classList.contains('show')].join()); if (v !== '7,false') fail('phone ' + v); await p2.screenshot({ path: OUT + 'phone.png' });
  }
  if (PARTS.includes('shots')) { const S = async (n, f) => { await pg.evaluate(f); await pg.waitForTimeout(700); await pg.screenshot({ path: OUT + n + '.png' }); };
    await S('1_list', () => { B.fresh(1234567); B.all(1, [1, 1, 1, 1, 1]); B.all(2, [1, 0]); MBD.q = null; QST.mi = 1; }); await S('2_ask1', () => { B.fresh(3000); mbOpen(1); B.put(false); });
    await S('3_ask3', () => { B.fresh(9000); mbOpen(3); MBD.q.lock = 0; mqKey('hint'); }); await S('4_good', () => { B.fresh(); mbOpen(1); B.put(true); }); await S('5_all', () => { B.fresh(); B.all(3, [1, 1, 1, 1]); B.put(true); }); await S('6_sol', () => { B.fresh(); mbOpen(2); B.put(false); B.put(false); });
    await S('7_street', () => { OPT.walk = true; B.fresh(); MBD.q = null; closeTown(); const t = VIL.street.things.find(q => q.act === 'mboard'); vPlace('street', t.x + 40, V_TOP + 26, -1); }); }
  await b.close(); fs.rmSync(F, { force: true }); console.log('ERRORS ' + JSON.stringify(errs.slice(0, 12)));
})();
