// 방 서버와 경매장 서버를 진짜로 띄워 연결 · 코드 확인을 봐요
const test = require('node:test'), A = require('node:assert/strict'), path = require('path'), { boot } = require('./servers.cjs');
const WS = require(path.join(__dirname, '../../server-rooms/node_modules/ws'));
let S; test.before(async () => { S = await boot({ ice: [{ urls: ['turn:127.0.0.1:1'], username: 'u', credential: 'p' }] }); }); test.after(() => S && S.close());
const card = { cls: 'aren', job: '', lv: 5 }, wait = ms => new Promise(r => setTimeout(r, ms));
function link(origin = S.origin) {
  const w = new WS(S.ws, { origin }), got = [], o = { w, got, code: null, send: m => w.send(typeof m === 'string' ? m : JSON.stringify(m)) };
  w.on('message', d => got.push(String(d) === 'pong' ? { k: 'pong' } : JSON.parse(d))); w.on('close', () => { o.shut = true; }); w.on('unexpected-response', (q, r) => { o.status = r.statusCode; }); w.on('error', () => {});
  o.till = async (f, ms = 6000) => { const t = Date.now(); while (Date.now() - t < ms) { const r = f(o); if (r) return r; await wait(20); } throw new Error('안 왔어요: ' + JSON.stringify(got).slice(0, 300)); };
  o.k = k => o.till(() => got.filter(m => m.k === k).at(-1)); o.open = () => o.till(() => w.readyState === 1); return o;
}
async function go(code, v = 1) { const o = link(); await o.open(); o.send({ k: 'hello', code, v, card }); return o; }
test('맞는 코드로 들어와 방을 만들고, 친구가 들어오면 둘에게 이름표와 신호', async () => {
  const a = await go((await S.person('가온')).code), b = await go((await S.person('나래')).code); await a.k('list'); await b.k('list'); A.equal((await a.k('in')).nick, '가온');
  a.send({ k: 'make' }); const no = (await a.k('room')).no; await b.till(() => b.got.some(m => m.k === 'list' && m.rooms.some(r => r.no === no && r.nick === '가온')));
  b.send({ k: 'join', no }); A.equal((await b.k('room')).foe.nick, '가온'); A.equal((await a.k('ice')).servers[0].username, 'u'); await b.k('ice');
  a.send({ k: 'sig', d: { type: 'offer' } }); A.deepEqual(await b.k('sig'), { k: 'sig', d: { type: 'offer' } }); b.w.close(); await a.k('away'); a.w.close();
});
test('틀린 코드 · 정지된 사람은 못 들어와요', async () => {
  const x = await go('AAAA-BBBB-CCCC'); A.equal((await x.k('err')).e, 'code'); await x.till(o => o.shut);
  const p = await S.person('정지'); A.ok((await S.admin({ op: 'ban', pid: p.pid, on: true })).ok); const y = await go(p.code); A.equal((await y.k('err')).e, 'ban'); await y.till(o => o.shut);
});
test('틀린 코드를 여러 번 넣으면 막히고, 맞는 코드는 통과해요', async () => {
  let e = ''; for (let i = 0; i < 12 && e !== 'wait'; i++) e = (await (await go('ZZZZ-ZZZZ-ZZZ' + (i % 8 + 2))).k('err')).e; A.equal(e, 'wait'); const p = await S.person('바름'); const o = await go(p.code); await o.k('in'); o.w.close();
});
test('다른 주소에서는 못 이어요', async () => { const o = link('https://evil.test'); await o.till(() => o.status); A.equal(o.status, 403); });
test('인사 전에는 아무 말도 안 듣고, 이상한 말이 쌓이면 끊어요', async () => {
  const o = link(); await o.open(); o.send({ k: 'make' }); o.send('ping'); await o.k('pong'); A.deepEqual(o.got, [{ k: 'pong' }]);
  for (let i = 0; i < 22; i++) o.send('{'); await o.till(() => o.shut);
});
test('1초에 너무 많이 보내면 끊어요', async () => { const o = await go((await S.person('빠름')).code); await o.k('in'); for (let i = 0; i < 80; i++) o.send({ k: 'zz' }); await o.till(() => o.shut); });
test('인사를 안 하면 곧 끊는다고 알려요', async () => { const o = link(); await o.open(); await o.till(() => o.got.some(m => m.e === 'slow'), 18000); });
test('기록에 초대 코드가 안 남아요', async () => { const p = await S.person('비밀'); const o = await go(p.code); await o.k('in'); o.w.close(); await wait(200); A.ok(!S.log.join('').includes(p.code)); });

test('살아 있다는 말이 없는 상대는 물어볼 때 나간 걸로 알려 줘요 · 살아 있으면 조용해요', async () => {
  const a = await go((await S.person('하나')).code), b = await go((await S.person('두리')).code); await a.k('list'); await b.k('list'); a.send({ k: 'make' }); const no = (await a.k('room')).no; b.send({ k: 'join', no }); await b.k('room');
  for (let i = 0; i < 4; i++) { b.w.send('ping'); await wait(2200); } a.send({ k: 'foe' }); await wait(500); A.ok(!a.got.some(m => m.k === 'away')); await wait(7500); a.send({ k: 'foe' }); await a.k('away'); a.w.close(); b.w.close();
});
test('인사 안 한 연결은 한 곳에서 몇 개까지만', async () => {
  const L = []; for (let i = 0; i < 14; i++) L.push(link()); await wait(1500); A.ok(L.some(o => o.status === 429), 'status ' + L.map(o => o.status)); for (const o of L) o.w.terminate();
});
