# 걷는 마을 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 마을을 거리 + 방 다섯 곳으로 걸어 다니고, 주민과 말한 뒤 지금 있는 창을 열어요.

**Architecture:** 지금 마을 메뉴는 `TOWN.open`일 때만 보이는 "창"이 돼요. 닫혀 있으면 `js/village.js`가 움직임과 그리기를 맡고, 주민 · 말은 `js/folk.js`에 데이터로 있어요. 대화창은 말하는 사람을 `FOLK` id로도 받아요.

**Tech Stack:** 캔버스 · 전역 스크립트 · Playwright 시험

**Spec:** docs/superpowers/specs/2026-12-22-village-design.md (글은 2026-12-22-story-book.md)

## Global Constraints
- 거리 길이 2600, 방은 960 한 화면, 문에서 주민까지 250px 이내, 가까움 70px, 어두워짐 0.25초
- 상점 · 강화 · 뽑기 코드는 그대로. `G`가 null이어도 걸을 수 있어야 해요
- 씨앗 저장(`db_test_seed`)은 "바로 메뉴"로 시작해서 예전 시험이 그대로 통과
- 저장은 `slot.vil = { 주민 id: 마지막으로 들은 때 }` 하나만 늘어요
- 말은 때 0~6만 (3장부터는 다음 묶음)

## Review Focus
- 대화를 끝낸 Enter를 계속 눌러도 열린 창에서 물건을 사지 않음 → Task 3
- 문이 어두워지는 동안 눌러도 두 번 들어가거나 갇히지 않음 → Task 2
- 이름 없는 · 이상한 `vil` 값, 예전 저장, 백업 코드 → Task 1
- 휴대폰에서 스틱을 민 채로 창이 열려도 창을 닫았을 때 저절로 걷지 않음 → Task 4
- 망치 · 뽑기 카드 · 재련 중 X가 창을 닫지 않음 → Task 3

### Task 1: 주민 데이터 · 저장
Files: Create `js/folk.js` (records.js 다음, save.js 앞) · Modify `js/save.js`, `index.html` · Test `tools/test/village.js` (`data,save`)
Produces: `FOLK[id] = { n, col, tab, say: [[때 0줄…] × 7], hi: [인사…] }` (id: duchil · bangul · hanseol · euncho · bau · kong), `FOLK_IDS`, `folkStage(sl)` 0~6, `folkNew(sl, id)`, `folkHeard(sl, id)`, `folkLines(sl, id)`, `cleanVil(o)`
- [x] 시험: 여섯 명 × 7때 글이 있고, 클리어에 따라 때가 0~6, 들으면 `folkNew`가 false, 이상한 `vil`은 `{}`
- [x] 만들기 → 통과

### Task 2: 걷기 · 문 · 방
Files: Create `js/village.js` (town.js 다음) · Modify `town.js`(`goTown` 끝 `villageStart()`), `select.js`(`VT.want`), `main.js`
Produces: `VT = { at, x, y, face, … }`, `VIL`(장소별 `things`), `villageStart()`, `villageInput(dt)`, `villageClick(x, y)`, `drawVillage(t)`, `drawVillageUI(t)`, `villageMood(stage)`
- [x] 시험 `walk,door,click`: 양 끝 멈춤 · 달리기 · 다섯 문 드나들기 · 눌러서 걸어가기
- [x] 만들기 → 통과

### Task 3: 말 걸기 · 창 · 빠른 메뉴
Files: Modify `story.js`(말하는 사람 · 건너뛰기 버튼), `town.js` · `quest.js` · `records.js`(X · Esc = `townBack()`), `audio.js`(M), `opt.js`(`OPT.walk`)
Produces: `openTown(tab)`, `closeTown()`, `townBack()`, `TSKIP`
- [x] 시험 `talk,win,quick,opt,mash`
- [x] 만들기 → 통과

### Task 4: 휴대폰 · 새 캐릭터 · 캡처
Files: Modify `touch.js`, `index.html`(CSS)
- [x] 시험 `touch,newbie,fuzz,shots`: 터치만으로 새 캐릭터 → 대장간 → 닫기 → 던전
- [x] 캡처를 눈으로 확인

### Task 5: 예전 시험 · 그림 요청서 · 문서 · 올리기
- [x] 마을을 쓰는 예전 시험을 하나씩 돌려 모두 통과
- [x] `tools/art/req_village.py` → 25장 요청서 PDF + `--check`
- [x] CLAUDE.md 12-9, 게임 페이지 업데이트
