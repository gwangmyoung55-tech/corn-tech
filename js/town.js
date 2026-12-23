// 던전 브레이커 — 마을: 대장간 · 수련장 · 잡화점 · 던전 입구
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요.
/* ───────── 마을: 대장간 · 수련장 · 잡화점 · 던전 입구 ───────── */
const TOWN = { tab: 0, idx: 0, gc: 0, dg: 0, diff: 0, msg: '', msgT: 0, msgC: '#9fffe0', cheer: 0, hammer: 0 };
const TABS = [['대장간', '#ff9a4a'], ['수련장', '#9fd3ff'], ['잡화점', '#7fe08a'], ['던전', '#ff6a4a'], ['장비', '#ffd84a'], ['전직', '#ff9ad0'], ['기록', '#c8a8ff'], ['의뢰', '#7fe0ff']];
const DG_TAB = 3, GEAR_TAB = 4, JOB_TAB = 5, REC_TAB = 6, QUEST_TAB = 7, NT = TABS.length;
const fullTab = tab => tab === GEAR_TAB || tab === REC_TAB || tab === QUEST_TAB;   // 건물 · 간판 없이 화면을 넓게 쓰는 탭 (기록 탭은 records.js)
const bIdx = tab => tab === JOB_TAB ? 1 : tab;   // 전직 탭은 수련장 건물을 같이 써요
function goTown() {
  bank(); const back = !!G, won = back && G.mode === 'clear';
  if (G && G.ending) { G.ending = false; startEnding(false); return; }   // 용암 심연을 처음 깼으면 엔딩부터 (story.js)
  scene = 'town'; paused = false; MBD.q = null; TOWN.msgT = 0; TOWN.cheer = 0; TOWN.rf = null; TOWN.towerAsk = null; TOWN.memAsk = null; TOWN.skAsk = null; TOWN.gres = null;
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
}
function townSay(m, c) { TOWN.msg = m; TOWN.msgC = c || '#9fffe0'; TOWN.msgT = 2.6; }
function townItems() {
  const s = slot();
  if (TOWN.tab === REC_TAB || TOWN.tab === QUEST_TAB) return [];
  // 대장간: 지금 낀 장비 7칸을 하나씩 강화해요
  if (TOWN.tab === 0) { TOWN.prot = TOWN.prot || {}; return [...GSLOTS.map(k => {
    const it = s.eq[k], nm = GSLOT[k].name;
    if (!it) return { name: nm, empty: true, right: ['비어 있음', '#7f8f88'], desc: `낀 ${nm}이(가) 없어요 — 장비 탭에서 껴요` };
    if (it.brk) { const c = enRepCost(); return { name: gnm(it), nameCol: '#ff6a5a', gear: it, repair: true, cost: c.gold, ess: c.ess, right: ['복구 ▶', '#ff8a7a'],
      desc: `부서져서 힘이 없어요 — 복구하면 +${EN_DOWN}으로 돌아와요 · 정수 ${c.ess}`, buy() { enRepair(it); return `${gnm(it)} 복구 완료!`; } }; }
    const n = it.en || 0, o = forgeOpts(it), rate = enRate(it, o);
    const risk = n >= EN_BRKLV ? (o.pBrk ? (o.pDown ? '' : ' · ⚠하락') : ` · ⚠파괴 ${Math.round(EN_BRK * 100)}%`) : n >= EN_DOWN && !o.pDown ? ' · ⚠하락' : '';
    return { name: gnm(it), nameCol: RARITY[it.r].col, gear: it, forge: k, max: n >= EN_MAX, cost: o.gold, ess: o.ess,
      desc: n >= EN_MAX ? `${enTxt(k, n)} (최대)` : `+${n + 1} → ${enTxt(k, n + 1)} · 성공 ${rate}%${o.bless ? '✦' : ''}${it.ki ? ` (기운 +${it.ki})` : ''}${o.ess ? ` · 정수 ${o.ess}` : ''}${o.pDown ? ' · 하락 방지' : ''}${o.pBrk ? ' · 파괴 방지' : ''}${risk}` };
  }), { name: '강화 축복', blessRow: true, lv: TOWN.bless ? '켜짐' : '꺼짐', lvCol: TOWN.bless ? '#ffd84a' : '#7f8f88', right: ['◀ ▶', '#ffd84a'],
    desc: `켜면 성공률 +${BLESS.rate}% · 골드 ${BLESS.gold}배 (정수는 그대로)  (Z로 바꾸기)` },
  ...Object.entries(PROT).map(([id, P]) => ({ name: P.name, protRow: id, lv: TOWN.prot[id] ? '켜짐' : '꺼짐', lvCol: TOWN.prot[id] ? '#9fe8ff' : '#7f8f88', right: ['◀ ▶', '#9fe8ff'],
    desc: `+${P.from}부터 실패해도 ${id === 'down' ? '안 떨어져요' : '안 부서져요'} · 그 번 골드 +${P.gold * 100}%${P.ess ? ` · 정수 +${P.ess}` : ''}` }))]; }
  if (TOWN.tab === 1) return SKEYS.map(k => {   // 수련장: 칸 4줄 (Z로 바꾸기) + 뽑기 2줄
    const q = skInfo(SK[k]);
    return { name: `${k}  ${q.name}`, nameCol: q.r ? SK_RAR[q.r].col : null, icon: q.icon, lv: 'Lv' + q.lv, lvCol: '#ffd84a', slotKey: k, right: ['바꾸기 ▶', '#9fd3ff'],
      desc: `${SK_RAR[q.r].n} · 피해 +${15 * (q.lv - 1)}% · 쿨타임 ${q.cd}초 · ${q.lv >= 5 ? '최대 레벨' : `조각 ${q.pc}/${q.need}`}` };
  }).concat([1, 10].map(n => ({ name: `스킬 뽑기 ${n}회`, gacha: n, cost: n >= 10 ? GACHA.price10 : GACHA.price, lv: n >= 10 ? '1회 값 ×9' : '', lvCol: '#9fd3ff',
    desc: `영웅 ${pityBar(s.pity, GACHA.pity)} ${GACHA.pity - s.pity}번` + (skPool(CH).some(q => q.r === 3) ? ` · 전설 ${pityBar(s.pityL, GACHA.pityL)} ${GACHA.pityL - s.pityL}번` : '') + (n >= 10 ? ' · 희귀 이상 1개 보장' : '') })));
  if (TOWN.tab === JOB_TAB) {
    const bs = JOBS[CH.id], done = jobOf(CH.id, s.job), pick = TOWN.jobSel || 0;
    const rows = bs.map((b, i) => ({ name: b.name, lv: b.tag, lvCol: b.color, jobRow: i, desc: `패시브 「${b.passive.n}」 ${b.passive.d}`,
      right: done ? (done.id === b.id ? ['나의 길', b.color] : ['—', '#6f8580']) : pick === i ? ['✔ 선택', b.color] : ['', ''] }));
    rows.push({ name: '미리 체험', jobAct: 'dojo', right: ['Enter ▶', '#ffb05a'], desc: done ? '체험 방에서 두 갈래를 써 봐요 (보상 없음 · 안에서 C로 바꾸기)' : `${bs[pick].name}부터 체험 방에서 써 봐요 · 안에서 C로 바꾸기 · 보상 없음` });
    rows.push(done ? { name: '전직 완료', jobAct: 'done', right: ['', ''], lv: `뽑기 보너스 「${done.nb.n}」`, lvCol: done.color, desc: done.nb.d }
      : s.lv < JOB_LV ? { name: '전직 시험', jobAct: 'exam', locked: true, right: ['잠김', '#7f8f88'], desc: `Lv${JOB_LV}에 열려요 (지금 Lv${s.lv}) · 체험은 지금도 할 수 있어요` }
      : { name: '전직 시험', jobAct: 'exam', right: [TOWN.jobConfirm > 0 ? '한 번 더!' : 'Enter ▶', TOWN.jobConfirm > 0 ? '#ff6a8a' : '#ffb05a'], desc: `${bs[pick].name}(으)로 시험을 쳐요 · 이기면 확정 · 되돌릴 수 없어요` });
    if (done) {
      const op = jobLvt(CH.id, done.id, s.lv), nx = done.lvt.find(t => s.lv < t.L), other = bs.find(b => b.id !== done.id), ck = TOWN.chgConfirm > 0;
      rows.push({ name: '갈래 성장', jobAct: 'grow', right: ['', ''], lv: `${op.length} / ${done.lvt.length}`, lvCol: done.color,
        desc: nx ? `다음 Lv${nx.L} 「${nx.n}」 ${nx.d}` : `모두 열렸어요 — ${op.map(t => t.n).join(' · ')}` });
      rows.push({ name: '전직 변경서', jobAct: 'change', lv: `${JOB_CHANGE.toLocaleString()} G`, lvCol: '#ffd84a', right: [ck ? '한 번 더!' : 'Enter ▶', ck ? '#ff6a8a' : '#ffb05a'],
        desc: `${other.name}(으)로 바로 바꿔요 · 레벨 · 장비 · 스킬은 그대로` });
    }
    return rows;
  }
  if (TOWN.tab === 2) return ['hp', 'mp'].map(t => {
    const P = POT[t];
    return { name: `${P.key}  ${P.name}`, pot: t, lv: `${s.pot[t]} / ${P.max}`, max: s.pot[t] >= P.max, cost: P.price,
      desc: `던전에서 ${P.key} 키 · 최대 ${t === 'hp' ? 'HP' : 'MP'}의 ${Math.round(P.heal * 100)}% 회복`,
      buy() { s.pot[t]++; return `${P.name}을 샀어요`; } };
  }).concat(BOXES.map(b => ({ name: b.name, box: b, nameCol: b.col, lv: `Lv${boxLv(s)}`, lvCol: '#b9ccc3', cost: boxPrice(b, s),
      desc: `무작위 장비 1개 · ${b.d}`,
      buy() {
        const g = makeGear(boxLv(s), rollRarity(b.w), CH.id); bagPut(g); TOWN.boxPop = { g, t: 1.6 };
        return [`${b.name}에서 ${RARITY[g.r].name} ${g.n}!`, RARITY[g.r].col, 'box'];
      } })), SCROLLS.map(q => ({ name: q.name, scroll: q, nameCol: q.col, cost: scrollPrice(q, s), max: !!s.scr[q.id], right: s.scr[q.id] ? ['준비됨', '#9fffe0'] : null,
      desc: s.scr[q.id] ? `${q.d} — 다음에 들어갈 때 써요` : q.d,
      buy() { s.scr[q.id] = true; return `${q.name}을 샀어요 — 다음 판에 효과가 나요`; } })), bagCost(s) ? [{ name: `가방 +${BAG_STEP}칸`, bagRow: true, nameCol: '#ffd84a', lv: `${bagMax(s)}칸`, lvCol: '#b9ccc3', cost: bagCost(s), desc: `${heroName()}의 가방을 ${bagMax(s) + BAG_STEP}칸으로 늘려요 · ${BAG_TOP}칸까지` }] : [], riftShopRows(s));
  const f = DIFFS[TOWN.diff];
  return [...DUNGEONS.map((D, i) => {
    const lk = lockReason(s, D, TOWN.diff), rec = DIFFS.filter(q => !q.rift || dgRec(s, D.id, q.id).c).map(q => `${q.name} ${dgRec(s, D.id, q.id).best || '-'}`).join(' · ');   // 균열 기록은 깬 뒤에만
    return { name: D.name, dg: i, lv: lk ? '' : f.name, lvCol: f.col, go: true, locked: !!lk, desc: lk || dgRowDesc(s, D, TOWN.diff, rec) };
  }), { name: '도전의 탑', tower: true, go: true, locked: !isOp(s) && !DIFFS.some(q => dgRec(s, 'forest', q.id).c > 0), lv: `최고 ${s.tower || 0}층`, lvCol: '#c89cff',
    desc: isOp(s) || DIFFS.some(q => dgRec(s, 'forest', q.id).c > 0) ? (s.tower ? `이어 오르기(${s.tower + 1}층부터) · 1층부터 · 5층마다 보스` : '끝없이 한 층씩 · 층마다 정수 · 5층마다 보스 · 난이도와 상관없어요') : '고블린 숲을 먼저 깨야 해요' },
  ...(memOpen(s) ? [{ name: '기억의 균열', memory: true, go: true, lv: `조각 ${memN(s)} / 5`, lvCol: '#c8a8ff', desc: `잊은 것을 찾아서 · 권장 Lv${MR.lv} · 난이도와 상관없어요` }] : []),
  ...(memVoid(s) ? [{ name: voidTrue(s) ? '공허의 틈 · 그날의 기억' : '공허의 틈', void: true, go: true, lv: s.void.best ? `최고 ${s.void.best}` : `권장 Lv${VR.lv}`, lvCol: '#b48aff', desc: voidTrue(s) ? `그날을 떠올리며 다시 싸워요 · 권장 Lv${VR.lv} · 무기 강화 +15` : s.void.c ? memN(s) < 5 ? `남은 기억 ${5 - memN(s)}개 — 다른 끝이 있을지도 몰라요` : '기억을 모두 모았어요 — 다른 끝이 기다리고 있어요' : `마지막 문이에요 · 권장 Lv${VR.lv} · 무기 강화 +15` }] : []), { name: '난이도', diffRow: true, lv: f.name, lvCol: f.col, desc: `방 ${f.rooms + 1}개 · ${f.extra ? `적 +${f.extra} · ` : ''}${f.elite[0] ? `정예 ${f.elite[0] >= 1 ? '방마다' : '가끔'} · ` : ''}체력 ×${f.hp} · 골드 ×${f.gold}  (Z)` }];
}
// 잡화점 균열 세트 2줄: 균열 숲이 열렸거나 조각이 있을 때만 (칸 고르기 · 맞추기)
function riftShopRows(s) {
  if (lockReason(s, DUNGEONS[0], 3) && !(s.rsh > 0)) return [];
  const sk = GSLOTS[TOWN.rsSlot || 0], dg = riftShopDg(s), k = RSET_KEYS.find(q => SETS[q].dg === dg) || RSET_KEYS[0], ok = s.rsh >= RSH.cost;
  const dgs = riftShopDgs(s), pickRow = dgs.length > 1 ? [{ name: '균열 세트 고르기', rsDgRow: true, lv: SETS[k].name, lvCol: '#c89cff', right: ['◀ ▶', '#c89cff'], desc: `Z로 세트를 바꿔요 · ${dgs.map(id => SETS[RSET_KEYS.find(q => SETS[q].dg === id)].name).join(' · ')}` }] : [];
  return [...pickRow, { name: '균열 세트 칸', rsRow: true, lv: GSLOT[sk].name, lvCol: '#c89cff', right: ['◀ ▶', '#c89cff'], desc: 'Z로 칸을 바꿔요 · 아래 줄에서 그 칸의 균열 세트를 맞춰요' },
    { name: '균열 세트 맞추기', rsBuy: true, nameCol: '#c89cff', lv: `조각 ${s.rsh} / ${RSH.cost}`, lvCol: ok ? '#c89cff' : '#7f8f88', right: [ok ? 'Enter ▶' : '모자라요', ok ? '#c89cff' : '#7f8f88'],
      desc: `${SETS[k].name} ${GSLOT[sk].name} 1개 · 장비 Lv${RIFT_GLV[dg]} · 균열 조각 ${RSH.cost}개 (균열 클리어 · 정예에서 얻어요)` }];
}
function townBuy() {
  const it = townItems()[TOWN.idx]; if (!it) return;
  if (it.rsDgRow) { const L = riftShopDgs(slot()), i = L.indexOf(riftShopDg(slot())); TOWN.rsDg = (i + 1) % L.length; sfx('coin'); return; }
  if (it.rsRow) { TOWN.rsSlot = ((TOWN.rsSlot || 0) + 1) % GSLOTS.length; sfx('coin'); return; }
  if (it.rsBuy) {
    const s = slot(); if (s.bag.length >= bagMax(s)) { townSay('가방이 가득 찼어요 — 장비 탭에서 정리해요', '#ff8a7a'); sfx('deny'); return; }
    if (s.rsh < RSH.cost) { townSay(`균열 조각이 ${RSH.cost - s.rsh}개 모자라요`, '#ff8a7a'); sfx('deny'); return; }
    const g = rshBuy(s, riftShopDg(s), GSLOTS[TOWN.rsSlot || 0]); writeSave(); townSay(`${g.n}을(를) 맞췄어요!`, RARITY[4].col); sfx('open'); achCheck(); return;
  }
  if (it.bagRow) { const s = slot(); if (s.gold < it.cost) { goldShort(s, it.cost); return; } bagGrow(s); townSay(`가방이 ${bagMax(s)}칸이 됐어요!`); TOWN.cheer = .9; sfx('open'); return; }
  if (it.diffRow) { TOWN.diff = (TOWN.diff + 1) % DIFFS.length; sfx('coin'); return; }
  if (it.protRow) { const P = PROT[it.protRow]; TOWN.prot[it.protRow] = !TOWN.prot[it.protRow]; townSay(TOWN.prot[it.protRow] ? `${P.name}를 켰어요 — +${P.from}부터 강화할 때 써요` : `${P.name}를 껐어요`, '#9fe8ff'); sfx('coin'); return; }
  if (it.blessRow) { TOWN.bless = !TOWN.bless; townSay(TOWN.bless ? '강화 축복을 켰어요 — 성공률이 오르고 골드가 두 배로 들어요' : '강화 축복을 껐어요', '#ffd84a'); sfx('coin'); return; }
  if (it.box && slot().bag.length >= bagMax(slot())) { townSay('가방이 가득 찼어요 — 장비 탭에서 정리해요', '#ff8a7a'); sfx('deny'); return; }
  if (TOWN.tab === JOB_TAB) { jobBuy(it); return; }
  if (it.slotKey) { const L = skAskList(); TOWN.skAsk = { key: it.slotKey, i: Math.max(0, L.findIndex(q => q.id === SK[it.slotKey])) }; sfx('coin'); return; }
  if (it.gacha) {
    const r = drawSkills(it.gacha);
    if (!r) { townSay(`골드가 ${(it.cost - slot().gold).toLocaleString()} G 모자라요`, '#ff8a7a'); sfx('deny'); return; }
    TOWN.gres = gresNew(r); sfx('open'); return;
  }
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
  if (it.forge) { TOWN.ham = { k: it.forge, ph: 'aim', t: 0 }; sfx('coin'); return; }   // 망치 타이밍 → forgeStrike에서 값을 내요
  s.gold -= it.cost; if (it.ess) s.ess -= it.ess; const m = it.buy(); writeSave();
  if (Array.isArray(m) && m[2] === 'box') { townSay(m[0], m[1]); TOWN.cheer = .9; sfx('open'); if (m[1] !== RARITY[0].col) sfx('clear'); return; }   // 상자 열기
  if (Array.isArray(m)) { townSay(m[0], m[1]); sfx('heavy'); sfx('deny'); return; }   // 강화 실패
  townSay(m); TOWN.cheer = .9; sfx(TOWN.tab === 0 ? 'heavy' : TOWN.tab === 2 ? 'potion' : 'coin');
}
// 전직 탭: 갈래 고르기 → 체험 → 시험(두 번 눌러 확인) → 이기면 확정
const JOB_CHANGE = 500000;   // 전직 변경서 값 (레벨 · 장비 · 스킬 그대로, 갈래만 바꿈)
function jobBuy(it) {
  const s = slot(), bs = JOBS[CH.id];
  if (it.jobRow !== undefined) {
    if (s.job) { townSay('이미 전직했어요 — 갈래는 바꿀 수 없어요', '#ffb05a'); sfx('deny'); return; }
    TOWN.jobSel = it.jobRow; TOWN.jobConfirm = 0; sfx('coin'); townSay(`${bs[it.jobRow].name} 선택 — 체험해 보고 시험을 치세요`, bs[it.jobRow].color); return;
  }
  if (it.jobAct === 'dojo') { JOB_TRY = s.job || bs[TOWN.jobSel || 0].id; sfx('door'); newGame(JOB_DG.dojo); return; }
  if (it.jobAct === 'change') {
    const other = bs.find(b => b.id !== s.job); if (!s.job || !other) return;
    if (s.gold < JOB_CHANGE) { townSay(`골드가 ${(JOB_CHANGE - s.gold).toLocaleString()} G 모자라요`, '#ff8a7a'); sfx('deny'); return; }
    if (!(TOWN.chgConfirm > 0)) { TOWN.chgConfirm = 4; townSay(`${other.name}(으)로 바꿀까요? 한 번 더 누르면 바꿔요`, '#ff6a8a'); sfx('deny'); return; }
    TOWN.chgConfirm = 0; s.gold -= JOB_CHANGE; s.job = other.id; JOB_TRY = ''; refreshMoves(); writeSave();
    townSay(`${other.name}(으)로 바꿨어요!`, other.color); TOWN.cheer = .9; sfx('clear'); return;
  }
  if (it.jobAct !== 'exam') return;
  if (it.locked) { townSay(`Lv${JOB_LV}이 되어야 시험을 칠 수 있어요`, '#ff8a7a'); sfx('deny'); return; }
  const b = bs[TOWN.jobSel || 0];
  if (!(TOWN.jobConfirm > 0)) { TOWN.jobConfirm = 4; townSay('되돌릴 수 없어요! 한 번 더 누르면 시험 시작', '#ff6a8a'); sfx('deny'); return; }
  TOWN.jobConfirm = 0; JOB_TRY = b.id; sfx('door'); newGame(JOB_DG.exam);
}
const setTab = i => { TOWN.tab = (i + NT) % NT; TOWN.idx = 0; TOWN.rf = null; TOWN.bx = null; TOWN.st = null; sfx('coin'); };
function townInput(dt) {
  TOWN.chgConfirm = Math.max(0, (TOWN.chgConfirm || 0) - dt);
  TOWN.msgT = Math.max(0, TOWN.msgT - dt); TOWN.cheer = Math.max(0, TOWN.cheer - dt); TOWN.hammer = Math.max(0, TOWN.hammer - dt); TOWN.bulkT = Math.max(0, (TOWN.bulkT || 0) - dt); TOWN.jobConfirm = Math.max(0, (TOWN.jobConfirm || 0) - dt); TOWN.bagT = Math.max(0, (TOWN.bagT || 0) - dt);
  if (TOWN.lockT > 0) { TOWN.lockT -= dt; return; }   // 이야기 · 엔딩을 막 끝냈을 때 잠깐 (story.js)
  if (memTownHook()) return;   // 이름을 잊은 두칠 · 스승의 기록 (memory.js)
  if (pressed.has('bag') && !TOWN.towerAsk && !TOWN.memAsk && !TOWN.ham && !TOWN.gres && !TOWN.skAsk) { bagKey(); return; }   // I 키 (bag.js)
  if (!TOWN.open) { villageInput(dt); return; }   // 창이 닫혀 있으면 걸어 다녀요 (village.js)
  if (TOWN.towerAsk) { towerAskInput(); return; }
  if (TOWN.memAsk) { memAskInput(); return; }
  if (TOWN.ham) { forgeInput(dt); return; }
  if (TOWN.gres) { gresInput(dt); return; }
  if (TOWN.skAsk) { skAskInput(); return; }
  if (TOWN.bx) { boxInput(dt); return; }   // 전리품 상자 (box.js)
  if (TOWN.st) { stInput(dt); return; }   // 창고 (bag.js)
  if (pressed.has('menu')) { closeTown(); return; }
  if (TOWN.tab === GEAR_TAB) { gearInput(); return; }
  if (TOWN.tab === REC_TAB) { recInput(); return; }
  if (TOWN.tab === QUEST_TAB) { questInput(); return; }   // quest.js
  if (pressed.has('left') || pressed.has('right')) setTab(TOWN.tab + (pressed.has('left') ? -1 : 1));
  const n = townItems().length;
  if (pressed.has('up')) TOWN.idx = (TOWN.idx + n - 1) % n;
  if (pressed.has('down')) TOWN.idx = (TOWN.idx + 1) % n;
  if (pressed.has('atk') || pressed.has('start')) townBuy();
  else if (pressed.has('jump') || pressed.has('pause') || pressed.has('char')) townBack();
}
const TP = { x: 500, y: 74, w: 432, tabH: 42, itemY: 128, itemH: 64, gap: 6 };
// 줄이 6개 이상이면(던전 5곳 + 난이도) 줄을 조금 낮게 그려서 판 안에 들어가게 해요
const tpRow = n => n > 11 ? { h: 26, g: 1, a: 18, b: 0 } : TOWN.tab === DG_TAB && n > 9 ? (n > 10 ? { h: 27, g: 2, a: 19, b: 0 } : { h: 30, g: 2, a: 21, b: 0 }) : n > 10 && TOWN.tab !== GEAR_TAB ? { h: 30, g: 2, a: 13, b: 26 } : n > 8 && TOWN.tab !== GEAR_TAB ? { h: 33, g: 2, a: 15, b: 29 } : n > 7 && TOWN.tab !== GEAR_TAB ? { h: 40, g: 3, a: 17, b: 34 } : n > 6 && TOWN.tab !== GEAR_TAB ? { h: 44, g: 3, a: 19, b: 37 } : (n > 5 || TOWN.tab === 0 || TOWN.tab === JOB_TAB) && TOWN.tab !== GEAR_TAB ? { h: 50, g: 4, a: 22, b: 42 } : { h: TP.itemH, g: TP.gap, a: 27, b: 50 };
function townClick(lx, ly) {
  if (!TOWN.open) { villageClick(lx, ly); return; }
  if (TOWN.towerAsk) { towerAskClick(lx, ly); return; }
  if (TOWN.memAsk) { memAskClick(lx, ly); return; }
  if (TOWN.ham) { forgeKey('atk'); return; }
  if (TOWN.gres) { gresKey('atk'); return; }
  if (TOWN.skAsk) { skAskClick(lx, ly); return; }
  if (TOWN.bx) { boxClick(lx, ly); return; }
  if (TOWN.st) { stClick(lx, ly); return; }
  if (vHit(VMB, lx, ly)) { closeTown(); return; }
  for (let i = 0; i < NT; i++) { const x = TP.x + i * TP.w / NT; if (lx >= x && lx < x + TP.w / NT && ly >= TP.y && ly < TP.y + TP.tabH) { if (TOWN.tab !== i) setTab(i); return; } }
  if (TOWN.tab === GEAR_TAB) { if (gearClick(lx, ly)) return; }
  if (TOWN.tab === REC_TAB) { if (recClick(lx, ly)) return; }
  if (TOWN.tab === QUEST_TAB) { if (questClick(lx, ly)) return; }
  const items = townItems();
  const R = tpRow(items.length); for (let i = 0; i < items.length; i++) { const y = TP.itemY + i * (R.h + R.g); if (lx >= TP.x && lx < TP.x + TP.w && ly >= y && ly < y + R.h) { if (TOWN.idx === i) townBuy(); else TOWN.idx = i; return; } }
}
// 마을 그림 (도트 화면 위, 화면 고정): 고른 가게 건물과 그 앞에 선 캐릭터
const TOWN_IMG = ['town_forge', 'town_training', 'town_shop', 'town_gate'].map(bgImg);
// 간판 자리 (그림 픽셀): [가운데 x, 가운데 y, 너비]
const TOWN_SIGN = [[181, 91, 45], [155, 74, 32], [159, 67, 35], [104, 21, 55]];
const townRect = i => { const im = TOWN_IMG[i], w = im.width / SC, h = im.height / SC; return { x: 240 - w / 2, y: 414 - h, w, h }; };
function drawTownWorld(t) {
  if (!TOWN.open) { drawVillage(t); return; }
  const bx = 240, by = 318, tab = bIdx(TOWN.tab), im = TOWN_IMG[tab];
  if (fullTab(tab)) { ctx.fillStyle = 'rgba(6,16,20,.6)'; ctx.fillRect(0, 0, W, H); return; }
  if (im.complete && im.naturalWidth) {
    ctx.fillStyle = 'rgba(6,16,20,.42)'; ctx.fillRect(0, 0, W, H);
    const r = townRect(tab), gl = ctx.createRadialGradient(bx, by - 40, 20, bx, by - 40, 260);
    gl.addColorStop(0, 'rgba(255,190,110,.20)'); gl.addColorStop(1, 'rgba(255,190,110,0)'); ctx.fillStyle = gl; ctx.fillRect(bx - 280, by - 320, 560, 480);
    ell(bx, r.y + r.h - 4, r.w * .48, 12, 'rgba(0,0,0,.35)');
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(im, Math.round(r.x * SC) / SC, Math.round(r.y * SC) / SC, r.w, r.h); ctx.restore();
    if (tab === 0 && TOWN.hammer > 0) for (let i = 0; i < 4; i++) circ(r.x + 120 / SC + rand(-14, 14), r.y + 124 / SC - rand(0, 26), 2, '#ffd27a');
    drawTownHero(t, tab); return;
  }
  ctx.fillStyle = 'rgba(6,20,18,.35)'; ctx.fillRect(0, 0, W, H);
  // 바닥 길
  ctx.fillStyle = 'rgba(40,34,26,.55)'; ctx.fillRect(0, by - 4, 480, 150);
  for (let i = 0; i < 9; i++) rr(10 + i * 54 + (i % 2) * 12, by + 30 + (i % 3) * 34, 34, 10, 3, 'rgba(90,78,58,.45)');
  const glow = (x, y, r, a) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,190,90,${a})`); g.addColorStop(1, 'rgba(255,190,90,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
  if (tab < 3) {
    const roof = ['#6a2a1e', '#2a4a6a', '#2f5a34'][tab], wall = '#3b2c22';
    rr(bx - 150, by - 160, 300, 160, 3, wall);
    for (let i = 0; i < 7; i++) ctx.fillStyle = 'rgba(0,0,0,.18)', ctx.fillRect(bx - 150, by - 150 + i * 22, 300, 2);
    rr(bx - 160, by - 6, 320, 8, 2, '#2a1f18');
    poly(roof, [[bx - 175, by - 156], [bx, by - 236], [bx + 175, by - 156]]);
    poly('rgba(0,0,0,.25)', [[bx - 175, by - 156], [bx + 175, by - 156], [bx + 165, by - 146], [bx - 165, by - 146]]);
    rr(bx - 26, by - 86, 52, 86, 4, '#1c140f'); rr(bx - 22, by - 82, 44, 82, 3, '#4a3424'); circ(bx + 12, by - 40, 3, '#c9a25a');
    for (const wx of [bx - 100, bx + 70]) { const f = .8 + .2 * Math.sin(t * 3 + wx); glow(wx + 15, by - 92, 70, .25 * f); rr(wx, by - 112, 30, 36, 3, '#1c140f'); rr(wx + 3, by - 109, 24, 30, 2, `rgba(255,${190 + 30 * f | 0},110,1)`); ctx.fillStyle = '#1c140f'; ctx.fillRect(wx + 14, by - 109, 2, 30); ctx.fillRect(wx + 3, by - 95, 24, 2); }
    rr(bx - 70, by - 196, 140, 32, 5, '#2a1f18'); rr(bx - 66, by - 192, 132, 24, 4, '#6b4a2e');
    if (tab === 0) {
      rr(bx + 92, by - 270, 30, 90, 2, '#2e2a28');
      for (let i = 0; i < 5; i++) { const k = (t * .35 + i / 5) % 1; ctx.fillStyle = `rgba(150,150,150,${.35 * (1 - k)})`; ctx.beginPath(); ctx.arc(bx + 107 + Math.sin(k * 6 + i) * 10, by - 276 - k * 120, 10 + k * 22, 0, 7); ctx.fill(); }
      const f = .7 + .3 * Math.sin(t * 11) * Math.sin(t * 7); glow(bx - 170, by + 60, 120, .35 * f + TOWN.hammer * .5);
      poly('#2b2b30', [[bx - 200, by + 40], [bx - 140, by + 40], [bx - 150, by + 52], [bx - 190, by + 52]]); rr(bx - 182, by + 52, 24, 26, 2, '#232328'); rr(bx - 196, by + 76, 52, 8, 2, '#232328');
      if (TOWN.hammer > 0) for (let i = 0; i < 3; i++) circ(bx - 170 + rand(-20, 20), by + 30 - rand(0, 30), 2, '#ffd27a');
    } else if (tab === 1) {
      rr(bx - 174, by + 6, 8, 80, 2, '#5a3d24'); rr(bx - 196, by + 26, 52, 7, 2, '#5a3d24'); circ(bx - 170, by - 4, 14, '#7a5a34'); rr(bx - 182, by + 36, 24, 34, 4, '#8a6a3e');
      ctx.strokeStyle = '#b0302a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bx - 182, by + 44); ctx.lineTo(bx - 158, by + 60); ctx.stroke();
      for (const sx of [-130, 130]) { rr(bx + sx - 3, by - 150, 6, 120, 2, '#3a2a1e'); poly('#2a4a8a', [[bx + sx + 3, by - 146], [bx + sx + 40, by - 140 + Math.sin(t * 2 + sx) * 3], [bx + sx + 3, by - 104]]); }
    } else {
      for (let i = 0; i < 8; i++) poly(i % 2 ? '#e8dcc0' : '#2f7a3a', [[bx - 160 + i * 40, by - 150], [bx - 120 + i * 40, by - 150], [bx - 116 + i * 40, by - 124], [bx - 164 + i * 40, by - 124]]);
      rr(bx - 205, by + 40, 70, 40, 3, '#5a3d24'); rr(bx - 209, by + 36, 78, 8, 2, '#6b4a2e');
      [['#ff5a4a', -195], ['#4aa8ff', -175], ['#ff5a4a', -155]].forEach(([c, dx]) => { circ(bx + dx, by + 28, 7, '#d8e8f0'); circ(bx + dx, by + 29, 5.5, c); rr(bx + dx - 2, by + 16, 4, 6, 1, '#c9a25a'); });
    }
    for (const lx of [bx - 190, bx + 190]) { const f = .8 + .2 * Math.sin(t * 9 + lx); rr(lx - 2, by - 130, 4, 130, 1, '#2a1f18'); glow(lx, by - 136, 90, .35 * f); rr(lx - 7, by - 146, 14, 16, 3, '#2a1f18'); rr(lx - 5, by - 144, 10, 12, 2, '#ffcf6a'); }
  } else {
    // 던전 입구: 나무 아치와 횃불
    const gx = 240;
    rr(gx - 140, by - 200, 30, 220, 3, '#3a2a1e'); rr(gx + 110, by - 200, 30, 220, 3, '#3a2a1e');
    rr(gx - 160, by - 220, 320, 34, 4, '#2a1f18'); rr(gx - 152, by - 214, 304, 22, 3, '#5a3d24');
    const g = ctx.createLinearGradient(0, by - 186, 0, by + 20); g.addColorStop(0, 'rgba(0,0,0,.8)'); g.addColorStop(1, 'rgba(0,0,0,.15)'); ctx.fillStyle = g; ctx.fillRect(gx - 110, by - 186, 220, 206);
    for (let i = 0; i < 6; i++) { const ex = gx - 80 + hash(i) * 160, ey = by - 120 + hash(i + 9) * 80, b = Math.sin(t * 2 + i * 3) > .6; if (b) { circ(ex, ey, 2, '#ffde5a'); circ(ex + 8, ey, 2, '#ffde5a'); } }
    for (const lx of [gx - 170, gx + 170]) { const f = .75 + .25 * Math.sin(t * 13 + lx) * Math.sin(t * 5); glow(lx, by - 120, 120, .45 * f); rr(lx - 4, by - 110, 8, 110, 2, '#2a1f18'); poly('#ff9a2a', [[lx - 9, by - 112], [lx, by - 138 - 6 * f], [lx + 9, by - 112]]); poly('#ffe27a', [[lx - 4, by - 112], [lx, by - 126 - 4 * f], [lx + 4, by - 112]]); }
  }
  drawTownHero(t, tab);
}
function drawTownHero(t, tab) {
  const id = CH.id, hx = tab === 3 ? 240 : 425, hy = 318 + 112;
  ell(hx, hy, 30, 7, 'rgba(0,0,0,.4)');
  if (imgReady(id)) {
    const rows = SHEETS[id], f = TOWN.cheer > 0 && rows.victory ? ['victory', clamp(Math.floor((.9 - TOWN.cheer) / .9 * rows.victory.length * 1.4), 0, rows.victory.length - 1)] : ['idle', Math.floor(t * 8) % rows.idle.length];
    drawHeroSprite(id, jobFrame(f), hx, hy, tab === 3 ? 1 : -1, 1, false, null, 0, 1, dyeOf(slot()));
  }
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
  const b = slot().tower; ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, W, H);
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
  const s = slot(), m = jobBase(CH, id, curJob()), q = s.skl[id] || { lv: 1, pc: 0 }, r = skRar(CH, id), ok0 = origKey(CH, id);
  return { id, name: m.name, icon: m.icon, r, lv: q.lv, pc: q.pc, need: skNeed(CH, id, q.lv), cd: (m.cd * (1 - .06 * (q.lv - 1))).toFixed(1), mp: m.mp, up: m.upTxt || {},
    traits: ok0 ? traitsFor(CH.id, id, curJob()).map((t, i) => ({ ...t, L: TRAIT_LV[ok0][i] })) : [], at: SKEYS.find(k => SK[k] === id) };
}
// 수련장 칸 바꾸기 창: 가진 스킬 목록 (등급 높은 것부터)
const skAskList = () => Object.keys(slot().skl).filter(id => CH.moves[id]).map(skInfo).sort((a, b) => b.r - a.r || (a.at ? SKEYS.indexOf(a.at) : 9) - (b.at ? SKEYS.indexOf(b.at) : 9));
const SA = { x: W / 2 - 330, y: 56, w: 660, h: 430, rh: 38 };
// 고르기 창 i번째 줄 자리 (n줄)
const saRow = (i, n) => { const rh = Math.min(SA.rh, Math.floor((SA.h - 72) / Math.max(1, n))); return { y: SA.y + 64 + i * rh, h: rh - 4, rh }; };   // 줄이 많으면 조금 낮게
function skAskPick(i) {
  const A = TOWN.skAsk, q = skAskList()[i]; if (!q) return;
  const was = SK[A.key]; setLoad(A.key, q.id); TOWN.skAsk = null; sfx('coin');
  townSay(q.id === was ? `${A.key} 칸은 그대로 ${q.name}` : `${A.key} 칸에 ${q.name}을(를) 끼웠어요`, '#9fd3ff');
}
function skAskInput() {
  const A = TOWN.skAsk, n = skAskList().length;
  if (pressed.has('up')) { A.i = (A.i + n - 1) % n; sfx('coin'); }
  if (pressed.has('down')) { A.i = (A.i + 1) % n; sfx('coin'); }
  if (pressed.has('atk') || pressed.has('start')) skAskPick(A.i);
  else if (pressed.has('jump') || pressed.has('pause') || pressed.has('char')) TOWN.skAsk = null;
}
function skAskClick(lx, ly) {
  const L = skAskList(); for (let i = 0; i < L.length; i++) { const { y, h } = saRow(i, L.length); if (lx >= SA.x + 16 && lx <= SA.x + 300 && ly >= y && ly < y + h) { if (TOWN.skAsk.i === i) skAskPick(i); else TOWN.skAsk.i = i; return; } }
  if (lx < SA.x || lx > SA.x + SA.w || ly < SA.y || ly > SA.y + SA.h) TOWN.skAsk = null;
}
function drawSkAsk() {
  const A = TOWN.skAsk, L = skAskList(), cur = L[A.i] || L[0], s = slot();
  ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, W, H);
  rr(SA.x, SA.y, SA.w, SA.h, 14, 'rgba(8,16,26,.97)'); ctx.strokeStyle = '#9fd3ff'; ctx.lineWidth = 2; ctx.strokeRect(SA.x + 1, SA.y + 1, SA.w - 2, SA.h - 2);
  ctx.textAlign = 'left'; bigText(`${A.key} 칸에 끼울 스킬`, SA.x + 20, SA.y + 38, 22, '#e6f4ff', '#10243a');
  ctx.font = `12px ${FONT}`; ctx.fillStyle = '#9fb3aa'; ctx.textAlign = 'right'; ctx.fillText('↑↓ 고르기 · Z 끼우기 · X 닫기', SA.x + SA.w - 18, SA.y + 34);
  L.forEach((q, i) => {
    const { y, h, rh } = saRow(i, L.length), on = i === A.i, col = SK_RAR[q.r].col;
    rr(SA.x + 16, y, 284, h, 7, on ? 'rgba(40,64,90,.95)' : 'rgba(16,26,38,.9)'); ctx.strokeStyle = on ? '#e6f4ff' : col; ctx.globalAlpha = on ? 1 : .55; ctx.lineWidth = 1.5; ctx.strokeRect(SA.x + 16.5, y + .5, 283, h - 1); ctx.globalAlpha = 1;
    ctx.save(); ctx.translate(SA.x + 34, y + h / 2); ctx.scale(.5, .5); skillIcon(q.icon, 0, 0); ctx.restore();
    ctx.textAlign = 'left'; ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = col; ctx.fillText(q.name, SA.x + 56, y + h / 2 + 5);
    ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = '#ffd84a'; ctx.fillText('Lv' + q.lv, SA.x + 60 + ctx.measureText(q.name).width * 1.15, y + h / 2 + 5);
    if (q.at) { ctx.textAlign = 'right'; ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = q.at === A.key ? '#9fffe0' : '#8fa39a'; ctx.fillText(`${q.at} 칸`, SA.x + 290, y + h / 2 + 5); }
  });
  if (!cur) return;
  const x = SA.x + 318, w = SA.w - 334, col = SK_RAR[cur.r].col; let y = SA.y + 64;
  rr(x, y, w, SA.h - 80, 10, 'rgba(16,26,38,.9)');
  ctx.save(); ctx.translate(x + 34, y + 36); ctx.scale(.8, .8); skillIcon(cur.icon, 0, 0); ctx.restore();
  ctx.textAlign = 'left'; ctx.font = `bold 19px ${FONT}`; ctx.fillStyle = col; ctx.fillText(cur.name, x + 66, y + 30);
  ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = '#cfe0d8'; ctx.fillText(`${SK_RAR[cur.r].n} · Lv${cur.lv} · MP ${cur.mp} · 쿨타임 ${cur.cd}초`, x + 66, y + 52);
  y += 76; ctx.fillStyle = '#9fb3aa'; ctx.font = `12px ${FONT}`; ctx.fillText(cur.lv >= 5 ? '최대 레벨 — 또 나오면 정수로 바꿔 줘요' : `조각 ${cur.pc} / ${cur.need} — 같은 스킬을 뽑으면 쌓여요`, x + 14, y);
  rr(x + 14, y + 8, w - 28, 8, 4, 'rgba(0,0,0,.5)'); rr(x + 14, y + 8, (w - 28) * (cur.lv >= 5 ? 1 : clamp(cur.pc / cur.need, 0, 1)), 8, 4, col);
  y += 42; ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = '#cfe0d8'; ctx.fillText(`피해 +${15 * (cur.lv - 1)}% (레벨마다 +15% · 쿨타임 -6%)`, x + 14, y);
  [3, 5].forEach(Lv => { if (!cur.up[Lv]) return; y += 24; const got = cur.lv >= Lv; ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = got ? '#ffd84a' : '#6f8580'; ctx.fillText(`${got ? '★' : '☆'} Lv${Lv}`, x + 14, y); ctx.font = `13px ${FONT}`; ctx.fillStyle = got ? '#f4fbf6' : '#8fa39a'; ctx.fillText(cur.up[Lv], x + 70, y); });
  cur.traits.forEach(tr => { y += 24; const got = s.lv >= tr.L; ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = got ? '#ff9ad0' : '#6f8580'; ctx.fillText(`${got ? '◆' : '◇'} 특성 Lv${tr.L}`, x + 14, y); ctx.font = `13px ${FONT}`; ctx.fillStyle = got ? '#f4fbf6' : '#8fa39a'; ctx.fillText(tr.n, x + 104, y); ctx.font = `11px ${FONT}`; ctx.fillStyle = '#8fa39a'; y += 16; ctx.fillText(tr.d, x + 104, y); });
}
// 뽑기 결과: 카드 1장 또는 10장(5×2)
function drawTown(t) {
  if (!TOWN.open) { drawVillageUI(t); return; }
  const s = slot(), items = townItems();
  // 왼쪽 위: 캐릭터 정보
  { const T = titleOf(s); if (T) { ctx.textAlign = 'left'; ctx.font = `bold 13px ${FONT}`; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; const tt = `${T.star ? '★ ' : ''}「${T.n}」`; ctx.strokeText(tt, 24, 17); ctx.fillStyle = '#ffd24a'; ctx.fillText(tt, 24, 17); } }   // 칭호 (records.js)
  ctx.textAlign = 'left'; bigText(`${heroName()}`, 26, 46, 30, '#fff1dc'); const nw = ctx.measureText(heroName()).width;
  ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = jobColor(); ctx.fillText(jobName(), 36 + nw, 46);
  { const jw = ctx.measureText(jobName()).width, x = 48 + nw + jw, full = s.lv >= LV_MAX, need = xpNeed(s.lv);
    ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#ffd84a'; ctx.fillText(`Lv${s.lv}`, x, 46);
    const bx = x + ctx.measureText(`Lv${s.lv}`).width + 8; rr(bx, 37, 90, 8, 4, 'rgba(0,0,0,.55)'); rr(bx, 37, 90 * (full ? 1 : clamp(s.xp / need, 0, 1)), 8, 4, full ? '#ffd84a' : '#8fd8ff');
    ctx.font = `11px ${FONT}`; ctx.fillStyle = '#cfe0d8'; ctx.fillText(full ? 'MAX' : `${s.xp}/${need}`, bx + 96, 46); }
  ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = '#cfe0d8';
  const st = [`공격력 ×${atkMul().toFixed(2)}  ·  치명타 ${critRate()}% (피해 +${critDmg()}%)`, `최대 HP ${Math.round(CHARS[CH.id].stats.hp * hpMul())}  ·  받는 피해 -${Math.round(100 - 100 * defMul())}%`, `물약  Q ${s.pot.hp}개  ·  W ${s.pot.mp}개   ·   정수 ${s.ess}`];
  st.forEach((v, i) => { ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.strokeText(v, 28, 72 + i * 20); ctx.fillText(v, 28, 72 + i * 20); });
  // 간판
  const sign = fullTab(TOWN.tab) ? '' : bIdx(TOWN.tab) < 3 ? TABS[bIdx(TOWN.tab)][0] : (TOWN.idx === DUNGEONS.length ? '도전의 탑' : (townItems()[TOWN.idx] || {}).memory ? '기억의 균열' : (townItems()[TOWN.idx] || {}).soon ? '공허의 틈' : DUNGEONS[TOWN.idx < DUNGEONS.length ? TOWN.idx : TOWN.dg].name), tim = TOWN_IMG[bIdx(TOWN.tab)];
  ctx.textAlign = 'center';
  if (!sign) {}
  else if (tim.complete && tim.naturalWidth) {
    const r = townRect(bIdx(TOWN.tab)), [sx, sy, sw] = TOWN_SIGN[bIdx(TOWN.tab)], fs = Math.min(18, sw / SC / (sign.length * 1.08));
    ctx.font = `bold ${fs}px ${FONT}`; ctx.lineWidth = 3; ctx.strokeStyle = '#2a1a0e'; ctx.strokeText(sign, r.x + sx / SC, r.y + sy / SC + fs * .36); ctx.fillStyle = '#ffe9c4'; ctx.fillText(sign, r.x + sx / SC, r.y + sy / SC + fs * .36);
  } else if (bIdx(TOWN.tab) < 3) bigText(sign, 240, 318 - 173, 20, '#ffe9c4', '#2a1f18');
  else bigText(sign, 240, 318 - 196, 20, '#ffe9c4', '#2a1f18');
  // 오른쪽: 메뉴
  ctx.textAlign = 'right'; bigText(`${s.gold.toLocaleString()} G`, TP.x + TP.w, 52, 24, '#ffd84a');
  rr(TP.x - 8, TP.y - 8, TP.w + 16, TOWN.tab === GEAR_TAB ? 436 : TOWN.tab === REC_TAB || TOWN.tab === QUEST_TAB ? 58 : 392, 12, 'rgba(3,10,8,.82)');
  const tw = TP.w / NT;
  TABS.forEach(([nm, c], i) => {
    const x = TP.x + i * tw, on = i === TOWN.tab;
    rr(x + 2, TP.y, tw - 4, TP.tabH, 8, on ? 'rgba(40,64,56,.95)' : 'rgba(14,26,22,.9)');
    if (on) { ctx.fillStyle = c; ctx.fillRect(x + 10, TP.y + TP.tabH - 4, tw - 20, 3); }
    ctx.textAlign = 'center'; ctx.font = `bold 16px ${FONT}`; ctx.fillStyle = on ? '#fff1dc' : '#8fa39a'; ctx.fillText(nm, x + tw / 2, TP.y + 27);
    if (i === GEAR_TAB && boxCount(s)) { circ(x + tw - 9, TP.y + 8, 7, '#ffcf3a'); ctx.font = `bold 12px ${FONT}`; ctx.fillStyle = '#3a2408'; ctx.fillText('!', x + tw - 9, TP.y + 12); }   // 안 연 상자
  });
  if (TOWN.tab === GEAR_TAB) { drawGearTab(t); return; }
  if (TOWN.tab === REC_TAB) { drawRecTab(t); return; }
  if (TOWN.tab === QUEST_TAB) { drawQuestTab(t); return; }
  const R = tpRow(items.length), cur = items[TOWN.idx], PB = TP.y + 376;   // PB: 오른쪽 창 안쪽 바닥
  // 전직 탭 스킬 상자: 줄 아래에 자리가 있으면 거기, 없으면(전직 뒤) 갈래 줄 바로 밑에 띄워 나머지 줄을 덮어요
  const nb = JOBS[CH.id].length, jobBox = TOWN.tab === JOB_TAB && (!s.job || (cur && cur.jobRow !== undefined));
  const below = TP.itemY + items.length * (R.h + R.g) + 2, jobPop = jobBox && below + 86 > PB;
  items.forEach((it, i) => {
    if (jobPop && i >= nb) return;
    const y = TP.itemY + i * (R.h + R.g), on = i === TOWN.idx, poor = !it.go && !it.max && (s.gold < it.cost || (it.ess && s.ess < it.ess));
    rr(TP.x, y, TP.w, R.h, 9, on ? 'rgba(34,58,50,.96)' : 'rgba(12,24,20,.9)');
    if (on) { ctx.strokeStyle = TABS[TOWN.tab][1]; ctx.lineWidth = 2; ctx.strokeRect(TP.x + 1, y + 1, TP.w - 2, R.h - 2); }
    let tx = TP.x + 16;
    if (it.icon) { const z = Math.min(46, R.h - 8), k = z / 46; rr(TP.x + 8, y + (R.h - z) / 2, z, z, 7, '#1e3a4f'); ctx.save(); ctx.translate(TP.x + 8 + z / 2, y + R.h / 2); ctx.scale(.8 * k, .8 * k); skillIcon(it.icon, 0, 0); ctx.restore(); tx = TP.x + z + 18; }
    if (it.gacha) { const z = R.h - 8, cx = TP.x + 8 + z / 2, cy = y + R.h / 2; rr(TP.x + 8, y + 4, z, z, 6, '#1e2a4f'); for (let j = 0; j < (it.gacha > 1 ? 3 : 1); j++) { rr(cx - 8 + j * 4 - (it.gacha > 1 ? 4 : 0), cy - 12 + j * 2, 16, 22, 3, ['#9fd3ff', '#c77dff', '#ffa53a'][j]); rr(cx - 6 + j * 4 - (it.gacha > 1 ? 4 : 0), cy - 10 + j * 2, 12, 18, 2, '#22304f'); } tx = TP.x + z + 18; }
    if (it.pot) { const z = Math.min(46, R.h - 8), k = z / 46; rr(TP.x + 8, y + (R.h - z) / 2, z, z, 6, '#2a2318'); ctx.save(); ctx.translate(TP.x + 8 + z / 2, y + R.h / 2 + 2 * k); ctx.scale(k, k); potionIcon(0, 0, it.pot === 'hp' ? '#ff5a4a' : '#4aa8ff', 1); ctx.restore(); tx = TP.x + z + 18; }
    if (it.box || it.scroll || it.bagRow) {   // 상자 · 주문서 · 가방 (줄이 낮으면 그림도 줄여요)
      const z = R.h - 8, cx = TP.x + 8 + z / 2, cy = y + R.h / 2, k = Math.min(1, z / 28); rr(TP.x + 8, y + 4, z, z, 6, '#2a2318'); ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k);
      if (it.box) { rr(-12, -6, 24, 15, 2, '#6b4626'); rr(-13, -10, 26, 7, 2, it.box.col); rr(-2, -5, 4, 6, 1, '#ffe9a0'); }
      else if (it.scroll) { rr(-9, -11, 18, 22, 2, '#f0e2c0'); rr(-11, -13, 22, 4, 2, '#b08a5a'); rr(-11, 9, 22, 4, 2, '#b08a5a'); rr(-5, -4, 10, 2, 1, it.scroll.col); rr(-5, 1, 10, 2, 1, it.scroll.col); }
      else { rr(-5, -13, 10, 6, 3, '#6b4626'); rr(-3, -11, 6, 4, 2, '#2a2318'); rr(-11, -8, 22, 20, 5, '#a8733c'); rr(-11, -8, 22, 9, 4, '#c8925a'); rr(-2, -2, 4, 6, 1, '#ffe9a0'); }
      ctx.restore(); tx = TP.x + z + 18;
    }
    if (it.gear) { rr(TP.x + 8, y + 4, R.h - 8, R.h - 8, 6, 'rgba(20,34,30,.95)'); gearIcon(it.gear.s, TP.x + 8 + (R.h - 8) / 2, y + R.h / 2, Math.min(.6, (R.h - 8) / 46), RARITY[it.gear.r].col, it.gear.ch, it.gear.lv); tx = TP.x + R.h + 6; }
    const sm = R.h < 38;   // 대장간 10줄처럼 촘촘한 줄은 글자를 줄여요
    ctx.textAlign = 'left'; ctx.font = `bold ${sm ? 15 : 18}px ${FONT}`; ctx.fillStyle = it.nameCol || '#fff1dc'; ctx.fillText(it.name, tx, y + R.a);
    if (it.lv) { ctx.font = `bold ${sm ? 14 : 16}px ${FONT}`; ctx.fillStyle = it.lvCol || TABS[TOWN.tab][1]; ctx.fillText(it.lv, tx + ctx.measureText(it.name).width * 1.15 + 14, y + R.a); }
    ctx.fillStyle = '#b9ccc3';
    if (!R.b) { if (on) { rr(TP.x - 8, TP.y + 390, TP.w + 16, 28, 8, 'rgba(3,10,8,.88)'); ctx.fillStyle = '#dfeee6'; fitText(it.desc, TP.x + 6, TP.y + 409, TP.w - 12, 13, 10); } }   // 줄이 많으면 설명은 고른 줄 것만 아래에
    else fitText(it.desc, tx, y + R.b, TP.x + TP.w - 8 - tx, sm ? 12 : 13, sm ? 10 : 11);
    ctx.textAlign = 'right'; ctx.font = `bold ${sm ? 14 : 16}px ${FONT}`;
    if (it.right) { ctx.fillStyle = it.right[1]; if (on && it.right[0].includes('▶')) ctx.globalAlpha = .6 + .4 * Math.sin(t * 4); ctx.fillText(it.right[0], TP.x + TP.w - 14, y + R.a); ctx.globalAlpha = 1; }
    else if (it.go && it.locked) { ctx.fillStyle = '#7f8f88'; ctx.fillText('잠김', TP.x + TP.w - 14, y + R.a); }
    else if (it.go) { ctx.globalAlpha = on ? .6 + .4 * Math.sin(t * 4) : .5; ctx.fillStyle = '#ffb05a'; ctx.fillText('Enter ▶', TP.x + TP.w - 14, y + R.a); ctx.globalAlpha = 1; }
    else if (it.diffRow) { ctx.fillStyle = it.lvCol; ctx.fillText('◀ ▶', TP.x + TP.w - 14, y + R.a); }
    else if (it.max) { ctx.fillStyle = '#9fffe0'; ctx.fillText('MAX', TP.x + TP.w - 14, y + R.a); }
    else { ctx.fillStyle = poor ? '#ff8a7a' : '#ffd84a'; ctx.fillText(`${it.cost.toLocaleString()} G`, TP.x + TP.w - 14, y + R.a); }
  });
  if (jobBox) { // 전직한 뒤엔 갈래 줄을 가리킬 때만 · 고른(또는 가리킨) 갈래의 바뀌는 스킬
    const bs = JOBS[CH.id], b = cur && cur.jobRow !== undefined ? bs[cur.jobRow] : (jobOf(CH.id, s.job) || bs[TOWN.jobSel || 0]);
    const y0 = jobPop ? TP.itemY + nb * (R.h + R.g) + 2 : below, L = (b.basic ? [['Z', '기본공격', b.basic]] : []).concat(b.skills), gap = L.length > 4 ? 16 : 18;
    rr(TP.x, y0, TP.w, jobPop ? PB - y0 : 86, 9, jobPop ? 'rgba(10,20,17,.98)' : 'rgba(12,24,20,.9)');
    if (jobPop) { ctx.strokeStyle = b.color; ctx.lineWidth = 1.5; ctx.strokeRect(TP.x + 1, y0 + 1, TP.w - 2, PB - y0 - 2); }
    L.forEach(([k, n, d], i) => {
      const y = y0 + 17 + i * gap; ctx.textAlign = 'left'; ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = b.color; ctx.fillText(k, TP.x + 14, y);
      ctx.fillStyle = '#fff1dc'; ctx.fillText(n, TP.x + 34, y); const nw = ctx.measureText(n).width;
      ctx.font = `12px ${FONT}`; ctx.fillStyle = '#b9ccc3'; ctx.fillText(d, TP.x + 44 + nw, y);
    });
  }
  if (TOWN.msgT > 0) {
    ctx.save(); ctx.globalAlpha = clamp(TOWN.msgT * 2, 0, 1); ctx.textAlign = 'center';
    bigText(TOWN.msg, TP.x + TP.w / 2, TOWN.tab === 1 || TOWN.tab === JOB_TAB ? 470 : townItems().length > 9 ? 499 : townItems().length > 5 ? 486 : 440, 18, TOWN.msgC, '#06201a'); ctx.restore();
  }
  ctx.textAlign = 'center'; ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = '#cfe0d8';
  const help = '← → 가게   ·   ↑ ↓ 고르기   ·   Z / Enter 사기·입장   ·   X 닫기   ·   C 캐릭터 고르기';
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; if (!(TOWN.msgT > 0 && items.length > 9)) { ctx.strokeText(help, W / 2, 514); ctx.fillText(help, W / 2, 514); }   // 줄이 많으면 알림 자리와 겹쳐요
}


/* ───────── 장비 탭: 착용 7칸 + 가방 24~48칸(네 줄씩 보임, bag.js) + 비교 카드 ───────── */
// 칸 번호: 0~6 착용 (GSLOTS 순서), 7~ 가방
const NEQ = GSLOTS.length;
const GL = { eqX: TP.x + 9, eqY: 140, eqS: 54, eqG: 6, bagX: TP.x + 15, bagY: 236, bS: 62, bG: 6, cols: 6, rows: 4 };
const gCell = i => i < NEQ ? { x: GL.eqX + i * (GL.eqS + GL.eqG), y: GL.eqY + (64 - GL.eqS) / 2, s: GL.eqS }
  : { x: GL.bagX + ((i - NEQ) % GL.cols) * (GL.bS + GL.bG), y: GL.bagY + (Math.floor((i - NEQ) / GL.cols) - bagTop()) * (GL.bS + GL.bG), s: GL.bS };
const gAt = i => { const sl = slot(); return i < NEQ ? sl.eq[GSLOTS[i]] : sl.bag[i - NEQ]; };
// 아래쪽 버튼 (왼쪽 카드 밑)
const GBTN = [{ k: 'use', x: 20, w: 80 }, { k: 'lock', x: 104, w: 80 }, { k: 'sell', x: 188, w: 96 }, { k: 'rf', x: 288, w: 84 }, { k: 'bulk', x: 376, w: 88 }].map(b => ({ ...b, y: 430, h: 34}));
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
  const v = dismantleOf(it); sl.gold += v.gold; sl.ess += v.ess; sl.bag.splice(i - NEQ, 1); qEvent('dis', { n: 1 }); TOWN.gc = sl.bag.length ? Math.min(i, NEQ + sl.bag.length - 1) : 0;
  writeSave(); townSay(`${gnm(it)} 분해 — ${v.gold} G · 정수 ${v.ess}`, '#9fe8ff'); sfx('heavy');
}
// 일괄 분해: 잠기지 않은 일반 · 희귀 전부. 실수하지 않게 2초 안에 한 번 더 눌러야 해요
function gearBulk() {
  const sl = slot(), list = sl.bag.filter(g => !g.lk && g.r <= 1);
  if (!list.length) { townSay('분해할 일반 · 희귀 장비가 없어요', '#ff8a7a'); sfx('deny'); return; }
  if (!(TOWN.bulkT > 0)) { TOWN.bulkT = 2; townSay(`잠기지 않은 일반 · 희귀 ${list.length}개 — 한 번 더 누르면 분해해요`, '#ffb05a'); sfx('block'); return; }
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
const RFL = { x: 20, y: 124, w: 444, rowY: 222, rowH: 30 };
function rfClick(lx, ly) {
  const R = TOWN.rf;
  for (let i = 0; i < rfRows(); i++) { const y = RFL.rowY + i * (RFL.rowH + 4); if (lx >= RFL.x + 10 && lx < RFL.x + RFL.w - 10 && ly >= y && ly < y + RFL.rowH) { if (R.st === 'pick') { const it = gAt(R.c); if (it.rk === undefined) R.i = i; } else R.sel = i; rfOk(); return; } }
  if (lx >= RFL.x && lx < RFL.x + RFL.w && ly >= RFL.y && ly < 424) return;   // 창 안
  rfCancel();
}
function drawRefine(t) {
  const R = TOWN.rf, it = gAt(R.c), sl = slot(), c = rerollCost(it), Rc = RARITY[it.r];
  rr(RFL.x, RFL.y, RFL.w, 300, 10, '#0a0614'); ctx.strokeStyle = '#c9a0ff'; ctx.lineWidth = 2; ctx.strokeRect(RFL.x + 1, RFL.y + 1, RFL.w - 2, 298);
  ctx.textAlign = 'left'; ctx.font = `bold 18px ${FONT}`; ctx.fillStyle = '#e6d4ff'; ctx.fillText('재련', RFL.x + 16, RFL.y + 30);
  ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = Rc.col; ctx.fillText(gnm(it), RFL.x + 70, RFL.y + 30);
  ctx.font = `12px ${FONT}`; ctx.fillStyle = '#b9ccc3';
  ctx.fillText(R.st === 'pick' ? (it.rk !== undefined ? '이 장비는 이미 고친 줄만 다시 고칠 수 있어요' : '바꿀 옵션 한 줄을 고르세요 (한 번 고르면 그 줄만 계속 고칠 수 있어요)') : '새 옵션 둘 중 하나를 고르거나, 원래 것을 그대로 둬요', RFL.x + 16, RFL.y + 54);
  const poor = sl.ess < c.ess || sl.gold < c.gold;
  ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = poor ? '#ff8a7a' : '#ffd84a';
  ctx.fillText(R.st === 'pick' ? `비용: 정수 ${c.ess} · ${c.gold} G   (가진 것: 정수 ${sl.ess} · ${sl.gold.toLocaleString()} G)   · 재련 ${it.rr || 0}회` : `이번 재련 ${it.rr}회째 — 다음 비용은 조금 더 올라요`, RFL.x + 16, RFL.y + 78);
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
function gearSlotBox(g, r, on, t, empty) {
  rr(r.x, r.y, r.s, r.s, 8, on ? 'rgba(40,66,58,.98)' : 'rgba(14,26,22,.95)');
  if (g) {
    const col = RARITY[g.r].col, gl = ctx.createRadialGradient(r.x + r.s / 2, r.y + r.s / 2, 2, r.x + r.s / 2, r.y + r.s / 2, r.s * .6);
    gl.addColorStop(0, col + '55'); gl.addColorStop(1, col + '00'); ctx.fillStyle = gl; ctx.fillRect(r.x, r.y, r.s, r.s);
    ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.strokeRect(r.x + 1.5, r.y + 1.5, r.s - 3, r.s - 3);
    gearIcon(g.s, r.x + r.s / 2, r.y + r.s / 2, r.s / 52, col, g.ch, g.lv);
    ctx.textAlign = 'left'; ctx.font = `bold 11px ${FONT}`; ctx.fillStyle = '#e8efe9'; ctx.fillText('Lv' + g.lv, r.x + 5, r.y + r.s - 5);
    if (g.lk) { const lx = r.x + r.s - 13, ly = r.y + 6; ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(lx + 4, ly + 5, 3, Math.PI, 0); ctx.stroke(); rr(lx, ly + 5, 8, 7, 1, '#ffd84a'); }
  } else if (empty) { ctx.textAlign = 'center'; ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = '#5f726b'; ctx.fillText(empty, r.x + r.s / 2, r.y + r.s / 2 + 5); }
  if (on) { ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 3; ctx.strokeRect(r.x - 1, r.y - 1, r.s + 2, r.s + 2); }
}
function gearCard(g, x, y, w, h, title, cmp) {
  rr(x, y, w, h, 10, 'rgba(3,10,8,.88)');
  ctx.textAlign = 'left'; ctx.font = `bold 12px ${FONT}`; ctx.fillStyle = '#8fa39a'; ctx.fillText(title, x + 12, y + 18);
  if (!g) { ctx.font = `14px ${FONT}`; ctx.fillStyle = '#6f8580'; ctx.fillText('비어 있어요', x + 12, y + 46); return; }
  const R = RARITY[g.r], two = !cmp && w > 300;
  ctx.strokeStyle = R.col; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  if (h < 80) {   // 짧은 카드: 이름 한 줄 + 능력치 한 줄
    rr(x + 10, y + 24, 28, 28, 6, 'rgba(20,34,30,.95)'); gearIcon(g.s, x + 24, y + 38, .55, R.col, g.ch, g.lv);
    ctx.font = `bold 14px ${FONT}`; ctx.fillStyle = R.col; ctx.fillText(gnm(g), x + 46, y + 36);
    const nw = ctx.measureText(gnm(g)).width; ctx.font = `12px ${FONT}`; ctx.fillStyle = '#b9ccc3';
    fitText(`${R.name} · Lv${g.lv}${g.u ? ' · ★' + UNIQ[g.u].name : ''}${g.set ? ' · ◆' + SETS[g.set].name : ''}${g.m ? ' · ✦' + MYTH_ALL[g.m].name : ''}`, x + 54 + nw, y + 36, w - 64 - nw, 12, 10);
    const tx = gearLines(g).join('  ·  '); let fs = 12; do { ctx.font = `${fs}px ${FONT}`; } while (ctx.measureText(tx).width > w - 56 && --fs > 9);
    ctx.fillStyle = '#e8efe9'; ctx.fillText(tx, x + 46, y + 52); return;
  }
  rr(x + 10, y + 26, 42, 42, 8, 'rgba(20,34,30,.95)'); gearIcon(g.s, x + 31, y + 47, .8, R.col, g.ch, g.lv);
  ctx.font = `bold 16px ${FONT}`; ctx.fillStyle = R.col; ctx.fillText(gnm(g), x + 62, y + 44);
  ctx.font = `12px ${FONT}`; ctx.fillStyle = '#b9ccc3'; ctx.fillText(`${R.name} · ${GSLOT[g.s].name} · Lv${g.lv} (${TIER_NAME[tierOf(g.lv)]})${g.lk ? ' · 잠김' : ''}`, x + 62, y + 62);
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
    const sl = slot(), a = gearStats({ eq: { ...sl.eq, [g.s]: g } }), b = gearStats(sl), cx = x + w / 2 + 14, rows = [], st = [];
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
  ctx.textAlign = 'left'; ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = '#cfe0d8';
  ctx.fillText('착용', TP.x + 4, GL.eqY - 8);
  const gsNow = gearStats(sl), setTxt = Object.entries(gsNow.sets).filter(([, n]) => n >= 2).map(([k, n]) => `${SETS[k].name} ${n >= 6 && SETS[k].b6 ? 6 : n >= 4 ? 4 : 2}세트`).concat(gsNow.ux.map(u => '★' + UNIQ[u].name)).concat(gsNow.myth ? ['✦' + MYTH_ALL[gsNow.myth].name] : []).join(' · ');
  if (setTxt) { ctx.textAlign = 'right'; ctx.fillStyle = gsNow.myth ? '#ff8a90' : '#5ae07a'; fitText(setTxt, TP.x + TP.w - 4, GL.eqY - 8, TP.w - 44, 12, 9, true); }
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
  gearCard(cur, 20, 124, 444, 236, inBag ? '고른 장비' : '낀 장비', inBag ? { g: eqd } : null);
  gearCard(inBag ? eqd : null, 20, 366, 444, 58, inBag && cur ? `지금 낀 ${GSLOT[cur.s].name}` : '지금 낀 장비 (가방에서 고르면 비교해요)');
  const dz = cur && inBag ? dismantleOf(cur) : null, bulkN = sl.bag.filter(g => !g.lk && g.r <= 1).length;
  const lbl = { use: inBag ? 'Z 장착' : 'Z 벗기', lock: cur && cur.lk ? 'A 풀기' : 'A 잠금', sell: dz ? `S 분해 +${dz.ess}` : 'S 분해', rf: 'D 재련', bulk: TOWN.bulkT > 0 ? 'F 정말?' : `F 일괄 ${bulkN}` };
  for (const b of GBTN) {
    const off = b.k === 'bulk' ? !bulkN : !cur || (b.k === 'sell' && (!inBag || cur.lk)) || (b.k === 'rf' && !cur.o.length);
    rr(b.x, b.y, b.w, b.h, 8, off ? 'rgba(20,28,26,.85)' : b.k === 'bulk' && TOWN.bulkT > 0 ? 'rgba(110,60,20,.95)' : 'rgba(44,70,60,.95)');
    ctx.textAlign = 'center'; ctx.font = `bold 14px ${FONT}`; ctx.fillStyle = off ? '#5f726b' : b.k === 'sell' ? '#9fe8ff' : b.k === 'rf' ? '#d9b8ff' : '#fff1dc'; ctx.fillText(lbl[b.k], b.x + b.w / 2, b.y + 22);
  }
  // 정수 (금화 밑)
  ctx.textAlign = 'right'; ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#9fe8ff'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText(`정수 ${sl.ess}`, TP.x + TP.w - 4, GL.bagY - 10); ctx.fillText(`정수 ${sl.ess}`, TP.x + TP.w - 4, GL.bagY - 10);
  drawBoxBtn(); drawBagBar(); if (TOWN.st) drawStore(t); if (TOWN.rf) drawRefine(t); if (TOWN.bx) drawBoxWin(t);
  if (TOWN.msgT > 0) { ctx.save(); ctx.globalAlpha = clamp(TOWN.msgT * 2, 0, 1); ctx.textAlign = 'center'; bigText(TOWN.msg, 240, 494, 17, TOWN.msgC, '#06201a'); ctx.restore(); }
  ctx.textAlign = 'center'; ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = '#cfe0d8';
  const help = TOWN.st ? (SAVE.store.n ? '방향키 고르기 (← → 창고 · 가방 오가기)  ·  Z 옮기기  ·  F 칸 늘리기  ·  X 창고 닫기' : 'Z 창고 사기  ·  X 창고 닫기') : '방향키 고르기 (끝에서 ← → 가게)  ·  Z 장착  ·  A 잠금  ·  S 분해  ·  D 재련  ·  F 일괄 분해  ·  V 상자  ·  Q 창고  ·  X 닫기';
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText(help, W / 2 + 62, 524); ctx.fillText(help, W / 2 + 62, 524);
}

// 던전 줄 설명: 권장 레벨(2장 새 던전) · 권장 강화 · 기록
function dgRowDesc(s, D, fi, rec) {
  if (rec === undefined) rec = DIFFS.filter(q => !q.rift || dgRec(s, D.id, q.id).c).map(q => `${q.name} ${dgRec(s, D.id, q.id).best || '-'}`).join(' · ');
  return `${D.lv ? `권장 Lv${D.lv} · ` : ''}권장 무기 강화 +${Math.min(EN_MAX, D.rec + fi * 2)}   ·   ${rec}`;
}
