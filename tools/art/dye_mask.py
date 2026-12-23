"""염색 부위 그림 만들기 → img/dye_<캐릭터>.png · img/dye_cut_<컷인>.png
값: 0 없음 · 80 머리 · 160 겉옷 · 240 포인트 (시트 · 컷인과 같은 크기의 회색 그림)

  python3 tools/art/dye_mask.py                굽기
  python3 tools/art/dye_mask.py --check        크기 · 값 · 빈 칸 재기
  python3 tools/art/dye_mask.py --sheet 폴더   모든 칸을 색칠해 눈으로 보기 (초록 머리 · 파랑 겉옷 · 분홍 포인트)

잘못 나뉜 칸은 tools/art/dye_fix.json 에 { "캐릭터/줄/칸": [[부위, x, y, w, h], ...] } 로 적어요.
그 네모 안의 뽑힌 픽셀을 그 부위로 바꿔요 (0은 지우기, "1+"처럼 쓰면 안 뽑힌 픽셀까지 모두).
[부위, [[x, y], ...]] 는 다각형 ("2-"는 살색만 빼고 모두), ["face", x, y, dx, dy] 는 얼굴 자리와 몸쪽 방향이에요.
"""
import sys, json, re, subprocess, pathlib
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT = pathlib.Path(__file__).resolve().parents[2]
FIX = ROOT / 'tools/art/dye_fix.json'
N8 = np.ones((3, 3), bool)
LOOKS = {'aren': ['', 'wind_', 'heavy_'], 'mujin': ['', 'shade_', 'frenzy_'], 'serin': ['', 'bow_', 'xbow_']}
CUTS = [c + ('_' + l[:-1] if l else '') for c in LOOKS for l in LOOKS[c]]


def sheets():
    js = "const fs=require('fs');const s=fs.readFileSync('js/sheets.js','utf8');const S=new Function(s+';return SHEETS')();console.log(JSON.stringify({aren:S.aren,mujin:S.mujin,serin:S.serin}))"
    return json.loads(subprocess.run(['node', '-e', js], cwd=ROOT, capture_output=True, text=True, check=True).stdout)


def look_of(ch, row):
    return next((l for l in LOOKS[ch][1:] if row.startswith(l)), '')


def hsv(a):
    a = a.astype(float) / 255; mx = a.max(-1); d = mx - a.min(-1); r, g, b = a[..., 0], a[..., 1], a[..., 2]; e = np.where(d == 0, 1, d)
    h = np.where(mx == r, ((g - b) / e) % 6, np.where(mx == g, (b - r) / e + 2, (r - g) / e + 4)) * 60
    return np.where(d == 0, 0, h), np.where(mx == 0, 0, d / np.where(mx == 0, 1, mx)), mx


def comps(m, keep):
    """덩어리마다 keep(그 덩어리)가 참인 것만 남겨요"""
    lab, k = nd.label(m, N8); out = np.zeros_like(m)
    for j, sl in enumerate(nd.find_objects(lab)):
        q = lab[sl] == j + 1
        if keep(q, sl): out[sl] |= q
    return out


def fat(m, n=3, z=1):
    """가는 줄(칼날 · 활)을 빼고 두툼한 곳만"""
    k = np.ones((n * z, n * z), bool)
    return m & nd.binary_dilation(nd.binary_opening(m, k), N8, iterations=z)


def colors(ch, l, h, s, v, br, a):
    """그 모습의 (머리, 겉옷, 포인트, 피부) 색 후보"""
    warm = (h < 42) | (h > 335)
    if ch == 'aren':
        skin = a & (h > 8) & (h < 38) & (s > .2) & (s < .56) & (v > .7)
        red = a & ((h > 338) | (h < (4 if l != 'heavy_' else 9))) & (s > .58) & (v > (.26 if l != 'heavy_' else .2))
        hair = a & warm & (s > .25) & (v > .14) & (v < .66) & ~(red & (v > .5))
        if l == 'heavy_': coat = a & (h > 195) & (h < 262) & (s > .2) & (v < .45) & (v > .1)
        elif l == 'wind_': coat = a & (h > 195) & (h < 240) & (s > .33) & (v > .12)
        else: coat = a & (h > 195) & (h < 262) & (s > .25) & (v > .1)
        return hair, coat, red, skin
    if ch == 'mujin':
        skin = a & (h > 8) & (h < 38) & (s > .18) & (s < .6) & (v > .7)
        if l == '': return a & (v < .42) & ~(warm & (s > .45)), a & (v > .5) & ((s < .15) | (h > 200) & (h < 300) & (s < .28)), a & (h > 250) & (h < 312) & (s > .3) & (v > .2), skin
        if l == 'shade_': return a & (v < .5) & (br < 13) & ~(warm & (s > .5)), a & (h > 205) & (h < 262) & (s > .26) & (br > 9) & (v < .5), a & (s < .24) & (v > .45), skin
        return a & (v < .42) & ~((h > 335) & (s > .5)) & ~((h < 40) & (s > .5)), a & (v < .5) & (((h > 200) & (h < 320)) | (s < .22)), a & (s < .26) & (v > .45) & ((h < 70) | (h > 300) | (s < .1)), skin
    skin = a & (h > 8) & (h < 40) & (s > .18) & (s < .46) & (v > .78)
    green = a & (h > 72) & (h < 172) & (s > .25)
    leather = a & ((h < 38) | (h > 345)) & (s > .35) & (v < .66) & (v > .14)
    hair = a & (h > 14) & (h < 54) & (s > .4) & (v > .42) if l == '' else a & (h > 25) & (h < 56) & (s > .42) & (v > .5)
    return hair, green, leather, skin


def face(skin, hair, coat, z, up_ok):
    """얼굴 자리 (cy, cx, 덩어리, 몸쪽 방향). 머리색이 몸 반대쪽을 둘러싼 살색 덩어리"""
    lab, k = nd.label(nd.binary_dilation(skin, N8, iterations=max(1, z // 2)), N8)
    if not k: return None
    Y, X = np.indices(skin.shape); best = None
    if coat.sum() > 20 * z * z: by, bx = nd.center_of_mass(coat)
    else: by, bx = skin.shape[0] * .6, skin.shape[1] * .5
    A = nd.sum(skin, lab, range(1, k + 1)); C = nd.center_of_mass(skin, lab, range(1, k + 1))
    for i in range(k):
        if A[i] < 8 * z * z: continue
        cy, cx = C[i]; uy, ux = by - cy, bx - cx; n = np.hypot(uy, ux) or 1; uy, ux = uy / n, ux / n
        if n < 26 * z: uy, ux = (uy + 1.2) / 2, ux / 2; m = np.hypot(uy, ux) or 1; uy, ux = uy / m, ux / m
        t = (Y - cy) * uy + (X - cx) * ux; D = np.hypot(Y - cy, X - cx)
        up = (hair & (D < 11 * z) & (t < 1 * z)).sum(); down = (hair & (D < 11 * z) & (t > 3 * z)).sum()
        sc = up + min(A[i], 60 * z * z) * .6 - down * .3
        if up_ok: sc -= cy / z * 3
        if best is None or sc > best[0]: best = (sc, cy, cx, lab == i + 1, uy, ux)
    return best and best[1:]


# 머리 범위: R 얼굴에서 닿는 거리, T 얼굴에서 몸쪽으로 내려가도 되는 깊이, tail 묶은 머리 (길이, 내려가는 깊이)
HEAD = {('aren', ''): (15, 5, 0, 0), ('aren', 'wind_'): (15, 5, 0, 0), ('aren', 'heavy_'): (15, 5, 0, 0),
        ('mujin', ''): (13, 3, 32, 12), ('mujin', 'shade_'): (13, 3, 22, 4), ('mujin', 'frenzy_'): (14, 2, 0, 0),
        ('serin', ''): (15, 8, 0, 0), ('serin', 'bow_'): (15, 7, 30, 14), ('serin', 'xbow_'): (15, 7, 30, 14)}


FREE = ('down', 'getup0', 's2', 'S', 'n_bomb')   # 구르거나 누워서 얼굴이 맨 위가 아닌 줄


TPL = {}   # 서 있는 줄들에서 모은 머리 모양 (얼굴 한가운데가 40, 40) — 팔 · 칼로 번지는 것을 막아요


def seg(c, ch, l, z=1, row='', hint=None, tpl=False):
    a = c[..., 3] > 100; h, s, v = hsv(c[..., :3]); rgb = c[..., :3].astype(int)
    br = nd.median_filter(rgb[..., 2] - rgb[..., 0], 3); L = np.zeros(a.shape, np.uint8)
    hair, coat, pt, skin = colors(ch, l, h, s, v, br, a); R, T, TR, TT = [q * z for q in HEAD[ch, l]]
    b = row[len(l):]; Y, X = np.indices(a.shape); H = np.zeros_like(a); t = D = None
    if hint:   # 손으로 짚은 얼굴 [x, y, 몸쪽 dx, dy]
        n = np.hypot(*hint[2:]); F = (hint[1], hint[0], np.hypot(Y - hint[1], X - hint[0]) < 5 * z, hint[3] / n, hint[2] / n)
    else: F = face(skin, hair, fat(coat, 3, z), z, not b.startswith(FREE) or (b[0] == 'S' and l != 'xbow_'))
    if F:
        cy, cx, blob, uy, ux = F; t = (Y - cy) * uy + (X - cx) * ux; side = np.abs((X - cx) * uy - (Y - cy) * ux); D = np.hypot(Y - cy, X - cx)
        zone = (D < R) & (t < T) & ~((t > 1.5 * z) & (side < 4 * z)); wide = a & (v < .5) & ~skin & (D < (17 if l == 'shade_' else 11) * z) & (t < -1 * z)
        if ch == 'aren' and uy > .7: zone &= X - cx < (8 if l == 'heavy_' else 10) * z
        if l == 'shade_' and (b[:1] in list('ASDF') or b[:2] in ('n_', 'aw')) or l == 'frenzy_': hair |= wide & ~((h > 340) & (s > .55))   # 이 줄들은 머리에 푸른빛이 돌아요
        q = hair & zone
        if TR: q |= hair & (D < TR) & (t < TT) & ((t < T) | (side > 6 * z))
        near = nd.binary_dilation(blob, N8, iterations=2 * z)
        H = comps(q, lambda m, sl: (m & near[sl]).any() and m.sum() >= 6 * z * z)
        if H.any() and TR: H = comps(q, lambda m, sl: (m & (nd.binary_dilation(H, N8, iterations=2 * z)[sl])).any())
        if l in ('bow_', 'xbow_'): H |= comps(hair & (D < TR) & (t < TT) & ~((t > 1.5 * z) & (side < 4 * z)), lambda m, sl: m.sum() >= 9 * z * z)   # 두건 · 끈에 끊긴 묶은 머리
        H = nd.binary_closing(H, N8) & a & ~skin & (hair | nd.binary_dilation(H, N8) & (v < .35))
        if z == 1 and not b.startswith(FREE):
            iy, ix = int(round(cy)), int(round(cx))
            if tpl: G = TPL.setdefault((ch, l), np.zeros((81, 81), bool)); ys, xs = np.nonzero(H); G[np.clip(ys - iy + 40, 0, 80), np.clip(xs - ix + 40, 0, 80)] = True
            elif (ch, l) in TPL and l not in ('bow_', 'xbow_') and not (l == 'frenzy_' and b[:2] in ('aw', 'S0')): H &= TPL[ch, l][np.clip(Y - iy + 40, 0, 80), np.clip(X - ix + 40, 0, 80)]
        if l == 'frenzy_' and z == 1:   # 짧은 머리: 정수리는 머리, 목 아래는 옷
            H |= comps(coat & (t < -3) & (side < 14), lambda m, sl: (m & nd.binary_dilation(H, N8)[sl]).any()); low = H & ((t > 7) | (t > 1) & (side > 10)); H &= ~low; coat |= low
        coat &= ~((D < 6 * z) & (t < 5 * z)); pt &= ~((D < 5 * z) & (t < 4 * z))
    coat &= ~H; pt &= ~H
    if ch == 'aren':
        core = pt & ((h > 340) | (h < 2)) & (s > .64) & (v > .42)
        pt = comps(pt, lambda m, sl: (m & core[sl]).sum() >= max(2, .1 * m.sum()) and (D is None or D[sl][m].min() < 39 * z))
        if l == 'wind_': pt |= comps(a & (h > 160) & (h < 194) & (s > .35) & (v > .15) & (v < .85), lambda m, sl: m.sum() >= 3)
        if l == 'heavy_' and t is not None:
            coat &= t > 4 * z; coat |= comps(fat(a & ((h < 60) | (h > 230)) & (s < .43) & (s > .13) & (v < .36) & (v > .1) & (t > 22 * z) & (t < 44 * z), 2, z), lambda m, sl: m.sum() >= 8 * z * z)   # 바지
        if l == '' and z == 1 and t is not None and not b.startswith(FREE): coat &= t < 28   # 바지는 동작마다 색이 달라서 그대로
        coat = comps(coat, lambda m, sl: m.sum() >= 4 * z * z)
    elif ch == 'mujin':
        if l == '':
            coat = fat(coat, 3, z) | (fat(coat, 2, z) & (t > 16 * z) & (t < 31 * z) & (side < 11 * z) if t is not None else False); lab, k = nd.label(coat, N8); main = lab == 1 + int(np.argmax(nd.sum(coat, lab, range(1, k + 1)))) if k else coat; by = nd.binary_dilation(main, N8, iterations=9 * z)
            coat = comps(coat, lambda m, sl: (m & by[sl]).sum() >= .6 * m.sum() and (t is None or t[sl][m].mean() < 34 * z))   # 칼끝 · 버선 빼기
            if t is not None: pt &= (t > 14 * z) & (t < 40 * z)
            if b.startswith('n_'): pt &= nd.binary_closing(np.pad(coat, 8), N8, iterations=5)[8:-8, 8:-8]   # 바지도 보라라서, 흰 저고리 사이에 낀 것만 띠
            pt = comps(fat(pt, 2, z) & by, lambda m, sl: m.sum() >= 9 * z * z)
        else:
            if t is not None and (l == 'shade_' and b[:2] in ('n_', 'aw') or l == 'frenzy_' and (b[:1] in list('ASD') or b[:2] == 'aw')): coat |= a & (v < .5) & (v > .1) & (s < (.5 if l == 'shade_' else .36)) & (br > (-6 if l == 'shade_' else -22)) & ~H & (t > 7) & (t < 46)
            coat = comps(fat(coat, 2, z), lambda m, sl: m.sum() >= 12 * z * z); body = nd.binary_dilation(coat, N8, iterations=z)
            def belt(m, sl):
                g = tuple(slice(max(0, q.start - 1), q.stop + 1) for q in sl); M = np.zeros_like(a); M[sl] = m; ring = nd.binary_dilation(M, N8)[g] & ~M[g]
                return m.sum() >= 4 * z * z and (ring & body[g]).sum() >= .45 * ring.sum()
            if t is not None: pt &= (t > 16 * z) & (t < 37 * z) & (side < 13 * z)
            if coat.any() and not b.startswith(FREE): pt &= np.abs(X - nd.center_of_mass(coat)[1]) < (9 if l == 'shade_' else 14) * z
            pt = comps(pt, belt)
    else:
        coat = comps(coat, lambda m, sl: m.sum() >= 4 * z * z); pt = fat(pt, 3, z)
        if t is not None and coat.any():
            mx = nd.center_of_mass(coat)[1]
            if l == 'xbow_': pt &= (t > 34 * z) & (side < 26 * z) | (X < mx + 2 * z) & (side < 26 * z) | comps(pt, lambda m, sl: t[sl][m].min() > 20 * z and (b.startswith(FREE) or sl[0].stop >= a.shape[0] - 12 * z) and side[sl][m].mean() < (13 if b.startswith(FREE) else 24) * z)   # 석궁 나무는 무기라 그대로
            else: pt &= X < cx + 26 * z
        pt = comps(pt, lambda m, sl: m.sum() >= 9 * z * z and not (l != 'xbow_' and t is not None and (sl[1].start > cx + 11 * z) and sl[0].stop - sl[0].start > 1.4 * (sl[1].stop - sl[1].start) and t[sl][m].mean() < 24 * z))   # 활 빼기
    L[pt] = 3; L[coat] = 2; L[H] = 1
    return L


def patch(L, c, key, fixes):
    for e in fixes.get(key, []):
        if e[0] == 'face': continue
        if len(e) == 5: p, x, y, w, h = e; e = [p, [[x, y], [x + w - 1, y], [x + w - 1, y + h - 1], [x, y + h - 1]]]
        if len(e) == 2:   # [부위, [[x, y], ...]] 다각형
            from PIL import ImageDraw
            g = Image.new('1', L.shape[::-1]); ImageDraw.Draw(g).polygon([tuple(q) for q in e[1]], fill=1); g = np.asarray(g) & (c[..., 3] > 100); p = e[0]
            h, s, v = hsv(c[..., :3]); sk = (h > 8) & (h < 40) & (s > .15) & (s < .6) & (v > .62)
            if isinstance(p, str): L[g & (~sk if p[-1] == '-' else (v > .5) & (s < .32) if p[-1] == 'w' else True)] = int(p[0])
            else: L[g & ((L > 0) | (p == 0))] = p
    return L


# 컷인은 그림이 커서 자리를 손으로 짚어요: (부위, 색, 다각형). 빈 바탕부터 차례로 칠해요. 'auto'는 자동 결과에서 그 부위를 가져와요
CUTP = {
    'aren': [(2, 'navy', [[85, 160], [115, 165], [175, 180], [182, 200], [235, 212], [215, 300], [78, 300], [100, 240], [85, 190]]), (3, 'red', [[0, 58], [85, 58], [125, 110], [150, 125], [212, 115], [228, 150], [180, 180], [112, 180], [100, 130], [0, 105]]),
             (1, 'brown', [[120, 22], [240, 22], [232, 112], [205, 112], [200, 90], [152, 90], [148, 140], [120, 118]])],
    'aren_wind': [(2, 'auto', None), (0, 'all', [[138, 300], [165, 252], [200, 262], [245, 258], [264, 300]]), (3, 'auto', None), (1, 'auto', None)],
    'aren_heavy': [(2, 'navy', [[8, 190], [58, 190], [75, 160], [170, 152], [215, 162], [176, 205], [170, 258], [215, 300], [40, 300], [62, 240], [30, 232]]), (3, 'red', [[0, 55], [100, 75], [105, 98], [125, 108], [165, 98], [170, 166], [98, 166], [92, 112], [0, 158]]),
                   (1, 'brown', [[98, 22], [184, 22], [184, 64], [168, 62], [160, 56], [132, 66], [124, 100], [98, 98]])],
    'mujin': [(2, 'white', [[8, 130], [100, 98], [130, 78], [172, 112], [207, 108], [217, 212], [195, 218], [228, 300], [55, 300], [92, 250], [86, 190], [40, 192], [8, 175]]), (0, 'all', [[146, 198], [158, 194], [202, 232], [200, 244], [188, 240]]),
              (3, 'purple', [[94, 218], [185, 228], [205, 245], [196, 252], [190, 300], [110, 300], [135, 252], [94, 252]]), (1, 'auto', None)],
    'mujin_shade': [(2, 'auto', None), (2, 'blue', [[60, 105], [170, 95], [230, 180], [228, 215], [150, 235], [185, 300], [60, 300], [75, 200], [0, 150], [30, 105]]), (0, 'all', [[164, 232], [200, 242], [240, 285], [240, 300], [215, 300]]), (0, 'all', [[30, 148], [46, 148], [92, 184], [80, 196]]), (0, 'all', [[112, 100], [160, 98], [160, 128], [120, 138], [100, 120]]),
                    (3, 'white', [[72, 231], [130, 233], [152, 240], [160, 252], [152, 300], [90, 300], [106, 268], [72, 252]]), (1, 'dark', [[50, 0], [180, 0], [180, 76], [164, 76], [160, 48], [122, 48], [112, 60], [116, 100], [58, 100]])],
    'mujin_frenzy': [(2, 'dark', [[0, 150], [45, 88], [100, 95], [172, 95], [206, 150], [218, 205], [182, 200], [216, 260], [226, 300], [14, 300], [40, 250], [30, 235], [68, 205], [60, 190], [40, 165], [0, 182]]),
                     (3, 'white', [[62, 210], [152, 208], [150, 226], [130, 232], [136, 278], [112, 278], [110, 242], [80, 278], [62, 272], [84, 236], [64, 226]]), (1, 'dark', [[88, 0], [198, 0], [198, 92], [180, 86], [165, 58], [128, 58], [108, 88], [88, 76]])],
    'serin': [(2, 'auto', None), (3, 'leather', [[118, 165], [236, 165], [252, 300], [106, 300], [126, 220]]), (3, 'leather', [[70, 128], [178, 122], [165, 168], [70, 168]]), (3, 'leather', [[284, 134], [342, 134], [342, 178], [284, 182]]), (1, 'auto', None)],
    'serin_bow': [(2, 'auto', None), (3, 'leather', [[16, 124], [92, 124], [86, 156], [16, 156]]), (3, 'leather', [[122, 131], [170, 129], [186, 148], [186, 172], [130, 166]]), (3, 'leather', [[60, 244], [132, 234], [148, 262], [148, 276], [60, 276]]), (3, 'leather', [[70, 158], [86, 158], [132, 224], [122, 238], [74, 190]]),
                  (1, 'auto', None), (1, 'gold', [[0, 34], [105, 34], [82, 118], [0, 126]]), (0, 'all', [[162, 55], [230, 55], [230, 148], [172, 148]]), (0, 'all', [[126, 127], [230, 127], [230, 136], [126, 136]])],
    'serin_xbow': [(2, 'auto', None), (2, 'green', [[60, 85], [150, 85], [165, 160], [100, 170], [60, 165]]), (2, 'green', [[40, 235], [175, 225], [185, 290], [40, 290]]), (3, 'leather', [[68, 164], [152, 164], [152, 184], [104, 182], [100, 208], [28, 180], [30, 164]]), (3, 'leather', [[24, 206], [104, 208], [150, 212], [152, 230], [85, 252], [24, 252]]), (3, 'leather', [[66, 84], [80, 84], [148, 172], [136, 182]]),
                   (1, 'auto', None), (1, 'gold', [[0, 0], [90, 0], [80, 90], [30, 138], [0, 132]])],
}


CUT_HAIR = {
    'mujin_frenzy': [['dark', [[143, 55], [167, 55], [163, 65], [155, 73], [148, 65]]], ['dark', [[115, 55], [131, 55], [127, 64], [117, 77], [112, 82], [115, 67]]], ['dark', [[167, 55], [180, 55], [190, 85], [177, 82], [172, 67]]]],
    'aren_wind': [[0, [[200, 57], [215, 59], [215, 68], [200, 66]]], [0, [[223, 60], [235, 57], [235, 66], [224, 67]]]],
    'aren_heavy': [[0, [[107, 70], [118, 70], [118, 91], [107, 91]]]],
    'mujin': [[0, [[161, 63], [179, 63], [179, 72], [161, 72]]], [0, [[187, 63], [196, 63], [196, 71], [187, 71]]]],
    'mujin_shade': [['dark', [[112, 47], [131, 47], [123, 62], [119, 77], [118, 102], [112, 102]]], ['dark', [[138, 47], [147, 47], [145, 59], [139, 70], [141, 57]]], ['dark', [[148, 47], [170, 47], [177, 80], [165, 107], [156, 103], [159, 70], [153, 55]]], [0, [[100, 55], [108, 55], [108, 74], [100, 74]]]],
    'serin_xbow': [['gold', [[140, 58], [157, 58], [155, 107], [143, 107]]], [0, [[106, 61], [122, 61], [122, 75], [106, 75]]], [0, [[126, 58], [139, 58], [139, 72], [126, 72]]], [0, [[76, 67], [85, 67], [85, 81], [76, 81]]], ['light', [[70, 23], [162, 23], [162, 60], [70, 60]]], ['light', [[83, 60], [95, 60], [95, 100], [83, 100]]]],
    'serin_bow': [['light', [[102, 88], [113, 80], [130, 73], [138, 73], [145, 95], [130, 93], [103, 97]]], ['light', [[70, 40], [105, 40], [103, 53], [90, 60], [70, 70]]]],
}


def cut_seg(c, name, auto):
    from PIL import ImageDraw
    a = c[..., 3] > 100; h, s, v = hsv(c[..., :3]); warm = (h < 45) | (h > 335); L = np.zeros(a.shape, np.uint8)
    skin = a & (h > 6) & (h < 40) & (s > .12) & (s < .66) & (v > .62); red = ((h > 335) | (h < 15)) & (s > .5) & (v > .2)
    P = {'all': a, 'navy': a & (v < .46) & ((h > 190) & (h < 320) | (s < .22)), 'red': a & red, 'brown': a & warm & (s > .2) & (v < .75) & ~skin, 'white': a & (v > .4) & (s < .3) & ~skin, 'purple': a & (h > 235) & (h < 325) & (s > .26) | a & (v < .2),
         'blue': a & (h > 200) & (h < 280) & (s > .18) & (v < .6) | a & (v < .14), 'dark': a & (v < .55) & ~(red & (v > .24)) & ~skin & ~(warm & (s > .42) & (v > .2)) | a & (h > 225) & (h < 290) & (s > .2), 'leather': a & (h < 40) & (s > .42) & (v < .66),
         'gold': a & (h > 18) & (h < 58) & (s > .35) & (v > .28), 'green': a & (h > 70) & (h < 175) & (s > .2)}
    for part, col, poly in CUTP[name]:
        g = np.ones_like(a)
        if poly: im = Image.new('1', a.shape[::-1]); ImageDraw.Draw(im).polygon([tuple(q) for q in poly], fill=1); g = np.asarray(im)
        q = (auto == part) if col == 'auto' else P[col] & g
        if part and col != 'auto': q = comps(nd.binary_closing(q, N8) & g & a, lambda m, sl: m.sum() >= 25)
        L[q] = part
    hole, n = nd.label(nd.binary_fill_holes(L == 1) & (L == 0) & a)   # 머리 속 밝은 빛 점
    for k in range(1, n + 1):
        if (hole == k).sum() <= 30: L[hole == k] = 1
    for col, poly in CUT_HAIR.get(name, []):   # 눈 · 귀는 빼고(0), 금발의 밝은 빛은 넣기('light'), 앞머리('dark' · 'gold')
        im = Image.new('1', a.shape[::-1]); ImageDraw.Draw(im).polygon([tuple(q) for q in poly], fill=1); g = np.asarray(im)
        if col: L[g & a & (L == 0) & {'light': (h > 37) & (h < 66) & (s > .15) & (v > .7), 'dark': v < .36, 'gold': (h < 66) & (s > .5)}[col]] = 1
        else: L[g & (L == 1)] = 0
    return L


def hint(fx, key): return next((e[1:] for e in fx.get(key, []) if e[0] == 'face'), None)


def build(D, only_cuts=False):
    fx = json.loads(FIX.read_text()) if FIX.exists() else {}; out = {}
    for ch in [] if only_cuts else LOOKS:
        im = np.asarray(Image.open(ROOT / f'img/{ch}.png').convert('RGBA')); M = np.zeros(im.shape[:2], np.uint8); TPL.clear()
        for l in LOOKS[ch]:
            for r in ('idle', 'walk', 'run', 'hit', 'jump', 'backstep'):
                for i, f in enumerate(D[ch][l + r]):
                    if (ch, r) == ('aren', 'jump') and i == 3: continue
                    x, y, w, h = f[:4]; seg(im[y:y + h, x:x + w], ch, l, 1, l + r, hint(fx, f'{ch}/{l}{r}/{i}'), True)
        for k in list(TPL): TPL[k] = nd.binary_dilation(TPL[k], N8, iterations=3 if k[1] == 'shade_' or k == ('mujin', '') else 1)
        for row, fr in D[ch].items():
            for i, f in enumerate(fr):
                x, y, w, h = f[:4]; c = im[y:y + h, x:x + w]; M[y:y + h, x:x + w] = patch(seg(c, ch, look_of(ch, row), 1, row, hint(fx, f'{ch}/{row}/{i}')), c, f'{ch}/{row}/{i}', fx)
        out[f'dye_{ch}'] = M
    for n in CUTS:
        c = np.asarray(Image.open(ROOT / f'img/cut_{n}.png').convert('RGBA')); ch, _, j = n.partition('_'); l = j + '_' if j else ''
        out[f'dye_cut_{n}'] = cut_seg(c, n, seg(c, ch, l, 5))
    return out


COL = np.array([[90, 90, 90], [60, 230, 90], [70, 130, 255], [255, 70, 200]])


def tint(c, m):
    g = 255 * (c[..., :3].mean(-1, keepdims=True) / 255) ** .6; o = np.where(m[..., None] > 0, COL[m] * (.35 + g / 255 * .8), g)
    return Image.fromarray(np.where(c[..., 3:] > 100, o, 28).clip(0, 255).astype(np.uint8))


def view(d):
    from PIL import ImageDraw
    d = pathlib.Path(d); d.mkdir(parents=True, exist_ok=True); D = sheets()
    for ch in LOOKS:
        im = np.asarray(Image.open(ROOT / f'img/{ch}.png').convert('RGBA')); M = np.asarray(Image.open(ROOT / f'img/dye_{ch}.png')) // 80
        for l in LOOKS[ch]:
            W = Image.new('RGB', (1560, 1500), (28, 28, 28)); g = ImageDraw.Draw(W); x = y = n = rh = 0
            def flush():
                nonlocal n, x, y, rh, W, g
                W.crop((0, 0, 1560, y + rh)).save(d / f'{ch}_{l or "base_"}{n}.png'); n += 1; W = Image.new('RGB', (1560, 1500), (28, 28, 28)); g = ImageDraw.Draw(W); x = y = rh = 0
            for row, fr in D[ch].items():
                if look_of(ch, row) != l: continue
                for i, f in enumerate(fr):
                    X, Y, w, h = f[:4]; p = tint(im[Y:Y + h, X:X + w], M[Y:Y + h, X:X + w]).resize((w * 2, h * 2), 0)
                    if x + p.width > 1560: x = 0; y += rh; rh = 0
                    if y + p.height + 12 > 1500: flush()
                    W.paste(p, (x, y + 11)); g.text((x + 1, y), f'{row[len(l):]}{i}', fill=(255, 230, 120)); x += max(p.width, 44) + 4; rh = max(rh, p.height + 13)
            flush()
    W = Image.new('RGB', (1500, 930), (28, 28, 28))
    for k, n in enumerate(CUTS):
        c = np.asarray(Image.open(ROOT / f'img/cut_{n}.png').convert('RGBA')); W.paste(tint(c, np.asarray(Image.open(ROOT / f'img/dye_cut_{n}.png')) // 80), (k % 3 * 500, k // 3 * 310))
    W.save(d / 'cuts.png')


def check():
    D = sheets(); bad = []
    for ch in LOOKS:
        M = Image.open(ROOT / f'img/dye_{ch}.png'); a = np.asarray(M)
        if M.size != Image.open(ROOT / f'img/{ch}.png').size: bad.append(f'{ch} 크기')
        if set(np.unique(a)) - {0, 80, 160, 240}: bad.append(f'{ch} 값')
        for l in LOOKS[ch]:
            N = [[], [], []]
            for row, fr in D[ch].items():
                if look_of(ch, row) != l: continue
                for i, f in enumerate(fr):
                    x, y, w, h = f[:4]; q = a[y:y + h, x:x + w]
                    for k in range(3): N[k].append(((q == 80 * k + 80).sum(), f'{row}/{i}'))
            for k, nm in enumerate(['머리', '겉옷', '포인트']):
                e = [t for n, t in N[k] if n < 8]; m = int(np.median([n for n, _ in N[k]])); far = [f'{t}:{n}' for n, t in N[k] if n >= 8 and (n > m * 2 or n < m * .4)]
                print(ch, l or '기본', nm, '칸', len(N[k]), '가운데', m, '빈 칸', len(e), e[:12], '튀는 칸', len(far), far[:14])
    for n in CUTS:
        if Image.open(ROOT / f'img/dye_cut_{n}.png').size != Image.open(ROOT / f'img/cut_{n}.png').size: bad.append('컷인 ' + n)
    print('틀림' if bad else 'OK', bad); return not bad


if __name__ == '__main__':
    if '--check' in sys.argv: sys.exit(not check())
    if '--sheet' in sys.argv: view(sys.argv[sys.argv.index('--sheet') + 1]); sys.exit()
    for n, m in build(sheets(), '--cuts' in sys.argv).items(): Image.fromarray((m * 80).astype(np.uint8)).save(ROOT / f'img/{n}.png', optimize=True)
    check()
