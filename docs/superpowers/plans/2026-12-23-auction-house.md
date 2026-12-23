# 유저 경매장 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. 이 대화에서 직접 차례대로 만들어요.

**Goal:** 초대한 사람끼리 장비를 골드로 사고파는 경매장.
**Architecture:** Cloudflare Worker가 SQLite Durable Object 하나로 모든 거래를 차례로 처리해요. 게임은 `js/auction.js`의 HTML 덮개 창으로 연결해요. 골드 · 장비는 보내기 전에 저장에서 빼고 `SAVE.auc.pend`에 적어요.
**Tech Stack:** 순수 JS, Wrangler, node:test + node:sqlite, Playwright.
**Spec:** `docs/superpowers/specs/2026-12-22-auction-house-design.md`

## Global Constraints
- 수수료 10% · 매물 5개 · 12/24/48시간 · 다음 입찰 +5%(최소 10 G) · 마감 5분 안 입찰이면 5분으로 · 시작가 분해 골드~1억 G
- 별명 2~8자, 이메일 · 실명 없음, 채팅 없음. 비밀번호 · 코드는 커밋하지 않아요.
- 서버가 없거나 멈춰도 게임은 그대로. 공개 전에는 게시판을 숨겨요(`AUC_URL` 빈 값).
- 받은 글자는 textContent로만 보여 줘요.

## Review Focus
1. 탭 두 개로 게임을 켠 채 거래 → 옛 저장이 거래를 덮어쓰지 않아야 해요 (Task 3)
2. 요청 중 새로고침 · 답 유실 → 골드와 장비 합이 그대로 (Task 3 · 4)
3. 낙찰 장비를 받을 때 가방이 가득 → 받을 것에 남음 (Task 3)
4. 다른 사람 코드로 바꿔 들어온 뒤 남은 요청 → 원래 사람 것으로만 마무리 (Task 3)
5. 마감이 지난 매물에 입찰 → 거절하고 골드를 돌려줌 (Task 1 · 3)

### Task 1: 거래 규칙과 장부 (`server/src/rules.js`, `server/src/house.js`, `server/test/house.test.js`)
**Produces:** `new House(db, { now, rand })`, `house.call(pid, body) → { ok, ... } | { ok:false, err }`, `house.admin(body)`, `house.join(hash, nick)`. `db = { all(sql, ...a), run(sql, ...a), tx(fn) }`.
- [ ] 시험: 입찰 · 밀린 골드 돌려받기 · 동시 구매 · 같은 번호 두 번 · 마감 · 연장 · 수수료 · 취소 · 멈춤 · uid 복사 · 배정 · 골드 합
- [ ] 실패 확인 → 구현 → `npm test` 통과 → 커밋
### Task 2: Worker · 관리 페이지 (`server/src/index.js`, `server/src/admin.html`, `server/wrangler.jsonc`)
- [ ] `wrangler dev`로 CORS · 틀린 코드 막기 · 관리자 비밀번호 확인 → 커밋
### Task 3: 게임 속 경매장 (`js/auction.js`, `index.html`, gear · save · backup · village · audio)
**Consumes:** `POST {AUC_URL}/api`, `Authorization: Bearer <코드>`, 본문 `{ op, id, ... }`
- [ ] `tools/test/auction.js`: 두 브라우저로 실제 거래, 끊김, 가방 가득, 직업 · 레벨, 탭 두 개, 휴대폰 → 커밋
### Task 4: 새 주소 안내 (`js/auction.js`가 아니라 `js/move.js`)
- [ ] Claude 주소면 안내 띠, 새 주소에서 캐릭터가 없으면 저장 가져오기 단추 → 커밋
### Task 5: 기존 시험 `village · shop · gear2 · box · bag · tutbk · slots` · 문서 · 올리기
