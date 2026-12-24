import sys;sys.path.insert(0,'.')
from people import *
exec(open('clips_people.py').read())
who=sys.argv[1]
SK=[H('#ffd2b0'),H('#f6c19a'),H('#e9a97c'),H('#c98a5e'),H('#ffdcc0'),H('#a86f48')]
def finish(C,atk,shots=None):
    C.build();people_clips(C,atk)
    C.sheet('out/%s.jpg'%C.name,shots or [(None,0,0),(None,0,145),('idle',.6,35),('walk',.2,60),('attack',.28,30),('cheer',.45,15),('down',.9,30)],res=(2400,640))
    C.export('out/%s.glb'%C.name)
if who=='hero':
    ORG=H('#ff8a3c')
    C=kid('hero',dict(skin=SK[0],hair=H('#5a3a28'),main=H('#27407a'),trim=ORG,mitt=ORG,pants=H('#2f3550'),boot=H('#c9692b')),
          {'pom':(V(0,.03,1.27),'head'),'scarf1':(V(.07,.12,.82),'chest'),'scarf2':(V(.10,.19,.68),'scarf1')},collar=False)
    C.part('beanie',beanie,(-.27,-.26,1.0),(.27,.26,1.28),.005,1300,ORG,'cloth',**HB)
    C.part('bcuff',beaniecuff,(-.28,-.27,.98),(.28,.27,1.2),.005,900,CREAM,'cloth',**HB)
    C.part('pom',pomf(V(0,.03,1.305)),(-.1,-.07,1.2),(.1,.13,1.4),.005,400,CREAM,'fur',rigid='pom')
    C.part('gog',lambda P:U(gband(P),gframe(P)),(-.28,-.28,1.0),(.28,.28,1.28),.004,900,INK,'gloss',smooth=1,**HB)
    C.part('lens',glens,(-.16,-.28,1.08),(.16,-.18,1.2),.003,300,grad2(H('#ffb347'),H('#ff5e7a'),1.11,1.17),'gloss',ao=False,**HB)
    def scarf(P):
        d=torus(P,(0,-.005,.87),.105,.048);d=np.maximum(d,-ell(P,HC,(.2,.185,.18)));knot=ell(P,(.085,-.07,.86),(.045,.04,.04))
        t=su(cone(P,(.07,.09,.86),(.085,.15,.76),.04,.038),cone(P,(.085,.15,.76),(.115,.2,.60),.038,.045),.02);t=np.maximum(t,np.abs((P-V(.1,.15,.7))@V(.6,-.8,0))-.018)
        return su(su(d,t,.02),knot,.02)-.002*np.sin(P[...,2]*160+P[...,0]*60)
    C.part('scarf',scarf,(-.2,-.2,.5),(.22,.3,.95),.005,1300,CREAM,'cloth',bones=['chest','scarf1','scarf2'],pw=4)
    def ball(P): q=P-(PR+V(-.035,-.02,-.035));return np.linalg.norm(q,axis=-1)-.062-.004*np.sin(q[...,0]*70)*np.sin(q[...,1]*60+1)*np.sin(q[...,2]*65)
    C.part('ball',ball,(-.5,-.12,.3),(-.3,.08,.5),.005,300,H('#f4f8ff'),'snow',rigid='prop')
    finish(C,'throw')
def tube(pts,r):
    return lambda P:U(*[cone(P,a,b,r) for a,b in zip(pts,pts[1:])])
if who=='sniper':
    TEAL=H('#19b3a6');W=H('#f7fbff')
    C=kid('sniper',dict(skin=SK[4],hair=H('#2b2f4a'),main=W,trim=TEAL,mitt=TEAL,pants=H('#1d6f78'),boot=H('#f0f4fa'),cuff=TEAL),
          {'tail1':(V(0,.19,1.13),'head'),'tail2':(V(0,.30,.98),'tail1')})
    def pony(P):
        d=su(cone(P,(0,.17,1.14),(0,.29,1.02),.055,.06),cone(P,(0,.29,1.02),(0,.30,.78),.06,.018),.04);return d-.003*np.sin(P[...,2]*90+P[...,0]*50)
    C.part('pony',pony,(-.1,.1,.72),(.1,.4,1.22),.005,600,H('#2b2f4a'),'cloth',bones=['head','tail1','tail2'],pw=4)
    C.part('tie',lambda P:torus((P-V(0,.2,1.12))@rot('x',-45),(0,0,0),.05,.02),(-.1,.1,1.03),(.1,.3,1.2),.004,200,TEAL,'cloth',**HB)
    def band(P):
        c=HC+V(0,.012,.0);return np.maximum(np.abs(ell(P,c,(.232,.218,.212)))-.012,np.abs(P[...,2]-1.13+.25*P[...,1])-.034)
    C.part('band',band,(-.27,-.26,1.0),(.27,.26,1.26),.005,700,TEAL,'cloth',**HB)
    C.part('top',lambda P:np.maximum(np.maximum(ell(P,HC+V(0,.012,.01),(.226,.213,.207)),-ell(P,HC,(.205,.19,.185))),1.1-P[...,2]-.3*P[...,1]),(-.25,-.25,1.0),(.25,.25,1.26),.006,500,H('#2b2f4a'),'cloth',**HB)
    def muff(P): Q=sym(P);q=Q-V(.225,.01,1.02);return ell(Q,(.225,.01,1.02),(.045,.07,.075))-.004*np.sin(q[...,1]*110)*np.sin(q[...,2]*110)
    C.part('muff',muff,(-.3,-.08,.92),(.3,.1,1.12),.005,500,W,'fur',**HB)
    hb=PR+V(0,-.02,0);fl,fr=hb+V(.065,0,.2),hb+V(-.065,0,.2)
    def frame(P): return su(su(cone(P,hb+V(0,0,-.07),hb+V(0,0,.09),.019,.017),cone(P,hb+V(0,0,.09),fl,.016,.013),.012),cone(P,hb+V(0,0,.09),fr,.016,.013),.012)
    pk=hb+V(0,.07,.2)
    C.part('sling',frame,tuple(hb-V(.1,.05,.1)),tuple(hb+V(.1,.05,.24)),.004,400,H('#9a6236'),'wood',rigid='prop')
    C.part('rubber',lambda P:U(cone(P,fl,pk,.006),cone(P,fr,pk,.006),ell(P,pk,(.028,.014,.024))),tuple(hb-V(.09,.02,-.16)),tuple(hb+V(.09,.1,.24)),.003,300,H('#e24a4a'),'gloss',rigid='prop',smooth=1)
    finish(C,'aim')
if who=='engineer':
    Y=H('#ffc531');G=H('#5b6472')
    C=kid('engineer',dict(skin=SK[2],hair=H('#3a2a22'),main=G,trim=Y,mitt=H('#3b4250'),pants=H('#3b4250'),boot=H('#e0a21c'),cuff=G),hair=None,eyes=False,mouth='open')
    def helm(P):
        c=HC+V(0,.012,.03);o=ell(P,c,(.248,.238,.228));i=ell(P,c,(.215,.203,.19));rim=1.06+.22*P[...,1]-P[...,2];d=np.maximum(np.maximum(o,-i),rim)
        Q=sym(P);d=su(d,ell(Q,(.215,.03,1.0),(.045,.075,.085)),.03);return np.maximum(d,-box(Q,(.07,.0,1.25),(.012,.07,.03),.01))-.0
    C.part('helm',helm,(-.3,-.28,.9),(.3,.28,1.3),.005,1500,Y,'gloss',**HB)
    C.part('hridge',lambda P:box(P,(0,.01,1.262),(.028,.16,.012),.012)+.0,(-.05,-.2,1.2),(.05,.2,1.3),.004,200,G,'gloss',**HB)
    C.part('gog',lambda P:U(gband(P,1.075,.0),gframe(P,1.03,-.212)),(-.3,-.3,.95),(.3,.3,1.15),.004,900,INK,'gloss',smooth=1,**HB)
    C.part('lens',lambda P:glens(P,1.03,-.226),(-.16,-.28,.97),(.16,-.16,1.1),.003,300,grad2(H('#59e0ff'),H('#b8fff0'),1.0,1.07),'gloss',ao=False,**HB)
    def pack(P): return su(box(P,(0,.2,.7),(.12,.06,.13),.04),su(cone(P,(.065,.25,.6),(.065,.25,.82),.045),cone(P,(-.065,.25,.6),(-.065,.25,.82),.045),.01),.02)
    C.part('pack',pack,(-.2,.1,.5),(.2,.33,.9),.005,700,Y*.95,'gloss',rigid='chest')
    C.part('pipe',tube([V(.065,.25,.84),V(.065,.25,.9),V(.12,.18,.9),V(.14,.08,.86)],.014),(-.0,.02,.8),(.2,.3,.95),.004,200,G*.8,'metal',rigid='chest',smooth=1)
    hb=PR+V(0,-.02,0)
    def wrench(P):
        d=box(P,hb+V(0,0,.1),(.016,.011,.17),.008);hd=np.maximum(np.linalg.norm((P-(hb+V(0,0,.29)))[...,[0,2]],axis=-1)-.055,np.abs(P[...,1]-hb[1])-.013)
        hd=np.maximum(hd,-box(P,hb+V(0,0,.325),(.024,.05,.04),.004));return su(d,hd,.01)
    C.part('wrench',wrench,tuple(hb-V(.08,.04,.1)),tuple(hb+V(.08,.04,.37)),.004,400,H('#c9d2de'),'metal',rigid='prop',smooth=1)
    finish(C,'smash')
if who=='barista':
    R=H('#d8463c');BR=H('#7a4a2c')
    C=kid('barista',dict(skin=SK[1],hair=H('#b5642e'),main=H('#f3e3c8'),trim=BR,mitt=R,pants=H('#5a3a2a'),boot=H('#8a5632')),band=False,puff=.4)
    def apron(P): d=np.maximum(np.abs(jacket(P,1,0)-.006)-.008,np.maximum(P[...,1]+.03,np.maximum(.5-P[...,2],P[...,2]-.74+.9*np.maximum(np.abs(P[...,0])-.07,0))));return d
    C.part('apron',apron,(-.2,-.2,.48),(.2,0,.8),.004,500,BR,'cloth',bones=['hips','spine','chest'])
    C.part('pocket',lambda P:np.maximum(np.abs(jacket(P,1,0)-.016)-.006,np.maximum(np.abs(P[...,0])-.06,np.abs(P[...,2]-.6)-.035))+1e3*(P[...,1]>0),(-.1,-.2,.54),(.1,-.1,.66),.004,160,H('#f3e3c8'),'cloth',bones=['hips','spine'])
    def beret(P):
        q=(P-V(.03,.0,1.2))@rot('y',14);return su(ell(q,(0,0,0),(.25,.24,.07)),ell(q,(0,0,-.03),(.2,.19,.06)),.03)
    C.part('beret',beret,(-.3,-.28,1.1),(.32,.28,1.32),.005,900,R,'cloth',**HB)
    C.part('stem',lambda P:cone(P,(.04,0,1.26),(.05,0,1.3),.012),(-.0,-.04,1.24),(.09,.04,1.33),.003,80,R,'cloth',**HB)
    Q0=V(.0,0,0)
    def bob(P): Q=sym(P);return su(ell(Q,(.17,.06,.97),(.07,.11,.1)),ell(P,(0,.15,.98),(.16,.09,.1)),.04)
    C.part('bob',bob,(-.28,-.08,.84),(.28,.28,1.1),.005,600,H('#b5642e'),'cloth',**HB)
    hb=PR+V(0,-.03,0)
    C.part('flask',lambda P:su(cone(P,hb+V(0,0,-.02),hb+V(0,0,.17),.052),cone(P,hb+V(0,0,.17),hb+V(0,0,.21),.036,.03),.015),tuple(hb-V(.08,.08,.1)),tuple(hb+V(.08,.08,.27)),.004,400,H('#d5dbe4'),'metal',rigid='prop')
    C.part('cap',lambda P:U(cone(P,hb+V(0,0,.215),hb+V(0,0,.25),.04),np.maximum(np.abs(np.linalg.norm((P-hb)[...,:2],axis=-1)-.054)-.006,np.abs(P[...,2]-hb[2]-.06)-.03)),tuple(hb-V(.08,.08,.0)),tuple(hb+V(.08,.08,.28)),.004,300,R,'gloss',rigid='prop')
    finish(C,'splash')
if who=='dj':
    PU=H('#7a4be0');PK=H('#ff4f9a');LM=H('#b6f23c')
    C=kid('dj',dict(skin=SK[3],hair=H('#30233f'),main=PU,trim=LM,mitt=PK,pants=H('#2a2340'),boot=PK,cuff=LM),eyes=False)
    def spikes(P):
        d=None
        for x,y,a in ((-.1,-.1,-25),(0,-.13,0),(.1,-.1,25),(-.06,.0,-12),(.07,.02,14),(0,.1,0)):
            c=cone(P,(x,y,1.17),(x*1.5,y*1.3-.02,1.32),.07,.012);d=c if d is None else su(d,c,.03)
        return su(d,ell(P,HC+V(0,.01,.08),(.2,.2,.14)),.03)
    C.part('spikes',spikes,(-.25,-.25,1.05),(.25,.25,1.36),.005,900,lambda v:H('#30233f')*(1-ssm(1.22,1.3,v[:,2]))[:,None]+LM*ssm(1.22,1.3,v[:,2])[:,None],'cloth',**HB)
    def phones(P):
        Q=sym(P);arc=np.maximum(np.abs(np.linalg.norm((P-V(0,.03,1.03))[...,[0,2]],axis=-1)-.245)-.012,np.abs(P[...,1]-.03)-.022);arc=np.maximum(arc,1.03-P[...,2])
        return su(arc,cone(Q,(.215,.03,1.02),(.255,.03,1.02),.08,.07),.01)
    C.part('phones',phones,(-.3,-.08,.9),(.3,.14,1.32),.005,900,INK,'gloss',**HB)
    C.part('pads',lambda P:cone(sym(P),(.255,.03,1.02),(.262,.03,1.02),.05),(-.3,-.05,.94),(.3,.1,1.1),.004,200,PK,'glow',ao=False,**HB)
    C.part('shades',lambda P:U(gframe(P,1.02,-.205),np.maximum(np.abs(ell(P,HC,(.222,.207,.2)))-.006,np.abs(P[...,2]-1.03)-.012)+1e3*(P[...,1]>.03)),(-.28,-.3,.95),(.28,.1,1.1),.004,700,INK,'gloss',smooth=1,**HB)
    C.part('lens',lambda P:glens(P,1.02,-.219),(-.16,-.28,.96),(.16,-.16,1.08),.003,300,grad2(PK,H('#ffd23c'),.99,1.06),'gloss',ao=False,**HB)
    hb=PR+V(0,-.02,.02)
    C.part('record',lambda P:np.maximum(np.linalg.norm((P-hb)[...,[1,2]],axis=-1)-.1,np.abs(P[...,0]-hb[0])-.006),tuple(hb-V(.03,.12,.12)),tuple(hb+V(.03,.12,.12)),.004,300,H('#1c1c24'),'gloss',rigid='prop',smooth=0)
    C.part('label',lambda P:np.maximum(np.linalg.norm((P-hb)[...,[1,2]],axis=-1)-.035,np.abs(P[...,0]-hb[0])-.009),tuple(hb-V(.03,.05,.05)),tuple(hb+V(.03,.05,.05)),.003,120,PK,'glow',rigid='prop',smooth=0,ao=False)
    finish(C,'pump')
if who=='goalie':
    R=H('#e23d3d');W=H('#f7f7fb')
    C=kid('goalie',dict(skin=SK[5],hair=H('#2a1e1a'),main=R,trim=W,mitt=H('#2b2f3d'),pants=H('#2b2f3d'),boot=H('#2b2f3d'),cuff=R),bulk=1.15,hair=None)
    def helm(P):
        c=HC+V(0,.012,.03);o=ell(P,c,(.25,.24,.23));i=ell(P,c,(.215,.203,.19));d=np.maximum(o,-i)
        face=box(P,(0,-.2,1.0),(.15,.2,.115),.06);return np.maximum(np.maximum(d,-face),.87-P[...,2])
    C.part('helm',helm,(-.3,-.28,.85),(.3,.28,1.3),.005,1500,W,'gloss',**HB)
    C.part('hstripe',lambda P:np.maximum(np.abs(ell(P,HC+V(0,.012,.03),(.253,.243,.233)))-.004,np.abs(P[...,0])-.035)+1e3*(P[...,2]<1.12),(-.06,-.28,1.1),(.06,.28,1.3),.004,200,R,'gloss',**HB)
    bars=[]
    def fm(a,z): return V(.2*math.sin(a),-.215*math.cos(a)-.005,z)
    def cage(P):
        d=None
        for z in (.93,.99,1.05,1.1):
            c=tube([fm(a,z) for a in np.linspace(-.85,.85,7)],.009)(P);d=c if d is None else np.minimum(d,c)
        for a in (-.5,0,.5): d=np.minimum(d,tube([fm(a,z) for z in (.9,1.0,1.13)],.009)(P))
        return d
    C.part('cage',cage,(-.2,-.26,.88),(.2,-.1,1.16),.0035,700,H('#c9d2de'),'metal',smooth=1,**HB)
    def pads(P):
        Q=sym(P);d=box(Q,(.105,-.085,.27),(.085,.04,.2),.035);return d-.006*np.cos(P[...,2]*2*math.pi/.1)
    C.part('pads',pads,(-.24,-.16,.04),(.24,0,.5),.005,700,lambda v:np.where((np.abs(v[:,2]-.27)<.045)[:,None],R,W),'cloth',bones=['shin.L','shin.R'])
    hb=PR+V(0,-.02,0);b0=hb+V(0,-.16,-.44)
    def stick(P): return su(cone(P,hb+V(0,.1,.28),b0,.014),box(P,b0+V(.09,-.0,.03),(.11,.012,.04),.01),.012)
    C.part('stick',stick,tuple(hb-V(.05,.22,.5)),tuple(hb+V(.24,.14,.32)),.004,500,lambda v:np.where((v[:,2]<.1)[:,None],H('#22242c'),H('#c9914e')),'wood',rigid='prop',smooth=1)
    finish(C,'slap')
