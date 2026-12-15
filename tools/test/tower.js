// 도전의 탑: 층 오르기 · 보스층 · 규칙 · 보상 · 기록 · 쓰러짐
const { chromium } = require('playwright'), fs = require('fs');
fs.writeFileSync('/home/user/dungeon-breaker/_fuzz.html', fs.readFileSync('/home/user/dungeon-breaker/index.html', 'utf8'));
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = [], ok = (c, m) => { if (!c) errs.push('FAIL ' + m); }, S = '/tmp/db-test/shots/';
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await pg.goto('file:///home/user/dungeon-breaker/_fuzz.html'); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload(); await pg.waitForTimeout(600);
  // 잠김 → 숲 깬 뒤 열림
  const lk = await pg.evaluate(() => { useSlot(0); goTown(); setTab(3); const r = townItems().find(x => x.tower); return r.locked; });
  ok(lk, 'locked at start');
  await pg.evaluate(() => { slot().dg.forest.n.c = 1; slot().lv = 25; TOWN.idx = townItems().findIndex(x => x.tower); }); await pg.waitForTimeout(200);
  await pg.screenshot({ path: S + 'tower_town.png' });
  await pg.evaluate(() => townBuy()); await pg.waitForTimeout(400);
  let st = await pg.evaluate(() => ({ sc: scene, f: G.tower.f, d: DUNGEON.id, n: G.enemies.length, rooms: G.rooms.length, song: sceneSong() }));
  console.log('start', JSON.stringify(st)); ok(st.sc === 'game' && st.f === 1 && st.d === 'forest' && st.n > 0 && st.rooms === 2 && st.song === 'forest', 'start');
  await pg.evaluate(() => { G.waveBanner = 0; G.tipQ = []; }); await pg.waitForTimeout(300); await pg.screenshot({ path: S + 'tower_f1.png' });
  // 층을 깨고 다음 층으로 (적을 지우고 문으로)
  const climb = () => pg.evaluate(() => { for (const e of G.enemies) e.dead = true; G.enemies = []; });
  const goNext = () => pg.evaluate(() => { const d = doorsOf(G.room); G.trans = { t: 0, to: d.R, via: 'R', done: false }; });
  const log = [];
  for (let i = 0; i < 11; i++) {
    await climb(); for (let w = 0; w < 40 && !(await pg.evaluate(() => G.room.cleared)); w++) await pg.waitForTimeout(100);
    const c = await pg.evaluate(() => ({ f: G.tower.f, cleared: G.room.cleared, ess: G.tower.ess, best: slot().tower, gold: G.gold, banner: G.bannerText, mode: G.mode }));
    log.push(c); ok(c.cleared && c.best === c.f && c.mode === 'play', 'clear f' + c.f);
    await goNext(); await pg.waitForTimeout(500);
    const n = await pg.evaluate(() => ({ f: G.tower.f, d: DUNGEON.id, boss: !!G.room.boss, rule: G.tower.rule, n: G.enemies.length, el: G.enemies.filter(e => e.elite).length, hp: G.enemies.map(e => e.maxHp)[0], song: sceneSong(), lv: itemLv() }));
    log.push(n);
    if (n.f === 5 || n.f === 10) ok(n.boss && n.song === 'boss' && !n.rule, 'boss floor ' + n.f);
    if (n.f === 6) ok(n.d === 'mine', 'tier change');
    if (n.f === 10) ok(n.el >= 1, 'boss guard at 10');
    if (n.f === 4) await pg.evaluate(() => { G.waveBanner = 0; }), await pg.waitForTimeout(100), await pg.screenshot({ path: S + 'tower_f4.png' });
  }
  console.log(log.map(x => JSON.stringify(x)).join('\n'));
  // 5층 보스 보너스: 정수가 크게
  ok(log[8].ess - log[6].ess > 15, 'milestone bonus');
  // 규칙: 갈증 · 유리 · 질풍
  const rr = await pg.evaluate(() => {
    const o = {}, MR = Math.random; Math.random = () => .5; G.tower.rule = 'nopot'; slot().pot.hp = 3; G.p.hp = 10; G.p.potCd = 0; usePotion('hp'); o.nopot = G.p.hp === 10 && slot().pot.hp === 3;
    G.tower.rule = 'glass'; const e = makeEnemy('gob', 700, 400); G.enemies.push(e); const h0 = e.hp; hitEnemy(e, { dmg: 100, stop: 0 }, 1); o.glass = h0 - e.hp;
    G.tower.rule = ''; const e2 = makeEnemy('gob', 700, 400); G.enemies.push(e2); const h1 = e2.hp; hitEnemy(e2, { dmg: 100, stop: 0 }, 1); o.plain = h1 - e2.hp;
    G.tower.rule = 'swift'; o.swift = eSpd(e2); G.tower.rule = ''; Math.random = MR; return o; });
  console.log('rules', JSON.stringify(rr)); ok(rr.nopot && rr.glass > rr.plain * 1.25 && rr.swift > 1.2, 'rules');
  // 쓰러지면: 기록은 남고 골드는 가져감
  await pg.evaluate(() => { G.p.hp = 1; G.p.inv = 0; G.p.state = 'idle'; hurtPlayer(9999, 1, true); }); await pg.waitForTimeout(3500);
  ok(await pg.evaluate(() => G.mode === 'over'), 'over');
  await pg.screenshot({ path: S + 'tower_over.png' });
  const g0 = await pg.evaluate(() => slot().gold);
  await pg.evaluate(() => goTown()); await pg.waitForTimeout(200);
  const af = await pg.evaluate(() => ({ gold: slot().gold, best: slot().tower, ess: slot().ess }));
  console.log('after', JSON.stringify(af), g0); ok(af.best === 11 && af.gold >= 1500, 'bank & record');
  // 다시 들어가면 1층부터, R로 다시 시작도 1층부터
  await pg.evaluate(() => startTower()); ok(await pg.evaluate(() => G.tower.f === 1), 'restart'); await pg.evaluate(() => { G.tower.f; replay(); });
  ok(await pg.evaluate(() => G.tower && G.tower.f === 1), 'replay');
  // 이어 오르기: 마을에서 탑 → 고르기 창 → 12층부터
  await pg.evaluate(() => { goTown(); setTab(3); TOWN.idx = townItems().findIndex(x => x.tower); townBuy(); }); await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => !!TOWN.towerAsk && scene === 'town'), 'ask open');
  await pg.screenshot({ path: S + 'tower_ask.png' });
  await pg.keyboard.press('Enter'); await pg.waitForTimeout(400);
  const ct = await pg.evaluate(() => ({ f: G.tower.f, d: DUNGEON.id, hp: G.p.hp === CFG.player.hp, start: G.tower.start }));
  console.log('continue', JSON.stringify(ct)); ok(ct.f === 12 && ct.d === 'fort' && ct.hp && ct.start === 12, 'continue');
  await pg.evaluate(() => replay()); ok(await pg.evaluate(() => G.tower.f === 12), 'replay keeps start');
  // 고르기 창에서 1층부터 (→ 누르고 Enter)
  await pg.evaluate(() => { goTown(); setTab(3); TOWN.idx = townItems().findIndex(x => x.tower); townBuy(); });
  await pg.keyboard.press('ArrowRight'); await pg.waitForTimeout(80); await pg.keyboard.press('Enter'); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => G.tower.f === 1), 'from 1');
  // 난이도: 10층 적 체력 배수가 2 이상
  ok(await pg.evaluate(() => towerDiff(10).hp >= 2 && towerDiff(25).dmg >= 2.5), 'harder');
  // 마구 누르기 30초 (무적)
  const K = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyZ', 'KeyZ', 'KeyX', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'Space', 'KeyQ'];
  const t0 = Date.now(); const fl = new Set();
  while (Date.now() - t0 < 30000) {
    await pg.keyboard.press(K[Math.floor(Math.random() * K.length)]); await pg.waitForTimeout(25);
    const f = await pg.evaluate(() => { G.p.hp = CFG.player.hp; G.rt = (G.rt || 0) + 1; if (G.rt > 80) { G.rt = 0; for (const e of G.enemies) if (!e.dead) e.hp = 1; } if (G.room.cleared && !G.trans) { G.rt = 0; G.trans = { t: 0, to: doorsOf(G.room).R, via: 'R', done: false }; } return G.tower.f; });
    fl.add(f);
  }
  console.log('fuzz floors', [...fl].join(','));
  // 저장 정리: tower 값 보존
  await pg.reload(); await pg.waitForTimeout(400); ok(await pg.evaluate(() => SAVE.slots[0].tower >= 11), 'persist');
  console.log('ERRORS', errs); await b.close();
})();
