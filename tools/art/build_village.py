#!/usr/bin/env python3
"""걷는 마을 그림 넣기: python3 tools/art/build_village.py art/village_src . <확인 폴더>
받은 그림 25장 + 던전 문 → img/village.png(건물 · 소품 · 주민) · img/village_faces.png · img/vil_<배경>.png + js/village_data.js(손으로 고치지 말 것)"""
import sys, os, json
import numpy as np
from PIL import Image
from scipy import ndimage
SRC, REPO, OUT = sys.argv[1:4]; os.makedirs(OUT, exist_ok=True)
def load(n):
    for e in ('.png', '.webp'):
        if os.path.exists(f'{SRC}/{n}{e}'): return np.asarray(Image.open(f'{SRC}/{n}{e}').convert('RGB')).astype(float)
    raise SystemExit('없음 ' + n)
# ── 오른쪽 아래 별 표시: 30% 흰색이 덮인 것이라, 자홍 배경에서 투명도를 재서 되돌려요 (모서리 기준 자리는 모두 같아요)
def corner(n): return load(n)[-180:-60, -180:-60]
STAR = np.median([np.clip((corner(n)[..., 1] - 3) / 252, 0, .4) for n in ('folk_kong', 'folk_duchil', 'vil_souvenirs', 'vil_cracks', 'folk_bangul')], 0)
STAR[STAR < .02] = 0
def unstar(a):
    a = a.copy(); c = a[-180:-60, -180:-60]; al = STAR[..., None]; a[-180:-60, -180:-60] = np.clip((c - 255 * al) / (1 - al), 0, 255); return a
def keyed(n):
    a = unstar(load(n)); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    bg = (r > 150) & (b > 150) & (g < 90) & (abs(r - b) < 60); m = ~bg
    m = ndimage.binary_opening(m, iterations=1) | (m & ndimage.binary_erosion(m))
    # 가장자리에 번진 자홍: 바깥 2도트에서 분홍빛이 강하면 지워요
    edge = m & ~ndimage.binary_erosion(m, iterations=2); m &= ~(edge & (np.minimum(r, b) - g > 70) & (abs(r - b) < 80))
    return a, m
def shrink(a, m, k):
    al = m.astype(float); pm = np.dstack([a / 255 * al[..., None], al]); h, w = m.shape; nw, nh = max(1, round(w * k)), max(1, round(h * k))
    ch = [np.asarray(Image.fromarray(pm[..., i].astype(np.float32), 'F').resize((nw, nh), Image.BOX)) for i in range(4)]
    A = ch[3]; q = A > .45; o = np.zeros((nh, nw, 4), np.uint8)
    for i in range(3): o[..., i] = np.clip(ch[i] / np.maximum(A, 1e-4) * 255, 0, 255)
    o[..., 3] = q * 255; o[~q] = 0; return o
def blobs(m, n, grow=3):
    lab, c = ndimage.label(ndimage.binary_dilation(m, iterations=grow)); B = []
    for i, s in enumerate(ndimage.find_objects(lab)):
        q = m & (lab == i + 1) if False else (m[s] & (lab[s] == i + 1)); B.append((q.sum(), s, q))
    B.sort(key=lambda q: -q[0]); return B[:n]
SPR = {}   # 이름 → (RGBA, 기준점 x, 기준점 y)
def trim(o, ax, ay):
    ys, xs = np.nonzero(o[..., 3]); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; return o[y0:y1, x0:x1], ax - x0, ay - y0
def put(name, a, m, k, ax, ay):
    o = shrink(a, m, k); SPR[name] = trim(o, ax * k, ay * k)
# ── 건물 (표지판 · 문 자리는 원본 픽셀)
BLD = { 'chief': ('vil_chief', .31, 684, (686, 457, 146)), 'inn': ('vil_inn', .31, 743, (743, 428, 150)), 'gate': ('dungeon_gate', .25, 576, (576, 213, 240)) }
META = {}
for n, (f, k, door, sign) in BLD.items():
    a, m = keyed(f); B = blobs(m, 1)[0]; q = np.zeros_like(m); q[B[1]] = B[2]
    # 바닥 양끝의 점선: 세로로 얇은 것만 지워요
    ys = np.nonzero(q.any(1))[0]; bot = ys.max(); low = q.copy(); low[:bot - 14] = False; thick = ndimage.binary_opening(low, np.ones((9, 1))); q[bot - 14:] = thick[bot - 14:]; q[bot - 14:bot - 8] |= low[bot - 14:bot - 8] & q[bot - 24:bot - 18]
    ys, xs = np.nonzero(q); cx = (xs.min() + xs.max()) / 2; by = ys.max() + 1
    put(n, a, q, k, cx, by); META[n] = {'door': round((door - cx) * k), 'sign': [round((sign[0] - cx) * k), round((sign[1] - by) * k), round(sign[2] * k)]}
# ── 나무 · 소품 · 기념품 · 금
def row(f, names, k, ground=True, grow=3):
    a, m = keyed(f); B = sorted(blobs(m, len(names) + 6, grow), key=lambda q: q[1][1].start)
    B = [q for q in B if q[0] > 900 * (1 if ground else .5)]
    assert len(B) == len(names), (f, len(B), [(q[0], q[1][1].start) for q in B])
    for n, (_, s, q) in zip(names, B): put(n, a[s], q, k, q.shape[1] / 2, np.nonzero(q.any(1))[0].max() + 1)
row('vil_tree', ['elm', 'elm_bloom'], .30)
def lampfix():   # 켜진 등의 분홍빛 번짐은 버리고 (빛은 게임이 그려요) 기둥 · 등만
    a, m = keyed('vil_props'); r, g, b = a[..., 0], a[..., 1], a[..., 2]; m &= ~((r > 185) & (b > 105) & (g < b + 26) & (r - g > 45)); return a, m
_k = keyed; keyed_props = lampfix()
keyed = lambda n: keyed_props if n == 'vil_props' else _k(n)
row('vil_props', ['board', 'lamp', 'lamp_off', 'fence', 'well', 'bench'], .27, grow=2)
row('vil_souvenirs', ['sv_forest', 'sv_mine', 'sv_fort', 'sv_ice', 'sv_lava', 'sv_temple', 'sv_spire'], .17, False, 6)
row('vil_cracks', ['crack1', 'crack2', 'rock', 'lamp_down', 'fence_down'], .5, False, 16)
# ── 주민: 줄 4개 [대기 4 · 걷기 6 · 말하기 4 · 반응 2], 키 = folk.js look.h × 2/3
FH = {'duchil': 100, 'bangul': 92, 'hanseol': 104, 'euncho': 82, 'bau': 106, 'kong': 62}
FROW = [4, 6, 4, 2]; FOLK = {}
for n, h in FH.items():
    a, m = keyed('folk_' + n); B = [q for q in blobs(m, 40, 4) if q[0] > 2500]; B.sort(key=lambda q: (round((q[1][0].stop) / 189), q[1][1].start))
    rows = {}; [rows.setdefault(round(q[1][0].stop / 189), []).append(q) for q in B]; R = [rows[k] for k in sorted(rows)]
    assert [len(r) for r in R] in ([4, 6, 4, 2], [4, 7, 4, 2]), (n, [len(r) for r in R])
    if len(R[1]) == 7: R[1] = R[1][:6]
    # 몸 높이: 창 · 지팡이를 빼고 첫 대기 칸의 왼쪽 60%에서
    s, q = R[0][0][1], R[0][0][2]; body = q[:, :int(q.shape[1] * .62)]; ys = np.nonzero(body.sum(1) > 4)[0]; k = h * 2 / 3 / (ys.max() + 1 - ys.min()); FOLK[n] = []
    for ri, r in enumerate(R):
        L = []
        for i, (_, s, q) in enumerate(r):
            feet = q[int(q.shape[0] * .45):int(q.shape[0] * .8)].copy()
            if n in ('bau', 'hanseol', 'euncho') and ri != 1: feet[:, int(q.shape[1] * .72):] = False   # 창 · 지팡이는 가운데 계산에서 빼요
            fx = np.median(np.nonzero(feet)[1]); nm = f'{n}_{ri}_{i}'; bodyq = q.copy()
            if n == 'bau': bodyq[:, int(q.shape[1] * .72):] = False
            put(nm, a[s], q, k, fx, np.nonzero(bodyq.any(1))[0].max() + 1); L.append(nm)
        FOLK[n].append(L)
# ── 한 장에 모으기
names = sorted(SPR, key=lambda n: -SPR[n][0].shape[0]); W = 768; x = y = rh = 2; pos = {}
for n in names:
    h, w = SPR[n][0].shape[:2]
    if x + w + 2 > W: x = 2; y += rh + 2; rh = 0
    pos[n] = (x, y); x += w + 2; rh = max(rh, h)
A = np.zeros((y + rh + 2, W, 4), np.uint8); J = {}
for n, (x, y) in pos.items(): o, ax, ay = SPR[n]; h, w = o.shape[:2]; A[y:y + h, x:x + w] = o; J[n] = [x, y, w, h, round(ax), round(ay)]
Image.fromarray(A).save(f'{REPO}/img/village.png', optimize=True)
# ── 얼굴: 한 칸 192, 가로 표정 3 × 세로 주민 6 (바닥 · 가운데 맞춤)
C = 192; F = np.zeros((C * 6, C * 3, 4), np.uint8)
for yi, n in enumerate(FH):
    a, m = _k('face_' + n); B = sorted(blobs(m, 3, 4), key=lambda q: q[1][1].start); hh = max(q[2].shape[0] for q in B); k = (C - 10) / hh
    for xi, (_, s, q) in enumerate(B):
        o = shrink(a[s], q, k); w0 = B[0][2].shape[1] * k; h, w = o.shape[:2]; w = min(w, C); o = o[:, :w]; x0 = int(np.clip((C - w0) / 2, 0, C - w)) if w <= C else 0
        F[(yi + 1) * C - h:(yi + 1) * C, xi * C + x0:xi * C + x0 + w] = o
Image.fromarray(F).quantize(256, method=Image.FASTOCTREE, dither=0).save(f'{REPO}/img/village_faces.png', optimize=True)
# ── 배경: 방 640×360 · 먼 하늘 640×220 · 돌길 640×152
def bg(a, w, h): return np.asarray(Image.fromarray(a.astype(np.uint8)).resize((w, h), Image.LANCZOS))
def save(n, a): Image.fromarray(a).save(f'{REPO}/img/{n}.png', optimize=True)
save('vil_far', bg(unstar(load('vil_far')), 640, 360)[38:258]); save('vil_floor', bg(unstar(load('vil_floor')), 640, 160)[:152])
for r in ('forge', 'shop', 'dojo', 'chief', 'inn'):
    a = unstar(load('vil_room_' + r))
    if r == 'inn':   # 기념품 7개가 놓이게, 짧은 선반을 오른쪽 빈 벽에 길게 이어 그려요
        y0, y1 = 262, 306; sh = a[y0:y1, 492:668].copy(); wall = np.median(a[y0 - 6:y0 - 2, 492:668], (0, 1)); hit = abs(sh - wall).sum(2) > 60; hit = ndimage.binary_opening(hit, iterations=1)
        L, M, Rr = slice(0, 40), slice(60, 116), slice(136, 176); X = 700
        for sl, n in ((L, 1), (M, 5), (Rr, 1)):
            for _ in range(n): c, h = sh[:, sl], hit[:, sl]; w = c.shape[1]; d = a[y0:y1, X:X + w]; d[h] = c[h]; X += w
    save('vil_room_' + r, bg(a, 640, 360))
D = {'s': J, 'folk': FOLK, 'bld': META, 'face': list(FH), 'fc': C}
open(f'{REPO}/js/village_data.js', 'w').write('// tools/art/build_village.py가 만든 파일 (손으로 고치지 말 것) — 마을 그림 좌표 [x, y, w, h, ax, ay]\nconst VSPR = ' + json.dumps(D, separators=(',', ':')) + ';\n')
# 확인용
im = Image.new('RGB', (A.shape[1], A.shape[0]), (90, 110, 120)); im.paste(Image.fromarray(A), (0, 0), Image.fromarray(A)); im.resize((im.width * 2, im.height * 2), 0).save(f'{OUT}/atlas.png')
im = Image.new('RGB', (F.shape[1], F.shape[0]), (44, 58, 74)); im.paste(Image.fromarray(F), (0, 0), Image.fromarray(F)); im.save(f'{OUT}/faces.png')
R = Image.new('RGB', (1280, 1080 + 190))
for i, n in enumerate(['vil_room_forge', 'vil_room_shop', 'vil_room_dojo', 'vil_room_chief', 'vil_room_inn', 'vil_far', 'vil_floor']): R.paste(Image.open(f'{REPO}/img/{n}.png'), (i % 2 * 640, i // 2 * 360))
R.save(f'{OUT}/rooms.png'); print(A.shape, META, {n: J[n + '_0_0'][2:] for n in FH})
