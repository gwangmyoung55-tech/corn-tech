// 던전 브레이커 — 유저 경매장: 서버(server/)와 이야기하는 창 #au. 잡화점의 경매 게시판에서 열려요 (village.js 다음)
// 규칙은 서버가 정해요. 여기는 보여 주고, 장비 · 골드를 잃어버리지 않게 맡기고 받는 일만 해요.
// 맡기기: 저장에서 빼면서 SAVE.auc.pend에 적고 한 번에 저장 → 서버에 보냄 → 답에 따라 지우거나 되돌림. 답을 못 받으면 같은 번호로 다시 물어봐요.
// 받기: 서버가 이 기기에 배정(claim) → 저장에 넣으면서 SAVE.auc.got에 적음 → 받았다고 알림(ack).
const AUC_URL = 'https://dungeon-breaker-auction.dungeon-breaker.workers.dev';   // 거래 서버 (server/). 비우면 게시판이 숨어요
const AUC_TEST = /^(127\.0\.0\.1|localhost)$/.test(location.hostname) ? localStorage.getItem('db_auc_url') : '';
const aucUrl = () => AUC_TEST || AUC_URL, aucOn = () => !!aucUrl();
const AUR = { fee: .1, maxList: 5, maxPrice: 1e8 }, AU_KEY = 'db_auc', AU_MARK = 'db_auc_mark';
const AU = { tab: 'buy', st: null, sel: '', busy: false, load: 0, sure: '', off: 0, msgT: 0, timer: 0, err: '', form: {} };
let AUC_STOP = false;   // 다른 탭이 경매장을 썼으면 이 탭은 더 저장하지 않아요 (옛 저장이 거래를 덮어쓰지 않게)
/* ───────── 들어가기 정보 (이 기기에만) ───────── */
let AUME = { code: '', pid: '', nick: '', dev: '' };
try { AUME = { ...AUME, ...JSON.parse(localStorage.getItem(AU_KEY) || '{}') }; } catch (e) {}
const auId = gearUid;
const auMeSave = () => { try { localStorage.setItem(AU_KEY, JSON.stringify(AUME)); } catch (e) {} };
/* ───────── 서버에 묻기: 답이 확실하지 않으면 { err: 'net' } ───────── */
async function auAsk(body, code = AUME.code) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 12000);
  try {
    const r = await fetch(aucUrl() + '/api', { method: 'POST', signal: c.signal, headers: { authorization: 'Bearer ' + code.replace(/[^0-9A-Za-z-]/g, ''), 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const o = await r.json(); return o && typeof o === 'object' && typeof o.ok === 'boolean' ? o : { ok: false, err: 'net' };
  } catch (e) { return { ok: false, err: 'net' }; } finally { clearTimeout(t); }
}
const AU_ERR = {
  net: '경매장이 잠시 쉬어요. 인터넷을 확인해 주세요', server: '경매장이 잠시 쉬어요. 조금 뒤에 다시 해 주세요', wait: '코드를 여러 번 틀렸어요. 10분 뒤에 다시 해 주세요', code: '코드가 맞지 않아요', nick: '별명은 2~8글자로 지어 주세요', taken: '다른 사람이 쓰는 별명이에요',
  gone: '이미 끝난 매물이에요', mine: '내 매물에는 입찰할 수 없어요', low: '그사이 값이 올랐어요. 새 값을 봐 주세요', over: '즉시 구매가보다 높아요', top: '이미 1등이에요', pay: '그사이 값이 바뀌었어요. 다시 해 주세요', ban: '관리자가 거래를 멈췄어요. 받을 것은 찾을 수 있어요',
  bids: '입찰이 있어서 취소할 수 없어요', max: `매물은 ${AUR.maxList}개까지 올릴 수 있어요`, moved: '이미 다른 사람에게 판 장비예요', dup: '이미 경매장에 있는 장비예요', item: '올릴 수 없는 장비예요', bad: '값을 다시 확인해 주세요',
  device: '다른 기기에서 받는 중이에요. 그 기기에서 받거나 관리자에게 말해 주세요', save: '저장이 안 돼서 멈췄어요. 브라우저 저장 공간을 확인해 주세요', other: '전에 쓰던 코드로 들어와야 마무리할 수 있어요',
};
/* ───────── 저장 ───────── */
function auSave() {   // 정말 저장됐는지까지 봐요
  if (AUC_STOP) return false; writeSave();
  try { if (localStorage.getItem(SAVE_KEY) !== JSON.stringify(saveOut())) return false; localStorage.setItem(AU_MARK, auId()); return true; } catch (e) { return false; }
}
addEventListener('storage', e => { if (e.key === AU_MARK && !AUC_STOP) { AUC_STOP = true; const s = document.getElementById('auStop'); if (s) s.classList.add('on'); } });
// 장비를 넣을 캐릭터: 무기 · 신화는 같은 직업에만
const auBound = g => g.s === 'wpn' || g.r === 5, auFits = (g, sl) => !auBound(g) || g.ch === sl.cls;
function auGive(sl, g) { if (!auFits(g, sl) || sl.bag.length >= bagMax(sl)) return false; g.ch = sl.cls; g.lk = false; sl.bag.push(g); return true; }
function auRestore(P) {   // 거절된 것을 되돌려요. 자리가 없으면 false (pend에 남아 다음에 다시)
  const all = recSlots(), mine = all.find(s => s.name === P.who) || (isOp() ? all[0] : slot());   // 운영자 캐릭터에는 안 돌려줘요
  if (P.item && ![mine, ...(isOp() ? [] : [slot()]), ...all].some(s => s && auGive(s, P.item))) return false;
  if (P.gold && !mine) return false;
  if (P.gold) mine.gold = Math.min(1e9, mine.gold + P.gold); return true;
}
/* ───────── 맡기기 ───────── */
async function auSend(body, give) {   // give = { gold } 또는 { i: 가방 칸 }
  if (AU.busy || AUC_STOP) return { ok: false, err: 'busy' }; AU.busy = true; auDraw();
  try {
    if (SAVE.auc.pend) { const r = await auFinish(); if (SAVE.auc.pend) return r; }
    const s = slot(), P = { id: auId(), pid: AUME.pid, body, who: s.name, gold: 0, item: null, no: false };
    if (give && give.gold) { if (s.gold < give.gold) return { ok: false, err: 'poor' }; P.gold = give.gold; s.gold -= give.gold; }
    if (give && give.item) { const i = s.bag.indexOf(give.item); if (i < 0 || give.item.lk) return { ok: false, err: 'item' }; P.item = give.item; P.body = { ...body, item: { ...cleanGear(give.item, give.item.ch), id: undefined } }; s.bag.splice(i, 1); }
    SAVE.auc.pend = P;
    if (!auSave()) { SAVE.auc.pend = null; auRestore(P); return { ok: false, err: 'save' }; }
    return await auFinish();
  } finally { AU.busy = false; }
}
async function auFinish() {   // 남은 요청 마무리
  const P = SAVE.auc.pend; if (!P) return { ok: true };
  let r = { ok: false, err: 'item' };
  if (!P.no) {
    if (P.pid !== AUME.pid) return { ok: false, err: 'other' };
    r = await auAsk({ ...P.body, id: P.id }); if (SAVE.auc.pend !== P) return { ok: false, err: 'net' };
    if (!r.ok && ['net', 'server', 'wait', 'code', 'other'].includes(r.err)) return r;   // 처리됐는지 모름 → 남겨 두고 같은 번호로 다시
  }
  if (r.ok || auRestore(P)) SAVE.auc.pend = null; else { P.no = true; auSave(); return { ok: false, err: 'room' }; }
  auSave(); return r;
}
/* ───────── 받기 ───────── */
function auNo(g, sl) {   // 이 캐릭터가 살 수 없는 까닭 (공용 창고와 같은 규칙)
  if (!auFits(g, sl)) return `${CHARS[g.ch].name}만 쓰는 ${g.s === 'wpn' ? '무기' : '신화 장비'}예요`;
  return g.lv > sl.lv ? `Lv${g.lv}이 되어야 해요` : '';
}
const auGear = g => g && CHARS[g.ch] ? cleanGear(g, g.ch) : null;
function auMailNo(m) {
  const s = slot(); if (!m.item) return s.gold + m.gold > 1e9 ? '골드가 너무 많아요' : ''; const g = auGear(m.item); if (!g) return '알 수 없는 장비예요';
  return (m.kind === 'won' ? auNo(g, s) : auFits(g, s) ? '' : `${CHARS[g.ch].name}로 받아 주세요`) || (s.bag.length >= bagMax(s) ? '가방이 가득 찼어요' : '');
}
async function auTake(m) {
  const A = SAVE.auc;
  if (!A.got.includes(m.mid)) {
    const why = auMailNo(m); if (why) return { ok: false, why };
    const r = await auAsk({ op: 'claim', mid: m.mid, dev: AUME.dev }); if (!r.ok) return r;
    const s = slot(), old = JSON.stringify([s.gold, s.bag.length]), g = r.item ? auGear(r.item) : null;
    if (r.item && (!g || auMailNo(m) || !auGive(s, g))) return { ok: false, why: auMailNo(m) || '가방이 가득 찼어요' };
    s.gold = Math.min(1e9, s.gold + r.gold); A.got.push(m.mid);
    if (!auSave()) { A.got.pop(); s.gold -= r.gold; if (g) s.bag.splice(s.bag.indexOf(g), 1); return { ok: false, err: 'save' }; }
  }
  const k = await auAsk({ op: 'ack', mid: m.mid, dev: AUME.dev });
  if (k.ok || k.err === 'gone') { A.got = A.got.filter(x => x !== m.mid); auSave(); }
  return { ok: true };
}
async function auTakeAll(L) {
  if (AU.busy) return; AU.busy = true; auDraw(); let n = 0, bad = null;
  try { for (const m of L) { const r = await auTake(m); if (r.ok) n++; else { bad = r; if (r.err === 'net' || r.err === 'save') break; } } } finally { AU.busy = false; }
  auSay(bad ? (n ? `${n}개 받았어요. ` : '') + (bad.why || AU_ERR[bad.err] || '다시 해 주세요') : '받았어요!', !!bad); sfx(n ? 'open' : 'deny'); await auLoad();
}
/* ───────── 새로 읽기 ───────── */
async function auLoad() { AU.load++; try { await auLoad1(); } finally { AU.load--; } }
async function auLoad1() {
  if (!auIsOpen() || !AUME.code) { auDraw(); return; }
  if (SAVE.auc.pend && !AU.busy) { AU.busy = true; const r = await auFinish().finally(() => { AU.busy = false; }); if (SAVE.auc.pend) auSay(r.err === 'room' ? '맡긴 장비를 돌려받으려면 가방을 비워 주세요' : AU_ERR[r.err] || AU_ERR.net, true); else auSay(r.ok ? '아까 하던 거래를 마무리했어요' : '아까 하던 거래는 안 됐어요. 맡긴 것을 돌려받았어요'); }
  const r = await auAsk({ op: 'state' }); if (!auIsOpen()) return;
  if (r.ok) {
    AU.off = r.now - Date.now(); AU.err = ''; if (r.nick !== AUME.nick || r.pid !== AUME.pid) { AUME.nick = r.nick; AUME.pid = r.pid; auMeSave(); }
    // 이미 받아 둔 것은 알리기만 다시
    for (const m of r.mail) if (SAVE.auc.got.includes(m.mid)) auTake(m);
    r.mail = r.mail.filter(m => !SAVE.auc.got.includes(m.mid)); AU.st = r;
  } else if (r.err === 'code') { AUME.code = ''; auMeSave(); AU.st = null; AU.err = '코드가 바뀌었어요. 새 코드를 넣어 주세요'; } else AU.err = AU_ERR[r.err] || AU_ERR.net;
  auDraw();
}
/* ───────── 창 ───────── */
const auEl = id => document.getElementById(id);
function auIsOpen() { const e = auEl('au'); return !!e && e.classList.contains('on'); }
const auG = n => Number(n).toLocaleString() + ' G';
function auSay(t, bad) { const m = auEl('auMsg'); m.textContent = t || ''; m.classList.toggle('bad', !!bad); }
function auOpen() {
  if (isOp()) { townSay('운영자 캐릭터는 경매장을 쓸 수 없어요', '#ff8a7a'); sfx('deny'); return; }
  if (!AUME.dev) { AUME.dev = auId(); auMeSave(); }
  Object.assign(AU, { tab: 'buy', sel: '', sure: '', err: '', st: null, form: {} }); keys.clear(); auEl('au').classList.add('on'); auSay(''); sfx('open');
  clearInterval(AU.timer); let n = 0; AU.timer = setInterval(() => { if (document.hidden || !AUME.code) return; if (++n % 15 === 0 && !AU.busy && !AU.load) auLoad(); else auClock(); }, 1000);
  auDraw(); auLoad(); setTimeout(() => { const f = auEl('auCode'); (f || auEl('au').querySelector('.win')).focus(); }, 0);
}
function auClose() { if (!auIsOpen()) return; if (AU.busy) { auSay('거래를 마무리하는 중이에요. 잠깐만요'); return; } auEl('au').classList.remove('on'); clearInterval(AU.timer); sfx('coin'); const g = auEl('game'); if (g) g.focus(); }
function auLeft(end) {
  const s = Math.max(0, Math.round((end - Date.now() - AU.off) / 1000)); if (!s) return '끝났어요';
  return s >= 3600 ? `${Math.floor(s / 3600)}시간 ${Math.floor(s % 3600 / 60)}분` : s >= 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${s}초`;
}
function auClock() { for (const e of auEl('au').querySelectorAll('[data-end]')) e.textContent = auLeft(+e.dataset.end); }
// 글자는 모두 textContent로 (다른 사람이 적은 글이 화면 코드가 되지 않게)
function auMk(tag, cls, text, kids) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; if (kids) e.append(...kids.filter(Boolean)); return e; }
function auBtn(text, f, cls, off) { const b = auMk('button', cls || '', text); b.type = 'button'; b.disabled = !!off || AU.busy; b.addEventListener('click', f); return b; }
function auIcon(g) {
  const c = auMk('canvas', 'ic'); c.width = c.height = 92; const keep = ctx;
  try { ctx = c.getContext('2d'); gearIcon(g.s, 46, 46, 1.7, RARITY[g.r].col, g.ch, g.lv); } finally { ctx = keep; } c.style.borderColor = RARITY[g.r].col; return c;
}
const auName = g => { const e = auMk('b', 'nm', gnm(g)); e.style.color = RARITY[g.r].col; return e; };
function auCard(g, title) {
  const L = gearLines(g), extra = []; if (g.u && UNIQ[g.u]) extra.push(`★ ${UNIQ[g.u].name}: ${UNIQ[g.u].txt}`); if (g.m && MYTH_ALL[g.m]) extra.push(`✦ ${MYTH_ALL[g.m].name}: ${MYTH_ALL[g.m].txt}`); if (g.set && SETS[g.set]) extra.push(`◆ ${SETS[g.set].name} 세트`);
  return auMk('div', 'card', null, [auMk('div', 'dim', title), auMk('div', 'hd', null, [auIcon(g), auMk('div', '', null, [auName(g), auMk('div', 'dim', `${RARITY[g.r].name} · ${GSLOT[g.s].name} · Lv${g.lv}${auBound(g) ? ' · ' + CHARS[g.ch].name : ''}`)])]), ...L.map(t => auMk('div', 'ln', t)), ...extra.map(t => auMk('div', 'ln ex', t))]);
}
// 두 번 눌러 확인
function auSure(k, ask, f) { if (AU.sure !== k) { AU.sure = k; auSay(ask); sfx('block'); auDraw(); return; } AU.sure = ''; f(); }
function auPick(id) { if (AU.sel === id) return; AU.sel = id; AU.sure = ''; AU.form = {}; auSay(''); sfx('coin'); auDraw(); }
function auTab(k) { AU.tab = k; AU.sel = ''; AU.sure = ''; AU.form = {}; auSay(''); sfx('coin'); auDraw(); }
/* 줄 목록: 탭마다 [{ id, g, ... }] */
const AUF = { cls: '', s: '', by: 'end' };
function auRows() {
  const S = AU.st, sl = slot(); if (!S) return [];
  if (AU.tab === 'buy') {
    const L = S.list.map(l => ({ id: l.lid, l, g: auGear(l.item) })).filter(q => q.g && (!AUF.cls || !auBound(q.g) || q.g.ch === AUF.cls) && (!AUF.s || q.g.s === AUF.s));
    return L.sort({ end: (a, b) => a.l.end - b.l.end, low: (a, b) => a.l.next - b.l.next, lv: (a, b) => b.g.lv - a.g.lv || b.g.r - a.g.r }[AUF.by]);
  }
  if (AU.tab === 'sell') return [...S.list.filter(l => l.mine).map(l => ({ id: l.lid, l, g: auGear(l.item) })).filter(q => q.g), ...sl.bag.map(g => ({ id: 'bag' + g.uid, g, bag: true }))];
  return S.mail.map(m => ({ id: m.mid, m, g: auGear(m.item) }));
}
const AU_KIND = { won: '낙찰받은 장비', sold: '판매한 골드', out: '돌려받은 골드', back: '돌아온 장비' };
function auRow(q) {
  const on = AU.sel === q.id, b = auMk('button', 'rw' + (on ? ' on' : '')); b.type = 'button'; b.dataset.id = q.id; b.setAttribute('aria-pressed', on); b.addEventListener('click', () => auPick(q.id));
  if (q.m) { b.append(q.g ? auIcon(q.g) : auMk('span', 'ic coin', 'G'), auMk('span', 'mid', null, [q.g ? auName(q.g) : auMk('b', 'nm', auG(q.m.gold)), auMk('span', 'dim', AU_KIND[q.m.kind] + (q.g ? '' : ' · ' + q.m.note))])); return b; }
  const l = q.l, end = l && auMk('span', '', auLeft(l.end)); if (end) end.dataset.end = l.end;
  b.append(auIcon(q.g), auMk('span', 'mid', null, [auName(q.g), auMk('span', 'dim', l ? `Lv${q.g.lv} · ${l.mine ? '내 매물' : l.nick}${l.top ? ' · 내가 1등' : ''}` : `Lv${q.g.lv} · ${RARITY[q.g.r].name} ${GSLOT[q.g.s].name}${q.g.lk ? ' · 잠김' : ''}`)]));
  if (l) b.append(auMk('span', 'pr', null, [auMk('b', '', auG(l.bids ? l.price : l.next)), end])); return b;
}
/* 오른쪽: 고른 것 */
function auNum(key, label, val, ph) {
  const i = auMk('input'); i.type = 'text'; i.inputMode = 'numeric'; i.id = 'auN_' + key; i.autocomplete = 'off'; i.placeholder = ph || ''; i.value = AU.form[key] !== undefined ? AU.form[key] : val === '' ? '' : String(val);
  i.addEventListener('input', () => { AU.form[key] = i.value = i.value.replace(/[^0-9]/g, '').slice(0, 9); if (AU.sure) { AU.sure = ''; auSay(''); } });
  const l = auMk('label', '', label); l.htmlFor = i.id; return auMk('div', 'fd', null, [l, i]);
}
const auVal = key => { const e = auEl('auN_' + key), v = e ? e.value : ''; return v === '' ? 0 : Math.floor(+v); };
async function auDo(body, give, done) {
  const r = await auSend(body, give);
  if (r.ok) { auSay(typeof done === 'function' ? done(r) : done); AU.sel = ''; AU.form = {}; sfx('open'); }
  else if (r.err !== 'busy') { auSay(r.err === 'poor' ? '골드가 모자라요' : ['net', 'server', 'wait'].includes(r.err) ? '답을 못 받았어요. 다시 연결되면 이어서 마무리해요' : r.err === 'room' ? '맡긴 장비를 돌려받으려면 가방을 비워 주세요' : AU_ERR[r.err] || AU_ERR.bad, true); sfx('deny'); }
  await auLoad();
}
function auBid(q, now) {
  const l = q.l, sl = slot(), no = auNo(q.g, sl); if (no) { auSay(no, true); sfx('deny'); return; }
  const amount = now ? l.buy : auVal('bid'), pay = amount - (l.top ? l.price : 0);
  if (!now && amount < l.next) { auSay(`${auG(l.next)}부터 입찰할 수 있어요`, true); sfx('deny'); return; }
  if (l.buy && amount > l.buy) { auSay(AU_ERR.over, true); sfx('deny'); return; }
  if (amount > AUR.maxPrice) { auSay(`${auG(AUR.maxPrice)}까지만 돼요`, true); sfx('deny'); return; }
  if (sl.gold < pay) { auSay(`골드가 ${auG(pay - sl.gold)} 모자라요`, true); sfx('deny'); return; }
  const buys = l.buy && amount === l.buy;
  auSure(`bid${l.lid}${amount}`, buys ? `${auG(pay)}를 내고 바로 살까요? 한 번 더 누르면 사요` : `${auG(pay)}를 맡기고 입찰할까요? 한 번 더 누르면 입찰해요`, () => auDo({ op: 'bid', lid: l.lid, amount, pay }, { gold: pay }, r => r.sold ? '샀어요! 받을 것에서 찾아 주세요' : '입찰했어요. 지금 1등이에요!'));
}
function auPut(q) {
  const start = auVal('start'), buy = auVal('buy'), hours = AU.form.hours || 24, min = Math.max(1, dismantleOf(q.g).gold), bad = m => { auSay(m, true); sfx('deny'); };
  if (start < min) return bad(`시작 가격은 ${auG(min)}부터예요`); if (start > AUR.maxPrice || buy > AUR.maxPrice) return bad(`${auG(AUR.maxPrice)}까지만 돼요`); if (buy && buy <= start) return bad('즉시 구매가는 시작 가격보다 높아야 해요');
  auSure(`put${q.id}${start}/${buy}/${hours}`, `${gnm(q.g)} — 올릴까요? 한 번 더 누르면 올려요`, () => auDo({ op: 'put', start, buy: buy || null, hours }, { item: q.g }, '올렸어요!'));
}
function auSide(q) {
  const sl = slot(), B = [];
  if (!q) return [auMk('p', 'dim', AU.tab === 'buy' ? '왼쪽에서 장비를 골라 주세요' : AU.tab === 'sell' ? '가방에서 팔 장비를 골라 주세요' : '낙찰받은 장비와 골드가 여기로 와요')];
  if (q.g) B.push(auCard(q.g, '고른 장비'));
  if (q.m) {
    const why = auMailNo(q.m); B.push(auMk('p', why ? 'bad' : 'dim', why || `${AU_KIND[q.m.kind]}${q.g ? '' : ' · ' + q.m.note} · 받는 캐릭터: ${sl.name}`)); B.push(auMk('div', 'bts', null, [auBtn('받기', () => auTakeAll([q.m]), 'go', !!why)])); return B;
  }
  if (q.l && q.l.mine) {
    B.push(auMk('p', 'dim', q.l.bids ? `입찰 ${q.l.bids}번 · 지금 ${auG(q.l.price)}` : `아직 입찰이 없어요 · 시작 ${auG(q.l.price)}`), auMk('p', 'dim', q.l.buy ? `즉시 구매 ${auG(q.l.buy)}` : ''));
    B.push(auMk('div', 'bts', null, [auBtn(AU.sure === 'cx' + q.id ? '정말 취소' : '올린 것 취소', () => auSure('cx' + q.id, '이 매물을 내릴까요? 한 번 더 누르면 내려요', () => auDo({ op: 'cancel', lid: q.l.lid }, null, '내렸어요. 받을 것에서 찾아 주세요')), 'go', q.l.bids > 0)])); return B;
  }
  if (q.l) {
    const l = q.l, e = sl.eq[q.g.s], no = auNo(q.g, sl); B.push(e ? auCard(e, '지금 낀 장비') : auMk('p', 'dim', `지금 낀 ${GSLOT[q.g.s].name}: 없음`)); if (no) { B.push(auMk('p', 'bad', no)); return B; }
    if (l.top) B.push(auMk('p', 'good', `지금 1등이에요 · 맡긴 골드 ${auG(l.price)}`)); else B.push(auNum('bid', `입찰할 값 (${auG(l.next)}부터)`, l.next));
    B.push(auMk('div', 'bts', null, [!l.top && auBtn(AU.sure.startsWith('bid') ? '정말 입찰' : '입찰', () => auBid(q, false), 'go'), l.buy ? auBtn(`즉시 구매 ${auG(l.buy)}`, () => auBid(q, true), 'now') : null])); return B;
  }
  if (q.g.lk) { B.push(auMk('p', 'bad', '잠근 장비예요. 장비 창에서 잠금을 풀어 주세요')); return B; }
  const n = AU.st.list.filter(l => l.mine).length, min = Math.max(1, dismantleOf(q.g).gold), h = auMk('div', 'seg');
  for (const v of [12, 24, 48]) { const b = auBtn(`${v}시간`, () => { AU.form.hours = v; AU.sure = ''; auDraw(); }, (AU.form.hours || 24) === v ? 'on' : ''); b.setAttribute('aria-pressed', (AU.form.hours || 24) === v); h.append(b); }
  B.push(auNum('start', `시작 가격 (${auG(min)}부터)`, min), auNum('buy', '즉시 구매가', '', '안 정해도 돼요'), h, auMk('p', 'dim', `팔리면 수수료 ${AUR.fee * 100}%를 떼요 · 내 매물 ${n} / ${AUR.maxList}`));
  B.push(auMk('div', 'bts', null, [auBtn(AU.sure.startsWith('put') ? '정말 올리기' : '올리기', () => auPut(q), 'go', n >= AUR.maxList)])); return B;
}
function auSelect(key, label, opts) {
  const s = auMk('select'); s.setAttribute('aria-label', label); for (const [v, t] of opts) { const o = auMk('option', '', t); o.value = v; s.append(o); } s.value = AUF[key]; s.addEventListener('change', () => { AUF[key] = s.value; AU.sel = ''; auDraw(); }); return s;
}
function auJoinView() {
  const c = auMk('input'), n = auMk('input'), box = auMk('form', 'join'); c.id = 'auCode'; c.maxLength = 20; c.autocomplete = 'off'; c.spellcheck = false; c.placeholder = 'ABCD-EFGH-JKLM'; n.id = 'auNick'; n.maxLength = 8; n.autocomplete = 'off'; n.placeholder = '2~8글자';
  c.value = AU.form.code || ''; n.value = AU.form.nick || ''; c.addEventListener('input', () => { AU.form.code = c.value; }); n.addEventListener('input', () => { AU.form.nick = n.value; });
  const lc = auMk('label', '', '초대 코드'), ln = auMk('label', '', '별명 (처음 한 번만)'); lc.htmlFor = 'auCode'; ln.htmlFor = 'auNick';
  const go = auMk('button', 'go', '들어가기'); go.disabled = AU.busy;
  box.append(auMk('p', '', '초대받은 사람끼리 장비를 사고파는 곳이에요'), lc, c, ln, n, auMk('p', 'dim', '별명은 다른 사람에게 보여요. 진짜 이름은 쓰지 마세요. 코드는 다른 사람에게 알려 주지 마세요.'), go);
  box.addEventListener('submit', async e => {
    e.preventDefault(); if (AU.busy || !c.value.trim()) return; AU.busy = true; go.disabled = true; const code = c.value.trim(), r = await auAsk({ op: 'join', nick: n.value }, code); AU.busy = false; go.disabled = false;
    if (!r.ok) { auSay(AU_ERR[r.err] || AU_ERR.net, true); sfx('deny'); return; }
    Object.assign(AUME, { code, pid: r.pid, nick: r.nick }); auMeSave(); AU.form = {}; AU.err = ''; auSay(`${r.nick}님, 어서 오세요!`); sfx('open'); auDraw(); auLoad(); auEl('au').querySelector('.win').focus();
  });
  return box;
}
function auDraw() {
  if (!auIsOpen()) return; const S = AU.st, body = auEl('auBody'), f = document.activeElement, fid = f && body.contains(f) ? f.id : '', a = fid && f.tagName === 'INPUT' ? [f.selectionStart, f.selectionEnd] : null, inRow = f && f.dataset && f.dataset.id, top = (auEl('auList') || {}).scrollTop || 0;
  auEl('auGold').textContent = auG(slot().gold); auEl('auWho').textContent = AUME.code ? AUME.nick : '';
  const tabs = auEl('auTabs'); tabs.textContent = ''; body.textContent = '';
  if (moveOld()) { body.append(auMk('div', 'join', null, [auMk('p', '', '경매장은 새 주소에서 열려요'), moveLink()])); return; }
  if (!AUME.code) { if (AU.err) { auSay(AU.err, true); AU.err = ''; } body.append(auJoinView()); if (fid && auEl(fid)) auEl(fid).focus(); return; }
  for (const [k, t] of [['buy', '사기'], ['sell', '팔기'], ['mail', `받을 것${S && S.mail.length ? ' ' + S.mail.length : ''}`]]) { const b = auBtn(t, () => auTab(k), AU.tab === k ? 'on' : ''); b.setAttribute('aria-pressed', AU.tab === k); tabs.append(b); }
  if (!S) { body.append(auMk('div', 'join', null, [auMk('p', AU.err ? 'bad' : 'dim', AU.err || '불러오는 중이에요…'), AU.err ? auBtn('다시 해 보기', () => { AU.err = ''; auDraw(); auLoad(); }, 'go') : null])); return; }
  const R = auRows(), q = R.find(x => x.id === AU.sel), left = auMk('div', 'lf'), list = auMk('div', 'ls'); list.id = 'auList';
  if (AU.tab === 'buy') left.append(auMk('div', 'flt', null, [auSelect('cls', '직업', [['', '직업'], ...ORDER.map(c => [c, CHARS[c].name])]), auSelect('s', '칸', [['', '칸'], ...GSLOTS.map(k => [k, GSLOT[k].name])]), auSelect('by', '순서', [['end', '곧 끝남'], ['low', '싼 값'], ['lv', '높은 레벨']])]));
  if (AU.tab === 'mail' && R.length > 1) left.append(auMk('div', 'flt', null, [auBtn('모두 받기', () => auTakeAll(R.map(x => x.m)), 'go')]));
  if (!R.length) list.append(auMk('p', 'dim', AU.tab === 'buy' ? (S.list.length ? '조건에 맞는 매물이 없어요' : '아직 매물이 없어요. 첫 매물을 올려 보세요!') : AU.tab === 'sell' ? '가방이 비어 있어요' : '받을 것이 없어요'));
  R.forEach(x => list.append(auRow(x))); left.append(list);
  body.append(left, auMk('div', 'rt', null, [AU.err ? auMk('p', 'bad', AU.err) : null, S.ban ? auMk('p', 'bad', AU_ERR.ban) : null, ...auSide(q)])); list.scrollTop = top;
  if (fid && auEl(fid)) { auEl(fid).focus(); if (a) auEl(fid).setSelectionRange(a[0], a[1]); } else if (inRow) { const r = [...list.children].find(x => x.dataset.id === inRow); if (r) r.focus({ preventScroll: true }); }
  else if (!body.contains(document.activeElement) && !tabs.contains(document.activeElement)) auEl('au').querySelector('.win').focus({ preventScroll: true });
}
/* 키보드: ↑↓ 고르기 · ←→ 탭 · Z 하기 · A 즉시 구매 · X · Esc 닫기 (audio.js가 넘겨줘요) */
function auKey(e) {
  if (e.code === 'Escape') { e.preventDefault(); auClose(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey || (e.target && /^(INPUT|SELECT)$/.test(e.target.tagName))) return;
  const press = q => { const b = auEl('auBody').querySelector(q); if (b && !b.disabled) b.click(); };
  if (e.code === 'KeyX') { e.preventDefault(); auClose(); return; }
  if (!AU.st || !AUME.code) return;
  if (e.code === 'ArrowDown' || e.code === 'ArrowUp') {
    e.preventDefault(); const R = auRows(); if (!R.length) return; const i = R.findIndex(x => x.id === AU.sel), n = i < 0 ? 0 : clamp(i + (e.code === 'ArrowDown' ? 1 : -1), 0, R.length - 1);
    auPick(R[n].id); const r = auEl('auList').children[n]; if (r) { r.focus({ preventScroll: true }); r.scrollIntoView({ block: 'nearest' }); }
  } else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { e.preventDefault(); const T = ['buy', 'sell', 'mail']; auTab(T[(T.indexOf(AU.tab) + (e.code === 'ArrowRight' ? 1 : 2)) % 3]); }
  else if (e.code === 'KeyZ') { e.preventDefault(); if (!e.repeat) press('.bts .go'); } else if (e.code === 'KeyA') { e.preventDefault(); if (!e.repeat) press('.bts .now'); }
}
(() => {
  if (!auEl('au')) return; auEl('auX').addEventListener('click', auClose); auEl('auReload').addEventListener('click', () => location.reload());
  if (aucOn()) VIL.shop.things.push({ x: 800, y: 390, act: 'auction', n: '경매 게시판', verb: '경매장 열기' });   // 잡화점 오른쪽 (village.js)
})();
/* 잡화점 바닥에 세워 둔 게시판 */
function auBoard(t) {
  const x = 800, y = 384, r = (c, a, b, w, h) => { ctx.fillStyle = c; ctx.fillRect(a, b, w, h); };
  ell(x, y, 52, 8, 'rgba(0,0,0,.35)');
  r('#3a2416', x - 42, y - 112, 8, 112); r('#3a2416', x + 34, y - 112, 8, 112); r('#5a3a22', x - 40, y - 112, 3, 110); r('#5a3a22', x + 36, y - 112, 3, 110);
  r('#3a2416', x - 54, y - 110, 108, 72); r('#7a5230', x - 51, y - 107, 102, 66); r('#5c3d24', x - 47, y - 103, 94, 58);
  [['#f0e2c0', -42, -98, 24, 30], ['#e6d2a4', -12, -100, 26, 22], ['#f4ead0', 19, -97, 24, 32], ['#e9d8b0', -11, -73, 25, 24]].forEach(([c, a, b, w, h]) => { r(c, x + a, y + b, w, h); r('#8a6a44', x + a + 4, y + b + 8, w - 8, 2); r('#8a6a44', x + a + 4, y + b + 13, w - 11, 2); r('#c8483a', x + a + w / 2 - 2, y + b + 1, 4, 4); });
  r('#d9a441', x - 26, y - 122, 52, 16); r('#fff0b8', x - 24, y - 120, 48, 2); r('#6a4210', x - 26, y - 108, 52, 2);
  ctx.fillStyle = '#3a2208'; ctx.font = `bold 11px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText('경매', x, y - 110);
}
