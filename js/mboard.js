// 던전 브레이커 — 일일 문제 의뢰 게시판: 단계마다 하루 5문제 (마을 '의뢰' 탭의 '문제' · 거리의 게시판)
// 모든 파일은 같은 전역 공간을 써요. quest.js 다음, save.js 앞. 문제 창은 mathui.js를 같이 써요 (kind 'board')
// 저장(모든 캐릭터가 함께): SAVE.mbd = { day, sd 씨앗, b: { 1 · 2 · 3: { r: [1 맞음 | 2 틀림], tries 지금 문제에서 틀린 수, hint 힌트를 샀나 } } }
const MB_N = 5, MB_TRY = 2;
const MB_PAY = { 1: { one: 5000, all: 20000 }, 2: { one: 10000, all: 40000 }, 3: { one: 20000, all: 80000 } };
const MB_LOOK = { 1: { n: '쉬운 계산', d: '분수 · 소수의 곱셈 한 번', c: '#7fe08a' }, 2: { n: '섞어 풀기', d: '앞의 답을 다음 계산에 써요', c: '#7fd0ff' }, 3: { n: '긴 문제', d: '이야기를 읽고 차근차근', c: '#ffb05a' } };
const MBD = { q: null };   // 마을에서 열린 문제 창 (던전은 G.mq)
const mbNew = (day = '', sd = 0) => ({ day, sd, b: { 1: { r: [], tries: 0, hint: 0 }, 2: { r: [], tries: 0, hint: 0 }, 3: { r: [], tries: 0, hint: 0 } } });
function normMbd(o) {
  o = o && typeof o === 'object' ? o : {}; const n = mbNew(typeof o.day === 'string' && DAY_RE.test(o.day) ? o.day : '', int(o.sd, 0, 4294967295));
  for (const st of [1, 2, 3]) {
    const s = o.b && o.b[st]; if (!s || typeof s !== 'object') continue; const r = (Array.isArray(s.r) ? s.r : []).filter(v => v === 1 || v === 2).slice(0, MB_N), on = r.length < MB_N;
    n.b[st] = { r, tries: on ? int(s.tries, 0, MB_TRY - 1) : 0, hint: on && s.hint ? 1 : 0 };
  }
  return n;
}
// 날짜가 바뀌었으면 새 문제 (창이 열려 있는 동안엔 부르지 않아요 — 풀던 문제는 끝까지)
function mbEnsure() { const d = todayKey(); if (SAVE.mbd.day === d) return; SAVE.mbd = mbNew(d, Math.floor(Math.random() * 4294967296)); writeSave(); }
// st단계 i번째 문제. 씨앗이 같으면 늘 같은 문제, 5문제는 모두 다른 틀
function mbProblem(st, i) {
  const seen = []; let p;
  for (let k = 0; k <= i; k++) { const R = rng(seedOf(`mb${SAVE.mbd.sd}-${st}-${k}`)), u = R() < .5 ? 'f' : 'd'; p = { ...mathMake(st, u, seen, R), u }; seen.push(p.id); }
  return p;
}
function mbOpen(st) {
  mbEnsure(); const s = SAVE.mbd.b[st]; if (s.r.length >= MB_N) return false; const p = mbProblem(st, s.r.length);
  MBD.q = { kind: 'board', stage: st, no: s.r.length + 1, p, ph: 'ask', tries: s.tries, second: false, hint: !!s.hint, ...mqIn(p), t: 0, lock: .45, sureT: 0 }; keys.clear(); sfx('open'); return true;
}
const mbHintPrice = st => MB_PAY[st].one / 10;
function mbMiss(q) { SAVE.mbd.b[q.stage].tries = q.tries; writeSave(); }   // 새로고침해도 기회가 다시 늘지 않아요
function mbHinted(q) { SAVE.mbd.b[q.stage].hint = 1; writeSave(); }
function mbPut(q, v) { const s = SAVE.mbd.b[q.stage]; s.r.push(v); s.tries = 0; s.hint = 0; return s; }
function mbWin(q) {
  const s = mbPut(q, 1), P = MB_PAY[q.stage], all = s.r.length === MB_N && s.r.every(v => v === 1); giveReward(slot(), { gold: P.one + (all ? P.all : 0) }); writeSave();
  q.rew = `+${P.one.toLocaleString()} G`; q.bonus = all ? `+${P.all.toLocaleString()} G` : ''; if (all) TOWN.cheer = 1.2;
}
function mbLose(q) { mbPut(q, 2); writeSave(); }
function mbNext(q) { MBD.q = null; if (SAVE.mbd.day !== todayKey()) { mbEnsure(); townSay('날이 바뀌어서 새 문제가 왔어요!', '#9fffe0'); return; } if (!mbOpen(q.stage)) mbClose(); }
function mbClose() { MBD.q = null; keys.clear(); pressed.clear(); TOWN.lockT = .15; }
/* ───────── 의뢰 탭 '문제': 카드 세 장 ───────── */
const mbCard = i => ({ x: 28 + i * 304, y: 196, w: 296, h: 296 });
function mbDo(i) { const st = i + 1; if (!mbOpen(st)) { townSay(`${st}단계 문제는 오늘 다 풀었어요 — 내일 새 문제가 와요`, '#9fb3aa'); sfx('deny'); } }
function mbInput(go) {
  if (pressed.has('up')) { QST.mi = (QST.mi + 2) % 3; sfx('coin'); }
  if (pressed.has('down')) { QST.mi = (QST.mi + 1) % 3; sfx('coin'); }
  if (go) mbDo(QST.mi);
}
function mbClick(lx, ly) { for (let i = 0; i < 3; i++) if (vHit(mbCard(i), lx, ly)) { if (QST.mi === i) mbDo(i); else { QST.mi = i; sfx('coin'); } return true; } return false; }
// 동그라미 다섯 개: 맞음 ✓ · 틀림 × · 지금 문제 테두리
function mbDots(r, cx, y, col, gap = 34, rad = 11) {
  for (let i = 0; i < MB_N; i++) {
    const x = cx + (i - 2) * gap, v = r[i]; circ(x, y, rad, v === 1 ? col : v === 2 ? '#6a3a3a' : 'rgba(255,255,255,.1)');
    ctx.lineWidth = 2.6; ctx.beginPath();
    if (v === 1) { ctx.strokeStyle = '#0b1a12'; ctx.moveTo(x - 5, y); ctx.lineTo(x - 1.5, y + 4); ctx.lineTo(x + 5, y - 4); } else if (v === 2) { ctx.strokeStyle = '#ffb0a0'; ctx.moveTo(x - 4, y - 4); ctx.lineTo(x + 4, y + 4); ctx.moveTo(x + 4, y - 4); ctx.lineTo(x - 4, y + 4); } else if (i === r.length) { ctx.strokeStyle = col; ctx.arc(x, y, rad, 0, Math.PI * 2); }
    ctx.stroke();
  }
}
function drawMbTab(t) {
  mbEnsure(); const L = QL, D = SAVE.mbd, [, mo, da] = D.day.split('-');
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = '#9fd8e8'; fitText(`오늘의 문제 의뢰 (${+mo}월 ${+da}일 · 밤 12시에 바뀌어요 · 모든 캐릭터가 함께 하루 한 번)`, L.x + 22, 184, L.w - 44, 13, 11, true);
  for (const st of [1, 2, 3]) {
    const c = mbCard(st - 1), K = MB_LOOK[st], P = MB_PAY[st], s = D.b[st], on = QST.mi === st - 1, end = s.r.length >= MB_N, ok = s.r.filter(v => v === 1).length, miss = s.r.includes(2), cx = c.x + c.w / 2;
    rr(c.x, c.y, c.w, c.h, 10, on ? 'rgba(26,50,60,.96)' : 'rgba(12,18,22,.92)'); if (on) { ctx.strokeStyle = K.c; ctx.lineWidth = 2; ctx.strokeRect(c.x + 1, c.y + 1, c.w - 2, c.h - 2); }
    ctx.fillStyle = K.c; ctx.fillRect(c.x + 14, c.y + 48, c.w - 28, 2);
    const T = (s2, y, size, col, bold = true) => { ctx.textAlign = 'center'; ctx.fillStyle = col; fitText(s2, cx, c.y + y, c.w - 28, size, 11, bold); };
    T(`${st}단계 문제 의뢰`, 34, 20, K.c); T(K.n, 76, 16, '#fff'); T(K.d, 98, 13, '#a9bccb', false);
    mbDots(s.r, cx, c.y + 130, K.c);
    T(`한 문제  ${P.one.toLocaleString()} G`, 176, 15, '#ffe28a'); T(miss ? '모두 정답 보너스는 내일 다시 도전해요' : `모두 정답  +${P.all.toLocaleString()} G`, 200, miss ? 12 : 15, miss ? '#8f9aa0' : '#ffd84a');
    if (end) { T(ok === MB_N ? '모두 정답! 보너스까지 받았어요' : `오늘 끝! ${MB_N}문제 중 ${ok}문제 정답`, 238, 14, '#9fffe0'); T('내일 새 문제가 와요', 266, 13, '#a9bccb', false); }
    else { rr(c.x + 38, c.y + 226, c.w - 76, 44, 7, on ? '#ff9a3a' : '#2a4358'); T(s.r.length || s.tries || s.hint ? `Enter ${s.r.length + 1}번부터 이어서` : 'Enter 문제 풀기', 254, 16, on ? '#1a1008' : '#dfe9f0'); }
  }
  qHelp('↑↓ 고르기  ·  Enter 풀기  ·  A 오늘  S 이야기  D 문제  ·  ←→ 다른 탭  ·  X 나가기');
}
/* ───────── 거리에 세운 게시판 (village.js drawStreet) ───────── */
const MB_X = 1285;   // 우물과 느티나무 사이, 긴 의자 뒤
function mbBoard(x) {
  const y = V_TOP + 4; if (x < -80 || x > W + 80) return; const r = (c, a, b, w, h) => { ctx.fillStyle = c; ctx.fillRect(x + a, y + b, w, h); };
  ell(x, y, 46, 7, 'rgba(0,0,0,.35)'); r('#3a2416', -36, -96, 7, 96); r('#3a2416', 29, -96, 7, 96);
  r('#3a2416', -46, -100, 92, 64); r('#7a5230', -43, -97, 86, 58); r('#24463c', -39, -93, 78, 50);
  [[1, -26], [2, 0], [3, 26]].forEach(([st, a]) => { r('#f4ead0', a - 11, -86, 22, 32); r(MB_LOOK[st].c, a - 11, -86, 22, 5); ctx.fillStyle = '#3a2a1a'; ctx.font = `bold 14px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(st, x + a, y - 64); });
  r('#d9a441', -24, -112, 48, 16); r('#fff0b8', -22, -110, 44, 2); ctx.fillStyle = '#3a2208'; ctx.font = `bold 11px ${FONT}`; ctx.fillText('문제', x, y - 100);
}
