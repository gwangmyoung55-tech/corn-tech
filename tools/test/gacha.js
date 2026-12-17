// 스킬 뽑기 · 칸 끼우기 · 새 부품 · 새 스킬 (10단계)
const { chromium } = require('playwright');
const ONLY = process.argv[2] || '';   // 예: node tools/test/gacha.js migrate
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = [], ok = (c, m) => { if (!c) errs.push('FAIL ' + m); }, S = '/tmp/db-test/shots/';
  const run = n => !ONLY || ONLY.split(',').includes(n);
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  const ev = (f, a) => pg.evaluate(f, a).catch(e => { errs.push('EVAL ' + e.message.split('\n')[0]); return {}; });
  const fresh = async () => { await pg.goto('file:///home/user/dungeon-breaker/index.html'); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload(); await pg.waitForTimeout(400); };
  await fresh();

  if (run('migrate')) {   // 예전 저장(키별 레벨)을 불러오면 레벨 · 갈래 그대로
    await ev(() => { useSlot(0); const s = slot(); s.sk = { A: 4, S: 2, D: 5, F: 1 }; delete s.skl; delete s.load; s.job = 'wind'; s.lv = 20; writeSave(); });
    await pg.reload(); await pg.waitForTimeout(400);
    const r = await ev(() => { useSlot(0); const s = slot(); return { skl: s.skl, load: s.load, SK, name: MOVES.s1.name, jn: jobBase(CH, 's1', 'wind').name, dA: skDmg('A'), cD: skCd('D'), pity: s.pity, pityL: s.pityL }; });
    console.log('migrate', JSON.stringify(r));
    ok(r.skl && r.skl.s1.lv === 4 && r.skl.s3.lv === 5 && r.skl.s5.lv === 2 && r.skl.s4.lv === 1, 'migrate lv');
    ok(r.SK.A === 's1' && r.load && r.load.A === 's1' && r.name === r.jn, 'migrate job');
    ok(Math.abs(r.dA - 1.45) < 1e-9 && Math.abs(r.cD - .76) < 1e-9 && r.pity === 0 && r.pityL === 0, 'migrate dmg/cd');
    await fresh();
  }
  if (run('swap')) {   // 칸 바꾸기: 다른 칸에 있으면 서로 바꿈, 안 가진 스킬은 안 됨
    const r = await ev(() => { useSlot(0); const a = setLoad('A', 's3'), o = { a, A: SK.A, D: SK.D, saved: slot().load.A }; o.bad = setLoad('S', 'nope'); o.S = SK.S; o.mv = MOVES[SK.A].name; return o; });
    console.log('swap', JSON.stringify(r));
    ok(r.a === true && r.A === 's3' && r.D === 's1' && r.saved === 's3' && r.bad === false && r.S === 's5' && r.mv === '올려베기', 'swap');
  }
  if (run('switch')) {   // 캐릭터 칸을 바꾸면 그 칸의 끼운 스킬로
    const r = await ev(() => { useSlot(1); setLoad('S', 's3'); const o = { m1: SK.S }; useSlot(0); o.a = SK.A; o.cls = CH.id; useSlot(1); o.m2 = SK.S; return o; });
    console.log('switch', JSON.stringify(r));
    ok(r.m1 === 's3' && r.cls === 'aren' && ['s1', 's3'].includes(r.a) && r.m2 === 's3', 'switch');
  }
  if (run('price')) {   // 값: 1회 20000 · 10회 180000, 모자라면 아무것도 안 바뀜
    const r = await ev(() => { useSlot(0); const s = slot(); s.gold = 20000; const a = drawSkills(1); const o = { n: a && a.length, g: s.gold };
      s.gold = 179999; const before = JSON.stringify([s.gold, s.pity, s.pityL, s.skl, s.ess]); o.poor = drawSkills(10); o.same = before === JSON.stringify([s.gold, s.pity, s.pityL, s.skl, s.ess]);
      s.gold = 180000; const b10 = drawSkills(10); o.n10 = b10 && b10.length; o.g10 = s.gold; o.cfg = [GACHA.price, GACHA.price10]; return o; });
    console.log('price', JSON.stringify(r));
    ok(r.n === 1 && r.g === 0 && r.n10 === 10 && r.g10 === 0 && r.cfg[0] === 20000 && r.cfg[1] === 180000, 'price');
    ok(r.poor === null && r.same, 'poor');
  }
  if (run('rates')) {   // 등급 비율 70 · 25.5 · 4 · 0.5
    const r = await ev(() => { const sl = { pity: 0, pityL: 0 }, c = [0, 0, 0, 0], N = 200000; for (let i = 0; i < N; i++) { sl.pity = sl.pityL = 0; c[tierRaw(sl)]++; } return c.map(x => x / N * 100); });
    console.log('rates', JSON.stringify(r));
    ok(Math.abs(r[0] - 70) < 1 && Math.abs(r[1] - 25.5) < 1 && Math.abs(r[2] - 4) < .4 && Math.abs(r[3] - .5) < .1, 'rates');
  }
  if (run('pity')) {   // 49번 영웅 없음 → 50번째 영웅 이상 · 199번 전설 없음 → 200번째 전설
    const r = await ev(() => { const MR = Math.random; Math.random = () => .01; const o = {};
      o.a = tierRaw({ pity: 49, pityL: 0 }); o.b = tierRaw({ pity: 0, pityL: 199 }); o.c = tierRaw({ pity: 48, pityL: 0 });
      useSlot(0); CHARS.aren.moves.t_hero = { ...CHARS.aren.moves.s4, rar: 2 }; CHARS.aren.moves.t_leg = { ...CHARS.aren.moves.s4, rar: 3 }; const s = slot(); s.gold = 1e7; s.pity = 49; s.pityL = 0; const d = drawSkills(1)[0]; o.d = d.r; o.p1 = s.pity;
      s.pity = 0; s.pityL = 199; const e = drawSkills(1)[0]; o.e = e.r; o.pl = s.pityL; o.p2 = s.pity;
      const f = drawSkills(1)[0]; o.f = f.r; o.p3 = s.pity; o.pl3 = s.pityL; Math.random = MR; delete s.skl.t_hero; delete s.skl.t_leg; delete CHARS.aren.moves.t_hero; delete CHARS.aren.moves.t_leg; refreshMoves(); return o; });
    console.log('pity', JSON.stringify(r));
    ok(r.a >= 2 && r.b === 3 && r.c === 0, 'pity raw');
    ok(r.d >= 2 && r.p1 === 0 && r.e === 3 && r.pl === 0 && r.p2 === 0 && r.f === 0 && r.p3 === 1 && r.pl3 === 1, 'pity draw');
  }
  if (run('emptyTier')) {   // 그 등급에 스킬이 없으면 아래로 (늘 하나는 나와요)
    const r = await ev(() => { const MR = Math.random, o = {}; useSlot(1); const s = slot(); const has = new Set(skPool(CH).map(q => q.r));
      const want = t => { while (t > 0 && !has.has(t)) t--; return t; };
      for (const [k, v] of [['leg', .9999], ['rare', .8], ['com', .1]]) { Math.random = () => v; s.pity = s.pityL = 0; const t = tierRaw(s); s.pity = s.pityL = 0; o[k] = [rollTier(s), want(t)]; }
      Math.random = MR; o.pool = skPool(CH); return o; });
    console.log('emptyTier', JSON.stringify(r));
    ok(['leg', 'rare', 'com'].every(k => r[k] && r[k][0] === r[k][1]), 'emptyTier');
  }
  if (run('noLegPity')) {   // 전설이 없는 캐릭터(무진)는 전설 천장이 차도 영웅만 줄줄이 나오면 안 돼요
    const r = await ev(() => { const MR = Math.random; useSlot(1); const s = slot(), kept = {}; for (const id in CH.moves) if (CH.moves[id].rar === 3) { kept[id] = CH.moves[id]; delete CH.moves[id]; }   /* 전설 없는 캐릭터 흉내 */ s.gold = 1e9; s.pity = 0; s.pityL = 0; Math.random = () => .1;
      const out = []; for (let i = 0; i < 260; i++) out.push(drawSkills(1)[0].r); Math.random = MR; const leg = skPool(CH).some(q => q.r === 3); Object.assign(CH.moves, kept);
      return { hero: out.filter(x => x === 2).length, pityL: s.pityL, leg }; });
    console.log('noLegPity', JSON.stringify(r));
    ok(!r.leg && r.hero <= 6 && r.pityL < 199, 'noLegPity');
  }
  if (run('pieces')) {   // 영웅 [1,2,2,3] · Lv5 뒤 정수 25
    const r = await ev(() => { useSlot(0); const s = slot(); CHARS.aren.moves.t_hero = { ...CHARS.aren.moves.s4, rar: 2 };
      const e0 = s.ess, ks = []; for (let i = 0; i < 10; i++) { const g = gainSkill(s, 't_hero'); ks.push(g.kind + g.lv); }
      const o = { ks, lv: s.skl.t_hero.lv, ess: s.ess - e0 }; delete s.skl.t_hero; delete CHARS.aren.moves.t_hero; refreshMoves(); return o; });
    console.log('pieces', JSON.stringify(r));
    ok(r.ks && r.ks.join(' ') === 'new1 up2 pc2 up3 pc3 up4 pc4 pc4 up5 ess5' && r.ess === 25, 'pieces');
  }
  if (run('ui')) {   // 수련장: 칸 4줄 + 뽑기 2줄, 고르기 창, 결과 창
    await fresh();
    const a = await ev(() => { useSlot(0); goTown(); setTab(1); const rows = townItems(); return { n: rows.length, names: rows.map(r => r.name), costs: rows.slice(4).map(r => r.cost) }; });
    console.log('ui rows', JSON.stringify(a));
    ok(a.n === 6 && a.names[0] === 'A  돌진베기' && a.names[4] === '스킬 뽑기 1회' && a.names[5] === '스킬 뽑기 10회' && a.costs[0] === 20000 && a.costs[1] === 180000, 'ui rows');
    const b = await ev(() => { TOWN.idx = 0; townBuy(); return { ask: TOWN.skAsk && TOWN.skAsk.key, n: skAskList().length }; });
    ok(b.ask === 'A' && b.n === 4, 'ui ask ' + JSON.stringify(b));
    await pg.waitForTimeout(150); await pg.screenshot({ path: S + 'gacha_ask.png' });
    for (const k of ['ArrowDown', 'ArrowDown']) { await pg.keyboard.press(k); await pg.waitForTimeout(80); }
    const pick = await ev(() => skAskList()[TOWN.skAsk.i].id); await pg.keyboard.press('z'); await pg.waitForTimeout(120);
    const c = await ev(() => ({ A: SK.A, open: !!TOWN.skAsk }));
    ok(c.A === pick && !c.open, 'ui pick ' + JSON.stringify([c, pick]));
    const d = await ev(() => { const s = slot(); s.gold = 180000; TOWN.idx = 5; townBuy(); return { n: TOWN.gres && TOWN.gres.list.length, g: s.gold }; });
    ok(d.n === 10 && d.g === 0, 'ui draw10 ' + JSON.stringify(d));
    await pg.waitForTimeout(1200); await pg.screenshot({ path: S + 'gacha_res10.png' });
    await pg.keyboard.press('x'); await pg.waitForTimeout(120); await pg.keyboard.press('z'); await pg.waitForTimeout(120); await pg.keyboard.press('z'); await pg.waitForTimeout(120);   // 10-8: 카드를 모두 뒤집고 닫기
    const e = await ev(() => { const o = { open: !!TOWN.gres }; TOWN.idx = 4; townBuy(); o.msg = TOWN.msg; o.g = !!TOWN.gres; return o; });
    ok(!e.open && !e.g && e.msg.includes('모자라요'), 'ui poor ' + JSON.stringify(e));
    await ev(() => { slot().gold = 20000; TOWN.idx = 4; townBuy(); }); await pg.waitForTimeout(900); await pg.screenshot({ path: S + 'gacha_res1.png' });
    await ev(() => { TOWN.gres = null; TOWN.idx = 0; TOWN.msgT = 0; }); await pg.waitForTimeout(150); await pg.screenshot({ path: S + 'gacha_tab.png' });
  }
  // 던전 첫 방에서 적 하나만 두고 시험하는 도우미
  const arena = async (cls = 'aren') => { await fresh(); await ev(c => { useChar(c); TOWN.dg = 0; TOWN.diff = 0; newGame(); G.enemies.length = 0; G.p.mp = 999; }, cls); await pg.waitForTimeout(200); };
  const foe = () => ev(() => { const p = G.p, e = makeEnemy('gob', p.x + 200, p.y); e.hp = e.maxHp = 1e6; e.atkCd = 1e9; G.enemies.push(e); window.__hits = 0; let h = e.hp; window.__w = setInterval(() => { if (e.hp < h) { __hits++; h = e.hp; } }, 16); return 1; });
  if (run('summon')) {   // 소환물: 주인공 둘레를 돌다 가까운 적을 쳐요
    await arena(); await foe();
    await ev(() => { MOVES.tsum = prepMove({ ...MOVES[SK.F], summon: { n: 3, dur: 2, every: .5, range: 400, kind: 'sword', dmg: 10 } }); startMove('tsum'); });
    await pg.waitForTimeout(700); const mid = await ev(() => G.sum.length); await pg.waitForTimeout(2400);
    const r = await ev(() => ({ hits: __hits, left: G.sum.length }));
    await ev(() => { MOVES.tsum2 = prepMove({ ...MOVES[SK.F], summon: { n: 2, dur: 5, every: .5, range: 400, kind: 'sword', dmg: 10 } }); startMove('tsum2'); });
    await pg.waitForTimeout(800); const r2 = await ev(() => { const a = G.sum.length; enterRoom(G.rooms[1] || G.rooms[0], 'test'); return [a, G.sum.length]; });
    console.log('summon', JSON.stringify({ mid, ...r, r2 }));
    ok(mid === 3 && r.hits >= 3 && r.left === 0 && r2[0] === 2 && r2[1] === 0, 'summon');
  }
  if (run('zone')) {   // 지속 영역: 따라다니며 0.4초마다 / 화살이 맞은 자리에 생김
    await arena(); await foe();
    await ev(() => { const p = G.p; G.enemies[0].x = p.x + 40; MOVES.tz = prepMove({ ...MOVES[SK.F], dmg: 0, boom: undefined, final: undefined, zone: { rx: 120, ry: 50, dur: 2, every: .4, dmg: 5, follow: true, col: '#9fe8ff', look: 'blades' } }); startMove('tz'); });
    await pg.waitForTimeout(700);
    const a = await ev(() => { const q = G.tw.find(z => z.zone), p = G.p; const x0 = q.x; p.x += 150; return { x0, n: G.tw.length }; });
    await pg.waitForTimeout(100); const a2 = await ev(() => { const q = G.tw.find(z => z.zone); G.p.x -= 150; return q && q.x - G.p.x - 150; });
    await pg.waitForTimeout(2400); const a3 = await ev(() => ({ hits: __hits, left: G.tw.length }));
    console.log('zone follow', JSON.stringify({ a, a2, a3 }));
    ok(a.n === 1 && Math.abs(a2) < 5 && a3.hits >= 5 && a3.hits <= 7 && a3.left === 0, 'zone follow');
    await arena('serin'); await foe();
    const b = await ev(() => { const e = G.enemies[0]; MOVES.tza = prepMove({ ...MOVES[SK.D], charge: undefined, zone: { rx: 90, ry: 40, dur: 2, every: .4, dmg: 5, at: 'hit', pull: 120 } }); startMove('tza'); return e.x; });
    let b2 = null; for (let i = 0; i < 60 && b2 === null; i++) { await pg.waitForTimeout(25); b2 = await ev(() => { const q = G.tw.find(z => z.zone); return q ? q.x - G.enemies[0].x : null; }); }
    console.log('zone hit', JSON.stringify({ b, b2 }));
    ok(b2 !== null && Math.abs(b2) < 40, 'zone at hit');
  }
  if (run('askFit')) {   // 스킬을 다 가져도(10개) 고르기 창 줄이 창 안에 들어가고, 마지막 줄을 눌러 고를 수 있어요
    const r = await ev(() => { useSlot(0); const s = slot(); for (const id in CH.moves) if (CH.moves[id].rar !== undefined) gainSkill(s, id);
      goTown(); TOWN.skAsk = { key: 'A', i: 0 }; const L = skAskList(), n = L.length, last = saRow(n - 1, n);
      const lx = SA.x + 100, ly = last.y + last.h / 2, sx = cv.width / W, br = cv.getBoundingClientRect();
      return { n, bottom: last.y + last.h, panel: SA.y + SA.h, cx: br.left + lx * br.width / W, cy: br.top + ly * br.height / H }; });
    await pg.waitForTimeout(200); await pg.mouse.click(r.cx, r.cy); await pg.waitForTimeout(100);
    const sel = await ev(() => TOWN.skAsk && TOWN.skAsk.i); await pg.screenshot({ path: S + 'gacha_ask10.png' });
    console.log('askFit', JSON.stringify({ ...r, sel }));
    ok(r.n === 10 && r.bottom <= r.panel - 8 && sel === r.n - 1, 'askFit');
    await ev(() => { TOWN.skAsk = null; });
  }
  if (run('poison')) {   // 독: 3중첩까지 · 0.5초마다 · 보스도 · 죽은 적엔 없음 · 둘레로 퍼짐
    await arena(); await foe();
    const r = await ev(() => { const e = G.enemies[0], m = { dmg: 1, kb: 0, lift: 0, stun: 0, stop: 0, skill: true, poison: { n: 1, dur: 3, dmg: 4 } };
      for (let i = 0; i < 4; i++) hitEnemy(e, m, 1, 1); window.__ph = e.hp; window.__pn = 0; const h0 = __hits; window.__pc = () => __hits - h0; return { n: e.poisN }; });
    await pg.waitForTimeout(2000);
    const r2 = await ev(() => ({ ticks: __pc(), n: G.enemies[0].poisN }));
    const r3 = await ev(() => { const bk = Object.keys(ETYPES).find(k => ETYPES[k].boss), p = G.p, B = makeEnemy(bk, p.x + 300, p.y); B.hp = B.maxHp = 1e6; B.atkCd = 1e9; G.enemies.push(B);
      hitEnemy(B, { dmg: 1, kb: 0, lift: 0, stun: 0, stop: 0, skill: true, poison: { n: 1, dur: 3, dmg: 4 } }, 1, 1);
      const e = G.enemies[0]; e.hp = 1; hitEnemy(e, { dmg: 50, kb: 0, lift: 0, stun: 0, stop: 0, skill: true }, 1, 1); window.__dh = e.hp; return { boss: B.poisN, dead: e.dead }; });
    await pg.waitForTimeout(1000);
    const r4 = await ev(() => ({ deadHp: G.enemies[0].hp === __dh }));
    const r5 = await ev(() => { G.enemies.length = 0; const p = G.p, a = makeEnemy('gob', p.x + 200, p.y), b = makeEnemy('gob', p.x + 260, p.y), c = makeEnemy('gob', p.x + 600, p.y);
      for (const e of [a, b, c]) { e.hp = e.maxHp = 1e6; e.atkCd = 1e9; G.enemies.push(e); }
      hitEnemy(a, { dmg: 1, kb: 0, lift: 0, stun: 0, stop: 0, skill: true, poison: { n: 1, dur: 3, dmg: 4 }, poisonSpread: { rx: 120 } }, 1, 1); return [a.poisN, b.poisN, c.poisN || 0]; });
    console.log('poison', JSON.stringify({ r, r2, r3, r4, r5 }));
    ok(r.n === 3 && r2.ticks >= 3 && r2.ticks <= 5 && r3.boss > 0 && r3.dead && r4.deadHp && r5[0] === 1 && r5[1] === 1 && r5[2] === 0, 'poison');
  }
  if (run('smoke')) {   // 연막: 안 적은 공격 안 함 · 첫 타격 +50% · 끝나면 돌아옴 · 독 연기
    await arena();
    const r = await ev(() => { const p = G.p; G.enemies.length = 0; p.face = 1; for (const dx of [-50, -110]) { const e = makeEnemy('gob', p.x + dx, p.y); e.hp = e.maxHp = 1e6; e.atkCd = 0; G.enemies.push(e); }
      p.hp = CFG.player.hp; window.__hp0 = p.hp; window.__st = new Set(); window.__sw = setInterval(() => G.enemies.forEach(e => __st.add(e.state)), 16);
      MOVES.tsm = prepMove({ ...MOVES[SK.A], dmg: 0, go: undefined, range: [0, 1], arc: undefined, zr: undefined, final: undefined, smoke: { rx: 160, ry: 60, dur: 2 } }); startMove('tsm'); return G.smoke.length; });
    await pg.waitForTimeout(1500);
    const r2 = await ev(() => { clearInterval(__sw); const o = { hp: G.p.hp === __hp0, st: [...__st] }; const e = G.enemies[0], MR = Math.random; Math.random = () => .5;
      const m = { dmg: 100, kb: 0, lift: 0, stun: 0, stop: 0, skill: true }; let h = e.hp; hitEnemy(e, m, 1, 1); const d1 = h - e.hp; h = e.hp; hitEnemy(e, m, 1, 1); const d2 = h - e.hp; Math.random = MR; o.k = d1 / d2;
      window.__back = false; window.__bw = setInterval(() => { if (G.enemies.some(e => e.state === 'wind' || e.state === 'act')) __back = true; }, 16); return o; });
    await pg.waitForTimeout(3500);
    const r3 = await ev(() => { clearInterval(__bw); return { back: __back, left: G.smoke.length }; });
    const r4 = await ev(() => { G.enemies.forEach(e => { e.atkCd = 1e9; e.poisN = 0; }); spawnSmoke(G.p, { rx: 160, ry: 60, dur: 1.5, poison: { n: 1, dur: 2, dmg: 3 } }); return 1; });
    await pg.waitForTimeout(800);
    const r5 = await ev(() => G.enemies.map(e => e.poisN || 0));
    console.log('smoke', JSON.stringify({ r, r2, r3, r5 }));
    ok(r === 1 && r2.hp && !r2.st.includes('wind') && !r2.st.includes('act') && r2.k > 1.35 && r2.k < 1.65 && r3.back && r3.left === 0 && r5.every(n => n > 0), 'smoke');
  }
  if (run('yank')) {   // 밧줄: 맞은 적을 앞으로 끌어와요 (보스는 안 끌려와요)
    const pull = async kind => { await arena('serin'); return ev(k => { const p = G.p; p.face = 1; const e = makeEnemy(k === 'boss' ? Object.keys(ETYPES).find(q => ETYPES[q].boss) : 'gob', p.x + 300, p.y); e.hp = e.maxHp = 1e6; e.atkCd = 1e9; G.enemies.push(e); window.__x0 = e.x;
      MOVES.ty = prepMove({ ...MOVES[SK.D], charge: undefined, kb: 0, yank: {} }); startMove('ty'); return 1; }, kind); };
    await pull('gob'); await pg.waitForTimeout(1200); const g = await ev(() => G.enemies[0].x - G.p.x);
    await pull('boss'); const bo = await ev(() => { const B = G.enemies[0], x = B.x; yankIn(B, { wide: 200 }); return B.x - x; });
    console.log('yank', JSON.stringify({ g, bo }));
    ok(Math.abs(g) < 100 && Math.abs(bo) < 40, 'yank');
  }
  if (run('trapAt')) {   // 기술이 덫을 앞에 n개 놓아요. 밟으면 터지고 묶여요
    await arena('mujin');
    const r = await ev(() => { const p = G.p; p.face = 1; const e = makeEnemy('gob', p.x + 700, p.y); e.hp = e.maxHp = 1e6; e.atkCd = 1e9; G.enemies.push(e);
      MOVES.tt = prepMove({ ...MOVES[SK.A], dmg: 0, range: [0, 1], arc: undefined, final: undefined, go: undefined, tp: undefined, trapAt: { off: 90, n: 2 }, trap: { rx: 90, ry: 40, dmg: 10, root: 1.5 } }); startMove('tt'); return 1; });
    await pg.waitForTimeout(1400); const n = await ev(() => G.traps.length);
    await ev(() => { const e = G.enemies[0]; e.x = G.traps[0].x; e.y = G.traps[0].y; e.vx = 0; }); await pg.waitForTimeout(300);
    const r2 = await ev(() => ({ root: G.enemies[0].root || 0, left: G.traps.length }));
    console.log('trapAt', JSON.stringify({ n, r2 }));
    ok(n === 2 && r2.root > 0 && r2.left === 1, 'trapAt');
  }
  if (run('clone')) {   // 분신: 내 타격마다 분신 수만큼 한 번씩 더 (분신 타격은 따라 하지 않음)
    await arena('mujin'); await foe();
    await ev(() => { const H = hitEnemy; window.__hc = 0; hitEnemy = function (e, ...a) { __hc++; return H(e, ...a); };
      G.enemies[0].x = G.p.x + 60; spawnSummon(G.p, { summon: { kind: 'clone', n: 2, dur: 4, every: 99, mimic: .4, dmg: 0 } });
      hitEnemy(G.enemies[0], { dmg: 10, kb: 0, lift: 0, stun: 0, stop: 0, skill: true }, 1, 1); });
    await pg.waitForTimeout(500); const a = await ev(() => __hc); await pg.waitForTimeout(2000); const b = await ev(() => __hc);
    const c = await ev(() => G.sum.filter(q => q.kind === 'clone').length);
    console.log('clone', JSON.stringify({ a, b, c }));
    ok(a === 3 && b === 3 && c === 2, 'clone');
  }
  if (run('hawk')) {   // 매: 칠 때마다 작은 폭발(boom)
    await arena('serin'); await foe();
    await ev(() => { const A = aoe; window.__ac = 0; aoe = function (...a) { __ac++; return A(...a); }; G.enemies[0].x = G.p.x + 150;
      spawnSummon(G.p, { summon: { kind: 'hawk', n: 1, dur: 2, every: .3, dmg: 5, boom: { rx: 60, ry: 30, dmg: 3 } } }); });
    await pg.waitForTimeout(1500); const r = await ev(() => ({ ac: __ac, hits: __hits }));
    console.log('hawk', JSON.stringify(r));
    ok(r.ac >= 2 && r.hits >= 2, 'hawk');
  }
  // [기술, 비교할 처음 스킬] — 비교가 null이면 피해가 없거나 남의 피해를 키우는 기술 (budget 빼요)
  const NEW = { aren: [['n_thrust', 's1'], ['n_swords', 's4'], ['n_dive', 's1'], ['n_guard', 's1'], ['n_lance', 's1'], ['n_ward', 's4']],
    mujin: [['n_star', 's5'], ['n_gale', 's3'], ['n_trip', 's5'], ['n_smoke', null], ['n_btrap', 's5'], ['n_clone', null]],
    serin: [['n_pierce', 's2'], ['n_whirl', 's4'], ['n_venom', 's5'], ['n_rope', 's2'], ['n_bomb', 's2'], ['n_hawk', 's4']] };
  const RAR = { n_thrust: 0, n_swords: 3, n_star: 0, n_gale: 2, n_pierce: 0, n_whirl: 2, n_dive: 0, n_guard: 1, n_lance: 1, n_ward: 2, n_trip: 0, n_smoke: 1, n_btrap: 1, n_clone: 3, n_venom: 0, n_rope: 1, n_bomb: 1, n_hawk: 3 };
  // 기술 하나를 적 하나 앞에서 한 번 쓰고 준 피해 (치명타 끔, 적은 제자리)
  const cast = async (id, wait, seed = 7) => {
    await ev(([id, seed]) => { let z = seed; Math.random = () => .05 + .95 * ((z = z * 16807 % 2147483647) / 2147483647);   /* 매번 같은 씨앗: 화살비 같은 무작위 기술도 같은 모양 */ const p = G.p; p.x = 300; p.z = 0; p.vx = p.vz = 0; p.face = 1; p.mp = 999; p.cds = {}; p.state = 'idle'; p.move = null; G.enemies.length = 0;
      const M = MOVES[id], e = makeEnemy('gob', 300 + (M.rain ? (M.rainArea.from + M.rainArea.to) / 2 : M.shoot ? 260 : 90), p.y); e.hp = e.maxHp = 1e6; e.atkCd = 1e9; G.enemies.push(e); window.__h0 = e.hp;
      window.__pin && clearInterval(__pin); let ex = e.x; G.traps.length = 0; window.__pin = setInterval(() => { if (M.trapAt && G.traps[0]) ex = G.traps[0].x; e.x = ex; e.y = G.p.y; }, 16);   /* 덫 기술은 첫 덫 위에 */ G.tw.length = 0; G.sum.length = 0; G.projs.length = 0; p.tpN = 1; p.tpHit = new Set(); p.reN = 1; p.chain = 0; startMove(id); }, [id, seed]);   // trySkill과 같은 준비
    await pg.waitForTimeout(wait);
    return ev(() => { clearInterval(__pin); return __h0 - G.enemies[0].hp; });
  };
  if (run('skills') || run('budget')) {
    for (const c of Object.keys(NEW).filter(c => !process.env.ONLYC || c === process.env.ONLYC)) {
      await arena(c); await foe();
      const r = await ev(([c, L, RAR]) => { let z = 7; Math.random = () => .05 + .95 * ((z = z * 16807 % 2147483647) / 2147483647); /* .05부터: 치명타(5%) 끔 */ const s = slot(), o = {};
        for (const [id] of L) { o[id] = { has: !!CHARS[c].moves[id], rar: CHARS[c].moves[id] && CHARS[c].moves[id].rar === RAR[id] }; if (o[id].has) { gainSkill(s, id); } }
        if (L.every(([id]) => o[id].has)) { setLoad('A', L[0][0]); setLoad('S', L[1][0]); o.load = [SK.A, SK.S]; }
        return o; }, [c, NEW[c], RAR]);
      console.log('skills', c, JSON.stringify(r));
      for (const [id] of NEW[c]) ok(r[id] && r[id].has && r[id].rar, 'skill def ' + id);
      if (!NEW[c].every(([id]) => r[id] && r[id].has)) continue;
      ok(r.load && r.load[0] === NEW[c][0][0] && r.load[1] === NEW[c][1][0], 'skill load ' + c);
      for (const [id, base] of NEW[c].filter(([, b]) => b)) {
        const w = id => { const m = CH_MOVES[id]; return m && (m.summon || m.zone) ? ((m.summon || m.zone).dur + 1.3) * 1000 : m && m.trapAt ? 2400 : m && m.poison ? (m.poison.dur + 1.2) * 1000 : 1600; };
        const CH_MOVES = await ev(([id, base]) => ({ [id]: { summon: MOVES[id].summon, zone: MOVES[id].zone, trapAt: MOVES[id].trapAt, poison: MOVES[id].poison, mp: MOVES[id].mp, cd: MOVES[id].cd }, [base]: { mp: MOVES[base].mp, cd: MOVES[base].cd, summon: MOVES[base].summon, zone: MOVES[base].zone } }), [id, base]);
        const reps = await ev(([a, b]) => (MOVES[a].rain || MOVES[a].zone || MOVES[b].rain || MOVES[b].zone) ? 5 : 3, [id, base]);   // 실시간이라 한 번에 흔들려서 평균 (무작위가 큰 기술은 다섯 번)
        let dn = 0, db = 0; for (let i = 0; i < reps; i++) { const W = Math.max(w(id), w(base)); dn += await cast(id, W, 7 + i * 1000) / reps; db += await cast(base, W, 7 + i * 1000) / reps;   /* 같은 시간 기다려요 (독 · 덩굴처럼 늦게 들어오는 피해도 똑같이) */ }
        const kn = dn / CH_MOVES[id].mp, kb = db / CH_MOVES[base].mp, ratio = kn / kb, lo = .85, hi = RAR[id] === 3 || reps > 3 ? 1.3 : 1.15;   // 넉백·무작위로 한 번에 ±10% 흔들려서 조금 넓게
        console.log('budget', id, 'vs', base, JSON.stringify({ dn: Math.round(dn), db: Math.round(db), mpN: CH_MOVES[id].mp, mpB: CH_MOVES[base].mp, cdN: CH_MOVES[id].cd, cdB: CH_MOVES[base].cd, ratio: +ratio.toFixed(2) }));
        ok(dn > 0, 'skill hits ' + id);
        if (run('budget')) ok(ratio >= lo && ratio <= hi, `budget ${id} ${ratio.toFixed(2)}`);
      }
    }
  }
  if (run('modes')) {   // 새 스킬을 끼운 채 체험 방 · 도전의 탑 · 수련장 인형 방
    for (const c of Object.keys(NEW)) {
      await fresh();
      const r = await ev(([c, L]) => { useChar(c); const s = slot(); if (!L.every(([id]) => CHARS[c].moves[id])) return 'nodef'; for (const [id] of L) gainSkill(s, id); return 'ok'; }, [c, NEW[c]]);
      if (r !== 'ok') { ok(false, 'modes def ' + c); continue; }
      for (let j = 0; j < NEW[c].length; j += 2) for (const mode of ['try', 'tower', 'dojo']) {
        await ev(L => { setLoad('A', L[0]); setLoad('S', L[1]); }, [NEW[c][j][0], NEW[c][j + 1][0]]);
        await ev(([c, mode]) => { const bs = JOBS[c]; if (mode === 'try') { JOB_TRY = bs[0].id; newGame(JOB_DG.dojo); } else if (mode === 'tower') { JOB_TRY = ''; startTower(1); } else { JOB_TRY = ''; newGame(JOB_DG.dojo); } G.p.mp = 999; }, [c, mode]);
        await pg.waitForTimeout(300);
        for (const k of ['A', 'S']) { await ev(k => { G.p.cds = {}; G.p.mp = 999; G.p.state = 'idle'; G.p.move = null; trySkill(k); }, k); await pg.waitForTimeout(900); }
        const sk = await ev(() => [MOVES[SK.A].name, MOVES[SK.S].name]); console.log('modes', c, mode, JSON.stringify(sk));
      }
      await ev(() => { JOB_TRY = ''; });
    }
  }
  console.log('ERRORS', errs); await b.close();
})();
