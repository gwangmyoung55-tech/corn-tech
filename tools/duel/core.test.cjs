const test = require('node:test'), A = require('node:assert/strict'), { open } = require('./harness.cjs');
let g; test.before(async () => { g = await open(); }); test.after(() => g.close());
const ev = (f, a) => g.pg.evaluate(f, a);
test('배수는 절반만 반영해요', async () => { const r = await ev(() => [1, 2, .6].map(duelEff)); [1, 1.5, .8].forEach((x, i) => A.ok(Math.abs(r[i] - x) < 1e-9)); });
test('한 판의 승부', async () => A.deepEqual(await ev(() => [[.5, .495], [.5, .48], [.2, .4], [0, 0]].map(q => duelRound(...q))), ['draw', 'me', 'foe', 'draw']));
test('경기의 승부', async () => {
  const d = 'draw', L = [['me', 'foe'], ['me', d, 'me'], ['foe', 'foe'], [d, d, d, d, d], ['foe', d, d, d, d], ['me', 'foe', d, d, d], []];
  A.deepEqual(await ev(L => L.map(duelMatch), L), ['', 'me', 'foe', 'draw', 'foe', 'draw', '']);
});
test('이상한 분신은 버려요', async () => A.deepEqual(await ev(() => { const s = duelSnap(slot()); return [null, 3, 'x', [], {}, { ...s, cls: 'x' }, { ...s, cls: '__proto__' }, { ...s, v: 2 }].map(duelClean); }), Array(8).fill(null)));
test('넘친 값은 잘라요', async () => {
  const r = await ev(() => { const s = duelSnap(slot()); return [duelClean({ ...s, lv: 9999 }).lv, LV_MAX, duelClean({ ...s, job: 'nope' }).job, Object.keys(duelClean({ ...s, eq: 5, load: null, skl: 'x', dye: 7 }).load).length]; });
  A.deepEqual(r, [40, 40, '', 4]);
});
const full = () => { const s = slot(); s.lv = 40; s.job = 'heavy'; for (const k of GSLOTS) { s.eq[k] = makeGear(40, 3, 'aren', k); s.eq[k].en = 15; } for (const m in CH.moves) if (CH.moves[m].skill && !CH.moves[m].airSk) s.skl[m] = { lv: 5, pc: 99 }; };
test('등록 → 정리해도 그대로, 서버 한도 안', async () => {
  const [a, b, n, k] = await ev(f => { eval('(' + f + ')()'); const a = duelSnap(slot()); return [a, duelClean(JSON.parse(JSON.stringify(a))), JSON.stringify(a).length, Object.keys(a.eq).length]; }, full.toString());
  A.deepEqual(b, a); A.equal(k, 7); A.ok(n < 3500, 'size ' + n);
});
test('등록한 자료에 이름 · 골드 · 가방이 없어요', async () => A.deepEqual((await ev(() => Object.keys(duelSnap(slot())))).sort(), ['cls', 'dye', 'eq', 'job', 'load', 'lv', 'skl', 'v']));
test('상대 능력치 계산이 내 캐릭터를 안 바꿔요', async () => {
  const [a, b, S] = await ev(() => { const t = () => JSON.stringify([SAVE, SK, CFG.player, CH.id, Object.keys(MOVES).map(k => MOVES[k].dmg)]), a = t(), S = DUEL_NPC.map(q => duelStats(q.f)); return [a, t(), S.map(s => ({ hp: s.hp, atk: s.atk, def: s.def, n: Object.keys(s.moves).length, sk: Object.keys(s.sk).length }))]; });
  A.equal(a, b); for (const s of S) { A.ok(s.hp > 0 && s.atk >= 1 && s.def <= 1 && s.def > 0 && s.n > 8 && s.sk === 4, JSON.stringify(s)); }
});
test('좋은 장비는 더 세지만 절반만', async () => {
  const r = await ev(f => { eval('(' + f + ')()'); const a = duelStats(duelSnap(slot())), full = atkMul(); return [a.atk, 1 + (full - 1) / 2, a.def, defMul()]; }, full.toString());
  A.ok(Math.abs(r[0] - r[1]) < 1e-9); A.ok(Math.abs(r[2] - (1 + r[3]) / 2) < 1e-9);
});
test('연습 분신 셋', async () => { A.deepEqual(await ev(() => DUEL_NPC.map(q => [q.f.cls, q.f.lv, !!q.f.job, !!duelClean(q.f)])), [['aren', 10, false, true], ['mujin', 20, true, true], ['serin', 30, true, true]]); A.deepEqual(g.errs, []); });
