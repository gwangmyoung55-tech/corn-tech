# 10-3 새 스킬 동작 줄: 지금 아틀라스 끝에 n_<id> 줄을 붙인다 (다시 돌리면 예전 n_ 줄을 지우고 다시 붙임)
# 쓰는 법: python3 tools/art/build103.py <번호 붙인 그림 폴더(00.png..)> <저장소> <lineup 출력 폴더>
import numpy as np, json, re, sys, os
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from segment import load, keymask, autobands, split

def resize(rgb, mask, k):
    al = mask.astype(float); pm = np.dstack([rgb / 255 * al[..., None], al])
    h, w = mask.shape; nw, nh = max(1, round(w * k)), max(1, round(h * k))
    ch = [np.asarray(Image.fromarray(pm[..., i].astype(np.float32), 'F').resize((nw, nh), Image.BOX)) for i in range(4)]
    A = ch[3]; m = A > 0.45; out = np.zeros((nh, nw, 4), np.uint8)
    for i in range(3): out[..., i] = np.clip(ch[i] / np.maximum(A, 1e-4) * 255, 0, 255)
    out[..., 3] = m * 255; out[~m] = 0; return out
def anchor_x(m):
    h = m.shape[0]; band = m[int(h * .3):int(h * .75)]; xs = np.nonzero(band)[1]
    if len(xs) < 10: xs = np.nonzero(m)[1]
    return float(np.median(xs))
def despill(rgb):
    rgb = rgb.astype(int); r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    pink = (r > g + 35) & (b > g + 35) & (np.abs(r - b) < 90); v = np.minimum(np.minimum(r, b), g + 30) * .55
    for c in range(3): rgb[..., c] = np.where(pink, v, rgb[..., c])
    return rgb.astype(np.uint8)

def main(G, GAME, OUT):
    # (캐릭터, 줄): (그림 번호, 칸 수, 키 기준 줄)
    ROWS = {
     ('aren', 'n_dive'): (0, 8, 'idle'), ('aren', 'n_thrust'): (1, 7, 'idle'), ('aren', 'n_swords'): (4, 7, 'idle'),
     ('aren', 'n_ward'): (5, 9, 'idle'), ('aren', 'n_guard'): (6, 9, 'idle'), ('aren', 'n_lance'): (7, 8, 'idle'),
     ('mujin', 'n_star'): (2, 5, 'idle'), ('mujin', 'n_trip'): (3, 6, 'idle'), ('mujin', 'n_clone'): (8, 6, 'idle'),
     ('mujin', 'n_gale'): (9, 8, 'idle'), ('mujin', 'n_smoke'): (10, 5, 'idle'), ('mujin', 'n_btrap'): (11, 5, 'idle'),
     ('serin', 'n_hawk'): (12, 7, 'idle'), ('serin', 'n_pierce'): (13, 5, 'idle'), ('serin', 'n_rope'): (14, 5, 'idle'),
     ('serin', 'n_bomb'): (15, 8, 'idle'), ('serin', 'n_whirl'): (26, 5, 'idle'), ('serin', 'n_venom'): (27, 7, 'idle'),
     ('serin', 'xbow_n_venom'): (24, 7, 'xbow_idle'), ('serin', 'xbow_n_whirl'): (25, 5, 'xbow_idle'),
    }
    isnew = lambda r: r.startswith('n_') or r.startswith('xbow_n_')
    src = open(GAME + '/js/sheets.js').read()
    m = re.search(r'const SHEETS = (\{.*?\});\n', src, re.S); sheets = json.loads(m.group(1))
    os.makedirs(OUT, exist_ok=True)
    for name in ('aren', 'mujin', 'serin'):
        for r in [r for r in sheets[name] if isnew(r)]: del sheets[name][r]
        keepH = max(c[1] + c[3] for r in sheets[name].values() for c in r)
        old = Image.open(GAME + f'/img/{name}.png').convert('RGBA'); AW = old.width; pad = 2
        old = old.crop((0, 0, AW, keepH + pad))
        mine = [(row, v) for (c, row), v in ROWS.items() if c == name]
        X, Y, rowh = pad, old.height + pad, 0; places = []
        L = Image.new('RGB', (10 * 130, 130 * len(mine)), (52, 58, 66)); Ld = ImageDraw.Draw(L)
        for ri, (row, (num, n, like)) in enumerate(mine):
            a = load(os.path.join(G, f'{num:02d}.png')); fg = keymask(a); bands = autobands(fg)
            bands = [max(bands, key=lambda b: fg[b[0]:b[1]].sum())]
            fr = split(a, fg, [n], bands, comp=True)
            idle_h = np.median([c[3] for c in sheets[name][like]])
            ends = [fr[0], fr[-1]]
            k = idle_h / max(q['mask'].shape[0] for q in ends)              # 처음 · 마지막 칸 = 선 자세
            base = max(q['y'] + q['mask'].shape[0] for q in ends)            # 바닥선
            lst = [dict(img=resize(despill(q['rgb']), q['mask'], k), ax=int(round(anchor_x(q['mask']) * k)), ay=int(round((base - q['y']) * k))) for q in fr]
            sheets[name][row] = []
            if X > pad: X = pad; Y += rowh + pad; rowh = 0
            for q in lst:
                h, w = q['img'].shape[:2]
                if X + w + pad > AW: X = pad; Y += rowh + pad; rowh = 0
                places.append((X, Y, q['img'])); sheets[name][row].append([X, Y, w, h, q['ax'], q['ay']]); X += w + pad; rowh = max(rowh, h)
            for fi, q in enumerate(lst):
                im = Image.fromarray(q['img']); L.paste(im, (fi * 130 + 65 - q['ax'], 115 + ri * 130 - q['ay']), im)
            Ld.text((2, ri * 130 + 2), row, fill=(255, 255, 0)); Ld.line([(0, 115 + ri * 130), (1300, 115 + ri * 130)], fill=(90, 100, 110))
            print(name, row, len(lst), 'scale', round(k, 3))
        atl = Image.new('RGBA', (AW, Y + rowh + pad)); atl.paste(old, (0, 0))
        for x, y, im in places: atl.paste(Image.fromarray(im), (x, y))
        atl.save(GAME + f'/img/{name}.png', optimize=True)
        L.save(os.path.join(OUT, f'{name}_lineup.png'))
    src = src[:m.start(1)] + json.dumps(sheets, separators=(',', ':')) + src[m.end(1):]
    open(GAME + '/js/sheets.js', 'w').write(src)

if __name__ == '__main__': main(*sys.argv[1:4])
