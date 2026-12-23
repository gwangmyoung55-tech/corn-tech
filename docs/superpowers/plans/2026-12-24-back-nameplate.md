# 등 장식과 이름표 만들기 계획

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (이 대화에서 직접 만들어요).

**Goal:** 등 뒤에 떠다니는 빛 장식 6가지와 머리 위 이름표를 넣고, 거울에서 색과 함께 골라요.
**Architecture:** 자료 · 저장 정리 · 그리기는 새 `js/deco.js`(dye.js 다음), 칸마다 등 위치는 파이썬이 만든 `js/back_data.js`. 그리는 함수는 부르는 쪽이 장식을 넘길 때만 그려요(동료는 그대로). 거울 창은 `mirror.js`에 탭을 더해요.
**Spec:** `docs/superpowers/specs/2026-12-24-back-nameplate-design.md` (자료 표 · 규칙은 설계를 그대로 따라요)

## Global Constraints
- 능력치 없음. 내 캐릭터에게만. 장식은 늘 몸 뒤. 던전에는 이름표 없음.
- 함께 쓰는 저장은 `OP_SHARED` · 백업 · `normSave`에 모두 넣어요.
- 시험은 하나씩, 커밋 전에 `rm -f _fuzz.html`.

## Review Focus
1. 예전 저장(값 없음) → 나무 틀 · 흰 이름 · 장식 없음
2. 왼쪽 보기 · 순간 이동 · 방 옮기기 → 장식이 화면을 가로질러 날아오지 않음
3. 저장할 때 다른 탭에 잠긴 것이 있음 → 저장 안 하고 그 탭으로
4. 위치 표에 없는 칸 → 기본 자리(오류 없음)
5. 공허의 틈 이름 빼앗기 · 주민과 겹친 이름표

## 할 일
- [x] **1. 등 위치 표** — `tools/art/back_pos.py [--check] [--sheet 폴더]`, 손본 자리 `tools/art/back_fix.json` → `BACK_POS[캐릭터]['x_y'] = [dx, dy]`(발 기준 도트), `BACK_TOP['캐릭터/갈래']`(대기 때 머리 위). 확인: 1,553칸, 모아 보기.
- [x] **2. 자료와 저장** — `DECO`, `cleanDeco(o)` · `cleanDecos(o)` · `decoOwn(id)` · `decoBuy(sl, id)` · `decoOf(sl) → { b, f, n }`. 시험 `deco.js rules`.
- [x] **3. 등 장식 그리기** — `decoBack(g, key, id, cls, cell, x, y, face, s, alpha)`, `decoFade(p, dt)`. 마을 · 던전 · 고르기 · 만들기 · 엔딩 · 수련장. 시험 `places, follow`.
- [x] **4. 이름표** — `drawPlate(cx, by, name, T, d, o) → 자리`, 마을 `villagePlate`. 시험 `plate`.
- [x] **5. 거울 탭** — `MIR.tab`, `mirOpen(cls, job, dye, done, o)`, Q · E. 시험 `mirror, phone`.
- [x] **6. 마무리** — `perf, shots`, 예전 시험(dye · slots · selui · village · void · story · op · tutbk · load · polish · memory), CLAUDE.md, 커밋 · 푸시 · 게시.
