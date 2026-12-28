# Quaternius CC0 인물 13명 → 게임용 people.bin (머리·몸통·다리·발 조각, 뼈 24개, 색 자리 번호)
import bpy,os,json,struct,numpy as np
from mathutils import Vector
M="casual adventurer_b beach business farmer hoodie king_a punk_b worker_a".split();F="adventurer_a awoman_a awoman_b punk_a".split()
B=["Hips","Abdomen","Torso","Chest","Neck","Head","Shoulder.L","UpperArm.L","LowerArm.L","Wrist.L","Fing.L","Tip.L","Thumb.L","Shoulder.R","UpperArm.R","LowerArm.R","Wrist.R","Fing.R","Tip.R","Thumb.R","UpperLeg.L","LowerLeg.L","Foot.L","UpperLeg.R","LowerLeg.R","Foot.R"]
def core(n):
    if n in B:return n
    s=n[-2:]
    if n[:-3] in("Index","Middle","Ring","Pinky"):return ("Wrist" if n[-3]=="1" else "Fing" if n[-3]=="2" else "Tip")+s
    if n.startswith("Thumb"):return ("Wrist" if n[5]=="1" else "Thumb")+s
    if n.startswith("PT"):return "Foot"+s
    return "Hips"
LIM={"head":2600,"body":1300,"legs":760,"feet":420}
rigs={};parts=[];blob=bytearray()
def add(a):
    while len(blob)%4:blob.append(0)
    o=len(blob);blob.extend(a.tobytes());return o
for n in M+F:
    sex="m" if n in M else "f"
    before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=os.path.abspath(f"dl/pp/{n}.glb"))
    new=[o for o in bpy.data.objects if o not in before];arm=[o for o in new if o.type=="ARMATURE"][0]
    if arm.animation_data:arm.animation_data_clear()
    for pb in arm.pose.bones:pb.matrix_basis.identity()
    arm.data.pose_position="REST";bpy.context.view_layer.update()
    J=lambda b:arm.matrix_world @ arm.data.bones[b].head_local
    pos={}
    for b in B:
        s=b[-2:]
        if b[:4]=="Fing":p=sum((J(f+"2"+s) for f in("Index","Middle","Ring","Pinky")),Vector())/4
        elif b[:3]=="Tip":p=sum((J(f+"3"+s) for f in("Index","Middle","Ring","Pinky")),Vector())/4
        elif b[:5]=="Thumb":p=J("Thumb2"+s)
        else:p=J(b)
        pos[b]=(p.x,p.z,-p.y)
    if sex not in rigs:rigs[sex]=pos
    # 기본 자세 뼈 자리를 기준 뼈대에 겹치는 회전·이동(원본마다 놓인 방향이 다름)
    X=np.array([pos[b] for b in B]);Y=np.array([rigs[sex][b] for b in B]);cx,cy=X.mean(0),Y.mean(0)
    U,_,Vt=np.linalg.svd((X-cx).T @ (Y-cy));dd=np.sign(np.linalg.det(Vt.T @ U.T));R=Vt.T @ np.diag([1,1,dd]) @ U.T;tt=cy-R @ cx;dy=0
    err=float(np.abs((R @ X.T).T+tt-Y).max());print("##",n,"rig diff %.4f dy %.4f"%(err,dy))
    for o in [o for o in new if o.type=="MESH" and o.parent==arm]:
        nm=o.name.split(".")[0];
        if nm in("Pistol",):continue
        k="head" if "Head" in nm else "body" if "Body" in nm else "legs" if("Legs" in nm or "Pants" in nm) else "feet" if "Feet" in nm else "pack"
        for m in list(o.modifiers):o.modifiers.remove(m)
        o.data.calc_loop_triangles();t0=len(o.data.loop_triangles);lim=2000 if nm in("King_Body","Adventurer_Body") else LIM.get(k,700)
        # 끊긴 점을 합쳐야 줄일 때 틈이 안 생김
        bpy.context.view_layer.objects.active=o
        for x in bpy.context.selected_objects:x.select_set(False)
        o.select_set(True)
        if o.data.has_custom_normals:bpy.ops.mesh.customdata_custom_splitnormals_clear()
        w=o.modifiers.new("w","WELD");w.merge_threshold=1e-4/o.matrix_world.to_scale().x
        bpy.ops.object.modifier_apply(modifier="w")
        if nm=="Adventurer_Body" and sex=="f":   # 등에 멘 짐(돌돌 만 자리)은 뺌: 단상 뒤에 서면 어깨 뒤로 삐죽 보임
            import bmesh
            bm=bmesh.new();bm.from_mesh(o.data);seen=set();kill=[]
            for v0 in bm.verts:
                if v0 in seen:continue
                st=[v0];isl=[];seen.add(v0)
                while st:
                    a=st.pop();isl.append(a)
                    for e in a.link_edges:
                        b_=e.other_vert(a)
                        if b_ not in seen:seen.add(b_);st.append(b_)
                kill.append(isl)
            kill.sort(key=len);kill=[v for isl in kill[:-1] for v in isl]
            print("##   bag verts",len(kill),"of",len(bm.verts));bmesh.ops.delete(bm,geom=kill,context="VERTS");bm.to_mesh(o.data);bm.free()
        if t0>lim:
            d=o.modifiers.new("d","DECIMATE");d.ratio=lim/t0;d.use_symmetry=False;bpy.ops.object.modifier_apply(modifier="d")
        bpy.ops.object.shade_auto_smooth(angle=0.75) if False else None
        me=o.data;me.shade_smooth()
        me.set_sharp_from_angle(angle=0.8)
        me.calc_loop_triangles();mw=o.matrix_world;nmw=mw.to_3x3().inverted().transposed();vg=[g.name for g in o.vertex_groups]
        V={};P=[];N=[];C=[];JI=[];JW=[];I=[]
        cn=me.corner_normals
        mats=[s.material.name.split(".")[0] for s in o.material_slots]
        for t in me.loop_triangles:
            for li in t.loops:
                vi=me.loops[li].vertex_index;nv=(nmw @ cn[li].vector).normalized()
                nr=R @ np.array((nv.x,nv.z,-nv.y));q=tuple(int(round(a*127)) for a in nr);key=(vi,t.material_index,q)
                if key not in V:
                    V[key]=len(P);v=me.vertices[vi];p=mw @ v.co;P.append(tuple(R @ np.array((p.x,p.z,-p.y))+tt));N.append(q+(0,));C.append(t.material_index)
                    W={}
                    for g in v.groups:
                        if g.weight>.004:c=B.index(core(vg[g.group]));W[c]=W.get(c,0)+g.weight
                    L=sorted(W.items(),key=lambda x:-x[1])[:4] or [(0,1)];s=sum(x[1] for x in L);L=[(a,b/s) for a,b in L]+[(0,0)]*(4-len(L))
                    JI.append([a for a,b in L]);JW.append([round(b*255) for a,b in L])
                I.append(V[key])
        P=np.array(P,np.float32);q=np.round(P*8192).astype(np.int16)
        parts.append(dict(n=n,s=sex,k=k,v=len(P),i=len(I),mats=mats,p=add(q),q=add(np.array(N,np.int8)),c=add(np.array(C,np.uint8)),j=add(np.array(JI,np.uint8)),w=add(np.array(JW,np.uint8)),x=add(np.array(I,np.uint16)),lo=[round(float(x),3) for x in P.min(0)],hi=[round(float(x),3) for x in P.max(0)]))
        print("##  ",k,nm,t0,"->",len(I)//3,"v",len(P),mats,parts[-1]["lo"],parts[-1]["hi"])
    for o in new:bpy.data.objects.remove(o)
H=json.dumps(dict(bones=B,rigs={s:[[round(x,4) for x in r[b]] for b in B] for s,r in rigs.items()},parts=parts),separators=(",",":")).encode()
while len(H)%4:H+=b" "
open("out/people.bin","wb").write(struct.pack("<I",len(H))+H+blob);print("## bytes",len(H)+len(blob))
