// 진짜 효과음 · 기합 시험 (완성도 ⑦)
// node tools/test/snd.js [data,play,hooks,voice,credit]
const { chromium } = require('playwright'), fs = require('fs');
const R = '/home/user/dungeon-breaker';
fs.writeFileSync(R + '/_fuzz.html', fs.readFileSync(R + '/index.html', 'utf8'));
const ONLY = process.argv[2] ? process.argv[2].split(',') : null, on = k => !ONLY || ONLY.includes(k);
const SFX_KEYS = ['swing', 'swingM', 'stab', 'draw', 'shoot', 'hit', 'heavy', 'crit', 'arrowhit', 'hurt', 'jump', 'dodge', 'edie', 'roar', 'thud', 'block', 'charge', 'wave', 'flash', 'awkboom', 'potion', 'lvup', 'gate', 'door', 'ham', 'fsucc', 'fgreat', 'ffail', 'fbreak', 'card', 'rare'];
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = [], ok = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await pg.goto('file://' + R + '/_fuzz.html'); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload(); await pg.waitForTimeout(900);

  // ───────── 데이터 ─────────
  if (on('data')) {
    const r = await pg.evaluate(keys => ({
      miss: keys.filter(k => !(SND_DATA[k] || SND_DATA[k + '1'])), size: JSON.stringify(SND_DATA).length, vol: typeof SND_VOL === 'object' && !!SND_VOL,
      hit2: !!SND_DATA.hit2, n: Object.keys(SND_DATA).length,
    }), SFX_KEYS).catch(e => ({ err: e.message }));
    ok(!r.err, 'data: ' + r.err);
    if (!r.err) {
      ok(r.miss.length === 0, 'data keys: 없는 효과음 ' + JSON.stringify(r.miss)); ok(r.hit2, 'data keys: 타격 변형 hit1 · hit2');
      ok(r.size <= 1400000, 'data size: ' + r.size); ok(r.vol, 'data: SND_VOL');
    }
    console.log('data', JSON.stringify({ n: r.n, size: r.size }));
  }
  console.log('ERRORS', errs); await b.close();
})();
