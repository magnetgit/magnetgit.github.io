# 전설: 왼팔 칼 연결부, 오른손 손가락 발톱 / 고대: 기계 대검 톱니. 단위 mm, 앞 +Y
exec(open('claw.py').read())
# ── 전설 왼팔 칼: 틀 안에서 앞뒤로 미끄러짐 (키 2.0m)
SW=dict(slide=110,house=(30,330),tang=250)
def armblade():
    y0,y1=SW['house']
    out=[(-104,y0),(104,y0),(146,y0+70),(132,y0+215),(92,y1-16),(-92,y1-16),(-132,y0+215),(-146,y0+70)]
    def slabz(n,pts,z0,z1,m,b,bev=3):k=len(pts);return new(n,[(*p,z0) for p in pts]+[(*p,z1) for p in pts],[tuple(range(k)),tuple(range(k,2*k))]+[(i,(i+1)%k,k+(i+1)%k,k+i) for i in range(k)],m,b,bev,True)
    slabz('겉틀 위',out,22,62,'frame','hand',7);slabz('겉틀 아래',out,-62,-22,'frame','hand',7)
    for s in(-1,1):
        box(f'레일{s}',(s*66-9,y0+24,-22),(s*66+9,y1-34,22),'steel','hand',2);box(f'옆막이{s}',(s*88-9,y0+10,-30),(s*88+9,y1-30,30),'frame','hand',3)
    for k,y in enumerate((y0+62,y0+212)):
        w=(138,128)[k]
        for z in(66,-66):box(f'금띠{k}{z}',(-w,y-12,z-6),(w,y+12,z+6),'gold','hand',3)
        for s in(-1,1):box(f'금띠옆{k}{s}',(s*(w+4)-6,y-12,-72),(s*(w+4)+6,y+12,72),'gold','hand',3)
    for k,x in enumerate((-58,0,58)):cyl(f'금 나사{k}',(x,y0+137,58),(x,y0+137,76),18,'gold','hand',24);cyl(f'금 나사속{k}',(x,y0+137,76),(x,y0+137,79),8,'dark','hand',6)
    # 미끄러지는 칼 (뼈 w_blade): 뿌리 + 날
    L=660;T=SW['tang'];b='w_blade';yb=y1-12
    slabz('칼뿌리',[(-52,yb-T),(52,yb-T),(52,yb),(-52,yb)],-15,15,'steel',b,2)
    P0=[(-58,yb-4),(-70,yb+40),(-78,yb+L*.62),(0,yb+L),(78,yb+L*.62),(70,yb+40),(58,yb-4)];I=[(-34,yb-4),(-36,yb+40),(-34,yb+L*.62),(0,yb+L*.86),(34,yb+L*.62),(36,yb+40),(34,yb-4)]
    vs=[(*p,0) for p in P0]+[(*p,13) for p in I]+[(*p,-13) for p in I];n=7;f=[tuple(range(n,2*n)),tuple(range(2*n,3*n))]
    for i in range(n):j=(i+1)%n;f+=[(i,j,n+j,n+i),(i,j,2*n+j,2*n+i)]
    o=new('칼날',vs,f,'blade',b,.6)
    if 'edge' in MAT:
        o.data.materials.append(MAT['edge'])
        for p in o.data.polygons:
            if p.index>1:p.material_index=1
    # 톱니 걸쇠: 뿌리 옆 홈 둘에 떨어지는 못 (뼈 m_lock1), 미는 피스톤 (m_pis1 고정, m_rod1)
    for s in(-1,1):
        for e in(0,1):pass
    cyl('잠금 못',(0,y0+137,16),(0,y0+137,56),11,'chrome','m_lock1',20)
    for k,y in enumerate((y0+137,y0+137-SW['slide'])):cyl(f'걸림 홈{k}',(0,y,15.2),(0,y,16),13,'dark',b,20)
    cyl('피스톤 통',(0,-172,0),(0,-20,0),20,'steel','hand');cyl('통 테',(0,-30,0),(0,-19,0),23,'gold','hand');cyl('막대',(0,-150,0),(0,yb-T+4,0),10,'chrome',b)
    # 손목 고리와 팔뚝
    cyl('돌림 고리',(0,-4,0),(0,30,0),98,'gold','hand',48)   # 가운데는 막대가 지나는 구멍(여기서는 생략);cyl('손목 고리',(0,-40,0),(0,-6,0),108,'steel','farm',48)
    ys=(-42,-80,-380);vs=[];f=[]
    for y in ys:
        w=112+30*(-y-42)/340-(8 if y==-42 else 0);vs+=[(w*cos(radians(22.5+45*k)),y,w*sin(radians(22.5+45*k))) for k in range(8)]
    for k in range(2):
        for j in range(8):a=k*8+j;b2=k*8+(j+1)%8;f.append((a,b2,b2+8,a+8))
    f+=[tuple(range(8)),tuple(range(16,24))];new('팔뚝',vs,f,'orange','farm',7)
def pose_sw(t,lock=True,roll=0):
    H=Matrix.Rotation(radians(roll),4,'Y');M=dict(farm=Matrix.Identity(4),hand=H,w_blade=H@Matrix.Translation((0,SW['slide']*t*mm,0)),m_lock1=H@Matrix.Translation((0,0,0 if lock else 14*mm)))
    for o,b in OB.values():o.matrix_world=M[b]
    bpy.context.view_layer.update()
# ── 전설 오른손: 끝마디가 발톱 (새 뼈 없음)
FC=dict(L=(58,44),claw=165,up=155,dn=-12,lift=13)
def clawhand():
    prism('손바닥',[(8,-32),(108,-36),(122,-24),(122,28),(108,38),(8,34)],-80,80,'dark','hand',7);prism('손등판',[(12,36),(104,40),(92,52),(24,50)],-66,66,'orange','hand',5)
    cyl('손목 고리',(0,-40,0),(0,-12,0),70,'steel','farm',40);cyl('손목 속',(0,-20,0),(0,14,0),46,'dark','hand',30)
    for j in range(3):
        for k in range(2):
            l=FC['L'][k];w=(16,14)[k]
            for s in(-1,1):box(f'마디{j}{k}{s}',(s*w-4,-w*.6,-w*.8),(s*w+4,l+(5 if k else -6),w*.7),'dark','%s%d'%(('idx','mid','rng')[j],k+1),2)
            box(f'마디속{j}{k}',(-w+4,12,-w*.75),(w-4,l-(24 if k else 14),-3 if k else w*.35),'steel','%s%d'%(('idx','mid','rng')[j],k+1),2)
            cyl(f'관절{j}{k}',(-w-6,0,0),(w+6,0,0),w*.72,'gold','%s%d'%(('idx','mid','rng')[j],k+1),20)
        b=('idx','mid','rng')[j]+'3';L=FC['claw'];N=26;vs=[];f=[]
        cyl(f'발톱축{j}',(-21,0,0),(21,0,0),7,'gold',b,20);cyl(f'발톱뿌리{j}',(-7,0,0),(7,0,0),11.5,'steel',b,24)
        for k in range(N+1):
            t=k/N;c=4*12*t*(1-t);w=max(.3,11*(1-t**1.8));th=6*(1-t)**.6+.3;vs+=[(-th*.5,L*t,c+w),(th*.5,L*t,c+w),(th,L*t,c),(.3,L*t,c-w),(-.3,L*t,c-w),(-th,L*t,c)]
        for k in range(N):
            for q in range(6):a=k*6+q;b2=k*6+(q+1)%6;f.append((a,b2,b2+6,a+6))
        f+=[tuple(range(6)),tuple(range(N*6,N*6+6))];new(f'발톱{j}',vs,f,'blade',b,0,True)
def pose_cl(op,fist):
    T=lambda x,y,z:Matrix.Translation(V((x,y,z))*mm);R=lambda a:Matrix.Rotation(radians(a),4,'X');M=dict(farm=Matrix.Identity(4),hand=Matrix.Identity(4))
    for j,n in enumerate(('idx','mid','rng')):
        q=T((-50,0,50)[j],116,2)@R(-72*fist-10*(1-fist));M[n+'1']=q;q=q@T(0,FC['L'][0],0)@R(-84*fist-14*(1-fist));M[n+'2']=q;M[n+'3']=q@T(0,FC['L'][1],FC['lift'])@R(FC['up']+(FC['dn']-FC['up'])*op[j])
    for o,b in OB.values():o.matrix_world=M[b]
    bpy.context.view_layer.update()
# ── 고대 대검: 가운데 큰 톱니가 양쪽 톱니줄을 한 칸씩 밀어 냄
GS=dict(pitch=40,n=12,L=1180,rows=24);GS['r']=GS['n']*GS['pitch']/(2*pi)
def slabz(n,pts,z0,z1,m,b,bev=2):k=len(pts);return new(n,[(*p,z0) for p in pts]+[(*p,z1) for p in pts],[tuple(range(k)),tuple(range(k,2*k))]+[(i,(i+1)%k,k+(i+1)%k,k+i) for i in range(k)],m,b,bev,True)
def gearpts(r,n,h,ph=0):
    P=[]
    for i in range(n):
        for u,q in((-.27,-h*.55),(-.13,h*.45),(.13,h*.45),(.27,-h*.55)):a=2*pi*(i+u)/n+ph;P.append(((r+q)*cos(a),(r+q)*sin(a)))
    return P
def sword(cover=True):
    L=GS['L'];R=GS['r'];p=GS['pitch'];X=R   # 톱니줄 중심선 x = ±R : 큰 톱니에 바로 물림
    slabz('칼몸',[(-R+16,R+24),(R-16,R+24),(R-16,L-150),(R-30,L-120),(0,L-70),(-R+30,L-120),(-R+16,L-150)],-9,9,'steel','prop',2);slabz('칼등판',[(-34,R+60),(34,R+60),(34,L-190),(0,L-150),(-34,L-190)],-14,14,'dark','prop',3)
    slabz('칼끝',[(-R-24,L-150),(-R+30,L-112),(R-30,L-112),(R+24,L-150),(0,L+20)],-12,12,'blade','prop',3)
    for z in(-1,1):slabz(f'칼끝덮개{z}',[(-R-26,L-225),(R+26,L-225),(R+26,L-146),(0,L+8),(-R-26,L-146)],z*16-3,z*16+3,'blade','prop',2)
    for s in(-1,1):
        b=f'w_teeth{1 if s>0 else 2}';y=-p*1;k=0
        # 줄 하나: 이음판 + 톱니. y 0 근처에서 큰 톱니와 물리고 끝은 덮개 속에 숨는다
        n0=0;Y0=0;Y1=L-168-p;N=int((Y1-Y0)//p)
        for i in range(N):
            yy=Y0+p*i+(p/2 if 0 else 0)
            if i>2:
                slabz(f'톱니{s}_{i}',[(s*(R-9),yy+3),(s*(R+5),yy+3),(s*(R+30),yy+12),(s*(R+9),yy+p-9),(s*(R+5),yy+p-3),(s*(R-9),yy+p-3)],-5,5,'edge',b,.8);cyl(f'이음{s}_{i}',(s*R,yy,-7),(s*R,yy,7),3.4,'gold',b,10)
            else:   # 큰 톱니와 물리는 곳: 옆판 둘 사이로 톱니가 들어오고 핀이 이 사이에 낌
                for z in(-1,1):slabz(f'톱니판{s}_{i}_{z}',[(s*(R-8),yy-3),(s*(R+8),yy-3),(s*(R+8),yy+p-3.6),(s*(R-8),yy+p-3.6)],z*(16+(i%2)*.0)-2,z*16+2,'steel',b,0)
                cyl(f'이음{s}_{i}',(s*R,yy,-18),(s*R,yy,18),3.4,'gold',b,10)
    slabz('큰 톱니',gearpts(R-1,GS['n'],16,pi/GS['n']),-12,12,'gold','m_gear1',1.5);cyl('큰 톱니 속',(0,0,-20),(0,0,20),34,'steel','m_gear1',36);cyl('큰 톱니 눈',(0,0,-23),(0,0,23),15,'gold','m_gear1',24)
    for a in range(4):q=radians(45+90*a);cyl(f'톱니 구멍{a}',(48*cos(q),48*sin(q),-13),(48*cos(q),48*sin(q),13),7,'dark','m_gear1',14)
    # 코등이: 앞뒤 두 판 사이에 톱니가 낌
    slabz('코등이 뒤',[(-168,-62),(168,-62),(178,-22),(R+44,34),(-R-44,34),(-178,-22)],-34,-24,'frame','prop',4)
    if cover:slabz('코등이 앞',[(-168,-62),(168,-62),(178,-22),(R+44,-6),(52,-10),(34,-34),(-34,-34),(-52,-10),(-R-44,-6),(-178,-22)],24,34,'gold','prop',4)
    box('코등이 속',(-150,-66,-24),(150,-88+8,24),'frame','prop',5)
    cyl('자루',(0,-370,0),(0,-80,0),20,'dark','prop',28);[cyl(f'자루 줄{i}',(0,-120-i*42,0),(0,-108-i*42,0),22,'gold','prop',28) for i in range(6)];cyl('자루 끝',(0,-410,0),(0,-368,0),32,'gold','prop',28)
def pose_gs(u):   # u: 톱니 몇 칸 나갔나
    p=GS['pitch'];f=u%1;T=Matrix.Translation;M=dict(prop=Matrix.Identity(4),w_teeth1=T((0,f*p*mm,0)),w_teeth2=T((0,(1-f if f else 0)*p*mm,0)),m_gear1=Matrix.Rotation(radians(u*360/GS['n']),4,'Z'))
    for o,b in OB.values():o.matrix_world=M[b]
    bpy.context.view_layer.update()
