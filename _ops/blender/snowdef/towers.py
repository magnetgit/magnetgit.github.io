# 타워 동물 여덟: 몸은 수비대 공통 몸(people.py), 머리·꼬리·옷·전용 무기만 다름. 동작은 tbake.py 가 따로 굽는다
import sys;sys.path.insert(0,'.')
from people import *
who=sys.argv[1] if __name__=="__main__" else ""
INK2=H('#2b1d18');WD=H('#9a6236')
def mkhead(sn=(.09,.07,.07),sz=.965,ears=None,wide=1.0,extra=None):
    def f(P):
        Q=sym(P);d=ell(P,HC,(.215*wide,.2,.195));d=su(d,ell(P,(0,-.15-sn[1]*.5,sz),sn),.05);d=su(d,cone(P,(0,0,.80),(0,0,.9),.06),.03)
        if ears=='round':d=su(d,ell(Q,(.155,.02,1.2),(.062,.03,.062)),.02)
        if ears=='small':d=su(d,ell(Q,(.175,.03,1.16),(.04,.025,.04)),.015)
        if ears=='point':d=su(d,np.maximum(cone(Q,(.125,.02,1.15),(.175,.02,1.33),.075,.008),np.abs(Q[...,1]-.02)-.03),.02)
        if ears=='tuft':d=su(d,np.maximum(cone(Q,(.12,.02,1.15),(.15,.03,1.38),.06,.006),np.abs(Q[...,1]-.025)-.028),.02)
        if ears=='long':d=su(d,np.maximum(cone(Q,(.12,.03,1.17),(.19,.04,1.4),.05,.02),np.abs(Q[...,1]-.035)-.026),.02)
        if ears=='side':d=su(d,ell(Q,(.255,.03,1.1),(.085,.022,.042),rot('y',-22)),.02)
        if extra is not None:d=su(d,extra(P),.03)
        return d
    return f
def pat(base,*rules):
    def f(v):
        c=np.tile(np.asarray(base,float),(len(v),1))
        for m,col in rules:
            w=np.clip(-m(v)/.012,0,1)[:,None];c=c*(1-w)+np.asarray(col,float)*w
        return c
    return f
def muz(sn,sz,k=1.0): return lambda v:ell(v,(0,-.15-sn[1]*.5,sz-.01),(sn[0]*k,sn[1]*1.3,sn[2]*k))
def inear(kind):
    c={'point':((.15,-.01,1.23),(.03,.03,.06)),'tuft':((.135,-.0,1.24),(.025,.03,.07)),'long':((.155,.0,1.28),(.022,.03,.08)),'round':((.155,-.005,1.2),(.035,.03,.035)),'side':((.255,.005,1.1),(.055,.03,.025))}[kind]
    return lambda v:ell(sym(v),*c)
TB={'tail1':(V(0,.14,.52),'hips'),'tail2':(V(0,.3,.5),'tail1')}
def tube(pts,r,r2=None):
    rr=np.linspace(r,r2 if r2 is not None else r,len(pts))
    return lambda P:U(*[cone(P,a,b,ra,rb) for a,b,ra,rb in zip(pts,pts[1:],rr,rr[1:])])
def critter(name,pal,headf,hcol,sn,sz,nose=H('#2b1d18'),bulk=1,puff=1,band=True,collar=True,tail=None,tcol=None,tb=None,eyes=(.085,1.02),eyer=(.03,.04),extraJ={},mouth=True,legr=1):
    J=dict(J0);J['prop']=(PR,'hand.R');J.update(TB if tb is None else tb);J.update(extraJ);C=Char(name,J);h=.006
    C.part('head',headf,(-.36,-.42,.78),(.36,.24,1.46),h,2300,hcol,'fur',**HB)
    C.part('jacket',lambda P:jacket(P,bulk,puff),(-.5,-.22,.48),(.5,.22,.92),h,2400,pal['main'],'cloth',bones=BODY)
    C.part('trim',lambda P:trim(P,bulk,band,collar),(-.5,-.24,.47),(.5,.24,.92),.005,1500,pal['trim'],'cloth',bones=BODY)
    C.part('zip',lambda P:zipf(P,bulk),(-.03,-.2,.5),(.03,-.1,.86),.004,100,pal.get('zip',H('#ffd76a')),'metal',bones=['spine','chest'])
    C.part('mitt',mitt,(-.5,-.12,.36),(.5,.1,.56),.005,600,pal['mitt'],'fur',bones=['hand.L','hand.R'])
    C.part('pants',lambda P:pants(P,legr),(-.24,-.2,.08),(.24,.2,.58),h,1400,pal['pants'],'cloth',bones=['hips','thigh.L','shin.L','thigh.R','shin.R'])
    C.part('boot',boot,(-.2,-.19,0),(.2,.12,.2),.005,700,pal['boot'],'cloth',bones=['foot.L','foot.R'])
    C.part('bootcuff',bootcuff,(-.2,-.1,.1),(.2,.12,.2),.005,300,pal.get('cuff',CREAM),'fur',bones=['foot.L','foot.R'])
    C.part('sole',sole,(-.2,-.19,0),(.2,.12,.05),.004,300,H('#3a2c26'),'cloth',bones=['foot.L','foot.R'])
    if tail is not None:C.part('tail',tail,(-.25,.05,.1),(.25,.75,1.25),.006,900,tcol,'fur',bones=['hips','tail1','tail2'],pw=4)
    for s in (1,-1):
        v,f=ondisc(headf,eyes[0]*s,eyes[1],eyer[0],eyer[1],.003);C.raw('eye%d'%s,v,f,INK2,'gloss',**HB)
        v,f=ondisc(headf,eyes[0]*s+.011,eyes[1]+.016,.01,.012,.012,10);C.raw('gl%d'%s,v,f,(1,1,1),'glow',**HB)
    if nose is not None:
        ty=-.15-sn[1]*1.5
        C.part('nose',lambda P:ell(P,(0,ty+.012,sz+sn[2]*.42),(.03,.022,.022)),(-.05,ty-.03,sz-.02),(.05,ty+.05,sz+.1),.003,120,nose,'gloss',**HB)
    if mouth:
        v,f=ondisc(headf,0,sz-sn[2]*.45,.022,.009,.003,12,.2);C.raw('mouth',v,f,H('#7a2f2a'),'skin',**HB)
    return C
# 오른팔 기준 좌표: (옆, 앞, 위) — 팔을 내렸을 때 기준. 무기는 이 좌표로 만든다
AR=D*MR;SD=np.cross(V(0,-1,0),-AR)
def lp(P,o=V(0,0,0)): q=P-(PR+o);return np.stack([q@SD,-q[...,1],-(q@AR)],-1)
def prop(C,n,f,ext,h,tris,col,mat='wood',**kw):
    lo=PR-ext;hi=PR+ext;C.part(n,lambda P:f(lp(P)),tuple(lo),tuple(hi),h,tris,(lambda v:col(lp(v))) if callable(col) else col,mat,rigid='prop',**kw)
def finish(C,span=None):
    C.build();C.sheet('out/%s.jpg'%C.name,[(None,0,0),(None,0,40),(None,0,150)],res=(1500,640));C.export('out/%s.glb'%C.name)
def scarf(P):
    d=torus(P,(0,-.005,.87),.105,.048);d=np.maximum(d,-ell(P,HC,(.2,.185,.18)));knot=ell(P,(.085,-.07,.86),(.045,.04,.04))
    t=su(cone(P,(.07,.09,.86),(.085,.15,.76),.04,.038),cone(P,(.085,.15,.76),(.115,.2,.60),.038,.045),.02);t=np.maximum(t,np.abs((P-V(.1,.15,.7))@V(.6,-.8,0))-.018)
    return su(su(d,t,.02),knot,.02)-.002*np.sin(P[...,2]*160+P[...,0]*60)
E=V(.6,.6,.6)
if who=='penguin':   # 석궁수
    TEAL=H('#19b3a6');W=H('#f7fbff');NV=H('#27324f');sn=(.05,.03,.04);sz=.99
    hf=mkhead(sn,sz)
    hc=pat(NV,(lambda v:np.minimum(ell(sym(v),(.085,-.13,1.01),(.1,.12,.12)),ell(v,(0,-.14,.93),(.13,.1,.08))),W))
    C=critter('t_penguin',dict(main=W,trim=TEAL,mitt=NV,pants=H('#1d6f78'),boot=H('#ff9a3c'),cuff=TEAL),hf,hc,sn,sz,nose=None,mouth=False,tail=lambda P:cone(P,(0,.12,.5),(0,.24,.44),.06,.02),tcol=NV)
    C.part('beak',lambda P:np.maximum(cone(P,(0,-.17,.985),(0,-.31,.965),.055,.012),np.abs(P[...,2]-.975)-.032),(-.07,-.33,.92),(.07,-.14,1.04),.004,200,H('#ff9a3c'),'gloss',**HB)
    def band(P): return np.maximum(np.abs(ell(P,HC+V(0,.012,0),(.232,.218,.212)))-.012,np.abs(P[...,2]-1.14+.25*P[...,1])-.03)
    C.part('band',band,(-.27,-.26,1.0),(.27,.26,1.26),.005,700,TEAL,'cloth',**HB)
    def muff(P): Q=sym(P);q=Q-V(.225,.01,1.03);return ell(Q,(.225,.01,1.03),(.045,.07,.075))-.004*np.sin(q[...,1]*110)*np.sin(q[...,2]*110)
    C.part('muff',muff,(-.3,-.08,.93),(.3,.1,1.13),.005,500,W,'fur',**HB)
    # 고드름 석궁: 팔 방향(아래=앞으로 뻗으면 앞)으로 길게
    def stock(L): return su(box(L,(0,0,-.1),(.022,.028,.2),.012),box(L,(0,.06,.03),(.018,.05,.03),.012),.02)
    def limb(L): x=L[...,0];return np.maximum(np.abs(np.sqrt((L[...,2]+.02+1.6*x*x)**2+(L[...,1])**2)-.0)-.016,np.abs(x)-.2)
    prop(C,'xstock',stock,E*.45,.005,500,WD)
    prop(C,'xlimb',lambda L:limb(L-V(0,-.0,-.25)),E*.45,.004,400,TEAL,'gloss')
    prop(C,'xstring',lambda L:U(cone(L,(.2,0,-.35),(0,0,-.1),.005),cone(L,(-.2,0,-.35),(0,0,-.1),.005)),E*.45,.003,200,W,'gloss',smooth=1)
    prop(C,'xbolt',lambda L:cone(L,(0,-.035,-.08),(0,-.035,-.4),.016,.003),E*.5,.003,200,H('#8ff6ff'),'ice',flat=True,smooth=0,ao=False)
    finish(C)
if who=='squirrel':  # 도토리 연발수
    OR=H('#d9763a');CR=H('#fff0d8');sn=(.075,.05,.06);sz=.96;hf=mkhead(sn,sz,'tuft')
    hc=pat(OR,(muz(sn,sz,1.25),CR),(inear('tuft'),H('#7a3d22')))
    def tail(P):
        d=su(cone(P,(0,.13,.5),(0,.36,.56),.06,.11),cone(P,(0,.36,.56),(0,.36,.95),.11,.14),.06);d=su(d,cone(P,(0,.36,.95),(0,.24,1.12),.14,.07),.06)
        return d-.006*np.sin(P[...,2]*70)*np.sin(P[...,0]*60+1)
    G1=H('#3f8f4f')
    C=critter('t_squirrel',dict(main=G1,trim=H('#ffc531'),mitt=OR,pants=H('#5a3a2a'),boot=H('#8a5632')),hf,hc,sn,sz,tail=tail,tcol=lambda v:np.where((v[:,2]>.98)[:,None],CR,OR),tb={'tail1':(V(0,.14,.52),'hips'),'tail2':(V(0,.36,.72),'tail1')},collar=False)
    C.part('gog',lambda P:U(gband(P),gframe(P)),(-.28,-.28,1.0),(.28,.28,1.28),.004,900,INK,'gloss',smooth=1,**HB)
    C.part('lens',glens,(-.16,-.28,1.08),(.16,-.18,1.2),.003,300,grad2(H('#ffb347'),H('#ff5e7a'),1.11,1.17),'gloss',ao=False,**HB)
    C.part('scarf',scarf,(-.2,-.2,.5),(.22,.3,.95),.005,1100,H('#ffc531'),'cloth',bones=['chest'],pw=4)
    # 도토리 연발 새총통: 통 + 도토리 탄창
    prop(C,'gun',lambda L:su(su(cone(L,(0,0,.02),(0,0,-.3),.034,.03),box(L,(0,.05,.04),(.018,.045,.03),.012),.015),cone(L,(0,0,-.3),(0,0,-.34),.042),.008),E*.45,.005,500,WD)
    prop(C,'drum',lambda L:np.maximum(np.linalg.norm((L-V(0,-.085,-.1))[...,[1,2]],axis=-1)-.075,np.abs(L[...,0])-.035)-.008,E*.4,.005,400,H('#ffc531'),'gloss')
    prop(C,'acorn',lambda L:su(ell(L,(0,-.085,-.1),(.05,.04,.04)),ell(L,(0,0,-.37),(.03,.03,.04)),.0),E*.5,.004,300,H('#7a4a2c'),'gloss')
    finish(C)
if who=='beaver':    # 포수
    BR=H('#8a5a3a');CR=H('#f1d9b5');Y=H('#ffc531');G=H('#5b6472');sn=(.105,.06,.075);sz=.95;hf=mkhead(sn,sz,'small',1.05)
    hc=pat(BR,(muz(sn,sz,1.15),CR))
    def tail(P): q=(P-V(0,.3,.33))@rot('x',38);return su(ell(q,(0,0,0),(.12,.2,.03)),cone(P,(0,.12,.48),(0,.2,.42),.05),.03)-.003*np.sin(q[...,0]*90)*np.sin(q[...,1]*90)
    C=critter('t_beaver',dict(main=G,trim=Y,mitt=BR,pants=H('#3b4250'),boot=H('#e0a21c'),cuff=G),hf,hc,sn,sz,tail=tail,tcol=H('#4a3328'),tb={'tail1':(V(0,.14,.5),'hips'),'tail2':(V(0,.3,.34),'tail1')})
    C.part('teeth',lambda P:box(P,(0,-.262,.9),(.026,.008,.026),.006),(-.05,-.3,.86),(.05,-.22,.95),.003,80,H('#fffbe8'),'gloss',**HB)
    def helm(P):
        c=HC+V(0,.012,.03);o=ell(P,c,(.25,.24,.23));i=ell(P,c,(.218,.206,.193));rim=1.09+.22*P[...,1]-P[...,2];return np.maximum(np.maximum(o,-i),rim)
    C.part('helm',helm,(-.3,-.28,.95),(.3,.28,1.3),.005,1300,Y,'gloss',**HB)
    C.part('hridge',lambda P:box(P,(0,.01,1.262),(.028,.16,.012),.012),(-.05,-.2,1.2),(.05,.2,1.3),.004,200,G,'gloss',**HB)
    # 통나무 눈대포: 팔 방향으로 굵고 짧게, 나무껍질 + 쇠테
    def log(L): d=cone(L,(0,-.06,.2),(0,-.06,-.34),.085)-.006*np.sin(np.arctan2(L[...,0],L[...,1]+.06)*9);return np.maximum(d,-cone(L,(0,-.06,-.2),(0,-.06,-.5),.06))
    prop(C,'log',log,E*.55,.006,900,lambda L:np.where((np.linalg.norm(L[:,[0,1]]+V(0,.06),axis=1)<.068)[:,None],H('#e8c48e'),H('#7a4a2c')),'wood')
    prop(C,'hoop',lambda L:U(*[torus(L,(0,-.06,z),.09,.013,2) for z in (.13,-.3)]),E*.5,.004,400,G,'metal')
    prop(C,'grip',lambda L:U(cone(L,(0,-.01,0),(0,-.06,0),.022),cone(L,(0,.0,-.2),(0,-.06,-.2),.02)),E*.4,.004,200,INK,'cloth')
    prop(C,'snowcap',lambda L:ell(L,(0,-.06,-.33),(.055,.055,.03)),E*.5,.005,200,H('#f4f8ff'),'snow')
    finish(C)
if who=='reindeer':  # 바리스타
    TN=H('#b98656');CR=H('#f6e6cc');R=H('#d8463c');BRN=H('#7a4a2c');sn=(.085,.085,.07);sz=.955;hf=mkhead(sn,sz,'side')
    hc=pat(TN,(muz(sn,sz,1.1),CR),(inear('side'),H('#f0c7a8')))
    C=critter('t_reindeer',dict(main=H('#f3e3c8'),trim=BRN,mitt=R,pants=H('#5a3a2a'),boot=H('#8a5632')),hf,hc,sn,sz,band=False,puff=.4,tail=lambda P:ell(P,(0,.17,.52),(.05,.05,.06)),tcol=CR)
    def ant(P):
        Q=sym(P);return U(tube([V(.09,.02,1.2),V(.15,.03,1.32),V(.22,.02,1.42),V(.25,.0,1.5)],.022,.012)(Q),tube([V(.15,.03,1.32),V(.11,-.02,1.42)],.016,.01)(Q),tube([V(.22,.02,1.42),V(.29,.02,1.44)],.014,.009)(Q))
    C.part('antler',ant,(-.34,-.06,1.15),(.34,.08,1.54),.004,700,H('#e9d2a8'),'wood',smooth=1,**HB)
    def apron(P): return np.maximum(np.abs(jacket(P,1,0)-.006)-.008,np.maximum(P[...,1]+.03,np.maximum(.5-P[...,2],P[...,2]-.74+.9*np.maximum(np.abs(P[...,0])-.07,0))))
    C.part('apron',apron,(-.2,-.2,.48),(.2,0,.8),.004,500,BRN,'cloth',bones=['hips','spine','chest'])
    def beret(P): q=(P-V(.02,-.02,1.215))@rot('y',10);return su(ell(q,(0,0,0),(.15,.15,.05)),ell(q,(0,0,-.02),(.12,.12,.04)),.02)
    C.part('beret',beret,(-.2,-.2,1.14),(.22,.16,1.3),.005,600,R,'cloth',**HB)
    # 핫초코 주전자: 손잡이를 쥐고 몸통은 손 아래
    def kettle(L): d=su(cone(L,(0,-.02,-.08),(0,-.02,-.24),.085,.1),ell(L,(0,-.02,-.08),(.085,.085,.05)),.02);return su(d,tube([V(0,.06,-.17),V(0,.15,-.12),V(0,.2,-.04)],.026,.016)(L),.015)
    prop(C,'kettle',kettle,E*.5,.005,900,R,'gloss')
    prop(C,'khandle',lambda L:U(np.maximum(np.abs(np.linalg.norm((L-V(0,-.02,-.05))[...,[0,2]],axis=-1)-.07)-.012,np.abs(L[...,1]+.02)-.014)+1e3*(L[...,2]<-.07),cone(L,(0,-.02,-.005),(0,-.02,-.03),.022)),E*.4,.004,300,INK,'cloth')
    prop(C,'klid',lambda L:su(ell(L,(0,-.02,-.035),(.05,.05,.02)),ell(L,(0,-.02,-.01),(.016,.016,.016)),.008),E*.3,.004,200,H('#ffc531'),'metal')
    finish(C)
if who=='raccoon':   # 디제이
    GY=H('#8d95a3');DK=H('#30343f');CR=H('#f4f1ea');PU=H('#7a4be0');PK=H('#ff4f9a');LM=H('#b6f23c');sn=(.075,.065,.06);sz=.955;hf=mkhead(sn,sz,'point')
    hc=pat(GY,(muz(sn,sz,1.2),CR),(lambda v:ell(sym(v),(.1,-.16,1.02),(.085,.09,.05),rot('y',-18)),DK),(inear('point'),DK))
    def tail(P): return su(cone(P,(0,.13,.5),(0,.38,.44),.06,.09),cone(P,(0,.38,.44),(0,.6,.6),.09,.05),.05)-.004*np.sin(P[...,1]*80)
    C=critter('t_raccoon',dict(main=PU,trim=LM,mitt=DK,pants=H('#2a2340'),boot=PK,cuff=LM),hf,hc,sn,sz,tail=tail,tcol=lambda v:np.where((np.sin((v[:,1]+v[:,2]*.5)*42)>0)[:,None],DK,GY),tb={'tail1':(V(0,.14,.5),'hips'),'tail2':(V(0,.38,.45),'tail1')})
    def phones(P):
        Q=sym(P);arc=np.maximum(np.abs(np.linalg.norm((P-V(0,.05,1.03))[...,[0,2]],axis=-1)-.25)-.012,np.abs(P[...,1]-.05)-.022);arc=np.maximum(arc,1.03-P[...,2])
        return su(arc,cone(Q,(.215,.05,1.02),(.26,.05,1.02),.075,.066),.01)
    C.part('phones',phones,(-.3,-.06,.9),(.3,.16,1.32),.005,900,INK,'gloss',**HB)
    C.part('pads',lambda P:cone(sym(P),(.26,.05,1.02),(.267,.05,1.02),.046),(-.3,-.03,.94),(.3,.12,1.1),.004,200,PK,'glow',ao=False,**HB)
    # 썰매 스피커(붐박스): 손잡이를 쥐고 상자는 손 아래, 스피커 앞면은 앞
    prop(C,'box',lambda L:box(L,(0,0,-.17),(.17,.07,.1),.03),E*.5,.006,700,PU*.8,'gloss')
    prop(C,'bhandle',lambda L:np.maximum(np.abs(box(L,(0,0,-.04),(.09,.012,.04),.02))-.012,np.abs(L[...,1])-.016),E*.4,.004,300,INK,'cloth')
    prop(C,'cones',lambda L:U(cone(L,(.085,-.07,-.17),(.085,-.085,-.17),.06),cone(L,(-.085,-.07,-.17),(-.085,-.085,-.17),.06)),E*.5,.004,300,DK,'gloss')
    prop(C,'dots',lambda L:U(cone(L,(.085,-.08,-.17),(.085,-.092,-.17),.025),cone(L,(-.085,-.08,-.17),(-.085,-.092,-.17),.025)),E*.5,.003,160,LM,'glow',ao=False)
    finish(C)
if who=='walrus':    # 수문장
    WB=H('#a8735a');CR=H('#e8c9b0');R=H('#e23d3d');W=H('#f7f7fb');DK=H('#2b2f3d');sn=(.14,.07,.085);sz=.945;hf=mkhead(sn,sz,None,1.06)
    hc=pat(WB,(muz(sn,sz,1.05),CR))
    C=critter('t_walrus',dict(main=R,trim=W,mitt=DK,pants=DK,boot=DK,cuff=R),hf,hc,sn,sz,bulk=1.15,tail=None,eyes=(.095,1.04))
    C.part('tusk',lambda P:cone(sym(P),(.06,-.255,.92),(.068,-.27,.78),.024,.008),(-.11,-.31,.76),(.11,-.2,.95),.004,260,H('#fffbe8'),'gloss',**HB)
    def helm(P):
        c=HC+V(0,.012,.03);o=ell(P,c,(.25,.24,.23));i=ell(P,c,(.222,.21,.196));d=np.maximum(o,-i);return np.maximum(d,1.1+.3*P[...,1]-P[...,2])
    C.part('helm',helm,(-.3,-.28,.95),(.3,.28,1.3),.005,1200,W,'gloss',**HB)
    C.part('hstripe',lambda P:np.maximum(np.abs(ell(P,HC+V(0,.012,.03),(.253,.243,.233)))-.004,np.abs(P[...,0])-.035)+1e3*(P[...,2]<1.14),(-.06,-.28,1.1),(.06,.28,1.3),.004,200,R,'gloss',**HB)
    def pads(P): Q=sym(P);d=box(Q,(.105,-.085,.27),(.085,.04,.2),.035);return d-.006*np.cos(P[...,2]*2*math.pi/.1)
    C.part('pads',pads,(-.24,-.16,.04),(.24,0,.5),.005,700,lambda v:np.where((np.abs(v[:,2]-.27)<.045)[:,None],R,W),'cloth',bones=['shin.L','shin.R'])
    hb=PR+V(0,-.02,0);b0=hb+V(0,-.16,-.44)
    def stick(P): return su(cone(P,hb+V(0,.1,.28),b0,.014),box(P,b0+V(.09,-.0,.03),(.11,.012,.04),.01),.012)
    C.part('stick',stick,tuple(hb-V(.05,.22,.5)),tuple(hb+V(.24,.14,.32)),.004,500,lambda v:np.where((v[:,2]<.1)[:,None],H('#22242c'),H('#c9914e')),'wood',rigid='prop',smooth=1)
    finish(C)
if who=='otter':     # 낚시꾼
    BR=H('#7a5338');CR=H('#f0dcc0');OL=H('#6f8f3a');NV=H('#2f4a7a');sn=(.1,.055,.065);sz=.955;hf=mkhead(sn,sz,'small',1.03)
    hc=pat(BR,(lambda v:np.minimum(muz(sn,sz,1.25)(v),ell(v,(0,-.1,.9),(.14,.12,.08))),CR))
    C=critter('t_otter',dict(main=H('#ffb347'),trim=NV,mitt=BR,pants=NV,boot=H('#3a6a4a'),cuff=CREAM),hf,hc,sn,sz,tail=lambda P:cone(P,(0,.12,.5),(0,.5,.22),.085,.03),tcol=BR,tb={'tail1':(V(0,.14,.5),'hips'),'tail2':(V(0,.32,.36),'tail1')})
    def hat(P):
        c=HC+V(0,.01,.1);crown=np.maximum(np.maximum(ell(P,c,(.2,.19,.16)),-ell(P,HC,(.213,.198,.193))),1.13-P[...,2]);r=np.linalg.norm((P-c)[...,:2],axis=-1)
        brim=np.maximum(np.abs(P[...,2]-1.14+.25*(r-.19))-.012,r-.31);brim=np.maximum(brim,.185-r);return su(crown,brim,.015)
    C.part('hat',hat,(-.34,-.34,1.03),(.34,.34,1.32),.005,1000,OL,'cloth',**HB)
    C.part('hatband',lambda P:np.maximum(np.abs(ell(P,HC+V(0,.01,.1),(.205,.195,.165)))-.006,np.abs(P[...,2]-1.165)-.018),(-.24,-.24,1.12),(.24,.24,1.22),.004,300,NV,'cloth',**HB)
    # 얼음낚시 낚싯대: 앞·위로 뻗은 대, 줄, 찌
    tip=V(0,.75,-.28)
    prop(C,'rod',lambda L:cone(L,(0,-.1,.04),tip,.017,.006),V(.45,.98,.55),.005,300,WD)
    prop(C,'reel',lambda L:np.maximum(np.linalg.norm((L-V(.03,.1,-.07))[...,[1,2]],axis=-1)-.04,np.abs(L[...,0]-.035)-.018),E*.4,.004,200,H('#c9d2de'),'metal')
    prop(C,'line',lambda L:cone(L,tip,tip+V(0,.02,.3),.004),V(.45,.98,.55),.003,80,W if False else H('#f7fbff'),'gloss',smooth=1)
    prop(C,'bob',lambda L:su(ell(L,tip+V(0,.02,.33),(.035,.035,.04)),cone(L,tip+V(0,.02,.36),tip+V(-.03,.02,.42),.007),.005),V(.45,.98,.55),.004,200,lambda L:np.where((L[:,2]<(tip[2]+.33))[:,None],H('#e23d3d'),H('#f7fbff')),'gloss')
    finish(C)
if who=='alpaca':    # 응원단
    CR=H('#f6ecd8');TN=H('#d9b98c');PK=H('#ff7aa8');SK=H('#59c7e8');sn=(.075,.09,.065);sz=.96;hf=mkhead(sn,sz,'long',extra=lambda P:ell(P,HC+V(0,.0,.15),(.17,.17,.12))-.012*np.sin(P[...,0]*45)*np.sin(P[...,1]*45+1)*np.sin(P[...,2]*45))
    hc=pat(CR,(muz(sn,sz,1.0),TN),(inear('long'),H('#f0b9a8')))
    C=critter('t_alpaca',dict(main=SK,trim=CR,mitt=CR,pants=H('#3f4f8f'),boot=PK,cuff=CR),hf,hc,sn,sz,collar=False,tail=lambda P:ell(P,(0,.18,.54),(.07,.07,.07))-.008*np.sin(P[...,0]*60)*np.sin(P[...,2]*60),tcol=CR)
    C.part('scarf',scarf,(-.2,-.2,.5),(.22,.3,.95),.005,1100,PK,'cloth',bones=['chest'],pw=4)
    # 뜨개 깃발: 대는 앞(팔 굽히면 위)으로, 깃발은 옆으로
    prop(C,'pole',lambda L:cone(L,(0,-.12,0),(0,.8,0),.016),V(.45,.98,.55),.005,200,WD)
    prop(C,'knob',lambda L:ell(L,(0,.82,0),(.03,.03,.03)),V(.45,.98,.55),.004,100,H('#ffc531'),'metal')
    def flag(L): q=L-V(-.17,.62,0);return np.maximum(np.maximum(np.abs(q[...,0])-.16,np.abs(q[...,1])-.13+.25*np.maximum(-q[...,0],0)*(np.abs(q[...,1])<.2)),np.abs(q[...,2]-.02*np.sin(q[...,0]*22))-.009)
    prop(C,'flag',flag,V(.45,.98,.55),.005,500,lambda L:np.where((np.sin(L[:,1]*60)>0)[:,None],PK,H('#fff3df')),'cloth')
    finish(C)
