// 던전 브레이커 — 소리 (Web Audio 합성) · 입력
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요.
/* ───────── 소리 (Web Audio로 직접 합성) ───────── */
let AC = null, soundOn = true, NB = null, SFXG = null, MUSG = null;   // SFXG 효과음 · MUSG 배경음악 볼륨 (설정 메뉴)
function audioInit() {
  if (AC) { if (AC.state !== 'running') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); NB = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; SFXG = AC.createGain(); MUSG = AC.createGain(); SFXG.connect(AC.destination); MUSG.connect(AC.destination); applyVol(); } catch (e) { AC = null; }
  if (AC && typeof sndLoad === 'function') sndLoad();   // 효과음 · 기합 표본 풀기 (snd.js)
}
function noise(dur, f, type, g) { const s = AC.createBufferSource(), fl = AC.createBiquadFilter(), gn = AC.createGain(), t = AC.currentTime; s.buffer = NB; fl.type = type; fl.frequency.value = f; gn.gain.setValueAtTime(g, t); gn.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(fl); fl.connect(gn); gn.connect(SFXG); s.start(t); s.stop(t + dur); }
function tone(f0, f1, dur, type, g, delay) { const o = AC.createOscillator(), gn = AC.createGain(), t = AC.currentTime + (delay || 0); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); gn.gain.setValueAtTime(g, t); gn.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(gn); gn.connect(SFXG); o.start(t); o.stop(t + dur); }
// 새 소리 키에 표본이 없을 때 대신 낼 전자음 (snd.js 표본이 먼저)
const SFX_FALL = { swingM: ['swing'], stab: ['swing'], crit: ['heavy'], arrowhit: ['hit'], edie: ['thud'], awkboom: ['heavy', 'roar'], ham: ['heavy'], fsucc: ['clear'], fgreat: ['clear', 'flash'], ffail: ['block', 'deny'], fbreak: ['roar', 'thud'], card: ['coin'], rare: ['clear'], lvup: ['open', 'coin'], gate: ['open'] };
function sfx(k) {
  if (typeof DEMO !== 'undefined' && DEMO) return;   // 스킬 시범은 소리 없이 (skdemo.js)
  if (!AC || !soundOn) return;
  if (typeof playSnd === 'function' && playSnd(k)) return;
  for (const f of SFX_FALL[k] || [k]) synth(f);
}
function synth(k) {
  try {
    if (k === 'swing') noise(.09, 2600, 'highpass', .07);
    else if (k === 'hit') { noise(.07, 1700, 'bandpass', .4); tone(190, 60, .08, 'square', .1); }
    else if (k === 'heavy') { noise(.15, 900, 'lowpass', .55); tone(130, 40, .18, 'sine', .45); }
    else if (k === 'hurt') tone(320, 110, .16, 'sawtooth', .12);
    else if (k === 'jump') tone(320, 520, .08, 'sine', .06);
    else if (k === 'wave') { noise(.25, 3200, 'bandpass', .14); tone(620, 980, .2, 'sine', .05); }
    else if (k === 'thud') tone(95, 40, .12, 'sine', .3);
    else if (k === 'roar') { tone(120, 70, .8, 'sawtooth', .14); noise(.6, 400, 'lowpass', .2); }
    else if (k === 'dodge') noise(.1, 4200, 'highpass', .06);
    else if (k === 'draw') tone(170, 240, .12, 'triangle', .05);
    else if (k === 'shoot') { noise(.07, 3200, 'highpass', .1); tone(520, 260, .07, 'triangle', .06); }
    else if (k === 'flash') { noise(.28, 5200, 'highpass', .2); tone(1500, 300, .25, 'sine', .07); }
    else if (k === 'deny') tone(160, 150, .07, 'square', .05);
    else if (k === 'coin') { tone(1320, 1320, .06, 'square', .04); tone(1760, 1760, .1, 'square', .04, .06); }
    else if (k === 'potion') { tone(500, 900, .18, 'sine', .1); }
    else if (k === 'block') { tone(1100, 800, .09, 'square', .07); noise(.06, 5000, 'highpass', .12); }
    else if (k === 'charge') { noise(.5, 300, 'lowpass', .3); tone(90, 160, .4, 'sawtooth', .08); }
    else if (k === 'door') { noise(.35, 600, 'lowpass', .25); tone(200, 120, .3, 'triangle', .08); }
    else if (k === 'open') { [392, 523, 659].forEach((f, i) => tone(f, f, .16, 'triangle', .09, i * .08)); }
    else if (k === 'clear') { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .22, 'triangle', .12, i * .11)); }
  } catch (e) {}
}

/* ───────── 입력 ───────── */
const keys = new Set(), pressed = new Set();
const MAP = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyZ: 'atk', KeyX: 'jump', KeyA: 'A', KeyS: 'S', KeyD: 'D', KeyF: 'F', Space: 'dodge', KeyR: 'restart', Enter: 'start', KeyT: 'slow', KeyO: 'opt', Delete: 'del', Backspace: 'del', KeyP: 'pause', Escape: 'pause', KeyC: 'char', KeyQ: 'Q', KeyW: 'W', KeyE: 'E', KeyV: 'awk', KeyM: 'menu', KeyI: 'bag' };
let slowMo = false;
let lastTap = { k: '', t: 0 }, runReq = 0;
addEventListener('keydown', e => {
  // 저장 백업 창이 열려 있으면 글자 칸에 그대로 쓰고 게임 키로 안 보내요. Esc는 창 닫기 (backup.js)
  if (typeof duIsOpen === 'function' && duIsOpen()) { duKey(e); return; }
  if (typeof auIsOpen === 'function' && auIsOpen()) { auKey(e); return; }
  if (typeof bkIsOpen === 'function' && bkIsOpen()) { if (e.code === 'Escape') { e.preventDefault(); bkClose(); } return; }
  if (typeof opIsOpen === 'function' && opIsOpen()) { if (e.code === 'Escape') { e.preventDefault(); opClose(); } return; }   // 운영자 창 (op.js)
  // 이름 입력 칸에서는 글자를 그대로 쓰고, Enter(만들기) · Esc(돌아가기) · ↑↓(직업) · Tab(색 고르기)만 게임에 넘겨요
  if (e.target && e.target.tagName === 'INPUT') { if (e.isComposing || e.keyCode === 229) return; const q = { Enter: 'start', Escape: 'pause', ArrowUp: 'up', ArrowDown: 'down', Tab: scene === 'title' && SEL.mode === 'create' ? 'dye' : '' }[e.code] || ''; if (q) { e.preventDefault(); pressed.add(q); } return; }
  if (typeof mqKeydown === 'function' && mqKeydown(e)) return;   // 수학 문제 창 (mathui.js)
  if (e.code === 'Tab' && scene === 'town' && TOWN.open) { e.preventDefault(); if (!e.repeat) pressed.add(e.shiftKey ? 'tabL' : 'tab'); return; }   // 메뉴: 다른 가게로
  const k = MAP[e.code]; if (!k) return; e.preventDefault();
  if (!keys.has(k)) {
    pressed.add(k); if (e.code === 'Escape') pressed.add('esc');   // 이야기 건너뛰기는 Esc만 (P는 안 돼요)
    if (k === 'left' || k === 'right') { const now = performance.now(); if (lastTap.k === k && now - lastTap.t < 260) runReq = k === 'right' ? 1 : -1; lastTap = { k, t: now }; }
  }
  keys.add(k); audioInit();
});
addEventListener('keyup', e => { const k = MAP[e.code]; if (k) { keys.delete(k); if (!(e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA'))) e.preventDefault(); } });
let hasFocus = document.hasFocus();
addEventListener('blur', () => { keys.clear(); hasFocus = false; });
addEventListener('focus', () => { hasFocus = true; });
// 다른 앱 · 다른 탭으로 가면 소리를 멈추고, 돌아오면 다시 (게임은 일시정지)
document.addEventListener('visibilitychange', () => { if (document.hidden) { keys.clear(); hasFocus = false; if (AC) AC.suspend(); } else if (AC) AC.resume(); });
const axisX = () => (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0);
const axisY = () => (keys.has('down') ? 1 : 0) - (keys.has('up') ? 1 : 0);

