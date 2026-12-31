/* 실시간 결투 시험 도구. 바깥 인터넷에는 절대 안 가요 (localhost 말고는 모두 막음)
   rooms(): 진짜 방 서버 · 진짜 WebRTC로 게임 여럿을 띄워요 (시계도 진짜)
   pair(): 게임 둘을 한 페이지에 넣고 가짜 시계 · 가짜 인터넷(늦음 · 흔들림 · 잃음)으로 빨리 돌려요 */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..'), MT = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
function serve() {
  return new Promise(ok => { const s = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/__pair') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<!doctype html><body style="margin:0;background:#000"></body>'); }
    fs.readFile(path.join(ROOT, u.replace(/\/$/, '/index.html')), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(u)] || 'application/octet-stream' }); r.end(b); });
  }).listen(0, () => ok(s)); });
}
const wall = async cx => { await cx.route(u => u.hostname !== 'localhost', rt => rt.abort()); };
/* ───────── 진짜 연결 ───────── */
async function rooms({ boot: opt = {} } = {}) {
  const { boot } = require('./servers.cjs'), srv = await serve(), origin = `http://localhost:${srv.address().port}`, S = await boot({ origin, ...opt }), b = await chromium.launch(), all = [];
  const join = async (nick, { phone = false, view = phone ? { width: 390, height: 800 } : { width: 960, height: 600 }, code, store = {}, init } = {}) => {
    const p = code === undefined ? await S.person(nick) : { code, pid: 'x', nick }, cx = await b.newContext({ viewport: view, hasTouch: phone, isMobile: phone }), pg = await cx.newPage(), errs = []; await wall(cx); pg.on('pageerror', e => errs.push(e.message));
    await pg.addInitScript(o => { for (const k in o) if (localStorage.getItem(k) === null) localStorage.setItem(k, o[k]); }, { db_test_seed: '1', db_auc_url: S.api.replace('/api', ''), db_live_url: S.ws, ...(p.code ? { db_auc: JSON.stringify({ code: p.code, pid: p.pid, nick, dev: 'dev-' + nick }) } : {}), ...store });
    if (init) await pg.addInitScript(init); await pg.goto(origin + '/index.html', { waitUntil: 'load' }); await pg.waitForTimeout(300); await pg.evaluate(() => useSlot(0));
    const o = { pg, cx, errs, ...p, till: (f, a, ms = 15000) => pg.waitForFunction(f, a, { timeout: ms }) }; all.push(o); return o;
  };
  return { S, origin, join, errs: () => all.flatMap(o => o.errs), close: async () => { await b.close(); srv.close(); await S.close(); } };
}
module.exports = { rooms, serve, wall, ROOT };
