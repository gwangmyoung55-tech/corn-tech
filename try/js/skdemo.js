// 던전 브레이커 — 스킬 시범: 진짜 게임을 작은 창에서 따로 돌려 보여 줘요 (수련장 trainui.js)
// 저장 · 소리 · 기록은 건드리지 않아요: demoWrap 안에서는 저장 사본(D.save)과 따로 만든 판(D.g)만 써요
let DEMO = false, SKD = null;
const SKDC = { w: 510, h: 174, y: 252, px: 300, py: 392, cv: document.createElement('canvas') };   // 잘라 낼 자리 (논리 좌표)
SKDC.cv.width = SKDC.w * SC; SKDC.cv.height = SKDC.h * SC;
function demoWrap(D, fn) {
  const o = { SAVE, G, scene, DUNGEON, DIFF, SK, MOVES, RW, JOB_TRY, paused, TALK, sel, CUR_E, runReq, SHX, SHY, DAILY_NEXT, TOWER_FROM }, P = { ...CFG.player }, pr = [...pressed], ks = [...keys];
  DEMO = true; pressed.clear(); keys.clear(); SAVE = D.save; G = D.g; scene = 'game'; paused = false; TALK = null; runReq = 0; SHX = SHY = 0; DAILY_NEXT = null; CUR_E = null; JOB_TRY = '';
  if (D.st) ({ DUNGEON, DIFF, SK, MOVES, RW } = D.st); if (D.pl) Object.assign(CFG.player, D.pl);
  try { fn(); D.g = G; D.st = { DUNGEON, DIFF, SK, MOVES, RW }; D.pl = { ...CFG.player }; }
  finally {
    ({ SAVE, G, scene, DUNGEON, DIFF, SK, MOVES, RW, JOB_TRY, paused, TALK, sel, CUR_E, runReq, SHX, SHY, DAILY_NEXT, TOWER_FROM } = o);
    for (const k in CFG.player) if (!(k in P)) delete CFG.player[k]; Object.assign(CFG.player, P);
    pressed.clear(); pr.forEach(k => pressed.add(k)); keys.clear(); ks.forEach(k => keys.add(k)); DEMO = false;
  }
}
function demoStart(id, job = slot().job) {
  const s = slot(), own = origKey(CH, id), D = SKD = { id, sig: demoSig(id, job), key: own || 'A', t: 0, hit: false, last: performance.now(), acc: 0, bad: false, g: null, save: { ...SAVE, slots: SAVE.slots.map((q, i) => i === SAVE.cur ? JSON.parse(JSON.stringify(q)) : q), stats: { ...SAVE.stats }, daily: null } };
  const q = D.save.slots[SAVE.cur]; q.job = job; q.skl[id] = q.skl[id] || { lv: 1, pc: 0 }; q.load = { ...CH.keys }; if (!own) q.load.A = id;
  demoWrap(D, () => {
    newGame(JOB_DG.dojo); TALK = null; G.tut = null; G.trans = null; G.dojoT = -1e9; const p = G.p; p.x = SKDC.px; p.y = SKDC.py; p.face = 1; p.mp = CFG.player.mp;
    G.enemies = [[78, 0], [165, -20], [250, 14]].map(([x, y]) => { const e = makeEnemy('dummy', p.x + x, p.y + y); e.hp = e.maxHp = 1e8; e.state = 'idle'; return e; });
  });
}
const demoSig = (id, job = slot().job) => { const s = slot(), q = s.skl[id]; return [CH.id, id, job, s.lv, q ? q.lv : 0].join('/'); };
// 한 프레임: 정해진 때에 스킬 키를 눌러요. 박자 스킬은 박자에, 다시 누르는 스킬은 잠깐 연달아
function demoStep(D) {
  const p = G.p, m = p.move && MOVES[p.move], K = D.key, mv = MOVES[D.id]; D.t += STEP; D.n = (D.n || 0) + 1;
  if (D.t > .5 && D.t < 1.7) { keys.add(K); if (D.n % 18 === 0 && (!mv.beat || !D.hit)) { pressed.add(K); } } else keys.delete(K);
  if (p.move === D.id) D.hit = true;
  if (m && m.beat && m.acts.some(a => a[0] - p.mt > .03 && a[0] - p.mt < .1)) pressed.add(K);
  if (m && m.parry && !p.parried && p.mt > .16) hurtPlayer(10, -1);   // 받아치기는 한 대 맞아 봐요
  if (G.traps.length && D.t > 1.2) for (const e of G.enemies) e.x -= 70 * STEP;   // 덫 · 지뢰는 밟아 줘야 해요
  if (D.t > 1.5 && D.t < 4.2 && !D.dmg && p.state !== 'hurt') { D.buff = true; }   // 강화 · 분신 기술: 이어서 때려야 효과가 보여요
  if (D.buff && D.t < 4.2 && D.n % 12 === 0) pressed.add('atk');
  step(STEP); pressed.clear(); if (!D.dmg && G.enemies.some(e => e.hp < e.maxHp)) D.dmg = true;
}
// 마을 그림을 그리기 전에 불러요: 작은 판을 진행하고 SKDC.cv에 담아 둬요 (wctx를 잠깐 빌려 써요)
function demoTick(id, t, job = slot().job) {   // job: 전직 화면에서 아직 안 고른 갈래도 보여 줘요
  if (!SKD || SKD.sig !== demoSig(id, job)) { try { demoStart(id, job); } catch (e) { SKD = { sig: demoSig(id, job), bad: true }; console.warn('시범', e); } }
  const D = SKD; if (D.bad) return;
  const now = performance.now(); D.acc = Math.min(.1, D.acc + (now - D.last) / 1000); D.last = now;
  try {
    demoWrap(D, () => {
      while (D.acc >= STEP) { D.acc -= STEP; demoStep(D); }
      const cam = SKDC.px - 110; ctx = wctx; wctx.save(); wctx.setTransform(1, 0, 0, 1, 0, 0); wctx.fillStyle = '#061a19'; wctx.fillRect(0, 0, LW, LH); wctx.setTransform(SC, 0, 0, SC, 0, 0);
      drawBG(cam, t); drawWorld(cam, t); wctx.restore();
    });
    const c = SKDC.cv.getContext('2d'); c.imageSmoothingEnabled = false; c.globalAlpha = 1; c.drawImage(wcv, 0, SKDC.y * SC, SKDC.cv.width, SKDC.cv.height, 0, 0, SKDC.cv.width, SKDC.cv.height);
    const calm = D.g.p.state === 'idle' && !D.g.projs.length && !D.g.traps.length && !D.g.pz.length, end = D.t > 6.5 || D.t > (D.buff ? 4.4 : 2.6) && calm; D.endT = end ? (D.endT || 0) + 1 / 60 : 0;
    if (D.endT > .5 || D.t > 7) demoStart(id, job);
  } catch (e) { D.bad = true; console.warn('시범', e); }
}
