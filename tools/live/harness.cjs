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
  const { nickOf } = await import('../../server-rooms/src/nick.js'); let n = 0; const join = async (nick, { phone = false, view = phone ? { width: 390, height: 800 } : { width: 960, height: 600 }, code, store = {}, init } = {}) => {
    const p = code === undefined ? await S.person(nick) : { code, pid: 'x', nick }, cx = await b.newContext({ viewport: view, hasTouch: phone, isMobile: phone }), pg = await cx.newPage(), errs = []; await wall(cx); pg.on('pageerror', e => errs.push(e.message));
    await pg.addInitScript(o => { for (const k in o) if (localStorage.getItem(k) === null) localStorage.setItem(k, o[k]); }, { db_test_seed: '1', db_auc_url: S.api.replace('/api', ''), db_live_url: S.ws, db_live: JSON.stringify({ key: (++n).toString(16).padStart(32, '0'), n }), ...(p.code ? { db_auc: JSON.stringify({ code: p.code, pid: p.pid, nick, dev: 'dev-' + nick }) } : {}), ...store });
    if (init) await pg.addInitScript(init); await pg.goto(origin + '/index.html', { waitUntil: 'load' }); await pg.waitForTimeout(300); await pg.evaluate(() => useSlot(0));
    const o = { pg, cx, errs, ...p, me: await pg.evaluate(() => lnMe().n).then(nickOf), till: (f, a, ms = 15000) => pg.waitForFunction(f, a, { timeout: ms }) }; all.push(o); return o;
  };
  return { S, origin, join, clear: async () => { for (const o of all) await o.cx.close().catch(() => {}); }, errs: () => all.flatMap(o => o.errs), close: async () => { await b.close(); srv.close(); await S.close(); } };
}
/* ───────── 가짜 인터넷 ───────── */
// fa · fb: 칸에 덮어쓸 것 { cls, job, lv, ... }. delay · jitter: ms, loss: 0~1 (꼭 가는 길은 잃는 대신 늦게 와요)
async function pair({ delay = 50, jitter = 0, loss = 0, seed = 7, fa = {}, fb = {}, start = true } = {}) {
  const srv = await serve(), b = await chromium.launch(), cx = await b.newContext({ viewport: { width: 960, height: 1210 } }), pg = await cx.newPage(), errs = []; await wall(cx);
  pg.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  await cx.addInitScript(() => {
    if (window.top === window) return; const m = new Map([['db_test_seed', '1']]);
    Object.defineProperty(window, 'localStorage', { value: { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => m.delete(k), clear: () => m.clear(), key: i => [...m.keys()][i] ?? null, get length() { return m.size; } } });
    let s = 1; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; window.__seed = v => { s = v; };
    let q = []; window.requestAnimationFrame = f => { q.push(f); return q.length; }; window.__now = 1000; performance.now = () => window.__now; window.__frame = () => { const c = q; q = []; c.forEach(f => f(window.__now)); };
  });
  await pg.goto(`http://localhost:${srv.address().port}/__pair`);
  try { await pg.evaluate(async o => {
    const mk = () => new Promise(ok => { const f = document.createElement('iframe'); f.style.cssText = 'display:block;width:960px;height:600px;border:0'; f.onload = () => ok(f.contentWindow); f.src = '/index.html'; document.body.append(f); });
    const W = [await mk(), await mk()]; let r = o.seed; const rnd = () => { r = (r * 1664525 + 1013904223) >>> 0; return r / 4294967296; }, net = [], last = [0, 0];
    const P = window.PAIR = { W, a: W[0], b: W[1], t: 0, net, o, cut: false, full: false, bytes: 0,
      // 한 걸음: 둘 다 1/60초. full이면 진짜 화면 고리(frame)로, 아니면 규칙만 (그림은 0.5초에 한 번)
      step(n = 1) { for (let i = 0; i < n; i++) { P.t += 1000 / 60; P.i = (P.i || 0) + 1; W.forEach((w, k) => { w.__now = 1000 + P.t; if (P.hide === k) return; if (P.full) w.__frame(); else { w.eval('if (G && G.duel) { step(1 / 60); pressed.clear(); if (G.duel && G.duel.live) liveTick(); }'); if (P.i % 30 === 0) { w.eval('acc = -1'); w.__frame(); } } if (P.i % 15 === 0) w.eval('lnTick()'); });
        for (let j = 0; j < net.length;) if (net[j].at <= P.t) { const m = net.splice(j, 1)[0]; if (!P.cut && P.hide !== m.to) W[m.to].lnGot(m.s); } else j++; } },
      till(f, ms = 5000) { for (let i = 0; i < ms * .06; i++) { if (f(P)) return true; P.step(); } return false; } };
    W.forEach((w, k) => {
      w.__seed(o.seed + k * 101); w.eval('useSlot(0)'); w.__o = JSON.stringify(k ? o.fb : o.fa); w.eval(`{ const o = JSON.parse(__o), s = SAVE.slots[0]; SAVE.slots[0] = cleanSlot({ ...s, ...(o.cls && o.cls !== s.cls ? { load: null, skl: {}, eq: {}, job: '' } : {}), ...o }, o.cls || s.cls); useSlot(0); } hasFocus = true; paused = false`);
      w.lnRaw = (s, sure) => { P.bytes += s.length; if (P.cut || !sure && rnd() < o.loss) return true; let at = P.t + o.delay + (rnd() - .5) * 2 * o.jitter; if (sure) { while (rnd() < o.loss) at += o.delay * 2 + 50; at = last[k] = Math.max(at, last[k]); } net.push({ at, to: 1 - k, s }); return true; };
      w.eval(`Object.assign(LN, { ph: 'on', want: true, in: true, ws: { readyState: 1, send(s) { if (s === 'ping') LN.pongAt = performance.now(); }, close() {} }, ice: [], no: '1234', host: ${!k}, foe: { nick: '${k ? '가온' : '나래'}', card: lnCard() }, nick: '${k ? '나래' : '가온'}', heard: 1000 }); lnRelink = () => { LN.asked = (LN.asked || 0) + 1; };`);
    });
    if (o.start) { const S = W.map(w => w.eval('duelClean(duelSnap(slot()))')); W.forEach((w, k) => { w.__f = JSON.stringify(S[1 - k]); w.eval('liveStart(JSON.parse(__f))'); }); P.till(() => W.every(w => w.eval("G.duel.ph === 'fight'")), 5000); }
  }, { delay, jitter, loss, seed, fa, fb, start }); } catch (e) { await b.close(); srv.close(); throw e; }
  return { pg, errs, ev: (f, a) => pg.evaluate(f, a), step: n => pg.evaluate(n => PAIR.step(n), n), shot: p => pg.screenshot({ path: p }), close: async () => { await b.close(); srv.close(); } };
}
module.exports = { rooms, pair, serve, wall, ROOT };
