import numpy as np, glob
from PIL import Image
from scipy import ndimage
G='/tmp/claude-0/s/181791531106/scratchpad/gem/'
FS=sorted(glob.glob(G+'*.png'))
def load(i):
    p=i if isinstance(i,str) else FS[i]
    return np.asarray(Image.open(p).convert('RGB')).astype(int)
def keymask(a):
    r,g,b=a[...,0],a[...,1],a[...,2]
    bg=(r>140)&(b>140)&(g<120)&(np.abs(r-b)<100)
    fg=ndimage.binary_opening(~bg,iterations=1)
    # remove pinkish sparkle blobs & tiny specks
    lab,n=ndimage.label(fg)
    keep=np.zeros(n+1,bool)
    for i,s in enumerate(ndimage.find_objects(lab)):
        m=lab[s]==i+1; px=a[s][m]
        pink=((px[:,0]>170)&(px[:,2]>170)&(px[:,1]>90)&(px[:,1]<np.minimum(px[:,0],px[:,2])-45)).mean()
        keep[i+1]= m.sum()>=12 and pink<0.4
    return keep[lab]
def segment(a, per_row, bands=None, comp=False):
    fg=keymask(a)
    if bands is None:
        bands=autobands(fg)
    return split(a,fg,per_row,bands,comp)
def autobands(fg):
    # row bands from horizontal profile
    prof=ndimage.binary_dilation(fg,iterations=4).any(1)
    lab1,nb=ndimage.label(prof)
    bands=[ (s[0].start,s[0].stop) for s in ndimage.find_objects(lab1)]
    bands=[b for b in bands if fg[b[0]:b[1]].sum()>500]
    return bands
def split(a,fg,per_row,bands,comp=False):
    assert len(bands)==len(per_row),(len(bands),per_row,bands)
    frames=[]
    for ri,((y0,y1),k) in enumerate(zip(bands,per_row)):
        col=fg[y0:y1].sum(0).astype(float)
        occ=col>0
        # empty runs strictly between content
        xs=np.nonzero(occ)[0]; L,R=xs.min(),xs.max()
        runs=[];i=L
        while i<=R:
            if not occ[i]:
                j=i
                while j<=R and not occ[j]: j+=1
                runs.append((j-i,(i+j)//2)); i=j
            else: i+=1
        runs.sort(reverse=True)
        cuts=[c for w,c in runs[:k-1]]
        if len(cuts)<k-1 or (runs and runs[min(k-2,len(runs)-1)][0]<3):
            # fallback: evenly spaced, refine to local minimum
            sm=ndimage.uniform_filter1d(col,15)
            cuts=[]
            for j in range(1,k):
                c=int(L+(R-L)*j/k); w=int((R-L)/k*0.3)
                cuts.append(c-w+int(np.argmin(sm[c-w:c+w])))
        cuts=sorted(cuts)
        edges=[L]+cuts+[R+1]
        # assign whole connected components to frames (sword tips crossing a cut stay with their body)
        bandm=fg[y0:y1]
        lab,n=ndimage.label(bandm,structure=np.ones((3,3)))
        own=np.full(bandm.shape,-1,int)
        avgw=(R-L)/k
        objs=ndimage.find_objects(lab)
        sizes=ndimage.sum(bandm,lab,range(1,n+1)) if n else []
        big=[ci for ci in range(n) if sizes[ci]>0.2*max(sizes)]
        for ci in (range(n) if comp else []):
            sl=objs[ci]
            if ci not in big or sl[1].stop-sl[1].start>avgw*1.3: continue
            cm=lab[sl]==ci+1
            cx=sl[1].start+np.nonzero(cm)[1].mean()
            fi=int(np.searchsorted(edges[1:-1],cx,side='right'))
            sub=own[sl]; sub[cm]=fi
        if comp:
            dts=[ndimage.distance_transform_edt(own!=fi) for fi in range(k)]
            for ci in range(n):
                if ci in big: continue
                cm=lab==ci+1
                d=[dt[cm].min() for dt in dts]
                own[cm]=int(np.argmin(d))
        fms=[]
        for fi in range(k):
            colsel=np.zeros(bandm.shape,bool); colsel[:,edges[fi]:edges[fi+1]]=True
            fms.append((own==fi)|((own==-1)&bandm&colsel))
        if comp:
            # pieces cut off from their body by a column cut: move them to the neighbour whose body they touch
            mains=[]
            for fi in range(k):
                l,nn=ndimage.label(fms[fi],structure=np.ones((3,3)))
                sz=ndimage.sum(fms[fi],l,range(1,nn+1)); mains.append(l==1+int(np.argmax(sz)))
            for fi in range(k):
                l,nn=ndimage.label(fms[fi],structure=np.ones((3,3)))
                sz=ndimage.sum(fms[fi],l,range(1,nn+1)); mi=1+int(np.argmax(sz))
                for ci in range(1,nn+1):
                    if ci==mi: continue
                    pc=l==ci; dil=ndimage.binary_dilation(pc,iterations=2)
                    if (dil&mains[fi]).any(): continue
                    for fj in (fi-1,fi+1):
                        if 0<=fj<k and (dil&mains[fj]).any():
                            fms[fi]=fms[fi]&~pc; fms[fj]=fms[fj]|pc; break
        for fi in range(k):
            fm=fms[fi]
            xsf=np.nonzero(fm.any(0))[0]
            x0,x1=xsf.min(),xsf.max()+1
            m=fm[:,x0:x1]
            ys,xs2=np.nonzero(m)
            if len(ys)==0: raise Exception('empty frame')
            # drop specks far from the main body
            lab,n=ndimage.label(ndimage.binary_dilation(m,iterations=3))
            sizes=ndimage.sum(m,lab,range(1,n+1))
            mainl=1+int(np.argmax(sizes))
            keep=[l+1 for l in range(n) if sizes[l]>sizes.max()*0.04 or l+1==mainl]
            m=m&np.isin(lab,keep)
            ys,xs2=np.nonzero(m)
            Y0,Y1,X0,X1=ys.min(),ys.max()+1,xs2.min(),xs2.max()+1
            frames.append(dict(row=ri,x=x0+X0,y=y0+Y0,mask=m[Y0:Y1,X0:X1],rgb=a[y0+Y0:y0+Y1,x0+X0:x0+X1].copy()))
    return frames
