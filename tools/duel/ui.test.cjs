const test = require('node:test'), A = require('node:assert/strict'), { open } = require('./harness.cjs');
let g, api = () => null; test.before(async () => { g = await open({ api: b => api(b) }); await g.pg.evaluate(() => { TALK = null; goTown(); }); }); test.after(() => g.close());
const ev = (f, a) => g.pg.evaluate(f, a), wait = f => g.pg.waitForFunction(f, null, { timeout: 5000, polling: 20 });
const F = (o = {}) => ({ v: 1, cls: 'mujin', lv: 12, job: '', eq: {}, load: null, skl: {}, dye: {}, ...o });
const BASE = () => ({ ok: true, me: { pts: 4, w: 1, l: 0, d: 1, f: null }, list: [{ pid: 'p2', nick: '콩떡', f: F(), left: 2 }], rank: [{ nick: '콩떡', pts: 9, w: 3, mine: false }] });
const code = c => ev(c => { duClose(); if (scene !== 'town') goTown(); AUME.code = c; AUME.pid = c ? 'p1' : ''; AUME.nick = c ? '가온' : ''; }, c);
const win = () => ev(() => { for (let i = 0; i < 2000 && G.mode === 'play'; i++) { if (G.duel.ph === 'fight') G.duel.e.hp = 0; __step(); } return G.duel.res; });
const text = () => ev(() => document.getElementById('du').innerText), click = t => ev(t => { const b = [...document.querySelectorAll('#du button')].find(b => b.textContent.includes(t) && !b.disabled); if (!b) throw Error('단추 없음: ' + t); b.click(); }, t);
test('코드가 없어도 연습 상대 셋과 싸울 수 있어요 · 연습 승리는 안 세요', async () => {
  await code(''); await ev(() => duOpen()); const t = await text(); for (const n of ['아렌', '무진', '세린', '초대 코드']) A.ok(t.includes(n), n); const n0 = g.calls.length;
  await ev(() => document.querySelector('#du [data-foe=npc_mujin]').click()); A.deepEqual(await ev(() => [scene, G.duel.foe.nick, duIsOpen()]), ['game', '무진', false]); A.equal(await win(), 'me'); A.equal(await ev(() => SAVE.duel.win), 0); A.equal(g.calls.length, n0);
});
for (const [n, a] of [['끊김', null], ['오류 500', { status: 500 }]]) test(`서버 ${n}: 연습 상대는 그대로`, async () => { api = () => a; await code('AAAA-BBBB-CCCC'); await ev(() => duOpen()); await wait(() => /쉬어요/.test(document.getElementById('du').innerText)); await ev(() => document.querySelector('#du [data-foe=npc_aren]').click()); A.equal(await ev(() => G.duel.foe.nick), '아렌'); });
test('등록: 지금 모습이 그대로 가요', async () => {
  let got = null; api = b => { if (b.op === 'duelPut') { got = b.f; return { ok: true }; } const s = BASE(); s.me.f = got; return s; }; await code('AAAA-BBBB-CCCC'); await ev(() => duOpen()); await wait(() => document.getElementById('du').innerText.includes('콩떡')); await click('등록'); await wait(() => /등록했어요/.test(document.getElementById('du').innerText));
  A.deepEqual(got, await ev(() => JSON.parse(JSON.stringify(duelSnap(slot())))));
});
test('이상한 분신은 그 줄만 빠지고, 별명은 글자로만 보여요', async () => {
  api = () => { const s = BASE(); s.list.push({ pid: 'p3', nick: '나쁜것', f: { v: 1, cls: '__proto__' }, left: 3 }, { pid: 'p4', nick: '<img src=x onerror=window.__x=1>', f: F({ cls: 'serin' }), left: 0 }, null); return s; };
  await code('AAAA-BBBB-CCCC'); await ev(() => duOpen()); await wait(() => document.getElementById('du').innerText.includes('콩떡')); const t = await text(); A.ok(!t.includes('나쁜것')); A.ok(t.includes('<img src=x')); A.equal(await ev(() => document.querySelectorAll('#du img').length), 0); A.equal(await ev(() => window.__x), undefined);
  await click('순위'); A.ok((await text()).includes('9점'));
});
const friend = async () => { await code('AAAA-BBBB-CCCC'); await ev(() => { SAVE.duel = { win: 0, pend: [] }; duOpen(); }); await wait(() => document.querySelector('#du [data-foe=p2]')); await ev(() => document.querySelector('#du [data-foe=p2]').click()); };
test('친구를 이기면 결과를 한 번 보내고 1승 · 골드와 정수는 그대로', async () => {
  const L = []; api = b => { if (b.op === 'duelEnd') { L.push(b); return { ok: true, add: 3, pts: 7, left: 1 }; } return BASE(); }; await friend(); await ev(() => { SAVE.ach = { ...SAVE.ach }; achCheck(); }); const p = await ev(() => [slot().gold, SAVE.ess, slot().ess]);
  A.equal(await win(), 'me'); await wait(() => G.duel.note && G.duel.note.includes('+3')); await g.step(60); A.equal(L.length, 1); A.deepEqual([L[0].foe, L[0].res, /^[A-Za-z0-9_-]{8,40}$/.test(L[0].id)], ['p2', 'win', true]); A.deepEqual(await ev(() => [SAVE.duel.win, SAVE.duel.pend]), [1, []]);
  await ev(() => achCheck()); A.deepEqual(await ev(() => [slot().gold, SAVE.ess, slot().ess]), p); A.ok(await ev(() => !!ACH.find(a => a.id === 'duel1').ok())); A.ok(!await ev(() => ACH.find(a => a.id === 'duel10').ok()));
});
test('끝난 뒤 Enter → 마을, 결투장 창이 다시 열려요', async () => { await g.step(90); await ev(() => { pressed.add('start'); __step(2); }); A.deepEqual(await ev(() => [scene, duIsOpen()]), ['town', true]); });
test('답이 끊기면 남겨 두고, 다시 열면 같은 번호로 보내요', async () => {
  const L = []; let on = false; api = b => { if (b.op === 'duelEnd') { L.push(b.id); return on ? { ok: true, add: 3, pts: 7, left: 1 } : null; } return BASE(); }; await friend(); await win(); await wait(() => /나중에/.test(G.duel.note || '')); const id = await ev(() => SAVE.duel.pend[0].id); A.equal(L[0], id);
  A.equal(await ev(() => JSON.parse(localStorage.getItem(SAVE_KEY)).duel.pend[0].id), id); on = true; await code('AAAA-BBBB-CCCC'); await ev(() => duOpen()); await wait(() => !SAVE.duel.pend.length); A.ok(L.length > 1 && L.every(x => x === id)); A.equal(await ev(() => SAVE.duel.win), 1);
});
test('끊긴 채 두 번 이겨도 둘 다 차례로 보내요', async () => {
  const L = []; let on = false; api = b => { if (b.op === 'duelEnd') { if (!on) return null; L.push(b.id); return { ok: true, add: 3, pts: 3, left: 1 }; } return BASE(); }; await friend(); await win(); await wait(() => /나중에/.test(G.duel.note || ''));
  await g.step(90); await ev(() => { pressed.add('restart'); __step(2); }); await win(); await wait(() => /나중에/.test(G.duel.note || '')); const ids = await ev(() => SAVE.duel.pend.map(p => p.id)); A.equal(new Set(ids).size, 2); on = true; await code('AAAA-BBBB-CCCC'); await ev(() => duOpen()); await wait(() => !SAVE.duel.pend.length); A.deepEqual(L, ids);
});
test('결투를 마치고 C로 다른 캐릭터를 골라도 결투장으로 끌려오지 않아요', async () => { api = () => BASE(); await friend(); await win(); await g.step(90); A.equal(await ev(() => { pressed.add('char'); __step(2); goTown(); return duIsOpen(); }), false); });
test('다른 코드로 들어오면 남은 결과를 보내지 않아요', async () => { const L = []; api = b => { L.push(b.op); return BASE(); }; await code('AAAA-BBBB-CCCC'); await ev(() => { SAVE.duel.pend = [{ id: 'abcdefgh1234', pid: 'someone', foe: 'p2', res: 'win' }]; duOpen(); }); await wait(() => document.querySelector('#du [data-foe=p2]')); A.ok(!L.includes('duelEnd')); await ev(() => { SAVE.duel.pend = []; }); });
test('저장에 이상한 값이 있어도 정리돼요', async () => A.deepEqual(await ev(() => [cleanDuel(null), cleanDuel({ win: -3, pend: 5 }), cleanDuel({ win: 4.7, pend: { id: 'abcdefgh1234', pid: 'p1', foe: 'p2', res: 'hack' } })]), [{ win: 0, live: 0, pend: [] }, { win: 0, live: 0, pend: [] }, { win: 4, live: 0, pend: [] }]));
test('운영자 캐릭터는 등록 · 친구 결투를 못 해요', async () => { api = () => BASE(); await code('AAAA-BBBB-CCCC'); await ev(() => { slot().op = true; duOpen(); }); await wait(() => document.querySelector('#du [data-foe=p2]')); A.deepEqual(await ev(() => [document.querySelector('#du [data-foe=p2]').disabled, document.querySelector('#duPut').disabled, document.querySelector('#du [data-foe=npc_aren]').disabled]), [true, true, false]); await ev(() => { delete slot().op; duClose(); }); });
test('상대 얼굴이 보여요', async () => { await code(''); await ev(() => duOpen()); const L = await ev(() => [...document.querySelectorAll('#du canvas')].map(c => c.getContext('2d').getImageData(0, 0, c.width, c.height).data.filter((v, i) => i % 4 === 3 && v).length)); A.equal(L.length, 4); A.ok(L.every(n => n > 300), L.join()); });
test('건물 앞에서 열리고 X · Esc로 닫혀요 · 다른 문은 그대로', async () => {
  await code(''); for (const k of ['Escape', 'x']) { await ev(() => { const o = VIL.street.things.find(o => o.act === 'arena'); vOpenOf(o); }); A.equal(await ev(() => duIsOpen()), true); await g.pg.keyboard.press(k); A.equal(await ev(() => duIsOpen()), false, k); }
  A.deepEqual(await ev(() => { const L = VIL.street.things; return [L.filter(o => o.to).map(o => o.to), L.some(o => o.win === DG_TAB), L.filter(o => o.act === 'arena').length, VST_W]; }), [['chief', 'forge', 'shop', 'inn', 'dojo'], true, 1, 3060]); await g.step(30); A.deepEqual(g.errs, []);
});
