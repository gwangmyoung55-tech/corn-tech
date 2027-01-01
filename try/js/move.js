// 던전 브레이커 — 새 주소 안내 (save.js 다음): Claude 링크에는 새 주소를, 새 주소의 첫 화면에는 "저장 가져오기"를 보여 줘요
const NEW_HOME = 'https://gwangmyoung55-tech.github.io/corn-tech/';
const moveOld = () => /(^|\.)(claudeusercontent\.com|claude\.ai)$/.test(location.hostname);
function moveLink() { const a = document.createElement('a'); a.href = NEW_HOME; a.target = '_blank'; a.rel = 'noopener'; a.textContent = '새 주소로 가기'; return a; }
// 캐릭터 고르기 화면에서만 보여요 (main.js가 화면마다 불러요, 바뀔 때만 고쳐요)
let MOVE_ON = '';
function moveBar() {
  const want = scene !== 'title' || SEL.mode !== 'list' || OPT_OPEN || TALK || bkIsOpen() || opIsOpen() ? '' : moveOld() ? 'old' : SAVE.slots.length ? '' : 'new';
  if (want === MOVE_ON) return; MOVE_ON = want; const b = document.getElementById('move'); if (!b) return; b.textContent = ''; b.className = want && 'on ' + want; if (!want) return;
  const btn = (t, m) => { const x = document.createElement('button'); x.type = 'button'; x.textContent = t; x.addEventListener('click', () => { audioInit(); bkOpen(m); }); return x; }, s = document.createElement('span');
  if (want === 'old') { s.textContent = '게임이 이사했어요! 저장을 내보낸 뒤 새 주소에서 가져오세요'; b.append(s, btn('저장 내보내기', 'exp'), moveLink()); }
  else b.append(btn('저장 가져오기', 'imp'));
}
