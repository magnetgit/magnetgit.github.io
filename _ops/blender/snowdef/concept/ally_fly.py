import bpy,bmesh,sys,math,random
from mathutils import Vector as V,Matrix,Quaternion,Euler
from math import sin,cos,pi,radians as R
which=sys.argv[1];Q=int(sys.argv[2]);W=int(sys.argv[3]);H=int(sys.argv[4])
random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
def mat(n,c,r=.6,m=0,e=0,bump=0,scale=40,var=.12):
    M=bpy.data.materials.new(n);M.use_nodes=True;t=M.node_tree;b=t.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value=r;b.inputs['Metallic'].default_value=m
    lin=[((x+.055)/1.055)**2.4 if x>.04 else x/12.92 for x in c]
    if e:b.inputs['Emission Color'].default_value=(*lin,1);b.inputs['Emission Strength'].default_value=e
    tc=t.nodes.new('ShaderNodeTexCoord');n1=t.nodes.new('ShaderNodeTexNoise');n1.inputs['Scale'].default_value=5;n1.inputs['Detail'].default_value=5
    t.links.new(tc.outputs['Object'],n1.inputs['Vector'])
    mx=t.nodes.new('ShaderNodeMix');mx.data_type='RGBA'
    mx.inputs[6].default_value=(*[x*(1-var*1.6) for x in lin],1);mx.inputs[7].default_value=(*[min(1,x*(1+var*1.6)) for x in lin],1)
    t.links.new(n1.outputs[0],mx.inputs[0]);t.links.new(mx.outputs[2],b.inputs['Base Color'])
    if bump:
        n2=t.nodes.new('ShaderNodeTexNoise');n2.inputs['Scale'].default_value=scale;t.links.new(tc.outputs['Object'],n2.inputs['Vector'])
        bp=t.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=bump;bp.inputs['Distance'].default_value=.01;t.links.new(n2.outputs[0],bp.inputs['Height']);t.links.new(bp.outputs[0],b.inputs['Normal'])
    return M
M=dict(char=mat('char',(.23,.245,.28),.8,bump=.3,scale=90),orange=mat('orange',(.93,.45,.13),.75,bump=.3,scale=90),yellow=mat('yellow',(.95,.7,.16),.75,bump=.3,scale=90),
 coral=mat('coral',(.80,.23,.18),.75,bump=.3,scale=90),cream=mat('cream',(.93,.89,.80),.85,bump=.3,scale=90),wood=mat('wood',(.42,.26,.16),.5,var=.3,bump=.2,scale=25),wood2=mat('wood2',(.55,.36,.22),.55,var=.3,bump=.2,scale=25),
 leather=mat('leather',(.40,.24,.15),.5,bump=.3),steel=mat('steel',(.62,.66,.72),.32,.9),dsteel=mat('dsteel',(.33,.36,.41),.38,.85),brass=mat('brass',(.80,.56,.22),.3,.95),
 rope=mat('rope',(.78,.64,.42),.85,bump=.6,scale=120),snow=mat('snow',(.93,.96,1),.7,bump=.5,scale=30,var=.03),amber=mat('amber',(1,.68,.28),.4,e=5),flame=mat('flame',(1,.6,.2),.5,e=7),glass=mat('gl',(1,.75,.4),.2,e=2.5))
def fin(o,m,bev=0,smooth=True,seg=2):
    if m:o.data.materials.append(M[m])
    if smooth:
        for p in o.data.polygons:p.use_smooth=True
    if bev:
        b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=seg;b.limit_method='ANGLE';b.angle_limit=R(35);b.harden_normals=False
        w=o.modifiers.new('w','WEIGHTED_NORMAL')
    return o
def new(name,vs,fs,m,bev=0,smooth=True):
    me=bpy.data.meshes.new(name);me.from_pydata([tuple(v) for v in vs],[],fs);me.update();o=bpy.data.objects.new(name,me);sc.collection.objects.link(o);return fin(o,m,bev,smooth)
def box(c,s,m,bev=.012,rot=(0,0,0)):
    x,y,z=[k/2 for k in s];vs=[(a*x,b*y,d*z) for a in(-1,1) for b in(-1,1) for d in(-1,1)]
    o=new('box',vs,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],m,bev);o.location=c;o.rotation_euler=rot;return o
def cyl(a,b,r,m,r2=None,n=24,bev=.006):
    a,b=V(a),V(b);d=b-a;L=d.length;r2=r if r2 is None else r2;vs=[];fs=[]
    for z,q in((0,r),(L,r2)):vs+=[(q*cos(2*pi*i/n),q*sin(2*pi*i/n),z) for i in range(n)]
    fs=[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]+[tuple(range(n))[::-1],tuple(range(n,2*n))]
    o=new('cyl',vs,fs,m,bev);o.rotation_mode='QUATERNION';o.rotation_quaternion=V((0,0,1)).rotation_difference(d);o.location=a;return o
def tube(pts,r,m,cyc=False,res=3,poly=False):
    c=bpy.data.curves.new('t','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=res;c.resolution_u=8;c.use_fill_caps=True
    s=c.splines.new('POLY' if poly else 'NURBS')
    s.points.add(len(pts)-1)
    for p,q in zip(s.points,pts):p.co=(*q,1)
    s.use_cyclic_u=cyc
    if not poly:s.order_u=4;s.use_endpoint_u=True
    o=bpy.data.objects.new('t',c);sc.collection.objects.link(o);c.materials.append(M[m]);return o
def ring(c,rad,r,m,ax=(0,0,1),n=48):
    q=V((0,0,1)).rotation_difference(V(ax));return tube([V(c)+q@V((rad*cos(2*pi*i/n),rad*sin(2*pi*i/n),0)) for i in range(n)],r,m,True,4,True)
def ball(c,r,m,sq=1,seg=32):
    bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=seg,v_segments=seg//2,radius=r);me=bpy.data.meshes.new('s');bm.to_mesh(me);bm.free();o=bpy.data.objects.new('s',me);sc.collection.objects.link(o);o.location=c;o.scale=(1,1,sq);return fin(o,m)
def grid(f,nu,nv,mf,thick=.012,names=()):
    vs=[f(i/nu,j/nv) for j in range(nv+1) for i in range(nu+1)];fs=[];mi=[]
    for j in range(nv):
        for i in range(nu):fs.append((j*(nu+1)+i,j*(nu+1)+i+1,(j+1)*(nu+1)+i+1,(j+1)*(nu+1)+i));mi.append(mf((i+.5)/nu,(j+.5)/nv))
    o=new('g',vs,fs,None)
    for n in names:o.data.materials.append(M[n])
    for p,k in zip(o.data.polygons,mi):p.material_index=k
    if thick:s=o.modifiers.new('s','SOLIDIFY');s.thickness=thick;s.offset=0
    return o
def bomb(c,r=.13,ax=(0,0,1)):
    ball(c,r,'snow');q=V(ax).normalized();ring(c,r*1.01,.014,'dsteel',ax);p=q.orthogonal();ring(c,r*1.01,.014,'dsteel',p)
    cyl(V(c)+q*r*.92,V(c)+q*r*1.2,.035,'brass')
def char(n,clip,fr,hide=()):
    bpy.ops.import_scene.gltf(filepath=f'/mnt/project-files/{n}.glb')
    arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
    for o in list(bpy.data.objects):
        if o.name.startswith('Icosphere') or o.name in hide:bpy.data.objects.remove(o,do_unlink=True)
    a=bpy.data.actions[clip];arm.animation_data_create();
    for t in list(arm.animation_data.nla_tracks):arm.animation_data.nla_tracks.remove(t)
    arm.animation_data.action=a
    if a.slots:arm.animation_data.action_slot=a.slots[0]
    for o in bpy.data.objects:
        if o.type=='MESH' and o.data.shape_keys and o.data.shape_keys.animation_data:
            ad=o.data.shape_keys.animation_data
            for t in list(ad.nla_tracks):ad.nla_tracks.remove(t)
    sc.frame_set(fr)
    P={b.name:b.matrix_basis.copy() for b in arm.pose.bones}
    arm.animation_data_clear()
    for b in arm.pose.bones:b.matrix_basis=P[b.name]
    bpy.context.view_layer.update();return arm
def turn(arm,b,ax,deg,piv=None):   # world axis, about the bone head
    bpy.context.view_layer.update();p=arm.pose.bones[b];mw=arm.matrix_world;w=mw@p.matrix;h=V(piv) if piv else w.to_translation()
    p.matrix=mw.inverted()@(Matrix.Translation(h)@Matrix.Rotation(R(deg),4,V(ax))@Matrix.Translation(-h)@w);bpy.context.view_layer.update()
def bw(arm,b):bpy.context.view_layer.update();return (arm.matrix_world@arm.pose.bones[b].matrix).to_translation()
def place(arm,M4):arm.matrix_world=M4@arm.matrix_world;bpy.context.view_layer.update()
def flag(pts,w,m,wav=.05,ax=(0,0,1)):
    n=len(pts)-1;a=V(ax)
    def f(u,v):
        k=v*n;i=min(int(k),n-1);p=V(pts[i]).lerp(V(pts[i+1]),k-i);return p+a*(u-.5)*w*(1-.35*v)+V((sin(v*9+u)*wav*v,0,cos(v*7)*wav*v*.6))
    return grid(f,4,30,lambda u,v:0,.006,[m])
# ---------------------------------------------------------------
def glider():
    arm=char('tw_peng_v6','fire',0)
    place(arm,Matrix.Translation((0,.42,-.16))@Matrix.Rotation(R(66),4,'X')@Matrix.Translation((0,0,-.62)))
    pv=(bw(arm,'uarm.L')+bw(arm,'uarm.R'))/2
    for q in 'LR':turn(arm,'uarm.'+q,(1,0,0),-36,pv)
    turn(arm,'neck',(1,0,0),-22);turn(arm,'head',(1,0,0),-24)
    for q in 'LR':turn(arm,'foot.'+q,(1,0,0),50)
    turn(arm,'thigh.L',(1,0,0),6);turn(arm,'shin.R',(1,0,0),14)
    S,z0=1.42,.50
    nose=V((0,-.80,z0+.10));tail=V((0,.92,z0));
    def half(s):
        tip=V((s*S,.52,z0+.16));te=lambda u:tail.lerp(tip+V((0,.16,0)),u)+V((0,-.20*sin(pi*u),0))
        def f(u,v):
            a=nose.lerp(tip,u);b=te(u);p=a.lerp(b,v);lob=abs(sin(u*pi*3))**.8
            p.z+=.17*sin(pi*min(1,v*1.02))**.9*(1-.5*u)*(.75+.25*lob)+.02*lob*v;return p
        def mf(u,v):
            if v<.10:return 2
            if .34<u<.62:return 1
            if u>.9:return 1
            return 0
        g=grid(f,72,28,mf,.014,['char','orange','dsteel' if 0 else 'cream'])
        tube([nose.lerp(tip,i/8)+V((0,-.005,.0)) for i in range(9)],.028,'dsteel');
        tube([f(1,i/6)+V((0,0,0)) for i in range(7)],.014,'brass')
        for u in(.167,.333,.5,.667,.834):tube([f(u,i/14)+V((0,0,.012)) for i in range(15)],.009,'wood2')
        for u in(.34,.62):tube([f(u,.1+.9*i/14)+V((0,0,.013)) for i in range(15)],.006,'cream')
        tube([f(i/40,1) for i in range(41)],.010,'leather')
        # 끝 띠
        t0=f(1,.95);flag([t0,t0+V((s*.05,.35,-.05)),t0+V((s*.1,.7,.0)),t0+V((s*.1,1.0,-.1))],.09,'orange',.05)
        ball(tip,.045,'brass')
        cb=V((s*.62,-.02,0));cb.z=f(.36,.3).z-.05
        return tip,f
    tL,fL=half(1);tR,fR=half(-1)
    tube([nose+V((0,-.05,0)),V((0,0,z0+.0)),tail+V((0,.06,0))],.032,'wood',poly=True)
    cyl(nose+V((0,-.10,.0)),nose+V((0,.10,0)),.055,'brass',.045)
    ball(nose+V((0,-.11,0)),.05,'brass')
    # 가로대와 삼각 손잡이
    xz=z0+.0;cyl((-.95,.02,xz+.075),(.95,.02,xz+.075),.022,'dsteel')
    ap=V((0,.10,xz));bl=V((-.34,.16,-.10));br=V((.34,.16,-.10))
    for q in(bl,br):
        cyl(ap+V((.10 if q.x>0 else -.10,0,0)),q,.02,'dsteel');ball(q,.034,'brass');cyl(q.lerp(ap,.12),q.lerp(ap,.42),.028,'leather')
        s=-1 if q.x<0 else 1
        for t in(nose,tail,V((s*.95,.02,xz+.075))):tube([q,t],.0045,'steel',poly=True)
    # 위 기둥
    kp=V((0,.05,z0+.62));cyl((0,.05,z0),kp,.016,'dsteel');ball(kp,.028,'brass')
    for t in(nose,tail,tL,tR):tube([kp,t],.004,'steel',poly=True)
    # 몸 매다는 띠
    hang=V((0,.12,z0-.02));ball(hang,.045,'brass')
    c=bw(arm,'chest');h=bw(arm,'hips')
    n=(c-h).normalized();up=V((0,-n.z,n.y));up=-up if up.z<0 else up
    for s in(-1,1):
        tube([hang,c+up*.21+V((s*.15,0,0))],.013,'leather',poly=True);tube([hang,h+up*.20+V((s*.14,0,0))],.013,'leather',poly=True)
        for q in(c+up*.21+V((s*.15,0,0)),h+up*.20+V((s*.14,0,0))):ring(q,.026,.008,'brass',(1,0,0),20)
    # 눈꽃 무늬(날개 위와 아래)
    return dict(t=(.16,.05,.13),d=(2.7,-5.2,-1.5),l=60)
def balloon():
    arm=char('tw_beav_v6','idle',10);place(arm,Matrix.Translation((0.05,-.02,.17)))
    turn(arm,'spine',(1,0,0),7);turn(arm,'head',(1,0,0),6)
    B=.44;hh=.56
    box((0,0,.05),(2*B,2*B,.08),'wood',.02)
    # 널판 바구니
    for k in range(5):
        z=.14+k*.095;w=B+.015*k
        for s in(-1,1):
            box((0,s*w,z),(2*w,.045,.082),'wood2' if k%2 else 'wood',.012);box((s*w,0,z),(.045,2*w,.082),'wood2' if k%2 else 'wood',.012)
    wt=B+.075
    for a in(-1,1):
        for b in(-1,1):
            box((a*wt*.965,b*wt*.965,.32),(.10,.10,.60),'dsteel',.018)
            for z in(.10,.32,.54):ball((a*(wt*.965+.045),b*(wt*.965+.052),z),.016,'brass',seg=12);ball((a*(wt*.965+.052),b*(wt*.965+.045),z),.016,'brass',seg=12)
    rim=[(-wt,-wt),(wt,-wt),(wt,wt),(-wt,wt)]
    for i in range(4):
        a,b=rim[i],rim[(i+1)%4];cyl((*a,.63),(*b,.63),.055,'leather')
        for t in(.12,.32,.68,.88):
            p=V((*a,.63)).lerp(V((*b,.63)),t);d=(V(b).to_3d()-V(a).to_3d()).normalized();cyl(p-d*.022,p+d*.022,.062,'brass',bev=.004)
    for a in rim:ball((*a,.63),.075,'dsteel')
    # 강철 앞판과 눈꽃 표
    box((0,-wt-.005,.33),(.42,.03,.36),'dsteel',.02);cyl((0,-wt-.02,.33),(0,-wt-.045,.33),.135,'yellow')
    ring((0,-wt-.045,.33),.135,.013,'brass',(0,1,0))
    for k in range(3):
        a=k*pi/3;d=V((sin(a),0,cos(a)));cyl(V((0,-wt-.05,.33))-d*.10,V((0,-wt-.05,.33))+d*.10,.010,'cream')
        for s in(-1,1):
            for e in(-1,1):
                q=V((0,-wt-.05,.33))+d*.06*s;dd=V((sin(a+e*.8),0,cos(a+e*.8)))*s;cyl(q,q+dd*.04,.007,'cream')
    for x in(-.18,.18):
        for z in(.19,.47):ball((x,-wt-.022,z),.015,'brass',seg=12)
    # 옆 폭탄 선반: 눈 포탄
    for s in(-1,1):
        X=s*(wt+.17)
        for z in(.02,.20):tube([(s*wt,-.52,z),(X+s*.13,-.52,z),(X+s*.13,.52,z),(s*wt,.52,z)],.015,'dsteel',poly=True)
        for y in(-.52,-.18,.18,.52):tube([(s*wt,y,.02),(X+s*.13,y,.02),(X+s*.13,y,.20)],.012,'dsteel',poly=True)
        for i,y in enumerate((-.27,.05,.37)):bomb((X,y,.16),.145,(s*.3,-.2,1))
    # 떨어지는 포탄
    # 닻, 모래주머니
    for x,y in((-.36,-1),(.36,-1)):
        p=V((x,y*(wt+.09),.50));tube([(x,-wt-.04,.62),p],.01,'rope',poly=True);ball(p+V((0,0,-.10)),.085,'leather',1.25);ring(p+V((0,0,-.015)),.035,.012,'rope')
    # 봉과 버너
    Z=1.86
    for a in(-1,1):
        for b in(-1,1):
            tube([(a*wt*.97,b*wt*.97,.63),(a*.47,b*.47,1.2),(a*.305,b*.305,Z)],.022,'dsteel');cyl((a*.500,b*.500,.68),(a*.483,b*.483,1.0),.034,'leather')
    ring((0,0,Z),.43,.024,'dsteel')
    for a in(0,pi/2):cyl((.42*cos(a),.42*sin(a),Z),(-.42*cos(a),-.42*sin(a),Z),.018,'dsteel')
    cyl((0,0,Z-.10),(0,0,Z+.08),.12,'brass',.09);cyl((0,0,Z+.08),(0,0,Z+.14),.11,'dsteel',.13)
    for k in range(5):
        a=k*1.257;ball((.045*cos(a),.045*sin(a),Z+.22),.045,'flame',2.0,16)
    ball((0,0,Z+.26),.055,'flame',2.6,16)
    # 풍선
    N=16;z0=2.16;Rm=1.42;HT=1.95
    prof=[(0,.46),(.08,.56),(.2,.86),(.35,1.18),(.5,1.37),(.62,Rm),(.74,1.33),(.85,1.08),(.94,.68),(.985,.32),(1,0.02)]
    def pr(t):
        for i in range(len(prof)-1):
            a,b=prof[i],prof[i+1]
            if t<=b[0]:break
        k=(t-a[0])/(b[0]-a[0]);p0=prof[max(0,i-1)];p3=prof[min(len(prof)-1,i+2)]
        m1=(b[1]-p0[1])/(b[0]-p0[0]);m2=(p3[1]-a[1])/(p3[0]-a[0]);h=b[0]-a[0]
        return max(.02,(2*k**3-3*k*k+1)*a[1]+(k**3-2*k*k+k)*h*m1+(-2*k**3+3*k*k)*b[1]+(k**3-k*k)*h*m2)
    def f(u,v):
        a=2*pi*u;r=pr(v);l=abs(sin(a*N/2))**.7;q=abs(sin(v*pi*7))**.6;r*=1+.055*l*(1-.6*(v>.95))+.012*q*l;r*=.80
        return V((r*cos(a),r*sin(a),z0+HT*v))
    def mf(u,v):
        g=int(u*N)
        if v<.09:return 2
        if .43<v<.572:return 1 if g%2==0 else 2
        return 0 if g%2 else 1
    grid(f,N*12,84,mf,.0,['char','yellow','cream'])
    for i in range(N):tube([f(i/N,.0+j/26)*1 for j in range(27)],.013,'rope')
    for v in(.09,.43,.572):
        tube([f(i/(N*8),v)*1+V((0,0,0)) for i in range(N*8)],.014,'leather',True,3,True)
    ring((0,0,z0),.385,.03,'dsteel');cyl((0,0,z0+HT-.03),(0,0,z0+HT+.05),.20,'dsteel',.10);ball((0,0,z0+HT+.08),.06,'brass')
    for i in range(8):
        a=(i+.5)*pi/4;tube([(.43*cos(a),.43*sin(a),Z),(.385*cos(a),.385*sin(a),z0)],.010,'rope',poly=True)
    # 앞 깃발
    # 작은 방향 프로펠러(뒤)
    cyl((0,wt,.35),(0,wt+.32,.35),.05,'dsteel');cyl((0,wt+.30,.35),(0,wt+.40,.35),.06,'brass',.02)
    for k in range(3):
        a=k*2*pi/3+.3;o=box((.2*sin(a),wt+.33,.35+.2*cos(a)),(.09,.02,.36),'wood2',.008);o.rotation_mode='QUATERNION';o.rotation_quaternion=Quaternion((0,1,0),a)@Quaternion((0,0,1),.45)
    return dict(t=(0,0,2.02),d=(3.0,-7.6,-.35),l=66)
def prop(c,ax,rad,n,m='wood2',a0=.2):
    c=V(c);ax=V(ax).normalized();q=V((0,0,1)).rotation_difference(ax)
    for k in range(n):
        a=a0+k*2*pi/n
        def f(u,v):
            r=.05+(rad-.05)*v;w=(.05+.10*sin(pi*min(1,v*.9+.12)))*(1 if v<.93 else 1-(v-.93)*8);tw=.75-.45*v;x=(u-.5)*w*1.5
            p=V((r,x*cos(tw),x*sin(tw)));return c+q@(Matrix.Rotation(a,3,'Z')@p)
        grid(f,8,20,lambda u,v:1 if v>.88 else 0,.018,[m,'brass'])
    cyl(c-ax*.05,c+ax*.06,.06,'brass',.05);cyl(c+ax*.06,c+ax*.13,.05,'brass',.012)
def duct(c,ax,rad,dep,m):
    c=V(c);ax=V(ax).normalized();q=V((0,0,1)).rotation_difference(ax)
    P=[(rad,-dep/2),(rad+.03,-dep/2-.012),(rad+.055,-dep/4),(rad+.06,0),(rad+.05,dep/4),(rad+.025,dep/2+.01),(rad,dep/2)]
    grid(lambda u,v:c+q@V((lambda pr:(pr[0]*cos(2*pi*u),pr[0]*sin(2*pi*u),pr[1]))(P[min(6,int(round(v*6)))])),64,6,lambda u,v:0,0,[m])
    grid(lambda u,v:c+q@V((rad*cos(2*pi*u),rad*sin(2*pi*u),(v-.5)*dep)),64,2,lambda u,v:0,.01,['dsteel'])
    for z in(-dep/2,dep/2):ring(c+ax*z,rad+.022,.014,'brass',ax,64)
    for k in range(3):
        a=k*2*pi/3+.9;d=q@V((cos(a),sin(a),0));cyl(c-ax*dep*.35,c-ax*dep*.35+d*rad,.012,'dsteel')
def sled():
    arm=char('tw_alp_v7','idle',12);place(arm,Matrix.Translation((.08,-.25,.0)))
    # 바닥 널
    for i in range(7):
        x=-.45+i*.15;box((x,.10,-.035),(.142,1.95-.10*abs(i-3)*.6,.05),'wood2' if i%2 else 'wood',.012)
    for y in(-.62,.10,.82):
        box((0,y,-.085),(1.02,.08,.05),'dsteel',.012)
        for x in(-.45,-.15,.15,.45):ball((x,y,-.008),.014,'brass',seg=12)
    for s in(-1,1):
        X=s*.47
        run=[(X,1.12,-.36),(X,.7,-.38),(X,.1,-.385),(X,-.6,-.375),(X,-1.0,-.30),(X,-1.26,-.08),(X,-1.30,.16),(X,-1.16,.30),(X,-1.02,.24),(X,-1.04,.14)]
        tube(run,.034,'dsteel');tube([V(p)+V((0,-.02 if p[1]<-.9 else 0,-.03 if p[1]>-.9 else 0)) for p in run[:4]],.022,'steel')
        for y in(-.62,.10,.82):tube([(X*.92,y,-.08),(X,y+.02,-.23),(X,y,-.37)],.024,'wood')
        # 옆 난간
        for y in(-.55,.15,.85):cyl((s*.55,y,-.03),(s*.58,y,.34),.019,'dsteel');ball((s*.58,y,.35),.03,'brass')
        tube([(s*.58,-.55,.35),(s*.585,.15,.355),(s*.58,.85,.35)],.022,'leather')
        # 날개와 떠오르는 팬
        c=V((s*1.22,.12,.02));duct(c,(0,0,1),.40,.20,'coral');prop(c,(0,0,1),.375,4,'wood2',.3+s*.2)
        for y in(-.18,.42):cyl((s*.50,y,-.06),(s*.86,y*.5+.06,.0),.026,'dsteel')
        a=V((s*.56,0,.0))
        def wing(u,v,s=s):
            r=1.66;x=s*(r+.26*u);y=-.16+.30*u+(.56-.16*u)*v;return V((x,y,.03+.10*u+.03*sin(pi*v)))
        grid(wing,10,10,lambda u,v:1 if v<.14 or u>.86 else 0,.022,['coral','cream']);tube([wing(i/6,0) for i in range(7)],.018,'dsteel')
        cyl((s*1.63,.12,.03),(s*1.72,.12,.035),.05,'dsteel')
    # 앞 가로대, 등불
    cyl((-.47,-1.28,.16),(.47,-1.28,.16),.028,'wood')
    tube([(0,-1.28,.16),(0,-1.42,.42),(0,-1.60,.40)],.018,'dsteel');L=V((0,-1.60,.22))
    tube([(0,-1.60,.40),(0,-1.60,.34)],.006,'dsteel',poly=True);cyl(L+V((0,0,.08)),L+V((0,0,.13)),.075,'brass',.03);cyl(L-V((0,0,.10)),L-V((0,0,.07)),.075,'brass');cyl(L-V((0,0,.07)),L+V((0,0,.08)),.052,'glass')
    for k in range(4):a=k*pi/2+.78;cyl(L+V((.06*cos(a),.06*sin(a),-.08)),L+V((.06*cos(a),.06*sin(a),.09)),.007,'brass')
    # 뒤 큰 프로펠러
    C=V((0,1.22,.55));duct(C,(0,1,0),.60,.16,'char');prop(C+V((0,-.02,0)),(0,1,0),.57,3,'wood2',.5)
    for s in(-1,1):cyl((s*.38,.95,-.05),(s*.46,1.2,.18),.03,'dsteel');cyl((s*.38,.70,-.03),(s*.15,1.14,.50),.018,'dsteel')
    box((0,1.02,.05),(.34,.24,.20),'dsteel',.03);cyl((0,.95,.16),(0,1.18,.53),.03,'brass')
    # 짐: 담요와 상자
    def roll(c,r,l,m,ax=(1,0,0)):
        a=V(ax);c=V(c);cyl(c-a*l/2,c+a*l/2,r,m,bev=.02)
        for t in(-.28,.28):cyl(c+a*(t*l-.018),c+a*(t*l+.018),r*1.05,'leather')
        for s in(-1,1):ring(c+a*s*l/2*1.003,r*.55,.008,'cream',ax,24)
    roll((.02,.70,.11),.11,.80,'coral');roll((-.18,.70,.29),.10,.40,'cream');roll((.24,.70,.29),.10,.38,'coral')
    for s in(-1,1):
        box((s*.71,.52,.13),(.16,.30,.24),'leather',.03);box((s*.72,.52,.22),(.18,.32,.08),'leather',.03);box((s*.805,.52,.17),(.012,.05,.07),'brass',.004)
    return dict(t=(.0,-.05,.60),d=(-2.9,-5.9,1.0),l=58)
cam=dict(glider=glider,balloon=balloon,sled=sled)[which]()
# 카메라와 빛
if len(sys.argv)>5:cam=dict(cam,**{'glider':dict(t=(-.05,.02,-.02),d=(-4.6,-2.6,.35),l=84),'balloon':dict(t=(0,0,.72),d=(1.5,-6.6,1.2),l=128),'sled':dict(t=(0,.15,.52),d=(4.2,4.9,2.2),l=56)}[which])
t=V(cam['t']);d=V(cam['d']);c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);sc.collection.objects.link(co);co.location=t+d;co.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler();c.lens=cam['l'];sc.camera=co
def area(p,s,e,col):
    l=bpy.data.lights.new('a','AREA');l.size=s;l.energy=e;l.color=col;o=bpy.data.objects.new('a',l);sc.collection.objects.link(o);o.location=t+V(p);o.rotation_euler=(-V(p)).to_track_quat('-Z','Y').to_euler()
k=(d.length/5.5)**2
area((-3.5*k**.5,-4*k**.5,4.5*k**.5),3*k**.5,420*k,(1,.96,.9));area((4.5*k**.5,-2*k**.5,1*k**.5),4*k**.5,130*k,(.85,.92,1));area((1.5*k**.5,5*k**.5,3.5*k**.5),2.5*k**.5,420*k,(1,.93,.85));area((0,-2*k**.5,-4*k**.5),5*k**.5,70*k,(.9,.95,1))
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.78,.82,.88,1);w.node_tree.nodes['Background'].inputs[1].default_value=.55
sc.render.engine='CYCLES';sc.cycles.samples=Q;sc.cycles.use_denoising=True;sc.cycles.max_bounces=5;sc.render.film_transparent=True;sc.render.threads_mode='FIXED';sc.render.threads=3
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.view_settings.exposure=.55
sc.render.resolution_x=W;sc.render.resolution_y=H;sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA';sc.render.filepath=f'/tmp/fly/{which}{"2" if len(sys.argv)>5 else ""}.png';bpy.ops.render.render(write_still=True)
