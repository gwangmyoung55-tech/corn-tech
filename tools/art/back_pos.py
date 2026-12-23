# 등 위치 표: python3 tools/art/back_pos.py [--check] [--sheet <폴더>]
# 염색 부위 그림(img/dye_<캐릭터>.png)의 머리 · 옷 자리로 칸마다 등(어깨 뒤) 자리를 재서 js/back_data.js를 만들어요.
# 캐릭터 그림을 바꾸면 dye_mask.py 다음에 다시 돌려요. 손본 자리는 back_fix.json {"캐릭터/줄/칸": [dx, dy]} (발 기준 도트)
import sys, os, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import dye_mask as m
from PIL import Image, ImageDraw
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
P = lambda *a: os.path.join(ROOT, *a)
FIX = json.load(open(P('tools/art/back_fix.json')))
IDLE = {'aren': ['idle', 'wind_idle', 'heavy_idle'], 'mujin': ['idle', 'shade_idle', 'frenzy_idle'], 'serin': ['idle', 'bow_idle', 'xbow_idle']}

def spot(M, c):
    x, y, w, h, ax, ay = c[:6]; q = M[y:y+h, x:x+w]
    hy, hx = np.nonzero(q == 1); by, bx = np.nonzero(q == 2)
    if len(hx) < 12: return None
    H = np.array([np.median(hx) - ax, np.median(hy) - ay])
    d = np.array([0., 1.])
    if len(bx) > 20:
        v = np.array([np.median(bx) - ax, np.median(by) - ay]) - H; n = np.hypot(*v)
        if n > 5: d = v / n
    # 머리에서 몸 쪽으로 15도트, 거기서 등 쪽(몸 방향의 왼쪽)으로 5도트
    p = H + d * 15 + np.array([-d[1], d[0]]) * 5
    return [int(round(p[0])), int(round(p[1]))]

def main():
    D = m.sheets(); out = {}; top = {}; jump = []; n = 0; marks = []
    for ch in ('aren', 'mujin', 'serin'):
        M = np.rint(np.asarray(Image.open(P(f'img/dye_{ch}.png')).convert('L')) / 80).astype(int); o = {}
        for r, cs in D[ch].items():
            prev = None
            for i, c in enumerate(cs):
                p = FIX.get(f'{ch}/{r}/{i}') or spot(M, c)
                if p is None: sys.exit(f'머리를 못 찾음 {ch}/{r}/{i} — back_fix.json에 적어요')
                o[f'{c[0]}_{c[1]}'] = p; n += 1
                if prev and np.hypot(p[0]-prev[0], p[1]-prev[1]) > 16: jump.append(f'{ch}/{r}/{i}')
                prev = p; marks.append((ch, r, i, c, p))
        out[ch] = o
        for r in IDLE[ch]:
            c = D[ch][r][0]; q = M[c[1]:c[1]+c[3], c[0]:c[0]+c[2]]; ys = np.nonzero(q == 1)[0]
            top[ch + '/' + r.replace('idle', '').rstrip('_')] = int(np.percentile(ys, 3)) - c[5]
    txt = '// tools/art/back_pos.py가 만들어요 — 손으로 고치지 말 것. 칸(아틀라스 x_y)마다 등 자리 [dx, dy] · 대기 때 머리 꼭대기 (발 기준 도트)\nconst BACK_POS = ' + json.dumps(out, separators=(',', ':')) + ';\nconst BACK_TOP = ' + json.dumps(top, separators=(',', ':')) + ';\n'
    f = P('js/back_data.js')
    if '--check' in sys.argv: print('칸', n, '같음' if os.path.exists(f) and open(f).read() == txt else '다름 — 다시 돌려요'); return
    open(f, 'w').write(txt); print('칸', n, '크게 움직이는 칸', len(jump), top)
    if '--sheet' in sys.argv:
        dst = sys.argv[sys.argv.index('--sheet') + 1]; os.makedirs(dst, exist_ok=True); J = set(jump)
        for ch in out:
            im = Image.open(P(f'img/{ch}.png')).convert('RGBA'); C = [q for q in marks if q[0] == ch]
            rows = {}
            for q in C: rows.setdefault(q[1], []).append(q)
            page = 0; W = Image.new('RGB', (1500, 1400), (74, 90, 96)); d = ImageDraw.Draw(W); x = y = 4; lh = 0
            for r, L in rows.items():
                pick = sorted({0, len(L)//2, len(L)-1} | {k for k, q in enumerate(L) if f'{ch}/{r}/{k}' in J})
                for k in pick:
                    _, _, i, c, p = L[k]
                    if x + c[2] + 6 > 1500: x = 4; y += lh + 14; lh = 0
                    if y + c[3] + 14 > 1400: W.save(f'{dst}/{ch}_{page}.png'); page += 1; W = Image.new('RGB', (1500, 1400), (74, 90, 96)); d = ImageDraw.Draw(W); x = y = 4; lh = 0
                    t = im.crop((c[0], c[1], c[0]+c[2], c[1]+c[3])); W.paste(t, (x, y), t); X, Y = x + c[4] + p[0], y + c[5] + p[1]
                    d.ellipse((X-3, Y-3, X+3, Y+3), outline=(255, 60, 200), width=2); d.text((x, y + c[3]), f'{r}/{i}', fill=(255, 255, 160)); x += max(c[2], 6 * len(f'{r}/{i}')) + 6; lh = max(lh, c[3])
            W.save(f'{dst}/{ch}_{page}.png')
main()
