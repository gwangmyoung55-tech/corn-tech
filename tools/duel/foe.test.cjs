const test = require('node:test'), A = require('node:assert/strict'), { open } = require('./harness.cjs');
let g; test.before(async () => { g = await open(); await g.pg.evaluate(() => {
  // 그리지 않고 규칙만 빠르게 돌려요
  window.run = (n, f) => { for (let i = 0; i < n && G.mode === 'play'; i++) { if (f && f(i) === false) return i; step(1 / 60); pressed.clear(); } };
  window.fight = (foe, off) => { duelStart(foe); G.duel.foeOff = off; run(200, () => G.duel.ph !== 'fight'); };
  window.npc = (c, j, lv = 30) => ({ id: 'x', nick: '시험', f: duelNpc(c, lv, j, 3) });
  window.foeAt = (dx, o = {}) => { const e = G.duel.e; Object.assign(e, { x: G.p.x + dx, y: G.p.y, state: 'idle', move: null, mp: 100, awk: 0 }, o); return e; };
}); });
test.after(() => g.close());
const ev = (f, a) => g.pg.evaluate(f, a);
test('생각: 멀면 다가오고 닿으면 때려요', async () => {
  const r = await ev(() => { fight(npc('aren', ''), true); let e = foeAt(500); const far = duelThink(e, G.p, () => .99); e = foeAt(60); return [far, duelThink(e, G.p, () => .99), duelThink(e, G.p, () => 0)]; });
  A.equal(r[0].go[0], -1); A.equal(r[0].act, ''); A.equal(r[1].act, 'atk1'); A.ok('ASDF'.includes(r[2].act) && r[2].act, r[2].act);
});
test('생각: 쿨타임 · MP가 없으면 스킬을 안 골라요', async () => A.deepEqual(await ev(() => { const e = foeAt(60, { mp: 0 }), a = duelThink(e, G.p, () => 0).act; e.mp = 100; for (const k of SKEYS) e.cds[k] = 3; const b = duelThink(e, G.p, () => 0).act; for (const k of SKEYS) e.cds[k] = 0; return [a, b]; }), ['atk1', 'atk1']));
test('생각: 궁수는 붙으면 물러나요', async () => { const r = await ev(() => { fight(npc('serin', ''), true); const e = foeAt(80); for (const k of SKEYS) e.cds[k] = 3; return duelThink(e, G.p, () => .99); }); A.equal(r.go[0], 1); });
test('화살을 쏟아부어도 걸어서 다가갈 수 있어요 (궁수 · 석궁)', async () => {
  for (const j of ['bow', 'xbow']) { const r = await ev(j => { __seed(2); fight(npc('serin', j)); foeAt(400); let near = 0; run(1500, i => { const p = G.p, e = G.duel.e, dx = e.x - p.x; p.hp = CFG.player.hp; keys.clear(); if (Math.abs(dx) > 60) keys.add(dx > 0 ? 'right' : 'left'); if (Math.abs(e.y - p.y) > 14) keys.add(e.y > p.y ? 'down' : 'up'); if (Math.abs(dx) < 80 && ['idle', 'walk', 'run'].includes(p.state)) near++; }); keys.clear(); return near / 60; }, j); A.ok(r > 2, `${j} 붙어 있던 시간 ${r}`); }
});
test('화살은 1.2초에 한 번만 멈칫하게 하고 피해는 매번 줘요', async () => {
  const r = await ev(() => { fight(npc('serin', ''), true); foeAt(400); const p = G.p; let hits = 0, stag = 0; run(66, i => { if (i % 10 === 0) { p.inv = 0; const h = p.hp; p.state = 'idle'; hurtPlayer(5, 1, false); if (p.hp < h) hits++; if (p.state === 'hurt') stag++; } }); return [hits, stag]; }); A.deepEqual(r, [7, 1]);
});
for (const [c, j] of [['aren', ''], ['aren', 'wind'], ['aren', 'heavy'], ['mujin', ''], ['mujin', 'shade'], ['mujin', 'frenzy'], ['serin', ''], ['serin', 'bow'], ['serin', 'xbow']])
  test(`${c} ${j || '전직 전'}: 10초 안에 때리고 여러 기술을 써요`, async () => {
    const r = await ev(([c, j]) => { __seed(7); fight(npc(c, j)); const h = G.p.hp, mv = new Set(); let hit = -1; run(1500, i => { if (G.duel.ph !== 'fight') return false; if (G.duel.e.state === 'move') mv.add(G.duel.e.move); if (hit < 0 && G.p.hp < h) hit = i; if (hit >= 0) G.p.hp = h; }); return [hit, [...mv]]; }, [c, j]);
    A.ok(r[0] >= 0 && r[0] < 600, 'hit ' + r[0]); A.ok(r[1].length >= 4, r[1].join());
  });
test('화살은 투사체로 나가고 백스텝으로 피해요', async () => {
  const r = await ev(() => { fight(npc('serin', ''), true); const go = dodge => { const e = foeAt(300, { face: -1 }), h = G.p.hp; G.projs = []; G.p.state = 'idle'; G.p.inv = 0; G.p.dodgeCd = 0; G.p.face = 1; duelMove(e, 'atk1'); let own = ''; run(60, () => { const q = G.projs.find(q => q.own === 'e'); if (q) { own = 'e'; if (dodge && Math.abs(q.x - G.p.x) < 70 && G.p.state === 'idle') startDodge(); } }); return [own, h - G.p.hp > 0]; }; return [go(false), go(true)]; });
  A.deepEqual(r, [['e', true], ['e', false]]);
});
test('석궁 분신도 탄창을 다 쓰면 장전하느라 멈춰요', async () => {
  const r = await ev(() => { __seed(3); fight(npc('serin', 'xbow')); foeAt(300); const T = [], e = G.duel.e; let i = 0; run(1200, n => { i = n; for (const k of SKEYS) e.cds[k] = 9; G.p.hp = CFG.player.hp; G.p.x = 500; e.x = 800; G.p.y = e.y; for (const q of G.projs) if (q.duel && !q.seen) { q.seen = 1; T.push(n); } }); let c = 1, max = 1, gap = 0; for (let k = 1; k < T.length; k++) { const d = T[k] - T[k - 1]; gap = Math.max(gap, d); if (d < XB_RELOAD * 60) c++; else c = 1; max = Math.max(max, c); } return [max, gap / 60, XB_AMMO, XB_RELOAD]; });
  A.ok(r[0] <= r[2], r.join()); A.ok(r[1] >= r[3], r.join());
});
test('분신도 2초 넘게 계속 맞지 않아요', async () => {
  const r = await ev(() => { fight(npc('aren', ''), true); const e = foeAt(40); let t = -1; run(400, i => { e.hp = e.maxHp; if (e.inv > 0) { t = i; return false; } if (i % 8 === 0) hitEnemy(e, { ...MOVES.atk1, stun: .3, kb: 0 }, 1); G.hitstop = 0; }); return [t / 60, e.state]; });
  A.ok(r[0] > 1.8 && r[0] < 2.3, 't ' + r[0]);
});
test('주인공도 2초 넘게 계속 맞지 않아요', async () => {
  const r = await ev(() => { fight(npc('aren', ''), true); foeAt(400); const p = G.p; p.state = 'idle'; p.inv = 0; let t = -1; run(400, i => { p.hp = CFG.player.hp; if (p.inv > 0) { t = i; return false; } if (i % 8 === 0) { CUR_E = G.duel.e; hurtPlayer(5, 1, false); CUR_E = null; } G.hitstop = 0; }); return [t / 60, p.state]; });
  A.ok(r[0] > 1.8 && r[0] < 2.3, 't ' + r[0]); A.equal(r[1], 'down');
});
test('상대 각성기: 예고 뒤 한 번, 뛰면 피하고 경기에 한 번', async () => {
  const go = jump => ev(jump => { fight(npc('mujin', ''), true); const p = G.p, e = foeAt(300); e.awk = 100; e.hp = e.maxHp * .5; const h = p.hp, a = duelThink(e, p, () => .5).act; duelAwk(e); let t = -1; run(120, i => { if (jump && Math.abs(G.duel.e.st - .75) < .01 && p.z <= 0) { p.state = 'jump'; p.vz = CFG.player.jumpV; p.st = 0; } if (t < 0 && p.hp < h) t = i; }); e.awk = 100; e.state = 'idle'; return [a, t, (h - p.hp) / CFG.player.hp, duelThink(e, p, () => .5).act]; }, jump);
  const a = await go(false), b = await go(true); A.equal(a[0], 'awk'); A.ok(a[1] >= 50, 't ' + a[1]); A.ok(a[2] > .1 && a[2] <= .35, a[2]); A.notEqual(a[3], 'awk'); A.equal(b[2], 0);
});
test('방어가 높으면 덜 아파요 · 장비 차이는 절반만', async () => {
  const r = await ev(() => { const s = slot(), dmg = () => { fight(npc('aren', ''), true); return duelRaw(100) * MON.dmg * defMul(); }; const a = dmg(); s.eq.body = { ...makeGear(40, 3, 'aren', 'body'), b: 30 }; const b = dmg(), d = defMul(); s.eq = {}; return [a, b, d]; });
  A.ok(Math.abs(r[1] / r[0] - (1 + r[2]) / 2) < 1e-6, r.join());
});
test('그림: 모든 동작을 오류 없이 그려요', async () => {
  for (const [c, j] of [['aren', 'heavy'], ['mujin', 'frenzy'], ['serin', 'xbow']]) await ev(([c, j]) => { duelStart(npc(c, j)); __step(500); G.duel.e.hp = 0; __step(300); G.p.hp = 0; __step(300); }, [c, j]); A.deepEqual(g.errs, []);
});
test('신화 효과를 하나씩 껴도 결투가 멈추지 않아요', async () => {
  const r = await ev(() => { const bad = [], s = slot(), keep = s.eq; for (const m in MYTH_ALL) { s.eq = { wpn: { ...makeGear(20, 3, s.cls, 'wpn'), m } }; try { __seed(9); fight(npc('aren', '')); foeAt(60); const t0 = G.duel.t; run(500, i => { G.p.hp = CFG.player.hp; G.duel.e.hp = G.duel.e.maxHp; if (i % 20 === 0) { keys.clear(); pressed.add(i % 60 ? 'atk' : 'S'); } }); if (G.duel.t >= t0 - 3) bad.push(m + ' 멈춤'); } catch (e) { bad.push(m + ' ' + e.message); } } s.eq = keep; return bad; }); A.deepEqual(r, []);
});
