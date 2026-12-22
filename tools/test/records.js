// ⑪ 업적 · 도감 · 이야기: 저장 · 세기 · 업적 · 알림 · 기록 탭 · 칭호 · 도감 · 대화창 · 엔딩 · 다시 보기 · 글 넘침 · 캡처
// node tools/test/records.js [save,count,ach,toast,tab,title,fitach,book,fitbook,talk,enter,boss,ending,replay,fittalk,shots] — 캡처 /tmp/db-test/records/
const { chromium } = require('playwright'); const fs = require('fs');
fs.writeFileSync('/home/user/dungeon-breaker/_fuzz.html', fs.readFileSync('/home/user/dungeon-breaker/index.html', 'utf8'));
const OUT = '/tmp/db-test/records/'; fs.mkdirSync(OUT, { recursive: true });
const ALL = 'save,count,ach,toast,tab,title,fitach,book,fitbook,talk,enter,boss,ending,replay,fittalk,shots';
const PARTS = (process.argv[2] || ALL).split(',');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  const fail = m => { errs.push(m); console.log('FAIL', m); };
  await pg.goto('file:///home/user/dungeon-breaker/_fuzz.html'); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload(); await pg.waitForTimeout(800);
  const W = ms => pg.waitForTimeout(ms), ev = (f, a) => pg.evaluate(f, a);
  await pg.click('#game', { position: { x: 5, y: 5 } }); await W(200);
  const part = async (n, f) => { if (!PARTS.includes(n)) return; try { await f(); } catch (e) { fail(n + ': ' + e.message.split('\n')[0]); } };
  const check = async (n, f, a) => { const o = await ev(f, a); for (const m of o) fail(n + ': ' + m); };
  // 기록을 모두 비운 저장 (칸은 씨앗 그대로)
  const fresh = () => ev(() => { Object.assign(SAVE, normRec({})); for (const s of SAVE.slots) { s.lv = 1; s.gold = 0; s.ess = 0; s.title = ''; s.name = CHARS[s.cls].name; } TOWN.lockT = 0; if (window.TALK) TALK = null; ACH_Q.length = 0; useSlot(0); SAVE.cur = 0; writeSave(); });

  await part('save', async () => {
    await check('save', async () => {
      const o = [];
      const n = normSave({ slots: [{ cls: 'aren', name: 'A', title: 'zzz', sto: ['forest_in', 'nope', 'forest_in', 3] }], book: { gob: 3, nope: 5, sling: -2, boar: 'x' }, bstar: { gob: 9, boar: -1 }, ach: { dg_forest: 1, zzz: 1 }, stats: { elites: 'x', combo: 41, draws: -5 } });
      if (n.book.gob !== 3 || 'nope' in n.book || (n.book.sling || 0) !== 0 || (n.book.boar || 0) !== 0) o.push('book ' + JSON.stringify(n.book));
      if (n.bstar.gob !== 3 || (n.bstar.boar || 0) !== 0) o.push('bstar ' + JSON.stringify(n.bstar));
      if (Object.keys(n.ach).join() !== 'dg_forest') o.push('ach ' + JSON.stringify(n.ach));
      if (!(n.stats.elites === 0 && n.stats.combo === 41 && n.stats.draws === 0 && ACH_STATS.every(k => n.stats[k] === +n.stats[k]))) o.push('stats ' + JSON.stringify(n.stats));
      if (n.slots[0].title !== '') o.push('title ' + n.slots[0].title);
      if (n.slots[0].sto.join() !== 'forest_in') o.push('sto ' + JSON.stringify(n.slots[0].sto));
      const okTitle = normSave({ slots: [{ cls: 'aren', name: 'A', title: 'cb_60' }, { cls: 'serin', name: 'B', title: 'lv10' }] });
      if (okTitle.slots[0].title !== 'cb_60' || okTitle.slots[1].title !== '') o.push('title keep ' + okTitle.slots.map(s => s.title));
      const old = normSave({ slots: [{ cls: 'mujin', name: 'C' }] });
      if (!(old.book && old.bstar && old.ach && old.stats && Array.isArray(old.slots[0].sto) && old.slots[0].title === '')) o.push('old save defaults');
      // 백업 코드 왕복
      SAVE.book.gob = 7; SAVE.ach.lv10 = 1; SAVE.stats.combo = 33; SAVE.slots[0].title = 'cb_60';
      const back = normSave(await bkDecode(await bkEncode(SAVE)));
      if (!(back && back.book.gob === 7 && back.ach.lv10 === 1 && back.stats.combo === 33 && back.slots[0].title === 'cb_60')) o.push('backup roundtrip ' + JSON.stringify(back && { b: back.book, a: back.ach }));
      if (!SAVE.slots.every(s => s.sto.length === STORY_KEYS.length && STORY_KEYS.length === 25)) o.push('seed sto ' + SAVE.slots.map(s => s.sto.length));
      return o;
    });
  });

  await part('count', async () => {
    await fresh();
    await check('count', () => {
      const o = []; TOWN.dg = 0; TOWN.diff = 0; newGame(); if (window.TALK) TALK = null;
      const b0 = SAVE.book.gob || 0, e = makeEnemy('gob', 300, 300); G.enemies.push(e); kill(e, 1);
      if ((SAVE.book.gob || 0) !== b0 + 1) o.push('gob not counted ' + SAVE.book.gob);
      const d = makeEnemy('dummy', 300, 300); G.enemies.push(d); kill(d, 1);
      if (SAVE.book.dummy !== undefined) o.push('dummy counted');
      const x = makeEnemy('examiner', 300, 300); G.enemies.push(x); kill(x, 1);
      if (SAVE.book.examiner !== undefined) o.push('examiner counted');
      const el0 = SAVE.stats.elites, e2 = makeEnemy('gob', 300, 300); makeElite(e2, ['swift']); G.enemies.push(e2); kill(e2, 1);
      if (SAVE.stats.elites !== el0 + 1) o.push('elite not counted ' + SAVE.stats.elites);
      const s0 = SAVE.book.gob, e3 = makeEnemy('gob', 300, 300); makeElite(e3, ['split']); G.enemies.push(e3); kill(e3, 1);
      const kids = G.enemies.filter(q => q.small && !q.dead); for (const k of kids) kill(k, 1);
      if (SAVE.book.gob !== s0 + 1 + kids.length || kids.length !== 2) o.push('split minions ' + SAVE.book.gob + ' ' + kids.length);
      // 클리어: 최고 콤보 · 안 맞고 · SSS
      recFinish({ mc: 41, h: 0, rank: 'SSS' }); recFinish({ mc: 12, h: 3, rank: 'B' });
      if (!(SAVE.stats.combo === 41 && SAVE.stats.nohit === 1 && SAVE.stats.sss === 1)) o.push('finish stats ' + JSON.stringify(SAVE.stats));
      const g0 = SAVE.stats.great; recStat('great'); recStat('draws', 10);
      if (SAVE.stats.great !== g0 + 1 || SAVE.stats.draws < 10) o.push('recStat ' + JSON.stringify(SAVE.stats));
      // 각성기 · 뽑기 · 강화 대성공이 실제로 셈
      const a0 = SAVE.stats.awk; G.p.awk = 100; G.p.state = 'idle'; G.p.z = 0; G.awk = null; tryAwk();
      if (SAVE.stats.awk !== a0 + 1) o.push('awk not counted ' + SAVE.stats.awk);
      G = null; scene = 'town';
      const sl = slot(); sl.gold = 1e8; const d0 = SAVE.stats.draws; drawSkills(10);
      if (SAVE.stats.draws !== d0 + 10) o.push('draws not counted ' + (SAVE.stats.draws - d0));
      const it = makeGear(10, 1, 'aren', 'wpn'); it.en = 3; const q0 = SAVE.stats.great; const r = enTry(it, { r: [0, 0] });
      if (r.res !== 'great' || SAVE.stats.great !== q0 + 1) o.push('great not counted ' + r.res);
      const q1 = SAVE.stats.great; enTry(it, { r: [0, .99] }); if (SAVE.stats.great !== q1) o.push('ok counted as great');
      return o;
    });
  });

  await part('ach', async () => {
    await fresh();
    await check('ach', () => {
      const o = []; G = null; scene = 'town';
      const sl = slot(); sl.lv = 10; const g0 = sl.gold;
      const got = achCheck();
      if (!got.includes('lv10')) o.push('lv10 not unlocked ' + got);
      if (sl.gold !== g0 + 1000) o.push('lv10 gold ' + (sl.gold - g0));
      const g1 = sl.gold; if (achCheck().length) o.push('second check unlocked again'); if (sl.gold !== g1) o.push('gold twice');
      writeSave(); loadSave(); useSlot(SAVE.cur);
      const g2 = slot().gold; if (achCheck().length || slot().gold !== g2) o.push('after reload unlocked again');
      // 도감 13종
      for (const t of BOOK_IDS.slice(0, 13)) SAVE.book[t] = Math.max(1, SAVE.book[t] || 0);
      const g3 = slot().gold; const b = achCheck();
      if (!b.includes('book13') || slot().gold - g3 < 3000) o.push('book13 ' + b + ' ' + (slot().gold - g3));
      // 정수 보상
      const e0 = slot().ess; SAVE.stats.combo = 60; const c = achCheck();
      if (!(c.includes('cb_25') && c.includes('cb_60')) || slot().ess - e0 !== 20) o.push('combo ach ' + c + ' ess ' + (slot().ess - e0));
      // 모두 어려움: 어려움 또는 지옥, 여러 칸 합쳐서
      SAVE.slots[0].dg.forest.h.c = 1; SAVE.slots[0].dg.mine.x.c = 1; SAVE.slots[1].dg.fort.h.c = 1; SAVE.slots[2].dg.ice.h.c = 1;
      if (achCheck().includes('df_hard')) o.push('df_hard too early');
      SAVE.slots[2].dg.lava.h.c = 1; const h = achCheck();
      if (!h.includes('df_hard')) o.push('df_hard not unlocked ' + h);
      if (!SAVE.ach.df_hell1) o.push('df_hell1 not unlocked');
      // 세 갈래 길
      SAVE.slots[1].lv = 10; if (achCheck().includes('three')) o.push('three too early');
      SAVE.slots[2].lv = 12; if (!achCheck().includes('three')) o.push('three not unlocked');
      // 강화: 가방 장비도, 부서진 건 빼고
      const it = makeGear(10, 1, 'aren', 'wpn'); it.en = 15; it.brk = true; slot().bag.push(it);
      if (achCheck().includes('en5')) o.push('broken gear counted');
      const it2 = makeGear(10, 1, 'aren', 'body'); it2.en = 10; slot().bag.push(it2);
      const en = achCheck(); if (!(en.includes('en5') && en.includes('en10')) || en.includes('en15')) o.push('enhance ' + en);
      // 도감 별: 고블린 9 → 10마리째에 ★1 500 G, 한 번만
      TOWN.dg = 0; TOWN.diff = 0; newGame(); if (window.TALK) TALK = null;
      SAVE.book.gob = 9; SAVE.bstar.gob = 0; const g4 = slot().gold;
      const e = makeEnemy('gob', 300, 300); G.enemies.push(e); kill(e, 1);
      if (SAVE.bstar.gob !== 1) o.push('bstar ' + SAVE.bstar.gob);
      if (slot().gold - g4 !== 500) o.push('bstar gold ' + (slot().gold - g4));
      const e2 = makeEnemy('gob', 300, 300); G.enemies.push(e2); kill(e2, 1);
      if (slot().gold - g4 !== 500) o.push('bstar twice ' + (slot().gold - g4));
      SAVE.book.boss = 0; if (bookStars('boss') !== 0) o.push('boss stars 0'); SAVE.book.boss = 1; if (bookStars('boss') !== 1) o.push('boss stars 1');
      SAVE.book.boss = 50; if (bookStars('boss') !== 3) o.push('boss stars 3'); SAVE.book.gob = 199; if (bookStars('gob') !== 2) o.push('gob stars 2');
      G = null; scene = 'town';
      return o;
    });
  });

  await part('toast', async () => {
    await fresh();
    await check('toast', () => {
      const o = []; G = null; scene = 'town'; slot().lv = 10; ACH_Q.length = 0; achCheck();
      if (!ACH_Q.length) return ['no toast'];
      const q = ACH_Q.find(x => x.txt.includes('성장의 시작'));
      if (!q || !q.txt.startsWith('업적 달성!')) o.push('toast txt ' + ACH_Q.map(x => x.txt));
      else if (!q.sub.includes('1,000 G')) o.push('toast sub ' + q.sub);
      drawAchToast(performance.now() / 1000);
      return o;
    });
    await W(300);
    const shown = await ev(() => ACH_Q.length && ACH_Q[0].t0 !== undefined);
    if (!shown) fail('toast: not drawn by the main loop');
  });

  // 한 번 그릴 때 쓴 글: {s, l, r, y, c} (textAlign 반영). f = 그리는 함수 이름
  const logTexts = f => ev(f => {
    const L = [], ft = ctx.fillText;
    ctx.fillText = function (s, x, y, mw) { const w = ctx.measureText(s).width, a = ctx.textAlign; const l = a === 'center' ? x - w / 2 : a === 'right' || a === 'end' ? x - w : x; L.push({ s: String(s), l, r: l + w, y, c: String(ctx.fillStyle) }); return ft.call(ctx, s, x, y, mw); };
    try { window[f](performance.now() / 1000); } finally { ctx.fillText = ft; }
    return L;
  }, f);
  const key = (k, n = 1) => ev(([k, n]) => { for (let i = 0; i < n; i++) { pressed.add(k); townInput(.016); pressed.clear(); } }, [k, n]);

  await part('tab', async () => {
    await fresh();
    await check('tab', () => {
      const o = []; goTown(); setTab(REC_TAB);
      if (TABS[REC_TAB][0] !== '기록' || TABS[REC_TAB][1] !== '#c8a8ff') o.push('tab name ' + TABS[REC_TAB]);
      if (townItems().length !== 0) o.push('items ' + townItems().length);
      drawTownWorld(0); drawTown(0);
      return o;
    });
    await key('S'); if (await ev(() => REC.sub) !== 1) fail('tab: S → 도감');
    await key('D'); if (await ev(() => REC.sub) !== 2) fail('tab: D → 이야기');
    await key('A'); if (await ev(() => REC.sub) !== 0) fail('tab: A → 업적');
    await ev(() => { REC.ai = 0; REC.as = 0; });
    await key('down', 2); if (await ev(() => REC.ai) !== 2) fail('tab: down twice');
    await key('up', 3); const w = await ev(() => [REC.ai, REC.as, RECL.rows, ACH.length]);
    if (w[0] !== w[3] - 1 || w[1] !== w[3] - w[2]) fail('tab: wrap/scroll ' + w);
    await key('down'); if ((await ev(() => [REC.ai, REC.as])).join() !== '0,0') fail('tab: wrap down');
    await key('left'); if (await ev(() => TOWN.tab) !== await ev(() => REC_TAB - 1)) fail('tab: left at list → previous tab');
    await ev(() => setTab(REC_TAB));
    // 클릭: 작은 탭 · 줄
    await check('tab-click', () => {
      const o = []; const L = RECL;
      townClick(L.tabX + L.tabW * 1 + L.tabGap * 1 + 10, L.tabY + 10); if (REC.sub !== 1) o.push('click 도감 ' + REC.sub);
      townClick(L.tabX + 10, L.tabY + 10); if (REC.sub !== 0) o.push('click 업적 ' + REC.sub);
      REC.as = 0; townClick(L.x + 200, L.listY + L.rowH * 3 + 10); if (REC.ai !== 3) o.push('click row ' + REC.ai);
      return o;
    });
    await key('jump'); if (await ev(() => TOWN.open || scene !== 'town')) fail('tab: X → 창 닫기'); await ev(() => { openTown(REC_TAB); TOWN.lockT = 0; });
    await ev(() => { goTown(); setTab(REC_TAB); });
  });

  await part('title', async () => {
    await fresh();
    await ev(() => { goTown(); setTab(REC_TAB); REC.sub = 0; SAVE.ach.cb_60 = 1; SAVE.ach.lv10 = 1; REC.ai = ACH.findIndex(a => a.id === 'cb_60'); });
    await key('start'); if (await ev(() => slot().title) !== 'cb_60') fail('title: Enter → 달기');
    await key('start'); if (await ev(() => slot().title) !== '') fail('title: Enter again → 떼기');
    await ev(() => { REC.ai = ACH.findIndex(a => a.id === 'df_hell'); }); await key('start');
    if (await ev(() => slot().title) !== '') fail('title: locked title worn');
    await ev(() => { REC.ai = ACH.findIndex(a => a.id === 'lv10'); }); await key('start');
    if (await ev(() => slot().title) !== '') fail('title: no-title achievement worn');
    await ev(() => { REC.ai = ACH.findIndex(a => a.id === 'cb_60'); }); await key('atk');
    await check('title', () => {
      const o = []; const T = titleOf(slot()), R = selRecord(slot());
      if (!T || T.n !== '연타의 달인' || T.star) o.push('titleOf ' + JSON.stringify(T));
      if (R.title !== '연타의 달인' || R.star) o.push('selRecord ' + R.title + ' ' + R.star);
      if (titleOf(SAVE.slots[1])) o.push('other slot has title');
      // 저장 안 다른 칸도 같은 칭호를 달 수 있어요
      SAVE.ach.df_hell = 1; REC.ai = ACH.findIndex(a => a.id === 'df_hell'); titleToggle('df_hell');
      const T2 = titleOf(slot()), R2 = selRecord(slot());
      if (!T2 || !T2.star || !R2.star || R2.title !== '지옥 정복자') o.push('star title ' + JSON.stringify(T2));
      // 깬 기록이 사라진 칭호는 안 보여요
      const keep = SAVE.ach.df_hell; delete SAVE.ach.df_hell; if (titleOf(slot())) o.push('title shown without achievement'); SAVE.ach.df_hell = keep;
      return o;
    });
    const tt = await logTexts('drawTown');
    if (!tt.some(q => q.s.includes('「지옥 정복자」') && q.y < 30)) fail('title: town header ' + tt.filter(q => q.y < 30).map(q => q.s));
    await ev(() => { goSelect(); sel = 0; });
    const st = await logTexts('drawTitle');
    if (!st.some(q => q.s.includes('「지옥 정복자」'))) fail('title: select board');
    const gold = await ev(() => {
      const calls = [], f = cardFrame; sel = 1;
      cardFrame = function (...a) { calls.push(a); return f.apply(this, a); };
      try { drawTitle(performance.now() / 1000); } finally { cardFrame = f; }
      return calls.filter(a => a[8] === true).length;
    });
    if (gold !== 1) fail('title: gold border on unselected star slot ' + gold);
    await ev(() => { goTown(); setTab(REC_TAB); });
  });

  await part('fitach', async () => {
    await ev(() => { useSlot(0); SAVE.cur = 0; slot().name = '가나다라마바사아'; slot().title = ''; SAVE.ach.cb_60 = 1; slot().title = 'cb_60'; goTown(); setTab(REC_TAB); REC.sub = 0; });
    for (const as of [0, 8, 16, 22]) {
      await ev(as => { REC.as = as; REC.ai = as; }, as);
      const L = await logTexts('drawTown'), RL = await ev(() => RECL);
      const inR = L.filter(q => q.y > RL.y);
      for (const q of inR) if (q.l < 20 || q.r > 940) fail(`fitach: out of panel @${as} "${q.s}" ${q.l | 0}..${q.r | 0}`);
      for (const a of inR) for (const c of inR) if (a !== c && Math.abs(a.y - c.y) < 1 && a.l < c.r - 1 && c.l < a.r - 1 && a.s !== c.s) { fail(`fitach: overlap @${as} "${a.s}" / "${c.s}"`); break; }
      if (!inR.some(q => q.s.startsWith('업적 '))) fail('fitach: no header');
    }
  });

  const flat = L => L.map(q => q.s).join('').replace(/\s/g, '');
  await part('book', async () => {
    await fresh();
    await ev(() => { goTown(); setTab(REC_TAB); REC.sub = 1; REC.bi = 0; SAVE.book = { gob: 12 }; SAVE.bstar = {}; });
    let L = (await logTexts('drawTown')).filter(q => q.y > 120), all = flat(L), TX = await ev(() => BOOK_TXT);
    for (const w of ['고블린', '쓰러뜨림12', '도감1/62', '★☆☆', '고블린숲']) if (!all.includes(w)) fail('book: missing ' + w);
    if (!all.includes(TX.gob.replace(/\s/g, ''))) fail('book: lore missing');
    await ev(() => { REC.bi = BOOK_IDS.indexOf('flamelord'); });
    L = (await logTexts('drawTown')).filter(q => q.y > 120); all = flat(L);
    if (!all.includes('???')) fail('book: unknown not ???');
    if (all.includes(TX.flamelord.replace(/\s/g, '')) || all.includes('화염군주')) fail('book: unknown shows lore/name');
    await ev(() => { SAVE.book.boar = 3; REC.bi = BOOK_IDS.indexOf('boar'); });
    L = (await logTexts('drawTown')).filter(q => q.y > 120); all = flat(L);
    if (!all.includes('공략')) fail('book: no tip for boar');
    if (await ev(() => typeof ETIPS.boar) !== 'string') fail('book: ETIPS');
    // 키: 아래 · 오른쪽 · 줄 끝 · 짧은 줄로 내려가기
    const at = () => ev(() => BOOK_IDS[REC.bi]);
    await ev(() => { REC.bi = 0; }); await key('down'); if (await at() !== 'miner') fail('book: down → ' + await at());
    await key('right'); if (await at() !== 'bomber') fail('book: right → ' + await at());
    await ev(() => { REC.bi = BOOK_IDS.indexOf('boss'); }); await key('down'); if (await at() !== 'rockking') fail('book: down to shorter row → ' + await at());
    await key('up'); if (await at() !== 'shield') fail('book: up → ' + await at());
    await ev(() => { REC.bi = 0; }); await key('left'); if (await ev(() => TOWN.tab) !== await ev(() => REC_TAB - 1)) fail('book: left edge → previous tab');
    await ev(() => { setTab(REC_TAB); REC.sub = 1; REC.bi = BOOK_IDS.indexOf('boss'); }); await key('right'); if (await ev(() => TOWN.tab) !== 7) fail('book: right edge → next tab');
    await ev(() => { setTab(REC_TAB); REC.sub = 1; });
    // 클릭
    const c = await ev(() => { const r = bookCell(BOOK_IDS.indexOf('yeti')); townClick(r.x + 5, r.y + 5); return BOOK_IDS[REC.bi]; });
    if (c !== 'yeti') fail('book: click cell → ' + c);
    // 별 보상 글 (보스는 번)
    await ev(() => { SAVE.book.boss = 10; REC.bi = BOOK_IDS.indexOf('boss'); });
    all = flat((await logTexts('drawTown')).filter(q => q.y > 120));
    if (!all.includes('★★☆') || !all.includes('50번')) fail('book: boss stars / next goal');
  });

  await part('fitbook', async () => {
    const BL = await ev(() => { goTown(); setTab(REC_TAB); REC.sub = 1; for (const t of BOOK_IDS) SAVE.book[t] = 999; return { dx: BOOKL.dx, dw: BOOKL.dw, y0: RECL.listY - 12, y1: RECL.y + RECL.h - 26 }; });
    for (let i = 0; i < 25; i++) {
      await ev(i => { REC.bi = i; }, i);
      const L = await logTexts('drawTown');
      for (const q of L.filter(q => q.y > 120)) if (q.l < 20 || q.r > 940) fail(`fitbook: out of panel #${i} "${q.s}"`);
      for (const q of L.filter(q => q.y > BL.y0 && q.y < BL.y1)) if (!(q.r <= BL.dx - 2 || (q.l >= BL.dx && q.r <= BL.dx + BL.dw))) fail(`fitbook: crosses detail edge #${i} "${q.s}" ${q.l | 0}..${q.r | 0}`);
      const d = L.filter(q => q.y > BL.y0 && q.y < BL.y1 && q.l >= BL.dx);
      for (const a of d) for (const c of d) if (a !== c && Math.abs(a.y - c.y) < 1 && a.l < c.r - 1 && c.l < a.r - 1) { fail(`fitbook: overlap #${i} "${a.s}" / "${c.s}"`); break; }
    }
  });

  const kb = async (k, n = 1) => { for (let i = 0; i < n; i++) { await pg.keyboard.press(k); await W(120); } };
  const kbUntil = async (k, cond, n = 12) => { for (let i = 0; i < n && !(await ev(cond)); i++) { await pg.keyboard.press(k); await W(120); } };
  await part('talk', async () => {
    await fresh();
    await check('talk', () => {
      const o = []; G = null; goTown(); window.__done = 0;
      talkStart([{ who: 'h', text: '가나다' }, { who: 'n', text: '라마' }], () => { window.__done = 1; });
      const k = n => { pressed.add(n); talkInput(.016); pressed.clear(); };
      if (!TALK || TALK.i !== 0) return ['no talk'];
      k('start'); if (TALK.c < 3 || TALK.i !== 0) o.push('first press should finish the line ' + TALK.c);
      k('atk'); if (TALK.i !== 1) o.push('second press → next line ' + TALK.i);
      k('pause'); if (!TALK) o.push('P closed the talk');
      k('esc'); if (TALK || window.__done !== 1) o.push('esc should end + call onDone');
      talkStart([{ who: 'n', text: '하나' }], null);
      return o;
    });
    await kb('KeyP'); if (!(await ev(() => !!TALK))) fail('talk: P key closed the talk');
    await kb('KeyO'); if (await ev(() => OPT_OPEN)) fail('talk: O opened options during talk');
    await ev(() => { if (OPT_OPEN) closeOpt(); });
    await kb('Escape'); if (await ev(() => !!TALK)) fail('talk: Escape key did not skip');
    await ev(() => talkStart([{ who: 'n', text: '하나' }], null));
    await pg.mouse.click(480, 300); await W(150); await pg.mouse.click(480, 300); await W(150);
    if (await ev(() => !!TALK)) fail('talk: two clicks did not finish a one-line talk');
  });

  await part('enter', async () => {
    await fresh();
    const r = await ev(() => {
      slot().sto = []; SAVE.tut = 0; TOWN.dg = 0; TOWN.diff = 0; G = null; scene = 'town'; newGame();
      const o = [];
      if (!TALK) return { o: ['no talk on first entry'] };
      if (TALK.lines[0].text !== STORY_PRE.forest_in[0][1] || TALK.lines[0].who !== 'n') o.push('prologue first ' + TALK.lines[0].text);
      if (TALK.lines.length !== 1 + STORY.aren.forest_in.length) o.push('lines ' + TALK.lines.length);
      if (!slot().sto.includes('forest_in')) o.push('sto not marked');
      if (G.tut) o.push('tutorial started during story');
      const e = makeEnemy('gob', G.p.x + 60, G.p.y); e.state = 'idle'; e.atkCd = 0; G.enemies.push(e);
      return { o, t0: G.playT, ex: e.x, hp: G.p.hp };
    });
    for (const m of r.o) fail('enter: ' + m);
    await W(1200);
    const mid = await ev(() => ({ t: G.playT, ex: G.enemies[G.enemies.length - 1].x, hp: G.p.hp, talk: !!TALK }));
    if (!mid.talk) fail('enter: talk vanished by itself');
    if (mid.t !== r.t0 || mid.ex !== r.ex || mid.hp !== r.hp) fail('enter: game moved during talk ' + JSON.stringify([r, mid]));
    await kb('Escape');
    const after = await ev(() => ({ talk: !!TALK, tut: !!G.tut }));
    if (after.talk || !after.tut) fail('enter: after skip ' + JSON.stringify(after));
    await W(400); if (await ev(() => G.playT) <= r.t0) fail('enter: game did not resume');
    if (await ev(() => { G = null; scene = 'town'; newGame(); return !!TALK; })) fail('enter: second entry showed story');
    await ev(() => { if (G) G.tut = null; SAVE.tut = 1; });
    // 탑 · 체험에서는 안 떠요
    if (await ev(() => { G = null; scene = 'town'; slot().sto = []; startTower(1); const t = !!TALK; TALK = null; return t; })) fail('enter: story in tower');
  });

  await part('boss', async () => {
    await fresh();
    const r = await ev(() => {
      const o = []; slot().sto = STORY_KEYS.filter(k => k !== 'forest_boss'); SAVE.tut = 1; TOWN.dg = 0; TOWN.diff = 0; G = null; scene = 'town'; newGame(); TALK = null;
      finish();
      if (!TALK) return ['no boss talk'];
      if (TALK.lines[0].text !== STORY.aren.forest_boss[0][1]) o.push('boss line ' + TALK.lines[0].text);
      if (!slot().sto.includes('forest_boss')) o.push('sto not marked');
      if (G.mode !== 'clear' || G.endT !== 0) o.push('mode ' + G.mode + ' ' + G.endT);
      if (G.ending) o.push('ending flag on forest');
      return o;
    });
    for (const m of r) fail('boss: ' + m);
    await W(800); if (await ev(() => G.endT) !== 0) fail('boss: clear screen ran during talk');
    await kb('Escape'); await W(400); if (!(await ev(() => G.endT > 0))) fail('boss: clear screen did not continue');
    if (await ev(() => { G = null; scene = 'town'; newGame(); finish(); return !!TALK; })) fail('boss: second clear showed story');
    await ev(() => { G = null; scene = 'town'; });
  });

  await part('ending', async () => {
    await fresh();
    const r = await ev(() => {
      const o = []; slot().sto = STORY_KEYS.filter(k => k !== 'lava_boss' && k !== 'ending'); SAVE.tut = 1; TOWN.dg = 4; TOWN.diff = 0; G = null; scene = 'town'; newGame();
      if (TALK) o.push('lava_in shown though seen');
      finish();
      if (!TALK || TALK.lines[0].who !== 'flamelord' || TALK.lines[1].text !== STORY.aren.lava_boss[0][1]) o.push('no lava boss talk');
      if (!G.ending) o.push('no ending flag');
      return o;
    });
    for (const m of r) fail('ending: ' + m);
    await kb('Escape');
    const e = await ev(() => { goTown(); return { scene, seen: slot().sto.includes('ending'), E: !!ENDING && !ENDING.replay, n: ENDING && ENDING.lines.length }; });
    if (e.scene !== 'ending' || !e.seen || !e.E) fail('ending: ' + JSON.stringify(e));
    const l2 = await ev(() => ENDING.lines.map(q => q.who + q.text).join('|')); if (!/바다로/.test(l2) || !/h끝났어/.test(l2) || /[{}]|undefined/.test(l2)) fail('ending: lines ' + l2);
    await kbUntil('Enter', () => scene !== 'ending');
    const d = await ev(() => ({ scene, G: G === null, E: ENDING }));
    if (d.scene !== 'town' || !d.G || d.E) fail('ending: after Enter ' + JSON.stringify(d));
    if (await ev(() => { G = null; scene = 'town'; newGame(); finish(); const f = !!G.ending; TALK = null; G = null; scene = 'town'; return f; })) fail('ending: flag again after seen');
  });

  await part('replay', async () => {
    await fresh();
    await ev(() => { G = null; goTown(); setTab(REC_TAB); REC.sub = 2; slot().sto = [...STORY_KEYS]; REC.si = STORY_KEYS.indexOf('forest_in'); });
    await key('start');
    const r = await ev(() => ({ talk: !!TALK, n: TALK && TALK.lines.length, want: storyLines(slot(), 'forest_in').length, scene }));
    if (!r.talk || r.n !== r.want || r.scene !== 'town') fail('replay: forest_in ' + JSON.stringify(r));
    await kb('Escape'); if (await ev(() => !!TALK)) fail('replay: esc');
    await W(500);
    await ev(() => { REC.si = STORY_KEYS.indexOf('ending'); }); await key('start');
    if ((await ev(() => [scene, !!(ENDING && ENDING.replay)])).join() !== 'ending,true') fail('replay: ending did not open');
    await kbUntil('Enter', () => scene !== 'ending');
    if ((await ev(() => [scene, ENDING === null, G === null])).join() !== 'town,true,true') fail('replay: ending did not return to town ' + await ev(() => scene));
    // 끝내자마자 누른 Enter가 다시 열지 않아요 (마구 누르기)
    await pg.keyboard.press('Enter'); await W(60);
    if ((await ev(() => [scene, !!TALK])).join() !== 'town,false') fail('replay: mashed Enter reopened ' + await ev(() => scene));
    await W(600);
    await ev(() => { REC.si = STORY_KEYS.indexOf('mine_boss'); }); await key('start');
    if (!(await ev(() => !!TALK))) fail('replay: mine_boss did not open');
    await kbUntil('Enter', () => !TALK); await pg.keyboard.press('Enter'); await W(60);
    if (await ev(() => !!TALK)) fail('replay: mashed Enter reopened a talk');
    if (await ev(() => { REC.si = STORY_KEYS.indexOf('mine_boss'); storyReplay('mine_boss'); TALK.i = TALK.lines.length - 1; TALK.c = 99; pressed.add('start'); talkInput(.016); pressed.clear(); pressed.add('start'); townInput(.016); pressed.clear(); return !!TALK; })) fail('replay: Enter right after a talk reopened it');
    await W(600);
    await ev(() => { slot().sto = slot().sto.filter(k => k !== 'ice_in'); REC.si = STORY_KEYS.indexOf('ice_in'); }); await key('start');
    if (await ev(() => !!TALK)) fail('replay: unseen scene played');
    await ev(() => { REC.si = 0; });
    const L = (await logTexts('drawTown')).filter(q => q.y > 160);
    if (!L.some(q => q.s.includes('???'))) fail('replay: unseen not ???');
    if (!L.some(q => q.s.includes('고블린 숲 — 들어가며'))) fail('replay: titles ' + L.map(q => q.s).slice(0, 6));
    // 키
    await ev(() => { REC.si = 0; }); await key('up'); if (await ev(() => REC.si !== STORY_KEYS.length - 1)) fail('replay: wrap up');
    await key('right'); if (await ev(() => TOWN.tab) !== 7) fail('replay: right → next tab');
    await ev(() => { setTab(REC_TAB); REC.sub = 2; });
  });

  await part('fittalk', async () => {
    await fresh();
    const TB = await ev(() => TB);
    for (const cls of ['aren', 'mujin', 'serin']) {
      const lines = await ev(cls => { const i = SAVE.slots.findIndex(s => s.cls === cls); useSlot(i); SAVE.cur = i; slot().name = '가나다라마바사아'; const L = []; for (const k of STORY_KEYS) L.push(...storyLines(slot(), k)); return L; }, cls);
      for (const [i, q] of lines.entries()) {
        await ev(q => { talkStart([q], null); TALK.c = 999; }, q);
        const T = await logTexts('drawTalk');
        for (const x of T) if (!x.s.startsWith('건너뛰기') && (x.l < TB.x + 4 || x.r > TB.x + TB.w - 4 || x.y < TB.y || x.y > TB.y + TB.h)) fail(`fittalk: ${cls} #${i} "${x.s}" ${x.l | 0}..${x.r | 0} y${x.y | 0}`);
        const body = T.map(x => x.s).join('').replace(/\s/g, '');
        if (!body.includes(q.text.replace(/\s/g, '').slice(-6))) fail(`fittalk: ${cls} #${i} text cut "${q.text}"`);
      }
      await ev(() => { TALK = null; });
    }
    await ev(() => { G = null; goTown(); setTab(REC_TAB); REC.sub = 2; });
    for (const q of (await logTexts('drawTown')).filter(q => q.y > 120)) if (q.l < 20 || q.r > 940) fail(`fittalk: story list "${q.s}"`);
    await ev(() => { startEnding(true); ENDING.t = 99; });
    for (const q of await logTexts('drawEnding')) if (q.l < 10 || q.r > 950 || q.y > 535) fail(`fittalk: ending "${q.s}"`);
    await ev(() => { ENDING = null; scene = 'town'; });
  });

  await part('shots', async () => {
    await fresh();
    const shot = async n => { await W(350); await pg.screenshot({ path: OUT + n + '.png' }); };
    // 업적 (알림 하나 띄운 채)
    await ev(() => { G = null; useSlot(0); SAVE.cur = 0; const s = slot(); s.lv = 31; s.job = 'wind'; SAVE.stats.combo = 61; SAVE.ach.df_hell = 1; s.title = 'df_hell'; goTown(); setTab(REC_TAB); REC.sub = 0; REC.ai = 9; REC.as = 4; ACH_Q.length = 0; SAVE.ach.three = 0; delete SAVE.ach.three; SAVE.slots.forEach(q => q.lv = Math.max(q.lv, 10)); achCheck(); });
    await shot('ach');
    await ev(() => { ACH_Q.length = 0; Object.assign(SAVE.book, { gob: 64, sling: 12, boar: 3, shield: 220, boss: 11, miner: 5, golem: 2, rockking: 1, knight: 8, frostgob: 1 }); REC.sub = 1; REC.bi = BOOK_IDS.indexOf('shield'); });
    await shot('book');
    await ev(() => { slot().sto = STORY_KEYS.filter(k => k !== 'ice_boss' && k !== 'lava_in' && k !== 'lava_boss'); REC.sub = 2; REC.si = 2; });
    await shot('story');
    await ev(() => { slot().sto = []; SAVE.tut = 0; TOWN.dg = 0; TOWN.diff = 0; newGame(); TALK.i = 1; TALK.c = 99; });
    await shot('talk');
    await ev(() => { TALK = null; G = null; scene = 'town'; SAVE.tut = 1; startEnding(true); ENDING.t = 99; });
    await shot('ending');
    await ev(() => { ENDING = null; goSelect(); sel = 1; });
    await shot('select');
    await ev(() => { goTown(); });
    for (const n of ['ach', 'book', 'story', 'talk', 'ending', 'select']) if (!fs.existsSync(OUT + n + '.png')) fail('shots: missing ' + n);
  });

  await b.close();
  try { fs.unlinkSync('/home/user/dungeon-breaker/_fuzz.html'); } catch (e) {}
  console.log('ERRORS', JSON.stringify(errs));
})();
