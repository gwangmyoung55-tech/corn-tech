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

  console.log('ERRORS', errs); await b.close();
})();
