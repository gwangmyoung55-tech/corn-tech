// 세 캐릭터로 아무 키나 마구 눌러 오래 돌리면서 이상한 상태를 찾는다
const { chromium } = require('playwright'); const fs = require('fs');
const src = fs.readFileSync('/home/user/dungeon-breaker/index.html', 'utf8')
  .replace('</body>', '<script>window.__d={get G(){return G},get scene(){return scene},CFG,finish,get MOVES(){return MOVES}};</script></body>');
fs.writeFileSync('/home/user/dungeon-breaker/_fuzz.html', src);
const SECS = +process.argv[2] || 60, DG = +process.argv[3] || 0;
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; pg.on('pageerror', e => errs.push('pageerror ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
  pg.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  await pg.goto('file:///home/user/dungeon-breaker/_fuzz.html'); await pg.waitForTimeout(800); await pg.focus('#game');
  const k = pg.keyboard;
  const KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyZ', 'KeyX', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'Space', 'KeyV', 'KeyV'];
  const issues = new Map(); const note = (s) => issues.set(s, (issues.get(s) || 0) + 1);
  for (let c = 0; c < 3; c++) {
    await pg.evaluate(() => { try { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); } catch (e) {} });
    if (c > 0) { await k.press('KeyP'); await pg.waitForTimeout(80); await k.press('KeyC'); await pg.waitForTimeout(200); }
    if (c === 0) { await pg.reload(); await pg.waitForTimeout(800); await pg.focus('#game'); }
    await pg.evaluate(c => { sel = c; }, c);
    await k.press('Enter'); await pg.waitForTimeout(300); await pg.evaluate(c => { const sl = slot(); const st = SET_KEYS[c]; GSLOTS.forEach((s, i) => { const g = makeGear(8, i < 4 ? 4 : 3, CH.id, s); if (i < 4) g.set = st; sl.eq[s] = g; }); for (const u of UNIQ_KEYS) if (!sl.eq.acc.u2) {} }, c); await pg.mouse.click(752, 95); await pg.waitForTimeout(100); await k.press('Enter'); await pg.waitForTimeout(400);
    if (DG) { await pg.evaluate(dg => { TOWN.dg = dg; newGame(); }, DG); await pg.waitForTimeout(300); }
    await pg.evaluate(() => { G.gs.ux = [...UNIQ_KEYS]; G.gs.sets = { gale: 4, wall: 4, chain: 4 }; }); const t0 = Date.now(); const held = new Set(); let lastState = '', sameT = 0, deaths = 0, rooms = new Set(), clears = 0;
    while (Date.now() - t0 < SECS * 1000) {
      // 무작위 입력: 방향키는 누르고 있기, 나머지는 톡톡
      const key = KEYS[Math.floor(Math.random() * KEYS.length)];
      if (key.startsWith('Arrow')) { if (held.has(key)) { await k.up(key); held.delete(key); } else { await k.down(key); held.add(key); } }
      else if (key === 'KeyD' && Math.random() < .3) { await k.down(key); await pg.waitForTimeout(400 + Math.random() * 900); await k.up(key); }
      else await k.press(key);
      await pg.waitForTimeout(30 + Math.random() * 120);
      const s = await pg.evaluate(() => {
        const G = __d.G; if (!G || !G.p) return { scene: __d.scene };
        const p = G.p, bad = [];
        const num = (v, n) => { if (typeof v !== 'number' || !isFinite(v)) bad.push(n + '=' + v); };
        num(p.x, 'p.x'); num(p.y, 'p.y'); num(p.z, 'p.z'); num(p.hp, 'p.hp'); num(p.mp, 'p.mp');
        if (p.y < __d.CFG.floorTop - 1 || p.y > __d.CFG.floorBot + 1) bad.push('p.y out ' + p.y.toFixed(1));
        if (p.x < -5 || p.x > G.room.w + 5) bad.push('p.x out ' + p.x.toFixed(1));
        if (p.z < -0.5) bad.push('p.z<0');
        if (p.state === 'move' && (!p.move || !__d.MOVES[p.move])) bad.push('move without move');
        if (p.mp < -0.01) bad.push('mp<0');
        for (const e of G.enemies) { num(e.x, 'e.x'); num(e.y, 'e.y'); num(e.z, 'e.z'); num(e.hp, 'e.hp'); if (e.x < -40 || e.x > G.room.w + 40) bad.push('e.x out ' + e.t); if (e.z < -0.5) bad.push('e.z<0 ' + e.t); }
        if (G.projs.length > 200) bad.push('projs ' + G.projs.length); if (G.parts.length > 600) bad.push('parts ' + G.parts.length);
        if (G.stuck && G.stuck.length > 100) bad.push('stuck ' + G.stuck.length);
        return { scene: __d.scene, mode: G.mode, st: p.state, move: p.move, stT: p.st, room: G.room.id, cleared: G.room.cleared, hp: p.hp, bad, n: G.enemies.length };
      });
      for (const x of (s.bad || [])) note(x);
      if (s.mode === 'play' && s.st === lastState && s.st !== 'idle' && s.st !== 'walk' && s.stT > 4) note('state stuck ' + s.st + ' ' + (s.move || '') + ' ' + s.stT.toFixed(1));
      lastState = s.st; if (s.room) rooms.add(s.room);
      if (s.mode === 'over') { deaths++; await k.press('KeyR'); await pg.waitForTimeout(300); }
      if (s.mode === 'clear') { clears++; await k.press('KeyR'); await pg.waitForTimeout(300); }
      // 방 진행: 적이 남으면 가끔 체력을 낮춰 빨리 치우기
      if (Math.random() < .03) await pg.evaluate(() => { if (!__d.G) return; for (const e of __d.G.enemies) e.hp = Math.min(e.hp, 5); __d.G.p.hp = Math.max(__d.G.p.hp, 60); });
      if (s.cleared && Math.random() < .2) { for (const h of held) await k.up(h); held.clear(); await k.down('ArrowRight'); await pg.waitForTimeout(700); await k.up('ArrowRight'); }
    }
    for (const h of held) await k.up(h);
    console.log(`char ${c}: rooms ${[...rooms].join(',')} deaths ${deaths} clears ${clears}`);
  }
  console.log('ISSUES:'); for (const [s, n] of [...issues].sort((a, b) => b[1] - a[1]).slice(0, 30)) console.log(n, s);
  console.log('ERRORS:', errs.length); [...new Set(errs)].slice(0, 15).forEach(e => console.log(e));
  await b.close();
})();
