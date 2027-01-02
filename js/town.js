// 던전 브레이커 — 마을: 대장간 · 수련장 · 잡화점 · 던전 입구
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요.
/* ───────── 마을: 대장간 · 수련장 · 잡화점 · 던전 입구 ───────── */
const TOWN = { tab: 0, idx: 0, gc: 0, dg: 0, diff: 0, msg: '', msgT: 0, msgC: '#9fffe0', cheer: 0, hammer: 0 };
const TABS = [['대장간', '#ff9a4a'], ['수련장', '#9fd3ff'], ['잡화점', '#7fe08a'], ['던전', '#ff6a4a'], ['장비', '#ffd84a'], ['전직', '#ff9ad0'], ['기록', '#c8a8ff'], ['의뢰', '#7fe0ff']];
const DG_TAB = 3, GEAR_TAB = 4, JOB_TAB = 5, REC_TAB = 6, QUEST_TAB = 7, NT = TABS.length;
function goTown() {
  liveLeave();   // 실시간 결투였으면 상대에게 알리고 방에서 나와요
  bank(); const back = !!G, won = back && G.mode === 'clear' && !G.duel, du = back && G.duel ? G.mode : '';
  if (G && G.ending) { G.ending = false; startEnding(false); return; }   // 용암 심연을 처음 깼으면 엔딩부터 (story.js)
  scene = 'town'; paused = false; MBD.q = null; TOWN.msgT = 0; TOWN.cheer = 0; TOWN.rf = null; TOWN.towerAsk = null; TOWN.memAsk = null; TOWN.gres = null; trCancel();
  if (JOB_TRY) { JOB_TRY = ''; refreshMoves(); }
  if (G && G.result && G.result.job) townSay(`${G.result.job.name}(으)로 전직했어요!`, G.result.job.color);
  else if (slot() && slot().refund) { townSay(`대장간이 바뀌었어요! 예전 강화 비용 ${slot().refund.toLocaleString()} G를 돌려받았어요`, '#ffd84a'); delete slot().refund; writeSave(); }
  else if (G && G.result && G.mode === 'clear') townSay(`클리어 보상 ${(G.gold + G.result.bonus).toLocaleString()} G를 받았어요`, '#ffd84a');
  else if (G && G.gold) townSay(`주운 골드 ${G.gold.toLocaleString()} G를 챙겼어요`, '#ffd84a');
  G = null;
  qEnsure(); giftTry();   // 날짜가 바뀌었으면 새 의뢰 · 미룬 도장 선물 (quest.js)
  achCheck();   // 마을에 들어올 때도 업적을 살펴요 (레벨 · 전직 · 예전 기록)
  villageStart(VT.want || (back ? 'gate' : 'inn'), won); VT.want = '';   // 걷는 마을 (village.js)
  storyTown();   // 첨탑 뒤: 진실 → 돌아온 마을 (story.js)
  memTown();   // 못 본 기억 · 무진이 떠난 새벽 (memory.js)
  voidTown();   // 아직 못 본 엔딩 이어 보기 (ending.js)
  if (du) duBack(du === 'clear');   // 결투를 마치면 결투장 앞으로 (duelui.js)
}
function townSay(m, c) { TOWN.msg = m; TOWN.msgC = c || '#9fffe0'; TOWN.msgT = 2.6; }
function townItems() {
  const s = slot();
  if (TOWN.tab === 2) return ['hp', 'mp'].map(t => {
    const P = POT[t];
    return { name: `${P.key}  ${P.name}`, pot: t, lv: `${s.pot[t]} / ${P.max}`, max: s.pot[t] >= P.max, cost: P.price,
      desc: `던전에서 ${P.key} 키 · 최대 ${t === 'hp' ? 'HP' : 'MP'}의 ${Math.round(P.heal * 100)}% 회복`,
      buy() { s.pot[t]++; return `${P.name}을 샀어요`; } };
  }).concat(BOXES.map(b => ({ name: b.name, box: b, nameCol: b.col, lv: `Lv${boxLv(s)}`, lvCol: '#b9ccc3', cost: boxPrice(b, s),
      desc: `무작위 장비 1개 · ${b.d}`,
      buy() {
        const g = makeGear(boxLv(s), rollRarity(b.w), CH.id); bagPut(g); TOWN.boxPop = { g, t: 5 };
        return [`${b.name}에서 ${RARITY[g.r].name} ${gName(g)}!`, RARITY[g.r].col, 'box'];
      } })), SCROLLS.map(q => ({ name: q.name, scroll: q, nameCol: q.col, cost: scrollPrice(q, s), max: !!s.scr[q.id], right: s.scr[q.id] ? ['준비됨', '#9fffe0'] : null,
      desc: s.scr[q.id] ? `${q.d} — 다음에 들어갈 때 써요` : q.d,
      buy() { s.scr[q.id] = true; return `${q.name}을 샀어요 — 다음 판에 효과가 나요`; } })), bagCost(s) ? [{ name: `가방 +${BAG_STEP}칸`, bagRow: true, nameCol: '#ffd84a', lv: `${bagMax(s)}칸`, lvCol: '#b9ccc3', cost: bagCost(s), desc: `${heroName()}의 가방을 ${bagMax(s) + BAG_STEP}칸으로 늘려요 · ${BAG_TOP}칸까지` }] : [], riftShopRows(s));
  if (TOWN.tab !== DG_TAB) return [];   // 다른 탭은 저마다 따로 그려요
  return [...DUNGEONS.map((D, i) => {
    const lk = lockReason(s, D, TOWN.diff); return { name: D.name, dg: i, go: true, locked: !!lk, desc: lk };
  }), { name: '도전의 탑', tower: true, go: true, locked: !isOp(s) && !DIFFS.some(q => dgRec(s, 'forest', q.id).c > 0), lv: `최고 ${s.tower || 0}층`, lvCol: '#c89cff',
    desc: isOp(s) || DIFFS.some(q => dgRec(s, 'forest', q.id).c > 0) ? (s.tower ? `이어 오르기(${s.tower + 1}층부터) · 1층부터 · 5층마다 보스` : '끝없이 한 층씩 · 층마다 정수 · 5층마다 보스 · 난이도와 상관없어요') : '고블린 숲을 먼저 깨야 해요' },
  ...(memOpen(s) ? [{ name: '기억의 균열', memory: true, go: true, lv: `조각 ${memN(s)} / 5`, lvCol: '#c8a8ff', desc: `잊은 것을 찾아서 · 권장 Lv${MR.lv} · 난이도와 상관없어요` }] : []),
  ...(memVoid(s) ? [{ name: voidTrue(s) ? '공허의 틈 · 그날의 기억' : '공허의 틈', void: true, go: true, lv: s.void.best ? `최고 ${s.void.best}` : `권장 Lv${VR.lv}`, lvCol: '#b48aff', desc: voidTrue(s) ? `그날을 떠올리며 다시 싸워요 · 권장 Lv${VR.lv} · 무기 강화 +15` : s.void.c ? memN(s) < 5 ? `남은 기억 ${5 - memN(s)}개 — 다른 끝이 있을지도 몰라요` : '기억을 모두 모았어요 — 다른 끝이 기다리고 있어요' : `마지막 문이에요 · 권장 Lv${VR.lv} · 무기 강화 +15` }] : [])];
}
// 잡화점 균열 세트: 균열 숲이 열렸거나 조각이 있을 때만 (세트 · 칸 고르기는 shopui.js)
function riftShopRows(s) {
  if (lockReason(s, DUNGEONS[0], 3) && !(s.rsh > 0)) return [];
  const sk = GSLOTS[TOWN.rsSlot || 0], dg = riftShopDg(s), k = RSET_KEYS.find(q => SETS[q].dg === dg) || RSET_KEYS[0], ok = s.rsh >= RSH.cost;
  return [{ name: '균열 세트 맞추기', rsBuy: true, nameCol: '#c89cff', lv: `조각 ${s.rsh} / ${RSH.cost}`, lvCol: ok ? '#c89cff' : '#7f8f88', right: [ok ? 'Enter ▶' : '모자라요', ok ? '#c89cff' : '#7f8f88'],
      desc: `${SETS[k].name} ${GSLOT[sk].name} 1개 · 장비 Lv${RIFT_GLV[dg]} · 균열 조각 ${RSH.cost}개 (균열 클리어 · 정예에서 얻어요)` }];
}
function townBuy() {
  const it = townItems()[TOWN.idx]; if (!it) return;
  if (it.rsBuy) {
    const s = slot(); if (s.bag.length >= bagMax(s)) { townSay('가방이 가득 찼어요 — 장비 탭에서 정리해요', '#ff8a7a'); sfx('deny'); return; }
    if (s.rsh < RSH.cost) { townSay(`균열 조각이 ${RSH.cost - s.rsh}개 모자라요`, '#ff8a7a'); sfx('deny'); return; }
    const g = rshBuy(s, riftShopDg(s), GSLOTS[TOWN.rsSlot || 0]); writeSave(); townSay(`${gName(g)}을(를) 맞췄어요!`, RARITY[4].col); sfx('open'); achCheck(); return;
  }
  if (it.bagRow) { const s = slot(); if (s.gold < it.cost) { goldShort(s, it.cost); return; } bagGrow(s); townSay(`가방이 ${bagMax(s)}칸이 됐어요!`); TOWN.cheer = .9; sfx('open'); return; }
  if (it.box && slot().bag.length >= bagMax(slot())) { townSay('가방이 가득 찼어요 — 장비 탭에서 정리해요', '#ff8a7a'); sfx('deny'); return; }
  if (it.void) { voidGo(); return; }   // 공허의 틈 (void.js)
  if (it.memory) { memAskOpen(); return; }   // 기억의 균열 고르기 (memory.js)
  if (it.soon) { townSay(it.desc, '#c8a8ff'); sfx('deny'); return; }
  if (it.tower) {
    if (it.locked) { townSay(it.desc, '#ff8a7a'); sfx('deny'); return; }
    if (slot().tower > 0) { TOWN.towerAsk = { i: 0 }; sfx('coin'); return; }   // 기록이 있으면: 이어 오르기 / 1층부터
    sfx('door'); startTower(1); return;
  }
  if (it.go) {
    const lk = lockReason(slot(), DUNGEONS[it.dg], TOWN.diff);
    if (lk) { townSay(lk, '#ff8a7a'); sfx('deny'); return; }
    TOWN.dg = it.dg; sfx('door'); newGame(); return;
  }
  const s = slot();
  if (it.empty) { townSay(it.desc, '#ffb05a'); sfx('deny'); return; }
  if (it.max) { townSay(it.scroll ? '이미 사 뒀어요 — 다음 판에 써요' : '이미 최대예요', '#ffb05a'); sfx('deny'); return; }
  if (s.gold < it.cost) { townSay(`골드가 ${(it.cost - s.gold).toLocaleString()} G 모자라요`, '#ff8a7a'); sfx('deny'); return; }
  if (it.ess && s.ess < it.ess) { townSay(`정수가 ${it.ess - s.ess}개 모자라요 (장비 탭에서 분해하면 얻어요)`, '#ff8a7a'); sfx('deny'); return; }
  s.gold -= it.cost; if (it.ess) s.ess -= it.ess; const m = it.buy(); writeSave();
  if (Array.isArray(m) && m[2] === 'box') { townSay(m[0], m[1]); TOWN.cheer = .9; sfx('open'); if (m[1] !== RARITY[0].col) sfx('clear'); return; }   // 상자 열기
  if (Array.isArray(m)) { townSay(m[0], m[1]); sfx('heavy'); sfx('deny'); return; }   // 강화 실패
  townSay(m); TOWN.cheer = .9; sfx(TOWN.tab === 0 ? 'heavy' : TOWN.tab === 2 ? 'potion' : 'coin');
}
// 전직 탭: 갈래 고르기 → 체험 → 시험(두 번 눌러 확인) → 이기면 확정
const JOB_CHANGE = 500000;   // 전직 변경서 값 (레벨 · 장비 · 스킬 그대로, 갈래만 바꿈)
function jobBuy(it) {
  const s = slot(), bs = JOBS[CH.id];
  if (it.jobAct === 'dojo') { JOB_TRY = bs[TOWN.jobSel || 0].id; sfx('door'); newGame(JOB_DG.dojo); return; }
  if (it.jobAct === 'change') {
    const other = bs.find(b => b.id !== s.job); if (!s.job || !other) return;
    if (s.gold < JOB_CHANGE) { townSay(`골드가 ${(JOB_CHANGE - s.gold).toLocaleString()} G 모자라요`, '#ff8a7a'); sfx('deny'); return; }
    if (!(TOWN.chgConfirm > 0)) { TOWN.chgConfirm = 4; townSay(`${other.name}(으)로 바꿀까요? 한 번 더 누르면 바꿔요`, '#ff6a8a'); sfx('deny'); return; }
    TOWN.chgConfirm = 0; const was = s.job; s.gold -= JOB_CHANGE; s.job = other.id; JOB_TRY = ''; refreshMoves(); writeSave(); openJobCards(was, other.id, .25);
    townSay(`${other.name}(으)로 바꿨어요!`, other.color); TOWN.cheer = .9; sfx('clear'); return;
  }
  if (it.jobAct === 'done') { openJobCards('', s.job); sfx('coin'); return; }   // 바뀐 스킬 다시 보기
  if (it.jobAct !== 'exam') return;
  if (it.locked) { townSay(`Lv${JOB_LV}이 되어야 시험을 칠 수 있어요`, '#ff8a7a'); sfx('deny'); return; }
  const b = bs[TOWN.jobSel || 0];
  if (!(TOWN.jobConfirm > 0)) { TOWN.jobConfirm = 4; townSay('되돌릴 수 없어요! 한 번 더 누르면 시험 시작', '#ff6a8a'); sfx('deny'); return; }
  TOWN.jobConfirm = 0; JOB_TRY = b.id; sfx('door'); newGame(JOB_DG.exam);
}
const setTab = i => { TOWN.tab = (i + NT) % NT; TOWN.idx = 0; TOWN.rf = null; TOWN.bx = null; TOWN.st = null; trCancel(); sfx('coin'); };
function townInput(dt) {
  TOWN.chgConfirm = Math.max(0, (TOWN.chgConfirm || 0) - dt);
  TOWN.msgT = Math.max(0, TOWN.msgT - dt); TOWN.cheer = Math.max(0, TOWN.cheer - dt); TOWN.hammer = Math.max(0, TOWN.hammer - dt); TOWN.bulkT = Math.max(0, (TOWN.bulkT || 0) - dt); TOWN.jobConfirm = Math.max(0, (TOWN.jobConfirm || 0) - dt); TOWN.bagT = Math.max(0, (TOWN.bagT || 0) - dt); if (TOWN.duch) TOWN.duch.t -= dt; TOWN.sellT = Math.max(0, (TOWN.sellT || 0) - dt);
  if (TOWN.lockT > 0) { TOWN.lockT -= dt; return; }   // 이야기 · 엔딩을 막 끝냈을 때 잠깐 (story.js)
  if (memTownHook()) return;   // 이름을 잊은 두칠 · 스승의 기록 (memory.js)
  if (pressed.has('bag') && !TOWN.towerAsk && !TOWN.memAsk && !TOWN.ham && !TOWN.gres) { bagKey(); return; }   // I 키 (bag.js)
  if (!TOWN.open) { villageInput(dt); return; }   // 창이 닫혀 있으면 걸어 다녀요 (village.js)
  if (TOWN.towerAsk) { towerAskInput(); return; }
  if (TOWN.memAsk) { memAskInput(); return; }
  if (TOWN.ham) { forgeInput(dt); return; }
  if (TOWN.gres) { gresInput(dt); return; }
  if (TOWN.bx) { boxInput(dt); return; }   // 전리품 상자 (box.js)
  if (TOWN.st) { stInput(dt); return; }   // 창고 (bag.js)
  if (pressed.has('menu')) { closeTown(); return; }
  if (pressed.has('tab') || pressed.has('tabL')) { setTab(TOWN.tab + (pressed.has('tab') ? 1 : -1)); return; }   // Tab · Shift+Tab: 어느 탭에서든 옆 가게
  if (TOWN.tab === 0) { fgInput(); return; }   // forge.js
  if (TOWN.tab === 1) { trainInput(dt); return; }   // trainui.js
  if (TOWN.tab === 2) { shopInput(dt); return; }   // shopui.js
  if (TOWN.tab === DG_TAB) { dungeonInput(); return; }
  if (TOWN.tab === GEAR_TAB) { gearInput(); return; }
  if (TOWN.tab === REC_TAB) { recInput(); return; }
  if (TOWN.tab === QUEST_TAB) { questInput(); return; }   // quest.js
  if (TOWN.tab === JOB_TAB) jobInput();   // jobui.js
}
const TP = { x: 500, w: 432 };   // 장비 탭 오른쪽 칸
function townClick(lx, ly) {
  if (!TOWN.open) { villageClick(lx, ly); return; }
  if (TOWN.towerAsk) { towerAskClick(lx, ly); return; }
  if (TOWN.memAsk) { memAskClick(lx, ly); return; }
  if (TOWN.gres) { gresKey('atk'); return; }
  if (TOWN.bx) { boxClick(lx, ly); return; }
  if (TOWN.st) { stClick(lx, ly); return; }
  if (TOWN.tab === 0) { fgClick(lx, ly); return; }
  if (vHit(VMB, lx, ly)) { closeTown(); return; }
  { const i = mTabAt(lx, ly); if (i >= 0) { if (TOWN.tab !== i) setTab(i); return; } }
  if (TOWN.tab === 1) { trainClick(lx, ly); return; }
  if (TOWN.tab === 2) { shopClick(lx, ly); return; }
  if (TOWN.tab === DG_TAB) { dungeonClick(lx, ly); return; }
  if (TOWN.tab === GEAR_TAB) { if (gearClick(lx, ly)) return; }
  if (TOWN.tab === REC_TAB) { if (recClick(lx, ly)) return; }
  if (TOWN.tab === QUEST_TAB) { if (questClick(lx, ly)) return; }
  if (TOWN.tab === JOB_TAB) jobClick(lx, ly);
}
// 마을 그림 (도트 화면 위, 화면 고정): 고른 가게 건물과 그 앞에 선 캐릭터
const TOWN_IMG = ['town_forge', 'town_training', 'town_shop', 'town_gate', 'arena'].map(bgImg);
// 간판 자리 (그림 픽셀): [가운데 x, 가운데 y, 너비]
const TOWN_SIGN = [[181, 91, 45], [155, 74, 32], [159, 67, 35], [104, 21, 55], [144, 22, 52]];
function drawTownWorld(t) {
  if (!TOWN.open) { drawVillage(t); return; }
  if (TOWN.tab === 0) { drawForgeRoom(t); return; }
  // 시범을 담은 뒤 마을 배경을 다시 어둡게 깔아요
  if (TOWN.tab === 1) demoTick(trCur(), t); else if (TOWN.tab === JOB_TAB) { jbInit(); demoTick(jbSkill(), t, jbBr().id); }
  ctx = wctx; ctx.save(); ctx.setTransform(SC, 0, 0, SC, 0, 0); drawBG(60 + Math.sin(t * .15) * 30, t); ctx.fillStyle = 'rgba(6,10,16,.7)'; ctx.fillRect(-OX, 0, W + 2 * OX, H); ctx.restore();
}
// 마을 글자·메뉴 (선명한 해상도)
// 도전의 탑 입구: 이어 오르기 / 1층부터 고르기
const TA = { x: W / 2 - 210, y: 170, w: 420, h: 200 };
const towerAskBtns = () => { const b = slot().tower; return [[TA.x + 24, TA.y + 112, 180, 48, `${b + 1}층부터 이어서`, () => b + 1], [TA.x + 216, TA.y + 112, 180, 48, '1층부터', () => 1]]; };
function towerAskGo(i) { const f = towerAskBtns()[i][5](); TOWN.towerAsk = null; sfx('door'); startTower(f); }
function towerAskInput() {
  const A = TOWN.towerAsk;
  if (pressed.has('left') || pressed.has('right') || pressed.has('up') || pressed.has('down')) { A.i = 1 - A.i; sfx('coin'); }
  if (pressed.has('atk') || pressed.has('start')) towerAskGo(A.i);
  else if (pressed.has('jump') || pressed.has('pause') || pressed.has('char')) TOWN.towerAsk = null;
}
function towerAskClick(lx, ly) {
  const B = towerAskBtns(); for (let i = 0; i < B.length; i++) { const [x, y, w, h] = B[i]; if (lx >= x && lx <= x + w && ly >= y && ly <= y + h) return towerAskGo(i); }
  if (lx < TA.x || lx > TA.x + TA.w || ly < TA.y || ly > TA.y + TA.h) TOWN.towerAsk = null;
}
function drawTowerAsk() {
  const b = slot().tower; ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(-OX, 0, W + 2 * OX, H);
  rr(TA.x, TA.y, TA.w, TA.h, 14, 'rgba(14,10,26,.97)'); ctx.strokeStyle = '#c89cff'; ctx.lineWidth = 2; ctx.strokeRect(TA.x + 1, TA.y + 1, TA.w - 2, TA.h - 2);
  ctx.textAlign = 'center'; bigText('도전의 탑', W / 2, TA.y + 44, 26, '#e8d8ff', '#2a1440');
  ctx.font = `bold 14px ${FONT}`; ctx.fillStyle = '#cfe0d8'; ctx.fillText(`최고 기록 ${b}층 · 어디서부터 오를까요?`, W / 2, TA.y + 78);
  ctx.font = `12px ${FONT}`; ctx.fillStyle = '#9fb3aa'; ctx.fillText('이어 오르면 아래층 보상은 건너뛰어요 · 체력은 가득 찬 채로 시작', W / 2, TA.y + 98);
  towerAskBtns().forEach(([x, y, w, h, s], i) => {
    const on = TOWN.towerAsk.i === i; rr(x, y, w, h, 9, on ? 'rgba(200,156,255,.9)' : 'rgba(30,24,48,.95)');
    ctx.strokeStyle = on ? '#fff3ff' : 'rgba(255,255,255,.25)'; ctx.lineWidth = 1.5; ctx.strokeRect(x + .5, y + .5, w - 1, h - 1);
    ctx.font = `bold 17px ${FONT}`; ctx.fillStyle = on ? '#1a0a2a' : '#e8d8ff'; ctx.fillText(s, x + w / 2, y + 30);
  });
  ctx.font = `12px ${FONT}`; ctx.fillStyle = '#9fb3aa'; ctx.fillText('← → 고르기 · Enter 들어가기 · X 그만두기', W / 2, TA.y + 186);
}
// 스킬 한 개 정보 (지금 갈래 · 레벨 기준)
function skInfo(id) {
  const s = slot(), m = jobBase(CH, id, curJob()), q = s.skl[id] || { lv: 1, pc: 0 }, r = skRar(CH, id);
  const tl = traitLv(CH, id, curJob()), mo = jobMorph(CH.id, curJob(), id);
  return { id, was: mo ? CH.moves[id].name : '', jd: mo ? m.jd : '', pre: curJob() ? [] : JOBS[CH.id].filter(b => jobMorph(CH.id, b.id, id)).map(b => ({ b, m: jobBase(CH, id, b.id) })), name: m.name, icon: m.icon, r, lv: q.lv, pc: q.pc, need: skNeed(CH, id, q.lv), cd: (m.cd * (1 - .06 * (q.lv - 1))).toFixed(1), mp: m.mp, up: m.upTxt || {},
    traits: tl ? traitsFor(CH.id, id, curJob()).map((t, i) => ({ ...t, L: tl[i] })) : [], at: SKEYS.find(k => SK[k] === id) };
}
// 긴 설명을 너비에 맞춰 낱말로 나눠요
function skWrap(s, w) { const L = ['']; for (const q of s.split(' ')) { const n = L[L.length - 1] ? L[L.length - 1] + ' ' + q : q; if (L[L.length - 1] && ctx.measureText(n).width > w) L.push(q); else L[L.length - 1] = n; } return L; }
// 뽑기 결과: 카드 1장 또는 10장(5×2)
function drawTown(t) {
  if (!TOWN.open) { drawVillageUI(t); return; }
  drawMenuTop(); ({ 0: drawForge, 1: drawTrain, 2: drawShop, [DG_TAB]: drawDungeon, [GEAR_TAB]: drawGearTab, [JOB_TAB]: drawJob, [REC_TAB]: drawRecTab, [QUEST_TAB]: drawQuestTab })[TOWN.tab](t);
}


/* ───────── 장비 탭: 착용 7칸 + 가방 24~48칸(네 줄씩 보임, bag.js) + 비교 카드 ───────── */
// 칸 번호: 0~6 착용 (GSLOTS 순서), 7~ 가방
const NEQ = GSLOTS.length;
const GL = { eqX: TP.x + 9, eqY: 117, eqS: 54, eqG: 6, bagX: TP.x + 5, bagY: 212, bS: 62, bG: 6, cols: 6, rows: 4 };
const gCell = i => i < NEQ ? { x: GL.eqX + i * (GL.eqS + GL.eqG), y: GL.eqY + (64 - GL.eqS) / 2, s: GL.eqS }
  : { x: GL.bagX + ((i - NEQ) % GL.cols) * (GL.bS + GL.bG), y: GL.bagY + (Math.floor((i - NEQ) / GL.cols) - bagTop()) * (GL.bS + GL.bG), s: GL.bS };
const gAt = i => { const sl = slot(); return i < NEQ ? sl.eq[GSLOTS[i]] : sl.bag[i - NEQ]; };
// 아래쪽 버튼 (왼쪽 카드 밑)
const GBTN = [{ k: 'use', x: 28, w: 80 }, { k: 'lock', x: 112, w: 80 }, { k: 'sell', x: 196, w: 100 }, { k: 'rf', x: 300, w: 80 }, { k: 'bulk', x: 384, w: 88 }].map(b => ({ ...b, y: 444, h: 36 }));
const gScore = g => g ? R_SCORE[g.r] * 10 + g.lv : -1;
function gearUse() {
  const sl = slot(), i = TOWN.gc, it = gAt(i);
  if (!it) { sfx('deny'); return; }
  if (i < NEQ) {
    if (sl.bag.length >= bagMax(sl)) { townSay('가방이 가득 찼어요', '#ff8a7a'); sfx('deny'); return; }
    delete sl.eq[it.s]; sl.bag.push(it); TOWN.gc = NEQ + sl.bag.length - 1; townSay(`${gnm(it)}을(를) 벗었어요`); sfx('coin');
  } else {
    const old = sl.eq[it.s]; sl.eq[it.s] = it; sl.bag.splice(i - NEQ, 1);
    if (old) sl.bag.splice(i - NEQ, 0, old);
    else TOWN.gc = Math.min(TOWN.gc, NEQ + Math.max(0, sl.bag.length - 1));
    const off = it.m && gearStats(sl).mythOff.includes(it.s);
    townSay(off ? '장착! 신화 힘은 꺼져 있어요 (신화는 하나만)' : `${RARITY[it.r].name} ${gnm(it)} 장착!`, off ? '#ff9aa0' : RARITY[it.r].col); TOWN.cheer = .9; sfx('heavy');
  }
  writeSave();
}
function gearLock() { const it = gAt(TOWN.gc); if (!it) { sfx('deny'); return; } it.lk = !it.lk; writeSave(); townSay(it.lk ? '잠갔어요 — 팔 수 없어요' : '잠금을 풀었어요'); sfx('block'); }
// 분해: 골드 + 정수
function gearSell() {
  const sl = slot(), i = TOWN.gc, it = gAt(i);
  if (!it || i < NEQ) { townSay(it ? '낀 장비는 분해할 수 없어요' : '고른 장비가 없어요', '#ff8a7a'); sfx('deny'); return; }
  if (it.lk) { townSay('잠긴 장비예요', '#ff8a7a'); sfx('deny'); return; }
  if (it.en && !(TOWN.sellT > 0 && TOWN.sellG === it)) { TOWN.sellT = 2; TOWN.sellG = it; townSay(`${gnm(it)} — 강화한 장비예요! 한 번 더 누르면 분해해요`, '#ffb05a'); sfx('block'); return; }
  const v = dismantleOf(it); TOWN.sellT = 0; sl.gold += v.gold; sl.ess += v.ess; sl.bag.splice(i - NEQ, 1); qEvent('dis', { n: 1 }); TOWN.gc = sl.bag.length ? Math.min(i, NEQ + sl.bag.length - 1) : 0;
  writeSave(); townSay(`${gnm(it)} 분해 — ${v.gold} G · 정수 ${v.ess}`, '#9fe8ff'); sfx('heavy');
}
// 일괄 분해: 잠기지 않은 일반 · 희귀 전부. 실수하지 않게 2초 안에 한 번 더 눌러야 해요
const bulkList = sl => sl.bag.filter(g => !g.lk && g.r <= 1 && !g.en);   // 강화한 장비는 빼요
function gearBulk() {
  const sl = slot(), list = bulkList(sl);
  if (!list.length) { townSay('분해할 일반 · 희귀 장비가 없어요', '#ff8a7a'); sfx('deny'); return; }
  if (!(TOWN.bulkT > 0)) { TOWN.bulkT = 2; townSay(`강화 안 한 일반 · 희귀 ${list.length}개 — 한 번 더 누르면 분해해요`, '#ffb05a'); sfx('block'); return; }
  TOWN.bulkT = 0; let gold = 0, ess = 0;
  for (const g of list) { const v = dismantleOf(g); gold += v.gold; ess += v.ess; }
  sl.bag = sl.bag.filter(g => !list.includes(g)); qEvent('dis', { n: list.length }); sl.gold += gold; sl.ess += ess; TOWN.gc = Math.min(TOWN.gc, sl.bag.length ? NEQ + sl.bag.length - 1 : 0);
  writeSave(); townSay(`${list.length}개 분해 — ${gold} G · 정수 ${ess}`, '#9fe8ff'); sfx('heavy');
}
/* 재련 창: TOWN.rf = { c: 칸, st: 'pick' | 'choose', i: 고른 줄, cand: [...], sel } */
function rfOpen() {
  const it = gAt(TOWN.gc);
  if (!it) { sfx('deny'); return; }
  if (!it.o.length) { townSay('일반 장비는 옵션이 없어서 재련할 수 없어요', '#ff8a7a'); sfx('deny'); return; }
  TOWN.rf = { c: TOWN.gc, st: 'pick', i: it.rk !== undefined ? it.rk : 0 }; sfx('coin');
}
function rfRows() { const R = TOWN.rf, it = gAt(R.c); return R.st === 'pick' ? it.o.length : 1 + R.cand.length; }
function rfMove(d) { const R = TOWN.rf, it = gAt(R.c); if (R.st === 'pick') { if (it.rk === undefined) R.i = (R.i + d + it.o.length) % it.o.length; } else R.sel = (R.sel + d + rfRows()) % rfRows(); sfx('coin'); }
function rfOk() {
  const R = TOWN.rf, it = gAt(R.c), sl = slot();
  if (R.st === 'pick') {
    const c = rerollCost(it);
    if (sl.ess < c.ess || sl.gold < c.gold) { townSay(sl.ess < c.ess ? `정수가 ${c.ess - sl.ess} 모자라요` : `골드가 ${c.gold - sl.gold} G 모자라요`, '#ff8a7a'); sfx('deny'); return; }
    sl.ess -= c.ess; sl.gold -= c.gold; it.rr = (it.rr || 0) + 1; it.rk = R.i;
    R.cand = rerollCands(it, R.i); R.st = 'choose'; R.sel = 1; writeSave(); sfx('charge');
  } else {
    if (R.sel > 0) { it.o[R.i] = R.cand[R.sel - 1]; townSay(`재련 완료 — ${fmtOpt(...it.o[R.i])}`, '#c9a0ff'); sfx('open'); }
    else { townSay('원래 옵션을 그대로 뒀어요'); sfx('coin'); }
    TOWN.rf = null; writeSave();
  }
}
function rfCancel() { const R = TOWN.rf; if (R.st === 'choose') { R.sel = 0; rfOk(); } else { TOWN.rf = null; sfx('coin'); } }
function rfInput() {
  if (pressed.has('up')) rfMove(-1); if (pressed.has('down')) rfMove(1);
  if (pressed.has('atk') || pressed.has('start') || pressed.has('D')) rfOk();
  else if (pressed.has('jump') || pressed.has('pause') || pressed.has('char')) rfCancel();
}
const RFL = { x: 28, y: 124, w: 444, rowY: 222, rowH: 30 };
function rfClick(lx, ly) {
  const R = TOWN.rf;
  for (let i = 0; i < rfRows(); i++) { const y = RFL.rowY + i * (RFL.rowH + 4); if (lx >= RFL.x + 10 && lx < RFL.x + RFL.w - 10 && ly >= y && ly < y + RFL.rowH) { if (R.st === 'pick') { const it = gAt(R.c); if (it.rk === undefined) R.i = i; } else R.sel = i; rfOk(); return; } }
  if (lx >= RFL.x && lx < RFL.x + RFL.w && ly >= RFL.y && ly < 436) return;   // 창 안
  rfCancel();
}
function drawRefine(t) {
  const R = TOWN.rf, it = gAt(R.c), sl = slot(), c = rerollCost(it), Rc = RARITY[it.r];
  rr(RFL.x, RFL.y, RFL.w, 312, 10, '#0a0614'); ctx.strokeStyle = '#c9a0ff'; ctx.lineWidth = 2; ctx.strokeRect(RFL.x + 1, RFL.y + 1, RFL.w - 2, 310);
  ctx.textAlign = 'left'; ctx.font = `bold 18px ${FONT}`; ctx.fillStyle = '#e6d4ff'; ctx.fillText('재련', RFL.x + 16, RFL.y + 30);
  ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = Rc.col; ctx.fillText(gnm(it), RFL.x + 70, RFL.y + 30);
  ctx.font = `12px ${FONT}`; ctx.fillStyle = '#b9ccc3';
  ctx.fillText(R.st === 'pick' ? (it.rk !== undefined ? '이 장비는 이미 고친 줄만 다시 고칠 수 있어요' : '바꿀 옵션 한 줄을 고르세요 (한 번 고르면 그 줄만 계속 고칠 수 있어요)') : '새 옵션 둘 중 하나를 고르거나, 원래 것을 그대로 둬요', RFL.x + 16, RFL.y + 54);
  const poor = sl.ess < c.ess || sl.gold < c.gold;
  ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = poor ? '#ff8a7a' : '#ffd84a';
  fitText(R.st === 'pick' ? `비용: 정수 ${c.ess} · ${c.gold} G   (가진 것: 정수 ${sl.ess} · ${sl.gold.toLocaleString()} G)   · 재련 ${it.rr || 0}회` : `이번 재련 ${it.rr}회째 — 다음 비용은 조금 더 올라요`, RFL.x + 16, RFL.y + 78, RFL.w - 32, 13, 10, true);
  const rows = R.st === 'pick' ? it.o.map((o, i) => ({ tx: fmtOpt(...o), on: i === R.i, off: it.rk !== undefined && i !== it.rk, tag: it.rk === i ? '고친 줄' : '' }))
    : [{ tx: `그대로 두기 — ${fmtOpt(...it.o[R.i])}`, on: R.sel === 0 }, ...R.cand.map((o, i) => ({ tx: `새 옵션 — ${fmtOpt(...o)}`, on: R.sel === i + 1, nw: true }))];
  rows.forEach((r, i) => {
    const y = RFL.rowY + i * (RFL.rowH + 4);
    rr(RFL.x + 10, y, RFL.w - 20, RFL.rowH, 7, r.on ? 'rgba(70,46,110,.95)' : 'rgba(26,18,40,.9)');
    if (r.on) { ctx.strokeStyle = '#c9a0ff'; ctx.lineWidth = 2; ctx.strokeRect(RFL.x + 11, y + 1, RFL.w - 22, RFL.rowH - 2); }
    ctx.textAlign = 'left'; ctx.font = `bold 14px ${FONT}`; ctx.fillStyle = r.off ? '#5f5670' : r.nw ? '#bfffd0' : '#f1e8ff'; ctx.fillText(r.tx, RFL.x + 22, y + 20);
    if (r.tag) { ctx.textAlign = 'right'; ctx.font = `bold 12px ${FONT}`; ctx.fillStyle = '#c9a0ff'; ctx.fillText(r.tag, RFL.x + RFL.w - 22, y + 20); }
  });
  ctx.textAlign = 'center'; ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = '#cfc0e8';
  ctx.fillText(R.st === 'pick' ? '↑ ↓ 고르기   ·   Z 재련하기   ·   X 닫기' : '↑ ↓ 고르기   ·   Z 정하기   ·   X 그대로 두기', RFL.x + RFL.w / 2, RFL.y + 288);
}
function gearInput() {
  if (TOWN.rf) { rfInput(); return; }
  let c = TOWN.gc;
  if (pressed.has('left')) { if (c === 0 || (c >= NEQ && (c - NEQ) % GL.cols === 0)) { setTab(TOWN.tab - 1); return; } c--; }
  if (pressed.has('right')) { if (c === NEQ - 1 || (c >= NEQ && (c - NEQ) % GL.cols === GL.cols - 1)) { setTab(TOWN.tab + 1); return; } c++; }
  if (pressed.has('down')) c = c < NEQ ? NEQ + bagTop() * GL.cols + Math.min(c, GL.cols - 1) : Math.min(NEQ + bagMax(slot()) - 1, c + GL.cols);
  if (pressed.has('up')) c = c < NEQ ? c : c < NEQ + GL.cols ? Math.min(NEQ - 1, c - NEQ) : c - GL.cols;
  if (c !== TOWN.gc) { TOWN.gc = c; sfx('coin'); }
  if (pressed.has('atk') || pressed.has('start')) gearUse();
  else if (pressed.has('A')) gearLock();
  else if (pressed.has('S')) gearSell();
  else if (pressed.has('D')) rfOpen();
  else if (pressed.has('F')) gearBulk();
  else if (pressed.has('awk')) boxWin();
  else if (pressed.has('Q')) stOpen();
  else if (pressed.has('W')) mirTown();   // 꾸미기 (mirror.js)
  else if (pressed.has('jump') || pressed.has('pause') || pressed.has('char')) townBack();
}
function gearClick(lx, ly) {
  if (TOWN.rf) { rfClick(lx, ly); return true; }
  if (vHit(BXBTN(), lx, ly)) { boxWin(); return true; }
  if (bagClick(lx, ly)) return true;
  const b0 = NEQ + bagTop() * GL.cols;
  for (let i = 0; i < b0 + GL.cols * GL.rows; i++) { if (i === NEQ) i = b0; const r = gCell(i); if (lx >= r.x && lx < r.x + r.s && ly >= r.y && ly < r.y + r.s) { if (TOWN.gc === i) gearUse(); else { TOWN.gc = i; sfx('coin'); } return true; } }
  for (const b of GBTN) if (lx >= b.x && lx < b.x + b.w && ly >= b.y && ly < b.y + b.h) { ({ use: gearUse, lock: gearLock, sell: gearSell, rf: rfOpen, bulk: gearBulk })[b.k](); return true; }
  return false;
}
// 한 장비의 능력치 표 { 옵션: 값 }
function gearSlotBox(g, r, on, t, empty) {   // 장비 칸 (장비 탭 · 창고 · 대장간이 같이 써요)
  const c = g ? RARITY[g.r].col : '#2c363d', z = r.s; if (on) uiGlow(r.x, r.y, z, z, 9); rr(r.x, r.y, z, z, 7, '#080c11');
  const q = ctx.createLinearGradient(0, r.y, 0, r.y + z); q.addColorStop(0, g ? selA(c, .34) : '#171e26'); q.addColorStop(1, g ? selA(c, .08) : '#10161c'); rr(r.x + 1, r.y + 1, z - 2, z - 2, 6, q); ctx.strokeStyle = c; ctx.lineWidth = g ? 2 : 1; uiBox(r.x + 1.5, r.y + 1.5, z - 3, z - 3, 6); ctx.stroke();
  if (g) {
    ctx.save(); uiBox(r.x + 2, r.y + 2, z - 4, z - 4, 5); ctx.clip(); gearIconE(g, r.x + z / 2, r.y + z / 2, z / 52, t); ctx.restore(); enBadge(g, r.x + z - 4, r.y + (z < 45 ? 14 : 17), z < 45 ? 12 : 15);
    uiT('Lv' + g.lv, r.x + 5, r.y + z - 5, 11, '#e8efe9');
    if (g.lk) { const lx = r.x + 6, ly = r.y + 6; ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(lx + 4, ly + 5, 3, Math.PI, 0); ctx.stroke(); rr(lx, ly + 5, 8, 7, 1, '#ffd84a'); }
  } else if (empty) uiT(empty, r.x + z / 2, r.y + z / 2 + 5, 13, '#7d8d93', 'center');
}
function gearCard(g, x, y, w, h, title, cmp) {
  rr(x, y, w, h, 8, '#151b22');
  ctx.textAlign = 'left'; ctx.font = `bold 12px ${FONT}`; ctx.fillStyle = '#9fb0b0'; ctx.fillText(title, x + 12, y + 18);
  if (!g) { ctx.font = `14px ${FONT}`; ctx.fillStyle = '#6f8580'; ctx.fillText('비어 있어요', x + 12, y + 46); return; }
  const R = RARITY[g.r], two = !cmp && w > 300;
  ctx.strokeStyle = R.col; ctx.lineWidth = 2; uiBox(x + 1, y + 1, w - 2, h - 2, 7); ctx.stroke();
  if (h < 80) {   // 짧은 카드: 이름 한 줄 + 능력치 한 줄
    rr(x + 10, y + 24, 28, 28, 6, selA(R.col, .2)); gearIconE(g, x + 24, y + 38, .55, performance.now() / 1000);
    ctx.font = `bold 14px ${FONT}`; ctx.fillStyle = R.col; ctx.fillText(gnm(g), x + 46, y + 34);
    const nw = ctx.measureText(gnm(g)).width; ctx.font = `12px ${FONT}`; ctx.fillStyle = '#b9ccc3';
    fitText(`${R.name} · Lv${g.lv}${g.u ? ' · ★' + UNIQ[g.u].name : ''}${g.set ? ' · ◆' + SETS[g.set].name : ''}${g.m ? ' · ✦' + MYTH_ALL[g.m].name : ''}`, x + 54 + nw, y + 34, w - 64 - nw, 12, 10);
    const L = gearLines(g), J = a => a.join('  ·  '), wd = w - 56; ctx.font = uiF(12, 0); ctx.fillStyle = '#e8efe9';   // 길면 두 줄로 나눠요
    if (ctx.measureText(J(L)).width <= wd) ctx.fillText(J(L), x + 46, y + 52); else { let n = L.length; while (n > 1 && ctx.measureText(J(L.slice(0, n))).width > wd) n--; fitText(J(L.slice(0, n)), x + 46, h > 70 ? y + 51 : y + 47, wd, 12, 10); ctx.fillStyle = '#e8efe9'; fitText(J(L.slice(n)), x + 46, h > 70 ? y + 66 : y + 57, wd, 12, 9); }
    return;
  }
  rr(x + 10, y + 26, 42, 42, 8, selA(R.col, .2)); gearIconE(g, x + 31, y + 47, .8, performance.now() / 1000);
  ctx.font = `bold 16px ${FONT}`; ctx.fillStyle = R.col; ctx.fillText(gnm(g), x + 62, y + 44);
  ctx.font = `12px ${FONT}`; ctx.fillStyle = '#b9ccc3'; ctx.fillText(`${R.name} · ${GSLOT[g.s].name} · Lv${g.lv} (${TIER_NAME[tierOf(g.lv)]})${!g.brk && enTier(g.en || 0) ? ` · 「${EN_TIERS[enTier(g.en)].name}」` : ''}${g.lk ? ' · 잠김' : ''}`, x + 62, y + 62);
  const L = gearLines(g), nL = L.length;
  L.forEach((ln, i) => {
    const col = two ? i % 2 : 0, row = two ? Math.floor(i / 2) : i;
    ctx.font = `${i ? '' : 'bold '}13px ${FONT}`; ctx.fillStyle = i === 0 ? '#ffe9c4' : '#e8efe9';
    ctx.fillText((i ? '· ' : '') + ln, x + 14 + col * (w / 2), y + 88 + row * 17);
  });
  // 고유 효과 · 세트 효과는 줄 전체를 쓴다
  let ey = y + 88 + (two ? Math.ceil(nL / 2) : nL) * 17 + 3;
  const tw = cmp ? w / 2 - 20 : w - 28;
  // 띄어쓰기 단위로 줄 바꾸기
  const wrap = (txt, col, f) => { ctx.font = f; ctx.fillStyle = col; let ln = ''; for (const wd of txt.split(' ')) { const t2 = ln ? ln + ' ' + wd : wd; if (ln && ctx.measureText(t2).width > tw) { ctx.fillText(ln, x + 14, ey); ey += 16; ln = '   ' + wd; } else ln = t2; } if (ln) { ctx.fillText(ln, x + 14, ey); ey += 16; } };
  if (g.u) wrap(`★ ${UNIQ[g.u].name}: ${UNIQ[g.u].txt}`, '#ffc46a', `bold 12px ${FONT}`);
  if (g.m) {   // 신화 힘: 낀 상태(가방이면 끼었을 때)에서 첫 신화가 아니면 꺼짐
    const sl = slot(), eqv = sl.eq[g.s] === g ? sl.eq : { ...sl.eq, [g.s]: g }, off = gearStats({ eq: eqv }).mythOff.includes(g.s), M = MYTH_ALL[g.m];
    wrap(`✦ ${M.name}: ${M.txt}`, off ? '#6f8580' : '#ff4a5a', `bold 12px ${FONT}`);
    if (off) wrap(g.brk ? '   신화 힘 꺼짐 (부서진 장비)' : '   신화 힘 꺼짐 (신화는 하나만 — 앞 칸의 신화가 켜져요)', '#8f9a96', `12px ${FONT}`);
  }
  if (g.set) {
    const S = SETS[g.set], n = gearStats(slot()).sets[g.set] || 0;
    wrap(`◆ ${S.name} 세트 (${n}개 착용)`, '#5ae07a', `bold 12px ${FONT}`);
    wrap(`2세트: ${S.b2}`, n >= 2 ? '#bfffd0' : '#6f8580', `12px ${FONT}`);
    wrap(`4세트: ${S.b4}`, n >= 4 ? '#bfffd0' : '#6f8580', `12px ${FONT}`);
    if (S.b6) wrap(`6세트: ${S.b6}`, n >= 6 ? '#bfffd0' : '#6f8580', `12px ${FONT}`);   // 균열 세트
  }
  if (cmp) {
    // 바꾼 뒤 전체 능력치 (세트 개수 · 상한까지 반영)를 지금과 비교
    const sl = slot(), a = gearStats({ ...sl, eq: { ...sl.eq, [g.s]: g } }), b = gearStats(sl), cx = x + w / 2 + 14, rows = [], st = [];
    const tier = (n, k) => n >= 6 && SETS[k].b6 ? 6 : n >= 4 ? 4 : n >= 2 ? 2 : 0;
    for (const k of Object.keys(SETS)) { const ta = tier(a.sets[k] || 0, k), tb = tier(b.sets[k] || 0, k); if (ta !== tb) rows.push([ta > tb, ta > tb ? `◆ ${SETS[k].name} ${ta}세트 켜짐` : `◆ ${SETS[k].name} ${tb}세트 꺼짐`]); }
    for (const u of a.ux) if (!b.ux.includes(u)) rows.push([true, `★ ${UNIQ[u].name} 얻음`]);
    for (const u of b.ux) if (!a.ux.includes(u)) rows.push([false, `★ ${UNIQ[u].name} 잃음`]);
    if (a.myth !== b.myth) { if (a.myth) rows.push([true, `✦ ${MYTH_ALL[a.myth].name} 얻음`]); if (b.myth) rows.push([false, `✦ ${MYTH_ALL[b.myth].name} 잃음`]); }
    for (const k of OPT_KEYS) { const d = a[k] - b[k]; if (d) rows.push([d > 0, `${d > 0 ? '▲' : '▼'} ${GOPT[k].name} ${Math.abs(d)}${GOPT[k].unit}`]); }
    ctx.font = `bold 12px ${FONT}`; ctx.fillStyle = '#8fa39a'; ctx.fillText(cmp.g ? '바꾸면' : '끼면', cx, y + 90);
    const lim = Math.floor((h - 112) / 16);
    rows.slice(0, lim).forEach(([up, tx], i) => { ctx.font = `${tx[0] === '▲' || tx[0] === '▼' ? '' : 'bold '}13px ${FONT}`; ctx.fillStyle = up ? '#7dff8a' : '#ff7a6a'; ctx.fillText(tx, cx, y + 108 + i * 16); });
    if (rows.length > lim) { ctx.font = `12px ${FONT}`; ctx.fillStyle = '#8fa39a'; ctx.fillText(`외 ${rows.length - lim}개`, cx, y + 108 + lim * 16); }
    if (!rows.length) { ctx.font = `12px ${FONT}`; ctx.fillStyle = '#b9ccc3'; ctx.fillText('달라지는 게 없어요', cx, y + 108); }
  }
}
function drawGearTab(t) {
  const sl = slot(), cur = gAt(TOWN.gc), inBag = TOWN.gc >= NEQ;
  uiFrame(16, 88, 468, 408, TABS[GEAR_TAB][1]); uiFrame(488, 88, 456, 408, TABS[GEAR_TAB][1]); drawMenuStats(32); uiT('착용', TP.x + 6, GL.eqY - 3, 13, '#ffd84a');
  const gsNow = gearStats(sl), setTxt = Object.entries(gsNow.sets).filter(([, n]) => n >= 2).map(([k, n]) => `${SETS[k].name} ${n >= 6 && SETS[k].b6 ? 6 : n >= 4 ? 4 : 2}세트`).concat(gsNow.ux.map(u => '★' + UNIQ[u].name)).concat(gsNow.myth ? ['✦' + MYTH_ALL[gsNow.myth].name] : []).join(' · ');
  if (setTxt) { ctx.textAlign = 'right'; ctx.fillStyle = gsNow.myth ? '#ff8a90' : '#5ae07a'; fitText(setTxt, TP.x + TP.w - 4, GL.eqY - 3, TP.w - 48, 12, 9, true); }
  GSLOTS.forEach((k, i) => gearSlotBox(sl.eq[k], gCell(i), TOWN.gc === i, t, GSLOT[k].name));
  ctx.textAlign = 'left'; ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = sl.bag.length >= bagMax(sl) ? '#ff8a7a' : '#cfe0d8';
  ctx.fillText(`가방 ${sl.bag.length} / ${bagMax(sl)}`, TP.x + 4, GL.bagY - 10);
  const b0 = bagTop() * GL.cols, stS = TOWN.st && TOWN.st.side === 'store';   // 창고 쪽을 고르는 중이면 가방엔 표시 안 해요
  for (let i = b0; i < b0 + GL.cols * GL.rows; i++) {
    const g = sl.bag[i], r = gCell(NEQ + i); gearSlotBox(g, r, TOWN.gc === NEQ + i && !stS, t);
    if (g && gScore(g) > gScore(sl.eq[g.s])) { ctx.textAlign = 'right'; ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = '#7dff8a'; ctx.fillText('▲', r.x + r.s - 4, r.y + r.s - 5); }
  }
  // 왼쪽: 고른 장비 카드 + 지금 낀 장비 카드
  const eqd = cur ? sl.eq[cur.s] : null;
  gearCard(cur, 28, 126, 444, 232, inBag ? '고른 장비' : '낀 장비', inBag ? { g: eqd } : null);
  gearCard(inBag ? eqd : null, 28, 364, 444, 74, inBag && cur ? `지금 낀 ${GSLOT[cur.s].name}` : '지금 낀 장비 (가방에서 고르면 비교해요)');
  const dz = cur && inBag ? dismantleOf(cur) : null, bulkN = bulkList(sl).length;
  const lbl = { use: inBag ? 'Z 장착' : 'Z 벗기', lock: cur && cur.lk ? 'A 풀기' : 'A 잠금', sell: dz ? `S 분해 +${dz.ess}` : 'S 분해', rf: 'D 재련', bulk: TOWN.bulkT > 0 ? 'F 정말?' : `F 일괄 ${bulkN}` };
  for (const b of GBTN) {
    const off = b.k === 'bulk' ? !bulkN : !cur || (b.k === 'sell' && (!inBag || cur.lk)) || (b.k === 'rf' && !cur.o.length);
    uiBtn(b, lbl[b.k], b.k === 'bulk' && TOWN.bulkT > 0 ? '#ff6a8a' : { use: '#ffd84a', lock: '#d8c9a4', sell: '#9fe8ff', rf: '#d9b8ff', bulk: '#ffb05a' }[b.k], !off, '', '', false, 13);
  }
  // 정수 (금화 밑)
  ctx.textAlign = 'right'; ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#9fe8ff'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText(`정수 ${sl.ess}`, TP.x + TP.w - 4, GL.bagY - 10); ctx.fillText(`정수 ${sl.ess}`, TP.x + TP.w - 4, GL.bagY - 10);
  drawBoxBtn(); drawBagBar(); if (TOWN.st) drawStore(t); if (TOWN.rf) drawRefine(t); if (TOWN.bx) drawBoxWin(t);
  const help = TOWN.st ? (SAVE.store.n ? '방향키 고르기 (← → 창고 · 가방 오가기)  ·  Z 옮기기  ·  F 칸 늘리기  ·  X 창고 닫기' : 'Z 창고 사기  ·  X 창고 닫기') : '방향키 고르기  ·  Z 장착  ·  A 잠금  ·  S 분해  ·  D 재련  ·  F 일괄  ·  V 상자  ·  Q 창고  ·  Tab 다른 가게  ·  X 닫기';
  uiFoot(help);
}

