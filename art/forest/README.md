# 고블린 숲 배경 — Pixelcore로 만든 층

Pixelcore(https://github.com/xikhar/pixelcore, MIT)의 엔진으로 빛과 그림자를 계산해 구운 배경이다.

- `brief.py` → `brief.json`: 설계도(나무, 담, 바닥, 횃불 기둥의 위치·재질·빛). 화면 1000×360 도트 = 게임의 방 1500칸.
- `DECISIONS.md`: Pixelcore 방식의 프레임 명세.
- 층마다 따로 렌더한 뒤 `compose.py`로 하늘을 오려 `img/bg_*.png`를 만든다.
  - `bg_sky` 하늘(거의 고정), `bg_moon` 달, `bg_far` 먼 숲(0.15배 속도), `bg_mid` 가까운 숲(0.35배), `bg_play` 담·바닥·횃불 기둥(캐릭터와 같은 속도).
- 횃불 불꽃과 빛 웅덩이, 별 반짝임은 게임 코드가 그린다(일렁이는 것들).
- 이 스크립트들의 경로는 작업할 때 쓴 임시 폴더 기준이라, 다시 돌리려면 경로를 고쳐야 한다.
