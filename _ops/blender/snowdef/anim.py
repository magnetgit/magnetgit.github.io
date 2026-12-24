# 동작 풀이: 자세(각도) -> 뼈 회전. 발은 땅에 붙이고(IK), 꼬리·귀·목도리는 용수철로 따라 흔들림
# 좌표: 왼쪽 +x, 앞 -y, 위 +z.  각도 (x 앞으로 숙임, y 왼쪽으로 기울임, z 왼쪽으로 돌기).  팔은 "아래로 내린 자세"가 기준
import math,json,struct,numpy as np
def rx(d):
    t=math.radians(d);c,s=math.cos(t),math.sin(t);return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def ry(d):
    t=math.radians(d);c,s=math.cos(t),math.sin(t);return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def rz(d):
    t=math.radians(d);c,s=math.cos(t),math.sin(t);return np.array([[c,-s,0],[s,c,0],[0,0,1]])
def E(r): return rz(r[2])@rx(r[0])@ry(r[1])
def nz(v): return v/max(np.linalg.norm(v),1e-9)
def frame(d,p): d=nz(d);p=nz(p-d*(p@d));return np.stack([d,p,np.cross(d,p)],1)
def rot_to(a,b):
    a=nz(a);b=nz(b);v=np.cross(a,b);c=a@b;s=np.linalg.norm(v)
    if s<1e-8:return np.eye(3) if c>0 else rx(180)
    K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K*((1-c)/(s*s))
def quat(R):
    t=np.trace(R)
    if t>0: s=math.sqrt(t+1)*2;q=((R[2,1]-R[1,2])/s,(R[0,2]-R[2,0])/s,(R[1,0]-R[0,1])/s,.25*s)
    elif R[0,0]>R[1,1] and R[0,0]>R[2,2]: s=math.sqrt(1+R[0,0]-R[1,1]-R[2,2])*2;q=(.25*s,(R[0,1]+R[1,0])/s,(R[0,2]+R[2,0])/s,(R[2,1]-R[1,2])/s)
    elif R[1,1]>R[2,2]: s=math.sqrt(1+R[1,1]-R[0,0]-R[2,2])*2;q=((R[0,1]+R[1,0])/s,.25*s,(R[1,2]+R[2,1])/s,(R[0,2]-R[2,0])/s)
    else: s=math.sqrt(1+R[2,2]-R[0,0]-R[1,1])*2;q=((R[0,2]+R[2,0])/s,(R[1,2]+R[2,1])/s,.25*s,(R[1,0]-R[0,1])/s)
    return np.array(q)   # x y z w
CAN=['hips','spine','chest','neck','head']+[b+s for s in ('.L','.R') for b in ('uarm','farm','hand','thigh','shin','foot')]
DOWN=np.array([0,0,-1.]);FWD=np.array([0,-1.,0]);BACK=np.array([0,1.,0])
class Rig:
    def __init__(s,J,amap=None,chains=(),rest=None):
        # J {뼈: (자리, 부모)}  amap {기준 이름: 실제 이름}  chains [(뼈…)] 용수철 사슬  rest {뼈: 쉬는 자세의 세계 회전}
        s.J={k:(np.array(p,float),par) for k,(p,par) in J.items()};s.amap=amap or {c:c for c in CAN if c in J};s.inv={v:k for k,v in s.amap.items()}
        s.order=[];left=dict(s.J)
        while left:
            for k,(p,par) in list(left.items()):
                if par is None or par in s.order or par not in s.J:s.order.append(k);del left[k]
        s.rest=rest or {};s.chains=[list(c) for c in chains];s.sp=set(b for c in s.chains for b in c)
        s.H=s.J[s.amap['hips']][0][2];s.C={}
        for sd in ('.L','.R'):
            u,f,h=[s.amap.get(b+sd) for b in ('uarm','farm','hand')]
            if not u:continue
            cu=rot_to(s.J[f][0]-s.J[u][0],DOWN);cf=rot_to(s.J[h][0]-s.J[f][0],DOWN);s.C[u]=cu;s.C[f]=cf
            for k in s.order:   # 손과 그 아래
                a=k
                while a and a!=h:a=s.J[a][1] if a in s.J else None
                if a==h:s.C[k]=cf
        s.kids={k:[c for c in s.J if s.J[c][1]==k] for k in s.J};s.palm={};s.cols=[];s.wpts=[]
    def p0(s,n): return s.J[n][0]
    def solve(s,P):
        A=s.amap;W={};Wc={};X={};H=s.H
        def can(n): return s.inv.get(n,n)
        for n in s.order:
            p,par=s.J[n];c=can(n);R=E(P.get(c,(0,0,0)))
            if par is None or par not in W:Wc[n]=R;X[n]=p.copy()
            else:Wc[n]=Wc[par]@R;X[n]=X[par]+W[par]@(p-s.J[par][0])
            if c+'@' in P:X[n]=X[n]+np.array(P[c+'@'],float)*H*(1 if c in('hips','root') or par is None else 1)
            W[n]=Wc[n]@s.C.get(n,np.eye(3))
            if c=='chest' or c=='hips':s._limbs(P,n,c,W,Wc,X)
        return W,X
    def _limbs(s,P,n,c,W,Wc,X):
        A=s.amap;H=s.H
        if c=='hips' and P.get('ik',1):
            for sd,sg in (('.L',1),('.R',-1)):
                t,k,f=[A.get(b+sd) for b in ('thigh','shin','foot')]
                if not t:continue
                T=X[n]+W[n]@(s.p0(t)-s.p0(n));Ar=s.p0(f);Kr=s.p0(k);Tr=s.p0(t);l1=np.linalg.norm(Kr-Tr);l2=np.linalg.norm(Ar-Kr)
                fr=P.get('foot'+sd,(0,0,0));Wf=E(fr);At=Ar+np.array(P.get('foot'+sd+'@',(0,0,0)),float)*H
                At=At+Wf@np.array([0,0,0.])  # 발목 기준
                d=At-T;L=np.linalg.norm(d);L2=min(L,(l1+l2)*.999);u=d/L;a=(l1*l1-l2*l2+L2*L2)/(2*L2);h=math.sqrt(max(l1*l1-a*a,0))
                pole=rz(fr[2])@FWD+np.array([sg*P.get('knee',.0),0,0]);pp=nz(pole-u*(pole@u));K=T+u*a+pp*h;Ae=T+u*L2
                rp=FWD
                W[t]=Wc[t]=frame(K-T,pp)@frame(Kr-Tr,rp).T;W[k]=Wc[k]=frame(Ae-K,pp)@frame(Ar-Kr,rp).T;W[f]=Wc[f]=Wf
                X[t]=T;X[k]=K;X[f]=Ae;s._ikd=getattr(s,'_ikd',set())|{t,k,f}
        if c=='chest':
            for sd,sg in (('.R',-1),('.L',1)):
                tg=P.get('hand'+sd+'>')
                u,f,h=[A.get(b+sd) for b in ('uarm','farm','hand')]
                if tg is None or not u:continue
                # 먼저 다른 손을 풀어야 그 손 기준 자리를 알 수 있음
                S0=X[n]+W[n]@(s.p0(u)-s.p0(n));reach=(np.linalg.norm(s.p0(f)-s.p0(u))+np.linalg.norm(s.p0(h)-s.p0(f)))*.97
                def world(tg):
                    if tg[0]=='mix':return world(tg[1])*(1-tg[3])+world(tg[2])*tg[3]
                    if tg[0] in ('shR','shL'):   # 어깨 기준, 세계 방향, 팔 길이 단위
                        uu=A['uarm.'+tg[0][2]];return X[n]+W[n]@(s.p0(uu)-s.p0(n))+np.array(tg[1],float)*reach/.97
                    if tg[0]=='head':   # 머리(턱) 기준: 가슴 회전을 따름
                        hd=A['head'];return X[n]+W[n]@(s.p0(hd)-s.p0(n))+Wc[n]@(np.array(tg[1],float)*H)
                    if isinstance(tg[0],str):
                        o=A['hand'+tg[0]]
                        if o not in s._fkd:s._fk_arm(P,n,tg[0],W,Wc,X);s._fkd.add(o)
                        return X[o]+Wc[o]@(np.array(tg[1],float)*H)
                    return np.array(tg,float)*H
                T=world(tg)
                if np.linalg.norm(T-S0)>reach:   # 안 닿으면 어깨 앞 안전한 자리 쪽으로 닿는 데까지만
                    safe=S0+Wc[n]@np.array([sg*.1,-.55,-.2])*reach;lo,hi=0.,1.
                    for _ in range(14):
                        m=(lo+hi)/2
                        if np.linalg.norm(safe+(T-safe)*m-S0)<=reach:lo=m
                        else:hi=m
                    T=safe+(T-safe)*lo
                wt=P.get('hand'+sd+'>w',1.)
                if wt<=1e-3:continue
                if wt<.999:
                    s._fk_arm(P,n,sd,W,Wc,X);T=X[h]*(1-wt)+T*wt
                S=X[n]+W[n]@(s.p0(u)-s.p0(n));l1=np.linalg.norm(s.p0(f)-s.p0(u));l2=np.linalg.norm(s.p0(h)-s.p0(f))
                d=T-S;L=np.linalg.norm(d);L2=min(L,(l1+l2)*.999);uu=d/L;a=(l1*l1-l2*l2+L2*L2)/(2*L2);hh=math.sqrt(max(l1*l1-a*a,0))
                pole=Wc[n]@np.array(P.get('elbow'+sd,(sg*.6,.5,-.7)),float);pp=nz(pole-uu*(pole@uu));K=S+uu*a+pp*hh
                Wc[u]=frame(K-S,pp)@frame(DOWN,BACK).T;Wc[f]=frame(S+uu*L2-K,pp)@frame(DOWN,BACK).T;Wc[h]=Wc[f]@E(P.get('hand'+sd,(0,0,0)))
                for b in (u,f,h):W[b]=Wc[b]@s.C.get(b,np.eye(3))
                X[u]=S;X[f]=K;X[h]=S+uu*L2;s._ika=getattr(s,'_ika',set())|{u,f,h};s._fkd.add(h)
    def _fk_arm(s,P,chest,sd,W,Wc,X):
        par=chest
        for b in ('uarm','farm','hand'):
            n=s.amap[b+sd];Wc[n]=Wc[par]@E(P.get(b+sd,(0,0,0)));X[n]=X[par]+W[par]@(s.p0(n)-s.p0(par));W[n]=Wc[n]@s.C.get(n,np.eye(3));par=n
    def pose(s,P):
        s._ikd=set();s._ika=set();s._fkd=set();W,X=s.solve(P)
        # solve 는 부모 먼저 순서라 IK 로 푼 뼈를 다시 덮어쓰지 않게 한 번 더 정리
        return W,X
    # ── 몸 뚫림 막기: 몸통·머리·허벅지를 볼록 껍질로 보고, 손·아래팔·무기 점이 그 안에 들어가면 손목을 밀어내고 팔꿈치를 돌림 ──
    def _depth(s,F,p,r):
        best=(0.,None)
        for bn,A,b in getattr(s,'cols',()):
            q=F['W'][bn].T@(p-F['X'][bn]);v=A@q+b;i=int(v.argmax());pen=r-v[i]
            if pen>best[0]:best=(pen,F['W'][bn]@A[i])
        return best
    def _ik2(s,S,T,l1,l2,pole,phi):
        d=T-S;L=np.linalg.norm(d);L2=min(max(L,abs(l1-l2)*1.02+1e-4),(l1+l2)*.999);uu=d/max(L,1e-9);a=(l1*l1-l2*l2+L2*L2)/(2*L2);hh=math.sqrt(max(l1*l1-a*a,0))
        pp=pole-uu*(pole@uu)
        if np.linalg.norm(pp)<1e-5:pp=np.cross(uu,[1,0,0])
        pp=nz(pp)
        if phi:pp=pp*math.cos(phi)+np.cross(uu,pp)*math.sin(phi)
        return S+uu*a+pp*hh,S+uu*L2
    def _pts(s,F,sd,K,T):
        h=s.amap['hand'+sd];Wh=F['W'][h];H=s.H;rh=getattr(s,'r_hand',.045*H);rf=getattr(s,'r_farm',.04*H)
        pts=[(T,rh,1.),(T+Wh@s.palm.get(sd,np.zeros(3)),rh,1.),(K+(T-K)*.5,rf,.6),(K+(T-K)*.78,rf,.8)]
        if sd=='.R':
            Wc=Wh@s.C.get(h,np.eye(3)).T;pl=T+Wh@s.palm.get(sd,np.zeros(3))
            pts+=[(pl+Wc@o,r,1.) for o,r in getattr(s,'wpts',())]
        return pts
    def _pen(s,F,sd,K,T):
        w=(0.,None,1.)
        for p,r,lv in s._pts(F,sd,K,T):
            pen,nr=s._depth(F,p,r)
            if pen>w[0]:w=(pen,nr,lv)
        return w
    def _corr(s,F,sd,base):
        u,f,h=[s.amap[b+sd] for b in ('uarm','farm','hand')];S=F['X'][u];K0=F['X'][f];T0=F['X'][h];l1=np.linalg.norm(K0-S);l2=np.linalg.norm(T0-K0);pole=K0-S
        raw=s._pen(F,sd,K0,T0)[0];c=np.array(base,float);phi=0.
        for it in range(40):
            K,T=s._ik2(S,T0+c,l1,l2,pole,phi);pen,nr,lv=s._pen(F,sd,K,T)
            if pen<5e-4:break
            c=c+nr*(pen/lv+.002*s.H)
        K,T=s._ik2(S,T0+c,l1,l2,pole,phi)
        if s._pen(F,sd,K,T)[0]>.004*s.H:   # 밀어내기로 안 풀리면 어깨 앞 안전한 자리 쪽으로 조금씩 옮김
            ch=s.amap['chest'];sg=1 if sd=='.L' else -1;ok=False
            for sv in ([sg*.3,-.62,-.25],[sg*.7,-.45,-.2],[sg*.9,-.1,-.3],[sg*.8,-.3,.3]):
                safe=S+F['W'][ch]@np.array(sv)*(l1+l2)
                for m in np.linspace(.1,1,10):
                    c2=c*(1-m)+(safe-T0)*m;K,T=s._ik2(S,T0+c2,l1,l2,pole,phi)
                    for it in range(6):
                        pen,nr,lv=s._pen(F,sd,K,T)
                        if pen<5e-4:break
                        c2=c2+nr*(pen/lv+.002*s.H);K,T=s._ik2(S,T0+c2,l1,l2,pole,phi)
                    if s._pen(F,sd,K,T)[0]<.004*s.H:c=c2;ok=True;break
                if ok:break
        # 팔꿈치가 몸 안이면 팔꿈치를 바깥으로 돌림
        K,T=s._ik2(S,T0+c,l1,l2,pole,0.)
        if s._depth(F,K,-.02*s.H)[0]>0:
            for a in (15,-15,30,-30,45,-45,60,-60,80,-80,100,-100):
                K2,_=s._ik2(S,T0+c,l1,l2,pole,math.radians(a))
                if s._depth(F,K2,-.02*s.H)[0]<=0:phi=math.radians(a);break
        return c,phi,raw
    def _apply(s,F,sd,c,phi):
        u,f,h=[s.amap[b+sd] for b in ('uarm','farm','hand')];S=F['X'][u];K0=F['X'][f];T0=F['X'][h]
        if np.linalg.norm(c)<1e-5 and abs(phi)<1e-4:return s._pen(F,sd,K0,T0)[0]
        l1=np.linalg.norm(K0-S);l2=np.linalg.norm(T0-K0);K,T=s._ik2(S,T0+c,l1,l2,K0-S,phi)
        F['W'][u]=rot_to(K0-S,K-S)@F['W'][u];F['W'][f]=rot_to(T0-K0,T-K)@F['W'][f];F['X'][f]=K;F['X'][h]=T;d=T-T0
        st=list(s.kids.get(h,[]))
        while st:
            b=st.pop()
            if b in F['X']:F['X'][b]=F['X'][b]+d
            st+=s.kids.get(b,[])
        return s._pen(F,sd,K,T)[0]
    def _avoid(s,fr,rel,loop):
        n=len(fr);ker=np.array([1,2,3,2,1.])/9;rep={}
        def sm(a):
            a=np.asarray(a,float);o=np.zeros_like(a)
            for k,w in zip(range(-2,3),ker):
                idx=[(i+k)%(n-1) if loop else min(max(i+k,0),n-1) for i in range(n)];o+=w*a[idx]
            return o
        base=[np.zeros(3)]*n
        for sd in ('.R','.L'):
            if 'hand'+sd not in s.amap:continue
            cs=[];ps=[];raw=0.;nraw=0
            for i,F in enumerate(fr):
                c,p,r=s._corr(F,sd,base[i]*rel[i] if sd=='.L' else np.zeros(3));cs.append(c);ps.append(p);raw=max(raw,r);nraw+=r>.004*s.H
            cs=sm(cs);ps=sm(ps);aft=0.;naft=0
            for i,F in enumerate(fr):
                r=s._apply(F,sd,cs[i],ps[i])
                if r>.004*s.H:
                    c2,p2,_=s._corr(F,sd,np.zeros(3));r=s._apply(F,sd,c2,p2);cs[i]=cs[i]+c2
                aft=max(aft,r);naft+=r>.004*s.H
            if sd=='.R':base=list(cs)
            rep[sd]=(raw/s.H,int(nraw),aft/s.H,int(naft))
        s.report=rep
    def bake(s,f,L,fps=30,loop=True,avoid=True):
        N=max(1,round(L*fps));fr=[];rel=[]
        for i in range(N+1):
            t=(i%N)/N*L if loop else i/N*L;P=f(t);fr.append(s._solve_keep(P))
            tg=P.get('hand.L>');rel.append(float(P.get('hand.L>w',1.)) if (tg is not None and isinstance(tg[0],str)) else 0.)
        if avoid and getattr(s,'cols',None):s._avoid(fr,rel,loop)
        if s.chains:s._springs(fr,fps,loop)
        return fr
    def _solve_keep(s,P):
        # 팔다리 IK 결과를 지키는 풀이
        A=s.amap;W={};Wc={};X={};H=s.H;done=set();s._ikd=set();s._ika=set();s._fkd=set()
        def can(n): return s.inv.get(n,n)
        for n in s.order:
            p,par=s.J[n];c=can(n)
            if n in s._ikd or n in s._ika:continue
            R=E(P.get(c,(0,0,0)))
            if par is None or par not in W:Wc[n]=R;X[n]=p.copy()
            else:Wc[n]=Wc[par]@R;X[n]=X[par]+W[par]@(p-s.J[par][0])
            if c+'@' in P and c not in('foot.L','foot.R'):X[n]=X[n]+np.array(P[c+'@'],float)*H
            W[n]=Wc[n]@s.C.get(n,np.eye(3))
            if c in('chest','hips'):s._limbs(P,n,c,W,Wc,X)
        sc={s.amap.get(k[:-1],k[:-1]):P[k] for k in P if k.endswith('*')}
        return dict(W=W,X=X,S=sc)
    def _springs(s,fr,fps,loop):
        dt=1/fps;sub=4;h=dt/sub
        for ch in s.chains:
            par=s.J[ch[0]][1];pts=[s.p0(b) for b in ch];tip=s.kids.get(ch[-1]);end=s.p0(tip[0]) if tip else pts[-1]+(pts[-1]-(pts[-2] if len(pts)>1 else s.p0(par)))
            pts.append(end);rel=[p-s.p0(par) for p in pts];ln=[np.linalg.norm(pts[i+1]-pts[i]) for i in range(len(ch))]
            k=getattr(s,'stiff',{}).get(ch[0],60.);dmp=getattr(s,'damp',{}).get(ch[0],5.)
            def tgt(F): return [F['X'][par]+F['W'][par]@r for r in rel]
            p=[x.copy() for x in tgt(fr[0])];v=[np.zeros(3) for _ in p]
            for rep in range(3 if loop else 1):
                for i,F in enumerate(fr):
                    T1=tgt(F);T0=tgt(fr[i-1]) if (i>0 or loop) else T1
                    if i==0 and loop:T0=tgt(fr[-2])
                    for q in range(sub):
                        a=(q+1)/sub;T=[x0*(1-a)+x1*a for x0,x1 in zip(T0,T1)];p[0]=T[0]
                        for j in range(1,len(p)):
                            acc=k*(T[j]-p[j])*(1+.0*j)-dmp*v[j];v[j]=v[j]+acc*h;p[j]=p[j]+v[j]*h
                        for it in range(2):
                            for j in range(1,len(p)):
                                d=p[j]-p[j-1];L=np.linalg.norm(d);p[j]=p[j-1]+d/L*ln[j-1]
                    if rep==(2 if loop else 0):
                        Wp=F['W'][par]
                        for j,b in enumerate(ch):
                            d0=Wp@(rel[j+1]-rel[j]);Wb=rot_to(d0,p[j+1]-p[j])@Wp;F['W'][b]=Wb;F['X'][b]=p[j].copy()
                        if tip:
                            for tb in tip:F['W'][tb]=F['W'][ch[-1]];F['X'][tb]=p[-1].copy()
    # ── 내보내기 ──
    def local(s,F,M=None,rest=None):
        # 뼈마다 부모 기준 회전(쿼터니언 xyzw)과 엉덩이 자리. M: 좌표 바꿈(블렌더 -> glTF)
        out={};rest=rest or s.rest;I=np.eye(3)
        for n in s.order:
            par=s.J[n][1]
            if n not in F['W']:continue
            Wn=F['W'][n]@rest.get(n,I);Wp=F['W'][par]@rest.get(par,I) if par in F['W'] else rest.get(par,I) if par else I
            Lr=Wp.T@Wn
            if M is not None:Lr=M@Lr@M.T
            out[n]=quat(Lr)
        return out
G=np.array([[1,0,0],[0,0,1],[0,-1,0.]])   # 블렌더(x, y, z) -> glTF(x, z, -y)
def read_glb_rig(path):
    b=open(path,'rb').read();l=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+l]);N=j['nodes'];par={}
    for i,nd in enumerate(N):
        for c in nd.get('children',[]):par[c]=i
    jt=set(j['skins'][0]['joints']);Rw={};Xw={}
    def qm(q):
        x,y,z,w=q;return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
    def w(i):
        if i in Rw:return
        nd=N[i];t=np.array(nd.get('translation',[0,0,0]),float);r=qm(nd['rotation']) if nd.get('rotation') else np.eye(3)
        if i in par:w(par[i]);Rw[i]=Rw[par[i]]@r;Xw[i]=Xw[par[i]]+Rw[par[i]]@t
        else:Rw[i]=r;Xw[i]=t
    for i in jt:w(i)
    J={};rest={};loc={}
    for i in jt:
        nm=N[i]['name'];p=par.get(i);J[nm]=(G.T@Xw[i],N[p]['name'] if p in jt else None);rest[nm]=G.T@Rw[i]@G;loc[nm]=np.array(N[i].get('translation',[0,0,0]),float)
    return J,rest,loc
