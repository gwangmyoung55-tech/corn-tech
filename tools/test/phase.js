// 7-2 보스 단계 패턴: 70% · 30%에서 단계가 바뀌고 새 패턴이 나오는지, 플레이어가 맞는지
const { chromium } = require('playwright'); const fs = require('fs');
const src = fs.readFileSync('/home/user/dungeon-breaker/index.html', 'utf8').replace('</body>', '<script>window.__d={get G(){return G},newGame,makeEnemy};</script></body>');
fs.writeFileSync('/home/user/dungeon-breaker/_fuzz.html', src);
const OUT = '/tmp/db-test/phase/'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  await pg.goto('file:///home/user/dungeon-breaker/_fuzz.html'); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload(); await pg.waitForTimeout(800); await pg.focus('#game');
  const k = pg.keyboard, W = ms => pg.waitForTimeout(ms), ev = (f, a) => pg.evaluate(f, a);
  await k.press('Enter'); await W(300);
  const bosses = [['boss', 0], ['rockking', 1], ['darkknight', 2]];
  for (const [bt, dg] of bosses) {
    await ev(dg => { TOWN.dg = dg; TOWN.diff = 0; __d.newGame(); }, dg); await W(500);
    await ev(bt => { const G = __d.G, p = G.p; G.waveBanner = 0; G.enemies = []; G.room.cleared = false; p.x = 300; p.y = 400; const e = __d.makeEnemy(bt, 700, 400); e.state = 'idle'; e.summoned = true; G.enemies.push(e);
      window.__L = { states: {}, hurt: 0, msgs: [] }; let lastHp = p.hp;
      clearInterval(window.__iv); window.__iv = setInterval(() => { const G = __d.G, e = G.enemies.find(x => x.t === bt); if (!e) return; const L = window.__L;
        L.states[e.state] = (L.states[e.state] || 0) + 1; if (G.p.hp < lastHp) L.hurt++; G.p.hp = 9999; lastHp = 9999; G.p.inv = 0;
        if (G.msgT > 0 && !L.msgs.includes(G.msg)) L.msgs.push(G.msg); }, 50); }, bt);
    for (const [frac, tag] of [[.69, 'p2'], [.29, 'p3']]) {
      await ev(([bt, frac]) => { const e = __d.G.enemies.find(x => x.t === bt); e.hp = Math.round(e.maxHp * frac); e.atkCd = 0; }, [bt, frac]);
      // 플레이어는 가끔 줄을 바꾸며 서 있는다
      for (let i = 0; i < 40; i++) {
        await W(250);
        if (i % 8 === 3) await ev(() => { const p = __d.G.p; p.y = 330 + Math.random() * 120; if (Math.abs(p.x - __d.G.enemies[0].x) < 150) p.x = __d.G.enemies[0].x < 600 ? 900 : 300; });
        if (i === 6 || i === 14) await pg.screenshot({ path: OUT + `${bt}_${tag}_${i}.png` });
      }
      const L = await ev(([bt]) => { const e = __d.G.enemies.find(x => x.t === bt); return { phase: e.phase, hpPct: Math.round(e.hp / e.maxHp * 100), ...window.__L }; }, [bt]);
      console.log(bt, tag, JSON.stringify(L));
      await ev(() => { window.__L.states = {}; window.__L.hurt = 0; });
    }
  }
  console.log('ERRORS', errs); await b.close();
})();
