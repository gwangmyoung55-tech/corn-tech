# 전직 새 모습 줄: <갈래>_<줄>을 아틀라스 끝에 붙여요 (다시 돌리면 같은 줄을 지우고 다시 붙임)
# 쓰는 법: python3 tools/art/build_jl.py <저장소> <캐릭터> <확인 폴더> <그림:줄[:칸수[:배율]]> ...
#   예: python3 tools/art/build_jl.py . mujin /tmp/out /tmp/in/08.png:shade_idle /tmp/in/05.png:shade_run
# 크기: 옛 모습의 같은 줄(예: run)과 칸 높이 중앙값이 같아지게 줄여요
import numpy as np, json, re, sys, os
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from segment import load, keymask, autobands, split
from build103 import resize, anchor_x, despill
GAME, CID, OUT, items = sys.argv[1], sys.argv[2], sys.argv[3], [a.split(':') for a in sys.argv[4:]]   # 그림:줄[:칸수]
src = open(GAME + '/js/sheets.js').read()
m = re.search(r'const SHEETS = (\{.*?\});\n', src, re.S); sheets = json.loads(m.group(1)); S = sheets[CID]
S0 = dict(S)   # 지우기 전 (wind_A처럼 같은 줄을 새 모습으로 바꿀 때 옛 칸 크기를 여기서 봐요)
for it in items: S.pop(it[1], None)
keepH = max(c[1] + c[3] for r in S.values() for c in r)
old = Image.open(GAME + f'/img/{CID}.png').convert('RGBA'); AW = old.width; pad = 2
old = old.crop((0, 0, AW, keepH + pad))
X, Y, rowh = pad, old.height + pad, 0; places = []
os.makedirs(OUT, exist_ok=True); L = Image.new('RGB', (12 * 130, 130 * len(items)), (52, 58, 66)); Ld = ImageDraw.Draw(L)
for ri, (path, row, *nn) in enumerate(items):
    base_row = row.split('_', 1)[1]
    olds = S0[base_row] if base_row in S0 else S0[row]
    a = load(path); fg = keymask(a); bands = autobands(fg)
    y0 = min(b[0] for b in bands); y1 = max(b[1] for b in bands)
    # 칸 수 = 세로 빈 틈으로 나뉜 덩어리 수 (작은 조각은 붙여요)
    occ = fg[y0:y1].any(0); xs = np.nonzero(occ)[0]; runs = []; i = xs.min()
    while i <= xs.max():
        if not occ[i]:
            j = i
            while j <= xs.max() and not occ[j]: j += 1
            runs.append(j - i); i = j
        else: i += 1
    n = int(nn[0]) if nn else 1 + sum(1 for w in runs if w >= 12)
    fr = split(a, fg, [n], [(y0, y1)], comp=True)
    k = float(nn[1]) if len(nn) > 1 else np.median([c[3] for c in olds]) / np.median([q['mask'].shape[0] for q in fr])   # 그림:줄:칸수:배율 (누운 동작처럼 높이로 못 맞출 때)
    base = max(q['y'] + q['mask'].shape[0] for q in fr)
    lst = [dict(img=resize(despill(q['rgb']), q['mask'], k), ax=int(round(anchor_x(q['mask']) * k)), ay=int(round((base - q['y']) * k))) for q in fr]
    S[row] = []
    if X > pad: X = pad; Y += rowh + pad; rowh = 0
    for q in lst:
        h, w = q['img'].shape[:2]
        if X + w + pad > AW: X = pad; Y += rowh + pad; rowh = 0
        places.append((X, Y, q['img'])); S[row].append([X, Y, w, h, q['ax'], q['ay']]); X += w + pad; rowh = max(rowh, h)
    for fi, q in enumerate(lst):
        im = Image.fromarray(q['img']); L.paste(im, (fi * 130 + 65 - q['ax'], 115 + ri * 130 - q['ay']), im)
    Ld.text((2, ri * 130 + 2), f'{row} ({len(lst)}/{len(olds)})', fill=(255, 255, 0)); Ld.line([(0, 115 + ri * 130), (1560, 115 + ri * 130)], fill=(90, 100, 110))
    print(row, len(lst), 'old', len(olds), 'scale', round(k, 3))
atl = Image.new('RGBA', (AW, Y + rowh + pad)); atl.paste(old, (0, 0))
for x, y, im in places: atl.paste(Image.fromarray(im), (x, y))
atl.save(GAME + f'/img/{CID}.png', optimize=True); L.save(os.path.join(OUT, f'{CID}_jl_lineup.png'))
src = src[:m.start(1)] + json.dumps(sheets, separators=(',', ':')) + src[m.end(1):]
open(GAME + '/js/sheets.js', 'w').write(src)
