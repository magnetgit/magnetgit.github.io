# 두 발 캐릭터 공통 동작. 각도: (x 앞으로 숙임, y 왼쪽으로 기울임, z 왼쪽으로 돌기). 팔·다리 앞으로 = x 음수
def people_clips(C,kind):
    ATKL={'throw':.6,'aim':.7,'smash':.7,'splash':.7,'pump':.8,'slap':.7}
    S=math.sin;tau=2*math.pi
    def base(t,br=1):
        b=S(t*tau/2.4);return {'chest':(1.5*b,0,0),'spine':(1*b,0,0),'head':(-1.5*b,0,2*S(t*tau/4.8)),'uarm.L':(0,3*b,0),'uarm.R':(0,-3*b,0),'hips@':(0,0,.004*b),'scarf1':(4*b,0,3*S(t*tau/1.2)),'tail1':(3*b,0,4*S(t*tau/1.2)),'tail2':(4*b,0,6*S(t*tau/1.2+.6)),'scarf2':(6*b,0,5*S(t*tau/1.2+.6)),'pom':(3*S(t*tau/1.2),3*b,0)}
    C.clip('idle',2.4,base)
    def run(t,L=.56,amp=1):
        p=t/L*tau;a=S(p);c=math.cos(p);P={'hips':(8*amp,0,5*a),'hips@':(0,0,.025*abs(c)-.02),'spine':(4,0,-4*a),'chest':(3,0,-6*a),'head':(-8,0,3*a)}
        for s,n in ((1,'L'),(-1,'R')):
            P['thigh.'+n]=(-38*amp*a*s-8,0,0);P['shin.'+n]=(35*amp*(1+c*s*(1 if a*s>0 else .3))*.9,0,0);P['foot.'+n]=(-10*a*s,0,0)
            P['uarm.'+n]=(34*amp*a*s,s*36,0);P['farm.'+n]=(-45-15*a*s,0,0)
        P['tail1']=(25+8*a,0,0);P['tail2']=(15+10*c,0,0);P['scarf1']=(35+8*a,0,0);P['scarf2']=(25+12*c,0,0);P['pom']=(-10*c,0,0);return P
    C.clip('run',.56,run)
    C.clip('walk',.9,lambda t:run(t,.9,.6))
    def atk(t):
        P={}
        if kind=='throw':
            L=.6;u=kf(t,[(0,(0,0,0,0)),(.2,(55,40,-80,1)),(.33,(-105,-45,-15,-1)),(.6,(0,0,0,0))])
            P={'uarm.R':(u[0],u[1],0),'farm.R':(u[2],0,0),'hips':(0,0,-14*u[3]),'chest':(-5*u[3],0,-20*u[3]),'head':(0,0,16*u[3]),'uarm.L':(-25*max(u[3],0),0,0),'thigh.L':(-16*max(-u[3],0),0,0),'shin.L':(12*max(-u[3],0),0,0),'scarf1':(15*abs(u[3]),0,0),'prop*':1 if t<.3 else .001}
        elif kind=='aim':   # 새총: 오른손 내밀고 왼손으로 당겼다 놓기
            u=kf(t,[(0,(0,0,0)),(.18,(1,0,0)),(.42,(1,1,0)),(.48,(1,0,1)),(.7,(0,0,0))]);a,b,r=u
            P={'uarm.R':(-88*a,-50*a,0),'farm.R':(-4*a,0,0),'uarm.L':(-78*a+20*b,50*a,0),'farm.L':(-25*a-95*b,0,0),'chest':(-3*b+4*r,0,-28*a),'hips':(0,0,-20*a),'head':(0,0,44*a),'tail1':(-14*r,0,0)}
        elif kind=='smash': # 렌치 내려치기
            u=kf(t,[(0,(0,0)),(.25,(1,0)),(.38,(0,1)),(.5,(0,1)),(.7,(0,0))]);a,b=u
            P={'uarm.R':(-165*a-70*b,-40*(a+b),0),'farm.R':(-30*a-20*b,0,0),'chest':(-10*a+16*b,0,0),'spine':(-4*a+8*b,0,0),'hips@':(0,0,.02*a-.03*b),'head':(-8*a+4*b,0,0),'uarm.L':(15*a-25*b,-10,0),'thigh.L':(-10*b,0,0),'thigh.R':(-10*b,0,0),'shin.L':(18*b,0,0),'shin.R':(18*b,0,0)}
        elif kind=='splash': # 보온병 끼얹기
            u=kf(t,[(0,(0,0)),(.22,(1,0)),(.36,(0,1)),(.48,(0,1)),(.7,(0,0))]);a,b=u
            P={'uarm.R':(45*a-100*b,-45*b,0),'farm.R':(-40*a-10*b,0,0),'hand.R':(-50*b,0,0),'chest':(-4*a+8*b,0,-18*a+20*b),'hips':(0,0,-8*a+8*b),'uarm.L':(-15*b,-12*a,0),'head':(0,0,10*a-8*b)}
        elif kind=='pump':  # 박자 타며 주먹 올리기
            w=ssm(0,.12,t)*ssm(.8,.66,t);j=abs(S(t*tau/.4))
            P={'uarm.R':(-150*w,-35*w,0),'farm.R':(-(25+35*j)*w,0,0),'hips@':(0,0,(-.03+.035*j)*w),'chest':(4*w*(1-j),0,-8*w),'head':(8*w*(1-j),0,0),'uarm.L':(-30*w,40*w,0),'farm.L':(-70*w,0,0),'thigh.L':(-14*w*(1-j),0,0),'thigh.R':(-14*w*(1-j),0,0),'shin.L':(28*w*(1-j),0,0),'shin.R':(28*w*(1-j),0,0)}
        elif kind=='slap':  # 하키 채 휘두르기
            u=kf(t,[(0,(0,)),(.24,(1,)),(.4,(-1,)),(.7,(0,))])[0];f=abs(u)
            P={'hips':(6*f,0,-22*u),'spine':(6*f,0,-14*u),'chest':(6*f,0,-22*u),'head':(-8*f,0,40*u),'uarm.R':(-40*f+25*u,-45*f,0),'farm.R':(-25*f,0,0),'uarm.L':(-60*f,50*f,0),'farm.L':(-50*f,0,0),'thigh.L':(-12*f,0,0),'thigh.R':(8*f,0,0),'shin.L':(14*f,0,0),'shin.R':(14*f,0,0)}
        return P
    C.clip('attack',ATKL.get(kind,.6),atk,False)
    def cast(t):
        w=kf(t,[(0,(0,)),(.25,(1,)),(.75,(1,)),(1,(0,))])[0]
        return {'chest':(-5*w,0,8*w),'uarm.L':(-95*w,50*w,0),'farm.L':(-10*w,0,0),'head':(-6*w,0,0),'uarm.R':(10*w,0,0),'hips@':(0,0,.01*w),'scarf1':(10*w,0,0)}
    C.clip('cast',1.0,cast,False)
    def cheer(t):
        w=ssm(0,.25,t)*ssm(1.2,.95,t);j=abs(S(t*tau/.6))*w
        P={'hips@':(0,0,.09*j-.01*w),'head':(-12*w,0,0),'chest':(-6*w,0,0),'scarf1':(-20*j,0,0),'pom':(-15*j,0,0)}
        for s,n in ((1,'L'),(-1,'R')):
            P['uarm.'+n]=(-150*w,-s*8*w,0);P['farm.'+n]=(-(8+22*j)*w,0,0);P['thigh.'+n]=(-14*j,0,0);P['shin.'+n]=(30*j,0,0)
        return P
    C.clip('cheer',1.2,cheer,False)
    def down(t):
        w=ssm(0,.5,t);b=S(t*tau/1.2)*w
        P={'hips@':(0,.03*w,-.20*w),'hips':(-10*w,0,0),'chest':(14*w,0,0),'head':(22*w,0,8*b)}
        for s,n in ((1,'L'),(-1,'R')):
            P['thigh.'+n]=(-80*w,-s*12*w,0);P['shin.'+n]=(30*w,0,0);P['uarm.'+n]=(-12*w,s*8*w,0);P['farm.'+n]=(-20*w,0,0)
        return P
    C.clip('down',1.0,down,False)
