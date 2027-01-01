// ⑨ 바닥 함정 그림 (용암 웅덩이 · 빙판): img/floor.png 조각(FLOOR_DATA, tools/art/floor_build.py가 만듦)
// 방 웅덩이(네모)는 처음 그릴 때 한 번 9조각으로 구워 q._fb에 두고, 잠깐 웅덩이(타원)는 둥근 그림을 줄여 그려요.
// 그림이 아직 없으면 floorPool이 null → render.js가 예전 도형으로 그려요.
const FLOOR = { img: new Image(), bakes: 0, pats: {} };
if (typeof FLOOR_DATA === 'object') FLOOR.img.src = FLOOR_DATA.img;
const floorReady = () => typeof FLOOR_DATA === 'object' && FLOOR.img.complete && FLOOR.img.naturalWidth > 0;

// 한 방향 나누기: [끝 a) [가운데 되풀이(번갈아 뒤집기)) [끝 b) → [src, dst, 길이, 뒤집기]
function floorSpans(n, a, b, D) {
  const out = [[0, 0, a, 0]], m = n - a - b, dm = D - a - b;
  for (let d = 0, i = 0; d < dm; d += m, i++) { const len = Math.min(m, dm - d), f = i & 1; out.push([f ? a + m - len : a, a + d, len, f]); }
  out.push([n - b, D - b, b, 0]); return out;
}
// 키 큰 웅덩이의 옆 가장자리 물결: 되풀이 줄(dest b0 ~ Ha−(h−b1))에서 안쪽으로 0~FLOOR_WAVE.a 도트, 끝에선 0이라 모서리와 이어져요
const FLOOR_WAVE = { a: 3, len: 40, min: 24 };
function floorWave(K, h, Ha) {
  const dm = Ha - K.b0 - (h - K.b1); if (dm < FLOOR_WAVE.min) return null;
  const n = Math.max(1, Math.round(dm / FLOOR_WAVE.len));
  return y => Math.round(FLOOR_WAVE.a * Math.sin(Math.PI * n * (y - K.b0) / dm) ** 2);
}
// 9조각 붙이기: 열은 L · R 끝, 줄은 b0..b1 가운데 줄을 되풀이 (양 끝 열의 되풀이 줄은 한 줄씩 물결만큼 안으로)
function floorSlice(g, r, K, Wa, Ha) {
  const [sx, sy, w, h] = r, im = FLOOR.img;
  if (Wa < K.L + K.R + 2 || Ha < K.b0 + (h - K.b1)) { g.drawImage(im, sx, sy, w, h, 0, 0, Wa, Ha); return; } // 너무 작으면 통째로 줄이기
  const cols = floorSpans(w, K.L, K.R, Wa), rows = floorSpans(h, K.b0, h - K.b1, Ha), wave = floorWave(K, h, Ha);
  cols.forEach(([cx, dx, cw, fx], ci) => rows.forEach(([cy, dy, ch, fy], ri) => {
    if (cw <= 0 || ch <= 0) return;
    const side = ci === 0 ? 1 : ci === cols.length - 1 ? -1 : 0;
    if (wave && side && ri > 0 && ri < rows.length - 1) {
      for (let k = 0; k < ch; k++) g.drawImage(im, sx + cx, sy + (fy ? cy + ch - 1 - k : cy + k), cw, 1, dx + side * wave(dy + k), dy + k, cw, 1);
      return;
    }
    g.save(); g.translate(dx + (fx ? cw : 0), dy + (fy ? ch : 0)); g.scale(fx ? -1 : 1, fy ? -1 : 1);
    g.drawImage(im, sx + cx, sy + cy, cw, ch, 0, 0, cw, ch); g.restore();
  }));
}
// 안쪽 무늬 (이미 2×2 뒤집어 붙여 있어 그냥 되풀이해도 이음매 없음)
function floorPat(kind) {
  const P = FLOOR.pats[kind]; if (P && P.img === FLOOR.img) return P.c;
  const r = FLOOR_DATA[kind].pat, c = document.createElement('canvas'); c.width = r[2]; c.height = r[3];
  c.getContext('2d').drawImage(FLOOR.img, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]);
  FLOOR.pats[kind] = { img: FLOOR.img, c }; return c;
}
// 웅덩이 하나 굽기 (도트 크기 Wa×Ha): 모양 틀 → 안쪽 무늬 채우기 → 테두리
function floorBake(kind, Wa, Ha, seed = 0) {
  const K = FLOOR_DATA[kind], c = document.createElement('canvas'); c.width = Wa; c.height = Ha;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false; FLOOR.bakes++;
  floorSlice(g, K.mask, K, Wa, Ha);
  const pc = floorPat(kind), ox = Math.floor(hash(seed + 5) * pc.width);   // 웅덩이마다 무늬 시작 자리를 달리
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = g.createPattern(pc, 'repeat');
  g.translate(-ox, 0); g.fillRect(ox, 0, Wa, Ha); g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-over'; floorSlice(g, K.rim, K, Wa, Ha);
  return c;
}
// 그리기: 그린 자리 {x, y, w, h}(논리 좌표) 또는 그림이 없으면 null. 화면 밖 웅덩이도 굽기는 해 둬요.
function floorPool(kind, q, cam, a) {
  if (!floorReady()) return null;
  const K = FLOOR_DATA[kind], im = FLOOR.img;
  if (q.r) {
    const w = q.r * 2, h = q.r * .9, x = q.x - cam - q.r, y = q.y - h / 2, want = w * SC;
    const r = K.round.reduce((b, r) => Math.abs(Math.log(r[2] / want)) < Math.abs(Math.log(b[2] / want)) ? r : b);
    if (x <= W && x + w >= 0) { ctx.save(); ctx.globalAlpha = a; ctx.imageSmoothingEnabled = false; ctx.drawImage(im, r[0], r[1], r[2], r[3], x, y, w, h); ctx.restore(); }
    return { x, y, w, h };
  }
  const Wa = Math.round((q.x1 - q.x0) * SC), Ha = Math.round((q.y1 - q.y0) * SC);
  if (!q._fb || q._fbImg !== im) { q._fb = floorBake(kind, Wa, Ha, q.seed || 0); q._fbImg = im; }
  const x = Math.round((q.x0 - cam) * SC) / SC, y = Math.round(q.y0 * SC) / SC, w = Wa / SC, h = Ha / SC;
  if (x <= W && x + w >= 0) { ctx.save(); ctx.globalAlpha = a; ctx.imageSmoothingEnabled = false; ctx.drawImage(q._fb, x, y, w, h); ctx.restore(); }
  return { x, y, w, h };
}
// 움직임 효과(빛 · 거품 · 반짝임)를 가둘 안쪽 길: 잰 테두리 두께(inL · inR · inT · inB, 옆 물결 포함) 안으로 — 돌 · 눈 위로 안 번지게
function floorInner(kind, q, fr, cam) {
  ctx.beginPath();
  if (q.r) { ctx.ellipse(q.x - cam, q.y, q.r * .78, q.r * .45 * .7, 0, 0, Math.PI * 2); return; }
  const K = FLOOR_DATA[kind], wv = floorWave(K, K.rim[3], Math.round(fr.h * SC)) ? FLOOR_WAVE.a : 0;
  const l = (K.inL + wv) / SC, r = (K.inR + wv) / SC, t = K.inT / SC, b = K.inB / SC, w = fr.w - l - r, h = fr.h - t - b;
  if (w > 4 && h > 4) { if (ctx.roundRect) ctx.roundRect(fr.x + l, fr.y + t, w, h, Math.min(10, w / 2, h / 2)); else ctx.rect(fr.x + l, fr.y + t, w, h); }
}
