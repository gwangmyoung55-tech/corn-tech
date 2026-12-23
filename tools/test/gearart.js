// 장비 아이콘 그림: 9종 × 5단계가 img/gear.png의 맞는 칸을 쓰는지 · 빈 칸이 없는지 · 캡처
// node tools/test/gearart.js — 캡처 /tmp/db-test/gearart/
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const OUT = '/tmp/db-test/gearart/'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }), pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + path.resolve(__dirname, '../../index.html')); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload();
  await pg.waitForFunction(() => GEAR_IMG.complete && GEAR_IMG.naturalWidth > 0);
  errs.push(...await pg.evaluate(() => {
    const o = [], keep = ctx, c = document.createElement('canvas'); c.width = c.height = 96;
    const px = document.createElement('canvas'); px.width = GEAR_IMG.naturalWidth; px.height = GEAR_IMG.naturalHeight; const pg = px.getContext('2d'); pg.drawImage(GEAR_IMG, 0, 0);
    if (px.width !== 480 || px.height !== 864) o.push('크기 ' + px.width + 'x' + px.height);
    const kinds = [...ORDER.map(k => ['wpn', k]), ...['head', 'body', 'feet', 'acc', 'glove', 'belt'].map(s => [s, 'aren'])];
    kinds.forEach(([s, ch], row) => [1, 4, 7, 16, 31].forEach((lv, col) => {
      const calls = []; ctx = c.getContext('2d'); ctx.drawImage = (...a) => calls.push(a);
      try { gearIcon(s, 48, 48, 1, '#fff', ch, lv); } finally { delete ctx.drawImage; ctx = keep; }
      const a = calls[0]; if (!a || a[1] !== col * 96 || a[2] !== row * 96) o.push(`${s}/${ch} Lv${lv}: ${a ? a.slice(1, 3) : '코드 그림'} ≠ ${[col * 96, row * 96]}`);
      const d = pg.getImageData(col * 96, row * 96, 96, 96).data; let n = 0, pink = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 40) { n++; if (Math.min(d[i], d[i + 2]) - d[i + 1] > 90 && d[i] > 140) pink++; }
      if (n < 500) o.push(`${s} ${col} 빈 칸 ${n}`); if (pink) o.push(`${s}/${ch} ${col} 자홍 ${pink}`);
    })); return o;
  }));
  await pg.evaluate(() => {
    useSlot(0); const s = slot(); s.lv = 40; s.bag = []; s.eq = {};
    GSLOTS.forEach(k => { s.eq[k] = makeGear(38, 3, s.cls, k); for (const lv of [2, 5, 10, 20]) if (s.bag.length < 24) s.bag.push(makeGear(lv, 2, s.cls, k)); });
    GSLOTS.forEach((k, i) => { s.eq[k].lv = 38; }); s.bag.forEach((g, i) => { g.lv = [2, 5, 10, 20][i % 4]; });
    goTown(); openTown(GEAR_TAB);
  }).catch(e => errs.push('화면: ' + e.message.split('\n')[0]));
  await pg.waitForTimeout(500); await pg.screenshot({ path: OUT + 'bag.png' });
  console.log('ERRORS', JSON.stringify(errs)); await b.close(); process.exit(errs.length ? 1 : 0);
})();
