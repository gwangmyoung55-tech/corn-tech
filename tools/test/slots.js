// 캐릭터 칸 · 만들기 · 지우기 · 설정 · 배경음악 시험
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = [], ok = (c, m) => { if (!c) errs.push('FAIL ' + m); };
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  const S = '/tmp/db-test/shots/';
  // 예전 저장(v1)에서 옮겨 오기
  await pg.goto('file:///home/user/dungeon-breaker/index.html');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('db_save_v1', JSON.stringify({ chars: { aren: { lv: 7, gold: 500, job: '' }, mujin: { lv: 1 }, serin: { lv: 3, gold: 20 } } })); });
  await pg.reload(); await pg.waitForTimeout(600);
  let st = await pg.evaluate(() => SAVE.slots.map(s => `${s.cls}:${s.name}:${s.lv}`).join(','));
  ok(st === 'aren:아렌:7,serin:세린:3', 'migrate ' + st);
  // 빈 저장 → 첫 화면
  await pg.evaluate(() => localStorage.clear()); await pg.reload(); await pg.waitForTimeout(800);
  await pg.click('#game', { position: { x: 5, y: 5 } });
  await pg.screenshot({ path: S + 'slots_empty.png' });
  // Enter → 만들기 화면, 직업 바꾸기, 이름 쓰기
  await key(pg, 'Enter'); await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => SEL.mode === 'create'), 'create mode');
  ok(await pg.evaluate(() => document.activeElement.id === 'nameIn'), 'input focus');
  await key(pg, 'ArrowDown'); await pg.waitForTimeout(100);
  ok(await pg.evaluate(() => SEL.cls === 1), 'class change ' + await pg.evaluate(() => SEL.cls));
  await key(pg, 'Enter'); await pg.waitForTimeout(150);   // 이름 없이 → 오류
  ok(await pg.evaluate(() => SEL.mode === 'create' && SEL.msgT > 0), 'empty name error');
  await pg.keyboard.type('번개손 Q!'); await pg.waitForTimeout(150);
  await pg.screenshot({ path: S + 'slots_create.png' });
  await key(pg, 'Enter'); await pg.waitForTimeout(200);
  st = await pg.evaluate(() => SAVE.slots.map(s => `${s.cls}:${s.name}`).join(','));
  ok(st === 'mujin:번개손 Q', 'made ' + st);
  // 같은 이름 막기
  await pg.evaluate(() => { sel = 1; openCreate(); nameIn.value = '번개손 Q'; doCreate(); });
  ok(await pg.evaluate(() => SAVE.slots.length === 1 && SEL.msgT > 0), 'dup name');
  await pg.evaluate(() => { nameIn.value = '활쏘미'; SEL.cls = 2; doCreate(); });
  ok(await pg.evaluate(() => SAVE.slots.length === 2 && SAVE.slots[1].cls === 'serin'), 'second');
  await pg.click('#game', { position: { x: 5, y: 5 } });
  await pg.screenshot({ path: S + 'slots_list.png' });
  // 칸마다 따로: 골드를 바꿔 보고 다른 칸에 영향 없는지
  await pg.evaluate(() => { useSlot(0); slot().gold = 1234; writeSave(); useSlot(1); });
  ok(await pg.evaluate(() => slot().gold === 0 && CH.id === 'serin'), 'separate slots');
  // 마을로 들어가기 → 이름 표시 · 다시 고르기 화면
  await pg.evaluate(() => { sel = 0; }); await key(pg, 'Enter'); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => scene === 'town' && CH.id === 'mujin' && heroName() === '번개손 Q'), 'enter town');
  ok(await pg.evaluate(() => TALK && TALK.lines[0].who === 'kong' && TALK.lines[0].text.includes('번개손 Q')), 'kong hello'); await pg.evaluate(() => { TALK = null; });   // 새 캐릭터는 콩이가 이름을 물어요 (village.js)
  await pg.screenshot({ path: S + 'slots_town.png' });
  // 설정: O로 열기, 배경음악 줄이기, 흔들림 끄기
  await key(pg, 'KeyO'); await pg.waitForTimeout(100);
  ok(await pg.evaluate(() => OPT_OPEN), 'opt open');
  await key(pg, 'ArrowLeft'); await key(pg, 'ArrowLeft');
  await key(pg, 'ArrowDown'); await key(pg, 'ArrowDown'); await key(pg, 'Enter');
  await pg.waitForTimeout(150);
  await pg.screenshot({ path: S + 'slots_opt.png' });
  ok(await pg.evaluate(() => OPT.bgm === 4 && OPT.shake === false), 'opt values ' + await pg.evaluate(() => JSON.stringify(OPT)));
  await key(pg, 'Escape'); await pg.waitForTimeout(100);
  ok(await pg.evaluate(() => !OPT_OPEN && scene === 'town'), 'opt close');
  ok(await pg.evaluate(() => JSON.parse(localStorage.getItem('db_opt')).bgm === 4), 'opt saved');
  // 음악: 마을 곡이 돌고 있는지
  ok(await pg.evaluate(() => MU.id === 'town'), 'music town ' + await pg.evaluate(() => MU.id + '/' + (AC && AC.state)));
  // 모든 곡이 악보로 만들어지는지
  ok(await pg.evaluate(() => Object.keys(SONGS).every(id => songSteps(id).length === 256 && songSteps(id).some(e => e.some(x => x[0] === 'lead')))), 'songs');
  // 던전에 들어가면 던전 곡
  await pg.evaluate(() => { TOWN.dg = 0; TOWN.diff = 0; newGame(); scene = 'game'; TALK = null; }); await pg.waitForTimeout(300);   // 새 캐릭터라 이야기 창이 떠요 — 이 시험은 설정 · 음악만 봐요
  ok(await pg.evaluate(() => MU.id === 'forest'), 'music forest ' + await pg.evaluate(() => MU.id));
  await key(pg, 'KeyO'); await pg.waitForTimeout(100);
  ok(await pg.evaluate(() => OPT_OPEN && paused), 'opt pauses game');
  await key(pg, 'Escape'); await pg.waitForTimeout(80); await key(pg, 'KeyC'); await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => scene === 'title' && SEL.mode === 'list'), 'back to select ' + await pg.evaluate(() => scene));
  ok(await pg.evaluate(() => MU.id === 'select'), 'music select');
  // 지우기: Delete → 확인 창, 그만두기가 먼저
  await pg.evaluate(() => { sel = 1; }); await key(pg, 'Delete'); await pg.waitForTimeout(100);
  await pg.screenshot({ path: S + 'slots_del.png' });
  await key(pg, 'Enter'); await pg.waitForTimeout(100);
  ok(await pg.evaluate(() => SAVE.slots.length === 2 && SEL.mode === 'list'), 'del cancel');
  await key(pg, 'Delete'); await key(pg, 'ArrowLeft'); await key(pg, 'Enter'); await pg.waitForTimeout(100);
  ok(await pg.evaluate(() => SAVE.slots.length === 1 && SAVE.slots[0].name === '번개손 Q'), 'deleted');
  // 다시 불러와도 남아 있는지
  await pg.reload(); await pg.waitForTimeout(500);
  ok(await pg.evaluate(() => SAVE.slots.length === 1 && OPT.shake === false), 'persist');
  // 마우스: 빈 칸 두 번 눌러 만들기 화면
  await pg.mouse.click(scx = await pg.evaluate(() => (scardX(3) + SCARD.w / 2)), 230); await pg.mouse.click(scx, 230); await pg.waitForTimeout(100);
  ok(await pg.evaluate(() => SEL.mode === 'create'), 'click create');
  console.log('ERRORS', errs); await b.close();
})();
var scx;
async function key(pg, k) { await pg.keyboard.press(k); await pg.waitForTimeout(60); }
