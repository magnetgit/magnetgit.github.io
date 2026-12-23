import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter,zoom
rng=np.random.default_rng(3)
def tn(n,s,seed):   # 이어지는 잡음
    r=np.random.default_rng(seed).standard_normal((n,n));g=gaussian_filter(r,s,mode='wrap');return g/g.std()
N1=tn(1024,1.0,1);N2=tn(1024,5,2);N3=tn(1024,24,3);N4=tn(1024,60,4)
def samp(N,x,y,per): # per m 마다 되풀이
    i=((x/per)%1*1024).astype(int)%1024;j=((y/per)%1*1024).astype(int)%1024;return N[j,i]
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
B=27.43;C=np.sqrt(.5)
def paint(x0,x1,y0,y1,res,fine):
    px=(x1-x0)/res;x,y=np.meshgrid(x0+(np.arange(res)+.5)*px,y1-(np.arange(res)+.5)*px);aa=px*.8
    u=(x+y)*C;v=(-x+y)*C      # u: 1루 쪽, v: 3루 쪽
    r=np.hypot(x,y);n2=samp(N2,x,y,7.3);n3=samp(N3,x,y,23.);n4=samp(N4,x,y,61.);n1=samp(N1,x,y,1.7 if fine else 9.)
    w=.10*n2 if px<.1 else 0  # 잔디 경계 흔들림
    d=lambda e:ss(-aa-.03,aa+.03,e+w*.4)
    # 잔디
    st=np.where(np.sin(u/6.0*np.pi)*np.sin(v/6.0*np.pi)>0,1,0);st=gaussian_filter(st.astype(float),min(3,.25/px))
    g=np.stack([72+17*st,131+20*st,58+11*st],-1).astype(float)*(1+.035*n2+.045*n3+.04*n4+.05*n1*(1 if fine else .5))[...,None]
    g[...,0]+=5*n3;
    # 흙
    e=np.stack([176+0*x,121+0*x,80+0*x],-1)*(1+.03*n1+.03*n2+.05*n3+.03*n4)[...,None]
    arc=28.96-np.hypot(x,y-18.44);foul=np.minimum(u,v)+1.2
    skin=np.minimum(arc,foul)
    ins=np.minimum(np.minimum(u,v)-1.0,B-1.0-np.maximum(u,v))       # 안쪽 잔디
    for bu,bv in((B,0),(B,B),(0,B)):ins=np.minimum(ins,np.hypot(u-bu,v-bv)-3.96)
    ins=np.minimum(ins,r-3.96);ins=np.minimum(ins,np.hypot(x,y-18.44)-2.74)
    dirt=np.maximum(d(skin)*(1-d(ins)),d(3.96-r))
    ph=np.degrees(np.arctan2(x,y));a=np.abs(ph);Rw=np.where(a<=45,100+21*np.cos(np.radians(2*np.minimum(a,45))),20+80*np.exp(-np.maximum(a-45,0)/21))
    dirt=np.maximum(dirt,d(r-(Rw-np.where(a<=45,4.5,3.2))))
    # 발자국·긁힌 자국
    if fine:e*=(1+.06*samp(N2,x*1.7,y*.6,2.1)*ss(4.5,0,r))[...,None];e*=(1-.10*np.exp(-((np.abs(x)-1.05)/.45)**2-((y+.1)/.6)**2))[...,None]
    c=g*(1-dirt[...,None])+e*dirt[...,None]
    c*=(1-.10*np.exp(-(np.abs(ins)/.12)**2)*(px<.1))[...,None]
    # 흰 줄
    W=np.zeros_like(x);ch=.92+.05*n1
    def line(m):return ss(aa,-aa,m)
    lw=max(.055,px*.75)
    for q,o in((u,v),(v,u)):W=np.maximum(W,line(np.abs(o)-lw)*(q>1.55)*(q<99.9))
    for s in(-1,1):
        bx=(np.abs(x-s*(.216+.15+.61))-.61,np.abs(y+.216-.0)-.915);m=np.maximum(*bx);W=np.maximum(W,line(np.abs(m)-.045)*(px<.1))
    m=np.maximum(np.abs(x)-.55,np.abs(y+1.9)-.85);W=np.maximum(W,line(np.abs(m)-.04)*(px<.1)*(y<-1.12))
    # 홈 플레이트
    pl=np.maximum(np.maximum(np.abs(x)-.216,y-0.216),-(y+.216)+0);pl=np.maximum(np.maximum(np.abs(x)-.216,y-.0),(np.abs(x)-(y+.432))*C)
    if fine:
        c*=(1-.35*np.exp(-np.maximum(pl,0)/.02)*(pl>0))[...,None]
    c=c*(1-W[...,None]*.93)+np.array([246,244,238])*ch[...,None]*W[...,None]*.93
    if fine:
        k=line(pl)[...,None];c=c*(1-k)+np.array([248,247,243])*k*(1-.03*n2[...,None])
    return np.clip(c,0,255).astype(np.uint8)
import os
O='./out/tex/';os.makedirs(O,exist_ok=True)
Image.fromarray(paint(-84,84,-32,136,2048,False)).save(O+'field.webp',quality=82)
Image.fromarray(paint(-34,34,-16,52,2048,False)).save(O+'infield.webp',quality=84)
Image.fromarray(paint(-4.2,4.2,-4.7,3.7,1024,True)).save(O+'home.webp',quality=86)
# 가까이서 보이는 결(잔디 결, 흙 알갱이): 곱하기용 회색
x=np.random.default_rng(9).standard_normal((512,512));a=gaussian_filter(x,(2.4,.7),mode='wrap');b=gaussian_filter(np.random.default_rng(10).standard_normal((512,512)),(1.1,2.2),mode='wrap');g=a/a.std()+.7*b/b.std()+.6*tn(512,9,11)
Image.fromarray(np.clip(128+g*21,0,255).astype(np.uint8)).save(O+'detail.webp',quality=80)
