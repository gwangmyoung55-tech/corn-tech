# 균열 3단계(얼음 · 용암) 그림 넣기: 적 12장 · 효과 1장 (build_rift2.py와 같은 방식)
# 쓰는 법: python3 tools/art/build_rift3.py <그림 폴더> <저장소 폴더> <확인 폴더>
#   그림 폴더: frostgob · icethrower · wolf · yeti · icemage · flamegob · magmabomber · hound · firemage · magmagolem · icelord · flamelord · mirror (.png, 원본은 art/rift3_src/)
#   결과: img/e_r_<적>.png · js/sheets.js(ESHEETS.r_<적> · EFXS.e_rift_mirror) · img/efx.png(아래에 줄 덧붙임) · <확인 폴더>/check.png
#   다시 돌려도 같은 결과: 이 적들의 r_ 시트 · e_rift_mirror 줄을 먼저 지워요.
import sys, os, json, re
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from segment import keymask, segment, autobands
from build import resize, anchor_x
import segment as SEG
def keymask(a):  # 균열 그림은 보라 수정 · 빛이 많아서 아주 진한 자홍(초록 거의 0)만 배경으로 봐요
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    bg = (g < 60) & (r > 190) & (b > 190) & (np.abs(r - b) < 45) & (r - g > 150)
    bg |= (r > 235) & (b > 235) & (g < 110) & (np.abs(r - b) < 25)   # 밝은 자홍 반짝이 표시도 배경
    fg = ndimage.binary_opening(~bg, iterations=1)
    lab, n = ndimage.label(fg); keep = np.zeros(n + 1, bool)
    for i, sl in enumerate(ndimage.find_objects(lab)):
        m = lab[sl] == i + 1; px = a[sl][m]
        pink = ((px[:, 0] > 170) & (px[:, 2] > 170) & (px[:, 1] > 90) & (px[:, 1] < np.minimum(px[:, 0], px[:, 2]) - 45)).mean()
        pale = (px.min(1) > 150).mean()   # Gemini 반짝이 표시(희끄무레한 분홍 별)
        keep[i + 1] = m.sum() >= 12 and not ((pink > .4 or pale > .35) and m.sum() < 3000)   # 작은 분홍 · 흰 덩어리만 빼요
    return keep[lab]
SEG.keymask = keymask
G, R, OUT = sys.argv[1], sys.argv[2], sys.argv[3]; os.makedirs(OUT, exist_ok=True)
load = lambda n: np.asarray(Image.open(G + '/' + n + '.png').convert('RGB')).astype(int)
src = open(R + '/js/sheets.js').read()
def getobj(name):
    m = re.search(r'^const ' + name + r' = (\{.*\});$', src, re.M); return m, json.loads(m.group(1))
mE, ES = getobj('ESHEETS'); mX, EX = getobj('EFXS')
RIFT_K = 1.12   # rift.js와 같아요: 대기 키 = 원래 적 대기 키 × 1.12
MOB = ['idle', 'walk', 'attack', 'hurt']
EN = {  # 이름: 줄 이름 (칸 수는 원래 시트와 같고, 새 줄만 따로)
  'frostgob': ['idle', 'walk', 'attack', 'charge', 'hurt'], 'icethrower': MOB, 'wolf': ['idle', 'walk', 'charge', 'roar', 'hurt'],
  'yeti': MOB, 'icemage': MOB, 'flamegob': ['idle', 'walk', 'attack', 'blast', 'hurt'], 'magmabomber': MOB,
  'hound': ['idle', 'walk', 'charge', 'pounce', 'hurt'], 'firemage': MOB, 'magmagolem': MOB,
  'icelord': ['idle', 'walk', 'attack', 'slam', 'pound', 'roar', 'hurt'],
  'flamelord': ['idle', 'walk', 'attack', 'slam', 'charge', 'wave', 'roar', 'hurt'],
}
NEW = {'charge': 4, 'roar': 4, 'blast': 4, 'pounce': 4}
BOSS = ('icelord', 'flamelord')
def depink(rgb, mask):  # 테두리(2px)에 섞인 자홍빛 → 어둡게 (몸 안쪽 보라 빛은 그대로)
    edge = mask & ~ndimage.binary_erosion(mask, iterations=2)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]; pk = edge & (r > g + 40) & (b > g + 40) & (np.abs(r - b) < 90)
    out = rgb.copy()
    for c in range(3): out[..., c] = np.where(pk, np.minimum(np.minimum(r, b), g + 30) * .55, rgb[..., c])
    return out
def fillcore(rgb, mask):  # 몸 안에 갇힌 구멍 중 진짜 자홍 배경이 아닌 것(분홍빛 핵 · 수정)은 메워요
    holes = ndimage.binary_fill_holes(mask) & ~mask; lab, n = ndimage.label(holes)
    for i in range(1, n + 1):
        h = lab == i; px = rgb[h]
        pure = ((px[:, 1] < 60) & (px[:, 0] > 200) & (px[:, 2] > 200)).mean()
        if pure < .5: mask = mask | h
    return mask
def pack(lists, AW):
    pad = 2; X = Y = pad; rowh = 0; places = []; meta = {}
    for rid, lst in lists.items():
        meta[rid] = []
        for f in lst:
            h, w = f['img'].shape[:2]
            if X + w + pad > AW: X = pad; Y += rowh + pad; rowh = 0
            places.append((X, Y, f['img'])); meta[rid].append([X, Y, w, h, f['ax'], f['ay']]); X += w + pad; rowh = max(rowh, h)
    atl = np.zeros((Y + rowh + pad, AW, 4), np.uint8)
    for x, y, im in places: atl[y:y + im.shape[0], x:x + im.shape[1]] = im
    return atl, meta
def enemy(name):
    rows = EN[name]; base0 = ES[name]
    per = [len(base0[r]) if r in base0 else NEW[r] for r in rows]
    tgt = np.median([f[3] for f in base0['idle']]) * RIFT_K; AW = 1024 if name in BOSS else 512
    a = load(name); fg = keymask(a); bands = autobands(fg)
    if len(bands) != len(per):  # 줄끼리 붙어 있으면(칼이 위아래 줄을 넘나듦): 고르게 놓인 줄 사이에서 가장 빈 가로줄로 잘라요
        prof = ndimage.uniform_filter1d(fg.sum(1).astype(float), 3); ys = np.nonzero(fg.any(1))[0]; T, B = ys.min(), ys.max() + 1
        n = len(per); step = (B - T) / n; cuts = [T]
        for j in range(1, n):
            c = int(T + step * j); w = int(step * .3); cuts.append(c - w + int(np.argmin(prof[c - w:c + w])))
        cuts.append(B); bands = [(cuts[j], cuts[j + 1]) for j in range(n)]
    assert len(bands) == len(per), (name, len(bands), per)
    fr = segment(a, per, bands, comp=True)
    for f in fr: f['mask'] = fillcore(f['rgb'], f['mask']); f['rgb'] = depink(f['rgb'], f['mask'])
    idle = [f for f in fr if f['row'] == 0]; K = tgt / np.median([f['mask'].shape[0] for f in idle])
    base = {}
    for f in fr: base.setdefault(f['row'], []).append(f['y'] + f['mask'].shape[0])
    base = {r: np.median(v) for r, v in base.items()}
    lists = {rid: [] for rid in rows}
    for f in fr:
        im = resize(f['rgb'], f['mask'], K)
        lists[rows[f['row']]].append(dict(img=im, ax=int(round(anchor_x(f['mask']) * K)), ay=int(round((base[f['row']] - f['y']) * K))))
    atl, meta = pack(lists, AW)
    q = Image.fromarray(atl).quantize(colors=64, method=Image.Quantize.FASTOCTREE)
    q.save(R + '/img/e_r_' + name + '.png', optimize=True)
    return np.asarray(q.convert('RGBA')), meta
def lineup(name, atl, meta):
    rows = list(meta.items()); big = name in BOSS; cw = 190 if big else 130; chh = 150 if big else 100
    W = max(len(v) for k, v in rows) * cw + 70; H = len(rows) * chh
    img = Image.new('RGB', (W, H), (52, 58, 66)); d = ImageDraw.Draw(img)
    for ri, (rid, lst) in enumerate(rows):
        by = ri * chh + chh - 8; d.line([(0, by), (W, by)], fill=(90, 100, 110)); d.text((4, ri * chh + 4), name + ':' + rid, fill=(255, 255, 0))
        for fi, (x, y, w, h, ax, ay) in enumerate(lst):
            cx = 70 + fi * cw + cw // 2; f = Image.fromarray(atl[y:y + h, x:x + w]); img.paste(f, (cx - ax, by - ay), f)
    return img
# ───── 효과: 자홍 배경, 자홍과의 거리로 부드러운 알파, 칸은 가장 넓은 빈 세로줄로 나눠요
M = np.array([255, 0, 255], float)
def mirror(n=4, tgt=200):
    a = load('mirror').astype(float); H, W, _ = a.shape; r_, g_, b_ = a[..., 0], a[..., 1], a[..., 2]
    sp = (np.arange(H)[:, None] > H * .76) & (np.arange(W)[None, :] > W * .84) & (r_ > g_ + 12) & (r_ > 190)   # 오른쪽 아래 반짝이 표시(분홍빛 흰 별): 거울은 파란빛이라 분홍빛만 지워요
    a[sp] = M
    d = np.abs(a[..., 0] - 255) + a[..., 1] + np.abs(a[..., 2] - 255)
    al = np.clip((d - 30) / 170, 0, 1)
    lab, nn = ndimage.label(al > .25)
    if nn:
        sz = ndimage.sum(al > .25, lab, range(1, nn + 1)); al[np.isin(lab, [i + 1 for i in range(nn) if sz[i] < 20])] = 0
    al[al < .08] = 0
    occ = ndimage.binary_dilation((al > .1).any(0), iterations=3); xs = np.nonzero(occ)[0]; L, Rr = xs.min(), xs.max(); runs = []; i = L
    while i <= Rr:
        if not occ[i]:
            j = i
            while j <= Rr and not occ[j]: j += 1
            runs.append((j - i, (i + j) // 2)); i = j
        else: i += 1
    edges = [L] + sorted(c for w, c in sorted(runs, reverse=True)[:n - 1]) + [Rr + 1]
    pm = np.clip(a - (1 - al[..., None]) * M, 0, 255); boxes = []
    for i in range(n):
        sub = al[:, edges[i]:edges[i + 1]]; ys, xs2 = np.nonzero(sub > .08)
        boxes.append((ys.min(), ys.max() + 1, xs2.min() + edges[i], xs2.max() + 1 + edges[i]))
    k = tgt / max(b[1] - b[0] for b in boxes); ybot = max(b[1] for b in boxes); out = []
    for (y0, y1, x0, x1) in boxes:
        y1 = ybot; P = pm[y0:y1, x0:x1]; A = al[y0:y1, x0:x1]; h, w = A.shape; nw, nh = max(1, round(w * k)), max(1, round(h * k))
        ch = [np.asarray(Image.fromarray(np.ascontiguousarray(c).astype(np.float32), 'F').resize((nw, nh), Image.BOX)) for c in [P[..., 0], P[..., 1], P[..., 2], A]]
        o = np.zeros((nh, nw, 4), np.uint8)
        for c in range(3): o[..., c] = np.clip(ch[c] / np.maximum(ch[3], 1e-4), 0, 255)
        o[..., 3] = np.clip(ch[3] * 255, 0, 255); o[ch[3] < .03] = 0
        out.append(dict(img=o, ax=nw // 2, ay=nh))
    return out
# ───── 실행
for k in list(ES):
    if k.startswith('r_') and k[2:] in EN: ES.pop(k)
lines = []
for name in EN:
    atl, meta = enemy(name); ES['r_' + name] = meta; lines.append(lineup(name, atl, meta)); print(name, {k: len(v) for k, v in meta.items()}, atl.shape[:2])
efx = np.asarray(Image.open(R + '/img/efx.png').convert('RGBA'))
EX.pop('e_rift_mirror', None)
top = max(f[1] + f[3] for v in EX.values() for f in v) + 2; efx = efx[:top]
add, meta = pack({'e_rift_mirror': mirror()}, efx.shape[1])
for kk, v in meta.items(): EX[kk] = [[x, y + top - 2, w, h, ax, ay] for x, y, w, h, ax, ay in v]
atl = np.concatenate([efx, add[2:]], 0); Image.fromarray(atl).save(R + '/img/efx.png', optimize=True)
print('efx', atl.shape[:2], {kk: [f[2:4] for f in v] for kk, v in meta.items()})
src = src.replace(mE.group(0), 'const ESHEETS = ' + json.dumps(ES, separators=(',', ':')) + ';').replace(mX.group(0), 'const EFXS = ' + json.dumps(EX, separators=(',', ':')) + ';')
open(R + '/js/sheets.js', 'w').write(src)
fxp = Image.new('RGBA', (atl.shape[1], atl.shape[0] - top), (52, 58, 66, 255)); fxp.alpha_composite(Image.fromarray(atl[top:])); fxp = fxp.resize((fxp.width * 2, fxp.height * 2), Image.NEAREST)
parts = lines + [fxp.convert('RGB')]
Wd = max(p.width for p in parts); Hd = sum(p.height + 6 for p in parts); S = Image.new('RGB', (Wd, Hd), (20, 20, 24)); y = 0
for p in parts: S.paste(p, (0, y)); y += p.height + 6
S.save(OUT + '/check.png'); print('check', S.size)
