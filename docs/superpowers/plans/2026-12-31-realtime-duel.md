# 실시간 방 결투 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 결투장에 방을 만들고 참여해 친구와 직접 조종하며 겨루는 실시간 결투를 더한다.

**Architecture:** 새 Worker(`server-rooms/`)는 방 목록과 소개만 맡고, 싸움은 WebRTC 데이터 채널(중계 전용)로 두 게임이 바로 주고받는다. 상대는 지금의 결투 적(`G.duel.e`)을 "받은 상태로 움직이는 꼭두각시"로 쓰고, 맞았는지는 맞는 쪽이 정한다. 새 코드는 모두 `G.duel.live`가 있을 때만 돈다.

**Tech Stack:** 빌드 없는 전역 스크립트, Canvas 2D, WebRTC, Cloudflare Workers + Durable Object, node:test, Playwright

**Spec:** `docs/superpowers/specs/2026-12-31-realtime-duel-design.md`

## Global Constraints
- 60초 · 3판 2선승 · 각성기 한 번 · 물약 없음. 숫자는 `DUEL`을 그대로 쓴다.
- 자리 보내기 1초 15번, 이어 그리기 0.1초 뒤. 끊김 기다림 15초, 한 사람 되돌아오기 2번.
- 방 번호 네 자리, 혼자 5분이면 닫힘, 하루 500경기, 중계 이름표 2시간.
- 승점 · 순위 · 칭호 없음. 이긴 횟수만 `SAVE.duel.live`.
- `G.duel.live`가 없으면 분신 결투 · 던전의 동작과 난수 호출 수가 전과 같다.
- 경매장 서버(`server/`)는 안 바꾼다. 비밀 값 · 초대 코드 · 계정 번호는 커밋하지 않는다.
- 작업은 `claude/realtime-duel` 가지에서만. `dungeon-breaker` 가지는 올리는 순간 공개라서 Task 8에서 물어본 뒤에만.
- 글은 쉬운 한국어, 화면 글은 "~해요".

## Review Focus
1. 휴대폰 화면을 껐다 켬 → 15초 안이면 그 판을 다시 하고, 넘으면 남은 사람이 이긴다. (Task 4)
2. 두 사람이 거의 동시에 쓰러지거나 시간이 끝남 → 두 화면의 결과가 같다. (Task 4)
3. 상대가 이상한 값(NaN, 큰 피해, 없는 그림 줄)을 보냄 → 게임이 안 멈추고 한도 이상 안 깎인다. (Task 3 · 6)
4. 준비한 뒤 한쪽이 나감 · 방이 막 꽉 참 → 알맞은 안내가 나오고 버튼이 다시 된다. (Task 5)
5. 결투 중 설정 창을 열거나 P를 누름 → 상대 게임은 계속되고 나는 계속 맞을 수 있다. (Task 4)

## 파일
| 파일 | 맡는 일 |
|---|---|
| `server-rooms/src/hall.js` | 방 규칙 (순수 코드, 시험 가능) |
| `server-rooms/src/index.js` · `wrangler.jsonc` · `README.md` | 연결 받기 · 코드 확인 · 이름표 |
| `js/live_net.js` | 방 서버 연결 · 중계 연결 · 받은 말 검사 |
| `js/live.js` | 상대 꼭두각시 · 때리기 · 판 진행 · 끊김 |
| `js/live_fx.js` | 화살 · 바닥 · 소환 · 효과를 상대 화면에 그리기 |
| `js/duelui.js` · `index.html` | 실시간 탭 |
| `js/game.js` · `js/duel.js` · `js/main.js` | 짧은 연결만 |
| `tools/live/*.test.cjs` · `run.sh` | 시험 (`sh tools/live/run.sh [이름]`) |

---

### Task 1: 방 서버

**Files:** Create `server-rooms/{package.json,wrangler.jsonc,README.md}`, `server-rooms/src/{hall,index}.js` · Test `server-rooms/test/hall.test.js`

**Interfaces — Produces:**
- `class Hall({ now, rand })`: `enter(id, { pid, nick, card, v })`, `on(id, msg)`, `leave(id)`, `tick()`. 모두 `[{ to: id, msg }]`를 돌려준다. `card = { cls, job, lv }`.
- 게임 → 서버: `hello{code,v,card}` `make` `join{no}` `out` `sig{d|c}`
- 서버 → 게임: `in{nick}` `list{rooms:[{no,nick,card}]}` `room{no,host,foe:{nick,card}|null}` `ice{servers}` `sig` `err{e}`. `e`: `code ban ver full gone day busy`

- [ ] **Step 1: 실패하는 시험**
  - `방을 만들면 목록에 뜨고 번호는 네 자리` · `둘이 모이면 목록에서 빠지고 둘에게 상대가 알려져요` · `세 번째는 full, 없는 번호는 gone`
  - `같은 사람(pid)이 두 번 들어오면 먼저 것이 나가요` · `혼자 5분이면 닫혀요` (`now += 300e3; tick()`)
  - `판(v)이 다르면 ver` · `sig는 같은 방 상대에게만` · `하루 500경기 뒤 day, UTC 0시에 다시`
  - `한 명이 끊기면 방이 20초 남고 같은 pid가 돌아오면 이어져요`
- [ ] **Step 2:** `cd server-rooms && node --test` → FAIL
- [ ] **Step 3: `hall.js`**
- [ ] **Step 4:** PASS
- [ ] **Step 5: `index.js`.** Durable Object `Hall` 하나(`idFromName('main')`, `locationHint: 'apac'`), 잠들 수 있는 WebSocket. 코드 확인은 서비스 연결 `AUCTION`으로 `POST /api {op:'state'}`를 부르고 답의 `ok · pid · nick · ban`만 쓴다. `origin`과 `cf-connecting-ip`를 그대로 넘겨 경매장의 틀린 코드 제한이 사람마다 걸리게 한다. 말은 9,000자 · 1초 30개까지. 이름표는 비밀 값 `TURN_ID` · `TURN_KEY`로 만들고 `ttl` 7200. 환경값 `ICE_TEST`가 있으면 대신 그것을 준다(시험용).
- [ ] **Step 6:** 경매장과 방 서버를 `wrangler dev`로 함께 띄워 진짜 코드 · 틀린 코드 · 정지된 사람 · 다른 주소를 확인하는 `tools/live/server.test.cjs` → PASS
- [ ] **Step 7:** 커밋 `실시간 방: 방 서버`

### Task 2: 두 게임 잇기

**Files:** Create `js/live_net.js`, `tools/live/{harness.cjs,net.test.cjs,run.sh}` · Modify `index.html`(duelui.js 다음에 script)

**Interfaces — Produces:** `LIVE_URL`, `LIVE_V = 1`, `LN`(상태: `ph` off/in/room/link/on, `no`, `host`, `foe`, `rooms`, `err`), `lnOpen()`, `lnMake()`, `lnJoin(no)`, `lnOut()`, `lnSend(o, sure)`(sure면 꼭 가는 길), `LN.on(msg)`, `LN.change()`, `lnClean(msg) → msg | null`

- [ ] **Step 1: 시험 도구.** `pair({ delay, jitter, loss, a, b })`: 페이지 둘을 같은 방에 넣고, 받는 쪽에서 말을 늦추거나 버린다. 바깥으로는 절대 안 나간다.
- [ ] **Step 2: 실패하는 시험:** `만들고 들어가면 둘 다 on` · `빠른 길은 잃어도 되고 sure는 모두 차례로 와요`(loss 30%) · `15초 안에 못 이으면 err와 함께 room으로` · `lnClean: NaN · 모르는 k · 긴 글자 · 빠진 칸은 null` · `Claude 링크에서는 아무 연결도 안 해요`
- [ ] **Step 3:** FAIL 확인 → **Step 4:** 구현. `iceTransportPolicy: 'relay'`, 채널 둘(`fast` 순서 없음 · 다시 보내기 0 / `safe`). 시험 서버일 때만 `'all'`.
- [ ] **Step 5:** PASS → **Step 6:** 커밋 `실시간 방: 두 게임 잇기`

### Task 3: 꼭두각시와 때리기

**Files:** Create `js/live.js`, `tools/live/fight.test.cjs` · Modify `js/duel.js`(`duelBegin` · `duelFoe` · `duelFrame`), `js/game.js`(`hitEnemy`의 `e.hp -= dmg` 자리 한 곳, `step`의 느려짐)

**Interfaces**
- Consumes: Task 2 전부, `duelSnap` `duelClean` `duelStats` `duelHpK` `duelCap` `duelRaw`
- Produces: `liveStart(foeSnap, foeInfo)`, `liveFoe(e, dt)`, `liveHitOut(e, m, dmg, dir)`, `liveHitIn(h) → 'hit' | 'dodge' | 'block'`, `G.duel.live = { host, seq, wait, buf, lost, back }`
- 말: `f{snap}` · `s{t,x,y,z,face,fr:[줄,칸,뒤집기],st,hp,mp,awk,inv}` · `h{i,dmg,dir,down,awk,root,pull,poison,slow}` · `a{i,r,hp}`

- [ ] **Step 1: 실패하는 시험**
  - `내가 걸으면 상대 화면의 내가 0.3초 안에 같은 자리(±12)` · `스킬을 쓰면 상대 화면도 같은 줄 · 칸`
  - `맞으면 두 화면의 체력이 같고, 답이 오기 전에는 상대 체력 막대가 안 줄어요`
  - `맞는 쪽이 구르는 중이면 안 깎이고 때린 쪽에 "회피"` · `흘려내기는 "막음"`
  - `누운 동안은 안 맞고, 떠 있는 동안은 맞되 연속 2초까지` · `1초에 최대 체력의 20%까지`
  - `두 사람 장비가 달라도 둘이 셈한 최대 체력이 서로 같아요`
  - `피해 1e9 · -5 · 없는 그림 줄을 받아도 안 멈추고 한도 안`
  - `분신 결투의 같은 씨앗 경기 기록이 전과 같아요`
- [ ] **Step 2:** FAIL → **Step 3:** 구현. `liveHitIn`은 받은 값을 `duelRaw`처럼 되나눠 `hurtPlayer`에 넣어 구르기 · 흘려내기 · 신화 방어가 그대로 통하게 한다. 때린 쪽의 맞는 모습은 0.25초까지만 미리 보이고 그 뒤는 받은 상태를 따른다. 실시간에서는 시간 느려짐(`G.slowT`)을 안 쓴다.
- [ ] **Step 4:** PASS, `sh tools/duel/run.sh` 66개 PASS → **Step 5:** 커밋 `실시간 방: 서로 때리기`

### Task 4: 판 진행과 끊김

**Files:** Modify `js/live.js`, `js/duel.js`(`duelStep`), `js/main.js`(멈춤 · 느린 화면) · Test `tools/live/round.test.cjs`

**Interfaces — Produces:** `liveRound(aDown, bDown, aHp, bHp) → 'a' | 'b' | 'draw'`(순수), 말 `go{n}` `down{n,t}` `time{n,hp}` `round{n,r}` `again` `bye`

- [ ] **Step 1: 실패하는 시험**
  - `한쪽이 쓰러지면 두 화면 결과가 같고 2승이면 끝` · `0.2초 안에 둘 다 쓰러지면 둘 다 비김` · `시간 끝: 체력 비율, 1%p 안이면 비김` (늦음 0 · 50 · 200ms마다)
  - `8초 끊겼다 돌아오면 그 판을 체력 가득으로 다시, 앞 판 결과는 그대로` · `15초 넘으면 남은 쪽 승, 나간 쪽도 돌아와서 졌다고 봐요` · `세 번째 끊김은 바로 끝`
  - `P · 느린 화면은 안 먹고, 설정 창을 열어도 계속 맞아요` · `화면이 가려지면 바로 끊김으로 알려요`
  - `둘 다 한 판 더면 같은 방에서 다시, 한쪽이 나가면 안내`
  - `이기면 SAVE.duel.live가 1 늘고 승점 · 칭호는 그대로`
- [ ] **Step 2:** FAIL → **Step 3:** 구현. 3초 동안 자리 말이 안 오면 끊김으로 본다. → **Step 4:** PASS → **Step 5:** 커밋 `실시간 방: 판 진행 · 끊김`

### Task 5: 실시간 탭

**Files:** Modify `js/duelui.js`, `index.html`(#du 모양), `js/save.js`(`cleanDuel`에 `live`) · Test `tools/live/ui.test.cjs`

- [ ] **Step 1: 실패하는 시험:** 설계의 화면 그림대로 `만들기 → 번호 → 친구가 목록/번호로 들어오기 → 준비 둘 → 3초 → 시작` · `꽉 참 · 없는 방 · 판 다름 · 정지 · 하루 끝 · 서버 쉼마다 알맞은 글과 다시 되는 버튼` · `준비 뒤 상대가 나가면 기다리는 중으로` · `LIVE_URL이 비면 탭이 없어요` · `코드 없는 사람은 코드 넣기, Claude 링크는 새 주소` · `390px 휴대폰에서 안 잘림, 버튼 44px 이상` · `상대 이름의 <b>가 글자로 보여요`
- [ ] **Step 2:** FAIL → **Step 3:** 구현 → **Step 4:** PASS, 캡처를 눈으로 확인 → **Step 5:** 커밋 `실시간 방: 화면`

### Task 6: 모든 기술 보이기

**Files:** Create `js/live_fx.js`, `tools/live/skills.test.cjs` · Modify `js/live.js`, `js/render.js`(목록에 상대 것 더하기)

**Interfaces — Produces:** `lfOut()`(이번 걸음에 새로 생긴 `G.projs · zones · pz · tw · sum · traps · smoke · fx · efx · awkFx`를 골라 보냄), `lfIn(o)`, `lfStep(dt)`, `lfDraw(list, cam, t)`. 말 `x{k,o}`. 받은 것은 `G.duel.live.gh`에만 두고 판정에는 안 쓴다.

- [ ] **Step 1: 실패하는 시험** — 기술표를 돌며 자동으로:
  - 세 캐릭터 × (기본 + 갈래 둘)의 평타 · A · S · D · F · 뽑기 스킬 · 각성기를 하나씩 써서 `두 화면 오류 0 · 체력 같음 · 효과가 있는 기술은 상대 화면에도 한 개 이상`
  - `신화 힘 18개를 끼고 30초 마구 눌러도 오류 0 · 체력 같음`
  - `묶기 · 끌기 · 독 · 느려짐이 맞는 쪽에 걸리고, 피하면 안 걸려요` · `각성기는 0.9초 예고 뒤, 최대 체력 35%까지`
  - `상대가 1초에 말 500개를 보내도 안 멈춰요`
- [ ] **Step 2:** FAIL 목록을 기록 → **Step 3:** 구현. 상대 효과는 상대 직업의 색 · 그림으로 그린다. 한 번에 상대 것은 120개까지. → **Step 4:** PASS → **Step 5:** 캡처를 한 장으로 모아 갈래마다 확인 → **Step 6:** 커밋 `실시간 방: 모든 기술`

### Task 7: 거친 인터넷과 전체 시험

**Files:** Create `tools/live/rough.test.cjs` · Modify `README.md`, `CLAUDE.md`(14-12 항목)

- [ ] **Step 1:** 자동으로 누르는 두 게임이 경기를 끝까지: 늦음 50±30ms · 200±100ms · 잃음 5% · 20%, 씨앗 여섯. `끝남 · 승패 같음 · 마지막 체력 같음 · 오류 0`
- [ ] **Step 2:** 한 경기에 보낸 양 ≤ 3MB
- [ ] **Step 3:** 전체: `sh tools/live/run.sh` · `sh tools/duel/run.sh` · `cd server && npm test` · `cd server-rooms && npm test` → 실패 0. `node tools/test/{village,records,slots,selui,load,deco}.js` → 이 가지를 시작할 때와 같은 결과
- [ ] **Step 4:** 안내 글을 고치고 커밋 `실시간 방: 거친 인터넷 시험 · 안내`

### Task 8: 올리기 (하나씩 물어보고)

- [ ] **Step 1:** 물어보고 → 진짜 중계 열쇠를 만들어 비밀 값으로만 넣고 `dungeon-breaker-rooms` 배포. 경매장 배포 번호가 그대로인지 확인.
- [ ] **Step 2:** 공개 게임을 안 바꾸고 두 기기로 해 볼 방법으로 사용자와 친구가 진짜 한 경기.
- [ ] **Step 3:** 물어보고 → GitHub 사이트와 Claude 링크에 공개. 사이트에서 오류가 없는지 확인.
- [ ] **Step 4:** 되돌리기: 게임의 `LIVE_URL`을 비우면 실시간 탭만 사라진다. 이것이 되는지 Task 5 시험에 넣는다.
