# 눈고개 수비대 모델 도구: 부드러운 덩어리(SDF) -> 면 -> 색·그늘 -> 뼈대·무게 -> 동작 -> glb
import sys,math,json,numpy as np,bpy
from skimage import measure
from mathutils import Matrix,Vector,Quaternion
def V(*a): return np.array(a,float)
def cone(P,a,b,ra,rb=None):
    rb=ra if rb is None else rb
    a=np.array(a,float);b=np.array(b,float);ba=b-a;t=np.clip(((P-a)@ba)/(ba@ba),0,1)
    return np.linalg.norm(P-a-t[...,None]*ba,axis=-1)-(ra+(rb-ra)*t)
def ell(P,c,r,R=None):
    q=P-np.array(c,float)
    if R is not None: q=q@R
    r=np.array(r,float)*np.ones(3);k0=np.linalg.norm(q/r,axis=-1);k1=np.linalg.norm(q/(r*r),axis=-1)
    return k0*(k0-1)/np.maximum(k1,1e-9)
def box(P,c,h,rd=.01,R=None):
    q=P-np.array(c,float)
    if R is not None:q=q@R
    q=np.abs(q)-(np.array(h,float)-rd)
    return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-rd
def torus(P,c,R0,r,ax=2):
    q=P-np.array(c,float);i=[k for k in range(3) if k!=ax]
    return np.sqrt((np.sqrt(q[...,i[0]]**2+q[...,i[1]]**2)-R0)**2+q[...,ax]**2)-r
def su(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def ss(a,b,k): return -su(-a,b,k)       # a 에서 b 를 파냄
def si(a,b,k): return -su(-a,-b,k)
def U(*d):
    r=d[0]
    for x in d[1:]: r=np.minimum(r,x)
    return r
def rot(ax,deg):
    t=np.radians(deg);c,s=np.cos(t),np.sin(t)
    return {'x':np.array([[1,0,0],[0,c,-s],[0,s,c]]),'y':np.array([[c,0,s],[0,1,0],[-s,0,c]]),'z':np.array([[c,-s,0],[s,c,0],[0,0,1]])}[ax]
def sym(P): Q=P.copy();Q[...,0]=np.abs(Q[...,0]);return Q
def ssm(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def hexc(h): h=h.lstrip('#');return np.array([int(h[i:i+2],16)/255 for i in (0,2,4)])
H=hexc
def lin(c): c=np.asarray(c,float);return np.where(c>.04045,((c+.055)/1.055)**2.4,c/12.92)
def mesh(f,lo,hi,h):
    ax=[np.arange(l-h,u+2*h,h) for l,u in zip(lo,hi)]
    G=np.stack(np.meshgrid(*ax,indexing='ij'),-1).astype(np.float32);d=f(G)
    v,fc,n,_=measure.marching_cubes(d,0,spacing=(h,h,h));return v+np.array([a[0] for a in ax]),fc[:,::-1]
def grad(f,v,e=.002):
    g=np.stack([f(v+d)-f(v-d) for d in np.eye(3)*e],-1);return g/np.maximum(np.linalg.norm(g,axis=-1,keepdims=True),1e-9)

MATS={  # 이름: (거칠기, 금속, 빛남)
 'cloth':(.85,0,0),'skin':(.6,0,0),'gloss':(.28,0,0),'metal':(.38,1,0),'snow':(.92,0,0),'fur':(1,0,0),'ice':(.16,0,.12),'glow':(.5,0,.75),'wood':(.8,0,0)}
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def getmat(n):
    m=bpy.data.materials.get(n)
    if m:return m
    r,me,em=MATS[n];m=bpy.data.materials.new(n);m.use_nodes=True;nt=m.node_tree;b=nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value=r;b.inputs['Metallic'].default_value=me
    a=nt.nodes.new('ShaderNodeVertexColor');a.layer_name='Color';nt.links.new(a.outputs['Color'],b.inputs['Base Color'])
    if em:
        nt.links.new(a.outputs['Color'],b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value=em
    return m

import os
TQ=float(os.environ.get('TQ','.62'))
class Char:
    def __init__(s,name,J,scale=1):
        clear();s.name=name;s.J={k:(np.array(p,float)*scale,par) for k,(p,par) in J.items()};s.parts=[];s.sdfs=[];s.clips={};s.scale=scale
    def part(s,n,f,lo,hi,h,tris,col,mat='cloth',bones=None,flat=False,smooth=2,ao=True,pw=6,rigid=None,planar=False):
        k=s.scale;f0=f;f=(lambda P:k*f0(P/k)) if k!=1 else f0;tris=int(tris*TQ)
        v,fc=mesh(f,np.array(lo)*k,np.array(hi)*k,h*k)
        me=bpy.data.meshes.new(n);me.from_pydata(v.tolist(),[],fc.tolist());me.update();o=bpy.data.objects.new(n,me);bpy.context.scene.collection.objects.link(o)
        bpy.context.view_layer.objects.active=o
        if smooth:
            m=o.modifiers.new('s','SMOOTH');m.factor=.5;m.iterations=smooth;bpy.ops.object.modifier_apply(modifier='s')
        if planar:
            d=o.modifiers.new('p','DECIMATE');d.decimate_type='DISSOLVE';d.angle_limit=math.radians(planar);bpy.ops.object.modifier_apply(modifier='p')
            t=o.modifiers.new('t','TRIANGULATE');bpy.ops.object.modifier_apply(modifier='t')
        if tris<len(me.polygons) and not planar:
            d=o.modifiers.new('d','DECIMATE');d.ratio=tris/len(me.polygons);bpy.ops.object.modifier_apply(modifier='d')
        for p in me.polygons:p.use_smooth=not flat
        me.materials.append(getmat(mat))
        s.parts.append(dict(n=n,o=o,col=col,bones=bones,ao=ao,pw=pw,rigid=rigid,f=f));
        if ao:s.sdfs.append(f)
        print(' ',n,len(fc),'->',len(me.polygons),flush=True);return o
    def raw(s,n,v,fc,col,mat='gloss',bones=None,rigid=None,flat=False):
        me=bpy.data.meshes.new(n);me.from_pydata([tuple(map(float,np.array(x)*s.scale)) for x in v],[],[tuple(map(int,x)) for x in fc]);me.update();o=bpy.data.objects.new(n,me);bpy.context.scene.collection.objects.link(o)
        for p in me.polygons:p.use_smooth=not flat
        me.materials.append(getmat(mat));s.parts.append(dict(n=n,o=o,col=col,bones=bones,ao=False,pw=6,rigid=rigid,f=None));return o
    def whole(s,P): return U(*[f(P) for f in s.sdfs])
    def _paint(s):
        for p in s.parts:
            me=p['o'].data;N=len(me.vertices);v=np.zeros(N*3);me.vertices.foreach_get('co',v);v=v.reshape(-1,3)
            c=np.ones((N,4));col=p['col'];c[:,:3]=col(v) if callable(col) else np.asarray(col)
            c[:,:3]=lin(c[:,:3])
            if p['ao']:
                n=grad(p['f'],v);a=np.zeros(N);ws=0
                for d,w in ((.015,1.),(.04,.8),(.09,.6),(.18,.4)):
                    d*=s.scale;a+=w*np.clip(s.whole(v+n*d)/d,0,1);ws+=w
                a=a/ws;sky=.5+.5*n[:,2];a=(.38+.62*a)*(.82+.18*sky);c[:,:3]*=a[:,None]
            at=me.color_attributes.new('Color','FLOAT_COLOR','POINT');at.data.foreach_set('color',c.ravel())
    def _rig(s):
        J=s.J;ad=bpy.data.armatures.new('rig');arm=bpy.data.objects.new('rig',ad);bpy.context.scene.collection.objects.link(arm);bpy.context.view_layer.objects.active=arm
        bpy.ops.object.mode_set(mode='EDIT')
        for n,(p,par) in J.items():
            b=ad.edit_bones.new(n);b.head=p;b.tail=Vector(p)+Vector((0,0,.08*s.scale));b.roll=0
            if par:b.parent=ad.edit_bones[par]
        bpy.ops.object.mode_set(mode='OBJECT');s.arm=arm
        s.B=np.array(ad.bones[list(J)[0]].matrix_local)[:3,:3]
        kids={n:[k for k,(p,par) in J.items() if par==n] for n in J}
        def seg(n):
            a=J[n][0];ks=kids[n]
            if not ks:return a,a+V(0,0,1e-4)
            b=J[ks[0]][0] if len(ks)==1 else a+V(0,0,1e-4)
            return a,b
        for p in s.parts:
            o=p['o'];me=o.data;N=len(me.vertices);v=np.zeros(N*3);me.vertices.foreach_get('co',v);v=v.reshape(-1,3)
            if p['rigid']:W={p['rigid']:np.ones(N)}
            else:
                bl=p['bones'] or list(J);W={}
                for b in bl:
                    a,c=seg(b);d=cone(v,a,c,0);w=1/(d+.004*s.scale)**p['pw']
                    if b.endswith('.L'):w=w*ssm(-.015*s.scale,.015*s.scale,v[:,0])
                    if b.endswith('.R'):w=w*ssm(-.015*s.scale,.015*s.scale,-v[:,0])
                    W[b]=w
                M=np.stack(list(W.values()),1);th=np.sort(M,1)[:,-4] if M.shape[1]>4 else 0
                if M.shape[1]>4:M=np.where(M>=th[:,None],M,0)
                M=M/M.sum(1,keepdims=True);W=dict(zip(W,M.T))
            for b,w in W.items():
                idx=np.nonzero(w>.01)[0]
                if not len(idx):continue
                g=o.vertex_groups.new(name=b)
                for i in idx:g.add([int(i)],float(w[i]),'REPLACE')
        for o in bpy.data.objects:o.select_set(False)
        obs=[p['o'] for p in s.parts]
        for o in obs:o.select_set(True)
        bpy.context.view_layer.objects.active=obs[0];bpy.ops.object.join();body=obs[0];body.name=body.data.name=s.name
        body.parent=arm;md=body.modifiers.new('rig','ARMATURE');md.object=arm;s.body=body
    def pose(s,P):
        for pb in s.arm.pose.bones:
            r=P.get(pb.name,(0,0,0));R=rot('z',r[2])@rot('x',r[0])@rot('y',r[1]);B=s.B
            pb.rotation_mode='QUATERNION';pb.rotation_quaternion=Matrix((B.T@R@B).tolist()).to_quaternion()
            l=P.get(pb.name+'@');pb.location=Vector((B.T@(np.array(l,float)*s.scale)).tolist()) if l is not None else Vector((0,0,0))
            sc=P.get(pb.name+'*');pb.scale=Vector((sc,sc,sc)) if isinstance(sc,(int,float)) else (Vector((B.T@np.diag(sc)@B).diagonal()) if sc is not None else Vector((1,1,1)))
    def clip(s,n,L,f,loop=True): s.clips[n]=(L,f,loop)
    def build(s):
        s._paint();s._rig()
    def export(s,path,fps=30):
        arm=s.arm;arm.animation_data_create();bpy.context.scene.render.fps=fps
        for n,(L,f,loop) in s.clips.items():
            act=bpy.data.actions.new(n);arm.animation_data.action=act;N=max(1,round(L*fps));last={}
            for i in range(N+1):
                t=(i%N)/N*L if loop else i/N*L;s.pose(f(t))
                for pb in arm.pose.bones:
                    q=pb.rotation_quaternion.copy();lq=last.get(pb.name)
                    if lq is not None and q.dot(lq)<0:q.negate();pb.rotation_quaternion=q
                    last[pb.name]=q
                    pb.keyframe_insert('rotation_quaternion',frame=i);pb.keyframe_insert('location',frame=i);pb.keyframe_insert('scale',frame=i)
            arm.animation_data.action=None;tr=arm.animation_data.nla_tracks.new();tr.name=n;tr.strips.new(n,0,act)
        s.pose({})
        for o in bpy.data.objects:o.select_set(o in (arm,s.body))
        bpy.ops.export_scene.gltf(filepath=path,use_selection=True,export_animation_mode='NLA_TRACKS',export_optimize_animation_size=True,export_vertex_color='ACTIVE',export_materials='EXPORT',export_image_format='NONE',export_yup=True,export_tangents=False,export_force_sampling=True,export_draco_mesh_compression_enable=False)
        print(s.name,'tris',len(s.body.data.polygons),'verts',len(s.body.data.vertices),flush=True)
    def sheet(s,path,shots,res=(1500,560),samples=40,span=None):
        # shots: [(동작 이름, 시각, 보는 각도)], 한 줄로 늘어놓은 확인표
        sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=samples;sc.cycles.use_denoising=True;sc.view_settings.view_transform='Standard'
        sc.render.resolution_x,sc.render.resolution_y=res;sc.render.filepath=path;sc.render.image_settings.file_format='JPEG'
        v=np.array([p.co for p in s.body.data.vertices]);hh=v[:,2].max();w=span or max(np.ptp(v[:,0]),np.ptp(v[:,1]),hh*.7)*1.25
        w0=bpy.data.worlds.new('w');w0.use_nodes=True;w0.node_tree.nodes['Background'].inputs[0].default_value=(.55,.66,.9,1);w0.node_tree.nodes['Background'].inputs[1].default_value=.6;sc.world=w0
        l=bpy.data.lights.new('sun','SUN');l.energy=2.6;l.angle=.25;lo=bpy.data.objects.new('sun',l);lo.rotation_euler=(math.radians(52),0,math.radians(-35));sc.collection.objects.link(lo)
        gm=bpy.data.meshes.new('g');S=60;gm.from_pydata([(-S,-S,0),(S,-S,0),(S,S,0),(-S,S,0)],[],[(0,1,2,3)]);g=bpy.data.objects.new('g',gm);sc.collection.objects.link(g)
        m=bpy.data.materials.new('gm');m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.5,.6,.82,1);m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.9;gm.materials.append(m)
        n=len(shots);dups=[]
        for i,(cn,t,ang) in enumerate(shots):
            s.pose(s.clips[cn][1](t) if cn else {});bpy.context.view_layer.update()
            dg=bpy.context.evaluated_depsgraph_get();ev=s.body.evaluated_get(dg);me=bpy.data.meshes.new_from_object(ev);o=bpy.data.objects.new('d%d'%i,me);sc.collection.objects.link(o)
            o.matrix_world=Matrix.Translation(((i-(n-1)/2)*w,0,0))@Matrix.Rotation(math.radians(ang),4,'Z')@s.body.matrix_world;dups.append(o)
        s.body.hide_render=True;s.pose({})
        cam=bpy.data.cameras.new('c');cam.lens=85;co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co
        dist=n*w/ (36/85) *1.02;tgt=Vector((0,0,hh*.5));co.location=Vector((0,-dist*.96,hh*.5+dist*.26));co.rotation_euler=(tgt-co.location).to_track_quat('-Z','Y').to_euler()
        bpy.ops.render.render(write_still=True)
        for o in dups:bpy.data.objects.remove(o)
        bpy.data.objects.remove(g);bpy.data.objects.remove(lo);bpy.data.objects.remove(co);s.body.hide_render=False

# 두 발 캐릭터 뼈대 (왼쪽 +x, 앞 -y, 위 +z)
def biped(hip=.50,sp=.60,ch=.70,nk=.84,hd=.90,shw=.15,shz=.79,arm=(.16,.15),adeg=50,hipw=.085,kn=.28,an=.07,toe=.12,k=1):
    a=math.radians(adeg);d=V(math.sin(a),0,-math.cos(a))
    SH=V(shw,0,shz);EL=SH+d*arm[0];WR=EL+d*arm[1];HP=V(hipw,0,hip-.02);KN=V(hipw+.005,-.01,kn);AN=V(hipw+.01,.005,an)
    J={'root':(V(0,0,0),None),'hips':(V(0,0,hip),'root'),'spine':(V(0,0,sp),'hips'),'chest':(V(0,0,ch),'spine'),'neck':(V(0,0,nk),'chest'),'head':(V(0,0,hd),'neck')}
    for s,n in ((1,'L'),(-1,'R')):
        m=np.array([s,1,1])
        J['uarm.'+n]=(SH*m,'chest');J['farm.'+n]=(EL*m,'uarm.'+n);J['hand.'+n]=(WR*m,'farm.'+n)
        J['thigh.'+n]=(HP*m,'hips');J['shin.'+n]=(KN*m,'thigh.'+n);J['foot.'+n]=(AN*m,'shin.'+n)
    J={n:(p*k,par) for n,(p,par) in J.items()}
    return J,dict(SH=SH*k,EL=EL*k,WR=WR*k,HP=HP*k,KN=KN*k,AN=AN*k,D=d)
def disc(c,n,rx,rz,seg=18,dome=.25):
    # 납작한 볼록 원판(눈·단추 등). c 중심, n 바라보는 방향
    c=np.array(c,float);n=np.array(n,float);n/=np.linalg.norm(n);u=np.cross(n,(0,0,1));u/=np.linalg.norm(u);w=np.cross(u,n);v=[c+n*dome*min(rx,rz)];f=[]
    for r,k in ((.55,dome*.72),(1,0)):
        for j in range(seg):
            a=2*math.pi*j/seg;v.append(c+u*rx*r*math.cos(a)+w*rz*r*math.sin(a)+n*k*min(rx,rz))
    for j in range(seg):
        k=(j+1)%seg;f.append((0,1+j,1+k));f.append((1+j,1+seg+j,1+seg+k));f.append((1+j,1+seg+k,1+k))
    a,b,d=v[f[0][0]],v[f[0][1]],v[f[0][2]]
    if np.cross(b-a,d-a)@n<0:f=[(x,z,y) for x,y,z in f]
    return v,f
def surf(f,x,z,y0=-1.5,y1=0,n=1500):
    ys=np.linspace(y0,y1,n);d=f(np.stack([np.full_like(ys,x),ys,np.full_like(ys,z)],-1));return ys[np.argmax(d<0)]
def ondisc(f,x,z,rx,rz,lift=.004,seg=18,dome=.3):
    # 얼굴 면 위에 붙는 원판(눈 등)
    y=surf(f,x,z);p=V(x,y,z);n=grad(f,p[None])[0];return disc(p+n*lift,n,rx,rz,seg,dome)
def kf(t,keys):
    # keys [(시각, 값…)] 사이를 부드럽게 잇기
    ks=sorted(keys);
    if t<=ks[0][0]:return np.array(ks[0][1],float)
    for (a,x),(b,y) in zip(ks,ks[1:]):
        if t<=b:
            u=(t-a)/(b-a);u=u*u*(3-2*u);return np.array(x,float)*(1-u)+np.array(y,float)*u
    return np.array(ks[-1][1],float)
