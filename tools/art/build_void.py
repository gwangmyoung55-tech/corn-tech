#!/usr/bin/env python3
"""공허의 틈 그림 넣기: python3 tools/art/build_void.py art/void_src . <확인 폴더>
받은 그림 9장(req_void.py) → img/void.png(왕 · 한결 · 문) · img/void_faces.png · img/bg_void_far · mid · floor.png · img/end_snow.jpg + js/void_data.js(손으로 고치지 말 것)"""
import sys, os, json
import numpy as np
from PIL import Image
from scipy import ndimage
SRC, REPO, OUT = sys.argv[1:4]; os.makedirs(OUT, exist_ok=True)
raw = lambda n: np.asarray(Image.open(f'{SRC}/{n}.webp').convert('RGB')).astype(float)
# 오른쪽 아래 별 표시: 옅은 흰색이라 자홍 배경에서 투명도를 재서 되돌려요 (모서리 기준 자리는 모두 같아요)
STAR = np.median([np.clip((raw(n)[-160:-80, -160:-80, 1] - 4) / 251, 0, .5) for n in ('king_1', 'king_2', 'hangyeol')], 0); STAR[STAR < .03] = 0
def load(n):
    a = raw(n); al = STAR[..., None]; a[-160:-80, -160:-80] = np.clip((a[-160:-80, -160:-80] - 255 * al) / (1 - al), 0, 255); return a
def keyed(n):
    a = load(n); r, g, b = a[..., 0], a[..., 1], a[..., 2]; pk = np.minimum(r, b) - g
    m = ~((r > 150) & (b > 150) & (g < 90) & (abs(r - b) < 60))
    if n == 'void_door': m = ndimage.binary_fill_holes(m); m[:, 118:392] |= (np.arange(a.shape[0])[:, None] > 250) & (np.arange(a.shape[0])[:, None] < 553)   # 열린 문 안쪽 빛은 지켜요
    if n.startswith('king_') and n != 'king_face':   # 자홍이 비친 분홍 빛 → 연보라
        p = m & (r > 150) & (b > 150) & (pk > 45); m &= ~(p & (g < 110)); a[p] = (196, 168, 255)
    edge = m & ~ndimage.binary_erosion(m, iterations=2); m &= ~(edge & (pk > 70) & (abs(r - b) < 80))
    e = m & ~ndimage.binary_erosion(m, iterations=4); x = np.clip(np.minimum(a[..., 0], a[..., 2]) - a[..., 1] - (30 if n.startswith('king') else 8), 0, 255) * e * .85
    if n.startswith('king'): x *= a[..., 0] < 150
    a[..., 0] -= x; a[..., 2] -= x; return a, m
def shrink(a, m, k):
    al = m.astype(float); pm = np.dstack([a / 255 * al[..., None], al]); h, w = m.shape; nw, nh = max(1, round(w * k)), max(1, round(h * k))
    ch = [np.asarray(Image.fromarray(pm[..., i].astype(np.float32), 'F').resize((nw, nh), Image.BOX)) for i in range(4)]
    A = ch[3]; q = A > .45; o = np.zeros((nh, nw, 4), np.uint8)
    for i in range(3): o[..., i] = np.clip(ch[i] / np.maximum(A, 1e-4) * 255, 0, 255)
    o[..., 3] = q * 255; o[~q] = 0; return o
SPR = {}; FIG = {}
def put(name, a, m, k, ax, ay):
    o = shrink(a, m, k); ys, xs = np.nonzero(o[..., 3]); x0, y0 = xs.min(), ys.min(); SPR[name] = (o[y0:ys.max() + 1, x0:xs.max() + 1], ax * k - x0, ay * k - y0)
# 공허의 왕: 줄마다 [이름, 위, 아래, 발 높이, 칸 경계…]. 가운데 = 옷자락 밑단 가운데
KK = 125 / 172; F0 = {}
def king(f, rows):
    a, m = keyed(f)
    for nm, y0, y1, base, X in rows:
        FIG[nm] = []
        for i in range(len(X) - 1):
            q = np.zeros_like(m); q[y0:y1, X[i]:X[i + 1]] = m[y0:y1, X[i]:X[i + 1]]; low = np.nonzero(q[base - 40:base + 4])[1]; assert len(low), (nm, i)
            key = f'{nm}{i}'; FIG[nm].append(key); put(key, a, q, KK, (np.percentile(low, 3) + np.percentile(low, 97)) / 2, base)
king('king_1', [('idle', 0, 190, 180, [0, 170, 347, 522, 692, 864, 1040]), ('walk', 192, 380, 367, [0, 172, 350, 522, 692, 862, 1040]), ('hit', 382, 570, 556, [0, 185, 360]), ('kneel', 575, 756, 745, [0, 165, 338, 508, 690])])
# 사라지기 마지막 칸은 먼지 몇 톨뿐이라 빼고 코드에서 흐려져요
king('king_2', [('sweep', 0, 192, 180, [0, 160, 340, 512, 700, 882, 1040, 1220]), ('orbs', 194, 380, 368, [0, 172, 352, 530, 702, 877, 1060]), ('vanish', 384, 572, 558, [0, 165, 345, 512, 702, 890]), ('roar', 574, 756, 746, [0, 170, 346, 525, 705, 876, 1060])])
# 한결: 빈 칼집이어야 해서 칼 손잡이를 지워요
a, m = keyed('hangyeol')
for dx, dy in ((0, 0), (217, 5), (430, 7), (640, 10)): m[132 + dy:158 + dy, 379 + dx:410 + dx] = False
for dx in (0, 210, 421, 632):
    a[372:393, 384 + dx:393 + dx] = (74, 82, 122); a[366:393, 393 + dx:395 + dx] = (36, 32, 58); m[366:393, 393 + dx:395 + dx] = True; m[360:393, 395 + dx:418 + dx] = False
for nm, y0, y1, base, X in (('mhold', 0, 258, 247, [240, 470, 680, 890, 1110]), ('mstand', 262, 500, 492, [240, 470, 680, 890, 1110])):
    FIG[nm] = []
    for i in range(4):
        q = np.zeros_like(m); q[y0:y1, X[i]:X[i + 1]] = m[y0:y1, X[i]:X[i + 1]]; foot = np.nonzero(q[base - 14:base])[1]; key = f'{nm}{i}'; FIG[nm].append(key); put(key, a, q, 68 / 222, (foot.min() + foot.max()) / 2, base)
HF = (a, m)
# 문: 반쯤 열림 · 닫힘 · 문양 셋이 켜짐(문양 자리만 떼어 닫힌 문 위에 겹쳐요)
a, m = keyed('void_door'); DK = 172 / 470
for nm, cx in (('dopen', 254), ('dshut', 747), ('dlit', 1240)):
    q = np.zeros_like(m); q[:, cx - 215:cx + 215] = m[:, cx - 215:cx + 215]; q = ndimage.binary_opening(q, iterations=1)
    if nm != 'dlit': put(nm, a, q, DK, cx, 553); continue
    for i, (x0, x1) in enumerate(((-126, -34), (-34, 34), (34, 126))): e = np.zeros_like(m); e[140:246, cx + x0:cx + x1] = True; put(f'dmark{i}', a, e & q, DK, cx, 553)
names = sorted(SPR, key=lambda n: -SPR[n][0].shape[0]); W = 1024; x = y = 2; rh = 0; J = {}; pos = {}
for n in names:
    h, w = SPR[n][0].shape[:2]
    if x + w + 2 > W: x = 2; y += rh + 2; rh = 0
    pos[n] = (x, y); x += w + 2; rh = max(rh, h)
A = np.zeros((y + rh + 2, W, 4), np.uint8)
for n, (x, y) in pos.items(): o, ax, ay = SPR[n]; h, w = o.shape[:2]; A[y:y + h, x:x + w] = o; J[n] = [x, y, w, h, round(ax), round(ay)]
Image.fromarray(A).quantize(256, method=Image.Quantize.FASTOCTREE).save(f'{REPO}/img/void.png', optimize=True)
# 얼굴 한 칸 192: 왕 · 한결
C = 192; F = np.zeros((C, C * 2, 4), np.uint8); a, m = keyed('king_face'); F[:, :C] = shrink(a, m, C / 1024)
a, m = HF; q = np.zeros_like(m); q[510:728, 245:455] = m[510:728, 245:455]; ys, xs = np.nonzero(q); s = np.s_[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; o = shrink(a[s], q[s], min((C - 8) / (ys.max() - ys.min()), C / (xs.max() - xs.min() + 1))); h, w = o.shape[:2]; w = min(w, C); F[C - h:, C + (C - w) // 2:C + (C - w) // 2 + w] = o[:, :w]
Image.fromarray(F).save(f'{REPO}/img/void_faces.png', optimize=True)
open(f'{REPO}/js/void_data.js', 'w').write('// tools/art/build_void.py가 만든 파일 (손으로 고치지 말 것) — 공허의 틈 그림 좌표 [x, y, w, h, ax, ay]\nconst VOSPR = ' + json.dumps({'s': J, 'fig': FIG, 'fc': C}, separators=(',', ':')) + ';\n')
# 배경: 먼 곳 640×213 · 가까운 곳 키 150 · 바닥 키 152 (좌우가 이어지니 가로는 안 잘라요)
im = lambda a: Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
def seam(a, w=24):   # 왼쪽 · 오른쪽 끝의 톤 차이를 조금씩 나눠요
    d = ndimage.gaussian_filter1d(a[:, -1] - a[:, 0], 12, axis=0); r = np.linspace(0, .5, w)[None, :, None]; a = a.copy(); a[:, -w:] -= d[:, None] * r; a[:, :w] += d[:, None] * r[:, ::-1]; return a
far = seam(load('void_far')); im(far).resize((640, 213), Image.LANCZOS).quantize(96).save(f'{REPO}/img/bg_void_far.png', optimize=True)
a, m = keyed('void_mid'); y0 = np.nonzero(m.sum(1) > 40)[0].min(); o = shrink(a[y0:], m[y0:], 150 / (a.shape[0] - y0)); im4 = Image.fromarray(o); im4.quantize(64, method=Image.Quantize.FASTOCTREE).save(f'{REPO}/img/bg_void_mid.png', optimize=True)
fl = load('void_floor'); g = fl.mean(2, keepdims=True); fl = (fl * .4 + g * .6 - 128) * .8 + 74; fl = fl * np.array((.96, .93, 1.1)); im(fl).resize((760, 152), Image.LANCZOS).quantize(48).save(f'{REPO}/img/bg_void_floor.png', optimize=True)
im(load('end_snow')).save(f'{REPO}/img/end_snow.jpg', quality=90, subsampling=0, optimize=True)   # png 256색은 목도리 · 옷 색이 빠져요
# 확인 그림
L = list(FIG.items()); T = Image.new('RGB', (1100, 150 * len(L)), (70, 78, 90))
for r, (nm, fs) in enumerate(L):
    for i, n in enumerate(fs): x, y, w, h, ax, ay = J[n]; s = Image.fromarray(A[y:y + h, x:x + w]); T.paste(s, (90 + i * 150 - ax, r * 150 + 142 - ay), s)
T.save(OUT + '/figs.png'); D = Image.new('RGB', (900, 420), (40, 60, 50))
for i, n in enumerate(('dopen', 'dshut', 'dshut')):
    for q in [n] + (['dmark0', 'dmark1', 'dmark2'] if i == 2 else []): x, y, w, h, ax, ay = J[q]; s = Image.fromarray(A[y:y + h, x:x + w]); D.paste(s, (90 + i * 170 - ax, 190 - ay), s)
f = Image.fromarray(F); D.paste(f, (510, 0), f); D.paste(Image.open(f'{REPO}/img/bg_void_far.png'), (0, 200)); D.paste(im4, (-300, 262), im4); D.save(OUT + '/rest.png')
