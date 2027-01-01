// 던전 브레이커 — 결투장 창 #du: 분신 등록 · 상대 고르기 · 순위 · 결과 보내기 (auction.js 다음)
// 서버 · 초대 코드는 경매장과 같이 써요 (auAsk · AUME). 코드가 없거나 서버가 쉬어도 연습 분신 셋과는 싸울 수 있어요.
// 결과 보내기: SAVE.duel.pend 끝에 적고 저장 → 서버에 보냄 → 답이 오면 지움. 답을 못 받으면 창을 열 때 같은 번호로 다시 보내요 (서버가 한 번만 세요)
const DU = { tab: 'foe', st: null, err: '', busy: false };
const DU_ERR = { net: '친구 결투장이 잠시 쉬어요. 연습 상대와는 싸울 수 있어요', ban: '지금은 친구 결투장을 쓸 수 없어요', bad: '등록할 수 없는 모습이에요', gone: '상대가 등록을 바꿔서 결과를 못 남겼어요', code: '코드가 바뀌었어요. 경매장에서 새 코드를 넣어 주세요' };
const duErr = r => DU_ERR[r.err] || (r.err === 'server' ? DU_ERR.net : AU_ERR[r.err]) || DU_ERR.net;
const duEl = id => document.getElementById(id), duIsOpen = () => { const e = duEl('du'); return !!e && e.classList.contains('on'); };
const duBtn = (t, f, cls, off) => { const b = auMk('button', cls || '', t); b.type = 'button'; b.disabled = !!off || DU.busy; b.addEventListener('click', f); return b; };
function duSay(t, bad) { const m = duEl('duMsg'); m.textContent = t || ''; m.classList.toggle('bad', !!bad); }
const duOn = () => !!AUME.code && aucOn() && !moveOld();   // Claude 링크에서는 서버에 못 가요 (move.js)
/* ───────── 열기 · 닫기 ───────── */
function duOpen() { Object.assign(DU, { tab: DU.back || 'foe', back: '', st: null, err: '' }); keys.clear(); duEl('du').classList.add('on'); duSay(''); sfx('open'); if (DU.tab === 'live') luTab(true); duDraw(); duLoad(); setTimeout(() => { if (duIsOpen()) duEl('du').querySelector('.win').focus(); }, 0); }
function duClose(quiet) { if (!duIsOpen()) return; duEl('du').classList.remove('on'); if (!liveOn() && !LU.go) luTab(false); if (quiet !== true) sfx('coin'); const g = duEl('game'); if (g) g.focus(); }
function duKey(e) { if (e.key === 'Escape' || e.code === 'KeyX') { e.preventDefault(); duClose(); } }
duEl('duX').addEventListener('click', duClose); duEl('du').addEventListener('pointerdown', e => { if (e.target.id === 'du') duClose(); });
/* ───────── 서버 ───────── */
let duSending = null, duLast = {};   // 보내는 중인 약속: 겹쳐 보내지 않게 · duLast: 번호마다 받은 답
const duMine = () => SAVE.duel.pend.find(p => p.pid === AUME.pid);   // 다른 코드로 남긴 것은 그대로 둬요
function duSend() { return duSending || (duSending = duSendAll().finally(() => { duSending = null; })); }
async function duSendAll() {
  for (let P; AUME.code && (P = duMine());) {
    const r = await auAsk({ op: 'duelEnd', id: P.id, foe: P.foe, res: P.res }); duLast = { id: P.id, r };
    if (!r.ok && ['net', 'server', 'wait', 'code', 'other'].includes(r.err)) return;   // 처리됐는지 모름 → 남겨 두고 같은 번호로 다시
    SAVE.duel.pend = SAVE.duel.pend.filter(p => p.id !== P.id); writeSave();
  }
}
async function duLoad() {
  if (!duOn()) return; await duSend(); const r = await auAsk({ op: 'duel' }); if (!duIsOpen()) return;
  if (r.ok) { DU.st = duTidy(r); DU.err = ''; } else DU.err = duErr(r); duDraw();
}
// 서버에서 온 것 정리: 이상한 분신 · 줄은 그것만 빼요
function duTidy(r) {
  const n = v => Math.max(0, Math.floor(+v) || 0), arr = v => Array.isArray(v) ? v.filter(e => e && typeof e === 'object' && typeof e.nick === 'string') : [], me = r.me || {};
  return { me: { pts: n(me.pts), w: n(me.w), l: n(me.l), d: n(me.d), f: duelClean(me.f) }, list: arr(r.list).map(e => ({ id: String(e.pid), nick: e.nick.slice(0, 12), left: n(e.left), f: duelClean(e.f) })).filter(e => e.f), rank: arr(r.rank).map(e => ({ nick: e.nick.slice(0, 12), pts: n(e.pts), w: n(e.w), mine: !!e.mine })) };
}
async function duPut() {
  if (DU.busy || isOp()) return; DU.busy = true; duDraw(); const r = await auAsk({ op: 'duelPut', f: duelSnap(slot()) }).finally(() => { DU.busy = false; }); if (!duIsOpen()) return;
  if (r.ok) { duSay('등록했어요! 이제 친구들이 이 모습과 겨뤄요'); sfx('open'); await duLoad(); } else { duSay(duErr(r), true); sfx('deny'); duDraw(); }
}
/* ───────── 결투 ───────── */
function duFight(foe, friend) {
  if (DU.busy) return; duClose(true);
  duelStart(foe, res => { const D = G.duel; if (!friend) { D.note = res === 'me' ? '연습 결투 승리! 친구와도 겨뤄 보세요' : '연습이에요. 다시 도전해 봐요'; return; } duResult(D, foe, res); });
}
function duResult(D, foe, res) {
  if (res === 'me') SAVE.duel.win++;
  const P = { id: auId(), pid: AUME.pid, foe: foe.id, res: res === 'me' ? 'win' : res === 'foe' ? 'loss' : 'draw' }; SAVE.duel.pend.push(P); writeSave(); achCheck(); D.note = '결과를 보내는 중이에요';
  duSend().then(() => {
    if (SAVE.duel.pend.some(p => p.id === P.id)) { D.note = '인터넷이 끊겨서 나중에 결과를 보낼게요'; return; }
    const r = duLast.id === P.id ? duLast.r : { ok: true, add: 0, left: 0 };
    D.note = !r.ok ? duErr(r) : r.add > 0 ? `승점 +${r.add} (모두 ${r.pts}점) · 오늘 ${r.left}번 남았어요` : res === 'foe' ? `져도 잃는 것은 없어요 · 오늘 ${r.left}번 남았어요` : '오늘은 이 친구와 다 겨뤘어요. 승점은 내일 또 받아요';
  });
}
// 결투를 마치고 마을에 오면 결투장 앞에서 창을 다시 열어요 (goTown 끝에서)
function duBack(done) { if (TALK) return; vPlace('street', VBLD.find(b => b.id === 'arena').x, V_TOP + 22, 1); if (done) duOpen(); }
/* ───────── 그리기: 글자는 모두 textContent ───────── */
const duJob = f => { const b = jobOf(f.cls, f.job); return b ? b.name : CHARS[f.cls].job || CHARS[f.cls].name; };
function duFace(f) {   // 서 있는 모습 (그림을 아직 못 읽었으면 읽은 뒤에)
  const c = auMk('canvas', 'ic'), q = c.getContext('2d'); c.width = 52; c.height = 60; c.setAttribute('aria-hidden', 'true');
  const draw = () => { const r = jobRowFor(f.cls, f.job, ['idle', 0]), [x, y, w, h, ax, ay] = SHEETS[f.cls][r[0]][r[1]], dc = dyeCell(f.cls, r[0], r[1], dyeOf(f)); q.drawImage(dc || IMGS[f.cls], dc ? 0 : x, dc ? 0 : y, w, h, 26 - ax, 58 - ay, w, h); };
  if (imgReady(f.cls)) draw(); else IMGS[f.cls].addEventListener('load', draw, { once: true }); return c;
}
function duRow(foe, sub, btn) { return auMk('div', 'rw', null, [duFace(foe.f), auMk('div', 'tx', null, [auMk('b', '', foe.nick), auMk('span', 'dim', `${duJob(foe.f)} Lv${foe.f.lv}${sub ? ' · ' + sub : ''}`)]), btn]); }
function duDraw() {
  const S = DU.st, B = duEl('duBody'), op = isOp(), on = duOn();
  duEl('duTabs').replaceChildren(...[['foe', '분신'], ...(lnUrl() ? [['live', '실시간']] : []), ['rank', '순위']].map(([k, n]) => duBtn(n, () => { if (DU.tab === k) return; luTab(k === 'live'); DU.tab = k; sfx('coin'); duDraw(); }, DU.tab === k ? 'on' : '')));
  duEl('du').classList.toggle('live', DU.tab === 'live'); if (DU.tab === 'live') { luDraw(B); return; }
  if (DU.tab === 'rank') { B.replaceChildren(...duRank(S, on)); return; }
  const me = duelSnap(slot()), L = [];
  const put = on ? duBtn(S && S.me.f ? '지금 모습으로 다시 등록' : '지금 모습으로 등록', duPut, 'go', op || !S) : null; if (put) put.id = 'duPut';
  L.push(auMk('div', 'rw me', null, [duFace(me), auMk('div', 'tx', null, [auMk('b', '', '내 캐릭터'), auMk('span', 'dim', `${duJob(me)} Lv${me.lv} · ${op ? '운영자 캐릭터는 등록할 수 없어요' : S && S.me.f ? `등록한 분신: ${duJob(S.me.f)} Lv${S.me.f.lv}` : '등록하면 친구들이 이 모습과 겨뤄요'}`)]), put]));
  L.push(auMk('h3', '', '친구'));
  if (moveOld()) L.push(auMk('p', 'dim', '친구와의 결투는 새 주소에서 열려요'), moveLink());
  else if (!on) L.push(auMk('p', 'dim', '경매장 초대 코드로 들어오면 친구와 겨룰 수 있어요'), aucOn() && !op ? duBtn('초대 코드 넣기', () => { duClose(true); auOpen(); }) : null);
  else if (DU.err) L.push(auMk('p', 'bad', DU.err), duBtn('다시 해 보기', () => { DU.err = ''; duDraw(); duLoad(); }));
  else if (!S) L.push(auMk('p', 'dim', '친구들을 불러오는 중이에요…'));
  else if (!S.list.length) L.push(auMk('p', 'dim', '아직 등록한 친구가 없어요. 먼저 등록해 두고 친구를 불러 보세요!'));
  else for (const e of S.list) { const b = duBtn('결투', () => duFight(e, true), 'go', op); b.dataset.foe = e.id; L.push(duRow(e, e.left ? `오늘 ${e.left}번 남음` : '오늘 승점은 다 받았어요', b)); }
  L.push(auMk('h3', '', '연습 상대 (승점 없음)'));
  for (const e of DUEL_NPC) { const b = duBtn('연습', () => duFight(e, false)); b.dataset.foe = e.id; L.push(duRow(e, '', b)); }
  L.push(auMk('p', 'dim', '3판 2선승 · 한 판 60초 · 물약은 못 쓰고 각성기는 한 번 · 장비와 레벨 차이는 절반만 · 져도 잃는 것은 없어요'));
  B.replaceChildren(...L.filter(Boolean));
}
function duRank(S, on) {
  if (!S) return [auMk('p', 'dim', DU.err || (on ? '순위를 불러오는 중이에요…' : moveOld() ? '순위는 새 주소에서 볼 수 있어요' : '경매장 초대 코드로 들어오면 순위를 볼 수 있어요'))];
  return [auMk('p', '', `내 승점 ${S.me.pts}점 · ${S.me.w}승 ${S.me.d}무 ${S.me.l}패`), ...(S.rank.length ? S.rank.map((e, i) => auMk('div', 'rw' + (e.mine ? ' me' : ''), null, [auMk('b', 'no', String(i + 1)), auMk('div', 'tx', null, [auMk('b', '', e.nick)]), auMk('span', '', `${e.pts}점 · ${e.w}승`)])) : [auMk('p', 'dim', '아직 결투한 사람이 없어요')]), auMk('p', 'dim', '이기면 3점, 비기면 1점 · 같은 친구와는 하루 세 번까지 승점이 붙어요')];
}
