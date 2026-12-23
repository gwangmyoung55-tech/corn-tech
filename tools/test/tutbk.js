// 조작 안내 · 저장 백업 시험 (완성도 ⑤ · ⑥)
// node tools/test/tutbk.js [save,tut,bk]
const { chromium } = require('playwright'), fs = require('fs');
const R = '/home/user/dungeon-breaker';
fs.writeFileSync(R + '/_fuzz.html', fs.readFileSync(R + '/index.html', 'utf8'));
const ONLY = process.argv[2] ? process.argv[2].split(',') : null, on = k => !ONLY || ONLY.includes(k);
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = [], ok = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await pg.goto('file://' + R + '/_fuzz.html'); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload(); await pg.waitForTimeout(900);
  await pg.evaluate(() => {
    // 손으로 프레임 돌리기: 첫 프레임에 keys를 누르고, 프레임마다 pressed를 비워요 (진짜 루프처럼)
    window.__run = (sec, ks, each) => { for (let i = 0; i < Math.round(sec * 60); i++) { if (!G || scene !== 'game') return; if (i === 0 && ks) for (const k of ks) pressed.add(k); step(1 / 60); pressed.clear(); if (each) each(); } };
    window.__cap = fn => { const L = [], f0 = mctx.fillText; mctx.fillText = function (t, x, y, w) { L.push(String(t)); return f0.call(this, t, x, y, w); }; try { fn(); } finally { delete mctx.fillText; } return L; };
    window.__ng = (dg = 0) => { useSlot(0); TOWN.dg = dg; TOWN.diff = 0; newGame(); paused = true; };   // paused: 진짜 루프가 끼어들지 않게
  });

  // ───────── 저장 바탕 ─────────
  if (on('save')) {
    const r = await pg.evaluate(() => {
      const o = {};
      o.n = [normSave(null) === null, normSave({}) === null, normSave({ slots: 3 }) === null, normSave('x') === null];
      o.n4 = normSave({ slots: [{ cls: 'nobody' }] }).slots.length;
      o.seedTut = SAVE.tut;
      SAVE.tut = 0; writeSave(); loadSave(); o.t0 = SAVE.tut;
      SAVE.tut = 1; writeSave(); loadSave(); o.t1 = SAVE.tut; o.n = o.n.every(Boolean);
      return o;
    }).catch(e => ({ err: e.message }));
    ok(!r.err, 'save: ' + r.err); ok(r.n, 'normSave가 틀린 모양을 null로'); ok(r.n4 === 0, 'normSave가 모르는 캐릭터를 걸러요 ' + r.n4);
    ok(r.seedTut === 1, '시험 씨앗 저장은 tut 1 ' + r.seedTut); ok(r.t0 === 0 && r.t1 === 1, `tut 저장 ${r.t0} ${r.t1}`);
    console.log('save', JSON.stringify(r));
  }

  // ───────── 조작 안내 ─────────
  if (on('tut')) {
    const r = await pg.evaluate(() => {
      const o = {}, fresh = (dg) => { SAVE.tut = 0; __ng(dg); };
      // 시작 조건
      fresh(0); o.start = !!G.tut && G.tut.i === 0;
      SAVE.tut = 0; useSlot(0); newGame(JOB_DG.dojo); o.dojo = G.tut == null;
      SAVE.tut = 0; useSlot(0); startTower(1); o.tower = G.tut == null;
      SAVE.tut = 1; __ng(0); o.done = G.tut == null;
      // 적이 기다려요
      fresh(0); const hp0 = G.p.hp; let atk = 0;
      for (const e of G.enemies) { e.x = G.p.x + 40; e.y = G.p.y; }
      __run(3, null, () => { for (const e of G.enemies) if (['wind', 'act'].includes(e.state)) atk++; });
      o.wait = { hp: G.p.hp === hp0, atk, n: G.enemies.length };
      // 순서: 1단계에서 공격만 하면 그대로
      fresh(0); __run(1, ['atk']); o.order = G.tut && G.tut.i;
      // 단계 진행
      fresh(0); const seq = [];
      G.p.x += 100; __run(1); seq.push(G.tut && G.tut.i);
      for (const k of ['atk', 'jump', 'dodge']) { __run(.8, [k]); seq.push(G.tut && G.tut.i); }
      __run(.8, ['S']); o.fin = G.tut && G.tut.fin > 0;
      __run(3.3); o.seq = seq; o.end = G.tut == null && SAVE.tut === 1 && JSON.parse(localStorage.getItem(SAVE_KEY)).tut === 1;
      __ng(0); o.again = G.tut == null;
      // 건너뛰기
      fresh(0); __run(.1, ['start']); o.skip = G.tut == null && SAVE.tut === 1;
      // 도중에 마을로 가면 다음에 다시
      fresh(0); goTown(); o.quit = SAVE.tut === 0; __ng(0); o.quit2 = !!G.tut;
      // 적 도움말은 안내 중엔 안 떠요
      fresh(0); G.tipQ = ['시험 도움말']; G.tipT = 0; __run(2); o.tipHeld = !(G.tipT > 0) && G.tipQ.length === 1; tutDone(); __run(.2); o.tipAfter = G.tipT > 0 && G.tip === '시험 도움말'; o.qn = G.tipQ.length;
      // 그리기: 키 글자 / 터치 글자
      fresh(0); G.tut.i = 1; const L1 = __cap(() => drawTut(1));
      const tp = document.getElementById('touch'); tp.classList.add('show'); const L2 = __cap(() => drawTut(1)); tp.classList.remove('show');
      o.drawKey = L1.includes('Z') && L1.some(s => s.includes('공격')); o.drawTouch = L2.some(s => s.includes('공격 버튼')) && !L2.includes('Z');
      o.L1 = L1.slice(0, 6); o.L2 = L2.slice(0, 6);
      // 설정 메뉴: 다시 보기
      const ti = OPT_ROWS.findIndex(q => q.k === 'tut'); SAVE.tut = 1; if (ti >= 0) optChange(ti, 1); o.opt = ti >= 0 && SAVE.tut === 0; OPT_OPEN = false;
      return o;
    }).catch(e => ({ err: e.message }));
    ok(!r.err, 'tut: ' + r.err);
    if (!r.err) {
      ok(r.start, 'tut start: 처음 일반 던전에서 시작'); ok(r.dojo, 'tut start: 체험 방은 안내 없음'); ok(r.tower, 'tut start: 탑은 안내 없음'); ok(r.done, 'tut start: 이미 봤으면 없음');
      ok(r.wait.hp && r.wait.atk === 0 && r.wait.n > 0, 'tut wait: 안내 중 적이 공격 ' + JSON.stringify(r.wait));
      ok(r.order === 0, 'tut order: 1단계에서 공격만 하면 그대로 ' + r.order);
      ok(JSON.stringify(r.seq) === '[1,2,3,4]', 'tut steps ' + JSON.stringify(r.seq)); ok(r.fin, 'tut steps: 끝 줄'); ok(r.end, 'tut steps: 끝나면 tut 저장'); ok(r.again, 'tut steps: 다시 안 나옴');
      ok(r.skip, 'tut skip: Enter로 건너뛰기'); ok(r.quit && r.quit2, 'tut quit: 도중에 나가면 다음에 다시');
      ok(r.tipHeld, 'tut tip: 안내 중 적 도움말이 떴어요'); ok(r.tipAfter, 'tut tip: 안내 뒤 도움말이 안 떴어요');
      ok(r.drawKey, 'tut draw: Z · 공격 ' + JSON.stringify(r.L1)); ok(r.drawTouch, 'tut draw: 터치 글 ' + JSON.stringify(r.L2));
      ok(r.opt, 'tut opt: 설정에서 다시 보기');
    }
    console.log('tut', JSON.stringify({ seq: r.seq, wait: r.wait, order: r.order, qn: r.qn }));
  }

  // ───────── 저장 백업 ─────────
  if (on('bk')) {
    const r = await pg.evaluate(async () => {
      const o = {}, same = (a, b) => JSON.stringify(a.slots) === JSON.stringify(b.slots);
      // 왕복
      const s = SAVE.slots[0]; s.gold = 777; s.lv = 12; s.bag.push(makeGear(10, 2, s.cls)); writeSave();
      const want = normSave(JSON.parse(JSON.stringify(SAVE))), code = await bkEncode(SAVE);
      o.fmt = /^DB[12]-[A-Za-z0-9_-]+$/.test(code); o.len = code.length;
      const ns = await bkDecode('  ' + code + '\n'); o.round = !!ns && same(ns, want);
      // 망가진 코드
      const zero = await bkEncode({ v: 2, slots: [], cur: -1 });
      o.bad = []; for (const c of ['', 'hello', 'DB2-!!!', 'DB2-' + 'A'.repeat(40), 'DB1-' + 'A'.repeat(40), zero]) o.bad.push(await bkDecode(c) === null);
      // 큰 저장: 6명 · 가방 24개
      const big = { v: 2, cur: 0, slots: [0, 1, 2, 3, 4, 5].map(i => { const q = cleanSlot({ name: '칸' + i, lv: 20 + i, gold: 123456 * i }, ORDER[i % 3]); for (let k = 0; k < 24; k++) q.bag.push(makeGear(10 + k, k % 4, q.cls)); return q; }) };
      const bigWant = normSave(JSON.parse(JSON.stringify(big))), bc = await bkEncode(big), bn = await bkDecode(bc); o.big = !!bn && same(bn, bigWant) && bn.slots.length === 6; o.bigLen = bc.length;
      // 설정 줄
      o.rows = OPT_ROWS.length; o.fit = optRowY(OPT_ROWS.length) + 30 <= 540;
      o.code = code;
      return o;
    }).catch(e => ({ err: e.message }));
    ok(!r.err, 'bk: ' + r.err);
    if (!r.err) {
      ok(r.fmt, 'bk round: 코드 모양'); ok(r.round, 'bk round: 왕복이 같아요'); ok(r.bad.every(Boolean), 'bk bad: 망가진 코드 거절 ' + JSON.stringify(r.bad));
      ok(r.big, 'bk big: 6명 · 가방 가득 왕복'); ok(r.rows === 10 && r.fit, `bk opt: 설정 ${r.rows}줄 · 화면 안 ${r.fit}`);
      console.log('bk', JSON.stringify({ len: r.len, bigLen: r.bigLen, bad: r.bad }));
      // 덮개 창: 내보내기
      await pg.evaluate(() => { OPT_OPEN = true; bkOpen('exp'); }); await pg.waitForTimeout(400);
      const ex = await pg.evaluate(() => ({ on: document.getElementById('bk').classList.contains('on'), v: document.getElementById('bkText').value }));
      ok(ex.on && ex.v.startsWith('DB'), 'bk ui exp: 창 · 코드 ' + JSON.stringify({ on: ex.on, v: ex.v.slice(0, 12) }));
      await pg.evaluate(() => bkClose());
      // 덮개 창: 가져오기 (캐릭터 2명 코드)
      const code2 = await pg.evaluate(() => bkEncode({ v: 2, cur: 0, slots: [cleanSlot({ name: '하나', gold: 4242 }, 'aren'), cleanSlot({ name: '둘' }, 'serin')] }));
      const tut0 = await pg.evaluate(() => { SAVE.tut = 1; writeSave(); bkOpen('imp'); return SAVE.tut; });
      await pg.fill('#bkText', code2); await pg.click('#bkGo'); await pg.waitForTimeout(400);
      const mid = await pg.evaluate(() => ({ msg: document.getElementById('bkMsg').textContent, go: document.getElementById('bkGo').textContent, n: SAVE.slots.length }));
      ok(mid.msg.includes('2명') && mid.go.includes('바꾸기') && mid.n === 3, 'bk ui imp: 확인 단계 ' + JSON.stringify(mid));
      await pg.click('#bkGo'); await pg.waitForTimeout(300);
      const aft = await pg.evaluate(() => ({ scene, n: SAVE.slots.length, open: document.getElementById('bk').classList.contains('on'), tut: SAVE.tut, opt: OPT_OPEN, gold: SAVE.slots[0].gold, saved: JSON.parse(localStorage.getItem(SAVE_KEY)).slots.length }));
      ok(aft.scene === 'title' && aft.n === 2 && aft.saved === 2 && !aft.open && aft.tut === tut0 && !aft.opt && aft.gold === 4242, 'bk ui imp: 바꾼 뒤 ' + JSON.stringify(aft));
      // 엉터리 코드
      await pg.evaluate(() => bkOpen('imp')); await pg.fill('#bkText', '엉터리'); await pg.click('#bkGo'); await pg.waitForTimeout(300);
      const bad = await pg.evaluate(() => ({ msg: document.getElementById('bkMsg').textContent, n: SAVE.slots.length, go: document.getElementById('bkGo').textContent }));
      ok(bad.msg.includes('못 읽') && bad.n === 2 && !bad.go.includes('바꾸기'), 'bk ui bad ' + JSON.stringify(bad));
      // 글자 칸에 친 키는 게임으로 안 가요 · Esc로 닫기
      await pg.evaluate(() => { const a = pressed.add.bind(pressed), b = keys.add.bind(keys); window.__pk = []; pressed.add = k => { __pk.push(k); return a(k); }; keys.add = k => { __pk.push('keys:' + k); return b(k); }; });
      await pg.fill('#bkText', ''); await pg.focus('#bkText'); await pg.keyboard.type('zx asdf'); await pg.keyboard.press('ArrowLeft'); await pg.keyboard.press('Enter');
      const ks = await pg.evaluate(() => ({ pk: __pk.slice(), v: document.getElementById('bkText').value }));
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(100);
      const esc = await pg.evaluate(() => { delete pressed.add; delete keys.add; return document.getElementById('bk').classList.contains('on'); });
      ok(ks.pk.length === 0 && ks.v === 'zx asd\nf', 'bk keys: 게임 키로 샘 ' + JSON.stringify(ks)); ok(!esc, 'bk keys: Esc로 닫기');
      // 던전 안에서 가져오기: 그 판 골드가 섞이지 않아요
      const mr = await pg.evaluate(async () => {
        const c = await bkEncode({ v: 2, cur: 0, slots: [cleanSlot({ name: '셋', gold: 1000 }, 'mujin')] });
        useSlot(0); TOWN.dg = 0; newGame(); paused = true; G.gold = 99999;
        bkApply(await bkDecode(c)); return { gold: SAVE.slots[0].gold, scene, g: G };
      });
      ok(mr.gold === 1000 && mr.scene === 'title' && mr.g === null, 'bk midrun ' + JSON.stringify(mr));
      // 설정 줄로 열기
      const oo = await pg.evaluate(() => { OPT_OPEN = true; const i = OPT_ROWS.findIndex(q => q.k === 'exp'); optChange(i, 1); return i; }); await pg.waitForTimeout(300);
      const op = await pg.evaluate(() => { const v = document.getElementById('bk').classList.contains('on'); bkClose(); OPT_OPEN = false; return v; });
      ok(oo >= 0 && op, 'bk opt: 설정 줄로 열기');
      await pg.screenshot({ path: '/tmp/db-test/shots/tutbk_opt.png' }).catch(() => {});
    }
  }
  console.log('ERRORS', errs); await b.close();
})();
