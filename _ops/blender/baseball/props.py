import sys;sys.path.insert(0,'.')
from sdf import *;from look import *
clear();OUT='./out/'
def col(o,fn):
    v=np.array([p.co for p in o.data.vertices]);c=np.ones((len(v),4));c[:,:3]=fn(v);c[:,:3]=np.where(c[:,:3]>.04,((c[:,:3]+.055)/1.055)**2.4,c[:,:3]/12.92);a=o.data.color_attributes.new('Color','FLOAT_COLOR','POINT');a.data.foreach_set('color',c.ravel())
def ex(o,n):
    bpy.ops.object.select_all(action='DESELECT')
    for q in(o if isinstance(o,list) else [o]):q.select_set(True);bpy.context.view_layer.objects.active=q
    bpy.ops.export_scene.gltf(filepath=OUT+n+'.glb',use_selection=True,export_vertex_color='ACTIVE',export_animations=False,export_image_format='NONE')
def dec(o,n):
    bpy.context.view_layer.objects.active=o;s=o.modifiers.new('s','SMOOTH');s.iterations=2;bpy.ops.object.modifier_apply(modifier='s');k=len(o.data.polygons)
    if k>n:d=o.modifiers.new('d','DECIMATE');d.ratio=n/k;bpy.ops.object.modifier_apply(modifier='d')
def lathe(n,pr,seg,m):
    v=[];f=[]
    for r,z in pr:
        for j in range(seg):t=2*math.pi*j/seg;v.append((r*math.cos(t),r*math.sin(t),z))
    for i in range(len(pr)-1):
        for j in range(seg):k=(j+1)%seg;f+=[(i*seg+j,i*seg+k,(i+1)*seg+k),(i*seg+j,(i+1)*seg+k,(i+1)*seg+j)]
    o=add(n,np.array(v),np.array(f),m);return o
A=[]
# 공(반지름 1): 실밥은 색과 볼록함으로
v,f=mesh(lambda P:ell(P,(0,0,0),(1,1,1)),(-1.2,)*3,(1.2,)*3,.075);v=v/np.linalg.norm(v,axis=1)[:,None]
t=np.linspace(0,2*math.pi,400);a_=.4;sx=np.cos(t)*(1-a_*0)+a_*np.cos(3*t);sy=np.sin(t)-a_*np.sin(3*t);sz=2*math.sqrt(a_)*np.sin(2*t);SM=np.stack([sx,sy,sz],1);SM/=np.linalg.norm(SM,axis=1)[:,None]
from scipy.spatial import cKDTree
dd,ii=cKDTree(SM).query(v);v=v*(1+.018*np.exp(-(dd/.07)**2))[:,None]
ball=add('ball',v,f,mat('ball',(1,1,1),.55));col(ball,lambda q:np.where((dd<.085)[:,None],np.where((np.sin(ii*math.pi/3.2)>-.2)[:,None],hexc('#c8362e'),hexc('#efe6da')),hexc('#f7f4ec')));A.append(ball)
# 방망이들: 원점이 손잡이 끝, +z 가 방망이 끝
prof=[(0,0),(.021,.0),(.0255,.006),(.0255,.016),(.017,.026),(.0128,.045),(.0126,.20),(.0140,.32),(.0195,.44),(.0270,.55),(.0320,.66),(.0335,.76),(.0325,.815),(.027,.846),(.014,.858),(0,.860)]
def smoothprof(p,k=5):
    z=np.array(p,float);o=[]
    for i in range(len(z)-1):
        for t in np.linspace(0,1,k,endpoint=False):
            a,b,c,d=z[max(i-1,0)],z[i],z[i+1],z[min(i+2,len(z)-1)];o.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    return [(max(0,r),q) for r,q in o]+[tuple(z[-1])]
bat=lathe('bat',smoothprof(prof,3),18,mat('bat',(1,1,1),.45))
def wood(q):
    g=.5+.5*np.sin(np.arctan2(q[:,1],q[:,0])*3+q[:,2]*5+1.5*np.sin(q[:,2]*9));c=np.array(hexc('#d9a866'))*(1-g[:,None]*.13);return c
col(bat,wood);A.append(bat)
leekp=[(0,0),(.018,.0),(.028,.012),(.027,.05),(.0175,.10),(.0165,.30),(.019,.42),(.024,.50)]
def leek(P):
    d=cone(P,(0,0,.03),(0,0,.46),.021,.020);d=su(d,ell(P,(0,0,.018),(.028,.028,.024)),.01)
    for a,b,l in((0,.10,.92),(120,.13,.86),(240,.12,.88),(60,.05,.95),(180,.17,.78)):
        t=math.radians(a);e=(b*math.cos(t),b*math.sin(t),l);m=(b*.25*math.cos(t),b*.25*math.sin(t),.62);d=su(d,np.minimum(cone(P,(0,0,.42),m,.017,.016),cone(P,m,e,.016,.004)),.008)
    return d
v,f=mesh(leek,(-.2,-.2,-.02),(.2,.2,1.0),.0055);o=add('leek',v,f,mat('leek',(1,1,1),.55));dec(o,1100)
def lk(q):
    t=np.clip((q[:,2]-.22)/.26,0,1)[:,None];return np.array(hexc('#f6f7ea'))*(1-t)+np.array(hexc('#4f9a3c'))*t*(1-.12*np.sin(np.arctan2(q[:,1],q[:,0])*9))[:,None]
col(o,lk);A.append(o)
def candy(P):
    d=cone(P,(0,0,.02),(0,0,.70),.021,.021);pr=None
    for i in range(14):
        a,b=[(.075-.075*math.cos(t),0,.70+.085*math.sin(t)) for t in(math.pi*i/14*1.12,math.pi*(i+1)/14*1.12)];d=np.minimum(d,cone(P,a,b,.021,.021))
    return d
v,f=mesh(candy,(-.05,-.05,-.03),(.2,.05,.83),.005);o=add('candy',v,f,mat('candy',(1,1,1),.25));dec(o,5200)
def cd(q):
    s=q[:,2]*1.0;an=np.arctan2(q[:,1],q[:,0]);s=np.where(q[:,2]>.7,.7+.09*np.arctan2(q[:,2]-.7,.075-q[:,0]),s);an=np.where(q[:,2]>.7,np.arctan2(q[:,1],np.hypot(q[:,0]-.075,(q[:,2]-.7)*.9)-.075),an);return np.where((np.sin(s*70+an)>.0)[:,None],hexc('#e23b48'),hexc('#fbf6ee'))
col(o,cd);A.append(o)
def fish(P):
    d=cone(P,(0,0,.02),(0,0,.16),.022,.013);d=su(d,ell(P,(0,0,.50),(.022,.048,.32)),.02);d=su(d,ell(P,(0,0,.77),(.024,.045,.09)),.03)
    d=su(d,ell(P,(0,-.055,.50),(.005,.035,.10)),.01);d=su(d,ell(P,(0,.05,.38),(.005,.03,.05)),.01)
    return su(d,box(P,(0,0,.045),(.006,.06,.04),.005),.01)
v,f=mesh(fish,(-.06,-.12,-.03),(.06,.12,.9),.0045);o=add('fish',v,f,mat('fish',(1,1,1),.3));dec(o,1300)
def fc(q):
    t=np.clip((q[:,1]+.045)/.07,0,1)[:,None];c=np.array(hexc('#4d6f9c'))*(1-t)+np.array(hexc('#eef2f4'))*t;eye=np.hypot(q[:,1]+.004,q[:,2]-.80)<.012;c[eye]=hexc('#111317');c*=(1-.10*(np.sin(q[:,2]*160)*np.sin(q[:,1]*160)>.3))[:,None];return c
col(o,fc);A.append(o)
# 베이스, 투수판, 마운드
def bx(n,h,r,m,k):
    v,f=mesh(lambda P:box(P,(0,0,h[2]),h,r),(-h[0]-.03,-h[1]-.03,-.03),(h[0]+.03,h[1]+.03,2*h[2]+.03),k);o=add(n,v,f,m);dec(o,260);col(o,lambda q:np.ones((len(q),3)));return o
wh=mat('base',(.96,.95,.92),.7);A+=[bx('base',(.23,.23,.045),.025,wh,.018),bx('rubber',(.305,.076,.02),.012,wh,.012)]
mv=[];mf=[]
for i in range(15):
    r=2.95*i/14
    for j in range(40):
        t=2*math.pi*j/40;x,y=r*math.cos(t),r*math.sin(t);k=max(0,1-max(0,r-.75)/2.15);z=.254*k*k*(3-2*k)*1.0;mv.append((x,y,z))
for i in range(14):
    for j in range(40):k=(j+1)%40;mf+=[(i*40+j,(i+1)*40+j,(i+1)*40+k),(i*40+j,(i+1)*40+k,i*40+k)]
o=add('mound',np.array(mv),np.array(mf),mat('mound',hexc('#b0794f'),.95));nn=np.array(mv);col(o,lambda q:np.array([1,1,1])*(1+.05*np.sin(q[:,:1]*9)*np.sin(q[:,1:2]*11))-.0);A.append(o)
for a in A:
    u=a.data.uv_layers.new(name='UVMap')
ex(A,'props')
# 관중: 앉은 사람과 두 팔 든 사람(옷 색은 게임에서)
def fan(up):
    def F(P):
        Q=P.copy();Q[...,0]=np.abs(Q[...,0]);d=ell(P,(0,0,.30),(.20,.13,.30));d=su(d,cone(Q,(.10,-.08,.06),(.10,-.42,.03),.085,.07),.05)
        if up:d=su(d,np.minimum(cone(Q,(.18,0,.48),(.33,-.04,.66),.06,.05),cone(Q,(.33,-.04,.66),(.27,-.08,.92),.05,.045)),.04)
        else:d=su(d,np.minimum(cone(Q,(.18,0,.48),(.27,-.07,.26),.06,.05),cone(Q,(.27,-.07,.26),(.14,-.27,.20),.05,.045)),.04)
        return np.minimum(su(d,cone(P,(0,0,.5),(0,0,.62),.06,.055),.03),np.minimum(ell(P,(0,-.01,.75),(.125,.14,.155)),ell(P,(0,.02,.79),(.135,.145,.145))))
    return F
fs=[]
for n,u in(('fan',0),('fanup',1)):
    v,f=mesh(fan(u),(-.45,-.6,-.1),(.45,.25,1.05),.032);o=add(n,v,f,mat('fan',(1,1,1),.9));dec(o,230)
    def fc2(q):
        c=np.ones((len(q),3));r=np.hypot(q[:,0],q[:,1]);h=q[:,2]>.60;c[h]=hexc('#e6b48c');hair=h&((q[:,2]>.80)|(q[:,1]>.03))&(np.abs(q[:,0])<.16);c[hair]=hexc('#3a2c24');lg=(q[:,2]<.15);c[lg]=hexc('#4a5468');hd=(np.abs(q[:,0])>.2)&(q[:,2]>.84);c[hd]=hexc('#e6b48c');return c
    col(o,fc2);o.data.uv_layers.new(name='UVMap');fs.append(o)
ex(fs,'fans')
for a in A+fs:print(a.name,len(a.data.polygons))
for i,a in enumerate(A+fs):
    k={'ball':.3,'mound':.12,'base':1,'rubber':1}.get(a.name,1);a.scale=(k,)*3;a.location=((i-5)*.62,0,.3 if a.name=='ball' else 0)
for m in bpy.data.materials:
    nt=m.node_tree;b=nt.nodes['Principled BSDF'];q=nt.nodes.new('ShaderNodeVertexColor');q.layer_name='Color';nt.links.new(q.outputs[0],b.inputs['Base Color'])
studio([((0,-7,1.3),(0,0,.45),36)],OUT+'props.jpg',res=(1500,420),samples=14)
