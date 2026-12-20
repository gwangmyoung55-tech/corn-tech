// 2장 ④ 폭풍 첨탑: 열림 · 데이터 · 돌풍 · 낙뢰 · 적 행동 · 보스 3단계 · 이야기 · 도감 · 세트 · 오래 돌리기 · 캡처
// node tools/test/spire.js [부분들] — 캡처 /tmp/db-test/spire/
const { chromium } = require('playwright'); const fs = require('fs');
fs.writeFileSync('/home/user/dungeon-breaker/_fuzz.html', fs.readFileSync('/home/user/dungeon-breaker/index.html', 'utf8'));
const OUT = '/tmp/db-test/spire/'; fs.mkdirSync(OUT, { recursive: true });
const ALL = 'open,data,save,gust,air,dodge,proj,bolt,knight,turret,griffon,phase,line,tornado,eye,gone,story,book,set,ach,music,fuzz,shots';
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
  const setupT = async () => {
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

  // 첨탑 방으로: T.tg(cls, diff) → 첨탑 던전 시작, 돌풍 · 낙뢰 끔 / T.blow(dir) → 지금 바로 바람이 부는 상태
  await ev(() => {
    T.TI = () => DUNGEONS.findIndex(D => D.id === 'spire');
    T.tg = (cls = 'aren', diff = 0) => { const p = T.go(cls, diff, T.TI()); G.gust = null; G.bolt = null; G.eye = null; G.whirl = null; G.water = []; G.cur = []; return p; };
    T.blow = (dir = 1) => { G.gust = { iv: 99, ph: 'on', t: 0, next: 99, dir }; };
    T.calm = () => { G.gust = null; };
  });

  };
  await setupT();

  await part('open', async () => {
    await check('open', () => {
      const o = [], s = (useSlot(T.idx('aren')), slot()), D = DUNGEONS.find(D => D.id === 'spire');
      if (!D) return ['첨탑 던전 없음'];
      for (const f of ['n', 'h', 'x']) s.dg.temple[f].c = 0;
      let r = lockReason(s, D, 0); if (!r.includes('가라앉은 신전')) o.push('잠금 문구 ' + r);
      s.dg.temple.n.c = 1; r = lockReason(s, D, 0); if (r) o.push('신전 깬 뒤 잠김 ' + r);
      r = lockReason(s, D, 3); if (!r.includes('준비 중')) o.push('균열 문구 ' + r);
      return o;
    });
  });
  await part('data', async () => {
    await check('data', () => {
      const o = [];
      for (const k of ['harpy', 'sprite', 'windknight', 'turret', 'griffon', 'titan']) if (!ETYPES[k]) o.push('적 없음 ' + k);
      if (!ETYPES.harpy.gale || !ETYPES.sprite.gale || ETYPES.sprite.zone !== 'bolt' || !ETYPES.turret.fixed || !ETYPES.griffon.soar) o.push('적 특성');
      if (ETYPES.titan.hp !== 7500) o.push('거신 체력 ' + ETYPES.titan.hp);
      T.tg('aren', 0); if (itemLv() !== 30) o.push('보통 장비 Lv ' + itemLv());
      T.tg('aren', 2); if (itemLv() !== 34) o.push('지옥 장비 Lv ' + itemLv());
      if (!(XP_DG[T.TI()] > XP_DG[T.TI() - 1])) o.push('XP_DG 7칸째');
      goTown(); TALK = null; const s = slot(); s.dg.temple.n.c = 1; TOWN.diff = 0;
      return o;
    });
    const desc = await ev(() => { const s = slot(); const D = DUNGEONS.find(D => D.id === 'spire'); return dgRowDesc(s, D, 0); });
    if (!String(desc).includes('Lv34')) fail('data: 줄 설명에 Lv34 없음 ' + desc);
  });
  await part('save', async () => {
    await check('save', () => {
      const o = [], raw = JSON.parse(JSON.stringify(SAVE)); for (const s of raw.slots) if (s && s.dg) delete s.dg.spire;
      const n = normSave(raw); if (!n) return ['normSave null'];
      const s = n.slots.find(s => s && s.dg); if (!s || !s.dg.spire || s.dg.spire.n.c !== 0) o.push('옛 저장에 spire 없음');
      return o;
    });
  });

  // 돌풍: 경고 1초 → 2.5초 동안 120px/초, 방 시간표
  await part('gust', async () => {
    await check('gust', () => {
      const o = [], p = T.tg(); p.x = 600; G.gust = { iv: 6, ph: 'wait', t: 0, next: .5, dir: 1 };
      T.run(.6); if (G.gust.ph !== 'warn') o.push('경고가 안 옴 ' + G.gust.ph); const x0 = p.x;
      T.run(.9); if (Math.abs(p.x - x0) > 1) o.push('경고 중에 밀림');
      G.gust.dir = 1; T.run(.2); if (G.gust.ph !== 'on') o.push('바람이 안 붊'); const x1 = p.x; T.run(1);
      const dx = (p.x - x1) * G.gust.dir; if (!(dx > 100 && dx < 140)) o.push('1초에 밀린 거리 ' + dx.toFixed(1));
      T.run(1.6); if (G.gust.ph !== 'wait') o.push('2.5초 뒤에도 붊 ' + G.gust.ph);
      const r = G.rooms.find(r => r.id === 's1'); enterRoom(r); G.trans = 0; if (!G.gust || G.gust.iv !== 7) o.push('방 돌풍 시간표');
      const h = T.foe('harpy', 100), k = T.foe('windknight', 150, 30), tu = T.foe('turret', 250); const hx = h.x, kx = k.x; T.blow(-1); for (let i = 0; i < 30; i++) updateStorm(1 / 60);
      if (Math.abs(h.x - hx) > 1) o.push('하피가 밀림'); if (!(k.x < kx - 40)) o.push('기사가 안 밀림 ' + (k.x - kx));
      return o;
    });
  });
  await part('air', async () => {
    await check('air', () => { const o = [], p = T.tg(); p.x = 600; T.blow(1); p.z = 50; p.state = 'jump'; updateStorm(.1); const a = p.x - 600;
      p.x = 600; p.z = 0; p.state = 'idle'; updateStorm(.1); const g = p.x - 600; if (!(a > g * 1.4)) o.push(`공중 ${a.toFixed(1)} 땅 ${g.toFixed(1)}`); return o; });
  });
  await part('dodge', async () => {
    await check('dodge', () => { const o = [], p = T.tg(); p.x = 600; T.blow(1); p.state = 'dodge'; updateStorm(.2); if (p.x !== 600) o.push('구르기 중 밀림');
      p.state = 'dead'; updateStorm(.2); if (p.x !== 600) o.push('죽었는데 밀림'); return o; });
  });
  await part('proj', async () => {
    await check('proj', () => { const o = [], p = T.tg(); T.blow(1);
      const a = { own: 'e', kind: 'arrow', x: 300, y: p.y, z: 30, vx: 400, life: 2, dmg: 1 }, b = { own: 'e', kind: 'arrow', x: 300, y: p.y, z: 30, vx: -400, life: 2, dmg: 1 }; G.projs = [a, b];
      updateStorm(.5); if (!(a.x > 300 && b.x > 300)) o.push('투사체가 바람에 안 밀림'); return o; });
  });
  // 낙뢰: 표시 0.9초 뒤, 주인공은 안 넘어짐, 적도 맞음 (gale · 보스 빼고)
  await part('bolt', async () => {
    await check('bolt', () => {
      const o = [], p = T.tg(); p.x = 600; G.bolt = { iv: 3, t: .1 }; T.run(.2); const z = G.zones.find(z => z.kind === 'bolt'); if (!z) return ['방 낙뢰가 안 생김'];
      if (Math.abs(z.delay - .9) > .01) o.push('낙뢰 표시 시간 ' + z.delay); G.bolt = null;
      G.zones = []; p.state = 'idle'; p.inv = 0; const h0 = p.hp; castZone(p.x, p.y, 46, .1, 20, 'bolt'); T.run(.2);
      if (!(p.hp < h0)) o.push('낙뢰가 주인공을 안 맞힘'); if (p.state === 'down') o.push('낙뢰에 넘어짐');
      T.god(); G.zones = []; const g = T.foe('gob', 300), h = T.foe('harpy', 300), t = T.foe('titan', 300); [g, h, t].forEach(e => { e.x = 900; e.y = p.y; e.atkCd = 99; });
      const hp = [g.hp, h.hp, t.hp]; castZone(900, p.y, 60, .05, 20, 'bolt'); T.run(.1, () => { [g, h, t].forEach(e => e.atkCd = 99); });
      if (!(g.hp < hp[0])) o.push('낙뢰가 고블린을 안 맞힘'); if (h.hp !== hp[1]) o.push('하피가 낙뢰 맞음'); if (t.hp !== hp[2]) o.push('보스가 낙뢰 맞음');
      return o;
    });
  });
  await part('knight', async () => {
    await check('knight', () => { const o = [], p = T.tg(); p.x = 600; p.state = 'idle'; p.inv = 0;
      const k = T.foe('windknight', 60); CUR_E = k; hurtPlayer(10, 1, false); CUR_E = null; const v1 = p.vx; T.god(); p.state = 'idle'; p.inv = 0;
      const g = T.foe('gob', 60); CUR_E = g; hurtPlayer(10, 1, false); CUR_E = null; const v2 = p.vx;
      if (!(v1 > v2 * 2)) o.push(`바람 기사 밀침 ${v1} vs ${v2}`); return o; });
  });
  await part('turret', async () => {
    await check('turret', () => { const o = [], p = T.tg(); const t = T.foe('turret', 250); const x0 = t.x, y0 = t.y;
      T.blow(1); T.run(1, () => { T.god(); }); hitEnemy(t, { dmg: 10, kb: 400, lift: 0, stun: 0, stop: 0, shake: 0, skill: true }, 1, 1); T.run(.5, () => T.god());
      if (Math.abs(t.x - x0) > 2 || Math.abs(t.y - y0) > 2) o.push(`포탑이 움직임 ${(t.x - x0).toFixed(1)}`);
      G.projs = []; T.calm(); kill(t, 1); const n = G.projs.filter(q => q.kind === 'rock').length; if (n !== 5) o.push('돌 조각 ' + n); return o; });
  });
  await part('griffon', async () => {
    await check('griffon', () => { const o = [], p = T.tg(); p.x = 500; const g = T.foe('griffon', 400); g.state = 'prep'; g.st = 0; let hi = 0, invAll = true;
      T.run(.85, () => { T.god(); hi = Math.max(hi, g.soarH || 0); if (g.state === 'prep' && g.st > .05 && !g.inv) invAll = false; });
      if (hi < 120) o.push('솟은 높이 ' + hi.toFixed(0)); if (!invAll) o.push('솟은 동안 무적 아님');
      let rec = 0, run = 0; T.run(3.2, () => { T.god(); if (g.state === 'rec') { run += 1 / 60; rec = Math.max(rec, run); } else run = 0; });
      if (!(g.soarH > 0) && g.inv) o.push('내려앉았는데 무적'); if (rec < 1.2) o.push('쉬는 틈 ' + rec.toFixed(2)); return o; });
  });
  await part('phase', async () => {
    await check('phase', () => { const o = [], P = PHASES.titan; if (!P || P.length !== 3) return ['PHASES.titan'];
      if (P.map(q => q.k).join() !== 'boltLine,tornado,eye') o.push('단계 ' + P.map(q => q.k).join());
      T.tg(); const e = T.foe('titan', 300); for (const q of P) { if (!startPattern(e, ETYPES.titan, q.k)) o.push('startPattern ' + q.k); } stormClearBoss(); return o; });
  });
  await part('line', async () => {
    await check('line', () => { const o = [], p = T.tg(); p.x = 400; const e = T.foe('titan', 400); boltLine(e, ETYPES.titan);
      const z = G.zones.filter(z => z.kind === 'bolt'); if (z.length !== 6) o.push('번개 기둥 개수 ' + z.length);
      if (z.some(q => Math.sign(q.x - e.x) !== -1)) o.push('번개 기둥이 대상 쪽이 아님');
      const ds = z.map(q => q.delay).sort((a, b) => a - b); if (Math.abs(ds[1] - ds[0] - .18) > .01) o.push('간격 ' + (ds[1] - ds[0])); return o; });
  });
  await part('tornado', async () => {
    await check('tornado', () => { const o = [], p = T.tg(); p.x = 900; const e = T.foe('titan', 400); e.atkCd = 99; tornadoStart(e, ETYPES.titan);
      const w = G.whirl; if (!w || !w.vx) return ['회오리 없음/안 움직임']; const x0 = w.x; T.run(1, () => { T.god(); e.atkCd = 99; e.state = 'idle'; });
      if (!(Math.sign(w.x - x0) === Math.sign(p.x - x0))) o.push('회오리 방향'); T.run(4, () => { T.god(); e.atkCd = 99; e.state = 'idle'; }); if (G.whirl) o.push('4.5초 뒤에도 회오리');
      return o; });
  });
  await part('eye', async () => {
    await check('eye', () => { const o = [], p = T.tg(); p.x = 400; const e = T.foe('titan', 0); e.x = 400; e.y = p.y; e.atkCd = 99; eyeStart(e, ETYPES.titan);
      T.run(1.5, () => { T.god(); e.atkCd = 99; e.state = 'idle'; e.vx = 0; e.x = 400; }); if (G.zones.some(z => z.kind === 'bolt')) o.push('눈 안인데 낙뢰');
      p.x = 900; T.run(1.5, () => { T.god(); e.atkCd = 99; e.state = 'idle'; e.vx = 0; e.x = 400; }); const n = G.zones.filter(z => z.kind === 'bolt').length; if (n < 1) o.push('눈 밖인데 낙뢰 없음');
      T.run(3.5, () => { T.god(); e.atkCd = 99; e.state = 'idle'; e.x = 400; }); if (G.eye) o.push('6초 뒤에도 폭풍의 눈'); return o; });
  });
  await part('gone', async () => {
    await check('gone', () => { const o = [], p = T.tg(); const e = T.foe('titan', 400); T.blow(1); tornadoStart(e, ETYPES.titan); eyeStart(e, ETYPES.titan); kill(e, 1);
      if (G.gust || G.whirl || G.eye) o.push('거신이 죽어도 남음');
      e.dead = false; tornadoStart(e, ETYPES.titan); eyeStart(e, ETYPES.titan); enterRoom(G.rooms.find(r => r.id === 's3')); G.trans = 0; if (G.whirl || G.eye) o.push('방 바꿔도 남음'); return o; });
  });

  await part('story', async () => {
    await check('story', () => {
      const o = []; for (const c of ['aren', 'mujin', 'serin']) { useSlot(T.idx(c)); const s = slot(); s.sto = s.sto.filter(k => !k.startsWith('spire')); s.dg.temple.n.c = 1;
        TOWN.dg = T.TI(); TOWN.diff = 0; newGame(); if (!TALK || !s.sto.includes('spire_in')) o.push(c + ' 첨탑 이야기 안 뜸'); TALK = null;
        const L = storyLines(s, 'spire_boss'); if (!L || !L.length) o.push(c + ' 보스 이야기 없음'); }
      if (!STORY_KEYS.includes('spire_in') || !STORY_KEYS.includes('spire_boss')) o.push('STORY_KEYS');
      return o;
    });
  });
  await part('book', async () => {
    await check('book', () => { const o = [], row = BOOK.find(r => r.d === 'spire' && !r.rift);
      if (!row || row.t.length !== 6) o.push('도감 첨탑 줄'); else for (const k of row.t) { if (!BOOK_TXT[k]) o.push('BOOK_TXT ' + k); if (!ETIPS[k]) o.push('ETIPS ' + k); } return o; });
  });
  await part('set', async () => {
    await check('set', () => {
      const o = []; if (!SETS.storm || SETS.storm.dg !== 'spire' || !SETS.storm.b6) return ['SETS.storm 없음'];
      const p = T.tg(); p.x = 600; const s = slot(); s.eq = {};
      GSLOTS.slice(0, 6).forEach((k, i) => { s.eq[k] = { k, b: 1, o: [], set: 'storm', r: 4, lv: 30 }; }); G.gs = gearStats(s);
      if (setN('storm') !== 6) o.push('세트 개수 ' + setN('storm'));
      T.blow(1); updateStorm(.5); if (p.x !== 600) o.push('4세트인데 돌풍에 밀림');
      if (stormTailK(1) !== 1.15 || stormTailK(-1) !== 1) o.push('뒤바람 배수 ' + stormTailK(1) + ' ' + stormTailK(-1)); T.calm();
      const e = T.foe('gob', 300); e.atkCd = 99; const h = e.hp; let n = 0; for (let i = 0; i < 8; i++) { p.stormDone = false; stormSetHit(e, true); }
      if (!(e.hp < h)) o.push('6세트 8번째 평타 낙뢰가 안 맞힘'); const h2 = e.hp; for (let i = 0; i < 7; i++) { p.stormDone = false; stormSetHit(e, true); } if (e.hp !== h2) o.push('8번 전에 낙뢰');
      return o;
    });
  });
  await part('ach', async () => {
    await check('ach', () => { const o = [], a = ACH.find(a => a.id === 'dg_spire'); if (!a) return ['업적 없음'];
      useSlot(T.idx('aren')); slot().dg.spire.n.c = 1; delete SAVE.ach.dg_spire; achCheck(); if (!SAVE.ach.dg_spire) o.push('첨탑 깨도 업적 안 줌'); return o; });
  });
  await part('music', async () => {
    await check('music', () => { const o = []; T.tg(); G.room = G.rooms[0]; if (sceneSong() !== 'spire') o.push('음악 ' + sceneSong()); if (!(compileSong(SONGS.spire).length > 0)) o.push('곡이 안 만들어짐'); return o; });
  });

  // 오래 돌리기: 첨탑 보통(아렌 · 폭풍 세트) · 지옥(세린)을 방마다 마구 누르기 (FUZZN=방마다 누를 횟수, 기본 45)
  await part('fuzz', async () => {
    const N = +(process.env.FUZZN || 45), keys = ['KeyZ', 'KeyZ', 'KeyX', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyC', 'Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyQ'];
    for (const [ch, diff, set] of [['aren', 0, 'storm'], ['serin', 2, '']]) {
      await ev(([ch, diff, set]) => {
        useSlot(T.idx(ch)); const s = slot(); s.lv = 36; s.scr = {}; s.eq = {}; s.dg.temple.n.c = 1;
        for (const k of ['wpn', 'head', 'body', 'feet', 'glove', 'belt']) { const g = makeGear(32, 4, ch, k); if (set) g.set = set; s.eq[k] = g; }
        TOWN.dg = T.TI(); TOWN.diff = diff; newGame(); TALK = null; G.tut = null; G.p.awk = 100;
        window.RF = { stuck: [], nan: [], pnan: 0 }; const step0 = window.step;
        window.step = function (dt) { step0(dt); if (!G || G.mode !== 'play') return;
          if (![G.p.x, G.p.y].every(Number.isFinite)) RF.pnan++;
          for (const e of G.enemies) { if (e.dead) continue;
            if (![e.x, e.y, e.hp, e.z || 0].every(Number.isFinite)) RF.nan.length < 5 && RF.nan.push(e.t + ' ' + e.state);
            if (e._rs !== e.state) { e._rs = e.state; e._rt = 0; } else e._rt = (e._rt || 0) + dt;
            if (e.state !== 'idle' && e.state !== 'walk' && e._rt > 8 && !e._rr) { e._rr = 1; RF.stuck.push(e.t + ' ' + e.state); } } };
      }, [ch, diff, set]);
      let rooms = 0;
      for (let r = 0; r < 9; r++) {
        for (let i = 0; i < N; i++) { const k = keys[Math.floor(Math.random() * keys.length)]; await pg.keyboard.down(k); await W(40 + Math.random() * 100); await pg.keyboard.up(k);
          if (i % 8 === 0) await ev(() => { if (!G) return; G.p.cds = {}; G.p.mp = 999; G.p.hp = Math.max(G.p.hp, CFG.player.hp * .6); G.p.dead = false; if (G.mode === 'over') G.mode = 'play'; }); }
        const next = await ev(() => { if (!G || G.mode !== 'play') return 'end';
          G.enemies.forEach(e => { if (!e.dead) { e.hp = 0; kill(e); } }); G.room.cleared = true;
          const n = G.rooms.find(q => !q.visited && !q.boss) || G.rooms.find(q => !q.visited); if (!n) return 'end'; enterRoom(n); G.trans = 0; return n.id; });
        if (next === 'end') break; rooms++;
      }
      const info = await ev(() => ({ ...RF, gust: !!G.gust, eye: !!G.eye }));
      console.log(ch, diff, 'rooms', rooms, JSON.stringify(info));
      if (info.stuck.length) fail(ch + ' stuck ' + info.stuck.join('|')); if (info.nan.length) fail(ch + ' NaN ' + info.nan.join('|')); if (info.pnan) fail(ch + ' 주인공 NaN');
      if (rooms < 5) fail(ch + ' 방을 다 못 돎 ' + rooms);
      await ev(() => { goTown && goTown(); }); await pg.reload(); await W(500); await pg.click('#game', { position: { x: 5, y: 5 } });
      await setupT();
    }
  });
  await part('shots', async () => {
    const shot = async (n, f) => { await ev(f); await W(120); await pg.screenshot({ path: OUT + n + '.png' }); };
    await shot('1_gust', () => { const p = T.tg(); TALK = null; enterRoom(G.rooms.find(r => r.id === 's5') || G.rooms[1]); G.trans = 0; G.enemies = []; p.x = 700; G.cam = 300; T.foe('harpy', 260); T.foe('sprite', 160, -30); const g = T.foe('griffon', -220); g.state = 'prep'; g.st = .4; T.foe('windknight', 120, 30); T.foe('turret', -330); G.gust = { iv: 99, ph: 'on', t: .5, next: 99, dir: 1 }; G.bolt = null; T.run(.15, () => T.god()); });
    await shot('2_warn', () => { G.gust = { iv: 99, ph: 'warn', t: .1, next: 99, dir: -1 }; castZone(G.p.x + 120, G.p.y, 46, .9, 1, 'bolt'); castZone(G.p.x - 160, G.p.y + 20, 46, .2, 1, 'bolt'); T.run(.25, () => T.god()); });
    await shot('3_line', () => { const p = T.tg(); const e = T.foe('titan', 300); e.atkCd = 99; boltLine(e, ETYPES.titan); T.run(1.2, () => { T.god(); e.atkCd = 99; }); });
    await shot('4_tornado', () => { const e = G.enemies[0]; G.zones = []; tornadoStart(e, ETYPES.titan); T.run(1.5, () => { T.god(); e.atkCd = 99; }); });
    await shot('5_eye', () => { G.whirl = null; const e = G.enemies[0]; eyeStart(e, ETYPES.titan); G.p.x = e.x - 320; T.run(1.6, () => { T.god(); e.atkCd = 99; G.p.x = e.x - 320; }); });
    await shot('6_town', () => { goTown(); TALK = null; useSlot(T.idx('aren')); slot().dg.temple.n.c = 1; TOWN.tab = DG_TAB; TOWN.idx = T.TI(); TOWN.dg = T.TI(); });
  });

  // PARTS_MORE

  await b.close(); try { fs.unlinkSync('/home/user/dungeon-breaker/_fuzz.html'); } catch (e) {}
  console.log('ERRORS', JSON.stringify(errs));
})();
