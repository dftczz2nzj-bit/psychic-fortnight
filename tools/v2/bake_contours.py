"""Courbes de niveau (calque transparent 5120 px) à partir du relief ETOPO1 (altitude approchée par la couleur)."""
import sys, numpy as np, cv2
sys.path.insert(0,'/home/claude/psychic-fortnight/tools/v2')
from PIL import Image
from common import BBOX, merc, land_mask
RES=0.1; D="/tmp/bmd/mpl_toolkits/basemap_data/"
im=Image.open(D+"etopo1.jpg").convert("RGB");W,Hh=im.size
x0=(BBOX["lonMin"]+180)/360*W;x1=(BBOX["lonMax"]+180)/360*W;y0=(90-BBOX["latMax"])/180*Hh;y1=(90-BBOX["latMin"])/180*Hh
w=int(round((BBOX["lonMax"]-BBOX["lonMin"])/RES));h=int(round((BBOX["latMax"]-BBOX["latMin"])/RES))
E=np.asarray(im.crop((int(round(x0)),int(round(y0)),int(round(x1)),int(round(y1)))).resize((w,h),Image.BILINEAR)).astype(np.float32)/255
mx=E.max(2);mn=E.min(2);d=mx-mn+1e-9;r,g,b=E[...,0],E[...,1],E[...,2]
eh=np.where(mx==r,((g-b)/d)%6,np.where(mx==g,(b-r)/d+2,(r-g)/d+4))*60;es=d/(mx+1e-9);ev=mx
H=np.zeros(eh.shape,np.float32);H[(eh>=85)&(eh<=150)]=0.07;H[(eh>=62)&(eh<85)]=0.18
warm=(eh<62)|(eh>300);H[warm]=0.30+(1-ev[warm])*1.1;H[warm&(es<0.22)]=1.0
H=np.clip(H,0,1.2);land=land_mask(RES).astype(np.float32);Hs=cv2.GaussianBlur(H*land,(0,0),1.6)
S=5120/(BBOX["lonMax"]-BBOX["lonMin"]);Wp=5120;Hp=int(round((merc(BBOX["latMax"])-merc(BBOX["latMin"]))*S))
ys=np.arange(Hp);lat=np.degrees(2*np.arctan(np.exp(np.radians(merc(BBOX["latMax"])-ys/S)))-np.pi/2)
mapx=((np.arange(Wp)/S)/RES)[None,:].repeat(Hp,0).astype(np.float32);mapy=(((BBOX["latMax"]-lat)/RES)[:,None]).repeat(Wp,1).astype(np.float32)
Ho=cv2.remap(Hs,mapx,mapy,cv2.INTER_CUBIC)
Lo=cv2.remap(cv2.GaussianBlur(land,(0,0),0.8),mapx,mapy,cv2.INTER_LINEAR)>0.5
Ho=cv2.GaussianBlur(Ho,(0,0),S/10)*Lo
def lines(levels):
    m0=np.zeros((Hp,Wp),np.uint8)
    for lv in levels:
        cs,_=cv2.findContours((Ho>=lv).astype(np.uint8),cv2.RETR_LIST,cv2.CHAIN_APPROX_NONE)
        for c in cs:
            if len(c)<40: continue
            c=c[:,0,:].astype(np.float32);k=max(3,int(S*0.12)|1)
            if len(c)>k*2:
                pad=np.concatenate([c[-k:],c,c[:k]]);ker=np.ones(k)/k
                c=np.stack([np.convolve(pad[:,0],ker,'same')[k:-k],np.convolve(pad[:,1],ker,'same')[k:-k]],1)
            cv2.polylines(m0,[np.round(c).astype(np.int32)],True,255,1,cv2.LINE_AA)
    return m0
lv=[v for v in np.arange(0.08,1.2,0.07)]
a=lines(lv).astype(np.float32)*0.6;bm=lines([v for i,v in enumerate(lv) if i%4==0]).astype(np.float32)*0.9
al=np.clip(np.maximum(a,bm),0,255).astype(np.uint8)
# on retire les lignes de côte (bord de terre)
edge=cv2.dilate((~Lo).astype(np.uint8),np.ones((5,5),np.uint8))>0;al[edge]=0
rgba=np.zeros((Hp,Wp,4),np.uint8);rgba[...,0]=110;rgba[...,1]=80;rgba[...,2]=52;rgba[...,3]=al
Image.fromarray(rgba).save('assets/v2/contours.webp',quality=82,method=6)
print(rgba.shape)
