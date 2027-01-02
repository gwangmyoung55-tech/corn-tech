// 던전 브레이커 — 설정값 · 적 · 던전 · 난이도
// 모든 파일은 같은 전역 공간을 써요. index.html에 적힌 순서대로 읽혀요.
/* ───────── 설정값 (config.js 역할: 손맛은 여기 숫자로 조정) ───────── */
// 화면 폭: 메뉴는 늘 960, 던전 · 마을 거리는 긴 휴대폰에서 VW(1200까지)로 넓게 봐요. OX = 메뉴를 가운데 둘 때 왼쪽에 남는 폭 (sprites.js setView)
let W = 960, VW = 960, OX = 0; const H = 540;
const CFG = {
  floorTop: 312, floorBot: 462, gravity: 2300, depthTol: 24, comboReset: 1.8, PS: .8,
  player: { speed: 220, runMul: 1.75, depthSpeed: 150, jumpV: 740, hp: 320, mp: 120, mpRegen: 8, dodgeCd: 0.55 }
};
let RW = 1500; // 지금 방의 가로 길이
// 기술 표는 캐릭터마다 다르다 (아래 CHARS). 게임을 시작할 때 고른 캐릭터 것으로 바뀐다.
let MOVES = {}, SK = {}, CH = null;
// ai: 어떻게 움직이나 · look: 어떻게 생겼나 (고블린 뼈대를 옷·모자·무기만 바꿔 쓴다) · 디자인 단계에서 그림으로 바꿀 자리
const P_GOB = { skin: '#6fae3f', sh: '#4c7f2a', hi: '#9ad35e', cloth: '#7a5230', clothS: '#553620' };
const ETYPES = {
  // 고블린 숲
  gob:    { name: '고블린', ai: 'gob', hp: 130, speed: 90, r: .74, wind: .42, rec: .45, reach: 62, dmg: 9, gold: [20, 45], look: { pal: P_GOB, weapon: 'club' } },
  sling:  { name: '투석 고블린', ai: 'sling', proj: 'rock', hp: 100, speed: 80, r: .7, wind: .5, rec: .6, keep: 270, dmg: 7, gold: [25, 50], look: { pal: { skin: '#7aa83e', sh: '#557a2a', hi: '#a2cc5c', cloth: '#6b4a2a', clothS: '#4a321c' }, hat: 'hood', weapon: 'sling' } },
  boar:   { name: '멧돼지', ai: 'boar', draw: 'boar', hp: 170, speed: 75, r: .8, rec: .9, dmg: 14, charge: { speed: 560, dur: 1.3, prep: .6 }, gold: [30, 55] },
  shield: { name: '방패병', ai: 'shield', guard: true, hp: 170, speed: 62, r: .76, wind: .5, rec: .5, reach: 58, dmg: 10, turn: .6, gold: [30, 55], look: { pal: { skin: '#5f9a44', sh: '#40702c', hi: '#84bf5c', cloth: '#6c7480', clothS: '#4a5058' }, hat: 'helm', armor: '#6c7480', shield: true } },
  boss:   { name: '고블린 대장', boss: true, ai: 'boss', hp: 1200, speed: 78, r: 1.25, wind: .6, rec: .7, reach: 118, dmg: 22, slam: 28, charge: { speed: 640, dur: 1.0, prep: .55 }, gold: [400, 400],
            moves: { leap: true, charge: true, summon: 'gob' }, look: { pal: { skin: '#4f8f33', sh: '#356322', hi: '#72b44a', cloth: '#5a3a22', clothS: '#3c2614' }, hat: 'horn', weapon: 'axe', cape: ['#6e1c16', '#9e2b22'], pauldron: true, skull: true } },
  // 버려진 광산
  miner:  { name: '광부 고블린', ai: 'gob', hp: 190, speed: 88, r: .76, wind: .45, rec: .45, reach: 68, dmg: 13, gold: [30, 60], look: { pal: { skin: '#7a9a48', sh: '#55702e', hi: '#a0c062', cloth: '#5a4a3a', clothS: '#3e3226' }, hat: 'miner', weapon: 'pick' } },
  bomber: { name: '폭탄 고블린', ai: 'sling', proj: 'bomb', hp: 130, speed: 78, r: .72, wind: .6, rec: .7, keep: 300, dmg: 16, gold: [35, 65], look: { pal: { skin: '#8a9e3e', sh: '#62722a', hi: '#b2c45a', cloth: '#7a3a2a', clothS: '#55261c' }, hat: 'miner', weapon: 'bomb' } },
  golem:  { name: '바위 골렘', ai: 'gob', draw: 'golem', armor: true, hp: 420, speed: 55, r: .95, wind: .75, rec: .7, reach: 82, dmg: 19, gold: [50, 80], look: { rock: '#7d7a72', rockS: '#56534d', rockH: '#a19d93', glow: '#7fe0ff' } },
  rockking: { name: '골렘 왕', boss: true, ai: 'boss', draw: 'golem', armor: true, hp: 2100, speed: 62, r: 1.35, wind: .7, rec: .8, reach: 130, dmg: 28, slam: 34, gold: [700, 700],
            moves: { leap: true, shock: 'both', rockfall: 4, summon: 'miner' }, shockRow: 'pound', look: { rock: '#6e6a74', rockS: '#4a4650', rockH: '#948fa0', glow: '#ff9a3a', crown: true } },
  // 흑철 성채
  knight: { name: '성채 기사', ai: 'shield', guard: true, hp: 300, speed: 66, r: .8, wind: .48, rec: .45, reach: 66, dmg: 17, turn: .45, gold: [45, 75], look: { pal: { skin: '#5a8a4a', sh: '#3e6432', hi: '#7cae62', cloth: '#3a3e4a', clothS: '#262a34' }, hat: 'knight', armor: '#4a4e5a', shield: true, weapon: 'sword' } },
  archer: { name: '성채 궁수', ai: 'sling', proj: 'arrow', hp: 150, speed: 82, r: .72, wind: .55, rec: .55, keep: 330, dmg: 14, gold: [40, 70], look: { pal: { skin: '#6a9a4a', sh: '#4a7032', hi: '#8cbe62', cloth: '#3a4a3a', clothS: '#28342a' }, hat: 'hood', weapon: 'bow' } },
  mage:   { name: '주술사', ai: 'mage', hp: 160, speed: 70, r: .74, wind: .7, rec: .8, keep: 320, dmg: 22, gold: [45, 80], look: { pal: { skin: '#6a9a5a', sh: '#4a7040', hi: '#8cbe7a', cloth: '#4a2a6a', clothS: '#321c4a' }, hat: 'wizard', weapon: 'staff' } },
  darkknight: { name: '흑철 기사단장', boss: true, ai: 'boss', hp: 2700, speed: 84, r: 1.28, wind: .5, rec: .6, reach: 124, dmg: 30, slam: 34, charge: { speed: 720, dur: .9, prep: .5 }, gold: [1000, 1000],
            moves: { leap: true, charge: true, shock: 'fwd', summon: 'knight' }, shockRow: 'wave', look: { pal: { skin: '#4a7a3a', sh: '#30562a', hi: '#68a052', cloth: '#22222c', clothS: '#16161e' }, hat: 'knight', armor: '#2e2e3a', weapon: 'greatsword', cape: ['#2a1440', '#4a2470'], pauldron: true } },
  // 얼음 동굴 — skin: 새 그림이 오기 전까지 기존 적 그림을 얼음빛으로 물들여 써요 · chill: 맞으면 느려지는 시간(초)
  frostgob: { name: '서리 고블린', ai: 'gob', hp: 210, speed: 96, r: .76, wind: .42, rec: .45, reach: 64, dmg: 14, chill: 1.4, gold: [35, 65],
            skin: { base: 'gob', hue: '#5aa8ff', a: .75, lift: 'rgba(210,235,255,.12)' }, look: { pal: { skin: '#7fb4d8', sh: '#58869e', hi: '#a8d8f4', cloth: '#4a5a7a', clothS: '#323e56' }, weapon: 'club' } },
  wolf:   { name: '서리 늑대', ai: 'boar', draw: 'boar', hp: 200, speed: 96, r: .78, rec: .7, dmg: 15, chill: 1.2, charge: { speed: 700, dur: 1.0, prep: .45 }, gold: [35, 65],
            skin: { base: 'boar', hue: '#9ab8e0', a: .85, lift: 'rgba(230,240,255,.18)' } },
  icethrower: { name: '얼음 투척병', ai: 'sling', proj: 'ice', hp: 140, speed: 82, r: .72, wind: .5, rec: .6, keep: 290, dmg: 12, chill: 1.8, gold: [35, 65],
            skin: { base: 'sling', hue: '#5aa8ff', a: .75, lift: 'rgba(210,235,255,.12)' }, look: { pal: { skin: '#7fb4d8', sh: '#58869e', hi: '#a8d8f4', cloth: '#3a4a6a', clothS: '#28344a' }, hat: 'hood', weapon: 'sling' } },
  icemage: { name: '빙결 주술사', ai: 'mage', zone: 'ice', hp: 190, speed: 70, r: .74, wind: .7, rec: .8, keep: 320, dmg: 20, chill: 2.2, gold: [50, 85],
            skin: { base: 'mage', hue: '#4a9cff', a: .7, lift: 'rgba(200,230,255,.1)' }, look: { pal: { skin: '#7fb4d8', sh: '#58869e', hi: '#a8d8f4', cloth: '#2a4a8a', clothS: '#1c3060' }, hat: 'wizard', weapon: 'staff' } },
  yeti:   { name: '설인', ai: 'gob', draw: 'golem', armor: true, hp: 500, speed: 60, r: 1.0, wind: .7, rec: .7, reach: 86, dmg: 21, chill: 1.5, gold: [60, 95],
            skin: { base: 'golem', hue: '#cfe6ff', a: .9, lift: 'rgba(255,255,255,.28)' }, look: { rock: '#dfe8f0', rockS: '#a8b8c8', rockH: '#ffffff', glow: '#7fe0ff' } },
  icelord: { name: '서리 거인 왕', boss: true, ai: 'boss', draw: 'golem', armor: true, hp: 3300, speed: 66, r: 1.4, wind: .65, rec: .75, reach: 132, dmg: 32, slam: 36, chill: 2, gold: [1300, 1300],
            moves: { leap: true, shock: 'both', rockfall: 3, fallKind: 'icicle', summon: 'frostgob' }, shockRow: 'pound',
            skin: { base: 'rockking', hue: '#6fb6ff', a: .85, lift: 'rgba(220,240,255,.2)' }, look: { rock: '#a8c8e0', rockS: '#6f8fae', rockH: '#e6f4ff', glow: '#7fe0ff', crown: true } },
  // 용암 심연 (9-3 그림) · burn: 맞으면 타는 시간(초) · fire: 용암에 안 데어요
  flamegob: { name: '불꽃 고블린', ai: 'gob', fire: true, hp: 260, speed: 100, r: .76, wind: .4, rec: .45, reach: 64, dmg: 17, burn: 1.5, gold: [45, 80],
            look: { pal: { skin: '#d8784a', sh: '#a04e2a', hi: '#ffa070', cloth: '#5a2a1a', clothS: '#3e1a10' }, weapon: 'club' } },
  hound:  { name: '화염 사냥개', ai: 'boar', draw: 'boar', fire: true, trail: true, hp: 250, speed: 100, r: .78, rec: .7, dmg: 18, burn: 1.5, charge: { speed: 760, dur: 1.0, prep: .45 }, gold: [45, 80] },
  magmabomber: { name: '용암 폭탄병', ai: 'sling', proj: 'magma', fire: true, hp: 180, speed: 80, r: .72, wind: .6, rec: .7, keep: 300, dmg: 18, burn: 2, gold: [45, 80],
            look: { pal: { skin: '#d8784a', sh: '#a04e2a', hi: '#ffa070', cloth: '#3a1a12', clothS: '#26100a' }, hat: 'miner', weapon: 'bomb' } },
  firemage: { name: '화염 주술사', ai: 'mage', zone: 'fire', fire: true, hp: 230, speed: 70, r: .74, wind: .7, rec: .8, keep: 320, dmg: 24, burn: 2, gold: [60, 100],
            look: { pal: { skin: '#d8784a', sh: '#a04e2a', hi: '#ffa070', cloth: '#8a2a1a', clothS: '#601c10' }, hat: 'wizard', weapon: 'staff' } },
  magmagolem: { name: '용암 골렘', ai: 'gob', draw: 'golem', armor: true, fire: true, deathLava: true, hp: 620, speed: 58, r: 1.0, wind: .7, rec: .7, reach: 86, dmg: 25, burn: 1.5, gold: [75, 115],
            look: { rock: '#4a3a36', rockS: '#2e2220', rockH: '#7a5a4a', glow: '#ff7a2a' } },
  flamelord: { name: '화염 군주', boss: true, ai: 'boss', fire: true, hp: 3900, speed: 82, r: 1.3, wind: .5, rec: .6, reach: 124, dmg: 36, slam: 40, burn: 1.8, charge: { speed: 760, dur: .9, prep: .5 }, gold: [1600, 1600],
            moves: { leap: true, charge: true, shock: 'fwd', summon: 'flamegob' }, shockRow: 'cast',
            look: { pal: { skin: '#b85a3a', sh: '#7a3a22', hi: '#e07a50', cloth: '#2a1210', clothS: '#1a0a08' }, hat: 'knight', armor: '#3a2220', weapon: 'greatsword', cape: ['#7a1a0a', '#c03a12'], pauldron: true } },
  // 가라앉은 신전 (2장 ③) · aqua: 물 속성(물에서 안 느려지고 감전 안 맞음) · skin: 그림이 오기 전까지 빌린 몸을 물들여 써요
  fishman: { name: '어인 창병', ai: 'gob', aqua: true, hp: 420, speed: 96, r: .78, wind: .48, rec: .45, reach: 100, dmg: 23, gold: [60, 100],
            look: { pal: { skin: '#5ac8b0', sh: '#3a9a86', hi: '#8ae8d0', cloth: '#2a4a6a', clothS: '#1c3048' }, weapon: 'club' } },
  jelly:  { name: '해파리 주술사', ai: 'mage', aqua: true, float: true, zone: 'shock', hp: 370, speed: 64, r: .74, wind: .7, rec: .8, keep: 320, dmg: 30, gold: [70, 110],
            look: { pal: { skin: '#f0a0e0', sh: '#c070b0', hi: '#ffd0f4', cloth: '#6a3a8a', clothS: '#4a2a60' }, hat: 'wizard', weapon: 'staff' } },
  crab:   { name: '게 방패병', ai: 'shield', aqua: true, guard: true, backK: 1.5, hp: 520, speed: 60, r: .8, wind: .5, rec: .5, reach: 64, dmg: 24, turn: .5, gold: [70, 110],
            look: { pal: { skin: '#e07a4a', sh: '#a8502a', hi: '#ffa070', cloth: '#8a3a1a', clothS: '#602610' }, hat: 'helm', armor: '#c05a2a', shield: true } },
  shark:  { name: '돌격 상어', ai: 'boar', draw: 'boar', aqua: true, dive: true, hp: 400, speed: 100, r: .8, rec: .7, dmg: 25, charge: { speed: 800, dur: 1.0, prep: .8 }, gold: [70, 110],
            },
  coralgolem: { name: '산호 골렘', ai: 'gob', draw: 'golem', aqua: true, armor: true, deathCoral: 6, regen: .02, hp: 990, speed: 56, r: 1.0, wind: .72, rec: .7, reach: 86, dmg: 34, gold: [90, 140],
            look: { rock: '#e07a80', rockS: '#a8505a', rockH: '#ffb0b4', glow: '#7ff0ff' } },
  priestess: { name: '심해의 무녀', boss: true, ai: 'boss', aqua: true, hp: 6000, speed: 74, r: 1.3, wind: .6, rec: .65, reach: 124, dmg: 45, slam: 48, gold: [2000, 2000],
            moves: { shock: 'fwd', rockfall: 3, fallKind: 'geyser', summon: 'jelly' }, shockRow: 'cast',
            look: { pal: { skin: '#a0e0f0', sh: '#6ab0c8', hi: '#d0f8ff', cloth: '#1a4a7a', clothS: '#10304e' }, hat: 'wizard', weapon: 'staff' } },
  // 폭풍 첨탑 (2장 ④) · gale: 돌풍에 안 밀리고 낙뢰도 안 맞음 · fixed: 자리에서 안 움직임 · soar: 돌진 준비 동안 하늘로 솟음 (storm.js)
  harpy:  { name: '하피 궁수', ai: 'sling', proj: 'arrow', gale: true, hp: 360, speed: 92, r: .74, wind: .55, rec: .55, keep: 360, dmg: 25, gold: [80, 120],
            look: { pal: { skin: '#e0c090', sh: '#b08a5a', hi: '#fff0c8', cloth: '#6a4a8a', clothS: '#4a3260' }, hat: 'hood', weapon: 'bow' } },
  sprite: { name: '번개 정령', ai: 'mage', zone: 'bolt', float: true, gale: true, hp: 460, speed: 70, r: .72, wind: .7, rec: .8, keep: 320, dmg: 36, gold: [85, 125],
            look: { pal: { skin: '#fff0a0', sh: '#d0c060', hi: '#ffffe0', cloth: '#3a5aaa', clothS: '#26407a' }, hat: 'wizard', weapon: 'staff' } },
  windknight: { name: '바람 기사', ai: 'shield', guard: true, windPush: 2.6, hp: 650, speed: 66, r: .82, wind: .5, rec: .5, reach: 70, dmg: 29, turn: .5, gold: [85, 125],
            look: { pal: { skin: '#8ab0c8', sh: '#5a7a96', hi: '#c0e0f4', cloth: '#3a5a7a', clothS: '#26405a' }, hat: 'knight', armor: '#6a8aa8', shield: true, weapon: 'sword' } },
  turret: { name: '돌 포탑', ai: 'sling', draw: 'golem', proj: 'rock', fixed: true, armor: true, deathRock: 5, hp: 800, speed: 0, r: .9, wind: .8, rec: .9, keep: 0, dmg: 30, gold: [90, 130],
            look: { rock: '#7a8296', rockS: '#545a6a', rockH: '#a8b0c4', glow: '#ffe84a' } },
  griffon: { name: '그리폰', ai: 'boar', draw: 'boar', soar: true, hp: 500, speed: 104, r: .86, rec: 1.4, dmg: 30, charge: { speed: 900, dur: .8, prep: .9 }, gold: [90, 130] },
  titan:  { name: '폭풍 거신', boss: true, ai: 'boss', gale: true, hp: 7500, speed: 72, r: 1.45, wind: .6, rec: .65, reach: 132, dmg: 52, slam: 56, gold: [2400, 2400],
            moves: { leap: true, shock: 'both', rockfall: 3, fallKind: 'bolt', summon: 'sprite' }, shockRow: 'cast',
            look: { pal: { skin: '#8aa8c8', sh: '#5a7896', hi: '#c0daf0', cloth: '#1a2a4a', clothS: '#101a30' }, hat: 'knight', armor: '#3a4a6a', weapon: 'greatsword', cape: ['#2a3a7a', '#4a6ad0'], pauldron: true } }
};
// 공허의 왕 (4장): 기술은 void.js kingCast — 그림이 오기 전에는 코드로 그려요 (kingFig)
ETYPES.king = { name: '공허의 왕', boss: true, ai: 'boss', void: true, hp: 27000, speed: 80, r: 1.45, wind: .6, rec: .6, reach: 150, dmg: 52, slam: 58, gold: [2400, 2400], moves: {}, look: {} };
const isBoss = e => !!ETYPES[e.t].boss;
/* 던전: 격자 칸(gx, gy)이 붙어 있으면 문으로 이어진다 · need = 먼저 깨야 하는 던전 · rec = 권장 강화 */
const DUNGEONS = [
  { id: 'forest', name: '고블린 숲', boss: 'boss', gold: 1, rec: 0, tint: null, rooms: [
    { id: 'r1', gx: 0, gy: 0, w: 1300, foes: [['gob', 560], ['gob', 760], ['gob', 980]] },
    { id: 'r2', gx: 1, gy: 0, w: 1500, foes: [['gob', 420], ['gob', 720], ['sling', 1250], ['boar', 1050]] },
    { id: 'r3', gx: 2, gy: 0, w: 1300, foes: [['sling', 260], ['shield', 640], ['shield', 860], ['sling', 1100]] },
    { id: 'r4', gx: 1, gy: 1, w: 1400, foes: [['boar', 320], ['gob', 640], ['gob', 880], ['boar', 1150]] },
    { id: 'r5', gx: 2, gy: 1, w: 1500, foes: [['sling', 220], ['shield', 560], ['boar', 900], ['gob', 1050], ['sling', 1300]] },
    { id: 'boss', gx: 3, gy: 1, w: 1500, boss: true, foes: [['boss', 1050]] }] },
  { id: 'mine', name: '버려진 광산', boss: 'rockking', gold: 1.5, rec: 3, need: 'forest', tint: ['rgba(120,70,30,.55)', 'rgba(20,10,0,.25)'], rooms: [
    { id: 'm1', gx: 0, gy: 0, w: 1300, foes: [['miner', 600], ['gob', 800], ['miner', 1000]] },
    { id: 'm2', gx: 1, gy: 0, w: 1400, foes: [['miner', 450], ['bomber', 1200], ['bomber', 1000], ['golem', 800]] },
    { id: 'm3', gx: 2, gy: 0, w: 1300, foes: [['golem', 500], ['golem', 900], ['bomber', 1150]] },
    { id: 'm4', gx: 1, gy: 1, w: 1500, foes: [['golem', 600], ['miner', 400], ['miner', 900], ['sling', 1300]] },
    { id: 'm5', gx: 2, gy: 1, w: 1400, foes: [['bomber', 260], ['golem', 700], ['miner', 950], ['boar', 1150], ['bomber', 1250]] },
    { id: 'boss', gx: 3, gy: 1, w: 1500, boss: true, foes: [['rockking', 1050]] }] },
  { id: 'fort', name: '흑철 성채', boss: 'darkknight', gold: 2.2, rec: 6, need: 'mine', tint: ['rgba(70,60,120,.55)', 'rgba(10,0,30,.3)'], rooms: [
    { id: 'f1', gx: 0, gy: 1, w: 1300, foes: [['knight', 650], ['archer', 1100], ['shield', 850]] },
    { id: 'f2', gx: 1, gy: 1, w: 1500, foes: [['knight', 500], ['knight', 800], ['mage', 1250], ['archer', 1100]] },
    { id: 'f3', gx: 1, gy: 0, w: 1300, foes: [['mage', 400], ['mage', 1100], ['knight', 750], ['boar', 950]] },
    { id: 'f4', gx: 2, gy: 0, w: 1400, foes: [['archer', 300], ['archer', 1200], ['knight', 700], ['golem', 900]] },
    { id: 'f5', gx: 2, gy: 1, w: 1500, foes: [['knight', 500], ['knight', 900], ['mage', 1200], ['archer', 300], ['mage', 1350]] },
    { id: 'boss', gx: 3, gy: 1, w: 1500, boss: true, foes: [['darkknight', 1050]] }] },
  // 얼음 동굴: ice = 빙판 [x 시작, x 끝, (y 위, y 아래)] · icicle = 고드름이 떨어지는 간격(초)
  { id: 'ice', name: '얼음 동굴', boss: 'icelord', gold: 3, rec: 9, need: 'fort', tint: ['rgba(90,150,230,.55)', 'rgba(10,20,50,.25)'], rooms: [
    { id: 'i1', gx: 0, gy: 0, w: 1300, ice: [[300, 540], [850, 1060]], foes: [['frostgob', 560], ['frostgob', 820], ['icethrower', 1150]] },
    { id: 'i2', gx: 1, gy: 0, w: 1500, ice: [[200, 720]], icicle: 5, foes: [['frostgob', 500], ['wolf', 760], ['wolf', 1020], ['icethrower', 1300]] },
    { id: 'i3', gx: 2, gy: 0, w: 1400, ice: [[480, 920, 312, 392]], icicle: 4.5, foes: [['icethrower', 300], ['yeti', 650], ['frostgob', 900], ['icemage', 1150]] },
    { id: 'i4', gx: 1, gy: 1, w: 1500, ice: [[100, 420], [900, 1320]], icicle: 4, foes: [['yeti', 500], ['wolf', 800], ['yeti', 1000], ['icemage', 1250]] },
    { id: 'i5', gx: 2, gy: 1, w: 1500, ice: [[400, 1100, 382, 462]], icicle: 4, foes: [['icemage', 300], ['frostgob', 600], ['frostgob', 900], ['wolf', 1100], ['icemage', 1200], ['icethrower', 1350]] },
    { id: 'boss', gx: 3, gy: 1, w: 1500, boss: true, ice: [[200, 520], [980, 1300]], icicle: 6, foes: [['icelord', 1050]] }] },
  // 용암 심연: lava = 용암 웅덩이 [x 시작, x 끝, (y 위, y 아래)] — 서 있으면 화상 (적도 데어요, 불 속성 적은 빼고) · vent = 용암 분출 간격(초)
  { id: 'lava', name: '용암 심연', boss: 'flamelord', gold: 4, rec: 12, need: 'ice', tint: ['rgba(240,90,30,.55)', 'rgba(40,5,0,.28)'], rooms: [
    { id: 'l1', gx: 0, gy: 1, w: 1300, lava: [[380, 560, 392, 470]], foes: [['flamegob', 600], ['flamegob', 840], ['magmabomber', 1150]] },
    { id: 'l2', gx: 1, gy: 1, w: 1500, lava: [[300, 470], [1000, 1160, 306, 380]], vent: 5, foes: [['flamegob', 520], ['hound', 800], ['hound', 1050], ['magmabomber', 1320]] },
    { id: 'l3', gx: 1, gy: 0, w: 1400, lava: [[560, 840, 306, 372]], vent: 4.5, foes: [['firemage', 320], ['magmagolem', 700], ['flamegob', 950], ['firemage', 1180]] },
    { id: 'l4', gx: 2, gy: 0, w: 1500, lava: [[260, 420], [900, 1060]], vent: 4.5, foes: [['magmagolem', 520], ['hound', 820], ['magmagolem', 1050], ['magmabomber', 1300]] },
    { id: 'l5', gx: 2, gy: 1, w: 1500, lava: [[420, 1080, 400, 470]], vent: 4, foes: [['firemage', 300], ['flamegob', 600], ['hound', 900], ['flamegob', 1000], ['firemage', 1200], ['magmabomber', 1350]] },
    { id: 'boss', gx: 3, gy: 1, w: 1500, boss: true, lava: [[160, 330], [1170, 1340]], vent: 6, foes: [['flamelord', 1050]] }] },
  // 가라앉은 신전 (2장 ③): water = 물웅덩이 [x 시작, x 끝, (y 위, y 아래)] — 느려지고 화상 · 냉기가 꺼져요 · current = 해류 [x 시작, x 끝, 방향, 세기 배수]
  // lv 권장 레벨(안내만) · glv 장비 레벨 [보통, 어려움, 지옥] · bgFrom · bgTint: 배경 그림이 없는 던전이 남의 배경을 물들여 빌려 써요 (신전 · 첨탑은 그림이 와서 지웠어요) · bgFloor · floorTint: 바닥 그림만 빌려 물들여요 (지금 쓰는 던전 없음)
  { id: 'temple', name: '가라앉은 신전', boss: 'priestess', gold: 5.2, rec: 14, need: 'lava', lv: 30, glv: [26, 28, 30], tint: ['rgba(40,170,190,.55)', 'rgba(0,25,45,.3)'], rooms: [
    { id: 't1', gx: 0, gy: 0, w: 1300, water: [[380, 600]], foes: [['fishman', 600], ['fishman', 840], ['jelly', 1150]] },
    { id: 't2', gx: 1, gy: 0, w: 1500, water: [[300, 520], [960, 1180, 306, 380]], current: [[560, 900, 1, 1]], foes: [['fishman', 520], ['shark', 800], ['crab', 1050], ['jelly', 1320]] },
    { id: 't3', gx: 2, gy: 0, w: 1400, water: [[480, 900, 312, 392]], foes: [['crab', 320], ['coralgolem', 700], ['fishman', 950], ['jelly', 1180]] },
    { id: 't4', gx: 1, gy: 1, w: 1500, water: [[200, 460], [900, 1200]], current: [[460, 900, -1, 1]], foes: [['shark', 520], ['crab', 820], ['coralgolem', 1050], ['shark', 1300]] },
    { id: 't5', gx: 2, gy: 1, w: 1500, water: [[420, 1080, 400, 470]], current: [[200, 420, 1, 1.2], [1080, 1350, -1, 1.2]], foes: [['jelly', 300], ['fishman', 600], ['shark', 900], ['crab', 1000], ['jelly', 1200], ['coralgolem', 1350]] },
    { id: 'boss', gx: 3, gy: 1, w: 1500, boss: true, water: [[160, 360], [1140, 1340]], foes: [['priestess', 1050]] }] },
  // 2장 ④ 폭풍 첨탑: gust 돌풍 간격(초) · bolt 낙뢰 간격(초) (storm.js)
  { id: 'spire', name: '폭풍 첨탑', boss: 'titan', gold: 6.5, rec: 15, need: 'temple', lv: 34, glv: [30, 32, 34], tint: ['rgba(80,120,200,.55)', 'rgba(10,15,40,.3)'], rooms: [
    { id: 's1', gx: 0, gy: 0, w: 1300, gust: 7, foes: [['harpy', 700], ['windknight', 900], ['harpy', 1150]] },
    { id: 's2', gx: 1, gy: 0, w: 1500, gust: 6, bolt: 4, foes: [['windknight', 520], ['sprite', 800], ['turret', 1100], ['harpy', 1320]] },
    { id: 's3', gx: 2, gy: 0, w: 1400, bolt: 3.2, foes: [['turret', 380], ['griffon', 700], ['windknight', 950], ['sprite', 1180]] },
    { id: 's4', gx: 1, gy: 1, w: 1500, gust: 5.5, foes: [['griffon', 520], ['harpy', 820], ['turret', 1050], ['griffon', 1300]] },
    { id: 's5', gx: 2, gy: 1, w: 1500, gust: 6, bolt: 3.6, foes: [['sprite', 300], ['windknight', 600], ['griffon', 900], ['harpy', 1000], ['sprite', 1200], ['turret', 1350]] },
    { id: 'boss', gx: 3, gy: 1, w: 1500, boss: true, gust: 8, foes: [['titan', 1050]] }] }
];
// 몬스터 전체 세기: 모든 던전 · 난이도 · 보스 · 도전의 탑에 한꺼번에 곱해요 (9-9에서 1.5배로 올림)
const MON = { hp: 1.5, dmg: 1.5 };
// 난이도: 적 체력 · 적 공격력 · 적 공격 빈도 · 골드
// rooms 싸움 방 수 (지도는 판마다 무작위) · extra 방마다 더 나오는 적 · elite [정예가 나올 확률, 둘째 정예 확률, 정예 특성 수, 정예 체력 배수] · bossGuard 보스방 정예 호위
const DIFFS = [
  { id: 'n', name: '보통', hp: 1, dmg: 1, spd: 1, gold: 1, col: '#7fe08a', rooms: 5, extra: 0, elite: [0, 0, 1, 2.2], bossGuard: 0 },
  { id: 'h', name: '어려움', hp: 1.7, dmg: 1.5, spd: 1.25, gold: 1.7, col: '#ffb05a', rooms: 6, extra: 1, elite: [.45, 0, 1, 2.6], bossGuard: 0 },
  { id: 'x', name: '지옥', hp: 2.6, dmg: 2.2, spd: 1.5, gold: 2.6, col: '#ff5a4a', rooms: 7, extra: 2, elite: [1, .4, 2, 3], bossGuard: 1 },
  // 2장-2b 균열: Lv40부터 · 균열 몬스터(r_)가 공통 두뇌(brain.js)로 움직여요 · 잠금은 save.js lockReason(fi 3)
  { id: 'r', name: '균열', hp: 4.2, dmg: 3.2, spd: 1.6, gold: 3.6, col: '#b05aff', rooms: 7, extra: 2, elite: [1, .7, 2, 3.4], bossGuard: 2, rift: true }
];
// 정예 몬스터 특성 (몸에 그 색 기운이 돌고, 머리 위에 이름이 떠요)
const AFFIX = {
  swift: { n: '질풍', c: '#7fe0ff', d: '빠르게 움직이고 자주 공격' },
  iron: { n: '강철', c: '#c8d2e0', d: '받는 피해 -35%' },
  rage: { n: '광폭', c: '#ff5a3a', d: '체력 절반 아래면 더 세고 빨라짐' },
  regen: { n: '재생', c: '#7fe08a', d: '2초 동안 안 맞으면 체력 회복' },
  split: { n: '분열', c: '#d08aff', d: '쓰러지면 졸개 둘로 갈라짐' },
  vamp: { n: '흡혈', c: '#ff7ab0', d: '때릴 때마다 체력 회복' },
};
const MAP_W = 5, MAP_H = 3;   // 무작위 지도 격자 크기
let DUNGEON = DUNGEONS[0], DIFF = DIFFS[0];
const DOOR_Y = (CFG.floorTop + CFG.floorBot) / 2;


/* ───────── 전직 전용 장소 (마을 던전 목록엔 안 나와요) ───────── */
// 수련 인형: 공격 안 하고, 쓰러지지 않는 과녁 · 시험관 그림자: 흑철 기사단장 그림을 보랏빛 그림자로
ETYPES.dummy = { name: '수련 인형', ai: 'dummy', dummy: true, hp: 3000, speed: 0, r: .9, wind: 1, rec: .5, reach: 0, dmg: 0, gold: [0, 0],
  skin: { base: 'golem', hue: '#c8945a', a: .8, lift: 'rgba(255,225,180,.1)' }, look: { rock: '#b08a5a', rockS: '#7a5a38', rockH: '#e0c090', glow: '#ffd27a' } };
ETYPES.examiner = { ...ETYPES.darkknight, name: '시험관 그림자', hp: 2600, gold: [0, 0],
  skin: { base: 'darkknight', hue: '#8a5ad8', a: .7, lift: 'rgba(210,170,255,.12)' } };
// 결투장 분신 (duel.js): 체력 · 그림 · 움직임은 모두 duel.js가 정해요
ETYPES.duel = { name: '분신', ai: 'duel', hp: 100, speed: 0, r: .9, wind: 1, rec: 1, reach: 0, dmg: 0, gold: [0, 0], look: {} };
const JOB_DG = {
  duel: { id: 'duel', special: 'duel', name: '결투장', boss: 'duel', gold: 0, rec: 0, bgFrom: 'fort', bgTint: ['rgba(190,90,50,.45)', 'rgba(50,10,0,.18)'], tint: ['rgba(170,90,60,.55)', 'rgba(40,10,0,.3)'], rooms: [{ id: 'a1', gx: 0, gy: 0, w: 1200, foes: [] }] },
  dojo: { id: 'dojo', special: 'dojo', name: '전직 체험', boss: 'dummy', gold: 0, rec: 0, tint: null, rooms: [
    { id: 'd1', gx: 0, gy: 0, w: 1500, foes: [['dummy', 760], ['dummy', 1080]] }] },
  exam: { id: 'exam', special: 'exam', name: '전직 시험', boss: 'examiner', gold: 0, rec: 0, bgFrom: 'fort', bgTint: ['rgba(120,70,190,.5)', 'rgba(30,0,50,.18)'], tint: ['rgba(110,70,170,.55)', 'rgba(20,0,40,.3)'], rooms: [
    { id: 'e1', gx: 0, gy: 0, w: 1400, foes: [['knight', 600], ['frostgob', 820], ['wolf', 1000], ['archer', 1250], ['icemage', 1150]] },
    { id: 'boss', gx: 1, gy: 0, w: 1500, boss: true, foes: [['examiner', 1050]] }] }
};
