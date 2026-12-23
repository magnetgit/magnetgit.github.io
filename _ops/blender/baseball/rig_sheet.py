exec(open('./rig.py').read())
import sys
# 자세 확인 그림: python rig_sheet.py clip t1,t2.. yawcam
from PIL import Image
im=[bpy.data.images.load('./out/man_nrm.png')]
for m in bpy.data.materials:
    nt=m.node_tree;b=nt.nodes['Principled BSDF']
    if m.name in('misc','skin'):
        a=nt.nodes.new('ShaderNodeVertexColor');a.layer_name='Color'
        x=nt.nodes.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=1;x.inputs[6].default_value=b.inputs['Base Color'].default_value;nt.links.new(a.outputs[0],x.inputs[7]);nt.links.new(x.outputs[2],b.inputs['Base Color'])
def cyl(a,b,ra,rb,n=14):
    v=[];f=[]
    for z,r in ((a,ra),(b,rb)):
        for j in range(n):t=2*math.pi*j/n;v.append((r*math.cos(t),r*math.sin(t),z))
    for j in range(n):k=(j+1)%n;f.append((j,k,n+k));f.append((j,n+k,n+j))
    return np.array(v),np.array(f)
v,f=cyl(0,.86,.014,.033);bat=add('batm',v,f,mat('w',(.8,.6,.35)));bat.parent=arm;bat.parent_type='BONE';bat.parent_bone='bat';bat.matrix_parent_inverse=Matrix.Identity(4)
bpy.context.view_layer.update();md=Matrix.Translation(Vector(REST['bat'][:3,3]));bat.matrix_world=md
me=bpy.data.meshes.new('g');me.from_pydata([(-3,-3,0),(3,-3,0),(3,3,0),(-3,3,0)],[],[(0,1,2,3)]);go=bpy.data.objects.new('g',me);bpy.context.scene.collection.objects.link(go);me.materials.append(mat('grass',(.45,.62,.4)))
s=bpy.context.scene;first=True;rows=[]
for spec in sys.argv[1:]:
    c,ts,cam=spec.split(':');ts=[float(x) for x in ts.split(',')];cx,cy,cz,ax,ay,az,ln=[float(x) for x in cam.split(',')]
    for n in('helmet','gear','glove','cap'):bpy.data.objects[n].hide_render=True
    B=c in('bidle','swing','bunt');bpy.data.objects['helmet' if B or c=='crouch' else 'cap'].hide_render=False;bpy.data.objects['glove'].hide_render=B or c in('run','cheer','sad','slide');bat.hide_render=not B;bpy.data.objects['gear'].hide_render=c!='crouch'
    row=[]
    for t in ts:
        apply(C[c][2](t),None);bpy.context.view_layer.update()
        if first:studio([((cx,cy,cz),(ax,ay,az),ln)],'/tmp/x.jpg',res=(330,400),samples=8);first=False
        else:
            co=s.camera;co.location=(cx,cy,cz);co.rotation_euler=(Vector((ax,ay,az))-Vector((cx,cy,cz))).to_track_quat('-Z','Y').to_euler();co.data.lens=ln;s.render.filepath='/tmp/shot0.png';bpy.ops.render.render(write_still=True)
        row.append(Image.open('/tmp/shot0.png').convert('RGB'))
    rows.append(row)
W=Image.new('RGB',(330*max(map(len,rows)),400*len(rows)))
for j,r in enumerate(rows):
    for i,x in enumerate(r):W.paste(x,(330*i,400*j))
W.save('./out/sheet.jpg',quality=88)
