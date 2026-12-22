// 던전 브레이커 — 이야기: 글 · 대화창(TALK) · 엔딩 화면 · 다시 보기 목록
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요 (render.js · records.js 다음).
// 본 장면은 칸마다 slot.sto (records.js STORY_KEYS). 대화창이 떠 있으면 main.js가 게임을 멈춰요.
/* ───────── 글 ('n' 해설 · 'h' 주인공, {n} = 칸 이름, {n:은} = 이름 + 은/는) ───────── */
const STORY_PRO = [['n', '땅속 깊은 곳에서 무언가가 깨어나고 있다. 숲의 몬스터들이 마을로 몰려온다.']];
const STORY = {
  aren: {
    forest_in: [['h', '고블린이 마을 울타리까지 왔어. 더는 못 기다려.'], ['h', '이 목도리에 걸고, 마을은 내가 지킨다!']],
    forest_boss: [['h', '대장이 쓰러지니 다들 흩어지네.'], ['h', '그런데 저놈들… 무언가에게서 도망쳐 온 얼굴이었어.']],
    mine_in: [['h', '고블린들이 버려진 광산에서 나왔다고?'], ['h', '바위가… 숨을 쉬고 있어.']],
    mine_boss: [['h', '골렘 왕의 몸이 뜨거웠어. 땅속에서 열기가 올라오고 있는 거야.']],
    fort_in: [['h', '흑철 기사단이 광산 아래 길을 막고 있다.'], ['h', '길을 비켜! 마을 사람들이 기다리고 있어.']],
    fort_boss: [['h', '기사단은 심연의 불을 차지하려 했던 거야.'], ['h', '그 불이 모든 걸 깨우고 있다는 것도 모르고.']],
    ice_in: [['h', '불 아래쪽인데 얼음이라니…'], ['h', '서리 거인들이 더 깊은 곳에서 밀려 올라왔나 봐.']],
    ice_boss: [['h', '서리 거인 왕도 불을 피해 도망쳐 온 거였어.'], ['h', '이제 남은 건 맨 아래뿐이야.']],
    lava_in: [['h', '여기가 모든 일의 시작이구나.'], ['h', '이 불이 마을까지 닿게 두지 않아!']],
    lava_boss: [['h', '끝났어… 땅이 조용해졌어.']],
    temple_in: [['n', '불의 봉인이 꺼진 뒤, 바닷가 절벽 아래로 오래 잠겨 있던 신전이 떠올랐다.'], ['h', '물이 이상하게 따뜻해. 봉인이 흔들리고 있는 거야.'], ['h', '두 번째 봉인은 내가 지킨다. 마을까지 물이 넘치게 두지 않아!']],
    temple_boss: [['n', '심해의 무녀가 물러나며 낮게 속삭였다. "봉인은 넷… 남은 건 바람과, 공허."'], ['h', '바람… 그럼 다음은 저 첨탑이구나.'], ['h', '좋아. 끝까지 가 보자.']],
    spire_in: [['n', '바다 건너 구름 위로, 번개가 끊이지 않는 첨탑이 솟아 있었다.'], ['h', '바람이 사람을 밀어내고 있어. 들어오지 말라는 것처럼.'], ['h', '그래도 가야 해. 봉인은 이제 둘만 남았어.']],
    spire_boss: [['n', '폭풍 거신의 몸이 바람이 되어 흩어졌다.'], ['n', '"마지막 봉인… 공허가 열리면, 너희가 아는 세상은 끝난다."'], ['h', '공허… 거기가 마지막이구나.']],
    ending: [['n', '화염 군주가 무너지자 땅의 떨림이 멎었다.'], ['h', '끝났어… 이제 마을로 돌아가면 돼.'], ['n', '그때, {n:은} 꺼진 불 자리에 검은 금이 쩍 갈라지는 걸 봤다.'], ['n', '그 불은 땅속 깊은 무언가를 눌러 두던 네 봉인 중 하나였다.'], ['h', '…아직 안 끝났구나. 기다려, 마을은 내가 지킨다.']]
  },
  mujin: {
    forest_in: [['h', '…스승님을 쓰러뜨린 불꽃의 냄새. 이 숲에서도 난다.'], ['h', '칼은 뽑을 때 한 번이면 족하다.']],
    forest_boss: [['h', '크게 짖는 놈일수록 약하지.'], ['h', '진짜는 더 아래에 있다.']],
    mine_in: [['h', '광산 벽에 그을린 자국… 스승님 칼에 남은 것과 같다.']],
    mine_boss: [['h', '바위도 베인다. 마음이 흔들리지 않으면.']],
    fort_in: [['h', '흑철 기사단… 스승님이 마지막으로 맞선 자들.']],
    fort_boss: [['h', '원한으로 휘두른 칼은 무겁다고 하셨지.'], ['h', '…이상하군. 오늘은 칼이 가볍다.']],
    ice_in: [['h', '차갑군. 덕분에 머리가 맑아진다.']],
    ice_boss: [['h', '쫓겨 온 자를 베는 건 내 칼이 아니다.'], ['h', '하지만 길은 열어야겠지.']],
    lava_in: [['h', '스승님. 이 칼로 끝을 보겠습니다.']],
    lava_boss: [['h', '…불꽃이 꺼졌다.']],
    temple_in: [['n', '가라앉은 신전의 문에는 스승의 칼집과 같은 문양이 새겨져 있었다.'], ['h', '스승님… 여기도 오셨던 겁니까.']],
    temple_boss: [['n', '쓰러진 무녀가 {n:을} 올려다보았다. "그 문양… 봉인지기의 제자로구나."'], ['n', '"네 스승은 네 봉인을 홀로 지키다, 불의 봉인 앞에서 쓰러졌다."'], ['h', '…그래서 그 불 속에서 돌아오지 못하셨던 거군요.'], ['h', '이제 그 일은 제가 잇겠습니다.']],
    spire_in: [['h', '스승님의 칼집에 새겨진 바람 문양이 떨리고 있다.'], ['h', '이 첨탑… 스승님이 마지막으로 지키신 곳인가.']],
    spire_boss: [['n', '거신이 무릎을 꿇으며 {n:을} 바라보았다. "봉인지기의 칼… 네 스승은 이곳에서 공허를 막다 사라졌다."'], ['h', '…그렇다면 저는 그 뒤를 잇겠습니다.']],
    ending: [['n', '마지막 일격과 함께, 심연의 불꽃이 조용히 꺼졌다.'], ['h', '스승님, 복수는 끝났습니다.'], ['n', '그러나 식은 바위 아래에서 차가운 숨결이 새어 나왔다.'], ['n', '{n:은} 스승의 칼집에 새겨진 문양이 빛나는 걸 봤다. 봉인의 문양이었다.'], ['h', '…스승님은 무엇을 지키고 계셨던 겁니까.']]
  },
  serin: {
    forest_in: [['h', '숲이 말라 가고 있어. 짐승들은 다 어디로 간 거지?'], ['h', '고블린이 이렇게 많다니… 숲을 돌려받겠어!']],
    forest_boss: [['h', '흙이 따뜻해. 이 계절에…'], ['h', '땅속에서 무슨 일이 일어나고 있어.']],
    mine_in: [['h', '숲으로 가던 물길이 광산 쪽에서 끊겼어. 저 안을 봐야 해.']],
    mine_boss: [['h', '골렘들이 물길을 막고 있었구나. 이제 숲에 물이 돌 거야.']],
    fort_in: [['h', '성채 사람들이 땅속 불로 무기를 만들고 있었어…']],
    fort_boss: [['h', '욕심이 숲을 말렸어.'], ['h', '이제 그 불을 끄러 갈 차례야.']],
    ice_in: [['h', '숨이 하얗게 나와. 화살 끝이 얼지 않게 조심해야지.']],
    ice_boss: [['h', '서리 늑대들도 원래 숲 북쪽에 살던 아이들이야.'], ['h', '다들 집으로 돌아갈 수 있으면 좋겠다.']],
    lava_in: [['h', '뜨거워… 하지만 숲을 생각하면 한 발짝도 물러설 수 없어.']],
    lava_boss: [['h', '해냈어… 열기가 식어 가.']],
    temple_in: [['h', '물속인데… 나뭇잎 냄새가 나.'], ['n', '찰랑이는 물 아래에서, 오래전 숲에서 들었던 맑은 목소리가 울렸다.'], ['h', '숲의 정령님? 여기 계셨던 거예요?']],
    temple_boss: [['n', '무녀가 사라진 자리에 작은 빛이 떠올랐다. 숲의 정령이었다.'], ['n', '"봉인이 약해져 나는 물속에 갇혀 있었단다. 고맙다, {n}."'], ['h', '정령님, 남은 봉인도 제가 꼭 지킬게요.']],
    spire_in: [['h', '바람에서 숲 냄새가 나… 정령님, 여기도 느껴지세요?'], ['n', '어깨 위의 작은 빛이 떨리며 속삭였다. "조심하렴. 이 바람은 화가 나 있어."']],
    spire_boss: [['n', '거신이 흩어진 자리에 고요한 바람이 불었다.'], ['n', '숲의 정령이 말했다. "이제 남은 건 공허의 틈뿐이란다. 함께 가자, 세린."'], ['h', '응. 끝까지 함께야.']],
    ending: [['n', '땅속 열기가 식자, 숲 쪽에서 서늘한 바람이 불어왔다.'], ['h', '이제 숲에 비가 올 거야.'], ['n', '하지만 바람에 섞인 건 처음 맡는 냄새, 아무것도 없는 냄새였다.'], ['n', '꺼진 불 너머로, 별빛조차 삼키는 균열이 입을 벌리고 있었다. 불은 봉인이었던 거야.'], ['h', '숲의 정령님… 저 아래에 뭐가 있는 거죠?']]
  }
};
// 받침이 있으면 앞 말(은 · 이 · 을 · 과), 없으면 뒤 말. 한글이 아닌 이름은 "은(는)"
const JOSA = { 은: '는', 이: '가', 을: '를', 과: '와' };
function josa(name, j) {
  const c = String(name).charCodeAt(name.length - 1);
  if (!(c >= 0xac00 && c <= 0xd7a3)) return `${j}(${JOSA[j]})`;
  return (c - 0xac00) % 28 ? j : JOSA[j];
}
const storyName = (s, n) => s.replace(/\{n(?::(은|이|을|과))?\}/g, (m, j) => j ? n + josa(n, j) : n);
// 칸 · 장면 → [{ who, text }] (고블린 숲에 들어갈 땐 머리말을 앞에)
function storyLines(sl, key) {
  const S = sl && STORY[sl.cls]; if (!S || !S[key]) return [];
  return (key === 'forest_in' ? [...STORY_PRO, ...S[key]] : S[key]).map(([who, text]) => ({ who, text: storyName(text, sl.name) }));
}
const storySeen = (sl, k) => { if (!sl.sto.includes(k)) { sl.sto.push(k); sl.sto = STORY_KEYS.filter(q => sl.sto.includes(q)); writeSave(); } };
const storyOn = () => G && slot() && !DUNGEON.special && !G.tower && !G.daily;   // 일반 던전에서만 (체험 · 시험 · 수련장 · 탑 빼고)
// 던전에 처음 들어감 (newGame): 대화창을 띄우면 true — 조작 안내(next)는 이야기가 끝난 뒤에
function storyEnter(next) {
  if (!storyOn()) return false;
  const sl = slot(), key = DUNGEON.id + '_in'; if (sl.sto.includes(key)) return false;
  const L = storyLines(sl, key); storySeen(sl, key);
  return talkStart(L, next, sl);
}
// 던전을 처음 깸 (finish): 클리어 화면 전에 boss 장면. 용암 심연이면 마을로 가는 길에 엔딩
function storyBoss() {
  if (!storyOn()) return;
  const sl = slot(), key = DUNGEON.id + '_boss';
  if (DUNGEON.id === 'lava' && !sl.sto.includes('ending')) G.ending = true;
  if (sl.sto.includes(key)) return;
  const L = storyLines(sl, key); storySeen(sl, key);
  talkStart(L, null, sl);
}
/* ───────── 대화창 (아래쪽 상자, 왼쪽 얼굴, 한 글자씩) ───────── */
let TALK = null;
const TALK_CPS = 30, TB = { x: 40, y: 372, w: 880, h: 150 };
// 글이 없으면 아무것도 안 하고 false
function talkStart(lines, onDone, sl = slot()) {
  if (!lines || !lines.length) return false;
  TALK = { lines, i: 0, c: 0, onDone, sl }; return true;
}
function talkEnd() { const f = TALK && TALK.onDone; TALK = null; if (scene === 'town') TOWN.lockT = .45; if (f) f(); }   // 마을: 마구 누른 Enter가 다시 열지 않게
function talkNext() {
  const L = TALK.lines[TALK.i];
  if (TALK.c < L.text.length) { TALK.c = L.text.length; return; }
  if (++TALK.i >= TALK.lines.length) talkEnd(); else { TALK.c = 0; sfx('coin'); }
}
// Enter · Z · Space(백스텝 키) · 클릭: 다 보여 주기 / 다음 줄. Esc: 이 장면 건너뛰기. P · O는 안 먹어요
function talkInput(dt) {
  if (!TALK) return;
  TALK.c += TALK_CPS * dt;
  if (pressed.has('esc')) { talkEnd(); return; }
  if (pressed.has('start') || pressed.has('atk') || pressed.has('dodge')) talkNext();
}
const TSKIP = { x: TB.x + TB.w - 128, y: TB.y - 42, w: 128, h: 34 };   // 건너뛰기 단추 (휴대폰은 Esc가 없어요)
function talkClick(lx, ly) { if (!TALK) return; if (lx !== undefined && vHit(TSKIP, lx, ly)) { talkEnd(); return; } talkNext(); }
// 얼굴 자리 (컷인 그림 폭 · 높이에 대한 비율) — 그림마다 한 번 재어 둔 값
const CUT_FACE = { aren: [.711, .30], aren_heavy: [.566, .29], aren_wind: [.602, .247], mujin: [.572, .267], mujin_frenzy: [.59, .31], mujin_shade: [.576, .213], serin: [.488, .28], serin_bow: [.423, .303], serin_xbow: [.39, .203] };
const imOk = im => !!im && im.complete && im.naturalWidth > 0;
const cutId = sl => sl.job && imOk(IMGS['cut_' + sl.cls + '_' + sl.job]) ? sl.cls + '_' + sl.job : sl.cls;
function drawCutFace(sl, x, y, s) {
  const id = cutId(sl), im = IMGS['cut_' + id]; if (!imOk(im)) return;
  const [fx, fy] = CUT_FACE[id] || [.5, .3], iw = im.naturalWidth, ih = im.naturalHeight, src = Math.min(iw, ih, ih * .7);
  const sx = clamp(fx * iw - src / 2, 0, iw - src), sy = clamp(fy * ih - src * .45, 0, ih - src);
  ctx.save(); ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, s, s, 10); else ctx.rect(x, y, s, s); ctx.clip();
  ctx.imageSmoothingEnabled = true; ctx.drawImage(im, sx, sy, src, src, x, y, s, s); ctx.restore();
}
const heroCol = sl => { const b = jobOf(sl.cls, sl.job); return b ? b.color : CHARS[sl.cls].color; };
function drawTalk(t) {
  if (!TALK) return; const L = TALK.lines[TALK.i]; if (!L) return;
  const sl = TALK.sl, me = L.who === 'h' && sl, folk = FOLK[L.who], hero = me || folk, col = me ? heroCol(sl) : folk ? folk.col : '#8f86a3';   // who: 'n' 해설 · 'h' 주인공 · 주민 id (folk.js)
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,.32)'; ctx.fillRect(0, 0, W, H);
  rr(TB.x, TB.y, TB.w, TB.h, 14, 'rgba(8,12,18,.95)');
  ctx.strokeStyle = col; ctx.globalAlpha = .7; ctx.lineWidth = 2; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(TB.x + 1, TB.y + 1, TB.w - 2, TB.h - 2, 13); else ctx.rect(TB.x + 1, TB.y + 1, TB.w - 2, TB.h - 2); ctx.stroke(); ctx.globalAlpha = 1;
  let tx = TB.x + 30, tw = TB.w - 60, ty = TB.y + 56, center = !hero;
  if (hero) {
    const P = { x: TB.x + 14, y: TB.y + 11, s: 128 };
    rr(P.x, P.y, P.s, P.s, 10, 'rgba(255,255,255,.06)'); if (folk) drawFolkFace(L.who, P.x, P.y, P.s, t); else drawCutFace(sl, P.x, P.y, P.s);
    tx = P.x + P.s + 20; tw = TB.x + TB.w - 24 - tx; ty = TB.y + 68;
    ctx.textAlign = 'left'; ctx.fillStyle = col; fitText(folk ? `${folk.n} · ${folk.job}` : sl.name, tx, TB.y + 36, 260, 18, 13, true);

  }
  vBtn(TSKIP, '건너뛰기 ▶▶');
  ctx.textAlign = 'right'; ctx.font = `11px ${FONT}`; ctx.fillStyle = '#6f7a86'; ctx.fillText(`${TALK.i + 1} / ${TALK.lines.length}   Enter 다음 · Esc 건너뛰기`, TB.x + TB.w - 18, TB.y + 22);
  // 글: 줄바꿈은 다 나온 글 기준으로 정해 두고, 지금까지 나온 글자만 그려요
  ctx.font = `16px ${FONT}`; ctx.fillStyle = hero ? '#f4fbf6' : '#c9d2dd';
  const lines = wrapLines(L.text, tw).slice(0, 3); let left = Math.floor(TALK.c);
  ctx.textAlign = center ? 'center' : 'left';
  lines.forEach((ln, i) => { if (left <= 0) return; ctx.fillText(ln.slice(0, left), center ? TB.x + TB.w / 2 : tx, ty + i * 26); left -= ln.length + 1; });
  if (TALK.c >= L.text.length && Math.sin(t * 6) > -.3) { ctx.textAlign = 'center'; ctx.font = `12px ${FONT}`; ctx.fillStyle = col; ctx.fillText('▼', TB.x + TB.w - 28, TB.y + TB.h - 16); }
  ctx.restore();
}
/* ───────── 엔딩 화면 ───────── */
let ENDING = null;
const END_GAP = 2.4, END_FADE = 1.2;
const endFin = E => E.lines.length * END_GAP;   // 마지막 줄이 나온 뒤 포즈 · "끝"
function startEnding(replay) {
  const sl = slot(); if (!sl) return;
  storySeen(sl, 'ending');
  ENDING = { t: 0, lines: storyLines(sl, 'ending'), sl, replay: !!replay };
  scene = 'ending'; paused = false;
}
function endingDone() { const r = ENDING && ENDING.replay; ENDING = null; if (r) scene = 'town'; else goTown(); TOWN.lockT = .45; }
// Enter · Z · 클릭: 다음 줄을 바로 → 끝 화면 → 마을. Esc: 끝 화면으로
function endingKey(esc) {
  const E = ENDING; if (!E) return; const fin = endFin(E);
  if (E.t < fin) E.t = esc ? fin : Math.min(fin, (Math.floor(E.t / END_GAP) + 1) * END_GAP);
  else if (E.t < fin + END_FADE) E.t = fin + END_FADE;
  else endingDone();
}
function endingInput(dt) {
  if (!ENDING) { scene = 'town'; return; }
  ENDING.t += dt;
  if (pressed.has('esc')) endingKey(true);
  else if (pressed.has('start') || pressed.has('atk')) endingKey(false);
}
function endingClick() { endingKey(false); }
function drawEnding(t) {
  const E = ENDING; if (!E) return;
  const sl = E.sl, k = E.t, fin = endFin(E), up = clamp((k - fin) / END_FADE, 0, 1), top = 160 - up * 100;
  ctx.save(); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  E.lines.forEach((L, i) => {
    const a = clamp((k - i * END_GAP) / .9, 0, 1); if (!a) return;
    ctx.globalAlpha = a * (1 - up * .3);
    if (L.who === 'h') { ctx.fillStyle = heroCol(sl); fitText(`${sl.name}  “${L.text}”`, W / 2, top + i * 38, 860, 18, 13, true); }
    else { ctx.fillStyle = '#cfd8e3'; fitText(L.text, W / 2, top + i * 38, 860, 17, 13); }
  });
  if (up > 0) {
    ctx.globalAlpha = up;
    const vic = jobRowFor(sl.cls, sl.job, ['victory', 0])[0], vn = (SHEETS[sl.cls][vic] || []).length;
    const f = vn ? [vic, Math.min(vn - 1, Math.floor((k - fin) * 8))] : jobRowFor(sl.cls, sl.job, ['idle', 0]);
    ell(W / 2, 414, 70, 12, 'rgba(255,255,255,.06)');
    drawHeroAt(sl.cls, f, W / 2, 414, 3, up);
    ctx.globalAlpha = up; bigText('— 1장 끝 —', W / 2, 462, 30, '#fff1dc', '#2a1f18');
    ctx.font = `15px ${FONT}`; ctx.fillStyle = '#cfe0d8'; ctx.fillText('2장 「봉인의 균열」로 이어져요 · 마을 의뢰판에서 확인해요', W / 2, 492);
    if (k > fin + END_FADE && Math.sin(t * 4) > -.2) { ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = '#ffd24a'; ctx.fillText(E.replay ? 'Enter — 돌아가기' : 'Enter — 마을로', W / 2, 520); }
  }
  ctx.restore();
}
/* ───────── 기록 → 이야기: 본 장면 목록 · 다시 보기 ───────── */
const STORY_ROW = 29;
const storyTitle = k => k === 'ending' ? '1장 끝 — 불의 봉인' : `${dgName(k.split('_')[0])} — ${k.endsWith('_in') ? '들어가며' : '보스를 쓰러뜨리고'}`;
function storyReplay(k) {
  const s = slot(); if (!s) return false;
  if (!s.sto.includes(k)) { townSay('아직 보지 못한 장면이에요', '#ff8a7a'); sfx('deny'); return false; }
  sfx('coin');
  if (k === 'ending') startEnding(true); else talkStart(storyLines(s, k), null, s);
  return true;
}
function storyListInput() {
  if (pressed.has('left') || pressed.has('right')) { setTab(TOWN.tab + (pressed.has('left') ? -1 : 1)); return; }
  const n = STORY_KEYS.length;
  if (pressed.has('up')) REC.si = (REC.si + n - 1) % n;
  if (pressed.has('down')) REC.si = (REC.si + 1) % n;
  if (pressed.has('atk') || pressed.has('start')) storyReplay(STORY_KEYS[REC.si]);
}
function storyListClick(lx, ly) {
  const L = RECL;
  for (let i = 0; i < STORY_KEYS.length; i++) { const y = L.listY + i * STORY_ROW; if (lx >= L.x + 8 && lx < L.x + L.w - 8 && ly >= y && ly < y + STORY_ROW - 3) { if (REC.si === i) storyReplay(STORY_KEYS[i]); else { REC.si = i; sfx('coin'); } return true; } }
  return false;
}
function drawStoryList(t) {
  const L = RECL, s = slot(), seen = STORY_KEYS.filter(k => s.sto.includes(k)).length;
  ctx.textAlign = 'right'; ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = '#e8dcff'; ctx.fillText(`이야기 ${seen} / ${STORY_KEYS.length}`, L.x + L.w - 24, L.tabY + 20);
  STORY_KEYS.forEach((k, i) => {
    const y = L.listY + i * STORY_ROW, h = STORY_ROW - 3, on = i === REC.si, ok = s.sto.includes(k);
    rr(L.x + 8, y, L.w - 16, h, 6, on ? 'rgba(44,34,66,.96)' : 'rgba(16,14,24,.9)');
    if (on) { ctx.strokeStyle = '#c8a8ff'; ctx.lineWidth = 2; ctx.strokeRect(L.x + 9, y + 1, L.w - 18, h - 2); }
    ctx.textAlign = 'left'; ctx.font = `bold 12px ${FONT}`; ctx.fillStyle = '#8f86a3'; ctx.fillText(String(i + 1).padStart(2, '0'), L.x + 22, y + 18);
    if (!ok) { ctx.fillStyle = '#5f5a6e'; ctx.font = `bold 14px ${FONT}`; ctx.fillText('???', L.x + 54, y + 18); return; }
    ctx.fillStyle = k === 'ending' ? '#ffd24a' : '#f1e8ff'; fitText(storyTitle(k), L.x + 54, y + 18, 280, 14, 12, true);
    const first = storyLines(s, k).find(q => q.who === 'h') || storyLines(s, k)[0];
    ctx.fillStyle = '#9f96b3'; fitText(first ? `“${first.text}”` : '', L.x + 350, y + 18, L.w - 16 - 350, 12, 10);
  });
  recHelp('↑↓ 고르기  ·  Enter 다시 보기  ·  A 업적  S 도감  D 이야기  ·  ←→ 다른 탭  ·  X 나가기');
}
