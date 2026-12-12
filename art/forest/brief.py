# 고블린 숲 배경 설계도(brief.json). 화면 단위는 1000x360 장면의 비율.
import json, random, sys
W,H=1000,360
rnd=random.Random(7)
def pine(cx, base, h, w, tiers=4):
    # 층층이 겹친 침엽수 실루엣: 왼쪽 가장자리를 위로, 오른쪽을 아래로
    pts=[]
    L=[];R=[]
    for j in range(tiers):
        yb=base-h*(j/tiers)*.92; yt=base-h*((j+1)/tiers)*.92-h*.10
        ww=w*(1-j*.2)*(1+rnd.uniform(-.08,.08))
        L.append([cx-ww/2, yb]); L.append([cx-ww*.18, yt+h*.06])
        R.append([cx+ww/2, yb]); R.append([cx+ww*.18, yt+h*.06])
    top=[cx, base-h]
    pts=[[cx-w*.06, base+.004]]+L+[top]+R[::-1]+[[cx+w*.06, base+.004]]
    return [[round(min(max(x,-.05),1.05),4), round(y,4)] for x,y in pts]
shapes=[]
shapes.append({"id":"sky","plane":"sky","box":[0,0,1,.62],"tone":"#123a35","form":"flat","role":"mass"})
shapes.append({"id":"moon","plane":"sky","box":[.745,.04,.045,.125],"kind":"ellipse","tone":"#e8ecc8","form":"flat","role":"accent","unlit":True})
# 먼 숲: 낮고 촘촘한 줄
x=-.02
i=0
while x<1.04:
    h=rnd.uniform(.36,.50); w=rnd.uniform(.06,.08)
    shapes.append({"id":f"far{i}","plane":"far","outline":pine(x,.60,h,w),"tone":"#1d4a42","form":"relief","group":"farpine","edge":{"kind":"scallop","amp":.006,"cell":.02}})
    x+=rnd.uniform(.035,.055); i+=1
# 가까운 숲: 크고 드문
x=.01; i=0
while x<1.04:
    h=rnd.uniform(.32,.46); w=rnd.uniform(.12,.15)
    shapes.append({"id":f"mid{i}","plane":"mid","outline":pine(x,.605,h,w,5),"tone":"#163a33","form":"relief","group":"midpine","edge":{"kind":"scallop","amp":.008,"cell":.025}})
    x+=rnd.uniform(.09,.13); i+=1
# 무너진 돌담(위쪽 가장자리가 들쭉날쭉) + 바닥
wall=[[0,.505]]
xx=0
while xx<1:
    xx=min(1,xx+rnd.uniform(.03,.07)); wall.append([round(xx,4), round(.505+rnd.choice([0,0,.012,.024,-.004]),4)])
wall+= [[1,.58],[0,.58]]
shapes.append({"id":"wall","plane":"play","outline":wall,"tone":"#2f4a40","form":"relief","pattern":{"kind":"courses","cell":.04},"role":"mass","cast":"none"})
shapes.append({"id":"floor","plane":"play","box":[0,.578,1,.422],"tone":"#3e463a","form":{"kind":"plane","pitch":65},"pattern":{"kind":"tiles","cell":.085},"role":"mass","cast":"none"})
lamps=[]
for i in range(5):
    tx=(153+227*i)/W
    shapes.append({"id":f"post{i}","plane":"play","box":[round(tx-.004,4),.437,.008,.13],"tone":"#4a3020","form":{"kind":"round","of":"cylinder"},"group":"post","cast":"none"})
    shapes.append({"id":f"flame{i}","plane":"play","box":[round(tx-.007,4),.385,.014,.055],"kind":"ellipse","tone":"#ffb040","form":"flat","role":"light","emis":110,"group":"flame"})
    pass # lamps.append({"x":round(tx,4),"y":.41,"radius":.42,"color":"#ff9a40","plane":"play"})
brief={"size":[W,H],"scene":[1,1],"planes":["mid","far"],"backdrop":True,"shapes":shapes,
 "light":{"key":{"azimuth":60,"elevation":40,"behind":False,"color":"#a8c8d8","intensity":.7},
          "fill":{"near":.34,"far":.48},"haze":{"color":"#2c5c54","from":.2,"to":.65},"lamps":lamps,"mirrors":[]},
 "motion":[],
 "regions":[{"name":"wall","box":[0,.51,1,.07],"shape":"wall"},{"name":"floor","box":[0,.6,1,.3],"shape":"floor"},
            {"name":"midtrees","box":[0,.2,1,.38],"shape":"mid3"}]}
json.dump(brief,open(sys.argv[1],'w'),ensure_ascii=False,indent=1)
print(len(shapes),'shapes')
