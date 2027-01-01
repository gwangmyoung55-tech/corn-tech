import test from 'node:test';
import assert from 'node:assert/strict';
import { Hall } from '../src/hall.js';
import { nickOf } from '../src/nick.js';

const CARD = { cls: 'aren', job: 'bow', lv: 30 };
function setup() {
  const c = { t: Date.UTC(2027, 0, 5, 12) }; let n = 0;
  const h = new Hall({ now: () => c.t, rand: () => (++n * .1234567) % 1 });
  const box = {}, post = out => { for (const { to, msg } of out) (box[to] ||= []).push(msg); return out; };
  const enter = (id, pid = 'p-' + id, o = {}) => post(h.enter(id, { pid, nick: '별명' + id, card: CARD, v: 1, ip: 'ip-' + id, ...o }));
  const on = (id, msg) => post(h.on(id, msg)), leave = id => post(h.leave(id)), tick = () => post(h.tick());
  const last = (id, k) => (box[id] || []).filter(m => m.k === k).at(-1), errs = id => (box[id] || []).filter(m => m.k === 'err').map(m => m.e);
  const pair = (a = 'a', b = 'b') => { enter(a); enter(b); on(a, { k: 'make' }); const no = last(a, 'room').no; on(b, { k: 'join', no }); return no; };
  return { h, c, box, enter, on, leave, tick, last, errs, pair };
}

test('방을 만들면 목록에 뜨고 번호는 네 자리', () => {
  const s = setup(); s.enter('a'); s.enter('b'); s.on('a', { k: 'make' });
  const r = s.last('a', 'room'); assert.match(r.no, /^\d{4}$/); assert.equal(r.host, true); assert.equal(r.foe, null);
  assert.deepEqual(s.last('b', 'list').rooms, [{ no: r.no, nick: '별명a', card: CARD }]);
});
test('목록에 사람 번호(pid)는 안 나가요', () => { const s = setup(); s.pair(); assert.ok(!JSON.stringify(s.box).includes('p-a')); });
test('둘이 모이면 목록에서 빠지고 둘에게 상대가 알려져요', () => {
  const s = setup(); s.enter('c'); const no = s.pair();
  assert.deepEqual(s.last('c', 'list').rooms, []);
  assert.deepEqual(s.last('a', 'room'), { k: 'room', no, host: true, foe: { nick: '별명b', card: CARD } });
  assert.deepEqual(s.last('b', 'room'), { k: 'room', no, host: false, foe: { nick: '별명a', card: CARD } });
});
test('둘이 모일 때만 둘에게 중계 이름표를 달라고 해요', () => {
  const s = setup(); s.enter('a'); s.enter('b'); assert.ok(!s.on('a', { k: 'make' }).some(o => o.msg.k === 'ice'));
  const out = s.on('b', { k: 'join', no: s.last('a', 'room').no }); assert.deepEqual(out.filter(o => o.msg.k === 'ice').map(o => o.to).sort(), ['a', 'b']);
});
test('세 번째는 full, 없는 번호는 gone', () => {
  const s = setup(), no = s.pair(); s.enter('c'); s.on('c', { k: 'join', no }); s.on('c', { k: 'join', no: 'zz' }); s.on('c', { k: 'join', no: '0000' });
  assert.deepEqual(s.errs('c'), ['full', 'gone', 'gone']);
});
test('방에 있으면서 또 만들거나 들어가면 먼저 방에서 나와요', () => {
  const s = setup(); s.enter('a'); s.on('a', { k: 'make' }); const one = s.last('a', 'room').no; s.on('a', { k: 'make' }); s.enter('b');
  assert.equal(s.last('b', 'list').rooms.length, 1); assert.notEqual(s.last('a', 'room').no, one);
});
test('자기 방에는 못 들어가요', () => { const s = setup(); s.enter('a'); s.on('a', { k: 'make' }); s.on('a', { k: 'join', no: s.last('a', 'room').no }); assert.equal(s.last('a', 'room').foe, null); });
test('같은 사람이 두 번 들어오면 먼저 것이 나가요', () => {
  const s = setup(); s.enter('a', 'me'); s.on('a', { k: 'make' }); s.enter('a2', 'me'); assert.deepEqual(s.errs('a'), ['twice']); assert.equal(s.h.on('a', { k: 'make' }).length, 0);
});
test('혼자 5분이면 닫혀요', () => {
  const s = setup(); s.enter('a'); s.on('a', { k: 'make' }); s.c.t += 299e3; s.tick(); assert.deepEqual(s.errs('a'), []);
  s.c.t += 2e3; s.tick(); assert.deepEqual(s.errs('a'), ['idle']); s.enter('b'); assert.deepEqual(s.last('b', 'list').rooms, []);
});
test('판이 다르면 ver', () => { const s = setup(); s.enter('a'); s.enter('b', 'p-b', { v: 2 }); s.on('a', { k: 'make' }); s.on('b', { k: 'join', no: s.last('a', 'room').no }); assert.deepEqual(s.errs('b'), ['ver']); });
test('sig는 같은 방 상대에게만', () => {
  const s = setup(); s.pair(); s.pair('c', 'd'); const out = s.on('a', { k: 'sig', d: { type: 'offer', sdp: 'x' } });
  assert.deepEqual(out, [{ to: 'b', msg: { k: 'sig', d: { type: 'offer', sdp: 'x' } } }]);
  s.enter('e'); assert.deepEqual(s.on('e', { k: 'sig', d: {} }), []);
});
test('나가면 남은 사람은 방장이 되어 기다려요', () => {
  const s = setup(), no = s.pair(); s.on('a', { k: 'out' }); assert.deepEqual(s.last('b', 'room'), { k: 'room', no, host: true, foe: null }); assert.equal(s.last('a', 'list').rooms.length, 1);
});
test('한 명이 끊기면 20초 남고, 같은 사람이 돌아오면 자리 그대로 다시 이어요', () => {
  const s = setup(), no = s.pair(); s.leave('a'); assert.equal(s.last('b', 'away').k, 'away'); s.c.t += 10e3; s.tick();
  const out = s.enter('a9', 'p-a'); assert.deepEqual(s.last('a9', 'room'), { k: 'room', no, host: true, foe: { nick: '별명b', card: CARD } });
  assert.deepEqual(out.filter(o => o.msg.k === 'ice').map(o => o.to).sort(), ['a9', 'b']);
});
test('20초가 넘으면 빈자리가 되고, 둘 다 끊기면 방이 없어져요', () => {
  const s = setup(); s.pair(); s.leave('a'); s.c.t += 21e3; s.tick(); assert.equal(s.last('b', 'room').foe, null); s.leave('b'); s.c.t += 21e3; s.tick(); s.enter('z'); assert.deepEqual(s.last('z', 'list').rooms, []);
});
test('하루 500경기 뒤 day, UTC 0시에 다시. 돌아온 것은 안 세요', () => {
  const s = setup(); s.pair(); s.leave('a'); s.enter('a', 'p-a'); assert.equal(s.h.used, 1); s.h.used = 500;
  s.enter('c'); s.enter('d'); s.on('c', { k: 'make' }); s.on('d', { k: 'join', no: s.last('c', 'room').no }); assert.deepEqual(s.errs('d'), ['day']);
  s.c.t += 12 * 3600e3; s.on('c', { k: 'make' }); s.on('d', { k: 'join', no: s.last('c', 'room').no }); assert.ok(s.last('d', 'room').foe);
});
test('이상한 말은 아무 일도 안 해요', () => { const s = setup(); s.enter('a'); for (const m of [null, 5, 'x', {}, { k: 'zz' }, { k: '__proto__' }, []]) assert.deepEqual(s.on('a', m), []); assert.deepEqual(s.on('nobody', { k: 'make' }), []); });
test('캐릭터 소개는 아는 칸만 남겨요', () => {
  const s = setup(); s.enter('a', 'p', { card: { cls: 'aren<b>'.repeat(9), job: 5, lv: 1e9, evil: 1 } }); s.on('a', { k: 'make' }); s.enter('b');
  const c = s.last('b', 'list').rooms[0].card; assert.deepEqual(Object.keys(c).sort(), ['cls', 'job', 'lv']); assert.ok(c.cls.length <= 12 && /^[a-z]*$/.test(c.cls)); assert.equal(c.job, ''); assert.ok(c.lv <= 99);
});
test('방이 200개면 더 못 만들어요', () => { const s = setup(); for (let i = 0; i < 201; i++) { s.enter('u' + i); s.on('u' + i, { k: 'make' }); } assert.deepEqual(s.errs('u200'), ['busy']); });
test('save → load 뒤에도 신호가 상대에게 가요', () => {
  const s = setup(); s.pair(); const h2 = new Hall({ now: () => s.c.t, rand: Math.random }); h2.load(JSON.parse(JSON.stringify(s.h.save())));
  assert.deepEqual(h2.on('b', { k: 'sig', c: 1 }), [{ to: 'a', msg: { k: 'sig', c: 1 } }]); assert.equal(h2.used, 1);
});

test('서버가 새로 켜지면 없어진 사람과 방을 정리해요', () => {
  const s = setup(); s.pair(); s.enter('c'); s.on('c', { k: 'make' }); const h = new Hall({ now: () => s.c.t, rand: Math.random }); h.load(JSON.parse(JSON.stringify(s.h.save())));
  const out = h.sync(new Set(['a'])); assert.ok(out.some(o => o.to === 'a' && o.msg.k === 'away')); assert.ok(out.every(o => o.to === 'a')); assert.equal(h.ppl.size, 1); assert.deepEqual(h.list().rooms, []);
  s.c.t += 21e3; h.tick(); assert.equal(h.rooms.size, 1); assert.equal(h.list().rooms.length, 1);
});
test('한 곳(인터넷 주소)은 하루 60번까지만 들어가요 · 날이 바뀌면 다시', () => {
  const s = setup(); s.enter('a'); s.enter('b'); s.enter('c'); s.on('a', { k: 'make' }); const no = s.last('a', 'room').no; for (let i = 0; i < 60; i++) { s.on('b', { k: 'join', no }); s.on('b', { k: 'out' }); } assert.deepEqual(s.errs('b'), []);
  s.on('b', { k: 'join', no }); assert.deepEqual(s.errs('b'), ['day']); s.on('c', { k: 'join', no }); assert.deepEqual(s.errs('c'), []); s.on('c', { k: 'out' }); s.c.t += 864e5; s.on('b', { k: 'join', no }); assert.deepEqual(s.errs('b'), ['day']);
});
test('상대가 있는지 물으면 살펴볼 연결을 알려 줘요', () => { const s = setup(); s.pair(); assert.equal(s.h.foeOf('a'), 'b'); assert.equal(s.h.foeOf('x'), null); s.leave('b'); assert.equal(s.h.foeOf('a'), null); });
test('같은 방의 같은 두 사람이면 이름표 열쇠가 같아요 (서버가 다시 써요) · 다른 사람이면 달라요', () => {
  const s = setup(), key = out => out.find(o => o.msg.k === 'ice').key; s.enter('a'); s.enter('b'); s.enter('c'); s.on('a', { k: 'make' }); const no = s.last('a', 'room').no;
  const one = key(s.on('b', { k: 'join', no })); s.on('b', { k: 'out' }); assert.equal(key(s.on('b', { k: 'join', no })), one); s.on('b', { k: 'out' }); assert.notEqual(key(s.on('c', { k: 'join', no })), one);
});

test('비밀번호 방: 목록에는 잠김만, 없이 오면 need · 틀리면 pw · 맞으면 들어가요', () => {
  const s = setup(); s.enter('a'); s.enter('b'); s.on('a', { k: 'make', pw: 'H1' }); const no = s.last('a', 'room').no; assert.equal(s.last('a', 'room').lock, true); assert.equal(s.last('b', 'list').rooms[0].lock, true); assert.ok(!JSON.stringify(s.box).includes('H1'));
  s.on('b', { k: 'join', no }); s.on('b', { k: 'join', no, pw: 'H2' }); s.on('b', { k: 'join', no, pw: {} }); assert.deepEqual(s.errs('b'), ['need', 'pw', 'need']); s.on('b', { k: 'join', no, pw: 'H1' }); assert.equal(s.last('b', 'room').no, no); assert.equal(s.h.used, 1);
});
test('비밀번호가 없는 방은 잠김 표시가 없어요 · 바뀐 방장에게도 비밀번호는 남아요', () => {
  const s = setup(); s.pair(); assert.equal(s.last('a', 'room').lock, undefined);
  const t = setup(); t.enter('a'); t.enter('b'); t.enter('c'); t.on('a', { k: 'make', pw: 'H' }); const no = t.last('a', 'room').no; t.on('b', { k: 'join', no, pw: 'H' }); t.on('a', { k: 'out' }); t.on('c', { k: 'join', no }); assert.deepEqual(t.errs('c'), ['need']);
});
test('비밀번호를 10번 틀리면 10분 동안 many · 다른 사람은 괜찮아요', () => {
  const s = setup(); s.enter('a'); s.enter('b'); s.enter('c'); s.on('a', { k: 'make', pw: 'H' }); const no = s.last('a', 'room').no; for (let i = 0; i < 10; i++) s.on('b', { k: 'join', no, pw: 'x' + i });
  s.on('b', { k: 'join', no, pw: 'H' }); assert.equal(s.errs('b').at(-1), 'many'); s.on('a', { k: 'out' }); s.on('a', { k: 'make', pw: 'H' }); const n2 = s.last('a', 'room').no; s.c.t += 601e3; s.h.rooms.get(n2).since = s.c.t; s.on('b', { k: 'join', no: n2, pw: 'H' }); assert.equal(s.last('b', 'room').no, n2);
});
test('방장만 내보낼 수 있고, 나간 사람은 그 방에 다시 못 와요', () => {
  const s = setup(), no = s.pair(); s.on('b', { k: 'kick' }); assert.ok(s.last('b', 'room').foe); s.on('a', { k: 'kick' }); assert.deepEqual(s.errs('b'), ['kick']); assert.equal(s.last('a', 'room').foe, null); assert.ok(s.box.b.at(-1).k === 'list');
  s.on('b', { k: 'join', no }); assert.deepEqual(s.errs('b'), ['kick', 'kick']); s.enter('c'); s.on('c', { k: 'join', no }); assert.equal(s.last('c', 'room').no, no); s.on('a', { k: 'kick' }); s.on('a', { k: 'kick' });
});
test('별명은 번호로만 정해요 · 12자를 안 넘어요 · 방에 있을 때는 못 바꿔요', () => {
  for (let i = 0; i < 60000; i += 7) { const n = nickOf(i); assert.ok(n.length <= 12 && /^[가-힣]+ [가-힣]+ \d\d$/.test(n), n); } for (const x of [-1, 1e99, NaN, '<b>', null, {}]) assert.match(nickOf(x), /^[가-힣]+ [가-힣]+ \d\d$/); assert.notEqual(nickOf(1), nickOf(2));
  const s = setup(); s.enter('a'); s.on('a', { k: 'nick', n: 77 }); assert.equal(s.last('a', 'in').nick, nickOf(77)); s.on('a', { k: 'make' }); s.on('a', { k: 'nick', n: 78 }); assert.equal(s.last('a', 'in').nick, nickOf(77));
});
