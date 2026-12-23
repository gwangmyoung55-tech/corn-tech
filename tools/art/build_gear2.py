#!/usr/bin/env python3
"""장비 아이콘 2차 넣기: python3 tools/art/build_gear2.py art/gear2_src . <확인 폴더>
받은 그림 9장(req_gear2.py) → img/gear.png 5칸 × 9줄 (칸 96px, 줄 = 아렌 · 무진 · 세린 무기 · 투구 · 갑옷 · 신발 · 장신구 · 장갑 · 허리띠, 칸 = 단계 Ⅰ~Ⅴ)
1차 아이콘(왼쪽 3칸 × 위 7줄)은 그대로 두고 나머지만 새로 붙여요. 다시 돌려도 결과가 같아요."""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage
SRC, REPO, OUT = sys.argv[1:4]; os.makedirs(OUT, exist_ok=True)
C, FIT = 96, 92
ROWS = [('wpn_aren', 2), ('wpn_mujin', 2), ('wpn_serin', 2), ('head', 2), ('body', 2), ('feet', 2), ('acc', 2), ('glove', 5), ('belt', 5)]
def load(n): return np.asarray(Image.open(f'{SRC}/gear2_{n}.webp').convert('RGB')).astype(float)
# 오른쪽 아래 별 표시: 옅은 흰색이라 자홍 바탕에서 짙기를 재서 되돌려요 (같은 크기 그림은 자리가 같아요)
B = np.s_[-190:-50, -190:-50]
def star(names): s = np.median([np.clip((load(n)[B][..., 1] - 4) / 251, 0, .5) for n in names], 0); s[s < .02] = 0; return s
STAR = {2: star(['wpn_aren', 'wpn_mujin', 'wpn_serin', 'head', 'acc']), 5: star(['glove', 'belt'])}
def cut(n, cnt):
    a = load(n); al = STAR[cnt][..., None]; a[B] = np.clip((a[B] - 255 * al) / (1 - al), 0, 255)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; pink = np.minimum(r, b) - g
    m = ~((r > 140) & (b > 140) & (pink > 90) & (abs(r - b) < 70))
    edge = m & ~ndimage.binary_erosion(m, iterations=3); m &= ~(edge & (pink > 60) & (abs(r - b) < 80) & (r > 110))   # 테두리에 남은 자홍
    x = np.clip(np.where((r > b * .8) & (b > r * .55), pink, 0) - 4, 0, 255) * m;   # 손가락 사이 · 테두리에 비친 자홍빛 (남색은 r이 작아서 그대로)
    a[..., 0] -= x; a[..., 2] -= x
    lab, k = ndimage.label(m, np.ones((3, 3))); A = ndimage.sum(m, lab, range(1, k + 1)); m &= np.isin(lab, [i + 1 for i in range(k) if A[i] >= 60])
    w = m.shape[1] / cnt; out = []
    for i in range(cnt):   # 고르게 나눠요 (장화 두 짝이 따로 떨어져 있어도 한 칸)
        x0, x1 = round(i * w), round((i + 1) * w); q = m[:, x0:x1]; assert q.any() and not q[:, 0].any() and not q[:, -1].any(), (n, i, '칸 경계에 걸림')
        ys, xs = np.nonzero(q); s = np.s_[ys.min():ys.max() + 1, x0 + xs.min():x0 + xs.max() + 1]; out.append((a[s], m[s]))
    return out
def cell(a, m):
    h, w = m.shape; k = FIT / max(h, w); nw, nh = max(1, round(w * k)), max(1, round(h * k)); al = m.astype(np.float32)
    ch = [np.asarray(Image.fromarray((p * al).astype(np.float32)).resize((nw, nh), Image.BOX)) for p in (a[..., 0], a[..., 1], a[..., 2], np.ones_like(al))]
    A = ch[3]; o = np.zeros((nh, nw, 4), np.uint8)
    for i in range(3): o[..., i] = np.clip(ch[i] / np.maximum(A, 1e-4), 0, 255)
    o[..., 3] = np.clip(A * 255, 0, 255); o[A < .06] = 0
    im = Image.new('RGBA', (C, C)); im.paste(Image.fromarray(o), ((C - nw) // 2, (C - nh) // 2)); return im
P = f'{REPO}/img/gear.png'; old = Image.open(P).convert('RGBA').crop((0, 0, 3 * C, 7 * C)); at = Image.new('RGBA', (5 * C, 9 * C)); at.paste(old, (0, 0))
for r, (n, cnt) in enumerate(ROWS):
    for i, (a, m) in enumerate(cut(n, cnt)): at.paste(cell(a, m), ((5 - cnt + i) * C, r * C))
at.save(P, optimize=True)
bg = Image.new('RGBA', at.size, (20, 34, 30, 255)); bg.alpha_composite(at); bg.convert('RGB').resize((960, 1728), Image.NEAREST).save(f'{OUT}/gear2.png'); print('OK', at.size)
