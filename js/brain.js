// 던전 브레이커 — 2장-2b 균열 몬스터 공통 두뇌: 목표 · 공격 차례 · 역할 · 기술 점수 · 숲 균열 새 행동 · 지형 · 신호 ·
//   버릇 노리기(G.habit) · 균열 정예 특성 · 균열 보스(3단계 · 부하 · 분신 돌진) · 균열 세트 전투 훅
// myth.js 다음에 읽혀요. 균열 몬스터(d.rift)만 이 두뇌를 써요 — think() 맨 앞에서 brainThink로 갈라요. 지옥 이하는 그대로.
// 온라인 규칙: 적이 쫓는 주인공은 tgtOf(e) 한 곳에서만 정해요 (이 파일의 적 코드에서 G.p를 직접 쓰지 않아요).
/* ───────── 누구를 노릴지 ───────── */
function tgtOf(e) { return G.p; }
/* ───────── 숫자 (빌더가 다듬는 곳) ───────── */
const RIFT_TOK = 2;                                   // 동시에 덤비는 근접 균열 적 (지휘관이 있으면 +1)
const ATK_ST = ['wind', 'act', 'prep', 'charge', 'rrush', 'slamPrep', 'leap'];
const HABIT = { potDelay: .4, dodgeN: 3, dodgeWin: 3, baitT: 4, baitWind: 1.8, airT: 2.5 };
const HABIT_HUNT = { ...HABIT, potDelay: .25, dodgeN: 2 };   // 사냥꾼 특성이 살아 있으면
const SAY_MAX = 2, SAY_GAP = 4, SAY_DUR = .8;
/* ───────── 도우미 ───────── */
const riftOn = o => o && !o.dead && !o.fake && ETYPES[o.t].rift;
const riftAlive = () => G.enemies.filter(riftOn);
const isMeleeR = o => o.role !== 'ranged' && !ETYPES[o.t].boss;
const tokCap = () => RIFT_TOK + (G.enemies.some(o => !o.dead && hasAf(o, 'cmd')) ? 1 : 0);
const tokUsed = ex => G.enemies.filter(o => o !== ex && riftOn(o) && isMeleeR(o) && (ATK_ST.includes(o.state) || o.tokRes)).length;
const habitK = () => G.enemies.some(o => !o.dead && hasAf(o, 'hunter')) ? HABIT_HUNT : HABIT;
const nearOf = (e, L) => L.slice().sort((a, b) => Math.abs(a.x - e.x) + Math.abs(a.y - e.y) - Math.abs(b.x - e.x) - Math.abs(b.y - e.y))[0];
/* ───────── 신호: 말풍선 · 머리 위 표시 · 공격 전 번쩍임 (그리기는 riftfx.js) ───────── */
function say(e, txt) {
  G.sigs = G.sigs || []; G.sayAt = G.sayAt || {};
  if (G.playT - (G.sayAt[txt] ?? -99) < SAY_GAP || G.sigs.length >= SAY_MAX) return false;
  G.sayAt[txt] = G.playT; G.sigs.push({ e, txt, t: 0, dur: SAY_DUR }); return true;
}
function mark(e, icon, dur) { e.mk = { icon, t: dur }; }
function tell(e, dur) { e.tellT = Math.max(e.tellT || 0, dur); }
/* ───────── 역할: 막는 놈(front) · 돌아가는 놈(flank) · 원거리(ranged) · 노리는 놈(lurk) ───────── */
function brainRoles() {
  const L = riftAlive().filter(o => !ETYPES[o.t].boss);
  for (const o of L) { const ai = ETYPES[o.t].ai; o.role = ai === 'sling' || ai === 'mage' ? 'ranged' : ai === 'boar' ? 'lurk' : 'front'; if (o.orbit === undefined) o.orbit = Math.random() * Math.PI * 2; }
  const F = L.filter(o => o.role === 'front').sort((a, b) => (ETYPES[b.t].ai === 'shield') - (ETYPES[a.t].ai === 'shield'));   // 방패병이 앞에 남아요
  F.forEach((o, i) => { if (i % 2) o.role = 'flank'; });
  for (const o of G.enemies) if (riftOn(o) && ETYPES[o.t].boss) o.role = 'boss';
}
/* ───────── 상황 읽기 ───────── */
function brainCtx(e) {
  const p = tgtOf(e), dx = p.x - e.x, dy = p.y - e.y;
  return { p, dx, dy, adx: Math.abs(dx), ady: Math.abs(dy), back: (e.x - p.x) * p.face < 0, hpK: e.hp / e.maxHp, busy: ['move', 'hurt', 'down', 'getup'].includes(p.state),
    dodged: G.habit && G.playT - (G.habit.lastDodge ?? -99) < 3, ranged: CH && CH.id === 'serin', hz: hazardDir(p) };
}
// 둘레(260) 용암 · 빙판 쪽 (밀치기 방향). 없으면 0
function hazardDir(p) {
  let best = 0, bd = 260;
  for (const q of [...(G.lava || []), ...(G.ice || [])]) { if (p.y < q.y0 - 40 || p.y > q.y1 + 40) continue; const cx = (q.x0 + q.x1) / 2, d = Math.max(0, Math.abs(cx - p.x) - (q.x1 - q.x0) / 2); if (d < bd && d > 0) { bd = d; best = Math.sign(cx - p.x); } }
  return best;
}
const pincerMate = e => nearOf(e, riftAlive().filter(o => o !== e && o.t === e.t && Math.abs(o.x - e.x) < 300 && !ATK_ST.includes(o.state) && !(o.flankT > 0)));
const coverOf = e => nearOf(e, riftAlive().filter(o => o !== e && o.role === 'ranged' && Math.abs(o.x - e.x) < 600));
/* ───────── 기술 (몬스터 ai마다 2~4개): sc = 점수, cd = 쿨타임(초). 무게 = 점수 × 쿨 다 됨 × (방금 쓴 것 ×.4) ───────── */
const BSK = {
  gob: [
    { k: 'jab', cd: 1.1, sc: (e, c, d) => c.adx < d.reach && c.ady < 20 ? (c.busy ? 1.4 : 1) : 0 },
    { k: 'lunge', cd: 3, sc: (e, c, d) => d.charge && c.adx > 140 && c.adx < 330 && c.ady < 26 ? (c.back ? 1.5 : 1) * (d.rmove === 'roll' || d.rmove === 'slide' ? 1.3 : 1) : 0 },
    { k: 'frost', cd: 5, sc: (e, c, d) => d.rmove === 'frost' && c.adx < 200 && c.ady < 60 ? 1.4 : 0 },
    { k: 'vent', cd: 5, sc: (e, c, d) => d.rmove === 'vent' && c.adx > 120 && c.adx < 520 && c.ady < 80 ? 1.2 : 0 },
    { k: 'blast', cd: 99, sc: (e, c, d) => d.rmove === 'blast' && c.hpK < RB.blastHp && c.adx < 520 ? 4 : 0 },
    { k: 'burrow', cd: 6, sc: (e, c, d) => d.rmove === 'burrow' && c.adx > 120 && c.adx < 520 ? 1.1 : 0 },
    { k: 'pincer', cd: 6, sc: (e, c) => c.adx < 300 && tokUsed(e) + 2 <= tokCap() && pincerMate(e) ? .9 : 0 }],
  sling: [
    { k: 'throw', cd: 2.2, sc: (e, c) => c.adx < 560 && c.ady < 40 ? 1 : 0 },
    { k: 'predict', cd: 4, sc: (e, c) => c.adx < 560 && c.dodged ? 1.6 : 0 },
    { k: 'hop', cd: 3, sc: (e, c) => c.adx < 120 ? 1.4 : 0 },
    { k: 'scatter', cd: 5, sc: (e, c, d) => d.rmove === 'scatter' && c.adx < 560 ? 1.2 : 0 },
    { k: 'volley', cd: 4.5, sc: (e, c, d) => d.rmove === 'volley' && c.adx < 620 && c.ady < 40 ? 1.2 : 0 },
    { k: 'cage', cd: 6, sc: (e, c, d) => d.rmove === 'cage' && c.adx < 560 ? 1.2 : 0 },
    { k: 'lavabomb', cd: 5.5, sc: (e, c, d) => d.rmove === 'lavabomb' && c.adx < 560 ? 1.2 : 0 }],
  boar: [
    { k: 'charge', cd: 2.8, sc: (e, c) => c.adx > 110 && c.adx < 640 && c.ady < 24 ? 1 : 0 },
    { k: 'stomp', cd: 2, sc: (e, c) => c.adx < 90 && c.ady < 24 ? 1.2 : 0 },
    { k: 'howl', cd: 9, sc: (e, c, d) => d.rmove === 'howl' && c.adx < 640 && packOf(e).length ? 1.3 : 0 },
    { k: 'pounce', cd: 4.5, sc: (e, c, d) => d.rmove === 'pounce' && c.adx > 150 && c.adx < 420 ? 1.3 : 0 }],
  shield: [
    { k: 'bash', cd: 1.6, sc: (e, c, d) => c.adx < d.reach && c.ady < 20 && Math.sign(c.dx) === e.face ? 1 : 0 },
    { k: 'shove', cd: 4, sc: (e, c, d) => c.adx < d.reach && c.ady < 20 && c.hz ? 1.5 : 0 },
    { k: 'cover', cd: 4, sc: (e, c) => coverOf(e) && c.adx > 90 ? (c.ranged || G.playT - (G.lastShot ?? -99) < 2 ? 1.2 : .4) : 0 },
    { k: 'combo', cd: 3.5, sc: (e, c, d) => d.rmove === 'combo' && c.adx < d.reach && c.ady < 20 ? 1.3 : 0 }],
  mage: [
    { k: 'cast', cd: 2.4, sc: (e, c) => c.adx < 560 && c.ady < 40 ? 1 : 0 },
    { k: 'hop', cd: 3, sc: (e, c) => c.adx < 120 ? 1.2 : 0 },
    { k: 'heal', cd: 6, sc: (e, c, d) => d.rmove === 'heal' && healTo(e) ? 1.8 : 0 },
    { k: 'armor', cd: 7, sc: (e, c, d) => d.rmove === 'armor' && armorTo(e) ? 1.6 : 0 },
    { k: 'meteor', cd: 7, sc: (e, c, d) => d.rmove === 'meteor' && c.adx < 600 ? 1.1 : 0 }],
  boss: [
    { k: 'slam', cd: 1.2, sc: (e, c, d) => c.adx < d.reach && c.ady < 40 ? (c.busy ? 1.5 : 1) : 0 },
    { k: 'charge', cd: 3, sc: (e, c, d) => d.charge && c.adx > 200 && c.ady < 28 ? .8 : 0 },
    { k: 'leap', cd: 3, sc: (e, c, d) => d.moves && d.moves.leap && c.adx > 150 ? (c.adx > 220 ? .7 : .3) : 0 },
    { k: 'shock', cd: 3, sc: (e, c, d) => d.moves && d.moves.shock && c.adx > 140 ? .5 : 0 }]
};
function brainPick(e, c) {
  const d = ETYPES[e.t], L = BSK[d.ai] || [], cd = e.cdK || (e.cdK = {}); let tot = 0;
  const w = L.map(s => { let v = (cd[s.k] ?? -99) > G.playT ? 0 : Math.max(0, s.sc(e, c, d)); if (s.k === e.lastK) v *= .4; tot += v; return v; });
  if (tot <= 0) return null;
  let x = Math.random() * tot; for (let i = 0; i < L.length; i++) { x -= w[i]; if (x < 0 && w[i] > 0) return L[i].k; }
  return null;
}
// 공격 준비 (회피 남발이면 준비를 길게 · 번쩍임도 길게)
function windUp(e, d) {
  e.state = 'wind'; e.st = 0; e.vx = 0; e.tokRes = false;
  e.windMul = G.habit && G.habit.bait > G.playT ? HABIT.baitWind : 1; tell(e, d.wind * e.windMul);
}
function brainDo(e, k, c) {
  const d = ETYPES[e.t], s = (BSK[d.ai] || []).find(q => q.k === k), p = c.p;
  e.cdK = e.cdK || {}; if (s) e.cdK[k] = G.playT + s.cd; e.lastK = k; e.vx = 0; e.st = 0;
  if (e.role !== 'boss' || k !== 'cover') e.face = c.dx >= 0 ? 1 : -1;
  e.atkCd = (d.boss ? 1.4 : 1 + Math.random() * .9) * (G.riftFrenzy && d.boss ? .6 : 1);
  switch (k) {
    case 'jab': case 'bash': case 'stomp': case 'slam': case 'throw': case 'cast': windUp(e, d); break;
    case 'shove': windUp(e, d); e.shoveDir = c.hz; say(e, '밀어 버려!'); break;
    case 'lunge': case 'charge': e.state = 'prep'; tell(e, d.charge.prep); if (k === 'charge') mark(e, '↗', d.charge.prep); break;
    case 'leap': e.state = 'slamPrep'; tell(e, .45); break;
    case 'shock': e.state = 'shockPrep'; tell(e, .6); sfx('charge'); break;
    case 'hop': e.hopT = .4; e.state = 'idle'; break;
    case 'pincer': {   // 협공: 나는 앞에서, 짝은 등 뒤로 돌아가 함께 (둘 다 차례를 받아요)
      const m = pincerMate(e); windUp(e, d);
      if (m) { m.flankT = 1.6; m.tokRes = true; m.role = 'flank'; say(e, Math.random() < .5 ? '협공!' : '뒤로 돌아!'); }
      break;
    }
    case 'predict': {   // 예측 투석: 방금 피한 쪽 앞에 미리 (◎)
      const dir = (G.habit && G.habit.lastDodgeDir) || -p.face;
      castZone(p.x + dir * 110, p.y, 50, .85, d.dmg, 'rock'); mark(e, '◎', .9); e.state = 'rec'; e.recRow = 'attack'; sfx('swing');
      break;
    }
    case 'cover': e.coverT = 2.5; mark(e, '◆', 2.5); say(e, '내 뒤로!'); e.state = 'idle'; break;
    // ── 2단계 광산 · 성채 ──
    case 'burrow': {   // 땅파기: 내 발밑에 경고 원 → 파고든 동안 안 맞고 → 그 자리에서 솟구쳐요
      const x = clamp(p.x, 40, RW - 40), y = p.y; e.burrowTo = { x, y }; e.state = 'rburrow'; e.under = true;
      castZone(x, y, 56, RB.burrowT, Math.round(d.dmg * 1.3), 'rock'); dust(e.x, e.y, 8); sfx('thud'); say(e, '발밑을 봐라!');
      break;
    }
    case 'scatter': {   // 흩뿌리기: 내 자리 · 양옆에 폭탄 3개 (위아래로 빠지면 돼요)
      const x0 = p.x + (p.vx || 0) * .3;
      [-100, 0, 100].forEach((ox, i) => castZone(x0 + ox, p.y + (ox ? rand(-26, 26) : 0), 54, .9 + i * .15, d.dmg, 'rift'));
      mark(e, '◎', .9); e.state = 'rec'; e.recRow = 'attack'; sfx('swing'); break;
    }
    case 'volley': windUp(e, d); e.volleyQ = true; mark(e, '◎', d.wind); break;   // 세 줄 화살 (riftThrow)
    case 'combo': windUp(e, d); e.combo = 1; break;                                   // 두 번 베기 (riftCombo)
    // ── 3단계 얼음 · 용암 ──
    case 'frost': castZone(e.x, e.y, RB.frostR, 1, Math.round(d.dmg * 1.2), 'ice', d.chill); e.state = 'rec'; e.st = -.7; e.recRow = 'attack'; tell(e, 1); say(e, '얼어붙어라!'); sfx('charge'); break;   // 설인: 둘레 큰 원 → 빙판
    case 'vent': {   // 용암 골렘: 내 쪽으로 줄지어 솟는 분출
      const dir = Math.sign(c.dx) || e.face;
      for (let i = 0; i < RB.ventN; i++) castZone(e.x + dir * (80 + i * 85), e.y + c.dy * Math.min(1, (i + 1) / 3), 46, .7 + i * .12, Math.round(d.dmg * .8), 'erupt');
      e.state = 'rec'; e.recRow = 'attack'; G.shake = Math.max(G.shake, 6); sfx('heavy'); say(e, '터져라!'); break;
    }
    case 'blast': e.state = 'rblast'; tell(e, RB.blastT); mark(e, '◎', RB.blastT); say(e, '같이 타 버리자!'); sfx('charge'); break;   // 불꽃 고블린: 부풀어 달려와 터져요
    case 'cage': {   // 얼음 투척병: 둘레 4곳에 고드름 → 늦게 가운데 (가만히 있다가 빠지기)
      for (const [ox, oy] of [[-100, 0], [100, 0], [0, -52], [0, 52]]) castZone(p.x + ox, p.y + oy, 46, 1, d.dmg, 'icicle');
      castZone(p.x, p.y, 46, 1.7, d.dmg, 'icicle'); mark(e, '◎', 1.7); say(e, '꼼짝 마!'); e.state = 'rec'; e.recRow = 'attack'; sfx('swing'); break;
    }
    case 'lavabomb': castZone(p.x + (p.vx || 0) * .4, p.y, RB.bombR, 1.2, Math.round(d.dmg * 1.4), 'magma'); mark(e, '◎', 1.2); say(e, '용암 맛 좀 봐라!'); e.state = 'rec'; e.recRow = 'attack'; sfx('swing'); break;
    case 'howl': {   // 서리 늑대: 울부짖으면 무리가 차례로 함께 돌진
      packOf(e).forEach((o, i) => { o.rushQ = .45 + i * .3; }); mark(e, '⚑', 1.2); say(e, '아우우우!'); e.state = 'rec'; e.st = -.4; e.recRow = 'roar'; sfx('roar'); break;
    }
    case 'pounce': { const to = { x: clamp(p.x, 40, RW - 40), y: p.y }; e.pFrom = { x: e.x, y: e.y }; e.pTo = to; e.state = 'rpounce';
      castZone(to.x, to.y, 64, RB.pounceT, Math.round(d.dmg * 1.2), 'fire'); mark(e, '↗', RB.pounceT); sfx('swing'); break; }   // 화염 사냥개: 뛰어올라 덮쳐요
    case 'armor': { const a = armorTo(e); a.iceArm = RB.armorN; mark(a, '◆', 2); say(e, '얼음이여, 지켜라!'); e.state = 'rec'; e.recRow = 'attack'; sfx('flash');
      G.nums.push({ wx: a.x, wy: a.y - a.z - 110 * ETYPES[a.t].r, v: '얼음 갑옷', t: 0, c: '#9fd3ff', small: true }); break; }
    case 'meteor': castZone(p.x, p.y, RB.meteorR, 1.6, Math.round(d.dmg * 2), 'erupt'); mark(e, '◎', 1.6); tell(e, 1.2); say(e, '하늘에서 불이!'); e.state = 'rec'; e.st = -1; e.recRow = 'attack'; sfx('charge'); break;
    case 'heal': { const a = healTo(e); e.state = 'rheal'; e.healTo = a; mark(e, '✚', RB.healT); tell(e, RB.healT); say(e, '치유의 빛을!'); break; }
  }
}
/* ───────── 2단계 숫자 · 새 행동 (광산 · 성채) ───────── */
const RB = { burrowT: 1.1, healT: 1, healK: .25, healHp: .6, healR: 420, parryT: 1.6, parryK: 1.3, parryR: 200, fissN: 12, fissStep: 58, fissDelay: .8,
  armMax: 5, armK: .04, armT: 6, quakeK: 3, execHp: .3, execK: 1.4, execCd: 1 };
const RB3 = { frostR: 150, ventN: 5, blastHp: .35, blastT: 2, blastR: 110, bombR: 95, pounceT: .75, armorN: 3, armorK: .4, meteorR: 130,
  wallT: 5, volcN: 6, volcStep: .9, frozN: 5, frozT: 1.5, frozB: .5, shardK: 2.5, infCost: .03, infK: 1.35, trailT: 2.5, trailK: .5 };
Object.assign(RB, RB3);
const packOf = e => riftAlive().filter(o => o !== e && !ETYPES[o.t].boss && ETYPES[o.t].ai === 'boar' && Math.abs(o.x - e.x) < 600);
const armorTo = e => nearOf(e, riftAlive().filter(o => o !== e && !ETYPES[o.t].boss && !(o.iceArm > 0) && Math.abs(o.x - e.x) < 420));
const healTo = e => nearOf(e, riftAlive().filter(o => o !== e && !ETYPES[o.t].boss && o.hp < o.maxHp * RB.healHp && Math.abs(o.x - e.x) < RB.healR));
function riftBurrow(e, dt) {   // updateEnemy 'rburrow'
  e.vx = 0; e.inv = Math.max(e.inv || 0, .05); if (Math.random() < .2) dust(e.x, e.y, 1);
  if (e.st < RB.burrowT) return;
  const q = e.burrowTo || { x: e.x, y: e.y }; e.x = q.x; e.y = q.y; e.under = false; e.inv = 0; e.face = tgtOf(e).x >= e.x ? 1 : -1;
  e.state = 'rec'; e.st = 0; e.recRow = 'attack'; pxSpawn('land', 0, e.x, e.y + 2, SC * .8);
}
function riftHeal(e, dt) {     // updateEnemy 'rheal' (맞으면 hurt로 바뀌어 끊겨요)
  e.vx = 0; const a = e.healTo;
  if (!a || a.dead) { e.state = 'rec'; e.st = 0; return; }
  e.face = a.x >= e.x ? 1 : -1; if (e.st < RB.healT) return;
  const h = Math.round(a.maxHp * RB.healK); a.hp = Math.min(a.maxHp, a.hp + h);
  G.nums.push({ wx: a.x, wy: a.y - a.z - 100, v: '+' + h, t: 0, c: '#7aff9a', small: true }); sfx('flash');
  e.state = 'rec'; e.st = 0; e.recRow = 'attack'; e.healTo = null;
}
// act 때 원거리: 세 줄 화살이면 처리하고 true
function riftThrow(e, d) {
  if (!e.volleyQ) return false; e.volleyQ = false;
  for (const oy of [-34, 0, 34]) G.projs.push({ own: 'e', kind: 'arrow', x: e.x + e.face * 22, y: clamp(e.y + oy, CFG.floorTop, CFG.floorBot), z: 46, vx: e.face * 600, life: 1.5, dmg: d.dmg, rot: 0 });
  sfx('draw'); return true;
}
// act가 끝날 때: 두 번 베기면 곧바로 한 번 더 준비 (다시 번쩍여요)
function riftCombo(e, d) {
  if (!(e.combo > 0)) return false; e.combo--;
  e.state = 'wind'; e.st = d.wind * .5; e.vx = 0; e.face = tgtOf(e).x >= e.x ? 1 : -1; tell(e, d.wind * .5); return true;
}
/* ───────── 2단계 보스: 땅 가르기 · 받아치기 자세 ───────── */
function riftFissure(e, d) {   // 내 줄을 따라 바닥 균열이 이어지고 차례로 터져요
  const p = tgtOf(e), dir = Math.sign(p.x - e.x) || e.face; e.face = dir; e.vx = 0; e.st = 0; e.atkCd = 2.6;
  for (let i = 0; i < RB.fissN; i++) { castZone(e.x + dir * (70 + i * RB.fissStep), e.y + (p.y - e.y) * Math.min(1, (i + 1) / 5), 40, RB.fissDelay + i * .06, Math.round(d.dmg * .8), 'rift'); G.zones[G.zones.length - 1].fis = 1; }
  e.state = 'rec'; e.recRow = 'attack'; G.shake = Math.max(G.shake, 10); pxSpawn('quake', 0, e.x, e.y + 4, .8); sfx('heavy'); say(e, '땅이 갈라진다!');
  return true;
}
function riftParryStart(e) {
  e.state = 'rparry'; e.st = 0; e.vx = 0; e.atkCd = 2.8; e.face = tgtOf(e).x >= e.x ? 1 : -1; mark(e, '◆', RB.parryT); say(e, '덤벼 봐라!'); sfx('block'); return true;
}
function riftParryUpd(e, dt) { e.vx = 0; e.face = tgtOf(e).x >= e.x ? 1 : -1; if (e.st >= RB.parryT) { e.state = 'rec'; e.st = 0; e.recRow = 'attack'; e.mk = null; } }
// hitEnemy 맨 앞: 받아치기 자세면 피해 없이 반격하고 true
function riftParry(e, m) {
  if (e.state !== 'rparry') return false;
  if (m.tick) return true;
  const d = ETYPES[e.t], p = tgtOf(e); e.face = p.x >= e.x ? 1 : -1; e.mk = null;
  G.nums.push({ wx: e.x, wy: e.y - e.z - 130 * d.r, v: '받아치기!', t: 0, c: '#9fd3ff' }); G.hitstop = Math.max(G.hitstop, .12); sfx('block');
  if (Math.abs(p.x - e.x) < RB.parryR && Math.abs(p.y - e.y) < 40) hurtPlayer(Math.round(d.dmg * RB.parryK), e.face, true);
  G.efx.push({ k: 'ring', wx: e.x + e.face * 60, wy: e.y, rx: 120, ry: 34, col: '#9fd3ff', t: 0, dur: .3 });
  e.state = 'rec'; e.st = 0; e.recRow = 'attack'; e.atkCd = 1.2; return true;
}
/* ───────── 2단계 세트: 균열 바위 · 처형자 (주인공 쪽 훅) ───────── */
function riftHurt(p, dmg) {    // hurtPlayer: 균열 바위 4 — 갑옷 겹만큼 덜 아프고, 맞을 때마다 한 겹
  if (setN('rrock') < 4) return dmg;
  dmg = Math.max(1, Math.round(dmg * (1 - RB.armK * (p.rArm || 0))));
  const n0 = p.rArm || 0; p.rArm = Math.min(RB.armMax, n0 + 1); p.rArmT = RB.armT;
  if (p.rArm === RB.armMax && n0 < RB.armMax) G.nums.push({ wx: p.x, wy: p.y - p.z - 120, v: setN('rrock') >= 6 ? '균열 갑옷 5 — 지진 준비!' : '균열 갑옷 5', t: 0, c: '#b48aff', small: true });
  return dmg;
}
function riftSetUpdate(p, dt) {   // updatePlayer: 6초 안 맞으면 한 겹씩 빠져요
  riftSetTick(p, dt);
  if (p.rArm > 0) { p.rArmT = (p.rArmT ?? RB.armT) - dt; if (p.rArmT <= 0) { p.rArm--; p.rArmT = 1.5; } }
}
function riftMove(m) {            // startMove: 균열 바위 6 — 5겹이면 이 스킬이 지진
  const p = G.p; riftInfCost(m);
  if (!m.skill || setN('rrock') < 6 || (p.rArm || 0) < RB.armMax) return;
  p.rArm = 0; G.shake = Math.max(G.shake, 12); sfx('heavy');
  aoe(p.x, p.y, { dmg: MY_U * RB.quakeK, rx: 230, ry: 70, lift: 320, kb: 200, col: '#b48aff' }, atkMul(), { myth: true });
  G.nums.push({ wx: p.x, wy: p.y - p.z - 130, v: '지진!', t: 0, c: '#b48aff' });
}
function riftCritSure(m) {        // 처형자 6: 처치한 뒤 다음 공격은 꼭 치명타
  if (!G.p.execCrit || m.tick || m.myth) return false; G.p.execCrit = false; return true;
}
function riftExecKill() {         // kill: 처형자 4 · 6
  const p = G.p; if (!p) return;
  if (setN('rexec') >= 4) for (const k in p.cds) p.cds[k] = Math.max(0, p.cds[k] - RB.execCd);
  if (setN('rexec') >= 6) p.execCrit = true;
}
/* ───────── 3단계 새 상태 (얼음 · 용암) ───────── */
function riftPounce(e, dt) {   // updateEnemy 'rpounce': 포물선으로 날아 표시한 자리에 내려앉아요
  const k = clamp(e.st / RB.pounceT, 0, 1), a = e.pFrom || e, b = e.pTo || e; e.vx = 0;
  e.x = a.x + (b.x - a.x) * k; e.y = a.y + (b.y - a.y) * k; e.z = Math.sin(k * Math.PI) * 130; e.face = b.x >= a.x ? 1 : -1;
  if (k >= 1) { e.z = 0; e.state = 'rec'; e.st = 0; e.recRow = 'attack'; dust(e.x, e.y, 6); }
}
function riftBlast(e, dt) {    // updateEnemy 'rblast': 달려와 터져요 (먼저 쓰러뜨리면 안 터져요)
  const d = ETYPES[e.t], p = tgtOf(e), dx = p.x - e.x, dy = p.y - e.y; e.face = dx >= 0 ? 1 : -1;
  e.vx = e.face * d.speed * 1.5; e.y += clamp(dy, -1, 1) * Math.min(Math.abs(dy), 90 * dt);
  if (Math.random() < .4) G.parts.push({ wx: e.x + rand(-14, 14), wy: e.y - rand(20, 60), vx: rand(-30, 30), vy: rand(-160, -60), life: .4, max: .4, c: '#ff8a3a', len: 5 });
  if (e.st < RB.blastT && Math.hypot(dx, dy * 2) > 60) return;
  e.vx = 0; castZone(e.x, e.y, RB.blastR, .05, Math.round(d.dmg * 2), 'erupt'); e.hp = 0; kill(e, e.face);
}
/* ───────── 3단계 보스: 얼음 거울 · 균열 화산 ───────── */
function riftMirror(e, d) {   // 나와 보스 사이에 얼음 벽: 화살은 튕겨 나오고, 벽 너머 적은 맞지 않아요 (넘어가서 때리기)
  const p = tgtOf(e); if (Math.abs(p.x - e.x) < 110) return false;
  G.rwall = { x: (e.x + p.x) / 2, t: 0, dur: RB.wallT, own: e, dmg: Math.round(d.dmg * .5) };
  e.state = 'rec'; e.st = 0; e.recRow = 'attack'; e.atkCd = 2.2; say(e, '얼음 거울이여!'); sfx('flash'); G.shake = Math.max(G.shake, 6); return true;
}
function riftVolcano(e, d) {  // 보스 자리부터 용암이 점점 넓어져요 (가장자리에서 분출)
  G.rvolc = { x: e.x, y: e.y, t: 0, n: 0, dmg: Math.round(d.dmg * .6) };
  e.state = 'rec'; e.st = 0; e.recRow = 'attack'; e.atkCd = 2.4; say(e, '대지여, 타올라라!'); sfx('heavy'); G.shake = Math.max(G.shake, 10); return true;
}
// 벽 · 화산 매 프레임 (riftUpdate)
function riftBossFx(dt) {
  const w = G.rwall;
  if (w) {
    w.t += dt; if (w.t > w.dur || !w.own || w.own.dead) G.rwall = null;
    else for (const pr of G.projs) {
      if (pr.own !== 'p' || pr.kind === 'fall' || pr.kind === 'up' || pr.life <= 0) { pr.wx0 = undefined; continue; }
      if (pr.wx0 !== undefined && Math.sign(pr.x - w.x) !== Math.sign(pr.wx0 - w.x)) {   // 벽을 넘으려 하면 되돌아와요
        pr.life = 0; G.projs.push({ own: 'e', kind: 'arrow', x: w.x - Math.sign(pr.vx) * 8, y: pr.y, z: pr.z || 46, vx: -Math.sign(pr.vx) * 520, life: 1.2, dmg: w.dmg, rot: 0 });
        sparks(w.x, pr.y - 40, -Math.sign(pr.vx), false, '#dff4ff'); sfx('block');
      } else pr.wx0 = pr.x;
    }
  }
  const v = G.rvolc;
  if (v) {
    v.t += dt;
    if (v.t >= (v.n + 1) * RB.volcStep) {
      v.n++; const R = 50 + v.n * 34;   // 한 웅덩이를 키워요 (웅덩이 수 제한에 안 걸리게)
      if (!v.q || !G.lava.includes(v.q)) { v.q = { x: v.x, y: v.y, r: R, life: 9, t: 0, seed: Math.floor(v.x) }; (G.lava = G.lava || []).push(v.q); } else { v.q.r = R; v.q.life = Math.max(v.q.life, v.q.t + 6); delete v.q._fb; }
      for (let i = 0; i < 2; i++) { const a = Math.random() * Math.PI * 2; castZone(v.x + Math.cos(a) * R * 1.3, v.y + Math.sin(a) * R * .5, 40, .6, v.dmg, 'erupt'); }
      G.shake = Math.max(G.shake, 4); if (v.n >= RB.volcN) G.rvolc = null;
    }
  }
}
// hitEnemy: 얼음 거울 너머의 적은 맞지 않아요
function riftWallBlock(e, m) {
  const w = G.rwall; if (!w || Math.sign(e.x - w.x) === Math.sign(G.p.x - w.x)) return false;
  if (!m.tick && !(w.msgT > G.playT)) { w.msgT = G.playT + .5; G.nums.push({ wx: w.x, wy: e.y - 110, v: '얼음 거울!', t: 0, c: '#dff4ff', small: true }); sparks(w.x, e.y - 40, 1, false, '#dff4ff'); sfx('block'); }
  return true;
}
/* ───────── 3단계 세트: 절대영도 · 균열 업화 ───────── */
const isBasic = m => !m.skill && !m.tick && !m.myth && !m.clone;
function riftSetHit(e, m, dmg) {   // riftHitMul 앞부분
  const p = G.p, boss = !!ETYPES[e.t].boss;
  if (setN('rfrost') >= 6 && e.frozT > 0 && !m.tick && !m.myth) {   // 6: 언 적을 깨면 얼음 파편
    e.frozT = 0; e.frost = 0; dmg *= 1.3; G.nums.push({ wx: e.x, wy: e.y - e.z - 120 * ETYPES[e.t].r, v: '얼음 파편!', t: 0, c: '#bfe6ff', small: true });
    aoe(e.x, e.y, { dmg: MY_U * RB.shardK, rx: 170, ry: 55, kb: 150, lift: 120, col: '#bfe6ff' }, atkMul(), { myth: true });
  } else if (setN('rfrost') >= 4 && isBasic(m) && !e.dead) {   // 4: 평타마다 냉기, 5개면 얼어붙어요
    e.frost = (e.frost || 0) + 1;
    if (e.frost >= RB.frozN) { e.frost = 0; e.frozT = boss ? RB.frozB : RB.frozT; e.frozQ = true; if (boss) e.slowT = Math.max(e.slowT || 0, 2); sfx('flash'); }
  }
  if (setN('rinf') >= 4 && m.skill && !m.tick) dmg *= RB.infK;   // 업화 4: 스킬 피해
  if (setN('rinf') >= 6 && p.hp < CFG.player.hp / 2 && !m.tick && !m.myth && G.playT - (p.trailAt || -9) > .12) {   // 업화 6: 지나간 자리에 용암 줄
    p.trailAt = G.playT; (G.rtrail = G.rtrail || []).push({ x: e.x, y: e.y, t: 0, hitT: 0 });
  }
  return dmg;
}
function riftSetTick(p, dt) {      // riftSetUpdate 뒷부분: 언 적 붙잡기 · 용암 줄
  for (const e of G.enemies) {
    if (!(e.frozT > 0)) continue; e.frozT -= dt; if (e.dead) { e.frozT = 0; continue; }
    if (!ETYPES[e.t].boss && e.z <= 0 && (e.frozQ || !['hurt', 'down', 'getup', 'air', 'held'].includes(e.state))) { e.state = 'hurt'; e.st = 0; e.stunT = e.frozT; e.vx = 0; }
    e.frozQ = false;
  }
  if (!G.rtrail) return;
  for (const q of G.rtrail) {
    q.t += dt; q.hitT -= dt; if (q.hitT > 0) continue; q.hitT = .5;
    for (const e of G.enemies) if (!e.dead && !e.fake && e.z < 40 && Math.abs(e.x - q.x) < 46 && Math.abs(e.y - q.y) < 24) hitEnemy(e, { dmg: MY_U * RB.trailK * atkMul(), kb: 0, stun: 0, tick: true, myth: true }, 1);
  }
  G.rtrail = G.rtrail.filter(q => q.t < RB.trailT);
}
function riftInfCost(m) {          // startMove: 업화 4 — 스킬마다 HP 3%
  const p = G.p; if (!m.skill || setN('rinf') < 4) return;
  const n = Math.round(CFG.player.hp * RB.infCost); p.hp = Math.max(1, p.hp - n);
  G.nums.push({ wx: p.x, wy: p.y - p.z - 100, v: '-' + n, t: 0, c: '#ff7a3a', small: true });
}
/* ───────── 움직임: 지형(용암 · 빙판)을 피해 걸어요 ───────── */
function brainWalk(e, tx, ty, sp, dt) {
  const d = ETYPES[e.t], bad = (x, y) => (!d.fire && onLava(x, y)) || onIce(x, y);
  tx = clamp(tx, 30, RW - 30); ty = clamp(ty, CFG.floorTop, CFG.floorBot);
  const sx = Math.abs(tx - e.x) > 6 ? Math.sign(tx - e.x) : 0, sy = Math.abs(ty - e.y) > 3 ? Math.sign(ty - e.y) : 0;
  if (bad(e.x, e.y)) { walkTo(e, tx, ty, sp, dt); return; }   // 이미 밟고 있으면 그냥 빠져나가요
  if (sx && bad(e.x + sx * 44, e.y)) {
    for (const oy of [-70, 70, -140, 140]) { const y2 = clamp(e.y + oy, CFG.floorTop, CFG.floorBot); if (!bad(e.x + sx * 44, y2) && !bad(e.x, y2) && !bad(e.x, (e.y + y2) / 2)) { walkTo(e, e.x, y2, sp, dt); return; } }
    e.vx = 0; e.walking = false; return;
  }
  if (sy && bad(e.x + sx * 10, e.y + sy * 24)) ty = e.y;
  walkTo(e, tx, ty, sp, dt);
}
function brainMove(e, d, c, tok, dt) {
  const p = c.p, s = Math.sign(c.dx) || 1;
  if (e.role === 'ranged') { const want = clamp(p.x - s * (d.keep || 280), 40, RW - 40); if (Math.abs(e.x - want) > 40 || c.ady > 14) brainWalk(e, want, p.y, d.speed, dt); else e.vx = 0; return; }
  if (!tok) {   // 차례가 없으면 둘레를 돌며 기회를 봐요
    e.orbit = (e.orbit || 0) + dt * .7 * (e.role === 'flank' ? -1 : 1);
    brainWalk(e, p.x + Math.cos(e.orbit) * 190, p.y + Math.sin(e.orbit) * 55, d.speed * .9, dt); return;
  }
  if (e.role === 'lurk') { brainWalk(e, clamp(p.x - s * 280, 40, RW - 40), p.y, d.speed, dt); return; }
  if (e.role === 'flank') { brainWalk(e, clamp(p.x - p.face * 60, 40, RW - 40), p.y, d.speed * 1.15, dt); return; }
  brainWalk(e, p.x - s * (d.reach || 60) * .8, p.y, d.speed, dt);
}
/* ───────── 두뇌 (think 대신) ───────── */
function brainThink(e, d, dt) {
  if (e.fake) { fakePop(e); return; }
  if (e.role === undefined) brainRoles();
  if (d.boss) return brainBoss(e, d, dt);
  const c = brainCtx(e), p = c.p;
  if (e.hopT > 0) { e.hopT -= dt; brainWalk(e, e.x - Math.sign(c.dx) * 220, e.y, d.speed * 2.4, dt); return; }
  // HP 25% 아래: 원거리 동료 뒤로 한 번 물러나요
  if (!e.fled && c.hpK < .25 && !ETYPES[e.t].boss) { const a = coverOf(e); if (a) { e.fled = true; e.fleeT = 2; say(e, '살려 줘!'); } }
  if (e.fleeT > 0) { e.fleeT -= dt; const a = coverOf(e); if (a) { brainWalk(e, a.x - Math.sign(p.x - a.x) * 60, a.y, d.speed * 1.2, dt); return; } e.fleeT = 0; }
  // 엄호: 원거리 동료와 주인공 사이에 서요 (◆)
  if (e.coverT > 0) {
    e.coverT -= dt; const a = coverOf(e);
    if (a) { brainWalk(e, a.x + Math.sign(p.x - a.x) * 70, a.y + (p.y - a.y) * .4, d.speed * 1.4, dt); e.face = p.x >= e.x ? 1 : -1; if (e.mk) e.mk.t = Math.max(e.mk.t, .2);
      if (c.adx < d.reach && c.ady < 20 && e.atkCd <= 0 && tokUsed(e) < tokCap()) brainDo(e, 'bash', c); return; }
    e.coverT = 0;
  }
  // 협공 짝: 등 뒤로 돌아가서 함께 쳐요
  if (e.flankT > 0) {
    e.flankT -= dt; const tx = clamp(p.x - p.face * 70, 40, RW - 40);
    brainWalk(e, tx, p.y, d.speed * 1.5, dt);
    if ((Math.abs(e.x - tx) < 24 && c.ady < 20) || e.flankT <= 0) { e.flankT = 0; e.face = p.x >= e.x ? 1 : -1; if (c.adx < (d.reach || 60) + 30) windUp(e, d); e.tokRes = false; }
    return;
  }
  const tok = !isMeleeR(e) || tokUsed(e) < tokCap();
  if (e.atkCd <= 0 && tok) { const k = brainPick(e, c); if (k) { brainDo(e, k, c); return; } }
  brainMove(e, d, c, tok, dt);
}
/* ───────── 꺾어 돌진 (균열 멧돼지): 돌진 끝에서 발을 구르고(↗) 한 번 더 ───────── */
function riftTurn(e, d) {
  const p = tgtOf(e); e.turned = true; e.state = 'prep'; e.st = Math.max(0, d.charge.prep - .35); e.vx = 0; e.face = p.x >= e.x ? 1 : -1;
  mark(e, '↗', .5); tell(e, .35); dust(e.x, e.y, 6); sfx('thud');
}
/* ───────── 몰아치기 (버릇 노리기): 빠르게 달려들어 곧바로 친다 ───────── */
const RUSH_WAIT = 2.5;   // 공격 차례가 꽉 차 있으면 자리가 날 때까지 기다리는 시간(초), 넘으면 그만둬요
function rushTick(e, dt) {   // 예약된 몰아치기 (울부짖기 · 물약 노리기)
  if ((e.rushQ -= dt) > 0) return; const free = !isMeleeR(e) || tokUsed(e) < tokCap();
  if (['idle', 'enter', 'rec'].includes(e.state)) { if (free) { e.rushW = 0; startRush(e); return; } if ((e.rushW = (e.rushW || 0) + dt) < RUSH_WAIT) { e.rushQ = .001; return; } }
  e.rushQ = 0; e.rushW = 0;
}
function startRush(e) {
  const d = ETYPES[e.t], p = tgtOf(e); e.rushed = true; e.rushQ = 0; e.face = p.x >= e.x ? 1 : -1; e.vx = 0; e.st = 0;
  if (d.ai === 'sling' || d.ai === 'mage') { windUp(e, d); e.fastWind = true; return; }
  if (d.ai === 'boar' && d.charge) { e.state = 'prep'; e.st = Math.max(0, d.charge.prep - .25); mark(e, '↗', .4); return; }
  e.state = 'rrush'; mark(e, '↗', .6);
}
function brainRush(e, d, dt) {
  const p = tgtOf(e), dx = p.x - e.x, r = d.reach || 60;
  e.face = dx >= 0 ? 1 : -1; walkTo(e, p.x - e.face * r * .7, p.y, d.speed * 3, dt); e.walking = true;
  if ((Math.abs(dx) < r && Math.abs(p.y - e.y) < 20) || e.st > .7) { e.state = 'wind'; e.st = 0; e.vx = 0; e.fastWind = true; }
}
// 버릇을 노릴 적: 가깝고 · 쉬고 있고 · 차례가 있는 균열 적
function punisher(ex, maxD = 600) {
  const L = riftAlive().filter(o => o !== ex && ['idle', 'enter', 'rec'].includes(o.state) && !(o.rushQ > 0) && Math.abs(o.x - tgtOf(o).x) < maxD && (!isMeleeR(o) || tokUsed(o) < tokCap()));
  return L.length ? nearOf(tgtOf(L[0]), L) : null;
}
/* ───────── 버릇 노리기 (G.habit) — 주인공 쪽 훅 (usePotion · startDodge) ───────── */
const newHabit = () => ({ pot: -99, potDone: true, dodges: [], lastDodge: -99, lastDodgeDir: 0, bait: 0 });
function habitPot() { if (!isRift() || !G.habit) return; G.habit.pot = G.playT; G.habit.potDone = false; }
function habitDodge(dir) {
  if (!isRift() || !G.habit) return; const H = G.habit, K = habitK();
  H.lastDodge = G.playT; H.lastDodgeDir = dir; H.dodges = H.dodges.filter(t => G.playT - t < K.dodgeWin); H.dodges.push(G.playT);
  if (H.dodges.length >= K.dodgeN && !(H.bait > G.playT)) { H.bait = G.playT + K.baitT; const e = nearOf(tgtOf({}), riftAlive()); if (e) say(e, '또 피하네?'); }
}
function habitUpdate(dt) {
  const H = G.habit; if (!H) return; const K = habitK();
  if (!H.potDone) { H.potDone = true; const e = punisher(null); if (e) { say(e, '지금이다!'); e.rushQ = K.potDelay; } }
  for (const o of riftAlive()) {   // 오래 띄우기: 동료가 끊으러 와요
    if (o.state === 'air' || o.z > 0) o.airT = (o.airT || 0) + dt; else { o.airT = 0; o.airSaved = false; }
    if (o.airT > K.airT && !o.airSaved) { o.airSaved = true; const h = punisher(o, 900); if (h) { say(h, '놔줘!'); startRush(h); } }
  }
}
/* ───────── 매 프레임 (step에서, 균열일 때만) ───────── */
function riftUpdate(dt) {
  if (G.sigs) { for (const q of G.sigs) q.t += dt; G.sigs = G.sigs.filter(q => q.t < q.dur && !(q.e.dead && q.e.deadT > .3)); }
  if (G.rifts) { for (const q of G.rifts) q.t += dt; G.rifts = G.rifts.filter(q => q.t < q.dur + .3); }
  for (const e of G.enemies) {
    if (e.mk) { e.mk.t -= dt; if (e.mk.t <= 0) e.mk = null; }
    if (e.tellT > 0) e.tellT -= dt;
    if (e.cmdK && G.playT > (e.cmdUntil || 0)) e.cmdK = 1;
    if (e.state === 'charge' && ETYPES[e.t].rmove === 'slide' && !e.dead && (e.slideT = (e.slideT || 0) - dt) <= 0) { e.slideT = .12; iceSpot(e.x, e.y, 38, 4); }   // 서리 고블린: 미끄러진 자리는 빙판
    if (e.rushQ > 0 && !e.dead) rushTick(e, dt);
  }
  riftBossFx(dt); habitUpdate(dt);
}
// 방에 들어갈 때: 신호 비우기 · 균열 방패 잇기
function riftRoom() {
  G.sigs = []; G.rifts = []; G.riftFrenzy = false; G.rwall = null; G.rvolc = null;
  for (const e of G.enemies) if (hasAf(e, 'ward')) {
    const a = nearOf(e, G.enemies.filter(o => o !== e && !o.dead && !o.elite && !o.wardBy && !ETYPES[o.t].boss));
    if (a) a.wardBy = e;
  }
}
/* ───────── 균열 정예 특성 (RAFFIX, rift.js) ───────── */
function riftAffixes() { return [pick(Object.keys(RAFFIX)), ...shuffle(Object.keys(AFFIX)).slice(0, 1 + (Math.random() < .5 ? 1 : 0))]; }
function riftElite(e, dt) {
  const p = tgtOf(e), adx = Math.abs(p.x - e.x);
  if (hasAf(e, 'blink')) {   // 차원 도약: 보라 틈이 먼저 열리고 등 뒤로
    if (e.blinkT === undefined) e.blinkT = rand(5, 7);
    if (e.state === 'idle' && adx < 420) e.blinkT -= dt;
    if (e.blinkT <= 0 && e.state === 'idle' && (!isMeleeR(e) || tokUsed(e) < tokCap())) {
      const x = clamp(p.x - p.face * 90, 40, RW - 40); e.blinkTo = { x, y: p.y }; (G.rifts = G.rifts || []).push({ x, y: p.y, t: 0, dur: .5 });
      e.state = 'rblink'; e.st = 0; e.vx = 0; e.tokRes = true; e.blinkT = rand(5, 7); sfx('flash');
    }
  }
  if (hasAf(e, 'cmd')) {   // 지휘관: ⚑ · 둘레 동료가 빨라지고 8초마다 함께 몰아쳐요
    if (!e.mk || e.mk.icon !== '⚑') mark(e, '⚑', 1); else e.mk.t = Math.max(e.mk.t, .3);
    for (const o of G.enemies) if (o !== e && riftOn(o) && Math.abs(o.x - e.x) < 300) { o.cmdK = 1.15; o.cmdUntil = G.playT + .2; }
    e.cmdT = (e.cmdT ?? 3) - dt;
    if (e.cmdT <= 0) { e.cmdT = 8; say(e, '돌격!'); for (const o of G.enemies) if (o !== e && riftOn(o) && Math.abs(o.x - e.x) < 300) o.atkCd = 0; }
  }
  if (hasAf(e, 'mirror')) {   // 반사: 3초 쉬고 1.5초 은빛
    if (e.mirrorT > 0) { e.mirrorT -= dt; if (e.mirrorT <= 0) e.mirrorRest = 3; }
    else { e.mirrorRest = (e.mirrorRest ?? 2) - dt; if (e.mirrorRest <= 0) { e.mirrorT = 1.5; sfx('flash'); } }
  }
}
function riftBlink(e, dt) {   // updateEnemy 'rblink'
  e.vx = 0; if (e.st < .5) return;
  const p = tgtOf(e), q = e.blinkTo || { x: e.x, y: e.y }; e.x = q.x; e.y = q.y; e.face = p.x >= e.x ? 1 : -1;
  pxSpawn('poof', 0, e.x, e.y, SC * .9); windUp(e, ETYPES[e.t]); e.fastWind = true;
}
// 반사된 피해: 주인공이 바로 깎여요 (넉백 없음 · 쓰러지진 않음)
function riftReflect(v) {
  const p = G.p, n = Math.max(1, Math.round(Math.min(v, CFG.player.hp * .06)));
  if (p.state === 'dead' || p.inv > 0) return; p.hp = Math.max(1, p.hp - n);
  G.nums.push({ wx: p.x, wy: p.y - p.z - 96, v: `반사 ${n}`, t: 0, c: '#e8eef8', small: true }); G.flashRed = .25;
}
/* ───────── hitEnemy 훅: 균열 세트 · 균열 방패 · 보스 부하 · 반사 ───────── */
function riftHitMul(e, m, dir, dmg) {
  const p = G.p, d = ETYPES[e.t];
  dmg = riftSetHit(e, m, dmg);
  if (e.iceArm > 0 && !m.tick) { dmg *= RB.armorK; if (--e.iceArm <= 0) { G.nums.push({ wx: e.x, wy: e.y - e.z - 110 * d.r, v: '갑옷 깨짐!', t: 0, c: '#9fd3ff', small: true }); sparks(e.x, e.y - 40 * d.r, 1, true, '#cfeeff'); sfx('block'); } }
  if (setN('hunt') >= 6 && p.huntT > 0 && !p.huntUsed && !m.tick && !m.myth) {   // 사냥 본능 6: 등 뒤로 순간이동해 강타
    p.huntUsed = true; p.x = clamp(e.x - e.face * 50, 30, RW - 30); p.y = e.y; p.face = e.face;
    pxSpawn('poof', 0, p.x, p.y, SC * .8); G.nums.push({ wx: e.x, wy: e.y - e.z - 120 * d.r, v: '사냥!', t: 0, c: '#9fff7a', small: true });
    dmg *= 1.8 * (setN('hunt') >= 4 ? 1.3 : 1);
  } else if (setN('hunt') >= 4 && dir === e.face) dmg *= 1.3;   // 사냥 본능 4: 등 뒤
  if (setN('rexec') >= 4 && e.hp < e.maxHp * RB.execHp) dmg *= RB.execK;   // 처형자 4: 다 죽어 가는 적
  if (!d.rift) return dmg;
  if (e.wardBy && !e.wardBy.dead) dmg *= .3;
  if (e.minions && e.minions.some(o => !o.dead)) dmg *= .7;
  if (e.mirrorT > 0 && !m.tick) { dmg *= .5; riftReflect(dmg * .1); }
  return dmg;
}
/* ───────── kill 훅: 씨앗 · 방패 풀기 · 조각 ───────── */
function riftKill(e) {
  for (const o of G.enemies) if (o.wardBy === e) o.wardBy = null;
  if (!e.fake && !e.small) riftExecKill();
  if (!isRift()) return;
  if (hasAf(e, 'seed')) castZone(e.x, e.y, 90, 2, Math.round(ETYPES[e.t].dmg * 1.5), 'rift');
  if (e.elite && !e.small && !e.noBox) G.rsh = (G.rsh || 0) + RSH.elite;
}
/* ───────── 균열 보스: 똑똑한 기술 고르기 · 단계마다 부하 · 분신 돌진 · 폭주 ───────── */
function brainBoss(e, d, dt) {
  const c = brainCtx(e), p = c.p, PH = PHASES[e.t], ph = e.phase || 0;
  if (e.forceP) { const k = e.forceP; e.forceP = null; if (startPattern(e, d, k)) return; }
  if (e.atkCd <= 0) {
    if (PH && ph >= 1 && Math.random() < .015) { const k = PH[Math.floor(Math.random() * Math.min(ph, PH.length))].k; if (startPattern(e, d, k)) { if (G.riftFrenzy) e.atkCd *= .6; return; } }
    const k = brainPick(e, c); if (k) { brainDo(e, k, c); return; }
  }
  brainWalk(e, p.x - (Math.sign(c.dx) || 1) * 110, p.y, d.speed * (G.riftFrenzy ? 1.3 : 1), dt);
}
// 단계가 바뀔 때 (updateEnemy): 틈을 열어 부하 1~2 · 15%는 폭주
function riftPhase(e, P, n) {
  const pool = Object.keys(ETYPES).filter(k => ETYPES[k].rift && !ETYPES[k].boss && DUNGEON.rooms.some(r => r.foes.some(f => 'r_' + f[0] === k)));
  const p = tgtOf(e); e.minions = (e.minions || []).filter(o => !o.dead);
  for (let i = 0; i < (n <= 1 ? 1 : 2) && pool.length; i++) {
    const x = clamp(e.x + (i ? -1 : 1) * 200, 60, RW - 60), y = clamp(p.y + (i ? 40 : -40), CFG.floorTop + 10, CFG.floorBot - 10);
    const m = makeEnemy(pick(pool), x, y); m.state = 'enter'; m.st = 0; m.summon = true; G.enemies.push(m); e.minions.push(m);
    (G.rifts = G.rifts || []).push({ x, y, t: 0, dur: .6, gate: true }); pxSpawn('poof', 0, x, y, SC);
  }
  for (const o of G.enemies) if (riftOn(o)) o.role = undefined;
  if (e.minions.length) say(e, '나와라, 균열의 졸개들!');
  if (P.frenzy) { G.riftFrenzy = true; G.shake = 14; }
}
// 분신 돌진: 진짜 하나 + 가짜 둘이 다른 줄에서 함께 뛰어듦 (진짜만 그림자 · 가짜는 아프지 않아요)
function cloneCharge(e, d) {
  const p = tgtOf(e); if (Math.abs(p.x - e.x) < 120 || !d.charge) return false;
  e.face = p.x >= e.x ? 1 : -1; e.state = 'prep'; e.st = 0; e.vx = 0; e.chargeLeft = 0; e.atkCd = 3; tell(e, d.charge.prep);
  const ys = [-60, 60, -120, 120].map(o => e.y + o).filter(y => y >= CFG.floorTop + 2 && y <= CFG.floorBot - 2).slice(0, 2);
  for (const y of ys) { const f = makeEnemy(e.t, e.x, y); Object.assign(f, { fake: true, hp: 1, maxHp: 1, state: 'prep', st: 0, face: e.face, role: 'boss', summoned: true, real: e, phase: 99, brk: 1e9 }); G.enemies.push(f); }
  say(e, '어느 게 진짜일까?'); sfx('charge'); return true;
}
function fakePop(e) {
  if (e.dead) return; e.dead = true; e.deadT = 1.5; e.hp = 0; e.vx = 0;
  pxSpawn('poof', 0, e.x, e.y - e.z, SC * .9); sfx('flash');
}
const popFakes = real => { for (const o of G.enemies) if (o.fake && o.real === real) fakePop(o); };
