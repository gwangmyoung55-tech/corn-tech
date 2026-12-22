// 무작위 지도 · 안개 미니맵 · 난이도별 적 수 · 정예 시험
const { chromium } = require('playwright'), fs = require('fs');
const src = fs.readFileSync('/home/user/dungeon-breaker/index.html', 'utf8');
fs.writeFileSync('/home/user/dungeon-breaker/_fuzz.html', src);
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = [], ok = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await pg.goto('file:///home/user/dungeon-breaker/_fuzz.html'); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload(); await pg.waitForTimeout(700);
  // 1) 지도 300판: 방 수 · 모두 이어짐 · 보스방은 문 하나 · 시작에서 3칸 이상 · 모양이 여러 가지
  const r = await pg.evaluate(() => {
    const out = { bad: [], shapes: new Set(), foes: {}, elites: {}, firsts: new Set() };
    for (let di = 0; di < 3; di++) for (let dg = 0; dg < DUNGEONS.length; dg++) for (let k = 0; k < 20; k++) {
      DIFF = DIFFS[di]; const D = DUNGEONS[dg], rooms = genRooms(D), at = (x, y) => rooms.find(q => q.gx === x && q.gy === y);
      if (rooms.length !== DIFF.rooms + 1) out.bad.push(`${D.id}/${DIFF.id} n=${rooms.length}`);
      const boss = rooms.find(q => q.boss), nbs = q => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => at(q.gx + a, q.gy + b)).filter(Boolean);
      if (nbs(boss).length !== 1) out.bad.push('boss doors ' + nbs(boss).length);
      const seen = new Set([rooms[0]]), Q = [[rooms[0], 0]]; let bd = -1;
      while (Q.length) { const [q, d] = Q.shift(); if (q === boss) bd = d; for (const o of nbs(q)) if (!seen.has(o)) { seen.add(o); Q.push([o, d + 1]); } }
      if (seen.size !== rooms.length) out.bad.push('unreachable'); if (bd < 3) out.bad.push('boss near ' + bd);
      if (new Set(rooms.map(q => q.gx + ',' + q.gy)).size !== rooms.length) out.bad.push('overlap');
      if (rooms.some(q => q.gx < 0 || q.gy < 0 || q.gx >= MAP_W || q.gy >= MAP_H)) out.bad.push('bounds');
      out.shapes.add(rooms.map(q => q.gx + ',' + q.gy).join(' ')); out.firsts.add(rooms[0].id);
      const fl = rooms.filter(q => !q.boss).flatMap(q => q.foes);
      out.foes[DIFF.id] = (out.foes[DIFF.id] || 0) + fl.length; out.elites[DIFF.id] = (out.elites[DIFF.id] || 0) + fl.filter(f => f[2]).length + boss.foes.filter(f => f[2]).length;
      if (fl.some(f => f[1] < 40 || f[1] > 1600)) out.bad.push('foe x');
    }
    out.shapes = out.shapes.size; out.firsts = [...out.firsts]; return out;
  });
  console.log('maps', JSON.stringify(r));
  ok(!r.bad.length, 'map ' + r.bad.slice(0, 5)); ok(r.shapes > 100, 'shapes ' + r.shapes);
  ok(r.foes.n < r.foes.h && r.foes.h < r.foes.x, 'foe counts'); ok(r.elites.n === 0 && r.elites.h > 0 && r.elites.x > r.elites.h, 'elites');
  // 2) 지옥 판에 들어가서: 정예 그리기 · 안개 미니맵 · 정예 특성 동작
  await pg.evaluate(() => { useSlot(0); const s = slot(); s.lv = 30; s.dg.forest.n.c = 1; s.dg.forest.h.c = 1; TOWN.dg = 0; TOWN.diff = 2; newGame(); });
  await pg.waitForTimeout(400);
  const st = await pg.evaluate(() => ({ n: G.rooms.length, el: G.enemies.filter(e => e.elite).map(e => e.t + ':' + e.elite.join('+') + ':' + e.maxHp) }));
  console.log('hell room1', JSON.stringify(st)); ok(st.n === 8 && st.el.length >= 1, 'hell start');
  await pg.evaluate(() => { G.waveBanner = 0; G.tipQ = []; for (const e of G.enemies) { e.x = G.p.x + 260; e.atkCd = 99; } });
  await pg.waitForTimeout(500); await pg.screenshot({ path: '/tmp/db-test/shots/rmap_elite.png' });
  // 특성 하나씩: 강철 피해 감소, 분열, 재생, 광폭
  const af = await pg.evaluate(() => {
    const o = {}, mk = a => { const e = makeElite(makeEnemy('gob', 700, 400), [a]); G.enemies.push(e); return e; };
    const m = { dmg: 100, stop: 0, kb: 0, lift: 0, stun: 0, shake: 0 }; G.gs.crit = -999;   // 치명타가 섞이면 iron 비교가 흔들려요
    let e = mk('iron'), h0 = e.hp; hitEnemy(e, m, 1); o.iron = h0 - e.hp;
    e = mk('swift'); h0 = e.hp; hitEnemy(e, m, 1); o.plain = h0 - e.hp;
    e = mk('split'); const n0 = G.enemies.length; kill(e, 1); o.split = G.enemies.length - n0;
    e = mk('regen'); e.hp = e.maxHp / 2; e.lastHit = G.playT - 5; updateElite(e, 1); o.regen = e.hp > e.maxHp / 2;
    e = mk('rage'); e.hp = e.maxHp * .4; updateElite(e, .1); o.rage = e.raged && eSpd(e) > 1;
    return o;
  });
  console.log('affix', JSON.stringify(af));
  ok(af.iron < af.plain * .8, 'iron'); ok(af.split === 2, 'split'); ok(af.regen, 'regen'); ok(af.rage, 'rage');
  // 안개: 처음엔 보스방이 지도에 안 보임 → 보스방에 들어가면 보임
  await pg.evaluate(() => { G.enemies = []; G.room.cleared = true; });
  await pg.waitForTimeout(300); await pg.screenshot({ path: '/tmp/db-test/shots/rmap_fog.png' });
  await pg.evaluate(() => { for (const r of G.rooms) if (!r.boss) { r.visited = true; r.cleared = true; } enterRoom(G.rooms.find(r => r.boss), 'R'); G.waveBanner = 0; });
  await pg.waitForTimeout(400); await pg.screenshot({ path: '/tmp/db-test/shots/rmap_boss.png' });
  ok(await pg.evaluate(() => G.enemies.filter(e => e.elite).length === DIFF.bossGuard), 'boss guard');
  // 3) 지옥에서 오래 마구 누르기 (정예 · 분열 등 오류 없는지)
  await pg.evaluate(() => { TOWN.diff = 2; newGame(); G.p.hp = 1e6; CFG.player.hp = 1e6; });
  const K = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyZ', 'KeyZ', 'KeyX', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'Space'];
  const t0 = Date.now(); let rooms = new Set();
  while (Date.now() - t0 < 40000) {
    await pg.keyboard.press(K[Math.floor(Math.random() * K.length)]); await pg.waitForTimeout(30);
    const s = await pg.evaluate(() => { if (G.room.cleared && G.mode === 'play' && !G.trans) { const d = Object.values(doorsOf(G.room)).filter(Boolean), un = d.filter(r => !r.visited); const to = (un.length ? un : d)[Math.floor(Math.random() * (un.length ? un : d).length)]; G.trans = { t: 0, to, via: to.gx > G.room.gx ? 'R' : to.gx < G.room.gx ? 'L' : to.gy > G.room.gy ? 'D' : 'U', done: false }; } G.p.hp = 1e6; G.rt = (G.rt || 0) + 1; if (G.rt > 120) { G.rt = 0; for (const e of G.enemies) if (!e.dead) e.hp = 1; } if (G.trans) G.rt = 0; return G.room.id + (G.mode !== 'play' ? ':' + G.mode : ''); });
    rooms.add(s); if (s.includes(':clear')) break;
  }
  console.log('fuzz rooms', [...rooms].join(','));
  console.log('ERRORS', errs); await b.close();
})();
