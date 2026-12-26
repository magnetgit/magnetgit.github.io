# 기계 호랑이 신화: 손등 접이식 클로. 단위 m(그림 속 키 3.0m 기준). 오른손, 앞 +Y, 손등 +Z, 엄지 쪽 -X.
import bpy,bmesh,sys,json
from math import *
from mathutils import Vector as V, Matrix
from mathutils.bvhtree import BVHTree
mm=.001
FX=(-81,-27,27,81)
P=dict(py=160,pz=150,L=870,sag=48,td=-8,beta=15,Rd=46,rg=22,A=246,X=(-130,0,130),splay=4)
P['tf']=180-P['beta'];P['turn']=P['tf']-P['td'];P['stroke']=P['rg']*radians(P['turn'])
OB={}   # 이름 -> (객체, 뼈)
MAT={}
def new(n,vs,fs,m,bone,bev=0,smooth=False):
    me=bpy.data.meshes.new(n);me.from_pydata([V(v)*mm for v in vs],[],fs);me.validate();o=bpy.data.objects.new(n,me);bpy.context.collection.objects.link(o)
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
    if m in MAT:me.materials.append(MAT[m])
    if bev:b=o.modifiers.new('b','BEVEL');b.width=bev*mm;b.segments=2;b.limit_method='ANGLE';b.angle_limit=radians(35);b.harden_normals=False
    if smooth:
        for f in me.polygons:f.use_smooth=True
        me.set_sharp_from_angle(angle=radians(38))
    OB[n]=(o,bone);return o
def box(n,a,b,m,bone,bev=3):
    x0,y0,z0=a;x1,y1,z1=b;vs=[(x,y,z) for x in(x0,x1) for y in(y0,y1) for z in(z0,z1)]
    return new(n,vs,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],m,bone,bev)
def cyl(n,a,b,r,m,bone,k=28,r2=None,bev=1.5):
    a,b=V(a),V(b);q=V((0,0,1)).rotation_difference(b-a);r2=r if r2 is None else r2
    vs=[a+q@V((r*cos(2*pi*i/k),r*sin(2*pi*i/k),0)) for i in range(k)]+[b+q@V((r2*cos(2*pi*i/k),r2*sin(2*pi*i/k),0)) for i in range(k)]
    return new(n,vs,[tuple(range(k)),tuple(range(k,2*k))]+[(i,(i+1)%k,k+(i+1)%k,k+i) for i in range(k)],m,bone,bev,True)
def prism(n,pts,x0,x1,m,bone,bev=1.5):   # (y,z) 옆모습을 x 로 밀어냄
    k=len(pts);return new(n,[(x0,*p) for p in pts]+[(x1,*p) for p in pts],[tuple(range(k)),tuple(range(k,2*k))]+[(i,(i+1)%k,k+(i+1)%k,k+i) for i in range(k)],m,bone,bev,True)
# ── 칼날 옆모습 (회전축이 원점, +y 가 끝 방향, +z 가 등날)
def bulge(d):t=d/P['L'];return 4*P['sag']*t*(1-t)
def half(d):
    t=d/P['L'];u=min(1,max(0,(d-38)/75));w=23+18*(u*u*(3-2*u));return w*(1-max(0,(t-.18)/.82)**1.7)
def blade(i,x0):
    L=P['L'];st=5;N=int(L/st);vs=[];s=(-1,0,1)[i]*tan(radians(P['splay']))
    for k in range(N+1):
        d=L*k/N;c=bulge(d);w=max(half(d),.4);x=x0+s*max(0,d-125);th=min(1,w/14)
        e=c-w
        if .16*L<d<.80*L:e+=(d%22)/22*8        # 톱니: 안쪽(손바닥 쪽) 날
        q=c-w*.42
        for px,pz in((-4*th,c+w),(4*th,c+w),(7*th,c+w*.35),(6*th,q),(1*th,e),(-1*th,e),(-6*th,q),(-7*th,c+w*.35)):vs.append((px+x,d,pz))
    f=[tuple(range(8)),tuple(range(N*8,N*8+8))]
    for k in range(N):
        for j in range(8):a=k*8+j;b=k*8+(j+1)%8;f.append((a,b,b+8,a+8))
    o=new(f'칼날{i+1}',vs,f,'blade',f'w_claw{i+1}')
    if 'edge' in MAT:
        o.data.materials.append(MAT['edge'])
        for p in o.data.polygons:
            if p.index>1 and (p.index-2)%8 in(3,4,5):p.material_index=1
    # 뿌리 원판: 걸림 홈 둘
    pts=[]
    nd=(P['A']-P['td'])%360,(P['A']-P['tf'])%360
    for a in range(0,360,3):
        g=min(abs((a-q+180)%360-180) for q in nd);r=P['Rd']-(9.5 if g<=10 else 0);pts.append((r*cos(radians(a)),r*sin(radians(a))))
    prism(f'원판{i+1}',pts,x0-11,x0+11,'steel',f'w_claw{i+1}',1)
    T=16;pts=[((P['rg']+(3 if k%4<2 else -4))*cos(2*pi*k/(4*T)+.05),(P['rg']+(3 if k%4<2 else -4))*sin(2*pi*k/(4*T)+.05)) for k in range(4*T)]
    prism(f'작은 톱니{i+1}',pts,x0+13,x0+33,'gold',f'w_claw{i+1}',.6)
def low(i,ang,y0,y1):   # 그 각도에서 y0~y1 사이 칼날의 가장 낮은 z
    o=OB[f'칼날{i+1}'][0];R=Matrix.Rotation(radians(ang),4,'X');q=[R@v.co/mm for v in o.data.vertices];return min(p.z+P['pz'] for p in q if y0-3<=p.y+P['py']<=y1+3)
def edge_low(d):return bulge(d)-half(d)
def build(arm=True):
    py,pz,S=P['py'],P['pz'],P['stroke'];W=192
    for i,x in enumerate(P['X']):
        blade(i,x);h=x+24
        # 피스톤: 통은 틀, 막대+톱니 막대는 앞뒤로만
        cyl(f'피스톤 통{i+1}',(h,py-106,pz+46),(h,py-9,pz+46),13,'steel','hand')
        cyl(f'통 테{i+1}',(h,py-17,pz+46),(h,py-8,pz+46),15,'gold','hand')
        r=f'm_rod{i+1}'
        cyl(f'막대{i+1}',(h,py-92,pz+46),(h,py+8,pz+46),6.5,'chrome',r)
        box(f'앞 이음{i+1}',(h-9,py+6,pz+P['rg']+2),(h+9,py+18,pz+56),'steel',r)
        n=22;pts=[(py+8,pz+P['rg']+13),(py-S-8,pz+P['rg']+13)]
        t0=2*pi*P['rg']/16;y=py-S-8
        while y<py+7:pts+=[(y,pz+P['rg']+3.5),(y+t0*.25,pz+P['rg']-2),(y+t0*.55,pz+P['rg']-2),(y+t0*.8,pz+P['rg']+3.5)];y+=t0
        prism(f'톱니 막대{i+1}',[p for p in pts if p[0]<=py+8.01],h-9,h+9,'gold',r,.5)
        # 축받이 갈비
        for nme,a,b in(('L',x-26,x-15),('R',x+41,x+50)):
            pr=[(48,68),(py-42,68),(py-42,pz-31),(py-4,pz-31),(py-4,68),(214,68),(214,pz-52),(py+36,pz-12)]+[(py+36*cos(radians(q)),pz+36*sin(radians(q))) for q in range(0,91,15)]+[(py-10,pz+66),(56,pz+66),(48,pz+58)]
            prism(f'갈비{i+1}{nme}',pr,a,b,'frame','hand',2.5)
        box(f'덮개{i+1}',(x+12,50,pz+61),(x+50,py-2,pz+69),'frame','hand',3)
        # 앞 받침턱: 편 칼날의 아래쪽 날을 받침
        zt=low(i,P['td'],py+47,py+59)
        box(f'받침턱{i+1}',(x-15,py+48,68),(x+15,py+58,zt-.4),'gold','hand',2)
        # 뒤 고무 받침: 접힌 칼날이 얹힘. 팔뚝이 아니라 틀에 붙여야 손목이 자유롭다
        zt=low(i,P['tf'],46,56);box(f'뒤 받침{i+1}',(x-13,46,68),(x+13,56,zt-.4),'rubber','hand',2)
    box('틀 바닥',(-W,45,60),(W,py+60,70),'frame','hand',4)
    for s in(-1,1):
        pr=[(62,60),(py+60,60),(py+60,pz-60),(py+40,pz-6)]+[(py+40*cos(radians(q)),pz+40*sin(radians(q))) for q in range(0,91,15)]+[(py-10,pz+70),(66,pz+70),(45,pz+52),(45,84)]
        prism('옆판'+('R' if s>0 else 'L'),pr,s*W-6,s*W+6,'frame','hand',3)
        cyl('축 뚜껑'+('R' if s>0 else 'L'),(s*(W+6),py,pz),(s*(W+18),py,pz),29,'gold','hand',36)
        for y,z in((80,84),(80,pz+48)):cyl(f'나사{s}{y}{z}',(s*(W+5),y,z),(s*(W+11),y,z),7,'chrome','hand',12)
    cyl('회전축',(-W-8,py,pz),(W+8,py,pz),14,'gold','hand')
    for i,(a,b) in enumerate(((-W+7,P['X'][0]-27),(P['X'][0]+51,P['X'][1]-27),(P['X'][1]+51,P['X'][2]-27))):cyl(f'축 덮개{i}',(a,py,pz),(b,py,pz),30,'gold','hand',36)
    # 잠금 막대 (뼈 m_lock1): 셋을 함께 잠금
    r=44;a=radians(P['A']);c=V((py+r*cos(a),pz+r*sin(a)));q=V((py-92,pz-54));u=(q-c).normalized();P['lockpivot']=(q.x,q.y);P['lockc']=tuple(c)
    cyl('잠금 막대',(-W+9,c.x,c.y),(W-9,c.x,c.y),6.5,'chrome','m_lock1')
    for j,x in enumerate((-167,-56,74,-W+14+345)):
        if j==3:continue
        prism(f'잠금 팔{j}',[(q.x+8*u.y,q.y-8*u.x),(q.x-8*u.y,q.y+8*u.x),(c.x-6*u.y,c.y+6*u.x),(c.x+6*u.y,c.y-6*u.x)],x-5,x+5,'steel','m_lock1',1)
    cyl('잠금 축',(-W+7,q.x,q.y),(W-7,q.x,q.y),6,'steel','hand')
    # ── 손: 안쪽 뼈대
    pr=[(20,-46),(140,-54),(160,-36),(160,38),(140,56),(20,50)];prism('손바닥',pr,-108,108,'dark','hand',8)
    prism('손바닥판',[(34,-60),(132,-66),(132,-52),(34,-46)],-86,86,'orange','hand',5)
    cyl('손목 공',(-46,0,0),(46,0,0),40,'steel','hand');cyl('손목 고리',(0,-46,0),(0,-66,0),84,'steel','farm',40)
    cyl('손목 고무',(0,-52,0),(0,-6,0),66,'rubber','farm',40,52)
    LEN=(72,54,46)
    for j,x in enumerate((-81,-27,27,81)):
        for k in range(3):
            l=LEN[k]*(1.06 if j in(1,2) else .97);w=(23,20.5,18)[k]
            box(f'f{j}{k}',(x-w,8,-w*.9),(x+w,l-6,w*.9),'dark' if k<2 else 'steel',f'fg{j}{k}',5);cyl(f'fj{j}{k}',(x-w-1,0,0),(x+w+1,0,0),w*.86,'gold' if k==0 else 'steel',f'fg{j}{k}',20)
    for k in range(2):
        l=(76,62)[k];box(f't{k}',(-20,6,-19),(20,l-4,19),'dark' if k==0 else 'steel',f'th{k}',5);cyl(f'tj{k}',(-21,0,0),(21,0,0),18,'steel',f'th{k}',20)
    if arm:forearm()
def fz(y):   # 팔뚝 손등 쪽 윗면
    t=(-y-52)/(520-52);return 100+(144-100)*max(0,min(1,t))
def forearm():
    ys=(-52,-90,-300,-470,-520);vs=[];f=[]
    for y in ys:
        t=(-y-52)/468;w=140+50*t;zt=fz(y);zb=-(108+36*t);c=48
        if y in(-52,-520):w-=8;zt-=6;zb+=6
        vs+=[(-w,y,zb+c),(-w,y,zt-c),(-w+c*.8,y,zt),(w-c*.8,y,zt),(w,y,zt-c),(w,y,zb+c),(w-c,y,zb),(-w+c,y,zb)]
    n=len(ys)
    for k in range(n-1):
        for j in range(8):a=k*8+j;b=k*8+(j+1)%8;f.append((a,b,b+8,a+8))
    f+=[tuple(range(8)),tuple(range((n-1)*8,n*8))];new('팔뚝판',vs,f,'orange','farm',7)
    # 줄무늬 틈
    for s in(-1,1):
        for y,l in((-150,70),(-215,95),(-400,80)):
            vs=[(s*(150+16*(-y-52)/468*3.1),y+dy,zz) for dy,zz in((0,30),(l*.5,8),(l*.9,-26),(l*.4,-6))]
            x=s*(143+50*(-(y)-52)/468);new(f'틈{s}{y}',[(x+q,yy,zz) for q in(-3,3) for yy,zz in((y,34),(y+l*.55,12),(y+l,-30),(y+l*.4,-8))],[(0,1,2,3),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],'glow','farm')
    # 팔꿈치: 가는 뾰족판 둘(칼날 사이), 경첩
    for s in(-1,1):prism('뾰족판'+('R' if s>0 else 'L'),[(-395,115),(-480,178),(-590,226),(-560,140),(-520,110)],s*72-9,s*72+9,'orange','farm',3)
    cyl('팔꿈치 축',(-150,-575,0),(150,-575,0),62,'steel','farm',40);cyl('팔꿈치 원판',(-196,-575,0),(196,-575,0),70,'gold','farm',40)
    cyl('팔꿈치 속',(0,-500,0),(0,-570,0),92,'dark','farm',32)
    prism('위팔판',[(-640,-112),(-640,112),(-660,124),(-930,132),(-930,-132),(-660,-124)],-118,118,'orange','uarm',14);cyl('위팔 속',(0,-580,0),(0,-650,0),76,'dark','uarm',32)
def pose(op=(0,0,0),lock=True,ext=0,dev=0,twist=0,fist=1.,elbow=0,eax='X'):
    """op: 칼날 셋의 펴짐 0~1 / ext: 손목을 손등 쪽으로 / dev: 옆으로 / fist 1 주먹 0 편 손"""
    Rt=lambda a,x:Matrix.Rotation(radians(a),4,x);T=lambda x,y,z:Matrix.Translation(V((x,y,z))*mm)
    H=Rt(twist,'Y')@Rt(dev,'Z')@Rt(ext,'X');M={'farm':Matrix.Identity(4),'hand':H}
    M['uarm']=T(0,-575,0)@Rt(elbow,eax)@T(0,575,0)
    for i in range(3):
        a=P['tf']+(P['td']-P['tf'])*op[i];M[f'w_claw{i+1}']=H@T(0,P['py'],P['pz'])@Rt(a,'X');M[f'm_rod{i+1}']=H@T(0,P['stroke']*op[i],0)
    qx,qy=P['lockpivot'];M['m_lock1']=H if lock else H@T(0,qx,qy)@Rt(-11,'X')@T(0,-qx,-qy)
    A=(84,96,62);LEN=(72,54,46)
    for j in range(4):
        q=H@T(0,150,-4);a=1.06 if j in(1,2) else .97
        for k in range(3):
            q=q@Rt(-A[k]*fist-(8*(1-fist)),'X');M[f'fg{j}{k}']=q;q=q@T(0,LEN[k]*a,0)
    q=H@T(-106,54,-16)@Rt(38-66*fist,'Z')@Rt(-14-34*fist,'X');M['th0']=q;M['th1']=q@T(0,76,0)@Rt(-12-10*fist,'X')@Rt(-40*fist,'Z')
    for o,b in OB.values():o.matrix_world=M[b]
    bpy.context.view_layer.update()
P['lk']=1
# ── 거리 재기
def dense(o,step=7):   # 큰 면을 잘게 나눈 점 (칼끝이 면 한가운데를 뚫는 것도 잡음)
    me=o.data;me.calc_loop_triangles();out=[];M=o.matrix_world
    v=[M@p.co for p in me.vertices]
    for t in me.loop_triangles:
        a,b,c=(v[i] for i in t.vertices);n=max(1,min(60,int(max((a-b).length,(b-c).length,(a-c).length)/mm/step)))
        for i in range(n+1):
            for j in range(n+1-i):out.append(a+(b-a)*i/n+(c-a)*j/n)
    return out
def tree(o):
    me=o.data;me.calc_loop_triangles();M=o.matrix_world;return BVHTree.FromPolygons([M@p.co for p in me.vertices],[tuple(t.vertices) for t in me.loop_triangles])
def gap(A,B,lim=.6):   # mm. 겹치면 음수(-1)
    best=(9e9,'','')
    for a in A:
        oa=OB[a][0];ta=tree(oa);pa=None
        ca=[oa.matrix_world@V(c) for c in oa.bound_box]
        for b in B:
            ob=OB[b][0];cb=[ob.matrix_world@V(c) for c in ob.bound_box]
            g=max(max(min(p[k] for p in ca)-max(p[k] for p in cb),min(p[k] for p in cb)-max(p[k] for p in ca)) for k in range(3))/mm
            if g>=best[0]:continue
            tb=tree(ob)
            if ta.overlap(tb):return(-1.,a,b)
            pa=pa or dense(oa);m=min((tb.find_nearest(p,best[0]*mm)[3] or 9e9) for p in pa)
            m=min(m,min((ta.find_nearest(p,best[0]*mm)[3] or 9e9) for p in dense(ob)))/mm
            if m<best[0]:best=(m,a,b)
    return best
def names(*k):return[n for n in OB if any(n.startswith(q) for q in k)]
