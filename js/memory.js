// 던전 브레이커 — 기억의 균열 (3장): 빛바랜 옛 던전 두 방 → 옛 보스의 그림자 → 고요한 기억
// 판 상태 G.mem = { id, M, first, ... } · 저장 slot.mem = { forest: 최고 랭크, ... } · 글은 story.js의 mem_*
/* ───────── 다섯 곳 ───────── */
// hp · dmg 몬스터 배율, bhp · bdmg 그림자 배율 (첨탑 보통에 맞춘 시작값)
const MEM = [
  { id: 'forest', n: '숲의 기억', rule: '흐려지는 모습', d: '오래 안 맞은 적은 흐려져요', hp: 3.4, dmg: 2.9, bhp: 4.4, bdmg: 2.1 },
  { id: 'mine', n: '광산의 기억', rule: '약속의 종', d: '종이 울릴 때 빛 고리 안에 있으면 힘이 나요', hp: 2.7, dmg: 2.3, bhp: 2.6, bdmg: 1.65 },
  { id: 'fort', n: '성채의 기억', rule: '줄어드는 빛', d: '적을 쓰러뜨리면 빛이 다시 넓어져요', hp: 2.4, dmg: 2, bhp: 2.1, bdmg: 1.6 },
  { id: 'ice', n: '얼음의 기억', rule: '모닥불', d: '불에서 오래 떨어지면 몸이 얼어요', hp: 2.2, dmg: 1.9, bhp: 1.8, bdmg: 1.5 },
  { id: 'lava', n: '용암의 기억', rule: '닫히는 문', d: '적을 쓰러뜨리면 좁혀 오는 벽이 밀려나요', hp: 1.8, dmg: 1.5, bhp: 1.6, bdmg: 1.4 },
];
const memOf = id => MEM.find(m => m.id === id);
// 숫자: fade 흐려지는 때 · bell 종 간격/알림/반지름/회복/힘 시간 · lit 빛 줄어드는 시간 · fire 불 거리/어는 때 · wall 벽 빠르기/밀림/가장 좁은 폭
const MR = { fade: 3, bell: 12, bellWarn: 3, bellR: 92, bellHeal: .06, bellT: 6, bellK: 1.2, lit: 38, litKill: .4, litHit: .14, fireR: 190, cold: 6, wallV: 15, wallKill: 150, wallHit: 70, wallGap: 672, bonus: .6, xpK: .92, goldK: .82, lv: 34 };
/* ───────── 저장 · 여는 순서 ───────── */
function cleanMem(o) { const r = {}; if (o && typeof o === 'object') for (const m of MEM) { if (!RANKS_Q.includes(o[m.id])) break; r[m.id] = o[m.id]; } return r; }   // 앞의 기억이 없으면 뒤도 없어요
const memN = sl => MEM.filter(m => sl.mem && sl.mem[m.id]).length;
const memOpen = sl => !!sl && spireDone(sl) && sl.sto.includes('home');
const memCan = (sl, i) => memOpen(sl) && (i === 0 || !!sl.mem[MEM[i - 1].id]);
const memVoid = sl => memOpen(sl) && memN(sl) >= 3 && sl.sto.includes('leave');
/* ───────── 한 판 시작 ───────── */
// 보상이 없는 곳: 수련장 · 전직 시험 (탑 · 기억 · 공허는 보상이 있어요)
const REAL_RUN = ['tower', 'memory', 'void'], realRun = () => !DUNGEON.special || REAL_RUN.includes(DUNGEON.special);   // 보상이 있는 판
const noReward = () => !realRun();
const avgOf = (D, f) => { const L = D.rooms.filter(r => !r.boss).flatMap(r => r.foes.map(q => f(ETYPES[q[0]]))); return L.reduce((a, b) => a + b, 0) / L.length; };
const goldMid = e => (e.gold[0] + e.gold[1]) / 2;
function memDiff(m, boss) {   // 골드는 첨탑 몬스터와 비슷한 값이 되게
  const D = DUNGEONS.find(q => q.id === m.id), S = DUNGEONS.find(q => q.id === 'spire'), g = boss ? goldMid(ETYPES[S.boss]) / goldMid(ETYPES[D.boss]) : avgOf(S, goldMid) / avgOf(D, goldMid);
  return { ...DIFFS[0], hp: boss ? m.bhp : m.hp, dmg: boss ? m.bdmg : m.dmg, gold: g * MR.goldK };
}
// 한 판 경험치 · 골드가 첨탑 보통의 60%쯤 되게 (방이 적어서 몬스터 한 마리 값은 첨탑보다 조금만 낮아요)
const memXp = e => { const D = DUNGEONS.find(q => q.id === G.mem.id), S = DUNGEONS.find(q => q.id === 'spire'), hp = q => q.hp; return (isBoss(e) ? ETYPES[S.boss].hp / ETYPES[D.boss].hp : avgOf(S, hp) / avgOf(D, hp)) * MR.xpK; };
function startMemory(id) {
  const m = memOf(id), D = DUNGEONS.find(q => q.id === id), first = !slot().mem[id];
  const mobs = shuffle(D.rooms.filter(r => !r.boss).slice(1)).slice(0, 2), boss = D.rooms.find(r => r.boss);
  const rooms = [...mobs, boss].map((r, i) => ({ ...r, gx: i, gy: 0, dark: 0 }));
  if (first) rooms.push({ id: 'quiet', gx: 3, gy: 0, w: 1500, foes: [], quiet: true });
  newGame({ ...D, special: 'memory', name: m.n, gold: DUNGEONS.find(q => q.id === 'spire').gold, glv: null, rooms, mem: { id, M: m, first } });
}
function memBegin() {   // newGame이 첫 방을 만들기 전에
  if (DUNGEON.special === 'memory') G.mem = { ...DUNGEON.mem, hits: 0 };
}
function memBanner() { const M = G.mem.M; G.bannerText = M.n; G.waveBanner = 2; G.tipQ = [`${M.rule} — ${M.d}`]; }
function memRoom(r) {   // enterRoom 맨 앞
  if (!G.mem) return; const Q = G.mem; DIFF = memDiff(Q.M, !!r.boss);
  Object.assign(Q, { bell: { t: 5, x: 0, y: 0, on: false }, lit: 1, cold: 0, wall: 0, hits: 0, hurtT: 0 }); if (G.p) G.p.bellT = 0;
  Q.fires = r.quiet ? [] : Q.id === 'ice' && !r.boss ? [r.w * .3, r.w * .72] : Q.id === 'ice' ? [r.w * .25, r.w * .75] : [];
  if (r.quiet) { r.cleared = true; memQuietStart(r); }
}
/* ───────── 규칙 다섯 (방을 비우면 바로 풀려요) ───────── */
const memOn = id => !!(G && G.mem && G.mem.id === id && !G.room.cleared && G.mode === 'play' && G.enemies.some(e => !e.dead));
const MEM_CALM = ['idle', 'enter', 'walk', 'hurt', 'air', 'down', 'getup', 'rec'];
function memUpdate(dt) {
  const Q = G.mem; if (!Q) return; const p = G.p;
  p.bellT = Math.max(0, (p.bellT || 0) - dt);
  if (memOn('forest')) for (const e of G.enemies) {
    if (e.dead) continue; const seen = e.hp !== e.memHp || !MEM_CALM.includes(e.state); e.memHp = e.hp;
    e.memT = seen ? 0 : (e.memT || 0) + dt; const want = e.memT > MR.fade ? 0 : 1; e.memA = clamp((e.memA ?? 1) + (want ? 5 : -1.6) * dt, 0, 1);
  }
  if (memOn('mine')) {
    const b = Q.bell; b.t -= dt;
    if (!b.on && b.t <= MR.bellWarn) { b.on = true; const s = p.x < RW / 2 ? 1 : -1; b.x = clamp(p.x + s * rand(150, 300), 120, RW - 120); b.y = rand(CFG.floorTop + 30, CFG.floorBot - 20); sfx('gate'); }
    if (b.t <= 0) {
      if (p.state !== 'dead' && ((p.x - b.x) / MR.bellR) ** 2 + ((p.y - b.y) / (MR.bellR * .42)) ** 2 < 1) {
        const h = Math.round(CFG.player.hp * MR.bellHeal); p.hp = Math.min(CFG.player.hp, p.hp + h); p.bellT = MR.bellT; G.nums.push({ wx: p.x, wy: p.y - 112, v: `약속! +${h}`, t: 0, c: '#ffe27a' }); sfx('potion');
      } else sfx('coin');
      sparks(b.x, b.y - 10, 1, true, '#ffe9a0'); b.t = MR.bell; b.on = false;
    }
  }
  if (memOn('fort')) Q.lit = Math.max(0, Q.lit - dt / MR.lit);
  if (memOn('ice')) {
    const near = Q.fires.some(x => Math.abs(p.x - x) < MR.fireR);
    Q.cold = clamp(Q.cold + (near ? -5 : 1) * dt, 0, MR.cold);
    if (near) p.chillT = 0; else if (Q.cold >= MR.cold && !(p.chillT > .3) && p.state !== 'dead') chillP(1);
  }
  if (memOn('lava')) {
    const max = Math.max(0, (RW - MR.wallGap) / 2); Q.wall = Math.min(max, Q.wall + MR.wallV * dt); Q.hurtT = Math.max(0, Q.hurtT - dt);
    const a = Q.wall + 30, b = RW - Q.wall - 30;
    if (Q.wall > 1 && (p.x < a || p.x > b) && p.state !== 'dead') {
      p.x = clamp(p.x, a, b); if (Q.hurtT <= 0) { Q.hurtT = 1; const d = Math.max(1, Math.round(CFG.player.hp * .02)); p.hp = Math.max(1, p.hp - d); G.nums.push({ wx: p.x, wy: p.y - 90, v: d, t: 0, c: '#c8a8ff', small: true }); }
    }
    for (const e of G.enemies) if (!e.dead) e.x = clamp(e.x, a, b);
  }
}
function memPush(kill) {
  const Q = G.mem;
  if (Q.id === 'fort') Q.lit = Math.min(1, Q.lit + (kill ? MR.litKill : MR.litHit));
  if (Q.id === 'lava') Q.wall = Math.max(0, Q.wall - (kill ? MR.wallKill : MR.wallHit));
}
function memHit(e, dmg) {   // hitEnemy: 종의 힘 · 보스 8번마다 규칙 밀어내기
  const Q = G && G.mem; if (!Q) return dmg;
  if (isBoss(e) && ++Q.hits % 8 === 0) memPush(false);
  return G.p.bellT > 0 ? dmg * MR.bellK : dmg;
}
function memKill(e) {
  if (!G.mem) return; if (!isBoss(e)) { memPush(true); return; }
  for (const o of G.enemies) if (o !== e && !o.dead) Object.assign(o, { dead: true, deadT: .5, state: 'dying', z: 0, vz: 0, vx: 0 });   // 부하 · 남은 공격은 그림자와 함께 사라져요
  G.zones = []; G.projs = G.projs.filter(q => q.own === 'p'); G.tide = null; G.whirl = null;
}
/* ───────── 그림자 뒤: 보상 저장 → 고요한 기억 ───────── */
// finish()가 던전 기록 대신 불러요
function memFinish(rank) {
  const sl = slot(), Q = G.mem, old = sl.mem[Q.id] || '';
  if (RANKS.indexOf(rank) > RANKS.indexOf(old)) { sl.mem[Q.id] = rank; if (old) G.result.newBest = true; }
  if (!Q.first) return;
  G.result.mem = memN(sl);
  const g = makeGear(MR.lv, 3, CH.id); if (bagPut(g)) { G.result.memGear = gnm(g); } else { SAVE.daily.gifts.push('mem'); G.result.memGear = '가방이 가득 차서 맡아 뒀어요 (마을에서 자리를 비우면 받아요)'; }
}
// 첫 판이면 클리어 화면을 미루고 문을 열어요. true = 미뤘어요
function memHold() {
  const Q = G && G.mem; if (!Q || !Q.first || Q.held) return false;
  Q.held = true; G.mode = 'play'; G.p.burnT = 0; G.msg = '문 너머에서 누군가의 목소리가 들려요'; G.msgT = 4; sfx('gate'); return true;
}
const memQuiet = () => !!(G && G.mem && G.room && G.room.quiet && G.mode === 'play' && scene === 'game');
const MEM_FRIEND = ['h', 'aren', 'mujin', 'serin', 'spirit', 'n'];
function memQuietStart(r) {
  const L = storyLines(slot(), 'mem_' + G.mem.id), k = L.findIndex(q => MEM_FRIEND.includes(q.who)), walk = L.slice(0, k), n = walk.length;
  G.mem.spots = [...walk.map((q, i) => ({ ...q, x: 380 + (i + .5) * 800 / n, y: 352 })), { x: 1290, y: 372, end: true }]; G.mem.at = -1; G.mem.rest = L.slice(k);
  G.sum = []; G.traps = []; G.combo = 0;
}
const MEM_KEYS = ['atk', 'jump', 'dodge', 'A', 'S', 'D', 'F', 'awk', 'Q', 'W', 'restart', 'start'];
function memStep() {   // step 맨 앞: 고요한 기억에서는 걷기만
  if (!memQuiet()) return;
  for (const k of MEM_KEYS) { pressed.delete(k); keys.delete(k); }
  const p = G.p, Q = G.mem; p.bufAtk = p.bufJump = p.bufDodge = 0; p.bufSk = null;
  if (G.trans) return;
  const s = Q.spots[Q.at + 1]; if (!s || p.x < s.x - 95) return;
  Q.at++; G.msgT = 0; sparks(s.x, s.y - 30, 1, false, '#fff0c0'); sfx('flash');
  if (s.end) { p.state = 'idle'; p.vx = p.vy = 0; if (!talkStart(Q.rest, memEnd)) memEnd(); }
}
function memSkip() { if (!memQuiet()) return; TALK = null; memEnd(); }
function memEnd() {
  if (!G || !G.mem || G.mode !== 'play') return; storySeen(slot(), 'mem_' + G.mem.id);
  G.mode = 'clear'; G.endT = 0; const p = G.p; p.state = 'victory'; p.st = 0; p.move = null; p.vx = p.vy = 0; sfx('clear'); voice('win');
}
const memSafe = () => !!(G && (G.mem && G.mem.held || G.void && G.void.fin));   // 그림자가 쓰러진 뒤로는 다치지 않아요
/* ───────── 마을: 못 본 장면 · 새벽 · 두칠 · 스승의 기록 ───────── */
function memTown() {   // storyTown 다음. 장면을 띄우면 true
  const sl = slot(); if (!sl || TALK || !sl.mem) return false;
  const m = MEM.find(q => sl.mem[q.id] && !sl.sto.includes('mem_' + q.id));
  if (m) { const k = 'mem_' + m.id; TOWN.open = false; storySeen(sl, k); return talkStart(storyLines(sl, k), () => { TOWN.open = !OPT.walk; memTown(); }, sl); }
  if (sl.mem.fort && !sl.sto.includes('leave')) { leaveScene(sl); return true; }
  return false;
}
function memScene(sl, key, cast, done) { VT.bub = null; VT.goal = null; VT.near = null; if (cast) VT.cast = cast; storySeen(sl, key); return talkStart(storyLines(sl, key), () => { VT.cast = null; if (done) done(); }, sl); }
function leaveScene(sl) {   // 새벽, 던전 문 앞
  const P = { mujin: 2350, aren: 2180, serin: 2110 }, o = ORDER.filter(c => c !== sl.cls); TOWN.open = false; VT.dawn = true;
  vPlace('street', P[sl.cls], 366, sl.cls === 'mujin' ? -1 : 1);
  memScene(sl, 'leave', [{ who: 'hanseol', x: 2262, y: 352, face: 1 }, { who: 'bau', x: 2470, y: 356, face: -1 }, ...o.map(c => ({ who: c, x: P[c], y: 366, face: c === 'mujin' ? -1 : 1 }))],
    () => { VT.dawn = false; TOWN.open = !OPT.walk; townSay('공허의 틈이 열렸어요 — 남은 기억도 찾아볼까요?', '#c8a8ff'); });
}
function memTownHook() {   // townInput: 대장간(forget) · 촌장 집(record)에 처음 들어갔을 때
  const sl = slot(); if (!sl || !sl.mem || TALK || VT.fade || TOWN.ham || TOWN.gres) return false;
  const seen = k => sl.sto.includes(k), at = r => !TOWN.open && VT.at === r;
  if (sl.mem.forest && !seen('forget') && (at('forge') || (TOWN.open && TOWN.tab === 0))) {
    if (at('forge')) vPlace('forge', 350, 354, 1);
    return memScene(sl, 'forget', at('forge') ? [{ who: 'duchil', x: 440, y: 350, face: -1 }, { who: 'kong', x: 275, y: 356, face: 1 }] : null);
  }
  if (sl.mem.lava && !seen('record') && (at('chief') || !OPT.walk)) {
    const walk = at('chief'); if (walk) vPlace('chief', 520, 356, -1); const o = ORDER.filter(c => c !== sl.cls);
    return memScene(sl, 'record', walk ? [{ who: 'euncho', x: 440, y: 350, face: 1 }, { who: o[0], x: 610, y: 354, face: -1 }, { who: o[1], x: 690, y: 357, face: -1 }] : null);
  }
  return false;
}
/* ───────── 고르는 창 (던전 탭 「기억의 균열」) ───────── */
const MA = { x: W / 2 - 240, y: 92, w: 480, h: 350, r: 44, top: 78 };
const memRow = i => ({ x: MA.x + 18, y: MA.y + MA.top + i * (MA.r + 4), w: MA.w - 36, h: MA.r });
function memAskGo(i) {
  const s = slot(); if (!memCan(s, i)) { townSay('앞의 기억을 먼저 찾아야 해요', '#ff8a7a'); sfx('deny'); return; }
  TOWN.memAsk = null; sfx('door'); startMemory(MEM[i].id);
}
function memAskOpen() { const n = memN(slot()); TOWN.memAsk = { i: Math.min(n, MEM.length - 1) }; sfx('coin'); }
function memAskInput() {
  const A = TOWN.memAsk;
  if (pressed.has('up')) { A.i = (A.i + 4) % 5; sfx('coin'); } if (pressed.has('down')) { A.i = (A.i + 1) % 5; sfx('coin'); }
  if (pressed.has('atk') || pressed.has('start')) memAskGo(A.i); else if (pressed.has('jump') || pressed.has('pause') || pressed.has('char')) TOWN.memAsk = null;
}
function memAskClick(lx, ly) {
  for (let i = 0; i < 5; i++) if (vHit(memRow(i), lx, ly)) { if (TOWN.memAsk.i === i) memAskGo(i); else { TOWN.memAsk.i = i; sfx('coin'); } return; }
  if (!vHit(MA, lx, ly) || ly > MA.y + MA.h - 34) TOWN.memAsk = null;
}
function drawMemAsk() {
  const s = slot(); ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, W, H);
  rr(MA.x, MA.y, MA.w, MA.h, 14, 'rgba(14,10,26,.98)'); ctx.strokeStyle = '#b48aff'; ctx.lineWidth = 2; ctx.strokeRect(MA.x + 1, MA.y + 1, MA.w - 2, MA.h - 2);
  ctx.textAlign = 'center'; bigText('기억의 균열', W / 2, MA.y + 40, 25, '#e8d8ff', '#2a1440'); ctx.font = `12px ${FONT}`; ctx.fillStyle = '#a99fc0'; ctx.fillText(`권장 Lv${MR.lv} · 무기 강화 +15 · 처음 찾으면 전설 장비 1개`, W / 2, MA.y + 62);
  MEM.forEach((m, i) => {
    const b = memRow(i), on = TOWN.memAsk.i === i, ok = memCan(s, i), got = s.mem[m.id];
    rr(b.x, b.y, b.w, b.h, 8, on ? 'rgba(66,46,104,.98)' : 'rgba(26,20,42,.95)'); if (on) { ctx.strokeStyle = '#d8c0ff'; ctx.lineWidth = 2; ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2); }
    ctx.textAlign = 'left'; ctx.font = `bold 17px ${FONT}`; ctx.fillStyle = got ? '#ffe27a' : ok ? '#b48aff' : '#5f5a6e'; ctx.fillText(got ? '◆' : ok ? '◇' : '·', b.x + 14, b.y + 28);
    ctx.fillStyle = ok ? '#f4ecff' : '#6f6a80'; ctx.fillText(ok ? m.n : '???', b.x + 40, b.y + 28);
    ctx.textAlign = 'right'; ctx.fillStyle = ok ? '#c9bce0' : '#6f6a80'; fitText(ok ? (got ? `찾았어요 · 최고 ${got}` : `${m.rule} — ${m.d}`) : '앞의 기억을 먼저 찾아요', b.x + b.w - 12, b.y + 27, b.w - 170, 13, 10);
  });
  ctx.textAlign = 'left'; ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = '#ffe27a'; ctx.fillText(`기억 조각 ${memN(s)} / 5`, MA.x + 22, MA.y + MA.h - 14); ctx.textAlign = 'right'; ctx.font = `12px ${FONT}`; ctx.fillStyle = '#9fb3aa'; ctx.fillText('↑↓ 고르기 · Enter 들어가기 · X 닫기', MA.x + MA.w - 22, MA.y + MA.h - 14);
}
/* ───────── 그리기 ───────── */
// 몬스터를 어두운 그림자 색으로 (그림마다 한 번 만들어 둬요)
const MSH = {}; let MEM_IM = null;
function memShade(id) {
  if (!G.mem || !imgReady(id)) return null; if (MSH[id]) return MSH[id];
  const im = IMGS[id], c = document.createElement('canvas'); c.width = im.naturalWidth || im.width; c.height = im.naturalHeight || im.height; const g = c.getContext('2d');
  g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(38,24,66,.74)'; g.fillRect(0, 0, c.width, c.height); return MSH[id] = c;
}
const memAlpha = e => G.mem && G.mem.id === 'forest' && !e.dead && !G.room.cleared ? (isBoss(e) ? .22 : .07) + (1 - (isBoss(e) ? .22 : .07)) * (e.memA ?? 1) : 1;
function memTint() {   // 배경 바로 위: 빛바랜 색
  const q = G.room && G.room.quiet; ctx.save(); ctx.globalCompositeOperation = 'color'; ctx.fillStyle = q ? 'rgba(150,140,170,.92)' : 'rgba(120,104,150,.8)'; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = q ? 'rgba(226,216,240,.16)' : 'rgba(34,24,54,.3)'; ctx.fillRect(0, 0, W, H); ctx.restore();
}
// 바닥 위 · 캐릭터 아래 (drawWorld)
function memWorld(cam, t) {
  const Q = G.mem; if (!Q) return;
  if (memOn('mine') && Q.bell.on) {
    const b = Q.bell, x = b.x - cam, k = 1 - b.t / MR.bellWarn; ctx.save(); ctx.fillStyle = `rgba(255,226,122,${.12 + .14 * k})`; ctx.strokeStyle = '#ffe9a0'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, b.y, MR.bellR, MR.bellR * .42, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(x, b.y, MR.bellR * k, MR.bellR * .42 * k, 0, 0, 7); ctx.stroke(); ctx.restore();
    memBell(x, b.y - 150, t, k);
  }
  for (const fx of Q.fires || []) if (!Q.gone) memFire(fx - cam, CFG.floorTop + 14, t);
  if (Q.id === 'lava' && Q.wall > 1 && memOn('lava')) for (const s of [0, 1]) {
    const x = s ? RW - Q.wall - cam : Q.wall - cam, x0 = s ? x : -40, w = s ? W + 40 - x : x + 40; if (w <= 0) continue;
    ctx.fillStyle = 'rgba(8,4,14,.94)'; ctx.fillRect(x0, 0, w, H); const g = ctx.createLinearGradient(x, 0, x + (s ? -46 : 46), 0); g.addColorStop(0, 'rgba(150,90,230,.55)'); g.addColorStop(1, 'rgba(150,90,230,0)'); ctx.fillStyle = g; ctx.fillRect(s ? x - 46 : x, 0, 46, H);
    ctx.fillStyle = '#b48aff'; ctx.fillRect(x - 2, 0, 3, H); for (let i = 0; i < 6; i++) { const y = 40 + i * 84 + Math.sin(t * 2 + i) * 6; rr(x + (s ? 8 : -26), y, 18, 40, 4, 'rgba(70,46,104,.6)'); }
  }
  if (G.room.quiet) memScenery(cam, t);
}
function memFire(x, y, t) {
  if (x < -200 || x > W + 200) return; vGlow(x, y - 16, 150 + Math.sin(t * 9) * 8, .34); for (const s of [-1, 1]) { ctx.save(); ctx.translate(x, y); ctx.rotate(s * .35); rr(-22, -6, 44, 9, 3, '#4a2e1c'); ctx.restore(); }
  for (const [w, h, c] of [[15, 40, '#ff7a2a'], [10, 28, '#ffb84a'], [5, 16, '#fff0b0']]) { const f = 1 + .14 * Math.sin(t * 13 + w); poly(c, [[x - w, y - 4], [x - w * .5, y - h * .5 * f], [x + Math.sin(t * 7) * 3, y - h * f], [x + w * .6, y - h * .45 * f], [x + w, y - 4]]); }
}
function memBell(x, y, t, k) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 16) * .22 * k); vGlow(0, 16, 50, .35, '255,226,122'); poly('#c9973a', [[-7, 0], [7, 0], [13, 22], [18, 30], [-18, 30], [-13, 22]]); poly('#f4d27a', [[-4, 2], [1, 2], [-3, 26], [-10, 26]]); circ(0, 33, 4, '#7a5418'); rr(-3, -8, 6, 8, 2, '#7a5418'); ctx.restore();
}
// 사람 모습 (그림이 오기 전: 빛나는 그림자). kind child · youth · light · man · granny
const MEM_COL = { child: '#ffe9b8', youth: '#ffe0a8', light: '#f4ecff', man: '#c9bfe0', granny: '#d8c8b8', master: '#d8c8a8' };
function memFig(kind, x, y, face, t, a = 1) {
  const k = kind === 'child' ? .66 : kind === 'granny' ? .84 : 1, c = MEM_COL[kind], b = Math.sin(t * 2.2 + x * .01) * 1.2; ctx.save(); ctx.globalAlpha = a; vGlow(x, y - 44 * k, 74 * k, kind === 'man' ? .12 : .32, kind === 'light' ? '216,192,255' : '255,232,176');
  ctx.translate(x, y); ctx.scale(face * k, k); ctx.globalAlpha = a * (kind === 'man' ? .5 : .88);
  rr(-9, -30, 7, 30, 3, c); rr(3, -30, 7, 30, 3, c); poly(c, [[-12, -62 + b], [12, -62 + b], [15, -22], [-15, -22]]); ctx.save(); ctx.translate(12, -58 + b); ctx.rotate(-.35 + Math.sin(t * 3) * .12); rr(-3, 0, 6, 28, 3, c); ctx.restore(); circ(0, -74 + b, 12, c);
  if (kind === 'granny') { circ(-9, -82 + b, 6, c); rr(20, -48, 3, 48, 1, c); } else if (kind === 'master') { poly(c, [[-13, -78 + b], [-6, -90 + b], [8, -88 + b], [13, -76 + b]]); circ(-10, -90 + b, 5, c); ctx.save(); ctx.translate(-10, -30); ctx.rotate(.5); rr(-2, -6, 5, 44, 2, '#6a4a2a'); ctx.restore(); } else if (kind !== 'man') poly(c, [[-13, -76 + b], [-8, -90 + b], [2, -88 + b], [12, -84 + b], [12, -76 + b]]);
  if (kind === 'light') { poly('rgba(180,140,255,.7)', [[-13, -62 + b], [-24, -14 + b * 2], [-10, -24]]); } ctx.restore();
}
function memTree(x, y, t) {
  vGlow(x, y - 90, 130, .2, '255,240,190'); poly('#5a4660', [[x - 10, y], [x - 6, y - 70], [x + 6, y - 70], [x + 12, y]]); for (const [dx, dy, r] of [[0, -110, 42], [-32, -88, 28], [32, -90, 28]]) circ(x + dx, y + dy + Math.sin(t + dx) * 1.5, r, '#8f86a8'); circ(x - 10, y - 118, 22, '#a89fc0');
  for (let i = 0; i < 4; i++) rr(x - 5, y - 52 + i * 8, i === 3 ? 6 : 9, 2, 1, i === 3 ? '#ffe9a0' : '#d8cfe8');
}
function memDoor(x, y, t, hand) {
  vGlow(x, y - 90, 170, .26, '150,100,240'); rr(x - 62, y - 190, 124, 190, 10, '#2a2038'); rr(x - 52, y - 180, 104, 180, 6, '#120c1e'); for (const s of [-1, 1]) { rr(x + (s < 0 ? -48 : 3), y - 176, 45, 174, 3, '#4a3c60'); rr(x + (s < 0 ? -44 : 7), y - 168, 37, 70, 3, '#5c4c76'); rr(x + (s < 0 ? -44 : 7), y - 90, 37, 78, 3, '#5c4c76'); }
  ctx.fillStyle = `rgba(196,160,255,${.55 + .25 * Math.sin(t * 2)})`; ctx.fillRect(x - 2, y - 176, 4, 174); if (hand) { rr(x - 3, y - 96, 18, 7, 3, '#e8d0b8'); for (let i = 0; i < 4; i++) rr(x + 10, y - 98 + i * 5, 11, 4, 2, '#e8d0b8'); rr(x - 3, y - 70, 6, 44, 2, '#3a2a4a'); rr(x - 2, y - 64, 4, 8, 1, '#c9a0e8'); }
}
function memScenery(cam, t) {   // 고요한 기억의 장면: 걸을수록 보이는 것이 달라져요
  const Q = G.mem, X = x => x - cam, y = CFG.floorTop + 14, id = Q.id, F = (kind, x, yy, f, i) => memFig(kind, X(x), yy, f, t + i * .7);
  if (id === 'forest') memTree(X(790), y, t); else memDoor(X(1310), y, t, id === 'fort');
  if (id === 'mine') for (let i = 0; i < 6; i++) F('man', 760 + (i % 3) * 62 + (i > 2 ? 30 : 0), y + (i > 2 ? 26 : 6), -1, i);
  if (id === 'fort') { for (let i = 0; i < 10; i++) F('man', 170 + (i % 5) * 58 + (i > 4 ? 28 : 0), y + (i > 4 ? 26 : 6), 1, i); for (let i = 0; i < 5; i++) F('man', 680 + i * 56, y + 10, 1, i); F('man', 1090, y + 10, 1, 0); }
  if (id === 'ice' || id === 'fort') for (let i = 0; i < 70; i++) { const sx = (hash(i) * 1200 - cam * .3 + Math.sin(t + i) * 14) % W; if (id === 'fort' && sx + cam < 1010) continue; ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(sx < 0 ? sx + W : sx, (hash(i + 90) * H + t * 34) % H, 2.5, 2.5); }
  Q.spots.forEach((s, i) => {
    const on = i <= Q.at, next = i === Q.at + 1, x = X(s.x); if (next || on) vGlow(x, s.y, next ? 58 + Math.sin(t * 4) * 6 : 34, next ? .5 : .2, s.end ? '200,160,255' : '255,232,170'); ell(x, s.y, 26, 8, `rgba(255,240,200,${next ? .7 : .22})`);
    if (on && s.who) { const a = i === Q.at ? 1 : .35, S = SPK[s.who]; memFig(S.sil, x + 46, s.y - 12, -1, t, a); }
  });
}
const memRad = () => 150 + 400 * G.mem.lit;
function memDark(cam, dt) {   // 성채: 내 둘레만 보여요. 적의 눈 · 공격 예고는 어둠 위에 다시
  const on = memOn('fort'); G.dark = clamp((G.dark || 0) + (on ? 1.5 : -1.5) * dt, 0, .9); if (G.dark < .01) return;
  const p = G.p, x = p.x - cam, y = p.y - p.z - 50, R = memRad(), g = ctx.createRadialGradient(x, y, R * .35, x, y, R); g.addColorStop(0, 'rgba(6,3,14,0)'); g.addColorStop(1, `rgba(6,3,14,${G.dark})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 470);
  if (!on) return;
  for (const z of G.zones) if (!z.done) { ctx.strokeStyle = 'rgba(255,120,90,.85)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(z.x - cam, z.y, z.r, z.r * .45, 0, 0, 7); ctx.stroke(); }
  for (const e of G.enemies) if (e.state === 'leap' && !e.dead) { ctx.strokeStyle = '#ff5a42'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(e.tx - cam, e.ty, 115, 45, 0, 0, 7); ctx.stroke(); }
}
function memEyes(cam, t) {   // 그림자 몬스터의 빛나는 눈
  for (const e of G.enemies) {
    if (e.dead || ['down', 'getup'].includes(e.state)) continue; const id = 'e_' + e.t, S = SHEETS[id]; if (!S || !S.idle) continue;
    const h = S.idle[0][3] / SC, x = e.x - cam + e.face * h * .1, y = e.y - e.z - h * .8, a = memAlpha(e) * (Math.sin(t * 1.3 + e.yOff) > .98 ? 0 : 1); ctx.globalAlpha = a; for (const s of [-1, 1]) { const q = isBoss(e) ? 2 : 1; vGlow(x + s * 4 * q, y, 8 * q, .8, '196,150,255'); rr(x + s * 4 * q - 1.5 * q, y - q, 3 * q, 2 * q, 1, '#f4e8ff'); }
  } ctx.globalAlpha = 1;
}
function memUI(cam, t) {   // drawWorldUI 다음: 눈 · 말풍선 · 규칙 표시
  const Q = G.mem; if (!Q) return; const p = G.p;
  if (!G.room.quiet) memEyes(cam, t);
  if (memOn('ice') && Q.cold > .5) { const x = p.x - cam - 24, y = p.y - p.z - 142, k = Q.cold / MR.cold; rr(x - 1, y - 1, 50, 8, 3, 'rgba(0,0,0,.6)'); rr(x, y, 48 * k, 6, 2, k > .75 ? '#e8f8ff' : '#7fc8ff'); }
  if (p.bellT > 0) { ctx.save(); ctx.globalAlpha = Math.min(1, p.bellT); ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(p.x - cam, p.y, 34, 10, 0, 0, 7); ctx.stroke(); ctx.restore(); }
  if (!memQuiet() || TALK) return;
  const s = Q.spots[Q.at];
  if (s && s.who) { const S = SPK[s.who], x = clamp(s.x + 46 - cam, 40, W - 40), y = s.y - (S.sil === 'child' ? 78 : 110); vBubble(x, y, s.text); ctx.textAlign = 'center'; ctx.font = `bold 13px ${FONT}`; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.strokeText(S.n, x, y - 42); ctx.fillStyle = S.col; ctx.fillText(S.n, x, y - 42); }
  const n = Q.spots[Q.at + 1]; if (n && n.x - cam > W - 20 && Math.sin(t * 5) > -.4) { ctx.textAlign = 'right'; bigText('▶', W - 14, 330, 26, '#ffe9a0', '#2a1440'); }
  vBtn(MSKIP, '건너뛰기 ▶▶');
}
const MSKIP = { x: W - 146, y: 66, w: 128, h: 34 };
const memMark = () => G.mem ? `   ·   ◈ ${G.room.quiet ? '고요한 기억' : G.mem.M.rule}` : '';   // 왼쪽 위 시간 옆: 지금 규칙
// 대화창 얼굴 (story.js drawSpkFace)
function drawMemFace(S, x, y, s, t) {
  if (S.sil === 'letter') { rr(x + s * .2, y + s * .14, s * .6, s * .74, 4, '#e8dcc0'); for (let i = 0; i < 6; i++) rr(x + s * .28, y + s * (.25 + i * .09), s * (i === 5 ? .24 : .44), 3, 1, '#6a5a48'); circ(x + s * .7, y + s * .78, 8, '#a83a3a'); return; }
  ctx.save(); ctx.translate(x + s / 2, y + s * .46 + 126 * (S.sil === 'child' ? .66 : S.sil === 'granny' ? .84 : 1)); ctx.scale(1.7, 1.7); memFig(S.sil, 0, 0, 1, t); ctx.restore();
}
