/* 퀴즈쇼 참가자: 무대에 서는 사람 24가지와 그 동작.
   - 몸 조각(머리·몸통·다리·발)은 Quaternius 의 CC0 인물 13명(assets/quiz/출처.md)을 tools 로 가볍게 줄여 한 파일(people.bin)에 담은 것.
     조각을 섞고 피부·머리·옷 색과 소품(안경·모자·헤드폰 등, 코드로 만든 도형)을 얹어 서로 다른 24명을 만듦. 한 사람 = 그리기 한 번.
   - 뼈는 기본 자세(두 팔 벌림)에서 회전이 모두 0. 동작은 '손이 갈 자리·허리·고개' 숫자로 적고 팔다리는 두 마디 풀이(IK)로 맞춤
     → 몸집이 달라도 손이 제자리에 가고, 동작 사이가 부드럽게 이어짐.
   - 정답이 나오기 전 몸짓은 자리·문제 번호로만 정함(맞았는지와 상관없음). */
(function(){
"use strict";
var T=null,D=null,BI={},mat=null,HS=1.3;
/* ───── 모습 24가지 ─────
   s 성별, p [머리,몸통,다리,발] 조각, sk 피부, hr 머리색, c 옷 색(조각 글자 h·b·l·f + 재질 이름), x 소품 */
var SK=["#f3c9a5","#e8b48c","#d39a6e","#b57a4f","#8a5636","#633c26"];
var LOOKS=[
 {s:"m",p:["casual","hoodie","casual","casual"],sk:0,hr:"#2a1c14",c:{"b.Purple":"#e8604c","l.LightBlue":"#3b4f7a","f.Red_Dark":"#e8e4da"},x:[["glasses","#20222c"]]},
 {s:"f",p:["awoman_b","awoman_b","awoman_b","awoman_b"],sk:0,hr:"#e0b060",c:{"b.White":"#fff3d6","l.Orange":"#2f7f78","f.Grey":"#e8604c"},x:[["ribbon","#e8604c"]]},
 {s:"m",p:["business","business","business","business"],sk:1,hr:"#1c1614",c:{"b.Suit":"#2c3a5e","b.Tie":"#d8413c","l.Suit":"#2c3a5e","f.Black":"#1c1a1e"},x:[]},
 {s:"f",p:["awoman_a","awoman_a","awoman_a","awoman_a"],sk:0,hr:"#b5402a",c:{"b.LimeGreen":"#3fa66a","l.LimeGreen":"#3fa66a","f.Red":"#e6d9c0"},x:[]},
 {s:"m",p:["farmer","farmer","farmer","farmer"],sk:2,hr:"#c9b07a",c:{"b.Brown":"#d65a45","b.LightBlue":"#3f6fae","l.LightBlue":"#3f6fae","h.Beige":"#e2cc92","h.Red":"#c0392b","b.Beige":"#d9b98a"},x:[]},
 {s:"f",p:["punk_a","punk_a","punk_a","punk_a"],sk:1,hr:"#e34aa8",c:{"b.Pink":"#e34aa8","b.Black":"#2a2630","l.Black":"#2e2a38","f.Black":"#241f2a","h.Pink":"#e34aa8"},x:[]},
 {s:"m",p:["king_a","king_a","king_a","king_a"],sk:1,hr:"#eceae4",c:{"b.Metal":"#b9c4d6","b.Metal_Dark":"#7d879c","b.Blue":"#7b3fb0","b.Beige":"#e8cf8a","l.Metal":"#aab4c6","l.DarkBrown":"#5a4636","l.Metal_Dark":"#7d879c","f.Metal":"#aab4c6"},x:[]},
 {s:"f",p:["adventurer_a","adventurer_a","adventurer_a","adventurer_a"],sk:2,hr:"#3a2418",c:{"b.LightGreen":"#8a9a4a","b.Green":"#5c6a30","l.LightGreen":"#c7a566"},x:[["cap","#c7a566","#8a6a3a"]]},
 {s:"m",p:["punk_b","punk_b","punk_b","punk_b"],sk:0,hr:"#2fb56a",c:{"b.Black":"#2a2a36","b.White":"#f2efe6","l.LightBlue":"#47526e","h.Red_Dark":"#1f8a4e","h.Red":"#35c878","f.Black":"#222028"},x:[]},
 {s:"m",p:["worker_a","worker_a","worker_a","worker_a"],sk:2,hr:"#8a4a20",c:{"b.LightBrown":"#6aa0d8","b.Worker_Vest":"#ff7a2e","b.Worker_Yellow":"#ffe04a","l.Brown":"#6b5a48","l.Brown2":"#54463a","h.Worker_Yellow":"#ffc928","f.Black":"#3a2f28"},x:[]},
 {s:"f",p:["awoman_b","awoman_a","awoman_a","awoman_b"],sk:4,hr:"#1b1412",c:{"b.LimeGreen":"#f0b429","l.LimeGreen":"#f0b429","b.Gold":"#fff0c0","f.Grey":"#ffffff"},x:[["bun","#1b1412"]]},
 {s:"m",p:["beach","beach","beach","beach"],sk:3,hr:"#241813",c:{"b.LightBrown":"#2fb5b0","l.Red_Dark":"#ff8a4c","l.White":"#fff4dc","f.Red_Dark":"#f0b429"},x:[["shades","#15161c"]]},
 {s:"m",p:["adventurer_b","adventurer_b","adventurer_b","adventurer_b"],sk:1,hr:"#5a3420",c:{"b.LightGreen":"#a8553a","b.Green":"#7c3a28","l.Brown":"#6d6a5a","l.Brown2":"#565446"},x:[]},
 {s:"f",p:["awoman_a","awoman_b","adventurer_a","adventurer_a"],sk:3,hr:"#2b1a14",c:{"b.White":"#8f6fe0","l.LightGreen":"#e9e2d0","l.White":"#e9e2d0","f.Brown2":"#7a4a2c","f.Brown_02":"#94613c"},x:[["phones","#f4f4f8","#8f6fe0"]]},
 {s:"m",p:["hoodie","casual","hoodie","hoodie"],sk:5,hr:"#120e0c",c:{"b.LightBrown":"#ffd23f","l.LightBlue":"#2d3350","f.Purple":"#e8604c"},x:[["phones","#23252e","#e8604c"]]},
 {s:"f",p:["punk_a","adventurer_a","awoman_b","adventurer_a"],sk:4,hr:"#3a7fe0",c:{"h.Pink":"#3a7fe0","b.LightGreen":"#4a90e2","b.Green":"#2c5fa8","b.White":"#eaf2ff","l.Orange":"#28304a","f.Brown2":"#2b2b36","f.Brown_02":"#3b3b4a"},x:[]},
 {s:"m",p:["beach","business","business","business"],sk:4,hr:"#16100e",c:{"b.Suit":"#8c2f4a","b.Tie":"#f2c14a","l.Suit":"#8c2f4a","f.Black":"#2a1a1c"},x:[["bow","#f2c14a"]]},
 {s:"m",p:["casual","worker_a","casual","casual"],sk:3,hr:"#4a2c1a",c:{"b.LightBrown":"#efe6d2","b.Worker_Vest":"#3a6b50","b.Worker_Yellow":"#2c533d","l.LightBlue":"#8a6f4e","f.Red_Dark":"#4a3a30"},x:[["beanie","#d8a62a","#b8871a"]]},
 {s:"f",p:["awoman_b","punk_a","awoman_a","punk_a"],sk:1,hr:"#6b4028",c:{"b.Pink":"#ff8f6b","b.Black":"#fff0e6","l.LimeGreen":"#ff8f6b","f.Black":"#ffffff","f.Grey":"#ff8f6b"},x:[["glasses","#b3402e"],["ribbon","#fff0e6"]]},
 {s:"m",p:["hoodie","hoodie","farmer","casual"],sk:1,hr:"#c98a3a",c:{"b.Purple":"#5aa0ff","l.LightBlue":"#e7e0cf","f.Red_Dark":"#2f58a8"},x:[["cap","#e8604c","#b8402e"]]},
 {s:"m",p:["business","farmer","casual","farmer"],sk:5,hr:"#1a1412",c:{"b.Brown":"#fff4e0","b.LightBlue":"#6b4a9c","l.LightBlue":"#6b4a9c","b.Beige":"#f0d9b0"},x:[["glasses","#e9c24a"]]},
 {s:"f",p:["adventurer_a","punk_a","punk_a","punk_a"],sk:5,hr:"#1a1210",c:{"b.Pink":"#35c8b0","b.Black":"#1f4a48","l.Black":"#32384c","f.Black":"#ffd35a","f.Grey":"#fff4d0"},x:[["beanie","#ff6f91","#d84a70"]]},
 {s:"m",p:["adventurer_b","hoodie","worker_a","worker_a"],sk:3,hr:"#2a1d18",c:{"b.Purple":"#3c8d5a","l.Brown":"#3c4660","l.Brown2":"#2f374c","f.Black":"#8a5a34"},x:[["beanie","#3b4664","#2a334c"]]},
 {s:"f",p:["awoman_a","adventurer_a","punk_a","punk_a"],sk:2,hr:"#8a5ad0",c:{"b.LightGreen":"#d84a4a","b.Green":"#a83238","b.White":"#fff4ea","l.Black":"#3a3040","f.Black":"#6a2a30"},x:[["shades","#2a1a3a"]]}
];
var HAIR={Hair:1,Hair_Brown:1,Hair_Blond:1,Hair_White:1,Moustache:1,Eyebrows:.8};
var DEF={Skin_Darker:"#8a5a3c",Eye:"#1b1514",Gold:"#f0c04a",Earrings:"#f0c04a",White:"#f4f1ea",Black:"#26242c",Grey:"#6a6c78",Brown:"#7a5636",Brown2:"#5e4028",Brown_02:"#8a6440",Beige:"#e0cda0",Red:"#c8402f",Red_Dark:"#a02c30"};
/* ───── 받기 ───── */
var loading=null;
function load(three,url){
  if(loading)return loading;T=three;
  return loading=fetch(url).then(function(r){if(!r.ok)throw new Error("people "+r.status);return r.arrayBuffer();}).then(function(b){
    var n=new DataView(b).getUint32(0,true);D=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n)));D.buf=b;D.off=4+n;
    D.by={};D.parts.forEach(function(p){D.by[p.n+"."+p.k]=p;});
    D.bones=D.bones.concat(["BrowL","BrowR","EyeL","EyeR","Mouth"]);D.bones.forEach(function(k,i){BI[k]=i;});
    mat=new T.MeshLambertMaterial({vertexColors:true});mat.color.setScalar(1.4);   /* 어두운 무대에서도 얼굴이 보이게 조금 밝게 */
    return true;
  });
}
function arr(p,k,C,n){return new C(D.buf,D.off+p[k],n);}
/* ───── 한 사람 조립 ───── */
function lin(h,m){var c=new T.Color(h);if(m)c.multiplyScalar(m);return [Math.round(c.r*255),Math.round(c.g*255),Math.round(c.b*255)];}
function Acc(){this.p=[];this.n=[];this.c=[];this.j=[];this.x=[];}
Acc.prototype.geo=function(g,col,bone,m){
  if(m)g.applyMatrix4(m);var P=g.attributes.position,N=g.attributes.normal,b=this.p.length/3,i,c=lin(col);
  for(i=0;i<P.count;i++){this.p.push(P.getX(i),P.getY(i),P.getZ(i));this.n.push(N.getX(i),N.getY(i),N.getZ(i));this.c.push(c[0],c[1],c[2]);this.j.push(bone);}
  if(g.index)for(i=0;i<g.index.count;i++)this.x.push(b+g.index.getX(i));else for(i=0;i<P.count;i++)this.x.push(b+i);
  g.dispose();
};
function mx(x,y,z,rx,ry,rz,sx,sy,sz){return new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx||0,ry||0,rz||0)),new T.Vector3(sx||1,sy||sx||1,sz||sx||1));}
/* 소품: 머리 크기(눈 높이 e, 앞 f)에 맞춤 */
function acc(A,a,F){
  var H=BI.Head,c=a[1],c2=a[2]||a[1],e=F.ey,z=F.ez,top=F.top,i;
  if(a[0]==="glasses"||a[0]==="shades"){
    var sh=a[0]==="shades";
    for(i=-1;i<2;i+=2){
      if(sh)A.geo(new T.SphereGeometry(.036,12,8),c,H,mx(i*.041,e-.002,z+.008,0,i*.12,0,1,.78,.3));
      else A.geo(new T.TorusGeometry(.031,.0055,6,18),c,H,mx(i*.041,e-.002,z+.018,0,i*.12,0,1,.9,1));
      A.geo(new T.BoxGeometry(.006,.008,.13),c,H,mx(i*.094,e+.006,z-.055,0,i*.05,0));
      A.geo(new T.BoxGeometry(.026,.008,.007),c,H,mx(i*.083,e+.006,z+.006,0,i*.5,0));
    }
    A.geo(new T.BoxGeometry(.024,.007,.008),c,H,mx(0,e+.004,z+.02));
  }else if(a[0]==="ribbon"){for(i=-1;i<2;i+=2)A.geo(new T.ConeGeometry(.03,.056,6),c,H,mx(.066+i*.03,e+.112-i*.012,.118,0,.35,i*Math.PI/2-.35,1,1,.55));A.geo(new T.SphereGeometry(.014,8,6),c,H,mx(.066,e+.112,.124));}
  else if(a[0]==="phones"){
    A.geo(new T.TorusGeometry(.13,.011,6,24,Math.PI),c,H,mx(0,e+.005,.02,-.05,0,0,1,1.2,1.5));
    for(i=-1;i<2;i+=2){A.geo(new T.CylinderGeometry(.043,.043,.034,16),c,H,mx(i*.128,e-.012,.022,0,0,Math.PI/2));A.geo(new T.CylinderGeometry(.028,.028,.012,16),c2,H,mx(i*.149,e-.012,.022,0,0,Math.PI/2));}
  }else if(a[0]==="cap"){
    A.geo(new T.SphereGeometry(.124,18,8,0,Math.PI*2,0,Math.PI/2),c,H,mx(0,e+.05,.028,-.1,0,0,.89,.94,1.1));
    A.geo(new T.CylinderGeometry(.085,.09,.012,18,1,false,-Math.PI/2,Math.PI),c2,H,mx(0,e+.05,z-.012,.16,0,0,1.05,1,1.15));
    A.geo(new T.SphereGeometry(.012,8,6),c2,H,mx(0,e+.172,.016));
  }else if(a[0]==="beanie"){
    A.geo(new T.SphereGeometry(.122,18,9,0,Math.PI*2,0,Math.PI/2),c,H,mx(0,e+.058,.026,-.14,0,0,.92,1,1.1));
    A.geo(new T.TorusGeometry(.118,.015,8,24),c2,H,mx(0,e+.06,.026,Math.PI/2-.14,0,0,.93,1.1,1.7));
    A.geo(new T.SphereGeometry(.03,10,8),c2,H,mx(0,e+.19,.008));
  }else if(a[0]==="bun"){A.geo(new T.SphereGeometry(.062,14,10),c,H,mx(0,top+.012,-.045));A.geo(new T.TorusGeometry(.036,.012,6,16),"#e8604c",H,mx(0,top-.03,-.036,Math.PI/2-.3,0,0));}
  else if(a[0]==="bow"){for(i=-1;i<2;i+=2)A.geo(new T.ConeGeometry(.026,.05,4),c,BI.Neck,mx(i*.026,F.neck,F.nz,0,0,i*Math.PI/2,1,1,.6));A.geo(new T.SphereGeometry(.013,8,6),c,BI.Neck,mx(0,F.neck,F.nz+.005));}
}
var GEO={};
function geoOf(li){
  if(GEO[li])return GEO[li];
  var L=LOOKS[li],rig=D.rigs[L.s],K=["head","body","legs","feet"],ps=K.map(function(k,i){return D.by[L.p[i]+"."+k];}),nv=0,ni=0;
  var A=new Acc(),F={ey:0,ez:0,n:0,top:0},hd=ps[0],bx=rig.slice(),i,k;
  /* 눈·눈썹 자리: 재질 이름으로 찾음(여자 머리는 'Brown' 하나에 눈·눈썹이 같이 있어 높이로 나눔) */
  var hp=arr(hd,"p",Int16Array,hd.v*3),hc=arr(hd,"c",Uint8Array,hd.v),fem=L.s==="f",em=fem?"Brown":"Eye",face=new Int8Array(hd.v),lo=9,hi=-9,g={};
  for(i=0;i<hd.v;i++){if(hd.mats[hc[i]]===em){var y=hp[i*3+1]/8192;lo=Math.min(lo,y);hi=Math.max(hi,y);}F.top=Math.max(F.top,hd.mats[hc[i]]==="Skin"||HAIR[hd.mats[hc[i]]]?hp[i*3+1]/8192:0);}
  var cut=fem?F.cut=(D.cut&&D.cut[L.p[0]])||1.713:9;
  for(i=0;i<hd.v;i++){
    var mn=hd.mats[hc[i]],X=hp[i*3]/8192,Y=hp[i*3+1]/8192,Z=hp[i*3+2]/8192,b=null;
    if(mn===em)b=Y<cut?"Eye":"Brow";else if(!fem&&mn==="Eyebrows"&&Y>1.66)b="Brow";
    if(!b)continue;b+=X>0?"L":"R";face[i]=BI[b];var q=g[b]=g[b]||{x:0,y:0,z:0,n:0};F.fz=Math.max(F.fz||0,b.indexOf("Eye")===0?Z:0);q.x+=X;q.y+=Y;q.z+=Z;q.n++;
  }
  ["BrowL","BrowR","EyeL","EyeR"].forEach(function(k){var q=g[k];bx.push(q?[q.x/q.n,q.y/q.n,q.z/q.n]:[0,1.7,.1]);});
  F.ey=(bx[BI.EyeL][1]+bx[BI.EyeR][1])/2;F.ez=(bx[BI.EyeL][2]+bx[BI.EyeR][2])/2;F.neck=1.475;F.nz=.075;
  bx.push([0,F.ey-.082,F.ez+.012]);
  L.x.forEach(function(a){acc(A,a,F);});
  var hat=L.x.some(function(a){return a[0]==="cap"||a[0]==="beanie";});
  /* 눈에 작은 빛점: 살아 있는 눈처럼 */
  ["EyeL","EyeR"].forEach(function(k){var q=bx[BI[k]];A.geo(new T.CircleGeometry(.0042,8),"#ffffff",BI[k],mx(q[0]+.004,q[1]+.0065,F.fz+.0025));});
  /* 입: 살짝 휜 띠(위·아래로 휘는 정도는 뼈 크기로) */
  var beard=hd.mats.indexOf("Moustache")>=0||L.p[0]==="adventurer_b"||L.p[0]==="king_a";
  if(!beard){var S=[],n=9;for(i=0;i<n;i++){var u=i/(n-1)*2-1;S.push(u);}
    var gm=new T.BufferGeometry(),pp=[],nn=[],xx=[];S.forEach(function(u,i){var w=.0052*(1-.55*u*u),yy=.011*u*u-.004,zz=-.010*u*u;pp.push(u*.026,yy+w,zz,u*.026,yy-w,zz);nn.push(0,0,1,0,0,1);if(i)xx.push(i*2-2,i*2-1,i*2,i*2-1,i*2+1,i*2);});
    gm.setAttribute("position",new T.Float32BufferAttribute(pp,3));gm.setAttribute("normal",new T.Float32BufferAttribute(nn,3));gm.setIndex(xx);
    A.geo(gm,L.sk>3?"#3a1512":"#8c3a34",BI.Mouth,mx(0,bx[BI.Mouth][1],bx[BI.Mouth][2]));}
  ps.forEach(function(p){nv+=p.v;ni+=p.i;});nv+=A.p.length/3;ni+=A.x.length;
  var pos=new Float32Array(nv*3),nor=new Int8Array(nv*4),col=new Uint8Array(nv*4),ji=new Uint8Array(nv*4),jw=new Uint8Array(nv*4),ix=new Uint16Array(ni),o=0,oi=0;
  ps.forEach(function(p,pi){
    var P=arr(p,"p",Int16Array,p.v*3),N=arr(p,"q",Int8Array,p.v*4),C=arr(p,"c",Uint8Array,p.v),J=arr(p,"j",Uint8Array,p.v*4),Wt=arr(p,"w",Uint8Array,p.v*4),X=arr(p,"x",Uint16Array,p.i),i;
    var cl=p.mats.map(function(m){var k="hblf".charAt(pi)+"."+m;if(L.c[k])return lin(L.c[k]);if(m==="Skin")return lin(SK[L.sk]);if(m==="Skin_Darker")return lin(SK[L.sk],.7);
      if(pi===0&&fem&&m==="Brown")return lin("#2a1a14");if(pi===0&&(HAIR[m]||fem&&m==="Red"))return lin(L.hr,(HAIR[m]||1)*(m==="Hair_Brown"&&p.mats.indexOf("Hair_Blond")>=0?.8:1));return lin(DEF[m]||"#888888");});
    for(i=0;i<p.v*3;i++)pos[o*3+i]=P[i]/8192;
    /* 모자를 쓰면 머리카락 윗부분을 모자 안으로 눌러 넣음 */
    if(pi===0&&hat)for(i=0;i<p.v;i++){var u=(o+i)*3,hy=pos[u+1]-(F.ey+.03);if(hy<0)continue;var hx=pos[u],hz=pos[u+2]-.026,rr=Math.sqrt(hx*hx+hy*hy/1.02+hz*hz/1.2),mxr=.1;if(rr>mxr){var kk=mxr/rr;pos[u]*=kk;pos[u+1]=F.ey+.03+hy*kk;pos[u+2]=.026+hz*kk;}}
    nor.set(N,o*4);ji.set(J,o*4);jw.set(Wt,o*4);
    for(i=0;i<p.v;i++){var c=cl[C[i]];col[(o+i)*4]=c[0];col[(o+i)*4+1]=c[1];col[(o+i)*4+2]=c[2];col[(o+i)*4+3]=255;
      /* 목 아래쪽: 머리를 키워도 목이 몸에서 뜨지 않게 목뼈에만 붙이고 조금 내려 끼움 */
      if(pi===0&&p.mats[C[i]]==="Skin"&&P[i*3+1]/8192<(fem?1.552:1.53)&&Math.abs(P[i*3])<.075*8192){pos[(o+i)*3+1]-=.03;ji.set([BI.Neck,0,0,0],(o+i)*4);jw.set([255,0,0,0],(o+i)*4);}
      if(pi===0&&face[i]){ji.set([face[i],0,0,0],(o+i)*4);jw.set([255,0,0,0],(o+i)*4);}}
    for(i=0;i<p.i;i++)ix[oi+i]=X[i]+o;
    o+=p.v;oi+=p.i;
  });
  for(i=0;i<A.j.length;i++){k=o+i;pos.set([A.p[i*3],A.p[i*3+1],A.p[i*3+2]],k*3);nor.set([A.n[i*3]*127,A.n[i*3+1]*127,A.n[i*3+2]*127,0],k*4);col.set([A.c[i*3],A.c[i*3+1],A.c[i*3+2],255],k*4);ji[k*4]=A.j[i];jw[k*4]=255;}
  for(i=0;i<A.x.length;i++)ix[oi+i]=A.x[i]+o;
  var G=new T.BufferGeometry();
  G.setAttribute("position",new T.BufferAttribute(pos,3));G.setAttribute("normal",new T.BufferAttribute(nor,4,true));G.setAttribute("color",new T.BufferAttribute(col,4,true));
  G.setAttribute("skinIndex",new T.BufferAttribute(ji,4));G.setAttribute("skinWeight",new T.BufferAttribute(jw,4,true));G.setIndex(new T.BufferAttribute(ix,1));
  return GEO[li]={g:G,rest:bx,tri:ni/3};
}
/* ───── 자세 숫자 ───── */
var KEY=("jy hx hy hz hyw hpt hrl sp sy sr np ny nr shL shR "+["l","r"].map(function(s){return ["x","y","z","ex","ey","ez","px","py","pz","b","c"].map(function(k){return s+k;}).join(" ");}).join(" ")+" flx fly flz frx fry frz sm mo bw bk").split(" "),NK=KEY.length,KI={};
KEY.forEach(function(k,i){KI[k]=i;});
var ARM={down:[.23,-.375,.03,.5,0,-1,-1,0,.15,.12,.45],                        /* 팔 내림 */
  desk:[.15,-.33,.25,.8,-.3,-.6,0,-1,.1,-.45,.12],                             /* 단상 위에 손 */
  chin:[.035,.02,.205,.55,-1,.1,-.15,.35,-1,.35,.72],                          /* 턱 괴기 */
  cross:[-.075,-.135,.215,.8,-.5,-.1,-.1,-.1,-1,.1,.4],                        /* 팔짱(위) */
  crossu:[-.03,-.175,.17,.8,-.5,-.1,-.1,-.2,-1,.35,.7],                        /* 팔짱(아래) */
  hip:[.225,-.285,.02,1,.1,-.55,-.5,-.7,-.2,.5,.3],                            /* 허리에 손 */
  temple:[.185,.2,.13,1,-.45,.1,-1,.1,-.2,.3,.65],                             /* 관자놀이 */
  scratch:[.2,.33,-.02,1,.1,-.15,-1,-.3,.1,.55,.45],                           /* 머리 긁기 */
  up:[.36,.345,.03,.7,-.2,-.5,-.2,.1,1,0,.05],                                 /* 만세 */
  fistup:[.27,.36,.07,.7,-.2,.1,-.9,0,.3,0,1],                                 /* 주먹 위로 */
  fist:[.2,-.04,.25,.7,-1,-.1,-1,0,-.1,.1,1],                                  /* 주먹 가슴 앞 */
  head:[.185,.31,.05,1,.25,.25,-1,-.35,-.05,.6,.18],                           /* 머리 감싸기 */
  palm:[.05,.17,.235,.75,-.7,.35,-.1,.05,-1,.3,.1],                            /* 얼굴 가리기 */
  clap:[.095,-.07,.29,.9,-.6,-.1,-1,0,0,0,.05],                                  /* 손뼉 */
  shrug:[.33,-.17,.2,.4,-1,-.35,-.1,1,.1,.35,.1]};                             /* 으쓱 */
function pose(){var a=new Float32Array(NK);arm(a,"l","down");arm(a,"r","down");return a;}
function arm(a,s,n,dx,dy,dz){var k=KI[s+"x"],v=ARM[n],i;for(i=0;i<11;i++)a[k+i]=v[i];a[k]+=dx||0;a[k+1]+=dy||0;a[k+2]+=dz||0;}
function armMix(a,s,n1,n2,f){var k=KI[s+"x"],i;for(i=0;i<11;i++)a[k+i]=ARM[n1][i]+(ARM[n2][i]-ARM[n1][i])*f;}
function set(a,o){for(var k in o)a[KI[k]]=o[k];}
function add(a,k,v){a[KI[k]]+=v;}
var sin=Math.sin,PI=Math.PI;
function sm(x){x=x<0?0:x>1?1:x;return x*x*(3-2*x);}
function env(t,a,b,f){return sm(t/f>=0&&t>a?(t-a)/f:0)*(1-sm((t-b)/f));}       /* a~b 사이만 1 */
function hop(t,p,h){var u=(t%p)/p;return u<.62?4*h*(u/.62)*(1-u/.62):0;}
function dip(t,p){var u=(t%p)/p;return u<.62?0:sin((u-.62)/.38*PI);}
function breathe(a,t,w){var b=sin(t*1.9);add(a,"sp",b*.012);add(a,"shL",b*.02);add(a,"shR",b*.02);add(a,"hx",sin(t*.55)*.012*w);add(a,"hrl",sin(t*.55)*.02*w);add(a,"sr",-sin(t*.55)*.02*w);add(a,"ny",sin(t*.37+1)*.1*w);add(a,"nr",sin(t*.8)*.02*w);}
/* 동작 표. t 는 그 동작을 시작한 뒤 흐른 초 */
var ACT={
  ready:[function(a,t){set(a,{np:-.1});arm(a,"l","desk");arm(a,"r","desk");breathe(a,t,1);},
         function(a,t){set(a,{np:-.12,nr:.05});breathe(a,t,1.2);},
         function(a,t){set(a,{np:-.1,nr:-.05});arm(a,"l","hip");arm(a,"r","desk");breathe(a,t,1);}],
  /* 생각하기 여섯 가지 */
  think:[function(a,t){arm(a,"r","chin");arm(a,"l","crossu",-.02,-.02,.03);set(a,{np:.1,nr:-.1,sp:.05,bw:-.2});add(a,"ny",sin(t*.7)*.12);breathe(a,t,.7);},
         function(a,t){arm(a,"r","cross");arm(a,"l","crossu");set(a,{np:-.16,nr:.12,bw:.4});add(a,"ny",.16+sin(t*.6)*.12);breathe(a,t,.8);},
         function(a,t){arm(a,"r","scratch",0,sin(t*9)*.012*env(t%3,0,1.6,.3),0);arm(a,"l","hip");set(a,{np:.06,nr:.16,bw:-.4});breathe(a,t,.7);},
         function(a,t){var k=env(t%2.4,.2,1.3,.25);arm(a,"l","temple",-.012*k*Math.max(0,sin(t*8)),0,0);arm(a,"r","desk");set(a,{np:.1,nr:.12,sp:.05,bw:-.3});breathe(a,t,.7);},
         function(a,t){arm(a,"l","desk");arm(a,"r","desk",0,Math.max(0,sin(t*7))*.022*env(t%3,.3,2,.3),0);set(a,{np:.16,sp:.14,bw:-.5,ny:.12*sin(t*.8)});breathe(a,t,.6);},
         function(a,t){arm(a,"l","chin",0,-.01,0);arm(a,"r","hip");set(a,{np:-.2,nr:-.14,bw:.5});add(a,"ny",-.15+sin(t*.5)*.14);breathe(a,t,.8);}],
  /* 고른 뒤: 단추를 누르고 담담하게 기다림(맞았는지 드러나지 않게 자리·문제 번호로만 고름) */
  picked:[function(a,t){press(a,t,"r");arm(a,"l","desk");breathe(a,t,1);},
          function(a,t){press(a,t,"r");if(t>.75){var f=sm((t-.75)/.5);armMix(a,"r","desk","cross",f);armMix(a,"l","desk","crossu",f);}else arm(a,"l","desk");breathe(a,t,1);},
          function(a,t){press(a,t,"l");arm(a,"r","down");breathe(a,t,1.2);},
          function(a,t){press(a,t,"r");if(t>.75){var f=sm((t-.75)/.5);armMix(a,"r","desk","hip",f);armMix(a,"l","desk","hip",f);}else arm(a,"l","desk");breathe(a,t,1);}],
  /* 맞힘 다섯 가지 */
  good:[function(a,t){var p=.62,e=1-sm((t-3)/.6);set(a,{sm:1,mo:.8,bw:.8,np:-.18*e,jy:hop(t,p,.15)*e});add(a,"hy",-.05*dip(t,p)*e);armMix(a,"l","desk","fistup",e);armMix(a,"r","desk","fistup",e);add(a,"ly",-.05*dip(t,p)*e);add(a,"ry",-.05*dip(t,p)*e);breathe(a,t,1);},
        function(a,t){var k=Math.max(0,sin(t*7.4)),e=1-sm((t-2.8)/.6);armMix(a,"r","fist","fistup",0);add(a,"ry",(.1-.2*k)*e);add(a,"rz",-.05*k*e);arm(a,"l","hip");set(a,{sm:1,mo:.7*e,bw:.5,sy:.22*e,sp:.06+.1*k*e,np:.02,nr:-.06});add(a,"hy",-.045*k*e);breathe(a,t,.7);},
        function(a,t){var c=Math.abs(sin(t*8.5)),e=1-sm((t-3.4)/.6);arm(a,"l","clap",c*.1,.0,0);arm(a,"r","clap",c*.1,.0,0);set(a,{sm:1,mo:.5,bw:.7,np:-.05});add(a,"hrl",sin(t*4.2)*.05*e);add(a,"sr",-sin(t*4.2)*.07*e);add(a,"hy",-.015+.015*sin(t*8.5));breathe(a,t,.5);},
        function(a,t){var w=sin(t*5.2),e=1-sm((t-3.2)/.6);armMix(a,"l","hip","up",e);armMix(a,"r","hip","up",e);add(a,"lx",w*.05*e);add(a,"rx",-w*.05*e);set(a,{sm:1,mo:.9*e,bw:.9,np:-.16*e});add(a,"hx",w*.05*e);add(a,"hrl",w*.09*e);add(a,"sr",-w*.13*e);add(a,"hy",-.02);breathe(a,t,.5);},
        function(a,t){var w=sin(t*6.2),e=1-sm((t-3.2)/.6);arm(a,"l","fist",0,w*.07*e,0);arm(a,"r","fist",0,-w*.07*e,0);set(a,{sm:1,mo:.6*e,bw:.6,np:-.04});add(a,"sy",w*.2*e);add(a,"hyw",-w*.12*e);add(a,"hy",-.03+.03*Math.abs(w)*e);add(a,"nr",w*.08*e);breathe(a,t,.4);}],
  /* 틀림 다섯 가지 */
  bad:[function(a,t){var e=sm(t/.3);arm(a,"l","head");arm(a,"r","head");set(a,{sm:-1,mo:.5,bw:-1,sp:.12+.2*sm((t-.5)/.8),np:.1+.3*sm((t-.5)/.8)});add(a,"ny",sin(t*3.2)*.16*env(t,.9,3.6,.4));add(a,"hy",-.03*e);breathe(a,t,.4);},
       function(a,t){arm(a,"r","palm");arm(a,"l","hip");set(a,{sm:-1,bw:-1,np:.26,sp:.13,nr:.05});add(a,"ny",sin(t*2.6)*.12*env(t,.7,3.2,.4));breathe(a,t,.5);},
       function(a,t){var e=sm((t-.15)/.7);armMix(a,"l","down","desk",e);armMix(a,"r","down","desk",e);add(a,"ly",.05*e);add(a,"ry",.05*e);set(a,{sm:-1,bw:-1,sp:.42*e,hpt:.12*e,np:.42*e});add(a,"hz",-.05*e);add(a,"shL",.12*e);add(a,"shR",.12*e);add(a,"sp",.02*sin(t*2.2));},
       function(a,t){var e=env(t,.05,1.7,.3),s=sm((t-1.9)/.6);armMix(a,"l","shrug","down",1-e);armMix(a,"r","shrug","down",1-e);set(a,{sm:-1,bw:.3-1.2*s,np:.05+.33*s,nr:.14*e,sp:.05+.12*s,shL:.3*e-.1*s,shR:.3*e-.1*s});add(a,"ny",sin(t*3)*.14*env(t,2.2,4,.4));breathe(a,t,.5);},
       function(a,t){var e=1-sm((t-2.3)/.6);arm(a,"l","head",0,.0,-.02);arm(a,"r","head",0,.0,-.02);if(t>2.3){armMix(a,"l","down","head",e);armMix(a,"r","down","head",e);}set(a,{sm:-1,mo:.7*e,bw:-.8,np:-.32*e+.36*(1-e),sp:-.14*e+.16*(1-e)});add(a,"sr",sin(t*2.4)*.07*e);add(a,"hx",sin(t*2.4)*.03*e);breathe(a,t,.4);}],
  /* 탈락한 뒤 구경 */
  out:[function(a,t){set(a,{sm:-.6,bw:-.6,np:.2,sp:.1});breathe(a,t,.8);},
       function(a,t){arm(a,"r","cross");arm(a,"l","crossu");set(a,{sm:-.5,bw:-.4,np:.1});breathe(a,t,1);},
       function(a,t){arm(a,"l","desk");arm(a,"r","desk");set(a,{sm:-.6,bw:-.6,np:.16,sp:.15});breathe(a,t,.8);}],
  /* 우승 */
  win:[function(a,t){var p=.66,e=.55+.45*env(t%6,.0,4,.5);set(a,{sm:1,mo:.9,bw:.9,np:-.2,jy:hop(t,p,.2)*e});add(a,"hy",-.06*dip(t,p));arm(a,"l","up",0,-.06*dip(t,p),0);arm(a,"r","fistup",0,-.06*dip(t,p),0);add(a,"sy",sin(t*1.6)*.25);},
       function(a,t){var w=sin(t*5);set(a,{sm:1,mo:.9,bw:.9,np:-.14});arm(a,"l","fistup",0,w*.05,0);arm(a,"r","fistup",0,-w*.05,0);add(a,"hx",w*.05);add(a,"hrl",w*.09);add(a,"sr",-w*.13);add(a,"sy",sin(t*2.5)*.2);add(a,"jy",hop(t,1.26,.09));}],
  /* 끝: 나머지는 손뼉 */
  clap:[function(a,t){var c=Math.abs(sin(t*6));arm(a,"l","clap",c*.08,-.03,0);arm(a,"r","clap",c*.08,-.03,0);set(a,{sm:.7,bw:.3});breathe(a,t,1);},
        function(a,t){var c=Math.abs(sin(t*5.2+1));arm(a,"l","clap",c*.07,-.06,-.02);arm(a,"r","clap",c*.07,-.06,-.02);set(a,{sm:.5,bw:.2,nr:.06});breathe(a,t,1.2);}]
};
function press(a,t,s){var d=t<.3?sm(t/.3)*.6-1.2*sin(Math.min(1,t/.3)*PI)*.0:0,k=sin(Math.min(1,t/.5)*PI);arm(a,s,"desk",-.05*k,.07*sin(Math.min(1,t/.26)*PI)-.03*sin(Math.max(0,Math.min(1,(t-.26)/.24))*PI),.04*k);set(a,{sp:.12*k,np:.12*k-.02});}
/* ───── 뼈에 옮기기 ───── */
var V=null;
function tmp(){if(V)return V;var i,o={v:[],q:[]};for(i=0;i<14;i++)o.v.push(new T.Vector3());for(i=0;i<10;i++)o.q.push(new T.Quaternion());o.e=new T.Euler();o.m=new T.Matrix4();return V=o;}
function qe(q,x,y,z){V.e.set(x,y,z,"YXZ");return q.setFromEuler(V.e);}
function basis(q,a,b){ /* a=x축(정규), b≈y축 → 회전 */
  var x=V.v[10].copy(a).normalize(),z=V.v[11].crossVectors(x,b);if(z.lengthSq()<1e-6)z.set(0,0,1);z.normalize();var y=V.v[12].crossVectors(z,x);
  V.m.makeBasis(x,y,z);return q.setFromRotationMatrix(V.m);
}
function Man(li,seed){
  var g=geoOf(li),i,self=this;tmp();this.li=li;this.rest=g.rest;this.seed=seed;
  var par={Hips:null,Abdomen:"Hips",Torso:"Abdomen",Chest:"Torso",Neck:"Chest",Head:"Neck","UpperLeg.L":"Hips","UpperLeg.R":"Hips",BrowL:"Head",BrowR:"Head",EyeL:"Head",EyeR:"Head",Mouth:"Head"};
  ["L","R"].forEach(function(s){par["Shoulder."+s]="Chest";par["UpperArm."+s]="Shoulder."+s;par["LowerArm."+s]="UpperArm."+s;par["Wrist."+s]="LowerArm."+s;par["Fing."+s]="Wrist."+s;par["Tip."+s]="Fing."+s;par["Thumb."+s]="Wrist."+s;par["LowerLeg."+s]="UpperLeg."+s;par["Foot."+s]="LowerLeg."+s;});
  this.b=D.bones.map(function(n){var b=new T.Bone();b.name=n;return b;});
  D.bones.forEach(function(n,i){var p=par[n],r=g.rest[i],q=p?g.rest[BI[p]]:[0,0,0];self.b[i].position.set(r[0]-q[0],r[1]-q[1],r[2]-q[2]);if(p)self.b[BI[p]].add(self.b[i]);});
  this.o=new T.Group();this.o.add(this.b[0]);
  var inv=g.rest.map(function(r){return new T.Matrix4().makeTranslation(-r[0],-r[1],-r[2]);});
  this.mesh=new T.SkinnedMesh(g.g,mat);this.mesh.frustumCulled=false;this.o.add(this.mesh);
  this.mesh.bind(new T.Skeleton(this.b,inv),new T.Matrix4());
  this.b[BI.Head].scale.setScalar(HS);this.hip0=this.b[0].position.clone();
  this.lim=1;this.cur=pose();this.from=pose();this.tg=pose();this.act="";this.t=0;this.delay=0;this.mix=1;this.sp=.94+.12*((seed*.618)%1);this.next=null;this.bl=1+(seed*1.7)%3;
  this.play("ready",0,true);
}
Man.prototype={
  /* 동작 바꾸기. n = 몇 번째 변형, now = 바로 */
  play:function(a,n,now,delay){var L=ACT[a];if(!L)return;n=((n|0)%L.length+L.length)%L.length;if(this.act===a&&this.n===n&&!this.next)return;if(this.next&&this.next.a===a&&this.next.n===n)return;
    if(now||!delay){this.go(a,n);if(now)this.mix=1;}else this.next={a:a,n:n,d:delay};},
  go:function(a,n){this.act=a;this.n=n;this.fn=ACT[a][n];this.from.set(this.cur);this.mix=0;this.t=0;this.next=null;this.mt=a==="good"||a==="bad"||a==="win"?.26:.42;},
  update:function(dt){
    if(this.next){this.next.d-=dt;if(this.next.d<=0)this.go(this.next.a,this.next.n);}
    if(this.act==="think"&&!this.next&&this.t>5.5+this.seed%4)this.go("think",(this.n+1+(this.seed|0)%4)%ACT.think.length);   /* 오래 생각하면 자세를 바꿈 */
    this.t+=dt*this.sp;this.mix=Math.min(1,this.mix+dt/this.mt);
    var a=this.tg,i,f=sm(this.mix);a.fill(0);arm(a,"l","down");arm(a,"r","down");this.fn(a,this.t);
    a[KI.lx]=Math.min(a[KI.lx],this.lim);a[KI.rx]=Math.min(a[KI.rx],this.lim);   /* 화면 끝에 선 사람은 팔을 덜 벌림(view.js 가 정함) */
    this.bl-=dt;if(this.bl<0){if(this.bl<-.16)this.bl=1.8+((this.seed*7.3+this.t)%1)*3;else a[KI.bk]=1;}
    for(i=0;i<NK;i++)this.cur[i]=this.from[i]+(a[i]-this.from[i])*f;
    this.apply(this.cur);
  },
  apply:function(a){
    var B=this.b,R=this.rest,k=KI,v=V.v,q=V.q,i,s;
    B[0].position.set(this.hip0.x+a[k.hx],this.hip0.y+a[k.hy]+a[k.jy],this.hip0.z+a[k.hz]);
    qe(B[0].quaternion,a[k.hpt],a[k.hyw],a[k.hrl]);
    qe(B[1].quaternion,a[k.sp]*.3,a[k.sy]*.3,a[k.sr]*.3);qe(B[2].quaternion,a[k.sp]*.4,a[k.sy]*.4,a[k.sr]*.4);qe(B[3].quaternion,a[k.sp]*.3,a[k.sy]*.3,a[k.sr]*.3);
    qe(B[4].quaternion,a[k.np]*.4,a[k.ny]*.4,a[k.nr]*.4);qe(B[5].quaternion,a[k.np]*.6,a[k.ny]*.6,a[k.nr]*.6);
    /* 가슴의 자리와 방향(모델 기준) */
    var Pc=v[0].copy(B[0].position),Qc=q[0].copy(B[0].quaternion);
    for(i=1;i<4;i++){Pc.add(v[1].copy(B[i].position).applyQuaternion(Qc));Qc.multiply(B[i].quaternion);}
    for(s=0;s<2;s++){
      var L=s===0,x=L?1:-1,S=L?".L":".R",iS=BI["Shoulder"+S],iU=BI["UpperArm"+S],iF=BI["LowerArm"+S],iW=BI["Wrist"+S],o=k[(L?"l":"r")+"x"];
      /* 어깨: 손이 어깨보다 높으면 같이 올라감 */
      var rs=a[L?k.shL:k.shR]+Math.max(0,a[o+1]+.02)*1.05;rs=Math.min(.55,rs);
      B[iS].quaternion.setFromAxisAngle(v[1].set(0,0,1),x*rs);
      var Qs=q[1].copy(Qc).multiply(B[iS].quaternion);
      var Sp=v[2].copy(B[iS].position).applyQuaternion(Qc).add(Pc).add(v[1].copy(B[iU].position).applyQuaternion(Qs));
      /* 손목이 갈 자리: 가슴 한가운데 어깨 높이에서 잰 값 */
      var Tg=v[3].set(x*a[o],a[o+1]+R[iU][1]-R[3][1],a[o+2]+R[iU][2]-R[3][2]).applyQuaternion(Qc).add(Pc);
      var ua=B[iF].position,fa=B[iW].position,l1=ua.length(),l2=fa.length();
      var d=v[4].subVectors(Tg,Sp),len=Math.max(Math.abs(l1-l2)+.02,Math.min(l1+l2-.004,d.length()));d.normalize();
      var h=v[5].set(x*a[o+3],a[o+4],a[o+5]).applyQuaternion(Qc);h.addScaledVector(d,-h.dot(d));if(h.lengthSq()<1e-5)h.set(0,-1,0);h.normalize();
      var ca=(l1*l1+len*len-l2*l2)/(2*l1*len),sa=Math.sqrt(Math.max(0,1-ca*ca));
      var u=v[6].copy(d).multiplyScalar(ca).addScaledVector(h,sa),w=v[7].copy(Sp).addScaledVector(d,len).sub(v[8].copy(Sp).addScaledVector(u,l1)).normalize();
      /* 위팔: 기본 자세의 (팔 방향, 앞) → (새 방향, 팔꿈치 접히는 쪽) */
      var Q0=basis(q[2],ua,v[9].set(0,0,1)).invert(),Qu=basis(q[3],u,v[9].copy(h).negate()).multiply(Q0);
      var Ql=q[4].setFromUnitVectors(v[8].copy(fa).normalize().applyQuaternion(Qu),w).multiply(Qu);
      /* 손: 손바닥 방향에 맞춰 팔을 비틂(아래팔이 절반을 나눠 가짐) */
      var pn=v[8].set(x*a[o+6],a[o+7],a[o+8]).applyQuaternion(Qc);
      var Qh=basis(q[5],w,pn).multiply(basis(q[2],fa,v[9].set(0,-1,0)).invert());
      Ql.slerp(Qh,.5);
      B[iU].quaternion.copy(q[6].copy(Qs).invert()).multiply(Qu);
      B[iF].quaternion.copy(q[6].copy(Qu).invert()).multiply(Ql);
      B[iW].quaternion.copy(q[6].copy(Ql).invert()).multiply(Qh).multiply(q[7].setFromAxisAngle(v[9].set(0,0,1),-x*a[o+9]));
      var c=a[o+10];
      B[BI["Fing"+S]].quaternion.setFromAxisAngle(v[9].set(0,0,1),-x*c*1.45);B[BI["Tip"+S]].quaternion.setFromAxisAngle(v[9],-x*c*1.5);
      B[BI["Thumb"+S]].quaternion.setFromAxisAngle(v[9].set(0,1,0),x*c*.75);
      /* 다리: 발은 바닥에, 무릎은 앞으로 */
      var iA=BI["UpperLeg"+S],iB=BI["LowerLeg"+S],iC=BI["Foot"+S],Qp=q[6].copy(B[0].quaternion);
      var Hp=v[2].copy(B[iA].position).applyQuaternion(Qp).add(B[0].position),fo=k[L?"flx":"frx"];
      Tg=v[3].set(R[iC][0]+x*a[fo],R[iC][1]+a[fo+1]+a[k.jy],R[iC][2]+a[fo+2]);
      ua=B[iB].position;fa=B[iC].position;l1=ua.length();l2=fa.length();
      d=v[4].subVectors(Tg,Hp);len=Math.max(.1,Math.min(l1+l2-.0005,d.length()));d.normalize();
      h=v[5].set(x*.12,0,1);h.addScaledVector(d,-h.dot(d)).normalize();
      ca=(l1*l1+len*len-l2*l2)/(2*l1*len);sa=Math.sqrt(Math.max(0,1-ca*ca));
      u=v[6].copy(d).multiplyScalar(ca).addScaledVector(h,sa);w=v[7].copy(d).multiplyScalar(len).sub(v[8].copy(u).multiplyScalar(l1)).normalize();
      Qu=q[3].setFromUnitVectors(v[8].copy(ua).normalize(),u);
      Ql=q[4].setFromUnitVectors(v[8].copy(fa).normalize().applyQuaternion(Qu),w).multiply(Qu);
      B[iA].quaternion.copy(Qp.invert()).multiply(Qu);
      B[iB].quaternion.copy(q[7].copy(Qu).invert()).multiply(Ql);
      B[iC].quaternion.copy(q[7].copy(Ql).invert()).multiply(q[8].setFromAxisAngle(v[9].set(1,0,0),Math.min(.5,a[k.jy]*3)));
    }
    /* 얼굴 */
    var bw=a[k.bw],fb=LOOKS[this.li].s==="f"?.16:0,e=1-.88*a[k.bk];
    [["BrowL",1],["BrowR",-1]].forEach(function(p){var b=B[BI[p[0]]],r=R[BI[p[0]]],h=R[5];b.position.set(r[0]-h[0],r[1]-h[1]+bw*.006,r[2]-h[2]);b.quaternion.setFromAxisAngle(v[9].set(0,0,1),p[1]*(Math.min(0,bw)*.3-.2-fb));});
    B[BI.EyeL].scale.set(1.12,1.12*e,1);B[BI.EyeR].scale.set(1.12,1.12*e,1);
    var sm_=a[k.sm],mo=a[k.mo];B[BI.Mouth].scale.set(1+.25*Math.abs(sm_)-.25*mo*(sm_<0?1:0),(sm_<0?-1:1)*(.25+.75*Math.abs(sm_)+1.6*mo),1);
  },
  dispose:function(){this.mesh.skeleton.dispose();}
};
/* 방 사람마다 다른 모습 나눠 주기: 사람 번호로 먼저 고르고, 겹치면 다음 빈 모습. 모두의 화면에서 순서가 같으므로 결과도 같음 */
function hash(t){var h=2166136261;t=String(t);for(var i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}h^=h>>>15;return h>>>0;}
function deal(ids){var n=LOOKS.length,used={};return ids.map(function(id){var k=hash(id)%n,c=0;while(used[k]&&c<n){k=(k+7)%n;c++;}used[k]=1;return k;});}
window.QZP={LOOKS:LOOKS,ACT:ACT,KI:KI,ARM:ARM,load:load,ready:function(){return !!D;},deal:deal,hash:hash,Man:function(li,seed){return new Man(li,seed);},tri:function(i){return geoOf(i).tri;}};
})();
