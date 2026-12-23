// 던전 브레이커 — 수학 문제 만들기 · 채점 (5학년 분수의 곱셈 · 소수의 곱셈). 화면은 여기 없어요
// 계산은 모두 정수 분자/분모로 해요. 글 안의 분수는 {5/6} · {2 1/2}로 적고, 그리는 쪽에서 쌓아 그려요.
// mathMake(단계, 단원 'f' 분수 | 'd' 소수, 최근에 본 틀 id들, 난수) → { id, stage, q: [줄], ans: [분자, 분모], form: 'frac' | 'dec', unit, hint, steps: [풀이 줄] }
const mGcd = (a, b) => b ? mGcd(b, a % b) : Math.abs(a);
const mPlaces = d => { let n = 0, p = 1; while (n < 7 && p % d) { p *= 10; n++; } return n < 7 ? n : -1; };   // 1/d가 소수 몇 자리로 끝나나 (-1 = 안 끝남)
// 수: k 'f' 분수 · 'd' 소수로 보여 줘요 (자연수는 둘 다 같음)
class MNum {
  constructor(n, d = 1, k = 'f') { const g = mGcd(n, d) || 1; this.n = n / g; this.d = d / g; this.k = k; }
  get int() { return this.d === 1; }
  toString() {
    if (this.int) return String(this.n);
    if (this.k === 'd') { const p = mPlaces(this.d), s = String(this.n * 10 ** p / this.d).padStart(p + 1, '0'); return s.slice(0, -p) + '.' + s.slice(-p); }
    const w = Math.floor(this.n / this.d), r = this.n % this.d; return `{${w ? w + ' ' : ''}${r}/${this.d}}`;
  }
}
class MRetry extends Error {}
const MNAMES = ['아렌', '무진', '세린', '두칠', '방울', '한설', '은초', '바우', '콩이'];
const mJosa = (w, j) => { const b = (w.charCodeAt(w.length - 1) - 44032) % 28 > 0; return w + ({ 은: ['은', '는'], 이: ['이', '가'], 을: ['을', '를'], 과: ['과', '와'], 네: ['이네', '네'] })[j][b ? 0 : 1]; };
// 문제 하나를 만드는 동안 쓰는 도우미: 난수 · 풀이 줄 모으기
class MKit {
  constructor(rnd, stage = 1) { this.rnd = rnd; this.stage = stage; this.steps = []; this.first = null; this.names = MNAMES.slice(); this.used = []; this.extra = null; }
  i(a, b) { return a + Math.floor(this.rnd() * (b - a + 1)); }
  of(...L) { return L[this.i(0, L.length - 1)]; }
  int(a, b, step = 1) { return new MNum(this.i(Math.ceil(a / step), Math.floor(b / step)) * step); }
  pf(max = 8) { const d = this.i(2, max); let n = this.i(1, d - 1); while (mGcd(n, d) > 1) n = this.i(1, d - 1); return d === 2 && this.stage > 1 && this.rnd() < .85 ? this.pf(max) : new MNum(n, d); }   // 진분수 (기약). 2 · 3단계는 1/2이 드물게
  mf(w = 3, max = 6) { const f = this.pf(max); return new MNum(this.i(1, w) * f.d + f.n, f.d); }   // 대분수
  dec(a, b, p = 1) { const m = 10 ** p; let n; do n = this.i(Math.round(a * m), Math.round(b * m)); while (n % 10 === 0); return new MNum(n, m, 'd'); }   // 소수 p자리
  who() { const n = this.names.splice(this.i(0, this.names.length - 1), 1)[0]; return j => j ? mJosa(n, j) : n; }
  x(v) { this.extra = v; return v; }   // 안 쓰는 숫자
  put(a, op, b, n, d, label) {
    const v = new MNum(n, d, a.k === 'd' || b.k === 'd' ? 'd' : 'f');
    if (v.n <= 0 || (v.k === 'd' ? mPlaces(v.d) < 0 || mPlaces(v.d) > 3 : v.d > 60) || v.n / v.d > 99999) throw new MRetry();
    if (!this.first) this.first = [a, op, b, label];
    this.used.push(a, b); this.steps.push(`${a} ${op} ${b} = ${v}${label ? ` (${label})` : ''}`); return v;
  }
  mul(a, b, label) { return this.put(a, '×', b, a.n * b.n, a.d * b.d, label); }
  add(a, b, label) { return this.put(a, '+', b, a.n * b.d + b.n * a.d, a.d * b.d, label); }
  sub(a, b, label) { return this.put(a, '−', b, a.n * b.d - b.n * a.d, a.d * b.d, label); }
  rest(f, label) { return this.sub(new MNum(1), f, label); }
  need(ok) { if (!ok) throw new MRetry(); }
}
/* ───────── 1단계: 쉬운 수, 계산 한 번 ───────── */
const m1 = (id, u, f) => ({ id, u, f: p => { const [a, b, r] = f(p); const v = p.mul(a, b); p.need(v.n / v.d < 1000 && v.d <= 100 && !(v.k === 'f' && v.d > 40)); return { q: [`${a} × ${b} = ?`], v, hint: r }; } });
const M1 = [
  m1('fi', 'f', p => [p.pf(9), p.int(2, 12), '자연수는 분자에만 곱해요. 곱하기 전에 약분하면 쉬워요']),
  m1('if', 'f', p => [p.int(2, 12), p.pf(9), '자연수와 분모를 먼저 약분해 봐요']),
  m1('uu', 'f', p => [new MNum(1, p.i(2, 9)), new MNum(1, p.i(2, 9)), '분자는 분자끼리, 분모는 분모끼리 곱해요']),
  m1('ff', 'f', p => [p.pf(10), p.pf(10), '분자끼리, 분모끼리 곱해요. 먼저 약분할 수 있는지 봐요']),
  m1('mi', 'f', p => [p.mf(3, 5), p.int(2, 6), '대분수를 가분수로 고친 다음 곱해요']),
  m1('di', 'd', p => [p.dec(.2, 9.9), p.int(2, 9), '자연수처럼 곱한 다음 소수점을 찍어요']),
  m1('id', 'd', p => [p.int(2, 20), p.dec(.2, 3.9), '자연수처럼 곱한 다음 소수점을 찍어요']),
  m1('dd', 'd', p => [p.dec(.2, .9), p.dec(.2, .9), '소수 한 자리끼리 곱하면 소수점 아래는 두 자리예요']),
  m1('d1', 'd', p => [p.dec(1.1, 4.9), p.dec(.2, .9), '소수점 아래 자릿수를 더한 만큼 소수점을 찍어요']),
  m1('dt', 'd', p => [p.dec(.12, 9.99, 2), p.of(new MNum(10), new MNum(100)), '10을 곱할 때마다 소수점이 오른쪽으로 한 칸 옮겨져요'])
];
/* ───────── 2단계: 두 단원 섞기, 앞의 답을 다음 계산에 ───────── */
const mAB = (a, b, c) => [`㉠ = ${a} × ${b}`, `㉠ × ${c} = ?`];
const mix = (id, f) => ({ id, f });
const M2 = [
  mix('mm_d', p => { const a = p.mf(3, 5), b = p.mf(3, 5), c = p.dec(.2, 1.9), x = p.mul(a, b, '㉠'); p.need(mPlaces(x.d) >= 0 && mPlaces(x.d) <= 2); x.k = 'd'; p.steps[0] = `${a} × ${b} = ${new MNum(x.n, x.d)}${x.int ? '' : ` = ${x}`} (㉠)`; return { q: mAB(a, b, c), v: p.mul(x, c) }; }),
  mix('dd_f', p => { const a = p.dec(1.2, 6.9), b = p.dec(.3, 3.9), c = p.pf(9), x = p.mul(a, b, '㉠'); return { q: mAB(a, b, c), v: p.mul(x, c) }; }),
  mix('fi_d', p => { const a = p.pf(12), b = p.int(6, 40), c = p.dec(.2, 4.9), x = p.mul(a, b, '㉠'); p.need(x.int && x.n > 1); return { q: mAB(a, b, c), v: p.mul(x, c) }; }),
  mix('di_m', p => { const a = p.dec(1.2, 9.9), b = p.int(3, 15), c = p.mf(3, 6), x = p.mul(a, b, '㉠'); return { q: mAB(a, b, c), v: p.mul(x, c) }; }),
  mix('three', p => { const a = p.pf(9), b = p.int(4, 30), c = p.dec(.3, 4.9), x = p.mul(a, b); p.need(x.int && x.n > 1); return { q: [`${a} × ${b} × ${c} = ?`], v: p.mul(x, c) }; }),
  mix('diff', p => { const a = p.pf(9), b = p.int(6, 40), c = p.dec(.3, 4.9), d = p.dec(.3, 2.9), x = p.mul(a, b, '㉠'), y = p.mul(c, d, '㉡'); p.need(x.int); return { q: [`㉠ = ${a} × ${b}`, `㉡ = ${c} × ${d}`, '㉠ − ㉡ = ?'], v: p.sub(x, y) }; }),
  mix('sum', p => { const a = p.pf(9), b = p.int(6, 40), c = p.dec(.3, 4.9), d = p.dec(.3, 2.9), x = p.mul(a, b, '㉠'), y = p.mul(c, d, '㉡'); p.need(x.int); return { q: [`㉠ = ${a} × ${b}`, `㉡ = ${c} × ${d}`, '㉠ + ㉡ = ?'], v: p.add(x, y) }; }),
  mix('some', p => { const a = p.dec(1.2, 9.9), f = p.pf(8), k = p.dec(1.2, 3.9), x = p.mul(a, f, '어떤 수'); return { q: [`어떤 수는 ${a}의 ${f}배예요.`, `어떤 수의 ${k}배는 얼마일까요?`], v: p.mul(x, k) }; }),
  mix('rect', p => { const a = p.dec(1.2, 9.9), b = p.dec(1.2, 6.9), f = p.pf(8), x = p.mul(a, b, '직사각형의 넓이'); return { q: [`가로 ${a} cm, 세로 ${b} cm인 직사각형이 있어요.`, `그중 ${f}만큼 색칠했어요.`, '색칠한 부분의 넓이는 몇 cm²일까요?'], v: p.mul(x, f), unit: 'cm²' }; }),
  mix('rest', p => { const f = p.pf(9), a = p.dec(1.2, 9.9), x = p.rest(f, '남은 부분'); return { q: [`길이가 ${a} m인 끈이 있어요.`, `그중 ${f}만큼 잘라 썼어요.`, '남은 끈은 몇 m일까요?'], v: p.mul(a, x), unit: 'm' }; })
];
/* ───────── 3단계: 긴 문장제 (3~5문장 · 두 번 이상 계산 · 안 쓰는 숫자 하나) ───────── */
const M3 = [
  mix('iron', p => { const A = p.who(), a = p.dec(2.4, 9.6), f = p.pf(), b = p.dec(1.2, 2.9), x = p.mul(a, f, '녹인 철의 무게'), v = p.mul(x, b, '쓴 숯의 무게'); return { q: [`대장간에 철이 ${a} kg 있어요.`, `${A('은')} 그중 ${f}만큼 녹여 검을 만들었어요.`, `철 1 kg을 녹이는 데 숯이 ${b} kg 필요해요.`, `대장간에는 숯이 ${p.x(p.int(30, 60))} kg 있어요.`, '검을 만드는 데 쓴 숯은 몇 kg일까요?'], v, unit: 'kg' }; }),
  mix('guard', p => { const A = p.who(), a = p.mf(3, 4), n = p.int(3, 9), f = p.pf(6), x = p.mul(a, n, '지킨 시간'), v = p.mul(x, f, '비를 맞은 시간'); return { q: [`${A('은')} 하루에 ${a}시간씩 성문을 지켜요.`, `이번에는 ${n}일 동안 지켰어요.`, `지킨 시간의 ${f}만큼은 비가 왔어요.`, `${A()}의 집에서 성문까지는 ${p.x(p.dec(.3, .9))} km예요.`, '비를 맞으며 지킨 시간은 몇 시간일까요?'], v, unit: '시간' }; }),
  mix('rope', p => { const A = p.who(), a = p.dec(1.5, 6.5), n = p.int(3, 12), f = p.pf(), x = p.mul(a, n, '산 밧줄의 길이'), v = p.mul(x, f, '쓴 밧줄의 길이'); return { q: [`${A('은')} 한 묶음에 ${a} m인 밧줄을 ${n}묶음 샀어요.`, `한 묶음의 값은 ${p.x(p.int(200, 900, 50))} G예요.`, `산 밧줄의 ${f}만큼을 다리를 고치는 데 썼어요.`, '다리를 고치는 데 쓴 밧줄은 몇 m일까요?'], v, unit: 'm' }; }),
  mix('potion', p => { const A = p.who(), a = p.dec(.2, .9), n = p.int(12, 40), f = p.pf(6), x = p.mul(n, f, '빨간 물약의 병 수'); p.need(x.int); const v = p.mul(x, a, '빨간 물약의 양'); return { q: [`${A('은')} 물약을 ${n}병 만들었어요.`, `그중 ${f}만큼은 빨간 물약이고, 나머지는 파란 물약이에요.`, `한 병에는 물약이 ${a} L씩 들어 있어요.`, `물약을 만드는 데 ${p.x(p.dec(1.5, 4.5))}시간이 걸렸어요.`, '빨간 물약은 모두 몇 L일까요?'], v, unit: 'L' }; }),
  mix('garden', p => { const A = p.who(), a = p.mf(6, 5), b = p.mf(5, 5), f = p.pf(6), x = p.mul(a, b, '밭의 넓이'), v = p.mul(x, f, '약초를 심은 넓이'); return { q: [`${A()}의 밭은 가로 ${a} m, 세로 ${b} m인 직사각형이에요.`, `밭의 ${f}만큼에는 약초를 심고, 나머지에는 꽃을 심었어요.`, `밭에서 우물까지는 ${p.x(p.int(15, 90))} m예요.`, '약초를 심은 곳의 넓이는 몇 m²일까요?'], v, unit: 'm²' }; }),
  mix('cloth', p => { const A = p.who(), a = p.dec(2.5, 8.5), c = p.int(200, 900, 100), f = p.pf(5), x = p.mul(a, f, '산 옷감의 길이'), v = p.mul(x, c, '낸 값'); p.need(v.int); return { q: [`가게에 옷감이 ${a} m 있어요.`, `${A('은')} 그중 ${f}만큼을 샀어요.`, `옷감은 1 m에 ${c} G예요.`, `옷감의 폭은 ${p.x(p.dec(1.1, 1.9))} m예요.`, `${A('이')} 낸 값은 몇 G일까요?`], v, unit: 'G' }; }),
  mix('walk', p => { const A = p.who(), a = p.dec(2.4, 5.8), t = p.mf(3, 4), f = p.pf(6), x = p.mul(a, t, '걸은 거리'), v = p.mul(x, f, '숲길의 거리'); return { q: [`${A('은')} 한 시간에 ${a} km씩 걸어요.`, `오늘은 ${t}시간 동안 걸었어요.`, `걸은 길의 ${f}만큼은 숲길이었어요.`, `가방의 무게는 ${p.x(p.int(6, 15))} kg이에요.`, '오늘 걸은 숲길은 몇 km일까요?'], v, unit: 'km' }; }),
  mix('flour', p => { const A = p.who(), a = p.dec(3.6, 9.6), f = p.pf(6), g = p.pf(6), r = p.rest(f, '빵을 만들고 남은 부분'), x = p.mul(a, r, '남은 밀가루'), v = p.mul(x, g, '과자에 쓴 밀가루'); return { q: [`${A()}에게 밀가루가 ${a} kg 있어요.`, `먼저 밀가루의 ${f}만큼으로 빵을 만들었어요.`, `그리고 남은 밀가루의 ${g}만큼으로 과자를 만들었어요.`, `과자는 모두 ${p.x(p.int(20, 60))}개가 나왔어요.`, '과자를 만드는 데 쓴 밀가루는 몇 kg일까요?'], v, unit: 'kg' }; }),
  mix('book', p => { const A = p.who(), n = p.int(60, 300, 10), f = p.pf(6), g = p.pf(6), r = p.rest(f, '어제 읽고 남은 부분'), x = p.mul(n, r, '남은 쪽수'); p.need(x.int); const v = p.mul(x, g, '오늘 읽은 쪽수'); p.need(v.int); return { q: [`${A('은')} ${n}쪽짜리 이야기책을 읽고 있어요.`, `어제는 책 전체의 ${f}만큼을 읽었어요.`, `오늘은 남은 쪽의 ${g}만큼을 읽었어요.`, `책의 무게는 ${p.x(p.dec(.4, .9))} kg이에요.`, '오늘 읽은 쪽수는 몇 쪽일까요?'], v, unit: '쪽' }; }),
  mix('apple', p => { const A = p.who(), n = p.int(24, 120, 6), f = p.pf(6), a = p.dec(.2, .4), x = p.mul(n, f, '빨간 사과의 수'); p.need(x.int); const v = p.mul(x, a, '빨간 사과의 무게'); return { q: [`${A('은')} 과수원에서 사과를 ${n}개 땄어요.`, `딴 사과의 ${f}만큼은 빨간 사과예요.`, `사과 한 개의 무게는 ${a} kg이에요.`, `사과나무의 높이는 ${p.x(p.dec(2.2, 4.8))} m예요.`, '빨간 사과의 무게는 모두 몇 kg일까요?'], v, unit: 'kg' }; }),
  mix('paint', p => { const A = p.who(), a = p.dec(2.5, 6.5), b = p.dec(1.2, 3.8), c = p.dec(.2, .5), x = p.mul(a, b, '벽의 넓이'), v = p.mul(x, c, '필요한 물감'); return { q: [`${A('은')} 여관의 벽을 칠하려고 해요.`, `벽은 가로 ${a} m, 세로 ${b} m인 직사각형이에요.`, `1 m²를 칠하는 데 물감이 ${c} L 필요해요.`, `붓은 ${p.x(p.int(7, 15))}자루 있어요.`, '벽을 모두 칠하려면 물감이 몇 L 필요할까요?'], v, unit: 'L' }; }),
  mix('candle', p => { const A = p.who(), h = p.int(20, 35), a = p.dec(1.2, 3.6), t = p.mf(3, 4), x = p.mul(a, t, '탄 길이'), v = p.sub(h, x, '남은 길이'); return { q: [`${A('은')} 길이가 ${h} cm인 양초에 불을 붙였어요.`, `양초는 한 시간에 ${a} cm씩 타요.`, `촛대의 무게는 ${p.x(p.int(300, 900, 50))} g이에요.`, `불을 붙이고 ${t}시간이 지났어요.`, '남은 양초의 길이는 몇 cm일까요?'], v, unit: 'cm' }; }),
  mix('rain', p => { const a = p.dec(2.2, 8.8), t = p.mf(4, 4), f = p.pf(5), x = p.mul(a, t, '어제 온 비'), v = p.mul(x, f, '오늘 온 비'); return { q: [`어제 마을에는 한 시간에 ${a} mm씩 비가 왔어요.`, `비는 ${t}시간 동안 똑같이 내렸어요.`, `오늘 온 비는 어제 온 비의 ${f}만큼이에요.`, `오늘 낮 기온은 ${p.x(p.int(14, 27))}도였어요.`, '오늘 온 비는 몇 mm일까요?'], v, unit: 'mm' }; }),
  mix('bounce', p => { const A = p.who(), h = p.dec(1.5, 9.5), f = p.pf(5), x = p.mul(h, f, '첫 번째로 튀어 오른 높이'), v = p.mul(x, f, '두 번째로 튀어 오른 높이'); return { q: [`${A('이')} 높이 ${h} m인 망루에서 공을 떨어뜨렸어요.`, `공은 떨어진 높이의 ${f}만큼 튀어 올라요.`, `공의 무게는 ${p.x(p.int(200, 600, 10))} g이에요.`, '공이 두 번째로 튀어 오른 높이는 몇 m일까요?'], v, unit: 'm' }; }),
  mix('stack', p => { const A = p.who(), a = p.dec(12.5, 32.5), n = p.int(3, 9), t = p.dec(45.5, 82.5), x = p.mul(a, n, '쌓은 상자의 높이'), v = p.add(x, t, '바닥에서 꼭대기까지'); return { q: [`${A('은')} 높이가 ${t} cm인 탁자 위에 상자를 쌓았어요.`, `상자 하나의 높이는 ${a} cm예요.`, `상자 하나의 무게는 ${p.x(p.dec(1.2, 4.8))} kg이에요.`, `상자를 ${n}개 쌓았어요.`, '바닥에서 맨 위 상자 꼭대기까지는 몇 cm일까요?'], v, unit: 'cm' }; }),
  mix('arrow', p => { const A = p.who(), n = p.int(20, 60, 2), f = p.pf(5), a = p.dec(18.5, 32.5), x = p.mul(n, f, '쓴 화살의 수'); p.need(x.int); const v = p.mul(x, a, '쓴 화살의 무게'); return { q: [`${A('은')} 화살 ${n}개를 들고 사냥을 나갔어요.`, `저녁까지 화살의 ${f}만큼을 썼어요.`, `화살 한 개의 무게는 ${a} g이에요.`, `화살통의 길이는 ${p.x(p.int(61, 85))} cm예요.`, '쓴 화살의 무게는 모두 몇 g일까요?'], v, unit: 'g' }; }),
  mix('herb', p => { const A = p.who(), a = p.mf(4, 5), n = p.int(3, 10), f = p.pf(6), x = p.mul(a, n, '캔 약초의 무게'), v = p.mul(x, f, '말린 약초의 무게'); return { q: [`${A('은')} 하루에 약초를 ${a} kg씩 캐요.`, `${n}일 동안 캔 약초를 모두 햇볕에 말렸어요.`, `약초를 말리면 처음 무게의 ${f}만큼이 돼요.`, `약초밭은 해발 ${p.x(p.int(310, 890, 10))} m에 있어요.`, '말린 약초의 무게는 모두 몇 kg일까요?'], v, unit: 'kg' }; }),
  mix('map', p => { const A = p.who(), s = p.dec(1.2, 4.8), a = p.dec(3.5, 9.5), f = p.pf(6), x = p.mul(a, s, '던전까지의 거리'), v = p.mul(x, f, '걸어온 거리'); return { q: [`지도에서 1 cm는 진짜 거리로 ${s} km예요.`, `지도에서 마을과 던전 사이는 ${a} cm예요.`, `${A('은')} 마을에서 던전까지 가는 길의 ${f}만큼을 걸었어요.`, `쉬는 시간은 ${p.x(p.int(15, 55, 5))}분이었어요.`, `${A('이')} 걸어온 거리는 몇 km일까요?`], v, unit: 'km' }; }),
  mix('milk', p => { const A = p.who(), a = p.dec(.15, .35, 2), n = p.int(2, 4), d = p.int(5, 14), x = p.mul(a, n, '하루에 마시는 양'), v = p.mul(x, d, `${d}일 동안 마신 양`); p.need(n.n !== d.n); return { q: [`${A('은')} 우유를 한 번에 ${a} L씩 마셔요.`, `하루에 ${n}번, ${d}일 동안 빠짐없이 마셨어요.`, `우유 한 병은 ${p.x(p.int(320, 480, 10))} G예요.`, `${A('이')} 마신 우유는 모두 몇 L일까요?`], v, unit: 'L' }; }),
  mix('wheat', p => { const a = p.int(20, 90, 5), y = p.dec(.4, 1.8), f = p.pf(6), A = p.who(), x = p.mul(a, y, '거둔 밀의 무게'), v = p.mul(x, f, '빻은 밀의 무게'); return { q: [`${A()}의 밀밭은 넓이가 ${a} m²예요.`, `올해는 1 m²에서 밀을 ${y} kg씩 거두었어요.`, `거둔 밀의 ${f}만큼을 방앗간에서 빻았어요.`, `방앗간은 마을에서 ${p.x(p.dec(2.1, 7.9))} km 떨어져 있어요.`, '방앗간에서 빻은 밀은 몇 kg일까요?'], v, unit: 'kg' }; }),
  mix('train', p => { const A = p.who(), a = p.mf(3, 4), f = p.pf(6), n = p.int(5, 12), x = p.mul(a, f, '하루에 검을 연습한 시간'), v = p.mul(x, n, '검을 연습한 시간'); return { q: [`${A('은')} 수련장에서 하루에 ${a}시간씩 수련해요.`, `수련 시간의 ${f}만큼은 검을 연습해요.`, `수련장에는 허수아비가 ${p.x(p.int(13, 25))}개 있어요.`, `${A('은')} ${n}일 동안 수련했어요.`, '검을 연습한 시간은 모두 몇 시간일까요?'], v, unit: '시간' }; }),
  mix('bread', p => { const A = p.who(), s = p.int(10, 25), a = p.dec(.2, .8), n = p.int(4, 12), x = p.mul(a, n, '쓴 밀가루'), v = p.sub(s, x, '남은 밀가루'); return { q: [`${A()}에게 밀가루가 ${s} kg 있어요.`, `빵 한 개를 만드는 데 밀가루가 ${a} kg 필요해요.`, `화덕은 ${p.x(p.int(180, 240, 5))}도로 달궈야 해요.`, `${A('은')} 빵을 ${n}개 만들었어요.`, '남은 밀가루는 몇 kg일까요?'], v, unit: 'kg' }; }),
  mix('horse', p => { const a = p.dec(4.5, 9.5), f = p.pf(6), n = p.int(3, 14), x = p.mul(a, f, '염소가 하루에 먹는 양'), v = p.mul(x, n, '염소가 먹은 양'); return { q: [`마구간의 말은 하루에 풀을 ${a} kg씩 먹어요.`, `염소는 하루에 말이 먹는 양의 ${f}만큼을 먹어요.`, `말의 키는 ${p.x(p.int(141, 169))} cm예요.`, `염소가 ${n}일 동안 먹는 풀은 모두 몇 kg일까요?`], v, unit: 'kg' }; }),
  mix('boat', p => { const A = p.who(), a = p.dec(4.5, 12.5), f = p.pf(5), t = p.mf(3, 4), x = p.mul(a, f, '물을 거슬러 가는 빠르기'), v = p.mul(x, t, '간 거리'); return { q: [`${A()}의 배는 잔잔한 물에서 한 시간에 ${a} km를 가요.`, `물을 거슬러 갈 때는 같은 시간에 그 거리의 ${f}만큼만 가요.`, `배에는 ${p.x(p.int(15, 28))}명이 탈 수 있어요.`, `${A('은')} ${t}시간 동안 물을 거슬러 갔어요.`, '배가 간 거리는 몇 km일까요?'], v, unit: 'km' }; }),
  mix('ribbon', p => { const A = p.who(), a = p.dec(2.5, 9.5), f = p.pf(5), k = p.int(4, 20), x = p.mul(a, f, '꾸민 리본의 길이'), v = p.mul(x, k, '꽃의 수'); p.need(v.int); return { q: [`${A('은')} 길이가 ${a} m인 리본의 ${f}만큼을 꽃으로 꾸미려고 해요.`, `리본 1 m를 꾸미는 데 꽃이 ${k}송이 필요해요.`, `꽃 한 송이의 값은 ${p.x(p.int(30, 90, 5))} G예요.`, '꽃은 모두 몇 송이 필요할까요?'], v, unit: '송이' }; }),
  mix('coin', p => { const A = p.who(), a = p.dec(1.2, 2.8), n = p.int(12, 45), f = p.pf(6), x = p.mul(a, n, '금화 탑의 높이'), v = p.mul(x, f, '은화 탑의 높이'); return { q: [`${A('은')} 두께가 ${a} mm인 금화를 ${n}개 쌓아 탑을 만들었어요.`, `은화로 쌓은 탑의 높이는 금화 탑의 ${f}만큼이에요.`, `금화 한 개의 무게는 ${p.x(p.dec(5.5, 9.5))} g이에요.`, '은화로 쌓은 탑의 높이는 몇 mm일까요?'], v, unit: 'mm' }; }),
  mix('tree', p => { const a = p.dec(2.5, 6.5), k = p.dec(1.2, 2.8), f = p.pf(6), x = p.mul(a, k, '느티나무의 높이'), v = p.mul(x, f, '감나무의 높이'); return { q: [`마을 어귀에 높이가 ${a} m인 소나무가 있어요.`, `느티나무의 높이는 소나무의 ${k}배예요.`, `감나무의 높이는 느티나무의 ${f}만큼이에요.`, `느티나무는 ${p.x(p.int(120, 350, 10))}살이에요.`, '감나무의 높이는 몇 m일까요?'], v, unit: 'm' }; }),
  mix('well', p => { const A = p.who(), a = p.dec(3.2, 7.8), n = p.int(5, 15), f = p.pf(6), r = p.rest(f, '쓰고 남은 부분'), x = p.mul(a, n, '길어 온 물의 양'), v = p.mul(x, r, '남은 물의 양'); return { q: [`${A('은')} 물이 ${a} L씩 들어가는 통으로 물을 ${n}번 길어 왔어요.`, `길어 온 물의 ${f}만큼을 밭에 뿌렸어요.`, `우물의 깊이는 ${p.x(p.int(16, 32))} m예요.`, '남은 물은 몇 L일까요?'], v, unit: 'L' }; }),
  mix('gem', p => { const A = p.who(), n = p.int(12, 60, 3), f = p.pf(6), g = p.pf(5), x = p.mul(n, f, '푸른 보석의 수'); p.need(x.int); const v = p.mul(x, g, '판 푸른 보석의 수'); p.need(v.int); return { q: [`${A('은')} 광산에서 보석을 ${n}개 캤어요.`, `캔 보석의 ${f}만큼은 푸른 보석이고, 나머지는 붉은 보석이에요.`, `${A('은')} 푸른 보석의 ${g}만큼을 시장에 팔았어요.`, `광산의 온도는 ${p.x(p.dec(8.5, 11.5))}도였어요.`, '시장에 판 푸른 보석은 몇 개일까요?'], v, unit: '개' }; }),
  mix('cart', p => { const A = p.who(), n = p.int(5, 18), a = p.dec(3.5, 12.5), f = p.pf(6), x = p.mul(a, n, '실은 짐의 무게'), v = p.mul(x, f, '내린 짐의 무게'); return { q: [`${A('은')} 수레에 ${a} kg짜리 자루를 ${n}개 실었어요.`, `여관 앞에서 실은 짐의 ${f}만큼을 내렸어요.`, `수레바퀴의 지름은 ${p.x(p.int(61, 95))} cm예요.`, '여관 앞에서 내린 짐은 몇 kg일까요?'], v, unit: 'kg' }; }),
  mix('fish', p => { const A = p.who(), B = p.who(), a = p.dec(2.4, 8.4), f = p.pf(6), k = p.dec(1.2, 2.8), x = p.mul(a, f, `${B('이')} 잡은 물고기`), v = p.mul(x, k, '필요한 소금'); return { q: [`${A('은')} 호수에서 물고기를 ${a} kg 잡았어요.`, `${B('은')} ${A('이')} 잡은 무게의 ${f}만큼을 잡았어요.`, `물고기 1 kg을 말리는 데 소금이 ${k}컵 필요해요.`, `호수의 깊이는 ${p.x(p.int(12, 40))} m예요.`, `${B('이')} 잡은 물고기를 모두 말리려면 소금이 몇 컵 필요할까요?`], v, unit: '컵' }; }),
  mix('fence', p => { const A = p.who(), a = p.dec(1.2, 3.8), n = p.int(6, 20), f = p.pf(6), r = p.rest(f, '아직 못 고친 부분'), x = p.mul(a, n, '울타리의 길이'), v = p.mul(x, r, '더 고칠 길이'); return { q: [`마을 울타리는 길이가 ${a} m인 나무판 ${n}개를 이어 만들었어요.`, `${A('은')} 울타리의 ${f}만큼을 고쳤어요.`, `못은 모두 ${p.x(p.int(150, 480, 10))}개 준비했어요.`, '앞으로 더 고쳐야 할 울타리는 몇 m일까요?'], v, unit: 'm' }; }),
  mix('soup', p => { const A = p.who(), a = p.pf(8), n = p.int(6, 24), f = p.pf(5), x = p.mul(a, n, '끓인 수프의 양'), v = p.mul(x, f, '손님이 먹은 수프'); return { q: [`${A('은')} 한 그릇에 ${a} L씩 담을 수 있게 수프를 끓였어요.`, `끓인 수프는 꼭 ${n}그릇이 나왔어요.`, `손님들이 수프의 ${f}만큼을 먹었어요.`, `냄비의 무게는 ${p.x(p.dec(2.5, 6.5))} kg이에요.`, '손님들이 먹은 수프는 몇 L일까요?'], v, unit: 'L' }; }),
  mix('tile', p => { const A = p.who(), a = p.mf(2, 4), n = p.int(8, 40), x = p.mul(a, a, '타일 한 장의 넓이'), v = p.mul(x, n, '타일을 붙인 넓이'); p.need(x.d <= 16); return { q: [`${A('은')} 한 변이 ${a} cm인 정사각형 타일을 바닥에 붙였어요.`, `타일은 겹치지 않게 모두 ${n}장 붙였어요.`, `타일을 붙이는 데 ${p.x(p.int(41, 95))}분이 걸렸어요.`, '타일을 붙인 곳의 넓이는 몇 cm²일까요?'], v, unit: 'cm²' }; }),
  mix('dragon', p => { const a = p.dec(12.5, 24.5), f = p.pf(5), k = p.pf(5), x = p.mul(a, f, '꼬리의 길이'), v = p.mul(x, k, '비늘이 단단한 부분'); return { q: [`옛 책에는 몸길이가 ${a} m인 용이 나와요.`, `용의 꼬리는 몸길이의 ${f}만큼이에요.`, `꼬리의 ${k}만큼은 단단한 비늘로 덮여 있어요.`, `용은 ${p.x(p.int(300, 900, 50))}년을 살았다고 해요.`, '꼬리에서 단단한 비늘로 덮인 부분은 몇 m일까요?'], v, unit: 'm' }; }),
  mix('gold', p => { const A = p.who(), n = p.int(600, 4800, 100), f = p.pf(6), g = p.pf(5), r = p.rest(f, '칼을 사고 남은 부분'), x = p.mul(n, r, '남은 골드'); p.need(x.int); const v = p.mul(x, g, '물약에 쓴 골드'); p.need(v.int); return { q: [`${A('은')} ${n} G를 모았어요.`, `모은 골드의 ${f}만큼으로 칼을 샀어요.`, `그리고 남은 골드의 ${g}만큼으로 물약을 샀어요.`, `칼의 길이는 ${p.x(p.int(71, 98))} cm예요.`, '물약을 사는 데 쓴 골드는 몇 G일까요?'], v, unit: 'G' }; }),
  mix('snow', p => { const a = p.dec(1.2, 4.8), t = p.mf(4, 4), h = p.dec(5.5, 18.5), x = p.mul(a, t, '새로 쌓인 눈'), v = p.add(h, x, '쌓인 눈의 높이'); return { q: [`얼음 동굴 앞에는 눈이 ${h} cm 쌓여 있었어요.`, `그 위로 눈이 한 시간에 ${a} cm씩 더 쌓였어요.`, `눈은 ${t}시간 동안 내렸어요.`, `동굴 안에는 고드름이 ${p.x(p.int(21, 60))}개 있어요.`, '이제 쌓인 눈의 높이는 몇 cm일까요?'], v, unit: 'cm' }; }),
  mix('lamp', p => { const n = p.int(5, 16), a = p.dec(.12, .48, 2), d = p.int(3, 10), x = p.mul(a, n, '하룻밤에 쓰는 기름'), v = p.mul(x, d, `${d}일 밤 동안 쓰는 기름`); p.need(n.n !== d.n); return { q: [`마을 거리에는 등불이 ${n}개 있어요.`, `등불 하나는 하룻밤에 기름을 ${a} L씩 써요.`, `등불과 등불 사이는 ${p.x(p.int(17, 35))} m예요.`, `${d}일 밤 동안 등불을 모두 켜려면 기름이 몇 L 필요할까요?`], v, unit: 'L' }; }),
  mix('bridge', p => { const a = p.dec(12.5, 48.5), f = p.pf(5), k = p.dec(1.2, 2.6), x = p.mul(a, k, '새 다리의 길이'), v = p.mul(x, f, '완성한 길이'); return { q: [`강에 놓인 옛 다리의 길이는 ${a} m예요.`, `새 다리는 옛 다리의 ${k}배 길이로 만들고 있어요.`, `지금까지 새 다리의 ${f}만큼을 완성했어요.`, `다리를 만드는 사람은 ${p.x(p.int(51, 90))}명이에요.`, '지금까지 완성한 새 다리는 몇 m일까요?'], v, unit: 'm' }; }),
  mix('honey', p => { const A = p.who(), B = p.who(), a = p.mf(4, 6), f = p.pf(6), n = p.int(2, 6), x = p.mul(a, n, '모은 꿀의 양'), v = p.mul(x, f, `${B('이')} 받은 꿀`); return { q: [`${A('은')} 벌통 하나에서 꿀을 ${a} L씩 얻었어요.`, `벌통은 모두 ${n}개예요.`, `${A('은')} 모은 꿀의 ${f}만큼을 ${B()}에게 나누어 주었어요.`, `벌통은 숲에서 ${p.x(p.dec(1.2, 3.8))} km 떨어진 곳에 있어요.`, `${B('이')} 받은 꿀은 몇 L일까요?`], v, unit: 'L' }; })
];
const MATH_KINDS = [M1, M2, M3];
function mathMake(stage, unit, seen = [], rnd = Math.random) {
  const all = MATH_KINDS[stage - 1].filter(k => !k.u || k.u === unit), fresh = all.filter(k => !seen.includes(k.id)), L = fresh.length ? fresh : all, k = L[Math.floor(rnd() * L.length)];   // 틀을 먼저 고르고, 맞는 숫자가 나올 때까지 다시 굴려요
  for (let t = 0; t < 4000; t++) {
    const p = new MKit(rnd, stage);
    try {
      const r = k.f(p), v = r.v, x = p.extra;
      if (x && [...p.used, v].some(u => u.n === x.n && u.d === x.d)) continue;   // 안 쓰는 숫자가 쓰는 숫자 · 답과 같은 값이면 헷갈려요
      const [a, op, b, label] = p.first, hint = r.hint || (label && !/^[㉠]$/.test(label) ? `먼저 구할 것 — ${label}: ${a} ${op} ${b}` : `먼저 ${label || '앞의 두 수'}부터 계산해요: ${a} ${op} ${b}`);
      return { id: k.id, stage, q: r.q, ans: [v.n, v.d], form: v.k === 'd' ? 'dec' : 'frac', unit: r.unit || '', hint, steps: p.steps, extra: x ? String(x) : '' };
    } catch (e) { if (!(e instanceof MRetry)) throw e; }
  }
  throw new Error('mathMake ' + stage + unit);
}
// 채점: in = { w, n, d } (분수 칸) 또는 { t } (소수 칸). 'ok' 맞음 · 'reduce' 값은 맞고 약분 전 · 'no' 틀림 · 'empty' 아직 덜 적음
function mathCheck(p, a) {
  const [N, D] = p.ans; let n, d;
  if (p.form === 'dec') { const t = String(a.t || ''); if (!/^\d{1,7}(\.\d{1,6})?$/.test(t)) return 'empty'; const [i, f = ''] = t.split('.'); n = +(i + f); d = 10 ** f.length; return n * D === N * d ? 'ok' : 'no'; }
  const w = String(a.w || ''), s = String(a.n || ''), b = String(a.d || '');
  if (!s && !b) { if (!w) return 'empty'; n = +w; d = 1; } else { if (!s || !b || !+b) return 'empty'; d = +b; n = +w * d + +s; }
  if (n * D !== N * d) return 'no';
  return s && (mGcd(+s, d) > 1 || (w && +s >= d)) ? 'reduce' : 'ok';
}
