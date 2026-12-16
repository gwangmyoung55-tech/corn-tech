# 스킬 뽑기 2단계 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 새 부품 `poison` · `smoke`(+ 작은 부품 `yank` · `trapAt` · 분신 `mimic` · 매 `boom`)을 넣고, 남은 새 스킬 12개를 뽑기에 넣어요.

**Architecture:** 1단계와 같아요. 새 스킬은 `CHARS[id].moves`의 동작 데이터(`rar`가 적혀 있으면 뽑기에 나와요). 부품은 game.js에 함수 하나씩, 그리기는 render.js. 지금 있는 부품(`parry` · `parryMp` · `parryBoom` · `hop` · `charge`(근접) · `go` · `zone`(`follow`, `look: 'blades'`) · `summon` · `placeTrap`/`updateTraps` · `rootHit` · `mark` · `lift`로 넘어뜨리기)을 최대한 다시 써요.

**Tech Stack:** 빌드 없는 일반 `<script>` 자바스크립트, 캔버스, Playwright 시험(`tools/test/*.js`).

**Spec:** `docs/superpowers/specs/2026-12-15-skill-gacha-design.md` (## 새 부품 4개 · ## 새 스킬 18개 · ## 밸런스 · 진행 순서 2단계)

## Global Constraints
- 1단계 규칙 그대로: 1회 20,000 G · 10회 180,000 G, 확률 70 / 25.5 / 4 / 0.5, 천장 50 · 200, 조각 `[1,2,3,4]`·`[1,2,2,3]`·`[1,1,2,2]`.
- 독: 최대 **3중첩**, **0.5초**마다 피해, 보스 · 정예도 맞아요.
- 연막: 안의 적은 주인공을 놓쳐요(공격 안 함 · 헤맴). 연기 안에서 주인공의 **첫 타격 +50%**.
- 새 스킬은 같은 쿨타임 처음 스킬과 피해/MP ±10% (전설은 +10% 정도 더). 소환 · 영역은 오래 남는 만큼 한 번 피해를 낮게.
- 다른 게임 이름 · 그림 없이. 보이는 글은 쉬운 한국어.
- 시험은 마지막 줄 `ERRORS []`. 커밋 전 `rm -f _fuzz.html`. `gacha.js`는 FAIL이 있어도 exit 0이니 **마지막 줄을 읽어요**.

## Review Focus
1. 연막 안 적이 연막이 끝난 뒤에도 계속 헤매면 안 돼요 (연기가 사라지면 바로 다시 공격) → Task 2 시험 `smoke`의 "끝나면 돌아옴".
2. 독이 걸린 채 적이 죽거나 방을 나가면 오류 · 남은 피해 숫자가 없어야 해요 → Task 1 시험 `poison` (죽은 적에 독 tick 없음).
3. 분신이 분신의 타격을 또 따라 하면(무한 반복) 안 돼요 → Task 3 시험 `clone` (한 번 치면 정확히 n번 더).
4. 덫 · 연막 · 분신이 많이 쌓여도(쿨 0으로 마구 누르기) 느려지거나 오류가 나면 안 돼요 → Task 7 `bfuzz` 새 스킬 판.
5. 밧줄 화살이 보스를 끌어오면 안 돼요 (`pullIn`처럼 보스 제외) → Task 3 시험 `yank`.

---

### Task 1: 독 부품 `poison`

**Files:** Modify `js/game.js` (`hitEnemy` · `updateEnemy` · 새 `poisonE`), `js/render.js` (적 위 독 방울 · 초록 숫자), `js/config.js` (`POISON`). Test `tools/test/gacha.js` 새 구역 `poison`.

**Interfaces:**
- Produces: `POISON = { max: 3, tick: .5 }`; 기술 데이터 `m.poison = { n, dur, dmg }` — 맞으면 `poisonE(e, o, mul)`: `e.poisN = min(3, poisN + n)`, `e.poisT = dur`, `e.poisD = dmg`, `e.poisMul = mul`. `updateEnemy`가 0.5초마다 `hitEnemy(e, {dmg: poisD*poisN, tick:true, kb:0, lift:0, stun:0, ...}, ...)`. 시간이 끝나면 `poisN = 0`. 죽은 적은 tick 없음. `m.poisonSpread = { rx }`: 맞은 적 둘레 rx 안의 다른 적에게도 같은 독.
- 보스 · 정예도 걸려요 (`isBoss` 제외 없음). 틱은 움찔 없음(`tick: true`).

- [ ] **Step 1:** 시험 `poison`: 체력 1e6 고블린에 `{poison:{n:1,dur:3,dmg:4}}` 기술로 4번 치기 → `poisN === 3`; 2초 동안 독 피해가 3~5번 tick(0.5초)으로 들어옴; 보스(`ETYPES` 보스 하나)에도 `poisN > 0`; 적을 죽인 뒤 1초 동안 그 적에게 tick 없음; `poisonSpread` 시험: 둘레 적도 `poisN > 0`.
- [ ] **Step 2:** 돌려서 실패 확인 — Expected: `FAIL poison`.
- [ ] **Step 3:** 구현.
- [ ] **Step 4:** 통과 확인 — Expected: `ERRORS []`.
- [ ] **Step 5:** 커밋 `새 부품: 독`.

### Task 2: 연막 부품 `smoke`

**Files:** Modify `js/game.js` (`G.smoke` · `spawnSmoke` · `updateSmoke` · `think` · `hitEnemy`), `js/render.js` (연기 덩어리 그리기). Test `gacha.js` 구역 `smoke`.

**Interfaces:**
- Produces: `m.smoke = { rx, ry, dur, poison? }` — 기술 시작 순간(`startMove`)에 주인공 자리에 `G.smoke.push({x, y, rx, ry, t, dur, used:false, poison})`. `enterRoom`에서 비움.
- 안의 적: `e.lostT = .3`을 매 프레임 갱신. `think`에서 `e.lostT > 0`이면 공격 시작 안 하고 제자리 둘레를 천천히 헤매요 (`e.vx = 방향 * speed*.4`, 1초마다 방향 바꿈). 보스도 놓쳐요.
- 주인공이 연기 안에 있을 때 그 연기의 첫 `hitEnemy`(틱 아닌 것) 피해 ×1.5, 그 연기 `used = true`, 숫자 옆에 `기습!`.
- `poison`이 있으면 0.5초마다 안의 적에게 `poisonE`.

- [ ] **Step 1:** 시험 `smoke`: 고블린 2마리를 주인공 옆에 두고 연막 → 2초 동안 `hurtPlayer`가 한 번도 안 불림(`G.p.hp` 그대로) · 적 상태 `wind`/`act` 없음; 연기 안에서 같은 기술로 두 번 치면 첫 피해/둘째 피해 ≈ 1.5 (치명타 끔, 1.35~1.65); 연기 끝나고 3초 안에 적이 다시 `wind`(= 돌아옴); `poison` 연기면 안 적 `poisN > 0`.
- [ ] **Step 2:** 실패 확인. **Step 3:** 구현. **Step 4:** 통과. **Step 5:** 커밋 `새 부품: 연막`.

### Task 3: 작은 부품 — 밧줄 · 놓는 덫 · 분신 · 매

**Files:** Modify `js/game.js` (화살 맞음 처리 · `startMove`/마지막 타격 · `spawnSummon`/`updateSummon` · `hitEnemy`), `js/render.js` (분신: 주인공 그림 반투명 · 매: 지금 `hawk` 그림 재사용). Test `gacha.js` 구역 `yank` · `trapAt` · `clone` · `hawk`.

**Interfaces:**
- `m.yank = { wide? }`: 화살이 맞은 일반 적을 `p.x + face*60`으로 끌어와요(보스 제외). `wide: r`면 맞은 적 둘레 r 안 일반 적도.
- `m.trapAt = { off, n }`: 마지막 타격 순간 `placeTrap({x: p.x + face*off, y: p.y, trap: m.trap, m, mul})`를 n개(0.6초 · 60px 간격 앞으로). 음수 `off`면 뒤. 덫 데이터 `m.trap`에 `root`가 있으면 터질 때 `rootHit` 적용.
- `summon.kind === 'clone'` + `summon.mimic: k`: 분신은 날아가 치지 않고 주인공 뒤에 줄 서서 따라와요. 주인공의 `hitEnemy`(틱 아님 · `m.clone` 아님)마다 분신 하나당 0.08초 뒤 `{...m, clone:true}`로 `mul*k` 한 번 더. 분신 타격은 다시 따라 하지 않아요.
- `summon.boom = { rx, ry, dmg }`: 소환물이 칠 때마다 그 자리 `aoe`.

- [ ] **Step 1:** 시험: `yank` — 화살 맞은 고블린이 300px → 주인공 앞 100px 안; 보스는 안 움직임. `trapAt` — 기술 뒤 `G.traps.length === n`, 덫 위에 적을 두면 터지고 `root > 0`. `clone` — 분신 2개일 때 평타 1번 → 그 적이 맞은 횟수 정확히 3, 2초 뒤에도 3 (반복 없음). `hawk` — `boom`이면 매가 칠 때 `ring` 효과 생김.
- [ ] **Step 2:** 실패 확인. **Step 3:** 구현. **Step 4:** 통과. **Step 5:** 커밋 `새 부품: 밧줄 · 놓는 덫 · 분신 · 매`.

### Task 4 · 5 · 6: 새 스킬 12개 (캐릭터마다 한 Task)

**Files:** Modify `js/sprites.js` (moves), `js/render.js` (`skillIcon` 아이콘 12개), `tools/test/gacha.js` (`NEW`에 더하기: 표 아래 '비교'). 각 스킬은 `upTxt` 3 · 5와 `rowOr(id, 'n_xxx', 빌린 그림)`.

| Task | id | 이름 | 등급 | 부품 | 빌린 그림 | Lv3 / Lv5 | 비교 |
|---|---|---|---|---|---|---|---|
| 4 아렌 | `n_dive` | 낙하 찌르기 | 0 | `hop` + 착지 타격 `lift` | `jumpatk` · `stomp` | 더 멀리(`go`) / 착지 `boom` | s1 |
| 4 | `n_guard` | 반격 자세 | 1 | `parry` (+`inv`) | `s3` | `parryMp` / `parryBoom` | s1 |
| 4 | `n_lance` | 파공 찌르기 | 1 | 근접 `charge` + `go` + `pierceGuard` | `atk3` · `s1` | `charge.max` ↓ / `finWave` | s1 |
| 4 | `n_ward` | 검의 결계 | 2 | `zone` `follow` `look:'blades'` | `s4` | dur 6 / `pull` | s4 |
| 5 무진 | `n_trip` | 발 걸기 | 0 | `hits` + 낮은 `lift`(넘어뜨림) | `s2` | `range` 넓게 / `mark` | s5 |
| 5 | `n_smoke` | 연막 | 1 | `smoke` + `go` 뒤로 | `backstep` | dur ↑ / `smoke.poison` | (없음) |
| 5 | `n_btrap` | 칼날 덫 | 1 | `trapAt` + `trap.root` | `atk1` | n 2 / 덫 `rx` ↑ | s5 |
| 5 | `n_clone` | 그림자 분신 | 3 | `summon` `clone` `mimic` | (주인공 그림) | n 3 / `finale` | (없음) |
| 6 세린 | `n_venom` | 독 화살 | 0 | `shoot` + `poison` | `s5` | `poison.n` 2 / `poisonSpread` | s5 |
| 6 | `n_rope` | 밧줄 화살 | 1 | `shoot` + `yank` | `s3` | `yank.wide` / `lift` | s2 |
| 6 | `n_bomb` | 폭발 덫 | 1 | `go` 뒤로 + `trapAt` off 음수 | `s2` | n 2 / `trap.rx` ↑ + `lift` | s2 |
| 6 | `n_hawk` | 매 정령 | 3 | `summon` `hawk` n1 빠름 + `mark` | (`hawk` 그림) | n 2 / `boom` | s4 |

- "비교 (없음)" = 피해가 없거나 남의 피해를 키우는 기술. 밸런스 시험(`budget`)에서 빼고, 대신 Task 2 · 3 시험이 그 부품을 확인해요.
- 시험 `NEW` 모양: 지금 `[[id, base], ...]`. 칸에 끼우는 `modes`는 캐릭터마다 6개 중 두 개씩 차례로 끼워 모두 한 번씩 써요. `budget`은 base가 있는 것만.
- 덫 기술(`n_btrap` · `n_bomb`)의 `budget`은 덫 위에 적을 둬서 재요 (`cast`가 적을 `trapAt.off` 자리에 두도록).

각 Task 단계:
- [ ] **Step 1:** `gacha.js`의 `NEW`(그 캐릭터)에 4개 더하고, `RAR`에 등급 더하기.
- [ ] **Step 2:** `node tools/test/gacha.js skills,budget,modes` — Expected: `FAIL skill def n_...` (아직 없음).
- [ ] **Step 3:** 기술 4개 · 아이콘 4개 만들기, 수치는 `budget`이 .85~1.15(전설 · 무작위 1.3) 안에 들도록.
- [ ] **Step 4:** 같은 명령 두 번 — Expected: 두 번 다 `ERRORS []`.
- [ ] **Step 5:** 한 장으로 모은 그림(기술 쓰는 순간 4장)을 보고 어색하면 고치기.
- [ ] **Step 6:** 커밋 `새 스킬: <이름 4개>`.

### Task 7: 마무리

**Files:** `tools/test/bfuzz.js` (새 스킬 판: 캐릭터마다 6개를 두 판에 나눠 끼우고 쿨 0으로 마구 누르기), `README.md` (새 스킬 표 18개), `CLAUDE.md` (지금 상태 10-2).

- [ ] **Step 1:** bfuzz 고치기.
- [ ] **Step 2:** 모두 돌리기 — `load rmap tower forge slots shop gacha job lava phase airsk grab px1 bfuzz fuzzg` 각각 따로(한 번에 묶으면 시간 제한에 걸려요) — Expected 모두 `ERRORS []`/`ERR []`/`[]`/`ERRORS: 0`.
- [ ] **Step 3:** 문서.
- [ ] **Step 4:** 커밋 · 푸시 · 게시(바뀐 게임 파일: `js/config.js` · `js/game.js` · `js/render.js` · `js/sprites.js`) · zip.
