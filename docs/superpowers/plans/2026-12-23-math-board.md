# 일일 문제 의뢰 게시판 계획

**Goal:** 마을에서 단계별로 하루 5문제를 풀고 골드를 받는다.
**Architecture:** 규칙 · 저장 · 목록 화면은 새 `js/mboard.js`, 문제 창은 `mathui.js`를 `mqCur()`로 넓혀 같이 쓴다.
**Spec:** `docs/superpowers/specs/2026-12-23-math-board-design.md`
**실행:** 한 대화에서 차례로. 시험 `node tools/test/mboard.js`.

## Review Focus
- 문제 창을 연 채 자정이 지남 → 푼 문제는 받고, 다음은 새 날 목록
- 한 번 틀리고 새로고침 → 기회가 다시 2번이 되지 않음
- 다른 캐릭터로 바꿈 → 다시 받을 수 없음
- 망가진 저장 값 → 정리되고 게임이 켜짐
- 골드 0인 새 캐릭터 → 힌트를 못 사고 골드가 음수가 안 됨

- [x] 1. 저장 · 규칙: `MB_PAY` · `normMbd(o)` · `mbEnsure()` · `mbProblem(st, i)` · `mbOpen(st)` · `mbWin` · `mbLose` (시험 save, make, day, pay, fail, resume, hint, share)
- [x] 2. 문제 창: `mqCur()` · kind 'board' (시험 keys, 예전 mathui 전체)
- [x] 3. 의뢰 탭 '문제' · 거리 게시판 (시험 ui, street, phone, shots, 예전 quest · village)
- [x] 4. README · CLAUDE.md · 올리기
