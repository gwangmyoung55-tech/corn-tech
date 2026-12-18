// 진짜 효과음 · 기합 시험 (완성도 ⑦)
// node tools/test/snd.js [data,play,hooks,voice,credit]
const { chromium } = require('playwright'), fs = require('fs');
const R = '/home/user/dungeon-breaker';
fs.writeFileSync(R + '/_fuzz.html', fs.readFileSync(R + '/index.html', 'utf8'));
const ONLY = process.argv[2] ? process.argv[2].split(',') : null, on = k => !ONLY || ONLY.includes(k);
const SFX_KEYS = ['swing', 'swingM', 'stab', 'draw', 'shoot', 'hit', 'heavy', 'crit', 'arrowhit', 'hurt', 'jump', 'dodge', 'edie', 'roar', 'thud', 'block', 'charge', 'wave', 'flash', 'awkboom', 'potion', 'lvup', 'gate', 'door', 'ham', 'fsucc', 'fgreat', 'ffail', 'fbreak', 'card', 'rare'];
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = [], ok = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await pg.goto('file://' + R + '/_fuzz.html'); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload(); await pg.waitForTimeout(900);

  // ───────── 데이터 ─────────
  if (on('data')) {
    const r = await pg.evaluate(keys => ({
      miss: keys.filter(k => !(SND_DATA[k] || SND_DATA[k + '1'])), size: JSON.stringify(SND_DATA).length, vol: typeof SND_VOL === 'object' && !!SND_VOL,
      hit2: !!SND_DATA.hit2, n: Object.keys(SND_DATA).length,
    }), SFX_KEYS).catch(e => ({ err: e.message }));
    ok(!r.err, 'data: ' + r.err);
    if (!r.err) {
      ok(r.miss.length === 0, 'data keys: 없는 효과음 ' + JSON.stringify(r.miss)); ok(r.hit2, 'data keys: 타격 변형 hit1 · hit2');
      ok(r.size <= 1400000, 'data size: ' + r.size); ok(r.vol, 'data: SND_VOL');
    }
    console.log('data', JSON.stringify({ n: r.n, size: r.size }));
  }
  // 소리 켜기 (첫 클릭처럼) + 표본 풀기
  const inited = await pg.evaluate(async () => { audioInit(); if (typeof sndReady === 'undefined' || !sndReady) return -1; return await sndReady; }).catch(e => 'err ' + e.message);
  await pg.evaluate(() => {
    window.__cnt = { buf: 0, osc: 0 };
    const cb = AC.createBufferSource.bind(AC), co = AC.createOscillator.bind(AC);
    AC.createBufferSource = () => { __cnt.buf++; return cb(); }; AC.createOscillator = () => { __cnt.osc++; return co(); };
    window.__z = () => { __cnt.buf = 0; __cnt.osc = 0; };
    window.__sk = []; const s0 = window.sfx; window.sfx = k => { __sk.push(k); return s0(k); };
  }).catch(() => {});

  // ───────── 틀기 ─────────
  if (on('play')) {
    const r = await pg.evaluate(async () => {
      const o = {}, wait = ms => new Promise(f => setTimeout(f, ms));
      o.loaded = Object.keys(SND).length; o.want = Object.keys(SND_DATA).length;
      await wait(60); __z(); sfx('hit'); o.sample = { ...__cnt };
      await wait(60); __z(); sfx('coin'); o.coin = { ...__cnt };
      const keep = SND_GRP.hit; SND_GRP.hit = []; await wait(60); __z(); sfx('hit'); o.fbHit = { ...__cnt }; SND_GRP.hit = keep;
      const kc = SND_GRP.crit; SND_GRP.crit = []; await wait(60); __z(); sfx('crit'); o.fbCrit = { ...__cnt }; SND_GRP.crit = kc;
      soundOn = false; await wait(60); __z(); sfx('hit'); o.mute = { ...__cnt }; soundOn = true;
      const seq = []; for (let i = 0; i < 20; i++) { await wait(40); const n = playSnd('hit'); seq.push(n && n.buffer === SND.hit1 ? 'hit1' : n && n.buffer === SND.hit2 ? 'hit2' : '?'); }
      o.seq = seq.join(','); o.both = seq.includes('hit1') && seq.includes('hit2'); o.rep = seq.some((k, i) => i && k === seq[i - 1]);
      o.none = playSnd('nothing_here') === null;
      return o;
    }).catch(e => ({ err: e.message }));
    ok(!r.err, 'play: ' + r.err + ' (init ' + inited + ')');
    if (!r.err) {
      ok(r.loaded === r.want && r.want > 0, `play load: ${r.loaded}/${r.want}`);
      ok(r.sample.buf === 1 && r.sample.osc === 0, 'play sample: ' + JSON.stringify(r.sample));
      ok(r.coin.buf === 0 && r.coin.osc >= 1, 'play coin 전자음: ' + JSON.stringify(r.coin));
      ok(r.fbHit.osc >= 1, 'play fallback hit: ' + JSON.stringify(r.fbHit)); ok(r.fbCrit.osc >= 1, 'play fallback crit: ' + JSON.stringify(r.fbCrit));
      ok(r.mute.buf === 0 && r.mute.osc === 0, 'play mute: ' + JSON.stringify(r.mute));
      ok(r.both && !r.rep, 'play vary: ' + r.seq); ok(r.none, 'play: 없는 키는 null');
    }
  }

  // ───────── 소리 자리 ─────────
  if (on('hooks')) {
    const r = await pg.evaluate(async () => {
      const o = {}, run = (sec, ks) => { for (let i = 0; i < Math.round(sec * 60); i++) { if (!G || scene !== 'game') return; if (i === 0 && ks) for (const k of ks) pressed.add(k); step(1 / 60); pressed.clear(); } };
      const ng = id => { SAVE.cur = SAVE.slots.findIndex(s => s.cls === id); useSlot(SAVE.cur); TOWN.dg = 0; TOWN.diff = 0; newGame(); paused = true; G.waveBanner = 0; };
      const has = k => __sk.includes(k);
      ng('aren'); __sk.length = 0; startMove('atk1'); o.aren = has('swing');
      __sk.length = 0; G.p.move = null; G.p.state = 'idle'; startMove('n_thrust'); o.stab = has('stab');
      ng('mujin'); __sk.length = 0; startMove('atk1'); o.mujin = has('swingM') && !has('swing');
      ng('serin'); __sk.length = 0; startMove('atk1'); o.serin = has('draw');
      // 화살이 맞으면 arrowhit
      ng('serin'); const e = G.enemies[0]; e.x = G.p.x + 160; e.y = G.p.y; G.p.face = 1; __sk.length = 0; startMove('atk1'); run(1.2); o.arrow = has('arrowhit'); o.arrowKeys = [...new Set(__sk)].join(',');
      // 치명타 (Math.random 0)
      ng('aren'); const e2 = G.enemies[0]; const R0 = Math.random; Math.random = () => 0; __sk.length = 0; hitEnemy(e2, MOVES.atk1, 1); Math.random = R0; o.crit = has('crit');
      // 적 쓰러짐
      __sk.length = 0; kill(G.enemies[1] || e2, 1); o.edie = has('edie');
      // 레벨업
      __sk.length = 0; const lv0 = slot().lv; gainXp(1e6); o.lvup = has('lvup') && slot().lv > lv0;
      // 방 정리
      ng('aren'); __sk.length = 0; for (const q of G.enemies) { q.dead = true; q.deadT = 2; } run(1); o.gate = has('gate');
      // 각성 마무리
      ng('aren'); G.p.awk = 100; __sk.length = 0; tryAwk(); run(6); o.awk = has('awkboom');
      // 대장간 결과
      o.forge = {};
      for (const res of ['ok', 'great', 'fail', 'down', 'break']) {
        const it = makeGear(10, 2, CH.id); TOWN.ham = { k: 'wpn', ph: 'hit', t: HAM_HIT - .01, pos: 0, bonus: 0, rate: 50, n0: 5, res, en: 6, it }; __sk.length = 0; forgeInput(.02); o.forge[res] = __sk.join(',');
      }
      TOWN.ham = { k: 'wpn', ph: 'hit', t: 0, it: makeGear(10, 2, CH.id), res: 'ok', n0: 0, en: 1 }; __sk.length = 0; forgeInput(.31); o.ham = has('ham'); TOWN.ham = null;
      // 뽑기 카드
      TOWN.gres = { t: 1, list: [{ r: 0 }, { r: 3 }], open: [false, false], ft: [0, 0], show: [0, 3] }; __sk.length = 0; gresKey('one'); o.card = has('card');
      TOWN.gres.open[1] = true; TOWN.gres.ft[1] = TOWN.gres.t; __sk.length = 0; gresInput(.2); o.rare = has('rare'); TOWN.gres = null;
      scene = 'title'; G = null;
      return o;
    }).catch(e => ({ err: e.message }));
    ok(!r.err, 'hooks: ' + r.err);
    if (!r.err) {
      ok(r.aren, 'hooks 아렌 swing'); ok(r.stab, 'hooks 찌르기 stab'); ok(r.mujin, 'hooks 무진 swingM'); ok(r.serin, 'hooks 세린 draw');
      ok(r.arrow, 'hooks 화살 arrowhit: ' + r.arrowKeys); ok(r.crit, 'hooks crit'); ok(r.edie, 'hooks edie'); ok(r.lvup, 'hooks lvup'); ok(r.gate, 'hooks gate'); ok(r.awk, 'hooks awkboom');
      const F = r.forge; ok(F.ok.includes('fsucc') && F.great.includes('fgreat') && F.fail.includes('ffail') && F.down.includes('ffail') && F.break.includes('fbreak'), 'hooks forge: ' + JSON.stringify(F));
      ok(r.ham, 'hooks ham'); ok(r.card, 'hooks card'); ok(r.rare, 'hooks rare');
    }
  }
  // ───────── 출처 ─────────
  if (on('credit')) {
    const r = await pg.evaluate(() => {
      const L = [], f0 = mctx.fillText;
      mctx.fillText = function (t, x, y, mw) {
        const s = String(t); if (s.trim()) { const m = mctx.getTransform(), size = +(/(\d+(?:\.\d+)?)px/.exec(mctx.font) || [0, 12])[1], w = mctx.measureText(s).width, al = mctx.textAlign;
          const x0 = al === 'center' ? x - w / 2 : al === 'right' || al === 'end' ? x - w : x, X = v => (m.a * v + m.e) / KX, Y = v => (m.d * v + m.f) / KX;
          L.push({ t: s, size, x0: X(x0), x1: X(x0 + w), y0: Y(y - size * .8), y1: Y(y + size * .18) }); }
        return f0.call(this, t, x, y, mw); };
      try { drawOpt(1); } finally { delete mctx.fillText; }
      const c = L.find(q => q.t.includes('ElevenLabs')), hit = (a, b) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 1 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 1;
      return { c, inside: c && c.x0 >= OP.x && c.x1 <= OP.x + OP.w && c.y0 >= OP.y, over: c ? L.filter(q => q !== c && hit(q, c)).map(q => q.t) : [] };
    });
    ok(r.c && r.c.t === '소리: ElevenLabs', 'credit: 설정 창 출처 글 ' + JSON.stringify(r.c && r.c.t));
    ok(r.inside, 'credit: 출처 글이 창 안'); ok(r.c && r.c.size >= 12, 'credit: 글 크기 12px 이상'); ok(!r.over.length, 'credit: 겹침 ' + JSON.stringify(r.over));
  }
  // ───────── 기합 ─────────
  if (on('voice')) {
    const r = await pg.evaluate(async () => {
      const o = {}, KINDS = ['sk1', 'sk2', 'sk3', 'sk4', 'awk1', 'hurt1', 'hurt2', 'die1', 'win1', 'job1'];
      o.miss = []; for (const c of ['aren', 'mujin', 'serin']) for (const k of KINDS) if (!SND_DATA[`v_${c}_${k}`]) o.miss.push(`${c}_${k}`);
      const got = []; const p0 = window.playSnd; let stopped = 0;
      window.playSnd = (k, op) => { const n = p0(k, op); if (k.startsWith('v_')) { got.push(n ? SND_LAST[k] : 'null:' + k); if (n) { const st = n.stop.bind(n); n.stop = (...a) => { stopped++; try { st(...a); } catch (e) {} }; } } return n; };
      const ng = id => { SAVE.cur = SAVE.slots.findIndex(s => s.cls === id); useSlot(SAVE.cur); TOWN.dg = 0; TOWN.diff = 0; newGame(); paused = true; G.waveBanner = 0; VOICE.last = -9; };
      const idle = () => { G.p.move = null; G.p.state = 'idle'; };
      ng('aren'); got.length = 0; startMove('atk1'); o.basic = got.length;
      idle(); startMove('n_thrust'); o.sk1 = got.slice();
      idle(); startMove('n_lance'); o.gap = got.length;
      VOICE.last -= 2; idle(); startMove('n_thrust'); o.after = got.length; o.sk2 = got[got.length - 1];
      idle(); stopped = 0; G.p.awk = 100; tryAwk(); o.awk = got[got.length - 1]; o.cut = stopped;
      const R0 = Math.random; G.awk = null; G.p.state = 'idle';
      Math.random = () => 0; VOICE.last = -9; got.length = 0; G.p.inv = 0; G.p.iframe = false; hurtPlayer(1, 1); o.hurt = got.filter(k => k.includes('_hurt')).length;
      Math.random = () => .99; VOICE.last = -9; got.length = 0; G.p.inv = 0; G.p.state = 'idle'; hurtPlayer(1, 1); o.noHurt = got.filter(k => k.includes('_hurt')).length; Math.random = R0;
      got.length = 0; finish(); o.win = got.some(k => k === 'v_aren_win1');
      ng('mujin'); got.length = 0; gameOver(); o.die = got.some(k => k === 'v_mujin_die1');
      ng('serin'); idle(); got.length = 0; startMove(Object.keys(MOVES).find(n => MOVES[n].skill)); o.serin = got.some(k => k.startsWith('v_serin_sk'));
      useSlot(0); got.length = 0; startTower(1); paused = true; for (const q of G.enemies) { q.dead = true; q.deadT = 2; } for (let i = 0; i < 120; i++) step(1 / 60); o.tower = got.filter(k => k.includes('_win')).length;
      window.playSnd = p0; scene = 'title'; G = null;
      return o;
    }).catch(e => ({ err: e.message }));
    ok(!r.err, 'voice: ' + r.err);
    if (!r.err) {
      ok(r.miss.length === 0, 'voice data: 없는 기합 ' + JSON.stringify(r.miss));
      ok(r.basic === 0, 'voice basic: 평타에 목소리 ' + r.basic);
      ok(r.sk1.length === 1 && r.sk1[0].startsWith('v_aren_sk'), 'voice skill: ' + JSON.stringify(r.sk1));
      ok(r.gap === 1, 'voice gap: 간격 안 두 번째 스킬 ' + r.gap); ok(r.after === 2 && r.sk2 !== r.sk1[0], `voice skill: 간격 뒤 ${r.after} ${r.sk2}`);
      ok(r.awk === 'v_aren_awk1' && r.cut >= 1, `voice cut: ${r.awk} 끊음 ${r.cut}`);
      ok(r.hurt === 1 && r.noHurt === 0, `voice hurt: ${r.hurt} ${r.noHurt}`);
      ok(r.win, 'voice win: 클리어 한마디'); ok(r.die, 'voice win: 무진 쓰러짐'); ok(r.serin, 'voice: 세린 스킬'); ok(r.tower === 0, 'voice win: 탑 층 돌파엔 없음 ' + r.tower);
    }
    console.log('voice', JSON.stringify({ sk1: r.sk1, sk2: r.sk2, awk: r.awk }));
  }
  console.log('ERRORS', errs); await b.close();
})();
