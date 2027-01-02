// 아이폰 사파리(가로, 주소창 · 탭 막대가 있을 때 932×308)에서 하기: 확대 막기 · 꽉 채우기 · 단추에 안 가리기 · 넓게 쓰는 안내 · 저장 옮기기
const test = require('node:test'), A = require('node:assert/strict'), { chromium } = require('playwright'), { serve } = require('../live/harness.cjs');
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1';
let srv, b; test.before(async () => { srv = await serve(); b = await chromium.launch(); }); test.after(async () => { await b.close(); srv.close(); });
const errs = []; let cx; test.afterEach(() => cx && cx.close());
async function open(f = '0', { w = 932, h = 308, ua = UA, seed = true, hash = '', touch = true } = {}) {
  cx = await b.newContext({ viewport: { width: w, height: h }, screen: touch ? { width: Math.min(430, h + 300), height: w } : { width: w, height: h }, hasTouch: touch, isMobile: touch, ...(ua ? { userAgent: ua } : {}) }); const p = await cx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(s => { if (s) localStorage.setItem('db_test_seed', '1'); sessionStorage.setItem('db_wide_seen', '1'); if (navigator.userAgent.includes('iPhone')) for (const k of ['fullscreenEnabled', 'webkitFullscreenEnabled']) Object.defineProperty(document, k, { get: () => undefined }); if (navigator.userAgent.includes('iPhone')) { delete Element.prototype.requestFullscreen; delete Element.prototype.webkitRequestFullscreen; } }, seed);
  await p.goto(`http://localhost:${srv.address().port}/index.html${hash}`); await p.waitForTimeout(450); await p.evaluate(f => { if (SAVE.slots.length) useSlot(0); TALK = null; (0, eval)(f); }, f); await p.waitForTimeout(350); return p;
}
const GAME = 'newGame(DUNGEONS[0]);TALK=null';
const rects = (p, s) => p.evaluate(s => [...document.querySelectorAll(s)].map(e => e.getBoundingClientRect()).filter(r => r.width).map(r => [r.left, r.top, r.right, r.bottom].map(Math.round)), s);
const fired = (p, type, sel, n = 1, pre) => p.evaluate(([type, sel, n, pre]) => { const el = document.querySelector(sel), mk = t => { const e = new Event(t, { bubbles: true, cancelable: true }); Object.defineProperty(e, 'touches', { value: Array(t === 'touchend' ? 0 : n).fill({ clientX: 9, clientY: 9 }) }); Object.defineProperty(e, 'changedTouches', { value: [{ clientX: 9, clientY: 9 }] }); return e; }; if (pre) el.dispatchEvent(mk(pre)); const e = mk(type); el.dispatchEvent(e); return e.defaultPrevented; }, [type, sel, n, pre]);

for (const f of ['goSelect()', 'OPT.walk=true;goTown();TALK=null', GAME, 'duelStart(DUEL_NPC[0]);TALK=null']) test(`주소창이 있어도 양옆이 안 비어요: ${f.slice(0, 26)}`, async () => { const p = await open(f), r = (await rects(p, '#game'))[0]; A.ok(r[0] <= 1 && r[2] >= 931 && r[1] <= 1 && r[3] >= 307, r.join()); });
test('싸울 때 아래 줄을 없애고 그만큼 크게 보여요 · 체력은 위에', async () => {
  const p = await open(GAME), v = await p.evaluate(() => { const y = []; const P = CanvasRenderingContext2D.prototype, o = P.fillText; P.fillText = function (s, a, b) { if (this === mctx && /^(HP|MP)/.test(s)) { const m = this.getTransform(); y.push((m.d * b + m.f) / cv.height); } return o.apply(this, arguments); }; return new Promise(r => setTimeout(() => { P.fillText = o; r({ y, k: cv.getBoundingClientRect().height / CFG.floorBot }); }, 250)); });
  A.ok(v.y.length >= 2 && v.y.every(q => q < .25), JSON.stringify(v.y.slice(0, 4))); A.ok(v.k > 308 / 480, 'k ' + v.k);
});
test('방 끝에 가도 내 캐릭터가 단추나 스틱에 안 가려요', async () => {
  for (const h of [308, 430]) for (const f of [GAME, 'duelStart(DUEL_NPC[0]);TALK=null']) for (const side of [0, 1]) {
    const p = await open(f, { h }); await p.evaluate(s => { G.enemies.forEach(e => e.x = 700); const go = () => { G.p.x = s ? RW - 30 : 30; G.p.y = 420; G.p.hp = 9999; }; go(); window.__i = setInterval(go, 10); }, side); await p.waitForTimeout(1500);
    const x = await p.evaluate(() => { const r = cv.getBoundingClientRect(); return (G.p.x - G.camX) * r.height / viewH() ; }), L = Math.min(...(await rects(p, '#touch .btns button:not(.awk):not(.pt)')).map(r => r[0])), R = (await rects(p, '#touch .base'))[0][2]; await cx.close();
    if (side) A.ok(x < L, `${h} ${f.slice(0, 9)} 오른쪽 ${x} < ${L}`); else A.ok(x > R, `${h} ${f.slice(0, 9)} 왼쪽 ${x} > ${R}`);
  }
});
test('결투에서는 상대도 단추에 안 가려요', async () => { const p = await open('duelStart(DUEL_NPC[0]);TALK=null'); await p.evaluate(() => { const go = () => { G.p.x = RW / 2 - 200; G.duel.e.x = RW / 2 + 200; G.p.hp = 9999; G.p.y = G.duel.e.y = 420; }; go(); setInterval(go, 8); }); await p.waitForTimeout(1500); const x = await p.evaluate(() => { const r = cv.getBoundingClientRect(); return [G.p.x, G.duel.e.x].map(x => (x - G.camX) * r.height / viewH()); }), L = Math.min(...(await rects(p, '#touch .btns button')).map(r => r[0])), R = (await rects(p, '#touch .base'))[0][2]; A.ok(x[0] > R && x[1] < L, [x, R, L].join()); });
test('두 손가락 · 두 번 톡으로 화면이 확대되지 않아요', async () => {
  const p = await open(GAME); for (const s of ['#stage', '#game', '#touch .big', '#touch .stick']) { if (s === '#touch .stick') await p.waitForTimeout(400); A.equal(await fired(p, 'gesturestart', s), true, 'gesture ' + s); A.equal(await fired(p, 'touchmove', s, 2), true, 'move ' + s); A.equal(await fired(p, 'touchend', s, 1, 'touchend'), true, 'double ' + s); }
  await p.evaluate(() => { goTown(); TALK = null; duOpen(); }); await p.waitForTimeout(200); A.equal(await fired(p, 'touchmove', '#duBody button', 1), false, '목록은 굴러가야 해요'); A.equal(await fired(p, 'touchmove', '#du button', 2), true);
});
test('그래도 확대됐으면 스스로 되돌려요', async () => { const p = await open(GAME), v = await p.evaluate(() => { const m = document.querySelector('meta[name=viewport]'), seen = []; new MutationObserver(() => seen.push(m.content)).observe(m, { attributes: true }); Object.defineProperty(visualViewport, 'scale', { value: 1.5, configurable: true }); visualViewport.dispatchEvent(new Event('resize')); return new Promise(r => setTimeout(() => r(seen), 500)); }); A.ok(v.some(s => /maximum-scale=1\b/.test(s)), v.join(' | ')); });
test('단추는 낮은 화면에서도 크고, 화면 안에서 안 겹쳐요', async () => {
  for (const h of [308, 375, 430]) { const p = await open(GAME, { h }), r = await rects(p, '#touch .btns button,#touch .top button'); await cx.close(); A.equal(r.length, 11); for (const q of r) A.ok(q[2] - q[0] >= 40 && q[3] - q[1] >= 36 && q[0] >= 0 && q[1] >= 0 && q[2] <= 932 && q[3] <= h, h + ' ' + q.join());
    for (let i = 0; i < 10; i++) for (let j = i + 1; j < 10; j++) { const c = q => [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2, (q[2] - q[0]) / 2], [a, d] = [c(r[i]), c(r[j])]; A.ok(Math.hypot(a[0] - d[0], a[1] - d[1]) >= a[2] + d[2] - 1, `${h} ${i} ${j}`); } }
});
test('첫 화면 제목을 단추가 안 가려요', async () => { const p = await open('goSelect()'), r = await rects(p, '.ui button'); const right = await p.evaluate(() => { const r = cv.getBoundingClientRect(); return r.left + r.width / 2 + 125 * r.height / 540; }); A.ok(r[0][0] > right, r[0][0] + ' > ' + right); });
test('아이폰에서 전체 화면을 누르면 넓게 쓰는 방법이 나오고, 주소창이 접히면 저절로 닫혀요', async () => {
  const p = await open('goSelect()'); await p.tap('#fs'); await p.waitForTimeout(200); let t = await p.evaluate(() => document.getElementById('wide').innerText); A.match(t, /위로 쓸어/); A.match(t, /홈 화면에 추가/);
  A.ok(await p.evaluate(() => document.documentElement.scrollHeight > innerHeight + 200), '쓸어 올릴 자리'); A.equal(await fired(p, 'touchmove', '#wide'), false);
  await p.setViewportSize({ width: 932, height: 430 }); await p.waitForTimeout(500); A.equal(await p.evaluate(() => getComputedStyle(document.getElementById('wide')).display), 'none'); A.ok((await rects(p, '#game'))[0][3] >= 429);
});
test('안내는 처음 한 번만 저절로 나와요 · 안드로이드는 안 나와요', async () => {
  const go = async ua => { cx = await b.newContext({ viewport: { width: 932, height: 308 }, screen: { width: 430, height: 932 }, hasTouch: true, isMobile: true, userAgent: ua }); const p = await cx.newPage(), on = () => p.evaluate(() => { const e = document.getElementById('wide'); return !!e && getComputedStyle(e).display !== 'none'; }); await p.goto(`http://localhost:${srv.address().port}/index.html`); await p.waitForTimeout(900); const a = await on(); if (a) await p.tap('#wide .no'); await p.reload(); await p.waitForTimeout(900); const r = [a, await on()]; await cx.close(); return r.join(); };
  A.equal(await go(UA), 'true,false'); A.equal(await go('Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/140 Mobile Safari/537.36'), 'false,false');
});
test('홈 화면에 추가하면 캐릭터가 따라가요 · 이미 있는 저장은 안 건드려요', async () => {
  let p = await open('slot().name="옮김이";goSelect()'); await p.tap('#fs'); await p.waitForTimeout(600); const hash = await p.evaluate(() => location.hash); A.match(hash, /^#save=/); A.equal(await p.evaluate(() => !!document.querySelector('link[rel=manifest]')), false); await cx.close();
  p = await open('0', { seed: false, hash }); A.equal(await p.evaluate(() => SAVE.slots[0] && SAVE.slots[0].name), '옮김이'); await cx.close();
  p = await open('0', { seed: true, hash }); A.notEqual(await p.evaluate(() => SAVE.slots[0].name), '옮김이'); await cx.close();
  p = await open('0', { seed: false, hash: '#save=깨진글' }); A.equal(await p.evaluate(() => SAVE.slots.length), 0);
});
test('스틱: 멀리 밀었다가 조금만 되돌려도 바로 돌아서요', async () => {
  const p = await open(GAME), r = (await rects(p, '#touch .base'))[0], x = (r[0] + r[2]) / 2, y = (r[1] + r[3]) / 2; const go = (t, x, y) => p.evaluate(([t, x, y]) => { const s = document.querySelector('#touch .stick'); s.setPointerCapture = () => {}; s.dispatchEvent(new PointerEvent(t, { pointerId: 7, clientX: x, clientY: y, bubbles: true, cancelable: true })); return [keys.has('left'), keys.has('right')].join(); }, [t, x, y]);
  await go('pointerdown', x, y); A.equal(await go('pointermove', x + 190, y), 'false,true'); A.equal(await go('pointermove', x + 90, y), 'true,false'); await go('pointerup', x, y);
});
test('결투장 창이 열리면 조작 단추는 숨고, 창은 화면을 다 써요', async () => { const p = await open('OPT.walk=true;goTown();TALK=null;duOpen()'); A.equal((await rects(p, '#touch .stick')).length, 0); const r = (await rects(p, '#du .win'))[0]; A.ok(r[3] - r[1] >= 300 && r[2] - r[0] >= 760, r.join()); });
test('빈 칸 · 이야기 창에도 키보드 말이 없어요', async () => {
  const words = p => p.evaluate(() => { const P = CanvasRenderingContext2D.prototype, o = P.fillText, m = new Set(); P.fillText = function (s) { if (this === mctx) m.add(String(s)); return o.apply(this, arguments); }; return new Promise(r => setTimeout(() => { P.fillText = o; r([...m].filter(s => /Enter|Esc|A~F/.test(s))); }, 300)); });
  let p = await open('SAVE.slots=[];goSelect()'); A.deepEqual(await words(p), []); await cx.close(); p = await open('newGame(DUNGEONS[0]);TALK=null;startTalk&&0;TALK={lines:[["h","가나다"]],i:0,t:9,n:9}').catch(() => null); await cx.close();
  p = await open(GAME + ';setInterval(()=>{G.p.z=40},5)'); A.deepEqual(await words(p), []);
});
test('태블릿과 컴퓨터는 예전 그대로', async () => { for (const o of [{ w: 1024, h: 768 }, { w: 1400, h: 700, touch: false }]) { const p = await open(GAME, { ...o, ua: null }); A.deepEqual(await p.evaluate(() => [viewH(), W]), [540, 960]); await cx.close(); } });
test('오류가 없어요', () => A.deepEqual([...new Set(errs)], []));
