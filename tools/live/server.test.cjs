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
let N = 0; const mkKey = () => (++N).toString(16).padStart(32, '0');
async function go(key = mkKey(), v = 1) { const o = link(); await o.open(); o.send({ k: 'hello', key, n: N, v, card }); return o; }
test('코드 없이 들어와 방을 만들고, 친구가 들어오면 둘에게 이름표와 신호', async () => {
  const a = await go(), b = await go(); await a.k('list'); await b.k('list'); const na = (await a.k('in')).nick; A.match(na, /^[가-힣]+ [가-힣]+ \d\d$/);
  a.send({ k: 'make' }); const no = (await a.k('room')).no; await b.till(() => b.got.some(m => m.k === 'list' && m.rooms.some(r => r.no === no && r.nick === na)));
  b.send({ k: 'join', no }); A.equal((await b.k('room')).foe.nick, na); A.equal((await a.k('ice')).servers[0].username, 'u'); await b.k('ice');
  a.send({ k: 'sig', d: { type: 'offer' } }); A.deepEqual(await b.k('sig'), { k: 'sig', d: { type: 'offer' } }); b.w.close(); await a.k('away'); a.w.close();
});
test('열쇠가 이상하면 새로고침하라고 하고 끊어요', async () => { for (const k of [null, 'AAAA-BBBB-CCCC', 'g'.repeat(32), {}]) { const x = await go(k); A.equal((await x.k('err')).e, 'ver'); await x.till(o => o.shut); } });
test('같은 열쇠로 두 번 들어오면 먼저 것이 나가요 · 열쇠와 비밀번호는 남에게도 기록에도 안 나가요', async () => {
  const k = 'abcdef0123456789abcdef0123456789', a = await go(k); await a.k('in'); const b = await go(k); await b.k('in'); A.equal((await a.k('err')).e, 'twice'); const c = await go(); await c.k('list'); b.send({ k: 'make', pw: '73195' }); const no = (await b.k('room')).no; await c.till(() => c.got.some(m => m.k === 'list' && m.rooms.some(r => r.no === no && r.lock)));
  c.send({ k: 'join', no, pw: '73196' }); A.equal((await c.k('err')).e, 'pw'); c.send({ k: 'join', no, pw: '73195' }); await c.k('room'); const all = JSON.stringify([a.got, b.got, c.got]) + S.log.join(''); A.ok(!all.includes('73195') && !all.includes(k)); b.w.close(); c.w.close();
});
test('한 곳에서 붙을 수 있는 수가 있어요', async () => { const L = []; for (let i = 0; i < 26; i++) { const o = link(); L.push(o); await o.till(() => o.status || o.w.readyState === 1); if (o.status) break; o.send({ k: 'hello', key: mkKey(), n: i, v: 1, card }); await o.k('in'); } A.equal(L.at(-1).status, 429); A.ok(L.length > 15); for (const o of L) o.w.terminate(); await wait(300); });
test('다른 주소에서는 못 이어요', async () => { const o = link('https://evil.test'); await o.till(() => o.status); A.equal(o.status, 403); });
test('인사 전에는 아무 말도 안 듣고, 이상한 말이 쌓이면 끊어요', async () => {
  const o = link(); await o.open(); o.send({ k: 'make' }); o.send('ping'); await o.k('pong'); A.deepEqual(o.got, [{ k: 'pong' }]);
  for (let i = 0; i < 22; i++) o.send('{'); await o.till(() => o.shut);
});
test('1초에 너무 많이 보내면 끊어요', async () => { const o = await go(); await o.k('in'); for (let i = 0; i < 80; i++) o.send({ k: 'zz' }); await o.till(() => o.shut); });
test('인사를 안 하면 곧 끊는다고 알려요', async () => { const o = link(); await o.open(); await o.till(() => o.got.some(m => m.e === 'slow'), 18000); });

test('살아 있다는 말이 없는 상대는 물어볼 때 나간 걸로 알려 줘요 · 살아 있으면 조용해요', async () => {
  const a = await go(), b = await go(); await a.k('list'); await b.k('list'); a.send({ k: 'make' }); const no = (await a.k('room')).no; b.send({ k: 'join', no }); await b.k('room');
  for (let i = 0; i < 4; i++) { b.w.send('ping'); await wait(2200); } a.send({ k: 'foe' }); await wait(500); A.ok(!a.got.some(m => m.k === 'away')); await wait(7500); a.send({ k: 'foe' }); await a.k('away'); a.w.close(); b.w.close();
});
test('인사 안 한 연결은 한 곳에서 몇 개까지만', async () => {
  const L = []; for (let i = 0; i < 14; i++) L.push(link()); await wait(1500); A.ok(L.some(o => o.status === 429), 'status ' + L.map(o => o.status)); for (const o of L) o.w.terminate();
});
