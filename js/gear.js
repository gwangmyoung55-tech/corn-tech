// 던전 브레이커 — 장비: 7칸 · 등급(신화까지) · 옵션 · 드롭 · 가방
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요.
/* ───────── 장비 칸 · 등급 ───────── */
// 칸마다 기본 능력치가 하나 붙는다 (아이템 레벨이 높을수록 크다)
const GSLOTS = ['wpn', 'head', 'body', 'feet', 'acc', 'glove', 'belt'];
const GSLOT = {
  wpn:  { name: '무기',   base: 'atk',  bv: lv => 3 + 1.5 * lv },
  head: { name: '투구',   base: 'hp',   bv: lv => 3 + 1.2 * lv },
  body: { name: '갑옷',   base: 'def',  bv: lv => 2 + .8 * lv },
  feet: { name: '신발',   base: 'spd',  bv: lv => 2 + .5 * lv },
  acc:  { name: '장신구', base: 'crit', bv: lv => 2 + .5 * lv },
  glove: { name: '장갑',  base: 'critD', bv: lv => 4 + 1.6 * lv },   // 2장-2a
  belt: { name: '허리띠', base: 'hp',   bv: lv => 2 + .8 * lv }
};
// 캐릭터마다 무기 이름이 다르다
const WPN_NAME = { aren: '장검', mujin: '태도', serin: '장궁' };
// 석궁사로 전직하면 세린 무기가 석궁으로 보여요. 저장된 장비는 그대로 두고 보여 줄 때만 바꿔서, 이미 가진 장비 · 직업 변경에도 바로 맞아요
const XBOW_NAME = '석궁';
const isXbow = (s, ch, job = curJob()) => s === 'wpn' && ch === 'serin' && job === 'xbow';
const gName = (it, job) => isXbow(it.s, it.ch, job) ? it.n.replace(WPN_NAME.serin, XBOW_NAME) : it.n;
// 이름 단계 5개: 장비 옵션 단계 Ⅰ~Ⅴ에 맞춰요
const GNAME = { head: ['두건', '투구', '머리띠', '용린 투구', '성좌 왕관'], body: ['가죽옷', '사슬 갑옷', '판금 갑옷', '용린 갑옷', '성좌 갑주'], feet: ['짚신', '가죽 장화', '철 장화', '용린 장화', '성좌 장화'],
  acc: ['반지', '목걸이', '부적', '용린 부적', '성좌 목걸이'], glove: ['천 장갑', '가죽 장갑', '강철 장갑', '용린 장갑', '성좌 장갑'], belt: ['끈 허리띠', '가죽 허리띠', '쇠 허리띠', '용린 허리띠', '성좌 허리띠'] };
// 등급: 일반 · 희귀 · 영웅 · 전설 (세트는 6-2에서)
const RARITY = [
  { name: '일반', col: '#d6d6d6', opts: 0, pre: ['낡은', '평범한'], price: 20 },
  { name: '희귀', col: '#5aa8ff', opts: 2, pre: ['단단한', '날렵한'], price: 60 },
  { name: '영웅', col: '#c77dff', opts: 3, pre: ['영웅의', '빛나는'], price: 150 },
  { name: '전설', col: '#ffa53a', opts: 3, pre: ['전설의', '태고의'], price: 400 },
  { name: '세트', col: '#5ae07a', opts: 3, pre: [], price: 250 },
  { name: '신화', col: '#ff4a5a', opts: 3, pre: ['신화의', '전설 너머의'], price: 900 }   // 2장-2a: 노는 방식을 바꾸는 힘 하나 (it.m)
];
// 좋은 순서 (가방 ▲ 표시용): 일반 < 희귀 < 영웅 < 세트 < 전설 < 신화
const R_SCORE = [0, 1, 2, 4, 3, 5];
/* ───────── 전설 고유 효과 (같은 효과는 겹치지 않아요) ───────── */
const UNIQ = {
  vamp:   { name: '피의 갈증', txt: '치명타가 터지면 최대 HP 1.5% 회복' },
  mana:   { name: '마나 순환', txt: '스킬이 처음 맞을 때마다 MP 6 회복' },
  exec:   { name: '처형인',    txt: 'HP 30% 아래인 적에게 피해 +25%' },
  sky:    { name: '하늘 사냥', txt: '공중에 뜬 적에게 치명타 확률 +20%' },
  flow:   { name: '끊김 없는 흐름', txt: '연계에 성공하면 다른 스킬 쿨타임 1초 감소' },
  mirage: { name: '신기루',    txt: '저스트 회피 강화가 4초 · 피해 +50%로' },
  brew:   { name: '독한 물약', txt: '물약을 마시면 5초 동안 피해 +20%' },
  thorn:  { name: '가시 갑주', txt: '맞으면 주변 적에게 반격 피해' },
  echo:   { name: '메아리',    txt: '스킬 타격의 12%가 한 번 더 (피해 50%)' },
  quake:  { name: '땅울림',    txt: '쓰러진(다운) 적에게 피해 +30%' },
  fleet:  { name: '바람 발',   txt: '구르기 쿨타임 -40%' },
  thrill: { name: '피의 흥분', txt: '적을 쓰러뜨리면 3초 동안 이동 · 공격 속도 +12%' },
  aegis:  { name: '수호',      txt: '방에 들어갈 때 보호막 (최대 HP 15%)' },
  lucky:  { name: '행운',      txt: '정예가 장비를 떨굴 확률 2배' },
  chill:  { name: '한기',      txt: '치명타가 적을 1초 느리게' },
  surge:  { name: '과부하',    txt: 'MP 70% 이상이면 스킬 피해 +20%' }
};
const UNIQ_KEYS = Object.keys(UNIQ);
/* ───────── 신화 힘 (2장-2a): 캐릭터마다 6개. 늘 있는 동작(평타 · 회피 · 연계 · 공중 · 독 · 덫 · 소환)에 붙어요 ───────── */
const MYTH = {
  aren: {
    m_wave:    { name: '검성의 손목', txt: '평타 3타째마다 검풍이 앞으로 날아가요 (공격력 60%)' },
    m_pull:    { name: '폭풍의 눈',   txt: '스킬이 끝날 때 둘레 적을 내 앞으로 끌어당겨요 (8초에 1번)' },
    m_riposte: { name: '반격의 맹세', txt: '저스트 회피에 성공하면 곧바로 큰 반격 베기 (공격력 250%)' },
    m_blades:  { name: '떠도는 검',   txt: '스킬이 적을 맞히면 떠도는 검 1자루 (최대 3, 10초) · 평타 때 같이 찔러요' },
    m_quake:   { name: '대지의 분노', txt: '공중 공격 · 내려찍기가 땅에 닿으면 충격파' },
    m_undying: { name: '불굴',        txt: 'HP 30% 아래로 떨어지면 2초 무적 + HP 20% 회복 (한 판에 1번)' }
  },
  mujin: {
    m_after:  { name: '잔상 걸음',   txt: '구르기 자리에 잔상이 남아 0.6초 뒤 베어요' },
    m_iaido:  { name: '일섬의 극의', txt: '4초 동안 안 때리면 다음 한 번 피해 ×2.5' },
    m_dance:  { name: '피의 춤',     txt: '연계가 쌓일수록 공격 속도 +5%씩 (최대 +20%) · 연계 유지 +1초' },
    m_shadow: { name: '그림자 동료', txt: '20초마다 분신이 나와 8초 동안 내 스킬을 따라 해요' },
    m_venom:  { name: '독 칼날',     txt: '평타가 독을 쌓아요' },
    m_smoke:  { name: '연막 걸음',   txt: '저스트 회피하면 그 자리에 연막 (10초에 1번)' }
  },
  serin: {
    m_split:   { name: '갈래 화살',   txt: '화살이 3갈래로 (옆 화살은 피해 40%)' },
    m_sniper:  { name: '저격수의 눈', txt: '멀리 있는 적일수록 피해 최대 +50%' },
    m_trapper: { name: '덫 사냥꾼',   txt: '구르면 그 자리에 덫 (5초에 1번)' },
    m_plague:  { name: '독의 숲',     txt: '독이 쌓인 적이 쓰러지면 둘레 적에게 독이 퍼져요' },
    m_hawk:    { name: '매의 벗',     txt: '매 정령이 늘 곁에서 3초마다 덮쳐요' },
    m_gale:    { name: '바람 걸음',   txt: '움직이는 동안 화살 피해 +20% · 평타 속도 +15%' }
  }
};
const MYTH_ALL = {}; for (const ch in MYTH) for (const id in MYTH[ch]) MYTH_ALL[id] = { ch, ...MYTH[ch][id] };
const mythKeys = ch => Object.keys(MYTH[ch] || MYTH.aren);
// 신화가 떨어지는 곳 (이 묶음): 지옥 보스 · 지옥 정예 · 도전의 탑 보스 층(towerFrom층 이상). 균열(2장-2b)이 더 높게 정해요
const MYTH_DROP = { hellBoss: .015, hellElite: .003, towerBoss: .03, towerFrom: 20, riftBoss: .06, riftElite: .008 };   // 균열이 본격 신화 사냥터 (지옥의 4배쯤)
function mythRoll(e) {
  if (typeof G === 'undefined' || !G || noReward()) return 0;
  const boss = isBoss(e);
  if (G.tower) return boss && G.tower.f % 5 === 0 && G.tower.f >= MYTH_DROP.towerFrom ? MYTH_DROP.towerBoss : 0;
  if (diffIdx() === 3) return boss ? MYTH_DROP.riftBoss : e.elite ? MYTH_DROP.riftElite : 0;
  if (diffIdx() !== 2) return 0;
  return boss ? MYTH_DROP.hellBoss : e.elite ? MYTH_DROP.hellElite : 0;
}
/* ───────── 세트 5종: 던전마다 하나씩 (보스 · 클리어 상자에서) ───────── */
const SETS = {
  gale:  { name: '질풍', dg: 'forest', b2: '이동 속도 +8% · 회피 쿨타임 -20%', b4: '회피한 뒤 2초 동안 스킬 피해 +25%', st2: { spd: 8 } },
  wall:  { name: '철벽', dg: 'mine',   b2: '받는 피해 감소 +8%',              b4: 'HP 50% 아래면 받는 피해 -20% · 피해 +15%', st2: { def: 8 } },
  chain: { name: '연격', dg: 'fort',   b2: '치명타 확률 +8%',                 b4: '연계 피해 보너스가 두 배 (최대 +60%)', st2: { crit: 8 } },
  frost: { name: '서리', dg: 'ice',    b2: '평타 피해 +10%',                  b4: '평타 4번째가 맞으면 얼음 파편 3개 · 맞은 적 1초 느려짐', st2: { basic: 10 } },
  blaze: { name: '업화', dg: 'lava',   b2: '스킬 피해 +8%',                   b4: '스킬이 맞으면 화상 · 화상 걸린 적에게 피해 +15%', st2: { skill: 8 } },
  storm: { name: '폭풍', dg: 'spire', b2: '이동 속도 +8%', b4: '돌풍에 안 밀림 · 뒤바람일 때 피해 +15%', b6: '평타 8번마다 가장 가까운 적에게 낙뢰 (공격력 150%)', st2: { spd: 8 } },
  tide:  { name: '심해', dg: 'temple', b2: '최대 HP +8%', b4: '물 위에서 받는 피해 -20% · 물에서 안 느려짐', b6: '구르기가 끝나면 둘레에 물결 (공격력 120% · 밀침)', st2: { hp: 8 } },
  // 2장-2b 균열 세트 (그 던전 균열에서만 · 2 · 4 · 6세트). 효과 코드는 game.js(newGame · startDodge) · brain.js(riftHitMul)
  hunt:  { name: '사냥 본능', dg: 'forest', rift: true, b2: '이동 속도 +8% · 회피 쿨타임 -15%', b4: '적 등 뒤를 때리면 피해 +30%', b6: '회피한 뒤 2초 안의 첫 공격이 적 등 뒤로 순간이동해 강타 (회피 한 번에 한 번)', st2: { spd: 8 } },
  rrock: { name: '균열 바위', dg: 'mine', rift: true, b2: '받는 피해 감소 +8%', b4: '맞을 때마다 균열 갑옷 1겹 (최대 5, 6초 안 맞으면 빠짐) · 겹마다 받는 피해 -4%', b6: '갑옷이 5겹이면 다음 스킬이 지진 (둘레 큰 충격, 갑옷을 다 써요)', st2: { def: 8 } },
  rexec: { name: '처형자', dg: 'fort', rift: true, b2: '치명타 확률 +8%', b4: 'HP 30% 아래 적에게 피해 +40% · 처치하면 스킬 쿨타임 -1초', b6: '처치하면 다음 공격이 꼭 치명타', st2: { crit: 8 } },
  rfrost: { name: '절대영도', dg: 'ice', rift: true, b2: '평타 피해 +10%', b4: '평타로 때릴 때마다 냉기 1, 5개면 얼어붙어요 (보스는 짧게, 느려져요)', b6: '언 적을 때리면 얼음이 깨지며 둘레로 얼음 파편', st2: { basic: 10 } },
  rinf:   { name: '균열 업화', dg: 'lava', rift: true, b2: '스킬 피해 +8%', b4: '스킬마다 HP 3%를 쓰고 스킬 피해 +35%', b6: 'HP가 절반 아래면 공격이 지나간 자리에 용암 줄 (적이 타요)', st2: { skill: 8 } }
};
const SET_KEYS = Object.keys(SETS).filter(k => !SETS[k].rift), RSET_KEYS = Object.keys(SETS).filter(k => SETS[k].rift);   // 예전 세트 5개 · 균열 세트
// 세트는 절반 확률로 아직 없는 칸을 고른다 (가방 · 착용 모두 확인)
function smartSlot(ch, st) {
  const sl = ch === CH.id ? slot() : null; if (!sl || Math.random() < .5) return pick(GSLOTS);
  const have = new Set([...Object.values(sl.eq), ...sl.bag].filter(g => g && g.set === st).map(g => g.s)), miss = GSLOTS.filter(k => !have.has(k));
  return miss.length ? pick(miss) : pick(GSLOTS);
}
// src = { dg, d }: 전리품 상자가 나온 곳 (box.js). 없으면 지금 던전
const setOfDungeon = src => { if (src) return src.d === 'r' ? RSET_KEYS.find(k => SETS[k].dg === src.dg) || RSET_KEYS[0] : SET_KEYS.find(k => SETS[k].dg === src.dg) || pick(SET_KEYS); const D = typeof DUNGEON !== 'undefined' && DUNGEON; if (D && isRift()) return RSET_KEYS.find(k => SETS[k].dg === D.id) || RSET_KEYS[0]; const k = D && SET_KEYS.find(k => SETS[k].dg === D.id); return k || pick(SET_KEYS); };
/* ───────── 옵션 ───────── */
// 단계 Ⅰ (아이템 Lv1~3) · Ⅱ (Lv4~6) · Ⅲ (Lv7~15) · Ⅳ (Lv16~30) · Ⅴ (Lv31~40): [최소, 최대]
const GOPT = {
  atk:   { name: '공격력',        unit: '%', t: [[2, 4], [4, 7], [7, 10], [10, 14], [13, 18]] },
  hp:    { name: '최대 HP',       unit: '%', t: [[3, 5], [5, 8], [8, 12], [11, 17], [14, 22]] },
  def:   { name: '받는 피해 감소', unit: '%', t: [[1, 3], [3, 5], [5, 7], [7, 10], [9, 13]] },
  crit:  { name: '치명타 확률',    unit: '%', t: [[2, 4], [4, 6], [6, 8], [8, 11], [11, 14]] },
  critD: { name: '치명타 피해',    unit: '%', t: [[8, 14], [14, 22], [22, 30], [31, 42], [40, 54]] },
  skill: { name: '스킬 피해',      unit: '%', t: [[3, 6], [6, 9], [9, 13], [13, 18], [16, 23]] },
  basic: { name: '평타 피해',      unit: '%', t: [[4, 8], [8, 12], [12, 16], [17, 22], [22, 29]] },
  boss:  { name: '보스 피해',      unit: '%', t: [[4, 7], [7, 11], [11, 15], [15, 21], [20, 27]] },
  air:   { name: '공중 적 피해',   unit: '%', t: [[4, 7], [7, 11], [11, 15], [15, 21], [20, 27]] },
  cdr:   { name: '쿨타임 감소',    unit: '%', t: [[2, 3], [3, 5], [5, 7], [7, 10], [9, 13]] },
  mp:    { name: '최대 MP',        unit: '',  t: [[6, 10], [10, 16], [16, 24], [22, 34], [29, 43]] },
  mpr:   { name: 'MP 회복',        unit: '%', t: [[6, 10], [10, 16], [16, 24], [22, 34], [29, 43]] },
  spd:   { name: '이동 속도',      unit: '%', t: [[2, 3], [3, 5], [5, 7], [7, 10], [9, 13]] },
  awk:   { name: '각성 게이지',    unit: '%', t: [[5, 8], [8, 12], [12, 16], [17, 22], [22, 29]] },
  gold:  { name: '골드 획득',      unit: '%', t: [[5, 9], [9, 14], [14, 20], [20, 28], [25, 36]] },
  pot:   { name: '물약 회복',      unit: '%', t: [[6, 10], [10, 15], [15, 20], [21, 28], [27, 36]] }
};
const OPT_KEYS = Object.keys(GOPT);
// 합칠 때 넘지 않는 선
const GCAP = { def: 50, cdr: 30, crit: 60, spd: 30 };
const TIER_NAME = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ'];
const tierOf = lv => lv >= 31 ? 4 : lv >= 16 ? 3 : lv >= 7 ? 2 : lv >= 4 ? 1 : 0;
const GLV_MAX = LV_MAX, RIFT_LV = LV_MAX;   // 장비 레벨 끝 · 균열 도전 레벨 = 캐릭터 레벨 끝 (상한을 올리면 sprites.js LV_MAX 하나만). 보통~지옥은 itemLv로 15까지만
const pick = a => a[Math.floor(Math.random() * a.length)];
// 아이템 레벨: 던전 순서 × 3 + 난이도 + 1 → 1~12
const itemLv = () => typeof G !== 'undefined' && G && G.tower ? clamp(1 + Math.floor(G.tower.f * .6), 1, 15)
  : typeof G !== 'undefined' && G && G.mem ? MR.lv - Math.floor(Math.random() * 5)   // 기억의 균열 (memory.js)
  : typeof G !== 'undefined' && G && G.void ? VR.lv - Math.floor(Math.random() * 5)   // 공허의 틈 (void.js)
  : isRift() ? clamp((RIFT_GLV[DUNGEON.id] || GLV_MAX) + Math.floor(Math.random() * 3) - 1, 1, GLV_MAX)   // 균열: 그 던전 균열 장비 레벨 ±1
  : DUNGEON.glv ? DUNGEON.glv[DIFFS.indexOf(DIFF)] || DUNGEON.glv[0]   // 2장 새 던전: 정해 둔 장비 레벨
  : clamp(DUNGEONS.indexOf(DUNGEON) * 3 + DIFFS.indexOf(DIFF) + 1, 1, 15);
let GUID = Date.now() % 1e6;
// 장비마다 하나뿐인 번호 (경매장이 복사한 장비를 알아봐요)
const gearUid = () => { const b = new Uint8Array(12); crypto.getRandomValues(b); return [...b].map(x => x.toString(16).padStart(2, '0')).join(''); };
function makeGear(lv, r, ch, s, src) {
  ch = ch || CH.id; const st = r === 4 ? setOfDungeon(src) : null; s = s || (r === 4 ? smartSlot(ch, st) : pick(GSLOTS));
  const ti = tierOf(lv), keys = OPT_KEYS.filter(k => k !== GSLOT[s].base), o = [];
  const good = r === 3 ? .5 : r === 5 ? .4 : 0;                     // 전설은 옵션이 위쪽 절반, 신화는 위쪽 60%에서 굴러간다
  for (let i = 0; i < RARITY[r].opts; i++) {
    const k = keys.splice(Math.floor(Math.random() * keys.length), 1)[0], [a, b] = GOPT[k].t[ti];
    o.push([k, Math.round(a + (b - a) * (good + Math.random() * (1 - good)))]);
  }
  const b = Math.round(GSLOT[s].bv(lv) * (r === 5 ? 1.35 : r === 3 ? 1.25 : r >= 2 ? 1.12 : 1));
  const base = s === 'wpn' ? WPN_NAME[ch] : GNAME[s][Math.min(4, ti)], g = { id: ++GUID, uid: gearUid(), s, r, lv, b, o, ch, lk: false };
  if (r === 3) g.u = pick(UNIQ_KEYS);
  if (r === 5) g.m = pick(mythKeys(ch));
  if (r === 4) g.set = st;
  g.n = r === 4 ? `${SETS[g.set].name}의 ${base}` : `${pick(RARITY[r].pre)} ${base}`;
  return g;
}
// 등급 굴리기: [일반, 희귀, 영웅, 전설] 무게
// [일반, 희귀, 영웅, 전설, 세트] — 난이도(보통 · 어려움 · 지옥 · 균열)마다. 천장은 없어요: 운이 없으면 안 나와요
const DROP_W = {
  mob:  [[55, 33, 10.6, 1, .4], [45, 37, 15.2, 1.8, 1], [35, 40, 20.8, 2.8, 1.4], [25, 40, 28, 4.2, 2.8]],
  elite: [[0, 45, 45.9, 5.6, 3.5], [0, 38, 50.8, 7, 4.2], [0, 30, 56, 8.4, 5.6], [0, 22, 58.4, 10.5, 9.1]],   // 정예: 희귀 이상 확정
  boss: [[0, 0, 73, 9, 18], [0, 0, 68, 12, 20], [0, 0, 62, 15, 23], [0, 0, 57, 17, 26]]
};
const GEAR_DROP_D = [.07, .09, .12, .15];                                  // 졸개가 장비를 떨굴 확률
const diffIdx = () => Math.max(0, typeof DIFF !== 'undefined' && DIFF ? DIFFS.indexOf(DIFF) : 0);
const dropW = k => DROP_W[k][diffIdx()];
function rollRarity(w) { let x = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < w.length; i++) { x -= w[i]; if (x < 0) return i; } return 0; }
/* ───────── 능력치 합치기 ───────── */
function gearStats(sl) {
  const s = {}; for (const k of OPT_KEYS) s[k] = 0;
  for (const k of GSLOTS) { const it = sl && sl.eq && sl.eq[k]; if (!it || it.brk) continue; s[GSLOT[k].base] += it.b; for (const [ok, v] of it.o) s[ok] += v; }
  // 세트 개수 · 2세트 능력치 · 고유 효과
  s.sets = {}; s.ux = []; s.myth = ''; s.mythOff = [];
  for (const k of GSLOTS) { const it = sl && sl.eq && sl.eq[k]; if (!it) continue;
    if (it.m) { if (!it.brk && !s.myth) s.myth = it.m; else s.mythOff.push(k); }   // 신화 힘은 칸 순서로 첫 하나만 (부서진 것은 꺼짐)
    if (it.brk) continue; if (it.set) s.sets[it.set] = (s.sets[it.set] || 0) + 1; if (it.u && !s.ux.includes(it.u)) s.ux.push(it.u); }
  for (const k in s.sets) if (s.sets[k] >= 2) for (const [ok, v] of Object.entries(SETS[k].st2)) s[ok] += v;
  for (const [ok, v] of Object.entries(petStats(sl))) s[ok] += v;   // 데리고 다니는 펫 (pet.js)
  for (const k in GCAP) s[k] = Math.min(GCAP[k], s[k]);
  return s;
}
// 게임 중엔 시작할 때 한 번 계산해 둔 값을 쓴다
const GS = () => (G && G.gs) || gearStats(slot());
const hasU = k => GS().ux.includes(k), setN = k => GS().sets[k] || 0, hasM = k => GS().myth === k;
const CRIT0 = 5, CRITD0 = 50;                                         // 기본 치명타: 5% · 피해 +50%
const critRate = () => CRIT0 + GS().crit + ENS().crit + (jobIs('bow') ? 10 : 0), critDmg = () => CRITD0 + GS().critD + ENS().critD;
/* ───────── 대장간 강화: 낀 장비 하나하나를 +15까지. 강화 수치는 그 장비에 붙어 다녀요 ───────── */
const EN_MAX = 15;
const EN_RATE = [100, 100, 100, 100, 100, 90, 80, 70, 60, 50, 40, 35, 30, 25, 20];   // +n → +n+1 성공률(%) · 실패 벌칙은 아래 enTry
const enCost = n => ({ gold: Math.round(60 * Math.pow(1.32, n) / 10) * 10, ess: n >= 5 ? (n - 3) * 3 : 0 });
/* 10-8 긴장감: +10~ 실패하면 -1, +13~ 실패의 EN_BRK만큼 파괴 · 실패마다 장인의 기운(다음 성공률 +KI_STEP, 최대 KI_MAX) · 성공 중 EN_GREAT은 +2 */
const EN_DOWN = 10, EN_BRKLV = 13, KI_STEP = 5, KI_MAX = 25, EN_GREAT = 5;
let EN_BRK = .2;
// 보호(대장간에서 켜면 그 번 강화에 값이 붙어요): 하락 방지 = 골드 +200% · 파괴 방지 = 골드 +400% · 정수 10
const PROT = { down: { name: '하락 방지', gold: 2, ess: 0, from: EN_DOWN }, brk: { name: '파괴 방지', gold: 4, ess: 10, from: EN_BRKLV } };
const enRate = (it, o = {}) => Math.min(100, EN_RATE[it.en || 0] + (o.bless ? BLESS.rate : 0) + (it.ki || 0) + (o.bonus || 0));
// 한 번 강화하기: o = { bless, bonus, pDown, pBrk, r: [성공 굴림, 대성공 굴림, 파괴 굴림] (시험용) } → { res: ok · great · fail · down · break, en }
function enTry(it, o = {}) {
  const n = it.en || 0, R = o.r || [], rnd = i => R[i] !== undefined ? R[i] : Math.random();
  if (rnd(0) * 100 < enRate(it, o)) {
    const g = n + 2 <= EN_MAX && rnd(1) * 100 < EN_GREAT; it.en = n + (g ? 2 : 1); delete it.ki;
    if (g) recStat('great'); else achCheck(); qEvent('enh');   // 업적: 대성공 · 장비 +5 · +10 · +15 (records.js)
    return { res: g ? 'great' : 'ok', en: it.en };
  }
  it.ki = Math.min(KI_MAX, (it.ki || 0) + KI_STEP);
  if (n >= EN_BRKLV && rnd(2) < EN_BRK && !o.pBrk) { it.brk = true; return { res: 'break', en: n }; }
  if (n >= EN_DOWN && !o.pDown) { it.en = n - 1; return { res: 'down', en: it.en }; }
  return { res: 'fail', en: n };
}
// 부서진 장비 복구: +10으로 돌아와요
const enRepCost = () => ({ gold: enCost(EN_BRKLV).gold * 6, ess: 40 });
function enRepair(it) { delete it.brk; it.en = EN_DOWN; delete it.ki; }
// 강화 1단계마다 붙는 힘 (그 장비를 끼고 있을 때만)
const EN_BONUS = { wpn: { atk: 7 }, head: { hp: 4 }, body: { hp: 1, red: 2.5 }, feet: { hp: 2, spd: 1 }, acc: { crit: 1, critD: 2 }, glove: { critD: 3 }, belt: { hp: 3 } };
// 강화 단계: 무기 · 방어구가 달라 보이는 구간 (하락이 시작되는 +10 · 파괴가 시작되는 +13에 맞췄어요). rgb: 빛 색
const EN_TIERS = [{ from: 0, name: '', col: '#d6e2ea', rgb: '255,255,255' }, { from: 5, name: '벼린', col: '#8fdcff', rgb: '120,205,255' }, { from: 10, name: '달아오른', col: '#ffd84a', rgb: '255,205,70' }, { from: 13, name: '불타는', col: '#ff7a3a', rgb: '255,90,30' }, { from: 15, name: '명장의 걸작', col: '#fff3c8', rgb: '255,240,200' }];
const enTier = n => n >= 15 ? 4 : n >= 13 ? 3 : n >= 10 ? 2 : n >= 5 ? 1 : 0;
const EN_NAME = { atk: '공격력', hp: '최대 HP', spd: '이동 속도', crit: '치명타', critD: '치명 피해' };
const enTxt = (s, n) => Object.entries(EN_BONUS[s]).map(([k, v]) => k === 'red' ? `받는 피해 -${+(v * n).toFixed(1)}%` : `${EN_NAME[k]} +${+(v * n).toFixed(1)}%`).join(' · ');
function enSum(sl) { const o = { atk: 0, hp: 0, red: 0, spd: 0, crit: 0, critD: 0 }; for (const k of GSLOTS) { const it = sl && sl.eq && sl.eq[k]; if (it && it.en && !it.brk) for (const [b, v] of Object.entries(EN_BONUS[k])) o[b] += v * it.en; } return o; }
const ENS = () => (G && G.ens) || enSum(slot());
const gnm = (it, job) => (it.brk ? '부서진 ' : '') + (it.en ? `+${it.en} ` : '') + gName(it, job);   // 강화 수치를 붙인 장비 이름 (job: 다른 칸 캐릭터의 갈래)
/* ───────── 골드 쓰는 곳 (9-10): 장비 상자 · 출정 주문서 · 강화 축복 ───────── */
// 장비 상자: 등급 무게 [일반, 희귀, 영웅, 전설, 세트] · 값은 내 장비 레벨에 따라 올라가요
const BOXES = [
  { id: 'iron', name: '철 상자', price: 2000, w: [80, 18, 1.8, .15, .05], col: '#c8d2e0', d: '대부분 일반 · 희귀 18%' },
  { id: 'silver', name: '은 상자', price: 8000, w: [45, 46, 8, .6, .4], col: '#9fe8ff', d: '희귀 46% · 영웅 8% · 전설·세트 1%' },
  { id: 'gold', name: '금 상자', price: 30000, w: [0, 72, 23, 3, 2], col: '#ffd84a', d: '희귀 이상 · 영웅 23% · 전설 3% · 세트 2%' },
];
// 상자 · 주문서 레벨: 깬 던전 중 가장 깊은 곳(또는 탑 기록) 기준
function boxLv(sl) {
  let lv = 1; DUNGEONS.forEach((D, i) => DIFFS.forEach((f, j) => { if (!f.rift && sl.dg[D.id][f.id].c > 0) lv = Math.max(lv, i * 3 + j + 1); }));   // 균열은 안 셈 (균열 장비는 균열에서만)
  if (sl.tower) lv = Math.max(lv, 1 + Math.floor(sl.tower * .6));
  return clamp(lv, 1, 15);
}
const boxPrice = (b, sl) => Math.round(b.price * (1 + .25 * (boxLv(sl) - 1)) / 10) * 10;
// 출정 주문서: 다음 한 판(던전 · 도전의 탑)에만. 종류마다 하나씩, 셋 다 같이 쓸 수 있어요
const SCROLLS = [
  { id: 'atk', name: '힘의 주문서', price: 700, d: '다음 한 판 공격력 +15%', col: '#ff8a5a' },
  { id: 'def', name: '수호의 주문서', price: 700, d: '다음 한 판 받는 피해 -15%', col: '#9fd3ff' },
  { id: 'gain', name: '풍요의 주문서', price: 500, d: '다음 한 판 골드 · 정수 +30%', col: '#ffd84a' },
];
const scrollPrice = (q, sl) => Math.round(q.price * (1 + .12 * (boxLv(sl) - 1)) / 10) * 10;
const hasScr = k => !!(typeof G !== 'undefined' && G && G.scr && G.scr[k]);
// 강화 축복: 성공률 +15%p, 골드 비용 2배 (정수는 그대로)
const BLESS = { rate: 15, gold: 2 };
/* ───────── 가방 ───────── */
const BAG_MAX = 24;   // 처음 칸 수. 지금 칸 수는 bagMax(slot) (bag.js)
const fmtOpt = (k, v) => `${GOPT[k].name} +${v}${GOPT[k].unit}`;
const gearLines = it => [fmtOpt(GSLOT[it.s].base, it.b), ...it.o.map(([k, v]) => fmtOpt(k, v)), ...(it.en ? [`강화 +${it.en}: ${enTxt(it.s, it.en)}`] : [])];
const gearPrice = it => Math.round(RARITY[it.r].price * (1 + .25 * (it.lv - 1)));
/* ───────── 분해 · 재련 ───────── */
// 분해: 골드(예전 판매값의 절반) + 정수
const ESS_R = [1, 3, 8, 14, 12, 28];   // 신화는 전설의 2배
const dismantleOf = it => ({ gold: Math.round(gearPrice(it) / 2), ess: Math.round(ESS_R[it.r] * (1 + .2 * (it.lv - 1))) + 2 * (it.en || 0) });   // 강화한 장비는 정수를 더 줘요
// 재련: 옵션 하나를 골라 새 후보 2개 중 하나로 바꾸거나 그대로 둔다. 한 번 고친 줄만 계속 고칠 수 있어요
const rerollCost = it => { const ti = tierOf(it.lv), n = 1 + (it.rr || 0); return { ess: (4 + 3 * ti) * n, gold: 60 * (1 + ti) * n }; };
function rerollCands(it, idx) {
  const ti = tierOf(it.lv), used = new Set(it.o.map(o => o[0])); used.add(GSLOT[it.s].base);
  const pool = OPT_KEYS.filter(k => !used.has(k)), out = [], good = it.r === 3 ? .5 : it.r === 5 ? .4 : 0;
  for (let i = 0; i < 2 && pool.length; i++) { const k = pool.splice(Math.floor(Math.random() * pool.length), 1)[0], [a, b] = GOPT[k].t[ti]; out.push([k, Math.round(a + (b - a) * (good + Math.random() * (1 - good)))]); }
  return out;
}
// 장비를 주인 캐릭터 가방에 넣는다. 가득 차면 false
function bagPut(it) {
  const sl = slot(); if (sl.bag.length >= bagMax(sl)) return false;
  sl.bag.push(it); return true;
}
// 저장된 장비가 이상하면 버린다
function cleanGear(it, ch) {
  if (!it || typeof it !== 'object' || !GSLOTS.includes(it.s)) return null;
  const r = int(it.r, 0, 5), lv = int(it.lv, 1, GLV_MAX), o = Array.isArray(it.o) ? it.o.filter(x => Array.isArray(x) && GOPT[x[0]]).slice(0, 4).map(([k, v]) => [k, int(v, 0, 99)]) : [];
  const g = { id: int(it.id, 0, 1e9) || ++GUID, uid: typeof it.uid === 'string' && /^[\w-]{8,40}$/.test(it.uid) ? it.uid : gearUid(), s: it.s, r, lv, b: int(it.b, 0, 99), o, ch, lk: !!it.lk, n: String(it.n || GSLOT[it.s].name).slice(0, 20) };
  if (it.rr) g.rr = int(it.rr, 0, 999);
  if (it.en) g.en = int(it.en, 0, EN_MAX);
  if (it.brk) g.brk = true;
  if (it.ki) g.ki = int(it.ki, 0, KI_MAX);
  if (it.rk !== undefined && it.rk !== null) { const k = int(it.rk, -1, 3); if (k >= 0 && k < o.length) g.rk = k; }
  if (r === 3) g.u = UNIQ[it.u] ? it.u : pick(UNIQ_KEYS);
  if (r === 4) g.set = SETS[it.set] ? it.set : pick(SET_KEYS);
  if (r === 5) g.m = MYTH[ch] && MYTH[ch][it.m] ? it.m : pick(mythKeys(ch));   // 다른 캐릭터 힘이면 이 캐릭터 힘 중 하나로
  return g;
}
