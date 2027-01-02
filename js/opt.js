// 던전 브레이커 — 설정 메뉴 (배경음악 · 효과음 크기, 화면 흔들림, 소리 켜고 끄기)
// O 키나 오른쪽 위 "설정" 버튼으로 어디서든 열어요. 고른 값은 이 브라우저에 저장돼요.
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요.
const OPT_KEY = 'db_opt';
const OPT = { bgm: 6, sfx: 8, shake: true, on: true, walk: true };   // walk: 마을 걷기 (끄면 예전처럼 바로 메뉴)
try { if (localStorage.getItem('db_test_seed')) OPT.walk = false; } catch (e) {}   // 시험용 씨앗 저장은 바로 메뉴로
try { const o = JSON.parse(localStorage.getItem(OPT_KEY) || 'null'); if (o) { OPT.bgm = clamp(Math.round(+o.bgm), 0, 10) || 0; OPT.sfx = clamp(Math.round(+o.sfx), 0, 10) || 0; OPT.shake = o.shake !== false; OPT.on = o.on !== false; if (typeof o.walk === 'boolean') OPT.walk = o.walk; } } catch (e) {}
soundOn = OPT.on;
let OPT_OPEN = false, OPT_I = 0;
const OPT_ROWS = [
  { n: '배경음악', k: 'bgm', c: '#ffb84a', d: '마을 · 던전 · 보스방마다 다른 곡' },
  { n: '효과음', k: 'sfx', c: '#ffb84a', d: '때리기 · 맞기 · 스킬 소리' },
  { n: '화면 흔들림', k: 'shake', c: '#7fe08a', d: '어지러우면 꺼 두세요' },
  { n: '소리 전체', k: 'on', c: '#ffb84a', d: '모든 소리를 한 번에' },
  { n: '마을', k: 'walk', c: '#7fe08a', d: '걸어 다니기, 또는 예전처럼 바로 메뉴' },
  { n: '저장 내보내기', k: 'exp', c: '#8fd0ff', d: '캐릭터 칸을 모두 글자 코드로 — 복사해 두세요' },
  { n: '저장 가져오기', k: 'imp', c: '#8fd0ff', d: '코드로 캐릭터를 되살려요 · 지금 저장을 바꿔요' },
  { n: '운영자 모드', k: 'op', c: '#c8a8ff', d: '운영자 캐릭터의 레벨 · 골드 · 상자' },
  { n: '조작 안내 다시 보기', k: 'tut', c: '#c8a8ff', d: '다음 던전에서 조작 안내를 다시 보여 줘요' },
  { n: '닫기', k: 'close', c: '#ffb84a', d: '' },
];
function saveOpt() { try { localStorage.setItem(OPT_KEY, JSON.stringify(OPT)); } catch (e) {} }
// 볼륨 0~10 → 소리 크기 (사람 귀에 고르게 들리도록 제곱)
function applyVol() {
  if (!AC || !SFXG) return;
  const t = AC.currentTime, v = x => soundOn ? Math.pow(x / 10, 2) : 0;
  SFXG.gain.setTargetAtTime(v(OPT.sfx), t, .03); MUSG.gain.setTargetAtTime(v(OPT.bgm) * .55, t, .05);
}
function setSound(on) {
  soundOn = OPT.on = on; saveOpt(); applyVol();
  const sb = document.getElementById('snd'); if (sb) { sb.textContent = on ? '소리 켜짐' : '소리 꺼짐'; sb.setAttribute('aria-pressed', String(on)); }
}
function openOpt() { if (OPT_OPEN) return; OPT_OPEN = true; OPT_I = 0; if (scene === 'game' && G && G.mode === 'play' && !liveOn()) paused = true; if (typeof hideName === 'function' && scene === 'title') hideName(); sfx('coin'); }
function closeOpt() { OPT_OPEN = false; saveOpt(); sfx('coin'); if (scene === 'title' && SEL.mode === 'create') showName(); }
function optChange(i, dir) {
  const r = OPT_ROWS[i];
  if (r.k === 'bgm' || r.k === 'sfx') { OPT[r.k] = clamp(OPT[r.k] + dir, 0, 10); applyVol(); saveOpt(); sfx('coin'); }
  else if (r.k === 'shake') { OPT.shake = !OPT.shake; saveOpt(); sfx('coin'); }
  else if (r.k === 'on') setSound(!OPT.on);
  else if (r.k === 'walk') { OPT.walk = !OPT.walk; saveOpt(); sfx('coin'); }
  else if (r.k === 'exp' || r.k === 'imp') bkOpen(r.k);   // 저장 백업 창 (backup.js)
  else if (r.k === 'op') opOpen();   // 운영자 창 (op.js)
  else if (r.k === 'tut') { SAVE.tut = 0; writeSave(); sfx('coin'); }
  else if (r.k === 'close') closeOpt();
}
function optInput() {
  const n = OPT_ROWS.length;
  if (pressed.has('up')) { OPT_I = (OPT_I + n - 1) % n; sfx('coin'); }
  if (pressed.has('down')) { OPT_I = (OPT_I + 1) % n; sfx('coin'); }
  const r = OPT_ROWS[OPT_I];
  if (pressed.has('left')) optChange(OPT_I, -1);
  else if (pressed.has('right')) optChange(OPT_I, 1);
  else if (pressed.has('start') || pressed.has('atk')) { if (r.k === 'bgm' || r.k === 'sfx') optChange(OPT_I, OPT[r.k] >= 10 ? -10 : 1); else optChange(OPT_I, 1); }
  else if (pressed.has('opt') || pressed.has('pause') || pressed.has('jump')) closeOpt();
}
const OPT_ACT = { walk: () => OPT.walk ? '걷기' : '바로 메뉴', exp: () => '코드 만들기', imp: () => '코드 넣기', op: () => OPM.on ? '켜짐' : '열기', tut: () => SAVE.tut ? '다시 보기' : '다음에 보여요' };
const OP = { x: W / 2 - 270, y: 46, w: 540, rowH: 40, top: 92 };   // 10줄 + 아래 안내 글이 창 안에 (줄 상자 35px)
const optRowY = i => OP.top + i * OP.rowH;
function optClick(lx, ly) {
  if (lx < OP.x || lx > OP.x + OP.w || ly < OP.y || ly > optRowY(OPT_ROWS.length)) { closeOpt(); return; }
  for (let i = 0; i < OPT_ROWS.length; i++) {
    const y = optRowY(i); if (ly < y || ly >= y + OP.rowH - 6) continue;
    OPT_I = i; const r = OPT_ROWS[i];
    if (r.k === 'bgm' || r.k === 'sfx') {   // 막대를 누른 자리로 바로 맞추기, 양쪽 화살표는 한 칸씩
      const bx = OP.x + 250, bw = 200;
      if (lx < bx) optChange(i, -1); else if (lx > bx + bw) optChange(i, 1);
      else { OPT[r.k] = clamp(Math.round((lx - bx) / bw * 10), 0, 10); applyVol(); saveOpt(); sfx('coin'); }
    } else optChange(i, 1);
  }
}
function drawOpt(t) {   // 마을 창과 같은 틀 (trainui.js · shopui.js)
  ctx.save(); ctx.fillStyle = 'rgba(4,6,12,.7)'; ctx.fillRect(-OX, 0, W + 2 * OX, H);
  const h = optRowY(OPT_ROWS.length) - OP.y + 28, X = OP.x + 18, w = OP.w - 36, bx = OP.x + 250, bw = 200;
  uiFrame(OP.x, OP.y, OP.w, h, '#ffb84a');
  ctx.textAlign = 'center'; bigText('설정', W / 2, OP.y + 36, 24, '#fff1dc');
  uiT('소리: ElevenLabs', OP.x + OP.w - 20, OP.y + 32, 12, '#8593a0', 'right', 0);   // 무료 플랜 출처 표기 (효과음 · 기합)
  OPT_ROWS.forEach((r, i) => {
    const y = optRowY(i), on = i === OPT_I, vol = r.k === 'bgm' || r.k === 'sfx', cy = y + 17;
    if (r.k === 'close') { uiBtn({ x: W / 2 - 90, y: y + 1, w: 180, h: 31 }, '닫기', r.c, on, '', '', on, 16); return; }
    uiRow(X, y, w, OP.rowH - 6, on); rr(X + 5, y + 7, 3, OP.rowH - 20, 1, selA(r.c, on ? 1 : .55));   // 왼쪽 색: 소리 · 놀이 · 저장 · 도움
    uiT(r.n, OP.x + 36, y + 16, 16, on ? '#ffe39a' : '#eef4f0'); ctx.fillStyle = '#a3b3b0'; fitText(r.d, OP.x + 36, y + 30, vol ? 184 : OPT_ACT[r.k] ? 250 : 262, 11, 10);   // 오른쪽 막대 · 단추 앞까지
    if (vol) {
      const v = OPT[r.k], c = soundOn ? r.c : '#77706a'; uiT('◀', bx - 14, cy + 6, 16, on ? r.c : '#5f6e76', 'center'); uiT('▶', bx + bw + 14, cy + 6, 16, on ? r.c : '#5f6e76', 'center');
      for (let k = 0; k < 10; k++) { const lit = k < v; rr(bx + k * 20 + 2, y + 6, 16, 22, 3, '#0a0f14'); rr(bx + k * 20 + 3, y + 7, 14, 20, 2, lit ? c : '#232e37'); if (lit) { ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(bx + k * 20 + 5, y + 8, 10, 2); } }
      uiT(String(v), X + w - 12, cy + 6, 16, '#fff1dc', 'right');
    } else if (OPT_ACT[r.k]) uiBtn({ x: bx + 80, y: y + 2, w: 164, h: 28 }, OPT_ACT[r.k](), r.c, on, '', '', false, 14);   // 누르면 하는 줄 (켜고 끄기 아님)
    else {   // 켜고 끄는 스위치
      const v = OPT[r.k], sx = bx + 180; uiT(v ? '켜짐' : '꺼짐', sx - 12, cy + 5, 14, v ? '#9ff0b0' : '#8593a0', 'right');
      rr(sx, y + 5, 64, 24, 12, '#0a0f14'); rr(sx + 2, y + 7, 60, 20, 10, v ? '#3fa862' : '#33414a'); circ(sx + (v ? 51 : 13), y + 17, 8.5, '#fff6e4');
    }
  });
  uiT('↑ ↓ 고르기 · ← → 바꾸기 · Enter 누르기 · O 또는 Esc 닫기', W / 2, optRowY(OPT_ROWS.length) + 13, 12, '#cfe0d8', 'center', 0);
  ctx.restore();
}
