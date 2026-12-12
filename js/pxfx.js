// 던전 브레이커 — pixelfx 효과 재생 (장비 빛기둥 · 줍기 반짝임 · 치명타 · 클리어 상자)
// 효과 그림은 pixelfx(MIT, https://github.com/patch-gg/pixelfx)로 미리 뽑은 시트예요. 자세한 건 NOTICE-pixelfx.md.
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요.
/* ───────── 시트 정보 ───────── */
// w·h: 한 칸 크기 (그림 픽셀) · n: 칸 수 · cols·rows: 변형 하나의 칸 배치 (변형은 아래로 쌓여 있어요) · px·py: 발 위치
const PX = {
  beam:  { src: 'img/px/beam.png',  w: 96,  h: 176, n: 36, cols: 12, rows: 3, fps: 15, loop: true,  px: 48, py: 162, add: true },
  burst: { src: 'img/px/burst.png', w: 112, h: 108, n: 28, cols: 12, rows: 3, fps: 20, loop: false, px: 56, py: 94,  add: true },
  crit:  { src: 'img/px/crit.png',  w: 216, h: 136, n: 19, cols: 12, rows: 2, fps: 20, loop: false, px: 84, py: 106, add: true },
  chest: { src: 'img/px/chest.png', w: 176, h: 112, n: 70, cols: 12, rows: 6, fps: 15, loop: false, px: 88, py: 96,  add: false }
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
function pxDrawAll(cam) { if (!G || !G.pfx) return; for (const f of G.pfx) pxDraw(f.k, f.v, pxFrame(f.k, f.t), f.x - cam, f.y, f.sc); }
