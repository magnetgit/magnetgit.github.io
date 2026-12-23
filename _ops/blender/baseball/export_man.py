exec(open('./rig.py').read())
FPS=60;bpy.context.scene.render.fps=FPS
for nm,rt in (('body',.27),('cap',.4),('helmet',.4),('gear',.4),('glove',.4)):
    o=bpy.data.objects[nm];q=o.copy();q.data=o.data.copy();q.name=nm+'lo';bpy.context.scene.collection.objects.link(q)
    for md in list(q.modifiers):q.modifiers.remove(md)
    d=q.modifiers.new('d','DECIMATE');d.ratio=rt;bpy.context.view_layer.objects.active=q;bpy.ops.object.modifier_apply(modifier='d');md=q.modifiers.new('rig','ARMATURE');md.object=arm;print(nm,len(q.data.polygons))
arm.animation_data_create()
info={}
for n,(L,loop,f) in C.items():
    act=bpy.data.actions.new(n);arm.animation_data.action=act;lastq.clear()
    st=1 if n in('swing','throw','slide') else 2
    N=round(L*FPS/st)
    for i in range(N+1):
        apply(f(min(L,i/N*L)if not loop else (i%N)/N*L),i*st)
    info[n]=L
    arm.animation_data.action=None
    tr=arm.animation_data.nla_tracks.new();tr.name=n;sp=tr.strips.new(n,0,act);tr.mute=False
for o in bpy.data.objects:o.select_set(o.type in('MESH','ARMATURE'))
for a in [o.data.attributes.get('part') for o in bpy.data.objects if o.type=='MESH']:pass
bpy.ops.export_scene.gltf(filepath='./out/player.glb',use_selection=True,export_animation_mode='NLA_TRACKS',export_optimize_animation_size=True,export_vertex_color='ACTIVE',export_materials='EXPORT',export_image_format='NONE',export_yup=True,export_tangents=False,export_force_sampling=True)
print(info)
