# 캐릭터 고르기 화면 꾸미기 (⑩) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 캐릭터 고르기 화면의 칸을 꾸미고(테두리 · 문양 · 배지 · 리본 · 떠오름), 고를 때 승리 포즈, 칸 아래 기록판을 넣고 틀린 설명 줄을 고친다.

**Architecture:** 모두 `js/select.js` 안의 캔버스 그리기. 데이터는 지금 저장(`slot` 필드)만 읽고 새로 저장하는 값은 없다. 시험할 수 있게 계산은 순수 함수(`selRecord` · `selHeroFrame` · `scardRect`)로 빼고, 그리기는 그 결과를 쓴다.

**Tech Stack:** 일반 `<script>` 전역 JS, Canvas 2D, Playwright 시험(`node tools/test/selui.js [parts]`).

**Spec:** `docs/superpowers/specs/2026-12-19-slot-screen-design.md`

## Global Constraints
- 코드로만 그린다 — 새 그림 파일 없음, 저장 형식(`SAVE` · `slot` 필드) 안 바꿈.
- 칸 자리 · 크기 `SCARD`(w 136 · h 244 · y 118 · gap 12)와 칸 클릭 판정(`selectClick`의 `scardX` · `SCARD`)은 그대로.
- 저작권: 문양은 일반 무기 모양(곧은 검 · 휜 칼과 칼집 · 활과 화살)만, 다른 게임 이름 · 그림 없음.
- 글은 한국어. 글자는 칸 · 기록판 안에 들어가야 한다(`fitText`).
- 시험은 `_fuzz.html`을 만들고 쓴다. 커밋 전에 `rm -f _fuzz.html`. 시험은 한 명령에 하나씩.
- 저장소는 `/home/user/corn-tech`(브랜치 `dungeon-breaker`), 시험 경로를 위해 `ln -sfn /home/user/corn-tech /home/user/dungeon-breaker`.

## Review Focus
1. 8글자 한글 이름(`'가나다라마바사아'`) — 칸 이름 줄이 칸 안에 들어가야 함 → Task 2 `fit`.
2. 아주 긴 무기 이름(부서진 +15 세트 장비) — 기록판 칩이 판 밖으로 안 나감 → Task 1 `fit`.
3. 잠깐 뜨는 알림(`selSay`, 예: 캐릭터를 지웠어요)이 기록판과 겹침 → Task 1 `fit`.
4. 칸이 떠오르고 커져도 클릭 자리는 그대로 → Task 2 `click`.
5. 전직한 칸의 승리 포즈 길이는 갈래 줄(`bow_victory`) 길이로 → Task 3 `pose`.

---

### Task 1: 기록판 · 틀린 설명 줄 고치기

**Files:**
- Modify: `js/select.js` (`drawList` 아래 설명 두 줄 → 기록판, `drawTitle` 알림 y)
- Create: `tools/test/selui.js` (parts `rec,fit`; 뒤 Task가 parts를 더함)

**Interfaces:**
- Produces:
  - `const SBOARD = { x: W / 2 - 380, y: 368, w: 760, h: 72 }`
  - `selRecord(s) -> { name: string, color: string, desc: string, chips: Array<{ k: string, v: string, c: string }> }`
    - 전직: `name` = 갈래 `name`, `color` = 갈래 `color`, `desc` = `` `${jb.tag} — ${jb.desc}` ``. 전직 전: `name` = `CHARS[cls].job`, `color` = `CHARS[cls].color`, `desc` = `CHARS[cls].desc`.
    - `chips` 4개, 이 순서·이 `k`:
      - `'무기'`: `s.eq.wpn ? gnm(s.eq.wpn) : '맨손'`, 색 = 부서짐 `'#ff7a5a'` / 장비 `RARITY[it.r].col` / 맨손 `'#9fb3aa'`
      - `'도전의 탑'`: `s.tower ? '최고 N층' : '아직'`, 색 `'#c89cff'`
      - `'클리어'`: 모든 `DUNGEONS` × `DIFFS`의 `s.dg[d][f].c` 합 + `'번'`, 색 `'#9fe0b0'`
      - `'가장 깊이'`: 클리어가 있는 마지막 `DUNGEONS` 던전 이름 + 그 던전에서 클리어한 가장 높은 `DIFFS` 이름(`'용암 심연 지옥'`), 색 = 그 난이도 `col`; 없으면 `'아직 없음'`, `'#9fb3aa'`
  - `drawBoard(s)`: 판(둥근 사각, 갈래 색 얇은 테두리) · 1줄(이름은 갈래 색, 뒤에 desc) · 2줄(칩 4개, `k` 작은 회색 + `v` 칩 색). 빈 칸이면 지금 문구 `'빈 칸이에요 — Enter를 누르면 새 캐릭터를 만들어요'`. 모든 글은 `fitText`로 판 안.
  - 목록 화면 알림(`SEL.msg`) 기준선 y 448 → **457** (판 아래 · 버튼 462 위).

- [ ] **Step 1: 실패하는 시험 쓰기** — `tools/test/selui.js`, floor.js 시험 틀(`_fuzz.html`, `PARTS`, `fail`, 마지막 `console.log('ERRORS', errs)`)을 따른다. 씨앗 저장 뒤 칸을 이렇게 꾸민다(모든 part가 같이 씀):
  ```js
  // slot0: 아렌 풍검사 Lv34, 8글자 이름, 전설 무기 +15, 탑 27층, 용암 지옥 3번 + 숲 보통 5번
  // slot1: 무진 전직 전, 장비 없음, 기록 없음 / slot2: 세린 명궁, 부서진 세트 무기 +12
  s0 = SAVE.slots[0]; Object.assign(s0, { lv: 34, job: 'wind', name: '가나다라마바사아', tower: 27, gold: 812400 });
  s0.eq.wpn = makeGear(30, 3, 'aren', 'wpn'); s0.eq.wpn.en = 15; s0.dg.lava.x.c = 3; s0.dg.forest.n.c = 5;
  s1 = SAVE.slots[1]; s1.job = ''; s1.eq = {}; s1.tower = 0;  // dg는 씨앗 그대로(모두 0)
  s2 = SAVE.slots[2]; Object.assign(s2, { lv: 26, job: 'bow' }); s2.eq.wpn = makeGear(30, 4, 'serin', 'wpn'); s2.eq.wpn.en = 12; s2.eq.wpn.brk = true;
  ```
  part `rec`:
  ```js
  r0 = selRecord(s0): r0.name === '풍검사' && r0.color === '#7fd8ff' && r0.desc.includes('검기 중거리') && r0.desc.includes('검기를 날려 멀리서 베는 검사')
  r0.chips.map(c => c.k).join() === '무기,도전의 탑,클리어,가장 깊이'
  r0.chips[0].v === gnm(s0.eq.wpn) && r0.chips[0].c === RARITY[3].col
  r0.chips[1].v === '최고 27층' && r0.chips[2].v === '8번' && r0.chips[3].v === '용암 심연 지옥' && r0.chips[3].c === DIFFS[2].col
  r1 = selRecord(s1): r1.name === CHARS.mujin.job && r1.desc === CHARS.mujin.desc && chips v = ['맨손', '아직', '0번', '아직 없음']
  r2 = selRecord(s2): r2.chips[0].v.startsWith('부서진') && r2.chips[0].c === '#ff7a5a'
  // 그린 글에 예전 줄이 없음: sel = 0, 글 기록(아래 logTexts) 중 '갑옷 +' 를 담은 글 없음
  ```
  글 기록 도우미(시험 안, `fit` · `rec` 같이 씀) — `ctx.fillText`를 잠깐 감싸 `drawTitle(t)` 한 번에 그린 글의 `{s, l, r, y}`(textAlign 반영, `measureText` 폭)를 모은다.
  part `fit`: sel = 0 · 1 · 2 · 3(빈 칸)마다 글 기록 → `y`가 `SBOARD.y..SBOARD.y+SBOARD.h` 안인 글은 모두 `l >= SBOARD.x + 4 && r <= SBOARD.x + SBOARD.w - 4`. `selSay('알림 시험 문구')` 뒤 그 글의 `y - 17 >= SBOARD.y + SBOARD.h` 이고 `y <= 462`.

- [ ] **Step 2: 실패 확인** — Run: `node tools/test/selui.js rec,fit` · Expected: 마지막 줄 `ERRORS [...]`에 `selRecord is not defined`(또는 `SBOARD is not defined`).

- [ ] **Step 3: `SBOARD` · `selRecord(s)` · `drawBoard(s)` 만들고 `drawList`의 y 394 · 416 두 줄(빈 칸은 y 400 한 줄)을 `drawBoard(SAVE.slots[sel])`로 바꾼다. `bestDungeon`은 `selRecord`가 대신하니 지운다(다른 곳에서 안 쓰는지 `grep -n bestDungeon js/*.js`로 확인). `drawTitle`의 목록 알림 y를 457로.

- [ ] **Step 4: 통과 확인** — Run: `node tools/test/selui.js rec,fit` · Expected: 마지막 줄 `ERRORS []`.

- [ ] **Step 5: 커밋**
  ```bash
  rm -f _fuzz.html && git add -- js/select.js tools/test/selui.js && git commit -qm "⑩ 고르기 화면 기록판 · 틀린 설명 줄 고침" -- js/select.js tools/test/selui.js
  ```

### Task 2: 칸 꾸미기 (테두리 · 문양 · 배지 · 리본 · 떠오름 · 빈 칸 · 만들기 화면)

**Files:**
- Modify: `js/select.js` (`drawList` 칸 부분, `drawCreate` 칸 바탕, `drawTitle` `panel`)
- Modify: `tools/test/selui.js` (parts `lift,click,emblem`, `fit`에 칸 · 만들기 칸 검사 더함)

**Interfaces:**
- Consumes: Task 1 `drawBoard` · `SBOARD`.
- Produces:
  - `SEL.lift: number[]`(길이 `SLOT_MAX`, 0..1) · `SEL.lt: number`(지난 그리기 시각) — `drawList(t)`가 매 그리기마다 고른 칸은 `+dt/.15`, 나머지는 `-dt/.15`로 0..1에 맞춘다(`dt = min(.1, t - SEL.lt)`).
  - `scardRect(i) -> { x, y, w, h }`: `k` = `SEL.lift[i]`를 부드럽게(ease-out); `{ x: scardX(i) - 4k, y: SCARD.y - 10k, w: SCARD.w + 8k, h: SCARD.h + 8k }`.
  - `cardFrame(x, y, w, h, col, on, t, dashed = false)`: 위→아래 그러데이션(갈래 색 옅게, `on`이면 더 밝게), 테두리(`on` 3px 갈래 색 + 숨쉬듯 바깥 빛 `shadowBlur`, 아니면 1.5px 흐린 흰색), `dashed`면 점선 테두리. 칸 · 만들기 칸 · 빈 칸이 같이 쓴다.
  - `EMBLEM: { aren: string[], mujin: string[], serin: string[] }` — 같은 길이 문자열 줄(도트 그림, `.`=빈칸, 다른 글자=색), 2px 도트로 약 18px. 검사 곧은 검 · 도객 휜 칼과 칼집 · 궁수 활과 화살.
  - `drawEmblem(cls, x, y, col)`: `EMBLEM[cls]`를 (x, y) 왼쪽 위에서 그린다.
- 칸 안 배치(칸 사각 `R = scardRect(i)` 기준): 왼쪽 위 문양(R.x+8, R.y+8) · 오른쪽 위 `Lv34` 배지 · 캐릭터 발밑 y+158(그림자에 갈래 색 빛) · 이름 y+190(`fitText`, 18px → 최소 12px, 폭 R.w-12) · 갈래 이름 리본 y+212(갈래 색 띠 위 진한 글) · 골드 y+233.
- 안 고른 칸 캐릭터 투명도 .6 → .8. 빈 칸: `cardFrame(..., '#ffb05a', on, t, true)` + 숨쉬듯 `+` + '새 캐릭터'.
- `drawTitle`: `panel(.58)` → `panel(.45)`.
- `drawCreate`: 직업 칸 바탕을 `cardFrame(x, y, CCARD.w, CCARD.h, c.color, on, t)`로, 왼쪽 위에 `drawEmblem(id, ...)`. 나머지 그대로.

- [ ] **Step 1: 실패하는 시험 더하기** — part `lift`: `sel = 1` 뒤 400ms 기다려 `scardRect(1)`이 `{x: scardX(1)-4, y: SCARD.y-10, w: SCARD.w+8, h: SCARD.h+8}`(±0.5), `scardRect(0)`은 `{x: scardX(0), y: SCARD.y, w: SCARD.w, h: SCARD.h}`(±0.5). part `click`: `sel = 0` 뒤 `selectClick(scardX(3) + SCARD.w / 2, SCARD.y + 20)` → `sel === 3`, 400ms 뒤 `selectClick(scardX(4) + 2, SCARD.y + SCARD.h - 2)` → `sel === 4`. part `emblem`: `ORDER.every(id => Array.isArray(EMBLEM[id]) && EMBLEM[id].length >= 7 && EMBLEM[id].every(r => r.length === EMBLEM[id][0].length))`. part `fit` 더함: sel = 0..3마다 칸 i의 글(`y`가 `R.y..R.y+R.h`, 가운데 x가 `R.x..R.x+R.w`)은 `l >= R.x + 2 && r <= R.x + R.w - 2` (`R = scardRect(i)`, slot0 8글자 이름 포함). `openCreate()` 뒤 같은 검사를 `ccardX(i), CCARD`로, 끝나면 `closeCreate()`.

- [ ] **Step 2: 실패 확인** — Run: `node tools/test/selui.js lift,click,emblem,fit` · Expected: `ERRORS`에 `scardRect is not defined` · `EMBLEM is not defined`, 그리고 8글자 이름 넘침 FAIL.

- [ ] **Step 3: `SEL.lift` · `SEL.lt` · `scardRect` · `cardFrame` · `EMBLEM` · `drawEmblem` 만들고 `drawList` 칸 · `drawCreate` 칸 · `panel(.45)`를 위 배치대로 바꾼다.** `goSelect()`에서 `SEL.lift`를 0으로 채운다.

- [ ] **Step 4: 통과 확인** — Run: `node tools/test/selui.js rec,fit,lift,click,emblem` · Expected: `ERRORS []`. 캡처 한 장(`pg.screenshot`)을 보고 문양 · 리본 · 빛 세기를 맞춘다.

- [ ] **Step 5: 커밋**
  ```bash
  rm -f _fuzz.html && git add -- js/select.js tools/test/selui.js && git commit -qm "⑩ 고르기 화면 칸 꾸미기: 테두리 빛 · 직업 문양 · 레벨 배지 · 갈래 리본 · 떠오름" -- js/select.js tools/test/selui.js
  ```

### Task 3: 고를 때 승리 포즈

**Files:**
- Modify: `js/select.js` (`drawHeroIdle` 나눔, `drawList` 캐릭터 그리기, `goSelect`)
- Modify: `tools/test/selui.js` (part `pose`)

**Interfaces:**
- Consumes: Task 2 `scardRect`.
- Produces:
  - `SEL.poseI: number`(포즈를 시작한 칸, 처음 · `goSelect` 때 -1) · `SEL.poseT: number`(시작 시각 t). `drawList(t)`가 `sel !== SEL.poseI`이면 `SEL.poseI = sel; SEL.poseT = t`.
  - `selHeroFrame(i, t) -> [row: string, fi: number] | null` — **그 칸 모습으로 바꾼 줄 이름**(전직이면 `bow_victory` · `wind_idle` 같은 갈래 줄)과 그 줄의 칸 번호. 줄 이름은 `jobRowFor(cls, job, [기본줄, 0])[0]`로 정하고, 칸 번호는 그 줄 길이로 센다. 빈 칸이면 `null`. `i !== sel`이면 `[idle 줄, 0]`. 고른 칸: `vn` = victory 줄 길이, `e = t - SEL.poseT`; `e < vn / 8`이면 `[victory 줄, floor(e * 8)]`, 아니면 `[idle 줄, floor((e - vn / 8) * 8) % idle 줄 길이]`.
  - `drawHeroAt(id, f, cx, by, s, alpha)`: `SHEETS[id][f[0]][f[1]]`을 그대로 그린다(갈래 바꾸기는 이미 됨). `drawHeroIdle`(만들기 화면용)은 `['idle', fi]`를 만들어 `drawHeroAt`을 부른다.
- 칸 캐릭터는 칸 사각(`scardRect(i)`) 안으로 잘라 그린다(`ctx.save(); clip; ... restore()`).

- [ ] **Step 1: 실패하는 시험 더하기** — part `pose`:
  ```js
  // 처음 들어옴: goSelect() 뒤 150ms → SEL.poseI === sel
  // sel = 2 (세린 명궁) 뒤 150ms → SEL.poseI === 2
  selHeroFrame(2, SEL.poseT + .01)[0] === 'bow_victory'
  vn = SHEETS.serin.bow_victory.length; selHeroFrame(2, SEL.poseT + vn / 8 + .05)[0] === 'bow_idle'
  selHeroFrame(2, SEL.poseT + (vn - .5) / 8)[1] === vn - 1
  selHeroFrame(0, SEL.poseT + .01) 는 ['wind_idle', 0]   // 안 고른 풍검사 칸
  // 빈 칸: sel = 4 뒤 150ms → selHeroFrame(4, SEL.poseT + .01) === null, 오류 없음
  ```
- [ ] **Step 2: 실패 확인** — Run: `node tools/test/selui.js pose` · Expected: `selHeroFrame is not defined`.
- [ ] **Step 3: `SEL.poseI` · `SEL.poseT` · `selHeroFrame` · `drawHeroAt` 만들고, `drawList`가 칸마다 `drawHeroAt(s.cls, selHeroFrame(i, t), ...)`를 칸 사각 안으로 잘라 그리게 바꾼다.**
- [ ] **Step 4: 통과 확인** — Run: `node tools/test/selui.js` · Expected: `ERRORS []`.
- [ ] **Step 5: 커밋**
  ```bash
  rm -f _fuzz.html && git add -- js/select.js tools/test/selui.js && git commit -qm "⑩ 고르기 화면: 칸을 고르면 승리 포즈 한 번" -- js/select.js tools/test/selui.js
  ```

### Task 4: 캡처 · 회귀 · 문서 · 올리기

**Files:**
- Modify: `tools/test/selui.js` (part `shots`)
- Modify: `CLAUDE.md` (11-5 줄 · 시험 목록 `selui`), `README.md`(고르기 화면 설명이 있으면 한 줄)

- [ ] **Step 1: part `shots`** — sel 0(풍검사, 포즈 중간) · sel 4(빈 칸) · 만들기 화면을 `/tmp/db-test/selui/list.png` · `empty.png` · `create.png`로 찍는다. Run: `node tools/test/selui.js` · Expected: `ERRORS []`, 그림 3장. 세 장을 한 장으로 모아 보고 겹침 · 넘침 · 빛 세기를 확인한다.
- [ ] **Step 2: 회귀** — 하나씩: `node tools/test/slots.js` · `node tools/test/polish.js` · `node tools/test/tutbk.js` · Expected: 각각 마지막 줄 `ERRORS []`.
- [ ] **Step 3: 문서** — CLAUDE.md "지금 상태"에 `11-5: ⑩ 고르기 화면 꾸미기` 한 줄(설계 경로, `selRecord` · `scardRect` · `cardFrame` · `EMBLEM` · `selHeroFrame` · `SBOARD`, 시험 `selui`), 시험 목록에 `selui` 줄, "다음 할 일"을 `⑪ 업적 · 도감 · 짧은 이야기, 그다음 온라인 파티`로.
- [ ] **Step 4: 커밋 · 올리기**
  ```bash
  rm -f _fuzz.html && F="CLAUDE.md README.md tools/test/selui.js" && git add -- $F && git commit -qm "⑩ 고르기 화면 꾸미기: 캡처 시험 · 문서" -- $F && git -c push.negotiate=true push -q origin dungeon-breaker
  ```
  게임 아티팩트(slug `93588397-3e69-40ab-b2bb-816ea8bf37c2`): `get_artifact`로 버전 확인 → `publish_files`로 `js/select.js`만 올린다.
