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
  if (pressed.has('jump') || pressed.has('pause') || pressed.has('char')) { goSelect(); return; }
  if (REC.sub === 0) {
    if (pressed.has('left') || pressed.has('right')) { setTab(TOWN.tab + (pressed.has('left') ? -1 : 1)); return; }
    const n = ACH.length;
    if (pressed.has('up')) REC.ai = (REC.ai + n - 1) % n;
    if (pressed.has('down')) REC.ai = (REC.ai + 1) % n;
    recScroll();
    if (pressed.has('atk') || pressed.has('start')) titleToggle(ACH[REC.ai].id);
  } else if (pressed.has('left') || pressed.has('right')) setTab(TOWN.tab + (pressed.has('left') ? -1 : 1));
}
function recClick(lx, ly) {
  const L = RECL;
  for (let i = 0; i < REC_SUBS.length; i++) { const x = L.tabX + i * (L.tabW + L.tabGap); if (lx >= x && lx < x + L.tabW && ly >= L.tabY && ly < L.tabY + L.tabH) { if (REC.sub !== i) { REC.sub = i; sfx('coin'); } return true; } }
  if (REC.sub === 0) for (let j = 0; j < L.rows; j++) {
    const i = REC.as + j, y = L.listY + j * L.rowH;
    if (i < ACH.length && lx >= L.x + 8 && lx < L.x + L.w - 16 && ly >= y && ly < y + L.rowH - 4) { if (REC.ai === i) titleToggle(ACH[i].id); else { REC.ai = i; sfx('coin'); } return true; }
  }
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
  else if (REC.sub === 1) { if (typeof drawBook === 'function') drawBook(t); }
  else if (typeof drawStoryList === 'function') drawStoryList(t);
}
function lockIcon(x, y, c) {
  ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y - 3, 4.5, Math.PI, 0); ctx.lineTo(x + 4.5, y); ctx.moveTo(x - 4.5, y); ctx.lineTo(x - 4.5, y - 3); ctx.stroke();
  rr(x - 7, y - 1, 14, 10, 2, c);
}
function drawAchList(t) {
  const L = RECL, s = slot(), done = ACH.filter(a => SAVE.ach[a.id]).length, rw = L.w - 24;
  ctx.textAlign = 'right'; ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#e8dcff'; ctx.fillText(`업적 ${done} / ${ACH.length}`, L.x + L.w - 18, L.tabY + 20);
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
