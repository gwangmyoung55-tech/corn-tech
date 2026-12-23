// 2장-2b 균열 3단계 (얼음 · 용암): 열림 · 몬스터 · 새 행동 10개 · 보스 2 (얼음 거울 · 균열 화산) · 세트 2 · 도감 · 캡처
// node tools/test/rift3.js [open,mon,slide,cage,howl,frost,armor,blast,lavabomb,pounce,meteor,vent,mirror,volcano,phase,set,book,shots] — 캡처 /tmp/db-test/rift3/
const { chromium } = require('playwright'); const fs = require('fs');
fs.writeFileSync('/home/user/dungeon-breaker/_fuzz.html', fs.readFileSync('/home/user/dungeon-breaker/index.html', 'utf8'));
const OUT = '/tmp/db-test/rift3/'; fs.mkdirSync(OUT, { recursive: true });
const ALL = 'open,mon,slide,cage,howl,frost,armor,blast,lavabomb,pounce,meteor,vent,mirror,volcano,phase,set,book,shots';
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
      s.dg.forest.r.c = 1; s.dg.mine.r.c = 1;
      if (!lockReason(s, DUNGEONS[3], 3).includes('흑철 성채 균열')) o.push('ice before fort ' + lockReason(s, DUNGEONS[3], 3));
      s.dg.fort.r.c = 1; if (lockReason(s, DUNGEONS[3], 3) !== '') o.push('ice closed ' + lockReason(s, DUNGEONS[3], 3));
      if (!lockReason(s, DUNGEONS[4], 3).includes('얼음 동굴 균열')) o.push('lava before ice ' + lockReason(s, DUNGEONS[4], 3));
      s.dg.ice.r.c = 1; if (lockReason(s, DUNGEONS[4], 3) !== '') o.push('lava closed');
      for (const dg of [3, 4]) {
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
      for (const t of ['frostgob', 'icethrower', 'wolf', 'yeti', 'icemage', 'icelord', 'flamegob', 'magmabomber', 'hound', 'firemage', 'magmagolem', 'flamelord']) {
        const d = ETYPES['r_' + t]; if (!d || !d.rift || d.base !== t || !d.name.startsWith('균열') || !d.rmove) { o.push('type ' + t); continue; }
        if (!SHEETS['e_r_' + t]) o.push('sheet ' + t);
      }
      if (ETYPES.r_icelord.moves.summon !== 'r_frostgob' || ETYPES.r_flamelord.moves.summon !== 'r_flamegob') o.push('summon');
      if (PHASES.r_icelord[0].k !== 'mirrorWall' || PHASES.r_flamelord[0].k !== 'volcano' || !PHASES.r_icelord[2].frenzy || !PHASES.r_flamelord[2].frenzy) o.push('phases');
      if (DUNGEONS[3].rboss !== 'r_icelord' || DUNGEONS[4].rboss !== 'r_flamelord') o.push('rboss');
      if (RIFT_OPEN.length !== 5) o.push('open list');
      return o;
    });
  });

  await part('slide', async () => {
    await check('slide', () => {
      const o = [], p = T.go('aren', 3, 3), e = T.foe('r_frostgob', 260); e.atkCd = 99;
      const c = brainCtx(e); if (!(BSK.gob.find(s => s.k === 'lunge').sc(e, c, ETYPES.r_frostgob) > 1)) o.push('slide score');
      const i0 = G.ice.length; brainDo(e, 'lunge', c); let ch = false;
      T.run(1.2, () => { T.god(); if (e.state === 'charge') ch = true; });
      if (!ch || !(G.ice.length > i0)) o.push('no slide ice ' + ch + ' ' + (G.ice.length - i0));
      return o;
    });
  });

  await part('cage', async () => {
    await check('cage', () => {
      const o = [], p = T.go('aren', 3, 3), e = T.foe('r_icethrower', 380); e.atkCd = 99;
      const z0 = G.zones.length; brainDo(e, 'cage', brainCtx(e)); const Z = G.zones.slice(z0);
      if (Z.length !== 5 || Z.some(z => z.kind !== 'icicle')) o.push('zones ' + Z.length);
      const mid = Z.filter(z => Math.abs(z.x - p.x) < 2 && Math.abs(z.y - p.y) < 2); if (mid.length !== 1 || !(mid[0].delay > Z[0].delay)) o.push('center late');
      const h0 = p.hp; T.run(1.2, () => { p.inv = 0; }); if (p.hp !== h0) o.push('center hit early ' + (h0 - p.hp));
      T.run(.7, () => { p.inv = 0; }); if (!(p.hp < h0)) o.push('center no hit');
      return o;
    });
  });

  await part('howl', async () => {
    await check('howl', () => {
      const o = [], p = T.go('aren', 3, 3), e = T.foe('r_wolf', 300), w2 = T.foe('r_wolf', 420, 30), w3 = T.foe('r_wolf', 480, -30);
      G.enemies.forEach(q => { q.atkCd = 99; });
      if (!(BSK.boar.find(s => s.k === 'howl').sc(e, brainCtx(e), ETYPES.r_wolf) > 0)) o.push('score');
      brainDo(e, 'howl', brainCtx(e)); if (!(w2.rushQ > 0 && w3.rushQ > w2.rushQ)) o.push('rushQ ' + w2.rushQ + ' ' + w3.rushQ);
      const ch = new Set(); T.run(1.6, () => { T.god(); for (const q of [w2, w3]) if (q.state === 'charge') ch.add(q); });
      if (ch.size !== 2) o.push('pack no charge ' + ch.size);
      // 넷이 있어도 공격 차례를 넘지 않고, 자리가 나면 차례로 모두 돌진해요
      { T.go('aren', 3, 3); const e = T.foe('r_wolf', 300), L = [T.foe('r_wolf', 380, 30), T.foe('r_wolf', 440, -30), T.foe('r_wolf', 500, 10)], seen = []; G.enemies.forEach(q => { q.atkCd = 99; }); brainDo(e, 'howl', brainCtx(e)); let max = 0;
        T.run(5, () => { T.god(); max = Math.max(max, tokUsed()); G.enemies.forEach(q => { q.atkCd = 99; }); for (const q of L) if (q.state === 'charge' && !seen.includes(q)) seen.push(q); });
        if (max > tokCap()) o.push('차례 넘침 ' + max); if (seen.length !== 3) o.push('셋 다 돌진해야 ' + seen.length); }
      // 자리가 끝내 안 나면 그만두고 평소처럼 움직여요
      { T.go('aren', 3, 3); const w = T.foe('r_wolf', 300), a = T.foe('r_wolf', 420), b = T.foe('r_wolf', 480); let rush = 0; w.rushQ = .1; T.run(4, () => { T.god(); a.tokRes = b.tokRes = true; G.enemies.forEach(q => { q.atkCd = 99; }); if (ATK_ST.includes(w.state)) rush++; }); a.tokRes = b.tokRes = false; T.run(1, () => { T.god(); G.enemies.forEach(q => { q.atkCd = 99; }); if (ATK_ST.includes(w.state)) rush++; }); if (rush) o.push('포기 안 함'); }
      return o;
    });
  });

  await part('frost', async () => {
    await check('frost', () => {
      const o = [], p = T.go('aren', 3, 3), e = T.foe('r_yeti', 120); e.atkCd = 99;
      const z0 = G.zones.length, i0 = G.ice.length; brainDo(e, 'frost', brainCtx(e)); const z = G.zones[z0];
      if (!z || z.kind !== 'ice' || z.r !== RB.frostR) o.push('zone');
      const h0 = p.hp; T.run(1.1, () => { p.inv = 0; }); if (!(p.hp < h0) || !(G.ice.length > i0)) o.push('no hit/ice');
      return o;
    });
  });

  await part('armor', async () => {
    await check('armor', () => {
      const o = [], p = T.go('aren', 3, 3), m = T.foe('r_icemage', 380), a = T.foe('r_frostgob', 200); G.enemies.forEach(q => { q.atkCd = 99; });
      T.noCrit(); brainDo(m, 'armor', brainCtx(m)); if (a.iceArm !== RB.armorN) o.push('arm ' + a.iceArm);
      const d1 = riftHitMul(a, {}, 1, 100); if (Math.round(d1) !== 40 || a.iceArm !== 2) o.push('reduce ' + d1 + ' ' + a.iceArm);
      riftHitMul(a, { tick: true }, 1, 100); if (a.iceArm !== 2) o.push('tick used');
      riftHitMul(a, {}, 1, 100); riftHitMul(a, {}, 1, 100); if (a.iceArm !== 0 || Math.round(riftHitMul(a, {}, 1, 100)) !== 100) o.push('break');
      if (armorTo(m) !== a) o.push('retarget');
      return o;
    });
  });

  await part('blast', async () => {
    await check('blast', () => {
      const o = [], p = T.go('aren', 3, 4), e = T.foe('r_flamegob', 300); e.atkCd = 99;
      const c = brainCtx(e); if (BSK.gob.find(s => s.k === 'blast').sc(e, c, ETYPES.r_flamegob) !== 0) o.push('blast at full hp');
      e.hp = e.maxHp * .3; if (!(BSK.gob.find(s => s.k === 'blast').sc(e, brainCtx(e), ETYPES.r_flamegob) > 0)) o.push('no blast low');
      brainDo(e, 'blast', brainCtx(e)); if (e.state !== 'rblast') o.push('state ' + e.state);
      let z = null; T.run(2.3, () => { T.god(); if (!z) z = G.zones.find(q => q.kind === 'erupt' && q.r === RB.blastR); });
      if (!e.dead || !z) o.push('no boom ' + e.dead + ' ' + !!z);
      const f = T.foe('r_flamegob', 300); f.atkCd = 99; f.hp = f.maxHp * .3; brainDo(f, 'blast', brainCtx(f)); T.run(.2); f.hp = 1; hitEnemy(f, T.hit, 1);
      const zn = G.zones.length; T.run(.3); if (G.zones.some(q => q.r === RB.blastR && q.t < .4)) o.push('boom after kill');
      return o;
    });
  });

  await part('lavabomb', async () => {
    await check('lavabomb', () => {
      const o = [], p = T.go('aren', 3, 4), e = T.foe('r_magmabomber', 380); e.atkCd = 99; p.x += 300;
      const l0 = G.lava.length, z0 = G.zones.length; brainDo(e, 'lavabomb', brainCtx(e)); const z = G.zones[z0];
      if (!z || z.kind !== 'magma' || z.r !== RB.bombR) o.push('zone');
      T.run(1.3); if (!(G.lava.length > l0)) o.push('no lava');
      return o;
    });
  });

  await part('pounce', async () => {
    await check('pounce', () => {
      const o = [], p = T.go('aren', 3, 4), e = T.foe('r_hound', 300); e.atkCd = 99;
      brainDo(e, 'pounce', brainCtx(e)); if (e.state !== 'rpounce') o.push('state');
      let zmax = 0; T.run(.5, () => { T.god(); zmax = Math.max(zmax, e.z); });
      if (zmax < 80) o.push('not airborne ' + zmax);
      T.run(.4, T.god); if (e.state === 'rpounce' || e.z > 0 || Math.abs(e.x - p.x) > 20) o.push('land ' + e.state + ' ' + Math.round(e.x - p.x));
      return o;
    });
  });

  await part('meteor', async () => {
    await check('meteor', () => {
      const o = [], p = T.go('aren', 3, 4), e = T.foe('r_firemage', 400); e.atkCd = 99;
      const z0 = G.zones.length; brainDo(e, 'meteor', brainCtx(e)); const z = G.zones[z0];
      if (!z || z.kind !== 'erupt' || z.r !== RB.meteorR || Math.abs(z.x - p.x) > 2) o.push('zone');
      const h0 = p.hp; T.run(1.7, () => { p.inv = 0; }); if (!(p.hp < h0)) o.push('no hit');
      return o;
    });
  });

  await part('vent', async () => {
    await check('vent', () => {
      const o = [], p = T.go('aren', 3, 4), e = T.foe('r_magmagolem', 360); e.atkCd = 99;
      const z0 = G.zones.length; brainDo(e, 'vent', brainCtx(e)); const Z = G.zones.slice(z0);
      if (Z.length !== RB.ventN || Z.some(z => z.kind !== 'erupt')) o.push('zones ' + Z.length);
      if (!(Z[1].x < Z[0].x) || !(Z[1].delay > Z[0].delay)) o.push('order');
      return o;
    });
  });

  await part('mirror', async () => {
    await check('mirror', () => {
      const o = []; const p = T.go('serin', 3, 3); G.room = G.rooms.find(r => r.boss);
      const e = T.foe('r_icelord', 360); e.atkCd = 99; T.noCrit();
      if (riftMirror(e, ETYPES.r_icelord) !== true || !G.rwall) { o.push('no wall'); return o; }
      const w = G.rwall; if (!(w.x > p.x && w.x < e.x)) o.push('wall x ' + w.x);
      const h0 = e.hp; hitEnemy(e, T.hit, 1); if (e.hp !== h0) o.push('hit through wall');
      const n0 = G.projs.length; G.projs.push({ own: 'p', x: w.x - 30, y: p.y, z: 46, vx: 700, life: 1, m: T.hit, mul: 1, hit: new Set() });
      T.run(.15, T.god); if (!G.projs.some(q => q.own === 'e' && q.kind === 'arrow' && q.vx < 0)) o.push('no reflect'); if (e.hp !== h0) o.push('arrow passed');
      p.x = e.x + 80; hitEnemy(e, T.hit, -1); if (!(e.hp < h0)) o.push('same side blocked');
      T.run(RB.wallT + .5, T.god); if (G.rwall === w) o.push('wall stays');
      return o;
    });
  });

  await part('volcano', async () => {
    await check('volcano', () => {
      const o = []; const p = T.go('aren', 3, 4); G.room = G.rooms.find(r => r.boss);
      const e = T.foe('r_flamelord', 300); e.atkCd = 99; const l0 = G.lava.length;
      const e0x = e.x, e0y = e.y; riftVolcano(e, ETYPES.r_flamelord); if (!G.rvolc) o.push('none');
      const mine = () => G.lava.slice(l0).filter(q => Math.abs(q.x - e0x) < 1 && Math.abs(q.y - e0y) < 1);
      T.run(RB.volcStep * 2.5, T.god); const r1 = (mine()[0] || {}).r || 0;
      T.run(RB.volcStep * 3, T.god); const r2 = (mine()[0] || {}).r || 0; if (mine().length !== 1 || !(r2 > r1 && r1 > 50)) o.push('grow ' + r1 + ' ' + r2);
      for (let i = 0; i < 600 && G.rvolc; i++) T.run(1 / 60, T.god); if (G.rvolc || mine()[0].r !== 50 + RB.volcN * 34) o.push('end ' + mine().map(q => q.r));
      return o;
    });
  });

  await part('phase', async () => {
    await check('phase', () => {
      const o = [];
      for (const [dg, t] of [[3, 'r_icelord'], [4, 'r_flamelord']]) {
        T.go('aren', 3, dg); G.room = G.rooms.find(r => r.boss); const e = T.foe(t, 300); e.atkCd = 99;
        e.hp = e.maxHp * .69; e.inv = 0; e.brokenT = 0; e.state = 'idle'; T.run(.3, T.god);
        if (e.phase !== 1 || !(e.minions || []).length) o.push(t + ' phase1 ' + e.phase);
        if ((e.minions || []).some(m => !m.t.startsWith('r_') || !DUNGEON.rooms.some(r => r.foes.some(f => 'r_' + f[0] === m.t)))) o.push(t + ' minion ' + e.minions.map(m => m.t));
        for (const m of e.minions) { m.hp = 0; kill(m); }
        for (const k of PHASES[t].map(q => q.k)) { e.state = 'idle'; e.st = 0; if (!startPattern(e, ETYPES[t], k) && k !== 'mirrorWall') o.push(t + ' pattern ' + k); T.run(.05, T.god); }
        e.hp = e.maxHp * .14; e.inv = 0; e.brokenT = 0; e.state = 'idle'; e.z = 0; e.phase = 2; e.forceP = null; T.run(.3, T.god); if (e.phase !== 3 || !G.riftFrenzy) o.push(t + ' frenzy ' + e.phase);
        T.run(3, T.god);
      }
      return o;
    });
  });

  await part('set', async () => {
    await check('set', () => {
      const o = [], cls = 'aren', mk = (set, ks) => Object.fromEntries(ks.map(k => { const g = makeGear(38, 4, cls, k); g.set = set; return [k, g]; }));
      const K4 = ['wpn', 'head', 'body', 'feet'], K6 = [...K4, 'glove', 'belt'];
      if (!SETS.rfrost.b6 || !SETS.rinf.b6 || SETS.rfrost.dg !== 'ice' || SETS.rinf.dg !== 'lava' || RSET_KEYS.length !== 5) o.push('defs');
      // 절대영도 4: 평타 5번이면 얼어요 (스킬 · 틱은 안 세요)
      let p = T.go(cls, 3, 3, mk('rfrost', K4)); if (GS().basic < 10) o.push('st2 basic ' + GS().basic);
      let e = T.foe('r_frostgob', 80); e.atkCd = 99; e.hp = e.maxHp = 1e6;
      for (let i = 0; i < 4; i++) riftHitMul(e, {}, 1, 10); riftHitMul(e, { skill: true }, 1, 10); riftHitMul(e, { tick: true }, 1, 10);
      if (e.frozT > 0 || e.frost !== 4) o.push('count ' + e.frost);
      riftHitMul(e, {}, 1, 10); T.run(.05); if (!(e.frozT > 1) || e.state !== 'hurt') o.push('freeze ' + e.frozT + ' ' + e.state);
      T.run(1); if (e.state !== 'hurt') o.push('thaw early ' + e.state); T.run(.6); if (e.frozT > 0) o.push('stuck frozen');
      const b = T.foe('r_icelord', 200); b.atkCd = 99; for (let i = 0; i < 5; i++) riftHitMul(b, {}, 1, 10); if (!(b.frozT <= RB.frozB) || !(b.slowT > 0)) o.push('boss freeze');
      // 절대영도 6: 언 적을 때리면 깨지며 둘레 파편
      p = T.go(cls, 3, 3, mk('rfrost', K6)); e = T.foe('r_frostgob', 80); const n = T.foe('r_frostgob', 150, 20); G.enemies.forEach(q => { q.atkCd = 99; });
      e.frozT = 1; const nh = n.hp; riftHitMul(e, {}, 1, 10); if (e.frozT > 0 || !(n.hp < nh)) o.push('shatter ' + e.frozT + ' ' + (nh - n.hp));
      // 업화 4: 스킬마다 HP 3% · 스킬 피해 ×1.35
      p = T.go(cls, 3, 4, mk('rinf', K4)); if (GS().skill < 8) o.push('st2 skill'); e = T.foe('r_flamegob', 80);
      const h0 = p.hp; riftMove({ skill: true }); if (h0 - p.hp !== Math.round(CFG.player.hp * RB.infCost)) o.push('cost ' + (h0 - p.hp));
      riftMove({}); if (h0 - p.hp !== Math.round(CFG.player.hp * RB.infCost)) o.push('cost on basic');
      if (Math.round(riftHitMul(e, { skill: true }, 1, 100)) !== 135 || Math.round(riftHitMul(e, {}, 1, 100)) !== 100) o.push('inf dmg');
      p.hp = 1; riftMove({ skill: true }); if (p.hp !== 1) o.push('cost kills');
      // 업화 6: HP 절반 아래면 용암 줄 → 적이 타요
      p = T.go(cls, 3, 4, mk('rinf', K6)); e = T.foe('r_flamegob', 80); e.atkCd = 99; const f = T.foe('r_flamegob', 300); f.atkCd = 99;
      riftHitMul(e, {}, 1, 10); if ((G.rtrail || []).length) o.push('trail at full hp');
      p.hp = CFG.player.hp * .4; riftHitMul(e, {}, 1, 10); if ((G.rtrail || []).length !== 1) o.push('no trail');
      f.x = e.x; f.y = e.y; const fh = f.hp; T.run(.6, () => { p.hp = CFG.player.hp * .4; p.inv = 9; }); if (!(f.hp < fh)) o.push('trail no burn');
      T.run(RB.trailT); if (G.rtrail.length) o.push('trail stays');
      return o;
    });
  });

  await part('book', async () => {
    await check('book', () => {
      const o = [];
      if (BOOK_IDS.length !== 63 || BOOK_PGN !== 8 || BOOKL.cell !== 35) o.push('size ' + BOOK_IDS.length + ' ' + BOOK_PGN + ' ' + BOOKL.cell);
      for (const t of BOOK_IDS.filter(t => t.startsWith('r_'))) if (!BOOK_TXT[t] || !ETIPS[t]) o.push('text ' + t);
      for (const r of BOOK) { const last = bookCell(bookIdx(BOOK.indexOf(r), r.t.length - 1)); if (last.x + last.s > BOOKL.dx - 4 || last.y + last.s > BOOKL.gy + 334) o.push('overflow ' + r.d); }
      return o;
    });
  });

  await part('shots', async () => {
    await ev(() => { T.go('aren', 3, 3); G.room = G.rooms[1]; const t = T.foe('r_icethrower', 380); const y = T.foe('r_yeti', 160, 20); const m = T.foe('r_icemage', 460, -30); T.foe('r_wolf', 300, 40);
      G.enemies.forEach(e => { e.atkCd = 99; }); brainDo(t, 'cage', brainCtx(t)); brainDo(m, 'armor', brainCtx(m)); paused = false; });
    await W(500); await pg.screenshot({ path: OUT + 'ice.png' });
    await ev(() => { T.go('aren', 3, 4); G.room = G.rooms[1]; const g = T.foe('r_magmagolem', 300); const f = T.foe('r_firemage', 460, 20); const h = T.foe('r_hound', 380, -30); const b = T.foe('r_flamegob', 200, 30); b.hp = b.maxHp * .3;
      G.enemies.forEach(e => { e.atkCd = 99; }); brainDo(g, 'vent', brainCtx(g)); brainDo(f, 'meteor', brainCtx(f)); brainDo(h, 'pounce', brainCtx(h)); brainDo(b, 'blast', brainCtx(b)); });
    await W(450); await pg.screenshot({ path: OUT + 'lava.png' });
    await ev(() => { T.go('serin', 3, 3); G.room = G.rooms.find(r => r.boss); const e = T.foe('r_icelord', 360); e.atkCd = 99; riftMirror(e, ETYPES.r_icelord); const f = T.foe('r_frostgob', 120, 30); f.atkCd = 99; f.frozT = 2; });
    await W(400); await pg.screenshot({ path: OUT + 'icelord.png' });
    await ev(() => { T.go('aren', 3, 4); G.room = G.rooms.find(r => r.boss); const e = T.foe('r_flamelord', 300); e.atkCd = 99; riftVolcano(e, ETYPES.r_flamelord); G.rtrail = [{ x: G.p.x + 60, y: G.p.y, t: 0, hitT: 9 }, { x: G.p.x + 120, y: G.p.y + 10, t: 0, hitT: 9 }]; });
    await W(2800); await pg.screenshot({ path: OUT + 'flamelord.png' });
    await ev(() => { T.lv40('aren'); goTown(); TOWN.tab = REC_TAB; REC.sub = 1; REC.bi = BOOK_IDS.indexOf('r_icelord'); });
    await W(300); await pg.screenshot({ path: OUT + 'book.png' });
  });

  await b.close();
  try { fs.unlinkSync('/home/user/dungeon-breaker/_fuzz.html'); } catch (e) { }
  console.log('ERRORS', JSON.stringify(errs));
})();
