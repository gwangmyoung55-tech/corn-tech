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
/* ── 검토에서 나온 것 ── */
test('첫 판에서 끊겨 끝난 뒤 한 판 더: 상대가 안 굳고 체력도 바로 맞아요', async () => {
  const p = await go({ delay: 100 }), r = await p.ev(() => { const P = PAIR; fight(0); P.step(300); P.b.eval('liveHide(true)'); P.step(3); P.hide = 1; P.step(1000); P.hide = undefined; P.b.eval('liveHide(false)'); over(); const res = st().map(s => s.res); P.step(80); P.a.eval('liveAgain()'); P.step(20); P.b.eval('liveAgain()');
    fight(0); P.b.eval("keys.add('left')"); P.step(50); P.b.eval("keys.clear(); G.p.hp = CFG.player.hp / 2"); P.step(40); return { res, bx: P.b.eval('G.p.x'), ax: P.a.eval('G.duel.e.x'), hp: st()[0].foe }; });
  A.deepEqual(r.res, ['me', 'foe']); A.ok(Math.abs(r.bx - r.ax) < 5, JSON.stringify(r)); A.ok(Math.abs(r.hp - .5) < .02, JSON.stringify(r));
});
for (const [n, f] of [['가림 · 돌아옴이 한꺼번에 와도', "liveHide(true); liveHide(false)"], ['손님 혼자만 조용하다고 느껴도', 'G.duel.live.sAt -= 4000']]) for (const k of [0, 1]) test(`${n} 그 판을 다시 해요 (${k ? '손님' : '방장'})`, async () => {
  const p = await go({ delay: 60 }), r = await p.ev(([f, k]) => { const P = PAIR; fight(0); P.step(60); P.W[k].eval(f); P.step(20); const again = P.till(() => P.W.every(w => w.eval("G.duel.ph === 'fight' && G.duel.t > 57")), 6000); P.step(1100); return { again, s: st() }; }, [f, k]); A.ok(r.again, JSON.stringify(r)); A.deepEqual(r.s.map(q => q.mode), ['play', 'play']);
});
for (const [n, f] of [['창을 닫아도', "lnSend({ k: 'bye' }, true)"], ['화면을 꺼도', 'liveHide(true)'], ['방에서 나가도', "lnSend({ k: 'over', r: 1 }, true)"]]) test(`이미 2:0으로 이긴 사람이 ${n} 승패가 안 바뀌어요`, async () => {
  const p = await go(), r = await p.ev(f => { const P = PAIR; down(0); fight(1); down(0); P.till(() => P.W.every(w => w.eval("G.duel.ph === 'end' && G.duel.L.length === 2")), 4000); P.b.eval(f); P.step(200); return [st()[0].res, P.a.eval('SAVE.duel.live || 0')]; }, f); A.deepEqual(r, ['foe', 0]);
});
test('끊기면 방 서버에 상대가 있는지 물어봐요', async () => {
  const p = await go(), r = await p.ev(() => { const P = PAIR, sent = []; P.a.__sent = []; P.a.eval('LN.ws.send = s => { __sent.push(s); LN.pongAt = lnNow(); }'); P.cut = true; P.step(620); const n = P.a.__sent.filter(s => s.includes('"foe"')).length; P.a.eval("lnHall({ k: 'away' })"); P.b.eval('LN.in = false'); over(); return [n, ...st().map(s => s.res)]; }); A.ok(r[0] >= 1 && r[0] < 6, 'n ' + r[0]); A.deepEqual(r.slice(1), ['me', 'foe']);
});
for (const m of ['{ k: "err", e: "down" }', '{ k: "err", e: "slow" }', '{ k: "err", e: "wait" }', '{ k: "list", rooms: [] }', '{ k: "room", no: "1234", host: true, foe: null }']) test(`싸움이 잘 이어져 있으면 방 서버가 이상해도 계속돼요: ${m}`, async () => {
  const p = await go(), r = await p.ev(m => { PAIR.a.eval(`lnHall(${m})`); PAIR.step(120); return [st().map(s => s.mode + s.ph), PAIR.a.eval('[LN.ph, !!LN.foe, LN.host]')]; }, m); A.deepEqual(r, [['playfight', 'playfight'], ['on', true, true]]);
});
test('옛 쓰러짐 알림은 다시 하는 판에서 안 세요', async () => { const p = await go(), r = await p.ev(() => { const q = PAIR.b.eval('G.duel.live.ep'); PAIR.a.eval('liveHide(true); liveHide(false)'); PAIR.till(() => PAIR.a.eval(`G.duel.live.ep !== ${q}`), 3000); PAIR.a.lnGot(JSON.stringify({ k: 'down', q, t: 1 })); PAIR.step(120); return st().map(s => s.L); }); A.deepEqual(r, ['', '']); });
test('화면이 꺼진 채 시작해도 가린 걸로 세요 · 안 가렸는데 돌아왔다고 하면 무시해요', async () => {
  const p = await go(), r = await p.ev(() => { const P = PAIR; P.b.eval('G.duel.live.hideAt = 0; __now += 20000; liveHide(false)'); const gone = !!P.b.eval('G.duel.live.gone'); P.b.eval("Object.defineProperty(document, 'hidden', { value: true, configurable: true })"); return [gone, P.b.eval('liveNew().hideAt > 0')]; }); A.deepEqual(r, [false, true]);
});
test('P를 두 번 누르면 기권 · 한 번은 그대로', async () => {
  const p = await go(), r = await p.ev(() => { const P = PAIR; P.full = true; P.a.eval("pressed.add('pause')"); P.step(10); const one = P.a.eval('scene + G.mode'); P.a.eval("pressed.add('pause')"); P.step(5); const two = P.a.eval('scene'); P.step(30); return [one, two, P.b.eval('G.duel.res')]; }); A.deepEqual(r, ['gameplay', 'town', 'me']);
});
