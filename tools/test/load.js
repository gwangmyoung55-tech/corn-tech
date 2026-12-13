const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await pg.goto('file:///home/user/dungeon-breaker/index.html'); await pg.waitForTimeout(1200);
  await pg.screenshot({ path: '/tmp/db-test/shots/load.png' });
  console.log('ERRORS', errs); await b.close(); })();
