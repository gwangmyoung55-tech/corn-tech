// 던전 브레이커 — 거울: 머리 · 겉옷 · 포인트 색 고르기 (여관 벽거울 · 장비 탭 「꾸미기」 · 새 캐릭터 「색 고르기」)
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요. (select.js 다음, 색 자료 · 칠하기는 dye.js)
/* MIR: null 닫힘 | { cls, job, d 입어 본 색, k 줄(0~2 부위 · 3 특별 · 4 단추), part 특별한 색을 입힐 부위, i 줄마다 커서, act 동작, buyT · buyId 사기 확인, msg, done(색) } */
let MIR = null;
const MW = { x: 90, y: 44, w: 780, h: 452 }, MRX = MW.x + 372, MSW = 40;   // 창 · 색 칸 줄의 왼쪽 · 칸 간격
const MROW = [MW.y + 78, MW.y + 134, MW.y + 190, MW.y + 254];
const MIR_ACT = [['서기', 'idle'], ['걷기', 'walk'], ['베기', 'atk']];
const mirList = r => r < 3 ? [null, ...DYE_LIST[DYE_K[r]]] : DYE_SP;
const mirSw = (r, i) => ({ x: MRX + i * MSW, y: MROW[r] - 17, w: 34, h: 34 });
const mirTab = r => ({ x: MRX - 118, y: MROW[r] - 20, w: 110, h: 40 });   // 부위 이름 (누르면 특별한 색이 그 부위로)
const mirActB = i => ({ x: MW.x + 26 + i * 70, y: MW.y + 330, w: 64, h: 32 });
const mirBuyB = { x: MW.x + MW.w - 134, y: MW.y + 308, w: 110, h: 36 };
const MIR_BTN = [['무작위', () => mirRandom()], ['원래대로', () => mirReset()], ['저장', () => mirSave()], ['닫기', () => mirClose()]];
const mirBtnB = i => ({ x: MRX - 118 + i * 124, y: MW.y + 380, w: 116, h: 44 });
const mirSay = (t, c = '#ffb0a0') => { MIR.msg = t; MIR.msgT = 2.6; MIR.msgC = c; };
function mirOpen(cls, job, dye, done) {
  const d = cleanDye(dye); MIR = { cls, job: job || '', d, k: 0, part: 0, i: [0, 0, 0, 0, 2], act: 0, at: 0, buyT: 0, buyId: '', msg: '', msgT: 0, msgC: '', done };
  mirSync(); keys.clear(); runReq = 0; sfx('coin');
}
function mirTown() { const s = slot(); if (s) mirOpen(s.cls, s.job, s.dye, d => { s.dye = d; writeSave(); townSay('새 모습이 됐어요!', '#ffd0e8'); }); }
function mirClose() { const f = MIR && MIR.quit; MIR = null; TOWN.lockT = Math.max(TOWN.lockT || 0, .12); sfx('coin'); if (f) f(); }
// 커서를 지금 입은 색에 맞추기
function mirSync() {
  const M = MIR; for (let r = 0; r < 3; r++) { const j = mirList(r).indexOf(M.d[DYE_K[r]] || null); if (j >= 0) M.i[r] = j; }
  const j = DYE_SP.indexOf(M.d[DYE_K[M.part]]); if (j >= 0) M.i[3] = j;
}
function mirWear(r, i) {   // r줄 i번째 색을 입어 보기 (잠긴 색도 입어 볼 수 있어요)
  const M = MIR, id = mirList(r)[i], part = r < 3 ? r : M.part; if (id === undefined) return;
  if (r < 3) M.part = r; M.i[r] = i; if (id) M.d[DYE_K[part]] = id; else delete M.d[DYE_K[part]];
  M.buyT = 0; M.msgT = 0; sfx('coin');
}
const mirLocked = () => DYE_K.map(k => MIR.d[k]).find(id => id && !dyeOwn(id));
// 색을 얻는 법
const dyeHow = id => { const q = DYES[id], a = q.a && ACH.find(z => z.id === q.a); return a ? `업적 「${a.n}」 — ${a.d}` : `${q.g.toLocaleString()} G`; };
function mirBuy() {
  const M = MIR, id = mirLocked(), s = slot(), q = DYES[id]; if (!id) return;
  if (!q.g) { mirSay(`「${q.n}」은 업적을 이루면 열려요`); sfx('deny'); return; }
  if (M.make || !s) { mirSay('산 색은 캐릭터를 만든 뒤 여관 거울에서 골라요'); sfx('deny'); return; }
  if (s.gold < q.g) { mirSay(`골드가 ${(q.g - s.gold).toLocaleString()} G 모자라요`); sfx('deny'); return; }
  if (!(M.buyT > 0 && M.buyId === id)) { M.buyT = 3; M.buyId = id; mirSay(`${q.g.toLocaleString()} G를 써요 — 한 번 더 누르면 사요`, '#ffd84a'); sfx('block'); return; }
  M.buyT = 0; if (dyeBuy(s, id)) { mirSay(`「${q.n}」 색을 샀어요! 모든 캐릭터가 쓸 수 있어요`, '#9fffe0'); sfx('open'); }
}
function mirRandom() {   // 가진 색 안에서만, 지금과 다르게
  const M = MIR, was = dyeTag(M.d);
  for (let n = 0; n < 9 && (n === 0 || dyeTag(M.d) === was); n++) DYE_K.forEach(k => { const L = [null, ...DYE_LIST[k], ...DYE_SP.filter(dyeOwn)], id = L[Math.floor(Math.random() * L.length)]; if (id) M.d[k] = id; else delete M.d[k]; });
  M.buyT = 0; M.msgT = 0; mirSync(); sfx('coin');
}
function mirReset() { MIR.d = {}; MIR.buyT = 0; mirSync(); mirSay('원래 색으로 돌렸어요 — 저장을 눌러야 바뀌어요', '#cfe0d8'); sfx('coin'); }
function mirSave() {
  const id = mirLocked(); if (id) { mirSay(`「${DYES[id].n}」은 아직 없는 색이에요 · ${dyeHow(id)}`); sfx('deny'); return; }
  const M = MIR; M.done(cleanDye(M.d)); mirClose(); sfx('open');
}
/* ───────── 입력 ───────── */
function mirInput(dt) {
  const M = MIR; M.at += dt; M.msgT = Math.max(0, M.msgT - dt); M.buyT = Math.max(0, M.buyT - dt);
  if (pressed.has('jump') || pressed.has('pause') || pressed.has('char') || pressed.has('menu')) { mirClose(); return; }
  if (pressed.has('up') || pressed.has('down')) { M.k = (M.k + (pressed.has('up') ? 4 : 1)) % 5; if (M.k < 3) { M.part = M.k; mirSync(); } sfx('coin'); }
  const dx = (pressed.has('right') ? 1 : 0) - (pressed.has('left') ? 1 : 0);
  if (dx) {
    if (M.k === 4) { M.i[4] = (M.i[4] + dx + MIR_BTN.length) % MIR_BTN.length; sfx('coin'); }
    else { const n = mirList(M.k).length; let i = M.i[M.k]; const worn = (M.d[DYE_K[M.part]] || null) === mirList(M.k)[i]; if (worn) i = (i + dx + n) % n; mirWear(M.k, i); }   // 안 입은 줄은 커서 자리부터
  }
  if (pressed.has('A')) { M.act = (M.act + 1) % 3; M.at = 0; sfx('coin'); }
  if (pressed.has('atk') || pressed.has('start')) {
    if (M.k === 4) MIR_BTN[M.i[4]][1]();
    else if ((M.d[DYE_K[M.part]] || null) !== mirList(M.k)[M.i[M.k]]) mirWear(M.k, M.i[M.k]);
    else if (mirLocked()) mirBuy(); else { M.k = 4; M.i[4] = 2; sfx('coin'); }   // 고른 뒤 한 번 더 → 저장 단추로
  }
}
function mirClick(lx, ly) {
  const M = MIR;
  for (let r = 0; r < 4; r++) {
    for (let i = 0; i < mirList(r).length; i++) { const b = mirSw(r, i); if (lx >= b.x - 3 && lx < b.x + b.w + 3 && ly >= b.y - 6 && ly < b.y + b.h + 6) { M.k = r; mirWear(r, i); return; } }
    if (r < 3 && vHit(mirTab(r), lx, ly)) { M.k = M.part = r; mirSync(); sfx('coin'); return; }
  }
  for (let i = 0; i < 3; i++) if (vHit(mirActB(i), lx, ly)) { M.act = i; M.at = 0; sfx('coin'); return; }
  if (mirLocked() && vHit(mirBuyB, lx, ly)) { mirBuy(); return; }
  for (let i = 0; i < MIR_BTN.length; i++) if (vHit(mirBtnB(i), lx, ly)) { M.k = 4; M.i[4] = i; MIR_BTN[i][1](); return; }
}
/* ───────── 그리기 ───────── */
function mirFrame() {   // 지금 동작의 칸
  const M = MIR, S = SHEETS[M.cls], row = r => jobRowFor(M.cls, M.job, [r, 0])[0], loop = (r, f) => { const q = row(r); return [q, Math.floor(M.at * f) % S[q].length]; };
  if (M.act === 0) return loop('idle', 8); if (M.act === 1) return loop('walk', 10);
  const L = ['atk1', 'atk2', 'atk3', 'idle'].map(row), n = L.map(q => S[q].length); let i = Math.floor(M.at * 12) % n.reduce((a, b) => a + b, 0), r = 0; while (i >= n[r]) i -= n[r++]; return [L[r], i];
}
function mirSwatch(b, id, on, worn, t) {
  const x = b.x + b.w / 2, y = b.y + b.h / 2, r = 14;
  if (on) { ctx.save(); ctx.globalAlpha = .5 + .2 * Math.sin(t * 5); circ(x, y, r + 6, '#ffb05a'); ctx.restore(); }
  circ(x, y, r + 2, worn ? '#fff6d8' : 'rgba(0,0,0,.55)');
  if (!id) { circ(x, y, r, '#26332f'); ctx.strokeStyle = '#cfe0d8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 7, y + 7); ctx.lineTo(x + 7, y - 7); ctx.stroke(); return; }
  const q = DYES[id], g = ctx.createLinearGradient(x + 9, y + 11, x - 8, y - 11);
  if (DYE_SP.includes(id)) q.r.forEach(([k, c]) => g.addColorStop(clamp((k - .1) / 1.4, 0, 1), c)); else { g.addColorStop(0, q.col); g.addColorStop(.7, q.col); g.addColorStop(1, '#ffffff'); }
  circ(x, y, r, g);
  if (!dyeOwn(id)) { circ(x, y, r, 'rgba(6,14,12,.5)'); rr(x - 6, y - 2, 12, 9, 2, '#fff1dc'); ctx.strokeStyle = '#fff1dc'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y - 2, 4, Math.PI, 0); ctx.stroke(); }
}
function drawMirror(t) {
  const M = MIR, box = (b, txt, on, col, size = 15) => { rr(b.x, b.y, b.w, b.h, 9, on ? 'rgba(255,154,60,.92)' : 'rgba(44,70,60,.95)'); if (on) { ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = 1.5; ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2); } ctx.textAlign = 'center'; ctx.font = `bold ${size}px ${FONT}`; ctx.fillStyle = on ? '#2a1206' : col || '#fff1dc'; ctx.fillText(txt, b.x + b.w / 2, b.y + b.h / 2 + 5); };
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.62)'; ctx.fillRect(0, 0, W, H);
  rr(MW.x, MW.y, MW.w, MW.h, 16, 'rgba(8,20,18,.98)'); ctx.strokeStyle = 'rgba(255,208,150,.55)'; ctx.lineWidth = 2; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(MW.x + 1, MW.y + 1, MW.w - 2, MW.h - 2, 15); else ctx.rect(MW.x + 1, MW.y + 1, MW.w - 2, MW.h - 2); ctx.stroke();
  ctx.textAlign = 'left'; bigText('거울', MW.x + 26, MW.y + 38, 24, '#fff1dc');
  // 왼쪽: 나무 테 거울 속 내 캐릭터 · 얼굴 · 동작
  const G0 = { x: MW.x + 26, y: MW.y + 54, w: 204, h: 264 }; rr(G0.x, G0.y, G0.w, G0.h, 14, '#7a4d28'); rr(G0.x + 4, G0.y + 4, G0.w - 8, G0.h - 8, 11, '#a56c3a');
  const g = ctx.createLinearGradient(G0.x, G0.y, G0.x + G0.w, G0.y + G0.h); g.addColorStop(0, '#5b7480'); g.addColorStop(.5, '#40545f'); g.addColorStop(1, '#2d3c46'); rr(G0.x + 10, G0.y + 10, G0.w - 20, G0.h - 20, 8, g);
  ctx.save(); ctx.beginPath(); ctx.rect(G0.x + 10, G0.y + 10, G0.w - 20, G0.h - 20); ctx.clip();
  poly('rgba(255,255,255,.07)', [[G0.x + 30, G0.y], [G0.x + 80, G0.y], [G0.x + 10, G0.y + 150], [G0.x + 10, G0.y + 50]]);
  const cx = G0.x + G0.w / 2, by = G0.y + G0.h - 36, d = dyeOf({ cls: M.cls, job: M.job, dye: M.d }); ell(cx, by, 56, 10, 'rgba(0,0,0,.35)'); drawHeroAt(M.cls, mirFrame(), cx - (M.act === 2 ? 14 : 0), by, 2.4, 1, d); ctx.restore();
  MIR_ACT.forEach((q, i) => box(mirActB(i), q[0], M.act === i, '#cfe0d8', 14));
  // 오른쪽: 부위 줄
  for (let r = 0; r < 4; r++) {
    const b = mirTab(r), sel = r < 3 && M.part === r;
    if (r < 3) { rr(b.x, b.y, b.w, b.h, 8, sel ? 'rgba(255,176,90,.22)' : 'rgba(255,255,255,.05)'); ctx.textAlign = 'left'; ctx.fillStyle = sel ? '#ffd98a' : '#cfe0d8'; fitText(dyeName(M.cls, M.job, DYE_K[r]), b.x + 10, b.y + 25, b.w - 16, 15, 11, true); }
    else { ctx.textAlign = 'left'; ctx.fillStyle = '#ffd98a'; ctx.font = `bold 15px ${FONT}`; ctx.fillText('특별한 색', b.x + 10, b.y + 18); ctx.fillStyle = '#9fb3aa'; fitText(`→ ${dyeName(M.cls, M.job, DYE_K[M.part])}`, b.x + 10, b.y + 35, b.w - 16, 12, 10); }
    mirList(r).forEach((id, i) => mirSwatch(mirSw(r, i), id, M.k === r && M.i[r] === i, (M.d[DYE_K[r < 3 ? r : M.part]] || null) === id, t));
  }
  // 얼굴 · 지금 색 · 얻는 법
  const F = { x: MRX - 118, y: MW.y + 288, s: 76 }; rr(F.x, F.y, F.s, F.s, 10, 'rgba(255,255,255,.08)'); drawCutFace({ cls: M.cls, job: M.job, dye: M.d }, F.x, F.y, F.s);
  const tx = F.x + F.s + 14, lock = mirLocked(), nm = id => id ? DYES[id].n : '원래 색', tw = MW.x + MW.w - 24 - tx;
  ctx.textAlign = 'left'; ctx.fillStyle = '#fff1dc'; fitText(DYE_K.map(k => `${dyeName(M.cls, M.job, k)} ${nm(M.d[k])}`).join('  /  '), tx, F.y + 18, tw, 14, 10, true);
  if (lock) {
    const q = DYES[lock]; ctx.fillStyle = q.g ? '#ffd84a' : '#ffb05a'; fitText(`🔒 ${q.n} — ${q.g ? dyeHow(lock) : dyeHow(lock).split(' — ')[0]}`, tx, F.y + 42, tw - 122, 14, 10, true);
    ctx.fillStyle = '#9fb3aa'; fitText(q.g ? '입어 보는 중이에요' : dyeHow(lock).split(' — ')[1] || '', tx, F.y + 63, tw - 122, 12, 10);
    if (q.g) box(mirBuyB, M.buyT > 0 ? '정말 사기?' : '사기', false, '#ffd84a');
  } else { ctx.fillStyle = '#9fb3aa'; fitText('산 색 · 업적으로 연 색은 모든 캐릭터가 함께 써요', tx, F.y + 42, tw, 12, 10); }
  MIR_BTN.forEach((q, i) => box(mirBtnB(i), q[0], M.k === 4 && M.i[4] === i, i === 2 ? '#9fffe0' : '#fff1dc', 16));
  ctx.textAlign = 'center'; ctx.font = `12px ${FONT}`; ctx.fillStyle = '#9fb3aa';
  if (M.msgT > 0) { ctx.fillStyle = M.msgC; fitText(M.msg, MW.x + 508, MW.y + 442, 500, 14, 11, true); }
  else if (!touchUI()) fitText('↑ ↓ 줄 · ← → 색 · Z 정하기 · A 동작 · X 닫기', MW.x + 508, MW.y + 442, 500, 12, 10);
  ctx.restore();
}
// 여관 벽거울 (drawRoom — 도트 화면)
function mirWall(x, y) {
  rr(x - 13, y, 26, 72, 6, '#4a2c16'); rr(x - 11, y + 2, 22, 68, 5, '#8a5a30'); rr(x - 8, y + 5, 16, 62, 3, '#6f8b98'); rr(x - 8, y + 5, 16, 30, 3, '#8fabb6');
  poly('rgba(255,255,255,.4)', [[x - 6, y + 22], [x + 4, y + 8], [x + 7, y + 8], [x - 6, y + 28]]); rr(x - 4, y - 4, 8, 6, 2, '#c08a4a');
}
