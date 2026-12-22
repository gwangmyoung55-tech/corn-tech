// 2장-2b 균열 1단계: 저장 · 잠금 · 난이도 · 드롭 · 균열 몬스터 · 두뇌 · 버릇 · 정예 · 보스 · 세트 · 조각 · 화면 · 캡처
// node tools/test/rift.js [save,lock,diff,drop,mon,brain,habit,elite,boss,set,shard,ui,shots] — 캡처 /tmp/db-test/rift/
const { chromium } = require('playwright'); const fs = require('fs');
fs.writeFileSync('/home/user/dungeon-breaker/_fuzz.html', fs.readFileSync('/home/user/dungeon-breaker/index.html', 'utf8'));
const OUT = '/tmp/db-test/rift/'; fs.mkdirSync(OUT, { recursive: true });
const ALL = 'save,lock,diff,drop,mon,brain,habit,elite,boss,set,shard,ui,shots';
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

  await part('save', async () => {
    await check('save', async () => {
      const o = [];
      const n = normSave({ slots: [{ cls: 'aren', name: 'A', rsh: -5, dg: { forest: { n: { c: 2, best: 'S' }, r: { c: 'x', best: 'Q' } } } }] }).slots[0];
      if (n.rsh !== 0) o.push('rsh clamp ' + n.rsh);
      if (n.dg.forest.n.c !== 2 || n.dg.forest.n.best !== 'S') o.push('old record lost');
      if (!n.dg.forest.r || n.dg.forest.r.c !== 0 || n.dg.forest.r.best !== '') o.push('bad rift record ' + JSON.stringify(n.dg.forest.r));
      if (!n.dg.mine.r || n.dg.mine.r.c !== 0) o.push('mine.r missing');
      const old = normSave({ slots: [{ cls: 'serin', name: 'B', dg: { forest: { n: { c: 1, best: 'A' } } } }] }).slots[0];
      if (old.rsh !== 0 || old.dg.lava.r.c !== 0) o.push('old save');
      const s = slot(); s.rsh = 77; s.dg.forest.r = { c: 3, best: 'SS' }; s.bag.push(makeGear(32, 4, s.cls, 'head'));
      s.bag[s.bag.length - 1].set = 'hunt';
      const back = normSave(await bkDecode(await bkEncode(SAVE))).slots[SAVE.cur];
      if (back.rsh !== 77 || back.dg.forest.r.c !== 3 || back.dg.forest.r.best !== 'SS') o.push('backup rift ' + back.rsh + ' ' + JSON.stringify(back.dg.forest.r));
      const g = back.bag[back.bag.length - 1]; if (!g || g.set !== 'hunt' || g.lv !== 32) o.push('backup rift gear ' + JSON.stringify(g));
      s.bag.pop(); s.rsh = 0; s.dg.forest.r = { c: 0, best: '' };
      return o;
    });
  });

  await part('lock', async () => {
    await check('lock', () => {
      const o = [], s = T.lv40('aren');
      s.lv = 39; const a = lockReason(s, DUNGEONS[0], 3); if (a !== 'Lv40 + 용암 심연 지옥을 깨야 해요') o.push('lv39 ' + a);
      s.lv = 40; s.dg.lava.x.c = 0; if (!lockReason(s, DUNGEONS[0], 3)) o.push('no lava hell but open');
      s.dg.lava.x.c = 1; if (lockReason(s, DUNGEONS[0], 3) !== '') o.push('lv40 closed ' + lockReason(s, DUNGEONS[0], 3));
      s.dg.forest.r.c = 1; const m = lockReason(s, DUNGEONS[1], 3); if (m !== '') o.push('mine ' + m); if (!lockReason(s, DUNGEONS[3], 3).includes('흑철 성채 균열')) o.push('ice open');   // 2단계: 광산 · 성채 열림
      s.dg.forest.r.c = 0;
      if (lockReason(s, DUNGEONS[0], 2) !== '' || lockReason(s, DUNGEONS[4], 1) !== '') o.push('old locks changed');
      // 마을에서 잠긴 균열로 들어가기
      s.lv = 39; goTown(); TOWN.tab = DG_TAB; TOWN.diff = 3; TOWN.idx = 0; townBuy(); if (scene !== 'town') o.push('entered locked rift');
      const d = townItems()[0].desc; if (!d.includes('Lv40')) o.push('town desc ' + d);
      s.lv = 40; TOWN.diff = 0; return o;
    });
  });

  await part('diff', async () => {
    await check('diff', () => {
      const o = [];
      if (DIFFS.length !== 4 || DIFFS[3].id !== 'r' || !DIFFS[3].rift || DIFFS[3].name !== '균열') o.push('DIFFS ' + JSON.stringify(DIFFS[3]));
      if (DIFFS.slice(0, 3).map(f => f.hp).join() !== '1,1.7,2.6' || DIFFS.slice(0, 3).map(f => f.dmg).join() !== '1,1.5,2.2') o.push('old diffs changed');
      if (!(GLV_MAX === LV_MAX && RIFT_LV === LV_MAX)) o.push('one place');
      if (RIFT_GLV.forest !== 32 || RIFT_GLV.lava !== 40 || RIFT_OPEN.join() !== 'forest,mine,fort,ice,lava') o.push('RIFT_GLV/OPEN');
      if (XP_DF.length !== 4 || XP_DF.slice(0, 3).join() !== '1,1.6,2.4') o.push('XP_DF ' + XP_DF);
      return o;
    });
  });

  await part('drop', async () => {
    await check('drop', () => {
      const o = [];
      if (JSON.stringify(DROP_W.mob.slice(0, 3)) !== '[[55,33,10.6,1,0.4],[45,37,15.2,1.8,1],[35,40,20.8,2.8,1.4]]') o.push('mob w changed');
      if (JSON.stringify(DROP_W.boss.slice(0, 3)) !== '[[0,0,73,9,18],[0,0,68,12,20],[0,0,62,15,23]]') o.push('boss w changed');
      if (DROP_W.mob.length !== 4 || DROP_W.elite.length !== 4 || DROP_W.boss.length !== 4 || GEAR_DROP_D.length !== 4) o.push('4th slot');
      T.go('aren', 3, 0); for (let i = 0; i < 30; i++) { const l = itemLv(); if (l < 31 || l > 33) { o.push('itemLv ' + l); break; } }
      const s = slot(); const b0 = boxLv(s); s.dg.forest.r.c = 1; if (boxLv(s) !== b0) o.push('boxLv counts rift'); s.dg.forest.r.c = 0;
      // 균열 숲 클리어: 다음 난이도 알림 없음
      G.room = G.rooms[G.rooms.length - 1]; finish(); if (G.result.unlockD) o.push('unlockD after rift ' + G.result.unlockD);
      if (s.dg.forest.r.c !== 1) o.push('rift record ' + JSON.stringify(s.dg.forest.r));
      s.dg.forest.r = { c: 0, best: '' };
      // Lv30 지옥 숲 첫 클리어: 균열이 잠겨 있으니 알림 없음
      useSlot(T.idx('mujin')); const m = slot(); m.lv = 30; m.dg.forest.n.c = 1; m.dg.forest.h.c = 1; TOWN.dg = 0; TOWN.diff = 2; newGame(); TALK = null; G.tut = null; G.enemies = [];
      finish(); if (G.result.unlockD) o.push('unlockD after hell ' + G.result.unlockD);
      m.dg.forest.x.c = 0; goTown(); return o;
    });
  });

  await part('mon', async () => {
    await check('mon', () => {
      const o = [], R = ETYPES;
      if (!(R.r_gob && R.r_gob.rift && R.r_gob.name === '균열 고블린' && R.r_sling.name === '균열 투석병' && R.r_boar.name === '균열 멧돼지' && R.r_shield.name === '균열 방패병')) o.push('names');
      if (!(R.r_boss && R.r_boss.boss && R.r_boss.name === '균열 고블린 대장')) o.push('boss');
      if (Math.abs(R.r_gob.r - R.gob.r * 1.12) > .001 || R.r_gob.base !== 'gob') o.push('r/base');
      if (!(ESHEETS.r_gob && SHEETS.e_r_gob === ESHEETS.r_gob && ESHEETS.r_boar.attack && ESHEETS.r_boss.slam)) o.push('own sheet');   // 숲 균열은 새 그림
      if (!(ESHEETS.r_miner && SHEETS.e_r_miner === ESHEETS.r_miner && ESHEETS.r_miner.burrow && ESHEETS.r_golem.charge && ESHEETS.r_mage.heal && ESHEETS.r_rockking.pound && ESHEETS.r_darkknight.parry)) o.push('mine/fort sheet');   // 광산 · 성채 균열도 새 그림
      for (const k in R) if (R[k].rift && !ESHEETS[k] && SHEETS['e_' + k] !== ESHEETS[R[k].base]) o.push('borrow sheet ' + k);   // 그림이 아직 없는 균열 몬스터는 원래 그림을 빌려요
      T.go('aren', 3, 0); const ids = G.rooms.flatMap(r => r.foes.map(f => f[0]));
      if (!ids.every(t => t.startsWith('r_'))) o.push('rift rooms ' + ids.filter(t => !t.startsWith('r_')));
      const bossR = G.rooms.find(r => r.boss); if (bossR.foes[0][0] !== 'r_boss') o.push('boss room ' + bossR.foes[0][0]);
      T.go('aren', 2, 0); if (G.rooms.some(r => r.foes.some(f => f[0].startsWith('r_')))) o.push('hell has rift');
      const row = BOOK.find(r => r.rift); if (!row || row.d !== 'forest' || row.t.join() !== 'r_gob,r_sling,r_boar,r_shield,r_boss') o.push('book row');
      if ((BOOKL.cell + BOOKL.gap) * BOOK_PGN > 334) o.push('book overflow ' + BOOKL.cell);
      for (const t of row.t) if (!BOOK_TXT[t]) o.push('book txt ' + t);
      goTown(); return o;
    });
  });

  await part('brain', async () => {
    await check('brain', () => {
      const o = [];
      if ((tgtOf.toString().match(/G\.p/g) || []).length !== 1) o.push('tgtOf');
      // 차례: r_gob 5마리
      let p = T.go('aren', 3, 0); for (let i = 0; i < 5; i++) T.foe('r_gob', 120 + i * 40 * (i % 2 ? -1 : 1), (i - 2) * 20);
      let over = 0; T.run(6, () => { T.god(); if (tokUsed() > tokCap()) over++; });
      if (tokCap() !== 2) o.push('tokCap ' + tokCap());
      if (over) o.push('token over ' + over);
      // 역할
      T.go('aren', 3, 0); for (let i = 0; i < 4; i++) T.foe('r_gob', 150 + i * 30); const sl = T.foe('r_sling', 400), bo = T.foe('r_boar', -300);
      brainRoles(); const gs = G.enemies.filter(e => e.t === 'r_gob');
      if (gs.filter(e => e.role === 'front').length > 2 || gs.filter(e => e.role === 'flank').length < 1) o.push('roles ' + gs.map(e => e.role));
      if (sl.role !== 'ranged' || bo.role !== 'lurk') o.push('roles2 ' + sl.role + ' ' + bo.role);
      // 기술 고르기
      T.go('aren', 3, 0); const g = T.foe('r_gob', 300);
      const c = e => brainCtx(e);
      let k = brainPick(g, c(g)); if (k !== 'lunge') o.push('far pick ' + k);
      g.x = G.p.x + 40; g.y = G.p.y; k = brainPick(g, c(g)); if (k !== 'jab') o.push('near pick ' + k);
      g.cdK = { jab: G.playT + 5 }; k = brainPick(g, c(g)); if (k === 'jab') o.push('cd ignored');
      // 지형: 용암을 밟지 않아요
      p = T.go('aren', 3, 0); p.x = 900; G.lava = [{ x0: 500, x1: 700, y0: 300, y1: 470, life: Infinity }]; const w = T.foe('r_gob', -500);
      let onl = 0; T.run(4, () => { T.god(); if (onLava(w.x, w.y)) onl++; }); if (onl) o.push('walked lava ' + onl);
      // 말풍선
      T.go('aren', 3, 0); const a = T.foe('r_gob', 100), b2 = T.foe('r_gob', 150), c2 = T.foe('r_gob', 200);
      say(a, '하나'); say(a, '하나'); if (G.sigs.filter(q => q.txt === '하나').length !== 1) o.push('same say');
      say(b2, '둘'); say(c2, '셋'); if (G.sigs.length > 2) o.push('say cap ' + G.sigs.length);
      // 지옥 숲 고블린은 두뇌를 안 써요
      T.go('aren', 2, 0); const h = T.foe('gob', 200); T.run(1); if (h.role !== undefined) o.push('hell gob used brain');
      // 새 행동 — 협공
      p = T.go('aren', 3, 0); const f1 = T.foe('r_gob', 60), f2 = T.foe('r_gob', 220, 10); brainRoles();
      brainDo(f1, 'pincer', c(f1)); if (!(f2.flankT > 0)) o.push('pincer partner');
      if (!G.sigs.length) o.push('pincer say');
      // 예측 투석
      p = T.go('aren', 3, 0); const s1 = T.foe('r_sling', 300); G.habit.dodges = [G.playT]; G.habit.lastDodgeDir = 1;
      brainDo(s1, 'predict', c(s1)); const z = G.zones.find(q => q.kind === 'rock');
      if (!z || Math.abs(z.x - (p.x + 110)) > 20) o.push('predict zone ' + JSON.stringify(z && z.x));
      if (!(s1.mk && s1.mk.icon === '◎')) o.push('predict mark');
      // 꺾어 돌진
      p = T.go('aren', 3, 0); const bb = T.foe('r_boar', 300); bb.state = 'charge'; bb.st = ETYPES.r_boar.charge.dur + .01; bb.face = -1;
      updateEnemy(bb, 1 / 60); if (bb.state !== 'prep' || !bb.turned || !(bb.mk && bb.mk.icon === '↗')) o.push('turn ' + bb.state + ' ' + bb.turned);
      bb.state = 'charge'; bb.st = ETYPES.r_boar.charge.dur + .01; updateEnemy(bb, 1 / 60); if (bb.state !== 'rec') o.push('turn twice ' + bb.state);
      // 엄호
      p = T.go('aren', 3, 0); const ss = T.foe('r_sling', -400), sh = T.foe('r_shield', -150, 30); brainRoles();
      brainDo(sh, 'cover', c(sh)); T.run(2.5, () => { T.god(); if (sh.state === 'idle') brainDo(sh, 'cover', c(sh)); });
      if (!(sh.x > ss.x && sh.x < p.x)) o.push('cover pos ' + Math.round(ss.x) + ' ' + Math.round(sh.x) + ' ' + Math.round(p.x));
      if (!(sh.mk && sh.mk.icon === '◆')) o.push('cover mark');
      goTown(); return o;
    });
  });

  await part('habit', async () => {
    await check('habit', () => {
      const o = [];
      let p = T.go('aren', 3, 0); slot().pot.hp = 3; p.hp = 50; const a = T.foe('r_gob', 150), bf = T.foe('r_gob', 700); a.atkCd = 9; bf.atkCd = 9;
      usePotion('hp'); T.run(1 / 60 * 2); if (!G.sigs.some(q => q.e === a && q.txt === '지금이다!')) o.push('pot say');
      if (a.state === 'rrush') o.push('rush too early');
      T.run(.45); if (!a.rushed) o.push('no rush ' + a.state);
      if (bf.rushed) o.push('far rushed');
      p = T.go('aren', 3, 0); const g = T.foe('r_gob', 60); g.atkCd = 9;
      for (let i = 0; i < 3; i++) { p.state = 'idle'; p.dodgeCd = 0; startDodge(); T.run(.3); p.state = 'idle'; }
      if (!(G.habit.bait > G.playT)) o.push('bait ' + G.habit.bait);
      g.state = 'idle'; g.atkCd = 0; g.cdK = {}; brainDo(g, 'jab', brainCtx(g)); if (g.windMul !== HABIT.baitWind) o.push('windMul ' + g.windMul);
      p = T.go('aren', 3, 0); const j = T.foe('r_gob', 80), k = T.foe('r_gob', 300); k.atkCd = 9;
      T.run(2.7, () => { T.god(); j.state = 'air'; j.z = 60; j.vz = 0; j.st = 0; });
      if (!G.sigs.some(q => q.e === k && q.txt === '놔줘!') && !k.rushed) o.push('juggle save');
      if (!k.rushed) o.push('juggle rush ' + k.state);
      p = T.go('aren', 2, 0); slot().pot.hp = 3; p.hp = 50; T.foe('gob', 150); usePotion('hp'); T.run(.6); if (G.sigs && G.sigs.length) o.push('hell reacted');
      goTown(); return o;
    });
  });

  await part('elite', async () => {
    await check('elite', () => {
      const o = [];
      T.go('aren', 3, 0); let bad = 0, cnt = 0;
      for (let i = 0; i < 60; i++) for (const r of genRooms(DUNGEON)) for (const f of r.foes) if (f[2]) { cnt++; if (!RAFFIX[f[2][0]] || f[2].slice(1).some(k => !AFFIX[k]) || f[2].length < 2 || f[2].length > 3) bad++; }
      if (!cnt || bad) o.push('rift affixes ' + bad + '/' + cnt);
      T.go('aren', 2, 0); for (let i = 0; i < 30; i++) for (const r of genRooms(DUNGEON)) for (const f of r.foes) if (f[2] && f[2].some(k => RAFFIX[k])) { o.push('hell has rift affix'); i = 99; break; }
      // 차원 도약
      let p = T.go('aren', 3, 0); let e = makeElite(T.foe('r_gob', 300), ['blink', 'iron']); e.blinkT = .1; let saw = false;
      T.run(1.5, () => { T.god(); if (G.rifts && G.rifts.length) saw = true; });
      if (!saw) o.push('blink sign'); if (!(Math.abs(e.x - (p.x - p.face * 90)) < 130)) o.push('blink pos ' + Math.round(e.x - p.x));
      // 균열 방패
      p = T.go('aren', 3, 0); const w = makeElite(T.foe('r_gob', 300), ['ward', 'iron']), a = T.foe('r_gob', 150); a.hp = a.maxHp = 1e6; riftRoom();
      if (a.wardBy !== w) o.push('ward link'); T.noCrit(); let h0 = a.hp; hitEnemy(a, T.hit, 1); if (h0 - a.hp > 400) o.push('ward dmg ' + (h0 - a.hp));
      w.hp = 1; hitEnemy(w, T.hit, 1); h0 = a.hp; a.state = 'idle'; hitEnemy(a, T.hit, 1); if (h0 - a.hp < 700) o.push('ward after death ' + (h0 - a.hp));
      // 지휘관
      T.go('aren', 3, 0); e = makeElite(T.foe('r_gob', 300), ['cmd', 'iron']); T.run(.1); if (tokCap() !== 3) o.push('cmd tok ' + tokCap()); if (!(e.mk && e.mk.icon === '⚑')) o.push('cmd mark');
      // 반사
      p = T.go('aren', 3, 0); e = makeElite(T.foe('r_gob', 300), ['mirror', 'iron']); e.hp = e.maxHp = 1e6; e.mirrorT = 1; T.noCrit(); h0 = e.hp; const ph = p.hp; hitEnemy(e, T.hit, 1);
      const dd = h0 - e.hp; if (!(dd > 200 && dd < 420)) o.push('mirror enemy dmg ' + dd); if (!(p.hp < ph && ph - p.hp <= Math.ceil(CFG.player.hp * .06))) o.push('mirror back ' + (ph - p.hp));
      // 씨앗
      T.go('aren', 3, 0); e = makeElite(T.foe('r_gob', 300), ['seed', 'iron']); e.hp = 1; hitEnemy(e, T.hit, 1); const z = G.zones.find(q => q.kind === 'rift'); if (!z || z.delay !== 2 || z.r !== 90) o.push('seed ' + JSON.stringify(z));
      // 사냥꾼
      p = T.go('aren', 3, 0); makeElite(T.foe('r_gob', 600), ['hunter', 'iron']); if (habitK().potDelay !== .25 || habitK().dodgeN !== 2) o.push('hunter');
      T.run(.3); goTown(); return o;
    });
  });

  await part('boss', async () => {
    await check('boss', () => {
      const o = [];
      let p = T.go('aren', 3, 0); G.room = G.rooms.find(r => r.boss); const e = T.foe('r_boss', 300); T.noCrit();
      if (!e.summoned) o.push('old summon on');
      e.hp = e.maxHp * .69; T.run(.3, T.god); if (e.phase !== 1) o.push('phase1 ' + e.phase);
      if (!(e.minions && e.minions.length >= 1 && e.minions.every(m => m.t.startsWith('r_')))) o.push('minions ' + (e.minions && e.minions.length));
      if (!G.msg.includes('2단계')) o.push('msg ' + G.msg);
      e.brk = 1e9; e.state = 'idle'; e.inv = 0; let h0 = e.hp; hitEnemy(e, T.hit, 1); const d1 = h0 - e.hp; if (!T.near(d1, 700, .15)) o.push('minion guard ' + d1);
      for (const m of e.minions) { m.hp = 0; kill(m); }   // 방패병 부하는 앞에서 때리면 막아요
      e.brk = 1e9; e.brokenT = 0; e.state = 'idle'; e.inv = 0; h0 = e.hp; hitEnemy(e, T.hit, 1); if (!T.near(h0 - e.hp, 1000, .15)) o.push('no guard ' + (h0 - e.hp));
      // 분신 돌진
      G.enemies = G.enemies.filter(q => q === e); e.forceP = null; e.state = 'idle'; e.st = 0; e.x = p.x + 400; e.y = DOOR_Y;
      const it0 = G.items.length, bk0 = SAVE.book.r_boss || 0;
      if (!cloneCharge(e, ETYPES.r_boss)) o.push('cloneCharge false');
      const fakes = G.enemies.filter(q => q.fake); if (fakes.length !== 2 || new Set([e.y, ...fakes.map(q => Math.round(q.y))]).size !== 3) o.push('fakes ' + fakes.length);
      hitEnemy(fakes[0], T.hit, 1); if (!fakes[0].dead) o.push('fake not popped');
      T.run(3, T.god); if (G.enemies.some(q => q.fake && !q.dead)) o.push('fakes left' + JSON.stringify(G.enemies.filter(q=>q.fake&&!q.dead).map(q=>[q.state,q.st,q.x|0,q.y|0,q.z])) + JSON.stringify([e.state,e.x|0]));
      if (G.items.length !== it0 || (SAVE.book.r_boss || 0) !== bk0) o.push('fake reward');
      e.hp = e.maxHp * .39; e.z = 0; e.vz = 0; e.brokenT = 0; e.state = 'idle'; T.run(.3, T.god); if (e.phase !== 2) o.push('phase2 ' + e.phase);
      for (const m of G.enemies) if (m !== e) { m.hp = 1; m.inv = 0; hitEnemy(m, T.hit, 1); }
      e.hp = e.maxHp * .14; e.z = 0; e.vz = 0; e.brokenT = 0; e.state = 'idle'; T.run(.3, T.god); if (e.phase !== 3 || !G.riftFrenzy) o.push('phase3 ' + e.phase + ' ' + G.riftFrenzy);
      // 기술 고르기
      G.enemies = G.enemies.filter(q => q === e); e.phase = 3; e.forceP = null; e.state = 'idle'; e.cdK = {}; e.x = p.x + 400; e.y = p.y;
      let k = brainPick(e, brainCtx(e)); if (!['charge', 'leap'].includes(k)) o.push('far boss pick ' + k);
      e.x = p.x + 60; e.cdK = {}; k = brainPick(e, brainCtx(e)); if (k !== 'slam') o.push('near boss pick ' + k);
      // 깨기
      e.hp = 1; e.state = 'idle'; e.inv = 0; e.brokenT = 0; hitEnemy(e, T.hit, 1); G.enemies.forEach(q => { q.dead = true; q.deadT = 2; }); T.run(2.5, T.god);
      if (slot().dg.forest.r.c !== 1) o.push('clear record ' + JSON.stringify(slot().dg.forest.r));
      slot().dg.forest.r = { c: 0, best: '' }; goTown(); return o;
    });
  });

  await part('set', async () => {
    await check('set', () => {
      const o = [];
      if (SET_KEYS.length !== 7 || SET_KEYS.includes('hunt') || RSET_KEYS.join() !== 'hunt,rrock,rexec,rfrost,rinf') o.push('keys');
      if (!SETS.hunt || !SETS.hunt.b6) o.push('def');
      T.go('aren', 3, 0); for (let i = 0; i < 20; i++) if (makeGear(32, 4, 'aren').set !== 'hunt') { o.push('rift set drop'); break; }
      T.go('aren', 2, 0); for (let i = 0; i < 20; i++) if (makeGear(9, 4, 'aren').set !== 'gale') { o.push('hell set drop'); break; }
      const H = s => { const g = makeGear(32, 4, 'aren', s); g.set = 'hunt'; return g; };
      const two = { wpn: H('wpn'), head: H('head') };
      T.go('aren', 3, 0, two); if (!T.near(CFG.player.dodgeCd, BASE_P.dodgeCd * .85, .01)) o.push('dodgeCd ' + CFG.player.dodgeCd);
      if (gearStats(slot()).spd < 8) o.push('spd');
      const four = { wpn: H('wpn'), head: H('head'), body: H('body'), feet: H('feet') };
      let p = T.go('aren', 3, 0, four); T.noCrit(); let e = T.foe('r_gob', 60); e.hp = e.maxHp = 1e7; e.face = -1;
      const dmgOf = (dir) => { const out = []; for (let i = 0; i < 40; i++) { e.state = 'idle'; e.inv = 0; const h = e.hp; hitEnemy(e, { ...T.hit, dmg: 100 }, dir); out.push(h - e.hp); } return out.reduce((a, b) => a + b) / out.length; };
      const front = dmgOf(1), back = dmgOf(-1);   // dir === e.face 가 등 뒤 if (!T.near(back / front, 1.3, .06)) o.push('4set back ' + (back / front).toFixed(2));
      const six = { ...four, acc: H('acc'), glove: H('glove'), belt: makeGear(32, 5, 'aren', 'belt') };
      p = T.go('aren', 3, 0, six); T.noCrit(); if (setN('hunt') !== 6 || !hasM(six.belt.m)) o.push('6set+myth ' + setN('hunt'));
      e = T.foe('r_gob', 120); e.hp = e.maxHp = 1e7; e.face = -1; p.dodgeCd = 0; startDodge(); if (p.huntT !== 2) o.push('huntT ' + p.huntT);
      p.state = 'idle'; let h = e.hp; e.state = 'idle'; hitEnemy(e, { ...T.hit, dmg: 100 }, 1);
      if (!(Math.sign(p.x - e.x) === -e.face)) o.push('teleport behind ' + Math.round(p.x - e.x) + ' face ' + e.face);
      const d6 = h - e.hp; if (!T.near(d6, front * 1.3 * 1.8, .15)) o.push('6set dmg ' + d6 + ' vs ' + front);
      const px = p.x; e.state = 'idle'; hitEnemy(e, { ...T.hit, dmg: 100 }, 1); if (p.x !== px) o.push('teleport twice');
      goTown(); return o;
    });
  });

  await part('shard', async () => {
    await check('shard', async () => {
      const o = [];
      T.go('aren', 3, 0); const s = slot(); s.rsh = 0;
      for (let i = 0; i < 2; i++) { const e = makeElite(T.foe('r_gob', 100), ['iron', 'swift']); e.hp = 1; hitEnemy(e, T.hit, 1); }
      G.playT = 200; G.maxCombo = 30; G.hitsTaken = 3; finish(); const want = 2 + RSH.rank[G.result.rank];
      if (s.rsh !== want || G.result.rsh !== want) o.push('rsh ' + s.rsh + ' want ' + want + ' rank ' + G.result.rank);
      s.rsh = 0; T.go('aren', 3, 0); { const e = makeElite(T.foe('r_gob', 100), ['iron', 'swift']); e.hp = 1; hitEnemy(e, T.hit, 1); } gameOver(); bank(); if (s.rsh !== 1) o.push('rsh on death ' + s.rsh);
      s.rsh = 0; T.go('aren', 2, 0); { const e = makeElite(T.foe('gob', 100), ['iron']); e.hp = 1; hitEnemy(e, T.hit, 1); } finish(); if (s.rsh) o.push('hell rsh ' + s.rsh);
      T.go('aren', 3, 0); const bo = T.foe('r_boss', 300), el = makeElite(T.foe('r_gob', 300), ['iron']), mob = T.foe('r_gob', 200);
      if (mythRoll(bo) !== .06 || mythRoll(el) !== .008 || mythRoll(mob) !== 0) o.push('myth rift ' + [mythRoll(bo), mythRoll(el), mythRoll(mob)]);
      T.go('aren', 2, 0); if (mythRoll(T.foe('boss', 300)) !== .015) o.push('myth hell');
      goTown(); s.rsh = 59; s.bag = []; if (rshBuy(s, 'forest', 'head')) o.push('buy too cheap');
      s.rsh = 60; const g = rshBuy(s, 'forest', 'head'); if (!g || s.rsh !== 0 || g.set !== 'hunt' || g.s !== 'head' || g.lv !== 32 || g.r !== 4 || !s.bag.includes(g)) o.push('rshBuy ' + JSON.stringify(g));
      // 잡화점 줄
      useSlot(T.idx('mujin')); goTown(); TOWN.tab = 2; const n0 = townItems().length;
      T.lv40('serin'); goTown(); TOWN.tab = 2; const L = townItems(); if (L.length !== n0 + 2) o.push('shop rows ' + n0 + ' → ' + L.length);
      const ri = L.findIndex(q => q.rsRow); TOWN.idx = ri; const s0 = TOWN.rsSlot || 0; townBuy(); if ((TOWN.rsSlot || 0) !== (s0 + 1) % 7) o.push('rsRow cycle');
      // 업적
      SAVE.slots.forEach(q => DUNGEONS.forEach(D => { q.dg[D.id].r = { c: 0, best: '' }; }));   // 위에서 깬 균열 기록 지우기
      const A = id => ACH.find(a => a.id === id); if (!A('rift1') || !A('rset6')) o.push('ach'); else { if (A('rift1').ok()) o.push('rift1 early'); slot().dg.forest.r.c = 1; if (!A('rift1').ok()) o.push('rift1'); slot().dg.forest.r.c = 0; }
      // 의뢰
      if (!QK.clear_rift) o.push('QK'); else {
        useSlot(T.idx('mujin')); const a = JSON.stringify(qRoll('2026-12-21')); if (a.includes('clear_rift')) o.push('closed slot got rift quest');
        T.lv40('serin'); let k = 0; for (let d = 1; d <= 30; d++) if (JSON.stringify(qRoll('2027-01-' + String(d).padStart(2, '0'))).includes('clear_rift')) k++;
        if (k < 1 || k > 20) o.push('rift quest weight ' + k);
      }
      return o;
    });
  });

  await part('ui', async () => {
    await check('ui', () => {
      const o = [];
      T.lv40('aren'); goTown(); TOWN.tab = DG_TAB;
      for (let d = 0; d < 4; d++) { TOWN.diff = d; const L = townItems(); for (const it of L) if (!it.desc) o.push('no desc ' + it.name); }
      TOWN.diff = 3; const L = townItems(); if (L[1].desc.indexOf('고블린 숲 균열') < 0) o.push('mine rift desc ' + L[1].desc); if (L[3].desc.indexOf('흑철 성채 균열') < 0) o.push('ice rift desc ' + L[3].desc);
      const dr = L.find(q => q.diffRow); if (dr.lv !== '균열') o.push('diff row ' + dr.lv);
      TOWN.diff = 0; return o;
    });
  });

  await part('shots', async () => {
    await ev(() => { T.go('aren', 3, 0); G.room = G.rooms[1]; for (let i = 0; i < 3; i++) T.foe('r_gob', 150 + i * 70, (i - 1) * 25); T.foe('r_sling', 420); T.foe('r_shield', -180); makeElite(T.foe('r_boar', 330, 30), ['cmd', 'swift']);
      say(G.enemies[0], '협공!'); mark(G.enemies[3], '◎', 9); G.enemies.forEach(e => { e.atkCd = 99; }); paused = false; });
    await W(600); await pg.screenshot({ path: OUT + 'battle.png' });
    await ev(() => { const p = G.p; castZone(p.x + 120, p.y, 90, .9, 1, 'rift'); castZone(p.x - 160, p.y + 20, 90, .2, 1, 'rift');   // 씨앗 · 틈 그림
      G.rifts.push({ x: p.x + 300, y: p.y, t: 0, dur: .6, gate: true }, { x: p.x - 300, y: p.y - 20, t: 0, dur: .9 }); p.inv = 9; });
    await W(350); await pg.screenshot({ path: OUT + 'riftfx.png' });
    await ev(() => { T.go('aren', 3, 0); G.room = G.rooms.find(r => r.boss); const e = T.foe('r_boss', 250); e.hp = e.maxHp * .1; G.riftFrenzy = true; e.atkCd = 99; });
    await W(500); await pg.screenshot({ path: OUT + 'frenzy.png' });
    await ev(() => { T.lv40('aren'); goTown(); TOWN.tab = DG_TAB; TOWN.diff = 3; TOWN.idx = 0; });
    await W(300); await pg.screenshot({ path: OUT + 'town_rift.png' });
    await ev(() => { slot().rsh = 75; TOWN.tab = 2; TOWN.idx = townItems().findIndex(q => q.rsBuy); });
    await W(300); await pg.screenshot({ path: OUT + 'shop_rift.png' });
  });

  await b.close();
  try { fs.unlinkSync('/home/user/dungeon-breaker/_fuzz.html'); } catch (e) { }
  console.log('ERRORS', JSON.stringify(errs));
})();
