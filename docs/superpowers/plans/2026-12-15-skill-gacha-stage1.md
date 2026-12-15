# 스킬 뽑기 1단계 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 수련장의 골드 강화를 스킬 뽑기 · 조각 강화 · A·S·D·F 칸 끼우기로 바꾸고, 새 부품 `summon` · `zone`과 새 스킬 6개를 넣어요.

**Architecture:** 스킬 레벨을 키별(`slot.sk`)에서 기술 id별(`slot.skl`)로 옮기고, `SK`(키 → 기술 id)를 `slot.load`에서 만들어요. 뽑기 규칙은 새 파일 `js/gacha.js`에 모아요. 새 스킬은 지금 스킬처럼 `CHARS[id].moves` 동작 데이터로 적고, 지금 있는 부품과 새 부품 2개를 조합해요. `zone`은 지금 회오리(`G.tw`, `spawnTwister`)를 넓혀서 만들어요.

**Tech Stack:** 빌드 없는 일반 `<script>` 자바스크립트, 캔버스, Playwright 시험(`tools/test/*.js`).

**Spec:** `docs/superpowers/specs/2026-12-15-skill-gacha-design.md`

## Global Constraints
- 뽑기: 1회 **20,000 G**, 10회 **180,000 G**. 지금 캐릭터의 스킬만 나와요.
- 등급 확률: 일반 70% · 희귀 25.5% · 영웅 4% · 전설 0.5%. 등급 안에서는 같은 확률. 처음 4스킬은 일반.
- 천장: 영웅 이상 없이 49번 → 50번째 영웅 이상 확정(`pity`). 전설 없이 199번 → 200번째 전설 확정(`pityL`).
- 필요 조각(Lv n→n+1): 일반 · 희귀 `[1,2,3,4]`, 영웅 `[1,2,2,3]`, 전설 `[1,1,2,2]`. Lv5 중복 → 정수 일반 5 · 희귀 10 · 영웅 25 · 전설 60.
- 강화 효과는 그대로: 레벨마다 피해 +15% · 쿨타임 -6%, Lv3 · Lv5에서 `up` 덮어쓰기.
- 같은 스킬은 한 칸에만 (다른 칸 스킬을 고르면 두 칸을 바꿔요). 칸 바꾸기는 마을에서만.
- 처음 4스킬의 특성은 **원래 키**의 `TRAIT_LV`로 열려요. 새 스킬은 특성 없음. 전직하면 처음 4스킬은 어느 칸이든 갈래 버전.
- 새 스킬은 같은 쿨타임 처음 스킬과 피해/MP · 초당 피해 ±10% (전설은 +10% 정도 더).
- 다른 게임 이름 · 그림을 쓰지 않아요. 사용자에게 보이는 글은 쉬운 한국어.
- 시험은 마지막 줄 `ERRORS []`면 통과. 커밋 전 `rm -f _fuzz.html`.

## Review Focus
1. 예전 저장(`slot.sk = {A:4,...}`, 전직함)을 불러오면 레벨 · 특성 · 갈래 스킬이 전과 똑같아야 해요 → Task 1 시험 `migrate`.
2. 골드가 모자라는 10회 뽑기 → 골드 · 결과 · 천장 수가 하나도 안 바뀌고 안내 글 → Task 2 시험 `poor`.
3. 지금 등급에 스킬이 없을 때(1단계엔 희귀 스킬 없음, 무진 · 세린은 전설 없음) → 아래 등급으로 내려가서 늘 스킬 하나가 나와야 해요 → Task 2 시험 `emptyTier`.
4. 캐릭터 칸을 바꾸면(`useSlot`) 그 캐릭터의 `load`로 `SK`가 바뀌어야 해요 → Task 1 시험 `switch`.
5. 새 스킬을 칸에 끼운 채 전직 체험(`JOB_TRY`) · 도전의 탑 · 수련장 인형에서 써도 오류가 없어야 해요 → Task 6 시험 `modes`.

---

### Task 1: 기술 id별 레벨 · 칸 끼우기 저장

**Files:**
- Modify: `js/save.js` (newSlot · cleanSlot · skDmg/skCd · keyOf · applyChar · refreshMoves)
- Modify: `js/sprites.js:549` (`movesAt`)
- Modify: `js/game.js:862` (레벨업 특성 안내), `js/town.js:295` (특성 칸)
- Create: `tools/test/gacha.js`

**Interfaces:**
- Produces:
  - `slot.skl: { [moveId]: { lv: 1..5, pc: number } }`, `slot.load: { A, S, D, F }` (기술 id), `slot.pity: number`, `slot.pityL: number`
  - `skLv(id) → number` (가진 스킬 레벨, 없으면 1)
  - `origKey(c, id) → 'A'|'S'|'D'|'F'|undefined` (`c.keys`에서 그 기술의 원래 키)
  - `setLoad(key, id) → boolean` (가진 스킬만, 다른 칸에 있으면 서로 바꿈, `SK` · `MOVES` 새로 고침)
  - `movesAt(c, lvOf, plv, job)` — `lvOf`는 이제 **기술 id**를 받아요. 레벨은 `m.skill && !m.airSk`인 모든 기술에 적용, 특성은 `origKey`가 있는 기술만 `TRAIT_LV[origKey]`로.
  - `skDmg(k)` · `skCd(k)`는 키를 받고 `skLv(SK[k])`를 써요 (부르는 곳은 그대로).

- [ ] **Step 1: 시험 `tools/test/gacha.js` 만들기** — `shop.js`와 같은 틀(`db_test_seed`, `ERRORS`). 시험 셋:
  - `migrate`: 아렌 칸에 `s.sk = {A:4,S:2,D:5,F:1}; delete s.skl; delete s.load; s.job='wind'; s.lv=20` 넣고 `writeSave()` → 새로고침 → `useSlot(0)` 뒤 `slot().skl.s1.lv===4 && slot().skl.s3.lv===5 && SK.A==='s1' && MOVES.s1.name===jobBase(CH,'s1','wind').name`. 특성: `MOVES.s1`이 예전 방식으로 만든 값과 같은 `dmg`·`cd` (예전 값은 시험 앞에서 `movesAt`를 부르기 전에 기록해 둘 수 없으니, 새로 고친 뒤 `skDmg('A')===1.45`, `skCd('D')` 근사 `0.76`으로 봐요).
  - `swap`: `setLoad('A','s3')` → `SK.A==='s3' && SK.D==='s1'`. 안 가진 id → `false`, `SK` 그대로.
  - `switch`: 무진 칸에서 `setLoad('S','s1')` 뒤 `useSlot(0)` → `SK`가 아렌 것, 다시 무진 칸 → `SK.S==='s1'`.
- [ ] **Step 2: 돌려서 실패 확인** — `node tools/test/gacha.js` → `FAIL migrate` 등.
- [ ] **Step 3: 구현** — `cleanSlot`에서: `skl` 없으면 `CH.keys`의 네 기술에 `{lv: 예전 sk[키] || 1, pc: 0}`; 처음 4스킬은 늘 있게; `load`가 잘못되면(없는 id · 안 가진 id · 겹침) `CH.keys`. `pity`/`pityL` 정수 0 이상. `applyChar`/`useSlot`은 `SK = {...slot().load}`. 예전 `sk`는 그대로 둬도 돼요(읽지 않음). `cleanSlot(o, cls)`는 `CHARS[cls].keys`를 써요 (`CH`가 아직 다를 수 있음).
- [ ] **Step 4: 시험 통과 확인** — `node tools/test/gacha.js` → `ERRORS []`. 그리고 `job` · `slots` · `load`도 `ERRORS []`.
- [ ] **Step 5: 커밋** — `스킬 레벨을 기술별로 · 칸 끼우기 저장`

### Task 2: 뽑기 규칙 (`js/gacha.js`)

**Files:**
- Create: `js/gacha.js` (index.html에서 `save.js` 바로 뒤에 불러요)
- Modify: `index.html`, `tools/test/gacha.js`

**Interfaces:**
- Consumes: `slot()`, `skLv`, `CHARS`, 정수는 `slot().ess`
- Produces:
  - `GACHA = { price: 20000, price10: 180000, rates: [70, 25.5, 4, .5], pity: 50, pityL: 200, pieces: [[1,2,3,4],[1,2,3,4],[1,2,2,3],[1,1,2,2]], ess: [5, 10, 25, 60] }`
  - `SK_RAR = [{ n: '일반', col }, { n: '희귀', col }, { n: '영웅', col }, { n: '전설', col }]` — 색은 장비 `RARITY`의 일반 · 희귀 · 영웅 · 전설 색과 같게.
  - `skRar(c, id) → 0..3` (기술 데이터의 `rar`, 없으면 0)
  - `skPool(c) → [{ id, r }]` (`m.skill && !m.airSk`이고 `gacha !== false`인 기술)
  - `tierRaw(sl) → 0..3` (확률 + 천장만, 빈 등급 내리기 전)
  - `rollTier(sl) → 0..3` (확률 + 천장, 빈 등급은 아래로, 확정 등급에 스킬이 없으면 그 위 → 아래 순서로 있는 등급)
  - `gainSkill(sl, id) → { id, r, kind: 'new'|'pc'|'up'|'ess', lv, ess }` (조각 · 레벨 · 정수 처리)
  - `drawSkills(n: 1|10) → result[] | null` (골드 모자라면 `null`, 아무것도 안 바뀜; 성공하면 골드 빼고 `pity`/`pityL` 갱신, `refreshMoves()`, `writeSave()`)

- [ ] **Step 1: 시험 더하기** (`gacha.js`):
  - `price`: 골드 20000 → `drawSkills(1)` 길이 1, 골드 0. 골드 179999 → `drawSkills(10)===null`.
  - `poor`: 위 `null` 뒤 골드 · `pity` · `pityL` · `skl` JSON이 전과 같음.
  - `rates`: `Math.random`을 고정 수열로 바꾸지 말고, `rollTier`를 20만 번 불러(천장 끄려고 매번 `sl.pity=sl.pityL=0`) 비율이 70±1 · 25.5±1 · 4±.4 · .5±.1 인지 `tierRaw`로 봐요.
  - `pity`: `sl.pity=49` → 다음 `rollTier` ≥ 2. `sl.pityL=199` → 아렌은 3.
  - `emptyTier`: 무진에서 `Math.random=()=>.9999`(전설 굴림)이면 결과 등급 2(질풍 연참이 영웅), `.8`(희귀 굴림)이면 0.
  - `pieces`: 영웅 스킬 `gainSkill` 차례로 → `new`(Lv1) · `up`(Lv2, 조각 1) · `pc` · `up`(Lv3) … Lv5 다음 `ess` 25, `slot().ess` +25.
- [ ] **Step 2: 실패 확인** — `node tools/test/gacha.js` → `FAIL price` 등.
- [ ] **Step 3: 구현** — `drawSkills`는 n번 `rollTier` → 그 등급 스킬 중 하나 → `gainSkill`. 천장 수는 한 번 뽑을 때마다 갱신(10회 안에서도).
- [ ] **Step 4: 통과 확인** — `ERRORS []`.
- [ ] **Step 5: 커밋** — `스킬 뽑기 규칙 · 천장 · 조각`

### Task 3: 수련장 화면 (칸 · 뽑기 · 고르기 창 · 결과 창)

**Files:**
- Modify: `js/town.js` (`townItems` 탭 1, `townBuy`, 그리기, 키 · 클릭), `js/main.js` (창 그리기 순서 — `drawTowerAsk`처럼)
- Modify: `js/save.js` — `SK_COST` 삭제(안 쓰면)
- Test: `tools/test/gacha.js`

**Interfaces:**
- Consumes: `setLoad`, `drawSkills`, `skPool`, `skRar`, `SK_RAR`, `GACHA`
- Produces: `TOWN.skAsk = { key, i } | null` (고르기 창), `TOWN.gres = { list, t } | null` (결과 창), `drawSkAsk()`, `drawGres()`

- [ ] **Step 1: 시험 더하기** — `ui`:
  - 수련장 탭 `townItems()` 6줄: 이름이 `A  돌진베기` … 와 `스킬 뽑기 1회`(cost 20000) · `스킬 뽑기 10회`(cost 180000).
  - A 줄에서 `townBuy()` → `TOWN.skAsk.key==='A'`; 창에서 목록 길이 = 가진 스킬 수; 아래로 두 번(`ArrowDown` 키 이벤트) + Z → 고른 스킬이 `SK.A`.
  - 뽑기 10회 줄 `townBuy()` (골드 충분) → `TOWN.gres.list.length===10`; Z → 창 닫힘. 골드 모자람 → `TOWN.msg`에 `골드가 모자라요`.
  - 스크린샷: `/tmp/db-test/shots/gacha_tab.png`, `gacha_ask.png`, `gacha_res10.png` (960×540, 글이 칸 밖으로 안 나가는지 눈으로 봐요).
- [ ] **Step 2: 실패 확인.**
- [ ] **Step 3: 구현** —
  - 칸 줄: 아이콘 · `A  <이름>` · `Lv n` · 등급 색 이름 · 조각 막대(`pc / 필요`) · desc는 피해/쿨타임(지금 desc 그대로) + `Z: 바꾸기`. 아래 칸의 Lv3/Lv5 모양 · 특성 표시는 지금 것을 기술 id 기준으로.
  - 뽑기 줄: `right: [가격, 색]`, desc `영웅 이상 확정까지 n번 · 전설 확정까지 n번`.
  - 고르기 창: 가진 스킬 목록(등급 색 테두리 · 아이콘 · 이름 · Lv · 조각 막대 · 지금 낀 칸 표시), ↑↓ · Z 고르기 · X 닫기, 마우스 · 터치 클릭.
  - 결과 창: 1장 가운데, 10장은 5×2 카드. 카드: 등급 색 테두리 · 아이콘 · 이름 · `NEW` / `조각 +1` / `Lv n!` / `정수 +n`. 영웅 이상은 빛 + `sfx('clear')`, 그 밖에 `sfx('open')`. Z · 클릭으로 닫기.
- [ ] **Step 4: 통과 확인** — `gacha` · `shop` · `forge` · `slots` → `ERRORS []`, 스크린샷 세 장 확인.
- [ ] **Step 5: 커밋** — `수련장: 스킬 칸 바꾸기 · 뽑기 화면`

### Task 4: 새 부품 `summon` (소환)

**Files:**
- Modify: `js/game.js` (시작할 때 `G.sum = []`, 기술 타격 시점에 소환, 매 프레임 갱신), `js/render.js` (그리기)
- Test: `tools/test/gacha.js`

**Interfaces:**
- Produces: 기술 데이터 `summon: { n, dur, every, range, kind: 'sword'|'clone'|'hawk', dmg, lift?, finale?: { dmg, rx, ry, lift } }`; `spawnSummon(p, m)`, `updateSummon(dt)`, `drawSummon(q, cam, t)`. 소환물 하나 = `{ kind, i, t, dur, cd, x, y, z, m, mul }`. 피해 배수 `mul`은 소환한 순간 `p.dmgMul`(강화 · 공격력 · 주문서 · 연계 포함).
- 규칙: 주인공 둘레(고리 모양, i별 자리)를 따라다니다가 `every`초마다 `range` 안 가장 가까운 적에게 날아가 한 번 치고 돌아와요. `dur` 끝나면 사라지고, `finale`가 있으면 그 자리에서 둘레 피해. 방을 나가면 사라져요. 보스 · 정예도 맞아요.

- [ ] **Step 1: 시험 `summon`** — 아렌에 시험용 기술 `{ ...MOVES.s4, summon: { n: 3, dur: 2, every: .5, range: 400, kind: 'sword', dmg: 10 } }`을 `MOVES.tsum`로 넣고 `startMove('tsum')` → 인형(`makeEnemy('dummy', p.x+200, p.y)`) 체력이 2.2초 동안 ≥ 3번 깎이고, 2.5초 뒤 `G.sum.length===0`. 방 바꾸기(`G.sum` 비우는 곳) 뒤 0.
- [ ] **Step 2: 실패 확인.**
- [ ] **Step 3: 구현** — 맞히기는 지금 `hitEnemy(e, m, dir)`을 쓰고 `m.tick`은 쓰지 않아요(한 번 한 번이 타격). 그림: `sword` = 기울어진 작은 검기(지금 `swave` 효과를 작게), `clone` = 주인공 그림 반투명(2단계용, 지금은 `sword`와 같은 길로 그려도 됨), `hawk` = 작은 새 모양 도형(2단계용).
- [ ] **Step 4: 통과 확인** + `bfuzz` · `fuzzg` → 오류 없음.
- [ ] **Step 5: 커밋** — `새 부품: 소환`

### Task 5: 새 부품 `zone` (지속 영역, 회오리 넓히기)

**Files:**
- Modify: `js/game.js:675-693` (`spawnTwister` · `updateTwister`), `js/game.js:715` (`shootArrow` — 맞은 자리에 영역), `js/render.js:822` (그리기)
- Test: `tools/test/gacha.js`

**Interfaces:**
- Produces: 기술 데이터 `zone: { rx, ry, dur, every: .4, dmg, lift?, pull?, follow?: true, at?: 'hit', col, finale?: { dmg, rx, ry, lift } }`. `spawnZone(p, m, x, y)` (안에서 `G.tw`에 넣음, `follow`면 매 프레임 `p.x, p.y`로). 회오리(`m.twister`)는 지금처럼 동작해야 해요(`spawnTwister`가 `spawnZone`을 부르게 바꿔도 결과 같음).
- `at: 'hit'`: 화살이 처음 맞은 적 자리(빗나가면 화살이 사라진 자리)에 생겨요.

- [ ] **Step 1: 시험 `zone`** — (a) `follow` 영역 2초: 주인공을 오른쪽으로 150 옮겨도 영역 중심이 따라옴, 영역 안 인형이 0.4초마다 깎임(2초에 4~6번). (b) 세린 `at:'hit'` 화살로 인형 맞힘 → 영역 중심이 인형 x ±20. (c) 풍검사 회오리 시험 `node tools/test/bfuzz.js` 오류 없음.
- [ ] **Step 2: 실패 확인.**
- [ ] **Step 3: 구현.**
- [ ] **Step 4: 통과 확인.**
- [ ] **Step 5: 커밋** — `새 부품: 지속 영역`

### Task 6: 새 스킬 6개 · 아이콘

**Files:**
- Modify: `js/sprites.js` (`CHARS.*.moves`에 새 기술; `NO`/`NO_MJ` 같은 갈래 덮어쓰기에 영향 없게 — 새 기술은 `JOBS.*.moves`에 없으니 `jobBase`가 그대로 둠), `js/render.js:928` (`skillIcon` 새 아이콘 6개, 새 화살 종류 `star` 그리기), `js/game.js` (`shootArrow`가 `m.star`면 kind `star`)
- Test: `tools/test/gacha.js`

**Interfaces:**
- Consumes: `summon`(Task 4), `zone`(Task 5), 지금 부품 `hits` · `go` · `shoot` · `arrow` · `spread` · `tp` · `tpChain` · `echo` · `wave`
- Produces: 기술 id와 등급 (`rar`):

| 캐릭터 | id | 이름 | rar | 부품 · 빌리는 그림 | up[3] / up[5] |
|---|---|---|---|---|---|
| 아렌 | `n_thrust` | 연속 찌르기 | 0 | `hits` 5번 + `go`, 그림 `atk3` 되풀이 | 7번 / 마지막에 `wave` 한 발 |
| 아렌 | `n_swords` | 검 소환진 | 3 | `summon {n:3, dur:6, kind:'sword'}`, 그림 `s5`(없으면 `atk3`) | n 5 / `finale` |
| 무진 | `n_star` | 표창 던지기 | 0 | `shoot` + `arrow` + `spread: 3` + `star: true`, 그림 `atk1` | spread 5 / `arrow.pierce` |
| 무진 | `n_gale` | 질풍 연참 | 2 | `tp` + `tpChain: 3`(무진 `s1` 잔영참 값을 바탕), 그림 `s1` | tpChain 4 / 마지막 `xslash` |
| 세린 | `n_pierce` | 관통 화살 | 0 | `shoot` + `arrow {pierce, big}`, 그림 `s3` 첫 칸들 | spread 2 / 크기 ×1.5 |
| 세린 | `n_whirl` | 회오리 화살 | 2 | `shoot` + `zone {at:'hit', dur:3, pull}`, 그림 `s3` | dur 4 / `finale` |

  모든 새 기술: `skill: true, rar, upTxt: {3, 5}`, 쿨타임 · MP는 비슷한 처음 스킬 근처.

- [ ] **Step 1: 시험 `skills` · `budget` · `modes`**:
  - `skills`: 캐릭터마다 새 기술 두 개를 `gainSkill`로 얻고 `setLoad('A', id)` → 던전 첫 방에서 `trySkill('A')`가 `true`, 3초 안에 인형 체력이 깎임, 오류 없음.
  - `budget`: 인형 하나 앞에서 각 새 기술을 Lv1로 한 번 쓰고 3초(소환은 `dur`+1초) 동안 준 피해 ÷ MP를, 쿨타임이 가장 가까운 처음 스킬과 비교 → 0.9~1.1배(전설 0.9~1.25배). 숫자를 출력해요.
  - `modes`: 새 기술을 A·S에 끼운 채 (a) 전직 체험 `JOB_TRY='wind'` 방, (b) `startTower(1)`, (c) 수련장 인형 방에서 각 기술 한 번씩 → 오류 없음.
- [ ] **Step 2: 실패 확인.**
- [ ] **Step 3: 구현** — 수치는 `budget`이 통과하게 맞춰요. 아이콘 6개는 지금 `skillIcon`의 도형 방식(선 · 원 · 다각형)으로.
- [ ] **Step 4: 통과 확인** — `gacha` → `ERRORS []`, `budget` 숫자 기록.
- [ ] **Step 5: 커밋** — `새 스킬 6개: 연속 찌르기 · 검 소환진 · 표창 · 질풍 연참 · 관통 화살 · 회오리 화살`

### Task 7: 예전 시험 고치기 · 문서 · 마무리

**Files:**
- Modify: `tools/test/bfuzz.js:11`, `tools/test/jobar.js:12`, `tools/test/jobart.js:11` (`s.sk[q]=5` → 그 칸 기술의 `s.skl[SK[q]].lv=5`), `tools/test/bfuzz.js` (새 스킬을 칸에 끼운 판도 한 번 돌리기)
- Modify: `README.md` (## 스킬 의 강화 줄 → 뽑기 · 칸 · 새 스킬 표), `CLAUDE.md` (테스트 목록에 `gacha`, 지금 상태에 10-1)

- [ ] **Step 1:** 시험 세 개 고치기.
- [ ] **Step 2:** 모두 돌리기 — `load rmap tower forge slots shop gacha job lava phase airsk grab px1 bfuzz fuzzg` 모두 `ERRORS []`/`ERR []`/`[]`/`ERRORS: 0`.
- [ ] **Step 3:** 문서 고치기.
- [ ] **Step 4:** 커밋 · 푸시 · 게시(바뀐 게임 파일: `index.html` · `js/gacha.js` · `js/save.js` · `js/sprites.js` · `js/game.js` · `js/render.js` · `js/town.js` · `js/main.js`) · zip — CLAUDE.md 마무리 순서대로.
