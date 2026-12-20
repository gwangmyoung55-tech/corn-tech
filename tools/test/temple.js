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

  // PARTS_MORE

  await b.close(); try { fs.unlinkSync('/home/user/dungeon-breaker/_fuzz.html'); } catch (e) {}
  console.log('ERRORS', JSON.stringify(errs));
})();
