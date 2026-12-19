# 의뢰판 · 오늘의 던전 · 1장 끝 · 레벨 40 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 마을 「의뢰」 탭(오늘의 의뢰 3개 + 도장 + 오늘의 던전, 이야기 진행), 지금 엔딩을 "1장 끝"으로, 최고 레벨 40.

**Architecture:** 새 파일 `js/quest.js`(records.js 다음, save.js 앞)에 의뢰 규칙 · 저장 정리 · 오늘의 던전 · 탭 그리기를 모아요. 세는 곳은 모두 `qEvent(kind, o)` 한 곳으로 들어와요. 지도 씨앗은 `withSeed`가 genRooms 동안만 `Math.random`을 바꿔요.

**Tech Stack:** 일반 `<script>` 전역 JS, 캔버스, Playwright 시험(`tools/test/quest.js`).

**Spec:** `docs/superpowers/specs/2026-12-19-quest-board-design.md`

## Global Constraints
- 한국어 글, 다른 게임 이름 · 그림 없음.
- 새 그림 없음.
- 커밋 전 `rm -f _fuzz.html`, 시험은 하나씩, 마지막 줄 `ERRORS []`.
- 적이 쫓는 주인공은 새로 `G.p`를 흩뿌리지 않아요(폭발 규칙은 `G.p` 한 곳에서 판정).

## Review Focus
1. 날짜가 바뀐 채로 게임을 켜 둔 경우 — 다음 마을 진입/탭 열기 때 새 의뢰, 받지 않은 보상은 사라져도 됨 → Task 1 `roll`.
2. 같은 의뢰 보상을 두 번 받기(저장 · 다시 불러오기 · 백업) — 한 번만 → Task 1 `claim`.
3. 오늘의 던전 R(다시)이 평범한 던전으로 바뀜 — 오늘의 던전 그대로 → Task 2 `replay`.
4. 가방이 가득할 때 도장 선물 — 미뤄 두고 나중에 받음 → Task 1 `stamp`.
5. 긴 던전 이름 의뢰 줄 · 점수 줄이 상자 밖으로 → Task 3 `fit`.

---

### Task 1: 의뢰 규칙 · 저장 · 세기 · 레벨 40
**Files:** Create `js/quest.js`, `tools/test/quest.js`; Modify `index.html`, `js/save.js`, `js/backup.js`, `js/records.js`, `js/game.js`, `js/gear.js`, `js/gacha.js`, `js/town.js`, `js/sprites.js`.
**Interfaces (Produces):**
- `todayKey(d = new Date()) -> 'YYYY-MM-DD'`, `seedOf(str) -> uint32`, `rng(seed) -> () => [0,1)`
- `QK` 의뢰 종류 표: `{ id: { t(q) -> 글, need: [..] | fn, ok(sl) -> bool(뽑을 수 있나), ev: kind, hit(q, o) -> 더할 수 } }` (스펙 20종)
- `qEnsure()` 날짜가 바뀌었으면 `SAVE.daily.q`를 새로 뽑음, `qEvent(kind, o)` 진행 더하기, `qClaim(i) -> bool`, `qReward(q) -> {gold, ess}`, `stampGift()`
- `normDaily(o)`, `cleanSlot`에 `c.daily = {day, best, rank, first}`
- `LV_MAX = 40`
- [ ] Step 1: 시험 `save`(normDaily 거름 · 백업 왕복) · `roll`(날짜 씨앗 같으면 같은 3개, 날짜 바뀌면 새로, 안 연 던전 안 나옴) · `event`(kill · clear · nopot · tower · enh · draw · awk · dis가 맞는 의뢰만 올림) · `claim`(두 번 못 받음, 3개 받으면 도장 +1) · `stamp`(5 · 15 · 30 선물, 가방 가득이면 미룸) · `lv40`(Lv39 → 40 오르고 40에서 멈춤).
- [ ] Step 2: 실패 확인 → Step 3: 구현 → Step 4: `node tools/test/quest.js save,roll,event,claim,stamp,lv40` → `ERRORS []` → Step 5: 커밋.

### Task 2: 오늘의 던전
**Files:** Modify `js/quest.js`, `js/game.js`, `js/render.js`, `js/story.js`, `js/tut.js`, `tools/test/quest.js`.
**Interfaces:** Consumes Task 1. Produces `ruleOn(k)`(towerRule 대신), `withSeed(seed, fn)`, `DRULES`(TRULES + boom · tough), `dailyPlan(sl) -> {dg, diff, rules, seed}`, `startDaily()`, `dailyFinish(r)`.
- [ ] Step 1: 시험 `daily`(같은 날 두 번 들어가면 방 순서 · 적 같음, 규칙 3개가 G.daily.rules) · `rules`(갈증이면 물약 거절, 강철이면 적 체력 ×1.4, 폭발이면 졸개 죽은 자리 터짐) · `score`(클리어 점수 저장 · 하루 첫 클리어 정수 15 한 번) · `replay`(R → 오늘의 던전) · `nostory`(이야기 · 안내 안 뜸).
- [ ] Step 2~5: 실패 → 구현 → `node tools/test/quest.js daily,rules,score,replay,nostory` → 커밋.

### Task 3: 의뢰 탭 화면
**Files:** Modify `js/quest.js`, `js/town.js`, `tools/test/quest.js`.
**Interfaces:** Produces `QUEST_TAB = 7`, `QST {sub, i}`, `questInput()`, `questClick(x, y)`, `drawQuestTab(t)`.
- [ ] Step 1: 시험 `tab`(탭 8개, A/S 작은 탭, ↑↓ 4줄, Enter 받기/도전, 이야기 탭 장면 다시 보기) · `fit`(8글자 이름 · 긴 의뢰 글이 상자 안).
- [ ] Step 2~5: 실패 → 구현 → `node tools/test/quest.js tab,fit` → 커밋.

### Task 4: 1장 끝 · 칭호 업적 · 캡처 · 회귀 · 문서 · 올리기
**Files:** Modify `js/story.js`, `js/records.js`, `tools/test/quest.js`, `tools/test/records.js`(엔딩 글 기대값), `CLAUDE.md`, `README.md`.
- [ ] Step 1: 시험 `ch1`(엔딩 마지막 글 "1장 끝", 다시 보기 제목) · `ach31`(도장 30 → 「성실한 모험가」) · `shots`(/tmp/db-test/quest/ today · story · daily).
- [ ] Step 2~3: 구현 → 시험 → 회귀(records · tower · selui · polish · slots · tutbk · bfuzz · gacha skills,budget) → 문서 → 커밋 · 푸시 · 아티팩트 업데이트.
