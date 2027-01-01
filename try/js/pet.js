// 던전 브레이커 — 꾸미기 3단계: 펫 (자료 · 저장 정리 · 패시브 · 따라다니기 · 그리기)
// 모든 파일은 같은 전역 공간을 써요. (pet_data.js 다음, save.js 앞. 고르는 창은 mirror.js)
/* PETS[id] = { n 이름, a 업적 또는 g 골드 (둘 다 없으면 무료), st 능력치(gear.js gearStats가 한계 전에 더함), txt 패시브 설명 }
   st가 없는 패시브: p_hedgehog · p_rabbit · p_newt · p_turtle (아래 petHurt · petDodge · petHit · petRoom)
   저장: slot.pet = { id 지금 펫, m: { 펫: { n 지은 이름, c 털색 0~5 } } } · SAVE.pets = { 산 것: 1 } (모든 캐릭터가 함께) */
const PM = { rage: 3, rageK: .1, run: 2, runK: .15, burnEvery: 5, burnT: 3, burnU: 1.2, heal: .04 };   // 시작값
const PETS = {
  p_cat: { n: '고양이', st: { gold: 10 }, txt: '골드 획득 +10%' },
  p_squirrel: { n: '다람쥐', a: 'dg_forest', st: { pot: 20 }, txt: '물약 회복 +20%' },
  p_mole: { n: '두더지', a: 'dg_mine', st: { def: 5 }, txt: '받는 피해 -5%' },
  p_hedgehog: { n: '고슴도치', a: 'dg_fort', txt: '맞은 뒤 3초 동안 주는 피해 +10%' },
  p_rabbit: { n: '눈토끼', a: 'dg_ice', txt: '구른 뒤 2초 동안 이동 속도 +15%' },
  p_newt: { n: '불도마뱀', a: 'dg_lava', txt: '5초마다 첫 공격에 화상 (3초)' },
  p_turtle: { n: '아기 거북', a: 'dg_temple', txt: '새 방에 들어가면 HP 4% 회복' },
  p_gryphon: { n: '아기 그리폰', a: 'dg_spire', st: { air: 12 }, txt: '공중에 뜬 적에게 피해 +12%' },
  p_owl: { n: '부엉이', a: 'tw20', st: { cdr: 5 }, txt: '스킬 쿨타임 -5%' },
  p_wolf: { n: '새끼 늑대', a: 'boss50', st: { boss: 8 }, txt: '보스 피해 +8%' },
  p_fox: { n: '그림자 여우', g: 200000, st: { crit: 5 }, txt: '치명타 확률 +5%' },
  p_deer: { n: '별사슴', g: 500000, st: { awk: 15 }, txt: '각성 게이지 +15%' }
};
const PET_COAT = [['원래', '#c9a27a'], ['하양', '#f4f1ea'], ['검정', '#3c3b46'], ['금색', '#f0bd45'], ['분홍', '#f5a3bd'], ['하늘', '#83c4ec']];
const petHas = id => typeof id === 'string' && Object.hasOwn(PETS, id);
const petList = () => Object.keys(PETS).filter(id => PET_SH[id]);   // 그림이 있는 펫만
function cleanPet(o) {
  const r = {}; if (!o || typeof o !== 'object') return r; if (petHas(o.id)) r.id = o.id;
  if (o.m && typeof o.m === 'object') for (const id in PETS) {
    const q = Object.hasOwn(o.m, id) && o.m[id]; if (!q || typeof q !== 'object') continue;
    const n = typeof q.n === 'string' ? cleanName(q.n) : '', c = Number.isInteger(q.c) && q.c > 0 && q.c < PET_COAT.length ? q.c : 0, v = {};
    if (n && n !== PETS[id].n) v.n = n; if (c) v.c = c; if (n && n !== PETS[id].n || c) (r.m = r.m || {})[id] = v;
  }
  return r;
}
function cleanPets(o) { const d = {}; if (o && typeof o === 'object') for (const id in PETS) if (PETS[id].g && o[id]) d[id] = 1; return d; }
const petOwn = id => { const q = PETS[id]; return !id || (!!q && (q.a ? !!SAVE.ach[q.a] : q.g ? !!(SAVE.pets && SAVE.pets[id]) : true)); };
function petBuy(sl, id) {
  const q = PETS[id]; if (!sl || !q || !q.g || petOwn(id) || sl.gold < q.g) return false;
  sl.gold -= q.g; (SAVE.pets = SAVE.pets || {})[id] = 1; writeSave(); return true;
}
// 이 캐릭터가 지금 데리고 다니는 펫 { id, n, c } 또는 null. all: 거울에서 미리 보기
function petOf(sl, all) {
  const o = sl && sl.pet, id = o && o.id; if (!petHas(id) || !PET_SH[id] || !(all || sl.op || petOwn(id))) return null;
  const v = (o.m && o.m[id]) || {}; return { id, n: v.n || PETS[id].n, c: v.c || 0 };
}
// 능력치 패시브: gearStats가 불러요 → { gold: 10 } 같은 것
const petStats = sl => { const q = petOf(sl); return (q && PETS[q.id].st) || {}; };
// 능력치 한계(GCAP)에 이미 닿아 이 펫의 힘이 하나도 안 늘어나는지
const petCapped = (sl, id) => { const st = PETS[id].st; if (!sl || !st) return false; const s = gearStats({ ...sl, pet: null }); return Object.keys(st).every(k => k in GCAP && s[k] >= GCAP[k]); };

/* ───────── 싸움 패시브 (판을 시작할 때의 펫 G.pet만 봐요) ───────── */
const petIs = id => !!(G && G.pet && G.pet.id === id);
function petHurt(p) { if (petIs('p_hedgehog') && p.hp > 0) p.petRage = PM.rage; }
function petDodge(p) { if (petIs('p_rabbit')) p.petRun = PM.run; }
const petSpd = p => p.petRun > 0 ? 1 + PM.runK : 1;
const petDmg = p => p.petRage > 0 ? 1 + PM.rageK : 1;
function petHit(e, m) {   // 불도마뱀: 화상은 겹치지 않고 센 쪽이 남아요
  const p = G.p; if (!petIs('p_newt') || m.tick || e.hp <= 0 || G.playT - (p.petBurn ?? -99) < PM.burnEvery) return;
  p.petBurn = G.playT; const mul = atkMul() * PM.burnU * MY_U / (BURN_TICK.dmg * PM.burnT * 2);
  if (!(e.burnT > 0)) { e.burnTk = .5; e.burnMul = 0; } e.burnT = Math.max(e.burnT || 0, PM.burnT); e.burnMul = Math.max(e.burnMul || 0, mul);
}
function petRoom(p, fresh) {   // 아기 거북: 처음 온 방에서만
  if (!fresh || !petIs('p_turtle') || p.hp <= 0) return;
  const v = Math.min(CFG.player.hp - p.hp, Math.round(CFG.player.hp * PM.heal)); if (v <= 0) return;
  p.hp += v; G.nums.push({ wx: p.x, wy: p.y - 100, v: '+' + v, t: 0, c: '#7dff8a', small: true });
}
function petUpdate(dt) { const p = G.p; if (p.petRage > 0) p.petRage -= dt; if (p.petRun > 0 && p.state !== 'dodge') p.petRun -= dt; }   // 2초는 다 구른 뒤부터
// 지금 힘이 켜졌는지 (화면 왼쪽 아래 펫 얼굴 테두리)
const petHot = () => { const p = G.p, id = G.pet.id; return id === 'p_hedgehog' ? p.petRage > 0 : id === 'p_rabbit' ? p.petRun > 0 : id === 'p_newt' ? G.playT - (p.petBurn ?? -99) >= PM.burnEvery : true; };

/* ───────── 그리기 ───────── */
const PET_IMG = {};
const petImg = id => { let q = PET_IMG[id]; if (!q) { q = PET_IMG[id] = new Image(); q.src = `img/pet_${id.slice(2)}.png`; } return q; };
const petReady = id => { const q = petImg(id); return !!(q.getContext || (q.complete && q.naturalWidth)); };
function petDraw(g, q, row, i, x, y, face, s = 1, alpha = 1) {   // 발이 (x, y)
  if (!q || !petReady(q.id)) return; const S = PET_SH[q.id], c = S[row][i % S[row].length];
  g.save(); g.globalAlpha *= alpha; g.imageSmoothingEnabled = false; g.translate(x, y); g.scale(face < 0 ? -s : s, s);
  g.drawImage(petImg(q.id), c[0], c[1] + q.c * S.ch, c[2], c[3], -c[4], -c[5], c[2], c[3]); g.restore();
}
const petAnim = (id, row, t) => Math.floor(t * { sit: 4, walk: 10, joy: 7, sleep: 1.2 }[row]) % PET_SH[id][row].length;
const petH = id => PET_SH[id].sit[0][3];

/* 따라다니기: 보이는 것일 뿐 판정에는 안 써요. P = { x, y, face, still 주인이 멈춘 시간, joy, rm 방, t } */
const PETF = {};
function petFollow(key, wx, wy, t, o = {}) {
  const gap = o.gap || 58; let P = PETF[key]; const dt = P ? clamp(t - P.t, 0, .1) : 0, w = o.w || 1e9, lim = x => clamp(x, 20, w - 20);
  if (!P || P.rm !== o.rm || Math.abs(P.x - wx) > 420 || t < P.t) P = PETF[key] = { x: lim(wx - (o.face || 1) * gap), y: wy - 4, face: o.face || 1, still: 0, joy: 0, rm: o.rm, ox: wx, oy: wy, t, mv: false };
  P.t = t; const moved = Math.abs(wx - P.ox) + Math.abs(wy - P.oy) > .5; P.ox = wx; P.oy = wy; P.still = moved ? 0 : P.still + dt; P.joy = Math.max(0, P.joy - dt);
  const dx = wx - P.x, far = Math.abs(dx) - gap, dy = wy - 4 - P.y, slack = P.mv ? 2 : 14; let mv = false;
  if (far > slack) { const v = Math.min(far, Math.max(210, far * 5) * dt); P.x = lim(P.x + Math.sign(dx) * v); mv = v > 0; P.face = Math.sign(dx); }
  if (Math.abs(dy) > (P.mv ? 2 : 10)) { P.y += Math.sign(dy) * Math.min(Math.abs(dy), 150 * dt); mv = true; }
  if (o.gap && far < -40 && o.back) { P.x = lim(P.x - Math.sign(dx || o.face) * 130 * dt); mv = true; }   // 싸움이 시작되면 물러나기
  P.mv = mv; if (!mv && P.still > .4 && Math.abs(dx) > 6) P.face = Math.sign(dx); return P;
}
const petRow = (P, nap) => P.joy > 0 ? 'joy' : P.mv ? 'walk' : nap && P.still > 8 ? 'sleep' : 'sit';
function petWorld(q, P, t, cam, alpha, nap) {   // 도트 화면에
  const row = petRow(P, nap), i = row === 'joy' ? petAnim(q.id, row, 1.2 - P.joy) : petAnim(q.id, row, t), x = Math.round((P.x - cam) * SC) + SHX, y = Math.round(P.y * SC) + SHY;
  wctx.save(); wctx.setTransform(1, 0, 0, 1, 0, 0); wctx.fillStyle = `rgba(0,0,0,${.32 * alpha})`; wctx.beginPath(); wctx.ellipse(x, y, 10, 3, 0, 0, 7); wctx.fill();
  petDraw(wctx, q, row, i, x, y, P.face, 1, alpha);
  if (P.joy > 0 && P.love) for (const [dx, d] of [[-7, 0], [6, .3]]) { const k = 1.2 - P.joy - d; if (k > 0 && k < .9) { const hx = x + dx, hy = Math.round(y - petH(q.id) - 2 - k * 12); wctx.globalAlpha = 1 - k * .8; wctx.fillStyle = '#ff7a9a'; for (const r of [[-2, -1, 2, 2], [1, -1, 2, 2], [-2, 0, 5, 1], [-1, 1, 3, 1], [0, 2, 1, 1]]) wctx.fillRect(hx + r[0], hy + r[1], r[2], r[3]); } }
  wctx.restore();
}
function petGame(cam, t) {   // 던전: 적과 주인공보다 먼저 그려요 (render.js)
  if (typeof DEMO !== 'undefined' && DEMO) return;   // 스킬 시범 창에는 안 나와요
  const q = G.pet, p = G.p; if (!q || !petReady(q.id) || G.awk || memQuiet() || p.state === 'dead') return;
  const war = G.enemies.some(e => !e.dead && !ETYPES[e.t].dummy);
  petWorld(q, petFollow('game', p.x, p.y, t, { gap: war ? 104 : 58, back: war, face: p.face, rm: G.room, w: RW }), t, cam, war ? .42 : .9, false);
}
function petJoy(key, love) { const P = PETF[key]; if (P) { P.joy = 1.2; P.love = !!love; } }
// 걷는 마을
const petVil = () => scene === 'town' && !(TALK && VT.cast) ? petOf(slot()) : null;
function petVillage(cam, t) { const q = petVil(); if (q && petReady(q.id)) petWorld(q, petFollow('vil', VT.x, VT.y, t, { face: VT.face, rm: VT.at, w: VIL[VT.at].w }), t, cam, 1, true); }
// 쓰다듬기: 문 · 주민 · 가구가 가까이 없을 때만
const petNear = () => { const q = petVil(), P = PETF.vil; return !!(q && P && P.rm === VT.at && !VT.near && !VT.fade && !VT.ask && !TOWN.open && Math.abs(P.x - VT.x) < 90 && Math.abs(P.y - VT.y) < 50); };
function petPat() { const P = PETF.vil; if (!petNear() || P.joy > 0) return false; petJoy('vil', true); VT.goal = null; if (Math.abs(P.x - VT.x) > 4) { VT.face = Math.sign(P.x - VT.x); P.face = -VT.face; } sfx('coin'); return true; }
function petAt(x, y) { const q = petVil(), P = PETF.vil; return !!(q && P && petNear() && Math.abs(x - P.x) < 28 && y > P.y - petH(q.id) / SC - 12 && y < P.y + 12); }
function petTag(cam) {   // 머리 위 작은 이름
  const q = petVil(), P = PETF.vil; if (!q || !P || P.rm !== VT.at || TALK || VT.fade || TOWN.open || P.joy > 0 || !petReady(q.id)) return;   // 하트가 나오는 동안은 이름을 숨겨요
  const x = P.x - cam, y = P.y - petH(q.id) / SC - 8, near = petNear() && !P.joy && !(VT.bub);
  ctx.save(); ctx.textAlign = 'center'; ctx.font = `bold 11px ${FONT}`; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.fillStyle = '#ffe9c4'; ctx.globalAlpha = vThings().some(o => Math.abs(o.x - P.x) < 70 && o.folk && Math.abs(o.y - FOLK[o.folk].look.h - P.y + petH(q.id) / SC) < 34) ? .35 : 1;
  const s = near && !touchUI() && P.still > 1.2 && P.still < 6 ? `${q.n} · Z 쓰다듬기` : q.n; ctx.strokeText(s, x, y); ctx.fillText(s, x, y); ctx.restore();
}
function petHUD(t) {   // 던전 왼쪽 아래: 지금 켜진 펫
  const q = G.pet; if (!q || !petReady(q.id)) return; const x = 17, y = 487, hot = petHot(), c = PET_SH[q.id].sit[0], s = Math.min(1, 24 / c[3]);
  circ(x, y, 15, hot ? '#ffd98a' : '#4d5a54'); circ(x, y, 13, '#13231e');
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, 13, 0, 7); ctx.clip(); petDraw(ctx, q, 'sit', 0, x, y + 12, 1, s, hot ? 1 : .55); ctx.restore();
}
