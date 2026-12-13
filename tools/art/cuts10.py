import numpy as np, sys
from PIL import Image
from scipy import ndimage
from segment import load, keymask
from build import resize
from hbuild import despill
S='/tmp/claude-0/s/181791531106/scratchpad/'; GAME='/home/user/dungeon-breaker/'
for name in ['aren_heavy','mujin_shade','mujin_frenzy','serin_bow','serin_xbow']:
    a=load(S+f'gem10/cut_{name}.png'); fg=keymask(a)
    lab,nn=ndimage.label(fg); sz=ndimage.sum(fg,lab,range(1,nn+1)); keep=np.isin(lab,[j+1 for j in range(nn) if sz[j]>200])
    ys,xs=np.nonzero(keep); sl=(slice(ys.min(),ys.max()+1),slice(xs.min(),xs.max()+1))
    rgb=despill(a[sl]); mk=keep[sl]
    cut=resize(rgb,mk,300/mk.shape[0]); Image.fromarray(cut).save(GAME+f'img/cut_{name}.png',optimize=True)
    print(name,cut.shape, a.shape, mk.mean().round(2))
