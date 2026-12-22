// 던전 브레이커 — 걷는 마을: 거리 + 방 다섯 곳 · 문 · 말 걸기 · 창 열기
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요. (town.js의 메뉴는 TOWN.open일 때 "창"으로 떠요)
/* ───────── 장소 ───────── */
const VST_W = 2600, V_NEAR = 70, V_FADE = .25, V_TOP = CFG.floorTop + 12, V_BOT = CFG.floorBot;
// 거리의 건물: im = TOWN_IMG 번호, door = 그림 가운데에서 문까지, tint = 임시로 빌려 쓰는 건물 색
const VBLD = [
  { id: 'chief', n: '촌장 집', x: 220, im: 1, door: 0, tint: '#e0a8c8' },
  { id: 'forge', n: '대장간', x: 600, im: 0, door: 78 },
  { id: 'shop', n: '잡화점', x: 980, im: 2, door: 67 },
  { id: 'inn', n: '여관', x: 1680, im: 2, door: 67, tint: '#c8d8a0' },
  { id: 'dojo', n: '수련장', x: 2060, im: 1, door: 0 },
  { id: 'gate', n: '던전 문', x: 2420, im: 3, door: 0 },
];
// 말을 걸거나 쓸 수 있는 것: folk 주민 · to 문 · win 창(탭) · act 특별한 일
const doorOf = b => ({ x: b.x + b.door, y: V_TOP, to: b.id, n: b.n, verb: '들어가기' });
const VOUT = { x: 84, y: 392, to: 'street', n: '밖으로', verb: '나가기' };
const VIL = {
  street: { n: '마을 거리', w: VST_W, things: [
    ...VBLD.filter(b => b.id !== 'gate').map(doorOf),
    { x: 2420, y: V_TOP, win: DG_TAB, n: '던전 문', verb: '던전 고르기' },
    { x: 2270, y: 362, folk: 'bau', win: DG_TAB, face: 1 },
    { x: 1440, y: V_TOP, win: QUEST_TAB, n: '의뢰판', verb: '의뢰 보기' },
    { x: 1250, y: 372, folk: 'kong', face: 1 },
  ] },
  forge: { n: '대장간', w: W, things: [VOUT, { x: 330, y: 372, folk: 'duchil', win: 0, face: -1 }] },
  shop: { n: '잡화점', w: W, things: [VOUT, { x: 330, y: 366, folk: 'bangul', win: 2, face: -1 }] },
  dojo: { n: '수련장', w: W, things: [VOUT, { x: 330, y: 372, folk: 'hanseol', act: 'dojo', face: -1 }] },
  chief: { n: '촌장 집', w: W, things: [VOUT, { x: 330, y: 372, folk: 'euncho', act: 'story', face: -1 }, { x: 590, y: V_TOP, act: 'story', n: '책장', verb: '이야기 보기' }] },
  inn: { n: '여관 · 내 방', w: W, things: [VOUT, { x: 250, y: V_TOP, win: GEAR_TAB, n: '옷장', verb: '장비 보기' }, { x: 460, y: V_TOP, act: 'desk', n: '책상', verb: '기록 보기' }, { x: 760, y: V_TOP + 14, act: 'bed', n: '침대', verb: '캐릭터 바꾸기' }] },
};
const ROOM_IDS = Object.keys(VIL).filter(k => k !== 'street');
const VT = { at: 'street', x: 1680, y: 380, face: 1, run: 0, mv: false, near: null, goal: null, fade: null, bub: null, ask: null, want: '', hint: 0 };
const vThings = () => VIL[VT.at].things;
const thName = o => o.folk ? FOLK[o.folk].n : o.n;
/* ───────── 마을에 들어옴 (goTown 끝) ───────── */
function vPlace(at, x, y, face = 1) { Object.assign(VT, { at, x, y, face, run: 0, mv: false, near: null, goal: null }); }
// where: 'inn' 게임을 켜거나 캐릭터를 고름 · 'gate' 던전에서 돌아옴(won) · 'new' 새 캐릭터
function villageStart(where, won) {
  VT.fade = null; VT.bub = null; VT.ask = null; VT.hint = 0; runReq = 0;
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
  TOWN.open = true; VT.goal = null; VT.run = 0; VT.mv = false; VT.ask = null; runReq = 0; TOWN.lockT = Math.max(TOWN.lockT || 0, .12); sfx('coin');
}
function closeTown() { TOWN.open = false; TOWN.rf = null; VT.run = 0; runReq = 0; TOWN.lockT = .12; sfx('coin'); }
// 창에서 X · Esc: 닫기 / C: 캐릭터 고르기 (town.js · quest.js · records.js가 같이 써요)
function townBack() { if (pressed.has('char')) goSelect(); else closeTown(); }
/* ───────── 말 걸기 · 쓰기 ───────── */
function vOpenOf(o) {
  if (o.act === 'dojo') { VT.ask = { i: 0, who: 'hanseol', opts: [['스킬 수련', () => openTown(1)], ['전직', () => openTown(JOB_TAB)]] }; return; }
  if (o.act === 'story') { REC.sub = 2; openTown(REC_TAB); return; }
  if (o.act === 'desk') { REC.sub = 0; openTown(REC_TAB); return; }
  if (o.act === 'bed') { goSelect(); return; }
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
  if (pressed.has('menu')) { openTown(); return; }
  if (pressed.has('char')) { goSelect(); return; }
  if ((pressed.has('atk') || pressed.has('start')) && VT.near) { vUse(VT.near); return; }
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
  VT.y = clamp(VT.y + iy * P.depthSpeed * dt, V_TOP, V_BOT);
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
  if (hit) VT.goal = { x: hit.x, y: Math.min(V_BOT, hit.y + 10), o: hit };
  else if (ly > V_TOP - 20) VT.goal = { x: clamp(x, V_MINX + 4, VIL[VT.at].w - V_MINX), y: clamp(ly, V_TOP, V_BOT), o: null };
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
/* ───────── 그리기: 도트 화면 (바탕 · 건물 · 사람) ───────── */
// 때마다 달라지는 마을 빛 (다음 묶음이 7~10을 더해요)
const villageMood = s => s >= 6 ? { veil: 'rgba(150,160,190,.13)', lamp: .7 } : { veil: '', lamp: 1 };
const vGlow = (x, y, r, a, c = '255,190,90') => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
// 빌려 쓰는 건물: 같은 그림에 색만 입혀 한 번 구워 둬요
const VTINT = {};
function vBldImg(b) {
  const im = TOWN_IMG[b.im]; if (!im.complete || !im.naturalWidth) return null; if (!b.tint) return im;
  if (!VTINT[b.id]) { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = im.naturalWidth; c.height = im.naturalHeight; g.drawImage(im, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = b.tint; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0); VTINT[b.id] = c; }
  return VTINT[b.id];
}
const vBldRect = b => { const im = TOWN_IMG[b.im], w = im.naturalWidth / SC, h = im.naturalHeight / SC; return { x: b.x - w / 2, y: V_TOP + 4 - h, w, h }; };
// town_bg의 한 조각을 좌우로 뒤집어 가며 이어 붙여요
function vTile(sx, sy, sw, sh, off, y, h) {
  const w = sw / SC, i0 = Math.floor(off / w);
  for (let i = i0; i * w - off < W; i++) { const x = i * w - off; ctx.save(); if (i & 1) { ctx.translate(x + w, 0); ctx.scale(-1, 1); } else ctx.translate(x, 0); ctx.drawImage(TOWN_BG, sx, sy, sw, sh, 0, y, w + 1, h); ctx.restore(); }
}
function drawStreet(t, cam) {
  const M = villageMood(folkStage(slot())), im = TOWN_BG.complete && TOWN_BG.naturalWidth;
  ctx.save(); ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#3a3358'; ctx.fillRect(0, 0, W, H);
  if (im) vTile(0, 0, 640, 122, cam * .12, 0, 183);
  // 먼 숲 · 풀밭
  for (const [k, y, c, s] of [[.3, 236, '#232c4a', 1], [.55, 268, '#1b2c38', 1.35]]) {
    const st = 46 * s, o = cam * k; for (let i = Math.floor(o / st) - 1; i * st - o < W + st; i++) { const x = i * st - o + hash(i + s * 9) * 20, h = (70 + hash(i * 3 + s) * 60) * s; poly(c, [[x - 22 * s, y + 40], [x, y - h * .8], [x + 22 * s, y + 40]]); }
    ctx.fillStyle = c; ctx.fillRect(0, y + 20, W, 80);
  }
  ctx.fillStyle = '#2c4636'; ctx.fillRect(0, 292, W, 40);
  for (let i = Math.floor(cam / 14); i * 14 - cam < W; i++) { const h = 3 + hash(i) * 7; poly(i % 3 ? '#365a40' : '#406a48', [[i * 14 - cam, 293], [i * 14 - cam + 4, 293 - h], [i * 14 - cam + 8, 293]]); }
  // 돌길
  if (im) for (let r = 0; r < 3; r++) vTile(200, 296 + (r % 2) * 4, 220, 50, cam + r * 120, 318 + r * 75, 76); else { ctx.fillStyle = '#5a5248'; ctx.fillRect(0, 318, W, 222); }
  const sg = ctx.createLinearGradient(0, 316, 0, 350); sg.addColorStop(0, 'rgba(10,16,24,.6)'); sg.addColorStop(1, 'rgba(10,16,24,0)'); ctx.fillStyle = sg; ctx.fillRect(0, 316, W, 34);
  // 울타리 (건물 사이)
  for (let x = Math.floor(cam / 40) * 40; x - cam < W + 40; x += 40) { if (VBLD.some(b => Math.abs(b.x - x) < 176) || Math.abs(x - 1340) < 60) continue; rr(x - cam, 284, 6, 34, 1, '#5a3d28'); rr(x - cam - 2, 292, 44, 5, 1, '#6e4c32'); rr(x - cam - 2, 304, 44, 5, 1, '#5f412b'); }
  // 느티나무 · 의뢰판 (광장)
  drawElm(1340 - cam, t); drawBoardProp(1440 - cam);
  for (const b of VBLD) {
    const g = vBldImg(b); if (!g) continue; const r = vBldRect(b), x = Math.round((r.x - cam) * SC) / SC; if (x > W || x + r.w < 0) continue;
    ell(b.x - cam, V_TOP + 2, r.w * .47, 9, 'rgba(0,0,0,.35)'); ctx.drawImage(g, x, r.y, r.w, r.h);
  }
  // 가로등
  for (const lx of [410, 790, 1165, 1540, 1870, 2245]) { const x = lx - cam; if (x < -90 || x > W + 90) continue; const f = (.85 + .15 * Math.sin(t * 7 + lx)) * M.lamp; rr(x - 2, 204, 5, 118, 1, '#2a2430'); rr(x - 8, 196, 17, 20, 3, '#2a2430'); rr(x - 5, 199, 11, 14, 2, '#ffd98a'); vGlow(x, 206, 84, .32 * f); vGlow(x, 330, 70, .12 * f); }
  if (M.veil) { ctx.fillStyle = M.veil; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
}
function drawElm(x, t) {
  if (x < -170 || x > W + 170) return;
  ell(x, 324, 70, 10, 'rgba(0,0,0,.35)');
  poly('#4a3628', [[x - 20, 324], [x - 12, 230], [x - 44, 170], [x - 34, 166], [x, 204], [x + 30, 160], [x + 40, 166], [x + 14, 232], [x + 24, 324]]);
  poly('rgba(0,0,0,.2)', [[x - 20, 324], [x - 12, 230], [x - 5, 230], [x - 6, 324]]);
  // 새겨진 이름들 — 하나는 닳아서 안 보여요
  for (let i = 0; i < 4; i++) rr(x - 6, 252 + i * 12, 14, i === 2 ? 2 : 3, 1, i === 2 ? '#5a4534' : '#c9a57a');
  const sw = Math.sin(t * .8) * 2;
  for (const [dx, dy, r, c] of [[-52, 150, 40, '#234a34'], [50, 146, 42, '#234a34'], [0, 116, 52, '#2a583c'], [-30, 128, 34, '#336a46'], [34, 122, 32, '#336a46'], [2, 96, 30, '#3f7c50']]) circ(x + dx + sw, dy, r, c);
  for (let i = 0; i < 16; i++) circ(x - 70 + hash(i) * 140 + sw, 90 + hash(i + 30) * 76, 3 + hash(i + 7) * 3, i % 2 ? '#4a8a5a' : '#1e4230');
}
function drawBoardProp(x) {
  if (x < -70 || x > W + 70) return;
  ell(x, 324, 44, 6, 'rgba(0,0,0,.35)'); for (const s of [-34, 28]) rr(x + s, 240, 7, 84, 1, '#4a3424');
  poly('#6a4630', [[x - 48, 238], [x, 220], [x + 48, 238]]); rr(x - 42, 238, 84, 54, 2, '#5a3d28'); rr(x - 37, 243, 74, 44, 1, '#7a573a');
  for (const [a, b, w, h, c] of [[-32, 247, 20, 24, '#e8dcc0'], [-7, 250, 18, 26, '#f0e6cc'], [15, 246, 18, 20, '#d8e8d0']]) { rr(x + a, b, w, h, 1, c); for (let i = 0; i < 3; i++) rr(x + a + 3, b + 5 + i * 5, w - 6, 1.5, 0, '#8a7a5a'); circ(x + a + w / 2, b + 1, 2, '#c0392b'); }
}
/* 방 (임시: 코드로 그린 벽 · 바닥 · 가구) */
const VROOM = { forge: ['#3a3230', '#4c423c', '#4a3a30'], shop: ['#4a3a2c', '#5c4a38', '#6a4c34'], dojo: ['#4a4438', '#6a6250', '#7a5c3c'], chief: ['#3c3348', '#4e4460', '#5a4434'], inn: ['#40342e', '#58483e', '#65483a'] };
const VWIN = { forge: [200, 690], shop: [200], dojo: [], chief: [200], inn: [690] };   // 창문 자리 (가구에 안 가리는 곳만)
function drawRoom(id, t) {
  const [w1, w2, fl] = VROOM[id], F = 318;
  const g = ctx.createLinearGradient(0, 40, 0, F); g.addColorStop(0, w1); g.addColorStop(1, w2); ctx.fillStyle = g; ctx.fillRect(0, 0, W, F);
  for (let i = 0; i < 7; i++) rr(i * 160 - 5, 40, 10, F - 40, 0, 'rgba(0,0,0,.28)');
  rr(0, 34, W, 14, 0, '#2a1f18'); rr(0, F - 14, W, 14, 0, '#2a1f18');
  ctx.fillStyle = fl; ctx.fillRect(0, F, W, H - F);
  for (let r = 0; r < 8; r++) { const y = F + r * r * 2.2 + r * 12; ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(0, y, W, 2); for (let i = 0; i < 9; i++) ctx.fillRect(i * 130 + (r % 2) * 65, y, 2, 14 + r * 4); }
  // 창문 · 등
  for (const wx of [200, 690]) { if (!VWIN[id].includes(wx)) continue; rr(wx - 30, 110, 60, 70, 3, '#2a1f18'); rr(wx - 25, 115, 50, 60, 2, '#2c3560'); rr(wx + 4, 124, 10, 10, 5, '#f0e6b0'); rr(wx - 1, 115, 3, 60, 0, '#2a1f18'); rr(wx - 25, 143, 50, 3, 0, '#2a1f18'); }
  const f = .85 + .15 * Math.sin(t * 6); for (const lx of [360, 850]) { rr(lx - 1, 48, 2, 38, 0, '#1c1410'); rr(lx - 8, 84, 16, 18, 4, '#ffd98a'); vGlow(lx, 96, 190, .24 * f); }
  // 문 (왼쪽)
  rr(30, 176, 88, F - 170, 4, '#1c140f'); rr(37, 183, 74, F - 178, 3, '#5a3d28'); for (let i = 1; i < 4; i++) rr(37 + i * 18, 183, 2, F - 178, 0, 'rgba(0,0,0,.3)'); circ(100, 256, 4, '#d8b86a'); ell(76, 340, 56, 13, '#7a3a34'); ell(76, 340, 44, 9, '#94504a');
  ({ forge: roomForge, shop: roomShop, dojo: roomDojo, chief: roomChief, inn: roomInn })[id](t, F);
}
const vBox = (x, y, w, h, c, top) => { rr(x, y, w, h, 2, c); rr(x - 3, y - 6, w + 6, 8, 2, top); ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(x, y + h - 5, w, 5); };
function roomForge(t, F) {
  const f = .75 + .25 * Math.sin(t * 11) * Math.sin(t * 5);
  rr(440, 90, 180, F - 90, 4, '#4a4648'); poly('#3a3638', [[430, 96], [630, 96], [590, 48], [470, 48]]); for (let r = 0; r < 9; r++) for (let i = 0; i < 5; i++) rr(444 + i * 35 + (r % 2) * 12, 102 + r * 23, 30, 18, 3, 'rgba(255,255,255,.05)');
  rr(474, 196, 112, 106, 40, '#1a1210'); rr(482, 230, 96, 72, 8, '#5a1e10'); for (let i = 0; i < 6; i++) { const h = 26 + 20 * Math.sin(t * 9 + i * 2) * f; poly(i % 2 ? '#ffb03a' : '#ff6a2a', [[484 + i * 15, 300], [494 + i * 15, 272 - h], [504 + i * 15, 300]]); } vGlow(530, 270, 230, .42 * f, '255,140,50');
  rr(646, 300, 40, 34, 2, '#4a3424'); poly('#6a7078', [[626, 286], [716, 286], [700, 302], [686, 306], [648, 306], [640, 298]]); rr(632, 282, 78, 6, 1, '#9aa2ac');
  for (let i = 0; i < 4; i++) { const x = 760 + i * 34; rr(x, 150, 5, 100, 1, '#aeb8c4'); rr(x - 6, 236, 17, 5, 1, '#c9a25a'); rr(x, 241, 5, 20, 1, '#5a3d28'); } rr(744, 172, 140, 8, 1, '#5a3d28');
  vBox(800, 296, 74, 44, '#5a3d28', '#7a573a'); ell(180, 322, 28, 8, 'rgba(0,0,0,.3)'); rr(158, 268, 44, 54, 8, '#6a4a30'); rr(156, 280, 48, 5, 1, '#3a3a40'); rr(156, 306, 48, 5, 1, '#3a3a40');
}
function roomShop(t, F) {
  for (let r = 0; r < 3; r++) { rr(410, 122 + r * 58, 470, 8, 1, '#3a281c'); for (let i = 0; i < 13; i++) { const x = 430 + i * 35, y = 122 + r * 58, q = (i * 7 + r * 5) % 5; if (q < 2) { rr(x - 7, y - 20, 14, 20, 5, ['#d8503a', '#3a8ad8', '#4ab06a'][(i + r) % 3]); rr(x - 3, y - 26, 6, 7, 1, '#d8c8a0'); } else if (q < 4) { rr(x - 10, y - 18, 20, 18, 2, '#8a6a42'); rr(x - 10, y - 12, 20, 3, 0, '#5a4028'); } else { rr(x - 10, y - 12, 20, 9, 3, '#f0e2c0'); rr(x - 12, y - 14, 4, 13, 1, '#b08a5a'); } } }
  vBox(400, 292, 250, 46, '#6b4a2e', '#8a6440'); rr(430, 272, 30, 16, 2, '#c99a5a'); circ(540, 280, 7, '#ffd84a'); circ(556, 281, 6, '#ffd84a');
  for (const [x, c] of [[740, '#a06a3a'], [800, '#8a5a34']]) { vBox(x, 300, 50, 36, c, '#c08a54'); } for (let i = 0; i < 5; i++) circ(750 + i * 8, 294, 5, '#d8503a');
}
function roomDojo(t, F) {
  for (let i = 0; i < 6; i++) { rr(440 + i * 72, 90, 66, 180, 1, '#d8ccb0'); rr(440 + i * 72 + 32, 90, 2, 180, 0, '#7a6a50'); for (let j = 1; j < 4; j++) rr(440 + i * 72, 90 + j * 45, 66, 2, 0, '#7a6a50'); }
  rr(600, 66, 120, 30, 2, '#3a2a1e'); rr(606, 70, 108, 22, 1, '#e8dcc0');
  for (const x of [520, 800]) { ell(x, 334, 30, 7, 'rgba(0,0,0,.35)'); rr(x - 5, 230, 10, 102, 2, '#6a4a30'); rr(x - 30, 252, 60, 8, 2, '#6a4a30'); rr(x - 17, 246, 34, 52, 8, '#c9a56a'); circ(x, 228, 15, '#d8b87a'); rr(x - 17, 270, 34, 5, 0, '#a8362e'); }
  rr(150, 210, 90, 6, 1, '#3a2a1e'); rr(150, 270, 90, 6, 1, '#3a2a1e'); for (let i = 0; i < 4; i++) rr(160 + i * 20, 160, 5, 156, 2, ['#8a5a34', '#a06a3a'][i % 2]);
  ctx.fillStyle = 'rgba(216,200,150,.22)'; ctx.fillRect(420, 350, 460, 130); ctx.strokeStyle = 'rgba(60,40,24,.5)'; ctx.lineWidth = 3; ctx.strokeRect(420, 350, 460, 130);
}
function roomChief(t, F) {
  rr(500, 84, 180, F - 88, 3, '#3a281c'); for (let r = 0; r < 4; r++) { rr(508, 92 + r * 55, 164, 48, 1, '#241810'); for (let i = 0; i < 13; i++) { if ((i * 3 + r) % 7 === 0) continue; const h = 30 + hash(i + r * 20) * 14; rr(511 + i * 12, 140 + r * 55 - h, 10, h, 1, ['#8a4a3a', '#4a6a8a', '#6a7a4a', '#a08a4a', '#6a4a7a'][(i * 2 + r) % 5]); } }
  vGlow(590, 200, 130, .1, '200,170,255'); rr(760, 118, 90, 66, 2, '#7a5a34'); rr(766, 124, 78, 54, 1, '#d8ccb0'); circ(805, 150, 14, '#e08a4a'); rr(776, 164, 58, 3, 0, '#4a6a4a');   // 불을 덮은 그림
  vBox(740, 306, 120, 30, '#6a4630', '#8a6244'); rr(790, 284, 24, 16, 6, '#d8e0d8'); for (let i = 0; i < 3; i++) { const k = (t * .4 + i / 3) % 1; ctx.fillStyle = `rgba(255,255,255,${.25 * (1 - k)})`; ctx.beginPath(); ctx.arc(802 + Math.sin(k * 6 + i) * 4, 280 - k * 34, 3 + k * 5, 0, 7); ctx.fill(); }
  ell(450, 420, 210, 44, '#5a3a5e'); ell(450, 420, 186, 36, '#6e4a72');
}
// 기념품: 보스를 처음 쓰러뜨린 던전마다 선반에 하나씩 (따로 저장하지 않아요)
const VSOUV = [['forest', '대장의 뿔피리'], ['mine', '따뜻한 돌'], ['fort', '금 간 투구'], ['ice', '안 녹는 얼음'], ['lava', '꺼진 불씨'], ['temple', '금 간 진주'], ['spire', '부러진 바람개비']];
const souvHas = (sl, d) => DIFFS.some(f => dgRec(sl, d, f.id).c > 0);
function drawSouv(d, x, y, t) {
  if (d === 'forest') { poly('#d8b87a', [[x - 14, y - 4], [x + 6, y - 20], [x + 14, y - 14], [x - 4, y]]); rr(x + 5, y - 22, 9, 10, 2, '#8a6a3a'); }
  else if (d === 'mine') { circ(x, y - 11, 11, '#7a6a5e'); circ(x - 2, y - 13, 5, '#ff9a4a'); vGlow(x, y - 11, 24, .3); }
  else if (d === 'fort') { rr(x - 12, y - 24, 24, 24, 8, '#4a5260'); rr(x - 9, y - 14, 18, 4, 0, '#12161c'); poly('#c03a3a', [[x - 2, y - 24], [x + 5, y - 34], [x + 5, y - 22]]); poly('#c8d0da', [[x + 3, y - 23], [x + 7, y - 12], [x + 4, y - 4], [x + 5, y - 12]]); }
  else if (d === 'ice') { poly('#8fd0f8', [[x - 9, y], [x - 12, y - 16], [x, y - 28], [x + 11, y - 14], [x + 8, y]]); poly('#e0f6ff', [[x - 5, y - 4], [x - 7, y - 15], [x, y - 24]]); }
  else if (d === 'lava') { rr(x - 12, y - 6, 24, 6, 2, '#5a4a40'); circ(x, y - 12, 8, '#3a302c'); circ(x + 2, y - 13, 2 + Math.sin(t * 2), '#c0452a'); }
  else if (d === 'temple') { rr(x - 10, y - 5, 20, 5, 2, '#3a7a84'); circ(x, y - 14, 10, '#d8f0ee'); poly('#4a8a90', [[x + 2, y - 23], [x, y - 14], [x + 4, y - 8], [x + 2, y - 14]]); }
  else { rr(x - 1.5, y - 26, 3, 26, 0, '#8a6a42'); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 2 + Math.sin(t) * .1; poly('#a8c8e8', [[x, y - 26], [x + Math.cos(a) * 14, y - 26 + Math.sin(a) * 14], [x + Math.cos(a + .6) * 10, y - 26 + Math.sin(a + .6) * 10]]); } }
}
function roomInn(t, F) {
  rr(196, 132, 108, F - 134, 4, '#4a3020'); rr(203, 140, 45, F - 150, 2, '#6e4a30'); rr(252, 140, 45, F - 150, 2, '#6e4a30'); circ(243, 232, 3, '#d8b86a'); circ(257, 232, 3, '#d8b86a');
  vBox(400, 266, 126, 60, '#5a3d28', '#7a573a'); rr(424, 246, 40, 14, 1, '#e8dcc0'); rr(443, 246, 2, 14, 0, '#8a7a5a'); rr(492, 236, 7, 24, 1, '#f0e6cc'); vGlow(495, 230, 70, .34); poly('#ffcf6a', [[492, 236], [495.5, 224 + Math.sin(t * 9) * 2], [499, 236]]);
  rr(640, 270, 240, 56, 4, '#5a3d28'); rr(646, 252, 228, 44, 8, '#b8503e'); rr(646, 252, 66, 38, 8, '#f0e8d8'); rr(634, 226, 12, 100, 3, '#6e4a30'); rr(874, 250, 10, 76, 3, '#6e4a30');
  rr(330, 196, 270, 7, 1, '#3a281c'); const s = slot(); VSOUV.forEach(([d], i) => { const x = 350 + i * 38; if (souvHas(s, d)) drawSouv(d, x, 196, t); else ell(x, 194, 8, 2, 'rgba(0,0,0,.35)'); });
  ell(500, 420, 200, 42, '#3f5a4a'); ell(500, 420, 178, 34, '#4f6e5a');
}
function drawVillage(t) {
  const cam = vCam(), st = VT.at === 'street';
  if (st) drawStreet(t, cam); else drawRoom(VT.at, t);
  // 가까운 것 발밑 빛 고리
  const o = VT.near; if (o && !VT.fade) { ctx.save(); ctx.globalAlpha = .55 + .25 * Math.sin(t * 5); ctx.strokeStyle = o.folk ? FOLK[o.folk].col : '#ffe07a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(o.x - cam, o.y + 2, o.folk ? 30 : 38, 9, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
  if (VT.goal && !VT.goal.o) { ctx.save(); ctx.globalAlpha = .5; ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(VT.goal.x - cam, VT.goal.y, 12 + 3 * Math.sin(t * 8), 4, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
  // 사람: 발 높이 순서로
  const L = vThings().filter(q => q.folk).map(q => ({ y: q.y, f: () => { ell(q.x - cam, q.y, 20, 5, 'rgba(0,0,0,.4)'); drawFolk(q.folk, q.x - cam, q.y, Math.abs(VT.x - q.x) < 190 && Math.abs(VT.x - q.x) > 4 ? Math.sign(VT.x - q.x) : q.face, t); } }));
  L.push({ y: VT.y, f: () => { ell(VT.x - cam, VT.y, 26, 6, 'rgba(0,0,0,.4)'); if (imgReady(CH.id)) drawHeroSprite(CH.id, jobFrame(heroFrame({ state: VT.mv ? 'walk' : 'idle', running: VT.run }, t)), VT.x - cam, VT.y, VT.face, 1, false); } });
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
  if (st) for (const b of VBLD) { const im = TOWN_IMG[b.im]; if (!im.naturalWidth || Math.abs(b.x - cam - W / 2) > W / 2 + 200) continue; const r = vBldRect(b), [sx, sy, sw] = TOWN_SIGN[b.im], fs = Math.min(17, sw / SC / (b.n.length * 1.0)); ctx.textAlign = 'center'; ctx.font = `bold ${fs}px ${FONT}`; out(b.n, r.x - cam + sx / SC, r.y + sy / SC + fs * .36, '#ffe9c4'); }
  // 주민 이름 · 새 말 표시
  for (const q of vThings()) if (q.folk) {
    const F = FOLK[q.folk], x = q.x - cam, y = q.y - F.look.h - 12; if (x < -40 || x > W + 40) continue;
    if (VT.bub && VT.bub.id === q.folk) { vBubble(x, y, VT.bub.text); continue; }
    if (folkNew(s, q.folk)) { const by = y - 8 + Math.sin(t * 4) * 3; circ(x, by - 6, 12, '#ffcf3a'); ctx.textAlign = 'center'; ctx.font = `bold 18px ${FONT}`; ctx.fillStyle = '#3a2408'; ctx.fillText('!', x, by); }
    else { ctx.textAlign = 'center'; ctx.font = `bold 13px ${FONT}`; out(F.n, x, y, F.col); }
  }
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
  if (!tch) { vBtn(VMB, 'M 빠른 메뉴'); ctx.textAlign = 'center'; ctx.font = `bold 13px ${FONT}`; out('방향키 걷기 (두 번 누르면 달리기)   ·   Z / Enter 말 걸기 · 들어가기   ·   M 빠른 메뉴   ·   O 설정', W / 2 + 60, 516, '#cfe0d8'); }
  if (VT.hint > 0) { ctx.save(); ctx.globalAlpha = clamp(VT.hint, 0, 1); ctx.textAlign = 'center'; bigText('오른쪽 끝 던전 문으로 가 보세요  ▶', W / 2, 128, 20, '#ffe07a', '#2a1608'); ctx.font = `bold 14px ${FONT}`; out(tch ? '「메뉴」 버튼을 누르면 걷지 않고도 모든 창을 열 수 있어요' : 'M 키를 누르면 걷지 않고도 모든 창을 열 수 있어요', W / 2, 152, '#fff1dc'); ctx.restore(); }
  else if (TOWN.msgT > 0) { ctx.save(); ctx.globalAlpha = clamp(TOWN.msgT * 2, 0, 1); ctx.textAlign = 'center'; bigText(TOWN.msg, W / 2, 128, 19, TOWN.msgC, '#06201a'); ctx.restore(); }
  if (VT.ask) {
    ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(0, 0, W, H); rr(W / 2 - 215, 160, 430, 140, 14, 'rgba(8,16,22,.95)');
    ctx.textAlign = 'center'; ctx.font = `bold 17px ${FONT}`; ctx.fillStyle = FOLK[VT.ask.who].col; ctx.fillText(`${FOLK[VT.ask.who].n}: 무엇을 하겠느냐?`, W / 2, 198);
    VT.ask.opts.forEach((q, i) => { const b = vAskBox(i), on = i === VT.ask.i; rr(b.x, b.y, b.w, b.h, 10, on ? 'rgba(60,100,130,.95)' : 'rgba(24,36,44,.95)'); if (on) { ctx.strokeStyle = '#9fd3ff'; ctx.lineWidth = 2; ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2); } ctx.font = `bold 18px ${FONT}`; ctx.fillStyle = on ? '#ffffff' : '#a8b8c4'; ctx.fillText(q[0], b.x + b.w / 2, b.y + 34); });
  }
  if (VT.fade) { const k = VT.fade.t / V_FADE; ctx.fillStyle = `rgba(0,0,0,${clamp(k < 1 ? k : 2 - k, 0, 1)})`; ctx.fillRect(0, 0, W, H); }
}
