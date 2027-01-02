// 던전 브레이커 — 메인 루프 · 마우스 · 버튼
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요.
/* ───────── 메인 루프 ───────── */
let last = performance.now(), acc = 0, titleCam = 0, paused = false;
const STEP = 1 / 60;
function frame(now) {
  const dt = Math.min(.1, (now - last) / 1000), t = now / 1000; last = now;
  if (scene === 'title') titleCam += dt * 30;
  // 설정 창이 열려 있으면 입력은 설정 창만 받아요 (게임은 멈춰 있어요)
  if (OPT_OPEN) { optInput(); pressed.clear(); if (liveOn()) keys.clear(); else acc = 0; }   // 실시간 결투는 설정 창을 열어도 계속돼요
  else if (pressed.has('opt') && !TALK && !MIR && !(scene === 'title' && SEL.mode === 'del')) { openOpt(); pressed.clear(); }
  // 이야기 대화창이 떠 있으면 대화창만 입력을 받고 게임은 멈춰요 (story.js)
  if (TALK) { if (!OPT_OPEN) talkInput(dt); pressed.clear(); acc = 0; }
  else if (mqOn()) { if (!OPT_OPEN) mqTick(dt); pressed.clear(); acc = 0; }   // 수학 문제 창: 게임은 멈춰요 (mathui.js)
  else if (MIR) { if (!OPT_OPEN) mirInput(dt); pressed.clear(); }   // 거울 창 (mirror.js)
  else if (jcOn(OPT_OPEN || paused ? 0 : dt)) { if (!OPT_OPEN) jcInput(dt); pressed.clear(); acc = 0; }   // 전직 카드 장면 (jobcard.js)
  else if (scene === 'title') { selectInput(dt); pressed.clear(); }
  else if (scene === 'town') { if (!OPT_OPEN) townInput(dt); pressed.clear(); }
  else if (scene === 'ending') { if (!OPT_OPEN) endingInput(dt); pressed.clear(); }
  else if (scene === 'finale') { if (!OPT_OPEN) finInput(dt); pressed.clear(); }
  else {
    if (!paused && memQuiet() && pressed.has('esc')) { memSkip(); pressed.clear(); }   // 고요한 기억 건너뛰기
    if (pressed.has('pause')) { if (liveOn()) { if (G.mode === 'play' && lnNow() - (G.quitAt || -1e4) < 2500) { goTown(); pressed.clear(); } else if (G.mode === 'play') { G.quitAt = lnNow(); G.msg = '실시간 결투는 못 멈춰요. 한 번 더 누르면 기권해요'; G.msgT = 2.4; } } else paused = !paused; pressed.delete('pause'); }
    if (pressed.has('char') && (paused || G.mode !== 'play' || !hasFocus && !liveOn())) { bank(); goSelect(); paused = false; pressed.clear(); }
    if (pressed.has('bag') && !paused && hasFocus && G && G.mode === 'play') { G.msg = '가방은 마을에서 열 수 있어요'; G.msgT = 1.8; sfx('deny'); }
    if (pressed.has('start') && paused) { goTown(); pressed.clear(); }
    if ((hasFocus || liveOn()) && !paused && G && scene === 'game') { if (pressed.has('slow') && !liveOn()) { slowMo = !slowMo; pressed.delete('slow'); } acc += dt * (slowMo && !liveOn() ? .25 : 1) * (G.slowT > 0 ? .3 : 1); G.slowT = Math.max(0, G.slowT - dt); let n = 0; while (acc >= STEP && n < 6 && G && scene === 'game' && !TALK && !G.mq) { step(STEP); acc -= STEP; n++; pressed.clear(); } }
    else { acc = 0; if (pressed.has('restart')) { paused = false; replay(); } pressed.clear(); }
  }
  if (liveOn()) liveTick();   // 실시간 결투: 보내기 · 판 진행 (live.js)
  // 1) 게임 세계: 640×360 도트 화면
  const wide = viewWide(); setView(wide || scene === 'title' || scene === 'town' && !!TOWN.open); if (G && scene === 'game') G.camX = camFit(G.camX); { const w = Math.round(viewW() * SC); if (wcv.width !== w) wcv.width = w; LW = w; }   // 메뉴 뒤 배경도 넓게
  ctx = wctx; wctx.setTransform(1, 0, 0, 1, 0, 0); wctx.fillStyle = '#061a19'; wctx.fillRect(0, 0, LW, LH);
  SHX = OX * SC; SHY = 0;
  if (G && G.shake > 0 && scene === 'game' && OPT.shake) { SHX += Math.round((Math.random() - .5) * G.shake * 2 * SC); SHY = Math.round((Math.random() - .5) * G.shake * 2 * SC); }
  wctx.setTransform(SC, 0, 0, SC, SHX, SHY);
  const cam = scene === 'title' ? (Math.sin(titleCam / 200) * .5 + .5) * Math.max(0, RW - W) : scene === 'town' ? 60 + Math.sin(t * .15) * 30 : scene === 'ending' || scene === 'finale' || !G ? 0 : G.camX;
  drawBG(cam, t); if (scene === 'game' || scene === 'title') edgeFill(cam, RW);
  if (scene === 'game' && DUNGEON.tint && !bgReady(DUNGEON)) {
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = DUNGEON.tint[0]; ctx.fillRect(-OX, 0, W + 2 * OX, H);
    ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = DUNGEON.tint[1]; ctx.fillRect(-OX, 0, W + 2 * OX, H); ctx.restore();
  }
  if (scene === 'game' && G && G.void) voidTint();   // 색이 빠진 공허 (void.js)
  if (scene === 'game' && G && G.mem) memTint();   // 빛바랜 기억 (memory.js)
  if (scene === 'game' && G && isRift()) riftRoomFx(cam, t);   // 균열 방 분위기 (riftfx.js)
  if (scene === 'finale') drawFinWorld(t);   // 두 엔딩 (ending.js)
  if (scene === 'town') drawTownWorld(t);
  else if (G && scene === 'game') drawWorld(cam, t);
  // 2) 도트 화면을 창 크기로 키우기 (픽셀이 번지지 않게)
  ctx = mctx; mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.imageSmoothingEnabled = false;
  mctx.drawImage(wcv, 0, 0, LW, viewH() * SC, 0, 0, cv.width, cv.height);
  // 3) 글자·HUD는 선명한 해상도로
  const lay = on => { setView(on); mctx.setTransform(KX, 0, 0, KX, OX * KX, 0); }; lay(wide); mctx.imageSmoothingEnabled = true;
  if (scene === 'title') drawTitle(t);
  else if (scene === 'town') { drawTown(t); if (TOWN.open) drawTownClose(); if (TOWN.towerAsk) drawTowerAsk(); if (TOWN.memAsk) drawMemAsk(); if (TOWN.gres) drawGres(); if (MBD.q && !TALK) drawMath(t); }
  else if (scene === 'ending') drawEnding(t);
  else if (scene === 'finale') drawFinale(t);
  else {
    drawDark(cam, dt);
    drawWorldUI(cam, t); drawSealUI(cam); memUI(cam, t); voidUI(cam, t);
    { const s = safeX(); W -= s * 2; OX += s; ctx.save(); ctx.translate(s, 0); drawHUD(t); if (!PHH) voidHud(t); drawTut(t); ctx.restore(); W += s * 2; OX -= s; }
    if (G.trans) { const k = G.trans.t; ctx.fillStyle = `rgba(0,0,0,${k < .22 ? k / .22 : 1 - (k - .22) / .22})`; ctx.fillRect(-OX, 0, W + 2 * OX, H); }
    lay(false);   // 여기부터는 창: 가운데 960
    if (G.mode !== 'play') { if (!TALK) drawEnd(t); } else if ((!hasFocus || paused) && !liveOn() && !OPT_OPEN && !TALK && !G.mq) drawPause();
    if (G.mq && !TALK) drawMath(t);
  }
  lay(false);
  if (MIR) drawMirror(t);
  if (JC && JC.scene === scene && !TALK) drawJobCards(t);
  if (TALK) drawTalk(t);
  drawAchToast(t);   // 업적 · 도감 별 알림 (records.js) — 어느 화면에서든
  if (OPT_OPEN) drawOpt(t);
  musicWant(soundOn ? sceneSong() : '');
  moveBar();   // 새 주소 안내 (move.js)
  drawErrBox(); setView(wide);
  requestAnimationFrame(safeFrame);
}
cv.addEventListener('pointerdown', ev => {
  cv.focus(); hasFocus = true; audioInit();
  const [lx, ly] = cvAt(ev, true);
  if (OPT_OPEN) optClick(lx, ly);
  else if (TALK) talkClick(lx, ly);
  else if (mqOn()) mqClick(lx, ly);
  else if (MIR) mirClick(lx, ly);
  else if (JC && !(JC.wait > 0)) jcClick();
  else if (scene === 'ending') endingClick();
  else if (scene === 'finale') finClick(lx, ly);
  else if (scene === 'title') selectClick(lx, ly);
  else if (scene === 'town') townClick(...cvAt(ev, !viewWide()));
  else if (memQuiet() && !paused && vHit(MSKIP, ...cvAt(ev))) memSkip();
  else if (G && G.mode !== 'play' && G.endT > 1) goTown();
});
const sb = document.getElementById('snd'), fsb = document.getElementById('fs');
sb.addEventListener('click', () => { audioInit(); setSound(!soundOn); cv.focus(); hasFocus = true; });
setSound(soundOn);
document.getElementById('optb').addEventListener('click', () => { audioInit(); OPT_OPEN ? closeOpt() : openOpt(); if (!(scene === 'title' && SEL.mode === 'create')) cv.focus(); hasFocus = true; });
// 전체 화면: 휴대폰은 꽉 채우고 가로로 돌려요. 돌리기가 안 되는 기기(아이폰 · 컴퓨터)는 그냥 지나가요
const fsOn = () => document.fullscreenElement || document.webkitFullscreenElement;
const fsName = () => { fsb.textContent = fsOn() ? '창 모드' : '전체 화면'; };
async function fsGo() {
  const el = document.getElementById('stage'), so = screen.orientation;
  try {
    if (fsOn()) { try { so.unlock(); } catch (e) {} await (document.exitFullscreen || document.webkitExitFullscreen).call(document); }
    else if (!el.requestFullscreen && !el.webkitRequestFullscreen && window.wideOpen && wideOpen()) return;
    else { await (el.requestFullscreen || el.webkitRequestFullscreen).call(el, { navigationUI: 'hide' }); if (PHONE) try { await so.lock('landscape'); } catch (e) {} }
  } catch (err) { if (window.wideOpen && wideOpen()) return; fsb.textContent = PHONE ? '홈 화면에 추가해 보세요' : '여기선 안 돼요'; setTimeout(fsName, 2600); }
  cv.focus(); hasFocus = true;
}
fsb.addEventListener('click', () => { audioInit(); fsGo(); });
document.addEventListener('fullscreenchange', fsName); document.addEventListener('webkitfullscreenchange', () => { fsName(); fit(); });
/* ───────── 오류 지킴이: 한 곳에서 오류가 나도 게임이 멈추지 않게, 오류 내용을 화면 왼쪽 위에 띄워요 ─────────
   예전엔 오류 하나가 나면 다음 화면을 예약하지 못해 게임이 그대로 굳었어요. 이 문구를 캡처해 주면 원인을 바로 찾을 수 있어요 */
const ERRS = { list: [], showT: 0 };
function errWhere(e) {
  const m = String((e && e.stack) || '').match(/js\/([\w.]+\.js):(\d+)/);
  return m ? `${m[1]}:${m[2]}` : '';
}
function reportErr(e, from) {
  const msg = String((e && e.message) || e || '알 수 없는 오류'), at = errWhere(e);
  let where = '';
  try { where = scene === 'game' && G ? (G.tower ? `탑 ${G.tower.f}층` : DUNGEON ? DUNGEON.name : '') + (G.p ? ` · ${G.p.state}${G.p.move ? '/' + G.p.move : ''}` : '') : scene; } catch (x) {}
  const key = msg + at, old = ERRS.list.find(q => q.key === key);
  if (old) old.n++; else ERRS.list.unshift({ key, msg, at, where, from: from || '', n: 1, time: new Date().toLocaleTimeString() });
  ERRS.list.length = Math.min(ERRS.list.length, 3); ERRS.showT = 15;
  try { localStorage.setItem('db_lastErr', JSON.stringify(ERRS.list)); } catch (x) {}
  console.error('[던전 브레이커 오류]', where, e);
}
function drawErrBox() {
  if (!ERRS.list.length || ERRS.showT <= 0) return;
  ERRS.showT -= 1 / 60;
  const c = mctx, k = KX, lines = [];
  ERRS.list.forEach(q => { lines.push(`⚠ 오류${q.n > 1 ? ` ×${q.n}` : ''} · ${q.time} · ${q.where}`); lines.push(`   ${q.msg}${q.at ? `  (${q.at})` : ''}`); });
  lines.push('이 화면을 캡처해서 알려 주세요 · 게임은 계속돼요');
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.shadowBlur = 0;
  c.font = `${Math.round(12 * k)}px ${typeof FONT !== 'undefined' ? FONT : 'sans-serif'}`; c.textAlign = 'left'; c.textBaseline = 'top';
  const lh = Math.round(16 * k), pad = Math.round(8 * k), w = Math.min(cv.width - 2 * pad, Math.max(...lines.map(l => c.measureText(l).width)) + 2 * pad);
  c.fillStyle = 'rgba(40,0,0,.86)'; c.fillRect(pad, pad, w, lines.length * lh + pad * 2);
  lines.forEach((l, i) => { c.fillStyle = i === lines.length - 1 ? '#ffd2a0' : l.startsWith('⚠') ? '#ff8a7a' : '#fff'; c.fillText(l, pad * 2, pad * 2 + i * lh); });
  c.restore();
}
const TEST_SEED = (() => { try { return !!localStorage.getItem('db_test_seed'); } catch (x) { return false; } })();
function safeFrame(now) {
  try { frame(now); }
  catch (e) {
    reportErr(e, 'frame');
    if (TEST_SEED) setTimeout(() => { throw e; });   // 시험(tools/test)에서는 오류가 숨지 않게 그대로 알려요
    for (const c of [wctx, mctx]) { try { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.shadowBlur = 0; c.filter = 'none'; } catch (x) {} }
    ctx = mctx; if (G && G.trans && !(G.trans.t >= 0)) G.trans = null;
    try { drawErrBox(); } catch (x) {}
    requestAnimationFrame(safeFrame);
  }
}
addEventListener('error', ev => reportErr(ev.error || ev.message, 'event'));
addEventListener('unhandledrejection', ev => reportErr(ev.reason, 'promise'));
requestAnimationFrame(safeFrame);
