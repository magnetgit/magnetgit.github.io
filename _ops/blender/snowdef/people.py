# 수비대(주인공 + 타워 다섯 명) 공통 몸. 사람마다 색·머리·모자·도구만 다름
import sys;sys.path.insert(0,'.')
from kit import *
J0,K=biped()
SH,EL,WR,HP,KN,AN,D=[K[k] for k in 'SH EL WR HP KN AN D'.split()]
HC=V(0,0,1.03);MR=np.array([-1,1,1]);PR=WR*MR+D*MR*.07   # 오른손 쥐는 자리
CREAM=H('#fff3df');INK=H('#2a2f3d')
def head(P):
    Q=sym(P);d=ell(P,HC,(.215,.2,.195));d=su(d,ell(Q,(.10,-.07,.98),(.09,.09,.08)),.06)
    d=su(d,ell(P,(0,-.2,1.0),(.022,.02,.018)),.02);d=su(d,ell(Q,(.21,.01,1.01),(.03,.045,.055)),.02);return su(d,cone(P,(0,0,.80),(0,0,.9),.06),.03)
def torso(P,bulk=1):
    d=ell(P,(0,0,.69),(.175*bulk,.145*bulk,.175));return su(d,ell(P,(0,.0,.56),(.165*bulk,.14*bulk,.09)),.05)
def arms(P,r=1):
    Q=sym(P);return su(cone(Q,SH,EL,.072*r,.066*r),cone(Q,EL,WR-D*.03,.066*r,.06*r),.03)
def jacket(P,bulk=1,puff=1):
    Q=sym(P);d=torso(P,bulk);d+=.006*puff*np.cos(P[...,2]*2*math.pi/.085+.5)*ssm(.15,.10,np.abs(P[...,0]))
    a=arms(P);t=(Q-SH)@D;a+=.005*puff*np.cos(t*2*math.pi/.075);d=su(d,a,.04);return si(d,.50-P[...,2],.02)
AF=np.stack([np.cross(D,V(0,1,0)),V(0,1,0),D],1)
def trim(P,bulk=1,band=True,collar=True):
    Q=sym(P);d=torus((Q-(WR-D*.035))@AF,(0,0,0),.05,.022)
    if collar:d=np.minimum(d,torus(P,(0,-.005,.85),.088,.04))
    if band:d=np.minimum(d,np.maximum(np.abs(jacket(P,bulk,0)-.002)-.008,np.abs(P[...,2]-.735)-.028))
    return np.minimum(d,np.maximum(np.abs(torso(P,bulk)-.002)-.009,np.abs(P[...,2]-.515)-.022))
def zipf(P,bulk=1): return box(P,(0,-.146*bulk,.68),(.011,.012,.15),.008)
def mitt(P,r=1):
    Q=sym(P);c=WR+D*.045;d=ell(Q,c,(.058*r,.05*r,.066*r));return su(d,ell(Q,c+V(-.02,-.05,.015),(.024,.03,.028)),.02)
def pants(P,r=1):
    Q=sym(P);d=ell(P,(0,.005,.50),(.165,.14,.09));leg=su(cone(Q,HP,KN,.085*r,.078*r),cone(Q,KN,AN+V(0,0,.05),.078*r,.072*r),.03)
    d=su(d,leg,.04);d+=.003*np.sin(P[...,2]*80+np.abs(P[...,0])*40)*ssm(.3,.2,P[...,2]);return si(d,P[...,2]-.56,.02)
def boot(P):
    Q=sym(P);d=ell(Q,(.097,-.045,.05),(.072,.115,.058));d=su(d,cone(Q,AN+V(0,.01,-.02),AN+V(0,.01,.09),.072,.078),.03);return si(d,.004-P[...,2],.01)
def bootcuff(P): Q=sym(P);return torus(Q,AN+V(0,.01,.095),.07,.024)
def sole(P): Q=sym(P);return np.maximum(ell(Q,(.097,-.045,.03),(.078,.122,.058)),np.maximum(P[...,2]-.03,.002-P[...,2]))-.004
def backhair(P):
    o=ell(P,HC+V(0,.012,0),(.228,.215,.208));i=ell(P,HC,(.205,.19,.185));d=np.maximum(o,-i);d=np.maximum(d,-(P[...,1]+.02)-.25*(P[...,2]-1.0));return np.maximum(d,.93-P[...,2])
def fringe(P,k=1):
    d=ell(P,(-.07,-.165,1.105),(.085,.045,.06),rot('y',-25));d=su(d,ell(P,(.065,-.17,1.11),(.075,.04,.05),rot('y',20)),.02)
    Q=sym(P);return su(d,ell(Q,(.19,-.06,1.04),(.03,.05,.07)),.03)
def beanie(P,tall=0):
    c=HC+V(0,.012,.035);o=ell(P,c,(.238,.226,.215+tall));i=ell(P,c,(.215,.203,.19))
    rim=1.075+.15*P[...,1]-P[...,2];d=np.maximum(np.maximum(o,-i),rim+.05);a=np.arctan2(P[...,0],P[...,1]);return d-.004*np.cos(a*18)*ssm(1.11,1.16,P[...,2])
def beaniecuff(P):
    c=HC+V(0,.012,.035);i=ell(P,c,(.215,.203,.19));rim=1.075+.15*P[...,1]-P[...,2];a=np.arctan2(P[...,0],P[...,1])
    return np.maximum(np.maximum(ell(P,c,(.254,.242,.232)),-i),np.maximum(rim,-(rim+.075)))-.003*np.cos(a*36)
def pomf(c,r=.075):
    def f(P):
        q=P-c;return np.linalg.norm(q,axis=-1)-r-.008*np.sin(q[...,0]*90)*np.sin(q[...,1]*90+1)*np.sin(q[...,2]*90+2)
    return f
def gband(P,z=1.165,k=.15):
    c=HC+V(0,.012,.035);return np.maximum(np.abs(ell(P,c,(.259,.247,.237)))-.006,np.abs(P[...,2]-z-k*P[...,1])-.022)
def gframe(P,z=1.135,y=-.222):
    Q=sym(P);fr=box(Q,(.075,y,z),(.068,.022,.046),.03,rot('z',-16));return su(fr,box(P,(0,y-.013,z+.005),(.03,.016,.02),.012),.01)
def glens(P,z=1.135,y=-.236): Q=sym(P);return box(Q,(.076,y,z),(.053,.016,.034),.022,rot('z',-16))
def grad2(a,b,z0,z1): return lambda v:a*(1-ssm(z0,z1,v[:,2]))[:,None]+b*ssm(z0,z1,v[:,2])[:,None]
HB=dict(rigid='head')
BODY=['hips','spine','chest','uarm.L','farm.L','uarm.R','farm.R']
def kid(name,pal,extraJ={},bulk=1,puff=1,band=True,collar=True,hair='short',eyes=True,mouth='smile',legr=1):
    J=dict(J0);J['prop']=(PR,'hand.R');J.update(extraJ);C=Char(name,J);h=.006
    sk=pal['skin']
    C.part('head',head,(-.26,-.24,.78),(.26,.22,1.25),h,1800,sk,'skin',**HB)
    if hair:
        C.part('hairb',backhair,(-.25,-.1,.9),(.25,.25,1.2),.006,500,pal['hair'],'cloth',**HB)
        C.part('fringe',fringe,(-.24,-.24,.95),(.24,.0,1.2),.005,500,pal['hair'],'cloth',**HB)
    C.part('jacket',lambda P:jacket(P,bulk,puff),(-.5,-.22,.48),(.5,.22,.92),h,2400,pal['main'],'cloth',bones=BODY)
    C.part('trim',lambda P:trim(P,bulk,band,collar),(-.5,-.24,.47),(.5,.24,.92),.005,1500,pal['trim'],'cloth',bones=BODY)
    C.part('zip',lambda P:zipf(P,bulk),(-.03,-.2,.5),(.03,-.1,.86),.004,100,pal.get('zip',H('#ffd76a')),'metal',bones=['spine','chest'])
    C.part('mitt',mitt,(-.5,-.12,.36),(.5,.1,.56),.005,600,pal['mitt'],'cloth',bones=['hand.L','hand.R'])
    C.part('pants',lambda P:pants(P,legr),(-.24,-.2,.08),(.24,.2,.58),h,1400,pal['pants'],'cloth',bones=['hips','thigh.L','shin.L','thigh.R','shin.R'])
    C.part('boot',boot,(-.2,-.19,0),(.2,.12,.2),.005,700,pal['boot'],'cloth',bones=['foot.L','foot.R'])
    C.part('bootcuff',bootcuff,(-.2,-.1,.1),(.2,.12,.2),.005,300,pal.get('cuff',CREAM),'fur',bones=['foot.L','foot.R'])
    C.part('sole',sole,(-.2,-.19,0),(.2,.12,.05),.004,300,H('#3a2c26'),'cloth',bones=['foot.L','foot.R'])
    if eyes:
        for s in (1,-1):
            v,f=ondisc(head,.085*s,1.015,.034,.046,.002);C.raw('eye%d'%s,v,f,H('#2b1d18'),'gloss',**HB)
            v,f=ondisc(head,.085*s+.012,1.035,.011,.013,.012,10);C.raw('gl%d'%s,v,f,(1,1,1),'glow',**HB)
    for s in (1,-1):
        v,f=ondisc(head,.14*s,.955,.032,.02,.002,12,.1);C.raw('bl%d'%s,v,f,sk*np.array([1,.72,.7]),'skin',**HB)
    if mouth=='smile':
        v,f=ondisc(head,0,.948,.024,.011,.003,12,.2);C.raw('mouth',v,f,H('#8a3b32'),'skin',**HB)
    elif mouth=='open':
        v,f=ondisc(head,0,.94,.026,.026,.003,12,.2);C.raw('mouth',v,f,H('#7a2f2a'),'skin',**HB)
    return C
