// ⑩ 캐릭터 고르기 화면: 기록판 · 글 넘침 · 칸 떠오름 · 클릭 · 문양 · 승리 포즈 · 캡처
// node tools/test/selui.js [rec,fit,lift,click,emblem,pose,shots]
const { chromium } = require('playwright'); const fs = require('fs');
fs.writeFileSync('/home/user/dungeon-breaker/_fuzz.html', fs.readFileSync('/home/user/dungeon-breaker/index.html', 'utf8'));
const OUT = '/tmp/db-test/selui/'; fs.mkdirSync(OUT, { recursive: true });
const PARTS = (process.argv[2] || 'rec,fit,lift,click,emblem,pose,shots').split(',');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  const fail = m => { errs.push(m); console.log('FAIL', m); };
  await pg.goto('file:///home/user/dungeon-breaker/_fuzz.html'); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload(); await pg.waitForTimeout(800);
  const W = ms => pg.waitForTimeout(ms), ev = (f, a) => pg.evaluate(f, a);
  await pg.click('#game', { position: { x: 5, y: 5 } }); await W(200);
  // slot0: 아렌 풍검사 Lv34, 8글자 이름, 전설 무기 +15, 탑 27층, 용암 지옥 3번 + 숲 보통 5번
  // slot1: 무진 전직 전, 장비 없음, 기록 없음 / slot2: 세린 명궁, 부서진 세트 무기 +12
  await ev(() => {
    const s0 = SAVE.slots[0]; Object.assign(s0, { lv: 34, job: 'wind', name: '가나다라마바사아', tower: 27, gold: 812400 });
    s0.eq.wpn = makeGear(30, 3, 'aren', 'wpn'); s0.eq.wpn.en = 15; s0.dg.lava.x.c = 3; s0.dg.forest.n.c = 5;
    const s1 = SAVE.slots[1]; s1.job = ''; s1.eq = {}; s1.tower = 0;
    const s2 = SAVE.slots[2]; Object.assign(s2, { lv: 26, job: 'bow' }); s2.eq.wpn = makeGear(30, 4, 'serin', 'wpn'); s2.eq.wpn.en = 12; s2.eq.wpn.brk = true;
    sel = 0;
  });
  // drawTitle 한 번에 그린 글: {s, l, r, y} (textAlign 반영)
  const logTexts = () => ev(() => {
    const L = [], f = ctx.fillText;
    ctx.fillText = function (s, x, y, mw) { const w = ctx.measureText(s).width, a = ctx.textAlign; const l = a === 'center' ? x - w / 2 : a === 'right' || a === 'end' ? x - w : x; L.push({ s: String(s), l, r: l + w, y, c: String(ctx.fillStyle) }); return f.call(ctx, s, x, y, mw); };
    try { drawTitle(performance.now() / 1000); } finally { ctx.fillText = f; }
    return L;
  });

  const part = async (n, f) => { if (!PARTS.includes(n)) return; try { await f(); } catch (e) { fail(n + ': ' + e.message.split('\n')[0]); } };

  await part('rec', async () => {
    const r = await ev(() => {
      const [s0, s1, s2] = SAVE.slots, r0 = selRecord(s0), r1 = selRecord(s1), r2 = selRecord(s2), o = [];
      if (!(r0.name === '풍검사' && r0.color === '#7fd8ff')) o.push('r0 name/color ' + r0.name + ' ' + r0.color);
      if (!(r0.desc.includes('검기 중거리') && r0.desc.includes('검기를 날려 멀리서 베는 검사'))) o.push('r0 desc ' + r0.desc);
      if (r0.chips.map(c => c.k).join() !== '무기,도전의 탑,클리어,가장 깊이') o.push('r0 keys ' + r0.chips.map(c => c.k).join());
      if (!(r0.chips[0].v === gnm(s0.eq.wpn) && r0.chips[0].c === RARITY[3].col)) o.push('r0 wpn ' + JSON.stringify(r0.chips[0]));
      if (r0.chips[1].v !== '최고 27층') o.push('r0 tower ' + r0.chips[1].v);
      if (r0.chips[2].v !== '8번') o.push('r0 clears ' + r0.chips[2].v);
      if (!(r0.chips[3].v === '용암 심연 지옥' && r0.chips[3].c === DIFFS[2].col)) o.push('r0 deep ' + JSON.stringify(r0.chips[3]));
      if (!(r1.name === CHARS.mujin.job && r1.desc === CHARS.mujin.desc)) o.push('r1 ' + r1.name + ' ' + r1.desc);
      if (r1.chips.map(c => c.v).join('|') !== '맨손|아직|0번|아직 없음') o.push('r1 chips ' + r1.chips.map(c => c.v).join('|'));
      if (!(r2.chips[0].v.startsWith('부서진') && r2.chips[0].c === '#ff7a5a')) o.push('r2 wpn ' + JSON.stringify(r2.chips[0]));
      return o;
    });
    r.forEach(m => fail('rec: ' + m));
    await ev(() => { sel = 0; }); const T = await logTexts();
    if (T.some(t => t.s.includes('갑옷 +'))) fail('rec: 예전 "무기 +0 · 갑옷 +0" 줄이 남음');
    // 빈 칸 기록판 글은 밝은 색이어야 보여요
    await ev(() => { sel = 3; }); const TE = await logTexts(), e = TE.find(t => t.s.includes('빈 칸이에요'));
    const lum = c => { let r, g, b2, a = 1; const m = /^#([0-9a-f]{6})$/i.exec(c), q = /^rgba?\(([^)]+)\)/.exec(c); if (m) { const n = parseInt(m[1], 16); r = n >> 16 & 255; g = n >> 8 & 255; b2 = n & 255; } else if (q) { [r, g, b2, a = 1] = q[1].split(',').map(Number); } else return 0; return (r * .3 + g * .59 + b2 * .11) / 255 * a; };
    if (!e) fail('rec: 빈 칸 문구 없음'); else if (lum(e.c) < .6) fail('rec: 빈 칸 문구 색이 어두움 ' + e.c);
    await ev(() => { sel = 0; });
  });

  await part('fit', async () => {
    for (const i of [0, 1, 2, 3]) {
      await ev(i => { sel = i; }, i); await W(400);
      const T = await logTexts(), B = await ev(() => SBOARD);
      for (const t of T) if (t.y >= B.y && t.y <= B.y + B.h && !(t.l >= B.x + 4 && t.r <= B.x + B.w - 4)) fail(`fit: 기록판 글 넘침 sel${i} "${t.s}" ${t.l.toFixed(0)}..${t.r.toFixed(0)}`);
    }
    await ev(() => { sel = 0; selSay('알림 시험 문구'); }); const T = await logTexts(), B = await ev(() => SBOARD);
    const m = T.find(t => t.s === '알림 시험 문구');
    if (!m) fail('fit: 알림 글을 못 찾음'); else if (!(m.y - 17 >= B.y + B.h && m.y <= 462)) fail('fit: 알림이 기록판 · 버튼과 겹침 y' + m.y);
    await ev(() => { SEL.msgT = 0; });
    // 칸 글: 칸 가운데에 있는 글은 칸 사각 안에 (8글자 이름 포함)
    for (const i of [0, 1, 2, 3]) {
      await ev(i => { sel = i; }, i); await W(400);
      const T = await logTexts(), R = await ev(() => Array.from({ length: SLOT_MAX }, (_, j) => scardRect(j)));
      for (const t of T) { const cx = (t.l + t.r) / 2, j = R.findIndex(q => t.y >= q.y && t.y <= q.y + q.h && cx >= q.x && cx <= q.x + q.w); if (j >= 0 && !(t.l >= R[j].x + 2 && t.r <= R[j].x + R[j].w - 2)) fail(`fit: 칸${j} 글 넘침 (sel${i}) "${t.s}" ${t.l.toFixed(0)}..${t.r.toFixed(0)} / ${R[j].x.toFixed(0)}..${(R[j].x + R[j].w).toFixed(0)}`); }
    }
    // 만들기 화면 직업 칸
    await ev(() => openCreate()); await W(200);
    const T2 = await logTexts(), C = await ev(() => [0, 1, 2].map(i => ({ x: ccardX(i), y: CCARD.y, w: CCARD.w, h: CCARD.h })));
    for (const t of T2) { const cx = (t.l + t.r) / 2, j = C.findIndex(q => t.y >= q.y && t.y <= q.y + q.h && cx >= q.x && cx <= q.x + q.w); if (j >= 0 && !(t.l >= C[j].x + 2 && t.r <= C[j].x + C[j].w - 2)) fail(`fit: 만들기 칸${j} 글 넘침 "${t.s}"`); }
    await ev(() => closeCreate()); await W(100);
  });

  await part('lift', async () => {
    await ev(() => { sel = 1; }); await W(400);
    const r = await ev(() => ({ a: scardRect(1), b: scardRect(0), x1: scardX(1), x0: scardX(0), S: SCARD }));
    const near = (q, e) => ['x', 'y', 'w', 'h'].every(k => Math.abs(q[k] - e[k]) <= .5);
    if (!near(r.a, { x: r.x1 - 4, y: r.S.y - 10, w: r.S.w + 8, h: r.S.h + 8 })) fail('lift: 고른 칸 ' + JSON.stringify(r.a));
    if (!near(r.b, { x: r.x0, y: r.S.y, w: r.S.w, h: r.S.h })) fail('lift: 안 고른 칸 ' + JSON.stringify(r.b));
  });

  await part('click', async () => {
    await ev(() => { sel = 0; }); await W(100);
    let v = await ev(() => { selectClick(scardX(3) + SCARD.w / 2, SCARD.y + 20); return sel; });
    if (v !== 3) fail('click: 칸3 가운데 → sel ' + v);
    await W(400);
    v = await ev(() => { selectClick(scardX(4) + 2, SCARD.y + SCARD.h - 2); return sel; });
    if (v !== 4) fail('click: 칸4 모서리 → sel ' + v);
    await ev(() => { sel = 0; });
  });

  await part('emblem', async () => {
    const ok = await ev(() => ORDER.every(id => Array.isArray(EMBLEM[id]) && EMBLEM[id].length >= 7 && EMBLEM[id].every(r => r.length === EMBLEM[id][0].length)));
    if (!ok) fail('emblem: EMBLEM 모양이 틀림');
  });

  await part('pose', async () => {
    const p0 = await ev(() => { goSelect(); return SEL.poseI; }); await W(150);
    const p1 = await ev(() => [SEL.poseI, sel]);
    if (!(p0 === -1 && p1[0] === p1[1])) fail('pose: 처음 들어옴 ' + p0 + ' → ' + p1);
    await ev(() => { sel = 2; }); await W(150);
    const r = await ev(() => {
      const o = [], P = SEL.poseT, vn = SHEETS.serin.bow_victory.length;
      if (SEL.poseI !== 2) o.push('poseI ' + SEL.poseI);
      const a = selHeroFrame(2, P + .01), z = selHeroFrame(2, P + vn / 8 + .05), y = selHeroFrame(2, P + (vn - .5) / 8), u = selHeroFrame(0, P + .01);
      if (!a || a[0] !== 'bow_victory') o.push('시작 ' + a);
      if (!z || z[0] !== 'bow_idle') o.push('끝 ' + z);
      if (!y || y[1] !== vn - 1) o.push('마지막 칸 ' + y);
      if (!u || u[0] !== 'wind_idle' || u[1] !== 0) o.push('안 고른 칸 ' + u);
      return o;
    });
    r.forEach(m => fail('pose: ' + m));
    await ev(() => { sel = 4; }); await W(150);
    const e = await ev(() => selHeroFrame(4, SEL.poseT + .01));
    if (e !== null) fail('pose: 빈 칸 ' + e);
    await ev(() => { sel = 0; });
  });

  await part('shots', async () => {
    await ev(() => { sel = 0; }); await W(500); await pg.screenshot({ path: OUT + 'list.png' });   // 풍검사, 포즈 중간 · 떠오름 끝
    await ev(() => { sel = 4; }); await W(400); await pg.screenshot({ path: OUT + 'empty.png' });
    await ev(() => openCreate()); await W(300); await pg.screenshot({ path: OUT + 'create.png' });
    await ev(() => closeCreate());
    for (const f of ['list', 'empty', 'create']) if (!fs.existsSync(OUT + f + '.png')) fail('shots: ' + f + '.png 없음');
  });

  console.log('ERRORS', errs); await b.close();
})();
