# 펫 그림 넣기: art/pet_src/pet_<id>.webp(또는 png) → img/pet_<id>.png (털색 6벌이 위에서 아래로) + js/pet_data.js
# 쓰는 법: python3 tools/art/build_pet.py [미리보기.png]
# 원본은 4줄(앉기 4 · 걷기 6 · 기뻐하기 4 · 잠자기 2), 자홍 배경, 오른쪽 보기. 오른쪽 아래 빈 곳의 별 표시는 칸 밖이라 안 들어와요
import os, sys, json, colorsys
import numpy as np
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ROWS = [('sit', 4), ('walk', 6), ('joy', 4), ('sleep', 2)]
# id: 앉은 키(도트), 주된 털인지 고르는 규칙 (h 색상 0~360, s 채도, v 밝기 0~1)
P = {
  'cat': (31, lambda h, s, v: (h >= 14) & (h <= 45) & (s > .42)),
  'squirrel': (32, lambda h, s, v: (h >= 5) & (h <= 27) & (s > .5)),
  'mole': (28, lambda h, s, v: (s < .34) & (v < .62)),
  'hedgehog': (28, lambda h, s, v: (h >= 190) & (h <= 270)),
  'rabbit': (34, lambda h, s, v: (s < .2) & (v > .4)),
  'newt': (23, lambda h, s, v: ((h <= 9) | (h >= 345)) & (s > .5)),
  'turtle': (22, lambda h, s, v: (h >= 130) & (h <= 200)),
  'gryphon': (32, lambda h, s, v: (h >= 26) & (h <= 52) & (s < .62)),
  'owl': (31, lambda h, s, v: ((h <= 26) | (h >= 340)) & (s > .25) & (s < .56) & (v > .36) & (v < .75)),
  'wolf': (32, lambda h, s, v: (s < .2) | ((h > 190) & (h < 280))),
  'fox': (32, lambda h, s, v: ((h >= 200) & (h <= 270)) | (s < .16)),
  'deer': (35, lambda h, s, v: (h >= 200) & (h <= 255) & (s > .25)),
}
SWAP = {'newt': {'sit': [1, 1, 2, 3]}}   # 첫 앉은 칸에 꼬리 불꽃이 없어서 다음 칸으로
RAMP = [['#7f869c', '#b9bfce', '#e6e8ee', '#ffffff'], ['#1d1d26', '#30303c', '#474754', '#6c6c7c'], ['#8a5418', '#c98a28', '#f0bd45', '#ffe796'],
        ['#a04a6c', '#d67697', '#f5a3bd', '#ffd6e2'], ['#2f6796', '#569ad0', '#83c4ec', '#c8ecff']]   # 하양 검정 금 분홍 하늘 (pet.js PET_COAT 1~5)
rgb = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float)
def runs(v, gap):   # 켜진 곳의 [시작, 끝) — gap보다 좁은 틈은 이어요
    L = []
    for i in np.where(v)[0]:
        if L and i - L[-1][1] < gap: L[-1][1] = i + 1
        else: L.append([i, i + 1])
    return L
def cut(a, name):
    m = np.minimum(a[..., 0], a[..., 2]) - a[..., 1] < 34; m[640:, 1050:] = False
    m &= (np.roll(m, 1, 0).astype(int) + np.roll(m, -1, 0) + np.roll(m, 1, 1) + np.roll(m, -1, 1)) >= 2
    rows = [r for r in runs(m.sum(1) > 2, 12) if r[1] - r[0] > 40]; assert len(rows) == 4, (name, rows); out = {}
    for (k, n), (y0, y1) in zip(ROWS, rows):
        c = [q for q in runs(m[y0:y1].sum(0) > 0, 6)]
        while len(c) > n:   # 떨어진 불꽃 조각은 가까운 칸에
            i = min(range(len(c)), key=lambda j: c[j][1] - c[j][0]); j = min((q for q in (i - 1, i + 1) if 0 <= q < len(c)), key=lambda q: max(c[q][0] - c[i][1], c[i][0] - c[q][1])); c[j] = [min(c[i][0], c[j][0]), max(c[i][1], c[j][1])]; del c[i]
        assert len(c) == n, (name, k, c); L = []
        for x0, x1 in c: ys = np.where(m[y0:y1, x0:x1].any(1))[0]; L.append((x0, x1, y0 + ys[0], y0 + ys[-1] + 1))
        base = max(q[3] for q in L); out[k] = [(x0, x1, t, b, 0 if k in ('sit', 'sleep') or base - b < 9 else base - b) for x0, x1, t, b in L]
        if name in SWAP and k in SWAP[name]: out[k] = [out[k][i] for i in SWAP[name][k]]
    return m, out
def small(a, m, q, s):   # 잘라서 줄이기: 투명은 섞지 않고, 반 넘게 찬 칸만 남겨요
    x0, x1, y0, y1, up = q; W, H = max(1, round((x1 - x0) * s)), max(1, round((y1 - y0) * s)); A = m[y0:y1, x0:x1].astype(np.float32); C = a[y0:y1, x0:x1].astype(np.float32)
    f = lambda z: np.asarray(Image.fromarray(z).resize((W, H), Image.BOX)); al = f(A); c = np.stack([f(C[..., i] * A) for i in range(3)], -1) / np.maximum(al, 1e-3)[..., None]; return c, al >= .5
def sharpen(c, al):   # 줄이면서 흐려진 외곽선과 눈을 또렷하게
    p = np.pad(al, 1); edge = al & ~(p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]); c = c.copy(); l = c @ [.3, .59, .11]
    pad = np.pad(c, ((1, 1), (1, 1), (0, 0)), 'edge'); blur = sum(pad[1 + dy:pad.shape[0] - 1 + dy, 1 + dx:pad.shape[1] - 1 + dx] for dy in (-1, 0, 1) for dx in (-1, 0, 1)) / 9
    c = np.where(edge[..., None], c * .62, c + .35 * (c - blur)); return np.clip(c, 0, 255)
def hsv(c):
    mx, mn = c.max(-1), c.min(-1); d = np.maximum(mx - mn, 1e-6); r, g, b = c[..., 0], c[..., 1], c[..., 2]
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60; return h, (mx - mn) / np.maximum(mx, 1), mx / 255
def main():
    SH = {}; prev = []
    for name, (tall, rule) in P.items():
        f = next(os.path.join(R, 'art/pet_src', f'pet_{name}.{e}') for e in ('webp', 'png') if os.path.exists(os.path.join(R, 'art/pet_src', f'pet_{name}.{e}')))
        a = np.asarray(Image.open(f).convert('RGB')).astype(np.int16); m, F = cut(a, name); s = tall / np.median([q[3] - q[2] for q in F['sit']]); cells = []
        for k, _ in ROWS:
            ref = None
            for q in F[k]:
                c, al = small(a, m, q, s); c = sharpen(c, al); H, W = al.shape; up = round(q[4] * s)
                col = np.zeros(120); low = al[H // 3:].sum(0)
                if ref is None: ax = W // 2; ref = np.zeros(120); ref[60 - ax:60 - ax + W] = low
                else: ax = max(range(W // 2 - 6, W // 2 + 7), key=lambda x: (np.minimum(ref[60 - x:60 - x + W], low).sum(), -abs(x - W // 2)))
                cells.append((k, c, al, ax, H + up))
        # 색 수 줄이기: 모든 칸이 같은 물감을 써야 움직일 때 안 떨려요
        allp = np.concatenate([c[al] for _, c, al, _, _ in cells]); pal = Image.fromarray(allp.reshape(1, -1, 3).astype(np.uint8)).quantize(22, Image.MEDIANCUT, kmeans=3)
        pc = np.array(pal.getpalette()[:66], float).reshape(-1, 3); h, sa, v = hsv(pc); coat = rule(h, sa, v) & (v > .2); lum = pc @ [.3, .59, .11]
        used = np.bincount(np.asarray(pal).ravel(), minlength=22); lo, hi = lum[coat].min(), lum[coat].max(); sets = [pc]
        for rp in RAMP:
            k = np.clip((lum - lo) / max(hi - lo, 1), 0, 1) * 3; i = np.minimum(k.astype(int), 2); C = np.array([rgb(x) for x in rp]); n = C[i] + (C[i + 1] - C[i]) * (k - i)[:, None]; sets.append(np.where(coat[:, None], n, pc))
        if name == 'gryphon': k = ~coat & (v < .7); sets[2] = np.where(k[:, None], sets[2] * .34, sets[2])   # 검정 털: 갈색 테두리가 털보다 밝아 보여서 어둡게
        D = {}; W = 0; y = 0; pos = []
        for k, _ in ROWS:
            L = [q for q in cells if q[0] == k]; hh = max(q[2].shape[0] for q in L); x = 0; D[k] = []
            for _, c, al, ax, ay in L: H, w = al.shape; pos.append((c, al, x, y)); D[k].append([x, y, w, H, ax, ay]); x += w + 1
            W = max(W, x); y += hh + 1
        ix6 = np.zeros((y * 6, W), np.uint8)   # 0 투명, 1 + 22 × 털색 + 물감
        for c, al, x, yy in pos:
            ix = np.argmin(((c[:, :, None] - pc) ** 2).sum(-1), -1)
            for j in range(6): ix6[yy + j * y:yy + j * y + al.shape[0], x:x + al.shape[1]] = np.where(al, 1 + 22 * j + ix, 0)
        out = Image.fromarray(ix6, 'P'); out.putpalette([0, 0, 0] + [int(round(v)) for st in sets for v in st.ravel()]); out.save(os.path.join(R, f'img/pet_{name}.png'), optimize=True, transparency=0); out.info['transparency'] = 0; out = out.convert('RGBA')
        SH['p_' + name] = {'ch': y, **D}; prev.append((name, out, y)); print(name, 'ch', y, 'w', W, 'coat %.2f' % (used[coat].sum() / used.sum()), 'sit', D['sit'][0][2:4], os.path.getsize(os.path.join(R, f'img/pet_{name}.png')))
    head = open(os.path.join(R, 'js/pet_data.js'), encoding='utf8').read().split('const PET_SH')[0]
    open(os.path.join(R, 'js/pet_data.js'), 'w', encoding='utf8').write(head + 'const PET_SH = ' + json.dumps(SH, separators=(',', ':')).replace('},"p_', '},\n"p_') + ';\n')
    if len(sys.argv) > 1:   # 미리보기: 펫마다 6색 앉기 + 원래 색 모든 칸
        Z = Image.new('RGB', (1500, 12 * 150), '#56616c')
        for i, (n, im, ch) in enumerate(prev):
            S = SH['p_' + n]; x = 6
            for c in [im.crop((q[0], q[1] + j * ch, q[0] + q[2], q[1] + j * ch + q[3])) for j in range(6) for q in S['sit'][:1]]: Z.paste(c.resize((c.width * 3, c.height * 3), 0), (x, i * 150 + 130 - c.height * 3), c.resize((c.width * 3, c.height * 3), 0)); x += c.width * 3 + 6
            x = 760
            for q in [S['walk'][0], S['walk'][3], S['joy'][2], S['sleep'][0], S['sit'][2]]: c = im.crop((q[0], q[1], q[0] + q[2], q[1] + q[3])); c = c.resize((c.width * 3, c.height * 3), 0); Z.paste(c, (x, i * 150 + 130 - min(q[5], 42) * 3), c); x += c.width + 6
        Z.save(sys.argv[1])
main()
