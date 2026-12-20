/* 2장 ③ 가라앉은 신전: 물웅덩이 · 해류 · 감전 · 신전 적 행동 · 심해의 무녀 패턴 · 물 그리기 (riftfx 다음에 불러요) */
// 물 숫자: slow 물 위 이동 · dodge 구르기 거리 · cur 해류(px/초, 걷기보다 약하게) · shock 감전 시간 · warn 감전 예고
const WATER = { slow: .7, dodge: .75, cur: 70, shock: 1.2, warn: .6, shockK: .6 };

/* ───────── 물웅덩이 · 해류 ───────── */
const inPool = (q, x, y) => q.r ? ((x - q.x) / q.r) ** 2 + ((y - q.y) / (q.r * .45)) ** 2 < 1 : x >= q.x0 && x <= q.x1 && y >= q.y0 && y <= q.y1;
function poolAt(x, y) { if (G.water) for (const q of G.water) if (inPool(q, x, y)) return q; return null; }
const onWater = (x, y) => !!poolAt(x, y) || !!(G.tide && G.tide.on && y >= G.tide.y);
function waterRoom(r) {
  G.water = (r.water || []).map(([x0, x1, y0, y1]) => ({ x0, x1, y0: y0 || CFG.floorTop - 6, y1: y1 || CFG.floorBot + 6, life: Infinity, seed: x0 * 3 + x1, shockT: 0, warnT: 0 }));
  G.cur = (r.current || []).map(([x0, x1, dir, k]) => ({ x0, x1, dir, k: k || 1 }));
  if (typeof waterClearBoss === 'function') waterClearBoss();
}
const pWet = p => p.z <= 0 && p.state !== 'dead' && onWater(p.x, p.y);
const tideSetOn = n => typeof setCount === 'function' && setCount('tide') >= n;
// 주인공 이동 · 구르기 배수 (점프 중이면 물 규칙 없음, 심해 4세트는 안 느려짐)
const waterK = p => pWet(p) && !tideSetOn(4) ? WATER.slow : 1;
const waterDodgeK = p => pWet(p) && !tideSetOn(4) ? WATER.dodge : 1;
// 적 속도 배수: 물 속성 · 떠 있는 적은 그대로
const waterEK = e => { const d = ETYPES[e.t]; return d.aqua || d.float || e.z > 0 || !onWater(e.x, e.y) ? 1 : WATER.slow; };
function curAt(x, y) { let v = 0; if (G.cur) for (const c of G.cur) if (x >= c.x0 && x <= c.x1) v += c.dir * c.k * WATER.cur; if (G.tide && G.tide.on && y >= G.tide.y) v += G.tide.dir * G.tide.cur; return v; }
function updateWater(dt) {
  if (!G.water) return;
  const p = G.p;
  if (pWet(p)) { p.burnT = 0; p.chillT = 0; }   // 물에 들어가면 화상 · 냉기가 꺼져요
  if (p.z <= 0 && p.state !== 'dead' && p.state !== 'dodge') { const v = curAt(p.x, p.y); if (v) p.x = clamp(p.x + v * dt, 20, RW - 20); }
  for (const e of G.enemies) { if (e.dead || e.z > 0 || ETYPES[e.t].float || isBoss(e)) continue; const v = curAt(e.x, e.y); if (v) e.x = clamp(e.x + v * dt, 20, RW - 20); }
  for (const pr of G.projs) if (pr.own === 'e' && !(pr.z > 0)) { const v = curAt(pr.x, pr.y); if (v) pr.x += v * dt; }
}

/* ───────── 그리기: 물 그림(floor_water)이 있으면 그림, 없으면 도형 ───────── */
function drawWater(cam, t) {
  if (!G.water) return;
  ctx.save();
  for (const q of G.water) {
    const fr = FLOOR_DATA && FLOOR_DATA.water ? floorPool('water', q, cam, 1) : null;
    const bx = q.r ? q.x - q.r : q.x0, bw = q.r ? q.r * 2 : q.x1 - q.x0, by = q.r ? q.y - q.r * .45 : q.y0, bh = q.r ? q.r * .9 : q.y1 - q.y0, x = bx - cam;
    if (x > W || x + bw < 0) continue;
    const shock = q.shockT > 0, warn = q.warnT > 0;
    if (!fr) {
      ctx.fillStyle = shock ? 'rgba(170,230,255,.62)' : 'rgba(40,150,190,.5)'; ctx.fillRect(x, by, bw, bh);
      ctx.strokeStyle = 'rgba(190,245,255,.55)'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, by + 1, bw - 2, bh - 2);
    }
    ctx.strokeStyle = 'rgba(220,250,255,.45)'; ctx.lineWidth = 1.5;   // 물결 (그림 위에도)
    for (let yy = by + 10; yy < by + bh - 6; yy += 16) { ctx.beginPath(); for (let xx = 4; xx < bw - 4; xx += 8) { const yv = yy + Math.sin((xx + bx) * .05 + t * 2.4 + yy) * 2; xx === 4 ? ctx.moveTo(x + xx, yv) : ctx.lineTo(x + xx, yv); } ctx.stroke(); }
    if (warn && Math.floor(t * 16) % 2) { ctx.fillStyle = 'rgba(255,255,160,.35)'; ctx.fillRect(x, by, bw, bh); }
    if (shock) { ctx.strokeStyle = 'rgba(255,255,200,.9)'; ctx.lineWidth = 2; for (let i = 0; i < 5; i++) { ctx.beginPath(); let px = x + Math.random() * bw, py = by + Math.random() * bh; ctx.moveTo(px, py); for (let k = 0; k < 3; k++) { px += rand(-18, 18); py += rand(-8, 8); ctx.lineTo(px, py); } ctx.stroke(); } }
  }
  // 해류 띠: 흘러가는 줄무늬
  if (G.cur) for (const c of G.cur) {
    const x0 = c.x0 - cam; if (x0 > W || c.x1 - cam < 0) continue;
    ctx.strokeStyle = 'rgba(200,245,255,.35)'; ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) { const y = CFG.floorTop + 10 + i * (CFG.floorBot - CFG.floorTop - 20) / 8, off = ((t * WATER.cur * c.k * c.dir + i * 37) % 60 + 60) % 60;
      for (let xx = c.x0 + off; xx < c.x1 - 20; xx += 60) { const sx = xx - cam; ctx.beginPath(); ctx.moveTo(sx, y); ctx.lineTo(sx + 18 * c.dir, y); ctx.lineTo(sx + 12 * c.dir, y - 4); ctx.stroke(); } }
  }
  ctx.restore();
}
