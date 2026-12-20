// 2장 ③ 가라앉은 신전: 열림 · 데이터 · 물 · 해류 · 감전 · 적 행동 · 보스 3단계 · 이야기 · 도감 · 세트 · 오래 돌리기 · 캡처
// node tools/test/temple.js [부분들] — 캡처 /tmp/db-test/temple/
const { chromium } = require('playwright'); const fs = require('fs');
fs.writeFileSync('/home/user/dungeon-breaker/_fuzz.html', fs.readFileSync('/home/user/dungeon-breaker/index.html', 'utf8'));
const OUT = '/tmp/db-test/temple/'; fs.mkdirSync(OUT, { recursive: true });
const ALL = 'open,data,save,water,jump,current,flip,shock,crab,shark,coral,regen,phase,tide,whirl,tidegone,story,book,set,ach,music,fuzz,shots';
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

  // 신전 방으로: T.tg(cls, diff) → 신전 던전 시작, 방 안 적 · 영역 비움
  await ev(() => {
    T.TI = () => DUNGEONS.findIndex(D => D.id === 'temple');
    T.tg = (cls = 'aren', diff = 0) => { const p = T.go(cls, diff, T.TI()); return p; };
    T.pool = (x0, x1, y0, y1) => { const q = { x0, x1, y0: y0 || CFG.floorTop - 6, y1: y1 || CFG.floorBot + 6, life: Infinity, seed: 1, shockT: 0, warnT: 0 }; G.water = [q]; return q; };
  });

  };
  await setupT();

  await part('open', async () => {
    await check('open', () => {
      const o = [], s = (useSlot(T.idx('aren')), slot()), D = DUNGEONS.find(D => D.id === 'temple');
      if (!D) return ['신전 던전 없음'];
      for (const f of ['n', 'h', 'x']) s.dg.lava[f].c = 0;
      let r = lockReason(s, D, 0); if (!r.includes('용암 심연')) o.push('잠금 문구 ' + r);
      s.dg.lava.n.c = 1; r = lockReason(s, D, 0); if (r) o.push('용암 깬 뒤 잠김 ' + r);
      r = lockReason(s, D, 3); if (!r.includes('준비 중')) o.push('균열 문구 ' + r);
      return o;
    });
  });
  await part('data', async () => {
    await check('data', () => {
      const o = [];
      for (const k of ['fishman', 'jelly', 'crab', 'shark', 'coralgolem', 'priestess']) if (!ETYPES[k] || !ETYPES[k].aqua) o.push('적 없음/aqua 없음 ' + k);
      T.tg('aren', 0); if (itemLv() !== 26) o.push('보통 장비 Lv ' + itemLv());
      T.tg('aren', 2); if (itemLv() !== 30) o.push('지옥 장비 Lv ' + itemLv());
      goTown(); TALK = null; const s = slot(); s.dg.lava.n.c = 1; TOWN.diff = 0;
      return o;
    });
    const desc = await ev(() => { const s = slot(); const D = DUNGEONS.find(D => D.id === 'temple'); return typeof dgRowDesc === 'function' ? dgRowDesc(s, D, 0) : ''; });
    if (!String(desc).includes('Lv30')) fail('data: 줄 설명에 Lv30 없음 ' + desc);
  });
  await part('save', async () => {
    await check('save', () => {
      const o = [], raw = JSON.parse(JSON.stringify(SAVE)); for (const s of raw.slots) if (s && s.dg) delete s.dg.temple;
      const n = normSave(raw); if (!n) return ['normSave null'];
      const s = n.slots.find(s => s && s.dg); if (!s || !s.dg.temple || s.dg.temple.n.c !== 0) o.push('옛 저장에 temple 없음');
      return o;
    });
  });

  await part('water', async () => {
    await check('water', () => {
      const o = [], walk = wet => { const p = T.tg(); G.ice = []; G.lava = []; G.cur = []; T.pool(wet ? 300 : 2000, wet ? 900 : 2100); p.x = 400; const x0 = p.x; keys.add('right'); T.run(.8); keys.delete('right'); return p.x - x0; };
      const dry = walk(false), wet = walk(true), k = wet / dry;
      if (!(k > .62 && k < .78)) o.push(`물 위 이동 비율 ${k.toFixed(2)} (dry ${dry.toFixed(0)} wet ${wet.toFixed(0)})`);
      const p = T.tg(); G.cur = []; T.pool(300, 900); p.x = 500; p.burnT = 3; p.chillT = 3; T.run(1 / 60);
      if (p.burnT > 0 || p.chillT > 0) o.push('물 위에서 화상 · 냉기가 안 꺼짐');
      const e = T.foe('gob', 100), j = T.foe('jelly', 150); if (waterEK(e) !== WATER.slow) o.push('고블린 물에서 안 느려짐'); if (waterEK(j) !== 1) o.push('해파리가 느려짐');
      const dd = wetDodge => { const p = T.tg(); G.cur = []; T.pool(wetDodge ? 0 : 2000, wetDodge ? 1300 : 2100); p.x = 700; p.face = 1; const x0 = p.x; startDodge(); T.run(.4); return x0 - p.x; };
      const kd = dd(true) / dd(false); if (!(kd > .68 && kd < .82)) o.push('물 위 구르기 비율 ' + kd.toFixed(2));
      return o;
    });
  });
  await part('jump', async () => {
    await check('jump', () => { const o = [], p = T.tg(); T.pool(300, 900); p.x = 500; p.z = 40; if (waterK(p) !== 1) o.push('점프 중인데 느려짐'); if (onWater(p.x, p.y) !== true) o.push('onWater 거짓'); return o; });
  });
  await part('current', async () => {
    await check('current', () => {
      const o = [], p = T.tg(); G.water = []; G.cur = [{ x0: 300, x1: 1000, dir: 1, k: 1 }]; p.x = 500; T.run(1);
      const dx = p.x - 500; if (!(dx > 55 && dx < 85)) o.push('해류로 밀린 거리 ' + dx.toFixed(1));
      const j = T.foe('jelly', 0, 30); j.x = 500; const g = T.foe('crab', 0, -30); g.x = 500; for (let i = 0; i < 30; i++) updateWater(1 / 60);
      if (Math.abs(j.x - 500) > 1) o.push('해파리가 해류에 밀림 ' + j.x); if (g.x - 500 < 20) o.push('게가 해류에 안 밀림 ' + g.x);
      return o;
    });
  });
  await part('flip', async () => {
    await check('flip', () => { const o = [], r = flipRoom({ w: 1500, foes: [], water: [[300, 520]], current: [[560, 900, 1, 1]] });
      if (r.water[0][0] !== 980 || r.water[0][1] !== 1200) o.push('water 뒤집기 ' + r.water[0]);
      if (r.current[0][0] !== 600 || r.current[0][1] !== 940 || r.current[0][2] !== -1) o.push('current 뒤집기 ' + r.current[0]); return o; });
  });

  await part('shock', async () => {
    await check('shock', () => {
      const o = [], p = T.tg(); G.cur = []; const q = T.pool(300, 900); p.x = 600; p.y = DOOR_Y; p.inv = 0;
      const f = T.foe('fishman', -150), g = T.foe('gob', 150); for (const e of [f, g]) { e.atkCd = 99; e.state = 'idle'; }
      G.tut = null; castZone(400, DOOR_Y + 30, 40, .05, 30, 'shock');
      const hp0 = p.hp, fh = f.hp, gh = g.hp; let warned = false;
      T.run(.2, () => { if (q.warnT > 0) warned = true; }); if (!warned) o.push('감전 예고 없음');
      T.run(1, () => { f.atkCd = g.atkCd = 99; p.inv = Math.min(p.inv, 0); }); 
      if (!(p.hp < hp0)) o.push('물 위 주인공이 감전 안 됨'); if (f.hp < fh) o.push('어인(물 속성)이 감전됨'); if (!(g.hp < gh)) o.push('고블린이 감전 안 됨');
      return o;
    });
  });
  await part('crab', async () => {
    await check('crab', () => {
      const o = [], p = T.tg(); G.water = []; T.noCrit(); const r0 = Math.random; Math.random = () => .5;
      const a = T.foe('crab', 100); a.face = -1; a.state = 'idle'; const h0 = a.hp; hitEnemy(a, { ...T.hit, dmg: 100 }, 1, 1); if (a.hp !== h0) o.push('앞에서 안 막힘');
      const b = T.foe('crab', 100); b.face = 1; b.state = 'idle'; const h1 = b.hp; hitEnemy(b, { ...T.hit, dmg: 100 }, 1, 1);
      const c = T.foe('gob', 100); c.state = 'idle'; const h2 = c.hp; hitEnemy(c, { ...T.hit, dmg: 100 }, 1, 1);
      Math.random = r0; const kb = (h1 - b.hp) / (h2 - c.hp); if (!(kb > 1.3 && kb < 1.7)) o.push('등 뒤 피해 배율 ' + kb.toFixed(2));
      return o;
    });
  });
  await part('shark', async () => {
    await check('shark', () => {
      const o = [], p = T.tg(); G.water = []; const e = T.foe('shark', 400); e.state = 'prep'; e.st = 0; e.face = -1;
      T.run(.1); if (!e.inv || !(e.diveT > 0)) o.push('준비 중 안 숨음');
      T.run(1.1); if (e.inv) o.push('1.2초 뒤에도 무적'); if (e.diveT > 0) o.push('diveT 남음');
      return o;
    });
  });
  await part('coral', async () => {
    await check('coral', () => { const o = [], p = T.tg(); const e = T.foe('coralgolem', 300); G.projs = []; kill(e, 1);
      const n = G.projs.filter(q => q.kind === 'coral' && q.own === 'e').length; if (n !== 6) o.push('산호 조각 ' + n); return o; });
  });
  await part('regen', async () => {
    await check('regen', () => { const o = [], p = T.tg(); G.cur = []; T.pool(0, 1500); const e = T.foe('coralgolem', 500); e.hp = Math.round(e.maxHp / 2); const h = e.hp;
      for (let i = 0; i < 60; i++) aquaTick(e, 1 / 60); if (!(e.hp > h)) o.push('물 위 회복 없음');
      G.water = []; const h2 = e.hp; for (let i = 0; i < 60; i++) aquaTick(e, 1 / 60); if (e.hp !== h2) o.push('물 밖에서도 회복'); return o; });
  });

  await part('phase', async () => {
    await check('phase', () => {
      const o = [], p = T.tg(); G.water = []; const e = T.foe('priestess', 300); e.atkCd = 99; const got = [];
      for (const [k, want] of [[.69, 'geyser'], [.39, 'tide'], [.14, 'whirl']]) { e.hp = Math.round(e.maxHp * k); e.state = 'idle'; e.st = 0; e.inv = 0; T.run(1.6, () => { T.god(); }); got.push(e.phase);
        if ((PHASES.priestess[e.phase - 1] || {}).k !== want) o.push(`HP ${k} 단계 ${e.phase} 패턴 ${(PHASES.priestess[e.phase - 1] || {}).k}`); }
      return o;
    });
  });
  await part('tide', async () => {
    await check('tide', () => {
      const o = [], p = T.tg(); G.water = []; G.cur = []; const e = T.foe('priestess', 500); tideStart(e, ETYPES.priestess);
      T.run(1.2, T.god); const lo = onWater(p.x, CFG.floorBot - 5), hi = onWater(p.x, CFG.floorTop + 5);
      if (!lo) o.push('밀물인데 아래쪽이 물 아님'); if (hi) o.push('밀물인데 위쪽도 물');
      T.run(4.5, () => { T.god(); e.atkCd = 99; }); if (G.tide) o.push('밀물이 안 끝남');
      return o;
    });
  });
  await part('whirl', async () => {
    await check('whirl', () => {
      const o = [], p = T.tg(); G.water = []; G.cur = []; const e = T.foe('priestess', 0); e.x = 700; e.atkCd = 99; whirlStart(e, ETYPES.priestess); G.whirl.x = 700; G.whirl.y = DOOR_Y;
      p.x = 520; p.y = DOOR_Y; T.run(1, () => { T.god(); e.atkCd = 99; e.state = 'idle'; e.vx = 0; e.x = 700; }); const d1 = p.x - 520; if (!(d1 > 100)) o.push('소용돌이 끌림 ' + d1.toFixed(0));
      whirlStart(e, ETYPES.priestess); G.whirl.x = 700; p.x = 520; p.face = 1; p.state = 'dodge'; p.st = 0; p.vx = 0; const x0 = p.x; for (let i = 0; i < 12; i++) { p.state = 'dodge'; p.vx = 0; updateWater(1 / 60); }
      if (Math.abs(p.x - x0) > 3) o.push('구르기 중에도 끌림 ' + (p.x - x0).toFixed(1));
      return o;
    });
  });
  await part('tidegone', async () => {
    await check('tidegone', () => {
      const o = [], p = T.tg(); const e = T.foe('priestess', 400); tideStart(e, ETYPES.priestess); whirlStart(e, ETYPES.priestess); kill(e, 1);
      if (G.tide || G.whirl) o.push('보스가 죽어도 밀물 · 소용돌이 남음');
      tideStart(e, ETYPES.priestess); waterRoom(G.room); if (G.tide) o.push('방 바꿔도 밀물 남음'); return o;
    });
  });

  await part('story', async () => {
    await check('story', () => {
      const o = []; for (const c of ['aren', 'mujin', 'serin']) { useSlot(T.idx(c)); const s = slot(); s.sto = s.sto.filter(k => !k.startsWith('temple')); s.dg.lava.n.c = 1;
        TOWN.dg = T.TI(); TOWN.diff = 0; newGame(); if (!TALK || !s.sto.includes('temple_in')) o.push(c + ' 신전 이야기 안 뜸'); TALK = null;
        const L = storyLines(s, 'temple_boss'); if (!L || !L.length) o.push(c + ' 보스 이야기 없음'); }
      if (!STORY_KEYS.includes('temple_in') || !STORY_KEYS.includes('temple_boss')) o.push('STORY_KEYS');
      return o;
    });
  });
  await part('book', async () => {
    await check('book', () => { const o = [], row = BOOK.find(r => r.d === 'temple' && !r.rift);
      if (!row || row.t.length !== 6) o.push('도감 신전 줄'); else for (const k of row.t) { if (!BOOK_TXT[k]) o.push('BOOK_TXT ' + k); if (!ETIPS[k]) o.push('ETIPS ' + k); } return o; });
  });
  await part('set', async () => {
    await check('set', () => {
      const o = []; if (!SETS.tide || SETS.tide.dg !== 'temple' || !SETS.tide.b6) return ['SETS.tide 없음'];
      const p = T.tg(); G.cur = []; T.pool(0, 1500); p.x = 600; const s = slot(); s.eq = {};
      GSLOTS.slice(0, 6).forEach((k, i) => { s.eq[k] = { k, b: 1, o: [], set: 'tide', r: 4, lv: 26 }; }); G.gs = gearStats(s);
      if (setN('tide') !== 6) o.push('세트 개수 ' + setN('tide'));
      if (waterK(p) !== 1) o.push('4세트인데 물에서 느려짐'); if (tideHurtK(p) !== .8) o.push('4세트 물 위 받는 피해 ' + tideHurtK(p));
      const e = T.foe('gob', -60); e.state = 'idle'; e.atkCd = 99; const h = e.hp; p.face = 1; startDodge(); T.run(.5, () => { e.atkCd = 99; });
      if (!(e.hp < h)) o.push('6세트 구르기 물결이 안 맞힘');
      return o;
    });
  });
  await part('ach', async () => {
    await check('ach', () => { const o = [], a = ACH.find(a => a.id === 'dg_temple'); if (!a) return ['업적 없음'];
      useSlot(T.idx('aren')); slot().dg.temple.n.c = 1; delete SAVE.ach.dg_temple; achCheck(); if (!SAVE.ach.dg_temple) o.push('신전 깨도 업적 안 줌'); return o; });
  });
  await part('music', async () => {
    await check('music', () => { const o = []; T.tg(); G.room = G.rooms[0]; if (sceneSong() !== 'temple') o.push('음악 ' + sceneSong()); return o; });
  });

  // 오래 돌리기: 신전 보통(아렌 · 심해 세트) · 지옥(세린)을 방마다 마구 누르기 (FUZZN=방마다 누를 횟수, 기본 45)
  await part('fuzz', async () => {
    const N = +(process.env.FUZZN || 45), keys = ['KeyZ', 'KeyZ', 'KeyX', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyC', 'Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyQ'];
    for (const [ch, diff, set] of [['aren', 0, 'tide'], ['serin', 2, '']]) {
      await ev(([ch, diff, set]) => {
        useSlot(T.idx(ch)); const s = slot(); s.lv = 34; s.scr = {}; s.eq = {}; s.dg.lava.n.c = 1;
        for (const k of ['wpn', 'head', 'body', 'feet', 'glove', 'belt']) { const g = makeGear(28, 4, ch, k); if (set) g.set = set; s.eq[k] = g; }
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
      const info = await ev(() => ({ ...RF, tide: !!G.tide, whirl: !!G.whirl }));
      console.log(ch, diff, 'rooms', rooms, JSON.stringify(info));
      if (info.stuck.length) fail(ch + ' stuck ' + info.stuck.join('|')); if (info.nan.length) fail(ch + ' NaN ' + info.nan.join('|')); if (info.pnan) fail(ch + ' 주인공 NaN');
      if (rooms < 5) fail(ch + ' 방을 다 못 돎 ' + rooms);
      await ev(() => { goTown && goTown(); }); await pg.reload(); await W(500); await pg.click('#game', { position: { x: 5, y: 5 } });
      await setupT();
    }
  });
  await part('shots', async () => {
    const shot = async (n, f) => { await ev(f); await W(120); await pg.screenshot({ path: OUT + n + '.png' }); };
    await shot('1_water', () => { const p = T.tg(); TALK = null; enterRoom(G.rooms.find(r => r.id === 't5') || G.rooms[1]); G.trans = 0; G.enemies = []; p.x = 700; G.cam = 300; T.foe('fishman', 120); T.foe('jelly', 260, -30); const s = T.foe('shark', -200); s.state = 'prep'; s.st = 0; T.foe('crab', 300, 30); T.foe('coralgolem', -320); T.run(.15); });
    await shot('2_shock', () => { const q = G.water[0]; q.shockT = 1; q.hitP = true; q.hitE = new Set(G.enemies); q.sdmg = 1; G.p.x = (q.x0 + q.x1) / 2; T.run(.05); });
    await shot('3_tide', () => { const p = T.tg(); const e = T.foe('priestess', 300); e.atkCd = 99; tideStart(e, ETYPES.priestess); T.run(1.5, () => { T.god(); e.atkCd = 99; }); });
    await shot('4_whirl', () => { G.tide = null; const e = G.enemies[0]; whirlStart(e, ETYPES.priestess); T.run(.8, () => { T.god(); e.atkCd = 99; }); });
    await shot('5_geyser', () => { G.whirl = null; const e = G.enemies[0]; geyserMarch(e, ETYPES.priestess); T.run(.5, () => { T.god(); e.atkCd = 99; }); });
    await shot('6_town', () => { goTown(); TALK = null; useSlot(T.idx('aren')); slot().dg.lava.n.c = 1; TOWN.tab = DG_TAB; TOWN.idx = T.TI(); TOWN.dg = T.TI(); });
  });

  // PARTS_MORE

  await b.close(); try { fs.unlinkSync('/home/user/dungeon-breaker/_fuzz.html'); } catch (e) {}
  console.log('ERRORS', JSON.stringify(errs));
})();
