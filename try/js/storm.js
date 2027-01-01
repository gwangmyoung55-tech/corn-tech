/* 2장 ④ 폭풍 첨탑: 돌풍 · 낙뢰 · 첨탑 적 행동 · 폭풍 거신 패턴 · 세트 「폭풍」 · 바람 그리기 (water.js 다음에 불러요) */
// 바람 숫자: warn 경고(초) · dur 부는 시간 · spd 미는 빠르기(px/초, 걷기보다 약하게) · air 공중 배수 · first 방에 들어와 첫 돌풍까지
const STORM = { warn: 1, dur: 2.5, spd: 120, air: 1.5, first: 1.5, boltWarn: .9, boltR: 46, boltDmg: 28 };

/* ───────── 방: 돌풍 · 낙뢰 시간표 ───────── */
function stormRoom(r) {
  G.gust = r.gust ? { iv: r.gust, ph: 'wait', t: 0, next: STORM.first, dir: 1 } : null;
  G.bolt = r.bolt ? { iv: r.bolt, t: r.bolt * .6 } : null;
  G.eye = null; G.sbolt = [];
}
// 지금 부는 바람 (px/초, 부호 = 방향, 안 불면 0)
const gustAt = () => G.gust && G.gust.ph === 'on' ? G.gust.dir * STORM.spd : 0;
const stormSetOn = n => setN('storm') >= n;
const galeOf = e => { const d = ETYPES[e.t]; return !!(d.gale || d.fixed || d.boss); };
function updateStorm(dt) {
  const p = G.p, g = G.gust;
  if (g) {
    g.t += dt;
    if (g.ph === 'wait' && g.t >= g.next) { g.ph = 'warn'; g.t = 0; g.dir = Math.random() < .5 ? -1 : 1; sfx('charge'); }
    else if (g.ph === 'warn' && g.t >= STORM.warn) { g.ph = 'on'; g.t = 0; }
    else if (g.ph === 'on' && g.t >= STORM.dur) { g.ph = 'wait'; g.t = 0; g.next = g.iv; }
  }
  const v = gustAt();
  if (v) {
    if (p.state !== 'dodge' && p.state !== 'dead' && !stormSetOn(4)) p.x = clamp(p.x + v * (p.z > 0 ? STORM.air : 1) * dt, 20, RW - 20);
    for (const e of G.enemies) { if (e.dead || galeOf(e)) continue; e.x = clamp(e.x + v * dt, 20, RW - 20); }
    for (const pr of G.projs) pr.x += v * dt;   // 화살 · 돌 모두: 뒤바람이면 빨라지고 맞바람이면 느려져요
  }
  const b = G.bolt;
  if (b && p.state !== 'dead' && (b.t -= dt) <= 0) { b.t = b.iv; castZone(p.x + rand(-60, 60), p.y + rand(-14, 14), STORM.boltR, STORM.boltWarn, STORM.boltDmg, 'bolt'); }
  updateEye(dt);
  if (G.sbolt) { for (const s of G.sbolt) s.t += dt; G.sbolt = G.sbolt.filter(s => s.t < .3); }
}

/* ───────── 첨탑 적 ───────── */
// 매 걸음: 돌 포탑 자리 고정 · 그리폰 내려앉기
function stormTick(e, dt) {
  const d = ETYPES[e.t];
  if (d.fixed) { if (e.fx === undefined) { e.fx = e.x; e.fy = e.y; } e.x = e.fx; e.y = e.fy; e.vx = 0; }
  if (e.soarH > 0 && e.state !== 'prep') { e.soarH = 0; e.inv = 0; dust(e.x, e.y, 10); G.shake = Math.max(G.shake, 4); }
}
// 그리폰: 돌진 준비 동안 하늘로 솟았다가(무적) 내리꽂아요
function griffonSoar(e) {
  const d = ETYPES[e.t]; if (!d.soar) return;
  const k = clamp(e.st / d.charge.prep, 0, 1); e.inv = true; e.soarH = 160 * Math.sin(Math.PI * k) + 1;
}
// 바람 기사: 찌르기에 맞으면 크게 밀려나요 (넘어지진 않음)
function windPushK(p, dir) { if (CUR_E && ETYPES[CUR_E.t].windPush && p.state === 'hurt') p.vx = dir * 200 * ETYPES[CUR_E.t].windPush; }
// 돌 포탑: 부서지면 돌 조각
function rockBurst(e) {
  const d = ETYPES[e.t], n = d.deathRock; if (!n) return;
  for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, k = Math.floor(i / 2);
    G.projs.push({ own: 'e', kind: 'rock', x: e.x + s * 20, y: clamp(e.y + (k - 1) * 22, CFG.floorTop, CFG.floorBot), z: 40, vx: s * (280 + k * 80), life: .8, dmg: Math.round(d.dmg * .5 * DIFF.dmg), rot: 0 }); }
  sfx('heavy'); dust(e.x, e.y, 14);
}

/* ───────── 보스 폭풍 거신: 번개 기둥 → 회오리 → 폭풍의 눈 ───────── */
const EYE = { dur: 6, r: 170, tick: .7, warn: .6 };
function boltLine(e, d) {
  const t = tgtOf(e), dir = Math.sign(t.x - e.x) || e.face, dm = Math.round(d.dmg * .6);
  for (let i = 0; i < 6; i++) { const k = (i + 1) / 6; castZone(e.x + dir * (90 + i * 90), e.y + (t.y - e.y) * k, 48, .6 + i * .18, dm, 'bolt'); }
  e.state = 'rec'; e.st = 0; e.atkCd = 2.6; sfx('charge');
}
// 회오리: 방 한쪽 끝에서 반대쪽으로 가로질러 가며 끌어요 (신전 소용돌이 G.whirl 재사용 + 움직임)
function tornadoStart(e, d) {
  const t = tgtOf(e), right = t.x >= RW / 2;   // 대상 반대쪽 끝에서 시작해 대상 쪽으로
  G.whirl = { x: right ? 60 : RW - 60, y: t.y, t: 0, tk: 0, dmg: Math.round(d.dmg * .45 * DIFF.dmg), vx: right ? 160 : -160, dur: 4.5, storm: true };
  G.msg = '회오리가 몰려온다! 구르기로 빠져나와요'; G.msgT = 1.6;
  e.state = 'rec'; e.st = 0; e.atkCd = 3; sfx('charge');
}
// 폭풍의 눈: 보스 둘레만 안전, 밖에 있으면 발밑에 낙뢰
function eyeStart(e, d) {
  G.eye = { e, x: e.x, y: e.y, t: 0, tk: EYE.tick, dmg: Math.round(d.dmg * .5) };
  G.msg = '폭풍의 눈! 거신 곁으로 들어가요'; G.msgT = 1.6;
  e.state = 'rec'; e.st = 0; e.atkCd = 2.5; sfx('charge');
}
const inEye = (x, y) => { const q = G.eye; if (!q) return true; const dx = (x - q.x) / EYE.r, dy = (y - q.y) / (EYE.r * .45); return dx * dx + dy * dy < 1; };
function updateEye(dt) {
  const q = G.eye; if (!q) return;
  q.t += dt; if (q.t >= EYE.dur || q.e.dead) { G.eye = null; return; }
  q.x = q.e.x; q.y = q.e.y;
  const t = tgtOf(q.e);
  if (!inEye(t.x, t.y) && t.state !== 'dead' && (q.tk -= dt) <= 0) { q.tk = EYE.tick; castZone(t.x, t.y, 40, EYE.warn, q.dmg, 'bolt'); }
}
function stormClearBoss() { G.gust = null; G.bolt = null; G.eye = null; G.whirl = null; G.zones = G.zones.filter(z => z.kind !== 'bolt'); }

/* ───────── 세트 「폭풍」: 2 이동 +8% · 4 돌풍 면역 + 뒤바람 피해 +15% · 6 평타 8번마다 낙뢰 ───────── */
const stormTailK = dir => { const v = gustAt(); return stormSetOn(4) && v && Math.sign(v) === dir ? 1.15 : 1; };
function stormSetHit(e, basic) {
  const p = G.p; if (!stormSetOn(6) || !basic || p.stormDone) return;
  p.stormDone = true; p.stormN = (p.stormN || 0) + 1; if (p.stormN % 8) return;
  let best = null, bd = 1e9; for (const q of G.enemies) { if (q.dead || q.inv) continue; const dd = Math.abs(q.x - p.x) + Math.abs(q.y - p.y) * 2; if (dd < bd) { bd = dd; best = q; } }
  if (!best) return;
  const m = GRAB_M(Math.round(MY_U * 1.5 * atkMul()), { kb: 60, lift: 0, stun: .4, stop: .04, shake: 3, heavy: false, myth: true });
  hitEnemy(best, m, Math.sign(best.x - p.x) || p.face, 1);
  (G.sbolt = G.sbolt || []).push({ x: best.x, y: best.y, t: 0 }); sfx('flash');
}

/* ───────── 그리기 ───────── */
function boltPath(x, y, seed, h) {   // 하늘에서 내려오는 지그재그
  ctx.beginPath(); ctx.moveTo(x, y - h);
  for (let i = 1; i <= 7; i++) ctx.lineTo(x + Math.sin(seed * 9.1 + i * 2.3) * 14 * (i < 7 ? 1 : 0), y - h + h * i / 7);
}
function drawBolt(x, y, a, seed) {
  ctx.save(); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(255,250,170,.9)'; ctx.lineWidth = 7; boltPath(x, y, seed, 420); ctx.stroke();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; boltPath(x, y, seed, 420); ctx.stroke();
  ctx.restore();
}
function drawBoltFx(x, y, k, seed) {   // 그림 낙뢰(e_sbolt 5칸) + 땅에 튀는 불꽃(e_spark), k = 0..1 지난 몫
  if (!(EFXS.e_sbolt && imgReady('efx'))) return false;
  const f = Math.min(4, Math.floor(k * 5)), fl = (seed * 7 | 0) % 2 ? -1 : 1;
  drawFx('e_sbolt', f, x, y + 2, { face: fl, sx: 1.1, sy: 1.6, add: true, alpha: f < 4 ? 1 : .7 });
  if (EFXS.e_spark && f >= 1) drawFx('e_spark', Math.min(3, f - 1), x, y - 6, { add: true, sx: 1.2, sy: .8 });
  return true;
}
function drawStorm(cam, t) {
  const g = G.gust;
  if (g && g.ph !== 'wait') {   // 경고: 화살표 깜빡임 · 부는 중: 바람 줄
    ctx.save();
    if (g.ph === 'warn' && Math.floor(t * 8) % 2) {
      ctx.fillStyle = 'rgba(220,240,255,.85)'; ctx.font = 'bold 40px sans-serif'; ctx.textAlign = 'center';
      const s = g.dir > 0 ? '▶▶' : '◀◀'; for (const y of [150, 270, 390]) ctx.fillText(s, g.dir > 0 ? 120 : W - 120, y);
    }
    if (g.ph === 'on' && EFXS.e_gust && imgReady('efx')) {   // 그림: 바람 줄기가 화면을 가로질러 흘러가요
      for (let i = 0; i < 12; i++) { const y = 80 + (i * 61) % 430, sp = 520 + (i % 4) * 110, x = ((i * 173 + t * sp) % (W + 260)) - 130, xx = g.dir > 0 ? x : W - x;
        drawFx('e_gust', Math.floor(t * 10 + i) % 4, xx, y, { face: g.dir, alpha: .55, sx: .9 + (i % 3) * .2 }); }
    } else if (g.ph === 'on') {
      ctx.strokeStyle = 'rgba(220,240,255,.35)'; ctx.lineWidth = 2;
      for (let i = 0; i < 22; i++) { const y = 70 + (i * 53) % 440, sp = 600 + (i % 5) * 90, x = ((i * 137 + t * sp) % (W + 200)) - 100, xx = g.dir > 0 ? x : W - x;
        ctx.beginPath(); ctx.moveTo(xx, y); ctx.lineTo(xx - g.dir * (60 + (i % 3) * 30), y); ctx.stroke(); }
    }
    ctx.restore();
  }
  for (const z of G.zones) if (z.kind === 'bolt' && z.t >= z.delay && !drawBoltFx(z.x - cam, z.y, (z.t - z.delay) / .35, z.x)) drawBolt(z.x - cam, z.y, clamp(1 - (z.t - z.delay) / .35, 0, 1), z.x);
  if (G.sbolt) for (const s of G.sbolt) if (!drawBoltFx(s.x - cam, s.y, s.t / .3, s.x * .7)) drawBolt(s.x - cam, s.y, clamp(1 - s.t / .3, 0, 1), s.x * .7);
  const q = G.eye;
  if (q) {   // 폭풍의 눈: 밖은 어둡게, 안전한 원은 밝은 테두리
    const x = q.x - cam, a = Math.min(1, q.t / .4, (EYE.dur - q.t) / .4);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(10,20,50,.35)'; ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.ellipse(x, q.y, EYE.r, EYE.r * .45, 0, 0, Math.PI * 2); ctx.fill('evenodd');
    if (EFXS.e_eye && imgReady('efx')) {   // 그림: 바닥에 누운 바람 고리가 천천히 돌아요
      ctx.restore(); const F = EFXS.e_eye, f = Math.floor(t * 6) % F.length;
      drawFx('e_eye', f, x, q.y, { sx: EYE.r * 2.15 / F[f][2], sy: EYE.r * .98 / F[f][3], alpha: a });
    } else {
      ctx.strokeStyle = 'rgba(200,230,255,.85)'; ctx.lineWidth = 3; ctx.setLineDash([12, 8]); ctx.lineDashOffset = -t * 40;
      ctx.beginPath(); ctx.ellipse(x, q.y, EYE.r, EYE.r * .45, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }
}
// 솟은 그리폰의 땅 그림자
function drawSoarShadow(e, cam) {
  const r = ETYPES[e.t].r, k = clamp(1 - e.soarH / 200, .35, 1);
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(e.x - cam, e.y, 34 * r * k, 8 * k, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
