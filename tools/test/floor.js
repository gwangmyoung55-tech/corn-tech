// ⑨ 바닥 함정 그림: 자른 조각 자료 · 굽기(웅덩이마다 한 번) · 그리는 자리 · 늦은 로딩 · 작은 웅덩이 · 둥근 웅덩이 · 그림 없을 때 · 방 캡처
// node tools/test/floor.js [data,bake,draw,late,tiny,wave,round,fallback,shots]
const { chromium } = require('playwright'); const fs = require('fs');
const src = fs.readFileSync('/home/user/dungeon-breaker/index.html', 'utf8').replace('</body>', '<script>window.__d={get G(){return G},newGame,makeEnemy,enterRoom};</script></body>');
fs.writeFileSync('/home/user/dungeon-breaker/_fuzz.html', src);
const OUT = '/tmp/db-test/floor/'; fs.mkdirSync(OUT, { recursive: true });
const PARTS = (process.argv[2] || 'data,bake,draw,late,tiny,wave,round,fallback,shots').split(',');
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  const fail = m => { errs.push(m); console.log('FAIL', m); };
  await pg.goto('file:///home/user/dungeon-breaker/_fuzz.html'); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload(); await pg.waitForTimeout(800);
  const k = pg.keyboard, W = ms => pg.waitForTimeout(ms), ev = (f, a) => pg.evaluate(f, a), SCv = 2 / 3;
  await k.press('Enter'); await W(300);

  if (PARTS.includes('data')) {
    const d = await ev(async () => {
      if (typeof FLOOR_DATA !== 'object') return { err: 'FLOOR_DATA 없음' };
      const im = new Image(); im.src = FLOOR_DATA.img; await new Promise(r => { im.onload = r; im.onerror = r; setTimeout(r, 3000); });
      return { D: FLOOR_DATA, iw: im.naturalWidth, ih: im.naturalHeight };
    });
    if (d.err) fail(d.err);
    else {
      if (!(d.iw > 0)) fail('floor.png 안 불러짐');
      for (const kind of ['lava', 'ice']) {
        const K = d.D[kind]; if (!K) { fail(kind + ' 없음'); continue; }
        const rs = [K.rim, K.mask, K.pat, ...(K.round || [])];
        if (!K.round || K.round.length !== 3) fail(kind + ' round 3개 아님');
        for (const r of rs) if (!r || r[0] < 0 || r[1] < 0 || r[0] + r[2] > d.iw || r[1] + r[3] > d.ih) fail(kind + ' 조각이 아틀라스 밖 ' + JSON.stringify(r));
        if (K.rim[2] !== K.mask[2] || K.rim[3] !== K.mask[3]) fail(kind + ' rim · mask 크기 다름');
        if (!(K.L > 0 && K.R > 0 && K.L + K.R < K.rim[2])) fail(kind + ' L · R 이상 ' + K.L + ' ' + K.R);
        if (!['inL', 'inR', 'inT', 'inB'].every(k => K[k] > 0) || K.inL + K.inR >= K.rim[2] || K.inT + K.inB >= K.rim[3]) fail(kind + ' 안쪽 두께 이상 ' + [K.inL, K.inR, K.inT, K.inB]);
        if (!(K.b0 > 0 && K.b0 < K.b1 && K.b1 <= K.rim[3] && K.b1 - K.b0 >= 3 && K.b1 - K.b0 <= 10)) fail(kind + ' b0 · b1 이상 ' + K.b0 + ' ' + K.b1);
        (K.round || []).forEach((r, i) => { if (r[2] !== [48, 80, 120][i]) fail(kind + ' round 폭 ' + r[2]); if (Math.abs(r[2] / r[3] - 2.22) >= .1) fail(kind + ' round 비율 ' + (r[2] / r[3]).toFixed(2)); });
        console.log('data', kind, JSON.stringify({ rim: K.rim, pat: K.pat, L: K.L, R: K.R, b0: K.b0, b1: K.b1 }));
      }
    }
  }

  // 던전 들어가기 (용암 · 얼음) + 방 찾기 (지도에 없으면 넣어서)
  const goDungeon = async id => { const dg = await ev(id => DUNGEONS.findIndex(D => D.id === id), id); await ev(dg => { TOWN.dg = dg; TOWN.diff = 0; __d.newGame(); }, dg); await W(500); };
  const goRoom = rid => ev(rid => { const G = __d.G; let r = G.rooms.find(r => r.id === rid);
    if (!r) { r = { ...DUNGEON.rooms.find(r => r.id === rid), cleared: false, visited: false }; G.rooms.push(r); }
    __d.enterRoom(r, 'R'); G.waveBanner = 0; G.enemies = []; G.p.hp = 9999; G.p.ivx = G.p.ivy = 0; G.tut = null; return G[rid[0] === 'i' ? 'ice' : 'lava'].length; }, rid);
  const bakeCheck = async (rid, kind) => {
    FLOOR_BAKES0 = await ev(() => typeof FLOOR === 'object' ? FLOOR.bakes : -1);
    const n = await goRoom(rid); await W(1500);
    const r1 = await ev(kind => { const G = __d.G; return { bakes: FLOOR.bakes, pools: G[kind].map(q => {
      const c = q._fb; if (!c) return null; const g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data, at = (x, y) => d[(y * c.width + x) * 4 + 3];
      let mid = 255; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) mid = Math.min(mid, at((c.width >> 1) + x, (c.height >> 1) + y));
      return { w: c.width, h: c.height, ew: Math.round((q.x1 - q.x0) * SC), eh: Math.round((q.y1 - q.y0) * SC), mid, corner: at(0, 0) }; }) }; }, kind);
    await W(1000); const bakes2 = await ev(() => FLOOR.bakes);
    if (r1.bakes - FLOOR_BAKES0 !== n) fail(`${rid} 굽기 ${r1.bakes - FLOOR_BAKES0}번 (웅덩이 ${n}개)`);
    if (bakes2 !== r1.bakes) fail(`${rid} 프레임마다 다시 구움 ${r1.bakes}→${bakes2}`);
    r1.pools.forEach((p, i) => { if (!p) return fail(`${rid}#${i} 구운 그림 없음`);
      if (p.w !== p.ew || p.h !== p.eh) fail(`${rid}#${i} 크기 ${p.w}x${p.h} ≠ ${p.ew}x${p.eh}`);
      if (p.mid !== 255) fail(`${rid}#${i} 가운데가 비어 있음 ${p.mid}`); if (p.corner !== 0) fail(`${rid}#${i} 모서리가 차 있음 ${p.corner}`); });
    console.log('bake', rid, n, JSON.stringify(r1.pools));
  };
  let FLOOR_BAKES0 = 0;

  if (PARTS.includes('bake')) {
    await goDungeon('lava'); await bakeCheck('l2', 'lava'); await bakeCheck('l5', 'lava');
    await goDungeon('ice'); await bakeCheck('i1', 'ice'); await bakeCheck('i3', 'ice');
  }

  if (PARTS.includes('draw')) {
    await goDungeon('lava'); await goRoom('l5'); await W(300);
    const r = await ev(() => { const G = __d.G, q = G.lava[0]; G.p.x = (q.x0 + q.x1) / 2 + 200; G.camX = 37; const fr = floorPool('lava', q, G.camX, 1); return { fr, q: { x0: q.x0, x1: q.x1, y0: q.y0, y1: q.y1 }, cam: G.camX }; });
    const { fr, q, cam } = r, near = (a, b) => Math.abs(a - b) <= 1;
    if (!fr) fail('draw: floorPool null');
    else {
      if (!near(fr.x, Math.round((q.x0 - cam) * SCv) / SCv) || !near(fr.w, q.x1 - q.x0) || !near(fr.y, q.y0) || !near(fr.h, q.y1 - q.y0)) fail('draw 자리 ' + JSON.stringify(r));
      console.log('draw', JSON.stringify(r));
    }
    await W(300); await pg.screenshot({ path: OUT + 'draw_l5.png' });
    const px = await ev(() => { const G = __d.G, q = G.lava[0], cx = (q.x0 + q.x1) / 2 - G.camX, cy = (q.y0 + q.y1) / 2, c = document.querySelector('canvas'), s = c.width / 960;
      if (cx < 20 || cx > 940) return null; const d = c.getContext('2d').getImageData(Math.round(cx * s), Math.round(cy * s), 1, 1).data; return [d[0], d[1], d[2]]; });
    if (px && !(px[0] > 150 && px[0] > px[1] && px[1] > px[2])) fail('draw 화면 가운데가 용암 색 아님 ' + px);
    console.log('draw px', px);
  }

  if (PARTS.includes('late')) {
    await goDungeon('lava');
    const b0 = await ev(() => { window.__fimg = FLOOR.img; FLOOR.img = new Image(); return FLOOR.bakes; });
    const n = await goRoom('l4'); await W(500);
    const b1 = await ev(() => FLOOR.bakes);
    if (b1 !== b0) fail(`late: 그림 없는데 구움 ${b0}→${b1}`);
    await ev(() => { FLOOR.img = window.__fimg; }); await W(500);
    const b2 = await ev(() => FLOOR.bakes);
    if (b2 - b1 !== n) fail(`late: 로딩 뒤 굽기 ${b2 - b1}번 (웅덩이 ${n}개)`);
    console.log('late', b0, b1, b2, 'pools', n);
  }

  if (PARTS.includes('tiny')) {
    const r = await ev(() => [floorBake('lava', 20, 12), floorBake('ice', 40, 30), floorBake('lava', 300, 200)].map(c => c.width + 'x' + c.height));
    if (r.join() !== '20x12,40x30,300x200') fail('tiny 크기 ' + r);
    console.log('tiny', r.join());
  }

  if (PARTS.includes('wave')) {   // 키 큰 웅덩이는 옆 가장자리가 살짝 물결쳐요 (자로 그은 네모처럼 안 보이게), 낮은 웅덩이는 그대로
    const r = await ev(() => [['lava', 113, 108], ['ice', 160, 108], ['lava', 440, 47]].map(([k, w, h]) => {
      const c = floorBake(k, w, h, 3), d = c.getContext('2d').getImageData(0, 0, w, h).data, xs = [];
      for (let y = Math.floor(h * .3); y < Math.ceil(h * .7); y++) { let x = 0; while (x < w && d[(y * w + x) * 4 + 3] === 0) x++; xs.push(x); }
      return { k, w, h, span: Math.max(...xs) - Math.min(...xs), maxIn: Math.max(...xs) }; }));
    for (const q of r) {
      if (q.h > 80 && q.span < 2) fail(`wave: ${q.k} ${q.w}x${q.h} 옆이 곧음 (흔들림 ${q.span})`);
      if (q.maxIn > 8) fail(`wave: ${q.k} ${q.w}x${q.h} 옆이 너무 안으로 들어감 ${q.maxIn}`);
    }
    console.log('wave', JSON.stringify(r));
  }

  if (PARTS.includes('round')) {
    await goDungeon('lava'); await goRoom('l1');
    const r = await ev(() => { const G = __d.G; G.lava = G.lava.filter(q => !q.r); lavaSpot(500, 400, 60, 5); const q = G.lava.find(q => q.r); q.t = 1; return floorPool('lava', q, 0, .5); });
    const near = (a, b) => Math.abs(a - b) <= 1;
    if (!r || !near(r.w, 120) || !near(r.h, 54) || !near(r.x + r.w / 2, 500) || !near(r.y + r.h / 2, 400)) fail('round 자리 ' + JSON.stringify(r));
    console.log('round', JSON.stringify(r));
  }

  if (PARTS.includes('fallback')) {
    const r = await ev(() => { const keep = FLOOR.img; FLOOR.img = new Image(); const ok = floorReady(), q = { x0: 100, x1: 300, y0: 306, y1: 468, life: Infinity, seed: 1 };
      const fr = floorPool('lava', q, 0, 1); FLOOR.img = keep; return { ok, fr }; });
    if (r.ok !== false || r.fr !== null) fail('fallback ' + JSON.stringify(r));
    console.log('fallback', JSON.stringify(r));
  }

  if (PARTS.includes('shots')) {
    for (const dg of ['ice', 'lava']) {
      await goDungeon(dg);
      const ids = await ev(kind => { const G = __d.G, ids = DUNGEON.rooms.filter(r => r[kind]).map(r => r.id), fl = G.rooms.find(r => /b$/.test(r.id) && r[kind]); return fl ? [...ids, fl.id] : ids; }, dg);
      for (const rid of ids) {
        const n = await ev(rid => { const G = __d.G; let r = G.rooms.find(r => r.id === rid); if (!r) { r = { ...DUNGEON.rooms.find(r => r.id === rid), cleared: false, visited: false }; G.rooms.push(r); }
          __d.enterRoom(r, 'R'); G.waveBanner = 0; G.enemies = []; G.p.hp = 9999; G.p.ivx = G.p.ivy = 0; G.tut = null;
          const L = G.ice.concat(G.lava).filter(q => !q.r); if (L[0]) { G.p.x = (L[0].x0 + L[0].x1) / 2; G.p.y = CFG.floorTop; } return L.length; }, rid);
        await W(700); await pg.screenshot({ path: OUT + `${dg}_${rid}.png` });
        const rects = await ev(() => { const G = __d.G; return G.ice.concat(G.lava).filter(q => !q.r).map(q => [Math.round(q.x0 - G.camX), q.y0, q.x1 - q.x0, q.y1 - q.y0]); });
        console.log('shot', dg, rid, 'pools', n, 'screen', JSON.stringify(rects));
      }
      await ev(kind => { const G = __d.G, p = G.p; G.ice = G.ice.filter(q => !q.r); G.lava = G.lava.filter(q => !q.r); p.x = 700; p.y = CFG.floorTop;
        const f = kind === 'ice' ? iceSpot : lavaSpot; [[G.camX + 200, 360, 30], [G.camX + 420, 420, 46], [G.camX + 650, 380, 60], [G.camX + 820, 440, 90]].forEach(([x, y, r]) => f(x, y, r, 30)); }, dg);
      await W(600); await pg.screenshot({ path: OUT + `spots_${dg}.png` });
    }
  }

  console.log('ERRORS', errs); await b.close();
})();
