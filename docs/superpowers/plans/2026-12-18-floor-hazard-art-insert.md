# ⑨ 바닥 함정 그림 넣기 (2단계) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 받은 Gemini 그림 4장(`art/floor_src/floor_{lava,ice}_{long,round}.png`)으로 방 웅덩이(네모)와 잠깐 생기는 웅덩이(타원)를 도트 그림으로 그려요.

**Architecture:** 파이썬 스크립트가 그림을 도트 크기(1/6)로 줄이고 테두리 · 안쪽 무늬 · 모양 틀 · 둥근 그림을 한 장(`img/floor.png`)에 모아 좌표 · 자를 칸(`js/floor_data.js`)을 써요. `js/floor.js`가 웅덩이마다 처음 그릴 때 한 번 9조각으로 오프스크린 캔버스에 구워 두고(틀 → 안쪽 무늬 채우기 → 테두리 얹기), render.js의 `drawIce` · `drawLava`는 그림이 있으면 그걸 붙이고 그 위에 지금 움직임 효과를 얹어요. 그림이 없으면 지금 도형 그대로.

**Tech Stack:** Python 3 (PIL · numpy · scipy), 브라우저 캔버스 2D, Playwright 시험.

**Spec:** `docs/superpowers/specs/2026-12-18-floor-hazard-art-design.md`

## Global Constraints
- 밟는 범위 · 미끄러짐 · 화상 규칙은 바꾸지 않아요 (`onIce` · `onLava` · `G.ice` · `G.lava` 자료 그대로).
- 그림은 밟는 범위(네모 x0~x1 · y0~y1, 타원 r × 0.45r) 안에 그려요 — 범위보다 크게 번지지 않게.
- 그림이 없거나 로딩 전이면 지금 도형으로 그려요.
- 웅덩이마다 한 번만 굽고, 매 프레임엔 붙이기 + 움직임만.
- 저작권: 다른 게임 이름 · 그림을 넣지 않아요. 개인 정보는 바깥으로 보내지 않아요.
- 도트 좌표: `SC = 2/3` (논리 960×540 → 도트 640×360). 구운 캔버스는 도트 크기, 그릴 땐 `/SC`로 키워요(`imageSmoothingEnabled = false`).
- 커밋 전 `rm -f _fuzz.html`, 경로를 집어서 커밋, 푸시 `git -c push.negotiate=true push -q origin dungeon-breaker`.

## Review Focus
- 그림이 방에 들어간 뒤에 늦게 로딩됨 → 그 전엔 도형, 로딩 뒤엔 그림(굽기는 그때 한 번). Task 2 `late` 시험.
- 자를 칸보다 작은 웅덩이(앞으로 생길 작은 방 · 탑) → 오류 없이 그림 전체를 줄여 그림. Task 2 `tiny` 시험.
- 카메라가 움직여 웅덩이 일부만 화면에 → 위치가 `x0 - cam`에서 어긋나지 않음. Task 2 `draw` 시험이 cam ≠ 0에서 확인.
- 잠깐 웅덩이가 사라질 때 투명도(지금 규칙 `min(1, t/.25|.2, (life-t)/.8)`) 그대로. Task 2 `round` 시험.
- 뒤집힌 방(`flipRoom`)도 크기가 같아 같은 그림. Task 3 방 캡처에 b 방 포함.

---

### Task 1: 그림 자르기 스크립트 → `img/floor.png` + `js/floor_data.js`

**Files:**
- Create: `tools/art/floor_build.py`
- Create (생성물): `img/floor.png`, `js/floor_data.js`
- Create: `tools/test/floor.js` (이 태스크에선 `data` 부분만)
- Modify: `index.html` (`js/floor_data.js`를 `js/render.js` 앞에)

**Interfaces:**
- Produces: `FLOOR_DATA = { img: 'img/floor.png', lava: K, ice: K }`, 여기서 `K = { rim: R, mask: R, pat: R, L, R: <int>, b0, b1, round: [R, R, R] }`, `R = [x, y, w, h]` (아틀라스 도트 좌표). `rim` · `mask`는 같은 크기(긴 그림 줄인 것), `L` · `R`은 왼쪽 · 오른쪽 끝 조각 폭, `b0..b1`(b1 제외)은 세로로 되풀이할 가운데 줄, `pat`은 이미 2×2 뒤집어 붙인 안쪽 무늬(그냥 repeat해도 이음매 없음), `round`는 폭 48 · 80 · 120 도트, 높이 = round(폭 / 2.22).

- [ ] **Step 1: 시험 먼저** — `tools/test/floor.js` (lava.js와 같은 틀: `_fuzz.html`, `pageerror` 모음, 마지막 줄 `ERRORS [...]`, 부분 고르기 `process.argv[2]` 쉼표 목록, 출력 `/tmp/db-test/floor/`). `data` 부분:
  - `typeof FLOOR_DATA === 'object'`, 두 종류 `lava` · `ice` 모두 `rim · mask · pat · round(3개)`가 있고 모든 조각이 아틀라스 크기 안.
  - `rim[2] === mask[2] && rim[3] === mask[3]`, `0 < L`, `0 < R`, `L + R < rim[2]`, `0 < b0 < b1 <= rim[3]`, `b1 - b0` 3~10.
  - 이미지가 로딩되면 `naturalWidth`가 0보다 큼.
  - `round[i][2]`가 48 · 80 · 120, `Math.abs(w / h - 2.22) < 0.1`.
- [ ] **Step 2: 돌려서 실패 확인** — `node tools/test/floor.js data` → `ERRORS` 줄에 `FLOOR_DATA` 없음 실패.
- [ ] **Step 3: `tools/art/floor_build.py <src 폴더> <저장소> <확인 폴더>` 만들기**
  - 자홍 빼기: 자홍과의 거리 `sqrt((r-255)² + g² + (b-255)²) > 110` = 그림, 가장 큰 덩어리만(Gemini ✦ 표시 · 작은 반짝이 빠짐), 구멍 메우기, 가장자리 번짐 없애려고 원본에서 3px 깎기(erosion), bbox로 자르기.
  - 줄이기: 미리 곱한 알파로 BOX 줄이기, 배율 1/6 (도트 크기 = 배경과 같은 640×360 격자), 알파 ≥ 128만 남김(딱딱한 알파).
  - 테두리 나누기: 용암 = 회색 돌(`max-min < 70 && 밝기 < 120` 또는 `밝기 < 60`), 얼음 = 눈(`min > 190 && b - r < 45`); 바깥과 이어진 것만 + 바깥에서 2px 안은 모두 테두리 + 1px 닫기 + 6px 미만 구멍 메우기. `rim` = 테두리 픽셀만(나머지 투명), `mask` = 모양 전체 흰색.
  - 자를 칸: `L` = 왼쪽에서 처음으로 위 · 아래 가장자리가 가운데 절반의 중앙값에서 ±1 안에 드는 열, `R`도 오른쪽에서 같게. `b0..b1` = 왼쪽 끝 x가 (최솟값 + 1) 이하이고 오른쪽 끝 x가 (최댓값 − 1) 이상인 가운데 쪽 이어진 줄(3~10줄로 자름, 모자라면 가운데 줄 ±1).
  - 안쪽 무늬: 가운데 열(`L` ~ `w−R`) 중 위 · 아래 테두리 안쪽 줄만, 폭 64 창 가운데 아주 밝은 점(안쪽 밝기 95% 값 + 10 넘는) 수가 가장 적은 창 → 2×2로 뒤집어 붙임.
  - 둥근 그림: 같은 자홍 빼기 · bbox, 폭 48 · 80 · 120, 높이 = round(폭/2.22)로 줄임(얼음 둥근 그림은 원래 3.46:1이라 세로로 늘어남 — 밟는 타원을 덮게).
  - 아틀라스: 조각을 세로로 1px 띄워 쌓음. `js/floor_data.js`에 `// 만든 스크립트: tools/art/floor_build.py` 머리말 + `const FLOOR_DATA = {...};`. 확인 폴더에 4배 확대 확인 그림 `check_floor.png`.
- [ ] **Step 4: 돌리기** — `python3 tools/art/floor_build.py art/floor_src . /tmp/db-test/floor_build` → 요약 줄(종류별 크기 · L · R · b0 · b1)이 나오고 확인 그림을 한 장으로 봐요 (테두리에 자홍 테 없음, 얼음 눈 테두리 끊김 적음).
- [ ] **Step 5: `index.html`에 `<script src="js/floor_data.js"></script>`를 `js/render.js` 앞에** 넣고 `node tools/test/floor.js data` → `ERRORS []`.
- [ ] **Step 6: 커밋** — `git add -- tools/art/floor_build.py img/floor.png js/floor_data.js tools/test/floor.js index.html art/floor_src && git commit -m "⑨ 바닥 함정 그림 자르기 · floor.png" -- <같은 경로>`

### Task 2: 굽기 · 그리기 (`js/floor.js`) + render.js 연결

**Files:**
- Create: `js/floor.js` (index.html에서 `js/render.js` 바로 다음)
- Modify: `js/render.js` (`drawIce` · `drawLava`)
- Modify: `tools/test/floor.js` (`bake · draw · late · tiny · round · fallback` 부분)

**Interfaces:**
- Consumes: Task 1의 `FLOOR_DATA`.
- Produces:
  - `FLOOR = { img: Image, bakes: 0 }`, `floorReady() -> bool` (이미지 complete && naturalWidth > 0).
  - `floorBake(kind: 'lava'|'ice', Wa: int, Ha: int) -> HTMLCanvasElement` — 크기 정확히 Wa×Ha 도트, 호출마다 `FLOOR.bakes++`.
  - `floorPool(kind, q, cam, a) -> {x, y, w, h} | null` — 그림으로 그렸으면 그린 자리(논리 좌표), 못 그렸으면(로딩 전) null. 네모 웅덩이는 `q._fb`(구운 캔버스)를 한 번만 만들어 두고 씀; 둥근 웅덩이는 `round` 중 그릴 폭(도트)과 비율이 가장 가까운 것을 2r × 0.9r에 맞춰 그림. 투명도 `a`는 그대로 `globalAlpha`.
- `floorBake` 순서 (모두 같은 9조각 배치 `slice9(g, src, Wa, Ha)`: 열은 `[0,L)` · 가운데 `[L, w−R)`를 좌우 뒤집어 번갈아 되풀이 · `[w−R, w)`; 줄은 `[0,b0)` · `[b0,b1)`을 위아래 뒤집어 번갈아 되풀이 · `[b1, h)`):
  1. `slice9(mask)` → 모양 틀.
  2. `globalCompositeOperation = 'source-atop'`, `createPattern(pat 조각, 'repeat')`로 전체 채움.
  3. `source-over`로 `slice9(rim)`.
  - `Wa < L + R + 2` 또는 `Ha < b0 + (h − b1)`이면 9조각 대신 rim 위치의 긴 그림 전체를 Wa×Ha로 줄여 그림(틀 → 무늬 → 테두리 같은 순서, 늘리기만 다름).
- render.js: `drawIce` · `drawLava`에서 웅덩이마다 `const fr = floorPool('ice'|'lava', q, cam, a)`; `fr`이 있으면 도형 채우기 · 선 대신 그림, 움직임 효과는 안쪽으로 줄인 길(네모: `roundRect(fr.x + 8, fr.y + 7, fr.w − 16, fr.h − 14, 12)`, 타원: `ellipse(..., q.r * .78, q.r * .45 * .7)`)로 clip해서 지금처럼 그림. `fr`이 없으면 지금 코드 그대로.

- [ ] **Step 1: 시험 먼저** (`tools/test/floor.js`):
  - `bake`: 용암 방 `l2`(웅덩이 2개)에 들어가 1.5초 → `FLOOR.bakes === 2`, 그 뒤 1초 더 → 여전히 2. 각 `q._fb.width === Math.round((q.x1 - q.x0) * SC)`, `height === Math.round((q.y1 - q.y0) * SC)`. 구운 캔버스 픽셀: 가운데 5×5 알파 모두 255, 왼쪽 위 모서리(0,0) 알파 0.
  - `draw`: `G.cam`을 0이 아닌 값으로 두고 `floorPool('lava', q, G.cam, 1)` → `x === Math.round((q.x0 - G.cam) * SC) / SC`(±1), `w === q.x1 - q.x0`(±1), `y === q.y0`(±1), `h === q.y1 - q.y0`(±1). 화면 캡처에서 웅덩이 가운데 픽셀이 용암 색(r > 150, r > g > b).
  - `late`: `FLOOR.img`를 새 Image(빈 src)로 바꾸고 방에 다시 들어가 0.5초 → `bakes` 그대로 · 오류 없음(도형으로 그림); 원래 이미지로 되돌리면 0.5초 뒤 `bakes`가 웅덩이 수만큼 늘어남.
  - `tiny`: `floorBake('lava', 20, 12)` · `floorBake('ice', 40, 30)` → 크기 맞고 오류 없음.
  - `round`: `lavaSpot(500, 400, 60, 5)` 뒤 `floorPool('lava', q, 0, .5)` → `w === 120`(±1), `h === 54`(±1), 가운데 x 500 · y 400(±1).
  - `fallback`: `floorReady`가 false일 때 `floorPool`이 null.
  - 얼음 방 `i1` · `i3`도 `bake`와 같은 확인.
- [ ] **Step 2: 실패 확인** — `node tools/test/floor.js bake,draw,late,tiny,round,fallback` → `floorPool is not defined` 계열 실패.
- [ ] **Step 3: `js/floor.js` 만들고 index.html에 추가, render.js 연결** (위 Interfaces 그대로).
- [ ] **Step 4: 통과 확인** — `node tools/test/floor.js` → `ERRORS []`.
- [ ] **Step 5: 커밋** — `git commit -m "⑨ 바닥 함정 그림 그리기 (9조각 굽기)" -- js/floor.js js/render.js index.html tools/test/floor.js`

### Task 3: 방마다 캡처 · 회귀 시험 · 문서 · 올리기

**Files:**
- Modify: `tools/test/floor.js` (`shots` 부분)
- Modify: `README.md`, `CLAUDE.md`

- [ ] **Step 1: `shots` 부분** — 얼음 `i1 i2 i3 i4`, 용암 `l1 l2 l3 l4 l5` · 보스 방, 뒤집힌 방 하나(`id`가 `b`로 끝나는 것이 지도에 있으면)를 들어가 적 없애고 캡처 `/tmp/db-test/floor/<id>.png`; 잠깐 웅덩이 캡처(`iceSpot` · `lavaSpot` 몇 개) `spots_ice.png` · `spots_lava.png`. 필요한 방이 지도에 없으면 `{...DUNGEON.rooms.find(...), cleared:false, visited:false}`를 `G.rooms`에 넣고 `enterRoom`.
- [ ] **Step 2: 돌려서 캡처를 한 장으로 모아 봐요** — 테두리가 범위 안, 이음매가 거슬리지 않음, 움직임 효과 색이 어울림. 거슬리면 inset · 효과 세기만 조정(규칙 · 범위는 그대로).
- [ ] **Step 3: 회귀** — 하나씩: `node tools/test/lava.js`, `node tools/test/rmap.js`, `node tools/test/tower.js`, `node tools/test/polish.js`, `node tools/test/bfuzz.js` → 모두 `ERRORS []` / `ERR []`.
- [ ] **Step 4: 문서** — README 파일 표에 `js/floor.js` · `js/floor_data.js` · `img/floor.png`, CLAUDE.md 11-4 줄에 "그림 넣음 · 스크립트 · 시험 `floor`", 시험 목록에 `floor`, 다음 할 일 ⑩.
- [ ] **Step 5: 커밋 · 푸시** — `rm -f _fuzz.html`, 경로 집어 커밋, 푸시.
- [ ] **Step 6: 게임 아티팩트 갱신** — `list_files` 뒤 `publish_files`로 `index.html` · `js/floor.js` · `js/floor_data.js` · `js/render.js` · `img/floor.png`만.
