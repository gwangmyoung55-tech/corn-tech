// 이야기 다시 쓰기: 글 · 말하는 이 · 진실 → 돌아온 마을 · 때 7 · 목록 굴리기 · 마을 그림 (캡처 /tmp/db-test/story/)
// 부분만: node tools/test/story.js text,name,chain,old,menu,stage,list,art,shots
const fs = require('fs'), { chromium } = require('playwright');
const ROOT = '/home/user/dungeon-breaker/', OUT = '/tmp/db-test/story/'; fs.mkdirSync(OUT, { recursive: true });
const PARTS = (process.argv[2] || 'text,name,chain,old,menu,stage,list,art,shots').split(',');
(async () => {
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 960, height: 540 } }), errs = [], fail = m => { errs.push(m); console.log('FAIL', m); };
  pg.on('pageerror', e => fail('page: ' + e.message)); pg.on('console', m => { if (m.type() === 'error') fail('console: ' + m.text()); });
  await pg.goto('file://' + ROOT + 'index.html'); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload(); await pg.waitForTimeout(700);
  const W = ms => pg.waitForTimeout(ms), ev = (f, a) => pg.evaluate(f, a);
  await pg.click('#game', { position: { x: 5, y: 5 } });
  await ev(() => { window.S7 = {
    fresh: (i, sto, spire = 1) => { OPT.walk = true; TALK = null; ENDING = null; G = null; useSlot(i); SAVE.cur = i; const s = slot(); s.sto = sto; for (const D of DUNGEONS) for (const f of DIFFS) s.dg[D.id][f.id].c = f.id === 'n' && (spire || D.id !== 'spire') ? 1 : 0; return s; },
    skip: () => { pressed.add('esc'); talkInput(.016); pressed.clear(); } }; });
  const part = async (n, f) => { if (!PARTS.includes(n)) return; const k = errs.length; try { await f(); } catch (e) { fail(n + ': ' + e.message.split('\n')[0]); } if (errs.length === k) console.log('ok', n); };
  const check = (n, f) => part(n, async () => { for (const m of await ev(f)) fail(n + ': ' + m); });
  await check('text', () => {   // 모든 장면: 말하는 이가 있고, 글이 비지 않고, 이름이 바뀌어요
    const o = []; for (const sl of SAVE.slots) for (const k of STORY_KEYS) { const L = storyLines(sl, k); if (!L.length) o.push(sl.cls + ' ' + k + ' 비었어요'); if (!storyTitle(k) || /undefined/.test(storyTitle(k))) o.push('제목 ' + k);
      for (const q of L) { if (!(q.who === 'n' || q.who === 'h' || FOLK[q.who] || CHARS[q.who] || SPK[q.who])) o.push('누구 ' + q.who); if (q.who === sl.cls) o.push('내 줄이 h가 아님'); if (!q.text || /[{}]|undefined/.test(q.text)) o.push(k + ' 글 ' + q.text); } }
    for (const k of Object.keys(STORY_ALL).concat(Object.keys(STORY_PRE), Object.keys(STORY_POST))) if (!STORY_KEYS.includes(k)) o.push('키 ' + k);
    for (const k of STORY_KEYS.slice(0, STORY_KEYS.indexOf('spire_truth'))) for (const sl of SAVE.slots) if (storyLines(sl, k).some(q => q.who === 'king')) o.push('왕이 너무 일찍 ' + k);
    for (const [id, q] of Object.entries(SPK)) if (q.foe && !(SHEETS['e_' + q.foe] && SHEETS['e_' + q.foe].idle)) o.push('얼굴 ' + id); return o; });
  await check('name', () => { const o = [], e = (n, w) => { const g = storyName('{n:아}… {n}', n); if (g !== w) o.push(g); }; e('세린', '세린아… 세린'); e('하루', '하루야… 하루'); e('Bob', 'Bob… Bob'); return o; });
  await check('chain', () => {   // 처음 깸: 보스 장면 → 진실 → (마을) 돌아온 마을
    const o = []; for (let i = 0; i < 3; i++) { const s = S7.fresh(i, STORY_KEYS.filter(k => !['spire_boss', 'spire_truth', 'home'].includes(k)), 0); TOWN.dg = DUNGEONS.findIndex(d => d.id === 'spire'); TOWN.diff = 0; newGame(); if (TALK) o.push('들어갈 때 창');
      finish(); if (!TALK || TALK.lines[0].who !== 'titan') { o.push('거신 말 없음'); continue; } S7.skip(); if (!TALK || TALK.lines[4].who !== 'king' || !TALK.lines[4].text.includes(s.name)) { o.push('진실 없음'); continue; } S7.skip(); if (TALK) o.push('더 뜸');
      if (s.sto.includes('home')) o.push('home이 너무 일찍'); goTown(); if (!TALK || TALK.lines[0].who !== 'bau' || !VT.cast || TOWN.open) { o.push('돌아온 마을 없음'); continue; } const me = TALK.lines.filter(q => q.who === 'h').length, ot = new Set(TALK.lines.map(q => q.who).filter(q => CHARS[q])); if (!me || ot.size !== 2) o.push('세 사람 ' + me + [...ot]);
      if (VT.cast.some(q => q.who === s.cls)) o.push('내가 둘'); drawVillage(1); drawTalk(1); S7.skip(); if (TALK || VT.cast) o.push('안 끝남'); if (folkStage(s) !== 7) o.push('때 ' + folkStage(s)); goTown(); if (TALK) o.push('두 번 뜸'); if (s.sto.length !== STORY_KEYS.length) o.push('본 장면 ' + s.sto.length); } return o; });
  await check('old', () => {   // 예전에 첨탑까지 깬 칸: 마을에 오면 이어서. 첨탑 전이면 안 떠요
    const o = []; S7.fresh(0, STORY_KEYS.slice(0, 15), 0); goTown(); if (TALK) o.push('첨탑 전인데 뜸'); if (folkStage(slot()) !== 6) o.push('때 6');
    S7.fresh(0, STORY_KEYS.slice(0, 15)); if (folkStage(slot()) !== 6) o.push('home 전 때'); goTown(); if (!TALK || TALK.lines[0].who !== 'n') return [...o, '진실부터']; S7.skip(); if (!TALK || TALK.lines[0].who !== 'bau') o.push('이어서 home'); S7.skip();
    const s = normSave(JSON.parse(localStorage.getItem(SAVE_KEY))).slots[0]; if (!s.sto.includes('home') || !s.sto.includes('spire_truth')) o.push('저장'); return o; });
  await check('menu', () => { const o = []; S7.fresh(1, STORY_KEYS.slice(0, 16)); OPT.walk = false; goTown(); if (!TALK || TOWN.open) o.push('장면'); S7.skip(); if (!TOWN.open || VT.cast) o.push('끝나면 메뉴'); OPT.walk = true; closeTown(); return o; });
  await check('stage', () => { const o = []; const s = S7.fresh(0, [...STORY_KEYS]); s.vil = {}; goTown(); if (TALK) o.push('다 본 칸'); for (const id of FOLK_IDS) { if (!folkNew(s, id)) o.push('새 말 ' + id); const L = folkLines(s, id); if (!L.length || /[{}]/.test(L[0].text)) o.push('글 ' + id); } if (!villageMood(7).broken || villageMood(6).broken) o.push('갈라짐'); for (const at of Object.keys(VIL)) { vPlace(at, 300, 420); drawVillage(2); drawVillageUI(2); } return o; });
  await check('list', () => {   // 고른 줄이 늘 화면 안에
    const o = []; S7.fresh(0, [...STORY_KEYS]); goTown(); for (const [tab, st, y0, rh, rows] of [[REC_TAB, REC, RECL.listY, STORY_ROW, STORY_ROWS], [QUEST_TAB, QST, QL.sY, QL.sH, Q_SROWS]]) { openTown(tab); REC.sub = 2; QST.sub = 1; if (y0 + rows * rh > 506) o.push('목록이 아래로 넘침'); for (let i = 0; i < STORY_KEYS.length; i++) { st.si = i; const q = storyOff(st, rows); if (i < q || i >= q + rows) o.push('안 보임 ' + i); } st.si = 0; storyOff(st, rows); TOWN.lockT = 0;
      for (let n = 0; n < 30 && st.si < STORY_KEYS.length - 1; n++) { const q = storyOff(st, rows); (tab === REC_TAB ? storyListClick : questClick)(300, y0 + (rows - 1) * rh + 8); if (TALK || ENDING) { o.push('누르다 열림'); TALK = null; break; } } if (st.si !== STORY_KEYS.length - 1) o.push('눌러서 끝까지 ' + st.si); st.si = 0; } closeTown(); return o; });
  await check('art', () => {
    const o = []; for (const [k, im] of Object.entries(VIMG)) if (!imOk(im)) o.push('그림 ' + k); for (const [k, [x, y, w, h]] of Object.entries(VSPR.s)) if (x + w > VIMG.all.naturalWidth || y + h > VIMG.all.naturalHeight) o.push('자리 ' + k);
    for (const id of FOLK_IDS) { const R = VSPR.folk[id]; if (!R || R.map(q => q.length).join() !== '4,6,4,2' || R.flat().some(n => !VSPR.s[n])) o.push('동작 ' + id); if (!VSPR.face.includes(id)) o.push('얼굴 ' + id); const h = VSPR.s[R[0][0]][3]; if (id !== 'bau' && Math.abs(h - FOLK[id].look.h * 2 / 3) > 5) o.push('키 ' + id + h); }
    for (const [d] of VSOUV) if (!VSPR.s['sv_' + d]) o.push('기념품 ' + d);
    for (const at of ROOM_IDS) for (const q of VIL[at].things) if (q.folk) { VT.at = at; if (q.y < vTop(q.x)) o.push(at + ' 주민이 가구 위'); } VT.at = 'street';
    vPlace('street', 2400, 400); const kong = VIL.street.things.find(q => q.folk === 'kong'); let lo = 1e9, hi = 0; for (let i = 0; i < 1200; i++) { villageInput(1 / 60); lo = Math.min(lo, kong.x); hi = Math.max(hi, kong.x); } if (hi - lo < 80 || hi - lo > 100) o.push('콩이 걷기 ' + (hi - lo)); return o; });
  await part('shots', async () => {
    const shot = async n => { await W(220); await pg.screenshot({ path: OUT + n + '.png' }); };
    await ev(() => { S7.fresh(0, STORY_KEYS.slice(0, 15), 0); goTown(); for (const i of FOLK_IDS) slot().vil[i] = 10; });
    for (const x of [420, 1000, 1400, 1850, 2300]) { await ev(x => vPlace('street', x, 400), x); await shot('st' + x); }
    for (const r of ['forge', 'shop', 'dojo', 'chief', 'inn']) { await ev(r => vPlace(r, 250, 420), r); await shot(r); }
    await ev(() => { S7.fresh(0, [...STORY_KEYS]); goTown(); }); for (const x of [800, 1500]) { await ev(x => vPlace('street', x, 400), x); await shot('broken' + x); }
    await ev(() => { vPlace('street', 1300, 400); talkStart(folkLines(slot(), 'duchil'), null); TALK.c = 99; }); await shot('t_duchil');
    for (const id of await ev(() => Object.keys(SPK))) { await ev(id => { talkStart([{ who: id, f: 0, text: '하나 둘 셋, 얼굴을 확인해요.' }], null); TALK.c = 99; }, id); await shot('f_' + id); }
    await ev(() => { talkStart(storyLines(slot(), 'spire_truth'), null); TALK.i = 4; TALK.c = 22; }); await shot('truth1'); await ev(() => { TALK.c = 99; }); await shot('truth2');
    await ev(() => { TALK = null; slot().sto = STORY_KEYS.slice(0, 16); goTown(); TALK.c = 99; }); await shot('home1'); await ev(() => { TALK.i = 2; TALK.c = 99; }); await shot('home2');
    await ev(() => { S7.skip(); openTown(REC_TAB); REC.sub = 2; REC.si = 16; }); await shot('list1'); await ev(() => { openTown(QUEST_TAB); QST.sub = 1; QST.si = 15; }); await shot('list2');
    await ev(() => { startEnding(true); ENDING.t = 99; }); await shot('ending');
  });
  await b.close(); console.log('ERRORS', JSON.stringify(errs));
})();
