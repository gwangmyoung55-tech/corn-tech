// 던전 브레이커 — 캔버스 · 도트 스프라이트 · 캐릭터 3종
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요.
/* ───────── 캔버스: 게임 세계는 640×360 도트 해상도로 그린 뒤 화면 크기로 키운다 ───────── */
const cv = document.getElementById('game'), box = document.getElementById('box'), mctx = cv.getContext('2d');
let ctx = mctx;
const SC = 2 / 3, LW = 640, LH = 360;            // 논리 좌표 960×540 → 도트 640×360
const wcv = document.createElement('canvas'); wcv.width = LW; wcv.height = LH;
const wctx = wcv.getContext('2d');
let DPR = 1, KX = 1, SHX = 0, SHY = 0;
function fit() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  const cw = Math.min(innerWidth, innerHeight * 16 / 9), ch = cw * 9 / 16;
  box.style.width = cw + 'px'; box.style.height = ch + 'px';
  cv.width = Math.round(cw * DPR); cv.height = Math.round(ch * DPR); KX = cv.width / W;
}
fit(); addEventListener('resize', fit); document.addEventListener('fullscreenchange', fit);
const FONT = '"Galmuri11","Galmuri14",sans-serif';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, rand = (a, b) => a + Math.random() * (b - a), lerp = (a, b, t) => a + (b - a) * t;
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
let FLASH = false, PALREC = null;
const C = c => { const v = FLASH ? '#ffffff' : c; if (PALREC) PALREC.add(v); return v; };
function circ(x, y, r, c) { ctx.fillStyle = C(c); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
function limb(x, y, a, len, c, w) { ctx.strokeStyle = C(c); ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(a) * len, y + Math.cos(a) * len); ctx.stroke(); }
function seg(x1, y1, x2, y2, c, w) { ctx.strokeStyle = C(c); ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
function rr(x, y, w, h, r, c) { ctx.fillStyle = C(c); ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); ctx.fill(); }
function ell(x, y, rx, ry, c) { ctx.fillStyle = C(c); ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); }
function poly(c, pts) { ctx.fillStyle = C(c); ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); ctx.fill(); }

/* ───────── 도트 스프라이트: 그린 뒤 색 줄이기 → 위쪽 하이라이트 → 색 있는 외곽선 ───────── */
const SPR = {
  s: { w: 132, h: 116, ox: 66, oy: 98 },
  b: { w: 240, h: 200, ox: 120, oy: 166 }
};
for (const k in SPR) { const o = SPR[k]; o.cv = document.createElement('canvas'); o.cv.width = o.w; o.cv.height = o.h; o.ctx = o.cv.getContext('2d', { willReadFrequently: true }); o.mask = new Uint8Array(o.w * o.h); }
const PALS = {}, rgbCache = new Map(), pctx = document.createElement('canvas').getContext('2d');
function toRGB(c) {
  let v = rgbCache.get(c);
  if (v === undefined) {
    pctx.fillStyle = '#000'; pctx.fillStyle = c; const s = pctx.fillStyle;
    if (s[0] === '#') v = parseInt(s.slice(1), 16);
    else { const m = s.match(/[\d.]+/g); v = m && m.length > 3 && +m[3] < .9 ? -1 : (+m[0] << 16) | (+m[1] << 8) | +m[2]; }
    rgbCache.set(c, v);
  }
  return v;
}
function palette(key) {
  const P = PALS[key] || (PALS[key] = { set: new Set(), arr: [], q: new Map(), n: -1 });
  if (P.set.size !== P.n) { P.n = P.set.size; P.arr = [...P.set].map(toRGB).filter(v => v >= 0); P.q.clear(); }
  return P;
}
function nearest(arr, r, g, b) {
  let best = arr[0] || 0, bd = 1e9;
  for (const v of arr) { const dr = (v >> 16) - r, dg = ((v >> 8) & 255) - g, db = (v & 255) - b, d = dr * dr * 3 + dg * dg * 4 + db * db * 2; if (d < bd) { bd = d; best = v; } }
  return best;
}
function processSprite(o, P) {
  const { w, h, mask } = o, img = o.ctx.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0, n = w * h; i < n; i++) {
    const k = i * 4;
    if (d[k + 3] >= 110) {
      mask[i] = 1;
      const rgb = (d[k] << 16) | (d[k + 1] << 8) | d[k + 2];
      let q = P.q.get(rgb); if (q === undefined) { q = nearest(P.arr, d[k], d[k + 1], d[k + 2]); P.q.set(rgb, q); }
      d[k] = q >> 16; d[k + 1] = (q >> 8) & 255; d[k + 2] = q & 255; d[k + 3] = 255;
    } else { mask[i] = 0; d[k + 3] = 0; }
  }
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x, k = i * 4;
    if (mask[i]) {
      if (!mask[i - w]) { d[k] += (255 - d[k]) * .22; d[k + 1] += (255 - d[k + 1]) * .22; d[k + 2] += (255 - d[k + 2]) * .2; }
      else if (!mask[i + w] && y < h - 2) { d[k] *= .82; d[k + 1] *= .82; d[k + 2] *= .86; }
    } else {
      const j = mask[i - 1] ? i - 1 : mask[i + 1] ? i + 1 : mask[i - w] ? i - w : mask[i + w] ? i + w : -1;
      if (j >= 0) { const s = j * 4; d[k] = d[s] * .28 + 18 * .72; d[k + 1] = d[s + 1] * .22 + 10 * .78; d[k + 2] = d[s + 2] * .28 + 22 * .72; d[k + 3] = 255; }
    }
  }
  o.ctx.putImageData(img, 0, 0);
}
// x, y = 논리 좌표의 발 위치. draw()는 발을 원점으로 한 몸 좌표계에서 그린다.
function sprite(key, x, y, alpha, draw, ghosts) {
  const o = ETYPES[key] && ETYPES[key].boss ? SPR.b : SPR.s, P = palette(key);
  o.ctx.setTransform(1, 0, 0, 1, 0, 0); o.ctx.clearRect(0, 0, o.w, o.h);
  o.ctx.setTransform(SC, 0, 0, SC, o.ox, o.oy);
  ctx = o.ctx; PALREC = P.set; draw(); PALREC = null; FLASH = false; ctx = wctx;
  palette(key); processSprite(o, P);
  const ax = Math.round(x * SC) - o.ox + SHX, ay = Math.round(y * SC) - o.oy + SHY;
  wctx.save(); wctx.setTransform(1, 0, 0, 1, 0, 0);
  if (ghosts) for (const g of ghosts) { wctx.globalAlpha = alpha * g.a; wctx.drawImage(o.cv, ax + Math.round(g.dx * SC), ay); }
  wctx.globalAlpha = alpha; wctx.drawImage(o.cv, ax, ay); wctx.restore();
}

/* ───────── 캐릭터 3종: 스프라이트 시트 (img/아이디.png) + 프레임 표 ─────────
   SHEETS[캐릭터][동작][칸] = [x, y, 너비, 높이, 발 기준점 x, 발 기준점 y]
   단위는 도트 화면 픽셀(640×360), 그림은 모두 오른쪽을 본다. 왼쪽은 좌우 반전. */
// 적 그림 시트 (img/e_아이디.png) — 주인공과 같은 형식
for (const k in ESHEETS) SHEETS['e_' + k] = ESHEETS[k];
const IMGS = {}, WHITES = {};
for (const id in SHEETS) {
  const im = new Image();
  im.onload = () => {
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    WHITES[id] = c;
  };
  im.src = `img/${id}.png`; IMGS[id] = im;
}
const imgReady = id => IMGS[id].complete && IMGS[id].naturalWidth > 0;
// 이펙트 시트: FXS[이름][칸] = [x, y, 너비, 높이, 기준점 x, 기준점 y] (도트 픽셀)
IMGS.fx = new Image(); IMGS.fx.src = 'img/fx.png';
IMGS.efx = new Image(); IMGS.efx.src = 'img/efx.png';
// 이펙트 한 칸을 게임 좌표 (x, y)에 그린다. o: { face, rot, sx, sy, alpha, add, ay }
function drawFx(name, i, x, y, o = {}) {
  const ef = name.startsWith('e_'), SH = ef ? EFXS : FXS, fr = SH[name] && SH[name][i]; if (!fr || !imgReady(ef ? 'efx' : 'fx')) return;
  const [sx, sy, w, h, ax, ay] = fr;
  ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot);
  ctx.scale((o.face || 1) * (o.sx || 1) / SC, (o.sy || o.sx || 1) / SC);
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.add) ctx.globalCompositeOperation = 'lighter';
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(ef ? IMGS.efx : IMGS.fx, sx, sy, w, h, -ax, o.ay != null ? -o.ay : -ay, w, h);
  ctx.restore();
}
// 프레임 목록 만들기: all('aren','atk1') = 그 줄 전체, fr('atk2', 0, 1, [2, -1]) = 고른 칸 ([칸, -1]은 좌우 뒤집기)
const all = (id, row) => SHEETS[id][row].map((_, i) => [row, i]);
const fr = (row, ...ids) => ids.map(i => Array.isArray(i) ? [row, ...i] : [row, i]);
/* 기술 표 — 시간 단위는 '프레임'(그림 번호, 1부터)
   frames 그림 순서 · fps 재생 속도 · hits ★타격 프레임 · shoot 화살 쏘는 프레임 · go [시작, 끝, 거리] 그 프레임 동안 앞으로 이동(음수 = 뒤로)
   inv [시작, 끝] 무적 · cancelF 다음 타로 넘어갈 수 있는 프레임 · range 앞뒤 판정 거리 · 거리 단위는 게임 좌표(960×540) */
const CHARS = {
  aren: {
    name: '아렌', job: '검사', color: '#e0524a', desc: '균형형 근접 · 베기, 찌르기, 띄우기를 고르게',
    stats: { hp: 320, mp: 120, speed: 220 },
    moves: {
      atk1: { label: '평타 1타', frames: all('aren', 'atk1'), fps: 16, hits: [3], cancelF: 3, next: 'atk2', dmg: 12, kb: 110, stun: .32, stop: .05, range: [0, 84], arc: { r: 76, a0: -1.3, a1: 1.0 } },
      atk2: { label: '평타 2타', frames: all('aren', 'atk2'), fps: 16, hits: [3], cancelF: 3, next: 'atk3', dmg: 14, kb: 130, stun: .34, stop: .055, shake: 1, range: [0, 86], arc: { r: 78, a0: -1.7, a1: 1.1 } },
      atk3: { label: '평타 3타 · 찌르기', frames: all('aren', 'atk3'), fps: 14, hits: [4], go: [2, 4, 40], dmg: 22, kb: 320, lift: 400, stun: .5, stop: .09, shake: 5, heavy: true, range: [0, 108], arc: { r: 96, a0: -.22, a1: .22 } },
      air: { label: '공중 베기', frames: all('aren', 'jumpatk'), fps: 12, hits: [3], air: true, zr: [-100, 60], dmg: 13, kb: 80, stun: .4, stop: .05, shake: 1, range: [-8, 82], arc: { r: 76, a0: -1.0, a1: 1.5 } },
      runatk: { label: '달리기 공격', frames: all('aren', 'dashatk'), fps: 14, hits: [3], go: [1, 3, 110], dmg: 20, kb: 330, stun: .45, stop: .07, shake: 3, heavy: true, range: [0, 100], arc: { r: 90, a0: -.3, a1: .3 } },
      s1: { skill: true, name: '돌진베기', icon: 'dash', cd: 5, mp: 15, frames: all('aren', 's1'), fps: 14, hits: [5], go: [2, 5, 180], ghost: true, dmg: 34, kb: 300, lift: 240, stun: .5, stop: .08, shake: 5, range: [-90, 96], arc: { r: 90, a0: -.5, a1: .7 } },
      s2: { skill: true, name: '구르기', icon: 'roll', cd: 2.5, mp: 5, frames: all('aren', 's2'), fps: 14, inv: [2, 5], go: [2, 5, 120] },
      s3: { skill: true, name: '올려베기', icon: 'rise', cd: 3, mp: 10, frames: all('aren', 's3'), fps: 14, hits: [3], dmg: 28, kb: 50, lift: 860, stun: .6, stop: .09, shake: 4, range: [-5, 92], arc: { r: 84, a0: 1.5, a1: -1.8 } },
      s4: { skill: true, name: '회전베기', icon: 'spin', cd: 8, mp: 25, frames: all('aren', 's4'), fps: 14, hits: [3, 5, 7], dmg: 16, kb: 60, stun: .4, stop: .05, shake: 2, range: [-95, 95], depthTol: 46, ring: true }
    }
  },
  mujin: {
    name: '무진', job: '도객', color: '#b48cff', desc: '속도형 근접 · 칼집에서 뽑아 베는 발도술',
    stats: { hp: 280, mp: 130, speed: 236 },
    moves: {
      atk1: { label: '평타 1타', frames: all('mujin', 'atk1'), fps: 16, hits: [3], cancelF: 3, next: 'atk2', dmg: 11, kb: 100, stun: .3, stop: .045, range: [0, 86], arc: { r: 78, a0: 1.2, a1: -1.4 } },
      atk2: { label: '평타 2타', frames: all('mujin', 'atk2'), fps: 16, hits: [3], cancelF: 3, next: 'atk3', dmg: 12, kb: 120, stun: .32, stop: .05, shake: 1, range: [0, 88], arc: { r: 78, a0: -1.5, a1: 1.2 } },
      atk3: { label: '평타 3타 · 휘두르기', frames: all('mujin', 'atk3'), fps: 14, hits: [4], go: [2, 3, 40], dmg: 21, kb: 300, lift: 320, stun: .5, stop: .09, shake: 5, heavy: true, range: [-10, 110], arc: { r: 96, a0: -.7, a1: .6 } },
      air: { label: '공중 베기', frames: all('mujin', 'jumpatk'), fps: 12, hits: [2], air: true, zr: [-100, 60], dmg: 12, kb: 80, stun: .4, stop: .05, shake: 1, range: [-8, 84], arc: { r: 76, a0: -1.0, a1: 1.5 } },
      runatk: { label: '달리기 공격', frames: all('mujin', 'dashatk'), fps: 15, hits: [4], go: [1, 3, 120], dmg: 19, kb: 320, stun: .45, stop: .07, shake: 3, heavy: true, range: [0, 104], arc: { r: 92, a0: .8, a1: -.6 } },
      s1: { skill: true, name: '순보', icon: 'dash', cd: 4, mp: 10, frames: all('mujin', 's1'), fps: 14, inv: [2, 5], go: [2, 4, 240], ghost: true },
      s2: { skill: true, name: '흘려베기', icon: 'parry', cd: 5, mp: 10, frames: all('mujin', 's2'), fps: 12, inv: [1, 4], parry: true, hits: [5], dmg: 30, kb: 260, lift: 200, stun: .6, stop: .1, shake: 4, range: [-10, 100], arc: { r: 86, a0: -1.2, a1: 1.0 } },
      s3: { skill: true, name: '발도일섬', icon: 'iaido', cd: 6, mp: 20, frames: all('mujin', 's3'), fps: 14, hits: [5], go: [4, 5, 150], dmg: 62, kb: 360, stun: .7, stop: .14, shake: 7, heavy: true, range: [-160, 140], flashLine: true, snd: 'flash' },
      s4: { skill: true, name: '난무', icon: 'flurry', cd: 10, mp: 30, frames: all('mujin', 's4'), fps: 14, hits: [3, 5, 7, 9], dmg: 16, kb: 40, stun: .45, stop: .05, shake: 2, range: [-20, 112], depthTol: 40, xslash: true, final: { lift: 520, kb: 260, shake: 6, stop: .1 } }
    }
  },
  serin: {
    name: '세린', job: '궁수', color: '#5ba86b', desc: '기동형 원거리 · 빠지며 쏘고 미끄러지며 거리를 벌린다',
    stats: { hp: 260, mp: 140, speed: 232 },
    moves: {
      atk1: { label: '평타 1타 · 속사', frames: all('serin', 'atk1'), fps: 16, shoot: [4], cancelF: 4, next: 'atk2', dmg: 9, kb: 80, stun: .28, stop: .03, arrow: { speed: 900, life: .6 } },
      atk2: { label: '평타 2타 · 속사', frames: all('serin', 'atk2'), fps: 16, shoot: [4], cancelF: 4, next: 'atk3', dmg: 10, kb: 90, stun: .3, stop: .03, arrow: { speed: 900, life: .6 } },
      atk3: { label: '평타 3타 · 강사', frames: all('serin', 'atk3'), fps: 14, shoot: [5], dmg: 22, kb: 300, lift: 300, stun: .5, stop: .07, shake: 3, heavy: true, arrow: { speed: 1000, life: .7, pierce: true, big: true } },
      air: { label: '공중 사격', frames: all('serin', 'jumpatk'), fps: 12, shoot: [2], air: true, dmg: 9, kb: 80, stun: .3, stop: .03, arrow: { speed: 900, life: .5 } },
      runatk: { label: '달리며 쏘기', frames: all('serin', 'dashatk'), fps: 14, shoot: [5], go: [1, 4, 150], dmg: 14, kb: 200, stun: .4, stop: .05, shake: 1, arrow: { speed: 950, life: .6 } },
      s1: { skill: true, name: '슬라이딩', icon: 'slide', cd: 3, mp: 5, frames: all('serin', 's1'), fps: 14, inv: [2, 4], go: [2, 4, 195], ghost: true },
      s2: { skill: true, name: '백덤블링 샷', icon: 'flip', cd: 5, mp: 10, frames: all('serin', 's2'), fps: 14, inv: [2, 6], go: [2, 6, -150], shoot: [5], dmg: 25, kb: 220, lift: 200, stun: .5, stop: .06, shake: 2, arrow: { speed: 950, life: .6 } },
      s3: { skill: true, name: '차지샷', icon: 'charge', cd: 6, mp: 20, frames: all('serin', 's3'), fps: 14, charge: { loop: [3, 5], max: 1.2 }, shoot: [6], dmg: 30, kb: 340, lift: 260, stun: .6, stop: .08, shake: 3, heavy: true, arrow: { speed: 1100, life: .9, pierce: true, big: true } },
      s4: { skill: true, name: '화살비', icon: 'rain', cd: 10, mp: 30, frames: all('serin', 's4'), fps: 12, rain: [5], rainArea: { count: 18, from: 70, to: 400, dur: 1.0 }, dmg: 13, kb: 40, stun: .35, stop: .02, pierceGuard: true }
    }
  }
};
const ORDER = ['aren', 'mujin', 'serin'];
// 4단계 · 찍기: 쓰러진 적만 맞는 내려찍기 (↓ + Z). 그림이 오기 전까지는 공중 공격 그림을 쓴다
for (const id of ORDER) CHARS[id].moves.stomp = { label: '찍기', frames: SHEETS[id].stomp ? all(id, 'stomp') : CHARS[id].moves.air.frames, fps: 12, hits: [3], hop: 300, downOnly: true, dmg: 22, kb: 30, stun: .3, stop: .08, shake: 4, heavy: true, range: [-14, 96], zr: [-260, 40], depthTol: 34 };
// 4단계 · 각성기 (V): 게이지가 가득 차면 화면 안의 적을 모두 몰아친다
const AWK = {
  aren:  { name: '천검난무', col: '#ff7a5a', col2: '#ffd2a8', move: 's4', hits: [1.0, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6], fin: 1.9 },
  mujin: { name: '무영일섬', col: '#c9a0ff', col2: '#f2e6ff', move: 's3', hits: [1.62, 1.68, 1.74, 1.8], fin: 1.95, seq: [[0, 0], [.9, 1], [1.5, 2], [1.6, 3], [1.85, 4], [2.02, 5], [2.15, 6], [2.25, 7]] },
  serin: { name: '천궁강림', col: '#7fe08a', col2: '#e2ffd8', move: 's4', rain: [1.0, 1.8, 40], fin: 2.0 },
};
const AWK_HIT = { dmg: 34, kb: 40, stun: .7, stop: .03, shake: 3, skill: true, pierceGuard: true };
const AWK_FIN = { dmg: 150, kb: 380, lift: 520, stun: .8, stop: .2, shake: 14, skill: true, heavy: true, pierceGuard: true };
const AWK_END = 2.35, AWK_CUT = .9;
const CUTS = ['aren', 'mujin', 'serin'];                        // 컷인 그림이 있는 캐릭터
for (const id of CUTS) { IMGS['cut_' + id] = new Image(); IMGS['cut_' + id].src = `img/cut_${id}.png`; }
for (const id of ORDER) {
  const c = CHARS[id]; c.id = id; c.rows = SHEETS[id];
  for (const k in c.moves) {
    const m = c.moves[k], f = m.fps;
    m.dur = m.frames.length / f;
    m.acts = (m.hits || []).map(h => [(h - 1) / f, h / f + .03]);
    const t0 = m.shoot || m.rain;
    m.act = m.acts[0] || (t0 ? [(t0[0] - 1) / f, t0[0] / f] : [m.dur * .3, m.dur * .5]);
    m.lastAct = m.acts.length ? m.acts[m.acts.length - 1][1] : t0 ? t0[t0.length - 1] / f : m.dur * .6;
    m.cancel = m.cancelF ? m.cancelF / f : m.lastAct;
    if (m.go) { m.goT = [(m.go[0] - 1) / f, m.go[1] / f]; m.goV = m.go[2] / (m.goT[1] - m.goT[0]); }
    if (m.inv) m.invT = [(m.inv[0] - 1) / f, m.inv[1] / f];
    if (m.charge) m.chargeT = [(m.charge.loop[0] - 1) / f, m.charge.loop[1] / f];
    m.range = m.range || [0, 84];
  }
}
