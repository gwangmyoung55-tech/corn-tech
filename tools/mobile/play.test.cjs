// 휴대폰으로 하기 편한지: 소리 · 겹치는 글 · 키보드 말 · 글자 크기 · 단추 · 물약 · 스킬 그림 · 이름 칸
const test = require('node:test'), A = require('node:assert/strict'), { chromium } = require('playwright'), { serve } = require('../live/harness.cjs');
let srv, b; test.before(async () => { srv = await serve(); b = await chromium.launch(); }); test.after(async () => { await b.close(); srv.close(); });
const errs = []; let cx; test.afterEach(() => cx && cx.close());
async function open(touch = true, f = '0') {
  cx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: touch, isMobile: touch }); const p = await cx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => localStorage.setItem('db_test_seed', '1'));
  await p.goto(`http://localhost:${srv.address().port}/index.html`); await p.waitForTimeout(400); await p.evaluate(f => { useSlot(0); TALK = null; (0, eval)(f); }, f); await p.waitForTimeout(350); return p;
}
const GAME = 'newGame(DUNGEONS[0]);TALK=null';
// 화면에 진짜로 그려지는 글과 크기(게임 좌표). 브라우저의 그리기 함수를 엿들어요
const drawn = p => p.evaluate(() => { const P = CanvasRenderingContext2D.prototype, o = P.fillText, m = {}; P.fillText = function (s) { if (this === mctx) m[s] = parseFloat(this.font.match(/([\d.]+)px/)[1]) * this.getTransform().a / KX; return o.apply(this, arguments); }; return new Promise(r => setTimeout(() => { P.fillText = o; r(m); }, 250)); });
const rect = (p, s) => p.evaluate(s => [...document.querySelectorAll(s)].map(e => e.getBoundingClientRect()).filter(r => r.width).map(r => [r.left, r.top, r.right, r.bottom].map(Math.round)), s);
const KEY = /방향키|Enter|Esc|Tab |Space|← →|↑ ↓|←→|↑↓|^[ZXASDFQV] +[가-힣]|[가-힣] [ASD]$|[PZR]를 | [WASDF] [가-힣]|^W |[QV]!|[CMR] ?키|R로/;

test('다른 앱으로 가면 소리가 멈추고, 돌아오면 다시 나요', async () => {
  const p = await open(true, 'audioInit();goTown()'); const go = h => p.evaluate(h => { Object.defineProperty(document, 'hidden', { value: h, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); return new Promise(r => setTimeout(() => r(AC.state), 300)); }, h);
  A.equal(await go(true), 'suspended'); A.equal(await go(false), 'running');
});
test('휴대폰 화면 어디에도 키보드 말이 없어요', async () => {
  for (const f of ['goSelect()', 'goSelect();openCreate()', 'openOpt()', GAME + ';paused=true', GAME + ";G.mode='dead';G.endT=3", 'startTower(1);TALK=null', "duelStart(DUEL_NPC[0]);TALK=null;G.mode='clear';G.endT=3;G.duel.res='me'", ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => `OPT.walk=false;goTown();TALK=null;TOWN.tab=${i}`)]) {
    const p = await open(true, f), bad = Object.keys(await drawn(p)).filter(s => KEY.test(s)); await cx.close(); A.deepEqual(bad, [], f);
  }
});
test('컴퓨터에서는 키보드 설명이 그대로 나와요', async () => { const p = await open(false, GAME + ';paused=true;hasFocus=true'), s = Object.keys(await drawn(p)).join('|'); A.match(s, /방향키/); A.match(s, /P를 누르면/); });
test('휴대폰 글자는 너무 작지 않아요', async () => { for (const f of [GAME, 'openOpt()', 'OPT.walk=false;goTown();TALK=null;TOWN.tab=4']) { const p = await open(true, f), m = await drawn(p); await cx.close(); A.deepEqual(Object.entries(m).filter(([, z]) => z < 13.4), [], f); } });
test('위쪽 단추는 누르기 쉽고, 싸울 때는 숨고, 첫 화면 제목을 안 가려요', async () => {
  let p = await open(true, 'goSelect()'); let r = await rect(p, '.ui button'); A.equal(r.length, 3); for (const q of r) A.ok(q[3] - q[1] >= 36 && q[2] - q[0] >= 44, q.join()); A.ok(r[0][0] > 844 / 2 + 130, r.join('|')); await cx.close();
  p = await open(true, GAME); A.equal((await rect(p, '.ui button')).length, 0); await p.evaluate(() => { paused = true; }); await p.waitForTimeout(150); A.equal((await rect(p, '.ui button')).length, 3); await cx.close();
  p = await open(false, GAME); A.equal((await rect(p, '.ui button')).length, 3);
});
test('물약은 오른손 자리에 있고 남은 개수가 보여요 · 결투에서는 없어요', async () => {
  const p = await open(true, 'slot().pot.hp=3;' + GAME); await p.evaluate(() => { slot().pot.hp = 3; G.p.hp = 50; }); await p.waitForTimeout(120); const r = await rect(p, '#touch [data-k=Q]'); A.equal(r.length, 1); A.ok(r[0][0] > 422 && r[0][1] > 150, r.join()); A.match(await p.textContent('#touch [data-k=Q]'), /3/);
  await p.tap('#touch [data-k=Q]'); await p.waitForTimeout(250); A.match(await p.textContent('#touch [data-k=Q]'), /2/); A.ok(await p.evaluate(() => G.p.hp > 50)); A.ok(await p.evaluate(() => { const b = document.querySelector('#touch .q1'), e = b.querySelector('b').getBoundingClientRect(), r = b.getBoundingClientRect(); return e.left > r.left + r.width * .4 && e.top > r.top + r.height * .5; }), '개수가 그림을 가려요');
  await p.evaluate(() => { duelStart(DUEL_NPC[0]); TALK = null; }); await p.waitForTimeout(200); A.equal((await rect(p, '#touch [data-k=Q]')).length, 0);
});
test('스킬 단추에 그림이 있고, 쉬는 동안 남은 초가 나와요', async () => {
  const p = await open(true, GAME), ink = () => p.evaluate(() => [...document.querySelectorAll('#touch .s1 canvas,#touch .s2 canvas,#touch .s3 canvas,#touch .s4 canvas')].map(c => c.getContext('2d').getImageData(0, 0, c.width, c.height).data.filter((v, i) => i % 4 === 3 && v > 60).length));
  const v = await ink(); A.equal(v.length, 4); A.ok(v.every(n => n > 40), v.join()); await p.evaluate(() => { G.p.cds.A = 4.2; G.p.cdMax.A = 6; }); await p.waitForTimeout(100); A.match((await p.textContent('#touch .s1')).trim(), /^[45]/);
});
test('싸움 단추끼리 안 겹치고 42픽셀보다 커요', async () => {
  const p = await open(true, GAME), r = await rect(p, '#touch .btns button'); A.equal(r.length, 10); for (const q of r) A.ok(q[2] - q[0] >= 40 && q[2] <= 844 && q[3] <= 390, q.join());
  for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) { const c = q => [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2, (q[2] - q[0]) / 2], [a, d] = [c(r[i]), c(r[j])]; A.ok(Math.hypot(a[0] - d[0], a[1] - d[1]) >= a[2] + d[2], `${i} ${j} ${r[i]} / ${r[j]}`); }
});
test('들어가기 글자가 한 줄이에요', async () => { const p = await open(true, "OPT.walk=true;goTown();TALK=null"); const r = await p.evaluate(() => { const e = document.querySelector('#touch .big'); e.textContent = '들어가기'; const g = document.createRange(); g.selectNodeContents(e); return new Set([...g.getClientRects()].map(q => Math.round(q.top))).size; }); A.equal(r, 1); });
test('이름 칸: 글자가 크고, 키보드가 올라오면 위로 올라가요', async () => {
  const p = await open(true, 'goSelect();openCreate()'); A.ok(await p.evaluate(() => parseFloat(getComputedStyle(nameIn).fontSize)) >= 16);
  await p.evaluate(() => { nameIn.focus(); Object.defineProperty(visualViewport, 'height', { value: 170, configurable: true }); visualViewport.dispatchEvent(new Event('resize')); }); await p.waitForTimeout(100); let r = (await rect(p, '#nameIn'))[0]; A.ok(r[3] <= 170, r.join());
  await p.evaluate(() => { Object.defineProperty(visualViewport, 'height', { value: 390, configurable: true }); visualViewport.dispatchEvent(new Event('resize')); }); await p.waitForTimeout(100); r = (await rect(p, '#nameIn'))[0]; A.ok(r[1] > 250, r.join());
});
test('키보드가 화면을 줄여도 그림은 안 작아져요', async () => { const p = await open(true, 'goSelect();openCreate()'); await p.evaluate(() => nameIn.focus()); await p.setViewportSize({ width: 844, height: 180 }); await p.waitForTimeout(200); A.ok(await p.evaluate(() => cv.getBoundingClientRect().height) > 380); await p.evaluate(() => nameIn.blur()); await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(200); A.ok(Math.abs(await p.evaluate(() => cv.getBoundingClientRect().height) - 390) < 2); });
test('오류가 없어요', () => A.deepEqual([...new Set(errs)], []));
