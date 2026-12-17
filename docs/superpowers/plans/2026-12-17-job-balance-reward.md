# 전직 3단계 밸런스 · 보상 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 갈래 스킬 피해 맞추기 · Lv22/25/28/30 갈래 성장 · 뽑기 스킬 갈래 보너스 · 전직 변경서.

**Architecture:** 모두 데이터 위주. `movesAt`(sprites.js)이 기술 한 벌을 만들 때 `JOB_BAL` 배율(`dk`) · 갈래 성장(`lvt`) · 뽑기 보너스(`nb`)를 덮어써요. `startMove`(game.js)가 `m.dk`를 `p.dmgMul`에 곱해요. 각성기는 `awkK()`를 곱해요. 전직 변경은 town.js 전직 탭 줄.

**Tech Stack:** 일반 `<script>` 전역 JS, Playwright 시험.

**Spec:** `docs/superpowers/specs/2026-12-17-job-balance-reward-design.md`

## Global Constraints
- 사용자에게 보이는 글은 한국어. 다른 게임 이름 쓰지 않기.
- 기본(전직 전) 캐릭터 수치 그대로. `MON` 그대로.
- 시험 마지막 줄 `ERRORS []`. 커밋 전 `rm -f _fuzz.html`.

## Review Focus
- 전직 안 한 캐릭터: `dk`·`lvt`·`nb`가 전혀 붙지 않아야 함.
- 체험 방(`JOB_TRY`)에서는 갈래 성장도 지금 레벨 기준으로 붙어야 함(movesAt에 넘기는 job/plv 그대로).
- `lvt`의 `'*'`는 스킬(`m.skill`)에만, 공중 스킬(`airSk`)에도 붙어도 무해.
- 전직 변경 뒤 `refreshMoves()`로 기술 다시 만들기 · 저장.
- 뽑기 보너스 `nb.f`가 `m.arrow` 없는 기술에서 에러 없이.

---

### Task 1: 갈래 피해 배율 JOB_BAL
**Files:** Modify `js/sprites.js` (movesAt), `js/game.js:377` (startMove). Create `tools/test/jobup.js`.
**Interfaces:** Produces `JOB_BAL[job][moveName] = number`, `m.dk`.
- [ ] 시험 `bal`: 무진 `movesAt(CHARS.mujin, ()=>5, 20, 'shade').s5.dk === JOB_BAL.shade.s5`, 기본(`''`)은 `dk` 없음.
- [ ] 실패 확인 → 구현 (`movesAt`에서 `m.dk = (m.dk||1) * ((JOB_BAL[job]||{})[k]||1)`; startMove `* (m.dk || 1)`) → 통과.
- [ ] 값은 spec 1번 목표에 맞춰 jobar로 Task 5에서 조정.

### Task 2: 갈래 성장 lvt + 각성 awkK
**Files:** `js/sprites.js` (JOBS 6갈래 `lvt`, `JOB_LVT=[22,25,28,30]`, movesAt), `js/game.js` (levelUp 알림, awkHit · 화살비 `* awkK()`), `js/town.js` (전직 탭 "갈래 성장" 줄).
**Interfaces:** `jobLvt(id, job, plv) -> 열린 lvt 배열`, `awkK() -> 1 | 1.3`.
- [ ] 시험 `lvt`: Lv21 풍검사 s1.cd === Lv20 값; Lv22 → ×0.9; Lv30 `awkK()`=1.3, Lv29 =1; 전직 안 하면 1.
- [ ] 구현 → 통과.

### Task 3: 뽑기 스킬 갈래 보너스 nb
**Files:** `js/sprites.js` (JOBS `nb`, movesAt에서 `k.startsWith('n_')`이면 `nb.f(m)`), `js/town.js` (패시브 줄 설명에 뽑기 보너스).
- [ ] 시험 `nb`: 영검객 n_star.mark === true; 명궁 n_pierce.arrow.life > 기본; 석궁사 n_venom.spread === 2; 기본은 그대로.
- [ ] 구현 → 통과.

### Task 4: 전직 변경서
**Files:** `js/town.js` (`JOB_CHANGE = 500000`, 전직 탭 줄 `jobAct:'change'`, jobBuy 두 번 확인).
- [ ] 시험 `chg`: 골드 모자라면 그대로; 골드 충분 · 두 번 누르면 `s.job` 바뀜 · `s.lv` · `s.skl` 그대로 · 골드 -500000.
- [ ] 구현 → 통과.

### Task 5: 수치 맞추기 · 회귀 · 마무리
- [ ] `jobar.js` 세 캐릭터 → spec 목표 1 확인, `JOB_BAL` 조정.
- [ ] `job` · `gacha skills` · `bfuzz` · `slots` · `load` · `airsk` 하나씩 통과.
- [ ] README · CLAUDE.md 갱신, 커밋 · 푸시 · 아티팩트 갱신.
