// 다듬기 시험 (완성도 1번 묶음): 끝 화면 글자 겹침 · 보스 막대와 위 버튼 · 마을 설명 잘림 · 새 캐릭터 첫 탭
// node tools/test/polish.js [end,boss,town,tab]
const { chromium } = require('playwright'), fs = require('fs');
const R = '/home/user/dungeon-breaker';
fs.writeFileSync(R + '/_fuzz.html', fs.readFileSync(R + '/index.html', 'utf8'));
const ONLY = process.argv[2] ? process.argv[2].split(',') : null, on = k => !ONLY || ONLY.includes(k);
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = [], ok = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await pg.goto('file://' + R + '/_fuzz.html'); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload(); await pg.waitForTimeout(900);
  // 글자 상자 잡기: fn을 부르는 동안 mctx에 쓴 글자를 화면 좌표(960×540) 상자로 모아요
  await pg.evaluate(() => {
    window.__cap = fn => {
      const L = [], f0 = mctx.fillText, s0 = mctx.strokeText;
      const rec = (txt, x, y) => {
        const t = String(txt); if (!t.trim()) return;
        const m = mctx.getTransform(), size = +(/(\d+(?:\.\d+)?)px/.exec(mctx.font) || [0, 12])[1], w = mctx.measureText(t).width;
        const al = mctx.textAlign, x0 = al === 'center' ? x - w / 2 : al === 'right' || al === 'end' ? x - w : x;
        const bl = mctx.textBaseline, y0 = bl === 'top' ? y : bl === 'middle' ? y - size / 2 : bl === 'bottom' ? y - size : y - size * .8;
        const X = v => (m.a * v + m.e) / KX, Y = v => (m.d * v + m.f) / KX;
        L.push({ t, al, x0: X(x0), x1: X(x0 + w), y0: Y(y0), y1: Y(y0 + size * .98), key: t + '|' + Math.round(X(x0)) + '|' + Math.round(Y(y0)) });
      };
      mctx.fillText = function (t, x, y, mw) { rec(t, x, y); return f0.call(this, t, x, y, mw); };
      mctx.strokeText = function (t, x, y, mw) { rec(t, x, y); return s0.call(this, t, x, y, mw); };
      try { fn(); } finally { delete mctx.fillText; delete mctx.strokeText; }
      const seen = new Set(); return L.filter(q => !seen.has(q.key) && seen.add(q.key));
    };
    window.__hit = (a, b, tol = 2) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > tol && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > tol;
    window.__overlaps = L => { const o = []; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (__hit(L[i], L[j])) o.push(L[i].t + ' ⟷ ' + L[j].t); return o; };
  });

  // 1) 끝 화면: 글자끼리 겹치지 않고, 아래 HUD 띠(y 470) 위에 있어야 해요
  if (on('end')) {
    const r = await pg.evaluate(() => {
      const out = {}, drawAt = () => __cap(() => drawEnd(1));
      const chk = (name, L) => { out[name] = { over: __overlaps(L), low: L.filter(q => q.y1 > 470).map(q => q.t), n: L.length }; };
      useSlot(0); TOWN.dg = 0; TOWN.diff = 0; newGame(); finish(); G.endT = 2;
      Object.assign(G.result, { newBest: true, unlock: '버려진 광산', unlockD: '고블린 숲 · 어려움', lvUp: true }); G.gold = 123456;
      chk('clear', drawAt());
      G.result.job = JOBS[CH.id][0]; chk('job', drawAt()); delete G.result.job;
      newGame(); G.mode = 'dead'; G.endT = 2; G.gold = 98765; G.xp = 4321; chk('dead', drawAt());
      const D0 = DUNGEON; DUNGEON = { ...D0, special: 'exam' }; chk('deadExam', drawAt()); DUNGEON = D0;
      G.tower = { f: 37, start: 30, rule: '', ess: 120, best0: 0 }; chk('deadTower', drawAt()); G.tower = null;
      return out;
    });
    for (const [k, v] of Object.entries(r)) {
      ok(v.n > 3, `end ${k}: 글자를 못 잡았어요 (${v.n})`);
      ok(!v.over.length, `end ${k} 겹침: ${v.over.slice(0, 3).join(' / ')}`);
      ok(!v.low.length, `end ${k} HUD 띠에 걸림: ${v.low.slice(0, 3).join(' / ')}`);
    }
    console.log('end', JSON.stringify(Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v.over.length + v.low.length]))));
  }

  // 2) 보스 막대: 오른쪽 위 HTML 버튼 밑에 그리지 않고, 도움말 상자 · 왼쪽 글자와 겹치지 않아야 해요
  if (on('boss')) {
    for (const dg of [0, 4]) {
      await pg.evaluate(dg => { useSlot(0); TOWN.dg = dg; TOWN.diff = 0; newGame(); enterRoom(G.rooms.find(q => q.boss), 'L'); }, dg);
      await pg.waitForTimeout(1500);
      const r = await pg.evaluate(() => {
        const boss = G.enemies.find(e => isBoss(e) && !e.dead); if (!boss) return { err: 'no boss' };
        G.scr = Object.fromEntries(SCROLLS.map(q => [q.id, true])); G.waveBanner = 0; G.msgT = 0; G.combo = 0;
        const longTip = '보스 — 아주 긴 도움말이 들어가도 막대와 겹치지 않아야 해요 · 점프로 넘으세요';
        const shot = (alive, tip) => {
          boss.dead = !alive; G.tip = longTip; G.tipT = tip ? 2 : 0;
          mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.clearRect(0, 0, cv.width, cv.height); mctx.setTransform(KX, 0, 0, KX, 0, 0);
          const L = __cap(() => drawHUD(1)); boss.dead = false; return { px: mctx.getImageData(0, 0, cv.width, cv.height).data, L };
        };
        const A = shot(true, false), B = shot(false, false), C = shot(true, true);
        const diff = (P, Q) => { const s = []; for (let i = 0; i < P.length; i += 4) if (Math.abs(P[i] - Q[i]) + Math.abs(P[i + 1] - Q[i + 1]) + Math.abs(P[i + 2] - Q[i + 2]) + Math.abs(P[i + 3] - Q[i + 3]) > 24) s.push(i / 4); return s; };
        const bossPx = diff(A.px, B.px), tipPx = new Set(diff(C.px, A.px)), cw = cv.width;
        const cr = cv.getBoundingClientRect(), sx = cv.width / cr.width, sy = cv.height / cr.height;
        const btns = [...document.querySelectorAll('.ui button')].filter(e => e.offsetParent).map(e => { const q = e.getBoundingClientRect(); return { n: e.textContent, x0: (q.left - cr.left) * sx, x1: (q.right - cr.left) * sx, y0: (q.top - cr.top) * sy, y1: (q.bottom - cr.top) * sy }; });
        const under = btns.map(q => ({ n: q.n, c: bossPx.filter(i => { const x = i % cw, y = Math.floor(i / cw); return x >= q.x0 && x < q.x1 && y >= q.y0 && y < q.y1; }).length }));
        const both = bossPx.filter(i => tipPx.has(i)).length;
        // 보스 막대 테두리 상자 (화면 좌표) vs 보스가 없을 때도 있는 위쪽 글자
        let bx0 = 1e9, bx1 = -1, by0 = 1e9, by1 = -1; for (const i of bossPx) { const x = i % cw / KX, y = Math.floor(i / cw) / KX; if (y > 200) continue; bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); }
        const bb = { x0: bx0, x1: bx1, y0: by0, y1: by1 }, side = B.L.filter(q => q.y1 < 200 && __hit(q, bb)).map(q => q.t);
        return { n: bossPx.length, under, both, side, bb: [bx0, by0, bx1, by1].map(Math.round), tipN: tipPx.size };
      });
      if (r.err) { ok(false, `boss dg${dg}: ${r.err}`); continue; }
      ok(r.n > 500, `boss dg${dg}: 막대를 못 찾았어요 (${r.n})`); ok(r.tipN > 300, `boss dg${dg}: 도움말을 못 찾았어요 (${r.tipN})`);
      for (const u of r.under) ok(u.c <= 3, `boss dg${dg}: 막대가 "${u.n}" 버튼 밑에 ${u.c}px`);
      ok(r.both <= 3, `boss dg${dg}: 도움말 상자가 막대와 ${r.both}px 겹쳐요`);
      ok(!r.side.length, `boss dg${dg}: 위쪽 글자와 겹침 ${r.side.join(' / ')}`);
      console.log('boss dg' + dg, JSON.stringify({ bb: r.bb, under: r.under.map(u => u.c), both: r.both, side: r.side.length }));
    }
  }

  // 3) 마을: 오른쪽 창 안에서 시작한 글자는 창 오른쪽 끝을 넘지 않아야 해요 (장비 탭 빼고, 전직 전 · 후)
  if (on('town')) {
    const r = await pg.evaluate(() => {
      const bad = [];
      for (let si = 0; si < 3; si++) for (const jobbed of [false, true]) {
        useSlot(si); const s = slot(), lv0 = s.lv, job0 = s.job, g0 = s.gold;
        if (jobbed) { s.lv = 30; s.job = JOBS[CH.id][1].id; refreshMoves(); }
        goTown(); s.gold = 9e8;
        for (let t = 0; t < NT; t++) { if (t === GEAR_TAB) continue; TOWN.tab = t; TOWN.idx = 0;
          // 알림 글이 떠 있을 때 · 전직 탭은 줄마다: 창 안 글자끼리 겹치면 안 돼요
          for (let i = 0; i < (t === JOB_TAB ? townItems().length : 1); i++) { TOWN.idx = i; TOWN.msg = '클리어 보상 1,234 G를 받았어요'; TOWN.msgT = 2;
            const P = __cap(() => drawTown(1)).filter(q => q.x0 >= TP.x - 8 && q.y0 >= TP.y - 8); for (const o of __overlaps(P)) bad.push(`${CH.id}${jobbed ? '/' + s.job : ''} 탭${t} 줄${i} 겹침: ${o.slice(0, 60)}`); }
          TOWN.idx = 0; TOWN.msgT = 0;
          for (const q of __cap(() => drawTown(1))) if (q.x0 >= TP.x && q.x0 < TP.x + TP.w && q.y0 >= TP.y && (q.x1 > TP.x + TP.w - 6 || q.t.endsWith('…'))) bad.push(`${CH.id}${jobbed ? '/' + s.job : ''} 탭${t}: "${q.t.slice(0, 24)}…" +${Math.round(q.x1 - (TP.x + TP.w - 6))}px`); }
        s.lv = lv0; s.job = job0; s.gold = g0; refreshMoves();
      }
      return bad;
    });
    ok(!r.length, `town 글자 잘림 ${r.length}곳: ${r.join(' / ')}`);
    console.log('town over', r.length);
  }

  // 4) 새 캐릭터(클리어 0번)는 마을에 들어가면 던전 탭 · 첫 던전 · 보통부터, 해 본 캐릭터는 보던 탭 그대로
  if (on('tab')) {
    const r = await pg.evaluate(() => {
      SAVE.slots[0].clears = 0; SAVE.slots[1].clears = 7;
      TOWN.tab = 0; TOWN.idx = 2; TOWN.diff = 2; enterSlot(0); const a = { tab: TOWN.tab, idx: TOWN.idx, diff: TOWN.diff };
      TOWN.tab = 2; TOWN.idx = 1; enterSlot(1); const b = { tab: TOWN.tab, idx: TOWN.idx };
      return { a, b, dgTab: TABS.findIndex(q => q[0] === '던전') };
    });
    ok(r.a.tab === r.dgTab && r.a.idx === 0 && r.a.diff === 0, `tab 새 캐릭터: ${JSON.stringify(r.a)}`);
    ok(r.b.tab === 2 && r.b.idx === 1, `tab 해 본 캐릭터는 그대로: ${JSON.stringify(r.b)}`);
    console.log('tab', JSON.stringify(r));
  }
  console.log('ERRORS', errs); await b.close();
})();
