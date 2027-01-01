// 던전마다 다른 문 (도트를 코드로 한 번만 찍어 두고 그려요 — 그림 파일 없음)
// 벽 문 = 틀(frame) + 닫힌 문짝(leaf) + 열린 안쪽(glow 8장) · 아래 문 = 바닥 계단 입구(hatch)
// 바닥 장판(얼음 · 용암 · 물) 다음, 캐릭터 전에 그려야 장판에 안 가려요 → render.js drawWorld가 불러요
const DR = { W: 72, H: 92, ow: 38, oh: 62, HW: 92, HH: 27, N: 8, c: {} };
// ramp: 안쪽 빛 (어두움 → 밝음) · st: 틀 돌/나무 색 [윤곽, 그늘, 중간, 밝음, 하이라이트]
const DOOR_ST = {
  forest: { st: ['#160f0a', '#3a2717', '#5b3d22', '#7d5830', '#a27a45'], ramp: ['#08231a', '#0f4a2c', '#2c8a3e', '#8ed45a', '#f4ffb8'], open: 'melt' },
  mine: { st: ['#170e08', '#442a17', '#6d4524', '#936236', '#bb8850'], ramp: ['#120a08', '#38200f', '#80481a', '#e09a3a', '#fff0b0'], open: 'up' },
  fort: { st: ['#0c0c12', '#2b2c38', '#474955', '#666977', '#8d91a0'], ramp: ['#0e0818', '#2a1650', '#5a30a0', '#a870f0', '#f0dcff'], open: 'up' },
  ice: { st: ['#12304a', '#3d7ba4', '#6fb2d6', '#a9dcf0', '#f2fdff'], ramp: ['#0a1c46', '#173f8a', '#2f7fd6', '#7ad8ff', '#f4ffff'], open: 'melt' },
  lava: { st: ['#0a0608', '#231a20', '#3a2c33', '#54424a', '#79636a'], ramp: ['#3a0806', '#9c1e08', '#f05a10', '#ffb52e', '#fffbd0'], open: 'down' },
  temple: { st: ['#0c2426', '#34605a', '#5d8d80', '#8ab8a2', '#c4e2c6'], ramp: ['#04303e', '#0a6474', '#1ea6ac', '#74e8d8', '#f0fff6'], open: 'down' },
  spire: { st: ['#0e141f', '#2f3b4e', '#4e5e74', '#74879e', '#a8bacb'], ramp: ['#0c1030', '#27307a', '#5666d8', '#a8bcff', '#ffffff'], open: 'melt' },
};
// 그림으로 된 문: img/door_*.png = [문틀 | 문짝 | 구멍 모양] 세 칸 · W×H 한 칸 크기 · ow×oh 구멍 크기 · cx 구멍 가운데 (도트)
// 그림이 아직 안 왔으면 아래 코드로 찍은 문을 대신 그려요
const dimg = (id, W, ow, oh, cx) => ({ src: `img/door_${id}.png`, W, H: 90, ow, oh, cx });
const DOOR_IMG = { forest: dimg('forest', 102, 49, 70, 51), mine: dimg('mine', 98, 51, 71, 49), fort: dimg('fort', 99, 49, 69, 50), ice: dimg('ice', 101, 50, 70, 50), lava: dimg('lava', 101, 49, 70, 50), temple: dimg('temple', 96, 49, 63, 48), spire: dimg('spire', 92, 49, 69, 46) };
for (const k in DOOR_IMG) { DOOR_IMG[k].im = new Image(); DOOR_IMG[k].im.src = DOOR_IMG[k].src; }
const doorPic = th => { const d = DOOR_IMG[th]; return d && d.im.complete && d.im.naturalWidth ? d : null; };
const BOSS_RAMP = ['#24040a', '#6e0a12', '#d02418', '#ff7a3a', '#fff0c0'];
const doorTheme = () => DOOR_ST[DUNGEON.id] ? DUNGEON.id : DOOR_ST[DUNGEON.bgFrom] ? DUNGEON.bgFrom : 'forest';
const dcv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
// 도트 붓: g 위에 1칸짜리 점 · 네모 · 줄 · 동그라미
function dpen(g) {
  const P = (x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const L = (x0, y0, x1, y1, c, w = 1) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) P(x0 + (x1 - x0) * i / n - (w - 1) / 2, y0 + (y1 - y0) * i / n - (w - 1) / 2, c, w, w); };
  const O = (x, y, r, c) => { for (let j = -r; j <= r; j++) { const k = Math.floor(Math.sqrt(r * r + r * .6 - j * j)); P(x - k, y + j, c, k * 2 + 1, 1); } };
  return { P, L, O };
}
// 그려진 곳 둘레에 1칸 윤곽
function doorOutline(c, col) {
  const o = dcv(c.width, c.height), g = o.getContext('2d');
  for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.drawImage(c, x, y);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, o.width, o.height);
  g.globalCompositeOperation = 'source-over'; g.drawImage(c, 0, 0); return o;
}
// 문 구멍 모양: 신전 · 광산은 네모, 나머지는 둥근 아치 (성채 · 첨탑은 끝이 뾰족)
function doorIn(th, x, y, pad = 0, D = DR) {
  const { W, H, ow, oh } = D, cx = W / 2, hw = ow / 2 + pad, top = H - oh - pad, dx = Math.abs(x + .5 - cx);
  if (y >= H || dx >= hw || y < top) return false;
  if (th === 'temple' || th === 'mine') return true;
  const r = hw, yy = y + .5 - top;
  if (th === 'fort' || th === 'spire') { const R = hw * 1.35, k = hw * 1.27; return yy >= k || Math.hypot(dx + R - hw, k - yy) < R; }
  return yy >= r || Math.hypot(dx, r - yy) < r;
}
const doorMask = (th, f, D = DR) => { if (D.im) { for (let y = D.H - D.oh - 4; y < D.H; y++) for (let x = D.cx - (D.ow >> 1) - 5; x < D.cx + (D.ow >> 1) + 6; x++) f(x, y); return; } for (let y = 0; y < D.H; y++) for (let x = 0; x < D.W; x++) if (doorIn(th, x, y, 0, D)) f(x, y); };
// 돌 블록 아치 테두리
function stoneRing(p, th, s, T, bh) {
  const { W, H, oh } = DR, cx = W / 2, spring = H - oh + 19;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (doorIn(th, x, y) || !doorIn(th, x, y, T)) continue;
    const L = x < cx, a = Math.atan2(spring - y, Math.abs(x + .5 - cx)), arc = y < spring;
    const u = arc ? a * 24 + 200 : (H - y), id = Math.floor(u / bh), fr = u / bh - id;
    const edge = fr < .13, inner = doorIn(th, x, y, 2), outer = !doorIn(th, x, y, T - 2), n = hash(x * 3.1 + y * 17.7), b = hash(id * 7 + (L ? 3 : 50));
    let k = b > .7 ? 3 : b > .25 ? 2 : 1.6; if (!L) k -= .6; if (outer && (L || arc)) k += 1; if (inner) k -= 1; if (n > .9) k -= 1; if (n < .05) k += 1; if (fr > .82) k += .6;
    p.P(x, y, edge ? s[0] : s[Math.max(1, Math.min(4, Math.round(k)))]);
  }
}
function doorFrame(th) {
  const { W, H, ow, oh } = DR, c = dcv(W, H), g = c.getContext('2d'), p = dpen(g), { P, L, O } = p, s = DOOR_ST[th].st, cx = W / 2, top = H - oh, x0 = cx - ow / 2, x1 = cx + ow / 2;
  if (th === 'forest') {   // 굵은 뿌리가 엉켜 만든 아치
    for (let k = 0; k < 5; k++) for (let i = 0; i <= 260; i++) {
      const u = i / 260, a = Math.PI * u, w = 5.2 - k * .55, R = ow / 2 + 4 + Math.sin(u * 19 + k * 1.9) * 3.4, tall = oh - 19;
      const q = u < .3 ? [cx - R - (1 - u / .3) * (k % 2 ? 4 : 1), H - tall * (u / .3)] : u > .7 ? [cx + R + (1 - (1 - u) / .3) * (k % 2 ? 4 : 1), H - tall * ((1 - u) / .3)] : (() => { const b = Math.PI * (u - .3) / .4; return [cx - Math.cos(b) * R, H - tall - Math.sin(b) * R]; })();
      const r = Math.max(1, Math.round(w / 2)); P(q[0] - r, q[1] - r, s[1], r * 2 + 1, r * 2 + 1); P(q[0] - r, q[1] - r, s[2], r * 2, r * 2); P(q[0] - r, q[1] - r, hash(i + k * 99) > .35 ? s[3] : s[4], Math.max(1, r), Math.max(1, r));
    }
    g.globalCompositeOperation = 'destination-out'; doorMask(th, (x, y) => { if (doorIn(th, x, y, -2)) P(x, y, '#000'); }); g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 46; i++) { const b = Math.PI * hash(i + 3), R = ow / 2 + 3 + hash(i + 70) * 9, x = cx - Math.cos(b) * R, y = H - oh + 19 - Math.sin(b) * R; const q = hash(i + 9); P(x - 2, y, '#1f4a22', 5, 2); P(x - 1, y - 1, q > .5 ? '#4f9a3a' : '#357a30', 4, 2); P(x, y - 1, '#93d058', 2, 1); }
    for (const [x, y] of [[x0 - 9, H - 12], [x1 + 6, H - 26], [x1 + 9, H - 8]]) { P(x, y, '#e8dcc0', 2, 5); P(x - 3, y - 3, '#c8402e', 8, 3); P(x - 1, y - 4, '#e86a48', 4, 1); P(x - 1, y - 3, '#fff0d0'); P(x + 2, y - 2, '#fff0d0'); }
  } else if (th === 'mine') {   // 통나무 갱도 + 등불
    const beam = (x, y, w, h, v) => { P(x, y, s[2], w, h); if (v) { P(x, y, s[4], 1, h); P(x + 1, y, s[3], 2, h); P(x + w - 2, y, s[1], 2, h); for (let i = 0; i < h / 7; i++) P(x + 3 + hash(i + x) * (w - 6), y + hash(i * 3 + x) * h, s[1], 1, 5); } else { P(x, y, s[4], w, 1); P(x, y + 1, s[3], w, 2); P(x, y + h - 2, s[1], w, 2); for (let i = 0; i < w / 7; i++) P(x + hash(i + y) * w, y + 3 + hash(i * 3) * (h - 6), s[1], 6, 1); } };
    beam(x0 - 10, top - 2, 10, oh + 2, 1); beam(x1, top - 2, 10, oh + 2, 1);
    for (let i = 0; i < 11; i++) { P(x0 + i, top + 11 - i, s[2], 1, 5); P(x0 + i, top + 11 - i, s[4]); P(x1 - 1 - i, top + 11 - i, s[2], 1, 5); P(x1 - 1 - i, top + 11 - i, s[3]); }
    beam(x0 - 15, top - 11, ow + 30, 10, 0);
    for (const x of [x0 - 11, x1 - 1]) { P(x, top - 12, '#3c4048', 12, 12); P(x, top - 12, '#7d8490', 12, 1); P(x + 2, top - 9, '#a8b0bb', 2, 2); P(x + 8, top - 9, '#a8b0bb', 2, 2); P(x + 2, top - 4, '#a8b0bb', 2, 2); P(x + 8, top - 4, '#a8b0bb', 2, 2); }
    for (const x of [x0 - 6, x1 + 4]) { P(x, top + 8, '#8a909c', 1, 4); P(x - 3, top + 12, '#3c4048', 7, 2); P(x - 2, top + 14, '#ffb43c', 5, 6); P(x - 1, top + 15, '#fff2b8', 3, 4); P(x - 3, top + 20, '#3c4048', 7, 2); }
    for (const [x, y] of [[x0 - 14, H - 4], [x1 + 9, H - 5]]) { O(x + 2, y, 4, s[1]); P(x + 1, y - 5, '#2f8f98', 3, 6); P(x + 1, y - 6, '#8af0e8', 2, 4); }
  } else if (th === 'fort') {   // 뾰족 석조 아치 + 쇠 장식 · 보랏빛 횃불
    stoneRing(p, th, s, 11, 9);
    P(cx - 5, top - 15, s[0], 11, 14); P(cx - 4, top - 14, s[3], 9, 12); P(cx - 4, top - 14, s[4], 9, 1); P(cx - 2, top - 11, '#5a30a0', 5, 6); P(cx - 1, top - 10, '#c89cff', 3, 3);
    for (const x of [x0 - 7, x1 + 5]) { P(x - 2, H - 34, '#15151c', 6, 2); P(x, H - 32, '#6b4626', 2, 9); P(x - 1, H - 39, '#7a3ae0', 4, 5); P(x, H - 42, '#c08aff', 2, 7); P(x, H - 38, '#ffffff', 2, 3); }
  } else if (th === 'ice') {   // 얼음 결정 아치 + 고드름
    const cr = (x, y, h, w, lean) => { for (let j = 0; j < h; j++) { const k = j < w * 1.4 ? j / (w * 1.4) : 1, ww = Math.max(1, Math.round(w * k)), xx = x + lean * (1 - j / h) - ww / 2, yy = y - h + j; P(xx, yy, s[2], ww, 1); P(xx, yy, s[4], Math.max(1, ww * .28 | 0), 1); P(xx + ww * .3, yy, s[3], Math.max(1, ww * .25 | 0), 1); P(xx + ww * .78, yy, s[1], Math.max(1, ww * .24 | 0), 1); } };
    stoneRing(p, th, s, 8, 13);
    cr(x0 - 4, top + 12, 24, 7, -6); cr(cx - 11, top - 2, 14, 6, -3); cr(cx, top + 1, 20, 9, 0); cr(cx + 11, top - 2, 13, 6, 3); cr(x1 + 4, top + 12, 22, 7, 6);
    cr(x0 - 9, H, 30, 9, -4); cr(x0 - 2, H, 17, 7, 1); cr(x1 + 9, H, 26, 9, 4); cr(x1 + 3, H, 15, 7, -1);
    for (let i = 0; i < 9; i++) { const x = x0 + 3 + i * 4, d = Math.abs(x - cx), y = top + 19 - Math.sqrt(Math.max(0, 361 - d * d)), h = 5 + hash(i + 4) * 9 | 0; for (let j = 0; j < h; j++) P(x, y + j, j < 2 ? s[4] : s[3], j < h * .5 ? 2 : 1, 1); }
  } else if (th === 'lava') {   // 흑요석 엄니 + 갈라진 틈의 용암
    stoneRing(p, th, s, 10, 11);
    const fang = (x, y, h, w, lean) => { for (let j = 0; j < h; j++) { const ww = Math.max(1, Math.round(w * (j + 1) / h)), xx = x + lean * (1 - j / h) ** 2 - ww / 2; P(xx, y - h + j, s[2], ww, 1); P(xx, y - h + j, s[4]); P(xx + ww * .6, y - h + j, s[1], Math.max(1, ww * .4 | 0), 1); } };
    fang(x0 - 5, top + 13, 25, 10, -8); fang(x1 + 5, top + 13, 25, 10, 8); fang(cx - 8, top - 4, 12, 7, -3); fang(cx + 8, top - 4, 12, 7, 3); fang(cx, top - 3, 17, 9, 0); fang(x0 - 12, H, 20, 9, -3); fang(x1 + 12, H, 20, 9, 3);
    for (const [sx, d] of [[x0 - 6, 1], [x1 + 5, -1]]) { let x = sx, y = H - 1; for (let i = 0; i < 40; i++) { P(x - 1, y, '#a02408', 3, 1); P(x, y, i % 5 ? '#ff7a1c' : '#ffd84a'); y--; if (i % 4 === 0) x += (hash(i * 3 + sx) > .5 ? 1 : -1) * d; x = Math.max(sx - 2, Math.min(sx + 2, x)); } }
    O(cx, top - 6, 3, '#a02408'); O(cx, top - 6, 2, '#ff8a20'); P(cx, top - 7, '#fff2a0', 1, 2);
  } else if (th === 'temple') {   // 홈 파인 기둥 + 조개 지붕 · 산호
    for (const x of [x0 - 11, x1]) { for (let i = 0; i < 11; i++) P(x + i, top, i % 3 === 0 ? s[1] : i < 5 ? s[3] : s[2], 1, oh); P(x + 1, top, s[4], 1, oh); for (const [y, h] of [[top - 1, 5], [H - 6, 6]]) { P(x - 2, y, s[2], 15, h); P(x - 2, y, s[4], 15, 1); P(x - 2, y + h - 1, s[1], 15, 1); } for (let i = 0; i < 8; i++) P(x + hash(i + x) * 9, top + 6 + hash(i * 5 + x) * 48, '#3f7a4a', 2, 2); }
    P(x0 - 14, top - 9, s[2], ow + 28, 8); P(x0 - 14, top - 9, s[4], ow + 28, 1); P(x0 - 14, top - 2, s[1], ow + 28, 1);
    for (let i = 0; i < 9; i++) { P(x0 - 11 + i * 7, top - 7, s[1], 4, 1); P(x0 - 11 + i * 7, top - 7, s[1], 1, 4); P(x0 - 9 + i * 7, top - 4, s[1], 2, 1); }
    for (let j = 0; j < 11; j++) { const w = Math.round(Math.sqrt(1 - (j / 11) ** 2) * 14); for (let x = -w; x <= w; x++) P(cx + x, top - 10 - j, Math.abs(Math.round(x / Math.max(2, w) * 4 * 1.5)) % 2 ? s[2] : s[4]); }
    O(cx, top - 12, 2, '#2fb8c0'); P(cx - 1, top - 13, '#e8ffff', 2, 2);
    for (const [bx, c1, c2, d] of [[x0 - 13, '#c04a78', '#ff94b4', 1], [x1 + 12, '#d06a38', '#ffb06a', -1]]) { L(bx, H, bx, H - 16, c1, 2); L(bx, H - 6, bx + 5 * d, H - 13, c1, 2); L(bx, H - 9, bx - 3 * d, H - 15, c1, 2); P(bx, H - 17, c2, 2, 2); P(bx + 5 * d, H - 14, c2, 2, 2); P(bx - 3 * d, H - 16, c2, 2, 2); }
  } else {   // spire: 푸른 석조 첨두 + 구리 띠 · 피뢰침
    stoneRing(p, th, s, 10, 10);
    for (const x of [x0 - 10, x1 - 1]) for (const y of [H - 5, H - 40]) { P(x, y, '#7a4a28', 11, 4); P(x, y, '#e0a060', 11, 1); P(x + 5, y + 1, '#ffd8a0', 1, 2); }
    for (const [x, h] of [[x0 - 8, 30], [x1 + 7, 30], [cx, 15]]) { const b = x === cx ? top - 6 : top + 20; P(x, b - h, '#8a5530', 2, h); P(x, b - h, '#f0b878', 1, h); O(x, b - h, 2, '#5666d8'); P(x, b - h - 1, '#ffffff', 2, 2); }
    O(cx, top - 3, 4, '#7a4a28'); O(cx, top - 3, 3, '#27307a'); L(cx + 1, top - 6, cx - 1, top - 3, '#ffffff'); L(cx - 1, top - 3, cx + 1, top - 3, '#ffffff'); L(cx + 1, top - 3, cx - 1, top, '#a8bcff');
  }
  return doorOutline(c, s[0]);
}
// 닫힌 문짝
function doorLeaf(th) {
  const { W, H, ow, oh } = DR, c = dcv(W, H), g = c.getContext('2d'), { P, L, O } = dpen(g), s = DOOR_ST[th].st, cx = W / 2, top = H - oh, x0 = cx - ow / 2;
  P(x0, top, th === 'ice' ? '#24557c' : '#07090c', ow, oh);
  if (th === 'forest') {
    for (let k = 0; k < 7; k++) { const v = k % 2 ? ['#1e3a1a', '#3f6e2c', '#6da544'] : ['#2a1c10', '#5b3d22', '#8a6236']; let px = null; for (let i = 0; i <= 80; i++) { const u = i / 80, y = top + u * oh, x = cx + Math.sin(u * (4 + k * .9) + k * 1.7) * (ow / 2 + 1); P(x - 2, y, v[0], 5, 2); P(x - 1, y, v[1], 3, 1); P(x - 1, y, v[2]); if (i % 9 === k % 9) { P(x + 3, y - 1, '#e8dcb0', 2, 1); P(x + 5, y - 2, '#e8dcb0'); } } }
  } else if (th === 'mine') {
    for (let i = 0; i < 5; i++) { const x = x0 + i * 8, y = top + 2 + hash(i) * 5 | 0; P(x, y, s[2], 7, oh); P(x, y, s[4], 7, 1); P(x, y, s[3], 1, oh); P(x + 6, y, s[1], 1, oh); for (let k = 0; k < 4; k++) P(x + 2 + hash(i * 9 + k) * 3, y + hash(i * 5 + k) * 50, s[1], 1, 7); }
    for (const q of [[0, 1], [1, 0]]) { const a = top + 14, b = H - 10; for (let j = -3; j <= 3; j++) L(x0, (q[0] ? b : a) + j, x0 + ow, (q[1] ? b : a) + j, j === -3 ? s[4] : j === 3 ? s[0] : s[3]); }
    P(cx - 5, H - 39, '#3c4048', 11, 11); P(cx - 5, H - 39, '#a8b0bb', 11, 1); P(cx - 1, H - 36, '#ffce5a', 3, 5);
  } else if (th === 'fort') {
    for (let x = x0 + 2; x < x0 + ow; x += 7) { P(x, top, '#23242e', 4, oh - 3); P(x, top, '#7e8292', 1, oh - 3); P(x + 1, top, '#4c4f5d', 2, oh - 3); P(x + 1, H - 3, '#7e8292', 2, 3); }
    for (let y = top + 14; y < H - 4; y += 12) { P(x0, y, '#1b1c25', ow, 5); P(x0, y, '#8d91a0', ow, 1); P(x0, y + 1, '#565a69', ow, 2); for (let x = x0 + 3; x < x0 + ow; x += 7) P(x, y + 1, '#c0c4d2', 2, 2); }
  } else if (th === 'ice') {
    for (let y = top; y < H; y++) for (let x = x0; x < x0 + ow; x++) { const v = (x * .9 + y * .55 + Math.sin(y * .2) * 3) % 21, n = hash(x + y * 71); P(x, y, v < 3 ? '#c8f0fb' : v < 5 ? '#93d2ea' : n > .93 ? '#8fd0e8' : (x + y) % 2 && y > top + 34 ? '#4c93bd' : '#5ba6cc'); }
    for (const q of [[cx, H - 34, x0, H - 46], [cx, H - 34, x0 + ow, H - 41], [cx, H - 34, cx - 8, H], [cx, H - 34, cx + 12, H - 8], [cx, H - 34, cx + 4, top]]) { L(q[0], q[1], q[2], q[3], '#255d86'); L(q[0] + 1, q[1], q[2] + 1, q[3], '#e6fbff'); }
    P(x0, H - 4, '#f2fdff', ow, 4);
  } else if (th === 'lava') {
    for (let y = top; y < H; y++) for (let x = x0; x < x0 + ow; x++) { const n = hash(x * 5 + y * 31); P(x, y, n > .9 ? s[3] : n < .12 ? s[1] : s[2]); }
    P(cx - 1, top, '#0a0608', 2, oh); O(cx, H - 32, 10, s[0]); O(cx, H - 32, 9, '#4a2018'); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; P(cx + Math.cos(a) * 7, H - 32 + Math.sin(a) * 7, '#ff6a18', 2, 2); }
    L(cx - 3, H - 28, cx, H - 37, '#ffb52e'); L(cx + 3, H - 28, cx, H - 37, '#ffb52e'); L(cx - 3, H - 28, cx + 3, H - 28, '#ffb52e');
    for (const y of [top + 14, H - 9]) for (let x = x0; x < x0 + ow; x += 5) { P(x, y, '#15151a', 5, 5); P(x, y + 1, '#8b8490', 4, 1); P(x, y + 3, '#5c5660', 4, 1); P(x, y + 1, '#8b8490', 1, 3); }
  } else if (th === 'temple') {
    P(x0, top, s[2], ow, oh); P(x0 + 2, top + 2, s[4], ow - 4, 1); P(x0 + 2, top + 2, s[3], 1, oh - 4); P(x0 + ow - 3, top + 2, s[1], 1, oh - 4); P(x0 + 2, H - 3, s[1], ow - 4, 1); P(cx - 1, top + 3, s[0], 2, oh - 5);
    for (let i = 0; i < 70; i++) P(x0 + hash(i) * ow, top + hash(i + 200) * oh, hash(i + 9) > .5 ? s[1] : '#6d9c8c');
    for (let r = 13; r > 3; r -= 4) for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283; P(cx + Math.cos(a) * r, H - 35 + Math.sin(a) * r, r % 8 === 5 ? s[4] : s[1]); }
    O(cx, H - 35, 3, '#0a6474'); O(cx, H - 35, 2, '#2fb8c0'); P(cx - 1, H - 36, '#e8ffff', 2, 1);
    for (let k = 0; k < 2; k++) for (let x = 3; x < ow - 3; x++) { const y = H - 11 + k * 5 + Math.sin(x * .8) * 1.6; P(x0 + x, y, s[4]); P(x0 + x, y + 1, s[1]); }
  } else {
    P(x0, top, '#2c3a55', ow, oh); for (let x = x0; x < x0 + ow; x += 9) { P(x, top, '#46587c', 1, oh); P(x + 8, top, '#182238', 1, oh); }
    for (const y of [top + 20, H - 12]) { P(x0, y, '#7a4a28', ow, 5); P(x0, y, '#e0a060', ow, 1); for (let x = x0 + 4; x < x0 + ow; x += 9) P(x, y + 2, '#ffd8a0', 2, 2); }
    O(cx, H - 27, 9, '#7a4a28'); O(cx, H - 27, 7, '#141c3a'); for (const q of [[2, -6, -3, 0], [-3, 0, 2, 0], [2, 0, -2, 6]]) { L(cx + q[0], H - 27 + q[1], cx + q[2], H - 27 + q[3], '#a8bcff', 2); }
  }
  g.globalCompositeOperation = 'destination-in'; const m = dcv(W, H), mp = dpen(m.getContext('2d')); doorMask(th, (x, y) => mp.P(x, y, '#000')); g.drawImage(m, 0, 0);
  g.globalCompositeOperation = 'source-over'; doorMask(th, (x, y) => { if (!doorIn(th, x, y, -2)) P(x, y, 'rgba(0,0,0,.45)'); });
  return c;
}
// 열린 안쪽: 던전마다 다른 움직임 (8장 되풀이) · 밝기 v를 5단계 색으로, 사이는 점묘
function doorGlow(th, boss, f, D = DR) {
  const { W, H, oh, ow } = D, N = DR.N, c = dcv(W, H), { P } = dpen(c.getContext('2d')), R = boss ? BOSS_RAMP : DOOR_ST[th].ramp, cx = D.cx || W / 2, cy = H - oh * .46, ph = f / N * 6.283;
  doorMask(th, (x, y) => {
    const dx = (x + .5 - cx) / (ow / 2), dy = (y - cy) / (oh / 2), d = Math.hypot(dx, dy), a = Math.atan2(dy, dx); let v;
    if (th === 'forest') v = 4.1 - d * 3.5 + Math.sin(a * 7 + Math.sin(d * 5) + ph) * .35;                                      // 나뭇잎 사이 햇살
    else if (th === 'mine') { const y0 = H - oh * .62, q = Math.max(Math.abs(dx) * .8, Math.abs(y - y0) / 34); v = 4.4 - q * 4.2 + ([.34, .62, .9].some(k => Math.abs(q - k) < .035) ? -1.2 : 0) + Math.sin(ph) * .15; } // 멀리 등불이 보이는 갱도
    else if (th === 'fort') v = 3.9 - d * 3.1 + Math.sin(a * 2 - d * 8 + ph) * .7;                                                   // 보랏빛 소용돌이
    else if (th === 'ice') v = 3.2 - Math.abs(dx) * 2 + Math.sin(x * .55 + Math.sin(y * .12 + ph) * 2) * .9 - dy * .3;                // 오로라 장막
    else if (th === 'lava') v = 1.9 + dy * 1.5 - Math.abs(dx) * .9 + Math.sin(x * .5 + Math.sin(y * .22 + ph) * 1.6) * .8 + Math.sin(y * .3 + ph + x * .2) * .6; // 치솟는 불길
    else if (th === 'temple') v = 2.6 - Math.abs(dx) * 1.1 - dy * .4 + Math.sin(y * .5 - ph + Math.sin(x * .35) * 1.6) * .95;          // 흘러내리는 물 장막
    else v = 3 - d * 2.3 + Math.sin(a * 3 + d * 6 - ph) * .8;                                                                        // 폭풍 구름
    const t = Math.max(0, Math.min(4, v)), lo = Math.floor(t), up = t - lo > ((x + y) % 2 ? .66 : .33); P(x, y, R[Math.min(4, lo + (up ? 1 : 0))]);
  }, D);
  const p = dpen(c.getContext('2d'));
  if (th === 'mine') for (const sg of [-1, 1]) { p.L(cx + sg * 2, H - oh * .5, cx + sg * 12, H - 1, '#1a1210', 2); p.L(cx + sg * 2, H - oh * .5, cx + sg * 12, H - 1, '#c8ccd4'); }
  if (th === 'mine') for (const [y, w] of [[H - 25, 8], [H - 19, 12], [H - 12, 18], [H - 4, 25]]) p.P(cx - w / 2, y, '#4a2a14', w, 2);
  if (th === 'spire' && f % 4 < 2) { let x = cx + (f < 4 ? -5 : 5), y = H - oh + 8; while (y < H - 6) { const nx = x + (hash(y + f) - .5) * 12, ny = y + 7; p.L(x, y, nx, ny, '#ffffff', 2); x = Math.max(cx - 13, Math.min(cx + 13, nx)); y = ny; } }
  if (th === 'forest') for (let i = 0; i < 7; i++) p.P(cx - 13 + hash(i) * 26 + Math.sin(ph + i) * 2, H - 8 - hash(i + 20) * 40 + Math.cos(ph + i * 2) * 2, '#ffffd8', 2, 2);
  if (D.im) { const g = c.getContext('2d'); g.globalCompositeOperation = 'destination-in'; g.drawImage(doorTile(D, th, 2), 0, 0); }   // 그림 문: 구멍 모양대로 오려요
  return c;
}
// 아래 문: 바닥에 뚫린 계단 입구 (위 좁고 아래 넓은 사다리꼴) — 하단 메뉴에 안 잘리게 메뉴 위로 올려 둬요
function doorHatch(th, boss, open) {
  const { HW, HH } = DR, c = dcv(HW, HH), g = c.getContext('2d'), { P, O } = dpen(g), S = DOOR_ST[th], s = S.st, R = boss ? BOSS_RAMP : S.ramp, cx = HW / 2;
  const hw = y => 31 + y * .5, T = 6;
  for (let y = 1; y < HH; y++) { const w = hw(y); for (let x = -Math.ceil(w); x < w; x++) {
    const side = w - Math.abs(x + .5), inside = y >= T && side > T + 1;
    if (!inside) { const u = y < T ? (x + 200) / 11 : (y + (x < 0 ? 0 : 40)) / 7, fr = u - Math.floor(u), n = hash(x * 3 + y * 19), b = hash(Math.floor(u) * 5); let k = 2 + (b > .6 ? 1 : 0) + (y < 3 ? 1 : 0) - (x > 0 && y >= T ? 1 : 0) + (n > .93 ? -1 : 0); if (th === 'mine' || th === 'forest') k = (th === 'mine' ? (y < T ? y : side) : y + Math.sin(x * .4) * 2) % 3 < 1 ? 1 : k; P(cx + x, y, fr < .1 && th !== 'forest' ? s[0] : s[Math.max(1, Math.min(4, k))]); continue; }
    if (open) { const st = Math.floor((y - T) / 5), r = (y - T) % 5, ed = side < T + 3; P(cx + x, y, ed ? R[0] : r === 0 ? R[Math.min(4, st + 2)] : r === 4 ? R[0] : R[Math.min(3, st + ((x + y) % 2 && r > 2 ? 0 : 1))]); }
    else { const bar = th === 'fort' || th === 'spire' ? ((x + 200) % 8 < 3 || (y - T) % 9 < 2) : th === 'mine' || th === 'forest' ? (x + 200) % 9 > 0 : true; P(cx + x, y, y === T ? s[0] : bar ? ((x + 200) % 8 === 0 || (y - T) % 9 === 0 ? s[3] : hash(x + y * 9) > .9 ? s[1] : s[2]) : '#07090c'); }
  } }
  if (th === 'ice') for (let i = 0; i < 16; i++) { const x = cx - 34 + i * 4.4; P(x, 0, '#ffffff', 4, 2 + hash(i) * 3 | 0); }
  if (th === 'lava') for (let y = 2; y < HH; y++) for (const sg of [-1, 1]) P(cx + sg * (hw(y) - 3) + Math.round(Math.sin(y) * .8), y, y % 4 ? '#ff7a1c' : '#ffd84a');
  if (th === 'forest') for (let i = 0; i < 18; i++) { const sg = i % 2 ? 1 : -1, y = 1 + hash(i) * 20, x = i < 8 ? cx - 30 + i * 8 : cx + sg * (hw(y) - 3); P(x - 2, y, '#1f4a22', 5, 2); P(x - 1, y - 1, '#4f9a3a', 4, 1); P(x, y - 1, '#93d058'); }
  if (th === 'temple') for (const sg of [-1, 1]) { O(cx + sg * 32, 5, 3, '#c04a78'); P(cx + sg * 32 - 1, 3, '#ff94b4', 2, 2); }
  if (th === 'spire') for (const sg of [-1, 1]) { O(cx + sg * 33, 4, 3, '#7a4a28'); P(cx + sg * 33 - 1, 2, '#ffd8a0', 2, 2); }
  return doorOutline(c, s[0]);
}
const doorArt = (key, make) => DR.c[key] || (DR.c[key] = make());
// 문이 열리는 순간 (0 닫힘 → 1 열림): 방을 비우면 0.6초 동안, 이미 비운 방에 들어오면 바로 열려 있어요
function doorOpenK(r, t) { if (!r.cleared) { r._shut = true; return 0; } if (!r._shut) return 1; if (r._ot == null) r._ot = t; return Math.min(1, (t - r._ot) / .6); }
const doorBlit = (im, lx, ly) => { ctx.imageSmoothingEnabled = false; ctx.drawImage(im, Math.round(lx * SC) / SC, Math.round(ly * SC) / SC, im.width / SC, im.height / SC); };
function doorHalo(x, y, rx, ry, col, a) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(1, ry / rx); const g = ctx.createRadialGradient(0, 0, 4, 0, 0, rx); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(-rx, -rx, rx * 2, rx * 2); ctx.restore(); }
const doorTile = (d, th, i) => doorArt('p' + th + i, () => { const c = dcv(d.W, d.H); c.getContext('2d').drawImage(d.im, -i * d.W, 0); return c; });
function drawGate(x, base, k, boss, t) {
  const th = doorTheme(), S = DOOR_ST[th], pic = doorPic(th), D = pic || DR, w = D.W / SC, h = D.H / SC, lx = x - (D.cx || D.W / 2) / SC, ly = base - h; if (x < -w || x > W + w) return;
  const ramp = boss ? BOSS_RAMP : S.ramp;
  if (k > 0) doorBlit(doorArt(`g${th}${+!!boss}${Math.floor(t * 9) % DR.N}${pic ? 'p' : ''}`, () => doorGlow(th, boss, Math.floor(t * 9) % DR.N, D)), lx, ly);
  if (k < 1) {
    const leaf = pic ? doorTile(pic, th, 1) : doorArt('l' + th, () => doorLeaf(th));
    ctx.save(); ctx.beginPath(); ctx.rect(x - D.ow / 2 / SC - 6, base - D.oh / SC - 6, D.ow / SC + 12, D.oh / SC + 6); ctx.clip();
    if (pic) { ctx.globalAlpha = k > 0 ? 0 : 1; doorBlit(doorTile(pic, th, 2), lx, ly); ctx.globalAlpha = 1; if (k === 0) doorBlit(leaf, lx, ly + 3); }   // 문짝 밑 틈: 2도트 내린 문짝을 한 번 더 깔아 바닥까지 닿게
    if (S.open === 'melt') { ctx.globalAlpha = 1 - k; doorBlit(leaf, lx, ly); } else doorBlit(leaf, lx, ly + (S.open === 'up' ? -1 : 1) * k * k * D.oh / SC);
    ctx.restore();
  }
  doorBlit(pic ? doorTile(pic, th, 0) : doorArt('f' + th, () => doorFrame(th)), lx, ly);
  if (boss) { const y = base - D.oh / SC - 9; circ(x, y, 13, '#1a0508'); circ(x, y - 1, 10, '#e9e2cf'); ctx.fillStyle = '#e9e2cf'; ctx.fillRect(x - 6, y + 6, 12, 6); ctx.fillStyle = '#d02418'; ctx.fillRect(x - 6, y - 3, 4.5, 5); ctx.fillRect(x + 1.5, y - 3, 4.5, 5); ctx.fillStyle = '#1a0508'; ctx.fillRect(x - 3, y + 8, 1.5, 4); ctx.fillRect(x + 1.5, y + 8, 1.5, 4); }
  if (k > 0) doorHalo(x, base - 44, 74, 70, ramp[2], (.32 + .08 * Math.sin(t * 3)) * k);
}
function drawHatch(x, k, boss, t) {
  const th = doorTheme(), w = DR.HW / SC, ly = 470 - DR.HH / SC; if (x < -w || x > W + w) return;
  const S = DOOR_ST[th], ramp = boss ? BOSS_RAMP : S.ramp;
  doorBlit(doorArt(`h${th}${+!!boss}${+(k > .5)}`, () => doorHatch(th, boss, k > .5)), x - w / 2, ly);
  if (k > .5) doorHalo(x, 456, 80, 30, ramp[2], .3 + .1 * Math.sin(t * 3));
}
function drawDoors(cam, t) {
  const r = G.room, d0 = doorsOf(r), open = r.cleared, bob = Math.round(Math.sin(t * 5) * 4), k = doorOpenK(r, t);
  // 보스방 문은 한 번 들어가 본 뒤에야 붉게 보여요 (어느 방이 보스방인지 모르게)
  const d = {}; for (const i in d0) d[i] = d0[i] && { boss: d0[i].boss && d0[i].visited };
  const hint = (x, y, dir) => {   // 노란 화살표: 짙은 테두리를 둘러 얼음 · 용암 위에서도 또렷하게
    if (!open) return;
    ctx.save(); ctx.translate(x, y); ctx.rotate(dir); ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = '#1a1006'; ctx.fillStyle = Math.sin(t * 6) > 0 ? '#ffe9a8' : '#ffc94a';
    ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-6, -10); ctx.lineTo(-6, 10); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore();
  };
  const edge = (x, y) => { if (!open || (x > -10 && x < W + 10)) return; const left = x < 0; hint(left ? 26 + bob : W - 26 - bob, y, left ? Math.PI : 0); };
  if (d.L) edge(34 - cam, DOOR_Y - 60); if (d.R) edge(RW - 34 - cam, DOOR_Y - 60); if (d.U) edge(RW / 2 - cam, CFG.floorTop - 40); if (d.D) edge(RW / 2 - cam, CFG.floorBot - 30);
  const pw = doorPic(doorTheme()), sx = pw ? 60 : 46, up = pw ? 12 : 0;   // 그림 문은 더 넓어서 옆문을 조금 안쪽에
  if (d.U) { const x = RW / 2 - cam; drawGate(x, CFG.floorTop + 2, k, d.U.boss, t); hint(x, CFG.floorTop - 142 - up + bob, -Math.PI / 2); }
  if (d.L) { const x = sx - cam; drawGate(x, DOOR_Y + 22, k, d.L.boss, t); hint(x + bob, DOOR_Y - 122 - up, Math.PI); }
  if (d.R) { const x = RW - sx - cam; drawGate(x, DOOR_Y + 22, k, d.R.boss, t); hint(x - bob, DOOR_Y - 122 - up, 0); }
  if (d.D) { const x = RW / 2 - cam; drawHatch(x, k, d.D.boss, t); hint(x, 414 - bob, Math.PI / 2); }
}
