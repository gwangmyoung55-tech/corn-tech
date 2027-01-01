// 던전 브레이커 — 저장 · 성장 · 캐릭터 고르기 · 주인공 그림 고르기
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요.
/* ───────── 저장 · 성장 (캐릭터마다 따로) ───────── */
const SAVE_KEY = 'db_save_v2', OLD_KEY = 'db_save_v1', SLOT_MAX = 6;
const newSlot = () => ({ lv: 1, xp: 0, job: '', gold: 0, wpn: 0, arm: 0, sk: { A: 1, S: 1, D: 1, F: 1 }, pot: { hp: 2, mp: 1 }, clears: 0, best: '', dg: {}, eq: {}, bag: [], ess: 0, dye: {} });
// 캐릭터 칸: 직업(cls = 아렌 · 무진 · 세린 모습) 하나를 골라 이름을 붙이고, 칸마다 레벨 · 골드 · 장비를 따로 키워요
let SAVE = { v: 2, slots: [], cur: -1, tut: 0 };
const int = (v, a, b) => clamp(Math.floor(+v || 0), a, b);
const NAME_MAX = 8;
const cleanName = n => String(n || '').replace(/[^0-9A-Za-z가-힣ㄱ-ㅎㅏ-ㅣ ]/g, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
// 운영자 캐릭터(op.js): 저장 전체가 함께 쓰는 것은 복사본으로 놀고, 저장에는 늘 진짜 것(OP_REAL)을 넣어요
const OP_SHARED = ['book', 'bstar', 'ach', 'stats', 'daily', 'store', 'mbd', 'dyes', 'decos', 'pets'];
let OP_REAL = null;
const isOp = (s = slot()) => !!(s && s.op);
const recSlots = () => SAVE.slots.filter(s => !s.op);   // 업적을 셀 때 보는 캐릭터
function opSync() {   // 지금 캐릭터에 맞춰 바꿔 끼우기 (writeSave가 불러요)
  if (isOp() === !!OP_REAL) return;
  if (OP_REAL) { Object.assign(SAVE, OP_REAL); OP_REAL = null; return; }
  OP_REAL = {}; for (const k of OP_SHARED) { OP_REAL[k] = SAVE[k]; SAVE[k] = JSON.parse(JSON.stringify(SAVE[k])); }
}
const saveOut = () => OP_REAL ? { ...SAVE, ...OP_REAL } : SAVE;   // 저장 · 내보내기에 넣을 모양
function cleanSlot(o, cls) {
  const id = cls, c = Object.assign(newSlot(), o || {});
  if (c.op) c.op = true; else delete c.op;   // 운영자 캐릭터 표시 (op.js)
  c.cls = id; c.name = cleanName(c.name) || CHARS[id].name;
  c.sk = Object.assign(newSlot().sk, c.sk); c.pot = Object.assign(newSlot().pot, c.pot);
  c.gold = int(c.gold, 0, 1e9); c.wpn = int(c.wpn, 0, 10); c.arm = int(c.arm, 0, 10); c.clears = int(c.clears, 0, 1e6); c.ess = int(c.ess, 0, 1e7); c.lv = int(c.lv, 1, LV_MAX); c.xp = int(c.xp, 0, 1e9); if (!jobOf(id, c.job)) c.job = '';
  for (const k of ['A', 'S', 'D', 'F']) c.sk[k] = int(c.sk[k], 1, 5);
  // 스킬은 기술별 레벨 · 조각 (예전 키별 레벨 sk는 처음 스킬 4개로 옮겨요) · 칸마다 끼운 기술 · 뽑기 천장
  const keys = CHARS[id].keys, mv = CHARS[id].moves, src = o && o.skl, skl = {};
  for (const k of SKEYS) { const q = src && src[keys[k]]; skl[keys[k]] = { lv: int(q ? q.lv : c.sk[k], 1, 5), pc: int(q && q.pc, 0, 99) }; }
  if (src) for (const m in src) if (!skl[m] && mv[m] && mv[m].skill && !mv[m].airSk && src[m]) skl[m] = { lv: int(src[m].lv, 1, 5), pc: int(src[m].pc, 0, 99) };
  c.skl = skl;
  const L = {}, used = new Set(); for (const k of SKEYS) { const m = c.load && c.load[k]; if (skl[m] && !used.has(m)) { L[k] = m; used.add(m); } }
  c.load = Object.keys(L).length === 4 ? L : { ...keys };
  c.pity = int(c.pity, 0, 1e4); c.pityL = int(c.pityL, 0, 1e5);
  for (const k of ['hp', 'mp']) c.pot[k] = int(c.pot[k], 0, 5);
  if (!RANKS.includes(c.best)) c.best = '';
  // 던전 · 난이도마다 { 클리어 횟수, 최고 랭크 } — 예전 저장은 고블린 숲 보통으로 옮긴다
  const dg = {};
  for (const D of DUNGEONS) { dg[D.id] = {}; for (const f of DIFFS) { const q = (c.dg && c.dg[D.id] && c.dg[D.id][f.id]) || {}; dg[D.id][f.id] = { c: int(q.c, 0, 1e6), best: RANKS.includes(q.best) ? q.best : '' }; } }
  if (!o || !o.dg) { if (c.clears || c.best) dg.forest.n = { c: c.clears, best: c.best }; }
  c.dg = dg;
  c.tower = int(c.tower, 0, 999);
  c.rsh = int(c.rsh, 0, 1e6);   // 균열 조각 (2장-2b)
  const sc = {}; for (const k of ['atk', 'def', 'gain']) if (c.scr && c.scr[k]) sc[k] = true; c.scr = sc;   // 사 둔 출정 주문서   // 도전의 탑 최고 층
  // 예전 대장간(무기 · 갑옷 전체 강화)에 쓴 골드는 돌려줘요 — 이제는 낀 장비 하나하나를 강화해요
  if (c.wpn > 0 || c.arm > 0) { let g = 0; for (const k of ['wpn', 'arm']) for (let i = 0; i < c[k]; i++) g += gearCost(i, k); c.gold += g; c.refund = (c.refund || 0) + g; c.wpn = c.arm = 0; }
  // 장비: 낀 것 7칸 + 가방 (칸 수를 먼저 정리해야 산 칸의 장비가 안 잘려요)
  c.bagN = cleanBagN(c.bagN);
  const eq = {}; for (const k of GSLOTS) { const it = cleanGear(c.eq && c.eq[k], id); if (it && it.s === k) eq[k] = it; }
  c.eq = eq; c.bag = (Array.isArray(c.bag) ? c.bag : []).map(it => cleanGear(it, id)).filter(Boolean).slice(0, c.bagN);
  c.box = cleanBox(c.box);   // 전리품 상자 (box.js)
  // 달고 있는 칭호(업적 id) · 본 이야기 장면 (records.js)
  c.title = typeof c.title === 'string' && ACH.some(a => a.id === c.title && a.title) ? c.title : '';
  const sto = Array.isArray(c.sto) ? c.sto : []; c.sto = STORY_KEYS.filter(k => sto.includes(k));
  c.mem = cleanMem(c.mem);   // 기억 조각: 곳마다 최고 랭크 (memory.js)
  c.void = cleanVoid(c.void);   // 공허의 틈: 깬 횟수 · 최고 랭크 · 아직 못 본 엔딩 (void.js)
  c.vil = cleanVil(c.vil);   // 마을 주민마다 마지막으로 들은 때 (folk.js)
  c.deco = cleanDeco(c.deco);   // 등 장식 · 이름표 (deco.js)
  c.pet = cleanPet(c.pet);   // 펫 (pet.js)
  c.dye = cleanDye(c.dye);   // 고른 색 (dye.js)
  c.daily = cleanDailySlot(c.daily);   // 오늘의 던전 최고 점수 (quest.js)
  return c;
}
// 기록(저장 전체가 함께): 도감 · 도감 별 · 업적 · 셈. 모르는 id · 틀린 값은 버려요
function normRec(o) {
  const ob = v => v && typeof v === 'object' ? v : {};
  o = ob(o); const b = ob(o.book), bs = ob(o.bstar), a = ob(o.ach), st = ob(o.stats), book = {}, bstar = {}, ach = {}, stats = {};
  for (const t of BOOK_IDS) { const n = int(b[t], 0, 1e9), k = int(bs[t], 0, 3); if (n) book[t] = n; if (k) bstar[t] = k; }
  for (const q of ACH) if (a[q.id]) ach[q.id] = 1;
  for (const k of ACH_STATS) stats[k] = int(st[k], 0, 1e9);
  return { book, bstar, ach, stats };
}
// 경매장(auction.js): pend = 서버에 맡기는 중인 것 하나 · got = 받았지만 아직 알리지 못한 것
function newAuc() { return { pend: null, got: [] }; }
function cleanAuc(o) {
  const a = newAuc(); if (!o || typeof o !== 'object') return a;
  if (Array.isArray(o.got)) a.got = o.got.filter(x => typeof x === 'string').slice(-200);
  const p = o.pend; if (p && typeof p === 'object' && typeof p.id === 'string' && p.body && typeof p.body === 'object') {
    const it = p.item && CHARS[p.item.ch] ? cleanGear(p.item, p.item.ch) : null;
    a.pend = { id: p.id, pid: String(p.pid || ''), body: p.body, who: String(p.who || ''), gold: int(p.gold, 0, 1e9), item: it, no: !!p.no };
  }
  return a;
}
// 결투장(duelui.js): win = 친구를 이긴 수 · live = 실시간 결투를 이긴 수 · pend = 서버에 아직 못 보낸 결과들 (먼저 생긴 것부터)
function cleanDuel(o) {
  const d = { win: 0, live: 0, pend: [] }; if (!o || typeof o !== 'object') return d; d.win = int(o.win, 0, 1e6); d.live = int(o.live, 0, 1e6);
  for (const p of Array.isArray(o.pend) ? o.pend.slice(-50) : []) if (p && typeof p === 'object' && typeof p.id === 'string' && typeof p.foe === 'string' && ['win', 'loss', 'draw'].includes(p.res)) d.pend.push({ id: p.id, pid: String(p.pid || ''), foe: p.foe, res: p.res });
  return d;
}
// 저장 모양 정리: 칸 거르기 · 자르기 · cleanSlot · cur 맞추기. 저장 모양이 아니면 null (백업 가져오기도 이걸 써요)
function normSave(o) {
  if (!o || typeof o !== 'object' || !Array.isArray(o.slots)) return null;
  const n = { v: 2, slots: o.slots.filter(x => x && typeof x === 'object' && CHARS[x.cls]).slice(0, SLOT_MAX).map(x => cleanSlot(x, x.cls)), cur: int(o.cur, -1, SLOT_MAX - 1), tut: o.tut ? 1 : 0 };
  if (n.cur >= n.slots.length) n.cur = n.slots.length - 1;
  if (n.cur < 0 && n.slots.length) n.cur = 0;
  return Object.assign(n, normRec(o), { daily: normDaily(o.daily), store: cleanStore(o.store), mbd: normMbd(o.mbd), auc: cleanAuc(o.auc), duel: cleanDuel(o.duel), dyes: cleanDyes(o.dyes), decos: cleanDecos(o.decos), pets: cleanPets(o.pets) });
}
function loadSave() {
  let o = null; try { o = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) {}
  const ns = normSave(o);
  OP_REAL = null; if (ns) SAVE = ns;
  else { // 예전 저장(캐릭터 3명 따로)에서 키운 적 있는 캐릭터만 칸으로 옮겨요
    let old = null; try { old = JSON.parse(localStorage.getItem(OLD_KEY) || 'null'); } catch (e) {}
    SAVE = { v: 2, slots: [], cur: -1, tut: 0, ...normRec({}), daily: normDaily({}), store: newStore(), mbd: normMbd({}), auc: newAuc(), duel: cleanDuel(null), dyes: {}, decos: {}, pets: {} };
    if (old && typeof old.chars === 'object') for (const id of ORDER) {
      const q = old.chars[id]; if (!q) continue;
      const used = q.lv > 1 || q.xp > 0 || q.gold > 0 || q.clears > 0 || q.job || (q.bag && q.bag.length) || (q.eq && Object.keys(q.eq).length) || q.wpn > 0 || q.arm > 0;
      if (used) SAVE.slots.push(cleanSlot({ ...q, name: CHARS[id].name }, id));
    }
    let last = ''; try { last = localStorage.getItem('db_char') || ''; } catch (e) {}
    SAVE.cur = Math.max(0, SAVE.slots.findIndex(x => x.cls === last));
  }
  // 시험용: 빈 저장에 db_test_seed가 있으면 아렌 · 무진 · 세린 칸을 만들어 둬요 (tools/test)
  let seed = null; try { seed = localStorage.getItem('db_test_seed'); } catch (e) {}
  if (seed && !SAVE.slots.length) { SAVE.slots = ORDER.map(id => cleanSlot({ name: CHARS[id].name, sto: STORY_KEYS }, id)); SAVE.tut = 1; } // 시험이 조작 안내 · 이야기 창에 막히지 않게
  if (SAVE.cur >= SAVE.slots.length) SAVE.cur = SAVE.slots.length - 1;
  if (SAVE.cur < 0 && SAVE.slots.length) SAVE.cur = 0;
  opSync();
}
function writeSave() { if (typeof DEMO !== 'undefined' && DEMO) return; opSync(); if (typeof AUC_STOP !== 'undefined' && AUC_STOP) return; try { localStorage.setItem(SAVE_KEY, JSON.stringify(saveOut())); } catch (e) {} }
const RANKS = ['D', 'C', 'B', 'A', 'S', 'SS', 'SSS'];
const slot = () => SAVE.slots[SAVE.cur];
const heroName = () => shownName(slot()) || (CH && CH.name) || '';   // 이름을 빼앗긴 동안만 ??? (void.js)
const gearCost = (n, k) => Math.round((k === 'arm' ? 70 : 80) * Math.pow(1.45, n) / 10) * 10;   // +n → +n+1
const POT = { hp: { name: '체력 물약', price: 60, max: 5, key: 'Q', heal: .45 }, mp: { name: '마력 물약', price: 50, max: 5, key: 'W', heal: .6 } };
// 대장간 강화 × 장비 능력치
// 캐릭터 레벨: 오를 때마다 공격력 +1% · 최대 HP +1.5%
const xpNeed = lv => Math.round(100 * Math.pow(lv, 1.25) / 10) * 10;   // Lv → Lv+1
const lvAtk = (lv = slot().lv) => 1 + .01 * (lv - 1), lvHp = (lv = slot().lv) => 1 + .015 * (lv - 1);
// 대장간 강화(낀 장비마다 · ENS) × 장비 능력치 × 레벨
const atkMul = () => (1 + ENS().atk / 100) * (1 + GS().atk / 100) * lvAtk();
const hpMul = () => (1 + ENS().hp / 100) * (1 + GS().hp / 100) * lvHp(), defMul = () => (1 - ENS().red / 100) * (1 - GS().def / 100);
const SKEYS = ['A', 'S', 'D', 'F'];
const skLv = id => { const q = slot() && slot().skl && slot().skl[id]; return q ? q.lv : 1; };
const origKey = (c, id) => SKEYS.find(K => c.keys[K] === id);   // 처음 스킬이면 원래 키 (특성이 열리는 레벨)
const skDmg = k => 1 + .15 * (skLv(SK[k]) - 1), skCd = k => 1 - .06 * (skLv(SK[k]) - 1);
const dgRec = (sl, dg, f) => sl.dg[dg][f];
// 열려 있나: 던전은 앞 던전을 아무 난이도로 깨면, 어려움은 그 던전 보통을, 지옥은 어려움을 깨면 열린다
function lockReason(sl, D, fi) {
  if (isOp(sl)) return DIFFS[fi] && DIFFS[fi].rift && !RIFT_OPEN.includes(D.id) ? `${D.name} 균열은 준비 중이에요` : '';   // 운영자는 모두 열려 있어요
  if (D.need && !DIFFS.some(f => dgRec(sl, D.need, f.id).c > 0)) return `${DUNGEONS.find(x => x.id === D.need).name}을(를) 먼저 깨야 해요`;
  if (DIFFS[fi] && DIFFS[fi].rift) {   // 균열: 숲은 Lv40 + 용암 지옥, 나머지는 앞 던전 균열 (열린 것만)
    if (!RIFT_OPEN.includes(D.id)) return `${D.name} 균열은 준비 중이에요`;
    const i = DUNGEONS.indexOf(D);
    if (i === 0) return sl.lv < RIFT_LV || !dgRec(sl, 'lava', 'x').c ? `Lv${RIFT_LV} + 용암 심연 지옥을 깨야 해요` : '';
    return dgRec(sl, DUNGEONS[i - 1].id, DIFFS[fi].id).c ? '' : `${DUNGEONS[i - 1].name} 균열을 먼저 깨야 해요`;
  }
  if (fi > 0 && !dgRec(sl, D.id, DIFFS[fi - 1].id).c) return `${D.name} ${DIFFS[fi - 1].name}을(를) 먼저 깨야 해요`;
  return '';
}
const keyOf = name => SKEYS.find(k => SK[k] === name);
loadSave();
let sel = Math.max(0, SAVE.cur);   // 캐릭터 고르기 화면에서 커서가 있는 칸
const BASE_P = { ...CFG.player };
// 지금 캐릭터의 스킬 레벨에 맞춰 기술 표를 다시 만든다 (마을에서 강화한 뒤에도 부른다)
function refreshMoves() { MOVES = movesAt(CH, skLv, slot().lv, curJob()); }
function applyChar(id) { CH = CHARS[id]; const s = slot(); SK = { ...(s && s.cls === id && s.load ? s.load : CH.keys) }; refreshMoves(); Object.assign(CFG.player, BASE_P, CH.stats); }
// 스킬 칸 끼우기 (마을 수련장): 가진 기술만, 다른 칸에 있으면 두 칸을 서로 바꿔요
function setLoad(key, id) {
  const s = slot(); if (!s || !SKEYS.includes(key) || !s.skl[id]) return false;
  const other = SKEYS.find(k => s.load[k] === id); if (other) s.load[other] = s.load[key];
  s.load[key] = id; SK = { ...s.load }; refreshMoves(); writeSave(); return true;
}
// 칸 하나를 골라 그 캐릭터로 놀아요
function useSlot(i) { if (!SAVE.slots[i]) return false; SAVE.cur = sel = i; applyChar(SAVE.slots[i].cls); writeSave(); return true; }
// 직업 이름으로 고르기 (시험 · 예전 코드용): 지금 칸이 그 직업이면 그대로, 아니면 그 직업 칸을 찾고, 없으면 새로 만들어요
function useChar(id) {
  if (!(slot() && slot().cls === id)) { let i = SAVE.slots.findIndex(x => x.cls === id); if (i < 0 && SAVE.slots.length < SLOT_MAX) { SAVE.slots.push(cleanSlot({ name: CHARS[id].name }, id)); i = SAVE.slots.length - 1; } if (i < 0) return; SAVE.cur = sel = i; }
  applyChar(id);
}
function makeSlot(name, cls, op) {
  name = cleanName(name);
  if (!name) return '이름을 적어 주세요';
  if (SAVE.slots.length >= SLOT_MAX) return `캐릭터는 ${SLOT_MAX}명까지 만들 수 있어요`;
  if (SAVE.slots.some(x => x.name === name)) return '같은 이름의 캐릭터가 이미 있어요';
  SAVE.slots.push(cleanSlot(op ? { name, op: true } : { name }, cls)); useSlot(SAVE.slots.length - 1); return '';
}
function deleteSlot(i) {
  if (!SAVE.slots[i]) return; SAVE.slots.splice(i, 1);
  SAVE.cur = Math.min(SAVE.cur >= i ? SAVE.cur - 1 : SAVE.cur, SAVE.slots.length - 1); if (SAVE.cur < 0 && SAVE.slots.length) SAVE.cur = 0;
  sel = clamp(i, 0, Math.max(0, SAVE.slots.length)); writeSave();
}
// 지금 상태에 맞는 그림 한 장 고르기 → [동작, 칸, 뒤집기]
const loopF = (row, fps, t) => [row, Math.floor(t * fps) % CH.rows[row].length];
const seqF = (row, k) => { const n = CH.rows[row].length; return [row, clamp(Math.floor(k * n), 0, n - 1)]; };
function heroFrame(p, t) {
  if (p.lf) return p.lf;   // 실시간 결투의 상대 (live_fx.js)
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
      const m = MOVES[awkOf().move], at = G.awk ? G.awk.t : 0, A = CH.rows.awk, pz = awkPoseFrame(at);
      if (pz) return pz;   // 갈래: 갈래 각성 그림이 없으면 갈래 스킬 그림 (awk.js)
      if (A) { const n = A.length, sq = awkOf().seq; if (sq) { let f = 0; for (const [tt, ff] of sq) if (at >= tt) f = ff; return ['awk', Math.min(f, n - 1)]; } if (at < AWK_CUT) return ['awk', 0]; if (at >= AWK[CH.id].fin) return ['awk', n - 1]; return ['awk', 1 + Math.floor((at - AWK_CUT) * 14) % (n - 2)]; }
      if (at < AWK_CUT) return m.frames[0];
      return m.frames[Math.floor((at - AWK_CUT) * m.fps) % m.frames.length];
    }
  }
  return ['idle', 0];
}
// 그림 한 장을 발 위치(x, y: 게임 좌표)에 그린다. 그림자는 게임이 따로 깐다.
function drawHeroSprite(id, f, x, y, face, alpha, white, ghosts, ice, k = 1, dye = null) {   // k: 그림 배율 (균열 몬스터 ×1.12) · dye: 내 캐릭터 색 (dyeOf(slot()), 안 주면 원래 색)
  const [fx, fy, w, h, ax, ay] = SHEETS[id][f[0]][f[1]], img = white && WHITES[id] ? WHITES[id] : MEM_IM || IMGS[id];   // MEM_IM: 기억 속 그림자 색 (memory.js)
  const dc = dye && img === IMGS[id] ? dyeCell(id, f[0], f[1], dye) : null;
  const px = Math.round(x * SC) + SHX, py = Math.round(y * SC) + SHY;
  wctx.save(); wctx.setTransform(1, 0, 0, 1, 0, 0); wctx.imageSmoothingEnabled = false;
  const one = (dx, a, im = dc || img) => {
    const sx = im === dc ? 0 : fx, sy = im === dc ? 0 : fy;
    wctx.globalAlpha = alpha * a;
    if (face > 0) wctx.drawImage(im, sx, sy, w, h, px + dx - ax * k, py - ay * k, w * k, h * k);
    else { wctx.save(); wctx.translate(px + dx, py); wctx.scale(-1, 1); wctx.drawImage(im, sx, sy, w, h, -ax * k, -ay * k, w * k, h * k); wctx.restore(); }
  };
  if (ghosts) for (const g of ghosts) one(Math.round(g.dx * SC), g.a);
  one(0, 1);
  if (ice > 0 && ICES[id]) one(0, ice, ICES[id]); // 냉기: 얼음빛이 덮인다
  wctx.restore();
}

