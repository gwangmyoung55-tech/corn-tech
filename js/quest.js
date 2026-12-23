// 던전 브레이커 — 의뢰판: 오늘의 의뢰 · 도장 · 오늘의 던전 · 마을 '의뢰' 탭
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요 (records.js 다음, save.js 앞).
// 저장: 저장 전체 SAVE.daily(의뢰 · 도장), 칸마다 slot.daily(오늘의 던전 최고 점수).
/* ───────── 날짜 · 씨앗 난수 ───────── */
const todayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function seedOf(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; }
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/* ───────── 의뢰 종류 ───────── */
// 열린 것 (뽑을 때 놀던 캐릭터 기준)
const qOpenDg = sl => DUNGEONS.filter(D => !lockReason(sl, D, 0));
const qOpenF = (sl, fi) => DUNGEONS.some(D => !lockReason(sl, D, 0) && !lockReason(sl, D, fi));
const qTower = sl => DIFFS.some(f => sl.dg.forest[f.id].c > 0);
const qRun = () => typeof DUNGEON !== 'undefined' && DUNGEON && realRun();   // 수련장 · 시험 · 체험은 안 세요
const qReg = () => qRun() && !DUNGEON.special;   // 일반 던전(오늘의 던전 포함)
const dgNm = id => (DUNGEONS.find(D => D.id === id) || { name: id }).name;
const RANKS_Q = ['D', 'C', 'B', 'A', 'S', 'SS', 'SSS'], rankAt = (r, k) => RANKS_Q.indexOf(r) >= RANKS_Q.indexOf(k);
const isBossT = t => !!(ETYPES[t] && ETYPES[t].boss);
// k: { t 글, need 목표 후보, dg 던전 고름, ok 뽑을 수 있나, ev 세는 때, hit 더할 수 }
const QK = {
  kill_dg: { t: q => `${dgNm(q.dg)} 몬스터 ${q.need}마리`, need: [20, 30, 40], dg: 1, ev: 'kill', hit: (q, o) => qReg() && DUNGEON.id === q.dg ? 1 : 0 },
  boss_dg: { t: q => `${dgNm(q.dg)} 보스 쓰러뜨리기`, need: [1], dg: 1, ev: 'kill', hit: (q, o) => qReg() && DUNGEON.id === q.dg && isBossT(o.e.t) ? 1 : 0 },
  clear_dg: { t: q => `${dgNm(q.dg)} 클리어`, need: [1], dg: 1, ev: 'clear', hit: q => qReg() && DUNGEON.id === q.dg ? 1 : 0 },
  clear_hard: { t: () => '아무 던전 어려움 이상 클리어', need: [1], ok: sl => qOpenF(sl, 1), ev: 'clear', hit: () => DIFF.id !== 'n' ? 1 : 0 },
  clear_hell: { t: () => '아무 던전 지옥 클리어', need: [1], ok: sl => qOpenF(sl, 2), ev: 'clear', hit: () => DIFF.id === 'x' ? 1 : 0 },
  clear_nopot: { t: () => '물약 없이 던전 클리어', need: [1], ev: 'clear', hit: () => G && !G.potUsed ? 1 : 0 },
  combo: { t: q => `최고 콤보 ${q.need} 이상으로 클리어`, need: [25, 40], ev: 'clear', hit: (q, o) => o.r.mc >= q.need ? q.need : 0, once: 1 },
  rank_a: { t: () => 'A 랭크 이상으로 클리어', need: [1], ev: 'clear', hit: (q, o) => rankAt(o.r.rank, 'A') ? 1 : 0 },
  rank_s: { t: () => 'S 랭크 이상으로 클리어', need: [1], ev: 'clear', hit: (q, o) => rankAt(o.r.rank, 'S') ? 1 : 0 },
  nohit5: { t: () => '5번 이하로 맞고 클리어', need: [1], ev: 'clear', hit: (q, o) => o.r.h <= 5 ? 1 : 0 },
  daily: { t: () => '오늘의 던전 클리어', need: [1], ev: 'clear', hit: () => G && G.daily ? 1 : 0 },
  elite: { t: q => `정예 몬스터 ${q.need}마리`, need: [3, 5], ok: sl => qOpenF(sl, 1), ev: 'kill', hit: (q, o) => qRun() && o.e.elite ? 1 : 0 },
  elite_dg: { t: q => `${dgNm(q.dg)} 정예 몬스터 1마리`, need: [1], dg: 1, ok: sl => qOpenF(sl, 1), ev: 'kill', hit: (q, o) => qReg() && DUNGEON.id === q.dg && o.e.elite ? 1 : 0 },
  kill_any: { t: q => `아무 몬스터 ${q.need}마리`, need: [60, 100], ev: 'kill', hit: () => qRun() ? 1 : 0 },
  boss_any: { t: q => `아무 보스 ${q.need}번`, need: [2], ev: 'kill', hit: (q, o) => qRun() && isBossT(o.e.t) ? 1 : 0 },
  tower: { t: q => `도전의 탑 ${q.need}층 깨기`, need: [3, 5], ok: qTower, ev: 'tower', hit: () => 1 },
  enh: { t: () => '장비 강화 성공 1번', need: [1], ev: 'enh', hit: () => 1 },
  draw: { t: q => `스킬 뽑기 ${q.need}번`, need: [1, 10], ev: 'draw', hit: (q, o) => o.n || 1 },
  awk: { t: q => `각성기 ${q.need}번 쓰기`, need: [2], ev: 'awk', hit: () => 1 },
  dis: { t: q => `장비 분해 ${q.need}개`, need: [3], ev: 'dis', hit: (q, o) => o.n || 1 },
  clear_rift: { t: () => '아무 균열 클리어', need: [1], ok: sl => qOpenF(sl, 3), w: .4, ev: 'clear', hit: () => isRift() ? 1 : 0 },   // w: 뽑힐 무게 (낮게)
};
const qText = q => QK[q.k] ? QK[q.k].t(q) : '?';
/* ───────── 저장 정리 ───────── */
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
function normDaily(o) {
  o = o && typeof o === 'object' ? o : {};
  const q = (Array.isArray(o.q) ? o.q : []).filter(x => x && QK[x.k]).slice(0, 3).map(x => {
    const need = int(x.need, 1, 9999), r = { k: x.k, need, got: int(x.got, 0, need), done: x.done ? 1 : 0 };
    if (QK[x.k].dg) r.dg = DUNGEONS.some(D => D.id === x.dg) ? x.dg : DUNGEONS[0].id;
    return r;
  });
  return { day: typeof o.day === 'string' && DAY_RE.test(o.day) ? o.day : '', q, stamps: int(o.stamps, 0, 1e6), gifts: (Array.isArray(o.gifts) ? o.gifts : []).filter(g => g === 'gold' || g === 'leg' || g === 'mem' || g === 'void').slice(0, 50) };
}
function cleanDailySlot(d) {
  d = d && typeof d === 'object' ? d : {};
  return { day: typeof d.day === 'string' && DAY_RE.test(d.day) ? d.day : '', best: int(d.best, 0, 1e7), rank: RANKS_Q.includes(d.rank) ? d.rank : '', first: d.first ? 1 : 0 };
}
/* ───────── 뽑기 ───────── */
// 그 날짜 씨앗으로 3개 (같은 종류 안 겹침). 던전 의뢰는 지금 캐릭터가 연 던전에서만
function qRoll(day, sl = slot()) {
  const R = rng(seedOf('quest' + day)), R2 = rng(seedOf('qw' + day)), open = qOpenDg(sl), pool = Object.keys(QK).filter(k => (!QK[k].ok || QK[k].ok(sl)) && (!QK[k].w || R2() < QK[k].w));   // 무게(w)는 따로 굴려요 (다른 의뢰 굴림은 그대로)
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return pool.slice(0, 3).map(k => {
    const K = QK[k], q = { k, need: K.need[Math.floor(R() * K.need.length)], got: 0, done: 0 };
    if (K.dg) q.dg = open[Math.floor(R() * open.length)].id;
    return q;
  });
}
let QDAY = null;   // 마지막으로 살펴본 날짜 (시험이 null로 되돌려요)
function qEnsure() {
  if (!slot()) return; const d = todayKey(); QDAY = d;
  if (SAVE.daily.day === d && SAVE.daily.q.length) return;
  SAVE.daily.day = d; SAVE.daily.q = qRoll(d); writeSave();
}
/* ───────── 세기 · 받기 ───────── */
function qEvent(kind, o = {}) {
  if (!slot() || !SAVE.daily) return; qEnsure();
  let fin = false;
  for (const q of SAVE.daily.q) {
    const K = QK[q.k]; if (!K || K.ev !== kind || q.got >= q.need) continue;
    const n = K.hit(q, o) || 0; if (!n) continue;
    q.got = Math.min(q.need, q.got + n);
    if (q.got >= q.need) { fin = true; achToast('의뢰 완료!', qText(q) + ' · 마을 의뢰판에서 받아요', '#9fe0ff'); }
  }
  if (fin) writeSave();
}
const qReward = (sl = slot()) => ({ gold: 1000 + 500 * qOpenDg(sl).length, ess: 5 });
function qClaim(i) {
  const q = SAVE.daily.q[i], s = slot(); if (!q || !s || q.done || q.got < q.need) return false;
  q.done = 1; giveReward(s, qReward(s));
  if (SAVE.daily.q.length === 3 && SAVE.daily.q.every(x => x.done)) stampAdd();
  writeSave(); achCheck(); return true;
}
// 도장: 3개를 다 받으면 +1. 5의 배수마다 금 상자, 15의 배수면 그 대신 전설 확정 상자 (가방이 가득하면 미뤄요)
function stampAdd() {
  const D = SAVE.daily; D.stamps++;
  achToast(`도장 ${D.stamps}개!`, D.stamps % 5 ? `다음 선물까지 ${5 - D.stamps % 5}개` : '선물 상자를 받아요', '#ffd24a');
  if (D.stamps % 5 === 0) D.gifts.push(D.stamps % 15 === 0 ? 'leg' : 'gold');
  giftTry();
}
function giftTry() {
  const D = SAVE.daily, s = slot(); if (!s) return;
  while (D.gifts.length && s.bag.length < bagMax(s)) {
    const g = D.gifts.shift(), it = makeGear(g === 'void' ? VR.lv : g === 'mem' ? MR.lv : boxLv(s), g !== 'gold' ? 3 : rollRarity(BOXES[2].w), s.cls);
    bagPut(it); achToast(g === 'void' ? '공허의 선물 — 전설 장비' : g === 'mem' ? '기억의 선물 — 전설 장비' : g === 'leg' ? '도장 선물 — 전설 상자' : '도장 선물 — 금 상자', gnm(it), RARITY[it.r].col);
  }
  writeSave();
}
/* ───────── 오늘의 던전 ───────── */
const TRULES_BASE = {   // 도전의 탑 층 규칙 (game.js TRULES) — 오늘의 던전도 같이 써요
  swift: { n: '질풍', d: '적이 빨라요', c: '#7fe0ff' }, nopot: { n: '갈증', d: '물약을 못 써요', c: '#ffb05a' }, horde: { n: '무리', d: '적이 많아요', c: '#ff8a7a' },
  dark: { n: '어둠', d: '아주 어두워요', c: '#a8a0ff' }, glass: { n: '유리', d: '주고받는 피해 1.5배', c: '#9fe8ff' }, elite: { n: '정예', d: '정예가 더 나와요', c: '#ffd84a' },
};
// 규칙: 탑 층 규칙 6개 + 폭발 · 강철
const DRULES = { ...TRULES_BASE, boom: { n: '폭발', d: '쓰러진 졸개가 잠시 뒤 터져요', c: '#ff9a4a' }, tough: { n: '강철', d: '적 체력 ×1.4', c: '#c8d2e0' } };
let DAILY_NEXT = null;   // startDaily → newGame 사이에만
// 그 날짜 씨앗으로: 지금 캐릭터가 연 던전 하나 · 난이도(어려움이 열렸으면 어려움) · 규칙 3개 · 지도 씨앗
function dailyPlan(sl = slot(), day = todayKey()) {
  const R = rng(seedOf('daily' + day)), open = qOpenDg(sl), dg = open[Math.floor(R() * open.length)];
  const keys = Object.keys(DRULES); for (let i = keys.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [keys[i], keys[j]] = [keys[j], keys[i]]; }
  return { day, dg, diff: lockReason(sl, dg, 1) ? 0 : 1, rules: keys.slice(0, 3), seed: seedOf('map' + day + dg.id) };
}
// 이 동안만 Math.random을 씨앗 난수로 (지도 · 적 배치가 날마다 같게)
function withSeed(seed, fn) { const r0 = Math.random; Math.random = rng(seed); try { return fn(); } finally { Math.random = r0; } }
function startDaily() {
  const P = dailyPlan(); TOWN.dg = DUNGEONS.indexOf(P.dg); TOWN.diff = P.diff; DAILY_NEXT = P;
  try { newGame(); } finally { DAILY_NEXT = null; }
}
// 클리어 점수 = 클리어 점수 s × 100 + 최고 콤보 × 10. 캐릭터마다 오늘 최고 · 하루 첫 클리어 정수 15
const dailyScore = r => r.s * 100 + r.mc * 10;
function dailySlot(sl = slot()) { const d = todayKey(); if (sl.daily.day !== d) sl.daily = { day: d, best: 0, rank: '', first: 0 }; return sl.daily; }
function dailyFinish(r) {
  const sl = slot(), D = dailySlot(sl), sc = dailyScore(r); r.daily = { score: sc, best: false, ess: 0 };
  if (sc > D.best) { D.best = sc; D.rank = r.rank; r.daily.best = true; }
  if (!D.first) { D.first = 1; sl.ess += 15; r.daily.ess = 15; }
  writeSave();
  achToast(`오늘의 던전 ${sc.toLocaleString()}점`, (r.daily.best ? '오늘 최고 기록!' : `오늘 최고 ${D.best.toLocaleString()}점`) + (r.daily.ess ? ' · 정수 +15' : ''), '#7fe0ff');
}
/* ───────── 마을 '의뢰' 탭 (town.js QUEST_TAB) ───────── */
const QST = { sub: 0, i: 0, si: 0, mi: 0 };   // sub 2 = 문제 의뢰 게시판 (mboard.js)
const Q_SROWS = 11;   // 이야기 목록에 한 번에 보이는 줄
const QL = { x: 12, y: 122, w: 936, h: 406, tabX: 24, tabY: 130, tabW: 104, tabH: 28, tabGap: 8, rowY: 196, rowH: 58, dY: 392, dH: 96, sY: 176, sH: 25 };
const Q_SUBS = [['오늘', 'A'], ['이야기', 'S'], ['문제', 'D']];
function qDo(i) {
  if (i === 3) { sfx('door'); startDaily(); return; }
  const q = SAVE.daily.q[i]; if (!q) return;
  if (q.done) { townSay('이미 받은 의뢰예요', '#9fb3aa'); sfx('deny'); return; }
  if (q.got < q.need) { townSay(`아직 ${q.need - q.got} 남았어요 — ${qText(q)}`, '#ff8a7a'); sfx('deny'); return; }
  const r = qReward(); qClaim(i); townSay(`의뢰 보상 +${r.gold.toLocaleString()} G · 정수 ${r.ess}`, '#ffd84a'); sfx('coin');
}
function questInput() {
  qEnsure();
  for (let i = 0; i < Q_SUBS.length; i++) if (pressed.has(Q_SUBS[i][1])) { if (QST.sub !== i) { QST.sub = i; sfx('coin'); } return; }
  if (pressed.has('jump') || pressed.has('pause') || pressed.has('char')) { townBack(); return; }
  if (pressed.has('left') || pressed.has('right')) { setTab(TOWN.tab + (pressed.has('left') ? -1 : 1)); return; }
  const go = pressed.has('atk') || pressed.has('start');
  if (QST.sub === 0) {
    if (pressed.has('up')) QST.i = (QST.i + 3) % 4;
    if (pressed.has('down')) QST.i = (QST.i + 1) % 4;
    if (go) qDo(QST.i);
  } else if (QST.sub === 2) mbInput(go);
  else {
    const n = STORY_KEYS.length;
    if (pressed.has('up')) QST.si = (QST.si + n - 1) % n;
    if (pressed.has('down')) QST.si = (QST.si + 1) % n;
    if (go) storyReplay(STORY_KEYS[QST.si]);
  }
}
function questClick(lx, ly) {
  const L = QL;
  for (let i = 0; i < Q_SUBS.length; i++) { const x = L.tabX + i * (L.tabW + L.tabGap); if (lx >= x && lx < x + L.tabW && ly >= L.tabY && ly < L.tabY + L.tabH) { if (QST.sub !== i) { QST.sub = i; sfx('coin'); } return true; } }
  if (lx < L.x + 8 || lx > L.x + L.w - 8) return false;
  if (QST.sub === 0) {
    for (let i = 0; i < 4; i++) { const y = i < 3 ? L.rowY + i * L.rowH : L.dY, h = i < 3 ? L.rowH - 6 : L.dH; if (ly >= y && ly < y + h) { if (QST.i === i) qDo(i); else { QST.i = i; sfx('coin'); } return true; } }
  } else if (QST.sub === 2) return mbClick(lx, ly);
  else for (let o = storyOff(QST, Q_SROWS), i = o; i < Math.min(STORY_KEYS.length, o + Q_SROWS); i++) { const y = L.sY + (i - o) * L.sH; if (ly >= y && ly < y + L.sH - 3) { if (QST.si === i) storyReplay(STORY_KEYS[i]); else { QST.si = i; sfx('coin'); } return true; } }
  return false;
}
function qHelp(s) { ctx.textAlign = 'center'; ctx.font = `12px ${FONT}`; ctx.fillStyle = '#8fa8b3'; fitText(s, W / 2, QL.y + QL.h - 10, QL.w - 40, 12, 10); }
function drawQuestTab(t) {
  qEnsure(); const L = QL;
  rr(L.x, L.y, L.w, L.h, 12, 'rgba(3,10,8,.88)');
  Q_SUBS.forEach(([nm, k], i) => {
    const x = L.tabX + i * (L.tabW + L.tabGap), on = i === QST.sub;
    rr(x, L.tabY, L.tabW, L.tabH, 7, on ? 'rgba(30,60,72,.95)' : 'rgba(14,24,30,.9)');
    if (on) { ctx.fillStyle = '#7fe0ff'; ctx.fillRect(x + 8, L.tabY + L.tabH - 3, L.tabW - 16, 2); }
    ctx.textAlign = 'center'; ctx.font = `bold 14px ${FONT}`; ctx.fillStyle = on ? '#eafaff' : '#7f96a0'; ctx.fillText(`${nm} ${k}`, x + L.tabW / 2, L.tabY + 19);
  });
  if (QST.sub === 0) drawQuestToday(t); else if (QST.sub === 2) drawMbTab(t); else drawQuestStory(t);
}
function drawQuestToday(t) {
  const L = QL, D = SAVE.daily, s = slot(), rw = L.w - 16;
  // 도장: 동그라미 5개 (지금 묶음) + 모은 수
  const k = D.stamps % 5;
  ctx.textAlign = 'right'; ctx.font = `bold 14px ${FONT}`; ctx.fillStyle = '#ffe7a0'; ctx.fillText(`도장 ${D.stamps.toLocaleString()}개 · 다음 선물까지 ${5 - k}개`, L.x + L.w - 24 - 5 * 22, L.tabY + 19);
  for (let i = 0; i < 5; i++) { const cx = L.x + L.w - 24 - (4 - i) * 22 - 8, cy = L.tabY + 14; circ(cx, cy, 8, i < k ? '#ffd24a' : 'rgba(255,255,255,.12)'); }
  const [, mo, da] = D.day.split('-');
  ctx.textAlign = 'left'; ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = '#9fd8e8'; ctx.fillText(`오늘의 의뢰 (${+mo}월 ${+da}일 · 밤 12시에 바뀌어요)`, L.x + 22, L.rowY - 8);
  D.q.forEach((q, i) => {
    const y = L.rowY + i * L.rowH, h = L.rowH - 6, on = QST.i === i, ok = q.got >= q.need;
    rr(L.x + 8, y, rw, h, 8, on ? 'rgba(26,50,60,.96)' : q.done ? 'rgba(14,22,18,.9)' : 'rgba(12,18,22,.92)');
    if (on) { ctx.strokeStyle = '#7fe0ff'; ctx.lineWidth = 2; ctx.strokeRect(L.x + 9, y + 1, rw - 2, h - 2); }
    const ix = L.x + 30, iy = y + h / 2;
    rr(ix - 9, iy - 9, 18, 18, 4, q.done ? '#3fbf6a' : ok ? '#ffd24a' : 'rgba(255,255,255,.1)');
    if (q.done || ok) { ctx.strokeStyle = '#0b1a12'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(ix - 5, iy); ctx.lineTo(ix - 1.5, iy + 4); ctx.lineTo(ix + 5, iy - 4); ctx.stroke(); }
    ctx.textAlign = 'left'; ctx.fillStyle = q.done ? '#7f9a8a' : '#eef8f4'; fitText(qText(q), L.x + 52, y + 21, 430, 15, 12, true);
    // 진행 막대
    const bx = L.x + 52, bw = 300, by = y + 32; rr(bx, by, bw, 7, 3, 'rgba(255,255,255,.08)'); if (q.got) rr(bx, by, bw * q.got / q.need, 7, 3, q.done ? '#3f8f5a' : ok ? '#ffd24a' : '#5fb8d8');
    ctx.font = `bold 12px ${FONT}`; ctx.fillStyle = '#b8ccd4'; ctx.fillText(`${q.got}/${q.need}`, bx + bw + 10, by + 8);
    const r = qReward(s); ctx.textAlign = 'right';
    if (q.done) { ctx.fillStyle = '#6fbf8a'; ctx.font = `bold 13px ${FONT}`; ctx.fillText('받았어요', L.x + L.w - 24, y + 30); }
    else { ctx.font = `12px ${FONT}`; ctx.fillStyle = '#ffd88a'; ctx.fillText(`+${r.gold.toLocaleString()} G · 정수 ${r.ess}`, L.x + L.w - 24, y + 21);
      if (ok) { ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = Math.sin(t * 5) > -.4 ? '#ffe27a' : '#c8a850'; ctx.fillText('Enter 받기', L.x + L.w - 24, y + 41); } }
  });
  // 오늘의 던전
  const P = dailyPlan(s), sd = s.daily.day === todayKey() ? s.daily : { best: 0, rank: '', first: 0 }, y = L.dY, on = QST.i === 3;
  ctx.textAlign = 'left'; ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = '#9fd8e8'; ctx.fillText('오늘의 던전 (어느 캐릭터든 그날 지도 · 규칙이 같아요)', L.x + 22, y - 8);
  rr(L.x + 8, y, rw, L.dH, 10, on ? 'rgba(30,40,70,.96)' : 'rgba(14,16,30,.92)');
  if (on) { ctx.strokeStyle = '#a8b8ff'; ctx.lineWidth = 2; ctx.strokeRect(L.x + 9, y + 1, rw - 2, L.dH - 2); }
  ctx.textAlign = 'left'; ctx.fillStyle = '#f2f4ff'; fitText(`${P.dg.name} ${DIFFS[P.diff].name}`, L.x + 26, y + 26, 300, 17, 13, true);
  let cx = L.x + 26; ctx.font = `bold 12px ${FONT}`;
  for (const rk of P.rules) { const R = DRULES[rk], tw = ctx.measureText(R.n).width + 18; rr(cx, y + 38, tw, 20, 9, 'rgba(255,255,255,.08)'); ctx.fillStyle = R.c; ctx.fillText(R.n, cx + 9, y + 52); cx += tw + 6; }
  ctx.font = `11px ${FONT}`; ctx.fillStyle = '#9aa6c8'; fitText(P.rules.map(rk => DRULES[rk].d).join(' · '), cx + 6, y + 52, L.x + L.w - 190 - cx, 11, 10);
  ctx.font = `12px ${FONT}`; ctx.fillStyle = '#c8d4ff';
  fitText(sd.best ? `오늘 최고 ${sd.best.toLocaleString()}점 (${sd.rank})${sd.first ? '' : ''}` : '아직 기록이 없어요', L.x + 26, y + 80, 300, 13, 11, true);
  ctx.fillStyle = sd.first ? '#6f7a96' : '#9fe8ff'; fitText(sd.first ? '오늘 첫 클리어 보상 받음' : '하루 첫 클리어 정수 +15', L.x + 340, y + 80, 260, 12, 10);
  ctx.textAlign = 'right'; ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = on && Math.sin(t * 5) > -.4 ? '#ffe27a' : '#dfe6ff'; ctx.fillText('Enter 도전', L.x + L.w - 26, y + 56);
  qHelp('↑↓ 고르기  ·  Enter 받기 / 도전  ·  A 오늘  S 이야기  D 문제  ·  ←→ 다른 탭  ·  X 나가기');
}
function drawQuestStory(t) {
  const L = QL, s = slot(), seen = STORY_KEYS.filter(k => s.sto.includes(k)).length;
  ctx.textAlign = 'right'; ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#ffe7a0'; ctx.fillText(`${chapOf(STORY_KEYS[QST.si])}   ${seen} / ${STORY_KEYS.length}`, L.x + L.w - 24, L.tabY + 20);
  const o = storyOff(QST, Q_SROWS); storyBar(L.x + L.w - 6, L.sY, Q_SROWS * L.sH - 3, o, Q_SROWS);
  STORY_KEYS.forEach((k, i) => {
    if (i < o || i >= o + Q_SROWS) return; const y = L.sY + (i - o) * L.sH, h = L.sH - 3, on = QST.si === i, ok = s.sto.includes(k);
    rr(L.x + 8, y, L.w - 16, h, 6, on ? 'rgba(26,50,60,.96)' : 'rgba(12,18,22,.9)');
    if (on) { ctx.strokeStyle = '#7fe0ff'; ctx.lineWidth = 2; ctx.strokeRect(L.x + 9, y + 1, L.w - 18, h - 2); }
    const ix = L.x + 26, iy = y + h / 2; rr(ix - 7, iy - 7, 14, 14, 3, ok ? '#3fbf6a' : 'rgba(255,255,255,.1)');
    ctx.textAlign = 'left'; ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = ok ? (k === 'ending' || k === 'spire_truth' ? '#ffd24a' : '#eef8f4') : '#5f6a70';
    fitText(ok ? storyTitle(k) : '???', L.x + 44, y + 16, 400, 13, 11, true);
  });
  const y = L.sY + Q_SROWS * L.sH + 4;
  ctx.textAlign = 'left'; ctx.font = `bold 14px ${FONT}`; ctx.fillStyle = '#c8a8ff'; fitText(s.sto.includes('home') ? '3장 「되돌리기」 — 기억의 균열은 준비 중이에요' : '던전에 처음 들어갈 때와 처음 깰 때 이야기가 이어져요', L.x + 26, y + 16, 700, 14, 12, true);
  qHelp('↑↓ 고르기  ·  Enter 다시 보기  ·  A 오늘  S 이야기  D 문제  ·  ←→ 다른 탭  ·  X 나가기');
}
