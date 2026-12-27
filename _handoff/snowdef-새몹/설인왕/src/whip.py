import numpy as np
"""사복검 휩쓸기: 마디 i 의 방향은 손잡이보다 i*LAG 초 늦게 따라온다. 위에서 본 모습(x 오른쪽이 +, z 앞이 +). 단위는 모델 단위."""
N=14;J=.13;X=.345;TIP=.18;LAG=.022
ss=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
def head(t):return np.radians(-100+175*ss((t-2.0)/.62))           # 0 = 앞, 왼쪽(+x) 으로 돎
def ext(t):return ss((t-.6)/1.2)*(1-ss((t-3.0)/1.1))                # 0 붙음, 1 풀림
def hand(t):
    k=ss((t-1.9)/.55);a=np.array([-1.45,-.25]);m=np.array([-.95,1.05]);b=np.array([.25,1.1]);return (1-k)**2*a+2*k*(1-k)*(2*m-(a+b)/2)+k*k*b
def chain(t):
    p=[hand(t)];g=J+(X-J)*ext(t)
    for i in range(N):
        h=head(t-i*LAG);p.append(p[-1]+g*np.array([np.sin(h),np.cos(h)]))
    return np.array(p)
if __name__=='__main__':
    mn=9
    for t in np.arange(0,4.21,.05):
        c=chain(t);d=np.hypot(*(c[1:]-0).T).min();mn=min(mn,d)
        if abs(t*20%5)<.01:print('%.2f 풀림 %.2f 끝 (%.2f,%.2f) 몸까지 %.2f 닿는 거리 %.2f'%(t,ext(t),*c[-1],d,np.hypot(*c.T).max()+TIP))
    print('가장 가까움',mn)
    b=[chain(t)[-1] for t in np.arange(2.0,3.0,.02)];v=np.hypot(*np.diff(b,axis=0).T)/.02;print('끝 빠르기 최대',v.max()*1.4,'월드/초'); print('부채 각', [round(float(np.degrees(np.arctan2(*q))),0) for q in (b[0],b[-1])])
