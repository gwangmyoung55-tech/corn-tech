// 던전 브레이커 — 균열 그리기: 몬스터 아우라 · 방 분위기 · 신호(말풍선 · 머리 표시) · 정예 선 · 틈 · 폭주 테두리
// render.js · floor.js 다음에 읽혀요. 규칙은 brain.js, 상수는 rift.js. 그리기만 해요 (G를 바꾸지 않아요, 티끌 위치는 t로 계산)
/* ───────── 균열 아우라: 보라 불꽃 테두리 + 위로 오르는 티끌 ───────── */
function riftAura(e, x, y, r, t) {
  const pul = .5 + .5 * Math.sin(t * 6 + e.x * .02), h = (ETYPES[e.t].boss ? 120 : 80) * r;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y - h * .5, 4, x, y - h * .5, h * .85);
  g.addColorStop(0, `rgba(150,60,255,${.16 + .1 * pul})`); g.addColorStop(.6, `rgba(110,30,220,${.1 + .06 * pul})`); g.addColorStop(1, 'rgba(80,0,160,0)');
  ctx.fillStyle = g; ctx.fillRect(x - h, y - h * 1.4, h * 2, h * 1.6);
  for (let i = 0; i < 5; i++) {   // 티끌
    const k = ((t * .7 + i * .21 + (e.x % 97) * .01) % 1), px = x + Math.sin(i * 2.1 + t * 2) * 22 * r, py = y - 10 - k * h * 1.1;
    ctx.globalAlpha = (1 - k) * .8; ctx.fillStyle = i % 2 ? '#d9a8ff' : '#9a5aff'; ctx.fillRect(px - 2, py - 2, 3, 3);
  }
  if (EFXS.e_rift_aura && imgReady('efx')) {   // 그림: 보라 불꽃 테가 몸을 감싸요 (보스는 크게)
    const s = r * (ETYPES[e.t].boss ? 1.75 : 1); drawFx('e_rift_aura', Math.floor(t * 10 + e.x * .01) % 6, x, y + 6 * s, { sx: s, alpha: .75 + .25 * pul, add: true }); ctx.restore(); return;
  }
  ctx.globalAlpha = .45 + .3 * pul; ctx.strokeStyle = '#b05aff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(x, y + 2, 30 * r, 8 * r, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}
/* ───────── 균열 방 분위기: 보라 덧칠 · 먼 하늘의 틈 · 떠다니는 티끌 (폭주 중엔 더 어둡게) ───────── */
function riftRoomFx(cam, t) {
  ctx.save();
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = G.riftFrenzy ? 'rgba(120,70,170,.85)' : 'rgba(170,130,220,.6)'; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {   // 하늘의 틈 (천천히 따라오는 먼 배경)
    const bx = ((i * 380 + 140) - cam * .15) % (W + 300) - 150, by = 60 + i * 37, a = .35 + .15 * Math.sin(t * 1.5 + i);
    ctx.strokeStyle = `rgba(190,110,255,${a})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bx, by);
    for (let k = 1; k <= 5; k++) ctx.lineTo(bx + k * 16 + Math.sin(i * 3 + k) * 6, by + k * 14 + (k % 2 ? 6 : -4)); ctx.stroke();
    ctx.strokeStyle = `rgba(20,0,30,${a})`; ctx.lineWidth = 1; ctx.stroke();
  }
  for (let i = 0; i < 22; i++) {   // 떠다니는 티끌
    const k = (t * .05 + i * .137) % 1, x = ((i * 173.3 - cam * .5) % W + W) % W + Math.sin(t + i) * 10, y = 470 - k * 430;
    ctx.globalAlpha = Math.sin(k * Math.PI) * .7; ctx.fillStyle = i % 3 ? '#a86aff' : '#e0c0ff'; ctx.fillRect(x, y, 3, 3);
  }
  ctx.restore();
}
/* ───────── 신호 · 선 · 틈 · 폭주 테두리 (drawWorldUI에서, 선명한 해상도) ───────── */
const SIG_COL = { '↗': '#ffb05a', '◆': '#9fd3ff', '◎': '#ff6a8a', '⚑': '#ffcf5a' };
function riftSignals(cam, t) {
  if (!G || !isRift()) return;
  ctx.save();
  for (const e of G.enemies) {   // 균열 방패 선 · 보스 부하 선
    if (e.dead) continue;
    const a = e.wardBy && !e.wardBy.dead ? e.wardBy : null, r = ETYPES[e.t].r;
    if (a) { ctx.strokeStyle = `rgba(160,120,255,${.55 + .3 * Math.sin(t * 8)})`; ctx.lineWidth = 3; ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.moveTo(a.x - cam, a.y - a.z - 50 * ETYPES[a.t].r); ctx.lineTo(e.x - cam, e.y - e.z - 50 * r); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(190,160,255,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(e.x - cam, e.y - e.z - 50 * r, 36 * r, 56 * r, 0, 0, Math.PI * 2); ctx.stroke(); }
    if (e.minions) for (const m of e.minions) if (!m.dead) { ctx.strokeStyle = `rgba(190,90,255,${.45 + .3 * Math.sin(t * 10 + m.x)})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(e.x - cam, e.y - e.z - 70 * r); ctx.lineTo(m.x - cam, m.y - m.z - 40 * ETYPES[m.t].r); ctx.stroke(); }
    if (e.state === 'rheal' && e.healTo && !e.healTo.dead) { const h = e.healTo, k = clamp(e.st / RB.healT, 0, 1);   // 균열 주술사 치유: 초록 선이 점점 굵어져요
      ctx.strokeStyle = `rgba(120,255,150,${.4 + .4 * k})`; ctx.lineWidth = 2 + 3 * k; ctx.beginPath(); ctx.moveTo(e.x - cam, e.y - e.z - 60 * r); ctx.lineTo(h.x - cam, h.y - h.z - 50 * ETYPES[h.t].r); ctx.stroke(); }
    if (e.state === 'rparry') { ctx.strokeStyle = `rgba(160,210,255,${.5 + .35 * Math.sin(t * 16)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(e.x - cam, e.y - e.z - 55 * r, 46 * r, 64 * r, 0, 0, Math.PI * 2); ctx.stroke(); }   // 받아치기 자세: 푸른 테
    if (e.mirrorT > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(e.x - cam, e.y - 50 * r, 4, e.x - cam, e.y - 50 * r, 70 * r); g.addColorStop(0, `rgba(240,245,255,${.35 + .25 * Math.sin(t * 20)})`); g.addColorStop(1, 'rgba(200,220,255,0)'); ctx.fillStyle = g; ctx.fillRect(e.x - cam - 80 * r, e.y - 130 * r, 160 * r, 150 * r); ctx.restore(); }
  }
  for (const q of G.rifts || []) {   // 차원 도약 · 소환 틈: 세로로 갈라지는 보라 틈
    const k = Math.min(1, q.t / Math.max(.1, q.dur)), x = q.x - cam, h = (q.gate ? 110 : 80) * (.3 + .7 * k), a = q.t > q.dur ? 1 - (q.t - q.dur) / .3 : 1;
    if (EFXS.e_rift_gate && imgReady('efx')) {   // 그림: 틈이 열렸다(0~2) 닫혀요(3~4)
      const f = q.t < q.dur ? Math.min(2, Math.floor(k * 3)) : 3 + Math.min(1, Math.floor((q.t - q.dur) / .15)); drawFx('e_rift_gate', f, x, q.y + 4, { sx: q.gate ? 1.3 : 1, alpha: clamp(a, 0, 1) }); continue;
    }
    ctx.save(); ctx.globalAlpha = clamp(a, 0, 1); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x, q.y - h / 2, 2, x, q.y - h / 2, h * .7); g.addColorStop(0, 'rgba(200,110,255,.6)'); g.addColorStop(1, 'rgba(120,40,220,0)'); ctx.fillStyle = g; ctx.fillRect(x - h, q.y - h * 1.2, h * 2, h * 1.4);
    ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#12001c'; ctx.beginPath(); ctx.moveTo(x, q.y - h); ctx.lineTo(x + 7 * k + 2, q.y - h / 2); ctx.lineTo(x, q.y); ctx.lineTo(x - 7 * k - 2, q.y - h / 2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#d9a8ff'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
  }
  ctx.textAlign = 'center';
  for (const e of G.enemies) if (!e.dead && e.mk) {   // 머리 위 표시 ↗ ◆ ◎ ⚑
    const r = ETYPES[e.t].r, y = e.y - e.z - (e.elite ? 140 : 112) * r, bob = Math.sin(t * 8) * 2;
    ctx.font = `bold 22px ${FONT}`; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.strokeText(e.mk.icon, e.x - cam, y + bob); ctx.fillStyle = SIG_COL[e.mk.icon] || '#fff'; ctx.fillText(e.mk.icon, e.x - cam, y + bob);
  }
  for (const q of G.sigs || []) {   // 말풍선 (0.8초)
    const e = q.e, r = ETYPES[e.t].r, a = Math.min(1, (q.dur - q.t) / .15, q.t / .08);
    ctx.font = `bold 13px ${FONT}`; const w = ctx.measureText(q.txt).width + 16, x = clamp(e.x - cam, w / 2 + 4, W - w / 2 - 4), y = e.y - e.z - (e.elite ? 162 : 132) * r - 6;
    ctx.globalAlpha = clamp(a, 0, 1); rr(x - w / 2, y - 16, w, 22, 8, 'rgba(14,6,24,.88)'); ctx.strokeStyle = '#b05aff'; ctx.lineWidth = 1.5; ctx.strokeRect(x - w / 2 + .5, y - 15.5, w - 1, 21);
    ctx.fillStyle = 'rgba(14,6,24,.88)'; ctx.beginPath(); ctx.moveTo(e.x - cam - 5, y + 6); ctx.lineTo(e.x - cam + 5, y + 6); ctx.lineTo(e.x - cam, y + 12); ctx.fill();
    ctx.fillStyle = '#f4eaff'; ctx.fillText(q.txt, x, y); ctx.globalAlpha = 1;
  }
  // 사냥꾼이 버릇을 노리는 중: 주인공 머리 위 ◎
  const p = G.p; if (G.habit && G.enemies.some(o => !o.dead && hasAf(o, 'hunter')) && (G.habit.bait > G.playT || G.playT - G.habit.pot < 1.5)) {
    ctx.font = `bold 20px ${FONT}`; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.strokeText('◎', p.x - cam, p.y - p.z - 128); ctx.fillStyle = '#ff6a8a'; ctx.fillText('◎', p.x - cam, p.y - p.z - 128);
  }
  if (G.riftFrenzy) {   // 폭주: 화면 테두리 보라
    const k = .55 + .35 * Math.sin(t * 6); ctx.strokeStyle = `rgba(176,90,255,${k})`; ctx.lineWidth = 8; ctx.strokeRect(4, 4, W - 8, H - 8);
    ctx.strokeStyle = `rgba(60,0,90,${k * .6})`; ctx.lineWidth = 3; ctx.strokeRect(10, 10, W - 20, H - 20);
  }
  ctx.restore();
}
