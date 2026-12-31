// 결투장 서버: 분신 등록 · 결과 · 순위 (경매장 장부를 건드리지 않는지도 봐요)
import test from 'node:test';
import A from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { House } from '../src/house.js';

function make() {
  const d = new DatabaseSync(':memory:'), c = { t: Date.UTC(2027, 0, 5, 3) }; let n = 0;
  const db = { all: (q, ...a) => d.prepare(q).all(...a).map(r => ({ ...r })), run: (q, ...a) => { d.prepare(q).run(...a); }, tx: f => { d.exec('BEGIN'); try { const r = f(); d.exec('COMMIT'); return r; } catch (e) { d.exec('ROLLBACK'); throw e; } } };
  const h = new House(db, { now: () => c.t, rand: () => 'r'.repeat(20) + String(++n).padStart(4, '0') }), p = {};
  for (const k of ['가온', '나래', '다솜']) { p[k] = h.newPlayer('h' + k, 'XXXX').pid; A.ok(h.join('h' + k, k).ok); }
  return { db, h, c, a: p['가온'], b: p['나래'], d: p['다솜'] };
}
const F = (o = {}) => ({ v: 1, cls: 'mujin', lv: 12, job: '', eq: {}, load: {}, skl: {}, dye: {}, ...o });
let q = 0; const id = () => 'match' + String(++q).padStart(8, '0'), end = (x, foe, res, i = id()) => x.h.call(x.a, { op: 'duelEnd', id: i, foe, res });
const ready = () => { const x = make(); A.deepEqual(x.h.call(x.b, { op: 'duelPut', f: F() }), { ok: true }); A.deepEqual(x.h.call(x.d, { op: 'duelPut', f: F({ cls: 'serin' }) }), { ok: true }); return x; };
test('처음 화면: 내 자리는 비고 남의 분신만 보여요', () => {
  const x = ready(); x.h.call(x.a, { op: 'duelPut', f: F({ cls: 'aren' }) }); const s = x.h.call(x.a, { op: 'duel' });
  A.deepEqual(s.me, { pts: 0, w: 0, l: 0, d: 0, f: F({ cls: 'aren' }) }); A.deepEqual(s.list.map(e => [e.nick, e.left, e.f.cls]).sort(), [['나래', 3, 'mujin'], ['다솜', 3, 'serin']]); A.deepEqual(s.rank, []);
});
test('다시 등록하면 바뀌어요', () => { const x = ready(); x.h.call(x.b, { op: 'duelPut', f: F({ lv: 30 }) }); A.deepEqual(x.h.call(x.a, { op: 'duel' }).list.filter(e => e.nick === '나래').map(e => e.f.lv), [30]); });
test('승점 3 · 1 · 0, 하루 세 경기, 자정(KST)에 다시', () => {
  const x = ready(); A.deepEqual(['win', 'draw', 'loss', 'win'].map(r => end(x, x.b, r)), [{ ok: true, add: 3, pts: 3, left: 2 }, { ok: true, add: 1, pts: 4, left: 1 }, { ok: true, add: 0, pts: 4, left: 0 }, { ok: true, add: 0, pts: 4, left: 0 }]);
  A.deepEqual(end(x, x.d, 'win'), { ok: true, add: 3, pts: 7, left: 2 }); const s = x.h.call(x.a, { op: 'duel' }); A.deepEqual([s.me.w, s.me.d, s.me.l, s.me.pts], [2, 1, 1, 7]); A.deepEqual(s.rank, [{ nick: '가온', pts: 7, w: 2, mine: true }]);
  x.c.t = Date.UTC(2027, 0, 5, 14, 59); A.equal(end(x, x.b, 'win').add, 0); x.c.t = Date.UTC(2027, 0, 5, 15, 0); A.deepEqual(end(x, x.b, 'win'), { ok: true, add: 3, pts: 10, left: 2 });
});
test('같은 번호는 한 번만', () => { const x = ready(), i = id(), a = end(x, x.b, 'win', i); A.deepEqual(end(x, x.b, 'win', i), a); A.equal(x.h.call(x.a, { op: 'duel' }).me.pts, 3); A.equal(x.h.call(x.d, { op: 'duelEnd', id: i, foe: x.b, res: 'win' }).err, 'other'); });
test('나 자신 · 없는 상대 · 이상한 값', () => {
  const x = ready(); x.h.call(x.a, { op: 'duelPut', f: F() }); A.equal(end(x, x.a, 'win').err, 'gone'); A.equal(end(x, 'nobody', 'win').err, 'gone'); A.equal(end(x, 5, 'win').err, 'gone'); A.equal(end(x, x.b, 'toString').err, 'bad'); A.equal(x.h.call(x.a, { op: 'duelEnd', id: 1, foe: x.b, res: 'win' }).err, 'bad');
  for (const f of [null, 1, 'x', [], F({ cls: '__proto__' }), F({ lv: 0 }), F({ lv: 41 }), F({ v: 2 }), F({ x: 'a'.repeat(3500) })]) A.equal(x.h.call(x.a, { op: 'duelPut', f }).err, 'bad');
});
test('정지된 사람은 등록 · 결과를 못 보내고 목록 · 순위에서 빠져요', () => {
  const x = ready(); end(x, x.b, 'win'); x.h.admin({ op: 'ban', pid: x.a, on: true }); A.equal(x.h.call(x.a, { op: 'duelPut', f: F() }).err, 'ban'); A.equal(end(x, x.b, 'win').err, 'ban'); A.deepEqual(x.h.call(x.b, { op: 'duel' }).rank, []);
  x.h.admin({ op: 'ban', pid: x.b, on: true }); A.deepEqual(x.h.call(x.d, { op: 'duel' }).list, []); A.equal(x.h.call(x.d, { op: 'duelEnd', id: id(), foe: x.b, res: 'win' }).err, 'gone');
});
test('순위는 위 20명, 승점 → 승리 순', () => { const x = ready(); for (let i = 0; i < 25; i++) { const c = x.h.newPlayer('z' + i, 'X').pid; x.h.join('z' + i, '손님' + i); x.h.call(c, { op: 'duelEnd', id: id(), foe: x.b, res: i % 2 ? 'win' : 'draw' }); } const r = x.h.call(x.a, { op: 'duel' }).rank; A.equal(r.length, 20); A.deepEqual(r.map(e => e.pts), r.map(e => e.pts).slice().sort((a, b) => b - a)); });
test('경매장은 그대로: 올리기 · 입찰 · 취소 · 받기, 결투는 경매장을 안 바꿔요', () => {
  const x = make(), it = u => ({ uid: 'item0000' + u, s: 'wpn', r: 1, lv: 3, b: 5, o: [], ch: 'aren', n: '검' }), call = (p, o) => x.h.call(p, o);
  const l = call(x.a, { op: 'put', id: id(), item: it(1), start: 100, hours: 12 }), l2 = call(x.a, { op: 'put', id: id(), item: it(2), start: 100, hours: 12 }); A.ok(l.ok && l2.ok); A.ok(call(x.b, { op: 'bid', id: id(), lid: l.lid, amount: 100, pay: 100 }).ok); A.ok(call(x.d, { op: 'bid', id: id(), lid: l.lid, amount: 200, pay: 200 }).ok); A.ok(call(x.a, { op: 'cancel', id: id(), lid: l2.lid }).ok);
  const dump = () => JSON.stringify(['listings', 'mail', 'items'].map(t => x.db.all('SELECT * FROM ' + t))), a = dump(); call(x.b, { op: 'duelPut', f: F() }); end(x, x.b, 'win'); call(x.a, { op: 'duel' }); A.equal(dump(), a);
  const m = call(x.b, { op: 'state' }).mail[0]; A.deepEqual([m.kind, m.gold], ['out', 100]); A.ok(call(x.b, { op: 'claim', mid: m.mid, dev: 'device01' }).ok); A.ok(call(x.b, { op: 'ack', mid: m.mid, dev: 'device01' }).ok); A.equal(call(x.b, { op: 'state' }).mail.length, 0); A.equal(call(x.a, { op: 'nope', id: id() }).err, 'bad');
  x.c.t += 13 * 36e5; A.deepEqual(call(x.d, { op: 'state' }).mail.map(e => e.kind), ['won']); A.deepEqual(call(x.a, { op: 'state' }).mail.map(e => [e.kind, e.gold]).sort(), [['back', 0], ['sold', 180]]);
});
