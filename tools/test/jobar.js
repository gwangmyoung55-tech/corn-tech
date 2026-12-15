// 8-3b 아렌 갈래: 스킬마다 피해 · 특수 효과 · 순환 DPS
const { chromium } = require('playwright'); const fs = require('fs');
const src = fs.readFileSync('/home/user/dungeon-breaker/index.html', 'utf8').replace('</body>', '<script>window.__d={get G(){return G},makeEnemy,TOWN,set sel(v){sel=v},get CH(){return CH},get MOVES(){return MOVES},set JT(v){JOB_TRY=v},get JT(){return JOB_TRY}};</script></body>');
fs.writeFileSync('/home/user/dungeon-breaker/_fuzz.html', src);
const OUT = '/tmp/db-test/jobar/'; fs.mkdirSync(OUT, { recursive: true });
const CHR = process.argv[2] || 'aren', BR = (process.argv[3] || ',wind,heavy').split(',');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  const k = pg.keyboard, W = ms => pg.waitForTimeout(ms), ev = (f, a) => pg.evaluate(f, a);
  await pg.goto('file:///home/user/dungeon-breaker/_fuzz.html'); await ev(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload(); await W(600); await pg.focus('#game');
  await ev(c => { __d.sel = ORDER.indexOf(c); useChar(c); const s = slot(); s.lv = 20; for (const q of 'ASDF') s.skl[SK[q]].lv = 5; s.wpn = 6; writeSave(); }, CHR);
  const setup = async (jt, n = +(process.env.N || 3)) => {
    await ev(([jt, n]) => { __d.JT = jt || ''; newGame(JOB_DG.dojo); updateDojo = () => {}; const G = __d.G; G.waveBanner = 0; G.tipQ = []; G.enemies = []; G.dojoT = -999;
      for (let i = 0; i < n; i++) { const e = __d.makeEnemy('dummy', 560 + i * 50, 390 + (i - 1) * 16); e.state = 'idle'; e.hp = e.maxHp = 1e7; G.enemies.push(e); }
      const p = G.p; p.x = 480; p.y = 390; p.face = 1; p.mp = 999; }, [jt, n]); await W(150);
  };
  for (const jt of BR) {
    await setup(jt);
    const row = { job: jt || 'base' };
    for (const key of 'ZASDF') {
      await ev(() => { const G = __d.G, p = G.p; G.dmgLog = []; p.x = 480; p.y = 390; p.face = 1; p.state = 'idle'; p.move = null; p.mp = 999; for (const q in p.cds) p.cds[q] = 0; G.enemies.forEach((e, i) => { e.x = 560 + i * 50; e.y = 390 + (i - 1) * 16; e.z = 0; e.vz = 0; e.state = 'idle'; e.hp = e.maxHp; e.inv = 0; e.jug = 0; e.stunT = 0; e.brokenT = 0; }); G.tw = []; G.projs = []; });
      if (key === 'Z') { await k.down('KeyZ'); for (let i = 0; i < 15; i++) { await W(200); if (jt !== 'xbow') await k.press('KeyZ'); } await k.up('KeyZ'); }
      else if (key === 'A' && jt === 'frenzy') { for (let i = 0; i < 4; i++) { await k.press('KeyA'); await W(200); } }
      else { await k.down('Key' + key); await W(key === 'F' && (jt === 'heavy' || jt === 'frenzy') ? 1400 : key === 'D' && CHR === 'serin' ? 1300 : 80); await k.up('Key' + key); }
      const sp = await ev(() => ({ st: __d.G.p.state + ':' + __d.G.p.move + ':' + __d.G.p.z.toFixed(0) + ':' + __d.G.enemies.map(e => e.state + '/' + e.z.toFixed(0) + '/' + e.x.toFixed(0)).join(','), tw: (__d.G.tw || []).length, kinds: [...new Set(__d.G.projs.map(q => q.kind))].join('/') }));
      await W(1700);
      const r = await ev(() => { const L = __d.G.dmgLog; return { n: L.length, sum: L.reduce((a, [, d]) => a + d, 0) }; });
      const nm = key === 'Z' ? 'Z3s' : await ev(k => MOVES[SK[k]].name + '[cd' + (MOVES[SK[k]].cd * skCd(k)).toFixed(1) + ' mp' + MOVES[SK[k]].mp + ']', key);
      row[key] = `${nm} ${r.sum}(${r.n}) ${key === 'D' ? sp.st : ''} ${sp.kinds}${sp.tw ? ' tw' : ''}`;
      if (key === 'D' || key === 'S') await pg.screenshot({ path: OUT + `${jt || 'base'}_${key}.png` });
    }
    // 30초 순환: 스킬 되면 쓰고, 아니면 평타
    await setup(jt, 3);
    await ev(() => { __d.G.dmgLog = []; __d.G.playT = 0; });
    const t0 = Date.now(); let i = 0;
    while (Date.now() - t0 < 0) {
      const ready = await ev(() => { const p = __d.G.p; p.x = Math.min(p.x, 520); return ['A', 'S', 'D', 'F'].find(q => p.cds[q] <= 0 && p.mp >= MOVES[SK[q]].mp && p.state !== 'move'); });
      await ev(() => { const p = __d.G.p; if (p.x > 520 || p.x < 400) { p.x = 480; } p.face = 1; __d.G.enemies.forEach((e, i) => { if (e.state === 'idle') { e.x += (560 + i * 50 - e.x) * .5; } }); });
      if (ready) { await k.down('Key' + ready); await W(ready === 'F' && (jt === 'heavy' || jt === 'frenzy') ? 900 : 60); await k.up('Key' + ready); await W(300); }
      else { await k.press('KeyZ'); await W(90); }
      i++;
    }
    row.dps = await ev(() => Math.round(__d.G.dmgLog.reduce((a, [, d]) => a + d, 0) / __d.G.playT));
    console.log(JSON.stringify(row));
  }
  // 굉검사 철갑
  await setup('heavy', 1);
  const arm = await ev(() => { const G = __d.G, p = G.p; trySkill('S'); const st0 = p.state; hurtPlayer(20, -1, true); return [st0, p.state, p.move]; });
  console.log('armor', JSON.stringify(arm), await ev(() => CFG.player.speed));
  await setup('', 1); console.log('base speed', await ev(() => CFG.player.speed), await ev(() => { const p = __d.G.p; trySkill('S'); hurtPlayer(20, -1, true); return p.state; }));
  console.log('ERRORS', errs); await b.close();
})();
