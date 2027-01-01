// 던전 브레이커 — 마을 주민: 이름 · 맡은 창 · 때마다 하는 말 (글은 docs/superpowers/specs/2026-12-22-story-book.md)
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요. (save.js보다 먼저: 저장 정리에 FOLK_IDS를 써요)
/* ───────── 때(stage): 0 시작 · 1 숲 · 2 광산 · 3 성채 · 4 얼음 · 5 용암(1장 끝) · 6 신전 뒤 · 7 3장 처음(home을 본 뒤) · 8 무진이 돌아온 뒤 · 9 보통 끝 뒤 · 10 진짜 끝 뒤 ───────── */
const FOLK_STAGE_DG = ['forest', 'mine', 'fort', 'ice', 'lava', 'temple'];   // i번째를 깨면 때 i+1
const FOLK = {
  duchil: { n: '두칠', job: '대장장이', col: '#ff9a4a',
    look: { h: 100 },
    hi: ['{n}, 왔나.', '화로는 달궈 뒀네, {n}.', '천천히 고르게, {n}.'],
    say: [
      ['{n}, 왔나. 칼은 놀리면 녹슬어.', '장비를 가져오면 두드려 주지. 이름값은 하게 만들어 주겠네.'],
      ['{n}, 고블린 쇠붙이에 그을음이 묻었더군.'],
      ['골렘 조각이 따뜻하군. 식지를 않아.'],
      ['기사단 갑옷이군. 이건 지키는 자의 흠집이야. 뺏는 자가 아니라.'],
      ['이 추위에 화로가 자꾸 꺼지려 해. {n}, 자네는 괜찮나?'],
      ['땅은 조용한데 화로가 얼음장이야.'],
      ['진주에 금이 갔군. 안에서 깨진 거야.'],
      ['…자네, 이름이 뭐였더라. 농담일세. 농담이야.'],
      ['{n}. 봐, 오늘은 기억했네. 벽에 써 뒀거든.'],
      ['{n}, 고생했네. 그런데 표정이 왜 그런가.'],
      ['어서 오게, {n}!'],
    ] },
  bangul: { n: '방울', job: '상인', col: '#7fe08a',
    look: { h: 92 },
    hi: ['어서 와, {n}!', '{n}! 오늘은 뭐가 필요해?', '구경은 공짜야, {n}.'],
    say: [
      ['어머, {n}! 고블린이 울타리를 넘었대. 물약 챙겨!'],
      ['고블린들이 광산에서 도망쳐 나왔대. 광산에서!'],
      ['성채 기사들이 장작을 잔뜩 산대. 이상하지?'],
      ['기사들이 무서워한 건 네가 아니라더라.'],
      ['거인들이 불 쪽으로 갔대. 추운 애들이 불 쪽으로.'],
      ['바다에서 신전이 솟았대! 그런데 소문을 낸 사람이 아무도 없어.'],
      ['첨탑 이야기는 누구한테 들었어? 나는 안 했는데.'],
      ['단골 이름을 까먹다니! 나 {n} 알아. 알지?'],
      ['가게 문마다 이름을 써 붙였어. 예쁘지?'],
      ['다들 돌아와서 좋은데… 뭔가 빠진 기분이야.'],
      ['{n}! 오늘은 반값… 은 아니고 웃음은 공짜!'],
    ] },
  hanseol: { n: '한설', job: '교관', col: '#9fd3ff',
    look: { h: 104 },
    hi: ['왔느냐, {n}.', '숨부터 고르거라, {n}.', '게으름은 몸이 먼저 안다.'],
    say: [
      ['자세가 높다, {n}. 낮춰라.'],
      ['몸이 풀렸군. 이제 시작이다.'],
      ['바위도 말을 한다던가. …허투루 듣지 마라.'],
      ['흑철 기사단… 그들과 싸운 칼잡이를 알지. 아니다, 됐다.'],
      ['네가 듣는 소리, 정말 네 생각이냐?'],
      ['고요한 게 더 수상하다.'],
      ['그 문양… 어디서 봤느냐. 아니, 나중에 말하마.'],
      ['셋이 함께 서 봐라. 훨씬 낫군.'],
      ['형제를 만나면… 밥은 먹고 다니냐고 전해라.'],
      ['그 고집쟁이는 아직 안에 있구나.'],
      ['잘 먹었다고 했다고? …그래. 그럼 됐다.'],
    ] },
  euncho: { n: '은초', job: '촌장', col: '#e0c8ff',
    look: { h: 82 },
    hi: ['{n}, 앉아서 쉬었다 가렴.', '옛이야기가 듣고 싶으냐, {n}?', '차가 따뜻하단다.'],
    say: [
      ['{n}, 땅이 우는 소리를 들었니?'],
      ['숲 뿌리가 차갑다더구나. 이상한 일이지.'],
      ['어릴 적 할머니가 \'덮어 둔 불\' 노래를 불러 주셨지.'],
      ['노래 뒷부분이 생각나지 않는구나.'],
      ['"불을 덮은 이는 불이 아니요…" 그다음이 뭐더라.'],
      ['불이 꺼졌다고? …정말 껐니, {n}?'],
      ['물의 무녀님은 우리 할머니의 이름도 아셨단다.'],
      ['우리 마을이 무언가를 아주 오래 잊고 있었구나.'],
      ['남은 조각을 두고 가면 끝이 온전하지 않을 게다.'],
      ['잊은 이름이 하나 남아 있단다.'],
      ['노래 끝을 이제 알겠구나. "이름을 불러 다오."'],
    ] },
  bau: { n: '바우', job: '문지기', col: '#ffb05a',
    look: { h: 106 },
    hi: ['조심히 다녀오게, {n}.', '나는 여기서 세고 있겠네.', '문은 열려 있네, {n}.'],
    say: [
      ['하나가 나간다. 하나가 돌아와야 해, {n}.'],
      ['돌아왔군! 하나 나가고, 하나 돌아왔다.'],
      ['광산 쪽 떨림이 더 커졌네.'],
      ['기사 몇이 마을로 왔어. 떨고 있더군.'],
      ['이번엔 멀리 가는구먼. 꼭 돌아오게.'],
      ['떨림이 멎었는데 왜 잠이 안 오지.'],
      ['요즘 돌아오는 사람 수가 자꾸 헷갈려.'],
      ['셋이 나갔고 셋이 왔다. 이건 안 잊어.'],
      ['다섯을 세어 볼까 하네. 셋하고, 둘.'],
      ['아직 다 안 돌아왔어. 그렇지?'],
      ['다 돌아왔다. 이제 푹 자야겠어.'],
    ] },
  kong: { n: '콩이', job: '아이', col: '#ffe07a',
    look: { h: 62 },
    hi: ['{n}! 안녕!', '오늘은 몇 명 만났어요?', '여기 봐요, {n} 이름 있어요!'],
    say: [
      ['이름이 뭐예요? {n}! 적었어요!', '만난 사람 이름은 다 적어요. 그럼 안 잊어버리니까요.'],
      ['고블린 대장도 이름이 있어요?'],
      ['공책 한 권 다 썼어요!'],
      ['저 나무에 이름이 있는데 하나는 안 보여요.'],
      ['{n}, 요즘 혼잣말해요?'],
      ['바람 소리가 꼭 말하는 것 같아요.'],
      ['어제 적은 이름이 흐려졌어요.'],
      ['제가 다 적을게요. 걱정 마요!'],
      ['세 사람 이름은 제일 크게 적었어요!'],
      ['나무에 빈자리가 아직 있어요.'],
      ['하람 자리에 꽃 놓고 왔어요!'],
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
const spireDone = sl => !!(sl.dg && sl.dg.spire) && DIFFS.some(f => sl.dg.spire[f.id] && sl.dg.spire[f.id].c > 0);
function folkStage(sl) {
  let s = 0; FOLK_STAGE_DG.forEach((d, i) => { const R = sl.dg && sl.dg[d]; if (R && DIFFS.some(f => R[f.id] && R[f.id].c > 0)) s = i + 1; });
  if (spireDone(sl) && sl.sto.includes('home')) s = sl.sto.includes('end_true') ? 10 : sl.sto.includes('end_normal') ? 9 : sl.sto.includes('leave') ? 8 : 7;
  return s;
}
const folkNew = (sl, id) => { const v = sl.vil && sl.vil[id]; return v === undefined || v < folkStage(sl); };
function folkHeard(sl, id) { (sl.vil || (sl.vil = {}))[id] = folkStage(sl); writeSave(); }
// 때에 따른 표정: 얼음 뒤부터 걱정, 3장엔 이름이 자꾸 비어요 (한설 · 콩이는 버텨요)
const folkFace = (s, id) => s >= 10 ? 0 : s >= 8 ? (id === 'hanseol' || id === 'euncho' ? 1 : 0) : s >= 7 ? (id === 'kong' ? 0 : id === 'hanseol' ? 1 : 2) : s >= 4 ? 1 : 0;
const folkLines = (sl, id) => { const s = folkStage(sl); return FOLK[id].say[s].map(t => ({ who: id, f: folkFace(s, id), text: storyName(t, sl.name) })); };
let folkHiN = 0;
const folkHi = (sl, id) => storyName(FOLK[id].hi[folkHiN++ % FOLK[id].hi.length], sl.name);

/* ───────── 주민 그림 (village.png, 좌표 VSPR.folk[id] = [대기 4 · 걷기 6 · 말하기 4 · 반응 2]) — (x, y) = 발밑, face 1 오른쪽 ───────── */
function drawFolk(id, x, y, face, t, walk) {
  const [idle, go, talk, odd] = VSPR.folk[id], u = t + FOLK[id].look.h * .37, k = Math.floor(u * 4) % 6; let n;
  if (walk) n = go[Math.floor(t * 8) % go.length];
  else if (vTalking(id)) n = talk[[0, 1, 2, 1][Math.floor(t * 4) % 4]];
  else if ([7, 8].includes(folkStage(slot())) && id !== 'kong' && u % 9 > 7.6) n = odd[1];   // 3장: 가끔 머리를 짚고 무언가 떠올리려 해요
  else n = idle[u % 4 > 3.82 ? 3 : [0, 1, 2, 2, 1, 0][k]];
  vSpr(n, x, y, face);
}
// 대화창 얼굴: 표정 0 평소 · 1 걱정 · 2 잊음
function drawFolkFace(id, x, y, s, t, f = 0) {
  ctx.save(); ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, s, s, 10); else ctx.rect(x, y, s, s); ctx.clip();
  const g = ctx.createLinearGradient(0, y, 0, y + s); g.addColorStop(0, '#2c3a4a'); g.addColorStop(1, '#4a3a34'); ctx.fillStyle = g; ctx.fillRect(x, y, s, s);
  const C = VSPR.fc, r = VSPR.face.indexOf(id); if (imOk(VIMG.faces)) { ctx.imageSmoothingEnabled = true; ctx.drawImage(VIMG.faces, f * C, r * C, C, C, x, y, s, s); } ctx.restore();
}
