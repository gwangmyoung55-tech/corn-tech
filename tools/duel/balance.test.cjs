// 균형: 키를 누르는 봇이 같은 레벨 분신과 싸워요 (첫 판만). 판 길이와 봇 승률이 한쪽으로 쏠리지 않아야 해요
const test = require('node:test'), A = require('node:assert/strict'), { open } = require('./harness.cjs');
const N = 20, SET = [['aren', ''], ['aren', 'heavy'], ['mujin', 'shade'], ['mujin', 'frenzy'], ['serin', 'bow'], ['serin', 'xbow']];
test('판 길이 중앙값 20~45초 · 봇 승률 30~70%', async () => {
  const g = await open(), R = await g.pg.evaluate(([N, SET, K]) => { const out = []; Object.assign(DF, K);
    for (let s = 0; s < N * SET.length; s++) {
      const [c, j] = SET[s % SET.length], [mc, mj] = SET[Math.floor(s / SET.length) % SET.length]; useChar(mc); Object.assign(slot(), { lv: 30, job: mj }); refreshMoves(); __seed(1000 + s * 77);
      duelStart({ id: 'x', nick: 'x', f: duelNpc(c, 30, j, 1) }); let n = 0;
      for (let i = 0; i < 4200 && !G.duel.L.length; i++) {
        const p = G.p, e = G.duel.e, dx = e.x - p.x, dy = e.y - p.y, far = mc === 'serin' ? 300 : 70; keys.clear(); pressed.clear();
        if (i % 6 === 0) { if (Math.abs(dy) > 14) keys.add(dy > 0 ? 'down' : 'up'); if (Math.abs(dx) > far || Math.sign(dx) !== p.face) keys.add(dx > 0 ? 'right' : 'left'); else if (Math.abs(dy) <= 14) { keys.clear(); pressed.add(Math.random() < .3 ? 'ASDF'[Math.floor(Math.random() * 4)] : 'atk'); } if (e.state === 'move' && Math.random() < .06) pressed.add('dodge'); window.__k = [...keys]; } else for (const k of __k) keys.add(k);
        step(1 / 60); if (G.duel.ph === 'fight') n++;
      }
      keys.clear(); out.push([n / 60, G.duel.L[0], c + j, mc + mj]);
    } return out; }, [N, SET, JSON.parse(process.env.DFK || '{}')]);
  const T = R.map(r => r[0]).sort((a, b) => a - b), med = T[T.length >> 1], win = L => L.filter(r => r[1] === 'me').length / L.length;
  console.log(`중앙값 ${med.toFixed(1)}초 (${T[Math.floor(T.length * .1)].toFixed(0)}~${T[Math.floor(T.length * .9)].toFixed(0)}) · 봇 승률 ${(win(R) * 100).toFixed(0)}% · 상대별 ${SET.map(q => q.join('') + ' ' + (win(R.filter(r => r[2] === q.join(''))) * 100).toFixed(0)).join(', ')} · 나 ${SET.map(q => q.join('') + ' ' + (win(R.filter(r => r[3] === q.join(''))) * 100).toFixed(0)).join(', ')}`);
  const errs = g.errs.slice(); await g.close(); A.deepEqual(errs, []); A.ok(med >= 20 && med <= 45, '중앙값 ' + med); A.ok(win(R) >= .3 && win(R) <= .7, '승률 ' + win(R));
});
