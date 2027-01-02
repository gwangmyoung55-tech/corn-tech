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
const tideSetOn = n => setN('tide') >= n;
// 주인공 이동 · 구르기 배수 (점프 중이면 물 규칙 없음, 심해 4세트는 안 느려짐)
const waterK = p => pWet(p) && !tideSetOn(4) ? WATER.slow : 1;
const waterDodgeK = p => pWet(p) && !tideSetOn(4) ? WATER.dodge : 1;
// 적 속도 배수: 물 속성 · 떠 있는 적은 그대로
const waterEK = e => { const d = ETYPES[e.t]; return d.aqua || d.float || e.z > 0 || !onWater(e.x, e.y) ? 1 : WATER.slow; };
function curAt(x, y) { let v = 0; if (G.cur) for (const c of G.cur) if (x >= c.x0 && x <= c.x1) v += c.dir * c.k * WATER.cur; if (G.tide && G.tide.on && y >= G.tide.y) v += G.tide.dir * G.tide.cur; return v; }
function updateWater(dt) {
  if (!G.water) return;
  const p = G.p;
  updateBossWater(dt);
  for (const q of G.water) tickShock(q, dt);
  if (pWet(p)) { p.burnT = 0; p.chillT = 0; }   // 물에 들어가면 화상 · 냉기가 꺼져요
  if (p.z <= 0 && p.state !== 'dead' && p.state !== 'dodge') { const v = curAt(p.x, p.y); if (v) p.x = clamp(p.x + v * dt, 20, RW - 20); }
  for (const e of G.enemies) { if (e.dead || e.z > 0 || ETYPES[e.t].float || isBoss(e)) continue; const v = curAt(e.x, e.y); if (v) e.x = clamp(e.x + v * dt, 20, RW - 20); }
  for (const pr of G.projs) if (pr.own === 'e' && !(pr.z > 0)) { const v = curAt(pr.x, pr.y); if (v) pr.x += v * dt; }
}

/* ───────── 그리기: 물 그림(floor_water)이 있으면 그림, 없으면 도형 ───────── */
function drawWater(cam, t) {
  if (!G.water) return;
  drawBossWater(cam, t);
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
    if (fr) { ctx.save(); floorInner('water', q, fr, cam); ctx.clip(); }   // 그림이 있으면 물결은 돌 테두리 안쪽에만
    ctx.strokeStyle = 'rgba(220,250,255,.45)'; ctx.lineWidth = 1.5;   // 물결 (그림 위에도)
    for (let yy = by + 10; yy < by + bh - 6; yy += 16) { ctx.beginPath(); for (let xx = 4; xx < bw - 4; xx += 8) { const yv = yy + Math.sin((xx + bx) * .05 + t * 2.4 + yy) * 2; xx === 4 ? ctx.moveTo(x + xx, yv) : ctx.lineTo(x + xx, yv); } ctx.stroke(); }
    if (fr) ctx.restore();
    if (warn && Math.floor(t * 16) % 2) { ctx.fillStyle = 'rgba(255,255,160,.35)'; ctx.fillRect(x, by, bw, bh); }
    if (shock && EFXS.e_tshock && imgReady('efx')) {   // 그림: 번개가 웅덩이 위를 따라 튀어요
      ctx.restore(); const n = Math.max(1, Math.round(bw / 80));
      for (let i = 0; i < n; i++) drawFx('e_tshock', Math.floor(t * 14 + i * 1.7) % 4, x + bw * (i + .5) / n, by + bh * (.35 + .4 * ((i * 7) % 3) / 2), { sx: bw / n / 86, add: true, alpha: .9 });
      ctx.save(); continue;
    }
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

/* ───────── 감전: 해파리 주술사의 번개가 물웅덩이에 닿으면 그 웅덩이 전체가 잠깐 감전 ───────── */
const SHOCK_M = () => GRAB_M(30, { kb: 30, lift: 0, stun: .5, stop: .04, shake: 2 });
function waterShock(z) {
  if (!G.water) return;
  for (const q of G.water) {
    const nx = clamp(z.x, q.r ? q.x - q.r : q.x0, q.r ? q.x + q.r : q.x1), ny = clamp(z.y, q.r ? q.y - q.r * .45 : q.y0, q.r ? q.y + q.r * .45 : q.y1);
    if (Math.hypot((nx - z.x) / z.r, (ny - z.y) / (z.r * .45)) > 1) continue;   // 영역이 웅덩이에 닿았나
    if (q.warnT > 0 || q.shockT > 0) continue;
    q.warnT = WATER.warn; q.sdmg = z.dmg; sfx('charge');
  }
}
function tickShock(q, dt) {
  if (q.warnT > 0 && (q.warnT -= dt) <= 0) { q.warnT = 0; q.shockT = WATER.shock; q.hitP = false; q.hitE = new Set(); sfx('flash'); G.shake = Math.max(G.shake, 3); }
  if (!(q.shockT > 0)) return;
  q.shockT -= dt; const p = G.p;
  if (!q.hitP && p.z <= 0 && p.state !== 'dead' && inPool(q, p.x, p.y) && hurtPlayer(Math.round(q.sdmg * WATER.shockK), p.face * -1 || 1, false)) {
    q.hitP = true; G.nums.push({ wx: p.x, wy: p.y - 110, v: '감전', t: 0, c: '#fff59a', small: true });
  }
  for (const e of G.enemies) {
    const d = ETYPES[e.t]; if (e.dead || d.aqua || d.float || e.z > 0 || q.hitE.has(e) || !inPool(q, e.x, e.y)) continue;
    q.hitE.add(e); hitEnemy(e, SHOCK_M(), e.face * -1 || 1, 1);
  }
}

/* ───────── 신전 적 ───────── */
// 게 방패병: 등 뒤에서 맞으면 더 아파요 (dir === e.face → 등 쪽)
const crabBackK = (e, dir) => { const k = ETYPES[e.t].backK; return k && dir === e.face && e.z <= 0 ? k : 1; };
// 돌격 상어: 돌진 준비(prep) 동안 물속에 숨어요 (지느러미만 보이고 무적, 길어도 1초)
function sharkDive(e) {
  const d = ETYPES[e.t]; if (!d.dive) return;
  e.inv = true; e.diveT = Math.max(.05, Math.min(1, d.charge.prep - e.st));
}
const sharkK = e => ETYPES[e.t].dive && onWater(e.x, e.y) ? 1.25 : 1;
// 산호 골렘: 쓰러지면 산호 조각을 흩뿌려요
function coralBurst(e) {
  const d = ETYPES[e.t], n = d.deathCoral; if (!n) return;
  for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, k = Math.floor(i / 2);
    G.projs.push({ own: 'e', kind: 'coral', x: e.x + s * 20, y: clamp(e.y + (k - 1) * 22, CFG.floorTop, CFG.floorBot), z: 30, vx: s * (300 + k * 80), life: .8, dmg: Math.round(d.dmg * .5 * DIFF.dmg), rot: 0 }); }
  sfx('heavy');
}
// 매 걸음: 상어 숨기 풀기 · 물 위 회복 (보스는 빼고)
function aquaTick(e, dt) {
  const d = ETYPES[e.t];
  if (e.diveT > 0 && e.state !== 'prep') { e.diveT = 0; e.inv = false; }
  else if (e.diveT > 0) { e.diveT -= dt; if (e.diveT <= 0) { e.diveT = 0; e.inv = false; } }
  if (d.regen && !d.boss && !e.dead && e.hp < e.maxHp && e.z <= 0 && onWater(e.x, e.y)) { e.regA = (e.regA || 0) + e.maxHp * d.regen * dt; const n = Math.floor(e.regA); if (n > 0) { e.regA -= n; e.hp = Math.min(e.maxHp, e.hp + n); } }
}
function drawFin(e, cam, t) {
  const x = e.x - cam, y = e.y, r = ETYPES[e.t].r;
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x, y, 30 * r, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(210,245,255,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y, 26 * r + Math.sin(t * 8) * 3, 6, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#3a5a9a'; ctx.beginPath(); ctx.moveTo(x - 10 * e.face, y); ctx.lineTo(x + 6 * e.face, y - 26 * r); ctx.lineTo(x + 12 * e.face, y); ctx.closePath(); ctx.fill();
  ctx.restore();
}

/* ───────── 보스 심해의 무녀: 물기둥 → 밀물 → 소용돌이 ───────── */
const TIDE = { warn: 1, dur: 4, cur: 100, wave: 520 }, WHIRL = { dur: 5, pull: 150, r: 220, core: .25, tick: .5 };
// 물기둥: 대상 발밑부터 따라오며 다섯 번 솟아요 (맞으면 넘어짐)
function geyserMarch(e, d) {
  const t = tgtOf(e), dm = Math.round(d.dmg * .7);
  for (let i = 0; i < 5; i++) castZone(t.x + (t.vx || 0) * .25 * i + rand(-20, 20), t.y + rand(-10, 10), 50, .7 + i * .35, dm, 'geyser');
  e.state = 'rec'; e.st = 0; e.atkCd = 2.8; sfx('charge');
}
// 밀물: 경고 1초 뒤 방 아래쪽 절반이 4초 동안 물 + 한 방향 해류, 끝에 큰 파도
function tideStart(e, d) {
  const t = tgtOf(e);
  G.tide = { t: 0, on: false, y: (CFG.floorTop + CFG.floorBot) / 2, dir: t.x >= RW / 2 ? 1 : -1, cur: TIDE.cur, dmg: Math.round(d.dmg * .8 * DIFF.dmg) };
  G.msg = '물이 차오른다! 위쪽으로 피해요'; G.msgT = 1.6;
  e.state = 'rec'; e.st = 0; e.atkCd = 5; sfx('charge');
}
// 소용돌이: 보스 둘레가 주인공을 가운데로 끌어요 (구르기 중엔 안 끌림), 가운데는 아파요
function whirlStart(e, d) {
  G.whirl = { x: e.x, y: e.y, t: 0, tk: 0, dmg: Math.round(d.dmg * .5 * DIFF.dmg) };
  e.state = 'rec'; e.st = 0; e.atkCd = 3; sfx('charge');
}
function waterClearBoss() { G.tide = null; G.whirl = null; }
function updateBossWater(dt) {
  const p = G.p, tide = G.tide, wh = G.whirl;
  if (tide) {
    tide.t += dt; tide.on = tide.t >= TIDE.warn && tide.t < TIDE.warn + TIDE.dur;
    if (tide.t >= TIDE.warn + TIDE.dur) {   // 끝에 큰 파도가 한 번 지나가요
      const x = tide.dir > 0 ? 20 : RW - 20;
      G.projs.push({ own: 'e', kind: 'wave', fx: 'e_twave', x, y: (CFG.floorTop + CFG.floorBot) / 2, z: 0, vx: tide.dir * TIDE.wave, life: RW / TIDE.wave + .2, dmg: tide.dmg, rot: 0, big: true });
      G.tide = null; G.shake = Math.max(G.shake, 6); sfx('heavy');
    }
  }
  if (wh) {
    wh.t += dt; if (wh.t >= (wh.dur || WHIRL.dur)) { G.whirl = null; return; }
    if (wh.vx) wh.x = clamp(wh.x + wh.vx * dt, 40, RW - 40);   // 폭풍 거신 회오리: 가로질러 가요 (storm.js)
    const dx = wh.x - p.x, dy = wh.y - p.y, inR = (dx / WHIRL.r) ** 2 + (dy / (WHIRL.r * .45)) ** 2 < 1;
    if (inR && p.z <= 0 && p.state !== 'dodge' && p.state !== 'dead') {
      const dist = Math.hypot(dx, dy) || 1, mv = Math.min(dist, WHIRL.pull * dt);
      p.x += dx / dist * mv; p.y = clamp(p.y + dy / dist * mv * .45, CFG.floorTop, CFG.floorBot);
      if (dist < WHIRL.r * WHIRL.core && (wh.tk -= dt) <= 0) { wh.tk = WHIRL.tick; hurtPlayer(wh.dmg, Math.sign(-dx) || 1, false); }
    }
  }
}
function drawBossWater(cam, t) {
  const tide = G.tide, wh = G.whirl; if (!tide && !wh) return;
  ctx.save();
  if (tide) {
    const y = tide.y, h = CFG.floorBot + 8 - y;
    if (tide.on) { ctx.fillStyle = 'rgba(40,150,200,.42)'; ctx.fillRect(-OX, y, W + 2 * OX, h); }
    else if (Math.floor(t * 8) % 2) { ctx.fillStyle = 'rgba(120,220,255,.18)'; ctx.fillRect(-OX, y, W + 2 * OX, h); }
    ctx.strokeStyle = 'rgba(210,250,255,.7)'; ctx.lineWidth = 2; ctx.beginPath();
    for (let x = 0; x <= W; x += 10) { const yy = y + Math.sin((x + cam) * .04 + t * 5) * 3; x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); } ctx.stroke();
  }
  if (wh) {
    const x = wh.x - cam, a = Math.min(1, wh.t / .3, ((wh.dur || WHIRL.dur) - wh.t) / .4);
    if (!wh.storm && EFXS.e_whirl && imgReady('efx')) {   // 그림: 바닥에 누운 소용돌이가 돌아요 (끄는 범위 지름에 맞춰요) · 거신 회오리는 선으로
      const F = EFXS.e_whirl, f = Math.floor(t * 10) % F.length; ctx.restore();
      drawFx('e_whirl', f, x, wh.y, { sx: WHIRL.r * 2 / F[f][2], sy: WHIRL.r * .9 / F[f][3], alpha: a * .9 }); return;
    }
    if (wh.storm && EFXS.e_tornado && imgReady('efx')) {   // 그림: 거신 회오리 (폭풍 첨탑, 끄는 범위에 맞춰 키워요)
      const F = EFXS.e_tornado, f = Math.floor(t * 12) % F.length; ctx.restore();
      drawFx('e_tornado', f, x, wh.y + 6, { sx: WHIRL.r / F[f][2], sy: WHIRL.r / F[f][2], alpha: a }); return;
    }
    ctx.globalAlpha = a; ctx.strokeStyle = wh.storm ? 'rgba(225,235,250,.8)' : 'rgba(170,235,255,.75)'; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); for (let k = 0; k <= 40; k++) { const s = k / 40, ang = s * Math.PI * 3 + t * 4 + i * Math.PI / 2, rr = WHIRL.r * (1 - s * .85);
      const px = x + Math.cos(ang) * rr, py = wh.y + Math.sin(ang) * rr * .45; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); }
    ctx.fillStyle = 'rgba(20,60,110,.45)'; ctx.beginPath(); ctx.ellipse(x, wh.y, WHIRL.r * WHIRL.core, WHIRL.r * WHIRL.core * .45, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

/* ───────── 세트 「심해」: 4 물 위 받는 피해 -20% · 6 구르기 끝 물결 ───────── */
const tideHurtK = p => tideSetOn(4) && pWet(p) ? .8 : 1;
function tideDodgeWave(p) {
  if (!tideSetOn(6)) return;
  const m = GRAB_M(Math.round(MY_U * 1.2 * atkMul()), { kb: 260, lift: 0, stun: .4, stop: .04, shake: 3, heavy: false });
  for (const e of G.enemies) { if (e.dead || e.z > 60) continue; const dx = (e.x - p.x) / 120, dy = (e.y - p.y) / 54; if (dx * dx + dy * dy < 1) hitEnemy(e, m, Math.sign(e.x - p.x) || 1, 1); }
  sparks(p.x, p.y - 10, 1, true, '#bff4ff'); dust(p.x, p.y, 10); sfx('wave');
}
