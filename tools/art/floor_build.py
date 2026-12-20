# ⑨ 바닥 함정 그림 넣기: Gemini 그림 4장(자홍 배경) → img/floor.png(조각 모음) + js/floor_data.js(좌표 · 자를 칸)
# python3 tools/art/floor_build.py <그림 폴더> <저장소> <확인 폴더> [물 그림 폴더]
#   물 그림 폴더(12-7 신전): water_long.png · water_round.png — 주면 water 종류도 만들어요 (보통 art/temple_src)
#   그림 폴더: floor_lava_long.png · floor_lava_round.png · floor_ice_long.png · floor_ice_round.png
# 조각 (종류마다): rim(테두리 + 안쪽 빛 띠) · mask(모양 틀, 흰색) · pat(안쪽 무늬, 이음매 자르기 짜깁기라 그냥 되풀이해도 이음매 없음) · round(폭 48 · 80 · 120)
# 자를 칸: L · R = 양 끝 조각 폭, b0..b1 = 세로로 되풀이할 가운데 줄 (js/floor.js의 floorSlice가 써요)
# 안쪽: inL · inR · inT · inB = 테두리(+빛 띠) 두께 — 움직임 효과(빛 · 거품)가 돌 · 눈 위로 번지지 않게 floorInner가 써요
import sys, os, json
import numpy as np
from PIL import Image
from scipy import ndimage

SRC, REPO, CHK = sys.argv[1], sys.argv[2], sys.argv[3]
WSRC = sys.argv[4] if len(sys.argv) > 4 else None
KINDS = {'lava': (SRC, 'floor_lava_{}.png'), 'ice': (SRC, 'floor_ice_{}.png')}
if WSRC: KINDS['water'] = (WSRC, 'water_{}.png')
S = 1 / 6                      # 원본 → 도트(640×360 격자) 배율
ROUND_W = [48, 80, 120]        # 둥근 그림 폭(도트)
ROUND_AR = 2.22                # 게임 타원 r × 0.45r
BAND_TOL, BAND_MAX = 1, 10     # 세로로 되풀이할 끝 줄: 끝점에서 1px 안 · 최대 10줄 (넓히면 옆이 물결쳐요)
GLOW = 2                       # 테두리 조각에 함께 넣을 안쪽 빛 띠 두께 (용암 노란 테 · 얼음 그늘)
GLOW_SIDE = 0                  # 양 끝 되풀이 줄에도 빛 띠를 넣을지
SPW, SPH = 192, 96             # 안쪽 무늬 타일 크기(도트)
os.makedirs(CHK, exist_ok=True)


def lum(a): return (a[..., 0] * 3 + a[..., 1] * 6 + a[..., 2]) / 10


def cut(kind, part):
    """자홍 빼기 → 가장 큰 덩어리(✦ 표시 · 작은 반짝이 빠짐) → 구멍 메우기 → 3px 깎기(번짐) → bbox"""
    d, pat_ = KINDS[kind]
    a = np.asarray(Image.open(os.path.join(d, pat_.format(part))).convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    fg = np.sqrt((r - 255) ** 2 + g ** 2 + (b - 255) ** 2) > 110
    lab, n = ndimage.label(fg)
    sz = ndimage.sum(fg, lab, range(1, n + 1))
    fg = ndimage.binary_fill_holes(lab == 1 + int(np.argmax(sz)))
    fg = ndimage.binary_erosion(fg, iterations=3)
    ys, xs = np.where(fg)
    return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1], fg[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def shrink(a, fg, w, h):
    """미리 곱한 알파로 BOX 줄이기 → 딱딱한 알파(≥128)"""
    pre = np.dstack([a * fg[..., None], fg * 255.0]).astype(np.float32)
    sm = np.stack([np.asarray(Image.fromarray(pre[..., c], 'F').resize((w, h), Image.BOX)) for c in range(4)], -1)
    al = sm[..., 3]; keep = al >= 128
    rgb = sm[..., :3] / np.maximum(al[..., None] / 255, 1e-3)
    return np.dstack([np.clip(rgb, 0, 255) * keep[..., None], keep * 255]).astype(np.uint8)


def rim_of(kind, im):
    """테두리(용암 = 회색 돌, 얼음 = 눈) 중 바깥과 이어진 것 + 바깥에서 2px 안 → 닫기 · 작은 구멍 메우기"""
    a = im[..., :3].astype(int); op = im[..., 3] > 0
    mx, mn, L = a.max(-1), a.min(-1), lum(a)
    if kind == 'lava': cls = ((mx - mn) < 70) & (L < 120) | (L < 60)
    elif kind == 'ice': cls = (mn > 190) & ((a[..., 2] - a[..., 0]) < 45)
    else: cls = ~(((a[..., 2] - a[..., 0]) > 55) & ((a[..., 1] - a[..., 0]) > 35))   # 물: 청록 물이 아닌 것 = 돌 · 이끼 테두리
    cls &= op
    opp, clp = np.pad(op, 2), np.pad(cls, 2); out = ~opp      # 그림 끝 줄도 '바깥'과 맞닿게 2px 둘러싸기
    lab, _ = ndimage.label(clp | out)
    rim = np.isin(lab, np.unique(lab[out])) & clp
    rim |= opp & (ndimage.distance_transform_edt(opp) <= 2)
    rim = (ndimage.binary_closing(rim, iterations=1) & opp)[2:-2, 2:-2]
    holes = op & ~rim; lab, n = ndimage.label(holes)
    if n:
        sz = ndimage.sum(holes, lab, range(1, n + 1))
        rim |= np.isin(lab, [i + 1 for i, s in enumerate(sz) if s < 6])
    return rim


def edges(op):
    h, w = op.shape
    top = np.array([np.argmax(op[:, x]) if op[:, x].any() else h for x in range(w)])
    bot = np.array([h - 1 - np.argmax(op[::-1, x]) if op[:, x].any() else -1 for x in range(w)])
    left = np.array([np.argmax(op[y]) if op[y].any() else w for y in range(h)])
    right = np.array([w - 1 - np.argmax(op[y, ::-1]) if op[y].any() else -1 for y in range(h)])
    return top, bot, left, right


def caps(op):
    """L · R = 양 끝 조각 폭: 처음으로 위 · 아래 가장자리가 가운데 절반의 중앙값 ±1 안에 드는 열"""
    h, w = op.shape
    top, bot, left, right = edges(op)
    mid = slice(w // 4, 3 * w // 4)
    mt, mb = np.median(top[mid]), np.median(bot[mid])
    ok = (np.abs(top - mt) <= 1) & (np.abs(bot - mb) <= 1)
    return int(np.argmax(ok)), int(np.argmax(ok[::-1])), int(mt), int(mb)


def clear_rows(rim, op, L, R):
    """가운데 열(L ~ w−R)이 모두 테두리가 아닌 줄 범위 [y0, y1)"""
    h, w = rim.shape; inner = op & ~rim
    rows = [y for y in range(h) if inner[y, L:w - R].all()]
    return min(rows), max(rows) + 1


def band(op, y0, y1):
    """b0..b1 = 세로로 되풀이할 가운데 줄: 양 끝 x가 끝점에서 BAND_TOL 안인 줄, 최대 BAND_MAX줄,
    가운데 열에선 테두리가 없는 줄([y0, y1)) 안에서만"""
    h, w = op.shape
    _, _, left, right = edges(op)
    tip = (left <= left.min() + BAND_TOL) & (right >= right.max() - BAND_TOL)
    tip[:y0] = False; tip[y1:] = False
    c = min(max(h // 2, y0), y1 - 1)                     # 그림 가운데 줄에서 (테두리 없는 줄 안으로)
    if not tip[c]:
        ys = np.where(tip)[0]; c = int(ys[np.argmin(np.abs(ys - c))]) if len(ys) else c
    b0 = c
    while b0 > 0 and tip[b0 - 1]: b0 -= 1
    b1 = c + 1
    while b1 < h and tip[b1]: b1 += 1
    while b1 - b0 > BAND_MAX:
        if c - b0 > b1 - 1 - c: b0 += 1
        else: b1 -= 1
    while b1 - b0 < 3: b0, b1 = max(y0, b0 - 1), min(y1, b1 + 1)
    return b0, b1


def pattern(kind, im, rim, L, R):
    """안쪽 무늬: 테두리 안쪽 띠에서 타원 조각을 무작위로 떼어 감싸며(오른쪽 끝 ↔ 왼쪽, 아래 ↔ 위) 뿌린 SPW×SPH 타일
    → 그냥 되풀이해도 이음매가 없고, 뒤집어 붙일 때 생기는 마름모 · 줄무늬 대칭도 없어요.
    용암은 큰 조각(굳은 껍질 모양이 살아요), 얼음은 작은 조각 + 빛줄기 든 밝은 조각 빼기.
    (12-19 시험: 이음매 자르기 짜깁기는 원본 띠가 17~26줄뿐이라 키 큰 웅덩이에서 가로 줄 · 되풀이 무늬가 보여서 안 씀)"""
    h, w = rim.shape; y0, y1 = clear_rows(rim, im[..., 3] > 0, L, R)
    src = im[y0:y1, L:w - R, :3]; sh, sw = src.shape[:2]
    ph = max(6, sh - 3 if kind == 'lava' else sh * 2 // 3); pw = 2 * ph + 8
    cand = [(y, x) for y in range(0, sh - ph + 1) for x in range(0, sw - pw + 1, 2)]
    if kind != 'lava':
        means = np.array([lum(src[y:y + ph, x:x + pw].astype(float)).mean() for y, x in cand])
        cand = [c for c, m in zip(cand, means) if abs(m - np.median(means)) < means.std() * .6]
    rng = np.random.default_rng(9)
    T = np.zeros((SPH, SPW, 3), np.uint8); cov = np.zeros((SPH, SPW), bool)
    yy, xx = np.mgrid[0:ph, 0:pw]; ell = ((yy - (ph - 1) / 2) / (ph / 2)) ** 2 + ((xx - (pw - 1) / 2) / (pw / 2)) ** 2 <= 1
    while not cov.all():
        ys, xs = np.where(~cov); i = rng.integers(len(ys)); cy, cx = ys[i], xs[i]
        sy, sx = cand[rng.integers(len(cand))]
        TY, TX = np.meshgrid((np.arange(ph) + cy - ph // 2) % SPH, (np.arange(pw) + cx - pw // 2) % SPW, indexing='ij')
        T[TY[ell], TX[ell]] = src[sy:sy + ph, sx:sx + pw][ell]; cov[TY[ell], TX[ell]] = True
    return np.dstack([T, np.full((SPH, SPW), 255, np.uint8)]), (y0, y1, ph, pw)


pieces, data, chk = [], {}, []
for kind in KINDS:
    a, fg = cut(kind, 'long')
    H, Wd = fg.shape; w, h = round(Wd * S), round(H * S)
    im = shrink(a, fg, w, h); op = im[..., 3] > 0
    core = rim_of(kind, im)                                       # 돌 · 눈 테두리
    rim = (ndimage.binary_dilation(core, iterations=GLOW) & op) if GLOW else core.copy()   # + 안쪽 GLOW px (용암 노란 테 · 얼음 그늘을 원래 그림대로)
    L, R, mt, mb = caps(op)
    b0, b1 = band(op, *clear_rows(rim, op, L, R))
    if not GLOW_SIDE:                                              # 옆(되풀이 줄)에는 빛 띠를 빼요 — 굽은 빛 띠가 되풀이되면 물결무늬가 생겨서
        rim[b0:b1, :L] = core[b0:b1, :L]; rim[b0:b1, w - R:] = core[b0:b1, w - R:]
    pat, (py0, py1, ph_, pw_) = pattern(kind, im, core, L, R)
    rim_im = im.copy(); rim_im[~rim] = 0
    mask = np.zeros_like(im); mask[op] = 255
    rounds = []
    ra, rfg = cut(kind, 'round')
    for rw in ROUND_W:
        rounds.append(shrink(ra, rfg, rw, round(rw / ROUND_AR)))
    inner = op & ~rim; t0, t1 = clear_rows(rim, op, L, R)         # 움직임 효과를 가둘 안쪽 (테두리 두께: 왼 · 오 · 위 · 아래)
    inL = max(int(np.argmax(inner[y])) for y in range(b0, b1)); inR = max(int(np.argmax(inner[y, ::-1])) for y in range(b0, b1))
    data[kind] = dict(L=L, R=R, b0=b0, b1=b1, inL=inL, inR=inR, inT=t0, inB=h - t1)
    pieces += [(kind, 'rim', rim_im), (kind, 'mask', mask), (kind, 'pat', pat)] + [(kind, 'round', r) for r in rounds]
    print(f'{kind}: long {w}x{h} L {L} R {R} b {b0}..{b1} 안쪽 {inL},{inR},{t0},{h - t1} (위 {mt} 아래 {mb}) 무늬 줄 {py0}..{py1} 조각 {pw_}x{ph_} → {pat.shape[1]}x{pat.shape[0]}, 테두리 {rim.sum()}/{op.sum()}px')
    chk.append((kind, im, rim_im, pat, rounds))

# 아틀라스: 세로로 1px 띄워 쌓기
AW = max(p[2].shape[1] for p in pieces); AH = sum(p[2].shape[0] + 1 for p in pieces)
atlas = np.zeros((AH, AW, 4), np.uint8); y = 0
for kind, key, p in pieces:
    ph, pw = p.shape[:2]; atlas[y:y + ph, :pw] = p
    r = [0, y, pw, ph]
    if key == 'round': data[kind].setdefault('round', []).append(r)
    else: data[kind][key] = r
    y += ph + 1
Image.fromarray(atlas, 'RGBA').save(os.path.join(REPO, 'img/floor.png'), optimize=True)
out = {'img': 'img/floor.png', **data}
with open(os.path.join(REPO, 'js/floor_data.js'), 'w') as f:
    f.write('// ⑨ 바닥 함정 그림 조각 좌표 · 자를 칸 — 만든 스크립트: tools/art/floor_build.py (손으로 고치지 말 것)\n')
    f.write('const FLOOR_DATA = ' + json.dumps(out, separators=(',', ':')) + ';\n')

# 확인 그림 (4배): 줄인 긴 그림 · 테두리만 · 무늬 · 둥근 그림, 자를 칸은 노란 선
k = 4; rows = []
for kind, im, rim_im, pat, rounds in chk:
    D = data[kind]; h, w = im.shape[:2]
    parts = [im, rim_im, pat] + rounds
    rw = sum(p.shape[1] for p in parts) + 4 * len(parts); rh = max(p.shape[0] for p in parts)
    row = Image.new('RGBA', (rw * k, rh * k), (60, 60, 60, 255)); x = 0
    for i, p in enumerate(parts):
        pi = Image.fromarray(p, 'RGBA').resize((p.shape[1] * k, p.shape[0] * k), Image.NEAREST); row.alpha_composite(pi, (x, 0))
        if i < 2:
            px = np.asarray(row).copy()
            for cx in [D['L'], w - D['R']]: px[:h * k, x + cx * k] = [255, 230, 0, 255]
            for cy in [D['b0'], D['b1']]: px[cy * k, x:x + w * k] = [255, 230, 0, 255]
            row = Image.fromarray(px, 'RGBA')
        x += (p.shape[1] + 4) * k
    rows.append(row)
sheet = Image.new('RGBA', (max(r.width for r in rows), sum(r.height + 8 for r in rows)), (30, 30, 30, 255)); y = 0
for r in rows: sheet.alpha_composite(r, (0, y)); y += r.height + 8
sheet.save(os.path.join(CHK, 'check_floor.png'))
print('atlas', AW, 'x', AH, '→ img/floor.png · js/floor_data.js, 확인', os.path.join(CHK, 'check_floor.png'))
