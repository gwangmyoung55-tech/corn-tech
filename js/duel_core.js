// 던전 브레이커 — 결투장 규칙: 분신 자료 만들기 · 정리, 능력치 절반 반영, 판 · 경기 판정 (화면 · G는 안 써요)
// 모든 파일은 같은 전역 공간을 써요. (save.js 다음. 싸움은 duel.js, 창은 duelui.js)
/* ───────── 숫자 ───────── */
// T 한 판 시간 · need 이길 판 수 · max 가장 많은 판 · tie 비긴 것으로 보는 체력 비율 차이 · hpK 체력 배수 · dmgK 피해 배수(양쪽) · awkCap 각성기가 깎는 최대 비율 · lockT 연속으로 맞는 최대 시간 · burst 1초 동안 깎이는 최대 비율(각성기 빼고)
const DUEL = { T: 60, need: 2, max: 5, tie: .01, hpK: 2.7, dmgK: 1, awkCap: .35, lockT: 2, burst: .2 };
/* ───────── 분신 자료: 이름 · 골드 · 가방 · 장비 번호는 안 넣어요 ───────── */
const DUEL_GK = ['s', 'r', 'lv', 'b', 'o', 'n', 'en', 'u', 'set', 'm', 'brk'];
function duelSnap(sl) {
  const eq = {}, skl = {}; for (const k of GSLOTS) { const it = sl.eq && sl.eq[k]; if (!it) continue; const g = eq[k] = {}; for (const q of DUEL_GK) if (it[q] !== undefined && it[q] !== null) g[q] = it[q]; }
  for (const id in sl.skl) skl[id] = sl.skl[id].lv;
  return { v: 1, cls: sl.cls, job: sl.job || '', lv: sl.lv, eq, load: { ...sl.load }, skl, dye: { ...sl.dye } };
}
// 받은 자료 정리: 저장을 정리하는 cleanSlot에 맡기고, 모르는 모양이면 null
function duelClean(o) {
  if (!o || typeof o !== 'object' || o.v !== 1 || !ORDER.includes(o.cls)) return null;
  try {
    const skl = {}, src = o.skl && typeof o.skl === 'object' ? o.skl : {}; for (const id in src) skl[id] = { lv: src[id], pc: 0 };
    return duelSnap(cleanSlot({ lv: o.lv, job: o.job, eq: o.eq, load: o.load, skl, dye: o.dye }, o.cls));
  } catch (e) { return null; }
}
/* ───────── 능력치 ───────── */
const duelEff = x => 1 + (x - 1) / 2;   // 배수 차이는 절반만
// 레벨 · 강화 · 장비를 합친 배수를 절반으로. 지금 캐릭터(CH · MOVES · SAVE)는 안 건드려요
// norm: 스킬 레벨 · 치명타 · 스킬/평타 피해 옵션도 절반만 반영되게 맞추는 배수 · out: 다 합친 공격 (duelHpK가 체력을 맞출 때 써요)
function duelStats(f) {
  const c = CHARS[f.cls], gs = gearStats(f), en = enSum(f), moves = movesAt(c, id => f.skl[id] || 1, f.lv, f.job);
  const L = Object.values(f.load).filter(id => moves[id]), lv = L.reduce((a, id) => a + (f.skl[id] || 1), 0) / (L.length || 1), crit = CRIT0 + gs.crit + en.crit + (f.job === 'bow' ? 10 : 0), critD = CRITD0 + gs.critD + en.critD;
  const ex = ((1 + .15 * (lv - 1)) * (1 + gs.skill / 100) + 1 + gs.basic / 100) / 2 * (1 + Math.min(100, crit) / 100 * critD / 100) / (1 + CRIT0 / 100 * CRITD0 / 100), atk = duelEff((1 + en.atk / 100) * (1 + gs.atk / 100) * lvAtk(f.lv));
  return {
    norm: duelEff(ex) / ex, out: atk * duelEff(ex),
    atk, hp: duelEff((1 + en.hp / 100) * (1 + gs.hp / 100) * lvHp(f.lv)), def: duelEff((1 - en.red / 100) * (1 - gs.def / 100)),
    crit, critD, gs, en, moves, sk: { ...f.load },
  };
}
// 두 사람 체력에 똑같이 곱하는 배수: 장비가 좋아져도 판 길이가 비슷하게 (누가 유리한지는 안 바뀌어요)
const duelHpK = (a, b) => DUEL.hpK * Math.max(1, Math.sqrt(a.out * b.def / b.hp * (b.out * a.def / a.hp)));
/* ───────── 판정 ───────── */
// a · b: 남은 체력 비율 (나 · 상대)
const duelRound = (a, b) => Math.abs(a - b) <= DUEL.tie ? 'draw' : a > b ? 'me' : 'foe';
// L: 지난 판 결과들 → 끝났으면 누가 이겼나, 아니면 ''
function duelMatch(L) {
  const n = k => L.filter(x => x === k).length, a = n('me'), b = n('foe');
  if (a >= DUEL.need) return 'me'; if (b >= DUEL.need) return 'foe';
  return L.length < DUEL.max ? '' : a > b ? 'me' : b > a ? 'foe' : 'draw';
}
/* ───────── 연습 분신: 서버 없이도 싸울 수 있어요 ───────── */
const duelNpc = (cls, lv, job, sk) => duelClean({ v: 1, cls, lv, job, eq: {}, load: null, skl: Object.fromEntries(SKEYS.map(k => [CHARS[cls].keys[k], sk])), dye: {} });
const DUEL_NPC = [
  { id: 'npc_aren', nick: '아렌', f: duelNpc('aren', 10, '', 1) },
  { id: 'npc_mujin', nick: '무진', f: duelNpc('mujin', 20, JOBS.mujin[0].id, 2) },
  { id: 'npc_serin', nick: '세린', f: duelNpc('serin', 30, JOBS.serin[0].id, 3) },
];
