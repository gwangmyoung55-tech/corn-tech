// 마을 메뉴 탭 사진: node test/tabs.js 폴더
const { chromium } = require('playwright'), path = require('path');
(async () => { const D = process.argv[2], b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 960, height: 540 } }); pg.on('pageerror', e => console.log('ERR', e.message));
  await pg.goto('file://' + path.resolve(__dirname, '../../index.html')); await pg.waitForTimeout(1500);
  const n = await pg.evaluate(() => { useChar('aren'); const s = slot(); s.job = JOBS.aren[0].id; s.lv = 26; s.gold = 128400; let i = 0; for (const k in CH.moves) if (k.startsWith('n_') && i < 5) s.skl[k] = { lv: 1 + i++, pc: 2 }; applyChar('aren'); goTown(); TALK = null; TOWN.open = true; TOWN.lockT = 0; return NT; });
  for (let i = 0; i < n; i++) { await pg.evaluate(i => { TALK = null; ACH_Q.length = 0; TOWN.open = true; setTab(i); }, i); await pg.waitForTimeout(i === 1 ? 1700 : 350); await pg.evaluate(() => { ACH_Q.length = 0; }); await pg.waitForTimeout(80); await pg.screenshot({ path: `${D}/tab${i}.png` }); }
  console.log('tabs', n); await b.close(); })();
