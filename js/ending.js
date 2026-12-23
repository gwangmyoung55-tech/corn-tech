// 던전 브레이커 — 두 엔딩: 보통 끝(end_normal) · 진짜 끝(end_true) 장면과 끝 화면. 1장 끝 화면은 story.js에 있어요
// 글은 story.js STORY_ALL의 end_* (['cut', 연출]로 나뉜 묶음마다 무대가 바뀌어요). scene = 'finale'
// 모든 파일은 같은 전역 공간을 써요.
let FIN = null;
// 묶음 순서대로 무대 · 묶음 사이 연출 [이름, 길이(초)]
const FIN_SET = { end_normal: ['king', 'gate'], end_true: ['king', 'child', 'sealed', 'forge', 'gate', 'tree'] };
const FIN_ANIM = { close: 3, shed: 2.8, seal: 4.2, light: 3.4, walk: .7 };
const finTrue = () => FIN && FIN.key === 'end_true';
// 처음(판이 끝난 뒤 · 끄고 다시 온 마을)과 다시 보기(기록)에서 같이 써요
function startFinale(key, replay) {
  const sl = slot(), P = sl && storyParts(sl, key); if (!P) return false; const cuts = STORY_ALL[key].filter(q => q[0] === 'cut').map(q => q[1]), steps = [];
  P.forEach((L, i) => { steps.push({ set: FIN_SET[key][i], lines: L }); if (cuts[i]) steps.push({ set: FIN_SET[key][i], anim: cuts[i] }); }); steps.push({ end: true });
  if (!replay) { storySeen(sl, key); if (key === 'end_true') storySeen(sl, 'end_normal'); }   // 진짜 끝을 보면 다른 끝도 기록에서 볼 수 있어요
  const r = G && G.void && G.result; FIN = { key, steps, i: -1, t: 0, all: 0, sl, replay: !!replay, n: memN(sl), rank: !replay && r ? r.rank : '', gifts: !replay && r && r.gifts || [], back: { at: VT.at, x: VT.x, y: VT.y, face: VT.face } };
  scene = 'finale'; paused = false; TALK = null; TOWN.memAsk = null; finNext(); return true;
}
function finNext() {
  const F = FIN; if (!F) return; F.i = Math.min(F.i + 1, F.steps.length - 1); F.t = 0; F.at = performance.now(); const S = F.steps[F.i]; VT.mood = F.key === 'end_true' ? 10 : 9; finStage(S.set);
  if (S.lines) talkStart(S.lines, finNext, F.sl); else if (S.anim) sfx({ close: 'gate', shed: 'flash', seal: 'charge', light: 'potion', walk: 'door' }[S.anim]); else sfx('clear');
}
// 마을 무대: 사람들 자리
function finStage(set) {
  const F = FIN, H = ORDER; VT.dawn = false;
  if (set === 'gate') F.cast = [{ who: 'bau', x: 2440, y: 354, face: -1 }, ...H.map((c, i) => ({ who: c, x: 2330 - i * 66, y: 366 + (i % 2) * 8, face: 1 }))], F.cam = 1830;
  else if (set === 'tree') F.cast = [{ who: 'kong', x: 1322, y: 336, face: 1 }, ...H.map((c, i) => ({ who: c, x: 1430 + i * 62, y: 352 + (i % 2) * 10, face: -1 })), { who: 'spirit', x: 1392, y: 236 }], F.cam = 880;
  else if (set === 'forge') F.cast = [{ who: 'duchil', x: 440, y: 350, face: 1 }, { who: F.sl.cls, x: 540, y: 354, face: -1 }], F.cam = 0;
  else F.cast = null;
  VT.at = set === 'forge' ? 'forge' : 'street';
}
function finSkip() { const F = FIN; if (!F) return; TALK = null; if (F.i < F.steps.length - 1) { F.i = F.steps.length - 2; finNext(); } }
function finDone() {
  const F = FIN; if (!F) return; FIN = null; TALK = null; VT.mood = 0; VT.cast = null; Object.assign(VT, F.back);
  if (!F.replay) { F.sl.void.end = ''; writeSave(); goTown(); } else { scene = 'town'; TOWN.open = true; }
  TOWN.lockT = .45;
}
function finKey(esc) {
  const F = FIN; if (!F) return; const S = F.steps[F.i];
  if (S.end) { if (F.t < 1.6) { F.t = 1.6; return; } finDone(); } else if (esc) finSkip(); else if (S.anim && F.t > .5) finNext();
}
function finInput(dt) {
  if (!FIN) { goTown(); return; } FIN.t += dt; FIN.all += dt; const S = FIN.steps[FIN.i];
  if (S.anim && FIN.t >= FIN_ANIM[S.anim]) { finNext(); return; }
  if (pressed.has('esc')) finKey(true); else if (pressed.has('start') || pressed.has('atk') || pressed.has('dodge')) finKey(false);
}
function finClick(lx, ly) { if (FIN && FIN.steps[FIN.i].anim && vHit(TSKIP, lx, ly)) finSkip(); else finKey(false); }
// goTown 끝: 아직 못 본 엔딩이 있으면 이어서
function voidTown() { const sl = slot(); if (!sl || TALK || !sl.void || !sl.void.end || scene !== 'town') return false; return startFinale(sl.void.end); }
/* ───────── 그리기: 무대 (도트 화면) ───────── */
const finHero = (c, x, y, f, t, a = 1, row = 'idle') => { if (!imgReady(c)) return; const R = SHEETS[c]; ell(x, y, 22, 5, 'rgba(0,0,0,.35)'); drawHeroSprite(c, c === FIN.sl.cls ? jobRowFor(c, FIN.sl.job, [row, Math.floor(t * 6) % R[row].length]) : [row, Math.floor(t * 6 + x) % R[row].length], x, y, f, a, false); };
function drawFinWorld(t) {
  const F = FIN; if (!F) return; const S = F.steps[F.i]; if (S.end) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); return; }
  if (F.cast) {
    if (S.set === 'forge') drawRoom('forge', t); else drawStreet(t, F.cam);
    F.cast.slice().sort((a, b) => a.y - b.y).forEach(q => { if (ORDER.includes(q.who)) finHero(q.who, q.x - F.cam, q.y, q.face, t); else vCast(q, F.cam, t); }); return;
  }
  // 공허의 문 앞
  const an = S.anim, k = an ? clamp(F.t / FIN_ANIM[an], 0, 1) : 0, y = 372, X = 470, seg = S.set, D = DUNGEONS.find(q => q.id === 'spire');
  ctx.fillStyle = '#0a0812'; ctx.fillRect(0, 0, W, H); if (bgReady(D)) { drawDungeonBG(D, 260, t); voidTint(); }
  const open = seg === 'sealed' ? 0 : an === 'seal' ? .6 * (1 - clamp((k - .15) / .6, 0, 1)) : an === 'close' ? .6 * (1 - clamp((k - .25) / .6, 0, 1)) : .6, mark = seg === 'sealed' ? 3 : an === 'seal' ? clamp((k - .15) * 4.2, 0, 3) : 0; voidDoor(X, 330, t, open, mark);
  const near = an === 'seal' || seg === 'sealed', gone = an === 'light' ? k : 0;
  const inside = F.key === 'end_normal'; if (!inside || open > .08) { ctx.save(); if (inside && an === 'close') ctx.globalAlpha = 1 - clamp((k - .2) / .5, 0, 1); memFig('master', near ? 586 + gone * -60 : inside ? X : 576, near ? y : 336, -1, t, .95 * (1 - gone) * (ctx.globalAlpha)); ctx.restore(); }
  if (seg === 'king') kingFig(680, y + 10, -1, t, { kneel: 1, a: an === 'shed' ? Math.max(0, 1 - k * 1.25) : an === 'close' ? 1 - k : 1 });
  if (an === 'shed') for (let i = 0; i < 44; i++) { const q = (k * 1.6 - hash(i) * .6), px = 680 + (hash(i + 7) - .5) * 110 + q * 40, py = y - 10 - hash(i + 21) * 130 - Math.max(0, q) * 110; if (q > 0 && q < 1) poly(`rgba(20,10,34,${1 - q})`, [[px, py], [px + 13, py - 4], [px + 9, py + 10]]); }
  if (an === 'shed' && k > .4 || seg === 'child' || seg === 'sealed') { const a = an === 'shed' ? clamp((k - .4) / .5, 0, 1) : 1 - gone, hx = seg === 'sealed' ? 640 - gone * 40 : 676; vGlow(hx, y - 40 - gone * 60, 120 + gone * 130, .35 + .3 * gone, '255,232,170'); memFig('child', hx, y - gone * 40, -1, t, a); if (seg !== 'king') drawSpirit(hx - 42, y - 92 - gone * 40 + Math.sin(t * 2) * 5, .8, t); }
  if (gone) for (let i = 0; i < 40; i++) { const q = (k * 1.4 - hash(i) * .5); if (q > 0 && q < 1) circ(550 + hash(i + 3) * 130, y - 20 - q * 260 - hash(i) * 40, 3.5 * (1 - q) + 1, i % 2 ? '#ffe9a0' : '#fff8dc'); }
  ORDER.forEach((c, i) => { const s = an === 'seal' ? clamp(k / .18, 0, 1) : near ? 1 : 0, x = lerp(160 + i * 72, 360 + i * 62, s), walk = an === 'seal' && k < .18; finHero(c, x, y + (i % 2) * 8, 1, walk ? t * 2 : t, 1, walk ? 'run' : 'idle'); if (an === 'seal' && k > .18) vGlow(x + 16, y - 56, 34, .5, ['255,138,58', '90,200,240', '184,240,192'][i]); });
  if (an === 'close' && k > .6) { ctx.fillStyle = `rgba(0,0,0,${(k - .6) / .4})`; ctx.fillRect(0, 0, W, H); }
}
/* ───────── 그리기: 글자 · 끝 화면 ───────── */
const FIN_CAP = { close: '문이 닫혀요…', shed: '검은 옷이 벗겨지고, 작은 아이가 서 있어요', seal: '세 사람이 문에 손을 얹어요', light: '두 사람이 손을 잡고 빛이 되어 사라져요', walk: '' };
function drawFinale(t) {
  const F = FIN; if (!F) return; const S = F.steps[F.i];
  if (S.anim) {
    const k = F.t / FIN_ANIM[S.anim]; if (S.anim === 'walk') { ctx.fillStyle = `rgba(0,0,0,${clamp(k * 2.4, 0, 1)})`; ctx.fillRect(0, 0, W, H); }
    if (FIN_CAP[S.anim]) { ctx.save(); ctx.globalAlpha = clamp(Math.min(k * 6, (1 - k) * 6), 0, 1); ctx.textAlign = 'center'; bigText(FIN_CAP[S.anim], W / 2, 452, 20, '#f4ecff', '#120a1e'); ctx.restore(); } vBtn(TSKIP, '건너뛰기 ▶▶'); return;
  }
  if (!S.end) { const q = (performance.now() - F.at) / 500; if (q < 1 && (!F.steps[F.i - 1] || ['walk', 'light', 'close'].includes(F.steps[F.i - 1].anim))) { ctx.fillStyle = `rgba(0,0,0,${1 - q})`; ctx.fillRect(0, 0, W, H); } return; }
  const T = finTrue(), a = clamp(F.t / 1.4, 0, 1); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center';
  if (T) finSnow(t); else { vGlow(W / 2, 250, 220, .12, '180,150,255'); voidDoor(W / 2, 330, t, .04 + .02 * Math.sin(t), 0); }
  ctx.globalAlpha = a; bigText(T ? '— 진짜 끝 —' : '— 끝 —', W / 2, 410, 38, T ? '#ffe9a0' : '#e6dcf4', '#1a1008');
  ctx.font = `17px ${FONT}`; ctx.fillStyle = '#e8e4f0'; ctx.fillText(T ? '이름을 불러 주는 한, 아무도 혼자가 아니다' : '어딘가에서, 아직 누군가 혼잣말을 하고 있어요', W / 2, 442);
  if (!T) { const n = 5 - F.n; ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#c8a8ff'; ctx.fillText(n > 0 ? `남은 기억 조각 ${n}개` : '기억 조각을 모두 모았어요', W / 2, 468); }
  const nw = [F.rank && `공허의 왕 · 랭크 ${F.rank}`, ...F.gifts].filter(Boolean); if (nw.length) { ctx.fillStyle = '#9fffe0'; fitText(nw.join('   ·   '), W / 2, T ? 470 : 492, 900, 14, 10, true); }
  if (F.t > 1.6 && Math.sin(t * 4) > -.2) { ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = '#ffd24a'; ctx.fillText(F.replay ? 'Enter — 돌아가기' : 'Enter — 마을로', W / 2, 520); } ctx.restore();
}
// 넘김 그림: 해마다 첫눈 오는 날, 문 앞에 모여 두 이름을 부르는 세 사람 (그림이 오기 전 코드 그림)
function finSnow(t) {
  const x0 = 150, y0 = 26, w = W - 300, h = 336; ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.clip();
  const g = ctx.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, '#1c2748'); g.addColorStop(.65, '#5a6a94'); g.addColorStop(1, '#a8b6d0'); ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h);
  for (let i = 0; i < 9; i++) { const x = x0 + i * 90 - 20, k = .6 + hash(i) * .6; poly('rgba(24,34,62,.75)', [[x - 40 * k, 300], [x, 300 - 150 * k], [x + 40 * k, 300]]); }
  ell(W / 2, 350, 520, 66, '#e8eef8'); ell(W / 2 - 90, 362, 420, 52, '#f8fbff'); voidDoor(W / 2 + 60, 316, t, 0, 3); for (const [dx, r] of [[-94, 22], [94, 26], [0, 0]]) if (r) ell(W / 2 + 60 + dx, 318, r + 18, 9, '#ffffff'); ell(W / 2 + 60, 84, 112, 8, '#ffffff');
  for (const [i, c] of [[0, '#ff8ab0'], [1, '#ffd24a'], [2, '#ffffff']]) { const fx = W / 2 + 36 + i * 20; rr(fx, 312, 2, 10, 1, '#4a8a4a'); circ(fx + 1, 310, 4, c); }
  ORDER.forEach((c, i) => { const x = 330 + i * 62, R = SHEETS[c]; ell(x, 344, 24, 5, 'rgba(60,80,120,.35)'); if (imgReady(c)) drawHeroAt(c, c === FIN.sl.cls ? jobRowFor(c, FIN.sl.job, ['idle', Math.floor(t * 5) % R.idle.length]) : ['idle', Math.floor(t * 5 + i * 2) % R.idle.length], x, 344, 1.35, ctx.globalAlpha); });
  for (let i = 0; i < 90; i++) { const sx = x0 + (hash(i) * w + Math.sin(t * .8 + i) * 18 + t * 9) % w, sy = y0 + (hash(i + 90) * h + t * (22 + hash(i + 5) * 26)) % h, s = 2 + hash(i + 11) * 3; ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(sx, sy, s, s); }
  ctx.restore(); ctx.strokeStyle = 'rgba(255,233,160,.6)'; ctx.lineWidth = 2; ctx.strokeRect(x0, y0, w, h);
}
