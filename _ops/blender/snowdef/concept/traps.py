# 높은 등급 함정 초안. python3 traps.py <이름> <표본> <가로> <세로> <idle|act>
import sys,os
_d=os.path.dirname(os.path.abspath(__file__))+'/'
_s=open(_d+'defense_devices.py').read();_a,_b=_s.split("cam=dict(flame=flame",1);_b=_b[_b.index('\n')+1:]
exec(_a.replace("__import__('os').path.abspath(__file__)","_d+'x'"))
M['stone2']=mat('stone2',(.55,.56,.60),.85,bump=.7,scale=10,var=.2);M['seam']=mat('seam',(1,.60,.20),.4,e=3.5);M['warm']=mat('warm',(.36,.66,.68),.18,var=.25);M['armor']=mat('armor',(.22,.24,.29),.36,.75,bump=.15,scale=30);M['foam']=mat('foam',(.86,.95,1),.4,e=.15);M['scarf']=mat('scarf',(.86,.34,.16),.9,bump=.4,scale=80);M['net2']=mat('net2',(.92,.78,.52),.8)
act=st=='act'
def ani(n,clip,t,pos,yaw,s=1.35,keep=False,rx=0):
    b0=set(bpy.data.objects);a0=set(bpy.data.actions);bpy.ops.import_scene.gltf(filepath=f'/tmp/dev/mobs/tw_{n}.glb');N=set(bpy.data.objects)-b0;arm=[o for o in N if o.type=='ARMATURE'][0]
    for o in list(N):
        if o.name.startswith('Icosphere'):N.discard(o);bpy.data.objects.remove(o,do_unlink=True)
    for o in N:
        if o.type=='MESH' and not keep:
            w={i for i,m in enumerate(o.data.materials) if m and m.name.split('.')[0].startswith('w_')}
            if w:
                bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.material_index in w],context='FACES');bm.to_mesh(o.data);bm.free()
        if o.animation_data:
            for k in list(o.animation_data.nla_tracks):o.animation_data.nla_tracks.remove(k)
    A=[a for a in set(bpy.data.actions)-a0 if a.name.split('.')[0]==clip][0];arm.animation_data_create();arm.animation_data.action=A
    if A.slots:arm.animation_data.action_slot=A.slots[0]
    fr=A.frame_range;sc.frame_set(int(fr[0]+(fr[1]-fr[0])*t));Pm={b.name:b.matrix_basis.copy() for b in arm.pose.bones};arm.animation_data_clear()
    for b in arm.pose.bones:b.matrix_basis=Pm[b.name]
    T=Matrix.Translation(pos)@Matrix.Rotation(yaw,4,'Z')@Matrix.Rotation(rx,4,'X')@Matrix.Scale(s,4)
    for o in N:
        if not o.parent:o.matrix_world=T@o.matrix_world
class grp:   # 만든 것을 한꺼번에 옮기고 돌림
    def __enter__(s):s.b=set(bpy.data.objects);return s
    def __exit__(s,*a):s.n=[o for o in set(bpy.data.objects)-s.b if not o.parent];bpy.context.view_layer.update()
    def tf(s,T):
        for o in s.n:o.matrix_world=T@o.matrix_world
def mark(p,w,h,k,yaw=0,n=1):   # 깃발: 등급 표시(점, 마름모, 별)
    ICON0=globals()['ICON']
    def I(q):
        if k=='c':return ICON0('snow') if n==1 else [[(x*.55+dx,y*.55+dy) for x,y in P] for dx,dy in((-.26,-.18),(.26,-.18),(0,.26)) for P in ICON0('snow')]
        if k=='d':return [[(0,.48),(.30,0),(0,-.48),(-.30,0)]]
        S=lambda cx,cy,r:[(cx+(r if i%2==0 else r*.42)*sin(i*pi/5),cy+(r if i%2==0 else r*.42)*cos(i*pi/5)) for i in range(10)]
        P=[S(0,0,.46)] if k=='s' else [S(0,.28,.26),S(-.27,-.16,.26),S(.27,-.16,.26)]
        return [[(cx,cy) for cx,cy in(q[i],q[(i+1)%10],(sum(a for a,_ in q)/10,sum(b for _,b in q)/10))][::-1] for q in P for i in range(10)]
    globals()['ICON']=I;g=banner(p,w,h,'x',yaw);globals()['ICON']=ICON0;return g
def slab(X,Y,h=.16,m='stone2',edge=None,n=0):   # 돌판 받침: 이어 붙인 돌
    nx=max(2,round(X/.6));ny=max(2,round(Y/.6))
    for i in range(nx):
        for j in range(ny):
            if 0<i<nx-1 and 0<j<ny-1 and n:continue
            box((-X/2+X*(i+.5)/nx,-Y/2+Y*(j+.5)/ny,h/2+U(-.012,.012)),(X/nx-.02,Y/ny-.02,h),m,.03)
    if edge:
        for s in(-1,1):box((s*(X/2+.03),0,h*.62),(.07,Y+.10,h*.7),edge,.015);box((0,s*(Y/2+.03),h*.62),(X+.10,.07,h*.7),edge,.015)
def deck(X,Y,h=.12):
    n=round(X/.27)
    for i in range(n):box((-X/2+X*(i+.5)/n,U(-.03,.03),h/2),(X/n-.02,Y,h),'wood' if i%2 else 'wood2',.012)
    for s in(-1,1):
        box((0,s*Y*.36,h+.012),(X+.06,.12,.03),'dsteel',.006)
        for i in range(n):ball((-X/2+X*(i+.5)/n,s*Y*.36,h+.03),.022,'gold',seg=10)
def gear(c,r,m='brass',ax=(0,0,1),t=.09,k=14):
    q=V((0,0,1)).rotation_difference(V(ax));vs=[];
    P=[]
    for i in range(k*4):
        a=2*pi*i/(k*4);rr=r if i%4 in(0,1) else r*.84;P.append((rr*cos(a),rr*sin(a)))
    N=len(P);o=new('gear',[(*p,-t/2) for p in P]+[(*p,t/2) for p in P],[tuple(range(N))[::-1],tuple(range(N,2*N))]+[(i,(i+1)%N,N+(i+1)%N,N+i) for i in range(N)],m,.008,False);o.rotation_mode='QUATERNION';o.rotation_quaternion=q;o.location=c
    for s in(-1,1):e=q@V((0,0,s*(t/2+.012)));cyl(V(c)+e*.6,V(c)+e*1.2,r*.52,'dsteel',n=32);cyl(V(c)+e,V(c)+e*1.5,r*.16,'gold')
    return o
# ───────── 특수 1 흔들 통나무 추
def swing():
    blob((0,0,-.02),1.65,1.4,.09);pebble(8,1.3,1.5);deck(2.3,1.9)
    Z=2.55
    for s in(-1,1):
        for q in(-1,1):log((s*1.22,q*.86,0),(s*1.10,q*.05,Z+.10),.085,'wood',(1,1));cyl((s*1.22,q*.86,0),(s*1.205,q*.75,.24),.125,'dsteel',.11)
        log((s*1.17,-.5,1.02),(s*1.17,.5,1.02),.055,'wood2');band((s*1.10,0,Z-.02),(0,0,1),.155,.11,'gold')
    log((-1.42,0,Z),(1.42,0,Z),.12);
    for x in(-.62,.62):band((x,0,Z),(1,0,0),.135,.12,'gold')
    cap((.1,0,Z+.10),.5,.10,.06)
    with grp() as g:
        L=1.55
        for x in(-.62,.62):
            for d in(-.09,.09):tube([(x+d*.3,d,0),(x,d,-L)],.024,'rope',poly=True)
        log((-.95,0,-L),(.95,0,-L),.25,'wood');
        for x in(-.80,-.30,.30,.80):band((x,0,-L),(1,0,0),.268,.12,'dsteel' if abs(x)>.5 else 'gold',8)
        for x in(-.55,0,.55):
            for dz in((-.35,-1),(.3,-1)):v=V((0,dz[1],dz[0])).normalized();c=V((x,0,-L));cyl(c+v*.24,c+v*.30,.09,'gold');cyl(c+v*.28,c+v*.50,.075,'steel',.02,n=10)
    g.tf(Matrix.Translation((0,0,Z))@Matrix.Rotation(R(-44 if act else 16),4,'X'))
    crank((1.42,.0,1.55),(1,0,0),.20);log((-1.36,.95,0),(-1.36,.95,2.25),.045);mark((-1.36,.91,2.23),.46,.66,'c',0,3);
    if act:
        for k in range(3):
            pass
        for x in(-.7,0,.7):tube([(x,-L*sin(R(a))*1.1-.1,Z-L*cos(R(a))*1.02) for L in(1.75,) for a in(-6,8,20,32)],.012,'white')
        mob('mb_imp','hit',.45,(-.62,-2.15,.55),R(170),1.0,R(-26),R(10));mob('mb_imp','hit',.5,(.25,-2.45,.8),R(190),1.0,R(-35),R(-12));mob('mb_gnome','hit',.4,(.95,-2.05,.12),R(175),.9,R(-14))
        FX.append(('puff',(-.3,-1.7,.9),.8));FX.append(('puff',(.6,-1.75,.7),.7));return dict(t=(0,-.6,1.25),s=5.6)
    return dict(t=(0,0,1.28),s=4.6)
# ───────── 특수 2 온천 김 바닥
def steam():
    blob((0,0,-.02),1.6,1.45,.09);pebble(8,1.3,1.5);random.seed(7)
    N=18
    for i in range(N):
        a=2*pi*i/N;o=ball((1.12*cos(a),1.02*sin(a),.13),U(.17,.23),'stone2' if i%3 else 'stone',.8,14);o.rotation_euler=(0,0,U(0,3))
        if i%4==1:cap((1.12*cos(a),1.02*sin(a),.25),.13,.12,.05)
    grid(lambda u,v:V((1.05*v*cos(2*pi*u),.95*v*sin(2*pi*u),.16+.012*sin(v*22)*(1-v))),48,20,lambda u,v:0,0,['warm'])
    for i in range(16):a=U(0,6.28);r=U(.1,.85);ball((r*cos(a),r*sin(a)*.9,.17),U(.03,.075),'foam',.7,12)
    for i in range(4):   # 황동 김 구멍
        a=pi/4+i*pi/2;p=V((.98*cos(a),.90*sin(a),0));q=V((-cos(a),-sin(a),0));tube([p-q*.42+V((0,0,.05)),p-q*.40+V((0,0,.50)),p-q*.10+V((0,0,.60)),p+q*.10+V((0,0,.46))],.055,'brass');cyl(p+q*.08+V((0,0,.48)),p+q*.20+V((0,0,.36)),.06,'gold',.095);band(p-q*.40+V((0,0,.30)),(0,0,1),.072,.06,'dsteel')
    tube([(1.3*cos(pi/4+k*pi/12),1.2*sin(pi/4+k*pi/12)+.02,.07) for k in range(0,13)],.05,'brass')
    B=V((0,1.42,0))   # 뒤쪽 화로 보일러: 화염 방사기의 몸통
    for s in(-1,1):cyl(B+V((s*.26,0,0)),B+V((s*.24,0,.3)),.06,'dsteel')
    cyl(B+V((-.52,0,.62)),B+V((.52,0,.62)),.36,'dsteel');[band(B+V((x,0,.62)),(1,0,0),.375,.08,'gold',10) for x in(-.40,0,.40)];ball(B+V((.52,0,.62)),.35,'dsteel',1);cyl(B+V((-.52,0,.62)),B+V((-.57,0,.62)),.25,'gold');cyl(B+V((-.565,0,.62)),B+V((-.59,0,.62)),.19,'glass')
    cyl(B+V((.22,0,.92)),B+V((.22,0,1.75)),.10,'dsteel');cyl(B+V((.22,0,1.72)),B+V((.22,0,1.86)),.12,'gold',.17);tube([B+V((-.1,-.3,.75)),(-.1,1.05,.55),(0,.98,.2)],.05,'brass')
    log((1.18,1.2,0),(1.18,1.2,1.75),.045);mark((1.18,1.16,1.73),.46,.66,'c',0,3)
    if act:
        mob('mb_golem','hit',.4,(0,-.15,.14),R(175),.70,R(-4));mob('mb_imp','move',.4,(-1.0,-1.55,0),R(10),1.0)
        for k in range(9):shard((U(-.6,.6),-.4+U(-.3,.3),U(.3,1.4)),(U(-1,1),-1,U(-.5,.6)),.05,.16)
        for p,k in(((-.7,-.65,.8),1.0),((.7,-.65,.85),1.0),((-.7,.65,1.0),1.1),((.72,.65,1.1),1.1),((0,0,2.0),1.3),((-.5,-.1,1.6),1.0),((.5,.1,1.7),1.0)):FX.append(('steam',p,k))
        return dict(t=(0,.1,.95),s=5.0)
    for p,k in(((-.6,-.5,.55),.55),((.6,-.5,.55),.55),((0,.3,.6),.6)):FX.append(('steam',p,k))
    return dict(t=(0,.2,.75),s=4.5)
# ───────── 특수 3 하늘 그물 포
def skynet(n3=True):
    blob((0,0,-.02),1.5,1.35,.09);pebble(8,1.2,1.4);deck(1.9,1.7)
    for i in range(4):a=pi/4+i*pi/2;log((.78*cos(a),.78*sin(a),.10),(.24*cos(a),.24*sin(a),1.0),.085);cyl((.78*cos(a),.78*sin(a),.10),(.72*cos(a),.72*sin(a),.26),.12,'dsteel',.11)
    cyl((0,0,.92),(0,0,1.10),.34,'dsteel');ring((0,0,1.10),.36,.035,'gold')
    e=R(58);yw=R(-20);d=V((sin(yw)*-cos(e),-cos(yw)*cos(e),sin(e)));C=V((0,0,1.45))
    for s in(-1,1):q=V((cos(yw)*s*.36,-sin(yw)*s*-.36,0));plank(q+V((0,0,1.05)),q+V((0,0,1.55)),.24,.07,'dsteel',(0,1,0));ball(C+q,.12,'gold')
    cyl(C-d*.55,C+d*.70,.27,'dsteel',.33,32);[band(C+d*k,d,r,.09,'gold',10) for k,r in((-.48,.285),(-.05,.31),(.35,.33))];cyl(C+d*.66,C+d*.86,.34,'gold',.44,32);cyl(C+d*.855,C+d*.87,.38,'dark',n=32);ball(C-d*.55,.27,'dsteel')
    crank(C+V((.55,.05,0)),(1,0,0),.20)
    if not act:
        for i in range(7):a=i*2*pi/7;p=C+d*.9+d.orthogonal().normalized()*0+Quaternion(d,a)@d.orthogonal().normalized()*.24;ball(p,.095,'dsteel',seg=16);ball(p+d*.06,.04,'gold',seg=10)
        ball(C+d*.86,.25,'net2',.8,16)
        for i in range(6):a=i*pi/3;o=Quaternion(d,a)@d.orthogonal().normalized();tube([C+d*.88+o*.20,C+d*1.10,C+d*.88-o*.20],.018,'rope')
    for x,y in((-.75,.45),(-.92,.15)):   # 접어 둔 그물 뭉치
        ball((x,y,.30),.20,'net2',.75,16);[ring((x,y,.30),.205,.014,'rope',(cos(k),sin(k),.4)) for k in(0,1.2,2.4)]
    log((.95,.85,0),(.95,.85,1.95),.045);mark((.95,.81,1.93),.46,.66,'c',0,3)
    if act:
        P=C+d*2.35;q0=d.orthogonal().normalized();q1=d.cross(q0)
        f=lambda u,v:P+(q0*cos(2*pi*u)+q1*sin(2*pi*u))*(1.15*sin(v*1.45)*(1+.06*sin(u*18.8)))-d*(.95*(1-cos(v*1.45)))*-.0+d*(.55*cos(v*1.9))
        for i in range(14):tube([f(i/14,j/12) for j in range(13)],.013,'net2',res=2)
        for j in range(2,13,2):tube([f(i/48,j/12) for i in range(48)],.013,'net2',True,2)
        for i in range(7):ball(f(i/7,1),.085,'dsteel',seg=14)
        mob('mb_owl','hit',.4,P+V((0,.05,-1.15)),R(-10),.88);tube([C+d*.9,C+d*1.5+V((.05,0,-.12)),P-d*.35],.016,'rope')
        FX.append(('puff',tuple(C+d*1.0),.6));return dict(t=(-.1,-.55,1.95),s=5.6)
    return dict(t=(0,0,1.15),s=4.2)
def wal0():
    b0=set(bpy.data.objects);a0=set(bpy.data.actions);bpy.ops.import_scene.gltf(filepath='/tmp/dev/ab/tw_log.glb');N=set(bpy.data.objects)-b0;arm=[o for o in N if o.type=='ARMATURE'][0]
    for o in N:
        if o.name.startswith('Icosphere'):bpy.data.objects.remove(o,do_unlink=True)
    ad=arm.animation_data
    for k in list(ad.nla_tracks):ad.nla_tracks.remove(k)
    A=[a for a in set(bpy.data.actions)-a0 if a.name.split('.')[0]=='idle'][0];ad.action=A
    if A.slots:ad.action_slot=A.slots[0]
    sc.frame_set(5);bpy.context.view_layer.update()
# ───────── 특수 4 비버 땜장이 벽
def fixwall():
    wal0();random.seed(6)
    for x in(-.75,.0,.75):plank((x-.26,-.43,.62+.2*(x>0)),(x+.26,-.45,.92-.1*(x<0)),.24,.05,'wood2',(0,1,0));[ball((x+k*.2,-.48,.77+.1*k*(1 if x>=0 else 1)),.03,'gold',seg=10) for k in(-1,1)]
    box((.0,-.42,1.30),(.62,.05,.42),'dsteel',.02);[ball((x,-.455,z),.026,'gold',seg=10) for x in(-.25,.25) for z in(1.15,1.45)]
    # 뒤쪽 작업대와 지붕
    for x in(-1.05,1.05):log((x,1.25,0),(x,1.25,2.75),.07);log((x,.42,1.3),(x,.42,3.02),.07)
    for i in range(7):plank((-1.35,.20+i*.20,3.15-i*.055),(1.35,.20+i*.20,3.15-i*.055),.23,.05,'wood' if i%2 else 'wood2',(0,.2,1))
    cap((.0,.8,3.02),1.15,.55,.13);deck_z=.78
    for i in range(5):plank((-1.05,.45+i*.2,deck_z),(1.05,.45+i*.2,deck_z),.19,.06,'wood2',(0,0,1))
    for x in(-1.0,1.0):log((x,.5,0),(x,.5,deck_z),.06);log((x,1.2,0),(x,1.2,deck_z),.06)
    ani('beav','cheer' if act else 'idle',.35 if act else .2,(0,.78,deck_z+.03),0,1.12)
    tube([(.62,.02,1.90),(.62,.02,2.24)],.04,'wood2',poly=True);cyl((.44,.02,2.24),(.80,.02,2.24),.095,'dsteel');[ring((x,.02,2.24),.10,.022,'gold',(1,0,0)) for x in(.49,.75)]   # 벽 위에 세워 둔 큰 망치
    for k in range(4):plank((1.35+.09*k,-.2,.05),(1.32+.09*k,.55,1.25),.20,.05,'wood2' if k%2 else 'pale',(1,0,0))
    lantern((.95,.30,2.55));gear((-1.28,.42,1.75),.26,'brass',(1,0,0))
    log((-1.55,.6,0),(-1.55,.6,2.6),.045);mark((-1.55,.56,2.58),.46,.66,'c',0,3)
    if act:
        mob('mb_gnome','attack',.5,(-.55,-1.45,0),R(5),.95);mob('mb_imp','attack',.5,(.75,-1.35,0),R(-5),1.0)
        plank((.45,-.62,1.22),(1.15,-.60,1.52),.24,.05,'pale',(0,1,0));FX.append(('glow',(.8,-.55,1.38),.8));FX.append(('puff',(-.45,-.9,.8),.4));return dict(t=(0,-.1,1.45),s=5.7)
    return dict(t=(0,.2,1.55),s=5.2)
# ───────── 고대 1 화로 여닫이문
def firegate():
    blob((0,0,-.03),1.9,1.5,.09);slab(2.7,2.0,.18);pebble(8,1.6,1.8)
    for s in(-1,1):
        for z in range(5):box((s*1.12,0,.38+.42*z),(.56-.02*z,.86-.03*z,.40),'stone2' if (z+s)%2 else 'stone',.05,(0,0,U(-.03,.03)))
        band_=box((s*1.12,0,1.42),(.60,.90,.10),'gold',.02);cap((s*1.12,0,2.24),.30,.42,.10)
        # 기둥 위 화로
        cyl((s*1.12,0,2.26),(s*1.12,0,2.48),.20,'dsteel',.34);ring((s*1.12,0,2.49),.345,.035,'gold');[ball((s*1.12+.13*cos(k),.13*sin(k),2.50),.10,'amber' if k%2 else 'char',.8,12) for k in range(6)]
        FX.append(('ember',(s*1.12,0,2.74),.42))
        # 앞쪽 나팔: 화염 방사기의 입
        cyl((s*1.12,-.42,.98),(s*1.12,-.66,.98),.15,'dsteel');cyl((s*1.12,-.64,.98),(s*1.12,-.88,.98),.16,'gold',.26);cyl((s*1.12,-.875,.98),(s*1.12,-.89,.98),.22,'glass')
        a=R(72 if act else 0)
        with grp() as g:
            for k in range(3):log((-.0-s*(.14+.25*k),0,.0),(-s*(.14+.25*k),0,1.55-.10*abs(1-k)),.125,'wood',(1,1))
            for z in(.30,1.12):box((-s*.40,-.13,z),(.78,.05,.13),'dsteel',.015);[ball((-s*(.12+.18*k),-.165,z),.024,'gold',seg=10) for k in range(4)]
            for k in range(3):cyl((-s*(.14+.25*k),-.12,.72),(-s*(.14+.25*k),-.40,.72),.07,'steel',.008,n=10)
        g.tf(Matrix.Translation((s*.84,0,.20))@Matrix.Rotation(-s*a if act else 0,4,'Z'))
    log((-1.3,0,2.02),(1.3,0,2.02),.10) if 0 else None
    box((0,.05,2.05),(1.75,.34,.22),'dsteel',.03);gear((0,-.18,2.05),.36,'brass',(0,1,0),.10,16);gear((.52,-.16,2.05),.20,'gold',(0,1,0),.08,10);[ball((x,-.13,2.05),.03,'gold',seg=10) for x in(-.75,-.55,.78)]
    log((1.62,.45,0),(1.62,.45,2.35),.05);mark((1.62,.41,2.33),.50,.74,'d')
    if act:
        [FX.append(('fire',(s*(1.12-.62*t),-.95-1.35*t,.98-.42*t),.32+.62*t)) for t in(.05,.25,.5,.75,1) for s in(-1,1)]
        mob('mb_imp','hit',.45,(-.75,-2.7,.12),R(170),1.0,R(-20));mob('mb_gnome','hit',.4,(.25,-2.9,0),R(185),.95,R(-10));mob('mb_imp','hit',.5,(1.1,-2.55,.18),R(160),1.0,R(-22));return dict(t=(0,-.75,1.15),s=6.2)
    return dict(t=(0,0,1.35),s=5.0)
# ───────── 고대 2 수달 얼음 회전판
def turn():
    blob((0,.1,-.03),1.95,1.8,.09);slab(2.6,2.6,.16,n=1);pebble(8,1.6,1.85)
    ring((0,0,.20),1.16,.06,'gold',n=64);cyl((0,0,.10),(0,0,.24),1.12,'ice',n=64)
    k=R(35 if act else 8)
    for i in range(5):   # 얼음 위 소용돌이 결
        a0=k+i*2*pi/5;tube([(r*cos(a0+r*1.5),r*sin(a0+r*1.5),.245) for r in(.18,.4,.62,.84,1.02)],.018,'white')
    cyl((0,0,.24),(0,0,.34),.20,'dsteel');ball((0,0,.36),.13,'gold',.7)
    for i in range(6):a=k+i*pi/3;c=V((1.02*cos(a),1.02*sin(a),.24));shard(c,(.35*cos(a),.35*sin(a),1),.06,.36)
    for i in range(20):a=i*pi/10;box((1.24*cos(a),1.24*sin(a),.20),(.09,.12,.12),'brass',.01,(0,0,a))
    gear((1.02,1.30,.26),.40,'brass',(0,0,1),.10,14);cyl((1.02,1.30,.2),(1.02,1.30,1.05),.06,'dsteel')
    # 네 기둥 사이 밧줄: 그물 덫의 휜 기둥
    for x,y in((-1.22,-1.22),(1.22,-1.22),(-1.22,1.22)):
        cyl((x,y,0),(x,y,.30),.17,'stone',.13);tube([(x,y,.2),(x*1.08,y*1.08,.8),(x*1.03,y*1.03,1.35),(x*.86,y*.86,1.62)],.06,'wood2');band((x*1.07,y*1.07,.8),(0,0,1),.08,.09,'gold');lantern((x*.86,y*.86,1.40))
    for s in(-1,1):cyl((1.02+s*.0,1.30,1.05),(1.02,1.30,1.10),.09,'gold')
    ring((1.02,1.30,1.10),.34,.03,'gold');[cyl((1.02,1.30,1.10),(1.02+.34*cos(a),1.30+.34*sin(a),1.10),.02,'dsteel') for a in(0,2.1,4.2)]
    ani('ott','idle' if not act else 'cheer',.3,(.62,1.78,.0),R(-20),1.18)
    log((-1.55,.7,0),(-1.55,.7,2.15),.05);mark((-1.55,.66,2.13),.50,.74,'d')
    if act:
        mob('mb_imp','hit',.4,(-.45,-.35,.25),R(60),1.0,R(8));mob('mb_hare','hit',.5,(.50,.05,.25),R(200),1.0,R(6));mob('mb_imp','move',.4,(-.25,-1.95,0),R(188),1.0)
        for r,a in((1.0,2.6),(1.25,3.4),(.75,.3),(1.2,5.6)):tube([(r*cos(a+j*.2),r*sin(a+j*.2),.42+.05*r) for j in range(6)],.014,'white')
        FX.append(('puff',(-.8,-.9,.4),.6));FX.append(('puff',(.9,-.6,.4),.5));return dict(t=(0,0,.95),s=5.7)
    return dict(t=(0,.15,1.0),s=5.2)
# ───────── 고대 3 다람쥐 눈구름 대공포
def flak():
    blob((0,0,-.03),1.75,1.65,.09);slab(2.4,2.4,.18);pebble(8,1.5,1.7)
    cyl((0,0,.16),(0,0,.34),.98,'dsteel',.92,48);ring((0,0,.34),.94,.04,'gold',n=64)
    for i in range(12):a=i*pi/6;ball((.99*cos(a),.99*sin(a),.25),.035,'gold',seg=10)
    e=R(52);yw=R(24)
    with grp() as g:
        for s in(-1,1):plank((s*.42,.0,.34),(s*.42,.0,1.42),.44,.10,'dsteel',(1,0,0),.03);cyl((s*.36,0,1.32),(s*.52,0,1.32),.17,'gold')
        d=V((0,-cos(e),sin(e)));u=V((0,sin(e),cos(e)));C=V((0,0,1.32))
        cyl(C-d*.55,C+d*.35,.26,'dsteel',n=32)
        for s in(-1,1):
            o=C+V((s*.15,0,0));cyl(o+d*.2,o+d*1.45,.115,'dsteel');[band(o+d*k,d,.128,.08,'gold') for k in(.42,.80,1.15)];cyl(o+d*1.40,o+d*1.60,.13,'gold',.19);cyl(o+d*1.595,o+d*1.61,.15,'dark')
        gear(C+V((.62,0,0)),.30,'brass',(1,0,0),.08,14);cyl(C-d*.58,C-d*.42,.29,'gold')
        for i in range(5):a=-.6+i*.3;ball(C-d*.30+u*.38+V((a*.5,0,0)),.085,'snow',seg=14)
        box(C-d*.30+u*.30,(.62,.34,.10),'wood2',.02,(pi/2-e,0,0));rc=C+u*.42+d*.42;ring(rc,.17,.018,'gold',d,40);cyl(C+u*.2+d*.42,rc-u*.17,.02,'dsteel')
        plank((-.32,.62,.62),(.32,.62,.62),.40,.07,'wood2',(0,0,1));cyl((0,.55,.34),(0,.62,.60),.07,'dsteel')   # 앉는 자리
        ani('squ','idle',.3,(0,.72,.42),0,1.02)
    g.tf(Matrix.Rotation(yw,4,'Z'));Rz=Matrix.Rotation(yw,3,'Z')
    for x,y in((-.98,.75),(-1.12,.42),(-.85,1.0)):cyl((x,y,.16),(x,y,.50),.13,'wood2');band((x,y,.32),(0,0,1),.14,.06,'gold');ball((x,y,.52),.11,'snow',seg=14)
    log((1.35,.85,0),(1.35,.85,2.45),.05);mark((1.35,.81,2.43),.50,.74,'d')
    if act:
        D=Rz@d;C2=Rz@C
        for s in(-1,1):FX.append(('puff',tuple(C2+D*1.75+V((s*.15,0,0))),.5))
        Q_=C2+D*3.35+V((0,0,.0));random.seed(3)
        for k in range(24):v=V((U(-1.25,1.25),U(-.7,.7),U(-.28,.42)));ball(Q_+v,U(.22,.42)*(1.15-abs(v.x)*.45),'snow',.75,18)
        for k in range(22):p=Q_+V((U(-1.2,1.2),U(-.6,.6),-U(.5,1.5)));ball(p,U(.02,.045),'snow',seg=8)
        FX.append(('puff',tuple(Q_),1.6));mob('mb_owl','hit',.4,Q_+V((-.65,-.7,-1.5)),R(20),.85);mob('mb_owl','move',.3,Q_+V((.95,-.55,-1.25)),R(35),.85,R(12));return dict(t=(.35,-.9,2.25),s=6.8)
    return dict(t=(0,0,1.35),s=5.0)
# ───────── 전설 1 바다코끼리 빙하 수문 (길 두 칸)
def sluice():
    blob((0,0,-.03),2.2,3.0,.09);slab(2.8,5.0,.20,'stone2','gold',1);pebble(10,2.1,2.6);random.seed(5)
    box((0,-.6,.12),(2.0,3.3,.06),'ice',.01)
    for s in(-1,1):   # 물길 옆 둑
        for j in range(6):box((s*1.18,-2.15+j*.58,.38),(.34,.55,.36),'stone2' if j%2 else 'stone',.05)
        log((s*1.18,-2.4,.62),(s*1.18,1.0,.62),.085)
        for y in(-2.1,-.8,.5):band((s*1.18,y,.62),(0,1,0),.10,.09,'gold')
        for z in range(6):box((s*1.22,1.25,.40+.46*z),(.62,.78,.44),'stone2' if (z+s)%2 else 'stone',.05,(0,0,U(-.02,.02)))
        box((s*1.22,1.25,1.70),(.67,.83,.12),'gold',.02);box((s*1.22,1.25,2.92),(.72,.88,.14),'gold',.02)
        cyl((s*1.22,1.25,2.98),(s*1.22,1.25,3.5),.30,'wood2',.04,4);cap((s*1.22,1.25,3.05),.42,.45,.16);lantern((s*1.22,.72,2.35))
        gear((s*.98,.80,2.62),.34,'brass',(0,1,0),.10,14)
    log((-1.5,1.25,2.62),(1.5,1.25,2.62),.13);[band((x,1.25,2.62),(1,0,0),.15,.12,'gold') for x in(-.55,.55)]
    zg=1.55 if act else .28   # 들리는 문
    for k in range(5):log((-.90,1.12,zg+.16+.27*k),(.90,1.12,zg+.16+.27*k),.135,'wood')
    for x in(-.6,0,.6):box((x,.97,zg+.70),(.12,.05,1.38),'dsteel',.012);[ball((x,.935,zg+.16+.27*k),.026,'gold',seg=10) for k in range(5)]
    for x in(-.55,.55):tube([(x,1.12,zg+1.4),(x,1.12,2.6)],.03,'dsteel',poly=True)
    # 뒤쪽 얼음 저수조
    box((0,2.0,.85),(2.2,.95,1.5),'ice',.10);[cluster((x,2.0,1.55),4,.75,.11) for x in(-.75,-.25,.3,.8)]
    # 물레
    c=V((-1.72,.35,1.05));ring(c,.62,.05,'wood2',(1,0,0));ring(c+V((-.24,0,0)),.62,.05,'wood2',(1,0,0));[plank(c+V((-.12,.60*cos(a),.60*sin(a))),c+V((-.12,.80*cos(a),.80*sin(a))),.30,.04,'wood',(1,0,0)) or cyl(c+V((-.12,0,0)),c+V((-.12,.62*cos(a),.62*sin(a))),.03,'dsteel') for a in[k*pi/4 for k in range(8)]];cyl(c+V((-.3,0,0)),c+V((.4,0,0)),.09,'gold')
    ani('wal','cheer' if act else 'idle',.3,(1.95,.10,.0),R(-15),1.25)
    crank((1.52,.55,1.35),(0,-1,0),.34)
    log((-1.75,1.9,0),(-1.75,1.9,3.5),.055);mark((-1.75,1.86,3.48),.62,.92,'s')
    if act:
        def w(u,v):   # 밀려가는 녹은 물
            x=(u-.5)*2.1*(1+.22*v);y=.9-4.7*v;h=.26+.75*max(0,sin((v-.55)*pi/.45)) if v>.55 else .26+.05*sin(v*30+u*7);return V((x,y,h+.05*sin(u*14+v*9)))
        grid(w,40,50,lambda u,v:0,0,['warm'])
        for k in range(46):u=U(0,1);v=U(.70,.93);p=w(u,v);ball(p+V((0,-.12,.05)),U(.05,.13),'foam',.8,12)
        mob('mb_imp','hit',.4,(-.75,-3.95,.45),R(160),1.0,R(-35),R(20));mob('mb_gnome','hit',.5,(.25,-4.1,.35),R(190),.95,R(-30),R(-15));mob('mb_hare','hit',.4,(1.05,-3.75,.55),R(120),1.0,R(-20),R(-25));FX.append(('puff',(0,-3.4,.8),1.5));FX.append(('puff',(-.9,-3.2,.6),.9));FX.append(('puff',(.9,-3.2,.6),.9));return dict(t=(0,-.9,1.35),s=8.6)
    return dict(t=(0,0,1.55),s=7.4)
# ───────── 전설 2 눈사람 공방 (길 두 칸)
def snowman(p,s=1,yaw=0,tilt=0,k=0):
    with grp() as g:
        sb=lambda c,r:ball(c,r,'snow',.92,28)
        sb((0,0,.40),.44);sb((0,0,.98),.32);sb((0,0,1.42),.24)
        tube([(.27*cos(a),.27*sin(a),1.20+.02*sin(3*a)) for a in[j*pi/8 for j in range(16)]],.065,'scarf',True);tube([(.12,-.27,1.18),(.20,-.36,.98),(.18,-.36,.78)],.06,'scarf')
        cyl((0,-.22,1.42),(0,-.46,1.39),.045,'orange',.006,n=10);[ball((x,-.215,1.50),.030,'dark',seg=10) for x in(-.08,.08)];[ball((0,-.31-.02*j,1.05-.16*j),.03,'char',seg=10) for j in range(2)]
        for x in(-1,1):tube([(x*.28,0,1.05),(x*.55,-.12,1.12),(x*.72,-.26,1.28)],.028,'wood')
        if k==0:cyl((0,0,1.58),(0,0,1.62),.26,'dsteel');cyl((0,0,1.61),(0,0,1.86),.19,'dsteel',.17);ring((0,0,1.65),.19,.025,'gold')
        else:cyl((0,0,1.55),(0,0,1.80),.24,'wood2',.21);ring((0,0,1.60),.245,.022,'gold')
    g.tf(Matrix.Translation(p)@Matrix.Rotation(yaw,4,'Z')@Matrix.Rotation(tilt,4,'X')@Matrix.Scale(s,4))
def maker():
    blob((0,0,-.03),2.2,3.0,.09);slab(2.8,5.0,.20,'stone2','gold',1);pebble(10,2.1,2.6);random.seed(5)
    # 안쪽 길은 비워 두고 문이 뚫린 공방
    for s in(-1,1):
        for y in(.2,2.15):log((s*1.18,y,.15),(s*1.18,y,2.35),.12);cyl((s*1.18,y,.15),(s*1.18,y,.36),.17,'dsteel',.15);band((s*1.18,y,1.95),(0,0,1),.135,.12,'gold')
        for k in range(6):log((s*1.18,.2,.38+.24*k),(s*1.18,2.15,.38+.24*k),.115,'wood')
        log((s*1.18,.0,2.35),(s*1.18,2.4,2.35),.10)
    # 지붕
    for s in(-1,1):
        for i in range(8):
            a=V((s*(1.55-.205*i),0,2.38+.175*i));plank(a+V((0,-.12,0)),a+V((0,2.55,0)),.26,.06,'wood' if i%2 else 'wood2',(s*.6,0,.8))
        cap((s*.75,1.2,3.02),.55,1.0,.14,(0,s*R(38),0));tube([(s*1.62,-.14,2.35),(0,-.14,3.86)],.05,'gold',poly=True)
    log((0,-.2,3.84),(0,2.65,3.84),.09);ball((0,-.24,3.86),.12,'gold');gear((0,-.10,2.98),.42,'brass',(0,1,0),.10,16)
    # 눈덩이 비탈: 굴림대
    for x in(-.42,-.14,.14,.42):plank((x-1.72,2.1,2.5),(x-1.72,-1.4,.42),.26,.06,'wood2' if x in(-.42,.14) else 'wood',(0,.5,1))
    for s in(-.62,.62):log((s-1.72,2.15,2.62),(s-1.72,-1.45,.54),.075);[log((s*1.05-1.72,y,0),(s-1.72,y,2.5-(2.1-y)*.594),.07,'wood',(1,0)) for y in(1.9,.4,-.9)]
    ball((-1.72,1.45,2.50),.40,'snow');ball((-1.72,.35,1.80),.34,'snow');ball((-1.72,-1.75,.36),.36,'snow')
    for z,r in((.32,.32),(.30,.26)):pass
    cyl((.72,1.9,3.0),(.72,1.9,4.05),.17,'stone',.15);cyl((.72,1.9,4.02),(.72,1.9,4.16),.21,'gold');FX.append(('steam',(.72,1.9,4.55),.6))
    ani('alp','cheer' if act else 'idle',.3,(1.95,-.55,0),R(-12),1.3)
    # 목도리 바구니와 모자
    cyl((1.35,-1.75,.0),(1.35,-1.75,.42),.26,'wood2',.32);[tube([(1.35+.2*cos(a),-1.75+.2*sin(a),.44),(1.35+.05*cos(a),-1.75+.05*sin(a),.54),(1.35-.2*cos(a),-1.75-.2*sin(a),.44)],.07,'scarf') for a in(0,1,2)]
    lantern((-.85,-.05,2.12));lantern((.85,-.05,2.12))
    log((1.72,2.3,0),(1.72,2.3,3.6),.055);mark((1.72,2.26,3.58),.62,.92,'s')
    snowman((0,.75,.2),1.0,0)
    if act:
        snowman((-.45,-2.0,.05),1.0,R(8),R(6),1);snowman((.50,-3.05,.05),1.05,R(-5),R(10));mob('mb_imp','attack',.5,(.15,-4.15,0),R(10),1.0);mob('mb_gnome','attack',.5,(1.05,-4.2,0),R(-8),.95);mob('mb_imp','hit',.4,(-.75,-3.3,.12),R(170),1.0,R(-18));FX.append(('puff',(.4,-3.6,.6),.6));return dict(t=(0,-.8,1.5),s=8.8)
    return dict(t=(0,.1,1.75),s=7.4)
# ───────── 신화 태엽 심장 대관문 (길 두 칸 위의 아치)
def heart():
    blob((0,0,-.03),2.7,3.0,.09);random.seed(5)
    for s in(-1,1):   # 길 양옆 강철 발판
        box((s*1.55,0,.15),(.95,5.0,.30),'armor',.05);box((s*1.09,0,.24),(.05,4.7,.05),'seam',.01);box((s*1.55,0,.33),(.80,4.8,.06),'gold',.015)
        for y in(-1.55,1.55):
            box((s*1.62,y,1.15),(.74,.86,1.55),'armor',.10,(0,0,0));box((s*1.62,y,1.98),(.84,.96,.16),'gold',.03);box((s*1.58,y,2.75),(.62,.72,1.40),'armor',.10,(0,-s*R(6),0));box((s*1.62,y-.44,1.15),(.34,.04,1.1),'seam',.01) if y<0 else None
            for z in(.62,1.72):[ball((s*1.62+dx,y-.45,z),.04,'gold',seg=10) for dx in(-.28,.28)]
            box((s*1.45,y,3.45),(.80,.90,.18),'gold',.03,(0,-s*R(14),0));lantern((s*1.62,y-.60 if y<0 else y+.6,2.45))
            tube([(s*1.95,y,.4),(s*2.2,y,1.4),(s*2.05,y,2.6),(s*1.6,y,3.3)],.07,'brass')
        for y in(-1.0,1.0):gear((s*2.02,y*.5,1.0),.44,'brass',(1,0,0),.12,16)
        gear((s*2.02,0,1.75),.36,'gold',(1,0,0),.10,14)
    # 아치
    for y in(-1.55,1.55):
        n=9
        for i in range(n):
            a=pi*(i+.5)/n;c=V((1.34*cos(a),y,3.38+1.0*sin(a)));box(c,(.52,.78,.46),'armor',.06,(0,-(a-pi/2),0));
            if i%2==0:box(c+V((.25*cos(a),0,.25*sin(a))),(.42,.84,.09),'gold',.02,(0,-(a-pi/2),0))
        tube([(1.08*cos(pi*i/24),y-.40 if y<0 else y+.40,3.38+.76*sin(pi*i/24)) for i in range(25)],.028,'seam',poly=True)
        cap((0,y,4.62),.62,.42,.14)
    for x in(-.9,0,.9):log((x,-1.3,4.40-.35*abs(x)),(x,1.3,4.40-.35*abs(x)),.10,'dsteel')
    # 태엽 심장
    H=V((0,-1.72,3.52));gear(H,.80,'brass',(0,1,0),.16,22);gear(H+V((0,-.12,0)),.55,'gold',(0,1,0),.10,16);cyl(H+V((0,-.16,0)),H+V((0,-.30,0)),.34,'armor',n=40);cyl(H+V((0,-.29,0)),H+V((0,-.33,0)),.25,'seam',n=40);ring(H+V((0,-.32,0)),.30,.04,'gold',(0,1,0))
    tube([H+V((-.13,-.36,.0)),H+V((0,-.36,.20)),H+V((.13,-.36,0)),H+V((0,-.36,-.16))],.02,'armor',True)
    FX.append(('glow',tuple(H+V((0,-.35,0))),1.5 if act else .9))
    # 등 뒤의 큰 태엽 손잡이
    K=V((0,1.98,3.7));cyl(K,K+V((0,.55,0)),.10,'dsteel');[ring(K+V((s*.34,.62,0)),.30,.075,'gold',(0,1,0)) for s in(-1,1)]
    box((0,0,.03),(1.9,4.7,.05),'dsteel',.01);[gear((x,y,.065),.42,'brass',(0,0,1),.03,16) for x,y in((-.45,-1.5),(.45,-.75),(-.45,0),(.45,.75),(-.45,1.5))]
    for s in(-1,1):log((s*2.35,1.9,0),(s*2.35,1.9,4.1),.06,'dsteel') if 0 else None;log((s*2.3,-2.2,0),(s*2.3,-2.2,3.7),.055);mark((s*2.3,-2.24,3.68),.66,1.05,'m')
    if act:
        for x,y,f in((-2.6,-4.0,'a'),(2.6,-4.0,'b')):
            tube([(x*.55,-2.4,.05),(x*.75,-3.1,.05),(x*.9,-3.6,.05)],.05,'seam');gear((x*.62,-2.75,.05),.26,'brass',(0,0,1),.06,12)
        with grp() as g:
            cs=[(-.7,-.6),(.7,-.6),(.7,.6),(-.7,.6)];[log((*cs[i],.10),(*cs[(i+1)%4],.10),.07) for i in range(4)];box((0,0,.08),(1.35,1.15,.05),'ice',.01);[cluster((x,y,.1),4,.50,.08) for x in(-.4,0,.4) for y in(-.3,.25)]
        g.tf(Matrix.Translation((-2.5,-4.2,0)))
        with grp() as g:
            for s in(-1,1):log((s*.75,-.4,0),(s*.7,0,1.7),.06);log((s*.75,.4,0),(s*.7,0,1.7),.06)
            log((-.9,0,1.65),(.9,0,1.65),.08);[tube([(x,0,1.65),(x,-.72,.85)],.02,'rope',poly=True) for x in(-.4,.4)];log((-.6,-.72,.82),(.6,-.72,.82),.16);[band((x,-.72,.82),(1,0,0),.175,.09,'gold') for x in(-.4,.4)]
        g.tf(Matrix.Translation((2.55,-4.1,0)))
        for p in((-2.5,-4.2,.6),(2.5,-4.3,.9)):FX.append(('glow',p,1.3))
        mob('mb_imp','hit',.4,(-2.4,-4.4,.25),R(150),.95,R(-18));mob('mb_imp','hit',.5,(2.5,-5.4,.45),R(190),.95,R(-28));mob('mb_gnome','move',.4,(.1,-3.9,0),R(5),.95);mob('mb_golem','move',.3,(-.35,-5.6,0),R(5),.75);return dict(t=(0,-1.3,1.75),s=10.6)
    return dict(t=(0,0,2.25),s=8.6)
cam=dict(swing=swing,steam=steam,skynet=skynet,fixwall=fixwall,firegate=firegate,turn=turn,flak=flak,sluice=sluice,maker=maker,heart=heart)[which]()
exec(_b)
