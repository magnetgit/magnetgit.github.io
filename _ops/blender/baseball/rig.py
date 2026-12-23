import sys,json,math;sys.path.insert(0,'.')
from man import *;from look import *
from mathutils import Matrix,Vector,Quaternion
bpy.ops.wm.open_mainfile(filepath='./out/man.blend')
order=json.loads(bpy.context.scene['order'])
NK=V(0,.005,1.49);HD=V(0,.005,1.575)
J={'hips':(V(0,.01,.96),None),'spine':(V(0,.01,1.06),'hips'),'chest':(V(0,.01,1.20),'spine'),'neck':(NK,'chest'),'head':(HD,'neck')}
for s,n in ((1,'L'),(-1,'R')):
    m=np.array([s,1,1])
    J['clav.'+n]=(V(.04,.01,1.43)*m,'chest');J['uarm.'+n]=(SH*m,'clav.'+n);J['farm.'+n]=(EL*m,'uarm.'+n);J['hand.'+n]=(WR*m,'farm.'+n)
    J['thigh.'+n]=(HP*m,'hips');J['shin.'+n]=(KN*m,'thigh.'+n);J['foot.'+n]=(AN*m,'shin.'+n)
J['bat']=(V(0,-.3,.9),None)
BN=list(J)
ad=bpy.data.armatures.new('rig');arm=bpy.data.objects.new('rig',ad);bpy.context.scene.collection.objects.link(arm);bpy.context.view_layer.objects.active=arm
bpy.ops.object.mode_set(mode='EDIT')
for n,(p,par) in J.items():
    b=ad.edit_bones.new(n);b.head=p;b.tail=Vector(p)+Vector((0,0,.08));b.roll=0
    if par:b.parent=ad.edit_bones[par]
bpy.ops.object.mode_set(mode='OBJECT')
REST={n:np.array(ad.bones[n].matrix_local) for n in BN}   # 모두 회전이 같은 뼈
def ssm(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def armW(v,W,w0,cloth=True):
    s=v[:,0]>0;q=np.abs(v[:,0:1]);Q=np.concatenate([q,v[:,1:]],1)
    ax=(EL-SH)/np.linalg.norm(EL-SH);L1=np.linalg.norm(EL-SH);t=(Q-SH)@ax
    k=ssm(-.055,.075,t+.25*(Q[:,2]-SH[2])*-0)*ssm(.10,.17,q[:,0]);pd=np.linalg.norm(Q-SH-t[:,None]*ax,axis=1);k=k*(1-ssm(.088,.128,pd-.02*np.clip(t/.1,0,1)))if cloth else k;cl=ssm(.05,.15,q[:,0])*ssm(1.30,1.42,Q[:,2])*.55
    ax2=(WR-EL)/np.linalg.norm(WR-EL);e=ssm(-.05,.05,(Q-EL)@((ax+ax2)/np.linalg.norm(ax+ax2)))*(t>L1*.6);h=ssm(-.03,.025,(Q-WR)@ax2)*(e>.5)
    for sd,n in ((s,'L'),(~s,'R')):
        W['uarm.'+n]+=w0*k*(1-e)*sd;W['farm.'+n]+=w0*k*e*(1-h)*sd;W['hand.'+n]+=w0*k*e*h*sd;W['clav.'+n]+=w0*(1-k)*cl*sd
    return w0*(1-k)*(1-cl)
def torsoW(v,W,w):
    z=v[:,2];a=ssm(1.0,1.12,z);b=ssm(1.13,1.27,z);W['hips']+=w*(1-a);W['spine']+=w*a*(1-b);W['chest']+=w*a*b
def legW(v,W,w):
    s=ssm(-.03,.03,v[:,0]);z=v[:,2];q=np.abs(v[:,0]);t=ssm(1.0,.84,z)if False else 1-ssm(.82,.98,z+.25*np.maximum(-v[:,1],0)*0)
    k=1-ssm(KN[2]-.07,KN[2]+.07,z);f=1-ssm(AN[2]-.02,AN[2]+.05,z)
    for sd,n in ((s,'L'),(1-s,'R')):W['thigh.'+n]+=w*sd*t*(1-k);W['shin.'+n]+=w*sd*t*k*(1-f);W['foot.'+n]+=w*sd*t*k*f
    W['hips']+=w*(1-t)
def weights(o):
    me=o.data;N=len(me.vertices);v=np.zeros(N*3);me.vertices.foreach_get('co',v);v=v.reshape(-1,3)
    if o.name=='num':pt=np.array(['jersey']*N)
    else:
        a=np.zeros(N,int);me.attributes['part'].data.foreach_get('value',a);pt=np.array(order)[a]
    W={b:np.zeros(N) for b in BN};on=np.ones(N)
    def sel(names): return np.isin(pt,names).astype(float)
    m=sel(['jersey','collar','cuff1','cuff-1','cpad']);r=armW(v,W,m);torsoW(v,W,r)
    m=sel(['arms']);r=armW(v,W,m,False);W['chest']+=r
    m=sel(['pants','shin','sock']);legW(v,W,m)
    W['hips']+=sel(['belt'])
    m=sel(['shoe','sole']);s=v[:,0]>0;W['foot.L']+=m*s;W['foot.R']+=m*~s
    W['hand.L']+=sel(['glove'])
    known=['jersey','collar','cuff1','cuff-1','cpad','arms','pants','shin','sock','belt','shoe','sole','glove']
    m=1-sel(known);z=v[:,2];a=ssm(1.47,1.53,z);b=ssm(1.54,1.60,z);iv=sel(['head']);rig=m*(1-iv)
    W['head']+=rig;W['chest']+=iv*(1-a);W['neck']+=iv*a*(1-b);W['head']+=iv*a*b
    T=sum(W.values());assert T.min()>.5,(o.name,T.min())
    for b,w in W.items():
        w=w/T
        if w.max()<.01:continue
        g=o.vertex_groups.new(name=b)
        for i in np.nonzero(w>.01)[0]:g.add([int(i)],float(w[i]),'REPLACE')
    o.parent=arm;md=o.modifiers.new('rig','ARMATURE');md.object=arm
for n in ('body','cap','helmet','glove','gear','num'):weights(bpy.data.objects[n])
# ───────── 자세 풀이 ─────────
def E(yaw=0,pitch=0,roll=0): # yaw + = 왼쪽(투수 쪽)으로 돌기, pitch + = 앞으로 숙이기, roll + = 왼쪽으로 기울기
    return rot('z',yaw)@rot('x',pitch)@rot('y',roll)
def nz(a): return a/max(np.linalg.norm(a),1e-9)
def frame(d,n): d=nz(d);n=nz(n-d*(n@d));return np.stack([d,n,np.cross(d,n)],1)
FW=V(0,-1,0)
def ik(S,T,l1,l2,pole):
    d=T-S;L=np.linalg.norm(d);L2=min(L,(l1+l2)*.9985);u=d/L;a=(l1*l1-l2*l2+L2*L2)/(2*L2);h=math.sqrt(max(l1*l1-a*a,0));p=pole-u*(pole@u);p=nz(p)
    return S+u*a+p*h,S+u*L2
def solve(P):
    X={};R={};R['hips']=E(*P['hr']);X['hips']=J['hips'][0]+np.array(P['hp'])
    def ch(n,r): p=J[n][1];R[n]=R[p]@r;X[n]=X[p]+R[p]@(J[n][0]-J[p][0])
    sp=np.array(P['sp']);ch('spine',E(*(sp*.45)));ch('chest',E(*(sp*.55)))
    # 머리는 세계 방향을 기준으로: 목과 나눠 돌림
    def tow(n,parent,tr,k):
        rel=R[parent].T@tr;q=Matrix(rel.tolist()).to_quaternion();return np.array(Quaternion().slerp(q,k).to_matrix())
    hd=E(*P['hd']);ch('neck',tow('neck','chest',hd,.45));ch('head',np.eye(3));R['head']=hd
    bo,bd=np.array(P['bp']),nz(np.array(P['bd']));
    # 방망이: 뼈의 z 가 방망이 끝 방향
    zq=Vector((0,0,1)).rotation_difference(Vector(bd));R['bat']=np.array(zq.to_matrix());X['bat']=bo
    for s,n in ((1,'L'),(-1,'R')):
        m=np.diag([s,1,1.]);cl=P.get('cl'+n,(0,0));ch('clav.'+n,E(s*cl[0],0,-s*cl[1]));
        Sx=X['clav.'+n]+R['clav.'+n]@(J['uarm.'+n][0]-J['clav.'+n][0]);X['uarm.'+n]=Sx
        a=P['h'+n];l1=np.linalg.norm(EL-SH);l2=np.linalg.norm(WR-EL)
        d0,n0=m@nz(EL-SH),None
        Dm=m@D;NIm=m@NI;TH=V(0,-1,0)
        pole=np.array(P['p'+n],float);
        if P.get('polebody',1):pole=R['chest']@pole
        if a[0]=='bat':
            g=bo+bd*a[1];dv=g-Sx;dv=nz(dv-bd*(dv@bd))
            if len(a)>2:dv=nz(np.array(a[2])-bd*(np.array(a[2])@bd))
            # 손: 끝 방향 dv, 엄지 bd
            F0=np.stack([Dm,TH,np.cross(Dm,TH)],1);F1=np.stack([dv,bd,np.cross(dv,bd)],1);Rh=F1@F0.T
            T=g-Rh@(m@(HC-WR))
        else:
            T=np.array(a[1],float);
            if a[0]=='body':T=X['chest']+R['chest']@(T-J['chest'][0])
            Rh=None
            if len(a)>2:
                fd=nz(np.array(a[2],float));th=np.array(a[3],float);
                if a[0]=='body':fd=R['chest']@fd;th=R['chest']@th
                th=nz(th-fd*(th@fd));F0=np.stack([Dm,TH,np.cross(Dm,TH)],1);F1=np.stack([fd,th,np.cross(fd,th)],1);Rh=F1@F0.T
        El,Wr=ik(Sx,T,l1,l2,pole)
        hin=np.cross(El-Sx,Wr-El);hin=hin if np.linalg.norm(hin)>1e-5 else np.cross(El-Sx,-pole)
        n_rest=np.cross(m@nz(WR-EL),FW)
        F0u=frame(m@(EL-SH),n_rest);F0f=frame(m@(WR-EL),n_rest);
        R['uarm.'+n]=frame(El-Sx,hin)@F0u.T;Rf=frame(Wr-El,hin)@F0f.T
        if Rh is None:Rh=Rf
        else:
            # 아래팔을 손 비틀림의 절반만큼 돌림
            ax=nz(Wr-El);u=Rf@TH;w=Rh@TH;u=nz(u-ax*(u@ax));w=nz(w-ax*(w@ax));an=math.atan2(np.cross(u,w)@ax,u@w);Rf=np.array(Matrix.Rotation(an*.55,3,Vector(ax)))@Rf
        X['farm.'+n]=El;R['farm.'+n]=Rf;X['hand.'+n]=Wr;R['hand.'+n]=Rh
        # 다리
        H=X['hips']+R['hips']@(J['thigh.'+n][0]-J['hips'][0]);f=P['f'+n];Rf=E(*f[1]) if len(f)>1 else np.eye(3);T=np.array(f[0],float)
        kp=Rf@V(0,-1,0);kp[2]=0;kp=nz(kp)+.35*(R['hips']@V(0,-1,0))+V(s*.15,0,0)
        if 'k'+n in P:kp=np.array(P['k'+n],float)
        l1,l2=np.linalg.norm(KN-HP),np.linalg.norm(AN-KN);K,A=ik(H,T,l1,l2,kp);hin=np.cross(K-H,A-K)
        if np.linalg.norm(hin)<1e-5:hin=np.cross(K-H,-kp)
        F0t=frame(m@(KN-HP),V(1,0,0));F0s=frame(m@(AN-KN),V(1,0,0))
        X['thigh.'+n]=H;R['thigh.'+n]=frame(K-H,hin)@F0t.T;X['shin.'+n]=K;R['shin.'+n]=frame(A-K,hin)@F0s.T;X['foot.'+n]=A;R['foot.'+n]=Rf
    return X,R
def toM(x,r): M=np.eye(4);M[:3,:3]=r;M[:3,3]=x;return M
def apply(P,frame_no):
    X,R=solve(P);W={n:toM(X[n],R[n])@toM(V(0,0,0),REST[n][:3,:3]) for n in BN}
    for n in BN:
        par=J[n][1]
        if par:B=np.linalg.inv(np.linalg.inv(REST[par])@REST[n])@np.linalg.inv(W[par])@W[n]
        else:B=np.linalg.inv(REST[n])@W[n]
        pb=arm.pose.bones[n];pb.rotation_mode='QUATERNION';Mx=Matrix(B.tolist());q=Mx.to_quaternion()
        if frame_no is not None and n in lastq and q.dot(lastq[n])<0:q.negate()
        lastq[n]=q.copy();pb.rotation_quaternion=q;pb.location=Mx.to_translation() if n in('hips','bat') else (0,0,0)
        if frame_no is not None:
            pb.keyframe_insert('rotation_quaternion',frame=frame_no)
            if n in('hips','bat'):pb.keyframe_insert('location',frame=frame_no)
lastq={}
# ───────── 자세 섞기 ─────────
def flat(p): return p
def lerp(a,b,t):
    if isinstance(a,str): return a
    if isinstance(a,(tuple,list,np.ndarray)):
        return tuple(lerp(x,y,t) for x,y in zip(a,b))
    return a+(b-a)*t
def cat(p0,p1,p2,p3,t0,t1,t2,t3,t):
    if isinstance(p1,str): return p1
    if isinstance(p1,(tuple,list,np.ndarray)): return tuple(cat(a,b,c,d,t0,t1,t2,t3,t) for a,b,c,d in zip(p0,p1,p2,p3))
    h=t2-t1;u=(t-t1)/h
    def tan(a,b,c,ta,tb,tc):
        s1=(b-a)/(tb-ta) if tb>ta else None;s2=(c-b)/(tc-tb) if tc>tb else None
        if s1 is None or s2 is None: return 0
        if s1*s2<=0: return 0
        return 3*(s1*s2)/(s1+2*s2)if abs(s1)>abs(s2) else 3*(s1*s2)/(2*s1+s2)
    m1=tan(p0,p1,p2,t0,t1,t2);m2=tan(p1,p2,p3,t1,t2,t3)
    if t0==t1:m1=0
    if t3==t2:m2=0
    return (2*u**3-3*u*u+1)*p1+(u**3-2*u*u+u)*h*m1+(-2*u**3+3*u*u)*p2+(u**3-u*u)*h*m2
def full(keys):
    out=[];cur={}
    for t,d in keys:
        cur=dict(cur);cur.update(d);out.append((t,cur))
    return out
def sample(keys,t):
    if t<=keys[0][0]:return keys[0][1]
    if t>=keys[-1][0]:return keys[-1][1]
    i=max(k for k in range(len(keys)-1) if keys[k][0]<=t);a=keys[max(i-1,0)];b=keys[i];c=keys[i+1];d=keys[min(i+2,len(keys)-1)]
    r={}
    for k in b[1]:
        g=lambda q:q[1].get(k,b[1][k]);r[k]=cat(g(a),g(b),g(c),g(d),a[0],b[0],c[0],d[0],t)
    return r
exec(open('./clips.py').read())
