// 2장-2b 균열 2단계 (광산 · 성채): 열림 · 몬스터 · 새 행동 6개 · 보스 2 · 세트 2 · 잡화점 세트 고르기 · 도감 쪽 · 캡처
// node tools/test/rift2.js [open,mon,burrow,scatter,roll,combo,volley,heal,boss,set,shop,book,shots] — 캡처 /tmp/db-test/rift2/
const { chromium } = require('playwright'); const fs = require('fs');
fs.writeFileSync('/home/user/dungeon-breaker/_fuzz.html', fs.readFileSync('/home/user/dungeon-breaker/index.html', 'utf8'));
const OUT = '/tmp/db-test/rift2/'; fs.mkdirSync(OUT, { recursive: true });
const ALL = 'open,mon,burrow,scatter,roll,combo,volley,heal,boss,set,shop,book,shots';
const PARTS = (process.argv[2] || ALL).split(',');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  const fail = m => { errs.push(m); console.log('FAIL', m); };
  await pg.goto('file:///home/user/dungeon-breaker/_fuzz.html'); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload(); await pg.waitForTimeout(800);
  const W = ms => pg.waitForTimeout(ms), ev = (f, a) => pg.evaluate(f, a);
  await pg.click('#game', { position: { x: 5, y: 5 } }); await W(200);
  const part = async (n, f) => { if (!PARTS.includes(n)) return; try { await f(); } catch (e) { fail(n + ': ' + e.message.split('\n')[0]); } };
  const check = async (n, f, a) => { const o = await ev(f, a); for (const m of o) fail(n + ': ' + m); };
  await ev(() => {
    window.T = {
      idx: cls => SAVE.slots.findIndex(s => s.cls === cls),
      // Lv40 + 용암 지옥을 깬 칸 (균열 숲이 열려요)
      lv40: cls => { useSlot(T.idx(cls)); const s = slot(); s.lv = 40; for (const D of DUNGEONS) for (const f of ['n', 'h', 'x']) s.dg[D.id][f].c = Math.max(1, s.dg[D.id][f].c); return s; },
      go: (cls, diff = 3, dg = 0, eq) => {
        const s = diff === 3 ? T.lv40(cls) : (useSlot(T.idx(cls)), slot()); s.scr = {}; if (eq) { s.eq = {}; Object.assign(s.eq, eq); }
        TOWN.dg = dg; TOWN.diff = diff; newGame(); TALK = null; G.tut = null; G.enemies = []; G.tipQ = []; G.zones = []; G.projs = [];
        const p = G.p; p.x = 500; p.y = DOOR_Y; p.face = 1; p.state = 'idle'; p.hp = CFG.player.hp; p.inv = 0; return p;
      },
      foe: (t, dx = 200, dy = 0) => { const e = makeEnemy(t, G.p.x + dx, G.p.y + dy); e.state = 'idle'; e.st = 0; G.enemies.push(e); return e; },
      run: (sec, f) => { for (let i = 0; i < sec * 60; i++) { step(1 / 60); if (f) f(i); } },
      god: () => { G.p.hp = CFG.player.hp; },
      hit: { dmg: 1000, kb: 0, lift: 0, stun: 0, stop: 0, shake: 0 },
      noCrit: () => { G.gs.crit = -999; },
      near: (a, b, eps = .1) => Math.abs(a - b) <= eps * Math.max(1, Math.abs(b))
    };
  });

  await part('open', async () => {
    await check('open', () => {
      const o = [], s = T.lv40('aren'); s.dg.lava.x.c = 1;
      for (const D of DUNGEONS) s.dg[D.id].r = { c: 0, best: '' };
      if (!lockReason(s, DUNGEONS[1], 3).includes('고블린 숲 균열')) o.push('mine before forest ' + lockReason(s, DUNGEONS[1], 3));
      s.dg.forest.r.c = 1; if (lockReason(s, DUNGEONS[1], 3) !== '') o.push('mine closed ' + lockReason(s, DUNGEONS[1], 3));
      if (!lockReason(s, DUNGEONS[2], 3).includes('버려진 광산 균열')) o.push('fort before mine ' + lockReason(s, DUNGEONS[2], 3));
      s.dg.mine.r.c = 1; if (lockReason(s, DUNGEONS[2], 3) !== '') o.push('fort closed');
      if (!lockReason(s, DUNGEONS[3], 3).includes('흑철 성채 균열')) o.push('ice not after fort ' + lockReason(s, DUNGEONS[3], 3));
      for (const dg of [1, 2]) {
        TOWN.dg = dg; TOWN.diff = 3; newGame(); TALK = null; G.tut = null;
        const ids = G.rooms.flatMap(r => (r.foes || []).map(f => f[0]));
        if (ids.some(t => !t.startsWith('r_'))) o.push(DUNGEONS[dg].id + ' plain foe ' + ids.filter(t => !t.startsWith('r_')).join());
        const bs = G.rooms.find(r => r.boss); if (!bs.foes.some(f => f[0] === DUNGEONS[dg].rboss)) o.push('boss room ' + JSON.stringify(bs.foes));
      }
      for (const D of DUNGEONS) s.dg[D.id].r = { c: 0, best: '' };
      return o;
    });
  });

  await part('mon', async () => {
    await check('mon', () => {
      const o = [];
      for (const t of ['miner', 'bomber', 'golem', 'knight', 'archer', 'mage', 'rockking', 'darkknight']) {
        const d = ETYPES['r_' + t]; if (!d || !d.rift || d.base !== t || !d.name.startsWith('균열') || !d.rmove) { o.push('type ' + t); continue; }
        if (Math.abs(d.r - ETYPES[t].r * RIFT_K) > 1e-9) o.push('r ' + t);
      }
      if (ETYPES.r_rockking.moves.summon !== 'r_miner' || ETYPES.r_darkknight.moves.summon !== 'r_knight') o.push('summon ' + ETYPES.r_rockking.moves.summon + ' ' + ETYPES.r_darkknight.moves.summon);
      if (!ETYPES.r_golem.charge || ETYPES.golem.charge) o.push('golem charge');
      if (!PHASES.r_rockking || PHASES.r_rockking.length !== 3 || !PHASES.r_rockking[2].frenzy || PHASES.r_darkknight[0].k !== 'parry') o.push('phases');
      if (DUNGEONS[1].rboss !== 'r_rockking' || DUNGEONS[2].rboss !== 'r_darkknight') o.push('rboss');
      // 원래 광부(지옥 이하)는 lunge가 없어요 · 균열 광부도 charge 없이는 lunge를 안 골라요
      T.go('aren', 3, 1); const e = T.foe('r_miner', 250); const c = brainCtx(e);
      if (BSK.gob.find(s => s.k === 'lunge').sc(e, c, ETYPES.r_miner) !== 0) o.push('miner lunge');
      return o;
    });
  });

  await part('burrow', async () => {
    await check('burrow', () => {
      const o = [], p = T.go('aren', 3, 1), e = T.foe('r_miner', 260); e.atkCd = 99;
      const z0 = G.zones.length; brainDo(e, 'burrow', brainCtx(e));
      if (e.state !== 'rburrow' || G.zones.length !== z0 + 1) o.push('start ' + e.state + ' ' + G.zones.length);
      const z = G.zones[G.zones.length - 1]; if (Math.abs(z.x - p.x) > 2) o.push('zone x ' + z.x + ' ' + p.x);
      T.run(.5); if (!(e.inv > 0) || !e.under) o.push('not hidden'); const h0 = p.hp;
      T.run(.8); if (e.state === 'rburrow' || Math.abs(e.x - z.x) > 2 || e.under) o.push('no pop ' + e.state + ' ' + Math.round(e.x) + ' ' + z.x);
      if (!(p.hp < h0)) o.push('zone no dmg');
      return o;
    });
  });

  await part('scatter', async () => {
    await check('scatter', () => {
      const o = [], p = T.go('aren', 3, 1), e = T.foe('r_bomber', 380); e.atkCd = 99;
      const z0 = G.zones.length; brainDo(e, 'scatter', brainCtx(e));
      const Z = G.zones.slice(z0); if (Z.length !== 3 || Z.some(z => z.kind !== 'rift')) o.push('zones ' + Z.length);
      const xs = Z.map(z => Math.round(z.x - p.x)).sort((a, b) => a - b); if (xs[0] > -90 || xs[2] < 90) o.push('spread ' + xs);
      return o;
    });
  });

  await part('roll', async () => {
    await check('roll', () => {
      const o = [], p = T.go('aren', 3, 1), e = T.foe('r_golem', 260); e.atkCd = 99;
      const c = brainCtx(e); if (!(BSK.gob.find(s => s.k === 'lunge').sc(e, c, ETYPES.r_golem) > 1)) o.push('roll score');
      brainDo(e, 'lunge', c); const x0 = e.x; let ch = false;
      T.run(1.2, () => { T.god(); if (e.state === 'charge') ch = true; });
      if (!ch || x0 - e.x < 120) o.push('no roll ' + ch + ' ' + Math.round(x0 - e.x));
      return o;
    });
  });

  await part('combo', async () => {
    await check('combo', () => {
      const o = [], p = T.go('aren', 3, 2), e = T.foe('r_knight', 50); e.atkCd = 99; e.face = -1;
      let acts = 0, prev = ''; brainDo(e, 'combo', brainCtx(e));
      T.run(2, () => { T.god(); p.inv = 0; p.state = 'idle'; if (e.state === 'rec' || e.state === 'idle') e.atkCd = 99; if (e.state === 'act' && prev !== 'act') acts++; prev = e.state; });
      if (acts !== 2) o.push('acts ' + acts);
      return o;
    });
  });

  await part('volley', async () => {
    await check('volley', () => {
      const o = [], p = T.go('aren', 3, 2), e = T.foe('r_archer', 400); e.atkCd = 99; e.face = -1;
      brainDo(e, 'volley', brainCtx(e)); let ys = new Set();
      T.run(1, () => { T.god(); for (const q of G.projs) if (q.own === 'e' && q.kind === 'arrow') ys.add(Math.round(q.y)); });
      if (ys.size !== 3) o.push('lanes ' + [...ys]);
      return o;
    });
  });

  await part('heal', async () => {
    await check('heal', () => {
      const o = [], p = T.go('aren', 3, 2), m = T.foe('r_mage', 380), g = T.foe('r_knight', 300); m.atkCd = 99; g.atkCd = 99;
      g.hp = g.maxHp * .3; if (healTo(m) !== g) o.push('healTo');
      if (!(BSK.mage.find(s => s.k === 'heal').sc(m, brainCtx(m), ETYPES.r_mage) > 0)) o.push('heal score');
      brainDo(m, 'heal', brainCtx(m)); const h0 = g.hp;
      T.run(1.1, () => { T.god(); g.state = 'idle'; g.atkCd = 99; m.atkCd = 99; });
      if (Math.round(g.hp - h0) !== Math.round(g.maxHp * .25)) o.push('healed ' + Math.round(g.hp - h0));
      g.hp = g.maxHp * .3; m.cdK = {}; brainDo(m, 'heal', brainCtx(m)); const h1 = g.hp;
      T.run(.3, T.god); m.inv = 0; hitEnemy(m, { dmg: 5, kb: 0, lift: 0, stun: .5, stop: 0, shake: 0 }, 1);
      T.run(1, () => { T.god(); g.state = 'idle'; g.atkCd = 99; m.atkCd = 99; });
      if (g.hp !== h1) o.push('heal not cut ' + Math.round(g.hp - h1));
      return o;
    });
  });

  await part('boss', async () => {
    await check('boss', () => {
      const o = []; let p = T.go('aren', 3, 1); G.room = G.rooms.find(r => r.boss);
      let e = T.foe('r_rockking', 300); e.atkCd = 99; const z0 = G.zones.length;
      riftFissure(e, ETYPES.r_rockking); if (G.zones.length - z0 !== RB.fissN) o.push('fissure ' + (G.zones.length - z0));
      e.hp = e.maxHp * .69; e.inv = 0; e.brokenT = 0; e.state = 'idle'; T.run(.3, T.god);
      if (e.phase !== 1 || !(e.minions || []).length) o.push('rk phase1 ' + e.phase);
      const pool = ['r_miner', 'r_gob', 'r_bomber', 'r_golem', 'r_sling', 'r_boar'];
      if ((e.minions || []).some(m => !pool.includes(m.t))) o.push('rk minion ' + e.minions.map(m => m.t));
      for (const m of e.minions) { m.hp = 0; kill(m); }
      e.hp = e.maxHp * .14; e.z = 0; e.vz = 0; e.brokenT = 0; e.state = 'idle'; e.inv = 0; e.forceP = null; T.run(.3, T.god);
      if (e.phase !== 2 && e.phase !== 3) o.push('rk phase ' + e.phase);
      // 흑철 기사단장: 받아치기
      p = T.go('aren', 3, 2); G.room = G.rooms.find(r => r.boss); e = T.foe('r_darkknight', 90); e.atkCd = 99;
      riftParryStart(e); if (e.state !== 'rparry' || !e.mk || e.mk.icon !== '◆') o.push('parry start');
      const h0 = e.hp, ph = p.hp; hitEnemy(e, { dmg: 5, kb: 0, lift: 0, stun: 0, stop: 0, shake: 0, tick: true }, 1);
      if (e.state !== 'rparry' || e.hp !== h0) o.push('tick broke parry');
      hitEnemy(e, T.hit, 1); if (e.hp !== h0) o.push('parry took dmg'); if (!(p.hp < ph)) o.push('no counter'); if (e.state !== 'rec') o.push('after ' + e.state);
      riftParryStart(e); const seen = []; T.run(RB.parryT + .4, () => { T.god(); if (seen[seen.length - 1] !== e.state + (e.st | 0)) seen.push(e.state + (e.st | 0)); }); if (e.state === 'rparry') o.push('parry stuck ' + seen.join(' ') + ' ' + e.st);
      e.hp = e.maxHp * .14; e.inv = 0; e.brokenT = 0; e.state = 'idle'; e.phase = 2; T.run(.3, T.god); if (e.phase !== 3 || !G.riftFrenzy) o.push('dk frenzy ' + e.phase);
      return o;
    });
  });

  await part('set', async () => {
    await check('set', () => {
      const o = [], cls = 'aren', mk = (set, ks) => Object.fromEntries(ks.map(k => { const g = makeGear(36, 4, cls, k); g.set = set; return [k, g]; }));
      const K4 = ['wpn', 'head', 'body', 'feet'], K6 = [...K4, 'glove', 'belt'];
      if (!SETS.rrock.b6 || !SETS.rexec.b6 || SETS.rrock.dg !== 'mine' || SETS.rexec.dg !== 'fort') o.push('defs');
      let p = T.go(cls, 3, 1, mk('rrock', K4)); if (setN('rrock') !== 4) o.push('rrock n ' + setN('rrock'));
      const hit = () => { p.inv = 0; p.state = 'idle'; const h = p.hp; hurtPlayer(200, 1, false); return h - p.hp; };
      const d0 = hit(), d1 = hit(); if (p.rArm !== 2 || !(d1 < d0)) o.push('armor ' + p.rArm + ' ' + d0 + ' ' + d1);
      p.hp = CFG.player.hp; T.run(6.1); if (p.rArm !== 1) o.push('decay ' + p.rArm);
      p.rArm = 5; riftMove({ skill: true }); if (p.rArm !== 5) o.push('quake with 4');
      p = T.go(cls, 3, 1, mk('rrock', K6)); const e = T.foe('r_miner', 80); e.atkCd = 99; const eh = e.hp; p.rArm = 5;
      riftMove({ skill: false }); if (p.rArm !== 5) o.push('quake on basic'); riftMove({ skill: true }); if (p.rArm !== 0 || !(e.hp < eh)) o.push('quake ' + p.rArm + ' ' + (eh - e.hp));
      p = T.go(cls, 3, 2, mk('rexec', K4)); const f = T.foe('r_knight', 80);
      f.hp = f.maxHp * .2; const lo = riftHitMul(f, {}, 1, 100); f.hp = f.maxHp; const hi = riftHitMul(f, {}, 1, 100);
      if (Math.round(lo) !== 140 || Math.round(hi) !== 100) o.push('exec dmg ' + lo + ' ' + hi);
      p.cds = { A: 5, S: .5 }; riftExecKill(); if (p.cds.A !== 4 || p.cds.S !== 0 || p.execCrit) o.push('exec4 ' + JSON.stringify(p.cds) + p.execCrit);
      p = T.go(cls, 3, 2, mk('rexec', K6)); riftExecKill(); if (!p.execCrit || !riftCritSure({}) || riftCritSure({})) o.push('exec6');
      p.execCrit = true; if (riftCritSure({ tick: true }) || !p.execCrit) o.push('exec6 tick');
      return o;
    });
  });

  await part('shop', async () => {
    await check('shop', () => {
      const o = [], s = T.lv40('serin'); for (const D of DUNGEONS) s.dg[D.id].r = { c: 0, best: '' };
      goTown(); TOWN.tab = 2; TOWN.rsDg = undefined; s.dg.forest.r.c = 1;
      if (townItems().some(q => q.rsDgRow)) o.push('choice with one');
      s.dg.mine.r.c = 1; const L = townItems(), i = L.findIndex(q => q.rsDgRow);
      if (i < 0) o.push('no choice row'); if (riftShopDg(s) !== 'mine') o.push('default ' + riftShopDg(s));
      TOWN.idx = i; townBuy(); if (riftShopDg(s) !== 'forest') o.push('cycle ' + riftShopDg(s));
      townBuy(); if (riftShopDg(s) !== 'mine') o.push('cycle2 ' + riftShopDg(s));
      s.rsh = 60; const n0 = s.bag.length, g = rshBuy(s, riftShopDg(s), 'head');
      if (!g || g.set !== 'rrock' || Math.abs(g.lv - 34) > 0 || s.bag.length !== n0 + 1 || s.rsh !== 0) o.push('buy ' + JSON.stringify(g && [g.set, g.lv]));
      s.bag.pop(); TOWN.rsDg = undefined; for (const D of DUNGEONS) s.dg[D.id].r = { c: 0, best: '' };
      return o;
    });
  });

  await part('book', async () => {
    await check('book', () => {
      const o = [];
      if (BOOK_IDS.length !== 56 || BOOK_PGN !== 6 || BOOKL.cell !== 51) o.push('size ' + BOOK_IDS.length + ' ' + BOOK_PGN + ' ' + BOOKL.cell);
      for (const t of BOOK_IDS.filter(t => t.startsWith('r_'))) if (!BOOK_TXT[t] || !ETIPS[t]) o.push('text ' + t);
      const i = BOOK_IDS.indexOf('r_miner'), q = bookCell(i); if (q.pg !== 1 || q.y !== BOOKL.gy + 1 * (BOOKL.cell + BOOKL.gap)) o.push('cell ' + JSON.stringify(q));
      const j = BOOK_IDS.indexOf('r_gob'); REC.bi = j; pressed.clear(); pressed.add('up'); bookInput(); pressed.clear();
      if (bookPg(bookPos(REC.bi).r) !== 0 || BOOK[bookPos(REC.bi).r].d !== 'temple') o.push('up to page0 ' + REC.bi);
      for (const r of BOOK) { const last = bookCell(bookIdx(BOOK.indexOf(r), r.t.length - 1)); if (last.x + last.s > BOOKL.dx - 4 || last.y + last.s > BOOKL.gy + 334) o.push('overflow ' + r.d); }
      return o;
    });
  });

  await part('shots', async () => {
    await ev(() => { T.go('aren', 3, 1); G.room = G.rooms[1]; const m = T.foe('r_miner', 220); T.foe('r_golem', 330, 30); T.foe('r_bomber', 420, -30);
      G.enemies.forEach(e => { e.atkCd = 99; }); brainDo(m, 'burrow', brainCtx(m)); paused = false; });
    await W(500); await pg.screenshot({ path: OUT + 'mine.png' });
    await ev(() => { T.go('aren', 3, 2); G.room = G.rooms[1]; const g = T.foe('r_knight', 160); g.hp = g.maxHp * .3; const m = T.foe('r_mage', 380, 20); T.foe('r_archer', 460, -30);
      G.enemies.forEach(e => { e.atkCd = 99; }); brainDo(m, 'heal', brainCtx(m)); });
    await W(500); await pg.screenshot({ path: OUT + 'fort.png' });
    await ev(() => { T.go('aren', 3, 1); G.room = G.rooms.find(r => r.boss); const e = T.foe('r_rockking', 260); e.atkCd = 99; riftFissure(e, ETYPES.r_rockking); });
    await W(400); await pg.screenshot({ path: OUT + 'rockking.png' });
    await ev(() => { T.go('aren', 3, 2); G.room = G.rooms.find(r => r.boss); const e = T.foe('r_darkknight', 200); e.atkCd = 99; riftParryStart(e); });
    await W(400); await pg.screenshot({ path: OUT + 'darkknight.png' });
    await ev(() => { T.lv40('aren'); goTown(); TOWN.tab = REC_TAB; REC.sub = 1; REC.bi = BOOK_IDS.indexOf('r_miner'); });
    await W(300); await pg.screenshot({ path: OUT + 'book.png' });
    await ev(() => { const s = slot(); s.dg.forest.r.c = 1; s.dg.mine.r.c = 1; s.rsh = 75; TOWN.tab = 2; TOWN.idx = townItems().findIndex(q => q.rsDgRow); });
    await W(300); await pg.screenshot({ path: OUT + 'shop.png' });
  });

  await b.close();
  try { fs.unlinkSync('/home/user/dungeon-breaker/_fuzz.html'); } catch (e) { }
  console.log('ERRORS', JSON.stringify(errs));
})();
