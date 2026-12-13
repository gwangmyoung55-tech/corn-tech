# 4단계 주인공 그림: 각성 줄 · 찍기 줄을 기존 아틀라스 아래에 붙이고, 컷인을 따로 저장
import numpy as np, json, re, sys
from PIL import Image
from scipy import ndimage
from segment import load, keymask, autobands, split
from build import resize, anchor_x
S = '/tmp/claude-0/s/181791531106/scratchpad/'
GAME = '/home/user/dungeon-breaker/'
ROWS = [('awk', 8), ('stomp', 6)]


def despill(rgb):
    rgb = rgb.astype(int); r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    pink = (r > g + 35) & (b > g + 35) & (np.abs(r - b) < 90)
    v = np.minimum(np.minimum(r, b), g + 30) * .55
    for c in range(3): rgb[..., c] = np.where(pink, v, rgb[..., c])
    return rgb.astype(np.uint8)


def build(name, sheets):
    a = load(S + f'gem5/{name}.png'); fg = keymask(a)
    bands = autobands(fg)
    assert len(bands) == 3, bands
    fr = split(a, fg, [8, 6], bands[:2], comp=True)
    idle_h = int(np.median([c[3] for c in sheets[name]['idle']]))
    out = {}; i = 0
    for rid, n in ROWS:
        lst = fr[i:i + n]; i += n
        k = idle_h / lst[-1]['mask'].shape[0]                         # 마지막 칸(서 있는 자세)을 대기 키에 맞춤
        base = np.median([f['y'] + f['mask'].shape[0] for f in lst])
        out[rid] = []
        for f in lst:
            im = resize(despill(f['rgb']), f['mask'], k)
            out[rid].append(dict(img=im, ax=int(round(anchor_x(f['mask']) * k)), ay=int(round((base - f['y']) * k))))
    # 컷인: 마지막 띠의 큰 덩어리, 높이 300으로
    y0, y1 = bands[2]; m = fg[y0:y1]
    lab, nn = ndimage.label(m); sz = ndimage.sum(m, lab, range(1, nn + 1)); keep = np.isin(lab, [j + 1 for j in range(nn) if sz[j] > 200])
    ys, xs = np.nonzero(keep); sl = (slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1))
    rgb = despill(a[y0:y1][sl]); mk = keep[sl]
    cut = resize(rgb, mk, 300 / mk.shape[0])
    Image.fromarray(cut).save(GAME + f'img/cut_{name}.png', optimize=True)
    return out


def pack(name, rows, sheets):
    old = Image.open(S + f'herobak/{name}.png').convert('RGBA'); AW = old.width; pad = 2
    X, Y, rowh = pad, old.height + pad, 0; places = []
    for rid, lst in rows.items():
        sheets[name][rid] = []
        for f in lst:
            h, w = f['img'].shape[:2]
            if X + w + pad > AW: X = pad; Y += rowh + pad; rowh = 0
            places.append((X, Y, f['img'])); sheets[name][rid].append([X, Y, w, h, f['ax'], f['ay']]); X += w + pad; rowh = max(rowh, h)
    atl = Image.new('RGBA', (AW, Y + rowh + pad)); atl.paste(old, (0, 0))
    for x, y, im in places: atl.paste(Image.fromarray(im), (x, y))
    atl.save(GAME + f'img/{name}.png', optimize=True)
    # 확인용 줄 그림
    W = 8 * 130; L = Image.new('RGB', (W, 2 * 120), (52, 58, 66))
    for ri, (rid, lst) in enumerate(rows.items()):
        for fi, f in enumerate(lst):
            im = Image.fromarray(f['img']); L.paste(im, (fi * 130 + 65 - f['ax'], ri * 120 + 110 - f['ay']), im)
    L.resize((W * 2, 480), Image.NEAREST).save(S + f'gem5/{name}_lineup.png')


if __name__ == '__main__':
    src = open(GAME + 'js/sheets.js').read()
    m = re.search(r'const SHEETS = (\{.*?\});\n', src, re.S); sheets = json.loads(m.group(1))
    for name in sys.argv[1:]:
        for rid, _ in ROWS: sheets[name].pop(rid, None)
        rows = build(name, sheets); pack(name, rows, sheets)
        print(name, {k: len(v) for k, v in rows.items()})
    src = src[:m.start(1)] + json.dumps(sheets, separators=(',', ':')) + src[m.end(1):]
    open(GAME + 'js/sheets.js', 'w').write(src)
