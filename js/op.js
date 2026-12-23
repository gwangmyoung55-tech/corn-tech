// 던전 브레이커 — 운영자 모드: 운영자 캐릭터의 레벨 · 골드 · 상자를 바로 바꾸는 창 (backup.js 다음에 읽혀요)
// 여는 곳: 설정 → 운영자 모드. 비밀번호는 이 기기에만(소금 친 값) 두고, 새로 열면 다시 물어봐요.
// 공개된 정적 게임이라 진짜 보안은 아니고 실수로 들어가는 것을 막는 정도예요. 저장 분리는 save.js의 opSync.
const OP_KEY = 'db_op', OP_PW_MIN = 4, OP_GOLD = 1e9, OP_BOX_N = 50;
const OPM = { on: false, busy: false, view: '', r: 3, n: 5, sure: false, make: false };   // make: 만들기 화면에서 운영자 캐릭터로 만들지
function opPwLoad() { try { const o = JSON.parse(localStorage.getItem(OP_KEY) || 'null'); return o && typeof o.s === 'string' && typeof o.h === 'string' ? o : null; } catch (e) { return null; } }
const opHex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function opHash(pw, salt) {
  const T = new TextEncoder(), k = await crypto.subtle.importKey('raw', T.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return opHex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: T.encode(salt), iterations: 100000 }, k, 256));
}
async function opPwSet(pw) {
  const s = opHex(crypto.getRandomValues(new Uint8Array(12))), h = await opHash(pw, s);
  try { localStorage.setItem(OP_KEY, JSON.stringify({ s, h })); return true; } catch (e) { return false; }
}
async function opPwOk(pw) { const o = opPwLoad(); return !!o && await opHash(pw, o.s) === o.h; }

/* ───────── 하는 일: 운영자 캐릭터이고, 모드를 켰고, 마을에 있을 때만 ───────── */
const opCan = () => OPM.on && isOp() && scene === 'town';
function opLevel(v) { if (!opCan()) return false; const s = slot(); s.lv = int(v, 1, LV_MAX); s.xp = 0; applyChar(s.cls); writeSave(); return true; }
function opGold(v) { if (!opCan()) return false; slot().gold = int(v, 0, OP_GOLD); writeSave(); return true; }
function opBoxes(r, n) {   // 넣은 개수 (상자는 모두 999개까지)
  if (!opCan()) return 0; const s = slot(); n = Math.min(int(n, 1, OP_BOX_N), BOX_MAX - boxCount(s));
  for (let i = 0; i < n; i++) boxAdd(s, { k: 'op', dg: 'op', d: 'op', r: int(r, 0, 5), lv: s.lv }); writeSave(); return Math.max(0, n);
}
function opReset() {   // 새 캐릭터처럼 (이름 · 직업 · 본 이야기만 남겨요)
  if (!opCan()) return false; const s = slot();
  SAVE.slots[SAVE.cur] = cleanSlot({ name: s.name, op: true, sto: s.sto }, s.cls); applyChar(s.cls); TOWN.gc = 0; TOWN.idx = 0; writeSave(); return true;
}
function opMake() {   // 창에서 바로 만들기 화면으로
  if (scene !== 'title' && scene !== 'town') return; opClose(); if (OPT_OPEN) closeOpt(); G = null; paused = false; goSelect(); openCreate(); OPM.make = SEL.mode === 'create';
}

/* ───────── 창 ───────── */
const opEl = id => document.getElementById(id);
function opIsOpen() { const e = opEl('op'); return !!e && e.classList.contains('on'); }
function opMsg(t, bad) { const m = opEl('opMsg'); m.textContent = t || ''; m.classList.toggle('bad', !!bad); }
function opOpen() { OPM.sure = false; OPM.view = ''; OPM.busy = false; keys.clear(); opEl('op').classList.add('on'); opMsg(''); sfx('coin'); opDraw(); }
function opClose() { const e = opEl('op'); if (!opIsOpen()) return; e.classList.remove('on'); opEl('opBody').replaceChildren(); const g = opEl('game'); if (g) g.focus(); }
function opMk(tag, cls, text, kids) { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; if (kids) e.append(...kids.filter(Boolean)); return e; }
function opBtn(id, text, f, label) {
  const b = opMk('button', '', text); b.type = 'button'; b.id = id; if (label) b.setAttribute('aria-label', label);
  b.addEventListener('click', () => { if (id !== 'opReset') OPM.sure = false; f(); }); return b;
}
const opRow = (name, ...kids) => opMk('div', 'ln', null, [opMk('span', 'nm', name), ...kids]);
function opPwIn(id, ph) { const i = opMk('input'); i.id = id; i.type = 'password'; i.maxLength = 40; i.autocomplete = 'off'; i.placeholder = ph; i.setAttribute('aria-label', ph); return i; }
function opForm(ins, text, f) {
  const go = opMk('button', 'go', text); go.type = 'submit'; const F = opMk('form', '', null, [...ins, go]);
  F.addEventListener('submit', async e => {
    e.preventDefault(); if (OPM.busy) return; OPM.busy = true;
    try { await f(); } catch (x) { opMsg('이 브라우저에서는 비밀번호를 쓸 수 없어요', true); sfx('deny'); } finally { OPM.busy = false; }
  });
  setTimeout(() => { if (opIsOpen()) ins[0].focus(); }, 0); return F;
}
function opOn(t) { if (!opIsOpen()) return; OPM.on = true; OPM.view = ''; opMsg(t); sfx('open'); opDraw(); }
function opDraw() {
  const B = opEl('opBody'), fid = document.activeElement && B.contains(document.activeElement) ? document.activeElement.id : '', set = !opPwLoad() || OPM.view === 'set', L = [];
  opEl('opTitle').textContent = OPM.on && !OPM.view && isOp() ? `운영자 도구 — ${slot().name}` : '운영자 모드';
  if (set) {
    const a = opPwIn('opPw', `새 비밀번호 (${OP_PW_MIN}글자부터)`), b = opPwIn('opPw2', '한 번 더');
    L.push(opMk('p', '', '이 기기에서 쓸 비밀번호를 정해 주세요. 잊으면 찾을 수 없어요. 다른 곳에서 쓰는 비밀번호는 쓰지 마세요.'), opForm([a, b], '정하기', async () => {
      if ([...a.value].length < OP_PW_MIN) { opMsg(`비밀번호는 ${OP_PW_MIN}글자부터예요`, true); sfx('deny'); return; }
      if (a.value !== b.value) { opMsg('두 비밀번호가 달라요', true); sfx('deny'); return; }
      if (!await opPwSet(a.value)) { opMsg('저장이 안 돼요. 브라우저 저장 공간을 확인해 주세요', true); sfx('deny'); return; } opOn('비밀번호를 정했어요');
    }));
  } else if (!OPM.on) {
    const a = opPwIn('opPw', '비밀번호');
    L.push(opForm([a], '들어가기', async () => { if (await opPwOk(a.value)) opOn('운영자 모드를 켰어요'); else { opMsg('비밀번호가 달라요', true); sfx('deny'); a.select(); } }));
  } else {
    if (opCan()) {
      const s = slot(), lv = v => { opLevel(v); opMsg(`레벨을 ${slot().lv}(으)로 바꿨어요`); sfx('coin'); opDraw(); }, gold = v => { opGold(v); opMsg(`골드가 ${slot().gold.toLocaleString()} G가 됐어요`); sfx('coin'); opDraw(); };
      const R = opMk('select'), N = opMk('select'); R.id = 'opR'; N.id = 'opN'; R.setAttribute('aria-label', '상자 등급'); N.setAttribute('aria-label', '상자 개수');
      RARITY.forEach((q, i) => { const o = opMk('option', '', q.name); o.value = i; R.append(o); }); for (const n of [1, 5, 10, OP_BOX_N]) { const o = opMk('option', '', `${n}개`); o.value = n; N.append(o); }
      R.value = OPM.r; N.value = OPM.n; R.addEventListener('change', () => { OPM.r = +R.value; }); N.addEventListener('change', () => { OPM.n = +N.value; });
      L.push(
        opRow('레벨', opBtn('opLvD', '◀', () => lv(s.lv - 1), '레벨 내리기'), opMk('b', '', String(s.lv)), opBtn('opLvU', '▶', () => lv(s.lv + 1), '레벨 올리기'), ...[1, 20, LV_MAX].map(v => opBtn('opLv' + v, `Lv${v}`, () => lv(v)))),
        opRow('골드', opMk('b', 'wide', `${s.gold.toLocaleString()} G`), ...[[1e4, '+1만'], [1e5, '+10만'], [1e6, '+100만']].map(([v, t]) => opBtn('opG' + v, t, () => gold(s.gold + v))), opBtn('opG0', '0으로', () => gold(0))),
        opRow('상자', R, N, opBtn('opBox', '상자 받기', () => {
          const n = opBoxes(OPM.r, OPM.n); if (n) { opMsg(`${RARITY[OPM.r].name} 상자 ${n}개를 넣었어요 — 장비 탭의 상자에서 열어요`); sfx('open'); } else { opMsg(`상자가 ${BOX_MAX}개라 더 못 넣어요`, true); sfx('deny'); }
        })));
    } else L.push(opMk('p', '', isOp() && scene === 'game' ? '던전에서는 바꿀 수 없어요. 마을로 돌아가서 열어 주세요.' : isOp() && scene === 'title' ? '운영자 캐릭터로 마을에 들어간 뒤 설정에서 열면 레벨 · 골드 · 상자를 바꿀 수 있어요.' : '레벨 · 골드 · 상자는 운영자 캐릭터로 마을에 있을 때만 바꿀 수 있어요. 키우던 캐릭터는 바뀌지 않아요.'));
    L.push(opMk('div', 'ln end', null, [
      opCan() ? opBtn('opReset', OPM.sure ? '정말 처음으로?' : '처음으로', () => { if (!OPM.sure) { OPM.sure = true; opMsg('레벨 · 골드 · 장비 · 전직 · 던전 진행이 모두 처음으로 돌아가요. 한 번 더 누르면 해요', true); sfx('block'); } else { OPM.sure = false; opReset(); opMsg('처음으로 돌렸어요'); sfx('thud'); } opDraw(); })
        : scene === 'title' || scene === 'town' ? opBtn('opMake', '운영자 캐릭터 만들기', opMake) : null,
      opBtn('opPwC', '비밀번호 바꾸기', () => { OPM.view = 'set'; opMsg(''); opDraw(); }),
      opBtn('opOff', '모드 끄기', () => { OPM.on = false; OPM.make = false; opClose(); sfx('coin'); }),
    ]));
  }
  B.replaceChildren(...L); if (fid && opEl(fid)) opEl(fid).focus(); else if (!set && OPM.on) opEl('op').querySelector('.win').focus();
}
(() => { if (opEl('op')) opEl('opX').addEventListener('click', () => { opClose(); sfx('coin'); }); })();
