// 2장-2b: 균열 숲 · 광산 · 성채 · 얼음 · 용암을 캐릭터 하나씩 오래 돌리기 — 오류 · 멈춘 적 · 공격 차례 넘침 · NaN이 없어야 해요
// node tools/test/riftfuzz.js [방마다 누를 횟수=45] [던전 번호들=0,1,2,3,4] (시간 제한 때문에 0,1,2 · 3,4로 나눠 돌려요)
const { chromium } = require('playwright'); const fs = require('fs');
const HTML = '/home/user/dungeon-breaker/_fuzz.html';
fs.writeFileSync(HTML, fs.readFileSync('/home/user/dungeon-breaker/index.html', 'utf8'));
const N = +(process.argv[2] || 45);
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; pg.on('pageerror', e => errs.push((e.stack || e.message).slice(0, 300)));
  const W = ms => pg.waitForTimeout(ms), ev = (f, a) => pg.evaluate(f, a);
  await pg.goto('file://' + HTML); await ev(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload(); await W(600); await pg.focus('#game');
  const keys = ['KeyZ', 'KeyZ', 'KeyX', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyC', 'Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyQ'];
  const DGS = (process.argv[3] || '0,1,2,3,4').split(',').map(Number);   // 던전 고르기: node riftfuzz.js 45 3,4
  for (const [ch, dg, set] of [['aren', 0, 'hunt'], ['mujin', 1, 'rrock'], ['serin', 2, 'rexec'], ['aren', 3, 'rfrost'], ['mujin', 4, 'rinf']].filter(q => DGS.includes(q[1]))) {
    await ev(([ch, dg, set]) => {
      useSlot(SAVE.slots.findIndex(s => s.cls === ch)); const s = slot(); s.lv = 40; s.scr = {}; s.eq = {};
      for (const D of DUNGEONS) for (const f of ['n', 'h', 'x']) s.dg[D.id][f].c = Math.max(1, s.dg[D.id][f].c);
      for (const k of ['wpn', 'head', 'body', 'feet', 'glove', 'belt']) { const g = makeGear(36, 4, ch, k); g.set = set; s.eq[k] = g; }
      for (const D of DUNGEONS) s.dg[D.id].r.c = Math.max(1, s.dg[D.id].r.c);
      TOWN.dg = dg; TOWN.diff = 3; newGame(); TALK = null; G.tut = null; G.p.awk = 100;
      // 적마다 같은 상태로 머문 시간 재기 (게임 시간 기준)
      window.RF = { stuck: [], tok: 0, used: 0, nan: [] };
      const step0 = window.step;
      window.step = function (dt) {
        step0(dt); if (!G || G.mode !== 'play') return;
        const tu = tokUsed(); if (tu > tokCap() && tu > RF.used) RF.tok++; RF.used = tu;   // 새로 끼어든 순간만 (지휘관이 쓰러져 한도만 줄어든 건 빼요)
        for (const e of G.enemies) {
          if (e.dead) continue;
          if (![e.x, e.y, e.hp, e.z || 0].every(Number.isFinite)) RF.nan.length < 5 && RF.nan.push(e.type + ' ' + e.state);
          if (e._rs !== e.state) { e._rs = e.state; e._rt = 0; } else e._rt = (e._rt || 0) + dt;
          if (e.state !== 'idle' && e.state !== 'walk' && e._rt > 8 && !e._rr) { e._rr = 1; RF.stuck.push(e.type + ' ' + e.state); }
        }
      };
    }, [ch, dg, set]);
    let rooms = 0;
    for (let r = 0; r < 9; r++) {
      for (let i = 0; i < N; i++) {
        const k = keys[Math.floor(Math.random() * keys.length)]; await pg.keyboard.down(k); await W(40 + Math.random() * 100); await pg.keyboard.up(k);
        if (i % 8 === 0) await ev(() => { if (!G) return; G.p.cds = {}; G.p.mp = 999; G.p.hp = Math.max(G.p.hp, CFG.player.hp * .6); G.p.dead = false; if (G.mode === 'over') G.mode = 'play'; });
      }
      const next = await ev(() => {
        if (!G || G.mode !== 'play') return 'end';
        G.enemies.forEach(e => { if (!e.dead) { e.hp = 0; kill(e); } }); G.room.cleared = true;
        const n = G.rooms.find(q => !q.visited && !q.boss) || G.rooms.find(q => !q.visited);
        if (!n) return 'end'; enterRoom(n); G.trans = 0; return n.id + (n.boss ? '*' : '');
      });
      if (next === 'end') break; rooms++;
    }
    const info = await ev(() => ({ ...RF, mode: G && G.mode, sigs: (G && G.sigs || []).length }));
    console.log(ch, ['forest', 'mine', 'fort'][dg], 'rooms', rooms, JSON.stringify(info));
    if (info.stuck.length) errs.push(ch + ' stuck ' + info.stuck.join('|'));
    if (info.tok) errs.push(ch + ' tok over ' + info.tok);
    if (info.nan.length) errs.push(ch + ' NaN ' + info.nan.join('|'));
    await ev(() => { window.step = window.step; goTown && goTown(); });
    await pg.reload(); await W(500); await pg.focus('#game');
  }
  await b.close();
  console.log('ERR', JSON.stringify(errs));
})();
