// 던전 브레이커 — 걷는 마을: 거리 + 방 다섯 곳 · 문 · 말 걸기 · 창 열기
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요. (town.js의 메뉴는 TOWN.open일 때 "창"으로 떠요)
/* ───────── 장소 ───────── */
const VST_W = 3060, V_NEAR = 70, V_FADE = .25, V_TOP = CFG.floorTop + 12, V_BOT = CFG.floorBot;
// 거리의 건물: im = TOWN_IMG 번호(없으면 VSPR 새 그림), door = 그림 가운데에서 문까지
const VBLD = [
  { id: 'chief', n: '촌장 집', x: 220, door: VSPR.bld.chief.door / SC },
  { id: 'forge', n: '대장간', x: 600, im: 0, door: 78 },
  { id: 'shop', n: '잡화점', x: 980, im: 2, door: 67 },
  { id: 'inn', n: '여관', x: 1680, door: VSPR.bld.inn.door / SC },
  { id: 'dojo', n: '수련장', x: 2060, im: 1, door: 0 },
  { id: 'gate', n: '던전 문', x: 2420, door: 0 },
  { id: 'arena', n: '결투장', x: 2815, im: 4, door: 0 },   // 방이 아니라 창이 열려요 (duelui.js)
];
// 말을 걸거나 쓸 수 있는 것: folk 주민 · to 문 · win 창(탭) · act 특별한 일
const doorOf = b => ({ x: b.x + b.door, y: V_TOP, to: b.id, n: b.n, verb: '들어가기' });
const VOUT = { x: 84, y: 392, to: 'street', n: '밖으로', verb: '나가기' };
const VIL = {
  street: { n: '마을 거리', w: VST_W, things: [
    ...VBLD.filter(b => b.id !== 'gate' && b.id !== 'arena').map(doorOf),
    { x: 2815, y: V_TOP, act: 'arena', n: '결투장', verb: '들어가기' },
    { x: 2420, y: V_TOP, win: DG_TAB, n: '던전 문', verb: '던전 고르기' },
    { x: 2270, y: 362, folk: 'bau', win: DG_TAB, face: 1 },
    { x: 1440, y: V_TOP, win: QUEST_TAB, n: '의뢰판', verb: '의뢰 보기' },
    { x: MB_X, y: V_TOP, act: 'mboard', n: '문제 의뢰 게시판', verb: '문제 풀기' },
    { x: 1250, y: 372, folk: 'kong', face: 1 },
  ] },
  // top = 벽 아래 걸을 수 있는 가장 위, block = [x0, x1, y] 가구가 막는 자리(그 앞으로만 지나가요)
  forge: { n: '대장간', w: W, top: 350, block: [[620, 770, 392]], things: [VOUT, { x: 440, y: 372, folk: 'duchil', win: 0, face: 1 }] },
  shop: { n: '잡화점', w: W, top: 374, block: [[392, 700, 392]], things: [VOUT, { x: 350, y: 386, folk: 'bangul', win: 2, face: -1 }] },
  dojo: { n: '수련장', w: W, top: 350, block: [[0, 110, 384]], things: [VOUT, { x: 470, y: 404, folk: 'hanseol', act: 'dojo', face: -1 }] },
  chief: { n: '촌장 집', w: W, top: 342, block: [[720, 890, 372]], things: [VOUT, { x: 440, y: 398, folk: 'euncho', act: 'story', face: -1 }, { x: 590, y: 342, act: 'story', n: '책장', verb: '이야기 보기' }] },
  inn: { n: '여관 · 내 방', w: W, top: 356, block: [[0, 110, 396], [620, 920, 408]], things: [VOUT, { x: 265, y: 356, win: GEAR_TAB, n: '옷장', verb: '장비 보기' }, { x: 342, y: 356, act: 'mirror', n: '거울', verb: '색 바꾸기' }, { x: 415, y: 356, act: 'desk', n: '책상', verb: '기록 보기' }, { x: 556, y: 362, act: 'store', n: '창고', verb: '창고 열기' }, { x: 760, y: 408, act: 'bed', n: '침대', verb: '캐릭터 바꾸기' }] },
};
const ROOM_IDS = Object.keys(VIL).filter(k => k !== 'street');
const VT = { at: 'street', x: 1680, y: 380, face: 1, run: 0, mv: false, near: null, goal: null, fade: null, bub: null, ask: null, want: '', hint: 0, cast: null };
const vThings = () => VIL[VT.at].things;
// 이 x에서 가장 위로 갈 수 있는 y
const vTop = x => { const R = VIL[VT.at]; let y = R.top || V_TOP; for (const [a, b, q] of R.block || []) if (x > a && x < b) y = Math.max(y, q); return y; };
const thName = o => o.folk ? FOLK[o.folk].n : o.n;
/* ───────── 마을에 들어옴 (goTown 끝) ───────── */
function vPlace(at, x, y, face = 1) { Object.assign(VT, { at, x, y, face, run: 0, mv: false, near: null, goal: null }); }
// where: 'inn' 게임을 켜거나 캐릭터를 고름 · 'gate' 던전에서 돌아옴(won) · 'new' 새 캐릭터
function villageStart(where, won) {
  VT.fade = null; VT.bub = null; VT.ask = null; VT.hint = 0; VT.cast = null; VT.dawn = false; runReq = 0;
  TOWN.open = !OPT.walk;
  if (where === 'gate') { vPlace('street', 2360, 392, -1); if (OPT.walk) vSay('bau', won ? '돌아왔군! 하나 나가고, 하나 돌아왔다.' : '다친 데는 없나? 숨 좀 돌리게.'); }
  else if (where === 'new') {
    vPlace('street', 1330, 384, -1);
    if (OPT.walk && folkNew(slot(), 'kong')) { const L = folkLines(slot(), 'kong'); folkHeard(slot(), 'kong'); talkStart(L, () => { VT.hint = 9; }); }
  } else vPlace('street', 1680 + 67, 384, 1);
}
const vSay = (id, text) => { VT.bub = { id, text: storyName(text, slot().name), t: 3.4 }; };
/* ───────── 창 열고 닫기 ───────── */
function openTown(tab) {
  if (tab !== undefined && TOWN.tab !== tab) { TOWN.tab = tab; TOWN.idx = 0; TOWN.rf = null; }
  TOWN.bx = null; TOWN.st = null; TOWN.open = true; VT.goal = null; VT.run = 0; VT.mv = false; VT.ask = null; runReq = 0; TOWN.lockT = Math.max(TOWN.lockT || 0, .12); sfx('coin');
}
function closeTown() { TOWN.open = false; TOWN.rf = null; TOWN.bx = null; TOWN.st = null; VT.run = 0; runReq = 0; TOWN.lockT = .12; sfx('coin'); }
// 창에서 X · Esc: 닫기 / C: 캐릭터 고르기 (town.js · quest.js · records.js가 같이 써요)
function townBack() { if (pressed.has('char')) goSelect(); else closeTown(); }
/* ───────── 말 걸기 · 쓰기 ───────── */
function vOpenOf(o) {
  if (o.act === 'dojo') { VT.ask = { i: 0, who: 'hanseol', opts: [['스킬 수련', () => openTown(1)], ['전직', () => openTown(JOB_TAB)]] }; return; }
  if (o.act === 'story') { REC.sub = 2; openTown(REC_TAB); return; }
  if (o.act === 'mirror') { mirTown(); return; }   // mirror.js
  if (o.act === 'desk') { REC.sub = 0; openTown(REC_TAB); return; }
  if (o.act === 'store') { openTown(GEAR_TAB); stOpen(); return; }   // bag.js
  if (o.act === 'bed') { goSelect(); return; }
  if (o.act === 'arena') { duOpen(); return; }   // duelui.js
  if (o.act === 'auction') { auOpen(); return; }   // auction.js
  if (o.act === 'mboard') { QST.sub = 2; openTown(QUEST_TAB); return; }   // mboard.js
  if (o.win === QUEST_TAB && QST.sub === 2) QST.sub = 0;   // 의뢰판은 오늘의 의뢰부터
  if (o.win !== undefined) openTown(o.win);
}
function vUse(o) {
  VT.goal = null; VT.run = 0; VT.mv = false;
  if (o.to) { if (!VT.fade) { VT.fade = { t: 0, to: o.to, from: VT.at }; sfx('door'); } return; }
  if (!o.folk) { vOpenOf(o); return; }
  const s = slot(); if (Math.abs(o.x - VT.x) > 4) VT.face = Math.sign(o.x - VT.x);
  if (folkNew(s, o.folk)) { const L = folkLines(s, o.folk); folkHeard(s, o.folk); sfx('coin'); talkStart(L, () => vOpenOf(o)); return; }
  const hi = folkHi(s, o.folk);
  if (o.act || o.win === undefined) vSay(o.folk, hi);
  vOpenOf(o); if (TOWN.open) townSay(`${FOLK[o.folk].n}: ${hi}`, FOLK[o.folk].col);
}
const vDist = o => Math.hypot(o.x - VT.x, (o.y - VT.y) * .55);
function vFindNear() { let b = null, bd = V_NEAR; for (const o of vThings()) { const d = vDist(o); if (d < bd) { b = o; bd = d; } } return b; }
/* ───────── 한 걸음 (townInput이 창이 닫혀 있을 때 불러요) ───────── */
const V_MINX = 60;
// 거리의 콩이 · 바우는 주인공이 멀리 있을 때 조금씩 오가요 (가까이 오거나 부르러 가면 멈춰요)
const VWANDER = { kong: 46, bau: 26 };
function vWander(dt) {
  if (VT.at !== 'street') return;
  for (const o of VIL.street.things) {
    const r = VWANDER[o.folk]; if (!r) continue; if (o.hx === undefined) { o.hx = o.x; o.dir = -1; o.rest = 1; }
    o.mv = false; if (Math.abs(VT.x - o.x) < 240 || VT.goal || (o.rest -= dt) > 0) continue;
    o.mv = true; o.face = o.dir; o.x += o.dir * 44 * dt; if ((o.x - o.hx) * o.dir >= r) { o.x = o.hx + r * o.dir; o.dir *= -1; o.rest = 2.2; o.mv = false; }
  }
}
function villageInput(dt) {
  if (VT.bub && (VT.bub.t -= dt) <= 0) VT.bub = null;
  VT.hint = Math.max(0, VT.hint - dt);
  if (VT.fade) {   // 문: 어두워졌다 → 옮기고 → 밝아짐. 그동안 입력은 안 받아요
    const F = VT.fade; F.t += dt; VT.mv = false; runReq = 0;
    if (!F.done && F.t >= V_FADE) { F.done = true; const B = VBLD.find(b => b.id === F.from); if (F.to === 'street') vPlace('street', B.x + B.door, V_TOP + 22, 1); else vPlace(F.to, 150, 394, 1); VT.bub = null; }
    if (F.t >= V_FADE * 2) VT.fade = null;
    return;
  }
  if (VT.ask) { vAskInput(); return; }
  vWander(dt);
  if (pressed.has('menu')) { openTown(); return; }
  if (pressed.has('char')) { goSelect(); return; }
  if ((pressed.has('atk') || pressed.has('start')) && VT.near) { vUse(VT.near); return; }
  if (pressed.has('atk') && petPat()) return;   // 펫 쓰다듬기 (pet.js)
  // 걷기 · 달리기 (던전과 같은 빠르기). 눌러서 가는 중이면 그쪽으로
  let ix = axisX(), iy = axisY(); const P = CFG.player, w = VIL[VT.at].w;
  if (ix || iy) VT.goal = null;
  if (runReq) { VT.run = runReq; runReq = 0; }
  if (VT.goal) {
    const g = VT.goal, dx = g.x - VT.x, dy = g.y - VT.y;
    if (g.o ? vDist(g.o) < V_NEAR * .8 && Math.abs(dx) < 56 : Math.abs(dx) < 6 && Math.abs(dy) < 6) { VT.goal = null; VT.mv = false; if (g.o) { VT.near = g.o; vUse(g.o); } return; }
    ix = Math.abs(dx) > 5 ? Math.sign(dx) : 0; iy = Math.abs(dy) > 4 ? Math.sign(dy) : 0; VT.run = ix && Math.abs(dx) > 160 ? ix : 0;
  } else if (VT.run && ix !== VT.run) VT.run = 0;
  VT.mv = !!(ix || iy); if (ix) VT.face = ix;
  VT.x = clamp(VT.x + ix * P.speed * (VT.run ? P.runMul : 1) * dt, V_MINX, w - V_MINX);
  VT.y = clamp(VT.y + iy * P.depthSpeed * dt, vTop(VT.x), V_BOT);
  if (VT.at !== 'street' && ix < 0 && VT.x <= V_MINX) { vUse(VOUT); return; }   // 방 왼쪽 끝으로 걸어 나가기
  VT.near = vFindNear();
}
/* ───────── 누르기 (마우스 · 손가락): 주민 · 문이면 걸어가서 쓰고, 바닥이면 거기로 ───────── */
const vCam = () => Math.round(clamp(VT.x - W / 2, 0, VIL[VT.at].w - W));
const VMB = { x: 16, y: 496, w: 112, h: 32 };   // 왼쪽 아래 "메뉴" · 창에서는 "닫기"
const vHit = (b, x, y) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h;
function villageClick(lx, ly) {
  if (VT.fade || TOWN.lockT > 0) return;
  if (VT.ask) { VT.ask.opts.forEach((o, i) => { if (vHit(vAskBox(i), lx, ly)) { VT.ask = null; o[1](); } }); return; }
  if (vHit(VMB, lx, ly)) { openTown(); return; }
  const x = lx + vCam();
  let hit = null, hd = 1e9;
  for (const o of vThings()) { const h = o.folk ? FOLK[o.folk].look.h : 120, d = Math.abs(o.x - x); if (d < (o.folk ? 34 : 48) && ly > o.y - h - 10 && ly < o.y + 16 && d < hd) { hit = o; hd = d; } }
  if (!hit && petAt(x, ly)) { petPat(); return; }
  if (hit) VT.goal = { x: hit.x, y: Math.min(V_BOT, hit.y + 10), o: hit };
  else if (ly > (VIL[VT.at].top || V_TOP) - 20) VT.goal = { x: clamp(x, V_MINX + 4, VIL[VT.at].w - V_MINX), y: clamp(ly, vTop(x), V_BOT), o: null };
}
/* 한설: 수련 / 전직 고르기 */
const vAskBox = i => ({ x: W / 2 - 190 + i * 200, y: 226, w: 180, h: 54 });
function vAskInput() {
  const A = VT.ask, n = A.opts.length;
  if (pressed.has('left') || pressed.has('up')) { A.i = (A.i + n - 1) % n; sfx('coin'); }
  if (pressed.has('right') || pressed.has('down')) { A.i = (A.i + 1) % n; sfx('coin'); }
  if (pressed.has('atk') || pressed.has('start')) { VT.ask = null; A.opts[A.i][1](); }
  else if (pressed.has('jump') || pressed.has('pause') || pressed.has('menu') || pressed.has('dodge')) VT.ask = null;
}
/* ───────── 그리기: 도트 화면 (바탕 · 건물 · 사람) ─────────
   그림은 tools/art/build_village.py가 img/village.png 한 장에 모아 둬요. 좌표는 VSPR (village_data.js) */
const VIMG = { all: bgImg('village'), far: bgImg('vil_far'), floor: bgImg('vil_floor'), faces: bgImg('village_faces'), mem: bgImg('memory'), memf: bgImg('memory_faces'), void: bgImg('void'), voidf: bgImg('void_faces'), snow: Object.assign(new Image(), { src: 'img/end_snow.jpg' }) };
for (const r of ROOM_IDS) VIMG[r] = bgImg('vil_room_' + r);
// 한 조각 그리기: (x, y) = 발밑 기준점
function vSpr(name, x, y, face = 1, a = 1, D = VSPR, im = VIMG.all) {
  const f = D.s[name]; if (!f || !imOk(im)) return; const [sx, sy, w, h, ax, ay] = f;
  x = Math.round(x * SC) / SC; y = Math.round(y * SC) / SC; if (x < -w / SC - 10 || x > W + w / SC + 10) return;
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha *= a; ctx.translate(x, y); if (face < 0) ctx.scale(-1, 1); ctx.drawImage(im, sx, sy, w, h, -ax / SC, -ay / SC, w / SC, h / SC); ctx.restore();
}
// 때마다 달라지는 마을 빛 (9 보통 끝: 아물었지만 조금 흐려요 · 10 진짜 끝: 아침 햇살과 「하람」). broken: 3장, 봉인이 풀려 갈라진 마을
const villageMood = s => s >= 10 ? { veil: '', lamp: .35, morning: true } : s >= 9 ? { veil: 'rgba(150,160,190,.16)', lamp: .8 } : s >= 7 ? { veil: 'rgba(84,30,130,.2)', lamp: .75, broken: true } : s >= 6 ? { veil: 'rgba(150,160,190,.13)', lamp: .7 } : { veil: '', lamp: 1 };
const vGlow = (x, y, r, a, c = '255,190,90') => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
// 건물 그림 자리: im이 있으면 옛 마을 그림(대장간 · 잡화점 · 수련장), 없으면 새 그림 조각
function vBldRect(b) {
  if (b.im === undefined) { const [, , w, h, ax, ay] = VSPR.s[b.id]; return { x: b.x - ax / SC, y: V_TOP + 4 - ay / SC, w: w / SC, h: h / SC }; }
  const im = TOWN_IMG[b.im], w = im.naturalWidth / SC, h = im.naturalHeight / SC; return { x: b.x - w / 2, y: V_TOP + 4 - h, w, h };
}
// 가로로 이어 붙이기 (한 장 걸러 뒤집어 이음매를 숨겨요)
function vTile(im, off, y) {
  if (!imOk(im)) return; const w = im.naturalWidth / SC, h = im.naturalHeight / SC;
  for (let i = Math.floor(off / w); i * w - off < W; i++) { const x = Math.round((i * w - off) * SC) / SC; ctx.save(); if (i & 1) { ctx.translate(x + w, 0); ctx.scale(-1, 1); } else ctx.translate(x, 0); ctx.drawImage(im, 0, y, w, h); ctx.restore(); }
}
const VLAMP = [410, 790, 1150, 1545, 1870, 2222, 2610], VLAMP_OFF = [790, 1870];   // 3장엔 몇 개가 꺼지고 하나는 쓰러져요
function drawStreet(t, cam) {
  const M = villageMood(VT.mood || folkStage(slot()));   // mood: 엔딩 장면이 정한 때 (ending.js)
  ctx.save(); ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#1b2240'; ctx.fillRect(-OX, 0, W + 2 * OX, H); vTile(VIMG.far, cam * .12, 0);
  ctx.fillStyle = '#3b3a38'; ctx.fillRect(-OX, 324, W + 2 * OX, H); vTile(VIMG.floor, cam, 312);
  const sg = ctx.createLinearGradient(0, 312, 0, H); sg.addColorStop(0, 'rgba(14,18,48,.5)'); sg.addColorStop(.35, 'rgba(14,18,48,.26)'); sg.addColorStop(1, 'rgba(14,18,48,.42)'); ctx.fillStyle = sg; ctx.fillRect(-OX, 312, W + 2 * OX, H - 312);
  // 광장: 울타리 · 우물 · 느티나무 · 긴 의자 · 의뢰판
  for (const x of [1105, 1235, 1365, 1495]) vSpr(M.broken && x === 1235 ? 'fence_down' : 'fence', x - cam, 320);
  for (const [x, r] of [[1205, 40], [1340, 80], [1440, 44]]) ell(x - cam, V_TOP + 2, r, 8, 'rgba(0,0,0,.35)');
  vSpr('well', 1205 - cam, V_TOP + 3); vSpr(M.morning && VSPR.s.elm_bloom ? 'elm_bloom' : 'elm', 1340 - cam, V_TOP + 4); if (M.morning) elmName(1340 - cam, t); mbBoard(MB_X - cam); vSpr('bench', 1285 - cam, V_TOP + 7); vSpr('board', 1440 - cam, V_TOP + 4);
  for (const b of VBLD) {
    const r = vBldRect(b), x = Math.round((r.x - cam) * SC) / SC; if (!r.w || x > W || x + r.w < 0) continue;
    ell(b.x - cam, V_TOP + 2, r.w * .47, 9, 'rgba(0,0,0,.35)'); if (b.im === undefined) vSpr(b.id, b.x - cam, V_TOP + 4); else ctx.drawImage(TOWN_IMG[b.im], x, r.y, r.w, r.h);
  }
  if (M.broken) { vSpr('crack1', 740 - cam, 440); vSpr('crack2', 1130 - cam, 408); vSpr('crack1', 1660 - cam, 462, -1); vSpr('crack2', 2080 - cam, 430, -1); vSpr('rock', 1530 - cam, 116 + Math.sin(t * 1.3) * 6, 1); vSpr('rock', 790 - cam, 120 + Math.sin(t * 1.1 + 2) * 7, -1, .8); vGlow(740 - cam, 420, 120, .16 + .06 * Math.sin(t * 2), '150,80,255'); vGlow(1660 - cam, 442, 120, .16 + .06 * Math.sin(t * 2 + 1), '150,80,255'); }
  // 가로등
  for (const lx of VLAMP) {
    const x = lx - cam; if (x < -110 || x > W + 110) continue; if (M.broken && lx === 1545) { vSpr('lamp_down', x, V_TOP + 20); continue; }
    const off = M.broken && VLAMP_OFF.includes(lx); vSpr(off ? 'lamp_off' : 'lamp', x, V_TOP + 6); if (off) continue;
    const f = (.85 + .15 * Math.sin(t * 7 + lx)) * M.lamp; vGlow(x + 12, V_TOP - 86, 84, .34 * f); vGlow(x + 12, 338, 80, .13 * f);
  }
  if (M.veil && !VT.dawn) { ctx.fillStyle = M.veil; ctx.fillRect(-OX, 0, W + 2 * OX, H); }
  if (M.morning) { const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, 'rgba(255,214,130,.34)'); g.addColorStop(.6, 'rgba(255,190,140,.16)'); g.addColorStop(1, 'rgba(255,240,200,.1)'); ctx.fillStyle = g; ctx.fillRect(-OX, 0, W + 2 * OX, H); }
  if (VT.dawn) { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(110,120,200,.25)'); g.addColorStop(.6, 'rgba(255,180,140,.34)'); g.addColorStop(1, 'rgba(255,190,150,.14)'); ctx.fillStyle = g; ctx.fillRect(-OX, 0, W + 2 * OX, H); }   // 무진이 떠난 새벽
  ctx.restore();
}
// 진짜 끝 뒤: 느티나무의 닳은 자리에 새긴 「하람」과 발치의 꽃
function elmName(x, t) {
  rr(x - 15, 252, 30, 17, 3, '#e8c890'); ctx.textAlign = 'center'; ctx.font = `bold 14px ${FONT}`; ctx.fillStyle = '#5a3416'; ctx.fillText('하람', x, 265);
  for (let i = 0; i < 7; i++) { const fx = x - 54 + i * 18, fy = V_TOP + 4 + (i % 2) * 5; rr(fx, fy - 8, 2, 9, 1, '#4a8a3a'); circ(fx + 1, fy - 10 + Math.sin(t * 1.6 + i) * .8, 4, ['#ff9ac0', '#ffe07a', '#ffffff'][i % 3]); circ(fx + 1, fy - 10, 1.5, '#ffb03a'); }
}
/* 방: 그림 한 장 + 흔들리는 불빛 [x, y, 크기, 세기] */
const VLIGHT = { forge: [[360, 92, 150, .22], [852, 92, 150, .22], [535, 262, 230, .34, '255,140,50']], shop: [[370, 138, 170, .2], [850, 138, 150, .2]], dojo: [[277, 128, 190, .2]], chief: [[360, 90, 170, .2], [850, 90, 150, .2], [805, 168, 60, .16, '255,140,50']], inn: [[451, 252, 90, .3]] };
function drawRoom(id, t) {
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#2a1f18'; ctx.fillRect(-OX, 0, W + 2 * OX, H); if (imOk(VIMG[id])) ctx.drawImage(VIMG[id], 0, 0, W, H);
  VLIGHT[id].forEach(([x, y, r, a, c], i) => vGlow(x, y, r, a * (.8 + .2 * Math.sin(t * (6 + i) + i * 2)), c));
  if (id === 'shop' && aucOn()) auBoard(t);   // auction.js
  if (id === 'inn') { mirWall(342, 192); boxIcon(STCHEST, 556, 362, 4); const s = slot(); VSOUV.forEach(([d], i) => { if (souvHas(s, d)) vSpr('sv_' + d, 528 + i * 34, 194); }); }
  if ([7, 8].includes(folkStage(slot())) && !VT.mood) { ctx.fillStyle = 'rgba(70,40,110,.14)'; ctx.fillRect(-OX, 0, W + 2 * OX, H); }
  ctx.restore();
}
// 기념품: 보스를 처음 쓰러뜨린 던전마다 선반에 하나씩 (따로 저장하지 않아요)
const VSOUV = [['forest', '대장의 뿔피리'], ['mine', '따뜻한 돌'], ['fort', '금 간 투구'], ['ice', '안 녹는 얼음'], ['lava', '꺼진 불씨'], ['temple', '금 간 진주'], ['spire', '부러진 바람개비']];
const souvHas = (sl, d) => DIFFS.some(f => dgRec(sl, d, f.id).c > 0);
// 지금 누가 말하는 중인지 (대화창 · 말풍선) → 말하는 동작
const vTalking = id => TALK ? !!TALK.lines[TALK.i] && TALK.lines[TALK.i].who === id : !!VT.bub && VT.bub.id === id;
/* 이야기 장면에 서는 사람들: { who: 주민 id 또는 캐릭터, x, y, face } — 대화가 끝나면 비워요 */
function vCast(q, cam, t) {
  if (q.who === 'spirit') { drawSpirit(q.x - cam, q.y + Math.sin(t * 2) * 6, 1, t); return; }
  ell(q.x - cam, q.y, 22, 5, 'rgba(0,0,0,.4)');
  if (FOLK[q.who]) { drawFolk(q.who, q.x - cam, q.y, q.face, t); return; }
  if (imgReady(q.who)) drawHeroSprite(q.who, ['idle', Math.floor(t * 5 + q.x) % SHEETS[q.who].idle.length], q.x - cam, q.y, q.face, 1, false);
}
// 숲의 정령: 작은 빛 (주인공 어깨 위 · 대화창 얼굴)
function drawSpirit(x, y, k, t) {
  vGlow(x, y, 46 * k, .5, '150,255,190'); circ(x, y, 9 * k, '#d8ffe6'); circ(x - 2 * k, y - 2 * k, 5 * k, '#ffffff');
  for (const s of [-1, 1]) poly('#8fe8a8', [[x + s * 7 * k, y], [x + s * (20 + Math.sin(t * 9) * 2) * k, y - 12 * k], [x + s * 15 * k, y + 2 * k]]);
  for (const s of [-1, 1]) rr(x + s * 3.4 * k - k, y - k, 2 * k, 3.6 * k, k, '#2f6a4a');
}
function drawVillage(t) {
  const cam = vCam(), st = VT.at === 'street';
  if (st) drawStreet(t, cam); else drawRoom(VT.at, t);
  // 가까운 것 발밑 빛 고리
  const o = VT.near; if (o && !VT.fade) { ctx.save(); ctx.globalAlpha = .55 + .25 * Math.sin(t * 5); ctx.strokeStyle = o.folk ? FOLK[o.folk].col : '#ffe07a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(o.x - cam, o.y + 2, o.folk ? 30 : 38, 9, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
  if (VT.goal && !VT.goal.o) { ctx.save(); ctx.globalAlpha = .5; ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(VT.goal.x - cam, VT.goal.y, 12 + 3 * Math.sin(t * 8), 4, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
  // 사람: 발 높이 순서로
  const L = TALK && VT.cast ? VT.cast.map(q => ({ y: q.y, f: () => vCast(q, cam, t) })) : vThings().filter(q => q.folk).map(q => ({ y: q.y, f: () => { ell(q.x - cam, q.y, 20, 5, 'rgba(0,0,0,.4)'); drawFolk(q.folk, q.x - cam, q.y, Math.abs(VT.x - q.x) < 190 && Math.abs(VT.x - q.x) > 4 ? Math.sign(VT.x - q.x) : q.face, t, q.mv); } }));
  L.push({ y: VT.y, f: () => { ell(VT.x - cam, VT.y, 26, 6, 'rgba(0,0,0,.4)'); const f = jobFrame(heroFrame({ state: VT.mv ? 'walk' : 'idle', running: VT.run }, t)); decoWorld('vil', slot(), f, VT.x - cam, VT.y, VT.face, 1, { wx: VT.x, wy: VT.y }); if (imgReady(CH.id)) drawHeroSprite(CH.id, f, VT.x - cam, VT.y, VT.face, 1, false, null, 0, 1, dyeOf(slot())); } });
  petVillage(cam, t);   // 펫은 사람들 뒤에 (pet.js)
  L.sort((a, b) => a.y - b.y).forEach(q => q.f());
}
/* ───────── 그리기: 글자 (선명한 화면) ───────── */
function vBtn(b, txt, col = '#ffe9c4') { rr(b.x, b.y, b.w, b.h, 9, 'rgba(8,20,16,.82)'); ctx.strokeStyle = 'rgba(255,233,196,.45)'; ctx.lineWidth = 1.5; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(b.x + .5, b.y + .5, b.w - 1, b.h - 1, 9); else ctx.rect(b.x, b.y, b.w, b.h); ctx.stroke(); ctx.textAlign = 'center'; ctx.font = `bold 14px ${FONT}`; ctx.fillStyle = col; ctx.fillText(txt, b.x + b.w / 2, b.y + b.h / 2 + 5); }
const drawTownClose = () => vBtn(VMB, 'X 닫기');
function vBubble(x, y, text, col) {
  ctx.font = `bold 14px ${FONT}`; const w = ctx.measureText(text).width + 24, bx = clamp(x - w / 2, 8, W - w - 8);
  rr(bx, y - 34, w, 30, 9, 'rgba(250,246,232,.96)'); poly('rgba(250,246,232,.96)', [[clamp(x - 7, bx + 8, bx + w - 22), y - 5], [clamp(x + 7, bx + 22, bx + w - 8), y - 5], [x, y + 5]]);
  ctx.textAlign = 'center'; ctx.fillStyle = '#2a1f18'; ctx.fillText(text, bx + w / 2, y - 14);
}
function drawVillageUI(t) {
  const s = slot(), cam = vCam(), st = VT.at === 'street', out = (txt, x, y, c) => { ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.strokeText(txt, x, y); ctx.fillStyle = c; ctx.fillText(txt, x, y); };
  // 간판
  if (st) for (const b of VBLD) {
    const r = vBldRect(b); if (!r.w || Math.abs(b.x - cam - W / 2) > W / 2 + 200) continue;
    const S = b.im === undefined ? VSPR.bld[b.id].sign : null, [sx, sy, sw] = S || TOWN_SIGN[b.im], fs = Math.min(17, sw / SC / b.n.length);
    ctx.textAlign = 'center'; ctx.font = `bold ${fs}px ${FONT}`; out(b.n, S ? b.x - cam + sx / SC : r.x - cam + sx / SC, (S ? V_TOP + 4 : r.y) + sy / SC + fs * .36, '#ffe9c4');
  }
  petTag(cam); villagePlate(cam);   // 펫 이름 (pet.js) · 내 이름표 (deco.js)
  // 주민 이름 · 새 말 표시
  if (!(TALK && VT.cast)) for (const q of vThings()) if (q.folk) {
    const F = FOLK[q.folk], x = q.x - cam, y = q.y - F.look.h - 12; if (x < -40 || x > W + 40) continue;
    if (VT.bub && VT.bub.id === q.folk) { vBubble(x, y, VT.bub.text); continue; }
    if (folkNew(s, q.folk)) { const by = y - 8 + Math.sin(t * 4) * 3; circ(x, by - 6, 12, '#ffcf3a'); ctx.textAlign = 'center'; ctx.font = `bold 18px ${FONT}`; ctx.fillStyle = '#3a2408'; ctx.fillText('!', x, by); }
    else { ctx.textAlign = 'center'; ctx.font = `bold 13px ${FONT}`; out(F.n, x, y, F.col); }
  }
  // 안 연 상자가 있으면 옷장 위에 「!」 (box.js)
  if (!TALK && boxCount(s)) for (const q of vThings()) if (q.win === GEAR_TAB) { const x = q.x - cam, y = 190 + Math.sin(t * 4) * 3; circ(x, y - 6, 12, '#ffcf3a'); ctx.textAlign = 'center'; ctx.font = `bold 18px ${FONT}`; ctx.fillStyle = '#3a2408'; ctx.fillText('!', x, y); }
  // 위쪽: 이름 · 레벨 · 골드 · 지금 있는 곳
  ctx.textAlign = 'left'; bigText(heroName(), 24, 40, 24, '#fff1dc'); const nw = ctx.measureText(heroName()).width;
  ctx.font = `bold 14px ${FONT}`; out(`Lv${s.lv}  ${jobName()}`, 36 + nw, 40, '#ffd84a'); ctx.font = `bold 13px ${FONT}`; out(VIL[VT.at].n, 25, 62, '#cfe0d8');
  ctx.textAlign = 'right'; bigText(`${s.gold.toLocaleString()} G`, W - 24, 62, 22, '#ffd84a');
  // 할 일 안내
  const o = VT.near, tch = touchUI(), key = tch ? '' : 'Z  ';
  if (o && !VT.fade && !VT.ask && !TALK) {
    const txt = `${key}${o.folk ? '말 걸기' : o.verb}`, nm = thName(o); ctx.font = `bold 15px ${FONT}`; const w = Math.max(ctx.measureText(`${nm}  ${txt}`).width + 34, 150), x = clamp(o.x - cam, w / 2 + 8, W - w / 2 - 8), y = Math.min(Math.max(o.y, VT.y) + 14, 458);
    rr(x - w / 2, y, w, 30, 9, 'rgba(8,20,16,.88)'); ctx.textAlign = 'left'; ctx.fillStyle = o.folk ? FOLK[o.folk].col : '#ffe07a'; const tw = ctx.measureText(`${nm}  `).width, all = ctx.measureText(`${nm}  ${txt}`).width; ctx.fillText(nm, x - all / 2, y + 20); ctx.fillStyle = '#fff1dc'; ctx.fillText(txt, x - all / 2 + tw, y + 20);
  }
  if (!tch) { vBtn(VMB, 'M 빠른 메뉴'); ctx.textAlign = 'center'; ctx.font = `bold 13px ${FONT}`; out('방향키 걷기 (두 번 누르면 달리기)   ·   Z / Enter 말 걸기 · 들어가기   ·   I 가방   ·   M 빠른 메뉴   ·   O 설정', W / 2 + 60, 516, '#cfe0d8'); }
  if (VT.hint > 0) { ctx.save(); ctx.globalAlpha = clamp(VT.hint, 0, 1); ctx.textAlign = 'center'; bigText('오른쪽 끝 던전 문으로 가 보세요  ▶', W / 2, 128, 20, '#ffe07a', '#2a1608'); ctx.font = `bold 14px ${FONT}`; out(tch ? '「메뉴」 버튼을 누르면 걷지 않고도 모든 창을 열 수 있어요' : 'M 키를 누르면 걷지 않고도 모든 창을 열 수 있어요', W / 2, 152, '#fff1dc'); ctx.restore(); }
  else if (TOWN.msgT > 0) { ctx.save(); ctx.globalAlpha = clamp(TOWN.msgT * 2, 0, 1); ctx.textAlign = 'center'; bigText(TOWN.msg, W / 2, 128, 19, TOWN.msgC, '#06201a'); ctx.restore(); }
  if (VT.ask) {
    ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(-OX, 0, W + 2 * OX, H); rr(W / 2 - 215, 160, 430, 140, 14, 'rgba(8,16,22,.95)');
    ctx.textAlign = 'center'; ctx.font = `bold 17px ${FONT}`; ctx.fillStyle = FOLK[VT.ask.who].col; ctx.fillText(`${FOLK[VT.ask.who].n}: 무엇을 하겠느냐?`, W / 2, 198);
    VT.ask.opts.forEach((q, i) => { const b = vAskBox(i), on = i === VT.ask.i; rr(b.x, b.y, b.w, b.h, 10, on ? 'rgba(60,100,130,.95)' : 'rgba(24,36,44,.95)'); if (on) { ctx.strokeStyle = '#9fd3ff'; ctx.lineWidth = 2; ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2); } ctx.font = `bold 18px ${FONT}`; ctx.fillStyle = on ? '#ffffff' : '#a8b8c4'; ctx.fillText(q[0], b.x + b.w / 2, b.y + 34); });
  }
  if (VT.fade) { const k = VT.fade.t / V_FADE; ctx.fillStyle = `rgba(0,0,0,${clamp(k < 1 ? k : 2 - k, 0, 1)})`; ctx.fillRect(-OX, 0, W + 2 * OX, H); }
}
