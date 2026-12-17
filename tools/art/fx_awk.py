# 10-7 각성 큰 효과: efx.png 아래에 e_awk_* 줄을 붙여요 (다시 돌리면 예전 e_awk_ 줄을 지우고 다시 붙임)
# 쓰는 법: python3 tools/art/fx_awk.py <fx_awk_<sty>.png 폴더> <저장소> <확인 폴더>
import numpy as np, json, re, sys, os
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from segment import load, keymask
from build103 import resize, despill
def cutfx(a, fg, n):   # 칸이 고르게 놓여 있어요: n등분 경계 근처에서 가장 빈 세로줄로 잘라요
    col = fg.sum(0); xs = np.nonzero(col)[0]; L, R = xs.min(), xs.max(); sw = (R - L) / n; edges = [L]
    for i in range(1, n):
        c = int(L + sw * i); r = int(sw * .2); seg = col[c - r:c + r]; edges.append(c - r + int(np.argmin(seg)))
    edges.append(R + 1); out = []
    for x0, x1 in zip(edges, edges[1:]):
        m = fg[:, x0:x1]; ys = np.nonzero(m.any(1))[0]; xx = np.nonzero(m.any(0))[0]
        m = m[ys[0]:ys[-1] + 1, xx[0]:xx[-1] + 1]; rgb = a[ys[0]:ys[-1] + 1, x0 + xx[0]:x0 + xx[-1] + 1].astype(np.uint8)
        out.append(dict(mask=m, rgb=rgb, y=ys[0]))
    return out
G, GAME, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
# sty: (칸 수, 'w'|'h', 맞출 도트 크기, 기준점 'c' 가운데 | 'b' 바닥, 자홍 지우기)
FX = {'storm': (5, 'h', 200, 'b', 1), 'slam': (5, 'w', 240, 'b', 1), 'clones': (5, 'w', 200, 'c', 0),
      'frenzy': (5, 'w', 220, 'b', 1), 'meteor': (5, 'w', 200, 'b', 1), 'barrage': (5, 'w', 260, 'c', 1)}
src = open(GAME + '/js/sheets.js').read()
m = re.search(r'const EFXS = (\{.*?\});', src, re.S); efx = json.loads(m.group(1))
for k in [k for k in efx if k.startswith('e_awk_')]: del efx[k]
keepH = max(c[1] + c[3] for r in efx.values() for c in r)
old = Image.open(GAME + '/img/efx.png').convert('RGBA'); AW = old.width; pad = 2
old = old.crop((0, 0, AW, keepH + pad))
X, Y, rowh = pad, old.height + pad, 0; places = []
os.makedirs(OUT, exist_ok=True); L = Image.new('RGB', (1300, 260 * len(FX)), (52, 58, 66)); Ld = ImageDraw.Draw(L)
for ri, (sty, (n, dim, size, anc, ds)) in enumerate(FX.items()):
    name = 'e_awk_' + sty; a = load(os.path.join(G, f'fx_awk_{sty}.png')); fg = keymask(a)
    if not ds:   # 보라는 자홍과 가까워요: 순수 자홍에서 먼 점만 남겨요
        q = a[..., :3].astype(int); fg = (abs(q[..., 0] - 255) + q[..., 1] + abs(q[..., 2] - 255)) > 110
    fr = cutfx(a, fg, n)
    ref = max(q['mask'].shape[1 if dim == 'w' else 0] for q in fr); k = size / ref
    base = max(q['y'] + q['mask'].shape[0] for q in fr); lst = []
    for q in fr:
        img = resize(despill(q['rgb']) if ds else q['rgb'], q['mask'], k); h, w = img.shape[:2]
        lst.append((img, w // 2, int(round((base - q['y']) * k)) if anc == 'b' else h // 2))
    efx[name] = []
    if X > pad: X = pad; Y += rowh + pad; rowh = 0
    for img, ax, ay in lst:
        h, w = img.shape[:2]
        if X + w + pad > AW: X = pad; Y += rowh + pad; rowh = 0
        places.append((X, Y, img)); efx[name].append([X, Y, w, h, ax, ay]); X += w + pad; rowh = max(rowh, h)
    for fi, (img, ax, ay) in enumerate(lst):
        im = Image.fromarray(img); L.paste(im, (fi * 260 + 130 - ax, 230 + ri * 260 - ay), im)
    Ld.text((2, ri * 260 + 2), name, fill=(255, 255, 0))
    print(name, len(lst), 'scale', round(k, 3), [c[2:4] for c in efx[name]])
atl = Image.new('RGBA', (AW, Y + rowh + pad)); atl.paste(old, (0, 0))
for x, y, im in places: atl.paste(Image.fromarray(im), (x, y))
atl.save(GAME + '/img/efx.png', optimize=True); L.save(os.path.join(OUT, 'fx_awk_lineup.png'))
src = src[:m.start(1)] + json.dumps(efx, separators=(',', ':')) + src[m.end(1):]
open(GAME + '/js/sheets.js', 'w').write(src)
