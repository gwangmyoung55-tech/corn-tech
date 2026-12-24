// 던전 브레이커 — Eteru 효과 재생 (직업 각성기의 칼바람 · 참격 · 기 모임 · 폭발 · 빛기둥)
// 효과 그림은 Eteru-ThreeJS-VFX(SunneV, Apache-2.0)로 미리 뽑은 시트예요. 자세한 건 NOTICE-eteru.md.
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요.
/* ───────── 시트 정보 ───────── */
// w·h: 한 칸 크기 · n: 칸 수 · cols: 한 줄 칸 수 · px·py: 기준점 (빛기둥 · 폭발은 바닥, 나머지는 가운데)
const ETE = {
  slash_wind: { w: 127, h: 101, n: 10, cols: 5, px: 64, py: 37 },
  slash_shade: { w: 128, h: 120, n: 10, cols: 5, px: 64, py: 56 },
  slash_frenzy: { w: 128, h: 120, n: 10, cols: 5, px: 64, py: 56 },
  nova_wind: { w: 145, h: 147, n: 10, cols: 5, px: 74, py: 73 },
  nova_shade: { w: 146, h: 145, n: 10, cols: 5, px: 73, py: 71 },
  nova_frenzy: { w: 145, h: 147, n: 10, cols: 5, px: 74, py: 73 },
  charge_shade: { w: 124, h: 121, n: 14, cols: 5, px: 60, py: 64 },
  charge_frenzy: { w: 119, h: 122, n: 14, cols: 5, px: 57, py: 64 },
  heavy_blast: { w: 206, h: 198, n: 20, cols: 5, px: 101, py: 156 },
  heavy_pop: { w: 87, h: 77, n: 12, cols: 5, px: 41, py: 58 },
  heavy_pillar: { w: 143, h: 160, n: 14, cols: 5, px: 70, py: 130 },
  beam_bow: { w: 123, h: 151, n: 10, cols: 5, px: 64, py: 128 },
  boom_xbow: { w: 107, h: 88, n: 14, cols: 5, px: 51, py: 66 },
};
// seq: 쓸 칸과 순서 (뭉툭한 칸 · 화면을 꽉 채우는 칸은 건너뛰어요) · slim: 칼날(그림 속 오른쪽 위 45도)의 두께만 눌러 날카롭게 · a: 진하기 (폭발 뒤로 적이 비치게)
Object.assign(ETE.slash_shade, { seq: [0, 1, 4, 6, 7, 8, 9], slim: .5 }); Object.assign(ETE.slash_frenzy, { seq: [0, 1, 4, 6, 7, 8, 9], slim: .5 });
for (const k of ['nova_wind', 'nova_shade', 'nova_frenzy']) Object.assign(ETE[k], { seq: [4, 5, 5, 6, 7, 8], a: .72 });
ETE.heavy_blast.small = [1, 2, 3, 4, 6, 8, 10, 12, 14, 16, 18];   // 1·2타는 빠르게
ETE.heavy_pillar.seq = [0, 1, 2, 5, 6, 7, 8, 9, 10, 11, 12, 13];   // 바닥 빛이 칸 밖으로 잘리는 두 칸은 빼요
Object.assign(ETE.boom_xbow, { seq: [1, 2, 3, 4, 5, 6] });
for (const k in ETE) { const im = new Image(); im.src = 'img/ete/' + k + '.png'; ETE[k].img = im; }
// 그림을 다 읽었나: 아니면 awk.js가 예전 도형을 그대로 그려요
const eteOk = k => !!ETE[k] && ETE[k].img.complete && ETE[k].img.naturalWidth > 0;
// f: { name, x, y, sc, dur, t } + rot · flip · sy(세로 배율) · tall(꼭대기까지) · vx · vy · loop(초당 칸 수, 되풀이) · fade(끝에서 사라지는 비율)
function eteDraw(f, cam) {
  const S = ETE[f.name]; if (!eteOk(f.name) || f.t < 0) return;
  const k = Math.min(1, f.t / f.dur), Q = f.seq || S.seq, n = Q ? Q.length : S.n, i0 = f.loop ? Math.floor(f.t * f.loop) % n : Math.min(n - 1, Math.floor(k * n)), i = Q ? Q[i0] : i0;
  const fade = f.fade ?? .25, s = f.sc / SC;
  const sy = f.tall ? Math.max(1, (f.y + 12) / (S.py * s)) : f.sy || 1;   // tall: 빛기둥이 화면 꼭대기까지 닿게 늘려요
  ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = (S.a || 1) * (k > 1 - fade ? (1 - k) / fade : 1); ctx.imageSmoothingEnabled = false;
  ctx.translate(f.x - cam + (f.vx || 0) * f.t, f.y + (f.vy || 0) * f.t); if (f.rot) ctx.rotate(f.rot); ctx.scale(f.flip ? -s : s, s * sy);
  if (S.slim) { ctx.rotate(-Math.PI / 4); ctx.scale(1, S.slim); ctx.rotate(Math.PI / 4); }
  ctx.drawImage(S.img, (i % S.cols) * S.w, Math.floor(i / S.cols) * S.h, S.w, S.h, -S.px, -S.py, S.w, S.h);
  ctx.restore();
}
/* ───────── 도트 충격파 (매끈한 고리 대신) ───────── */
const ETE_JOB = { wind: 'slash_wind', heavy: 'heavy_blast', shade: 'slash_shade', frenzy: 'slash_frenzy', bow: 'beam_bow', xbow: 'boom_xbow' };
const eteJob = () => { const j = curJob(); return !!j && !!ETE_JOB[j] && eteOk(ETE_JOB[j]); };
// 도트 한 칸(1/SC)에 맞춘 조각을 타원으로 늘어놓아요: 앞쪽은 두껍고 뒤쪽은 얇게, 퍼질수록 군데군데 끊겨요
function eteShock(f, cam) {
  const k = Math.min(1, f.t / f.dur), a = 1 - k, r = f.r0 + (f.r1 - f.r0) * (1 - (1 - k) ** 3), u = 1 / SC, g = v => Math.round(v / u) * u;
  const n = Math.max(12, Math.min(360, Math.ceil(r * 1.1))), w = f.w * (.35 + .65 * a), x = f.x - cam, st = Math.max(u * 2, g(Math.PI * 2 * r / n * 1.2));
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const hs = v => Math.abs(Math.sin(v * 12.9898 + f.r1) * 43758.5453) % 1, h = hs(i); if (hs((i >> 3) + 900) * .8 + h * .2 < k * .8) continue;   // 여덟 조각씩 뭉텅이로 끊겨요
    const an = i / n * Math.PI * 2, s = Math.sin(an), px = x + Math.cos(an) * r; if (px < -20 || px > W + 20) continue;
    const py = f.y + s * r * .38; if (py < -20 || py > 480) continue;
    const th = Math.max(u, g(w * (.35 + .4 * (s + 1) / 2) * (.8 + .4 * h)));
    ctx.globalAlpha = a * .8; ctx.fillStyle = f.col; ctx.fillRect(g(px - st / 2), g(py - th / 2), st, th);
    if (h > .35) { ctx.globalAlpha = a; ctx.fillStyle = '#ffffff'; ctx.fillRect(g(px - st / 2), g(py), st, u); }
  }
  ctx.restore();
}
/* ───────── 공격 예고는 각성 효과보다 위에 ───────── */
// 효과가 떠 있는 동안만: 바닥 예고 테두리와 머리 위 '!'를 한 번 더 그려요 (원래 그림은 그대로 두고 덧그려요)
function eteWarn(cam, t) {
  if (!G.awkFx.some(f => f.k === 'ete' && f.t >= 0)) return;
  const ring = (x, y, rx, ry, c, k) => {
    ctx.beginPath(); ctx.ellipse(x - cam, y, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = `rgba(${c},.16)`; ctx.fill();
    ctx.strokeStyle = 'rgba(20,4,4,.85)'; ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = `rgba(${c},1)`; ctx.lineWidth = 3; ctx.stroke();
    if (k > 0) { ctx.beginPath(); ctx.ellipse(x - cam, y, rx * k, ry * k, 0, 0, Math.PI * 2); ctx.fillStyle = `rgba(${c},.28)`; ctx.fill(); }
  };
  ctx.save();
  for (const z of G.zones) if (!z.done) ring(z.x, z.y, z.r, z.r * .45, zoneRGB(z), Math.min(1, z.t / z.delay));
  for (const e of G.enemies) {
    if (e.dead) continue;
    if (e.state === 'spinPrep' || e.state === 'spin') ring(e.x, e.y, 100, 40, '255,90,60', 0);
    if (e.state === 'leap') ring(e.tx, e.ty, 115, 45, '255,74,50', Math.min(1, e.st / .75));
    if (bangOn(e)) drawBang(e.x - cam, e.y - e.z, ETYPES[e.t].r);
  }
  ctx.restore();
  riftSignals(cam, t);
}
/* ───────── 광검사: 불꼬리 · 튀는 돌 · 불똥 ───────── */
const eteHash = v => Math.abs(Math.sin(v * 12.9898) * 43758.5453) % 1;   // 그림 전용 난수 (게임 난수를 건드리지 않아요)
const eteSnap = v => Math.round(v * SC) / SC;
const eteDot = (x, y, w, h, c, a) => { ctx.globalAlpha = a; ctx.fillStyle = c; ctx.fillRect(eteSnap(x - w / 2), eteSnap(y - h / 2), Math.max(1 / SC, eteSnap(w)), Math.max(1 / SC, eteSnap(h))); };
// 떨어지는 동안 검과 몸을 따라오는 불꼬리: 위로 갈수록 붉고 가늘게, 매 순간 일렁여요
function eteDive(f, cam) {
  const p = G.p, k = Math.min(1, f.t / f.dur * 2.5), x = p.x - cam + p.face * 12, y0 = p.y - p.z - 30, L = f.len * k, u = 1 / SC, n = Math.floor(L / (u * 2));
  ctx.save();
  for (const [w, c, a, add] of [[f.w * 1.5, '#b8300a', .55], [f.w, '#ff6a18', .85], [f.w * .55, '#ffc23a', .95], [f.w * .22, '#fffbe0', 1]]) for (let i = 0; i < n; i++) {
    const q = i / n, h = eteHash(i * 3.7 + Math.floor(f.t * 40) * 17); if (h < q * .55) continue;
    const ww = w * (1 - q) ** .7 * (.7 + .6 * h); if (ww < 1) continue;
    eteDot(x + Math.sin(i * .35 - f.t * 50) * 5 * q + (h - .5) * 10 * q, y0 - i * u * 2, ww, u * 2, c, a * (1 - q * .7));
  }
  ctx.restore();
}
const ETE_ROCK = [['..###..', '.#++o#.', '#++ooo#', '#+ooo*#', '.#o**#.', '..###..'], ['.####..', '#+++o#.', '#+oooo#', '.#ooo*#', '..#**#.', '...##..'], ['...##..', '.##++#.', '#++ooo#', '#ooo**#', '.##*##.']];
// 돌과 불똥: 튀어 올랐다가 떨어져 한 번 튕겨요
function eteDebris(f, cam) {
  const T = f.t; ctx.save();
  for (let i = 0; i < f.n; i++) {
    const h = eteHash(f.seed + i), h2 = eteHash(f.seed + i + 50), h3 = eteHash(f.seed + i + 99), rock = i % 3 === 0, vx = (h - .5) * 2 * f.pow * .8 + f.dir * f.pow * .2, vy = f.pow * (.45 + h2 * .75) * (rock ? .85 : 1), gr = rock ? 1500 : 900;
    const land = 2 * vy / gr; const x0 = f.x - cam + (h3 - .5) * f.pow * .22; let t = T, z = vy * t - gr * t * t / 2, x = x0 + vx * t;
    if (T > land) { if (!rock) continue; const t2 = T - land, v2 = vy * .3; z = Math.max(0, v2 * t2 - gr * t2 * t2 / 2); x = x0 + vx * land + vx * .35 * Math.min(t2, 2 * v2 / gr); }
    const y = f.y + (h3 - .5) * 50 - z, a = Math.min(1, (f.dur - T) / .25);
    if (rock) {   // 갈색 돌: 울퉁불퉁한 도트 돌 셋을 번갈아 (구르는 느낌) · 불빛을 받아 주황 모서리
      const r = ETE_ROCK[(i + (T > land ? 0 : Math.floor(T * 14))) % 3], u = (h3 > .7 ? 3 : h3 > .35 ? 2 : 1.4) / SC, hot = T < .55;
      r.forEach((row, yy) => { for (let xx = 0; xx < row.length; xx++) { const q = row[xx]; if (q === '.') continue; ctx.globalAlpha = a; ctx.fillStyle = q === '#' ? '#24130c' : q === 'o' ? '#6b4430' : q === '+' ? '#a77a52' : hot ? '#ff8a1c' : '#4a2c1e'; ctx.fillRect(eteSnap(x) + (xx - 3.5) * u, eteSnap(y) + (yy - r.length) * u, u + .3, u + .3); } });
    }
    else { const s = 2 + h3 * 4, c = T / land < .35 ? '#fff2a8' : T / land < .7 ? '#ffb02a' : '#e8480e'; eteDot(x, y, s, s, c, a); eteDot(x - vx * .018, y + (vy - gr * T) * .018, s * .7, s * .7, '#e8480e', a * .7); }
  }
  ctx.restore();
}
// 마무리 멈칫(hitstop) 동안에도 광검사 불꽃은 천천히 타올라요 (그림 시계만 움직여요)
let ETE_T = 0;
function eteLive(t) {
  const dt = Math.max(0, Math.min(.05, t - ETE_T)); ETE_T = t;
  if (G.hitstop > 0 && !paused && !OPT_OPEN && !TALK) for (const f of G.awkFx) if (f.live && f.t < f.dur * .5) f.t += dt * .5;
}
// 한 번 내려찍기: 큰 폭발 → 돌 · 불똥 → 폭발이 땅을 타고 적에게 번져요 (lv 0 · 1 · 2 = 마무리)
const eteSlamX = (p, lv) => p.x + p.face * [66, 88, 165][lv];   // 폭발 · 갈라진 땅의 가운데 (주인공이 안 가리게 앞쪽)
function eteSlam(p, lv) {
  const d = p.face, x = eteSlamX(p, lv), y = p.y + 6;
  afx({ k: 'ete', name: 'heavy_pillar', tall: true, x, y, sc: [.8, 1, 1.5][lv], dur: [.28, .34, .7][lv], t: .03, fade: .4, live: true });
  afx({ k: 'ete', name: 'heavy_blast', x, y: y + 10, sc: [.72, .95, 1.4][lv], seq: lv < 2 ? ETE.heavy_blast.small : null, dur: [.5, .6, .95][lv], t: [.05, .06, .1][lv], fade: [.3, .3, .45][lv], live: true, flip: d < 0 });
  afx({ k: 'debris', x, y, n: [18, 27, 54][lv], pow: [430, 540, 760][lv], dir: d, seed: lv * 200 + 7, dur: [.8, .9, 1.25][lv], live: true });
  if (lv < 2) awkTargets().slice(0, 8).forEach((e, i) => { const D = Math.abs(e.x - p.x); if (D > 130) afx({ k: 'ete', name: 'heavy_pop', x: e.x, y: e.y + 8, sc: [1, 1.25][lv], dur: .42, t: .03 - Math.min(.16, D / 4200), flip: i % 2 > 0, fade: .35 }); });
  else for (let i = 2; i <= 7; i++) for (const s of [1, -1]) {   // 양쪽 화면 끝까지 줄줄이
    const px = x + s * (20 + i * 118), py = p.y + (i % 2 ? 26 : -18); if (px < G.camX - 60 || px > G.camX + W + 60) continue;
    afx({ k: 'ete', name: 'heavy_pop', x: px, y: py, sc: 1.55 - i * .06, dur: .42, t: .08 - i * .05, flip: i % 2 > 0, fade: .35, live: true });
    if (i % 2 === 1) afx({ k: 'ete', name: 'heavy_pillar', tall: true, x: px, y: py, sc: .75, dur: .36, t: .04 - i * .05, fade: .5, live: true });
  }
}
