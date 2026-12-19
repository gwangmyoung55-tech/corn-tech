// 첫 던전 조작 안내 (완성도 ⑤) — 저장 전체에 한 번(SAVE.tut). 처음 들어간 일반 던전 첫 방 위쪽에 5단계.
// 안내 중엔 적이 제자리(think) · 적 도움말(tipQ)을 멈춰요. Enter로 건너뛰기. 설정 "조작 안내 다시 보기" → SAVE.tut = 0.
// k: 키 글자 · tk: 터치 화면 글자 · t: 설명 · n: 끝낸 단계 표시 · on: 이 입력 중 하나면 통과 (없으면 90px 움직이기)
const TUT_STEPS = [
  { k: '← → ↑ ↓', tk: '왼쪽 스틱', t: '움직이기 (→→ 두 번 누르면 달리기)', n: '이동' },
  { k: 'Z', tk: '공격 버튼', t: '공격', n: '공격', on: ['atk'] },
  { k: 'X', tk: '점프 버튼', t: '점프', n: '점프', on: ['jump'] },
  { k: 'Space', tk: '회피 버튼', t: '백스텝 — 적 공격을 피해요', n: '백스텝', on: ['dodge'] },
  { k: 'A S D F', tk: '스킬 버튼', t: '스킬 아무거나', n: '스킬', on: ['A', 'S', 'D', 'F'] },
];
const TUT_MOVE = 90, TUT_OK = .45, TUT_FIN = 3;

function touchUI() { const e = document.getElementById('touch'); return !!(e && e.classList.contains('show')); }

function tutStart() {
  if (!G || SAVE.tut || DUNGEON.special || G.tower || G.daily) { if (G) G.tut = null; return; }
  G.tut = { i: 0, t: 0, ok: 0, dist: 0, px: G.p.x, py: G.p.y, fin: 0 };
}

function tutDone() { if (G) G.tut = null; SAVE.tut = 1; writeSave(); }

function tutUpdate(dt) {
  const T = G.tut; if (!T || G.mode !== 'play') return;
  if (pressed.has('start')) { pressed.delete('start'); tutDone(); return; }
  T.t += dt;
  if (T.fin > 0) { if ((T.fin -= dt) <= 0) tutDone(); return; }
  if (T.ok > 0) {
    if ((T.ok -= dt) > 0) return;
    T.i++; T.t = 0; T.dist = 0; T.px = G.p.x; T.py = G.p.y;
    if (T.i >= TUT_STEPS.length) T.fin = TUT_FIN;
    return;
  }
  const S = TUT_STEPS[T.i];
  if (S.on) { if (S.on.some(k => pressed.has(k))) { T.ok = TUT_OK; sfx('coin'); } return; }
  if (G.trans) { T.px = G.p.x; T.py = G.p.y; return; }   // 방을 옮기는 순간 이동은 세지 않아요
  T.dist += Math.hypot(G.p.x - T.px, G.p.y - T.py); T.px = G.p.x; T.py = G.p.y;
  if (T.dist >= TUT_MOVE) { T.ok = TUT_OK; sfx('coin'); }
}

// 화면 위 가운데 상자: [끝낸 단계 ✔] [i / 5] [키] 설명 [Enter 건너뛰기]
function drawTut(t) {
  const T = G && G.tut; if (!T || G.mode !== 'play' || (G.awk && G.awk.t < AWK_CUT)) return;
  const tch = touchUI(), y = 62, h = 34;
  ctx.save(); ctx.textBaseline = 'alphabetic';
  if (T.i >= TUT_STEPS.length) {   // 끝 줄
    const s = `적을 모두 쓰러뜨리면 문이 열려요 · ${tch ? '일시정지 버튼을 누르면 조작표가 나와요' : 'P 키로 멈추면 전체 조작표'}`;
    ctx.globalAlpha = clamp(Math.min(T.fin * 2, (TUT_FIN - T.fin) * 5), 0, 1); ctx.font = `bold 15px ${FONT}`;
    const w = ctx.measureText(s).width + 40; rr(W / 2 - w / 2, y, w, h, 17, 'rgba(3,10,8,.86)');
    ctx.textAlign = 'center'; ctx.fillStyle = '#9fffe0'; ctx.fillText(s, W / 2, y + 22); ctx.restore(); return;
  }
  const S = TUT_STEPS[T.i], key = tch ? S.tk : S.k, ok = T.ok > 0, num = `${T.i + 1} / ${TUT_STEPS.length}`, skip = tch ? '' : 'Enter 건너뛰기';
  const done = TUT_STEPS.slice(0, T.i).map(q => `✔ ${q.n}`).join(' '), desc = ok ? `${S.t}  ✔` : S.t;
  const mw = (s, f) => { ctx.font = f; return s ? ctx.measureText(s).width : 0; };
  const fS = `11px ${FONT}`, fN = `bold 13px ${FONT}`, fK = `bold 14px ${FONT}`, fD = `bold 15px ${FONT}`;
  const wDone = mw(done, fS), wNum = mw(num, fN), kw = Math.max(30, mw(key, fK) + 16), wD = mw(desc, fD), wSkip = mw(skip, fS);
  const w = 14 + (done ? wDone + 12 : 0) + wNum + 10 + kw + 10 + wD + (skip ? 18 + wSkip : 0) + 14;
  ctx.globalAlpha = T.i === 0 ? clamp(T.t * 4, 0, 1) : 1;
  let x = W / 2 - w / 2; rr(x, y, w, h, 17, 'rgba(3,10,8,.86)');
  ctx.strokeStyle = ok ? '#5fe0b0' : '#c9a25a'; ctx.lineWidth = 1.5; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x + .5, y + .5, w - 1, h - 1, 17); else ctx.rect(x + .5, y + .5, w - 1, h - 1); ctx.stroke();
  ctx.textAlign = 'left'; x += 14; const by = y + 22;
  if (done) { ctx.font = fS; ctx.fillStyle = '#7fc8a8'; ctx.fillText(done, x, by - 1); x += wDone + 12; }
  ctx.font = fN; ctx.fillStyle = '#c9a25a'; ctx.fillText(num, x, by); x += wNum + 10;
  rr(x, y + 5, kw, 24, 5, '#173029'); ctx.strokeStyle = '#3b5f55'; ctx.lineWidth = 1.5; ctx.strokeRect(x + .5, y + 5.5, kw - 1, 23);
  ctx.font = fK; ctx.textAlign = 'center'; ctx.fillStyle = '#f4fbf6'; ctx.fillText(key, x + kw / 2, by - 1); x += kw + 10;
  ctx.textAlign = 'left'; ctx.font = fD; ctx.fillStyle = ok ? '#9fffe0' : '#ffe9c4'; ctx.fillText(desc, x, by); x += wD;
  if (skip) { ctx.font = fS; ctx.fillStyle = '#8aa79c'; ctx.fillText(skip, x + 18, by - 1); }
  ctx.restore();
}
