// 던전 브레이커 — 메인 루프 · 마우스 · 버튼
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요.
/* ───────── 메인 루프 ───────── */
let last = performance.now(), acc = 0, titleCam = 0, paused = false;
const STEP = 1 / 60;
function frame(now) {
  const dt = Math.min(.1, (now - last) / 1000), t = now / 1000; last = now;
  if (scene === 'title') {
    titleCam += dt * 30;
    if (pressed.has('left')) { sel = (sel + 2) % 3; sfx('coin'); }
    if (pressed.has('right')) { sel = (sel + 1) % 3; sfx('coin'); }
    if (pressed.has('start') || pressed.has('atk')) { useChar(ORDER[sel]); goTown(); }
    pressed.clear();
  }
  else if (scene === 'town') { townInput(dt); pressed.clear(); }
  else {
    if (pressed.has('pause')) { paused = !paused; pressed.delete('pause'); }
    if (pressed.has('char') && (paused || G.mode !== 'play' || !hasFocus)) { bank(); scene = 'title'; paused = false; pressed.clear(); }
    if (pressed.has('start') && paused) { goTown(); pressed.clear(); }
    if (hasFocus && !paused && G && scene === 'game') { if (pressed.has('slow')) { slowMo = !slowMo; pressed.delete('slow'); } acc += dt * (slowMo ? .25 : 1) * (G.slowT > 0 ? .3 : 1); G.slowT = Math.max(0, G.slowT - dt); let n = 0; while (acc >= STEP && n < 6 && G && scene === 'game') { step(STEP); acc -= STEP; n++; pressed.clear(); } }
    else { acc = 0; if (pressed.has('restart')) { paused = false; newGame(); } pressed.clear(); }
  }
  // 1) 게임 세계: 640×360 도트 화면
  ctx = wctx; wctx.setTransform(1, 0, 0, 1, 0, 0); wctx.fillStyle = '#061a19'; wctx.fillRect(0, 0, LW, LH);
  SHX = 0; SHY = 0;
  if (G && G.shake > 0 && scene === 'game') { SHX = Math.round((Math.random() - .5) * G.shake * 2 * SC); SHY = Math.round((Math.random() - .5) * G.shake * 2 * SC); }
  wctx.setTransform(SC, 0, 0, SC, SHX, SHY);
  const cam = scene === 'title' ? (Math.sin(titleCam / 200) * .5 + .5) * (RW - W) : scene === 'town' ? 60 + Math.sin(t * .15) * 30 : G.camX;
  drawBG(cam, t);
  if (scene === 'game' && DUNGEON.tint && !bgReady(DUNGEON)) {
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = DUNGEON.tint[0]; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = DUNGEON.tint[1]; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
  if (scene === 'town') drawTownWorld(t);
  else if (G && scene === 'game') { drawDoors(cam, t); drawWorld(cam, t); }
  // 2) 도트 화면을 창 크기로 키우기 (픽셀이 번지지 않게)
  ctx = mctx; mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.imageSmoothingEnabled = false;
  mctx.drawImage(wcv, 0, 0, cv.width, cv.height);
  // 3) 글자·HUD는 선명한 해상도로
  mctx.setTransform(KX, 0, 0, KX, 0, 0); mctx.imageSmoothingEnabled = true;
  if (scene === 'title') drawTitle(t);
  else if (scene === 'town') drawTown(t);
  else {
    drawWorldUI(cam, t);
    drawHUD(t);
    if (G.trans) { const k = G.trans.t; ctx.fillStyle = `rgba(0,0,0,${k < .22 ? k / .22 : 1 - (k - .22) / .22})`; ctx.fillRect(0, 0, W, H); }
    if (G.mode !== 'play') drawEnd(t); else if (!hasFocus || paused) drawPause();
  }
  requestAnimationFrame(frame);
}
cv.addEventListener('pointerdown', ev => {
  cv.focus(); hasFocus = true; audioInit();
  if (scene === 'title') {
    const r = cv.getBoundingClientRect(), lx = (ev.clientX - r.left) / r.width * W, ly = (ev.clientY - r.top) / r.height * H;
    const i = ORDER.findIndex((_, k) => lx >= cardX(k) && lx <= cardX(k) + CARD.w && ly >= CARD.y && ly <= CARD.y + CARD.h);
    if (i >= 0 && i !== sel) { sel = i; sfx('coin'); } else { useChar(ORDER[sel]); goTown(); }
  }
  else if (scene === 'town') { const r = cv.getBoundingClientRect(); townClick((ev.clientX - r.left) / r.width * W, (ev.clientY - r.top) / r.height * H); }
  else if (G && G.mode !== 'play' && G.endT > 1) goTown();
});
const sb = document.getElementById('snd'), fsb = document.getElementById('fs');
sb.addEventListener('click', () => { soundOn = !soundOn; sb.textContent = soundOn ? '소리 켜짐' : '소리 꺼짐'; sb.setAttribute('aria-pressed', String(soundOn)); audioInit(); cv.focus(); hasFocus = true; });
fsb.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.getElementById('stage').requestFullscreen();
  } catch (err) { fsb.textContent = '여기선 안 돼요'; setTimeout(() => { fsb.textContent = document.fullscreenElement ? '창 모드' : '전체 화면'; }, 1800); }
  cv.focus(); hasFocus = true;
});
document.addEventListener('fullscreenchange', () => { fsb.textContent = document.fullscreenElement ? '창 모드' : '전체 화면'; });
requestAnimationFrame(frame);
