// 던전 브레이커 — 결투장의 실시간 탭: 방 만들기 · 들어가기 · 준비 (live_round.js 다음. 창 자체는 duelui.js)
// 모든 파일은 같은 전역 공간을 써요. 탭을 열 때만 방 서버에 붙고, 창을 닫으면 끊어요.
const LU = { rd: false, foeRd: false, f: null, link: 0, at: 0, timer: 0, input: null, pwIn: null, mk: false, ask: '', pw: '', go: false };   // mk 방 만들기 고르는 중 · ask 비밀번호를 물을 방 번호 · pw 내가 건 비밀번호 · f 상대 캐릭터 · at 3초 세기 시작한 때
const LU_CD = 3000;
const LU_ERR = {
  full: '이미 둘이 있는 방이에요', gone: '없는 방이에요. 번호를 확인해 주세요', ver: '서로 게임 판이 달라요. 두 사람 모두 새로고침해 주세요', day: '오늘은 실시간 결투가 모두 찼어요. 내일 다시 할 수 있어요', busy: '방이 너무 많아요. 조금 뒤에 다시 만들어 주세요', idle: '5분 동안 아무도 안 와서 방을 닫았어요',
  down: '실시간 방이 잠시 쉬어요. 분신 결투는 할 수 있어요', slow: '연결이 느려서 끊겼어요. 다시 해 주세요', twice: '다른 창에서 실시간 방을 열었어요', link: '지금은 실시간이 안 돼요. 다시 이어 보거나 분신 결투를 해 보세요', pw: '비밀번호가 달라요', many: '비밀번호를 여러 번 틀렸어요. 10분 뒤에 다시 해 주세요', kick: '방장이 내보낸 방이에요. 다른 방을 찾아보세요', len: '비밀번호는 숫자 4~8자리로 정해 주세요',
};
const luShow = () => duIsOpen() && DU.tab === 'live';
function luReset() { Object.assign(LU, { rd: false, foeRd: false, f: null, link: 0, at: 0 }); clearTimeout(LU.timer); LU.timer = 0; }
// 연결이 바뀔 때마다: 새로 이어졌으면 내 캐릭터를 보내요
LN.change = () => {
  if (liveOn()) return; if (LN.err === 'need' || LN.err === 'pw') { LU.ask = LN.ask; if (LN.err === 'need') LN.err = ''; } else if (LN.err === 'many' || LN.err === 'gone' || LN.no || LN.ph === 'off') LU.ask = ''; if (LN.no || LN.ph === 'off') LU.mk = false;
  if (LN.ph !== 'on' || !LN.foe) { LU.at = 0; if (!LN.foe) luReset(); else LU.link = 0; }
  else if (LU.link !== LN.links) { LU.link = LN.links; LU.foeRd = false; LN.on = luGot; lnSend({ k: 'f', f: duelSnap(slot()) }, true); lnSend({ k: 'rd', on: LU.rd ? 1 : 0 }, true); }
  if (luShow()) duDraw();
};
function luGot(m) {
  if (m.k === 'f') LU.f = m.f; else if (m.k === 'rd') LU.foeRd = m.on > 0; else if (m.k === 'start' && !LN.host && LU.f) { LN.ep = m.q; return luGo(); } else if (m.k === 'bye') return; else return;
  luCount(); if (luShow()) duDraw();
}
function luReady() { LU.rd = !LU.rd; lnSend({ k: 'rd', on: LU.rd ? 1 : 0 }, true); sfx(LU.rd ? 'open' : 'coin'); luCount(); duDraw(); }
// 둘 다 준비하면 3초. 다 세면 방장이 시작을 알려요
function luCount() {
  const on = LU.rd && LU.foeRd && !!LU.f; if (!on) { LU.at = 0; return; } if (!LU.at) { LU.at = lnNow(); sfx('charge'); } clearTimeout(LU.timer);
  LU.timer = setTimeout(function f() { if (!LU.at || !luShow()) return; if (lnNow() - LU.at >= LU_CD && LN.host) { if (lnSend({ k: 'start', q: lrNew() }, true)) return luGo(); } duDraw(); LU.timer = setTimeout(f, 200); }, 200);
}
function luGo() { const f = LU.f; luReset(); LU.go = true; duClose(true); LU.go = false; liveStart(f); }
/* ───────── 그리기: 글자는 모두 textContent ───────── */
const luCard = f => ({ v: 1, ...f.card, eq: {}, load: null, skl: {}, dye: {} });
function luRow(nick, f, sub, btn, cls = '') { return auMk('div', 'rw ' + cls, null, [duFace(f), auMk('div', 'tx', null, [auMk('b', '', nick), auMk('span', 'dim', `${duJob(f)} Lv${f.lv}${sub ? ' · ' + sub : ''}`)]), btn]); }
function luNo() {
  if (LU.input) return LU.input; const i = LU.input = auMk('input'); i.id = 'duNo'; i.type = 'text'; i.inputMode = 'numeric'; i.maxLength = 4; i.placeholder = '방 번호'; i.autocomplete = 'off'; i.setAttribute('aria-label', '방 번호 네 자리');
  i.addEventListener('input', () => { i.value = i.value.replace(/\D/g, ''); }); i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); luJoin(); } }); return i;
}
function luJoin() { if (LU.input.value.length === 4) lnJoin(LU.input.value); else LN.err = 'gone'; duDraw(); }
// 방 비밀번호 칸: 만들 때와 들어갈 때 같이 써요 (숫자만이라 휴대폰에서도 쉬워요)
function luPw() {
  if (LU.pwIn) return LU.pwIn; const i = LU.pwIn = auMk('input'); i.id = 'duPw'; i.type = 'text'; i.inputMode = 'numeric'; i.maxLength = 8; i.placeholder = '숫자 4~8자리'; i.autocomplete = 'off'; i.setAttribute('aria-label', '방 비밀번호');
  i.addEventListener('input', () => { i.value = i.value.replace(/\D/g, ''); }); i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); luPwGo(); } }); return i;
}
function luPwGo() { const v = luPw().value; if (v.length < 4) LN.err = 'len'; else { LU.pwIn.value = ''; if (LU.ask) { LU.pw = ''; lnJoin(LU.ask, v); } else { LU.pw = v; lnMake(v); } } sfx('coin'); duDraw(); }
function luOpen(k) { LU.mk = k === 'mk'; LU.ask = k === 'mk' ? '' : k || ''; LN.err = ''; luPw().value = ''; sfx('coin'); duDraw(); if (LU.ask) LU.pwIn.focus(); }
function luDraw(B) {
  const op = isOp(), typing = [LU.input, LU.pwIn].find(i => i && i === document.activeElement), err = LU_ERR[LN.err] || '', L = [], me = duelSnap(slot()), say = t => auMk('p', 'dim', t);
  if (moveOld()) L.push(say('실시간 결투는 새 주소에서 열려요'), moveLink());
  else if (op) L.push(say('운영자 캐릭터로는 할 수 없어요'));
  else if (LN.ph === 'off') { if (err) L.push(auMk('p', 'bad', err), duBtn('다시 해 보기', () => { lnOpen(); duDraw(); })); }
  else if (LN.ph === 'dial') L.push(say('방 서버에 들어가는 중이에요…'));
  else if (LN.ph === 'in' && LU.mk) L.push(auMk('h3', '', '방 만들기'), err ? auMk('p', 'bad', err) : null, duBtn('비밀번호 없이 만들기', () => { LU.pw = ''; lnMake(); sfx('coin'); duDraw(); }, 'go'), say('비밀번호를 걸면 아는 사람만 들어와요'), auMk('div', 'mk', null, [luPw(), duBtn('비밀번호 걸고 만들기', luPwGo, 'go')]), duBtn('취소', () => luOpen()));
  else if (LN.ph === 'in' && LU.ask) L.push(auMk('h3', '', `방 ${LU.ask}`), say('비밀번호 방이에요. 방장이 알려 준 비밀번호를 넣어 주세요'), err ? auMk('p', 'bad', err) : null, auMk('div', 'mk', null, [luPw(), duBtn('들어가기', luPwGo, 'go'), duBtn('취소', () => luOpen())]));
  else if (LN.ph === 'in') {
    const mk = duBtn('방 만들기', () => luOpen('mk'), 'go'); L.push(auMk('div', 'mk', null, [auMk('b', 'rn', LN.nick), auMk('span', 'sp'), duBtn('다른 별명', () => { lnNick(); sfx('coin'); })]), err ? auMk('p', 'bad', err) : null, auMk('div', 'mk', null, [mk, auMk('span', 'sp'), luNo(), duBtn('들어가기', luJoin)]), auMk('h3', '', '열린 방'));
    if (!LN.rooms.length) L.push(say('아직 열린 방이 없어요. 방을 만들어 상대를 기다려 보세요')); for (const r of LN.rooms) L.push(luRow(r.nick, luCard(r), r.lock ? '비밀번호 방' : '', duBtn('들어가기', () => { if (r.lock) return luOpen(r.no); lnJoin(r.no); sfx('coin'); }, 'go')));
  } else {
    const cd = LU.at ? Math.max(1, Math.ceil((LU_CD - (lnNow() - LU.at)) / 1000)) : 0, on = LN.ph === 'on', st = r => !on ? '' : r ? '준비했어요' : '아직 준비 안 함';
    L.push(auMk('div', 'mk', null, [auMk('b', 'rn', `방 ${LN.no}`), auMk('span', 'sp'), duBtn('나가기', () => { luReset(); lnOut(); sfx('coin'); })]), luRow(LN.nick || heroName(), me, st(LU.rd), null, 'me'));
    if (LN.lock) L.push(say(LU.pw ? `비밀번호 ${LU.pw} · 아는 사람만 들어와요` : '비밀번호 방이에요'));
    L.push(LN.foe ? luRow(LN.foe.nick, LU.f || luCard(LN.foe), st(LU.foeRd), LN.host ? duBtn('내보내기', () => { lnTell({ k: 'kick' }); sfx('coin'); }) : null) : say(`상대를 기다리는 중이에요. 친구에게는 방 번호 ${LN.no}을 알려 주세요 (5분 뒤에 닫혀요)`));
    if (LN.foe) {
      if (LN.ph === 'room' && err) L.push(auMk('p', 'bad', err), auMk('div', 'mk', null, [duBtn('다시 이어 보기', () => { LN.err = ''; lnRelink(); }, 'go'), duBtn('분신 결투 하기', () => { lnOff(); DU.tab = 'foe'; duDraw(); duLoad(); })]));
      else if (!on) L.push(say('두 게임을 잇는 중이에요…')); else { if (cd) L.push(auMk('p', 'cd', String(cd))); L.push(duBtn(LU.rd ? '준비 풀기' : '준비 완료', luReady, LU.rd ? '' : 'go')); }
    }
  }
  L.push(say('친선 결투예요. 승점은 없고 재미로 겨뤄요 · 3판 2선승 · 한 판 60초 · 물약은 못 써요')); B.replaceChildren(...L.filter(Boolean)); if (typing && typing.isConnected) typing.focus();
}
// 탭을 열거나 떠날 때 · 창을 닫을 때
function luTab(on) { if (on) { if (!isOp()) lnOpen(); } else if (LN.want) { luReset(); LU.mk = false; LU.ask = ''; lnOff(); } }
