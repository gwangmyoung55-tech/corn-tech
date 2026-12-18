# 첫 던전 조작 안내 · 저장 백업 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 처음 던전에서 5단계 조작 안내를 한 번 보여 주고, 저장 전체를 글자 코드로 내보내고 가져오게 해요.

**Architecture:** 안내는 새 파일 `js/tut.js`(상태 `G.tut`, 저장 깃발 `SAVE.tut`)가 맡고 game.js의 `newGame` · `step` · `think`에 세 군데만 걸어요. 백업은 새 파일 `js/backup.js`와 index.html의 HTML 덮개 창 `#bk`, 설정 메뉴 줄 세 개(`exp` · `imp` · `tut`)로 만들어요. 저장 정리는 `loadSave`에서 떼어 낸 `normSave`를 불러오기 · 가져오기가 같이 써요.

**Tech Stack:** 빌드 없는 전역 `<script>` JS, Canvas 2D, `CompressionStream('deflate-raw')`, Playwright 시험.

**Spec:** `docs/superpowers/specs/2026-12-18-tutorial-backup-design.md`

## Global Constraints
- 사용자에게 보이는 글은 쉬운 한국어.
- 안내는 저장 전체에 한 번(`SAVE.tut`), 일반 던전에서만(체험 · 시험 · 탑 아님).
- 단계: ① 이동(→→ 달리기) ② Z 공격 ③ X 점프 ④ Space 백스텝 ⑤ A·S·D·F 스킬 아무거나 → 끝 줄 "적을 모두 쓰러뜨리면 문이 열려요 · P 키 전체 표" 3초.
- Enter로 건너뛰기. 끝내거나 건너뛰면 `SAVE.tut = 1`.
- 안내 중 적은 덤비지 않고 제자리, 적 도움말(`tipQ`)은 내보내지 않음.
- 시험 씨앗(`db_test_seed`) 저장은 `tut = 1`로 시작.
- 코드: `DB2-` + base64url(deflate-raw(JSON)), 없으면 `DB1-` + base64url(UTF-8 JSON). 읽을 땐 둘 다.
- 가져오기는 캐릭터 0명 · 모양 틀림이면 거절하고 저장은 그대로. `SAVE.tut`는 지금 값을 지켜요.
- 커밋 전 `rm -f _fuzz.html`. 커밋 끝 줄: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` · `Claude-Session: https://claude.ai/code/session_01KBo1tesCzavUXjkWQDeH6k`.

## Review Focus
1. 안내 중에 일시정지(P) → Enter로 마을에 가면: 안내는 끝나지 않은 채로 남아 다음 던전에서 다시 나와야 해요 (`SAVE.tut` 그대로 0). → Task 2 시험 `tut quit`.
2. 안내 중 적에게 맞지 않아야 해요 (적이 공격을 시작하지 않음, 3초 동안 `p.hp` 그대로). → Task 2 시험 `tut wait`.
3. 덮개 창 글자 칸에 Z · X · 방향키 · Space를 쳐도 게임 키(`pressed`)가 눌리지 않고, 글자가 칸에 들어가야 해요. → Task 3 시험 `bk keys`.
4. 아주 긴 저장(캐릭터 6명 · 가방 가득)도 코드로 돌아와야 해요. → Task 3 시험 `bk big`.
5. 게임 도중(던전 안)에 가져오기를 해도 그 판의 골드가 새 저장에 섞이지 않아야 해요. → Task 3 시험 `bk midrun`.

---

### Task 1: 저장 바탕 — `normSave` · `SAVE.tut`

**Files:**
- Modify: `js/save.js` (`loadSave` 나누기)
- Test: `tools/test/tutbk.js` (새 파일, 부분 `save`)

**Interfaces:**
- Produces: `normSave(o) -> { v: 2, slots: Slot[], cur: number, tut: 0|1 } | null` — `o`가 객체가 아니거나 `o.slots`가 배열이 아니면 `null`. 칸 정리는 지금 `loadSave`와 똑같이(`CHARS[x.cls]` 거르기 · `SLOT_MAX` 자르기 · `cleanSlot` · `cur` 맞추기). `tut`는 `o.tut ? 1 : 0`.
- Produces: `SAVE.tut` (0|1), `writeSave`가 그대로 저장.

- [ ] **Step 1: 시험 뼈대 + `save` 부분 쓰기** — polish.js처럼 `_fuzz.html`, `--allow-file-access-from-files`, 부분 인자(`save,tut,bk`). 단언:
  - `normSave(null) === null`, `normSave({}) === null`, `normSave({ slots: 3 }) === null`
  - `normSave({ slots: [{ cls: 'nobody' }] }).slots.length === 0`
  - 씨앗 저장(시험 시작 상태): `SAVE.tut === 1`
  - `SAVE.tut = 0; writeSave(); loadSave(); SAVE.tut === 0` 그리고 `SAVE.tut = 1; writeSave(); loadSave(); SAVE.tut === 1`
- [ ] **Step 2: 돌려서 실패 확인** — `node tools/test/tutbk.js save` → `normSave is not defined`.
- [ ] **Step 3: `normSave` 만들고 `loadSave`가 쓰게, 씨앗이면 `SAVE.tut = 1`.**
- [ ] **Step 4: 통과 확인** — `ERRORS []`. 그리고 `node tools/test/slots.js` → `ERRORS []`.
- [ ] **Step 5: 커밋** "저장 정리 normSave · 조작 안내 깃발 SAVE.tut".

### Task 2: 조작 안내 — `js/tut.js`

**Files:**
- Create: `js/tut.js` (render.js 다음, awk.js 앞에 불러요)
- Modify: `index.html` (script), `js/game.js` (`newGame` 끝에 `tutStart()`, `step`에서 `tutUpdate(dt)` · 안내 중 `tipQ` 멈춤, `think`의 허수아비 줄에 `G.tut` 더하기), `js/main.js` (`drawHUD(t)` 다음 `drawTut(t)`), `js/opt.js` (줄 `tut`)
- Test: `tools/test/tutbk.js` 부분 `tut`

**Interfaces:**
- Consumes: `SAVE.tut`, `writeSave()` (Task 1).
- Produces: `TUT_STEPS: { k: string, tk: string, t: string, on?: string[] }[]` (5개, ①은 `on` 없음 = 움직인 거리 90px 이상), `tutStart()`, `tutUpdate(dt)`, `tutDone()`(= `G.tut = null; SAVE.tut = 1; writeSave()`), `drawTut(t)`, `touchUI() -> boolean` (`#touch`에 `show` 클래스).
- `G.tut = { i, t, ok, dist, px, py, fin }` — `i` 지금 단계, `ok` ✔ 보여 주는 남은 시간(.45초, 끝나면 다음 단계), `fin` 끝 줄 남은 시간(3초, 끝나면 `tutDone()`).
- 단계 입력은 `pressed`(`atk` · `jump` · `dodge` · `A`~`F`)로 봐요. 건너뛰기는 `pressed.has('start')` → `tutDone()`.

- [ ] **Step 1: `tut` 부분 시험 쓰기.** 단언 (시험마다 `SAVE.tut = 0` 뒤 `useSlot(0); TOWN.dg = 0; TOWN.diff = 0; newGame()`):
  - `tut start`: `G.tut && G.tut.i === 0`; 체험(`newGame(JOB_DG.dojo)`) · 탑(`startTower(1)`)은 `G.tut == null`; `SAVE.tut = 1`이면 `G.tut == null`.
  - `tut wait`: 첫 방 적을 플레이어 30px 앞으로 옮기고 3초 `step(1/60)` → `G.p.hp` 그대로, 적이 `wind/act` 상태로 간 적 없음.
  - `tut steps`: `G.p.x += 100` 뒤 1초 step → `i === 1`; `pressed.add('atk')` 한 프레임 → .6초 뒤 `i === 2`; jump → 3; dodge → 4; `S` → 끝 줄(`fin > 0`); 3.2초 뒤 `G.tut == null` · `SAVE.tut === 1` · localStorage JSON의 `tut === 1`. 다시 `newGame()` → `G.tut == null`.
  - `tut order`: 1단계에서 `pressed.add('atk')`만 하면 `i === 0` 그대로.
  - `tut skip`: `pressed.add('start')` 한 프레임 → `G.tut == null`, `SAVE.tut === 1`.
  - `tut quit`: 안내 중 `goTown()` → `SAVE.tut === 0`, 다음 `newGame()`에 `G.tut`.
  - `tut tip`: 안내 중 2초 step → `G.tipT <= 0`(적 도움말 안 뜸); 안내가 끝난 뒤 2초 → 도움말이 뜸(`G.tipT > 0`, 처음 보는 적이 있을 때).
  - `tut draw`: `__cap(() => drawTut(1))`에 `'Z'`와 `'공격'`이 있고; `#touch`에 `show`를 붙이면 `'공격 버튼'`이 있고 `'Z'`는 없어요.
  - `tut opt`: `OPT_ROWS`에 `k === 'tut'`, `optChange(그 줄, 1)` 뒤 `SAVE.tut === 0`.
- [ ] **Step 2: 실패 확인** — `G.tut` 없음.
- [ ] **Step 3: `js/tut.js` 만들기 · 걸기.** 상자는 화면 위 가운데(y 62 근처, 폭은 글에 맞춤): 왼쪽 `i+1 / 5`, 키 상자(`drawKeys`와 같은 모양), 설명, 지난 단계는 작게 "✔ 이동"; 오른쪽 작게 "Enter 건너뛰기"(터치면 빼요). 끝 줄은 같은 자리 한 줄(터치면 "일시정지 버튼 → 키 표" 대신 "‖ 버튼으로 멈춰요"). 터치 글: ① "왼쪽 스틱" ② "공격 버튼" ③ "점프 버튼" ④ "회피 버튼" ⑤ "스킬 버튼".
- [ ] **Step 4: 통과 확인** — `node tools/test/tutbk.js save,tut` → `ERRORS []`; `node tools/test/polish.js` · `rmap` · `tower` → `ERRORS []`.
- [ ] **Step 5: 커밋** "첫 던전 조작 안내 (tut.js)".

### Task 3: 저장 백업 — `js/backup.js` · 덮개 창

**Files:**
- Create: `js/backup.js` (opt.js 다음)
- Modify: `index.html` (덮개 창 `#bk` 마크업 · CSS, script), `js/opt.js` (줄 `exp` · `imp`, 줄 높이 줄이기), `js/audio.js` (`keydown`: TEXTAREA면 Esc만 `bkClose()`로 넘기고 나머지는 그냥 통과)
- Test: `tools/test/tutbk.js` 부분 `bk`

**Interfaces:**
- Consumes: `normSave` (Task 1), `SAVE`, `writeSave`, `goSelect`.
- Produces: `bkEncode(save) -> Promise<string>`, `bkDecode(code: string) -> Promise<NormSave | null>` (앞뒤 공백 · 줄바꿈 무시, `DB1-`/`DB2-` 둘 다, 실패면 `null`, 캐릭터 0명도 `null`), `bkOpen(mode: 'exp' | 'imp')`, `bkClose()`, `bkApply(ns)` (`G = null; paused = false; SAVE = { ...ns, tut: SAVE.tut }; writeSave(); OPT_OPEN = false; bkClose(); goSelect();`).
- 덮개 창 요소 id: `#bk`(감싸개, `.on`일 때 보임), `#bkTitle`, `#bkText`(textarea), `#bkMsg`, `#bkGo`(내보내기: "복사" / 가져오기: "확인" → 검사 통과 뒤 "바꾸기"), `#bkX`("닫기").
- 설정 줄: `{ n: '저장 내보내기', k: 'exp', d: '캐릭터 칸을 모두 글자 코드로 — 복사해 두세요' }`, `{ n: '저장 가져오기', k: 'imp', d: '코드를 붙여 넣어 캐릭터를 되살려요 (지금 저장을 바꿔요)' }`, `{ n: '조작 안내 다시 보기', k: 'tut', d: '다음 던전에서 조작 안내를 다시 보여 줘요' }` — 닫기 앞. 8줄이 화면(540) 안에 들어가게 `OP.top` · `OP.rowH`를 줄이고 줄 안 글자 위치도 맞춰요.

- [ ] **Step 1: `bk` 부분 시험 쓰기.** 단언:
  - `bk round`: 씨앗 저장에 골드 · 레벨 · 장비를 바꾼 뒤 `code = await bkEncode(SAVE)` → `/^DB[12]-[A-Za-z0-9_-]+$/`; `ns = await bkDecode('  ' + code + '\n')` → `JSON.stringify(ns.slots) === JSON.stringify(SAVE.slots)`.
  - `bk bad`: `''`, `'hello'`, `'DB2-!!!'`, `'DB2-' + 'A'.repeat(40)`, 캐릭터 0명 코드 → 모두 `null`.
  - `bk big`: 캐릭터 6명 · 칸마다 가방 24개(`makeGear`) → 왕복 같음, 코드 길이 출력.
  - `bk ui exp`: `bkOpen('exp')` 뒤 0.3초 → `#bk.on`, `#bkText.value`가 코드로 시작.
  - `bk ui imp`: 저장을 다른 캐릭터 2명짜리로 바꿔 둔 코드를 만들고, `bkOpen('imp')` → `#bkText`에 붙여 넣기 → `#bkGo` 클릭 → `#bkMsg`에 "2명" · `#bkGo` 글이 "바꾸기" → 클릭 → `scene === 'title'`, `SAVE.slots.length === 2`, `#bk`가 닫힘, `SAVE.tut`는 그 전 값.
  - `bk ui bad`: `#bkText`에 `'엉터리'` → 확인 → `#bkMsg`에 "못 읽" 포함, `SAVE` 그대로.
  - `bk keys`: `#bkText`에 포커스 → `page.keyboard.type('zx ')` · ArrowLeft → `pressed.size === 0` · `keys.size === 0`, 칸 글에 `zx` 포함. Escape → `#bk` 닫힘.
  - `bk midrun`: `newGame()` · `G.gold = 99999` 상태에서 가져오기 적용 → 새 저장 칸들의 골드가 코드 속 값 그대로.
  - `bk opt`: `OPT_ROWS` 8줄, `optRowY(8) + 30 <= 540`; `optChange(exp 줄, 1)` → `#bk.on`.
- [ ] **Step 2: 실패 확인** — `bkEncode is not defined`.
- [ ] **Step 3: 만들기.** base64url은 `btoa`/`atob`를 쓰고 `+/=`를 `-_`(끝 `=`는 지움)로 바꿔요. `CompressionStream`은 `new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()`. 복사는 `navigator.clipboard.writeText`를 해 보고 안 되면 `#bkText.select()` 뒤 `#bkMsg`에 "글자를 골라 두었어요 — Ctrl+C(휴대폰은 길게 눌러 복사)". 덮개 창은 `#box` 안 절대 위치, 글꼴 Galmuri11, 주황 테두리(설정 창과 같은 색).
- [ ] **Step 4: 통과 확인** — `node tools/test/tutbk.js` → `ERRORS []`; `node tools/test/slots.js` · `polish.js` · `load.js` → `ERRORS []`.
- [ ] **Step 5: 커밋** "저장 백업: 내보내기 · 가져오기 코드 (backup.js)".

### Task 4: 마무리

- [ ] **Step 1:** README에 "조작 안내 · 저장 백업" 한 절, CLAUDE.md에 11-2 줄 · 시험 `tutbk` 줄.
- [ ] **Step 2:** `node tools/test/bfuzz.js` · `job.js` · `tension.js` · `gacha.js` → `ERRORS []` (하나씩).
- [ ] **Step 3:** 커밋 · 푸시, 아티팩트에 바뀐 게임 파일(`index.html` · `js/tut.js` · `js/backup.js` · `js/save.js` · `js/game.js` · `js/main.js` · `js/opt.js` · `js/audio.js`) 업데이트.
