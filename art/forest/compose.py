import numpy as np
from PIL import Image
from scipy import ndimage
D='/home/user/dungeon-breaker/img/'
def key(p):
    a=np.asarray(Image.open(p).convert('RGB')).astype(int)
    r,g,b=a[...,0],a[...,1],a[...,2]
    bg=(r-g>70)&(b-g>70)
    bg=ndimage.binary_closing(bg,iterations=1)|bg
    out=np.dstack([a,np.where(bg,0,255)]).astype(np.uint8); out[bg]=0
    return out
far=np.asarray(Image.open('L_far/shots/far.png').convert('RGB'))[:215]
Image.fromarray(far).save(D+'bg_far.png',optimize=True)
mid=key('L_mid/shots/mid.png')[:215]
Image.fromarray(mid).save(D+'bg_mid.png',optimize=True)
play=key('L_play/shots/play.png')
Image.fromarray(play).save(D+'bg_play.png',optimize=True)
for n in ['bg_far','bg_mid','bg_play']: im=Image.open(D+n+'.png'); print(n,im.size,im.mode)
# 하늘 · 달 · 먼 숲 나누기: 먼 숲은 분홍 하늘로 다시 뽑은 그림(farkey)에서 오려 내고,
# 하늘은 원래 그림에서 나무와 달 자리를 같은 줄의 가까운 하늘 색으로 메운다
import json
P=json.load(open('L_far/plan.json')); R=P['palette']['ramps']
a=np.asarray(Image.open('L_far/shots/far.png').convert('RGB')).astype(int)[:215]
fk=key('L_mid/shots/farkey.png')[:215]
code=(a[...,0]<<16)|(a[...,1]<<8)|a[...,2]
moon=np.isin(code,R['r2'])
lab,n=ndimage.label(moon); sl=ndimage.find_objects(lab)[int(np.argmax(ndimage.sum(moon,lab,range(1,n+1))))]
moon=lab==1+int(np.argmax(ndimage.sum(moon,lab,range(1,n+1))))
ys,xs=sl; m=np.zeros((ys.stop-ys.start,xs.stop-xs.start,4),np.uint8)
mm=moon[sl]; m[...,:3]=a[sl]; m[...,3]=mm*255; m[~mm]=0
Image.fromarray(m).save(D+'bg_moon.png'); print('moon',m.shape)
tree=fk[...,3]>0
known=~(tree|ndimage.binary_dilation(moon,iterations=2))
sk=a.copy()
for y in range(sk.shape[0]):
    xk=np.nonzero(known[y])[0]
    if len(xk)==0: sk[y]=sk[y-1]; continue
    idx=np.searchsorted(xk,np.arange(sk.shape[1])).clip(0,len(xk)-1)
    sk[y]=a[y,xk[idx]]
Image.fromarray(sk.astype(np.uint8)).save(D+'bg_sky.png',optimize=True)
Image.fromarray(fk).save(D+'bg_far.png',optimize=True)
print('sky/far split done', (~tree).mean())
