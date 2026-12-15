/* 알까기 규칙과 물리. 화면·시간·통신을 모릅니다(방장 기기에서 판을 계산하고, 모든 기기가 같은 계산으로 움직임을 다시 보여 줍니다).
   바둑판: 가운데가 (0,0), 바깥 줄이 ±1, 판 끝이 ±HB. 알 가운데가 판 끝을 넘으면 떨어집니다.
   알 k 번: 0 ~ N-1 은 흑(먼저 치는 사람), N ~ 2N-1 은 백. b[k] = [x, y] 또는 떨어졌으면 null.
   물리는 덧셈·곱셈·나눗셈·제곱근만 써서 어느 기기에서나 똑같이 나옵니다(Math.sin·random 안 씀).
   3구·4구/포켓볼의 공 물리(phys.js)처럼 작은 걸음(1/600초)으로 움직이고, 겹치면 맞닿는 방향으로 힘을 나눠 줍니다. */
(function(root){
"use strict";
var HB=1.06,LN=1,SP=2/18,R=.048,DT=1/600,FR=1.5,FK=.4,E=.9,VMIN=.35,VMAX=4.2,TMAX=14,CAP=80;
/* 처음 자리: [줄(아래에서 몇 번째, 0부터), [x 칸들]] */
var ROWS={5:[[3,[-6,-3,0,3,6]]],8:[[3,[-6,-3,0,3,6]],[6,[-4,0,4]]],10:[[3,[-6,-3,0,3,6]],[6,[-6,-3,0,3,6]]]};
function rk(v){return Math.round(v*1e5)/1e5;}
function rack(N){
  var rows=ROWS[N]||ROWS[8],a=[],b=[];
  rows.forEach(function(r){r[1].forEach(function(c){a.push([rk(c*SP),rk(-LN+r[0]*SP)]);b.push([rk(-c*SP),rk(LN-r[0]*SP)]);});});
  return a.concat(b);
}
/* ── 물리 ── */
function clampIn(q){
  q=q||{};var i=Math.floor(+q.i),dx=+q.dx,dy=+q.dy,p=+q.p,l;
  if(!(i>=0&&i<20))i=0;if(!isFinite(dx))dx=1;if(!isFinite(dy))dy=0;l=Math.sqrt(dx*dx+dy*dy);
  if(l<1e-6){dx=1;dy=0;l=1;}
  if(!isFinite(p))p=0;p=p<0?0:p>1?1:p;
  return {i:i,dx:rk(dx/l),dy:rk(dy/l),p:Math.round(p*1e4)/1e4};
}
function speed(p){return VMIN+(VMAX-VMIN)*p;}
/* 움직임 하나를 만듦. b: 처음 자리, q: 친 값 */
function make(b,q){
  var n=b.length,s={n:n,x:[],y:[],vx:[],vy:[],on:[],t:0,done:false,fell:[],hits:[],first:-1,i:q.i},k;
  for(k=0;k<n;k++){s.on[k]=!!b[k];s.x[k]=b[k]?b[k][0]:0;s.y[k]=b[k]?b[k][1]:0;s.vx[k]=0;s.vy[k]=0;}
  if(s.on[q.i]){var v=speed(q.p);s.vx[q.i]=q.dx*v;s.vy[q.i]=q.dy*v;}
  return s;
}
function step(s){
  if(s.done) return;
  var n=s.n,i,j,v,d,mv=[],any=false;
  for(i=0;i<n;i++){
    if(!s.on[i])continue;
    var vx=s.vx[i],vy=s.vy[i];
    if(vx===0&&vy===0)continue;
    v=Math.sqrt(vx*vx+vy*vy);d=(FR+FK*v)*DT;
    if(d>=v){s.vx[i]=0;s.vy[i]=0;}
    else{var k=(v-d)/v;s.vx[i]=vx*k;s.vy[i]=vy*k;s.x[i]+=s.vx[i]*DT;s.y[i]+=s.vy[i]*DT;any=true;mv[i]=true;}
  }
  /* 부딪힘: 둘 중 하나라도 움직이는 쌍만 */
  for(i=0;i<n;i++){
    if(!s.on[i])continue;
    for(j=i+1;j<n;j++){
      if(!s.on[j]||(!mv[i]&&!mv[j]))continue;
      var ex=s.x[j]-s.x[i],ey=s.y[j]-s.y[i],d2=ex*ex+ey*ey;
      if(d2>=4*R*R)continue;
      var dd=Math.sqrt(d2),nx,ny;
      if(dd<1e-9){nx=1;ny=0;dd=0;}else{nx=ex/dd;ny=ey/dd;}
      var vn=(s.vx[j]-s.vx[i])*nx+(s.vy[j]-s.vy[i])*ny;
      if(vn<0){
        var im=-(1+E)*vn/2;
        s.vx[i]-=im*nx;s.vy[i]-=im*ny;s.vx[j]+=im*nx;s.vy[j]+=im*ny;
        s.hits.push(-vn);if(s.first<0)s.first=i===s.i?j:j===s.i?i:-1;
        mv[i]=mv[j]=true;
      }
      var o=(2*R-dd)/2;s.x[i]-=nx*o;s.y[i]-=ny*o;s.x[j]+=nx*o;s.y[j]+=ny*o;
    }
  }
  /* 판 밖으로 나간 알 */
  for(i=0;i<n;i++){
    if(s.on[i]&&(s.x[i]>HB||s.x[i]<-HB||s.y[i]>HB||s.y[i]<-HB)){s.on[i]=false;s.fell.push([i,s.x[i],s.y[i],s.vx[i],s.vy[i]]);}
  }
  s.t+=DT;
  if(!any||s.t>TMAX){s.done=true;for(i=0;i<n;i++){s.vx[i]=0;s.vy[i]=0;}}
}
function result(s){
  var b=[],i;for(i=0;i<s.n;i++)b.push(s.on[i]?[rk(s.x[i]),rk(s.y[i])]:null);
  return {b:b,fell:s.fell.map(function(f){return f[0];}),t:s.t,first:s.first};
}
function run(b,q){var s=make(b,q);while(!s.done)step(s);return result(s);}

/* ── 규칙 ── */
/* players: [{id,name,bot}] 두 사람. N: 한 편 알 수(5·8·10), again: 상대 알만 떨어뜨리면 한 번 더 */
function newGame(players,N,again,rnd){
  N=ROWS[N]?+N:8;
  var ps=players.slice(0,2);if(rnd()<.5)ps.reverse();
  return {N:N,again:!!again,cap:CAP,P:ps.map(function(p){return {id:p.id,name:p.name,bot:p.bot||0,miss:0,out:false,shots:0,ko:0,lost:0,self:0,best:0};}),
    cur:0,b:rack(N),n:0,ev:0,tc:0,over:false,win:-1,why:"",last:null,skip:null};
}
function sideOf(g,k){return k<g.N?0:1;}
function stones(g,s){var a=[];for(var k=s*g.N;k<(s+1)*g.N;k++)if(g.b[k])a.push(k);return a;}
function left(g,s){return stones(g,s).length;}
function who(g){return g.over?-1:g.cur;}
/* 이름 뒤 "이/가": 받침이 있으면 이, 없으면 가, 한글이 아니면 이(가) */
function ig(n){n=String(n||"");var c=n.charCodeAt(n.length-1);if(c>=0xAC00&&c<=0xD7A3)return n+((c-0xAC00)%28?"이":"가");return n+"이(가)";}
function finish(g,w,why){g.over=true;g.win=w;g.why=why;}
function byCount(g){
  var a=left(g,0),b=left(g,1);
  if(a===b) finish(g,-1,"정한 수만큼 다 쳤고 남은 알이 같아 무승부");
  else finish(g,a>b?0:1,"정한 수만큼 다 쳐서 남은 알이 많은 쪽이 이김");
}
function shoot(g,q){
  if(g.over) return false;
  q=clampIn(q);
  var pi=g.cur;if(!g.b[q.i]||sideOf(g,q.i)!==pi) return false;
  var bef=g.b.map(function(x){return x?x.slice():null;}),r=run(bef,q),p=g.P[pi],o=g.P[1-pi];
  var own=r.fell.filter(function(k){return sideOf(g,k)===pi;}).length,ko=r.fell.length-own;
  g.b=r.b;g.n++;g.ev++;g.tc++;
  p.miss=0;p.shots++;p.ko+=ko;p.self+=own;p.lost+=own;o.lost+=ko;if(ko>p.best)p.best=ko;
  g.last={n:g.n,in:q,bef:bef,pi:pi,ko:ko,own:own,t:r.t,first:r.first,again:false};
  var a=left(g,pi),b=left(g,1-pi);
  if(a===0) finish(g,1-pi,b>0?p.name+"의 알이 모두 떨어짐":"마지막 알이 함께 떨어져 친 사람이 짐");
  else if(b===0) finish(g,pi,"상대 알을 모두 떨어뜨림");
  else if(g.tc>=g.cap) byCount(g);
  else if(g.again&&ko>0&&own===0) g.last.again=true;
  else g.cur=1-pi;
  return true;
}
/* 시간 초과: 차례만 넘어감. 세 번 잇달아 넘어가면 짐 */
function skip(g){
  if(g.over) return;
  var pi=g.cur,p=g.P[pi];p.miss++;
  if(p.miss>=3){drop(g,pi,ig(p.name)+" 세 번 잇달아 시간을 넘김");return;}
  g.ev++;g.tc++;g.skip={n:(g.skip?g.skip.n:0)+1,pi:pi};
  if(g.tc>=g.cap) byCount(g); else g.cur=1-pi;
}
function drop(g,pi,why){
  if(g.over||!g.P[pi]) return false;
  g.P[pi].out=true;finish(g,1-pi,why||ig(g.P[pi].name)+" 나감");return true;
}
function ranking(g){
  if(!g.over||g.win<0) return [{pi:0,rank:1},{pi:1,rank:1}];
  return [{pi:g.win,rank:1},{pi:1-g.win,rank:2}];
}
/* 판이 정상인지(검사용) */
function audit(g){
  var e=[],s;
  if(g.b.length!==g.N*2)e.push("알 수");
  for(s=0;s<2;s++)if(left(g,s)!==g.N-g.P[s].lost)e.push(s+"편 잃은 수");
  g.b.forEach(function(x,k){if(x&&(Math.abs(x[0])>HB||Math.abs(x[1])>HB))e.push(k+" 판 밖");});
  return e;
}

/* ── 봇: 쳐 볼 만한 것을 여러 개 미리 쳐 보고(run), 가장 좋은 것을 실력만큼 손을 떨며 침 ──
   plan(g,lv,rnd) → {step():끝나면 true, out:친 값}. 한 번에 조금씩 계산합니다. */
var TRY={1:22,2:64,3:150},AERR={1:.11,2:.05,3:.022},PERR={1:.18,2:.1,3:.05},KEEP={1:1,2:4,3:6},JIT={1:0,2:2,3:3};
function edge(x){return Math.min(HB-Math.abs(x[0]),HB-Math.abs(x[1]));}
function value(g,pi,q){
  var r=run(g.b,q),own=0,ko=0,a=0,b=0,sa=0,sb=0;
  r.fell.forEach(function(k){if(sideOf(g,k)===pi)own++;else ko++;});
  r.b.forEach(function(x,k){if(!x)return;var e=Math.min(.32,edge(x));if(sideOf(g,k)===pi){a++;sa+=e;}else{b++;sb+=e;}});
  if(a===0) return -1e4;
  if(b===0) return 1e4;
  var v=ko*100-own*135+sa*28-sb*10;
  if(g.again&&ko>0&&own===0)v+=45;
  if(g.tc+1>=g.cap)v+=(a>b?3000:a<b?-3000:0);
  return v;
}
function gauss(rnd){return (rnd()+rnd()+rnd()-1.5)/.5;}
function plan(g,lv,rnd){
  lv=lv===1?1:lv===3?3:2;
  var pi=g.cur,A=stones(g,pi),O=stones(g,1-pi),cand=[],i,k,P={out:null},top=[],ph=0,ti=0,best=null,bv=-1e9;
  if(!A.length||!O.length){P.out=clampIn({i:A[0]||0,dx:1,dy:0,p:.5});P.step=function(){return true;};return P;}
  var n=TRY[lv];
  for(i=0;i<n;i++){
    var a=A[Math.floor(rnd()*A.length)],x=g.b[a],dx,dy,p;
    if(i%5!==4){
      /* 상대 알을 두께를 바꿔 가며 */
      var o=g.b[O[Math.floor(rnd()*O.length)]],ex=o[0]-x[0],ey=o[1]-x[1],l=Math.sqrt(ex*ex+ey*ey)||1,c=(rnd()-.5)*2.6*R;
      dx=ex/l-ey/l*c/l;dy=ey/l+ex/l*c/l;p=Math.min(1,.42+l*.22+rnd()*.45);
    }else{var t=rnd()*6.2832;dx=Math.cos(t);dy=Math.sin(t);p=.15+rnd()*.85;}
    cand.push(clampIn({i:a,dx:dx,dy:dy,p:p}));
  }
  P.step=function(){
    if(P.out) return true;
    if(ph===0){
      var q=cand[ti++],v=value(g,pi,q);top.push({q:q,v:v});
      if(ti>=cand.length){top.sort(function(x,y){return y.v-x.v;});top=top.slice(0,KEEP[lv]);ph=JIT[lv]?1:2;ti=0;}
      return false;
    }
    if(ph===1){
      /* 조금 빗나가도 괜찮은지 */
      var c=top[ti],s=c.v;
      for(k=0;k<JIT[lv];k++){var e=(k%2?1:-1)*AERR[lv]*1.2,ca=1,sa=e,qq={i:c.q.i,dx:c.q.dx*ca-c.q.dy*sa,dy:c.q.dx*sa+c.q.dy*ca,p:c.q.p*(1+(k%2?-1:1)*PERR[lv])};s+=value(g,pi,clampIn(qq));}
      c.w=s/(JIT[lv]+1);ti++;
      if(ti>=top.length)ph=2;
      return false;
    }
    top.forEach(function(c){var w=c.w!=null?c.w:c.v;if(w>bv){bv=w;best=c.q;}});
    var ang=gauss(rnd)*AERR[lv],dp=gauss(rnd)*PERR[lv],cs=1-ang*ang/2,sn=ang;
    P.out=clampIn({i:best.i,dx:best.dx*cs-best.dy*sn,dy:best.dx*sn+best.dy*cs,p:best.p*(1+dp)});
    return true;
  };
  return P;
}

var API={ig:ig,HB:HB,LN:LN,SP:SP,R:R,DT:DT,CAP:CAP,NS:[5,8,10],rack:rack,clampIn:clampIn,make:make,step:step,result:result,run:run,speed:speed,
  newGame:newGame,sideOf:sideOf,stones:stones,left:left,who:who,shoot:shoot,skip:skip,drop:drop,ranking:ranking,audit:audit,plan:plan,edge:edge};
root.AK=API;
if(typeof module!=="undefined")module.exports=API;
})(typeof window!=="undefined"?window:globalThis);
