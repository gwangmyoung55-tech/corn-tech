// 장비를 낀 싸움: 한두 방에 끝나지 않아야 해요. 봇이 같은 장비의 분신 · 연습 분신과 첫 판을 싸워요
const test = require('node:test'), A = require('node:assert/strict'), { open } = require('./harness.cjs');
const SET = [['aren', 'wind'], ['mujin', 'frenzy'], ['serin', 'bow']], ROW = [[10, 1, 0, 1, 1], [20, 2, 3, 2, 1], [30, 3, 7, 3, 1], [40, 3, 10, 5, 1], [40, 3, 10, 5, 0]];   // Lv · 등급 · 강화 · 스킬 · 상대도 같은 장비인가 (0이면 연습 분신)
for (const row of ROW) test(`Lv${row[0]} 등급${row[1]} +${row[2]} ${row[4] ? '같은 장비끼리' : '연습 분신 상대로'}`, async () => {
  const g = await open(), R = await g.pg.evaluate(([[lv, r, en, sk, same], SET]) => { const out = [];
    const wear = (c, j) => { const s = SAVE.slots.find(q => q.cls === c) || (useChar(c), slot()); s.lv = lv; s.job = lv >= 20 ? j : ''; s.eq = {}; for (const k of GSLOTS) s.eq[k] = { ...makeGear(lv, r, c, k), en }; for (const id in s.skl) s.skl[id].lv = sk; return s; };
    for (let n = 0; n < 18; n++) { const [mc, mj] = SET[n % 3], [fc, fj] = SET[Math.floor(n / 3) % 3]; __seed(500 + n * 31); useChar(fc); const f = duelClean(JSON.parse(JSON.stringify(duelSnap(wear(fc, fj))))); useChar(mc); wear(mc, mj); refreshMoves();
      duelStart(same ? { id: 'x', nick: 'x', f } : DUEL_NPC[Math.floor(n / 3) % 3]); let t = 0, big = 0, me = 0;
      for (let i = 0; i < 4200 && !G.duel.L.length; i++) { const p = G.p, e = G.duel.e, dx = e.x - p.x, dy = e.y - p.y, far = mc === 'serin' ? 300 : 70; pressed.clear(); p.awk = 0; e.awk = 0; if (i % 6 === 0) { keys.clear(); if (Math.abs(dy) > 14) keys.add(dy > 0 ? 'down' : 'up'); if (Math.abs(dx) > far || Math.sign(dx) !== p.face) keys.add(dx > 0 ? 'right' : 'left'); else pressed.add(Math.random() < .5 ? 'ASDF'[Math.floor(Math.random() * 4)] : 'atk'); }
        const a = e.hp, b = p.hp; step(1 / 60); if (G.duel.ph !== 'ready') { t++; big = Math.max(big, (a - e.hp) / e.maxHp); me = Math.max(me, (b - p.hp) / CFG.player.hp); } }
      keys.clear(); out.push([t / 60, big, me, G.duel.L[0]]); } return out; }, [row, SET]);
  await g.close(); const T = R.map(q => q[0]).sort((a, b) => a - b), mx = i => Math.max(...R.map(q => q[i]));
  console.log(`Lv${row[0]} +${row[2]} ${row[4] ? '같음' : '연습'}: 중앙값 ${T[9].toFixed(1)}초 · 가장 짧은 판 ${T[0].toFixed(1)}초 · 한 번에 ${(mx(1) * 100).toFixed(0)}% / ${(mx(2) * 100).toFixed(0)}% · 이긴 판 ${R.filter(q => q[3] === 'me').length}/18`);
  A.ok(mx(1) <= .23 && mx(2) <= .23, '한 번에 너무 많이'); A.ok(T[0] >= 5, '가장 짧은 판 ' + T[0]); if (row[4]) A.ok(T[9] >= 15 && T[9] <= 45, '중앙값 ' + T[9]);
});
