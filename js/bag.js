// 던전 브레이커 — 가방 늘리기 · 모든 캐릭터가 함께 쓰는 창고 (box.js 다음에 읽혀요)
// 저장: 가방 칸 수 slot.bagN (캐릭터마다), 창고 SAVE.store = { n: 칸 수, items: [장비] } (저장 전체에 하나)
const BAG_STEP = 6, BAG_TOP = 48, BAG_PRICE = [5000, 20000, 60000, 150000];
const bagMax = sl => (sl && sl.bagN) || BAG_MAX;
const cleanBagN = v => BAG_MAX + Math.floor((int(v, BAG_MAX, BAG_TOP) - BAG_MAX) / BAG_STEP) * BAG_STEP;
const bagCost = sl => BAG_PRICE[(bagMax(sl) - BAG_MAX) / BAG_STEP] || 0;   // 0 = 더 못 늘려요
function bagGrow(sl) {
  const c = bagCost(sl); if (!c || sl.gold < c) return false;
  sl.gold -= c; sl.bagN = bagMax(sl) + BAG_STEP; writeSave(); return true;
}
const goldShort = (sl, c) => { townSay(`골드가 ${(c - sl.gold).toLocaleString()} G 모자라요`, '#ff8a7a'); sfx('deny'); };
// 장비 창의 + 버튼: 두 번 눌러 확인
function bagPlus() {
  const sl = slot(), c = bagCost(sl);
  if (!c) { townSay(`가방은 ${BAG_TOP}칸이 끝이에요`, '#ffb05a'); sfx('deny'); return; }
  if (sl.gold < c) { goldShort(sl, c); return; }
  if (!(TOWN.bagT > 0)) { TOWN.bagT = 3; townSay(`가방 +${BAG_STEP}칸 ${c.toLocaleString()} G — 한 번 더 누르면 사요`, '#ffd84a'); sfx('block'); return; }
  TOWN.bagT = 0; bagGrow(sl); townSay(`가방이 ${bagMax(sl)}칸이 됐어요!`); sfx('open');
}
/* ───────── 가방 굴리기: 네 줄만 보이고, 고른 칸이 늘 보이게 따라가요 ───────── */
function bagTop() {
  const n = bagMax(slot()); if (TOWN.gc >= NEQ + n) TOWN.gc = NEQ;
  let top = TOWN.gTop || 0;
  if (TOWN.gc >= NEQ) { const r = Math.floor((TOWN.gc - NEQ) / GL.cols); top = clamp(top, r - GL.rows + 1, r); }
  return TOWN.gTop = clamp(top, 0, Math.ceil(n / GL.cols) - GL.rows);
}
function bagScroll(d) {
  const top = bagTop(), to = clamp(top + d, 0, bagMax(slot()) / GL.cols - GL.rows); if (to === top) return;
  TOWN.gTop = to;
  if (TOWN.gc >= NEQ) { const c = (TOWN.gc - NEQ) % GL.cols, r = Math.floor((TOWN.gc - NEQ) / GL.cols); TOWN.gc = NEQ + clamp(r, to, to + GL.rows - 1) * GL.cols + c; }
  sfx('coin');
}
const BGH = () => GL.rows * (GL.bS + GL.bG) - GL.bG;
const BGBAR = () => ({ x: TP.x + 419, y: GL.bagY, w: 20, h: BGH() });
const MIRBTN = { x: 372, y: 92, w: 92, h: 28 };   // 「꾸미기」 (mirror.js)
const BGBTN = () => [{ k: 'store', n: 'Q 창고', x: TP.x + 212, w: 64 }, { k: 'plus', n: TOWN.bagT > 0 ? '정말?' : `+${BAG_STEP}칸`, x: TP.x + 280, w: 50 }].map(b => ({ ...b, y: GL.bagY - 27, h: 23 }));
function scrollBar(r, top, vis, rows) {   // 위 절반을 누르면 위로, 아래 절반은 아래로
  if (rows <= vis) return;
  rr(r.x, r.y, r.w, r.h, 6, 'rgba(10,20,17,.95)'); const y0 = r.y + 20, h = r.h - 40, k = h * vis / rows;
  rr(r.x + 6, y0 + h * top / rows, r.w - 12, k, 3, '#8fb5a6');
  const cx = r.x + r.w / 2; poly(top > 0 ? '#ffd84a' : '#4a5c55', [[cx - 6, r.y + 14], [cx + 6, r.y + 14], [cx, r.y + 5]]);
  poly(top + vis < rows ? '#ffd84a' : '#4a5c55', [[cx - 6, r.y + r.h - 14], [cx + 6, r.y + r.h - 14], [cx, r.y + r.h - 5]]);
}
function bagClick(lx, ly) {
  if (!TOWN.st && vHit(MIRBTN, lx, ly)) { mirTown(); return true; }
  if (bagMax(slot()) > GL.cols * GL.rows && vHit(BGBAR(), lx, ly)) { bagScroll(ly < GL.bagY + BGH() / 2 ? -1 : 1); return true; }
  const b = BGBTN().find(q => vHit(q, lx, ly)); if (!b) return false;
  if (b.k === 'plus') bagPlus(); else if (TOWN.st) stClose(); else stOpen(); return true;
}
function drawBagBar() {
  const sl = slot();
  rr(MIRBTN.x, MIRBTN.y, MIRBTN.w, MIRBTN.h, 8, 'rgba(92,48,74,.95)'); ctx.textAlign = 'center'; ctx.font = `bold 14px ${FONT}`; ctx.fillStyle = '#ffd0e8'; ctx.fillText(touchUI() ? '꾸미기' : 'W 꾸미기', MIRBTN.x + MIRBTN.w / 2, MIRBTN.y + 19);
  for (const b of BGBTN()) {
    const off = b.k === 'plus' && !bagCost(sl); rr(b.x, b.y, b.w, b.h, 7, off ? 'rgba(20,28,26,.85)' : b.k === 'plus' && TOWN.bagT > 0 ? 'rgba(110,60,20,.95)' : 'rgba(44,70,60,.95)');
    ctx.textAlign = 'center'; ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = off ? '#5f726b' : b.k === 'plus' ? '#ffd84a' : '#bfe8ff'; ctx.fillText(b.n, b.x + b.w / 2, b.y + 16);
  }
  scrollBar(BGBAR(), bagTop(), GL.rows, bagMax(sl) / GL.cols);
}
/* ───────── 창고 규칙 ───────── */
const STORE_STEP = 24, STORE_TOP = 72, STORE_PRICE = [50000, 150000, 300000];
const newStore = () => ({ n: 0, items: [] });
function cleanStore(o) {
  if (!o || typeof o !== 'object') return newStore();
  const n = Math.floor(int(o.n, 0, STORE_TOP) / STORE_STEP) * STORE_STEP;
  return { n, items: (Array.isArray(o.items) ? o.items : []).map(it => it && CHARS[it.ch] ? cleanGear(it, it.ch) : null).filter(Boolean).slice(0, n) };
}
const storeCost = () => STORE_PRICE[SAVE.store.n / STORE_STEP] || 0;
function storeGrow(sl) {   // 값은 산 캐릭터가 내고, 칸은 모두가 함께 써요
  const c = storeCost(); if (!c || sl.gold < c) return false;
  sl.gold -= c; SAVE.store.n += STORE_STEP; writeSave(); return true;
}
// 못 꺼내는 까닭 (꺼낼 수 있으면 '')
const storeNo = (g, sl) => (g.s === 'wpn' || g.r === 5) && g.ch !== sl.cls ? `${CHARS[g.ch].name}만 쓰는 ${g.s === 'wpn' ? '무기' : '신화 장비'}예요` : g.lv > sl.lv ? `Lv${g.lv}이 되어야 꺼낼 수 있어요` : '';
function storePut(sl, i) {
  const S = SAVE.store, g = sl.bag[i]; if (!g || S.items.length >= S.n) return false;
  sl.bag.splice(i, 1); S.items.push(g); writeSave(); return true;
}
function storeTake(sl, i) {
  const S = SAVE.store, g = S.items[i]; if (!g || storeNo(g, sl) || sl.bag.length >= bagMax(sl)) return false;
  S.items.splice(i, 1); g.ch = sl.cls; sl.bag.push(g); writeSave(); return true;
}
/* ───────── 창고 창 (장비 탭 왼쪽): TOWN.st = { side: 'store' | 'bag', i: 고른 창고 칸, top, sure: 확인 중인 장비, buyT } ───────── */
const STL = { x: 20, y: 124, w: 444, h: 340, gx: 32, gy: 164, s: 46, g: 4, cols: 8, rows: 4 };
const stBtn = () => SAVE.store.n ? { x: STL.x + 268, y: STL.y + 8, w: 164, h: 26 } : { x: STL.x + 122, y: STL.y + 214, w: 200, h: 42 };
const stBar = () => ({ x: STL.x + STL.w - 28, y: STL.gy, w: 20, h: STL.rows * (STL.s + STL.g) - STL.g });
function stTop() {
  const T = TOWN.st, r = Math.floor(T.i / STL.cols);
  return T.top = clamp(clamp(T.top, r - STL.rows + 1, r), 0, Math.max(0, SAVE.store.n / STL.cols - STL.rows));
}
const stCell = i => ({ x: STL.gx + i % STL.cols * (STL.s + STL.g), y: STL.gy + (Math.floor(i / STL.cols) - stTop()) * (STL.s + STL.g), s: STL.s });
function stOpen() { if (isOp()) { townSay('운영자 캐릭터는 공용 창고를 쓸 수 없어요', '#ff8a7a'); sfx('deny'); return; } TOWN.rf = null; TOWN.st = { side: 'bag', i: 0, top: 0, sure: null, buyT: 0 }; if (TOWN.gc < NEQ) TOWN.gc = NEQ; sfx('coin'); }
function stClose() { TOWN.st = null; sfx('coin'); }
function stBuy() {
  const T = TOWN.st, sl = slot(), c = storeCost();
  if (!c) { townSay(`창고는 ${STORE_TOP}칸이 끝이에요`, '#ffb05a'); sfx('deny'); return; }
  if (sl.gold < c) { goldShort(sl, c); return; }
  if (!(T.buyT > 0)) { T.buyT = 3; townSay(`창고 +${STORE_STEP}칸 ${c.toLocaleString()} G — 한 번 더 누르면 사요`, '#ffd84a'); sfx('block'); return; }
  T.buyT = 0; storeGrow(sl); townSay(`창고가 ${SAVE.store.n}칸이 됐어요!`); sfx('open');
}
function stMove() {   // 고른 장비를 반대쪽으로
  const T = TOWN.st, S = SAVE.store, sl = slot(), no = m => { townSay(m, '#ff8a7a'); sfx('deny'); };
  if (!S.n) { stBuy(); return; }
  if (T.side === 'store') {
    const g = S.items[T.i]; if (!g) { sfx('deny'); return; }
    const why = storeNo(g, sl); if (why) { no(why); return; }
    if (!storeTake(sl, T.i)) { no('가방이 가득 찼어요 — 가방을 비워 주세요'); return; }
    T.i = Math.min(T.i, Math.max(0, S.items.length - 1)); townSay(`${gnm(g)}을(를) 꺼냈어요`, RARITY[g.r].col); sfx('coin'); return;
  }
  const i = TOWN.gc - NEQ, g = sl.bag[i]; if (!g) { sfx('deny'); return; }
  if (S.items.length >= S.n) { no('창고가 가득 찼어요'); return; }
  if (g.lv > sl.lv && T.sure !== g) { T.sure = g; townSay(`다시 꺼내려면 Lv${g.lv} — 한 번 더 누르면 넣어요`, '#ffb05a'); sfx('block'); return; }
  T.sure = null; storePut(sl, i); TOWN.gc = NEQ + Math.min(i, Math.max(0, sl.bag.length - 1)); townSay(`${gnm(g)}을(를) 창고에 넣었어요`, RARITY[g.r].col); sfx('coin');
}
function stScroll(d) {
  const T = TOWN.st, top = stTop(), to = clamp(top + d, 0, Math.max(0, SAVE.store.n / STL.cols - STL.rows)); if (to === top) return;
  T.top = to; T.i = clamp(Math.floor(T.i / STL.cols), to, to + STL.rows - 1) * STL.cols + T.i % STL.cols; sfx('coin');
}
function stInput(dt) {
  const T = TOWN.st, S = SAVE.store, C = STL.cols, B = GL.cols; T.buyT = Math.max(0, T.buyT - dt);
  if (pressed.has('jump') || pressed.has('pause') || pressed.has('char') || pressed.has('Q')) { stClose(); return; }
  if (pressed.has('F')) { stBuy(); return; }
  if (pressed.has('atk') || pressed.has('start')) { stMove(); return; }
  if (!S.n) return;
  const i0 = T.i, g0 = TOWN.gc, s0 = T.side;
  if (T.side === 'store') {
    if (pressed.has('left') && T.i % C) T.i--;
    else if (pressed.has('right')) { if (T.i % C < C - 1) T.i++; else { const v = Math.floor(T.i / C) - stTop(); T.side = 'bag'; TOWN.gc = NEQ + (bagTop() + Math.min(v, GL.rows - 1)) * B; } }
    if (pressed.has('up') && T.i >= C) T.i -= C;
    if (pressed.has('down') && T.i + C < S.n) T.i += C;
  } else {
    const i = TOWN.gc - NEQ, n = bagMax(slot());
    if (pressed.has('right') && i % B < B - 1) TOWN.gc++;
    else if (pressed.has('left')) { if (i % B) TOWN.gc--; else { const v = Math.floor(i / B) - bagTop(); T.i = Math.min(stTop() + v, S.n / C - 1) * C + C - 1; T.side = 'store'; } }
    else if (pressed.has('up') && i >= B) TOWN.gc -= B;
    else if (pressed.has('down') && i + B < n) TOWN.gc += B;
  }
  if (T.i !== i0 || TOWN.gc !== g0 || T.side !== s0) { T.sure = null; sfx('coin'); }
}
function stClick(lx, ly) {
  const T = TOWN.st, S = SAVE.store;
  if (vHit(VMB, lx, ly)) { stClose(); return; }
  if ((!S.n || storeCost()) && vHit(stBtn(), lx, ly)) { stBuy(); return; }
  if (bagClick(lx, ly)) return;
  if (!S.n) return;
  if (S.n > STL.cols * STL.rows && vHit(stBar(), lx, ly)) { stScroll(ly < stBar().y + stBar().h / 2 ? -1 : 1); return; }
  const hit = r => lx >= r.x && lx < r.x + r.s && ly >= r.y && ly < r.y + r.s, a = stTop() * STL.cols, b = bagTop() * GL.cols;
  for (let i = a; i < Math.min(S.n, a + STL.cols * STL.rows); i++) if (hit(stCell(i))) { if (T.side === 'store' && T.i === i) stMove(); else { T.side = 'store'; T.i = i; T.sure = null; sfx('coin'); } return; }
  for (let i = b; i < b + GL.cols * GL.rows; i++) if (hit(gCell(NEQ + i))) { if (T.side === 'bag' && TOWN.gc === NEQ + i) stMove(); else { T.side = 'bag'; TOWN.gc = NEQ + i; T.sure = null; sfx('coin'); } return; }
}
function drawStore(t) {
  const T = TOWN.st, S = SAVE.store, sl = slot(), c = storeCost(), cx = STL.x + STL.w / 2, b = stBtn();
  rr(STL.x, STL.y, STL.w, STL.h, 10, '#06121a'); ctx.strokeStyle = '#6ab8e0'; ctx.lineWidth = 2; ctx.strokeRect(STL.x + 1, STL.y + 1, STL.w - 2, STL.h - 2);
  const btn = tx => { rr(b.x, b.y, b.w, b.h, 8, T.buyT > 0 ? 'rgba(110,60,20,.95)' : 'rgba(30,62,84,.95)'); ctx.textAlign = 'center'; ctx.font = `bold ${S.n ? 13 : 16}px ${FONT}`; ctx.fillStyle = sl.gold < c ? '#ff8a7a' : '#ffd84a'; ctx.fillText(tx, b.x + b.w / 2, b.y + b.h / 2 + 5); };
  ctx.textAlign = 'left'; ctx.font = `bold 18px ${FONT}`; ctx.fillStyle = '#bfe8ff'; ctx.fillText(S.n ? `창고 ${S.items.length} / ${S.n}` : '창고', STL.x + 14, STL.y + 28);
  if (!S.n) {
    boxIcon(STCHEST, cx, STL.y + 140, 4.5); ctx.textAlign = 'center';
    ctx.font = `bold 16px ${FONT}`; ctx.fillStyle = '#fff1dc'; ctx.fillText('모든 캐릭터가 함께 쓰는 창고예요', cx, STL.y + 172);
    ctx.font = `13px ${FONT}`; ctx.fillStyle = '#b9ccc3'; ctx.fillText(`${STORE_STEP}칸으로 시작해 ${STORE_TOP}칸까지 늘릴 수 있어요`, cx, STL.y + 196);
    btn(T.buyT > 0 ? '정말 살까요?' : `Z 사기  ${c.toLocaleString()} G`); return;
  }
  if (c) btn(T.buyT > 0 ? '정말 늘릴까요?' : `F +${STORE_STEP}칸 ${c.toLocaleString()} G`);
  const top = stTop();
  for (let i = top * STL.cols; i < Math.min(S.n, (top + STL.rows) * STL.cols); i++) {
    const g = S.items[i], r = stCell(i); gearSlotBox(g, r, T.side === 'store' && T.i === i, t);
    if (g && storeNo(g, sl)) rr(r.x + 2, r.y + 2, r.s - 4, r.s - 4, 6, 'rgba(6,14,20,.62)');   // 지금은 못 꺼내요
  }
  scrollBar(stBar(), top, STL.rows, S.n / STL.cols);
  const inS = T.side === 'store', g = inS ? S.items[T.i] : sl.bag[TOWN.gc - NEQ], why = g && inS ? storeNo(g, sl) : '';
  gearCard(g, STL.x + 8, STL.y + 244, STL.w - 16, 60, !g ? '고른 장비' : inS ? why || 'Z를 누르면 꺼내요' : g.lv > sl.lv ? `Z를 누르면 넣어요 — 다시 꺼내려면 Lv${g.lv}이 되어야 해요` : 'Z를 누르면 넣어요');
  ctx.textAlign = 'center'; ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = '#b8d8e8'; ctx.fillText('무기 · 신화는 같은 캐릭터만, 장비 레벨이 되어야 꺼내요', cx, STL.y + STL.h - 14);
}
// 여관의 창고 궤짝 색 (그림은 box.js의 boxIcon)
const STCHEST = { col: '#8fc8e8', hi: '#4a7f9e', lo: '#27475c', rim: '#d8c48a' };
/* ───────── I 키: 가방 열고 닫기 ───────── */
function bagKey() {
  if (!TOWN.open) { if (VT.fade || VT.ask) return; openTown(GEAR_TAB); return; }
  if (TOWN.rf || (TOWN.bx && TOWN.bx.ph === 'shake')) { sfx('deny'); return; }   // 고르던 것을 먼저 마쳐요
  if (TOWN.tab === GEAR_TAB) closeTown(); else setTab(GEAR_TAB);
}
