// 2장-2a: 신화 힘 18개를 하나씩 끼고 (서리 · 업화 세트 + 새 전설 효과도 같이) 던전에서 마구 누르기 — 오류가 없어야 해요
// node tools/test/mythfuzz.js [누를 횟수=70]
const { chromium } = require('playwright'); const fs = require('fs');
const HTML = '/home/user/dungeon-breaker/_fuzz.html';
fs.writeFileSync(HTML, fs.readFileSync('/home/user/dungeon-breaker/index.html', 'utf8'));
const N = +(process.argv[2] || 70);
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; pg.on('pageerror', e => errs.push((e.stack || e.message).slice(0, 300)));
  const W = ms => pg.waitForTimeout(ms), ev = (f, a) => pg.evaluate(f, a);
  await pg.goto('file://' + HTML); await ev(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload(); await W(600); await pg.focus('#game');
  const keys = ['KeyZ', 'KeyX', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyV'];
  const powers = await ev(() => Object.entries(MYTH).flatMap(([ch, L]) => Object.keys(L).map(m => [ch, m])));
  let i0 = 0;
  for (const [ch, m] of powers) {
    const set = i0++ % 2 ? 'frost' : 'blaze';
    await ev(([ch, m, set]) => {
      useSlot(SAVE.slots.findIndex(s => s.cls === ch)); const s = slot(); s.lv = 25; s.eq = {};
      for (const k of ['wpn', 'head', 'body', 'feet']) { const g = makeGear(12, 4, ch, k); g.set = set; s.eq[k] = g; }
      const a = makeGear(12, 3, ch, 'acc'); a.u = ['echo', 'aegis', 'thrill', 'chill', 'surge', 'quake'][Math.floor(Math.random() * 6)]; s.eq.acc = a;
      const g = makeGear(12, 5, ch, 'glove'); g.m = m; s.eq.glove = g; s.eq.belt = makeGear(12, 5, ch, 'belt');   // 둘째 신화는 꺼져 있어야 해요
      TOWN.dg = 3; TOWN.diff = 1; newGame(); TALK = null; G.tut = null; G.p.awk = 100;
    }, [ch, m, set]);
    const st = new Set();
    for (let i = 0; i < N; i++) {
      const k = keys[Math.floor(Math.random() * keys.length)]; await pg.keyboard.down(k); await W(50 + Math.random() * 110); await pg.keyboard.up(k);
      if (i % 10 === 0) await ev(() => { G.p.cds = {}; G.p.mp = 999; G.p.hp = Math.max(G.p.hp, 50); if (G.mode !== 'play') G.mode = 'play'; });
      const q = await ev(() => G && G.p.state); st.add(q);
    }
    const info = await ev(() => ({ myth: G.gs.myth, off: G.gs.mythOff.join(), sum: (G.sum || []).length, en: G.enemies.length }));
    console.log(ch, m, set, JSON.stringify(info), [...st].join(','));
    if (info.myth !== m || info.off !== 'belt') errs.push('one-on ' + m + ' ' + JSON.stringify(info));
  }
  await b.close();
  console.log('ERR', JSON.stringify(errs));
})();
