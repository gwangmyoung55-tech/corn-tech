// 펫: 저장 · 얻기 · 패시브 · 따라다니기 · 쓰다듬기 · 거울 탭 · 휴대폰 · 캡처
// node tools/test/pet.js [empty,rules,stats,fight,follow,mirror,phone,art,shots] — 캡처 /tmp/db-test/pet/
// 그림이 없는 펫이 있으면 시험용 색칠 동물로 채워요 (FAKE)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const OUT = '/tmp/db-test/pet/'; fs.mkdirSync(OUT, { recursive: true });
const want = (process.argv[2] || 'empty,rules,stats,fight,follow,mirror,phone,art,shots').split(',');
const URL = 'file://' + path.resolve(__dirname, '../../index.html'), errs = [];
let b;
const FAKE = () => Object.keys(PETS).forEach((id, k) => {
  if (PET_SH[id]) return; const S = { ch: 128 }, cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = 224; cv.height = 128 * 6;
  ['sit', 'walk', 'joy', 'sleep'].forEach((r, y) => { S[r] = Array.from({ length: [4, 6, 4, 2][y] }, (_, i) => [i * 34, y * 32, 32, 30, 16, 30]); });
  for (let c = 0; c < 6; c++) for (const [y, r] of ['sit', 'walk', 'joy', 'sleep'].entries()) for (const [i, q] of S[r].entries()) {
    const X = q[0], Y = q[1] + c * 128, h = r === 'sleep' ? 10 : 16, up = r === 'joy' && (i === 1 || i === 2) ? 7 : 0;
    g.fillStyle = c ? PET_COAT[c][1] : `hsl(${k * 30},55%,60%)`; g.fillRect(X + 4, Y + 30 - h - up, 18, h - 2); g.fillRect(X + 17, Y + 24 - h - up, 12, 12); g.fillStyle = '#222'; g.fillRect(X + 24, Y + 28 - h - up, 2, 2); g.fillRect(X + 6 + i % 3, Y + 28 - up, 3, 2); g.fillRect(X + 18 - i % 3, Y + 28 - up, 3, 2);
  }
  PET_SH[id] = S; PET_IMG[id] = cv;
});
async function open(fake = true, o = {}) {
  const c = await b.newContext({ viewport: { width: 960, height: 540 }, ...o }), pg = await c.newPage(); pg.on('pageerror', e => errs.push('page: ' + e.message));
  await pg.goto(URL); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('db_test_seed', '1'); }); await pg.reload();
  await pg.waitForFunction(() => ORDER.every(k => imgReady(k)) && Object.values(DYE_IMG).every(q => q.complete)); await pg.evaluate(() => document.fonts.ready); if (fake) await pg.evaluate(FAKE); return pg;
}
const run = async (pg, f) => errs.push(...await pg.evaluate(`(async () => { const o = [], K = v => v && typeof v === 'object' ? Array.isArray(v) ? v.map(K) : Object.fromEntries(Object.keys(v).sort().map(k => [k, K(v[k])])) : v, J = v => JSON.stringify(K(v)), eq = (n, a, b) => { if (J(a) !== J(b)) o.push(n + ': ' + J(a) + ' ≠ ' + J(b)); }, ok = (n, v) => { if (!v) o.push(n); }, near = (n, a, b, e = .02) => { if (!(Math.abs(a - b) <= e)) o.push(n + ': ' + a + ' ≠ ' + b); }; await (${f})(o, eq, ok, near); return o; })()`));
const T = {
  async empty() {   // 그림이 하나도 없으면 펫 탭이 없어요
    const pg = await open(false); await run(pg, async (o, eq, ok) => { for (const k in PET_SH) delete PET_SH[k]; useSlot(0); slot().pet = { id: 'p_cat' }; eq('펫 없음', petOf(slot()), null); eq('능력치', petStats(slot()), {}); mirTown(); eq('탭 수', mirTabs(), 3); for (let i = 0; i < 3; i++) { pressed.add('E'); mirInput(.01); pressed.clear(); } eq('한 바퀴', MIR.tab, 0); mirSave(); eq('고른 것은 남음', slot().pet, { id: 'p_cat' }); }); await pg.context().close();
  },
  async rules() {
    const pg = await open(); await run(pg, async (o, eq, ok) => {
      useSlot(0); const s = slot(); eq('새 칸', [s.pet, petOf(s)], [{}, null]); eq('12마리', petList().length, 12); eq('패시브가 서로 다름', new Set(Object.values(PETS).map(q => q.txt)).size, 12);
      eq('정리', cleanPet({ id: 'p_cat', x: 1, m: { p_cat: { n: ' <b>몽이</b>!! ', c: 2 }, p_owl: { n: '부엉이', c: 0 }, zz: { c: 1 }, p_fox: { c: 9, n: 5 } } }), { id: 'p_cat', m: { p_cat: { n: 'b몽이b', c: 2 } } });
      eq('이상한 값', [null, 'x', { id: 'constructor' }, { id: '__proto__', m: 3 }, { m: { constructor: { c: 1 } } }].map(cleanPet), [{}, {}, {}, {}, {}]); eq('산 것 정리', cleanPets({ p_fox: 1, p_cat: 1, z: 1 }), { p_fox: 1 });
      for (const id in PETS) if (PETS[id].a) { ok('업적 있음 ' + id, ACH.some(a => a.id === PETS[id].a)); delete SAVE.ach[PETS[id].a]; eq('전 ' + id, petOwn(id), false); SAVE.ach[PETS[id].a] = 1; eq('뒤 ' + id, petOwn(id), true); delete SAVE.ach[PETS[id].a]; }
      eq('고양이 무료', petOwn('p_cat'), true); s.gold = 199999; eq('모자람', [petBuy(s, 'p_fox'), s.gold], [false, 199999]); s.gold = 200000; eq('삼', [petBuy(s, 'p_fox'), s.gold, petOwn('p_fox')], [true, 0, true]); s.gold = 1e6; eq('두 번 · 업적 것', [petBuy(s, 'p_fox'), petBuy(s, 'p_owl'), s.gold], [false, false, 1e6]);
      s.pet = { id: 'p_fox', m: { p_fox: { n: '밤이', c: 4 }, p_cat: { n: '몽이' } } }; writeSave(); const back = await bkDecode(await bkEncode(saveOut())); eq('백업', [back.slots[0].pet, back.pets], [s.pet, { p_fox: 1 }]); loadSave(); eq('다시 열기', [petOf(slot()), SAVE.pets], [{ id: 'p_fox', n: '밤이', c: 4 }, { p_fox: 1 }]);
      delete SAVE.pets.p_fox; eq('잃은 펫은 안 나옴', petOf(slot()), null); SAVE.pets.p_fox = 1; const old = JSON.parse(localStorage.getItem(SAVE_KEY)); delete old.pets; old.slots.forEach(q => delete q.pet); const n = normSave(old); eq('예전 저장', [n.slots[0].pet, n.pets], [{}, {}]);
      makeSlot('운영', 'aren', true); slot().gold = 1e6; eq('운영자 산 것', petBuy(slot(), 'p_deer'), true); eq('진짜 저장', saveOut().pets, { p_fox: 1 }); useSlot(0); eq('돌아와도', SAVE.pets, { p_fox: 1 });
      ACH_Q.length = 0; delete SAVE.ach.boss50; const a = ACH.find(q => q.id === 'boss50'), k = a.ok; try { a.ok = () => true; achCheck(); } catch (e) { o.push('achCheck ' + e.message); } a.ok = k; ok('새 친구 알림', ACH_Q.some(q => q.txt.includes('새끼 늑대')));
    }); await pg.context().close();
  },
  async stats() {
    const pg = await open(); await run(pg, async (o, eq, ok, near) => {
      useSlot(0); const s = slot(); G = null; for (const id in PETS) { if (PETS[id].a) SAVE.ach[PETS[id].a] = 1; if (PETS[id].g) SAVE.pets[id] = 1; } s.pet = {}; const z = gearStats(s), W = { p_cat: ['gold', 10], p_squirrel: ['pot', 20], p_mole: ['def', 5], p_gryphon: ['air', 12], p_owl: ['cdr', 5], p_wolf: ['boss', 8], p_fox: ['crit', 5], p_deer: ['awk', 15] };
      for (const id in PETS) { s.pet = { id }; const q = gearStats(s), d = OPT_KEYS.filter(k => q[k] !== z[k]).map(k => [k, q[k] - z[k]]); eq(id, d, W[id] ? [W[id]] : []); }
      s.pet = { id: 'p_owl' }; const eqv = s.eq.wpn; s.eq.wpn = { ...(eqv || {}), s: 'wpn', b: 0, o: [['cdr', 28]] }; eq('한계', gearStats(s).cdr, 30); eq('일부는 늘어남', petCapped(s, 'p_owl'), false); s.eq.wpn.o = [['cdr', 31]]; eq('이미 한계', petCapped(s, 'p_owl'), true); s.eq.wpn = eqv;
      // 판을 시작한 뒤에는 바꿔도 그대로
      s.pet = { id: 'p_fox' }; TOWN.dg = 0; newGame(); const c = critRate(); s.pet = {}; eq('판 동안 그대로', [G.pet.id, critRate()], ['p_fox', c]); newGame(); eq('빼면 꺼짐', [G.pet, critRate()], [null, c - 5]);
    }); await pg.context().close();
  },
  async fight() {
    const pg = await open(); await run(pg, async (o, eq, ok, near) => {
      useSlot(0); const s = slot(); for (const id in PETS) if (PETS[id].a) SAVE.ach[PETS[id].a] = 1; const go = id => { s.pet = id ? { id } : {}; TOWN.dg = 0; newGame(); G.p.inv = 0; return G.p; }, R = Math.random;
      const foe = () => { const e = G.enemies.find(q => !q.dead); e.hp = e.maxHp = 1e7; e.state = 'idle'; e.z = 0; return e; }, hit = (e, m = {}) => { const h = e.hp; Math.random = () => .999; hitEnemy(e, { dmg: 20, kb: 0, lift: 0, stun: 0, stop: 0, shake: 0, ...m }, 1, 1); Math.random = R; return h - e.hp; };
      const room = () => { const r = G.rooms.find(q => q.foes && q.foes.length && !q.visited) || G.rooms.find(q => q.foes.length); enterRoom(r, 1); return r; }, need = () => { if (!G.enemies.some(e => !e.dead)) room(); for (let i = 0; i < 400 && !G.enemies.some(e => !e.dead); i++) update(1 / 60); return foe(); };
      let p = go('p_hedgehog'), e = need(); const a = hit(e); petHurt(p); near('고슴도치', hit(e) / a, 1.1); for (let i = 0; i < 62; i++) petUpdate(.05); eq('3초 뒤', hit(e), a);
      p = go('p_hedgehog'); need(); p.inv = 0; p.state = 'idle'; hurtPlayer(5, 1); ok('진짜로 맞으면 켜짐', p.petRage > 0);
      p = go('p_rabbit'); eq('구르기 전', petSpd(p), 1); petDodge(p); p.state = 'dodge'; petUpdate(1); p.state = 'idle'; eq('구른 뒤', petSpd(p), 1.15); petUpdate(1.9); eq('1.9초', petSpd(p), 1.15); petUpdate(.2); petUpdate(.01); eq('2초 뒤', petSpd(p), 1);
      p = go('p_newt'); e = need(); G.playT = 50; hit(e); near('화상', e.burnT, 3); near('화상 세기', e.burnMul * BURN_TICK.dmg * 6 / (MY_U * atkMul()), 1.2, .001); e.burnT = 0; G.playT = 54; hit(e); eq('5초 전에는 안 붙음', e.burnT, 0); G.playT = 55.1; hit(e, { tick: true }); eq('깎이는 피해로는 안 붙음', e.burnT, 0); e.burnT = 2; e.burnMul = 99; hit(e); eq('센 쪽이 남음', e.burnMul, 99);
      p = go('p_turtle'); p.hp = 10; const r = room(), v = Math.round(CFG.player.hp * .04); eq('새 방', p.hp, 10 + v); enterRoom(r, 1); eq('다시 온 방', p.hp, 10 + v); p.hp = CFG.player.hp; enterRoom(G.rooms.find(q => !q.visited), 1); eq('가득이면 그대로', p.hp, CFG.player.hp);
      p = go(''); e = need(); eq('펫 없으면', [hit(e), petSpd(p), e.burnT || 0], [a, 1, 0]); petHurt(p); petDodge(p); eq('안 켜짐', [petDmg(p), petSpd(p)], [1, 1]);
    }); await pg.context().close();
  },
  async follow() {
    const pg = await open(); await run(pg, async (o, eq, ok) => {
      useSlot(0); let t = 100, P; const step = (n, x, y, q = {}) => { for (let i = 0; i < n; i++) P = petFollow('T', typeof x === 'function' ? x(i) : x, y, t += 1 / 60, { rm: 1, w: 3000, face: 1, ...q }); return P; };
      step(1, 500, 380); eq('한 걸음 뒤', P.x, 442); step(120, i => 500 + i * 4, 380); ok('걸을 때', petRow(P, true) === 'walk' && P.x < 976 && P.x > 976 - 170); step(120, 976, 380); ok('멈추면 앉기 ' + petRow(P, true), petRow(P, true) === 'sit' && Math.abs(976 - P.x) < 76); step(500, 976, 380); eq('오래 있으면 잠', [petRow(P, true), petRow(P, false)], ['sleep', 'sit']); step(2, 990, 380); ok('깨기', petRow(P, true) !== 'sleep');
      step(1, 2500, 380); eq('순간 이동', P.x, 2442); step(1, 40, 380, { rm: 2 }); eq('방 옮기기 · 벽', P.x, 20); step(200, 1000, 380, { rm: 3 }); step(200, 1000, 380, { rm: 3, gap: 104, back: true }); ok('싸우면 물러남 ' + P.x, 1000 - P.x > 60);
      // 쓰다듬기: 문 · 주민 가까이에서는 안 돼요
      const s = slot(); s.pet = { id: 'p_cat', m: { p_cat: { n: '몽이' } } }; SAVE.tut = 1; goTown(); TOWN.open = false; TALK = null; VT.ask = null; VT.fade = null; vPlace('street', 1000, 390, 1); let gap = null; for (let x = 300; x < 3200 && gap === null; x += 20) { VT.x = x; if (!vFindNear()) gap = x; }
      VT.x = gap; VT.near = null; delete PETF.vil; petFollow('vil', VT.x, VT.y, 1, { rm: VT.at, face: 1 }); ok('쓰다듬을 수 있음', petNear()); pressed.clear(); pressed.add('atk'); villageInput(.016); pressed.clear(); ok('기뻐함', PETF.vil.joy > 1 && PETF.vil.love); eq('연달아는 안 됨', petPat(), false);
      const f = vThings().find(q => q.folk); VT.x = f.x + 20; VT.y = f.y; VT.near = vFindNear(); delete PETF.vil; petFollow('vil', VT.x, VT.y, 1, { rm: VT.at, face: 1 }); eq('주민 옆', [petNear(), petPat()], [false, false]);
    }); await pg.context().close();
  },
  async mirror() {
    const pg = await open(); await run(pg, async (o, eq, ok) => {
      useSlot(0); const s = slot(), key = k => { pressed.clear(); pressed.add(k); mirInput(.016); pressed.clear(); }, at = (r, c) => { const q = mirPetTile(r, c); mirClick(q.x + q.w / 2, q.y + q.h / 2); };
      s.pet = {}; s.dye = {}; for (const id in PETS) if (PETS[id].a) delete SAVE.ach[PETS[id].a]; SAVE.pets = {}; goTown(); mirTown(); key('Q'); eq('Q로 펫 탭', MIR.tab, 3); key('right'); eq('고양이', MIR.p.id, 'p_cat'); key('right'); eq('잠긴 것도 미리', MIR.p.id, 'p_squirrel'); mirSave(); ok('잠긴 것은 저장 안 됨', MIR && MIR.msgT > 0 && !s.pet.id);
      at(0, 1); eq('누르기', MIR.p.id, 'p_cat'); at(3, 3); eq('털색', mirPetV().c, 2); at(3, 0); ok('이름 칸', MIR.nm && nameIn.style.display === 'block'); nameIn.value = '몽이!'; key('start'); eq('이름', [MIR.nm, mirPetV().n, nameIn.style.display], [null, '몽이', 'none']);
      at(3, 0); nameIn.value = '취소'; key('pause'); eq('취소', [!!MIR, mirPetV().n], [true, '몽이']); mirSave(); eq('저장', [s.pet, MIR], [{ id: 'p_cat', m: { p_cat: { c: 2, n: '몽이' } } }, null]);
      s.gold = 200000; mirTown(); mirGo(3); mirPetPut(2, 1); eq('여우', MIR.p.id, 'p_fox'); key('atk'); eq('한 번은 묻기', [s.gold, petOwn('p_fox')], [200000, false]); key('atk'); eq('두 번에 삼', [s.gold, petOwn('p_fox')], [0, true]); mirReset(); eq('원래대로', MIR.p.id, undefined); mirSave(); eq('펫 없이', s.pet, { m: { p_cat: { c: 2, n: '몽이' } } });
      // 키보드로 끝까지: 줄마다 가고 단추까지
      mirTown(); mirGo(3); key('right'); const R = mirPetRows().length; for (let i = 0; i < R; i++) key('down'); eq('단추 줄', MIR.r, R); key('atk'); eq('저장 단추', [MIR, s.pet.id], [null, 'p_cat']); for (let i = 0; i < 20; i++) { mirTown(); mirGo(3); mirRandom(); ok('무작위는 가진 것만', petOwn(MIR.p.id)); mirClose(); }
      // 만들기 화면: 캐릭터 이름 칸이 지워지지 않게
      goSelect(); openCreate(); nameIn.value = '새친구'; selDye(); mirGo(3); mirPetPut(0, 1); mirNameOpen(); nameIn.value = '콩'; mirNameEnd(true); eq('캐릭터 이름 그대로', nameIn.value, '새친구'); mirNameOpen(); mirClose(); eq('닫아도 그대로', [nameIn.value, nameIn.style.display], ['새친구', 'block']); selDye(); mirGo(3); mirPetPut(0, 1); mirPetSet('n', '콩'); mirSave(); doCreate(); eq('새 캐릭터', slot().pet, { id: 'p_cat', m: { p_cat: { n: '콩' } } });
    }); await pg.context().close();
  },
  async phone() {
    const pg = await open(true, { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); await run(pg, async (o, eq, ok) => {
      useSlot(0); goTown(); mirTown(); mirGo(3); mirPetPut(0, 1); const k = cv.getBoundingClientRect().width / 960; mirPetRows().forEach((L, r) => L.forEach((v, c) => { const q = mirPetTile(r, c); if (Math.min(q.w, q.h) * k < 29) o.push(`작은 칸 ${r},${c} ${(q.w * k).toFixed()}×${(q.h * k).toFixed()}`); }));
      const A = mirPetRows().flatMap((L, r) => L.map((v, c) => mirPetTile(r, c))).concat([0, 1, 2, 3].map(mirTop), [0, 1, 2, 3].map(mirBtnB), [mirBuyB]); A.forEach((a, i) => A.slice(i + 1).forEach(q => { if (a.x < q.x + q.w && q.x < a.x + a.w && a.y < q.y + q.h && q.y < a.y + a.h) o.push('겹침 ' + JSON.stringify([a, q])); })); A.forEach(a => ok('창 밖 ' + JSON.stringify(a), a.x >= MW.x && a.x + a.w <= MW.x + MW.w && a.y + a.h <= MW.y + MW.h));
    }); await pg.waitForTimeout(200); await pg.screenshot({ path: OUT + 'phone.png' }); await pg.context().close();
  },
  async art() {   // 그림 좌표가 그림 안에 있고, 6색 모두 모양이 같은지
    const pg = await open(false); await run(pg, async (o, eq, ok) => { eq('12마리 그림', petList().length, 12); petList().forEach(petImg); await Promise.all(petList().map(id => petImg(id).decode()));
      for (const id of petList()) { const S = PET_SH[id], im = petImg(id), c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); eq(id + ' 높이', im.height, S.ch * 6); eq(id + ' 칸', ['sit', 'walk', 'joy', 'sleep'].map(k => S[k].length), [4, 6, 4, 2]);
        const D = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, w = c.width; let diff = 0, pink = 0; for (let y = 0; y < S.ch; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; for (let j = 1; j < 6; j++) if (D[i + 3] !== D[i + j * S.ch * w * 4 + 3]) diff++; if (D[i + 3] && Math.min(D[i], D[i + 2]) - D[i + 1] > 60) pink++; } eq(id + ' 모양', diff, 0); eq(id + ' 자홍 찌꺼기', pink, 0);
        for (const k of ['sit', 'walk', 'joy', 'sleep']) for (const q of S[k]) ok(id + ' 좌표 ' + k, q[0] + q[2] <= w && q[1] + q[3] <= S.ch && q[4] > 0 && q[4] < q[2] && q[3] >= 12 && q[3] <= 48); } }); await pg.context().close();
  },
  async shots() {
    const pg = await open(), shot = async n => { await pg.waitForTimeout(350); await pg.screenshot({ path: OUT + n + '.png' }); };
    await pg.evaluate(() => { useSlot(0); SAVE.tut = 1; OPT.tut = 0; const s = slot(); s.pet = { id: 'p_cat', m: { p_cat: { n: '몽이' } } }; goTown(); TOWN.open = false; TALK = null; vPlace('street', 1150, 395, 1); }); await shot('village');
    await pg.evaluate(() => { mirTown(); mirGo(3); }); await shot('mirror'); await pg.evaluate(() => mirPetPut(2, 1)); await shot('mirror_lock'); await pg.evaluate(() => { mirPetPut(0, 1); mirNameOpen(); }); await shot('mirror_name'); await pg.evaluate(() => { mirNameEnd(false); mirClose(); goSelect(); }); await shot('select');
    await pg.evaluate(() => { TOWN.dg = 0; newGame(); }); await pg.waitForTimeout(500); await shot('dungeon'); await pg.evaluate(() => { const r = G.rooms.find(q => q.foes && q.foes.length > 1); enterRoom(r, 1); G.p.x = 500; }); await pg.waitForTimeout(500); await shot('war'); await pg.context().close();
  }
};
(async () => { b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); for (const k of want) { const n = errs.length; try { await T[k](); } catch (e) { errs.push(k + ' 멈춤: ' + e.message.slice(0, 300)); } console.log(k, errs.length - n ? 'FAIL' : 'ok'); } console.log('ERRORS', errs); await b.close(); process.exit(errs.length ? 1 : 0); })();
