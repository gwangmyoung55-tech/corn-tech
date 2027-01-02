// 던전 브레이커 — 전리품 상자: 던전 장비를 상자로 모았다가 마을에서 하나씩 열어요 (gear.js 다음에 읽혀요)
// 등급 · 레벨은 떨어질 때 정해져서 slot.box에 쌓이고, 장비는 열 때 만들어요. 그래서 새로 고침해도 결과가 같아요.
// 저장: slot.box = [{ k: 상자 종류, dg: 던전 id | 'tower', d: 난이도 id | 't' 탑 | 'm' 기억의 균열, q: [[등급, 레벨], …] }] — 앞에서부터 열려요
const BOX = {
  mob:   { n: '졸개 상자',   col: '#d09a5a', hi: '#b47a40', lo: '#7a4c26', rim: '#e0c48a' },
  elite: { n: '정예 상자',   col: '#6ab8ff', hi: '#4a86c8', lo: '#28507e', rim: '#cfe8ff' },
  boss:  { n: '보스 상자',   col: '#ffd84a', hi: '#d8a428', lo: '#8a5c14', rim: '#fff0b0' },
  clear: { n: '클리어 상자', col: '#c89cff', hi: '#8a5cc8', lo: '#50307e', rim: '#ecd8ff' },
  op:    { n: '운영자 상자', col: '#7fe8d0', hi: '#3aa08a', lo: '#1e5a50', rim: '#d8fff4' }   // op.js
};
const BOX_MAX = 999;   // 캐릭터마다 모두 합쳐
const boxCount = sl => (sl.box || []).reduce((a, x) => a + x.q.length, 0);
const boxWhere = x => x.dg === 'op' ? '운영자 도구' : x.dg === 'tower' ? '도전의 탑' : x.d === 'v' ? '공허의 틈' : x.d === 'm' ? memOf(x.dg).n : `${DUNGEONS.find(D => D.id === x.dg).name} ${DIFFS.find(f => f.id === x.d).name}`;
function cleanBox(v) {
  const out = []; let left = BOX_MAX;
  for (const x of Array.isArray(v) ? v : []) {
    if (!x || !BOX[x.k] || !Array.isArray(x.q) || !(x.dg === 'op' ? x.d === 'op' && x.k === 'op' : x.dg === 'tower' ? x.d === 't' : x.dg === 'void' ? x.d === 'v' : x.d === 'm' ? memOf(x.dg) : DUNGEONS.some(D => D.id === x.dg) && DIFFS.some(f => f.id === x.d))) continue;
    const q = x.q.filter(Array.isArray).slice(0, left).map(([r, lv]) => [int(r, 0, 5), int(lv, 1, GLV_MAX)]); if (!q.length) continue;
    left -= q.length; const same = out.find(y => y.k === x.k && y.dg === x.dg && y.d === x.d);
    if (same) same.q.push(...q); else out.push({ k: x.k, dg: x.dg, d: x.d, q });
  }
  return out;
}
// 던전에서 나오는 상자는 모두 여기를 거쳐요 (보스 문제를 틀리면 여기서 50% 줄어요). 999개가 차면 null
function boxRoll(k, r, lv) {
  if (mathLost()) return null;   // 수학 문제 (mathui.js)
  const lying = (G.items || []).filter(it => it.k === 'box' && !it.got).length;
  if (boxCount(slot()) + lying >= BOX_MAX) {
    if (!G.boxFull) { G.boxFull = true; (G.tipQ = G.tipQ || []).push(`상자가 ${BOX_MAX}개라 더 못 모아요 — 마을에서 열어 주세요`); }
    return null;
  }
  return { k, dg: G.tower ? 'tower' : DUNGEON.id, d: G.tower ? 't' : G.mem ? 'm' : G.void ? 'v' : DIFF.id, r, lv };
}
function boxAdd(sl, b) {
  sl.box = sl.box || []; let x = sl.box.find(y => y.k === b.k && y.dg === b.dg && y.d === b.d);
  if (!x) sl.box.push(x = { k: b.k, dg: b.dg, d: b.d, q: [] });
  x.q.push([b.r, b.lv]);
}
// i번째 줄에서 하나 열어 가방에 넣기. 가방이 가득이면 null (상자는 그대로)
function boxOpenOne(sl, i) {
  const x = (sl.box || [])[i]; if (!x || sl.bag.length >= bagMax(sl)) return null;
  const [r, lv] = x.q.shift(), g = makeGear(lv, r, sl.cls, undefined, x);
  if (!x.q.length) sl.box.splice(i, 1);
  bagPut(g); writeSave(); if (r === 5) recStat('myth');   // 업적 '신화의 주인'
  return g;
}
/* ───────── 상자 그림 (코드 도트): 바닥 가운데 기준, lid = 뚜껑이 들린 높이 ───────── */
function boxIcon(k, x, y, s, lid = 0) {
  const B = BOX[k] || k, R = (c, a, b, w, h) => { ctx.fillStyle = c; ctx.fillRect(x + a * s, y + b * s, w * s, h * s); };
  R('#1a100c', -9, -9, 18, 10); R(B.lo, -8, -8, 16, 8); R(B.hi, -8, -8, 16, 4); R(B.rim, -8, -8, 2, 8); R(B.rim, 6, -8, 2, 8);
  if (lid) R('#1a100c', -8, -9, 16, 2);
  R('#1a100c', -9, -15 - lid, 18, 7); R(B.hi, -8, -14 - lid, 16, 5); R(B.col, -7, -14 - lid, 14, 2); R(B.rim, -8, -14 - lid, 2, 5); R(B.rim, 6, -14 - lid, 2, 5);
  R('#1a100c', -2, -11 - lid, 4, 5); R(B.rim, -1, -10 - lid, 2, 3);
}
/* ───────── 상자 창 (장비 탭 왼쪽): TOWN.bx = { i, ph: 'list' | 'shake' | 'open', t, g, sure } ───────── */
const BXL = { x: 28, y: 126, w: 444, h: 356, rowY: 172, rowH: 34, n: 7 }, BX_SHAKE = .6;
const BXBTN = () => ({ x: TP.x + 104, y: GL.bagY - 27, w: 104, h: 23 });
const bxTop = () => Math.max(0, Math.min(TOWN.bx.i - 3, (slot().box || []).length - BXL.n));
const bxRow = v => ({ x: BXL.x + 10, y: BXL.rowY + v * (BXL.rowH + 3), w: BXL.w - 20, h: BXL.rowH });
const bxBtns = () => ['Z 다음 상자', 'A 바로 장착', TOWN.bx.sure ? 'S 정말?' : 'S 분해', 'X 목록'].map((n, i) => ({ n, k: ['atk', 'A', 'S', 'jump'][i], x: BXL.x + 10 + i * 107, y: BXL.y + BXL.h - 46, w: 103, h: 34 }));
const bxHas = () => slot().bag.includes(TOWN.bx.g);   // 방금 나온 장비가 아직 가방에 있는지 (장착 · 분해하면 없어져요)
function boxWin() {
  if (!boxCount(slot())) { townSay('열 상자가 없어요 — 던전에서 모아 와요', '#ffb05a'); sfx('deny'); return; }
  TOWN.bx = { i: 0, ph: 'list', t: 0 }; sfx('coin');
}
function bxStart() {
  const B = TOWN.bx, sl = slot();
  if (!boxCount(sl)) { TOWN.bx = null; townSay('상자를 모두 열었어요!', '#9fffe0'); sfx('coin'); return; }
  if (sl.bag.length >= bagMax(sl)) { B.ph = 'list'; townSay('가방이 가득 찼어요 — 가방을 비워 주세요', '#ff8a7a'); sfx('deny'); return; }
  B.i = Math.min(B.i, sl.box.length - 1); B.k = sl.box[B.i].k; B.ph = 'shake'; B.t = 0; B.g = null; B.sure = false; sfx('block');
}
function bxReveal() {
  const B = TOWN.bx, g = boxOpenOne(slot(), B.i); if (!g) { B.ph = 'list'; return; }
  B.g = g; B.ph = 'open'; B.t = 0; TOWN.gc = NEQ + slot().bag.indexOf(g); sfx('open'); if (g.r >= 3) sfx('clear');
}
function bxKey(k) {
  const B = TOWN.bx, n = slot().box.length;
  if (B.ph === 'shake') { if (k === 'atk') bxReveal(); return; }
  if (B.ph === 'list') {
    if (k === 'up' || k === 'down') { B.i = (B.i + (k === 'up' ? n - 1 : 1)) % n; sfx('coin'); }
    else if (k === 'atk') bxStart(); else if (k === 'jump') { TOWN.bx = null; sfx('coin'); }
    return;
  }
  if (k === 'atk') bxStart();
  else if (k === 'jump') { if (n) { B.ph = 'list'; B.i = Math.min(B.i, n - 1); } else TOWN.bx = null; sfx('coin'); }
  else if (k === 'A' || k === 'S') {
    if (!bxHas()) { sfx('deny'); return; }
    TOWN.gc = NEQ + slot().bag.indexOf(B.g);
    if (k === 'A') { gearUse(); B.done = B.g; B.how = '장착했어요'; }
    else if (B.g.r >= 3 && !B.sure) { B.sure = true; townSay(`${RARITY[B.g.r].name} 장비예요! 한 번 더 누르면 분해해요`, '#ffb05a'); sfx('block'); }
    else { gearSell(); B.done = B.g; B.how = '분해했어요'; }
  }
}
function boxInput(dt) {
  const B = TOWN.bx; B.t += dt; if (B.ph === 'shake' && B.t >= BX_SHAKE) { bxReveal(); return; }
  for (const [p, k] of [['atk', 'atk'], ['start', 'atk'], ['jump', 'jump'], ['pause', 'jump'], ['char', 'jump'], ['awk', 'jump'], ['up', 'up'], ['down', 'down'], ['A', 'A'], ['S', 'S']]) if (pressed.has(p)) { bxKey(k); return; }
}
function boxClick(lx, ly) {
  const B = TOWN.bx;
  if (B.ph === 'shake') { bxKey('atk'); return; }
  if (B.ph === 'open') { const b = bxBtns().find(q => vHit(q, lx, ly)); if (b) bxKey(b.k); return; }
  const top = bxTop(), n = slot().box.length;
  for (let v = 0; v < Math.min(BXL.n, n); v++) if (vHit(bxRow(v), lx, ly)) { if (B.i === top + v) bxStart(); else { B.i = top + v; sfx('coin'); } return; }
  if (!vHit(BXL, lx, ly)) bxKey('jump');
}
function drawBoxBtn() {
  const n = boxCount(slot()), r = BXBTN(); rr(r.x, r.y, r.w, r.h, 7, n ? 'rgba(96,66,22,.95)' : 'rgba(20,28,26,.85)');
  ctx.textAlign = 'center'; ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = n ? '#ffe39a' : '#5f726b'; ctx.fillText(`V 상자 ${n}`, r.x + r.w / 2, r.y + 16);
}
function drawBoxWin(t) {
  const B = TOWN.bx, sl = slot(), cx = BXL.x + BXL.w / 2;
  rr(BXL.x, BXL.y, BXL.w, BXL.h, 10, '#120c06'); ctx.strokeStyle = '#d8a428'; ctx.lineWidth = 2; ctx.strokeRect(BXL.x + 1, BXL.y + 1, BXL.w - 2, BXL.h - 2);
  if (B.ph === 'list') {
    ctx.textAlign = 'left'; ctx.font = `bold 18px ${FONT}`; ctx.fillStyle = '#ffe39a'; ctx.fillText(`상자 ${boxCount(sl)}개`, BXL.x + 16, BXL.y + 30);
    const top = bxTop();
    sl.box.slice(top, top + BXL.n).forEach((x, v) => {
      const r = bxRow(v), on = top + v === B.i; rr(r.x, r.y, r.w, r.h, 7, on ? 'rgba(86,62,24,.95)' : 'rgba(34,26,14,.9)');
      if (on) { ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 2; ctx.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2); }
      boxIcon(x.k, r.x + 24, r.y + 28, 1.5);
      ctx.textAlign = 'left'; ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = BOX[x.k].col; ctx.fillText(BOX[x.k].n, r.x + 48, r.y + 23);
      ctx.font = `13px ${FONT}`; ctx.fillStyle = '#d9cdb4'; ctx.fillText(boxWhere(x), r.x + 146, r.y + 23);
      ctx.textAlign = 'right'; ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#fff1dc'; ctx.fillText(`×${x.q.length}`, r.x + r.w - 12, r.y + 23);
    });
    ctx.textAlign = 'right'; ctx.font = `bold 12px ${FONT}`; ctx.fillStyle = '#b8a888'; if (sl.box.length > BXL.n) ctx.fillText(`${B.i + 1} / ${sl.box.length}`, BXL.x + BXL.w - 16, BXL.y + 30);
    ctx.textAlign = 'center'; ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = '#e8d8b0'; ctx.fillText('↑ ↓ 고르기   ·   Z 열기   ·   X 닫기', cx, BXL.y + BXL.h - 14); return;
  }
  if (B.ph === 'shake') {
    const k = B.t / BX_SHAKE; boxIcon(B.k, cx + Math.sin(B.t * 60) * (2 + k * 6), BXL.y + 220, 7);
    ctx.textAlign = 'center'; ctx.font = `bold 14px ${FONT}`; ctx.fillStyle = '#b8a888'; ctx.fillText('Z를 누르면 바로 열려요', cx, BXL.y + BXL.h - 24); return;
  }
  const g = B.g, R = RARITY[g.r], big = g.r >= 3, dur = big ? .9 : .35;
  if (B.t < dur) {   // 뚜껑이 열리며 등급 색 빛
    const k = B.t / dur, cy = BXL.y + 190, rad = (g.r >= 2 ? 170 : 90) * (.4 + .6 * k), gl = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad); gl.addColorStop(0, R.col); gl.addColorStop(1, R.col + '00');
    ctx.save(); ctx.beginPath(); ctx.rect(BXL.x + 2, BXL.y + 2, BXL.w - 4, BXL.h - 4); ctx.clip(); ctx.fillStyle = gl; ctx.fillRect(BXL.x, BXL.y, BXL.w, BXL.h);
    if (big) { ctx.translate(cx, cy); ctx.fillStyle = R.col + '66'; for (let i = 0; i < 10; i++) { ctx.rotate(Math.PI / 5); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-16, -300); ctx.lineTo(16, -300); ctx.fill(); if (!i) ctx.rotate(k * .4); } }
    ctx.restore(); boxIcon(B.k, cx, BXL.y + 220, 7, Math.min(6, k * 14));
    if (big) { ctx.textAlign = 'center'; bigText(`${R.name}!`, cx, BXL.y + 66, 34, R.col); ctx.save(); ctx.globalAlpha = Math.max(0, .75 - B.t * 3); ctx.fillStyle = '#fff'; ctx.fillRect(-OX, 0, W + 2 * OX, H); ctx.restore(); }
    return;
  }
  gearCard(g, BXL.x + 6, BXL.y + 8, BXL.w - 12, 274, '상자에서 나온 장비', { g: sl.eq[g.s] === g ? null : sl.eq[g.s] });
  const has = bxHas();
  if (!has && B.done === g) { ctx.textAlign = 'right'; ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = '#9fffe0'; ctx.fillText(B.how, BXL.x + BXL.w - 20, BXL.y + 26); }
  for (const b of bxBtns()) { const off = (b.k === 'A' || b.k === 'S') && !has, last = b.k === 'atk' && !boxCount(sl); rr(b.x, b.y, b.w, b.h, 8, off ? 'rgba(20,28,26,.85)' : b.k === 'atk' ? 'rgba(110,76,22,.95)' : 'rgba(44,70,60,.95)'); ctx.textAlign = 'center'; ctx.font = `bold 14px ${FONT}`; ctx.fillStyle = off ? '#5f726b' : '#fff1dc'; ctx.fillText(last ? 'Z 끝내기' : b.n, b.x + b.w / 2, b.y + 22); }
}
