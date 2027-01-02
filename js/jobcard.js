// 던전 브레이커 — 전직 순간: 내 스킬 카드가 한 장씩 뒤집히며 새 스킬로 바뀌어요
// 시험 합격(game.js finishExam) · 갈래 바꾸기 · 전직 탭 「다시 보기」(town.js)에서 openJobCards를 불러요
let JC = null;
const JCD = { w: 146, h: 184, gap: 8, y: 88, first: .5, step: .34, flip: .46 };
function openJobCards(from, to, wait = 0) {
  const sl = slot(), b = jobOf(CH.id, to); if (!b) return;
  const card = (id, key) => { const a = jobBase(CH, id, from), z = jobBase(CH, id, to), sk = key && b.skills.find(q => q[0] === key); return { id, key: SKEYS.find(k => SK[k] === id) || '', a: a.name, ai: a.icon, z: z.name, zi: z.icon, d: z.jd || (sk ? sk[2] : ''), col: id.startsWith('n_') ? SK_RAR[skRar(CH, id)].col : '#cfe0d8', lv: skLv(id) }; };
  const orig = SKEYS.map(k => card(CH.keys[k], k)), all = Object.keys(CH.moves).filter(k => jobMorph(CH.id, to, k)), own = all.filter(k => sl.skl[k] && sl.skl[k].lv > 0);
  own.sort((x, y) => skRar(CH, y) - skRar(CH, x));
  JC = { t: 0, wait, scene, b, was: from ? jobOf(CH.id, from).name : CH.job, rows: [orig, own.map(k => card(k))].filter(r => r.length), miss: all.length - own.length, n: 0, parts: [] };
  JC.list = JC.rows.flat(); JC.end = JCD.first + (JC.list.length - 1) * JCD.step + JCD.flip;
}
// 장면이 떠 있나 (main.js). 기다리는 동안은 게임이 그대로 흘러요
function jcOn(dt) { if (!JC) return false; if (JC.scene !== scene) { JC = null; return false; } if (JC.wait > 0) { JC.wait -= dt; return false; } return true; }
function jcNext() { if (!JC || JC.wait > 0 || JC.t < .35) return; if (JC.t < JC.end) { JC.t = JC.end; JC.n = JC.list.length; JC.list.forEach((c, i) => jcSpark(i, 5)); sfx('rare'); JC.rang = true; } else { JC = null; sfx('coin'); } }   // 한 번 누르면 모두 뒤집고, 또 누르면 닫혀요
function jcInput(dt) {
  if (['atk', 'start', 'jump', 'pause', 'esc'].some(k => pressed.has(k))) { jcNext(); if (!JC) return; }
  JC.t += dt;
  while (JC.n < JC.list.length && JC.t >= JCD.first + JC.n * JCD.step + JCD.flip / 2) { jcSpark(JC.n, 16); JC.n++; sfx('card'); }
  if (JC.t >= JC.end && !JC.rang) { JC.rang = true; sfx('rare'); }
  for (const q of JC.parts) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 260 * dt; } JC.parts = JC.parts.filter(q => q.t < q.max);
}
const jcClick = () => jcNext();
function jcRect(i) { let r = 0, k = i; while (k >= JC.rows[r].length) k -= JC.rows[r++].length; const n = JC.rows[r].length, one = JC.rows.length === 1; return { x: (W - n * JCD.w - (n - 1) * JCD.gap) / 2 + k * (JCD.w + JCD.gap), y: JCD.y + (one ? 90 : r * (JCD.h + 10)) }; }
function jcSpark(i, n) { const R = jcRect(i), c = JC.b.color; for (let j = 0; j < n; j++) { const a = Math.random() * 6.283, v = 80 + Math.random() * 240; JC.parts.push({ x: R.x + JCD.w / 2, y: R.y + JCD.h / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, t: 0, max: .4 + Math.random() * .3, c: j % 3 ? c : '#ffffff' }); } }
function drawJobCards(t) {
  if (!JC || JC.wait > 0) return; const b = JC.b, k = clamp(JC.t / .3, 0, 1), done = JC.t >= JC.end;
  ctx.save(); ctx.globalAlpha = k; ctx.fillStyle = 'rgba(4,8,12,.96)'; ctx.fillRect(-OX, 0, W + 2 * OX, H);
  ctx.save(); ctx.translate(W / 2, H / 2 - 10); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = b.color;   // 뒤에서 천천히 도는 빛줄기
  for (let i = 0; i < 12; i++) { ctx.globalAlpha = k * .045; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 620, t * .12 + i * .5236, t * .12 + i * .5236 + .2); ctx.fill(); } ctx.restore();
  ctx.textAlign = 'center'; bigText(`${b.name}의 스킬로 바뀌었어요`, W / 2, 70, 28, b.color, '#0a1016');
  JC.list.forEach((c, i) => {
    const R = jcRect(i), f = clamp((JC.t - JCD.first - i * JCD.step) / JCD.flip, 0, 1), back = f >= .5, sx = Math.max(.02, Math.abs(Math.cos(f * Math.PI))), pop = 1 + Math.sin(f * Math.PI) * .1, col = back ? b.color : '#6f8790';
    ctx.save(); ctx.translate(R.x + JCD.w / 2, R.y + JCD.h / 2); ctx.scale(sx * pop, pop); ctx.translate(-JCD.w / 2, -JCD.h / 2);
    const g = ctx.createLinearGradient(0, 0, 0, JCD.h); g.addColorStop(0, back ? '#1c3340' : '#17222a'); g.addColorStop(1, back ? '#0b161e' : '#0a1116');
    if (back) { ctx.shadowColor = b.color; ctx.shadowBlur = 8 + Math.sin(f * Math.PI) * 26; } rr(0, 0, JCD.w, JCD.h, 11, g); ctx.shadowBlur = 0;
    ctx.strokeStyle = col; ctx.lineWidth = back ? 2 : 1.5; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(1, 1, JCD.w - 2, JCD.h - 2, 11) : ctx.rect(1, 1, JCD.w - 2, JCD.h - 2); ctx.stroke();
    if (c.key) { ctx.textAlign = 'left'; ctx.font = `bold 12px ${FONT}`; ctx.fillStyle = '#9fffe0'; ctx.fillText(c.key, 10, 19); }
    if (c.lv) { ctx.textAlign = 'right'; ctx.font = `bold 12px ${FONT}`; ctx.fillStyle = '#ffd84a'; ctx.fillText(`Lv${c.lv}`, JCD.w - 10, 19); }
    ctx.save(); ctx.translate(JCD.w / 2, back ? 40 : 66); ctx.scale(back ? .8 : 1.05, back ? .8 : 1.05); if (!back) ctx.globalAlpha *= .75; skillIcon(back ? c.zi : c.ai, 0, 0); ctx.restore();
    ctx.textAlign = 'center';
    if (!back) { ctx.fillStyle = c.col; fitText(c.a, JCD.w / 2, 122, JCD.w - 16, 16, 11, true); ctx.font = `12px ${FONT}`; ctx.fillStyle = '#8fa39a'; ctx.fillText(JC.was, JCD.w / 2, 144); }
    else {
      ctx.font = `11px ${FONT}`; ctx.fillStyle = '#8fa39a'; ctx.fillText(`${c.a} →`, JCD.w / 2, 76);
      ctx.fillStyle = b.color; fitText(c.z, JCD.w / 2, 96, JCD.w - 14, 17, 11, true);
      ctx.font = `12px ${FONT}`; ctx.fillStyle = '#e4efe9'; const L = skWrap(c.d, JCD.w - 16); L.slice(0, 5).forEach((s, j) => ctx.fillText(s + (j === 4 && L.length > 5 ? '…' : ''), JCD.w / 2, 115 + j * 15));
    }
    const fl = 1 - Math.abs(f - .5) * 5; if (fl > 0) { ctx.globalAlpha = k * fl * .8; rr(0, 0, JCD.w, JCD.h, 11, '#ffffff'); }
    ctx.restore();
  });
  for (const q of JC.parts) { ctx.globalAlpha = k * (1 - q.t / q.max); ctx.fillStyle = q.c; ctx.fillRect(q.x - 2, q.y - 2, 4, 4); }
  ctx.globalAlpha = k; ctx.textAlign = 'center';
  if (JC.miss) { ctx.font = `13px ${FONT}`; ctx.fillStyle = '#a9bcb3'; ctx.fillText(`아직 안 뽑은 스킬 ${JC.miss}개도, 뽑으면 ${b.name}의 모습으로 나와요`, W / 2, 492); }
  ctx.globalAlpha = k * (done ? .65 + .35 * Math.sin(t * 4) : .8); ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = done ? '#ffb05a' : '#8fa39a'; ctx.fillText(done ? 'Z · 화면을 눌러 계속' : 'Z · 화면을 눌러 한꺼번에 보기', W / 2, 518);
  ctx.restore();
}
