// 던전 브레이커 — 대장간 (모루 앞 강화 화면) · 뽑기 카드 뒤집기
/* ───────── 대장간: 착용 장비 + 가방에서 골라 모루 위에 올리고 강화해요 ─────────
   규칙(성공률 · 하락 · 파괴 · 기운 · 대성공)은 gear.js enTry, 단계별 모습은 render.js gearIconE, 여기는 화면 · 입력만.
   +9까지 만들 때는 망치 한 번, +10 도전부터는 달구기 → 두드리기 3번 → 담금질 */
const FG = { f: 0, i: 0, row: 0 };   // 거르기 · 고른 칸(0~6 착용, 7~ 가방) · 가방 첫 줄
const FG_FILT = [['모두', null], ['무기', ['wpn']], ['방어구', ['head', 'body', 'feet', 'glove', 'belt']], ['장신구', ['acc']]];
const FG_COL = 5, FG_ROW = 5, DEEP_FROM = 9, DEEP_HITS = 3;
const fgBag = () => { const L = FG_FILT[FG.f][1]; return slot().bag.filter(g => !L || L.includes(g.s)); };
const fgAt = i => i < NEQ ? slot().eq[GSLOTS[i]] : fgBag()[i - NEQ];
const fgCell = i => i < NEQ ? { x: 34 + i * 44.5, y: 94, s: 40 } : { x: 34 + ((i - NEQ) % FG_COL) * 62, y: 166 + (Math.floor((i - NEQ) / FG_COL) - FG.row) * 62, s: 56 };
const fgRows = () => Math.ceil((FG.f ? fgBag().length : bagMax(slot())) / FG_COL);
function fgSel(i) { FG.i = i; if (i >= NEQ) { const r = Math.floor((i - NEQ) / FG_COL); FG.row = clamp(FG.row, r - FG_ROW + 1, r); } }
// 장비 · 가방이 바뀌었어도 고른 칸이 늘 안쪽에 있게
function fgFix() {
  const n = fgBag().length; if (FG.i >= NEQ && FG.i - NEQ >= n) fgSel(n ? NEQ + n - 1 : 0);
  FG.row = clamp(FG.row, 0, Math.max(0, fgRows() - FG_ROW));
}
const FG_TABS = TABS.map((q, i) => ({ x: 16 + i * 76, y: 8, w: 73, h: 28 })), FG_FB = FG_FILT.map((q, i) => ({ x: 34 + i * 78, y: 52, w: 74, h: 24 }));
const FG_UP = { x: 268, y: 140, w: 34, h: 21 }, FG_DN = { x: 306, y: 140, w: 34, h: 21 }, FG_GO = { x: 560, y: 398, w: 200, h: 44 };
const FG_OPT = ['bless', 'down', 'brk'].map((k, i) => ({ k, x: 788, y: 222 + i * 32, w: 146, h: 27 }));
// 이번 강화에 붙는 값: 축복 · 보호 (보호는 그 단계부터만 써요)
function forgeOpts(it) {
  const n = it.en || 0, c = enCost(n), P = TOWN.prot || {}, bless = !!TOWN.bless && n < EN_MAX;
  const pDown = !!P.down && n >= PROT.down.from, pBrk = !!P.brk && n >= PROT.brk.from;
  const gold = c.gold * ((bless ? BLESS.gold : 1) + (pDown ? PROT.down.gold : 0) + (pBrk ? PROT.brk.gold : 0));
  return { gold, ess: c.ess + (pBrk ? PROT.brk.ess : 0), bless, pDown, pBrk };
}
const forgePrice = it => it.brk ? (c => ({ gold: c.gold, ess: c.ess }))(enRepCost()) : forgeOpts(it);
function forgeOpt(k) {
  if (k === 'bless') { TOWN.bless = !TOWN.bless; townSay(TOWN.bless ? `강화 축복 — 성공률 +${BLESS.rate}%, 골드 ${BLESS.gold}배` : '강화 축복을 껐어요', '#ffd84a'); }
  else { const P = PROT[k]; TOWN.prot = TOWN.prot || {}; TOWN.prot[k] = !TOWN.prot[k]; townSay(TOWN.prot[k] ? `${P.name} — +${P.from}부터, 골드 +${P.gold * 100}%${P.ess ? ` · 정수 +${P.ess}` : ''}` : `${P.name}를 껐어요`, '#9fe8ff'); }
  sfx('coin');
}
// 망치 막대: 바늘 자리 0~1 (왔다 갔다), 가운데 ±4% = +5%p, ±12% = +2%p. 세 번 두드릴 때는 평균
const HAM_SPD = 1.15, HEAT_T = 1.1, HIT_T = .6, QUENCH_T = 1.9, SWING_T = .32;
const forgePos = t => { const k = (t * HAM_SPD) % 2; return k < 1 ? k : 2 - k; };
const forgeZone = p => Math.abs(p - .5) < .04 ? 5 : Math.abs(p - .5) < .12 ? 2 : 0;
const DUCHIL = { deep: ['불이 좋군. 세 번일세.', '숨 고르고. 세 번이야.'], ok: ['소리가 맑군.', '잘 붙었네.'], great: ['허! 이런 건 오랜만이군.'], fail: ['쇠가 아직 덜 익었어.', '천천히 하게.'], down: ['…너무 식었군.'], break: ['…미안하네. 조각은 모아 뒀네.'], fix: ['이제 다시 쓸 만하네.'] };
const forgeSay = k => { TOWN.duch = { text: pick(DUCHIL[k]), t: 2.8 }; };
function forgeStart() {
  const s = slot(), it = fgAt(FG.i), no = (m, c = '#ff8a7a') => { townSay(m, c); sfx('deny'); };
  if (!it) return no('강화할 장비를 골라요', '#ffb05a');
  const n = it.en || 0; if (!it.brk && n >= EN_MAX) return no('이미 최대예요', '#ffb05a');
  const c = forgePrice(it);
  if (s.gold < c.gold) return no(`골드가 ${(c.gold - s.gold).toLocaleString()} G 모자라요`);
  if (s.ess < c.ess) return no(`정수가 ${c.ess - s.ess}개 모자라요 (장비를 분해하면 얻어요)`);
  if (it.brk) { s.gold -= c.gold; s.ess -= c.ess; enRepair(it); writeSave(); townSay(`${gnm(it)} 복구 완료!`); forgeSay('fix'); TOWN.hammer = .5; sfx('ham'); return; }
  const deep = n >= DEEP_FROM; TOWN.ham = { it, deep, ph: deep ? 'heat' : 'aim', t: 0, wait: 0, sw: 0, hits: [], pos: 0 };
  if (deep) forgeSay('deep'); sfx(deep ? 'charge' : 'coin');
}
// 내리치기 (skip이면 보너스 없이). 마지막 망치에서 값을 내고 굴려요
function forgeStrike(skip) {
  const H = TOWN.ham; if (!H || H.wait > 0 || (H.ph !== 'aim' && H.ph !== 'beat')) return;
  H.pos = forgePos(H.t); H.sw = SWING_T; H.hits.push(skip ? 0 : forgeZone(H.pos)); sfx('ham');
  if (H.deep && skip) while (H.hits.length < DEEP_HITS) H.hits.push(0);
  if (H.deep && H.hits.length < DEEP_HITS) { H.wait = .45; return; }
  const s = slot(), it = H.it, o = forgeOpts(it);
  if (s.gold < o.gold || s.ess < o.ess) { TOWN.ham = null; townSay('골드나 정수가 모자라요', '#ff8a7a'); sfx('deny'); return; }
  H.bonus = Math.round(H.hits.reduce((a, b) => a + b, 0) / H.hits.length); H.rate = enRate(it, { ...o, bonus: H.bonus }); H.n0 = it.en || 0; H.snap = { ...it };   // snap: 결과가 나오기 전까지 화면에 보일 모습
  s.gold -= o.gold; s.ess -= o.ess; const r = enTry(it, { ...o, bonus: H.bonus }); writeSave();
  H.res = r.res; H.en = r.en; H.ph = H.deep ? 'quench' : 'hit'; H.t = 0;
}
const HAM_MSG = {
  ok: H => [`${gnm(H.it)} 강화 성공!`, '#ffd84a'], great: H => [`대성공! ${gnm(H.it)} (한 번에 +2)`, '#fff1a0'],
  fail: H => [`강화 실패… 장인의 기운이 쌓였어요 (다음 ${enRate(H.it, forgeOpts(H.it))}%)`, '#c8d2e0'],
  down: H => [`강화 실패… +${H.n0} → +${H.en}로 떨어졌어요`, '#ff8a7a'], break: H => [`${gName(H.it)}이(가) 부서졌어요! 복구하면 +${EN_DOWN}으로 돌아와요`, '#ff5a4a'],
};
function forgeKey(k) {
  const H = TOWN.ham; if (!H) return;
  if (k === 'cancel' && (H.ph === 'heat' || H.ph === 'aim' || H.ph === 'beat')) {
    if (H.hits.length) { townSay('두드리기 시작한 쇠는 멈출 수 없어요', '#ffb05a'); sfx('deny'); } else { TOWN.ham = null; sfx('deny'); } return; }
  if (H.ph === 'heat') H.t = HEAT_T;
  else if (H.ph === 'aim' || H.ph === 'beat') forgeStrike(k === 'skip');
  else if (H.ph === 'hit') H.t = HIT_T; else if (H.ph === 'quench') H.t = QUENCH_T;   // 건너뛰기
  else if (H.ph === 'res' && H.t > .35) TOWN.ham = null;
}
function forgeInput(dt) {
  const H = TOWN.ham; H.t += H.wait > 0 ? 0 : dt; H.sw = Math.max(0, H.sw - dt);
  if (H.wait > 0) { H.wait -= dt; if (H.wait <= 0) H.t = 0; }
  if (H.ph === 'heat' && H.t >= HEAT_T) { H.ph = 'beat'; H.t = 0; }
  else if (H.ph === 'hit' && H.t - dt < HIT_T / 2 && H.t >= HIT_T / 2 && H.t < HIT_T) { H.sw = SWING_T; sfx('ham'); }
  else if (H.ph === 'quench' && H.t - dt < .6 && H.t >= .6 && H.t < QUENCH_T) forgeHiss();
  if ((H.ph === 'hit' && H.t >= HIT_T) || (H.ph === 'quench' && H.t >= QUENCH_T)) {
    H.ph = 'res'; H.t = 0; const [m, c] = HAM_MSG[H.res](H); townSay(m, c); forgeSay(H.res); if (H.res === 'ok' || H.res === 'great') TOWN.cheer = .9;
    sfx({ ok: 'fsucc', great: 'fgreat', break: 'fbreak' }[H.res] || 'ffail'); return;
  }
  if (pressed.has('atk') || pressed.has('start')) forgeKey('atk');
  else if (pressed.has('jump')) forgeKey('skip');
  else if (pressed.has('pause') || pressed.has('menu')) forgeKey('cancel');
}
function forgeHiss() { if (!AC || !soundOn) return; try { noise(1.1, 3800, 'highpass', .22); } catch (e) {} }   // 담금질: 치익
/* ── 고르기 ── */
function fgInput() {
  fgFix(); let c = FG.i; const n = fgBag().length, j = c - NEQ;
  if (pressed.has('left')) { if (c === 0 || (j >= 0 && j % FG_COL === 0)) { setTab(TOWN.tab - 1); return; } c--; }
  else if (pressed.has('right')) { if (c === NEQ - 1 || (j >= 0 && (j % FG_COL === FG_COL - 1 || j === n - 1))) { setTab(TOWN.tab + 1); return; } c++; }
  else if (pressed.has('down')) { if (j < 0) { if (n) c = NEQ + Math.min(n - 1, FG.row * FG_COL + Math.min(FG_COL - 1, Math.round(c * 4 / 6))); } else if (j + FG_COL < n) c += FG_COL; else if (Math.floor(j / FG_COL) < Math.floor((n - 1) / FG_COL)) c = NEQ + n - 1; }
  else if (pressed.has('up') && j >= 0) c = j < FG_COL ? Math.round(j * 6 / 4) : c - FG_COL;
  if (c !== FG.i) { fgSel(c); sfx('coin'); }
  if (pressed.has('atk') || pressed.has('start')) forgeStart();
  else if (pressed.has('A')) forgeOpt('bless'); else if (pressed.has('S')) forgeOpt('down'); else if (pressed.has('D')) forgeOpt('brk');
  else if (pressed.has('F')) fgFilter((FG.f + 1) % FG_FILT.length);
  else if (pressed.has('jump') || pressed.has('pause') || pressed.has('char')) townBack();
}
function fgFilter(f) { FG.f = f; FG.row = 0; if (FG.i >= NEQ || f) fgSel(fgBag().length ? NEQ : 0); sfx('coin'); }
function fgClick(lx, ly) {
  if (TOWN.ham) { forgeKey(vHit(VMB, lx, ly) ? 'cancel' : 'atk'); return; }
  if (vHit(VMB, lx, ly)) { closeTown(); return; }
  const at = L => L.findIndex(b => vHit(b, lx, ly)); let i;
  if ((i = at(FG_TABS)) >= 0) { if (i !== TOWN.tab) setTab(i); return; }
  if ((i = at(FG_FB)) >= 0) { fgFilter(i); return; }
  if ((i = at(FG_OPT)) >= 0) { forgeOpt(FG_OPT[i].k); return; }
  if (vHit(FG_GO, lx, ly)) { forgeStart(); return; }
  if (fgRows() > FG_ROW && (vHit(FG_UP, lx, ly) || vHit(FG_DN, lx, ly))) { const mx = fgRows() - FG_ROW; FG.row = clamp(FG.row + (vHit(FG_UP, lx, ly) ? -1 : 1), 0, mx); return; }
  const n = fgBag().length;
  for (let k = 0; k < NEQ + n; k++) { const r = fgCell(k); if (k >= NEQ && (r.y < 160 || r.y > 440)) continue; if (vHit({ x: r.x, y: r.y, w: r.s, h: r.s }, lx, ly)) { if (FG.i === k) forgeStart(); else { fgSel(k); sfx('coin'); } return; } }
}
/* ── 그리기 ── */
const fglow = (x, y, r, a, c = '255,200,100') => { if (a <= 0) return; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
const ftx = (s, x, y, z, c, al = 'left', b = 'bold') => { ctx.textAlign = al; ctx.font = `${b} ${z}px ${FONT}`; ctx.fillStyle = c; ctx.fillText(s, x, y); };
const fpanel = b => { rr(b.x, b.y, b.w, b.h, 10, 'rgba(24,16,12,.93)'); ctx.strokeStyle = '#7a5434'; ctx.lineWidth = 2; ctx.strokeRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4); };
const ANV = [672, 226], FIRE_AT = [532, 262], TUB = [722, 330];   // 모루 · 화로 · 물통 (방 그림 자리)
// 방 (도트 화면): 화로가 숨 쉬고, 달굴 때 · 두드릴 때 더 밝아져요
function drawForgeRoom(t) {
  const im = VIMG.forge, H = TOWN.ham, hot = H && H.ph === 'heat' ? Math.min(1, H.t / HEAT_T) : 0, f = .8 + .2 * Math.sin(t * 9) * Math.sin(t * 5.3);
  if (imOk(im)) { ctx.imageSmoothingEnabled = false; ctx.drawImage(im, 0, 0, W, H0); } else { ctx.fillStyle = '#2a1a12'; ctx.fillRect(0, 0, W, H0); }
  ctx.fillStyle = 'rgba(10,4,2,.3)'; ctx.fillRect(0, 0, W, H0);
  fglow(532, 262, 250 + hot * 60, (.3 + hot * .3) * f, '255,130,40'); fglow(ANV[0], 300, 150, .2 * f, '255,170,70');
  for (let i = 0; i < 6 + hot * 14; i++) { const k = (t * (.35 + (i % 4) * .08) + i * .37) % 1; ctx.fillStyle = `rgba(255,${150 + i % 3 * 40},70,${1 - k})`; ctx.fillRect(500 + (i * 29) % 66 + Math.sin(t * 3 + i) * 5, 285 - k * (70 + hot * 60), 2.5, 2.5); }
  drawFolk('duchil', 432, 378, 1, t, false);
}
const H0 = 540;
// 달궈진 쇠: 그림 모양 그대로 붉게 (작은 판에 그려 덧칠)
let HOTCV = null;
function drawHot(g, x, y, k, heat) {
  const S = 220; if (!HOTCV) { HOTCV = document.createElement('canvas'); HOTCV.width = HOTCV.height = S; }
  const keep = ctx; ctx = HOTCV.getContext('2d');
  try { ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, S, S); gearIcon(g.s, S / 2, S / 2, 4, '#ffb05a', g.ch, g.lv); ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = `rgba(255,${Math.round(70 + heat * 70)},24,${heat * .55})`; ctx.fillRect(0, 0, S, S); ctx.globalCompositeOperation = 'source-over'; } finally { ctx = keep; }
  fglow(x, y, 46 * k * .9, heat * .6, '255,120,40'); const z = S * k / 4; ctx.imageSmoothingEnabled = true; ctx.drawImage(HOTCV, x - z / 2, y - z / 2, z, z);
}
function drawHammer(q) {   // q: 0 들기 → 1 끝 (앞 1/3에 내리쳐요)
  const a = -1.15 + Math.min(1, q * 3) * 1.15 - Math.max(0, q - .5) * .9;
  ctx.save(); ctx.translate(ANV[0] + 88, ANV[1] + 62); ctx.rotate(a); rr(-6, -84, 12, 96, 3, '#8a6a4a'); rr(-7, -84, 4, 96, 2, '#b08a5e'); rr(-44, -112, 64, 32, 4, '#8c99aa'); rr(-44, -112, 64, 9, 4, '#dbe4ee'); rr(-44, -112, 8, 32, 3, '#5f6b7a'); ctx.restore();
  if (q > .3 && q < .75) { const k = (q - .3) / .45; fglow(ANV[0], ANV[1] + 30, 110, .7 * (1 - k)); for (let i = 0; i < 18; i++) { const b = -Math.PI * (.08 + .84 * ((i * .618) % 1)), r = 20 + k * (70 + (i % 5) * 26); ctx.fillStyle = i % 3 ? '#ffd27a' : '#fff4d8'; ctx.fillRect(ANV[0] + Math.cos(b) * r, ANV[1] + 30 + Math.sin(b) * r + k * k * 40, 3, 3); } }
}
function drawForge(t) {
  fgFix(); const s = slot(), Hm = TOWN.ham, hide = Hm && (Hm.ph === 'hit' || Hm.ph === 'quench'), vis = g => hide && g === Hm.it ? Hm.snap : g;   // 결과가 나오기 전엔 강화 전 모습
  const it0 = Hm ? Hm.it : fgAt(FG.i), it = it0 && vis(it0), res = Hm && Hm.ph === 'res' ? Hm.res : null;
  // 위: 가게 줄 · 골드
  FG_TABS.forEach((b, i) => { const on = i === TOWN.tab; rr(b.x, b.y, b.w, b.h, 7, on ? '#a8602a' : 'rgba(24,16,12,.88)'); ftx(TABS[i][0], b.x + b.w / 2, b.y + 19, 14, on ? '#fff1dc' : '#b59c86', 'center'); });
  ctx.textAlign = 'right'; bigText(`${s.gold.toLocaleString()} G`, 944, 23, 17, '#ffd84a'); bigText(`정수 ${s.ess}`, 944, 40, 12, '#9fe8ff');
  // 왼쪽: 내 아이템
  fpanel({ x: 16, y: 44, w: 344, h: 444 });
  FG_FB.forEach((b, i) => { const on = i === FG.f; rr(b.x, b.y, b.w, b.h, 6, on ? '#a8602a' : 'rgba(60,42,30,.9)'); ftx(FG_FILT[i][0], b.x + b.w / 2, b.y + 17, 13, on ? '#fff1dc' : '#c9b09a', 'center'); });
  ftx('착용 중', 34, 89, 11, '#c9a27a');
  GSLOTS.forEach((k, i) => { ctx.save(); const L = FG_FILT[FG.f][1]; if (L && !L.includes(k)) ctx.globalAlpha = .35; gearSlotBox(vis(s.eq[k]), fgCell(i), FG.i === i, t, GSLOT[k].name); ctx.restore(); });
  const L = fgBag(), rows = fgRows();
  ftx(`가방 ${s.bag.length} / ${bagMax(s)}`, 34, 156, 12, '#c9a27a');
  if (rows > FG_ROW) [[FG_UP, '▲', FG.row > 0], [FG_DN, '▼', FG.row < rows - FG_ROW]].forEach(([b, c, on]) => { rr(b.x, b.y, b.w, b.h, 5, on ? 'rgba(96,64,40,.95)' : 'rgba(44,32,24,.8)'); ftx(c, b.x + b.w / 2, b.y + 15, 12, on ? '#ffe0b0' : '#6f5c4c', 'center'); });
  for (let j = FG.row * FG_COL; j < (FG.row + FG_ROW) * FG_COL && j < (FG.f ? Math.max(L.length, 25) : bagMax(s)); j++) gearSlotBox(vis(L[j]), fgCell(NEQ + j), FG.i === NEQ + j, t);
  // 가운데: 모루 위 무기
  const shake = res === 'break' ? Math.max(0, 1 - Hm.t * 1.5) * 9 : res === 'down' ? Math.max(0, 1 - Hm.t * 3) * 5 : Hm && Hm.sw > SWING_T * .4 && Hm.sw < SWING_T * .7 ? 4 : 0;
  ctx.save(); if (OPT.shake && shake) ctx.translate(rand(-shake, shake), rand(-shake, shake));
  if (it) {
    let x = ANV[0], y = ANV[1], k = 3.3, heat = 0;
    if (Hm && Hm.deep) {
      const e = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
      if (Hm.ph === 'heat') { const q = Hm.t / HEAT_T, a = e(q * 4), b = e((q - .75) * 4), m = a - b; x = lerp(ANV[0], FIRE_AT[0], m); y = lerp(ANV[1], FIRE_AT[1], m); k = 3.3 - m; heat = e(q * 1.3); }
      else if (Hm.ph === 'beat') heat = 1;
      else if (Hm.ph === 'quench') { const m = e((Hm.t - .25) / .4), b = e((Hm.t - 1.5) / .35); x = lerp(ANV[0], TUB[0], m - b); y = lerp(ANV[1], TUB[1], m - b); k = 3.3 - (m - b) * 1.4; heat = 1 - e((Hm.t - .6) / .6); }
    }
    if (heat > .02) drawHot(it, x, y, k, heat); else { if (!res) y += Math.sin(t * 2) * 2; gearIconE(it, x, y, k, t); }
    if (Hm && Hm.ph === 'quench' && Hm.t > .5) for (let i = 0; i < 34; i++) { const q = (Hm.t - .5) * .95 - (i % 12) * .05; if (q <= 0) continue; const a = clamp(1 - q / 1.3, 0, 1); fglow(TUB[0] + Math.sin(i * 2.4 + q * 2) * (16 + q * 60), TUB[1] + 24 - q * (90 + (i % 5) * 40), 30 + q * 52, a * .34, '232,238,244'); }
    if (Hm && Hm.sw > 0) drawHammer(1 - Hm.sw / SWING_T); else if (Hm && (Hm.ph === 'aim' || Hm.ph === 'beat')) drawHammer(0);
    if (TOWN.hammer > 0) fglow(ANV[0], ANV[1] + 20, 130, TOWN.hammer);
    if (!Hm) enBadge(it, ANV[0] + 92, ANV[1] - 62, 30);
    if (Hm && Hm.wait > 0) { const h = Hm.hits[Hm.hits.length - 1]; ctx.textAlign = 'center'; bigText(h === 5 ? '완벽해요!' : h ? '좋아요' : '빗나갔어요', ANV[0] - 20, 116, 24, h === 5 ? '#ffd84a' : h ? '#ffe9b0' : '#c8bdb2'); }
  } else ftx('왼쪽에서 장비를 골라요', ANV[0] - 60, ANV[1], 15, '#ffe0b0', 'center');
  if (res) {
    const c = { ok: '#ffd84a', great: '#fff1a0', fail: '#c8d2e0', down: '#ff8a7a', break: '#ff4a3a' }[res], big = { ok: '성공!', great: '대성공!!', fail: '실패…', down: '하락 ▼', break: '파괴!!' }[res], q = Math.min(1, Hm.t / .22), good = res === 'ok' || res === 'great', up = good && enTier(Hm.en) > enTier(Hm.n0);
    if (good) { const n = res === 'great' || up ? 30 : 16, C = EN_TIERS[enTier(Hm.en)].rgb; fglow(ANV[0], ANV[1], 170 + 50 * q, .5 * (1 - Hm.t / 1.6), C); for (let i = 0; i < n; i++) { const a = i * 2.4, r = 30 + Hm.t * 230; ctx.globalAlpha = clamp(1.2 - Hm.t, 0, 1); circ(ANV[0] + Math.cos(a) * r, ANV[1] + Math.sin(a) * r * .7, 3, i % 2 ? `rgb(${C})` : '#ffffff'); } ctx.globalAlpha = 1; }
    if (res === 'break') for (let i = 0; i < 18; i++) { const a = i * 1.7, r = 20 + Hm.t * 260; ctx.fillStyle = i % 3 ? '#c8d2e0' : '#ff6a5a'; ctx.save(); ctx.translate(ANV[0] + Math.cos(a) * r, ANV[1] + Math.sin(a) * r * .7 + Hm.t * Hm.t * 120); ctx.rotate(a + Hm.t * 6); ctx.fillRect(-6, -3, 12, 6); ctx.restore(); }
    ctx.save(); ctx.translate(ANV[0] - 60, 88); ctx.scale(1.5 - .5 * q, 1.5 - .5 * q); ctx.textAlign = 'center'; bigText(big, 0, 0, res === 'great' ? 44 : 38, c, '#140a08'); ctx.restore();
    ctx.textAlign = 'center'; bigText(res === 'fail' ? `+${Hm.n0} 그대로` : res === 'break' ? '복구할 수 있어요' : `+${Hm.n0} → +${Hm.en}${up ? `  「${EN_TIERS[enTier(Hm.en)].name}」` : ''}`, ANV[0] - 60, 118, 18, c, '#140a08');
  }
  ctx.restore();
  // 오른쪽: 이번 강화
  fpanel({ x: 778, y: 44, w: 166, h: 330 });
  if (it) {
    const R = RARITY[it.r], n = it.en || 0, o = forgeOpts(it), c = forgePrice(it), T = EN_TIERS[it.brk ? 0 : enTier(n)], mx = !it.brk && n >= EN_MAX;
    ctx.textAlign = 'center'; ctx.fillStyle = R.col; fitText(gName(it), 861, 70, 146, 15, 10, true);
    ftx(`${R.name} · ${GSLOT[it.s].name} · Lv${it.lv}`, 861, 88, 11, '#c9b09a', 'center', '');
    if (it.brk) { ftx('부서짐', 861, 122, 22, '#ff6a5a', 'center'); ftx('지금은 힘이 없어요', 861, 148, 12, '#ffb0a0', 'center'); ftx(`복구하면 +${EN_DOWN}`, 861, 170, 13, '#ffe0b0', 'center'); }
    else {
      if (mx) ftx(`+${n} 최대`, 861, 120, 22, T.col, 'center'); else { ftx(`+${n}`, 824, 120, 22, T.col, 'center'); ftx('▶', 861, 117, 13, '#c9b09a', 'center'); ftx(`+${n + 1}`, 898, 120, 22, EN_TIERS[enTier(n + 1)].col, 'center'); }
      ctx.textAlign = 'center'; ctx.fillStyle = '#9fffb0'; fitText(enTxt(it.s, mx ? n : n + 1), 861, 142, 146, 12, 9, true);
      if (!mx) {
        const rate = Hm && Hm.rate && Hm.ph !== 'res' ? Hm.rate : enRate(it, o), risk = n >= EN_BRKLV && !o.pBrk ? [`실패: 하락 · ${Math.round(EN_BRK * 100)}% 파괴`, '#ff6a5a'] : n >= EN_DOWN && !o.pDown ? [`실패하면 +${n - 1}로 하락`, '#ff9a7a'] : n >= EN_DOWN ? ['보호 중 — 안 떨어져요', '#9fe8ff'] : ['실패해도 그대로예요', '#b9a898'];
        ftx('성공률', 794, 166, 12, '#c9b09a'); ftx(`${rate}%`, 928, 166, 16, '#ffe9c4', 'right'); rr(794, 173, 134, 7, 3, '#0d0908'); rr(794, 173, 134 * rate / 100, 7, 3, '#ffb84a');
        if (it.ki) ftx(`장인의 기운 +${it.ki}%`, 861, 194, 11, '#ffd84a', 'center'); ftx(risk[0], 861, 212, 11, risk[1], 'center');
      }
    }
    if (!mx) { ftx(`골드 ${c.gold.toLocaleString()}`, 794, 340, 13, s.gold < c.gold && !Hm ? '#ff8a7a' : '#ffd84a'); if (c.ess) ftx(`정수 ${c.ess}`, 794, 360, 13, s.ess < c.ess && !Hm ? '#ff8a7a' : '#9fe8ff'); }
  }
  FG_OPT.forEach((b, i) => { const on = b.k === 'bless' ? TOWN.bless : TOWN.prot && TOWN.prot[b.k]; rr(b.x, b.y, b.w, b.h, 6, on ? '#7a5320' : 'rgba(48,34,26,.95)'); ftx(`${'ASD'[i]} ${b.k === 'bless' ? '강화 축복' : PROT[b.k].name}`, b.x + 9, b.y + 18, 12, on ? '#ffe9a0' : '#b39c88'); ftx(on ? '켜짐' : '꺼짐', b.x + b.w - 8, b.y + 18, 11, on ? '#ffd84a' : '#8f7a69', 'right'); });
  // 아래: 망치질
  fpanel({ x: 376, y: 386, w: 568, h: 102 }); const cx = 660;
  if (!Hm) {
    const n = it ? it.en || 0 : 0, mx = it && !it.brk && n >= EN_MAX, off = !it || mx, pr = it && forgePrice(it), poor = it && !off && (s.gold < pr.gold || s.ess < pr.ess);
    rr(FG_GO.x, FG_GO.y, FG_GO.w, FG_GO.h, 9, off || poor ? 'rgba(60,46,36,.95)' : '#b4602a'); if (!off && !poor) { ctx.strokeStyle = `rgba(255,216,120,${.5 + .4 * Math.sin(t * 4)})`; ctx.lineWidth = 2; ctx.strokeRect(FG_GO.x + 3, FG_GO.y + 3, FG_GO.w - 6, FG_GO.h - 6); }
    ftx(mx ? '최대 강화예요' : it && it.brk ? 'Z 복구하기' : 'Z 강화하기', cx, FG_GO.y + 29, 19, off || poor ? '#a08c7a' : '#fff1dc', 'center');
    ftx(!it ? '착용 장비와 가방 모두 강화할 수 있어요' : it.brk ? '조각을 모아 다시 붙여요' : mx ? '더는 두드릴 곳이 없어요' : n >= DEEP_FROM ? '달구기 → 두드리기 3번 → 담금질' : '망치 한 번으로 강화해요 (+10 도전부터 3단계)', cx, 468, 13, '#d9bfa4', 'center');
  } else {
    if (Hm.deep) { const st = Hm.ph === 'heat' ? 0 : Hm.ph === 'beat' ? 1 : 2; ['1 달구기', '2 두드리기', '3 담금질'].forEach((q, i) => { rr(390 + i * 94, 394, 88, 21, 6, i === st ? '#a8602a' : 'rgba(60,42,30,.9)'); ftx(q, 434 + i * 94, 409, 12, i === st ? '#fff1dc' : i < st ? '#ffd27a' : '#a08c7a', 'center'); });
      for (let i = 0; i < DEEP_HITS; i++) { const h = Hm.hits[i]; circ(872 + i * 24, 404, 7, h === undefined ? '#3a2a20' : h === 5 ? '#ffd84a' : h ? '#c98a3a' : '#7f7068'); } }
    const bx = 396, bw = 528, by = 424, bh = 28;
    if (Hm.ph === 'aim' || Hm.ph === 'beat') {
      rr(bx, by, bw, bh, 8, '#0d0908'); rr(bx + bw * .38, by + 3, bw * .24, bh - 6, 5, 'rgba(255,170,60,.45)'); rr(bx + bw * .46, by + 3, bw * .08, bh - 6, 4, '#ffd84a');
      const nx = bx + bw * (Hm.wait > 0 ? Hm.pos : forgePos(Hm.t)); ctx.fillStyle = '#fff'; ctx.fillRect(nx - 2, by - 5, 4, bh + 10);
      ftx(Hm.hits.length ? 'Z · 클릭: 내리치기   X: 그냥 치기' : 'Z · 클릭: 내리치기   X: 그냥 치기   Esc: 그만두기', cx, 474, 13, '#ffe0b0', 'center');
    } else if (Hm.ph === 'heat') { rr(bx, by, bw, bh, 8, '#0d0908'); rr(bx, by, bw * clamp(Hm.t / HEAT_T, 0, 1), bh, 8, '#e8642a'); ftx('화로에서 달구는 중…', cx, 474, 13, '#ffe0b0', 'center'); }
    else if (Hm.ph === 'res') ftx('Z · 클릭으로 닫기', cx, 444, 15, '#ffe0b0', 'center');
    else { ftx(Hm.ph === 'quench' ? '물에 식히는 중…' : '두드리는 중…', cx, 440, 15, '#ffe0b0', 'center'); ftx(`성공 ${Hm.rate}%${Hm.bonus ? `  (망치 +${Hm.bonus}%)` : ''}`, cx, 464, 13, '#ffd84a', 'center'); }
  }
  if (TOWN.duch && TOWN.duch.t > 0) vBubble(454, 258, TOWN.duch.text, FOLK.duchil.col);
  ctx.textAlign = 'center';
  if (TOWN.msgT > 0) { ctx.save(); ctx.globalAlpha = clamp(TOWN.msgT * 2, 0, 1); bigText(TOWN.msg, 544, 517, 17, TOWN.msgC, '#1a0c06'); ctx.restore(); }
  else { ctx.font = `bold 12px ${FONT}`; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; const h = '방향키 고르기 (끝에서 ← → 가게)   ·   Z 강화   ·   A S D 축복 · 보호   ·   F 거르기   ·   X 닫기'; ctx.strokeText(h, 544, 516); ctx.fillStyle = '#e8d8c6'; ctx.fillText(h, 544, 516); }
}
/* ── 뽑기 카드 뒤집기: 뒷면 색으로 등급을 살짝 알려 줘요. 영웅 1/4 · 전설 1/2은 한 단계 낮은 색으로 보이다 뒤집을 때 올라가요 ── */
const GRES_FAKE = [0, 0, .25, .5];
const gresShow = L => L.map(g => g.r >= 2 && Math.random() < GRES_FAKE[g.r] ? g.r - 1 : g.r);
const gresNew = L => ({ list: L, t: 0, open: L.map(() => false), ft: L.map(() => 0), show: gresShow(L) });
const pityBar = (v, max) => { const n = Math.round(clamp(v / max, 0, 1) * 5); return '▮'.repeat(n) + '▯'.repeat(5 - n); };
function gresFlip(i, at) {
  const G2 = TOWN.gres; if (G2.open[i]) return; G2.open[i] = true; G2.ft[i] = at;
}
function gresKey(k) {
  const G2 = TOWN.gres; if (!G2 || G2.t < .3) return;
  if (G2.open.every(Boolean)) { if (G2.t > Math.max(...G2.ft) + .3) TOWN.gres = null; else G2.ft = G2.ft.map(f => Math.min(f, G2.t - .3)); return; }   // 뒤집는 중이면 바로 다 보여 주기
  if (k === 'all') { let j = 0; G2.open.forEach((o, i) => { if (!o) gresFlip(i, G2.t + .08 * j++); }); sfx('card'); return; }
  gresFlip(G2.open.indexOf(false), G2.t); sfx('card');
}
function gresInput(dt) {
  const G2 = TOWN.gres; G2.t += dt;
  G2.list.forEach((g, i) => { if (G2.open[i] && G2.ft[i] + .14 <= G2.t && G2.ft[i] + .14 > G2.t - dt) { if (g.r >= 2) sfx('rare'); if (g.r > G2.show[i]) sfx('flash'); } });
  if (pressed.has('atk') || pressed.has('start')) gresKey('one');
  else if (pressed.has('jump') || pressed.has('pause')) gresKey('all');
}
function drawGres() {
  const G2 = TOWN.gres, L = G2.list, one = L.length === 1, cw = one ? 170 : 116, ch = one ? 210 : 150, gap = 12, T = G2.t;
  ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; bigText(`스킬 뽑기 ${L.length}회`, W / 2, 74, 26, '#e6f4ff', '#10243a');
  const cols = one ? 1 : 5, x0 = W / 2 - (cols * cw + (cols - 1) * gap) / 2, y0 = one ? 130 : 104;
  L.forEach((g, i) => {
    const k = clamp((T - i * .05) / .25, 0, 1); if (k <= 0) return;
    const x = x0 + (i % cols) * (cw + gap), y = y0 + Math.floor(i / cols) * (ch + gap) + (1 - k) * 20;
    const fk = G2.open[i] ? clamp((T - G2.ft[i]) / .28, 0, 1) : 0, front = fk >= .5, sx = Math.abs(Math.cos(fk * Math.PI)) || .02;
    const tr = front ? g.r : G2.show[i], col = SK_RAR[tr].col;
    ctx.save(); ctx.globalAlpha = k; ctx.translate(x + cw / 2, 0); ctx.scale(sx, 1); ctx.translate(-(x + cw / 2), 0);
    if (tr >= 2 || (!front && tr >= 1)) { const gl = ctx.createRadialGradient(x + cw / 2, y + ch / 2, 10, x + cw / 2, y + ch / 2, cw); const a = front ? 1 : .55 + .25 * Math.sin(T * 6 + i);
      gl.addColorStop(0, tr === 3 ? `rgba(255,190,90,${.55 * a})` : tr === 2 ? `rgba(200,130,255,${.45 * a})` : `rgba(110,170,255,${.35 * a})`); gl.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gl; ctx.fillRect(x - cw / 2, y - ch / 3, cw * 2, ch * 1.6); }
    if (!front) {   // 뒷면
      rr(x, y, cw, ch, 10, 'rgba(22,30,46,.98)'); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.strokeRect(x + 2, y + 2, cw - 4, ch - 4);
      ctx.strokeStyle = col; ctx.globalAlpha = k * .5; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + cw / 2, y + 18); ctx.lineTo(x + cw - 18, y + ch / 2); ctx.lineTo(x + cw / 2, y + ch - 18); ctx.lineTo(x + 18, y + ch / 2); ctx.closePath(); ctx.stroke();
      ctx.globalAlpha = k; ctx.font = `bold ${one ? 34 : 26}px ${FONT}`; ctx.fillStyle = col; ctx.fillText('?', x + cw / 2, y + ch / 2 + 10);
    } else {
      const q = skInfo(g.id), up = g.r > G2.show[i], ft = T - G2.ft[i];
      rr(x, y, cw, ch, 10, 'rgba(14,22,34,.97)'); ctx.strokeStyle = col; ctx.lineWidth = g.r >= 2 ? 3 : 2; ctx.strokeRect(x + 1, y + 1, cw - 2, ch - 2);
      ctx.save(); ctx.translate(x + cw / 2, y + (one ? 66 : 46)); ctx.scale(one ? .95 : .65, one ? .95 : .65); skillIcon(q.icon, 0, 0); ctx.restore();
      ctx.font = `bold 11px ${FONT}`; ctx.fillStyle = col; ctx.fillText(SK_RAR[g.r].n + (up ? ' ▲' : ''), x + cw / 2, y + (one ? 124 : 88));
      ctx.font = `bold ${one ? 17 : 13}px ${FONT}`; ctx.fillStyle = '#f4fbf6'; ctx.fillText(q.name, x + cw / 2, y + (one ? 148 : 108));
      const tag = g.kind === 'new' ? ['NEW!', '#ffd84a'] : g.kind === 'up' ? [`Lv${g.lv}!`, '#9fffe0'] : g.kind === 'ess' ? [`정수 +${g.ess}`, '#c8b0ff'] : ['조각 +1', '#9fb3aa'];
      ctx.font = `bold ${one ? 16 : 13}px ${FONT}`; ctx.fillStyle = tag[1]; ctx.fillText(tag[0], x + cw / 2, y + (one ? 180 : 132));
      if (ft < .5 && (g.r >= 2 || up)) { ctx.globalAlpha = k * (1 - ft / .5); ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, cw, ch); }
    }
    ctx.restore();
  });
  const done = G2.open.every(Boolean);
  if (T > .6) { ctx.font = `13px ${FONT}`; ctx.fillStyle = `rgba(207,224,216,${.6 + .4 * Math.sin(T * 4)})`; ctx.fillText(done ? 'Z · 클릭으로 닫기' : 'Z · 클릭: 한 장 뒤집기   X: 모두 뒤집기', W / 2, 456); }
}
