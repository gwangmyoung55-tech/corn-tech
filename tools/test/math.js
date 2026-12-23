// 수학 문제 만들기 · 채점: node tools/test/math.js [개수=10000] — 브라우저 없이 돌아요. 마지막 줄 ERRORS []
const fs = require('fs'), path = require('path'), vm = require('vm'), N = +process.argv[2] || 10000;
const C = vm.createContext({}); vm.runInContext(fs.readFileSync(path.join(__dirname, '../../js/math.js'), 'utf8') + ';this.K = MATH_KINDS;', C);
const errs = [], bad = (m, p) => { if (errs.length < 12) errs.push(m + ' ' + (p ? JSON.stringify(p) : '')); };
// 게임 코드와 따로 만든 계산: 적힌 글자를 다시 읽어 BigInt로
const num = s => { s = s.replace(/[{}]/g, ''); let m; if ((m = s.match(/^(?:(\d+) )?(\d+)\/(\d+)$/))) return [BigInt(m[1] || 0) * BigInt(m[3]) + BigInt(m[2]), BigInt(m[3])]; const [i, f = ''] = s.split('.'); return [BigInt(i + f), 10n ** BigInt(f.length)]; };
const eq = (a, b) => a[0] * b[1] === b[0] * a[1], T = '(\\{[^}]*\\}|\\d+(?:\\.\\d+)?)', STEP = new RegExp(`^${T} ([×+−]) ${T} = ${T}(?: = ${T})?(?: \\(.*\\))?$`), ALL = /\{[^}]*\}|\d+(?:\.\d+)?/g;
let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
for (const [st, u] of [[1, 'f'], [1, 'd'], [2, 'f'], [3, 'f']]) {
  const uniq = new Set(), kinds = {}, forms = {}; let long = 0;
  for (let i = 0; i < N; i++) {
    const p = C.mathMake(st, u, [], rnd), txt = p.q.join(' '), inQ = txt.replace(/(cm|m)²/g, '').match(ALL).map(num), known = inQ.slice(), usedQ = new Set(); known.push([1n, 1n]);
    uniq.add(txt); kinds[p.id] = (kinds[p.id] || 0) + 1; forms[p.form] = (forms[p.form] || 0) + 1; let last = null;
    for (const s of p.steps) {
      const m = s.match(STEP); if (!m) { bad('풀이 모양', s); break; }
      const a = num(m[1]), b = num(m[3]), c = num(m[5] || m[4]), r = m[2] === '×' ? [a[0] * b[0], a[1] * b[1]] : [m[2] === '+' ? a[0] * b[1] + b[0] * a[1] : a[0] * b[1] - b[0] * a[1], a[1] * b[1]];
      if (!eq(r, c) || !eq(num(m[4]), c)) bad('풀이 계산', p); for (const v of [a, b]) { if (!known.some(k => eq(k, v))) bad('글에 없는 수를 씀', p); inQ.forEach((k, j) => { if (eq(k, v)) usedQ.add(j); }); } known.push(c); last = c;
    }
    const A = [BigInt(p.ans[0]), BigInt(p.ans[1])]; if (!last || !eq(last, A) || A[0] <= 0n) bad('답', p);
    const free = inQ.filter((k, j) => !usedQ.has(j)); if (st < 3 ? free.length && !/^[㉠㉡]/.test(txt) : !p.extra || !free.some(k => eq(k, num(p.extra))) || free.some(k => !eq(k, num(p.extra)) && !eq(k, [1n, 1n]))) bad('안 쓰는 숫자', p);
    if (st === 3 && (p.q.length < 4 || p.q.length > 5 || p.steps.length < 2)) bad('문장 수', p); for (const l of p.q) long = Math.max(long, l.length);
    if (/undefined|NaN|null/.test(JSON.stringify(p))) bad('글', p); if (p.form === 'dec' && 1000 % p.ans[1]) bad('소수 자리', p); if (p.form === 'frac' && p.ans[1] > 60) bad('분모', p);
    for (const s of txt.match(ALL)) { const f = s.match(/(\d+)\/(\d+)\}/); if (f && (+f[1] >= +f[2] || +f[2] > 20)) bad('분수 모양', p); if (/\.\d*0$/.test(s)) bad('끝 0', p); }
    const D = p.form === 'dec' ? { t: C.mathShow ? '' : (() => { const k = 1000 / p.ans[1] * p.ans[0], s = String(k).padStart(4, '0'); return s.slice(0, -3) + '.' + s.slice(-3); })() } : { w: '', n: String(p.ans[0]), d: String(p.ans[1]) };
    if (C.mathCheck(p, D) !== 'ok') bad('정답 채점', p); const W = p.form === 'dec' ? { t: String(p.ans[0] + 7) } : { n: String(p.ans[0] + 1), d: String(p.ans[1]) }; if (C.mathCheck(p, W) !== 'no' && (p.ans[0] + 7) * p.ans[1] !== p.ans[0]) bad('오답 채점', p);
  }
  if (Object.keys(kinds).length !== C.K[st - 1].filter(k => !k.u || k.u === u).length) bad('안 나오는 틀 ' + st + u, C.K[st - 1].map(k => k.id).filter(k => !kinds[k])); const few = Object.entries(kinds).sort((a, b) => a[1] - b[1])[0];
  console.log(`${st}단계 ${u}: 틀 ${Object.keys(kinds).length} · ${N}개 중 서로 다른 문제 ${uniq.size} · 가장 드문 틀 ${few} · 답 ${JSON.stringify(forms)} · 가장 긴 줄 ${long}자`);
}
const F = { form: 'frac', ans: [9, 4] }, Q = (p, a, w) => { const r = C.mathCheck(p, a); if (r !== w) bad(`채점 ${JSON.stringify(a)} → ${r}, ${w}`); };
Q(F, { n: '9', d: '4' }, 'ok'); Q(F, { w: '2', n: '1', d: '4' }, 'ok'); Q(F, { w: '2', n: '2', d: '8' }, 'reduce'); Q(F, { n: '18', d: '8' }, 'reduce'); Q(F, { w: '1', n: '5', d: '4' }, 'reduce'); Q(F, { n: '9', d: '0' }, 'empty'); Q(F, { n: '9' }, 'empty'); Q(F, {}, 'empty'); Q(F, { w: '2' }, 'no');
Q({ form: 'frac', ans: [6, 1] }, { w: '6' }, 'ok'); const E = { form: 'dec', ans: [21, 5] }; Q(E, { t: '4.2' }, 'ok'); Q(E, { t: '4.20' }, 'ok'); Q(E, { t: '42' }, 'no'); Q(E, { t: '4.' }, 'empty'); Q(E, { t: '' }, 'empty');
const seen = []; for (let i = 0; i < 300; i++) { const p = C.mathMake(3, 'f', seen, rnd); if (seen.includes(p.id)) bad('최근 틀이 또 나옴'); seen.push(p.id); if (seen.length > 10) seen.shift(); }
if (process.argv[3]) { const o = []; for (const [st, u, t] of [[1, 'f', '1단계 분수'], [1, 'd', '1단계 소수'], [2, 'f', '2단계 섞기'], [3, 'f', '3단계 긴 문제']]) { o.push(`\n## ${t}\n`); const L = []; C.K[st - 1].filter(k => !k.u || k.u === u).forEach((k, i, a) => { const p = C.mathMake(st, u, a.filter(q => q !== k).map(q => q.id), rnd), s = v => v.replace(/\{(\d+) (.*?)\}/g, '$1과 $2').replace(/[{}]/g, ''); o.push(`${i + 1}. ${p.q.map(s).join(st === 2 ? ' / ' : ' ')}\n   - 풀이: ${p.steps.map(s).join(' → ')}${p.unit ? ` **${p.unit}**` : ''}`); }); } fs.writeFileSync(process.argv[3], '# 수학 문제 견본\n\n틀마다 하나씩 자동으로 뽑은 문제예요. 게임에서는 풀 때마다 숫자와 이름이 바뀌어요.\n' + o.join('\n') + '\n'); }
console.log('ERRORS ' + JSON.stringify(errs));
