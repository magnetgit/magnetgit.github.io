# 동작 영상이 끊겨 보이는지 숫자로 거르는 도구(눈으로 보기 전에 먼저 돌린다).
# 쓰기: python3 smooth.py 영상.mp4 [시작초 끝초]
# 프레임 사이 화면 변화량을 재서 세 가지를 찾는다.
#   멈춤: 움직이던 중간에 3프레임 이상 변화가 거의 0 인 구간(숨, 꼬리까지 다 멈춘 것)
#   튐  : 앞뒤 프레임보다 2.5배 넘게 갑자기 변한 한 프레임(자세가 한 번에 바뀐 것)
#   계단: 움직임이 섰다 가다를 되풀이한 횟수(변화량이 앞뒤 봉우리의 35% 아래로 꺼졌다 다시 오른 곳)
# 배경이 움직이지 않는 영상(고정 카메라, 그림자 정도만 변함)에 쓴다. ffmpeg 필요.
import subprocess,sys,numpy as np
def load(path,t0=None,t1=None,w=320,h=180):
    c=['ffmpeg','-v','error']+(['-ss',str(t0)] if t0 is not None else [])+(['-t',str(t1-t0)] if t1 is not None else [])+['-i',path,'-vf','scale=%d:%d,format=gray'%(w,h),'-f','rawvideo','-']
    a=np.frombuffer(subprocess.run(c,capture_output=True).stdout,np.uint8).reshape(-1,h,w).astype(np.int16)
    return np.abs(np.diff(a,axis=0)).reshape(len(a)-1,-1).mean(1)
def check(m,fps=30):
    act=m[m>m.max()*.05];ref=np.median(act) if len(act) else 1;out={'멈춤':[],'튐':[],'계단':[]}
    # 멈춤
    lo=m<ref*.06;i=0;N=len(m)
    while i<N:
        if lo[i]:
            j=i
            while j<N and lo[j]:j+=1
            if j-i>=3 and i>0 and j<N:out['멈춤'].append((i/fps,j/fps))
            i=j
        else:i+=1
    # 튐
    for i in range(1,N-1):
        nb=max(m[i-1],m[i+1])
        if m[i]>ref*1.5 and m[i]>2.5*max(nb,ref*.1):out['튐'].append(i/fps)
    # 계단: 3프레임 평균으로 고른 뒤 깊은 골짜기를 센다
    s=np.convolve(m,np.ones(3)/3,'same');pk=[i for i in range(1,N-1) if s[i]>=s[i-1] and s[i]>s[i+1] and s[i]>ref*.5]
    for a,b in zip(pk,pk[1:]):
        v=a+int(np.argmin(s[a:b+1]))
        if s[v]<.35*min(s[a],s[b]):out['계단'].append(v/fps)
    return out
if __name__=='__main__':
    p=sys.argv[1];t=[float(x) for x in sys.argv[2:4]] or [None,None];m=load(p,*t);r=check(m);o=t[0] or 0
    print('프레임',len(m)+1,'| 멈춤',len(r['멈춤']),'| 튐',len(r['튐']),'| 계단',len(r['계단']))
    for a,b in r['멈춤']:print('  멈춤 %.2f~%.2f초 (%d프레임)'%(a+o,b+o,round((b-a)*30)))
    for a in r['튐']:print('  튐 %.2f초'%(a+o))
    for a in r['계단']:print('  섰다 감 %.2f초'%(a+o))
