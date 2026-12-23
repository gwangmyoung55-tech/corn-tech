// 염색과 거울: 저장 · 칠하기 · 보이는 곳 · 거울 창 · 캡처
// node tools/test/dye.js [rules,paint,places,mirror,phone,perf,shots] — 캡처 /tmp/db-test/dye/
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const OUT = '/tmp/db-test/dye/'; fs.mkdirSync(OUT, { recursive: true });
const want = (process.argv[2] || 'rules,paint,places,mirror,phone,perf,shots').split(',');
const URL = 'file://' + path.resolve(__dirname, '../../index.html'), errs = [];
let b;
async function open(o = {}) {
  const c = await b.newContext({ viewport: { width: 960, height: 540 }, ...o }), pg = await c.newPage();
  pg.on('pageerror', e => errs.push('page: ' + e.message)); if (o.block) await pg.route(/dye_/, r => r.abort());
  await pg.goto(URL); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload();
  await pg.waitForFunction(bl => ORDER.every(k => imgReady(k)) && [...CUTS, ...JOB_CUTS].every(k => IMGS['cut_' + k].complete) && Object.values(DYE_IMG).every(q => q.complete && (bl || q.naturalWidth > 0)), !!o.block);
  return pg;
}
const T = {
  async rules() {
    const pg = await open();
    errs.push(...await pg.evaluate(async () => {
      const o = [], J = JSON.stringify, eq = (n, a, b) => { if (J(a) !== J(b)) o.push(`${n}: ${J(a)} ≠ ${J(b)}`); }; useSlot(0); const s = slot();
      eq('새 칸', s.dye, {}); eq('정리', cleanDye({ h: 'blond', c: '없음', p: 3 }), { h: 'blond' }); eq('부위 섞임', cleanDye({ h: 'c_red', c: 'blond', p: 'frost' }), { p: 'frost' }); eq('이상한 값', [cleanDye(null), cleanDye('x'), cleanDyes(3), cleanDye({ h: 'constructor' })], [{}, {}, {}, {}]);
      eq('서리 전', dyeOwn('frost'), false); SAVE.ach.dg_ice = 1; eq('서리 뒤', dyeOwn('frost'), true);
      s.gold = 99999; eq('모자람', dyeBuy(s, 'sakura'), false); eq('안 씀', s.gold, 99999); s.gold = 100000; eq('삼', dyeBuy(s, 'sakura'), true); eq('골드', s.gold, 0); s.gold = 1e6; eq('두 번', dyeBuy(s, 'sakura'), false); eq('업적 색은 못 삼', dyeBuy(s, 'flame'), false); eq('골드 그대로', s.gold, 1e6);
      s.dye = { h: 'blond', p: 'sakura' }; writeSave();
      const back = await bkDecode(await bkEncode(saveOut())); eq('백업 색', back && back.slots[0].dye, { h: 'blond', p: 'sakura' }); eq('백업 산 색', back && back.dyes, { sakura: 1 });
      loadSave(); eq('다시 열기', [slot().dye, SAVE.dyes], [{ h: 'blond', p: 'sakura' }, { sakura: 1 }]);
      const old = JSON.parse(localStorage.getItem(SAVE_KEY)); delete old.dyes; old.slots.forEach(q => delete q.dye); const n = normSave(old); eq('예전 저장', [n.slots[0].dye, n.dyes], [{}, {}]);
      makeSlot('운영', 'aren', true); slot().gold = 1e6; eq('운영자 산 것', dyeBuy(slot(), 'gold'), true); eq('진짜 저장', saveOut().dyes, { sakura: 1 }); useSlot(0); eq('돌아와도', SAVE.dyes, { sakura: 1 });
      eq('빈 색', dyeOf(newSlot()), null); for (const c of ORDER) for (const j of ['', ...JOBS[c].map(q => q.id)]) for (const k of DYE_K) if (!dyeName(c, j, k)) o.push('이름 없음 ' + c + j + k);
      for (const id of DYE_SP) if (DYES[id].a && !ACH.some(a => a.id === DYES[id].a)) o.push('업적 없음 ' + id);
      return o;
    })); await pg.context().close();
  },
  async paint() {
    const pg = await open();
    errs.push(...await pg.evaluate(() => {
      const o = [], d = { h: 'blond', c: 'c_red', p: 'frost' }, px = (im, x, y, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(im, x, y, w, h, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; };
      let n = 0;
      for (const id of ORDER) for (const row in SHEETS[id]) { const i = 0, f = SHEETS[id][row][i], c = dyeCell(id, row, i, d); if (!c || c.width !== f[2] || c.height !== f[3]) { o.push(`칸 없음 ${id}/${row}`); continue; }
        const a = px(IMGS[id], ...f.slice(0, 4)), m = px(DYE_IMG[id], ...f.slice(0, 4)), q = px(c, 0, 0, f[2], f[3]); let bad = 0, ch = 0; for (let k = 0; k < a.length; k += 4) { const same = a[k] === q[k] && a[k + 1] === q[k + 1] && a[k + 2] === q[k + 2] && a[k + 3] === q[k + 3]; if (!m[k] && !same) bad++; if (m[k] && !same) ch++; } if (bad) o.push(`${id}/${row} 밖이 바뀜 ${bad}`); if (ch < 20) o.push(`${id}/${row} 안 물듦 ${ch}`); n++; }
      for (const k of [...CUTS, ...JOB_CUTS]) { const c = dyeCut(k, d), im = IMGS['cut_' + k]; if (!c || c.width !== im.naturalWidth || c.height !== im.naturalHeight) o.push('컷인 ' + k); }
      if (DYE_CACHE.size > DYE_KEEP) o.push('캐시 ' + DYE_CACHE.size); if (n < 200) o.push('줄 수 ' + n);
      if (dyeCell('aren', 'idle', 0, null) || dyeCell('aren', '없는줄', 0, d)) o.push('없는데 칠함'); return o;
    })); await pg.context().close();
    const p2 = await open({ block: true });
    errs.push(...await p2.evaluate(() => { useSlot(0); slot().dye = { h: 'blond' }; goTown(); const o = []; if (dyeCell('aren', 'idle', 0, { h: 'blond' })) o.push('부위 그림 없는데 칠함'); if (dyeCut('aren', { h: 'blond' })) o.push('컷인도'); return o; }));
    await p2.waitForTimeout(400); await p2.context().close();
  },
  // 보이는 모든 곳: 내 캐릭터는 내 색, 동료는 원래 색
  async places() {
    const pg = await open();
    await pg.evaluate(() => {
      useSlot(0); const s = slot(); s.dye = { h: 'silver', c: 'c_red', p: 'p_gold' }; writeSave(); window.HIT = []; const L = dyeCell, C = dyeCut;
      dyeCell = (id, row, i, d) => { if (d) HIT.push('cell:' + id); return L(id, row, i, d); }; dyeCut = (id, d) => { if (d) HIT.push('cut:' + id); return C(id, d); };
      window.see = async f => { HIT.length = 0; f(); await new Promise(r => setTimeout(r, 220)); return [...new Set(HIT)].sort().join(); };
    });
    errs.push(...await pg.evaluate(async () => {
      const o = [], want = async (n, f, w) => { const g = await see(f); if (g !== w) o.push(`${n}: '${g}' ≠ '${w}'`); };
      await want('마을 창', () => { goTown(); openTown(0); }, 'cell:aren'); await want('걷는 마을', () => { OPT.walk = true; goTown(); closeTown(); }, 'cell:aren');
      await want('마을 장면', () => { VT.cast = [{ who: 'mujin', x: VT.x + 60, y: 390, face: 1 }, { who: 'serin', x: VT.x - 60, y: 390, face: 1 }]; talkStart([['mujin', '가자'], ['h', '응']].map(([who, text]) => ({ who, text })), () => {}); }, 'cell:aren');
      await want('내 얼굴', () => talkNext(1) || (TALK.i = 1), 'cell:aren,cut:aren'); TALK = null; VT.cast = null;
      await want('고르기', () => goSelect(), 'cell:aren'); useSlot(0);
      await want('던전', () => { newGame(0); TALK = null; }, 'cell:aren');
      await want('각성 컷인', () => { TALK = null; G.p.awk = 100; tryAwk(); }, 'cell:aren,cut:aren');
      await want('1장 엔딩', () => { G = null; startEnding(true); ENDING.t = endFin(ENDING) + 1; }, 'cell:aren'); ENDING = null;
{ const g = await see(() => { startFinale('end_true', true); for (let k = 0; k < 9 && !(FIN.cast && FIN.cast.length > 3); k++) { TALK = null; finNext(); } }); if (!/cell:aren/.test(g) || /mujin|serin/.test(g)) o.push('끝 장면: ' + g); if (!FIN.cast.some(q => q.who === 'mujin')) o.push('끝 장면에 동료가 없음'); FIN = null; TALK = null; }
      return o;
    })); await pg.context().close();
  },
  // 거울 창: 여는 곳 셋 · 고르기 · 사기 · 저장 · 되돌리기 (키보드와 마우스)
  async mirror() {
    const pg = await open(), ev = f => pg.evaluate(f), key = async (...L) => { for (const k of L) { await pg.keyboard.press(k); await pg.waitForTimeout(45); } };
    const eq = (n, a, w) => { if (JSON.stringify(a) !== JSON.stringify(w)) errs.push(`${n}: ${JSON.stringify(a)} ≠ ${JSON.stringify(w)}`); };
    const at = async f => { const [x, y] = await pg.evaluate(`(() => { const b = ${f}; return [b.x + b.w / 2, b.y + b.h / 2]; })()`), r = await ev(() => { const q = cv.getBoundingClientRect(); return [q.left, q.top, q.width / W]; }); await pg.mouse.click(r[0] + x * r[2], r[1] + y * r[2]); await pg.waitForTimeout(60); };
    const dye = () => ev(() => slot().dye);
    await ev(() => { useSlot(0); OPT.walk = true; goTown(); VT.fade = { t: 0, to: 'inn', from: 'street' }; }); await pg.waitForFunction(() => VT.at === 'inn' && !VT.fade); await pg.waitForTimeout(500);
    await ev(() => { VT.x = 342; VT.y = 380; }); await pg.waitForTimeout(100); eq('거울 앞', await ev(() => VT.near && VT.near.act), 'mirror');
    await key('KeyZ'); eq('여관 거울', await ev(() => !!MIR), true);
    await key('ArrowRight', 'ArrowRight'); eq('입어 보기', await ev(() => MIR.d), { h: 'blond' }); eq('아직 저장 전', await dye(), {});
    await key('KeyX'); await pg.waitForTimeout(200); eq('닫으면 그대로', [await ev(() => !!MIR), await dye()], [false, {}]);
    await key('KeyZ', 'ArrowRight', 'ArrowDown', 'ArrowRight', 'KeyZ', 'KeyZ'); await pg.waitForTimeout(200); eq('키보드 저장', [await ev(() => !!MIR), await dye()], [false, { h: 'black', c: 'c_red' }]);
    await ev(() => { openTown(GEAR_TAB); }); await pg.waitForTimeout(220); await key('KeyW'); eq('장비 탭 W', await ev(() => !!MIR), true); await key('KeyX'); await pg.waitForTimeout(200); eq('창은 그대로', await ev(() => TOWN.open), true);
    await at('MIRBTN'); eq('장비 탭 단추', await ev(() => !!MIR), true);
    await at('mirTab(2)'); await at('mirSw(3, 0)'); eq('잠긴 색 입기', await ev(() => MIR.d.p), 'frost'); await at('mirBtnB(2)'); eq('잠긴 색 저장 안 됨', [await ev(() => !!MIR), await dye()], [true, { h: 'black', c: 'c_red' }]);
    await ev(() => { slot().gold = 100000; }); await at('mirSw(3, 3)'); await at('mirBuyB'); eq('한 번은 안 삼', await ev(() => slot().gold), 100000); await at('mirBuyB'); eq('두 번에 삼', await ev(() => [slot().gold, SAVE.dyes.sakura]), [0, 1]);
    await at('mirBtnB(2)'); await pg.waitForTimeout(200); eq('산 색 저장', [await ev(() => !!MIR), await dye()], [false, { h: 'black', c: 'c_red', p: 'sakura' }]);
    eq('무작위는 가진 색만', await ev(() => { mirTown(); let bad = 0; for (let i = 0; i < 300; i++) { mirRandom(); if (mirLocked()) bad++; } return bad; }), 0); await at('mirBtnB(1)'); eq('원래대로', await ev(() => MIR.d), {}); await at('mirBtnB(3)'); await pg.waitForTimeout(200); eq('닫기 단추', [await ev(() => !!MIR), await dye()], [false, { h: 'black', c: 'c_red', p: 'sakura' }]);
    await ev(() => { goSelect(); openCreate(); }); await pg.waitForTimeout(80); await pg.keyboard.type('W나무'); await key('Tab'); eq('만들기 색', await ev(() => [!!MIR, nameIn.style.display, nameIn.value]), [true, 'none', 'W나무']);
    await at('mirSw(3, 4)'); await at('mirBuyB'); eq('만들기에선 못 삼', await ev(() => [!!SAVE.dyes.gold, !!MIR]), [false, true]); await at('mirSw(0, 3)'); await at('mirBtnB(2)'); eq('이름 칸 다시', await ev(() => [!!MIR, nameIn.style.display, SEL.dye]), [false, 'block', { h: 'silver' }]);
    await key('Enter'); eq('만든 캐릭터', await ev(() => [slot().name, slot().dye]), ['W나무', { h: 'silver' }]);
    eq('글자 넘침', await ev(() => { const o = [], F = ctx.fillText; for (const c of ORDER) for (const j of ['', ...JOBS[c].map(q => q.id)]) for (const id of [null, ...DYE_SP]) { mirOpen(c, j, id ? { h: id, c: id, p: id } : {}, () => {}); const C = CanvasRenderingContext2D.prototype, f = C.fillText; C.fillText = function (s, x, y, ...r) { const w = this.measureText(s).width, l = this.textAlign === 'center' ? x - w / 2 : this.textAlign === 'right' ? x - w : x; if (l < MW.x + 4 || l + w > MW.x + MW.w - 4) o.push(s); return f.call(this, s, x, y, ...r); }; ctx = mctx; drawMirror(1); C.fillText = f; } MIR = null; return [...new Set(o)]; }), []);
    await pg.context().close();
  },
  async phone() {
    const pg = await open({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    await pg.evaluate(() => { useSlot(2); SAVE.ach.dg_ice = 1; OPT.walk = true; goTown(); VT.fade = { t: 0, to: 'inn', from: 'street' }; }); await pg.waitForFunction(() => VT.at === 'inn' && !VT.fade); await pg.evaluate(() => { VT.x = 342; VT.y = 380; mirTown(); });
    const tap = async f => { const p = await pg.evaluate(`(() => { const b = ${f}, q = cv.getBoundingClientRect(), k = q.width / W; return [q.left + (b.x + b.w / 2) * k, q.top + (b.y + b.h / 2) * k]; })()`); await pg.touchscreen.tap(...p); await pg.waitForTimeout(70); };
    await tap('mirSw(0, 6)'); await tap('mirSw(1, 3)'); await tap('mirTab(2)'); await tap('mirSw(3, 0)'); await tap('mirActB(1)'); await pg.screenshot({ path: OUT + 'phone.png' });
    const pad = await pg.evaluate(() => document.getElementById('touch').classList.contains('show')); if (pad) errs.push('휴대폰: 거울 위에 조작 단추가 보여요');
    const sz = await pg.evaluate(() => mirSw(0, 0).w * cv.getBoundingClientRect().width / W); console.log('색 칸 크기', sz.toFixed(1), 'px');
    await tap('mirBtnB(2)'); const d = await pg.evaluate(() => [!!MIR, slot().dye]); if (JSON.stringify(d) !== JSON.stringify([false, { h: 'pink', c: 'c_purple', p: 'frost' }])) errs.push('휴대폰 저장: ' + JSON.stringify(d)); await pg.context().close();
  },
  // 처음 칠하는 시간 · 던전에서 움직일 때 끊김
  async perf() {
    const pg = await open(), r = await pg.evaluate(async () => {
      useSlot(0); const d = { h: 'silver', c: 'frost', p: 'gold' }, L = [];
      for (const c of ORDER) { DYE_CACHE.clear(); for (const row of Object.keys(SHEETS[c])) for (let i = 0; i < SHEETS[c][row].length; i++) { const a = performance.now(); dyeCell(c, row, i, d); L.push(performance.now() - a); } }
      const n = L.length, first = Math.max(...L); L.sort((a, b) => a - b); return { n, mean: L.reduce((a, b) => a + b, 0) / n, p99: L[Math.floor(n * .99)], first, keep: DYE_CACHE.size };
    });
    console.log('칸', JSON.stringify(r)); if (r.p99 > 8) errs.push('칠하기가 느려요 ' + r.p99); if (r.keep > 360) errs.push('간직한 칸이 너무 많아요');
    for (const on of [0, 1]) { const m = await pg.evaluate(async on => { DYE_CACHE.clear(); slot().dye = on ? { h: 'silver', c: 'frost', p: 'gold' } : {}; newGame(0); TALK = null; const T = []; let a = performance.now(); const K = ['right', 'atk', 'jump', 'A', 'left', 'S', 'dodge', 'D']; for (let i = 0; i < 240; i++) { if (i % 15 === 0) { keys.clear(); const k = K[i / 15 % 8]; keys.add(k); pressed.add(k); } hasFocus = true; await new Promise(q => requestAnimationFrame(q)); const n = performance.now(); T.push(n - a); a = n; } keys.clear(); T.sort((x, y) => x - y); return [T[120], T[228], T[239]].map(x => +x.toFixed(1)); }, on); console.log(on ? '염색' : '원래', '가운데 · 95% · 최대 ms', m.join(' · ')); }
    await pg.context().close();
  },
  async shots() {
    const pg = await open({ deviceScaleFactor: 2 }), snap = async (n, f) => { await pg.evaluate(f); await pg.waitForTimeout(260); await pg.screenshot({ path: OUT + n + '.png' }); };
    await snap('inn', () => { useSlot(0); SAVE.ach.dg_ice = 1; slot().dye = { h: 'silver', c: 'c_teal', p: 'p_gold' }; OPT.walk = true; goTown(); VT.at = 'inn'; VT.x = 342; VT.y = 380; VT.fade = null; });
    await snap('mirror', () => mirTown()); await snap('mirror_lock', () => { mirClick(mirSw(3, 4).x + 9, mirSw(3, 4).y + 9); });
    await snap('gear', () => { MIR = null; openTown(GEAR_TAB); }); await snap('select', () => { slot().dye = { h: 'silver', c: 'c_teal', p: 'p_gold' }; SAVE.slots[1].dye = { h: 'red', c: 'c_black', p: 'p_gold' }; SAVE.slots[2].dye = { h: 'pink', c: 'c_purple', p: 'p_white' }; goSelect(); });
    await snap('create', () => { openCreate(); SEL.dye = { h: 'blue', c: 'c_white', p: 'p_orange' }; });
    await snap('awk', () => { closeCreate(); useSlot(0); newGame(0); TALK = null; G.p.awk = 100; tryAwk(); });
    // 아홉 모습 × 색
    await pg.evaluate(() => {
      const c = document.createElement('canvas'); c.width = 1500; c.height = 1260; const x = c.getContext('2d'); x.fillStyle = '#4a5a60'; x.fillRect(0, 0, 1500, 1260); x.imageSmoothingEnabled = false; let j = 0;
      for (const id of ORDER) for (const job of ['', ...JOBS[id].map(q => q.id)]) { for (let i = 0; i < 15; i++) { const d = i ? { h: [...DYE_LIST.h, ...DYE_SP, 'black', 'blond'][i - 1], c: [...DYE_LIST.c, ...DYE_SP][i - 1], p: [...DYE_LIST.p, ...DYE_SP][i - 1] } : null, f = jobRowFor(id, job, ['idle', 0]), s = SHEETS[id][f[0]][f[1]], q = d && dyeCell(id, f[0], f[1], d); x.drawImage(q || IMGS[id], q ? 0 : s[0], q ? 0 : s[1], s[2], s[3], 50 + i * 100 - s[4] * 1.5, 130 + j * 138 - s[5] * 1.5, s[2] * 1.5, s[3] * 1.5); } j++; }
      window.SHEET = c.toDataURL();
    }); fs.writeFileSync(OUT + 'looks.png', Buffer.from((await pg.evaluate(() => SHEET)).split(',')[1], 'base64')); await pg.context().close();
  },
};
module.exports = { T, open, errs, OUT };
(async () => {
  b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  for (const k of want) { if (!T[k]) { console.log('아직 없음', k); continue; } const n = errs.length; try { await T[k](); } catch (e) { errs.push(k + ': ' + e.message.split('\n').slice(0, 2).join(' ')); } console.log(k, errs.length - n ? 'FAIL' : 'ok'); }
  console.log('ERRORS', JSON.stringify(errs.slice(0, 30))); await b.close(); process.exit(errs.length ? 1 : 0);
})();
