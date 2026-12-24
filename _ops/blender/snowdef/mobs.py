# 설산 몹 여덟 종류. 차가운 색, 각진 얼음, 빛나는 눈
import sys;sys.path.insert(0,'.')
from kit import *
who=sys.argv[1]
ICE=H('#a8dcff');ICD=H('#4f8fd6');SNOW=H('#f2f7ff');SLATE=H('#5a78b8');EYE=H('#8ff6ff');PURP=H('#7d78d8');DARK=H('#1d2540')
S=math.sin;Cc=math.cos;tau=2*math.pi
def spike(P,a,b,r): return cone(P,a,b,r,.004)
def fur(P,d,amp=.012,f=55): return d-amp*np.sin(P[...,0]*f)*np.sin(P[...,1]*f+1)*np.sin(P[...,2]*f+2)-amp*.5*np.sin(P[...,0]*f*2.3+1)*np.sin(P[...,2]*f*2.1)
def vgrad(a,b,z0,z1): return lambda v:a*(1-ssm(z0,z1,v[:,2]))[:,None]+b*ssm(z0,z1,v[:,2])[:,None]
def facet(base,amp=.12,f=9):
    return lambda v:np.clip(base*(1+amp*np.sin(v[:,0]*f*7+v[:,1]*f*5+v[:,2]*f*9))[:,None],0,1) if np.ndim(base)==0 else np.clip(base[None]*(1+amp*np.sin(v[:,0]*f*7+v[:,1]*f*5+v[:,2]*f*9))[:,None],0,1)
def eyes(C,f,x,z,rx,rz,bone,k=1,col=EYE,pupil=True,tilt=0):
    for s in (1,-1):
        v,fc=ondisc(f,x*s,z,rx,rz,.004);C.raw('eye%d'%s,v,fc,col,'glow',rigid=bone)
        if pupil:
            v,fc=ondisc(f,x*s,z,rx*.38,rz*.5,.004+.4*min(rx,rz),10);C.raw('pu%d'%s,v,fc,DARK,'gloss',rigid=bone)
def done(C,shots,res=(2400,640),span=None):
    C.build();C.mk();C.sheet('out/%s.jpg'%C.name,shots,res=res,span=span);C.export('out/%s.glb'%C.name)
def biped_clips(C,L=.7,amp=1,heavy=0,arm=1):
    def move(t):
        p=t/L*tau;a=S(p);c=Cc(p);P={'hips':(6+heavy*6,heavy*4*a,5*a),'hips@':(0,0,.02*abs(c)-.02),'chest':(4,0,-8*a),'head':(-6,0,3*a)}
        for s,n in ((1,'L'),(-1,'R')):
            P['thigh.'+n]=(-32*amp*a*s-6,0,0);P['shin.'+n]=(30*amp*(1+c*s*(1 if a*s>0 else .3)),0,0);P['foot.'+n]=(-8*a*s,0,0)
            P['uarm.'+n]=(28*amp*arm*a*s-heavy*10,s*20*(1-heavy),0);P['farm.'+n]=(-25-10*a*s,0,0)
        return P
    C.clip('move',L,move)
    def attack(t):
        u=kf(t,[(0,(0,0)),(.3,(1,0)),(.45,(0,1)),(.6,(0,1)),(.9,(0,0))]);a,b=u
        P={'chest':(-14*a+20*b,0,0),'spine':(-6*a+10*b,0,0),'head':(-8*a+6*b,0,0),'hips@':(0,-.03*b,.02*a-.03*b)}
        for s,n in ((1,'L'),(-1,'R')):
            P['uarm.'+n]=(-160*a-75*b,s*25*(a+b),0);P['farm.'+n]=(-30*a-15*b,0,0);P['thigh.'+n]=(-12*b,0,0);P['shin.'+n]=(22*b,0,0)
        return P
    C.clip('attack',.9,attack,False)
    C.clip('hit',.3,lambda t:{'chest':(-18*S(t/.3*math.pi),0,0),'head':(-14*S(t/.3*math.pi),0,0),'hips@':(0,.03*S(t/.3*math.pi),0)},False)
    def down(t):
        w=ssm(0,.5,t);k=1-.999*ssm(.7,1.0,t)
        P={'root*':k,'hips@':(0,.1*w,-.3*w*C.hipz),'hips':(-70*w,0,0),'head':(-15*w,0,0)}
        for s,n in ((1,'L'),(-1,'R')):P['uarm.'+n]=(-40*w,-s*50*w,0);P['thigh.'+n]=(-30*w,-s*10*w,0)
        return P
    C.clip('down',1.0,down,False)
    C.clip('idle',2.0,lambda t:{'chest':(2*S(t*tau/2),0,0),'head':(-2*S(t*tau/2),0,3*S(t*tau/4)),'uarm.L':(0,3*S(t*tau/2),0),'uarm.R':(0,-3*S(t*tau/2),0),'hips@':(0,0,.006*S(t*tau/2))})
BSH=[('idle',0,0),('idle',0,145),('idle',.5,35),('move',.18,60),('attack',.28,30),('attack',.5,30),('down',.55,30)]

if who=='imp':   # 서리꼬마
    J,K=biped(hip=.42,sp=.5,ch=.58,nk=.68,hd=.72,shw=.15,shz=.64,arm=(.13,.13),adeg=55,hipw=.08,kn=.24,an=.06)
    SH,EL,WR,HP,KN,AN,D=[K[k] for k in 'SH EL WR HP KN AN D'.split()];J['tail']=(V(0,.14,.42),'hips')
    C=Char('imp',J,.62);C.hipz=.42;HCc=V(0,0,.9)
    def head(P):
        Q=sym(P);d=ell(P,HCc,(.27,.24,.23));d=su(d,ell(Q,(.14,-.06,.82),(.1,.1,.08)),.06);d=su(d,cone(Q,(.24,.0,.92),(.4,.05,1.02),.06,.012),.04);return d
    def body(P):
        Q=sym(P);d=ell(P,(0,0,.55),(.16,.135,.17));a=su(cone(Q,SH,EL,.05,.045),cone(Q,EL,WR,.045,.05),.02);d=su(d,a,.03)
        l=su(cone(Q,HP,KN,.065,.055),cone(Q,KN,AN,.055,.05),.02);return su(d,l,.03)
    def hands(P): Q=sym(P);return su(ell(Q,WR+D*.04,(.07,.06,.075)),ell(Q,AN+V(0,-.05,-.02),(.075,.12,.045)),.01)
    def tailf(P): return su(cone(P,(0,.12,.44),(0,.26,.5),.045,.03),spike(P,(0,.26,.5),(0,.36,.66),.03),.02)
    def crown(P): return U(spike(P,(0,-.03,1.08),(0,-.08,1.36),.07),spike(P,(.12,0,1.06),(.2,-.02,1.27),.055),spike(P,(-.12,0,1.06),(-.2,-.02,1.27),.055),spike(P,(0,.12,1.05),(0,.2,1.24),.055))
    bc=lambda v:(ICD*(1-ssm(.3,1.0,v[:,2]))[:,None]+H('#8cc8ff')*ssm(.3,1.0,v[:,2])[:,None])*(1+.25*np.exp(-((v[:,0]/.62)**2+((v[:,2]/.62-.55))**2)/.012)*(v[:,1]<0))[:,None]
    C.part('head',head,(-.45,-.3,.62),(.45,.3,1.18),.006,2200,vgrad(H('#6fb0f2'),H('#b9e2ff'),.7*.62,1.1*.62),'skin',rigid='head')
    C.part('body',body,(-.45,-.2,.0),(.45,.2,.75),.006,2200,bc,'skin',bones=['hips','spine','chest','uarm.L','farm.L','uarm.R','farm.R','thigh.L','shin.L','thigh.R','shin.R'])
    C.part('hands',hands,(-.48,-.22,0),(.48,.14,.5),.006,1200,ICD*.8,'skin',bones=['hand.L','hand.R','foot.L','foot.R'])
    C.part('tail',tailf,(-.08,.05,.36),(.08,.42,.72),.005,400,ICE,'ice',bones=['hips','tail'],flat=True,smooth=0)
    C.part('crown',crown,(-.26,-.16,1.0),(.26,.26,1.4),.005,500,facet(ICE),'ice',rigid='head',flat=True,smooth=0)
    eyes(C,head,.105,.92,.06,.05,'head',col=H('#c8fbff'))
    v,f=ondisc(head,0,.795,.085,.03,.003,14,.15);C.raw('mouth',v,f,DARK,'skin',rigid='head')
    for x in (-.04,.0,.04):
        v,f=ondisc(head,x,.812,.014,.016,.006,6,.3);C.raw('t%f'%x,v,f,SNOW,'gloss',rigid='head')
    C.mk=lambda:biped_clips(C,.5,1.1);done(C,BSH)

if who=='golem':   # 얼음 골렘
    J,K=biped(hip=.42,sp=.55,ch=.7,nk=.92,hd=.96,shw=.31,shz=.88,arm=(.22,.24),adeg=14,hipw=.13,kn=.24,an=.07)
    SH,EL,WR,HP,KN,AN,D=[K[k] for k in 'SH EL WR HP KN AN D'.split()];C=Char('golem',J,1.75);C.hipz=.42
    ic=lambda v:np.clip((ICD*(1-ssm(.1,1.9,v[:,2]))[:,None]+ICE*ssm(.1,1.9,v[:,2])[:,None])*(1+.14*np.sin(v[:,0]*23+v[:,1]*31+v[:,2]*17))[:,None],0,1)
    BL=[('torso',lambda P:box(P,(0,0,.74),(.25,.17,.2),.015,rot('x',6)),'chest'),('belly',lambda P:box(P,(0,.0,.5),(.17,.13,.1),.015),'hips'),('hd',lambda P:box(P,(0,-.03,1.02),(.14,.13,.11),.015,rot('z',8)),'head')]
    for s,n in ((1,'L'),(-1,'R')):
        M=np.array([s,1,1])
        BL+=[('sh'+n,lambda P,M=M:box(P*M,SH+V(.02,0,.03),(.14,.14,.12),.015,rot('y',20)),'uarm.'+n),('ua'+n,lambda P,M=M:box(P*M,(SH+EL)/2+V(.02,0,-.03),(.08,.08,.1),.012),'uarm.'+n),
             ('fa'+n,lambda P,M=M:box(P*M,(EL+WR)/2+D*.06,(.115,.11,.19),.015,rot('y',-8)),'farm.'+n),('th'+n,lambda P,M=M:box(P*M,(HP+KN)/2,(.1,.1,.1),.012),'thigh.'+n),('ft'+n,lambda P,M=M:box(P*M,V(.14,-.02,.12),(.12,.15,.12),.015),'shin.'+n)]
    for nm,f,bn in BL: C.part(nm,f,(-.75,-.3,-.02),(.75,.3,1.2),.008,700,ic,'ice',flat=True,smooth=0,rigid=bn,planar=12)
    def spikes(P): return U(spike(P,(.08,.14,.85),(.14,.3,1.22),.09),spike(P,(-.1,.14,.8),(-.2,.3,1.08),.07))
    def shsp(P): Q=sym(P);return spike(Q,SH+V(.05,.02,.1),SH+V(.2,.06,.4),.08)
    def caps(P): Q=sym(P);return U(ell(Q,SH+V(.02,0,.14),(.15,.15,.05)),ell(P,(0,-.03,1.13),(.15,.14,.04)))
    C.part('spikes',spikes,(-.3,.05,.7),(.3,.4,1.3),.007,300,facet(ICE),'ice',flat=True,smooth=0,rigid='chest')
    C.part('shsp',shsp,(-.65,-.1,.9),(.65,.2,1.35),.007,300,facet(ICE),'ice',flat=True,smooth=0,bones=['uarm.L','uarm.R'],pw=10)
    C.part('caps',caps,(-.6,-.25,.95),(.6,.25,1.2),.007,500,SNOW,'snow',bones=['head','uarm.L','uarm.R'],pw=10)
    def core(P): q=np.abs(P-V(0,-.185,.76));return (q[...,0]+q[...,1]*1.5+q[...,2])*.55-.05
    C.part('core',core,(-.12,-.26,.64),(.12,-.1,.88),.005,120,H('#7ff0ff'),'glow',rigid='chest',flat=True,smooth=0,ao=False)
    for s in (1,-1):
        v,f=disc(V(.06*s,-.165,1.03),V(0,-1,0),.035,.018,8,.1);C.raw('e%d'%s,v,f,EYE,'glow',rigid='head')
    C.mk=lambda:biped_clips(C,1.1,.7,heavy=1,arm=.6);done(C,BSH)

if who=='yeti':   # 설인 대장
    J,K=biped(hip=.45,sp=.58,ch=.72,nk=.95,hd=1.0,shw=.28,shz=.9,arm=(.26,.26),adeg=20,hipw=.13,kn=.25,an=.07)
    SH,EL,WR,HP,KN,AN,D=[K[k] for k in 'SH EL WR HP KN AN D'.split()];C=Char('yeti',J,2.1);C.hipz=.45;HCc=V(0,-.04,1.06)
    def body(P):
        Q=sym(P);d=ell(P,(0,0,.7),(.31,.25,.31));d=su(d,ell(P,HCc,(.21,.19,.18)),.1)
        a=su(cone(Q,SH,EL,.11,.1),cone(Q,EL,WR,.1,.125),.04);d=su(d,a,.07);l=su(cone(Q,HP,KN,.13,.11),cone(Q,KN,AN+V(0,0,.04),.11,.1),.03);d=su(d,l,.06)
        return fur(P,d,.011,48)
    def face(P): return ell(P,HCc+V(0,-.135,-.015),(.125,.07,.115))
    def paws(P):
        Q=sym(P);h=ell(Q,WR+D*.07,(.11,.1,.12));h=su(h,ell(Q,WR+D*.1+V(-.09,-.04,.02),(.04,.045,.05)),.03);f=ell(Q,AN+V(.01,-.07,-.025),(.115,.19,.055))
        for i in (-1,0,1): f=su(f,ell(Q,AN+V(.01+.07*i,-.25,-.035),(.04,.045,.035)),.015)
        return np.minimum(h,f)
    def horns(P): Q=sym(P);return su(cone(Q,(.14,-.02,1.17),(.27,-.02,1.28),.06,.045),spike(Q,(.27,-.02,1.28),(.3,-.06,1.5),.045),.02)
    def shards(P): return U(spike(P,(0,.2,.95),(0,.42,1.25),.09),spike(P,(.14,.2,.85),(.26,.38,1.08),.07),spike(P,(-.14,.2,.85),(-.26,.38,1.08),.07),spike(P,(0,.24,.7),(0,.42,.86),.07))
    C.part('body',body,(-.75,-.36,0),(.75,.36,1.3),.008,5200,vgrad(H('#c9d9f2'),H('#ffffff'),.3,2.3),'fur',bones=['hips','spine','chest','head','uarm.L','farm.L','uarm.R','farm.R','thigh.L','shin.L','thigh.R','shin.R'])
    C.part('face',face,(-.16,-.28,.9),(.16,-.08,1.2),.005,700,H('#5f86c8'),'skin',rigid='head')
    C.part('paws',paws,(-.85,-.36,0),(.85,.2,.5),.007,1700,H('#4f76bb'),'skin',bones=['hand.L','hand.R','foot.L','foot.R'])
    C.part('horns',horns,(-.36,-.12,1.1),(.36,.06,1.54),.006,500,facet(ICE),'ice',rigid='head',flat=True,smooth=0)
    C.part('shards',shards,(-.34,.1,.6),(.34,.5,1.3),.007,500,facet(ICE),'ice',rigid='chest',flat=True,smooth=0)
    eyes(C,face,.052,1.075,.03,.022,'head')
    v,f=ondisc(face,0,.985,.06,.022,.003,12,.15);C.raw('mouth',v,f,DARK,'skin',rigid='head')
    for s in (1,-1):
        fc_=lambda P,s=s:spike(P,(.04*s,-.2,.985),(.04*s,-.215,1.03),.014)
        C.part('fang%d'%s,fc_,(-.07,-.25,.96),(.07,-.17,1.05),.003,60,SNOW,'gloss',rigid='head',ao=False)
        C.part('brow%d'%s,lambda P,s=s:cone(P,(.02*s,-.2,1.105),(.1*s,-.185,1.125),.018,.014),(-.14,-.24,1.07),(.14,-.14,1.16),.004,80,SNOW,'fur',rigid='head')
    C.mk=lambda:biped_clips(C,1.0,.8,heavy=1,arm=.8);done(C,BSH)

if who=='spirit':   # 눈꽃 정령
    J,K=biped();SH,EL,WR,HP,KN,AN,D=[K[k] for k in 'SH EL WR HP KN AN D'.split()]
    for n in list(J):
        if n.split('.')[0] in('thigh','shin','foot'):del J[n]
    PR=WR*[-1,1,1]+D*[-1,1,1]*.05;J['skirt']=(V(0,0,.42),'hips');J['skirt2']=(V(0,.02,.25),'skirt');J['halo']=(V(0,.13,1.1),'head');J['prop']=(PR,'hand.R');J['hair']=(V(0,.14,.9),'head')
    C=Char('spirit',J,1.08);C.hipz=.5;HCc=V(0,0,1.02)
    def head(P): Q=sym(P);return su(su(ell(P,HCc,(.17,.16,.165)),ell(Q,(.08,-.06,.98),(.07,.07,.06)),.05),cone(P,(0,0,.82),(0,0,.9),.045),.03)
    def robe(P):
        a=np.arctan2(P[...,0],P[...,1]);r=np.linalg.norm(P[...,:2],axis=-1);t=np.clip((.84-P[...,2])/.72,0,1);R=.085+.2*t**1.25+.018*t*np.cos(a*7)
        d=np.maximum(r-R,np.maximum(.12+.018*np.cos(a*7+1)-P[...,2],P[...,2]-.86))*.7;Q=sym(P)
        sl=cone(Q,SH,WR,.05,.085);return su(su(d,sl,.04),ell(P,(0,0,.78),(.13,.1,.08)),.04)
    def hair(P):
        o=ell(P,HCc+V(0,.02,.01),(.19,.185,.18));d=np.maximum(o,-ell(P,HCc,(.165,.155,.16)));d=np.maximum(d,-(P[...,1]+.07)-.5*(P[...,2]-1.07))
        d=su(d,cone(P,(0,.13,.98),(0,.2,.6),.1,.03),.05);return d-.004*np.sin(P[...,0]*70+P[...,2]*40)
    def flake(c,R,r,ax):  # 눈꽃: 여섯 가지
        def f(P):
            d=None
            for i in range(6):
                a=i*math.pi/3;u=V(Cc(a),0,S(a)) if ax=='y' else V(Cc(a),S(a),0);w=V(-u[2],0,u[0]) if ax=='y' else V(-u[1],u[0],0)
                x=cone(P,c,c+u*R,r,r*.6);
                for k in (.5,.75):
                    for sg in (1,-1): x=np.minimum(x,cone(P,c+u*R*k,c+u*R*(k+.18)+w*sg*R*.16,r*.7,r*.4))
                d=x if d is None else np.minimum(d,x)
            return d
        return f
    hc=V(0,.13,1.1)
    C.part('head',head,(-.22,-.2,.8),(.22,.2,1.22),.005,1500,H('#d9ecff'),'skin',rigid='head')
    C.part('robe',robe,(-.5,-.34,.08),(.5,.34,.9),.006,3200,vgrad(H('#3f63c4'),H('#cfe2ff'),.2,.95),'cloth',bones=['hips','spine','chest','skirt','skirt2','uarm.L','farm.L','uarm.R','farm.R'],pw=5)
    C.part('hands',lambda P:ell(sym(P),WR+D*.03,(.035,.035,.045)),(-.5,-.06,.42),(.5,.06,.56),.004,300,H('#d9ecff'),'skin',bones=['hand.L','hand.R'])
    C.part('hair',hair,(-.22,-.2,.5),(.22,.32,1.24),.005,1300,vgrad(H('#8f9ff0'),H('#e6ecff'),.6,1.25),'cloth',bones=['head','hair'],pw=4)
    C.part('halo',flake(hc,.3,.02,'y'),(-.36,.08,.75),(.36,.18,1.45),.004,1300,H('#c8f4ff'),'glow',rigid='halo',flat=True,smooth=0,ao=False)
    C.part('staff',lambda P:cone(P,PR+V(0,-.02,-.4),PR+V(0,-.02,.62),.014),tuple(PR-V(.04,.06,.45)),tuple(PR+V(.04,.04,.66)),.004,200,H('#dfe8f5'),'metal',rigid='prop',smooth=1)
    C.part('gem',flake(PR+V(0,-.02,.72),.12,.016,'y'),tuple(PR+V(-.16,-.06,.56)),tuple(PR+V(.16,.03,.88)),.004,700,H('#c8f4ff'),'glow',rigid='prop',flat=True,smooth=0,ao=False)
    C.part('hem',lambda P:np.maximum(np.abs(robe(P))-.008,np.abs(P[...,2]-.18)-.03)+1e3*(np.linalg.norm(P[...,:2],axis=-1)<.15),(-.36,-.36,.1),(.36,.36,.26),.005,700,H('#e8f4ff'),'cloth',bones=['skirt2'],pw=5)
    C.part('collar',lambda P:torus(P,(0,0,.845),.085,.03),(-.14,-.14,.8),(.14,.14,.9),.004,300,H('#5a78c8'),'cloth',rigid='chest')
    for s in (1,-1):
        v,f=ondisc(head,.065*s,1.01,.03,.026,.003,12,.2);C.raw('e%d'%s,v,f,H('#2c3f8f'),'gloss',rigid='head')
        v,f=ondisc(head,.065*s+.008,1.02,.009,.009,.01,8,.2);C.raw('g%d'%s,v,f,(1,1,1),'glow',rigid='head')
        v,f=ondisc(head,.11*s,.965,.024,.014,.002,10,.1);C.raw('b%d'%s,v,f,H('#a9b8ff'),'skin',rigid='head')
    def mk():
        fl=lambda t:{'hips@':(0,0,.04*S(t*tau/2)+.03),'skirt':(6*S(t*tau/2+1),0,4*S(t*tau/2)),'skirt2':(8*S(t*tau/2+.4),0,0),'hair':(5*S(t*tau/2+.5),0,0),'halo':(0,15*S(t*tau/4),0),'uarm.L':(0,4*S(t*tau/2),0),'uarm.R':(0,-4*S(t*tau/2),0)}
        C.clip('idle',2.0,fl)
        def move(t): P=fl(t*2);P.update({'hips':(10,0,0),'skirt':(-18+6*S(t*tau),0,0),'skirt2':(-14,0,0),'hair':(-22,0,0),'head':(-8,0,0)});return P
        C.clip('move',1.0,move)
        def attack(t):   # 회복 주문
            w=ssm(0,.3,t)*ssm(1.2,.9,t);return {'hips@':(0,0,.03+.06*w),'uarm.R':(-150*w,-30*w,0),'uarm.L':(-60*w,35*w,0),'farm.L':(-40*w,0,0),'head':(-12*w,0,0),'halo':(0,360*ssm(.1,1.1,t)/6*1,0),'halo*':1+.25*w,'skirt':(-8*w,0,0)}
        C.clip('attack',1.2,attack,False)
        C.clip('hit',.3,lambda t:{'chest':(-16*S(t/.3*math.pi),0,0),'head':(-12*S(t/.3*math.pi),0,0),'hips@':(0,.03*S(t/.3*math.pi),.03)},False)
        C.clip('down',1.0,lambda t:{'root*':1-.999*ssm(.5,1,t),'hips@':(0,0,.03-.2*ssm(0,1,t)),'hips':(0,0,300*ssm(0,1,t)**2),'head':(20*ssm(0,.4,t),0,0)},False)
    C.mk=mk;done(C,[('idle',0,0),('idle',0,145),('idle',.5,35),('move',.2,60),('attack',.6,25),('down',.5,30)])

if who=='hare':   # 눈토끼
    J={'root':(V(0,0,0),None),'body':(V(0,.05,.3),'root'),'head':(V(0,-.2,.42),'body'),'ear.L':(V(.06,-.24,.57),'head'),'ear.R':(V(-.06,-.24,.57),'head'),
       'legF.L':(V(.09,-.15,.2),'body'),'legF.R':(V(-.09,-.15,.2),'body'),'legB.L':(V(.14,.15,.2),'body'),'legB.R':(V(-.14,.15,.2),'body'),'tail':(V(0,.3,.36),'body')}
    C=Char('hare',J,.55)
    def body(P): d=su(ell(P,(0,.06,.3),(.17,.26,.19)),ell(P,(0,-.12,.33),(.14,.14,.16)),.08);return fur(P,d,.006,70)
    def head(P): Q=sym(P);d=su(ell(P,(0,-.27,.46),(.15,.15,.14)),ell(Q,(.07,-.36,.41),(.06,.06,.05)),.04);return su(d,ell(P,(0,-.4,.44),(.03,.03,.025)),.02)
    def ears(P): Q=sym(P);return su(cone(Q,(.06,-.24,.57),(.085,-.19,.8),.045,.04),spike(Q,(.085,-.19,.8),(.1,-.15,.98),.04),.02)
    def legs(P): Q=sym(P);return U(cone(Q,(.09,-.15,.22),(.09,-.2,.04),.05,.045),su(ell(Q,(.14,.15,.2),(.08,.13,.13)),ell(Q,(.14,.05,.035),(.05,.13,.035)),.03))
    C.part('body',body,(-.25,-.3,.05),(.25,.4,.55),.006,1400,vgrad(H('#cfdcf5'),SNOW,.03,.25),'fur',bones=['body','head'],pw=4)
    C.part('head',head,(-.2,-.46,.28),(.2,-.08,.64),.005,1100,SNOW,'fur',rigid='head')
    C.part('ears',ears,(-.16,-.32,.5),(.16,-.08,1.0),.005,600,lambda v:np.where((v[:,2]>.8*.55)[:,None],ICE,SNOW),'ice',bones=['ear.L','ear.R'],flat=False)
    C.part('legs',legs,(-.25,-.28,0),(.25,.32,.36),.006,1000,H('#dbe6fa'),'fur',bones=['legF.L','legF.R','legB.L','legB.R'])
    C.part('tail',lambda P:fur(P,ell(P,(0,.33,.36),(.08,.08,.08)),.008,90),(-.1,.22,.26),(.1,.44,.47),.005,300,SNOW,'fur',rigid='tail')
    eyes(C,head,.085,.49,.03,.036,'head',col=H('#ff8fb0'),pupil=False)
    v,f=ondisc(head,0,.445,.016,.012,.002,8,.3);C.raw('nose',v,f,H('#7d78d8'),'skin',rigid='head')
    def mk():
        def move(t):
            u=t/.5;j=S(u*math.pi);return {'body@':(0,0,.22*j),'body':(-22*Cc(u*math.pi),0,0),'head':(10*Cc(u*math.pi),0,0),'ear.L':(40*j,0,0),'ear.R':(40*j,0,0),'legB.L':(55*j,0,0),'legB.R':(55*j,0,0),'legF.L':(-45*j,0,0),'legF.R':(-45*j,0,0),'tail':(-20*j,0,0)}
        C.clip('move',.5,move)
        C.clip('idle',1.6,lambda t:{'head':(4*S(t*tau/1.6),0,8*S(t*tau/3.2)),'ear.L':(6*S(t*tau/.8),0,0),'ear.R':(6*S(t*tau/.8+1),0,0),'body@':(0,0,.006*S(t*tau/1.6))})
        def attack(t): a,b=kf(t,[(0,(0,0)),(.2,(1,0)),(.32,(0,1)),(.6,(0,0))]);return {'body@':(0,.06*a-.12*b,.05*b),'body':(-14*a+12*b,0,0),'head':(-20*a+30*b,0,0),'ear.L':(30*b,0,0),'ear.R':(30*b,0,0)}
        C.clip('attack',.6,attack,False)
        C.clip('hit',.3,lambda t:{'body*':(1+.15*S(t/.3*math.pi),1+.15*S(t/.3*math.pi),1-.2*S(t/.3*math.pi))},False)
        C.clip('down',.8,lambda t:{'root*':1-.999*ssm(.5,.8,t),'body':(0,85*ssm(0,.4,t),0),'body@':(0,0,-.1*ssm(0,.4,t))},False)
    C.mk=mk;done(C,[('idle',0,0),('idle',0,145),('idle',.4,40),('move',.25,60),('attack',.32,30),('down',.35,30)])

if who=='ram':   # 뿔 산양
    J={'root':(V(0,0,0),None),'body':(V(0,.1,.62),'root'),'neck':(V(0,-.22,.7),'body'),'head':(V(0,-.42,.86),'neck'),'tail':(V(0,.5,.68),'body')}
    for s,n in ((1,'L'),(-1,'R')):
        J['legF.'+n]=(V(.13*s,-.18,.48),'body');J['legF2.'+n]=(V(.13*s,-.2,.24),'legF.'+n);J['legB.'+n]=(V(.14*s,.38,.48),'body');J['legB2.'+n]=(V(.14*s,.42,.24),'legB.'+n)
    C=Char('ram',J,1.05)
    def body(P): d=su(ell(P,(0,.1,.64),(.24,.4,.25)),ell(P,(0,-.2,.7),(.2,.2,.22)),.1);d=su(d,cone(P,(0,-.25,.72),(0,-.42,.84),.13,.1),.08);return fur(P,d,.014,42)
    def head(P):
        Q=sym(P);d=su(ell(P,(0,-.47,.87),(.115,.13,.115)),cone(P,(0,-.5,.85),(0,-.66,.74),.085,.06),.05);d=su(d,cone(Q,(.1,-.42,.9),(.2,-.4,.86),.03,.02),.02);return su(d,cone(P,(0,-.6,.7),(0,-.6,.6),.03,.012),.02)
    def horn(P):
        Q=sym(P);d=None;pts=[]
        for i in range(12):
            a=math.radians(100+i*36);r=.15-.006*i;pts.append((V(.12+.014*i,-.38+r*Cc(a),.93+r*S(a)-.05),.058-.0042*i))
        for (a,ra),(b,rb) in zip(pts,pts[1:]):
            c=cone(Q,a,b,ra,rb);d=c if d is None else np.minimum(d,c)
        t=np.arctan2(Q[...,2]-.88,Q[...,1]+.38);return d-.004*np.cos(t*14)
    def legs(P):
        Q=sym(P);d=None
        for a,b in ((V(.13,-.18,.5),V(.13,-.2,.24)),(V(.14,.38,.5),V(.14,.42,.24))):
            c=su(cone(Q,a,b,.075,.045),cone(Q,b,b+V(0,-.01,-.18),.045,.035),.02);d=c if d is None else np.minimum(d,c)
        return d
    def hoof(P):
        Q=sym(P);return U(cone(Q,V(.13,-.21,.07),V(.13,-.22,.0),.04,.05),cone(Q,V(.14,.41,.07),V(.14,.4,.0),.04,.05))
    C.part('body',body,(-.32,-.5,.3),(.32,.58,1.0),.008,2600,vgrad(H('#b9c8e8'),SNOW,.35,.95),'fur',bones=['body','neck'],pw=4)
    C.part('head',head,(-.24,-.74,.55),(.24,-.3,1.02),.006,1200,H('#5a6fa8'),'skin',rigid='head')
    C.part('horn',horn,(-.36,-.6,.66),(.36,-.16,1.08),.006,1500,vgrad(H('#56679c'),ICE,.82,1.1),'ice',rigid='head')
    C.part('legs',legs,(-.24,-.3,.04),(.24,.52,.56),.006,1100,H('#44547f'),'skin',bones=['legF.L','legF2.L','legF.R','legF2.R','legB.L','legB2.L','legB.R','legB2.R'])
    C.part('hoof',hoof,(-.2,-.28,0),(.2,.48,.09),.005,300,DARK,'gloss',bones=['legF2.L','legF2.R','legB2.L','legB2.R'])
    C.part('tail',lambda P:fur(P,ell(P,(0,.52,.7),(.06,.07,.06)),.01,80),(-.08,.42,.6),(.08,.62,.8),.006,200,SNOW,'fur',rigid='tail')
    eyes(C,head,.085,.9,.026,.022,'head',pupil=False)
    def mk():
        L=.6
        def move(t):
            p=t/L*tau;P={'body@':(0,0,.05*abs(S(p))),'body':(5*S(2*p),0,0),'neck':(6*S(2*p+1),0,0),'head':(-4*S(2*p+1),0,0),'tail':(20*S(2*p),0,0)}
            for (n,ph) in (('legF.L',0),('legF.R',.5),('legB.L',2.6),('legB.R',3.1)):
                a=S(p+ph);P[n]=(-34*a,0,0);P[n.replace('.','2.')]=(28*max(0,Cc(p+ph))+6,0,0)
            return P
        C.clip('move',L,move)
        C.clip('idle',2.0,lambda t:{'neck':(4*S(t*tau/2),0,0),'head':(-4*S(t*tau/2),0,6*S(t*tau/4)),'tail':(0,0,20*S(t*tau/.5))})
        def attack(t):
            a,b=kf(t,[(0,(0,0)),(.3,(1,0)),(.45,(0,1)),(.6,(0,1)),(.9,(0,0))])
            return {'body@':(0,.1*a-.22*b,-.03*a),'body':(-8*a+8*b,0,0),'neck':(35*a+25*b,0,0),'head':(40*a+30*b,0,0),'legF.L':(20*a-35*b,0,0),'legF.R':(20*a-35*b,0,0),'legB.L':(-15*a+30*b,0,0),'legB.R':(-15*a+30*b,0,0)}
        C.clip('attack',.9,attack,False)
        C.clip('hit',.3,lambda t:{'neck':(-20*S(t/.3*math.pi),0,0),'body@':(0,.04*S(t/.3*math.pi),0)},False)
        C.clip('down',1.0,lambda t:{'root*':1-.999*ssm(.7,1,t),'body':(0,80*ssm(0,.5,t),0),'body@':(0,0,-.35*ssm(0,.5,t)),'neck':(20*ssm(0,.5,t),0,0)},False)
    C.mk=mk;done(C,[('idle',0,0),('idle',0,145),('idle',.4,60),('move',.2,75),('attack',.3,60),('attack',.5,60),('down',.5,30)])

if who=='owl':   # 눈보라 부엉이
    J={'root':(V(0,0,0),None),'body':(V(0,0,.45),'root'),'head':(V(0,-.01,.68),'body'),'tail':(V(0,.16,.3),'body'),'feet':(V(0,-.03,.2),'body')}
    for s,n in ((1,'L'),(-1,'R')): J['wing.'+n]=(V(.17*s,.02,.58),'body');J['wing2.'+n]=(V(.48*s,.03,.58),'wing.'+n)
    C=Char('owl',J,.95)
    def body(P): d=su(ell(P,(0,0,.45),(.2,.18,.25)),ell(P,(0,-.02,.78),(.2,.18,.165)),.08);Q=sym(P);d=su(d,spike(Q,(.12,-.02,.9),(.2,.0,1.05),.05),.03);return fur(P,d,.005,75)
    def facef(P): Q=sym(P);return ell(Q,(.085,-.15,.79),(.1,.05,.1))
    def wing(P):
        Q=sym(P);x=Q[...,0];t=np.clip((x-.15)/.72,0,1);ch=.2*(1-.55*t)+.022*np.cos(x*42)*ssm(0,.08,Q[...,1])
        d=np.maximum(np.abs(Q[...,2]-.58+.06*t*t)-.022*(1-.6*t),np.abs(Q[...,1]-.04-.1*t)-ch);return np.maximum(np.maximum(d,.13-x),x-.88)*.8
    def tailf(P): return ell(P,(0,.2,.27),(.11,.13,.03),rot('x',-25))
    def feet(P): Q=sym(P);return U(*[cone(Q,(.07,-.02,.2),(.07+.035*i,-.09,.13),.018,.008) for i in (-1,0,1)])
    bc=lambda v:np.clip(SNOW[None]*(1-.22*(np.sin(v[:,0]*60)*np.sin(v[:,2]*48+v[:,0]*20)>.55)*(v[:,1]<-.02)*(v[:,2]<.62*.95))[:,None]*np.array([1,1,1]),0,1)*np.where((v[:,1]<0)[:,None],1,np.array([.86,.9,1]))
    C.part('body',body,(-.3,-.26,.15),(.3,.26,1.1),.006,2400,bc,'fur',bones=['body','head'],pw=5)
    C.part('face',facef,(-.22,-.24,.66),(.22,-.08,.92),.005,500,H('#dfe9ff'),'fur',rigid='head')
    C.part('wing',wing,(-.92,-.22,.44),(.92,.34,.66),.005,2200,lambda v:(SNOW[None]*(1-ssm(.35,.8,np.abs(v[:,0])))[:,None]+PURP[None]*ssm(.35,.8,np.abs(v[:,0]))[:,None])*np.where((np.cos(np.abs(v[:,0])/.95*42)>.7)[:,None]&(v[:,1]>.06)[:,None],.8,1),'cloth',bones=['wing.L','wing2.L','wing.R','wing2.R'],pw=5,smooth=3)
    C.part('tail',tailf,(-.14,.04,.16),(.14,.36,.38),.005,300,PURP,'cloth',rigid='tail')
    C.part('feet',feet,(-.14,-.12,.1),(.14,.02,.24),.004,300,H('#ffc23c'),'skin',rigid='feet',smooth=1)
    C.part('beak',lambda P:spike(P,(0,-.17,.77),(0,-.23,.71),.03),(-.05,-.26,.68),(.05,-.14,.82),.004,120,H('#ffc23c'),'gloss',rigid='head')
    eyes(C,facef,.085,.8,.055,.055,'head',col=H('#ffe45c'))
    def mk():
        def fly(t,L=.5,amp=1):
            p=t/L*tau;a=S(p);return {'body@':(0,0,-.04*a),'body':(18,0,0),'head':(-16,0,0),'wing.L':(0,-38*a*amp-8,0),'wing2.L':(0,-28*S(p-.9)*amp,0),'wing.R':(0,38*a*amp+8,0),'wing2.R':(0,28*S(p-.9)*amp,0),'tail':(10*a,0,0),'feet':(40,0,0)}
        C.clip('move',.5,fly);C.clip('idle',.8,lambda t:fly(t,.8,.8))
        def attack(t):
            a,b=kf(t,[(0,(0,0)),(.25,(1,0)),(.4,(0,1)),(.55,(0,1)),(.8,(0,0))])
            return {'body@':(0,.12*a-.25*b,.1*a-.15*b),'body':(-20*a+50*b,0,0),'head':(10*a-35*b,0,0),'wing.L':(0,-50*a+30*b,-30*b),'wing.R':(0,50*a-30*b,30*b),'wing2.L':(0,-20*a+30*b,0),'wing2.R':(0,20*a-30*b,0),'feet':(-50*b,0,0)}
        C.clip('attack',.8,attack,False)
        C.clip('hit',.3,lambda t:{'body':(-25*S(t/.3*math.pi),0,0),'wing.L':(0,30*S(t/.3*math.pi),0),'wing.R':(0,-30*S(t/.3*math.pi),0)},False)
        C.clip('down',1.0,lambda t:{'root*':1-.999*ssm(.7,1,t),'body':(40*ssm(0,.5,t),0,400*t*t),'body@':(0,0,-.3*t*t),'wing.L':(0,60*ssm(0,.4,t),0),'wing.R':(0,-60*ssm(0,.4,t),0)},False)
    C.mk=mk;done(C,[('idle',.0,0),('idle',0,145),('move',.12,35),('move',.37,35),('attack',.4,45),('down',.4,30)],span=2.0)

if who=='gnome':   # 눈덩이 탄 큰발 난쟁이
    Z=.84
    J={'root':(V(0,0,0),None),'ball':(V(0,0,.42),'root'),'g':(V(0,0,Z),'root'),'gbody':(V(0,0,Z+.12),'g'),'ghead':(V(0,0,Z+.3),'gbody'),'hat':(V(0,0,Z+.48),'ghead'),'hat2':(V(0,.03,Z+.7),'hat')}
    for s,n in ((1,'L'),(-1,'R')): J['arm.'+n]=(V(.12*s,0,Z+.27),'gbody');J['leg.'+n]=(V(.07*s,0,Z+.1),'g')
    C=Char('gnome',J,1.0)
    def ball(P): q=P-V(0,0,.42);return np.linalg.norm(q,axis=-1)-.42-.012*np.sin(q[...,0]*17)*np.sin(q[...,1]*15+1)*np.sin(q[...,2]*16+2)-.004*np.sin(q[...,0]*50)*np.sin(q[...,2]*47)
    def gb(P): return su(ell(P,(0,0,Z+.2),(.15,.13,.14)),ell(P,(0,0,Z+.38),(.13,.12,.11)),.05)
    def beard(P): d=su(ell(P,(0,-.1,Z+.3),(.12,.06,.1)),spike(P,(0,-.11,Z+.26),(0,-.15,Z+.1),.08),.04);return fur(P,d,.005,95)
    def hatf(P):
        d=su(cone(P,(0,0,Z+.42),(0,.01,Z+.66),.17,.07),spike(P,(0,.01,Z+.66),(0,.12,Z+.92),.07),.05);return np.maximum(d,Z+.42-P[...,2])
    def limbs(P):
        Q=sym(P);return U(su(cone(Q,(.12,0,Z+.27),(.26,0,Z+.2),.04,.035),ell(Q,(.29,0,Z+.19),(.045,.04,.045)),.02),cone(Q,(.07,0,Z+.1),(.08,-.02,Z+.02),.045,.04))
    def feet(P): Q=sym(P);return si(ell(Q,(.09,-.08,Z+.02),(.085,.17,.06)),Z-.015-P[...,2]+.0,.01)*1 if False else np.maximum(ell(sym(P),(.09,-.08,Z+.02),(.085,.17,.06)),Z-.02-P[...,2])
    C.part('ball',ball,(-.46,-.46,-.02),(.46,.46,.86),.01,1800,lambda v:SNOW[None]*(1-.12*(np.sin(v[:,0]*17)*np.sin(v[:,1]*15+1)*np.sin(v[:,2]*16+2)<-.3))[:,None]*np.array([.93,.96,1]),'snow',rigid='ball',ao=True)
    C.part('gb',gb,(-.2,-.18,Z+.02),(.2,.18,Z+.52),.005,900,H('#3f5fb0'),'cloth',bones=['gbody','ghead'],pw=4)
    C.part('nose',lambda P:ell(P,(0,-.15,Z+.4),(.045,.045,.04)),(-.06,-.22,Z+.34),(.06,-.08,Z+.46),.004,200,H('#f0a58a'),'skin',rigid='ghead')
    C.part('beard',beard,(-.16,-.22,Z+.06),(.16,0,Z+.44),.005,700,SNOW,'fur',rigid='ghead')
    C.part('hat',hatf,(-.2,-.2,Z+.38),(.2,.26,Z+.96),.005,900,vgrad(H('#6a4fd0'),H('#9fd8ff'),Z+.45,Z+.9),'cloth',bones=['hat','hat2'],pw=4)
    C.part('brim',lambda P:fur(P,torus(P,(0,0,Z+.43),.155,.035),.004,90),(-.22,-.22,Z+.37),(.22,.22,Z+.5),.005,500,SNOW,'fur',rigid='ghead')
    C.part('limbs',limbs,(-.36,-.08,Z-.02),(.36,.08,Z+.34),.005,700,H('#3f5fb0'),'cloth',bones=['arm.L','arm.R','leg.L','leg.R'])
    C.part('feet',feet,(-.2,-.28,Z-.04),(.2,.12,Z+.1),.005,700,H('#8a5a3a'),'cloth',bones=['leg.L','leg.R'])
    def mk():
        L=.8
        def move(t):
            p=t/L*tau;a=S(2*p);return {'ball':(360*t/L,0,0),'g@':(0,.0,.012*abs(S(2*p))),'gbody':(10+4*a,0,6*S(p*2)),'ghead':(-6,0,0),'hat':(-6*a,0,0),'hat2':(-14*a-10,0,0),'arm.L':(0,-18*a-10,0),'arm.R':(0,-18*a+10,0),'leg.L':(40*S(2*p),0,0),'leg.R':(-40*S(2*p),0,0)}
        C.clip('move',L,move)
        C.clip('idle',1.6,lambda t:{'gbody':(0,5*S(t*tau/1.6),0),'arm.L':(0,-14*S(t*tau/1.6),0),'arm.R':(0,-14*S(t*tau/1.6),0),'hat2':(0,8*S(t*tau/1.6+1),0),'ball':(0,0,0)})
        def attack(t):
            a,b=kf(t,[(0,(0,0)),(.3,(1,0)),(.45,(0,1)),(.6,(0,1)),(.9,(0,0))])
            return {'root@':(0,.15*a-.3*b,0),'ball':(-60*a+180*b,0,0),'gbody':(-15*a+25*b,0,0),'arm.L':(-60*b,-40*a,0),'arm.R':(-60*b,40*a,0),'hat2':(20*a-30*b,0,0)}
        C.clip('attack',.9,attack,False)
        C.clip('hit',.3,lambda t:{'gbody':(-25*S(t/.3*math.pi),0,0),'arm.L':(0,-40*S(t/.3*math.pi),0),'arm.R':(0,40*S(t/.3*math.pi),0)},False)
        C.clip('down',1.0,lambda t:{'ball*':1-.999*ssm(.1,.6,t),'g@':(0,0,-.8*ssm(.1,.6,t)**2),'gbody':(-60*ssm(.2,.7,t),0,0),'arm.L':(0,-60*ssm(0,.3,t),0),'arm.R':(0,60*ssm(0,.3,t),0),'root*':1-.999*ssm(.8,1,t)},False)
    C.mk=mk;done(C,[('idle',0,0),('idle',0,145),('idle',.4,40),('move',.1,60),('attack',.45,45),('down',.55,30)])
