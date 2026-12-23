// 던전 브레이커 — 공허의 틈 (4장): 방 넷 → 공허의 왕 → 두 엔딩 (엔딩 연출은 ending.js)
// 판 상태 G.void = { ph 단계(-1 싸움 전), haz 바닥 위험, orbs 구슬, ally 동료, steal 이름 빼앗기, ... } · 저장 slot.void = { c, best, end }
// 모든 파일은 같은 전역 공간을 써요. (save.js보다 먼저: 저장 정리에 cleanVoid를 써요)
/* ───────── 숫자 (시작값) ───────── */
// gap 바닥이 지워지는 간격 · warn 예고 · hold 지워진 시간 · pct 내가 잃는 최대 HP(.5초마다) · ePct 적 · eliPct 정예 · hw/hh 조각 반폭 · help 동료 수마다 도움 간격 · helpK/helpMax 도움 피해(왕 최대 체력에 대한 비율)
const VR = { lv: 36, gap: 9, warn: 1.5, hold: 2.5, tick: .5, pct: .04, ePct: .03, eliPct: .01, hw: 112, hh: 34, k: 1.1, xpK: 1, goldK: 1,
  help: [0, 12, 8], helpEnd: 6, helpK: .012, helpMax: .15, kneel: 2.5, kneelEnd: 4, lock: 6, back: 9.8, fear: 9 };
const VOID_AT = [.7, .4, .15, 0];   // 단계마다 여기서 한 번 멈춰요
const VOID_ROOMS = [
  { w: 1300, n: 2, foes: [['gob', 520], ['sling', 860], ['miner', 760], ['boar', 1020], ['golem', 1160]] },
  { w: 1400, n: 2, foes: [['knight', 540], ['wolf', 820], ['firemage', 1180], ['icethrower', 1280], ['hound', 980]] },
  { w: 1400, n: 2, foes: [['fishman', 540], ['harpy', 820], ['crab', 960], ['windknight', 1120], ['sprite', 1290]] },
  { w: 1500, n: 3, foes: [['yeti', 560], ['mage', 1240], ['windknight', 860], ['shield', 700], ['archer', 1360], ['griffon', 1050, 1]] },   // 1 = 정예
];
const VOID_VOICE = { 0: ['serin', '여긴 냄새도 색도 없어. 그래도 네 발소리는 들려.'], 2: ['mujin', '숨을 고르고. 서두르면 저쪽이 좋아한다.'], 3: ['aren', '거의 다 왔어. 문 앞에서 만나!'] };
const VOID_FEAR = {
  aren: { n: '지워지는 마을', king: '너 없이도 마을은 산다. 곧 너를 잊을 테니.', re: '잊으면 또 인사하면 돼!', join: '기다렸지! 이제 같이 가자!' },
  mujin: { n: '지키지 못한 칼', king: '네 칼은 아무도 지키지 못했다.', re: '그래서 이번엔 셋이 든다.', join: '늦지 않았군.' },
  serin: { n: '이름 없는 숲', king: '숲은 비었다. 부를 이름도 없다.', re: '하나씩 다시 지어 줄 거야!', join: '찾았다! 네 발소리 따라왔어!' },
};
const voidPals = cls => ORDER.filter(c => c !== cls), voidOrder = cls => [...voidPals(cls), cls];   // 내 두려움이 늘 세 번째
/* ───────── 저장 ───────── */
function cleanVoid(o) {
  o = o && typeof o === 'object' ? o : {}; const n = Number.isInteger(o.c) && o.c > 0 ? Math.min(o.c, 1e6) : 0;
  return { c: n, best: n && RANKS_Q.includes(o.best) ? o.best : '', end: n && ['end_normal', 'end_true'].includes(o.end) ? o.end : '' };
}
const voidOpen = sl => memVoid(sl);
const voidTrue = sl => sl.sto.includes('end_true');
/* ───────── 한 판 시작 ───────── */
// 몬스터가 원래 살던 던전 → 첨탑 보통 ×1.1에 맞추는 배율
const VK = {};
function voidK(t) {
  if (VK[t]) return VK[t]; const row = BOOK.find(r => !r.rift && r.t.includes(t)), D = row && DUNGEONS.find(q => q.id === row.d), S = DUNGEONS.find(q => q.id === 'spire');
  if (!D || ETYPES[t].boss) return VK[t] = { hp: 1, dmg: 1, gold: VR.goldK, xp: VR.xpK * (t === 'king' ? 9500 / ETYPES.king.hp : 1) };   // 왕은 오래 싸우라고 체력만 높여요
  const hp = avgOf(S, q => q.hp) / avgOf(D, q => q.hp); return VK[t] = { hp: hp * VR.k, dmg: avgOf(S, q => q.dmg) / avgOf(D, q => q.dmg) * VR.k, gold: avgOf(S, goldMid) / avgOf(D, goldMid) * VR.goldK, xp: hp * VR.xpK };
}
const voidMul = (t, k) => G && G.void ? voidK(t)[k] : 1;
function voidTag(e, n, m) {   // 이 몬스터가 방금 만든 투사체 · 바닥 공격에도 배율을 (step)
  if (!G.void) return; const k = voidK(e.t).dmg; if (k === 1) return;
  for (let i = n; i < G.projs.length; i++) if (G.projs[i].own === 'e') G.projs[i].dmg = Math.round(G.projs[i].dmg * k);
  for (let i = m; i < G.zones.length; i++) G.zones[i].dmg = Math.round(G.zones[i].dmg * k);
}
function startVoid() {
  const S = DUNGEONS.find(q => q.id === 'spire');
  const rooms = VOID_ROOMS.map((r, i) => ({ id: 'v' + (i + 1), gx: i, gy: 0, w: r.w, n: r.n, dark: 0, foes: r.foes.map(([t, x, el]) => el ? [t, x, [pick(['swift', 'iron', 'rage', 'regen'])]] : [t, x]) }));
  rooms.push({ id: 'boss', gx: 4, gy: 0, w: 1500, boss: true, dark: 0, foes: [['king', 1050]] });
  newGame({ ...S, id: 'void', special: 'void', name: '공허의 틈', boss: 'king', bgFrom: 'spire', tint: null, glv: null, need: '', rooms });
}
// 던전 탭에서: 처음이면 던전 문 앞 장면부터
function voidGo() {
  const sl = slot(); if (!voidOpen(sl)) return; sfx('door');
  if (sl.sto.includes('void_in')) { startVoid(); return; }
  const P = storyParts(sl, 'void_in'), X = { aren: 2290, mujin: 2225, serin: 2170 }; storySeen(sl, 'void_in');
  if (OPT.walk) { TOWN.open = false; VT.bub = null; vPlace('street', X[sl.cls], 366, 1); VT.cast = [{ who: 'kong', x: 2350, y: 356, face: -1 }, { who: 'bau', x: 2440, y: 354, face: -1 }, ...voidPals(sl.cls).map(c => ({ who: c, x: X[c], y: 366, face: 1 }))]; }
  talkStart(P[0], () => { VT.cast = null; startVoid(); talkStart(P[1], null, slot()); }, sl);
}
function voidBegin() {   // newGame이 첫 방을 만들기 전에
  if (DUNGEON.special === 'void') G.void = { ph: -1, haz: [], orbs: [], ally: [], say: [], cur: null, helped: 0, helpT: 0, helpN: 0, gray: 0, gold: 0, fin: null, steal: null, lineT: 0, fearT: 0 };
}
function voidRoom(r) {   // enterRoom 맨 앞
  const Q = G.void; if (!Q) return; DIFF = DIFFS[0]; Q.i = G.rooms.indexOf(r); Q.t = 4.5; Object.assign(Q, { haz: [], orbs: [], roots: null, lit: null, pt: 0, et: 0 });
  const v = VOID_VOICE[Q.i], me = slot().cls; if (v && !r.heard) { r.heard = true; Q.say = []; Q.cur = null; voidSay(v[0] === me ? voidPals(me)[Q.i ? 1 : 0] : v[0], v[1], 1.6); }
}
/* ───────── 짧은 말 (싸움은 멈추지 않아요) ───────── */
function voidSay(who, text, wait = 0) { G.void.say.push({ who: who === slot().cls ? 'h' : who, text: storyName(text, slot().name), wait, t: 0, dur: Math.max(2.2, 1.2 + text.length * .075) }); }
function voidSayNow(...L) { G.void.say = []; G.void.cur = null; for (const q of L) voidSay(...q); }
function voidSayUp(dt) {
  const Q = G.void; if (Q.cur) { Q.cur.t += dt; if (Q.cur.t >= Q.cur.dur) Q.cur = null; }
  if (!Q.cur && Q.say.length && (Q.say[0].wait -= dt) <= 0) { Q.cur = Q.say.shift(); sfx('coin'); }
}
/* ───────── 바닥 위험: { x0, x1, y0, y1 | ell, wait, warn, act, k, dmg, t } — k erase는 .5초마다, 나머지는 한 번 ───────── */
const hazIn = (h, x, y) => h.ell ? ((x - h.x) / h.rx) ** 2 + ((y - h.y) / h.ry) ** 2 < 1 : x >= h.x0 && x <= h.x1 && y >= h.y0 && y <= h.y1;
const hazOn = h => h.t >= h.warn && h.t < h.warn + h.act;
function voidHaz(h) { G.void.haz.push({ t: -(h.wait || 0), hit: false, ...h }); }
const voidErased = (x, y) => G.void.haz.some(h => h.k === 'erase' && hazOn(h) && hazIn(h, x, y));
function voidPatch(n) {   // 싸움 방: 바닥 조각 (하나는 내 가까이, 문 앞은 비워요)
  const p = G.p, L = [];
  for (let i = 0, g = 0; i < n && g < 60; g++) {
    const x = clamp(i || g > 20 ? rand(150 + VR.hw, RW - 150 - VR.hw) : p.x + rand(-60, 60), 150 + VR.hw, RW - 150 - VR.hw), y = clamp(i || g > 20 ? rand(CFG.floorTop, CFG.floorBot) : p.y, CFG.floorTop + VR.hh, CFG.floorBot - VR.hh + 6);
    if (L.some(q => Math.abs(q[0] - x) < VR.hw * 2 + 10 && Math.abs(q[1] - y) < VR.hh * 2)) continue; L.push([x, y]); i++;
  }
  for (const [x, y] of L) voidHaz({ k: 'erase', x0: x - VR.hw, x1: x + VR.hw, y0: y - VR.hh, y1: y + VR.hh, warn: VR.warn, act: VR.hold }); sfx('flash');
}
function voidHazUp(dt) {
  const Q = G.void, p = G.p, ok = !['dead', 'victory', 'awk'].includes(p.state);
  for (const h of Q.haz) {
    const was = h.t; h.t += dt; if (was < h.warn && h.t >= h.warn) { if (h.k === 'erase') sfx('wave'); else { sfx(h.k === 'root' ? 'hit' : 'heavy'); G.shake = Math.max(G.shake, h.k === 'root' ? 2 : 6); } }
    if (h.k !== 'erase' && !h.hit && hazOn(h) && hazIn(h, p.x, p.y) && p.z < (h.z || 60) && hurtPlayer(h.dmg, Math.sign(p.x - (h.x || (h.x0 + h.x1) / 2)) || 1, !!h.down)) h.hit = true;
  }
  Q.haz = Q.haz.filter(h => h.t < h.warn + h.act + .25);
  Q.pt = Math.max(0, Q.pt - dt);
  if (ok && Q.pt <= 0 && p.z <= 10 && voidErased(p.x, p.y)) { Q.pt = VR.tick; const d = Math.max(1, Math.round(CFG.player.hp * VR.pct)); p.hp = Math.max(1, p.hp - d); G.flashRed = Math.max(G.flashRed, .25); G.nums.push({ wx: p.x, wy: p.y - 90, v: d, t: 0, c: '#e8e0ff', small: true }); }
  if ((Q.et -= dt) <= 0) {
    Q.et = VR.tick; for (const e of G.enemies.slice()) if (!e.dead && e.z <= 0 && !isBoss(e) && voidErased(e.x, e.y)) {
      const d = Math.max(1, Math.round(e.maxHp * (e.elite ? VR.eliPct : VR.ePct))); e.hp -= d; e.flash = .08; G.nums.push({ wx: e.x, wy: e.y - 80, v: d, t: 0, c: '#cfc6e8', small: true }); if (e.hp <= 0) kill(e, -e.face);
    }
  }
}
/* ───────── 한 프레임 ───────── */
function voidStep() {   // step 맨 앞: 이름을 빼앗긴 동안 스킬 · 각성 · 물약 잠금
  if (!voidLock()) return;
  for (const k of ['A', 'S', 'D', 'F', 'awk', 'Q', 'W']) { if (pressed.has(k)) { pressed.delete(k); G.denyK = k === 'awk' ? 'V' : k; G.denyT = .4; sfx('deny'); } keys.delete(k); }
  G.p.bufSk = null;
}
function voidUpdate(dt) {
  const Q = G && G.void; if (!Q) return; const p = G.p;
  if (!Q.fin) voidSayUp(dt); else { Q.cur = null; Q.say = []; }
  Q.gold = Math.max(0, Q.gold - dt); Q.gray = clamp(Q.gray + (voidLock() ? 1.4 : -1.2) * dt, 0, 1);
  if (Q.fin) { voidFall(dt); return; }
  if (G.mode !== 'play') return;
  voidHazUp(dt);
  if (G.room.boss) { voidKing(dt); return; }
  if (G.room.cleared || !G.enemies.some(e => !e.dead)) { Q.haz = []; return; }
  if ((Q.t -= dt) <= 0) { Q.t = VR.gap; voidPatch(G.room.n || 2); }
}
/* ───────── 공허의 왕: 단계 ───────── */
const voidLock = () => !!(G && G.void && G.void.steal && G.mode === 'play');
// 화면에 보일 이름 (저장된 이름은 읽기만 해요)
const shownName = sl => voidLock() ? '???' : (sl && sl.name) || '';
const voidMinHp = () => voidLock() ? 1 : 0;   // 이름을 빼앗긴 동안은 쓰러지지 않아요
const kingOf = () => G.enemies.find(e => e.t === 'king' && !e.dead);
const kingFloor = e => Math.ceil(e.maxHp * VOID_AT[clamp(G.void.ph, 0, 3)]);
function voidClamp(e) { if (G.void && e.t === 'king') e.hp = Math.max(e.hp, kingFloor(e)); }   // hitEnemy: 단계를 건너뛰지 않게
function voidLines(n) { const c = voidOrder(slot().cls)[n], F = VOID_FEAR[c]; G.void.fearT = 1.8; if (F) { voidSayNow(['king', F.king], [c, F.re]); } }
function voidKing(dt) {
  const Q = G.void, e = kingOf(), p = G.p, sl = slot(); if (!e) return; e.phase = Math.max(0, Q.ph); e.summoned = true;
  if (Q.ph < 0) {   // 들어선 첫 순간
    Q.ph = 0; e.atkCd = 2.5; const go = () => { if (G && G.void) voidLines(0); };
    if (!sl.sto.includes('void_face')) { storySeen(sl, 'void_face'); G.waveBanner = 0; talkStart(storyLines(sl, 'void_face'), go, sl); } else go(); return;
  }
  if (Q.steal) { voidSteal(e, dt); voidAllyUp(e, dt); return; }
  if (Q.lineT > 0 && (Q.lineT -= dt) <= 0) voidLines(Q.ph);
  if (Q.ph < 3) voidClamp(e);   // 독처럼 다른 길로 준 피해도 문턱에서 멈춰요
  if (Q.ph < 3 && e.hp <= kingFloor(e) && !G.awk && p.hp > 0 && p.state !== 'dead') { if (Q.ph < 2) voidPass(e); else voidStealStart(e); }
  voidOrbUp(dt); voidRootUp(dt); voidAllyUp(e, dt); voidHelpUp(e, dt);
}
function kingCalm(e) {   // 하던 기술 · 남은 공격 지우기
  const Q = G.void; Q.haz = []; Q.orbs = []; Q.roots = null; Q.lit = null; e.brokenT = 0; e.brk = brkMax(e); e.vx = 0; e.inv = 0; e.st = 0; e.dazed = 0;
}
function kingKneel(e, sec) { kingCalm(e); e.state = 'kneel'; e.kneelT = sec; G.shake = Math.max(G.shake, 10); sfx('thud'); }
function voidPass(e) {   // 1 · 2단계를 넘김 → 그 단계의 동료가 뛰어들어요
  const Q = G.void, c = voidOrder(slot().cls)[Q.ph]; Q.ph++; kingKneel(e, VR.kneel); Q.lineT = VR.kneel + .3;
  const s = e.x > G.camX + W / 2 ? -1 : 1; Q.ally.push({ c, x: s < 0 ? G.camX - 60 : G.camX + W + 60, y: e.y, face: -s, st: 'join', t: 0, a: 1, x0: s < 0 ? G.camX - 60 : G.camX + W + 60, s }); Q.helpT = VR.help[Q.ally.length] + 2;
  voidSayNow([c, VOID_FEAR[c].join]); G.msg = `${CHARS[c].name} 합류!`; G.msgT = 2.2;
}
/* ───────── 이름을 빼앗겨요 (체력 15%) ───────── */
function voidStealStart(e) {
  const Q = G.void; kingCalm(e); e.state = 'ksteal'; Q.steal = { t: 0, n: 0 }; Q.lineT = 0; Q.write = 0; for (const a of Q.ally) { a.st = 'fade'; a.t = 0; }
  G.projs = G.projs.filter(q => q.own === 'p'); G.zones = []; G.msgT = 0; G.p.bufSk = null; G.p.chargeT = 0; G.shake = 12; sfx('roar');
  voidSayNow(['king', '너는, 누구였지?'], ['h', '나는… 나는, 누구였지…']);
}
function voidSteal(e, dt) {
  const Q = G.void, S = Q.steal, was = S.t, p = G.p, d = ETYPES.king; S.t += dt; const at = x => was < x && S.t >= x, me = slot().cls, [a, b] = voidPals(me);
  e.brokenT = 0; e.brk = brkMax(e); e.hp = Math.max(e.hp, kingFloor(e)); if (e.state !== 'ksteal' && e.state !== 'kpose') { e.state = 'ksteal'; e.st = 0; }
  if (S.t < VR.lock) {   // 천천히 다가오며 느린 기술만
    if (e.state === 'ksteal') { const q = tgtOf(e); e.face = q.x >= e.x ? 1 : -1; if (Math.abs(q.x - e.x) > 120) walkTo(e, q.x - e.face * 110, q.y, d.speed * .55, dt); else e.vx = 0; }
    if (at(1.6) || at(4.2)) voidHaz({ k: 'sweep', f: e.face, x0: Math.min(e.x, e.x + e.face * 210), x1: Math.max(e.x, e.x + e.face * 210), y0: e.y - 40, y1: e.y + 40, warn: 1.4, act: .12, dmg: Math.round(d.dmg * .5), z: 70 });
    if (at(2.9)) kingOrbs(e, .7);
  } else { e.vx = 0; Q.haz = []; Q.orbs = []; }
  voidOrbUp(dt);
  if (at(VR.lock)) { for (const q of Q.ally) { q.st = 'back'; q.t = 0; } voidSayNow([a, '{n}!']); sfx('flash'); }
  if (at(VR.lock + 1.2)) voidSayNow([b, '{n:아}! 공책에 밑줄까지 쳐 있잖아!']);
  if (S.t > VR.lock + 2.4) Q.write = clamp((S.t - VR.lock - 2.4) / 1, 0, 1);   // 콩이의 글씨
  if (at(VR.back)) {
    Q.steal = null; Q.ph = 3; Q.gold = 3.2; for (const k in p.cds) p.cds[k] = 0; p.airCd = 0; p.mp = CFG.player.mp; p.hp = Math.max(p.hp, Math.round(CFG.player.hp * .35));
    kingKneel(e, VR.kneelEnd); Q.helpT = 2.5; Q.fearT = VR.kneelEnd + 2; for (const q of Q.ally) { q.st = 'idle'; q.t = 0; }
    G.msg = `${slot().name}!`; G.msgT = 2; G.jdFlash = .6; sfx('lvup'); voice('awk'); for (let i = 0; i < 26; i++) G.parts.push({ wx: p.x + rand(-40, 40), wy: p.y - rand(0, 100), vx: rand(-120, 120), vy: rand(-320, -120), life: .8, max: .8, c: i % 2 ? '#ffe27a' : '#fff6c8', len: 9 });
  }
}
/* ───────── 왕의 기술 (think → kpose) ───────── */
function kingThink(e, d, dt) {
  const Q = G.void, p = tgtOf(e); if (!Q || Q.ph < 0 || Q.steal || Q.fin) { e.vx = 0; return; }
  const dx = p.x - e.x, adx = Math.abs(dx), ady = Math.abs(p.y - e.y); Q.fearT -= dt;
  if (e.atkCd <= 0) {
    if (Q.fearT <= 0 && !Q.haz.length) { Q.fearT = VR.fear; const O = voidOrder(slot().cls); kingCast(e, Q.ph > 2 ? pick(O) : Math.random() < .7 ? O[Q.ph] : O[Math.floor(Math.random() * (Q.ph + 1))]); return; }
    const r = Math.random(); if (adx < 180 && ady < 40) { kingCast(e, r < .78 ? 'sweep' : 'blink'); return; }
    if (r < .03) { kingCast(e, Q.orbs.length ? 'blink' : pick(['orb', 'blink'])); return; }
  }
  walkTo(e, p.x - Math.sign(dx) * 120, p.y, d.speed * (Q.ph > 1 ? 1.25 : 1), dt);
}
const KCAST = { sweep: [1.15, 1.6], orb: [1, 2.2], blink: [1.55, 1.9], aren: [1.4, 2.6], mujin: [1.4, 3.2], serin: [1.4, 2.6] };   // [자세 시간, 다음 기술까지]
function kingCast(e, k) {
  const d = ETYPES.king; e.state = 'kpose'; e.k = k; e.st = 0; e.ks = 0; e.vx = 0; e.face = G.p.x >= e.x ? 1 : -1; e.atkCd = KCAST[k][0] + KCAST[k][1] - G.void.ph * .15; sfx('charge');
  if (k === 'sweep') voidHaz({ k: 'sweep', f: e.face, own: 1, x0: Math.min(e.x, e.x + e.face * 215), x1: Math.max(e.x, e.x + e.face * 215), y0: e.y - 42, y1: e.y + 42, warn: .75, act: .12, dmg: d.dmg, z: 70 });
  if (VOID_FEAR[k]) { G.msg = `「${VOID_FEAR[k].n}」`; G.msgT = 1.6; }
}
function kingPose(e, d, dt) {
  const Q = G.void, k = e.k, p = tgtOf(e), at = x => e.st >= x && e.ks < x && (e.ks = x); e.vx = 0; if (!Q) { toIdle(e); return; }
  if (k === 'orb' && at(.55)) kingOrbs(e, 1);
  if (k === 'blink') {
    if (at(.35)) { e.tx = clamp(p.x - p.face * 72, 60, RW - 60); e.ty = p.y; e.inv = .4; pxSpawn('poof', 0, e.x, e.y, SC * .9); voidHaz({ k: 'slam', own: 1, ell: true, x: e.tx, y: e.ty, rx: 104, ry: 44, warn: .72, act: .12, dmg: d.slam, down: true }); }
    if (at(.72)) { e.x = e.tx; e.y = e.ty; e.face = p.x >= e.x ? 1 : -1; pxSpawn('poof', 0, e.x, e.y, SC * .9); }
  }
  if (k === 'aren' && at(.6)) kingErase();
  if (k === 'mujin' && at(.5)) kingBlades(d);
  if (k === 'serin' && at(.4)) Q.roots = { t: 0, n: 0 };
  if (e.st >= KCAST[k][0]) toIdle(e);
}
function kingOrbs(e, k) { for (const s of [-1, 0, 1]) G.void.orbs.push({ x: e.x + e.face * 40, y: e.y + s * 34, vx: e.face * 90, vy: s * 40, t: 0, life: 6.5, sp: 128 * k }); sfx('wave'); }
function voidOrbUp(dt) {
  const Q = G.void, p = G.p;
  for (const o of Q.orbs) {
    o.t += dt; const dx = p.x - o.x, dy = p.y - o.y, l = Math.hypot(dx, dy) || 1, q = Math.min(1, dt * 1.7); o.vx += (dx / l * o.sp - o.vx) * q; o.vy += (dy / l * o.sp * .6 - o.vy) * q; o.x += o.vx * dt; o.y = clamp(o.y + o.vy * dt, CFG.floorTop, CFG.floorBot);
    if (o.t > .3 && Math.abs(p.x - o.x) < 24 && Math.abs(p.y - o.y) < 18 && p.z < 60 && hurtPlayer(Math.round(ETYPES.king.dmg * .55), Math.sign(o.vx) || 1, false)) { o.t = 99; sparks(o.x, o.y - 40, 1, false, '#c8a8ff'); }
  }
  Q.orbs = Q.orbs.filter(o => o.t < o.life);
}
// 지워지는 마을: 왼쪽부터 차례로 지워지고 불 켜진 한 칸만 남아요
function kingErase() {
  const Q = G.void, n = 6, w = RW / n, c = Math.floor(clamp(G.p.x / w, 0, n - .01)), L = [-2, -1, 1, 2].map(i => c + i).filter(i => i >= 0 && i < n), lit = pick(L);
  for (let i = 0; i < n; i++) if (i !== lit) voidHaz({ k: 'erase', x0: i * w, x1: (i + 1) * w, y0: CFG.floorTop - 6, y1: CFG.floorBot + 8, wait: i * .26, warn: 2, act: 1.9 });
  Q.lit = { x0: lit * w, x1: (lit + 1) * w, t: 0, dur: 2 + 1.9 + n * .26 };
}
// 지키지 못한 칼: 세 줄 가운데 두 줄을 베기 × 3
const LANE = i => CFG.floorTop - 6 + i * (CFG.floorBot - CFG.floorTop + 14) / 3;
function kingBlades(d) {
  let last = clamp(Math.floor((G.p.y - LANE(0)) / (LANE(1) - LANE(0))), 0, 2);
  for (let v = 0; v < 3; v++) { const free = pick([0, 1, 2].filter(i => i !== last)); last = free; for (let i = 0; i < 3; i++) if (i !== free) voidHaz({ k: 'blade', x0: 0, x1: RW, y0: LANE(i), y1: LANE(i + 1), wait: v * 1.25, warn: 1.05, act: .14, dmg: Math.round(d.dmg * .75), z: 999, f: v % 2 ? -1 : 1 }); }
}
// 이름 없는 숲: 발자국을 따라 뿌리
function voidRootUp(dt) {
  const Q = G.void, R = Q.roots, p = G.p; if (Q.lit && (Q.lit.t += dt) > Q.lit.dur) Q.lit = null; if (!R) return; R.t += dt;
  while (R.n < 13 && R.t >= R.n * .32) { R.n++; voidHaz({ k: 'root', ell: true, x: p.x, y: p.y, rx: 46, ry: 22, warn: .68, act: .16, dmg: Math.round(ETYPES.king.dmg * .6), z: 45 }); }
  if (R.n >= 13) Q.roots = null;
}
/* ───────── 동료: 맞지 않고 길도 안 막아요 ───────── */
function voidAllyUp(e, dt) {
  const Q = G.void, p = G.p;
  Q.ally.forEach((a, i) => {
    const was = a.t; a.t += dt; const at = x => was < x && a.t >= x, home = clamp(p.x - p.face * (90 + i * 64), 60, RW - 60), hy = CFG.floorTop + 4 + i * 9;
    if (a.st === 'fade') { a.a = Math.max(0, 1 - a.t / 1.4); return; }
    if (a.st === 'back') { a.a = Math.min(1, a.t / .5); a.x = clamp(p.x + (i ? 74 : -74), 60, RW - 60); a.y = clamp(p.y - 4, CFG.floorTop, CFG.floorBot); a.face = e.x >= a.x ? 1 : -1; a.mv = 0; return; }
    a.a = 1;
    if (a.st === 'join') { const k = Math.min(1, a.t / .5); a.x = lerp(a.x0, e.x + a.s * 74, k); a.y = e.y; a.face = -a.s; a.mv = k < 1; if (at(.55)) voidHelpHit(e, a, true); if (a.t > 1.2) { a.st = 'idle'; a.t = 0; } return; }
    if (a.st === 'help') {
      if (a.c === 'aren') { const k = clamp((a.t - .1) / .45, 0, 1); a.x = lerp(a.x0, a.x1, k); a.y = e.y; a.face = a.x1 > a.x0 ? 1 : -1; }
      if (a.c === 'mujin' && at(.3)) { pxSpawn('poof', 0, a.x, a.y, SC * .8); a.x = clamp(e.x - (a.face = a.x < e.x ? 1 : -1) * 84, 40, RW - 40); a.y = e.y; }
      if (a.c === 'serin') { a.face = e.x >= a.x ? 1 : -1; if (was < .35 && a.t >= .35) for (let j = 0; j < 9; j++) (Q.rain = Q.rain || []).push({ x: e.x + rand(-80, 80), y: e.y + rand(-22, 22), t: -j * .03 }); }
      if (at(a.c === 'aren' ? .34 : a.c === 'mujin' ? .5 : .65)) voidHelpHit(e, a);
      if (a.t > 1.15) { a.st = 'idle'; a.t = 0; } return;
    }
    const dx = home - a.x, dy = hy - a.y; a.mv = Math.abs(dx) > 24 || Math.abs(dy) > 6; if (a.mv) { a.x += clamp(dx, -330 * dt, 330 * dt); a.y += clamp(dy, -160 * dt, 160 * dt); a.face = Math.sign(dx) || a.face; } else a.face = e.x >= a.x ? 1 : -1;
  });
  if (Q.rain) { for (const r of Q.rain) r.t += dt; Q.rain = Q.rain.filter(r => r.t < .55); }
}
function voidHelpUp(e, dt) {
  const Q = G.void, n = Q.ally.length; if (!n || G.p.state === 'dead') return; Q.helpT -= dt;
  const a = Q.ally[Q.helpN % n]; if (Q.helpT <= 1 && a.st === 'idle') a.st = 'ready';
  if (Q.helpT > 0) return; Q.helpT = Q.ph > 2 ? VR.helpEnd : VR.help[n]; Q.helpN++; if (Q.helped >= VR.helpMax - 1e-6) { a.st = 'idle'; return; }
  a.st = 'help'; a.t = 0; a.x0 = a.x; const s = a.x < e.x ? 1 : -1; a.x1 = clamp(e.x + s * 130, 40, RW - 40); sfx(a.c === 'serin' ? 'shoot' : 'charge');
}
// 단계 문턱 · 막타 바로 앞에서 멈추고, 콤보 · 기록 · 의뢰에 안 세요
function voidHelpHit(e, a) {
  const Q = G.void, dm = Math.floor(Math.min(e.maxHp * VR.helpK, e.maxHp * (VR.helpMax - Q.helped), e.hp - kingFloor(e) - 1)); if (e.dead) return;
  if (dm > 0) { e.hp -= dm; Q.helped += dm / e.maxHp; G.nums.push({ wx: e.x, wy: e.y - e.z - 150, v: dm, t: 0, c: CHARS[a.c].color, big: true }); }
  if (!(e.brokenT > 0)) e.brk = Math.max(1, (e.brk ?? brkMax(e)) - (a.c === 'mujin' ? 28 : 8));
  e.flash = .12; G.shake = Math.max(G.shake, 7); sfx('heavy'); sparks(e.x, e.y - e.z - 60, a.face, true, CHARS[a.c].color); G.efx.push({ k: 'vcut', c: a.c, wx: e.x, wy: e.y - 60, f: a.face, t: 0, dur: .3 });
}
/* ───────── 왕이 쓰러짐: 바로 저장 → 엔딩 또는 클리어 화면 ───────── */
function voidKill(e) { if (G.void && e.t === 'king' && G.mode === 'play') { kingCalm(e); G.void.fin = { t: 0 }; G.zones = []; G.projs = G.projs.filter(q => q.own === 'p'); } }
function voidFall(dt) {
  const Q = G.void, F = Q.fin, p = G.p;
  if (!F.done) {
    F.done = true; p.hp = Math.max(1, p.hp); for (const it of G.items) if (it.k === 'gold' && !it.got) { it.got = true; G.gold += it.v; }
    G.room.cleared = true; G.gap = -1; finish();
  }
  for (const a of Q.ally) { a.t += dt; a.mv = 0; }
  if (G.mode !== 'play') return; F.t += dt; if (F.t < 2.4 || G.awk || G.trans) return;
  G.mode = 'clear'; G.endT = 0; if (slot().void.end && startFinale(slot().void.end)) return;
  p.state = 'victory'; p.st = 0; p.move = null; p.vx = p.vy = 0; p.z = 0; sfx('clear'); voice('win');
}
const voidHold = () => { if (!G.void || !G.void.fin) return false; G.mode = 'play'; return true; };   // finish: 클리어 화면을 잠깐 미뤄요
function voidGift() { const g = makeGear(VR.lv, 3, CH.id); if (bagPut(g)) return gnm(g); SAVE.daily.gifts.push('void'); return '전설 장비 (가방이 가득 차서 맡아 뒀어요)'; }
function voidFinish(rank) {   // finish()가 던전 기록 대신 불러요
  const sl = slot(), V = sl.void, r = G.result, old = V.end; V.c++; r.gifts = [];
  if (RANKS.indexOf(rank) > RANKS.indexOf(V.best)) { if (V.best) r.newBest = true; V.best = rank; }
  const key = memN(sl) >= 5 ? 'end_true' : 'end_normal'; if (!sl.sto.includes(key) && old !== 'end_true') V.end = key;
  if (V.c === 1) r.gifts.push(voidGift()); if (key === 'end_true' && V.end === key && old !== key) r.gifts.push(voidGift());
}
/* ───────── 그리기 ───────── */
const VSH = {};
function voidShade(id) {   // 색이 빠진 흰 잿빛 몬스터
  if (!imgReady(id)) return null; if (VSH[id]) return VSH[id];
  const im = IMGS[id], c = document.createElement('canvas'); c.width = im.naturalWidth || im.width; c.height = im.naturalHeight || im.height; const g = c.getContext('2d');
  g.drawImage(im, 0, 0); g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(214,210,232,.42)'; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0); return VSH[id] = c;
}
function voidTint() {   // 배경 바로 위: 색을 빼고 어둡게
  ctx.save(); ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = 'rgba(128,128,128,.94)'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(14,10,24,.72)'); g.addColorStop(.6, 'rgba(24,20,38,.4)'); g.addColorStop(1, 'rgba(14,10,24,.5)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
}
function voidWorld(cam, t) {   // 바닥 위 · 캐릭터 아래
  const Q = G.void; if (!Q) return;
  for (let i = 0; i < 16; i++) { const x = (hash(i * 3) * 1500 - cam * .5 + t * 6) % (W + 60), y = 60 + hash(i + 40) * 220 + Math.sin(t * .7 + i) * 10; ctx.fillStyle = `rgba(230,225,245,${.1 + .1 * Math.sin(t + i)})`; ctx.fillRect((x < -30 ? x + W + 60 : x), y, 5, 5); }
  if (G.room.boss) { voidDoor(1240 - cam, CFG.floorTop + 10, t, Q.fin ? .2 : .55, 0); memFig('master', 1192 - cam, CFG.floorTop + 14, 1, t, .9); }
  if (Q.lit) { const x = Q.lit.x0 - cam, w = Q.lit.x1 - Q.lit.x0, g = ctx.createLinearGradient(0, 60, 0, 470); g.addColorStop(0, 'rgba(255,220,130,0)'); g.addColorStop(1, 'rgba(255,220,130,.42)'); ctx.fillStyle = g; ctx.fillRect(x, 60, w, 412); ctx.fillStyle = '#ffe9a0'; ctx.fillRect(x, CFG.floorTop - 6, 3, 162); ctx.fillRect(x + w - 3, CFG.floorTop - 6, 3, 162); }
  for (const h of Q.haz) {
    if (h.t < 0) continue; const k = clamp(h.t / h.warn, 0, 1), on = hazOn(h), out = h.t >= h.warn + h.act ? clamp(1 - (h.t - h.warn - h.act) / .25, 0, 1) : 1;
    if (h.k === 'erase') {
      const x = h.x0 - cam, w = h.x1 - h.x0, H2 = h.y1 - h.y0; if (x > W || x + w < 0) continue;
      if (!on && out === 1) { ctx.fillStyle = `rgba(255,255,255,${.12 + .3 * k + .1 * Math.sin(t * 18)})`; ctx.fillRect(x, h.y0, w, H2); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2.5; ctx.strokeRect(x + 1.5, h.y0 + 1.5, w - 3, H2 - 3); }
      else { ctx.globalAlpha = out; ctx.fillStyle = '#050309'; ctx.fillRect(x, h.y0, w, H2); ctx.fillStyle = 'rgba(190,170,240,.5)'; for (let i = 0; i < w / 9; i++) { const s = 4 + hash(i + h.x0) * 7; ctx.fillRect(x + i * 9, h.y0 + (hash(i * 5) * H2 + t * -20) % H2 + (H2 && 0), s * .6, s * .6); } ctx.fillStyle = '#e8e0ff'; for (let i = 0; i < w; i += 12) { ctx.fillRect(x + i, h.y0 - 2 + hash(i) * 4, 9, 3); ctx.fillRect(x + i, h.y1 - 3 + hash(i + 9) * 4, 9, 3); } ctx.globalAlpha = 1; }
      continue;
    }
    if (on || out < 1) { if (h.k === 'root') voidRoots(h.x - cam, h.y, out, h.x); continue; }
    ctx.save(); ctx.fillStyle = `rgba(150,80,240,${.14 + .2 * k})`; ctx.strokeStyle = `rgba(214,170,255,${.6 + .35 * Math.sin(t * 20)})`; ctx.lineWidth = 2.5; ctx.beginPath();
    if (h.ell) ctx.ellipse(h.x - cam, h.y, h.rx, h.ry, 0, 0, 7); else if (h.k === 'blade') { ctx.rect(-10, h.y0 + 3, W + 20, h.y1 - h.y0 - 6); } else ctx.rect(h.x0 - cam, h.y0, h.x1 - h.x0, h.y1 - h.y0);
    ctx.fill(); ctx.stroke(); if (h.ell) { ctx.beginPath(); ctx.ellipse(h.x - cam, h.y, h.rx * k, h.ry * k, 0, 0, 7); ctx.fill(); } else if (h.k === 'sweep') ctx.fillRect(h.f > 0 ? h.x0 - cam : h.x1 - cam - (h.x1 - h.x0) * k, h.y0, (h.x1 - h.x0) * k, h.y1 - h.y0); ctx.restore();
  }
}
function voidRoots(x, y, a, s) { ctx.globalAlpha = a; for (let i = 0; i < 5; i++) { const dx = -32 + i * 16, h = 40 + hash(s + i) * 34; poly('#120a1c', [[x + dx - 6, y + 4], [x + dx + (hash(i + s) - .5) * 14, y - h], [x + dx + 7, y + 4]]); poly('#5a3a86', [[x + dx - 2, y + 2], [x + dx + (hash(i + s) - .5) * 14, y - h], [x + dx + 1, y + 2]]); } ctx.globalAlpha = 1; }
function voidList(L, cam, t) {   // 동료 · 구슬을 캐릭터와 같은 줄에 세워요 (drawWorld)
  const Q = G.void; if (!Q) return;
  for (const a of Q.ally) if (a.a > .02) L.push({ y: a.y, d: () => {
    const R = SHEETS[a.c]; const F = (r, q) => [r, clamp(Math.floor(q * R[r].length), 0, R[r].length - 1)], x = a.x - cam; if (!imgReady(a.c)) return; ell(x, a.y, 22, 5, 'rgba(0,0,0,.35)');
    const f = a.st === 'help' || a.st === 'join' && !a.mv ? F(a.c === 'aren' ? 'dashatk' : a.c === 'mujin' ? 's4' : 's3', (a.t - (a.st === 'join' ? .45 : 0)) / .9) : a.mv ? ['run', Math.floor(t * 12) % R.run.length] : G.void.fin && a.t > .4 ? F('victory', (a.t - .4) * 1.6) : ['idle', Math.floor(t * 7 + a.x) % R.idle.length];
    if (a.st === 'ready' || a.st === 'join') vGlow(x, a.y - 50, 70, .4 + .2 * Math.sin(t * 16), '255,226,150');
    drawHeroSprite(a.c, f, x, a.y, a.face, a.a, false); if (a.st === 'ready') { const s = 5 + 3 * Math.sin(t * 14); circ(x, a.y - 112, s + 5, 'rgba(255,226,150,.5)'); circ(x, a.y - 112, s, '#fff6c8'); }
  } });
  for (const o of Q.orbs) L.push({ y: o.y, d: () => { const x = o.x - cam, y = o.y - 40 + Math.sin(o.t * 6) * 4; ell(x, o.y, 14, 4, 'rgba(0,0,0,.4)'); vGlow(x, y, 34, .55, '150,90,240'); circ(x, y, 13, '#0c0614'); circ(x, y, 9, '#3a1f62'); circ(x - 3, y - 3, 3, '#e8d8ff'); } });
  L.push({ y: 9999, d: () => voidFront(cam, t) });
}
function voidFront(cam, t) {   // 캐릭터 위: 휩쓸기 · 칼 · 화살비 · 벤 자국
  const Q = G.void;
  for (const h of Q.haz) if (h.t >= h.warn) {
    const a = clamp(1 - (h.t - h.warn) / .3, 0, 1); ctx.save(); ctx.globalAlpha = a;
    if (h.k === 'blade') { const y = (h.y0 + h.y1) / 2; poly('#07040c', [[-20, y], [W * .5, y - 24], [W + 20, y - 4], [W * .5, y + 18]]); ctx.fillStyle = '#d8b8ff'; ctx.fillRect(0, y - 3, W, 3); }
    if (h.k === 'sweep') { const x = h.x0 - cam, w = h.x1 - h.x0, f = h.f; ctx.strokeStyle = '#120a1e'; ctx.lineWidth = 34; ctx.beginPath(); ctx.ellipse(f > 0 ? x : x + w, h.y0 + 6, w * .92, 58, 0, f > 0 ? -.9 : Math.PI - .5, f > 0 ? .5 : Math.PI + .9); ctx.stroke(); ctx.strokeStyle = '#c8a0ff'; ctx.lineWidth = 5; ctx.stroke(); }
    if (h.k === 'slam') { ctx.strokeStyle = '#c8a0ff'; ctx.lineWidth = 6; const r = 1 + (1 - a) * .5; ctx.beginPath(); ctx.ellipse(h.x - cam, h.y, h.rx * r, h.ry * r, 0, 0, 7); ctx.stroke(); }
    ctx.restore();
  }
  for (const r of Q.rain || []) if (r.t > 0) { const k = Math.min(1, r.t / .3), x = r.x - cam - (1 - k) * 60, y = r.y - (1 - k) * 420; ctx.strokeStyle = r.t > .3 ? 'rgba(159,232,150,.5)' : '#c8ffc0'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 7, y - 46); ctx.stroke(); }
  for (const f of G.efx) if (f.k === 'vcut') { const k = f.t / f.dur, x = f.wx - cam; ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = CHARS[f.c].color; ctx.lineWidth = 14 * (1 - k) + 2; ctx.beginPath(); ctx.moveTo(x - 110 * f.f, f.wy + 40); ctx.quadraticCurveTo(x, f.wy - 50, x + 120 * f.f, f.wy - 10 + 30 * k); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.stroke(); ctx.restore(); }
}
// 공허의 왕 (그림이 오기 전: 코드로 그린 그림자). s 크기 · arm 소매를 벌린 정도 · kneel 주저앉음 · fade 옷이 흩어짐
function kingFig(x, y, face, t, o = {}) {
  const s = o.s || 1.45, kn = o.kneel || 0, arm = o.arm || 0, a = o.a ?? 1, b = Math.sin(t * 2) * 2, col = o.white ? '#ffffff' : '#0b0714', edge = o.white ? '#ffffff' : '#3a2360', H0 = 118 - kn * 40;
  ctx.save(); ctx.translate(x, y); ctx.globalAlpha *= a; vGlow(0, -60 * s, 120 * s, .22, '130,80,230'); ctx.scale(face * s, s);
  for (let i = 0; i < 5; i++) { const q = Math.sin(t * 2.4 + i * 1.3) * 5; poly(col, [[-30 + i * 13, -26], [-40 + i * 17 + q, 2 + (i % 2) * 3], [-20 + i * 15, -22]]); }   // 닳은 옷자락
  poly(edge, [[-20, -H0 + 26 + b], [18, -H0 + 24 + b], [36 + kn * 10, -4], [-38 - kn * 6, -4]]); poly(col, [[-16, -H0 + 28 + b], [14, -H0 + 26 + b], [31 + kn * 10, -6], [-33 - kn * 6, -6]]);
  for (const q of [-1, 1]) { ctx.save(); ctx.translate(q * 15, -H0 + 34 + b); ctx.rotate(-q * (.25 + arm * 1.35) + Math.sin(t * 1.8 + q) * .05); poly(edge, [[-7, 0], [7, 0], [17, 50], [-13, 54]]); poly(col, [[-5, 0], [5, 0], [13, 48], [-10, 51]]); ctx.restore(); }
  poly(edge, [[-19, -H0 + 34 + b], [-17, -H0 + 8 + b], [1, -H0 - 10 + b], [19, -H0 + 8 + b], [19, -H0 + 34 + b]]); poly(col, [[-16, -H0 + 33 + b], [-14, -H0 + 10 + b], [1, -H0 - 6 + b], [16, -H0 + 10 + b], [16, -H0 + 33 + b]]);
  if (!o.white) { poly('#000', [[-7, -H0 + 28 + b], [-6, -H0 + 12 + b], [4, -H0 + 5 + b], [14, -H0 + 13 + b], [13, -H0 + 28 + b]]); const h = Math.sin(t * 1.3) > .97 ? .6 : 2.6; for (const q of [0, 9]) { vGlow(q, -H0 + 18 + b, 9, .8, '200,170,255'); rr(q - 2.5, -H0 + 17 + b, 5, h, 1, '#f1e6ff'); } }
  ctx.restore();
}
function drawKing(e, x, y, t, alpha) {
  let a = alpha, arm = .1 + .08 * Math.sin(t * 1.4), kn = 0; const st = e.st;
  if (e.state === 'kpose') { if (e.k === 'blink') { a *= st < .35 ? 1 - st / .35 : st < .72 ? 0 : Math.min(1, (st - .72) / .2); arm = st > .72 && st < 1.1 ? 1 : .3; } else if (e.k === 'sweep') arm = st < .75 ? -.35 * Math.min(1, st / .4) : 1 - clamp((st - .8) / .35, 0, .8); else arm = Math.min(1, st / .4); }
  else if (e.state === 'kneel') kn = Math.min(1, st / .25, Math.max(0, (e.kneelT - st) / .25)); else if (e.state === 'ksteal') arm = .8; else if (['air', 'down', 'getup'].includes(e.state) || e.dead) kn = .8; else if (e.state === 'hurt') arm = -.2;
  if (a > .01) { ell(x, e.y, 54, 12, 'rgba(0,0,0,.45)'); ctx.save(); ctx.globalAlpha = a; kingFig(x, y, e.face, t, { arm, kneel: kn, white: e.flash > 0 }); ctx.restore(); }
}
// 공허의 문: open 벌어진 정도 · mark 켜진 문양 수(불 · 물 · 바람)
const VMARK = ['#ff8a3a', '#5ac8f0', '#b8f0c0'];
function voidDoor(x, y, t, open, mark, gone) {
  if (x < -240 || x > W + 240) return; const w = 86 * open; vGlow(x, y - 100, 220, .16 + .3 * open, mark > 2 ? '255,226,160' : '150,100,240'); rr(x - 104, y - 232, 208, 236, 12, '#1a1426'); rr(x - 92, y - 220, 184, 222, 8, '#2c243e'); rr(x - 86, y - 214, 172, 216, 4, '#04020a');
  if (open > .02) { const g = ctx.createLinearGradient(x - w, 0, x + w, 0); g.addColorStop(0, 'rgba(160,110,255,0)'); g.addColorStop(.5, 'rgba(214,190,255,.5)'); g.addColorStop(1, 'rgba(160,110,255,0)'); ctx.fillStyle = g; ctx.fillRect(x - w, y - 214, w * 2, 216); }
  for (const s of [-1, 1]) { const dw = 86 - w * .8, dx = s < 0 ? x - 86 : x + 86 - dw; rr(dx, y - 214, dw, 216, 3, '#43385c'); for (const yy of [-204, -132, -60]) rr(dx + 7, y + yy, Math.max(2, dw - 14), 54, 3, '#54476f'); }
  for (let i = 0; i < 3; i++) { const mx = x - 48 + i * 48, my = y - 246, on = mark > i ? clamp(mark - i, 0, 1) : 0; circ(mx, my, 17, '#1a1426'); circ(mx, my, 13, '#3a3150'); if (!on) continue; ctx.save(); ctx.globalAlpha = on; vGlow(mx, my, 46, .7, ['255,138,58', '90,200,240', '184,240,192'][i]); circ(mx, my, 13, VMARK[i]);
    if (i === 0) poly('#fff3c0', [[mx - 6, my + 7], [mx - 3, my - 3], [mx, my - 10], [mx + 5, my - 1], [mx + 6, my + 7]]); else if (i === 1) { poly('#f0fbff', [[mx, my - 10], [mx + 7, my + 2], [mx - 7, my + 2]]); circ(mx, my + 3, 6.5, '#f0fbff'); } else { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(mx - 1, my + 1, 6.5, .4, 5.2); ctx.stroke(); } ctx.restore(); }
}
/* ───────── 그리기: 글자 (선명한 화면) ───────── */
function voidUI(cam, t) {   // drawWorldUI 다음
  const Q = G.void; if (!Q) return;
  if (Q.gray > 0) { ctx.save(); ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = `rgba(128,128,128,${Q.gray})`; ctx.fillRect(0, 0, W, 470); ctx.globalCompositeOperation = 'source-over'; const g = ctx.createRadialGradient(W / 2, 280, 120, W / 2, 280, 560); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${.75 * Q.gray})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 470); ctx.restore(); }
  ctx.textAlign = 'center'; for (const e of G.enemies) if (!e.dead && !isBoss(e) && !e.elite) { const x = e.x - cam, y = e.y - e.z - 106 * ETYPES[e.t].r; ctx.font = `bold 12px ${FONT}`; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.strokeText('???', x, y); ctx.fillStyle = '#d8d2ea'; ctx.fillText('???', x, y); }
  if (Q.lit) { const m = (Q.lit.x0 + Q.lit.x1) / 2 - cam, off = m < 40 ? -1 : m > W - 40 ? 1 : 0, y = 300 + Math.sin(t * 9) * 5; bigText(off < 0 ? '◀ 빛으로!' : off > 0 ? '빛으로! ▶' : '▼', off < 0 ? 70 : off > 0 ? W - 70 : m, y, 20, '#ffe9a0', '#3a2204'); }
  const p = G.p, px = p.x - cam, py = p.y - p.z - 128;
  if (voidLock() || Q.gold > 0) { const nm = shownName(slot()), k = Q.gold > 0 ? clamp(Q.gold, 0, 1) : 1; ctx.save(); ctx.globalAlpha = k; if (Q.gold > 0) vGlow(px, py - 6, 90, .5, '255,216,90'); bigText(nm, px, py, Q.gold > 0 ? 24 : 20, Q.gold > 0 ? '#ffd84a' : '#a8a2b4', '#1a1008'); ctx.restore(); }
  if (Q.steal && Q.write > 0) {   // 콩이의 글씨: 공책 한 장
    const nm = slot().name, n = Math.ceil(nm.length * Q.write), a = clamp(Q.write * 3, 0, 1); ctx.save(); ctx.globalAlpha = a; ctx.translate(W / 2, 262); ctx.rotate(-.04); rr(-170, -52, 340, 96, 6, '#fbf3dc'); ctx.fillStyle = 'rgba(120,160,210,.5)'; for (let i = 0; i < 4; i++) ctx.fillRect(-160, -30 + i * 22, 320, 1.5); ctx.fillStyle = 'rgba(220,90,80,.6)'; ctx.fillRect(-138, -52, 2, 96);
    ctx.textAlign = 'center'; ctx.font = `bold 40px ${FONT}`; ctx.fillStyle = '#3a4a9a'; ctx.fillText(nm.slice(0, n), 0, 12); if (Q.write > .6) { ctx.strokeStyle = '#d85a4a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-90, 26); ctx.lineTo(-90 + 180 * clamp((Q.write - .6) / .3, 0, 1), 23); ctx.stroke(); } ctx.textAlign = 'right'; ctx.font = `12px ${FONT}`; ctx.fillStyle = '#8a7a60'; ctx.fillText('콩이의 공책', 160, 38); ctx.restore();
  }
  voidSayDraw(t);
}
function voidSayDraw(t) {
  const c = G.void.cur; if (!c || TALK || G.mode !== 'play') return; const sl = slot(), me = c.who === 'h', S = SPK[c.who], name = me ? shownName(sl) : S ? S.n : CHARS[c.who].name, col = me ? heroCol(sl) : S ? S.col : CHARS[c.who].color, a = clamp(Math.min(c.t * 6, (c.dur - c.t) * 4), 0, 1), y = 136;
  ctx.save(); ctx.globalAlpha = a; ctx.font = `bold 16px ${FONT}`; const w = Math.max(ctx.measureText(c.text).width, 120) + 86, x = clamp(W / 2 - w / 2, 8, W - w - 8);
  rr(x, y, w, 54, 10, 'rgba(8,6,16,.9)'); ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.strokeRect(x + 1, y + 1, w - 2, 52); if (me) drawCutFace(sl, x + 5, y + 5, 44); else if (S) drawSpkFace(c.who, x + 5, y + 5, 44, t, 1); else drawCutFace({ cls: c.who, job: '' }, x + 5, y + 5, 44);
  ctx.textAlign = 'left'; ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = col; ctx.fillText(name, x + 58, y + 20); ctx.font = `bold 16px ${FONT}`; ctx.fillStyle = '#f6f0ff'; ctx.fillText(c.text, x + 58, y + 42); ctx.restore();
}
const voidQuiet = () => !!(G && G.void && G.void.cur);   // 말하는 동안에는 안내 글을 미뤄요
function voidHud(t) {   // drawHUD 다음: 잠긴 칸
  if (!voidLock()) return; const X = (x, y, s) => { rr(x, y, s, s, 8, 'rgba(70,70,76,.78)'); ctx.strokeStyle = 'rgba(200,196,210,.55)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + s * .32, y + s * .32); ctx.lineTo(x + s * .68, y + s * .68); ctx.moveTo(x + s * .68, y + s * .32); ctx.lineTo(x + s * .32, y + s * .68); ctx.stroke(); };
  for (let i = 0; i < 4; i++) X(402 + i * 62, 478, 50); for (let i = 0; i < 2; i++) X(672 + i * 56, 482, 44); rr(90, 506, 174, 14, 4, 'rgba(70,70,76,.78)');
}
const voidMark = () => G.void ? `   ·   ◈ ${G.room.boss ? VOID_FEAR[voidOrder(slot().cls)[G.void.ph]] ? VOID_FEAR[voidOrder(slot().cls)[G.void.ph]].n : '마지막 문' : '지워지는 바닥'}` : '';
