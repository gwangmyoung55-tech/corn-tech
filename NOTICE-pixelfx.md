# pixelfx 효과 그림 고지

`img/px/` 안의 효과 그림(장비 빛기둥 · 줍기 반짝임 · 치명타 · 클리어 상자 · 보스 땅울림 · 덩굴 묶기 · 기절 별 · 쓰러짐 연기 · 보스 영혼 · 던전 날씨)은
[pixelfx](https://github.com/patch-gg/pixelfx)의 효과 코드로 미리 뽑은 그림이에요. pixelfx는 MIT 라이선스예요.

- 쓴 효과: `pickups/loot-beam` (등급 색 5가지, 칼 그림 없이) · `pickups/collect-burst` (등급 색 5가지) · `impacts/crit-hit` · `pickups/chest-open`
  · `nature/quake` · `impacts/heavy-landing` · `nature/root-snare` · `status/stunned` · `spawn/poof` · `spawn/soul-rise`
  · `weather/falling-leaves` (숲) · `weather/fireflies` (광산 불티 색으로) · `weather/fog` (요새, 밝은 색으로)
- 캐릭터가 나오는 효과는 `--no-actor`로 사람 모형 없이 효과만 뽑았어요.
- 바꾼 점: `loot-beam`에 `item: false` 옵션을 더해 바닥의 칼 그림을 빼고 기둥만 뽑았어요 (게임이 장비 아이콘을 따로 그려요).
- 바꾼 점: `falling-leaves`·`fireflies`에 `haze: false`(화면을 어둡게 덮는 막 없애기) · `ground: false`(바닥 낙엽·풀 없애기) 옵션을,
  `falling-leaves`에 `count`(잎 개수) · `rest: false`(바닥에 내려앉은 잎 안 그리기) 옵션을 더했어요. 게임 배경 위에 겹쳐 그리기 위해서예요.
- 뽑은 방법: `node tools/render.mjs <효과> --sheet --fps 15~20 --opts '{"palette": [...]}'` → 칸을 모아 256색으로 줄임
- pixelfx의 일부 효과 코드는 Sprite Fusion의 오픈소스 효과(Hugo Duprez, MIT)를 바탕으로 해요.
- pixelfx 갤러리의 글꼴(Patch Pixel)은 MIT가 아니라서 쓰지 않았어요.

## pixelfx 라이선스 원문

```
MIT License

Copyright (c) 2026 Patch
Copyright (c) 2026 Hugo Duprez

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
