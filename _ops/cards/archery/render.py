# 꺼낸 모양을 Blender(bpy)로 비춰 카드 그림을 만듦. 인자: 결과 png. 구도는 view.json
import bpy,os,json,base64,sys,math,numpy as np,bmesh,glob
from mathutils import Vector
TMP=os.environ.get('CARD_TMP','/tmp/archery-card')
D=json.load(open(TMP+'/dump.json'))
A=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'view.json')));out=os.path.abspath(sys.argv[1])
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
f=lambda s,t:np.frombuffer(base64.b64decode(s),t)
mats={}
def mat(e,vc):
    k=(e.get('tex'),tuple(e['color'] or ()),e['mat'],e.get('rough'),vc,tuple(e.get('rep') or ()))
    if k in mats:return mats[k]
    m=bpy.data.materials.new(e['mat'] or 'm');m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;b=n.get('Principled BSDF')
    c=(e['color'] or [1,1,1])+[1];src=None
    if e.get('tex'):
        t=n.new('ShaderNodeTexImage');t.image=bpy.data.images.load(f"{TMP}/tex_{e['tex']}.png",check_existing=True);t.extension='REPEAT';src=t.outputs[0]
    if vc:
        a=n.new('ShaderNodeVertexColor');a.layer_name='Col'
        if src:
            x=n.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=1;l.new(src,x.inputs[6]);l.new(a.outputs[0],x.inputs[7]);src=x.outputs[2]
        else:src=a.outputs[0]
        b.inputs['Subsurface Weight'].default_value=0
    elif src and c[:3]!=[1,1,1]:
        x=n.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=1;l.new(src,x.inputs[6]);x.inputs[7].default_value=c;src=x.outputs[2]
    if src:l.new(src,b.inputs['Base Color'])
    else:b.inputs['Base Color'].default_value=c
    b.inputs['Roughness'].default_value=e.get('rough') or .85
    b.inputs['Metallic'].default_value=min(.6,e.get('metal') or 0)
    if e['mat'] in('lamp','win','lantern'):b.inputs['Emission Color'].default_value=c;b.inputs['Emission Strength'].default_value=1.5
    mats[k]=m;return m
def add(e,keep=None,off=(0,0,0),rot=None):
    p=f(e['pos'],'f4').reshape(-1,3).copy();I=f(e['idx'],'u4').reshape(-1,3)
    if keep is not None:
        I=I[keep(p[I].mean(1))]
        if not len(I):return
    p=p+np.array(off)
    if rot:
        q=p-np.array(rot[1]);c_,s_=math.cos(rot[0]),math.sin(rot[0]);p=np.stack([q[:,0]*c_+q[:,2]*s_,q[:,1],-q[:,0]*s_+q[:,2]*c_],1)+np.array(rot[1])
    co=np.stack([p[:,0],-p[:,2],p[:,1]],1)
    me=bpy.data.meshes.new(e['name'] or 'm');me.from_pydata(co.tolist(),[],I.tolist());cor=I.reshape(-1)
    if len(me.loops)!=len(cor):print('loops differ',e['name'])
    if e.get('uv'):
        u=f(e['uv'],'f4').reshape(-1,2).copy();u=u*np.array(e.get('rep') or [1,1])
        if not e.get('flipY',True):u[:,1]=1-u[:,1]
        me.uv_layers.new(name='UV').data.foreach_set('uv',u[cor].ravel())
    vc='col' in e
    if vc:
        c=f(e['col'],'f4').reshape(-1,4).copy();c[:,:3]*=1.12;c[:,3]=1;c=c.clip(0,1)
        me.color_attributes.new('Col','FLOAT_COLOR','CORNER').data.foreach_set('color',c[cor].ravel())
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5);bm.to_mesh(me);bm.free()
    me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));me.set_sharp_from_angle(angle=math.radians(38))
    me.materials.append(mat(e,vc));o=bpy.data.objects.new(e['name'] or 'm',me);sc.collection.objects.link(o);return o
Lx=-1.25;near=lambda c:abs(c[:,0]-Lx)<1.2
Lnear=lambda c:(abs(c[:,0]-Lx)<1.2)&(c[:,2]<-45)
dz=A.get('tz',-7.5)+50
for e in D['out']:
    if e['type']=='Line':
        p=f(e['pos'],'f4').reshape(-1,3);p=p[f(e['idx'],'u4')]+np.array(A.get('off',{}).get(e['own'],(0,0,0)))
        cu=bpy.data.curves.new('str','CURVE');cu.dimensions='3D';cu.bevel_depth=.0022;s=cu.splines.new('POLY');s.points.add(len(p)-1)
        for q,z in zip(s.points,p):q.co=(z[0],-z[2],z[1],1)
        cu.materials.append(mat(dict(e,rough=.6),False));o=bpy.data.objects.new('str',cu);sc.collection.objects.link(o)
        if e['own'] in A.get('hide',[]):o.hide_render=True
        continue
    if e['mtype']=='ShaderMaterial':continue
    if e['n']==615 or e['n']==42:continue     # sky dome, old plane
    if e['own'] in A.get('hide',[]):continue
    if e['name'].startswith(tuple(A.get('skip',['\0']))):continue
    add(e,None,A.get('off',{}).get(e['own'],(0,0,0)))
    if e['name'].startswith('butts') or e['n']==58:add(e,Lnear,(A.get('tx',0),0,dz),(math.radians(A.get('rot',0)),(Lx+A.get('tx',0),0,dz-50)))
# grass blades
rg=np.random.default_rng(3);N=A.get("grass",110000);z=2-rg.random(N)**1.15*18;x=3-32*rg.random(N)**1.7
h=.035+rg.random(N)*.05;a=rg.random(N)*6.28;w=.006
V=np.zeros((N,3,3));dx=np.cos(a)*w;dy=np.sin(a)*w
V[:,0]=np.stack([x-dx,-z-dy,0*x],1);V[:,1]=np.stack([x+dx,-z+dy,0*x],1);V[:,2]=np.stack([x+rg.normal(0,.015,N),-z+rg.normal(0,.015,N),h],1)
me=bpy.data.meshes.new('gr');me.from_pydata(V.reshape(-1,3).tolist(),[],np.arange(N*3).reshape(-1,3).tolist())
m=bpy.data.materials.new('gr');m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(.10,.26,.035,1);b.inputs['Roughness'].default_value=.7;me.materials.append(m)
sc.collection.objects.link(bpy.data.objects.new('gr',me))
# world
W=bpy.data.worlds.new('w');sc.world=W;W.use_nodes=True;n=W.node_tree.nodes;l=W.node_tree.links
bg=n['Background'];tc=n.new('ShaderNodeTexCoord');sp=n.new('ShaderNodeSeparateXYZ');cr=n.new('ShaderNodeValToRGB');l.new(tc.outputs['Generated'],sp.inputs[0]);l.new(sp.outputs[2],cr.inputs[0]);l.new(cr.outputs[0],bg.inputs[0])
el=cr.color_ramp.elements;el[0].position=0;el[0].color=(1,.68,.42,1);el[1].position=.55;el[1].color=(.16,.36,.78,1);q=el.new(.16);q.color=(.72,.68,.72,1)
bg.inputs[1].default_value=A.get('amb',.9)
def sun(d,c,e,ang):
    L=bpy.data.lights.new('s','SUN');L.color=c;L.energy=e;L.angle=math.radians(ang);o=bpy.data.objects.new('s',L);sc.collection.objects.link(o);o.rotation_euler=Vector((d[0],-d[2],d[1])).to_track_quat('Z','Y').to_euler()
sun(A.get('sun',[5,5,3.5]),(1,.85,.66),A.get('se',3.6),4);
c=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',c);sc.collection.objects.link(o);sc.camera=o
P=lambda v:Vector((v[0],-v[2],v[1]))
o.location=P(A['pos']);o.rotation_euler=(P(A['look'])-P(A['pos'])).to_track_quat('-Z','Y').to_euler();c.angle=math.radians(A['fov']);c.clip_start=.02
if A.get('dof'):c.dof.use_dof=True;c.dof.focus_distance=(P(A['foc'])-P(A['pos'])).length;c.dof.aperture_fstop=A['dof']
r=sc.render;r.engine='CYCLES';sc.cycles.samples=A.get('spp',16);sc.cycles.use_denoising=True;sc.cycles.max_bounces=5
r.resolution_x,r.resolution_y=A.get('res',[900,480]);sc.view_settings.view_transform=A.get('vt','AgX')
try:sc.view_settings.look=A.get('lk','AgX - Medium High Contrast')
except Exception as x:print(x)
sc.view_settings.exposure=A.get('ex',0)
r.filepath=out;bpy.ops.render.render(write_still=True)
