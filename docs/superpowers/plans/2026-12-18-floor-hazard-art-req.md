# ⑨ 바닥 함정 그림 요청서 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 용암 웅덩이 · 빙판 그림 4장을 Gemini에 요청하는 PDF를 만들어 사용자에게 줘요.

**Architecture:** 지금 게임 화면(얼음 동굴 · 용암 심연)을 Playwright로 찍어 참고 그림으로 두고, 예전 요청서 스크립트(`tools/art/req_awk.py` · `req92.py`)처럼 HTML을 만들어 Chromium으로 PDF를 뽑아요. 받은 그림을 자르고 넣는 일은 그림을 본 뒤 따로 계획해요(설계 "순서" 2).

**Tech Stack:** Python 3 · Playwright(Chromium) · PIL · poppler(`pdftotext` · `pdfimages`).

**Spec:** `docs/superpowers/specs/2026-12-18-floor-hazard-art-design.md`

## Global Constraints

- 그림 4장 저장 이름: `floor_lava_long.png` · `floor_lava_round.png` · `floor_ice_long.png` · `floor_ice_round.png`.
- 자홍 #FF00FF 배경, 도트(딱딱한 네모 픽셀 · 번짐 없음), 글자 · 캐릭터 없음.
- 긴 웅덩이 약 4:1 둥근 네모(위아래 가장자리 가운데는 곧게), 둥근 웅덩이 가로:세로 약 2.2:1 납작한 타원.
- 다른 게임 이름 · 그림을 쓰지 않아요 (장르 표현 "2D side-scrolling beat 'em up action RPG"만).
- 커밋 전 `rm -f _fuzz.html`. 커밋 끝 줄: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` · `Claude-Session: https://claude.ai/code/session_01KBo1tesCzavUXjkWQDeH6k`.

## Review Focus

1. Gemini가 바닥을 정면 위에서(완전 내려다봄) 그리면 게임의 비스듬한 바닥과 안 맞아요 → 프롬프트에 "viewed from a low side angle, the floor plane is foreshortened" + 참고 화면 첨부. → Task 1 점검 `persp`.
2. 용암 주황이 자홍 배경과 섞여 테두리가 분홍으로 번지면 배경 지우기가 망가져요 → 프롬프트에 "hard edge against the magenta, no glow outside the rim". → Task 1 점검 `edge`.
3. 긴 웅덩이의 위아래 가장자리가 구불구불하면 가운데를 잘라 늘릴 수 없어요 → "straight top and bottom edges in the middle half". → Task 1 점검 `straight`.
4. 참고 화면에 캐릭터 · 글자(HUD)가 들어가면 Gemini가 따라 그려요 → 참고 화면은 HUD · 적 없이, 주인공은 크기 비교용으로만 두고 프롬프트에 "do not draw any character". → Task 1 점검 `nochar`.
5. 다른 게임 이름이 요청서에 섞이면 안 돼요. → Task 1 점검 `names`.

---

### Task 1: 요청서 PDF

**Files:**
- Create: `tools/art/req_floor.py` (참고 화면 찍기 + HTML → PDF), `art/ref/참고_바닥함정_얼음.png`, `art/ref/참고_바닥함정_용암.png`, `docs/던전브레이커_9_바닥함정_그림_요청서.pdf`
- Modify: `CLAUDE.md` (11-4 줄: 요청서 · ⑧ 게임패드는 안 함)
- Test: `tools/art/req_floor.py --check <pdf>` (PDF 점검)

**Interfaces:**
- Produces: `python3 tools/art/req_floor.py <저장소> <출력 pdf>` — 참고 화면이 없으면 찍어서 `art/ref/`에 두고 PDF를 만들어요. `--check <pdf>`는 아래 점검을 하고 실패 목록을 찍은 뒤, 실패가 있으면 exit 1.
- 다음 계획이 쓸 것: 저장 이름 4개(위 Global Constraints), 참고 화면 2장.

- [ ] **Step 1: `--check` 먼저 쓰기.** 점검(`pdftotext` 글 · `pdfimages -list` 그림 수):
  - `files`: 저장 이름 4개가 모두 글에 있음.
  - `pages`: 5쪽 이상(첫 장 안내 + 그림마다 1쪽).
  - `refs`: 들어간 그림 2개 이상(참고 화면).
  - `persp`: 글에 `foreshortened` 4번 이상(그림 프롬프트마다).
  - `edge`: 글에 `#FF00FF`와 `no glow outside` 4번 이상.
  - `straight`: 긴 웅덩이 두 프롬프트에 `straight`.
  - `nochar`: 글에 `do not draw any character` 4번 이상.
  - `names`: 글에 `던전앤파이터` · `Dungeon Fighter` · `DNF` · `Dungeon & Fighter`가 없음.
- [ ] **Step 2: 실패 확인** — `python3 tools/art/req_floor.py --check docs/던전브레이커_9_바닥함정_그림_요청서.pdf` → PDF가 없어 실패(exit 1).
- [ ] **Step 3: 참고 화면 · PDF 만들기.** 참고 화면: 얼음 동굴 `i1`(빙판 두 곳 + 둥근 빙판 하나) · 용암 심연 `l2`(용암 두 곳 + 둥근 용암 하나), 960×540에서 HUD 아래를 잘라 바닥까지만, 적 없음, 주인공 한 명(크기 비교), 위 HTML 버튼은 숨김. 웅덩이 자리는 빨간 네모 선으로 표시. 첫 장: 사용 방법(그림마다 새 대화 · 참고 화면 첨부 · 저장 이름) · 4장 목록. 그림 쪽마다: 한국어 설명 · 저장 이름 · 첨부할 참고 화면 · 영어 프롬프트(복사 상자).
- [ ] **Step 4: 통과 확인** — `python3 tools/art/req_floor.py --check docs/던전브레이커_9_바닥함정_그림_요청서.pdf` → `OK`, exit 0. 쪽 그림(`pdftoppm -r 40`)을 한 장으로 모아 눈으로 한 번 봐요.
- [ ] **Step 5: CLAUDE.md 11-4 줄 · 커밋 · 푸시** — "⑨ 바닥 함정 그림 요청서", "⑧ 게임패드는 안 함(12-18 사용자 결정)", "다음 할 일: 그림 받으면 넣기 → ⑩ · ⑪".
