// 던전 브레이커 — 수학 문제 창 · 봉인 상자 · 보스방의 봉인 (문제 만들기 · 채점은 math.js)
// 판 상태: G.math = { unit 'f' | 'd', stage, boss: 0 아직 · 1 끝, failed }, 봉인 상자는 방에 달려요: room.seal = { t, st, q: 풀던 문제 }
// 열린 창: G.mq = { kind: 'box' | 'boss', p, ph: 'ask' | 'good' | 'sol', tries, second, in: { w, n, d, t }, f: 고른 칸, hint, msg, … } — G에 달려 있어서 판이 끝나면 같이 없어져요
const MATH_SEEN = { 1: [], 2: [], 3: [] }, MATH_KEEP = { 1: 2, 2: 5, 3: 10 };   // 최근에 본 틀은 다시 안 나와요
const MATH_ESS = { n: 3, h: 5, x: 8, r: 10 };
const SEAL = { col: '#7ff0ff', hi: '#3a8aa8', lo: '#1c4a62', rim: '#c8fbff' };
// 수학 문제가 나오는 판인지. 이야기 · 시험 · 탑 · 오늘의 던전은 빼요 (공허의 틈도 special이면 자동으로 빠져요)
const mathOn = () => !!(G && !DUNGEON.special && !G.tower && !G.daily && !G.mem && (!TEST_SEED || window.MATH_TEST));
const mqCur = () => scene === 'town' ? MBD.q : G && G.mq;   // 열린 창: 마을은 문제 의뢰 게시판 (mboard.js)
const mqOn = () => !!((scene === 'game' || scene === 'town') && mqCur());
const mathHintPrice = () => scene === 'town' ? mbHintPrice(MBD.q.stage) : Math.round(50 * DUNGEON.gold * DIFF.gold / 10) * 10;
const mStage = () => ({ n: 1, h: 2 })[DIFF.id] || 3;
// 새 판 (newGame): 단원을 고르고 싸움방 몇 곳에 봉인 상자를 숨겨요
function mathBegin() {
  if (!mathOn()) return;
  G.math = { unit: Math.random() < .5 ? 'f' : 'd', stage: mStage(), boss: 0, failed: false };
  const n = DIFF.id === 'n' ? 2 : DIFF.id === 'h' ? 2 + (Math.random() < .5 ? 1 : 0) : 3;
  shuffle(G.rooms.filter(r => !r.boss && r.foes.length)).slice(0, n).forEach(r => { r.seal = { t: 0, st: mStage() - (mStage() > 1 && Math.random() < .5 ? 1 : 0), q: null }; });
}
function mathNew(stage, like) {
  const S = MATH_SEEN[stage], unit = G.math.unit; let p;
  if (like) { const same = MATH_KINDS[stage - 1].map(k => k.id).filter(id => id !== like.id); do p = mathMake(stage, unit, same); while (p.q.join() === like.q.join()); return p; }   // 비슷한 문제 = 같은 틀, 다른 숫자
  p = mathMake(stage, unit, S); S.push(p.id); if (S.length > MATH_KEEP[stage]) S.shift(); return p;
}
const mqIn = p => ({ in: { w: '', n: '', d: '', t: '' }, f: p.form === 'dec' ? 't' : 'n', last: '', msg: '', mc: '' });
function mqOpen(kind, stage) {
  const seal = G.room.seal; let q = kind === 'box' && seal.q;
  if (!q) { const p = mathNew(stage); q = { kind, stage, p, ph: 'ask', tries: 0, second: false, hint: false, ...mqIn(p) }; if (kind === 'box') seal.q = q; }
  q.t = 0; q.lock = .45; q.sureT = 0; G.mq = q; keys.clear(); G.p.bufAtk = 0; G.p.running = 0; sfx('open');
}
/* ───────── 한 걸음마다 (step 앞): 보스방 문제 열기 · 봉인 상자 ───────── */
const mathSealUp = () => !!(G && G.math && G.room && G.room.seal && G.room.cleared && !G.room.seal.gone);
const sealAt = () => ({ x: RW / 2, y: (CFG.floorTop + CFG.floorBot) / 2 });
function mathNear() {
  if (!mathSealUp() || G.room.seal.t < .6 || G.trans || G.mode !== 'play') return false;
  const p = G.p, s = sealAt(); return Math.abs(p.x - s.x) < 72 && Math.abs(p.y - s.y) < 40 && p.z <= 0 && ['idle', 'walk'].includes(p.state);
}
function mathStep(dt) {
  const M = G.math; if (!M || G.mode !== 'play' || G.trans) return;
  if (G.room.boss && !G.room.cleared && !M.boss && !G.tut) { mqOpen('boss', M.stage); pressed.clear(); return; }
  if (!mathSealUp()) return;
  const S = G.room.seal; if (!S.t) { G.msg = '봉인 상자가 나타났어요!'; G.msgT = 2.4; sfx('charge'); } S.t += dt;
  if (pressed.has('atk') && mathNear()) { pressed.delete('atk'); mqOpen('box', S.st); }
}
/* ───────── 보스 문제를 틀렸을 때: 정예가 더 나와요 (상자 · 신화 · 균열 조각 없음 = noBox) ───────── */
function mathElites() {
  const ty = G.rooms.filter(r => !r.boss).flatMap(r => r.foes.map(f => f[0])), n = DIFF.id === 'n' ? 1 : 2, p = G.p;
  for (let i = 0; i < n; i++) {
    const x = clamp(p.x < RW / 2 ? p.x + 330 + i * 130 : p.x - 330 - i * 130, 80, RW - 80);
    const e = makeEnemy(ty[Math.floor(Math.random() * ty.length)], x, i % 2 ? CFG.floorBot - 24 : CFG.floorTop + 30);
    makeElite(e, isRift() ? riftAffixes() : shuffle(Object.keys(AFFIX)).slice(0, DIFF.elite[2])); e.noBox = true; G.enemies.push(e);
  }
  G.bannerText = `봉인이 폭주했다! 정예 ${n}마리 추가`; G.waveBanner = 2.4; G.shake = 10; sfx('roar');
  (G.tipQ = G.tipQ || []).push('문제를 틀려서 보스방 상자와 클리어 상자가 나올 확률이 절반이에요 — 다음엔 꼭 맞혀 봐요!');
}
const mathLost = () => !!(G.math && G.math.failed && G.room.boss && Math.random() < .5);   // boxRoll이 물어봐요
/* ───────── 창 조작 ───────── */
function mqClose() { if (scene === 'town') return mbClose(); G.mq = null; keys.clear(); pressed.clear(); G.p.bufAtk = 0; paused = false; }   // 문제 풀다 설정을 열었어도 바로 이어서
const mqSay = (q, s, c = '#ffd98a') => { q.msg = s; q.mc = c; };
function mqSubmit() {
  const q = mqCur(), r = mathCheck(q.p, q.in), key = JSON.stringify(q.in);
  if (r === 'empty') { mqSay(q, q.p.form === 'dec' ? '답을 숫자로 적어 주세요' : '분자와 분모를 모두 적거나, 자연수만 적어 주세요 (분모는 0이 될 수 없어요)'); sfx('deny'); return; }
  if (r === 'reduce') { mqSay(q, '값은 맞아요! 더 간단한 기약분수로 고쳐 봐요', '#9fffe0'); sfx('coin'); return; }
  if (r === 'ok') return mqGood();
  if (key === q.last) { mqSay(q, '방금 낸 답과 같아요 — 다시 한번 계산해 봐요'); sfx('deny'); return; }
  q.last = key; q.tries++; sfx('deny');
  if (q.kind === 'board' && q.tries < 2) mbMiss(q);
  if (q.kind !== 'box' && q.tries < 2) { mqSay(q, '아쉬워요, 다시 생각해 봐요 — 기회가 1번 남았어요', '#ff9a8a'); return; }
  mqFail();
}
function mqGood() {
  const q = mqCur(); q.ph = 'good'; q.lock = .5; q.msg = ''; sfx('clear');
  if (q.kind === 'board') return mbWin(q);
  if (q.kind === 'boss') { G.math.boss = 1; return; }
  const g = mathHintPrice() * 3, e = MATH_ESS[DIFF.id]; G.gold += g; slot().ess += e; q.rew = `+${g} G   정수 +${e}`; G.room.seal.gone = true; writeSave();
}
function mqFail() {
  const q = mqCur(); q.ph = 'sol'; q.lock = .7; q.msg = ''; q.sureT = 0;
  if (q.kind === 'board') mbLose(q); else if (q.kind === 'boss') { G.math.boss = 1; G.math.failed = true; } else if (q.second) G.room.seal.gone = true;
}
function mqNext() {   // 풀이를 다 봤을 때
  const q = mqCur(); if (q.lock > 0) return; if (q.kind === 'board') return mbNext(q);
  if (q.kind === 'box' && q.ph === 'sol' && !q.second) { const p = mathNew(q.stage, q.p); Object.assign(q, { p, ph: 'ask', second: true, tries: 0, hint: false, lock: .3, ...mqIn(p) }); mqSay(q, '비슷한 문제예요 — 이번엔 할 수 있어요!', '#9fffe0'); sfx('open'); return; }
  mqClose();
  if (q.kind === 'boss' && q.ph === 'sol') mathElites();
  else if (q.kind === 'boss') { G.bannerText = '봉인 해제! 보스와 정정당당하게!'; G.waveBanner = 1.8; }
  else if (q.ph === 'good') { const s = sealAt(); sparks(s.x, s.y - 30, 1, true, '#7ff0ff'); G.nums.push({ wx: s.x, wy: s.y - 60, v: q.rew, t: 0, c: '#ffd84a' }); sfx('coin'); }
}
function mqHint() {
  const q = mqCur(), c = mathHintPrice(), sl = slot(); if (q.hint) return;
  const pg = G ? G.gold : 0; if (pg + sl.gold < c) { mqSay(q, `골드가 모자라요 — 힌트는 ${c} G예요`, '#ff9a8a'); sfx('deny'); return; }
  const a = Math.min(pg, c); if (G) G.gold -= a; if (c > a) { sl.gold -= c - a; writeSave(); } q.hint = true; q.msg = ''; if (q.kind === 'board') mbHinted(q); sfx('coin');   // 이번 판에서 주운 골드부터
}
function mqQuit() {
  const q = mqCur();
  if (q.kind !== 'boss') { mqClose(); sfx('door'); return; }   // 풀던 문제는 상자에 그대로
  if (q.sureT > 0) { if (q.sureT < 3.5) { q.sureT = 0; mqFail(); sfx('deny'); } return; }
  q.sureT = 4; mqSay(q, '포기하면 틀린 것과 같아요 — 정말 포기하려면 X를 한 번 더', '#ff9a8a'); sfx('deny');
}
const MQ_MAX = { w: 5, n: 5, d: 4, t: 9 };
function mqKey(k) {
  const q = mqCur(); if (!q || q.lock > 0) return;
  if (q.ph !== 'ask') { if (k === 'quit' && q.kind === 'board') mqClose(); else if (['ok', 'atk', 'quit'].includes(k)) mqNext(); return; }
  if (k !== 'quit' && q.sureT > 0) { q.sureT = 0; q.msg = ''; }
  const v = q.in[q.f];
  if (/^\d$/.test(k)) { if (v.length < MQ_MAX[q.f]) { q.in[q.f] = v === '0' ? k : v + k; sfx('block'); } }
  else if (k === '.') { if (q.f === 't' && !v.includes('.') && v.length < MQ_MAX.t) { q.in.t = (v || '0') + '.'; sfx('block'); } }
  else if (k === 'back') { if (v) { q.in[q.f] = v.slice(0, -1); sfx('swing'); } }
  else if (k === 'next' || k === 'prev') { if (q.f !== 't') { const o = ['w', 'n', 'd']; q.f = o[(o.indexOf(q.f) + (k === 'next' ? 1 : 2)) % 3]; sfx('swing'); } }
  else if (k === 'ok') mqSubmit(); else if (k === 'hint') mqHint(); else if (k === 'quit') mqQuit();
}
// 창이 떠 있으면 키가 전투로 안 가요. O(설정)만 그대로 보내요 (audio.js keydown이 불러요 → true면 끝)
function mqKeydown(e) {
  if (!mqOn() || OPT_OPEN || e.ctrlKey || e.metaKey || e.altKey || e.code === 'KeyO') return false;
  const c = e.code, m = c.match(/^(?:Digit|Numpad)(\d)$/);
  const k = m ? m[1] : { Period: '.', NumpadDecimal: '.', Backspace: 'back', Delete: 'back', Tab: e.shiftKey ? 'prev' : 'next', ArrowRight: 'next', ArrowDown: 'next', ArrowLeft: 'prev', ArrowUp: 'prev', Enter: 'ok', NumpadEnter: 'ok', KeyH: 'hint', KeyX: 'quit', Escape: 'quit', KeyZ: 'atk' }[c];
  if (/^F\d+$/.test(c)) return false; e.preventDefault(); audioInit(); hasFocus = true;
  if (k && (!e.repeat || k === 'back')) mqKey(k); return true;
}
function mqTick(dt) { const q = mqCur(); q.t += dt; q.lock = Math.max(0, q.lock - dt); if (q.sureT > 0) { q.sureT -= dt; if (q.sureT <= 0) q.msg = ''; } }
/* ───────── 자리 ───────── */
const MQP = { x: 70, y: 46, w: 820, h: 446 }, MQK = { x: 610, y: 98, w: 80, h: 52, g: 6 };
function mqBtns() {
  const q = mqCur(), x = MQK.x, w = 252;
  if (q.ph !== 'ask') return [{ k: 'ok', x, y: 416, w, h: 46 }];
  const L = ['7', '8', '9', '4', '5', '6', '1', '2', '3', q.p.form === 'dec' ? '.' : 'next', '0', 'back'].map((k, i) => ({ k, x: x + i % 3 * (MQK.w + MQK.g), y: MQK.y + Math.floor(i / 3) * (MQK.h + MQK.g), w: MQK.w, h: MQK.h }));
  L.push({ k: 'ok', x, y: 334, w, h: 44 }, { k: 'hint', x, y: 384, w, h: 44 }, { k: 'quit', x, y: 434, w, h: 40 }); return L;
}
const mqBoxes = () => mqCur().p.form === 'dec' ? [{ f: 't', x: 128, y: 366, w: 150, h: 48 }] : [{ f: 'w', x: 128, y: 366, w: 66, h: 48 }, { f: 'n', x: 204, y: 341, w: 78, h: 44 }, { f: 'd', x: 204, y: 395, w: 78, h: 44 }];
function mqClick(x, y) {
  const q = mqCur(), on = r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h, b = mqBtns().find(on); if (b) { mqKey(b.k); return; }
  if (q.ph === 'ask' && !(q.lock > 0)) { const c = mqBoxes().find(on); if (c) { q.f = c.f; sfx('swing'); } }
}
/* ───────── 글 그리기: {5/6} · {2 1/2}는 위아래로 쌓은 분수 ───────── */
const mFont = s => { ctx.font = `bold ${s}px ${FONT}`; };
function mParts(word) { return word.split(/(\{[^}]*\})/).filter(Boolean).map(s => { const m = s.match(/^\{(?:(\d+) )?(\d+)\/(\d+)\}$/); return m ? { w: m[1] || '', n: m[2], d: m[3] } : { s }; }); }
function mPartW(p, s) { mFont(s); if (p.s !== undefined) return ctx.measureText(p.s).width; const a = p.w ? ctx.measureText(p.w).width + 4 : 0; mFont(mSmall(s)); return a + Math.max(ctx.measureText(p.n).width, ctx.measureText(p.d).width) + 10; }
const mSmall = s => Math.max(13, Math.round(s * .86));
// 줄들을 너비에 맞게 나누고 높이를 재요 → { rows: [{ ws, h }], h }
function mLayout(lines, maxW, s, gap = 0) {
  const rows = [], sp = s * .34; let H0 = 0;
  for (const line of lines) {
    let row = null, x = 0; const put = () => { if (row) { row.h = row.fr ? mSmall(s) * 2 + 10 : s * 1.5; H0 += row.h; rows.push(row); } };
    for (const word of line.split(/ (?![^{]*\})/)) { const ps = mParts(word), w = ps.reduce((a, p) => a + mPartW(p, s), 0); if (!row || x + w > maxW) { put(); row = { ws: [], fr: false }; x = 0; } row.ws.push({ ps, x }); row.fr = row.fr || ps.some(p => p.n); x += w + sp; row.w = x - sp; }
    put(); if (rows.length) { rows[rows.length - 1].h += gap; H0 += gap; }
  }
  return { rows, h: H0, s, w: Math.max(0, ...rows.map(r => r.w)) };
}
function mFit(lines, maxW, maxH, sizes, gap) { let L; for (const s of sizes) { L = mLayout(lines, maxW, s, gap); if (L.h <= maxH && L.w <= maxW && (s <= 20 || L.rows.length === lines.length)) return L; } return L; }
function mDraw(L, x0, y0, col) {
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; let y = y0; const s = L.s, k = mSmall(s);
  for (const r of L.rows) {
    const base = r.fr ? k * 2 + 10 : s * 1.5, cy = y + base / 2;
    for (const w of r.ws) { let x = x0 + w.x; for (const p of w.ps) {
      const pw = mPartW(p, s); ctx.fillStyle = col; mFont(s);
      if (p.s !== undefined) ctx.fillText(p.s, x, cy);
      else { let a = x; if (p.w) { ctx.fillText(p.w, x, cy); a += ctx.measureText(p.w).width + 4; } const fw = x + pw - a; mFont(k); ctx.textAlign = 'center'; ctx.fillText(p.n, a + fw / 2, cy - k * .5 - 2); ctx.fillText(p.d, a + fw / 2, cy + k * .5 + 4); ctx.fillRect(a + 2, cy, fw - 4, Math.max(2, Math.round(s / 14))); ctx.textAlign = 'left'; }
      x += pw;
    } }
    y += r.h;
  }
}
const mAns = p => `${new MNum(p.ans[0], p.ans[1], p.form === 'dec' ? 'd' : 'f')}${p.unit ? ' ' + p.unit : ''}`;
const MQ_NAME = ['', '쉬운 계산', '섞어 풀기', '긴 문제'];
function drawMath(t) {
  const q = mqCur(), p = q.p, P = MQP, boss = q.kind === 'boss', brd = q.kind === 'board', C0 = boss ? '#ff8a6a' : brd ? MB_LOOK[q.stage].c : '#6ad8ff', LX = 96, LW0 = 488;
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(-OX, 0, W + 2 * OX, H);
  ctx.fillStyle = '#08121c'; ctx.fillRect(P.x, P.y, P.w, P.h); ctx.strokeStyle = C0; ctx.lineWidth = 2; ctx.strokeRect(P.x + 1, P.y + 1, P.w - 2, P.h - 2);
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = C0; mFont(20); ctx.fillText(boss ? '보스방의 봉인' : brd ? '문제 의뢰' : '봉인 상자', LX, 72);
  if (q.ph === 'ask') { ctx.fillStyle = '#c9b36a'; mFont(13); ctx.fillText(`가진 골드 ${((G ? G.gold : 0) + slot().gold).toLocaleString()} G`, LX + 156, 73); }
  ctx.textAlign = 'right'; ctx.fillStyle = '#a9bccb'; mFont(13); ctx.fillText(`${q.stage}단계 · ${q.stage === 1 ? ((brd ? p.u : G.math.unit) === 'f' ? '분수의 곱셈' : '소수의 곱셈') : MQ_NAME[q.stage]}${brd ? ` · ${q.no} / ${MB_N}번` : ''}${q.ph !== 'ask' ? '' : boss || brd ? ` · 기회 ${2 - q.tries}번` : q.second ? ' · 한 번 더' : ''}`, 864, 72);
  const B = mqBtns(), btn = (b, txt, bg, fg, s = 17) => { rr(b.x, b.y, b.w, b.h, 6, bg); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = fg; mFont(s); ctx.fillText(txt, b.x + b.w / 2, b.y + b.h / 2 + 1); };
  if (q.ph === 'ask') {
    const L = mFit(p.q, LW0, 224, q.stage === 3 ? [17, 16, 15, 14, 13] : [36, 28, 24, 20, 18, 16], q.stage === 3 ? 4 : 10); mDraw(L, LX, 98 + (q.stage === 3 ? 0 : Math.max(0, (214 - L.h) / 2)), '#fff4d8');
    ctx.textAlign = 'left'; ctx.fillStyle = '#a9bccb'; mFont(14); ctx.fillText('답', LX, 390);
    for (const c of mqBoxes()) {
      const on = q.f === c.f, v = q.in[c.f]; ctx.fillStyle = '#12283a'; ctx.fillRect(c.x, c.y, c.w, c.h); ctx.strokeStyle = on ? '#ffd84a' : '#4a6a82'; ctx.lineWidth = on ? 3 : 1.5; ctx.strokeRect(c.x, c.y, c.w, c.h);
      ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; mFont(20); ctx.fillText(v + (on && Math.sin(q.t * 7) > 0 ? '|' : ''), c.x + c.w / 2, c.y + c.h / 2 + 1);
    }
    if (p.form !== 'dec') { ctx.fillStyle = '#fff'; ctx.fillRect(202, 389, 82, 2.5); }
    ctx.textAlign = 'left'; ctx.fillStyle = '#fff4d8'; mFont(17); ctx.fillText(p.unit, 294, 391);
    if (p.form !== 'dec') { ctx.fillStyle = '#8aa0b2'; ctx.font = `12px ${FONT}`; ctx.fillText('자연수 칸은 비워도 돼요', 294 + (p.unit ? 52 : 0), 391); }
    ctx.fillStyle = q.msg ? q.mc : '#a9bccb'; fitText(q.msg || '시간 제한은 없어요 — 종이에 천천히 풀어 보세요', LX, q.hint ? 324 : 462, LW0, 14, 11, true);
    if (q.hint) { rr(LX - 6, 444, LW0 + 8, 42, 6, '#3a3210'); const HL = mFit(['힌트  ' + p.hint], LW0 - 8, 40, [15, 14, 13, 12, 11], 0); mDraw(HL, LX + 2, 465 - HL.h / 2, '#ffe28a'); }
    const NM = { next: '다음 칸', back: '지우기' };
    for (const b of B) {
      if (b.k === 'ok') btn(b, 'Enter 정답 확인', '#ff9a3a', '#1a1008');
      else if (b.k === 'hint') btn(b, q.hint ? '힌트를 봤어요' : `H 힌트 보기  ${mathHintPrice()} G`, '#43390f', q.hint ? '#8f8458' : '#ffe28a', 15);
      else if (b.k === 'quit') btn(b, boss ? q.sureT > 0 ? 'X 정말 포기할까요?' : 'X 포기하기 (두 번 눌러요)' : brd ? 'X 나중에 이어서 풀기' : 'X 그냥 두고 가기', '#142230', q.sureT > 0 ? '#ff9a8a' : '#a9bccb', 13);
      else btn(b, NM[b.k] || b.k, '#2a4358', '#fff', NM[b.k] ? 14 : 22);
    }
  } else {
    const good = q.ph === 'good', L = mFit(p.q, LW0, 156, q.stage === 3 ? [14, 13, 12] : [24, 20, 18, 16, 14], q.stage === 3 ? 1 : 6); mDraw(L, LX, 94, '#c8d4de');
    ctx.fillStyle = '#2a4358'; ctx.fillRect(LX, 266, LW0, 2); ctx.textAlign = 'left'; ctx.fillStyle = '#9fffe0'; mFont(15); ctx.fillText('풀이', LX, 284);
    const S = mFit(p.steps, LW0, 128, [18, 17, 16, 15, 14, 13, 12], 5); mDraw(S, LX, 298, '#fff4d8');
    mDraw(mFit(['답  ' + mAns(p)], LW0, 44, [18, 16], 0), LX, 440, '#ffd84a');
    const cx = MQK.x + 126; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = good ? '#ffd84a' : '#ffb09a'; mFont(30); ctx.fillText(good ? '정답이에요!' : '아쉬워요', cx, 160);
    if (brd) mbDots(SAVE.mbd.b[q.stage].r, cx, 222, MB_LOOK[q.stage].c); else if (!boss) boxIcon(SEAL, cx, 270, 3.2, good ? 6 : 0);
    const T = brd ? good ? q.bonus ? [q.rew, '5문제 모두 정답!', `보너스 ${q.bonus}`] : ['의뢰 완수!', q.rew] : ['풀이를 천천히 읽어 봐요', '이 문제의 골드는 못 받아요'] : good ? boss ? ['봉인이 풀렸어요', '보스와 정정당당하게 싸워요'] : ['봉인 상자가 열렸어요', q.rew] : boss ? ['봉인이 폭주해요!', `정예 ${DIFF.id === 'n' ? 1 : 2}마리가 더 나와요`, '상자가 나올 확률 50% 감소'] : q.second ? ['풀이를 잘 읽어 봐요', '다음 상자에서 다시 도전해요'] : ['풀이를 천천히 읽어 봐요', '비슷한 문제를 한 번 더 줄게요'];
    T.forEach((s, i) => { ctx.textAlign = 'center'; ctx.fillStyle = i ? (good ? '#ffe28a' : '#ffd0c0') : '#fff'; fitText(s, cx, (boss ? 220 : 308) + i * 28, 250, 16, 12, true); });
    btn(B[0], brd ? q.no < MB_N ? 'Enter 다음 문제' : 'Enter 게시판으로' : good ? boss ? 'Enter 보스와 싸우기' : 'Enter 닫기' : boss ? 'Enter 싸우러 가기' : q.second ? 'Enter 닫기' : 'Enter 한 번 더 풀기', q.lock > 0 ? '#7a5a34' : '#ff9a3a', '#1a1008', 16);
  }
  ctx.restore();
}
/* ───────── 방 가운데의 봉인 상자 ───────── */
function drawSeal(cam, t) {
  if (!mathSealUp()) return; const S = G.room.seal, s = sealAt(), x = s.x - cam, k = Math.min(1, S.t / .5); if (x < -80 || x > W + 80 || !S.t) return;
  ctx.save(); ctx.globalAlpha = k; const gl = ctx.createRadialGradient(x, s.y - 14, 4, x, s.y - 14, 70); gl.addColorStop(0, `rgba(110,230,255,${.42 + .14 * Math.sin(t * 3)})`); gl.addColorStop(1, 'rgba(110,230,255,0)'); ctx.fillStyle = gl; ctx.fillRect(x - 70, s.y - 84, 140, 140);
  ctx.strokeStyle = 'rgba(150,240,255,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, s.y, 40, 14, 0, 0, Math.PI * 2); ctx.stroke();
  boxIcon(SEAL, x, s.y, 2.2); ctx.fillStyle = '#d8ffff';
  for (const [a, b] of [['×', 0], ['÷', 2.1], ['=', 4.2]]) { ctx.font = `bold 14px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(a, x + Math.cos(t * 1.4 + b) * 38, s.y - 22 + Math.sin(t * 1.4 + b) * 12); }
  ctx.restore();
}
function drawSealUI(cam) {
  if (!mathSealUp() || !G.room.seal.t || G.mode !== 'play') return; const s = sealAt(), x = s.x - cam, near = mathNear(), txt = near ? 'Z 문제 풀고 열기' : '봉인 상자';
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.font = `bold ${near ? 15 : 13}px ${FONT}`; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.strokeText(txt, x, s.y - 58); ctx.fillStyle = near ? '#ffd84a' : '#9feeff'; ctx.fillText(txt, x, s.y - 58); ctx.restore();
}
