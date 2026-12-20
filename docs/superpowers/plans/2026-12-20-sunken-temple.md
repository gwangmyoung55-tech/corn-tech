# 가라앉은 신전 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 6번째 던전 「가라앉은 신전」(물웅덩이 · 해류 · 감전, 새 적 5 + 보스 심해의 무녀 3단계)을 그림 없이도 끝까지 놀 수 있게 만들고 그림 요청서를 낸다.

**Architecture:** 데이터(던전 · 적)는 `js/config.js`, 물 규칙 · 신전 적 행동 · 보스 패턴 · 물 그리기는 새 파일 `js/water.js`에 모으고, `game.js` · `render.js`에는 한 줄짜리 훅만 단다(균열 `rift.js`/`brain.js`/`riftfx.js`와 같은 방식). 연결(이야기 · 도감 · 업적 · 세트 · 음악)은 각 표에 줄을 더한다.

**Tech Stack:** 빌드 없는 전역 스크립트 JS, Playwright 시험, 파이썬(reportlab) 요청서.

**Spec:** `docs/superpowers/specs/2026-12-20-sunken-temple-design.md`

## Global Constraints
- 던전 id `temple`, 이름 「가라앉은 신전」, `need: 'lava'`, 난이도 보통 · 어려움 · 지옥만(균열은 "준비 중": `RIFT_OPEN`에 넣지 않음).
- 장비 레벨 26 / 28 / 30(보통 · 어려움 · 지옥).
- 적 세기 시작값: 용암 같은 자리 적 대비 체력 ×1.6 · 공격력 ×1.35, 보스 체력 약 6000.
- 물 위: 이동 ×0.7 · 구르기 거리 ×0.75 · 화상 · 냉기 꺼짐. 해류 기본 70px/초(걷기보다 약하게). 감전 1.2초, 예고 0.6초.
- 새 적 코드는 쫓는 대상을 `tgtOf(e)`로(온라인 대비), `G.p` 새로 흩뿌리지 않음.
- 다른 게임 이름 · 그림 금지(CLAUDE.md). 사용자에게 한국어.
- 시험 하나씩, 마지막 줄 `ERRORS []`, 커밋 전 `rm -f _fuzz.html`. js/sheets.js 통째로 띄우지 않음.

## Review Focus
1. 물 위에서 구르기 · 점프 중엔 느려지지 않아야 함(z > 0이면 물 규칙 없음) → Task 2 `jump` 확인.
2. 밀물 중 방을 나가거나 보스가 죽으면 밀물 · 소용돌이가 남지 않아야 함 → Task 4 `tidegone`.
3. 감전이 물 속성 적(`aqua`)이나 떠 있는 해파리를 때리지 않음 → Task 3 `shock`.
4. 상어가 숨은(무적) 채로 방이 깨지거나 쓰러질 수 없게 되지 않음(숨기는 prep 동안만, 최대 1초) → Task 3 `shark`.
5. 6번째 던전이 생겨도 옛 저장(신전 기록 없음)이 깨지지 않음 · 마을 던전 목록 줄이 넘치지 않음 → Task 1 `save` · Task 6 polish town.

---

### Task 1: 던전 · 적 데이터 · 잠금 · 저장

**Files:** Modify `js/config.js`(ETYPES 6개 · DUNGEONS 6번째 · `XP_DG` 칸), `js/gear.js`(`itemLv`: `DUNGEON.glv`가 있으면 `glv[diff]`), `js/save.js`(옛 저장에 `dg.temple` 채우기 — `normSave`가 DUNGEONS를 돌면 자동인지 확인), `js/town.js`(줄 설명에 `D.lv`가 있으면 "권장 Lv30"). Create `tools/test/temple.js`(rift3.js 틀 복사, 부분 `open,save,data,...`). Modify `index.html`(js/water.js 불러오기, riftfx 다음).

**Interfaces — Produces:**
- `ETYPES.fishman | jelly | crab | shark | coralgolem | priestess` — 공통 `aqua: true`. jelly `float: true, zone: 'shock'`; crab `guard: true, backK: 1.5`; shark `ai: 'boar', draw: 'boar', dive: true, charge`; coralgolem `draw: 'golem', armor: true, deathCoral: 6, regen: .02`; priestess `boss: true, ai: 'boss', moves: { shock: 'fwd', summon: 'jelly', rockfall: 3, fallKind: 'geyser' }`. 그림 전엔 `skin: { base, hue, a, lift }`로 물들임(청록 · 분홍 · 주황 · 남색 · 산호색으로 서로 다르게).
- `DUNGEONS[5] = { id: 'temple', name: '가라앉은 신전', boss: 'priestess', need: 'lava', lv: 30, glv: [26, 28, 30], bgFrom: 'ice', tint: [청록], rooms: [t1..t5, boss] }`, 방에 `water`, `current: [[x0, x1, dir, k]]`.
- 빈 `js/water.js`(Task 2부터 채움).

- [ ] Step 1: 시험 `open`: 용암 기록 없는 칸 → `lockReason(sl, D, 0)`가 "용암 심연을(를) 먼저 깨야 해요"; 용암 보통 1회 → ''; 균열(fi 3) → "가라앉은 신전 균열은 준비 중이에요". `data`: 6 ETYPES 있음, `itemLv()`가 신전 보통 26±0 · 지옥 30, 줄 설명에 'Lv30'. `save`: `dg.temple` 없는 옛 저장 문자열을 `normSave`에 넣으면 `dg.temple.n.c === 0`.
- [ ] Step 2: `node tools/test/temple.js open,data,save` → FAIL 확인.
- [ ] Step 3: 위 데이터 · `itemLv` · 줄 설명 · index.html 넣기.
- [ ] Step 4: 다시 돌려 `ERRORS []`.
- [ ] Step 5: 커밋.

### Task 2: 물 지형 (웅덩이 · 해류)

**Files:** `js/water.js`, `js/game.js`(방 시작에서 `waterRoom(r)`, 매 걸음 `updateWater(dt)`, 이동 속도 `chk`에 `waterK(p)` 곱, 구르기 거리에 `waterDodgeK(p)`, 적 속도 `eSpd`에 `waterEK(e)`, `flipRoom`에 water · current 뒤집기), `js/render.js`(drawIce/drawLava 옆 `drawWater(cam)`).

**Interfaces — Produces:**
- `G.water = [{x0,x1,y0,y1,seed, shockT, warnT}]`, `G.cur = [{x0,x1,dir,k}]`
- `onWater(x, y) -> bool`(onLava 꼴), `waterRoom(r)`, `updateWater(dt)`(해류 밀기: 주인공 `p.x += dir*k*dt`(z ≤ 0), 적(`float` 빼고), `own:'e'` 땅 투사체; 물 위 주인공은 `p.burnT = 0; p.chillT = 0`), `waterK(p) -> .7|1`, `waterDodgeK(p) -> .75|1`, `waterEK(e) -> .7|1`(aqua · float는 1)
- `drawWater(cam)`: `floorPool('water', ...)`가 있으면 그림, 없으면 반투명 청록 + 물결선. 해류 띠는 흘러가는 줄무늬.
- `WATER = { slow: .7, dodge: .75, cur: 70, shock: 1.2, warn: .6 }`

- [ ] Step 1: 시험 `water`: 신전 방에서 물 위에 놓고 오른쪽 1초 걷기 → 물 밖보다 거리 ≈ 0.7배; `p.burnT = 3` 두고 1프레임 → 0. `jump`: z > 0이면 느려지지 않음. `current`: 띠 안에 가만히 1초 → x가 dir 쪽으로 60~80 움직임; 적 `jelly`는 안 밀림. `flip`: `flipRoom`이 water · current 좌표를 `w - x`로 뒤집고 dir 반대.
- [ ] Step 2: FAIL 확인 → Step 3 구현 → Step 4 `node tools/test/temple.js water,jump,current,flip` `ERRORS []` → Step 5 커밋.

### Task 3: 신전 적 행동

**Files:** `js/water.js`, `js/game.js`(훅: mage zone은 이미 `d.zone` 사용 → `castZone` 'shock'; `updateZones`에서 `z.kind === 'shock'`이면 `waterShock(z)`; hitEnemy 피해 계산 끝에 `crabBackK(e, dir)` 곱; kill 끝 `coralBurst(e)`; 적 상태 `prep`에서 `sharkDive(e)`; 적 update 끝 `aquaTick(e, dt)`), `js/render.js`(숨은 상어는 지느러미만: `e.diveT > 0`이면 몸 대신 작은 삼각형 + 물결).

**Interfaces — Produces:**
- `waterShock(z)`: 영역이 웅덩이에 닿으면 그 웅덩이 `warnT = WATER.warn` → 끝나면 `shockT = WATER.shock`; 감전 중 그 웅덩이 위 주인공(z ≤ 0) 피해 `round(dmg*.6)` + 경직(hurtPlayer), 적은 aqua 아니면 `hitEnemy`. 한 번 감전에 주인공 한 번만.
- `crabBackK(e, dir) -> 1.5|1`: `ETYPES[e.t].backK` 있고 `dir === e.face`(등 뒤에서 맞음)일 때.
- `sharkDive(e)`: prep 동안 `e.inv = true; e.diveT = 남은 prep`(최대 1초), charge 시작에 풀림. 물 위 charge 속도 ×1.25.
- `coralBurst(e)`: `deathCoral` 개수만큼 사방 적 투사체 `kind: 'coral'`(dmg = d.dmg*.5, life .8).
- `aquaTick(e, dt)`: `regen`이 있고 물 위면 초당 maxHp×regen 회복(보스 빼고).

- [ ] Step 1: 시험 `shock`: 웅덩이에 'shock' 영역 → warn .6 뒤 웅덩이 위 주인공 HP 줄고, 같은 웅덩이 위 `fishman`(aqua)은 안 줄고, `gob`는 줄음. `crab`: 앞에서 T.hit → 막힘(guard), 뒤에서 → 피해 = 보통 ×1.5(± 치명 끔 `T.noCrit`). `shark`: prep 중 `e.inv` true, 1.1초 뒤 false · state 'charge'. `coral`: 산호 골렘 kill → `G.projs`에 coral 6개. `regen`: 물 위 산호 골렘 HP 1초에 늘어남.
- [ ] Step 2~5: FAIL → 구현 → `node tools/test/temple.js shock,crab,shark,coral,regen` `ERRORS []` → 커밋.

### Task 4: 보스 심해의 무녀

**Files:** `js/game.js`(`PHASES.priestess = [{at:.7,'물기둥','geyser'},{at:.4,'밀물','tide'},{at:.15,'소용돌이','whirl'}]`, `startPattern`에 세 키 → water.js 함수, `fallKind 'geyser'` 처리, 방 시작 · 보스 죽음에서 `waterClearBoss()`), `js/water.js`, `js/render.js`(밀물 물결 · 소용돌이 그리기 `drawTide(cam)`).

**Interfaces — Produces:**
- `geyserMarch(e, d)`: 대상 발밑부터 0.35초 간격 5개 `castZone(x, y, 50, .7, dmg, 'geyser')` — 'geyser'는 맞으면 띄움(down)
- `tideStart(e, d)` → `G.tide = { t: 0, warn: 1, dur: 4, y: (floorTop+floorBot)/2, dir }`: warn 뒤 y 아래는 `onWater` 참 + 해류 dir 100px/초; 끝에 파도 투사체 한 번(`kind: 'wave'`, 화면 가로지름)
- `whirlStart(e, d)` → `G.whirl = { x, y, t: 0, dur: 5, pull: 150, r: 220 }`: r 안 주인공을 가운데로 pull px/초(구르기 중엔 안 끌림), 가운데 r .25 안은 .5초마다 피해
- `waterClearBoss()`: `G.tide = G.whirl = null`

- [ ] Step 1: 시험 `phase`: 무녀 HP 69% → 패턴 geyser, 39% → tide, 14% → whirl. `tide`: tideStart 뒤 1.2초 — 아래쪽 주인공 `onWater` 참, 위쪽 거짓; 5.5초 뒤 `G.tide` null. `whirl`: 끌림 1초에 가운데로 100 이상, 구르기 중엔 거의 0. `tidegone`: 밀물 중 보스 kill → `G.tide` · `G.whirl` null; 방 바꾸기도 null.
- [ ] Step 2~5: FAIL → 구현 → `node tools/test/temple.js phase,tide,whirl,tidegone` → 커밋.

### Task 5: 이야기 · 도감 · 업적 · 세트 · 음악 · 날씨

**Files:** `js/story.js`(세 캐릭터 `temple_in` · `temple_boss`), `js/records.js`(`STORY_KEYS`, `BOOK` 신전 줄 6, `BOOK_TXT` · `ETIPS` 6, `ACH dg_temple` 「물의 봉인」), `js/gear.js`(`SETS.tide` 「심해」 dg temple: b2 HP +8% · b4 물 위 받는 피해 -20% + 물 느려짐 없음 · b6 구르기 끝 물결), `js/water.js`(세트 효과 `tideSet`: waterK/hurt 훅에서 확인, 구르기 끝 물결 = 작은 범위 hitEnemy + 밀침), `js/music.js`(`SONGS.temple`), `js/pxfx.js`(`PX_WEATHER.temple` 거품 — 없으면 빼도 됨).

- [ ] Step 1: 시험 `story`: 신전 들어가기 → TALK 줄이 `temple_in`. `book`: BOOK에 temple 줄 · 6마리, 도감 쪽이 넘치지 않음(`fitbook`은 records 시험이 봄). `set`: tide 4세트 차고 물 위 → 이동 느려짐 1, 받는 피해 ×.8; 6세트 구르기 끝 → 옆 적 HP 줄음. `ach`: 신전 깨면 `SAVE.ach.dg_temple`. `music`: `sceneSong()`이 신전에서 'temple'.
- [ ] Step 2~5: FAIL → 구현 → `node tools/test/temple.js story,book,set,ach,music` → 커밋.

### Task 6: 옛 시험 맞추기 · 오래 돌리기 · 캡처

**Files:** `tools/test/temple.js`(`fuzz`: 신전 보통 · 지옥을 방마다 마구 누르기 45번, `shots`: 물방 · 감전 · 밀물 · 소용돌이 캡처 /tmp/db-test/temple/), 6번째 던전 때문에 깨지는 옛 시험(도감 수 · 던전 목록 · 탑 층 · polish town).

- [ ] Step 1: `node tools/test/temple.js fuzz,shots` · `records` · `rift` · `rift2` · `rift3` · `riftfuzz 45 0,1,2` · `riftfuzz 45 3,4` · `polish` · `tower` · `quest` · `lava` · `rmap` · `gear2`를 하나씩 → 깨지는 것은 숫자가 바뀐 것만 시험을 고치고, 진짜 버그는 코드를 고침.
- [ ] Step 2: 캡처를 한 장으로 모아 눈으로 보기(구분 가는 물들임 · 물 그리기 · 글자 겹침).
- [ ] Step 3: 커밋.

### Task 7: 그림 요청서 PDF

**Files:** Create `tools/art/req_temple.py <저장소> <pdf> [--check]`(req_rift.py · req92.py 꼴), 참고 화면 `art/ref/참고_가라앉은신전_화면.png`, 출력 `docs/던전브레이커_2장_가라앉은신전_그림_요청서.pdf`.
- 15장: 배경 3(`bg_temple_far/mid/floor`) · 적 5(`e_fishman` · `e_jelly` · `e_crab` · `e_shark`(숨기 · 돌진 줄 포함) · `e_coralgolem`) · 보스 `e_priestess` · 효과 4(`fx_enemy_shock` · `fx_enemy_geyser` · `fx_enemy_wave` · `fx_enemy_whirl`) · 물 바닥 2(`floor_water_long` · `floor_water_round`). 줄 · 칸 수는 비슷한 옛 적(빌린 몸)의 줄을 따라요.
- [ ] Step 1: `--check`로 15장 · 다른 게임 이름 없음 확인 → Step 2 커밋.

### Task 8: 문서 · 올리기
- [ ] README 던전 표 · CLAUDE.md(12-7 항목, 시험 줄 `temple`) · 이 계획 끝에 결과 기록.
- [ ] `rm -f _fuzz.html` → 커밋 → `git push origin dungeon-breaker`(거부되면 fetch · rebase · 시험 다시).
- [ ] 아티팩트: get_artifact → list_files 해시 비교 → 바뀐 게임 파일만 publish_files.
- [ ] 사용자에게 한국어로 보고 + 요청서 PDF 보내기.

---
## 결과 (2026-12-20)
- Task 1~7 끝. 시험 `temple` 23부분 `ERRORS []`, 옛 시험 records · quest · rift · rift2 · rift3 · lava · rmap · tower · polish · gear2 · shop · phase `ERRORS []`, riftfuzz `45 0,1,2` · `45 3,4` `ERR []`(3,4는 한 번 "aren tok over 35" → 다시 두 번 통과).
- 옛 시험 숫자 맞춤: 이야기 키 13 · 도감 56(1쪽 6줄, 칸 51) · 보통 세트 6 · 업적 35.
- 판단: 화면 날씨는 뺌(거품 종류 없음) · 배경은 얼음 동굴 + `bgTint`(그림 오면 지움).
