/* ───────── 10-7 각성기 새 연출 ─────────
   AWK_STY[sty].step(A, at): 각성 시간표(hits · rain · fin)에 맞춰 G.awkFx에 효과를 넣어요. 피해는 game.js updateAwk가 그대로 줘요.
   그림 효과 k: 'ete' = Eteru 시트 (etefx.js). 시트를 못 읽었으면 예전 도형을 그대로 써요. top: 어둠 위에 그리기
   효과 종류 k: ring · cres · pillar · streak · twist · crack · flash · bigarrow · spr  (t < 0이면 그만큼 늦게 시작)
   그림 끼울 자리: EFXS['e_awk_' + sty]가 있으면 마무리에 그 그림을 크게 그려요 (없으면 도형만). */
const awkCx = () => G.camX + W / 2, awkGy = () => (CFG.floorTop + CFG.floorBot) / 2;
const awkEy = e => e.y - e.z - 40;
const awkPick = i => { const tg = awkTargets(); return tg.length ? tg[i % tg.length] : null; };
const afx = o => { if (o.k === 'ring' && eteJob()) o.shock = true; G.awkFx.push({ t: 0, ...o }); };   // shock: 새 효과를 쓰는 직업은 고리를 도트 충격파로
// Eteru 그림이 있으면 그걸, 없으면 예전 도형(old)을 넣어요
const eteFx = (name, o, old) => { if (eteOk(name)) afx({ k: 'ete', name, ...o }); else if (old) afx(old); };
function awkRocks(x, y, col, n = 16) {
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + rand(-1.1, 1.1), sp = rand(260, 620); G.parts.push({ wx: x + rand(-30, 30), wy: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(.3, .6), max: .6, c: col, len: 10 }); }
}
function awkImpact(x, y, col, big) {
  afx({ k: 'ring', x, y, r0: 20, r1: big ? 620 : 300, w: big ? 26 : 16, col, dur: big ? .55 : .35 });
  afx({ k: 'crack', x, y, dur: big ? .9 : .6, n: big ? 9 : 6, len: big ? 260 : 150, seed: Math.random() * 1000, col });
  awkRocks(x, y, '#c8a070', big ? 26 : 14); G.shake = Math.max(G.shake, big ? 18 : 10);
}
// 각성 큰 효과 그림 (efx.png e_awk_<sty>): 크기 sc · 길이 dur · 높이 dy (바닥 기준 그림은 0 근처, 가운데 기준은 위로)
const AWK_SPR = { slam: { sc: 1.6, dur: .9, dy: 4, pop: true, glow: 2, rise: 46 }, clones: { sc: 2, dur: .5, dy: -60 }, frenzy: { sc: 1.6, dur: .55, dy: 30 }, barrage: { sc: 2.2, dur: .55, dy: -40 } };
const awkHasSpr = sty => !!(EFXS['e_awk_' + sty] && imgReady('efx'));
function awkFin(A, col, col2, x, y, noSpr) {   // 마무리 공통: 큰 고리 + 번쩍 (+ 그림)
  afx({ k: 'flash', col: col2, a: .4, dur: .3 });
  afx({ k: 'ring', x: awkCx(), y: awkGy(), r0: 40, r1: 720, w: 22, col, dur: .55 });
  const sp = AWK_SPR[A.d.sty];
  if (sp && !noSpr && awkHasSpr(A.d.sty)) afx({ k: sp.pop ? 'sprpop' : 'spr', name: 'e_awk_' + A.d.sty, x: x ?? awkCx(), y: (y ?? awkGy()) + sp.dy, sc: sp.sc, dur: sp.dur, glow: sp.glow, rise: sp.rise, t: sp.pop ? .06 : 0 });   // pop: 멈칫(hitstop) 동안 가장 크게 부푼 순간으로 보이게 .06에서 시작
}
const AWK_STY = {
  blades: { line: true, step(A, at, t0, t) {
    const d = A.d; (d.hits || []).forEach((h, i) => { if (at(h)) { const e = awkPick(i); const x = e ? e.x : awkCx() + rand(-250, 250), y = e ? awkEy(e) : awkGy() - 40;
      afx({ k: 'cres', x, y, rot: rand(-.9, .9), s: 95, col: d.col, dur: .3 }); afx({ k: 'ring', x, y, r0: 10, r1: 90, w: 6, col: d.col2, dur: .25 }); } });
    if (at(d.fin)) { awkFin(A, d.col, d.col2); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; afx({ k: 'cres', x: awkCx(), y: awkGy() - 40, rot: a, s: 80, col: d.col, vx: Math.cos(a) * 900, vy: Math.sin(a) * 380, dur: .4 }); } }
  } },
  iaido: { line: true, step(A, at) {
    const d = A.d, h0 = d.hits[0];
    if (at(h0)) afx({ k: 'streak', x0: G.camX - 60, y0: awkGy() - 40, x1: G.camX + W + 60, y1: awkGy() - 40, w: 12, col: '#ffffff', dur: .35, grow: .06 });
    d.hits.forEach((h, i) => { if (at(h)) for (const e of awkTargets()) { afx({ k: 'cres', x: e.x, y: awkEy(e), rot: i % 2 ? .8 : -.8, s: 70, col: d.col, dur: .22 }); } });
    if (at(d.fin)) awkFin(A, d.col, d.col2);
  } },
  rain: { step(A, at) {
    const d = A.d;
    if (at(.92)) afx({ k: 'pillar', x: G.p.x + G.p.face * 20, y: G.p.y, w: 54, h: 640, col: d.col, dur: .55 });
    if (at(d.fin)) awkFin(A, d.col, d.col2);
  } },
  storm: { step(A, at) {   // 풍검사: 가운데 큰 회오리 → 검기가 돌며 날아감 → 사방으로 터짐
    const d = A.d;
    if (at(AWK_CUT)) { if (awkHasSpr('storm')) { const t1 = AWK_CUT + .05; afx({ k: 'spr', name: 'e_awk_storm', x: awkCx(), y: awkGy() + 40, sc: 1.5, dur: (d.fin - t1) / .8, t: AWK_CUT - t1 }); }
      else afx({ k: 'twist', x: awkCx(), y: awkGy() + 30, col: d.col, col2: d.col2, dur: d.fin - AWK_CUT + .2, r: 150 }); }
    d.hits.forEach((h, i) => { if (at(h)) { const a = i * 2.4, e = awkPick(i);
      const q = { x: awkCx() + Math.cos(a) * 60, y: awkGy() - 60 + Math.sin(a) * 30, vx: Math.cos(a) * 700, vy: Math.sin(a) * 260, dur: .4 };
      eteFx('slash_wind', { ...q, rot: a + 1.2, sc: 1.05 }, { k: 'cres', ...q, rot: a, s: 80, col: d.col });
      if (e) afx({ k: 'ring', x: e.x, y: awkEy(e), r0: 8, r1: 70, w: 5, col: d.col2, dur: .2 }); } });
    if (at(d.fin)) { awkFin(A, d.col, d.col2); afx({ k: 'ring', x: awkCx(), y: awkGy(), r0: 20, r1: 480, w: 14, col: '#ffffff', dur: .45, t: -.08 });
      eteFx('nova_wind', { x: awkCx(), y: awkGy() - 95, sc: 2.1, dur: .5 });
      const n = eteOk('slash_wind') ? 8 : 12; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, q = { x: awkCx(), y: awkGy() - 50, vx: Math.cos(a) * 1100, vy: Math.sin(a) * 420, dur: .45 }; eteFx('slash_wind', { ...q, rot: a + 1.2, sc: 1.2 }, { k: 'cres', ...q, rot: a, s: 85, col: d.col }); } }
  } },
  slam: { z(t) {   // 광검사: 세 번 뛰어올라 내려찍기 (첫 타 · 둘째 타 · 마무리)
    const J = [[AWK_CUT, 1.02, 1.1, 230], [1.18, 1.36, 1.45, 290], [1.55, 1.76, 1.85, 360]];
    for (const [a, b, c, H] of J) { if (t >= a && t < b) { const k = (t - a) / (b - a); return H * (1 - (1 - k) ** 2); } if (t >= b && t < c) { const k = (t - b) / (c - b); return H * (1 - k * k); } }
    return 0;
  }, step(A, at, t0, t) {
    const d = A.d, p = G.p; p.z = this.z(t); p.vz = 0;
    const neo = eteOk('heavy_blast') && eteOk('heavy_pop') && eteOk('heavy_pillar'), x = p.x + p.face * 40;   // 새 불꽃 그림이 다 있을 때 (없으면 예전 그림)
    if (neo) [[1.02, d.hits[0], 150, 20], [1.36, d.hits[1], 200, 26], [1.76, d.fin, 330, 38]].forEach(([a, b, len, w]) => { if (at(a)) afx({ k: 'dive', len, w, dur: b - a, top: true }); });   // 떨어질 때 불꼬리
    [d.hits[0], d.hits[1]].forEach((h, i) => { if (!at(h)) return;
      awkImpact(neo ? eteSlamX(p, i) : x, p.y, d.col, false); if (neo) { eteSlam(p, i); return; }
      afx({ k: 'pillar', x, y: p.y, w: 70, h: 260, col: d.col, dur: .3 });
      if (awkHasSpr('slam')) afx({ k: 'sprpop', name: 'e_awk_slam', x, y: p.y + 4, sc: i ? .95 : .8, dur: .3, a1: 1, glow: 2, t: .02 }); });   // 1·2타: 작은 불꽃 → 큰 불꽃만 짧게
    if (at(d.fin)) { awkFin(A, d.col, d.col2, x, p.y, neo); awkImpact(neo ? eteSlamX(p, 2) : x, p.y, d.col, true); if (neo) eteSlam(p, 2); else afx({ k: 'pillar', x, y: p.y, w: awkHasSpr('slam') ? 60 : 150, h: 700, col: d.col, dur: .6 }); }
  } },
  clones: { step(A, at, t0, t) {   // 영검객: 깜깜한 화면을 보랏빛 잔상이 가로지름 → X자 → 큰 대각선 일섬
    const d = A.d, h0 = d.hits[0], p = G.p;
    if (at(AWK_CUT + .08)) eteFx('charge_shade', { x: p.x, y: p.y - 46, sc: 1.9, dur: h0 - AWK_CUT - .08, top: true, fade: .1 });
    if (t > AWK_CUT + .05 && t < h0 && Math.floor(t0 / .07) !== Math.floor(t / .07)) {
      const y = rand(CFG.floorTop - 80, CFG.floorBot - 30), l = Math.random() < .5;
      afx({ k: 'streak', x0: l ? G.camX - 40 : G.camX + W + 40, y0: y, x1: l ? G.camX + W + 40 : G.camX - 40, y1: y + rand(-30, 30), w: 7, col: d.col, dur: .26, grow: .1 });
    }
    d.hits.forEach((h, i) => { if (at(h)) for (const [j, e] of awkTargets().entries()) {
      if (eteOk('slash_shade')) { if ((i + j) % 2 === 0) { const s = (i + j) % 4 === 0 ? 1 : -1; afx({ k: 'ete', name: 'slash_shade', x: e.x, y: awkEy(e), rot: s * (-.35 + (i * .37 + j * .53) % .7), flip: s < 0, sc: 1.35, dur: .24 }); } }   // 적마다 번갈아 엇갈려 베기
      else { afx({ k: 'cres', x: e.x, y: awkEy(e), rot: .8, s: 64, col: d.col, dur: .2 }); afx({ k: 'cres', x: e.x, y: awkEy(e), rot: -.8 + Math.PI, s: 64, col: d.col2, dur: .2 }); } } });
    if (at(d.fin)) { eteFx('nova_shade', { x: awkCx(), y: awkGy() - 95, sc: 2.3, dur: .5 }); awkFin(A, d.col, d.col2); afx({ k: 'streak', x0: G.camX - 40, y0: CFG.floorTop - 200, x1: G.camX + W + 40, y1: CFG.floorBot + 20, w: eteOk('nova_shade') ? 6 : awkHasSpr('clones') ? 16 : 30, col: '#ffffff', dur: .45, grow: .06 }); }
  } },
  frenzy: { tint: '#ff2a2a', step(A, at) {   // 광도객: 붉게 고동 · 빠른 난도질 → 거대 붉은 초승달
    const d = A.d, p = G.p;
    if (at(AWK_CUT + .08)) eteFx('charge_frenzy', { x: p.x, y: p.y - 46, sc: 1.9, dur: d.hits[0] - AWK_CUT - .08, top: true, fade: .1 });
    d.hits.forEach((h, i) => { if (at(h)) { for (let q = 0; q < 2; q++) { const e = awkPick(i + q); const x = e ? e.x + rand(-20, 20) : awkCx() + rand(-200, 200);
      const o = { x, y: e ? awkEy(e) + rand(-20, 20) : awkGy() - 40, rot: rand(0, Math.PI * 2), s: rand(55, 85) };
      eteFx('slash_frenzy', { x: o.x, y: o.y, rot: o.rot, flip: q === 1, sc: o.s / 55, dur: .24 }, { k: 'cres', ...o, col: d.col, dur: .2 }); }
      afx({ k: 'flash', col: '#ff2020', a: .08, dur: .1 }); } });
    if (at(d.fin)) { eteFx('nova_frenzy', { x: awkCx(), y: awkGy() - 95, sc: 2.3, dur: .5 }); awkFin(A, d.col, d.col2); if (!awkHasSpr('frenzy')) afx({ k: 'cres', x: awkCx(), y: awkGy() - 60, rot: -.35, s: 330, col: d.col, dur: .45 }); }
  } },
  meteor: { step(A, at) {   // 명궁: 하늘로 빛기둥 → 화살비 → 거대 빛 화살이 내리꽂힘
    const d = A.d, tg = awkTargets(), mx = tg.length ? tg.reduce((s, e) => s + e.x, 0) / tg.length : awkCx();
    if (at(.95)) eteFx('beam_bow', { tall: true, x: G.p.x + G.p.face * 20, y: G.p.y, sc: 2, dur: .6, loop: 24, fade: .5, top: true }, { k: 'pillar', x: G.p.x + G.p.face * 20, y: G.p.y, w: 46, h: 700, col: d.col, dur: .5 });
    if (awkHasSpr('meteor')) { if (at(d.fin - .24)) afx({ k: 'spr', name: 'e_awk_meteor', x: mx, y: awkGy() + 10, sc: 1.7, dur: .6 }); }
    else if (at(d.fin - .4)) afx({ k: 'bigarrow', x: mx, y: awkGy(), col: d.col, col2: d.col2, dur: .42 });
    if (at(d.fin)) { eteFx('beam_bow', { tall: true, x: mx, y: awkGy() + 10, sc: 2.5, dur: .75, loop: 24, fade: .5 }); awkFin(A, d.col, d.col2); awkImpact(mx, awkGy(), d.col, true); if (!awkHasSpr('meteor')) afx({ k: 'pillar', x: mx, y: awkGy(), w: 120, h: 700, col: d.col2, dur: .5 }); }
  } },
  barrage: { step(A, at, t0, t) {   // 석궁사: 노란 탄 궤적이 쏟아지고 맞은 자리 작은 폭발 → 연쇄 폭발
    const d = A.d, p = G.p, R = d.rain;
    if (R && t >= R[0] && t < R[1] && Math.floor(t0 / .03) !== Math.floor(t / .03)) {
      const e = awkPick(Math.floor(t * 100)), x = e ? e.x + rand(-24, 24) : G.camX + rand(80, W - 80), y = e ? awkEy(e) + rand(-20, 20) : rand(CFG.floorTop, CFG.floorBot) - 30;
      afx({ k: 'streak', x0: p.x + p.face * 44, y0: p.y - 52, x1: x, y1: y, w: 3, col: d.col2, dur: .12, grow: .03 });
      afx({ k: 'ring', x, y, r0: 4, r1: 34, w: 4, col: d.col, dur: .18, t: -.03 });
    }
    if (at(d.fin)) { awkFin(A, d.col, d.col2); for (let i = 0; i < 6; i++) { const x = G.camX + 120 + i * (W - 240) / 5; afx({ k: 'ring', x, y: awkGy() + rand(-30, 30), r0: 10, r1: 150, w: 12, col: d.col, dur: .35, t: -i * .05 }); eteFx('boom_xbow', { x, y: awkGy() + (i % 2 ? 40 : -10), sc: 1.7, dur: .42, t: .05 - i * .05 }, { k: 'pillar', x, y: awkGy() + 20, w: 60, h: 200, col: d.col2, dur: .3, t: -i * .05 }); } }
  } },
};
// 각성 중 캐릭터 그림: 갈래인데 갈래 각성 그림(<갈래>_awk)이 없으면 그 갈래 큰 스킬 그림을 돌려요 (옛 옷이 안 나오게)
// 갈래 각성 그림(<갈래>_awk, 8칸)이 있으면 연출 시간표에 맞춰 칸을 골라요
const awkLoop = (at, t0, a, b, fps = 13) => a + Math.floor(Math.max(0, at - t0) * fps) % (b - a + 1);
const AWK_POSE = {
  storm: (at, d) => at < AWK_CUT + .15 ? 1 : at < d.fin - .15 ? awkLoop(at, AWK_CUT + .15, 2, 5, 11) : at < d.fin + .3 ? 6 : 7,
  slam: (at, d) => { const z = G.p.z, up = AWK_STY.slam.z(at + .02) > z;
    if (at >= d.fin) return at < d.fin + .3 ? 4 : at < d.fin + .45 ? 5 : at < d.fin + .6 ? 6 : 7;
    if (z > 150 && up) return 2; if (z > 4) return up ? 1 : 3;
    return [d.hits[0], d.hits[1]].some(h => at >= h && at < h + .12) ? 4 : 0; },
  clones: (at, d) => at < d.fin ? awkLoop(at, AWK_CUT, 1, 4, 10) : at < d.fin + .18 ? 5 : at < d.fin + .36 ? 6 : 7,
  frenzy: (at, d) => at < d.fin - .1 ? awkLoop(at, AWK_CUT, 1, 5, 15) : at < d.fin + .3 ? 6 : 7,
  meteor: (at, d) => at < 1.12 ? 1 : at < 1.4 ? 2 : at < 1.5 ? 3 : at < d.fin - .55 ? 4 : at < d.fin - .4 ? 5 : at < d.fin + .3 ? 6 : 7,
  barrage: (at, d) => { const R = d.rain || [1, 1.9]; return at < R[0] ? 1 : at < R[1] ? awkLoop(at, R[0], 2, 6, 16) : at < d.fin + .3 ? 6 : 7; },
};
function awkPoseFrame(at) {
  const d = awkOf(), j = curJob(), S = SHEETS[CH.id];
  if (!j) return null;
  const R = S[j + '_awk'], P = AWK_POSE[d.sty];
  if (R && P) return [j + '_awk', at < AWK_CUT ? 0 : Math.max(0, Math.min(R.length - 1, P(at, d)))];
  if (R || !d.pose || !S[d.pose]) return null;
  const n = S[d.pose].length;
  if (at < AWK_CUT) return [d.pose, 0];
  if (d.sty === 'slam') { const z = G.p.z; return [d.pose, Math.min(n - 1, z > 150 ? 2 : z > 40 ? (G.awk && AWK_STY.slam.z(at + .02) > z ? 1 : 3) : 4)]; }
  if (at >= d.fin) return [d.pose, n - 1];
  return [d.pose, 1 + Math.floor((at - AWK_CUT) * 14) % Math.max(1, n - 2)];
}
/* ── 그리기 ── (화면 좌표, cam = 카메라 x) */
function awkCres(x, y, rot, s, col, a) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = a;
  const g = ctx.createLinearGradient(-s, 0, s, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, col); g.addColorStop(1, '#ffffff');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, s, -1.25, 1.25); ctx.arc(-s * .28, 0, s * .86, 1.12, -1.12, true); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(0, 0, s, -.9, .9); ctx.arc(-s * .08, 0, s * .95, .86, -.86, true); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function awkFxDraw(f, cam) {
  if (f.t < 0) return;
  if (f.k === 'ete') { eteDraw(f, cam); return; }
  if (f.k === 'dive') { eteDive(f, cam); return; }
  if (f.k === 'debris') { eteDebris(f, cam); return; }
  if (f.shock) { eteShock(f, cam); return; }
  const k = Math.min(1, f.t / f.dur), a = 1 - k;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  switch (f.k) {
    case 'ring': { const r = f.r0 + (f.r1 - f.r0) * (1 - (1 - k) ** 3); ctx.globalAlpha = a; ctx.strokeStyle = f.col; ctx.lineWidth = Math.max(1, f.w * a);
      ctx.beginPath(); ctx.ellipse(f.x - cam, f.y, r, r * .38, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1, f.w * a * .35); ctx.stroke(); break; }
    case 'cres': { const x = f.x - cam + (f.vx || 0) * f.t, y = f.y + (f.vy || 0) * f.t; awkCres(x, y, f.rot, f.s * (.75 + .4 * k), f.col, a); break; }
    case 'pillar': { const w = f.w * (1 - k * .6), x = f.x - cam, g = ctx.createLinearGradient(0, f.y - f.h, 0, f.y);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.6, f.col); g.addColorStop(1, '#ffffff'); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(x - w / 2, f.y - f.h, w, f.h);
      ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(x - w * .14, f.y - f.h, w * .28, f.h); break; }
    case 'streak': { const g0 = Math.min(1, f.t / (f.grow || .05)), x1 = f.x0 + (f.x1 - f.x0) * g0, y1 = f.y0 + (f.y1 - f.y0) * g0, fade = f.t > (f.grow || .05) ? 1 - (f.t - (f.grow || .05)) / (f.dur - (f.grow || .05)) : 1;
      ctx.globalAlpha = Math.max(0, fade); ctx.lineCap = 'round'; ctx.strokeStyle = f.col; ctx.lineWidth = f.w * 2.2; ctx.beginPath(); ctx.moveTo(f.x0 - cam, f.y0); ctx.lineTo(x1 - cam, y1); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = f.w * .7; ctx.stroke(); break; }
    case 'twist': { const x = f.x - cam, grow = Math.min(1, f.t / .25), end = f.t > f.dur - .15 ? (f.dur - f.t) / .15 : 1;
      for (let i = 0; i < 9; i++) { const h = i / 8, rr = f.r * (.25 + h * .9) * grow, yy = f.y - h * 330 * grow, ang = f.t * 9 + i * .7;
        ctx.globalAlpha = .55 * end; ctx.strokeStyle = i % 2 ? f.col : f.col2; ctx.lineWidth = 6 - h * 3;
        ctx.beginPath(); ctx.ellipse(x, yy, rr, rr * .28, 0, ang, ang + 4.2); ctx.stroke(); }
      for (let i = 0; i < 6; i++) { const ang = f.t * 7 + i / 6 * Math.PI * 2, h = (i % 3) / 3; awkCres(x + Math.cos(ang) * f.r * (.6 + h) * grow, f.y - 80 - h * 180 + Math.sin(ang) * 26, ang + Math.PI / 2, 34, f.col, .8 * end); }
      break; }
    case 'crack': { const x = f.x - cam; let s = f.seed; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = Math.min(1, a * 1.6);
      for (let i = 0; i < f.n; i++) { const dir = (i / f.n) * Math.PI * 2 + rnd() * .5; let px = x, py = f.y; ctx.beginPath(); ctx.moveTo(px, py);
        for (let q = 0; q < 5; q++) { const L = f.len / 5 * (0.6 + rnd() * .8); px += Math.cos(dir + (rnd() - .5) * .9) * L; py += Math.sin(dir + (rnd() - .5) * .9) * L * .3; ctx.lineTo(px, py); }
        ctx.strokeStyle = '#1a0d06'; ctx.lineWidth = 5; ctx.stroke(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = f.col; ctx.lineWidth = 2; ctx.stroke(); ctx.globalCompositeOperation = 'source-over'; }
      break; }
    case 'flash': ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = f.a * a; ctx.fillStyle = f.col; ctx.fillRect(-OX, 0, W + 2 * OX, 470); break;
    case 'bigarrow': { const e = k ** 1.6, x = f.x - cam + (1 - e) * -160, y = 40 + (f.y - 40) * e, ang = Math.atan2(f.y - 40, 160); ctx.globalAlpha = 1;
      ctx.translate(x, y); ctx.rotate(ang - Math.PI / 2);
      const g = ctx.createLinearGradient(0, -420, 0, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, f.col); ctx.fillStyle = g; ctx.fillRect(-22, -520, 44, 520);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(-7, -460, 14, 460);
      ctx.fillStyle = f.col2; ctx.beginPath(); ctx.moveTo(0, 80); ctx.lineTo(-52, -14); ctx.lineTo(52, -14); ctx.closePath(); ctx.fill(); break; }
    case 'sprpop': {   // 움직이는 그림: 튀어나옴(0.6→1.15→1배) · 칸 사이 겹쳐 바꿈 · 불꽃 칸은 빛 더하기 · 연기 칸은 떠오르며 퍼짐
      const L = EFXS[f.name], a0 = f.a0 || 0, a1 = Math.min(L.length - 1, f.a1 ?? L.length - 1), n = a1 - a0 + 1, gN = f.glow || 0;
      const pos = Math.min(n - .001, k * n), i = Math.floor(pos), mix = Math.max(0, (pos - i - .55) / .45);
      const tt = f.t, pop = tt < .06 ? .6 + .55 * tt / .06 : tt < .16 ? 1.15 - .15 * (tt - .06) / .1 : 1;
      const A = k > .7 ? (1 - k) / .3 : 1, sm = n > gN ? Math.max(0, Math.min(1, (pos - gN + .5) / (n - gN))) : 0;
      const s = f.sc * pop * (1 + .14 * sm), x = f.x - cam, y = f.y - (f.rise || 0) * sm * sm;
      ctx.globalCompositeOperation = 'source-over';
      const one = (j, al) => { if (al <= .01) return; drawFx(f.name, a0 + j, x, y, { sx: s, alpha: al }); if (j < gN) drawFx(f.name, a0 + j, x, y, { sx: s, alpha: al * .55, add: true }); };
      one(i, A * (1 - mix)); if (i + 1 < n) one(i + 1, A * mix); break; }
    case 'spr': { const n = EFXS[f.name].length; ctx.globalCompositeOperation = 'source-over'; drawFx(f.name, Math.min(n - 1, Math.floor(k * n)), f.x - cam, f.y, { sx: f.sc, alpha: a < .3 ? a / .3 : 1 }); break; }
  }
  ctx.restore();
}
