// 던전 브레이커 — 저장 · 성장 · 캐릭터 고르기 · 주인공 그림 고르기
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요.
/* ───────── 저장 · 성장 (캐릭터마다 따로) ───────── */
const SAVE_KEY = 'db_save_v1';
const newSlot = () => ({ lv: 1, xp: 0, job: '', gold: 0, wpn: 0, arm: 0, sk: { A: 1, S: 1, D: 1, F: 1 }, pot: { hp: 2, mp: 1 }, clears: 0, best: '', dg: {}, eq: {}, bag: [], ess: 0 });
let SAVE = { v: 1, chars: {} };
const int = (v, a, b) => clamp(Math.floor(+v || 0), a, b);
function loadSave() {
  try { const o = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (o && typeof o.chars === 'object') SAVE = o; } catch (e) {}
  for (const id of ORDER) {
    const d = newSlot(), c = Object.assign(d, SAVE.chars[id] || {});
    c.sk = Object.assign(newSlot().sk, c.sk); c.pot = Object.assign(newSlot().pot, c.pot);
    c.gold = int(c.gold, 0, 1e9); c.wpn = int(c.wpn, 0, 10); c.arm = int(c.arm, 0, 10); c.clears = int(c.clears, 0, 1e6); c.ess = int(c.ess, 0, 1e7); c.lv = int(c.lv, 1, LV_MAX); c.xp = int(c.xp, 0, 1e9); if (!jobOf(id, c.job)) c.job = '';
    for (const k of ['A', 'S', 'D', 'F']) c.sk[k] = int(c.sk[k], 1, 5);
    for (const k of ['hp', 'mp']) c.pot[k] = int(c.pot[k], 0, 5);
    if (!RANKS.includes(c.best)) c.best = '';
    // 던전 · 난이도마다 { 클리어 횟수, 최고 랭크 } — 예전 저장은 고블린 숲 보통으로 옮긴다
    const dg = {};
    for (const D of DUNGEONS) { dg[D.id] = {}; for (const f of DIFFS) { const o = (c.dg && c.dg[D.id] && c.dg[D.id][f.id]) || {}; dg[D.id][f.id] = { c: int(o.c, 0, 1e6), best: RANKS.includes(o.best) ? o.best : '' }; } }
    if (!c.dg && (c.clears || c.best)) dg.forest.n = { c: c.clears, best: c.best };
    c.dg = dg;
    // 장비: 낀 것 5칸 + 가방 24칸
    const eq = {}; for (const k of GSLOTS) { const it = cleanGear(c.eq && c.eq[k], id); if (it && it.s === k) eq[k] = it; }
    c.eq = eq; c.bag = (Array.isArray(c.bag) ? c.bag : []).map(it => cleanGear(it, id)).filter(Boolean).slice(0, BAG_MAX);
    SAVE.chars[id] = c;
  }
}
function writeSave() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); } catch (e) {} }
const RANKS = ['D', 'C', 'B', 'A', 'S', 'SS', 'SSS'];
const slot = () => SAVE.chars[CH.id];
const gearCost = (n, k) => Math.round((k === 'arm' ? 70 : 80) * Math.pow(1.45, n) / 10) * 10;   // +n → +n+1
const SK_COST = [0, 150, 300, 500, 800];                                                          // Lv n → n+1
const POT = { hp: { name: '체력 물약', price: 60, max: 5, key: 'Q', heal: .45 }, mp: { name: '마력 물약', price: 50, max: 5, key: 'W', heal: .6 } };
// 대장간 강화 × 장비 능력치
// 캐릭터 레벨: 오를 때마다 공격력 +1% · 최대 HP +1.5%
const xpNeed = lv => Math.round(100 * Math.pow(lv, 1.25) / 10) * 10;   // Lv → Lv+1
const lvAtk = (lv = slot().lv) => 1 + .01 * (lv - 1), lvHp = (lv = slot().lv) => 1 + .015 * (lv - 1);
const atkMul = () => (1 + .08 * slot().wpn) * (1 + GS().atk / 100) * lvAtk();
const hpMul = () => (1 + .05 * slot().arm) * (1 + GS().hp / 100) * lvHp(), defMul = () => (1 - .03 * slot().arm) * (1 - GS().def / 100);
const skDmg = k => 1 + .15 * (slot().sk[k] - 1), skCd = k => 1 - .06 * (slot().sk[k] - 1);
const dgRec = (sl, dg, f) => sl.dg[dg][f];
// 열려 있나: 던전은 앞 던전을 아무 난이도로 깨면, 어려움은 그 던전 보통을, 지옥은 어려움을 깨면 열린다
function lockReason(sl, D, fi) {
  if (D.need && !DIFFS.some(f => dgRec(sl, D.need, f.id).c > 0)) return `${DUNGEONS.find(x => x.id === D.need).name}을(를) 먼저 깨야 해요`;
  if (fi > 0 && !dgRec(sl, D.id, DIFFS[fi - 1].id).c) return `${D.name} ${DIFFS[fi - 1].name}을(를) 먼저 깨야 해요`;
  return '';
}
const keyOf = name => ['A', 'S', 'D', 'F'].find(k => SK[k] === name);
loadSave();
let sel = 0;
try { sel = Math.max(0, ORDER.indexOf(localStorage.getItem('db_char'))); } catch (e) {}
const BASE_P = { ...CFG.player };
// 지금 캐릭터의 스킬 레벨에 맞춰 기술 표를 다시 만든다 (마을에서 강화한 뒤에도 부른다)
function refreshMoves() { MOVES = movesAt(CH, k => slot().sk[k], slot().lv, curJob()); }
function useChar(id) {
  CH = CHARS[id]; SK = { ...CH.keys }; refreshMoves();
  Object.assign(CFG.player, BASE_P, CH.stats);
  try { localStorage.setItem('db_char', id); } catch (e) {}
}
// 지금 상태에 맞는 그림 한 장 고르기 → [동작, 칸, 뒤집기]
const loopF = (row, fps, t) => [row, Math.floor(t * fps) % CH.rows[row].length];
const seqF = (row, k) => { const n = CH.rows[row].length; return [row, clamp(Math.floor(k * n), 0, n - 1)]; };
function heroFrame(p, t) {
  switch (p.state) {
    case 'idle': return loopF('idle', 8, t);
    case 'walk': return p.running ? loopF('run', 14, t) : loopF('walk', 12, t);
    case 'jump': return ['jump', p.vz > 350 ? 1 : p.vz > 80 ? 2 : p.vz > -150 ? 3 : 4];
    case 'dodge': return seqF('backstep', p.st / .34);
    case 'hurt': return seqF('hit', p.st / Math.max(.1, p.stunT));
    case 'down': case 'dead': { const n = CH.rows.down.length; return p.z > 0 ? ['down', clamp(Math.floor(p.st / .12), 0, n - 3)] : ['down', n - 1]; }
    case 'getup': return seqF('getup', p.st / .4);
    case 'victory': return CH.rows.victory ? seqF('victory', p.st / .5) : loopF('idle', 8, t);
    case 'grab': { const g = GRAB[CH.id]; if (CH.rows.grab && g.seq) { let f = 0; for (const [tt, ff] of g.seq) if (p.st >= tt) f = ff; return ['grab', Math.min(f, CH.rows.grab.length - 1)]; } if (p.st < g.hold) return seqF('atk1', .3 + .3 * p.st / g.hold); return seqF(CH.rows[g.row] ? g.row : 'atk3', (p.st - g.hold) / (g.end - g.hold)); }
    case 'move': { const m = MOVES[p.move]; return m.frames[clamp(Math.floor(p.mt * m.fps), 0, m.frames.length - 1)]; }
    case 'awk': {
      const m = MOVES[awkOf().move], at = G.awk ? G.awk.t : 0, A = CH.rows.awk;
      if (A) { const n = A.length, sq = awkOf().seq; if (sq) { let f = 0; for (const [tt, ff] of sq) if (at >= tt) f = ff; return ['awk', Math.min(f, n - 1)]; } if (at < AWK_CUT) return ['awk', 0]; if (at >= AWK[CH.id].fin) return ['awk', n - 1]; return ['awk', 1 + Math.floor((at - AWK_CUT) * 14) % (n - 2)]; }
      if (at < AWK_CUT) return m.frames[0];
      return m.frames[Math.floor((at - AWK_CUT) * m.fps) % m.frames.length];
    }
  }
  return ['idle', 0];
}
// 그림 한 장을 발 위치(x, y: 게임 좌표)에 그린다. 그림자는 게임이 따로 깐다.
function drawHeroSprite(id, f, x, y, face, alpha, white, ghosts, ice) {
  const [sx, sy, w, h, ax, ay] = SHEETS[id][f[0]][f[1]], img = white && WHITES[id] ? WHITES[id] : IMGS[id];
  const px = Math.round(x * SC) + SHX, py = Math.round(y * SC) + SHY;
  wctx.save(); wctx.setTransform(1, 0, 0, 1, 0, 0); wctx.imageSmoothingEnabled = false;
  const one = (dx, a, im = img) => {
    wctx.globalAlpha = alpha * a;
    if (face > 0) wctx.drawImage(im, sx, sy, w, h, px + dx - ax, py - ay, w, h);
    else { wctx.save(); wctx.translate(px + dx, py); wctx.scale(-1, 1); wctx.drawImage(im, sx, sy, w, h, -ax, -ay, w, h); wctx.restore(); }
  };
  if (ghosts) for (const g of ghosts) one(Math.round(g.dx * SC), g.a);
  one(0, 1);
  if (ice > 0 && ICES[id]) one(0, ice, ICES[id]); // 냉기: 얼음빛이 덮인다
  wctx.restore();
}

