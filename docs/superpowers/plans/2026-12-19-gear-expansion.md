# 2장-2a 장비 확장 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 신화 등급(캐릭터마다 노는 방식을 바꾸는 힘 6개) · 장갑/허리띠 칸 · 세트 2개 · 전설 효과 8개 · 장비 Lv40 자리를 코드로만 넣어요.

**Architecture:** 규칙 표(등급 · 칸 · 옵션 · 세트 · 전설 · 신화 힘)는 `js/gear.js`에 모으고, 신화 힘 · 새 효과가 전투에 붙는 자리는 새 파일 `js/myth.js`(훅 함수들)에 둬요. `game.js`에는 훅 호출 한 줄씩만 넣어요. `gearStats`가 `s.myth`(켜진 힘 id) · `s.mythOff`(꺼진 신화 칸)를 돌려주고, 게임 중에는 `G.gs`로 한 번만 계산해요.

**Tech Stack:** 빌드 없는 HTML5 캔버스 · 전역 `<script>` · Playwright 시험 (`tools/test/*.js`, 마지막 줄 `ERRORS []`).

**Spec:** `docs/superpowers/specs/2026-12-19-gear-expansion-design.md`

## Global Constraints
- 저장 호환: 예전 5칸 `eq` · 가방 · `en` 그대로, `glove` · `belt`는 빈칸으로 시작. `cleanGear`는 `r` 0~5, `lv` 1~40.
- 신화: 색 `#ff4a5a`, 옵션 3개(위쪽 60% = good .4), 기본 능력 ×1.35, 가격 900, 접두사 ['신화의', '전설 너머의'], 가방 좋은 순서 맨 위(`R_SCORE[5] = 5`), 분해 정수 = 전설의 2배(`ESS_R[5] = 28`).
- 신화 힘은 칸 순서(wpn → head → body → feet → acc → glove → belt)의 첫 신화 하나만 켜져요. 숫자 능력은 모두 들어가요.
- 신화 드롭: 지옥 보스 1.5% · 지옥 정예 0.3% · 탑 보스 층(5층마다) 20층 이상 3%.
- `itemLv` · `boxLv` 상한 15 그대로. 가방 24 · 강화 규칙 · 상자 가격 그대로.
- 새 그림 없음 (장갑 · 허리띠 아이콘은 코드로 그림, 효과는 있는 부품 · 파티클 재사용).
- 다른 게임 이름 · 그림 금지. 사용자 보고는 한국어.
- 화면 글자 잘림 · 겹침 없음 (`polish` 시험 통과).

## Review Focus
1. 예전 저장(5칸, `r` 0~4, `lv` ≤15)을 불러오면 그대로 + 새 2칸 빈칸 — `gear2 save`에서 확인.
2. 신화 2개 착용: 첫 칸만 `s.myth`, 둘째는 `mythOff`에 — 장비 카드에 회색 "꺼짐" — `gear2 one`.
3. 다른 캐릭터의 신화 힘 id가 저장에 들어 있으면 정리 때 그 캐릭터 힘으로 — `gear2 save`.
4. 부서진(`brk`) 신화는 힘도 꺼짐 — `gear2 one`.
5. 대장간 10줄(7칸 + 축복 + 보호 2) · 장비 탭 7칸이 패널 안 — `polish town` + `gear2 ui`.

---

### Task 1: 규칙 표 넓히기 (gear.js)

**Files:** Modify `js/gear.js`, `js/save.js` (변경 없음 확인만), `js/render.js` (`gearIcon` 장갑 · 허리띠 코드 그림, 칸 `Math.min(2, tierOf(lv))`)

**Interfaces — Produces:**
- `GSLOTS = ['wpn','head','body','feet','acc','glove','belt']`; `GSLOT.glove = { name:'장갑', base:'critD', bv: lv => 4 + 1.6*lv }`, `GSLOT.belt = { name:'허리띠', base:'hp', bv: lv => 2 + .8*lv }`
- `GNAME[slot]` 5단계 (장갑 ['천 장갑','가죽 장갑','강철 장갑','용린 장갑','성좌 장갑'], 허리띠 ['끈 허리띠','가죽 허리띠','쇠 허리띠','용린 허리띠','성좌 허리띠'], 나머지도 5개로)
- `RARITY[5]` 신화, `R_SCORE[5]=5`, `ESS_R[5]=28`
- `GOPT[k].t` 5칸 (Ⅳ ≈ Ⅲ×1.4, Ⅴ ≈ Ⅲ×1.8, 반올림), `TIER_NAME` 5개, `tierOf(lv)`: 1~3→0 · 4~6→1 · 7~15→2 · 16~30→3 · 31~40→4
- `SETS.frost` (dg 'ice', st2 `{basic:10}`), `SETS.blaze` (dg 'lava', st2 `{skill:8}`)
- `UNIQ` +8: echo · quake · fleet · thrill · aegis · lucky · chill · surge (글은 설계 표 그대로)
- `MYTH = { aren:{m_wave..m_undying}, mujin:{...}, serin:{...} }` 각 `{ name, txt }`; `MYTH_ALL` (id → {ch,name,txt})
- `makeGear(lv, r, ch, s)`: r=5면 `g.m = pick(Object.keys(MYTH[ch]))`, 이름 `${접두사} ${기본이름}`
- `gearStats(sl)` → 기존 + `s.myth` (id 또는 ''), `s.mythOff` (꺼진 신화 칸 키 배열)
- `EN_BONUS.glove = { critD: 3 }`, `EN_BONUS.belt = { hp: 3 }`
- `cleanGear`: `r` 0~5, `lv` 1~40, r=5면 `g.m`을 `MYTH[ch]`에 있으면 유지, 없으면 그 캐릭터 힘 중 하나
- `mythRoll(e)` → 이 적이 신화를 떨굴 확률(0~1), `MYTH_DROP = { hellBoss:.015, hellElite:.003, towerBoss:.03, towerFrom:20 }`

- [ ] Step 1: `tools/test/gear2.js` 뼈대 + `save` · `slots` · `tier` · `mythic` 부분 작성 (아래 시험 목록)
- [ ] Step 2: 돌려서 실패 확인 `node tools/test/gear2.js save,slots,tier,mythic`
- [ ] Step 3: 위 Interfaces대로 gear.js · render.js 고치기
- [ ] Step 4: 다시 돌려 `ERRORS []`
- [ ] Step 5: 커밋

시험(`gear2.js`):
- `save`: `normSave({slots:[{cls:'aren', eq:{wpn:{s:'wpn',r:3,lv:9,b:5,o:[]}}, bag:[{s:'glove',r:5,lv:38,b:9,o:[],m:'m_split'}]}]})` → eq.wpn 남음, eq.glove/belt 없음, bag[0].lv 38 · r 5 · m ∈ MYTH.aren 키; 백업 왕복도 같음
- `slots`: `GSLOTS.length === 7`, 장갑 기본 `critD`, 허리띠 `hp`, `enSum`이 glove/belt 강화를 셈
- `tier`: `tierOf(15)===2 · tierOf(16)===3 · tierOf(31)===4`, `GOPT.atk.t.length===5`, 장비 Lv40 이름 단계 5번째
- `mythic`: `makeGear(10,5,'mujin')` → `m` ∈ MYTH.mujin, `RARITY[5].col==='#ff4a5a'`, b = round(bv×1.35), 옵션 3개

### Task 2: 신화 하나만 · 드롭 · 업적

**Files:** Modify `js/gear.js`, `js/game.js` (`dropLoot`, `pickGear`), `js/records.js` (`ACH` +1 `myth1` '신화의 주인', 정수 30, 칭호 '신화의 주인', `ACH_STATS` + 'myth')

**Interfaces — Consumes:** Task 1 `gearStats().myth/mythOff`, `mythRoll(e)` · **Produces:** `hasM(id)` = `GS().myth === id`, `recStat('myth')`가 신화 주울 때 불려요.

- [ ] Step 1: 시험 `one` (신화 2개 → 첫 칸만, 부서진 신화는 꺼짐), `drop` (MYTH_DROP 1로 두고 지옥 보스 `dropLoot` → 신화가 나옴, 보통 난이도는 0), `ach` (`recStat('myth'); achCheck()` → `SAVE.ach.myth1`, `ACH.length === 32`)
- [ ] Step 2: 실패 확인 → 구현 → `ERRORS []` → 커밋

### Task 3: 전투 훅 — 신화 힘 18 · 세트 2 · 전설 8 (`js/myth.js`)

**Files:** Create `js/myth.js` (index.html에서 game.js 다음), Modify `js/game.js` (훅 호출만), `js/render.js` (보호막 · 느려진 적 · 화상 표시 조금)

**Interfaces — Produces (game.js가 부르는 훅):**
- `mythStart(p, m, name)` — `startMove` 끝: 일섬 준비 · surge · 무진 춤 속도 · 아렌 검풍 세기
- `mythAct(p, m, i)` — 타격 칸이 처음 켜질 때(i) : m_wave(평타 3타째 검풍) · m_quake(stomp)
- `mythEnd(p, m)` — `endParts` 안: m_pull(스킬 끝, 8초)
- `mythHit(e, m, dir, mul, dmg, crit)` → 고친 dmg — `hitEnemy`에서 치명타 뒤: iaido · sniper · quake(전설) · blaze 화상 배수 · 
- `mythAfterHit(e, m, dir, mul, crit)` — `hitEnemy` 끝: blades 생기기 · 떠도는 검 찌르기 · venom · frost 파편 · blaze 화상 걸기 · echo · chill
- `mythDodge(p)` — `startDodge`: m_after · m_trapper · fleet은 newGame에서
- `mythJust(p)` — `justDodge`: m_riposte · m_smoke
- `mythLand(p)` — `onLand`: m_quake(공중 공격 착지)
- `mythKill(e)` — `kill`: m_plague · thrill
- `mythRoom(p)` — `enterRoom`: aegis 보호막
- `mythHurt(p, dmg)` → 막고 남은 dmg — `hurtPlayer`: aegis 보호막이 먼저 받기
- `mythAfterHurt(p)` — m_undying (한 판 1번, HP 0도 막음)
- `mythUpdate(dt)` — `step`: 쿨타임 · m_shadow(20초마다 분신 8초) · m_hawk(늘 매) · 늦은 잔상 · 적 화상/느림 시간
- `mythSpd(p, m)` → 동작 빠르기 배수 (`updateMove`의 `p.mt += dt * ...`): m_dance · thrill · m_gale 평타
- `mythArrows(p, m, pr)` — `shootArrow` 끝: m_split 옆 화살 2발(피해 40%) · m_gale 이동 중 +20%
- 적 느림: `eSpd(e)`에 `(e.slowT > 0 ? .55 : 1)`
- 숫자: 공격력 100% = `MY_U = 15` (평타 한 번 정도)

- [ ] Step 1: 시험 `powers` (캐릭터마다 6개 각 하나씩: 힘을 낀 칸 + `newGame` 수련장 대신 숲 → 함수를 직접 불러 효과 확인: 검풍 투사체 생김 · 끌어오기 · 반격 aoe로 적 체력 줄어듦 · 떠도는 검 3자루 최대 · 충격파 · 불굴 HP · 잔상 0.6초 뒤 피해 · 일섬 ×2.5 · 춤 속도 · 분신 · 독 · 연막 · 갈래 화살 3발 · 저격 배수 · 덫 · 독 퍼짐 · 매 · 바람 걸음), `sets` (frost 4번째 평타 파편 · 느림 / blaze 화상 · +15%), `uniq` (8개 각각)
- [ ] Step 2: 실패 확인 → 구현 → `ERRORS []` → 커밋

### Task 4: 화면 — 장비 탭 7칸 · 카드 · 대장간 10줄

**Files:** Modify `js/town.js`

**Interfaces:** `NEQ = GSLOTS.length` (장비 탭 칸 번호 0~6 착용, 7~30 가방 — `5` 하드코딩을 모두 `NEQ`로), `GL.eqS 54 · eqG 6`, 카드 줄 "✦ 힘: 설명"(`#ff4a5a`, 꺼지면 `#6f8580` + "(꺼짐 — 신화는 하나만)"), 비교 "✦ 얻음/잃음", 위 요약에 '✦이름'. `tpRow`: 대장간 줄 10개면 `{ h: 33, g: 2, a: 15, b: 29 }` + 이름 글꼴 15px.

- [ ] Step 1: 시험 `ui` (장비 탭 7칸 클릭 · 방향키 이동 · 가방 첫 칸 7 · 신화 카드 글자), `forge` (대장간 장갑 강화 줄 · 10줄 패널 안), `shots` 캡처
- [ ] Step 2: 구현 → `gear2` 전체 · `polish` · 회귀(shop · forge · tension · records · quest · bfuzz · gacha) 하나씩 → 커밋

### Task 5: 마무리
- [ ] CLAUDE.md 「지금 상태」에 12-2 줄 · README 장비 설명 · 다음 할 일 갱신
- [ ] `rm -f _fuzz.html` → 커밋 → 푸시(`git push origin dungeon-breaker`) → 아티팩트 게시(바뀐 게임 파일만)
