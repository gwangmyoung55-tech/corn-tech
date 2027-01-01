// 던전 브레이커 — 스킬 뽑기: 골드로 뽑고, 같은 스킬이 또 나오면 조각이 쌓여 레벨이 올라요 (10단계)
const GACHA = {
  price: 20000, price10: 180000,
  rates: [70, 25.5, 4, .5],                          // 일반 · 희귀 · 영웅 · 전설 (%)
  pity: 50, pityL: 200,                              // 영웅 이상 없이 49번 → 50번째 확정 · 전설 없이 199번 → 200번째 확정
  pieces: [[1, 2, 3, 4], [1, 2, 3, 4], [1, 2, 2, 3], [1, 1, 2, 2]],   // Lv n → n+1에 필요한 조각
  ess: [5, 10, 25, 60],                              // Lv5 스킬이 또 나오면 정수
};
const SK_RAR = [0, 1, 2, 3].map(i => ({ n: RARITY[i].name, col: RARITY[i].col }));   // 장비 등급 이름 · 색과 같게
const skRar = (c, id) => (c.moves[id] && c.moves[id].rar) || 0;
// 뽑기 목록: 처음 4스킬(일반) + 등급(rar)이 적힌 새 스킬. 공중 스킬 · 안 쓰는 옛 기술은 빼요
const skPool = c => Object.keys(c.moves).filter(id => { const m = c.moves[id]; return m.skill && !m.airSk && m.gacha !== false && (m.rar !== undefined || origKey(c, id)); }).map(id => ({ id, r: skRar(c, id) }));
// 확률 + 천장만으로 등급 굴리기
function tierRaw(sl) {
  if (sl.pityL >= GACHA.pityL - 1) return 3;
  const w = sl.pity >= GACHA.pity - 1 ? [0, 0, GACHA.rates[2], GACHA.rates[3]] : GACHA.rates;
  let x = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < 4; i++) { x -= w[i]; if (x < 0) return i; }
  return 0;
}
// 그 등급에 스킬이 없으면: 천장 확정이면 위 → 아래, 아니면 아래로
function rollTier(sl, pool = skPool(CH)) {
  const has = new Set(pool.map(q => q.r)), t = tierRaw(sl), sure = t >= 2 && (sl.pity >= GACHA.pity - 1 || sl.pityL >= GACHA.pityL - 1);
  if (has.has(t)) return t;
  if (sure) for (let u = t + 1; u <= 3; u++) if (has.has(u)) return u;
  for (let u = t - 1; u >= 0; u--) if (has.has(u)) return u;
  return 0;
}
// 스킬 하나 얻기: 처음이면 Lv1, 가진 것이면 조각 +1(차면 레벨 업), Lv5면 정수
function gainSkill(sl, id) {
  const r = skRar(CHARS[sl.cls], id), q = sl.skl[id];
  if (!q) { sl.skl[id] = { lv: 1, pc: 0 }; return { id, r, kind: 'new', lv: 1, ess: 0 }; }
  if (q.lv >= 5) { const e = GACHA.ess[r]; sl.ess += e; return { id, r, kind: 'ess', lv: 5, ess: e }; }
  q.pc++;
  if (q.pc >= GACHA.pieces[r][q.lv - 1]) { q.lv++; q.pc = 0; return { id, r, kind: 'up', lv: q.lv, ess: 0 }; }
  return { id, r, kind: 'pc', lv: q.lv, ess: 0 };
}
const skNeed = (c, id, lv) => GACHA.pieces[skRar(c, id)][lv - 1] || 0;
// n번 뽑기 (1 · 10). 골드가 모자라면 null (아무것도 안 바뀜)
function drawSkills(n) {
  const s = slot(), cost = n >= 10 ? GACHA.price10 : GACHA.price * n;
  if (!s || s.gold < cost) return null;
  s.gold -= cost;
  const pool = skPool(CH), out = [], hasHi = pool.some(q => q.r >= 2), hasL = pool.some(q => q.r === 3);
  for (let i = 0; i < n; i++) {
    let t = rollTier(s, pool);
    if (n >= 10 && i === n - 1 && t === 0 && !out.some(g => g.r >= 1) && pool.some(q => q.r === 1)) t = 1;   // 10연차: 희귀 이상 1개 보장
    const ids = pool.filter(q => q.r === t);
    const g = gainSkill(s, ids[Math.floor(Math.random() * ids.length)].id);
    // 천장은 그 등급 스킬이 목록에 있을 때만 쌓여요 (없으면 확정이 아래 등급으로 계속 떨어지니까)
    s.pity = g.r >= 2 || !hasHi ? 0 : s.pity + 1; s.pityL = g.r === 3 || !hasL ? 0 : s.pityL + 1;
    out.push(g);
  }
  refreshMoves(); writeSave(); recStat('draws', n); qEvent('draw', { n });
  return out;
}
