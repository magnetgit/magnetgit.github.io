/* 털뭉치 보더즈 규칙: 활강, 점프, 공중 기술, 타기(레일·난간·와이어), 넘어짐, 점수, 봇. 고정 1/60초 걸음. 화면과 무관합니다.
   자리: s 앞으로 간 거리, u 오른쪽, y 높이. 속도 vs(앞)·vu(오른쪽)·vy(위)는 길 방향 기준의 실제 m/s.
   h 보드 방향(0 앞, + 오른쪽), sp 공중 회전, fl 공중제비. 자세한 수치는 아래 표에 모아 둠. */
(function(){
"use strict";
var M_=window.BDMAP,DT=1/60,G=11.5,PI=Math.PI;
/* 기술 배치표: 번호 = 누르는 단추. p 기본 점수, v 초당 점수 */
var GRAB=[null,
  {n:"노즈 그랩",d:"앞손으로 보드 앞코를 잡아요",p:120,v:150},
  {n:"뮤트 그랩",d:"앞손으로 발가락 쪽 날을 잡아요",p:150,v:170},
  {n:"재팬 에어",d:"앞손으로 날을 잡고 등을 활처럼 휘어요",p:220,v:230},
  {n:"멜론 그랩",d:"앞손으로 뒤꿈치 쪽 날을 잡아요",p:140,v:160},
  {n:"인디 그랩",d:"뒷손으로 발가락 쪽 날을 잡아요",p:130,v:150},
  {n:"테일 그랩",d:"뒷손으로 보드 꼬리를 잡아요",p:160,v:180}];
/* 조합 기술(12-23): 공중에서 조합 키 + 방향. 길수록 점수가 크고, 끝내기 전에 착지하면 넘어짐 */
var COMBO=[null,
  {n:"로켓 에어",q:"DU",a:"↑",s:1,t:.6,p:320,d:"보드 앞코를 하늘로 세우고 두 손으로 잡아요"},
  {n:"프로펠러",q:"LR",a:"←",s:1,t:.95,p:650,d:"두 팔을 펴고 팽이처럼 두 바퀴 돌아요"},
  {n:"별똥별",q:"URD",a:"→",s:1,t:1.25,p:1000,d:"몸을 쭉 펴고 누워서 한 바퀴 굴러요"},
  {n:"눈덩이 구르기",q:"DRU",a:"↓",s:1,t:1.6,p:1500,d:"몸을 동그랗게 말고 앞으로 세 바퀴 굴러요"},
  {n:"만세 점프",q:"RU",a:"↑",s:2,t:.55,p:300,d:"무릎을 당기고 두 팔을 번쩍 들어요"},
  {n:"회오리",q:"RDL",a:"←",s:2,t:1.0,p:700,d:"몸을 비스듬히 눕혀 꽈배기처럼 한 바퀴 돌아요"},
  {n:"구름 침대",q:"DLU",a:"→",s:2,t:1.2,p:950,d:"뒤로 벌렁 누워 머리 뒤에 손을 받쳐요"},
  {n:"물구나무",q:"UDU",a:"↓",s:2,t:1.45,p:1300,d:"거꾸로 서서 잠깐 버틴 뒤 돌아와요"},
  {n:"독수리 날개",q:"LUR",a:"↑",s:3,t:1.3,p:1150,d:"두 팔을 활짝 펴고 몸을 젖혀 크게 한 바퀴 넘어요"},
  {n:"팽이 폭풍",q:"LRL",a:"←",s:3,t:1.7,p:1700,d:"웅크렸다 펴며 제자리에서 네 바퀴 돌아요"},
  {n:"꽈배기 넘기",q:"RLD",a:"→",s:3,t:1.9,p:2100,d:"옆으로 두 바퀴 구르면서 앞으로 한 바퀴 넘어요"},
  {n:"눈사태",q:"DUD",a:"↓",s:3,t:2.2,p:2600,d:"동그랗게 말고 다섯 바퀴 구른 뒤 활짝 펴요"},
  /* 쇼 기술(12-24): 네 번 입력. 코스 1등 수(need)로 열림: R.ul 비트 0~2. 봇은 쓰지 않음 */
  {n:"보드 물구나무",q:"DUDU",a:"꾹",s:1,t:1.5,p:1400,need:2,d:"두 손으로 보드를 짚고 거꾸로 섰다가 제자리로 돌아와요"},
  {n:"보드 돌리기",q:"LRLR",a:"꾹",s:2,t:.9,p:600,need:5,d:"다리와 발로 보드를 휘리릭 돌리고 다시 밟아요"},
  {n:"헤드스핀",q:"DLUR",a:"꾹",s:3,t:2.0,p:2300,need:9,d:"보드에 머리를 대고 거꾸로 서서 빙글빙글 돌아요"}];
var RAILN={fence:"나무 난간",rainbow:"무지개 레일",wire:"와이어",ridge:"얼음 능선",bone:"고래 등뼈",hand:"돌계단 난간",wallt:"돌담",rope:"등불 줄",brope:"다리 밧줄",log:"통나무",bamboo:"대나무 물길"};
var RAILV={fence:110,rainbow:120,wire:140,ridge:120,bone:170,hand:110,wallt:100,rope:170,brope:160,log:110,bamboo:120};
var PLACE=[3000,2200,1600,1200,900,600,300,0];   /* 종합 대결의 도착 순위 점수 */
function clamp(v,a,b){return v<a?a:v>b?b:v;}
function wrap(a){a=(a+PI)%(2*PI);if(a<0)a+=2*PI;return a-PI;}
function newRun(map,seat){
  var M=typeof map==="string"?M_.build(map):map,R={M:M,f:0,t:0,go:0,s:-4+0*seat,u:((seat||0)%2?1:-1)*(1.6+Math.floor((seat||0)/2)*3.1),y:0,vs:0,vu:0,vy:0,h:0,md:"gnd",sw:0,sp:0,sv:0,fl:0,fv:0,fd:0,ch:0,jp:0,
    gr:0,gt:0,rel:0,sg:0,air:0,ah:0,rail:null,q:0,rv:0,bal:0,bv:0,cr:0,inv:0,wob:0,sc:0,pend:0,mult:0,list:[],cb:0,rep:{},bo:35,bon:0,max:0,ev:[],got:{},brk:{},lost:0,
    st:{tr:0,cr:0,air:0,rail:0,combo:0,gr:{},wire:0,spin:0,flip:0,perf:0},off:0,slow:0,rs:0,fin:0,av:null,safe:0,skid:0,edge:0,wind:0,last:""};
  R.u=clamp(R.u,-10,10);R.y=M_.terr(M,R.s,R.u);return R;
}
/* 서 있는 면: 땅, 점프대, 올라탈 수 있는 것. y 는 지금 높이(위에 있는 것만 바닥이 됨) */
function surf(M,s,u,y){
  var h=M_.terr(M,s,u),i,k,a=M.kick,b=h;
  for(i=0;i<a.length;i++){k=a[i];if(s>=k.s&&s<=k.e)b=Math.max(b,h+M_.kickd(k,s,u));}
  a=M.plat;for(i=0;i<a.length;i++){k=a[i];if(s>=k.s0&&s<=k.s1&&Math.abs(u-k.u)<=k.w/2){var t=(s-k.s0)/k.l,top=k.y0+(k.y1-k.y0)*t+(k.gable?-Math.abs(u-k.u)*.34+.5:0);if(y>top-1.1&&top>b)b=top;else if(y<=top-1.1&&top>b+1.2)S_.wall=1;}}
  return b;
}
var S_={wall:0};
function grad(M,s,u,y,k){   /* 점프대 끝처럼 뚝 끊긴 곳에서는 끊기지 않은 쪽 기울기를 씀 */
  var e=.35,h=surf(M,s,u,y+.5),f=(surf(M,s+e,u,y+.5)-h)/e,b=(h-surf(M,s-e,u,y+.5))/e,r=(surf(M,s,u+e,y+.5)-h)/e,l=(h-surf(M,s,u-e,y+.5))/e;
  return [(Math.abs(f-b)>1?(Math.abs(f)<Math.abs(b)?f:b):(f+b)/2)/(1-k*u),Math.abs(r-l)>1?(Math.abs(r)<Math.abs(l)?r:l):(r+l)/2];
}
function zone(R,t){var a=R.M.zone,i;for(i=0;i<a.length;i++)if(a[i].t===t&&R.s>=a[i].s&&R.s<=a[i].e)return a[i];return null;}
function say(R){var a=Array.prototype.slice.call(arguments,1),k=a[0];R.ev.push(a);if(k==="bump"||k==="bank"||k==="land"||k==="special")R.rx=[k,a[1],(R.rx?R.rx[2]:0)+1];}   /* rx: 몸짓·표정용 알림(그림만 씀) */

/* ── 점수: 공중·타기에서 얻은 기술은 모아 두었다가(pend) 깨끗하게 이어지면 종류 수만큼 곱해 확정. 넘어지면 모은 것이 사라지고 감점 ── */
function add(R,k,n,p){
  var r=R.rep[k]||0,v=Math.round(p*Math.max(.3,1-.22*r)/10)*10;R.rep[k]=r+1;R.pend+=v;R.bo=Math.min(100,R.bo+Math.min(14,3+v/60));R.list.push({k:k,n:n,p:v});R.mult=mul(R);R.cb=0;R.st.tr++;R.last=n;say(R,"trick",n,v,R.mult,r);
}
function mul(R){var o={},n=0;R.list.forEach(function(x){if(!o[x.k]){o[x.k]=1;n++;}});return Math.min(5,1+.25*Math.max(0,n-1));}
function bank(R){
  if(!R.pend&&!R.list.length)return;var v=Math.round(R.pend*Math.max(1,R.mult)/10)*10;R.sc+=v;R.st.combo=Math.max(R.st.combo,v);R.bo=Math.min(100,R.bo+v/120);
  if(v)say(R,"bank",v,R.mult,R.list.length);R.pend=0;R.list=[];R.mult=0;R.cb=0;
}
function lose(R,why,min){
  var p=Math.min(R.sc,min||200);R.sc-=p;R.lost+=p;say(R,"lose",why,p,R.pend);R.pend=0;R.list=[];R.mult=0;R.cb=0;R.gr=0;R.rel=0;R.sg=0;
}
function crash(R,why,hard){
  if(R.md==="crash"||R.inv>0&&why==="hit")return false;
  R.md="crash";R.cr=0;R.crT=1.0+Math.min(.45,Math.hypot(R.vs,R.vu)/60)+(hard?.2:0);R.rail=null;R.st.cr++;lose(R,why,250);R.bo=Math.max(0,R.bo-12);say(R,"crash",why);return true;
}
/* 다른 보더가 던진 눈덩이에 맞음: 넘어지고 모으던 기술만 사라짐(점수는 그대로) */
function knock(R){if(R.md==="crash"||R.md==="back"||R.md==="sink"||R.fin||!R.go)return false;R.md="crash";R.cr=0;R.crT=1.15;R.rail=null;R.st.cr++;say(R,"lose","snow",0,R.pend);R.pend=0;R.list=[];R.mult=0;R.cb=0;R.gr=0;R.rel=0;R.sg=0;say(R,"crash","snow");return true;}
function toAir(R){R.md="air";R.air=0;R.sp=0;R.sv=0;R.fl=0;R.fv=0;R.gr=0;R.rel=0;R.sg=0;R.ah=R.y;R.pop=0;R.sn=0;R.fn=0;R.atk=0;R.cm=0;R.ct=0;R.cu=0;}
function reset(R,why,pen){   /* 정상 길로 돌아가기 */
  if(R.md==="back"||R.fin)return;if(pen||R.pend)lose(R,why,pen||0);R.md="back";R.cr=0;R.rail=null;R.wfl=0;var s=R.safe,i,g;
  for(i=0;i<R.M.gap.length;i++){g=R.M.gap[i];if(R.s>=g.s-2&&R.s<=g.e+2)s=g.u0==null?g.e+3:R.s;}
  R.bs=Math.max(0,s);R.av=null;say(R,"back",why);
}
/* 공중 기술이 끝날 때 이름 붙이기 */
function settle(R){
  var n=Math.round(Math.abs(R.sp)/PI),m=Math.round(Math.abs(R.fl)/(2*PI)),j=R.air;
  if(m>0){var bk=R.fl>0;add(R,(bk?"b":"f")+m,(m>1?(m===2?"더블 ":"트리플 "):"")+(bk?"백플립":"프런트플립"),[0,350,900,1800,3000][Math.min(4,m)]);R.st.flip=Math.max(R.st.flip,m);}
  if(n>0){add(R,"s"+n,n*180+"°",60*n+35*n*n);R.st.spin=Math.max(R.st.spin,n*180);}
  if(j>.7){var p=Math.round(j*70/10)*10;R.pend+=p;R.st.air=Math.max(R.st.air,j);say(R,"air",j,p);}
}
function grabEnd(R){
  if(!R.gr)return;var g=GRAB[R.gr];if(R.gt>.12){add(R,"g"+R.gr,g.n,g.p+g.v*Math.min(2.2,R.gt));R.st.gr[R.gr]=(R.st.gr[R.gr]||0)+1;}R.gr=0;R.rel=.2;
}
function land(R,g){
  var sv=Math.hypot(R.vs,R.vu),dir=sv>1?Math.atan2(R.vu,R.vs):0,d=wrap(R.h+R.sp-dir),r=wrap(R.fl),half=Math.abs(d)>PI/2,dd=half?PI-Math.abs(d):Math.abs(d),vn=Math.max(0,-(R.vy-R.vs*g[0]-R.vu*g[1]))/Math.sqrt(1+g[0]*g[0]+g[1]*g[1]),q=2,long=R.air>.45;
  if(R.wfl===1){R.wfl=2;lose0(R);if(crash(R,"wire")){R.crT=1.7;R.vs*=.35;R.vu*=.35;}return;}
  if(R.gr||R.sg>0&&R.sg<1||R.cm){lose0(R);return crash(R,"grab");}
  if(Math.abs(r)>.95&&long||dd>1&&long)return crash(R,"land");
  settle(R);
  if(R.rel>0||Math.abs(r)>.5||dd>.5||vn>21)q=0;else if(dd<.16&&Math.abs(r)<.16&&vn<14)q=3;
  R.sw=half?R.sw^1:R.sw;R.h=clamp(wrap(R.h+R.sp+(half?PI:0)),-3,3);R.lsp=R.sp;R.sp=0;R.fl=0;R.md="gnd";
  if(long&&R.list.length){
    if(q===0){R.pend=Math.round(R.pend*.5/10)*10;R.wob=.8;R.vs*=.86;}
    else if(q===3){R.pend=Math.round(R.pend*1.2/10)*10;R.st.perf++;R.bo=Math.min(100,R.bo+4);}
  }else if(q===0&&long)R.wob=.6;
  R.cb=1.5;if(long||vn>5)say(R,"land",q,vn,R.air);return true;
}
function lose0(R){R.gr=0;R.sg=0;}
/* 레일 붙기 */
function tryRail(R){
  if(R.vy>8||R.noR>0)return;var a=R.M.rail,i,r,s=R.s,lo,j;
  for(i=0;i<a.length;i++){r=a[i];if(s<r.s0-.8||s>r.s1-1.2)continue;j=clamp(Math.floor((s-r.s0)/(r.s1-r.s0)*(r.S.length-1)),0,r.S.length-2);var t=clamp((s-r.S[j])/(r.S[j+1]-r.S[j]),0,1),u=r.U[j]+(r.U[j+1]-r.U[j])*t,y=r.Y[j]+(r.Y[j+1]-r.Y[j])*t,wr=r.k==="wire",wide=wr?2.3:r.k==="brope"?1.7:1.35;if(!wr&&R.vy>4.5)continue;
    var gnd=R.md==="gnd"&&r.lead&&s<r.s0+5;
    if(Math.abs(R.u-u)>wide||!gnd&&(R.y<y-(wr?1.3:.55)||R.y>y+(wr?1:.55)-Math.min(0,R.vy)*.03)||gnd&&y-R.y>1.6)continue;
    if(R.sg>0&&R.sg<1||R.cm||R.gr&&!wr)continue;if(R.gr)grabEnd(R);
    var dd=Math.abs(wrap(R.fl));if(R.md==="air"&&dd>1.1)continue;
    if(R.md==="air"){settle(R);var n=Math.round(R.sp/PI);R.sw=(n%2)?R.sw^1:R.sw;R.fl=0;R.fv=0;R.sp=R.sp-n*PI;}else{R.sp=0;}
    R.md="rail";R.rail=r;R.q=r.Q[j]+(r.Q[j+1]-r.Q[j])*t;R.rv=Math.max(11,Math.hypot(R.vs,R.vu)*.99);R.rt=0;R.rp=0;R.sv=0;R.bal=(R.u-u)*.2;R.bv=0;R.sn=0;R.rs0=R.sp;R.cb=0;R.wf=0;R.wft=0;R.wa=R.wa||0;say(R,"rail",r.k);return;}
}
function railPos(r,q){var a=r.Q,i=0,j=a.length-1;while(j-i>1){var m=(i+j)>>1;if(a[m]<=q)i=m;else j=m;}var t=clamp((q-a[i])/(a[j]-a[i]),0,1);return {i:i,s:r.S[i]+(r.S[j]-r.S[i])*t,u:r.U[i]+(r.U[j]-r.U[i])*t,y:r.Y[i]+(r.Y[j]-r.Y[i])*t,gy:(r.Y[j]-r.Y[i])/(a[j]-a[i]),gu:(r.U[j]-r.U[i])/(a[j]-a[i])};}
function railEnd(R,full){
  var r=R.rail,p=railPos(r,R.q),v=R.rv,sec=R.rt,pt=Math.round((60+RAILV[r.k]*sec)/10)*10;
  if(sec>.15)add(R,"r"+r.k,RAILN[r.k]+" 타기",pt);R.st.rail=Math.max(R.st.rail,sec);var sp=Math.round(Math.abs(R.rp)/PI);if(sp>0)add(R,"rs"+sp,"레일 회전 "+sp*180+"°",80*sp);
  if(r.k==="wire"&&R.wft>.3){add(R,"wfwd","와이어 정면 타기",Math.round(110*R.wft/10)*10);}R.wft=0;
  if(full&&r.goal){add(R,"goal"+r.id,"와이어 완주",r.goal);R.st.wire++;}
  R.vs=v*Math.sqrt(Math.max(0,1-p.gu*p.gu-p.gy*p.gy));R.vu=v*p.gu;R.vy=v*p.gy;R.rail=null;var a=R.sp;toAir(R);R.sp=a;R.noR=.35;
}

function step(R,I){
  var M=R.M,k=M_.at(M,M.K,R.s),i,o,g,h,y0;R.f++;R.ev.length=0;I=I||{};
  if(!R.go){R.y=surf(M,R.s,R.u,R.y+1);R.ch=I.jmp?Math.min(1,R.ch+DT*1.4):Math.max(0,R.ch-DT*3);return;}
  if(!R.fin)R.t+=DT;var st=clamp(+I.st||0,-1,1),up=clamp(+I.up||0,-1,1);
  if(R.inv>0)R.inv-=DT;if(R.wob>0)R.wob-=DT;if(R.noR>0)R.noR-=DT;if(R.rel>0)R.rel-=DT;R.skid*=.9;R.wind=0;if(R.wa&&R.md!=="rail")R.wa=R.wa<.02?0:R.wa*.85;
  var W=zone(R,"wind");if(W)R.wind=W.d*W.p*(.65+.35*Math.sin(R.f*.05));
  if(R.md==="back"){R.cr+=DT;if(R.cr>.55&&!R.bm){R.bm=1;R.s=R.bs;R.u=chanU(M,R.s,R.bu||0);R.y=surf(M,R.s,R.u,1e9);R.vs=0;R.vu=0;R.vy=0;R.h=0;R.sp=0;R.fl=0;}if(R.cr>1.05){R.md="gnd";R.bm=0;R.vs=9;R.inv=2.2;R.off=0;R.slow=0;R.pg=R.s-5;}return;}
  if(I.rst&&!R.fin&&R.t>1&&R.md!=="sink"){reset(R,"btn",0);return;}
  if(R.md==="sink"){R.cr+=DT;R.vs*=.96;R.vu*=.96;R.s+=R.vs*DT;R.y+=(R.wy-1.1-R.y)*.06;if(R.cr>1.1)reset(R,"sink",0);return;}
  /* 가속 */
  R.bon=I.bst&&R.bo>0&&R.md==="gnd"&&!R.fin?1:0;if(R.bon){R.bo=Math.max(0,R.bo-19*DT);if(!R.bp)say(R,"boost");}R.bp=R.bon;
  if(R.md==="rail"){railStep(R,I,st);moveEnd(R);return;}
  /* 앞으로 나아감 + 굽은 길의 방향 바뀜 */
  var ds=R.vs/(1-k*R.u)*DT,ro=k*ds,c=Math.cos(ro),s=Math.sin(ro),a=R.vs*c+R.vu*s,b=-R.vs*s+R.vu*c;R.vs=a;R.vu=b;R.h-=ro;
  var S0=R.s,U0=R.u;S_.wall=0;R.s+=ds;R.u+=R.vu*DT;y0=R.y;
  h=surf(M,R.s,R.u,R.y+.3);
  var rise=h-R.y-Math.hypot(R.vs,R.vu)*DT*1.7;
  if(S_.wall||rise>.75){   /* 벽: 점프대 옆면, 끊긴 곳 건너편, 지붕 옆 */
    var hor=Math.hypot(R.vs,R.vu),Y=R.y,blk=function(s,u){S_.wall=0;return surf(M,s,u,Y+.3)-Y>.75||S_.wall;},front=blk(R.s,U0),side=blk(S0,R.u);
    if(front){R.s=S0;R.vs=-1.5-R.vs*.12;var pk=sideOf(M,S0,U0);if(pk)R.vu=pk*7;}
    if(side){R.u=U0;R.vu*=-.35;}
    if(!front&&!side){R.s=S0;R.u=U0;R.vu*=-.35;}
    h=surf(M,R.s,R.u,R.y+.3);if(front&&hor>9&&R.inv<=0)crash(R,"wall",1);}
  if(R.md==="gnd"){
    g=grad(M,R.s,R.u,h,k);var vg=R.vs*g[0]+R.vu*g[1],drop=R.y+R.vy*DT-h;
    if(drop>.02&&(R.vy-vg>G*2.1*DT+.25||drop>.14)){R.vy-=G*DT;R.y+=R.vy*DT;toAir(R);R.y=Math.max(R.y,h);}
    else{R.y=h;ground(R,I,st,up,g,k);if(R.md==="gnd")railBlock(R,h,1);}
  }else if(R.md==="air"){
    R.vy-=G*DT;R.y=y0+R.vy*DT;R.air+=DT;airStep(R,I,st,up,h);
    if(R.y<=h){g=grad(M,R.s,R.u,h,k);var vn=R.vs*g[0]+R.vu*g[1];R.y=h;if(R.vy<=vn+.5){land(R,g);if(R.md==="gnd"){var im=R.vy-vn,n2=1+g[0]*g[0]+g[1]*g[1];if(im<0){R.vs+=im*g[0]/n2*.8;R.vu+=im*g[1]/n2*.8;}R.vy=R.vs*g[0]+R.vu*g[1];}}else R.vy=Math.max(R.vy,vn);}
  }else if(R.md==="crash"){
    R.cr+=DT;var gd=R.y+R.vy*DT<=h+.05;g=grad(M,R.s,R.u,h,k);if(!gd){R.vy-=G*DT;R.y=Math.max(h,y0+R.vy*DT);}else{R.y=h;R.vy=R.vs*g[0]+R.vu*g[1];}
    if(gd){var fr=Math.exp(-(R.cr>.35?2.4:1.15)*DT);R.vs=R.vs*fr-G*g[0]*.35*DT;R.vu=R.vu*fr-G*g[1]*.35*DT+st*7*DT;}   /* 구르는 동안에도 옆으로 조금 비켜 갈 수 있고, 멀리 미끄러지지 않음 */
    railBlock(R,h);
    if(R.cr>R.crT&&gd){R.md="gnd";R.inv=1.6;R.h=st*.45;R.sp=0;R.fl=0;R.vs=clamp(R.vs,6,13);R.vu=R.vu*.3+st*2.5;R.sw=0;var sd=sideOf(M,R.s,R.u);if(sd){R.vs=2;R.vu=sd*7;R.h=sd*1.3;R.inv=2.6;}say(R,"up");}
  }
  hits(R);moveEnd(R);
}
function ground(R,I,st,up,g,k){
  var v=Math.hypot(R.vs,R.vu),ice=zone(R,"ice")||zone(R,"tube"),gr=ice?2.1:6,n=1+g[0]*g[0]+g[1]*g[1];
  /* 웅크렸다 떼면 점프 */
  if(I.jmp){R.ch=Math.min(1,R.ch+DT*2.1);R.jp=1;}
  else if(R.jp){R.jp=0;var c=R.ch;R.ch=0;R.vy=R.vs*g[0]+R.vu*g[1]+4.1+3.6*c;R.y+=.03;toAir(R);R.pop=c;say(R,"jump",c);return;}
  if(R.fin){up=-1;st=0;}
  /* 방향: 누르면 돌고, 놓으면 나아가는 쪽으로 천천히 풀림 */
  var rate=(2.5-Math.min(1.35,v*.036))*(I.jmp?.8:1);R.h+=st*rate*DT;var dir=v>1.5?Math.atan2(R.vu,R.vs):0;
  if(!st)R.h+=wrap(-R.h)*.55*DT;R.h=clamp(R.h,-1.5,1.5);
  /* 비탈이 끄는 힘 */
  R.vs-=G*g[0]/n*DT;R.vu-=G*g[1]/n*DT;v=Math.hypot(R.vs,R.vu);dir=Math.atan2(R.vu,R.vs);
  /* 날이 눈을 잡아 나아가는 방향을 보드 쪽으로 돌림 */
  var sl=wrap(R.h-dir),tr=sl*(1-Math.exp(-gr*DT));if(v>.5){var dn=dir+tr;v*=1-.3*Math.abs(tr)-(Math.abs(sl)>.5?.012*(Math.abs(sl)-.5):0);R.vs=v*Math.cos(dn);R.vu=v*Math.sin(dn);}
  R.skid=Math.max(R.skid,Math.min(1,Math.abs(sl)*1.3));R.edge+=(clamp(st*.8+sl*.7,-1,1)-R.edge)*.14;
  /* 저항·제동·가속 */
  var tuck=up>.3||I.jmp,cd=tuck?.0025:.0037,ac=-cd*v*v-.35*(ice?.4:1);if(up<-.3){ac-=9*-up;R.skid=Math.max(R.skid,.8);}
  var dp=0,gi,gv=0,gg;for(gi=0;gi<R.M.gap.length;gi++){gg=R.M.gap[gi];if(!gg.road)continue;var gq=M_.gapd(gg,R.s,R.u);if(gq>dp){dp=gq;gv=R.s<gg.e-25?gg.vv||30:gg.rv||13;}else if(R.wfl&&!gv&&R.s>=gg.e-25&&R.s<gg.e+130)gv=gg.rv||13;}if(R.wfl){if(chanU(R.M,R.s,R.u))dp=Math.max(dp,gv?1:0);else R.wfl=0;}if(dp>.3&&gv){ac+=clamp((gv-v)*1.6,-9,7)*dp;R.skid=Math.max(R.skid,.35*dp);}   /* 와이어 아래 골짜기 길: 골짜기는 vv 빠르기로 흘러가고, 본길로 돌아가는 끝 구간은 깊은 눈(rv)이라 느림. 떨어져도 본길과 비슷한 시간에 합쳐지되 더 빠르지는 않게 */
  if(R.bon)ac+=v<38?7.5:0;if(v<7&&!R.fin&&up>=-.3)ac+=3.2;if(v>40)ac-=(v-40)*2;
  var p=zone(R,"pool");
  if(p&&R.u>p.u0&&R.u<p.u1&&R.s>p.s+2&&R.s<p.e-1){   /* 온천: 빠르면 물 위를 스침 */
    if(v>17){if(!R.sk){R.sk=.01;say(R,"skim");}R.sk+=DT;ac-=1.2;R.y=Math.max(R.y,M_.pooly(R.M,p)+.05);}else{if(v>5.5)ac-=7;if(!R.wet){R.wet=1;say(R,"wade");}}}
  else{if(R.sk>.3){add(R,"skim","물수제비",Math.round(R.sk*150/10)*10);R.cb=1.2;}R.sk=0;R.wet=0;}
  var nv=Math.max(0,v+ac*DT);if(v>.01){R.vs*=nv/v;R.vu*=nv/v;}else if(ac>0)R.vs+=ac*DT;
  R.vu+=R.wind*.35*DT;R.vy=R.vs*g[0]+R.vu*g[1];
  if(R.cb>0){R.cb-=DT;if(R.cb<=0)bank(R);}
  tryRail(R);
}
function airStep(R,I,st,up,h){
  R.ch=Math.max(0,R.ch-DT*5);R.jp=0;R.vu+=(R.wind+(Math.abs(st)>.2&&!R.gr?st*1.2:0))*DT;
  /* 돌기: 누르는 동안 돌고, 떼면 가까운 착지 방향으로 풀림 */
  var dir=Math.hypot(R.vs,R.vu)>1?Math.atan2(R.vu,R.vs):0,sp=5.6;
  if(R.sg>0&&R.sg<1){R.sg+=DT/1.15;if(R.sg>=1){R.sg=2;R.rel=.12;add(R,"sp","특기",1200);say(R,"spdone");R.st.sp=(R.st.sp||0)+1;}return;}
  if(R.cm){var cq=COMBO[R.cm];R.ct+=DT/cq.t;R.sv*=.9;R.fv*=.9;if(R.ct>=1){add(R,"c"+R.cm,cq.n,cq.p);say(R,"cmdone",R.cm);R.st.cm=(R.st.cm||0)+1;R.cu|=1<<R.cm;R.cm=0;R.ct=0;R.rel=.12;}return;}
  /* 조합 기술(12-24 커맨드 시험): 순서 입력은 game.js 가 읽어 맞는 기술 번호를 I.cx 로 넘김. I.cm 은 PC 에서 조합 키를 누르고 있는 동안(방향키가 입력에 쓰이므로 돌지 않음) */
  if(I.cx&&R.air>.1&&!R.gr){var cd=I.cx|0,cb=COMBO[cd];if(cb&&!(R.cu&(1<<cd))&&(!cb.need||((R.ul|0)>>(cd-13)&1))){R.cm=cd;R.ct=0;say(R,"combo",cd);return;}}
  if(I.cm&&R.air>.1){st=0;up=0;}
  if(I.sp&&R.bo>=60&&R.air>.12&&!R.gr&&R.sg===0){R.sg=.001;R.bo-=60;say(R,"special");R.fv=0;R.sv=0;return;}
  if(Math.abs(st)>.3&&R.air>.05)R.sv+=(st*sp-R.sv)*.16;
  else{var off=wrap(R.h-dir),t=Math.round((R.sp+off+R.sv*.2)/PI)*PI-off;R.sv+=(clamp((t-R.sp)*7,-6.5,6.5)-R.sv)*.25;}
  R.sp+=R.sv*DT;
  if(Math.abs(up)>.45&&R.air>.05)R.fv+=(-up*5.3-R.fv)*.13;
  else{var r=wrap(R.fl);if(Math.abs(r)<1.5)R.fv+=(clamp(-r*6,-5.5,5.5)-R.fv)*.22;else R.fv*=.985;}
  R.fl+=R.fv*DT;
  /* 잡기 */
  if(I.gr&&!R.gr&&R.air>.1&&R.rel<=0){R.gr=I.gr;R.gt=0;say(R,"grab",I.gr);}
  else if(R.gr){if(I.gr!==R.gr)grabEnd(R);else R.gt+=DT;}
  tryRail(R);
}
function railStep(R,I,st){
  var r=R.rail,p=railPos(r,R.q),v=R.rv;R.rt+=DT;v+=(-G*p.gy-.12-.0016*v*v)*DT;if(v<10)v+=4*DT;R.rv=Math.max(7,v);
  if(r.k==="wire"){   /* 와이어는 균형을 잡아야 함 */
    /* 옆으로 타면(기본) 안정, ↑ 정면으로 타면 좌우 균형을 잡아야 하고 점수·부스트를 더 받음. ↓ 로 다시 옆으로. 흔들림은 코스 난이도(lv)만큼 */
    var wu=+I.up||0,wk=[.7,1,1.3][(R.M.lv||1)-1]||1;if(wu>.3&&!R.wf){R.wf=1;say(R,"wfwd");}else if(wu<-.3&&R.wf){R.wf=0;say(R,"wside");}
    R.wa+=((R.wf?0:1)-R.wa)*.14;R.sp+=(0-R.sp)*.08;
    if(R.wf){R.bv+=(R.bal*2.1+st*4.4+(Math.sin(R.f*.043)*.75+Math.sin(R.f*.019+1)*.6)*wk)*DT;R.bv*=.985;R.bal+=R.bv*DT;R.wft+=DT;R.bo=Math.min(100,R.bo+5*DT);}
    else{R.bv+=(R.bal*.9+st*3.6+(Math.sin(R.f*.031)*.42+Math.sin(R.f*.013+2)*.34)*wk)*DT;R.bv*=.975;R.bal+=R.bv*DT;}   /* 넓게 탈 때도 보드가 좌우로 미끄러져 균형을 맞춰야 함(정면 타기보다 순함) */
    if(Math.abs(R.bal)>1){R.vs=R.rv*.7;R.vu=Math.sign(R.bal)*3;R.vy=0;R.rail=null;toAir(R);R.noR=2;R.wfl=1;say(R,"wfall");return;}   /* 떨어지면 아래 골짜기 깊은 눈에 처박힘(land 에서 넘어짐). 본길에 닿을 때까지 느림 */
  }else{   /* 레일·난간도 넓게(가로로) 타면 보드가 좌우로 미끄러져 균형을 잡아야 함. 짧게 누르면 균형, 길게 누르면 돌기 */
    var wd=Math.abs(Math.sin(R.sp))>.7,wk2=[.8,1,1.2][(R.M.lv||1)-1]||1;R.sth=Math.abs(st)>.3?(R.sth||0)+DT:0;
    if(wd){R.bv+=(R.bal*2.6+st*5.2+(Math.sin(R.f*.047)*1.05+Math.sin(R.f*.021+1)*.85)*wk2)*DT;R.bv*=.975;R.bal+=R.bv*DT;
      if(Math.abs(R.bal)>1){var sb=R.bal>0?1:-1;railEnd(R,0);R.vu+=sb*3;R.vy+=1.5;R.noR=1;R.wob=.6;say(R,"rslip");return;}}
    else{R.bal+=(0-R.bal)*.1;R.bv*=.8;}
    if(wd&&R.sth<.3)st=0;}
  if(r.k==="wire"){}else if(Math.abs(st)>.3){R.sv+=(st*5-R.sv)*.15;}
  else{var t=Math.round((R.sp+R.sv*.15)/(PI/2))*(PI/2);R.sv+=((t-R.sp)*6-R.sv)*.2;}
  if(r.k!=="wire"){R.sp+=R.sv*DT;R.rp+=R.sv*DT;}
  var a=Math.floor(R.rt*5);if(a!==R.ra){R.ra=a;say(R,"grind",r.k,Math.round((60+RAILV[r.k]*R.rt)/10)*10);}
  if(I.jmp){R.jp=1;R.ch=Math.min(1,R.ch+DT*2.1);}
  R.q+=R.rv*DT;p=railPos(r,Math.min(R.q,r.len));R.s=p.s;R.u=p.u;R.y=p.y;R.vs=R.rv;R.vu=0;R.h=Math.atan(p.gu);
  if(!I.jmp&&R.jp){R.jp=0;var c=R.ch,w=r.k==="wire";R.ch=0;railEnd(R,0);R.vy+=4+3*c;R.pop=c;if(!w)R.vu+=st*3.5;say(R,"jump",c);R.noR=.45;return;}
  if(R.q>=r.len)railEnd(R,1);
}
/* 넘어져 미끄러지는 동안 낮은 레일·난간은 막힌 물건: 옆으로 밀려나고 느려짐(뚫고 지나가지 않게) */
function railBlock(R,h,gn){
  var M=R.M,i,j,r,S,n;
  for(i=0;i<M.rail.length;i++){r=M.rail[i];S=r.S;n=S.length;if(R.s<S[0]-.3||R.s>S[n-1]+.3)continue;
    j=Math.min(n-2,Math.max(0,Math.floor((R.s-S[0])/((S[n-1]-S[0])/(n-1)))));var t=Math.max(0,Math.min(1,(R.s-S[j])/(S[j+1]-S[j]||1))),u=r.U[j]+(r.U[j+1]-r.U[j])*t,y=r.Y[j]+(r.Y[j+1]-r.Y[j])*t,du=R.u-u;
    if(y-h>2.4||R.y>y+.25||Math.abs(du)>.65)continue;
    if(gn){if(r.k==="wire"||y-h<.45||r.lead&&R.s<r.s0+6)continue;var sg=du>0?1:du<0?-1:(R.vu<=0?1:-1);R.u=u+sg*.65;if(R.vu*sg<0){var hit=Math.abs(R.vu);R.vu=-R.vu*.25;if(hit>1.5&&!(R.rbk>R.t)){R.rbk=R.t+.6;R.vs*=.88;say(R,"bump",2,"rail");}}continue;}
    var sd=du>0?1:du<0?-1:(R.vu<=0?1:-1);R.u=u+sd*.65;if(R.vu*sd<0){R.vu=-R.vu*.3;R.vs*=.8;say(R,"bump",2,"rail");}}
}
/* 부딪힘과 맵 장치 */
function near(R,ds,du){return Math.abs(R.s-ds)<4&&Math.abs(R.u-du)<4;}
function hits(R){
  var M=R.M,b=Math.max(0,Math.floor(R.s/20)),i,j,o,d,dx,du,v=Math.hypot(R.vs,R.vu),kx=1-M_.at(M,M.K,R.s)*R.u;
  for(j=Math.max(0,b-1);j<=b+1&&j<M.obI.length;j++){var a=M.obI[j];for(i=0;i<a.length;i++){o=a[i];dx=(R.s-o.s)*kx;du=R.u-o.u;var rr=o.r+.4;if(Math.abs(dx)>rr||Math.abs(du)>rr||R.y>o.y+o.h)continue;d=Math.hypot(dx,du);if(d>rr||d<.001)continue;
    var nx=dx/d,nu=du/d,vn=R.vs*nx+R.vu*nu;R.s+=nx*(rr-d)/kx;R.u+=nu*(rr-d);if(vn<0){R.vs-=vn*nx*1.25;R.vu-=vn*nu*1.25;say(R,"bump",-vn,o.k);if(-vn>8&&R.md!=="crash")crash(R,"hit",1);}}}
  if(R.fin)return;
  for(j=Math.max(0,b-1);j<=b+1&&j<M.flI.length;j++)M.flI[j].forEach(function(f){if(R.got[f.i])return;if(Math.abs(f.s-R.s)<1.6&&Math.abs(f.u-R.u)<1.9&&Math.abs(f.y-R.y-.7)<2.1){R.got[f.i]=1;R.sc+=20;R.bo=Math.min(100,R.bo+3);say(R,"flake",f.i);}});
  for(i=0;i<M.gate.length;i++){o=M.gate[i];if(!R.got["g"+i]&&R.s>=o.s&&R.s<o.s+3){R.got["g"+i]=Math.abs(R.u-o.u)<o.w?1:2;if(R.got["g"+i]===1){R.bo=Math.min(100,R.bo+6);R.sc+=100;say(R,"pt","깃발 통과",100);}}}
  for(i=0;i<M.hoop.length;i++){o=M.hoop[i];if(!R.got["h"+i]&&R.s>=o.s&&R.s<o.s+3){var q=Math.hypot(R.u-o.u,R.y+.8-o.y)<o.r+.3;R.got["h"+i]=q?1:2;if(q){R.sc+=300;R.bo=Math.min(100,R.bo+10);say(R,"pt","등 고리 통과",300);}}}
  for(i=0;i<M.smash.length;i++){o=M.smash[i];if(R.brk[i]||Math.abs(R.s-o.s)>1.4||Math.abs(R.u-o.u)>o.w/2||R.y>o.y+6)continue;
    if(v>=o.need){R.brk[i]=R.f;R.vs*=.93;R.sc+=500;say(R,"smash",i);say(R,"pt","얼음벽 돌파",500);}else if(R.crk&&R.crk[i]){R.brk[i]=R.f;R.vs*=.8;say(R,"smash",i);}   /* 한 번 부딪혀 금 간 벽은 다음엔 느려도 깨짐(점수 없음): 벽 앞에 갇히지 않게 */
    else{(R.crk=R.crk||{})[i]=1;R.s=o.s-1.6;R.vs*=-.25;if(v>9&&R.inv<=0)crash(R,"wall",1);else say(R,"bump",v,"ice");}}
  var tm=R.f*DT;
  for(i=0;i<M.dyn.length;i++){o=M.dyn[i];
    if(o.t==="geyser"){if(gey(o,tm)>.3&&Math.hypot(R.s-o.s,R.u-o.u)<o.r&&R.y<o.y+4&&R.vy<8&&R.md!=="crash"){if(R.md==="rail")continue;R.vy=o.v;R.vu=R.vu*.4+(o.du||0);if(R.md!=="air")toAir(R);R.air=Math.max(R.air,.05);say(R,"geyser",i);}}
    else if(o.t==="drum"){if(R.md==="gnd"||R.md==="air"){if(Math.hypot(R.s-o.s,R.u-o.u)<o.r&&R.y<o.y+1.5&&R.vy<6){R.vy=o.v;if(R.md!=="air")toAir(R);say(R,"drum",i);}}}
    else if(o.t==="ball"){var bs=ballS(o,tm);if(bs==null)continue;if(Math.abs(bs-R.s)<o.r+.8&&Math.abs(ballU(o,bs)-R.u)<o.r+.5&&R.y<M_.terr(M,bs,o.u)+o.r*1.8&&R.inv<=0)if(crash(R,"ball",1)){R.vs=14;}}
    else if(o.t==="icicle"){var c=ici(o,tm);if(c.hit&&Math.abs(R.s-o.s)<1.5&&Math.abs(R.u-o.u)<1.5&&R.y<o.y+2.5&&R.inv<=0)crash(R,"ice");}}
  /* 눈사태 */
  var A=null;for(i=0;i<M.zone.length;i++)if(M.zone[i].t==="aval")A=M.zone[i];
  if(A){if(R.av==null&&!R.avd&&R.s>A.s&&R.s<A.s+60){R.av=A.s-A.gap;say(R,"aval",1);}
    if(R.av!=null){R.av+=A.v*DT*(R.av<A.s-20?1.35:1);if(R.av<R.s-85)R.av=R.s-85;if(R.s>A.e){R.av=null;R.avd=1;R.sc+=600;say(R,"aval",2);say(R,"pt","눈사태 따돌림",600);}
      else if(R.av>R.s-1&&R.md!=="back"){R.av=null;R.avd=1;say(R,"aval",3);if(R.md!=="crash")crash(R,"aval",1);else lose(R,"aval",250);R.crT=2.0;R.cr=0;R.vs=15;}}}
}
/* 앞이 막힌 것(지붕 집, 바위)의 가까운 옆 방향: 부딪힌 뒤 끼지 않고 옆으로 비켜나게 */
function sideOf(M,s,u){var i,k;for(i=0;i<M.plat.length;i++){k=M.plat[i];if(s>k.s0-3&&s<k.s1&&Math.abs(u-k.u)<k.w/2+.5)return u>=k.u?1:-1;}return 0;}
function gey(o,t){var p=((t+o.ph)%o.per+o.per)%o.per;return p<o.on?Math.min(1,p*2.5,(o.on-p)*2.5):0;}
function gsoon(o,t){var p=((t+o.ph)%o.per+o.per)%o.per;return p>o.per-1?1-(o.per-p):0;}
function ballS(o,t){var T=(o.e-o.s)/15,p=((t+o.ph)%o.per+o.per)%o.per;var n=T/o.per;return p<T&&n<=1?o.s+p*15:p*15+o.s<o.e?o.s+p*15:null;}
function ballU(o,s){return o.u+Math.sin(s*.045+o.ph)*2.2;}
function ici(o,t){var p=((t+o.ph)%o.per+o.per)%o.per;return {p:p,warn:p>o.per-1.1?(p-o.per+1.1)/1.1:0,fall:p<.45?p/.45:1,hit:p>.3&&p<.5,down:p<1.4};}
function chanU(M,s,u){for(var i=0;i<M.chan.length;i++){var c=M.chan[i];if(s>c.s&&s<c.e){var uc=M_.key(c.pu,s);if(Math.abs(u-uc)<c.w+5&&Math.abs(uc)>12)return uc;}}return 0;}
/* 길 밖, 물, 멈춤, 도착 */
function moveEnd(R){
  var M=R.M,w=M_.at(M,M.W,R.s),v=Math.hypot(R.vs,R.vu),i,g,cu=chanU(M,R.s,R.u),d=Math.abs(R.u-cu)-(cu?9:w+3);for(i=0;i<M.gap.length;i++)if(M.gap[i].road&&M_.gapd(M.gap[i],R.s,R.u)>.05)d=Math.min(d,-1);
  R.max=Math.max(R.max,Math.min(R.s,M.len));
  var fl=w+1.6,au=Math.abs(R.u),pu=R.pu==null?au:R.pu;R.pu=au;
  if(!cu&&pu<fl&&au>=fl&&!R.fin&&R.md!=="back"&&R.md!=="sink"&&R.md!=="rail"&&R.y<M_.terr(M,R.s,R.u)+1.3&&!zone(R,"tube")&&!zone(R,"pipe")&&!zone(R,"pool")){
    var gp=false;for(i=0;i<M.gap.length;i++){g=M.gap[i];if(R.s>g.s-4&&R.s<g.e+4&&g.u0==null)gp=true;}
    if(!gp){R.vs*=.55;R.vu*=.35;R.fx=[R.u>0?1:-1,R.s,(R.fx?R.fx[2]:0)+1];say(R,"fence",v);}}
  for(i=0;i<M.gap.length;i++){g=M.gap[i];if(R.s<g.s||R.s>g.e||g.road||g.u0!=null&&(R.u<g.u0||R.u>g.u1))continue;
    if(g.k==="river"){if(R.y<g.wy+.1&&R.md!=="sink"){R.md="sink";R.cr=0;R.wy=g.wy;R.rail=null;lose(R,"river",300);say(R,"splash");R.bu=0;return;}}
    else if(R.md!=="rail"&&R.y<Math.min(g.y0,g.y1)-7){say(R,"fall");R.bu=0;reset(R,"fall",300);if(g.k==="ravine"||g.k==="cliff"){R.bu=0;R.bs=Math.min(R.s,g.e);}return;}}
  if(R.md==="gnd"&&d<0){var bad=false;for(i=0;i<M.gap.length;i++){g=M.gap[i];if(R.s>g.s-8&&R.s<g.e+2)bad=true;}if(!bad){R.safe=R.s;R.bu=R.u;}}
  if(d>0&&!R.fin){R.off+=DT;if(d>5&&R.md==="gnd"){R.vu-=Math.sign(R.u)*d*.5*DT;}if(d>30||R.off>6&&d>6){reset(R,"off",0);return;}}else R.off=0;
  if(R.md==="gnd"&&!R.fin&&R.t>3){if(R.s>(R.pg||0)+3){R.pg=R.s;R.slow=0;}else{R.slow+=DT;if(R.slow>4.5){R.pg=R.s-9;reset(R,"stuck",0);return;}}}
  if(R.s>=M.len&&!R.fin){R.fin=R.t;if(R.md==="gnd"||R.md==="rail")bank(R);else R.lateB=1;say(R,"goal",R.t);}
  if(R.fin&&R.lateB&&R.md==="gnd"){R.lateB=0;bank(R);}
  if(R.s>M.L-6){R.s=M.L-6;R.vs=0;R.vu=0;}
}
function finalScore(R){return R.sc+(R.fin?0:0);}

/* ── 봇: 앞을 내다보며 피하고, 뛰면 남은 시간만큼 기술을 씀. lv 1 쉬움 2 보통 3 어려움 ── */
function bot(R,lv,rnd){
  var B=R.B||(R.B={tu:0,n:0,pl:null,e:rnd()*6,sh:rnd()<[0,.15,.4,.75][lv]}),M=R.M,I={st:0,up:0,jmp:false,bst:false,gr:0,sp:false},v=Math.hypot(R.vs,R.vu),i;
  if(!R.go||R.fin)return I;
  if(R.md==="gnd"){B.pl=null;
    if(--B.n<=0){B.n=12;var best=1e9,w=M_.at(M,M.W,R.s+20)-2.5,cu=chanU(M,R.s+14,R.u),cand=[],c;
      for(i=-4;i<=4;i++)cand.push(cu?cu+i*1.3:clamp(R.u+i*3.2,-w,w));cand.push(0);M.rail.forEach(function(q){if(q.s0>R.s+3&&q.s0<R.s+55&&q.k!=="wire"&&(!cu||Math.abs(q.U[0]-cu)<4))cand.push(q.U[0]);});
      if(B.sh)M.chan.forEach(function(ch){if(R.s>ch.s-26&&R.s<ch.e-10)cand.push(M_.key(ch.pu,R.s+16));});
      cand.forEach(function(u){var cost=Math.abs(u-R.u)*.12+(cu?0:Math.abs(u)*.03)+rnd()*[0,3,1.4,.5][lv],L=Math.max(24,v*1.7),j,o;
        M.obI.slice(Math.max(0,Math.floor(R.s/20)),Math.floor((R.s+L)/20)+1).forEach(function(a){a.forEach(function(o){var ds=o.s-R.s;if(ds<-1||ds>L)return;var uu=R.u+(u-R.u)*Math.min(1,ds/18),g=Math.abs(uu-o.u)-o.r-1.1;if(g<0)cost+=14;else if(g<1)cost+=2;});});
        M.flI.slice(Math.max(0,Math.floor(R.s/20)),Math.floor((R.s+L)/20)+1).forEach(function(a){a.forEach(function(o){var ds=o.s-R.s;if(ds<3||ds>L||R.got[o.i])return;if(Math.abs(u-o.u)<1.8)cost-=.45*lv;});});
        for(j=0;j<M.kick.length;j++){o=M.kick[j];if(o.s>R.s+4&&o.s<R.s+L){if(Math.abs(u-o.u)<o.w/2-.6)cost-=1.6+lv*.5;else if(Math.abs(u-o.u)<o.w/2+.6)cost+=5;}}
        for(j=0;j<M.rail.length;j++){o=M.rail[j];if(o.s0>R.s+2&&o.s0<R.s+55&&Math.abs(u-o.U[0])<.7)cost-=2.2+lv;}
        for(j=0;j<M.plat.length;j++){o=M.plat[j];if(o.s1<R.s||o.s0>R.s+L||Math.abs(u-o.u)>o.w/2+1||R.y>o.y0-1)continue;var up=0;M.kick.forEach(function(q){if(q.lift&&q.s>R.s-1&&q.s<o.s0&&Math.abs(q.u-o.u)<1)up=Math.abs(u-q.u)<q.w/2-.8?2:1;});cost+=up===2?-2:12;}
        for(j=0;j<M.gap.length;j++){o=M.gap[j];if(o.br&&o.s>R.s-2&&o.s<R.s+45||o.br&&R.s>o.s&&R.s<o.e)cost+=Math.abs(u)*6;}
        if(B.sh)M.chan.forEach(function(ch){if(R.s>ch.s-26&&R.s<ch.e-14){var t=M_.key(ch.pu,R.s+16);cost+=Math.min(12,Math.abs(u-t)*1.2);}});
        else M.chan.forEach(function(ch){if(R.s>ch.s-10&&R.s<ch.e&&Math.abs(u)>w-1)cost+=8;});
        M.dyn.forEach(function(o){if(o.t==="ball"){var bs=ballS(o,R.f*DT);if(bs!=null&&bs>R.s-12&&bs<R.s+40&&Math.abs(ballU(o,bs)-u)<o.r+1.4)cost+=8;}});
        if(cost<best){best=cost;B.tu=u;}});}
    var want=clamp((B.tu-R.u)*.1,-.8,.8),dir=Math.atan2(R.vu,R.vs);I.st=clamp((want-R.h)*3.2-(dir-R.h)*.5,-1,1);if(Math.abs(I.st)<.12)I.st=0;
    I.up=Math.abs(I.st)<.4?1:0;
    /* 점프대 끝에서 뛰기 */
    var lip=1e9;M.kick.forEach(function(k){if(!k.lift&&Math.abs(R.u-k.u)<k.w/2){var d=k.e-R.s;if(d>-0.5&&d<lip)lip=d;}});M.corn.forEach(function(k){var d=k.s-R.s;if(d>-1&&d<lip)lip=d;});
    if(lip<v*.5&&lip>v*.055)I.jmp=true;
    M.gap.forEach(function(g){var d=g.s-R.s;if(g.u0==null&&!(g.br&&Math.abs(R.u)<g.br)&&d>v*.05&&d<v*.6)I.jmp=true;if(g.u0==null&&d>0&&d<90)I.bst=true;});
    if(R.B.sh)M.smash.forEach(function(g){var d=g.s-R.s;if(d>0&&d<90)I.bst=true;});
    M.zone.forEach(function(z){if(z.t==="aval"&&R.s>z.s&&R.s<z.e)I.bst=true;});
    if(R.bo>70||R.bo>25&&lv>1&&v<20)I.bst=true;
  }else if(R.md==="air"){
    if(!B.pl){   /* 땅까지 남은 시간을 재고 기술을 정함 */
      var y=R.y,s=R.s,u=R.u,vy=R.vy,t=0;while(t<5){t+=.1;vy-=G*.1;y+=vy*.1;s+=R.vs*.1;u+=R.vu*.1;if(y<=surf(M,s,u,y+.5))break;}
      var T=t*[0,.5,.68,.8][lv]*(1+(rnd()-.5)*[0,.8,.45,.22][lv]);B.pl={t:t,T:T,a:rnd(),d:rnd()<.5?-1:1,g:1+Math.floor(rnd()*6),sp:R.bo>=60&&t>1.7&&rnd()<.3+.2*lv};}
    var P=B.pl,z=R.air;for(i=0;i<M.rail.length;i++){var q=M.rail[i];if((q.k==="wire"||lv>1)&&R.s>q.s0-24&&R.s<q.s1-5&&Math.abs(R.u-q.U[0])<2.5){B.pl.T=0;P.sp=0;I.st=0;return I;}}
    if(P.sp){if(z<.4)I.sp=true;}
    else if(P.t>.75){
      if(P.a<.38){if(z<P.T-.35)I.st=P.d;}
      else if(P.a<.62&&P.t>1.35){var tl=6.283/5.3+.12;if(z<Math.floor(P.T/tl)*tl-.06||z<tl-.1&&P.T>tl*.8)I.up=P.d;}
      else if(P.a<.82){if(z<P.T-.35)I.st=P.d;if(z>.15&&z<P.T-.1)I.gr=P.g;}
      if(P.a>=.62&&z>.12&&z<P.T-.05)I.gr=P.g;}
  }else if(R.md==="rail"){
    if(R.rail.k==="wire"){I.st=clamp(-(R.bal*2.6+R.bv*1.7)+(rnd()-.5)*.3,-1,1);I.up=lv>2?1:-1;}
    else if(lv>1&&R.rt>.5&&R.rt<1.05)I.st=B.e>3?1:-1;
    else if(Math.abs(Math.sin(R.sp))>.7){var bc=-(R.bal*2.6+R.bv*1.7);I.st=Math.abs(bc)>.25&&(R.f%12)<4?(bc>0?1:-1):0;}
  }
  return I;
}
/* 순위: 방식 md 0 종합(기술 + 도착 순위 점수) 1 먼저 도착 2 기술 점수 */
function rank(P,md){
  var n=P.length,i,arr=[],by=[];for(i=0;i<n;i++)arr.push(i);
  function fast(a,b){var A=P[a],B=P[b];if(A.fin&&B.fin)return A.fin-B.fin;if(A.fin||B.fin)return A.fin?-1:1;return B.x-A.x;}
  arr.slice().sort(function(a,b){return fast(a,b)||a-b;}).forEach(function(i,k){by[i]=k;});
  var tot=P.map(function(p,i){return md===2?p.sc:md===1?0:p.sc+(p.fin?PLACE[by[i]]||0:0);}),o=arr.slice().sort(function(a,b){return md===1?by[a]-by[b]:tot[b]-tot[a]||by[a]-by[b];}),rk=[];
  o.forEach(function(i,k){rk[i]=k+1;});return {rk:rk,by:by.map(function(x){return x+1;}),tot:tot,ord:o};
}
window.BD={COMBO:COMBO,knock:knock,DT:DT,G:G,GRAB:GRAB,RAILN:RAILN,PLACE:PLACE,newRun:newRun,step:step,surf:surf,grad:grad,bot:bot,rank:rank,railPos:railPos,gey:gey,gsoon:gsoon,ballS:ballS,ballU:ballU,ici:ici,wrap:wrap,score:finalScore,chanU:chanU};
if(typeof module!=="undefined")module.exports=window.BD;
})();
