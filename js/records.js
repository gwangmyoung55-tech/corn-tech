// 던전 브레이커 — 기록: 업적 · 몬스터 도감 · 이야기 키 (규칙 · 세기 · 알림)
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요.
// save.js보다 먼저 읽혀요 (저장 정리 normRec가 업적 id · 도감 id로 거르니까). 맨 위에서는 SAVE를 건드리지 않아요.
/* ───────── 이야기 키 (본 장면은 slot.sto) ───────── */
const STORY_KEYS = ['forest_in', 'forest_boss', 'mine_in', 'mine_boss', 'fort_in', 'fort_boss', 'ice_in', 'ice_boss', 'lava_in', 'lava_boss', 'ending', 'temple_in', 'temple_boss', 'spire_in', 'spire_boss', 'spire_truth', 'home', 'mem_forest', 'forget', 'mem_mine', 'mem_fort', 'leave', 'mem_ice', 'mem_lava', 'record', 'void_in', 'void_face', 'end_normal', 'end_true'];
/* ───────── 몬스터 도감: 던전별 줄 (처음 나오는 던전 기준) ───────── */
const BOOK = [
  { d: 'forest', t: ['gob', 'sling', 'boar', 'shield', 'boss'] },
  { d: 'mine', t: ['miner', 'bomber', 'golem', 'rockking'] },
  { d: 'fort', t: ['knight', 'archer', 'mage', 'darkknight'] },
  { d: 'ice', t: ['frostgob', 'icethrower', 'wolf', 'yeti', 'icemage', 'icelord'] },
  { d: 'lava', t: ['flamegob', 'magmabomber', 'hound', 'firemage', 'magmagolem', 'flamelord'] },
  { d: 'temple', t: ['fishman', 'jelly', 'crab', 'shark', 'coralgolem', 'priestess'] },   // 2장 ③ 가라앉은 신전
  { d: 'spire', t: ['harpy', 'sprite', 'windknight', 'turret', 'griffon', 'titan'] },   // 2장 ④ 폭풍 첨탑
  { d: 'void', t: ['king'] },   // 4장 공허의 틈 (졸개는 원래 던전의 몬스터로 세요)
  { d: 'forest', rift: true, t: ['r_gob', 'r_sling', 'r_boar', 'r_shield', 'r_boss'] },   // 2장-2b 균열 숲 (균열 줄은 도감 둘째 쪽)
  { d: 'mine', rift: true, t: ['r_miner', 'r_bomber', 'r_golem', 'r_rockking'] },
  { d: 'fort', rift: true, t: ['r_knight', 'r_archer', 'r_mage', 'r_darkknight'] },
  { d: 'ice', rift: true, t: ['r_frostgob', 'r_icethrower', 'r_wolf', 'r_yeti', 'r_icemage', 'r_icelord'] },
  { d: 'lava', rift: true, t: ['r_flamegob', 'r_magmabomber', 'r_hound', 'r_firemage', 'r_magmagolem', 'r_flamelord'] }
];
const BOOK_IDS = BOOK.flatMap(r => r.t);
const BOOK_TXT = {
  king: '이름을 잊은 채 문을 지키던 이. 늘 누군가의 이야기를 들려주고 있었어요.',
  gob: '숲에 사는 작은 약탈자. 혼자는 약하지만 늘 떼로 다녀요.',
  sling: '멀리서 돌을 던지는 고블린. 가까이 붙으면 허둥대요.',
  boar: '숲의 사나운 멧돼지. 눈앞의 것은 무엇이든 들이받아요.',
  shield: '나무 방패를 든 고블린. 앞은 단단하지만 등은 허술해요.',
  boss: '고블린 무리의 우두머리. 무언가에 쫓겨 숲으로 내려왔어요.',
  miner: '버려진 광산에 눌러앉은 고블린. 곡괭이가 꽤 아파요.',
  bomber: '광산 화약을 훔쳐 던지는 말썽꾼이에요.',
  golem: '땅속 열기에 깨어난 바위. 웬만한 공격엔 꿈쩍도 안 해요.',
  rockking: '광산 가장 깊은 곳의 거대한 골렘. 몸속이 용암처럼 뜨거워요.',
  knight: '흑철 기사단의 병사. 무거운 갑옷과 긴 검을 써요.',
  archer: '성벽 위의 명사수. 화살이 아주 빨라요.',
  mage: '땅속 불의 힘을 빌려 마법진을 그려요.',
  darkknight: '심연의 불을 손에 넣으려 한 기사단의 우두머리.',
  frostgob: '추위에 털이 하얗게 센 고블린. 맞으면 몸이 얼어붙어요.',
  icethrower: '얼음덩이를 던져 바닥을 빙판으로 만들어요.',
  wolf: '얼음 동굴의 사냥꾼. 무리 지어 빠르게 달려들어요.',
  yeti: '커다란 털북숭이. 힘은 세지만 빙판 위에선 잘 미끄러져요.',
  icemage: '냉기를 모아 땅을 얼리는 주술사예요.',
  icelord: '깊은 곳의 불을 피해 올라온 얼음 동굴의 왕.',
  flamegob: '용암 열기에 몸이 달아오른 고블린.',
  magmabomber: '끓는 용암을 담은 폭탄을 던져요.',
  hound: '불꽃을 두른 사냥개. 지나간 자리도 뜨거워요.',
  firemage: '불기둥을 불러내는 심연의 주술사예요.',
  magmagolem: '녹은 바위로 된 골렘. 쓰러진 자리에 용암이 남아요.',
  flamelord: '심연 맨 아래에서 깨어난 불의 주인. 모든 일의 시작이에요.',
  r_gob: '균열에 물들어 몸집이 커진 고블린. 둘이 짝을 지어 앞뒤로 덤벼요.',
  r_sling: '피하는 버릇을 읽고 그 앞에 미리 돌을 던져요.',
  r_boar: '돌진 끝에서 발을 구르고 한 번 꺾어 다시 달려요.',
  r_shield: '동료 앞을 막아서서 화살과 원거리 기술을 받아내요.',
  r_boss: '균열의 힘을 삼킨 우두머리. 분신을 거느리고 부하를 불러내요.',
  r_miner: '균열 속 깊이 파고든 광부. 땅속으로 사라졌다 발밑에서 솟구쳐요.',
  r_bomber: '폭탄을 한꺼번에 흩뿌려 도망칠 길을 막아요.',
  r_golem: '균열이 스민 바위 몸. 몸을 둥글게 말아 굴러와요.',
  r_rockking: '균열을 삼킨 골렘의 왕. 땅을 갈라 줄지어 터뜨려요.',
  r_knight: '균열에 물든 성채 기사. 한 번 막아도 곧바로 두 번째 칼이 와요.',
  r_archer: '세 줄로 화살을 쏘아 위아래로 빠질 곳을 줄여요.',
  r_mage: '다친 동료에게 치유의 빛을 보내요. 먼저 끊어야 해요.',
  r_darkknight: '균열의 기사단장. 칼을 세우고 기다렸다가 받아쳐요.',
  r_frostgob: '얼음 위를 미끄러져 달려들고, 지나간 자리를 얼려요.',
  r_icethrower: '고드름으로 둘레를 막고, 가운데는 조금 늦게 떨어뜨려요.',
  r_wolf: '울부짖어 무리를 부르면 늑대들이 차례로 달려들어요.',
  r_yeti: '발을 굴러 둘레를 꽁꽁 얼려요. 가까이 오래 있으면 위험해요.',
  r_icemage: '동료에게 얼음 갑옷을 입혀요. 세 번 때리면 깨져요.',
  r_icelord: '균열을 삼킨 서리 거인 왕. 얼음 거울로 화살과 공격을 막아요.',
  r_flamegob: '쓰러지기 직전이 되면 몸이 부풀어 달려와 터져요.',
  r_magmabomber: '커다란 용암 폭탄을 던져 바닥을 용암으로 덮어요.',
  r_hound: '높이 뛰어올라 표시한 자리에 덮쳐요.',
  r_firemage: '하늘에서 큰 불덩이를 떨어뜨려요. 붉은 원 밖으로!',
  r_magmagolem: '주먹으로 땅을 쳐 내 쪽으로 용암을 줄지어 솟게 해요.',
  r_flamelord: '균열의 불을 품은 화염 군주. 발밑부터 용암이 점점 넓어져요.'
};
// 처음 만날 때 뜨는 도움말 (game.js enterRoom) — 도감 '공략'에도 써요
const ETIPS = { sling: '투석 고블린 — 돌은 점프나 회피로 피하세요', boar: '멧돼지 — 위아래로 줄을 바꿔 돌진을 피하세요', shield: '방패병 — 뒤를 치거나 띄우는 공격으로 깨세요',
  bomber: '폭탄 고블린 — 빨간 원이 터지기 전에 빠져나오세요', golem: '바위 골렘 — 약한 공격엔 안 움찔해요 · 스킬과 띄우기로', knight: '성채 기사 — 방패를 들고 빨리 돌아봐요 · 뒤를 노리세요',
  archer: '성채 궁수 — 화살이 빨라요 · 줄을 바꿔 피하세요', mage: '주술사 — 발밑 마법진이 보이면 바로 움직이세요', rockking: '골렘 왕 — 땅을 치면 충격파가 바닥을 타고 와요 · 점프로 넘으세요',
  darkknight: '흑철 기사단장 — 검기는 점프로, 돌진은 줄을 바꿔 피하세요',
  frostgob: '얼음 동굴 — 빙판 위에선 미끄러져요 · 맞으면 냉기로 느려져요', wolf: '서리 늑대 — 돌진이 빨라요 · 줄을 바꿔 피하세요',
  icethrower: '얼음 투척병 — 빗나간 얼음은 바닥에 빙판을 만들어요', icemage: '빙결 주술사 — 마법진이 터진 자리는 빙판이 돼요',
  yeti: '설인 — 빙판에서 띄우거나 날리면 멀리 미끄러져요', icelord: '서리 거인 왕 — 고드름 그림자 밖으로! 적도 고드름에 맞아요',
  r_gob: '균열 고블린 — 앞뒤로 끼어 쳐요 · 벽을 등지고 한쪽부터', r_sling: '균열 투석병 — ◎이 보이면 피한 쪽 앞에 돌이 떨어져요 · 피하는 방향을 바꿔요',
  r_boar: '균열 멧돼지 — 발을 구르면 한 번 꺾어 다시 달려요', r_shield: '균열 방패병 — ◆ 동료를 막아 줘요 · 뒤로 돌아 깨세요',
  r_boss: '균열 고블린 대장 — 분신 돌진은 그림자가 있는 진짜만 아파요 · 부하가 있으면 덜 아파해요',
  r_miner: '균열 광부 — 발밑에 원이 생기면 비켜요 · 땅속에 있는 동안은 안 맞아요', r_bomber: '균열 폭탄병 — 원 3개가 나란히 생겨요 · 위아래로 빠져요',
  r_golem: '균열 골렘 — ↗ 번쩍이면 굴러와요 · 옆 줄로 비켜요', r_knight: '균열 기사 — 첫 칼 뒤에 다시 번쩍이면 두 번째 칼 · 물러섰다 쳐요',
  r_archer: '균열 궁수 — ◎ 세 줄 화살 · 구르기로 넘어요', r_mage: '균열 주술사 — ✚ 초록 선이 보이면 주술사를 때려 끊어요',
  r_rockking: '균열 골렘 왕 — 땅 가르기는 줄지어 터져요 · 줄 밖으로 비켜요', r_darkknight: '균열 흑철 기사단장 — ◆ 푸른 테가 보이면 때리지 말고 기다려요',
  r_frostgob: '균열 서리 고블린 — 미끄러져 온 자리는 빙판이에요 · 옆 줄로', r_icethrower: '균열 얼음 투척병 — ◎ 둘레에 고드름이 먼저, 가운데는 늦게 · 기다렸다 빠져요',
  r_wolf: '균열 서리 늑대 — ⚑ 울부짖으면 무리가 차례로 달려와요', r_yeti: '균열 설인 — 발 구르기 큰 원 · 멀리 빠져요',
  r_icemage: '균열 빙결 주술사 — ◆ 푸른 테 = 얼음 갑옷 (3번 때리면 깨져요)', r_icelord: '균열 서리 거인 왕 — 얼음 거울 너머는 안 맞아요 · 벽을 넘어가서 때려요',
  r_flamegob: '균열 불꽃 고블린 — 번쩍이며 달려오면 먼저 쓰러뜨리거나 멀리', r_magmabomber: '균열 용암 폭탄병 — ◎ 큰 폭탄은 용암을 남겨요',
  r_hound: '균열 화염 사냥개 — ↗ 표시한 자리로 덮쳐요 · 원 밖으로', r_firemage: '균열 화염 주술사 — ◎ 큰 불덩이 · 붉은 원 밖으로',
  r_magmagolem: '균열 용암 골렘 — 줄지어 솟는 용암 · 위아래로 비켜요', r_flamelord: '균열 화염 군주 — 용암이 넓어지면 가장자리를 피해 멀리' };
// 별: 일반 10 · 50 · 200마리, 보스 1 · 10 · 50번. 처음 채우면 보상 (SAVE.bstar로 한 번만)
const BSTAR_N = { mob: [10, 50, 200], boss: [1, 10, 50] };
const BSTAR_R = [{ gold: 500 }, { gold: 2000 }, { ess: 10 }];
const bookStars = t => { const n = (SAVE.book && SAVE.book[t]) || 0; return BSTAR_N[ETYPES[t] && ETYPES[t].boss ? 'boss' : 'mob'].filter(k => n >= k).length; };
const bookN = () => BOOK_IDS.filter(t => (SAVE.book[t] || 0) > 0).length;
/* ───────── 업적 30개 ───────── */
const ACH_STATS = ['elites', 'great', 'draws', 'awk', 'combo', 'nohit', 'sss', 'myth'];
const ACH_CATS = ['던전', '전투', '성장', '대장간', '탑', '수집'];
const ST = k => (SAVE.stats && SAVE.stats[k]) || 0;
// 던전 깬 기록은 저장 안 모든 칸을 함께 봐요 (어느 캐릭터로 깨도 돼요)
const dgClear = (id, fs) => recSlots().some(s => s.dg && s.dg[id] && fs.some(f => s.dg[id][f] && s.dg[id][f].c > 0));
const dgN = fs => DUNGEONS.filter(D => dgClear(D.id, fs)).length;
const ANYF = ['n', 'h', 'x'], HARDF = ['h', 'x'];   // 어려움으로 깨기 = 어려움 또는 지옥
const bestRank = () => Math.max(-1, ...recSlots().map(s => RANKS.indexOf(s.best)));
const bossKills = () => BOOK_IDS.filter(t => ETYPES[t].boss).reduce((a, t) => a + (SAVE.book[t] || 0), 0);
const threeN = () => ORDER.filter(id => recSlots().some(s => s.cls === id && s.lv >= 10)).length;
// 강화: 지금 칸의 낀 장비 + 가방 장비 중 최고 (부서진 건 빼요)
const enBest = () => { const s = slot(); let m = 0; for (const it of [...Object.values(s.eq || {}), ...(s.bag || [])]) if (it && !it.brk) m = Math.max(m, it.en || 0); return m; };
const lvNow = () => slot().lv, towerNow = () => slot().tower || 0;
const upTo = (f, n) => () => f() >= n, pr = (f, n) => () => [Math.min(f(), n), n];
const ACH = [
  { id: 'dg_forest', cat: '던전', n: '첫 걸음', d: '고블린 숲을 깨요(아무 난이도)', r: { gold: 1000 }, ok: () => dgClear('forest', ANYF) },
  { id: 'dg_mine', cat: '던전', n: '광산의 메아리', d: '버려진 광산을 깨요', r: { gold: 2000 }, ok: () => dgClear('mine', ANYF) },
  { id: 'dg_fort', cat: '던전', n: '검은 성벽 너머', d: '흑철 성채를 깨요', r: { gold: 3000 }, ok: () => dgClear('fort', ANYF) },
  { id: 'dg_ice', cat: '던전', n: '얼어붙은 숨', d: '얼음 동굴을 깨요', r: { gold: 5000 }, ok: () => dgClear('ice', ANYF) },
  { id: 'dg_lava', cat: '던전', n: '심연을 건너', d: '용암 심연을 깨요', r: { gold: 10000 }, title: '심연을 건넌 자', ok: () => dgClear('lava', ANYF) },
  { id: 'dg_temple', cat: '던전', n: '물의 봉인', d: '가라앉은 신전을 깨요', r: { gold: 14000 }, title: '물을 가른 자', ok: () => dgClear('temple', ANYF) },
  { id: 'dg_spire', cat: '던전', n: '바람의 봉인', d: '폭풍 첨탑을 깨요', r: { gold: 18000 }, title: '바람을 걷는 자', ok: () => dgClear('spire', ANYF) },
  { id: 'df_hard', cat: '던전', n: '강철 심장', d: '던전 5곳을 모두 어려움으로 깨요', r: { ess: 30 }, title: '강철 심장', ok: upTo(() => dgN(HARDF), 5), prog: pr(() => dgN(HARDF), 5) },
  { id: 'df_hell1', cat: '던전', n: '지옥의 첫발', d: '아무 던전이나 지옥으로 깨요', r: { ess: 20 }, ok: upTo(() => dgN(['x']), 1) },
  { id: 'df_hell', cat: '던전', n: '지옥 정복자', d: '던전 5곳을 모두 지옥으로 깨요', r: { ess: 80 }, title: '지옥 정복자', star: true, ok: upTo(() => dgN(['x']), 5), prog: pr(() => dgN(['x']), 5) },
  { id: 'cb_25', cat: '전투', n: '연타 입문', d: '한 판 최고 콤보 25', r: { gold: 2000 }, ok: upTo(() => ST('combo'), 25), prog: pr(() => ST('combo'), 25) },
  { id: 'cb_60', cat: '전투', n: '연타의 달인', d: '한 판 최고 콤보 60', r: { ess: 20 }, title: '연타의 달인', ok: upTo(() => ST('combo'), 60), prog: pr(() => ST('combo'), 60) },
  { id: 'nohit', cat: '전투', n: '무결점', d: '한 대도 안 맞고 던전을 깨요', r: { ess: 15 }, title: '무결점', ok: upTo(() => ST('nohit'), 1) },
  { id: 'rk_s', cat: '전투', n: 'S 랭크', d: 'S 랭크 이상으로 깨요', r: { gold: 2000 }, ok: () => bestRank() >= 4 },
  { id: 'rk_sss', cat: '전투', n: '완벽주의자', d: 'SSS 랭크로 깨요', r: { ess: 30 }, title: '완벽주의자', ok: () => ST('sss') >= 1 || bestRank() >= 6 },
  { id: 'elite30', cat: '전투', n: '정예 사냥꾼', d: '정예 몬스터 30마리', r: { ess: 20 }, title: '정예 사냥꾼', ok: upTo(() => ST('elites'), 30), prog: pr(() => ST('elites'), 30) },
  { id: 'boss50', cat: '전투', n: '보스 사냥꾼', d: '보스를 모두 합쳐 50번 쓰러뜨려요', r: { ess: 30 }, title: '보스 사냥꾼', ok: upTo(bossKills, 50), prog: pr(bossKills, 50) },
  { id: 'lv10', cat: '성장', n: '성장의 시작', d: 'Lv10', r: { gold: 1000 }, ok: upTo(lvNow, 10), prog: pr(lvNow, 10) },
  { id: 'lv20', cat: '성장', n: '갈림길', d: '처음 전직해요', r: { gold: 3000 }, ok: () => recSlots().some(s => s.job) },
  { id: 'awk1', cat: '성장', n: '각성', d: '각성기를 처음 써요', r: { ess: 10 }, ok: upTo(() => ST('awk'), 1) },
  { id: 'lv30', cat: '성장', n: '노련한 모험가', d: 'Lv30', r: { ess: 30 }, title: '노련한 모험가', ok: upTo(lvNow, 30), prog: pr(lvNow, 30) },
  { id: 'three', cat: '성장', n: '세 갈래 길', d: '검사 · 도객 · 궁수를 모두 Lv10까지', r: { ess: 30 }, title: '만능 모험가', ok: upTo(threeN, 3), prog: pr(threeN, 3) },
  { id: 'en5', cat: '대장간', n: '망치질', d: '장비 +5', r: { gold: 1000 }, ok: upTo(enBest, 5), prog: pr(enBest, 5) },
  { id: 'en10', cat: '대장간', n: '장인의 손', d: '장비 +10', r: { ess: 20 }, ok: upTo(enBest, 10), prog: pr(enBest, 10) },
  { id: 'en15', cat: '대장간', n: '전설의 대장장이', d: '장비 +15', r: { ess: 60 }, title: '전설의 대장장이', star: true, ok: upTo(enBest, 15), prog: pr(enBest, 15) },
  { id: 'great', cat: '대장간', n: '대성공!', d: '강화 대성공을 처음 봐요', r: { gold: 2000 }, ok: upTo(() => ST('great'), 1) },
  { id: 'tw10', cat: '탑', n: '탑 10층', d: '도전의 탑 10층', r: { ess: 15 }, ok: upTo(towerNow, 10), prog: pr(towerNow, 10) },
  { id: 'tw20', cat: '탑', n: '탑의 도전자', d: '도전의 탑 20층', r: { ess: 30 }, title: '탑의 도전자', ok: upTo(towerNow, 20), prog: pr(towerNow, 20) },
  { id: 'tw30', cat: '탑', n: '하늘을 오른 자', d: '도전의 탑 30층', r: { ess: 60 }, title: '하늘을 오른 자', star: true, ok: upTo(towerNow, 30), prog: pr(towerNow, 30) },
  { id: 'draw100', cat: '수집', n: '스킬 수집가', d: '스킬 뽑기 100번', r: { ess: 20 }, ok: upTo(() => ST('draws'), 100), prog: pr(() => ST('draws'), 100) },
  { id: 'book13', cat: '수집', n: '도감 절반', d: '도감 13종', r: { gold: 3000 }, ok: upTo(bookN, 13), prog: pr(bookN, 13) },
  { id: 'book25', cat: '수집', n: '몬스터 박사', d: '도감 25종 모두', r: { ess: 50 }, title: '몬스터 박사', star: true, ok: upTo(bookN, 25), prog: pr(bookN, 25) },
  { id: 'stamp30', cat: '성장', n: '성실한 모험가', d: '의뢰 도장 30개 모으기', r: { ess: 30 }, title: '성실한 모험가', ok: () => !!SAVE.daily && SAVE.daily.stamps >= 30, prog: pr(() => SAVE.daily ? SAVE.daily.stamps : 0, 30) },
  { id: 'myth1', cat: '수집', n: '신화의 주인', d: '신화 장비를 처음 얻어요', r: { ess: 30 }, title: '신화의 주인', star: true, ok: upTo(() => ST('myth'), 1) },
  // 2장-2b 균열
  { id: 'rift1', cat: '던전', n: '균열을 걷는 자', d: '아무 균열이나 깨요', r: { ess: 50 }, title: '균열을 걷는 자', ok: () => dgN(['r']) >= 1 },
  { id: 'mem1', cat: '던전', n: '첫 번째 기억', d: '기억 조각을 처음 찾아요', r: { ess: 40 }, ok: upTo(() => Math.max(0, ...recSlots().map(memN)), 1) },
  { id: 'mem5', cat: '던전', n: '이름을 찾아서', d: '기억 조각 5개를 모두 찾아요', r: { ess: 80 }, title: '이름을 불러 준 자', star: true, ok: upTo(() => Math.max(0, ...recSlots().map(memN)), 5), prog: pr(() => Math.max(0, ...recSlots().map(memN)), 5) },
  { id: 'void1', cat: '던전', n: '문을 닫은 세 사람', d: '공허의 틈을 깨요', r: { ess: 80 }, ok: () => recSlots().some(s => s.void && s.void.c > 0) },
  { id: 'void5', cat: '던전', n: '집에 가자', d: '기억 다섯을 모아 진짜 끝을 봐요', r: { ess: 120 }, title: '이름을 부르는 사람', star: true, ok: () => recSlots().some(s => s.void && s.void.c > 0 && (s.void.end === 'end_true' || s.sto.includes('end_true'))) },
  { id: 'rset6', cat: '수집', n: '균열 세트 완성', d: '균열 세트 6개를 한꺼번에 껴요', r: { ess: 40 }, ok: () => recSlots().some(s => RSET_KEYS.some(k => (gearStats(s).sets[k] || 0) >= 6)) }
];
const achOf = id => ACH.find(a => a.id === id);
const rewardTxt = r => r.gold ? `+${r.gold.toLocaleString('en-US')} G` : `정수 +${r.ess}`;
function giveReward(s, r) { if (r.gold) s.gold += r.gold; if (r.ess) s.ess += r.ess; }
/* ───────── 알림 (화면 위 가운데, 차례로 3초) ───────── */
const ACH_Q = [];
const ACH_T = 3;
function achToast(txt, sub, col) { ACH_Q.push({ txt, sub, col: col || '#ffd24a' }); }
function drawAchToast(t) {
  const q = ACH_Q[0]; if (!q) return; if (TALK || ENDING) { delete q.t0; return; }   // 이야기 중엔 가리지 않고, 끝난 뒤에 처음부터 보여 줘요
  if (q.t0 === undefined) { q.t0 = t; sfx('coin'); }
  const dur = ACH_Q.length > 2 ? 1.8 : ACH_T, k = t - q.t0;   // 많이 밀려 있으면 빨리 넘겨요
  if (k > dur) { ACH_Q.shift(); return; }
  const a = clamp(Math.min(k / .25, (dur - k) / .35), 0, 1), w = 440, h = 54, x = W / 2 - w / 2, y = 66 - (1 - a) * 10;
  ctx.save(); ctx.globalAlpha = a;
  rr(x, y, w, h, 10, 'rgba(14,10,24,.92)');
  ctx.strokeStyle = q.col; ctx.lineWidth = 2; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x + 1, y + 1, w - 2, h - 2, 9); else ctx.rect(x + 1, y + 1, w - 2, h - 2); ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = q.col; fitText(q.txt, W / 2, y + 23, w - 30, 17, 13, true);
  ctx.fillStyle = '#e8efe9'; fitText(q.sub, W / 2, y + 43, w - 30, 13, 11);
  ctx.restore();
}
/* ───────── 세기 · 살피기 ───────── */
// 업적: 못 깬 것 중 조건을 채운 것을 모두 줘요 (보상은 지금 캐릭터). 새로 깬 id 배열
function achCheck() {
  const s = slot(); if (!s || isOp(s)) return [];   // 운영자 캐릭터는 업적 · 도감에 안 들어가요
  const got = [];
  for (const a of ACH) {
    if (SAVE.ach[a.id] || !a.ok()) continue;
    SAVE.ach[a.id] = 1; giveReward(s, a.r); got.push(a.id);
    achToast(`업적 달성! ${a.n}`, rewardTxt(a.r) + (a.title ? ` · 칭호 「${a.title}」` : ''), a.star ? '#ffd24a' : '#c8a8ff');
    for (const id of petList()) if (PETS[id].a === a.id) achToast(`새 친구! ${PETS[id].n}`, '여관 거울의 「펫」에서 데려올 수 있어요', '#ffd0e8');
  }
  if (got.length) writeSave();
  return got;
}
// 몬스터를 쓰러뜨림 (kill): 도감 · 정예 · 도감 별 보상
function recKill(e) {
  if (!e || !BOOK_IDS.includes(e.t) || !slot() || isOp()) return;   // 허수아비 · 시험관은 도감에 없어요
  SAVE.book[e.t] = (SAVE.book[e.t] || 0) + 1;
  if (e.elite) SAVE.stats.elites++;
  const n = bookStars(e.t);
  let star = false;
  while ((SAVE.bstar[e.t] || 0) < n) {
    const k = SAVE.bstar[e.t] = (SAVE.bstar[e.t] || 0) + 1, r = BSTAR_R[k - 1];
    giveReward(slot(), r); star = true;
    achToast(`도감 ${'★'.repeat(k)} ${ETYPES[e.t].name}`, `${BSTAR_N[ETYPES[e.t].boss ? 'boss' : 'mob'][k - 1]}${ETYPES[e.t].boss ? '번' : '마리'} 쓰러뜨림 · ${rewardTxt(r)}`, '#9fe0b0');
  }
  if (star) writeSave();
  achCheck(); qEvent('kill', { e });   // 의뢰 (quest.js)
}
// 던전을 깸 (finish): 한 판 최고 콤보 · 안 맞고 · SSS
function recFinish(r) {
  if (!r || isOp()) return;
  SAVE.stats.combo = Math.max(SAVE.stats.combo || 0, r.mc || 0);
  if (r.h === 0) SAVE.stats.nohit++;
  if (r.rank === 'SSS') SAVE.stats.sss++;
  writeSave(); achCheck(); if (!DUNGEON.special || G.mem || G.void) qEvent('clear', { r });
}
// 강화 대성공 · 스킬 뽑기 · 각성기
function recStat(k, n = 1) { if (isOp()) return; SAVE.stats[k] = (SAVE.stats[k] || 0) + n; writeSave(); achCheck(); }
/* ───────── 칭호 ───────── */
// 달고 있는 칭호 (깬 기록이 있을 때만) → { n, star } | null
const titleOf = sl => { const a = sl && sl.title && SAVE.ach[sl.title] ? achOf(sl.title) : null; return a && a.title ? { n: a.title, star: !!a.star } : null; };
function titleToggle(id) {
  const a = achOf(id), s = slot(); if (!a || !s) return false;
  if (!SAVE.ach[id]) { townSay('아직 못 깬 업적이에요', '#ff8a7a'); sfx('deny'); return false; }
  if (!a.title) { townSay('칭호가 없는 업적이에요', '#9fb3aa'); sfx('deny'); return false; }
  if (s.title === id) { s.title = ''; townSay(`칭호 「${a.title}」를 뗐어요`, '#cfe0d8'); }
  else { s.title = id; townSay(`칭호 「${a.title}」를 달았어요!`, '#ffd24a'); }
  sfx('coin'); writeSave(); return true;
}
/* ───────── 마을 '기록' 탭: 작은 탭 [업적 A] [도감 S] [이야기 D] ───────── */
const REC = { sub: 0, ai: 0, as: 0, bi: 0, si: 0 };   // 작은 탭 · 업적 고른 줄 · 맨 위 줄 · 도감 칸 · 이야기 줄
const RECL = { x: 12, y: 122, w: 936, h: 406, tabX: 24, tabY: 130, tabW: 104, tabH: 28, tabGap: 8, listY: 168, rowH: 40, rows: 8 };
const REC_SUBS = [['업적', 'A'], ['도감', 'S'], ['이야기', 'D']];
const ACH_CAT_COL = { 던전: '#ff8a6a', 전투: '#ffb05a', 성장: '#9fe0b0', 대장간: '#ffd84a', 탑: '#c89cff', 수집: '#7fd8ff' };
const recScroll = () => { REC.as = clamp(REC.as, Math.max(0, REC.ai - RECL.rows + 1), Math.min(REC.ai, ACH.length - RECL.rows)); };
function recInput() {
  for (let i = 0; i < REC_SUBS.length; i++) if (pressed.has(REC_SUBS[i][1])) { if (REC.sub !== i) { REC.sub = i; sfx('coin'); } return; }
  if (pressed.has('jump') || pressed.has('pause') || pressed.has('char')) { townBack(); return; }
  if (REC.sub === 0) {
    if (pressed.has('left') || pressed.has('right')) { setTab(TOWN.tab + (pressed.has('left') ? -1 : 1)); return; }
    const n = ACH.length;
    if (pressed.has('up')) REC.ai = (REC.ai + n - 1) % n;
    if (pressed.has('down')) REC.ai = (REC.ai + 1) % n;
    recScroll();
    if (pressed.has('atk') || pressed.has('start')) titleToggle(ACH[REC.ai].id);
  } else if (REC.sub === 1) bookInput();
  else storyListInput();   // story.js
}
function recClick(lx, ly) {
  const L = RECL;
  for (let i = 0; i < REC_SUBS.length; i++) { const x = L.tabX + i * (L.tabW + L.tabGap); if (lx >= x && lx < x + L.tabW && ly >= L.tabY && ly < L.tabY + L.tabH) { if (REC.sub !== i) { REC.sub = i; sfx('coin'); } return true; } }
  if (REC.sub === 0) for (let j = 0; j < L.rows; j++) {
    const i = REC.as + j, y = L.listY + j * L.rowH;
    if (i < ACH.length && lx >= L.x + 8 && lx < L.x + L.w - 16 && ly >= y && ly < y + L.rowH - 4) { if (REC.ai === i) titleToggle(ACH[i].id); else { REC.ai = i; sfx('coin'); } return true; }
  }
  if (REC.sub === 1) return bookClick(lx, ly);
  if (REC.sub === 2) return storyListClick(lx, ly);   // story.js
  return false;
}
function recHelp(s) { ctx.textAlign = 'center'; ctx.font = `12px ${FONT}`; ctx.fillStyle = '#9f96b3'; fitText(s, W / 2, RECL.y + RECL.h - 10, RECL.w - 40, 12, 10); }
function drawRecTab(t) {
  const L = RECL;
  rr(L.x, L.y, L.w, L.h, 12, 'rgba(3,10,8,.88)');
  REC_SUBS.forEach(([nm, k], i) => {
    const x = L.tabX + i * (L.tabW + L.tabGap), on = i === REC.sub;
    rr(x, L.tabY, L.tabW, L.tabH, 7, on ? 'rgba(60,44,90,.95)' : 'rgba(20,18,30,.9)');
    if (on) { ctx.fillStyle = '#c8a8ff'; ctx.fillRect(x + 8, L.tabY + L.tabH - 3, L.tabW - 16, 2); }
    ctx.textAlign = 'center'; ctx.font = `bold 14px ${FONT}`; ctx.fillStyle = on ? '#f4ecff' : '#8f86a3'; ctx.fillText(`${nm} ${k}`, x + L.tabW / 2, L.tabY + 19);
  });
  if (REC.sub === 0) drawAchList(t);
  else if (REC.sub === 1) drawBook(t);
  else drawStoryList(t);   // story.js
}
function lockIcon(x, y, c) {
  ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y - 3, 4.5, Math.PI, 0); ctx.lineTo(x + 4.5, y); ctx.moveTo(x - 4.5, y); ctx.lineTo(x - 4.5, y - 3); ctx.stroke();
  rr(x - 7, y - 1, 14, 10, 2, c);
}
function drawAchList(t) {
  const L = RECL, s = slot(), done = ACH.filter(a => SAVE.ach[a.id]).length, rw = L.w - 24;
  ctx.textAlign = 'right'; ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#e8dcff'; ctx.fillText(`업적 ${done} / ${ACH.length}`, L.x + L.w - 24, L.tabY + 20);
  for (let j = 0; j < L.rows; j++) {
    const i = REC.as + j, a = ACH[i]; if (!a) break;
    const y = L.listY + j * L.rowH, h = L.rowH - 4, on = i === REC.ai, got = !!SAVE.ach[a.id], worn = s && s.title === a.id;
    rr(L.x + 8, y, rw, h, 8, on ? 'rgba(44,34,66,.96)' : got ? 'rgba(18,26,22,.92)' : 'rgba(14,14,20,.9)');
    if (on) { ctx.strokeStyle = '#c8a8ff'; ctx.lineWidth = 2; ctx.strokeRect(L.x + 9, y + 1, rw - 2, h - 2); }
    const ix = L.x + 28, iy = y + h / 2;
    if (got) { circ(ix, iy, 10, a.star ? '#ffd24a' : '#3fbf6a'); ctx.strokeStyle = '#0b1a12'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(ix - 5, iy); ctx.lineTo(ix - 1.5, iy + 4); ctx.lineTo(ix + 5, iy - 4); ctx.stroke(); }
    else lockIcon(ix, iy, '#56605c');
    // 이름 · 묶음 · 조건
    ctx.textAlign = 'left'; ctx.fillStyle = got ? '#f4fbf6' : '#b4bfba'; fitText(a.n, L.x + 48, y + 16, 380, 15, 12, true);
    ctx.font = `bold 11px ${FONT}`; ctx.fillStyle = ACH_CAT_COL[a.cat]; ctx.fillText(a.cat, L.x + 48, y + 31); const cw = ctx.measureText(a.cat).width;
    ctx.fillStyle = '#9fb3aa'; fitText(a.d, L.x + 48 + cw + 8, y + 31, 380 - cw - 8, 12, 10);
    // 보상 · 칭호
    const rx = L.x + 470;
    ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = a.r.gold ? '#ffd84a' : '#9fe0ff'; ctx.fillText(rewardTxt(a.r), rx, y + 16);
    if (a.title) { ctx.fillStyle = a.star ? '#ffd24a' : '#c8a8ff'; fitText(`${a.star ? '★ ' : ''}칭호 「${a.title}」${worn ? '  · 달고 있음' : ''}`, rx, y + 31, 270, 12, 10, worn); }
    // 진행
    const px = L.x + 8 + rw - 14; ctx.textAlign = 'right';
    if (got) { ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = '#7fe08a'; ctx.fillText('달성!', px, y + 22); }
    else if (a.prog) {
      const [c, m] = a.prog(); ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = '#e8efe9'; ctx.fillText(`${c} / ${m}`, px, y + 16);
      rr(px - 110, y + 23, 110, 6, 3, 'rgba(255,255,255,.1)'); rr(px - 110, y + 23, 110 * clamp(c / m, 0, 1), 6, 3, '#c8a8ff');
    } else { ctx.font = `12px ${FONT}`; ctx.fillStyle = '#6f8580'; ctx.fillText('아직', px, y + 22); }
  }
  // 스크롤 막대
  const H = L.rows * L.rowH - 4, bx = L.x + L.w - 11;
  rr(bx, L.listY, 3, H, 2, 'rgba(255,255,255,.08)'); rr(bx, L.listY + H * REC.as / ACH.length, 3, H * L.rows / ACH.length, 2, '#c8a8ff');
  recHelp('↑↓ 고르기  ·  Enter 칭호 달기 / 떼기  ·  A 업적  S 도감  D 이야기  ·  ←→ 다른 탭  ·  X 나가기');
}
/* ───────── 기록 → 도감: 왼쪽 격자(던전별 줄) · 오른쪽 자세히 ───────── */
// 도감 쪽: 0 = 보통 던전 줄 · 1 = 균열 줄. 칸 크기는 줄이 가장 많은 쪽에 맞춰요
const bookPg = r => BOOK[r].rift ? 1 : 0;
const bookPr = r => BOOK.slice(0, r).filter(q => !!q.rift === !!BOOK[r].rift).length;
const BOOK_PGN = Math.max(BOOK.filter(q => !q.rift).length, BOOK.filter(q => q.rift).length);
const BOOKL = { gx: 108, gy: 172, cell: Math.min(62, Math.floor(316 / BOOK_PGN) - 4), gap: 4,
  lx: 26, dx: 516, dy: 166, dw: 418, dh: 334 };
const bookPos = i => { let n = 0; for (let r = 0; r < BOOK.length; r++) { if (i < n + BOOK[r].t.length) return { r, c: i - n }; n += BOOK[r].t.length; } return { r: 0, c: 0 }; };
const bookIdx = (r, c) => BOOK.slice(0, r).reduce((a, q) => a + q.t.length, 0) + c;
const bookCell = i => { const { r, c } = bookPos(i), L = BOOKL; return { x: L.gx + c * (L.cell + L.gap), y: L.gy + bookPr(r) * (L.cell + L.gap), s: L.cell, pg: bookPg(r) }; };
const dgName = id => id === 'void' ? '공허의 틈' : (DUNGEONS.find(D => D.id === id) || {}).name || '';
// 글을 폭에 맞춰 줄로 나눠요 (띄어쓰기 기준, 너무 긴 말은 글자 단위로). ctx.font를 먼저 정해 두고 불러요
function wrapLines(txt, maxW) {
  const out = []; let line = '';
  for (const w of String(txt).split(' ')) { const t = line ? line + ' ' + w : w; if (!line || ctx.measureText(t).width <= maxW) line = t; else { out.push(line); line = w; } }
  if (line) out.push(line);
  return out.flatMap(l => { if (ctx.measureText(l).width <= maxW) return [l]; const r = []; let c = ''; for (const ch of l) { if (c && ctx.measureText(c + ch).width > maxW) { r.push(c); c = ch; } else c += ch; } if (c) r.push(c); return r; });
}
const BLACKS = {};
// 적 대기 그림 한 칸을 (cx, by: 발밑)에 높이 · 폭 안에 맞춰 그려요. dark: 검은 그림자
function drawFoe(t, cx, by, maxW, maxH, dark) {
  if (t === 'king') { const im = dark ? oSil('#2c343c') : VIMG.void; if (!imOk(VIMG.void)) return; const [sx, sy, w, h, ax, ay] = VOSPR.s.idle0, k = Math.min(maxW / w, maxH / h, 3); ctx.save(); if (!dark) vGlow(cx, by - h * k * .5, h * k * .62, .6, '150,110,235'); ctx.imageSmoothingEnabled = false; ctx.drawImage(im, sx, sy, w, h, cx - ax * k, by - ay * k, w * k, h * k); ctx.restore(); return; }
  const id = 'e_' + t, f = SHEETS[id] && SHEETS[id].idle && SHEETS[id].idle[0]; if (!f || !imgReady(id)) return;
  const [sx, sy, w, h, ax, ay] = f, k = Math.min(maxW / w, maxH / h, 3);
  let im = IMGS[id];
  if (dark) { if (!BLACKS[id]) BLACKS[id] = silhouette(IMGS[id], '#2c343c'); im = BLACKS[id]; }
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(im, sx, sy, w, h, cx - ax * k, by - ay * k, w * k, h * k); ctx.restore();
}
function bookInput() {
  let { r, c } = bookPos(REC.bi); const n = BOOK[r].t.length;
  if (pressed.has('left')) { if (c === 0) { setTab(TOWN.tab - 1); return; } c--; }
  if (pressed.has('right')) { if (c === n - 1) { setTab(TOWN.tab + 1); return; } c++; }
  if (pressed.has('up') && r > 0) { r--; c = Math.min(c, BOOK[r].t.length - 1); }
  if (pressed.has('down') && r < BOOK.length - 1) { r++; c = Math.min(c, BOOK[r].t.length - 1); }
  const i = bookIdx(r, c); if (i !== REC.bi) { REC.bi = i; sfx('coin'); }
}
function bookClick(lx, ly) {
  const pg = bookPg(bookPos(REC.bi).r);
  for (let i = 0; i < BOOK_IDS.length; i++) { const q = bookCell(i); if (q.pg !== pg) continue; if (lx >= q.x && lx < q.x + q.s && ly >= q.y && ly < q.y + q.s) { if (REC.bi !== i) { REC.bi = i; sfx('coin'); } return true; } }
  return false;
}
const starTxt = n => '★'.repeat(n) + '☆'.repeat(3 - n);
function drawBook(t) {
  const L = BOOKL;
  ctx.textAlign = 'right'; ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#e8dcff'; ctx.fillText(`도감 ${bookN()} / ${BOOK_IDS.length}`, RECL.x + RECL.w - 24, RECL.tabY + 20);
  // 격자 (지금 쪽만)
  const pg = bookPg(bookPos(REC.bi).r);
  ctx.font = `bold 15px ${FONT}`; const cw = ctx.measureText(`도감 ${bookN()} / ${BOOK_IDS.length}`).width;   // 쪽 표시는 도감 수 왼쪽에
  ctx.textAlign = 'right'; ctx.font = `bold 12px ${FONT}`; ctx.fillStyle = pg ? '#c89cff' : '#9fb3aa';
  ctx.fillText(pg ? '균열 쪽 2/2 · ↑ 보통' : '보통 1/2 · ↓ 균열', RECL.x + RECL.w - 24 - cw - 14, RECL.tabY + 20);
  BOOK.forEach((row, r) => {
    if (bookPg(r) !== pg) return;
    const y = L.gy + bookPr(r) * (L.cell + L.gap);
    ctx.textAlign = 'left'; ctx.fillStyle = '#b9aed0'; fitText(dgName(row.d) + (row.rift ? ' 균열' : ''), L.lx, y + L.cell / 2 + 5, L.gx - L.lx - 8, 12, 10, true);
  });
  BOOK_IDS.forEach((id, i) => {
    const q = bookCell(i), on = i === REC.bi, n = SAVE.book[id] || 0, boss = ETYPES[id].boss; if (q.pg !== pg) return;
    rr(q.x, q.y, q.s, q.s, 8, on ? 'rgba(50,40,74,.98)' : n ? 'rgba(22,30,28,.95)' : 'rgba(12,12,16,.95)');
    if (boss) { ctx.strokeStyle = 'rgba(255,120,90,.5)'; ctx.lineWidth = 1; ctx.strokeRect(q.x + 2.5, q.y + 2.5, q.s - 5, q.s - 5); }
    if (on) { ctx.strokeStyle = '#c8a8ff'; ctx.lineWidth = 2; ctx.strokeRect(q.x + 1, q.y + 1, q.s - 2, q.s - 2); }
    ctx.save(); ctx.beginPath(); ctx.rect(q.x + 2, q.y + 2, q.s - 4, q.s - 4); ctx.clip();
    drawFoe(id, q.x + q.s / 2, q.y + q.s - 10, q.s - 10, q.s - 16, !n); ctx.restore();
    const st = bookStars(id); for (let k = 0; k < 3; k++) circ(q.x + q.s / 2 - 8 + k * 8, q.y + q.s - 5, 2.4, k < st ? '#ffd24a' : 'rgba(255,255,255,.14)');
  });
  // 자세히
  const id = BOOK_IDS[REC.bi], E = ETYPES[id], n = SAVE.book[id] || 0, seen = n > 0, boss = !!E.boss, st = bookStars(id), x = L.dx, y = L.dy;
  rr(x, y, L.dw, L.dh, 10, 'rgba(16,14,24,.92)');
  rr(x + 12, y + 12, 150, 150, 8, 'rgba(0,0,0,.35)');
  ell(x + 87, y + 148, 52, 8, 'rgba(0,0,0,.45)');
  drawFoe(id, x + 87, y + 148, 136, 128, !seen);
  const tx = x + 176, tw = L.dw - 176 - 14;
  ctx.textAlign = 'left'; ctx.fillStyle = seen ? (boss ? '#ffb09a' : '#f4fbf6') : '#8f86a3'; fitText(seen ? E.name : '???', tx, y + 36, tw, 21, 14, true);
  ctx.font = `12px ${FONT}`; ctx.fillStyle = '#9fb3aa'; ctx.fillText(`사는 곳  ${dgName(BOOK[bookPos(REC.bi).r].d)}${BOOK[bookPos(REC.bi).r].rift ? ' 균열' : ''}${boss ? '  ·  보스' : ''}`, tx, y + 60);
  ctx.font = `bold 14px ${FONT}`; ctx.fillStyle = '#e8efe9'; ctx.fillText(`쓰러뜨림 ${n.toLocaleString('en-US')}`, tx, y + 86);
  ctx.font = `bold 18px ${FONT}`; ctx.fillStyle = '#ffd24a'; ctx.fillText(starTxt(st), tx, y + 114);
  const goal = BSTAR_N[boss ? 'boss' : 'mob'];
  ctx.font = `12px ${FONT}`; ctx.fillStyle = '#b9aed0';
  fitText(st >= 3 ? '별을 모두 모았어요!' : `다음 별: ${goal[st]}${boss ? '번' : '마리'} · 보상 ${rewardTxt(BSTAR_R[st])}`, tx, y + 138, tw, 12, 10);
  // 설명 · 공략
  let ly = y + 192;
  if (!seen) { ctx.font = `14px ${FONT}`; ctx.fillStyle = '#8f86a3'; ctx.fillText('아직 만나지 못했어요', x + 16, ly); }
  else {
    ctx.font = `14px ${FONT}`; ctx.fillStyle = '#e8efe9';
    for (const l of wrapLines(BOOK_TXT[id], L.dw - 32).slice(0, 4)) { ctx.fillText(l, x + 16, ly); ly += 22; }
    const tip = ETIPS[id] && (ETIPS[id].split(' — ').slice(1).join(' — ') || ETIPS[id]);
    if (tip) {
      ly += 12; ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = '#9fe0b0'; ctx.fillText('공략', x + 16, ly); const pw = ctx.measureText('공략').width + 10;
      ctx.font = `13px ${FONT}`; ctx.fillStyle = '#cfeadb';
      for (const l of wrapLines(tip, L.dw - 32 - pw).slice(0, 3)) { ctx.fillText(l, x + 16 + pw, ly); ly += 20; }
    }
  }
  recHelp('↑↓←→ 고르기  ·  많이 쓰러뜨리면 별 ★ 보상  ·  A 업적  S 도감  D 이야기  ·  끝에서 ←→ 다른 탭  ·  X 나가기');
}

// 2장 ③ 가라앉은 신전: 도감 글 · 처음 만날 때 도움말
Object.assign(BOOK_TXT, {
  fishman: '신전을 지키는 어인 병사. 긴 창으로 멀리서 찔러요.',
  jelly: '물 위를 떠다니는 해파리 주술사. 번개가 물에 닿으면 웅덩이 전체가 찌릿해요.',
  crab: '단단한 집게 방패를 든 게 병사. 등껍질 뒤쪽은 약해요.',
  shark: '물속에 숨었다가 튀어나와 들이받는 상어.',
  coralgolem: '산호가 뭉쳐 생긴 골렘. 물에 서 있으면 조금씩 아물어요.',
  priestess: '가라앉은 신전에서 물의 봉인을 지켜 온 무녀.'
});
Object.assign(ETIPS, {
  fishman: '어인 창병 — 창이 길어요! 창끝 밖에서 기다렸다가 파고드세요',
  jelly: '해파리 주술사 — 번쩍이는 물웅덩이에서 나오세요, 곧 감전돼요',
  crab: '게 방패병 — 앞은 막혀요. 등 뒤를 치면 1.5배',
  shark: '돌격 상어 — 지느러미만 보이면 곧 튀어나와요, 줄을 바꿔 피하세요',
  coralgolem: '산호 골렘 — 쓰러질 때 산호 조각이 튀어요 · 물 밖으로 끌어내세요',
  priestess: '심해의 무녀 — 밀물이 오면 위쪽으로! 소용돌이는 구르기로 빠져나와요'
});

// 2장 ④ 폭풍 첨탑
Object.assign(BOOK_TXT, {
  harpy: '첨탑 꼭대기에 둥지를 튼 하피. 돌풍을 타고 멀리서 화살을 쏴요.',
  sprite: '번개가 뭉쳐 생긴 정령. 바닥에 벼락을 불러요.',
  windknight: '바람을 두른 기사. 찌르기에 맞으면 멀리 날아가요.',
  turret: '첨탑 벽에 박힌 돌 포탑. 움직이지 않고 돌을 쏴요.',
  griffon: '하늘을 나는 사자 독수리. 높이 솟았다가 내리꽂아요.',
  titan: '첨탑 꼭대기에서 바람의 봉인을 지켜 온 거신.'
});
Object.assign(ETIPS, {
  harpy: '하피 궁수 — 돌풍을 안 받아요. 바람이 불 땐 화살이 빨라져요',
  sprite: '번개 정령 — 바닥이 노랗게 빛나면 곧 벼락! 벼락은 다른 적도 맞혀요',
  windknight: '바람 기사 — 앞은 막혀요. 찌르기에 맞으면 멀리 밀려나요',
  turret: '돌 포탑 — 움직이지 않아요. 줄을 바꿔 피하고 다가가 부수세요',
  griffon: '그리폰 — 솟은 동안은 못 때려요. 내리꽂은 뒤 쉬는 틈을 노리세요',
  titan: '폭풍 거신 — 폭풍의 눈이 열리면 거신 곁 원 안으로! 회오리는 구르기로'
});
