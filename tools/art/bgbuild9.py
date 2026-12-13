import numpy as np
from PIL import Image
from scipy import ndimage
from segment import keymask
S = '/tmp/claude-0/s/181791531106/scratchpad/'; O = S + 'bgout/'
g = lambda i: Image.open(S + 'gem9/' + i + '.png').convert('RGB')
def wipe_mark(im):                      # 오른쪽 아래 반짝이 표시: 주변 색으로 덮기
    a = np.asarray(im).copy(); H, W, _ = a.shape; y0, x0 = int(H * .86), int(W * .93)
    a[y0:, x0:] = a[y0 - (H - y0):y0, x0:][::-1][:H - y0]; return Image.fromarray(a)
def opaque(i, w, crop_h, name):
    im = wipe_mark(g(i)); h = round(im.height * w / im.width)
    im = im.resize((w, h), Image.LANCZOS).crop((0, 0, w, min(crop_h, h)))
    im.quantize(64).convert('RGB').save(O + name + '.png', optimize=True); print(name, im.size)
def keyed(i, size, name, by='h'):
    a = np.asarray(g(i)).astype(int); m = keymask(a)
    ys, xs = np.nonzero(m); a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; m = m[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    r, gg, b = a[..., 0], a[..., 1], a[..., 2]; pk = (r > gg + 35) & (b > gg + 35) & (np.abs(r - b) < 90)
    for c in range(3): a[..., c] = np.where(pk, np.minimum(np.minimum(r, b), gg + 30) * .55, a[..., c])
    rgba = np.dstack([a, m * 255]).astype(np.uint8); im = Image.fromarray(rgba, 'RGBA')
    k = size / (im.height if by == 'h' else im.width); nw, nh = round(im.width * k), round(im.height * k)
    # 알파는 딱 끊기게, 색은 평균
    al = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((nw, nh), Image.BOX)) > 110
    col = np.asarray(Image.fromarray(a.astype(np.uint8)).resize((nw, nh), Image.BOX))
    out = np.dstack([col, al * 255]).astype(np.uint8); out[~al] = 0
    Image.fromarray(out, 'RGBA').quantize(64, method=Image.Quantize.FASTOCTREE).save(O + name + '.png', optimize=True); print(name, (nw, nh))

opaque('far', 640, 250, 'bg_ice_far')
keyed('mid', 150, 'bg_ice_mid')
im = wipe_mark(g('floor')); im = im.resize((round(im.width * 152 / im.height), 152), Image.LANCZOS)
im.quantize(48).convert('RGB').save(O + 'bg_ice_floor.png', optimize=True); print('floor', im.size)
