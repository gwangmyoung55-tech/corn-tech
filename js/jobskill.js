// 던전 브레이커 — 뽑기 스킬 전직 변신: 갈래마다 이름 · 쓰는 법 · 특성이 달라져요 (아렌 12가지 · 무진 12가지 · 세린 12가지)
// 위쪽은 변신 표(JOBS[..].moves.n_* · traits.n_*), 아래쪽은 game.js가 한 줄씩 부르는 실행 함수예요. sprites.js 다음에 읽혀요.
// jd = 수련장에 보이는 "바뀐 효과" · 특성은 Lv24 · Lv32에 열려요 (JOB_NTRAIT)
const NO_N = { ...NO, zone: undefined, summon: undefined, parryMp: undefined, parryBoom: undefined, stab: undefined };
const pickF = (m, ...ids) => ids.map(i => m.frames[Math.min(i, m.frames.length - 1)]);
Object.assign(JOBS.aren[0].moves, {   // 풍검사: 멀리서 검기로
  n_thrust: m => ({ ...NO_N, name: '질풍 연섬', jd: '찌를 때마다 작은 검기가 날아가요', stab: 1, hits: m.hits, go: m.go, dmg: 5.6, stop: .025,
    actWave: { speed: 780, life: .32, scale: .55, dmg: 5, kb: 40, lift: 0 },
    up: { 3: { hits: [4, 5, 6, 7, 8, 10, 12], dmg: 4.7, actWave: { speed: 780, life: .32, scale: .55, dmg: 4.7, kb: 40, lift: 0 } }, 5: { actWave: { speed: 780, life: .36, scale: .6, dmg: 4.7, kb: 40, lift: 0, last: { scale: 1.5, dmg: 28, kb: 240, lift: 300, life: .5 } } } },
    upTxt: { 3: '일곱 번 찌른다', 5: '마지막 검기가 커지고 적을 띄운다' } }),
  n_dive: m => ({ ...NO_N, name: '활공 베기', jd: '공중을 미끄러지며 아래로 검기를 쏟아요', frames: pickF(m, 0, 1, 2, 2, 3, 3, 2, 3, 4, 5, 6, 7), fps: 12, hop: 520, go: [2, 8, 230], glide: { t: .62, z: 92 }, shoot: [3, 5, 7], hits: [10], dmg: 9, kb: 100, lift: 240, range: [-60, 100],
    wave: { speed: 420, life: .5, scale: .8, dmg: 11, down: 210 },
    up: { 3: { frames: pickF(m, 0, 1, 2, 2, 3, 3, 2, 2, 3, 3, 4, 5, 6, 7), go: [2, 10, 320], glide: { t: .8, z: 92 }, shoot: [3, 5, 7, 9], hits: [12], wave: { speed: 420, life: .5, scale: .8, dmg: 9.4, down: 210 } }, 5: { finWave: { speed: 780, life: .5, scale: 1.5, dmg: 28, kb: 220, lift: 320, kind: 'swave', both: true } } },
    upTxt: { 3: '더 오래 떠서 검기를 네 번 쏟는다', 5: '착지할 때 앞뒤로 큰 검기가 날아간다' } }),
  n_guard: m => ({ ...NO_N, name: '역풍', jd: '받아치면 날아온 공격을 되돌리고, 3초 동안 검기가 한 발씩 더 나가요 (피해 절반)', hits: m.hits, parryBack: { r: 190, dmg: 22 }, windBuff: 3, dmg: 42,
    up: { 3: { parryMp: 15 }, 5: { windBuff: 4.5 } },
    upTxt: { 3: '받아치면 MP 15 회복', 5: '검기가 더 나가는 시간이 4.5초로 늘어난다' } }),
  n_lance: m => ({ ...NO_N, name: '진공 관통', jd: '돌진하지 않고, 모은 만큼 커지는 검기를 쏴요', hits: undefined, ghost: undefined, shoot: [6], charge: { loop: [2, 3], max: 1.0, k: 1.2 }, dmg: 46, kb: 300, wave: { speed: 900, life: .6, scale: .9, grow: 1.1, fall: .8 },
    up: { 3: { charge: { loop: [2, 3], max: .6, k: 1.2 } }, 5: { dmg: 31, wave: { speed: 900, life: .65, scale: .9, grow: 1.1, fall: .8, n: 2 } } },
    upTxt: { 3: '힘을 더 빨리 모은다', 5: '검기가 두 발 나간다' } }),
  n_ward: m => ({ ...NO_N, name: '폭풍 결계', jd: '결계가 도는 동안 앞뒤로 검기를 계속 뿌려요', hits: m.hits, ring: true,
    zone: { rx: 120, ry: 50, dur: 4, every: .4, dmg: 4.4, follow: true, look: 'blades', col: '#7fd8ff', wv: { every: .8, dmg: 6, scale: .7, life: .4, speed: 640 } },
    up: { 3: { zone: { rx: 120, ry: 50, dur: 6, every: .4, dmg: 4.6, follow: true, look: 'blades', col: '#7fd8ff', wv: { every: .8, dmg: 6, scale: .7, life: .4, speed: 640 } } }, 5: { zone: { rx: 120, ry: 50, dur: 6, every: .4, dmg: 4.8, follow: true, look: 'blades', col: '#7fd8ff', pull: 140, wv: { every: .8, dmg: 6.4, scale: .8, life: .45, speed: 660 } } } },
    upTxt: { 3: '결계가 6초 동안 남는다', 5: '둘레 적을 끌어당긴다' } }),
  n_swords: m => ({ ...NO_N, name: '비검진', jd: '검들이 곁에서 떠다니며 적에게 검기를 쏴요', hits: m.hits,
    summon: { ...m.summon, dmg: 6.8, wv: { speed: 700, life: .6, scale: .5 } },
    up: { 3: { summon: { ...m.summon, n: 5, dmg: 5.8, wv: { speed: 700, life: .6, scale: .5 } } }, 5: { summon: { ...m.summon, n: 5, dmg: 5.8, wv: { speed: 700, life: .6, scale: .5 }, finale: { rx: 150, ry: 60, dmg: 48, lift: 420, col: '#bfefff' } } } },
    upTxt: { 3: '검이 다섯 자루가 된다', 5: '끝날 때 검이 한꺼번에 내리꽂힌다' } }),
});
Object.assign(JOBS.aren[1].moves, {   // 광검사: 무거운 한 방
  n_thrust: m => ({ ...NO_N, name: '대검 삼연격', jd: '세 번 내려쳐요 · 칠 때마다 박자에 맞춰 다시 누르면 강타!', frames: pickF(m, 0, 0, 1, 1, 3, 4, 1, 1, 3, 4, 1, 1, 10, 11, 12), fps: 13, hits: [5, 9, 13], go: [4, 13, 110], beat: { win: .16, k: 1.5 }, heavy: true, dmg: 12, kb: 90, stun: .5, stop: .07, shake: 4, range: [-10, 118], arc: { r: 104, a0: -1.2, a1: .8 },
    up: { 3: { beat: { win: .16, k: 1.5, boom: { rx: 90, ry: 40, dmg: 5, lift: 0, kb: 60, col: '#ffb05a' } } }, 5: { beat: { win: .16, k: 1.5, boom: { rx: 130, ry: 52, dmg: 18, lift: 160, kb: 80, col: '#ffb05a' } } } },
    upTxt: { 3: '강타가 땅을 터뜨린다', 5: '폭발이 커지고 적을 띄운다' } }),
  n_dive: m => ({ ...NO_N, name: '처형 낙하', jd: '떠 있거나 쓰러진 적을 내리꽂으면 피해가 두 배예요', frames: m.frames, hop: 500, go: [1, 5, 150], hits: m.hits, heavy: true, dmg: 37, kb: 140, lift: 0, spike: true, execK: 2, stop: .12, shake: 9, zr: [-170, 150], range: [-70, 110], depthTol: 46,
    up: { 3: { go: [1, 5, 240], range: [-175, 110] }, 5: { lateBoom: { rx: 140, ry: 54, dmg: 38, lift: 320, col: '#ffb05a' } } },
    upTxt: { 3: '더 멀리 뛰고, 뛰어넘은 적도 맞는다', 5: '꽂은 자리가 크게 터진다' } }),
  n_guard: m => ({ ...NO_N, name: '강철 태세', jd: '받아치면 땅이 크게 터져요', hits: m.hits, heavy: true, dmg: 42, parryBoom: { rx: 150, ry: 60, dmg: 34, lift: 360, col: '#ffb05a' },
    up: { 3: { parryMp: 15 }, 5: { parryBoom: { rx: 190, ry: 72, dmg: 52, lift: 420, col: '#ffb05a' } } },
    upTxt: { 3: '받아치면 MP 15 회복', 5: '땅 폭발이 훨씬 커진다' } }),
  n_lance: m => ({ ...NO_N, name: '성벽 부수기', jd: '앞의 적을 밀고 달려가 끝에서 크게 터뜨려요 (보스는 안 밀려요)', charge: { loop: [2, 3], max: 1.0, k: 1.2 }, frames: m.frames, go: [4, 6, 300], hits: [6], ghost: true, shove: true, heavy: true, dmg: 42, kb: 200, range: [-300, 130], boom: { rx: 120, ry: 50, dmg: 21, lift: 340, col: '#ffb05a' },
    up: { 3: { charge: { loop: [2, 3], max: .6, k: 1.2 } }, 5: { boom: { rx: 165, ry: 62, dmg: 44, lift: 420, col: '#ffb05a' } } },
    upTxt: { 3: '힘을 더 빨리 모은다', 5: '끝 폭발이 훨씬 커진다' } }),
  n_ward: m => ({ ...NO_N, name: '중력 결계', jd: '적을 끌어모아 짓누르다 마지막에 터져요 (보스는 피해 +20%)', hits: m.hits, ring: true, heavy: true,
    zone: { rx: 125, ry: 52, dur: 4, every: .4, dmg: 5.8, follow: true, look: 'gravity', col: '#ffb05a', pull: 220, bossK: 1.2, finale: { rx: 150, ry: 60, dmg: 28, lift: 380, col: '#ffb05a' } },
    up: { 3: { zone: { rx: 125, ry: 52, dur: 6, every: .4, dmg: 6, follow: true, look: 'gravity', col: '#ffb05a', pull: 220, bossK: 1.2, finale: { rx: 150, ry: 60, dmg: 28, lift: 380, col: '#ffb05a' } } }, 5: { zone: { rx: 125, ry: 52, dur: 6, every: .4, dmg: 6, follow: true, look: 'gravity', col: '#ffb05a', pull: 220, bossK: 1.2, finale: { rx: 200, ry: 76, dmg: 36, lift: 460, col: '#ffb05a' } } } },
    upTxt: { 3: '결계가 6초 동안 남는다', 5: '마지막 폭발이 커진다' } }),
  n_swords: m => ({ ...NO_N, name: '거검 강림', jd: '거대한 검이 떨어져 꽂히고, 박힌 동안 땅이 울려요', hits: m.hits, heavy: true, dmg: 12,
    titan: { off: 140, delay: .4, rx: 125, ry: 52, dmg: 58, lift: 420, dur: 4, every: .8, tick: 12 },
    up: { 3: { titan: { off: 140, delay: .4, rx: 125, ry: 52, dmg: 70, lift: 420, dur: 6.4, every: .8, tick: 15 } }, 5: { titan: { off: 140, delay: .4, rx: 125, ry: 52, dmg: 64, lift: 420, dur: 6.4, every: .8, tick: 13, fin: { rx: 170, ry: 66, dmg: 28, lift: 440, col: '#ffb05a' } } } },
    upTxt: { 3: '더 세게 떨어지고 오래 박혀 있다', 5: '뽑힐 때 한 번 더 터진다' } }),
});
const NO_MN = { ...NO_MJ, zone: undefined, summon: undefined, smoke: undefined, trapAt: undefined, trap: undefined, star: undefined, arrow: undefined, spread: undefined, mark: undefined };
Object.assign(JOBS.mujin[0].moves, {   // 영검객: 그림자 · 뒤잡기
  n_star: m => ({ ...NO_MN, name: '그림자 표창', jd: '맞힌 적에게 표식 · 3초 안에 다시 누르면 그 적 뒤로 이동해요', shoot: m.shoot, star: true, spread: 3, dmg: 12, mark: true, starTp: { t: 3 }, arrow: { speed: 1000, life: .5 },
    up: { 3: { spread: 5 }, 5: { arrow: { speed: 1000, life: .55, pierce: true } } },
    upTxt: { 3: '표창 다섯 개를 던진다', 5: '표창이 적을 꿰뚫는다' } }),
  n_trip: m => ({ ...NO_MN, name: '그림자 덫줄', jd: '그림자가 길게 뻗어 닿은 적을 모두 묶어요 (보스는 피해 +20%)', hits: m.hits, dmg: 42, kb: 0, lift: 0, stun: .4, range: [-10, 270], depthTol: 40, rootHit: 1.2, bossK: 1.2, lineFx: true, pierceGuard: true,
    up: { 3: { range: [-10, 390] }, 5: { rootVuln: .2 } },
    upTxt: { 3: '그림자가 더 길게 뻗는다', 5: '묶인 적은 받는 피해 +20%' } }),
  n_smoke: m => ({ ...NO_MN, name: '무영진', jd: '연기 안에서 은신해요 · 은신을 깨는 첫 타격은 치명타', inv: m.inv, go: m.go, smoke: { rx: 150, ry: 60, dur: 4, hide: true },
    up: { 3: { smoke: { rx: 150, ry: 60, dur: 6, hide: true } }, 5: { smoke: { rx: 150, ry: 60, dur: 6, hide: true, mark: true, poison: { n: 1, dur: 3, dmg: 3 } } } },
    upTxt: { 3: '연기가 6초 동안 남는다', 5: '연기 속 적에게 표식과 독' } }),
  n_btrap: m => ({ ...NO_MN, name: '그림자 문', jd: '덫이 터지면 그 자리로 순간이동해 한 번 더 베어요', hits: m.hits, trapAt: { off: 100, n: 1 }, trap: { rx: 100, ry: 44, dmg: 36, kb: 40, lift: 0, root: 1.2, col: '#b48cff', door: { dmg: 11 } },
    up: { 3: { trapAt: { off: 100, n: 2 } }, 5: { trapAt: { off: 100, n: 2 }, trap: { rx: 140, ry: 56, dmg: 38, kb: 40, lift: 0, root: 1.2, col: '#b48cff', door: { dmg: 10 } } } },
    upTxt: { 3: '덫을 두 개 놓는다', 5: '덫이 더 크게 터진다' } }),
  n_gale: m => ({ ...NO_MN, name: '무영 처형', jd: '표식이 붙은 적 모두를 한순간에 베어요 (없으면 가까운 한 명 · 보스는 피해 +60%)', hits: m.hits, range: [9e4, 9e4], dmg: 72, kb: 120, stun: .6, pierceGuard: true, bossK: 1.6, execAll: { r: 640, near: 360, n: 1, k: 1 },
    up: { 3: { execAll: { r: 640, near: 360, n: 2, k: .5 } }, 5: { execAll: { r: 640, near: 360, n: 3, k: .5 } } },
    upTxt: { 3: '두 번에 나눠 벤다', 5: '잔상 베기가 한 번 더 들어간다' } }),
  n_clone: m => ({ ...NO_MN, name: '영귀 군단', jd: '분신이 적 뒤에 서서 내 공격을 따라 하고, 틈틈이 스스로도 베어요', hits: m.hits, ring: true, summon: { ...m.summon, hunt: { every: 1.2, dmg: 4 } },
    up: { 3: { summon: { ...m.summon, n: 3, hunt: { every: 1.2, dmg: 4 } } }, 5: { summon: { ...m.summon, n: 3, hunt: { every: 1.2, dmg: 4 }, finale: { rx: 170, ry: 64, dmg: 65, lift: 420, col: '#d0b8ff' } } } },
    upTxt: { 3: '분신이 셋이 된다', 5: '끝날 때 분신이 돌진하며 터진다' } }),
});
Object.assign(JOBS.mujin[1].moves, {   // 광도객: 연타 · 흡혈
  n_star: m => ({ ...NO_MN, name: '되돌이 표창', jd: '표창이 돌아오며 한 번 더 베고, 받으면 쿨타임이 1.5초로 줄어요', mp: 12, shoot: m.shoot, star: true, spread: 1, dmg: 14, back: { k: 1 }, arrow: { speed: 1000, life: .36, pierce: true },
    up: { 3: { spread: 2, dmg: 12 }, 5: { back: { k: 1.25, big: 1.6 } } },
    upTxt: { 3: '표창 두 개를 던진다', 5: '돌아올 때 커지고 피해 +25%' } }),
  n_trip: m => ({ ...NO_MN, name: '휩쓸기', jd: '둘레를 두 번 쓸고, 맞힌 수만큼 4초 동안 빨라져요 (최대 +25%)', frames: pickF(m, 0, 1, 2, 3, 2, 3, 4, 5), fps: 15, hits: [4, 6], dmg: 21, kb: 70, lift: 160, range: [-110, 120], depthTol: 44, ring: true, haste: .05,
    up: { 3: { range: [-150, 165], depthTol: 58 }, 5: { frames: pickF(m, 0, 1, 2, 3, 2, 3, 2, 3, 4, 5), hits: [4, 6, 8], dmg: 16.5 } },
    upTxt: { 3: '더 넓게 쓴다', 5: '세 번 쓴다' } }),
  n_smoke: m => ({ ...NO_MN, name: '피안개', jd: '숨는 대신 안개 안에서 광폭해져요 · 안개 속 적은 계속 다쳐요', inv: m.inv, smoke: { rx: 160, ry: 64, dur: 4, mist: 4 },
    up: { 3: { smoke: { rx: 160, ry: 64, dur: 6, mist: 4 } }, 5: { smoke: { rx: 160, ry: 64, dur: 6, mist: 13 } } },
    upTxt: { 3: '안개가 6초 동안 남는다', 5: '안개 피해가 세 배로 커진다' } }),
  n_btrap: m => ({ ...NO_MN, name: '톱날 지옥', jd: '한 번 터지지 않고 4초 동안 계속 갈아 버리는 톱날을 놓아요', hits: m.hits, saw: { n: 1, off: 100, rx: 80, ry: 36, dur: 4, every: .25, dmg: 3.2 },
    up: { 3: { saw: { n: 2, off: 80, rx: 80, ry: 36, dur: 4, every: .25, dmg: 3.1 } }, 5: { saw: { n: 2, off: 90, rx: 110, ry: 46, dur: 4, every: .25, dmg: 3.6 } } },
    upTxt: { 3: '톱날을 두 개 놓는다', 5: '톱날이 커진다' } }),
  n_gale: m => ({ ...NO_MN, name: '피의 사냥', jd: 'HP 8%를 바치고 달려들어 연달아 베어요 (보스는 피해 +40%) · 맞힐 때마다 HP 2%를 되찾아요', hits: [4, 5, 6, 7], blood: { pay: .08, back: .02 }, lunge: { r: 380, t: .2 }, dmg: 18.5, kb: 20, stun: .5, stop: .05, bossK: 1.4, range: [-80, 185], depthTol: 40, xslash: true, pierceGuard: true,
    up: { 3: { frames: pickF(m, 0, 1, 2, 3, 4, 5, 4, 5, 6, 7), hits: [4, 5, 6, 7, 8], dmg: 16 }, 5: { boom: { rx: 130, ry: 60, dmg: 40, lift: 380, col: '#ff6a6a' } } },
    upTxt: { 3: '한 번 더 이어 벤다', 5: '마지막에 피가 터진다' } }),
  n_clone: m => ({ ...NO_MN, name: '광란의 화신', jd: '6초 동안 화신이 되어 내 타격이 모두 한 번 더 들어가요', hits: m.hits, ring: true, ava: { dur: 6, k: .9 },
    up: { 3: { ava: { dur: 8, k: 1.15 } }, 5: { ava: { dur: 8, k: 1.2, fin: { rx: 170, ry: 66, dmg: 90, lift: 440, col: '#ff6a6a' } } } },
    upTxt: { 3: '화신이 2초 더 이어지고 더 세진다', 5: '끝날 때 크게 터진다' } }),
});
const NO_SN = { ...NO_SR, zone: undefined, summon: undefined, poison: undefined, poisonSpread: undefined, yank: undefined, trapAt: undefined, trap: undefined, mark: undefined };
Object.assign(JOBS.serin[0].moves, {   // 명궁: 모아서 한 발
  n_pierce: m => ({ ...NO_SN, name: '천리시', jd: '방 끝까지 날아가 벽에 튕겨 돌아오며 모두 꿰뚫어요', shoot: m.shoot, heavy: true, dmg: 18.5, arrow: { speed: 1300, life: 6, pierce: true, big: true }, wallB: { n: 1, k: 1 },
    up: { 3: { wallB: { n: 2, k: 1 } }, 5: { dmg: 21, wallB: { n: 2, k: 1, big: 1.6 } } },
    upTxt: { 3: '벽에 두 번 튕긴다', 5: '화살이 커지고 더 세진다' } }),
  n_venom: m => ({ ...NO_SN, name: '맹독 저격', jd: '한 발로 독을 끝까지 쌓아요', shoot: m.shoot, dmg: 21, arrow: { speed: 1200, life: .8, big: true }, poison: { n: POISON.max, dur: 3, dmg: 1.4 },
    up: { 3: { poison: { n: POISON.max, dur: 4.5, dmg: 1.5 } }, 5: { poisonSpread: { rx: 160 } } },
    upTxt: { 3: '독이 4.5초로 길어진다', 5: '맞은 적 둘레로 독이 퍼진다' } }),
  n_rope: m => ({ ...NO_SN, name: '사슬 화살', jd: '적 둘을 사슬로 이어요 · 한쪽이 받은 피해의 40%가 다른 쪽에도 (혼자면 받는 피해 +15%)', shoot: m.shoot, dmg: 29, arrow: { speed: 1100, life: .75 }, link: { n: 2, t: 5, k: .4 },
    up: { 3: { link: { n: 3, t: 5, k: .4 } }, 5: { link: { n: 3, t: 8, k: .4 } } },
    upTxt: { 3: '적 셋까지 잇는다', 5: '사슬이 8초 동안 이어진다' } }),
  n_bomb: m => ({ ...NO_SN, name: '저격 지뢰', jd: '덫을 화살로 맞히면 두 배로 터져요', inv: m.inv, go: m.go, hits: m.hits, trapAt: { off: 150, n: 1 }, trap: { rx: 115, ry: 48, dmg: 33, kb: 160, lift: 0, col: '#9fe07a', snipe: 2 },
    up: { 3: { trapAt: { off: 150, n: 2 } }, 5: { trapAt: { off: 150, n: 2 }, trap: { rx: 155, ry: 58, dmg: 39, kb: 160, lift: 420, col: '#9fe07a', snipe: 2 } } },
    upTxt: { 3: '덫을 두 개 놓는다', 5: '폭발이 커지고 적을 띄운다' } }),
  n_whirl: m => ({ ...NO_SN, name: '태풍의 눈', jd: '눌러서 다 모아 쏘면 적을 한곳에 모으는 큰 태풍이 돼요', charge: { loop: [1, 2], max: .8, k: .5 }, shoot: m.shoot, dmg: 12, kb: 0, arrow: { speed: 1000, life: .7, big: true },
    zone: { at: 'hit', rx: 90, ry: 40, dur: 3, every: .4, dmg: 6, pull: 140, lift: 0, col: '#b8ffb0', typh: true }, zoneFull: { rx: 150, ry: 60, dur: 3, every: .4, dmg: 5.6, pull: 260, lift: 0, col: '#b8ffb0', typh: true },
    up: { 3: { zone: { at: 'hit', rx: 100, ry: 44, dur: 4, every: .4, dmg: 6, pull: 160, lift: 0, col: '#b8ffb0', typh: true }, zoneFull: { rx: 150, ry: 60, dur: 4, every: .4, dmg: 5.6, pull: 260, lift: 0, col: '#b8ffb0', typh: true } },
      5: { zone: { at: 'hit', rx: 100, ry: 44, dur: 4, every: .4, dmg: 6, pull: 160, lift: 0, col: '#b8ffb0', typh: true, finale: { rx: 130, ry: 54, dmg: 40, lift: 400, col: '#d8ffd0' } }, zoneFull: { rx: 150, ry: 60, dur: 4, every: .4, dmg: 5.6, pull: 260, lift: 0, col: '#b8ffb0', typh: true, finale: { rx: 190, ry: 74, dmg: 40, lift: 440, col: '#d8ffd0' } } } },
    upTxt: { 3: '태풍이 4초 동안 남는다', 5: '태풍이 끝날 때 터진다' } }),
  n_hawk: m => ({ ...NO_SN, name: '천공의 매', jd: '큰 매가 화면을 가로지르며 모두 꿰뚫고 표식을 남겨요', shoot: m.shoot, dmg: 12, mark: true, arrow: m.arrow, summon: { kind: 'hawk', n: 1, dur: 8, every: 1.6, dmg: 13, mark: true, col: '#d8ffb0', cross: { sc: 2.2 } },
    up: { 3: { summon: { kind: 'hawk', n: 1, dur: 8, every: .95, dmg: 15, mark: true, col: '#d8ffb0', cross: { sc: 2.2 } } }, 5: { summon: { kind: 'hawk', n: 1, dur: 8, every: .95, dmg: 26, mark: true, col: '#d8ffb0', cross: { sc: 3 } } } },
    upTxt: { 3: '더 자주 난다', 5: '매가 커지고 더 세진다' } }),
});
Object.assign(JOBS.serin[1].moves, {   // 석궁사: 연발 · 폭발
  n_pierce: m => ({ ...NO_SN, name: '벽력 볼트', jd: '맞은 적에게서 옆 적으로 번개가 다섯 번 튕겨요 (혼자면 그 적을 두 번 더)', shoot: m.shoot, boltLook: true, heavy: true, dmg: 24, kb: 140, arrow: { speed: 1250, life: .75 }, zap: { n: 5, dmg: 8, r: 280 },
    up: { 3: { dmg: 32, zap: { n: 7, dmg: 13, r: 280 } }, 5: { zap: { n: 7, dmg: 15, r: 300, boom: { rx: 60, ry: 30, dmg: 6, lift: 0, kb: 40, col: '#ffe27a' } } } },
    upTxt: { 3: '일곱 번 튕긴다', 5: '튕길 때마다 작게 터진다' } }),
  n_venom: m => ({ ...NO_SN, name: '독침 산탄', jd: '가까이에서 독침 다섯 발을 흩뿌려요', shoot: m.shoot, boltLook: true, spread: 5, dmg: 6, kb: 50, arrow: { speed: 950, life: .3 }, poison: { n: 1, dur: 3, dmg: 1.2 },
    up: { 3: { spread: 7, dmg: 6.4, poison: { n: 1, dur: 3, dmg: 1.5 } }, 5: { poisonSpread: { rx: 150 } } },
    upTxt: { 3: '독침 일곱 발을 뿌린다', 5: '맞은 적 둘레로 독이 퍼진다' } }),
  n_rope: m => ({ ...NO_SN, name: '갈고리 볼트', jd: '맞히면 적을 끌어오고 강화 볼트 3발이 채워져요', shoot: m.shoot, boltLook: true, dmg: 30, kb: 0, stun: .6, arrow: { speed: 1050, life: .7 }, yank: {}, hitPower: 3,
    up: { 3: { yank: { wide: 120 } }, 5: { yank: { wide: 120, lift: 380 } } },
    upTxt: { 3: '둘레 적도 같이 끌려온다', 5: '끌어온 적을 띄운다' } }),
  n_bomb: m => ({ ...NO_SN, name: '점착 폭탄', jd: '적에게 붙은 폭탄이 3초 뒤 터져요 · 볼트로 맞힐수록 커져요', inv: m.inv, go: m.go, shoot: m.hits, boltLook: true, dmg: 5, kb: 0, arrow: { speed: 1000, life: .7 }, stick: { n: 1, t: 3, grow: .15, rx: 100, ry: 44, dmg: 29, lift: 0 },
    up: { 3: { stick: { n: 2, t: 3, grow: .15, rx: 100, ry: 44, dmg: 31, lift: 0 } }, 5: { stick: { n: 2, t: 3, grow: .15, rx: 120, ry: 50, dmg: 38, lift: 400 } } },
    upTxt: { 3: '두 적에게 붙인다 (혼자면 두 개)', 5: '폭발이 커지고 적을 띄운다' } }),
  n_whirl: m => ({ ...NO_SN, name: '화염 폭풍', jd: '맞은 자리에 불기둥이 타올라요', shoot: m.shoot, boltLook: true, dmg: 12, kb: 0, arrow: { speed: 1000, life: .6 }, zone: { at: 'hit', rx: 90, ry: 40, dur: 3, every: .4, dmg: 6.2, look: 'fire', col: '#ff9a4a' },
    up: { 3: { zone: { at: 'hit', rx: 100, ry: 44, dur: 4, every: .4, dmg: 6.2, look: 'fire', col: '#ff9a4a' } }, 5: { zone: { at: 'hit', rx: 100, ry: 44, dur: 4, every: .4, dmg: 6.2, look: 'fire', col: '#ff9a4a', finale: { rx: 150, ry: 62, dmg: 42, lift: 420, col: '#ffb05a' } } } },
    upTxt: { 3: '불기둥이 4초 동안 남는다', 5: '끝날 때 크게 터진다' } }),
  n_hawk: m => ({ ...NO_SN, name: '폭격 매', jd: '매가 적 머리 위로 폭발 볼트를 떨어뜨려요', shoot: m.shoot, boltLook: true, dmg: 12, mark: true, arrow: m.arrow, summon: { kind: 'hawk', n: 1, dur: 8, every: 1, range: 520, dmg: 9, mark: true, col: '#ffd27a', drop: { rx: 70, ry: 34 } },
    up: { 3: { summon: { kind: 'hawk', n: 2, dur: 8, every: 1, range: 520, dmg: 9, mark: true, col: '#ffd27a', drop: { rx: 70, ry: 34 } } }, 5: { summon: { kind: 'hawk', n: 2, dur: 8, every: 1, range: 520, dmg: 14, mark: true, col: '#ffd27a', drop: { rx: 100, ry: 44 } } } },
    upTxt: { 3: '매가 두 마리가 된다', 5: '폭발이 커진다' } }),
});
const JOB_NTRAIT = [24, 32];
const bothZone = (m, f) => ({ zone: { ...m.zone, ...f(m.zone) }, ...(m.zoneFull ? { zoneFull: { ...m.zoneFull, ...f(m.zoneFull) } } : {}) });
Object.assign(JOBS.serin[0].traits, {
  n_pierce: [{ n: '되튐의 힘', d: '벽에 튕길 때마다 피해 +20%', f: m => ({ wallB: { ...m.wallB, k: 1.2 } }) }, { n: '돌아온 표식', d: '튕긴 화살에 맞은 적에게 표식', f: m => ({ wallB: { ...m.wallB, mark: true } }) }],
  n_venom: [{ n: '깊은 독', d: '독 걸린 적이 받는 피해 +10%', f: m => ({ poison: { ...m.poison, vuln: .1 } }) }, { n: '독 폭발', d: '독 걸린 적이 쓰러지면 터지며 독이 옮아요', f: m => ({ poison: { ...m.poison, burst: true } }) }],
  n_rope: [{ n: '단단한 사슬', d: '나누는 피해가 50%로', f: m => ({ link: { ...m.link, k: .5 } }) }, { n: '사슬 폭발', d: '이어진 적이 쓰러지면 남은 적에게 폭발', f: m => ({ link: { ...m.link, burst: 40 } }) }],
  n_bomb: [{ n: '넓은 폭발', d: '폭발이 30% 넓어져요', f: m => ({ trap: { ...m.trap, rx: m.trap.rx * 1.3, ry: m.trap.ry * 1.3 } }) }, { n: '정조준', d: '화살로 터뜨리면 남은 쿨타임 절반', f: m => ({ trap: { ...m.trap, snipeCd: .5 } }) }],
  n_whirl: [{ n: '깊은 태풍', d: '끌어당기는 힘 +50%', f: m => bothZone(m, z => ({ pull: z.pull * 1.5 })) }, { n: '태풍을 탄 화살', d: '태풍을 지난 화살 피해 +20%', f: m => bothZone(m, () => ({ ride: 1.2 })) }],
  n_hawk: [{ n: '사냥감', d: '표식이 붙은 적에게 매 피해 +25%', f: m => ({ summon: { ...m.summon, mk: { markK: .25 } } }) }, { n: '먼 하늘', d: '멀리 있는 적에게 매 피해 +25%', f: m => ({ summon: { ...m.summon, mk: { ...m.summon.mk, farK: 1.25 } } }) }],
});
Object.assign(JOBS.serin[1].traits, {
  n_pierce: [{ n: '번개 장전', d: '쏘면 강화 볼트 2발 충전', f: () => ({ castPower: 2 }) }, { n: '빠른 벽력', d: '쿨타임 -25%', f: m => ({ cd: m.cd * .75 }) }],
  n_venom: [{ n: '코앞 사격', d: '가까울수록 피해 최대 +30%', f: () => ({ closeK: .3 }) }, { n: '쏘고 물러나기', d: '뒤로 물러나며 쏘고, 그동안 맞지 않아요', f: () => ({ go: [4, 6, -140], inv: [4, 6] }) }],
  n_rope: [{ n: '가득 채운 갈고리', d: '강화 볼트 2발 더 충전', f: m => ({ hitPower: m.hitPower + 2 }) }, { n: '갈고리 묶기', d: '맞은 적을 0.8초 묶어요', f: () => ({ rootHit: .8 }) }],
  n_bomb: [{ n: '빨리 크는 폭탄', d: '볼트를 맞을 때마다 더 크게 자라요', f: m => ({ stick: { ...m.stick, grow: .22 } }) }, { n: '폭발 장전', d: '폭탄이 터지면 강화 볼트 3발 충전', f: m => ({ stick: { ...m.stick, power: 3 } }) }],
  n_whirl: [{ n: '넓은 불길', d: '불기둥이 30% 넓어져요', f: m => bothZone(m, z => ({ rx: z.rx * 1.3, ry: z.ry * 1.3 })) }, { n: '꺼지지 않는 불', d: '볼트가 지나가면 1초씩 더 타요 (최대 3초)', f: m => bothZone(m, () => ({ feed: 3 })) }],
  n_hawk: [{ n: '빠른 폭격', d: '떨어뜨리는 간격 -25%', f: m => ({ summon: { ...m.summon, every: m.summon.every * .75 } }) }, { n: '마지막 폭격', d: '끝날 때 한꺼번에 다섯 발', f: m => ({ summon: { ...m.summon, last: 5 } }) }],
});
Object.assign(JOBS.mujin[0].traits, {
  n_star: [{ n: '뒤잡기', d: '이동한 뒤 첫 타격은 치명타', f: m => ({ starTp: { ...m.starTp, crit: true } }) }, { n: '빠른 그림자', d: '이동하면 남은 쿨타임 -40%', f: m => ({ starTp: { ...m.starTp, cd: .6 } }) }],
  n_trip: [{ n: '깊은 덫줄', d: '0.8초 더 묶어요', f: m => ({ rootHit: m.rootHit + .8 }) }, { n: '등 뒤의 줄', d: '뒤에서 맞히면 피해 +25%', f: () => ({ backK: 1.25 }) }],
  n_smoke: [{ n: '짙은 연기', d: '연기가 30% 넓어져요', f: m => ({ smoke: { ...m.smoke, rx: m.smoke.rx * 1.3, ry: m.smoke.ry * 1.3 } }) }, { n: '끝없는 은신', d: '연기 안에서 처치하면 다시 은신', f: m => ({ smoke: { ...m.smoke, again: true } }) }],
  n_btrap: [{ n: '문 너머의 칼', d: '순간이동해 베는 피해 +40%', f: m => ({ trap: { ...m.trap, door: { dmg: m.trap.door.dmg * 1.4 } } }) }, { n: '문의 표식', d: '덫에 걸린 적에게 표식', f: () => ({ mark: true }) }],
  n_gale: [{ n: '보이지 않는 칼', d: '베는 동안 맞지 않아요', f: () => ({ inv: [1, 8] }) }, { n: '연속 처형', d: '처치한 적마다 쿨타임 1.5초 감소', f: () => ({ killCut: 1.5 }) }],
  n_clone: [{ n: '긴 그림자', d: '분신이 2초 더 남아요', f: m => ({ summon: { ...m.summon, dur: m.summon.dur + 2 } }) }, { n: '날카로운 분신', d: '분신의 피해 +30%', f: m => ({ summon: { ...m.summon, mimic: m.summon.mimic * 1.3, hunt: { ...m.summon.hunt, dmg: m.summon.hunt.dmg * 1.3 } } }) }],
});
Object.assign(JOBS.mujin[1].traits, {
  n_star: [{ n: '달아오른 표창', d: '받을 때마다 피해 +6% (최대 +30% · 4초 안에 다시 던지기)', f: m => ({ back: { ...m.back, heat: .06 } }) }, { n: '피의 표창', d: '준 피해의 8%만큼 HP를 회복해요', f: () => ({ leech: .08 }) }],
  n_trip: [{ n: '빠른 휩쓸기', d: '쿨타임 -25%', f: m => ({ cd: m.cd * .75 }) }, { n: '피의 휩쓸기', d: '준 피해의 10%만큼 HP를 회복해요', f: () => ({ leech: .1 }) }],
  n_smoke: [{ n: '따라오는 안개', d: '안개가 나를 따라다녀요', f: m => ({ smoke: { ...m.smoke, follow: true } }) }, { n: '피를 마시는 안개', d: '안개가 준 피해의 25%만큼 HP를 회복해요', f: m => ({ smoke: { ...m.smoke, drink: .25 } }) }],
  n_btrap: [{ n: '빨아들이는 톱날', d: '둘레 적을 끌어당겨요', f: m => ({ saw: { ...m.saw, pull: 160 } }) }, { n: '피의 톱날', d: '준 피해의 5%만큼 HP를 회복해요', f: () => ({ leech: .05 }) }],
  n_gale: [{ n: '궁지의 사냥꾼', d: 'HP가 절반 아래면 피해 +25%', f: m => ({ blood: { ...m.blood, low: 1.25 } }) }, { n: '사냥의 끝', d: '처치하면 바친 HP를 모두 회복', f: m => ({ blood: { ...m.blood, kill: true } }) }],
  n_clone: [{ n: '광란의 속도', d: '화신 동안 15% 빨라져요', f: m => ({ ava: { ...m.ava, spd: .15 } }) }, { n: '끝나지 않는 광란', d: '끝날 때 콤보가 30 이상이면 1초 더 (최대 3초)', f: m => ({ ava: { ...m.ava, ext: 3 } }) }],
});
Object.assign(JOBS.aren[0].traits, {
  n_thrust: [{ n: '흩날리는 바람', d: '검기가 위아래로 퍼져요', f: m => ({ actWave: { ...m.actWave, fan: 90 } }) }, { n: '바람 표식', d: '검기에 맞은 적에게 표식', f: m => ({ actWave: { ...m.actWave, mark: true } }) }],
  n_dive: [{ n: '바람 타기', d: '떠 있는 동안 맞지 않아요', f: m => ({ inv: [2, m.go[1]] }) }, { n: '하늘 표식', d: '검기에 맞은 적에게 표식', f: m => ({ wave: { ...m.wave, mark: true } }) }],
  n_guard: [{ n: '순풍', d: '받아치면 쿨타임이 절반으로', f: () => ({ parryCd: .5 }) }, { n: '되돌린 표식', d: '되돌린 공격에 맞은 적에게 표식', f: m => ({ parryBack: { ...m.parryBack, mark: true } }) }],
  n_lance: [{ n: '빠른 진공', d: '힘을 모으는 시간 -30%', f: m => ({ charge: { ...m.charge, max: m.charge.max * .7 } }) }, { n: '진공 폭발', d: '다 모아 쏘면 치명타 확정', f: () => ({ fullCrit: true }) }],
  n_ward: [{ n: '넓은 폭풍', d: '결계가 30% 넓어져요', f: m => ({ zone: { ...m.zone, rx: m.zone.rx * 1.3, ry: m.zone.ry * 1.3 } }) }, { n: '폭풍의 끝', d: '끝날 때 사방으로 검기 8발', f: m => ({ zone: { ...m.zone, burst: 8 } }) }],
  n_swords: [{ n: '빠른 비검', d: '검기를 쏘는 간격 -25%', f: m => ({ summon: { ...m.summon, every: m.summon.every * .75 } }) }, { n: '비검 표식', d: '검기와 마무리에 맞은 적에게 표식', f: m => ({ summon: { ...m.summon, mark: true } }) }],
});
Object.assign(JOBS.aren[1].traits, {
  n_thrust: [{ n: '가드 부수기', d: '방패로 막는 적도 그대로 베어요', f: () => ({ pierceGuard: true }) }, { n: '완벽한 박자', d: '세 번 다 맞추면 마지막 피해 +50%', f: m => ({ beat: { ...m.beat, all: 1.5 } }) }],
  n_dive: [{ n: '하늘의 갑옷', d: '공중에 있는 동안 맞지 않아요', f: () => ({ inv: [1, 6] }) }, { n: '연속 처형', d: '처치하면 바로 다시 쓸 수 있어요', f: () => ({ killCd: true }) }],
  n_guard: [{ n: '강철 심장', d: '받아치면 HP 6% 회복', f: () => ({ parryHeal: .06 }) }, { n: '땅 묶기', d: '폭발에 맞은 적을 1.5초 묶어요', f: m => ({ parryBoom: { ...m.parryBoom, root: 1.5 } }) }],
  n_lance: [{ n: '멈추지 않는 돌진', d: '밀고 가는 동안 맞지 않아요', f: m => ({ inv: [m.go[0], m.go[1]] }) }, { n: '공성', d: '다 모으면 끝 폭발 피해 +50%', f: () => ({ fullBoom: 1.5 }) }],
  n_ward: [{ n: '깊은 중력', d: '끌어당기는 힘 +50%', f: m => ({ zone: { ...m.zone, pull: m.zone.pull * 1.5 } }) }, { n: '무거운 방패', d: '결계가 도는 동안 받는 피해 -20%', f: m => ({ zone: { ...m.zone, guard: .8 } }) }],
  n_swords: [{ n: '더 큰 거검', d: '떨어지는 범위 +30%', f: m => ({ titan: { ...m.titan, rx: m.titan.rx * 1.3, ry: m.titan.ry * 1.3 } }) }, { n: '거검 표식', d: '거검에 맞은 적에게 표식', f: m => ({ titan: { ...m.titan, mark: true } }) }],
});
// 변신이 있는 스킬인가 (있으면 옛 공통 보너스 대신 변신)
const jobMorph = (id, job, k) => { const b = jobOf(id, job); return !!(k.startsWith('n_') && b && b.moves && b.moves[k]); };
const jobMorphN = b => Object.keys(b.moves || {}).filter(k => k.startsWith('n_')).length;
// 특성이 열리는 레벨: 처음 스킬은 키마다, 변신한 뽑기 스킬은 Lv24 · 32
const traitLv = (c, k, job) => { const K = origKey(c, k); return K ? TRAIT_LV[K] : jobMorph(c.id, job, k) ? JOB_NTRAIT : null; };

/* ───────── 실행: game.js가 불러요 ───────── */
const jobNum = (v, c, h = 132) => G.nums.push({ wx: G.p.x, wy: G.p.y - h, v, t: 0, c, small: true });
// 동작 시작 (startMove)
function jobStart(p, m) {
  p.lateDone = false; p.lungeE = null; p.heatGot = false;
  if (m.blood) {   // 피의 사냥: HP를 바쳐요 (이걸로 쓰러지지는 않아요)
    if (m.blood.low && p.hp < CFG.player.hp * .5) p.dmgMul *= m.blood.low;
    p.bloodPaid = Math.min(Math.round(CFG.player.hp * m.blood.pay), Math.max(0, Math.floor(p.hp) - 1)); p.hp -= p.bloodPaid; p.bloodT = 5; jobNum('-' + p.bloodPaid, '#ff6a6a');
  }
  if (m.lunge) { const e = nearFoe(p, m.lunge.r); if (e) { p.lungeE = e; p.lungeX = p.x; p.lungeY = p.y; p.face = Math.sign(e.x - p.x) || p.face; } }
  if (m.back && m.back.heat) { p.heatN = G.playT < (p.heatT || 0) ? p.heatN || 0 : 0; p.dmgMul *= 1 + m.back.heat * p.heatN; }
  p.beatHit = new Set(); p.beatMiss = new Set(); }
// 한 프레임 (updateMove 맨 앞): 박자 · 활공 · 밀기
function jobMove(p, m) {
  if (m.beat) {
    const i = m.acts.findIndex(a => a[0] > p.mt);
    if (i >= 0 && !p.beatHit.has(i) && m.acts[i][0] - p.mt < m.beat.win && Math.random() < .6) G.parts.push({ wx: p.x + p.face * 30, wy: p.y - 70, vx: rand(-60, 60), vy: rand(-120, -20), life: .2, max: .2, c: '#fff3b0', len: 9 });   // 누를 때를 알려 주는 불꽃
    if (p.bufSk && SK[p.bufSk] === p.move) {
      p.bufSk = null;
      const late = i > 0 && p.mt - m.acts[i - 1][0] < .08;   // 방금 친 직후에 누른 건 다음 박자를 망치지 않아요
      if (i >= 0 && !late && !p.beatHit.has(i) && !p.beatMiss.has(i)) {   // 칠 때마다 한 번만 봐요: 너무 빨리 누르면 이번 박자는 놓쳐요
        if (m.acts[i][0] - p.mt <= m.beat.win) { p.beatHit.add(i); sfx('charge'); } else p.beatMiss.add(i);
      }
    }
  }
  if (p.lungeE && m.lunge) {   // 적 앞까지 달려들기
    const e = p.lungeE, k = Math.min(1, p.mt / m.lunge.t), big = Math.max(0, ETYPES[e.t].r - 1) * 40;
    p.x = clamp(lerp(p.lungeX, e.x - p.face * (52 + big), k), 30, RW - 30); p.y = lerp(p.lungeY, e.y, k); if (k >= 1 || e.dead) p.lungeE = null;
  }
  if (m.lateBoom && !p.lateDone && p.mt > m.lastAct) { p.lateDone = true; aoe(p.x + p.face * 40, p.y, m.lateBoom, p.dmgMul, m); }   // 꽂은 다음에 터져요 (폭발로 띄워서 처형이 되지 않게)
  if (m.glide && p.mt < m.glide.t && p.z > 0) { if (p.z >= m.glide.z || p.vz <= 0) p.vz = CFG.gravity / 60; }
  if (m.shove && m.goT && p.mt >= m.goT[0] && p.mt <= m.goT[1]) for (const e of G.enemies) {
    if (e.dead || isBoss(e) || ETYPES[e.t].dummy || Math.abs(e.y - p.y) > 40 || e.z > 60) continue;
    const dx = (e.x - p.x) * p.face; if (dx > -20 && dx < 95) { e.x = clamp(p.x + p.face * 80, 20, RW - 20); e.vx = 0; if (e.state === 'wind') toIdle(e); }
  }
}
// 타격 칸 i가 켜질 때: 강타 피해 배수 · 찌르기 검기
function jobAct(p, m, i) {
  p.beatK = 1;
  if (m.beat && p.beatHit.has(i)) {
    const all = i === m.acts.length - 1 && p.beatHit.size === m.acts.length;
    p.beatK = m.beat.k * (all && m.beat.all ? m.beat.all : 1); jobNum(all ? '완벽!' : '강타!', all ? '#ffe27a' : '#ffb05a'); G.shake = Math.max(G.shake, 7); sfx('heavy');
    if (m.beat.boom) aoe(p.x + p.face * 60, p.y, m.beat.boom, p.dmgMul, m);
  }
  if (m.lineFx) { const x1 = p.x + p.face * m.range[1]; G.efx.push({ k: 'dash', x0: p.x, x1, wy: p.y, t: 0, dur: .3 }); for (let j = 0; j < 16; j++) G.parts.push({ wx: lerp(p.x, x1, j / 16), wy: p.y - rand(0, 14), vx: 0, vy: rand(-160, -40), life: .4, max: .4, c: '#b48cff', len: 10 }); }
  if (m.execAll) jobExecAll(p, m);
  if (m.blood && i === 0) p.bloodHit = -1;
  if (m.saw && i === m.acts.length - 1) spawnSaw(p, m);
  if (m.ava && i === m.acts.length - 1) { p.avaT = m.ava.dur; p.ava = m.ava; p.avaX = 0; p.avaMul = p.dmgMul; jobNum('화신!', '#ff6a6a', 150); sfx('roar'); }
  if (m.actWave) { const a = m.actWave, o = i === m.acts.length - 1 && a.last ? { ...a, ...a.last } : a; shootWave(p, { ...m, ...o, mark: a.mark || m.mark }, a.fan ? { ...o, vys: [[0, -a.fan, a.fan][i % 3]] } : o, 'swave'); }
}
// 모아 쏘는 검기 (updateMove의 shoot)
function jobWave(p, m) {
  const w = m.wave, mm = { ...m, ...(w.dmg ? { dmg: w.dmg } : {}), mark: w.mark || m.mark }; let o = w;
  if (m.charge) { const ch = Math.min(1, p.chargeT / m.charge.max); mm.dmg *= 1 + ch * (m.charge.k || 1); if (w.grow) o = { ...w, scale: w.scale * (1 + ch * w.grow) }; if (m.fullCrit && ch >= .999) mm.critSure = true; }
  const from = G.projs.length; shootWave(p, mm, o); if (w.fall) for (const q of G.projs.slice(from)) q.fall = w.fall;
}
// 끝 폭발 배수: 다 모은 성벽 부수기
const jobBoomK = (p, m) => m.fullBoom && m.charge && p.chargeT >= m.charge.max * .999 ? m.fullBoom : 1;
// 받아치기 성공: 날아온 공격 되돌리기 · 검기 바람
function jobParry(p, pm) {
  if (pm.windBuff) { p.windT = pm.windBuff; jobNum('역풍!', '#7fd8ff', 150); }
  if (pm.parryBack) for (const q of G.projs) {
    if (q.own !== 'e' || q.life <= 0 || q.delay > 0 || Math.abs(q.x - p.x) > pm.parryBack.r || Math.abs(q.y - p.y) > 70) continue;
    const f = -Math.sign(q.vx) || p.face; q.life = 0; q.hitP = true;
    G.projs.push({ own: 'p', kind: 'swave', x: q.x, y: q.y, z: 44, vx: f * 820, vy: 0, life: .9, delay: 0, m: { dmg: pm.parryBack.dmg, kb: 200, lift: 200, stun: .5, stop: .05, shake: 3, skill: true, pierceGuard: true, refl: true, mark: pm.parryBack.mark || pm.mark }, mul: p.dmgMul, hit: new Set(), pierce: true, sc: .9, hw: 28, hd: 34 });
  }
}
// 검기 한 발이 나간 뒤 (shootWave 끝): 역풍이 부는 동안 반만큼 센 검기가 한 발 더
function jobWaveAfter(p, from) {
  if (!(p.windT > 0)) return;
  for (const q of G.projs.slice(from)) G.projs.push({ ...q, delay: (q.delay || 0) + .1, mul: q.mul * .5, hit: new Set() });
}
// 검기가 회오리를 지나면 한 번 커져요 (풍검사 이어 쓰기)
function jobProj(pr) {
  if (pr.back) jobBack(pr);
  if (CH.id === 'serin' && pr.m.arrow) jobArrowFly(pr);
  if (pr.dz) pr.z = Math.max(24, pr.z - pr.dz / 60);
  if (pr.kind !== 'swave' || pr.blown || !jobIs('wind')) return;
  for (const q of G.tw || []) if (!q.zone && q.t < q.dur && Math.abs(pr.x - q.x) < q.rx && Math.abs(pr.y - q.y) < q.ry + 24) { pr.blown = true; pr.mul *= 1.3; pr.sc *= 1.3; pr.hw *= 1.3; pr.hd *= 1.2; sparks(pr.x, pr.y - 44, Math.sign(pr.vx) || 1, false, '#bfefff'); return; }
}
// 소환된 검이 돌진하는 대신 검기를 쏴요
function jobSumShot(q, e) {
  const dx = e.x - q.x, f = Math.sign(dx) || 1, T = Math.max(.12, Math.abs(dx) / q.wv.speed), sc = q.wv.scale;
  q.face = f; q.cd = q.every;
  G.projs.push({ own: 'p', kind: 'swave', x: q.x, y: q.y, z: clamp(e.z + 44, 40, 180), vx: f * q.wv.speed, vy: clamp((e.y - q.y) / T, -260, 260), life: q.wv.life, delay: 0, m: { ...q.m, sumW: true }, mul: q.mul, fall: .65, hit: new Set(), pierce: true, sc, hw: 24, hd: 30 });
}
// 결계가 뿌리는 검기 (updateTwister)
function jobZone(q, dt) {
  if (q.wv && q.t < q.dur) { q.wvT = (q.wvT ?? q.wv.every * .5) - dt; if (q.wvT <= 0) { q.wvT += q.wv.every; jobRing(q, [1, -1].map(f => [f, 0]), q.wv); } }
  if (q.burst && q.t >= q.dur && !q.burstDone) { q.burstDone = true; jobRing(q, Array.from({ length: q.burst }, (_, i) => { const a = (i + .5) / q.burst * 6.283; return [Math.cos(a), Math.sin(a) * .5]; }), { dmg: 14, scale: .8, life: .45, speed: 640 }); }
}
function jobRing(q, dirs, w) {
  const from = G.projs.length, hit = new Set();   // 한 번에 뿌린 검기는 적마다 한 번만 맞아요
  for (const [cx, cy] of dirs) G.projs.push({ own: 'p', kind: 'swave', x: q.x + cx * 8, y: q.y, z: 44, vx: cx * w.speed, vy: cy * w.speed * .6, life: w.life, delay: 0, m: { ...q.m, dmg: w.dmg, kb: 60, tick: false, stop: .02 }, mul: q.mul * 1.15, hit, pierce: true, sc: w.scale, hw: 30 * w.scale, hd: 34 });
  jobWaveAfter(G.p, from); sfx('wave');
}
// 거검: 잠깐 그림자가 보이다 떨어져 꽂히고, 박힌 동안 땅이 울려요
function spawnTitan(p, m) {
  const o = m.titan; G.tw = G.tw || [];
  G.tw.push({ x: clamp(p.x + p.face * o.off, 40, RW - 40), y: p.y, t: -o.delay, dur: o.dur, rx: o.rx, ry: o.ry, tick: o.delay + o.every, every: o.every, zone: true, look: 'titan', col: '#ffb05a', fin: o.fin || null, pull: 0, mul: p.dmgMul, drop: o,
    m: { dmg: o.tick, kb: 0, lift: 0, stun: .4, stop: 0, shake: 0, skill: true, tick: true, pierceGuard: true, mark: o.mark || m.mark, markK: m.markK } });
}
function jobTitan(q) {
  if (q.drop && !q.landed && q.t >= 0) { q.landed = true; aoe(q.x, q.y, q.drop, q.mul, { ...q.m, tick: false }); G.shake = Math.max(G.shake, 12); pxSpawn('land', 0, q.x, q.y + 2, SC * .8); }
}
// 받는 피해 배수: 중력 결계 「무거운 방패」
const jobHurtK = () => (G.tw || []).reduce((k, q) => q.guard && q.t < q.dur ? Math.min(k, q.guard) : k, 1);
// 피해 배수 (hitEnemy): 처형 · 표식 적 · 보스에게 더 아픈 결계
function jobHitK(e, m, air, dir) {
  let k = 1;
  if (m.backK && dir === e.face) k *= m.backK;
  if (m.execK && (air || ['down', 'getup'].includes(e.state))) { k *= m.execK; if (e.state === 'down' && !(e.brokenT > 0)) k /= .6; if (air) k /= Math.max(.5, 1 - .03 * e.jug); G.nums.push({ wx: e.x, wy: e.y - e.z - 130, v: '처형!', t: 0, c: '#ffb05a', small: true }); }
  if (m.markK && m.skill && e.markT > 0) k *= 1 + m.markK;
  if (m.bossK && isBoss(e)) k *= m.bossK;
  if (m.farK && Math.abs(e.x - G.p.x) > 260) k *= m.farK;
  if (m.closeK) k *= 1 + m.closeK * clamp(1 - (Math.abs(e.x - G.p.x) - 60) / 180, 0, 1);
  if (e.poisN > 0 && e.poisV && !m.chain) k *= 1 + e.poisV;
  if (!m.chain && G.link && G.link.es.length === 1 && G.link.es[0] === e && G.link.t > 0) k *= 1.15;   // 사슬 화살: 이을 적이 없을 때
  return k;
}
function jobKill(m) {
  const p = G.p;
  if (m.killCut) { const k = keyOf('n_gale'); if (k) { p.cds[k] = Math.max(0, p.cds[k] - m.killCut); jobNum(`쿨타임 -${m.killCut}초`, '#d0b8ff'); } }
  if (m.blood && m.blood.kill && p.bloodPaid > 0) { jobHeal(p.bloodPaid); p.bloodPaid = 0; }
  for (const q of G.smoke || []) if (q.again && inSmoke(q, p.x, p.y)) { q.armed = false; q.broken = false; }
  if (m.killCd && p.move && MOVES[p.move].killCd) { const k = keyOf(p.move); if (k) { p.cds[k] = 0; jobNum('연속 처형!', '#ffe27a'); } } }

/* ── 무진 ── */
function jobHeal(v) { const p = G.p; if (p.hp <= 0) return; p.hp = Math.min(CFG.player.hp, p.hp + v); jobNum('+' + Math.round(v), '#7fe08a', 96); }
// 맞힌 뒤 (hitEnemy): 표창 기억하기 · 휩쓸기 가속 · 피 되찾기
function jobHit(e, m) {
  const p = G.p; if (m.clone || m.tick) return;
  if (m.starTp) { if (!(p.starT > G.playT)) jobNum('다시 누르면 이동!', '#d0b8ff'); p.starE = e; p.starT = G.playT + m.starTp.t; }
  if (m.haste) { p.sweepN = Math.min(5, (p.sweepT > 0 ? p.sweepN || 0 : 0) + 1); p.sweepK = m.haste; p.sweepT = 4; }
  if (m.blood && p.bloodHit !== p.actIdx) { p.bloodHit = p.actIdx; jobHeal(CFG.player.hp * m.blood.back); }   // 한 번 벨 때마다 한 번만
}
// 스킬 키를 다시 눌렀을 때 (trySkill 맨 앞, 쿨타임보다 먼저): 그림자 표창 이동
function jobRecast(k) {
  const p = G.p, m = MOVES[SK[k]], e = p.starE;
  if (!m || !m.starTp || !e) return false;
  if (e.dead || !G.enemies.includes(e) || G.playT > p.starT) { p.starE = null; return false; }
  p.starE = null; p.starT = 0; p.bufSk = null; jobBehind(p, e);
  if (m.starTp.crit) p.shadeCrit = true;
  if (m.starTp.cd) p.cds[k] *= m.starTp.cd;
  return true;
}
// 적의 등 뒤로 순간이동
function jobBehind(p, e) {
  const x0 = p.x, big = Math.max(0, ETYPES[e.t].r - 1) * 40;
  G.efx.push({ k: 'after', wx: p.x, wy: p.y, face: p.face, f: jobFrame(heroFrame(p, 0)), t: 0, dur: .4 });
  p.x = clamp(e.x - e.face * (56 + big), 30, RW - 30); p.y = e.y; p.z = 0; p.vz = 0; p.vx = 0; p.face = Math.sign(e.x - p.x) || e.face; p.inv = Math.max(p.inv, .3); p.running = 0;
  if (p.state === 'jump') p.state = 'idle';
  G.efx.push({ k: 'dash', x0, x1: p.x, wy: p.y, t: 0, dur: .22 }); sfx('flash');
}
// 무영 처형: 표식 적 모두 (없으면 가까운 한 명)
function jobExecAll(p, m) {
  const o = m.execAll; let L = G.enemies.filter(e => !e.dead && e.markT > 0 && Math.abs(e.x - p.x) < o.r);
  if (!L.length) { const e = nearFoe(p, o.near); if (e) L = [e]; }
  const hm = { ...m, execAll: undefined, dmg: m.dmg * o.k, range: undefined };
  L.forEach((e, i) => { for (let n = 0; n < o.n; n++) G.echo.push({ t: .02 + i * .03 + n * .13, e, dir: e.face, mul: p.dmgMul, m: hm, fx: 'cut' }); });
  if (L.length) { jobBehind(p, L.reduce((a, e) => Math.abs(e.x - p.x) < Math.abs(a.x - p.x) ? e : a)); G.shake = Math.max(G.shake, 6); if (L.length > 1) jobNum(`${L.length}명 처형!`, '#d0b8ff', 150); }
}
// 그림자 문: 덫이 적에게 밟혀 터지면 그 자리로 이동해 베요. 다른 기술을 쓰는 중이면 그림자만 가서 베요
function jobTrap(q) {
  if (!q.o.door) return; const p = G.p, e = G.enemies.filter(o => !o.dead && Math.abs(o.x - q.x) < q.o.rx + 60 && Math.abs(o.y - q.y) < 70).sort((a, b) => Math.abs(a.x - q.x) - Math.abs(b.x - q.x))[0];
  if (!e) return;
  if (['idle', 'walk'].includes(p.state) && Math.abs(p.x - q.x) < 640) jobBehind(p, e);
  aoe(q.x, q.y, { rx: q.o.rx, ry: q.o.ry, dmg: q.o.door.dmg, lift: 0, kb: 40, col: '#d0b8ff' }, q.mul, q.m); G.efx.push({ k: 'cut', wx: e.x, wy: e.y - 46, t: 0, dur: .3, a: .3 });
}
// 되돌이 표창: 끝까지 가면 주인공에게 돌아와요
function jobBack(pr) {
  const p = G.p;
  if (!pr.ret && (pr.life <= .02 || pr.x < 24 || pr.x > RW - 24)) { pr.ret = true; pr.hit = new Set(); pr.life = 2; pr.vy = 0; pr.mul *= pr.back.k; if (pr.back.big) { pr.sc = pr.back.big; pr.hw = 34; pr.hd = 42; } }
  if (!pr.ret) return;
  const dx = p.x - pr.x, dy = p.y - pr.y; pr.vx = (Math.sign(dx) || 1) * 1000; pr.y += clamp(dy, -9, 9);
  if (Math.abs(dx) < 24) {
    pr.life = 0; pr.vx = 0; const k = keyOf('n_star'); if (k && p.cds[k] > 1.5) { p.cds[k] = 1.5; sfx('coin'); }
    if (pr.back.heat && !p.heatGot) { p.heatGot = true; p.heatN = Math.min(5, (p.heatN || 0) + 1); p.heatT = G.playT + 4; jobNum(`표창 +${p.heatN * 6}%`, '#ff9a7a'); }
  }
}
// 톱날: 바닥에 남아 계속 갈아요
function spawnSaw(p, m) {
  const o = m.saw; G.tw = G.tw || [];
  for (let i = 0; i < o.n; i++) G.tw.push({ x: clamp(p.x + p.face * (o.off + i * 60), 30, RW - 30), y: p.y, t: 0, dur: o.dur, rx: o.rx, ry: o.ry, tick: .1, every: o.every, zone: true, look: 'saw', col: '#ff6a6a', fin: null, pull: o.pull || 0, mul: p.dmgMul,
    m: { dmg: o.dmg, kb: 0, lift: 0, stun: .3, stop: 0, shake: 0, skill: true, tick: true, pierceGuard: true, leech: m.leech } });
  sfx('heavy');
}
// 연기 한 덩이 한 프레임 (updateSmoke). true면 원래 연막 효과(적이 놓침)는 건너뛰어요
function jobSmoke(q, dt) {
  const p = G.p;
  if (q.follow) { q.x = p.x; q.y = p.y; }
  const inside = p.hp > 0 && inSmoke(q, p.x, p.y);
  if (q.hide && !q.broken) {
    if (inside && !q.armed) { q.armed = true; p.shadeCrit = true; jobNum('은신', '#b48cff', 130); }
    if (q.armed && !p.shadeCrit) q.broken = true;   // 첫 타격이 들어가면 은신이 풀려요
    else if (inside) { p.shadeT = Math.max(p.shadeT || 0, .4); for (const e of G.enemies) if (!e.dead && !isBoss(e)) { e.lostT = Math.max(e.lostT || 0, .15); if (e.state === 'wind') toIdle(e); } }
  }
  q.jk = (q.jk ?? .25) - dt; const tick = q.jk <= 0; if (tick) q.jk += .5;
  if (q.mark && tick) for (const e of G.enemies) if (!e.dead && inSmoke(q, e.x, e.y)) e.markT = MARK.t;
  if (!q.mist) return false;
  if (inside) p.rageT = Math.max(p.rageT || 0, .15);
  if (tick) for (const e of G.enemies) if (!e.dead && inSmoke(q, e.x, e.y)) { const h = e.hp; hitEnemy(e, { ...POISON_TICK, dmg: q.mist }, 1, q.mul); if (q.drink) p.hp = Math.min(CFG.player.hp, p.hp + Math.max(0, h - e.hp) * q.drink); }
  return true;
}
// 적 뒤에 서는 분신 (updateSummon): 따라 설 적이 없으면 false → 원래처럼 주인공을 따라와요
function jobHunt(q, dt) {
  if (!q.hunt) return false;
  const L = G.enemies.filter(e => !e.dead && Math.abs(e.x - G.p.x) < 520).sort((a, b) => Math.abs(a.x - G.p.x) - Math.abs(b.x - G.p.x)), e = L[q.i % Math.max(1, L.length)]; if (!e) return false;
  const k = Math.min(1, dt * 10), big = Math.max(0, ETYPES[e.t].r - 1) * 40; q.x += (e.x - e.face * (46 + big + 14 * Math.floor(q.i / L.length)) - q.x) * k; q.y += (e.y + (q.i % 2 ? 6 : -6) - q.y) * k; q.z = 0; q.face = Math.sign(e.x - q.x) || 1;
  q.hk = (q.hk ?? .5 + q.i * .3) - dt;
  if (q.hk <= 0 && q.t < q.dur) { q.hk = q.hunt.every; hitEnemy(e, { ...q.m, dmg: q.hunt.dmg, clone: true, kb: 0 }, e.face, q.mul); G.efx.push({ k: 'cut', wx: e.x, wy: e.y - e.z - 46, t: 0, dur: .25, a: rand(-.4, .4) }); }
  return true;
}
// 화신: 내 타격이 조금 늦게 한 번 더
function jobAvaHit(e, m, dir, mul) { const p = G.p; if (p.avaT > 0) G.echo.push({ t: .1, e, m: { ...m, clone: true, echo: undefined }, dir, mul: mul * p.ava.k, fx: 'cut' }); }
const jobSpd = p => (p.sweepT > 0 ? 1 + p.sweepN * p.sweepK : 1) * (p.avaT > 0 && p.ava.spd ? 1 + p.ava.spd : 1);
function jobTick(p, dt) {
  p.sweepT = Math.max(0, (p.sweepT || 0) - dt); p.bloodT = Math.max(0, (p.bloodT || 0) - dt);
  if (!(p.avaT > 0)) return;
  p.avaT -= dt; p.avaFx = (p.avaFx || 0) - dt;
  if (p.avaFx <= 0 && p.hp > 0) { p.avaFx = .1; G.efx.push({ k: 'after', wx: p.x - p.face * 8, wy: p.y - p.z, face: p.face, f: jobFrame(heroFrame(p, 0)), t: 0, dur: .3 }); for (let i = 0; i < 3; i++) G.parts.push({ wx: p.x + rand(-22, 22), wy: p.y - p.z - rand(0, 70), vx: rand(-20, 20), vy: rand(-190, -80), life: .45, max: .45, c: i ? '#ff6a6a' : '#ffd0c0', len: 11 }); }
  if (p.avaT <= 0) {
    if (p.ava.ext && p.avaX < p.ava.ext && G.combo >= 30) { p.avaX++; p.avaT = 1; jobNum('광란 +1초', '#ff6a6a', 150); return; }
    p.avaT = 0; if (p.ava.fin && p.hp > 0) aoe(p.x, p.y, p.ava.fin, p.avaMul, {});
  }
}

/* ── 세린 ── */
function jobPower(n) { const p = G.p; p.powerAmmo = Math.min(12, (p.powerAmmo || 0) + n); if (p.ammo < n || p.reloadT > 0) { p.ammo = Math.max(p.ammo, n); p.reloadT = 0; } G.nums.push({ wx: p.x, wy: p.y - 120, v: `강화 볼트 +${n}`, t: 0, c: '#ffd84a', small: true }); sfx('charge'); }
// 화살을 쏜 뒤 (shootArrow 끝)
function jobArrows(p, m, from, ch) {
  for (const q of G.projs.slice(from)) {
    if (m.boltLook) q.kind = 'bolt';
    if (m.wallB) { q.wallN = m.wallB.n; if (m.wallB.big) { q.power = 1.4; q.hw = 26 * m.wallB.big; q.hd = 34 * m.wallB.big; } }
    if (m.zoneFull && ch >= .999) { q.zone = m.zoneFull; q.power = 1; }
  }
  if (m.fanK) { const v = new Map(); for (const q of G.projs.slice(from)) q.vol = v; }
  if (m.castPower) jobPower(m.castPower);
}
// 구르기 연사: 한 번에 쏜 볼트가 같은 적에게 몰리면 뒤따르는 볼트는 약해져요 (큰 보스에게 너무 세지 않게)
const jobVolK = (pr, e) => pr.vol ? Math.pow(pr.m.fanK, pr.vol.get(e) || 0) : 1;
// 날아가는 화살: 벽 튕기기 · 태풍 지나기 · 불기둥 먹이기 · 지뢰 맞히기
function jobArrowFly(pr) {
  if (pr.bent) {   // 튕겨 돌아오는 화살: 앞에 있는 적을 차례로 따라 조금씩 휘어요
    const f = Math.sign(pr.vx), e = G.enemies.filter(o => !o.dead && !pr.hit.has(o) && (o.x - pr.x) * f > 0 && Math.abs(o.y - pr.y) < 130).sort((a, b) => (a.x - b.x) * f)[0];
    if (e) pr.y += clamp(e.y - pr.y, -6, 6);
  }
  if (pr.wallN > 0 && (pr.x < 24 || pr.x > RW - 24)) {
    const w = pr.m.wallB; pr.wallN--; pr.vx = -pr.vx; pr.x = clamp(pr.x, 25, RW - 25); pr.x0 = pr.x; pr.hit = new Set(); pr.mul *= w.k; if (w.mark) pr.m = { ...pr.m, mark: true };
    pr.bent = true;
    sparks(pr.x, pr.y - pr.z, Math.sign(pr.vx), true, '#d8ffb0'); sfx('block');
  }
  for (const q of G.tw || []) {
    const s = q.src; if (!s || q.t >= q.dur || !(s.ride || s.feed) || Math.abs(pr.x - q.x) > q.rx || Math.abs(pr.y - q.y) > q.ry + 20) continue;
    pr.seen = pr.seen || new Set(); if (pr.seen.has(q)) continue; pr.seen.add(q);
    if (s.ride && !pr.rode) { pr.rode = true; pr.mul *= s.ride; sparks(pr.x, pr.y - pr.z, Math.sign(pr.vx), false, '#b8ffb0'); }
    if (s.feed && (q.fed || 0) < s.feed) { q.fed = (q.fed || 0) + 1; q.dur += 1; G.nums.push({ wx: q.x, wy: q.y - 120, v: '불길 +1초', t: 0, c: '#ffb05a', small: true }); }
  }
  for (const q of G.traps || []) if (q.o.snipe && !q.done && q.t > .15 && pr.life > 0 && Math.abs(pr.x - q.x) < 30 && Math.abs(pr.y - q.y) < 34) {
    q.done = true; aoe(q.x, q.y, { ...q.o, dmg: q.o.dmg * q.o.snipe, rx: q.o.rx * 1.25, ry: q.o.ry * 1.25 }, q.mul, q.m); G.nums.push({ wx: q.x, wy: q.y - 90, v: '명중 폭발!', t: 0, c: '#ffe27a', small: true });
    if (q.o.snipeCd) { const k = keyOf('n_bomb'); if (k) G.p.cds[k] *= q.o.snipeCd; }
  }
}
// 화살이 적에게 맞은 순간 (updateProjs)
function jobArrowHit(pr, e) {
  const m = pr.m;
  if (pr.fall) pr.mul *= pr.fall;   // 꿰뚫을 때마다 조금씩 약해져요 (비검진 · 진공 관통 · 천공의 매)
  if (pr.vol) pr.vol.set(e, (pr.vol.get(e) || 0) + 1);
  if (G.sticky && m.arrow && !m.stick) for (const s of G.sticky) if (s.e === e && s.n < 5) { s.n++; G.nums.push({ wx: e.x, wy: e.y - e.z - 128 * ETYPES[e.t].r, v: s.n < 5 ? `폭탄 ${s.n}` : '폭탄 최대!', t: 0, c: '#ff9a5a', small: true }); }
  if (m.hitPower && !pr.pow) { pr.pow = true; jobPower(m.hitPower); }
  if (m.zap && !pr.zapped) { pr.zapped = true; jobZap(e, m, pr); }
  if (m.link && !pr.linked) {
    pr.linked = true; const L = G.enemies.filter(o => o !== e && !o.dead && Math.abs(o.x - e.x) < 420 && Math.abs(o.y - e.y) < 120).sort((a, b) => Math.abs(a.x - e.x) - Math.abs(b.x - e.x)).slice(0, m.link.n - 1);
    G.link = { es: e.dead ? L : [e, ...L], t: m.link.t, o: m.link, mul: pr.mul }; sfx('block');
  }
  if (m.stick && !pr.stuck) {
    pr.stuck = true; G.sticky = G.sticky || []; const T = [e]; const o = G.enemies.filter(q => q !== e && !q.dead && Math.abs(q.x - e.x) < 260 && Math.abs(q.y - e.y) < 100).sort((a, b) => Math.abs(a.x - e.x) - Math.abs(b.x - e.x))[0];
    if (m.stick.n > 1) T.push(o || e);
    T.forEach((q, i) => G.sticky.push({ e: q, i, t: m.stick.t + i * .12, n: 0, o: m.stick, mul: pr.mul, x: q.x, y: q.y })); sfx('block');
  }
}
// 번개 튕기기: 가까운 다른 적으로, 혼자면 같은 적을 두 번
function jobZap(e0, m, pr) {
  const o = m.zap, cnt = new Map([[e0, 1]]); let cur = e0;
  const hm = { ...m, zap: undefined, arrow: undefined, castPower: undefined, dmg: o.dmg, kb: 20, stop: .01, shake: 1, heavy: false };
  for (let i = 0; i < o.n; i++) {
    const L = G.enemies.filter(e => e !== cur && !e.dead && Math.abs(e.x - cur.x) < o.r && Math.abs(e.y - cur.y) < 120).sort((a, b) => (cnt.get(a) || 0) - (cnt.get(b) || 0) || Math.abs(a.x - cur.x) - Math.abs(b.x - cur.x));
    const e = L[0] || (i < 2 ? cur : null); if (!e) break;
    cnt.set(e, (cnt.get(e) || 0) + 1); G.zaps = G.zaps || []; G.zaps.push({ a: cur, b: e, t: -.07 * (i + 1), boom: o.boom, m: hm, mul: pr.mul, dir: Math.sign(e.x - cur.x) || Math.sign(pr.vx) }); cur = e;
  }
}
function jobKillArea(e) {   // 적이 쓰러졌을 때 (hitEnemy의 kill 뒤): 독 폭발 · 사슬 폭발
  if (e.poisN > 0 && e.poisB) {
    const P = e.poisO, mul = e.poisMul; e.poisB = false; aoe(e.x, e.y, { rx: 130, ry: 54, dmg: 24, lift: 0, kb: 80, col: '#9ef06a' }, mul, {});
    for (const o of G.enemies) if (!o.dead && Math.abs(o.x - e.x) < 140 && Math.abs(o.y - e.y) < 60) poisonE(o, P, mul);
  }
  const L = G.link; if (L && L.t > 0 && L.es.includes(e)) {
    L.es = L.es.filter(o => o !== e && !o.dead);
    if (L.o.burst && L.es.length) for (const o of [...L.es]) { G.efx.push({ k: 'ring', wx: o.x, wy: o.y, rx: 70, ry: 30, col: '#d8ffb0', t: 0, dur: .35 }); hitEnemy(o, { ...LINK_HIT, dmg: L.o.burst }, 1, L.mul); }
    if (!L.es.length) G.link = null;
  }
}
const LINK_HIT = { kb: 0, lift: 0, stun: .2, stop: 0, shake: 0, skill: true, tick: true, clone: true, chain: true, pierceGuard: true };
// 사슬로 이어진 적에게 피해 나누기 (hitEnemy에서 피해가 들어간 뒤)
function jobShare(e, m, dmg) {
  const L = G.link; if (!L || m.chain || !(L.t > 0) || L.es.length < 2 || !L.es.includes(e)) return;
  e.linkAt = G.playT; const at = G.playT;   // 광역 공격이 이어진 적을 모두 맞히면 겹쳐서 세지지 않게: 직접 맞은 적은 빼요
  for (const o of L.es) if (o !== e && !o.dead) (G.shares = G.shares || []).push({ t: .06, at, e: o, dmg: dmg * L.o.k });
}
// 큰 매가 화면을 가로질러요 (updateSummon의 cd가 찼을 때). 폭격 매는 볼트를 떨어뜨려요
function jobHawk(q, e) {
  q.cd = q.every; const o = q.src;
  if (o.cross) {
    const f = Math.sign(e.x - G.p.x) || G.p.face, x = clamp(G.p.x - f * 330, 0, RW);
    G.projs.push({ own: 'p', kind: 'hawk', x, y: e.y, z: 50, vx: f * 900, vy: 0, life: 1.1, delay: 0, m: { ...q.m, hawkX: true }, mul: q.mul, fall: .85, hit: new Set(), pierce: true, sc: o.cross.sc, hw: 18 * o.cross.sc, hd: 22 * o.cross.sc }); sfx('wave');
  } else jobDrop(q, e.x, e.y, 0);
}
function jobDrop(q, x, y, delay) { const o = q.src; G.projs.push({ own: 'p', kind: 'fall', x: clamp(x, 20, RW - 20), y: clamp(y, CFG.floorTop, CFG.floorBot), z: 300, vz: -1100, vx: 0, delay, life: 4, boom: { rx: o.drop.rx, ry: o.drop.ry, dmg: q.m.dmg, lift: 0, kb: 60, col: '#ffb05a' }, m: { ...q.m, hawkX: true }, mul: q.mul, hit: new Set() }); }
function jobHawkEnd(q) { if (q.src && q.src.last) { const L = G.enemies.filter(e => !e.dead && Math.abs(e.x - G.p.x) < 560); for (let i = 0; i < q.src.last; i++) { const e = L[i % Math.max(1, L.length)]; jobDrop(q, e ? e.x + rand(-20, 20) : G.p.x + G.p.face * (80 + i * 60), e ? e.y : G.p.y, i * .08); } } }
// 붙은 폭탄 · 사슬 · 번개 (한 프레임)
function jobSerin(dt) {
  if (G.shares && G.shares.length) { for (const q of G.shares) { q.t -= dt; if (q.t <= 0 && !q.e.dead && G.enemies.includes(q.e) && !(Math.abs((q.e.linkAt ?? -9) - q.at) < .05)) hitEnemy(q.e, { ...LINK_HIT, dmg: q.dmg }, 1, 1); } G.shares = G.shares.filter(q => q.t > 0); }
  if (G.link) { G.link.t -= dt; G.link.es = G.link.es.filter(e => !e.dead && G.enemies.includes(e)); if (G.link.t <= 0 || !G.link.es.length) G.link = null; }
  if (G.zaps && G.zaps.length) {
    for (const z of G.zaps) { z.t += dt; if (z.t >= 0 && !z.done) { z.done = true; z.x0 = z.a.x; z.y0 = z.a.y - z.a.z - 44; z.x1 = z.b.x; z.y1 = z.b.y - z.b.z - 44; if (!z.b.dead && G.enemies.includes(z.b)) { hitEnemy(z.b, z.m, z.dir, z.mul); if (z.boom) aoe(z.b.x, z.b.y, z.boom, z.mul, z.m); sfx('flash'); } } }
    G.zaps = G.zaps.filter(z => z.t < .16);
  }
  if (G.sticky && G.sticky.length) {
    for (const s of G.sticky) {
      if (!G.enemies.includes(s.e) && !s.e.dead) { s.done = true; continue; }   // 방이 바뀌었어요
      if (!s.e.dead) { s.x = s.e.x; s.y = s.e.y; } s.t -= dt;
      if (s.t <= 0 || s.e.dead) { s.done = true; const k = 1 + s.n * s.o.grow, z = 1 + s.n * .06; aoe(s.x, s.y, { rx: s.o.rx * z, ry: s.o.ry * z, dmg: s.o.dmg * k, lift: s.o.lift, kb: 120, col: '#ff9a5a' }, s.mul, {}); if (s.o.power && s.i === 0) jobPower(s.o.power); }
    }
    G.sticky = G.sticky.filter(s => !s.done);
  }
}

/* ───────── 그림 ───────── */
function drawFire(q, cam, t) {   // 불기둥: 층층이 흔들리는 불꽃
  const x = q.x - cam, k = q.t < .2 ? q.t / .2 : q.t > q.dur ? Math.max(0, 1 - (q.t - q.dur) / .25) : 1;
  ctx.save(); ctx.globalAlpha = .4 * k; ctx.fillStyle = '#5a1a08'; ctx.beginPath(); ctx.ellipse(x, q.y, q.rx, q.ry, 0, 0, 7); ctx.fill(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, bx = x + Math.cos(a) * q.rx * .62 * (i / 9), by = q.y + Math.sin(a) * q.ry * .5 * (i / 9), h = (150 - i * 9) * k * (.8 + .2 * Math.sin(t * 13 + i * 2)), w = 22 + (i % 3) * 5, s = Math.sin(t * 9 + i) * 9;
    for (const [c, z] of [['#c8320a', 1], ['#ff8a2a', .72], ['#ffe08a', .4]]) { ctx.globalAlpha = .5 * k; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(bx - w * z, by); ctx.quadraticCurveTo(bx - w * z * .9 + s * .4, by - h * z * .5, bx + s, by - h * z); ctx.quadraticCurveTo(bx + w * z * .9 + s * .4, by - h * z * .5, bx + w * z, by); ctx.fill(); }
  }
  ctx.restore();
  if (Math.random() < .5) G.parts.push({ wx: q.x + rand(-q.rx, q.rx) * .7, wy: q.y - rand(10, 60), vx: rand(-30, 30), vy: rand(-240, -120), life: .5, max: .5, c: Math.random() < .5 ? '#ffd27a' : '#ff7a2a', len: 7 });
}
function drawSerinFx(cam, t) {   // 사슬 · 번개 · 붙은 폭탄 (적보다 위에)
  const L = G.link; if (L) {
    ctx.save(); const P = L.es.map(e => [e.x - cam, e.y - e.z - 40]); ctx.globalAlpha = Math.min(1, L.t * 2);
    for (let i = 1; i < P.length; i++) { const [ax, ay] = P[i - 1], [bx, by] = P[i], n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / 11)); for (let j = 0; j <= n; j++) { const k = j / n, x = lerp(ax, bx, k), y = lerp(ay, by, k) + Math.sin(k * Math.PI) * 14 + Math.sin(t * 6 + j) * 1.5; ctx.lineWidth = 2; ctx.strokeStyle = j % 2 ? '#d8ffb0' : '#7fa860'; ctx.beginPath(); ctx.ellipse(x, y, 6, j % 2 ? 3.5 : 1.6, Math.atan2(by - ay, bx - ax), 0, 7); ctx.stroke(); } }
    for (const [x, y] of P) { ctx.strokeStyle = '#d8ffb0'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(x, y, 20, 7, 0, 0, 7); ctx.stroke(); } ctx.restore();
  }
  for (const z of G.zaps || []) if (z.done && z.x0 !== undefined) {
    const same = Math.abs(z.x1 - z.x0) < 6, x0 = same ? z.x1 - 10 : z.x0, y0 = same ? z.y1 - 150 : z.y0; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.max(0, 1 - z.t / .16);
    for (const [c, w] of [['#ffb03a', 7], ['#fff6c0', 2.5]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0 - cam, y0); for (let i = 1; i < 7; i++) ctx.lineTo(lerp(x0, z.x1, i / 7) - cam + Math.sin(i * 7.3 + z.x0) * 9, lerp(y0, z.y1, i / 7) + Math.cos(i * 5.1 + z.x1) * 13); ctx.lineTo(z.x1 - cam, z.y1); ctx.stroke(); } ctx.restore();
  }
  for (const s of G.sticky || []) { const x = s.x - cam + (s.i ? 10 : -6), y = s.y - (s.e.z || 0) - 50, r = 7 + s.n * 1.8, on = Math.sin(t * (s.t < 1 ? 40 : 16)) > 0; ctx.save(); ctx.fillStyle = '#1c1c22'; ctx.beginPath(); ctx.arc(x, y, r + 2, 0, 7); ctx.fill(); ctx.fillStyle = on ? '#ff6a3a' : '#5a5a66'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.fillStyle = '#ffd9a0'; ctx.fillRect(x - r * .45, y - r * .5, 3, 3); ctx.restore(); }
}
function drawSaw(q, cam, t) {   // 톱날: 바닥에서 도는 톱니 둘
  const x = q.x - cam, k = q.t < .15 ? q.t / .15 : q.t > q.dur ? Math.max(0, 1 - (q.t - q.dur) / .25) : 1, R = q.rx * .62;
  ctx.save(); ctx.globalAlpha = k * .35; ctx.fillStyle = '#5a0f14'; ctx.beginPath(); ctx.ellipse(x, q.y, q.rx, q.ry, 0, 0, 7); ctx.fill(); ctx.globalAlpha = k;
  ctx.translate(x, q.y - 6); ctx.scale(1, .42); ctx.rotate(t * 16);
  ctx.fillStyle = '#2a2f3c'; ctx.beginPath(); for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, r = i % 2 ? R * .78 : R * 1.06; i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(r, 0); } ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#aeb9c9'; ctx.beginPath(); for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, r = i % 2 ? R * .74 : R; i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(r, 0); } ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#76849a'; ctx.beginPath(); ctx.arc(0, 0, R * .5, 0, 7); ctx.fill(); ctx.fillStyle = '#b8323f'; ctx.fillRect(-R * .5, -3, R, 6); ctx.fillStyle = '#2a2f3c'; ctx.beginPath(); ctx.arc(0, 0, R * .16, 0, 7); ctx.fill();
  ctx.restore();
  if (Math.random() < .5) G.parts.push({ wx: q.x + rand(-R, R), wy: q.y - 8, vx: rand(-140, 140), vy: rand(-200, -60), life: .2, max: .2, c: Math.random() < .5 ? '#ffd27a' : '#ff6a6a', len: 9 });
}
function drawMist(q, cam, t) {   // 피안개: 연기 위에 붉은 안개
  const x = q.x - cam, a = Math.min(1, q.t * 4, (q.dur - q.t) * 2); ctx.save(); ctx.globalAlpha = Math.max(0, a) * .5;
  const g = ctx.createRadialGradient(0, 0, 4, 0, 0, q.rx); g.addColorStop(0, '#d0202c'); g.addColorStop(.7, 'rgba(150,16,30,.75)'); g.addColorStop(1, 'rgba(90,0,12,0)'); ctx.translate(x, q.y - 14); ctx.scale(1, .55); ctx.fillStyle = g; ctx.fillRect(-q.rx, -q.rx, q.rx * 2, q.rx * 2); ctx.restore();
}
function drawGravity(q, cam, t) {   // 중력 결계: 바깥에서 안으로 조여드는 고리
  const x = q.x - cam, k = q.t < .15 ? q.t / .15 : q.t > q.dur ? Math.max(0, 1 - (q.t - q.dur) / .25) : 1;
  ctx.save(); ctx.fillStyle = 'rgba(60,24,8,.45)'; ctx.globalAlpha = k; ctx.beginPath(); ctx.ellipse(x, q.y, q.rx, q.ry, 0, 0, 7); ctx.fill();
  ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = q.col;
  for (let i = 0; i < 4; i++) { const s = 1 - (t * .9 + i / 4) % 1; ctx.globalAlpha = k * (1 - s) * .9; ctx.lineWidth = 2 + (1 - s) * 2; ctx.beginPath(); ctx.ellipse(x, q.y, q.rx * (s + .12), q.ry * (s + .12), 0, 0, 7); ctx.stroke(); }
  for (let i = 0; i < 8; i++) { const s = 1 - (t * 1.2 + i * .37) % 1, a = i * .785 + t; ctx.globalAlpha = k * .8; ctx.fillStyle = i % 2 ? '#ffd9a0' : q.col; ctx.fillRect(x + Math.cos(a) * q.rx * s - 2, q.y + Math.sin(a) * q.ry * s - 6 * s - 2, 4, 4); }
  ctx.restore();
}
function drawTitan(q, cam) {   // 거검: 그림자 → 낙하 → 박힘 → 사라짐
  const x = q.x - cam, fall = q.t < 0 ? Math.min(1, -q.t / .16) : 0, k = q.t > q.dur ? Math.max(0, 1 - (q.t - q.dur) / .25) : 1, H = 190, y = q.y - fall * 420, beat = q.t >= 0 ? Math.max(0, 1 - (q.t % q.every) * 4) : 0;
  ctx.save(); ctx.globalAlpha = .4 * k; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x, q.y, q.t < 0 ? 40 : 26, q.t < 0 ? 14 : 9, 0, 0, 7); ctx.fill();
  if (q.t >= 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (.25 + beat * .6) * k; ctx.strokeStyle = q.col; ctx.lineWidth = 2 + beat * 3; ctx.beginPath(); ctx.ellipse(x, q.y, q.rx * (1 - beat * .25), q.ry * (1 - beat * .25), 0, 0, 7); ctx.stroke(); ctx.globalCompositeOperation = 'source-over'; }
  ctx.globalAlpha = k; ctx.translate(Math.round(x), Math.round(y + 6)); ctx.beginPath(); ctx.rect(-60, -H - 90, 120, H + 90); ctx.clip();
  const P = (c, L) => { ctx.fillStyle = c; ctx.beginPath(); L.forEach(([a, b], i) => i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)); ctx.fill(); };
  P('#2a2f3c', [[-19, -H + 38], [19, -H + 38], [19, 12], [0, 34], [-19, 12]]); P('#aeb9c9', [[-16, -H + 38], [0, -H + 38], [0, 30], [-16, 10]]); P('#76849a', [[0, -H + 38], [16, -H + 38], [16, 10], [0, 30]]); P('#e6eef8', [[-16, -H + 38], [-12, -H + 38], [-12, 12], [-16, 10]]); P('#ffb05a', [[-2, -H + 46], [2, -H + 46], [2, 12], [-2, 12]]);
  P('#2a1c14', [[-38, -H + 26], [38, -H + 26], [38, -H + 42], [-38, -H + 42]]); P('#c8873c', [[-35, -H + 29], [35, -H + 29], [35, -H + 38], [-35, -H + 38]]); P('#2a1c14', [[-7, -H - 14], [7, -H - 14], [7, -H + 28], [-7, -H + 28]]); P('#7a3a2a', [[-4, -H - 12], [4, -H - 12], [4, -H + 26], [-4, -H + 26]]); P('#ffb05a', [[-9, -H - 24], [9, -H - 24], [9, -H - 10], [-9, -H - 10]]);
  ctx.restore();
}
