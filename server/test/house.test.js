import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { House } from '../src/house.js';

function setup() {
  const s = new DatabaseSync(':memory:'), clock = { t: 1e12 }; let n = 0;
  const db = { all: (q, ...a) => s.prepare(q).all(...a), run: (q, ...a) => { s.prepare(q).run(...a); }, tx: f => { s.exec('BEGIN'); try { const r = f(); s.exec('COMMIT'); return r; } catch (e) { s.exec('ROLLBACK'); throw e; } } };
  const h = new House(db, { now: () => clock.t, rand: () => 'rnd' + String(++n).padStart(8, '0') });
  const P = {};
  for (const k of ['a', 'b', 'c']) { const { pid } = h.newPlayer('hash-' + k, k); P[k] = pid; h.join('hash-' + k, '별명' + k); }
  let op = 0;
  const call = (k, body) => h.call(P[k], { id: 'op-' + String(++op).padStart(6, '0'), dev: 'device-' + k, ...body });
  let u = 0;
  const gear = (o = {}) => ({ uid: 'uid-' + String(++u).padStart(6, '0'), s: 'acc', r: 1, lv: 1, b: 3, o: [['atk', 3]], ch: 'aren', n: '반지', ...o });
  const put = (k, o = {}, it = gear()) => call(k, { op: 'put', item: it, start: 100, hours: 24, ...o });
  const mail = k => call(k, { op: 'state' }).mail;
  return { h, db, clock, P, call, gear, put, mail, hour: x => { clock.t += x * 3600e3; } };
}
const gold = m => m.filter(x => x.gold).reduce((a, x) => a + x.gold, 0);

test('입찰하고 밀리면 골드가 돌아와요. 끝나면 수수료 10%', () => {
  const t = setup(), { lid } = t.put('a');
  assert.equal(t.call('b', { op: 'bid', lid, amount: 100, pay: 100 }).ok, true);
  assert.equal(t.call('c', { op: 'bid', lid, amount: 109, pay: 109 }).err, 'low');
  assert.equal(t.call('c', { op: 'bid', lid, amount: 110, pay: 110 }).ok, true);
  assert.equal(gold(t.mail('b')), 100);
  t.hour(25);
  assert.equal(gold(t.mail('a')), 99);
  const won = t.mail('c'); assert.equal(won.length, 1); assert.equal(won[0].kind, 'won'); assert.equal(won[0].item.n, '반지');
  assert.equal(t.call('a', { op: 'state' }).list.length, 0);
});
test('입찰 간격은 5%', () => {
  const t = setup(), { lid } = t.put('a', { start: 1000 });
  t.call('b', { op: 'bid', lid, amount: 1001, pay: 1001 });
  assert.equal(t.call('c', { op: 'state' }).list[0].next, 1052);
});
test('즉시 구매는 한 사람만, 두 번째 사람은 거절', () => {
  const t = setup(), { lid } = t.put('a', { buy: 500 });
  assert.equal(t.call('b', { op: 'bid', lid, amount: 500, pay: 500 }).sold, true);
  assert.equal(t.call('c', { op: 'bid', lid, amount: 500, pay: 500 }).err, 'gone');
  assert.equal(gold(t.mail('a')), 450); assert.equal(t.mail('b').length, 1); assert.equal(t.mail('c').length, 0);
});
test('1등은 즉시 구매만 되고 차액만 내요', () => {
  const t = setup(), { lid } = t.put('a', { buy: 500 });
  t.call('b', { op: 'bid', lid, amount: 100, pay: 100 });
  assert.equal(t.call('b', { op: 'bid', lid, amount: 200, pay: 100 }).err, 'top');
  assert.equal(t.call('b', { op: 'bid', lid, amount: 500, pay: 500 }).err, 'pay');
  assert.equal(t.call('b', { op: 'bid', lid, amount: 500, pay: 400 }).sold, true);
  assert.equal(gold(t.mail('b')), 0); assert.equal(gold(t.mail('a')), 450);
});
test('즉시 구매가 바로 아래면 다음 값은 즉시 구매가', () => {
  const t = setup(), { lid } = t.put('a', { start: 100, buy: 105 });
  t.call('b', { op: 'bid', lid, amount: 100, pay: 100 });
  assert.equal(t.call('c', { op: 'state' }).list[0].next, 105);
  assert.equal(t.call('c', { op: 'bid', lid, amount: 106, pay: 106 }).err, 'over');
  assert.equal(t.call('c', { op: 'bid', lid, amount: 105, pay: 105 }).sold, true);
  assert.equal(gold(t.mail('b')), 100);
});
test('같은 요청 번호를 다시 보내면 한 번만 처리하고 같은 답', () => {
  const t = setup(), it = t.gear(), b = { op: 'put', id: 'same-put-1', item: it, start: 100, hours: 24 };
  const r1 = t.call('a', b), r2 = t.call('a', b); assert.deepEqual(r1, r2); assert.equal(t.call('a', { op: 'state' }).list.length, 1);
  const q = { op: 'bid', id: 'same-bid-1', lid: r1.lid, amount: 100, pay: 100 };
  assert.deepEqual(t.call('b', q), t.call('b', q)); assert.equal(gold(t.mail('b')), 0);
  t.hour(25); assert.equal(t.call('b', q).ok, true);
  assert.equal(t.call('c', q).err, 'other');
});
test('마감이 지나면 입찰이 거절되고, 안 팔리면 장비가 돌아와요', () => {
  const t = setup(), { lid } = t.put('a'); t.hour(24);
  assert.equal(t.call('b', { op: 'bid', lid, amount: 100, pay: 100 }).err, 'gone');
  const m = t.mail('a'); assert.equal(m[0].kind, 'back'); assert.equal(gold(m), 0);
});
test('마감 5분 안의 입찰은 5분으로 늘려요', () => {
  const t = setup(), { lid } = t.put('a'); t.clock.t += 24 * 3600e3 - 60e3;
  t.call('b', { op: 'bid', lid, amount: 100, pay: 100 });
  assert.equal(t.call('b', { op: 'state' }).list[0].end, t.clock.t + 300e3);
});
test('취소는 입찰이 없을 때만, 내 것만', () => {
  const t = setup(), { lid } = t.put('a'), q = t.put('a');
  assert.equal(t.call('b', { op: 'cancel', lid }).err, 'gone');
  t.call('b', { op: 'bid', lid, amount: 100, pay: 100 });
  assert.equal(t.call('a', { op: 'cancel', lid }).err, 'bids');
  assert.equal(t.call('a', { op: 'cancel', lid: q.lid }).ok, true); assert.equal(t.mail('a')[0].kind, 'back');
});
test('내 매물에는 입찰 못 해요 · 매물은 5개까지', () => {
  const t = setup(), { lid } = t.put('a');
  assert.equal(t.call('a', { op: 'bid', lid, amount: 100, pay: 100 }).err, 'mine');
  for (let i = 0; i < 4; i++) assert.equal(t.put('a').ok, true);
  assert.equal(t.put('a').err, 'max');
});
test('틀린 값은 거절', () => {
  const t = setup();
  for (const o of [{ start: 1 }, { start: 1e8 + 1 }, { start: 100.5 }, { start: '100' }, { hours: 13 }, { buy: 100 }, { buy: 50 }, { buy: 1e8 + 1 }]) assert.equal(t.put('a', o).err, 'bad', JSON.stringify(o));
  for (const o of [{ r: 6 }, { s: 'hat' }, { lk: true }, { uid: '' }, { o: [['atk', 999]] }, { n: 'x'.repeat(21) }, { en: 16 }, { u: '<b>' }]) assert.equal(t.put('a', {}, t.gear(o)).err, 'item', JSON.stringify(o));
  const { lid } = t.put('a');
  for (const a of [-5, NaN, '100', 1e12, 100.5]) assert.equal(t.call('b', { op: 'bid', lid, amount: a, pay: a }).ok, false);
  assert.equal(t.call('b', { op: 'bid', lid, amount: 100, pay: 1 }).err, 'pay');
  assert.equal(t.call('b', { op: 'nope' }).err, 'bad');
});
test('복사한 장비는 못 올려요', () => {
  const t = setup(), it = t.gear(), { lid } = t.put('a', { buy: 200 }, it);
  assert.equal(t.put('a', {}, it).err, 'dup');
  t.call('b', { op: 'bid', lid, amount: 200, pay: 200 });
  assert.equal(t.put('a', {}, it).err, 'moved');
  assert.equal(t.put('b', {}, it).err, 'dup', '아직 안 받은 장비');
  const m = t.mail('b')[0]; t.call('b', { op: 'claim', mid: m.mid }); t.call('b', { op: 'ack', mid: m.mid });
  assert.equal(t.put('b', {}, it).ok, true);
});
test('받기는 한 기기에만 배정되고, 알리면 사라져요', () => {
  const t = setup(); const { lid } = t.put('a'); t.call('a', { op: 'cancel', lid });
  const { mid } = t.mail('a')[0];
  assert.equal(t.call('b', { op: 'claim', mid }).err, 'gone');
  assert.equal(t.call('a', { op: 'claim', mid }).item.n, '반지');
  assert.equal(t.call('a', { op: 'claim', mid }).item.n, '반지', '같은 기기는 다시 물어볼 수 있어요');
  assert.equal(t.call('a', { op: 'claim', mid, dev: 'device-zz' }).err, 'device');
  assert.equal(t.call('a', { op: 'ack', mid, dev: 'device-zz' }).err, 'device');
  t.h.admin({ op: 'free', mid }); assert.equal(t.call('a', { op: 'claim', mid, dev: 'device-zz' }).ok, true);
  assert.equal(t.call('a', { op: 'ack', mid, dev: 'device-zz' }).ok, true); assert.equal(t.mail('a').length, 0);
  assert.equal(t.call('a', { op: 'ack', mid, dev: 'device-zz' }).ok, true, '두 번 알려도 괜찮아요');
});
test('멈춘 사람은 거래 못 하지만 받을 수는 있어요', () => {
  const t = setup(), { lid } = t.put('a'); t.call('b', { op: 'bid', lid, amount: 100, pay: 100 }); t.call('c', { op: 'bid', lid, amount: 110, pay: 110 });
  t.h.admin({ op: 'ban', pid: t.P.b, on: true });
  assert.equal(t.put('b').err, 'ban'); assert.equal(t.call('b', { op: 'bid', lid, amount: 200, pay: 200 }).err, 'ban');
  assert.equal(t.call('b', { op: 'claim', mid: t.mail('b')[0].mid }).gold, 100);
});
test('관리자가 매물을 내리면 입찰 골드도 장비도 돌아가요', () => {
  const t = setup(), { lid } = t.put('a'); t.call('b', { op: 'bid', lid, amount: 100, pay: 100 });
  assert.equal(t.h.admin({ op: 'pull', lid }).ok, true);
  assert.equal(gold(t.mail('b')), 100); assert.equal(t.mail('a')[0].kind, 'back'); assert.equal(gold(t.mail('a')), 0);
});
test('코드 · 별명', () => {
  const t = setup(); t.h.newPlayer('hash-d', 'dddd');
  assert.equal(t.h.join('nope').err, 'code'); assert.equal(t.h.join('hash-d').err, 'nick');
  assert.equal(t.h.join('hash-d', '별명a').err, 'taken'); assert.equal(t.h.join('hash-d', '아').err, 'nick');
  assert.equal(t.h.join('hash-d', '별명d').ok, true); assert.equal(t.h.join('hash-d', '바꾸기').nick, '별명d');
  const p = t.h.join('hash-d').pid; t.h.recode(p, 'hash-e', 'eeee');
  assert.equal(t.h.join('hash-d').err, 'code'); assert.equal(t.h.join('hash-e').pid, p);
});
test('마구 거래해도 골드와 장비 합이 맞아요', () => {
  const t = setup(), K = ['a', 'b', 'c'], bag = { a: 0, b: 0, c: 0 }; let paid = 0, items = 0, seed = 7; const rnd = n => (seed = seed * 48271 % 2147483647) % n;
  for (let i = 0; i < 3000; i++) {
    const k = K[rnd(3)], L = t.call(k, { op: 'state' }).list, l = L[rnd(Math.max(1, L.length))], w = rnd(10);
    if (w < 3) { if (t.put(k, { buy: rnd(2) ? 400 : undefined, hours: [12, 24, 48][rnd(3)] }).ok) items++; }
    else if (w < 8 && l) { const amount = l.buy && !rnd(4) ? l.buy : l.next, pay = amount - (l.top ? l.price : 0); if (t.call(k, { op: 'bid', lid: l.lid, amount, pay }).ok) paid += pay; }
    else if (w === 8 && l) t.call(k, { op: 'cancel', lid: l.lid });
    else t.hour(rnd(9));
    for (const m of t.mail(k)) if (rnd(2)) { t.call(k, { op: 'claim', mid: m.mid }); t.call(k, { op: 'ack', mid: m.mid }); bag[k] += m.gold; if (m.item) items--; }
  }
  t.hour(100); let left = 0; for (const k of K) for (const m of t.mail(k)) { bag[k] += m.gold; if (m.item) left++; }
  const fees = t.db.all('SELECT COALESCE(SUM(fee),0) f FROM listings')[0].f;
  assert.equal(left, items); assert.equal(bag.a + bag.b + bag.c + fees, paid); assert.ok(fees > 0);
});
