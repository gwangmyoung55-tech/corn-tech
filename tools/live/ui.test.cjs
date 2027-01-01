// 결투장 실시간 탭: 만들기 → 들어가기 → 준비 → 시작, 안내 글
const test = require('node:test'), A = require('node:assert/strict'), { rooms } = require('./harness.cjs'), SHOT = process.env.SHOT;
let R; test.before(async () => { R = await rooms(); }); test.after(() => R && R.close());
const tab = async p => { await p.pg.evaluate(() => { TALK = null; if (scene !== 'town') goTown(); duOpen(); }); await click(p, '실시간'); };
const click = async (p, t) => { await p.till(t => [...document.querySelectorAll('#du button')].some(b => b.textContent.includes(t) && !b.disabled), t); await p.pg.evaluate(t => [...document.querySelectorAll('#du button')].find(b => b.textContent.includes(t) && !b.disabled).click(), t); };
const see = (p, t, ms) => p.till(t => document.getElementById('du').innerText.includes(t), t, ms), text = p => p.pg.evaluate(() => document.getElementById('du').innerText);
const shot = async (p, n) => { if (SHOT) await p.pg.screenshot({ path: `${SHOT}/live-${n}.png` }); };
const fits = p => p.pg.evaluate(() => { const bs = [...document.querySelectorAll('#du .bar button')].map(b => b.getBoundingClientRect()), lap = bs.some((a, i) => bs.some((b, j) => j > i && a.right > b.left + 1 && b.right > a.left + 1)), w = document.querySelector('#du .win'), r = w.getBoundingClientRect(); return { lap, tall: r.height > 400, out: [...w.querySelectorAll('button,input,.rw,h2,p')].filter(e => { const q = e.getBoundingClientRect(); return q.width && (q.left < r.left - 1 || q.right > r.right + 1); }).map(e => e.textContent), low: [...w.querySelectorAll('button,input')].filter(e => e.getBoundingClientRect().height < 44).map(e => e.textContent || e.id) }; });

test('만들기 → 번호 → 들어가기 → 준비 둘 → 3초 → 시작 → 끝 → 한 판 더 → 나가기', async () => {
  const a = await R.join('가온'), b = await R.join('나래', { phone: true }); await tab(a); await tab(b); await see(a, '열린 방'); await shot(b, 'list0'); A.deepEqual(await fits(b), { lap: false, tall: true, out: [], low: [] });
  await click(a, '방 만들기'); await click(a, '비밀번호 없이'); await see(a, '상대를 기다리는 중'); const no = await a.pg.evaluate(() => LN.no); A.ok((await text(a)).includes(no)); await see(b, a.me); await shot(a, 'room'); await shot(b, 'list');
  await b.pg.fill('#duNo', no); await b.pg.press('#duNo', 'Enter'); await see(a, b.me); await click(a, '준비 완료'); await see(a, '준비했어요'); await see(b, '준비했어요'); A.deepEqual(await fits(b), { lap: false, tall: true, out: [], low: [] }); await shot(b, 'ready');
  await click(b, '준비 완료'); await a.till(() => scene === 'game' && G && G.duel && G.duel.live && G.duel.ph === 'fight', null, 12000); await b.till(() => scene === 'game' && G && G.duel && G.duel.ph === 'fight'); A.deepEqual(await a.pg.evaluate(() => [duIsOpen(), G.duel.foe.nick]), [false, b.me]);
  await b.pg.evaluate(() => { window.__k = setInterval(() => { if (G && G.duel && G.duel.ph === 'fight') { G.p.hp = 0; G.p.state = 'down'; G.p.st = 0; } }, 50); }); for (const p of [a, b]) await p.till(() => G.mode === 'clear', null, 15000); A.deepEqual([await a.pg.evaluate(() => G.duel.res), await b.pg.evaluate(() => G.duel.res)], ['me', 'foe']); await a.pg.waitForTimeout(1200); await shot(a, 'end');
  await b.pg.evaluate(() => clearInterval(__k)); for (const p of [a, b]) await p.pg.evaluate(() => pressed.add('restart')); for (const p of [a, b]) await p.till(() => G.mode === 'play' && G.duel.live && G.duel.ph === 'fight', null, 8000);
  await b.pg.evaluate(() => goTown()); await a.till(() => G && G.mode === 'clear' && G.duel.res === 'me', null, 5000); await a.pg.waitForTimeout(1100); await a.pg.evaluate(() => pressed.add('start')); await see(a, '방 만들기', 8000); A.equal(await a.pg.evaluate(() => DU.tab), 'live');
});
test('준비한 뒤 상대가 나가면 다시 기다려요 · 준비를 풀 수도 있어요', async () => {
  const a = await R.join('다솜'), b = await R.join('라온'); await tab(a); await tab(b); await click(a, '방 만들기'); await click(a, '비밀번호 없이'); await see(a, '상대를 기다리는 중'); await see(b, a.me); await b.pg.evaluate(n => [...document.querySelectorAll('#du .rw')].find(r => r.textContent.includes(n)).querySelector('button').click(), a.me); await click(a, '준비 완료'); await see(b, '준비했어요'); await click(a, '준비 풀기'); await b.till(() => !document.getElementById('du').innerText.includes('준비했어요'));
  await click(a, '준비 완료'); await click(b, '나가기'); await see(a, '상대를 기다리는 중'); A.ok(!(await text(a)).includes('준비했어요')); await a.pg.evaluate(() => duClose()); await b.till(n => !document.getElementById('du').innerText.includes(n), a.me); A.equal(await a.pg.evaluate(() => LN.ph), 'off');
});
test('안내 글: 까닭마다 알맞은 말과 다시 되는 버튼', async () => {
  const a = await R.join('마루'); await tab(a); await see(a, '열린 방'); await a.pg.fill('#duNo', '0000'); await click(a, '들어가기'); await see(a, '없는 방'); A.ok(await a.pg.evaluate(() => [...document.querySelectorAll('#du button')].some(b => b.textContent === '방 만들기' && !b.disabled)));
  for (const [e, t] of [['full', '이미 둘이'], ['ver', '새로고침'], ['day', '오늘은'], ['busy', '방이 너무'], ['idle', '5분'], ['many', '10분'], ['kick', '내보낸'], ['pw', '비밀번호가']]) { await a.pg.evaluate(e => lnHall({ k: 'err', e }), e); await see(a, t); }
  for (const [e, t] of [['down', '분신 결투'], ['twice', '다른 창'], ['slow', '느려서']]) { await a.pg.evaluate(e => lnHall({ k: 'err', e }), e); await see(a, t); await click(a, '다시 해 보기'); await see(a, '열린 방'); }
  await a.pg.evaluate(() => { lnSet({ foe: { nick: '바다', card: lnCard() }, no: '1111', ph: 'room', err: 'link' }); }); await see(a, '지금은 실시간'); await see(a, '분신');
});
test('초대 코드가 없어도 바로 방 목록 · 별명을 다시 뽑고 기억해요 · 방 서버 주소가 비면 탭이 없어요', async () => {
  const a = await R.join('바다', { code: '' }); await tab(a); await see(a, '열린 방'); await see(a, a.me); await click(a, '다른 별명'); await a.till(o => LN.nick && LN.nick !== o, a.me); const n = await a.pg.evaluate(() => LN.nick); await a.pg.reload(); await a.pg.evaluate(() => useSlot(0)); await tab(a); await see(a, n);
  const b = await R.join('사랑', { store: { db_live_url: '' } }); await b.pg.evaluate(() => { TALK = null; goTown(); duOpen(); }); A.ok(!(await text(b)).includes('실시간'));
});
test('상대 이름은 글자로만 보여요 · 번호를 쓰는 동안 목록이 바뀌어도 안 지워져요', async () => {
  const a = await R.join('아라'); await tab(a); await see(a, '열린 방'); await a.pg.focus('#duNo'); await a.pg.keyboard.type('12'); await a.pg.evaluate(() => lnHall({ k: 'list', rooms: [{ no: '4321', nick: '<b>굵</b>', card: { cls: 'aren', job: '', lv: 3 } }, null, { no: 5 }] })); await see(a, '<b>굵</b>'); await a.pg.keyboard.type('34'); A.equal(await a.pg.inputValue('#duNo'), '1234'); A.equal(await a.pg.evaluate(() => document.querySelectorAll('#duBody b b').length), 0);
});
test('비밀번호 방: 걸고 만들기 → 잠김 표시 → 틀림 → 맞음 → 내보내기', async () => {
  const a = await R.join('가', { code: '' }), b = await R.join('나', { code: '', phone: true }); await tab(a); await tab(b); await click(a, '방 만들기'); await a.pg.fill('#duPw', '12'); await click(a, '비밀번호 걸고'); await see(a, '4~8자리'); await shot(a, 'make'); await a.pg.fill('#duPw', '4821'); await click(a, '비밀번호 걸고'); await see(a, '4821'); await shot(a, 'locked');
  await see(b, '비밀번호 방'); const no = await a.pg.evaluate(() => LN.no); await b.pg.fill('#duNo', no); await b.pg.press('#duNo', 'Enter'); await see(b, '비밀번호를 넣어'); await b.pg.fill('#duPw', '1111'); await shot(b, 'ask'); A.deepEqual(await fits(b), { lap: false, tall: true, out: [], low: [] }); await b.pg.press('#duPw', 'Enter'); await see(b, '비밀번호가 달라요'); A.equal(await b.pg.inputValue('#duPw'), ''); await b.pg.fill('#duPw', '4821'); await b.pg.press('#duPw', 'Enter'); await see(a, b.me);
  A.ok(!(await text(b)).includes('내보내기')); await shot(a, 'host'); await click(a, '내보내기'); await see(b, '내보낸'); await see(a, '상대를 기다리는 중'); await see(b, '열린 방');
});
test('게임 오류가 없어요', () => A.deepEqual(R.errs(), []));
