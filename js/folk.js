// 던전 브레이커 — 마을 주민: 이름 · 맡은 창 · 때마다 하는 말 (글은 docs/superpowers/specs/2026-12-22-story-book.md)
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요. (save.js보다 먼저: 저장 정리에 FOLK_IDS를 써요)
/* ───────── 때(stage): 0 시작 · 1 숲 · 2 광산 · 3 성채 · 4 얼음 · 5 용암(1장 끝) · 6 신전 뒤 — 3장부터(7~)는 다음 묶음 ───────── */
const FOLK_STAGE_DG = ['forest', 'mine', 'fort', 'ice', 'lava', 'temple'];   // i번째를 깨면 때 i+1
const FOLK = {
  duchil: { n: '두칠', job: '대장장이', col: '#ff9a4a',
    look: { h: 100, w: 1.25, skin: '#c98d62', hair: '#4a3a30', top: '#7a4a30', bot: '#3a2e28', apron: '#4a3424', beard: '#4a3a30', bald: true, prop: 'hammer' },
    hi: ['{n}, 왔나.', '화로는 달궈 뒀네, {n}.', '천천히 고르게, {n}.'],
    say: [
      ['{n}, 왔나. 칼은 놀리면 녹슬어.', '장비를 가져오면 두드려 주지. 이름값은 하게 만들어 주겠네.'],
      ['{n}, 고블린 쇠붙이에 그을음이 묻었더군.'],
      ['골렘 조각이 따뜻하군. 식지를 않아.'],
      ['기사단 갑옷이군. 이건 지키는 자의 흠집이야. 뺏는 자가 아니라.'],
      ['이 추위에 화로가 자꾸 꺼지려 해. {n}, 자네는 괜찮나?'],
      ['땅은 조용한데 화로가 얼음장이야.'],
      ['진주에 금이 갔군. 안에서 깨진 거야.'],
    ] },
  bangul: { n: '방울', job: '상인', col: '#7fe08a',
    look: { h: 92, w: 1, skin: '#f0c49a', hair: '#b0562e', top: '#3f8a56', bot: '#2c5a3c', skirt: true, bun: true, apron: '#e8dcc0', prop: 'bag' },
    hi: ['어서 와, {n}!', '{n}! 오늘은 뭐가 필요해?', '구경은 공짜야, {n}.'],
    say: [
      ['어머, {n}! 고블린이 울타리를 넘었대. 물약 챙겨!'],
      ['고블린들이 광산에서 도망쳐 나왔대. 광산에서!'],
      ['성채 기사들이 장작을 잔뜩 산대. 이상하지?'],
      ['기사들이 무서워한 건 네가 아니라더라.'],
      ['거인들이 불 쪽으로 갔대. 추운 애들이 불 쪽으로.'],
      ['바다에서 신전이 솟았대! 그런데 소문을 낸 사람이 아무도 없어.'],
      ['첨탑 이야기는 누구한테 들었어? 나는 안 했는데.'],
    ] },
  hanseol: { n: '한설', job: '교관', col: '#9fd3ff',
    look: { h: 104, w: 1.05, skin: '#e2b48c', hair: '#c9d0d8', top: '#2f4a72', bot: '#22324c', robe: true, tail: true, prop: 'staff' },
    hi: ['왔느냐, {n}.', '숨부터 고르거라, {n}.', '게으름은 몸이 먼저 안다.'],
    say: [
      ['자세가 높다, {n}. 낮춰라.'],
      ['몸이 풀렸군. 이제 시작이다.'],
      ['바위도 말을 한다던가. …허투루 듣지 마라.'],
      ['흑철 기사단… 그들과 싸운 칼잡이를 알지. 아니다, 됐다.'],
      ['네가 듣는 소리, 정말 네 생각이냐?'],
      ['고요한 게 더 수상하다.'],
      ['그 문양… 어디서 봤느냐. 아니, 나중에 말하마.'],
    ] },
  euncho: { n: '은초', job: '촌장', col: '#e0c8ff',
    look: { h: 82, w: 1.05, skin: '#e6bd9a', hair: '#eef0f2', top: '#6a4a86', bot: '#4a3462', robe: true, bun: true, prop: 'cane' },
    hi: ['{n}, 앉아서 쉬었다 가렴.', '옛이야기가 듣고 싶으냐, {n}?', '차가 따뜻하단다.'],
    say: [
      ['{n}, 땅이 우는 소리를 들었니?'],
      ['숲 뿌리가 차갑다더구나. 이상한 일이지.'],
      ['어릴 적 할머니가 \'덮어 둔 불\' 노래를 불러 주셨지.'],
      ['노래 뒷부분이 생각나지 않는구나.'],
      ['"불을 덮은 이는 불이 아니요…" 그다음이 뭐더라.'],
      ['불이 꺼졌다고? …정말 껐니, {n}?'],
      ['물의 무녀님은 우리 할머니의 이름도 아셨단다.'],
    ] },
  bau: { n: '바우', job: '문지기', col: '#ffb05a',
    look: { h: 106, w: 1.2, skin: '#cf9a70', hair: '#5a4636', top: '#5c6470', bot: '#3a3f48', helm: '#8a929c', beard: '#6a5442', prop: 'spear' },
    hi: ['조심히 다녀오게, {n}.', '나는 여기서 세고 있겠네.', '문은 열려 있네, {n}.'],
    say: [
      ['하나가 나간다. 하나가 돌아와야 해, {n}.'],
      ['돌아왔군! 하나 나가고, 하나 돌아왔다.'],
      ['광산 쪽 떨림이 더 커졌네.'],
      ['기사 몇이 마을로 왔어. 떨고 있더군.'],
      ['이번엔 멀리 가는구먼. 꼭 돌아오게.'],
      ['떨림이 멎었는데 왜 잠이 안 오지.'],
      ['요즘 돌아오는 사람 수가 자꾸 헷갈려.'],
    ] },
  kong: { n: '콩이', job: '아이', col: '#ffe07a',
    look: { h: 60, w: 1, skin: '#f4cba4', hair: '#3a2a20', top: '#d8a03a', bot: '#5a6a8a', big: true, prop: 'note' },
    hi: ['{n}! 안녕!', '오늘은 몇 명 만났어요?', '여기 봐요, {n} 이름 있어요!'],
    say: [
      ['이름이 뭐예요? {n}! 적었어요!', '만난 사람 이름은 다 적어요. 그럼 안 잊어버리니까요.'],
      ['고블린 대장도 이름이 있어요?'],
      ['공책 한 권 다 썼어요!'],
      ['저 나무에 이름이 있는데 하나는 안 보여요.'],
      ['{n}, 요즘 혼잣말해요?'],
      ['바람 소리가 꼭 말하는 것 같아요.'],
      ['어제 적은 이름이 흐려졌어요.'],
    ] },
};
const FOLK_IDS = Object.keys(FOLK), FOLK_MAX = 10;
// 저장 slot.vil 정리: 아는 주민의 0~10만 남겨요
function cleanVil(o) {
  const r = {}; if (!o || typeof o !== 'object') return r;
  for (const id of FOLK_IDS) { const v = o[id]; if (Number.isInteger(v) && v >= 0 && v <= FOLK_MAX) r[id] = v; }
  return r;
}
// 지금 때: 가장 멀리 깬 던전으로 정해요 (난이도는 아무거나). 저장하지 않고 그때그때 계산
function folkStage(sl) {
  let s = 0; FOLK_STAGE_DG.forEach((d, i) => { const R = sl.dg && sl.dg[d]; if (R && DIFFS.some(f => R[f.id] && R[f.id].c > 0)) s = i + 1; });
  return s;
}
const folkNew = (sl, id) => { const v = sl.vil && sl.vil[id]; return v === undefined || v < folkStage(sl); };
function folkHeard(sl, id) { (sl.vil || (sl.vil = {}))[id] = folkStage(sl); writeSave(); }
const folkLines = (sl, id) => FOLK[id].say[folkStage(sl)].map(t => ({ who: id, text: storyName(t, sl.name) }));
let folkHiN = 0;
const folkHi = (sl, id) => storyName(FOLK[id].hi[folkHiN++ % FOLK[id].hi.length], sl.name);

/* ───────── 주민 그림 (임시: 코드로 그려요. 그림이 오면 바꿔요) — (x, y) = 발밑, face 1 오른쪽 ───────── */
function drawFolk(id, x, y, face, t, k = 1) {
  const L = FOLK[id].look, H = L.h, w = 15 * L.w, bob = Math.sin(t * 2.4 + H) * 1.2, hr = L.big ? 13 : 11.5, hy = -H + hr + bob, sh = hy + hr + 2;
  const dark = 'rgba(0,0,0,.22)', leg = H * .34;
  ctx.save(); ctx.translate(x, y); ctx.scale(k * face, k);
  if (L.prop === 'spear') { rr(w + 5, -H - 26 + bob, 3, H + 26, 1, '#6a4a30'); poly('#cfd6de', [[w + 2, -H - 24 + bob], [w + 6.5, -H - 44 + bob], [w + 11, -H - 24 + bob]]); }
  if (L.prop === 'staff') rr(w + 4, -H - 4 + bob, 4, H + 4, 2, '#7a5634');
  if (L.tail) poly(L.hair, [[-6, hy - 4], [-18, hy + 10], [-14, hy + 34], [-5, hy + 8]]);
  // 다리 · 신발 (긴 옷 · 치마는 아래까지)
  if (!L.robe && !L.skirt) for (const s of [-1, 1]) { rr(s * w * .45 - 5, -leg, 10, leg - 3, 2, L.bot); rr(s * w * .45 - 6, -6, 13, 6, 2, '#2a1f18'); }
  else { for (const s of [-1, 1]) rr(s * 7 - 5, -6, 12, 6, 2, '#2a1f18'); poly(L.bot, [[-w * .8, -H * .52], [w * .8, -H * .52], [w * 1.25, -4], [-w * 1.25, -4]]); }
  // 몸통 · 앞치마
  poly(L.top, [[-w, sh + 3], [w, sh + 3], [w * (L.robe ? 1.05 : .85), -leg + 2], [-w * (L.robe ? 1.05 : .85), -leg + 2]]);
  poly(dark, [[-w, sh + 3], [-w * .45, sh + 3], [-w * .4, -leg + 2], [-w * (L.robe ? 1.05 : .85), -leg + 2]]);
  if (L.robe) { poly(L.bot, [[-3, sh + 3], [3, sh + 3], [w * .3, -leg], [-w * .1, -leg]]); rr(-w, -H * .45, w * 2, 5, 1, '#d8b86a'); }
  else rr(-w * .88, -leg - 2, w * 1.76, 5, 1, '#2a1f18');
  if (L.apron) rr(-w * .55, sh + 12, w * 1.35, H * .42, 3, L.apron);
  if (L.helm) { rr(-w - 3, sh + 2, 9, 12, 4, L.helm); rr(w - 6, sh + 2, 9, 12, 4, L.helm); }
  // 팔
  const arm = H * .27; rr(-w - 4, sh + 5, 8, arm, 4, L.top); circ(-w, sh + 7 + arm, 4, L.skin);
  rr(w - 4, sh + 5, 8, arm, 4, L.top); circ(w, sh + 7 + arm, 4, L.skin);
  const ax = w, ay = sh + 7 + arm;
  if (L.prop === 'hammer') { rr(ax - 1.5, ay - 4, 4, 24, 1, '#6a4a30'); rr(ax - 9, ay + 16, 20, 11, 2, '#8a929c'); }
  if (L.prop === 'cane') { rr(ax + 1, ay - 8, 3, -ay + 6, 1, '#7a5634'); circ(ax + 2.5, ay - 9, 4, '#d8b86a'); }
  if (L.prop === 'bag') { rr(-w - 12, ay - 14, 18, 20, 5, '#9a6a3a'); rr(-w - 8, ay - 8, 10, 5, 2, '#c99a5a'); }
  if (L.prop === 'note') { rr(ax - 5, ay - 8, 14, 17, 2, '#e8dcc0'); for (let i = 0; i < 3; i++) rr(ax - 3, ay - 5 + i * 4, 9, 1.5, 0, '#8a7a5a'); }
  // 머리
  if (L.bun) circ(-7, hy - hr + 1, 6, L.hair);
  circ(0, hy, hr, L.skin); circ(hr * .72, hy + 2, 2.6, L.skin);
  if (L.beard) poly(L.beard, [[-hr * .8, hy + 2], [hr * .95, hy + 2], [hr * .7, hy + hr + 3], [2, hy + hr + 8], [-hr * .6, hy + hr + 2]]);
  if (L.helm) { ctx.fillStyle = L.helm; ctx.beginPath(); ctx.arc(0, hy - 2, hr + 1.5, Math.PI, 0); ctx.fill(); rr(-hr - 3, hy - 3, hr * 2 + 7, 4, 2, '#6a727c'); }
  else { ctx.fillStyle = L.hair; ctx.beginPath();
    if (L.bald) { ctx.arc(-1, hy - 1, hr + 1, Math.PI * .75, Math.PI * 1.35); ctx.lineTo(-hr * .5, hy); ctx.fill(); rr(-hr, hy - 6, hr * 2.05, 4, 1, '#b0482e'); }
    else { ctx.arc(0, hy - 1, hr + 1.5, Math.PI * .8, Math.PI * 1.93); ctx.lineTo(-hr * .35, hy + 1); ctx.fill(); } }
  const blink = (t * .33 + H * .1) % 1 > .96;
  for (const ex of [1.5, 7.5]) rr(ex - 1, hy - (blink ? 0 : 1.5), 2.6, blink ? 1.2 : 4, 1, '#2a1f18');
  if (L.big) { ctx.fillStyle = 'rgba(255,120,100,.4)'; ctx.fillRect(8, hy + 4, 4, 2.5); }
  ctx.restore();
}
// 대화창 얼굴: 주민 그림을 크게 그려 얼굴만 오려요
function drawFolkFace(id, x, y, s, t) {
  const L = FOLK[id].look, k = s / (L.big ? 44 : 48);
  ctx.save(); ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, s, s, 10); else ctx.rect(x, y, s, s); ctx.clip();
  const g = ctx.createLinearGradient(0, y, 0, y + s); g.addColorStop(0, '#2c3a4a'); g.addColorStop(1, '#4a3a34'); ctx.fillStyle = g; ctx.fillRect(x, y, s, s);
  drawFolk(id, x + s * .47, y + s * .3 + (L.h - 8) * k, 1, t, k); ctx.restore();
}
