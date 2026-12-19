// 던전 브레이커 — 기록: 업적 · 몬스터 도감 · 이야기 키 (규칙 · 세기 · 알림)
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요.
// save.js보다 먼저 읽혀요 (저장 정리 normRec가 업적 id · 도감 id로 거르니까). 맨 위에서는 SAVE를 건드리지 않아요.
/* ───────── 이야기 키 (본 장면은 slot.sto) ───────── */
const STORY_KEYS = ['forest_in', 'forest_boss', 'mine_in', 'mine_boss', 'fort_in', 'fort_boss', 'ice_in', 'ice_boss', 'lava_in', 'lava_boss', 'ending'];
/* ───────── 몬스터 도감: 던전별 줄 (처음 나오는 던전 기준) ───────── */
const BOOK = [
  { d: 'forest', t: ['gob', 'sling', 'boar', 'shield', 'boss'] },
  { d: 'mine', t: ['miner', 'bomber', 'golem', 'rockking'] },
  { d: 'fort', t: ['knight', 'archer', 'mage', 'darkknight'] },
  { d: 'ice', t: ['frostgob', 'icethrower', 'wolf', 'yeti', 'icemage', 'icelord'] },
  { d: 'lava', t: ['flamegob', 'magmabomber', 'hound', 'firemage', 'magmagolem', 'flamelord'] }
];
const BOOK_IDS = BOOK.flatMap(r => r.t);
const BOOK_TXT = {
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
  flamelord: '심연 맨 아래에서 깨어난 불의 주인. 모든 일의 시작이에요.'
};
// 별: 일반 10 · 50 · 200마리, 보스 1 · 10 · 50번. 처음 채우면 보상 (SAVE.bstar로 한 번만)
const BSTAR_N = { mob: [10, 50, 200], boss: [1, 10, 50] };
const BSTAR_R = [{ gold: 500 }, { gold: 2000 }, { ess: 10 }];
const bookStars = t => { const n = (SAVE.book && SAVE.book[t]) || 0; return BSTAR_N[ETYPES[t] && ETYPES[t].boss ? 'boss' : 'mob'].filter(k => n >= k).length; };
const bookN = () => BOOK_IDS.filter(t => (SAVE.book[t] || 0) > 0).length;
/* ───────── 업적 30개 ───────── */
const ACH_STATS = ['elites', 'great', 'draws', 'awk', 'combo', 'nohit', 'sss'];
const ACH_CATS = ['던전', '전투', '성장', '대장간', '탑', '수집'];
const ST = k => (SAVE.stats && SAVE.stats[k]) || 0;
// 던전 깬 기록은 저장 안 모든 칸을 함께 봐요 (어느 캐릭터로 깨도 돼요)
const dgClear = (id, fs) => SAVE.slots.some(s => s.dg && s.dg[id] && fs.some(f => s.dg[id][f] && s.dg[id][f].c > 0));
const dgN = fs => DUNGEONS.filter(D => dgClear(D.id, fs)).length;
const ANYF = ['n', 'h', 'x'], HARDF = ['h', 'x'];   // 어려움으로 깨기 = 어려움 또는 지옥
const bestRank = () => Math.max(-1, ...SAVE.slots.map(s => RANKS.indexOf(s.best)));
const bossKills = () => BOOK_IDS.filter(t => ETYPES[t].boss).reduce((a, t) => a + (SAVE.book[t] || 0), 0);
const threeN = () => ORDER.filter(id => SAVE.slots.some(s => s.cls === id && s.lv >= 10)).length;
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
  { id: 'lv20', cat: '성장', n: '갈림길', d: '처음 전직해요', r: { gold: 3000 }, ok: () => SAVE.slots.some(s => s.job) },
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
  { id: 'book25', cat: '수집', n: '몬스터 박사', d: '도감 25종 모두', r: { ess: 50 }, title: '몬스터 박사', star: true, ok: upTo(bookN, 25), prog: pr(bookN, 25) }
];
const achOf = id => ACH.find(a => a.id === id);
const rewardTxt = r => r.gold ? `+${r.gold.toLocaleString('en-US')} G` : `정수 +${r.ess}`;
function giveReward(s, r) { if (r.gold) s.gold += r.gold; if (r.ess) s.ess += r.ess; }
/* ───────── 알림 (화면 위 가운데, 차례로 3초) ───────── */
const ACH_Q = [];
const ACH_T = 3;
function achToast(txt, sub, col) { ACH_Q.push({ txt, sub, col: col || '#ffd24a' }); }
function drawAchToast(t) {
  const q = ACH_Q[0]; if (!q) return;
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
  const s = slot(); if (!s) return [];
  const got = [];
  for (const a of ACH) {
    if (SAVE.ach[a.id] || !a.ok()) continue;
    SAVE.ach[a.id] = 1; giveReward(s, a.r); got.push(a.id);
    achToast(`업적 달성! ${a.n}`, rewardTxt(a.r) + (a.title ? ` · 칭호 「${a.title}」` : ''), a.star ? '#ffd24a' : '#c8a8ff');
  }
  if (got.length) writeSave();
  return got;
}
// 몬스터를 쓰러뜨림 (kill): 도감 · 정예 · 도감 별 보상
function recKill(e) {
  if (!e || !BOOK_IDS.includes(e.t) || !slot()) return;   // 허수아비 · 시험관은 도감에 없어요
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
  achCheck();
}
// 던전을 깸 (finish): 한 판 최고 콤보 · 안 맞고 · SSS
function recFinish(r) {
  if (!r) return;
  SAVE.stats.combo = Math.max(SAVE.stats.combo || 0, r.mc || 0);
  if (r.h === 0) SAVE.stats.nohit++;
  if (r.rank === 'SSS') SAVE.stats.sss++;
  writeSave(); achCheck();
}
// 강화 대성공 · 스킬 뽑기 · 각성기
function recStat(k, n = 1) { SAVE.stats[k] = (SAVE.stats[k] || 0) + n; writeSave(); achCheck(); }
