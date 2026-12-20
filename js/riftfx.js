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
