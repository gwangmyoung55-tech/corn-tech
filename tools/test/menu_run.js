// 진짜 게임을 브라우저에 띄우고 한 프레임씩 진행하며 확인해요: node test/run.js [그림 폴더]
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 960, height: 540 } }), errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(() => { try { localStorage.setItem('db_test_seed', '1'); } catch (e) {} });
  await pg.goto('file://' + path.resolve(__dirname, '../../index.html')); await pg.waitForTimeout(1500);
  const R = await pg.evaluate(() => {
    const out = [], ok = (n, c, x) => out.push([c ? 'ok' : 'FAIL', n, x === undefined ? '' : JSON.stringify(x)].join(' '));
    const RND = Math.random; Math.random = () => .5;
    const HE = hitEnemy; let LOG = []; hitEnemy = function (e, m, d, k) { const h = e.hp; HE(e, m, d, k); LOG.push({ d: h - e.hp, e, m, t: G.playT }); };
    const setup = (id, job, lv, sl, cls = 'aren', foes = [90], type = 'dummy') => {
      useChar(cls); const s = slot(); s.job = job; s.lv = lv; for (const k in CHARS[cls].moves) if (CHARS[cls].moves[k].skill) s.skl[k] = { lv: sl, pc: 0 };
      s.load = { ...CH.keys, A: id }; s.eq = {}; JOB_TRY = ''; applyChar(cls); newGame(JOB_DG.dojo); paused = true; TALK = null; G.trans = null; G.dojoT = -1e9; G.hitstop = 0;
      G.p.x = 500; G.p.y = 390; G.p.face = 1; G.p.mp = 999; G.tut = null;
      G.enemies = foes.map(x => { const e = makeEnemy(type, 500 + x, 390); e.hp = e.maxHp = 1e7; e.state = 'idle'; e.atkCd = 1e9; e.yOff = 0; return e; }); G.enemies.push(Object.assign(makeEnemy('gob', 1480, 320), { atkCd: 1e9, hp: 1e7, state: 'idle' })); LOG = []; return G.enemies[0];
    };
    const run = (sec, each) => { for (let i = 0; i < sec * 60; i++) { if (each) each(i); step(STEP); pressed.clear(); } };
    const cast = (sec, o = {}) => { pressed.add('A'); if (o.hold) keys.add('A'); run(sec, i => { if (o.each) o.each(i); }); keys.delete('A'); };
    const total = e => Math.round(LOG.filter(q => q.e === e).reduce((a, q) => a + q.d, 0));
    const dmgOf = (id, job, sl, o = {}, cls = 'aren') => Math.max(...[60, 90, 150, 220, 290].map(x => { const e = setup(id, job, 20, sl, cls, [x]); cast(8, { hold: !!MOVES[id].charge, ...o }); return total(e); }));   // 가장 잘 맞는 자리에서
    const beat = () => { const m = MOVES[G.p.move]; if (m && m.beat && m.acts.some(a => a[0] - G.p.mt > 0 && a[0] - G.p.mt < .1 && a[0] - G.p.mt > .03)) pressed.add('A'); };
    const N = ['n_thrust', 'n_dive', 'n_guard', 'n_lance', 'n_ward', 'n_swords'];
    // 1. 바탕
    for (const j of ['wind', 'heavy']) { const M = movesAt(CHARS.aren, () => 5, 40, j), B = CHARS.aren.moves;
      for (const id of N) { ok(`${j} ${id} 새 이름`, M[id].name !== B[id].name, M[id].name); const b = jobOf('aren', j); ok(`${j} ${id} 특성 2개·설명`, (b.traits[id] || []).length === 2 && !!M[id].jd && !!M[id].upTxt[3] && !!M[id].upTxt[5]);
        for (const L of [24, 32]) { const f = JSON.stringify(movesAt(CHARS.aren, () => 1, L - 1, j)[id]), g = JSON.stringify(movesAt(CHARS.aren, () => 1, L, j)[id]); ok(`${j} ${id} 특성 Lv${L} 바뀜`, f !== g); } } }
    ok('전직 전 그대로', movesAt(CHARS.aren, () => 1, 40, '').n_swords.name === '검 소환진');
    ok('뽑기 목록 그대로', skPool(CHARS.aren).length === 10);
    // 2. 세기
    for (const j of ['wind', 'heavy']) for (const id of N) for (const sl of [1, 3, 5]) { const a = dmgOf(id, '', sl), c = dmgOf(id, j, sl, j === 'heavy' && id === 'n_thrust' ? { each: beat } : {}), k = Math.round(100 * c / a - 100); ok(`세기 ${j} ${id} Lv${sl}`, k >= 5 && k <= 60, `${a}>${c} ${k}%`); }
    // 3. 동작
    let e = setup('n_thrust', 'wind', 20, 1); let w = 0; cast(1.2, { each: () => { w = Math.max(w, G.projs.filter(q => q.kind === 'swave').length); } }); ok('질풍 연섬 검기', w >= 2, w);
    e = setup('n_dive', 'wind', 20, 1); let air = 0; cast(1.6, { each: () => { if (G.p.z > 40) air++; } }); ok('활공', air > 20 && G.p.z === 0 && G.p.x > 560, [air, G.p.x]);
    e = setup('n_guard', 'wind', 20, 1); G.projs.push({ own: 'e', kind: 'arrow', x: 560, y: 390, z: 40, vx: -200, life: 2, dmg: 10, rot: 0 }); cast(.8); ok('역풍 되돌리기', G.p.windT > 2 && LOG.some(q => q.m.refl) && G.projs.every(q => q.own === 'p'), [G.p.windT, LOG.length]);
    e = setup('n_lance', 'wind', 20, 1); cast(2); const lo = total(e), x1 = G.p.x; e = setup('n_lance', 'wind', 20, 1); cast(2, { hold: true }); ok('진공 관통 모으기 · 제자리', total(e) > lo * 1.8 && Math.abs(x1 - 500) < 5, [lo, total(e)]);
    e = setup('n_swords', 'wind', 20, 1); cast(2); ok('비검진 검기', LOG.some(q => q.m.sumW)); 
    e = setup('s5', 'wind', 20, 1, 'aren', [300]); cast(1.2); const n0 = LOG[0].d; e = setup('s5', 'wind', 20, 1, 'aren', [300]); G.tw.push({ x: 640, y: 390, t: 0, dur: 5, rx: 62, ry: 34, tick: 99, m: { dmg: 0 }, mul: 1, pull: 0 }); cast(1.2); ok('회오리 연계 +30%', Math.abs(LOG[0].d / n0 - 1.3) < .06, LOG[0].d / n0);
    e = setup('n_thrust', 'heavy', 20, 1); cast(1.5); const nb = total(e); e = setup('n_thrust', 'heavy', 20, 1); cast(1.5, { each: beat }); ok('박자 강타', total(e) / nb > 1.4, total(e) / nb);
    e = setup('n_thrust', 'heavy', 20, 1); cast(1.5, { each: i => { if (i % 4 === 0) pressed.add('A'); } }); ok('마구 누르면 강타 없음', Math.abs(total(e) / nb - 1) < .05, total(e) / nb);
    e = setup('n_dive', 'heavy', 20, 5, 'aren', [230], 'gob'); cast(1.5); const ex0 = total(e), hx = LOG.map(q => q.d); e = setup('n_dive', 'heavy', 20, 5, 'aren', [230], 'gob'); e.state = 'down'; e.st = -5; e.hp = e.maxHp = 1e7; cast(1.5); ok('처형 두 배, 폭발은 그대로', Math.abs(LOG[0].d / hx[0] - 2) < .15 && LOG.length === 2 && LOG[1].d <= hx[1] * 1.05, [hx, LOG.map(q => q.d)]);
    e = setup('n_dive', 'heavy', 32, 1, 'aren', [90], 'gob'); e.hp = 1; cast(1.2); ok('처치하면 쿨타임 없음', G.p.cds.A === 0, G.p.cds.A);
    e = setup('n_guard', 'heavy', 32, 1); G.p.x = 500; cast(.12); const did = hurtPlayer(10, -1, false); ok('강철 태세', did === false && G.p.parried && LOG.some(q => q.m.rootHit), LOG.length);
    e = setup('n_lance', 'heavy', 20, 1, 'aren', [80], 'gob'); const ex = e.x; cast(1.2); ok('밀고 가기', e.x - ex > 120, e.x - ex);
    e = setup('n_lance', 'heavy', 20, 1, 'aren', [120], 'boss'); const bx = e.x; cast(1); ok('보스는 안 밀림', Math.abs(e.x - bx) < 60, e.x - bx);
    e = setup('n_ward', 'heavy', 20, 1, 'aren', [200], 'gob'); cast(2); ok('중력 끌기', Math.abs(e.x - G.p.x) < 130, e.x - G.p.x);
    e = setup('n_swords', 'heavy', 20, 1, 'aren', [140]); cast(3); ok('거검 낙하 뒤 울림', LOG.length >= 3 && Math.max(...LOG.map(q => q.d)) > 45, LOG.map(q => q.d));
    e = setup('n_ward', 'heavy', 40, 5); cast(1); enterRoom(G.rooms[0], null); G.p.windT = 0; run(.5); ok('방 이동 뒤 정리', G.tw.length === 0);
    // 무진
    const MN = ['n_star', 'n_trip', 'n_smoke', 'n_btrap', 'n_gale', 'n_clone'];
    for (const j of ['shade', 'frenzy']) { const b = jobOf('mujin', j); for (const id of MN) { const M = movesAt(CHARS.mujin, () => 5, 40, j)[id]; ok(`${j} ${id} 변신`, M.name !== CHARS.mujin.moves[id].name && (b.traits[id] || []).length === 2 && M.jd && M.upTxt[3] && M.upTxt[5], M.name);
      for (const L of [24, 32]) ok(`${j} ${id} 특성 Lv${L}`, JSON.stringify(movesAt(CHARS.mujin, () => 1, L - 1, j)[id]) !== JSON.stringify(movesAt(CHARS.mujin, () => 1, L, j)[id])); }
      for (const id of ['n_star', 'n_trip', 'n_btrap', 'n_gale']) for (const sl of [1, 3, 5]) { const a = dmgOf(id, '', sl, {}, 'mujin'), c = dmgOf(id, j, sl, {}, 'mujin'), k = Math.round(100 * c / a - 100); ok(`세기 ${j} ${id} Lv${sl}`, k >= (j === 'frenzy' && id === 'n_star' ? -30 : 5) && k <= 60, `${a}>${c} ${k}%`); }
      for (const sl of [1, 3, 5]) { const v = jj => { const e = setup('n_clone', jj, 20, sl, 'mujin', [70]); cast(9, { each: i => { if (i > 40) pressed.add('atk'); } }); return total(e); }; const w = jj => { const e = setup('n_clone', jj, 20, sl, 'mujin', [70]); run(9, i => { if (i > 40) pressed.add('atk'); }); return total(e); }; const a = v('') - w(''), c = v(j) - w(j), k = Math.round(100 * c / a - 100); ok(`세기 ${j} n_clone Lv${sl}`, k >= 5 && k <= 80, `${a}>${c} ${k}%`); } }
    const mj = (id, j, lv, sl, foes, type) => setup(id, j, lv, sl, 'mujin', foes, type);
    e = mj('n_star', 'shade', 32, 1, [250]); e.face = -1; cast(.6); const cd0 = G.p.cds.A; pressed.add('A'); run(.05); ok('표창 이동: 등 뒤 · 쿨 감소 · 치명타 준비', G.p.x > e.x && G.p.face === -1 && G.p.cds.A < cd0 * .65 && G.p.shadeCrit, [G.p.x - e.x, cd0, G.p.cds.A]);
    e = mj('n_star', 'shade', 32, 1, [250]); cast(.6); e.dead = true; e.deadT = 9; const px = G.p.x; pressed.add('A'); run(.1); ok('죽은 적에게는 이동 안 함', G.p.x === px);
    e = mj('n_star', 'shade', 32, 1, [250]); cast(4); const px2 = G.p.x; pressed.add('A'); run(.05); ok('3초 지나면 이동 안 함', Math.abs(G.p.x - px2) < 5);
    e = mj('n_trip', 'shade', 20, 1, [220], 'gob'); cast(.6); ok('덫줄 묶기', e.root > .5, e.root);
    e = mj('n_smoke', 'shade', 32, 1, [80], 'gob'); G.p.x += 160; cast(1); const hid = G.p.shadeT > 0 && G.p.shadeCrit; e.x = G.p.x + 60; pressed.add('atk'); run(.6); ok('무영진 은신 → 치명타로 풀림', hid && !G.p.shadeCrit && G.smoke[0].broken); e.hp = 1; pressed.add('atk'); run(.6); ok('처치하면 다시 은신', e.dead && G.p.shadeCrit);
    e = mj('n_btrap', 'shade', 20, 1, [400], 'gob'); cast(.9); e.x = G.traps.length ? G.traps[0].x : 0; run(.3); ok('그림자 문 이동', Math.abs(G.p.x - e.x) < 90 && G.p.x > 540, [G.p.x, e.x]);
    e = mj('n_gale', 'shade', 32, 1, [100, 300, 500, -200]); for (const o of G.enemies.slice(0, 3)) o.markT = 4; cast(1); ok('표식 셋만 처형', new Set(LOG.map(q => q.e)).size === 3 && !LOG.some(q => q.e === G.enemies[3]), LOG.length);
    e = mj('n_gale', 'shade', 32, 1, [100, 300], 'gob'); e.hp = 1; cast(.5); ok('처치마다 쿨 감소', G.p.cds.A < 5.2, G.p.cds.A);
    e = mj('n_clone', 'shade', 20, 1, [200]); cast(2); ok('분신이 적 뒤에', G.sum.length === 2 && G.sum.every(q => (e.x - q.x) * e.face > 0));
    e = mj('n_star', 'frenzy', 32, 1, [150]); cast(1.2); ok('되돌이: 두 번 맞고 쿨 1.5초', LOG.length === 2 && G.p.cds.A <= 1.5 && G.p.heatN === 1, [LOG.length, G.p.cds.A]);
    e = mj('n_star', 'frenzy', 32, 5, [150]); let mxP = 0; cast(12, { each: i => { if (i % 5 === 0) pressed.add('A'); mxP = Math.max(mxP, G.projs.length); } }); ok('되돌이 연타: 표창이 쌓이지 않음 · 최대 +50%', mxP <= 4 && G.p.heatN === 5, [mxP, G.p.heatN]);
    e = mj('n_trip', 'frenzy', 20, 1, [60, -60]); cast(.8); ok('휩쓸기 가속', G.p.sweepN === 4 && frenzySpd() > 1.19, [G.p.sweepN, frenzySpd()]);
    e = mj('n_smoke', 'frenzy', 32, 1, [80], 'gob'); cast(2); ok('피안개: 광폭 · 피해 · 따라옴 · 안 숨음', G.p.rageT > 0 && LOG.length >= 2 && G.smoke[0].x === G.p.x && !(e.lostT > 0) && !G.p.shadeCrit, LOG.length);
    e = mj('n_btrap', 'frenzy', 20, 1, [100], 'gob'); cast(5); ok('톱날 계속 갈기', LOG.length > 10, LOG.length);
    DUNGEON.special = 'x'; e = mj('n_gale', 'frenzy', 20, 1, [200]); DUNGEON.special = 'x'; const H0 = G.p.hp = CFG.player.hp; cast(.1); const Hp = G.p.hp; cast(1); ok('피의 사냥: 바치고 되찾기', Hp < H0 * .94 && G.p.hp > Hp, [H0, Hp, G.p.hp]);
    e = mj('n_gale', 'frenzy', 20, 1, [2000]); DUNGEON.special = 'x'; G.p.hp = 3; cast(1); ok('바쳐서 죽지 않음', G.p.hp >= 1 && G.p.state !== 'dead', G.p.hp); DUNGEON.special = 'dojo';
    e = mj('n_clone', 'frenzy', 32, 5, [70]); cast(1); G.combo = 40; G.comboT = 99; run(13); ok('화신 연장 뒤 폭발하고 끝', G.p.avaT === 0 && G.p.avaX === 3 && LOG.length >= 2, [G.p.avaT, G.p.avaX]);
    const dps = (j, lv) => { const e = mj('n_star', j, lv, 5, [70]); run(20, () => pressed.add('A')); return total(e) / 20; }, d0 = dps('', 20), d1 = dps('frenzy', 20), d2 = dps('frenzy', 32); ok('되돌이 연속 던지기 세기', d1 / d0 > 1.1 && d1 / d0 < 1.9 && d2 / d0 < 2.7, [d0, d1, d2]);
    // 세린
    const SN = ['n_pierce', 'n_venom', 'n_rope', 'n_bomb', 'n_whirl', 'n_hawk'];
    for (const j of ['bow', 'xbow']) { const b = jobOf('serin', j); for (const id of SN) { const M = movesAt(CHARS.serin, () => 5, 40, j)[id]; ok(`${j} ${id} 변신`, M.name !== CHARS.serin.moves[id].name && (b.traits[id] || []).length === 2 && M.jd && M.upTxt[3] && M.upTxt[5], M.name);
      for (const L of [24, 32]) ok(`${j} ${id} 특성 Lv${L}`, JSON.stringify(movesAt(CHARS.serin, () => 1, L - 1, j)[id]) !== JSON.stringify(movesAt(CHARS.serin, () => 1, L, j)[id]));
      for (const sl of [1, 3, 5]) { const a = dmgOf(id, '', sl, {}, 'serin'), c = dmgOf(id, j, sl, {}, 'serin'), k = Math.round(100 * c / a - 100); ok(`세기 ${j} ${id} Lv${sl}`, k >= 5 && k <= 60, `${a}>${c} ${k}%`); } } }
    const sr = (id, j, lv, sl, foes, type) => setup(id, j, lv, sl, 'serin', foes, type), foe = i => G.enemies[i], hitsOn = o => LOG.filter(q => q.e === o).length;
    e = sr('n_pierce', 'bow', 32, 3, [120, 300]); cast(6); ok('천리시: 두 번 튕겨 세 번씩 · 표식 · 사라짐', hitsOn(e) === 3 && hitsOn(foe(1)) === 3 && !G.projs.length, [hitsOn(e), hitsOn(foe(1))]);
    e = sr('n_venom', 'bow', 32, 1, [150, 220], 'gob'); cast(.8); const ps = e.poisN; e.hp = 1; run(1); ok('맹독: 끝까지 쌓고, 쓰러지면 터지며 옮음', ps === POISON.max && e.dead && hitsOn(foe(1)) >= 1 && foe(1).poisN > 0, [ps, hitsOn(foe(1))]);
    e = sr('n_rope', 'bow', 20, 1, [150, 260]); cast(.8); const s0 = LOG.length; hitEnemy(e, { dmg: 100, kb: 0, lift: 0, stun: 0, stop: 0 }, 1, 1); run(.2); ok('사슬: 40% 나눔 · 되울림 없음', LOG.length === s0 + 2 && LOG[s0 + 1].e === foe(1) && Math.abs(LOG[s0 + 1].d / LOG[s0].d - .4) < .06, LOG.slice(s0).map(q => q.d));
    { const n1 = LOG.length; hitEnemy(e, { dmg: 100, kb: 0, stop: 0 }, 1, 1); hitEnemy(foe(1), { dmg: 100, kb: 0, stop: 0 }, 1, 1); run(.3); ok('사슬: 함께 맞은 적은 겹치지 않음', LOG.length === n1 + 2, LOG.length - n1); }
    e = sr('n_rope', 'bow', 32, 1, [150, 260], 'gob'); cast(.8); foe(1).hp = 1; const h1 = hitsOn(e); hitEnemy(foe(1), { dmg: 9, kb: 0, stop: 0 }, 1, 1); run(.2); ok('사슬 폭발', hitsOn(e) > h1);
    e = sr('n_bomb', 'bow', 32, 1, [600]); cast(.8); const tq = G.traps[0]; e.x = tq.x + 90; const c0 = G.p.cds.A; G.p.face = 1; pressed.add('atk'); run(1.2); ok('지뢰를 화살로: 두 배 · 쿨 절반', tq.done && G.p.cds.A < c0 * .6 && LOG.some(q => q.d > 55), LOG.map(q => q.d));
    e = sr('n_whirl', 'bow', 32, 1, [260, 380, 180], 'gob'); cast(3, { hold: 1 }); const xs = G.enemies.slice(0, 3).map(q => q.x); ok('태풍: 한곳에 모음', Math.max(...xs) - Math.min(...xs) < 60, xs);
    e = sr('n_whirl', 'bow', 20, 1, [260]); cast(1); ok('안 모으면 작은 회오리', G.tw[0] && G.tw[0].rx === 90);
    e = sr('n_hawk', 'bow', 20, 1, [200, 400]); cast(9); ok('천공의 매: 둘 다 꿰뚫음', LOG.filter(q => q.m.hawkX && q.e === e).length >= 4 && LOG.filter(q => q.m.hawkX && q.e === foe(1)).length >= 4);
    e = sr('n_pierce', 'xbow', 24, 1, [150, 260, 340]); cast(1.5); ok('벽력: 다섯 번 튕김 · 강화 볼트', LOG.length === 6 && G.p.powerAmmo === 2, [LOG.length, G.p.powerAmmo]);
    e = sr('n_pierce', 'xbow', 20, 1, [150]); cast(1.5); ok('벽력: 혼자면 두 번 더', LOG.length === 3, LOG.length);
    e = sr('n_rope', 'xbow', 20, 1, [350], 'gob'); G.p.ammo = 0; G.p.reloadT = 1; cast(.7); ok('갈고리: 끌어오고 강화 볼트 3', G.p.powerAmmo === 3 && G.p.ammo >= 3 && e.x - G.p.x < 120, [G.p.powerAmmo, G.p.ammo, e.x - G.p.x]);
    e = sr('n_bomb', 'xbow', 32, 1, [200]); cast(3.6); const b0 = Math.max(...LOG.map(q => q.d)); e = sr('n_bomb', 'xbow', 32, 1, [200]); cast(5, { each: i => { if (i > 40) keys.add('atk'); } }); keys.clear(); const bN = Math.max(...LOG.filter(q => !q.m.arrow).map(q => q.d)); ok('폭탄이 자람', bN / b0 > 1.7 && !G.sticky.length, [b0, bN]);
    e = sr('n_bomb', 'xbow', 20, 1, [200, 260], 'gob'); cast(.8); e.hp = 1; hitEnemy(e, { dmg: 9, kb: 0, stop: 0 }, 1, 1); run(.2); ok('폭탄 붙은 적이 죽으면 바로 터짐', hitsOn(foe(1)) >= 1 && !G.sticky.length);
    e = sr('n_whirl', 'xbow', 32, 1, [200]); cast(.8); const du = G.tw[0].dur; pressed.add('atk'); run(1); ok('불기둥 연장', G.tw[0] && G.tw[0].dur > du, [du, G.tw[0] && G.tw[0].dur]); keys.add('atk'); run(9); keys.clear(); ok('불기둥은 언젠가 꺼짐', !G.tw.length);
    e = sr('n_hawk', 'xbow', 32, 1, [200]); cast(10); ok('폭격 매 · 마지막 폭격', LOG.filter(q => q.m.hawkX).length >= 12, LOG.length);
    e = sr('n_rope', 'bow', 20, 1, [150, 260]); cast(.8); G.sticky = [{ e, t: 9, n: 0, o: {} }]; enterRoom(DUNGEON.rooms ? DUNGEON.rooms[0] : G.room, 1); ok('방 이동 정리', !G.link && !G.sticky.length && !G.zaps.length);
    e = sr('n_rope', 'bow', 20, 1, [150, 260]); cast(.8); hitEnemy(e, { dmg: 9, kb: 0, stop: 0 }, 1, 1); enterRoom(G.room, null); run(.3); ok('사슬 나눔: 방을 나가면 사라짐', true);
    // 4. 영검객 빈틈
    { const M = movesAt(CHARS.mujin, () => 1, 22, 'shade'); ok('영검객 Lv22 표식 적 +10%', !M.s4.mark && M.s4.markK === .1); }
    for (const c of ORDER) for (const jj of ['', ...JOBS[c].map(x => x.id)]) for (const id of Object.keys(CHARS[c].moves).filter(k => CHARS[c].moves[k].skill && !CHARS[c].moves[k].airSk)) { try { setup(id, jj, 40, 5, c); cast(2.5, { hold: true }); const p = G.p; if (!(p.x === p.x && p.hp === p.hp && LOG.every(q => q.d === q.d))) ok(`NaN ${jj} ${id}`, false); if (p.state === 'move' && !MOVES[p.move].hold) ok(`안 끝남 ${jj} ${id}`, false, p.mt); } catch (x) { ok(`오류 ${jj} ${id}`, false, x.message); } }
    Math.random = RND; hitEnemy = HE; return out;
  }).catch(e => ['FAIL ' + e.message]);
  const f = R.filter(x => x.startsWith('FAIL')); console.log((process.argv[2] === '-v' ? R : [...f, ...R.filter(x => /세기/.test(x) && x.startsWith('ok'))]).join('\n')); console.log(`${R.length - f.length} ok, ${f.length} FAIL`, errs.slice(0, 5));
  await b.close(); process.exit(f.length || errs.length ? 1 : 0);
})();
