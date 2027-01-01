// 저장 백업 (완성도 ⑥) — 캐릭터 칸 전체를 글자 코드로 내보내고, 코드를 붙여 넣어 되살려요.
// 코드: 'DB2-' + base64url(deflate-raw(JSON)) · CompressionStream이 없으면 'DB1-' + base64url(UTF-8 JSON). 읽을 땐 둘 다.
// 검사 · 정리는 불러오기와 같은 normSave(save.js). SAVE.tut(조작 안내)은 이 브라우저 것이라 가져와도 지금 값을 지켜요.
// 덮개 창 #bk(index.html)는 설정 메뉴 "저장 내보내기" · "저장 가져오기" 줄에서 열려요. 열려 있으면 키는 게임으로 안 가요(audio.js).
const BK = { mode: '', ns: null, busy: false };

function b64u(bytes) {
  let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function unb64u(t) {
  if (!/^[A-Za-z0-9_-]+$/.test(t) || t.length % 4 === 1) return null;
  let s; try { s = atob(t.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - t.length % 4) % 4)); } catch (e) { return null; }
  const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b;
}
const bkPipe = async (bytes, S) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(S)).arrayBuffer());

async function bkEncode(save) {
  const raw = new TextEncoder().encode(JSON.stringify({ v: 2, slots: save.slots, cur: save.cur, book: save.book, bstar: save.bstar, ach: save.ach, stats: save.stats, daily: save.daily, store: save.store, mbd: save.mbd, dyes: save.dyes, decos: save.decos, pets: save.pets }));
  if (typeof CompressionStream === 'function') { try { return 'DB2-' + b64u(await bkPipe(raw, new CompressionStream('deflate-raw'))); } catch (e) {} }
  return 'DB1-' + b64u(raw);
}

async function bkDecode(code) {
  const c = String(code || '').replace(/\s+/g, ''), kind = c.slice(0, 4), b = unb64u(c.slice(4));
  if (!b || (kind !== 'DB1-' && kind !== 'DB2-')) return null;
  try {
    let raw = b;
    if (kind === 'DB2-') { if (typeof DecompressionStream !== 'function') return null; raw = await bkPipe(b, new DecompressionStream('deflate-raw')); }
    const ns = normSave(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(raw)));
    return ns && ns.slots.length ? ns : null;
  } catch (e) { return null; }
}

// ───────── 덮개 창 ─────────
const bkEl = id => document.getElementById(id);
function bkIsOpen() { const e = bkEl('bk'); return !!(e && e.classList.contains('on')); }
function bkMsg(s, bad) { const m = bkEl('bkMsg'); m.textContent = s; m.classList.toggle('bad', !!bad); }

async function bkOpen(mode) {
  if (SAVE.auc.pend) { const s = '경매장에 맡기던 것을 먼저 마무리해 주세요'; if (OPT_OPEN) closeOpt(); if (scene === 'title') selSay(s); else townSay(s); sfx('deny'); return; }
  BK.mode = mode; BK.ns = null; BK.busy = false;
  const T = bkEl('bkText'), go = bkEl('bkGo');
  bkEl('bkTitle').textContent = mode === 'exp' ? '저장 내보내기' : '저장 가져오기';
  T.value = ''; T.readOnly = mode === 'exp';
  T.placeholder = mode === 'exp' ? '코드를 만드는 중…' : '여기에 코드를 붙여 넣으세요 (DB2- 로 시작해요)';
  go.textContent = mode === 'exp' ? '복사' : '확인'; go.classList.remove('warn');
  bkMsg(mode === 'exp' ? '' : '지금 저장(캐릭터 칸 전부)이 코드 속 저장으로 바뀌어요. 바꾸기 전에 한 번 더 물어봐요.');
  bkEl('bk').classList.add('on'); sfx('coin');
  if (mode === 'exp') {
    const code = await bkEncode(saveOut()); if (BK.mode !== 'exp' || !bkIsOpen()) return;
    T.value = code; T.focus(); T.select(); T.scrollTop = 0;
    bkMsg(`캐릭터 ${SAVE.slots.length}명 · ${code.length.toLocaleString()}자 — 복사해서 메모장이나 메신저에 보관해 두세요`);
  } else T.focus();
}

function bkClose() { const e = bkEl('bk'); if (!e || !e.classList.contains('on')) return; e.classList.remove('on'); BK.mode = ''; BK.ns = null; const g = bkEl('game'); if (g) g.focus(); }

function bkApply(ns) {
  G = null; paused = false;
  OP_REAL = null; SAVE = { ...ns, tut: SAVE.tut, auc: SAVE.auc }; writeSave();   // 경매장 기록도 이 브라우저 것
  OPT_OPEN = false; bkClose(); goSelect(); sfx('door');
}

async function bkGo() {
  const T = bkEl('bkText'), go = bkEl('bkGo');
  if (BK.mode === 'exp') {
    let ok = false; try { await navigator.clipboard.writeText(T.value); ok = true; } catch (e) {}
    if (ok) { bkMsg('복사했어요! 메모장이나 메신저에 붙여 넣어 보관하세요'); sfx('coin'); }
    else { T.focus(); T.select(); bkMsg('글자를 골라 두었어요 — Ctrl+C(휴대폰은 길게 눌러 복사)'); }
    return;
  }
  if (BK.mode !== 'imp' || BK.busy) return;
  if (BK.ns) { bkApply(BK.ns); return; }
  BK.busy = true; const ns = await bkDecode(T.value); BK.busy = false;
  if (BK.mode !== 'imp') return;
  if (!ns) { bkMsg('코드를 못 읽었어요 — 처음부터 끝까지 빠짐없이 붙여 넣었는지 봐 주세요', true); sfx('deny'); return; }
  BK.ns = ns; go.textContent = '바꾸기'; go.classList.add('warn');
  const names = ns.slots.map(s => s.name || CHARS[s.cls].name).join(' · ');
  bkMsg(`지금 캐릭터 ${SAVE.slots.length}명이 코드 속 캐릭터 ${ns.slots.length}명(${names})으로 바뀌어요. 괜찮으면 "바꾸기"를 눌러요`, true);
  sfx('coin');
}

(() => {
  const T = bkEl('bkText'); if (!T) return;
  bkEl('bkGo').addEventListener('click', bkGo);
  bkEl('bkX').addEventListener('click', bkClose);
  T.addEventListener('input', () => { if (BK.mode === 'imp' && BK.ns) { BK.ns = null; const go = bkEl('bkGo'); go.textContent = '확인'; go.classList.remove('warn'); bkMsg(''); } });
})();
