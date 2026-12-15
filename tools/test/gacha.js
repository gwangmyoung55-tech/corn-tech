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
    await pg.keyboard.press('z'); await pg.waitForTimeout(120);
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
  console.log('ERRORS', errs); await b.close();
})();
