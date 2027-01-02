// 던전 브레이커 — 실시간 결투의 판 진행: 쓰러짐 · 시간 끝 · 끊김 · 다시 하기 (live.js 다음)
// 모든 파일은 같은 전역 공간을 써요. 결과는 방장(host) 화면이 두 사람의 알림을 모아 한 번만 발표해요.
/* D.ph: ready → fight → (시간 끝이면 wait) → end → 다음 판. 끊기면 lost: 15초 기다리고, 이어지면 그 판을 처음부터.
   L.rep = { me, foe } 이번 판의 알림 { down 쓰러졌나, t 언제(내 시계), hp } · L.cut = [방장, 손님] 끊긴 횟수 · L.foeHide 상대가 화면을 가림 */
const LR = { wait: 15000, quiet: 3000, ask: 5000, tie: 200, back: 2 };
// 두 사람(a 방장 · b 손님)의 끝 모습 → 누가 이겼나
const liveRound = (aDown, bDown, aHp, bHp) => aDown || bDown ? (aDown && bDown ? 'draw' : aDown ? 'b' : 'a') : { me: 'a', foe: 'b', draw: 'draw' }[duelRound(aHp, bHp)];
const LR_R = ['draw', 'a', 'b', 'void'], lrMine = r => r === 'draw' || r === 'void' ? r : (r === 'a') === G.duel.live.host ? 'me' : 'foe', lrHost = r => r === 'me' || r === 'foe' ? ((r === 'me') === G.duel.live.host ? 'a' : 'b') : r;   // 방장 기준 ↔ 내 기준
const lrList = v => Array.isArray(v) && v.length <= DUEL.max && v.every(x => x === 0 || x === 1 || x === 2) ? v : undefined, lrNum = lnNum(0, 3);
Object.assign(LN_K, {
  go: { q: lnNum(0, 1e9), c0: lnNum(0, 9), c1: lnNum(0, 9), l: lrList }, redo: { q: lnNum(0, 1e9), me: lnNum(0, 1) }, down: { q: lnNum(0, 1e9), t: lnNum(0, 1e12) }, time: { q: lnNum(0, 1e9), hp: lnNum(0, 1) },
  round: { q: lnNum(0, 1e9), r: lrNum }, over: { r: lrNum }, hide: { on: lnNum(0, 1) }, again: {}, start: { q: lnNum(0, 1e9) }, bye: {},
});
const liveRoundNew = () => ({ rep: { me: null, foe: null }, cut: [0, 0], foeHide: false, hideAt: document.hidden ? lnNow() : 0, askAt: 0, redoAt: 0, ep: LN.ep || 0, lostAt: 0, sAt: lnNow(), lat: 0, again: false, foeAgain: false, left: false });
const lrEp = () => G.duel.live.ep;   // 지금 판의 이름표: 방장이 판을 열 때마다 1씩 올려요. 다른 판 · 지난 경기의 말을 거르는 데 써요
const lrNew = () => (LN.ep = (LN.ep || 0) + 1), lrDone = () => duelMatch(G.duel.L);   // lrDone: 이미 정해진 승패 (끊겨도 안 바뀌어요)
/* ───────── 한 화면마다 (liveTick에서). dt는 진짜 시간이라 맞아서 멈칫해도 두 시계가 같이 가요 ───────── */
function liveRoundTick(dt) {
  const D = G.duel, L = D.live, p = G.p, t = lnNow(); if (G.mode !== 'play') return; D.phT += dt;
  if (D.ph === 'end' && lrDone()) { if (D.phT >= DU_END) liveFinish(lrDone()); return; }
  if (!LN.foe && LN.ph !== 'link') return liveOver(LN.want && LN.no ? 'me' : 'foe');   // 상대가 방에서 나감 · 내가 방에서 밀려남
  const quiet = LN.ph !== 'on' || t - LN.heard > LR.quiet; if (LN.lone && quiet) return liveOver(LN.lone);   // 방에서는 이미 나갔고 연결도 조용해짐
  const bad = LN.ph !== 'on' || t - L.sAt > LR.quiet || L.foeHide || L.hideAt;
  if (D.ph === 'lost') { if (t - L.lostAt > LR.wait) return liveGiveUp();
    if (!bad && t - L.sAt < 500) { if (L.host) liveGo(); else if (t - L.redoAt > 500) { L.redoAt = t; lnSend({ k: 'redo', q: lrEp(), me: L.mine ? 1 : 0 }, true); } }   // 손님만 끊긴 줄 알 때도 다시 하게 부탁해요
    else if (t - L.lostAt > LR.ask && t - L.askAt > 2500) { L.askAt = t; lnTell({ k: 'foe' }); } return; }
  if (bad) return liveLost();
  if (D.ph === 'ready') { if (D.phT >= DU_READY) { D.ph = 'fight'; D.phT = 0; } return; }
  if (D.ph === 'end') { if (D.phT < DU_END) return; if (L.host) liveGo(); return; }
  if (D.ph === 'fight') {
    D.t = Math.max(0, D.t - dt);
    if (!L.rep.me) { if (p.hp <= 0) { L.rep.me = { down: true, t, hp: 0 }; lnSend({ k: 'down', q: lrEp(), t: Math.round(t) }, true); } else if (D.t <= 0) { D.ph = 'wait'; L.rep.me = { down: false, t, hp: liveHp() }; lnSend({ k: 'time', q: lrEp(), hp: liveHp() }, true); } }
  }
  if (L.host) liveJudge(t);
}
// 방장: 알림이 다 모이면 발표. 한 명만 쓰러졌으면 상대도 0.2초 안에 쓰러졌는지 말이 올 때까지 조금 기다려요
function liveJudge(t) {
  const L = G.duel.live, a = L.rep.me, b = L.rep.foe; if (!a && !b) return; let ad = !!a && a.down, bd = !!b && b.down;
  if (!(a && b)) { if (!ad && !bd) return; if (t - (a || b).t < LR.tie + L.lat * 2 + 100) return; }
  if (ad && bd && Math.abs(a.t - b.t) > LR.tie) { if (a.t < b.t) bd = false; else ad = false; }
  const r = liveRound(ad, bd, a ? a.hp : liveHp(), b ? b.hp : G.duel.e.hp / G.duel.e.maxHp); lnSend({ k: 'round', q: lrEp(), r: LR_R.indexOf(r) }, true); duelRoundEnd(lrMine(r));
}
// 새 판 (방장): 지난 판 결과를 모두 같이 보내서, 끊겼다 와도 두 화면이 맞아요
function liveGo() { const D = G.duel, L = D.live; L.ep = lrNew(); lnSend({ k: 'go', q: L.ep, c0: L.cut[0], c1: L.cut[1], l: D.L.map(r => LR_R.indexOf(lrHost(r))) }, true); duelReset(); }
/* ───────── 끊김 ───────── */
function liveLost(by) {
  const D = G.duel, L = D.live; if (lrDone()) return; D.ph = 'lost'; D.phT = 0; L.lostAt = lnNow(); G.p.vx = 0; G.projs = []; G.zones = [];
  const me = !!L.hideAt || !LN.in, foe = L.foeHide || LN.away, who = by ? by : me === foe ? [0, 1] : [(foe ? !L.host : L.host) ? 0 : 1];   // 누구 탓인지 모르면 둘 다
  L.mine = me && !foe; for (const i of who) L.cut[i]++; const over = L.cut.map(n => n > LR.back); if (over[0] || over[1]) liveOver(over[0] && over[1] ? 'void' : lrMine(over[0] ? 'b' : 'a'));
}
// 15초가 지남: 상대가 없어졌으면 내가, 내가 없어졌으면 상대가 이겨요. 모르면 무효
function liveGiveUp() { const L = G.duel.live, me = !!L.hideAt || L.gone || !LN.in, foe = L.foeHide || LN.away; liveOver(me === foe ? 'void' : foe ? 'me' : 'foe'); }
function liveOver(r) { if (lrDone()) return liveFinish(lrDone()); lnSend({ k: 'over', r: LR_R.indexOf(lrHost(r)) }, true); liveFinish(r, true); }
function liveHide(on) {
  if (!liveOn()) return; const L = G.duel.live; lnSend({ k: 'hide', on: on ? 1 : 0 }, true);
  if (on) { L.hideAt = L.hideAt || lnNow(); return; } if (!L.hideAt) return; if (lnNow() - L.hideAt > LR.wait) L.gone = true; if (G.mode === 'play' && G.duel.ph !== 'lost') { liveLost(); } L.hideAt = 0; L.sAt = Math.max(L.sAt, lnNow() - LR.quiet + 500);
}
document.addEventListener('visibilitychange', () => liveHide(document.hidden)); addEventListener('pagehide', () => { if (liveOn()) lnSend({ k: 'bye' }, true); });
/* ───────── 경기 끝 ───────── */
function liveFinish(r, cut) {
  const D = G.duel, w = lrDone(); if (G.mode !== 'play') return; if (cut && w) { r = w; cut = false; } D.live.over = cut ? r : ''; duelFinish(r); if (r === 'me') { SAVE.duel.live = (SAVE.duel.live || 0) + 1; writeSave(); }
  D.note = r === 'void' ? '연결이 끊겨서 이번 결투는 없던 일로 해요' : cut ? (r === 'me' ? '상대가 나갔어요' : '연결이 끊겨서 졌어요') : `실시간 결투 ${SAVE.duel.live || 0}번 이겼어요`;
}
function liveAgain() { const L = G.duel.live; if (G.mode === 'play' || G.endT < 1 || L.again || L.left || LN.ph !== 'on') return; L.again = true; lnSend({ k: 'again' }, true); sfx('coin'); liveAgainGo(); }
function liveAgainGo() { const L = G.duel.live; if (L.host && L.again && L.foeAgain) { lnSend({ k: 'start', q: lrNew() }, true); liveRestart(); } }
const liveRestart = () => liveStart(G.duel.foe.f, { nick: G.duel.foe.nick });
// 결투를 떠나기: 상대에게 알리고 방에서 나와요
function liveLeave() { if (!G || !G.duel || !G.duel.live) return; lnSend({ k: 'bye' }, true); LN.on = () => {}; DU.back = 'live'; setTimeout(() => { if (liveOn()) return; lnOut(); if (!luShow()) lnOff(); }, 150); }   // 작별 말이 나갈 틈을 줘요
// 판 진행 말 받기 (liveGot에서)
function liveRoundGot(m) {
  const D = G.duel, L = D.live, now = m.q === lrEp() && G.mode === 'play' && D.ph !== 'end' && D.ph !== 'lost';
  switch (m.k) {
    case 'down': if (L.host && now) L.rep.foe = { down: true, t: m.t + (L.off || 0) - L.lat, hp: 0 }; break;
    case 'time': if (L.host && now && !(L.rep.foe && L.rep.foe.down)) L.rep.foe = { down: false, t: lnNow(), hp: m.hp }; break;
    case 'round': if (!L.host && now) duelRoundEnd(lrMine(LR_R[Math.round(m.r)])); break;
    case 'go': if (L.host) break; if (G.mode !== 'play') { lnSend({ k: 'over', r: LR_R.indexOf(lrHost(D.res)) }, true); break; } LN.ep = L.ep = m.q; L.cut = [m.c0, m.c1]; D.L = m.l.map(r => lrMine(LR_R[r])); duelReset(); break;
    case 'redo': if (!L.host || m.q !== lrEp()) break; if (G.mode !== 'play') lnSend({ k: 'over', r: LR_R.indexOf(lrHost(D.res)) }, true); else if (lrDone()) liveFinish(lrDone()), lnSend({ k: 'over', r: LR_R.indexOf(lrHost(D.res)) }, true); else if (D.ph !== 'lost') liveLost(m.me ? [1] : null); break;
    case 'over': liveFinish(lrMine(LR_R[Math.round(m.r)]), true); break;
    case 'hide': L.foeHide = m.on > 0; break;
    case 'bye': L.left = true; if (G.mode === 'play') liveFinish('me', true); else D.note = '상대가 나갔어요'; break;
    case 'again': L.foeAgain = true; if (G.mode !== 'play' && !L.again) D.note = `${D.foe.nick}: 한 판 더 해요!`; liveAgainGo(); break;
    case 'start': if (!L.host && G.mode !== 'play') { LN.ep = m.q; liveRestart(); }
  }
}
// 기다리는 동안 가운데에 알려요 (drawDuelHud 끝에서)
function drawLiveHud() {
  const D = G.duel; if (D.ph !== 'lost') return; const s = Math.max(0, Math.ceil((LR.wait - (lnNow() - D.live.lostAt)) / 1000)); ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(-OX, H / 2 - 62, W + 2 * OX, 92); ctx.textAlign = 'center';
  bigText('연결을 기다리는 중', W / 2, H / 2 - 20, 28, '#fff1dc'); ctx.font = `bold 17px ${FONT}`; ctx.fillStyle = '#9fffe0'; ctx.fillText(`${s}초 안에 이어지면 이 판을 처음부터 다시 해요`, W / 2, H / 2 + 12); ctx.restore();
}
