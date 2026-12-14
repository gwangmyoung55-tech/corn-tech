// 9-1 용암 심연: 방마다 불러오기 · 용암 화상 · 적이 용암에 데는지 · 분출 · 용암 폭탄 · 사냥개 불자국 · 화염 군주 단계 패턴
const { chromium } = require('playwright'); const fs = require('fs');
const src = fs.readFileSync('/home/user/dungeon-breaker/index.html', 'utf8').replace('</body>', '<script>window.__d={get G(){return G},newGame,makeEnemy,enterRoom};</script></body>');
fs.writeFileSync('/home/user/dungeon-breaker/_fuzz.html', src);
const OUT = '/tmp/db-test/lava/'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  await pg.goto('file:///home/user/dungeon-breaker/_fuzz.html'); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload(); await pg.waitForTimeout(800); await pg.focus('#game');
  const k = pg.keyboard, W = ms => pg.waitForTimeout(ms), ev = (f, a) => pg.evaluate(f, a);
  await k.press('Enter'); await W(300);
  const dg = await ev(() => DUNGEONS.findIndex(D => D.id === 'lava'));
  await ev(dg => { TOWN.dg = dg; TOWN.diff = 0; __d.newGame(); }, dg); await W(600);
  // 1) 용암 위에 서기: 화상으로 HP가 줄지만 1 밑으로는 안 내려가요
  const burn = await ev(async () => { const G = __d.G, p = G.p; G.waveBanner = 0; G.enemies = []; const q = G.lava[0]; p.x = (q.x0 + q.x1) / 2; p.y = (q.y0 + q.y1) / 2; p.hp = 30; p.inv = 0;
    await new Promise(r => setTimeout(r, 2500)); return { hp: p.hp, burnT: +(p.burnT || 0).toFixed(2) }; });
  console.log('burn', JSON.stringify(burn));
  await pg.screenshot({ path: OUT + 'l1_burn.png' });
  // 2) 불 속성 아닌 적(고블린)은 용암에 데고, 불꽃 고블린은 멀쩡
  const ehurt = await ev(async () => { const G = __d.G, p = G.p; p.hp = 9999; p.x = 100; p.y = 330; const q = G.lava[0], x = (q.x0 + q.x1) / 2, y = (q.y0 + q.y1) / 2;
    const a = __d.makeEnemy('gob', x, y), c = __d.makeEnemy('flamegob', x + 20, y); for (const e of [a, c]) { e.state = 'hurt'; e.stunT = 9; e.st = 0; } G.enemies = [a, c];
    await new Promise(r => setTimeout(r, 1600)); return { gob: a.hp + '/' + a.maxHp, flamegob: c.hp + '/' + c.maxHp }; });
  console.log('enemy lava', JSON.stringify(ehurt));
  // 3) 방마다 돌며 적과 싸우는 척: 분출 · 용암 폭탄 · 사냥개 불자국이 생기는지
  const seen = { erupt: 0, magma: 0, fire: 0, spots: 0, hurt: 0 };
  for (const rid of ['l2', 'l3', 'l4', 'l5']) {
    await ev(rid => { const G = __d.G; __d.enterRoom(G.rooms.find(r => r.id === rid), 'R'); G.waveBanner = 0; G.p.hp = 9999; }, rid);
    for (let i = 0; i < 24; i++) {
      await W(250);
      const s = await ev(() => { const G = __d.G, p = G.p, r = {}; for (const z of G.zones) r[z.kind] = 1; p.hp = 9999; if (Math.random() < .3) { p.y = 330 + Math.random() * 120; p.x = 200 + Math.random() * 900; } return { k: r, spots: G.lava.filter(q => q.r).length }; });
      for (const kk of ['erupt', 'magma', 'fire']) seen[kk] += s.k[kk] || 0; seen.spots = Math.max(seen.spots, s.spots);
      if (i === 12) await pg.screenshot({ path: OUT + rid + '.png' });
    }
  }
  console.log('rooms', JSON.stringify(seen));
  // 4) 화염 군주: 단계 패턴
  await ev(() => { const G = __d.G; __d.enterRoom(G.rooms.find(r => r.boss), 'R'); });
  await ev(() => { const G = __d.G, p = G.p; G.waveBanner = 0; G.enemies = []; G.room.cleared = false; p.x = 300; p.y = 400; const e = __d.makeEnemy('flamelord', 700, 400); e.state = 'idle'; e.summoned = true; G.enemies.push(e);
    window.__L = { states: {}, hurt: 0, msgs: [] }; let lastHp = p.hp;
    clearInterval(window.__iv); window.__iv = setInterval(() => { const G = __d.G, e = G.enemies.find(x => x.t === 'flamelord'); if (!e) return; const L = window.__L;
      L.states[e.state] = (L.states[e.state] || 0) + 1; if (G.p.hp < lastHp) L.hurt++; G.p.hp = 9999; lastHp = 9999; G.p.inv = 0;
      if (G.msgT > 0 && !L.msgs.includes(G.msg)) L.msgs.push(G.msg); }, 50); });
  for (const [frac, tag] of [[.69, 'p2'], [.29, 'p3']]) {
    await ev(frac => { const e = __d.G.enemies.find(x => x.t === 'flamelord'); e.hp = Math.round(e.maxHp * frac); e.atkCd = 0; }, frac);
    for (let i = 0; i < 40; i++) {
      await W(250);
      if (i % 8 === 3) await ev(() => { const p = __d.G.p, e = __d.G.enemies[0]; p.y = 330 + Math.random() * 120; if (Math.abs(p.x - e.x) < 150) p.x = e.x < 600 ? 900 : 300; });
      if (i === 4 || i === 6) await pg.screenshot({ path: OUT + `boss_${tag}_${i}.png` });
    }
    const L = await ev(() => { const e = __d.G.enemies.find(x => x.t === 'flamelord'); return { phase: e.phase, ...window.__L }; });
    console.log('flamelord', tag, JSON.stringify(L));
    await ev(() => { window.__L.states = {}; window.__L.hurt = 0; });
  }
  console.log('ERRORS', errs); await b.close();
})();
