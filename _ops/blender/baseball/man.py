import sys,math,numpy as np,bpy,bmesh
sys.path.insert(0,'.')
from sdf import *
S=1  # left = +x, front=-y
SH=V(.205,.01,1.425);EL=V(.405,.02,1.225);WR=V(.585,-.0,1.045);HP=V(.105,0,.92);KN=V(.13,-.015,.50);AN=V(.145,.025,.10)
def mx(p): return np.array([-p[0],p[1],p[2]])
def sym(P): Q=P.copy();Q[...,0]=np.abs(Q[...,0]);return Q
def fold(P,a,b,amp,f,ph=0,tw=2.0):
    ba=b-a;L=np.linalg.norm(ba);u=ba/L;t=(P-a)@u
    q=P-a-t[...,None]*u;ang=np.arctan2(q[...,1],q[...,0]*u[2]-q[...,2]*u[0])
    return amp*(np.sin(t*f+tw*np.sin(ang+ph)+ph)+.5*np.sin(t*f*1.9-1.4*np.sin(ang*2+ph)+ph*2))
def bump(P,c,r): return np.exp(-((P-c)**2).sum(-1)/(r*r))
def jersey(P,cut=True):
    Q=sym(P)
    d=ell(P,(0,.0,1.30),(.205,.135,.19));d=su(d,ell(P,(0,.01,1.06),(.165,.125,.17)),.12)
    d=su(d,ell(Q,(.09,-.045,1.34),(.11,.09,.10)),.06)       # chest
    d=su(d,cone(Q,(.05,.02,1.46),SH,.075,.082),.07)          # traps/shoulder
    arm=cone(Q,SH,SH+(EL-SH)*.80,.088,.086);d=su(d,arm,.05)
    end=(Q-(SH+(EL-SH)*.74))@((EL-SH)/np.linalg.norm(EL-SH));d=np.where(Q[...,0]>.2,si(d,end,.012),d)
    d+=fold(Q,SH,EL,.0035,42)*bump(Q,(SH+EL)/2,.13)
    d+=.005*np.sin(P[...,2]*75+2.2*np.sin(P[...,0]*14+1)+1.6*np.sin(P[...,1]*17))*np.exp(-((P[...,2]-1.04)/.09)**2)
    d+=.0035*np.sin((Q[...,0]*.8+Q[...,2])*62)*bump(Q,V(.17,-.05,1.33),.09)
    d=si(d,.965-P[...,2],.015)
    neck=cone(P,(0,.0,1.44),(0,-.03,1.60),.078,.10)
    if not cut:return d
    d=ss(d,neck,.012)
    # button placket
    pl=np.abs(P[...,0])-.016;d-=.004*np.clip(1-np.maximum(pl,0)/.004,0,1)*(P[...,1]<0)
    return d
def pants(P):
    Q=sym(P);d=ell(P,(0,.012,.955),(.168,.135,.12))
    d=su(d,ell(Q,(.075,.07,.90),(.095,.09,.10)),.05)
    d=su(d,cone(Q,HP,KN,.108,.078),.05);d=su(d,cone(Q,KN,KN+(AN-KN)*.42,.080,.071),.03)
    d+=fold(Q,HP,KN,.0045,38,.7)*np.clip(bump(Q,KN,.15)+bump(Q,HP+V(0,0,-.06),.12)*.9,0,1)
    d+=fold(Q,KN,AN,.0045,60,.2)*bump(Q,KN+(AN-KN)*.34,.09)
    d=si(d,P[...,2]-1.0,.012);e=(KN+(AN-KN)*.44)[2];return si(d,e-P[...,2],.014)
def belt(P): 
    q=np.sqrt((P[...,0]/1.32)**2+(P[...,1]-.005)**2)-.1255;return np.maximum(np.abs(q)-.014,np.abs(P[...,2]-.985)-.021)-.003
def sock(P):
    Q=sym(P);d=cone(Q,KN+(AN-KN)*.3,AN+V(0,0,-.03),.062,.046);return su(d,ell(Q,KN+(AN-KN)*.42+V(.004,.03,0),(.05,.05,.12)),.03)
def shoe(P):
    Q=sym(P);R=rot('z',8)
    d=ell(Q,(.152,-.055,.055),(.054,.125,.05),R);d=su(d,ell(Q,(.146,.035,.07),(.047,.062,.07)),.04);d=su(d,cone(Q,AN+V(0,.005,0),AN+V(0,.005,.035),.055,.056),.02)
    return si(d,.012-P[...,2],.012)
def sole(P):
    Q=sym(P);R=rot('z',8);d=ell(Q,(.152,-.055,.05),(.060,.132,.075),R);d=su(d,ell(Q,(.146,.035,.05),(.052,.068,.075)),.04);return np.maximum(np.maximum(d,P[...,2]-.028),.004-P[...,2])
D=(WR-EL)/np.linalg.norm(WR-EL);NI=np.array([-D[2]*-1,0,0]);NI=np.cross(D,V(0,1,0));NI=NI if NI[0]<0 else -NI   # palm normal towards body
HC=WR+D*.088+NI*.024
def hand(P):
    Q=sym(P)
    d=cone(Q,EL-(WR-EL)*.3,EL+(WR-EL)*.25,.058,.056);d=su(d,cone(Q,EL+(WR-EL)*.25,WR,.055,.036),.03)
    R=np.stack([D,V(0,1,0),NI],1)
    d=su(d,box(Q,WR+D*.055-NI*.004,(.045,.043,.019),.018,R),.022)
    fs=None
    for i,y in enumerate((-.034,-.012,.011,.032)):
        pts=[HC+V(0,y,0)+(.036+(.002 if i in(1,2) else 0))*(math.cos(t)*D-math.sin(t)*NI) for t in np.radians([62,15,-40,-95,-140])]
        f=None
        for a,b in zip(pts,pts[1:]):
            c=cone(Q,a,b,.0125,.0118);f=c if f is None else np.minimum(f,c)
        fs=f if fs is None else su(fs,f,.003)
    d=su(d,fs,.007)
    t0=WR+D*.03+V(0,-.034,0)+NI*.01;t1=HC+V(0,-.052,0)+NI*.012;t2=HC+NI*.040+V(0,-.03,0)+D*.02
    return su(d,su(cone(Q,t0,t1,.017,.0145),cone(Q,t1,t2,.0145,.012),.004),.012)
HCZ=1.705
def head(P):
    Q=sym(P)
    d=ell(P,(0,.012,HCZ+.03),(.128,.146,.140))
    d=su(d,ell(P,(0,-.038,1.645),(.094,.098,.098)),.06)
    d=su(d,ell(P,(0,-.095,1.568),(.036,.032,.024)),.045)   # chin
    d=su(d,cone(Q,(.064,-.01,1.60),(.030,-.085,1.566),.024,.020),.05) # jaw
    d=su(d,ell(Q,(.062,-.098,1.655),(.034,.026,.028)),.035) # cheek
    d=su(d,cone(Q,(.018,-.138,1.742),(.082,-.112,1.745),.012,.012),.028) # brow ridge
    d=ss(d,ell(Q,(.050,-.152,1.703),(.030,.022,.022)),.022)   # socket
    n=su(cone(P,(0,-.130,1.728),(0,-.166,1.674),.009,.0135),ell(Q,(.0125,-.146,1.668),(.010,.012,.009)),.007);d=su(d,n,.010)
    d=su(d,ell(P,(0,-.128,1.622),(.026,.012,.008)),.012);d=su(d,ell(P,(0,-.126,1.607),(.021,.012,.008)),.010)
    d=ss(d,cone(Q,(0,-.143,1.6155),(.027,-.132,1.6185),.0028,.0012),.004)
    ear=ell(Q,(.134,.018,1.685),(.013,.030,.038),rot('z',-18));ear=ss(ear,ell(Q,(.148,.012,1.688),(.010,.017,.024),rot('z',-18)),.006);d=su(d,ear,.01)
    d=su(d,cone(P,(0,.02,1.40),(0,.012,1.60),.066,.060),.03)
    return d
def hairf(P):
    Q=sym(P);d=ell(P,(0,.02,HCZ+.03),(.141,.156,.150))
    cut=(P[...,1]+.020)*-1-0*P[...,2]           # keep behind ears
    side=ell(Q,(.124,-.026,1.715),(.012,.020,.040))
    nape=np.maximum(1.612-P[...,2]+.25*np.maximum(.09-P[...,1],0),0)
    d=np.maximum(d,1.60+.55*np.maximum(.10-P[...,1],0)-P[...,2]);d=np.maximum(d,-(P[...,1]+.012)+.0*Q[...,0])
    earc=ell(Q,(.142,.012,1.675),(.05,.030,.045));d=ss(d,earc,.008)
    d=su(d,side,.012)
    d+=.0028*np.sin(np.arctan2(P[...,0],P[...,1])*34+9*P[...,2]*4)
    return d
def capf(P):
    Q=sym(P);o=ell(P,(0,.012,HCZ+.048),(.152,.168,.148));i=ell(P,(0,.012,HCZ+.048),(.144,.160,.140))
    rim=1.752-.10*(P[...,1])*.35;d=np.maximum(np.maximum(o,-i),rim-P[...,2])
    a=np.arctan2(P[...,0],-(P[...,1]-.012));d+=.0022*np.exp(-(np.abs(((a/(math.pi/3)+.5)%1)-.5)/.035)**2)
    d=su(d,ell(P,(0,.012,HCZ+.197),(.013,.013,.008)),.004)
    # brim
    z=1.780-2.6*P[...,0]**2+.13*(P[...,1]+.14);r=np.sqrt((P[...,0]/.118)**2+((P[...,1]+.115)/.150)**2)-1
    b=np.maximum(np.abs(P[...,2]-z)-.0045,r*.115);b=np.maximum(b,P[...,1]+.085);b=np.maximum(b,-i)
    return su(d,b,.006)
def helmf(P):
    Q=sym(P);o=ell(P,(0,.012,HCZ+.040),(.164,.180,.164));i=ell(P,(0,.012,HCZ+.040),(.151,.167,.151))
    ear=ell(Q,(.146,.0,1.675),(.024,.062,.075));o=su(o,ear,.03);i=np.minimum(i,ell(Q,(.135,.0,1.675),(.024,.052,.064)))
    rim=1.748-P[...,2];rim=np.where(P[...,1]>-.055,np.minimum(rim,1.612+.35*np.maximum(-P[...,1],0)-P[...,2]),rim)
    back=1.655+.0*P[...,0]-P[...,2];rim=np.where(P[...,1]>.07,np.maximum(rim,back),rim)
    d=si(np.maximum(o,-i),rim,.006)
    z=1.765-2.4*P[...,0]**2+.15*(P[...,1]+.14);r=np.sqrt((P[...,0]/.122)**2+((P[...,1]+.12)/.125)**2)-1
    b=np.maximum(np.abs(P[...,2]-z)-.006,r*.11);b=np.maximum(b,P[...,1]+.09);b=np.maximum(b,-i)
    return su(d,b,.008)
def surfy(x,z,f=head):
    ys=np.linspace(-.3,0,1200);d=f(np.stack([np.full_like(ys,x),ys,np.full_like(ys,z)],-1)[None])[0];return ys[np.argmax(d<0)]
