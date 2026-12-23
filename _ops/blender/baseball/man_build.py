# 선수 모델: 부위 짓기 -> 면 줄이기 -> 한 장에 펴기 -> 요철/그늘 굽기 -> 무게 -> 저장(blend)
import sys;sys.path.insert(0,'.')
from man import *;from look import *
FAST='--fast' in sys.argv
clear()
def ssm(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
HS=.13
def headscale(v):
    k=1+HS*ssm(1.50,1.60,v[:,2]);c=np.array([0,.0,1.55]);o=v.copy();o[:,0]=v[:,0]*k;o[:,1]=(v[:,1]-.01)*k+.01;o[:,2]=np.where(v[:,2]>1.55,1.55+(v[:,2]-1.55)*(1+HS),v[:,2]);return o
MT={'jersey':mat('jersey',(.95,.94,.91),.85),'pants':mat('pants',(.93,.92,.89),.85),'skin':mat('skin',(.91,.71,.57),.6),'trim':mat('trim',(.18,.3,.55),.7),'misc':mat('misc',(1,1,1),.6)}
parts=[]
SHELL={'cap','helmet','glove','belt','cpad','shin'}
def part(n,f,lo,hi,h,m,tris,col=None,head=False,weld=2,obj='body'):
    v,fc=mesh(f,lo,hi,h)
    if head:v=headscale(v)
    o=add(n+'_hi',v,fc,None)
    if weld:
        s=o.modifiers.new('s','SMOOTH');s.factor=.5;s.iterations=weld
        bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier='s')
    l=o.copy();l.data=o.data.copy();l.name=n;bpy.context.scene.collection.objects.link(l)
    d=l.modifiers.new('d','DECIMATE');d.ratio=min(1,tris/len(fc));bpy.context.view_layer.objects.active=l;bpy.ops.object.modifier_apply(modifier='d')
    l.data.materials.append(MT[m]);paint(l,col);parts.append(dict(n=n,hi=o,lo=l,obj=obj));print(n,len(fc),len(l.data.polygons));return l
def paint(o,col):
    a=o.data.color_attributes.new('Color','FLOAT_COLOR','POINT');c=np.ones((len(o.data.vertices),4))
    v=np.array([p.co for p in o.data.vertices])
    if callable(col):c[:,:3]=col(v)
    elif col:c[:,:3]=col
    c[:,:3]=np.where(c[:,:3]>.04,((c[:,:3]+.055)/1.055)**2.4,c[:,:3]/12.92);a.data.foreach_set('color',c.ravel())
H=hexc
def raw(n,v,f,m,col,obj='body',head=False):
    f=np.array(f)
    if n[:4] in('whit','iris','pupi','glin'):f=f if mnor(v,f)[1]<0 else f[:,::-1]
    elif n!='mask':f=f if vol(v,f)>0 else f[:,::-1]
    if head:v=headscale(np.array(v,float))
    l=add(n,np.array(v,float),np.array(f),MT[m]);paint(l,col);parts.append(dict(n=n,hi=None,lo=l,obj=obj));return l
q=1.35 if FAST else 1
part('jersey',jersey,(-.42,-.2,.93),(.42,.2,1.56),.0055*q,'jersey',2000)
part('pants',pants,(-.28,-.2,.28),(.28,.22,1.02),.0055*q,'pants',1700)
def belt2(P):
    d=np.maximum(np.abs(np.minimum(pants(np.concatenate([P[...,:2],np.full_like(P[...,:1],.975)],-1)),1)-.001)-.0065,np.abs(P[...,2]-.978)-.02)
    b=box(P,(0,-.128,.978),(.026,.012,.017),.004);return np.minimum(d,b)
part('belt',belt2,(-.2,-.17,.945),(.2,.18,1.01),.0045*q,'misc',500,H('#20222b'))
def sock2(P):
    Q=sym(P);return np.maximum(cone(Q,KN+(AN-KN)*.36,AN+V(0,0,-.03),.058,.045),KN[2]*0+P[...,2]-.345)
part('sock',sock2,(-.24,-.1,.05),(.24,.12,.36),.006*q,'trim',360)
part('shoe',shoe,(-.24,-.2,0),(.24,.13,.2),.0045*q,'misc',800,H('#25272f'))
part('sole',sole,(-.24,-.21,0),(.24,.13,.05),.004*q,'misc',360,H('#e4e2dc'))
def skc(v):
    c=np.ones((len(v),3));x=np.abs(v[:,0]);y=v[:,1];z=v[:,2]
    def g(cx,cy,cz,r): return np.exp(-((x-cx)**2+(y-cy)**2+(z-cz)**2)/r**2)[:,None]
    c=c*(1-g(.075,-.12,1.67,.035)*np.array([.0,.13,.13]));c=c*(1-g(0,-.165,1.688,.02)*np.array([0,.1,.1]))
    lip=np.exp(-((v[:,0]/.028)**2+((z-1.624)/.011)**2))*(y<-.11);return c*(1-lip[:,None]*np.array([.12,.30,.28]))
part('head',head,(-.17,-.19,1.42),(.17,.19,1.90),.0038*q,'skin',2300,skc,head=True)
part('arms',hand,(-.72,-.09,.86),(.72,.09,1.34),.004*q,'skin',2500)
HAIR=H('#3b2a20')
part('hair',hairf,(-.17,-.1,1.56),(.17,.2,1.9),.004*q,'misc',700,HAIR,head=True)
part('cap',capf,(-.18,-.3,1.68),(.18,.2,1.93),.0032*q,'trim',1000,head=True,weld=4,obj='cap')
part('helmet',helmf,(-.2,-.28,1.55),(.2,.22,1.94),.0035*q,'trim',1100,head=True,weld=4,obj='helmet')
# 얼굴
def disc(cx,cz,rx,rz,lift,dome,n=20,rg=4,rotd=0,ff=head):
    v=[];f=[];t0=math.radians(rotd)
    for i in range(rg+1):
        for j in range(n):
            a=2*math.pi*j/n;r=i/rg;x=rx*r*math.cos(a);z=rz*r*math.sin(a);X=cx+x*math.cos(t0)-z*math.sin(t0);Z=cz+x*math.sin(t0)+z*math.cos(t0)
            v.append((X,surfy(X,Z,ff)-lift-dome*(1-r*r),Z))
    for i in range(rg):
        for j in range(n):
            k=(j+1)%n;a,b,c,d=i*n+j,i*n+k,(i+1)*n+k,(i+1)*n+j;f+=[(a,b,c),(a,c,d)]
    return v,f
def smoothface(P): # 눈 구멍을 뺀 매끈한 얼굴면(눈알 자리)
    Q=sym(P);d=ell(P,(0,.012,HCZ+.03),(.128,.146,.140));return su(d,ell(P,(0,-.038,1.645),(.094,.098,.098)),.06)
def tube(pts,ra):
    v=[];f=[];n=6;pts=[np.array(p,float) for p in pts]
    for i,p in enumerate(pts):
        d=pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)];d/=np.linalg.norm(d);a=np.cross(d,(0,1,0));a/=np.linalg.norm(a);b=np.cross(d,a)
        for j in range(n):
            t=2*math.pi*j/n;v.append(p+ra(i/(len(pts)-1))*(a*math.cos(t)*1.0+b*math.sin(t)*.55))
    for i in range(len(pts)-1):
        for j in range(n):
            k=(j+1)%n;a,b,c,d=i*n+j,i*n+k,(i+1)*n+k,(i+1)*n+j;f+=[(a,c,b),(a,d,c)]
    return v,f
for s in (-1,1):
    fx=lambda r:(r[0],r[1] if s>0 else [(a,b,c) for a,b,c in r[1]])
    ey=.052*s;ez=1.703
    v,f=disc(ey,ez,.0265,.0175,-.0015,.0080,ff=smoothface);raw('white%d'%s,v,f,'misc',H('#f7f5f0'),head=True)
    v,f=disc(ey-.002*s,ez+.0008,.0128,.0142,.0052,.0046,ff=smoothface);raw('iris%d'%s,v,f,'misc',H('#6b4227'),head=True)
    v,f=disc(ey-.002*s,ez+.0008,.0070,.0082,.0086,.0022,14,2,ff=smoothface);raw('pupil%d'%s,v,f,'misc',H('#15110f'),head=True)
    v,f=disc(ey+.003,ez+.0058,.0030,.0033,.0106,.001,8,1,ff=smoothface);raw('glint%d'%s,v,f,'misc',(1,1,1),head=True)
    L=[]
    for t in np.linspace(0,1,9):
        x=ey+s*(-.0275+.059*t);z=ez-.0005+.0150*math.sin(math.pi*(t*.86+.09));L.append((x,surfy(x,z,smoothface)-.0085,z))
    v,f=tube(L,lambda t:.0014+.0040*math.sin(math.pi*min(1,t*.8+.12)));raw('lid%d'%s,v,f,'misc',H('#2a1a14'),head=True)
    B=[]
    for t in np.linspace(0,1,8):
        x=s*(.018+.066*t);z=1.7405+.0125*math.sin(math.pi*(t*.75+.02))-.004*t;B.append((x,surfy(x,z)-.002,z))
    v,f=tube(B,lambda t:.0066*(1-.55*t)+.0004);raw('brow%d'%s,v,f,'misc',HAIR,head=True)
M=[]
for t in np.linspace(-1,1,11):
    x=.032*t;z=1.6150+.0062*t*t;M.append((x,surfy(x,z)-.0002,z))
v,f=tube(M,lambda t:.0024*math.sin(math.pi*(t*.8+.1)));raw('mouth',v,f,'misc',H('#7a3b32'),head=True)
# 깃·소매 끝 줄
def ringtube(n,pts,r,m,col=None):
    v,f=tube(list(pts)+[pts[0],],lambda t:r);raw(n,v,f,m,col)
NP=[]
A0=V(0,0,1.44);A1=V(0,-.03,1.60);UA=(A1-A0)/np.linalg.norm(A1-A0)
for a in np.linspace(0,2*math.pi,40,endpoint=False):
    ts=np.linspace(.16,-.09,400);c=A0+ts[:,None]*UA;r=.078+.022*np.clip(ts/.163,0,1);pt=c+np.stack([np.sin(a)*r,-np.cos(a)*r,0*r],1);dd=jersey(pt[None],False)[0];i=np.argmax(dd<0);NP.append(pt[i]+V(0,0,.001))
NP=[(NP[i-1]+NP[i]*2+NP[(i+1)%40])/4 for i in range(40)]
ringtube('collar',NP,.0085,'trim')
for s in (-1,1):
    ax=(EL-SH)/np.linalg.norm(EL-SH);c=SH+(EL-SH)*.725;e1=V(0,1,0);e2=np.cross(ax,e1);R=[]
    for a in np.linspace(0,2*math.pi,28,endpoint=False):
        dr=math.cos(a)*e1+math.sin(a)*e2;rr=np.linspace(.03,.14,400);pt=c+rr[:,None]*dr;dd=jersey(pt[None])[0];i=np.argmax(dd>0);R.append(pt[i]*np.array([s,1,1]))
    ringtube('cuff%d'%s,R,.0078,'trim')
# 글러브(왼손)
def glove(P):
    R=np.stack([D,V(0,-1,0),NI],1);o=HC+D*.045+NI*.004
    q=(P-o)@R                                   # x 손끝, y 엄지, z 손바닥
    q2=q.copy();q2[...,2]+=1.6*(q[...,0]-.01)**2*-1+ -1.7*q[...,1]**2+.004
    d=ell(q2,(.0,-.006,-.012),(.115,.112,.034))
    for i,(a,y,l) in enumerate(((-.42,-.072,.118),(-.16,-.036,.136),(.06,.0,.140),(.26,.034,.128))):
        dr=V(math.cos(a),math.sin(a)*1,0);d=su(d,cone(q2,V(.03,y*.7,-.012),V(.03,y*.7,-.012)+dr*l*.92,.026,.020),.012)
    th=cone(q2,V(-.03,.075,-.008),V(.095,.118,.004),.028,.021);d=su(d,th,.016)
    web=box(q2,(.105,.078,-.008),(.045,.034,.008),.007,rot('z',24));d=su(d,web,.008)
    pocket=ell(q,(.035,.018,.050),(.075,.065,.046));d=ss(d,pocket,.02)
    cuff=ell(P,WR+D*.02,(.058,.058,.058));d=su(d,cuff,.03)
    hole=cone(P,WR-D*.08,WR+D*.06,.046,.040);d=ss(d,hole,.008)
    d+=.0022*np.sin(q[...,1]*170)*np.clip(q[...,0]*14,0,1)*(q[...,2]<0)
    return d
gc=HC+D*.05
part('glove',glove,tuple(gc-.2),tuple(gc+.2),.0042*q,'misc',1500,lambda v:np.array(H('#9a5a2b'))*(1-.32*np.exp(-(((v-(HC+D*.07+NI*.03))**2).sum(1)/.05**2)))[:,None],obj='glove')
# 포수 장비
def cpad(P):
    t=np.maximum(np.abs(jersey(P)-.016)-.013,.05+P[...,1]);shape=np.maximum(np.maximum(np.abs(P[...,0])-.165+.25*np.maximum(1.10-P[...,2],0),P[...,2]-1.445),1.0-P[...,2])
    d=si(t,shape,.015);return d+.004*np.cos((P[...,2])*2*math.pi/.055)**8
part('cpad',cpad,(-.26,-.25,.95),(.26,0,1.5),.006*q,'trim',900,obj='gear')
def shin(P):
    Q=sym(P);d=np.abs(np.minimum(pants(P),sock2(P))-.014)-.010;d=np.maximum(d,P[...,1]-.03*0+.0);d=si(d,np.maximum(.17-P[...,2],P[...,2]-.60),.01);return su(d,ell(Q,KN+V(0,-.085,0),(.055,.03,.065)),.02)
part('shin',shin,(-.27,-.2,.13),(.27,.04,.64),.0065*q,'trim',800,obj='gear')
MV=[];MF=[]
def bar(pts,r=.0052):
    v,f=tube(pts,lambda t:r);f=f if vol(v,f)>0 else [(a,c,b) for a,b,c in f];k=len(MV);MV.extend(v);MF.extend([(a+k,b+k,c+k) for a,b,c in f])
def fm(a,z,r=1): return (.150*math.sin(a)*r,-.155*math.cos(a)*r-.055,z)
for z in (1.60,1.645,1.685,1.735): bar([fm(a,z,1-.9*abs(z-1.67)**1) for a in np.linspace(-1.35,1.35,13)])
for a in (-1.1,-.42,.42,1.1): bar([fm(a,z,1-.9*abs(z-1.67)) for z in np.linspace(1.575,1.80,7)])
bar([fm(a,1.575,.92) for a in np.linspace(-1.1,1.1,11)],.009)
raw('mask',MV,MF,'misc',H('#3a3d45'),obj='gear',head=True)
# 등번호·가슴 글자판
def decal(cx,cz,w,h,back,uv,nx=12,nz=8):
    v=[];f=[];u=[]
    for j in range(nz+1):
        for i in range(nx+1):
            s,t=i/nx,j/nz;x=cx+(s-.5)*w*(-1 if back else 1);z=cz+(t-.5)*h
            ys=np.linspace(-.25,.25,1500) if not back else np.linspace(.25,-.25,1500);d=jersey(np.stack([np.full_like(ys,x),ys,np.full_like(ys,z)],-1)[None])[0]
            y=ys[np.argmax(d<0)]+(.0045 if back else -.0045);v.append((x,y,z));u.append((uv[0]+s*uv[2],uv[1]+t*uv[3]))
    for j in range(nz):
        for i in range(nx):
            a=j*(nx+1)+i;f+=[(a,a+1,a+nx+2),(a,a+nx+2,a+nx+1)]
    fa=np.array(f);want=1 if back else -1;fa=fa if mnor(v,fa)[1]*want>0 else fa[:,::-1]
    return v,[tuple(map(int,q)) for q in fa],u
v1,f1,u1=decal(0,1.30,.30,.10,False,(0,.5,1,.5));v2,f2,u2=decal(0,1.275,.24,.22,True,(0,0,.5,.5),10,10)
k=len(v1);dv=v1+v2;df=f1+[(a+k,b+k,c+k) for a,b,c in f2]
MT['num']=mat('num',(1,1,1),.8);dl=add('num',np.array(dv),np.array(df),MT['num']);uvl=dl.data.uv_layers.new(name='UVMap')
uu=u1+u2
for lp in dl.data.loops: uvl.data[lp.index].uv=uu[lp.vertex_index]
paint(dl,None)
# 펴기
for o in bpy.context.selected_objects:o.select_set(False)
for p in parts:
    o=p['lo'];o.select_set(True);bpy.context.view_layer.objects.active=o
    o.data.uv_layers.new(name='UVMap')
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(62),island_margin=.004,scale_to_bounds=False);bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.average_islands_scale();bpy.ops.uv.pack_islands(margin=.004);bpy.ops.object.mode_set(mode='OBJECT')
# 굽기
RES=1024;s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=8 if FAST else 24
imgN=bpy.data.images.new('nrm',RES,RES);imgN.colorspace_settings.name='Non-Color';imgA=bpy.data.images.new('ao',RES,RES);imgA.colorspace_settings.name='Non-Color'
def setimg(img):
    for m in MT.values():
        nt=m.node_tree;n=nt.nodes.get('bk') or nt.nodes.new('ShaderNodeTexImage');n.name='bk';n.image=img;nt.nodes.active=n
s.render.bake.margin=6
setimg(imgN);first=True
for p in parts:
    for o in bpy.data.objects:o.select_set(False)
    p['lo'].select_set(True);bpy.context.view_layer.objects.active=p['lo']
    if p['hi']:
        p['hi'].select_set(True);bpy.ops.object.bake(type='NORMAL',use_selected_to_active=True,cage_extrusion=.004 if p['n'] in SHELL else .012,max_ray_distance=.03,use_clear=first)
    else:bpy.ops.object.bake(type='NORMAL',use_selected_to_active=False,use_clear=first)
    first=False
for p in parts:
    if p['hi']:p['hi'].hide_render=True
setimg(imgA);first=True
w=bpy.data.worlds.new('ww');s.world=w;w.light_settings.distance=.22
for grp in ('body','cap','helmet','glove','gear'):
    for p in parts: p['lo'].hide_render=not(p['obj']=='body' or p['obj']==grp)
    dl.hide_render=True
    for p in parts:
        if p['obj']!=grp: continue
        for o in bpy.data.objects:o.select_set(False)
        p['lo'].select_set(True);bpy.context.view_layer.objects.active=p['lo'];bpy.ops.object.bake(type='AO',use_selected_to_active=False,use_clear=first);first=False
for i,n in ((imgN,'nrm'),(imgA,'ao')):
    
    px=np.array(i.pixels[:]).reshape(-1,4)
    if n=='nrm':
        bad=(px[:,2]<.35);px[bad]=(.5,.5,1,1);i.pixels.foreach_set(px.ravel().astype(np.float32));print('bad normals',bad.mean())
    i.filepath_raw='./out/man_%s.png'%n;i.file_format='PNG';i.save()
for p in parts:
    p['lo'].hide_render=False
    if p['hi']:bpy.data.objects.remove(p['hi'])
dl.hide_render=False
# 합치기
def join(objs,name):
    for o in bpy.data.objects:o.select_set(False)
    for o in objs:o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0];bpy.ops.object.join();objs[0].name=name;objs[0].data.name=name;return objs[0]
names={g:[p['n'] for p in parts if p['obj']==g] for g in ('body','cap','helmet','glove','gear')}
import json
# 무게용 부위 표시
for p in parts:
    a=p['lo'].data.attributes.new('part','INT','POINT');a.data.foreach_set('value',np.full(len(p['lo'].data.vertices),[x['n'] for x in parts].index(p['n']),dtype=np.int32))
order=[p['n'] for p in parts]
for g in names: join([p['lo'] for p in parts if p['obj']==g],g)
bpy.context.scene['order']=json.dumps(order)
for m in MT.values():
    n=m.node_tree.nodes.get('bk')
    if n:m.node_tree.nodes.remove(n)
bpy.ops.wm.save_as_mainfile(filepath='./out/man.blend')
for g in names:print(g,len(bpy.data.objects[g].data.polygons))
