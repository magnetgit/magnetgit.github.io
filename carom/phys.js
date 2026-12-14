/* 포켓볼 공 물리(직접 만든 것). 화면을 모릅니다. 브라우저와 node 양쪽에서 돕니다.
   ★ 어느 기기에서 돌려도 결과가 같아야 합니다: 더하기·빼기·곱하기·나누기·제곱근만 씁니다(sin, cos, random 금지).
   좌표 m. 당구대 가운데가 (0,0), x = 긴 쪽, y = 짧은 쪽. 공 번호 0 = 흰 공. balls[i] = [x,y] 또는 null(들어간 공) */
(function(root){
"use strict";
/* 당구대는 두 가지: "pool" 포켓볼대(구멍 6개), "carom" 3구·4구용 캐롬대(구멍 없음, 중대 2.448×1.224m, 공 지름 65.5mm).
   use(kind) 로 바꾸며, 아래 값(HX, HY, R, POCK, SEG …)이 그 당구대 것으로 바뀝니다. */
var HX=1.12,HY=.56,R=.028575,DT=1/800,G=9.8;
var MU=.2,ROLL=.2,SPIN=14,EB=.97,EC=.83,MUC=.18,VMAX=9.5;
var HEAD=-HX/2,FOOT=HX/2;                      /* 흰 공 쪽 줄, 공 모으는 자리 */
var KIND="pool",TB={};
/* 구멍: [x, y, 들어간 것으로 치는 반지름] */
var CP=.035,SP=.047,POCK=[];
[[-1,-1],[0,-1],[1,-1],[-1,1],[0,1],[1,1]].forEach(function(s){POCK.push(s[0]?[s[0]*(HX+CP),s[1]*(HY+CP),.074]:[0,s[1]*(HY+SP),.058]);});
/* 쿠션 조각(선분): 긴 쪽 4개, 짧은 쪽 2개와 구멍 입구 */
var CM=.088,SM=.064,SEG=[],NOSE=[];
(function(){
  function seg(a,b,c,d){SEG.push([a,b,c,d]);}
  [-1,1].forEach(function(u){[-1,1].forEach(function(s){
    /* 긴 쪽: 옆 구멍(s*SM)에서 구석(s*(HX-CM))까지 */
    var y=u*HY,a=s*SM,b=s*(HX-CM);
    seg(a,y,b,y);seg(a,y,a-s*.013,y+u*.06);seg(b,y,b+s*.055,y+u*.043);
    NOSE.push([[a-s*.013,y+u*.06],[a,y],[b,y],[b+s*.055,y+u*.043]]);
  });});
  [-1,1].forEach(function(u){
    var x=u*HX,b=HY-CM;
    seg(x,-b,x,b);seg(x,b,x+u*.043,b+.055);seg(x,-b,x+u*.043,-b-.055);
    NOSE.push([[x+u*.043,-b-.055],[x,-b],[x,b],[x+u*.043,b+.055]]);
  });
})();
TB.pool={HX:HX,HY:HY,R:R,ROLL:ROLL,EC:EC,POCK:POCK,SEG:SEG,NOSE:NOSE};
(function(){
  var hx=1.224,hy=.612,seg=[[-hx,-hy,hx,-hy],[hx,-hy,hx,hy],[hx,hy,-hx,hy],[-hx,hy,-hx,-hy]];
  TB.carom={HX:hx,HY:hy,R:.03275,ROLL:.13,EC:.86,POCK:[],SEG:seg,NOSE:[]};
})();
function use(k){
  k=TB[k]?k:"pool";if(k===KIND) return;KIND=k;var t=TB[k];
  HX=t.HX;HY=t.HY;R=t.R;ROLL=t.ROLL;EC=t.EC;POCK=t.POCK;SEG=t.SEG;NOSE=t.NOSE;HEAD=-HX/2;FOOT=HX/2;
  ["HX","HY","R","POCK","SEG","NOSE"].forEach(function(n){API[n]=t[n];});API.HEAD=HEAD;API.FOOT=FOOT;API.kind=k;
}
function clamp(v,a,b){return v<a?a:v>b?b:v;}
function r5(v){return Math.round(v*1e5)/1e5;}
/* 친 값 다듬기. dx,dy 방향, p 세기 0~1, a 옆 회전(-1 왼쪽~1 오른쪽), b 위아래(1 밀어 치기, -1 끌어 치기), cx,cy 손 공 자리,
   e 큐를 세운 정도 = sin(각도) 0~0.985(80°). 큐를 세우고 옆을 치면 공이 휘어 갑니다(마세). */
function num(v){return typeof v==="number"&&isFinite(v)?v:0;}
function clampIn(q){
  var dx=num(q.dx),dy=num(q.dy),l=Math.sqrt(dx*dx+dy*dy); if(l<1e-6){dx=1;dy=0;l=1;}
  var a=clamp(num(q.a),-1,1),b=clamp(num(q.b),-1,1),m=Math.sqrt(a*a+b*b); if(m>1){a/=m;b/=m;}
  var o={dx:Math.round(dx/l*1e6)/1e6,dy:Math.round(dy/l*1e6)/1e6,p:r5(clamp(num(q.p),.02,1)),a:r5(a),b:r5(b)},e=r5(clamp(num(q.e),0,.985));
  if(e>0) o.e=e;
  if(typeof q.cx==="number"&&typeof q.cy==="number"){o.cx=r5(num(q.cx));o.cy=r5(num(q.cy));}
  return o;
}
function speed(p){return .25+(VMAX-.25)*p*(.45+.55*p);}
/* 흰 공을 그 자리에 놓을 수 있는지. kitchen: 줄 뒤쪽만 */
function canPlace(balls,x,y,kitchen){
  if(!(Math.abs(x)<=HX-R&&Math.abs(y)<=HY-R)||(kitchen&&x>HEAD+1e-6)) return false;
  for(var i=1;i<balls.length;i++){var b=balls[i];if(b){var ex=b[0]-x,ey=b[1]-y;if(ex*ex+ey*ey<4.02*R*R)return false;}}
  return true;
}
/* ci: 치는 공 번호(포켓볼은 늘 0, 3구·4구는 흰 공 0 또는 노란 공 1).
   큐 방향 c=(dx·C, dy·C, -S) (S=sin 각도, C=cos 각도), 당점은 큐에 수직인 면에서 옆 s·위 u 로 a,b(반지름의 0.45배까지).
   충격량이 c 쪽이면: 속도 = v·c (위아래는 당구대가 받음), 회전 = 2.5/R · v · (당점 × c).
   s×c = (dx·S, dy·S, C): 옆 당점이 큐를 세운 만큼 "가는 쪽으로 눕는 회전"이 되어 미끄러지는 동안 옆으로 휩니다. */
function make(balls,q,ci){
  ci=ci|0;
  var s={n:balls.length,ci:ci,x:[],y:[],vx:[],vy:[],wx:[],wy:[],wz:[],on:[],t:0,done:false,first:0,pots:[],rail:{},railAfter:false,hits:[],steps:0,seq:[]};
  for(var i=0;i<s.n;i++){var b=balls[i];s.on.push(!!b);s.x.push(b?b[0]:0);s.y.push(b?b[1]:0);s.vx.push(0);s.vy.push(0);s.wx.push(0);s.wy.push(0);s.wz.push(0);}
  var S=q.e||0,C=Math.sqrt(1-S*S),v=speed(q.p),k=2.5*.45*v/R,a=q.a||0,b=q.b||0;
  s.vx[ci]=q.dx*v*C;s.vy[ci]=q.dy*v*C;
  s.wx[ci]=-q.dy*k*b+q.dx*k*a*S;s.wy[ci]=q.dx*k*b+q.dy*k*a*S;s.wz[ci]=k*a*C;
  return s;
}
/* 소리용 사건: hits 에 [종류, 세기] (종류 0 공끼리, 1 쿠션, 2 구멍). 화면이 읽고 비웁니다 */
function hit(s,k,v){if(s.hits.length<24)s.hits.push([k,v]);}
function ballBall(s,i,j){
  var ex=s.x[j]-s.x[i],ey=s.y[j]-s.y[i],d2=ex*ex+ey*ey; if(d2>=4*R*R||d2===0) return;
  var ux=s.vx[j]-s.vx[i],uy=s.vy[j]-s.vy[i],c=ex*ux+ey*uy; if(c>=0) return;
  /* 닿은 순간으로 되돌려 정확한 방향을 구함 */
  var A=ux*ux+uy*uy,B=-c,C=d2-4*R*R,D=B*B-A*C,tb=D>0?(-B+Math.sqrt(D))/A:0; if(!(tb>0))tb=0; if(tb>DT)tb=DT;
  s.x[i]-=s.vx[i]*tb;s.y[i]-=s.vy[i]*tb;s.x[j]-=s.vx[j]*tb;s.y[j]-=s.vy[j]*tb;
  ex=s.x[j]-s.x[i];ey=s.y[j]-s.y[i];var d=Math.sqrt(ex*ex+ey*ey),nx=ex/d,ny=ey/d,vn=ux*nx+uy*ny;
  if(vn<0){var J=-(1+EB)/2*vn;s.vx[i]-=J*nx;s.vy[i]-=J*ny;s.vx[j]+=J*nx;s.vy[j]+=J*ny;hit(s,0,-vn);
    var o=i===s.ci?j:j===s.ci?i:-1;if(o>=0){if(!s.first)s.first=o;if(s.seq.length<60)s.seq.push(o);}}
  s.x[i]+=s.vx[i]*tb;s.y[i]+=s.vy[i]*tb;s.x[j]+=s.vx[j]*tb;s.y[j]+=s.vy[j]*tb;
}
function cushion(s,i){
  for(var k=0;k<SEG.length;k++){
    var g=SEG[k],ax=g[0],ay=g[1],bx=g[2]-ax,by=g[3]-ay,px=s.x[i]-ax,py=s.y[i]-ay,t=(px*bx+py*by)/(bx*bx+by*by);
    t=t<0?0:t>1?1:t;
    var qx=px-bx*t,qy=py-by*t,d2=qx*qx+qy*qy; if(d2>=R*R||d2===0) continue;
    var d=Math.sqrt(d2),nx=qx/d,ny=qy/d;
    s.x[i]+=nx*(R-d);s.y[i]+=ny*(R-d);
    var vn=s.vx[i]*nx+s.vy[i]*ny; if(vn>=0) continue;
    var tx=-ny,ty=nx,vt=s.vx[i]*tx+s.vy[i]*ty,e=EC-.02*(-vn),m=MUC*(1+e)*(-vn),f=clamp(-(vt-R*s.wz[i])*2/7,-m,m);
    vt+=f;s.wz[i]-=2.5/R*f;vn=-e*vn;
    s.vx[i]=nx*vn+tx*vt;s.vy[i]=ny*vn+ty*vt;s.wx[i]*=.35;s.wy[i]*=.35;
    hit(s,1,vn);
    if(s.first)s.railAfter=true;
    if(i!==s.ci)s.rail[i]=1;else if(s.seq.length<60)s.seq.push(-1);
  }
}
function pocket(s,i){
  if(!POCK.length){                                              /* 캐롬대: 새어 나간 공은 안으로 */
    if(Math.abs(s.x[i])>HX-R)s.x[i]=s.x[i]>0?HX-R:R-HX;if(Math.abs(s.y[i])>HY-R)s.y[i]=s.y[i]>0?HY-R:R-HY;return -1;}
  for(var k=0;k<6;k++){var p=POCK[k],ex=s.x[i]-p[0],ey=s.y[i]-p[1];if(ex*ex+ey*ey<p[2]*p[2])return k;}
  if(Math.abs(s.x[i])>HX+.07||Math.abs(s.y[i])>HY+.08){          /* 혹시 새어 나간 공은 가까운 구멍으로 */
    var b=0,bd=9;for(k=0;k<6;k++){var fx=s.x[i]-POCK[k][0],fy=s.y[i]-POCK[k][1],q=fx*fx+fy*fy;if(q<bd){bd=q;b=k;}}return b;}
  return -1;
}
/* 한 걸음(DT 초) */
function step(s){
  if(s.done) return;
  var n=s.n,i,j,mov=[],any=false,sg=MU*G*DT;
  for(i=0;i<n;i++){
    if(!s.on[i]) {mov.push(false);continue;}
    var vx=s.vx[i],vy=s.vy[i],wx=s.wx[i],wy=s.wy[i];
    var act=vx!==0||vy!==0||wx!==0||wy!==0; mov.push(act); if(!act){s.wz[i]=0;continue;}
    any=true;
    var ux=vx-wy*R,uy=vy+wx*R,u=Math.sqrt(ux*ux+uy*uy);
    if(u>3.5*sg){                                             /* 미끄러지는 중 */
      var fx=-ux/u*sg,fy=-uy/u*sg;
      s.vx[i]=vx+fx;s.vy[i]=vy+fy;s.wx[i]=wx+2.5/R*fy;s.wy[i]=wy-2.5/R*fx;
    }else{                                                    /* 구르는 중 */
      var v=Math.sqrt(vx*vx+vy*vy),nv=v-ROLL*DT;
      if(nv<.004){s.vx[i]=s.vy[i]=s.wx[i]=s.wy[i]=0;}
      else{s.vx[i]=vx*nv/v;s.vy[i]=vy*nv/v;s.wy[i]=s.vx[i]/R;s.wx[i]=-s.vy[i]/R;}
    }
    var z=s.wz[i],dz=SPIN*DT;s.wz[i]=z>dz?z-dz:z<-dz?z+dz:0;
    s.x[i]+=s.vx[i]*DT;s.y[i]+=s.vy[i]*DT;
  }
  if(!any||s.t>40){s.done=true;return;}
  for(i=0;i<n;i++) if(s.on[i]) for(j=i+1;j<n;j++) if(s.on[j]&&(mov[i]||mov[j])){
    var ex=s.x[j]-s.x[i]; if(ex>2*R||ex<-2*R) continue;
    ballBall(s,i,j);
  }
  for(i=0;i<n;i++) if(s.on[i]){
    var ax=Math.abs(s.x[i]),ay=Math.abs(s.y[i]);
    if(ax<HX-R&&ay<HY-R) continue;
    cushion(s,i);
    var k=pocket(s,i);
    if(k>=0){s.on[i]=false;s.pots.push(i);hit(s,2,Math.sqrt(s.vx[i]*s.vx[i]+s.vy[i]*s.vy[i]));(s.fell=s.fell||[]).push([i,k]);s.vx[i]=s.vy[i]=s.wx[i]=s.wy[i]=0;}
  }
  s.t+=DT;
}
function result(s){
  var b=[];for(var i=0;i<s.n;i++)b.push(s.on[i]?[r5(s.x[i]),r5(s.y[i])]:null);
  return {balls:b,first:s.first,pots:s.pots.slice(),rails:Object.keys(s.rail).length,railAfter:s.railAfter,t:Math.round(s.t*1000),seq:s.seq.slice()};
}
function run(balls,q,ci){var s=make(balls,q,ci);while(!s.done)step(s);return result(s);}
/* 겨누는 동안 보여 줄 치는 공의 길: 처음 무엇에 닿을 때까지(또는 tmax 초). [[x,y]…], hit 닿은 공(-1 쿠션) */
function preview(balls,q,ci,tmax){
  var s=make(balls,q,ci),pts=[[s.x[s.ci],s.y[s.ci]]],k=0;tmax=tmax||1.6;
  while(!s.done&&!s.seq.length&&!s.pots.length&&s.t<tmax){step(s);if(++k%12===0)pts.push([s.x[s.ci],s.y[s.ci]]);}
  pts.push([s.x[s.ci],s.y[s.ci]]);
  return {pts:pts,hit:s.seq.length?s.seq[0]:null};
}
/* 3구·4구 공 놓기. 0 흰 공, 1 노란 공, 2 빨간 공(, 3 빨간 공) — 치는 사람 공은 머리 쪽 줄의 옆, 상대 공은 머리 점, 빨간 공은 발 점 */
function rackCarom(mode,first){
  var o=[null,null,[r5(HX/2),0]],me=first?1:0;
  o[me]=[r5(-HX/2),r5(.1825*HY/.711)];o[1-me]=[r5(-HX/2),0];
  if(mode==="4") o.push([r5(HX/2+.25),0]);
  return o;
}
/* 공 모으기. rnd: 0~1 난수(방장만 부름, 결과 자리를 모두에게 보냄) */
function rack(mode,rnd){
  var b=[[HEAD-.12,0]],i,j,sx=2*R*.8662,sp=.0004,pos=[],x0=FOOT;
  for(i=1;i<16;i++)b.push(null);
  var rows=mode==="9"?[1,2,3,2,1]:[1,2,3,4,5];
  rows.forEach(function(c,r){for(j=0;j<c;j++)pos.push([x0+r*(sx+sp),(j-(c-1)/2)*(2*R+sp)]);});
  function shuf(a){for(var k=a.length-1;k>0;k--){var m=Math.floor(rnd()*(k+1)),t=a[k];a[k]=a[m];a[m]=t;}return a;}
  var ord;
  if(mode==="9"){ord=shuf([2,3,4,5,6,7,8]);ord.unshift(1);ord.splice(4,0,9);}
  else{
    ord=shuf([1,2,3,4,5,6,7,9,10,11,12,13,14,15]);ord.splice(4,0,8);
    /* 뒤쪽 양 끝은 줄무늬 하나, 민무늬 하나 */
    var A=10,B=14;if((ord[A]<8)===(ord[B]<8)){for(i=0;i<15;i++)if(i!==4&&i!==A&&i!==B&&(ord[i]<8)!==(ord[A]<8)){var t=ord[B];ord[B]=ord[i];ord[i]=t;break;}}
  }
  ord.forEach(function(no,k){b[no]=[r5(pos[k][0]+(rnd()-.5)*.0002),r5(pos[k][1]+(rnd()-.5)*.0002)];});
  return b;
}
/* 공 다시 놓기(8번·9번): 모으는 자리에서 긴 쪽으로 빈 곳을 찾음 */
function respot(balls,no){
  var dir,k,x;
  for(dir=1;dir>=-1;dir-=2)for(k=dir>0?0:1;k<60;k++){
    x=r5(FOOT+dir*k*.01);if(Math.abs(x)>HX-R-.002)break;
    var ok=true;for(var i=0;i<balls.length;i++){var b=balls[i];if(b&&i!==no){var ex=b[0]-x,ey=b[1];if(ex*ex+ey*ey<4.02*R*R){ok=false;break;}}}
    if(ok){balls[no]=[x,0];return;}
  }
}
/* 흰 공 놓을 빈자리(기본) */
function freeSpot(balls){for(var k=0;k<40;k++)for(var m=0;m<17;m++){var y=r5((m%2?-1:1)*Math.ceil(m/2)*.06),x=r5(HEAD-k*.013);if(canPlace(balls,x,y,true))return [x,y];}return [HEAD,0];}
/* 조준선: 치는 공(ci)이 처음 닿는 곳. {x,y 치는 공 자리, ball 맞는 공(0=쿠션), bi(-1=쿠션), nx,ny 맞은 공이 가는 쪽} */
function ray(balls,x,y,dx,dy,skip,ci){
  var best=9,hit=-1,i;ci=ci|0;
  for(i=0;i<balls.length;i++){var b=balls[i];if(!b||i===skip||i===ci)continue;
    var ex=b[0]-x,ey=b[1]-y,al=ex*dx+ey*dy;if(al<=0)continue;
    var h2=ex*ex+ey*ey-al*al;if(h2>=4*R*R)continue;
    var t=al-Math.sqrt(4*R*R-h2);if(t<best&&t>-.01){best=t<0?0:t;hit=i;}}
  var lx=HX-R,ly=HY-R;
  if(dx>1e-9){var a=(lx-x)/dx;if(a<best){best=a;hit=-1;}}else if(dx<-1e-9){var a2=(-lx-x)/dx;if(a2<best){best=a2;hit=-1;}}
  if(dy>1e-9){var c=(ly-y)/dy;if(c<best){best=c;hit=-1;}}else if(dy<-1e-9){var c2=(-ly-y)/dy;if(c2<best){best=c2;hit=-1;}}
  best=Math.max(0,best);
  /* ball: 맞는 공(0 이면 쿠션, 포켓볼용), bi: 맞는 공(-1 이면 쿠션) */
  var o={x:x+dx*best,y:y+dy*best,d:best,ball:hit>0?hit:0,bi:hit};
  if(hit>=0){o.nx=(balls[hit][0]-o.x)/(2*R);o.ny=(balls[hit][1]-o.y)/(2*R);}
  return o;
}
var API={kind:"pool",use:use,preview:preview,rackCarom:rackCarom,HX:HX,HY:HY,R:R,DT:DT,HEAD:HEAD,FOOT:FOOT,POCK:POCK,NOSE:NOSE,SEG:SEG,clampIn:clampIn,speed:speed,canPlace:canPlace,make:make,step:step,result:result,run:run,rack:rack,respot:respot,freeSpot:freeSpot,ray:ray};
if(typeof module!=="undefined"&&module.exports) module.exports=API;
root.PPHYS=API;
})(typeof window!=="undefined"?window:globalThis);
