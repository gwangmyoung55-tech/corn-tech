# 2장 ④ 폭풍 첨탑 그림 넣기: 적 5장 · 보스 1장 · 배경 3장(바닥은 나중에 따로 옴) · 효과 6장
# 쓰는 법: python3 tools/art/build_spire.py <그림 폴더> <저장소 폴더> <확인 폴더>
#   그림 폴더(art/spire_src/): harpy · sprite · windknight · turret · griffon · titan · far · mid · floor · bolt · gust · tornado · eye · spark · feather (.png)
#   결과: img/e_<적>.png · img/bg_spire_far · mid · floor.png · js/sheets.js(ESHEETS · EFXS e_sbolt · e_gust · e_tornado · e_eye · e_spark · e_feather) · img/efx.png(아래에 줄 덧붙임)
#   다시 돌려도 같은 결과: 이 적 시트 · 효과 줄을 먼저 지워요. (build_temple.py와 같은 방식)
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
IH = lambda k: float(np.median([f[3] for f in ES[k]['idle']]))   # 지금 빌려 쓰는 몸의 대기 키(도트)
EN = {  # 이름: (줄, 칸 수, 대기 키) — 대기 키는 빌린 몸 키 (날개 · 갈기가 있는 하피 · 그리폰은 조금 크게)
  'harpy': (['idle', 'walk', 'attack', 'hurt'], [4, 6, 6, 6], IH('archer') * 1.05),
  'sprite': (['idle', 'walk', 'attack', 'hurt'], [4, 6, 6, 6], IH('mage') * .95),
  'windknight': (['idle', 'walk', 'attack', 'hurt'], [4, 6, 6, 6], IH('knight')),
  'turret': (['idle', 'walk', 'attack', 'hurt'], [4, 4, 6, 6], IH('golem') * .9),
  'griffon': (['idle', 'walk', 'charge', 'soar', 'hurt'], [4, 6, 6, 4, 6], IH('boar') * 1.25),
  'titan': (['idle', 'walk', 'attack', 'cast', 'roar', 'hurt'], [4, 6, 6, 6, 4, 6], IH('darkknight') * 1.1),
}
BOSS = ('titan',)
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
    rows, per, tgt = EN[name]; AW = 1024 if name in BOSS else 512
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
    q.save(R + '/img/e_' + name + '.png', optimize=True)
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
# ───── 배경 (build93.py와 같은 크기: 먼 640×250 · 중간 키 150 · 바닥 키 152)
def wipe_mark(im, fy, fx, fy1=1.0):   # 오른쪽 아래 Gemini 반짝이 표시: 바로 위 줄을 뒤집어 덮어요
    a = np.asarray(im).copy(); H, W, _ = a.shape; y0, x0, y1 = int(H * fy), int(W * fx), int(H * fy1)
    a[y0:y1, x0:] = a[y0 - (y1 - y0):y0, x0:][::-1]; return Image.fromarray(a)
def backgrounds():
    im = wipe_mark(Image.open(G + '/far.png').convert('RGB'), .8, .86); h = round(im.height * 640 / im.width)
    im = im.resize((640, h), Image.LANCZOS)
    top = max(0, (h - 250) // 3); im = im.crop((0, top, 640, top + min(250, h)))
    im.quantize(64).convert('RGB').save(R + '/img/bg_spire_far.png', optimize=True)
    a = np.asarray(Image.open(G + '/mid.png').convert('RGB')).astype(int); m = keymask(a); ys, xs = np.nonzero(m)
    a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; m = m[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    a = depink(a, m)
    pk = (a[..., 0] > a[..., 1] + 25) & (a[..., 2] > a[..., 1] + 25)   # 사슬 · 깃발에 남은 분홍빛 → 회색
    for c in (0, 2): a[..., c] = np.where(pk, a[..., 1] + 10, a[..., c])
    k = 150 / a.shape[0]; nw, nh = round(a.shape[1] * k), 150
    al = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((nw, nh), Image.BOX)) > 110
    col = np.asarray(Image.fromarray(a.astype(np.uint8)).resize((nw, nh), Image.BOX))
    o = np.dstack([col, al * 255]).astype(np.uint8); o[~al] = 0
    Image.fromarray(o, 'RGBA').quantize(64, method=Image.Quantize.FASTOCTREE).save(R + '/img/bg_spire_mid.png', optimize=True)
    im = wipe_mark(Image.open(G + '/floor.png').convert('RGB'), .72, .92, .9); im = im.resize((round(im.width * 152 / im.height), 152), Image.LANCZOS)
    im.quantize(48).convert('RGB').save(R + '/img/bg_spire_floor.png', optimize=True)
    return [Image.open(R + f'/img/bg_spire_{n}.png').convert('RGBA') for n in ('far', 'mid', 'floor')]
# ───── 효과: 자홍과의 거리로 부드러운 알파, 칸은 가장 넓은 빈 세로줄로 나눠요 (build93.py fx 방식)
M = np.array([255, 0, 255], float)
def tint_water(o):   # 자홍과 섞인 가장자리(분홍 · 보라빛: 빨강이 초록 이상) → 물빛 테두리(짙은 남색)
    r, g, b = [o[..., c].astype(int) for c in range(3)]; pk = (r >= g - 8) & (b > g + 30)
    o[..., 0] = np.where(pk, r * 2 // 5, r); o[..., 2] = np.where(pk, np.minimum(b, g * 9 // 5 + 20), b)
def tint_bolt(o):    # 번개: 분홍빛 → 노랑
    r, g, b = [o[..., c].astype(int) for c in range(3)]; pk = b > g + 20
    o[..., 2] = np.where(pk, np.minimum(b, g // 3), b); o[..., 1] = np.where(pk, np.maximum(g, 200), g); o[..., 0] = np.where(pk, np.maximum(r, 240), r)
def tint_wind(o):    # 바람: 자홍과 섞인 분홍 가장자리 → 옅은 하늘빛 회색
    r, g, b = [o[..., c].astype(int) for c in range(3)]; pk = (r > g + 15) & (b > g + 15)
    o[..., 0] = np.where(pk, np.minimum(r, g), r); o[..., 2] = np.where(pk, np.minimum(b, g + 40), b)
def tint_feather(o):  # 깃털 화살: 보라 깃털은 그대로, 자홍 번짐만 어둡게
    r, g, b = [o[..., c].astype(int) for c in range(3)]; pk = (r > 200) & (b > 200) & (g < 90)
    for c in range(3): o[..., c] = np.where(pk, o[..., c] // 2, o[..., c])
FX = {  # 이름: (그림, 칸 수, 맞출 크기(도트), 'w'/'h' 기준(가장 큰 칸), 기준점 'c'/'b', 색 고치기)
  'e_sbolt': ('bolt', 5, 250, 'h', 'b', tint_bolt), 'e_gust': ('gust', 4, 130, 'w', 'c', tint_wind),
  'e_tornado': ('tornado', 6, 150, 'h', 'b', tint_wind), 'e_eye': ('eye', 4, 220, 'w', 'c', tint_wind),
  'e_spark': ('spark', 4, 70, 'w', 'c', tint_bolt), 'e_feather': ('feather', 2, 34, 'w', 'c', tint_feather),
}
def fx(name):
    src, n, tgt, dim, am, fix = FX[name]
    a = load(src).astype(float); H, W, _ = a.shape
    d = np.abs(a[..., 0] - 255) + a[..., 1] + np.abs(a[..., 2] - 255)
    al = np.clip((d - 30) / 170, 0, 1)
    al[int(H * .8):, int(W * .86):] = 0                              # 오른쪽 아래 반짝이 표시 자리
    lab, nn = ndimage.label(al > .25)
    if nn:
        sz = ndimage.sum(al > .25, lab, range(1, nn + 1)); al[np.isin(lab, [i + 1 for i in range(nn) if sz[i] < 8])] = 0
    al[al < .08] = 0
    if src == 'bolt': al[(al > .1).mean(1) > .6] = 0                  # 번개 그림 바닥의 가로 줄(그림 전체 폭)
    lab2, n2 = ndimage.label(al > .05)                               # 얇고 긴 가로 줄(번개 그림 바닥 선 · 그림 끝 띠) 지우기
    for i, sl in enumerate(ndimage.find_objects(lab2)):
        if sl[0].stop - sl[0].start <= 4 and sl[1].stop - sl[1].start > W * .15: al[sl][lab2[sl] == i + 1] = 0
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
    k = tgt / max((b[3] - b[2]) if dim == 'w' else (b[1] - b[0]) for b in boxes); ybot = max(b[1] for b in boxes); out = []
    for (y0, y1, x0, x1) in boxes:
        if am == 'b': y1 = ybot
        P = pm[y0:y1, x0:x1]; A = al[y0:y1, x0:x1]; h, w = A.shape; nw, nh = max(1, round(w * k)), max(1, round(h * k))
        ch = [np.asarray(Image.fromarray(np.ascontiguousarray(c).astype(np.float32), 'F').resize((nw, nh), Image.BOX)) for c in [P[..., 0], P[..., 1], P[..., 2], A]]
        o = np.zeros((nh, nw, 4), np.uint8)
        for c in range(3): o[..., c] = np.clip(ch[c] / np.maximum(ch[3], 1e-4), 0, 255)
        fix(o); o[..., 3] = np.clip(ch[3] * 255, 0, 255); o[ch[3] < .03] = 0
        out.append(dict(img=o, ax=nw // 2, ay=nh if am == 'b' else nh // 2))
    return out
# @@FX@@
# ───── 실행
lines = []
for name in EN:
    ES.pop(name, None)
    atl, meta = enemy(name); ES[name] = meta; lines.append(lineup(name, atl, meta)); print(name, {k: len(v) for k, v in meta.items()}, atl.shape[:2])
EXTRA = [b.convert('RGB') for b in backgrounds()]; print('bg', [b.size for b in EXTRA])
efx = np.asarray(Image.open(R + '/img/efx.png').convert('RGBA'))
for kk in FX: EX.pop(kk, None)
top = max(f[1] + f[3] for v in EX.values() for f in v) + 2; efx = efx[:top]
add, meta = pack({kk: fx(kk) for kk in FX}, efx.shape[1])
for kk, v in meta.items(): EX[kk] = [[x, y + top - 2, w, h, ax, ay] for x, y, w, h, ax, ay in v]
atl = np.concatenate([efx, add[2:]], 0); Image.fromarray(atl).save(R + '/img/efx.png', optimize=True)
print('efx', atl.shape[:2], {kk: [f[2:4] for f in v] for kk, v in meta.items()})
fxp = Image.new('RGBA', (atl.shape[1], atl.shape[0] - top), (52, 58, 66, 255)); fxp.alpha_composite(Image.fromarray(atl[top:])); EXTRA.append(fxp.convert('RGB'))
# @@RUN@@
src = src.replace(mE.group(0), 'const ESHEETS = ' + json.dumps(ES, separators=(',', ':')) + ';').replace(mX.group(0), 'const EFXS = ' + json.dumps(EX, separators=(',', ':')) + ';')
open(R + '/js/sheets.js', 'w').write(src)
parts = lines + EXTRA if 'EXTRA' in globals() else lines
Wd = max(p.width for p in parts); Hd = sum(p.height + 6 for p in parts); S = Image.new('RGB', (Wd, Hd), (20, 20, 24)); y = 0
for p in parts: S.paste(p, (0, y)); y += p.height + 6
S.save(OUT + '/check.png'); print('check', S.size)
