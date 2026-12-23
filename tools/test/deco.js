// 등 장식과 이름표: 저장 · 보이는 곳 · 따라오기 · 이름표 · 거울 탭 · 캡처
// node tools/test/deco.js [rules,follow,places,plate,mirror,phone,perf,shots] — 캡처 /tmp/db-test/deco/
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const OUT = '/tmp/db-test/deco/'; fs.mkdirSync(OUT, { recursive: true });
const want = (process.argv[2] || 'rules,follow,places,plate,mirror,phone,perf,shots').split(',');
const URL = 'file://' + path.resolve(__dirname, '../../index.html'), errs = [];
let b;
const eq = (n, a, w) => { if (JSON.stringify(a) !== JSON.stringify(w)) errs.push(`${n}: ${JSON.stringify(a)} ≠ ${JSON.stringify(w)}`); };
async function open(o = {}) {
  const c = await b.newContext({ viewport: { width: 960, height: 540 }, ...o }), pg = await c.newPage(); pg.on('pageerror', e => errs.push('page: ' + e.message));
  await pg.goto(URL); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload();
  await pg.waitForFunction(() => ORDER.every(k => imgReady(k)) && Object.values(DYE_IMG).every(q => q.complete)); await pg.evaluate(() => document.fonts.ready); return pg;
}
const T = {
  async rules() {
    const pg = await open();
    errs.push(...await pg.evaluate(async () => {
      const o = [], J = JSON.stringify, eq = (n, a, b) => { if (J(a) !== J(b)) o.push(`${n}: ${J(a)} ≠ ${J(b)}`); }; useSlot(0); const s = slot();
      eq('새 칸', [s.deco, decoOf(s)], [{}, { b: null, f: 'f_wood', n: 'n_white' }]); eq('정리', cleanDeco({ b: 'b_ice', f: 'b_ice', n: 7 }), { b: 'b_ice' }); eq('기본은 안 적음', cleanDeco({ f: 'f_wood', n: 'n_white', b: null }), {});
      eq('이상한 값', [cleanDeco(null), cleanDeco('x'), cleanDecos(3), cleanDeco({ b: 'constructor', f: '__proto__' }), cleanDecos({ b_ice: 1, x: 1 })], [{}, {}, {}, {}, {}]);
      for (const [a, L] of [['dg_ice', ['b_ice', 'f_ice']], ['dg_lava', ['b_ember', 'f_lava']], ['dg_spire', ['b_star', 'f_star']], ['lv30', ['f_silver']]]) { delete SAVE.ach[a]; eq(a + ' 전', L.map(decoOwn), L.map(() => false)); SAVE.ach[a] = 1; eq(a + ' 뒤', L.map(decoOwn), L.map(() => true)); if (!ACH.some(q => q.id === a)) o.push('업적 없음 ' + a); }
      eq('무료', ['b_petal', 'f_none', 'f_wood', 'n_white', 'n_gold', 'n_sky', 'n_pink', 'n_lime', 'n_orange', null].map(decoOwn), Array(10).fill(true)); eq('값', ['b_sword', 'b_wing', 'f_gold'].map(k => DECO[k].g), [150000, 300000, 200000]);
      s.gold = 149999; eq('모자람', [decoBuy(s, 'b_sword'), s.gold], [false, 149999]); s.gold = 150000; eq('삼', [decoBuy(s, 'b_sword'), s.gold], [true, 0]); s.gold = 1e6; eq('두 번 · 업적 것', [decoBuy(s, 'b_sword'), decoBuy(s, 'b_ice'), s.gold], [false, false, 1e6]);
      s.deco = { b: 'b_sword', f: 'f_ice', n: 'n_sky' }; writeSave(); const back = await bkDecode(await bkEncode(saveOut())); eq('백업', back && [back.slots[0].deco, back.decos], [{ b: 'b_sword', f: 'f_ice', n: 'n_sky' }, { b_sword: 1 }]);
      loadSave(); eq('다시 열기', [slot().deco, SAVE.decos], [{ b: 'b_sword', f: 'f_ice', n: 'n_sky' }, { b_sword: 1 }]); delete SAVE.decos.b_sword; eq('잃은 것은 기본', decoOf(slot()).b, null); SAVE.decos.b_sword = 1;
      const old = JSON.parse(localStorage.getItem(SAVE_KEY)); delete old.decos; old.slots.forEach(q => delete q.deco); const n = normSave(old); eq('예전 저장', [n.slots[0].deco, n.decos], [{}, {}]);
      makeSlot('운영', 'aren', true); slot().gold = 1e6; eq('운영자 산 것', decoBuy(slot(), 'b_wing'), true); eq('진짜 저장', saveOut().decos, { b_sword: 1 }); useSlot(0); eq('돌아와도', SAVE.decos, { b_sword: 1 });
      // 이름 · 칭호 글이 틀 위에서 읽히나 (명암비 4.5)
      const lum = c => { const v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(x => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
      for (const f of DECO_LIST.f) if (DECO[f].bg) for (const c of [DECO[f].tt, ...DECO_LIST.n.map(k => DECO[k].col)]) if (cr(c, DECO[f].bg) < 4.5) o.push(`안 읽혀요 ${f} ${c} ${cr(c, DECO[f].bg).toFixed(1)}`);
      let no = 0, tot = 0; for (const c of ORDER) for (const r in SHEETS[c]) for (const q of SHEETS[c][r]) { tot++; if (!BACK_POS[c][q[0] + '_' + q[1]]) no++; } if (no) o.push(`등 자리 없는 칸 ${no}/${tot}`);
      eq('모르는 칸', backSpot('aren', ['없는줄', 0]), [-8, -40]); return o;
    })); await pg.context().close();
  },
  async follow() {
    const pg = await open();
    errs.push(...await pg.evaluate(async () => {
      const o = [], w = ms => new Promise(r => setTimeout(r, ms)), f = ['idle', 0], [bx, by] = backSpot('aren', f); let F = backFollow('t', 'aren', f, 1, 100, 300);
      if (F.x !== bx || F.y !== by) o.push('처음부터 제자리가 아니에요'); await w(30); F = backFollow('t', 'aren', f, -1, 100, 300); if (F.x === -bx || Math.sign(F.x - bx) !== Math.sign(-bx)) o.push('돌아설 때 미끄러지지 않아요 ' + F.x);
      for (let i = 0; i < 40; i++) { await w(16); F = backFollow('t', 'aren', f, -1, 100, 300); } if (Math.abs(F.x + bx) > .5) o.push('돌아선 뒤 자리 ' + F.x);
      let m = 0; for (let i = 1; i < 30; i++) { await w(16); F = backFollow('t', 'aren', f, -1, 100 + i * 6, 300); m = Math.max(m, Math.abs(F.lx)); } if (!(m > 1 && m <= 7)) o.push('걸을 때 늦음 ' + m);
      F = backFollow('t', 'aren', f, 1, 900, 300); if (F.lx || F.x !== bx) o.push('순간 이동 때 날아와요'); await w(400); F = backFollow('t', 'aren', ['down', 3], 1, 900, 300); if (F.x !== backSpot('aren', ['down', 3])[0]) o.push('쉬었다 오면 바로 옮겨야 해요');
      // 모든 동작: 이어 그릴 때 한 걸음에 크게 튀지 않나
      let top = [0, '']; for (const c of ORDER) for (const r in SHEETS[c]) { const L = SHEETS[c][r].map((_, i) => backSpot(c, [r, i])); for (let i = 1; i < L.length; i++) { const d = Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]) * (1 - Math.exp(-13 / 60)); if (d > top[0]) top = [d, c + '/' + r + '/' + i]; } }
      if (top[0] > 14) o.push('튀어요 ' + top); return [...o, ...(window.TOPX = top, [])];
    })); console.log('한 화면에 가장 크게 움직임', JSON.stringify(await pg.evaluate(() => TOPX))); await pg.context().close();
  },
  async places() {
    const pg = await open();
    errs.push(...await pg.evaluate(async () => {
      const o = []; useSlot(0); const s = slot(); s.deco = { b: 'b_petal' }; writeSave(); window.HIT = []; const L = decoBack; decoBack = (g, key, id, cls, ...r) => { HIT.push(key + ':' + cls); return L(g, key, id, cls, ...r); };
      const see = async f => { f(); await new Promise(r => setTimeout(r, 120)); HIT.length = 0; await new Promise(r => setTimeout(r, 160)); return [...new Set(HIT)].sort().join(); }, want = async (n, f, w) => { const g = await see(f); if (g !== w) o.push(`${n}: '${g}' ≠ '${w}'`); };
      await want('마을 창', () => { goTown(); openTown(1); }, 'town:aren'); await want('걷는 마을', () => { OPT.walk = true; goTown(); closeTown(); }, 'vil:aren');
      await want('마을 장면의 동료', () => { VT.cast = [{ who: 'mujin', x: VT.x + 60, y: 390, face: 1 }]; talkStart([{ who: 'mujin', text: '가자' }], () => {}); }, 'vil:aren'); if (PLATE) o.push('이야기 중에 이름표가 보여요'); TALK = null; VT.cast = null;
      await want('고르기', () => goSelect(), 'card0:aren'); useSlot(0); await want('던전', () => { newGame(0); TALK = null; }, 'game:aren');
      if (decoDim({ state: 'idle' }) >= 1 || decoDim({ state: 'move' }) >= decoDim({ state: 'idle' }) || decoDim({ state: 'down' }) || decoDim({ state: 'dead' })) o.push('던전 진하기');
      await want('엔딩', () => { G = null; startFinale(Object.keys(STORY_ALL).find(k => /^end_/.test(k)), true); }, 'fin:aren'); FIN = null; TALK = null; goSelect(); s.deco = {}; useSlot(0); await want('안 고르면 없음', () => { newGame(0); TALK = null; }, ''); return o;
    })); await pg.context().close();
  },
  async plate() {
    const pg = await open(), ev = f => pg.evaluate(f); await ev(() => { useSlot(0); OPT.walk = true; goTown(); closeTown(); });
    errs.push(...await ev(async () => {
      const o = [], w = (ms = 90) => new Promise(r => setTimeout(r, ms)), s = slot(); while (VT.fade) await w(); VT.at = 'street'; const folk = VIL.street.things.filter(q => q.folk); let x = 200; while (folk.some(q => Math.abs(q.x - x) < 260)) x += 40; VT.x = x; VT.y = 400; await w();
      if (!PLATE || PLATE.dim) o.push('이름표가 안 보이거나 흐려요 ' + JSON.stringify(PLATE)); const h0 = PLATE && PLATE.h; SAVE.ach.dg_lava = 1; s.title = 'dg_lava'; await w(); if (!(PLATE.h > h0)) o.push('칭호 줄이 없어요'); if (PLATE.y + PLATE.h > VT.y - 85 || PLATE.y < 0) o.push('이름표 높이 ' + JSON.stringify(PLATE));
      const F = ctx.fillText, seen = new Set(), P = CanvasRenderingContext2D.prototype, f0 = P.fillText; P.fillText = function (t, ...r) { seen.add(t); return f0.call(this, t, ...r); };
      const g0 = G; G = { void: { steal: { t: 1 }, gold: 0 }, mode: 'play' }; const locked = voidLock(); if (locked) { villagePlate(vCam()); if (!seen.has('???')) o.push('??? 가 안 나와요'); } else o.push('시험이 이름 빼앗기를 못 만들었어요'); G = g0; P.fillText = f0;
      const q = folk[0]; VT.x = q.x + 40; VT.y = q.y; await w(); if (!PLATE.dim) o.push('주민과 겹쳐도 안 흐려져요'); openTown(1); await w(); if (PLATE && PLATE.x && TOWN.open && (villagePlate(vCam()), PLATE)) o.push('창 뒤에 이름표'); closeTown();
      // 글자 넘침: 가장 긴 이름 × 모든 틀 · 칭호
      const c = document.createElement('canvas').getContext('2d'), old = ctx; ctx = c; for (const f of DECO_LIST.f) for (const a of ACH.filter(a => a.title)) for (const n of ['가나다라마바사아'.slice(0, NAME_MAX), 'WWWWWWWWWWWW'.slice(0, NAME_MAX), 'i']) { const g = c.fillText; c.fillText = function (t, X) { const wd = c.measureText(t).width; (c._b = c._b || []).push([t, wd]); }; c._b = []; const r = drawPlate(300, 200, n, { n: a.title, star: a.star }, { f, n: 'n_white' }); c.fillText = g; for (const [t, wd] of c._b) if (wd > r.w - 10 || t.endsWith('…')) { o.push(`넘침 ${f} ${t}`); break; } } ctx = old; return o;
    })); await pg.context().close();
  },
  async mirror() {
    const pg = await open(), ev = f => pg.evaluate(f), key = async (...L) => { for (const k of L) { await pg.keyboard.press(k); await pg.waitForTimeout(45); } };
    const at = async f => { const [x, y] = await pg.evaluate(`(() => { const b = ${f}; return [b.x + b.w / 2, b.y + b.h / 2]; })()`), r = await ev(() => { const q = cv.getBoundingClientRect(); return [q.left, q.top, q.width / W]; }); await pg.mouse.click(r[0] + x * r[2], r[1] + y * r[2]); await pg.waitForTimeout(60); };
    const st = () => ev(() => [!!MIR, slot().deco]);
    await ev(() => { useSlot(0); OPT.walk = true; goTown(); closeTown(); mirTown(); }); await pg.waitForTimeout(80); await key('KeyE'); eq('E 등 탭', await ev(() => MIR.tab), 1); await key('KeyQ', 'KeyQ'); eq('Q 두 번', await ev(() => MIR.tab), await ev(() => mirTabs() - 1)); await key('KeyE', 'KeyE');
    await key('ArrowRight'); eq('달아 보기', await ev(() => MIR.e), { b: 'b_petal' }); eq('저장 전', await st(), [true, {}]); await key('KeyX'); await pg.waitForTimeout(200); eq('닫으면 그대로', await st(), [false, {}]);
    await ev(() => mirTown()); await key('KeyE', 'ArrowRight', 'KeyE', 'ArrowDown', 'ArrowDown', 'ArrowRight', 'KeyZ', 'KeyZ'); await pg.waitForTimeout(200); eq('키보드 저장', await st(), [false, { b: 'b_petal', n: 'n_gold' }]);
    await ev(() => { delete SAVE.ach.dg_ice; mirTown(); }); await at('mirTop(1)'); await at('mirTile(0, 2)'); eq('잠긴 것 달아 보기', await ev(() => MIR.e.b), 'b_ice'); await at('mirTop(0)'); await at('mirSw(0, 2)'); await at('mirBtnB(2)'); eq('다른 탭의 잠긴 것', [await ev(() => [MIR && MIR.tab, slot().dye]), await st()], [[1, {}], [true, { b: 'b_petal', n: 'n_gold' }]]);
    await ev(() => { slot().gold = 150000; }); await at('mirTile(1, 1)'); await at('mirBuyB'); eq('한 번은 안 삼', await ev(() => slot().gold), 150000); await at('mirBuyB'); eq('두 번에 삼', await ev(() => [slot().gold, SAVE.decos]), [0, { b_sword: 1 }]); await at('mirBtnB(2)'); await pg.waitForTimeout(200);
    eq('세 탭 한꺼번에', [await st(), await ev(() => slot().dye)], [[false, { b: 'b_sword', n: 'n_gold' }], { h: 'blond' }]);
    eq('무작위는 가진 것만 · 그 탭만', await ev(() => { mirTown(); let bad = 0; for (const t of [1, 2]) { mirGo(t); for (let i = 0; i < 200; i++) { const o = JSON.stringify(t === 1 ? [MIR.e.f, MIR.e.n, MIR.d] : [MIR.e.b, MIR.d]); mirRandom(); if (mirLocked() || o !== JSON.stringify(t === 1 ? [MIR.e.f, MIR.e.n, MIR.d] : [MIR.e.b, MIR.d])) bad++; } } return bad; }), 0);
    await at('mirBtnB(1)'); eq('원래대로는 그 탭만', await ev(() => [MIR.e.f, MIR.e.n, MIR.d]), [null, null, { h: 'blond' }]); await at('mirBtnB(3)'); await pg.waitForTimeout(200); eq('닫기', await st(), [false, { b: 'b_sword', n: 'n_gold' }]);
    await ev(() => { goSelect(); openCreate(); }); await pg.waitForTimeout(80); await pg.keyboard.type('나무'); await key('Tab'); eq('만들기 이름', await ev(() => MIR.name), '나무'); await at('mirTop(1)'); await at('mirTile(1, 2)'); await ev(() => { slot() && (slot().gold = 1e6); }); await at('mirBuyB'); await at('mirBuyB'); eq('만들기에선 못 삼', await ev(() => [!!SAVE.decos.b_wing, !!MIR]), [false, true]);
    await at('mirTile(0, 1)'); await at('mirTop(2)'); await at('mirTile(0, 0)'); await at('mirTile(2, 3)'); await at('mirBtnB(2)'); await key('Enter'); eq('만든 캐릭터', await ev(() => [slot().name, slot().deco]), ['나무', { b: 'b_petal', f: 'f_none', n: 'n_pink' }]);
    await pg.context().close();
  },
  async phone() {
    const pg = await open({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); await pg.evaluate(() => { useSlot(2); OPT.walk = true; goTown(); closeTown(); mirTown(); });
    const tap = async f => { const p = await pg.evaluate(`(() => { const b = ${f}, q = cv.getBoundingClientRect(), k = q.width / W; return [q.left + (b.x + b.w / 2) * k, q.top + (b.y + b.h / 2) * k]; })()`); await pg.touchscreen.tap(...p); await pg.waitForTimeout(70); };
    await tap('mirTop(1)'); await tap('mirTile(0, 1)'); await pg.screenshot({ path: OUT + 'phone_back.png' }); await tap('mirTop(2)'); await tap('mirTile(0, 0)'); await tap('mirTile(2, 2)'); await pg.screenshot({ path: OUT + 'phone_plate.png' });
    console.log('가장 작은 누를 자리', JSON.stringify(await pg.evaluate(() => { const k = cv.getBoundingClientRect().width / W; return [mirTile(2, 0), mirTop(0)].map(b => [b.w * k, b.h * k].map(Math.round)); }))); await tap('mirBtnB(2)'); eq('휴대폰 저장', await pg.evaluate(() => [!!MIR, slot().deco]), [false, { b: 'b_petal', f: 'f_none', n: 'n_sky' }]); await pg.context().close();
  },
  async perf() {
    const pg = await open(), r = await pg.evaluate(() => { useSlot(0); const o = {}; for (const id of DECO_LIST.b.slice(1)) { const a = performance.now(); for (let i = 0; i < 300; i++) decoBack(wctx, 'p', id, 'aren', ['idle', 0], 200, 200, 1); wctx.getImageData(0, 0, 1, 1); o[id] = +((performance.now() - a) / 300).toFixed(3); } return o; });
    console.log('장식 하나 그리기(ms)', JSON.stringify(r)); for (const k in r) if (r[k] > 1) errs.push('느려요 ' + k + ' ' + r[k]); await pg.context().close();
  },
  async shots() {
    const pg = await open({ deviceScaleFactor: 1 }), ev = (f, a) => pg.evaluate(f, a), snap = n => pg.screenshot({ path: OUT + n + '.png' });
    await ev(() => { useSlot(0); for (const a of ['dg_ice', 'dg_lava', 'dg_spire', 'lv30']) SAVE.ach[a] = 1; SAVE.decos = { b_sword: 1, b_wing: 1, f_gold: 1 }; [['b_wing', 'f_star', 'n_gold'], ['b_star', 'f_lava', 'n_white'], ['b_ice', 'f_ice', 'n_sky']].forEach(([b, f, n], i) => { SAVE.slots[i].deco = { b, f, n }; }); SAVE.ach.tw30 = 1; slot().title = 'tw30'; slot().name = '별을베는아렌'.slice(0, NAME_MAX); goSelect(); }); await pg.waitForTimeout(500); await snap('select');
    await ev(() => { OPT.walk = true; useSlot(0); goTown(); closeTown(); }); await pg.waitForFunction(() => !VT.fade); await pg.waitForTimeout(300); await snap('inn'); await ev(() => { VT.at = 'street'; VT.x = 700; VT.y = 400; }); await pg.waitForTimeout(300); await snap('street');
    await ev(() => mirTown()); for (const i of [0, 1, 2]) { await ev(i => mirGo(i), i); await pg.waitForTimeout(150); await snap('mirror' + i); } await ev(() => { delete SAVE.ach.dg_spire; delete SAVE.decos.b_sword; mirGo(1); mirPut(1, 1); }); await pg.waitForTimeout(120); await snap('mirror_buy'); await ev(() => { SAVE.ach.dg_spire = 1; SAVE.decos.b_sword = 1; mirClose(); });
    // 모아 보기: 9모습 × 6장식 × 동작 5 (왼쪽 보기 포함)
    const u = await ev(() => { const c = document.createElement('canvas'); c.width = 1720; c.height = 1650; const g = c.getContext('2d'); g.fillStyle = '#3d5049'; g.fillRect(0, 0, 1720, 1650); let r = 0; const old = ctx; ctx = g;
      for (const cls of ORDER) for (const job of ['', ...JOBS[cls].map(q => q.id)]) { DECO_LIST.b.slice(1).forEach((id, n) => [['idle', 0], ['run', 3], ['dodge', 1], ['down', 9], ['awk', 4]].forEach(([row, i], k) => { let f = jobRowFor(cls, job, [row, 0]); if (!SHEETS[cls][f[0]]) f = jobRowFor(cls, job, ['backstep', 0]); f = [f[0], Math.min(i, SHEETS[cls][f[0]].length - 1)]; const x = 40 + n * 285 + k * 56, y = 150 + r * 180, face = k === 1 ? -1 : 1; delete BACK_F.sheet; decoBack(g, 'sheet', id, cls, f, x, y, face); const [sx, sy, w, h, ax, ay] = SHEETS[cls][f[0]][f[1]]; g.save(); g.translate(x, y); g.scale(face, 1); g.drawImage(IMGS[cls], sx, sy, w, h, -ax, -ay, w, h); g.restore(); })); r++; } ctx = old; return c.toDataURL(); }); fs.writeFileSync(OUT + 'sheet.png', Buffer.from(u.split(',')[1], 'base64'));
    for (const [n, id] of [[0, 'b_wing'], [3, 'b_ice'], [4, 'b_ember'], [6, 'b_star']]) { await ev(([n, id]) => { slot().deco.b = id; TOWN.dg = n; TOWN.diff = 0; newGame(); TALK = null; G.tut = null; G.tip = null; }, [n, id]); await pg.waitForTimeout(700); await pg.keyboard.down('ArrowRight'); await pg.waitForTimeout(900); await pg.keyboard.up('ArrowRight'); await pg.keyboard.press('KeyZ'); await pg.waitForTimeout(120); await snap('dg' + n); }
    await pg.context().close();
  },
};
(async () => { b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); for (const k of want) { try { await T[k](); } catch (e) { errs.push(k + ': ' + e.message.split('\n').slice(0, 3).join(' ')); } console.log(k, errs.length ? '문제 ' + errs.length : '좋아요'); } await b.close(); console.log('ERRORS', JSON.stringify(errs, null, 1).slice(0, 3000)); })();
