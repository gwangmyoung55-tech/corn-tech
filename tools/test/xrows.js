const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file:///home/user/dungeon-breaker/_fuzz.html'); await pg.waitForTimeout(600);
  const r = await pg.evaluate(() => { useChar('serin'); __d.JT = 'xbow'; const out = [];
    for (const row of Object.keys(SHEETS.serin)) for (let i = 0; i < SHEETS.serin[row].length; i++) { const f = jobFrame([row, i]); if (!SHEETS.serin[f[0]] || !SHEETS.serin[f[0]][f[1]]) out.push(row + i); }
    return out; });
  console.log('bad', r, errs); await b.close();
})();
