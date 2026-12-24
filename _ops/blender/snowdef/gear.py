# 주인공 동물에게 입히는 장비 한 벌(무기마다 한 벌). 동물 몸 표면을 따라 만들고, 동물과 같은 뼈 이름으로 무게를 줘서 내보낸다.
# 쓰기: python3 gear.py <동물> <벌 이름>  ->  out/gear/g_<동물>_<벌>.glb   (동물 glb 는 건드리지 않음)
import sys,os,struct,json;sys.path.insert(0,'.')
from kit import *
from scipy.spatial import cKDTree
from anim import read_glb_rig,G
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}
def glbparts(path):
    # 꼭짓점(블렌더 좌표), 뼈 번호, 가중치, 뼈 이름, 재질 이름(꼭짓점마다)
    b=open(path,'rb').read();l=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+l]);bin0=20+l+8;A=j['accessors'];BV=j['bufferViews']
    def acc(i,n):
        a=A[i];v=BV[a['bufferView']];dt=np.dtype(CT[a['componentType']]);o=bin0+v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride',0) or dt.itemsize*n;cnt=a['count']
        raw=np.frombuffer(b,np.uint8,(cnt-1)*st+dt.itemsize*n,o);idx=(np.arange(cnt)[:,None]*st+np.arange(dt.itemsize*n)[None]).ravel();x=raw[idx].copy().view(dt).reshape(cnt,n).astype(float)
        if a.get('normalized'):x=x/np.iinfo(dt).max
        return x
    jn=[j['nodes'][i]['name'] for i in j['skins'][0]['joints']];Ps=[];Js=[];Ws=[];Ms=[]
    for m in j['meshes']:
        for p in m['primitives']:
            if 'JOINTS_0' not in p['attributes']:continue
            P=acc(p['attributes']['POSITION'],3);Ps.append(P@G);Js.append(acc(p['attributes']['JOINTS_0'],4));Ws.append(acc(p['attributes']['WEIGHTS_0'],4));Ms+= [j['materials'][p['material']]['name']]*len(P)
    return np.concatenate(Ps),np.concatenate(Js).astype(int),np.concatenate(Ws),jn,np.array(Ms)
an,kit=sys.argv[1],sys.argv[2]
path='../../../assets/board/chr2/%s.glb'%an
J0,_,_=read_glb_rig(path);P,JJ,WW,jn,MS=glbparts(path)
order=[];
def add(n):
    if n in order:return
    if J0[n][1]:add(J0[n][1])
    order.append(n)
for n in J0:
    if not n.startswith('w_'):add(n)
J={n:(np.array(J0[n][0],float),J0[n][1]) for n in order}
dom=np.array(jn)[JJ[np.arange(len(P)),WW.argmax(1)]]
def vs(*b): return P[np.isin(dom,b)&(MS!='eye')&(MS!='nose')]
TOR=vs('hips','spine','chest');KT=cKDTree(TOR);KH=cKDTree(vs('head'));KA=cKDTree(P[~np.isin(dom,['tai1','tai2','tai3','earL','earR'])])
def SH(kd,t):
    def f(Q):
        d,_=kd.query(np.asarray(Q,float).reshape(-1,3),workers=-1);return d.reshape(Q.shape[:-1])-t
    return f
def kdb(*b): return cKDTree(vs(*b))
c,s,h,hd=[J[k][0] for k in ('chest','spine','hips','head')]
SL,EL,WL,SR,ER,WR=[J[k][0] for k in ('uarL','farL','hanL','uarR','farR','hanR')]
TL,KL,AL=[J[k][0] for k in ('thiL','shiL','fooL')]
HT=P[:,2].max();U1=HT/1.74          # 키에 맞춘 배율
def yf(z,xw=.07): m=(np.abs(TOR[:,2]-z)<.025)&(np.abs(TOR[:,0])<xw);return TOR[m,1].min()
def yb(z,xw=.07): m=(np.abs(TOR[:,2]-z)<.025)&(np.abs(TOR[:,0])<xw);return TOR[m,1].max()
def xw(z): m=(np.abs(TOR[:,2]-z)<.025);return np.abs(TOR[m,0]).max()
def onb(a,z):
    # 몸통 겉에서 a 도(0=앞, 90=왼쪽, 180=뒤) 방향의 점
    d=V(math.sin(math.radians(a)),-math.cos(math.radians(a)));m=np.abs(TOR[:,2]-z)<.025;q=TOR[m];i=np.argmax(q[:,:2]@d-2*np.abs(q[:,0]*d[1]-q[:,1]*d[0]));return V(q[i,0],q[i,1],z),V(d[0],d[1],0)
def octa(Q,cc,r,st=(1,1,1.6)): q=np.abs(Q-np.array(cc,float))/np.array(st,float);return (q.sum(-1)-r)*.577
def slab(Q,a,b,t0,t1):
    a=np.array(a,float);b=np.array(b,float);t=((Q-a)@(b-a))/((b-a)@(b-a));return np.maximum(t0-t,t-t1)*np.linalg.norm(b-a)
EYE=P[MS=='eye'];EZ=EYE[:,2].mean() if len(EYE) else hd[2]+.12;EX=np.abs(EYE[:,0]).mean() if len(EYE) else .07
os.makedirs('out/gear',exist_ok=True)
C=Char('g_%s_%s'%(an,kit),J)
BT=['hips','spine','chest']
def part(n,f,lo,hi,col,mat='cloth',h=.007,tris=900,**kw):
    lo=np.array(lo,float);hi=np.array(hi,float);C.part(n,f,tuple(lo),tuple(hi),h,tris,col,mat,**kw)
def around(p,r): p=np.array(p,float);r=np.array(r,float)*np.ones(3);return p-r,p+r
# ---- 부품 ----
def belt(col,buckle,z=None,w=.03):
    z=h[2]+.07*U1 if z is None else z;f=lambda Q:np.maximum(SH(KT,.013)(Q),np.abs(Q[...,2]-z)-w)
    part('belt',f,(-.36,-.36,z-.05),(.36,.36,z+.05),col,'cloth',bones=BT,tris=700)
    p,d=onb(0,z);part('buckle',lambda Q:box(Q,p+d*.016,(.035,.014,.03),.008),*around(p,.07),buckle,'metal',h=.005,tris=120,rigid='hips')
def pouch(a,z,col,flap,size=(.045,.028,.052),bone='hips',n='pouch'):
    p,d=onb(a,z);R=rot('z',a);cc=p+d*(size[1]+.004)
    part(n+str(a),lambda Q:box(Q,cc,size,.014,R),*around(cc,.1),col,'cloth',h=.005,tris=160,rigid=bone)
    part(n+'f'+str(a),lambda Q:box(Q,cc+V(0,0,size[2]*.55)+d*.004,(size[0]+.004,size[1]+.004,size[2]*.42),.012,R),*around(cc,.1),flap,'cloth',h=.005,tris=120,rigid=bone)
def rig(col,strap,z0=None,z1=None):
    z0=s[2]+.05*U1 if z0 is None else z0;z1=c[2]+.17*U1 if z1 is None else z1
    f=lambda Q:np.maximum(SH(KT,.015)(Q),np.maximum(np.maximum(z0-Q[...,2],Q[...,2]-z1+.5*np.maximum(np.abs(Q[...,0])-.1*U1,0)),Q[...,1]-c[1]-.02))
    part('vest',f,(-.36,-.4,z0-.02),(.36,.1,z1+.02),col,'cloth',bones=BT,tris=1100)
    g=lambda Q:np.maximum(SH(KT,.019)(Q),np.maximum(np.abs(np.abs(Q[...,0])-.1*U1)-.024,z1-.06-Q[...,2]))
    part('strap',g,(-.2,-.4,z1-.08),(.2,.4,SL[2]+.16),strap,'cloth',bones=['chest'],tris=500)
    g2=lambda Q:np.maximum(SH(KT,.017)(Q),np.maximum(np.abs(Q[...,2]-(z0+.035))-.02,-(Q[...,1]-c[1]-.02)))
    part('strapb',g2,(-.36,-.1,z0),(.36,.4,z0+.08),strap,'cloth',bones=BT,tris=300)
def plate(col,edge,z0=None,z1=None):
    z0=s[2]+.12*U1 if z0 is None else z0;z1=c[2]+.2*U1 if z1 is None else z1
    f=lambda Q:np.maximum(SH(KT,.02)(Q),np.maximum(np.maximum(z0-Q[...,2]-.18*np.abs(Q[...,0]),Q[...,2]-z1+.6*np.maximum(np.abs(Q[...,0])-.08*U1,0)),Q[...,1]-c[1]+.02))-.004*np.cos(Q[...,0]*2*math.pi/.09)
    part('plate',f,(-.36,-.42,z0-.08),(.36,.05,z1+.02),col,'metal',bones=['chest','spine'],tris=1100)
    g=lambda Q:np.maximum(np.maximum(SH(KT,.026)(Q),np.abs(Q[...,0])-.017),np.maximum(np.maximum(z0-Q[...,2],Q[...,2]-z1+.03),Q[...,1]-c[1]+.02))
    part('ridge',g,(-.04,-.42,z0-.02),(.04,.0,z1),edge,'metal',h=.005,bones=['chest','spine'],tris=200)
def pauldron(side,col,edge,n=3,k=1.0):
    S=SL if side>0 else SR;E=EL if side>0 else ER;d=(E-S)/np.linalg.norm(E-S);up=V(0,0,1);nb='uarL' if side>0 else 'uarR'
    for i in range(n):
        cc=S+d*(.0+.075*i)*k*U1+up*(.035-.012*i)*U1;r=np.array((.125,.135,.1))*k*U1*(1-.08*i);nn=d*.35+up;nn/=np.linalg.norm(nn)
        f=lambda Q,cc=cc,r=r,nn=nn:np.maximum(np.abs(ell(Q,cc,r))-.008,-((Q-cc)@nn)+.01)
        part('pd%d%d'%(side,i),f,*around(cc,r.max()+.03),col,'metal',h=.006,tris=420,rigid=nb if i else 'chest')
        f2=lambda Q,cc=cc,r=r,nn=nn:np.maximum(np.abs(ell(Q,cc,r+.004))-.007,np.abs((Q-cc)@nn-.016)-.007)
        part('pe%d%d'%(side,i),f2,*around(cc,r.max()+.03),edge,'metal',h=.005,tris=260,rigid=nb if i else 'chest')
def bracer(side,col,glow=None,t=(.2,.9),th=.013,n='br'):
    a,b=(EL,WL) if side>0 else (ER,WR);nb='farL' if side>0 else 'farR';kd=kdb(nb,'hanL' if side>0 else 'hanR')
    f=lambda Q:np.maximum(SH(kd,th)(Q),slab(Q,a,b,*t))
    lo=np.minimum(a,b)-.12;hi=np.maximum(a,b)+.12;part(n+str(side),f,lo,hi,col,'metal',h=.006,tris=500,rigid=nb)
    if glow is not None:
        ax=(b-a)/np.linalg.norm(b-a);out=np.cross(ax,V(0,1,0))*(1 if side>0 else -1);out=out/np.linalg.norm(out)*(1 if out[2]>0 else -1)
        f2=lambda Q:np.maximum(SH(kd,th+.006)(Q),np.maximum(slab(Q,a,b,t[0]+.12,t[1]-.12),.02-np.abs(0)+np.linalg.norm(np.cross(Q-a,ax),axis=-1)*0+ (np.abs((Q-a)@np.cross(ax,out))-.012)))+1e3*(((Q-a)@out)<0)
        part(n+'g'+str(side),f2,lo,hi,glow,'glow',h=.005,tris=120,rigid=nb,ao=False)
def greave(side,col,knee):
    m=np.array([side,1,1.]);a=KL*m;b=AL*m;nb='shiL' if side>0 else 'shiR';kd=kdb(nb,'thiL' if side>0 else 'thiR')
    f=lambda Q:np.maximum(np.maximum(SH(kd,.014)(Q),slab(Q,a,b,.08,.8)),Q[...,1]-a[1]-.0)
    lo=np.minimum(a,b)-.14;hi=np.maximum(a,b)+.14;part('gv%d'%side,f,lo,hi,col,'metal',h=.006,tris=420,rigid=nb)
    q,_=kd.query(a+V(0,-.3,0));kc=a+V(0,-.3+q-.0,0.01)
    part('kn%d'%side,lambda Q:ell(Q,kc,(.06*U1,.03,.065*U1)),*around(kc,.09),knee,'metal',h=.005,tris=160,rigid=nb)
def cape(col,inner,zb,r0=None,flare=.32,amax=115,zt=None,side=0,hem=.05,n='cape',bones=('chest','spine','hips'),folds=9):
    zt=SL[2]+.1*U1 if zt is None else zt;yc=c[1];r0=(max(yb(SL[2]-.02,.2)-yc,xw(SL[2]-.05))+.035) if r0 is None else r0
    def f(Q):
        x=Q[...,0];y=Q[...,1]-yc;a=np.arctan2(x,y);r=np.sqrt(x*x+y*y);z=Q[...,2];k=np.clip((zt-z)/(zt-zb),0,1)
        rr=r0+(zt-z)*flare+.016*np.sin(a*folds)*k;d=np.abs(r-rr)-.008
        lim=np.abs(np.degrees(a)-side)-amax+25*k
        return np.maximum(np.maximum(d,lim*.004),np.maximum(z-zt,zb+hem*np.abs(np.sin(a*folds*.5))-z))
    R=r0+(zt-zb)*flare+.06;part(n,f,(-R,yc-R,zb-.02),(R,yc+R,zt+.02),lambda v:np.where((np.sqrt(v[:,0]**2+(v[:,1]-yc)**2)<r0+(zt-v[:,2])*flare+.016*np.sin(np.arctan2(v[:,0],v[:,1]-yc)*folds)*np.clip((zt-v[:,2])/(zt-zb),0,1))[:,None],inner,col),'cloth',h=.009,tris=1500,bones=list(bones),pw=3)
def mantle(col,trim=None,drop=.16,t=.03):
    kd=cKDTree(vs('hips','spine','chest','uarL','uarR'));z0=SL[2]-drop*U1
    def f(Q):
        r=np.sqrt(Q[...,0]**2+(Q[...,1]-c[1])**2);return np.maximum(SH(kd,t)(Q),z0+.1*np.cos(np.arctan2(Q[...,0],Q[...,1])*6)*.25-Q[...,2]+ .0*r)
    part('mantle',f,(-SL[0]-.2,-.42,z0-.05),(SL[0]+.2,.42,SL[2]+.22),col,'cloth',h=.008,tris=1400,bones=['chest','uarL','uarR'],pw=3)
    if trim is not None:
        g=lambda Q:np.maximum(SH(kd,t+.008)(Q),np.abs(Q[...,2]-z0-.1*np.cos(np.arctan2(Q[...,0],Q[...,1])*6)*.25-.02)-.016)
        part('mtrim',g,(-SL[0]-.2,-.42,z0-.05),(SL[0]+.2,.42,z0+.1),trim,'metal',h=.007,tris=600,bones=['chest','uarL','uarR'],pw=3)
def collar(col,r=.05):
    z=SL[2]+.1*U1;kd=KT
    def f(Q):
        d=np.maximum(SH(KA,r)(Q),np.abs(Q[...,2]-z)-r*.9);q=Q;return np.maximum(d,np.abs(Q[...,0])-SL[0]*.8)-.012*np.sin(q[...,0]*70)*np.sin(q[...,1]*70+1)*np.sin(q[...,2]*70+2)
    part('collar',f,(-.3,-.4,z-.1),(.3,.4,z+.1),col,'fur',h=.008,tris=900,bones=['chest'])
def goggles(band,frame,lens):
    z=EZ+.1*U1
    f=lambda Q:np.maximum(SH(KH,.011)(Q),np.abs(Q[...,2]-z-.25*(Q[...,1]-hd[1]))-.02)
    part('gband',f,(-.36,-.45,z-.14),(.36,.4,z+.14),band,'cloth',h=.007,tris=500,rigid='head')
    pts=[]
    for sgn in (1,-1):
        cand=vs('head');m=(np.abs(cand[:,2]-z+.25*(.2))<.03)&(np.abs(cand[:,0]-sgn*EX)<.03);y=cand[m,1].min() if m.any() else hd[1]-.2;pts.append(V(sgn*EX,y-.012,z-.25*(hd[1]-y)))
    part('gframe',lambda Q:U(*[box(Q,p,(.05*U1,.022,.036*U1),.022) for p in pts],box(Q,(pts[0]+pts[1])/2,(EX,.012,.012),.008)),*around((pts[0]+pts[1])/2,.16),frame,'gloss',h=.005,tris=420,rigid='head')
    part('glens',lambda Q:U(*[box(Q,p+V(0,-.012,0),(.038*U1,.016,.025*U1),.016) for p in pts]),*around((pts[0]+pts[1])/2,.16),lens,'glow',h=.004,tris=200,rigid='head',ao=False)
def back(z): return V(0,yb(z,.1),z)
def crystal(n,p,r,col,bone='chest',st=(1,1,1.7)): part(n,lambda Q:octa(Q,p,r,st),*around(p,r*2.2),col,'glow',h=r/7,tris=60,rigid=bone,flat=True,smooth=0,ao=False)
# ---- 색 ----
WHT=H('#eef3fa');CHAR=H('#2a2f3d');STEEL=H('#8f9bb0');DSTEEL=H('#4a5468');GOLDc=H('#e8b84a');CY=H('#7ff3ff');LEATH=H('#6a4a35');BONE=H('#f3ead8')
if kit=='ranger':     # 서리 슬링보우: 긴 망토 사냥꾼
    TE=H('#1f6f6a');TD=H('#134a4a')
    mantle(TE,GOLDc,drop=.13);cape(TE,TD,zb=KL[2]+.02,flare=.2,amax=95,side=0)
    belt(LEATH,GOLDc);pouch(-55,h[2]+.02*U1,LEATH,TD);pouch(60,h[2]+.02*U1,LEATH,TD)
    bracer(1,LEATH,CY);goggles(CHAR,DSTEEL,H('#ffb347'))
    b=back(c[2]+.08);a0=b+V(.16*U1,.075,-.26*U1);a1=b+V(-.13*U1,.075,.3*U1);ax=(a1-a0)/np.linalg.norm(a1-a0)
    part('quiver',lambda Q:np.maximum(cone(Q,a0,a1,.05,.058)-.004,-cone(Q,a1-ax*.06,a1+ax*.1,.048)),np.minimum(a0,a1)-.1,np.maximum(a0,a1)+.1,LEATH,'cloth',h=.006,tris=400,rigid='chest')
    part('qring',lambda Q:U(*[np.maximum(np.abs(cone(Q,a0,a1,.055,.063))-.004,np.abs((Q-a0)@ax-t)-.012) for t in (.06,.5*np.linalg.norm(a1-a0),np.linalg.norm(a1-a0)-.03)]),np.minimum(a0,a1)-.1,np.maximum(a0,a1)+.1,GOLDc,'metal',h=.005,tris=300,rigid='chest')
    for i,(ox,l) in enumerate(((-.018,.13),(.02,.17),(.0,.09))):
        side=np.cross(ax,V(0,1,0));p0=a1+side*ox;crystal('bolt%d'%i,p0+ax*l,.02,CY,st=(1,1,1));part('bs%d'%i,lambda Q,p0=p0,l=l:cone(Q,p0-ax*.05,p0+ax*l,.008),*around(p0+ax*l*.5,.16),BONE,'wood',h=.004,tris=40,rigid='chest')
if kit=='vanguard':   # 제설 글레이브: 앞장서는 방패 역
    RD=H('#b8322e')
    plate(STEEL,GOLDc);pauldron(1,STEEL,GOLDc,3,1.12);pauldron(-1,DSTEEL,GOLDc,1,.85)
    belt(CHAR,GOLDc,w=.036)
    for a in (-38,38,-150,150):
        p,d=onb(a,h[2]+.0);R=rot('z',a);cc=p+d*.02+V(0,0,-.075*U1)
        part('fauld%d'%a,lambda Q,cc=cc,R=R:box(Q,cc,(.075*U1,.012,.1*U1),.012,R)+.25*np.maximum(-(Q[...,2]-cc[2])-.02,0)*np.abs(((Q-cc)@R)[...,0]),*around(cc,.15),STEEL if abs(a)<90 else DSTEEL,'metal',h=.006,tris=180,rigid='hips')
    for sd in (1,-1):greave(sd,STEEL,GOLDc);bracer(sd,DSTEEL,CY if sd>0 else None)
    cape(RD,H('#7a1f22'),zb=h[2]-.12*U1,flare=.22,amax=70,side=0,hem=.07,folds=7)
    collar(BONE,.04)
    crystal('core',V(0,yf(c[2]+.06)-.03,c[2]+.06),.032,CY)
if kit=='gunner':     # 눈보라 카빈: 사수
    YL=H('#f2b824');OD=H('#3a4352')
    rig(OD,CHAR)
    for a in (-34,-11,12,35):pouch(a,s[2]+.1*U1,CHAR,YL,(.036,.024,.05),'spine','mag')
    belt(CHAR,YL);pouch(78,h[2]+.0,OD,CHAR,(.05,.03,.06))
    p,d=onb(-80,TL[2]-.06*U1);part('holster',lambda Q:box(Q,p+d*.04+V(0,0,-.05),(.03,.045,.085*U1),.014,rot('z',-80)),*around(p+d*.04+V(0,0,-.05),.15),CHAR,'cloth',h=.006,tris=220,rigid='thiR')
    goggles(CHAR,OD,CY)
    b=back(c[2]+.06)+V(0,.085,0)
    part('pack',lambda Q:su(box(Q,b,(.13*U1,.06,.17*U1),.03),box(Q,b+V(0,.05,-.06*U1),(.09*U1,.03,.07*U1),.02),.02),*around(b,.26),OD,'cloth',h=.007,tris=600,rigid='chest')
    for sgn in (1,-1):
        t=b+V(sgn*.16*U1,.0,-.01);part('tank%d'%sgn,lambda Q,t=t:cone(Q,t+V(0,0,-.13*U1),t+V(0,0,.13*U1),.045)-.006,*around(t,.2),WHT,'gloss',h=.006,tris=260,rigid='chest')
        part('tcap%d'%sgn,lambda Q,t=t:U(cone(Q,t+V(0,0,.13*U1),t+V(0,0,.17*U1),.03,.02),torus(Q,t+V(0,0,-.05),.052,.01)),*around(t,.2),YL,'metal',h=.005,tris=160,rigid='chest')
        crystal('tg%d'%sgn,t+V(0,.052,.03),.016,CY,st=(1,.6,2.2))
    for sd in (1,-1):
        m=np.array([sd,1,1.]);kd=kdb('shiL' if sd>0 else 'shiR','thiL' if sd>0 else 'thiR');a=KL*m;q,_=kd.query(a+V(0,-.3,0));kc=a+V(0,-.3+q,.01)
        part('kp%d'%sd,lambda Q,kc=kc:box(Q,kc,(.06*U1,.028,.07*U1),.025),*around(kc,.1),CHAR,'cloth',h=.005,tris=160,rigid='shiL' if sd>0 else 'shiR')
    bracer(1,OD,YL,t=(.35,.9));bracer(-1,OD,None,t=(.35,.9))
if kit=='mage':       # 빙정 지팡이: 긴 로브 술사
    VI=H('#4a3f9a');VD=H('#2c2666');IC=H('#cfe6ff')
    cape(VI,VD,zb=AL[2]+.12,flare=.17,amax=118,side=0,hem=.06,folds=11);mantle(IC,GOLDc,drop=.1,t=.034);collar(WHT,.055)
    belt(GOLDc,CY,w=.022)
    p,d=onb(0,h[2]+.07*U1);cc=p+d*.012+V(0,0,-.2*U1)
    part('tabard',lambda Q:np.maximum(box(Q,cc,(.075*U1,.012,.2*U1),.01)+.3*np.maximum(-(Q[...,2]-cc[2])-.12*U1,0)*(.075*U1-np.abs(Q[...,0]))*0,-( .0)+ (cc[2]-.2*U1+np.abs(Q[...,0])*.7-Q[...,2])),*around(cc,.26),VD,'cloth',h=.006,tris=260,bones=['hips','thiL','thiR'],pw=3)
    part('tabrune',lambda Q:U(octa(Q,cc+V(0,-.014,.06),.03,(1,.3,1.5)),octa(Q,cc+V(0,-.014,-.04),.02,(1,.3,1.5))),*around(cc,.2),CY,'glow',h=.004,tris=80,rigid='hips',flat=True,smooth=0,ao=False)
    for sd in (1,-1):
        bracer(sd,GOLDc,CY,t=(.45,.9),th=.011)
        S=(SL if sd>0 else SR)+V(sd*.02,0,.075*U1);crystal('sh%d'%sd,S,.034*U1,CY,bone='chest',st=(1,1,1.9))
    for i,(ox,oz,r) in enumerate(((.33,.25,.03),(-.36,.12,.022),(.28,-.05,.018))):crystal('fl%d'%i,c+V(ox*U1,.12,oz*U1),r,CY,st=(1,1,2))
if kit=='scout':      # 룬 눈구슬: 던지는 척후
    OR=H('#e8742a');OD=H('#8a3d16')
    f=lambda Q:np.maximum(SH(KT,.02)(Q),np.abs((Q[...,2]-s[2]-.12*U1)-.95*Q[...,0])-.03)
    part('bando',f,(-.36,-.42,h[2]-.05),(.36,.42,SL[2]+.16),LEATH,'cloth',bones=BT,tris=700)
    for i,x in enumerate((-.1,.0,.1)):
        z=s[2]+.12*U1+.95*x*U1;p=V(x*U1,yf(z,.2*U1) if False else 0,z);m=(np.abs(TOR[:,2]-z)<.02)&(np.abs(TOR[:,0]-x*U1)<.02);p[1]=TOR[m,1].min()-.035
        part('orb%d'%i,lambda Q,p=p:ell(Q,p,(.042,.042,.042)),*around(p,.07),WHT,'snow',h=.005,tris=120,rigid='chest' if z>(s[2]+c[2])/2 else 'spine')
        part('orbr%d'%i,lambda Q,p=p:torus(Q,p,.043,.007,0),*around(p,.07),CY,'glow',h=.004,tris=80,rigid='chest' if z>(s[2]+c[2])/2 else 'spine',ao=False)
    belt(CHAR,OR);pouch(70,h[2]+.0,LEATH,OR,(.06,.035,.065));pouch(-150,h[2]+.0,LEATH,OR)
    bracer(-1,DSTEEL,CY,t=(.1,.95),th=.02,n='gaunt');pauldron(-1,DSTEEL,OR,2,.8)
    goggles(CHAR,OR,CY)
    # 긴 목도리: 목에 두르고 뒤로 길게
    z=SL[2]+.1*U1
    part('scarf',lambda Q:np.maximum(SH(KA,.04)(Q),np.maximum(np.abs(Q[...,2]-z)-.045,np.abs(Q[...,0])-SL[0]*.75))-.003*np.sin(Q[...,2]*150),(-.3,-.4,z-.1),(.3,.4,z+.1),OR,'cloth',h=.008,tris=700,bones=['chest'])
    b=back(z)+V(.06,.03,0)
    def tail(Q):
        q=Q-b;t=np.clip(q[...,1]/.5,0,1);zc=-.05*t+.05*np.sin(t*5);return np.maximum(np.maximum(np.abs(q[...,2]-zc)-.05*(1-.3*t),np.abs(q[...,0]-.05*np.sin(t*4))-.012),np.maximum(-q[...,1],q[...,1]-.5))
    part('scarft',tail,b-V(.12,.02,.14),b+V(.12,.52,.14),lambda v:np.where((np.sin((v[:,1]-b[1])*40)>.6)[:,None],WHT,OR),'cloth',h=.007,tris=400,rigid='chest')
C.build();C.export('out/gear/%s.glb'%C.name)
