# 무대와 재료. 앞서 claw.py 를 exec 한 뒤 부른다.
from bpy_extras.object_utils import world_to_camera_view as wcv
def mkmat(n,c,rough,metal,wear=0,emit=0,bump=0):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];L=lambda c:(*[((x+.055)/1.055)**2.4 for x in c],1)
    b.inputs['Base Color'].default_value=L(c);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
    if emit:b.inputs['Emission Color'].default_value=L(c);b.inputs['Emission Strength'].default_value=emit
    if wear:   # 모서리만 벗겨짐
        g=t.nodes.new('ShaderNodeNewGeometry');r=t.nodes.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.53;r.color_ramp.elements[1].position=.60
        nz=t.nodes.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=26;mu=t.nodes.new('ShaderNodeMath');mu.operation='MULTIPLY';mx=t.nodes.new('ShaderNodeMix');mx.data_type='RGBA'
        bv=t.nodes.new('ShaderNodeTexNoise');bv.inputs['Scale'].default_value=7;mm2=t.nodes.new('ShaderNodeMix');mm2.data_type='RGBA';mm2.inputs[6].default_value=L([x*.86 for x in c]);mm2.inputs[7].default_value=L([min(1,x*1.08) for x in c])
        t.links.new(bv.outputs[0],mm2.inputs[0]);t.links.new(g.outputs['Pointiness'],r.inputs[0]);t.links.new(r.outputs[0],mu.inputs[0]);t.links.new(nz.outputs[0],mu.inputs[1]);t.links.new(mu.outputs[0],mx.inputs[0])
        t.links.new(mm2.outputs[2],mx.inputs[6]);mx.inputs[7].default_value=L((.62,.62,.64));r.color_ramp.elements[0].position=.97;r.color_ramp.elements[1].position=1;t.links.new(mx.outputs[2],b.inputs['Base Color'])
    if bump:
        nz=t.nodes.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=60;bp=t.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=bump;bp.inputs['Distance'].default_value=.002;t.links.new(nz.outputs[0],bp.inputs['Height']);t.links.new(bp.outputs[0],b.inputs['Normal'])
    MAT[n]=m
def stage(samples=72):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mkmat('orange',(.86,.36,.08),.42,.1,wear=1);mkmat('frame',(.25,.26,.29),.48,.75,bump=.3);mkmat('gold',(.84,.63,.26),.3,.9);mkmat('steel',(.46,.48,.53),.35,.9);mkmat('dark',(.17,.17,.20),.45,.7,bump=.2)
    mkmat('chrome',(.86,.88,.92),.16,1);mkmat('blade',(.74,.76,.81),.27,.95);mkmat('rubber',(.10,.10,.11),.75,0);mkmat('glow',(1,.70,.28),.4,0,emit=2.2);mkmat('edge',(.90,.92,.95),.2,.95);mkmat('fur',(.93,.52,.18),.9,0)
    sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=samples;sc.cycles.use_denoising=True;sc.cycles.max_bounces=5;sc.render.film_transparent=True;sc.view_settings.view_transform='Filmic';sc.view_settings.look='High Contrast';sc.view_settings.exposure=.05
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.80,.86,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=.75
    for p,s,e,c in(((-1.6,1.8,2.6),1.5,70,(1,.95,.88)),((2.4,.4,1.6),1.8,42,(.85,.92,1)),((0,-2.6,1.8),1.6,15,(1,.9,.78)),((0,1.2,-2),2,14,(1,1,1))):
        l=bpy.data.lights.new('a','AREA');l.size=s;l.energy=e;l.color=c;o=bpy.data.objects.new('a',l);sc.collection.objects.link(o);o.location=p;o.rotation_euler=(V((0,0,0))-V(p)).to_track_quat('-Z','Y').to_euler()
    cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co;return sc,co
def shoot(sc,co,fn,d,t,w,h,scale=None,lens=70,dist=4,anc={},up=None):
    """d: 카메라가 있는 방향, t: 보는 점(mm). scale 을 주면 원근 없이(m)"""
    d=V(d).normalized();t=V(t)*mm;co.location=t+d*dist;co.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler();c=co.data
    if up:
        f=-d;r=f.cross(V(up)).normalized();u=r.cross(f);co.rotation_euler=Matrix((r,u,-f)).transposed().to_euler()
    if scale:c.type='ORTHO';c.ortho_scale=scale
    else:c.type='PERSP';c.lens=lens
    sc.render.resolution_x=w;sc.render.resolution_y=h;sc.render.filepath=fn;bpy.context.view_layer.update();bpy.ops.render.render(write_still=True)
    out={}
    for k,p in anc.items():
        if isinstance(p,str):o=OB[p][0];q=sum((o.matrix_world@V(b) for b in o.bound_box),V())/8
        elif len(p)==2:o=OB[p[0]][0];q=o.matrix_world@(V(p[1])*mm)
        else:q=V(p)*mm
        a=wcv(sc,co,q);out[k]=(round(a.x,4),round(1-a.y,4))
    return out
