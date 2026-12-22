// 2장-1 의뢰판: 저장 · 뽑기 · 세기 · 받기 · 도장 · 레벨 40 · 오늘의 던전 · 탭 · 1장 끝 · 캡처
// node tools/test/quest.js [save,roll,event,claim,stamp,lv40,daily,rules,score,replay,nostory,tab,fit,ch1,ach31,shots] — 캡처 /tmp/db-test/quest/
const { chromium } = require('playwright'); const fs = require('fs');
fs.writeFileSync('/home/user/dungeon-breaker/_fuzz.html', fs.readFileSync('/home/user/dungeon-breaker/index.html', 'utf8'));
const OUT = '/tmp/db-test/quest/'; fs.mkdirSync(OUT, { recursive: true });
const ALL = 'save,roll,event,claim,stamp,lv40,daily,rules,score,replay,nostory,tab,fit,ch1,ach31,shots';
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
  // 의뢰를 모두 비운 저장 (칸은 씨앗 그대로, 숲만 깬 상태)
  const fresh = () => ev(() => { SAVE.daily = normDaily({}); for (const s of SAVE.slots) { s.lv = 1; s.gold = 0; s.ess = 0; s.bag = []; s.daily = { day: '', best: 0, rank: '', first: 0 }; } useSlot(0); TOWN.lockT = 0; TALK = null; QDAY = null; G = null; scene = 'town'; });

  await part('save', async () => {
    await check('save', async () => {
      const o = [];
      const n = normSave({ slots: [{ cls: 'aren', name: 'A', daily: { day: '2026-12-19', best: 'x', rank: 'S', first: 1 } }], daily: { day: '2026-12-19', q: [{ k: 'kill_dg', dg: 'forest', need: 20, got: 25, done: 1 }, { k: 'nope', need: 1 }, { k: 'clear_hard', need: 'x' }], stamps: 7.5, gifts: ['gold', 'zzz', 'leg'] } });
      if (n.daily.day !== '2026-12-19') o.push('day ' + n.daily.day);
      if (n.daily.q.length !== 2 || n.daily.q[0].got !== 20 || n.daily.q[0].done !== 1 || n.daily.q[1].need !== 1) o.push('q ' + JSON.stringify(n.daily.q));
      if (n.daily.stamps !== 7) o.push('stamps ' + n.daily.stamps);
      if (n.daily.gifts.join() !== 'gold,leg') o.push('gifts ' + n.daily.gifts);
      if (!(n.slots[0].daily.best === 0 && n.slots[0].daily.rank === 'S' && n.slots[0].daily.first === 1)) o.push('slot daily ' + JSON.stringify(n.slots[0].daily));
      const old = normSave({ slots: [{ cls: 'mujin', name: 'C' }] });
      if (!(old.daily && old.daily.q.length === 0 && old.daily.stamps === 0 && old.slots[0].daily.day === '')) o.push('old defaults');
      SAVE.daily = normDaily({ day: '2026-12-19', q: [{ k: 'kill_any', need: 60, got: 3 }], stamps: 4 });
      const back = normSave(await bkDecode(await bkEncode(SAVE)));
      if (!(back && back.daily.stamps === 4 && back.daily.q[0].got === 3)) o.push('backup ' + JSON.stringify(back && back.daily));
      return o;
    });
  });

  await part('roll', async () => {
    await fresh();
    await check('roll', () => {
      const o = [];
      const a = qRoll('2026-12-19').map(q => q.k + (q.dg || '') + q.need).join(), b = qRoll('2026-12-19').map(q => q.k + (q.dg || '') + q.need).join();
      if (a !== b) o.push('same day differs ' + a + ' / ' + b);
      let diff = false; for (const d of ['2026-12-20', '2026-12-21', '2026-12-22']) if (qRoll(d).map(q => q.k + (q.dg || '') + q.need).join() !== a) diff = true;
      if (!diff) o.push('days all same');
      // 숲만 연 캐릭터: 던전 의뢰는 숲뿐 · 지옥 · 탑 · 정예 의뢰 없음
      const s = slot(); for (const D of DUNGEONS) for (const f of DIFFS) s.dg[D.id][f.id].c = 0;
      for (let d = 1; d <= 40; d++) { const L = qRoll('2027-01-' + String(d).padStart(2, '0'));
        if (L.length !== 3 || new Set(L.map(q => q.k)).size !== 3) o.push('not 3 distinct ' + d);
        for (const q of L) { if (q.dg && q.dg !== 'forest') o.push('locked dg ' + q.dg); if (['clear_hell', 'clear_hard', 'tower', 'elite', 'elite_dg'].includes(q.k)) o.push('locked kind ' + q.k); } }
      SAVE.daily.day = '2000-01-01'; qEnsure(); if (SAVE.daily.day !== todayKey() || SAVE.daily.q.length !== 3) o.push('ensure new day');
      const keep = JSON.stringify(SAVE.daily.q); SAVE.daily.q[0].got = 1; qEnsure(); if (SAVE.daily.q[0].got !== 1) o.push('ensure kept same day');
      return o;
    });
  });

  await part('event', async () => {
    await fresh();
    await check('event', () => {
      const o = [], s = slot(); s.dg.forest.n.c = 1; s.dg.forest.h.c = 1;
      const set = L => { SAVE.daily = normDaily({ day: todayKey(), q: L }); };
      const got = () => SAVE.daily.q.map(q => q.got).join();
      DUNGEON = DUNGEONS[0]; DIFF = DIFFS[1]; G = { potUsed: false };
      set([{ k: 'kill_dg', dg: 'forest', need: 20 }, { k: 'kill_dg', dg: 'mine', need: 20 }, { k: 'elite', need: 3 }]);
      qEvent('kill', { e: { t: 'gob' } }); qEvent('kill', { e: { t: 'gob', elite: ['swift'] } });
      if (got() !== '2,0,1') o.push('kill ' + got());
      DUNGEON = { ...DUNGEONS[0], special: 'dojo' }; qEvent('kill', { e: { t: 'gob' } }); if (got() !== '2,0,1') o.push('dojo counted ' + got());
      DUNGEON = DUNGEONS[0];
      set([{ k: 'clear_hard', need: 1 }, { k: 'clear_nopot', need: 1 }, { k: 'combo', need: 25 }]);
      qEvent('clear', { r: { rank: 'B', mc: 30, h: 9 } }); if (got() !== '1,1,25') o.push('clear ' + got());
      set([{ k: 'clear_nopot', need: 1 }, { k: 'rank_a', need: 1 }, { k: 'nohit5', need: 1 }]); G.potUsed = true; DIFF = DIFFS[0];
      qEvent('clear', { r: { rank: 'B', mc: 3, h: 6 } }); if (got() !== '0,0,0') o.push('clear none ' + got());
      set([{ k: 'tower', need: 3 }, { k: 'enh', need: 1 }, { k: 'draw', need: 10 }]);
      qEvent('tower', {}); qEvent('enh', {}); qEvent('draw', { n: 10 }); if (got() !== '1,1,10') o.push('misc ' + got());
      set([{ k: 'awk', need: 2 }, { k: 'dis', need: 3 }, { k: 'boss_any', need: 2 }]);
      qEvent('awk', {}); qEvent('dis', { n: 5 }); qEvent('kill', { e: { t: 'boss' } }); if (got() !== '1,3,1') o.push('misc2 ' + got());
      G = null; return o;
    });
  });

  await part('claim', async () => {
    await fresh();
    await check('claim', () => {
      const o = [], s = slot(); s.dg.forest.n.c = 1;
      SAVE.daily = normDaily({ day: todayKey(), q: [{ k: 'enh', need: 1, got: 1 }, { k: 'enh2', need: 1 }, { k: 'awk', need: 2, got: 2 }, { k: 'draw', need: 1, got: 0 }] });
      SAVE.daily.q = SAVE.daily.q.slice(0, 3);
      achCheck(); const g0 = s.gold, e0 = s.ess;
      if (!qClaim(0)) o.push('claim 0'); if (qClaim(0)) o.push('claim twice');
      const r = qReward(); if (s.gold - g0 !== r.gold || s.ess - e0 !== r.ess || r.ess !== 5) o.push('reward ' + (s.gold - g0) + ' ' + JSON.stringify(r));
      if (qClaim(2)) o.push('claim unfinished');
      const back = normDaily(JSON.parse(JSON.stringify(SAVE.daily))); if (!back.q[0].done) o.push('done not saved');
      SAVE.daily.q[2].got = 1; qClaim(1); qClaim(2);
      if (SAVE.daily.stamps !== 1) o.push('stamp ' + SAVE.daily.stamps);
      return o;
    });
  });

  await part('stamp', async () => {
    await fresh();
    await check('stamp', () => {
      const o = [], s = slot(); s.dg.forest.n.c = 1;
      const full3 = () => { SAVE.daily.q = [0, 1, 2].map(() => ({ k: 'enh', need: 1, got: 1, done: 0 })); for (let i = 0; i < 3; i++) qClaim(i); };
      SAVE.daily = normDaily({ day: todayKey(), stamps: 4 }); full3();
      if (s.bag.length !== 1 || SAVE.daily.stamps !== 5) o.push('5th gift ' + s.bag.length);
      if (s.bag[0] && s.bag[0].r < 1) o.push('gold box rarity ' + s.bag[0].r);
      SAVE.daily.stamps = 14; s.bag = []; full3(); if (!(s.bag.length === 1 && s.bag[0].r === 3)) o.push('15th legend ' + JSON.stringify(s.bag.map(g => g.r)));
      SAVE.daily.stamps = 19; s.bag = Array(BAG_MAX).fill(0).map(() => makeGear(1, 0, s.cls)); full3();
      if (SAVE.daily.gifts.join() !== 'gold') o.push('full bag gift kept ' + SAVE.daily.gifts);
      s.bag.length = 0; giftTry(); if (SAVE.daily.gifts.length || s.bag.length !== 1) o.push('gift later');
      return o;
    });
  });

  await part('lv40', async () => {
    await fresh();
    await check('lv40', () => {
      const o = [], s = slot(); if (LV_MAX !== 40) o.push('LV_MAX ' + LV_MAX);
      newGame(DUNGEONS[0]); TALK = null; G.tut = null; s.lv = 39; s.xp = 0; gainXp(xpNeed(39) + 10);
      if (s.lv !== 40 || s.xp !== 0) o.push('39→40 ' + s.lv + ' ' + s.xp); gainXp(99999); if (s.lv !== 40) o.push('stop at 40');
      if (normSave({ slots: [{ cls: 'aren', name: 'A', lv: 37 }] }).slots[0].lv !== 37) o.push('save keeps 37');
      G = null; scene = 'town'; return o;
    });
  });

  // 오늘의 던전: 숲 · 광산 보통 · 어려움을 깬 캐릭터
  const openTwo = () => ev(() => { const s = slot(); s.dg.forest.n.c = 1; s.dg.forest.h.c = 1; s.dg.mine.n.c = 1; s.lv = 15; });
  await part('daily', async () => {
    await fresh(); await openTwo();
    await check('daily', () => {
      const o = [], P = dailyPlan(slot());
      if (!['forest', 'mine', 'fort'].includes(P.dg.id)) o.push('plan dg ' + P.dg.id);
      if (P.rules.length !== 3 || new Set(P.rules).size !== 3 || !P.rules.every(k => DRULES[k])) o.push('rules ' + P.rules);
      const P2 = dailyPlan(slot()); if (P2.dg.id !== P.dg.id || P2.rules.join() !== P.rules.join() || P2.seed !== P.seed) o.push('plan not stable');
      const sig = () => G.rooms.map(r => r.id + ':' + r.gx + ',' + r.gy + ':' + r.foes.map(f => f[0] + (f[2] ? '*' : '')).join('')).join('|');
      startDaily(); TALK = null; const a = sig(), rules = G.daily && G.daily.rules.join();
      if (rules !== P.rules.join()) o.push('G.daily.rules ' + rules);
      if (DUNGEON.id !== P.dg.id || DIFF.id !== (P.diff ? 'h' : 'n')) o.push('dg/diff ' + DUNGEON.id + DIFF.id);
      startDaily(); TALK = null; if (sig() !== a) o.push('map differs');
      newGame(DUNGEONS[0]); TALK = null; if (G.daily) o.push('normal run is daily');
      G = null; scene = 'town'; return o;
    });
  });

  await part('rules', async () => {
    await fresh(); await openTwo();
    await check('rules', () => {
      const o = [];
      const run = rules => { DAILY_NEXT = null; startDaily(); TALK = null; G.tut = null; G.daily.rules = rules; return G; };
      run(['nopot']); const s = slot(); s.pot.hp = 3; G.p.hp = 10; G.p.potCd = 0; usePotion('hp'); if (s.pot.hp !== 3 || G.potUsed) o.push('nopot used potion');
      run(['tough']); const e = makeEnemy('gob', 400, 300), base = Math.round(ETYPES.gob.hp * DIFF.hp * MON.hp); if (Math.abs(e.maxHp - base * 1.4) > 1.5) o.push('tough ' + e.maxHp + ' vs ' + base);
      run(['boom']); const z0 = G.zones.length, f = makeEnemy('gob', 500, 300); G.enemies.push(f); f.hp = 0; kill(f, 1);
      if (!(G.zones.length === z0 + 1 && G.zones[G.zones.length - 1].kind === 'bomb')) o.push('boom zone ' + (G.zones.length - z0));
      run(['glass']); if (!ruleOn('glass') || ruleOn('swift')) o.push('ruleOn');
      G = null; scene = 'town'; return o;
    });
  });

  await part('score', async () => {
    await fresh(); await openTwo();
    await check('score', () => {
      const o = [], s = slot();
      startDaily(); TALK = null; G.tut = null; G.playT = 100; G.maxCombo = 30; G.hitsTaken = 0; const e0 = s.ess;
      finish(); TALK = null;
      const want = G.result.s * 100 + 30 * 10;
      if (!(s.daily.day === todayKey() && s.daily.best === want && s.daily.rank === G.result.rank && s.daily.first === 1)) o.push('slot daily ' + JSON.stringify(s.daily) + ' want ' + want);
      if (s.ess - e0 < 15) o.push('first ess ' + (s.ess - e0));
      startDaily(); TALK = null; G.tut = null; G.playT = 600; G.maxCombo = 2; G.hitsTaken = 30; const e1 = s.ess; finish(); TALK = null;
      if (s.daily.best !== want) o.push('lower score replaced best');
      if (s.ess - e1 >= 15) o.push('second first ess');
      G = null; scene = 'town'; return o;
    });
  });

  await part('replay', async () => {
    await fresh(); await openTwo();
    await check('replay', () => {
      const o = []; startDaily(); TALK = null; const d = DUNGEON.id; replay(); TALK = null;
      if (!G.daily || DUNGEON.id !== d) o.push('replay not daily');
      G = null; scene = 'town'; return o;
    });
  });

  await part('nostory', async () => {
    await fresh(); await openTwo();
    await check('nostory', () => {
      const o = [], s = slot(); s.sto = []; SAVE.tut = 0;
      startDaily(); if (TALK) o.push('story opened'); if (G.tut) o.push('tutorial on'); if ((G.tipQ || []).some(t => /—/.test(t) && Object.values(ETIPS).includes(t))) o.push('enemy tips');
      SAVE.tut = 1; s.sto = STORY_KEYS.slice(); TALK = null; G = null; scene = 'town'; return o;
    });
  });

  const logTexts = f => ev(f => {
    const L = [], ft = ctx.fillText;
    ctx.fillText = function (s, x, y, mw) { const w = ctx.measureText(s).width, a = ctx.textAlign; const l = a === 'center' ? x - w / 2 : a === 'right' || a === 'end' ? x - w : x; L.push({ s: String(s), l, r: l + w, y }); return ft.call(this, s, x, y, mw); };
    try { window[f](performance.now() / 1000); } finally { ctx.fillText = ft; }
    return L;
  }, f);
  const key = (k, n = 1) => ev(([k, n]) => { for (let i = 0; i < n; i++) { pressed.add(k); townInput(.016); pressed.clear(); } }, [k, n]);
  const flat = L => L.map(q => q.s).join('').replace(/\s/g, '');

  await part('tab', async () => {
    await fresh(); await openTwo();
    await check('tab', () => {
      const o = []; goTown(); setTab(QUEST_TAB);
      if (TABS.length !== 8 || TABS[QUEST_TAB][0] !== '의뢰') o.push('tab ' + TABS[QUEST_TAB]);
      if (townItems().length !== 0) o.push('items');
      SAVE.daily.q = [{ k: 'enh', need: 1, got: 1, done: 0 }, { k: 'awk', need: 2, got: 0, done: 0 }, { k: 'kill_dg', dg: 'forest', need: 20, got: 5, done: 0 }];
      drawTownWorld(0); drawTown(0); return o;
    });
    let all = flat((await logTexts('drawTown')).filter(q => q.y > 120));
    for (const w of ['오늘의의뢰', '장비강화성공1번', '5/20', '고블린숲몬스터20마리', '오늘의던전', '도장0개', 'Enter받기']) if (!all.includes(w)) fail('tab: missing ' + w);
    await ev(() => { QST.i = 0; }); const g0 = await ev(() => slot().gold);
    await key('start'); if (!(await ev(() => SAVE.daily.q[0].done)) || (await ev(() => slot().gold)) <= g0) fail('tab: Enter claims');
    await key('down'); await key('start'); if (await ev(() => SAVE.daily.q[1].done)) fail('tab: unfinished claimed');
    await key('down', 2); if (await ev(() => QST.i) !== 3) fail('tab: down to daily ' + await ev(() => QST.i));
    await key('down'); if (await ev(() => QST.i) !== 0) fail('tab: wrap');
    await key('up'); await key('start'); if (!(await ev(() => scene === 'game' && !!G.daily))) fail('tab: Enter → daily');
    await ev(() => { G = null; TALK = null; goTown(); setTab(QUEST_TAB); TOWN.lockT = 0; });
    await key('S'); if (await ev(() => QST.sub) !== 1) fail('tab: S → 이야기');
    all = flat((await logTexts('drawTown')).filter(q => q.y > 120));
    for (const w of ['1장', '3장「되돌리기」—기억의균열은준비중이에요']) if (!all.includes(w)) fail('tab: story missing ' + w);
    await ev(() => { QST.si = 0; }); await key('start'); if (!(await ev(() => !!TALK))) fail('tab: replay scene');
    await ev(() => { TALK = null; TOWN.lockT = 0; });
    await key('A'); if (await ev(() => QST.sub) !== 0) fail('tab: A → 오늘');
    await check('tab-click', () => {
      const o = [], L = QL; townClick(L.tabX + L.tabW + L.tabGap + 10, L.tabY + 10); if (QST.sub !== 1) o.push('click story');
      townClick(L.tabX + 10, L.tabY + 10); if (QST.sub !== 0) o.push('click today');
      townClick(L.x + 200, L.rowY + L.rowH * 2 + 10); if (QST.i !== 2) o.push('click row ' + QST.i);
      return o;
    });
    await key('left'); if (await ev(() => TOWN.tab) !== await ev(() => QUEST_TAB - 1)) fail('tab: left → previous tab');
    await ev(() => setTab(QUEST_TAB)); await key('jump'); if (await ev(() => TOWN.open || scene !== 'town')) fail('tab: X → 창 닫기'); await ev(() => { openTown(QUEST_TAB); TOWN.lockT = 0; });
  });

  await part('fit', async () => {
    await fresh(); await openTwo();
    await ev(() => { slot().name = '가나다라마바사아'; goTown(); setTab(QUEST_TAB); QST.sub = 0;
      SAVE.daily.q = [{ k: 'combo', need: 40, got: 0, done: 0 }, { k: 'clear_hell', need: 1, got: 1, done: 1 }, { k: 'elite_dg', dg: 'mine', need: 1, got: 0, done: 0 }];
      slot().daily = { day: todayKey(), best: 1234567, rank: 'SSS', first: 1 }; SAVE.daily.stamps = 1234; });
    for (const sub of [0, 1]) {
      await ev(sub => { QST.sub = sub; }, sub);
      const L = (await logTexts('drawTown')).filter(q => q.y > 122);
      for (const q of L) if (q.l < 20 || q.r > 940) fail(`fit: out of panel @${sub} "${q.s}" ${q.l | 0}..${q.r | 0}`);
      for (const a of L) for (const c of L) if (a !== c && Math.abs(a.y - c.y) < 1 && a.l < c.r - 1 && c.l < a.r - 1 && a.s !== c.s) { fail(`fit: overlap @${sub} "${a.s}" / "${c.s}"`); break; }
    }
  });

  await part('ch1', async () => {
    await fresh();
    await check('ch1', () => {
      const o = [];
      for (const sl of SAVE.slots) { const L = storyLines(sl, 'ending'); if (L.length < 4) o.push('short ' + sl.cls); if (!L.some(q => /봉인/.test(q.text))) o.push('no seal ' + sl.cls); }
      if (storyTitle('ending') !== '1장 끝 — 불의 봉인') o.push('title ' + storyTitle('ending'));
      useSlot(0); startEnding(true); ENDING.t = endFin(ENDING) + END_FADE + 1;
      const L = [], ft = ctx.fillText; ctx.fillText = function (s, x, y) { L.push(String(s)); return ft.apply(this, arguments); };
      try { drawEnding(9); } finally { ctx.fillText = ft; }
      const all = L.join('|'); if (!/1장 끝/.test(all) || !/부르는 목소리/.test(all)) o.push('end screen ' + all.slice(0, 200));
      ENDING = null; scene = 'town'; return o;
    });
  });

  await part('ach31', async () => {
    await fresh();
    await check('ach31', () => {
      const o = [], a = ACH.find(x => x.id === 'stamp30');
      if (!a || a.title !== '성실한 모험가') return ['no stamp30'];
      delete SAVE.ach.stamp30; SAVE.daily.stamps = 29; achCheck(); if (SAVE.ach.stamp30) o.push('29 unlocked');
      SAVE.daily.stamps = 30; achCheck(); if (!SAVE.ach.stamp30) o.push('30 not unlocked');
      if (normSave({ slots: [{ cls: 'aren', name: 'A', title: 'stamp30' }] }).slots[0].title !== 'stamp30') o.push('title not wearable');
      return o;
    });
  });

  await part('shots', async () => {
    await fresh(); await openTwo();
    await ev(() => { goTown(); setTab(QUEST_TAB); QST.sub = 0; QST.i = 0; SAVE.daily.stamps = 7;
      SAVE.daily.q = [{ k: 'kill_dg', dg: 'forest', need: 30, got: 30, done: 0 }, { k: 'clear_hard', need: 1, got: 1, done: 1 }, { k: 'clear_nopot', need: 1, got: 0, done: 0 }];
      slot().daily = { day: todayKey(), best: 12450, rank: 'S', first: 1 }; ACH_Q.length = 0; });
    await W(400); await pg.screenshot({ path: OUT + 'today.png' });
    await ev(() => { QST.sub = 1; slot().sto = STORY_KEYS.slice(0, 6); }); await W(300); await pg.screenshot({ path: OUT + 'story.png' });
    await ev(() => { slot().sto = STORY_KEYS.slice(); startDaily(); TALK = null; G.tut = null; ACH_Q.length = 0; }); await W(1200); await pg.screenshot({ path: OUT + 'daily.png' });
    await ev(() => { G = null; goTown(); });
    for (const f of ['today', 'story', 'daily']) if (!fs.existsSync(OUT + f + '.png')) fail('shots: ' + f);
  });

  console.log('ERRORS', errs); await b.close();
})();
