# 기억의 균열 — 계획

**Goal:** 설계 `docs/superpowers/specs/2026-12-22-memory-rift-design.md`대로 3장의 기억 다섯 곳과 마을 장면 셋을 만들어요.
**Architecture:** 새 파일 `js/memory.js`(water · storm처럼 전역 함수)가 자료 · 규칙 · 고요한 기억 · 고르기 창을 맡고, game · render · story · town은 짧은 훅만 불러요. 판 상태는 `G.mem`, 저장은 `slot.mem`.
**실행 방법:** 이 대화에서 직접, 차례로. 시험은 `tools/test/memory.js`.

## 지킬 것
- 다섯 곳은 숲 → 광산 → 성채 → 얼음 → 용암 차례. 저장된 이름은 건드리지 않아요.
- 규칙은 방을 비우면 풀려요. 용암 벽 사이는 672px 아래로 안 좁아져요. 종을 놓쳐도 벌이 없어요.
- 조각 · 보상은 그림자가 쓰러진 순간 저장해요.
- "경험치 · 골드 60%"는 한 판 기준: 몬스터는 첨탑 몬스터와 같은 값, 클리어 보너스는 ×.6 (방 수가 적어서 합치면 60% 아래).

## 물어볼 만한 곳 (시험으로 지킬 것)
1. 고요한 기억에서 게임을 끄거나 마을로 나감 → 조각은 있고 장면은 마을에서.
2. 가방이 가득한 채 첫 클리어 → 전설 장비를 미뤄 둠(Lv34 그대로).
3. 그림자가 쓰러질 때 부하 · 영역이 남음 → 고요한 방에서 다치지 않음.
4. 바로 메뉴 · 휴대폰에서도 forget · record · 건너뛰기가 됨.
5. 옛 저장 · 씨앗 칸(장면은 다 봤지만 조각이 없음)에서 엉키지 않음.

## 일
1. **자료 · 저장 · 여는 순서:** `MEM[]`(id, n, rule, hp, dmg, bhp, bdmg), `cleanMem(o)`, `memOpen(sl)`, `memCan(sl, i)`, `memN(sl)`; save.js `c.mem`; quest.js 선물 종류 `mem`.
2. **판:** `startMemory(id)`, `noReward()`, `memDiff(boss)`, enterRoom · finish · xp · 장비 레벨 · replay 훅.
3. **규칙 다섯:** `memUpdate(dt)`, `memHit(e, dmg)`, `memKill(e)`, `memAlpha(e)`, 그리기 `memWorld` · `memDark` · `memUI`.
4. **고요한 기억:** `memQuiet()`, `memStep(dt)`, `memSkip()`, `memEnd()`, 하람 임시 그림 `memFig`.
5. **이야기 · 마을:** `STORY_ALL` 8장면, `SPK` 새 얼굴, `STORY_KEYS` 25, `memTown()`(못 본 장면 · leave · 바로 메뉴 record), `memTownHook()`(forget · record), 주민 때 8, 고르기 창 `TOWN.memAsk`, 업적 2, 곡 `memory`.
6. **시험 · 화면 확인 · 그림 요청서 · 안내 문서 · 올리기.**

## 결과
- 모두 만들었어요. 한 판 보상은 첨탑 보통의 59~61%로 재어 맞췄어요.
- 계획과 달라진 것: 고요한 기억 폭 1900 → 1500(숲 바닥 그림이 1500까지라서), 던전 탭 설명은 고른 줄만, 몬스터 경험치 ×.92 · 골드 ×.82.
- 실제 휴대폰과 실제 난이도는 놀아 보고 맞춰요. 그림 9장은 12-23에 받아서 넣었어요.
