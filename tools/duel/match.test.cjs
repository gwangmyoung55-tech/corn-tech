const test = require('node:test'), A = require('node:assert/strict'), { open } = require('./harness.cjs');
let g; test.before(async () => { g = await open(); }); test.after(() => g.close());
const ev = (f, a) => g.pg.evaluate(f, a);
const PURSE = `JSON.stringify((({gold,xp,lv,bag,box,pot,clears,best,ess,scr,dg,rsh})=>[gold,xp,lv,bag,box,pot,clears,best,ess,scr,dg,rsh,SAVE.book,SAVE.stats,SAVE.ach])(slot()))`;
// 상대는 가만히 있게 (foeOff) 하고 판 진행만 봐요
const begin = (n = 0) => ev(n => { window.__end = []; duelStart(DUEL_NPC[n], r => __end.push(r)); G.duel.foeOff = true; for (let i = 0; i < 200 && G.duel.ph !== 'fight'; i++) __step(); return G.duel.ph; }, n);
const ko = who => ev(who => { if (who !== 'me') G.duel.e.hp = 0; if (who !== 'foe') G.p.hp = 0; const n = G.duel.L.length; __step(2); const r = G.duel.L.length - n; for (let i = 0; i < 400 && G.mode === 'play' && G.duel.ph !== 'fight'; i++) __step(); return r; }, who);
const st = () => ev(() => ({ L: G.duel.L, mode: G.mode, res: G.duel.res, end: __end, hp: G.p.hp / CFG.player.hp, ehp: G.duel.e.hp / G.duel.e.maxHp }));
test('두 판을 이기면 끝나고 결과를 한 번 알려요', async () => {
  A.equal(await begin(), 'fight'); A.equal(await ko('foe'), 1); let s = await st(); A.deepEqual([s.L, s.mode, s.hp, s.ehp, s.end], [['me'], 'play', 1, 1, []]);
  await ko('foe'); s = await st(); A.deepEqual([s.L, s.mode, s.res, s.end], [['me', 'me'], 'clear', 'me', ['me']]); await g.step(200); A.equal((await st()).end.length, 1);
});
test('지면 상대 승리', async () => { await begin(); await ko('me'); await ko('foe'); await ko('me'); const s = await st(); A.deepEqual([s.L, s.res, s.end], [['me', 'foe', 'me'].map(x => x === 'me' ? 'foe' : 'me'), 'foe', ['foe']]); });
test('같은 순간 쓰러지면 비긴 판 하나', async () => { await begin(); A.equal(await ko('both'), 1); A.deepEqual((await st()).L, ['draw']); });
test('다섯 판을 모두 비기면 무승부', async () => { await begin(); for (let i = 0; i < 5; i++) await ko('both'); const s = await st(); A.deepEqual([s.L.length, s.res], [5, 'draw']); });
test('60초가 지나면 남은 체력 비율로', async () => {
  await begin(); await ev(() => { G.p.hp = CFG.player.hp * .5; G.duel.e.hp = G.duel.e.maxHp * .4; }); const t = await ev(() => G.duel.t); A.ok(t > 59 && t <= 60, 't ' + t);
  await g.step(58 * 60); A.deepEqual((await st()).L, []); await g.step(3 * 60); A.deepEqual((await st()).L, ['me']);
});
test('물약을 못 써요', async () => { await begin(); A.deepEqual(await ev(() => { G.p.hp = 100; const n = slot().pot.hp; pressed.add('Q'); pressed.add(POT.hp.key); __step(3); usePotion('hp'); return [G.p.hp, slot().pot.hp - n]; }), [100, 0]); });
test('각성기는 경기에 한 번, 다음 판에도 못 써요', async () => {
  await begin(); const go = () => ev(() => { G.p.state = 'idle'; G.p.move = null; G.p.awk = 100; G.p.z = 0; tryAwk(); return !!G.awk; });
  A.equal(await go(), true); await g.step(200); A.equal(await go(), false); await ko('foe'); A.equal(await go(), false);
});
test('각성기 피해는 최대 체력의 35%까지 (세 캐릭터)', async () => {
  for (const c of ['aren', 'mujin', 'serin']) { await ev(c => { useChar(c); slot().lv = 40; }, c); await begin(); const k = await ev(() => { const e = G.duel.e; G.p.x = 500; e.x = 600; e.y = G.p.y; G.p.awk = 100; tryAwk(); __step(260); return 1 - e.hp / e.maxHp; }); A.ok(k > .05 && k <= .3501, c + ' ' + k); }
  await ev(() => useChar('aren'));
});
test('결투는 골드 · 경험치 · 장비 · 기록을 안 바꿔요', async () => {
  await ev(() => { slot().scr = { atk: true, gain: true }; achCheck(); writeSave(); }); const a = await ev(PURSE); await begin(); await ev(() => { G.p.awk = 100; tryAwk(); __step(200); }); await ko('foe'); await ko('foe'); await g.step(90);
  await ev(() => { pressed.add('start'); __step(2); }); A.equal(await ev(() => scene), 'town'); A.equal(await ev(PURSE), a);
});
for (const [n, f] of [['P → Enter', () => { pressed.add('pause'); __step(2); pressed.add('start'); __step(2); }], ['P → C', () => { pressed.add('pause'); __step(2); pressed.add('char'); __step(2); }]])
  test(`중간에 나가면 (${n}) 결과를 안 보내고 지갑도 그대로`, async () => { const a = await ev(PURSE); await begin(); await ko('me'); await ev(f); A.notEqual(await ev(() => scene), 'game'); A.deepEqual(await ev(() => __end), []); A.equal(await ev(PURSE), a); });
test('R은 같은 상대와 처음부터', async () => { await begin(1); await ko('foe'); await ev(() => { pressed.add('restart'); __step(2); }); A.deepEqual(await ev(() => [G.duel.L, G.duel.foe.nick, __end, G.enemies.length]), [[], '무진', [], 1]); });
test('결투가 끝난 뒤 던전은 그대로', async () => {
  const r = await ev(() => { newGame(); return [!!G.duel, CFG.player.hp, Math.round(CH.stats.hp * hpMul())]; }); A.equal(r[0], false); A.equal(r[1], r[2]); A.deepEqual(g.errs, []);
});
