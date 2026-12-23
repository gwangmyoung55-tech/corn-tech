#!/usr/bin/env python3
"""기억의 균열 그림 넣기: python3 tools/art/build_memory.py art/memory_src . <확인 폴더>
받은 그림 9장(req_memory.py) → img/memory.png(사람 · 문 · 나무 · 종 · 모닥불 · 빛 자리) · img/memory_faces.png + js/memory_data.js(손으로 고치지 말 것)"""
import sys, os, json
import numpy as np
from PIL import Image
from scipy import ndimage
SRC, REPO, OUT = sys.argv[1:4]; os.makedirs(OUT, exist_ok=True)
def load(n): return np.asarray(Image.open(f'{SRC}/mem_{n}.webp').convert('RGB')).astype(float)
# 오른쪽 아래 별 표시: 30% 흰색이라 자홍 배경에서 투명도를 재서 되돌려요 (모서리 기준 자리는 모두 같아요)
STAR = np.median([np.clip((load(n)[-180:-60, -180:-60, 1] - 3) / 252, 0, .4) for n in ('light', 'youth', 'props', 'tree')], 0); STAR[STAR < .02] = 0
def keyed(n):
    a = load(n); c = a[-180:-60, -180:-60]; al = STAR[..., None]; a[-180:-60, -180:-60] = np.clip((c - 255 * al) / (1 - al), 0, 255)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; m = ~((r > 150) & (b > 150) & (g < 90) & (abs(r - b) < 60))
    if n in ('light', 'haram_face'):   # 빛 조각: 자홍이 비친 분홍을 연보라로
        p = m & (r > 200) & (b > 200) & (np.minimum(r, b) - g > 38)
        if n == 'haram_face': p[:, :930] = False
        m &= ~(p & (g < 120)); a[p] = (222, 204, 255)
    if n == 'props':   # 빛 자리 둘: 분홍 번짐은 버리고 금빛으로
        q = np.zeros_like(m); q[:, 1080:] = True; m &= ~(q & (np.minimum(r, b) - g > 20)); s = q & m & (np.arange(m.shape[1]) < 1232); a[s] = a[s] * .35 + np.array((255, 226, 150)) * .65
    edge = m & ~ndimage.binary_erosion(m, iterations=2); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m &= ~(edge & (np.minimum(r, b) - g > 70) & (abs(r - b) < 80))
    if n == 'props': q = np.zeros_like(m); q[:, 480:1080] = True; a[..., 2] = np.where(q, np.minimum(b, g * .85), b)   # 불꽃의 분홍빛
    if n not in ('light', 'haram_face'):   # 바깥 테두리에 밴 자홍 기운 빼기
        e = m & ~ndimage.binary_erosion(m, iterations=5); x = np.clip(np.minimum(a[..., 0], a[..., 2]) - a[..., 1] - 6, 0, 255) * e * .85; a[..., 0] -= x; a[..., 2] -= x
    return a, m
def shrink(a, m, k):
    al = m.astype(float); pm = np.dstack([a / 255 * al[..., None], al]); h, w = m.shape; nw, nh = max(1, round(w * k)), max(1, round(h * k))
    ch = [np.asarray(Image.fromarray(pm[..., i].astype(np.float32), 'F').resize((nw, nh), Image.BOX)) for i in range(4)]
    A = ch[3]; q = A > .45; o = np.zeros((nh, nw, 4), np.uint8)
    for i in range(3): o[..., i] = np.clip(ch[i] / np.maximum(A, 1e-4) * 255, 0, 255)
    o[..., 3] = q * 255; o[~q] = 0; return o
SPR = {}
def put(name, a, m, k, ax, ay):
    o = shrink(a, m, k); ys, xs = np.nonzero(o[..., 3]); x0, y0 = xs.min(), ys.min(); SPR[name] = (o[y0:ys.max() + 1, x0:xs.max() + 1], ax * k - x0, ay * k - y0)
# 칸 나누기: 작은 조각(빛 · 불똥)은 가장 가까운 큰 덩어리에 붙여요
def cells(m, n, big):
    lab, c = ndimage.label(ndimage.binary_dilation(m, iterations=2)); S = ndimage.find_objects(lab); A = ndimage.sum(m, lab, range(1, c + 1))
    B = [i for i in range(c) if A[i] > big]; assert len(B) == n, (n, sorted(A)[-n - 4:])
    ctr = lambda i: ((S[i][0].start + S[i][0].stop) / 2, (S[i][1].start + S[i][1].stop) / 2); box = lambda i, y, x: max(S[i][0].start - y, y - S[i][0].stop, 0) + max(S[i][1].start - x, x - S[i][1].stop, 0)
    out = {i: (lab == i + 1) & m for i in B}
    for i in range(c):
        if i in out or A[i] < 12: continue
        y, x = ctr(i); j = min(B, key=lambda q: box(q, y, x))
        if box(j, y, x) < 60: out[j] = out[j] | ((lab == i + 1) & m)
    return [(S[i], out[i]) for i in B]
def people(f, h, rows):   # h = 게임 도트 키(첫 칸 기준), 줄 차례 [대기, 말하기, …]
    a, m = keyed(f); C = cells(m, sum(rows), 4000); C.sort(key=lambda q: q[0][0].stop); L = []; k = h / (C[0][0][0].stop - C[0][0][0].start - 4)
    for ri, n in enumerate(rows):
        r = sorted(C[:n], key=lambda q: q[0][1].start); C = C[n:]; g = max(s[0].stop for s, _ in r); names = []
        for i, (s, q) in enumerate(r):   # 가운데 = 머리 가운데 (손 · 지팡이에 안 흔들려요)
            hd = np.nonzero(q[s[0].start:s[0].start + int((s[0].stop - s[0].start) * .16)])[1]; nm = f'{f}_{ri}_{i}'; put(nm, a, q, k, (hd.min() + hd.max()) / 2, s[0].stop - 2); names.append(nm)
        L.append(names)
    return L
FIG = {'child': people('child', 44, [4, 4]), 'youth': people('youth', 66, [4, 4]), 'light': people('light', 66, [4, 4, 3]), 'granny': people('granny', 52, [4, 4, 6])}
def row(f, names, k, big, bottom=True):
    a, m = keyed(f); C = sorted(cells(m, len(names), big), key=lambda q: q[0][1].start)
    for nm, (s, q) in zip(names, C):
        put(nm, a, q, k, (s[1].start + s[1].stop) / 2, s[0].stop - 2)
row('folk', [f'folk{i}' for i in range(6)], 64 / 362, 4000)
FIG['man'] = [[f'folk{i}'] for i in range(6)]
row('door', ['door', 'door_hand', 'door_snow'], 140 / 585, 9000); row('tree', ['tree'], 120 / 855, 9000)
row('props', ['bell0', 'bell1', 'bell2', 'fire0', 'fire1', 'fire2', 'fire3', 'pool0', 'pool1'], .30, 1500)
for i in range(3):   # 종은 고리를 기준으로 흔들려요
    o, ax, ay = SPR[f'bell{i}']; top = np.nonzero(o[:4, :, 3])[1]; SPR[f'bell{i}'] = (o, (top.min() + top.max()) / 2, 0)
for i in range(4): o, ax, ay = SPR[f'fire{i}']; low = np.nonzero(o[-10:, :, 3])[1]; SPR[f'fire{i}'] = (o, (low.min() + low.max()) / 2, ay)
for i in range(2): o, ax, ay = SPR[f'pool{i}']; SPR[f'pool{i}'] = (o, o.shape[1] / 2, o.shape[0] / 2)
names = sorted(SPR, key=lambda n: -SPR[n][0].shape[0]); W = 512; x = y = 2; rh = 0; J = {}; pos = {}
for n in names:
    h, w = SPR[n][0].shape[:2]
    if x + w + 2 > W: x = 2; y += rh + 2; rh = 0
    pos[n] = (x, y); x += w + 2; rh = max(rh, h)
A = np.zeros((y + rh + 2, W, 4), np.uint8)
for n, (x, y) in pos.items(): o, ax, ay = SPR[n]; h, w = o.shape[:2]; A[y:y + h, x:x + w] = o; J[n] = [x, y, w, h, round(ax), round(ay)]
Image.fromarray(A).save(f'{REPO}/img/memory.png', optimize=True)
# 얼굴 한 칸 192: 아이 · 젊은이 · 빛 · 늙은 여인 · 마을 사람 (뒤의 둘은 동작 그림의 머리)
C = 192; F = np.zeros((C, C * 5, 4), np.uint8)
def face(i, a, q, cx=None):
    ys, xs = np.nonzero(q); s = np.s_[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; k = (C - 12) / (ys.max() + 1 - ys.min()); o = shrink(a[s], q[s], k); h, w = o.shape[:2]
    c = w / 2 if cx is None else (cx - xs.min()) * k; x0 = int(np.clip(c - C / 2, 0, max(0, w - C))); o = o[:, x0:x0 + C]; w = o.shape[1]; F[C - h:C, i * C + (C - w) // 2:i * C + (C - w) // 2 + w] = o
a, m = keyed('haram_face'); m[588:] = False
for i, (s, q) in enumerate(sorted(cells(m, 3, 9000), key=lambda q: q[0][1].start)): h = np.nonzero(q[s[0].start:s[0].start + 200])[1]; face(i, a, q, (h.min() + h.max()) / 2)
for i, f, big in ((3, 'granny', 4000), (4, 'folk', 4000)):
    a, m = keyed(f); n = 14 if f == 'granny' else 6; L = cells(m, n, big); s, q = min(L, key=lambda q: q[0][0].stop * 2 + q[0][1].start) if i == 3 else sorted(L, key=lambda q: q[0][1].start)[2]
    y0 = s[0].start; q = q.copy(); q[y0 + int((s[0].stop - y0) * (.5 if i == 3 else .34)):] = False; h = np.nonzero(q[y0:y0 + 50])[1]; face(i, a, q, (h.min() + h.max()) / 2)
Image.fromarray(F).save(f'{REPO}/img/memory_faces.png', optimize=True)
open(f'{REPO}/js/memory_data.js', 'w').write('// tools/art/build_memory.py가 만든 파일 (손으로 고치지 말 것) — 기억의 균열 그림 좌표 [x, y, w, h, ax, ay]\nconst MSPR = ' + json.dumps({'s': J, 'fig': FIG, 'face': ['child', 'youth', 'light', 'granny', 'man'], 'fc': C}, separators=(',', ':')) + ';\n')
def show(A, f, z): im = Image.new('RGB', (A.shape[1], A.shape[0]), (74, 92, 96)); p = Image.fromarray(A); im.paste(p, (0, 0), p); im.resize((im.width * z, im.height * z), 0).save(f'{OUT}/{f}.png')
show(A, 'atlas', 3); show(F, 'faces', 1); print(A.shape, {n: J[n] for n in ('child_0_0', 'youth_0_0', 'light_0_0', 'granny_0_0', 'folk0', 'folk5', 'door', 'door_snow', 'tree', 'bell0', 'fire0', 'pool0')})
