# 9-3 용암 심연 그림 넣기: 적 6장 · 효과 4장 · 배경 3장
# 쓰는 법: python3 tools/art/build93.py <그림 폴더> <저장소 폴더>
#   그림 폴더: flamegob · hound · magmabomber · firemage · magmagolem · flamelord · magma · erupt · firemagic · lavawave · far · mid · floor (.png)
#   결과: img/e_<적>.png · img/bg_lava_*.png · img/efx.png(아래에 줄 덧붙임) · js/sheets.js(ESHEETS · EFXS 갱신) · <그림 폴더>/out/ 확인 그림
import sys, os, json, re
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from segment import keymask, segment, autobands
from build import resize, anchor_x
G, R = sys.argv[1], sys.argv[2]; OUT = os.path.join(G, 'out') + '/'; os.makedirs(OUT, exist_ok=True)
load = lambda n: np.asarray(Image.open(G + '/' + n + '.png').convert('RGB')).astype(int)
MOB = (['idle', 'walk', 'attack', 'hurt'], [4, 6, 6, 6])
# 이름: (줄 이름, 칸 수, 대기 키(도트), 아틀라스 너비) — 대기 키는 물들여 쓰던 원래 그림과 같게
EN = {
  'flamegob': (*MOB, 50, 512), 'hound': (['idle', 'walk', 'charge', 'hurt'], [4, 6, 6, 6], 44, 512),
  'magmabomber': (*MOB, 52, 512), 'firemage': (*MOB, 62, 512), 'magmagolem': (*MOB, 84, 512),
  'flamelord': (['idle', 'walk', 'attack', 'slam', 'charge', 'wave', 'roar', 'hurt'], [4, 6, 6, 6, 4, 6, 4, 6], 110, 1024),
}
def depink(rgb):  # 가장자리에 남은 자홍빛 → 어둡게
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]; pk = (r > g + 40) & (b > g + 40) & (np.abs(r - b) < 90)
    out = rgb.copy()
    for c in range(3): out[..., c] = np.where(pk, np.minimum(np.minimum(r, b), g + 30) * .55, rgb[..., c])
    return out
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
    rows, per, tgt, AW = EN[name]
    a = load(name); fg = keymask(a); bands = autobands(fg)
    while len(bands) < len(per):  # 줄끼리 붙어 하나로 잡히면: 가장 긴 띠를 가장 빈 가로줄에서 나눠요
        i = max(range(len(bands)), key=lambda j: bands[j][1] - bands[j][0]); y0, y1 = bands[i]
        n = round((y1 - y0) / np.median([b[1] - b[0] for b in bands if b != bands[i]] or [y1 - y0]))
        prof = ndimage.uniform_filter1d(fg[y0:y1].sum(1).astype(float), 5); c = int((y1 - y0) / max(n, 2)); w = c // 3
        cut = y0 + c - w + int(np.argmin(prof[c - w:c + w])); bands[i:i + 1] = [(y0, cut), (cut, y1)]
    fr = segment(a, per, bands, comp=True)
    for f in fr: f['rgb'] = depink(f['rgb'])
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
    rows = list(meta.items()); cw = 130 if name != 'flamelord' else 190; chh = 100 if name != 'flamelord' else 150
    W = max(len(v) for k, v in rows) * cw + 70; H = len(rows) * chh
    img = Image.new('RGB', (W, H), (52, 58, 66)); d = ImageDraw.Draw(img)
    for ri, (rid, lst) in enumerate(rows):
        by = ri * chh + chh - 8; d.line([(0, by), (W, by)], fill=(90, 100, 110)); d.text((4, ri * chh + 4), rid, fill=(255, 255, 0))
        for fi, (x, y, w, h, ax, ay) in enumerate(lst):
            cx = 70 + fi * cw + cw // 2; f = Image.fromarray(atl[y:y + h, x:x + w]); img.paste(f, (cx - ax, by - ay), f)
    return img
# ───── 효과: 자홍색과의 거리로 부드러운 알파, 칸은 가장 넓은 빈 세로줄로 나눠요
M = np.array([255, 0, 255], float)
FX = {  # 이름: (그림, 칸 수, 맞출 크기(도트), 'w'/'h' 기준(가장 큰 칸), 기준점 'c'/'b')
  'e_magma': ('magma', 2, 15, 'h', 'c'), 'e_erupt': ('erupt', 5, 118, 'h', 'b'),
  'e_firemagic': ('firemagic', 4, 96, 'w', 'b'), 'e_lavawave': ('lavawave', 4, 44, 'h', 'b'),
}
def fx(name):
    src, n, tgt, dim, am = FX[name]
    a = load(src).astype(float); H, W, _ = a.shape
    d = np.abs(a[..., 0] - 255) + a[..., 1] + np.abs(a[..., 2] - 255)
    al = np.clip((d - 30) / 170, 0, 1)
    if src == 'erupt':  # 아래쪽 땅 띠: 빛나는 용암 · 불만 남기고 어두운 돌은 지워요
        gy = int(np.argmax((d > 200).mean(1) > .9)); r, g, b = a[..., 0], a[..., 1], a[..., 2]
        hot = np.clip((r - 150) / 70, 0, 1) * np.clip((r - g * .55 - 60) / 60, 0, 1) * (b < 110)   # 자홍색과 섞인 가장자리(파란빛 높음)는 빼요
        al[gy:] = hot[gy:]; al[gy - 3:gy] = np.minimum(al[gy - 3:gy], hot[gy - 3:gy])            # 땅 띠 바로 위 경계줄도 빛나는 것만
    r_, g_, b_ = a[..., 0], a[..., 1], a[..., 2]
    al[(b_ > 165) & (g_ > 150) & (r_ > 165)] = 0                     # 반짝이 표시(희끄무레한 분홍 · 흰빛): 불 · 용암에는 파란빛이 거의 없어요
    if src != 'erupt': al[int(H * .76):, int(W * .86):] = 0          # 오른쪽 아래 반짝이 표시 자리
    lab, nn = ndimage.label(al > .25)
    if nn:
        sz = ndimage.sum(al > .25, lab, range(1, nn + 1)); al[np.isin(lab, [i + 1 for i in range(nn) if sz[i] < 20])] = 0
    al[al < .08] = 0
    if src == 'erupt': edges = [round(W * i / n) for i in range(n + 1)]   # 땅이 이어져 있어 고르게 나눠요
    else:
        occ = ndimage.binary_dilation((al > .1).any(0), iterations=3); xs = np.nonzero(occ)[0]; L, Rr = xs.min(), xs.max(); runs = []; i = L
        while i <= Rr:
            if not occ[i]:
                j = i
                while j <= Rr and not occ[j]: j += 1
                runs.append((j - i, (i + j) // 2)); i = j
            else: i += 1
        edges = [L] + sorted(c for w, c in sorted(runs, reverse=True)[:n - 1]) + [Rr + 1]
    pm = np.clip(a - (1 - al[..., None]) * M, 0, 255); boxes = []
    if src == 'erupt': pm[gy:] = a[gy:] * al[gy:][..., None]             # 땅 띠는 자홍색과 섞인 게 아니라서 그대로 곱해요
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
        r_, g_, b_ = [o[..., c].astype(int) for c in range(3)]; pk = (b_ > g_ + 25)        # 불빛에 섞인 자홍빛 → 주황
        o[..., 2] = np.where(pk, np.minimum(b_, g_ // 2), b_); o[..., 0] = np.where(pk, np.maximum(r_, 200), r_)
        o[..., 3] = np.clip(ch[3] * 255, 0, 255); o[ch[3] < .03] = 0
        out.append(dict(img=o, ax=nw // 2, ay=nh if am == 'b' else nh // 2))
    return out
# ───── 배경
def wipe_mark(im, fy=.86, fx=.93):
    a = np.asarray(im).copy(); H, W, _ = a.shape; y0, x0 = int(H * fy), int(W * fx)
    a[y0:, x0:] = a[y0 - (H - y0):y0, x0:][::-1][:H - y0]; return Image.fromarray(a)
def backgrounds():
    im = wipe_mark(Image.open(G + '/far.png').convert('RGB')); h = round(im.height * 640 / im.width)
    im = im.resize((640, h), Image.LANCZOS).crop((0, 0, 640, min(250, h)))
    im.quantize(64).convert('RGB').save(R + '/img/bg_lava_far.png', optimize=True)
    a = np.asarray(wipe_mark(Image.open(G + '/mid.png').convert('RGB'), .78, .88)).astype(int); m = keymask(a); ys, xs = np.nonzero(m); a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; m = m[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    a = depink(a); k = 150 / a.shape[0]; nw, nh = round(a.shape[1] * k), 150
    al = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((nw, nh), Image.BOX)) > 110
    col = np.asarray(Image.fromarray(a.astype(np.uint8)).resize((nw, nh), Image.BOX))
    o = np.dstack([col, al * 255]).astype(np.uint8); o[~al] = 0
    Image.fromarray(o, 'RGBA').quantize(64, method=Image.Quantize.FASTOCTREE).save(R + '/img/bg_lava_mid.png', optimize=True)
    im = wipe_mark(Image.open(G + '/floor.png').convert('RGB')); im = im.resize((round(im.width * 152 / im.height), 152), Image.LANCZOS)
    im.quantize(48).convert('RGB').save(R + '/img/bg_lava_floor.png', optimize=True)
    return [Image.open(R + f'/img/bg_lava_{n}.png').convert('RGBA') for n in ('far', 'mid', 'floor')]
# ───── 실행
src = open(R + '/js/sheets.js').read()
def getobj(name):
    m = re.search(r'^const ' + name + r' = (\{.*\});$', src, re.M); return m, json.loads(m.group(1))
mE, ES = getobj('ESHEETS'); mX, EX = getobj('EFXS')
lines = []
for name in EN:
    atl, meta = enemy(name); ES[name] = meta; lines.append(lineup(name, atl, meta)); print(name, {k: len(v) for k, v in meta.items()}, atl.shape[:2])
# efx.png: 새 효과는 지금 아틀라스 아래에 줄을 덧붙여요 (다시 돌려도 같은 결과가 나오게, 예전 줄은 먼저 지워요)
efx = np.asarray(Image.open(R + '/img/efx.png').convert('RGBA'))
for k in FX: EX.pop(k, None)
top = max(f[1] + f[3] for v in EX.values() for f in v) + 2; efx = efx[:top]
lists = {k: fx(k) for k in FX}; add, meta = pack(lists, efx.shape[1])
for k, v in meta.items(): EX[k] = [[x, y + top - 2, w, h, ax, ay] for x, y, w, h, ax, ay in v]
atl = np.concatenate([efx, add[2:]], 0); Image.fromarray(atl).save(R + '/img/efx.png', optimize=True)
print('efx', atl.shape[:2], {k: [f[2:4] for f in v] for k, v in meta.items()})
bgs = backgrounds(); print('bg', [b.size for b in bgs])
src = src.replace(mE.group(0), 'const ESHEETS = ' + json.dumps(ES, separators=(',', ':')) + ';').replace(mX.group(0), 'const EFXS = ' + json.dumps(EX, separators=(',', ':')) + ';')
open(R + '/js/sheets.js', 'w').write(src)
# 확인 그림 한 장: 적 줄 그림 + 효과 + 배경
fxp = Image.new('RGBA', (atl.shape[1], atl.shape[0] - top), (52, 58, 66, 255)); fxp.alpha_composite(Image.fromarray(atl[top:])); fxp = fxp.resize((fxp.width * 2, fxp.height * 2), Image.NEAREST)
parts = lines + [fxp.convert('RGB')] + [b.convert('RGB') for b in bgs]
Wd = max(p.width for p in parts); Hd = sum(p.height + 6 for p in parts); S = Image.new('RGB', (Wd, Hd), (20, 20, 24)); y = 0
for p in parts: S.paste(p, (0, y)); y += p.height + 6
S.save(OUT + 'check.png'); print('check', S.size)
