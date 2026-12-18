// ⑨ 바닥 함정 그림: 자른 조각 자료 · 굽기(웅덩이마다 한 번) · 그리는 자리 · 늦은 로딩 · 작은 웅덩이 · 둥근 웅덩이 · 그림 없을 때 · 방 캡처
// node tools/test/floor.js [data,bake,draw,late,tiny,round,fallback,shots]
const { chromium } = require('playwright'); const fs = require('fs');
const src = fs.readFileSync('/home/user/dungeon-breaker/index.html', 'utf8').replace('</body>', '<script>window.__d={get G(){return G},newGame,makeEnemy,enterRoom};</script></body>');
fs.writeFileSync('/home/user/dungeon-breaker/_fuzz.html', src);
const OUT = '/tmp/db-test/floor/'; fs.mkdirSync(OUT, { recursive: true });
const PARTS = (process.argv[2] || 'data,bake,draw,late,tiny,round,fallback,shots').split(',');
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  const fail = m => { errs.push(m); console.log('FAIL', m); };
  await pg.goto('file:///home/user/dungeon-breaker/_fuzz.html'); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload(); await pg.waitForTimeout(800);
  const k = pg.keyboard, W = ms => pg.waitForTimeout(ms), ev = (f, a) => pg.evaluate(f, a);
  await k.press('Enter'); await W(300);

  if (PARTS.includes('data')) {
    const d = await ev(async () => {
      if (typeof FLOOR_DATA !== 'object') return { err: 'FLOOR_DATA 없음' };
      const im = new Image(); im.src = FLOOR_DATA.img; await new Promise(r => { im.onload = r; im.onerror = r; setTimeout(r, 3000); });
      return { D: FLOOR_DATA, iw: im.naturalWidth, ih: im.naturalHeight };
    });
    if (d.err) fail(d.err);
    else {
      if (!(d.iw > 0)) fail('floor.png 안 불러짐');
      for (const kind of ['lava', 'ice']) {
        const K = d.D[kind]; if (!K) { fail(kind + ' 없음'); continue; }
        const rs = [K.rim, K.mask, K.pat, ...(K.round || [])];
        if (!K.round || K.round.length !== 3) fail(kind + ' round 3개 아님');
        for (const r of rs) if (!r || r[0] < 0 || r[1] < 0 || r[0] + r[2] > d.iw || r[1] + r[3] > d.ih) fail(kind + ' 조각이 아틀라스 밖 ' + JSON.stringify(r));
        if (K.rim[2] !== K.mask[2] || K.rim[3] !== K.mask[3]) fail(kind + ' rim · mask 크기 다름');
        if (!(K.L > 0 && K.R > 0 && K.L + K.R < K.rim[2])) fail(kind + ' L · R 이상 ' + K.L + ' ' + K.R);
        if (!(K.b0 > 0 && K.b0 < K.b1 && K.b1 <= K.rim[3] && K.b1 - K.b0 >= 3 && K.b1 - K.b0 <= 10)) fail(kind + ' b0 · b1 이상 ' + K.b0 + ' ' + K.b1);
        (K.round || []).forEach((r, i) => { if (r[2] !== [48, 80, 120][i]) fail(kind + ' round 폭 ' + r[2]); if (Math.abs(r[2] / r[3] - 2.22) >= .1) fail(kind + ' round 비율 ' + (r[2] / r[3]).toFixed(2)); });
        console.log('data', kind, JSON.stringify({ rim: K.rim, pat: K.pat, L: K.L, R: K.R, b0: K.b0, b1: K.b1 }));
      }
    }
  }

  console.log('ERRORS', errs); await b.close();
})();
