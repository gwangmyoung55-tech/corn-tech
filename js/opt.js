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
  { n: '배경음악', k: 'bgm', d: '마을 · 던전 · 보스방마다 다른 곡' },
  { n: '효과음', k: 'sfx', d: '때리기 · 맞기 · 스킬 소리' },
  { n: '화면 흔들림', k: 'shake', d: '어지러우면 꺼 두세요' },
  { n: '소리 전체', k: 'on', d: '모든 소리를 한 번에' },
  { n: '마을', k: 'walk', d: '걸어 다니기, 또는 예전처럼 바로 메뉴' },
  { n: '저장 내보내기', k: 'exp', d: '캐릭터 칸을 모두 글자 코드로 — 복사해 두세요' },
  { n: '저장 가져오기', k: 'imp', d: '코드로 캐릭터를 되살려요 · 지금 저장을 바꿔요' },
  { n: '운영자 모드', k: 'op', d: '운영자 캐릭터의 레벨 · 골드 · 상자' },
  { n: '조작 안내 다시 보기', k: 'tut', d: '다음 던전에서 조작 안내를 다시 보여 줘요' },
  { n: '닫기', k: 'close', d: '' },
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
function openOpt() { if (OPT_OPEN) return; OPT_OPEN = true; OPT_I = 0; if (scene === 'game' && G && G.mode === 'play') paused = true; if (typeof hideName === 'function' && scene === 'title') hideName(); sfx('coin'); }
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
const OP = { x: W / 2 - 260, y: 60, w: 520, rowH: 40, top: 98 };   // 10줄 + 아래 안내 글이 창 안에 (줄 상자 35px)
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
function drawOpt(t) {
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.62)'; ctx.fillRect(0, 0, W, H);
  const h = optRowY(OPT_ROWS.length) - OP.y + 22;
  rr(OP.x, OP.y, OP.w, h, 14, 'rgba(10,24,20,.97)'); ctx.strokeStyle = '#ff9a3c'; ctx.lineWidth = 2; ctx.strokeRect(OP.x + 1, OP.y + 1, OP.w - 2, h - 2);
  ctx.textAlign = 'center'; bigText('설정', W / 2, OP.y + 33, 26, '#fff1dc');
  ctx.textAlign = 'right'; ctx.font = `12px ${FONT}`; ctx.fillStyle = '#7f968d'; ctx.fillText('소리: ElevenLabs', OP.x + OP.w - 20, OP.y + 30);   // 무료 플랜 출처 표기 (효과음 · 기합)
  OPT_ROWS.forEach((r, i) => {
    const y = optRowY(i), on = i === OPT_I;
    rr(OP.x + 16, y, OP.w - 32, OP.rowH - 6, 8, on ? 'rgba(255,154,60,.22)' : 'rgba(255,255,255,.04)');
    if (on) { ctx.strokeStyle = '#ffd59a'; ctx.lineWidth = 1.5; ctx.strokeRect(OP.x + 16.5, y + .5, OP.w - 33, OP.rowH - 7); }
    if (r.k === 'close') { ctx.textAlign = 'center'; ctx.font = `bold 17px ${FONT}`; ctx.fillStyle = on ? '#fff3b0' : '#e8efe9'; ctx.fillText('닫기', W / 2, y + 25); return; }
    ctx.textAlign = 'left'; ctx.font = `bold 17px ${FONT}`; ctx.fillStyle = on ? '#fff3b0' : '#e8efe9'; ctx.fillText(r.n, OP.x + 34, y + 17);
    ctx.font = `11px ${FONT}`; ctx.fillStyle = '#9fb3aa'; fitText(r.d, OP.x + 34, y + 31, r.k === 'bgm' || r.k === 'sfx' ? 186 : OPT_ACT[r.k] ? 258 : 268, 11, 10);   // 오른쪽 막대 · 단추 앞까지
    const bx = OP.x + 250, bw = 200;
    if (r.k === 'bgm' || r.k === 'sfx') {
      const v = OPT[r.k]; ctx.textAlign = 'center'; ctx.font = `bold 16px ${FONT}`; ctx.fillStyle = on ? '#ffd59a' : '#6f8580';
      ctx.fillText('◀', bx - 14, y + 25); ctx.fillText('▶', bx + bw + 14, y + 25);
      for (let k = 0; k < 10; k++) rr(bx + k * 20 + 2, y + 8, 16, 22, 3, k < v ? (soundOn ? '#ff9a3c' : '#6f6050') : 'rgba(255,255,255,.1)');
      ctx.textAlign = 'right'; ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#fff1dc'; ctx.fillText(String(v), OP.x + OP.w - 26, y + 25);
    } else if (OPT_ACT[r.k]) {   // 누르면 하는 줄 (켜고 끄기 아님)
      const s = OPT_ACT[r.k](); ctx.textAlign = 'center';
      rr(bx + 50, y + 4, 120, 30, 15, on ? 'rgba(255,154,60,.85)' : 'rgba(255,255,255,.12)');
      ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = on ? '#1a0e04' : '#e8efe9'; ctx.fillText(s, bx + 110, y + 25);
    } else {
      const v = OPT[r.k]; ctx.textAlign = 'center';
      rr(bx + 60, y + 4, 100, 30, 15, v ? 'rgba(80,200,140,.85)' : 'rgba(120,120,120,.5)');
      ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = v ? '#06201a' : '#e8efe9'; ctx.fillText(v ? '켜짐' : '꺼짐', bx + 110, y + 25);
    }
  });
  ctx.textAlign = 'center'; ctx.font = `12px ${FONT}`; ctx.fillStyle = '#cfe0d8';
  ctx.fillText('↑ ↓ 고르기 · ← → 바꾸기 · Enter 누르기 · O 또는 Esc 닫기', W / 2, optRowY(OPT_ROWS.length) + 11);
  ctx.restore();
}
