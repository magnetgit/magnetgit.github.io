# 주인공(스노보드 동물 여섯) 동작 굽기: assets/board/chr2/<동물>.glb 의 뼈대를 읽어 동작만 json 으로 냄(모델 파일은 건드리지 않음)
import sys,os;sys.path.insert(0,'.')
from anim import *;import moves
ANIM=['fox','bear','rabbit','panda','leopard','husky'];WEAP=['ball','sling','shovel','blaster','staff']
am={'hips':'hips','spine':'spine','chest':'chest','head':'head'}
for a,b in (('uarm','uar'),('farm','far'),('hand','han'),('thigh','thi'),('shin','shi'),('foot','foo')):
    for s in 'LR':am[a+'.'+s]=b+s
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}
def glbmesh(path):
    # 꼭짓점(블렌더 좌표), 뼈 번호, 가중치, 뼈 이름
    b=open(path,'rb').read();l=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+l]);bin0=20+l+8;A=j['accessors'];BV=j['bufferViews']
    def acc(i,n):
        a=A[i];v=BV[a['bufferView']];dt=np.dtype(CT[a['componentType']]);o=bin0+v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride',0) or dt.itemsize*n;cnt=a['count']
        raw=np.frombuffer(b,np.uint8,(cnt-1)*st+dt.itemsize*n,o);idx=(np.arange(cnt)[:,None]*st+np.arange(dt.itemsize*n)[None]).ravel();x=raw[idx].copy().view(dt).reshape(cnt,n).astype(float)
        if a.get('normalized'):x=x/np.iinfo(dt).max
        return x
    jn=[j['nodes'][i]['name'] for i in j['skins'][0]['joints']] if j.get('skins') else [];Ps=[];Js=[];Ws=[]
    for m in j['meshes']:
        for p in m['primitives']:
            P=acc(p['attributes']['POSITION'],3);Ps.append(P@G)   # glTF -> 블렌더: G.T@v
            if 'JOINTS_0' in p['attributes']:Js.append(acc(p['attributes']['JOINTS_0'],4));Ws.append(acc(p['attributes']['WEIGHTS_0'],4))
    return np.concatenate(Ps),(np.concatenate(Js) if Js else None),(np.concatenate(Ws) if Ws else None),jn
def colliders(R,P,JJ,WW,jn,bones,minw=.5):
    from scipy.spatial import ConvexHull
    out=[]
    for bn in bones:
        if bn not in jn:continue
        w=((JJ==jn.index(bn))*WW).sum(1);q=P[w>minw]-R.J[bn][0]
        if len(q)<8:continue
        hl=ConvexHull(q);out.append((bn,hl.equations[:,:3].copy(),hl.equations[:,3].copy()))
    return out
def wpoints(path,n=60):
    P,_,_,_=glbmesh(path);rng=np.random.default_rng(1);i=rng.choice(len(P),min(n,len(P)),replace=False);return [(p,.012) for p in P[i]]
os.makedirs('out/hero',exist_ok=True)
WP={w:wpoints('out/w_%s.glb'%w) for w in WEAP}
def q4(a): return [round(float(x),4) for x in a]
for an in (sys.argv[1:] or ANIM):
    path='../../../assets/board/chr2/%s.glb'%an;J,rest,loc=read_glb_rig(path)
    ch=[c for c in (('tai1','tai2','tai3'),('earL',),('earR',)) if all(b in J for b in c)]
    R=Rig(J,am,chains=ch,rest=rest);MP,MJ,MW,jn=glbmesh(path);R.cols=colliders(R,MP,MJ,MW,jn,['hips','spine','chest','neck','head','thiL','thiR'])
    for sd,hb in (('.R','hanR'),('.L','hanL')):
        w=((MJ==jn.index(hb))*MW).sum(1);R.palm[sd]=R.C[hb].T@R.C[hb]@(MP[w>.75].mean(0)-J[hb][0])
    REP={};arm=np.linalg.norm(J['farR'][0]-J['uarR'][0])+np.linalg.norm(J['hanR'][0]-J['farR'][0]);WS=round(float(np.clip(arm/J['hips'][0][2]/.68,.78,1.15)),3)
    R.stiff={'earL':140,'earR':140,'tai1':45};R.damp={'earL':9,'earR':9,'tai1':4}
    clips={}
    def put(n,L,f,loop,face=None,rel=None,fps=30):
        fr=R.bake(f,L,fps,loop);tr={};REP[n]={k:[round(v[0]*100,1),v[1],round(v[2]*100,1),v[3]] for k,v in R.report.items()}
        for F in fr:
            lq=R.local(F,G)
            for b,q in lq.items():tr.setdefault(b,[]).append(q)
        out={}
        for b,qs in tr.items():
            qs=np.array(qs)
            for i in range(1,len(qs)):
                if qs[i]@qs[i-1]<0:qs[i]=-qs[i]
            if np.abs(qs-np.array([0,0,0,1.])).max()<2e-3 and np.abs(qs-qs[0]).max()<1e-4:continue
            out[b]=[round(float(x),4) for x in qs.ravel()]
        hp=[q4(G@(F['X']['hips'])) for F in fr]
        clips[n]=dict(dur=L,fps=fps,loop=loop,n=len(fr),q=out,hips=[x for p in hp for x in p],face=face,rel=rel)
    for w in WEAP:
        R.wpts=[(p*WS,r) for p,r in WP[w]]
        put('idle_'+w,3.0,moves.idle(w),True,fps=20);put('run_'+w,.6,moves.run(w),True)
        L,mk,rel=moves.ATK[w];put('atk_'+w,L,mk(),False,'effort',rel)
    R.wpts=[]
    for n,(L,f),face in (('cheer',moves.cheer(),'happy'),('sad',moves.sad(),'hurt'),('cast',moves.cast(),'effort')):put(n,L,f,False,face)
    # 무기 끼우는 자리: 손 뼈 기준(glTF 좌표). 무기 모델은 "팔을 내린 자세의 손바닥"이 원점
    h='hanR';Cr=R.C[h]@rest[h];pl=J[h][0]+R.palm['.R'];off=rest[h].T@(pl-J[h][0])   # 손 뼈 기준 자리(쉬는 자세 축)
    sock=dict(bone=h,pos=q4(G@off),quat=q4(quat(G@Cr.T@G.T)),scale=WS)
    json.dump(dict(animal=an,clips=clips,socket=sock,height=round(max(p[2] for p,_ in J.values()),3)),open('out/hero/%s.json'%an,'w'),separators=(',',':'))
    print(an,os.path.getsize('out/hero/%s.json'%an)//1024,'KB','palm',np.round(pl-J[h][0],3),flush=True)
    json.dump(REP,open('out/hero/%s.report.json'%an,'w'))
