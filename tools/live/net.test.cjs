// 두 게임이 진짜 방 서버로 만나 이어지는지
const test = require('node:test'), A = require('node:assert/strict'), { rooms } = require('./harness.cjs');
let R; test.before(async () => { R = await rooms(); }); test.after(() => R && R.close()); test.afterEach(() => R.clear());   // 창이 쌓이면 느려져요
const ph = p => p.till(q => LN.ph === q, 'on');
async function meet(n1, n2) {
  const a = await R.join(n1), b = await R.join(n2); await a.pg.evaluate(() => lnOpen()); await b.pg.evaluate(() => lnOpen()); await a.till(() => LN.ph === 'in'); await b.till(() => LN.ph === 'in');
  await a.pg.evaluate(() => lnMake()); await a.till(() => LN.no); const no = await a.pg.evaluate(() => LN.no); await b.till(no => LN.rooms.some(r => r.no === no), no); await b.pg.evaluate(no => lnJoin(no), no); await ph(a); await ph(b); return { a, b, no };
}
test('만들고 들어가면 둘 다 이어져요', async () => {
  const { a, b, no } = await meet('가온', '나래'); A.deepEqual(await a.pg.evaluate(() => [LN.host, LN.foe.nick, LN.no]), [true, '나래', no]); A.deepEqual(await b.pg.evaluate(() => [LN.host, LN.foe.nick, LN.no]), [false, '가온', no]);
  // sure는 모두 차례로 · 빠른 길은 다시 안 보내요
  await b.pg.evaluate(() => { window.got = []; LN.on = m => got.push(m); }); await a.pg.evaluate(() => { for (let i = 0; i < 200; i++) lnSend({ k: 'rd', on: i }, true); lnSend({ k: 'rd', on: 999 }); });
  await b.till(() => got.filter(m => m.on < 999).length === 200); A.ok(await b.pg.evaluate(() => got.filter(m => m.on < 999).every((m, i) => m.on === i)));
  A.deepEqual(await a.pg.evaluate(() => [LN.fast.ordered, LN.fast.maxRetransmits, LN.safe.ordered, LN.safe.maxRetransmits]), [false, 0, true, null]);
  // 연결이 죽으면 스스로 다시 이어요
  await b.pg.evaluate(() => LN.pc.close()); await b.pg.evaluate(() => lnRelink()); await a.till(() => LN.links >= 2, null, 20000); await ph(a); await ph(b);
  // 방 서버만 끊겨도 싸움은 그대로 · 서버에는 다시 붙어요
  const n = await a.pg.evaluate(() => LN.links); await a.pg.evaluate(() => LN.ws.close()); await a.till(() => LN.ws && LN.ws.readyState === 1 && LN.in, null, 8000); await a.pg.waitForTimeout(800); A.deepEqual(await a.pg.evaluate(() => [LN.ph, LN.links]), ['on', n]);
  // 나가면 남은 쪽은 기다려요
  await b.pg.evaluate(() => lnOut()); await a.till(() => LN.ph === 'room' && !LN.foe); await b.till(() => LN.ph === 'in'); await b.till(no => LN.rooms.some(r => r.no === no), no);
});
test('실제 게임에서는 중계로만 이어요', async () => { const a = await R.join('다솜'); A.deepEqual(await a.pg.evaluate(() => [lnIce([{ urls: 'turn:x' }], false), LIVE_V]), [{ iceServers: [{ urls: 'turn:x' }], iceTransportPolicy: 'relay' }, 1]); });
test('못 이으면 알리고 방에 남아요', async () => {
  const init = () => { window.RTCPeerConnection = class { constructor() { this.connectionState = 'new'; } createDataChannel() { return { close() {} }; } createOffer() { return new Promise(() => {}); } close() {} }; };
  const a = await R.join('라온', { init }), b = await R.join('마루', { init }); for (const p of [a, b]) { await p.pg.evaluate(() => { LN_T.link = 1500; lnOpen(); }); await p.till(() => LN.ph === 'in'); }
  await a.pg.evaluate(() => lnMake()); await a.till(() => LN.no); await b.pg.evaluate(no => lnJoin(no), await a.pg.evaluate(() => LN.no)); await a.till(() => LN.err === 'link' && LN.ph === 'room'); await b.till(() => LN.err === 'link' && LN.ph === 'room');
});
test('틀린 코드 · 서버 쉼을 알려요', async () => {
  const a = await R.join('바다', { code: 'AAAA-AAAA-AAAA' }); await a.pg.evaluate(() => lnOpen()); await a.till(() => LN.err === 'code' && LN.ph === 'off');
  const b = await R.join('사랑', { store: { db_live_url: 'ws://localhost:1/ws' } }); await b.pg.evaluate(() => lnOpen()); await b.till(() => LN.err === 'down' && LN.ph === 'off');
});
test('Claude 링크에서는 아무 연결도 안 해요', async () => {
  const a = await R.join('아라'), H = 'https://x.claudeusercontent.com'; await a.cx.route(u => u.hostname === 'x.claudeusercontent.com', async rt => rt.fulfill({ response: await rt.fetch({ url: rt.request().url().replace(H, R.origin) }) }));
  await a.pg.addInitScript(() => { window.nWs = 0; window.WebSocket = class { constructor() { window.nWs++; } }; }); await a.pg.goto(H + '/index.html', { waitUntil: 'load' });
  A.deepEqual(await a.pg.evaluate(() => { AUME.code = 'AAAA'; lnOpen(); return [moveOld(), nWs, LN.ph, lnCan()]; }), [true, 0, 'off', false]);
});
test('받은 말 검사: 이상한 것은 버려요', async () => {
  const a = await R.join('자두'); A.deepEqual(await a.pg.evaluate(() => [{ k: 'rd', on: 1, x: 5 }, { k: 'rd', on: 1e9 }, { k: 'rd', on: null }, { k: 'rd', on: '1' }, { k: 'rd' }, { k: 'zz' }, { k: 'constructor' }, { k: 5 }, null, 'x', [], { k: 'f', f: { v: 1, cls: 'nope' } }].map(m => lnClean(m))),
    [{ k: 'rd', on: 1 }, { k: 'rd', on: 1000 }, null, null, null, null, null, null, null, null, null, null]);
  A.deepEqual(await a.pg.evaluate(() => { const g = []; LN.on = m => g.push(m); lnGot('{'); lnGot('x'.repeat(20000)); lnGot('{"k":"rd","on":3}'); for (let i = 0; i < 2000; i++) lnGot('{"k":"rd","on":4}'); return [g[0].on, g.length < 400]; }), [3, true]);
});
test('게임 오류가 없어요', () => A.deepEqual(R.errs(), []));

test('답 없는 방 서버는 스스로 끊고 다시 붙어요 · 못 붙어도 이어진 게임은 그대로', async () => {
  const { a, b } = await meet('파랑', '하양'); await a.pg.evaluate(() => { window.old = LN.ws; LN.ws.send = () => {}; }); await a.till(() => LN.ws && LN.ws !== old && LN.in, null, 16000);
  await a.pg.evaluate(() => { window.WebSocket = class { constructor() { throw Error('x'); } }; LN.ws.close(); }); await a.pg.waitForTimeout(4000); A.deepEqual(await a.pg.evaluate(() => [LN.ph, LN.want]), ['on', true]); await b.pg.evaluate(() => lnOff());
});
test('잇는 도중에 멈춰도 다음 방에서는 이어져요', async () => {
  const { a, b, no } = await meet('초록', '노랑'); await a.pg.evaluate(() => { const P = RTCPeerConnection.prototype, f = P.setRemoteDescription; P.setRemoteDescription = () => new Promise(() => { window.hung = true; }); window.fix = () => { P.setRemoteDescription = f; }; }); await b.pg.evaluate(() => { LN.pc.close(); lnRelink(); }); await a.till(() => window.hung, null, 8000);
  await b.pg.evaluate(() => lnOut()); await a.till(() => !LN.foe); await a.pg.evaluate(() => fix()); await b.till(no => LN.rooms.some(r => r.no === no), no); await b.pg.evaluate(no => lnJoin(no), no); await a.till(() => LN.ph === 'on', null, 9000); await ph(b);
});
