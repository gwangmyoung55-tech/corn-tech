// 걷는 마을: 주민 글 · 저장 · 걷기 · 문 · 누르기 · 말 걸기 · 창 · 빠른 메뉴 · 설정 · 휴대폰 · 새 캐릭터 · 마구 누르기 · 캡처
// node tools/test/village.js [부분들] — 캡처 /tmp/db-test/village/
const { chromium } = require('playwright'); const fs = require('fs');
fs.writeFileSync('/home/user/dungeon-breaker/_fuzz.html', fs.readFileSync('/home/user/dungeon-breaker/index.html', 'utf8'));
const OUT = '/tmp/db-test/village/'; fs.mkdirSync(OUT, { recursive: true });
const PARTS = (process.argv[2] || 'data,save,walk,door,click,talk,win,busy,quick,opt,mash,back,touch,newbie,fuzz,shots').split(',');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; const hook = p => p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); hook(pg);
  const fail = m => { errs.push(m); console.log('FAIL', m); };
  const URL = 'file:///home/user/dungeon-breaker/_fuzz.html';
  const boot = async (p, seed) => { await p.goto(URL); await p.evaluate(s => { localStorage.clear(); if (s) localStorage.setItem('db_test_seed', '1'); }, seed); await p.reload(); await p.waitForTimeout(700); };
  await boot(pg, true);
  const W = ms => pg.waitForTimeout(ms), ev = (f, a) => pg.evaluate(f, a), k = pg.keyboard;
  await pg.click('#game', { position: { x: 5, y: 5 } }); await W(150);
  const part = async (n, f) => { if (!PARTS.includes(n)) return; const n0 = errs.length; try { await f(); } catch (e) { fail(n + ': ' + e.message.split('\n')[0]); } if (errs.length === n0) console.log('ok', n); };
  const check = async (n, f, a) => { for (const m of await ev(f, a)) fail(n + ': ' + m); };
  await ev(() => {
    window.V = {
      go: (at = 'street', x = 1680, y = 384, heard = true) => { OPT.walk = true; TALK = null; useSlot(0); G = null; goTown(); TOWN.lockT = 0; VT.fade = null; VT.bub = null; vPlace(at, x, y); slot().vil = {}; if (heard) for (const i of FOLK_IDS) slot().vil[i] = 10; },
      clear: n => { for (const D of DUNGEONS) for (const f of DIFFS) slot().dg[D.id][f.id].c = 0; FOLK_STAGE_DG.slice(0, n).forEach(d => slot().dg[d].n.c = 1); },
      tick: (sec, ks = []) => { for (const q of ks) keys.add(q); for (let i = 0; i < sec * 60; i++) { if (TALK) break; townInput(1 / 60); pressed.clear(); } for (const q of ks) keys.delete(q); },
      press: q => { pressed.add(q); townInput(1 / 60); pressed.clear(); },
      thing: (at, p) => VIL[at].things.find(p),
    };
  });
  await part('data', () => check('data', () => {
    const o = []; if (FOLK_IDS.length !== 6) o.push('주민 수'); V.go();
    for (const id of FOLK_IDS) { if (FOLK[id].say.length !== 11) o.push(id + ' 말 수'); for (let n = 0; n <= 6; n++) { V.clear(n); if (folkStage(slot()) !== n) o.push('때 ' + n); const L = folkLines(slot(), id); if (!L.length || L.some(q => /[{}]/.test(q.text) || !q.text)) o.push(id + ' 글 ' + n); ctx.font = `16px ${FONT}`; for (const q of L) if (wrapLines(q.text, TB.w - 200).length > 3) o.push(id + ' 긴 글'); } }
    V.clear(0); slot().vil = {}; if (!folkNew(slot(), 'kong')) o.push('처음엔 새 말'); folkHeard(slot(), 'kong'); if (folkNew(slot(), 'kong')) o.push('들으면 사라짐'); V.clear(1); if (!folkNew(slot(), 'kong')) o.push('깨면 다시 새 말'); V.clear(0);
    for (const at of ROOM_IDS) for (const q of VIL[at].things) if (q.folk && Math.hypot(q.x - 84, q.y - 392) > 400) o.push(at + ' 주민이 멀어요');
    return o;
  }));
  await part('save', () => check('save', () => {
    const o = [], c = v => JSON.stringify(cleanVil(v)); V.go();
    if (c(undefined) !== '{}' || c('x') !== '{}' || c({ duchil: 'a', bau: -1, zz: 3, kong: 99 }) !== '{}') o.push('이상한 값');
    if (c({ duchil: 3 }) !== '{"duchil":3}') o.push('바른 값');
    slot().vil = { bau: 2 }; const q = normSave(JSON.parse(JSON.stringify(SAVE))); if (q.slots[0].vil.bau !== 2) o.push('다시 불러오기');
    const old = JSON.parse(JSON.stringify(SAVE)); delete old.slots[0].vil; if (JSON.stringify(normSave(old).slots[0].vil) !== '{}') o.push('예전 저장'); return o;
  }));
  await part('walk', () => check('walk', () => {
    const o = []; V.go('street', 1000); V.tick(1, ['right']); const a = VT.x - 1000; V.go('street', 1000); runReq = 1; V.tick(1, ['right']); const r = VT.x - 1000;
    if (Math.abs(a - 220) > 8) o.push('걷기 ' + a); if (Math.abs(r / a - 1.75) > .05) o.push('달리기 ' + r);
    V.tick(20, ['right']); if (VT.x !== 2600 - 60) o.push('오른쪽 끝 ' + VT.x); V.tick(30, ['left']); if (VT.x !== 60 || VT.at !== 'street') o.push('왼쪽 끝 ' + VT.x);
    V.tick(3, ['up']); if (VT.y !== V_TOP) o.push('위'); V.tick(3, ['down']); if (VT.y !== V_BOT) o.push('아래'); return o;
  }));
  await part('door', () => check('door', () => {
    const o = [];
    for (const id of ROOM_IDS) { const d = V.thing('street', q => q.to === id); V.go('street', d.x, d.y + 12); V.tick(.05); if (VT.near !== d) { o.push(id + ' 문이 안 잡힘'); continue; } V.press('atk'); V.press('atk'); V.press('atk'); V.tick(.6); if (VT.at !== id || VT.fade) o.push(id + ' 못 들어감'); V.tick(.45, ['left']); V.tick(.6); if (VT.at !== 'street' || Math.abs(VT.x - d.x) > 2 || VT.fade) o.push(id + ' 못 나옴 ' + VT.at + VT.x); }
    return o;
  }));
  await part('click', () => check('click', () => {
    const o = []; V.go('street', 2000); const bau = V.thing('street', q => q.folk === 'bau'); villageClick(bau.x - vCam(), bau.y - 40); if (!VT.goal || VT.goal.o !== bau) o.push('주민 누르기'); V.tick(3); if (!TOWN.open || TOWN.tab !== DG_TAB) o.push('걸어가서 던전 창');
    V.go('street', 1000); villageClick(700, 420); const gx = VT.goal && VT.goal.x; V.tick(3); if (Math.abs(VT.x - gx) > 8 || VT.goal) o.push('바닥 누르기 ' + VT.x + ' ' + gx);
    V.go('street', 1000); villageClick(900, 420); V.tick(.2); V.tick(.2, ['left']); if (VT.goal) o.push('키로 취소');
    for (const id of ROOM_IDS) for (const q of VIL[id].things) { V.go(id, 800, 450); villageClick(q.x - vCam(), q.y - 30); V.tick(8); const au = auIsOpen(); if (au && q.act !== 'auction') o.push(id + ' 엉뚱한 경매장'); auClose(); const mir = !!MIR; MIR = null; if (q.act === 'mirror' && !mir) o.push('거울이 안 열려요'); if (!au && !mir && !TOWN.open && !VT.ask && !VT.fade && scene === 'town' && VT.at === id) o.push(id + ' ' + thName(q) + ' 못 감 ' + VT.x + ',' + VT.y); scene = 'town'; }
    return o;
  }));
  await part('talk', () => check('talk', () => {
    const o = []; V.go('forge', 410, 380, false); V.clear(1); V.tick(.05); V.press('atk'); if (!TALK || TALK.lines[0].who !== 'duchil') return ['말이 안 떠요'];
    if (TOWN.open) o.push('말하는 중 창'); const sl = JSON.parse(localStorage.getItem(SAVE_KEY)); if (sl.slots[0].vil.duchil !== 1) o.push('들은 때 저장');
    talkClick(TSKIP.x + 5, TSKIP.y + 5); if (TALK) o.push('건너뛰기 단추'); if (!TOWN.open || TOWN.tab !== 0) o.push('말한 뒤 대장간 창'); TOWN.lockT = 0; V.press('jump'); if (TOWN.open || VT.at !== 'forge' || VT.x !== 410) o.push('닫으면 제자리');
    TOWN.lockT = 0; V.tick(.05); V.press('atk'); if (TALK) o.push('두 번째엔 바로'); if (!TOWN.open || !TOWN.msg.startsWith('두칠')) o.push('인사'); V.clear(0); return o;
  }));
  await part('win', () => check('win', () => {
    const o = [], T = [['forge', 'duchil', 0], ['shop', 'bangul', 2], ['street', 'bau', DG_TAB]];
    for (const [at, id, tab] of T) { V.go(at); vUse(V.thing(at, q => q.folk === id)); if (!TOWN.open || TOWN.tab !== tab) o.push(id); }
    const N = [['street', '의뢰판', QUEST_TAB], ['street', '던전 문', DG_TAB], ['inn', '옷장', GEAR_TAB], ['inn', '책상', REC_TAB], ['chief', '책장', REC_TAB]];
    for (const [at, n, tab] of N) { V.go(at); vUse(V.thing(at, q => q.n === n)); if (!TOWN.open || TOWN.tab !== tab) o.push(n); if (n === '책장' && REC.sub !== 2) o.push('이야기 쪽'); TOWN.lockT = 0; V.press('pause'); if (TOWN.open) o.push(n + ' 닫기'); }
    for (const [i, tab] of [[0, 1], [1, JOB_TAB]]) { V.go('dojo'); vUse(V.thing('dojo', q => q.folk)); if (!VT.ask) { o.push('고르기'); continue; } if (i) V.press('right'); V.press('atk'); if (!TOWN.open || TOWN.tab !== tab) o.push('한설 ' + i); }
    V.go('dojo'); vUse(V.thing('dojo', q => q.folk)); V.press('jump'); if (VT.ask || TOWN.open) o.push('고르기 닫기');
    V.go('inn'); vUse(V.thing('inn', q => q.n === '침대')); if (scene !== 'title') o.push('침대'); V.go(); V.press('menu'); TOWN.lockT = 0; V.press('char'); if (scene !== 'title') o.push('C 키'); V.go(); return o;
  }));
  await part('busy', () => check('busy', () => {   // 망치 · 카드 · 재련 · 탑 창이 떠 있으면 X가 창을 닫지 않음
    const o = []; V.go(); const s = slot(); s.gold = 1e6; s.ess = 999; s.eq.wpn = makeGear(10, 1, 'aren', 'wpn');
    const set = tab => { openTown(tab); TOWN.idx = 0; TOWN.lockT = 0; };
    set(0); fgSel(0); forgeStart(); if (!TOWN.ham) o.push('망치가 안 뜸'); for (const q of ['jump', 'menu', 'pause']) { V.press(q); if (!TOWN.open) o.push('망치 중 닫힘 ' + q); } TOWN.ham = null;
    set(1); TOWN.gres = null; const gi = townItems().findIndex(q => q.gacha); if (gi >= 0) { TOWN.idx = gi; townBuy(); if (!TOWN.gres) o.push('카드가 안 뜸'); V.press('menu'); if (!TOWN.open) o.push('카드 중 닫힘'); TOWN.gres = null; }
    set(GEAR_TAB); TOWN.gc = 0; rfOpen(); if (TOWN.rf) { V.press('jump'); if (!TOWN.open) o.push('재련 중 닫힘'); } else o.push('재련이 안 뜸'); TOWN.rf = null; s.eq = {}; return o;
  }));
  await part('quick', () => check('quick', () => {
    const o = []; for (const at of Object.keys(VIL)) { V.go(at, 300); V.press('menu'); if (!TOWN.open) o.push(at + ' M'); TOWN.lockT = 0; V.press('menu'); if (TOWN.open || VT.at !== at) o.push(at + ' M 닫기'); TOWN.lockT = 0; villageClick(VMB.x + 5, VMB.y + 5); if (!TOWN.open) o.push(at + ' 단추'); TOWN.lockT = 0; townClick(VMB.x + 5, VMB.y + 5); if (TOWN.open) o.push(at + ' 닫기 단추'); }
    V.go(); V.press('menu'); TOWN.lockT = 0; for (let i = 0; i < NT; i++) V.press('right'); if (!TOWN.open) o.push('탭 넘기기'); return o;
  }));
  await part('opt', () => check('opt', () => {
    const o = []; const i = OPT_ROWS.findIndex(q => q.k === 'walk'); OPT.walk = true; optChange(i, 1); if (OPT.walk) o.push('바꾸기'); goTown(); if (!TOWN.open) o.push('바로 메뉴'); if (JSON.parse(localStorage.getItem('db_opt')).walk !== false) o.push('저장'); optChange(i, 1); goTown(); if (TOWN.open) o.push('걷기'); if (optRowY(OPT_ROWS.length) + 22 > 540) o.push('설정 창 크기'); return o;
  }));
  await part('mash', async () => {   // 진짜 키로: 말을 끝낸 Enter를 이어 눌러도 창에서 사지 않음
    await ev(() => { V.go('shop', 300, 380, false); TOWN.tab = 2; TOWN.idx = 0; slot().gold = 100000; slot().pot.hp = 0; window.g0 = slot().gold; }); await W(80);
    for (let i = 0; i < 5; i++) { await k.press('Enter'); await W(60); if (await ev(() => TOWN.open)) { await k.press('Enter'); await W(60); await k.press('Enter'); break; } }
    if (await ev(() => slot().gold !== window.g0)) fail('mash: 물건을 샀어요'); if (!await ev(() => TOWN.open)) fail('mash: 창이 안 열림');
  });
  await part('back', () => check('back', () => {
    const o = []; V.go(); for (const w of ['clear', 'over']) { TOWN.dg = 0; TOWN.diff = 0; newGame(); TALK = null; G.mode = w; goTown(); if (VT.at !== 'street' || Math.abs(VT.x - 2360) > 1 || !VT.bub || VT.bub.id !== 'bau' || TOWN.open) o.push(w); if (/셋|undefined/.test(VT.bub.text)) o.push('바우 말'); }
    enterSlot(0); if (Math.abs(VT.x - 1747) > 1) o.push('여관 앞 ' + VT.x); return o;
  }));
  await part('fuzz', async () => {
    await ev(() => { V.go('street', 1300, 384, false); SAVE.slots[0].gold = 5000; });
    const ks = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyZ', 'KeyX', 'KeyM', 'Enter', 'Escape', 'Space', 'KeyA', 'KeyO']; let seed = 7; const rnd = n => (seed = (seed * 48271) % 2147483647) % n;
    for (let i = 0; i < 260; i++) { const q = ks[rnd(ks.length)]; await k.down(q); await W(rnd(4) ? 20 : 260); await k.up(q); if (rnd(6) === 0) await pg.mouse.click(rnd(960), rnd(520)); if (i % 20 === 0) { const s = await ev(() => { const s = [scene, VT.at, VT.x, VT.y]; if (scene !== 'town' ) { TALK = null; paused = false; ENDING = null; useSlot(0); goTown(); } return s; }); if (![s[2], s[3]].every(Number.isFinite)) fail('fuzz NaN'); } }
    await ev(() => { OPT_OPEN = false; bkClose(); TALK = null; V.go('street', 1000); }); await k.down('ArrowRight'); await W(400); await k.up('ArrowRight'); if (await ev(() => VT.x) < 1040) fail('fuzz: 멈춤');
  });
  await part('shots', async () => {
    const shot = n => pg.screenshot({ path: OUT + n + '.png' });
    await ev(() => { V.go('street', 600, 384, false); slot().gold = 12340; }); await W(250); await shot('st1');
    await ev(() => V.go('street', 1340, 390, false)); await W(200); await shot('st2'); await ev(() => V.go('street', 1700, 390)); await W(200); await shot('st3'); await ev(() => { V.go('street', 2300, 390); vSay('bau', '돌아왔군! 하나 나가고, 하나 돌아왔다.'); }); await W(200); await shot('st4');
    for (const r of ['forge', 'shop', 'dojo', 'chief', 'inn']) { await ev(r => { V.go(r, 270, 412); if (r === 'inn') V.clear(6), slot().dg.spire.n.c = 1; }, r); await W(200); await shot(r); }
    await ev(() => { V.clear(0); V.go('dojo'); vUse(V.thing('dojo', q => q.folk)); }); await W(150); await shot('ask');
    for (const id of ['duchil', 'bangul', 'hanseol', 'euncho', 'bau', 'kong']) { await ev(id => { V.go('street', 1300, 390, false); talkStart(folkLines(slot(), id), null); TALK.c = 99; }, id); await W(120); await shot('talk_' + id); }
    await ev(() => { TALK = null; V.go(); openTown(0); }); await W(150); await shot('menu'); await ev(() => openTown(GEAR_TAB)); await W(150); await shot('gear'); await ev(() => openTown(REC_TAB)); await W(150); await shot('rec'); await ev(() => openTown(QUEST_TAB)); await W(150); await shot('quest'); await ev(() => { openOpt(); }); await W(150); await shot('opt'); await ev(() => closeOpt());
  });
  // 휴대폰: 터치만으로 새 캐릭터 → 대장간 → 닫기 → 던전
  const phone = async f => { const c = await b.newContext({ viewport: { width: 844, height: 475 }, hasTouch: true, isMobile: true }); const p = await c.newPage(); hook(p); await boot(p, false); const E = (g, a) => p.evaluate(g, a), w = ms => p.waitForTimeout(ms);
    const tapL = async (x, y) => { const r = await p.locator('#game').boundingBox(); await p.touchscreen.tap(r.x + x / 960 * r.width, r.y + y / 540 * r.height); await w(120); }; await f(p, E, w, tapL); await c.close(); };
  await part('newbie', () => phone(async (p, E, w, tapL) => {
    await tapL(480, 20); await E(() => { SAVE.slots = []; makeSlot('하늘', 'serin'); enterSlot(SAVE.cur); }); await w(200);
    const a = await E(() => [TOWN.open, TALK && TALK.lines[0].text, VT.x]); if (a[0] || !a[1] || !a[1].includes('하늘')) fail('newbie: 콩이 ' + a); await p.screenshot({ path: OUT + 'ph_kong.png' });
    await tapL(860, 347); if (await E(() => !!TALK)) fail('newbie: 건너뛰기'); await w(600); await p.screenshot({ path: OUT + 'ph_street.png' }); if (!await E(() => VT.hint > 0 && touchUI())) fail('newbie: 안내 · 스틱');
    await E(() => { enterSlot(0); }); if (await E(() => !!TALK || VT.x !== 1747)) fail('newbie: 두 번째엔 여관');
  }));
  await part('touch', () => phone(async (p, E, w, tapL) => {
    await tapL(480, 20); await E(() => { SAVE.slots = []; makeSlot('하늘', 'aren'); enterSlot(0); TALK = null; TOWN.lockT = 0; for (const i of FOLK_IDS) slot().vil[i] = 10; vPlace('street', 640, 350); }); await w(150);
    const big = p.locator('#touch .big'), vm = p.locator('#touch .vm'); if (await big.textContent() !== '들어가기') fail('touch: 글자 ' + await big.textContent()); await big.tap(); await w(700); if (await E(() => VT.at) !== 'forge') fail('touch: 대장간');
    await tapL(440, 330); await w(1200); if (!await E(() => TOWN.open && TOWN.tab === 0)) fail('touch: 두칠 톡'); if (await E(() => touchUI())) fail('touch: 창에서 스틱 숨김'); await p.screenshot({ path: OUT + 'ph_menu.png' });
    await tapL(70, 512); await w(250); if (await E(() => TOWN.open)) fail('touch: 닫기'); const x0 = await E(() => VT.x); await w(300); if (await E(() => VT.x) !== x0) fail('touch: 저절로 걸음');
    await vm.tap(); await w(300); if (!await E(() => TOWN.open)) fail('touch: 메뉴'); await tapL(70, 512); await w(250);
    await E(() => vPlace('street', 2410, 340)); await w(100); await big.tap(); await w(300); await tapL(700, 160); await tapL(700, 160); await w(500); if (await E(() => scene) !== 'game') fail('touch: 던전 ' + await E(() => [scene, TOWN.open, TOWN.tab, TOWN.idx]));
  }));
  await b.close();
  console.log('ERRORS', JSON.stringify(errs));
})();
