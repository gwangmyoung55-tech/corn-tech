// 10-7 각성기 새 연출: 9가지(기본 3 + 갈래 6) 끝까지 · 피해 · 갈래 모습 · 캡처
// node tools/test/awk.js [aren:,aren:wind,...]  — 마지막 줄 ERRORS [] 면 통과, 캡처 /tmp/db-test/awk/
const { chromium } = require('playwright'); const fs = require('fs');
const src = fs.readFileSync('/home/user/dungeon-breaker/index.html', 'utf8').replace('</body>', '<script>window.__d={get G(){return G},makeEnemy,set JT(v){JOB_TRY=v}};</script></body>');
fs.writeFileSync('/home/user/dungeon-breaker/_fuzz.html', src); const O = '/tmp/db-test/awk/'; fs.mkdirSync(O, { recursive: true });
const CASES = (process.argv[2] || 'aren:,aren:wind,aren:heavy,mujin:,mujin:shade,mujin:frenzy,serin:,serin:bow,serin:xbow').split(',');
const STY = { 'aren:': 'blades', 'aren:wind': 'storm', 'aren:heavy': 'slam', 'mujin:': 'iaido', 'mujin:shade': 'clones', 'mujin:frenzy': 'frenzy', 'serin:': 'rain', 'serin:bow': 'meteor', 'serin:xbow': 'barrage' };
const TS = (process.env.TS || '0.5,1.12,1.5,1.8,1.98,2.15').split(',').map(Number);
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 960, height: 540 } }); const errs = []; pg.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  const ev = (f, a) => pg.evaluate(f, a);
  const ok = (name, c, v) => { if (!c) errs.push('FAIL ' + name + ' ' + JSON.stringify(v)); console.log((c ? 'ok   ' : 'FAIL ') + name, c ? '' : JSON.stringify(v)); };
  await pg.goto('file:///home/user/dungeon-breaker/_fuzz.html'); await ev(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload(); await pg.waitForTimeout(700); await pg.focus('#game');
  for (const cs of CASES) {
    const [c, j] = cs.split(':');
    await ev(([c, j]) => { useChar(c); const s = slot(); s.lv = 30; s.job = j; writeSave(); __d.JT = j; newGame(JOB_DG.dojo); updateDojo = () => {}; const G = __d.G; G.waveBanner = 0; G.tipQ = []; G.enemies = [];
      for (let i = 0; i < 4; i++) { const e = __d.makeEnemy('gob', 560 + i * 70, 360 + i * 20); e.hp = e.maxHp = 1e6; G.enemies.push(e); } G.p.x = 400; G.p.y = 390; G.p.awk = 100; G.p.state = 'idle'; G.dmgLog = []; }, [c, j]);
    await pg.waitForTimeout(200);
    const st = await ev(() => { tryAwk(); return { sty: __d.G.awk && __d.G.awk.d.sty }; });
    ok(cs + ' sty', st.sty === STY[cs], st);
    const rows = new Set(); let maxZ = 0;
    for (const t of TS) {
      await pg.waitForFunction(t => !__d.G.awk || __d.G.awk.t >= t, t, { timeout: 6000 });
      const r = await ev(() => ({ f: __d.G.awk ? jobFrame(heroFrame(__d.G.p, 0))[0] : '', z: __d.G.p.z, fx: (__d.G.awkFx || []).filter(f => f.k).length })); rows.add(r.f); maxZ = Math.max(maxZ, r.z);
      await pg.screenshot({ path: O + `${c}_${j || 'base'}_${t}.png` });
    }
    await pg.waitForFunction(() => !__d.G.awk, null, { timeout: 6000 });
    const end = await ev(() => ({ st: __d.G.p.state, z: __d.G.p.z, dmg: (__d.G.dmgLog || []).reduce((a, q) => a + q[1], 0) }));
    ok(cs + ' ends', end.st === 'idle' && end.z === 0 && end.dmg > 0, end);
    if (j) ok(cs + ' no old awk row', ![...rows].includes('awk'), [...rows]);
    if (j === 'heavy') ok(cs + ' leaps', maxZ > 60, maxZ);
  }
  await b.close(); console.log('ERRORS', JSON.stringify(errs));
})();
