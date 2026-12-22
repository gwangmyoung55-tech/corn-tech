// 2장-2a 장비 확장: 저장 · 7칸 · 신화 · 하나만 · 힘 18 · 세트 · 전설 · 단계 · 드롭 · 업적 · 화면 · 대장간 · 캡처
// node tools/test/gear2.js [save,slots,tier,mythic,one,drop,ach,powers,sets,uniq,ui,forge,shots] — 캡처 /tmp/db-test/gear2/
const { chromium } = require('playwright'); const fs = require('fs');
fs.writeFileSync('/home/user/dungeon-breaker/_fuzz.html', fs.readFileSync('/home/user/dungeon-breaker/index.html', 'utf8'));
const OUT = '/tmp/db-test/gear2/'; fs.mkdirSync(OUT, { recursive: true });
const ALL = 'save,slots,tier,mythic,one,drop,ach,powers,sets,uniq,ui,forge,shots';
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
  // 공용 도우미: 캐릭터 고르고 장비 끼고 숲 보통에 들어가서 적 하나만 남기기
  await ev(() => {
    window.T = {
      mk: (s, m, ch, r = 5) => { const g = makeGear(10, r, ch, s); if (m) g.m = m; return g; },
      go: (cls, eq, diff = 0) => {
        useSlot(SAVE.slots.findIndex(s => s.cls === cls)); const s = slot(); s.eq = {}; Object.assign(s.eq, eq || {}); s.scr = {};
        TOWN.dg = 0; TOWN.diff = diff; newGame(); TALK = null; G.tut = null; G.enemies = [];
        const p = G.p; p.x = 400; p.y = DOOR_Y; p.face = 1; p.state = 'idle'; return p;
      },
      foe: (dx = 60, dy = 0, t) => { const e = makeEnemy(t || DUNGEON.rooms[0].foes[0][0], G.p.x + dx, G.p.y + dy); e.hp = e.maxHp = 99999; G.enemies.push(e); return e; },
      basic: { dmg: 10, kb: 0, lift: 0, stun: 0, stop: 0, shake: 0 },
      skill: { dmg: 10, kb: 0, lift: 0, stun: 0, stop: 0, shake: 0, skill: true },
      near: (a, b, eps = .02) => Math.abs(a - b) <= eps * Math.max(1, Math.abs(b))
    };
  });

  await part('save', async () => {
    await check('save', async () => {
      const o = [];
      const n = normSave({ slots: [{ cls: 'aren', name: 'A', eq: { wpn: { s: 'wpn', r: 3, lv: 9, b: 5, o: [], u: 'vamp', en: 7 }, head: { s: 'head', r: 1, lv: 3, b: 4, o: [['atk', 3]] } },
        bag: [{ s: 'glove', r: 5, lv: 38, b: 9, o: [], m: 'm_split' }, { s: 'belt', r: 5, lv: 99, b: 9, o: [], m: 'm_wave' }, { s: 'wpn', r: 9, lv: 3, b: 1, o: [] }] }] });
      const s = n.slots[0];
      if (!(s.eq.wpn && s.eq.wpn.en === 7 && s.eq.wpn.u === 'vamp' && s.eq.head)) o.push('old eq lost ' + JSON.stringify(s.eq));
      if (s.eq.glove || s.eq.belt) o.push('new slots not empty');
      if (s.bag[0].lv !== 38 || s.bag[0].r !== 5 || !MYTH.aren[s.bag[0].m]) o.push('mythic glove ' + JSON.stringify(s.bag[0]));
      if (s.bag[1].lv !== 40 || s.bag[1].m !== 'm_wave') o.push('lv clamp / own power ' + JSON.stringify(s.bag[1]));
      if (s.bag[2].r !== 5 || !MYTH.aren[s.bag[2].m]) o.push('rarity clamp 9→5 gives power ' + JSON.stringify(s.bag[2]));
      const back = normSave(await bkDecode(await bkEncode(n)));
      if (!(back && back.slots[0].bag[0].m === s.bag[0].m && back.slots[0].bag[0].lv === 38)) o.push('backup');
      return o;
    });
  });

  await part('slots', async () => {
    await check('slots', () => {
      const o = [];
      if (GSLOTS.join() !== 'wpn,head,body,feet,acc,glove,belt') o.push('GSLOTS ' + GSLOTS);
      if (GSLOT.glove.base !== 'critD' || GSLOT.belt.base !== 'hp') o.push('bases');
      if (Math.round(GSLOT.glove.bv(10)) !== 20 || Math.round(GSLOT.belt.bv(10)) !== 10) o.push('bv');
      const g = makeGear(10, 1, 'aren', 'glove'), h = makeGear(10, 1, 'aren', 'belt');
      if (!g.n.endsWith('강철 장갑') || !h.n.endsWith('쇠 허리띠')) o.push('names ' + g.n + ' / ' + h.n);
      g.en = 5; h.en = 2; const e = enSum({ eq: { glove: g, belt: h } });
      if (e.critD !== 15 || e.hp !== 6) o.push('enSum ' + JSON.stringify(e));
      const st = gearStats({ eq: { glove: g, belt: h } });
      if (st.critD < g.b || st.hp < h.b) o.push('gearStats base');
      return o;
    });
  });

  await part('tier', async () => {
    await check('tier', () => {
      const o = [];
      if ([3, 4, 6, 7, 15, 16, 30, 31, 40].map(tierOf).join() !== '0,1,1,2,2,3,3,4,4') o.push('tierOf');
      for (const k of OPT_KEYS) if (GOPT[k].t.length !== 5 || GOPT[k].t[4][1] <= GOPT[k].t[2][1]) o.push('GOPT ' + k);
      if (TIER_NAME.length !== 5) o.push('TIER_NAME');
      if (!makeGear(40, 1, 'aren', 'head').n.endsWith('성좌 왕관')) o.push('lv40 name');
      if (!makeGear(20, 1, 'aren', 'glove').n.endsWith('용린 장갑')) o.push('lv20 name');
      return o;
    });
  });

  await part('mythic', async () => {
    await check('mythic', () => {
      const o = [];
      if (RARITY[5].name !== '신화' || RARITY[5].col !== '#ff4a5a' || RARITY[5].price !== 900) o.push('RARITY[5]');
      if (R_SCORE[5] <= Math.max(...R_SCORE.slice(0, 5))) o.push('R_SCORE');
      for (const ch of ['aren', 'mujin', 'serin']) {
        if (Object.keys(MYTH[ch]).length !== 6) o.push('6 powers ' + ch);
        const g = makeGear(10, 5, ch, 'body');
        if (!MYTH[ch][g.m]) o.push('power owner ' + ch + ' ' + g.m);
        if (g.o.length !== 3) o.push('opts');
        if (g.b !== Math.round(GSLOT.body.bv(10) * 1.35)) o.push('base ×1.35');
        if (!/^(신화의|전설 너머의) /.test(g.n)) o.push('name ' + g.n);
      }
      if (dismantleOf(makeGear(1, 5, 'aren', 'wpn')).ess !== 2 * dismantleOf(makeGear(1, 3, 'aren', 'wpn')).ess) o.push('ess ×2');
      return o;
    });
  });

  await part('one', async () => {
    await check('one', () => {
      const o = [], a = T.mk('head', 'm_wave', 'aren'), b = T.mk('wpn', 'm_pull', 'aren'), c = T.mk('belt', 'm_quake', 'aren');
      let st = gearStats({ eq: { head: a, belt: c } });
      if (st.myth !== 'm_wave' || st.mythOff.join() !== 'belt') o.push('first slot wins ' + st.myth + ' ' + st.mythOff);
      st = gearStats({ eq: { head: a, wpn: b, belt: c } });
      if (st.myth !== 'm_pull' || st.mythOff.join() !== 'head,belt') o.push('wpn first ' + st.myth + ' ' + st.mythOff);
      if (st.hp < a.b + c.b) o.push('numbers both count');
      b.brk = true; st = gearStats({ eq: { head: a, wpn: b } });
      if (st.myth !== 'm_wave' || !st.mythOff.includes('wpn')) o.push('broken off ' + st.myth);
      T.go('aren', { head: T.mk('head', 'm_wave', 'aren') }); if (!hasM('m_wave') || hasM('m_pull')) o.push('hasM');
      return o;
    });
  });

  await part('drop', async () => {
    await check('drop', () => {
      const o = [], keep = { ...MYTH_DROP };
      MYTH_DROP.hellBoss = 1; MYTH_DROP.hellElite = 1;
      T.go('aren', {}, 2); let e = makeEnemy(DUNGEON.boss, 500, DOOR_Y); dropLoot(e);
      if (!G.items.some(it => it.k === 'box' && it.b.r === 5)) o.push('hell boss no mythic');
      G.items = []; e = T.foe(); makeElite(e, ['swift']); dropLoot(e); if (!G.items.some(it => it.k === 'box' && it.b.r === 5)) o.push('hell elite no mythic');
      G.items = []; dropLoot(T.foe()); if (G.items.some(it => it.k === 'box' && it.b.r === 5)) o.push('hell mob mythic');
      T.go('aren', {}, 0); dropLoot(makeEnemy(DUNGEON.boss, 500, DOOR_Y)); if (G.items.some(it => it.k === 'box' && it.b.r === 5)) o.push('normal boss mythic');
      Object.assign(MYTH_DROP, keep);
      const bs = makeEnemy(DUNGEON.boss, 500, DOOR_Y); G.tower = { f: 20 }; if (mythRoll(bs) !== .03) o.push('tower 20 ' + mythRoll(bs));
      G.tower.f = 15; if (mythRoll(bs) !== 0) o.push('tower 15'); G.tower.f = 21; if (mythRoll(bs) !== 0) o.push('tower 21 not boss floor'); G.tower = null;
      if (MYTH_DROP.hellBoss !== .015 || MYTH_DROP.hellElite !== .003) o.push('rates');
      return o;
    });
  });

  await part('ach', async () => {
    await check('ach', () => {
      const o = [];
      if (ACH.length !== 38) o.push('ACH ' + ACH.length);   // 2장-2b 균열 업적 2개 · 신전 · 첨탑 1개씩 더함
      const a = achOf('myth1'); if (!a || a.title !== '신화의 주인' || a.r.ess !== 30) o.push('myth1 def');
      delete SAVE.ach.myth1; SAVE.stats.myth = 0; achCheck(); if (SAVE.ach.myth1) o.push('unlocked early');
      T.go('aren', {}); const bs = slot(); bs.bag = []; bs.box = []; boxAdd(bs, { k: 'boss', dg: 'forest', d: 'n', r: 5, lv: 9 }); boxOpenOne(bs, 0); if (!SAVE.ach.myth1) o.push('pick mythic no ach');
      return o;
    });
  });

  await part('powers', async () => {
    await check('powers', () => {
      const o = [], U = (ch, m) => T.go(ch, { acc: T.mk('acc', m, ch) });
      let p, e, h;
      // 아렌
      p = U('aren', 'm_wave'); p.move = 'atk1'; for (let i = 0; i < 3; i++) mythAct(p, MOVES.atk1, 0);
      if (G.projs.filter(q => q.kind === 'swave').length !== 1) o.push('m_wave ' + G.projs.length);
      p = U('aren', 'm_pull'); e = T.foe(250); const x0 = e.x; mythEnd(p, { skill: true }); if (!(e.x < x0 - 50)) o.push('m_pull ' + x0 + '→' + e.x);
      e.x = x0; mythEnd(p, { skill: true }); if (e.x !== x0) o.push('m_pull cd');
      p = U('aren', 'm_riposte'); e = T.foe(60); h = e.hp; mythJust(p); if (!(e.hp < h)) o.push('m_riposte');
      p = U('aren', 'm_blades'); e = T.foe(60); for (let i = 0; i < 5; i++) { p.bladeAt = -9; hitEnemy(e, T.skill, 1, 1); }
      if (G.sum.filter(q => q.myB).length !== 3) o.push('m_blades max ' + G.sum.filter(q => q.myB).length);
      G.echo = []; hitEnemy(e, T.basic, 1, 1); if (G.echo.filter(q => q.m.myth).length !== 3) o.push('m_blades stab ' + G.echo.length);
      p = U('aren', 'm_quake'); e = T.foe(60); h = e.hp; p.move = 'stomp'; mythAct(p, MOVES.stomp, 0); if (!(e.hp < h)) o.push('m_quake stomp');
      h = e.hp; p.state = 'move'; p.move = 'air'; p.quakeAt = -9; mythLand(p); if (!(e.hp < h)) o.push('m_quake land');
      p = U('aren', 'm_undying'); const P = CFG.player; p.hp = Math.round(P.hp * .1); mythAfterHurt(p);
      if (!(T.near(p.hp, Math.round(P.hp * .1) + Math.round(P.hp * .2), .02) && p.inv >= 2 && G.undyUsed)) o.push('m_undying ' + p.hp);
      p.hp = 1; mythAfterHurt(p); if (p.hp !== 1) o.push('m_undying once');
      p = U('aren', 'm_undying'); p.hp = 1; p.state = 'idle'; p.inv = 0; G.p.st = 1; hurtPlayer(99999, 1, false); if (!(p.hp > 0)) o.push('m_undying saves from death');
      // 무진
      p = U('mujin', 'm_after'); e = T.foe(0); h = e.hp; mythDodge(p); mythUpdate(.3); if (e.hp !== h) o.push('m_after early'); mythUpdate(.35); if (!(e.hp < h)) o.push('m_after');
      p = U('mujin', 'm_iaido'); e = T.foe(); p.iaiT = G.playT - 5; if (!T.near(mythHit(e, T.basic, 10), 25)) o.push('m_iaido x2.5'); if (!T.near(mythHit(e, T.basic, 10), 10)) o.push('m_iaido once');
      p = U('mujin', 'm_dance'); p.chain = 4; if (!T.near(mythSpd(p, {}), 1.2)) o.push('m_dance spd ' + mythSpd(p, {})); p.chain = 9; if (!T.near(mythSpd(p, {}), 1.2)) o.push('m_dance cap');
      p.chain = 2; mythChainEnd(p, { skill: true }); p.chain = 0; if (mythChainNext(p, null) !== 3) o.push('m_dance hold'); if (mythChainNext(p, null) !== 0) o.push('m_dance hold used');
      p = U('mujin', 'm_shadow'); e = T.foe(); p.shadowCd = 0; mythUpdate(.01); if (!G.sum.some(q => q.mySk && q.kind === 'clone')) o.push('m_shadow spawn');
      G.echo = []; mimicHit(e, T.basic, 1, 1); if (G.echo.length) o.push('m_shadow copies basic'); mimicHit(e, T.skill, 1, 1); if (G.echo.length !== 1) o.push('m_shadow skill');
      p = U('mujin', 'm_venom'); e = T.foe(); hitEnemy(e, T.basic, 1, 1); if (!(e.poisN >= 1)) o.push('m_venom'); const pn = e.poisN; hitEnemy(e, T.skill, 1, 1); if (e.poisN !== pn) o.push('m_venom skill');
      p = U('mujin', 'm_smoke'); mythJust(p); mythJust(p); if (G.smoke.length !== 1) o.push('m_smoke ' + G.smoke.length);
      // 세린
      p = U('serin', 'm_split'); shootArrow(p, MOVES.atk1); if (G.projs.length !== 3 || !G.projs.filter(q => q.side).every(q => T.near(q.mul, G.projs[0].mul * .4))) o.push('m_split ' + G.projs.length);
      p = U('serin', 'm_sniper'); e = T.foe(700); if (!T.near(mythHit(e, T.basic, 10), 15)) o.push('m_sniper far ' + mythHit(e, T.basic, 10)); e.x = p.x + 60; if (!T.near(mythHit(e, T.basic, 10), 10)) o.push('m_sniper near');
      p = U('serin', 'm_trapper'); mythDodge(p); mythDodge(p); if (G.traps.length !== 1) o.push('m_trapper ' + G.traps.length);
      p = U('serin', 'm_plague'); e = T.foe(); const e2 = T.foe(80); e.poisN = 2; e.poisD = 3; e.poisMul = 1; mythKill(e); if (!(e2.poisN >= 2)) o.push('m_plague');
      p = U('serin', 'm_hawk'); mythUpdate(.01); mythUpdate(.01); if (G.sum.filter(q => q.myH).length !== 1) o.push('m_hawk ' + G.sum.length);
      p = U('serin', 'm_gale'); p.walkAt = G.playT; if (!T.near(mythSpd(p, {}), 1.15) || !T.near(mythSpd(p, { skill: true }), 1)) o.push('m_gale spd');
      shootArrow(p, MOVES.atk1); const m1 = G.projs[0].mul; p.walkAt = -9; shootArrow(p, MOVES.atk1); if (!T.near(m1, G.projs[1].mul * 1.2)) o.push('m_gale dmg ' + m1 + ' ' + G.projs[1].mul);
      // 다른 힘은 꺼져 있어요
      p = U('serin', 'm_gale'); p.chain = 4; if (!T.near(mythSpd(p, {}), 1)) o.push('dance leaks');
      return o;
    });
  });

  await part('sets', async () => {
    await check('sets', () => {
      const o = [], S = set => Object.fromEntries(['wpn', 'head', 'body', 'feet'].map(k => { const g = makeGear(10, 4, 'aren', k); g.set = set; return [k, g]; }));
      if (SETS.frost.dg !== 'ice' || SETS.blaze.dg !== 'lava' || SET_KEYS.length !== 7) o.push('defs');
      let p = T.go('aren', S('frost')); if (G.gs.basic < 10) o.push('frost 2 basic');
      const e = T.foe(60), e2 = T.foe(120); let h = e2.hp;
      for (let i = 0; i < 4; i++) { p.frostDone = false; hitEnemy(e, T.basic, 1, 1); }
      if (!(e2.slowT > 0 && e2.hp < h)) o.push('frost shards ' + e2.slowT);
      if (!(eSpd(e2) < eSpd({ ...e2, slowT: 0 }))) o.push('slow eSpd');
      p = T.go('aren', S('blaze')); if (G.gs.skill < 8) o.push('blaze 2 skill');
      const f = T.foe(60); hitEnemy(f, T.skill, 1, 1); if (!(f.burnT > 0)) o.push('blaze burn');
      if (!T.near(mythHit(f, T.basic, 10), 11.5)) o.push('blaze +15%');
      h = f.hp; mythUpdate(.6); if (!(f.hp < h)) o.push('burn tick');
      return o;
    });
  });

  await part('uniq', async () => {
    await check('uniq', () => {
      const o = [], L = u => { const g = makeGear(10, 3, 'aren', 'acc'); g.u = u; return { acc: g }; };
      if (UNIQ_KEYS.length !== 16) o.push('16 uniq ' + UNIQ_KEYS.length);
      let p = T.go('aren', L('echo')); let e = T.foe(); const keep = MY.echoP; MY.echoP = 1; G.echo = []; hitEnemy(e, T.skill, 1, 1); MY.echoP = keep;
      if (!G.echo.some(q => q.m.echoU && T.near(q.mul, .5))) o.push('echo');
      p = T.go('aren', L('quake')); e = T.foe(); e.state = 'down'; if (!T.near(mythHit(e, T.basic, 10), 13)) o.push('quake');
      const cd0 = (T.go('aren', {}), CFG.player.dodgeCd); p = T.go('aren', L('fleet')); if (!T.near(CFG.player.dodgeCd, cd0 * .6)) o.push('fleet ' + CFG.player.dodgeCd + ' vs ' + cd0);
      p = T.go('aren', L('thrill')); mythKill(T.foe()); if (!(p.thrillT === 3 && T.near(mythSpd(p, {}), 1.12) && T.near(mythMoveK(p), 1.12))) o.push('thrill');
      p = T.go('aren', L('aegis')); const sh = Math.round(CFG.player.hp * .15); if (p.shield !== sh) o.push('aegis ' + p.shield);
      if (mythHurt(p, 5) !== 0 || p.shield !== sh - 5) o.push('aegis absorb'); if (mythHurt(p, sh) !== 5) o.push('aegis rest');
      p = T.go('aren', L('lucky')); e = T.foe(); makeElite(e, ['swift']); dropLoot(e); if (G.items.filter(it => it.k === 'box').length !== 2) o.push('lucky');
      p = T.go('aren', L('chill')); e = T.foe(); mythAfterHit(e, T.basic, 1, 1, true); if (!(e.slowT > 0)) o.push('chill');
      p = T.go('aren', L('surge')); p.dmgMul = 1; p.mp = CFG.player.mp; mythStart(p, { skill: true, mp: 10 }); if (!T.near(p.dmgMul, 1.2)) o.push('surge');
      p.dmgMul = 1; p.mp = 0; mythStart(p, { skill: true, mp: 10 }); if (p.dmgMul !== 1) o.push('surge low mp');
      return o;
    });
  });

  // 마을 장비 탭: 아렌 칸에 신화 둘 + 가방에 장갑
  const town = (tab) => ev((tab) => { useSlot(0); const s = slot(); s.eq = { wpn: T.mk('wpn', 'm_wave', 'aren'), belt: T.mk('belt', 'm_quake', 'aren'), acc: makeGear(9, 3, 'aren', 'acc') }; s.bag = [T.mk('glove', 'm_blades', 'aren'), makeGear(30, 2, 'aren', 'glove'), makeGear(40, 4, 'aren', 'belt')];
    G = null; scene = 'town'; TALK = null; TOWN.lockT = 0; TOWN.tab = tab === 'gear' ? GEAR_TAB : 0; TOWN.gc = 0; TOWN.idx = 0; TOWN.rf = null; TOWN.ham = null; }, tab);

  await part('ui', async () => {
    await town('gear'); await W(150);
    await check('ui', () => {
      const o = [];
      if (NEQ !== 7) o.push('NEQ');
      const r6 = gCell(6); if (r6.x + r6.s > TP.x + TP.w) o.push('7th cell outside panel ' + (r6.x + r6.s));
      if (gCell(7).y < gCell(6).y + gCell(6).s) o.push('bag overlaps eq');
      if (gAt(5) !== slot().eq.glove || gAt(6) !== slot().eq.belt || gAt(7) !== slot().bag[0]) o.push('gAt');
      gearClick(r6.x + 5, r6.y + 5); if (TOWN.gc !== 6) o.push('click belt ' + TOWN.gc);
      const b0 = gCell(7); gearClick(b0.x + 5, b0.y + 5); gearClick(b0.x + 5, b0.y + 5);   // 두 번: 장갑 장착
      if (!slot().eq.glove || slot().eq.glove.m !== 'm_blades') o.push('equip glove');
      if (!gearStats(slot()).mythOff.includes('glove')) o.push('glove mythic should be off');
      TOWN.gc = 6; pressed.add('down'); gearInput(); pressed.clear(); if (TOWN.gc !== 7 + 5) o.push('down from belt ' + TOWN.gc);
      pressed.add('up'); gearInput(); pressed.clear(); if (TOWN.gc !== 5) o.push('up to eq ' + TOWN.gc);
      TOWN.gc = 6; pressed.add('right'); gearInput(); pressed.clear(); if (TOWN.tab === GEAR_TAB) o.push('right edge stays'); TOWN.tab = GEAR_TAB;
      return o;
    });
    if (PARTS.includes('shots')) { await ev(() => { TOWN.gc = 5; }); await W(150); await pg.screenshot({ path: OUT + 'gear_tab_off.png' });
      await ev(() => { TOWN.gc = 7; }); await W(150); await pg.screenshot({ path: OUT + 'gear_tab_bag.png' });
      await ev(() => { TOWN.gc = 0; }); await W(150); await pg.screenshot({ path: OUT + 'gear_tab_on.png' }); }
  });

  await part('forge', async () => {
    await town('forge'); await W(150);
    await check('forge', () => {
      const o = [], L = townItems(), R = tpRow(L.length);
      if (L.length !== 10) o.push('rows ' + L.length);
      if (!L.some(it => it.forge === 'belt') || !L[5].empty) o.push('glove/belt rows');
      if (TP.itemY + L.length * (R.h + R.g) > 484) o.push('rows overflow ' + (TP.itemY + L.length * (R.h + R.g)));
      TOWN.idx = 6; const s = slot(); s.gold = 1e9; s.ess = 1e9; const n0 = s.eq.belt.en || 0; townBuy(); forgeStrike(true);
      for (let i = 0; i < 80 && TOWN.ham; i++) forgeInput(.05);
      if ((s.eq.belt.en || 0) === n0 && !s.eq.belt.ki) o.push('belt forge did nothing');
      TOWN.ham = null; return o;
    });
    if (PARTS.includes('shots')) { await ev(() => { TOWN.ham = null; TOWN.gres = null; TOWN.idx = 6; }); await W(200); await pg.screenshot({ path: OUT + 'forge.png' }); }
  });

  await part('shots', async () => {
    // 전투 화면: 보호막 · 화상 · 느림 · 떠도는 검
    await ev(() => { const L = (u) => { const g = makeGear(10, 3, 'aren', 'acc'); g.u = u; return g; };
      const p = T.go('aren', { acc: L('aegis'), wpn: T.mk('wpn', 'm_blades', 'aren') }); const e = T.foe(160), f = T.foe(260, 20); e.hp = 500; e.burnT = 2; e.burnTk = .5; f.slowT = 3;
      for (let i = 0; i < 3; i++) { p.bladeAt = -9; mythAfterHit(e, T.skill, 1, 1, false); } paused = false; });
    await W(400); await pg.screenshot({ path: OUT + 'battle.png' });
  });

  await b.close();
  try { fs.unlinkSync('/home/user/dungeon-breaker/_fuzz.html'); } catch (e) { }
  console.log('ERRORS', JSON.stringify(errs));
})();
