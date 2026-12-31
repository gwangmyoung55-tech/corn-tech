# 결투장 건물 그림(img/arena.png): 이미 있는 마을 문 · 성채 배경의 조각을 이어 만들어요. python3 tools/duel/arena_art.py
import os, colorsys
from PIL import Image, ImageDraw
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'))
g = Image.open('img/town_gate.png').convert('RGBA'); fort = Image.open('img/bg_fort_mid.png').convert('RGBA')
def tint(im, f):
    im = im.copy(); px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, gg, b, a = px[x, y]
            if a: px[x, y] = (*f(r, gg, b, x, y), a)
    return im
def sand(r, gg, b, x=0, y=0):   # 회색 돌 → 따뜻한 돌. 불 · 나무는 그대로
    h, s, v = colorsys.rgb_to_hsv(r / 255, gg / 255, b / 255)
    if s > .42 and v > .3: return r, gg, b
    return tuple(min(255, int(c)) for c in (r * 1.16 + 6, gg * 1.0 + 1, b * .82))
def red(r, gg, b, x=0, y=0): v = (r + gg + b) / 3; return min(255, int(v * 2.5)), int(v * .55), int(v * .55)
gp = g.load()                                      # 아래 오른쪽의 얼룩은 옆 돌로 덮어요
patch = g.crop((168, 118, 186, 134)); 
wall = g.crop((36, 60, 60, 137))                   # 벽 한 조각
tower = g.crop((5, 44, 35, 137))                   # 옆 탑
g.paste(tower.transpose(Image.FLIP_LEFT_RIGHT), (174, 44))
W, H = 290, 150; out = Image.new('RGBA', (W, H)); oy = H - 138; ox = (W - 210) // 2 + 0
def wing(flip):
    w = Image.new('RGBA', (74, 93)); w.paste(tower, (0, 0)); body = g.crop((62, 30, 70, 44))
    for i in range(2): w.paste(tower.crop((3, 12, 28, 93)), (24 + i * 23, 12))
    cap = tower.crop((2, 0, 28, 13))
    for i in range(2): w.paste(cap, (24 + i * 23, 6))
    return w.transpose(Image.FLIP_LEFT_RIGHT) if flip else w
out.alpha_composite(wing(False), (0, oy + 44)); out.alpha_composite(wing(True), (W - 74, oy + 44)); out.alpha_composite(g, (ox, oy))
out = tint(out, sand)
b = fort.crop((234, 26, 275, 109)); b = b.crop(b.getbbox()); b = tint(b, red)
bx = b.crop((0, 0, 41, b.height)).resize((26, 60), Image.NEAREST)
d = ImageDraw.Draw(bx); 
for a in ((8, 20, 17, 32), (17, 20, 8, 32)): d.line(a, fill=(255, 214, 120, 255), width=2)   # 엇갈린 칼
d.line((6, 28, 11, 31), fill=(120, 70, 30, 255)); d.line((19, 28, 14, 31), fill=(120, 70, 30, 255))
for x in (18, W - 18 - 26): out.alpha_composite(bx, (x, oy + 58))
out = out.crop(out.getbbox()); out.save('img/arena.png', optimize=True); print(out.size)
