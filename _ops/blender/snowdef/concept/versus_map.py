# 대전 맵 그림. python3 map.py <표본> <가로> <세로> <main|phone>
import sys
import os
_d=os.path.dirname(os.path.abspath(__file__))+'/';_v=sys.argv[4];_q=sys.argv[1:4]
sys.argv=['x','map',*_q]
s=open(_d+'ally_fly.py').read();exec(s[:s.index("# ---------------------------------------------------------------\ndef glider")])
import json
s=open(_d+'defense_devices.py').read();a=s.index('# ── 재료');b=s.index('# ───────────────────────── 1 공중 요격 터렛');st='idle';exec(s[a:b])
G=8/3;ME=(1,.55,.16);EN=(.16,.72,.66)
M['mine']=mat('mine',ME,.6,e=.35);M['enemy']=mat('enemy',EN,.6,e=.25);M['ground']=mat('ground',(.86,.90,.965),.9,bump=.5,scale=1.2,var=.03);M['road']=mat('road',(.56,.58,.70),.85,bump=.5,scale=3,var=.06);M['cell']=mat('cell',(.95,.97,1),.8,var=.01);M['mcell']=mat('mcell',(1,.80,.55),.8,var=.02);M['ecell']=mat('ecell',(.62,.90,.86),.8,var=.02);M['pond']=mat('pond',(.50,.74,.90),.25,var=.12);M['fire2']=mat('fire2',(1,.62,.22),.5,e=6);M['stone3']=mat('stone3',(.66,.68,.76),.85,bump=.6,scale=8,var=.12);M['trapc']=mat('trapc',(1,.62,.26),.8)
C_={}
def put(n,pos,yaw=0,s=1,clip=None,t=.3,tint=None):
    k=(n,clip,t)
    if k not in C_:
        b0=set(bpy.data.objects);a0=set(bpy.data.actions);bpy.ops.import_scene.gltf(filepath=f'/tmp/dev/vs/glb/{n}.glb');N=set(bpy.data.objects)-b0
        for o in list(N):
            if o.name.startswith('Icosphere'):N.discard(o);bpy.data.objects.remove(o,do_unlink=True)
        ar=[o for o in N if o.type=='ARMATURE']
        if ar and clip:
            ar=ar[0];A=[a for a in set(bpy.data.actions)-a0 if a.name.split('.')[0]==clip][0]
            for o in N:
                if o.animation_data:
                    for q in list(o.animation_data.nla_tracks):o.animation_data.nla_tracks.remove(q)
            ar.animation_data_create();ar.animation_data.action=A
            if A.slots:ar.animation_data.action_slot=A.slots[0]
            fr=A.frame_range;sc.frame_set(int(fr[0]+(fr[1]-fr[0])*t))
        bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();L=[]
        for o in N:
            if o.type!='MESH' or o.hide_render:continue
            me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),depsgraph=dg);L.append((me,o.matrix_world.copy()))
        for o in N:bpy.data.objects.remove(o,do_unlink=True)
        C_[k]=L
    T=Matrix.Translation(pos)@Matrix.Rotation(yaw,4,'Z')@Matrix.Scale(s,4)
    for me,m in C_[k]:o=bpy.data.objects.new(n,me);sc.collection.objects.link(o);o.matrix_world=T@m
def disc(p,r,m,z,ky=1):new('d',[(p[0]+r*cos(i*pi/36),p[1]+r*ky*sin(i*pi/36),z) for i in range(72)],[tuple(range(72))],m,0,False)
def strip(P,w,m,z):   # 둥글게 이은 길
    for a,b in zip(P,P[1:]):
        a,b=V((*a,0)),V((*b,0));d=(b-a);L=d.length;d/=L;n=V((-d.y,d.x,0))*w/2;new('r',[(*(a-n).xy,z),(*(b-n).xy,z),(*(b+n).xy,z),(*(a+n).xy,z)],[(0,1,2,3)],m,0,False)
    for p in P:disc(p,w/2,m,z+.0005)
def rcell(x,y,m,z=.06,w=2.36,r=.35):
    v=[]
    for cx,cy,a0 in((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)):
        for i in range(5):a=R(a0+i*22.5);v.append((x+cx*(w/2-r)+r*cos(a),y+cy*(w/2-r)+r*sin(a),z))
    new('c',v,[tuple(range(len(v)))],m,0,False)
new('gr',[(-60,-75,0),(60,-75,0),(60,75,0),(-60,75,0)],[(0,1,2,3)],'ground')
# 길: 두 문에서 가운데 광장으로 모였다가 다시 두 문으로
RD=[(-8,-27),(-8,-13.3),(-8,-10.6),(-3,-5),(0,0)]
for sx in(-1,1):
    for sy in(-1,1):P=[(x*sx,y*sy) for x,y in RD];strip(P,3.5,'stone3',.02);strip(P,2.9,'road',.035)
disc((0,0),6.3,'stone3',.05);disc((0,0),5.7,'road',.07)
ring((0,0,.10),4.4,.09,'gold',n=90)
# 가운데 모닥불
for i in range(6):a=i*pi/3;log((.85*cos(a),.85*sin(a),.12),(.1*cos(a),.1*sin(a),.9),.13)
for i,(r,h) in enumerate(((.42,.9),(.30,1.35),(.18,1.8))):cyl((0,0,.25),(.05*i,0,h+.3),r,'fire2',.02,n=12)
for i in range(12):a=i*pi/6;ball((1.35*cos(a),1.35*sin(a),.12),.22,'stone',.8,12)
l=bpy.data.lights.new('f','POINT');l.energy=900;l.color=(1,.6,.25);l.shadow_soft_size=1;o=bpy.data.objects.new('f',l);sc.collection.objects.link(o);o.location=(0,0,2.6)
for s in(-1,1):log((s*5.6,0,0),(s*5.6,0,3.4),.10);banner((s*5.6,-.05,3.3),1.1,1.6,'ball')
def camp(sg):
    own='mine' if sg<0 else 'enemy';yw=pi if sg<0 else 0;cm='mcell' if sg<0 else 'ecell'
    Y=lambda y:sg*y
    put('ob_base',(0,Y(40.6 if sg>0 else 43.4),0),0 if sg>0 else pi,1.55,'idle')
    # 부대 칸 16 + 가운데 큰 자리
    for i in range(10):
        for j in range(2):
            x=(i-4.5)*G;y=Y(28.6+j*G)
            if i in(4,5):continue
            rcell(x,y,cm,.10)
    rcell(0,Y(28.6+G/2),'gold',.09,5.0,.6);rcell(0,Y(28.6+G/2),'stone3',.12,4.5,.5)
    # 문 둘과 담
    for sx in(-1,1):
        put('ob_gate',(sx*8,Y(21.6),0),0 if sg>0 else pi,.95,'idle')
        for x in(1.2,3.6):put('tw_log',((8-x-2.1)*sx if x<3 else (8-x-2.4)*sx*1.0,Y(21.8),0),0 if sg>0 else pi,.80,'idle') if x<3 else None
        for x in(12.1,14.9,17.7):put('tw_log',(sx*x,Y(21.8),0),0 if sg>0 else pi,.80,'idle')
        # 함정 칸 셋씩
        for y in(17.4,14.7,12.0):rcell(sx*8,Y(y),'trapc' if sg<0 else 'ecell',.075,2.3)
        cyl((sx*10.6,Y(20.2),0),(sx*10.6,Y(20.2),4.2),.09,'wood2');cyl((sx*10.6,Y(20.2)-.02,4.1),(sx*10.6+1.5,Y(20.2)-.02,4.1),.05,'wood2');grid(lambda u,v:V((sx*10.6+1.5*u,Y(20.2)-.05+.08*sin(u*6),4.05-1.9*v)),10,6,lambda u,v:0,.03,[own])
    for x in(-2.6,0,2.6):put('tw_log',(x,Y(21.8),0),0 if sg>0 else pi,.80,'idle')
    # 진영에 선 동물
    U_=['peng','squ_b','beav_a','deer_b','racc_a','wal','ott_b','alp_a','peng_a','squ','beav','wal_a']if sg<0 else['squ_b','wal_a','peng_b','alp','deer','beav_a','racc','ott','peng','deer_b']
    S_=[(0,0),(1,0),(2,0),(3,0),(6,0),(7,0),(8,0),(9,0),(1,1),(2,1),(7,1),(8,1)]
    for u,(i,j) in zip(U_,S_):put(f'tw_{u}_lo',((i-4.5)*G,Y(28.6+j*G),.10),yw,1.5,'idle',.3)
    put('tw_wal_b_lo' if sg<0 else 'tw_beav_a_lo',(0,Y(28.6+G/2),.12),yw,2.9,'idle',.3)
def foot(u,x,y,sg,clip='move',s=1.42,t=.3):
    put(f'tw_{u}_lo',(x,y,.08),(pi if sg<0 else 0)+U(-.2,.2)-(0 if abs(x)<.5 else .12*x*(-sg)*0),s,clip,t);ring((x,y,.11),.72,.075,'mine' if sg<0 else 'enemy',n=40 if sg<0 else 6)
for sg in(-1,1):camp(sg)
random.seed(11)
A=[('wal',-2.4,-1.6,'attack'),('wal_a',.1,-2.1,'attack'),('deer',2.5,-1.7,'attack'),('peng',-3.3,-3.9,'attack'),('squ_b',-1.1,-4.3,'attack'),('beav_a',1.2,-4.6,'attack'),('ott_b',3.2,-4.0,'attack'),('racc',-6.6,-8.9,'move'),('alp_a',6.4,-8.7,'move'),('peng_a',7.9,-10.6,'move')]
B=[('wal',2.0,1.9,'attack'),('wal_a',-1.0,2.0,'attack'),('deer_b',-3.4,1.5,'attack'),('peng_b',3.6,3.4,'attack'),('squ',1.0,4.3,'attack'),('beav',-1.6,4.4,'attack'),('alp',-5.6,7.6,'move'),('racc_a',7.8,11.0,'move')]
for u,x,y,c in A:foot(u,x,y,-1,c)
for u,x,y,c in B:foot(u,x,y,1,c)
put('hr_fox_ball',(1.9,-9.4,0),pi,1.9,'attack',.35);ring((1.9,-9.4,.06),1.0,.09,'gold',n=48)
put('hr_husky_ball',(-1.9,9.6,0),0,1.9,'idle',.3);ring((-1.9,9.6,.06),1.0,.09,'enemy',n=6)
put('vh_balloon_lo',(-5.2,-3.4,2.4),pi,1.35,'idle');ring((-5.2,-3.4,.08),.7,.05,'mine',n=40)
# 함정 몇 개
put('tw_ice',(-8,-14.7,.05),pi,.86,'idle');put('tw_flame',(8,-17.4,.05),pi,.95,'idle');put('tw_log',(8,-12.0,.05),pi,.72,'idle');put('tw_ice',(8,14.7,.05),0,.86,'idle');put('tw_log',(-8,12.0,.05),0,.72,'idle')
# 얼음 연못과 숲
for s in(-1,1):
    disc((s*15.6,s*3.2),4.8,'stone3',.012,1.35);disc((s*15.6,s*3.2),4.35,'pond',.03,1.35);[ball((s*15.6+4.7*cos(a)*U(.97,1.05),s*3.2+6.3*sin(a)*U(.97,1.05),.05),U(.25,.6),'snow',.6,12) for a in[k*pi/11 for k in range(22)]]
random.seed(4);n=0;P=[]
while n<150:
    x=U(-27,27);y=U(-46,46);ax,ay=abs(x),abs(y)
    if ay>20 and ax<21 or ax<11.8 and ay<=20 or ay>34 and ax<14:continue
    if any(abs(x-s*15.6)<5.4 and abs(y-s*3.2)<6.8 for s in(-1,1)):continue
    if ax<19 and ay<24 and random.random()<.35:continue
    if any((x-a)**2+(y-b)**2<3.4 for a,b in P):continue
    P.append((x,y));n+=1;k=random.random()
    if k<.84:put(f'pr_pine{random.choice([1,2,2,3])}',(x,y,0),U(0,6),U(1.05,1.55))
    else:put(f'pr_rock{random.choice([1,2,3])}',(x,y,0),U(0,6),U(1.2,1.9))
for x,y,f in((0,14.6,2),(-2.1,16.4,1),(2.0,16.9,2),(.3,18.0,3),(-3.2,13.9,3),(3.0,14.0,1),(-.9,12.6,3)):
    for q in(-1,1):put(f'pr_pine{f}',(x*q,y*q,0),x,1.25)
for q in(-1,1):put('pr_rock1',(q*1.6,q*12.2,0),1,1.5)
for s in(-1,1):
    for y in(-24,-7.5,7.5,24):put('pr_lantern',(s*(11.0 if abs(y)>10 else 7.7),y,0),0,1.3)
if _v=='main':t=V((0,-2.6,0));el=R(56);dist=150;sz=101
else:t=V((0,-6.5,0));el=R(50);dist=120;sz=36
d=V((0,-cos(el),sin(el)))*dist
c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);sc.collection.objects.link(co);co.location=t+d;co.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler();sc.camera=co;c.sensor_fit='VERTICAL';c.sensor_height=36;c.lens=36*dist/(sz*sin(el)+4)
su=bpy.data.lights.new('s','SUN');su.energy=3.1;su.angle=R(4);su.color=(1,.94,.86);o=bpy.data.objects.new('s',su);sc.collection.objects.link(o);o.rotation_euler=(R(42),R(-24),R(20))
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.62,.74,.95,1);w.node_tree.nodes['Background'].inputs[1].default_value=.62
sc.render.engine='CYCLES';sc.cycles.samples=Q;sc.cycles.use_denoising=True;sc.cycles.max_bounces=3;sc.render.threads_mode='FIXED';sc.render.threads=4;sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.view_settings.exposure=.22
sc.render.resolution_x=W;sc.render.resolution_y=H;sc.render.image_settings.file_format='PNG';sc.render.filepath=f'/tmp/dev/vs/{_v}.png';bpy.ops.render.render(write_still=True)
from bpy_extras.object_utils import world_to_camera_view as wc
json.dump({k:(lambda q:(q.x,1-q.y))(wc(sc,co,V(p))) for k,p in dict(lodgeE=(0,38,5),lodge=(0,-38,5),yard=(0,-31.3,0),big=(0,-29.9,2),gate=(8,-21.6,3),trap=(-8,-14.7,0),fire=(0,0,1),hero=(1.9,-9.4,2.4),mid=(-20,0,0),gateE=(8,21.6,3),yardE=(-9,30,1)).items()},open(f'/tmp/dev/vs/{_v}.json','w'))
