import bpy,math,sys
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
items=sys.argv[sys.argv.index('--')+2:];out=sys.argv[sys.argv.index('--')+1]
sc=bpy.context.scene;x=0;gap=.25;tops=[]
for it in items:
    path,ang=it.split('@') if '@' in it else (it,'25');before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=path);new=[o for o in bpy.data.objects if o not in before]
    roots=[o for o in new if o.parent is None];e=bpy.data.objects.new('e',None);sc.collection.objects.link(e)
    for r in roots:r.parent=e
    e.rotation_euler=(0,0,math.radians(float(ang)));bpy.context.view_layer.update()
    lo=Vector((1e9,1e9,1e9));hi=-lo
    for o in new:
        if o.type=='MESH' and not o.find_armature() and len(new)>2:o.hide_render=True;continue
        if o.type=='MESH':
            ev=o.evaluated_get(bpy.context.evaluated_depsgraph_get());me=ev.to_mesh()
            for vv in list(me.vertices)[::7]:
                w=ev.matrix_world@vv.co;lo=Vector(map(min,lo,w));hi=Vector(map(max,hi,w))
            ev.to_mesh_clear()
    print('BB',it,[round(a,2) for a in lo],[round(a,2) for a in hi]);wd=hi.x-lo.x;e.location=(x+wd/2-(lo.x+hi.x)/2,0,-lo.z);x+=wd+gap;tops.append(hi.z-lo.z)
    for o in new:
        if o.type=='MESH':
            for m in o.data.materials:
                if m and m.use_nodes:
                    b=m.node_tree.nodes.get('Principled BSDF')
                    if b and not b.inputs['Base Color'].is_linked and o.data.color_attributes:
                        a=m.node_tree.nodes.new('ShaderNodeVertexColor');a.layer_name=o.data.color_attributes[0].name
W=x-gap;hh=max(tops)
sc.render.engine='CYCLES';sc.cycles.samples=40;sc.cycles.use_denoising=True;sc.view_settings.view_transform='Standard'
sc.render.resolution_x=2000;sc.render.resolution_y=int(2000*max(.3,min(.7,(hh*1.5)/W)));sc.render.filepath=out;sc.render.image_settings.file_format='JPEG'
w0=bpy.data.worlds.new('w');w0.use_nodes=True;w0.node_tree.nodes['Background'].inputs[0].default_value=(.55,.66,.9,1);w0.node_tree.nodes['Background'].inputs[1].default_value=.6;sc.world=w0
l=bpy.data.lights.new('sun','SUN');l.energy=2.6;l.angle=.25;lo_=bpy.data.objects.new('sun',l);lo_.rotation_euler=(math.radians(52),0,math.radians(-35));sc.collection.objects.link(lo_)
gm=bpy.data.meshes.new('g');S=60;gm.from_pydata([(-S,-S,0),(S,-S,0),(S,S,0),(-S,S,0)],[],[(0,1,2,3)]);g=bpy.data.objects.new('g',gm);sc.collection.objects.link(g)
m=bpy.data.materials.new('gm');m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.5,.6,.82,1);m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.9;gm.materials.append(m)
cam=bpy.data.cameras.new('c');cam.lens=85;co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co
dist=max(W,hh*1.5/max(.3,min(.7,(hh*1.5)/W)))/(36/85)*1.08;tgt=Vector((W/2,0,hh*.48));co.location=Vector((W/2,-dist*.96,hh*.48+dist*.22));co.rotation_euler=(tgt-co.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.render.render(write_still=True)
