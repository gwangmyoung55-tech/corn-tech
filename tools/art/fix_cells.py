# 잘못 잘린 칸 고치기: 옆 칸으로 넘어간 칼 조각을 제 칸에 되돌리고, 한 칸에 둘이 든 그림을 나눠요
# 쓰는 법: python3 tools/art/fix_cells.py <저장소> [확인 그림 폴더]
# 고친 줄은 아틀라스 맨 아래에 새로 붙이고 sheets.js 좌표만 바꿔요. 두 번 돌리면 안 돼요 (FIXED 표시로 막아요)
import sys, os, re, json
from PIL import Image, ImageDraw
REPO = sys.argv[1]; CHK = sys.argv[2] if len(sys.argv) > 2 else ''
SJ = os.path.join(REPO, 'js/sheets.js'); src = open(SJ, encoding='utf-8').read()
m = re.search(r'const SHEETS = (\{.*?\});\n', src, re.S); S = json.loads(m.group(1))
MARK = '// FIXED: tools/art/fix_cells.py'
if MARK in src: sys.exit('이미 고친 시트예요')

class Cell:   # px: {(x, y): rgba}, 원점 = 발밑 기준점
    def __init__(s, im, c):
        x, y, w, h, ax, ay = c; s.w = w; s.ax = ax; s.ay = ay; s.px = {}
        for j in range(h):
            for i in range(w):
                p = im.getpixel((x + i, y + j))
                if p[3] > 0: s.px[i - ax, j - ay] = p
    L = property(lambda s: -s.ax)
    R = property(lambda s: s.w - s.ax)
def steel(p):   # 칼 빛깔 (은색) 또는 붉은 칼
    r, g, b, _ = p; return (max(r, g, b) - min(r, g, b) < 62 and r + g + b > 285)
def red(p): r, g, b, _ = p; return steel(p) or (r > 105 and r > g * 1.7)
def dist(px, py, a, b):
    (x0, y0), (x1, y1) = a, b; dx, dy = x1 - x0, y1 - y0; t = max(0, min(1, ((px - x0) * dx + (py - y0) * dy) / (dx * dx + dy * dy or 1)))
    return ((px - x0 - t * dx) ** 2 + (py - y0 - t * dy) ** 2) ** .5
def take(c, rects=(), line=(), t=2, col=steel, fill=True):
    """칸 안 좌표(왼쪽 위 0,0)로 고른 조각을 떼어 돌려주고, 몸에 겹친 자리는 위아래 색으로 메워요"""
    cut, got = set(), {}
    for (x, y), p in c.px.items():
        i, j = x + c.ax, y + c.ay
        if any(a <= i <= b and u <= j <= v for a, u, b, v in rects): cut.add((x, y)); got[x, y] = p
        elif line and min(dist(i, j, line[k], line[k + 1]) for k in range(len(line) - 1)) <= t:
            cut.add((x, y))
            if col(p): got[x, y] = p
    old = dict(c.px)
    for q in cut: del c.px[q]
    if fill: heal(c, cut)
    c.cut = getattr(c, 'cut', set()) | cut
    if fill:
        for x, y in [q for q in cut if q not in c.px and q not in c.air]:
            up = next((d for d in range(1, 9) if (x, y - d) in old and (x, y - d) not in cut), 0)
            dn = next((d for d in range(1, 9) if (x, y + d) in old and (x, y + d) not in cut), 0)
            if up and dn: c.px[x, y] = old[x, y - up] if up <= dn else old[x, y + dn]
    return got
DON = []   # 지금 고치는 캐릭터 · 갈래의 다른 칸들
def heal(c, cut):   # 잘라낸 자리를 12칸씩 나눠, 둘레가 가장 비슷한 다른 칸의 같은 자리로 메워요
    c.air = getattr(c, 'air', set()); parts = {}
    for q in cut: parts.setdefault(q[0] // 12, []).append(q)
    for P in parts.values():
        x0, x1, y0, y1 = min(q[0] for q in P) - 4, max(q[0] for q in P) + 4, min(q[1] for q in P) - 5, max(q[1] for q in P) + 5
        ring = [(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1) if (x, y) not in cut]
        if not any(q in c.px for q in ring): c.air |= set(P); continue
        best = None
        for d in DON:
            if d is c: continue
            for ox in range(-12, 13):
                for oy in range(-10, 11):
                    e = 0
                    for x, y in ring:
                        a, b = c.px.get((x, y)), d.get((x + ox, y + oy))
                        if a and b: e += min(150, abs(a[0] - b[0]) + abs(a[1] - b[1]) + abs(a[2] - b[2]))
                        elif a or b: e += 150
                        if best and e >= best[0]: break
                    if not best or e < best[0]: best = (e, d, ox, oy)
        e, d, ox, oy = best
        for x, y in P:
            b = d.get((x + ox, y + oy))
            if b: c.px[x, y] = b
            else: c.air.add((x, y))
def specks(c, n=9):   # 잘라낸 자리 곁에 남은 작은 점 지우기
    left = set(c.px)
    while left:
        q = [left.pop()]; P = [q[0]]
        while q:
            x, y = q.pop()
            for i in (-1, 0, 1):
                for j in (-1, 0, 1):
                    k = (x + i, y + j)
                    if k in left: left.remove(k); q.append(k); P.append(k)
        if len(P) <= n and any((x + i, y + j) in c.cut for x, y in P for i in range(-3, 4) for j in range(-3, 4)):
            for k in P: del c.px[k]
def edge(c, side='L', n=14):   # 몸과 떨어져 가장자리에 붙은 조각
    left, best = set(c.px), []
    while left:
        q = [left.pop()]; P = [q[0]]
        while q:
            x, y = q.pop()
            for i in range(-2, 3):
                for j in range(-2, 3):
                    k = (x + i, y + j)
                    if k in left: left.remove(k); q.append(k); P.append(k)
        best.append(P)
    best.sort(key=len); out = {}
    for P in best[:-1]:
        if len(P) >= n and (min(x for x, _ in P) <= c.L + 1 if side == 'L' else True):
            for k in P: out[k] = c.px.pop(k)
    return out
def put(dst, got, dx, dy=0):
    for (x, y), p in got.items(): dst.px.setdefault((x + dx, y + dy), p)

ims = {c: Image.open(os.path.join(REPO, f'img/{c}.png')).convert('RGBA') for c in S}
new = {}
def donors(cid, r, i):   # 같은 옷을 입은 줄에서, 고칠 칸이 아닌 칸만
    j = r.split('_')[0] if r.split('_')[0] in ('wind', 'shade', 'frenzy') else ''
    rows = [q for q in S[cid] if q.startswith(j + '_')] if j else [q for q in ('idle', 'walk', 'atk1', 'atk2', 'n_thrust', 'victory', 'n_guard', 'n_swords') if q in S[cid]]
    if (cid, r) in (('mujin', 'frenzy_D'),): rows = ['frenzy_D', 'frenzy_A', 'frenzy_S']
    DON[:] = [Cell(ims[cid], S[cid][q][k]).px for q in rows for k in range(len(S[cid][q])) if (cid, q, k) not in BAD and q not in ('wind_n_thrust', 'wind_awk')]
BAD = {('aren', 'n_thrust', k) for k in (3, 4, 6)} | {('aren', 'wind_A', k) for k in (3, 4, 5)} | {('aren', 'wind_atk3', k) for k in (3, 4, 5)} | {('aren', 'wind_F', k) for k in (3, 4)} | {
    ('aren', 'wind_S', 2), ('aren', 'wind_n_guard', 7), ('aren', 'wind_n_lance', 6), ('aren', 'wind_grab', 4), ('aren', 'wind_n_ward', 6), ('mujin', 'shade_atk2', 3),
    ('mujin', 'shade_as', 5), ('mujin', 'frenzy_s4', 4), ('mujin', 'frenzy_s4', 7), ('mujin', 'frenzy_D', 1), ('mujin', 'frenzy_D', 5), ('mujin', 'frenzy_D', 6), ('mujin', 'frenzy_D', 7)}
def row(cid, r):
    new.setdefault((cid, r), [Cell(ims[cid], c) for c in S[cid][r]]); return new[cid, r]
def back(cid, r, i, dx=0, **k):   # i칸의 조각 → i-1칸 오른쪽 끝에 이어 붙이기
    R = row(cid, r); b, a = R[i], R[i - 1]; donors(cid, r, i)
    put(a, edge(b) if not k else take(b, **k), a.R - b.L + dx)
def fwd(cid, r, i, dx=0, dy=0, **k):    # i칸의 조각 → i+1칸 왼쪽 끝에
    R = row(cid, r); a, b = R[i], R[i + 1]; donors(cid, r, i)
    put(b, take(a, **k), b.L - a.R + dx, dy)

# 떨어져 있는 칼 조각
back('aren', 'atk3', 4); back('mujin', 'atk1', 3); back('mujin', 's2', 4); back('mujin', 's3', 5); back('mujin', 's3', 6)
a, b = row('mujin', 'atk1')[2], row('mujin', 's2')[4]   # s2 4칸은 칼끝이 원본에도 없어서, 같은 자세인 atk1 2칸의 칼로 이어요
tip = {q: p for q, p in a.px.items() if q[0] + a.ax >= 40 and q[1] + a.ay <= 27}
o = min(((sum(1 if (q[0] + i, q[1] + j) not in b.px else (sum(abs(u - v) for u, v in zip(p, b.px[q[0] + i, q[1] + j])) > 90) for q, p in tip.items() if q[0] + a.ax <= 56), i, j) for i in range(-3, 8) for j in range(-4, 6)))
print('s2 칼 맞춤', o)
for q in [q for q in b.px if q[0] + b.ax >= 62 and q[1] + b.ay <= 20 and steel(b.px[q])]: del b.px[q]
for q, p in tip.items():
    if q[0] + a.ax >= 54: b.px.setdefault((q[0] + o[1], q[1] + o[2]), p)
# 몸에 겹친 칼 조각
back('aren', 'n_thrust', 3, rects=[(0, 15, 4, 26)], line=[(4, 21), (35, 21)], t=2.6)
back('aren', 'n_thrust', 4, rects=[(0, 37, 9, 42)], line=[(9, 39.5), (15, 39.5)], t=2.4)
back('aren', 'n_thrust', 6, rects=[(0, 20, 4, 32)], line=[(4, 26.5), (36, 26.5)], t=2.6)
back('aren', 'wind_A', 3, rects=[(0, 20, 8, 29)], line=[(8, 24.5), (39, 32)], t=1.9)
back('aren', 'wind_A', 4, rects=[(0, 16, 4, 26)], line=[(4, 20.5), (36, 21.5)], t=2.2)
back('aren', 'wind_A', 5, line=[(0, 50), (22, 64)], t=2)
back('aren', 'wind_atk3', 3, rects=[(0, 19, 5, 28)], line=[(5, 22.5), (32, 17)], t=1.8)
back('aren', 'wind_atk3', 4, rects=[(0, 15, 5, 25)], line=[(5, 18.5), (32, 12)], t=1.8)
back('aren', 'wind_atk3', 5, line=[(0, 40), (23, 52)], t=1.9)
back('aren', 'wind_F', 3, rects=[(0, 28, 3, 32)], line=[(0, 32), (25, 51)], t=1.9)
back('aren', 'wind_F', 4, line=[(0, 43), (17, 60)], t=1.9)
back('aren', 'wind_S', 2, line=[(0, 29.5), (21, 25)], t=2)
back('aren', 'wind_n_guard', 7, line=[(0, 34.5), (22, 44)], t=2)
back('aren', 'wind_n_lance', 6, rects=[(0, 18, 5, 25)], line=[(5, 21.5), (31, 20)], t=1.7)
back('aren', 'wind_grab', 4, dx=-1, line=[(0, 25.5), (14, 30)], t=2)
fwd('aren', 'wind_n_ward', 6, dx=4, dy=-1, line=[(15, 47), (31, 38.5)], t=2)
back('mujin', 'shade_atk2', 3, line=[(0, 43), (18, 53)], t=1.4)
back('mujin', 'shade_as', 5, line=[(0, 20), (10, 24.5), (20, 27)], t=1.9)
back('mujin', 'frenzy_s4', 4, rects=[(0, 42, 9, 49)], line=[(9, 45.5), (24, 41.5), (32, 38.5)], t=2.2, col=red)
back('mujin', 'frenzy_s4', 7, line=[(1, 55), (1, 59), (10, 67), (22, 74)], t=2, col=red)
R = row('mujin', 'frenzy_D'); donors('mujin', 'frenzy_D', 5)   # 앞 칸에 손이 이미 있어서 날밑과 칼날만 옮겨요
g = take(R[5], rects=[(0, 42, 12, 50)], line=[(12, 46), (28, 44), (37, 41)], t=2.2)
put(R[4], {q: p for q, p in g.items() if q[0] + R[5].ax >= 10}, R[4].R - R[5].L - 12)
take(row('mujin', 'frenzy_D')[1], line=[(5, 38), (14, 43), (27, 47.5), (46, 49)], t=2.6)   # 어느 칸 것도 아닌 두 번째 칼
R = row('mujin', 'frenzy_D'); a, b = R[6], R[7]                                             # 6 · 7칸: 칼끝이 서로 바뀜
ga = take(a, line=[(51, 48), (46, 53), (39, 56)], t=2.4, fill=False); gb = take(b, line=[(1, 48), (6, 51.5), (15, 52)], t=2.4, fill=False)
put(a, gb, a.R - b.L); put(b, ga, b.L - a.R)
# 영일섬: 칼만 있던 칸을 앞 칸에 합치고, 둘이 서 있던 칸을 나눠요 (모두 8칸 그대로)
def split(c, x, ax0, ax1):
    A, B = Cell.__new__(Cell), Cell.__new__(Cell)
    for q, lo, hi, ax in ((A, 0, x, ax0), (B, x, c.w, ax1)): q.px = {(i + c.ax - ax, j): p for (i, j), p in c.px.items() if lo <= i + c.ax < hi}
    return A, B
R = row('mujin', 'shade_D'); put(R[3], R[4].px, R[3].R - R[4].L); A, B = split(R[6], 60, 40, 86); new['mujin', 'shade_D'] = [*R[:4], R[5], A, B, R[7]]
# 아렌 일어나기: 누운 칸과 앉은 칸을 나눔(3 → 4칸) · 잘린 정수리는 down 3칸 아래쪽에 붙어 있었어요
R = row('aren', 'getup'); A, B = split(R[0], 80, 34, 108); D = row('aren', 'down')
hair = {q: p for q, p in D[3].px.items() if q[1] + D[3].ay >= 41}
for q in hair: del D[3].px[q]
g = R[2]; g.px = {(x, y + g.ay - 61): p for (x, y), p in g.px.items()}   # 발이 바닥에 닿게 (3도트 떠 있었어요)
for (x, y), p in hair.items(): g.px.setdefault((x + D[3].ax - 5 - g.ax, y + D[3].ay - 47 - 61), p)
new['aren', 'getup'] = [A, B, R[1], R[2]]

for cs in new.values():
    for c in cs:
        if hasattr(c, 'cut'): specks(c)
OLD = {c: [q for (k, r) in new if k == c for q in S[c][r]] for c in S}
for cid in S:
    rows = [(r, cs) for (c, r), cs in new.items() if c == cid]
    if not rows: continue
    old = ims[cid]; W = old.width; y = old.height + 2; place = []
    for r, cs in rows:
        x = 1; hmax = 0; out = []
        for c in cs:
            xs = [k[0] for k in c.px]; ys = [k[1] for k in c.px]; x0, y0 = min(xs), min(ys); w, h = max(xs) - x0 + 1, max(ys) - y0 + 1
            if x + w + 2 > W: x = 1; y += hmax + 2; hmax = 0
            place.append((x, y, x0, y0, c)); out.append([x, y, w, h, -x0, -y0]); x += w + 2; hmax = max(hmax, h)
        S[cid][r] = out; y += hmax + 2
    im = Image.new('RGBA', (W, y)); im.paste(old, (0, 0))
    for x, yy, x0, y0, c in place:
        for (i, j), p in c.px.items(): im.putpixel((x + i - x0, yy + j - y0), p)
    keep = Image.new('1', im.size)   # 이제 안 쓰는 옛 칸은 지워서 파일을 줄여요
    for cs in S[cid].values():
        for x, yy, w, h, *_ in cs: keep.paste(1, (x, yy, x + w, yy + h))
    for x, yy, w, h, *_ in OLD[cid]:
        for j in range(yy, yy + h):
            for i in range(x, x + w):
                if not keep.getpixel((i, j)): im.putpixel((i, j), (0, 0, 0, 0))
    im.save(os.path.join(REPO, f'img/{cid}.png'), optimize=True); ims[cid] = im; print(cid, old.size, '→', im.size)
js = json.dumps(S, separators=(',', ':'), ensure_ascii=False)
open(SJ, 'w', encoding='utf-8').write(src[:m.start()] + MARK + '\nconst SHEETS = ' + js + ';\n' + src[m.end():])
if CHK:
    os.makedirs(CHK, exist_ok=True); K = 3; W = 1560
    for cid in S:
        st = []
        for (c, r), cs in new.items():
            if c != cid: continue
            q = S[c][r]; h = max(z[5] for z in q) * K + 26; I = Image.new('RGB', (W, h), (90, 100, 120)); d = ImageDraw.Draw(I); d.text((2, 2), r, fill='yellow'); X = 80
            for n, (x, y, w, hh, ax, ay) in enumerate(q):
                g = ims[c].crop((x, y, x + w, y + hh)).resize((w * K, hh * K), 0); I.paste(g, (X, h - 6 - ay * K), g); d.text((X, 2), str(n), fill='white'); X += w * K + 14
            st.append(I)
        if st:
            O = Image.new('RGB', (W, sum(i.height for i in st))); y = 0
            for i in st: O.paste(i, (0, y)); y += i.height
            O.save(os.path.join(CHK, f'fix_{cid}.png'))
