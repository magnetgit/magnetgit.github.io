import sys
src=open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'ally_fly.py')).read();exec(src[:src.index("# ---------------------------------------------------------------\ndef glider")])
st=sys.argv[5] if len(sys.argv)>5 else 'idle'
# ── 재료: 붉은 통나무, 짙은 강철, 금빛 띠 (통나무 벽·화염 방사기와 같게)
def wood(n,c1,c2,s=(9,9,.9)):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=.62
    tc=t.nodes.new('ShaderNodeTexCoord');mp=t.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=s;oi=t.nodes.new('ShaderNodeObjectInfo')
    ad=t.nodes.new('ShaderNodeVectorMath');ad.operation='ADD';mu=t.nodes.new('ShaderNodeVectorMath');mu.operation='SCALE';mu.inputs[3].default_value=37
    cb=t.nodes.new('ShaderNodeCombineXYZ')
    for i in range(3):t.links.new(oi.outputs['Random'],cb.inputs[i])
    t.links.new(cb.outputs[0],mu.inputs[0]);t.links.new(tc.outputs['Object'],mp.inputs[0]);t.links.new(mp.outputs[0],ad.inputs[0]);t.links.new(mu.outputs[0],ad.inputs[1])
    n1=t.nodes.new('ShaderNodeTexNoise');n1.inputs['Detail'].default_value=6;n1.inputs['Distortion'].default_value=1.2;n1.inputs['Scale'].default_value=2.2;t.links.new(ad.outputs[0],n1.inputs['Vector'])
    r=t.nodes.new('ShaderNodeValToRGB');L=lambda c:(*[((x+.055)/1.055)**2.4 for x in c],1)
    r.color_ramp.elements[0].position=.36;r.color_ramp.elements[0].color=L(c1);r.color_ramp.elements[1].position=.62;r.color_ramp.elements[1].color=L(c2)
    t.links.new(n1.outputs[0],r.inputs[0]);t.links.new(r.outputs[0],b.inputs['Base Color'])
    bp=t.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.55;bp.inputs['Distance'].default_value=.02;t.links.new(n1.outputs[0],bp.inputs['Height']);t.links.new(bp.outputs[0],b.inputs['Normal']);return m
M['wood']=wood('w1',(.27,.11,.07),(.56,.28,.17));M['wood2']=wood('w2',(.36,.17,.10),(.66,.37,.22));M['pale']=wood('pale',(.72,.50,.28),(.90,.72,.46))
def ringsm():
    m=bpy.data.materials.new('end');m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=.7
    tc=t.nodes.new('ShaderNodeTexCoord');w=t.nodes.new('ShaderNodeTexWave');w.wave_type='RINGS';w.rings_direction='Z';w.inputs['Scale'].default_value=9;w.inputs['Distortion'].default_value=1.5;t.links.new(tc.outputs['Object'],w.inputs['Vector'])
    r=t.nodes.new('ShaderNodeValToRGB');r.color_ramp.elements[0].color=(.36,.16,.05,1);r.color_ramp.elements[1].color=(.66,.38,.16,1);t.links.new(w.outputs[0],r.inputs[0]);t.links.new(r.outputs[0],b.inputs['Base Color']);return m
M['end']=ringsm();M['gold']=mat('gold',(.84,.62,.24),.34,.85);M['dsteel']=mat('dst',(.27,.29,.34),.42,.7,bump=.25,scale=20);M['red']=mat('red',(.70,.16,.14),.8,bump=.3,scale=90);M['icon']=mat('icon',(1,.62,.2),.6,e=.7)
M['snow']=mat('snow2',(.90,.935,.98),.8,bump=.6,scale=7,var=.03);M['stone']=mat('stone',(.42,.44,.49),.8,bump=.6,scale=14,var=.25);M['dark']=mat('dark',(.10,.09,.10),.9)
def icem():
    m=bpy.data.materials.new('ice');m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=.34;b.inputs['Base Color'].default_value=(.32,.62,.80,1);b.inputs['Coat Weight'].default_value=.25
    tc=t.nodes.new('ShaderNodeTexCoord');v=t.nodes.new('ShaderNodeTexNoise');v.inputs['Scale'].default_value=2.2;v.inputs['Detail'].default_value=6;v.inputs['Distortion'].default_value=1.6;t.links.new(tc.outputs['Object'],v.inputs['Vector'])
    r=t.nodes.new('ShaderNodeValToRGB');e=r.color_ramp.elements;e[0].position=.38;e[0].color=(.07,.28,.48,1);e[1].position=.66;e[1].color=(.42,.72,.88,1);t.links.new(v.outputs[0],r.inputs[0]);t.links.new(r.outputs[0],b.inputs['Base Color']);return m
M['ice']=icem();M['frost']=mat('frost',(.62,.82,.95),.35,e=.12,var=.05);M['fnet']=mat('fnet',(.30,.58,.86),.5,e=.12,var=.05)
def crys():
    m=mat('crys',(.86,.96,1),.12,var=.05);b=m.node_tree.nodes['Principled BSDF'];b.inputs['Transmission Weight'].default_value=.35;b.inputs['Emission Color'].default_value=(.35,.65,.9,1);b.inputs['Emission Strength'].default_value=.10;return m
M['crys']=crys();M['blueg']=mat('blueg',(.35,.65,1),.3,e=2.2)
def flm(n,c,st_,p):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;t.nodes.clear();o=t.nodes.new('ShaderNodeOutputMaterial');e=t.nodes.new('ShaderNodeEmission');e.inputs[0].default_value=(*c,1);e.inputs[1].default_value=st_;tr=t.nodes.new('ShaderNodeBsdfTransparent');mx=t.nodes.new('ShaderNodeMixShader');lw=t.nodes.new('ShaderNodeLayerWeight');lw.inputs[0].default_value=.5;ma=t.nodes.new('ShaderNodeMath');ma.operation='MULTIPLY_ADD';ma.inputs[1].default_value=-p;ma.inputs[2].default_value=p
    t.links.new(lw.outputs['Facing'],ma.inputs[0]);t.links.new(ma.outputs[0],mx.inputs[0]);t.links.new(tr.outputs[0],mx.inputs[1]);t.links.new(e.outputs[0],mx.inputs[2]);t.links.new(mx.outputs[0],o.inputs[0]);return m
M['fb1']=flm('fb1',(.05,.20,1.0),2.2,.75);M['fb2']=flm('fb2',(.16,.55,1.0),3.5,.9);M['fb3']=flm('fb3',(.75,.93,1.0),5,1.0)
def shard(p,d,r,l,m='crys'):
    p,d=V(p),V(d).normalized();cyl(p,p+d*l*.62,r,m,r*.8,n=6,bev=.003);cyl(p+d*l*.615,p+d*l,r*.8,m,.004,n=6,bev=.002)
def cluster(p,k,h,r=.07):
    for i in range(k):
        a=U(0,6.28);q=U(0,.10);shard(V(p)+V((q*cos(a),q*sin(a),-.03)),(.45*cos(a),.45*sin(a),1),r*U(.6,1),h*U(.55,1.05))
M['white']=mat('white',(.97,.99,1),.5,e=.25)
U=random.uniform
def log(a,b,r,m='wood',ends=(1,1),n=18):
    a,b=V(a),V(b);d=b-a;L=d.length;S=max(3,int(L/.12));vs=[];fs=[];ph=U(0,9)
    for j in range(S+1):
        for i in range(n):
            q=2*pi*i/n;rr=r*(1+.045*sin(q*3+ph+j*.35)+.03*sin(j*1.3+ph)+.025*cos(q*5+ph))*(.93 if j in(0,S) else 1);vs.append((rr*cos(q),rr*sin(q),L*j/S))
    for j in range(S):fs+=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for i in range(n)]
    fs+=[tuple(range(n))[::-1],tuple(range(S*n,S*n+n))];o=new('log',vs,fs,m,.008);q=V((0,0,1)).rotation_difference(d);o.rotation_mode='QUATERNION';o.rotation_quaternion=q;o.location=a
    for k,p in((0,a),(1,b)):
        if ends[k]:
            u=d.normalized()*(1 if k else -1);cyl(p-u*.004,p+u*.006,r*.84,'end',bev=.002,n=n)
    return o
def spike(a,b,r,tip='pale',tl=.30,m='wood'):
    a,b=V(a),V(b);d=(b-a).normalized();c=b-d*tl;log(a,c,r,m,(1,0));o=cyl(c-d*.004,b,r*.93,tip,.008,n=12,bev=.004)
    if tip=='steel':cyl(c-d*.05,c+d*.03,r*1.12,'dsteel',n=16)
def plank(a,b,w,t,m='wood2',up=(0,0,1),bev=.010):
    a,b=V(a),V(b);d=b-a;L=d.length;z=d.normalized();x=V(up).cross(z);x=x.normalized() if x.length>1e-4 else V((1,0,0));y=z.cross(x);o=new('pl',[(sx*w/2,sy*t/2,sz*L) for sx in(-1,1) for sy in(-1,1) for sz in(0,1)],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],m,bev)
    o.matrix_world=Matrix.Translation(a)@Matrix((x,y,z)).transposed().to_4x4();return o
def splint(p,d,r,n=5):
    p,d=V(p),V(d).normalized()
    for i in range(n):
        q=d.orthogonal().normalized();q=Quaternion(d,i*2*pi/n+U(0,.5))@q;cyl(p+q*r*.5,p+q*r*U(.2,.7)+d*r*U(.9,2.4),r*.36,'pale',.004,n=5,bev=0)
def band(c,ax,r,w=.07,m='dsteel',riv=6):
    c,ax=V(c),V(ax).normalized();cyl(c-ax*w/2,c+ax*w/2,r,m,bev=.008);q=ax.orthogonal().normalized()
    for i in range(riv):ball(c+Quaternion(ax,i*2*pi/riv)@q*r,.014,'gold',seg=10)
def blob(c,rx,ry,h,m='snow',s=0,n=40,k=.13):
    vs=[];fs=[];R_=8;ph=[U(0,6) for _ in range(3)]
    f=lambda q:1+k*sin(2*q+ph[0])+k*.7*sin(3*q+ph[1])+k*.5*sin(5*q+ph[2])
    for j in range(R_+1):
        t=j/R_;z=h*(1-t**3)**.8-.006
        for i in range(n):q=2*pi*i/n;vs.append((rx*t*f(q)*cos(q),ry*t*f(q)*sin(q),z*(1+.10*sin(3*q+ph[0])*sin(t*6))))
    for j in range(R_):fs+=[(j*n+i,(j+1)*n+i,(j+1)*n+(i+1)%n,j*n+(i+1)%n) for i in range(n)]
    fs.append(tuple(range(n))) if 0 else None
    o=new('blob',vs,fs,m);o.location=c;o.rotation_euler=(0,0,s);return o
def cap(p,rx,ry,h=.06,rot=(0,0,0)):o=blob(p,rx,ry,h,k=.09,n=28);o.rotation_euler=rot;return o
def pebble(n,R0,R1):
    for _ in range(n):
        a=U(0,6.28);r=U(R0,R1);ball((r*cos(a),r*sin(a),.02),U(.018,.04),random.choice(['stone','dsteel','wood2']),.8,10)
def lantern(p,h=.0):
    L=V(p);cyl(L+V((0,0,.09)),L+V((0,0,.15)),.085,'dsteel',.025);cyl(L-V((0,0,.12)),L-V((0,0,.08)),.08,'dsteel');cyl(L-V((0,0,.08)),L+V((0,0,.09)),.055,'glass')
    ring(L+V((0,0,.17)),.022,.007,'dsteel',(0,1,0),16)
    for k in range(4):a=k*pi/2+.78;cyl(L+V((.066*cos(a),.066*sin(a),-.09)),L+V((.066*cos(a),.066*sin(a),.10)),.009,'gold')
def ICON(k):
    P=[]
    if k=='up':P=[[(0,.5),(.36,.08),(.13,.08),(.13,-.42),(-.13,-.42),(-.13,.08),(-.36,.08)]]
    if k=='tri':P=[[(x-.13,-.38),(x+.13,-.38),(x,.42+.0*x)] for x in(-.28,0,.28)]
    if k=='net':
        for i in(-1,0,1):
            w=.045
            for s in(1,-1):
                c=i*.27;P.append([(-.38,-.38*s+c-w),(.38,.38*s+c-w),(.38,.38*s+c+w),(-.38,-.38*s+c+w)][::s])
    if k=='ball':P=[[(.34*cos(a*pi/12),.05+.34*sin(a*pi/12)) for a in range(24)],[(-.45,-.46),(.45,-.46),(.45,-.36),(-.45,-.36)]]
    if k=='snow':
        for i in range(3):
            a=i*pi/3;c,s=cos(a),sin(a);R2=lambda x,y:(x*c-y*s,x*s+y*c);P.append([R2(-.045,-.45),R2(.045,-.45),R2(.045,.45),R2(-.045,.45)])
            for e in(1,-1):
                for u in(1,-1):P.append([R2(0,e*.22),R2(u*.16,e*.38),R2(u*.10,e*.42),R2(0,e*.32)])
    return P
def banner(p,w,h,icon,yaw=0,tilt=0):
    G=bpy.data.objects.new('G',None);sc.collection.objects.link(G);before=set(bpy.data.objects)
    cyl((-w*.62,0,0),(w*.62,0,0),.022,'wood2')
    for s in(-1,1):ball((s*w*.64,0,0),.038,'gold')
    f=lambda u,v:V(((u-.5)*w,.025*sin(v*5+u*2)*v-.03,-h*v+(.10*h*(abs(u-.5)*2) *0 -0)+(-.13*h*(1-abs(u-.5)*2) if v>.999 else 0)*-1))
    grid(f,14,16,lambda u,v:0,.014,['red'])
    for u in(.04,.96):tube([f(u,i/12)+V((0,-.012,0)) for i in range(13)],.008,'gold')
    s=w*.78
    for poly in ICON(icon):
        z0=-h*.46;vs=[];
        for q in poly:
            x,z=q[0]*s,z0+q[1]*s;v=-z/h;u=x/w+.5;vs.append((x,f(u,v).y-.016,z))
        new('ic',vs,[tuple(range(len(vs)))],'icon',0,False)
    for o in set(bpy.data.objects)-before:o.parent=G
    G.location=p;G.rotation_euler=(tilt,0,yaw);return G
def pole(p,h,r=.06,m='wood'):log(p,V(p)+V((0,0,h)),r,m,(1,0));q=V(p)+V((0,0,h));cyl(q,q+V((0,0,.05)),r*1.35,'gold');cyl(q+V((0,0,.05)),q+V((0,0,.17)),r*1.2,'gold',.01)
def mob(n,clip,t,pos,yaw,s=1,rx=0,ry=0,tint=None):
    P={'mb_owl':'/tmp/dev/owl/mb_owl.glb'}.get(n,f'/tmp/dev/mobs/{n}.glb');b0=set(bpy.data.objects);a0=set(bpy.data.actions)
    bpy.ops.import_scene.gltf(filepath=P);N=set(bpy.data.objects)-b0;arm=[o for o in N if o.type=='ARMATURE'][0]
    for o in list(N):
        if o.name.startswith('Icosphere'):N.discard(o);bpy.data.objects.remove(o,do_unlink=True)
    A=[a for a in set(bpy.data.actions)-a0 if a.name.split('.')[0]==clip][0]
    for o in N:
        ad=o.animation_data
        if ad:
            for k in list(ad.nla_tracks):ad.nla_tracks.remove(k)
    arm.animation_data_create();arm.animation_data.action=A
    if A.slots:arm.animation_data.action_slot=A.slots[0]
    fr=A.frame_range;sc.frame_set(int(fr[0]+(fr[1]-fr[0])*t));Pm={b.name:b.matrix_basis.copy() for b in arm.pose.bones};arm.animation_data_clear()
    for b in arm.pose.bones:b.matrix_basis=Pm[b.name]
    T=Matrix.Translation(pos)@Matrix.Rotation(yaw,4,'Z')@Matrix.Rotation(rx,4,'X')@Matrix.Rotation(ry,4,'Y')@Matrix.Scale(s,4)
    r=arm
    while r.parent:r=r.parent
    r.matrix_world=T@r.matrix_world;bpy.context.view_layer.update();return arm
NM=['rope']
def netg(f,nu,nv,r=.011,m=None):
    m=m or NM[0]
    for i in range(nu+1):tube([f(i/nu,j/24) for j in range(25)],r,m,res=2)
    for j in range(nv+1):tube([f(i/24,j/nv) for i in range(25)],r,m,res=2)
def crank(c,ax,r):
    ring(c,r,.022,'gold',ax,32);q=V((0,0,1)).rotation_difference(V(ax))
    for k in range(3):a=k*2*pi/3;d=q@V((cos(a),sin(a),0));cyl(V(c)-d*0,V(c)+d*r,.014,'dsteel')
    ball(c,.04,'gold');h=q@V((r*.9,0,0));cyl(V(c)+h,V(c)+h+V(ax)*.14,.022,'wood2')
FX=[]   # (종류, 자리, 크기)  그림에 얹을 부드러운 연기
# ───────────────────────── 1 공중 요격 터렛
def dart(p,d,s=1):
    p,d=V(p),V(d).normalized();cyl(p,p+d*.62*s,.026*s,'wood2');cyl(p+d*.60*s,p+d*.86*s,.058*s,'steel',.004,n=8);cyl(p+d*.56*s,p+d*.62*s,.05*s,'gold')
    q=d.orthogonal().normalized()
    for k in range(3):
        e=Quaternion(d,k*2*pi/3)@q;new('fin',[p+e*.02*s,p+d*.22*s+e*.02*s,p+d*.10*s+e*.13*s,p-d*.05*s+e*.13*s],[(0,1,2,3)],'red',0,False).modifiers.new('s','SOLIDIFY').thickness=.01
def aa():
    brk=st=='brk';act=st in('act','upact');upg=st.startswith('up')
    blob((0,0,0),1.12,1.0,.10);pebble(9,.7,1.05)
    L=[(.62*cos(a),.62*sin(a)) for a in(.5,.5+pi/2,.5+pi,.5+3*pi/2)]
    for i,(x,y) in enumerate(L):
        if brk and i==2:log((x*1.15,y*1.15,.10),(x*.25+.5,y*.25-.55,.13),.085);splint((x*.25+.5,y*.25-.55,.13),(1,-1,0),.08);continue
        log((x,y,.05),(x*.32,y*.32,.86),.088);cyl((x,y,.02),(x*.93,y*.93,.17),.125,'dsteel',.11)
    if upg:
        for i,(x,y) in enumerate(L):band((x*.66,y*.66,.46),(x*.68,y*.68,-.81),.112,.10,'gold')
        for i in range(4):a=V((*L[i],0))*.70;b=V((*L[(i+1)%4],0))*.70;a.z=b.z=.40;cyl(a,b,.026,'dsteel')
    G0=set(bpy.data.objects)
    cyl((0,0,.80),(0,0,.96),.33,'dsteel');cyl((0,0,.95),(0,0,1.02),.36,'gold')
    for k in range(8):a=k*pi/4;ball((.34*cos(a),.34*sin(a),.88),.022,'gold',seg=10)
    cyl((0,0,1.0),(0,0,1.18),.22,'dsteel')
    for s in(-1,1):plank((s*.30,.02,1.02),(s*.30,.02,1.52),.26,.07,'dsteel',(1,0,0),.02);cyl((s*.26,.02,1.48),(s*.37,.02,1.48),.12,'gold')
    e=R(56);d=V((0,-cos(e),sin(e)));u=V((0,sin(e),cos(e)));C=V((0,.02,1.48))
    bx=box(C-d*.05,(.46,.42,.46),'dsteel',.03,(0,0,0));bx.rotation_euler=(pi/2-e,0,0);
    b2=box(C-d*.05,(.50,.46,.10),'gold',.015);b2.rotation_euler=(pi/2-e,0,0)
    for i,(sx,sz) in enumerate(((-1,1),(1,1),(-1,-1),(1,-1))):
        o=C+V((sx*.125,0,0))+u*sz*.115
        cyl(o-d*.40,o+d*.62,.092,'dsteel');cyl(o+d*.56,o+d*.68,.112,'gold',.118);cyl(o+d*.675,o+d*.69,.085,'dark');cyl(o-d*.42,o-d*.34,.105,'gold');cyl(o+d*.10,o+d*.17,.104,'gold')
        if not(act and i in(0,3)) and not brk:
            p=o+d*.52;cyl(p,p+d*.24,.026,'wood2');cyl(p+d*.22,p+d*.44,.056,'steel',.004,n=8)
    if upg:
        for sx in(-1,1):
            c0=C+V((sx*.56,0,0));bb=box(c0-d*.02,(.24,.40,.40),'dsteel',.03);bb.rotation_euler=(pi/2-e,0,0);b3=box(c0-d*.02,(.27,.44,.08),'gold',.012);b3.rotation_euler=(pi/2-e,0,0)
            for sz in(-1,1):
                o=c0+u*sz*.112;cyl(o-d*.34,o+d*.50,.088,'dsteel');cyl(o+d*.44,o+d*.56,.108,'gold',.114);cyl(o+d*.555,o+d*.57,.082,'dark');cyl(o-d*.36,o-d*.28,.10,'gold')
                if not(act and sz>0):p=o+d*.42;cyl(p,p+d*.22,.026,'wood2');cyl(p+d*.20,p+d*.42,.056,'steel',.004,n=8)
            pl=box(c0+V((sx*.17,0,.0)),(.035,.34,.36),'dsteel',.02);pl.rotation_euler=(pi/2-e,0,0)
            for a1,b1 in((-.12,-.12),(.12,-.12),(-.12,.12),(.12,.12)):ball(c0+V((sx*.195,0,0))+d*a1+u*b1,.022,'gold',seg=10)
        ring((0,0,.90),.42,.035,'gold')
    # 둥근 조준기
    s0=C+u*.36+d*.30;cyl(C+u*.2+d*.30,s0-u*.0,.018,'dsteel');rc=s0+u*.17;ring(rc,.17,.018,'gold',d,40);ring(rc,.075,.010,'gold',d,28)
    for k in range(4):a=k*pi/2;q=V((cos(a),0,0))+u*sin(a);cyl(rc+q*.075,rc+q*.17,.009,'gold')
    crank((.45,.02,1.48),(1,0,0),.17)
    # 화살통
    cyl((-.40,.36,1.0),(-.48,.40,1.42),.13,'wood2',.15);cyl((-.2,.2,1.02),(-.40,.36,1.06),.04,'dsteel');
    cyl((-.41,.365,1.05),(-.42,.37,1.12),.145,'dsteel')
    for k in range(4):p=V((-.48+.05*cos(k*1.6),.40+.05*sin(k*1.6),1.28));dart(p+V((0,0,.42)),(-.05,.05,-1),.5) if 0 else (cyl(p,p+V((-.05,.03,.30)),.016,'wood2'),[new('f',[p+V((-.03,.02,.2)),p+V((-.05,.03,.34)),p+V((-.05+.07*cos(j*2.1),.03+.07*sin(j*2.1),.36)),p+V((-.03+.07*cos(j*2.1),.02+.07*sin(j*2.1),.24))],[(0,1,2,3)],'red',0,False) for j in range(3)])
    
    YAW=R(62)
    log((-.86,.50,0),(-.86,.50,1.95),.05) if 0 else log((-.98,.62,0),(-.98,.62,1.95),.05);banner((-.98,.58,1.93),.44,.62,'up',0,-R(9) if brk else 0)
    HG=[o for o in set(bpy.data.objects)-G0 if not o.parent and not (o.location-V((-.98,.6,o.location.z))).length<.12 and o.name[:1]!='G']
    Rz=Matrix.Rotation(YAW,4,'Z')
    if not brk:
        bpy.context.view_layer.update()
        for o in HG:o.matrix_world=Rz@o.matrix_world
        d=Rz.to_3x3()@d;u=Rz.to_3x3()@u;C=Rz.to_3x3()@C
    if brk:
        E=bpy.data.objects.new('E',None);sc.collection.objects.link(E)
        for o in HG:
            if not o.parent:o.parent=E
        E.location=(.12,-.40,-.12);E.rotation_euler=(R(26),R(-24),R(14));dart((-.75,-.7,.06),(.5,-1,.0),.8);dart((.85,-.55,.06),(1,.3,.0),.8);FX.append(('smoke',(.05,-.3,1.5),1))
        plank((-.9,.2,.06),(-.4,.55,.08),.12,.04)
    if act:
        for o,k in((C+Rz.to_3x3()@V((-.125,0,0))+u*.115,1.75),(C+Rz.to_3x3()@V((.125,0,0))-u*.115,1.05)):
            dart(o+d*k,d);tube([o+d*.75,o+d*(k-.05)],.012,'white')
        FX.append(('puff',tuple(C+d*.85),.55))
        if upg:
            for k,(p,yw,cl) in enumerate(((C+d*2.6+V((-.55,-.2,-1.75)),-20,'hit'),(C+d*2.7+V((.75,-.75,-2.45)),-50,'hit'),(C+d*3.0+V((1.2,.9,-1.7)),-40,'move'))):
                mob('mb_owl',cl,.35+.1*k,p,R(yw),.72);q=p+V((0,0,1.45));w_=(q-C).normalized();dart(q-w_*.95,w_,.85);tube([C+w_*.85,q-w_*1.0],.010,'white')
        else:mob('mb_owl','hit',.4,C+d*2.75+V((.0,0,-2.0)),R(-35),1.0)
        return dict(t=(.75,-.2,1.95),s=5.7)
    return dict(t=(0,-.05,1.18),s=3.3)
# ───────────────────────── 2 빙판
def ice():
    brk=st=='brk';act=st in('act','upact');upg=st.startswith('up')
    blob((0,0,-.02),1.62,1.42,.09);pebble(8,1.25,1.5)
    X,Y=1.22,1.0
    cs=[(-X,-Y),(X,-Y),(X,Y),(-X,Y)]
    if not brk:
        N=48;pts=[(X*.98*(abs(cos(a))**.35)*(1 if cos(a)>0 else -1),Y*.98*(abs(sin(a))**.35)*(1 if sin(a)>0 else -1),.115) for a in[2*pi*i/N for i in range(N)]]
        new('ice',pts,[tuple(range(N))],'ice',0,False)
        for k in range(5):
            x,y=U(-.9,.9),U(-.7,.7);a=U(0,3);L=U(.2,.45);tube([(x,y,.118),(x+L*cos(a)*.5,y+L*sin(a)*.5+.03,.118),(x+L*cos(a),y+L*sin(a),.118)],.006,'white')
    else:
        new('w',[(-X,-Y,.10),(X,-Y,.10),(X,Y,.10),(-X,Y,.10)],[(0,1,2,3)],'dark')
        random.seed(8)
        for i in range(5):
            for j in range(4):
                if (i,j) in((2,1),(3,2),(1,2)):continue
                x=-X+.24+i*.49;y=-Y+.25+j*.5;n=random.choice([4,5,5]);a0=U(0,2);p=[(U(.24,.31)*cos(a0+k*2*pi/n),U(.24,.31)*sin(a0+k*2*pi/n)) for k in range(n)]
                o=new('sh',[(a,b,z) for z in(0,.07) for a,b in p],[tuple(range(n))[::-1],tuple(range(n,2*n))]+[(k,(k+1)%n,n+(k+1)%n,n+k) for k in range(n)],'ice',.01,False);o.location=(x,y,.10);o.rotation_euler=(U(-.35,.35),U(-.35,.35),0)
    for i in range(4):
        a,b=V((*cs[i],.10)),V((*cs[(i+1)%4],.10));dd=(b-a).normalized()
        if brk and i==0:
            log(a,a.lerp(b,.38),.085);splint(a.lerp(b,.38),dd,.085);log(a.lerp(b,.60)+V((0,-.22,-.02)),b+V((.05,-.45,-.02)),.085);splint(a.lerp(b,.60)+V((0,-.22,-.02)),-dd,.085);continue
        log(a-dd*.12,b+dd*.12,.085)
        for t in(.25,.75):band(a.lerp(b,t),dd,.098,.07)
    for i,c in enumerate(cs):
        log((*c,0),(*c,.30),.10);cyl((*c,.29),(*c,.35),.12,'gold',.07);cap((*c,.34),.09,.09,.04)
    if upg:
        random.seed(12)
        for x,y in((-.75,-.55),(-.2,-.62),(.42,-.50),(.88,-.62),(-.85,.12),(-.28,.10),(.30,.22),(.86,.10),(-.60,.66),(.02,.70),(.62,.70)):cluster((x,y,.12),4,.56,.085)
        for i,c in enumerate(cs):
            a,b=V((*cs[i],.10)),V((*cs[(i+1)%4],.10));dd=(b-a).normalized();o_=V((dd.y,-dd.x,0))
            for t in(.12,.38,.62,.88):p=a.lerp(b,t);shard(p+o_*.05,o_+V((0,0,.55)),.045,.30,'steel');band(p,dd,.10,.05,'gold')
            lantern((c[0],c[1],.62));cyl((*c,.34),(*c,.48),.03,'dsteel')
    if upg:
        for n_ in M['ice'].node_tree.nodes:
            if n_.type=='VALTORGB':n_.color_ramp.elements[0].color=(.03,.16,.34,1);n_.color_ramp.elements[1].color=(.16,.42,.66,1)
    # 물통과 주둥이: 녹은 물을 흘려 다시 얼림
    B=V((-.72,1.32,0))
    if brk:
        cyl(B+V((-.1,.05,.24)),B+V((.62,.2,.24)),.25,'wood2');band(B+V((.02,.07,.24)),(.72,.15,0),.262);band(B+V((.5,.17,.24)),(.72,.15,0),.262)
    else:
        cyl(B,B+V((0,0,.78)),.27,'wood2',.27)
        for z in(.10,.40,.70):band(B+V((0,0,z)),(0,0,1),.285,.06)
        cyl(B+V((0,0,.78)),B+V((0,0,.80)),.24,'ice');cap(B+V((.05,.1,.79)),.16,.12,.06)
        tube([B+V((.1,-.22,.42)),B+V((.14,-.42,.44)),B+V((.16,-.50,.30))],.045,'gold');tube([B+V((.16,-.50,.28)),B+V((.17,-.52,.14))],.022,'ice')
    log((1.05,1.22,0),(1.05,1.22,1.42),.05);banner((1.05,1.18,1.40),.46,.66,'snow',0,-R(8) if brk else 0)
    if act:
        mob('mb_imp','down',.30,(-.35,-.25,.12),R(-60),1.0);mob('mb_imp','hit',.45,(.62,.28,.13),R(-100),1.0,R(-20),R(14))
        for o in((-.05,.0),(.2,.55)):
            for k in(0,.12):tube([(o[0]+1.0,o[1]+.35+k,.125),(o[0]+.6,o[1]+.22+k,.125),(o[0]+.1,o[1]-.05+k,.125)],.012,'white')
        FX.append(('puff',(-.75,-.55,.2),.45))
    return dict(t=(0,.1,.42 if not act else .5),s=4.15)
# ───────────────────────── 3 가시 울타리
def fence():
    brk=st=='brk';act=st in('act','upact');upg=st.startswith('up')
    blob((0,0,0),1.45,.88,.09);pebble(8,.9,1.2)
    random.seed(3);ax=V((1,0,0));Z=.66
    def trunk(x0,x1,z,e=(1,1)):log((x0,0,z),(x1,0,z),.125,'wood',e)
    n=6
    if not brk:
        trunk(-1.28,1.28,Z)
        for x in(-1.12,0,1.12):band((x,0,Z),ax,.145,.10)
        for i in range(n):
            x=-.95+i*.38;a=R(45)
            for s in(1,-1):
                d=V((0,-cos(a)*s,sin(a)));o=V((x+(.07*s),0,Z));lo=o-d*.90;hi=o+d*(1.02 if s>0 else .82)
                if i%3!=1 or 1:spike(lo,hi,.058,'steel' if s>0 else 'pale',.26)
            tube([(x-.05,-.10,Z+.10),(x+.05,-.15,Z),(x-.03,-.08,Z-.12),(x+.09,.1,Z-.08),(x+.07,.12,Z+.07),(x-.05,-.10,Z+.10)],.018,'rope')
        for s in(-1,1):cyl((s*1.28,0,Z),(s*1.36,0,Z),.135,'gold',.06)
        for x in(-.55,.2,.75):cap((x,.02,Z+.115),.17,.09,.05)
    else:
        log((-1.25,.05,.42),(-.18,-.05,.20),.125,'wood',(1,0));splint((-.18,-.05,.20),(1,-.1,-.2),.12,7);log((.25,.10,.14),(1.28,-.18,.34),.125,'wood',(0,1));splint((.25,.10,.14),(-1,.2,0),.12,7)
        band((-1.0,.03,.37),(1.07,-.1,-.22),.145,.10);band((1.02,-.11,.29),(1.03,-.28,.2),.145,.10)
        for x,a,s in((-1.0,40,1),(-.72,52,-1),(.95,38,1),(.68,60,-1)):
            d=V((U(-.2,.2),-cos(R(a))*s,sin(R(a)))).normalized();o=V((x,0,.34));spike(o-d*.45,o+d*.80,.058,'steel' if s>0 else 'pale',.26)
        for x,y,q in((-.5,-.75,.4),(.35,-.72,2.6),(.1,.55,.2),(-.1,-.45,1.1)):
            d=V((cos(q),sin(q),.02));spike(V((x,y,.07))-d*.0,V((x,y,.07))+d*.62,.055,'steel' if y<0 else 'pale',.24);splint((x,y,.07),-d,.055,4)
        FX.append(('smoke',(0,0,.45),.7))
    log((1.18,.42,0),(1.18,.42,1.62),.05);banner((1.18,.38,1.60),.44,.62,'tri',0,-R(10) if brk else 0)
    if not brk:log((-1.22,.40,0),(-1.22,.40,1.18),.055);cyl((-1.22,.40,1.18),(-1.22,.40,1.30),.07,'gold',.01);tube([(-1.22,.40,1.08),(-1.30,.18,1.14),(-1.30,.12,1.08)],.016,'dsteel');lantern((-1.30,.12,.90))
    if act:
        mob('mb_gnome','hit',.35,(-.30,-1.45,0),R(170),.92,R(-8));mob('mb_imp','hit',.5,(.78,-1.20,0),R(185),1.0,R(-14));FX.append(('puff',(-.25,-.95,.75),.4));FX.append(('puff',(.75,-.88,.7),.32))
        return dict(t=(0,-.45,.72),s=4.0)
    return dict(t=(0,0,.72),s=3.5)
# ───────────────────────── 4 그물 덫
def net():
    brk=st=='brk';act=st in('act','upact');upg=st.startswith('up');blob((0,0,-.02),1.5,1.32,.08);NM[0]='fnet' if upg else 'rope';pebble(7,1.1,1.4);S=.98
    C=[V((sx*S,sy*S,0)) for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1))]
    top=V((0,0,2.25))
    for i,c in enumerate(C):
        cyl(c,c+V((0,0,.16)),.17,'stone',.13);cyl(c+V((0,0,.15)),c+V((0,0,.21)),.12,'gold')
        o=V((c.x,c.y,0)).normalized()
        if brk and i in(0,2):
            log(c+V((0,0,.1)),c+o*.10+V((0,0,.62)),.062,'wood2',(1,0));splint(c+o*.10+V((0,0,.62)),o*.2+V((0,0,1)),.06);a=c+o*.25+V((.3,-.2,.06));q=V((-o.y,o.x,0));log(a,a+q*.9,.055,'wood2',(0,1));splint(a,-q,.055);continue
        if act:P=[c+V((0,0,.1)),c-o*.02+V((0,0,.8)),c-o*.18+V((0,0,1.5)),c-o*.62+V((0,0,2.05))]
        else:P=[c+V((0,0,.1)),c+o*.14+V((0,0,.55)),c+o*.40+V((0,0,.95)),c+o*.86+V((0,0,1.12))]   # 바깥으로 젖혀 둔 탄력대
        # 굵기가 줄어드는 휜 나무
        for a,b,r in zip([P[0],P[0].lerp(P[1],.5),P[1],P[1].lerp(P[2],.5),P[2],P[2].lerp(P[3],.5)],[0]*6,[0]*6):pass
        t=tube(P,.062,'wood2',res=5)
        for k,p in enumerate(t.data.splines[0].points):p.radius=1.15-.17*k
        if upg:
            for w_ in(.14,.36,.60):
                at=lambda w:P[0]*(1-w)**3+P[1]*(3*w*(1-w)**2)+P[2]*(3*w*w*(1-w))+P[3]*w**3   # 점 넷 = 3차 곡선
                p=at(w_);p2=at(min(1,w_+.08))-at(max(0,w_-.08));band(p.lerp(V((c.x,c.y,p.z)),0),p2,.092,.09,'gold' if w_==.36 else 'dsteel')
            cluster(c+o*.16+V((0,0,.02)),5,.42,.07);cluster(c-o*.05+V((.15,-.1,.02)),3,.30,.06)
        e=P[3];ball(e,.06,'gold')
        for k in(1,2):
            q=(P[k]+P[k]*0);dr=(P[k+1]-P[k-1]).normalized()
        if act:tube([e,e.lerp(top,.5)+V((0,0,-.04)),V((0,0,1.92))],.02,'rope')
        else:
            k=c*.90+V((0,0,.12));tube([e,e.lerp(k,.55)+V((0,0,-.02)),k],.018,'rope');ball(k,.045,'dsteel')
        if i in(1,3) and not brk:ball(e-V((0,0,.13)),.075,'gold',.95);ball(e-V((0,0,.21)),.022,'dsteel');tube([e,e-V((0,0,.08))],.008,'rope')
    if not act:
        f=lambda u,v:V(((u-.5)*2*S*.90,(v-.5)*2*S*.90,.115+.035*sin(u*9+v*4)*sin(v*11)))
        if brk:
            g=lambda a,b:(lambda u,v:f(a[0]+(a[1]-a[0])*u,b[0]+(b[1]-b[0])*v)+V((0,0,.05*sin(u*7)*v)));netg(g((0,.36),(0,1)),4,10);netg(g((.68,1),(0,.62)),3,6)
            for k in range(7):y=-.75+k*.24;tube([(-.27,y,.12),(-.15+U(0,.12),y+U(-.1,.1),.13),(-.02+U(0,.15),y+U(-.14,.14),.10)],.011,'rope')
        else:
            netg(f,10,10,.014);
            for a,b in(((0,0),(1,0)),((1,0),(1,1)),((1,1),(0,1)),((0,1),(0,0))):tube([f(a[0]+(b[0]-a[0])*i/12,a[1]+(b[1]-a[1])*i/12)+V((0,0,.012)) for i in range(13)],.026,NM[0])
            for u in(.25,.5,.75):
                for p in(f(u,0),f(u,1),f(0,u),f(1,u)):ball(p,.045,'dsteel',seg=14)
            if upg:
                random.seed(5)
                for k in range(16):u,v=U(.06,.94),U(.06,.94);shard(f(u,v),(U(-.5,.5),U(-.5,.5),1),.028,U(.10,.20))
            # 가운데 방아쇠판
            cyl((0,0,.10),(0,0,.145),.20,'wood2');ring((0,0,.145),.20,.018,'gold');[new('ic',[(x*.30,y*.30,.150) for x,y in q],[tuple(range(len(q)))],'icon',0,False) for q in ICON('net')]
    else:
        def f(u,v):
            a=2*pi*u;prof=[(0,.10),(.12,.40),(.35,.62),(.58,.60),(.78,.38),(.92,.12),(1,.05)]
            for i in range(6):
                if v<=prof[i+1][0]:break
            k=(v-prof[i][0])/(prof[i+1][0]-prof[i][0]);k=k*k*(3-2*k)*.5+k*.5;r=prof[i][1]+(prof[i+1][1]-prof[i][1])*k;return V((r*cos(a)*(1+.05*sin(3*a)),r*sin(a),.55+1.38*v))
        netg(f,12,7,.013);tube([f(i/24,.92) for i in range(24)],.03,NM[0],True);ball((0,0,1.96),.07,'gold')
        mob('mb_imp','hit',.4,(-.12,-.10,.66),R(-150),.82,R(-14),R(22));mob('mb_hare','hit',.5,(.20,.10,.80),R(140),.95,R(25),R(-30))
        if upg:
            for k in range(26):
                u=U(0,1);v=U(.08,.62);p=f(u,v);shard(p,(0,0,-1),.026,U(.12,.26))
        for k in range(8):a=k*pi/4+.2;ball((.5*cos(a),.5*sin(a),.13+.1*(k%3)),.03,'snow')
        FX.append(('puff',(0,0,.18),.7))
    b=(1.32,.55);log((*b,0),(*b,1.35),.05) if 0 else None
    log((0,1.30,0),(0,1.30,1.50),.05);banner((0,1.26,1.48),.44,.62,'net',0,-R(9) if brk else 0)
    return dict(t=(0,.0,.80 if not act else 1.05),s=4.9 if not act else 4.3)
# ───────────────────────── 5 눈덩이 굴림대
def roller():
    brk=st=='brk';act=st in('act','upact');upg=st.startswith('up');blob((0,.25,-.02),1.18,1.62,.09);pebble(8,1.0,1.3)
    W_=.58;A=V((0,1.35,1.36));B=V((0,-.98,.20))
    f=lambda t:A.lerp(B,t)+V((0,0,-.18*sin(pi*t)))
    d=(B-A).normalized();up=V((0,-d.z,d.y));up=up if up.z>0 else -up
    seg=[(i/9,(i+1)/9) for i in range(9)]
    for i,(a,b) in enumerate(seg):
        if brk and i in(4,5):
            continue
        dz=V((0,0,-.42)) if brk and i>5 else V((0,0,0))
        for x in(-.38,-.13,.13,.38):plank(f(a)+V((x,0,0))+dz,f(b)+V((x,0,0))+dz,.24,.05,'wood2' if x in(-.38,.13) else 'wood',up)
    for s in(-1,1):
        if brk:
            log(f(0)+V((s*W_,0,.10)),f(.44)+V((s*W_,0,.10)),.075,'wood',(1,0));splint(f(.44)+V((s*W_,0,.10)),d,.075);log(f(.66)+V((s*W_,0,-.32)),f(1)+V((s*W_,-.05,-.12)),.075,'wood',(0,1));splint(f(.66)+V((s*W_,0,-.32)),-d,.075)
        else:
            for a,b in((0,.5),(.5,1)):log(f(a)+V((s*W_,0,.10)),f(b)+V((s*W_,0,.10)),.075,'wood',(a==0,b==1))
            for t in(.06,.5,.94):band(f(t)+V((s*W_,0,.10)),d,.09,.08)
        # 받침대
        for t,l in((.02,1),(.42,1),(.72,1)):
            p=f(t)+V((s*W_,0,.02))
            if brk and t>.3:
                if s>0 and t<.5:log((p.x+.1,p.y-.5,.09),(p.x+.35,p.y+.35,.09),.07)
                continue
            log((s*(W_+.10*l),p.y,0),p,.075,'wood',(1,0));cyl((s*(W_+.10*l),p.y,0),(s*(W_+.09*l),p.y,.13),.115,'dsteel',.10)
    log((-.72,1.32,.48),(.72,1.32,.48),.055);
    if not brk:tube([(-.66,1.30,.10),(.62,1.34,1.2)],.035,'wood2',poly=True);log((-.72,.42,.42),(.72,.42,.42),.05)
    # 위쪽 문틀과 걸쇠
    for s in(-1,1):log((s*.60,1.02,1.18),(s*.60,1.02,2.02),.07);cyl((s*.60,1.02,2.02),(s*.60,1.02,2.14),.09,'gold',.015)
    log((-.78,1.02,1.86),(.78,1.02,1.86),.07);band((-.45,1.02,1.86),(1,0,0),.085);band((.45,1.02,1.86),(1,0,0),.085);cap((0,1.02,1.92),.35,.07,.05)
    if not brk:crank((.80,1.02,1.62),(1,0,0),.20)
    banner((0,.93,1.84),.40,.44 if not act else .44,'ball',0,R(12) if brk else 0) if 0 else banner((.98,.55,1.72),.42,.60,'ball') ;log((.98,.60,0),(.98,.60,1.74),.045)
    lantern((-.60,.88,1.62));tube([(-.60,1.02,1.86),(-.60,.88,1.84),(-.60,.88,1.79)],.012,'dsteel')
    if upg:
        for s in(-1,1):
            for t in(.02,.28,.72,.98):band(f(t)+V((s*W_,0,.10)),d,.098,.09,'gold')
            for a,b in((.04,.5),(.5,.96)):plank(f(a)+V((s*(W_-.115),0,.15)),f(b)+V((s*(W_-.115),0,.15)),.05,.13,'dsteel',up)
            plank((s*.70,1.33,.12),(s*.70,.42,.62),.09,.05,'dsteel',(1,0,0));
            box((s*.60,1.02,1.42),(.20,.20,.12),'gold',.015)
        for t in(.2,.55,.85):plank(f(t)+V((-.5,0,.028)),f(t)+V((.5,0,.028)),.09,.03,'dsteel',up)
        for x,y in((-.98,-.35),(-1.02,.02)):
            cyl((x,y,0),(x,y,.40),.17,'red',.17);band((x,y,.09),(0,0,1),.182,.05,'gold');band((x,y,.31),(0,0,1),.182,.05,'gold');tube([(x,y,.40),(x+.03,y,.48),(x+.10,y,.52)],.012,'rope');ball((x+.10,y,.52),.022,'amber',seg=12)
    def bomb2(p,r):
        sb(p,r);p=V(p)
        for ax_ in((1,0,.15),(.1,.35,1)):ring(p,r*1.015,.030,'dsteel',ax_,64)
        for v in((-.45,-.62,.62),(.55,-.65,.45),(-.1,-.55,.85),(-.8,-.2,.45),(0,-1,.1)):
            v=V(v).normalized();cyl(p+v*r*.92,p+v*r*1.10,.075,'red');cyl(p+v*r*1.08,p+v*r*1.13,.085,'gold',.07);ball(p+v*r*1.16,.026,'amber',seg=12)
    def sb(p,r):
        ball(p,r,'snow',seg=40)
        for k in range(9):
            v=V((U(-1,1),U(-1,1),U(-.6,1))).normalized();blob_=ball(V(p)+v*r*.9,r*.22,'snow',seg=14)
    if not act:
        if brk:sb((-.95,-.75,.26),.30);cap((.35,-1.25,.02),.35,.25,.14);cap((.05,-1.0,.02),.22,.18,.12)
        else:(bomb2(f(.25)+up*.56+V((0,0,.03)),.54) if upg else sb(f(.24)+up*.42,.40));sb(f(.02)+up*.30+V((0,.12,.02)),.30);plank(f(.40)+V((-.5,0,.18)),f(.40)+V((.5,0,.18)),.10,.05,'dsteel');cyl(f(.40)+V((.5,0,.18)),f(.40)+V((.74,0,.32)),.02,'gold')
    if not brk:sb((-1.0,1.05,.25),.27);sb((-1.02,.55,.20),.20)
    if act:
        if upg:
            random.seed(9);c_=V((0,-2.75,.55))
            for k in range(34):
                v=V((U(-1,1),U(-1,1),U(-.15,1))).normalized();p=c_+v*U(.35,1.25);p.z=max(p.z,.10);ball(p,U(.07,.24)*(1.15-(p-c_).length*.35),'snow',seg=18)
            for k in range(5):v=V((U(-1,1),U(-1,1),U(.2,1))).normalized();p=c_+v*U(.7,1.15);tube([p+v.orthogonal().normalized()*.2,p+v*.10,p-v.orthogonal().normalized()*.2],.028,'dsteel')
            bomb2(f(.12)+up*.50,.46)
        else:sb((0,-2.35,.66),.66);sb(f(.03)+up*.32,.31)
        new('trk',[(-.42,-1.0,.012),(.42,-1.0,.012),(.56,-2.4,.012),(-.56,-2.4,.012)],[(0,1,2,3)],'snow')
        if upg:
            for n_,p,a,b,c2 in(('mb_imp',(-1.0,-2.5,.55),150,30,40),('mb_imp',(1.15,-2.9,.6),-40,-35,-30),('mb_hare',(.15,-3.75,.55),60,25,35),('mb_imp',(-.55,-3.7,.25),190,40,0)):mob(n_,'hit',.5,p,R(a),1.0,R(b),R(c2))
            for p,k in(((0,-2.75,.5),2.0),((-.5,-2.5,.8),1.3),((.55,-2.9,.85),1.3),((0,-3.0,.15),2.0)):FX.append(('puff',p,k))
            return dict(t=(.1,-1.15,.85),s=5.6)
        mob('mb_imp','down',.45,(-.62,-3.25,.0),R(150),1.0);mob('mb_imp','move',.3,(.45,-3.75,0),R(0),1.0,R(10));mob('mb_hare','hit',.4,(.92,-2.75,.25),R(60),1.0,R(20),R(25))
        FX.append(('puff',(0,-2.0,.15),.8));FX.append(('puff',(.4,-2.75,.2),.5));return dict(t=(.1,-1.15,.75),s=5.3)
    if brk:FX.append(('smoke',(0,.1,.7),.8))
    return dict(t=(0,.15,.95),s=3.9)
def flame():
    act=st in('act','upact');upg=st.startswith('up');b0=set(bpy.data.objects);a0=set(bpy.data.actions)
    bpy.ops.import_scene.gltf(filepath='/tmp/dev/ab/tw_flame.glb');N=set(bpy.data.objects)-b0;arm=[o for o in N if o.type=='ARMATURE'][0];me=[o for o in N if o.name.startswith('tw_flame') and o.type=='MESH'][0]
    for o in N:
        if o.name.startswith('Icosphere'):bpy.data.objects.remove(o,do_unlink=True)
    ad=arm.animation_data
    for k in list(ad.nla_tracks):ad.nla_tracks.remove(k)
    A=[a for a in set(bpy.data.actions)-a0 if a.name.split('.')[0]=='idle'][0];ad.action=A
    if A.slots:ad.action_slot=A.slots[0]
    sc.frame_set(5);bpy.context.view_layer.update();blob((0,-.1,-.01),1.15,1.1,.08);pebble(6,.8,1.1);random.seed(2)
    if upg:
        gi={me.vertex_groups[n].index for n in('fl0','fl1','fl2') if n in me.vertex_groups};me.data.materials.append(M['fb3']);k=len(me.data.materials)-1
        for p in me.data.polygons:
            if all(any(g.group in gi and g.weight>.5 for g in me.data.vertices[v].groups) for v in p.vertices):p.material_index=k
        me.data.materials.append(M['fb2'])
        for p in me.data.polygons:
            if p.material_index==1 and p.center.y<-.6:p.material_index=k+1
        for k2,(rr,ln) in enumerate(((.16,.34),(.10,.26))):
            o=ball((0,-1.02,1.12),rr,'fb2' if k2==0 else 'fb3');o.scale=(1,ln/rr*.6,1)
        # 큰 나팔 테, 공기 구멍, 등에 진 쌍둥이 통
        ax_=V((0,-1,0));cyl((0,-1.12,1.12),(0,-1.24,1.12),.44,'gold',.47) if 0 else None
        ring((0,-1.15,1.12),.44,.055,'gold',(0,1,0),56);ring((0,-1.05,1.12),.455,.03,'dsteel',(0,1,0),56)
        for k in range(8):a=k*pi/4+pi/8;p=V((.46*cos(a),-1.08,1.12+.46*sin(a)));q=V((.45*cos(a),.9,.45*sin(a)));cyl(p,p+q*.20,.05,'dsteel',.04);cyl(p+q*.18,p+q*.23,.052,'gold')
        for s in(-1,1):
            p=V((s*.52,.30,.98));cyl(p-V((0,0,.34)),p+V((0,0,.34)),.17,'dsteel');ball(p+V((0,0,.34)),.17,'dsteel',.7);ball(p-V((0,0,.34)),.17,'dsteel',.7)
            for z in(-.22,.22):band(p+V((0,0,z)),(0,0,1),.182,.07,'gold')
            cyl(p+V((0,0,.44)),p+V((0,0,.54)),.05,'gold');tube([p+V((0,0,.52)),p+V((-s*.05,-.12,.64)),p+V((-s*.18,-.30,.50)),p+V((-s*.22,-.45,.38))],.035,'leather')
            w2=box(p+V((s*.165,-.06,0)),(.02,.07,.26),'fb3',.004);w2.data.materials[0]=M['blueg']
    if act:
        P0=V((0,-1.15,1.12));random.seed(4)
        def jet(L,r0,r1,m,n,dz=0):
            def f(u,v):
                a=2*pi*u;r=(r0+(r1-r0)*v**.8)*(1-max(0,v-.62)**1.6*3.6);r=max(.01,r)*(1+.20*sin(3*a+v*13+n)*v+.12*sin(7*a-v*17+n)*v);return P0+V((r*cos(a),-L*v*(1+.10*sin(4*a+n)*v),r*sin(a)*.85+.10*v*v-.35*v*v+dz))
            grid(f,48,40,lambda u,v:0,0,[m])
        FX.append(('flame0',(0,-1.12,1.12),.36));FX.append(('flame1',(.12,-3.75,.98),.95))
        l=bpy.data.lights.new('b','POINT');l.energy=160;l.color=(.3,.55,1);l.shadow_soft_size=.6;o=bpy.data.objects.new('b',l);sc.collection.objects.link(o);o.location=P0+V((-.4,-1.6,.9))
        mob('mb_golem','hit',.4,(.15,-4.15,0),R(175),.78,R(-6));
        for k in range(12):a=U(0,6.28);r=U(.3,.9);ball((.15+r*cos(a),-3.75+r*sin(a)*.6,.03),U(.04,.10),'crys',.5,14)
        for k in range(7):shard((.15+U(-.8,.8),-3.6+U(-.5,.3),U(.2,1.4)),(U(-1,1),U(-1,1),U(-.4,1)),.05,.18)
        FX.append(('puff',(.15,-3.7,1.5),1.0));return dict(t=(0,-1.75,1.0),s=6.0)
    return dict(t=(0,-.15,1.10),s=3.9)
def wall():
    P0=mob.__defaults__
    b0=set(bpy.data.objects);a0=set(bpy.data.actions)
    bpy.ops.import_scene.gltf(filepath='/tmp/dev/ab/tw_log.glb');N=set(bpy.data.objects)-b0;arm=[o for o in N if o.type=='ARMATURE'][0]
    for o in N:
        if o.name.startswith('Icosphere'):bpy.data.objects.remove(o,do_unlink=True)
    ad=arm.animation_data
    for k in list(ad.nla_tracks):ad.nla_tracks.remove(k)
    A=[a for a in set(bpy.data.actions)-a0 if a.name.split('.')[0]==('break' if st=='brk' else 'idle')][0];ad.action=A
    if A.slots:ad.action_slot=A.slots[0]
    sc.frame_set(52 if st=='brk' else 5);bpy.context.view_layer.update()
    random.seed(6)
    if st=='idle':return dict(t=(0,-.1,.98),s=4.7)
    if st=='brk':
        for x,y,q,l in((-.9,-.95,.5,.85),(.25,-1.05,2.7,.7),(1.15,-.7,1.2,.8),(-.2,.85,.15,.75),(-1.45,.35,2.2,.6)):
            d=V((cos(q),sin(q),.05));spike(V((x,y,.08)),V((x,y,.08))+d*l,.066,'steel' if y<0 else 'pale',.28);splint((x,y,.08),-d,.066,5)
        o=V((-.45,0,.25));d=V((.15,-.62,.78)).normalized();spike(o-d*.2,o+d*1.05,.068,'steel',.30);o=V((.62,.05,.22));d=V((-.1,.5,.85)).normalized();spike(o-d*.2,o+d*.85,.068,'pale',.30)
        plank((.0,-.72,.05),(.55,-.86,.07),.34,.05,'dsteel');FX.append(('smoke',(.1,0,.5),.9));return dict(t=(0,-.05,.62),s=4.7)
    Zc=1.70
    for i in range(5):
        x=-.98+i*.49
        for sg in(1,-1):
            a=R(52);d=V((0,-cos(a)*sg,sin(a)));o=V((x+.075*sg,0,Zc));spike(o-d*(.98 if sg>0 else 1.0),o+d*(1.0 if sg>0 else .78),.068,'steel' if sg>0 else 'pale',.32)
        tube([(x-.10,-.12,Zc+.10),(x+.02,-.17,Zc),(x+.12,-.10,Zc-.10),(x+.12,.10,Zc-.08),(x,.17,Zc),(x-.10,.12,Zc+.10)],.022,'rope',True)
    # 못 박은 강철 덧띠: 벽 앞, 가운데
    for z,m in((1.10,'dsteel'),):
        box((0,-.36,z),(2.55,.07,.20),m,.015)
        for i in range(6):
            x=-1.12+i*.448;ball((x,-.40,z+.055),.024,'gold',seg=12);ball((x,-.40,z-.055),.024,'gold',seg=12)
        for i in range(5):
            x=-.90+i*.45;cyl((x,-.38,z),(x,-.46,z),.085,'gold',.07);cyl((x,-.45,z),(x,-.86,z-.05),.062,'steel',.004,n=12,bev=.003)
    box((0,-.40,1.13),(.01,.01,.01),'dsteel',0)
    for s in(-1,1):
        cyl((s*1.40,-.40,1.10),(s*1.40,-.30,1.10),.15,'dsteel');cyl((s*1.40,-.43,1.10),(s*1.40,-.39,1.10),.08,'gold')
    if st=='upact':
        mob('mb_gnome','hit',.35,(-.42,-1.62,0),R(170),1.0,R(-8));mob('mb_imp','hit',.5,(.85,-1.45,0),R(185),1.0,R(-14));mob('mb_imp','down',.35,(1.7,-1.75,0),R(150),1.0)
        FX.append(('puff',(-.35,-1.0,.95),.42));FX.append(('puff',(.8,-.95,.85),.34));return dict(t=(.1,-.45,1.02),s=5.1)
    return dict(t=(0,-.1,1.08),s=4.7)
def ref(n):
    def g():bpy.ops.import_scene.gltf(filepath=f'/tmp/dev/ab/{n}.glb');[bpy.data.objects.remove(o,do_unlink=True) for o in list(bpy.data.objects) if o.name.startswith('Icosphere')];sc.frame_set(1);blob((0,0,-.03),1.2,.9,.06);return dict(t=(0,0,.9),s=4.2)
    return g
cam=dict(flame=flame,wall=wall,aa=aa,ice=ice,fence=fence,net=net,roller=roller,tw_log=ref('tw_log'),tw_flame=ref('tw_flame'))[which]()
t=V(cam['t']);d=V((-4.6,-8.2,5.6))*1.4
if len(sys.argv)>6:cam['s']=float(sys.argv[6]);t=V((0,0,.8))
c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);sc.collection.objects.link(co);co.location=t+d;co.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler();sc.camera=co;c.type='PERSP';c.sensor_width=36;c.lens=36*d.length/cam['s']
bpy.ops.mesh.primitive_plane_add(size=60,location=(0,0,.0));bpy.context.object.is_shadow_catcher=True
def area(p,s,e,col):
    l=bpy.data.lights.new('a','AREA');l.size=s;l.energy=e;l.color=col;o=bpy.data.objects.new('a',l);sc.collection.objects.link(o);o.location=t+V(p);o.rotation_euler=(-V(p)).to_track_quat('-Z','Y').to_euler()
area((-5,-4,7),3.2,1150,(1,.95,.88));area((6,-3,3),5,260,(.82,.9,1));area((2.5,6,5),3,650,(1,.93,.85))
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.76,.82,.90,1);w.node_tree.nodes['Background'].inputs[1].default_value=.6
sc.render.engine='CYCLES';sc.cycles.samples=Q;sc.cycles.use_denoising=True;sc.cycles.max_bounces=5;sc.render.film_transparent=True;sc.render.threads_mode='FIXED';sc.render.threads=4
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.view_settings.exposure=.22
sc.render.resolution_x=W;sc.render.resolution_y=H;sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA';out=f'/tmp/dev/r_{which}_{("farup" if st=="up" else "far") if len(sys.argv)>6 else st}';sc.render.filepath=out+'.png';bpy.ops.render.render(write_still=True)
from bpy_extras.object_utils import world_to_camera_view as wc
import json
u1=wc(sc,co,t+V((0,0,1)));u0=wc(sc,co,t);json.dump(dict(fx=[(k,(lambda q:(q.x*W,(1-q.y)*H))(wc(sc,co,V(p))),s*(u1.y-u0.y)*H) for k,p,s in FX]),open(out+'.json','w'))
