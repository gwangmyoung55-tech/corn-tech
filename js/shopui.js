// 던전 브레이커 — 잡화점(진열대 · 상인)과 던전(그림 카드 · 난이도 단추) 화면. 공통 틀은 trainui.js, 물건과 사기는 town.js
/* ───────── 같이 쓰는 것: 칸 사이 움직이기 ───────── */
// 칸 목록 L = [{ i: townItems 번호, x, y, w, h }] — 줄 끝에서 한 번 더: 옆 가게
const gridPick = i => { TOWN.idx = i; TOWN.msgT = 0; sfx('coin'); };
function gridMove(L) {
  const dx = (pressed.has('right') ? 1 : 0) - (pressed.has('left') ? 1 : 0), dy = (pressed.has('down') ? 1 : 0) - (pressed.has('up') ? 1 : 0), c = L.find(q => q.i === TOWN.idx) || L[0], mid = q => q.x + q.w / 2;
  if (dx) { const row = L.filter(q => q.y === c.y).sort((a, b) => a.x - b.x), n = row[row.indexOf(c) + dx]; if (!n) { setTab(TOWN.tab + dx); return false; } gridPick(n.i); }
  if (dy) { const ys = [...new Set(L.map(q => q.y))].sort((a, b) => a - b), y = ys[ys.indexOf(c.y) + dy]; if (y !== undefined) { gridPick(L.filter(q => q.y === y).reduce((a, b) => Math.abs(mid(b) - mid(c)) < Math.abs(mid(a) - mid(c)) ? b : a).i); } }
  return true;
}
const gridKeys = () => { if (pressed.has('atk') || pressed.has('start')) townBuy(); else if (pressed.has('jump') || pressed.has('pause') || pressed.has('char')) townBack(); };
function gridClick(L, go, lx, ly) {   // 한 번: 고르기 · 고른 것을 한 번 더 또는 큰 단추: 사기 · 들어가기
  const c = L.find(q => vHit(q, lx, ly)); if (c) { if (TOWN.idx === c.i) townBuy(); else gridPick(c.i); return; }
  if (vHit(go, lx, ly)) townBuy();
}
function uiFoot(help) {   // 아랫줄: 알림이 있으면 알림, 없으면 조작 안내
  if (TOWN.msgT > 0) { ctx.save(); ctx.globalAlpha = clamp(TOWN.msgT * 2, 0, 1); ctx.textAlign = 'center'; bigText(TOWN.msg, 540, 520, 17, TOWN.msgC, '#06201a'); ctx.restore(); }
  else { ctx.textAlign = 'center'; ctx.fillStyle = '#cfe0d8'; fitText(help, 540, 520, 800, 13, 10, true); }
}
const uiRow = (x, y, w, h, on, bg = '#151d25', r = 7) => { if (on) uiGlow(x, y, w, h, r + 1); rr(x, y, w, h, r, on ? '#22303c' : bg); };   // 목록 한 줄
function uiSub(b, s, on, c) {   // 탭 안의 작은 탭
  rr(b.x, b.y, b.w, b.h, 7, on ? '#6b4424' : '#1a222b'); if (on) { rr(b.x + 2, b.y + 2, b.w - 4, b.h - 4, 5, '#2a1c12'); ctx.fillStyle = c; ctx.fillRect(b.x + 8, b.y + b.h - 5, b.w - 16, 2); }
  uiT(s, b.x + b.w / 2, b.y + b.h / 2 + 5, 14, on ? '#fff1dc' : '#9fadb3', 'center');
}
const uiLines = (s, x, y, w, c, max = 3) => { ctx.font = uiF(13, 0); const L = skWrap(s, w).slice(0, max); L.forEach((v, i) => uiT(v, x, y + i * 17, 13, c, 'left', 0)); return y + L.length * 17; };
// 그림을 칸에 꽉 차게 (가로세로 비율 그대로, 넘치는 곳은 잘라요)
function uiCover(im, x, y, w, h, ax = .5, ay = .5) { if (!imOk(im)) return; const k = Math.min(im.width / w, im.height / h), sw = w * k, sh = h * k; ctx.imageSmoothingEnabled = false; ctx.drawImage(im, (im.width - sw) * ax, (im.height - sh) * ay, sw, sh, x, y, w, h); }
/* ───────── 잡화점 ───────── */
const SHG = { go: { x: 588, y: 440, w: 340, h: 40 }, set: { x: 588, y: 352, w: 340, h: 32 }, slot: { x: 588, y: 390, w: 340, h: 32 } };
function shTiles() {
  const I = townItems(), at = f => I.map((it, i) => ({ it, i })).filter(q => f(q.it)), L = [], put = (qs, y, x, w) => qs.forEach((q, j) => L.push({ ...q, x: x + j * 130, y, w, h: 100 }));
  put(at(q => q.pot), 124, 34, 122); put(at(q => q.rsBuy), 124, 294, 252); put(at(q => q.box), 254, 34, 122); put(at(q => q.scroll || q.bagRow), 384, 34, 122); return L;
}
function rsNext(k) {   // 균열 세트: 세트 · 칸 바꾸기
  if (k === 'set') { const L = riftShopDgs(slot()), i = L.indexOf(riftShopDg(slot())); TOWN.rsDg = (i + 1) % L.length; } else TOWN.rsSlot = ((TOWN.rsSlot || 0) + 1) % GSLOTS.length; sfx('coin');
}
const shRift = () => !!(townItems()[TOWN.idx] || {}).rsBuy;
function shopInput(dt) {
  if (TOWN.boxPop && (TOWN.boxPop.t -= dt) <= 0) TOWN.boxPop = null;
  const was = TOWN.idx; if (!gridMove(shTiles())) return; if (TOWN.idx !== was) TOWN.boxPop = null;
  if (shRift() && pressed.has('A')) rsNext('set'); else if (shRift() && pressed.has('D')) rsNext('slot'); else gridKeys();
}
function shopClick(lx, ly) {
  if (shRift()) { if (vHit(SHG.set, lx, ly)) { rsNext('set'); return; } if (vHit(SHG.slot, lx, ly)) { rsNext('slot'); return; } }
  const was = TOWN.idx; gridClick(shTiles(), SHG.go, lx, ly); if (TOWN.idx !== was) TOWN.boxPop = null;
}
function shIcon(it, cx, cy, k) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k);
  if (it.pot) potionIcon(0, 0, it.pot === 'hp' ? '#ff5a4a' : '#4aa8ff', ctx.globalAlpha);
  else if (it.box) { rr(-12, -6, 24, 15, 2, '#6b4626'); rr(-13, -10, 26, 7, 2, it.box.col); rr(-2, -5, 4, 6, 1, '#ffe9a0'); }
  else if (it.scroll) { rr(-9, -11, 18, 22, 2, '#f0e2c0'); rr(-11, -13, 22, 4, 2, '#b08a5a'); rr(-11, 9, 22, 4, 2, '#b08a5a'); rr(-5, -4, 10, 2, 1, it.scroll.col); rr(-5, 1, 10, 2, 1, it.scroll.col); }
  else if (it.bagRow) { rr(-5, -13, 10, 6, 3, '#6b4626'); rr(-3, -11, 6, 4, 2, '#171e26'); rr(-11, -8, 22, 20, 5, '#a8733c'); rr(-11, -8, 22, 9, 4, '#c8925a'); rr(-2, -2, 4, 6, 1, '#ffe9a0'); }
  else { ctx.fillStyle = '#c89cff'; for (const [x, y, z] of [[-7, 3, 7], [5, 5, 6], [0, -6, 8]]) { ctx.beginPath(); ctx.moveTo(x, y - z); ctx.lineTo(x + z * .6, y); ctx.lineTo(x, y + z); ctx.lineTo(x - z * .6, y); ctx.fill(); } }   // 균열 조각
  ctx.restore();
}
const shBagFull = it => (it.box || it.rsBuy) && slot().bag.length >= bagMax(slot());
const shShort = it => it.rsBuy ? slot().rsh < RSH.cost : !it.max && slot().gold < it.cost;
function shSay(it) {   // 방울의 한마디
  if (shBagFull(it)) return '가방이 꽉 찼네! 장비 탭에서 비우고 와.';
  if (it.pot) return it.max ? '더는 못 들고 가. 가득이야!' : it.pot === 'hp' ? `위험할 땐 ${PHK ? '빨간 물약' : 'Q'}! 잊지 마.` : '스킬을 많이 쓰면 이게 최고야.';
  if (it.rsBuy) return shShort(it) ? '균열 조각을 더 모아 와 줘.' : '와, 조각이 충분해! 맞춰 줄까?';
  if (it.scroll) return it.max ? '벌써 챙겼네. 잘 다녀와!' : '한 판 동안만 힘이 나는 주문서야.';
  if (it.bagRow) return '짐이 많지? 내가 늘려 줄게.';
  if (shShort(it)) return '골드가 조금 모자라네.';
  return { iron: '싸고 튼튼해. 처음엔 이거지!', silver: '은 상자, 요즘 제일 잘 나가.', gold: '금 상자는 운이 따라야 하지!' }[it.box.id];
}
function drawShop(t) {
  const s = slot(), C = TABS[2][1], L = shTiles(); let c = L.find(q => q.i === TOWN.idx); if (!c) { c = L[0]; TOWN.idx = c.i; } const it = c.it, X = 588, R = 928;
  uiFrame(16, 88, 548, 408, C); frameHeads(L, C);
  for (const q of L) {
    const on = q === c, I = q.it, cx = q.x + q.w / 2, dim = I.max && !I.scroll; if (on) uiGlow(q.x, q.y, q.w, q.h); rr(q.x, q.y, q.w, q.h, 8, on ? '#26313a' : '#171e26');
    shIcon(I, I.rsBuy ? q.x + 44 : cx, q.y + (I.rsBuy ? 50 : 32), I.pot ? 1.3 : I.rsBuy ? 2 : 1.5);
    if (I.rsBuy) { uiT(I.lv, q.x + 84, q.y + 46, 15, '#c89cff'); ctx.textAlign = 'left'; ctx.fillStyle = '#cfe0d8'; ctx.font = uiF(13, 0); fitText('원하는 칸 하나를 맞춰요', q.x + 84, q.y + 68, 160, 13, 11); continue; }
    ctx.textAlign = 'center'; ctx.fillStyle = I.nameCol || '#fff1dc'; fitText(I.name.replace(/^[QW] +/, ''), cx, q.y + 72, 112, 14, 11, true);
    uiT(I.max ? I.scroll ? '준비됨' : '가득' : `${I.cost.toLocaleString()} G`, cx, q.y + 91, 13, I.max ? '#9fffe0' : shShort(I) ? '#ff9a8a' : '#ffd84a', 'center');
    if (I.pot) uiT(I.lv.replace(/ /g, ''), q.x + q.w - 8, q.y + 17, 12, '#cfe0d8', 'right'); else if (I.max && I.scroll) { circ(q.x + q.w - 14, q.y + 14, 8, '#2f7a5c'); uiT('✔', q.x + q.w - 14, q.y + 18, 11, '#e6fff4', 'center'); }
  }
  uiFrame(572, 88, 372, 408, C);
  // 가게 안 · 방울 · 한마디 (상자를 열면 나온 장비)
  ctx.save(); uiBox(X, 104, 340, 150, 5); ctx.clip(); rr(X, 104, 340, 150, 0, '#3a2616'); uiCover(VIMG.shop, X, 104, 340, 150, .7, .2);
  if (imOk(VIMG.faces)) { const f = VSPR.fc; ctx.imageSmoothingEnabled = true; ctx.drawImage(VIMG.faces, 0, VSPR.face.indexOf('bangul') * f, f, f, 600, 124, 130, 130); } ctx.restore();
  const P = TOWN.boxPop, bub = h => rr(734, 118, 186, h, 8, 'rgba(255,246,225,.96)');
  if (P) { const g = P.g, col = RARITY[g.r].col; rr(734, 116, 186, 124, 8, 'rgba(12,16,22,.94)'); ctx.strokeStyle = col; ctx.lineWidth = 2; uiBox(734, 116, 186, 124, 8); ctx.stroke(); gearIconE(g, 827, 156, 1, t); uiT(`${RARITY[g.r].name} · Lv${g.lv}`, 827, 208, 13, col, 'center'); ctx.textAlign = 'center'; ctx.fillStyle = '#fff1dc'; fitText(gName(g), 827, 228, 174, 14, 11, true); }
  else {
    ctx.font = uiF(13); let w = 164, l = skWrap(shSay(it), w); while (w > 60 && skWrap(shSay(it), w - 6).length === l.length) l = skWrap(shSay(it), w -= 6);   // 줄 길이를 고르게
    bub(14 + l.length * 18); l.forEach((v, i) => uiT(v, 745, 137 + i * 18, 13, '#3a2408'));
  }
  uiT(it.name.replace(/^[QW] +/, ''), X, 284, 21, it.nameCol || '#fff1dc');
  let y = 306; const F = '#cfe0d8';
  if (it.box) {
    uiT(`무작위 장비 1개 · 장비 Lv${boxLv(s)}`, X, y, 13, F, 'left', 0); const W0 = it.box.w, sum = W0.reduce((a, b) => a + b, 0);
    W0.forEach((v, i) => { const p = v / sum * 100, yy = 318 + i * 23, col = RARITY[i].col; uiT(RARITY[i].name, X, yy + 11, 13, v ? col : '#6b767c'); rr(630, yy, 238, 13, 4, '#05080c'); if (v) rr(631, yy + 1, Math.max(4, 236 * p / 100), 11, 3, col); uiT(v ? `${+p.toFixed(2)}%` : '0%', R, yy + 11, 13, v ? '#fff1dc' : '#6b767c', 'right'); });
  } else if (it.pot) {
    const p = POT[it.pot]; y = uiLines(it.desc, X, y, 340, F); uiT('가진 물약', X, 352, 13, C); for (let i = 0; i < p.max; i++) { ctx.save(); if (i >= s.pot[it.pot]) ctx.globalAlpha *= .22; shIcon(it, X + 18 + i * 44, 384, 1); ctx.restore(); } uiT(it.lv, R, 352, 14, '#fff1dc', 'right');
  } else if (it.rsBuy) {
    y = uiLines(it.desc, X, y, 340, F, 2); const k = RSET_KEYS.find(q => SETS[q].dg === riftShopDg(s)) || RSET_KEYS[0], many = riftShopDgs(s).length > 1;
    uiBtn(SHG.set, `A  세트: ${SETS[k].name}${many ? '  ▶' : ''}`, '#c89cff', false); uiBtn(SHG.slot, `D  칸: ${GSLOT[GSLOTS[TOWN.rsSlot || 0]].name}  ▶`, '#c89cff', false);
  } else if (it.scroll) {
    y = uiLines(it.scroll.d, X, y, 340, F); uiLines('던전이나 탑에 들어갈 때 저절로 써요. 종류마다 하나씩 챙길 수 있어요.', X, 340, 340, '#93a2a8');
    const on = SCROLLS.filter(q => s.scr[q.id]).map(q => q.name).join(' · '); uiT('챙긴 주문서', X, 396, 13, C); ctx.textAlign = 'left'; ctx.fillStyle = F; ctx.font = uiF(13, 0); fitText(on || '아직 없어요', X, 416, 340, 13, 11);
  } else {
    y = uiLines(it.desc, X, y, 340, F); const n = bagMax(s); uiT(`${n}칸`, X + 90, 384, 24, '#93a2a8', 'center'); uiT('→', X + 170, 382, 20, C, 'center'); uiT(`${n + BAG_STEP}칸`, X + 250, 384, 24, '#ffd84a', 'center');
  }
  const lit = !it.max && !shShort(it) && !shBagFull(it);
  uiBtn(SHG.go, it.max ? it.scroll ? '이미 챙겼어요' : '이미 가득이에요' : shBagFull(it) ? '가방이 가득 찼어요' : it.rsBuy ? lit ? 'Z  세트 맞추기' : `조각이 ${RSH.cost - s.rsh}개 모자라요` : lit ? `Z  ${it.cost.toLocaleString()} G에 사기` : `${(it.cost - s.gold).toLocaleString()} G 모자라요`, C, lit);
  uiFoot(`방향키 고르기   ·   Z ${it.rsBuy ? '맞추기   ·   A 세트  D 칸' : '사기'}   ·   Tab 다른 가게   ·   X 닫기   ·   C 캐릭터 고르기`);
}
function frameHeads(L, c) { uiT('물약', 34, 116, 14, c); if (L.some(q => q.it.rsBuy)) uiT('균열 세트', 294, 116, 14, '#c89cff'); uiT('장비 상자', 34, 246, 14, c); uiT(L.some(q => q.it.bagRow) ? '주문서 · 가방' : '주문서', 34, 376, 14, c); }
/* ───────── 던전 ───────── */
const DGG = { go: { x: 660, y: 438, w: 268, h: 42 }, diff: i => ({ x: 660 + i * 68, y: 342, w: 64, h: 44 }) };
function dgTiles() { const I = townItems(), rows = Math.ceil(I.length / 2), h = (384 - 8 * (rows - 1)) / rows; return I.map((it, i) => ({ it, i, x: 32 + (i % 2) * 297, y: 100 + Math.floor(i / 2) * (h + 8), w: 291, h })); }
const dgHasDiff = () => (townItems()[TOWN.idx] || {}).dg !== undefined;
const dgDiff = i => { if (i === TOWN.diff) return; TOWN.diff = i; TOWN.msgT = 0; sfx('coin'); };
function dungeonInput() {
  if (dgHasDiff() && (pressed.has('A') || pressed.has('D'))) { dgDiff(clamp(TOWN.diff + (pressed.has('D') ? 1 : -1), 0, DIFFS.length - 1)); return; }
  if (gridMove(dgTiles())) gridKeys();
}
function dungeonClick(lx, ly) {
  if (dgHasDiff()) for (let i = 0; i < DIFFS.length; i++) if (vHit(DGG.diff(i), lx, ly)) { dgDiff(i); return; }
  gridClick(dgTiles(), DGG.go, lx, ly);
}
function dgPic(it, x, y, w, h) {   // 던전 배경 그림 (숲은 겹겹이, 탑은 성문)
  ctx.save(); uiBox(x, y, w, h, 7); ctx.clip(); rr(x, y, w, h, 0, '#141a22');
  if (it.tower) { rr(x, y, w, h, 0, '#1a1626'); uiCover(TOWN_IMG[3], x, y, w, h, .5, .45); }
  else if (it.memory || it.void) { uiCover(VOID_BG.far, x, y, w, h, .5, .7); rr(x, y, w, h, 0, it.memory ? 'rgba(150,100,255,.22)' : 'rgba(60,20,110,.3)'); }
  else if (DUNGEONS[it.dg].bg) uiCover(DUNGEONS[it.dg].bg.far, x, y, w, h, .5, .55);
  else for (const q of BGL) if (q.id === 'bg_moon') { if (imOk(q.im)) ctx.drawImage(q.im, x + w * .72, y + h * .1, 45, 45); } else uiCover(q.im, x, y, w, h, .4, .8);
  ctx.restore();
}
function dgLast(s, D) { for (let i = DIFFS.length - 1; i >= 0; i--) { const r = dgRec(s, D.id, DIFFS[i].id); if (r.c > 0) return `${DIFFS[i].name} 최고 랭크 ${r.best || '-'}`; } return ''; }
function dgSub(s, it) {   // 카드 아랫줄 [글, 색]
  if (it.dg === undefined) return it.locked ? ['고블린 숲을 깨면 열려요', ''] : [it.lv, it.lvCol];
  const D = DUNGEONS[it.dg]; if (lockReason(s, D, 0)) return ['앞 던전을 깨면 열려요', '']; const l = dgLast(s, D); return l ? [l, '#cfe0d8'] : ['새로 열렸어요!', GOLDEN];
}
function drawDungeon(t) {
  const s = slot(), C = TABS[DG_TAB][1], L = dgTiles(); if (!L[TOWN.idx]) TOWN.idx = 0; const cur = L[TOWN.idx], it = cur.it, X = 660, R = 928;
  uiFrame(16, 88, 620, 408, C);
  for (const q of L) {
    const on = q === cur, [sub, col] = dgSub(s, q.it), m = q.y + q.h / 2; if (on) uiGlow(q.x, q.y, q.w, q.h, 9); dgPic(q.it, q.x, q.y, q.w, q.h);
    const g = ctx.createLinearGradient(q.x, 0, q.x + q.w, 0); g.addColorStop(0, 'rgba(0,0,0,.82)'); g.addColorStop(1, 'rgba(0,0,0,.05)'); rr(q.x, q.y, q.w, q.h, 7, g); if (!col) rr(q.x, q.y, q.w, q.h, 7, 'rgba(6,8,12,.7)');
    ctx.textAlign = 'left'; ctx.fillStyle = col ? '#fff1dc' : '#97a4aa'; fitText(q.it.name, q.x + 14, m - 4, 262, 19, 14, true); uiT(sub, q.x + 14, m + 19, 13, col || '#97a4aa');
  }
  uiFrame(644, 88, 300, 408, C); dgPic(it, X, 104, 268, 150); const sc = SCROLLS.filter(q => s.scr[q.id]).length, chip = `물약 Q${s.pot.hp} W${s.pot.mp}${sc ? ` · 주문서 ${sc}` : ''}`; ctx.font = uiF(12); const cw = ctx.measureText(chip).width + 14; rr(R - 6 - cw, 228, cw, 20, 5, 'rgba(0,0,0,.68)'); uiT(chip, R - 13, 242, 12, '#e6f4ff', 'right');
  let lock = !!it.locked; ctx.textAlign = 'left'; ctx.fillStyle = '#fff1dc'; fitText(it.name, X, 284, 268, 21, 14, true);
  if (it.dg !== undefined) {
    const D = DUNGEONS[it.dg], f = DIFFS[TOWN.diff], need = Math.min(EN_MAX, D.rec + TOWN.diff * 2), w = s.eq.wpn, me = w && !w.brk ? w.en || 0 : 0, why = lockReason(s, D, TOWN.diff); lock = !!why;
    ctx.fillStyle = me >= need && (!D.lv || s.lv >= D.lv) ? '#7fe08a' : '#ffb05a'; fitText(`권장 ${D.lv ? `Lv${D.lv} · ` : ''}무기 강화 +${need}  (나 +${me})`, X, 307, 268, 13, 11, true);
    uiT('난이도', X, 333, 13, '#ff9a80'); uiT('A ◀  ▶ D', R, 333, 12, '#93a2a8', 'right');
    DIFFS.forEach((q, i) => { const b = DGG.diff(i), on = i === TOWN.diff, lk = lockReason(s, D, i), r = dgRec(s, D.id, q.id); rr(b.x, b.y, b.w, b.h, 7, on ? lk ? '#59636a' : q.col : '#1d272e'); if (on) { ctx.strokeStyle = GOLDEN; ctx.lineWidth = 2; uiBox(b.x, b.y, b.w, b.h, 7); ctx.stroke(); } const tc = on ? lk ? '#eef4f2' : '#10160f' : lk ? '#7d898f' : '#dfe9e4'; uiT(q.name, b.x + 32, b.y + 19, 14, tc, 'center'); uiT(lk ? '잠김' : r.c ? `랭크 ${r.best || '-'}` : '새 도전', b.x + 32, b.y + 36, 11, tc, 'center', 0); });
    uiLines(why || `방 ${f.rooms + 1}개 · ${f.extra ? `적 +${f.extra} · ` : ''}${f.elite[0] ? `정예 ${f.elite[0] >= 1 ? '방마다' : '가끔'} · ` : ''}체력 ×${f.hp} · 골드 ×${f.gold}`, X, 406, 268, why ? '#ff9a8a' : '#cfe0d8', 2);
  } else { if (!lock) uiT(it.lv, X, 307, 14, it.lvCol); uiLines(it.desc, X, lock ? 310 : 333, 268, lock ? '#ff9a8a' : '#cfe0d8', 5); }
  uiBtn(DGG.go, lock ? '아직 잠겨 있어요' : it.tower ? 'Z  탑 오르기' : 'Z  들어가기', '#ff8a5a', !lock);
  uiFoot(`방향키 고르기   ·   ${it.dg !== undefined ? 'A D 난이도   ·   ' : ''}Z 들어가기   ·   Tab 다른 가게   ·   X 닫기   ·   C 캐릭터 고르기`);
}
