# 진짜 효과음 · 기합 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 코드로 만든 전자음을 ElevenLabs 효과음 약 30개로 바꾸고, 세 캐릭터에 Typecast 한국어 기합(캐릭터마다 10개)을 넣어요.

**Architecture:** 생성 스크립트(`tools/snd/`)가 API로 mp3를 받아 `art/snd/raw/`에 두고, 빌드 스크립트가 ffmpeg로 다듬어 base64로 `js/snd_data.js`(`SND_DATA`)에 담아요(file://에서도 돌게). `js/snd.js`가 첫 소리 켜기 때 모두 풀어(`SND`) `playSnd` · `voice`로 틀고, `sfx(k)`는 표본이 있으면 표본, 없으면 지금 전자음(`synth`)을 내요.

**Tech Stack:** Web Audio(`decodeAudioData` · `AudioBufferSourceNode`), Python 3 + ffmpeg, ElevenLabs `POST /v1/sound-generation`, Typecast `POST /v1/text-to-speech`(model `ssfm-v30`, language `kor`), Playwright 시험.

**Spec:** `docs/superpowers/specs/2026-12-18-sound-voice-design.md`

## Global Constraints

- 무료 플랜 → 비상업용 · 출처 표기: README와 설정 창에 "소리: ElevenLabs · Typecast".
- ElevenLabs 남은 크레딧 2,933(1월 9일 다시 채움) — 효과음은 한 번씩만 뽑고, 다시 뽑기는 사용자가 듣고 고를 때만.
- 메뉴 클릭음 `coin` · `deny`와 짧은 노래 `open` · `clear`는 전자음 그대로.
- 평타에는 목소리 없음. 스킬 · 각성기에만(각성기는 늘). 맞을 때는 가끔만.
- 다른 게임의 목소리 · 대사 · 소리를 흉내 내지 않아요. 프롬프트에 다른 게임 이름을 쓰지 않아요.
- 커밋 전 `rm -f _fuzz.html`. 커밋 끝 줄: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` · `Claude-Session: https://claude.ai/code/session_01KBo1tesCzavUXjkWQDeH6k`.
- 시험은 하나씩 따로 돌려요(10분 제한).

## Review Focus

1. 소리를 아직 못 풀었을 때(첫 클릭 직후 · 데이터가 깨졌을 때) `sfx`가 조용해지지 않고 전자음이 나야 해요. → Task 2 시험 `play fallback`.
2. 여러 타 스킬 · 연타 중 목소리가 겹쳐 쌓이지 않아야 해요(앞 목소리가 끝나기 전 새 목소리면 앞을 끊거나 안 냄). → Task 3 시험 `voice gap` · `voice cut`.
3. 소리 전체 끄기 · 효과음 0이면 표본 · 목소리도 안 나야 해요. → Task 2 시험 `play mute`.
4. 데이터 파일이 커져 처음 열기가 느려지지 않게: `js/snd_data.js` 1.4MB 이하. → Task 1 시험 `data size`.
5. 탑 · 체험 · 시험 던전에서도 목소리 규칙이 같아요(클리어 한마디는 던전 클리어 · 전직 완료에만). → Task 3 시험 `voice win`.

---

### Task 1: 효과음 만들기 · 데이터 파일

**Files:**
- Create: `tools/snd/sounds.json`(목록), `tools/snd/gen.py`(API로 받기), `tools/snd/build_snd.py`(다듬기 · base64), `art/snd/raw/*.mp3`, `js/snd_data.js`
- Test: `tools/test/snd.js` 부분 `data`

**Interfaces:**
- Produces: `SND_DATA: { [key: string]: string }` (base64 mp3, 접두어 없음). 효과음 키(변형은 `hit1`·`hit2`처럼 끝 숫자):
  `swing`(아렌 · 세린 무거운 베기) · `swingM`(무진 빠른 베기) · `stab` · `draw` · `shoot` · `hit`(2) · `heavy` · `crit` · `arrowhit` · `hurt` · `jump` · `dodge` · `edie` · `roar` · `thud` · `block` · `charge` · `wave` · `flash` · `awkboom` · `potion` · `lvup` · `gate` · `door` · `ham` · `fsucc` · `fgreat` · `ffail` · `fbreak` · `card` · `rare`.
- `sounds.json`: `{ "sfx": { "<key>": { "p": "<영어 프롬프트>", "d": <초>, "vol": <0~1.5> } }, "voice": { ... Task 3 } }`.
- `gen.py sfx [키...]`: 없는 파일만 받음(`--force`로 다시). `build_snd.py`: raw → ffmpeg(앞뒤 무음 −45dB 자르기, 끝 30ms 페이드, 모노 · 22050Hz · 48kbps mp3) → `js/snd_data.js` 한 줄 `const SND_DATA = {...};` + 키 순서 고정, 그리고 `const SND_VOL = {...}`(sounds.json의 vol).

- [ ] **Step 1: 시험 뼈대 + `data` 부분.** `tools/test/snd.js`(polish.js처럼 `_fuzz.html` · 부분 인자 `data,play,voice,hooks`). 단언: 위 효과음 키마다 `SND_DATA[k] || SND_DATA[k + '1']`가 있음; `JSON.stringify(SND_DATA).length <= 1_400_000`; `SND_VOL`이 객체.
- [ ] **Step 2: 실패 확인** — `SND_DATA is not defined`.
- [ ] **Step 3: `sounds.json` 쓰기 → `python3 tools/snd/gen.py sfx` → `python3 tools/snd/build_snd.py`.** 프롬프트는 "short ... game sound effect, no music, no voice" 꼴, 길이: 베기 · 타격 · 점프 · 회피 0.5, 활 · 카드 0.6, 치명 · 적 쓰러짐 · 망치 · 문 0.8, 실패 · 물약 1.0, 포효 · 기 모으기 · 각성기 · 레벨업 · 성공 · 파괴 · 희귀 1.5, 대성공 2.0. 받은 뒤 `ffprobe`로 길이 > 0 · 무음 아님(`volumedetect` max > −30dB) 확인. 크레딧은 받기 전후 `GET /v1/user/subscription`으로 적어 둬요.
- [ ] **Step 4: 통과 확인** — `node tools/test/snd.js data` → `ERRORS []`.
- [ ] **Step 5: 커밋** "효과음 만들기: ElevenLabs 표본 · snd_data.js".

### Task 2: 소리 틀기 · 효과음 자리

**Files:**
- Create: `js/snd.js` (index.html에서 `audio.js` 다음에 `snd_data.js` → `snd.js`)
- Modify: `js/audio.js`(지금 `sfx` 몸통 → `synth(k)`, 새 `sfx(k)`), `js/game.js`(startMove · acts의 베기 키, hitEnemy 치명 · 화살, kill, 각성 마무리, 레벨업, 문 열림), `js/forge.js`(망치 · 결과 · 카드 · 희귀), `js/sprites.js`(`n_thrust` · `n_lance`에 `stab: 1`), `index.html`
- Test: `tools/test/snd.js` 부분 `play` · `hooks`

**Interfaces:**
- Consumes: `SND_DATA` · `SND_VOL`(Task 1), `AC` · `SFXG` · `soundOn`(audio.js).
- Produces: `SND: { [key]: AudioBuffer }`, `SND_GRP: { [base]: string[] }`(끝 숫자 뗀 이름 → 키들), `sndReady: Promise<number> | null`, `sndLoad() -> Promise<number>`(audioInit에서 한 번, 풀린 개수), `playSnd(base: string, o?: { vol?: number, rate?: number }) -> AudioBufferSourceNode | null`(무리에서 무작위 · 직전 것 피함 · 속도 ±4% 흔들기, SFXG로 연결, 없으면 null), `SFX_FALL: { [newKey]: string[] }`(audio.js: `swingM`·`stab`→`swing`, `crit`→`heavy`, `arrowhit`→`hit`, `edie`→`thud`, `awkboom`→`heavy`,`roar`, `ham`→`heavy`, `fsucc`→`clear`, `fgreat`→`clear`,`flash`, `ffail`→`block`,`deny`, `fbreak`→`roar`,`thud`, `card`→`coin`, `rare`→`clear`, `lvup`→`open`,`coin`, `gate`→`open`).
- `sfx(k)`: `!AC || !soundOn`면 끝 → `playSnd(k)`가 틀면 끝 → `SFX_FALL[k]`면 그 전자음들 → 아니면 `synth(k)`.
- 자리: 베기 `swingKey(m)` = `m.stab ? 'stab' : CH.id === 'mujin' ? 'swingM' : 'swing'`(startMove · acts 둘 다); hitEnemy 소리 = `crit ? 'crit' : m.shoot ? 'arrowhit' : strong ? 'heavy' : 'hit'`; `kill` → `edie`; 각성 마무리(`awkHit(AWK_FIN…)` 줄) → `awkboom`; 레벨업 줄 → `lvup`; 방 정리 "문이 열렸다" → `gate`; forge 망치 → `ham`, 결과 ok `fsucc` · great `fgreat` · fail/down `ffail` · break `fbreak`; 카드 뒤집기 → `card`; `g.r >= 2` 공개 → `rare`.

- [ ] **Step 1: `play` 부분.** 시험 안에서 `audioInit()` 뒤 `await sndReady`. 단언:
  - `play load`: 풀린 개수 === `Object.keys(SND_DATA).length`.
  - `play sample`: `AC.createBufferSource` · `AC.createOscillator`를 세는 감싸개로 `sfx('hit')` → 버퍼 1 · 오실레이터 0.
  - `play fallback`: `SND_GRP.hit` 비운 뒤 `sfx('hit')` → 오실레이터 ≥ 1; `sfx('crit')`(무리 비움) → 오실레이터 ≥ 1; `sfx('coin')` → 오실레이터 ≥ 1, 버퍼 0.
  - `play mute`: `soundOn = false` → `sfx('hit')` 버퍼 0.
  - `play vary`: `playSnd('hit')` 20번 → `hit1` · `hit2` 둘 다 나옴, 같은 것 연달아 없음.
- [ ] **Step 2: `hooks` 부분.** `window.sfx`를 감싸 키를 모아요. 단언: 아렌 평타 시작 → `swing`; 무진 → `swingM`; 아렌 `n_thrust` → `stab`; 세린 평타(화살) → `draw`; 치명(`critSure` 기술 · 무진 영검객 뒤 공격 등) → `crit`; 세린 화살 맞음 → `arrowhit`; 적 `kill` → `edie`; `gainXp`로 레벨업 → `lvup`; 방 정리 → `gate`; 각성 마무리 → `awkboom`; 대장간 결과 ok · great · fail · break → `fsucc` · `fgreat` · `ffail` · `fbreak`; 뽑기 카드 → `card`, 희귀 → `rare`.
- [ ] **Step 3: 실패 확인** — `playSnd is not defined` · `hooks`는 키가 옛 이름.
- [ ] **Step 4: 만들기.** 표본 크기는 `SND_VOL[key] ?? 1` × `o.vol ?? 1`.
- [ ] **Step 5: 통과 확인** — `node tools/test/snd.js data,play,hooks` → `ERRORS []`; `slots` · `tension` · `bfuzz` → `ERRORS []`/`ERR []`.
- [ ] **Step 6: 커밋** "효과음 틀기 snd.js · 새 소리 자리".

### Task 3: 기합

**Files:**
- Modify: `tools/snd/sounds.json`(`voice`), `tools/snd/gen.py`(`voice` · `cand`), `js/snd_data.js`(다시 빌드), `js/snd.js`(`voice`), `js/game.js`(startMove · 각성 시작 · hurtPlayer · gameOver · finish · 전직 완료)
- Create: `tools/snd/cand/*.mp3` → `tools/snd/cand_data.js`(후보 듣기 페이지용, 게임엔 안 넣음)
- Test: `tools/test/snd.js` 부분 `voice`

**Interfaces:**
- `sounds.json.voice`: `{ "<캐릭터>": { "id": "<Typecast voice_id>", "lines": { "sk1": ["하앗!", "angry", 1.6], ... } } }` — 줄 = [글, 감정, 세기]. 데이터 키 `v_<캐릭터>_<kind><n>`: kind `sk`(4) · `awk`(1) · `hurt`(2) · `die`(1) · `win`(1) = 9 + 스킬 하나 더 = 10이 되게 `sk` 4 · `hurt` 2 · `awk` · `die` · `win` · `job`(전직 완료 1).
- 대사(새로 쓴 짧은 말, 다른 작품 대사 아님):
  - 아렌(씩씩한 청년): sk 하앗! · 이얍! · 간다! · 베어 주마! / awk 이게 내 전력이다! / hurt 윽! · 크윽… / die 여기서… 끝인가… / win 좋아, 해냈어! / job 새로운 길이다!
  - 무진(낮고 차분): sk 흡. · 하! · 늦었다. · 베어낸다. / awk 그림자 속으로 사라져라. / hurt 큭. · …칫. / die …아직… / win 끝났군. / job 이 칼, 더 날카로워졌군.
  - 세린(맑은 여자): sk 하앗! · 거기! · 에잇! · 놓치지 않아! / awk 바람이여, 꿰뚫어라! / hurt 아얏! · 윽… / die 미안… 더는… / win 해냈다! / job 화살이 더 멀리 닿을 것 같아!
- 목소리 고르기: 캐릭터마다 후보 3명(Typecast v2 목록에서 한국어 이름 · 성별 · `young_adult`/`middle_age`, 감정 `angry` 있음)에게 `sk1` · `awk` 두 줄 → `tools/snd/cand/`. 게임엔 첫 후보로 넣고, 사용자가 듣고 고르면 `id`만 바꿔 `gen.py voice --force <캐릭터>`.
- Produces: `VOICE = { gap: 1.1, hurtP: .35, last: -9, src: null, prev: '' }`, `voice(kind: 'sk'|'awk'|'hurt'|'die'|'win'|'job') -> boolean`. 시간은 `performance.now() / 1000`.
  - `sk` · `hurt`: `now - VOICE.last < VOICE.gap`이면 안 냄; `hurt`는 `Math.random() < VOICE.hurtP`일 때만.
  - `awk` · `die` · `win` · `job`: 늘 냄, 앞 목소리(`VOICE.src`)를 끊음(`stop()`).
  - 같은 kind 안에서 직전 키는 피함. 표본이 없으면 false(전자음 없음).
- 자리: startMove에서 `m.skill`이면 `voice('sk')`(평타 · 대시 공격 · 잡기 등 `skill` 없는 건 안 냄); 각성 시작 → `awk`; hurtPlayer의 `sfx('hurt')` 옆 → `hurt`; gameOver → `die`; finish(던전 클리어) → `win`; 전직 완료(`G.result = { job: b }` 줄) → `job`. 탑 층 돌파 · 체험 방은 `win` 없음.

- [ ] **Step 1: `voice` 부분.** `window.playSnd`를 감싸 키를 모아요. 단언:
  - `voice data`: 세 캐릭터 × 키 10개가 `SND_DATA`에 있음.
  - `voice basic`: 아렌 평타 `startMove` → `v_` 키 없음.
  - `voice skill`: 스킬 → `v_aren_sk` 하나; 바로 다른 스킬 → 그대로 하나(`voice gap`); `VOICE.last -= 2` 뒤 → 둘.
  - `voice cut`: 스킬 목소리 직후 각성 → `v_aren_awk1`, 앞 소스 `stop` 불림.
  - `voice hurt`: `Math.random = () => 0` → `hurt` 남; `() => .99` → 안 남.
  - `voice win`: `finish()` → `win`; `gameOver()` → `die`; 무진 · 세린도 각자 키(`v_mujin_…` · `v_serin_…`); 탑 층 돌파 → `win` 없음.
- [ ] **Step 2: 실패 확인** — `voice is not defined`.
- [ ] **Step 3: 후보 · 기합 받기 · 다시 빌드 · `voice` 만들기 · 자리 걸기.** Typecast 크레딧을 전후로 적어요(`GET /v1/users/me/subscription`).
- [ ] **Step 4: 통과 확인** — `node tools/test/snd.js` → `ERRORS []`; `job` · `awk` · `bfuzz` → 통과.
- [ ] **Step 5: 커밋** "기합: Typecast 목소리 · voice()".

### Task 4: 출처 · 듣기 페이지 · 마무리

**Files:**
- Modify: `js/opt.js`(설정 창 오른쪽 위 작은 글 "소리: ElevenLabs · Typecast"), `README.md`(소리 절 · 출처), `CLAUDE.md`(11-3 줄 · 시험 `snd` 줄)
- Create: `tools/snd/listen.html`(모든 효과음 · 기합 · 목소리 후보를 눌러 듣는 페이지) → 새 아티팩트(나만 보기)
- Test: `tools/test/snd.js` 부분 `credit`(`__cap(() => drawOpt(1))`에 `ElevenLabs` · `Typecast`)

- [ ] **Step 1: `credit` 단언 쓰고 실패 확인 → 출처 글 넣고 통과.**
- [ ] **Step 2: 듣기 페이지** — `js/snd_data.js` · `tools/snd/cand_data.js`를 읽어 버튼 줄(효과음 / 캐릭터별 기합 / 목소리 후보). 아티팩트로 만들어 링크를 사용자에게.
- [ ] **Step 3: 시험 하나씩** — `snd` · `slots` · `polish` · `tutbk` · `tension` · `gacha` · `bfuzz` · `job` → 모두 통과.
- [ ] **Step 4: 커밋 · 푸시, 게임 아티팩트에 `index.html` · `js/audio.js` · `js/snd.js` · `js/snd_data.js` · `js/game.js` · `js/forge.js` · `js/sprites.js` · `js/opt.js` 업데이트.**
- [ ] **Step 5: 사용자에게 듣기 페이지를 보여 주고 목소리 후보를 고르게 해요**(고르면 `id` 바꿔 다시 받기 · 다시 빌드 · 다시 업데이트).
