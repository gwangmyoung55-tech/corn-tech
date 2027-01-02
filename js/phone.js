// 던전 브레이커 — 휴대폰으로 볼 때 글 다듬기 (화면 그림판 mctx에만. 던전 세계를 그리는 wctx는 그대로)
// 손가락으로 하는 동안만 켜져요(PHK): 키보드 안내를 빼고, 작은 글자를 읽을 만하게 키워요. 키보드를 누르면 원래 글로 돌아가요.
let PHK = matchMedia('(pointer: coarse)').matches;
addEventListener('keydown', e => { if (e.isTrusted && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '')) PHK = false; });
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') PHK = true; }, true);
const PH_MIN = 13.5;   // 게임 좌표로 이보다 작은 글자는 이 크기로
const PH_SAY = [
  [/^빈 칸이에요 — Enter를 누르면/, '빈 칸이에요 — 한 번 더 누르면'], [/^(\d+ \/ \d+) +Enter 다음.*/, '$1   톡 누르면 다음'],
    // 통째로 바꾸는 말 (먼저 맞는 것)
  [/^P를 누르면 이어서 해요.*/, '주운 골드는 그대로 챙겨 가요'], [/^게임 화면을 클릭하면/, '화면을 누르면'],
  [/^도전의 탑 — .*/, '층을 깰 때마다 정수 · 골드를 받아요'], [/P → Enter로 마을/, '일시정지에서 마을로'], [/P → Enter 마을로/, '일시정지에서 마을로'],
  [/C 키로 두 갈래를 바꿔/, '일시정지에서 두 갈래를 바꿔'], [/C 갈래 바꾸기/, '일시정지에서 갈래 바꾸기'], [/^Z를 누르면 바로 열려요/, '누르면 바로 열려요'], [/던전에서 Q 키/, '던전에서 빨간 물약'], [/던전에서 W 키/, '던전에서 파란 물약'],
  [/A S D F ?를 누르면/, '스킬 칸을 누르면'], [/^R로 다시 도전하거나/, '다시 도전하거나'], [/R (\d+층부터 다시)/, '$1'],
  [/^↑ ↓ 직업 고르기 · 이름은 (.+?) · Tab.*/, '이름은 $1'], [/^상대를 기다리는 중.*/, '상대를 기다리는 중'],
  [/^Enter — /, ''], [/^(방향키|Q E|↑|←|Z 창고).*(고르기|정하기|닫기|나가기|그만두기|두기|결정).*/, '칸을 눌러서 골라요'],
  [/^(Enter|R) .*( · +(R|C|Enter) ).*/, ''], [/^Enter (나가기|마을로)$/, ''], [/^A ◀ +▶ D$/, '']];
const PH_MEMO = new Map();
function phSay(s) {
  if (!PHK || typeof s !== 'string' || s.length < 2) return s;
  let r = PH_MEMO.get(s); if (r !== undefined) return r; r = s;
  for (const [a, b] of PH_SAY) if (a.test(r)) { r = r.replace(a, b); break; }
  if (r === s) r = r.replace(/(^|· +)(Z|X|A|S|D|F|V|Q|W|Enter) +(?=[가-힣])/g, '$1').replace(/^([가-힣]+) [ASD]$/, '$1').replace(/물약 Q(\d+) W(\d+)/, '물약 빨강 $1 파랑 $2');   // 'Z 강화하기' → '강화하기', '업적 A' → '업적'
  if (PH_MEMO.size > 600) PH_MEMO.clear(); PH_MEMO.set(s, r); return r;
}
{
  const P = CanvasRenderingContext2D.prototype, F = Object.getOwnPropertyDescriptor(P, 'font');
  Object.defineProperty(mctx, 'font', { configurable: true, get() { return F.get.call(this); }, set(v) { F.set.call(this, PHK ? v.replace(/([\d.]+)px/, (a, n) => n < PH_MIN ? PH_MIN + 'px' : a) : v); } });
  for (const k of ['fillText', 'strokeText', 'measureText']) mctx[k] = function (s, ...a) { const r = phSay(s); return r === '' && k !== 'measureText' ? undefined : P[k].call(this, r, ...a); };
}
// 글자판이 올라왔을 때: 이름 칸을 보이는 자리로 (캐릭터 · 펫 이름)
const phTyping = () => PHONE && /^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '');
{
  const el = document.getElementById('nameIn'), vv = window.visualViewport;
  const lift = () => { const on = phTyping() && document.activeElement === el && vv.height < screenH * .75; el.classList.toggle('kb', on); if (on) el.style.setProperty('--ky', vv.offsetTop + Math.max(4, vv.height * .5 - 24) + 'px'); };
  let screenH = innerHeight; addEventListener('resize', () => { if (!phTyping()) screenH = innerHeight; });
  if (vv) { vv.addEventListener('resize', lift); vv.addEventListener('scroll', lift); }
  el.addEventListener('blur', () => { el.classList.remove('kb'); if (PHONE) setTimeout(() => { if (!document.documentElement.classList.contains('tall')) scrollTo(0, 0); fit(); }, 250); });
}
