// 던전 브레이커 — 캐릭터 고르기 · 새 캐릭터 만들기 · 지우기
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요.
/* SEL.mode: 'list' 칸 고르기 · 'create' 만들기 · 'del' 지우기 확인 */
const SEL = { mode: 'list', cls: 0, msg: '', msgT: 0, msgC: '#ffb0a0', delYes: false, lift: [], lt: 0, poseI: -1, poseT: 0, dye: {} };
const nameIn = document.getElementById('nameIn');
const SCARD = { w: 136, h: 244, y: 118, gap: 12 };
const scardX = i => (W - (SLOT_MAX * SCARD.w + (SLOT_MAX - 1) * SCARD.gap)) / 2 + i * (SCARD.w + SCARD.gap);
const CCARD = { w: 260, h: 244, y: 112, gap: 18 };
const ccardX = i => W / 2 + (i - 1) * (CCARD.w + CCARD.gap) - CCARD.w / 2;
// 버튼: [x, y, w, h, 글자, 할 일]
const listBtns = () => {
  const s = SAVE.slots[sel], b = [];
  if (s) { b.push([W / 2 - 230, 462, 140, 40, '시작하기', () => enterSlot(sel)]); b.push([W / 2 - 70, 462, 140, 40, '지우기', () => askDel()]); }
  else b.push([W / 2 - 150, 462, 220, 40, '새 캐릭터 만들기', () => openCreate()]);
  b.push([W / 2 + 90, 462, 140, 40, '설정', () => openOpt()]);
  return b;
};
const createBtns = () => [[W / 2 + 170, 404, 120, 44, '만들기', () => doCreate()], [W / 2 + 300, 404, 120, 44, '돌아가기', () => closeCreate()],
  [W / 2 - 150, 454, 300, 32, opMakeName(), () => opMakeBtn()],   // op.js
  [W / 2 + 170, 454, 250, 32, Object.keys(SEL.dye).length + Object.keys(SEL.deco).length + Object.keys(SEL.pet).length ? '꾸미기 바꾸기' : '꾸미기', () => selDye()]];   // mirror.js
const delBtns = () => [[W / 2 - 150, 304, 140, 44, '지우기', () => doDel()], [W / 2 + 10, 304, 140, 44, '그만두기', () => { SEL.mode = 'list'; }]];
function selSay(t, c) { SEL.msg = t; SEL.msgT = 2.6; SEL.msgC = c || '#ffb0a0'; }
function goSelect() { MIR = null; scene = 'title'; SEL.mode = 'list'; sel = clamp(SAVE.cur, 0, SLOT_MAX - 1); SEL.lift = Array(SLOT_MAX).fill(0); SEL.poseI = -1; hideName(); }
// 아직 한 번도 깨지 않은 캐릭터는 던전 탭 · 첫 던전 · 보통부터 보여 줘요 (빈 대장간 대신)
function enterSlot(i) { if (!useSlot(i)) return; sfx('door'); if (!slot().clears) { TOWN.tab = DG_TAB; TOWN.idx = 0; TOWN.diff = 0; } VT.want = slot().clears || slot().vil.kong !== undefined ? 'inn' : 'new'; goTown(); }
function openCreate() {
  if (SAVE.slots.length >= SLOT_MAX) { selSay(`캐릭터는 ${SLOT_MAX}명까지 만들 수 있어요. 하나를 지우고 만들어요`); sfx('deny'); return; }
  OPM.make = false; SEL.mode = 'create'; SEL.cls = 0; SEL.dye = {}; SEL.deco = {}; SEL.pet = {}; SEL.msg = ''; nameIn.value = ''; showName(); sfx('coin');
}
// 새 캐릭터의 색: 직업을 바꿔도 고른 색을 이어 써요
function selDye() { hideName(); mirOpen(ORDER[SEL.cls], '', SEL.dye, (d, k, q) => { SEL.dye = d; SEL.deco = k; SEL.pet = q; }, { deco: SEL.deco, pet: SEL.pet, name: nameIn.value.trim() }); MIR.make = true; MIR.quit = showName; }
function closeCreate() { SEL.mode = 'list'; hideName(); sfx('coin'); }
function doCreate() {
  const err = makeSlot(nameIn.value, ORDER[SEL.cls], OPM.on && OPM.make);
  if (err) { selSay(err); sfx('deny'); showName(); return; }
  slot().dye = cleanDye(SEL.dye); slot().deco = cleanDeco(SEL.deco); slot().pet = cleanPet(SEL.pet); writeSave();
  hideName(); sel = SAVE.cur; SEL.mode = 'list'; selSay(`${slot().name} 캐릭터를 만들었어요!`, '#9fffe0'); sfx('open');
}
function askDel() { if (!SAVE.slots[sel]) return; SEL.mode = 'del'; SEL.delYes = false; sfx('deny'); }
function doDel() { const n = SAVE.slots[sel] && SAVE.slots[sel].name; deleteSlot(sel); SEL.mode = 'list'; selSay(`${n} 캐릭터를 지웠어요`, '#ffd8a0'); sfx('thud'); }
function showName() { nameIn.style.fontSize = Math.max(12, cv.clientHeight * .034) + 'px'; nameIn.style.display = 'block'; setTimeout(() => { try { nameIn.focus(); } catch (e) {} }, 0); }
function hideName() { nameIn.style.display = 'none'; nameIn.blur(); }
nameIn.addEventListener('input', () => { const v = nameIn.value; if ([...v].length > NAME_MAX) nameIn.value = [...v].slice(0, NAME_MAX).join(''); });
/* ───────── 키보드 ───────── */
function selectInput(dt) {
  SEL.msgT = Math.max(0, SEL.msgT - dt);
  if (OPT_OPEN) return;
  const n = SLOT_MAX;
  if (SEL.mode === 'list') {
    if (pressed.has('left')) { sel = (sel + n - 1) % n; sfx('coin'); }
    if (pressed.has('right')) { sel = (sel + 1) % n; sfx('coin'); }
    if (pressed.has('start') || pressed.has('atk')) SAVE.slots[sel] ? enterSlot(sel) : openCreate();
    else if (pressed.has('del')) askDel();
    else if (pressed.has('opt')) openOpt();
  } else if (SEL.mode === 'create') {
    if (pressed.has('left') || pressed.has('up')) { SEL.cls = (SEL.cls + 2) % 3; sfx('coin'); }
    if (pressed.has('right') || pressed.has('down')) { SEL.cls = (SEL.cls + 1) % 3; sfx('coin'); }
    if (pressed.has('start')) doCreate();
    else if (pressed.has('dye') || pressed.has('W')) selDye();
    else if (pressed.has('pause') || pressed.has('jump')) closeCreate();
  } else if (SEL.mode === 'del') {
    if (pressed.has('left') || pressed.has('right')) { SEL.delYes = !SEL.delYes; sfx('coin'); }
    if (pressed.has('start') || pressed.has('atk')) SEL.delYes ? doDel() : (SEL.mode = 'list');
    else if (pressed.has('pause') || pressed.has('jump')) SEL.mode = 'list';
  }
}
/* ───────── 마우스 · 터치 ───────── */
const inBox = (lx, ly, x, y, w, h) => lx >= x && lx <= x + w && ly >= y && ly <= y + h;
function selectClick(lx, ly) {
  const hitBtn = L => { for (const b of L) if (inBox(lx, ly, b[0], b[1], b[2], b[3])) { b[5](); return true; } return false; };
  if (SEL.mode === 'del') { hitBtn(delBtns()); return; }
  if (SEL.mode === 'create') {
    if (hitBtn(createBtns())) return;
    for (let i = 0; i < 3; i++) if (inBox(lx, ly, ccardX(i), CCARD.y, CCARD.w, CCARD.h)) { if (SEL.cls !== i) sfx('coin'); SEL.cls = i; }
    showName(); return;
  }
  if (hitBtn(listBtns())) return;
  for (let i = 0; i < SLOT_MAX; i++) if (inBox(lx, ly, scardX(i), SCARD.y, SCARD.w, SCARD.h)) {
    if (i !== sel) { sel = i; sfx('coin'); } else SAVE.slots[i] ? enterSlot(i) : openCreate();
  }
}
/* ───────── 그리기 ───────── */
function drawBtns(L, focus) {
  L.forEach((b, i) => {
    const on = focus === i; rr(b[0], b[1], b[2], b[3], 9, on ? 'rgba(255,154,60,.92)' : 'rgba(20,44,38,.92)');
    ctx.strokeStyle = on ? '#fff3b0' : 'rgba(255,255,255,.28)'; ctx.lineWidth = 1.5; ctx.strokeRect(b[0] + .5, b[1] + .5, b[2] - 1, b[3] - 1);
    ctx.textAlign = 'center'; ctx.font = `bold 16px ${FONT}`; ctx.fillStyle = on ? '#2a1206' : '#fff1dc'; ctx.fillText(b[4], b[0] + b[2] / 2, b[1] + b[3] / 2 + 6);
  });
}
function drawHeroAt(id, f, cx, by, s, alpha, dye = null, bk = null) {   // bk: { key, id } 등 장식 (deco.js)
  if (!imgReady(id) || !f) return;
  const [sx, sy, w, h, ax, ay] = SHEETS[id][f[0]][f[1]];
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = alpha;
  if (bk && bk.id) decoBack(ctx, bk.key, bk.id, id, f, cx, by, 1, s, alpha);
  const dc = dye ? dyeCell(id, f[0], f[1], dye) : null;
  ctx.drawImage(dc || IMGS[id], dc ? 0 : sx, dc ? 0 : sy, w, h, cx - ax * s, by - ay * s, w * s, h * s); ctx.restore();
}
function drawHeroIdle(id, cx, by, s, on, t, job = '', dye = null, bk = null) {   // 만들기 화면: 고른 직업만 대기 동작
  const f = jobRowFor(id, job, ['idle', on ? Math.floor(t * 8) % SHEETS[id].idle.length : 0]);
  drawHeroAt(id, f, cx, by, s, on ? 1 : .8, dye, bk);
}
// 칸 캐릭터가 그릴 칸: 고른 칸은 승리 포즈 한 번(8칸/초) 뒤 대기 동작, 나머지는 대기 첫 칸. 줄은 그 칸 모습(갈래)으로 바꾼 이름
function selHeroFrame(i, t) {
  const s = SAVE.slots[i]; if (!s) return null;
  const S = SHEETS[s.cls], idle = jobRowFor(s.cls, s.job, ['idle', 0])[0];
  if (i !== sel) return [idle, 0];
  const vic = jobRowFor(s.cls, s.job, ['victory', 0])[0], vn = (S[vic] || []).length, e = Math.max(0, t - SEL.poseT);
  if (vn && e < vn / 8) return [vic, Math.min(vn - 1, Math.floor(e * 8))];
  return [idle, Math.floor((e - vn / 8) * 8) % S[idle].length];
}
const clsJob = s => { const jb = jobOf(s.cls, s.job); return jb ? jb : { name: CHARS[s.cls].job, color: CHARS[s.cls].color }; };
/* ───────── 기록판: 고른 칸의 갈래 · 무기 · 탑 · 클리어 · 가장 깊이 간 던전 ───────── */
const SBOARD = { x: W / 2 - 380, y: 368, w: 760, h: 72 };
function selRecord(s) {
  const jb = jobOf(s.cls, s.job), c = CHARS[s.cls], w = s.eq && s.eq.wpn;
  let n = 0, deep = null;
  for (const D of DUNGEONS) for (const f of DIFFS) { const k = s.dg[D.id][f.id].c; n += k; if (k > 0) deep = { D, f }; }   // 뒤 던전 · 높은 난이도가 이겨요
  if (deep) { let f = null; for (const q of DIFFS) if (s.dg[deep.D.id][q.id].c > 0) f = q; deep.f = f; }
  for (const D of DUNGEONS) for (const f of DIFFS) if (f.rift && s.dg[D.id][f.id].c > 0) deep = { D, f };   // 균열을 깼으면 균열이 가장 깊어요
  const T = titleOf(s);
  return {
    title: T ? T.n : '', star: !!(T && T.star),   // 달고 있는 칭호 (records.js)
    name: jb ? jb.name : c.job, color: jb ? jb.color : c.color, desc: jb ? `${jb.tag} — ${jb.desc}` : c.desc,
    chips: [
      { k: '무기', v: w ? gnm(w, s.job) : '맨손', c: !w ? '#9fb3aa' : w.brk ? '#ff7a5a' : RARITY[w.r].col },
      { k: '도전의 탑', v: s.tower ? `최고 ${s.tower}층` : '아직', c: '#c89cff' },
      { k: '클리어', v: `${n}번`, c: '#9fe0b0' },
      deep ? { k: '가장 깊이', v: `${deep.D.name} ${deep.f.name}`, c: deep.f.col } : { k: '가장 깊이', v: '아직 없음', c: '#9fb3aa' }
    ]
  };
}
function drawBoard(s) {
  const B = SBOARD, R = s ? selRecord(s) : null;
  rr(B.x, B.y, B.w, B.h, 10, 'rgba(6,16,13,.84)');
  ctx.save(); ctx.globalAlpha = R ? .6 : .25; ctx.strokeStyle = R ? R.color : '#ffffff'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(B.x + .75, B.y + .75, B.w - 1.5, B.h - 1.5, 10) : ctx.rect(B.x + .75, B.y + .75, B.w - 1.5, B.h - 1.5); ctx.stroke(); ctx.restore();
  if (!R) { ctx.textAlign = 'center'; ctx.fillStyle = '#e8efe9'; fitText('빈 칸이에요 — Enter를 누르면 새 캐릭터를 만들어요', W / 2, B.y + 42, B.w - 32, 15, 12, true); return; }
  // 1줄: 갈래 이름(갈래 색) · 특징 — 설명, 가운데 맞춤 (넘치면 왼쪽부터 줄여 …)
  ctx.font = `bold 16px ${FONT}`; const tt = R.title ? `「${R.title}」` : '', tw = tt ? ctx.measureText(tt).width + 6 : 0, nw = ctx.measureText(R.name).width, gap = 12, room = B.w - 32 - tw - nw - gap;
  let ds = 13; const dw = z => { ctx.font = `${z}px ${FONT}`; return ctx.measureText(R.desc).width; };
  while (ds > 11 && dw(ds) > room) ds -= .5;
  const tot = tw + nw + gap + Math.min(room, dw(ds)), x0 = Math.max(B.x + 16, W / 2 - tot / 2), y1 = B.y + 27;
  ctx.textAlign = 'left'; ctx.font = `bold 16px ${FONT}`;
  if (tt) { ctx.fillStyle = '#ffd24a'; ctx.fillText(tt, x0, y1); }   // 「칭호」
  ctx.fillStyle = R.color; ctx.fillText(R.name, x0 + tw, y1);
  ctx.fillStyle = '#dfe8e3'; fitText(R.desc, x0 + tw + nw + gap, y1, room, ds, ds);
  // 2줄: 칩 4개
  const cw = (B.w - 24 - 3 * 8) / 4;
  R.chips.forEach((q, i) => {
    const x = B.x + 12 + i * (cw + 8), y = B.y + 40;
    rr(x, y, cw, 22, 6, 'rgba(255,255,255,.06)');
    ctx.textAlign = 'left'; ctx.font = `11px ${FONT}`; ctx.fillStyle = '#8fa39b'; ctx.fillText(q.k, x + 8, y + 15);
    const kw = ctx.measureText(q.k).width; ctx.fillStyle = q.c; fitText(q.v, x + 8 + kw + 6, y + 15, cw - kw - 20, 13, 10, true);
  });
}
/* ───────── 칸 꾸미기: 칸 바탕 · 직업 문양 · 떠오름 ───────── */
const selA = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
const scardK = i => { const L = SEL.lift[i] || 0; return 1 - (1 - L) * (1 - L); };   // 부드럽게 멈추게
function scardRect(i) { const k = scardK(i); return { x: scardX(i) - 4 * k, y: SCARD.y - 10 * k, w: SCARD.w + 8 * k, h: SCARD.h + 8 * k }; }
// gold: ★ 칭호를 단 칸 — 테두리만 금색 (고르지 않아도 얇은 금테)
function cardFrame(x, y, w, h, col, on, t, dashed = false, gold = false) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, dashed ? selA('#ffffff', on ? .08 : .03) : selA(col, on ? .26 : .1)); g.addColorStop(.5, on ? 'rgba(16,36,31,.95)' : 'rgba(7,17,14,.86)'); g.addColorStop(1, on ? 'rgba(9,22,19,.96)' : 'rgba(4,11,9,.86)');
  ctx.save(); if (on) { ctx.shadowColor = gold ? '#ffd24a' : col; ctx.shadowBlur = (dashed ? 8 : 14) + (dashed ? 3 : 6) * Math.sin(t * 3); } rr(x, y, w, h, 12, g); ctx.restore();
  ctx.save(); ctx.lineWidth = on ? 3 : 1.5; ctx.strokeStyle = gold ? (on ? '#ffd24a' : 'rgba(255,210,74,.85)') : on ? col : dashed ? 'rgba(255,176,90,.38)' : 'rgba(255,255,255,.16)';
  if (dashed) ctx.setLineDash([7, 5]);
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x + 1, y + 1, w - 2, h - 2, 12) : ctx.rect(x + 1, y + 1, w - 2, h - 2); ctx.stroke(); ctx.restore();
  if (on && !dashed) { ctx.fillStyle = selA('#ffffff', .12); ctx.fillRect(x + 14, y + 4, w - 28, 1); }   // 위쪽 반짝 선
}
// 직업 문양 (10×10 도트, 2px): c = 갈래 색
const EMBLEM = {
  aren: ['.........w', '........wb', '.......wb.', '......wb..', '.....wb...', '.g..wb....', '..gwb.....', '..hg......', '.h..g.....', 'c.........'],   // 곧은 검
  mujin: ['s.........', '.s.......w', '..s....ww.', '...c..w...', '....sw....', '....ws....', '..gw..s...', '..hg...s..', '.h......s.', 'c........g'],   // 휜 칼과 칼집
  serin: ['....h.....', '...hl.....', '..h.l.....', '.hc.l...g.', '.hwwwwwwwg', '.hc.l...g.', '.h..l.....', '..h.l.....', '...hl.....', '....h.....']   // 활과 화살
};
const EMB_COL = { w: '#eef6ff', b: '#93aabd', g: '#ffd24a', h: '#b07a3e', s: '#7a5a9a', l: '#dcd4bc' };
function drawEmblem(cls, x, y, col) {
  const E = EMBLEM[cls]; if (!E) return;
  for (const [dx, dy, a] of [[1, 1, .55], [0, 0, 1]]) E.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const k = r[i]; if (k === '.') continue; ctx.fillStyle = a < 1 ? `rgba(0,0,0,${a})` : k === 'c' ? col : EMB_COL[k]; ctx.fillRect(x + i * 2 + dx, y + j * 2 + dy, 2, 2); } });
}
function drawSlotCard(i, t) {
  const s = SAVE.slots[i], on = i === sel, R = scardRect(i), k = scardK(i), oy = R.y + 4 * k, cx = R.x + R.w / 2;
  const jb = s ? clsJob(s) : null, col = jb ? jb.color : '#ffb05a';
  const T = s ? titleOf(s) : null; cardFrame(R.x, R.y, R.w, R.h, col, on, t, !s, !!(T && T.star));
  ctx.textAlign = 'center';
  if (!s) {
    ctx.globalAlpha = on ? .6 + .4 * Math.sin(t * 4) : .35 + .15 * Math.sin(t * 2 + i); bigText('+', cx, oy + 120, 54, '#ffb05a'); ctx.globalAlpha = 1;
    ctx.font = `bold 14px ${FONT}`; ctx.fillStyle = on ? '#ffe9c4' : '#6f8580'; ctx.fillText('새 캐릭터', cx, oy + 160); return;
  }
  drawEmblem(s.cls, R.x + 8, R.y + 8, col);
  const lv = `Lv${s.lv}`; ctx.font = `bold 12px ${FONT}`; const bw = ctx.measureText(lv).width + 14;   // 레벨 배지
  rr(R.x + R.w - 8 - bw, R.y + 8, bw, 19, 9, on ? col : 'rgba(255,255,255,.13)');
  ctx.fillStyle = on ? '#0e1d18' : '#cfe0d8'; ctx.fillText(lv, R.x + R.w - 8 - bw / 2, R.y + 22);
  if (on) { ctx.save(); ctx.globalAlpha = .28 + .08 * Math.sin(t * 3); ell(cx, oy + 158, 48, 11, col); ctx.restore(); }   // 발밑 갈래 색 빛
  ell(cx, oy + 158, 38, 8, 'rgba(0,0,0,.4)');
  ctx.save(); ctx.beginPath(); ctx.roundRect ? ctx.roundRect(R.x + 2, R.y + 2, R.w - 4, R.h - 4, 11) : ctx.rect(R.x + 2, R.y + 2, R.w - 4, R.h - 4); ctx.clip();   // 포즈가 칸 밖으로 안 나가게
  drawHeroAt(s.cls, selHeroFrame(i, t), cx, oy + 158, 1.75, on ? 1 : .8, dyeOf(s), { key: 'card' + i, id: decoOf(s).b }); { const q = petOf(s); if (q) petDraw(ctx, q, 'sit', petAnim(q.id, 'sit', t), cx + 44, oy + 164, -1, 1.2, on ? 1 : .8); } ctx.restore();
  drawPlate(cx, oy + 196, s.name, null, decoOf(s), { max: R.w - 14, size: 15, a: on ? 1 : .72 }); ctx.textAlign = 'center';
  // 갈래 이름 리본 (양 끝이 V자로 파인 띠)
  ctx.font = `bold 12px ${FONT}`; const tw = Math.min(R.w - 30, Math.max(56, ctx.measureText(jb.name).width + 16)), x0 = cx - tw / 2, x1 = cx + tw / 2, ry = oy + 200, rh = 17;
  ctx.fillStyle = on ? col : selA(col, .22); ctx.beginPath();
  ctx.moveTo(x0 - 7, ry); ctx.lineTo(x1 + 7, ry); ctx.lineTo(x1 + 2, ry + rh / 2); ctx.lineTo(x1 + 7, ry + rh); ctx.lineTo(x0 - 7, ry + rh); ctx.lineTo(x0 - 2, ry + rh / 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = on ? '#0e1d18' : col; fitText(jb.name, cx, ry + 13, tw - 6, 12, 10, true);
  ctx.font = `12px ${FONT}`; ctx.fillStyle = on ? '#ffd84a' : '#7f918a'; ctx.fillText(`${s.gold.toLocaleString()} G`, cx, oy + 235);
  if (s.op) { rr(cx - 27, oy + 30, 54, 17, 8, '#7fe8d0'); ctx.font = `bold 11px ${FONT}`; ctx.fillStyle = '#0e2a24'; ctx.fillText('운영자', cx, oy + 43); }
}
function drawTitle(t) {
  panel(.45); ctx.textAlign = 'center';
  bigText('던전 브레이커', W / 2, 80, 42, '#fff1dc', '#7a2e10');
  if (SEL.mode === 'create') drawCreate(t); else drawList(t);
  if (SEL.msgT > 0) { ctx.globalAlpha = Math.min(1, SEL.msgT * 2); ctx.textAlign = 'center'; bigText(SEL.msg, W / 2, SEL.mode === 'create' ? 507 : 457, 17, SEL.msgC); ctx.globalAlpha = 1; }
  if (SEL.mode === 'del') drawDel();
}
function drawList(t) {
  ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#cfe0d8'; ctx.fillText(SAVE.slots.length ? '키울 캐릭터를 고르세요' : '처음이네요! 빈 칸을 골라 첫 캐릭터를 만들어요', W / 2, 105);
  const dt = Math.min(.1, Math.max(0, t - (SEL.lt || t))); SEL.lt = t;
  for (let i = 0; i < SLOT_MAX; i++) SEL.lift[i] = clamp((SEL.lift[i] || 0) + (i === sel ? dt : -dt) / .15, 0, 1);
  for (let i = 0; i < SLOT_MAX; i++) if (i !== sel) drawSlotCard(i, t);
  if (sel !== SEL.poseI) { SEL.poseI = sel; SEL.poseT = t; }   // 칸을 옮기면 승리 포즈부터
  drawSlotCard(sel, t);   // 고른 칸은 커지니까 맨 위에
  drawBoard(SAVE.slots[sel]);
  drawBtns(listBtns(), -1);
  ctx.textAlign = 'center'; ctx.font = `12px ${FONT}`; ctx.fillStyle = '#9fb3aa';
  ctx.fillText('← → 고르기 · Enter 시작/만들기 · Delete 지우기 · O 설정', W / 2, 526);
}
function drawCreate(t) {
  ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#cfe0d8'; ctx.fillText('새 캐릭터 만들기 — 직업을 고르고 이름을 지어 주세요', W / 2, 100);
  ORDER.forEach((id, i) => {
    const c = CHARS[id], on = i === SEL.cls, x = ccardX(i), y = CCARD.y, cx = x + CCARD.w / 2;
    cardFrame(x, y, CCARD.w, CCARD.h, c.color, on, t); drawEmblem(id, x + 10, y + 10, c.color);
    ell(cx, y + 156, 44, 9, 'rgba(0,0,0,.4)'); drawHeroIdle(id, cx, y + 156, 2, on, t, '', on ? dyeOf({ cls: id, job: '', dye: SEL.dye }) : null, on ? { key: 'make' + i, id: decoOf({ deco: SEL.deco }).b } : null);
    if (on) { const q = petOf({ pet: SEL.pet }); if (q) petDraw(ctx, q, 'sit', petAnim(q.id, 'sit', t), cx + 52, y + 162, -1, 1.4); }
    ctx.textAlign = 'center'; bigText(c.job, cx, y + 192, 24, on ? '#fff1dc' : '#9fb3aa');
    ctx.font = `12px ${FONT}`; ctx.fillStyle = on ? '#cfe0d8' : '#6f8580';
    const dl = c.desc.split(' · '); ctx.fillText(dl[0], cx, y + 214); if (dl[1]) ctx.fillText(dl.slice(1).join(' · '), cx, y + 230);
  });
  const c = CHARS[ORDER[SEL.cls]], jobs = JOBS[c.id] || [];
  ctx.textAlign = 'center'; ctx.font = `13px ${FONT}`; ctx.fillStyle = '#ffd98a';
  ctx.fillText(['A', 'S', 'D', 'F'].map(k => `${k} ${c.moves[c.keys[k]].name}`).join('  ·  ') + (jobs.length ? `   |   Lv20 전직: ${jobs.map(j => j.name).join(' · ')}` : ''), W / 2, 380);
  ctx.textAlign = 'right'; bigText('이름', W / 2 - 170, 434, 20, '#fff1dc');
  rr(W / 2 - 150, 404, 300, 44, 8, 'rgba(255,255,255,.08)');   // 이름 칸 (위에 HTML 입력 칸이 겹쳐요)
  drawBtns(createBtns(), OPM.make ? 2 : -1);
  ctx.textAlign = 'center'; ctx.font = `12px ${FONT}`; ctx.fillStyle = '#9fb3aa';
  ctx.fillText(`↑ ↓ 직업 고르기 · 이름은 ${NAME_MAX}글자까지 (한글 · 영어 · 숫자) · Tab 꾸미기 · Enter 만들기 · Esc 돌아가기`, W / 2, 530);
}
function drawDel() {
  const s = SAVE.slots[sel]; if (!s) return;
  ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, W, H);
  rr(W / 2 - 260, 170, 520, 216, 14, 'rgba(30,12,10,.97)'); ctx.strokeStyle = '#ff7a5a'; ctx.lineWidth = 2; ctx.strokeRect(W / 2 - 259, 171, 518, 214);
  ctx.textAlign = 'center'; bigText(`${s.name} (Lv${s.lv} ${clsJob(s).name})`, W / 2, 222, 24, '#fff1dc');
  ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#ffc8b0'; ctx.fillText('이 캐릭터를 지울까요?', W / 2, 256);
  ctx.font = `13px ${FONT}`; ctx.fillStyle = '#e0b8a8'; ctx.fillText('레벨 · 골드 · 장비가 모두 사라지고 되돌릴 수 없어요.', W / 2, 282);
  drawBtns(delBtns(), SEL.delYes ? 0 : 1);
  ctx.font = `12px ${FONT}`; ctx.fillStyle = '#9fb3aa'; ctx.fillText('← → 고르기 · Enter 정하기 · Esc 그만두기', W / 2, 372);
}
