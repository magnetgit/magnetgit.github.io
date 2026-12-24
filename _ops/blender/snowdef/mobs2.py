# 몹 2차(그림체 기준에 맞춘 다듬기): 주인공 동물과 나란히 세워도 밀리지 않게 얼굴·손발·얼음 갑옷을 더 만든다. 색 규칙: 차가운 색만, 빛은 청록
import sys;sys.argv=sys.argv[:1]+[(sys.argv[1] if len(sys.argv)>1 else '')+'_'];sys.path.insert(0,'.')
from mobs import *
who=sys.argv[1][:-1]
NAVY=H('#27356e');SK0=H('#34509c');SK1=H('#86b8f0');VIO=H('#3b3a78')
def octa(P,c,r,st=(1,1,1.6)): q=np.abs(P-np.array(c,float))/np.array(st,float);return (q.sum(-1)-r)*.577
def claws(Q,base,dirs,l,r): return U(*[cone(Q,base,base+np.array(d,float)*l,r,.004) for d in dirs])
def biped_clips2(C,L=.7,amp=1,heavy=0,arm=1,hand='R'):
    # 2차 동작: 모든 동작이 서 있는 자세에서 시작해 서 있는 자세로 돌아오고(쓰러짐 제외), 준비 -> 치기 -> 끝 동작이 온몸으로 이어진다
    o='L' if hand=='R' else 'R';sg=-1 if hand=='R' else 1;hz=C.hipz;hv=1+heavy*.35
    def add(P,n,v):
        a=P.get(n,(0,0,0));P[n]=tuple(np.array(a,float)+np.array(v,float))
    def rest(t=0):
        b=S(t*tau/2.4);b2=S(t*tau/2.4-.6);w=S(t*tau/4.8)
        P={'hips':(2+heavy*4,0,1.5*w),'hips@':(.008*w,0,.006*b-.004),'spine':(1.5*b,0,-1*w),'chest':(2.5*b,0,-1.5*w),'head':(-3*b2,0,3*S(t*tau/4.8-.8))}
        for s,n in ((1,'L'),(-1,'R')):
            P['uarm.'+n]=(4*b2-heavy*8,s*(6+3*b2)*(1-heavy*.5),0);P['farm.'+n]=(-14-4*b2,0,0);P['hand.'+n]=(0,0,s*3*b2);P['thigh.'+n]=(-3-heavy*4,0,-s*1.5*w);P['shin.'+n]=(6+heavy*8,0,0);P['foot.'+n]=(-3-heavy*4,0,0)
        P['tail']=(6*b2,0,8*w);return P
    C.clip('idle',4.8,rest)
    def move(t):
        p=t/L*tau;a=S(p);c=Cc(p);al=S(p-.55);P={'hips':(8+heavy*6,3*a,4*a),'hips@':(.012*a,0,.022*abs(c)-.03),'spine':(3,0,-5*a),'chest':(5,-2*a,-9*a),'head':(-8,2*a,5*al),'tail':(10*abs(c),0,14*al)}
        for s,n in ((1,'L'),(-1,'R')):
            ph=a*s;lift=max(0,c*s);P['thigh.'+n]=(-34*amp*ph-8,0,0);P['shin.'+n]=(14+46*amp*lift*(1 if ph<.3 else .5),0,0);P['foot.'+n]=(-12*ph+10*lift,0,0)
            P['uarm.'+n]=(30*amp*arm*al*s-heavy*10,s*(10+4*abs(al))*(1-heavy*.5),0);P['farm.'+n]=(-28-14*al*s,0,0);P['hand.'+n]=(-8*al*s,0,0)
        return P
    C.clip('move',L,move)
    def blend(d,t): 
        P=rest(t)
        for n,v in d.items():add(P,n,v)
        return P
    def attack(t):
        T=1.15*hv;u=t/T;k=lambda ks:kf(u,ks)
        w=k([(0,0),(.32,1),(.44,.2),(.5,0),(1,0)]);st=k([(0,0),(.34,0),(.46,1),(.6,1),(.78,.35),(1,0)]);fo=k([(0,0),(.46,0),(.62,1),(.8,.4),(1,0)]);hd=k([(0,0),(.38,0),(.52,1),(.68,1),(1,0)])
        d={'hips@':(0,.05*w-.13*st,-.035*w-.05*st),'hips':(-4*w+10*st,0,sg*(-10*w+14*st)),'spine':(-6*w+10*st,0,sg*(-10*w+12*st+4*fo)),'chest':(-10*w+16*st,0,sg*(-18*w+22*st+12*fo)),'head':(6*w-6*hd,0,sg*(12*w-14*hd)),'tail':(-20*w+30*fo,0,sg*20*fo)}
        d['uarm.'+hand]=(-150*w-58*st+25*fo,sg*(-30*w-10*st+35*fo),0);d['farm.'+hand]=(-55*w+6*st+4*fo,0,0);d['hand.'+hand]=(-20*w+25*st,0,0)
        d['uarm.'+o]=(-45*w+30*st+10*fo,-sg*(18*w+22*st),0);d['farm.'+o]=(-25*w-20*st,0,0)
        d['thigh.'+o]=(8*w-42*st,0,0);d['shin.'+o]=(10*w+34*st,0,0);d['foot.'+o]=(-6*st,0,0)
        d['thigh.'+hand]=(-14*w+22*st,0,0);d['shin.'+hand]=(26*w+8*st,0,0);d['foot.'+hand]=(-10*w+18*st,0,0)
        return blend(d,t)
    C.clip('attack',1.15*hv,attack,False)
    def hit(t):
        T=.5*hv;u=t/T;k=lambda ks:kf(u,ks)
        a=k([(0,0),(.14,1),(.4,.25),(.62,-.18),(.82,.05),(1,0)]);h=k([(0,0),(.1,-.4),(.26,1),(.52,.1),(.74,-.15),(1,0)]);s2=k([(0,0),(.2,1),(.55,.8),(1,0)])
        d={'hips@':(.0,.07*s2,-.02*a),'hips':(-6*a,0,-sg*5*a),'spine':(-9*a,0,-sg*4*a),'chest':(-16*a,0,-sg*10*a),'head':(-20*h,0,-sg*8*h),'tail':(25*h,0,0)}
        for s,n in ((1,'L'),(-1,'R')):d['uarm.'+n]=(-28*h,s*26*a,0);d['farm.'+n]=(-18*a,0,0)
        d['thigh.'+hand]=(20*s2,0,0);d['shin.'+hand]=(16*s2,0,0);d['thigh.'+o]=(-10*s2,0,0);d['shin.'+o]=(10*s2,0,0)
        return blend(d,t)
    C.clip('hit',.5*hv,hit,False)
    def down(t):
        T=1.7*hv;u=t/T;k=lambda ks:kf(u,ks)
        a=k([(0,0),(.1,1),(.24,.5),(1,.5)]);kn=k([(0,0),(.2,0),(.46,1),(1,1)]);fl=k([(0,0),(.38,0),(.66,1.06),(.76,.95),(.86,1.0),(1,1)]);hd=k([(0,0),(.08,-.3),(.2,1),(.4,.3),(.7,1.2),(.84,.8),(1,1)]);ar=k([(0,0),(.12,1),(.4,.5),(.7,1.3),(.86,.9),(1,1)])
        r=1-fl;P=rest(t*r)
        for n in list(P):P[n]=tuple(np.array(P[n],float)*(1-.7*fl))
        d={'hips@':(0,.08*a+.16*fl,-.42*hz*kn-.38*hz*fl),'hips':(-8*a+12*kn-82*fl,0,sg*6*kn),'spine':(-8*a+14*kn-10*fl,0,0),'chest':(-14*a+18*kn-12*fl,0,sg*8*kn),'head':(-16*hd,0,sg*14*kn),'tail':(30*ar,0,0)}
        for s,n in ((1,'L'),(-1,'R')):
            d['uarm.'+n]=(-25*a+10*kn-55*fl,s*(22*a+50*fl*ar),0);d['farm.'+n]=(-20*kn-10*ar,0,0);d['hand.'+n]=(0,0,s*20*fl)
            d['thigh.'+n]=(-48*kn+30*fl-s*sg*8*a,0,s*10*fl);d['shin.'+n]=(86*kn-58*fl,0,0);d['foot.'+n]=(-20*kn+35*fl,0,0)
        for n,v in d.items():add(P,n,v)
        return P
    C.clip('down',1.7*hv,down,False)
BSH2=[('idle',0,0),('idle',0,145),('move',.2*.5,60),('attack',.36,30),('attack',.6,30),('attack',.78,30),('hit',.12,30),('down',.75,30),('down',1.6,30)]
if who=='imp':   # 서리꼬마 2차: 서리 고블린
    J,K=biped(hip=.46,sp=.56,ch=.68,nk=.82,hd=.87,shw=.19,shz=.775,arm=(.2,.2),adeg=38,hipw=.09,kn=.25,an=.06)
    SH,EL,WR,HP,KN,AN,D=[K[k] for k in 'SH EL WR HP KN AN D'.split()];J['tail']=(V(0,.14,.46),'hips');J['earL']=(V(.18,0,1.02),'head');J['earR']=(V(-.18,0,1.02),'head')
    C=Char('imp2',J,.68);C.hipz=.46;HC=V(0,-.02,1.0);k=.68
    def head(P):
        Q=sym(P);d=ell(P,HC,(.2,.21,.175));d=su(d,ell(P,(0,-.15,.93),(.125,.12,.085)),.05)          # 주둥이
        d=su(d,ell(Q,(.085,-.19,1.045),(.095,.045,.032),rot('y',-18)),.025)                           # 눈두덩
        d=su(d,cone(P,(0,-.22,.975),(0,-.34,.94),.04,.012),.03)                                        # 뾰족 코
        d=su(d,cone(Q,(.15,-.03,.93),(.27,-.02,.86),.05,.008),.03)                                     # 볼 가시
        d=su(d,cone(P,(0,-.17,.86),(0,-.21,.77),.045,.008),.03)                                        # 턱 가시
        return ss(d,ell(Q,(.085,-.2,1.0),(.06,.04,.03),rot('y',-18)),.015)                             # 눈구멍
    def ear(P):
        Q=sym(P);d=cone(Q,(.17,.0,1.02),(.47,.1,1.17),.085,.006);q=Q-V(.17,0,1.02);return np.maximum(d,np.abs(q[...,1]-.33*q[...,0])-.022)-.004
    def body(P):
        Q=sym(P);d=su(ell(P,(0,.01,.71),(.175,.125,.13)),ell(P,(0,-.01,.56),(.125,.105,.12)),.06);d=su(d,cone(P,(0,0,.8),(0,-.01,.9),.055),.04)
        d=su(d,ell(Q,(.075,-.09,.73),(.075,.04,.06)),.03)                                              # 가슴
        a=su(cone(Q,SH,EL,.05,.042),cone(Q,EL,WR,.052,.06),.02);d=su(d,a,.035)
        l=su(cone(Q,HP,KN,.075,.052),cone(Q,KN,AN,.05,.04),.02);d=su(d,l,.04)
        return d-.004*np.sin(P[...,2]*90)*ssm(.5,.6,P[...,2])*ssm(.05,.0,np.abs(P[...,0])-.02)*(P[...,1]<0) # 갈비 결
    SD=np.cross(V(0,1,0),D)
    def hands(P):
        Q=sym(P);c=WR+D*.05;d=ell(Q,c,(.06,.045,.07))
        return su(d,claws(Q,c+D*.03,[D*.9+V(0,-.45,0),D,D*.9+V(0,.45,0),D*.3+V(0,-.9,0)],.12,.022),.012)
    def feet(P):
        Q=sym(P);c=AN+V(0,-.04,-.025);d=ell(Q,c,(.06,.1,.04));d=su(d,claws(Q,c+V(0,-.06,-.005),[V(.45,-.9,0),V(0,-1,0),V(-.45,-.9,0)],.11,.026),.012)
        return np.maximum(su(d,cone(Q,c+V(0,.05,0),c+V(0,.13,.01),.03,.006),.01),-P[...,2]+.002)
    def tips(P):
        Q=sym(P);c=WR+D*.08;f=AN+V(0,-.1,-.03)
        return U(*[cone(Q,c+np.array(d)*.085,c+np.array(d)*.15,.012,.002) for d in (D*.9+V(0,-.45,0),D,D*.9+V(0,.45,0),D*.3+V(0,-.9,0))],*[cone(Q,f+np.array(d)*.07,f+np.array(d)*.13,.014,.002) for d in (V(.45,-.9,0),V(0,-1,0),V(-.45,-.9,0))])
    def mohawk(P): return U(*[spike(P,(0,y,z),(0,y+dy,z+dz),r) for y,z,dy,dz,r in ((-.12,1.14,-.06,.2,.05),(-.03,1.17,.03,.3,.065),(.07,1.15,.12,.26,.06),(.15,1.08,.2,.16,.05),(.19,.99,.2,.05,.04))])
    def ruff(P): return fur(P,torus(P,(0,.01,.845),.105,.055),.014,60)
    def shards(P):
        Q=sym(P);pl=np.maximum(np.abs(ell(Q,SH+V(.01,0,.02),(.1,.095,.075)))-.012,-(Q-SH)@V(.5,0,.85)+.005)
        sp=U(spike(Q,SH+V(.0,0,.05),SH+V(.1,.02,.3),.045),spike(Q,SH+V(.05,.03,.04),SH+V(.24,.08,.18),.035),spike(Q,SH+V(.02,-.04,.04),SH+V(.12,-.1,.2),.03))
        return np.minimum(pl,sp)
    def bracer(P):
        Q=sym(P);m=(EL+WR)/2;d=np.maximum(np.abs(cone(Q,EL,WR,.058,.066)-.012)-.011,np.abs((Q-m)@D)-.065);return np.minimum(d,spike(Q,m+SD*.05+V(0,.03,0),m+SD*.2-D*.1+V(0,.06,0),.035))
    def spine(P): return U(*[spike(P,(0,.11,z),(0,.26,z+.1),r) for z,r in ((.78,.04),(.68,.045),(.58,.035))])
    def cloth(P):
        r=np.sqrt(P[...,0]**2+P[...,1]**2);a=np.arctan2(P[...,0],P[...,1]);z=P[...,2];rr=.135+(.5-z)*.25;hem=.3+.05*np.abs(np.sin(a*3.5))+.06*(np.abs(P[...,0])>.1)
        return np.maximum(np.abs(r-rr)-.009,np.maximum(z-.5,hem-z))
    def beltf(P): return U(torus(P,(0,0,.495),.137,.02),*[spike(P,(.14*S(a),-.14*Cc(a),.49),(.17*S(a),-.17*Cc(a),.4),.02) for a in np.radians((-50,-25,0,25,50,130,180,230))])
    def tailf(P): return su(cone(P,(0,.1,.47),(0,.3,.42),.04,.025),cone(P,(0,.3,.42),(0,.42,.56),.025,.012),.02)
    sk=lambda v:(SK0*(1-ssm(.2*k,1.0*k,v[:,2]))[:,None]+SK1*ssm(.2*k,1.0*k,v[:,2])[:,None])*(1-.18*ssm(-.02,.06,v[:,1]))[:,None]
    C.part('head',head,(-.3,-.38,.74),(.3,.22,1.2),.005,2600,sk,'skin',rigid='head')
    C.part('ears',ear,(-.5,-.06,.9),(.5,.16,1.24),.005,700,lambda v:sk(v)*np.where((v[:,1]<.02*k)[:,None],np.array([.8,.85,1.15]),1),'skin',bones=['head','earL','earR'])
    BB=['hips','spine','chest','neck','uarm.L','farm.L','uarm.R','farm.R','thigh.L','shin.L','thigh.R','shin.R']
    C.part('body',body,(-.5,-.2,.03),(.5,.2,.93),.005,3000,sk,'skin',bones=BB)
    C.part('hands',hands,(-.58,-.2,.2),(.58,.16,.6),.004,900,SK0*.85,'skin',bones=['hand.L','hand.R'])
    C.part('feet',feet,(-.24,-.3,0),(.24,.14,.12),.004,800,SK0*.85,'skin',bones=['foot.L','foot.R'])
    C.part('tips',tips,(-.6,-.34,0),(.6,.18,.6),.003,500,ICE,'ice',bones=['hand.L','hand.R','foot.L','foot.R'],flat=True,smooth=0,ao=False)
    C.part('mohawk',mohawk,(-.08,-.22,.95),(.08,.42,1.5),.005,600,facet(ICE),'ice',rigid='head',flat=True,smooth=0)
    C.part('ruff',ruff,(-.2,-.18,.76),(.2,.2,.93),.006,900,SNOW,'fur',bones=['chest','neck'])
    C.part('shards',shards,(-.48,-.16,.7),(.48,.16,1.12),.005,900,facet(ICE),'ice',bones=['chest','uarm.L','uarm.R'],flat=True,smooth=0)
    C.part('bracer',bracer,(-.62,-.12,.34),(.62,.16,.7),.005,700,facet(H('#c8f4ff')),'ice',bones=['farm.L','farm.R'],flat=True,smooth=0)
    C.part('spine',spine,(-.06,.06,.52),(.06,.3,.92),.005,300,facet(ICE),'ice',bones=['spine','chest'],flat=True,smooth=0)
    C.part('cloth',cloth,(-.3,-.3,.28),(.3,.3,.52),.006,900,lambda v:np.where((v[:,2]<.36*k)[:,None],PURP,VIO),'cloth',bones=['hips','thigh.L','thigh.R'],pw=3)
    C.part('belt',beltf,(-.2,-.2,.38),(.2,.2,.53),.005,600,facet(H('#c8f4ff')),'ice',rigid='hips',flat=True,smooth=0)
    C.part('tail',tailf,(-.06,.06,.36),(.06,.46,.6),.005,300,SK0,'skin',bones=['hips','tail'])
    C.part('core',lambda P:octa(P,(0,-.125,.72),.04,(1,.5,1.5)),(-.06,-.17,.63),(.06,-.08,.81),.004,60,EYE,'glow',rigid='chest',flat=True,smooth=0,ao=False)
    # 얼음 단검(오른손)
    hp=(WR+D*.06)*np.array([-1,1,1]);fw=V(0,-1,0)
    C.part('dagger',lambda P:U(spike(P,hp+fw*.05,hp+fw*.42+V(0,0,.05),.045),cone(P,hp-fw*.07,hp+fw*.05,.02),np.maximum(cone(P,hp+fw*.05,hp+fw*.07,.06),np.abs(P[...,0]-hp[0])-.02)),tuple(hp-V(.1,.46,.1)),tuple(hp+V(.1,.1,.12)),.004,300,lambda v:np.where((v[:,1]>(hp[1]-.06)*k)[:,None],NAVY,H('#c8f4ff')),'ice',rigid='hand.R',flat=True,smooth=0)
    for s in (1,-1):
        v,f=ondisc(head,.085*s,1.0,.05,.022,.004,14,.3);v=[np.array(p)+V(0,0,0) for p in v];C.raw('eye%d'%s,v,f,H('#c8fbff'),'glow',rigid='head')
        v,f=ondisc(head,.075*s,1.0,.012,.02,.012,8,.3);C.raw('pu%d'%s,v,f,DARK,'gloss',rigid='head')
    v,f=ondisc(head,0,.895,.1,.022,.003,14,.15);C.raw('mouth',v,f,DARK,'skin',rigid='head')
    for x,up in ((-.07,1),(-.03,-1),(.03,-1),(.07,1)):
        y=surf(head,x,.895);C.part('fang%d'%int(x*100),lambda P,x=x,y=y,up=up:spike(P,(x,y-.004,.895-.02*up),(x,y-.012,.895+.035*up),.013),(x-.03,y-.04,.84),(x+.03,y+.02,.95),.003,40,SNOW,'gloss',rigid='head',ao=False)
    C.mk=lambda:biped_clips2(C,.5,1.1);done(C,BSH2,res=(2700,560))
INKB=H('#1b2348');PALE=H('#d9ecff')
def wedge(P,c,h,R=None,taper=(0,0),rd=.012):
    # 아래로 갈수록 좁아지는 판(taper: x,y 쪽 좁아지는 정도)
    q=P-np.array(c,float)
    if R is not None:q=q@R
    k=(q[...,2]/h[2]);hx=h[0]*(1+taper[0]*k);hy=h[1]*(1+taper[1]*k);return np.maximum(np.maximum(np.abs(q[...,0])-hx,np.abs(q[...,1])-hy),np.abs(q[...,2])-h[2])-rd*0
if who=='golem':   # 얼음 골렘 2차: 서리 기사
    J,K=biped(hip=.56,sp=.68,ch=.82,nk=1.04,hd=1.08,shw=.3,shz=1.0,arm=(.24,.26),adeg=16,hipw=.11,kn=.31,an=.07)
    SH,EL,WR,HP,KN,AN,D=[K[k] for k in 'SH EL WR HP KN AN D'.split()];C=Char('golem2',J,1.6);C.hipz=.56;k=1.6
    ic=lambda v:np.clip((ICD*(1-ssm(.1,1.9,v[:,2]))[:,None]+PALE*ssm(.1,1.9,v[:,2])[:,None])*(1+.1*np.sin(v[:,0]*23+v[:,1]*31+v[:,2]*17))[:,None],0,1)
    def frame(P):
        Q=sym(P);d=su(ell(P,(0,0,0.86),(.17,.12,0.15)),ell(P,(0,0,0.68),(.1,.085,0.11)),.05);d=su(d,box(P,(0,0,0.57),(.13,.09,0.05),.03),.03);d=su(d,cone(P,(0,0,0.97),(0,-.01,1.1),.05),.03)
        d=su(d,su(cone(Q,SH,EL,.05,.045),cone(Q,EL,WR+D*.08,.045,.05),.02),.03);return su(d,su(cone(Q,HP,KN,.065,.055),cone(Q,KN,AN,.055,.05),.02),.03)
    BF=['hips','spine','chest','neck','head','uarm.L','farm.L','hand.L','uarm.R','farm.R','hand.R','thigh.L','shin.L','foot.L','thigh.R','shin.R','foot.R']
    C.part('frame',frame,(-.75,-.2,.02),(.75,.2,1.14),.007,2600,INKB,'gloss',bones=BF)
    PL=[('chestp',lambda P:np.minimum(wedge(P,(0,-.045,0.87),(.25,.13,0.13),rot('x',8),(.45,.2)),wedge(sym(P),(.12,-.15,0.91),(.1,.04,0.075),rot('z',-14),(.5,0))),'chest'),
        ('backp',lambda P:wedge(P,(0,.1,0.88),(.2,.06,0.14),rot('x',-8),(.5,0)),'chest'),
        ('abs',lambda P:wedge(P,(0,-.07,0.69),(.085,.05,0.075),None,(.35,0)),'spine'),
        ('pelv',lambda P:np.minimum(wedge(P,(0,-.02,0.57),(.15,.11,0.045),None,(.3,0)),wedge(P,(0,-.1,0.5),(.06,.03,0.09),None,(.6,0))),'hips'),
        ('helm',lambda P:np.maximum(wedge(P,(0,-.02,1.15),(.115,.13,0.1),None,(.25,.1)),-(P[...,1]+.17)-.9*np.abs(P[...,0])+.02),'head'),
        ('crest',lambda P:np.maximum(U(spike(P,(0,-.02,1.22),(0,.12,1.54),.07),spike(sym(P),(.09,.0,1.2),(.2,.2,1.42),.05)),np.abs(P[...,0])-.2),'head')]
    for s,n in ((1,'L'),(-1,'R')):
        M=np.array([s,1,1])
        PL+=[('sh'+n,lambda P,M=M:np.minimum(wedge(P*M,SH+V(.07,0,.07),(.17,.14,.075),rot('y',-22),(-.35,-.2)),spike(P*M,SH+V(.1,.02,.08),SH+V(.34,.08,.36),.075)),'uarm.'+n),
             ('ua'+n,lambda P,M=M:wedge(P*M,(SH+EL)/2+V(.03,0,-.03),(.06,.07,.08),rot('y',-16),(.2,0)),'uarm.'+n),
             ('fa'+n,lambda P,M=M:np.minimum(wedge(P*M,(EL+WR)/2+D*.05,(.1,.1,.17),rot('y',-16),(-.35,-.25)),U(*[spike(P*M,WR+D*.12+V(0,y,0),WR+D*.3+V(.02,y*1.4,0),.04) for y in (-.06,0,.06)])),'farm.'+n),
             ('th'+n,lambda P,M=M:wedge(P*M,(HP+KN)/2+V(.015,-.02,.0),(.085,.09,.09),None,(.3,.2)),'thigh.'+n),
             ('sn'+n,lambda P,M=M:np.minimum(wedge(P*M,(KN+AN)/2+V(.005,-.01,.0),(.08,.085,.1),None,(-.35,-.2)),spike(P*M,KN+V(0,-.06,-.02),KN+V(0,-.14,.14),.05)),'shin.'+n),
             ('ft'+n,lambda P,M=M:wedge(P*M,V(.125,-.06,.045),(.085,.15,.045),None,(-.25,-.2)),'foot.'+n)]
    for nm,f,bn in PL: C.part(nm,f,(-.85,-.36,-.02),(.85,.36,1.6),.008,330,ic,'ice',flat=True,smooth=0,rigid=bn)
    C.part('visor',lambda P:U(box(P,(0,-.15,1.16),(.085,.02,0.012),.004),box(P,(0,-.16,1.12),(.012,.02,0.05),.004)),(-.1,-.2,1.06),(.1,-.1,1.19),.004,80,EYE,'glow',rigid='head',flat=True,smooth=0,ao=False)
    C.part('core',lambda P:octa(P,(0,-.19,0.89),.06,(1,.5,1.4)),(-.09,-.26,0.78),(.09,-.12,1.),.004,80,EYE,'glow',rigid='chest',flat=True,smooth=0,ao=False)
    C.part('lines',lambda P:U(*[box(sym(P),c,h,.003,R) for c,h,R in (((.13,-.185,.82),(.05,.01,.008),rot('y',35)),((.1,-.15,.7),(.008,.012,.05),None))],box(sym(P),V(.125,-.215,.05),(.03,.01,.012),.003)),(-.3,-.26,0),(.3,-.1,0.92),.004,160,EYE,'glow',bones=['chest','spine','foot.L','foot.R'],flat=True,smooth=0,ao=False)
    C.part('halo',lambda P:U(*[octa(P,(.36*S(a),.26,1.1+.3*Cc(a)),.075-.02*abs(a),(.5,.35,1.9)) for a in (-1.3,-.65,0,.65,1.3)]),(-.5,.15,1.02),(.5,.38,1.62),.006,300,facet(H('#c8f4ff')),'ice',rigid='chest',flat=True,smooth=0,ao=False)
    C.part('tabard',lambda P:np.maximum(np.abs(P[...,1]+.115+.04*(.54-P[...,2]))-.008,np.maximum(np.abs(P[...,0])-.07,np.maximum(P[...,2]-.54,.2+.5*np.abs(P[...,0])-P[...,2]))),(-.1,-.2,0.22),(.1,-.08,0.56),.006,200,lambda v:np.where((v[:,2]<.22*k)[:,None],PURP,VIO),'cloth',bones=['hips','thigh.L','thigh.R'],pw=3)
    C.mk=lambda:biped_clips2(C,1.1,.7,heavy=1,arm=.6);done(C,BSH2,res=(2700,560))
if who=='yeti':   # 설인 대장 2차: 얼음 왕관의 군주
    J,K=biped(hip=.46,sp=.58,ch=.74,nk=.96,hd=1.0,shw=.3,shz=.92,arm=(.27,.27),adeg=20,hipw=.12,kn=.26,an=.07)
    SH,EL,WR,HP,KN,AN,D=[K[k] for k in 'SH EL WR HP KN AN D'.split()];C=Char('yeti2',J,2.1);C.hipz=.46;HCc=V(0,-.05,1.07);k=2.1
    def body(P):
        Q=sym(P);d=su(ell(P,(0,0,.8),(.33,.23,.24)),ell(P,(0,.0,.56),(.2,.17,.17)),.1);d=su(d,ell(P,HCc+V(0,.03,0),(.17,.17,.16)),.08)
        d=su(d,ell(P,(0,.06,.98),(.26,.2,.14)),.08)                                                    # 갈기
        a=su(cone(Q,SH,EL,.1,.085),cone(Q,EL,WR,.09,.12),.04);d=su(d,a,.06);l=su(cone(Q,HP,KN,.125,.09),cone(Q,KN,AN+V(0,0,.04),.085,.1),.03);d=su(d,l,.06)
        return fur(P,d,.013,44)-.006*np.sin(P[...,2]*23+np.abs(P[...,0])*9)
    def face(P):
        Q=sym(P);d=ell(P,HCc+V(0,-.12,-.02),(.115,.075,.12));d=su(d,ell(Q,(.055,-.235,1.1),(.065,.03,.025),rot('y',-20)),.02);d=su(d,ell(P,(0,-.22,1.02),(.06,.05,.04)),.025)
        return su(d,ell(P,(0,-.2,.96),(.085,.05,.035)),.02)
    def paws(P):
        Q=sym(P);c=WR+D*.07;h=ell(Q,c,(.105,.09,.11));h=su(h,claws(Q,c+D*.05,[D*.9+V(0,-.5,0),D,D*.9+V(0,.5,0),D*.2+V(0,-1,0)],.17,.04),.02)
        f=ell(Q,AN+V(.01,-.06,-.025),(.11,.17,.055));f=su(f,claws(Q,AN+V(.01,-.16,-.03),[V(.5,-.85,0),V(0,-1,0),V(-.5,-.85,0)],.15,.045),.02);return np.minimum(h,np.maximum(f,-P[...,2]+.002))
    def horns(P):
        Q=sym(P);pts=[V(.13,-.02,1.17),V(.27,.02,1.27),V(.34,-.06,1.4),V(.28,-.2,1.5)];r=[.065,.055,.04,.006]
        return U(*[cone(Q,a,b,ra,rb) for a,b,ra,rb in zip(pts,pts[1:],r,r[1:])],spike(P,(0,-.06,1.2),(0,-.1,1.42),.05),spike(Q,(.07,-.04,1.2),(.1,-.06,1.34),.035))
    def plate(P):
        q=P-SH-V(.05,0,.06);pl=np.maximum(np.abs(ell(P,SH+V(.05,0,.04),(.2,.19,.13)))-.014,-(q@V(.35,0,.9))+.0);return np.minimum(pl,U(spike(P,SH+V(.05,0,.14),SH+V(.2,.06,.5),.08),spike(P,SH+V(.14,.04,.1),SH+V(.42,.12,.3),.06),spike(P,SH+V(.0,-.08,.12),SH+V(.1,-.2,.36),.05)))
    def gaunt(P):
        m=(EL+WR)/2;d=np.maximum(np.abs(cone(P,EL,WR,.105,.13)-.016)-.014,np.abs((P-m)@D)-.1);SDv=np.cross(V(0,1,0),D);return np.minimum(d,U(*[spike(P,m+SDv*.1+D*t,m+SDv*.3+D*(t-.1),.05) for t in (-.06,.05)]))
    def cape(P):
        x=P[...,0];y=P[...,1]-.0;a=np.arctan2(x,y);r=np.sqrt(x*x+y*y);z=P[...,2];rr=.27+(.95-z)*.22+.02*np.sin(a*8);return np.maximum(np.maximum(np.abs(r-rr)-.01,np.abs(a)-1.25),np.maximum(z-.97,.22+.07*np.abs(np.sin(a*4))-z))
    def harness(P): d=np.abs(body(P)-.004)-.014;return np.maximum(d,np.minimum(np.abs((P[...,2]-.76)-.8*P[...,0])-.03,np.abs(P[...,2]-.5)-.03))+1e3*((P[...,2]>.93)|(np.abs(P[...,0])>.3))
    fc=vgrad(H('#b9c8e8'),H('#ffffff'),.2,2.2)
    C.part('body',body,(-.8,-.36,0),(.8,.36,1.3),.008,5600,fc,'fur',bones=['hips','spine','chest','head','uarm.L','farm.L','uarm.R','farm.R','thigh.L','shin.L','thigh.R','shin.R'])
    C.part('face',face,(-.16,-.32,.9),(.16,-.08,1.22),.005,900,vgrad(INKB,H('#3f5fb0'),.95*k,1.15*k),'skin',rigid='head')
    C.part('paws',paws,(-.9,-.4,0),(.9,.22,.55),.006,1900,NAVY,'skin',bones=['hand.L','hand.R','foot.L','foot.R'])
    C.part('horns',horns,(-.4,-.24,1.1),(.4,.08,1.54),.006,800,facet(ICE),'ice',rigid='head',flat=True,smooth=0)
    C.part('plate',plate,(.1,-.3,.8),(.8,.3,1.5),.007,700,facet(PALE),'ice',bones=['chest','uarm.L'],pw=8,flat=True,smooth=0)
    C.part('gaunt',lambda P:gaunt(P*np.array([-1,1,1])),(-.95,-.2,.3),(-.3,.2,.75),.007,600,facet(PALE),'ice',rigid='farm.R',flat=True,smooth=0)
    C.part('cape',cape,(-.6,-.2,.2),(.6,.62,1.0),.01,1100,lambda v:np.where((v[:,2]<.4*k)[:,None],PURP,VIO),'cloth',bones=['chest','spine','hips'],pw=3)
    C.part('harness',harness,(-.36,-.3,.44),(.36,.3,.95),.008,700,INKB,'cloth',bones=['hips','spine','chest'])
    C.part('core',lambda P:octa(P,(0,-.255,.78),.055,(1,.5,1.5)),(-.08,-.32,.67),(.08,-.2,.9),.004,80,EYE,'glow',rigid='chest',flat=True,smooth=0,ao=False)
    # 얼음 대검(왼손): 손에서 앞으로
    hp=WR+D*.08;fw=V(0,-1,0);up=V(0,0,1)
    def sword(P): q=P-hp;bl=np.maximum(np.maximum(np.abs(q[...,0])-.03+.02*np.clip(-q[...,1]-.1,0,1),np.abs(q[...,2])-.13+.12*ssm(.85,1.15,-q[...,1])*1.1+.03*np.sin(q[...,1]*25)*(q[...,2]>0)),np.maximum(q[...,1]+.12,-q[...,1]-1.15));return U(bl,cone(P,hp-fw*.14,hp+fw*.12,.035),box(P,hp+fw*.12,(.05,.03,.2),.01))
    C.part('sword',sword,tuple(hp-V(.1,1.2,.26)),tuple(hp+V(.1,.2,.26)),.008,700,lambda v:np.where((v[:,1]>(hp[1]-.11)*k)[:,None],INKB,PALE)*(1+.1*np.sin(v[:,1]*9))[:,None],'ice',rigid='hand.L',flat=True,smooth=0)
    for s in (1,-1):
        v,f=ondisc(face,.055*s,1.075,.034,.014,.004,12,.3);C.raw('eye%d'%s,v,f,H('#c8fbff'),'glow',rigid='head')
        C.part('tusk%d'%s,lambda P,s=s:spike(P,(.05*s,-.235,.965),(.065*s,-.27,1.06),.02),(-.1,-.3,.94),(.1,-.2,1.08),.003,60,SNOW,'gloss',rigid='head',ao=False)
    v,f=ondisc(face,0,.96,.065,.016,.003,12,.15);C.raw('mouth',v,f,DARK,'skin',rigid='head')
    C.mk=lambda:biped_clips2(C,1.0,.8,heavy=1,arm=.8,hand='L');done(C,BSH2,res=(2700,560))
