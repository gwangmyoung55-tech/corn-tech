import numpy as np, json, sys
from PIL import Image, ImageDraw
from scipy import ndimage
from segment import load, segment
OUT='/tmp/claude-0/s/181791531106/scratchpad/chars/'
c=[73,160,249,337,421,508,596,682,767,863,946,1028,1115]
e=[25]+[(c[i]+c[i+1])//2 for i in range(len(c)-1)]+[1150]
AREN_BANDS=[(e[i],e[i+1]) for i in range(len(c))]
AREN_ROWS=['idle','walk','run','jump','backstep','atk1','atk2','atk3','hit','down','getup','s1','s2']
AREN_N=[6,8,8,6,5,5,5,7,2,5,4,8,6]
# ref: ('med',ratio) median height ; (idx,ratio) frame height
G2='/tmp/claude-0/s/181791531106/scratchpad/gem2/n%02d.png'
CH={
 'aren':dict(target=68,strips=None,extra={'dashatk':(G2%9,[6],(5,67/68)),'jumpatk':(G2%6,[4],('as','dashatk')),
   's3':(G2%13,[6],(5,67/68)),'s4':(G2%12,[5,4],(8,67/68)),'victory':(G2%3,[4],(0,67/68))}),
 'mujin':dict(target=70,strips={'idle':(27,[6],('med',1)),'walk':(24,[4,4],('med',1)),'run':(25,[4,4],('med',.96)),'jump':(26,[6],(0,1)),
   'backstep':(3,[5],(4,1)),'atk1':(0,[5],(0,1)),'atk2':(1,[5],(4,1)),'atk3':(2,[4,3],(6,1)),'hit':(12,[2],(0,.97)),
   'down':(9,[5],(0,.92)),'getup':(10,[4],(3,1)),'s1':(11,[6],(5,1)),'s2':(23,[6],(5,1)),'s3':(20,[4,4],(7,1)),'s4':(21,[5,5],(9,1)),
   'dashatk':(G2%8,[6],(5,1)),'victory':(G2%21,[4],(0,1)),'jumpatk':(G2%5,[4],('as','victory'))}),
 'serin':dict(target=64,strips={'idle':(31,[6],('med',1)),'walk':(28,[4,4],('med',1)),'run':(29,[4,4],('med',.96)),'jump':(30,[6],(0,1)),
   'backstep':(7,[6],(0,1)),'atk1':(4,[6],(0,1)),'atk2':(5,[6],(0,1)),'s3':(6,[4,4],(7,1)),'hit':(18,[2],(1,.97)),
   'down':(14,[5],(0,.9)),'getup':(15,[4],(3,1)),'s1':(16,[5],(4,1)),'s2':(17,[4,4],(7,1)),
   'atk3':(G2%10,[4,3],(0,1)),'s4':(G2%11,[4,3],(6,1)),'dashatk':(G2%7,[6],(5,1)),'victory':(G2%20,[4],(0,1)),'jumpatk':(G2%4,[4],('as','victory'))}),
}
def resize(rgb,mask,k):
    al=mask.astype(float)
    pm=np.dstack([rgb/255*al[...,None],al])
    h,w=mask.shape; nw,nh=max(1,round(w*k)),max(1,round(h*k))
    ch=[np.asarray(Image.fromarray(pm[...,i].astype(np.float32),'F').resize((nw,nh),Image.BOX)) for i in range(4)]
    A=ch[3]; m=A>0.45
    out=np.zeros((nh,nw,4),np.uint8)
    for i in range(3): out[...,i]=np.clip(ch[i]/np.maximum(A,1e-4)*255,0,255)
    out[...,3]=m*255; out[~m]=0
    return out
def anchor_x(m):
    h=m.shape[0]; band=m[int(h*.3):int(h*.75)]
    xs=np.nonzero(band)[1]
    if len(xs)<10: xs=np.nonzero(m)[1]
    return float(np.median(xs))
def process(name):
    cfg=CH[name]; anims={}
    if name=='aren':
        fr=segment(load(8),AREN_N,AREN_BANDS)
        idx=0
        for rid,n in zip(AREN_ROWS,AREN_N):
            anims[rid]=(fr[idx:idx+n],('med',1) if rid=='idle' else None); idx+=n
        idle_h=np.median([f['mask'].shape[0] for f in anims['idle'][0]])
        K=cfg['target']/idle_h
        scales={rid:K for rid in anims}
        strips=cfg['extra']
    else:
        scales={}; strips={**cfg['strips']}
    if True:
        for rid,(img,pr,ref) in strips.items():
            fr=segment(load(img),pr,comp=isinstance(img,str)); anims[rid]=(fr,ref)
            hs=[f['mask'].shape[0] for f in fr]
            if ref[0]=='as': scales[rid]=scales[ref[1]]; continue
            refh=np.median(hs) if ref[0]=='med' else hs[ref[0]]
            scales[rid]=cfg['target']*ref[1]/refh
    out={}
    for rid,(fr,ref) in anims.items():
        k=scales[rid]
        # baseline per source row = median bottom
        base={}
        for f in fr: base.setdefault(f['row'],[]).append(f['y']+f['mask'].shape[0])
        base={r:np.median(v) for r,v in base.items()}
        lst=[]
        for f in fr:
            im=resize(f['rgb'],f['mask'],k)
            ax=anchor_x(f['mask'])*k
            ay=(base[f['row']]-f['y'])*k
            lst.append(dict(img=im,ax=int(round(ax)),ay=int(round(ay))))
        out[rid]=lst
    return out
def pack(name,anims):
    pad=2;AW=1024;X=Y=pad;rowh=0;places=[];meta={}
    for rid,lst in anims.items():
        meta[rid]=[]
        for f in lst:
            h,w=f['img'].shape[:2]
            if X+w+pad>AW: X=pad;Y+=rowh+pad;rowh=0
            places.append((X,Y,f['img'])); meta[rid].append([X,Y,w,h,f['ax'],f['ay']]); X+=w+pad; rowh=max(rowh,h)
    AH=Y+rowh+pad; atl=np.zeros((AH,AW,4),np.uint8)
    for x,y,im in places: atl[y:y+im.shape[0],x:x+im.shape[1]]=im
    im=Image.fromarray(atl)
    q=im.quantize(colors=48,method=Image.Quantize.FASTOCTREE)
    q.save(OUT+name+'.png',optimize=True)
    json.dump(meta,open(OUT+name+'.json','w'),separators=(',',':'))
    return np.asarray(q.convert('RGBA')),meta
def lineup(name,atl,meta,S=3):
    rows=list(meta.items()); cw=110; chh=95
    W=max(len(v) for k,v in rows)*cw+80; H=len(rows)*chh
    img=Image.new('RGB',(W,H),(52,58,66)); d=ImageDraw.Draw(img)
    for ri,(rid,lst) in enumerate(rows):
        by=ri*chh+85; d.line([(0,by),(W,by)],fill=(90,100,110))
        d.text((4,ri*chh+4),rid,fill=(255,255,0))
        top=by-CH[name]['target']; d.line([(0,top),(W,top)],fill=(70,80,90))
        for fi,(x,y,w,h,ax,ay) in enumerate(lst):
            cx=80+fi*cw+40
            fimg=Image.fromarray(atl[y:y+h,x:x+w])
            img.paste(fimg,(cx-ax,by-ay),fimg)
            d.line([(cx,by-2),(cx,by+2)],fill=(255,80,80))
    img=img.resize((W*S//2,H*S//2),Image.NEAREST)
    img.save(OUT+name+'_lineup.png')
if __name__=='__main__':
    for name in sys.argv[1:]:
        an=process(name); atl,meta=pack(name,an); lineup(name,atl,meta)
        print(name,{k:len(v) for k,v in meta.items()}, Image.open(OUT+name+'.png').size)
