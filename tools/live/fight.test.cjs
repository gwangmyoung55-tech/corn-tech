// 두 화면에서 서로 움직이고 때리기 (가짜 시계 · 가짜 인터넷)
const test = require('node:test'), A = require('node:assert/strict'), { pair } = require('./harness.cjs');
const LV = { cls: 'aren', lv: 20 }, open = [], errs = []; test.afterEach(async () => { for (const p of open.splice(0)) { errs.push(...p.errs); await p.close(); } });
const go = async o => { const p = await pair({ fa: LV, fb: LV, ...o }); open.push(p); await p.ev(() => {
  const P = PAIR; window.near = (d = 50) => { P.b.eval(`Object.assign(G.p, { x: RW / 2 + ${d / 2}, y: DOOR_Y, face: -1 })`); P.a.eval(`Object.assign(G.p, { x: RW / 2 - ${d / 2}, y: DOOR_Y, face: 1 })`); P.step(20); };
  window.hp = () => ({ aMine: P.a.eval('G.p.hp / CFG.player.hp'), bMine: P.b.eval('G.p.hp / CFG.player.hp'), aFoe: P.a.eval('G.duel.e.hp / G.duel.e.maxHp'), bFoe: P.b.eval('G.duel.e.hp / G.duel.e.maxHp') }); window.hit = (o = {}) => P.a.eval(`liveHitOut(G.duel.e, ${JSON.stringify({ dmg: 1, stun: .3, kb: 100, stop: 0, ...o })}, ${o.amt || 60}, 1)`);
}); return p; };
const close = (a, b, e = .005) => A.ok(Math.abs(a - b) <= e, `${a} ≈ ${b}`);

test('시작: 한 무대에서 마주 보고, 두 사람이 셈한 체력이 같아요 (장비가 달라도)', async () => {
  const p = await go({ fa: { cls: 'aren', lv: 40 }, fb: { cls: 'serin', lv: 12, job: 'bow' } });
  const r = await p.ev(() => PAIR.W.map(w => w.eval('[G.p.x, G.duel.e.x, CFG.player.hp, G.duel.e.maxHp, G.p.face]'))); A.equal(r[0][2], r[1][3]); A.equal(r[0][3], r[1][2]); close(r[0][0], r[1][1], 1); close(r[0][1], r[1][0], 1); A.ok(r[0][0] < r[1][0]); A.deepEqual([r[0][4], r[1][4]], [1, -1]);
});
test('내가 걸으면 상대 화면의 내가 0.3초 안에 같은 자리', async () => {
  const p = await go({ jitter: 20, loss: .1 }); const r = await p.ev(() => { const P = PAIR; P.a.eval("keys.add('right'); keys.add('up')"); P.step(40); P.a.eval('keys.clear()'); P.step(18); return [P.a.eval('[G.p.x, G.p.y]'), P.b.eval('[G.duel.e.x, G.duel.e.y]')]; });
  close(r[0][0], r[1][0], 12); close(r[0][1], r[1][1], 12); A.ok(r[0][0] > 400);
});
test('걷는 동안 뚝뚝 끊기지 않아요', async () => {
  const p = await go({ jitter: 30, loss: .1 }); const d = await p.ev(() => { const P = PAIR, L = []; P.a.eval("keys.add('right')"); P.step(20); let x = P.b.eval('G.duel.e.x'); for (let i = 0; i < 40; i++) { P.step(); const n = P.b.eval('G.duel.e.x'); L.push(n - x); x = n; } return L; });
  A.ok(Math.min(...d) > -1.5, 'min ' + Math.min(...d)); A.ok(Math.max(...d) < 14, 'max ' + Math.max(...d));
});
test('기술을 쓰면 상대 화면도 같은 줄 · 칸', async () => {
  const p = await go({}); const r = await p.ev(() => { const P = PAIR, mine = new Set(), seen = new Set(); P.a.eval("keys.add('atk'); pressed.add('atk'); p0 = 0"); for (let i = 0; i < 50; i++) { P.step(); if (i === 2) P.a.eval('keys.clear()'); mine.add(P.a.eval("heroFrame(G.p, 0).slice(0, 2).join()")); seen.add(P.b.eval('duelFrame(G.duel.e, 0).slice(0, 2).join()')); } return [[...mine].filter(s => s.startsWith('atk')), [...seen]]; });
  A.ok(r[0].length >= 2, JSON.stringify(r)); for (const f of r[0]) A.ok(r[1].includes(f), f + ' ← ' + r[1]);
});
test('때리면 두 화면의 체력이 같고, 답이 오기 전에는 상대 막대가 안 줄어요', async () => {
  const p = await go({}); const r = await p.ev(() => { near(); hit(); const now = hp(); PAIR.step(20); return [now, hp(), PAIR.b.eval('G.p.state')]; });
  A.equal(r[0].aFoe, 1); A.ok(r[1].bMine < 1); close(r[1].aFoe, r[1].bMine); A.equal(r[1].aMine, 1);
});
test('진짜 평타도 닿으면 상대가 깎여요', async () => {
  const p = await go({}); const r = await p.ev(() => { near(50); for (let i = 0; i < 90; i++) { if (i % 12 === 0) PAIR.a.eval("pressed.add('atk')"); PAIR.step(); } PAIR.step(20); return hp(); }); A.ok(r.bMine < 1, JSON.stringify(r)); close(r.aFoe, r.bMine);
});
test('구르는 중이면 안 깎이고 때린 쪽에 회피, 흘려내기는 막음', async () => {
  const p = await go({}); const r = await p.ev(() => { near(); const nums = () => PAIR.a.eval('G.nums.map(n => n.v)'); PAIR.b.eval('startDodge(); G.p.st = 0'); hit(); PAIR.step(12); const a = [hp().bMine, nums()]; PAIR.step(90); near(); PAIR.b.eval("G.p.inv = 0; G.p.state = 'idle'; for (const id in MOVES) if (MOVES[id].parry) { G.p.state = 'move'; G.p.move = id; G.p.mt = 0; break; } G.p.iframe = true; G.p.parried = false; __p = G.p.move"); PAIR.b.eval('window.__i = setInterval(() => {}, 1e9)'); PAIR.b.liveHitIn({ i: 99, dmg: 60, dir: -1, lift: 0, kb: 0, stun: .3, far: 0, awk: 0 }); PAIR.step(8); return [a, hp().bMine, nums(), PAIR.b.eval('__p')]; });
  A.equal(r[0][0], 1); A.ok(r[0][1].includes('회피'), r[0][1]); if (r[3]) { A.equal(r[1], 1); A.ok(r[2].includes('막음'), String(r[2])); }
});
test('띄우면 떠 있는 동안 더 맞고, 떨어져 누우면 안 맞아요', async () => {
  const p = await go({}); const r = await p.ev(() => { near(); hit({ lift: 500 }); PAIR.step(14); const up = PAIR.b.eval('[G.p.state, G.p.z > 0]'), h1 = hp().bMine; hit(); PAIR.step(8); const h2 = hp().bMine; const fell = PAIR.till(P => P.b.eval("G.p.state === 'down' && G.p.z <= 0"), 3000), h3 = hp().bMine; PAIR.b.liveHitIn({ i: 98, dmg: 60, dir: 1, lift: 0, kb: 0, stun: .3, far: 0, awk: 0 }); return [up, h1, h2, fell, h3, hp().bMine, PAIR.b.eval("G.p.airHit")]; });
  A.deepEqual(r[0], ['hurt', true]); A.ok(r[2] < r[1]); A.equal(r[3], true); A.equal(r[4], r[5]); A.equal(r[6], false);
});
test('연속으로 맞는 것은 2초까지, 1초에 20%까지', async () => {
  const p = await go({}); const r = await p.ev(() => { near(); let max = 0, run = 0, h = [1]; for (let i = 0; i < 300; i++) { if (i % 6 === 0) hit({ amt: 500, stun: .5, kb: 0 }); PAIR.step(); run = PAIR.b.eval("G.p.state === 'hurt'") ? run + 1 : 0; max = Math.max(max, run); h.push(hp().bMine); } let d = 0; for (let i = 60; i < h.length; i++) d = Math.max(d, h[i - 60] - h[i]); return [max / 60, d]; });
  A.ok(r[0] <= 2.1 && r[0] > 1.5, 'lock ' + r[0]); A.ok(r[1] <= .23, 'burst ' + r[1]);
});
test('이상한 피해 · 모르는 그림이 와도 안 멈추고 한도 안', async () => {
  const p = await go({}); const r = await p.ev(() => { near(); const s = o => PAIR.b.lnGot(JSON.stringify(o)), H = { k: 'h', i: 1, dmg: 60, dir: 1, lift: 0, kb: 0, stun: .3, far: 0, awk: 0 }; for (const o of [{ dmg: 1e9 }, { dmg: -5 }, { kb: 1e9, lift: 1e9, stun: 1e9 }, { awk: 1, dmg: 1e9 }, { awk: 1, dmg: 1e9 }, { dmg: 'x' }]) { s({ ...H, ...o }); PAIR.step(2); }
    const S = JSON.parse(PAIR.a.eval('JSON.stringify(liveState())')); for (const o of [{ fr: [[0, 'nope', 0, 1]] }, { fr: [[0, 'idle', 999, 1]] }, { fr: [[0, 'constructor', 0, 1]] }, { x: 1e9, y: -1e9, z: 1e9 }, { mv: '__proto__' }, { hp: 5 }, { fr: 5 }]) { s({ ...S, n: S.n + 50, t: S.t + 900, ...o }); PAIR.step(4); PAIR.W[1].eval('acc = -1'); PAIR.b.__frame(); } return [hp().bMine, PAIR.b.eval('[G.duel.e.x, G.duel.e.y, G.duel.e.hp <= G.duel.e.maxHp, RW]')]; });
  A.ok(r[0] >= 1 - .2 - .35 - .02, 'hp ' + r[0]); A.ok(r[1][0] >= 0 && r[1][0] <= r[1][3]); A.ok(r[1][2]);
});
test('오류가 없어요', () => A.deepEqual(errs, []));
