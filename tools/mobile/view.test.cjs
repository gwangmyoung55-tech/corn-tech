// 휴대폰 화면: 꽉 채우기 · 누른 자리 맞추기 · 전체 화면과 가로 (SHOT=폴더 로 그림을 남겨요)
const test = require('node:test'), A = require('node:assert/strict'), { chromium } = require('playwright'), { serve } = require('../live/harness.cjs');
let srv, b; test.before(async () => { srv = await serve(); b = await chromium.launch(); }); test.after(async () => { await b.close(); srv.close(); });
const errs = []; let cx; test.afterEach(() => cx && cx.close());
async function open(w, h, { touch = true, init } = {}) {
  cx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch }); const p = await cx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => localStorage.setItem('db_test_seed', '1')); if (init) await p.addInitScript(typeof init === 'string' ? { content: init } : init);
  await p.goto(`http://localhost:${srv.address().port}/index.html`); await p.waitForTimeout(400); await p.evaluate(() => { useSlot(0); TALK = null; }); return p;
}
const size = p => p.evaluate(() => { const r = cv.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); });
const game = p => p.evaluate(() => { newGame(DUNGEONS[0]); TALK = null; }).then(() => p.waitForTimeout(300));
for (const [w, h] of [[844, 390], [780, 360], [800, 360], [915, 412]]) test(`가로 휴대폰 ${w}×${h}: 검은 띠 없이 꽉 차고 안 늘어나요`, async () => {
  const p = await open(w, h); await game(p); const [x, y, cw, ch] = await size(p); A.ok(x <= 1 && y <= 1 && cw >= w - 2 && ch >= h - 2, [x, y, cw, ch].join()); const k = await p.evaluate(() => { const r = cv.getBoundingClientRect(); return [r.width / W, r.height / viewH(), W, viewH() < 540]; }); A.ok(Math.abs(k[0] / k[1] - 1) < .005, k.join()); A.ok(k[2] > 960 && k[3]);
});
test('아주 긴 화면도 끝까지 · 태블릿과 컴퓨터는 예전 그대로', async () => {
  let p = await open(1000, 360); await game(p); A.ok(Math.abs(await p.evaluate(() => W) - 470 * 1000 / 360) < 4); await cx.close(); p = await open(1024, 768); await game(p); A.equal(await p.evaluate(() => W), 960); await cx.close(); p = await open(1400, 600, { touch: false }); await game(p); A.deepEqual([await p.evaluate(() => W), (await size(p))[2]], [960, 1067]);
});
test('메뉴는 가운데 그대로: 누른 자리가 맞아요', async () => {
  const p = await open(844, 390), at = (x, y) => p.evaluate(([x, y]) => { const r = box.getBoundingClientRect(); return [r.left + x / 960 * r.width, r.top + y / 540 * r.height]; }, [x, y]);
  await p.evaluate(() => { openOpt(); }); await p.waitForTimeout(150); const row = await p.evaluate(() => { const q = OPT.shake; window.__q = q; const i = OPT_ROWS.findIndex(r => r.k === 'shake'); return [OP.x + OP.w / 2, OP.top + OP.rowH * i + 14]; }); await p.mouse.click(...await at(...row)); await p.waitForTimeout(100); A.notEqual(await p.evaluate(() => OPT.shake), await p.evaluate(() => __q));
});
test('걷는 마을: 누른 곳으로 걸어요 · 방 안은 가운데', async () => {
  const p = await open(844, 390); await p.evaluate(() => { OPT.walk = true; goTown(); TALK = null; }); await p.waitForTimeout(700); A.ok(await p.evaluate(() => W > 960)); await p.touchscreen.tap(430, 300); await p.waitForTimeout(60);
  const d = await p.evaluate(() => VT.goal && VT.goal.x - vCam() - 430 / 844 * W); A.ok(d !== null && Math.abs(d) < 60, 'd ' + d);
});
test('화면 단추가 넓어진 화면 끝에 붙고, 서로 안 겹쳐요', async () => {
  const p = await open(844, 390); await game(p); const r = await p.evaluate(() => { const q = [...document.querySelectorAll('#touch .btns button,#touch .top button,#touch .base')].map(b => b.getBoundingClientRect()).filter(r => r.width); return { right: Math.max(...q.map(r => r.right)), left: Math.min(...q.map(r => r.left)), lap: q.some((a, i) => q.some((b, j) => j > i && Math.hypot(a.x + a.width / 2 - b.x - b.width / 2, a.y + a.height / 2 - b.y - b.height / 2) < Math.min(a.width, b.width) * .8)) }; });
  A.ok(r.right > 815 && r.right <= 844, 'right ' + r.right); A.ok(r.left < 30, 'left ' + r.left); A.equal(r.lap, false);
});
test('아래쪽 물약 칸이 스킬 칸과 안 겹치고, 창의 어두운 막이 화면 끝까지 와요', async () => {
  const p = await open(844, 390); await game(p); const x = await p.evaluate(() => { const o = []; const f = mctx.fillText; mctx.fillText = function (s, a, b) { const m = this.getTransform(); if (['F', 'Q'].includes(s) && b > 470) o.push([s, m.a * a + m.e]); return f.apply(this, arguments); }; return new Promise(r => setTimeout(() => { mctx.fillText = f; r([Math.max(...o.filter(q => q[0] === 'F').map(q => q[1])), Math.min(...o.filter(q => q[0] === 'Q').map(q => q[1])), KX]); }, 200)); });
  A.ok((x[1] - x[0]) / x[2] > 50, x.join()); await p.evaluate(() => { goTown(); TALK = null; duOpen(); }); const r = await p.evaluate(() => { const q = document.getElementById('du').getBoundingClientRect(); return [q.left, q.right].map(Math.round); }); A.deepEqual(r, [0, 844]);
});
const fake = () => { window.__log = []; let el = null; const ch = e => { el = e; document.dispatchEvent(new Event('fullscreenchange')); }; Object.defineProperty(document, 'fullscreenElement', { get: () => el, configurable: true }); Object.defineProperty(document, 'fullscreenEnabled', { get: () => window.__no !== true, configurable: true });
  Object.defineProperty(document, 'webkitFullscreenEnabled', { get: () => document.fullscreenEnabled, configurable: true });
  Element.prototype.requestFullscreen = async function () { if (window.__no) throw Error('no'); __log.push('full'); ch(this); }; document.exitFullscreen = async () => { __log.push('exit'); ch(null); }; screen.orientation.lock = async k => { __log.push(el ? 'lock ' + k : 'too early'); if (window.__nolock) throw Error('no'); }; screen.orientation.unlock = () => __log.push('unlock'); };
test('전체 화면을 누르면 가로로 돌리고, 끄면 풀어요', async () => {
  const p = await open(390, 780, { init: fake }); await p.click('.turn .go'); await p.waitForTimeout(100); A.deepEqual(await p.evaluate(() => __log), ['full', 'lock landscape']); await p.setViewportSize({ width: 780, height: 390 }); await p.waitForTimeout(200); A.equal(await p.evaluate(() => getComputedStyle(document.querySelector('.turn')).display === 'none'), true);
  A.equal(await p.textContent('#fs'), '창 모드'); await p.click('#fs'); A.deepEqual((await p.evaluate(() => __log)).slice(2), ['unlock', 'exit']);
});
test('돌리기가 안 되는 기기도 전체 화면은 그대로 · 오류 없이', async () => { const p = await open(780, 390, { init: '(' + fake + ')(); window.__nolock = true;' }); await p.click('#fs'); await p.waitForTimeout(80); A.equal(await p.textContent('#fs'), '창 모드'); });
test('아이폰처럼 전체 화면이 없으면 돌려 달라고 하고 홈 화면 방법을 알려요', async () => { const p = await open(390, 780, { init: '(' + fake + ')(); window.__no = true;' }); const t = await p.evaluate(() => document.querySelector('.turn').innerText); A.match(t, /옆으로 돌려/); A.match(t, /홈 화면에 추가/); A.equal(await p.locator('.turn button:visible').count(), 0); });
test('홈 화면에 두면 꽉 찬 가로 화면으로 열려요', async () => { const p = await open(780, 390), m = await p.evaluate(async () => { const l = document.querySelector('link[rel=manifest]'), m = await (await fetch(l.href)).json(); return { ...m, ok: (await Promise.all([...m.icons.map(i => new URL(i.src, l.href).href), document.querySelector('link[rel=apple-touch-icon]').href].map(u => fetch(u)))).every(r => r.ok) }; }); A.deepEqual([m.display, m.orientation, m.start_url, m.ok], ['fullscreen', 'landscape', './', true]); });
test('게임 오류가 없어요', () => A.deepEqual(errs, []));
