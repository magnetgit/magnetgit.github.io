# 주인공이 갈아 끼우는 무기 다섯 가지. 원점 = 손바닥, 팔을 내린 자세 기준(앞 -y, 손끝 쪽 -z)
import sys;sys.path.insert(0,'.')
from kit import *
from items import cyly,lump,spike,grain,WOOD,WOODD,SNOW,ICE,ICD,GOLD,RED
who=sys.argv[1]
def fin(C,ang=(0,60,150),span=None):
    C.build();C.sheet('out/%s.jpg'%C.name,[(None,0,a) for a in ang],span=span);C.export('out/%s.glb'%C.name)
J={'root':(V(0,0,0),None)}
if who=='w_ball':
    C=Char('w_ball',J);C.part('ball',lambda P:lump(P,(0,-.03,-.02),(.085,.085,.085),.006,60),(-.1,-.13,-.12),(.1,.07,.08),.006,600,SNOW,'snow',rigid='root');fin(C)
if who=='w_sling':
    C=Char('w_sling',J);a=V(0,-.1,0);fl=V(.085,-.27,0);fr=V(-.085,-.27,0);pk=V(0,-.25,.07)
    C.part('frame',lambda P:su(su(cone(P,(0,.06,0),a,.022,.02),cone(P,a,fl,.019,.015),.014),cone(P,a,fr,.019,.015),.014),(-.12,-.3,-.04),(.12,.09,.04),.004,700,grain(WOOD),'wood',rigid='root')
    C.part('grip',lambda P:cone(P,(0,.05,0),(0,-.05,0),.026)-.002*np.cos(P[...,1]*2*math.pi/.02),(-.04,-.07,-.04),(.04,.07,.04),.003,300,H('#2a2f3d'),'cloth',rigid='root',smooth=1)
    C.part('band',lambda P:U(cone(P,fl,pk,.007),cone(P,fr,pk,.007),ell(P,pk,(.032,.016,.026))),(-.1,-.29,-.02),(.1,-.2,.11),.003,400,RED,'gloss',rigid='root',smooth=1)
    C.part('caps',lambda P:U(ell(P,fl,(.022,.022,.022)),ell(P,fr,(.022,.022,.022))),(-.12,-.3,-.03),(.12,-.24,.03),.003,200,H('#ff8a3c'),'gloss',rigid='root')
    fin(C)
if who=='w_shovel':
    C=Char('w_shovel',J)
    C.part('shaft',lambda P:cone(P,(0,.3,0),(0,-.6,0),.02),(-.03,-.62,-.03),(.03,.32,.03),.005,300,grain(WOOD),'wood',rigid='root',smooth=1)
    C.part('handle',lambda P:su(torus(P,(0,.37,0),.055,.017,0),cone(P,(0,.3,0),(0,.32,0),.024),.01),(-.09,.28,-.03),(.09,.45,.03),.004,300,H('#ff8a3c'),'gloss',rigid='root')
    def blade(P):
        q=P-V(0,-.76,0);d=np.maximum(np.abs(q[...,2]+1.6*q[...,0]**2-.02-.25*np.maximum(-q[...,1],0)**2)-.009,np.maximum(np.abs(q[...,0])-.13,np.abs(q[...,1])-.17+.5*np.abs(q[...,0])**2*4*(q[...,1]<0)));return su(d,cone(P,(0,-.56,0),(0,-.64,.005),.026,.02),.015)
    C.part('blade',blade,(-.15,-.96,-.04),(.15,-.54,.1),.004,700,H('#c9d2de'),'metal',rigid='root',smooth=1)
    C.part('snow',lambda P:lump(P,(0,-.8,.045),(.09,.1,.04),.008,50),(-.12,-.93,.0),(.12,-.67,.11),.006,300,SNOW,'snow',rigid='root')
    fin(C,span=1.6)
if who=='w_blaster':
    C=Char('w_blaster',J);y=-.075
    def body(P):
        d=cone(P,(0,y,.26),(0,y,-.42),.075)-.012;d=np.maximum(d,-cone(P,(0,y,-.3),(0,y,-.6),.055));d=su(d,cone(P,(0,y,-.38),(0,y,-.5),.085,.1),.02);return np.maximum(d,-cone(P,(0,y,-.4),(0,y,-.6),.07))
    C.part('body',body,(-.13,-.2,-.54),(.13,.05,.3),.005,1100,H('#3f6fd0'),'gloss',rigid='root')
    C.part('rings',lambda P:U(*[torus(P,(0,y,z),.09,.014,2) for z in (.2,-.05,-.3)]),(-.12,-.2,-.34),(.12,.04,.24),.004,600,H('#ffc531'),'gloss',rigid='root')
    C.part('grip',lambda P:U(cone(P,(0,-.02,0),(0,y,-.02),.024),cone(P,(0,.0,-.36),(0,y,-.34),.022),box(P,(0,y,.29),(.05,.05,.03),.02)),(-.07,-.14,-.4),(.07,.04,.34),.004,400,H('#2a2f3d'),'cloth',rigid='root')
    C.part('tank',lambda P:su(cone(P,(0,y-.09,.1),(0,y-.17,.1),.05,.085),lump(P,(0,y-.2,.1),(.08,.05,.08),.006,60),.02),(-.1,-.34,.0),(.1,-.12,.2),.004,500,lambda v:np.where((v[:,1]<y-.17)[:,None],SNOW,H('#5b6472')),'snow',rigid='root')
    fin(C,span=1.4)
if who=='w_staff':
    C=Char('w_staff',J)
    C.part('shaft',lambda P:cone(P,(0,.5,0),(0,-.7,0),.02,.024)-.002*np.sin(P[...,1]*40),(-.04,-.72,-.04),(.04,.52,.04),.005,400,grain(H('#dfe8f5')),'wood',rigid='root',smooth=1)
    C.part('wrap',lambda P:U(torus(P,(0,.06,0),.024,.01,1),torus(P,(0,-.06,0),.024,.01,1),torus(P,(0,-.66,0),.03,.014,1)),(-.05,-.7,-.05),(.05,.09,.05),.003,300,H('#ffc531'),'metal',rigid='root')
    def head(P):
        c=V(0,-.86,0);d=U(spike(P,c+V(0,.1,0),c+V(0,-.2,0),.06),spike(P,c+V(0,-.02,0),c+V(.14,-.1,0),.035),spike(P,c+V(0,-.02,0),c+V(-.14,-.1,0),.035),spike(P,c+V(0,-.02,0),c+V(0,-.08,.13),.03),spike(P,c+V(0,-.02,0),c+V(0,-.08,-.13),.03));return d
    C.part('head',head,(-.17,-1.08,-.15),(.17,-.72,.15),.005,500,H('#8ff6ff'),'glow',rigid='root',flat=True,smooth=0,ao=False)
    fin(C,span=1.8)
