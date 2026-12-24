# 아이템·타워 도구·건물·상대 진영. 움직이는 부품은 뼈 이름으로 나눠 둠
import sys;sys.path.insert(0,'.')
from kit import *
who=sys.argv[1] if __name__=="__main__" else ""
WOOD=H('#a8713f');WOODD=H('#70482a');SNOW=H('#f4f8ff');ICE=H('#a8dcff');ICD=H('#4f8fd6');GOLD=H('#ffcf4a');RED=H('#d8463c');WARM=H('#ffb24a')
def R0(extra={}): J={'root':(V(0,0,0),None)};J.update(extra);return J
def cylz(P,c,r,h): q=P-np.array(c,float);return np.maximum(np.linalg.norm(q[...,:2],axis=-1)-r,np.abs(q[...,2])-h)
def cyly(P,c,r,h): q=P-np.array(c,float);return np.maximum(np.linalg.norm(q[...,[0,2]],axis=-1)-r,np.abs(q[...,1])-h)
def cylx(P,c,r,h): q=P-np.array(c,float);return np.maximum(np.linalg.norm(q[...,[1,2]],axis=-1)-r,np.abs(q[...,0])-h)
def lump(P,c,r,a=.012,f=30): q=P-np.array(c,float);return ell(P,c,r)-a*np.sin(q[...,0]*f)*np.sin(q[...,1]*f+1)*np.sin(q[...,2]*f+2)
def spike(P,a,b,r): return cone(P,a,b,r,.004)
def fac(base,amp=.12): return lambda v:np.clip(base[None]*(1+amp*np.sin(v[:,0]*23+v[:,1]*31+v[:,2]*17))[:,None],0,1)
def grain(base): return lambda v:np.clip(base[None]*(1+.1*np.sin(v[:,2]*60+3*np.sin(v[:,0]*9+v[:,1]*7)))[:,None],0,1)
def fin(C,ang=(0,35,145),res=(1500,560),span=None):
    C.build();C.sheet('out/%s.jpg'%C.name,[(None,0,a) for a in ang],res=res,span=span);C.export('out/%s.glb'%C.name)
if who=='snowball':
    C=Char('snowball',R0());C.part('ball',lambda P:lump(P,(0,0,.09),(.09,.09,.09),.006,60),(-.11,-.11,-.02),(.11,.11,.2),.006,640,SNOW,'snow',rigid='root');fin(C)
if who=='coin':
    C=Char('coin',R0())
    def f(P): d=cyly(P,(0,0,.14),.13,.016);d=np.maximum(d,-box(P,(0,0,.14),(.036,.05,.036),.004));rim=np.maximum(np.abs(np.linalg.norm((P-V(0,0,.14))[...,[0,2]],axis=-1)-.118)-.012,np.abs(P[...,1])-.022);return np.minimum(d,rim)
    C.part('coin',f,(-.15,-.04,0),(.15,.04,.28),.004,600,GOLD,'metal',rigid='root',smooth=1);fin(C)
if who=='pad':
    C=Char('pad',R0({'flag':(V(.62,0,.75),'root')}))
    C.part('deck',lambda P:cylz(P,(0,0,.07),.78,.06)-.01-.004*np.cos(P[...,0]*2*math.pi/.2)**8,(-.82,-.82,-.01),(.82,.82,.16),.012,900,grain(WOOD),'wood',rigid='root',smooth=1)
    C.part('rim',lambda P:torus(P,(0,0,.06),.8,.075)-.015*np.sin(np.arctan2(P[...,0],P[...,1])*9)*np.sin(P[...,2]*30),(-.92,-.92,-.03),(.92,.92,.17),.012,900,SNOW,'snow',rigid='root')
    C.part('pole',lambda P:cone(P,(.62,0,.05),(.62,0,.98),.02),(.58,-.04,0),(.66,.04,1.02),.006,120,WOODD,'wood',rigid='root',smooth=1)
    C.part('flag',lambda P:box(P,(.62,-.15,.84),(.012,.14,.09),.008)+.0,(.58,-.32,.72),(.66,.02,.96),.005,200,H('#ff8a3c'),'cloth',rigid='flag',smooth=1)
    fin(C)
if who=='cannon':
    C=Char('cannon',R0({'turn':(V(0,0,.3),'root'),'barrel':(V(0,0,.52),'turn')}))
    def sled(P): Q=sym(P);return U(box(Q,(.26,0,.05),(.04,.42,.04),.03),box(P,(0,0,.18),(.3,.3,.07),.03),cone(Q,(.26,-.4,.05),(.26,-.5,.14),.04,.03))
    C.part('sled',sled,(-.36,-.56,-.01),(.36,.46,.28),.008,700,grain(WOOD),'wood',rigid='root')
    def yoke(P): Q=sym(P);return U(cylz(P,(0,0,.29),.22,.04)-.01,box(Q,(.2,0,.45),(.03,.09,.16),.02))
    C.part('yoke',yoke,(-.28,-.26,.22),(.28,.26,.66),.007,500,H('#5b6472'),'metal',rigid='turn')
    def barrel(P):
        d=cyly(P,(0,-.12,.52),.14,.42)-.015;d=np.maximum(d,-cyly(P,(0,-.5,.52),.105,.2));return d
    C.part('barrel',barrel,(-.2,-.6,.33),(.2,.34,.71),.007,900,H('#3f6fd0'),'gloss',rigid='barrel')
    C.part('rings',lambda P:U(*[np.maximum(np.abs(np.linalg.norm((P-V(0,0,.52))[...,[0,2]],axis=-1)-.158)-.012,np.abs(P[...,1]-y)-.03) for y in (-.5,-.2,.24)]),(-.2,-.58,.33),(.2,.3,.71),.006,600,H('#ffc531'),'gloss',rigid='barrel',smooth=1)
    C.part('hopper',lambda P:su(cone(P,(0,.08,.66),(0,.08,.82),.07,.13),lump(P,(0,.08,.86),(.11,.11,.07),.008,50),.02),(-.16,-.08,.62),(.16,.24,.96),.006,400,lambda v:np.where((v[:,2]>.83)[:,None],SNOW,H('#5b6472')),'snow',rigid='barrel')
    fin(C)
if who=='speaker':
    C=Char('speaker',R0({'cone':(V(0,-.2,.5),'root')}))
    C.part('box',lambda P:box(P,(0,0,.42),(.3,.2,.42),.05),(-.34,-.24,-.02),(.34,.24,.88),.008,700,H('#7a4be0'),'gloss',rigid='root')
    C.part('trim',lambda P:U(np.maximum(np.abs(box(P,(0,0,.42),(.3,.2,.42),.05)-.004)-.008,np.abs(P[...,2]-.42)-.012),box(P,(0,0,.87),(.12,.03,.03),.02)),(-.34,-.26,.36),(.34,.26,.94),.006,500,H('#b6f23c'),'gloss',rigid='root',smooth=1)
    C.part('cones',lambda P:U(cyly(P,(0,-.2,.27),.19,.02),cyly(P,(0,-.2,.66),.11,.02))-.008,(-.24,-.26,.04),(.24,-.14,.82),.006,500,H('#1c1c24'),'gloss',rigid='cone')
    C.part('glow',lambda P:U(torus(P,(0,-.215,.27),.2,.014,1),torus(P,(0,-.215,.66),.12,.012,1),ell(P,(0,-.225,.27),(.06,.02,.06)),ell(P,(0,-.225,.66),(.035,.02,.035))),(-.24,-.26,.04),(.24,-.18,.82),.005,700,H('#ff4f9a'),'glow',rigid='cone',ao=False)
    fin(C)
if who=='stove':
    C=Char('stove',R0({'lid':(V(0,0,.86),'root')}))
    def body(P): Q=sym(P);d=su(cylz(P,(0,0,.36),.2,.2)-.03,cylz(P,(0,0,.61),.24,.015)-.01,.02);d=np.minimum(d,U(*[cone(P,(.15*x,.15*y,.14),(.2*x,.2*y,0),.025,.02) for x in (-1,1) for y in (-1,1)]));return su(d,U(cone(P,(0,.16,.6),(0,.2,.95),.05),cone(P,(0,.2,.95),(0,.2,1.25),.05)),.02)
    C.part('body',body,(-.28,-.28,-.01),(.28,.3,1.3),.008,1100,H('#3a3f4c'),'metal',rigid='root')
    C.part('fire',lambda P:box(P,(0,-.225,.36),(.09,.02,.07),.02),(-.12,-.27,.26),(.12,-.19,.46),.005,160,WARM,'glow',rigid='root',ao=False)
    def kettle(P): d=su(ell(P,(0,-.03,.74),(.13,.13,.1)),cone(P,(0,-.14,.74),(0,-.24,.82),.03,.018),.02);return np.maximum(d,.635-P[...,2])
    C.part('kettle',kettle,(-.16,-.28,.62),(.16,.12,.88),.006,500,RED,'gloss',rigid='root')
    C.part('klid',lambda P:U(ell(P,(0,-.03,.84),(.07,.07,.02)),ell(P,(0,-.03,.875),(.02,.02,.02)),torus(P,(0,-.03,.84),.1,.012,0)+1e3*(P[...,2]<.84)),(-.14,-.16,.8),(.14,.1,.97),.005,300,H('#2a2f3d'),'gloss',rigid='lid',smooth=1)
    fin(C)
if who=='gate':
    C=Char('gate',R0({'doorL':(V(1.0,0,.9),'root'),'doorR':(V(-1.0,0,.9),'root')}))
    def frame(P): Q=sym(P);return U(box(Q,(1.18,0,1.15),(.14,.14,1.15),.04),box(P,(0,0,2.32),(1.5,.17,.13),.05))
    C.part('frame',frame,(-1.7,-.24,-.02),(1.7,.24,2.5),.02,1300,grain(WOOD),'wood',rigid='root',smooth=1)
    C.part('snowcap',lambda P:U(lump(P,(0,0,2.47),(1.5,.2,.09),.02,9),lump(sym(P),(1.18,0,2.5),(.2,.2,.1),.02,12)),(-1.7,-.3,2.36),(1.7,.3,2.64),.02,700,SNOW,'snow',rigid='root')
    for s,n in ((1,'L'),(-1,'R')):
        def door(P,s=s):
            d=box(P,(.52*s,0,1.1),(.49,.05,1.05),.02)-.012*np.cos(P[...,0]*2*math.pi/.25)**6*0;return d
        C.part('door'+n,lambda P,s=s:box(P,(.52*s,0,1.1),(.49,.05,1.05),.02)+.008*(np.cos(P[...,0]*2*math.pi/.245)>.97),(.0 if s>0 else -1.04,-.1,.02),(1.04 if s>0 else 0,.1,2.18),.012,600,grain(WOODD),'wood',rigid='door'+n,smooth=0)
        C.part('band'+n,lambda P,s=s:U(box(P,(.52*s,0,.55),(.5,.065,.05),.01),box(P,(.52*s,0,1.65),(.5,.065,.05),.01),ell(P,(.12*s,-.08,1.1),(.05,.04,.05))),(.0 if s>0 else -1.06,-.14,.4),(1.06 if s>0 else 0,.1,1.8),.012,400,H('#3a3f4c'),'metal',rigid='door'+n,smooth=0)
    C.part('lamp',lambda P:ell(P,(0,-.2,2.12),(.09,.09,.11)),(-.12,-.32,1.98),(.12,-.08,2.26),.008,200,WARM,'glow',rigid='root',ao=False)
    fin(C,span=4.2)
if who=='chest':
    C=Char('chest',R0({'lid':(V(0,.2,.34),'root')}))
    C.part('box',lambda P:box(P,(0,0,.17),(.3,.2,.17),.03),(-.33,-.23,-.01),(.33,.23,.36),.007,400,grain(WOOD),'wood',rigid='root',smooth=1)
    C.part('lid',lambda P:np.maximum(cylx(P,(0,0,.34),.2,.3)-.012,.34-P[...,2]),(-.33,-.23,.33),(.33,.23,.58),.007,400,grain(WOOD),'wood',rigid='lid',smooth=1)
    C.part('bands',lambda P:U(*[np.maximum(np.minimum(np.abs(box(P,(0,0,.17),(.3,.2,.17),.03))-.01,np.maximum(np.abs(cylx(P,(0,0,.34),.212,.3))-.01,.34-P[...,2])),np.abs(P[...,0]-x)-.035) for x in (-.2,.2)]),(-.33,-.25,-.02),(.33,.25,.6),.006,700,GOLD,'metal',bones=['root','lid'],pw=12,smooth=1)
    C.part('lock',lambda P:box(P,(0,-.215,.3),(.045,.02,.055),.012),(-.06,-.25,.22),(.06,-.18,.38),.005,100,GOLD,'metal',rigid='lid')
    fin(C)
if who=='pine':
    C=Char('pine',R0())
    C.part('trunk',lambda P:cone(P,(0,0,0),(0,0,.7),.11,.08),(-.14,-.14,-.01),(.14,.14,.72),.01,160,WOODD,'wood',rigid='root')
    def tiers(P):
        a=np.arctan2(P[...,0],P[...,1]);r=np.linalg.norm(P[...,:2],axis=-1);d=None
        for z0,z1,R in ((.45,1.35,.78),(1.0,1.95,.6),(1.6,2.6,.42)):
            t=np.clip((P[...,2]-z0)/(z1-z0),0,1);c=np.maximum(r-R*(1-t)*(1+.1*np.cos(a*9+z0*5)),np.maximum(z0-P[...,2],P[...,2]-z1))*.7;d=c if d is None else np.minimum(d,c)
        return d
    C.part('tiers',tiers,(-.9,-.9,.4),(.9,.9,2.65),.02,1500,lambda v:np.where((np.linalg.norm(v[:,:2],axis=1)<(.32-.1*(v[:,2]>1.5)-.08*(v[:,2]>1.0))*1.0)[:,None]&(np.sin(v[:,2]*0)==0)[:,None],H('#2f7a58'),H('#2f7a58'))*(.85+.15*np.sin(v[:,2]*9))[:,None],'cloth',rigid='root',smooth=1)
    def snow(P):
        r=np.linalg.norm(P[...,:2],axis=-1);d=None
        for z0,z1,R in ((.45,1.35,.78),(1.0,1.95,.6),(1.6,2.6,.42)):
            za=z0+.32*(z1-z0);t=np.clip((P[...,2]-za)/(z1+.06-za),0,1);c=np.maximum(r-(R*.62+.05)*(1-t)**.8,np.maximum(za-.1*np.sin(np.arctan2(P[...,0],P[...,1])*5+z0*3)-P[...,2],P[...,2]-z1-.06))*.7;d=c if d is None else np.minimum(d,c)
        return d-.02
    C.part('snow',snow,(-.9,-.9,.4),(.9,.9,2.75),.02,1100,SNOW,'snow',rigid='root',smooth=2)
    fin(C,span=2.6)
if who=='lantern':
    C=Char('lantern',R0())
    C.part('post',lambda P:U(cone(P,(0,0,0),(0,0,1.25),.045,.035),cylz(P,(0,0,.04),.1,.04),box(P,(0,0,1.27),(.13,.13,.02),.01),cone(P,(0,0,1.56),(0,0,1.72),.16,.01)),(-.2,-.2,-.01),(.2,.2,1.75),.008,500,H('#3a3f4c'),'metal',rigid='root',smooth=1)
    C.part('light',lambda P:box(P,(0,0,1.42),(.1,.1,.13),.03),(-.13,-.13,1.27),(.13,.13,1.58),.008,160,WARM,'glow',rigid='root',ao=False)
    C.part('cap',lambda P:lump(P,(0,0,1.66),(.14,.14,.06),.01,30),(-.18,-.18,1.58),(.18,.18,1.76),.008,200,SNOW,'snow',rigid='root')
    fin(C,span=1.6)
if who=='chalet':
    C=Char('chalet',R0())
    def walls(P): d=box(P,(0,0,.75),(1.2,.9,.75),.03)-.03*np.cos(P[...,2]*2*math.pi/.25)**2*ssm(0,.05,-box(P,(0,0,.75),(1.1,.8,.9),.0))*0;g=np.maximum(np.abs(P[...,0])-1.2,np.maximum(P[...,2]-1.5-(1.2-np.abs(P[...,0]))*.75,np.maximum(np.abs(P[...,1])-.9,-P[...,2])));return np.minimum(d,g)-.02*np.cos(P[...,2]*2*math.pi/.25)**2
    C.part('walls',walls,(-1.3,-1.0,-.02),(1.3,1.0,2.5),.025,1500,grain(WOOD),'wood',rigid='root',smooth=1)
    rv=[];rf=[]
    for sg in (1,-1):
        u=V(.8*sg,0,-.6);n=V(.6*sg,0,.8);c=V(0,0,2.45);k=len(rv)
        for a_ in (0,2.0):
            for y in (-1.1,1.1):
                for t in (-.1,.1): rv.append(c+u*a_+V(0,y,0)+n*t)
        q=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
        for f4 in q:
            f4=[i+k for i in f4];p=[rv[i] for i in f4];nn=np.cross(p[1]-p[0],p[2]-p[0]);ce=sum(p)/4-(c+u*1.0)
            if nn@ce<0:f4=f4[::-1]
            rf+=[(f4[0],f4[1],f4[2]),(f4[0],f4[2],f4[3])]
    C.raw('roof',rv,rf,RED*.9,'cloth',rigid='root',flat=True)
    def rsnow(P): Q=sym(P);n=V(.6,0,.8);d=(Q-V(0,0,2.62))@n;return np.maximum(np.abs(d)-.1-.03*np.sin(P[...,1]*9)*np.sin(Q[...,0]*7),np.maximum(np.abs(P[...,1])-1.14,Q[...,0]-1.5))+.0
    C.part('rsnow',rsnow,(-1.65,-1.2,1.3),(1.65,1.2,2.85),.025,900,SNOW,'snow',rigid='root')
    C.part('door',lambda P:box(P,(0,-.92,.5),(.26,.04,.5),.03),(-.3,-1.0,-.02),(.3,-.86,1.04),.012,200,WOODD,'wood',rigid='root')
    C.part('win',lambda P:U(box(P,(.72,-.92,.9),(.2,.03,.22),.02),box(P,(-.72,-.92,.9),(.2,.03,.22),.02),ell(P,(0,-.92,1.85),(.17,.03,.17))),(-1.0,-.98,.6),(1.0,-.86,2.06),.012,300,WARM,'glow',rigid='root',ao=False)
    C.part('chim',lambda P:U(box(P,(.7,.3,2.35),(.16,.16,.4),.02),lump(P,(.7,.3,2.78),(.2,.2,.08),.015,20)),(.5,.1,1.9),(.92,.52,2.9),.015,300,lambda v:np.where((v[:,2]>2.72)[:,None],SNOW,H('#8a8f9c')),'snow',rigid='root')
    fin(C,span=4.2)
if who=='icetower':   # 상대 얼음 탑(오펜스에서 부수는 것)
    C=Char('icetower',R0({'gem':(V(0,0,2.35),'root')}))
    def base(P): return U(*[spike(P,(.45*math.cos(a),.45*math.sin(a),0),(.62*math.cos(a),.62*math.sin(a),.7+.25*math.sin(a*3)),.26) for a in np.arange(0,6.28,1.05)])
    def spire(P):
        d=box(P,(0,0,.75),(.34,.34,.75),.02,rot('z',20));d=np.maximum(d,(np.abs(P[...,0])+np.abs(P[...,1]))*.7-.5+.12*P[...,2]);top=U(*[spike(P,(.26*math.cos(a),.26*math.sin(a),1.4),(.42*math.cos(a),.42*math.sin(a),2.15),.16) for a in np.arange(.5,6.28,1.57)]);return np.minimum(d,top)
    C.part('base',base,(-1.,-1.,-.02),(1.,1.,1.1),.02,700,fac(ICD),'ice',rigid='root',flat=True,smooth=0)
    C.part('spire',spire,(-.7,-.7,-.02),(.7,.7,2.2),.02,900,lambda v:np.clip((ICD*(1-ssm(0,2,v[:,2]))[:,None]+ICE*ssm(0,2,v[:,2])[:,None])*(1+.12*np.sin(v[:,0]*23+v[:,1]*31+v[:,2]*17))[:,None],0,1),'ice',rigid='root',flat=True,smooth=0)
    C.part('gem',lambda P:(np.abs(P[...,0])+np.abs(P[...,1])+np.abs(P[...,2]-2.35)*.6)*.6-.17,(-.3,-.3,1.95),(.3,.3,2.75),.012,120,H('#8ff6ff'),'glow',rigid='gem',flat=True,smooth=0,ao=False)
    C.part('cap',lambda P:lump(P,(0,0,.05),(.95,.95,.1),.03,8),(-1.05,-1.05,-.08),(1.05,1.05,.2),.025,400,SNOW,'snow',rigid='root')
    fin(C,span=3)
if who=='citadel':   # 서리 성채
    C=Char('citadel',R0({'core':(V(0,-.2,2.2),'root')}))
    def keep(P):
        d=box(P,(0,.3,1.3),(1.2,.9,1.3),.03);d=np.minimum(d,box(sym(P),(1.5,.2,1.0),(.45,.45,1.0),.03,rot('z',15)))
        arch=np.maximum(ell(P,(0,-.6,.9),(.55,.5,1.0)),-P[...,2]);return np.maximum(d,-arch)
    def crys(P):
        L=[((0,.3,2.5),(0,.4,4.6),.6),((.7,.5,2.4),(1.2,.7,3.9),.4),((-.7,.5,2.4),(-1.3,.6,3.7),.4),((1.5,.2,1.9),(1.8,.1,3.2),.34),((-1.5,.2,1.9),(-1.9,.2,3.0),.34),((.4,-.4,2.5),(.6,-.7,3.4),.25),((-.4,-.4,2.5),(-.7,-.8,3.3),.25)]
        return U(*[spike(P,a,b,r) for a,b,r in L])
    ic=lambda v:np.clip((ICD*(1-ssm(0,4,v[:,2]))[:,None]+ICE*ssm(0,4,v[:,2])[:,None])*(1+.12*np.sin(v[:,0]*13+v[:,1]*17+v[:,2]*11))[:,None],0,1)
    C.part('keep',keep,(-2.1,-.8,-.02),(2.1,1.3,2.7),.035,1400,ic,'ice',rigid='root',flat=True,smooth=0)
    C.part('crys',crys,(-2.2,-1.,1.8),(2.2,1.3,4.7),.035,1200,ic,'ice',rigid='root',flat=True,smooth=0)
    C.part('core',lambda P:(np.abs(P[...,0])+np.abs(P[...,1]+.62)*1.5+np.abs(P[...,2]-2.2)*.7)*.6-.22,(-.45,-.9,1.7),(.45,-.3,2.7),.015,120,H('#8ff6ff'),'glow',rigid='core',flat=True,smooth=0,ao=False)
    C.part('snow',lambda P:U(lump(P,(0,.3,2.62),(1.2,.9,.12),.03,6),lump(sym(P),(1.5,.2,2.02),(.5,.5,.1),.03,8),lump(P,(0,0,.04),(2.3,1.5,.1),.03,5)),(-2.4,-1.6,-.1),(2.4,1.6,2.85),.035,900,SNOW,'snow',rigid='root')
    C.part('dark',lambda P:box(P,(0,-.3,.7),(.5,.05,.75),.02),(-.6,-.4,-.02),(.6,-.2,1.5),.03,60,H('#1d2540'),'cloth',rigid='root',ao=False)
    fin(C,span=6)
