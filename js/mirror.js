// 던전 브레이커 — 거울: 「색 · 등 · 이름표 · 펫」 고르기 (여관 벽거울 · 장비 탭 「꾸미기」 · 새 캐릭터 「꾸미기」)
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요. (select.js 다음, 색 자료 · 칠하기는 dye.js, 등 장식 · 이름표는 deco.js, 펫은 pet.js)
/* MIR: null 닫힘 | { cls, job, d 입어 본 색, k 줄(0~2 부위 · 3 특별 · 4 단추), part 특별한 색을 입힐 부위, i 줄마다 커서, act 동작, buyT · buyId 사기 확인, msg, done(색, 꾸미기) }
   tab 0 색 · 1 등 · 2 이름표 · 3 펫(p = slot.pet 모양, 펫 그림이 하나라도 있을 때만) | e 달아 본 것(deco) | r · c 등 · 이름표 탭의 커서(줄 · 칸, 마지막 줄은 단추) | name · T 이름표에 쓸 이름 · 칭호 */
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
function mirOpen(cls, job, dye, done, o = {}) {
  const d = cleanDye(dye); MIR = { cls, job: job || '', d, k: 0, part: 0, i: [0, 0, 0, 0, 2], act: 0, at: 0, buyT: 0, buyId: '', msg: '', msgT: 0, msgC: '', done, tab: 0, e: cleanDeco(o.deco), p: cleanPet(o.pet), r: 0, c: 0, name: o.name || '내 이름', T: o.T || null };
  mirSync(); keys.clear(); runReq = 0; sfx('coin');
}
function mirTown() { const s = slot(); if (s) mirOpen(s.cls, s.job, s.dye, (d, k, q) => { s.dye = d; s.deco = k; s.pet = q; writeSave(); townSay('새 모습이 됐어요!', '#ffd0e8'); }, { deco: s.deco, pet: s.pet, name: shownName(s), T: titleOf(s) }); }
function mirClose() { mirNameEnd(false); const f = MIR && MIR.quit; MIR = null; TOWN.lockT = Math.max(TOWN.lockT || 0, .12); sfx('coin'); if (f) f(); }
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
const mirQ = id => DYES[id] || DECO[id] || PETS[id], mirOwn = id => DYES[id] ? dyeOwn(id) : PETS[id] ? petOwn(id) : decoOwn(id);
const mirLockOf = tab => (tab === 0 ? DYE_K.map(k => MIR.d[k]) : tab === 1 ? [MIR.e.b] : tab === 2 ? [MIR.e.f, MIR.e.n] : [MIR.p.id]).find(id => id && !mirOwn(id));
const mirLocked = () => mirLockOf(MIR.tab);   // 보고 있는 탭에서 아직 없는 것
/* ───────── 등 · 이름표 탭 ───────── */
const MIR_TABS = ['색', '등', '이름표', '펫'], mirTabs = () => petList().length ? 4 : 3;
const mirTop = i => ({ x: MRX - 118 + i * 124, y: MW.y + 12, w: 116, h: 36 });
const mirRows = () => { const L = MIR.tab === 1 ? DECO_LIST.b : DECO_LIST.f, R = [L.slice(0, 4), L.slice(4)]; if (MIR.tab === 2) R.push(DECO_LIST.n); return R; };
const mirKey = r => MIR.tab === 1 ? 'b' : r === 2 ? 'n' : 'f';
const mirTile = (r, c) => MIR.tab === 1 ? { x: MRX - 118 + c * 124, y: MW.y + 60 + r * 108, w: 116, h: 100 } : r < 2 ? { x: MRX - 118 + c * 124, y: MW.y + 60 + r * 74, w: 116, h: 66 } : { x: MRX - 36 + c * 69, y: MW.y + 212, w: 63, h: 54 };
const mirE = k => MIR.e[k] || DECO_DEF[k];
function mirGo(tab) { const M = MIR; M.tab = tab; M.buyT = 0; M.msgT = 0; M.r = M.c = 0; if (tab === 3) mirPetSync(); else if (tab) mirRows().forEach((L, r) => { const c = L.indexOf(mirE(mirKey(r))); if (c >= 0 && r < 2) { M.r = r; M.c = c; } }); else mirSync(); sfx('coin'); }
function mirPut(r, c) { const M = MIR, id = mirRows()[r][c]; if (id === undefined) return; const k = mirKey(r); M.r = r; M.c = c; if (id === DECO_DEF[k]) delete M.e[k]; else M.e[k] = id; M.buyT = 0; M.msgT = 0; sfx('coin'); }
function mirInputDeco() {
  const M = MIR, R = mirRows(), n = R.length, len = r => r === n ? MIR_BTN.length : R[r].length, worn = () => R[M.r][M.c] === mirE(mirKey(M.r));
  const dy = (pressed.has('down') ? 1 : 0) - (pressed.has('up') ? 1 : 0), dx = (pressed.has('right') ? 1 : 0) - (pressed.has('left') ? 1 : 0);
  if (dy) { M.r = (M.r + dy + n + 1) % (n + 1); const w = M.r < n && R[M.r].indexOf(mirE(mirKey(M.r))); M.c = M.r === n ? 2 : w >= 0 ? w : Math.min(M.c, len(M.r) - 1); sfx('coin'); }
  if (dx) { if (M.r === n) { M.c = (M.c + dx + len(n)) % len(n); sfx('coin'); } else mirPut(M.r, worn() ? (M.c + dx + len(M.r)) % len(M.r) : M.c); }
  if (pressed.has('atk') || pressed.has('start')) { if (M.r === n) MIR_BTN[M.c][1](); else if (!worn()) mirPut(M.r, M.c); else if (mirLocked()) mirBuy(); else { M.r = n; M.c = 2; sfx('coin'); } }
}
// 색을 얻는 법
const dyeHow = id => { const q = mirQ(id), a = q.a && ACH.find(z => z.id === q.a); return a ? `업적 「${a.n}」 — ${a.d}` : `${q.g.toLocaleString()} G`; };
function mirBuy() {
  const M = MIR, id = mirLocked(), s = slot(), q = mirQ(id); if (!id) return;
  if (!q.g) { mirSay(`「${q.n}」은 업적을 이루면 열려요`); sfx('deny'); return; }
  if (M.make || !s) { mirSay('골드로 사는 것은 캐릭터를 만든 뒤 여관 거울에서 골라요'); sfx('deny'); return; }
  if (s.gold < q.g) { mirSay(`골드가 ${(q.g - s.gold).toLocaleString()} G 모자라요`); sfx('deny'); return; }
  if (!(M.buyT > 0 && M.buyId === id)) { M.buyT = 3; M.buyId = id; mirSay(`${q.g.toLocaleString()} G를 써요 — 한 번 더 누르면 사요`, '#ffd84a'); sfx('block'); return; }
  M.buyT = 0; if (DYES[id] ? dyeBuy(s, id) : PETS[id] ? petBuy(s, id) : decoBuy(s, id)) { mirSay(`「${q.n}」을 샀어요! 모든 캐릭터가 쓸 수 있어요`, '#9fffe0'); sfx('open'); }
}
function mirRandom() {   // 가진 색 안에서만, 지금과 다르게
  const M = MIR, was = dyeTag(M.d); if (M.tab === 3) { mirPetRandom(); return; }
  if (M.tab) {
    const was = JSON.stringify(M.e), K = M.tab === 1 ? ['b'] : ['f', 'n'];
    for (let n = 0; n < 9 && (n === 0 || JSON.stringify(M.e) === was); n++) { for (const k of K) { const L = DECO_LIST[k].filter(decoOwn); M.e[k] = L[Math.floor(Math.random() * L.length)]; } M.e = cleanDeco(M.e); }
    mirGo(M.tab); return;
  }
  for (let n = 0; n < 9 && (n === 0 || dyeTag(M.d) === was); n++) DYE_K.forEach(k => { const L = [null, ...DYE_LIST[k], ...DYE_SP.filter(dyeOwn)], id = L[Math.floor(Math.random() * L.length)]; if (id) M.d[k] = id; else delete M.d[k]; });
  M.buyT = 0; M.msgT = 0; mirSync(); sfx('coin');
}
function mirReset() {
  if (MIR.tab === 3) { delete MIR.p.id; mirGo(3); mirSay('펫 없이 — 저장을 눌러야 바뀌어요', '#cfe0d8'); return; }
  if (MIR.tab) { for (const k of MIR.tab === 1 ? ['b'] : ['f', 'n']) delete MIR.e[k]; mirGo(MIR.tab); mirSay('처음 모습으로 돌렸어요 — 저장을 눌러야 바뀌어요', '#cfe0d8'); return; }
  MIR.d = {}; MIR.buyT = 0; mirSync(); mirSay('원래 색으로 돌렸어요 — 저장을 눌러야 바뀌어요', '#cfe0d8'); sfx('coin'); }
function mirSave() {
  const bad = [MIR.tab, 0, 1, 2, 3].find(i => mirLockOf(i));   // 모든 탭을 한꺼번에: 아직 없는 것이 있으면 그 탭으로
  if (bad !== undefined) { const id = mirLockOf(bad); if (bad !== MIR.tab) mirGo(bad); mirSay(`「${mirQ(id).n}」은 아직 없어요 · ${dyeHow(id)}`); sfx('deny'); return; }
  const M = MIR; M.done(cleanDye(M.d), cleanDeco(M.e), cleanPet(M.p)); mirClose(); sfx('open');
}
/* ───────── 입력 ───────── */
function mirInput(dt) {
  const M = MIR; M.at += dt; M.msgT = Math.max(0, M.msgT - dt); M.buyT = Math.max(0, M.buyT - dt);
  if (M.nm) { if (pressed.has('start')) mirNameEnd(true); else if (pressed.has('pause')) mirNameEnd(false); return; }   // 펫 이름 짓는 중
  if (pressed.has('jump') || pressed.has('pause') || pressed.has('char') || pressed.has('menu')) { mirClose(); return; }
  if (pressed.has('A')) { M.act = (M.act + 1) % 3; M.at = 0; sfx('coin'); }
  if (pressed.has('Q') || pressed.has('E')) { const n = mirTabs(); mirGo((M.tab + (pressed.has('Q') ? n - 1 : 1)) % n); return; }
  if (M.tab === 3) { mirInputPet(); return; }
  if (M.tab) { mirInputDeco(); return; }
  if (pressed.has('up') || pressed.has('down')) { M.k = (M.k + (pressed.has('up') ? 4 : 1)) % 5; if (M.k < 3) { M.part = M.k; mirSync(); } sfx('coin'); }
  const dx = (pressed.has('right') ? 1 : 0) - (pressed.has('left') ? 1 : 0);
  if (dx) {
    if (M.k === 4) { M.i[4] = (M.i[4] + dx + MIR_BTN.length) % MIR_BTN.length; sfx('coin'); }
    else { const n = mirList(M.k).length; let i = M.i[M.k]; const worn = (M.d[DYE_K[M.part]] || null) === mirList(M.k)[i]; if (worn) i = (i + dx + n) % n; mirWear(M.k, i); }   // 안 입은 줄은 커서 자리부터
  }
  if (pressed.has('atk') || pressed.has('start')) {
    if (M.k === 4) MIR_BTN[M.i[4]][1]();
    else if ((M.d[DYE_K[M.part]] || null) !== mirList(M.k)[M.i[M.k]]) mirWear(M.k, M.i[M.k]);
    else if (mirLocked()) mirBuy(); else { M.k = 4; M.i[4] = 2; sfx('coin'); }   // 고른 뒤 한 번 더 → 저장 단추로
  }
}
function mirClick(lx, ly) {
  const M = MIR; if (M.nm) { mirNameEnd(true); return; }
  for (let i = 0; i < mirTabs(); i++) if (vHit(mirTop(i), lx, ly)) { mirGo(i); return; }
  if (M.tab === 3) { if (mirPetClick(lx, ly)) return; }
  else if (M.tab) { const R = mirRows(); for (let r = 0; r < R.length; r++) for (let c = 0; c < R[r].length; c++) if (vHit(mirTile(r, c), lx, ly)) { mirPut(r, c); return; } }
  else for (let r = 0; r < 4; r++) {
    for (let i = 0; i < mirList(r).length; i++) { const b = mirSw(r, i); if (lx >= b.x - 3 && lx < b.x + b.w + 3 && ly >= b.y - 6 && ly < b.y + b.h + 6) { M.k = r; mirWear(r, i); return; } }
    if (r < 3 && vHit(mirTab(r), lx, ly)) { M.k = M.part = r; mirSync(); sfx('coin'); return; }
  }
  for (let i = 0; i < 3; i++) if (vHit(mirActB(i), lx, ly)) { M.act = i; M.at = 0; sfx('coin'); return; }
  if (mirLocked() && vHit(mirBuyB, lx, ly)) { mirBuy(); return; }
  for (let i = 0; i < MIR_BTN.length; i++) if (vHit(mirBtnB(i), lx, ly)) { if (M.tab) { M.r = M.tab === 3 ? mirPetRows().length : mirRows().length; M.c = i; } else { M.k = 4; M.i[4] = i; } MIR_BTN[i][1](); return; }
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
  const cx = G0.x + G0.w / 2, by = G0.y + G0.h - 36, d = dyeOf({ cls: M.cls, job: M.job, dye: M.d }); ell(cx, by, 56, 10, 'rgba(0,0,0,.35)'); drawHeroAt(M.cls, mirFrame(), cx - (M.act === 2 ? 14 : 0), by, 2.4, 1, d, { key: 'mir', id: mirE('b') });
  const D = decoOf({ deco: M.e }, true); drawPlate(cx, by - 176, M.name, M.T, D, { max: G0.w - 28 }); { const q = petOf({ pet: M.p }, true); if (q) petDraw(ctx, q, M.act === 1 ? 'walk' : M.act === 2 ? 'joy' : 'sit', petAnim(q.id, M.act === 1 ? 'walk' : M.act === 2 ? 'joy' : 'sit', M.at), cx + 62, by + 12, M.act === 1 ? 1 : -1, 2.1); } ctx.restore();
  MIR_ACT.forEach((q, i) => box(mirActB(i), q[0], M.act === i, '#cfe0d8', 14));
  MIR_TABS.slice(0, mirTabs()).forEach((n, i) => box(mirTop(i), n, M.tab === i, '#cfe0d8', 16));
  if (M.tab === 3) drawMirPet(t, box); else if (M.tab) drawMirDeco(t, box); else drawMirDye(t, box);
  const at = M.tab ? M.r === (M.tab === 3 ? mirPetRows() : mirRows()).length ? M.c : -1 : M.k === 4 ? M.i[4] : -1; MIR_BTN.forEach((q, i) => box(mirBtnB(i), q[0], at === i, i === 2 ? '#9fffe0' : '#fff1dc', 16));
  ctx.textAlign = 'center'; ctx.font = `12px ${FONT}`; ctx.fillStyle = '#9fb3aa';
  if (M.msgT > 0) { ctx.fillStyle = M.msgC; fitText(M.msg, MW.x + 508, MW.y + 442, 500, 14, 11, true); }
  else if (!touchUI()) fitText('Q E 탭 · ↑ ↓ 줄 · ← → 고르기 · Z 정하기 · A 동작 · X 닫기', MW.x + 508, MW.y + 442, 500, 12, 10);
  ctx.restore();
}
function drawMirDye(t, box) {   // 색 탭
  const M = MIR;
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
    mirLockInfo(lock, tx, F.y + 42, tw, box);
  } else { ctx.fillStyle = '#9fb3aa'; fitText('산 색 · 업적으로 연 색은 모든 캐릭터가 함께 써요', tx, F.y + 42, tw, 12, 10); }
}
// 잠긴 것 안내 · 사기 단추 (세 탭이 같이 써요)
function mirLockInfo(lock, tx, y, tw, box) {
  const q = mirQ(lock); ctx.textAlign = 'left'; ctx.fillStyle = q.g ? '#ffd84a' : '#ffb05a'; fitText(`🔒 ${q.n} — ${q.g ? dyeHow(lock) : dyeHow(lock).split(' — ')[0]}`, tx, y, tw - 122, 14, 10, true);
  ctx.fillStyle = '#9fb3aa'; fitText(q.g ? '미리 보는 중이에요' : dyeHow(lock).split(' — ')[1] || '', tx, y + 21, tw - 122, 12, 10);
  if (q.g) box(mirBuyB, MIR.buyT > 0 ? '정말 사기?' : '사기', false, '#ffd84a');
}
function drawMirDeco(t, box) {   // 등 · 이름표 탭
  const M = MIR, R = mirRows();
  R.forEach((L, r) => L.forEach((id, c) => {
    const b = mirTile(r, c), k = mirKey(r), q = DECO[id], worn = mirE(k) === id, on = M.r === r && M.c === c, own = decoOwn(id), cx = b.x + b.w / 2;
    rr(b.x, b.y, b.w, b.h, 9, worn ? 'rgba(255,176,90,.24)' : 'rgba(255,255,255,.06)');
    if (on || worn) { ctx.strokeStyle = on ? '#ffe07a' : 'rgba(255,217,138,.6)'; ctx.lineWidth = on ? 2.5 : 1.5; ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2); }
    if (k === 'b') {
      if (id) { ctx.save(); ctx.beginPath(); ctx.rect(b.x + 2, b.y + 2, b.w - 4, b.h - 24); ctx.clip(); BACK_ART[id]((col, a, x, y, w, h) => { ctx.globalAlpha = a * (own ? 1 : .5); ctx.fillStyle = col; ctx.fillRect(cx + 16 + Math.round(x) * 1.25, b.y + 40 + Math.round(y) * 1.25, w * 1.25, h * 1.25); }, t); ctx.restore(); }
      else { ctx.strokeStyle = '#cfe0d8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, b.y + 38, 13, 0, 7); ctx.moveTo(cx - 9, b.y + 47); ctx.lineTo(cx + 9, b.y + 29); ctx.stroke(); }
    } else if (k === 'f') drawPlate(cx, b.y + 38, '이름', null, { f: id, n: mirE('n') }, { size: 13, a: own ? 1 : .55 });
    else { circ(cx, b.y + 20, 12, 'rgba(0,0,0,.5)'); circ(cx, b.y + 20, 10, q.col); }
    ctx.textAlign = 'center'; ctx.fillStyle = worn ? '#ffd98a' : '#cfe0d8'; fitText((own ? '' : '🔒 ') + (id ? q.n : '없음'), cx, b.y + b.h - 8, b.w - 8, 13, 10, true);
  }));
  if (M.tab === 2) { ctx.textAlign = 'left'; ctx.fillStyle = '#ffd98a'; ctx.font = `bold 15px ${FONT}`; ctx.fillText('이름 색', MRX - 110, MW.y + 244); }
  const tx = MRX - 114, tw = MW.x + MW.w - 24 - tx, lock = mirLocked(); if (lock) { mirLockInfo(lock, tx, MW.y + 322, tw, box); return; }
  const own = mirE(M.tab === 1 ? 'b' : 'f'); ctx.textAlign = 'left'; ctx.fillStyle = '#fff1dc'; fitText(M.tab === 1 ? (own ? DECO[own].n : '등 장식 없음') : `${DECO[own].n}${own === 'f_none' ? '' : ' 틀'} · ${DECO[mirE('n')].n} 이름`, tx, MW.y + 322, tw, 14, 11, true);
  ctx.fillStyle = '#9fb3aa'; fitText(M.tab === 1 ? '던전에서는 싸움을 가리지 않게 조금 흐려져요' : '이름표는 마을에서 보여요 · 칭호는 기록 탭의 업적에서 달아요', tx, MW.y + 343, tw, 12, 10);
}
/* ───────── 펫 탭 ─────────
   줄: 펫 칸 5개씩(첫 칸은 없음) · 데리고 있으면 [이름 바꾸기, 털색 6] · 단추 */
const mirPetRows = () => { const L = [null, ...petList()], R = []; for (let i = 0; i < L.length; i += 5) R.push(L.slice(i, i + 5)); if (MIR.p.id) R.push(['name', 0, 1, 2, 3, 4, 5]); return R; };
const mirPetLast = r => !!MIR.p.id && r === mirPetRows().length - 1;   // 이름 · 털색 줄인지
const mirPetTile = (r, c) => mirPetLast(r) ? c ? { x: MRX + 90 + (c - 1) * 46, y: MW.y + 262, w: 42, h: 42 } : { x: MRX - 118, y: MW.y + 262, w: 196, h: 42 } : { x: MRX - 118 + c * 99, y: MW.y + 56 + r * 67, w: 95, h: 63 };
const mirPetV = () => (MIR.p.m || {})[MIR.p.id] || {};
function mirPetSync() { const M = MIR; mirPetRows().forEach((L, r) => { const c = L.indexOf(M.p.id || null); if (c >= 0) { M.r = r; M.c = c; } }); }
function mirPetSet(k, v) { const M = MIR, id = M.p.id; if (!id) return; M.p.m = M.p.m || {}; M.p.m[id] = { ...M.p.m[id], [k]: v }; M.p = cleanPet(M.p); }
function mirPetPut(r, c) {   // 고르기 (잠긴 펫도 미리 볼 수 있어요)
  const M = MIR, v = mirPetRows()[r][c]; if (v === undefined) return; const last = mirPetLast(r); M.r = r; M.c = c; M.buyT = 0; M.msgT = 0; sfx('coin');
  if (!last) { if (v) M.p.id = v; else delete M.p.id; } else if (v !== 'name') mirPetSet('c', v);
}
function mirInputPet() {
  const M = MIR, R = mirPetRows(), n = R.length, last = mirPetLast(M.r), worn = () => last ? M.c - 1 === (mirPetV().c || 0) : R[M.r][M.c] === (M.p.id || null);
  const dy = (pressed.has('down') ? 1 : 0) - (pressed.has('up') ? 1 : 0), dx = (pressed.has('right') ? 1 : 0) - (pressed.has('left') ? 1 : 0);
  if (dy) { M.r = (M.r + dy + n + 1) % (n + 1); M.c = M.r === n ? 2 : mirPetLast(M.r) ? 0 : Math.max(0, R[M.r].includes(M.p.id || null) ? R[M.r].indexOf(M.p.id || null) : Math.min(M.c, R[M.r].length - 1)); sfx('coin'); return; }
  if (dx) { if (M.r === n) { M.c = (M.c + dx + MIR_BTN.length) % MIR_BTN.length; sfx('coin'); } else { const c = !last && !worn() ? M.c : (M.c + dx + R[M.r].length) % R[M.r].length; mirPetPut(M.r, c); } return; }
  if (pressed.has('atk') || pressed.has('start')) {
    if (M.r === n) MIR_BTN[M.c][1](); else if (last && M.c === 0) mirNameOpen(); else if (!worn()) mirPetPut(M.r, M.c); else if (mirLocked()) mirBuy(); else { M.r = n; M.c = 2; sfx('coin'); }
  }
}
function mirPetClick(lx, ly) {
  const R = mirPetRows(); for (let r = 0; r < R.length; r++) for (let c = 0; c < R[r].length; c++) if (vHit(mirPetTile(r, c), lx, ly)) { const nm = mirPetLast(r) && c === 0; mirPetPut(r, c); if (nm) mirNameOpen(); return true; }
  return false;
}
function mirPetRandom() {
  const M = MIR, L = petList().filter(petOwn), was = M.p.id + '/' + (mirPetV().c || 0); if (!L.length) return;
  for (let n = 0; n < 9 && (n === 0 || M.p.id + '/' + (mirPetV().c || 0) === was); n++) { M.p.id = L[Math.floor(Math.random() * L.length)]; mirPetSet('c', Math.floor(Math.random() * PET_COAT.length)); }
  mirGo(3);
}
// 이름 짓기: 캐릭터 이름 칸(select.js nameIn)을 잠깐 빌려 써요
function mirNameOpen() { const M = MIR; if (!M.p.id || M.nm) return; M.nm = { keep: nameIn.value, hint: nameIn.placeholder }; nameIn.value = mirPetV().n || ''; nameIn.placeholder = `${PETS[M.p.id].n} (8글자까지)`; pressed.clear(); showName(); sfx('coin'); }
function mirNameEnd(ok) { const M = MIR; if (!M || !M.nm) return; const v = cleanName(nameIn.value); nameIn.value = M.nm.keep; nameIn.placeholder = M.nm.hint; M.nm = null; hideName(); if (ok) { mirPetSet('n', v); mirSay(v ? `이제 「${v}」예요!` : '원래 이름으로 불러요', '#9fffe0'); sfx('open'); } else sfx('coin'); }
function drawMirPet(t, box) {
  const M = MIR, R = mirPetRows(), cur = petOf({ pet: M.p }, true);
  R.forEach((L, r) => { if (!mirPetLast(r)) L.forEach((id, c) => {
    const b = mirPetTile(r, c), worn = (M.p.id || null) === id, on = M.r === r && M.c === c, own = petOwn(id), cx = b.x + b.w / 2;
    rr(b.x, b.y, b.w, b.h, 9, worn ? 'rgba(255,176,90,.24)' : 'rgba(255,255,255,.06)');
    if (on || worn) { ctx.strokeStyle = on ? '#ffe07a' : 'rgba(255,217,138,.6)'; ctx.lineWidth = on ? 2.5 : 1.5; ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2); }
    if (id) petDraw(ctx, { id, c: ((M.p.m || {})[id] || {}).c || 0 }, 'sit', worn ? petAnim(id, 'sit', t) : 0, cx, b.y + 43, 1, Math.min(1.3, 38 / petH(id)), own ? 1 : .5);
    else { ctx.strokeStyle = '#cfe0d8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, b.y + 25, 11, 0, 7); ctx.moveTo(cx - 7, b.y + 32); ctx.lineTo(cx + 7, b.y + 18); ctx.stroke(); }
    ctx.textAlign = 'center'; ctx.fillStyle = worn ? '#ffd98a' : '#cfe0d8'; fitText((own ? '' : '🔒 ') + (id ? PETS[id].n : '없음'), cx, b.y + b.h - 6, b.w - 6, 12, 9, true);
  }); else L.forEach((v, c) => {
    const b = mirPetTile(r, c), on = M.r === r && M.c === c; if (c === 0) { box(b, '', on, '#fff1dc'); ctx.textAlign = 'center'; ctx.fillStyle = on ? '#2a1a0e' : '#fff1dc'; fitText(`이름: ${cur ? cur.n : ''}  ✎`, b.x + b.w / 2, b.y + 27, b.w - 14, 15, 10, true); return; }
    const x = b.x + b.w / 2, y = b.y + b.h / 2, worn = cur && cur.c === v; if (on) circ(x, y, 19, 'rgba(255,176,90,.7)'); circ(x, y, 16, worn ? '#fff6d8' : 'rgba(0,0,0,.55)'); circ(x, y, 13, PET_COAT[v][1]);
    if (v === 0) { ctx.fillStyle = '#2a1a0e'; ctx.textAlign = 'center'; fitText('원래', x, y + 4, 24, 11, 8, true); }
  }); });
  const tx = MRX - 114, tw = MW.x + MW.w - 24 - tx, lock = mirLocked(), q = cur && PETS[cur.id], s = M.make ? null : slot(); ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd98a'; fitText(q ? `패시브: ${q.txt}` : '펫 없음 — 패시브도 없어요', tx, MW.y + 326, lock ? tw - 122 : tw, 15, 11, true);
  let sub = q ? '데리고 있는 펫의 힘만 켜져요 · 던전 안에서는 못 바꿔요' : '친구를 골라 이름을 지어 주세요', col = '#9fb3aa';
  if (lock) { sub = `🔒 ${dyeHow(lock)}`; col = q.g ? '#ffd84a' : '#ffb05a'; } else if (q && petCapped(s, cur.id)) { sub = '이미 한계라 더 늘지 않아요'; col = '#ffb0a0'; }
  ctx.fillStyle = col; fitText(sub, tx, MW.y + 349, lock ? tw - 122 : tw, 12, 9, !!lock);
  if (lock && q.g) box(mirBuyB, M.buyT > 0 ? '정말 사기?' : '사기', false, '#ffd84a');
}
// 여관 벽거울 (drawRoom — 도트 화면)
function mirWall(x, y) {
  rr(x - 13, y, 26, 72, 6, '#4a2c16'); rr(x - 11, y + 2, 22, 68, 5, '#8a5a30'); rr(x - 8, y + 5, 16, 62, 3, '#6f8b98'); rr(x - 8, y + 5, 16, 30, 3, '#8fabb6');
  poly('rgba(255,255,255,.4)', [[x - 6, y + 22], [x + 4, y + 8], [x + 7, y + 8], [x - 6, y + 28]]); rr(x - 4, y - 4, 8, 6, 2, '#c08a4a');
}
