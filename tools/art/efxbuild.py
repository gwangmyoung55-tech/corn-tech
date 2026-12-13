import numpy as np, json
from PIL import Image
from scipy import ndimage
S = '/tmp/claude-0/s/181791531106/scratchpad/'
M = np.array([255, 0, 255], float)
# 이름: (그림 번호, 칸 수, 맞출 크기(도트), 'w'=너비/'h'=높이 기준, 기준점 'c'=가운데/'b'=바닥 가운데, 부드러운 가장자리)
FX = {
 'e_bomb':  (23, 2, 13, 'h', 'c', False),
 'e_boom':  (24, 5, 64, 'w', 'b', True),
 'e_arrow': (13, 1, 30, 'w', 'c', False),
 'e_magic': (9, 4, 84, 'w', 'b', True),
 'e_shock': (10, 4, 46, 'w', 'b', True),
 'e_wave':  (11, 4, 56, 'h', 'c', True),
 'e_rock':  (12, 4, 40, 'w', 'b', False),
 'e_stone': ('gem4/stone.png', 2, 11, 'w', 'c', False),
 'e_ice': ('gem9/ice.png', 2, 13, 'w', 'c', False),
 'e_icicle': ('gem9/icicle.png', 4, 32, 'h', 'b', False),
 'e_icemagic': ('gem9/icemagic.png', 4, 96, 'w', 'b', True),
 'e_xbolt': ('gem10/fx_xbow_bolt.png', 1, 22, 'w', 'c', False),
 'e_xtrap': ('gem10/fx_xbow_trap.png', 2, 26, 'w', 'b', False),
}
def build(name):
    gi, n, tgt, dim, am, soft = FX[name]
    a = np.asarray(Image.open(S + (gi if isinstance(gi, str) else f'gem3/n/g{gi:02d}.png')).convert('RGB')).astype(float); H, W, _ = a.shape
    d = np.abs(a[..., 0] - 255) + a[..., 1] + np.abs(a[..., 2] - 255)
    al = np.clip((d - 30) / 170, 0, 1) if soft else (d > 110).astype(float)
    al[int(H * .72):, int(W * .86):] = 0                       # 오른쪽 아래 반짝이 표시
    lab, nn = ndimage.label(al > .25)
    if nn:
        sz = ndimage.sum(al > .25, lab, range(1, nn + 1))
        objs = ndimage.find_objects(lab)
        al[np.isin(lab, [i + 1 for i in range(nn) if sz[i] < 25 or (objs[i][0].stop - objs[i][0].start) < 7])] = 0   # 작은 점 · 얇은 바닥선
    al[al < .08] = 0
    # 칸 나누기: 비어 있는 세로줄 중 가장 넓은 n-1곳
    occ = ndimage.binary_dilation((al > .1).any(0), iterations=3)
    xs = np.nonzero(occ)[0]; L, R = xs.min(), xs.max(); runs = []; i = L
    while i <= R:
        if not occ[i]:
            j = i
            while j <= R and not occ[j]: j += 1
            runs.append((j - i, (i + j) // 2)); i = j
        else: i += 1
    cuts = sorted(c for w, c in sorted(runs, reverse=True)[:n - 1])
    if name == 'e_rock': cuts = [380, 735, 1120]
    edges = [L] + cuts + [R + 1]
    pm = np.clip(a - (1 - al[..., None]) * M, 0, 255)
    boxes = []
    for i in range(n):
        sub = al[:, edges[i]:edges[i + 1]]; ys, xs2 = np.nonzero(sub > .08)
        boxes.append((ys.min(), ys.max() + 1, xs2.min() + edges[i], xs2.max() + 1 + edges[i]))
    ref = np.median([(b[3] - b[2]) if dim == 'w' else (b[1] - b[0]) for b in boxes]); k = tgt / ref
    ybot = max(b[1] for b in boxes)                         # 같은 바닥선
    out = []
    for (y0, y1, x0, x1) in boxes:
        if am == 'b': y1 = ybot
        P = pm[y0:y1, x0:x1]; A = al[y0:y1, x0:x1]; h, w = A.shape
        nw, nh = max(1, round(w * k)), max(1, round(h * k))
        ch = [np.asarray(Image.fromarray(np.ascontiguousarray(c).astype(np.float32), 'F').resize((nw, nh), Image.BOX)) for c in [P[..., 0], P[..., 1], P[..., 2], A]]
        Aa = ch[3] if soft else (ch[3] > .45).astype(float)
        o = np.zeros((nh, nw, 4), np.uint8)
        for c in range(3): o[..., c] = np.clip(ch[c] / np.maximum(ch[3], 1e-4), 0, 255)
        if name in ('e_boom', 'e_rock', 'e_shock'):                     # 연기에 남은 자홍빛 빼기
            r, g, b = [o[..., c].astype(int) for c in range(3)]; pk = (r > g + 30) & (b > g + 30)
            o[..., 0] = np.where(pk, (r + g) // 2, r); o[..., 2] = np.where(pk, g * 9 // 10, b)
        if name in ('e_icemagic', 'e_icicle', 'e_ice'):                 # 얼음: 자홍빛 → 같은 밝기의 하늘색
            r, g, b = [o[..., c].astype(float) for c in range(3)]; pk = (r > g + 10) | (b < g + 5)
            L = (r + g + b) / 3
            for c, m in enumerate((.82, .97, 1.08)): o[..., c] = np.where(pk, np.clip(L * m + 25, 0, 255), o[..., c])
        o[..., 3] = np.clip(Aa * 255, 0, 255); o[Aa < .03] = 0
        out.append(dict(img=o, ax=nw // 2, ay=nh if am == 'b' else nh // 2))
    return out
pad = 2; AW = 512; X = Y = pad; rowh = 0; places = []; meta = {}
for name in FX:
    meta[name] = []
    for f in build(name):
        h, w = f['img'].shape[:2]
        if X + w + pad > AW: X = pad; Y += rowh + pad; rowh = 0
        places.append((X, Y, f['img'])); meta[name].append([X, Y, w, h, f['ax'], f['ay']]); X += w + pad; rowh = max(rowh, h)
atl = np.zeros((Y + rowh + pad, AW, 4), np.uint8)
for x, y, im in places: atl[y:y + im.shape[0], x:x + im.shape[1]] = im
Image.fromarray(atl).save(S + 'efx/efx.png', optimize=True)
json.dump(meta, open(S + 'efx/efx.json', 'w'), separators=(',', ':'))
print(atl.shape, {k: [v[2:4] for v in vs] for k, vs in meta.items()})
bg = Image.new('RGBA', (AW, atl.shape[0]), (40, 46, 56, 255)); bg.alpha_composite(Image.fromarray(atl)); bg.resize((AW * 3, atl.shape[0] * 3), Image.NEAREST).save(S + 'efx/preview.png')
