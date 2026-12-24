# 몹 2차(그림체 기준에 맞춘 다듬기): 주인공 동물과 나란히 세워도 밀리지 않게 얼굴·손발·얼음 갑옷을 더 만든다. 색 규칙: 차가운 색만, 빛은 청록
import sys;sys.argv=sys.argv[:1]+[(sys.argv[1] if len(sys.argv)>1 else '')+'_'];sys.path.insert(0,'.')
from mobs import *
who=sys.argv[1][:-1]
NAVY=H('#27356e');SK0=H('#34509c');SK1=H('#86b8f0');VIO=H('#3b3a78')
def octa(P,c,r,st=(1,1,1.6)): q=np.abs(P-np.array(c,float))/np.array(st,float);return (q.sum(-1)-r)*.577
def claws(Q,base,dirs,l,r): return U(*[cone(Q,base,base+np.array(d,float)*l,r,.004) for d in dirs])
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
    C.mk=lambda:biped_clips(C,.5,1.1);done(C,BSH)
