import bpy,sys,math,mathutils
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n,c,r=.7,m=0):
    M=bpy.data.materials.get(n) or bpy.data.materials.new(n);M.use_nodes=True;b=M.node_tree.nodes['Principled BSDF'];lin=[((x+.055)/1.055)**2.4 if x>.04 else x/12.92 for x in c]
    b.inputs['Base Color'].default_value=(*lin,1);b.inputs['Roughness'].default_value=r;b.inputs['Metallic'].default_value=m;return M
def hexc(h): return tuple(int(h[i:i+2],16)/255 for i in (1,3,5))
def add(n,v,f,m,smooth=True):
    me=bpy.data.meshes.new(n);me.from_pydata(v.tolist(),[],f.tolist());me.update();o=bpy.data.objects.new(n,me);bpy.context.scene.collection.objects.link(o)
    if m:me.materials.append(m)
    if smooth:me.shade_smooth()
    return o
def studio(shots,path,res=(700,900),samples=24,bg=.75):
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=samples;s.cycles.use_denoising=True
    try:s.cycles.denoiser='OPENIMAGEDENOISE'
    except:pass
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(bg*.9,bg*.97,bg*1.08,1);w.node_tree.nodes['Background'].inputs[1].default_value=.7
    l=bpy.data.lights.new('s','SUN');l.energy=3.2;l.angle=.15;lo=bpy.data.objects.new('s',l);s.collection.objects.link(lo);lo.rotation_euler=(math.radians(48),0,math.radians(-35))
    s.view_settings.view_transform='Standard'
    s.render.resolution_x,s.render.resolution_y=res
    c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);s.collection.objects.link(co);s.camera=co
    ps=[]
    for i,(pos,at,lens) in enumerate(shots):
        co.location=pos;co.rotation_euler=(mathutils.Vector(at)-mathutils.Vector(pos)).to_track_quat('-Z','Y').to_euler();c.lens=lens
        p='/tmp/shot%d.png'%i;s.render.filepath=p;bpy.ops.render.render(write_still=True);ps.append(p)
    from PIL import Image
    im=[Image.open(p).convert('RGB') for p in ps];W=Image.new('RGB',(sum(i.width for i in im),im[0].height));x=0
    for i in im:W.paste(i,(x,0));x+=i.width
    W.save(path,quality=88)
