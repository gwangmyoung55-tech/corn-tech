// 모든 기술이 두 화면에서 같이 보이고 같은 체력이 되는지 (가짜 시계 · 가짜 인터넷)
const test = require('node:test'), A = require('node:assert/strict'), { pair } = require('./harness.cjs'), SHOT = process.env.SHOT;
const open = [], errs = []; test.afterEach(async () => { for (const p of open.splice(0)) { errs.push(...p.errs); await p.close(); } });
const go = async (o = {}) => { const p = await pair({ fa: { cls: 'aren', lv: 20 }, fb: { cls: 'aren', lv: 20 }, ...o }); open.push(p); await p.ev(() => {
  const P = PAIR; window.near = (d = 60) => { P.b.eval(`Object.assign(G.p, { x: RW / 2 + ${d / 2}, y: DOOR_Y, z: 0, face: -1, state: 'idle', st: 0, move: null, inv: 0, airHit: false, hp: CFG.player.hp, lockT: 0 }); G.duel.took = { me: [], foe: [] }`); P.a.eval(`Object.assign(G.p, { x: RW / 2 - ${d / 2}, y: DOOR_Y, z: 0, face: 1, state: 'idle', st: 0, move: null, mp: 999, hp: CFG.player.hp, inv: 0 }); for (const k in G.p.cds) G.p.cds[k] = 0; G.duel.t = 60`); P.b.eval('G.duel.t = 60'); P.step(20); };
  window.gap = () => Math.abs(P.a.eval('G.duel.e.hp / G.duel.e.maxHp') - P.b.eval('G.p.hp / CFG.player.hp')); window.ghosts = () => P.b.eval('G.duel.live.gh ? LF_L.reduce((n, k) => n + G.duel.live.gh[k].length, 0) : 0'); window.mine = () => P.a.eval("LF_L.reduce((n, k) => n + (G[k] || []).filter(q => q.own !== 'e').length, 0)");
}); return p; };
// 한 갈래의 기술을 모두 하나씩: 새 효과가 있었는지 · 상대 화면에 보였는지 · 체력이 같은지
const runAll = p => p.ev(() => {
  const P = PAIR, out = [], ids = P.a.eval("Object.keys(MOVES).filter(k => MOVES[k].skill || k === 'atk1')");
  for (const id of ids) {
    near(70); P.till(() => !mine() && !ghosts(), 6000); near(70); let my = 0, seen = 0, hit = false; P.a.eval(`G.p.state = 'idle'; G.p.tpHit = new Set(); startMove('${id}')`);
    for (let i = 0; i < 80; i++) { P.step(); my = Math.max(my, mine()); seen = Math.max(seen, ghosts()); if (i % 8 === 3) for (const w of P.W) w.eval('acc = -1; __frame()'); }
    P.step(30); P.till(() => gap() < .006, 2500); out.push({ id, my, seen, gap: gap(), bad: P.W.map(w => w.eval('G.duel.live.lfBad || 0')) });
  } return out;
});
const KITS = [['aren', ''], ['aren', 0], ['aren', 1], ['mujin', ''], ['mujin', 0], ['mujin', 1], ['serin', ''], ['serin', 0], ['serin', 1]], BR = { aren: ['wind', 'heavy'], mujin: ['shade', 'frenzy'], serin: ['bow', 'xbow'] };
for (const [cls, j] of KITS) { const job = j === '' ? '' : BR[cls][j]; test(`${cls} ${job || '기본'}: 모든 기술이 상대 화면에도 보이고 체력이 같아요`, async () => {
  const p = await go({ fa: { cls, lv: 40, job } }), R = await runAll(p); A.ok(R.length >= 5, '기술 ' + R.length);
  A.deepEqual(R.filter(q => q.my > 0 && !q.seen).map(q => q.id), [], '안 보인 기술'); A.deepEqual(R.filter(q => q.gap > .006).map(q => [q.id, q.gap]), []); A.deepEqual(R.filter(q => q.bad[0] + q.bad[1]).map(q => q.id), [], '그리다 버린 효과'); A.deepEqual(p.errs, []);
}); }
for (const [cls, j] of KITS) { const job = j === '' ? '' : BR[cls][j]; test(`${cls} ${job || '기본'} 각성기: 0.9초 예고 뒤에 맞고 최대 체력 35%까지, 싸움은 안 멈춰요`, async () => {
  const p = await go({ fa: { cls, lv: 60, job } }), r = await p.ev(() => {
    const P = PAIR; near(120); P.b.eval("keys.add('left')"); P.step(12); P.a.eval('G.p.awk = 100; tryAwk()'); const h0 = P.b.eval('G.p.hp / CFG.player.hp'), x0 = P.a.eval('G.duel.e.x'); let warn = null, hit = null, low = 1, seen = 0, moved = 0;
    for (let i = 0; i < 190; i++) { P.step(); const [st, h] = P.b.eval('[G.duel.e.state, G.p.hp / CFG.player.hp]'); if (warn === null && st === 'awk') warn = i; if (hit === null && h < h0 - 1e-6) hit = i; low = Math.min(low, h); seen = Math.max(seen, ghosts()); if (i === 30) moved = Math.abs(P.a.eval('G.duel.e.x') - x0); if (i % 9 === 4) for (const w of P.W) w.eval('acc = -1; __frame()'); }
    P.b.eval('keys.clear()'); P.step(20); return { warn, hit, lost: h0 - low, seen, moved, gap: gap(), bad: P.b.eval('G.duel.live.lfBad || 0'), awk: P.a.eval('G.duel.awkMe') };
  });
  A.ok(r.awk); A.ok(r.warn !== null && r.hit !== null, JSON.stringify(r)); A.ok((r.hit - r.warn) / 60 >= .85, `예고 ${(r.hit - r.warn) / 60}`); A.ok(r.lost > .05 && r.lost <= .352, 'lost ' + r.lost); A.ok(r.seen > 0); A.ok(r.moved > 10, '멈춤 ' + r.moved); A.ok(r.gap < .006, 'gap ' + r.gap); A.equal(r.bad, 0); A.deepEqual(p.errs, []);
}); }
test('묶기 · 느려짐 · 끌기 · 독이 맞는 쪽에 걸려요', async () => {
  const p = await go(), r = await p.ev(() => { const P = PAIR, o = {}, m = s => `hitEnemy(G.duel.e, { dmg: 5, kb: 0, stun: .05, stop: 0, skill: true, ${s} }, 1, 1)`;
    near(80); P.a.eval(m('rootHit: 1')); P.step(14); o.root = P.b.eval('G.p.lvRoot'); const x = P.b.eval('G.p.x'); P.b.eval("keys.add('right')"); P.step(24); o.held = P.b.eval('G.p.x') - x; P.step(80); o.free = P.b.eval('G.p.x') - x; P.b.eval('keys.clear()');
    near(80); P.a.eval(m('') + '; G.duel.e.slowT = 1.5'); P.step(14); o.slow = P.b.eval('G.p.chillT');
    near(200); const x1 = P.b.eval('G.p.x'); P.a.eval(m('') + '; G.duel.e.x -= 90'); P.step(16); o.pull = P.b.eval('G.p.x') - x1; o.same = Math.abs(P.b.eval('G.p.x') - P.a.eval('G.duel.e.x'));
    near(80); P.a.eval(m('poison: { n: 3, dur: 3, dmg: 4 }')); P.step(14); const h = P.b.eval('G.p.hp'); P.step(100); o.poison = h - P.b.eval('G.p.hp'); o.gap = gap(); return o; });
  A.ok(r.root > .3, JSON.stringify(r)); A.ok(Math.abs(r.held) < 4, JSON.stringify(r)); A.ok(r.free > 40, JSON.stringify(r)); A.ok(r.slow > .5); A.ok(r.pull < -70 && r.pull > -120, 'pull ' + r.pull); A.ok(r.same < 6, 'same ' + r.same); A.ok(r.poison > 0); A.ok(r.gap < .006);
});
test('피하면 아무것도 안 걸려요', async () => {
  const p = await go(), r = await p.ev(() => { const P = PAIR; near(80); P.b.eval('G.p.inv = 1'); const x = P.b.eval('G.p.x'); P.a.eval("hitEnemy(G.duel.e, { dmg: 5, kb: 0, stun: .05, stop: 0, skill: true, rootHit: 1, poison: { n: 3, dur: 3, dmg: 4 } }, 1, 1); G.duel.e.slowT = 1.5; G.duel.e.x -= 90"); P.step(110); return P.b.eval('[G.p.lvRoot || 0, G.p.chillT || 0, G.p.x, G.p.hp / CFG.player.hp]').concat(x, P.a.eval('[G.duel.e.poisN || 0, G.duel.e.root || 0]')); });
  A.deepEqual([r[0], r[1], r[3], r[5], r[6]], [0, 0, 1, 0, 0]); A.ok(Math.abs(r[2] - r[4]) < 2);
});
for (const cls of ['aren', 'mujin', 'serin']) test(`${cls} 잡기: 붙잡힌 쪽이 끌려가고 던져져요 · 피하는 중이면 풀려요`, async () => {
  const p = await go({ fa: { cls, lv: 20 } }), r = await p.ev(() => { const P = PAIR; near(36); P.a.eval('startGrab(G.p, G.duel.e)'); P.step(12); const st = P.b.eval('G.p.state'); let hp = 1; for (let i = 0; i < 90; i++) { P.step(); hp = Math.min(hp, P.b.eval('G.p.hp / CFG.player.hp')); } const g = gap(); P.step(90);
    near(36); P.b.eval('G.p.inv = 2'); P.a.eval('startGrab(G.p, G.duel.e)'); P.step(20); return { st, hp, g, free: P.a.eval('G.p.state'), foe: P.b.eval('G.p.hp / CFG.player.hp') }; });
  A.equal(r.st, 'hurt'); A.ok(r.hp < 1, 'hp ' + r.hp); A.ok(r.g < .006); A.notEqual(r.free, 'grab'); A.equal(r.foe, 1); A.deepEqual(p.errs, []);
});
test('신화 힘을 하나씩 끼고 마구 눌러도 오류 0 · 체력 같음', async () => {
  for (const cls of ['aren', 'mujin', 'serin']) { const p = await go({ fa: { cls, lv: 60, job: BR[cls][0] }, fb: { cls, lv: 60, job: BR[cls][1] } }), r = await p.ev(() => {
    const P = PAIR, my = P.a.eval("Object.keys(MYTH_ALL).filter(k => ['all', CH.id].includes(MYTH_ALL[k].ch))"), out = []; let s = 5; const rnd = n => (s = (s * 1103515245 + 12345) >>> 0, (s >>> 8) % n);
    for (const m of my) { for (const w of P.W) w.eval(`G.gs = { ...gearStats(slot()), myth: '${m}' }`); near(70); for (let i = 0; i < 100; i++) { for (const w of P.W) { if (i % 6 === 0) w.eval(`keys.clear(); keys.add('${['left', 'right', 'up', 'atk'][rnd(4)]}'); pressed.add('${['atk', 'A', 'S', 'D', 'F', 'jump', 'dodge', 'atk'][rnd(8)]}'); G.p.mp = 999`); if (i % 25 === 3) w.eval('acc = -1; __frame()'); } P.step(); } for (const w of P.W) w.eval('keys.clear()'); P.step(25); P.till(() => gap() < .006, 3000); out.push([m, gap(), P.W.reduce((n, w) => n + w.eval('G.duel.live.lfBad || 0'), 0)]); }
    return out; });
  A.ok(r.length >= 6, 'n ' + r.length); A.deepEqual(r.filter(q => q[1] > .006 || q[2]), []); A.deepEqual(p.errs, []); }
});
test('이상한 효과 · 1초에 500개를 보내도 안 멈추고 120개까지만', async () => {
  const p = await go(), r = await p.ev(() => { const P = PAIR, bad = [{ k: 'x' }, { k: 'x', n: 5, u: 0, d: {} }, { k: 'x', n: [[0, 1, { x: null, kind: '__proto__' }], [99, 2, {}], [0, 'a', 3], null], u: [[1]], d: ['x'] }, { k: 'x', n: [[6, 3, { k: 'debris', n: 1e9, dur: 1e9, t: 0 }], [7, 4, { k: 'debris', n: 1e9, dur: 1, t: 0, x: 400, y: 300, pow: 1e9 }]], u: [], d: [] }, { k: 'e', i: 0, rt: 1e9, sl: 1e9, px: 1e9, py: 1e9, gr: 0, no: 0, q: 0 }];
    near(300); const x = P.b.eval('G.p.x'); for (const m of bad) P.b.lnGot(JSON.stringify(m)); P.step(2); const px = Math.abs(P.b.eval('G.p.x') - x), rt = P.b.eval('G.p.lvRoot || 0'); let id = 1000, most = 0; const t = Date.now();
    for (let i = 0; i < 60; i++) { for (let j = 0; j < 9; j++) P.b.lnGot(JSON.stringify({ k: 'x', n: Array.from({ length: 10 }, () => [0, ++id, { kind: 'swave', own: 'p', x: 400, y: 300, z: 40, vx: 1, life: 5 }]), u: [], d: [] })); P.step(); most = Math.max(most, ghosts()); if (i % 10 === 0) P.b.eval('acc = -1; __frame()'); } return { most, px, rt, ms: Date.now() - t }; });
  A.ok(r.most > 50 && r.most <= 120, 'most ' + r.most); A.ok(r.px <= 262, 'px ' + r.px); A.ok(r.rt <= 1.2); A.ok(r.ms < 20000, 'ms ' + r.ms); A.deepEqual(p.errs, []);
});
test('다음 판에는 지난 판 효과가 안 남아요', async () => {
  const p = await go({ fa: { cls: 'serin', lv: 20 } }), n = await p.ev(() => { const P = PAIR; near(300); P.a.eval("startMove('atk1')"); P.till(() => ghosts() > 0, 1500); const a = ghosts(); for (const w of P.W) w.eval('duelReset()'); return [a, ghosts()]; }); A.ok(n[0] > 0); A.equal(n[1], 0);
});
test('게임 오류가 없어요', () => A.deepEqual(errs, []));
