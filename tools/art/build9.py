# 전직 스킬 동작 줄: herobak9/의 원래 아틀라스 아래에 붙인다. 줄 이름 = 갈래_키 (예: wind_A)
import numpy as np, json, re, sys, os
from PIL import Image
sys.path.insert(0, '/tmp/claude-0/s/181791531106/scratchpad/tools')
from segment import load, keymask, autobands, split
from build import resize, anchor_x
from hbuild import despill
S = '/tmp/claude-0/s/181791531106/scratchpad/'; GAME = '/home/user/dungeon-breaker/'; G = S + 'gem10/'
# (캐릭터, 줄): (파일, 칸 수)
ROWS = {
 ('aren', 'wind_A'): ('aren_wind_A', 7), ('aren', 'wind_S'): ('aren_wind_S', 8), ('aren', 'wind_D'): ('aren_wind_D', 7),
 ('aren', 'heavy_A'): ('aren_heavy_A', 8), ('aren', 'heavy_S'): ('aren_heavy_S', 6), ('aren', 'heavy_D'): ('aren_heavy_D', 8), ('aren', 'heavy_F'): ('aren_heavy_F', 8),
 ('mujin', 'shade_A'): ('mujin_shade_A', 7), ('mujin', 'shade_S'): ('mujin_shade_S', 6), ('mujin', 'shade_D'): ('mujin_shade_D', 8),
 ('mujin', 'frenzy_A'): ('mujin_frenzy_A', 6), ('mujin', 'frenzy_S'): ('mujin_frenzy_S', 6), ('mujin', 'frenzy_D'): ('mujin_frenzy_D', 9),
 ('serin', 'bow_A'): ('serin_bow_A', 6), ('serin', 'bow_S'): ('serin_bow_S', 7), ('serin', 'bow_D'): ('serin_bow_D', 8), ('serin', 'bow_F'): ('serin_bow_F', 7),
 ('serin', 'xbow_S'): ('serin_xbow_S', 8), ('serin', 'xbow_D'): ('serin_xbow_D', 6), ('serin', 'xbow_F'): ('serin_xbow_F', 6),
}
# 석궁사 기본 동작: 같은 이름의 기본 줄 높이에 맞춘다 (like), 바닥선 = 가장 낮은 발끝
for r, n in [('idle', 6), ('walk', 8), ('run', 8), ('jump', 6), ('backstep', 6), ('atk1', 4), ('hit', 2), ('down', 5), ('getup', 4), ('victory', 4), ('jumpatk', 4), ('grab', 7)]:
    ROWS[('serin', 'xbow_' + r)] = ('serin_xbow_' + r, n, r)
ROWS[('serin', 'xbow_dashatk')] = ('serin_xbow_dashatk', 6)
ROWS[('aren', 'wind_F')] = ('aren_wind_F', 6)
ROWS[('serin', 'xbow_A')] = ('serin_xbow_A', 6)
ROWS[('serin', 'xbow_as')] = ('serin_xbow_as', 8, 0.208)   # 공중 자세라 선 키로 못 맞춤: 같은 크기로 뽑힌 A 줄 배율
src = open(GAME + 'js/sheets.js').read()
m = re.search(r'const SHEETS = (\{.*?\});\n', src, re.S); sheets = json.loads(m.group(1))
for name in ('aren', 'mujin', 'serin'):
    for r in [r for r in sheets[name] if '_' in r]: del sheets[name][r]
    mine = [(row, v[0], v[1], v[2] if len(v) > 2 else None) for (c, row), v in ROWS.items() if c == name]
    old = Image.open(S + f'herobak9/{name}.png').convert('RGBA'); AW = old.width; pad = 2
    if not mine: old.save(GAME + f'img/{name}.png', optimize=True); continue
    idle_h = int(np.median([c[3] for c in sheets[name]['idle']]))
    X, Y, rowh = pad, old.height + pad, 0; places = []
    L = Image.new('RGB', (10 * 130, 130 * len(mine)), (52, 58, 66)); Ld = __import__('PIL.ImageDraw', fromlist=['x']).Draw(L)
    for ri, (row, f, n, like) in enumerate(mine):
        a = load(G + f + '.png'); fg = keymask(a); bands = autobands(fg)
        bands = [bands[0]] if like == 'walk' else [max(bands, key=lambda b: fg[b[0]:b[1]].sum())]
        fr = split(a, fg, [n], bands, comp=True)
        if isinstance(like, float): k = like; like = 'x'
        elif like: k = np.median([c[3] for c in sheets[name][like]]) / np.median([q['mask'].shape[0] for q in fr])
        else: k = idle_h / fr[-1]['mask'].shape[0]            # 마지막 칸 = 선 자세
        base = np.median([f['y'] + f['mask'].shape[0] for f in fr if True])
        base = max(f['y'] + f['mask'].shape[0] for f in (fr if like else fr[-1:]))   # 바닥선
        lst = [dict(img=resize(despill(f['rgb']), f['mask'], k), ax=int(round(anchor_x(f['mask']) * k)), ay=int(round((base - f['y']) * k))) for f in fr]
        sheets[name][row] = []
        if X > pad: X = pad; Y += rowh + pad; rowh = 0
        for f in lst:
            h, w = f['img'].shape[:2]
            if X + w + pad > AW: X = pad; Y += rowh + pad; rowh = 0
            places.append((X, Y, f['img'])); sheets[name][row].append([X, Y, w, h, f['ax'], f['ay']]); X += w + pad; rowh = max(rowh, h)
        for fi, f in enumerate(lst):
            im = Image.fromarray(f['img']); L.paste(im, (fi * 130 + 65 - f['ax'], 115 + ri * 130 - f['ay']), im)
        Ld.text((2, ri * 130 + 2), row, fill=(255, 255, 0)); Ld.line([(0, 115 + ri * 130), (1300, 115 + ri * 130)], fill=(90, 100, 110))
        print(name, row, len(lst), 'scale', round(k, 3))
    atl = Image.new('RGBA', (AW, Y + rowh + pad)); atl.paste(old, (0, 0))
    for x, y, im in places: atl.paste(Image.fromarray(im), (x, y))
    atl.save(GAME + f'img/{name}.png', optimize=True)
    L.resize((L.width * 2, L.height * 2), Image.NEAREST).save(G + f'{name}_lineup.png')
src = src[:m.start(1)] + json.dumps(sheets, separators=(',', ':')) + src[m.end(1):]
open(GAME + 'js/sheets.js', 'w').write(src)
