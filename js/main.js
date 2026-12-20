// 던전 브레이커 — 메인 루프 · 마우스 · 버튼
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요.
/* ───────── 메인 루프 ───────── */
let last = performance.now(), acc = 0, titleCam = 0, paused = false;
const STEP = 1 / 60;
function frame(now) {
  const dt = Math.min(.1, (now - last) / 1000), t = now / 1000; last = now;
  if (scene === 'title') titleCam += dt * 30;
  // 설정 창이 열려 있으면 입력은 설정 창만 받아요 (게임은 멈춰 있어요)
  if (OPT_OPEN) { optInput(); pressed.clear(); acc = 0; }
  else if (pressed.has('opt') && !TALK && !(scene === 'title' && SEL.mode === 'del')) { openOpt(); pressed.clear(); }
  // 이야기 대화창이 떠 있으면 대화창만 입력을 받고 게임은 멈춰요 (story.js)
  if (TALK) { if (!OPT_OPEN) talkInput(dt); pressed.clear(); acc = 0; }
  else if (scene === 'title') { selectInput(dt); pressed.clear(); }
  else if (scene === 'town') { if (!OPT_OPEN) townInput(dt); pressed.clear(); }
  else if (scene === 'ending') { if (!OPT_OPEN) endingInput(dt); pressed.clear(); }
  else {
    if (pressed.has('pause')) { paused = !paused; pressed.delete('pause'); }
    if (pressed.has('char') && (paused || G.mode !== 'play' || !hasFocus)) { bank(); goSelect(); paused = false; pressed.clear(); }
    if (pressed.has('start') && paused) { goTown(); pressed.clear(); }
    if (hasFocus && !paused && G && scene === 'game') { if (pressed.has('slow')) { slowMo = !slowMo; pressed.delete('slow'); } acc += dt * (slowMo ? .25 : 1) * (G.slowT > 0 ? .3 : 1); G.slowT = Math.max(0, G.slowT - dt); let n = 0; while (acc >= STEP && n < 6 && G && scene === 'game' && !TALK) { step(STEP); acc -= STEP; n++; pressed.clear(); } }
    else { acc = 0; if (pressed.has('restart')) { paused = false; replay(); } pressed.clear(); }
  }
  // 1) 게임 세계: 640×360 도트 화면
  ctx = wctx; wctx.setTransform(1, 0, 0, 1, 0, 0); wctx.fillStyle = '#061a19'; wctx.fillRect(0, 0, LW, LH);
  SHX = 0; SHY = 0;
  if (G && G.shake > 0 && scene === 'game' && OPT.shake) { SHX = Math.round((Math.random() - .5) * G.shake * 2 * SC); SHY = Math.round((Math.random() - .5) * G.shake * 2 * SC); }
  wctx.setTransform(SC, 0, 0, SC, SHX, SHY);
  const cam = scene === 'title' ? (Math.sin(titleCam / 200) * .5 + .5) * (RW - W) : scene === 'town' ? 60 + Math.sin(t * .15) * 30 : scene === 'ending' || !G ? 0 : G.camX;
  drawBG(cam, t);
  if (scene === 'game' && DUNGEON.tint && !bgReady(DUNGEON)) {
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = DUNGEON.tint[0]; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = DUNGEON.tint[1]; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
  if (scene === 'game' && G && isRift()) riftRoomFx(cam, t);   // 균열 방 분위기 (riftfx.js)
  if (scene === 'town') drawTownWorld(t);
  else if (G && scene === 'game') { drawDoors(cam, t); drawWorld(cam, t); }
  // 2) 도트 화면을 창 크기로 키우기 (픽셀이 번지지 않게)
  ctx = mctx; mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.imageSmoothingEnabled = false;
  mctx.drawImage(wcv, 0, 0, cv.width, cv.height);
  // 3) 글자·HUD는 선명한 해상도로
  mctx.setTransform(KX, 0, 0, KX, 0, 0); mctx.imageSmoothingEnabled = true;
  if (scene === 'title') drawTitle(t);
  else if (scene === 'town') { drawTown(t); if (TOWN.towerAsk) drawTowerAsk(); if (TOWN.skAsk) drawSkAsk(); if (TOWN.gres) drawGres(); if (TOWN.ham) drawForgeHam(t); }
  else if (scene === 'ending') drawEnding(t);
  else {
    drawDark(cam, dt);
    drawWorldUI(cam, t);
    drawHUD(t);
    drawTut(t);
    if (G.trans) { const k = G.trans.t; ctx.fillStyle = `rgba(0,0,0,${k < .22 ? k / .22 : 1 - (k - .22) / .22})`; ctx.fillRect(0, 0, W, H); }
    if (G.mode !== 'play') { if (!TALK) drawEnd(t); } else if ((!hasFocus || paused) && !OPT_OPEN && !TALK) drawPause();
  }
  if (TALK) drawTalk(t);
  drawAchToast(t);   // 업적 · 도감 별 알림 (records.js) — 어느 화면에서든
  if (OPT_OPEN) drawOpt(t);
  musicWant(soundOn ? sceneSong() : '');
  requestAnimationFrame(frame);
}
cv.addEventListener('pointerdown', ev => {
  cv.focus(); hasFocus = true; audioInit();
  const r = cv.getBoundingClientRect(), lx = (ev.clientX - r.left) / r.width * W, ly = (ev.clientY - r.top) / r.height * H;
  if (OPT_OPEN) optClick(lx, ly);
  else if (TALK) talkClick();
  else if (scene === 'ending') endingClick();
  else if (scene === 'title') selectClick(lx, ly);
  else if (scene === 'town') { const r = cv.getBoundingClientRect(); townClick((ev.clientX - r.left) / r.width * W, (ev.clientY - r.top) / r.height * H); }
  else if (G && G.mode !== 'play' && G.endT > 1) goTown();
});
const sb = document.getElementById('snd'), fsb = document.getElementById('fs');
sb.addEventListener('click', () => { audioInit(); setSound(!soundOn); cv.focus(); hasFocus = true; });
setSound(soundOn);
document.getElementById('optb').addEventListener('click', () => { audioInit(); OPT_OPEN ? closeOpt() : openOpt(); if (!(scene === 'title' && SEL.mode === 'create')) cv.focus(); hasFocus = true; });
fsb.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.getElementById('stage').requestFullscreen();
  } catch (err) { fsb.textContent = '여기선 안 돼요'; setTimeout(() => { fsb.textContent = document.fullscreenElement ? '창 모드' : '전체 화면'; }, 1800); }
  cv.focus(); hasFocus = true;
});
document.addEventListener('fullscreenchange', () => { fsb.textContent = document.fullscreenElement ? '창 모드' : '전체 화면'; });
requestAnimationFrame(frame);
