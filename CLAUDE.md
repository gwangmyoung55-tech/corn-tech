# 던전 브레이커 · 작업 안내 (Claude용)

HTML5 캔버스 2D 횡스크롤 벨트스크롤 액션 RPG. 빌드 없이 `index.html`이 `js/*.js`를 일반 `<script>`로 불러요 (전역 공유, 모듈 아님).
게임 내용(조작 · 스킬 · 던전 · 전직 · 장비)은 `README.md`에 있어요. 여기는 일하는 방법만 적어요.

## 꼭 지킬 것
- **사용자에게는 한국어로, 쉽고 친근하게** 보고해요.
- **저작권:** 다른 게임(특히 던전앤파이터)의 캐릭터 · 그림 · 이름을 베끼지 않아요. 장르 표현 "2D 횡스크롤 벨트스크롤 액션 RPG"만 써요. 그림 요청서에도 다른 게임 이름 · 그림을 넣지 않아요.
- 사용자 이메일 등 개인 정보는 바깥 서비스로 보내지 않아요.

## 토큰 아끼기
- `js/sheets.js`는 아주 긴 JSON 한 줄이에요. **grep/cat으로 통째로 띄우지 말 것.** 필요하면 python으로 JSON을 읽어 필요한 키만 출력해요.
- 큰 파일(`render.js` · `game.js` · `sprites.js`)은 `grep -n`으로 위치를 찾고 `sed -n`으로 그 부분만 봐요.
- 그림 확인은 여러 장을 한 장으로 모아서(PIL) 한 번만 봐요. 테스트 결과는 마지막 줄(`ERRORS []`)만 봐요.

## 구조
| 파일 | 내용 |
|---|---|
| `js/config.js` | 캐릭터 · 적 · 던전 수치 |
| `js/sprites.js` | 프레임 도우미, 캐릭터 동작(MOVES), 전직 갈래(JOBS), 각성(AWK), `drawFx` |
| `js/sheets.js` | `SHEETS`(주인공) · `ESHEETS`(적) · `FXS`(fx.png) · `EFXS`(efx.png) 좌표 |
| `js/game.js` | 전투 · 판정 · 상태 |
| `js/render.js` | 그리기 (주인공은 `jobFrame(heroFrame(...))`) |
| `js/save.js` | 저장, `heroFrame`, `drawHeroSprite` |
| `js/town.js` | 마을 · 대장간(낀 장비 강화) · 수련장 · 상점 |
| `js/select.js` | 캐릭터 고르기 · 만들기 · 지우기 (`SEL`, `goSelect()`) |
| `js/records.js` | 업적(`ACH`) · 도감(`BOOK`) 규칙 · 세기 · 알림 · 마을 '기록' 탭 (save.js보다 먼저 읽혀요) |
| `js/story.js` | 이야기 글(`STORY`) · 대화창(`TALK`) · 엔딩(`ENDING`) · 다시 보기 목록 |
| `js/quest.js` | 의뢰판(`QK` · `qEvent` · 도장) · 오늘의 던전(`startDaily` · `DRULES`) · 마을 '의뢰' 탭 (records.js 다음) |
| `js/opt.js` · `js/music.js` | 설정 메뉴(`OPT`, `db_opt`) · 배경음악(`SONGS`, `sceneSong()`) |
| `js/rift.js` · `js/brain.js` · `js/riftfx.js` | 균열 난이도: 숫자 · 몬스터 · 정예 특성 · 조각(config 다음) / 공통 두뇌 `tgtOf(e)` · 버릇 · 보스(myth 다음) / 아우라 · 신호 그리기(floor 다음) |
| `js/floor.js` · `js/floor_data.js` | 바닥 함정 그림(용암 · 빙판) 굽기 · 그리기, 조각 좌표 |
| `img/` | 아틀라스 PNG, 배경, 컷인(`cut_<캐릭터>[_<갈래>].png`) |
| `docs/` | Gemini 그림 요청서 PDF |
| `art/ref/` | 그림 요청 때 첨부하는 참고 시트 |
| `tools/test/` | Playwright 테스트 (아래) |
| `tools/art/` | 그림 넣을 때 쓴 파이썬 스크립트 (참고용, 아래) |

- 논리 해상도 960×540, 도트 그림은 640×360 (`SC`).
- 프레임 좌표: `[x, y, w, h, ax, ay]` (ax, ay = 발밑 기준점).
- 동작의 `hits · shoot · go · inv · charge.loop · tpF · rain` 칸 번호는 **1부터** 세요.
- 프레임 도우미: `all(id,row)`, `fr(row, i, [i,-1])`([i,-1]은 좌우 뒤집기), `rowOr`, `rowPick`, `curJob()`, `jobIs()`.
- 갈래 스킬은 `SHEETS[id][row]`가 있을 때만 새 그림을 쓰고, 없으면 기존 그림을 빌려 써요 (`...(SHEETS.aren.wind_F ? {...} : {...})`).
- 석궁사 기본 동작은 `JOB_ROWS` + `jobFrame()`이 `xbow_<row>` 줄로 바꿔 그려요.

## 그림 넣는 순서 (Gemini 그림, 자홍색 #FF00FF 배경)
1. 받은 그림을 작업 폴더에 png로 저장해요.
2. 자홍색 배경 제거(keymask) → 칸 나누기 → 대기 키에 맞춰 줄이기 → 아틀라스 아래에 붙이기 → `sheets.js` 갱신.
   `tools/art/`의 `segment.py`(keymask · 칸 나누기) · `build.py`(resize) · `build9.py`(주인공 갈래 줄) · `efxbuild.py`(효과) · `cuts10.py`(컷인 300px 높이) · `ebuild9.py`(적) · `bgbuild9.py`(배경)를 참고해요.
   **경로가 예전 작업 폴더로 박혀 있어요.** 쓰기 전에 경로를 고쳐요. `build9.py`는 갈래 줄을 붙이기 전 아틀라스 백업에서 시작하는 방식이라, 새 대화에서는 지금 아틀라스 끝에 줄을 덧붙이는 식으로 바꿔 써요.
3. 확인용 줄 그림(lineup)을 한 장으로 보고, `sprites.js`에서 칸 번호를 맞춰요.
4. Gemini가 칸 수를 틀리거나 다른 캐릭터를 그리는 일이 잦아요. 다른 캐릭터면 넣지 말고 사용자에게 알려요. 칸이 모자라면 칸을 되풀이 · 뒤집어 이어 붙여요.

## 테스트 (`tools/test/`, 출력은 /tmp/db-test/)
`node tools/test/<이름>.js` — 모두 마지막 줄이 `ERRORS []` / `ERR []`면 통과.
- `tower` 도전의 탑
- `forge` 대장간 강화
- `shop` 장비 상자 · 주문서 · 강화 축복
- `gacha` 스킬 뽑기 · 칸 바꾸기 · 새 부품 · 새 스킬 (부분만: `node tools/test/gacha.js skills,budget`, 한 캐릭터만: `ONLYC=serin`). FAIL이 있어도 exit 0이니 마지막 줄을 봐요.
- 시험은 하나씩 따로 돌려요 (한 명령에 다 묶으면 10분 시간 제한에 걸려요).
- `gear2` 장비 확장(7칸 · 신화 · 세트 · 전설) · `mythfuzz` 신화 힘 마구 누르기
- `rmap` 무작위 지도 · 안개 · 정예
- `rift` 균열 (부분만: `node tools/test/rift.js save,lock,diff,drop,mon,brain,habit,elite,boss,set,shard,ui,shots`, 캡처 /tmp/db-test/rift/) · `rift2` 균열 2단계 광산 · 성채 (부분만: `node tools/test/rift2.js open,mon,burrow,scatter,roll,combo,volley,heal,boss,set,shop,book,shots`, 캡처 /tmp/db-test/rift2/) · `rift3` 균열 3단계 얼음 · 용암 · `riftfuzz` 균열 다섯 던전 오래 돌리기 (`[방마다 누를 횟수=45] [던전 번호들]`, `45 0,1,2` · `45 3,4`로 나눠서, `ERR []`)
- `polish` 화면 다듬기: 끝 화면 글자 겹침 · 보스 막대 vs 위 HTML 버튼(픽셀 비교) · 마을 창 글자 잘림 · 겹침 · 새 캐릭터 첫 탭 (부분만: `node tools/test/polish.js end,boss,town,tab`). 캔버스 픽셀을 읽으려고 `--allow-file-access-from-files`로 띄워요.
- `slots` 캐릭터 칸 · 만들기 · 지우기 · 설정 · 음악
- `tutbk` 조작 안내 · 저장 백업 (부분만: `node tools/test/tutbk.js save,tut,bk`)
- `snd` 효과음 · 기합 (부분만: `node tools/test/snd.js data,play,hooks,credit,voice`)
- `floor` 바닥 함정 그림 (부분만: `node tools/test/floor.js data,bake,draw,late,tiny,round,fallback,shots`)
- `selui` 캐릭터 고르기 화면 꾸미기 (부분만: `node tools/test/selui.js rec,fit,lift,click,emblem,pose,shots`, 캡처 /tmp/db-test/selui/)
- `records` 업적 · 도감 · 이야기 (부분만: `node tools/test/records.js save,count,ach,toast,tab,title,fitach,book,fitbook,talk,enter,boss,ending,replay,fittalk,shots`, 캡처 /tmp/db-test/records/)
- `quest` 의뢰판 · 오늘의 던전 · 1장 끝 (부분만: `node tools/test/quest.js save,roll,event,claim,stamp,lv40,daily,rules,score,replay,nostory,tab,fit,ch1,ach31,shots`, 캡처 /tmp/db-test/quest/)
- 새 캐릭터를 만들어 던전에 들어가는 시험은 이야기 창이 떠요 — 이야기를 볼 게 아니면 `newGame()` 뒤 `TALK = null`로 닫아요 (씨앗 칸은 이야기를 다 본 상태라 괜찮아요).
- 저장은 캐릭터 칸 방식(`SAVE.slots`, `SAVE.cur`, `slot()`)이에요. 시험은 `localStorage.clear()` 뒤 `db_test_seed`를 넣어 아렌 · 무진 · 세린 칸 3개를 만들어 써요.
- `load` 화면 불러오기 · `job` 전직 · `airsk` 공중 스킬 · `grab` 잡기 · `bfuzz` 갈래별 마구 누르기 · `fuzzg` 오래 돌리기 · `px1` · `phase` 보스 단계
- `jobart.js <캐릭터> <갈래> <키들>` 예: `node tools/test/jobart.js serin xbow ZASDF` → 스킬 화면 캡처
- `jobar.js <캐릭터> ,<갈래>,<갈래>` → 스킬별 피해 · 순환 측정 (밸런스 확인)
- 테스트는 `_fuzz.html`을 만들어요. **커밋 전에 꼭 `rm -f _fuzz.html`.**

## 마무리 순서 (작업 하나 끝날 때마다)
```bash
cd /home/user/dungeon-breaker && rm -f _fuzz.html && git add -A && git commit -qm "<한국어 요약>" && git -c push.negotiate=true push -q origin master:dungeon-breaker
```
- 로컬 `master` → 원격 브랜치 `dungeon-breaker`로 올려요. 커밋 메시지 끝에는 시스템이 알려 주는 Co-Authored-By 줄을 붙여요.
- zip: `cd /home/user && rm -f dungeon-breaker.zip && zip -qr dungeon-breaker.zip dungeon-breaker -x "*/.git/*" "*.webp" "*/_fuzz.html" "*/tools/*"`
- 게시: 아티팩트 slug `93588397-3e69-40ab-b2bb-816ea8bf37c2` (제목 "던전 브레이커", 나만 보기). `get_artifact`로 지금 버전을 확인하고 `publish_files`로 **바뀐 게임 파일만** 올려요 (tools/ · docs/ · art/는 올리지 않아요).
- 그 다음 사용자에게 한국어로 짧게 보고해요.

## 지금 상태 (2026-12-20)
- 캐릭터 3명(아렌 · 무진 · 세린) × 전직 갈래 2개 = 6갈래. 모든 갈래의 스킬 그림 · 각성 컷인이 들어갔어요.
- 던전 5곳: 고블린 숲 · 버려진 광산 · 흑철 성채 · 얼음 동굴 · **용암 심연**(9-1, 난이도 보통 · 어려움 · 지옥).
- 9-1 용암 심연: 용암 웅덩이(`lava`) · 화상(`burn`, `burnP`) · 용암 분출(`vent`, 영역 `erupt`) · 적 5종 + 화염 군주(`PHASES.flamelord`: 불기둥 행진 · 용암 해일). 테스트 `node tools/test/lava.js`.
  9-3에서 그림을 넣었어요: `img/e_<적>.png` · `img/bg_lava_*.png` · `efx.png` 아래 줄(`e_magma` · `e_erupt` · `e_firemagic` · `e_lavawave`). 스크립트 `tools/art/build93.py <그림 폴더> <저장소>` (scipy 필요: `pip install scipy`). 다시 돌릴 땐 efx.png · sheets.js를 커밋된 9-2 상태에서 시작해도 되고, 스크립트가 예전 효과 줄을 지우고 다시 붙여요.
- 9-2 그림 요청서: `docs/던전브레이커_9-2_용암심연_그림_요청서.pdf` (13장: 배경 3 · 적 5 · 보스 1 · 효과 4 — fx_enemy_magma · erupt · firemagic · lavawave). 만든 스크립트 `tools/art/req92.py`, 배경 참고 `art/ref/참고_용암심연_화면.png`.
- 9-4: **캐릭터 칸(6칸) · 만들기 · 지우기**(`js/select.js`, 저장 `db_save_v2`, 예전 v1은 자동으로 옮김), **설정 메뉴**(`js/opt.js`, O 키 · "설정" 버튼), **배경음악**(`js/music.js`, 곡 8개: select · town · forest · mine · fort · ice · lava · boss, 씨앗으로 만드는 16마디 칩튠). 효과음은 `SFXG`, 음악은 `MUSG` 볼륨을 거쳐요.
- 9-5: **무작위 던전**(`genRooms` · `genCells` in game.js: `MAP_W`×`MAP_H` 격자, 첫 방은 늘 `rooms[0]`, 보스방은 가장 먼 막다른 방, 모자란 방은 `flipRoom`으로 뒤집어 `id+'b'`), **안개 미니맵**(`drawMinimap`), **어두운 방**(`drawDark`), **난이도**(`DIFFS`의 rooms · extra · elite · bossGuard), **정예**(`AFFIX` in config, `makeElite` · `updateElite` · `eSpd` · `hasAf`, 정예 피해는 `CUR_E`로 근접만). 시험 `node tools/test/rmap.js`. 시험에서 방은 `G.rooms.find(r => r.id === 'l3')`처럼 id로 찾아요 (자리는 판마다 바뀜).
- 9-6: **대장간 = 낀 장비 강화** (`gear.js`: `EN_MAX` 15 · `EN_RATE` · `enCost` · `EN_BONUS` · `enSum`/`ENS()` · `gnm(it)` 강화 붙은 이름, 장비의 `it.en`). 예전 `slot.wpn/arm`은 `cleanSlot`에서 골드로 환불(`refund`). 시험 `node tools/test/forge.js`.
- 9-7: **도전의 탑** (game.js: `TOWER` · `TRULES` · `towerTier` · `towerDiff` · `startTower` · `towerFloor`(빈 방 `towerNext`를 그 층 방으로 채움) · `towerClear` · `towerRule`, `G.tower = {f, start, rule, ess, best0}`, 시작 층 `TOWER_FROM` · `startTower(from)`, 마을 고르기 창 `TOWN.towerAsk`(`drawTowerAsk`), 저장 `slot.tower`). 한 층마다 `DUNGEON`(그 던전 복사본, special 'tower') · `DIFF`(towerDiff)를 바꿔요. 시험 `node tools/test/tower.js`.
- 9-9: 몬스터 전체 세기 `MON = { hp: 1.5, dmg: 1.5 }` (config.js) — `makeEnemy` 체력(허수아비 빼고) · `hurtPlayer` 피해에 곱해요. 밸런스를 바꿀 땐 여기부터.
- 9-10: **골드 쓰는 곳** — 장비 상자(`BOXES` · `boxLv` · `boxPrice`), 출정 주문서(`SCROLLS` · `scrollPrice` · `hasScr`, 저장 `slot.scr` → `newGame`에서 `G.scr`로 옮기고 비움, 수련장·시험 제외), 강화 축복(`BLESS`, `TOWN.bless`, 대장간 6번째 줄 `blessRow`). 모두 gear.js · town.js. 시험 `node tools/test/shop.js`.
- 10-1: **스킬 뽑기 1단계** (`js/gacha.js`: `GACHA` · `skPool` · `rollTier` · `drawSkills` · `gainSkill` · `skNeed`). 스킬 레벨은 기술 id별 `slot.skl[id] = {lv, pc}`, 칸은 `slot.load[key]`, 천장 `slot.pity`/`pityL`. `skLv(id)` · `origKey` · `setLoad` (save.js). 새 부품 `summon`(G.sum) · `zone`(G.tw 확장). 새 스킬 6개 `n_thrust · n_swords · n_star · n_gale · n_pierce · n_whirl` (그림은 빌려 씀). 설계 `docs/superpowers/specs/2026-12-15-skill-gacha-design.md` — 2단계(독 · 연막 + 12개) · 3단계(그림 요청서) 남음.
- 10-2: **스킬 뽑기 2단계** — 새 부품 독(`POISON` · `poisonE` · `updatePoison`, 적 `poisN/poisT`) · 연막(`G.smoke` · `spawnSmoke` · `updateSmoke` · `inSmoke`, 적 `lostT` → `think`에서 헤맴, 첫 타격 +50%) · 밧줄(`m.yank` · `yankIn`) · 놓는 덫(`m.trapAt` + `trap.root`) · 분신(`summon.kind 'clone'` + `mimic` → `mimicHit`) · 매 `summon.boom`. 기술 끝 부품은 `endParts`(마지막 타격, 타격 없으면 마지막 화살). 새 스킬 12개 추가(아렌 n_dive · n_guard · n_lance · n_ward / 무진 n_trip · n_smoke · n_btrap · n_clone / 세린 n_venom · n_rope · n_bomb · n_hawk). 남은 건 3단계(그림 요청서).
- 10-3: **스킬 뽑기 3단계 그림 요청서** `docs/던전브레이커_10단계_새스킬_그림_요청서.pdf` (동작 18줄 `hero_<캐릭터>_n_<id>.png` + 효과 8장 `fx_sk_*.png`), 만든 스크립트 `tools/art/req103.py <저장소> <pdf>`. 연속 찌르기는 8칸으로 요청 → 넣을 때 3~6칸을 되풀이해 13칸에 맞춰요. 받으면 `SHEETS[id].n_<id>` 줄로 붙이면 `rowOr`가 알아서 바꿔 써요.
  **그림 넣음:** `tools/art/build103.py <번호 그림 폴더> <저장소> <확인 폴더>`(동작 18줄, 다시 돌리면 n_ 줄을 지우고 다시 붙임) · `tools/art/fx103.py`(efx.png `e_sk_sword · blades · shadow · smoke · poison · star · traps · hawk`, render.js에서 그림이 있으면 쓰고 없으면 예전 도형). 연속 찌르기는 7칸을 13칸으로 되풀이. 세린 독 화살 · 회오리 화살은 활(`n_venom` · `n_whirl`, 그림 26 · 27번)과 석궁사(`xbow_n_venom` · `xbow_n_whirl`) 그림이 따로 있어요. `JOB_ROWS.xbow`가 석궁사일 때 바꿔 그려요 (활 줄이 없으면 sprites.js가 빌린 칸으로 같은 이름 줄을 만들어요).
- 10-4: **전직 새 모습** 시작 — 설계 `docs/superpowers/specs/2026-12-16-job-look-design.md`. `jobRowFor` · `JOB_ROWS_ALL` · `JOB_NFALL` · `jobLook` (sprites.js), 마을 · 고르기 화면도 갈래 모습. 요청서 `tools/art/req_jl.py` → `docs/던전브레이커_전직모습_1_무진_그림_요청서.pdf` (갈래당 18줄, 옛 동작 줄 `art/ref/무진_줄/`). 그림이 오면 `build103.py`처럼 `<갈래>_<줄>`로 붙이면 돼요. 순서: 무진 → 명궁 → 아렌.
  **넣는 스크립트:** `python3 tools/art/build_jl.py <저장소> <캐릭터> <확인 폴더> <그림:줄[:칸수[:배율]]> ...` (같은 이름 줄을 지우고 다시 붙임, 배율 없으면 옛 줄 키에 맞춤, 누운 그림(down)은 배율을 직접 줘요 예 `:0.235`). `<갈래>_idle`이 있으면 그 갈래 모습이 켜져요 — **대기 하나만 따로 넣지 말 것.**
  무진 영검객(shade) 18줄 모두 넣음 (walk 6칸 · grab 6칸, s4 그림은 2줄로 와서 위아래를 옆으로 이어 붙이고 자홍 그림자 지움, 18~21번 그림은 배율 0.152로 맞춤).
  무진 광도객(frenzy) 18줄 모두 넣음 (배율 0.2025 = 준비 자세 316px → 64px, s4만 0.262; walk · run · atk3 · dashatk · grab 6칸). 그림 번호 기록: atk3=30번, dashatk=41번(앞으로 뛰어드는 첫 칸), stomp=37번. 23 · 24번은 겹쳐서 안 씀.
  S · A · D 같은 스킬 줄(s1~s3 · s5 · as 말고)은 두 갈래 모두 예전 검은 옷 스킬 그림을 그대로 써요. 다음: 아렌(`req_jl.py`에 aren 갈래 BR 추가).
  명궁 세린 요청서 `docs/던전브레이커_전직모습_2_명궁세린_그림_요청서.pdf` (17줄, s4는 bow_F가 있어 뺌, 칸 수는 지금 아틀라스대로, 옛 줄 `art/ref/세린_줄/`). 저장 이름 `serin_bow_<줄>.png` → 줄 `bow_<줄>`. 넣기: `build_jl.py . serin <확인 폴더> 그림:bow_<줄>:칸수[:배율]`.
  아렌 요청서 `docs/던전브레이커_전직모습_3_아렌_그림_요청서.pdf` (갈래마다 17줄 + 스킬 4줄 = 42장). 아렌의 갈래 스킬 그림(wind_A~F · heavy_A~F)은 옛 모습이라 새 모습으로 다시 그려 **같은 이름 줄을 덮어써요** (저장 이름 `aren_wind_A.png` → 줄 `wind_A`, `build_jl.py`가 옛 칸을 S0에서 봐요). 칸 수가 바뀌면 sprites.js의 hits · shoot · go 칸 번호를 꼭 다시 맞춰요. 풍검사는 컷인이 옛 아렌과 같아서 얼굴 · 머리 · 목도리만 컷인에서, 옷은 하늘색 · 흰 긴 코트로 바꿔 달라고 했어요(`FACE_ONLY`).
  **아렌 40줄 넣음** (갈래마다 기본 16줄 + 스킬 A~F를 새 모습으로 덮어씀, 칸 수 같아서 sprites.js 칸 번호 그대로). 대기도 두 갈래 모두 넣음 (풍 0.148 · 광 0.1438). 처음 온 풍검사 대기는 남색 코트(옛 모습)라 버리고 다시 받았어요. 배율: 준비 자세 421px(풍) · 473px(굉) → 68px, 다른 크기 그림은 따로(예: 걷기 풍 0.181 · 굉 0.135). 광검사 walk · run · backstep · atk2는 6칸.
  **명궁 17줄 모두 넣음** (기본 배율 0.1365 = 준비 자세 469px → 64px, walk 0.129 · run 0.193 · hit 0.09 · victory 0.1157 · as 자동; walk · atk1~3 · grab 6칸). atk1=50번(화살통에 손), atk2=49번, atk3=48번, dashatk=60번.
- 10-5: **전직 2단계 그림 요청서** `docs/던전브레이커_전직2단계_새스킬_갈래_그림_요청서.pdf` (뽑기 새 스킬 18개 × 갈래 = 34장, 석궁사 독 · 회오리는 이미 있어서 뺌). 스크립트 `tools/art/req_jn.py <저장소> <pdf>` (스킬 설명은 req103.py의 SK를 읽어 씀). 갈래 대기 참고 `art/ref/참고_<캐릭터>_<갈래>_대기.png`. 저장 이름 `<캐릭터>_<갈래>_n_<id>.png` → 줄 `<갈래>_n_<id>` (`build_jl.py ... 그림:<갈래>_n_<id>:칸수[:배율]`, 옛 칸은 S0의 n_<id>에서 봄 — base_row가 'n_<id>'). jobRowFor가 n_ 줄을 `<갈래>_n_<id>`로 바꿔 그려요. **그림 받음(2차 스킬팩):** 아렌 풍 · 광 12줄 + 무진 영 · 광 12줄 넣음 (배율은 첫 · 끝 칸 서 있는 높이를 갈래 대기 높이에 맞춤). 세린 명궁 6 · 석궁사 4장은 은발 · 다른 옷이라 안 넣었어요 — 다시 뽑기 요청서 `docs/던전브레이커_전직2단계_세린_다시뽑기_그림_요청서.pdf` (`ONLY=serin python3 tools/art/req_jn.py . <pdf>`, 금발 · 초록 옷 경고 `GUARD`). **세린 10장 다시 받아 모두 넣음** (금발 · 초록 옷, 배율은 첫 · 끝 칸 높이를 갈래 대기에 맞춤). 이제 34장 모두 들어갔어요.
- 10-6: **전직 3단계** — 설계 `docs/superpowers/specs/2026-12-17-job-balance-reward-design.md`. sprites.js `JOB_BAL`(갈래 · 기술 피해 배율 `m.dk`, startMove가 `p.dmgMul`에 곱함) · `JOB_LVTS`/`b.lvt`(Lv22·25·28·30 갈래 성장, `mv` 기술 이름 또는 '*') · `jobLvt` · `awkK()`(Lv30 각성 +30%) · `JOB_NB`/`b.nb`(뽑기 n_ 스킬 갈래 보너스). 모두 `movesAt`에서 덮어써요. town.js 전직 탭: 갈래 성장 · 뽑기 보너스 줄 · **전직 변경서** `JOB_CHANGE` 500,000 G (두 번 눌러 확인, `TOWN.chgConfirm`). 시험 `node tools/test/jobup.js`. 밸런스 확인은 `jobar.js` (광도객 A는 연타 스킬이라 jobar 값이 들쭉날쭉해요).
- 10-7: **각성기 새 연출** — 설계 `docs/superpowers/specs/2026-12-17-awakening-revamp-design.md`. `js/awk.js`(render.js 다음에 불러요): `AWK_STY` 9가지(blades · iaido · rain · storm · slam · clones · frenzy · meteor · barrage, 각 `step`), `awkFxDraw`(fx `k` 종류), `awkPoseFrame`(갈래에 `<갈래>_awk` 줄이 없으면 `d.pose` 스킬 줄 칸을 빌려 씀). `AWK`/갈래 awk에 `sty` · `pose` (sprites.js). `awkFin`은 `EFXS['e_awk_<sty>']`가 있으면 그려요. 시험 `node tools/test/awk.js` (캡처 /tmp/db-test/awk/).
  그림 요청서 `docs/던전브레이커_각성기_그림_요청서.pdf` (`tools/art/req_awk.py`): 갈래 각성 8칸 6줄 `<캐릭터>_<갈래>_awk.png` → 줄 `<갈래>_awk` (build_jl.py) · 풍검사 컷인 `cut_aren_wind.png` · 효과 6장 `fx_awk_<sty>.png` → efx.png `e_awk_<sty>`.
  **그림 13장 모두 넣음:** 갈래 각성 줄 `<갈래>_awk` 8칸 (겹친 칼은 칸을 떼어 넓게 다시 놓고(`/tmp` respace) build_jl, 배율 풍 .393 · 굉 .305 · 영 .376 · 광 .393 · 명궁 .312 · 석궁 .27). `AWK_POSE[sty]`가 시간표에 맞춰 칸을 골라요. 효과 `tools/art/fx_awk.py <폴더> <저장소> <확인>` → efx.png `e_awk_<sty>` (n등분 자르기, 보라 clones는 자홍 거리 마스크). `AWK_SPR`(크기 · 길이 · 높이), storm은 회오리 그림이 처음부터 자라고, meteor는 fin-.24에 떨어져요. 그림이 있으면 흰 기둥 · 큰 초승달을 줄여요. 풍검사 컷인도 새 그림.
- 10-8: **뽑기 · 강화 긴장감** — 설계 `docs/superpowers/specs/2026-12-17-tension-design.md`. gear.js 규칙: `enTry(it, o)`(결과 ok · great · fail · down · break, 시험용 `o.r`) · `enRate` · `EN_DOWN` 10 · `EN_BRKLV` 13 · `EN_BRK` .2 · `KI_STEP`/`KI_MAX`(장비 `it.ki`) · `EN_GREAT` 5% · `PROT`(하락/파괴 방지, 대장간 줄에서 켜고 끔 `TOWN.prot`, 값은 그 번 골드 배수) · 부서짐 `it.brk`(gearStats · enSum에서 빠짐, `enRepCost` · `enRepair` → +10). `js/forge.js`(town.js 다음): 망치 타이밍 `TOWN.ham`(aim → hit → res, `forgeStrike(skip)` · `forgeZone` · `drawForgeHam`) · 뽑기 카드 `gresNew` · `gresShow`(가짜 낮은 색) · `gresKey` · `drawGres` · `pityBar`. gacha.js 10연차 희귀 보장. 시험 `node tools/test/tension.js`. 대장간을 시험할 땐 `townBuy(); forgeStrike(true)`로 바로 쳐요 (forge.js · shop.js 시험 참고).
- 10-9: **온라인 파티 0단계** — 시험 페이지 `tools/net/room_test.html` (아티팩트 slug `11877d63-2e0b-46c0-8c26-595e7a805b4e`, room capability, presence만 씀 · `onPeers`는 `{peers, joined, updated, left}`를 줘요). 결과(탭 2개 · 파티 방 · 무거운 짐): 왕복 중앙값 468ms(95% 627ms, 가끔 14초 끊김) · 받음 18.7/초 · 4KB 짐도 괜찮음. 한 방향 약 0.2초 → 내 캐릭터는 내 화면에서 바로 움직이고, 남의 캐릭터 · 적은 0.2~0.3초 늦게 부드럽게 이어 그리는 설계로 가요.
  **결정(12-18): 완성도를 먼저 올리고 온라인은 나중에.** 그때 할 일 — 한 화면 2인은 빼고 바로 온라인. 방장 화면이 적 · 방 · 문을 맡고(손님은 꼭두각시로 그림), 각자 자기 주인공만 움직이며, 내 타격은 방장에게 알리고(방장이 `hitEnemy`), 적 타격은 방장이 알리면 내가 구르기 · 무적이면 무시. 놀이 규칙 기본값: 최대 4명 · 마을 '파티' 창(열린 파티 목록) · 방장이 던전 5곳 + 난이도 고름(탑 · 체험 · 시험은 혼자) · 보상은 각자 · 적 체력 2명 ×1.6 / 3명 ×2.2 / 4명 ×2.8 · 동료 옆 2초면 부활 · 끊김 3초 흐림 / 15초 빠짐 · 방장이 나가면 파티 끝.
  **통로:** 아티팩트 안은 WebRTC가 막혀서 room(presence)만 돼요(Claude 계정 + 같은 조직 · 초대 손님만). 더 나은 무료 길 = 게임을 **Cloudflare Pages**(비공개 저장소 OK, 대역폭 무제한, push마다 자동 배포)나 itch.io에 올리고 **Trystero**(공개 Nostr · MQTT · 토렌트로 서로 찾기, 서버 없음)로 브라우저끼리 연결, 막히면 Cloudflare TURN(월 1,000GB 무료). 통로는 갈아 끼우게(`NET`: room · p2p · 시험용 BroadcastChannel). 사이트가 바뀌면 저장이 따로라 '저장 옮기기' 코드가 필요해요. 비교에서 뺀 것: Durable Objects(하루 메시지 약 200만) · Photon(20명 무료, 비상업만) · Supabase/Firebase(월 200만 메시지라 액션엔 부족).
  **지금부터 규칙:** 새 적 · 보스 · 스킬 부품을 만들 땐 적이 쫓는 주인공을 한 곳(예: `tgtOf(e)`)에서 정하고 `G.p`를 새로 흩뿌리지 않아요 (나중 온라인 공사를 키우지 않게).
- 11-1: **완성도 점검**(12-18) — 화면 26곳 캡처로 뽑은 목록: ①끝 화면 겹침 ②보스 막대 가림 ③마을 글 잘림 ④새 캐릭터 첫 탭 ⑤첫 던전 조작 안내 ⑥저장 백업(내보내기 · 가져오기) ⑦진짜 효과음 · 기합(ElevenLabs · Typecast 연결됨) ⑧게임패드 ⑨용암 웅덩이 · 빙판 그림 ⑩캐릭터 칸 꾸미기 ⑪업적 · 도감 · 짧은 이야기.
  **①~④ 고침(1번 묶음):** `fitText(txt, x, y, maxW, size, min, bold)`(render.js, 13→11px로 줄이고 그래도 길면 …) — 마을 줄 설명에 써요. 클리어 화면은 시간 · 콤보 · 맞은 수를 한 줄로. 보스 막대는 둘째 줄 가운데(`by` 50), 보스가 있으면 도움말 상자가 y 106으로 내려가요. 새 캐릭터(`clears` 0)는 `enterSlot`에서 `DG_TAB` · 첫 던전 · 보통. 전직 탭은 촘촘한 줄(`tpRow`), 스킬 상자는 줄 아래 자리가 없으면(전직 뒤) 갈래 줄 밑에 띄우고 나머지 줄을 안 그려요(`jobPop`). 무진 영검객 패시브 설명을 조금 줄였어요.
- 11-2: **⑤ 조작 안내 · ⑥ 저장 백업** — 설계 `docs/superpowers/specs/2026-12-18-tutorial-backup-design.md`. `normSave(o)`(save.js, 불러오기 · 가져오기 공통 정리, 틀리면 null) · `SAVE.tut`(안내 본 적, 씨앗 저장은 1). `js/tut.js`(render.js 다음): `TUT_STEPS` · `tutStart`(newGame 끝, special · 탑 제외) · `tutUpdate`(step) · `tutDone` · `drawTut`(main.js) · `touchUI`. 안내 중 `G.tut`이면 `think`가 적을 세워 두고 `tipQ`를 안 꺼내요. `js/backup.js`(opt.js 다음): `bkEncode` · `bkDecode`(`DB2-` deflate-raw / `DB1-` JSON, base64url) · `bkOpen` · `bkClose` · `bkApply`(G 버리고 SAVE 바꾸고 고르기 화면, tut은 지킴), 덮개 창 `#bk`(index.html). 창이 열려 있으면 audio.js keydown이 키를 게임에 안 보내요(Esc = 닫기). 설정 8줄(`OP` rowH 44, 누르는 줄 `OPT_ACT`).
- 11-3: **⑦ 효과음 · 기합** — 설계 `docs/superpowers/specs/2026-12-18-sound-voice-design.md`. 소리는 모두 **ElevenLabs**(무료 플랜, 비상업용 · 출처 표기: README · 설정 창 "소리: ElevenLabs"). Typecast는 무료 계정이 '이상 사용'으로 막혀서(12-18) 기합도 ElevenLabs `eleven_v3` 한국어로 받았어요 — **Typecast는 다시 부르지 말 것.** 목록 `tools/snd/sounds.json`(sfx 프롬프트 · voice 대사 [글, v3 태그] · 후보), 받기 `tools/snd/gen.py sfx|voice|cand [키 · 캐릭터] [--force]`(없는 것만), 다듬기 `tools/snd/build_snd.py` → `js/snd_data.js`(`SND_DATA` base64 · `SND_VOL`). `js/snd.js`: `sndLoad`(audioInit에서) · `playSnd(base, o)`(끝 숫자 = 변형, 직전 것 피함, 30ms 안 같은 소리 안 겹침) · `voice(kind)`(sk · hurt는 앞 목소리 끝 + 1.1초 뒤, hurt 35%; awk · die · win · job은 앞을 끊고 늘). audio.js `sfx(k)` → 표본 없으면 `SFX_FALL` · `synth`(예전 전자음). 듣기 페이지 `tools/snd/listen.html`(묶기 `tools/snd/pack_listen.py <폴더>`, 아티팩트 slug `ef8c497b-1948-4b38-b18c-d6bd7904d0a6`). **목소리 확정(12-18): 아렌 Harry · 무진 Brian · 세린 Jessica.** 목소리를 바꾸려면 sounds.json `voice.<캐릭터>.id` · `name`을 후보로 바꾸고 `gen.py voice --force <캐릭터>` → `build_snd.py`. ElevenLabs 크레딧은 1월 9일쯤 다시 채워져요(12-18 남은 약 1,860).
- 11-4: **⑨ 바닥 함정 그림** — 설계 `docs/superpowers/specs/2026-12-18-floor-hazard-art-design.md`. ⑧ 게임패드는 하지 않기로 했어요(12-18 사용자 결정). 요청서 `docs/던전브레이커_9_바닥함정_그림_요청서.pdf` (`python3 tools/art/req_floor.py <저장소> <pdf>`, 점검 `--check <pdf>`, 참고 화면 `art/ref/참고_바닥함정_용암.png` · `_얼음.png` — 지우면 다시 찍어요). 그림 4장 `floor_lava_long.png` · `floor_lava_round.png` · `floor_ice_long.png` · `floor_ice_round.png`(자홍 배경). **그림 4장 넣음(12-18):** 원본 `art/floor_src/`, 스크립트 `python3 tools/art/floor_build.py art/floor_src . <확인 폴더>` → `img/floor.png`(종류마다 rim 테두리만 · mask 모양 틀 · pat 안쪽 무늬 192×96 · round 폭 48 · 80 · 120) + `js/floor_data.js`(`FLOOR_DATA`, 손으로 고치지 말 것). 배율 1/6(도트 격자), 테두리는 색(용암 회색 돌 · 얼음 눈)으로 나누고, 안쪽 무늬는 뒤집어 붙이면 마름모가 생겨서 작은 조각을 감싸며 뿌려 만들어요. `js/floor.js`(render.js 다음): `floorPool(kind, q, cam, a)`(그린 자리, 그림 없으면 null → 예전 도형) · `floorBake`(9조각: 열 L · R 끝, 줄 b0..b1 되풀이, 틀 → 무늬 → 테두리, 웅덩이마다 처음 그릴 때 한 번 `q._fb`) · `floorInner`(움직임 효과 가둘 안쪽 길). 둥근 웅덩이는 가장 가까운 폭 그림을 2r × 0.9r로. 움직임(빛 · 거품 · 반짝임)은 그림 위에 그대로. 시험 `node tools/test/floor.js` (캡처 /tmp/db-test/floor/).
  **다듬기(12-19):** 테두리 조각에 안쪽 빛 띠 2px(`GLOW`, 용암 노란 테 · 얼음 그늘, 옆 되풀이 줄엔 빼요) · 키 큰 웅덩이 옆 가장자리 물결(`FLOOR_WAVE`, 안쪽으로 0~3도트, 한 줄씩 그림) · 움직임 효과는 잰 테두리 두께(`FLOOR_DATA.<종류>.inL · inR · inT · inB`) 안에만(`floorInner(kind, ...)`). 시험해 보고 안 쓴 것: 이음매 자르기 짜깁기 무늬(원본 띠가 짧아 가로 줄이 생김) · 넓은 끝 줄(옆이 물결 무늬로 겹침).
- 11-5: **⑩ 고르기 화면 꾸미기**(12-19, 코드로만) — 설계 `docs/superpowers/specs/2026-12-19-slot-screen-design.md`. `js/select.js`: 기록판 `SBOARD` · `selRecord(s)`(갈래 이름 · 설명 + 칩 무기 · 도전의 탑 · 클리어 · 가장 깊이) · `drawBoard` (예전 `slot.wpn/arm` 줄 · `bestDungeon` 없앰), 칸 `drawSlotCard` · `cardFrame`(그러데이션 · 빛 · 점선) · `scardRect(i)`(고른 칸 떠오름, `SEL.lift`) · 직업 문양 `EMBLEM`/`drawEmblem` · 레벨 배지 · 갈래 리본, 승리 포즈 `selHeroFrame(i, t)`(갈래 줄 이름으로 바꿔 줌, `SEL.poseI/poseT`) · `drawHeroAt`. 클릭 판정은 예전 칸 자리(`scardX` · `SCARD`) 그대로. 알림 y 457. 시험 `node tools/test/selui.js`.
- 11-6: **⑪ 업적 · 도감 · 이야기**(12-19) — 설계 `docs/superpowers/specs/2026-12-19-records-story-design.md`. 저장 전체 `SAVE.book`(적id → 수) · `bstar`(도감 별) · `ach`(업적id → 1) · `stats`(elites · great · draws · awk · combo · nohit · sss), 칸마다 `slot.title`(칭호 업적id) · `slot.sto`(본 이야기 키, `STORY_KEYS`). 정리 `normRec`(save.js), 백업 코드에도 들어가요(backup.js). 씨앗 칸은 이야기를 다 본 상태.
  `js/records.js`: `ACH` 30개(`ok` · `prog`) · `achCheck()`(못 깬 것 중 채운 것을 주고 `ACH_Q` 알림, `drawAchToast`) · `recKill(e)`(kill 끝) · `recFinish(r)`(finish) · `recStat(k, n)`(대성공 · 뽑기 · 각성) · `BOOK`/`BOOK_IDS`/`BOOK_TXT`/`bookStars` · `ETIPS`(처음 만날 때 도움말, game.js에서 옮김) · 칭호 `titleOf` · `titleToggle` · 기록 탭 `REC`/`RECL`/`recInput`/`recClick`/`drawRecTab`(town.js `REC_TAB` 6, `fullTab`) · 도감 `BOOKL`/`drawBook`/`drawFoe` · `wrapLines`.
  `js/story.js`: `STORY` · `STORY_PRO` · `storyLines(sl, key)`(`{n}` · `{n:은}` 이름 + 조사) · `storyEnter(next)`(newGame, 안내는 이야기 뒤) · `storyBoss()`(finish, 용암이면 `G.ending` → goTown에서 `startEnding`) · `TALK`/`talkStart`/`talkInput`/`drawTalk`(얼굴 `CUT_FACE`) · `ENDING`/`drawEnding` · 다시 보기 `drawStoryList`. 대화창이 뜨면 main.js가 게임 걸음을 멈추고, Esc만 건너뛰기(audio.js가 Escape에 `esc`를 더 넣어요 · P는 안 먹음). 이야기 · 엔딩을 막 끝내면 마을 입력이 0.45초 잠겨요(`TOWN.lockT`). 시험 `node tools/test/records.js`.
- 12-1: **2장 1번 묶음 — 의뢰판 · 오늘의 던전 · 1장 끝 · 레벨 40**(12-19) — 설계 `docs/superpowers/specs/2026-12-19-quest-board-design.md`. **2장 「봉인의 균열」 순서(사용자 승인 12-19):** ① 이 묶음 → ② 옛 던전 5곳 '균열' 난이도(지옥 위 4번째) → ③ 가라앉은 신전(물의 봉인, 어인 창병 · 해파리 주술사 · 게 방패병 · 돌격 상어 · 산호 골렘, 보스 심해의 무녀) → ④ 폭풍 첨탑(바람의 봉인, 하피 궁수 · 번개 정령 · 바람 기사 · 돌 포탑 · 그리폰, 보스 폭풍 거신) → ⑤ 공허의 틈(그림자 쌍둥이 · 공허 촉수 · 별 먹는 짐승 · 균열 사제 · 공허 기사, 최종 보스 공허의 왕 3단계) + 진짜 엔딩. 새 던전마다 Gemini 그림 13장쯤, 권장 Lv 30 · 34 · 38. 이야기: 화염 군주의 불은 네 봉인 중 하나, 무진의 스승은 봉인지기, 세린은 숲의 정령을 다시 만나요.
  `js/quest.js`: 날짜 `todayKey` · 씨앗 `seedOf`/`rng` · 의뢰 종류 `QK`(20개, `ev` 세는 때 · `hit`) · `qRoll(day)` · `qEnsure()`(goTown · 탭) · `qEvent(kind, o)`(recKill · recFinish · towerClear · enTry · drawSkills · tryAwk · 분해) · `qClaim` · 도장 `stampAdd`/`giftTry`(5 금 상자 · 15 전설 · 가방 가득이면 `SAVE.daily.gifts`에 미룸) · 저장 `normDaily` · `cleanDailySlot`(`slot.daily`) · 오늘의 던전 `dailyPlan` · `startDaily`(`DAILY_NEXT` → newGame이 `withSeed`로 genRooms, `G.daily.rules`) · `DRULES`(탑 규칙 `TRULES_BASE` + boom · tough) · `ruleOn(k)`(game.js, 예전 towerRule) · `dailyFinish`(점수 `s×100 + 콤보×10`) · 탭 `QST`/`QL`/`questInput`/`drawQuestTab`(town.js `QUEST_TAB` 7). `LV_MAX` 40. 엔딩 키 `ending`은 이제 "1장 끝" 장면(엔딩 화면 "— 1장 끝 —"). 업적 31번째 `stamp30`. 시험 `node tools/test/quest.js`.
- 12-2: **2장-2a 장비 확장**(12-19) — 설계 `docs/superpowers/specs/2026-12-19-gear-expansion-design.md`, 계획 `docs/superpowers/plans/2026-12-19-gear-expansion.md`. 2장 순서가 바뀜: ①의뢰판 → **②a 장비 확장** → ②b 균열(Lv40 제한 · Lv40 장비 · 균열 세트) → ③~⑤ 새 던전.
  gear.js: 칸 7개(`GSLOTS` + `glove` 치명 피해 · `belt` HP, `EN_BONUS` 둘 다), 이름 단계 5개(`GNAME`), 옵션 단계 5개(`GOPT.t` Ⅳ ≈ Ⅲ×1.4 · Ⅴ ≈ ×1.8, `tierOf` 16~30 · 31~40, `GLV_MAX` 40 — `itemLv` · `boxLv` 상한 15는 그대로), 등급 `RARITY[5]` 신화(`R_SCORE` 5 · `ESS_R` 28), 신화 힘 `MYTH[ch]` 6개씩 · `MYTH_ALL` · 장비 `it.m`, `gearStats().myth`(칸 순서 첫 신화, 부서지면 꺼짐) · `.mythOff`, `hasM(id)`, 드롭 `MYTH_DROP` · `mythRoll(e)`(dropLoot 첫 장비), 세트 `frost`(얼음) · `blaze`(용암), 전설 `UNIQ` 16개.
  `js/myth.js`(game.js 다음): 전투 훅 — `mythStart` · `mythSpd`(updateMove 속도) · `mythMoveK` · `mythChainEnd`/`mythChainNext`(피의 춤 연계 유지) · `mythAct`(타격 칸 시작) · `mythEnd`(endParts) · `mythLand` · `mythHit`(피해 배수) · `mythAfterHit` · `mythDodge` · `mythJust` · `mythKill` · `mythRoom`(수호 보호막 `p.shield`) · `mythHurt` · `mythAfterHurt`(불굴) · `mythArrows`(갈래 화살 · 바람 걸음) · `mythUpdate`(잔상 · 그림자 동료 · 매 · 화상 `e.burnT` · 느림 `e.slowT` → `eSpd`). 숫자는 `MY`(공격력 100% = `MY_U` 20 × atkMul). 효과가 만든 타격은 `m.myth`(다른 효과를 다시 안 부름). 그림자 동료 분신은 `mySk`(스킬만 따라 함), 떠도는 검 `myB`, 매 `myH`.
  town.js: 장비 탭 `NEQ` 7칸(0~6 착용 · 7~30 가방, 칸 54px), 카드 "✦ 힘: 설명"(꺼지면 회색 + 이유), 비교 ✦ 얻음/잃음. 대장간 10줄(`tpRow` n>9 → 줄 33px · 글자 작게). 업적 32번째 `myth1` '신화의 주인'(`SAVE.stats.myth`). 시험 `node tools/test/gear2.js` (부분: save,slots,tier,mythic,one,drop,ach,powers,sets,uniq,ui,forge,shots · 캡처 /tmp/db-test/gear2/) · `node tools/test/mythfuzz.js [횟수]`(힘 18개 마구 누르기).
- 12-3: **2장 ②b 균열 1단계**(12-20) — 설계 `docs/superpowers/specs/2026-12-20-rift-design.md`, 계획 `docs/superpowers/plans/2026-12-20-rift-stage1.md`.
  뼈대: `DIFFS[3]` 균열(`rift: true`, 저장 `sl.dg[dg].r`) · `isRift()` · 잠금 `lockReason`(Lv`RIFT_LV` + 용암 지옥, 그다음은 앞 던전 균열, `RIFT_OPEN`에 없으면 "준비 중") · 장비 `RIFT_GLV`(숲 32 ~ 용암 40, `itemLv` ±1) · `DROP_W` · `GEAR_DROP_D` 4칸째 · 신화 `MYTH_DROP.riftBoss/riftElite` · 균열 조각 `RSH`(랭크 · 정예 → `G.rsh` → `slot.rsh`) · 잡화점 `riftShopRows`/`rshBuy`(60조각 = 균열 세트 1개, 칸 고르기 `TOWN.rsSlot`).
  `js/rift.js`: `RIFT_MON`(원래 적 → `ETYPES['r_'+id]`, ×`RIFT_K` 1.12 · `rmove`) · `riftId` · `RAFFIX` 6개(`afOf(k)`가 AFFIX/RAFFIX 둘 다 찾음) · `RSH`. 몬스터 그림은 아직 원래 그림 + `RIFT_SKIN` 물들임 + `riftAura` — 새 그림이 오면 `ESHEETS.r_<적>`이 생기고 ×1.12는 빠져요.
  `js/brain.js`: `tgtOf(e)`(온라인 대비 — 적 코드에서 `G.p` 직접 쓰지 말 것) · 공격 차례 `tokCap`/`tokUsed`(`RIFT_TOK` 2, 지휘관 +1) · 역할 `brainRoles` · 기술 점수 `BSK`/`brainPick`(무게 무작위) · 지형 피하기 `brainWalk` · 신호 `say`/`mark`/`tell` · 버릇 `HABIT`/`habitPot`/`habitDodge`/`habitUpdate` · 정예 `riftElite`/`riftBlink`/`riftReflect` · 피해 `riftHitMul` · 보스 `riftPhase`/`cloneCharge`/`fakePop`(`PHASES.r_boss`). game.js `think()`는 `d.rift`면 `brainThink`로 넘겨요.
  세트 「사냥 본능」 `SETS.hunt`(첫 6세트 `b6`, `RSET_KEYS`, 균열에서만 나옴) · 도감 균열 줄(`BOOK`에 `rift: true`, 30마리) · 업적 33 · 34번째 `rift1` · `rset6` · 의뢰 `clear_rift`. 그림 요청서 `docs/던전브레이커_균열1_숲_그림_요청서.pdf`(`python3 tools/art/req_rift.py <저장소> <pdf>` · `--check`, 원래 모습 참고 `art/ref/균열_원래_<적>.png`) — 8장: `e_r_gob/sling/boar/shield/boss.png`(멧돼지는 앞발 찍기 `attack` 줄 추가) · `fx_rift_aura/gate/seed.png`.
  `enemyFrame`은 줄이 없거나 칸이 모자라면 맞춰 줘요(균열 몬스터는 원래 안 하던 동작도 해서). 알려진 한계: 도감 줄이 늘면 칸이 작아져요(2단계에서 쪽 나누기) · 균열 숫자는 시작값이라 놀아 보고 맞춰요.
- 12-4: **균열 2단계 — 광산 · 성채**(12-20) — 계획 `docs/superpowers/plans/2026-12-20-rift-stage2.md`. `RIFT_OPEN` 숲 · 광산 · 성채, `rboss` `r_rockking` · `r_darkknight`.
  rift.js `RIFT_MON`에 광산 · 성채 새 몬스터만(고블린 · 투석병 · 멧돼지 · 방패병은 숲 균열 종류를 같이 써요). 새 행동(brain.js `BSK` + `brainDo`, 숫자 `RB`): 광부 땅파기 `burrow`(상태 `rburrow`, 숨은 동안 `e.inv`) · 폭탄병 흩뿌리기 `scatter` · 골렘 굴러오기 `roll`(= `lunge` + `charge` 설정) · 기사 두 번 베기 `combo`(`riftCombo`, act 끝) · 궁수 세 줄 화살 `volley`(`riftThrow`) · 주술사 치유 `heal`(상태 `rheal`, `healTo`, 맞으면 끊김). `lunge`는 이제 `d.charge`가 있을 때만.
  보스: `PHASES.r_rockking` 땅 가르기 `fissure`(`riftFissure`, 줄지어 `castZone`) → 낙석 비 → 폭주 연속 찍기 / `PHASES.r_darkknight` 받아치기 `parry`(상태 `rparry`, `riftParry`가 hitEnemy 맨 앞에서 피해 없이 반격) → 삼연 검기 → 폭주 그림자 베기.
  세트 `SETS.rrock` 균열 바위(`riftHurt` 갑옷 `p.rArm` · `riftSetUpdate` · 6세트 지진 `riftMove`) · `SETS.rexec` 처형자(`riftHitMul` · `riftExecKill` · 6세트 `riftCritSure` → `p.execCrit`). (`exec`는 전설 효과 이름이라 세트는 `rexec`.) 잡화점 '균열 세트 고르기' `riftShopDgs` · `TOWN.rsDg`. 마을 줄이 11개 넘으면 `tpRow` 30px.
  도감 둘째 쪽(`bookPg` · `bookPr` · `BOOK_PGN`, 균열 줄만, 위아래로 넘어감). 그림 요청서 `docs/던전브레이커_균열2_광산성채_그림_요청서.pdf`(`python3 tools/art/req_rift.py <저장소> <pdf> 2`, 9장: `e_r_miner/bomber/golem/knight/archer/mage/rockking/darkknight.png` + `fx_rift_fissure.png`). 새 줄 `burrow` · 골렘 `charge` · `heal` · `parry`는 그림이 오면 render.js가 바로 써요.
- 12-5: **숲 균열 그림 넣음**(12-20) — 8장 모두 받음(다시 뽑을 것 없음, 요청에 없던 아이템 아이콘 1장은 안 씀). `python3 tools/art/build_rift1.py <그림 폴더> <저장소>`(그림 이름 gob · sling · boar · shield · boss · seed · gate · aura) → `img/e_r_<적>.png` + `ESHEETS.r_<적>`(대기 키 = 원래 × 1.12, 그래서 ×`RIFT_K`는 안 곱해요 · 물들이기도 꺼져요) · efx.png `e_rift_seed`(5칸: 0~1 금이 빛남 → 2~4 수정이 솟고 흩어짐, `castZone` 종류 'rift') · `e_rift_gate`(5칸: 열림 0~2 · 닫힘 3~4, `G.rifts`) · `e_rift_aura`(6칸 되풀이, `riftAura`). Gemini 별 표시가 피격 줄 마지막 칸에 겹쳐 와서 그 칸은 대기 첫 칸으로 바꿔요. 광산 · 성채 그림은 아래 12-4 끝(`build_rift2.py`).
  **그림 9장 넣음(12-20):** 원본 `art/rift2_src/`, 스크립트 `python3 tools/art/build_rift2.py art/rift2_src . <확인 폴더>` → `img/e_r_<적>.png` + `ESHEETS.r_<적>`(대기 키 = 원래 적 × 1.12, 그래서 ×1.12 · 물들임은 자동으로 빠져요) · efx.png `e_rift_fissure`(흰 배경 그림, 5칸). 다시 돌리면 광산 · 성채 r_ 시트 · fissure 줄만 지우고 다시 붙여요. 균열 그림은 보라 빛이 많아 배경 키를 아주 진한 자홍만으로 좁혔고, 몸 안 분홍 핵 구멍은 메우고(`fillcore`), Gemini 반짝이 표시(밝은 자홍)는 지워요. 흑철 기사단장은 줄이 붙어 있어 고르게 놓인 줄 사이 빈 가로줄로 잘라요. 땅 가르기 영역은 `z.fis`(riftFissure가 붙임)라서 `e_rift_fissure` 그림(기다릴 때 0 · 1칸, 터질 때 2~4칸), 다른 'rift' 영역은 씨앗 그림 그대로.
- 12-6: **균열 3단계 — 얼음 · 용암**(12-20) — 계획 · 기록 `docs/superpowers/plans/2026-12-20-rift-stage3.md`. `RIFT_OPEN` 다섯 던전 모두, `rboss` `r_icelord` · `r_flamelord`.
  새 행동(brain.js `BSK` + `brainDo`, 숫자 `RB3` → `RB`): 서리 고블린 `slide`(charge 중 `iceSpot`, riftUpdate) · 얼음 투척병 `cage` · 서리 늑대 `howl`(`packOf` → `rushQ`, recRow 'roar') · 설인 `frost` · 빙결 주술사 `armor`(`armorTo`, 적 `e.iceArm`, riftHitMul) · 불꽃 고블린 `blast`(상태 `rblast`, `riftBlast`) · 용암 폭탄병 `lavabomb` · 화염 사냥개 `pounce`(상태 `rpounce`, `riftPounce`) · 화염 주술사 `meteor` · 용암 골렘 `vent`.
  보스: `PHASES.r_icelord` 얼음 거울 `mirrorWall`(`riftMirror` → `G.rwall`, `riftBossFx`가 화살을 되돌리고 `riftWallBlock`이 hitEnemy 맨 앞에서 벽 너머 타격을 막아요) → 고드름 비 → 폭주 얼음 감옥 / `PHASES.r_flamelord` 균열 화산 `volcano`(`riftVolcano` → `G.rvolc`, 웅덩이 하나를 키워요 — `lavaSpot` 18개 제한을 안 거쳐요) → 용암 해일 → 폭주 불기둥 행진.
  세트 `SETS.rfrost` 절대영도(`riftSetHit` 냉기 `e.frost` → `e.frozT` · `riftSetTick`이 얼린 적을 hurt로 붙잡음 · 6세트 파편 `aoe`) · `SETS.rinf` 균열 업화(`riftInfCost` · ×1.35 · 6세트 `G.rtrail` 용암 줄). 세트는 균열 밖에서도 돌아서 `riftSignals`가 `riftSetFx`를 먼저 그려요.
  도감 균열 쪽 5줄(50마리). 시험 `node tools/test/rift3.js` (부분: open,mon,slide,cage,howl,frost,armor,blast,lavabomb,pounce,meteor,vent,mirror,volcano,phase,set,book,shots · 캡처 /tmp/db-test/rift3/) · `riftfuzz`는 이제 `[횟수] [던전 번호들]` — 시간 제한 때문에 `45 0,1,2`와 `45 3,4`로 나눠 돌려요.
  그림 요청서 `docs/던전브레이커_균열3_얼음용암_그림_요청서.pdf`(`python3 tools/art/req_rift.py <저장소> <pdf> 3`, 13장: `e_r_frostgob/icethrower/wolf/yeti/icemage/flamegob/magmabomber/hound/firemage/magmagolem/icelord/flamelord.png` + `fx_rift_mirror.png`). 새 줄 frostgob `charge` · wolf `roar` · flamegob `blast` · hound `pounce`는 오면 render.js가 바로 써요.
  같이 고친 것: 빙판 위 첫 프레임에 주인공 위치가 NaN이 되던 문제(game.js `p.ivx` 기본값).
  **그림 13장 넣음(12-20):** 원본 `art/rift3_src/`, 스크립트 `python3 tools/art/build_rift3.py art/rift3_src . <확인 폴더>` (build_rift2.py와 같은 방식: 대기 키 = 원래 적 × 1.12, 진한 자홍 키 · 핵 메우기 · 반짝이 지우기) → `img/e_r_<적>.png` 12장 + efx.png `e_rift_mirror`(자홍 배경 4칸, 높이 200도트 · 바닥 기준, 오른쪽 아래 반짝이는 분홍빛만 지움 — riftfx.js `riftWallDraw`가 벽 높이에 맞춰 그려요). 이제 균열 몬스터 25종(RIFT_MON 전부) 모두 새 그림이에요.
- 다음 할 일: ③ 가라앉은 신전. 균열 숫자는 놀아 보고 맞춰요.
- 작업 폴더: 새 대화에서는 저장소가 `/home/user/corn-tech`(브랜치 `dungeon-breaker`)로 받아질 수 있어요. 테스트 경로를 위해 `ln -sfn /home/user/corn-tech /home/user/dungeon-breaker`를 먼저 해요. 그때 푸시는 `git push origin dungeon-breaker`.
