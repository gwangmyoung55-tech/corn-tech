// 던전 브레이커 — 전직 화면: 두 갈래를 나란히 비교 · 고른 스킬 시범 · 체험 · 시험 · 바꾸기 (누른 뒤의 일은 town.js jobBuy)
/* JB.col 0 · 1 갈래(줄 = 스킬 A S D F) · 2 오른쪽 단추 */
const JB = { col: 0, row: 0, sig: '', bot: [0, 0] };
const JBG = { p: i => ({ x: 16 + i * 308, y: 88, w: 304, h: 408 }), sk: (i, r) => ({ x: 26 + i * 308, y: 246 + r * 36, w: 284, h: 34 }), act: i => ({ x: 648, y: 438 - i * 45, w: 280, h: 40 }) };
const roOf = n => { const k = (n.charCodeAt(n.length - 1) - 0xAC00) % 28; return k && k !== 8 ? '으로' : '로'; };   // 명궁으로 · 석궁사로
const jbBr = () => JOBS[CH.id][TOWN.jobSel || 0];
function jbInit() {   // 캐릭터나 갈래가 바뀌면 내 갈래부터
  const s = slot(), g = CH.id + '/' + s.job; if (JB.sig === g) return; JB.sig = g; JB.col = TOWN.jobSel = Math.max(0, JOBS[CH.id].findIndex(b => b.id === s.job)); JB.row = JB.skill = 0; jbCalm();
}
const jbCalm = () => { TOWN.jobConfirm = 0; TOWN.chgConfirm = 0; };   // 다른 것을 고르면 "한 번 더"를 처음부터
const jbSkill = () => CH.keys[SKEYS[JB.skill || 0]];
// 오른쪽 단추 (아래에서 위로)
function jbActs() {
  const s = slot(), b = jbBr(), done = jobOf(CH.id, s.job), one = '한 번 더 누르면 ', L = [];
  if (done) {
    const o = JOBS[CH.id].find(q => q.id !== done.id), ck = TOWN.chgConfirm > 0;
    L.push({ k: 'change', n: ck ? one + '바꿔요' : `${o.name}${roOf(o.name)} 바꾸기`, sub: `${JOB_CHANGE.toLocaleString()} G`, c: ck ? '#ff6a8a' : '#ffd84a', lit: s.gold >= JOB_CHANGE }, { k: 'done', n: '바뀐 스킬 다시 보기', c: done.color, lit: true });
  } else { const ck = TOWN.jobConfirm > 0, ok = s.lv >= JOB_LV; L.push({ k: 'exam', n: ck ? one + '시작' : `${b.name} 전직 시험`, sub: ok ? '' : `Lv${JOB_LV}에 열려요 (지금 Lv${s.lv})`, c: ck ? '#ff6a8a' : '#ffd84a', lit: ok, locked: !ok }); }
  L.push({ k: 'dojo', n: `${b.name} 체험하기`, c: '#8fd0ff', lit: true }); return L;
}
function jbDo(i) { const a = jbActs()[i]; if (a) { JB.col = 2; JB.row = i; jobBuy({ jobAct: a.k, locked: a.locked }); } }
function jbPick(col, row) { JB.col = col; JB.row = row; if (col < 2) { TOWN.jobSel = col; JB.skill = row; } TOWN.msgT = 0; jbCalm(); sfx('coin'); }
function jobInput() {
  jbInit(); const dx = (pressed.has('right') ? 1 : 0) - (pressed.has('left') ? 1 : 0), dy = (pressed.has('down') ? 1 : 0) - (pressed.has('up') ? 1 : 0), n = jbActs().length;
  if (dx) { const c = JB.col + dx; if (c < 0 || c > 2) { jbCalm(); setTab(TOWN.tab + dx); return; } if (c === 2) jbPick(2, 0); else jbPick(JB.col === 2 ? TOWN.jobSel || 0 : c, JB.skill || 0); return; }
  if (dy) { const r = JB.col === 2 ? JB.row - dy : JB.row + dy; if (r >= 0 && r < (JB.col === 2 ? n : 4)) jbPick(JB.col, r); return; }
  const k = SKEYS.findIndex(q => pressed.has(q)); if (k >= 0) { jbPick(TOWN.jobSel || 0, k); return; }   // A S D F: 그 스킬 시범
  if (pressed.has('atk') || pressed.has('start')) { if (JB.col === 2) jbDo(JB.row); else jbPick(2, jbActs().findIndex(a => a.k === 'dojo')); }
  else if (pressed.has('jump') || pressed.has('pause') || pressed.has('char')) { jbCalm(); townBack(); }
}
function jobClick(lx, ly) {
  jbInit(); const A = jbActs(); for (let i = 0; i < A.length; i++) if (vHit(JBG.act(i), lx, ly)) { jbDo(i); return; }
  for (let i = 0; i < 2; i++) { for (let r = 0; r < 4; r++) if (vHit(JBG.sk(i, r), lx, ly)) { jbPick(i, r); return; } if (vHit(JBG.p(i), lx, ly)) { jbPick(i, JB.skill || 0); return; } }
}
function drawJob(t) {
  jbInit(); const s = slot(), bs = JOBS[CH.id], done = jobOf(CH.id, s.job), sel = TOWN.jobSel || 0, F = '#cfe0d8';
  bs.forEach((b, i) => {
    const P = JBG.p(i), X = P.x + 10, on = sel === i, mine = done && done.id === b.id, c = b.color; if (on) uiGlow(P.x + 2, P.y + 2, P.w - 4, P.h - 4, 9); uiFrame(P.x, P.y, P.w, P.h, c);
    ctx.save(); uiBox(X, 98, 284, 88, 5); ctx.clip(); rr(X, 98, 284, 88, 0, '#0b1016'); const g = ctx.createRadialGradient(X + 214, 150, 6, X + 214, 150, 130); g.addColorStop(0, selA(c, .5)); g.addColorStop(1, selA(c, 0)); ctx.fillStyle = g; ctx.fillRect(X, 98, 284, 88);
    ell(X + 214, 179, 34, 6, 'rgba(0,0,0,.45)'); const n = (SHEETS[CH.id] || {}).idle; if (n) drawHeroAt(CH.id, jobRowFor(CH.id, b.id, ['idle', on ? Math.floor(t * 8) % n.length : 0]), X + 214, 180, 1, on ? 1 : .7, dyeOf(s)); ctx.restore();
    uiT(b.name, X + 10, 124, 21, '#fff1dc'); uiT(b.tag, X + 10, 145, 13, c); if (mine) { rr(X + 10, 156, 62, 20, 5, c); uiT('나의 길', X + 41, 171, 12, '#10160f', 'center'); } else if (!done) uiT(`뽑기 스킬 ${jobMorphN(b)}가지 변신`, X + 10, 170, 12, F, 'left', 0);
    uiT(`패시브 「${b.passive.n}」`, X, 204, 13, c); ctx.font = uiF(12, 0); const l = skWrap(b.passive.d, 282); ctx.textAlign = 'left'; ctx.fillStyle = F;
    if (b.basic || l.length === 1) { fitText(b.passive.d, X, 221, 284, 12, 10); if (b.basic) { ctx.fillStyle = F; fitText(b.basic, X, 237, 284, 12, 10); } } else l.slice(0, 2).forEach((v, k) => uiT(v, X, 221 + k * 16, 12, F, 'left', 0));
    b.skills.forEach(([k, nm, d], r) => { const q = JBG.sk(i, r), hot = on && (JB.skill || 0) === r; if (hot && JB.col < 2) uiGlow(q.x, q.y, q.w, q.h, 7); rr(q.x, q.y, q.w, q.h, 6, hot ? '#26313a' : '#171e26'); trKey(k, q.x + 7, q.y + 7, 20); ctx.textAlign = 'left'; uiT(nm, q.x + 35, q.y + 15, 13, '#fff1dc'); ctx.fillStyle = F; ctx.font = uiF(12, 0); fitText(d, q.x + 35, q.y + 29, 244, 12, 10); });
    uiT('갈래 성장', X, 408, 13, c); b.lvt.forEach((v, r) => { const got = mine && s.lv >= v.L, y = 425 + r * 16, tag = `${got ? '◆' : '◇'} Lv${v.L} ${v.n}`; uiT(tag, X, y, 12, got ? c : '#8d9aa0'); const w = ctx.measureText(tag).width + 8; ctx.fillStyle = got ? '#e9f3ee' : '#9fadb2'; ctx.textAlign = 'left'; ctx.font = uiF(12, 0); fitText(v.d, X + w, y, 284 - w, 12, 10); });
  });
  // 오른쪽: 고른 스킬 시범 · 설명 · 단추
  const b = bs[sel], id = jbSkill(), m = jobBase(CH, id, b.id), sk = b.skills[JB.skill || 0], X = 648; uiFrame(632, 88, 312, 408, b.color);
  rr(X, 104, 280, 96, 5, '#05080c'); if (SKD && !SKD.bad && SKD.sig === demoSig(id, b.id)) { ctx.save(); uiBox(X, 104, 280, 96, 5); ctx.clip(); ctx.imageSmoothingEnabled = false; ctx.drawImage(SKDC.cv, X, 104, 280, 96); if (SKD.t < .15) { ctx.fillStyle = `rgba(8,12,18,${1 - SKD.t / .15})`; ctx.fillRect(X, 104, 280, 96); } ctx.restore(); }
  rr(X + 5, 109, 38, 18, 4, 'rgba(0,0,0,.6)'); uiT('시범', X + 24, 122, 12, '#e6f4ff', 'center');
  rr(X, 210, 42, 42, 8, selA(b.color, .22)); ctx.save(); ctx.translate(X + 21, 231); ctx.scale(.75, .75); skillIcon(m.icon, 0, 0); ctx.restore();
  ctx.textAlign = 'left'; ctx.fillStyle = '#fff1dc'; fitText(sk[1], X + 52, 228, 226, 18, 13, true); ctx.fillStyle = b.color; fitText(`원래 ${CH.moves[id].name} · MP ${m.mp} · ${+m.cd.toFixed(1)}초`, X + 52, 248, 226, 12, 10);
  let y = uiLines(sk[2], X, 273, 280, F, 2) + 5; const nx = done && done.lvt.find(v => s.lv < v.L);
  JB.bot = uiLines(!done ? `시험에서 이기면 ${b.name}의 길로 확정돼요. 먼저 체험해 보세요!` : b !== done ? '바꿔도 레벨 · 장비 · 스킬은 그대로예요.' : nx ? `다음 성장: Lv${nx.L} 「${nx.n}」` : '갈래 성장이 모두 열렸어요!', X, y, 280, '#ffe9c4', 2);
  jbActs().forEach((a, i) => uiBtn(JBG.act(i), `${JB.col === 2 && JB.row === i ? 'Z  ' : ''}${a.n}`, a.c, a.lit, a.sub, a.lit ? '' : '#ff9a8a', JB.col === 2 && JB.row === i));
  uiFoot(`방향키 고르기   ·   A S D F 시범   ·   Z ${JB.col === 2 ? '정하기' : '체험 · 시험'}   ·   Tab 다른 가게   ·   X 닫기`);
}
