# 10-3 새 스킬 효과: efx.png 아래에 e_sk_* 줄을 붙인다 (다시 돌리면 예전 e_sk_ 줄을 지우고 다시 붙임)
# 쓰는 법: python3 tools/art/fx103.py <번호 붙인 그림 폴더(00.png..)> <저장소> <확인 그림 출력 폴더>
import numpy as np, json, re, sys, os
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from segment import load, keymask, autobands, split
from build103 import resize, despill
G, GAME, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
# 이름: (그림 번호, 칸 수, 'w'|'h', 맞출 도트 크기, 기준점 'c' 가운데 | 'b' 발밑)
def cutfx(a, fg, n):   # 효과는 조각이 흩어져 있어요: 세로로 빈 틈 중 가장 넓은 n-1곳에서 잘라요
    occ = fg.any(0); xs = np.nonzero(occ)[0]; L, R = xs.min(), xs.max(); runs = []; i = L
    while i <= R:
        if not occ[i]:
            j = i
            while j <= R and not occ[j]: j += 1
            runs.append((j - i, (i + j) // 2)); i = j
        else: i += 1
    cuts = sorted(c for w, c in sorted(runs, reverse=True)[:n - 1]); edges = [L] + cuts + [R + 1]; out = []
    for x0, x1 in zip(edges, edges[1:]):
        m = fg[:, x0:x1]; ys = np.nonzero(m.any(1))[0]; xx = np.nonzero(m.any(0))[0]
        m = m[ys[0]:ys[-1] + 1, xx[0]:xx[-1] + 1]; rgb = a[ys[0]:ys[-1] + 1, x0 + xx[0]:x0 + xx[-1] + 1].astype(np.uint8)
        out.append(dict(mask=m, rgb=rgb, y=ys[0]))
    return out
FX = {
 'e_sk_sword': (16, 4, 'w', 40, 'c'), 'e_sk_blades': (17, 4, 'w', 150, 'c'), 'e_sk_shadow': (18, 3, 'h', 75, 'b'),
 'e_sk_smoke': (19, 4, 'w', 160, 'b'), 'e_sk_poison': (20, 4, 'h', 28, 'c'), 'e_sk_star': (21, 2, 'w', 16, 'c'),
 'e_sk_traps': (22, 4, 'w', 28, 'b'), 'e_sk_hawk': (23, 4, 'w', 36, 'c'),
}
src = open(GAME + '/js/sheets.js').read()
m = re.search(r'const EFXS = (\{.*?\});', src, re.S); efx = json.loads(m.group(1))
for k in [k for k in efx if k.startswith('e_sk_')]: del efx[k]
keepH = max(c[1] + c[3] for r in efx.values() for c in r)
old = Image.open(GAME + '/img/efx.png').convert('RGBA'); AW = old.width; pad = 2
old = old.crop((0, 0, AW, keepH + pad))
X, Y, rowh = pad, old.height + pad, 0; places = []
os.makedirs(OUT, exist_ok=True); L = Image.new('RGB', (900, 120 * len(FX)), (52, 58, 66)); Ld = ImageDraw.Draw(L)
for ri, (name, (num, n, dim, size, anc)) in enumerate(FX.items()):
    a = load(os.path.join(G, f'{num:02d}.png')); fg = keymask(a); bands = autobands(fg)
    fr = cutfx(a, fg, n)
    ref = max(q['mask'].shape[1 if dim == 'w' else 0] for q in fr); k = size / ref
    base = max(q['y'] + q['mask'].shape[0] for q in fr)
    lst = []
    for q in fr:
        img = resize(q['rgb'] if name == 'e_sk_shadow' else despill(q['rgb']), q['mask'], k); h, w = img.shape[:2]   # 보라 연기는 자홍 지우기를 건너뜀
        ay = int(round((base - q['y']) * k)) if anc == 'b' else h // 2
        lst.append((img, w // 2, ay))
    efx[name] = []
    if X > pad: X = pad; Y += rowh + pad; rowh = 0
    for img, ax, ay in lst:
        h, w = img.shape[:2]
        if X + w + pad > AW: X = pad; Y += rowh + pad; rowh = 0
        places.append((X, Y, img)); efx[name].append([X, Y, w, h, ax, ay]); X += w + pad; rowh = max(rowh, h)
    for fi, (img, ax, ay) in enumerate(lst):
        im = Image.fromarray(img); L.paste(im, (fi * 200 + 100 - ax, 100 + ri * 120 - ay), im)
    Ld.text((2, ri * 120 + 2), name, fill=(255, 255, 0))
    print(name, len(lst), 'scale', round(k, 3), [c[2:4] for c in efx[name]])
atl = Image.new('RGBA', (AW, Y + rowh + pad)); atl.paste(old, (0, 0))
for x, y, im in places: atl.paste(Image.fromarray(im), (x, y))
atl.save(GAME + '/img/efx.png', optimize=True); L.save(os.path.join(OUT, 'fx_lineup.png'))
src = src[:m.start(1)] + json.dumps(efx, separators=(',', ':')) + src[m.end(1):]
open(GAME + '/js/sheets.js', 'w').write(src)
