// 판 진행 · 끊김 · 다시 하기
const test = require('node:test'), A = require('node:assert/strict'), { pair } = require('./harness.cjs');
const open = [], errs = []; test.afterEach(async () => { for (const p of open.splice(0)) { errs.push(...p.errs); await p.close(); } });
const go = async (o = {}) => { const p = await pair({ fa: { cls: 'aren', lv: 20 }, fb: { cls: 'mujin', lv: 20 }, ...o }); open.push(p); await p.ev(() => {
  const P = PAIR; window.st = () => P.W.map(w => w.eval("({ L: G.duel.L.join(), ph: G.duel.ph, mode: G.mode, res: G.duel.res, hp: G.p.hp / CFG.player.hp, foe: G.duel.e.hp / G.duel.e.maxHp })"));
  window.down = k => P.W[k].eval("G.p.hp = 0; G.p.state = 'down'; G.p.st = 0"); window.fight = n => P.till(() => P.W.every(w => w.eval(`G.duel.ph === 'fight' && G.duel.L.length === ${n}`)), 9000); window.over = () => P.till(() => P.W.every(w => w.eval("G.mode === 'clear'")), 20000);
}); return p; };
const mir = { me: 'foe', foe: 'me', draw: 'draw', void: 'void' }, same = s => A.equal(s[0].L.split(',').map(x => mir[x]).join(), s[1].L, JSON.stringify(s));

test('판정: 쓰러짐이 먼저, 그다음 체력 비율', async () => { const p = await go(); A.deepEqual(await p.ev(() => PAIR.a.eval('[[1, 0, 0, .1], [0, 1, .1, 0], [1, 1, 0, 0], [0, 0, .5, .505], [0, 0, .5, .4], [0, 0, .2, .4]].map(a => liveRound(...a))')), ['b', 'a', 'draw', 'draw', 'a', 'b']); });
for (const delay of [0, 50, 200]) test(`쓰러지면 두 화면 결과가 같고 2승이면 끝나요 (늦음 ${delay})`, async () => {
  const p = await go({ delay, jitter: delay / 5, loss: .05 }); const r = await p.ev(() => { down(1); if (!fight(1)) return st(); const one = st(); down(0); fight(2); down(1); over(); return [one, st()]; });
  same(r[0]); A.equal(r[0][0].L, 'me'); A.deepEqual(r[0].map(s => [s.hp, Math.round(s.foe * 100)]), [[1, 100], [1, 100]]); same(r[1]); A.equal(r[1][0].L, 'me,foe,me'); A.deepEqual(r[1].map(s => s.res), ['me', 'foe']);
});
for (const delay of [0, 50, 200]) test(`0.2초 안에 둘 다 쓰러지면 비기고, 더 벌어지면 먼저 쓰러진 쪽이 져요 (늦음 ${delay})`, async () => {
  const p = await go({ delay }); const r = await p.ev(() => { down(0); PAIR.step(6); down(1); fight(1); const a = st(); down(1); PAIR.step(24); if (PAIR.b.eval("G.duel.ph === 'fight'")) down(0); fight(2); return [a, st()]; }); same(r[0]); A.equal(r[0][0].L, 'draw'); same(r[1]); A.equal(r[1][0].L, 'draw,me');
});
test('시간 끝: 체력 비율로, 1%p 안이면 비겨요', async () => {
  const p = await go({ delay: 60, jitter: 20 }); const r = await p.ev(() => { const T = (a, b) => { PAIR.a.eval(`G.p.hp = CFG.player.hp * ${a}; G.duel.t = .3`); PAIR.b.eval(`G.p.hp = CFG.player.hp * ${b}; G.duel.t = .3`); }; T(.5, .505); fight(1); const a = st(); T(.3, .6); fight(2); return [a, st()]; }); same(r[0]); same(r[1]); A.equal(r[1][0].L, 'draw,foe');
});
test('시계는 맞아서 멈칫한 만큼 어긋나지 않아요', async () => { const p = await go(); const r = await p.ev(() => { for (let i = 0; i < 600; i++) { if (i % 8 === 0) PAIR.a.eval('G.hitstop = .1'); PAIR.step(); } return PAIR.W.map(w => w.eval('G.duel.t')); }); A.ok(Math.abs(r[0] - r[1]) < .3, r.join()); });
test('8초 끊겼다 돌아오면 그 판을 체력 가득으로 다시 · 앞 판 결과는 그대로', async () => {
  const p = await go(); const r = await p.ev(() => { down(1); fight(1); PAIR.a.eval('G.p.hp *= .5'); PAIR.step(10); PAIR.cut = true; PAIR.step(240); const mid = st(); PAIR.step(240); PAIR.cut = false; const ok = fight(1); PAIR.step(12); return [mid, ok, st(), PAIR.W.map(w => w.eval('G.duel.t'))]; });
  A.deepEqual(r[0].map(s => s.ph), ['lost', 'lost']); A.equal(r[1], true); same(r[2]); A.equal(r[2][0].L, 'me'); A.deepEqual(r[2].map(s => s.hp), [1, 1]); A.ok(r[3][0] > 58, r[3].join());
});
test('판 결과를 못 받고 끊겨도 돌아오면 맞춰져요', async () => { const p = await go(); const r = await p.ev(() => { down(1); PAIR.till(() => PAIR.a.eval("G.duel.L.length === 1")); PAIR.net.length = 0; PAIR.cut = true; PAIR.step(300); PAIR.cut = false; const ok = fight(1); return [ok, st()]; }); A.equal(r[0], true); same(r[1]); A.equal(r[1][0].L, 'me'); });
test('화면을 가리면 바로 멈추고, 15초 안에 돌아오면 다시', async () => {
  const p = await go(); const r = await p.ev(() => { PAIR.b.eval('liveHide(true)'); PAIR.step(3); PAIR.hide = 1; PAIR.step(20); const a = PAIR.a.eval('G.duel.ph'); PAIR.step(480); PAIR.hide = undefined; PAIR.b.eval('liveHide(false)'); return [a, fight(0), PAIR.W.map(w => w.eval('G.duel.live.cut.join()'))]; }); A.equal(r[0], 'lost'); A.equal(r[1], true); A.equal(r[2][0], '0,1');
});
test('15초가 넘으면 남은 쪽이 이기고, 나간 쪽도 돌아와서 졌다고 봐요', async () => {
  const p = await go(); const r = await p.ev(() => { PAIR.b.eval('liveHide(true)'); PAIR.step(3); PAIR.hide = 1; PAIR.step(16 * 60); const a = st()[0]; PAIR.hide = undefined; PAIR.b.eval('liveHide(false)'); over(); return [a, st()]; }); A.deepEqual([r[0].mode, r[0].res], ['clear', 'me']); A.deepEqual(r[1].map(s => s.res), ['me', 'foe']);
});
test('인터넷이 끊긴 쪽이 져요 · 누구 탓인지 모르면 무효', async () => {
  const f = (a, b) => { PAIR.cut = true; if (a) { PAIR.a.eval('LN.away = true'); PAIR.b.eval('LN.in = false'); } over(); return st().map(s => s.res); }; const p = await go(), q = await go(); A.deepEqual(await p.ev(`(${f})(true)`), ['me', 'foe']); A.deepEqual(await q.ev(`(${f})(false)`), ['void', 'void']);
});
test('한 사람이 세 번째 끊기면 바로 져요', async () => {
  const p = await go(); const r = await p.ev(() => { const one = () => { PAIR.b.eval('liveHide(true)'); PAIR.step(10); PAIR.b.eval('liveHide(false)'); }; one(); const a = fight(0); one(); const b = fight(0); one(); over(); return [a, b, st().map(s => s.res)]; }); A.deepEqual(r, [true, true, ['me', 'foe']]);
});
test('상대가 나가면 바로 이겨요', async () => { const p = await go(); const r = await p.ev(() => { PAIR.b.eval('liveLeave()'); PAIR.step(30); return PAIR.a.eval('[G.mode, G.duel.res]'); }); A.deepEqual(r, ['clear', 'me']); });
test('이기면 실시간 승리만 1 늘고 승점 · 칭호는 그대로', async () => {
  const p = await go(); const r = await p.ev(() => { const s = () => PAIR.W.map(w => w.eval('({ live: SAVE.duel.live || 0, win: SAVE.duel.win, pend: SAVE.duel.pend.length })')), a = s(); down(1); fight(1); down(1); over(); return [a, s(), PAIR.a.eval("cleanDuel({ live: 7 }).live + ',' + cleanDuel({ live: 'x' }).live")]; }); A.deepEqual(r, [[{ live: 0, win: 0, pend: 0 }, { live: 0, win: 0, pend: 0 }], [{ live: 1, win: 0, pend: 0 }, { live: 0, win: 0, pend: 0 }], '7,0']);
});
test('둘 다 한 판 더면 같은 방에서 다시 · 한쪽만이면 기다려요', async () => {
  const p = await go(); const r = await p.ev(() => { down(1); fight(1); down(1); over(); PAIR.step(70); PAIR.b.eval("pressed.add('restart')"); PAIR.step(30); const a = st().map(s => s.mode); PAIR.a.eval("pressed.add('restart')"); const ok = fight(0); return [a, ok, st().map(s => s.L)]; }); A.deepEqual(r, [['clear', 'clear'], true, ['', '']]);
});
test('싸우는 중에는 멈춤 · 느린 화면 · 다시 하기가 안 먹고, 설정 창을 열어도 계속 맞아요', async () => {
  const p = await go(); const r = await p.ev(() => { PAIR.full = true; PAIR.step(5); const b = PAIR.b; b.eval("pressed.add('pause'); pressed.add('slow')"); PAIR.step(3); const a = b.eval('[paused, slowMo]'); b.eval("pressed.add('restart')"); PAIR.step(3); b.eval('hasFocus = false'); const t = b.eval('G.duel.t'); PAIR.step(60); const t2 = b.eval('G.duel.t'); b.eval('openOpt()'); PAIR.a.eval("liveHitOut(G.duel.e, { stun: .2, kb: 0 }, 80, 1)"); const x = b.eval('G.p.hp'); PAIR.step(20); return [a, b.eval("[G.duel.ph, OPT_OPEN]"), t - t2 > .9, b.eval('G.p.hp') < x]; }); A.deepEqual(r, [[false, false], ['fight', true], true, true]);
});
test('오류가 없어요', () => A.deepEqual(errs, []));
