# 모습 맞추기 그림 13장 넣기 (요청서 req_look.py). scipy 필요
# 쓰는 법: python3 tools/art/build_look.py <그림 폴더> <저장소> <확인 폴더>   (다시 돌리면 같은 줄을 지우고 다시 붙여요)
# 받은 칸을 그대로 쓰지 않고, 때리는 순간(hits · shoot)에 맞는 자세가 오도록 ORDER로 차례를 정해요
import sys, os, re, json, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build103 import resize, despill
SRC, GAME, OUT = sys.argv[1:4]; os.makedirs(OUT, exist_ok=True)
# (캐릭터, 줄): (받은 칸 수, 배율, [칸 차례], {칸: 바닥에서 띄우기})  · 차례에 ('bow_A', 4)처럼 쓰면 다른 그림의 칸을 빌려요
A4 = ('bow_A', 4)   # 두건 쓴 채 시위를 놓은 칸 (명궁 S · D는 놓는 칸에서 두건이 벗겨져 와서 이 칸으로 바꿔요)
ROWS = {
 ('mujin', 'frenzy_A'): (6, .205, [0, 1, 3, 4, 5, 5], {}),
 ('mujin', 'frenzy_S'): (6, .197, [0, 1, 2, 3, 4, 5], {}),
 ('mujin', 'frenzy_D'): (9, .248, [0, 5, 3, 4, 1, 7, 6, 4, 8], {}),
 ('serin', 'xbow_stomp'): (6, .171, [0, 2, 3, 3, 4, 5], 'feet'),
 ('serin', 'xbow_A'): (6, .157, [1, 2, 3, 3, 4, 5], {}),
 ('serin', 'xbow_as'): (8, .19, [2, 3, 4, 5, 2, 3, 6, 7], 'head'),
 ('serin', 'bow_A'): (6, .183, [0, 1, 3, 4, 4, 5], {}),
 ('serin', 'bow_S'): (7, .211, [0, 1, 2, A4, A4, 0, 6], {1: 4, 2: 9, 3: 9, 4: 4}),
 ('serin', 'bow_D'): (8, .22, [0, 1, 2, 3, 4, A4, A4, 0], {}),
 ('serin', 'bow_F'): (7, .213, [0, 1, 2, 4, 4, 5, 6], {}),
 ('aren', 'wind_n_thrust'): (7, .262, [0, 4, 2, 3, 4, 5, 6], {}),
 ('aren', 'heavy_n_thrust'): (7, .243, [0, 4, 2, 3, 4, 5, 6], {}),
 ('aren', 'heavy_dashatk'): (6, .233, [0, 2, 3, 3, 4, 5], {}),
}
img = {k: np.asarray(Image.open(f'{SRC}/{k[0]}_{k[1]}.png').convert('RGB')).astype(float) for k in ROWS}
bgmask = lambda a: (a[..., 0] > 140) & (a[..., 2] > 140) & (a[..., 1] < 120) & (abs(a[..., 0] - a[..., 2]) < 100)
# 1) 반짝이 표시 지우기: 같은 크기 그림끼리는 자리가 같아서, 바탕(자홍) 위에 놓인 그림들에서 짙기를 재고 거꾸로 풀어요
for size in {a.shape for a in img.values()}:
    ks = [k for k in img if img[k].shape == size]; H, W, _ = size
    x0, y0 = W - 220, H - 220
    st = np.stack([img[k][y0:, x0:] for k in ks]); g = st[..., 1]; mag = (st[..., 0] > 225) & (st[..., 2] > 225) & (abs(st[..., 0] - st[..., 2]) < 25)
    al = np.where(mag, g, np.nan)
    with np.errstate(all='ignore'): a = np.nanmin(al, 0) / 255
    ok = ~np.isnan(a); a = np.where(ok, a, 0); m = ndimage.binary_opening(a > .06, iterations=2); lab, n = ndimage.label(m)
    if not n: print('반짝이 못 찾음', size); continue
    b = 1 + int(np.argmax(ndimage.sum(m, lab, range(1, n + 1)))); star = ndimage.binary_dilation(lab == b, iterations=6); a = np.where(star, a, 0)
    # 어느 그림에서도 바탕이 안 보인 자리는 옆 값으로
    hole = star & ~ok
    if hole.any(): i = ndimage.distance_transform_edt(~(star & ok), return_indices=True)[1]; a = np.where(hole, a[tuple(i)], a)
    a = np.clip(a, 0, .85)[..., None]; ys, xs = np.nonzero(star); print('반짝이', size[:2], 'x', xs.min() + x0, xs.max() + x0, 'y', ys.min() + y0, ys.max() + y0, '짙기', round(float(a.max()), 2), '빈칸', int(hole.sum()))
    for k in ks: img[k][y0:, x0:] = np.where(a > .02, np.clip((img[k][y0:, x0:] - 255 * a) / (1 - a), 0, 255), img[k][y0:, x0:])
# 2) 칸 나누기: 이어진 덩어리로 나눠서 옆 칸의 칼이 섞이지 않아요
def cells(k):
    n, sc, *_ = ROWS[k]; a = img[k]; fg = ndimage.binary_opening(~bgmask(a), iterations=1); lab, c = ndimage.label(fg, np.ones((3, 3))); sz = ndimage.sum(fg, lab, range(1, c + 1))
    big = sorted(np.argsort(sz)[-n:] + 1, key=lambda i: ndimage.center_of_mass(lab == i)[1]); assert min(sz[i - 1] for i in big) > 4000, (k, sorted(sz)[-n - 1:])
    own = [lab == i for i in big]; D = [ndimage.distance_transform_edt(~o) for o in own]
    for i in range(1, c + 1):
        if i in big or sz[i - 1] < 60: continue
        q = lab == i; d = [x[q].min() for x in D]; j = int(np.argmin(d))
        if d[j] < 14: own[j] = own[j] | q
    base = max(np.nonzero(o.any(1))[0].max() for o in own) + 1; res = []
    for o in own:
        ys, xs = np.nonzero(o); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; q = o[y0:y1, x0:x1]
        r = max(3, int(4.6 / sc)); body = ndimage.binary_opening(np.pad(q, r), ndimage.generate_binary_structure(2, 1), iterations=int(r * .8))[r:-r, r:-r]   # 가는 칼 · 활을 뺀 몸통
        by, bx = np.nonzero(body if body.sum() > 500 else q); t0, t1 = by.min(), by.max(); sel = (by > t0 + (t1 - t0) * .25) & (by < t0 + (t1 - t0) * .75)
        im = resize(despill(a[y0:y1, x0:x1].astype(np.uint8)), q, sc)
        res.append(dict(img=im, ax=int(round(np.median(bx[sel]) * sc)), up=int(round((base - y1) * sc)), top=int(round(t0 * sc))))
    return res
C = {k: cells(k) for k in ROWS}
src = open(f'{GAME}/js/sheets.js', encoding='utf-8').read(); m = re.search(r'const SHEETS = (\{.*?\});\n', src, re.S); sheets = json.loads(m.group(1)); line = []
for cid in ('aren', 'mujin', 'serin'):
    S = sheets[cid]; ks = [k for k in ROWS if k[0] == cid]; gone = [c for k in ks for c in S.pop(k[1], [])]
    keep = max(c[1] + c[3] for r in S.values() for c in r); old = Image.open(f'{GAME}/img/{cid}.png').convert('RGBA'); W = old.width; atl = np.asarray(old.crop((0, 0, W, keep + 2))).copy()
    use = np.zeros(atl.shape[:2], bool)
    for r in S.values():
        for x, y, w, h, *_ in r: use[y:y + h, x:x + w] = True
    for x, y, w, h, *_ in gone: z = atl[y:y + h, x:x + w]; z[~use[y:y + h, x:x + w][:z.shape[0]]] = 0
    X, Y, rh, places, at = 2, keep + 4, 0, [], {}
    def place(k, i):
        global X, Y, rh
        if (k, i) not in at:
            h, w = C[k][i]['img'].shape[:2]
            if X + w + 2 > W: X = 2; Y += rh + 2; rh = 0
            places.append((X, Y, C[k][i]['img'])); at[k, i] = (X, Y, w, h); X += w + 2; rh = max(rh, h)
        return at[k, i]
    for k in ks:
        _, _, order, lift = ROWS[k]; S[k[1]] = []
        for n, i in enumerate(order):
            kk, ii = (k, i) if isinstance(i, int) else ((cid, i[0]), i[1]); q = C[kk][ii]; x, y, w, h = place(kk, ii)
            if lift == 'feet': ay = h + (2 if n in (1, 2, 3) else 0)                 # 뛰는 높이는 게임이 정해요
            elif lift == 'head': ay = q['top'] + 58 if n < 7 else h                  # 공중에서 머리 높이가 흔들리지 않게
            else: ay = h + q['up'] + lift.get(n, 0)
            S[k[1]].append([x, y, w, h, q['ax'], ay])
    A = np.zeros((Y + rh + 2, W, 4), np.uint8); A[:atl.shape[0]] = atl
    for x, y, im in places: A[y:y + im.shape[0], x:x + im.shape[1]] = im
    I = Image.fromarray(A); I.save(f'{GAME}/img/{cid}.png', optimize=True); print(cid, old.size, '→', I.size)
    for k in ks:
        idle = k[1].split('_')[0] + '_idle'; L = Image.new('RGB', (1560, 300), (90, 100, 120)); d = ImageDraw.Draw(L); d.line([(0, 285), (1560, 285)], fill=(150, 160, 180)); d.text((4, 2), k[1], fill='yellow'); px = 80
        for x, y, w, h, ax, ay in [S[idle][0]] + S[k[1]]:
            z = I.crop((x, y, x + w, y + h)).resize((w * 3, h * 3), 0); L.paste(z, (px - ax * 3, 285 - ay * 3), z); d.line([(px, 285), (px, 292)], fill='yellow'); px += 160
        line.append(L)
js = json.dumps(sheets, separators=(',', ':'), ensure_ascii=False); open(f'{GAME}/js/sheets.js', 'w', encoding='utf-8').write(src[:m.start(1)] + js + src[m.end(1):])
for g in range(0, len(line), 5):
    O = Image.new('RGB', (1560, 300 * len(line[g:g + 5])))
    for i, L in enumerate(line[g:g + 5]): O.paste(L, (0, 300 * i))
    O.save(f'{OUT}/look_{g // 5}.png')
