// 거친 인터넷에서 자동으로 누르는 두 게임이 경기를 끝까지 (늦음 · 흔들림 · 잃음)
const { describe, test } = require('node:test'), A = require('node:assert/strict'), { pair } = require('./harness.cjs');
const K = [['aren', 'wind'], ['serin', 'xbow'], ['mujin', 'shade'], ['aren', 'heavy'], ['serin', 'bow'], ['mujin', 'frenzy']];
const NET = [[50, 30, .05], [200, 100, .2], [50, 30, .2], [200, 100, .05], [50, 30, .05], [200, 100, .2]];
describe('경기 끝까지', { concurrency: 3 }, () => { NET.forEach(([delay, jitter, loss], i) => test(`씨앗 ${i + 1}: ${delay}±${jitter}ms · 잃음 ${loss * 100}% · ${K[i][1]} 대 ${K[(i + 1) % 6][1]}`, async () => {
  const f = k => ({ cls: k[0], job: k[1], lv: 40 }), p = await pair({ delay, jitter, loss, seed: i + 1, fa: f(K[i]), fb: f(K[(i + 1) % 6]) });
  try {
    const r = await p.ev(async seed => { const P = PAIR; let s = seed * 977, n = 0; const rnd = k => (s = (s * 1103515245 + 12345) >>> 0, (s >>> 8) % k), over = () => P.W.every(w => w.eval("G.mode === 'clear'"));
      for (; n < 21000 && !over(); n++) { if (n % 7 === 0) for (const w of P.W) w.eval(`{ const p = G.p, e = G.duel.e, d = Math.sign(e.x - p.x); keys.clear(); if (Math.abs(e.x - p.x) > ${40 + rnd(30)}) keys.add(d > 0 ? 'right' : 'left'); if (Math.abs(e.y - p.y) > 14) keys.add(e.y > p.y ? 'down' : 'up'); pressed.add('${['atk', 'atk', 'atk', 'A', 'S', 'D', 'F', 'awk', 'atk', 'atk', 'A', 'S', 'D', 'F', 'atk', 'atk', 'jump', 'dodge'][rnd(20)]}'); }`); P.step(); if (n % 600 === 599) await new Promise(q => setTimeout(q)); }
      for (const w of P.W) w.eval('keys.clear()'); P.step(120); return { n, over: over(), res: P.W.map(w => w.eval('G.duel.res')), L: P.W.map(w => w.eval('G.duel.L')), hp: P.W.map(w => w.eval('[G.p.hp / CFG.player.hp, G.duel.e.hp / G.duel.e.maxHp]')), mb: P.bytes / 1e6, bad: P.W.map(w => w.eval('(G.duel.live.lfBad || 0) + (G.duel.live.lfWhy || "")')) }; }, i + 1);
    if (process.env.SAY) console.log(JSON.stringify(r)); A.ok(r.over, JSON.stringify(r)); const flip = q => q === 'me' ? 'foe' : q === 'foe' ? 'me' : q; A.ok(['me', 'foe', 'draw'].includes(r.res[0]), r.res[0]); A.equal(r.res[0], flip(r.res[1])); A.deepEqual(r.L[0], r.L[1].map(flip));
    A.ok(Math.abs(r.hp[0][0] - r.hp[1][1]) < .006 && Math.abs(r.hp[0][1] - r.hp[1][0]) < .006, JSON.stringify(r.hp)); A.ok(r.mb <= 3, 'MB ' + r.mb); A.deepEqual(r.bad, ['0', '0']); A.deepEqual(p.errs, []);
  } finally { await p.close(); }
})); });
