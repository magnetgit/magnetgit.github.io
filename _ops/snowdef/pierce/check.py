"""팔·무기가 몸·머리·다리·옷을 뚫는 깊이 재기.
python3 check.py <모델 폴더> <이름> ...   (gcc, node, numpy 필요. 한 종에 30~60초)
- 처음 자세부터 겹치면 모형 문제, 동작에서만 겹치면 자세 문제, 이은 면이 길게 늘어나면 무게 칠 문제로 봄.
- 위팔은 팔꿈치 쪽 절반만, 셋째로 깊은 점으로 잼. 견착처럼 일부러 댄 자세는 그림으로 가려야 함.
"""
import subprocess,tempfile
import json,sys,struct,collections,os
import numpy as np
D=os.path.join(tempfile.gettempdir(),'snowdef-pierce','')
KO={'uarm':'위팔','farm':'팔뚝','hand':'손','wpn':'무기','prop':'무기','mace':'무기'}
def part(n):
    if n in('hips','spine','chest'):return '몸통'
    if n.split('.')[0] in('neck','head','brow','eye','jaw','mc','halo'):return '머리'
    if n[:5] in('thigh','shin.','foot.') or n[:3]=='leg':return '다리'
    return '망토·자락'
def load(n):
    f=open(D+n+'.bin','rb');N,F,K=struct.unpack('3i',f.read(12));b=np.fromfile(f,'i4',N);g=np.fromfile(f,'i4',N);j=json.load(open(D+n+'.bin.json'));f.close()
    I=[];C=[]
    for l in open(D+n+'.txt'):
        a=l.split()
        (I if a[0]=='I' else C).append((int(a[1]),int(a[2]),int(a[3]),float(a[4])))
    return N,F,K,b,g,j,I,C
def summ(n):
    N,F,K,b,g,j,I,C=load(n);nm=j['names'];fr=j['fr'];nf=collections.Counter(c for c,_ in fr)
    bind={}
    for f,v,w,d in I:
        if f==0:bind[v]=max(d,bind.get(v,0))
    R=collections.defaultdict(lambda:collections.defaultdict(list));B=collections.defaultdict(float);bc=collections.Counter()
    for kind,L in(('I',I),('C',C)):
        for f,v,w,d in L:
            a=nm[b[v]];s=('' if a[:3]in('wpn','pro','mac') else '왼' if a.endswith('.L') else '오른')+KO.get(a.split('.')[0].rstrip('0123456789'),a);k=(s,part(nm[b[w]]))
            if f==0:
                if kind=='I':B[k]=max(B[k],d);bc[k]+=1
            elif not(kind=='I' and v in bind):R[k][f].append(d)
    out=[]
    for k,Q in R.items():
        # 한두 점짜리는 버림: 셋째로 깊은 점으로 잼
        S={f:sorted(x)[-3] for f,x in Q.items() if len(x)>=3}
        if not S:continue
        f=max(S,key=S.get);cl=collections.Counter(fr[x][0] for x in S if S[x]>.01)
        out.append((S[f]*100,k,fr[f],f,len(Q[f]),{c:f'{x}/{nf[c]}' for c,x in cl.items()}))
    out.sort(key=lambda x:-x[0]);return out,{k:(round(v*100,1),bc[k]) for k,v in B.items() if v>.01}
def wt(n):
    f=open(D+n+'.bin','rb');N,F,K=struct.unpack('3i',f.read(12));b=np.fromfile(f,'i4',N);g=np.fromfile(f,'i4',N);t=np.fromfile(f,'i4',3*F).reshape(-1,3);P=np.memmap(D+n+'.bin','f4','r',f.tell(),(K,N,3));fr=json.load(open(D+n+'.bin.json'))['fr']
    e=np.vstack([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]);e=np.unique(np.sort(e,1),axis=0);arm=(g==1)|(g==7);e=e[arm[e[:,0]]!=arm[e[:,1]]]
    L0=np.linalg.norm(P[0][e[:,0]]-P[0][e[:,1]],axis=1);best=(0,0,0)
    for k in range(1,K,2):
        L=np.linalg.norm(P[k][e[:,0]]-P[k][e[:,1]],axis=1);m=(L>.05)&(L>3*L0)
        if m.sum()>best[0]:best=(int(m.sum()),fr[k],round(float(L[m].max())*100,1))
    return best,len(e)
def run(folder,n):
    here=os.path.dirname(os.path.abspath(__file__));os.makedirs(D,exist_ok=True);x=D+'pierce'
    if not os.path.exists(x) or os.path.getmtime(x)<os.path.getmtime(here+'/pierce.c'):subprocess.run(['gcc','-Ofast','-march=native','-w',here+'/pierce.c','-o',x,'-lm'],check=True)
    subprocess.run(['node',here+'/pose.mjs',os.path.join(folder,n+'.glb'),D+n+'.bin'],check=True)
    with open(D+n+'.txt','w') as f:subprocess.run([x,D+n+'.bin'],stdout=f,check=True)
def bad(k,d):
    return d>3          # 통과 기준(2026-12-25): 팔꿈치 쪽 위팔, 팔뚝, 손, 무기 모두 3cm 안쪽. 견착한 개머리판도 3cm 까지
if __name__=='__main__':
    from concurrent.futures import ThreadPoolExecutor
    F,L=sys.argv[1],sys.argv[2:]
    with ThreadPoolExecutor(os.cpu_count()) as p:list(p.map(lambda n:run(F,n),L))
    for n in L:
        o,B=summ(n);w,_=wt(n);q=[x for x in o if bad(x[1],x[0])]
        print(('뚫음 ' if q else '좋음 ')+n+(' · 팔과 몸을 잇는 면이 늘어남 %d곳(%s %.2f초, %.0fcm)'%(w[0],*w[1],w[2]) if w[0]>=40 else ''))
        for d,k,f,i,c,cl in q[:4]:print('   %.1fcm %s→%s %s %.2f초 %s'%(d,*k,*f,cl))
        for f in(D+n+'.bin',D+n+'.txt',D+n+'.bin.json'):os.remove(f)
