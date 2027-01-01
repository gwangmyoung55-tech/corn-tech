// 던전 브레이커 — 염색: 머리 · 겉옷 · 포인트 색 (자료 · 저장 정리 · 사기 · 칠하기)
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요. (void.js 다음, save.js 앞 — 고르는 창은 mirror.js)
/* ───────── 색 ───────── */
const DYE_K = ['h', 'c', 'p'];   // 머리 · 겉옷 · 포인트 (부위 그림 값 80 · 160 · 240)
// 한 가지 색 → 그늘에서 빛까지: [밝기(1 = 그 부위의 보통 밝기), 색]
const dyeHex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const dyeRamp = c => { const f = k => '#' + dyeHex(c).map(v => Math.round(k < 0 ? v * -k : v + (255 - v) * k).toString(16).padStart(2, '0')).join(''); return [[0, f(-.12)], [1, c], [1.6, f(.45)]]; };
const dyeOne = (n, col) => ({ n, col, r: dyeRamp(col) });
const DYES = {
  black: dyeOne('검정', '#2c2a35'), blond: dyeOne('금발', '#d9a93f'), silver: dyeOne('은발', '#b9c0cf'), red: dyeOne('빨강', '#b2402c'), blue: dyeOne('파랑', '#3f62b5'), pink: dyeOne('분홍', '#d77a9c'),
  c_red: dyeOne('빨강', '#a83238'), c_green: dyeOne('초록', '#3c8049'), c_purple: dyeOne('보라', '#7446a3'), c_black: dyeOne('검정', '#33333d'), c_white: dyeOne('흰색', '#c9ccd4'), c_orange: dyeOne('주황', '#c96f2b'), c_teal: dyeOne('청록', '#25868c'), c_pink: dyeOne('분홍', '#c9688f'),
  p_blue: dyeOne('파랑', '#2f62cf'), p_green: dyeOne('초록', '#37a052'), p_gold: dyeOne('금색', '#e0aa2c'), p_purple: dyeOne('보라', '#8a48c9'), p_white: dyeOne('흰색', '#dfe2ea'), p_black: dyeOne('검정', '#383842'), p_sky: dyeOne('하늘', '#4fb5dd'), p_orange: dyeOne('주황', '#e2742a'),
  // 특별한 색: 그늘과 빛의 색이 달라요. a = 업적 · g = 골드
  frost: { n: '서리', col: '#7fc4ee', r: [[0, '#0d1440'], [.6, '#2c4fa0'], [1, '#7fc4ee'], [1.5, '#f0fcff']], a: 'dg_ice' },
  flame: { n: '불꽃', col: '#e2561c', r: [[0, '#24060a'], [.6, '#8c1a16'], [1, '#e2561c'], [1.5, '#ffe45e']], a: 'dg_lava' },
  star: { n: '별빛', col: '#9a7fd0', r: [[0, '#140c38'], [.6, '#4a349a'], [1, '#9a7fd0'], [1.5, '#fff0b4']], a: 'dg_spire' },
  sakura: { n: '벚꽃', col: '#ee93b6', r: [[0, '#3a0c2c'], [.6, '#a03a70'], [1, '#ee93b6'], [1.5, '#fff0f4']], g: 100000 },
  gold: { n: '황금', col: '#dba030', r: [[0, '#2a1406'], [.6, '#86500f'], [1, '#dba030'], [1.5, '#fff6b8']], g: 300000 },
  abyss: { n: '심연', col: '#1d7f86', r: [[0, '#040408'], [.6, '#0e2c38'], [1, '#1d7f86'], [1.5, '#7dfbe6']], a: 'stamp30' },
};
const DYE_LIST = {
  h: ['black', 'blond', 'silver', 'red', 'blue', 'pink'],
  c: ['c_red', 'c_green', 'c_purple', 'c_black', 'c_white', 'c_orange', 'c_teal', 'c_pink'],
  p: ['p_blue', 'p_green', 'p_gold', 'p_purple', 'p_white', 'p_black', 'p_sky', 'p_orange'],
};
const DYE_SP = ['frost', 'flame', 'star', 'sakura', 'gold', 'abyss'];   // 세 부위 모두에 써요
const DYE_LOCK = {};   // '<캐릭터>/<갈래>': 'h' — 깨끗이 안 나뉘어서 원래 색으로 두는 부위 (지금은 없어요)
const DYE_PART = {
  aren: { h: '머리', c: '윗옷', p: '목도리' }, 'aren/wind': { h: '머리', c: '코트', p: '목도리 · 띠' }, 'aren/heavy': { h: '머리', c: '옷', p: '목도리' },
  mujin: { h: '머리', c: '윗옷', p: '허리띠' }, 'mujin/shade': { h: '머리', c: '옷', p: '허리띠' }, 'mujin/frenzy': { h: '머리', c: '옷', p: '허리띠' },
  serin: { h: '머리', c: '망토', p: '가죽옷' }, 'serin/bow': { h: '머리', c: '옷 · 두건', p: '가죽' }, 'serin/xbow': { h: '머리', c: '옷', p: '가죽 · 장화' },
};
const dyeName = (cls, job, k) => (DYE_PART[cls + '/' + job] || DYE_PART[cls])[k];
const dyeHas = (k, id) => typeof id === 'string' && (DYE_LIST[k].includes(id) || DYE_SP.includes(id));
/* ───────── 저장 ───────── */
function cleanDye(o) { const d = {}; if (o && typeof o === 'object') for (const k of DYE_K) if (dyeHas(k, o[k])) d[k] = o[k]; return d; }   // 칸마다 고른 색 (없으면 원래 색)
function cleanDyes(o) { const d = {}; if (o && typeof o === 'object') for (const id of DYE_SP) if (DYES[id].g && o[id]) d[id] = 1; return d; }   // 골드로 산 색 (모든 캐릭터가 함께)
const dyeOwn = id => { const q = DYES[id]; return !!q && (q.a ? !!SAVE.ach[q.a] : q.g ? !!SAVE.dyes[id] : true); };
function dyeBuy(sl, id) {
  const q = DYES[id]; if (!sl || !q || !q.g || dyeOwn(id) || sl.gold < q.g) return false;
  sl.gold -= q.g; SAVE.dyes[id] = 1; writeSave(); return true;
}
// 이 캐릭터를 그릴 때 쓸 색. 모두 원래 색이면 null
function dyeOf(sl) {
  if (!sl || !sl.dye) return null; const no = DYE_LOCK[sl.cls + '/' + (sl.job || '')] || ''; let d = null;
  for (const k of DYE_K) if (sl.dye[k] && !no.includes(k)) (d || (d = {}))[k] = sl.dye[k];
  return d;
}
/* ───────── 칠하기: 보이는 칸만 처음 그릴 때 칠해서 간직해요 ─────────
   부위 그림이 없거나 픽셀을 못 읽는 곳(파일로 바로 연 화면)이면 null → 부르는 쪽이 원래 그림을 그려요 */
const DYE_IMG = {}, DYE_CACHE = new Map(), DYE_Q = {}, DYE_KEEP = 360;
let DYE_OFF = false;
for (const id of ORDER) { DYE_IMG[id] = new Image(); DYE_IMG[id].src = `img/dye_${id}.png`; }
for (const id of [...CUTS, ...JOB_CUTS]) { DYE_IMG['cut_' + id] = new Image(); DYE_IMG['cut_' + id].src = `img/dye_cut_${id}.png`; }
const dyeReady = im => !!im && im.complete && im.naturalWidth > 0;
let DYE_PAD = null;
function dyePix(im, x, y, w, h) {   // 그림 한 조각의 픽셀
  if (!DYE_PAD) DYE_PAD = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const c = DYE_PAD.canvas; if (c.width < w) c.width = w; if (c.height < h) c.height = h;
  DYE_PAD.clearRect(0, 0, w, h); DYE_PAD.drawImage(im, x, y, w, h, 0, 0, w, h); return DYE_PAD.getImageData(0, 0, w, h);
}
const dyePart = v => Math.round(v / 80);
// 그 모습의 부위마다 보통 밝기 (밝은 쪽 60%째). 칸마다 재면 움직일 때 색이 깜빡여서, 모습마다 한 번만 재요
function dyeNorm(key, a, m) {
  if (DYE_Q[key]) return DYE_Q[key]; const v = [[], [], [], []];
  for (let i = 0; i < a.length; i += 4) { const r = dyePart(m[i]); if (r && a[i + 3] > 100) v[r].push(Math.max(a[i], a[i + 1], a[i + 2])); }
  return DYE_Q[key] = v.map(q => q.length ? Math.max(40, q.sort((x, y) => x - y)[Math.floor(q.length * .6)]) : 128);
}
const DYE_LUT = {};
function dyeLut(id) {   // 밝기 0 ~ 1.6을 64칸으로 미리 계산
  if (DYE_LUT[id]) return DYE_LUT[id]; const R = DYES[id].r.map(([t, c]) => [t, dyeHex(c)]), L = [];
  for (let i = 0; i <= 64; i++) { const t = i / 40; let k = 1; while (k < R.length - 1 && t > R[k][0]) k++; const [t0, a] = R[k - 1], [t1, b] = R[k], f = clamp((t - t0) / (t1 - t0), 0, 1); L.push(a.map((v, j) => v + (b[j] - v) * f)); }
  return DYE_LUT[id] = L;
}
function dyeMake(key, im, mk, x, y, w, h, d, norm) {
  const hit = DYE_CACHE.get(key); if (hit) { DYE_CACHE.delete(key); DYE_CACHE.set(key, hit); return hit; }
  if (DYE_OFF || !dyeReady(im) || !dyeReady(mk) || im.naturalWidth !== mk.naturalWidth || im.naturalHeight !== mk.naturalHeight) return null;
  try {
    const m = dyePix(mk, x, y, w, h).data, q = norm(), px = dyePix(im, x, y, w, h), a = px.data, L = [null, ...DYE_K.map(k => d[k] ? dyeLut(d[k]) : null)];
    for (let i = 0; i < a.length; i += 4) {
      const r = dyePart(m[i]), l = L[r]; if (!l || !a[i + 3]) continue;
      const c = l[Math.min(64, Math.round(Math.max(a[i], a[i + 1], a[i + 2]) / q[r] * 40))]; a[i] = c[0]; a[i + 1] = c[1]; a[i + 2] = c[2];
    }
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(px, 0, 0);
    DYE_CACHE.set(key, c); if (DYE_CACHE.size > DYE_KEEP) DYE_CACHE.delete(DYE_CACHE.keys().next().value);
    return c;
  } catch (e) { DYE_OFF = true; return null; }   // 픽셀을 못 읽는 곳
}
const dyeTag = d => DYE_K.map(k => d[k] || '').join('.');
const DYE_LOOK = /^(wind|heavy|shade|frenzy|bow|xbow)_/;
function dyeCell(id, row, i, d) {   // 물든 칸 하나 (SHEETS 칸과 같은 크기)
  const f = SHEETS[id] && SHEETS[id][row] && SHEETS[id][row][i]; if (!d || !f || !DYE_IMG[id]) return null;
  const im = IMGS[id], mk = DYE_IMG[id], look = (DYE_LOOK.exec(row) || [''])[0], n = id + '/' + look;
  return dyeMake(`${id}/${f[0]},${f[1]},${f[2]},${f[3]}/${dyeTag(d)}`, im, mk, f[0], f[1], f[2], f[3], d,
    () => DYE_Q[n] || (([x, y, w, h]) => dyeNorm(n, dyePix(im, x, y, w, h).data, dyePix(mk, x, y, w, h).data))((SHEETS[id][look + 'idle'] || SHEETS[id].idle)[0]));
}
function dyeCut(cid, d) {   // 물든 컷인 그림 한 장 (cid: 'aren' · 'aren_wind' …)
  const im = IMGS['cut_' + cid], mk = DYE_IMG['cut_' + cid]; if (!d || !dyeReady(im) || !mk) return null; const w = im.naturalWidth, h = im.naturalHeight, n = 'cut_' + cid;
  return dyeMake(`${n}/${dyeTag(d)}`, im, mk, 0, 0, w, h, d, () => DYE_Q[n] || dyeNorm(n, dyePix(im, 0, 0, w, h).data, dyePix(mk, 0, 0, w, h).data));
}
