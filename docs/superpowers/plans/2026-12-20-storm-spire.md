# 2장 ④ 폭풍 첨탑 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 7번째 던전 「폭풍 첨탑」(돌풍 · 낙뢰 지형, 새 적 5 + 보스 폭풍 거신 3단계, 세트 「폭풍」, 도감 · 업적 · 음악 · 이야기, 그림 요청서 15장).

**Architecture:** 신전(water.js)과 같은 틀. 새 파일 `js/storm.js`(water.js 다음)에 바람 · 낙뢰 · 첨탑 적 행동 · 보스 패턴 · 세트 · 그리기를 모으고, game.js · render.js · myth.js에는 한 줄 훅만 넣어요. 그림 전엔 빌린 몸 + `skin` 물들임, 배경은 `bgFrom: 'fort'` + `bgTint`.

**Tech Stack:** 빌드 없는 HTML5 캔버스 전역 스크립트, Playwright 시험(`tools/test/spire.js`), 그림 요청서는 python(reportlab) `tools/art/req_spire.py`.

**Spec:** `docs/superpowers/specs/2026-12-20-storm-spire-design.md`

## Global Constraints
- 다른 게임 이름 · 그림 베끼지 않기 (요청서 포함). 장르 표현 "2D 횡스크롤 벨트스크롤 액션 RPG"만.
- 경고 없는 피해 금지: 돌풍 경고 1초, 낙뢰 표시 0.9초.
- 돌풍 120px/초(걷기보다 약함) · 2.5초, 공중 ×1.5.
- 적 코드는 대상 `tgtOf(e)` (새 `G.p` 흩뿌리기 금지; 기존 think 안은 그대로).
- 시험은 하나씩, 커밋 전 `rm -f _fuzz.html`, `js/sheets.js` 통째로 출력 금지.
- 게임 페이지 올릴 때 `js/awk.js`는 올리지 않음(다른 대화 변경).

## Review Focus
1. 돌풍 중 구르기 · 공중 · 죽음 — 구르기 중엔 안 밀리고(신전 해류와 같은 규칙), 공중이면 ×1.5, 죽으면 안 밀림 → `gust` 부분에서 확인.
2. 방을 바꾸거나 보스가 죽어도 돌풍 · 회오리 · 폭풍의 눈이 남는 일 → `gone` 부분.
3. 돌 포탑이 맞거나 돌풍에 밀려 자리를 떠남 → `turret` 부분.
4. 그리폰이 솟은 동안 맞음 / 내리꽂은 뒤 쉬는 틈이 없음 → `griffon` 부분.
5. 낙뢰가 보스 · `gale` 적을 맞힘 / 주인공을 넘어뜨림 → `bolt` 부분.

---

### Task 1: 던전 · 적 데이터 + 열림 (config · gear · town · game XP)
**Files:** Modify `js/config.js`, `js/game.js`(XP_DG 7칸째 5.8); Create `tools/test/spire.js` (temple.js 틀, 부분 open,data,save)
- `ETYPES`: harpy(sling, proj 'arrow', gale, keep 360, hp 360, dmg 25) · sprite(mage, zone 'bolt', float, gale, hp 460, dmg 36) · windknight(shield, guard, windPush, hp 650, dmg 29) · turret(sling, draw golem, proj 'rock', speed 0, fixed, armor, deathRock 5, hp 800, dmg 30) · griffon(boar, soar, rec 1.4, charge {speed 900, dur .8, prep .9}, hp 500, dmg 30) · titan(boss, hp 7500, dmg 52, slam 56, moves {leap, shock 'both', rockfall 3, fallKind 'bolt', summon 'sprite'}). 모두 `skin`.
- `DUNGEONS[6]` `spire`: need 'temple', lv 34, glv [30, 32, 34], gold 6.5, rec 15, bgFrom 'fort', bgTint 폭풍빛, 방 s1..s5 + boss에 `gust` · `bolt` 초.
- 시험: 잠금 문구(신전), 장비 Lv 30/34, 줄 설명 Lv34, 옛 저장에 spire 칸.

### Task 2: 바람 · 낙뢰 (storm.js)
**Files:** Create `js/storm.js`; Modify `index.html`, `js/game.js`(enterRoom → `stormRoom(r)`, step → `updateStorm(dt)`, updateZones 'bolt' 적 맞힘 + 넘어지지 않음), `js/render.js`(`drawStorm`, 영역 색 bolt), `js/water.js`(없음)
- `STORM = { warn: 1, dur: 2.5, spd: 120, air: 1.5, first: 1.5 }`, `G.gust = {t, next, dir, on}`(방 `gust` 초), `G.boltT`(방 `bolt` 초 → 주인공 근처 `castZone(…, 'bolt')`).
- `gustAt()` → 지금 바람 세기(px/초, 부호=방향, 0이면 없음). 주인공(구르기 · 죽음 · 4세트 빼고) · 적(gale · fixed · boss 빼고) · 모든 투사체를 밉니다.
- 시험 gust(밀린 거리 ≈ 120×2.5 범위, 공중 더 큼, 구르기 중 0), bolt(적 맞음, gale · 보스 안 맞음, 주인공 넘어지지 않음), flip(돌풍 방향은 판마다 → 뒤집기 영향 없음).

### Task 3: 첨탑 적 행동
**Files:** `js/storm.js`, `js/game.js`(hurtPlayer 끝 `windPushK`, kill → `rockBurst`, updateEnemy 앞 `stormTick`, prep → `griffonSoar`), `js/render.js`(솟은 그리폰 높이 · 그림자, 돌 조각)
- windknight: 맞히면 주인공 vx ×2.6(넘어지지 않은 피격).  turret: `fixed` 자리 고정. griffon: prep 동안 `e.inv` · `e.soarH`(최대 160). turret 죽음 → 돌 조각 5개(kind 'rock').
- 시험 knight, turret, griffon.

### Task 4: 보스 폭풍 거신
**Files:** `js/storm.js`, `js/game.js`(PHASES.titan, startPattern boltLine · tornado · eye, kill → `stormClearBoss`)
- boltLine: 6개 0.18초 간격 대상 쪽. tornado: `G.whirl`(신전) + `wh.vx` 이동(160px/초, 반대편 끝으로), 4.5초. eye: `G.eye = {x, y, t, tk}` 6초, 반지름 170 밖이면 0.7초마다 발밑 낙뢰.
- 시험 phase, line, tornado, eye, gone.

### Task 5: 세트 · 이야기 · 도감 · 업적 · 음악
**Files:** `js/gear.js`(SETS.storm), `js/myth.js`(mythStart · mythAfterHit 한 줄), `js/game.js`(hitEnemy 뒤바람 +15%), `js/story.js`, `js/records.js`, `js/music.js`, 옛 시험 숫자(records · rift · rift2 · rift3 · gear2)
- storm: st2 {spd: 8}, b4 돌풍 면역 + 뒤바람 피해 ×1.15, b6 평타 8번째 → 가장 가까운 적 낙뢰(MY_U×1.5).
- STORY_KEYS 15, 도감 62, 업적 36, SET_KEYS 7.
- 시험 set, story, book, ach, music, fuzz, shots.

### Task 6: 그림 요청서 · 문서 · 올리기
**Files:** Create `tools/art/req_spire.py` → `docs/던전브레이커_2장_폭풍첨탑_그림_요청서.pdf`(15장, `--check`); README · CLAUDE.md 12-8; push; 게임 페이지 업데이트.

## 결과 (2026-12-20)
- Task 1~6 모두 함. 직접 만들고 스스로 검토했어요(따로 검토 에이전트는 안 씀).
- `spire` 모든 부분 `ERRORS []` (오래 돌리기: 아렌 보통 5방 · 세린 지옥 7방, 멈춤 · NaN 없음).
- 옛 시험 숫자 고침: records(STORY_KEYS 15 · 도감1/62 · 다시 보기 14) · rift(SET_KEYS 7) · rift2 · rift3(BOOK 62 · 쪽 7 · 칸 43, 위로 넘기면 spire) · gear2(ACH 36 · SET_KEYS 7).
- 같이 고친 것: 마을 던전 탭이 9줄이 되면서 클리어 알림 글과 '난이도' 줄이 겹침(polish town) → 던전 탭은 9줄부터 33px 줄.
- 통과: spire · temple · records · quest · polish · tower · rift · rift2 · rift3 · gear2 · shop · phase · lava · rmap · riftfuzz `45 0,1,2` · `45 3,4`.
- 그림 요청서 15장 (`--check` OK, 11쪽).
