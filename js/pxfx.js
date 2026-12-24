// 던전 브레이커 — pixelfx 효과 재생 (장비 빛기둥 · 줍기 반짝임 · 치명타 · 클리어 상자 · 땅울림 · 덩굴 · 기절 · 쓰러짐 · 던전 날씨)
// 효과 그림은 pixelfx(MIT, https://github.com/patch-gg/pixelfx)로 미리 뽑은 시트예요. 자세한 건 NOTICE-pixelfx.md.
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요.
/* ───────── 시트 정보 ───────── */
// w·h: 한 칸 크기 (그림 픽셀) · n: 칸 수 · cols·rows: 변형 하나의 칸 배치 (변형은 아래로 쌓여 있어요) · px·py: 발 위치
const PX = {
  beam:  { src: 'img/px/beam.png',  w: 96,  h: 176, n: 36, cols: 12, rows: 3, fps: 15, loop: true,  px: 48, py: 162, add: true },
  burst: { src: 'img/px/burst.png', w: 112, h: 108, n: 28, cols: 12, rows: 3, fps: 20, loop: false, px: 56, py: 94,  add: true },
  crit:  { src: 'img/px/crit.png',  w: 216, h: 136, n: 19, cols: 12, rows: 2, fps: 20, loop: false, px: 84, py: 106, add: true },
  chest: { src: 'img/px/chest.png', w: 176, h: 112, n: 70, cols: 12, rows: 6, fps: 15, loop: false, px: 88, py: 96,  add: false },
  quake: { src: 'img/px/quake.png', w: 288, h: 104, n: 48, cols: 8,  rows: 6, fps: 15, loop: false, px: 144, py: 88, add: false }, // 골렘 왕 찍기
  land:  { src: 'img/px/land.png',  w: 176, h: 80,  n: 33, cols: 12, rows: 3, fps: 20, loop: false, px: 88, py: 60,  add: false }, // 보스 내려찍기 · 땅울림
  root:  { src: 'img/px/root.png',  w: 128, h: 96,  n: 42, cols: 12, rows: 4, fps: 15, loop: false, px: 64, py: 78,  add: false }, // 덩굴에 묶임
  stun:  { src: 'img/px/stun.png',  w: 60,  h: 64,  n: 30, cols: 12, rows: 3, fps: 15, loop: true,  px: 30, py: 56,  add: false }, // 기절 별
  poof:  { src: 'img/px/poof.png',  w: 112, h: 92,  n: 33, cols: 12, rows: 3, fps: 20, loop: false, px: 56, py: 80,  add: false }, // 쓰러진 적 연기
  soul:  { src: 'img/px/soul.png',  w: 96,  h: 140, n: 49, cols: 12, rows: 5, fps: 15, loop: false, px: 48, py: 126, add: true },  // 쓰러진 보스 영혼
  leaves: { src: 'img/px/leaves.png', w: 320, h: 180, n: 100, cols: 8, rows: 13, fps: 10, loop: true, px: 160, py: 170, add: false }, // 숲: 낙엽
  embers: { src: 'img/px/embers.png', w: 320, h: 180, n: 96, cols: 8, rows: 12, fps: 8, loop: true, px: 160, py: 170, add: true },  // 광산: 떠도는 불티
  fog:   { src: 'img/px/fog.png',   w: 320, h: 90,  n: 72, cols: 8,  rows: 9, fps: 6,  loop: true,  px: 160, py: 80,  add: false },  // 요새: 바닥 안개
  snow:  { src: 'img/px/snow.png',  w: 320, h: 180, n: 96, cols: 8,  rows: 12, fps: 8, loop: true,  px: 160, py: 170, add: false }  // 얼음 동굴: 눈
};
for (const k in PX) { const im = new Image(); im.src = PX[k].src; PX[k].img = im; }
const pxReady = k => PX[k].img.complete && PX[k].img.naturalWidth > 0;
const pxDur = k => PX[k].n / PX[k].fps;
// 시간 t초의 칸 번호 (반복이 아니면 끝 칸에서 멈춤, hold가 있으면 그 칸에서 멈춤)
function pxFrame(k, t, hold) { const S = PX[k], f = Math.floor(t * S.fps); return S.loop ? ((f % S.n) + S.n) % S.n : Math.min(hold !== undefined ? hold : S.n - 1, Math.max(0, f)); }
// 한 칸 그리기. sc: 화면 좌표 한 단위에 그림 픽셀 몇 개 (게임 세계에선 SC면 도트 화면 1픽셀 = 그림 1픽셀)
function pxDraw(k, v, f, x, y, sc, alpha) {
  const S = PX[k]; if (!pxReady(k)) return false;
  const sx = (f % S.cols) * S.w, sy = (v * S.rows + Math.floor(f / S.cols)) * S.h, s = 1 / sc;
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = alpha === undefined ? 1 : alpha;
  if (S.add) ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(S.img, sx, sy, S.w, S.h, x - S.px * s, y - S.py * s, S.w * s, S.h * s);
  ctx.restore(); return true;
}
/* ───────── 게임 속 한 번 재생하는 효과 ───────── */
function pxSpawn(k, v, x, y, sc) { if (!G) return; G.pfx = G.pfx || []; G.pfx.push({ k, v: v || 0, x, y, sc: sc || SC, t: 0 }); }
function pxUpdate(dt) { if (!G || !G.pfx) return; for (const f of G.pfx) f.t += dt; G.pfx = G.pfx.filter(f => f.t < pxDur(f.k)); }
function pxDrawAll(cam) { if (!G || !G.pfx) return; for (const f of G.pfx) if (!bfxStar(f)) pxDraw(f.k, f.v, pxFrame(f.k, f.t), f.x - cam, f.y, f.sc); }
/* ───────── 덩굴에 묶인 적: 감기는 칸 → 묶인 동안 조이는 칸을 되풀이 → 풀리면 부서지는 칸 ───────── */
// e.rootT: 묶인 뒤 지난 시간 · e.rootOff: 풀린 뒤 지난 시간 (game.js에서 셈)
function pxRootFrame(e) {
  const S = PX.root, f0 = Math.round(.62 * S.fps), f1 = Math.round(1.7 * S.fps); // 0.62초~1.7초 = 조이고 버티는 구간
  if (e.root > 0) { const f = Math.floor(e.rootT * S.fps); return f < f1 ? f : f0 + (f - f0) % (f1 - f0); }
  return Math.min(S.n - 1, f1 + Math.floor(e.rootOff * S.fps));
}
/* ───────── 던전 날씨: 화면에 붙어 천천히 흐르는 반복 효과 ───────── */
// 그림 1픽셀 = 도트 화면 1픽셀로 바둑판처럼 깔고, 칸마다 시간을 어긋나게 해서 반복이 티 나지 않게 해요.
// sc: 크기 (없으면 그림 1픽셀 = 도트 1픽셀) · rows: 몇 줄 깔지 · bot: 맨 아래 줄의 바닥 높이 (아래 상태 막대에 가리지 않게) · par: 카메라를 따라 밀리는 정도
const PX_WEATHER = { forest: { k: 'leaves', a: .85, par: .35, rows: 1, bot: 470, sc: .375 }, mine: { k: 'embers', a: .85, par: .25, rows: 2, bot: 470 }, fort: { k: 'fog', a: 1, par: .5, rows: 1, bot: 478 }, ice: { k: 'snow', a: .9, par: .3, rows: 2, bot: 470 }, lava: { k: 'embers', a: 1, par: .25, rows: 2, bot: 470 } };
function pxWeather(cam, t) {
  const w = typeof DUNGEON !== 'undefined' && DUNGEON && PX_WEATHER[DUNGEON.id]; if (!w || !pxReady(w.k)) return;
  const S = PX[w.k], sc = w.sc || SC, TW = S.w / sc, TH = S.h / sc, ox = ((-cam * w.par) % TW + TW) % TW;
  for (let j = 0; j < w.rows; j++) for (let i = -1; i * TW + ox < 960; i++) {
    const n = i + Math.floor(cam * w.par / TW), y = w.bot - j * TH - (S.h - S.py) / sc;
    pxDraw(w.k, 0, pxFrame(w.k, t + ((n * 7 + j * 13) % 10 + 10) % 10 * .73), ox + i * TW + TW / 2, y, sc, w.a);
  }
}
