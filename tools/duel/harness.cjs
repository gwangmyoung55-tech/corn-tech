// 결투장 시험 도구: 게임을 가짜 시계 · 고정 난수로 열어요. 진짜 서버에는 절대 안 가요 (localhost 말고는 모두 막음)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..'), MT = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
// api(body, code) → 답 객체 · null이면 끊긴 척 · { status } 면 그 상태
async function open({ api = () => null, view = { width: 960, height: 600 }, phone = false, store = {} } = {}) {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
  const b = await chromium.launch(), cx = await b.newContext({ viewport: view, hasTouch: phone, isMobile: phone }), pg = await cx.newPage(), errs = [], calls = [];
  pg.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  await cx.route(u => u.hostname !== 'localhost', async rt => {
    const q = rt.request(), cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
    if (!q.url().endsWith('/api')) return rt.abort(); if (q.method() === 'OPTIONS') return rt.fulfill({ status: 204, headers: cors });
    const body = q.postDataJSON(); calls.push(body); const a = await api(body, q.headers().authorization); if (!a) return rt.abort();
    return rt.fulfill({ status: a.status || 200, headers: { ...cors, 'content-type': 'application/json' }, body: a.status ? 'x' : JSON.stringify(a) });
  });
  await pg.addInitScript(store => {
    localStorage.setItem('db_test_seed', '1'); for (const k in store) if (localStorage.getItem(k) === null) localStorage.setItem(k, store[k]);
    let s = 12345; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; window.__seed = v => { s = v; };
    let q = []; window.requestAnimationFrame = f => { q.push(f); return q.length; }; window.__now = 1000; performance.now = () => window.__now;
    window.__step = (n = 1) => { for (let i = 0; i < n; i++) { window.__now += 1000 / 60; const c = q; q = []; c.forEach(f => f(window.__now)); } };
  }, store);
  await pg.goto(`http://localhost:${srv.address().port}/index.html`, { waitUntil: 'load' }); await pg.waitForTimeout(600); await pg.evaluate(() => useSlot(0));
  return { pg, errs, calls, step: n => pg.evaluate(n => __step(n), n), close: async () => { await b.close(); srv.close(); } };
}
module.exports = { open };
