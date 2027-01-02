// 던전 브레이커 — 마을 메뉴 공통 틀(아이콘 탭 · 나무 테두리 · 버튼)과 수련장 화면
/* ───────── 공통 틀 ───────── */
const MTAB = { x: 16, y: 52, w: 116, h: 34 }, GOLDEN = '#ffe39a';
const uiF = (s, b = 1) => `${b ? 'bold ' : ''}${s}px ${FONT}`;
function uiT(s, x, y, z, c, al = 'left', b = 1) { ctx.textAlign = al; ctx.font = uiF(z, b); ctx.fillStyle = c; ctx.fillText(s, x, y); }
function uiBox(x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }
function uiGlow(x, y, w, h, r = 10) { ctx.save(); ctx.shadowColor = GOLDEN; ctx.shadowBlur = 14; rr(x - 3, y - 3, w + 6, h + 6, r, GOLDEN); ctx.restore(); }   // 고른 것은 어디서나 금빛
function uiFrame(x, y, w, h, c) {
  rr(x, y, w, h, 8, '#2b1a10'); rr(x + 2, y + 2, w - 4, h - 4, 7, '#6b4424'); rr(x + 5, y + 5, w - 10, h - 10, 5, '#0e1218'); ctx.strokeStyle = selA(c, .55); ctx.lineWidth = 1; ctx.strokeRect(x + 8.5, y + 8.5, w - 17, h - 17);
  for (const [a, b] of [[x, y], [x + w - 12, y], [x, y + h - 12], [x + w - 12, y + h - 12]]) { rr(a, b, 12, 12, 3, '#1c120a'); rr(a + 2, b + 2, 8, 8, 2, c); ctx.fillStyle = '#fff3cf'; ctx.fillRect(a + 3, b + 3, 3, 2); }
}
// lit: 지금 누를 수 있는 밝은 버튼 · sub: 아랫줄 (값) · on: 커서가 있는 버튼
function uiBtn(b, s, c, lit, sub, subCol, on, z = 15) {
  const { x, y, w, h } = b; if (on) uiGlow(x, y, w, h, 9); else rr(x, y + 3, w, h, 7, 'rgba(0,0,0,.5)');
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, lit ? c : '#33414a'); g.addColorStop(1, lit ? selA(c, .62) : '#1d272e'); rr(x, y, w, h, 7, '#0a0f14'); rr(x + 1, y + 1, w - 2, h - 2, 6, g); ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(x + 8, y + 3, w - 16, 1);
  uiT(s, x + w / 2, y + (sub ? h / 2 - 2 : h / 2 + 5), z, lit ? '#15100a' : '#c9d6d0', 'center'); if (sub) uiT(sub, x + w / 2, y + h / 2 + 15, 13, subCol || (lit ? '#3a2408' : '#ffd84a'), 'center');
}
function tabIcon(i, x, y, c) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = c; ctx.strokeStyle = c; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.setLineDash([]);
  const L = (...p) => { ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let k = 2; k < p.length; k += 2) ctx.lineTo(p[k], p[k + 1]); ctx.stroke(); };
  if (i === 0) { ctx.fillRect(-8, -7, 13, 7); L(0, 0, 0, 9); }   // 망치
  else if (i === 1) { L(-7, 7, 7, -7); L(7, 7, -7, -7); L(-8, 3, -3, 8); L(8, 3, 3, 8); }   // 엇갈린 검
  else if (i === 2) { ctx.beginPath(); ctx.arc(0, 3, 6, 0, 7); ctx.fill(); ctx.fillRect(-2, -8, 4, 7); }   // 물약
  else if (i === DG_TAB) { ctx.beginPath(); ctx.arc(0, 0, 8, Math.PI, 0); ctx.lineTo(8, 8); ctx.lineTo(-8, 8); ctx.closePath(); ctx.stroke(); L(0, -7, 0, 8); L(-4, -5, -4, 8); L(4, -5, 4, 8); }   // 철문
  else if (i === GEAR_TAB) { ctx.beginPath(); ctx.moveTo(-7, -7); ctx.lineTo(7, -7); ctx.lineTo(6, 3); ctx.lineTo(0, 9); ctx.lineTo(-6, 3); ctx.closePath(); ctx.fill(); }   // 방패
  else if (i === JOB_TAB) { L(0, 8, 0, 0, -7, -7); L(0, 0, 7, -7); L(-7, -2, -7, -7, -2, -7); L(7, -2, 7, -7, 2, -7); }   // 갈림길
  else if (i === REC_TAB) { ctx.strokeRect(-7, -8, 14, 16); L(-3, -3, 3, -3); L(-3, 2, 3, 2); }   // 책
  else { ctx.strokeRect(-7, -9, 14, 19); L(0, -5, 0, 2); ctx.fillRect(-1.5, 5, 3, 3); }   // 의뢰서
  ctx.restore();
}
const mTabAt = (x, y) => y >= MTAB.y - 4 && y < MTAB.y + MTAB.h + 4 && x >= MTAB.x && x < MTAB.x + NT * MTAB.w ? Math.floor((x - MTAB.x) / MTAB.w) : -1;
// 대장간 말고 모든 탭이 함께 쓰는 윗줄: 이름 · 레벨 · 골드 · 가게 탭
function drawMenuTop() {
  const s = slot(), T = titleOf(s); ctx.fillStyle = 'rgba(6,8,14,.55)'; ctx.fillRect(-OX, 0, W + 2 * OX, 92);
  if (T) uiT(`${T.star ? '★ ' : ''}「${T.n}」`, 20, 14, 12, '#ffd24a');
  const nm = heroName(), jn = jobName(), full = s.lv >= LV_MAX; ctx.textAlign = 'left'; bigText(nm, 20, 38, 24, '#fff1dc'); let x = 32 + ctx.measureText(nm).width;
  uiT(jn, x, 37, 15, jobColor()); x += ctx.measureText(jn).width + 10; uiT(`Lv${s.lv}`, x, 37, 15, '#ffd84a'); x += ctx.measureText(`Lv${s.lv}`).width + 8;
  rr(x, 28, 90, 9, 4, 'rgba(0,0,0,.6)'); rr(x, 28, Math.max(5, 90 * (full ? 1 : clamp(s.xp / xpNeed(s.lv), 0, 1))), 9, 4, full ? '#ffd84a' : '#8fd8ff'); uiT(full ? 'MAX' : `${s.xp}/${xpNeed(s.lv)}`, x + 96, 37, 11, '#cfe0d8', 'left', 0);
  const gt = `${s.gold.toLocaleString()} G`; ctx.textAlign = 'right'; bigText(gt, 942, 36, gt.length > 13 ? 15 : gt.length > 11 ? 18 : 22, '#ffd84a');
  TABS.forEach(([n, c], i) => {
    const X = MTAB.x + i * MTAB.w, w = MTAB.w - 2, on = i === TOWN.tab, y = on ? MTAB.y - 4 : MTAB.y, h = on ? 44 : MTAB.h;
    if (on) { rr(X, y, w, h, 7, '#2b1a10'); rr(X + 2, y + 2, w - 4, h - 2, 6, '#6b4424'); rr(X + 4, y + 4, w - 8, h - 4, 5, '#1a2029'); ctx.fillStyle = c; ctx.fillRect(X + 12, y + 5, w - 24, 3); } else rr(X, y, w, h, 7, 'rgba(20,24,32,.92)');
    tabIcon(i, X + 24, y + (on ? 24 : 17), on ? c : '#8593a0'); uiT(n, X + 42, y + (on ? 30 : 23), 15, on ? '#fff1dc' : '#a9b6bb');
    if (i === GEAR_TAB && boxCount(s)) { circ(X + w - 12, y + 10, 7, '#ffcf3a'); uiT('!', X + w - 12, y + 14, 12, '#3a2408', 'center'); }   // 안 연 상자
  });
}
// 능력치 두 줄 (수련장 · 대장간 말고)
function drawMenuStats(x) {
  const s = slot(); ctx.textAlign = 'left'; ctx.font = uiF(12); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.fillStyle = '#cfe0d8';
  [`공격력 ×${atkMul().toFixed(2)} · 치명타 ${critRate()}% (피해 +${critDmg()}%)`, `HP ${Math.round(CHARS[CH.id].stats.hp * hpMul())} · 받는 피해 -${Math.round(100 - 100 * defMul())}% · 물약 Q${s.pot.hp} W${s.pot.mp} · 정수 ${s.ess}`].forEach((v, i) => { const y = 108 + i * 14; ctx.strokeText(v, x, y); ctx.fillText(v, x, y); });
}
/* ───────── 수련장 ───────── */
// row 0 장착 칸 · 1 모은 스킬 · 2 뽑기 | into: 이 칸(A~F)에 끼울 스킬을 고르는 중 · pick: 이 스킬을 끼울 칸을 고르는 중
const TRN = { row: 0, i: 0, id: '', into: '', pick: '', fresh: new Set() };
const TRG = { slot: i => ({ x: 34 + i * 130, y: 122, w: 122, h: 74 }), sk: i => ({ x: 34 + i * 51.6, y: 234, w: 47, h: 47 }), draw: i => ({ x: 166 + i * 196, y: 430, w: 184, h: 46 }), go: { x: 588, y: 444, w: 340, h: 36 } };
const trList = () => { const o = SKEYS.map(k => CH.keys[k]), p = skPool(CH); return [...o.map(id => p.find(q => q.id === id)), ...p.filter(q => !o.includes(q.id)).sort((a, b) => a.r - b.r)].filter(Boolean).map(q => q.id); };
const trOwn = id => !!slot().skl[id];
const trCancel = () => { TRN.into = ''; TRN.pick = ''; };
function trCur() {   // 지금 설명할 스킬
  if (TRN.cls !== CH.id) { TRN.cls = CH.id; TRN.row = 0; TRN.i = 0; TRN.id = SK.A; TRN.fresh.clear(); trCancel(); }
  if (TRN.pick) return TRN.pick; if (TRN.row === 0) TRN.id = SK[SKEYS[TRN.i]]; else if (TRN.row === 1) TRN.id = trList()[TRN.i];
  return TRN.id || SK.A;
}
function trEquip(key, id) {
  if (!trOwn(id)) { townSay('아직 안 뽑은 스킬이에요 — 아래에서 뽑아 보세요', '#ff8a7a'); sfx('deny'); return; }
  const same = SK[key] === id, n = skInfo(id).name; if (!same) setLoad(key, id); trCancel(); TRN.row = 0; TRN.i = SKEYS.indexOf(key); TRN.pop = key; TRN.popT = .35; sfx(same ? 'coin' : 'open');
  townSay(same ? `${key} 칸에는 이미 ${n}` : `${key} 칸에 끼웠어요 — ${n}`, '#9fd3ff');
}
function trDraw(n) {
  const s = slot(), cost = n >= 10 ? GACHA.price10 : GACHA.price, r = drawSkills(n); trCancel();
  if (!r) { townSay(`골드가 ${(cost - s.gold).toLocaleString()} G 모자라요`, '#ff8a7a'); sfx('deny'); return; }
  r.forEach(g => { if (g.kind === 'new') TRN.fresh.add(g.id); }); TOWN.gres = gresNew(r); sfx('open');
}
// Z: 장착 칸이면 바꿀 스킬 고르기 · 모은 스킬이면 끼울 칸 고르기 · 뽑기면 뽑기
function trGo() {
  const cur = trCur();
  if (TRN.row === 2) { trDraw(TRN.i ? 10 : 1); return; }
  if (TRN.row === 0) { if (TRN.pick) { trEquip(SKEYS[TRN.i], TRN.pick); return; } TRN.into = SKEYS[TRN.i]; TRN.row = 1; TRN.i = Math.max(0, trList().indexOf(cur)); sfx('coin'); return; }
  if (TRN.into) { trEquip(TRN.into, cur); return; }
  if (!trOwn(cur)) { TRN.row = 2; TRN.i = 1; TRN.id = cur; sfx('coin'); return; }
  TRN.pick = cur; TRN.row = 0; TRN.i = Math.max(0, SKEYS.findIndex(k => SK[k] === cur)); sfx('coin');
}
function trSeen() { if (TRN.row === 1) TRN.fresh.delete(trCur()); }
function trainInput(dt) {
  const cur = trCur(), n = [4, trList().length, 2]; TRN.popT = Math.max(0, (TRN.popT || 0) - dt);
  for (const k of SKEYS) if (pressed.has(k)) { trEquip(k, cur); return; }
  const dx = (pressed.has('right') ? 1 : 0) - (pressed.has('left') ? 1 : 0), dy = (pressed.has('down') ? 1 : 0) - (pressed.has('up') ? 1 : 0), busy = TRN.into || TRN.pick;
  if (dx) { const j = TRN.i + dx; if (j < 0 || j >= n[TRN.row]) { if (!busy) { setTab(TOWN.tab + dx); return; } } else { TRN.i = j; sfx('coin'); } }   // 끝에서 한 번 더: 옆 가게
  if (dy && !busy) { const r = clamp(TRN.row + dy, 0, 2); if (r !== TRN.row) { TRN.i = r === 1 ? Math.max(0, trList().indexOf(cur)) : r === 0 ? Math.max(0, SKEYS.findIndex(k => SK[k] === cur)) : 0; TRN.row = r; sfx('coin'); } }
  trCur(); trSeen();
  if (pressed.has('atk') || pressed.has('start')) trGo();
  else if (pressed.has('jump') || pressed.has('pause')) { if (busy) { TRN.row = TRN.pick ? 1 : 0; TRN.i = TRN.pick ? trList().indexOf(TRN.pick) : SKEYS.indexOf(TRN.into); trCancel(); sfx('coin'); } else townBack(); }
  else if (pressed.has('char')) townBack();
}
function trainClick(lx, ly) {
  const cur = trCur();
  for (let i = 0; i < 4; i++) if (vHit(TRG.slot(i), lx, ly)) { if (TRN.pick) { trEquip(SKEYS[i], TRN.pick); return; } if (TRN.row === 0 && TRN.i === i) trGo(); else { trCancel(); TRN.row = 0; TRN.i = i; sfx('coin'); } return; }
  const L = trList(); for (let i = 0; i < L.length; i++) { const b = TRG.sk(i); if (vHit({ x: b.x - 2, y: b.y - 8, w: 51, h: 76 }, lx, ly)) { if (TRN.into) { TRN.row = 1; TRN.i = i; trEquip(TRN.into, L[i]); return; } if (TRN.row === 1 && TRN.i === i) trGo(); else { trCancel(); TRN.row = 1; TRN.i = i; trCur(); trSeen(); sfx('coin'); } return; } }
  for (let i = 0; i < 2; i++) if (vHit(TRG.draw(i), lx, ly)) { TRN.id = cur; TRN.row = 2; TRN.i = i; trDraw(i ? 10 : 1); return; }
  if (vHit(TRG.go, lx, ly)) { if (TRN.row === 2) { const j = trList().indexOf(cur); if (trOwn(cur)) { TRN.row = 1; TRN.i = j; } else { trDraw(1); return; } } trGo(); }
}
function trTile(q, x, y, z, on, own) {
  const c = own ? q.r ? SK_RAR[q.r].col : '#9fb4bd' : '#2c363d'; if (on) uiGlow(x, y, z, z);
  rr(x, y, z, z, 8, '#080c11'); const g = ctx.createLinearGradient(0, y, 0, y + z); g.addColorStop(0, own ? selA(c, .5) : '#151b21'); g.addColorStop(1, own ? selA(c, .12) : '#0d1216'); rr(x + 2, y + 2, z - 4, z - 4, 6, g); ctx.strokeStyle = c; ctx.lineWidth = 2; uiBox(x + 2, y + 2, z - 4, z - 4, 6); ctx.stroke();
  ctx.save(); if (!own) ctx.globalAlpha *= .35; ctx.translate(x + z / 2, y + z / 2 - (own ? 3 : 0)); ctx.scale(z / 56, z / 56); skillIcon(q.icon, 0, 0); ctx.restore();
  if (own) { const k = z / 5.6; for (let i = 0; i < 5; i++) rr(x + z / 2 - k * 2.4 + i * k, y + z - 11, k - 2, 5, 1, i < q.lv ? '#ffd84a' : 'rgba(0,0,0,.65)'); }
}
const trKey = (k, x, y, z) => { rr(x, y, z, z, 4, '#e6f4ff'); uiT(k, x + z / 2, y + z * .78, Math.round(z * .72), '#10202c', 'center'); };
function trSay(cur) {   // 스승의 한마디
  if (TRN.pick) return '어느 칸에 두겠느냐?'; if (TRN.into) return `${TRN.into} 칸에 둘 기술을 골라 보거라.`;
  if (!trOwn(cur)) return '아직 네 것이 아니구나. 뽑아 보겠느냐?'; if (slot().gold < GACHA.price) return '골드를 모아 다시 오너라.';
  if (slot().skl[cur].lv >= 5) return '더 가르칠 것이 없구나. 훌륭하다!'; return '새 기술을 익혀 보겠느냐?';
}
function drawTrain(t) {
  const s = slot(), cur = trCur(), q = skInfo(cur), own = trOwn(cur), L = trList(), C = '#9fd3ff', cost = [GACHA.price, GACHA.price10];
  uiFrame(16, 88, 548, 252, C); uiFrame(16, 346, 548, 150, C); uiFrame(572, 88, 372, 408, C);
  // 장착한 스킬
  uiT(TRN.pick ? '어느 칸에 끼울까요?' : '장착한 스킬', 34, 114, 14, TRN.pick ? GOLDEN : C);
  SKEYS.forEach((k, i) => {
    const b = TRG.slot(i), e = skInfo(SK[k]), on = TRN.row === 0 && TRN.i === i, z = TRN.pop === k ? TRN.popT * 14 : 0; rr(b.x, b.y, b.w, b.h, 8, TRN.pick || TRN.into === k ? 'rgba(255,227,154,.14)' : 'rgba(255,255,255,.05)');
    trTile(e, b.x + 6 - z / 2, b.y + 6 - z / 2, 62 + z, on, true); trKey(k, b.x + 74, b.y + 7, 22); uiT(`Lv${e.lv}`, b.x + 74, b.y + 46, 14, '#ffd84a'); ctx.textAlign = 'left'; ctx.fillStyle = '#cfe0d8'; if (e.lv < 5) uiT(`${e.pc}/${e.need}`, b.x + 74, b.y + 64, 12, '#a9bcb3', 'left', 0); else uiT('최대', b.x + 74, b.y + 64, 12, '#9fffe0', 'left', 0);
  });
  // 모은 스킬
  uiT(TRN.into ? `${TRN.into} 칸에 끼울 스킬을 골라요` : '내 스킬', 34, 220, 14, TRN.into ? GOLDEN : C); if (!TRN.into) uiT(`${L.filter(trOwn).length} / ${L.length} 모음`, 92, 220, 13, '#cfe0d8', 'left', 0);
  L.forEach((id, i) => {
    const b = TRG.sk(i), e = skInfo(id), o = trOwn(id), at = SKEYS.find(k => SK[k] === id); trTile(e, b.x, b.y, b.w, TRN.row === 1 ? TRN.i === i : TRN.pick === id, o);
    if (at) trKey(at, b.x + 31, b.y - 6, 17); else if (TRN.fresh.has(id)) { rr(b.x + 17, b.y - 7, 33, 16, 4, '#ff6a8a'); uiT('NEW', b.x + 33.5, b.y + 5, 11, '#fff', 'center'); }
    uiT(SK_RAR[e.r].n, b.x + b.w / 2, b.y + 63, 12, o ? e.r ? SK_RAR[e.r].col : '#b9c8c2' : '#75848c', 'center', 0);
  });
  uiT(TRN.into || TRN.pick ? 'Z 끼우기  ·  X 그만두기' : own ? 'A S D F 를 누르면 그 칸에 바로 끼워요' : '아직 안 뽑은 스킬이에요 · 오른쪽에서 미리 봐요', 34, 322, 13, '#a9bcb3', 'left', 0);
  // 스승과 뽑기
  if (imOk(VIMG.faces)) { const c = VSPR.fc; ctx.save(); uiBox(28, 360, 126, 124, 6); ctx.clip(); ctx.imageSmoothingEnabled = true; ctx.drawImage(VIMG.faces, 0, VSPR.face.indexOf('hanseol') * c, c, c, 28, 360, 126, 126); ctx.restore(); }
  uiT(`“${trSay(cur)}”`, 166, 380, 14, '#ffe9c4');
  [['영웅', s.pity, GACHA.pity, SK_RAR[2].col], ['전설', s.pityL, GACHA.pityL, SK_RAR[3].col]].forEach(([n, v, m, c], i) => { const x = TRG.draw(i).x; uiT(n, x, 403, 13, c); uiT(`${m - v}번 안에 꼭 나와요`, x + 184, 403, 12, '#cfe0d8', 'right', 0); rr(x, 409, 184, 10, 4, '#05080c'); if (v > 0) rr(x + 1, 410, Math.max(6, 182 * clamp(v / m, 0, 1)), 8, 3, c); });
  [1, 10].forEach((n, i) => { const poor = s.gold < cost[i]; uiBtn(TRG.draw(i), i ? '10회 · 희귀 1개 보장' : '1회 뽑기', i ? '#ffc24a' : '#e8d9a8', !poor, `${cost[i].toLocaleString()} G`, poor ? '#ff8a7a' : '#3a2408', TRN.row === 2 && TRN.i === i); });
  // 시범 · 설명
  const X = 588, R = 928, col = q.r ? SK_RAR[q.r].col : '#e6f4ff'; rr(X, 104, 340, 116, 5, '#10202c');
  if (SKD && !SKD.bad && SKD.id === cur) { ctx.save(); uiBox(X, 104, 340, 116, 5); ctx.clip(); ctx.imageSmoothingEnabled = false; ctx.drawImage(SKDC.cv, X, 104, 340, 116); if (SKD.t < .15) { ctx.fillStyle = `rgba(8,12,18,${1 - SKD.t / .15})`; ctx.fillRect(X, 104, 340, 116); } ctx.restore(); }
  rr(X + 5, 109, 38, 18, 4, 'rgba(0,0,0,.6)'); uiT('시범', X + 24, 122, 12, '#e6f4ff', 'center');
  trTile(q, X, 228, 46, false, own); ctx.fillStyle = own ? col : '#a9b6bb'; ctx.textAlign = 'left'; fitText(q.name, X + 56, 246, 200, 20, 14, true); uiT(own ? `Lv${q.lv}` : '미보유', R, 246, 15, own ? '#ffd84a' : '#ff9a8a', 'right');
  uiT(`${SK_RAR[q.r].n}  ·  MP ${q.mp}  ·  쿨타임 ${q.cd}초`, X + 56, 267, 13, '#cfe0d8', 'left', 0);
  let y = 282, tight = 0; const F = '#e9f3ee', line = (tag, on, c, txt) => { uiT(tag, X, y, 12, on ? c : '#75848c'); const w = ctx.measureText(tag).width; ctx.textAlign = 'left'; ctx.font = uiF(12, 0); ctx.fillStyle = on ? F : '#93a2a8'; if (ctx.measureText(txt).width > 332 - w && !tight) { y += 14; fitText(txt, X + 14, y, 326, 12, 10); } else fitText(txt, X + w + 8, y, 332 - w, 12, 10); y += 17; };
  const box = (head, c, txt) => { ctx.font = uiF(12, 0); const l = skWrap(txt, 322).slice(0, tight > 1 ? 1 : 3), h = 20 + l.length * 15; rr(X, y, 340, h, 6, selA(c, .12)); ctx.fillStyle = c; ctx.fillRect(X, y + 4, 3, h - 8); uiT(head, X + 11, y + 15, 12, c); if (tight > 1) { ctx.fillStyle = F; ctx.font = uiF(12, 0); fitText(txt, X + 11, y + 30, 322, 12, 10); } else l.forEach((v, i) => uiT(v, X + 11, y + 30 + i * 15, 12, F, 'left', 0)); y += h + (tight > 1 ? 3 : 5); };
  const jb = jobOf(CH.id, curJob()), oi = SKEYS.find(k => CH.keys[k] === cur), js = jb && oi && jb.skills.find(v => v[0] === oi);
  const body = () => {
    y = 282;
    if (q.was) box(`전직 변신   ${q.was} → ${q.name}`, jobColor(), q.jd); else if (js) box(`${jb.name}의 스킬   ${CH.moves[cur].name} → ${q.name}`, jobColor(), js[2]);
    else q.pre.forEach(({ b, m }) => box(`${b.name}가 되면 → ${m.name}`, b.color, m.jd));
    if (!jb && oi && !q.pre.length) JOBS[CH.id].forEach(b => { const v = b.skills.find(z => z[0] === oi); if (v) box(`${b.name}가 되면 → ${v[1]}`, b.color, v[2]); });
    y += tight > 1 ? 8 : 11; [3, 5].forEach(l => { if (q.up[l]) line(`${own && q.lv >= l ? '★' : '☆'} Lv${l}`, own && q.lv >= l, '#ffd84a', q.up[l]); });
    q.traits.forEach(v => line(`${s.lv >= v.L ? '◆' : '◇'} ${v.n} (캐릭터 Lv${v.L})`, s.lv >= v.L, '#ff9ad0', v.d));
  };
  // 자리가 모자라면 설명을 한 줄로 줄여요: 먼저 안 보이게 재 보고 맞는 모양으로 그려요
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 0, 0); ctx.clip(); for (tight = 0; tight < 3; tight++) { body(); if (y <= 434) break; } ctx.restore(); body();
  TRN.bot = y;   // 시험에서 넘침을 봐요
  const dm = l => `+${15 * (l - 1)}%`; uiT(own ? q.lv >= 5 ? `피해 ${dm(5)}` : `피해 ${dm(q.lv)} → ${dm(q.lv + 1)}` : '뽑으면 바로 쓸 수 있어요', X, 434, 13, '#fff1dc'); if (own) uiT(q.lv >= 5 ? '최대 레벨' : `조각 ${q.pc} / ${q.need}`, R, 434, 13, '#9fffe0', 'right');
  const lab = TRN.row === 2 ? own ? '끼울 칸 고르기' : '1회 뽑기' : TRN.pick ? `${SKEYS[TRN.i]} 칸에 끼우기` : TRN.into ? own ? `${TRN.into} 칸에 끼우기` : '아직 안 뽑은 스킬' : TRN.row === 0 ? '이 칸의 스킬 바꾸기' : own ? '끼울 칸 고르기' : '뽑으러 가기';
  uiBtn(TRG.go, `${TRN.row === 2 ? '' : 'Z  '}${lab}`, '#8fd0ff', own || !TRN.into);
  // 아랫줄: 알림이 있으면 알림, 없으면 조작 안내
  if (TOWN.msgT > 0) { ctx.save(); ctx.globalAlpha = clamp(TOWN.msgT * 2, 0, 1); ctx.textAlign = 'center'; bigText(TOWN.msg, 540, 520, 17, TOWN.msgC, '#06201a'); ctx.restore(); }
  else uiT('←→ ↑↓ 고르기   ·   Z 결정   ·   Tab 다른 가게   ·   X 닫기   ·   C 캐릭터 고르기', 540, 520, 13, '#cfe0d8', 'center');
}
