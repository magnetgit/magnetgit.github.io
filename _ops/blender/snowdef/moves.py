# 동작 모음. 모든 동작은 같은 "준비 자세"에서 시작해 같은 자세로 끝나므로 이어 붙여도 튀지 않음
import math,numpy as np
S=math.sin;C=math.cos;tau=2*math.pi
def ssm(a,b,x):
    t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)
def K(t,keys):
    # keys [(시각, {뼈: 값})] 사이를 부드럽게. 없는 뼈는 0
    ks=sorted(keys,key=lambda k:k[0])
    if t<=ks[0][0]:return dict(ks[0][1])
    if t>=ks[-1][0]:return dict(ks[-1][1])
    for (a,x),(b,y) in zip(ks,ks[1:]):
        if t<=b:
            u=(t-a)/(b-a);u=u*u*(3-2*u);o={}
            for k in set(x)|set(y):
                if k=='ik' or k.startswith('elbow'):o[k]=y.get(k,x.get(k)) if u>.5 else x.get(k,y.get(k));continue
                if k.endswith('>'):
                    va,vb=x.get(k),y.get(k)
                    if va is None or vb is None:o[k]=vb if va is None else va
                    elif va[0]!=vb[0] or va[0]=='mix':o[k]=('mix',va,vb,u)
                    else:o[k]=(va[0],tuple(np.array(va[1],float)*(1-u)+np.array(vb[1],float)*u))
                    continue
                dv=1. if k.endswith('*') else 0. if k.endswith('>w') else (0,0,0)
                va=x.get(k,dv);vb=y.get(k,dv)
                o[k]=va*(1-u)+vb*u if isinstance(va,(int,float)) else tuple(np.array(va,float)*(1-u)+np.array(vb,float)*u)
            return o
def add(*ds):
    o={}
    for d in ds:
        for k,v in d.items():
            if k in o and not (k.endswith('>') or k=='ik' or k.endswith('*') or k.endswith('>w')):o[k]=tuple(np.array(o[k],float)+np.array(v,float))
            else:o[k]=v
    return o
def mul(d,w): return {k:(tuple(np.array(v,float)*w) if not(k.endswith('>') or k=='ik' or k.endswith('*') or k.endswith('>w')) else v) for k,v in d.items()}
STANCE={'uarm.L':(4,-9,0),'uarm.R':(4,9,0),'farm.L':(-20,0,0),'farm.R':(-20,0,0),'hips@':(0,0,-.035),'foot.L@':(.04,0,0),'foot.R@':(-.04,0,0),'foot.L':(0,0,9),'foot.R':(0,0,-9),'chest':(2,0,0),'head':(-2,0,0)}
# 무기를 든 오른팔 준비 자세
HOLD={'none':{},'ball':{'farm.R':(-45,0,0),'uarm.R':(0,4,0)},'sling':{'farm.R':(-70,0,0),'uarm.R':(-6,6,0)},'shovel':{'farm.R':(-28,0,0),'uarm.R':(6,12,0),'hand.R':(0,0,35),'hand.L>':('.R',(0,-.5,.0))},
      'blaster':{'uarm.R':(-18,12,0),'farm.R':(-72,0,0),'hand.L>':('.R',(.02,-.02,-.42))},'staff':{'farm.R':(-80,0,0),'uarm.R':(-4,8,0)}}
def breathe(t,L=3.0):
    b=S(t*tau/L*1);w=S(t*tau/L);return {'chest':(1.6*b,0,0),'spine':(.8*b,0,0),'head':(-2*b,0,3.5*S(t*tau/L+1)),'uarm.L':(0,-1.5*b,0),'uarm.R':(0,1.5*b,0),'hips@':(.012*w,0,.004*b),'hips':(0,-1.6*w,0),'spine_':(0,0,0)}
def base(w='none'): return add(STANCE,HOLD[w])
def idle(w='none',L=3.0): return lambda t:add(base(w),breathe(t,L),{'tai1':(0,0,7*S(t*tau/L*2))})
def gait(L,stride,lift,lean,arm,bob,w='none',hipyaw=6):
    def f(t):
        ph=t/L;P={'hips':(lean,0,hipyaw*S(ph*tau)),'spine':(lean*.3,0,-hipyaw*.8*S(ph*tau)),'chest':(lean*.3,0,-hipyaw*1.2*S(ph*tau)),'head':(-lean*.8,0,hipyaw*.6*S(ph*tau)),'hips@':(0,0,-.03-bob+bob*2*abs(S(ph*tau))**1.3)}
        for sd,sg,o in (('.L',1,0),('.R',-1,.5)):
            c=(ph+o)%1
            if c<.45:u=c/.45;y=-stride+2*stride*u;z=0;pit=-18*(1-ssm(0,.25,u))+22*ssm(.7,1,u)
            else:u=(c-.45)/.55;y=stride-2*stride*ssm(0,1,u);z=lift*S(math.pi*u)**.9;pit=22+25*S(math.pi*min(1,u*1.4))*(1-u)-40*ssm(.6,1,u)
            P['foot'+sd+'@']=(sg*.035,y,z);P['foot'+sd]=(pit,0,sg*5)
            a=S((ph+o)*tau)
            P['uarm'+sd]=(arm*a+4,-sg*7,0);P['farm'+sd]=(-55*(arm/38)-18*a*(arm/38)-15,0,0)
        if w!='none':P['uarm.R']=tuple(np.array(P['uarm.R'])*.35+np.array(HOLD[w].get('uarm.R',(0,0,0))));P['farm.R']=tuple(np.array(HOLD[w].get('farm.R',(-60,0,0)))+np.array((5*S(ph*tau*2),0,0)))
        if 'hand.L>' in HOLD[w]:P['hand.L>']=HOLD[w]['hand.L>']
        return P
    return f
def run(w='none'): return gait(.6,.2,.16,14,38,.02,w)
def walk(w='none'): return gait(.95,.12,.07,5,20,.008,w,4)
def seq(w,keys,L):
    # 준비 자세 위에 키 자세를 얹음. 처음과 끝은 준비 자세
    b=base(w);ks=[(0,{})]+keys+[(L,{})]
    return lambda t:add(b,K(t,ks),mul(breathe(t),.4))
ATK={}
# 눈덩이 던지기: 뒤로 젖히며 무게를 뒷발에 -> 앞발 내딛고 허리가 먼저 돌고 가슴·팔이 따라옴 -> 팔이 몸을 가로질러 내려가며 마무리
ATK['ball']=(.85,lambda:seq('ball',[
 (.14,{'hips':(-4,0,-22),'spine':(-3,0,-10),'chest':(-6,0,-16),'head':(4,0,36),'hips@':(-.03,.035,-.02),'uarm.R':(40,60,0),'farm.R':(-55,0,0),'uarm.L':(-55,-8,0),'farm.L':(5,0,0),'foot.L@':(0,-.03,.03),'foot.L':(-10,0,0)}),
 (.26,{'hips':(-2,0,-28),'spine':(-4,0,-14),'chest':(-10,0,-22),'head':(6,0,50),'hips@':(-.04,.05,-.03),'uarm.R':(70,95,0),'farm.R':(-60,0,0),'hand.R':(40,0,0),'uarm.L':(-78,-4,0),'farm.L':(15,0,0),'foot.L@':(.01,-.14,.05),'foot.L':(-15,0,0)}),
 (.36,{'hips':(6,0,14),'spine':(2,0,-6),'chest':(-2,0,-10),'head':(0,0,2),'hips@':(.02,-.05,-.05),'uarm.R':(-30,110,0),'farm.R':(-80,0,0),'hand.R':(50,0,0),'uarm.L':(-30,-20,0),'farm.L':(-50,0,0),'foot.L@':(.02,-.2,0),'foot.R':(25,0,0)}),
 (.44,{'hips':(12,0,26),'spine':(8,0,10),'chest':(12,0,22),'head':(-14,0,-34),'hips@':(.03,-.09,-.07),'uarm.R':(-118,30,0),'farm.R':(5,0,0),'hand.R':(-35,0,0),'uarm.L':(25,-18,0),'farm.L':(-70,0,0),'foot.L@':(.02,-.2,0),'foot.R':(45,0,0),'foot.R@':(0,-.02,.04)}),
 (.56,{'hips':(18,0,34),'spine':(10,0,14),'chest':(16,0,30),'head':(-20,0,-48),'hips@':(.03,-.1,-.1),'uarm.R':(-58,-38,0),'farm.R':(-12,0,0),'hand.R':(-20,0,0),'uarm.L':(40,-14,0),'farm.L':(-60,0,0),'foot.L@':(.02,-.2,0),'foot.R':(55,0,0),'foot.R@':(0,-.06,.07)}),
 (.7,{'hips':(8,0,14),'chest':(6,0,12),'head':(-8,0,-20),'hips@':(.01,-.05,-.05),'uarm.R':(-20,-12,0),'farm.R':(-25,0,0),'uarm.L':(15,-10,0),'farm.L':(-35,0,0),'foot.L@':(.01,-.1,0),'foot.R':(15,0,0)})],.85),.44)
# 새총: 오른손을 앞으로 뻗고 왼손으로 뺨까지 당겼다가 놓음. 놓는 순간 팔이 살짝 튕김
ATK['sling']=(1.05,lambda:seq('sling',[
 (.2,{'hips':(0,0,26),'spine':(0,0,6),'chest':(-2,0,30),'head':(0,0,-56),'hips@':(0,.01,-.03),'hand.R>':('shR',(.0,-.8,-.12)),'hand.R>w':1.,'elbow.R':(-.5,.2,-1),'hand.L>':('.R',(.0,-.16,.1)),'hand.L>w':1.,'elbow.L':(.5,.3,-.8),'foot.R@':(0,-.07,0),'foot.L@':(0,.06,0),'foot.L':(0,0,28)}),
 (.5,{'hips':(-3,0,32),'spine':(-2,0,8),'chest':(-7,0,36),'head':(3,0,-70),'hips@':(0,.04,-.045),'hand.R>':('shR',(.0,-.96,.02)),'hand.R>w':1.,'elbow.R':(-.5,.2,-1),'hand.L>':('shR',(.06,-.16,.1)),'hand.L>w':1.,'elbow.L':(.7,.8,.25),'foot.R@':(0,-.07,0),'foot.L@':(0,.06,0),'foot.L':(0,0,28)}),
 (.6,{'hips':(-3,0,33),'spine':(-2,0,8),'chest':(-8,0,38),'head':(3,0,-72),'hips@':(0,.045,-.05),'hand.R>':('shR',(.0,-.96,.03)),'hand.R>w':1.,'elbow.R':(-.5,.2,-1),'hand.L>':('shR',(.08,-.1,.1)),'hand.L>w':1.,'elbow.L':(.7,.8,.3),'foot.R@':(0,-.07,0),'foot.L@':(0,.06,0),'foot.L':(0,0,28)}),
 (.66,{'hips':(1,0,28),'spine':(0,0,6),'chest':(-1,0,30),'head':(-2,0,-62),'hips@':(0,.0,-.03),'hand.R>':('shR',(.0,-.97,-.06)),'hand.R>w':1.,'hand.R':(-16,0,0),'elbow.R':(-.5,.2,-1),'hand.L>':('shR',(.2,.12,.12)),'hand.L>w':1.,'elbow.L':(.8,.7,.1),'foot.R@':(0,-.07,0),'foot.L@':(0,.06,0),'foot.L':(0,0,28)}),
 (.8,{'hips':(0,0,22),'chest':(0,0,24),'head':(0,0,-46),'hand.R>':('shR',(.0,-.9,-.05)),'hand.R>w':.8,'elbow.R':(-.5,.2,-1),'uarm.L':(10,-30,0),'farm.L':(-70,0,0),'foot.R@':(0,-.05,0),'foot.L@':(0,.04,0),'foot.L':(0,0,20)})],1.05),.62)
# 눈삽: 낮게 떠서 몸을 펴며 머리 위로 퍼 던짐
ATK['shovel']=(1.0,lambda:seq('shovel',[
 (.2,{'hips':(18,0,-18),'spine':(12,0,-8),'chest':(16,0,-14),'head':(-22,0,26),'hips@':(-.02,-.02,-.16),'uarm.R':(-10,24,0),'farm.R':(40,0,0),'foot.L@':(0,-.1,0),'foot.R@':(0,.05,0)}),
 (.34,{'hips':(26,0,-24),'spine':(16,0,-10),'chest':(20,0,-18),'head':(-30,0,34),'hips@':(-.03,-.05,-.22),'uarm.R':(-34,30,0),'farm.R':(52,0,0),'foot.L@':(0,-.1,0),'foot.R@':(0,.05,0)}),
 (.46,{'hips':(-4,0,8),'spine':(-6,0,6),'chest':(-12,0,14),'head':(6,0,-14),'hips@':(.01,-.02,-.03),'uarm.R':(-120,10,0),'farm.R':(-10,0,0),'hand.R':(-30,0,0),'foot.L@':(0,-.1,0),'foot.R@':(0,.05,.0),'foot.R':(20,0,0)}),
 (.58,{'hips':(-8,0,18),'spine':(-8,0,10),'chest':(-16,0,22),'head':(10,0,-26),'hips@':(.02,.0,.0),'uarm.R':(-165,-8,0),'farm.R':(-30,0,0),'hand.R':(-50,0,0),'foot.L@':(0,-.1,0),'foot.R@':(0,.03,.03),'foot.R':(30,0,0)}),
 (.78,{'hips':(4,0,8),'chest':(2,0,8),'head':(-2,0,-10),'hips@':(0,-.01,-.05),'uarm.R':(-60,6,0),'farm.R':(-40,0,0),'foot.L@':(0,-.05,0),'foot.R@':(0,.02,0)})],1.0),.5)
# 눈 블래스터: 어깨 높이로 올려 버티고, 쏘는 순간 몸 전체가 뒤로 밀렸다 돌아옴
ATK['blaster']=(1.0,lambda:seq('blaster',[
 (.2,{'hips':(10,0,-20),'spine':(4,0,-6),'chest':(8,0,-12),'head':(-14,0,34),'hips@':(0,-.03,-.12),'uarm.R':(-6,10,0),'farm.R':(-4,0,0),'foot.L@':(.02,-.14,0),'foot.R@':(-.02,.08,0),'foot.R':(0,0,-24)}),
 (.4,{'hips':(14,0,-24),'spine':(5,0,-6),'chest':(10,0,-14),'head':(-18,0,40),'hips@':(0,-.05,-.15),'uarm.R':(-10,12,0),'farm.R':(-2,0,0),'foot.L@':(.02,-.14,0),'foot.R@':(-.02,.08,0),'foot.R':(0,0,-24)}),
 (.46,{'hips':(-2,0,-20),'spine':(-6,0,-4),'chest':(-8,0,-10),'head':(-2,0,30),'hips@':(0,.07,-.11),'uarm.R':(14,16,0),'farm.R':(-16,0,0),'hand.R':(-10,0,0),'foot.L@':(.02,-.12,0),'foot.L':(-14,0,0),'foot.R@':(-.02,.12,0),'foot.R':(0,0,-24)}),
 (.62,{'hips':(8,0,-22),'spine':(2,0,-6),'chest':(4,0,-12),'head':(-12,0,36),'hips@':(0,.0,-.13),'uarm.R':(-2,12,0),'farm.R':(-6,0,0),'foot.L@':(.02,-.14,0),'foot.R@':(-.02,.1,0),'foot.R':(0,0,-24)}),
 (.8,{'hips':(4,0,-10),'chest':(3,0,-6),'head':(-6,0,16),'hips@':(0,-.01,-.06),'foot.L@':(.01,-.07,0),'foot.R@':(-.01,.05,0),'foot.R':(0,0,-10)})],1.0),.43)
# 고드름 지팡이: 크게 돌려 올렸다가 앞을 가리키며 내리침
ATK['staff']=(1.1,lambda:seq('staff',[
 (.16,{'hips':(4,0,-12),'chest':(6,0,-10),'head':(-6,0,14),'hips@':(0,0,-.07),'uarm.R':(10,20,0),'farm.R':(20,0,0),'uarm.L':(-20,-20,0)}),
 (.36,{'hips':(-6,0,-20),'spine':(-6,0,-6),'chest':(-12,0,-14),'head':(14,0,24),'hips@':(-.02,.03,.01),'uarm.R':(-112,30,0),'farm.R':(30,0,0),'hand.R':(8,0,0),'uarm.L':(-40,-50,0),'farm.L':(-20,0,0),'foot.L@':(0,-.04,.02)}),
 (.48,{'hips':(-8,0,-10),'spine':(-6,0,-2),'chest':(-14,0,-6),'head':(16,0,10),'hips@':(-.01,.03,.02),'uarm.R':(-130,14,0),'farm.R':(24,0,0),'hand.R':(12,0,0),'uarm.L':(-30,-60,0),'farm.L':(-30,0,0),'foot.L@':(0,-.1,.04)}),
 (.58,{'hips':(14,0,12),'spine':(8,0,4),'chest':(14,0,10),'head':(-18,0,-16),'hips@':(.01,-.06,-.12),'uarm.R':(-78,8,0),'farm.R':(50,0,0),'hand.R':(-30,0,0),'uarm.L':(30,-30,0),'farm.L':(-40,0,0),'foot.L@':(0,-.16,0)}),
 (.7,{'hips':(16,0,14),'spine':(8,0,4),'chest':(14,0,12),'head':(-18,0,-18),'hips@':(.01,-.07,-.14),'uarm.R':(-70,8,0),'farm.R':(46,0,0),'hand.R':(-36,0,0),'uarm.L':(34,-30,0),'farm.L':(-40,0,0),'foot.L@':(0,-.16,0)}),
 (.9,{'hips':(6,0,6),'chest':(4,0,4),'head':(-6,0,-8),'hips@':(0,-.03,-.05),'uarm.R':(-30,6,0),'farm.R':(10,0,0),'foot.L@':(0,-.07,0)})],1.1),.58)
def cheer(w='none'):
    L=1.5
    return L,seq(w,[(.18,{'hips@':(0,0,-.16),'hips':(10,0,0),'chest':(8,0,0),'head':(-10,0,0),'uarm.L':(20,-10,0),'uarm.R':(20,10,0)}),
     (.36,{'hips@':(0,0,.2),'foot.L@':(0,0,.2),'foot.R@':(0,0,.2),'foot.L':(35,0,0),'foot.R':(35,0,0),'hips':(-6,0,0),'chest':(-10,0,0),'head':(14,0,0),'uarm.L':(-165,-12,0),'uarm.R':(-165,12,0),'farm.L':(15,0,0),'farm.R':(15,0,0)}),
     (.5,{'hips@':(0,0,.26),'foot.L@':(.03,-.03,.28),'foot.R@':(-.03,.02,.3),'foot.L':(20,0,0),'foot.R':(30,0,0),'hips':(-4,0,0),'chest':(-12,0,0),'head':(16,0,0),'uarm.L':(-172,-22,0),'uarm.R':(-172,22,0),'farm.L':(10,0,0),'farm.R':(10,0,0)}),
     (.68,{'hips@':(0,0,-.13),'hips':(8,0,0),'chest':(6,0,0),'head':(-8,0,0),'uarm.L':(-120,-30,0),'uarm.R':(-120,30,0),'farm.L':(-40,0,0),'farm.R':(-40,0,0)}),
     (.9,{'hips@':(0,0,.02),'uarm.L':(-150,-26,0),'uarm.R':(-150,26,0),'farm.L':(-20,0,0),'farm.R':(-20,0,0),'head':(8,0,0),'chest':(-6,0,0)}),
     (1.2,{'uarm.L':(-60,-16,0),'uarm.R':(-60,16,0),'farm.L':(-50,0,0),'farm.R':(-50,0,0)})],L)
def sad(w='none'):
    L=2.2
    return L,seq(w,[(.5,{'hips@':(0,.01,-.06),'spine':(10,0,0),'chest':(16,0,0),'head':(26,0,6),'uarm.L':(6,4,0),'uarm.R':(6,-4,0),'farm.L':(16,0,0),'farm.R':(16,0,0)}),
     (1.1,{'hips@':(.01,.01,-.07),'spine':(12,0,-3),'chest':(18,0,-4),'head':(30,0,-14),'uarm.L':(6,4,0),'uarm.R':(6,-4,0),'farm.L':(16,0,0),'farm.R':(16,0,0)}),
     (1.7,{'hips@':(-.01,.01,-.06),'spine':(10,0,3),'chest':(16,0,4),'head':(28,0,12),'uarm.L':(6,4,0),'uarm.R':(6,-4,0),'farm.L':(16,0,0),'farm.R':(16,0,0)})],L)
def cast(w='none'):
    L=1.1   # 스킬: 왼손으로 앞을 가리킴
    return L,seq(w,[(.18,{'hips':(-4,0,14),'chest':(-6,0,16),'head':(2,0,-20),'hips@':(0,.03,-.04),'uarm.L':(20,-30,0),'farm.L':(-80,0,0)}),
     (.36,{'hips':(6,0,-12),'chest':(8,0,-18),'head':(-8,0,22),'hips@':(0,-.05,-.07),'uarm.L':(-96,-6,0),'farm.L':(18,0,0),'hand.L':(-20,0,0),'foot.L@':(0,-.14,0)}),
     (.7,{'hips':(5,0,-10),'chest':(6,0,-15),'head':(-6,0,18),'hips@':(0,-.045,-.06),'uarm.L':(-92,-6,0),'farm.L':(16,0,0),'hand.L':(-10,0,0),'foot.L@':(0,-.14,0)}),
     (.9,{'hips':(2,0,-4),'chest':(2,0,-6),'uarm.L':(-40,-8,0),'farm.L':(-10,0,0),'foot.L@':(0,-.06,0)})],L)
def hit(w='none'):
    L=.45
    return L,seq(w,[(.08,{'hips@':(0,.05,-.04),'hips':(-8,0,6),'spine':(-10,0,0),'chest':(-16,0,8),'head':(18,0,-10),'uarm.L':(-20,-30,0),'uarm.R':(-20,30,0),'foot.R@':(0,.06,0)}),
     (.2,{'hips@':(0,.03,-.07),'hips':(4,0,2),'chest':(6,0,2),'head':(-6,0,0),'uarm.L':(-8,-14,0),'uarm.R':(-8,14,0),'foot.R@':(0,.06,0)})],L)
def down(w='none'):
    L=1.6  # 비틀거리다 주저앉아 뒤로 눕기
    def f(t):
        b=base(w);P=K(t,[(0,{}),
         (.16,{'hips@':(0,.05,-.05),'hips':(-8,0,8),'chest':(-18,0,10),'head':(22,0,-10),'uarm.L':(-30,-40,0),'uarm.R':(-30,40,0),'foot.R@':(0,.08,0)}),
         (.4,{'hips@':(.03,.06,-.12),'hips':(6,4,-8),'chest':(14,0,-10),'head':(-10,0,12),'uarm.L':(-10,-60,0),'uarm.R':(10,50,0),'foot.R@':(0,.1,0),'foot.L@':(.03,.02,0)}),
         (.7,{'hips@':(0,.16,-.62),'hips':(-18,0,0),'spine':(6,0,0),'chest':(14,0,0),'head':(10,0,0),'uarm.L':(30,-30,0),'uarm.R':(30,30,0),'farm.L':(-30,0,0),'farm.R':(-30,0,0),'foot.L@':(.04,-.18,.0),'foot.R@':(-.04,-.14,0),'foot.L':(-40,0,0),'foot.R':(-40,0,0)}),
         (1.0,{'hips@':(0,.3,-.8),'hips':(-62,0,0),'spine':(-10,0,0),'chest':(-12,0,0),'head':(-8,0,0),'uarm.L':(40,-50,0),'uarm.R':(40,50,0),'farm.L':(-20,0,0),'farm.R':(-20,0,0),'foot.L@':(.06,-.3,.0),'foot.R@':(-.06,-.26,0),'foot.L':(-70,0,14),'foot.R':(-70,0,-14)}),
         (1.12,{'hips@':(0,.31,-.78),'hips':(-66,0,0),'spine':(-8,0,0),'chest':(-8,0,0),'head':(4,0,0),'uarm.L':(34,-56,0),'uarm.R':(34,56,0),'farm.L':(-26,0,0),'farm.R':(-26,0,0),'foot.L@':(.06,-.31,.0),'foot.R@':(-.06,-.27,0),'foot.L':(-74,0,18),'foot.R':(-74,0,-18)}),
         (1.6,{'hips@':(0,.31,-.8),'hips':(-66,0,0),'spine':(-10,0,0),'chest':(-10,0,0),'head':(-4,0,8),'uarm.L':(36,-58,0),'uarm.R':(36,58,0),'farm.L':(-22,0,0),'farm.R':(-22,0,0),'foot.L@':(.06,-.31,.0),'foot.R@':(-.06,-.27,0),'foot.L':(-76,0,20),'foot.R':(-76,0,-20)})])
        return add(b,P)
    return L,f
