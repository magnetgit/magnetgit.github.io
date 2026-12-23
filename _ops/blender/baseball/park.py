import sys,json;sys.path.insert(0,'.')
import numpy as np
from sdf import *;from look import *
clear()
rng=np.random.default_rng(7)
def Rf(ph): # 담까지 거리. ph: 가운데(2루 쪽)에서 잰 각도(도)
    a=np.abs(ph);return np.where(a<=45,100+21*np.cos(np.radians(2*np.minimum(a,45))),20+80*np.exp(-np.maximum(a-45,0)/21))
def pt(ph,r,z=0): t=np.radians(ph);return np.stack([np.sin(t)*r,np.cos(t)*r,np.broadcast_to(z,np.shape(ph+r*0)).astype(float)],-1)
# 담 곡선을 따라 바깥으로 미는 점들
PH=np.concatenate([np.linspace(-180,-100,13)[:-1],np.linspace(-100,-45,21)[:-1],np.linspace(-45,45,49)[:-1],np.linspace(45,100,21)[:-1],np.linspace(100,180,13)])
P0=pt(PH,Rf(PH))[:,:2];T=np.roll(P0,-1,0)-np.roll(P0,1,0);T[0]=T[-1]=P0[1]-P0[-2];NO=np.stack([-T[:,1],T[:,0]],1);NO/=np.linalg.norm(NO,axis=1)[:,None];NO*=np.sign((NO*P0).sum(1))[:,None]
for _ in range(10): NO=(np.roll(NO,1,0)+NO*2+np.roll(NO,-1,0));NO[0]=NO[-1]=(NO[0]+NO[-1]);NO/=np.linalg.norm(NO,axis=1)[:,None]
MM=dict(wall=mat('wall',hexc('#1d5a44'),.8),line=mat('line',hexc('#f2c230'),.6),conc=mat('conc',hexc('#b9b4aa'),.9),seat=mat('seat',hexc('#2f63a8'),.75),steel=mat('steel',hexc('#dfe4ea'),.5,.2),roof=mat('roof',hexc('#e9e4d8'),.7),dark=mat('dark',hexc('#22262e'),.7),lamp=mat('lamp',hexc('#fff6df'),.4),screen=mat('screen',(.02,.03,.05),.5),ad=mat('ad',(1,1,1),.8),dirt=mat('dirt',hexc('#b0774a'),.95),net=mat('net',(.9,.9,.9),.8),white=mat('white',(.95,.95,.93),.7),hill=mat('hill',hexc('#5f8a58'),1),tree=mat('tree',hexc('#3f7a42'),1),city=mat('city',hexc('#a9b6c4'),.9))
OB=[]
def sweep(n,prof,m,mask=None,closed=False,uvs=None):
    # prof: [(바깥 거리, 높이)], 담 곡선을 따라 훑음
    K=len(prof);v=[];f=[];
    for i in range(len(PH)):
        for d,z in prof:p=P0[i]+NO[i]*d;v.append((p[0],p[1],z))
    for i in range(len(PH)-1):
        if mask is not None and not(mask(PH[i]) and mask(PH[i+1])):continue
        for k in range(K-1):
            a,b,c,d=i*K+k,i*K+k+1,(i+1)*K+k+1,(i+1)*K+k;f+=[(d,c,b,a)]
    o=add(n,np.array(v,float),np.array(f),MM[m],False);OB.append(o)
    L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(P0,axis=0),axis=1))]);ul=o.data.uv_layers.new(name='UVMap')
    pl=np.concatenate([[0],np.cumsum([np.hypot(b[0]-a[0],b[1]-a[1]) for a,b in zip(prof,prof[1:])])])
    for lp in o.data.loops:ul.data[lp.index].uv=(L[lp.vertex_index//K]/10,pl[lp.vertex_index%K]/max(pl[-1],.01) if uvs else pl[lp.vertex_index%K])
    return o
allm=None;fair=lambda p:abs(p)<=45.01;foul=lambda p:abs(p)>=44.99
sweep('wallF',[(0,0),(0,3.0),(.35,3.0),(.35,2.6)],'wall',fair);sweep('lineF',[(-.02,2.82),(-.02,3.02),(.36,3.02)],'line',fair)
sweep('wallB',[(0,0),(0,1.25),(.3,1.25)],'wall',foul);sweep('ad',[(-.03,.55),(-.03,2.35)],'ad',fair,uvs=True)
# 아래층 관중석
CROWD=[]
def stand(n,d0,z0,rows,dd,dz,mask,skip=()):
    pr=[(d0,z0)]
    for r in range(rows):pr+=[(d0+r*dd+.001,z0+(r)*dz),(d0+(r+1)*dd,z0+r*dz)] if r else [(d0+dd,z0)];pr+=[(d0+(r+1)*dd+.001,z0+(r+1)*dz)]
    pr=[p for i,p in enumerate(pr) if i==0 or p!=pr[i-1]]
    sweep(n+'c',pr,'conc',mask)
    for r in range(rows):
        x=d0+r*dd+.42*dd;z=z0+r*dz;sweep(n+'s%d'%r,[(x,z+.42),(x+.42,z+.40),(x+.52,z+.86)],'seat',mask)
        for i in range(len(PH)-1):
            if not(mask(PH[i]) and mask(PH[i+1])):continue
            a=P0[i]+NO[i]*(x+.25);b=P0[i+1]+NO[i+1]*(x+.25);L=np.linalg.norm(b-a);k=int(L/.95)
            for j in range(k):
                if (j+i*3+r)%9==8 or rng.random()>.62:continue
                p=a+(b-a)*(j+.5)/k;CROWD.append((round(p[0],2),round(z+.42,2),round(-p[1],2)))
def back(n,d,z0,z1,mask,m='conc'):sweep(n,[(d,z1),(d+.4,z1),(d+.4,z0)],m,mask)
low=lambda p:abs(p)>=8 or True
stand('LF',1.6,2.4,9,1.25,.62,lambda p:13.0<=abs(p)<=45.1);back('LFb',12.9,0,9.4,lambda p:13.0<=abs(p)<=45.1)
sweep('lfw',[(.35,2.6),(1.6,2.4)],'conc',fair)
stand('LB',.9,1.0,16,1.05,.56,foul);back('LBb',17.8,0,11.5,foul)
up=lambda p:abs(p)>=62
sweep('fascia',[(12.4,12.6),(12.4,14.0),(12.9,14.1)],'steel',up);sweep('ufloor',[(12.4,12.6),(31,24.6)],'conc',up)
stand('UB',12.9,13.6,13,1.0,.78,up);back('UBb',26,0,27,up,'steel')
sweep('roof',[(13.5,30.2),(13.5,30.7),(28,33.2),(28,32.6),(13.5,30.2)],'roof',up)
def boxm(n,c,h,m,rz=0,rx=0):
    s=[(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)];v=np.array(s,float)*np.array(h);v=v@rot('x',rx).T@rot('z',rz).T+np.array(c)
    o=add(n,v,np.array([(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]),MM[m],False);OB.append(o);return o
def beam(n,a,b,r,m):
    a=np.array(a,float);b=np.array(b,float);d=nz=(b-a)/np.linalg.norm(b-a);u=np.cross(d,(0,0,1) if abs(d[2])<.9 else (1,0,0));u/=np.linalg.norm(u);w=np.cross(d,u);v=[p+r*(math.cos(t)*u+math.sin(t)*w) for p in(a,b) for t in np.linspace(0,2*math.pi,8,endpoint=False)]
    fa=np.array([(j,(j+1)%8,8+(j+1)%8,8+j) for j in range(8)]);fa=fa if vol(v,fa[:,:3])>0 else fa[:,::-1];o=add(n,np.array(v),fa,MM[m]);OB.append(o)
for i in range(len(PH)):
    if up(PH[i]) and i%3==0:
        a=P0[i]+NO[i]*25.6;b=P0[i]+NO[i]*20;beam('rp%d'%i,(*a,26),(*a,32.8),.22,'steel');beam('rq%d'%i,(*a,27),(*b,31.2),.14,'steel')
# 전광판
yc=132
boxm('sbf',(0,yc+1.2,17),(17,1.0,7.6),'dark');sc=add('sbs',np.array([(-15.6,yc,10.6),(15.6,yc,10.6),(15.6,yc,23.4),(-15.6,yc,23.4)],float),np.array([(0,1,2,3)]),MM['screen'],False);OB.append(sc)
u=sc.data.uv_layers.new(name='UVMap')
for lp,uv in zip(sc.data.loops,((0,0),(1,0),(1,1),(0,1))):u.data[lp.index].uv=uv
for x in(-12,-4,4,12):beam('sl%d'%x,(x,yc+1.2,0),(x,yc+1.2,10),.45,'steel')
boxm('sbt',(0,yc+.9,25.4),(10,.5,.7),'steel')
# 잔디 언덕(가운데 담 뒤)과 조명탑
def lt(i,ph,d,h):
    p=pt(np.array(ph),Rf(np.array(ph)))[:2]*(1+d/Rf(np.array(ph)));x,y=p[0],p[1];g=math.degrees(math.atan2(-x,y))
    beam('lt%d'%i,(x,y,0),(x,y,h),.55,'steel');R=rot('z',g)
    boxm('lb%d'%i,(x,y,h+2.6),(5.6,.35,3.1),'dark',g,14)
    for a in range(6):
        for b in range(3):
            o=R @ np.array([(a-2.5)*1.75,-.55,(b-1)*1.8]);boxm('ll%d_%d_%d'%(i,a,b),(x+o[0],y+o[1],h+2.6+o[2]),(.62,.18,.62),'lamp',g,14)
for i,(ph,d,h) in enumerate([(-31,17,34),(31,17,34),(-64,22,38),(64,22,38),(-112,31,42),(112,31,42)]):lt(i,ph,d,h)
# 파울 기둥
for s in(-1,1):
    p=pt(np.array(45.*s),np.array(100.))[:2];beam('fp%d'%s,(p[0],p[1],0),(p[0],p[1],15),.12,'line')
# 더그아웃
for s in(-1,1):
    ph=78*s;p=pt(np.array(ph),Rf(np.array(ph)))[:2]-pt(np.array(ph),np.array(1.4))[:2];i=np.argmin(abs(PH-ph));g=math.degrees(math.atan2(NO[i][1],NO[i][0]))-90
    boxm('dgr%d'%s,(p[0],p[1],2.45),(8,1.7,.12),'roof',g)
    q=p+NO[i]*1.4;boxm('dgb%d'%s,(q[0],q[1],1.2),(8,.1,1.2),'dark',g)
    for k in range(-2,3):
        tt=rot('z',g)@np.array([k*3.9,-1.55,0]);beam('dp%d_%d'%(s,k),(p[0]+tt[0],p[1]+tt[1],0),(p[0]+tt[0],p[1]+tt[1],2.4),.06,'steel')
    b=p+NO[i]*.9;boxm('dbn%d'%s,(b[0],b[1],.42),(7.2,.25,.06),'dirt',g)
# 뒤 배경: 건물과 언덕, 나무
for i in range(46):
    a=rng.uniform(-88,88);r=rng.uniform(260,330);w=rng.uniform(9,18);h=rng.uniform(18,62)*(1 if abs(a)>14 else .5);p=pt(np.array(a),np.array(r))[:2];boxm('c%d'%i,(p[0],p[1],h/2),(w,w*.7,h/2),'city',-a)
hv=[];hf=[];N=72
for i in range(N+1):
    a=-180+360*i/N;h=26+14*math.sin(i*.9)+10*math.sin(i*2.3+1)+7*math.sin(i*4.1)
    for r,z in((330,0),(390,h*.6),(470,h+16)):hv.append(pt(np.array(a),np.array(r),z))
for i in range(N):
    for k in range(2):a=i*3+k;hf.append((a+3,a+4,a+1,a))
OB.append(add('hill',np.array(hv),np.array(hf),MM['hill']))
def blob(P):
    d=ell(P,(0,0,1.0),(.62,.62,.72))
    for c,r in(((.35,.1,.8),.42),((-.3,.25,.75),.42),((.05,-.35,.85),.42),((-.1,.05,1.45),.38)):d=su(d,ell(P,c,(r,r,r)),.12)
    return d+.03*np.sin(P[...,0]*17)*np.sin(P[...,1]*15+P[...,2]*13)
v,f=mesh(blob,(-1,-1,0),(1,1,2.1),.09);tr=add('tr',v,f,MM['tree']);d=tr.modifiers.new('d','DECIMATE');d.ratio=170/len(f);bpy.context.view_layer.objects.active=tr;bpy.ops.object.modifier_apply(modifier='d')
for i in range(70):
    a=(rng.uniform(-13,13) if i<26 else rng.uniform(13,75)*rng.choice([-1,1]));r=Rf(np.array(a))+ (rng.uniform(4,9) if i<26 else rng.uniform(34,60));p=pt(np.array(a),r)
    if i<26 and abs(p[0])<19 and p[1]>129: continue
    k=rng.uniform(2.0,3.4)*(1 if i<26 else 2);o=tr.copy();o.data=tr.data.copy();bpy.context.scene.collection.objects.link(o);o.location=(p[0],p[1],-.6*k*.3);o.scale=(k,k,k*rng.uniform(1.,1.3));o.rotation_euler=(0,0,rng.uniform(0,6));OB.append(o)
bpy.data.objects.remove(tr)
# 재질별로 합치기 + 그늘을 꼭짓점 색으로 굽기
for o in OB:
    if not o.data.uv_layers:o.data.uv_layers.new(name='UVMap')
bpy.ops.object.select_all(action='DESELECT')
for o in OB:o.select_set(True)
bpy.context.view_layer.objects.active=OB[0];bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);bpy.ops.object.join();S=bpy.context.object;S.name='park'
g=bpy.data.meshes.new('gg');g.from_pydata([(-500,-500,0),(500,-500,0),(500,500,0),(-500,500,0)],[],[(0,1,2,3)]);G=bpy.data.objects.new('gg',g);bpy.context.scene.collection.objects.link(G)
S.data.color_attributes.new('Color','FLOAT_COLOR','CORNER');S.data.color_attributes.active_color_index=0;S.data.color_attributes.render_color_index=0
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=12;w=bpy.data.worlds.new('w');s.world=w;w.light_settings.distance=14;s.render.bake.target='VERTEX_COLORS'
bpy.context.view_layer.objects.active=S;S.select_set(True);G.select_set(False);bpy.ops.object.bake(type='AO')
bpy.data.objects.remove(G)
json.dump(CROWD,open('./out/crowd.json','w'),separators=(',',':'));print('crowd',len(CROWD),'tris',sum(len(p.vertices)-2 for p in S.data.polygons))
bpy.ops.wm.save_as_mainfile(filepath='./out/park.blend')
bpy.ops.export_scene.gltf(filepath='./out/park.glb',use_selection=True,export_vertex_color='ACTIVE',export_animations=False,export_image_format='NONE')
# 보기
for m in bpy.data.materials:
    nt=m.node_tree;b=nt.nodes['Principled BSDF'];a=nt.nodes.new('ShaderNodeVertexColor');a.layer_name='Color';x=nt.nodes.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=1;x.inputs[6].default_value=b.inputs['Base Color'].default_value;nt.links.new(a.outputs[0],x.inputs[7]);nt.links.new(x.outputs[2],b.inputs['Base Color'])
g=bpy.data.meshes.new('gg');g.from_pydata([(-400,-400,0),(400,-400,0),(400,400,0),(-400,400,0)],[],[(0,1,2,3)]);G=bpy.data.objects.new('gg',g);bpy.context.scene.collection.objects.link(G);g.materials.append(mat('gr',hexc('#5da14c')))
s.render.bake.target='IMAGE_TEXTURES'
studio([((0,-7,2.6),(0,30,2.5),22),((95,-120,95),(0,45,0),24)],'./out/park.jpg',res=(1000,620),samples=10)
