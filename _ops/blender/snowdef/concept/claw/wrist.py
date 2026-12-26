
exec(open('check.py').read().split("pose((0,0,0));pr")[0])
MV=[n for n in OB if OB[n][1] not in('farm','uarm') and n!='손목 공' and OB[n][1][:2]!='th']
ARM=[n for n in OB if OB[n][1] in('farm','uarm') and not n.startswith('손목')]
def limit(op,kw,sg,mx,need=4,**k):
    lo,hi=0,mx;w=None
    for a in range(2,mx+1,3):   # 처음 닿는 각
        pose(op,**{kw:sg*a},**k);g=gap(MV,ARM)
        if g[0]<need:hi=a;w=g;break
        lo=a
    if not w:return mx,'없음'
    for _ in range(5):
        m=(lo+hi)/2;pose(op,**{kw:sg*m},**k);g=gap(MV,ARM)
        if g[0]>=need:lo=m
        else:hi=m;w=g
    return round(lo,1),w[1]+' / '+w[2]
for nm,op in(('접힘',(0,0,0)),('폄',(1,1,1))):
    for kw,sg,t in(('ext',1,'손등쪽'),('ext',-1,'손바닥쪽'),('dev',1,'+옆'),('twist',1,'비틂')):print(P['beta'],nm,t,limit(op,kw,sg,60 if kw!='dev' else 30),flush=True)
for e in(0,30,60,90,120):
    for ax in'XZ':
        pose((0,0,0),elbow=e,eax=ax);print('팔꿈치',ax,e,gap(names('칼날'),[n for n in OB if OB[n][1]=='uarm'])[0])
