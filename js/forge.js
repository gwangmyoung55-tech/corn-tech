/* ───────── 10-8 긴장감: 대장간 망치 타이밍 · 강화 결과 연출 / 뽑기 카드 뒤집기 ─────────
   규칙(성공률 · 하락 · 파괴 · 기운 · 대성공)은 gear.js enTry, 여기는 화면 · 입력만. */
// 이번 강화에 붙는 값: 축복 · 보호 (보호는 그 단계부터만 써요)
function forgeOpts(it) {
  const n = it.en || 0, c = enCost(n), P = TOWN.prot || {}, bless = !!TOWN.bless && n < EN_MAX;
  const pDown = !!P.down && n >= PROT.down.from, pBrk = !!P.brk && n >= PROT.brk.from;
  const gold = c.gold * ((bless ? BLESS.gold : 1) + (pDown ? PROT.down.gold : 0) + (pBrk ? PROT.brk.gold : 0));
  return { gold, ess: c.ess + (pBrk ? PROT.brk.ess : 0), bless, pDown, pBrk };
}
// 망치 막대: 바늘 자리 0~1 (왔다 갔다), 가운데 ±4% = +5%p, ±12% = +2%p
const HAM_SPD = 1.15, HAM_HIT = .9;
const forgePos = t => { const k = (t * HAM_SPD) % 2; return k < 1 ? k : 2 - k; };
const forgeZone = p => Math.abs(p - .5) < .04 ? 5 : Math.abs(p - .5) < .12 ? 2 : 0;
// 바늘을 멈춰요 (skip이면 보너스 없이) → 값 내고 굴리기 → 망치질 연출
function forgeStrike(skip) {
  const H = TOWN.ham, s = slot(), it = H && s.eq[H.k]; if (!H || H.ph !== 'aim' || !it) return;
  const o = forgeOpts(it);
  if (s.gold < o.gold || s.ess < o.ess) { TOWN.ham = null; townSay('골드나 정수가 모자라요', '#ff8a7a'); sfx('deny'); return; }
  const pos = forgePos(H.t), bonus = skip ? 0 : forgeZone(pos), n0 = it.en || 0, rate = enRate(it, { ...o, bonus });
  s.gold -= o.gold; s.ess -= o.ess;
  const r = enTry(it, { ...o, bonus }); writeSave();
  TOWN.ham = { k: H.k, ph: 'hit', t: 0, pos, bonus, rate, n0, res: r.res, en: r.en, it };
  sfx('heavy');
}
const HAM_MSG = {
  ok: H => [`${gnm(H.it)} 강화 성공!`, '#ffd84a'], great: H => [`대성공! ${gnm(H.it)} (한 번에 +2)`, '#fff1a0'],
  fail: H => [`강화 실패… 장인의 기운 +${KI_STEP}% (다음 ${enRate(H.it, forgeOpts(H.it))}%)`, '#c8d2e0'],
  down: H => [`강화 실패… +${H.n0} → +${H.en}로 떨어졌어요`, '#ff8a7a'], break: H => [`${H.it.n}이(가) 부서졌어요! 대장간에서 복구할 수 있어요`, '#ff5a4a'],
};
function forgeKey(k) {
  const H = TOWN.ham; if (!H) return;
  if (H.ph === 'aim') { if (k === 'cancel') { TOWN.ham = null; sfx('deny'); } else forgeStrike(k === 'skip'); return; }
  if (H.ph === 'hit') { H.t = HAM_HIT; return; }   // 망치질 건너뛰기
  if (H.ph === 'res' && H.t > .35) TOWN.ham = null;
}
function forgeInput(dt) {
  const H = TOWN.ham; H.t += dt;
  if (H.ph === 'hit') {
    if (Math.floor((H.t - dt) / .3) !== Math.floor(H.t / .3) && H.t < HAM_HIT) sfx('heavy');
    if (H.t >= HAM_HIT) { H.ph = 'res'; H.t = 0; const [m, c] = HAM_MSG[H.res](H); townSay(m, c);
      if (H.res === 'ok' || H.res === 'great') { TOWN.cheer = .9; sfx('clear'); if (H.res === 'great') sfx('flash'); }
      else if (H.res === 'break') { sfx('roar'); sfx('thud'); } else { sfx(H.res === 'down' ? 'thud' : 'block'); sfx('deny'); } }
    return;
  }
  if (pressed.has('atk') || pressed.has('start')) forgeKey('atk');
  else if (pressed.has('jump')) forgeKey('skip');
  else if (pressed.has('pause')) forgeKey(H.ph === 'aim' ? 'cancel' : 'atk');
}
const fglow = (x, y, r, a) => { if (a <= 0) return; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,200,100,${a})`); g.addColorStop(1, 'rgba(255,200,100,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
function drawForgeHam(t) {
  const Hm = TOWN.ham, it = Hm.it || slot().eq[Hm.k]; if (!it) { TOWN.ham = null; return; }
  const res = Hm.ph === 'res' ? Hm.res : null, shake = res === 'break' ? Math.max(0, 1 - Hm.t * 1.5) * 10 : res === 'down' ? Math.max(0, 1 - Hm.t * 3) * 5 : Hm.ph === 'hit' ? (Hm.t % .3 < .06 ? 4 : 0) : 0;
  ctx.save(); ctx.translate(rand(-shake, shake), rand(-shake, shake));
  ctx.fillStyle = 'rgba(0,0,0,.72)'; ctx.fillRect(-20, -20, W + 40, H + 40);
  const cx = W / 2, py = 120, pw = 520, ph = 300;
  rr(cx - pw / 2, py, pw, ph, 14, 'rgba(18,24,34,.97)'); ctx.strokeStyle = res === 'break' || res === 'down' ? '#ff6a5a' : res ? '#ffd84a' : '#8a9bb0'; ctx.lineWidth = 2; ctx.strokeRect(cx - pw / 2 + 1, py + 1, pw - 2, ph - 2);
  ctx.textAlign = 'center';
  const n0 = Hm.ph === 'aim' ? it.en || 0 : Hm.n0, o = forgeOpts(it);
  ctx.font = `bold 20px ${FONT}`; ctx.fillStyle = RARITY[it.r].col; ctx.fillText(Hm.ph === 'aim' ? gnm(it) : `+${n0} ${it.n}`, cx, py + 38);
  if (Hm.ph === 'aim') {
    const n = it.en || 0, base = enRate(it, o);
    ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#cfe0d8'; ctx.fillText(`+${n} → +${n + 1}   성공 ${base}%${it.ki ? ` (기운 +${it.ki})` : ''}`, cx, py + 66);
    const warn = n >= EN_BRKLV && !o.pBrk ? [`실패하면 하락 · ${Math.round(EN_BRK * 100)}%는 파괴!`, '#ff6a5a'] : n >= EN_DOWN && !o.pDown ? ['실패하면 한 단계 떨어져요', '#ffb05a'] : n >= EN_DOWN ? ['보호 중', '#9fe8ff'] : ['실패해도 그대로예요', '#9fb3aa'];
    ctx.font = `bold 14px ${FONT}`; ctx.fillStyle = warn[1]; ctx.fillText(warn[0], cx, py + 90);
    // 막대: 가운데 금색(+5%) · 그 옆 노랑(+2%)
    const bx = cx - 200, by = py + 130, bw = 400, bh = 30, p = forgePos(Hm.t);
    rr(bx, by, bw, bh, 8, '#0b1018'); rr(bx + bw * .38, by + 3, bw * .24, bh - 6, 5, 'rgba(255,216,74,.35)'); rr(bx + bw * .46, by + 3, bw * .08, bh - 6, 4, '#ffd84a');
    ctx.font = `bold 12px ${FONT}`; ctx.fillStyle = '#ffd84a'; ctx.fillText('+5%', cx, by + bh + 18); ctx.fillStyle = 'rgba(255,216,74,.7)'; ctx.fillText('+2%', bx + bw * .41, by + bh + 18); ctx.fillText('+2%', bx + bw * .59, by + bh + 18);
    const nx = bx + bw * p; ctx.fillStyle = '#ffffff'; ctx.fillRect(nx - 2, by - 8, 4, bh + 16); ctx.beginPath(); ctx.moveTo(nx - 8, by - 14); ctx.lineTo(nx + 8, by - 14); ctx.lineTo(nx, by - 4); ctx.fill();
    ctx.font = `14px ${FONT}`; ctx.fillStyle = `rgba(207,224,216,${.65 + .35 * Math.sin(t * 5)})`; ctx.fillText('Z · 클릭: 망치 내리치기   X: 그냥 치기   Esc: 그만두기', cx, py + 222);
    ctx.font = `13px ${FONT}`; ctx.fillStyle = '#ffd84a'; ctx.fillText(`골드 ${o.gold.toLocaleString()} G${o.ess ? `  ·  정수 ${o.ess}` : ''}${o.pDown ? '  ·  하락 방지' : ''}${o.pBrk ? '  ·  파괴 방지' : ''}`, cx, py + 256);
  } else if (Hm.ph === 'hit') {
    const k = Math.floor(Hm.t / .3), f = (Hm.t % .3) / .3, ax = cx, ay = py + 170;
    ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#cfe0d8'; ctx.fillText(`성공 ${Hm.rate}%${Hm.bonus ? `  (망치 +${Hm.bonus}%)` : ''}`, cx, py + 66);
    // 모루 + 망치
    rr(ax - 70, ay + 20, 140, 22, 4, '#3a4250'); rr(ax - 40, ay + 42, 80, 30, 3, '#2a303a');
    ctx.save(); ctx.translate(ax + 70, ay + 6); ctx.rotate(-1.1 + Math.min(1, f * 3) * 1.1); rr(-6, -70, 12, 80, 3, '#8a6a4a'); rr(-28, -92, 56, 30, 4, '#c8d2e0'); ctx.restore();
    if (f < .3) { fglow(ax, ay + 20, 60 + k * 20, .7 - f * 2); for (let i = 0; i < 10; i++) circ(ax + rand(-50, 50), ay + 18 - rand(0, 46), 2.5, '#ffd27a'); }
    ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = '#9fb3aa'; ctx.fillText('Z: 건너뛰기', cx, py + 256);
  } else {
    const c = { ok: '#ffd84a', great: '#fff1a0', fail: '#c8d2e0', down: '#ff8a7a', break: '#ff4a3a' }[res], k = Math.min(1, Hm.t / .25);
    const big = { ok: '성공!', great: '대성공!!', fail: '실패…', down: '하락 ▼', break: '파괴!!' }[res];
    if (res === 'ok' || res === 'great') { fglow(cx, py + 150, 160 + 60 * k, .55 * (1 - Hm.t / 2)); for (let i = 0; i < (res === 'great' ? 26 : 14); i++) { const a = i * 2.4 + Hm.t, r = 40 + Hm.t * 260; circ(cx + Math.cos(a) * r, py + 150 + Math.sin(a) * r * .6, 3, i % 2 ? '#ffd84a' : '#ffffff'); } }
    if (res === 'break') for (let i = 0; i < 18; i++) { const a = i * 1.7, r = 20 + Hm.t * 300; ctx.fillStyle = i % 3 ? '#c8d2e0' : '#ff6a5a'; ctx.save(); ctx.translate(cx + Math.cos(a) * r, py + 150 + Math.sin(a) * r * .7 + Hm.t * Hm.t * 120); ctx.rotate(a + Hm.t * 6); ctx.fillRect(-6, -3, 12, 6); ctx.restore(); }
    ctx.save(); ctx.translate(cx, py + 160); ctx.scale(.6 + .4 * k, .6 + .4 * k); bigText(big, 0, 0, res === 'great' || res === 'break' ? 58 : 50, c, '#140a08'); ctx.restore();
    ctx.font = `bold 17px ${FONT}`; ctx.fillStyle = c;
    const sub = { ok: `+${Hm.n0} → +${Hm.en}`, great: `+${Hm.n0} → +${Hm.en}`, fail: `+${Hm.n0} 그대로 · 장인의 기운 +${KI_STEP}%`, down: `+${Hm.n0} → +${Hm.en}`, break: '대장간에서 복구하면 +10으로 돌아와요' }[res];
    ctx.fillText(sub, cx, py + 214);
    if (Hm.t > .35) { ctx.font = `13px ${FONT}`; ctx.fillStyle = `rgba(207,224,216,${.6 + .4 * Math.sin(t * 4)})`; ctx.fillText('Z · 클릭으로 닫기', cx, py + 256); }
  }
  ctx.restore();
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
  if (k === 'all') { let j = 0; G2.open.forEach((o, i) => { if (!o) gresFlip(i, G2.t + .08 * j++); }); sfx('coin'); return; }
  gresFlip(G2.open.indexOf(false), G2.t); sfx('coin');
}
function gresInput(dt) {
  const G2 = TOWN.gres; G2.t += dt;
  G2.list.forEach((g, i) => { if (G2.open[i] && G2.ft[i] + .14 <= G2.t && G2.ft[i] + .14 > G2.t - dt) { if (g.r >= 2) sfx('clear'); if (g.r > G2.show[i]) sfx('flash'); } });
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
