# 업적 · 도감 · 짧은 이야기 (⑪) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 업적 30개(알림 · 보상 · 칭호), 몬스터 도감 25종(별 보상), 캐릭터별 던전 이야기 · 엔딩 · 다시 보기를 마을 '기록' 탭과 함께 넣는다.

**Architecture:** 규칙 · 데이터는 `js/records.js`(save.js보다 먼저 불러요: 업적 id로 저장을 거르려고), 이야기 글 · 대화창 · 엔딩은 `js/story.js`(render.js 다음). 저장 모양 정리는 save.js `normRec`. 게임 쪽은 몇 군데에서 한 줄씩 부른다(`recKill` · `recFinish` · `recStat` · `achCheck` · `storyEnter` · `storyBoss`). 대화창(`TALK`)이 떠 있으면 main.js가 게임 걸음을 멈춘다.

**Tech Stack:** 일반 `<script>` 전역 JS, Canvas 2D, Playwright 시험(`node tools/test/records.js [parts]`).

**Spec:** `docs/superpowers/specs/2026-12-19-records-story-design.md` — 업적 표 · 도감 설명 · 이야기 글은 **스펙 글을 그대로 옮겨요.**

## Global Constraints
- 새 그림 없음: 얼굴 `IMGS['cut_<캐릭터>[_<갈래>]']`, 몬스터 `ESHEETS[t]` + `IMGS`(적 그림).
- 저작권: 이야기 · 이름 · 업적 이름은 이 게임만의 것(스펙 그대로).
- 저장 키 `db_save_v2` 그대로. 새 값: `SAVE.book · bstar · ach · stats`, `slot.title · sto`. 예전 저장 · 백업 코드가 깨지지 않아야 함.
- 이야기 창이 떠 있으면 게임(적 · 시간 · 조작 안내)이 멈추고, P · O(설정) 키는 안 먹어요.
- 시험은 `_fuzz.html`을 만들고 쓴다. 커밋 전에 `rm -f _fuzz.html`. 시험은 한 명령에 하나씩. 저장소 `/home/user/corn-tech`(브랜치 `dungeon-breaker`), `ln -sfn /home/user/corn-tech /home/user/dungeon-breaker`.

## Review Focus
1. 업적 보상이 두 번 들어오는 경우(같은 판에 `achCheck`가 여러 번, 저장 · 다시 불러오기 뒤) — 한 번만 → Task 1 `ach`.
2. 첫 던전에서 이야기 + 조작 안내가 겹침 — 이야기 끝난 뒤 안내 → Task 4 `enter`.
3. 이야기 중 적이 때리거나 시간이 흐름 — 그대로 멈춤 → Task 4 `enter`.
4. 8글자 칸 이름 · 긴 업적 조건 · 긴 설명이 대화창 · 줄 · 도감 칸 밖으로 → Task 2 · 3 · 4 `fit`.
5. 백업 코드 왕복 · 예전 저장에서 새 값이 사라지거나 틀린 값이 남음 → Task 1 `save`.

---

### Task 1: 저장 · 세기 · 업적 규칙 · 알림

**Files:**
- Create: `js/records.js` (index.html에서 `js/gear.js` 바로 다음)
- Modify: `js/save.js` (`normRec`, `normSave` · 예전 저장 · 씨앗 · `cleanSlot`), `js/game.js` (`kill` · `finish` · `towerClear` · `tryAwk`), `js/gear.js` (`enTry`), `js/gacha.js` (`drawSkills`), `js/town.js` (`goTown` 끝 `achCheck()`), `js/main.js` (모든 장면 위에 `drawAchToast(t)`), `index.html`
- Create: `tools/test/records.js` (parts `save,count,ach,toast`; 뒤 Task가 parts를 더함. 틀은 `tools/test/selui.js`처럼 `part()`로 감싸 마지막 줄 `ERRORS [...]`)

**Interfaces:**
- Produces (records.js):
  - `BOOK = [{ d: 'forest', t: ['gob','sling','boar','shield','boss'] }, { d: 'mine', t: ['miner','bomber','golem','rockking'] }, { d: 'fort', t: ['knight','archer','mage','darkknight'] }, { d: 'ice', t: ['frostgob','icethrower','wolf','yeti','icemage','icelord'] }, { d: 'lava', t: ['flamegob','magmabomber','hound','firemage','magmagolem','flamelord'] }]`, `BOOK_IDS`(25개 평평하게), `BOOK_TXT = { 적id: 스펙 설명 }`.
  - `ACH: Array<{ id, cat: '던전'|'전투'|'성장'|'대장간'|'탑'|'수집', n, d, r: { gold?: number, ess?: number }, title?: string, star?: true, ok: () => boolean, prog?: () => [cur, max] }>` — 스펙 표 30줄 그대로(순서도). "모두 어려움"은 어려움 이상(h · x) 클리어를 쳐요. 강화는 지금 칸 `eq` + `bag`의 부서지지 않은 장비 중 최고 `en`.
  - `ACH_STATS = ['elites','great','draws','awk','combo','nohit','sss']`.
  - `recKill(e)`: `dummy` · `examiner`면 아무것도 안 함. `SAVE.book[e.t]++`, 정예면 `stats.elites++`, 도감 별 확인(`bookStars`) → 새 별 보상 + 알림, `achCheck()`.
  - `bookStars(t) -> 0..3`: 보스(`ETYPES[t].boss`)는 1 · 10 · 50, 나머지 10 · 50 · 200. 별 보상 ★1 500 G · ★2 2,000 G · ★3 정수 10, `SAVE.bstar[t]`로 한 번만.
  - `recFinish(r)`: `stats.combo = max(combo, r.mc)`, `r.h === 0`이면 `nohit++`, `r.rank === 'SSS'`면 `sss++`, `achCheck()`.
  - `recStat(k, n = 1)`: `SAVE.stats[k] += n`, `achCheck()`.
  - `achCheck() -> string[]`: `slot()`이 없으면 `[]`. 못 깬 업적 중 `ok()`가 참인 것마다 `SAVE.ach[id] = 1`, 보상을 `slot().gold` · `slot().ess`에, `ACH_Q`에 알림, 깬 게 있으면 `writeSave()`. 새로 깬 id 배열.
  - `ACH_Q: Array<{ txt: string, sub: string, t: number }>` · `drawAchToast(t)`: 맨 앞 알림을 3초(위 가운데 y ≈ 132, 폭 ≈ 420), 들어오고 나갈 때 흐리게, 끝나면 다음. 글 `업적 달성! <이름>` / `<보상 글>[ · 칭호 「…」]`, 도감 별은 `도감 ★N <몬스터>` / `<보상 글>`. 소리 `sfx('coin')`.
- Produces (save.js):
  - `normRec(o) -> { book, bstar, ach, stats }`: book · bstar는 `BOOK_IDS`에 있는 키만 정수(book ≥ 0, bstar 0..3), ach는 `ACH`에 있는 id만 `1`, stats는 `ACH_STATS` 키 모두 정수 ≥ 0(없으면 0). `normSave`는 `Object.assign(n, normRec(o))`, 예전 저장 옮기기 · 빈 저장도 `normRec({})`.
  - `cleanSlot`: `c.title` = 문자열(`ACH`에 있고 title 있는 id만, 아니면 `''`), `c.sto` = `STORY_KEYS`에 있는 문자열만 남긴 배열(중복 없음). `STORY_KEYS = ['forest_in','forest_boss','mine_in','mine_boss','fort_in','fort_boss','ice_in','ice_boss','lava_in','lava_boss','ending']`는 records.js에 둬요(save.js보다 먼저 있어야 해서).
  - 씨앗(`db_test_seed`) 칸은 `sto = [...STORY_KEYS]`.
- 부르는 곳: `kill(e)` 끝 `recKill(e)`; `finish()`에서 `rec.c++` · 랭크 기록 뒤 `recFinish(G.result)`; `towerClear()` 끝 `achCheck()`; `tryAwk()` 성공 줄 `recStat('awk')`; `enTry` 결과가 great면 `recStat('great')`, 아니어도 끝에 `achCheck()`; `drawSkills(n)`에서 `recStat('draws', n)`; `goTown()` 끝 `achCheck()`.

- [ ] **Step 1: 실패하는 시험** — `tools/test/records.js`(씨앗 저장, 화면 한 번 클릭).
  ```js
  // save
  n = normSave({ slots: [{ cls: 'aren', name: 'A', title: 'zzz', sto: ['forest_in', 'nope', 'forest_in'] }], book: { gob: 3, nope: 5, sling: -2 }, bstar: { gob: 9 }, ach: { dg_forest: 1, zzz: 1 }, stats: { elites: 'x', combo: 41 } })
  n.book → { gob: 3 } (sling 없음 또는 0) · n.bstar.gob === 3 · Object.keys(n.ach).join() === 'dg_forest' · n.stats.elites === 0 && n.stats.combo === 41 · ACH_STATS.every(k => k in n.stats)
  n.slots[0].title === '' · n.slots[0].sto.join() === 'forest_in'
  // 백업 왕복: SAVE.book.gob = 7; SAVE.ach.lv10 = 1 → bkDecode(await bkEncode(SAVE)) 의 book.gob === 7 && ach.lv10 === 1
  // 씨앗 칸: SAVE.slots.every(s => s.sto.length === 11)
  // count: TOWN.dg = 0; TOWN.diff = 0; newGame(); e = makeEnemy('gob', 300, 300) → kill(e, 1) → SAVE.book.gob 1 늘어남; makeEnemy('dummy', ...) kill → SAVE.book.dummy undefined
  //        정예: makeElite(e2, ['swift']) 뒤 kill → stats.elites 1 늘어남
  // ach: 새 저장 상태에서 slot().lv = 10; g0 = slot().gold; achCheck() → 'lv10' 포함, gold === g0 + 1000; achCheck() 다시 → [] · gold 그대로
  //      writeSave(); loadSave(); achCheck() → [] (다시 안 줌)
  //      SAVE.book: BOOK_IDS 13개에 1씩 → achCheck() 에 'book13' · slot().gold +3000
  //      별: SAVE.book.gob = 9; SAVE.bstar.gob = 0; kill 고블린 하나 → SAVE.bstar.gob === 1 · gold +500
  // toast: achCheck 뒤 ACH_Q.length > 0, drawAchToast(performance.now()/1000) 오류 없음, ACH_Q[0].txt.startsWith('업적 달성!')
  ```
- [ ] **Step 2: 실패 확인** — Run: `node tools/test/records.js save,count,ach,toast` · Expected: `ERRORS`에 `normRec`/`ACH is not defined` 류.
- [ ] **Step 3: 구현** — records.js(위 Interfaces), save.js 정리, 부르는 곳 7군데, main.js `drawAchToast(t)`(OPT 창 그리기 바로 앞, 모든 장면), index.html.
- [ ] **Step 4: 통과 확인** — Run: `node tools/test/records.js save,count,ach,toast` · Expected: `ERRORS []`. 회귀 한 번: `node tools/test/tutbk.js save` → `ERRORS []`.
- [ ] **Step 5: 커밋** — `rm -f _fuzz.html && git add -- index.html js/records.js js/save.js js/game.js js/gear.js js/gacha.js js/town.js js/main.js tools/test/records.js && git commit -m "⑪ 업적 · 도감 규칙 · 저장 · 알림" -- <같은 파일들>`

### Task 2: 기록 탭 틀 · 업적 목록 · 칭호

**Files:**
- Modify: `js/town.js` (`TABS`에 `['기록', '#c8a8ff']`, `REC_TAB = 6`, GEAR_TAB을 따로 다루는 곳 7군데(입력 141 · `tpRow` 151 · 클릭 158 · 배경 170 · 간판 325 · 판 높이 335 · 그리기 343)에 REC_TAB도 같이, `townItems()`는 REC_TAB이면 `[]`, 이름 위 칭호), `js/records.js` (기록 탭 UI), `js/select.js` (`selRecord`에 칭호 · 금테)
- Modify: `tools/test/records.js` (parts `tab,title,fitach`), `tools/test/selui.js`(기록판 첫 줄이 칭호로 시작할 수 있게 — 지금 시험은 칭호 없는 칸이라 그대로 통과해야 함)

**Interfaces:**
- Consumes: Task 1 `ACH` · `SAVE.ach` · `slot().title`.
- Produces (records.js):
  - `REC = { sub: 0 /*0 업적 · 1 도감 · 2 이야기*/, ai: 0, as: 0 /*업적 고른 줄 · 맨 위 줄*/, bi: 0 /*도감 칸*/, si: 0 /*이야기 줄*/ }`
  - `recInput()`: A · S · D → `REC.sub` 0 · 1 · 2. 업적: ↑↓ `REC.ai`(한 화면 9줄, `REC.as`가 따라감), ←→ `setTab(±1)`, Enter · Z → `titleToggle(id)`(칭호 있는 깬 업적만), X · Esc · C → `goSelect()`. 도감 · 이야기 입력은 Task 3 · 4가 같은 함수에 더함.
  - `recClick(lx, ly) -> boolean`: 작은 탭 3개 · 업적 줄 클릭(고르기, 고른 줄 다시 누르면 Enter와 같음).
  - `drawRecTab(t)`: 작은 탭 `[업적 A] [도감 S] [이야기 D]`(x 20, y 128, 높이 28) · 내용 y 164..528, x 20..940. 업적: 제목 "업적 N / 30", 줄 높이 40, 줄마다 ✔ 또는 자물쇠 · 이름(굵게) · 조건 · 보상 · 칭호(「…」, ★면 금색) · `prog`가 있으면 "cur / max". 단 칭호는 "달고 있음" 표시. 아래 도움말 한 줄 "↑↓ 고르기 · Enter 칭호 달기/떼기 · A 업적 · S 도감 · D 이야기".
  - `titleToggle(id) -> boolean`: 깬 업적이고 `title`이 있으면 `slot().title`을 그 id로(이미 그거면 `''`), `writeSave()`, `townSay(...)`.
  - `titleOf(sl) -> { n: string, star: boolean } | null`.
- Produces (select.js): `selRecord(s)`에 `title: string`(없으면 `''`) · `star: boolean`. `drawBoard`는 1줄 앞에 「칭호」(금색 `#ffd24a`). `drawSlotCard`: `star`면 테두리 색을 갈래 색 대신 `#ffd24a`, 안 고른 칸도 1.5px 금테.
- town.js 이름 위 칭호: `drawTown` 왼쪽 위, 이름(26, 46) 위 y 18에 12px 금색 「칭호」.

- [ ] **Step 1: 실패하는 시험** — part `tab`: `goTown(); setTab(REC_TAB)` → `TABS[REC_TAB][0] === '기록'`, `townItems().length === 0`, 그리기 한 번 오류 없음; `pressed`에 `'S'` 넣고 `townInput(.016)` → `REC.sub === 1`, `'A'` → 0; ↓ 두 번 → `REC.ai === 2`. part `title`: `SAVE.ach.cb_60 = 1; REC.ai = ACH.findIndex(a => a.id === 'cb_60')` 뒤 Enter(`pressed.add('start')` + `townInput`) → `slot().title === 'cb_60'`, 다시 → `''`; 안 깬 칭호(`df_hell`)는 안 달림; `titleOf` · `selRecord(slot()).title === '연타의 달인'`; `SAVE.ach.df_hell = 1`, 달기 → `selRecord(slot()).star === true`. part `fitach`: 업적 탭 그린 글(`ctx.fillText` 감싸기, selui.js `logTexts`와 같은 방법)이 모두 x 20..940 안, 줄 글이 줄 높이 안에서 겹치지 않음(같은 줄 글끼리 l..r 겹침 없음).
- [ ] **Step 2: 실패 확인** — Run: `node tools/test/records.js tab,title,fitach` · Expected: `REC_TAB is not defined` 류.
- [ ] **Step 3: 구현** (위 Interfaces).
- [ ] **Step 4: 통과 확인** — Run: `node tools/test/records.js` · Expected: `ERRORS []`. Run: `node tools/test/selui.js` · Expected: `ERRORS []`.
- [ ] **Step 5: 커밋** — `rm -f _fuzz.html && git add -- js/town.js js/records.js js/select.js tools/test/records.js tools/test/selui.js && git commit -m "⑪ 기록 탭 · 업적 목록 · 칭호" -- <같은 파일들>`

### Task 3: 도감 화면

**Files:**
- Modify: `js/records.js` (도감 입력 · 클릭 · 그리기, `ETIPS`), `js/game.js` (함수 안 `const TIPS = {...}`를 records.js 맨 위 `ETIPS`로 옮기고 그 자리에서 `ETIPS`를 써요)
- Modify: `tools/test/records.js` (parts `book,fitbook`)

**Interfaces:**
- Consumes: Task 1 `BOOK` · `BOOK_IDS` · `BOOK_TXT` · `bookStars`, Task 2 `REC` · `recInput` · `recClick` · `drawRecTab`.
- Produces:
  - `ETIPS = { 적id: 처음 만날 때 도움말 }`(game.js에서 옮김, 글 그대로).
  - 도감 격자: 왼쪽 x 20, y 172, 칸 64×64(간격 4), 줄 = `BOOK` 던전 순서, 줄 머리에 던전 이름 작은 글. `REC.bi` = `BOOK_IDS` 번호. ↑↓는 위아래 줄의 가장 가까운 칸, ←→는 같은 줄 안에서(줄 끝에서 ←→는 `setTab(±1)`).
  - 칸: 쓰러뜨렸으면 `ESHEETS[t].idle[0]` 그림(칸에 맞춰 줄임), 아니면 같은 그림을 검은 그림자(`ctx.filter = 'brightness(0)'` 또는 `source-atop` 검정)로. 별 3칸 작은 점.
  - 자세히(x 490..940): 큰 그림 · 이름(못 본 몬스터 "???") · 사는 곳(던전 이름) · "쓰러뜨림 N" · 별 · `BOOK_TXT[t]` · `ETIPS[t]`가 있으면 "공략: …". 못 본 몬스터는 설명 · 공략 없이 "아직 만나지 못했어요".
  - 제목 "도감 N / 25".

- [ ] **Step 1: 실패하는 시험** — part `book`: `SAVE.book = { gob: 12 }; REC.sub = 1; REC.bi = 0` → 그린 글에 '고블린' · '쓰러뜨림 12' · `BOOK_TXT.gob` 포함, '도감 1 / 25'; `REC.bi = BOOK_IDS.indexOf('flamelord')` → 글에 '???' 있고 `BOOK_TXT.flamelord` 없음; 키: `REC.bi = 0`에서 ↓ → `BOOK_IDS[REC.bi]`가 광산 줄(`'miner'`), → → `'bomber'`; `typeof ETIPS.boar === 'string'`. part `fitbook`: 도감 탭 글이 모두 x 20..940 안, 자세히 글은 x 490..940 안(8글자 이상 긴 설명 포함 — 설명은 줄바꿈 또는 `fitText`).
- [ ] **Step 2: 실패 확인** — Run: `node tools/test/records.js book,fitbook` · Expected: FAIL(도감 글 없음 · `ETIPS is not defined`).
- [ ] **Step 3: 구현** (위 Interfaces).
- [ ] **Step 4: 통과 확인** — Run: `node tools/test/records.js` · Expected: `ERRORS []`. Run: `node tools/test/lava.js` · Expected: `ERRORS []` (TIPS 옮긴 뒤 도움말 회귀).
- [ ] **Step 5: 커밋** — `rm -f _fuzz.html && git add -- js/records.js js/game.js tools/test/records.js && git commit -m "⑪ 몬스터 도감" -- <같은 파일들>`

### Task 4: 이야기 · 대화창 · 엔딩 · 다시 보기

**Files:**
- Create: `js/story.js` (index.html에서 `js/render.js` 다음, `js/floor.js` 앞)
- Modify: `js/game.js` (`newGame` 끝 `tutStart()` → `if (!storyEnter(tutStart)) tutStart();`, `finish()` 끝에 `storyBoss()`), `js/town.js` (`goTown` 맨 앞 엔딩 갈래), `js/main.js` (입력 · 그리기 · 클릭 갈래), `js/music.js` (`sceneSong`: `ending` → `'select'`), `js/records.js` (이야기 작은 탭)
- Modify: `tools/test/records.js` (parts `talk,enter,boss,ending,replay,fittalk`)

**Interfaces:**
- Consumes: Task 1 `STORY_KEYS` · `slot().sto`, Task 2 `REC` · `recInput` · `drawRecTab`.
- Produces (story.js):
  - `STORY = { aren: { forest_in: [[w, txt], ...], ..., ending: [...] }, mujin: {...}, serin: {...} }`, `w`는 `'n'`(해설) 또는 `'h'`(주인공). `STORY_PRO = [['n', '땅속 깊은 곳에서 …']]`(forest_in 앞에 붙임). 글은 스펙 그대로, 해설 속 캐릭터 이름은 `{n}`.
  - `storyLines(sl, key) -> Array<{ who: 'n'|'h', text: string }>`: `{n}`을 `sl.name`으로 바꾼 줄들(forest_in이면 머리말 포함). 없는 키면 `[]`.
  - `TALK: null | { lines, i, c, onDone, sl }` · `talkStart(lines, onDone)` · `talkInput(dt)`: `c += 30 * dt`; `atk` · `start` · `dodge`: 글이 덜 나왔으면 다 보이게, 다 나왔으면 다음 줄(끝이면 `TALK = null` 뒤 `onDone && onDone()`); `pause`(Esc · P): 바로 끝. `talkClick()` = 다음. `drawTalk(t)`: 상자 x 40..920, y 372..522, 주인공 줄이면 왼쪽에 얼굴(`IMGS['cut_' + cls + (job ? '_' + job : '')]`, 없거나 안 읽혔으면 `cut_<cls>`) 위쪽을 잘라 약 120×120, 이름(칸 이름) · 글(15px, 상자 폭에 맞춰 줄바꿈, 최대 3줄) · 다 나오면 ▼ 깜빡. 해설 줄은 얼굴 없이 가운데 흐린 글.
  - `storyEnter(next) -> boolean`: `G` · 일반 던전(`!DUNGEON.special && !G.tower`)이고 `<던전>_in`을 안 봤으면 `sto`에 넣고 `talkStart(storyLines(...), next)` → `true`, 아니면 `false`.
  - `storyBoss()`: 일반 던전에서 `<던전>_boss`를 안 봤으면 `sto`에 넣고 `talkStart`. 던전이 `lava`이고 `ending`을 안 봤으면 `G.ending = true`.
  - `ENDING: null | { t, lines, sl, replay }` · `startEnding(replay)`: `scene = 'ending'`, `ending`을 `sto`에 넣음(`writeSave()`). `endingInput(dt)` · `endingClick()`: Enter · Z · 클릭 → 줄이 다 안 나왔으면 다음 줄을 바로, 다 나왔으면 끝 → `ENDING = null`, `replay`면 `scene = 'town'`, 아니면 `goTown()`. `drawEnding(t)`: 검은 화면, 줄마다 약 2.4초에 하나씩 흐리게 나타남, 다 나오면 승리 포즈(`jobRowFor(cls, job, ['victory', fi])`, 배율 4) · "— 끝 —" · "고마워요! 모험은 계속돼요: 지옥 난이도 · 도전의 탑" · "Enter".
- town.js `goTown()` 맨 앞: `if (G && G.ending) { G.ending = false; startEnding(false); return; }`.
- main.js: 입력 — 설정 창 다음에 `else if (TALK) { talkInput(dt); pressed.clear(); acc = 0; }`, 설정 키는 `!TALK`일 때만, `scene === 'ending'`이면 `endingInput(dt)`; 그리기 — `scene === 'ending'`이면 `drawEnding(t)`, 게임 장면 `drawEnd`는 `!TALK`일 때만, 마지막에 `if (TALK) drawTalk(t)`(알림 · 설정 창보다 앞); 클릭 — 설정 다음 `TALK`면 `talkClick()`, `ending`이면 `endingClick()`.
- records.js 이야기 작은 탭: `STORY_KEYS` 순서 목록(줄 30px), 본 장면은 "고블린 숲 — 들어가며" · "고블린 숲 — 보스를 쓰러뜨리고" · … · "엔딩", 못 본 장면 "???" 흐리게. ↑↓ `REC.si`, Enter → 본 장면이면 `ending`은 `startEnding(true)`, 나머지는 `talkStart(storyLines(slot(), key))`.

- [ ] **Step 1: 실패하는 시험**
  ```js
  // talk: talkStart([{who:'h',text:'가나다'},{who:'n',text:'라마'}], () => window.__done = 1) → TALK.i 0; 'start' 누름(pressed.add + talkInput(.016)) → 글 다 보임(c >= 3); 또 → i 1; 'pause' → TALK === null && __done === 1
  // enter: 칸 sto = []; SAVE.tut = 0; TOWN.dg = 0; TOWN.diff = 0; newGame() → TALK 있음 · TALK.lines[0].text가 STORY_PRO 첫 줄 · slot().sto.includes('forest_in') · G.tut 없음(조작 안내 아직)
  //        1초 기다려도 G.playT 그대로, 적 x 그대로 · 'pause'로 끝 → 다음 그리기 뒤 G.tut 있음(안내 시작)
  //        newGame() 다시 → TALK === null
  // boss: sto에서 'forest_boss' 빼고 finish() → TALK 있고 slot().sto.includes('forest_boss') · TALK 동안 G.endT 그대로(클리어 화면 안 넘어감)
  // ending: TOWN.dg = 4(lava); newGame(); TALK=null로 닫고 sto에서 'lava_boss','ending' 빼고 finish() → TALK 닫기 → G.ending === true → goTown() → scene === 'ending' · sto.includes('ending')
  //         Enter 여러 번(endingInput) → scene === 'town' && G === null
  // replay: setTab(REC_TAB); REC.sub = 2; REC.si = STORY_KEYS.indexOf('forest_in'); Enter → TALK 있고 TALK.lines.length === storyLines(slot(),'forest_in').length; 닫고 REC.si = 'ending' 줄 → Enter → scene === 'ending' → 끝내면 scene === 'town'
  //         못 본 장면(sto에서 'ice_in' 빼고) Enter → TALK === null
  // fittalk: 칸 이름 '가나다라마바사아', 가장 긴 줄로 talkStart 뒤 글 다 보이게 → drawTalk 글이 모두 x 40..920, y 372..522 안 · 이야기 탭 글 x 20..940 안
  ```
- [ ] **Step 2: 실패 확인** — Run: `node tools/test/records.js talk,enter,boss,ending,replay,fittalk` · Expected: `talkStart is not defined` 류.
- [ ] **Step 3: 구현** (위 Interfaces, 글은 스펙 그대로).
- [ ] **Step 4: 통과 확인** — Run: `node tools/test/records.js` · Expected: `ERRORS []`. Run: `node tools/test/tutbk.js` · Expected: `ERRORS []`.
- [ ] **Step 5: 커밋** — `rm -f _fuzz.html && git add -- index.html js/story.js js/game.js js/town.js js/main.js js/music.js js/records.js tools/test/records.js && git commit -m "⑪ 이야기 · 대화창 · 엔딩 · 다시 보기" -- <같은 파일들>`

### Task 5: 캡처 · 회귀 · 문서 · 올리기

**Files:**
- Modify: `tools/test/records.js` (part `shots`), `CLAUDE.md`, `README.md`

- [ ] **Step 1: part `shots`** — 업적 탭 · 도감 탭(몇 종 잡은 상태) · 이야기 탭 · 대화창(던전 첫 입장) · 엔딩(마지막 화면) · 고르기 화면(★ 칭호 금테)을 `/tmp/db-test/records/`에 `ach.png` · `book.png` · `story.png` · `talk.png` · `ending.png` · `select.png`. Run: `node tools/test/records.js` · Expected: `ERRORS []`, 그림 6장. 한 장으로 모아 보고 겹침 · 넘침을 확인한다.
- [ ] **Step 2: 회귀** — 하나씩: `slots` · `selui` · `tutbk` · `polish` · `tower` · `forge` · `node tools/test/gacha.js skills,budget` · `bfuzz` · Expected: 각각 마지막 줄 `ERRORS []` / `ERR []`(gacha는 FAIL 없는지 확인).
- [ ] **Step 3: 문서** — CLAUDE.md "지금 상태"에 `11-6: ⑪ 업적 · 도감 · 이야기` 줄(설계 경로, records.js · story.js 주요 이름, 씨앗 sto, 시험 `records`), 시험 목록 `records` 줄, 구조 표에 `js/records.js` · `js/story.js`, "다음 할 일"을 온라인 파티로. README: 기록 탭 · 업적 · 도감 · 이야기 설명 몇 줄, 파일 표.
- [ ] **Step 4: 커밋 · 올리기** — `rm -f _fuzz.html`, 문서 · 시험 커밋, `git -c push.negotiate=true push -q origin dungeon-breaker`. 게임 아티팩트(slug `93588397-3e69-40ab-b2bb-816ea8bf37c2`): `get_artifact` → `list_files` → `publish_files`로 바뀐 게임 파일(index.html · js/records.js · js/story.js · js/save.js · js/game.js · js/gear.js · js/gacha.js · js/town.js · js/main.js · js/music.js · js/select.js)만.
