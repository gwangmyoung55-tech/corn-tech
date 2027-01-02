// 던전 브레이커 — 캔버스 · 도트 스프라이트 · 캐릭터 3종
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요.
/* ───────── 캔버스: 게임 세계는 640×360 도트 해상도로 그린 뒤 화면 크기로 키운다 ───────── */
const cv = document.getElementById('game'), box = document.getElementById('box'), mctx = cv.getContext('2d');
let ctx = mctx;
const SC = 2 / 3, LH = 360; let LW = 640;        // 논리 좌표 960×540 → 도트 640×360 (긴 휴대폰은 옆으로 800까지)
const PHONE = 'ontouchstart' in window || matchMedia('(pointer: coarse)').matches;
const wcv = document.createElement('canvas'); wcv.width = LW; wcv.height = LH;
const wctx = wcv.getContext('2d');
const clampN = (v, a, b) => Math.min(b, Math.max(a, v));
let DPR = 1, KX = 1, SHX = 0, SHY = 0;
let fitW = 0, PHH = false, HVg = 540, VWg = 960, SAFEpx = 0;
function fit() {
  if (fitW === innerWidth && typeof phTyping === 'function' && phTyping()) return; fitW = innerWidth;   // 글자판 때문에 낮아진 화면은 무시

  DPR = Math.min(2, window.devicePixelRatio || 1);
  // 상자(#box)는 늘 16:9로 가운데. 휴대폰이 더 길면 그림판만 양옆으로 넓혀서 꽉 채워요 (늘이지 않고 더 보여 줘요)
  const cw = Math.min(innerWidth, innerHeight * 16 / 9), ch = cw * 9 / 16, asp = PHONE ? clampN(innerWidth / ch, 16 / 9, 3.5) : 16 / 9, mx = (ch * asp - cw) / 2;
  // 휴대폰 던전: 아래 줄(470~540)을 빼고 그만큼 크게 보여요. 체력 · 마력은 왼쪽 위로 (render.js phoneBars)
  PHH = PHONE && innerWidth > innerHeight && innerHeight < 500; HVg = PHH ? clampN(960 / asp, 470, 540) : 540;
  const r3 = v => Math.ceil(v / 3 - .01) * 3; VW = r3(540 * asp); VWg = r3(HVg * asp);
  cv.style.width = cw + mx * 2 + 'px'; cv.style.marginLeft = -mx + 'px'; box.style.setProperty('--mx', mx + 'px'); box.style.setProperty('--vh', innerHeight / 100 + 'px');
  box.style.width = cw + 'px'; box.style.height = ch + 'px';
  const sf = document.getElementById('safe'), cs = sf && getComputedStyle(sf); SAFEpx = cs ? Math.max(parseFloat(cs.paddingLeft) || 0, parseFloat(cs.paddingRight) || 0) : 0;   // 카메라 구멍 · 둥근 모서리
  box.style.setProperty('--sf', SAFEpx + 'px');
  cv.width = Math.round((cw + mx * 2) * DPR); cv.height = Math.round(ch * DPR); KX = cv.width / VW;
}
// 넓게 그릴까(on), 가운데 960으로 그릴까
const gameView = () => scene === 'game' && PHH, viewH = () => gameView() ? HVg : 540, viewW = () => gameView() ? VWg : VW;
const setView = on => { const w = on ? viewW() : VW; KX = cv.width / w; W = on ? w : 960; OX = (w - W) / 2; };
const safeX = () => PHH ? SAFEpx * DPR / KX : 0;   // 글 · 막대를 안쪽으로 들일 폭 (게임 좌표)
const viewWide = () => scene === 'game' || scene === 'town' && !TOWN.open && VT.at === 'street';
// 카메라가 갈 수 있는 곳. 휴대폰은 방 끝에서 조금 더 가서, 내 캐릭터가 스틱과 단추에 안 가려져요
const PADS = { l: 0, r: 0 };   // touch.js가 재요 (화면 px)
function camFit(x) {
  let lo = 0, hi = Math.max(0, RW - W); if (gameView()) { const k = DPR / (cv.width / VWg); lo = Math.min(0, -PADS.l * k); hi = Math.max(hi, RW - W + PADS.r * k); if (W + lo > RW && hi < lo) hi = lo = (hi + lo) / 2; }
  return clampN(x, Math.min(lo, hi), Math.max(lo, hi));
}
// 카메라가 볼 곳: 내 캐릭터. 휴대폰은 스틱과 단추 사이 빈 곳의 가운데에 오게, 결투는 두 사람 사이를 (나는 늘 보이게)
function camAim() {
  const p = G.p; if (!gameView()) return camFit(p.x - W / 2);
  const k = DPR / (cv.width / VWg), l = PADS.l * k, r = PADS.r * k, free = W - l - r, e = G.duel && G.duel.e; let x = p.x;
  if (e && !e.dead) { const half = Math.max(0, free / 2 - 50); x = clampN((p.x + e.x) / 2, p.x - half, p.x + half); }
  return camFit(x - l - free / 2);
}
// 방 밖: 벽 그림을 거울처럼 이어 붙이고 어둡게 (world 그림판에서, 사람을 그리기 전에)
function edgeFill(cam, room) {
  const a = Math.round(-cam * SC), b = Math.round((room - cam) * SC); if (a <= 0 && b >= LW) return;
  const c = ctx, side = (x, w, from, dir) => { if (w <= 0) return; c.save(); c.setTransform(-1, 0, 0, 1, dir < 0 ? x * 2 : x * 2, 0); c.imageSmoothingEnabled = false; const sx = dir < 0 ? x : Math.max(0, x - w); c.drawImage(wcv, sx, 0, Math.min(w, LW), LH, sx, 0, Math.min(w, LW), LH); c.setTransform(1, 0, 0, 1, 0, 0); const g = c.createLinearGradient(x, 0, dir < 0 ? x - w : x + w, 0); g.addColorStop(0, 'rgba(3,8,8,.45)'); g.addColorStop(1, 'rgba(3,8,8,.86)'); c.fillStyle = g; c.fillRect(dir < 0 ? x - w : x, 0, w, LH); c.restore(); };
  if (a > 0) side(a, a, 0, -1); if (b < LW) side(b, LW - b, 0, 1);
}
// 누른 자리 → 게임 좌표. mid: 가운데 960 기준 (메뉴 · 창)
function cvAt(ev, mid) { const r = cv.getBoundingClientRect(), w = mid ? VW : viewW(); return [(ev.clientX - r.left) / r.width * w - (mid ? (VW - 960) / 2 : 0), (ev.clientY - r.top) / r.height * (mid ? 540 : viewH())]; }
fit(); addEventListener('resize', fit); document.addEventListener('fullscreenchange', () => { fit(); setTimeout(fit, 350); });   // 돌아가는 동안 크기가 늦게 오는 휴대폰이 있어요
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
// 그림이 아직 없는 새 적: 기존 적 그림(skin.base)을 같은 칸 표로 쓰고, 색만 물들인다
for (const k in ETYPES) { const sk = ETYPES[k].skin; if (sk && !ESHEETS[k] && ESHEETS[sk.base]) SHEETS['e_' + k] = ESHEETS[sk.base]; }
const IMGS = {}, WHITES = {}, ICES = {};
const silhouette = (im, col) => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return c; };
function tintSheet(im, sk) { // 밝기는 그대로 두고 색만 바꾼다 (color 섞기) → 투명한 곳은 원래대로
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d');
  g.drawImage(im, 0, 0); g.globalAlpha = sk.a; g.globalCompositeOperation = 'color'; g.fillStyle = sk.hue; g.fillRect(0, 0, c.width, c.height);
  g.globalAlpha = 1; if (sk.lift) { g.globalCompositeOperation = 'source-over'; g.fillStyle = sk.lift; g.fillRect(0, 0, c.width, c.height); }
  g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0); c.ready = true; return c;
}
for (const id in SHEETS) {
  const k = id.startsWith('e_') ? id.slice(2) : null, sk = k && ETYPES[k] && ETYPES[k].skin && !ESHEETS[k] ? ETYPES[k].skin : null;
  const im = new Image();
  im.onload = () => {
    if (sk) IMGS[id] = tintSheet(im, sk);
    WHITES[id] = silhouette(im, '#fff');
    if (!id.startsWith('e_')) ICES[id] = silhouette(im, '#bfe6ff');
  };
  im.src = `img/${sk ? 'e_' + sk.base : id}.png`; IMGS[id] = im;
}
const imgReady = id => { const im = IMGS[id]; return !!im && (im.tagName === 'CANVAS' ? !!im.ready : im.complete && im.naturalWidth > 0); };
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
const rowPick = (id, row, idx, alt) => SHEETS[id][row] ? idx.map(i => [row, Math.min(i, SHEETS[id][row].length - 1)]) : alt; // 그림 줄이 있으면 그 칸들, 없으면 빌린 그림
const fr = (row, ...ids) => ids.map(i => Array.isArray(i) ? [row, ...i] : [row, i]);
/* 기술 표 — 시간 단위는 '프레임'(그림 번호, 1부터)
   frames 그림 순서 · fps 재생 속도 · hits ★타격 프레임 · shoot 화살 쏘는 프레임 · go [시작, 끝, 거리] 그 프레임 동안 앞으로 이동(음수 = 뒤로)
   inv [시작, 끝] 무적 · cancelF 다음 타로 넘어갈 수 있는 프레임 · range 앞뒤 판정 거리 · 거리 단위는 게임 좌표(960×540) */
// 새 그림 줄이 아직 없으면 비슷한 그림으로 대신한다 (그림이 오면 저절로 바뀐다)
const rowOr = (id, row, alt) => SHEETS[id][row] ? all(id, row) : alt;
// 석궁사 그림만 있는 새 스킬: 활 줄은 빌린 그림을 같은 이름으로 걸어 두고, jobFrame이 xbow_ 줄로 바꿔 그려요
for (const [row, src] of [['n_venom', () => SHEETS.serin.s5], ['n_whirl', () => [0, 1, 5, 6, 7].map(i => SHEETS.serin.s3[i])]])
  if (!SHEETS.serin[row] && SHEETS.serin['xbow_' + row]) SHEETS.serin[row] = src().map(c => c.slice());
/* 스킬 강화 모양: up[3] · up[5] = 그 레벨부터 덮어쓰는 값, upTxt = 마을 수련장에 보이는 설명
   새 효과 키 — wave 검기 날리기 · tp 적 뒤로 순간이동 · tpChain 연속 이동 횟수 · echo 잔상 타격(늦게 한 번 더) · pull 끌어오기
   boom 마지막 타격 때 둘레 폭발 · finWave 마지막 타격 때 검기 · vine 덩굴 묶기 · spread 화살 여러 발 · boomFull 다 모은 화살 폭발 · rainFin 큰 화살 한 방 */
const CHARS = {
  aren: {
    name: '아렌', job: '검사', color: '#e0524a', desc: '균형형 근접 · 베기, 검기, 띄우기를 고르게',
    stats: { hp: 320, mp: 120, speed: 220 }, keys: { A: 's1', S: 's5', D: 's3', F: 's4' },
    moves: {
      atk1: { label: '평타 1타', frames: all('aren', 'atk1'), fps: 16, hits: [3], cancelF: 3, next: 'atk2', dmg: 12, kb: 110, stun: .32, stop: .05, range: [0, 84], arc: { r: 76, a0: -1.3, a1: 1.0 } },
      atk2: { label: '평타 2타', frames: all('aren', 'atk2'), fps: 16, hits: [3], cancelF: 3, next: 'atk3', dmg: 14, kb: 130, stun: .34, stop: .055, shake: 1, range: [0, 86], arc: { r: 78, a0: -1.7, a1: 1.1 } },
      atk3: { label: '평타 3타 · 찌르기', frames: all('aren', 'atk3'), fps: 14, hits: [4], go: [2, 4, 40], dmg: 22, kb: 320, lift: 400, stun: .5, stop: .09, shake: 5, heavy: true, range: [0, 108], arc: { r: 96, a0: -.22, a1: .22 } },
      air: { label: '공중 베기', frames: all('aren', 'jumpatk'), fps: 12, hits: [3], air: true, zr: [-100, 60], dmg: 13, kb: 80, stun: .4, stop: .05, shake: 1, range: [-8, 82], arc: { r: 76, a0: -1.0, a1: 1.5 } },
      // 공중 스킬 (점프 중 A·S·D·F 아무거나): 공중에 머물며 세 번 베고, 마지막에 땅으로 내리꽂아 튕겨 올린다
      as: { skill: true, airSk: true, name: '낙화연참', icon: 'flip', cd: 4, mp: 12, frames: rowPick('aren', 'as', [0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 6, 7], [...all('aren', 'jumpatk'), ...all('aren', 'jumpatk'), ...all('aren', 'jumpatk')]), fps: 16, hits: [3, 7, 11], air: true, hang: .62,
        zr: [-130, 90], dmg: 15, kb: 60, lift: 240, stun: .4, stop: .06, shake: 2, range: [-20, 96], arc: { r: 80, a0: -1.2, a1: 1.4 }, final: { dmg: 24, spike: true, lift: 0, shake: 6, stop: .1 } },
      runatk: { label: '달리기 공격', frames: all('aren', 'dashatk'), fps: 14, hits: [3], go: [1, 3, 110], dmg: 20, kb: 330, stun: .45, stop: .07, shake: 3, heavy: true, range: [0, 100], arc: { r: 90, a0: -.3, a1: .3 } },
      s1: { skill: true, name: '돌진베기', icon: 'dash', cd: 5, mp: 14, frames: all('aren', 's1'), fps: 14, hits: [5], go: [2, 5, 180], ghost: true, dmg: 36, kb: 300, lift: 240, stun: .5, stop: .08, shake: 5, range: [-90, 96], arc: { r: 90, a0: -.5, a1: .7 },
        up: { 3: { go: [2, 5, 240], hits: [4, 6], dmg: 24 }, 5: { boom: { rx: 130, ry: 52, dmg: 34, lift: 360, col: '#ffb46a' } } },
        upTxt: { 3: '더 멀리 돌진하며 두 번 벤다', 5: '끝에 둘레 충격파가 터진다' } },
      s5: { skill: true, name: '검풍', icon: 'wave', cd: 4, mp: 12, frames: rowOr('aren', 's5', all('aren', 'atk3')), fps: 14, shoot: [4], dmg: 24, kb: 160, stun: .45, stop: .05, shake: 2,
        wave: { speed: 760, life: .5, n: 1, scale: 1 },
        up: { 3: { wave: { speed: 760, life: .5, n: 2, scale: 1 } }, 5: { wave: { speed: 800, life: .6, n: 2, scale: 1.7 }, lift: 300, kb: 220 } },
        upTxt: { 3: '검기가 두 발 나간다', 5: '검기가 커지고 적을 띄운다' } },
      s3: { skill: true, name: '올려베기', icon: 'rise', cd: 3.5, mp: 10, frames: all('aren', 's3'), fps: 14, hits: [3], dmg: 30, kb: 50, lift: 860, stun: .6, stop: .09, shake: 4, range: [-5, 92], arc: { r: 84, a0: 1.5, a1: -1.8 },
        up: { 3: { pull: 170 }, 5: { echo: { delay: .32, mul: .7, lift: 560, fx: 'pillar' } } },
        upTxt: { 3: '앞쪽 적을 끌어와서 벤다', 5: '벤 자리에 검기 기둥이 한 번 더 솟는다' } },
      s4: { skill: true, name: '회전베기', icon: 'spin', cd: 7.5, mp: 22, frames: all('aren', 's4'), fps: 14, hits: [3, 5, 7], dmg: 18, kb: 60, stun: .4, stop: .05, shake: 2, range: [-95, 95], depthTol: 46, ring: true,
        up: { 3: { hits: [3, 4, 5, 6, 7], dmg: 13 }, 5: { pull: 200, final: { dmg: 34, lift: 500, kb: 300, shake: 7, stop: .12 } } },
        upTxt: { 3: '다섯 바퀴 돈다', 5: '둘레 적을 끌어모은 뒤 마지막에 날린다' } },
      // 10단계 새 스킬 (뽑기로 얻어요) — 그림은 지금 동작을 빌려 써요 (새 그림 줄이 오면 rowOr로 바뀌어요)
      n_thrust: { skill: true, stab: 1, rar: 0, name: '연속 찌르기', icon: 'thrust', cd: 5, mp: 15, frames: SHEETS.aren.n_thrust ? fr('n_thrust', 0, 1, 2, 3, 2, 3, 2, 3, 4, 5, 4, 5, 6) : [...fr('atk3', 0, 1, 2, 3, 4), ...fr('atk3', 3, 4), ...fr('atk3', 3, 4), ...fr('atk3', 3, 4, 5, 6)], fps: 18, hits: [4, 6, 8, 10, 12], go: [2, 12, 120],
        dmg: 9.5, kb: 60, stun: .35, stop: .04, shake: 1, range: [0, 112], arc: { r: 100, a0: -.22, a1: .22 },
        up: { 3: { hits: [4, 5, 6, 7, 8, 10, 12], dmg: 7.5 }, 5: { finWave: { speed: 760, life: .45, scale: 1, dmg: 22, kb: 200, lift: 260 } } },
        upTxt: { 3: '일곱 번 찌른다', 5: '마지막 찌르기가 검기로 날아간다' } },
      n_swords: { skill: true, rar: 3, name: '검 소환진', icon: 'swords', cd: 14, mp: 36, frames: rowOr('aren', 'n_swords', all('aren', 's5')), fps: 14, hits: [4], dmg: 12, kb: 120, stun: .4, stop: .05, shake: 3, range: [0, 100], arc: { r: 90, a0: -1, a1: 1 },
        summon: { n: 3, dur: 6, every: 1, range: 420, kind: 'sword', dmg: 5, col: '#9fe8ff' },
        up: { 3: { summon: { n: 5, dur: 6, every: 1, range: 420, kind: 'sword', dmg: 5, col: '#9fe8ff' } }, 5: { summon: { n: 5, dur: 6, every: 1, range: 420, kind: 'sword', dmg: 5, col: '#9fe8ff', finale: { rx: 150, ry: 60, dmg: 40, lift: 420, col: '#bfefff' } } } },
        upTxt: { 3: '검이 다섯 자루가 된다', 5: '끝날 때 검이 한꺼번에 내리꽂힌다' } },
      n_dive: { skill: true, rar: 0, name: '낙하 찌르기', icon: 'dive', cd: 5, mp: 14, frames: rowOr('aren', 'n_dive', [...all('aren', 'jumpatk'), ...fr('stomp', 2, 3, 4, 5)]), fps: 12, hop: 420, go: [1, 5, 150], hits: [6], dmg: 34, kb: 120, lift: 420, stun: .5, stop: .09, shake: 6, heavy: true, range: [-70, 100], depthTol: 44,
        up: { 3: { go: [1, 5, 240], range: [-175, 100] }, 5: { boom: { rx: 130, ry: 52, dmg: 24, lift: 320, col: '#ffd27a' } } },
        upTxt: { 3: '더 멀리 뛰고, 뛰어넘은 적도 맞는다', 5: '내리찍은 자리에 충격파가 터진다' } },
      n_guard: { skill: true, rar: 1, name: '반격 자세', icon: 'guard', cd: 6, mp: 14, frames: rowOr('aren', 'n_guard', fr('s3', 0, 0, 0, 0, 1, 2, 3, 4, 5)), fps: 12, inv: [1, 5], parry: true, hits: [7], dmg: 32, kb: 280, lift: 300, stun: .6, stop: .1, shake: 4, range: [-10, 110], arc: { r: 96, a0: -1.2, a1: 1.0 },
        up: { 3: { parryMp: 15 }, 5: { parryBoom: { rx: 140, ry: 56, dmg: 30, lift: 380, col: '#e6d4ff' } } },
        upTxt: { 3: '받아치면 MP 15 회복', 5: '받아치기가 둘레 충격파가 된다' } },
      n_lance: { skill: true, stab: 1, rar: 1, name: '파공 찌르기', icon: 'lance', cd: 6, mp: 16, frames: rowOr('aren', 'n_lance', fr('atk3', 0, 1, 1, 2, 3, 4, 5, 6)), fps: 14, charge: { loop: [2, 3], max: 1.0, k: 1.2 }, go: [4, 6, 220], ghost: true, hits: [6], dmg: 40, kb: 360, stun: .55, stop: .1, shake: 5, heavy: true, pierceGuard: true, range: [-200, 120], arc: { r: 120, a0: -.2, a1: .2 },
        up: { 3: { charge: { loop: [2, 3], max: .6, k: 1.2 } }, 5: { finWave: { speed: 820, life: .5, scale: 1.2, dmg: 26, kb: 220, lift: 200 } } },
        upTxt: { 3: '힘을 더 빨리 모은다', 5: '끝에 검기가 날아간다' } },
      n_ward: { skill: true, rar: 2, name: '검의 결계', icon: 'ward', cd: 12, mp: 30, frames: rowOr('aren', 'n_ward', all('aren', 's4')), fps: 14, hits: [3], dmg: 10, kb: 60, stun: .4, stop: .05, shake: 2, range: [-95, 95], depthTol: 46, ring: true,
        zone: { rx: 120, ry: 50, dur: 4, every: .4, dmg: 6, follow: true, look: 'blades', col: '#9fe8ff' },
        up: { 3: { zone: { rx: 120, ry: 50, dur: 6, every: .4, dmg: 6, follow: true, look: 'blades', col: '#9fe8ff' } }, 5: { zone: { rx: 120, ry: 50, dur: 6, every: .4, dmg: 6, follow: true, look: 'blades', col: '#9fe8ff', pull: 140 } } },
        upTxt: { 3: '결계가 6초 동안 남는다', 5: '둘레 적을 끌어당긴다' } }
    }
  },
  mujin: {
    name: '무진', job: '도객', color: '#b48cff', desc: '속도형 근접 · 적 뒤로 파고드는 발도술',
    stats: { hp: 280, mp: 130, speed: 236 }, keys: { A: 's5', S: 's2', D: 's3', F: 's4' },
    moves: {
      // 평타: 1타 가볍게 올려 벰 → 2타 X자로 두 번 겹쳐 벰 → 3타 크게 가로 벤 뒤 베인 자국이 늦게 터짐 (blade: 도객 칼선 굵기)
      atk1: { label: '평타 1타 · 역베기', frames: all('mujin', 'atk1'), fps: 16, hits: [3], cancelF: 3, next: 'atk2', dmg: 11, kb: 100, stun: .3, stop: .045, range: [0, 86], arc: { r: 80, a0: 1.25, a1: -1.45 }, blade: 9, sw: [{ cx: 4, cy: -50, rx: 92, ry: 40, rot: -.5, a0: 1.7, a1: -2.1, cut: -.8 }] },
      atk2: { label: '평타 2타 · 겹베기', frames: all('mujin', 'atk2'), fps: 16, hits: [2, 4], cancelF: 4, next: 'atk3', dmg: 7, kb: 70, stun: .32, stop: .04, shake: 1, range: [0, 90], arc: { r: 80, a0: -1.45, a1: 1.15 }, blade: 8,
        sw: [{ cx: 6, cy: -52, rx: 90, ry: 38, rot: .55, a0: -2.0, a1: 1.7, cut: .8 }, { cx: 6, cy: -52, rx: 86, ry: 36, rot: -.55, a0: 1.9, a1: -1.8, cut: -.8 }] },
      atk3: { label: '평타 3타 · 발도 베기', frames: all('mujin', 'atk3'), fps: 14, hits: [4], go: [2, 3, 46], dmg: 21, kb: 300, lift: 320, stun: .5, stop: .1, shake: 5, heavy: true, range: [-10, 116], arc: { r: 104, a0: -.75, a1: .55 }, blade: 15, trail: 2, sw: [{ cx: -6, cy: -46, rx: 128, ry: 38, rot: .1, a0: -2.7, a1: .95, cut: .12 }],
        echo: { delay: .24, mul: .35, lift: 0, kb: 40, fx: 'cut' } },
      air: { label: '공중 베기', frames: all('mujin', 'jumpatk'), fps: 12, hits: [2], air: true, zr: [-100, 60], dmg: 12, kb: 80, stun: .4, stop: .05, shake: 1, range: [-8, 84], arc: { r: 76, a0: -1.0, a1: 1.5 } },
      // 공중 스킬: 공중에서 앞으로 미끄러지며 한 번에 벤다 (지나간 적을 다시 띄움)
      as: { skill: true, airSk: true, name: '공중 일섬', icon: 'iaido', cd: 5, mp: 14, frames: rowPick('mujin', 'as', [0, 1, 1, 2, 2, 3, 4, 4, 5, 6], all('mujin', 's3')), fps: 16, hits: [5], go: [3, 5, 170], ghost: true, air: true, hang: .5,
        zr: [-140, 100], dmg: 40, kb: 120, lift: 420, stun: .6, stop: .12, shake: 6, heavy: true, range: [-150, 110], flashLine: true, snd: 'flash' },
      runatk: { label: '달리기 공격', frames: all('mujin', 'dashatk'), fps: 15, hits: [4], go: [1, 3, 120], dmg: 19, kb: 320, stun: .45, stop: .07, shake: 3, heavy: true, range: [0, 104], arc: { r: 92, a0: .8, a1: -.6 } },
      s5: { skill: true, name: '잔영참', icon: 'shadow', cd: 5, mp: 12, frames: rowOr('mujin', 's5', [...fr('s1', 0, 1, 2), ...fr('atk3', 2, 3, 4, 5, 6)]), fps: 14, inv: [2, 5], tp: 340, tpF: 4, tpNone: 200, ghost: true,
        hits: [SHEETS.mujin.s5 ? 4 : 5], dmg: 34, kb: 200, stun: .55, stop: .1, shake: 4, pierceGuard: true, range: [-10, 100], arc: { r: 86, a0: -1.2, a1: 1.0 },
        up: { 3: { tpChain: 2 }, 5: { echo: { delay: .35, mul: .5, fx: 'cut' } } },
        upTxt: { 3: '두 번째 적에게 한 번 더 파고든다', 5: '지나간 자리에 잔상 베기가 한 번 더' } },
      s2: { skill: true, name: '흘려베기', icon: 'parry', cd: 5, mp: 10, frames: all('mujin', 's2'), fps: 12, inv: [1, 4], parry: true, hits: [5], dmg: 30, kb: 260, lift: 200, stun: .6, stop: .1, shake: 4, range: [-10, 100], arc: { r: 86, a0: -1.2, a1: 1.0 },
        up: { 3: { parryMp: 15, parryCd: .5 }, 5: { parryWide: true } },
        upTxt: { 3: '흘려내면 MP 15 회복 · 쿨타임 절반', 5: '반격이 앞뒤 모두 베고 높이 띄운다' } },
      s3: { skill: true, name: '발도일섬', icon: 'iaido', cd: 6.5, mp: 20, frames: all('mujin', 's3'), fps: 14, hits: [5], go: [4, 5, 150], dmg: 58, kb: 360, stun: .7, stop: .14, shake: 7, heavy: true, range: [-160, 140], flashLine: true, snd: 'flash',
        up: { 3: { go: [4, 5, 230], range: [-240, 150] }, 5: { echo: { delay: .4, mul: .45, fx: 'line' } } },
        upTxt: { 3: '더 멀리, 더 넓게 벤다', 5: '0.4초 뒤 벤 선이 한 번 더 터진다' } },
      s4: { skill: true, name: '난무', icon: 'flurry', cd: 9, mp: 26, frames: all('mujin', 's4'), fps: 14, hits: [3, 5, 7, 9], dmg: 17, kb: 40, stun: .45, stop: .05, shake: 2, range: [-20, 112], depthTol: 40, xslash: true, final: { lift: 520, kb: 260, shake: 6, stop: .1 },
        up: { 3: { hits: [3, 4, 5, 6, 7, 9], dmg: 14 }, 5: { finWave: { speed: 680, life: .55, scale: 1.3, dmg: 30, kb: 260, lift: 380 } } },
        upTxt: { 3: '여섯 번 벤다', 5: '마지막에 X자 검기가 날아간다' } },
      n_star: { skill: true, rar: 0, name: '표창 던지기', icon: 'star', cd: 4, mp: 10, frames: rowOr('mujin', 'n_star', all('mujin', 'atk1')), fps: 14, shoot: [3], star: true, spread: 3, dmg: 9.5, kb: 90, stun: .35, stop: .03, shake: 1, arrow: { speed: 1000, life: .5 },
        up: { 3: { spread: 5 }, 5: { arrow: { speed: 1000, life: .55, pierce: true } } },
        upTxt: { 3: '표창 다섯 개를 던진다', 5: '표창이 적을 꿰뚫는다' } },
      n_gale: { skill: true, rar: 2, name: '질풍 연참', icon: 'gale', cd: 7, mp: 20, frames: rowOr('mujin', 'n_gale', [...fr('s1', 0, 1, 2), ...fr('atk3', 2, 3, 4, 5, 6)]), fps: 14, inv: [2, 5], tp: 340, tpF: 4, tpNone: 200, tpChain: 3, ghost: true,
        hits: [5], dmg: 56, kb: 160, stun: .55, stop: .08, shake: 4, pierceGuard: true, range: [-10, 100], arc: { r: 86, a0: -1.2, a1: 1.0 },
        up: { 3: { tpChain: 4 }, 5: { echo: { delay: .35, mul: .6, fx: 'cut' } } },
        upTxt: { 3: '네 번 파고든다', 5: '지나간 자리에 잔상 베기가 한 번 더' } },
      n_trip: { skill: true, rar: 0, name: '발 걸기', icon: 'trip', cd: 5, mp: 12, frames: rowOr('mujin', 'n_trip', all('mujin', 's2')), fps: 14, hits: [4], dmg: 32, kb: 80, lift: 160, stun: .5, stop: .07, shake: 3, range: [-10, 120], depthTol: 40, arc: { r: 100, a0: .2, a1: .9 },
        up: { 3: { range: [-40, 160], depthTol: 56 }, 5: { range: [-40, 160], depthTol: 56, mark: true } },
        upTxt: { 3: '더 넓게 쓸어 넘어뜨린다', 5: '넘어뜨린 적에게 표식 (받는 피해 +20%)' } },
      n_smoke: { skill: true, rar: 1, name: '연막', icon: 'smoke', cd: 10, mp: 16, frames: rowOr('mujin', 'n_smoke', all('mujin', 'backstep')), fps: 12, inv: [1, 4], go: [1, 4, -160],
        smoke: { rx: 150, ry: 60, dur: 4 },
        up: { 3: { smoke: { rx: 150, ry: 60, dur: 6 } }, 5: { smoke: { rx: 150, ry: 60, dur: 6, poison: { n: 1, dur: 3, dmg: 4 } } } },
        upTxt: { 3: '연기가 6초 동안 남는다', 5: '연기 안의 적에게 독이 쌓인다' } },
      n_btrap: { skill: true, rar: 1, name: '칼날 덫', icon: 'btrap', cd: 6, mp: 14, frames: rowOr('mujin', 'n_btrap', all('mujin', 'atk1')), fps: 14, hits: [3], dmg: 8, kb: 60, stun: .3, stop: .03, shake: 1, range: [0, 80], arc: { r: 76, a0: .4, a1: 1.2 },
        trapAt: { off: 100, n: 1 }, trap: { rx: 100, ry: 44, dmg: 36, kb: 80, lift: 0, root: 1.2, col: '#c0d0ff' },
        up: { 3: { trapAt: { off: 100, n: 2 } }, 5: { trapAt: { off: 100, n: 2 }, trap: { rx: 140, ry: 56, dmg: 42, kb: 80, lift: 0, root: 1.2, col: '#c0d0ff' } } },
        upTxt: { 3: '덫을 두 개 놓는다', 5: '덫이 더 크게 터진다' } },
      n_clone: { skill: true, rar: 3, name: '그림자 분신', icon: 'clone', cd: 16, mp: 36, frames: rowOr('mujin', 'n_clone', all('mujin', 's1')), fps: 12, hits: [4], dmg: 20, kb: 160, stun: .5, stop: .06, shake: 3, range: [-90, 90], depthTol: 46, ring: true,
        summon: { kind: 'clone', n: 2, dur: 6, every: 99, mimic: .35, dmg: 0, col: '#b89cff' },
        up: { 3: { summon: { kind: 'clone', n: 3, dur: 6, every: 99, mimic: .35, dmg: 0, col: '#b89cff' } }, 5: { summon: { kind: 'clone', n: 3, dur: 6, every: 99, mimic: .35, dmg: 0, col: '#b89cff', finale: { rx: 160, ry: 60, dmg: 50, lift: 420, col: '#d0b8ff' } } } },
        upTxt: { 3: '분신이 셋이 된다', 5: '끝날 때 분신이 돌진하며 터진다' } }
    }
  },
  serin: {
    name: '세린', job: '궁수', color: '#5ba86b', desc: '기동형 원거리 · 묶고, 빠지며 쏘고, 모아서 꿰뚫는다',
    stats: { hp: 260, mp: 140, speed: 232 }, keys: { A: 's5', S: 's2', D: 's3', F: 's4' },
    moves: {
      atk1: { label: '평타 1타 · 속사', frames: all('serin', 'atk1'), fps: 16, shoot: [4], cancelF: 4, next: 'atk2', dmg: 9, kb: 80, stun: .28, stop: .03, arrow: { speed: 900, life: .6 } },
      atk2: { label: '평타 2타 · 속사', frames: all('serin', 'atk2'), fps: 16, shoot: [4], cancelF: 4, next: 'atk3', dmg: 10, kb: 90, stun: .3, stop: .03, arrow: { speed: 900, life: .6 } },
      atk3: { label: '평타 3타 · 강사', frames: all('serin', 'atk3'), fps: 14, shoot: [5], dmg: 22, kb: 300, lift: 300, stun: .5, stop: .07, shake: 3, heavy: true, arrow: { speed: 1000, life: .7, pierce: true, big: true } },
      air: { label: '공중 사격', frames: all('serin', 'jumpatk'), fps: 12, shoot: [2], air: true, dmg: 9, kb: 80, stun: .3, stop: .03, arrow: { speed: 900, life: .5 } },
      // 공중 스킬: 떠오르며 같은 높이로 세 발 — 띄운 적을 계속 공중에 묶어 둔다
      as: { skill: true, airSk: true, name: '공중 연사', icon: 'charge', cd: 4, mp: 12, frames: rowPick('serin', 'as', [0, 2, 3, 4, 3, 5, 6, 7], [...all('serin', 'jumpatk'), ...all('serin', 'jumpatk')]), fps: 14, shoot: [2, 4, 6], air: true, hang: .5, hopShot: 170,
        dmg: 12, kb: 60, lift: 200, stun: .4, stop: .04, shake: 1, arrow: { speed: 950, life: .55 } },
      runatk: { label: '달리며 쏘기', frames: all('serin', 'dashatk'), fps: 14, shoot: [5], go: [1, 4, 150], dmg: 14, kb: 200, stun: .4, stop: .05, shake: 1, arrow: { speed: 950, life: .6 } },
      s5: { skill: true, name: '덩굴 화살', icon: 'vine', cd: 6, mp: 14, frames: rowOr('serin', 's5', all('serin', 'atk3')), fps: 14, shoot: [5], dmg: 14, kb: 0, stun: .4, stop: .05, shake: 1, arrow: { speed: 820, life: .55, vine: true },
        vine: { rx: 95, ry: 38, dur: 2.2, vuln: 0 },
        up: { 3: { vine: { rx: 140, ry: 54, dur: 3, vuln: 0 } }, 5: { vine: { rx: 140, ry: 54, dur: 3, vuln: .2 } } },
        upTxt: { 3: '덩굴이 넓게 퍼지고 오래 묶는다', 5: '묶인 적은 받는 피해 +20%' } },
      s2: { skill: true, name: '백덤블링 샷', icon: 'flip', cd: 5, mp: 10, frames: all('serin', 's2'), fps: 14, inv: [2, 6], go: [2, 6, -150], shoot: [5], dmg: 26, kb: 220, lift: 200, stun: .5, stop: .06, shake: 2, arrow: { speed: 950, life: .6 },
        up: { 3: { spread: 3, dmg: 17 }, 5: { arrow: { speed: 1000, life: .65, pierce: true, big: true }, kb: 280 } },
        upTxt: { 3: '화살 세 발이 부채꼴로 나간다', 5: '화살이 꿰뚫는 큰 화살이 된다' } },
      s3: { skill: true, name: '차지샷', icon: 'charge', cd: 6, mp: 20, frames: all('serin', 's3'), fps: 14, charge: { loop: [3, 5], max: 1.2 }, shoot: [6], dmg: 30, kb: 340, lift: 260, stun: .6, stop: .08, shake: 3, heavy: true, arrow: { speed: 1100, life: .9, pierce: true, big: true },
        up: { 3: { charge: { loop: [3, 5], max: .8 } }, 5: { boomFull: { rx: 120, ry: 48, dmg: 40, lift: 380, col: '#fff0a0' } } },
        upTxt: { 3: '다 모으는 시간 1.2초 → 0.8초', 5: '다 모아 쏘면 맞은 자리가 터진다' } },
      s4: { skill: true, name: '화살비', icon: 'rain', cd: 9, mp: 28, frames: all('serin', 's4'), fps: 12, rain: [5], rainArea: { count: 18, from: 30, to: 400, dur: 1.0 }, dmg: 12, kb: 40, stun: .35, stop: .02, pierceGuard: true,
        up: { 3: { rainArea: { count: 28, from: 50, to: 470, dur: 1.1 } }, 5: { rainFin: { rx: 150, ry: 60, dmg: 60, lift: 420, col: '#c8ffb0' } } },
        upTxt: { 3: '화살이 더 많이, 더 넓게 쏟아진다', 5: '마지막에 큰 화살이 떨어져 터진다' } },
      n_pierce: { skill: true, rar: 0, name: '관통 화살', icon: 'pierce', cd: 5, mp: 12, frames: rowOr('serin', 'n_pierce', fr('s3', 0, 1, 5, 6, 7)), fps: 14, shoot: [3], dmg: 31, kb: 240, stun: .45, stop: .06, shake: 2, heavy: true, arrow: { speed: 1200, life: .8, pierce: true, big: true },
        up: { 3: { spread: 2, dmg: 22 }, 5: { spread: 2, dmg: 28, arrow: { speed: 1300, life: 1, pierce: true, big: true } } },
        upTxt: { 3: '꿰뚫는 화살 두 발', 5: '화살이 더 멀리 가고 더 세진다' } },
      n_whirl: { skill: true, rar: 2, name: '회오리 화살', icon: 'whirl', cd: 8, mp: 26, frames: rowOr('serin', 'n_whirl', fr('s3', 0, 1, 5, 6, 7)), fps: 14, shoot: [3], dmg: 12, kb: 60, stun: .4, stop: .04, shake: 1, arrow: { speed: 900, life: .6 },
        zone: { at: 'hit', rx: 90, ry: 40, dur: 3, every: .4, dmg: 6, pull: 140, lift: 120, col: '#b8ffb0' },
        up: { 3: { zone: { at: 'hit', rx: 100, ry: 44, dur: 4, every: .4, dmg: 6, pull: 160, lift: 120, col: '#b8ffb0' } }, 5: { zone: { at: 'hit', rx: 100, ry: 44, dur: 4, every: .4, dmg: 6, pull: 160, lift: 120, col: '#b8ffb0', finale: { rx: 130, ry: 54, dmg: 40, lift: 400, col: '#d8ffd0' } } } },
        upTxt: { 3: '회오리가 4초 동안 남는다', 5: '회오리가 끝날 때 터진다' } },
      n_venom: { skill: true, rar: 0, name: '독 화살', icon: 'venom', cd: 6, mp: 14, frames: rowOr('serin', 'n_venom', all('serin', 's5')), fps: 14, shoot: [5], dmg: 18, kb: 60, stun: .4, stop: .05, shake: 1, arrow: { speed: 900, life: .6 },
        poison: { n: 1, dur: 3, dmg: 3 },
        up: { 3: { poison: { n: 2, dur: 3, dmg: 3 } }, 5: { poison: { n: 2, dur: 3, dmg: 3 }, poisonSpread: { rx: 140 } } },
        upTxt: { 3: '독이 두 겹으로 쌓인다', 5: '맞은 적 둘레로 독이 퍼진다' } },
      n_rope: { skill: true, rar: 1, name: '밧줄 화살', icon: 'rope', cd: 5, mp: 10, frames: rowOr('serin', 'n_rope', fr('s3', 0, 1, 5, 6, 7)), fps: 14, shoot: [3], dmg: 24, kb: 0, stun: .6, stop: .06, shake: 2, arrow: { speed: 1000, life: .7 },
        yank: {},
        up: { 3: { yank: { wide: 120 } }, 5: { yank: { wide: 120, lift: 380 } } },
        upTxt: { 3: '둘레 적도 같이 끌려온다', 5: '끌어온 적을 띄운다' } },
      n_bomb: { skill: true, rar: 1, name: '폭발 덫', icon: 'bomb', cd: 5, mp: 10, frames: rowOr('serin', 'n_bomb', all('serin', 's2')), fps: 14, inv: [2, 6], go: [2, 6, -150], hits: [6], dmg: 0, kb: 0, stun: 0, stop: 0, range: [0, 1],
        trapAt: { off: 150, n: 1 }, trap: { rx: 110, ry: 46, dmg: 27, kb: 160, lift: 0, col: '#ff8a5a' },
        up: { 3: { trapAt: { off: 150, n: 2 } }, 5: { trapAt: { off: 150, n: 2 }, trap: { rx: 150, ry: 56, dmg: 32, kb: 160, lift: 420, col: '#ff8a5a' } } },
        upTxt: { 3: '덫을 두 개 놓는다', 5: '폭발이 커지고 적을 띄운다' } },
      n_hawk: { skill: true, rar: 3, name: '매 정령', icon: 'hawk', cd: 16, mp: 36, frames: rowOr('serin', 'n_hawk', all('serin', 'atk3')), fps: 14, shoot: [5], dmg: 12, kb: 80, stun: .4, stop: .04, shake: 1, arrow: { speed: 950, life: .6 },
        summon: { kind: 'hawk', n: 1, dur: 8, every: .7, range: 520, dmg: 5, mark: true, col: '#ffd27a' },
        up: { 3: { summon: { kind: 'hawk', n: 2, dur: 8, every: .7, range: 520, dmg: 5, mark: true, col: '#ffd27a' } }, 5: { summon: { kind: 'hawk', n: 2, dur: 8, every: .7, range: 520, dmg: 5, mark: true, col: '#ffd27a', boom: { rx: 60, ry: 30, dmg: 5 } } } },
        upTxt: { 3: '매가 두 마리가 된다', 5: '매가 쪼면 작게 터진다' } }
    }
  }
};
const ORDER = ['aren', 'mujin', 'serin'];
/* ───────── 스킬 특성: 캐릭터 레벨이 오르면 스킬이 한 단계씩 진화해요 ─────────
   TRAIT_LV[키] = [특성 I이 열리는 레벨, 특성 II가 열리는 레벨] · f(m) = 그 위에 덮어쓰는 값 (수련장 강화 다음에 적용) */
const LV_MAX = 40;
const TRAIT_LV = { A: [3, 12], S: [5, 14], D: [7, 16], F: [10, 18] };
const MARK = { t: 4, k: .2 };
const POISON = { max: 3, tick: .5 };   // 독: 최대 3중첩, 0.5초마다 (중첩 수 × 한 번 피해)   // 표식: 4초 동안 받는 피해 +20%
const TRAITS = {
  aren: {
    s1: [{ n: '질풍 돌진', d: '더 멀리 돌진하고, 돌진하는 동안 맞지 않아요', f: m => ({ go: [m.go[0], m.go[1], Math.round(m.go[2] * 1.35)], inv: [m.go[0], m.go[1]] }) },
         { n: '잔상 돌진', d: '0.3초 뒤 잔상이 한 번 더 베어요', f: m => ({ echo: m.echo || { delay: .3, mul: .6, fx: 'cut' } }) }],
    s5: [{ n: '삼중 검풍', d: '검기가 한 발 더 나가요', f: m => ({ wave: { ...m.wave, n: (m.wave.n || 1) + 1 } }) },
         { n: '파쇄 검풍', d: '맞은 적에 표식 — 4초 동안 받는 피해 +20%', f: () => ({ mark: true }) }],
    s3: [{ n: '하늘 올리기', d: '더 높이 띄우고 더 오래 기절시켜요', f: m => ({ lift: m.lift + 220, stun: m.stun + .3 }) },
         { n: '연속 올려베기', d: '쿨타임 -40%', f: m => ({ cd: m.cd * .6 }) }],
    s4: [{ n: '소용돌이', d: '회전이 넓어지고 둘레 적을 끌어당겨요', f: m => ({ range: [m.range[0] * 1.25, m.range[1] * 1.25], depthTol: (m.depthTol || 40) * 1.25, pull: Math.max(m.pull || 0, 180) }) },
         { n: '폭풍 마무리', d: '끝에 큰 폭풍이 터져 둘레 적을 띄워요', f: () => ({ boom: { rx: 160, ry: 62, dmg: 40, lift: 440, col: '#9fd8ff' } }) }]
  },
  mujin: {
    s5: [{ n: '그림자 걸음', d: '쿨타임 -25% · 마력 -30%', f: m => ({ cd: m.cd * .75, mp: Math.round(m.mp * .7) }) },
         { n: '잔영 표식', d: '맞은 적에 표식 — 4초 동안 받는 피해 +20%', f: () => ({ mark: true }) }],
    s2: [{ n: '날카로운 반격', d: '피해 +50%', f: m => ({ dmg: Math.round(m.dmg * 1.5) }) },
         { n: '반격 잔상', d: '0.25초 뒤 한 번 더 베어요', f: m => ({ echo: m.echo || { delay: .25, mul: .8, fx: 'cut' } }) }],
    s3: [{ n: '긴 일섬', d: '더 멀리 뛰어들고 더 넓게 베어요', f: m => ({ go: [m.go[0], m.go[1], Math.round(m.go[2] * 1.3)], range: [m.range[0] * 1.3, m.range[1]] }) },
         { n: '일섬 집중', d: '피해 +35%', f: m => ({ dmg: Math.round(m.dmg * 1.35) }) }],
    s4: [{ n: '난무 확장', d: '베는 횟수가 늘어요', f: m => ({ hits: [...new Set([...m.hits, 4, 6, 8])].sort((a, b) => a - b), dmg: Math.round(m.dmg * .9) }) },
         { n: '피의 난무', d: '준 피해의 15%만큼 HP를 회복해요', f: () => ({ leech: .15 }) }]
  },
  serin: {
    s5: [{ n: '넓은 덩굴', d: '덩굴이 넓어지고 1.5초 더 묶어요', f: m => m.vine ? { vine: { ...m.vine, rx: m.vine.rx * 1.4, ry: m.vine.ry * 1.3, dur: m.vine.dur + 1.5 } } : {} },
         { n: '가시 덩굴', d: '맞은 적에 표식 — 4초 동안 받는 피해 +20%', f: () => ({ mark: true }) }],
    s2: [{ n: '부채꼴 화살', d: '화살이 두 발 더 나가요', f: m => ({ spread: (m.spread || 1) + 2 }) },
         { n: '연속 텀블링', d: '쿨타임 -40%', f: m => ({ cd: m.cd * .6 }) }],
    s3: [{ n: '빠른 장전', d: '힘을 모으는 시간 -30%', f: m => ({ charge: { ...m.charge, max: m.charge.max * .7 } }) },
         { n: '폭발 화살', d: '맞은 자리에서 폭발해 둘레 적을 띄워요', f: () => ({ boomHit: { rx: 110, ry: 46, dmg: 30, lift: 300, col: '#fff0a0' } }) }],
    s4: [{ n: '폭우', d: '화살이 50% 더 많이 떨어져요', f: m => ({ rainArea: { ...m.rainArea, count: Math.round(m.rainArea.count * 1.5) } }) },
         { n: '명사수의 비', d: '피해 +30% · 쿨타임 -20%', f: m => ({ dmg: Math.round(m.dmg * 1.3), cd: m.cd * .8 }) }]
  }
};
const traitsOf = (id, name) => (TRAITS[id] && TRAITS[id][name]) || [];

/* ───────── 전직 (Lv20 · 캐릭터마다 두 갈래 · 한 번 고르면 끝) ─────────
   moves: 스킬 이름 → (기본 스킬) => 바뀐 스킬. 4개 모두 바뀐다.
   traits: 바뀐 스킬에 맞춘 특성 (없으면 기본 특성). awk: 각성기 변형.
   스킬 내용은 8-3b~d에서 채워요. 지금은 이름·설명·패시브 자리만. */
const JOB_LV = 20;
const JOBS = {
  aren: [
    { id: 'wind', name: '풍검사', color: '#7fd8ff', tag: '검기 중거리', desc: '검기를 날려 멀리서 베는 검사',
      passive: { n: '바람의 칼날', d: '검기가 적을 꿰뚫고, 검기 피해 +15%' },
      skills: [['A', '질풍참', '짧게 돌진하며 X자 검기'], ['S', '연속 검풍', '검기 3연발'], ['D', '회오리 검기', '솟는 회오리로 적을 공중에 묶음'], ['F', '검기 폭풍', '사방으로 검기 8발']] },
    { id: 'heavy', name: '광검사', color: '#ffb05a', tag: '대검 한 방', desc: '무거운 대검으로 밀리지 않고 내려찍는 검사',
      passive: { n: '철갑', d: '스킬 중 안 밀림 · 받는 피해 -10% · 조금 느림' },
      skills: [['A', '대지 가르기', '뛰어올라 내려찍고 충격파'], ['S', '굉파', '땅을 타고 기어가는 충격파'], ['D', '들어치기', '올려베고 잡아서 내리찍기'], ['F', '차지 회전', '누르고 있으면 3단계로 모아 회전']] }],
  mujin: [
    { id: 'shade', name: '영검객', color: '#b48cff', tag: '그림자 · 뒤잡기', desc: '그림자로 파고들어 등 뒤를 베는 도객',
      passive: { n: '그림자 사냥', d: '표식 적을 뒤에서 치면 치명타 확정 · 저스트 회피 때 은신' },
      skills: [['A', '그림자 도약', '가까운 적 뒤로 순간이동하며 베기'], ['S', '그림자 반격', '막으면 분신이 대신 반격'], ['D', '영일섬', '화면을 가로지르는 일섬 · 표식'], ['F', '분신 난무', '분신 2명과 함께 난무']] },
    { id: 'frenzy', name: '광도객', color: '#ff6a6a', tag: '연속기 · 광기', desc: '멈추지 않고 베어 나갈수록 빨라지는 도객',
      passive: { n: '광기', d: '콤보가 쌓일수록 공격·이동 최대 +30% · 흡혈' },
      skills: [['A', '광풍 돌격', '연타하면 돌진베기 3연속'], ['S', '피의 반격', '막으면 HP 회복 + 공격 속도 상승'], ['D', '열도', '앞으로 나아가며 빠른 5연속 베기'], ['F', '끝없는 난무', '연타하는 만큼 계속 (MP 소모)']] }],
  serin: [
    { id: 'bow', name: '명궁', color: '#9fe07a', tag: '활 · 모아 쏘기', desc: '멀리서 한 발 한 발 꿰뚫는 활 궁수',
      passive: { n: '명중', d: '멀리 있는 적일수록 피해 최대 +25% · 치명타 +10%' },
      skills: [['A', '속박 화살', '묶으면서 뒤의 적까지 관통'], ['S', '바람 화살', '뒤로 빠지며 3갈래 관통 화살'], ['D', '일격 저격', '최대로 모으면 화면 끝까지 관통 + 치명'], ['F', '유성 화살', '하늘에서 떨어지는 큰 화살 · 큰 폭발']] },
    { id: 'xbow', name: '석궁사', color: '#e0c070', tag: '석궁 · 장전 연발', desc: '탄창을 채워 연발로 쏟아붓는 석궁 궁수',
      passive: { n: '연발 장치', d: '같은 적을 연달아 맞히면 피해 최대 +20%' },
      basic: 'Z를 누르고 있으면 연발 · 탄창 8발 · 다 쏘면 자동 장전',
      skills: [['A', '덫 볼트', '바닥에 박혀 밟으면 폭발'], ['S', '구르기 연사', '뒤로 구르며 볼트 두 번'], ['D', '급속 장전', '바로 장전 + 다음 탄창은 강화 볼트'], ['F', '볼트 폭풍', '제자리에서 2초 동안 20발 난사']] }]
};
/* ── 아렌 갈래 스킬 ── (동작 그림은 8-4 요청서로 받기 전까지 기존 그림을 이어 붙여 써요) */
const NO = { up: undefined, upTxt: undefined, pull: undefined, echo: undefined, final: undefined, boom: undefined, ghost: undefined, ring: undefined, finWave: undefined, wave: undefined, shoot: undefined, go: undefined, hop: undefined, charge: undefined, twister: undefined, gshock: undefined, finShock: undefined };
Object.assign(JOBS.aren[0], {   // 풍검사
  moves: {
    atk3: m => ({ finWave: { speed: 700, life: .3, scale: .7, dmg: 12, lift: 0, kb: 140, kind: 'swave' } }),   // 평타 마지막 타에 작은 검기
    s1: m => ({ ...NO, name: '질풍참', icon: 'dash', cd: 5, mp: 14, ...(SHEETS.aren.wind_A ? { frames: all('aren', 'wind_A'), hits: [4], go: [2, 4, 150] } : { frames: all('aren', 's1'), hits: [5], go: [2, 5, 150] }), fps: 14, ghost: true, dmg: 28, kb: 200, lift: 0, stun: .5, stop: .07, shake: 4, range: [-80, 96],
      finWave: { speed: 820, life: .45, scale: 1.25, dmg: 34, kb: 260, lift: 320, kind: 'swave' },
      up: { 3: { finWave: { speed: 820, life: .45, scale: 1.25, dmg: 30, kb: 260, lift: 320, kind: 'swave', n: 2 } }, 5: { finWave: { speed: 880, life: .55, scale: 1.7, dmg: 44, kb: 300, lift: 380, kind: 'swave', n: 2 } } },
      upTxt: { 3: '끝의 검기가 두 발 나간다', 5: '끝의 검기가 커지고 더 멀리 간다' } }),
    s5: m => ({ ...NO, name: '연속 검풍', icon: 'wave', cd: 4.5, mp: 14, ...(SHEETS.aren.wind_S ? { frames: all('aren', 'wind_S'), shoot: [2] } : { frames: m.frames, shoot: [4] }), fps: 14, dmg: 20, kb: 150, stun: .4, stop: .04, shake: 2,
      wave: { speed: 760, life: .5, n: 3, vys: [0, -70, 70], scale: .9 },
      up: { 3: { wave: { speed: 760, life: .5, n: 4, vys: [0, -70, 70, 0], scale: .9 } }, 5: { wave: { speed: 800, life: .55, n: 4, vys: [0, -70, 70, 0], scale: 1.3 }, lift: 280, kb: 200 } },
      upTxt: { 3: '검기가 네 발 나간다', 5: '검기가 커지고 적을 띄운다' } }),
    s3: m => ({ ...NO, name: '회오리 검기', icon: 'rise', cd: 4.5, mp: 14, ...(SHEETS.aren.wind_D ? { frames: all('aren', 'wind_D'), hits: [3] } : { frames: all('aren', 's3'), hits: [3] }), fps: 14, dmg: 26, kb: 40, lift: 700, stun: .6, stop: .08, shake: 4, range: [-5, 92],
      twister: { dur: 1.0, rx: 62, ry: 34, dmg: 7, lift: 240, off: 70 },
      up: { 3: { twister: { dur: 1.5, rx: 62, ry: 34, dmg: 7, lift: 240, off: 70 } }, 5: { twister: { dur: 1.5, rx: 84, ry: 40, dmg: 8, lift: 260, off: 70, pull: 160 } } },
      upTxt: { 3: '회오리가 더 오래 남는다', 5: '회오리가 커지고 둘레 적을 빨아들인다' } }),
    s4: m => ({ ...NO, name: '검기 폭풍', icon: 'spin', cd: 8, mp: 24, ...(SHEETS.aren.wind_F ? { frames: fr('wind_F', 0, 1, 3, [4, -1], 3, [4, -1], 2, 3, 5), hits: [3, 8] }   /* 6칸 그림: 뒤집은 칸으로 앞뒤를 번갈아 벤다 */ : { frames: all('aren', 's4'), hits: [3, 7] }), fps: 14, shoot: [4, 6], dmg: 16, kb: 120, stun: .4, stop: .04, shake: 3, range: [-90, 90], depthTol: 46, ring: true,
      wave: { speed: 620, life: .45, both: true, vys: [-130, 130], scale: .8 },
      up: { 3: { shoot: [3, 5, 7] }, 5: { wave: { speed: 660, life: .5, both: true, vys: [-130, 130], scale: 1.1 }, final: { dmg: 26, lift: 420, kb: 240, shake: 6, stop: .1 } } },
      upTxt: { 3: '검기를 세 번 뿌린다', 5: '검기가 커지고 마지막에 적을 띄운다' } })
  },
  traits: {
    s1: [{ n: '질풍 가속', d: '더 멀리 돌진하고, 돌진하는 동안 맞지 않아요', f: m => ({ go: [m.go[0], m.go[1], 200], inv: [m.go[0], m.go[1]] }) },
         { n: '파쇄 질풍', d: '끝의 검기에 맞은 적에게 표식', f: m => ({ finWave: { ...m.finWave, mark: true } }) }],
    s5: [{ n: '검풍 확산', d: '검기가 위아래로 더 넓게 퍼져요', f: m => ({ wave: { ...m.wave, vys: m.wave.vys.map(v => v * 1.8) } }) },
         { n: '파쇄 검풍', d: '맞은 적에게 표식 (4초 동안 받는 피해 +20%)', f: m => ({ mark: true }) }],
    s3: [{ n: '거대 회오리', d: '회오리가 커지고 0.4초 더 남아요', f: m => ({ twister: { ...m.twister, rx: m.twister.rx * 1.35, dur: m.twister.dur + .4 } }) },
         { n: '회오리 표식', d: '회오리 안의 적에게 표식', f: m => ({ twMark: true }) }],
    s4: [{ n: '폭풍 가속', d: '쿨타임 -30%', f: m => ({ cd: m.cd * .7 }) },
         { n: '폭풍의 눈', d: '시작할 때 둘레 적을 끌어모아요', f: m => ({ pull: 200 }) }]
  },
  awk: { sty: 'storm', pose: 'wind_F', name: '천공검풍', col: '#7fd8ff', col2: '#e6f8ff', hits: [1.0, 1.08, 1.16, 1.24, 1.32, 1.4, 1.48, 1.56, 1.64], hitK: .95, fin: 1.9, finK: 1.1 }
});
Object.assign(JOBS.aren[1], {   // 광검사
  moves: {
    s1: m => ({ ...NO, name: '대지 가르기', icon: 'rise', cd: 5.5, mp: 16, ...(SHEETS.aren.heavy_A ? { frames: all('aren', 'heavy_A'), go: [2, 5, 150], hits: [5] } : { frames: [...fr('jumpatk', 0, 1, 2, 3), ...fr('stomp', 3, 4, 5)], go: [1, 5, 150], hits: [6] }), fps: 12, hop: 560, dmg: 30, kb: 240, lift: 420, stun: .6, stop: .12, shake: 8, heavy: true, range: [-60, 110], arc: { r: 100, a0: -.3, a1: .9 },
      boom: { rx: 120, ry: 48, dmg: 20, lift: 340, col: '#ffb05a' },
      up: { 3: { finShock: { speed: 520, life: .55, scale: 1, dmg: 22, lift: 300, kb: 120 } }, 5: { finShock: { speed: 540, life: .7, scale: 1.3, dmg: 30, lift: 360, kb: 140 }, boom: { rx: 150, ry: 56, dmg: 26, lift: 380, col: '#ffb05a' } } },
      upTxt: { 3: '내려찍은 자리에서 충격파가 나간다', 5: '충격파와 폭발이 커진다' } }),
    s5: m => ({ ...NO, name: '굉파', icon: 'wave', cd: 4.5, mp: 14, ...(SHEETS.aren.heavy_S ? { frames: all('aren', 'heavy_S'), shoot: [3] } : { frames: all('aren', 'stomp'), shoot: [4] }), fps: 12, dmg: 30, kb: 160, lift: 360, stun: .5, stop: .08, shake: 6, heavy: true,
      gshock: { speed: 520, life: .8, scale: 1.1 },
      up: { 3: { gshock: { speed: 540, life: .9, scale: 1.1, n: 2 } }, 5: { gshock: { speed: 560, life: 1.0, scale: 1.5, n: 2 }, dmg: 36 } },
      upTxt: { 3: '충격파가 두 줄로 나간다', 5: '충격파가 커지고 더 멀리 간다' } }),
    s3: m => ({ ...NO, name: '들어치기', icon: 'rise', cd: 4, mp: 12, ...(SHEETS.aren.heavy_D ? { frames: all('aren', 'heavy_D'), hits: [2] } : { frames: all('aren', 's3'), hits: [3] }), fps: 14, dmg: 24, kb: 40, lift: 640, stun: .6, stop: .09, shake: 4, heavy: true, range: [-5, 96],
      echo: { delay: .42, mul: 1.1, fx: 'pillar', lift: 0, kb: 120, m: { spike: true, shake: 9, stop: .1 } },
      up: { 3: { echo: { delay: .42, mul: 1.4, fx: 'pillar', lift: 0, kb: 120, m: { spike: true, shake: 9, stop: .1 } } }, 5: { pull: 170 } },
      upTxt: { 3: '내리찍기가 더 세진다', 5: '앞쪽 적을 끌어와서 띄운다' } }),
    s4: m => ({ ...NO, name: '차지 회전', icon: 'spin', cd: 8, mp: 24, ...(SHEETS.aren.heavy_F ? { frames: all('aren', 'heavy_F'), hits: [4, 6, 7] } : { frames: all('aren', 's4'), hits: [4, 6, 8] }), fps: 14, charge: { loop: [2, 3], max: 1.2, k: 1.0 }, dmg: 20, kb: 80, stun: .45, stop: .06, shake: 3, heavy: true, range: [-100, 100], depthTol: 50, ring: true,
      boomFull: { rx: 150, ry: 60, dmg: 36, lift: 420, col: '#ffb05a' },
      up: { 3: { charge: { loop: [2, 3], max: .9, k: 1.0 } }, 5: { hits: [4, 5, 6, 7, 8], dmg: 16 } },
      upTxt: { 3: '더 빨리 모인다', 5: '다섯 바퀴 돈다' } })
  },
  traits: {
    s1: [{ n: '굉음 착지', d: '착지 폭발이 30% 커지고 30% 더 아파요', f: m => ({ boom: { ...m.boom, rx: m.boom.rx * 1.3, dmg: Math.round(m.boom.dmg * 1.3) } }) },
         { n: '연속 가르기', d: '쿨타임 -25%', f: m => ({ cd: m.cd * .75 }) }],
    s5: [{ n: '무거운 굉파', d: '충격파 피해 +30%', f: m => ({ dmg: Math.round(m.dmg * 1.3) }) },
         { n: '파쇄 굉파', d: '맞은 적에게 표식 (4초 동안 받는 피해 +20%)', f: m => ({ mark: true }) }],
    s3: [{ n: '대지 강타', d: '내리찍기 피해 +40%', f: m => ({ echo: { ...m.echo, mul: m.echo.mul * 1.4 } }) },
         { n: '빠른 들어치기', d: '쿨타임 -25%', f: m => ({ cd: m.cd * .75 }) }],
    s4: [{ n: '순간 집중', d: '모으는 시간 -40%', f: m => ({ charge: { ...m.charge, max: m.charge.max * .6 } }) },
         { n: '진동 회전', d: '덜 모아도 마지막에 둘레가 터져요', f: m => ({ boomAny: { ...m.boomFull, dmg: Math.round(m.boomFull.dmg * .7) } }) }]
  },
  awk: { sty: 'slam', pose: 'heavy_A', name: '굉천일격', col: '#ffb05a', col2: '#fff0d0', hits: [1.1, 1.45], hitK: 2.2, fin: 1.85, finK: 1.7 }
});
JOBS.aren[0].skills = [['A', '질풍참', '짧게 돌진하고 끝에 큰 검기'], ['S', '연속 검풍', '검기 3연발 · 위아래로 퍼짐'], ['D', '회오리 검기', '솟는 회오리가 적을 공중에 묶음'], ['F', '검기 폭풍', '돌면서 앞뒤로 검기를 뿌림']];
JOBS.aren[0].passive = { n: '바람의 칼날', d: '검기 피해 +15% · 더 멀리 · 평타 3타에 작은 검기' };
/* ── 무진 갈래 스킬 ── */
const NO_MJ = { ...NO, tp: undefined, tpChain: undefined, tpF: undefined, tpNone: undefined, parry: undefined, parryMp: undefined, parryCd: undefined, parryWide: undefined, flashLine: undefined, xslash: undefined, inv: undefined, hold: undefined, reDash: undefined };
Object.assign(JOBS.mujin[0], {   // 영검객
  moves: {
    s5: m => ({ ...NO_MJ, name: '그림자 도약', icon: 'shadow', cd: 5, mp: 12, ...(SHEETS.mujin.shade_A ? { frames: all('mujin', 'shade_A'), tpF: 3, hits: [4] } : { frames: m.frames, tpF: 4, hits: m.hits }), fps: 14, inv: [2, 5], tp: 420, tpNone: 220, ghost: true, tpChain: 2,
      dmg: 26, kb: 160, stun: .6, stop: .09, shake: 4, pierceGuard: true, range: [-10, 100], arc: m.arc,
      up: { 3: { tpChain: 3 }, 5: { echo: { delay: .3, mul: .5, fx: 'cut' } } },
      upTxt: { 3: '세 번째 적까지 파고든다', 5: '지나간 자리에 잔상 베기가 한 번 더' } }),
    s2: m => ({ ...NO_MJ, name: '그림자 반격', icon: 'parry', cd: 5, mp: 10, ...(SHEETS.mujin.shade_S ? { frames: all('mujin', 'shade_S'), inv: [1, 4], hits: [4] } : { frames: all('mujin', 's2'), inv: [1, 5], hits: [5] }), fps: 12, parry: true, dmg: 30, kb: 240, lift: 200, stun: .6, stop: .1, shake: 4, range: [-10, 100], arc: m.arc,
      parryBoom: { rx: 140, ry: 52, dmg: 34, lift: 300, col: '#b48cff' },
      up: { 3: { parryMp: 15 }, 5: { parryBoom: { rx: 180, ry: 62, dmg: 44, lift: 360, col: '#b48cff' } } },
      upTxt: { 3: '흘려내면 MP 15 회복', 5: '그림자 폭발이 커진다' } }),
    s3: m => ({ ...NO_MJ, name: '영일섬', icon: 'iaido', cd: 6.5, mp: 20, ...(SHEETS.mujin.shade_D ? { frames: [0, 1, 2, 2, 3, 4, 5, 7].map(i => ['shade_D', i]), go: [3, 5, 280], inv: [3, 6] } : { frames: all('mujin', 's3'), go: [4, 5, 280], inv: [4, 6] }), fps: 14, hits: [5], ghost: true, dmg: 48, kb: 300, stun: .7, stop: .14, shake: 7, heavy: true, range: [-300, 140], flashLine: true, snd: 'flash', mark: true,
      up: { 3: { dmg: 56 }, 5: { echo: { delay: .4, mul: .45, fx: 'line' } } },
      upTxt: { 3: '일섬 피해 +17%', 5: '0.4초 뒤 벤 선이 한 번 더 터진다' } }),
    s4: m => ({ ...NO_MJ, name: '분신 난무', icon: 'flurry', cd: 9, mp: 26, frames: all('mujin', 's4'), fps: 14, hits: [3, 5, 7, 9], dmg: 15, kb: 40, stun: .45, stop: .05, shake: 2, range: [-110, 112], depthTol: 44, xslash: true, clones: true,
      echo: { delay: .12, mul: .45, fx: 'cut' }, final: { lift: 520, kb: 260, shake: 6, stop: .1 },
      up: { 3: { hits: [3, 4, 5, 6, 7, 9], dmg: 12 }, 5: { echo: { delay: .12, mul: .65, fx: 'cut' } } },
      upTxt: { 3: '여섯 번 벤다', 5: '분신의 베기가 세진다' } })
  },
  traits: {
    s5: [{ n: '깊은 그림자', d: '더 멀리 파고들고 한 명 더 이어가요', f: m => ({ tp: Math.round(m.tp * 1.3), tpChain: m.tpChain + 1 }) },
         { n: '그림자 표식', d: '맞은 적에게 표식 (4초 동안 받는 피해 +20%)', f: m => ({ mark: true }) }],
    s2: [{ n: '그림자 폭발', d: '흘려낼 때 터지는 폭발 피해 +50% · 표식', f: m => ({ parryBoom: { ...m.parryBoom, dmg: Math.round(m.parryBoom.dmg * 1.5), mark: true } }) },
         { n: '끝없는 그림자', d: '흘려내면 쿨타임이 절반으로', f: m => ({ parryCd: .5 }) }],
    s3: [{ n: '그림자 일섬', d: '피해 +30%', f: m => ({ dmg: Math.round(m.dmg * 1.3) }) },
         { n: '빠른 일섬', d: '쿨타임 -20%', f: m => ({ cd: m.cd * .8 }) }],
    s4: [{ n: '분신 강화', d: '분신의 베기 피해 +50%', f: m => ({ echo: { ...m.echo, mul: m.echo.mul * 1.5 } }) },
         { n: '그림자 흡수', d: '준 피해의 10%만큼 HP를 회복해요', f: m => ({ leech: .1 }) }]
  },
  awk: { sty: 'clones', pose: 'shade_s4', name: '영겁분신참', col: '#9a6aff', col2: '#e6dcff', hits: [1.62, 1.66, 1.7, 1.74, 1.78, 1.82], hitK: .9, fin: 1.95, finK: 1.15 }
});
Object.assign(JOBS.mujin[1], {   // 광도객
  moves: {
    s5: m => ({ ...NO_MJ, name: '광풍 돌격', icon: 'dash', cd: 5, mp: 14, ...(SHEETS.mujin.frenzy_A ? { frames: all('mujin', 'frenzy_A'), hits: [3], go: [1, 3, 170] } : { frames: all('mujin', 's1'), hits: [4], go: [1, 4, 170] }), fps: 16, ghost: true, reDash: 3, dmg: 26, kb: 160, stun: .45, stop: .06, shake: 3, range: [-60, 100], arc: { r: 90, a0: -.5, a1: .6 }, blade: 12,
      up: { 3: { dmg: 31 }, 5: { reDash: 4 } },
      upTxt: { 3: '돌격 피해 +20%', 5: '네 번까지 이어진다' } }),
    s2: m => ({ ...NO_MJ, name: '피의 반격', icon: 'parry', cd: 5, mp: 10, ...(SHEETS.mujin.frenzy_S ? { frames: all('mujin', 'frenzy_S'), hits: [4] } : { frames: all('mujin', 's2'), hits: [5] }), fps: 12, inv: [1, 4], parry: true, dmg: 34, kb: 240, lift: 200, stun: .6, stop: .1, shake: 4, range: [-10, 100], arc: m.arc,
      parryHeal: .08, parryRage: 4,
      up: { 3: { parryMp: 15 }, 5: { parryRage: 6, parryWide: true } },
      upTxt: { 3: '흘려내면 MP 15 회복', 5: '광폭이 6초로 · 반격이 앞뒤로' } }),
    s3: m => ({ ...NO_MJ, name: '열도', icon: 'flurry', cd: 6, mp: 18, ...(SHEETS.mujin.frenzy_D ? { frames: all('mujin', 'frenzy_D'), fps: 15, hits: [2, 3, 4, 6, 8], go: [1, 8, 200] } : { frames: [...fr('atk1', 1, 2, 3), ...fr('atk2', 1, 2, 3), ...fr('atk1', 1, 2, 3), ...fr('atk3', 3, 4)], fps: 18, hits: [2, 4, 6, 8, 10], go: [1, 10, 200] }), dmg: 17, kb: 30, stun: .4, stop: .04, shake: 2, range: [-90, 104], arc: { r: 90, a0: -1.2, a1: 1.0 }, blade: 11,
      final: { dmg: 30, kb: 300, lift: 360, shake: 5, stop: .1 },
      up: SHEETS.mujin.frenzy_D ? { 3: { go: [1, 8, 260] }, 5: { hits: [2, 3, 4, 5, 6, 7, 8, 9], dmg: 13 } } : { 3: { go: [1, 10, 260] }, 5: { hits: [2, 3, 4, 5, 6, 7, 8, 10], dmg: 13 } },
      upTxt: { 3: '더 멀리 베어 나간다', 5: '여덟 번 벤다' } }),
    s4: m => ({ ...NO_MJ, name: '끝없는 난무', icon: 'flurry', cd: 9, mp: 20, frames: all('mujin', 's4'), fps: 14, hits: [3, 5, 7, 9], dmg: 17, kb: 40, stun: .45, stop: .05, shake: 2, range: [-20, 112], depthTol: 40, xslash: true,
      hold: { loop: [3, 8], max: 4, mp: 6 }, final: { lift: 520, kb: 260, shake: 6, stop: .1 },
      up: { 3: { hold: { loop: [3, 8], max: 6, mp: 6 } }, 5: { finWave: { speed: 680, life: .55, scale: 1.3, dmg: 30, kb: 260, lift: 380 } } },
      upTxt: { 3: '여섯 번까지 이어진다', 5: '마지막에 X자 검기가 날아간다' } })
  },
  traits: {
    s5: [{ n: '끝없는 돌격', d: '한 번 더 이어서 돌격해요', f: m => ({ reDash: m.reDash + 1 }) },
         { n: '광풍 가속', d: '쿨타임 -30%', f: m => ({ cd: m.cd * .7 }) }],
    s2: [{ n: '피의 축복', d: '흘려낼 때 회복이 두 배', f: m => ({ parryHeal: m.parryHeal * 2 }) },
         { n: '광폭 반격', d: '반격 피해 +50%', f: m => ({ dmg: Math.round(m.dmg * 1.5) }) }],
    s3: [{ n: '열도 가속', d: '피해 +20%', f: m => ({ dmg: Math.round(m.dmg * 1.2) }) },
         { n: '피의 열도', d: '준 피해의 10%만큼 HP를 회복해요', f: m => ({ leech: .1 }) }],
    s4: [{ n: '끝없는 광란', d: '네 번 더 이어갈 수 있어요', f: m => ({ hold: { ...m.hold, max: m.hold.max + 4 } }) },
         { n: '광란 절약', d: '이어갈 때 드는 MP -40%', f: m => ({ hold: { ...m.hold, mp: Math.round(m.hold.mp * .6) } }) }]
  },
  awk: { sty: 'frenzy', pose: 'frenzy_s4', name: '광혈난무', col: '#ff6a6a', col2: '#ffe0e0', hits: [1.62, 1.65, 1.68, 1.71, 1.74, 1.77, 1.8, 1.83, 1.86], hitK: .8, fin: 1.95, finK: 1.1 }
});
JOBS.mujin[0].skills = [['A', '그림자 도약', '가까운 적 뒤로 연달아 순간이동하며 베기'], ['S', '그림자 반격', '흘려내면 둘레에 그림자 폭발'], ['D', '영일섬', '멀리 가로지르는 일섬 · 맞은 적에 표식'], ['F', '분신 난무', '베는 곳마다 분신이 한 번 더 벰']];
JOBS.mujin[1].skills = [['A', '광풍 돌격', 'A를 다시 누르면 돌진베기 3연속'], ['S', '피의 반격', '흘려내면 HP 회복 + 4초 광폭(+20% 빨라짐)'], ['D', '열도', '앞으로 나아가며 빠른 5연속 베기'], ['F', '끝없는 난무', 'F를 누르고 있는 동안 MP를 쓰며 계속']];
JOBS.mujin[1].passive = { n: '광기', d: '콤보 1당 1% 빨라짐(최대 +30%) · 피해의 3% 흡혈' };
/* ── 세린 갈래 스킬 ── */
const NO_SR = { ...NO_MJ, vine: undefined, spread: undefined, rain: undefined, rainArea: undefined, rainFin: undefined, boomFull: undefined, boomHit: undefined, arrow: undefined };
Object.assign(JOBS.serin[0], {   // 명궁
  moves: {
    s5: m => ({ ...NO_SR, name: '속박 화살', icon: 'vine', cd: 6, mp: 14, ...(SHEETS.serin.bow_A ? { frames: all('serin', 'bow_A'), shoot: [4] } : { frames: m.frames, shoot: [5] }), fps: 14, dmg: 46, kb: 0, stun: .4, stop: .05, shake: 1, rootHit: 1.8, arrow: { speed: 980, life: .7, pierce: true },
      up: { 3: { rootHit: 2.6 }, 5: { rootVuln: .2 } },
      upTxt: { 3: '더 오래 묶는다', 5: '묶인 적은 받는 피해 +20%' } }),
    s2: m => ({ ...NO_SR, name: '바람 화살', icon: 'flip', cd: 5, mp: 12, ...(SHEETS.serin.bow_S ? { frames: all('serin', 'bow_S'), inv: [2, 5], go: [2, 5, -150], shoot: [4] } : { frames: all('serin', 's2'), inv: [2, 6], go: [2, 6, -150], shoot: [5] }), fps: 14, spread: 3, dmg: 18, kb: 220, lift: 160, stun: .5, stop: .05, shake: 2, arrow: { speed: 1000, life: .65, pierce: true },
      up: { 3: { spread: 5, dmg: 15 }, 5: { arrow: { speed: 1050, life: .75, pierce: true, big: true }, kb: 280 } },
      upTxt: { 3: '화살 다섯 발', 5: '꿰뚫는 큰 화살이 된다' } }),
    s3: m => ({ ...NO_SR, name: '일격 저격', icon: 'charge', cd: 7, mp: 22, ...(SHEETS.serin.bow_D ? { frames: all('serin', 'bow_D'), charge: { loop: [4, 5], max: 1.6, k: 2.4 } } : { frames: all('serin', 's3'), charge: { loop: [3, 5], max: 1.6, k: 2.4 } }), fps: 14, shoot: [6], dmg: 30, kb: 380, lift: 260, stun: .7, stop: .1, shake: 4, heavy: true, fullCrit: true, fullPierce: true, arrow: { speed: 1300, life: .7, pierce: false, big: true },
      up: { 3: { charge: { loop: SHEETS.serin.bow_D ? [4, 5] : [3, 5], max: 1.2, k: 2.4 } }, 5: { boomFull: { rx: 130, ry: 50, dmg: 44, lift: 400, col: '#fff0a0' } } },
      upTxt: { 3: '다 모으는 시간 1.6초 → 1.2초', 5: '다 모아 쏘면 맞은 자리가 터진다' } }),
    s4: m => ({ ...NO_SR, name: '유성 화살', icon: 'rain', cd: 9, mp: 26, ...(SHEETS.serin.bow_F ? { frames: all('serin', 'bow_F'), rain: [4] } : { frames: all('serin', 's4'), rain: [5] }), fps: 12, rainArea: { count: 6, from: 120, to: 340, dur: .4 }, dmg: 14, kb: 40, stun: .35, stop: .02, pierceGuard: true,
      rainFin: { rx: 170, ry: 64, dmg: 70, lift: 440, col: '#c8ffb0' },
      up: { 3: { rainFin: { rx: 200, ry: 72, dmg: 84, lift: 460, col: '#c8ffb0' } }, 5: { rainArea: { count: 14, from: 80, to: 400, dur: .6 } } },
      upTxt: { 3: '유성 폭발이 커진다', 5: '작은 화살도 더 많이 떨어진다' } })
  },
  traits: {
    s5: [{ n: '긴 속박', d: '1초 더 묶어요', f: m => ({ rootHit: m.rootHit + 1 }) },
         { n: '가시 속박', d: '맞은 적에게 표식 (4초 동안 받는 피해 +20%)', f: m => ({ mark: true }) }],
    s2: [{ n: '바람 가속', d: '쿨타임 -40%', f: m => ({ cd: m.cd * .6 }) },
         { n: '폭풍 화살', d: '화살이 두 발 더 나가요', f: m => ({ spread: (m.spread || 1) + 2 }) }],
    s3: [{ n: '빠른 집중', d: '힘을 모으는 시간 -30%', f: m => ({ charge: { ...m.charge, max: m.charge.max * .7 } }) },
         { n: '관통 폭발', d: '맞은 자리에서 폭발해 둘레 적을 띄워요', f: m => ({ boomHit: { rx: 110, ry: 46, dmg: 30, lift: 300, col: '#fff0a0' } }) }],
    s4: [{ n: '유성우', d: '작은 화살이 두 배로 떨어져요', f: m => ({ rainArea: { ...m.rainArea, count: m.rainArea.count * 2 } }) },
         { n: '거대 유성', d: '유성 폭발이 30% 커지고 30% 더 아파요', f: m => ({ rainFin: { ...m.rainFin, rx: m.rainFin.rx * 1.3, dmg: Math.round(m.rainFin.dmg * 1.3) } }) }]
  },
  awk: { sty: 'meteor', pose: 'bow_F', name: '천궁관통', col: '#9fe07a', col2: '#f0ffe0', rain: [1.0, 1.7, 30], fin: 1.95, finK: 1.5 }
});
Object.assign(JOBS.serin[1], {   // 석궁사
  moves: {
    as: m => SHEETS.serin.xbow_as ? { frames: all('serin', 'xbow_as'), shoot: [2, 4, 6] } : {},   // 공중 연사: 석궁 그림
    atk1: m => ({ label: '연발', frames: rowOr('serin', 'xbow_atk1', fr('atk1', 2, 3, 4)), fps: 16, shoot: [2], cancelF: 2, next: 'atk1', autoFire: true, bolt: true, dmg: 8, kb: 60, stun: .25, stop: .02, arrow: { speed: 1050, life: .55 }, powerBoom: { rx: 70, ry: 32, dmg: 12, lift: 0, kb: 160, col: '#ffd84a' } }),
    s5: m => ({ ...NO_SR, name: '덫 볼트', icon: 'vine', cd: 6, mp: 12, ...(SHEETS.serin.xbow_A ? { frames: all('serin', 'xbow_A'), shoot: [3] } : SHEETS.serin.xbow_atk1 ? { frames: fr('xbow_atk1', 0, 0, 1, 1, 2, 3), shoot: [3] } : { frames: m.frames, shoot: [5] }), fps: 14, dmg: 10, kb: 100, stun: .4, stop: .05, shake: 1, arrow: { speed: 700, life: .32 },
      trap: { rx: 110, ry: 44, dmg: 12, lift: 380, col: '#ff8a5a' },
      up: { 3: { trap: { rx: 130, ry: 50, dmg: 15, lift: 400, col: '#ff8a5a' } }, 5: { spread: 2 } },
      upTxt: { 3: '덫 폭발이 커진다', 5: '덫 볼트 두 발' } }),
    s2: m => ({ ...NO_SR, name: '구르기 연사', icon: 'flip', cd: 5, mp: 10, ...(SHEETS.serin.xbow_S ? { frames: all('serin', 'xbow_S'), inv: [1, 4], go: [1, 3, -170] } : { frames: all('serin', 's2'), inv: [2, 6], go: [2, 6, -170] }), fps: 14, shoot: [4, 6], spread: 2, fanK: .55, dmg: 9, kb: 120, stun: .4, stop: .03, shake: 1, arrow: { speed: 1050, life: .55 },
      up: { 3: { spread: 3 }, 5: { dmg: 11, lift: 200 } },
      upTxt: { 3: '한 번에 세 발씩', 5: '볼트가 세지고 적을 띄운다' } }),
    s3: m => ({ ...NO_SR, name: '급속 장전', icon: 'charge', cd: 8, mp: 14, frames: rowOr('serin', 'xbow_D', fr('s3', 0, 1, 2, 3)), fps: 12, reloadNow: 8, dmg: 0, hits: [],
      up: { 3: { cd: 7 }, 5: { reloadNow: 12 } },
      upTxt: { 3: '쿨타임 -1초', 5: '강화 볼트 12발' } }),
    s4: m => ({ ...NO_SR, name: '볼트 폭풍', icon: 'rain', cd: 9, mp: 26, frames: Array.from({ length: 20 }, (_, i) => SHEETS.serin.xbow_F ? ['xbow_F', i % 6] : ['atk1', 2 + (i % 2)]), fps: 10, shoot: Array.from({ length: 20 }, (_, i) => i + 1), spray: 90, dmg: 6.5, kb: 70, stun: .3, stop: .01, shake: 1, arrow: { speed: 1100, life: .55 },
      up: { 3: { dmg: 8.2 }, 5: { arrow: { speed: 1100, life: .6, pierce: true } } },
      upTxt: { 3: '볼트 피해 +25%', 5: '볼트가 꿰뚫는다' } })
  },
  traits: {
    s5: [{ n: '큰 덫', d: '덫 폭발이 30% 커지고 30% 더 아파요', f: m => ({ trap: { ...m.trap, rx: m.trap.rx * 1.3, dmg: Math.round(m.trap.dmg * 1.3) } }) },
         { n: '가시 덫', d: '덫에 맞은 적에게 표식', f: m => ({ mark: true }) }],
    s2: [{ n: '구르기 가속', d: '쿨타임 -40%', f: m => ({ cd: m.cd * .6 }) },
         { n: '산탄', d: '한 번에 두 발 더', f: m => ({ spread: (m.spread || 1) + 2 }) }],
    s3: [{ n: '확장 탄창', d: '강화 볼트 +4발', f: m => ({ reloadNow: m.reloadNow + 4 }) },
         { n: '빠른 손', d: '쿨타임 -30%', f: m => ({ cd: m.cd * .7 }) }],
    s4: [{ n: '폭풍 강화', d: '볼트 피해 +30%', f: m => ({ dmg: Math.round(m.dmg * 1.3) }) },
         { n: '연사 가속', d: '쿨타임 -25%', f: m => ({ cd: m.cd * .75 }) }]
  },
  awk: { sty: 'barrage', pose: 'xbow_F', name: '연노난사', col: '#e0c070', col2: '#fff4d8', rain: [1.0, 1.9, 56], fin: 2.0, finK: 1.2 }
});
JOBS.serin[0].skills = [['A', '속박 화살', '꿰뚫으며 맞은 적을 모두 묶음'], ['S', '바람 화살', '뒤로 빠지며 3갈래 관통 화살'], ['D', '일격 저격', '최대로 모으면 화면 끝까지 관통 + 치명 확정'], ['F', '유성 화살', '큰 화살이 떨어져 크게 폭발']];
JOBS.serin[1].skills = [['A', '덫 볼트', '바닥에 박혀 밟으면 폭발 (최대 3개)'], ['S', '구르기 연사', '뒤로 구르며 볼트 두 번 · 한 번에 2발'], ['D', '급속 장전', '바로 장전 + 강화 볼트 8발 (꿰뚫고 터짐)'], ['F', '볼트 폭풍', '제자리에서 2초 동안 20발 난사']];
let JOB_TRY = '';
/* ───────── 10-6 전직 3단계: 밸런스 · 갈래 성장 · 뽑기 보너스 ─────────
   JOB_BAL[갈래][기술] = 피해 배율 dk (startMove가 p.dmgMul에 곱함 → 그 기술의 검기 · 화살 · 폭발까지)
   lvt: Lv22 · 25 · 28 · 30에 열리는 갈래 성장 (mv: 기술 이름 또는 '*'(모든 스킬) → 덮어쓸 값, awk: 각성기 배율)
   nb: 뽑기 새 스킬(n_*)에 붙는 갈래 보너스 */
const JOB_BAL = {
  wind: { s4: 1.35 },
  heavy: { atk1: 1.35, atk2: 1.35, atk3: 1.35, s1: 1.3, s3: 1.4, s4: 1.55 },
  shade: { atk1: 1.1, atk2: 1.1, atk3: 1.1, s5: 1.25, s4: 1.3 },
  frenzy: { s3: 1.5 },
  bow: { s5: 1.35, s4: 1.4 },
  xbow: { atk1: 1.6, s2: 3.3 },
};
const JOB_LVT = [22, 25, 28, 30];
const dkx = k => m => ({ dk: (m.dk || 1) * k });
const AWK30 = (n) => ({ L: 30, n, d: '각성기 피해 +30%', awk: 1.3 });
const JOB_LVTS = {
  wind: [{ L: 22, n: '바람길', d: '모든 스킬 쿨타임 -10%', mv: { '*': m => ({ cd: m.cd * .9 }) } },
    { L: 25, n: '날 선 검기', d: '평타 3타 검기 피해 +50%', mv: { atk3: m => m.finWave ? { finWave: { ...m.finWave, dmg: Math.round(m.finWave.dmg * 1.5) } } : {} } },
    { L: 28, n: '폭풍 심화', d: '검기 폭풍 피해 +25%', mv: { s4: dkx(1.25) } }, AWK30('천공 각성')],
  heavy: [{ L: 22, n: '무쇠 팔', d: '모든 스킬 피해 +10%', mv: { '*': dkx(1.1) } },
    { L: 25, n: '대지 진동', d: '굉파 충격파가 한 줄 더 나가요', mv: { s5: m => m.gshock ? { gshock: { ...m.gshock, n: (m.gshock.n || 1) + 1 } } : {} } },
    { L: 28, n: '단단한 손잡이', d: '차지 회전 모으는 시간 -30%', mv: { s4: m => m.charge ? { charge: { ...m.charge, max: m.charge.max * .7 } } : {} } }, AWK30('굉천 각성')],
  shade: [{ L: 22, n: '그림자 칼날', d: '표식 적에게 스킬 피해 +10%', mv: { '*': () => ({ markK: .1 }) } },
    { L: 25, n: '그림자 걸음', d: '그림자 도약 쿨타임 -25%', mv: { s5: m => ({ cd: m.cd * .75 }) } },
    { L: 28, n: '영일섬 심화', d: '영일섬 피해 +20%', mv: { s3: dkx(1.2) } }, AWK30('무영 각성')],
  frenzy: [{ L: 22, n: '광기 절약', d: '모든 스킬 마력 -15%', mv: { '*': m => ({ mp: Math.round(m.mp * .85) }) } },
    { L: 25, n: '피의 맛', d: '열도 피해의 10%만큼 HP 회복', mv: { s3: m => ({ leech: Math.max(m.leech || 0, .1) }) } },
    { L: 28, n: '끝없는 광기', d: '끝없는 난무 피해 +20%', mv: { s4: dkx(1.2) } }, AWK30('광란 각성')],
  bow: [{ L: 22, n: '매의 눈', d: '화살이 25% 더 멀리 날아가요', mv: { '*': m => m.arrow ? { arrow: { ...m.arrow, life: (m.arrow.life || .6) * 1.25 } } : {} } },
    { L: 25, n: '바람 화살 강화', d: '바람 화살이 두 발 더 나가요', mv: { s2: m => ({ spread: (m.spread || 1) + 2 }) } },
    { L: 28, n: '빠른 조준', d: '일격 저격 모으는 시간 -30%', mv: { s3: m => m.charge ? { charge: { ...m.charge, max: m.charge.max * .7 } } : {} } }, AWK30('천궁 각성')],
  xbow: [{ L: 22, n: '강철 볼트', d: '평타 볼트 피해 +15%', mv: { atk1: dkx(1.15) } },
    { L: 25, n: '덫 장인', d: '덫 볼트 쿨타임 -25%', mv: { s5: m => ({ cd: m.cd * .75 }) } },
    { L: 28, n: '연사 숙련', d: '구르기 연사 피해 +25%', mv: { s2: dkx(1.25) } }, AWK30('연노 각성')],
};
const JOB_NB = {
  wind: { n: '바람 끝', d: '뽑기 스킬 마지막 타격에 작은 검기가 나가요', f: m => m.finWave ? {} : { finWave: { speed: 760, life: .4, scale: .8, dmg: 16, kb: 160, lift: 0, kind: 'swave' } } },
  heavy: { n: '무거운 손', d: '뽑기 스킬 피해 +15% · 마지막에 작은 충격 폭발', f: m => ({ dk: (m.dk || 1) * 1.15, ...(m.boom ? {} : { boom: { rx: 90, ry: 40, dmg: 14, lift: 200, col: '#ffb05a' } }) }) },
  shade: { n: '그림자 낙인', d: '뽑기 스킬에 맞은 적에게 표식', f: () => ({ mark: true }) },
  frenzy: { n: '광속', d: '뽑기 스킬 동작 15% 빠르게 · 쿨타임 -10%', f: m => ({ fps: m.fps * 1.15, cd: m.cd * .9 }) },
  bow: { n: '꿰뚫는 활', d: '뽑기 화살이 꿰뚫고 20% 더 멀리 (화살 없으면 피해 +10%)', f: m => m.arrow ? { arrow: { ...m.arrow, pierce: true, life: (m.arrow.life || .6) * 1.2 } } : { dk: (m.dk || 1) * 1.1 } },
  xbow: { n: '추가 볼트', d: '뽑기 화살이 한 발 더 (화살 없으면 피해 +10%)', f: m => m.arrow ? { spread: (m.spread || 1) + 1 } : { dk: (m.dk || 1) * 1.1 } },
};
for (const id of ORDER) for (const b of JOBS[id]) { b.lvt = JOB_LVTS[b.id]; b.nb = JOB_NB[b.id]; }
const jobLvt = (id, job, plv) => { const b = jobOf(id, job); return b && b.lvt ? b.lvt.filter(t => plv >= t.L) : []; };
const awkK = () => { const s = (SAVE.slots && SAVE.slots[SAVE.cur]) || {}; return jobLvt(CH.id, curJob(), s.lv || 1).reduce((k, t) => k * (t.awk || 1), 1); };
   // 체험 방·전직 시험에서 잠깐 쓰는 갈래
const jobOf = (id, j) => (JOBS[id] || []).find(b => b.id === j) || null;
const curJob = () => (typeof CH !== 'undefined' && CH && (JOB_TRY || ((SAVE.slots && SAVE.slots[SAVE.cur]) || {}).job)) || '';
const myJob = () => CH ? jobOf(CH.id, curJob()) : null;
const jobName = () => { const b = myJob(); return b ? b.name : CH.job; };
const jobColor = () => { const b = myJob(); return b ? b.color : CH.color; };
const awkOf = () => { const b = myJob(); return b && b.awk ? { ...AWK[CH.id], ...b.awk } : AWK[CH.id]; };
const jobIs = id => curJob() === id;
// 갈래 모습: 전직하면 <갈래>_<줄> 그림이 있는 줄은 모두 그 그림으로 바꿔 그려요 (석궁사처럼 갈래마다 새 모습)
const JOB_ROWS_ALL = ['idle', 'walk', 'run', 'jump', 'backstep', 'atk1', 'atk2', 'atk3', 'hit', 'down', 'getup', 'victory', 'dashatk', 'jumpatk', 'grab', 'as', 'stomp', 'awk', 's1', 's2', 's3', 's4', 's5'];
const JOB_ROWS = { xbow: ['idle', 'walk', 'run', 'jump', 'backstep', 'hit', 'down', 'getup', 'victory', 'dashatk', 'jumpatk', 'grab', 'stomp', 'n_venom', 'n_whirl'] };
// 갈래 모습인데 그 갈래 그림이 아직 없는 새 스킬: 옛 모습으로 바뀌지 않게 갈래의 비슷한 기본 동작을 빌려요
const JOB_NFALL = {
  aren: { n_thrust: 'atk3', n_swords: 'victory', n_dive: 'jumpatk', n_guard: 'atk2', n_lance: 'dashatk', n_ward: 'victory' },
  mujin: { n_star: 'atk1', n_gale: 'dashatk', n_trip: 'atk2', n_smoke: 'backstep', n_btrap: 'atk1', n_clone: 'victory' },
  serin: { n_pierce: 'atk1', n_whirl: 'atk1', n_venom: 'atk1', n_rope: 'atk1', n_bomb: 'backstep', n_hawk: 'victory' },
};
const jobLook = (id, j) => !!(j && SHEETS[id] && SHEETS[id][j + '_idle']);   // 이 갈래에 새 모습 그림이 있나
// 칸 f = [줄, 칸, ...]를 캐릭터 id · 갈래 j의 그림으로 바꿔요 (마을 · 캐릭터 고르기에서도 써요)
function jobRowFor(id, j, f) {
  if (!j) return f;
  const S = SHEETS[id], rows = JOB_ROWS[j] || JOB_ROWS_ALL, n = (S[f[0]] || []).length || 1;
  let row = rows.includes(f[0]) || f[0].startsWith('n_') ? j + '_' + f[0] : '', alt = row && S[row];
  if (!alt && f[0].startsWith('n_') && jobLook(id, j)) { const fb = (JOB_NFALL[id] || {})[f[0]]; row = fb && j + '_' + fb; alt = row && S[row]; }
  if (!alt) return f;
  const i = n === alt.length ? f[1] : Math.min(alt.length - 1, Math.floor(f[1] * alt.length / n));
  return [row, i, ...f.slice(2)];
}
const jobFrame = f => jobRowFor(CH.id, curJob(), f);
const traitsFor = (id, k, job) => { const b = jobOf(id, job); return (b && b.traits && b.traits[k]) || traitsOf(id, k); };
// 갈래가 바꾼 기본 스킬 (강화·특성 전)
const jobBase = (c, k, job) => { const b = jobOf(c.id, job), f = b && b.moves && b.moves[k]; return f ? { ...c.moves[k], ...f(c.moves[k]) } : c.moves[k]; };
// 4단계 · 찍기: 쓰러진 적만 맞는 내려찍기 (↓ + Z). 그림이 오기 전까지는 공중 공격 그림을 쓴다
for (const id of ORDER) CHARS[id].moves.stomp = { label: '찍기', frames: SHEETS[id].stomp ? all(id, 'stomp') : CHARS[id].moves.air.frames, fps: 12, hits: [3], hop: 300, downOnly: true, dmg: 22, kb: 30, stun: .3, stop: .08, shake: 4, heavy: true, range: [-14, 96], zr: [-260, 40], depthTol: 34 };
// 4단계 · 각성기 (V): 게이지가 가득 차면 화면 안의 적을 모두 몰아친다
const AWK = {
  aren:  { sty: 'blades', name: '천검난무', col: '#ff7a5a', col2: '#ffd2a8', move: 's4', hits: [1.0, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6], fin: 1.9 },
  mujin: { sty: 'iaido', name: '무영일섬', col: '#c9a0ff', col2: '#f2e6ff', move: 's3', hits: [1.62, 1.68, 1.74, 1.8], fin: 1.95, seq: [[0, 0], [.9, 1], [1.5, 2], [1.6, 3], [1.85, 4], [2.02, 5], [2.15, 6], [2.25, 7]] },
  serin: { sty: 'rain', name: '천궁강림', col: '#7fe08a', col2: '#e2ffd8', move: 's4', rain: [1.0, 1.8, 40], fin: 2.0 },
};
const AWK_HIT = { dmg: 34, kb: 40, stun: .7, stop: .03, shake: 3, skill: true, pierceGuard: true };
const AWK_FIN = { dmg: 150, kb: 380, lift: 520, stun: .8, stop: .2, shake: 14, skill: true, heavy: true, pierceGuard: true };
const AWK_END = 2.35, AWK_CUT = .9;
const CUTS = ['aren', 'mujin', 'serin'];                        // 컷인 그림이 있는 캐릭터
for (const id of CUTS) { IMGS['cut_' + id] = new Image(); IMGS['cut_' + id].src = `img/cut_${id}.png`; }
const JOB_CUTS = ['aren_wind', 'aren_heavy', 'mujin_shade', 'mujin_frenzy', 'serin_bow', 'serin_xbow'];                                     // 갈래 컷인 그림이 있는 갈래 (없으면 기본 컷인)
for (const id of JOB_CUTS) { IMGS['cut_' + id] = new Image(); IMGS['cut_' + id].src = `img/cut_${id}.png`; }
// 기술 하나의 시간표를 프레임 번호에서 초 단위로 바꿔 둔다 (강화로 값이 바뀌면 다시 부른다)
function prepMove(m) {
  const f = m.fps;
  m.dur = m.frames.length / f;
  // 타격 구간: 그 프레임 + 0.03초. 바로 다음 프레임에 또 타격이 있으면 겹치지 않게 자른다
  m.acts = (m.hits || []).map((h, i, H) => [(h - 1) / f, Math.min(h / f + .03, H[i + 1] ? (H[i + 1] - 1) / f - .001 : 1e9)]);
  const t0 = m.shoot || m.rain;
  m.act = m.acts[0] || (t0 ? [(t0[0] - 1) / f, t0[0] / f] : [m.dur * .3, m.dur * .5]);
  m.lastAct = m.acts.length ? m.acts[m.acts.length - 1][1] : t0 ? t0[t0.length - 1] / f : m.dur * .6;
  m.cancel = m.cancelF ? m.cancelF / f : m.lastAct;
  m.goT = m.goV = m.invT = m.chargeT = m.holdT = undefined;
  if (m.hold) m.holdT = [(m.hold.loop[0] - 1) / f, m.hold.loop[1] / f];
  if (m.go) { m.goT = [(m.go[0] - 1) / f, m.go[1] / f]; m.goV = m.go[2] / (m.goT[1] - m.goT[0]); }
  if (m.inv) m.invT = [(m.inv[0] - 1) / f, m.inv[1] / f];
  if (m.charge) m.chargeT = [(m.charge.loop[0] - 1) / f, m.charge.loop[1] / f];
  if (m.tpF) m.tpT = (m.tpF - 1) / f;
  m.range = m.range || [0, 84]; m.lift = m.lift || 0;
  // 점프로 끊기: 높이 띄우는 기술은 맞힌 뒤 X로 끊고 따라 뛸 수 있다
  m.jc = m.lift >= 400 || !!(m.final && m.final.lift >= 400);
  return m;
}
// 강화 레벨에 맞춘 기술 한 벌: Lv3 · Lv5 값을 덮어쓴 복사본
function movesAt(c, lvOf, plv = 1, job = '') {
  const out = {}, br = jobOf(c.id, job);
  for (const k in c.moves) {
    const b = jobBase(c, k, job), lv = b.skill && !b.airSk ? lvOf(k) : 1;   // 레벨은 기술별, 특성은 처음 스킬의 원래 키로
    let m = { ...b };
    if (b.up) for (const L of [3, 5]) if (lv >= L && b.up[L]) m = { ...m, ...b.up[L] };
    const tr = (br && br.traits && br.traits[k]) || traitsOf(c.id, k);
    const tl = traitLv(c, k, job); if (tl) tr.forEach((t, i) => { if (plv >= tl[i]) m = { ...m, ...t.f(m) }; }); // 캐릭터 레벨 특성 (변신한 뽑기 스킬은 Lv24 · 32)
    if (br) {
      const bk = (JOB_BAL[br.id] || {})[k]; if (bk) m.dk = (m.dk || 1) * bk;                                   // 갈래 피해 맞추기
      if (k.startsWith('n_') && br.nb && !jobMorph(c.id, job, k)) m = { ...m, ...br.nb.f(m) };                                            // 뽑기 스킬 갈래 보너스
      for (const t of jobLvt(c.id, job, plv)) for (const q in t.mv || {}) if (q === k || (q === '*' && m.skill)) m = { ...m, ...t.mv[q](m) };   // 갈래 성장
    }
    out[k] = prepMove(m);
  }
  return out;
}
for (const id of ORDER) {
  const c = CHARS[id]; c.id = id; c.rows = SHEETS[id];
  for (const k in c.moves) prepMove(c.moves[k]);
}
