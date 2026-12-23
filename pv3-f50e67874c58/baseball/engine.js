/* 야구: 규칙과 공 움직임. 화면·방과 무관한 순수 계산이라 node 로도 시험합니다.
   좌표(미터): 홈플레이트 (0,0,0), 투수 쪽이 -z, 1루 쪽이 +x, 위가 +y.
   한 공의 순서: 투수가 던짐(pit) → 타자가 휘두르거나 지켜봄(swing) → 결과(play) → 다음 공.
   맞은 공은 실제처럼 중력·공기 저항·튕김으로 날아가고, 야수가 뛰어가 닿는 시간으로 아웃과 안타가 정해집니다. */
(function(root){
"use strict";
var MOUND=18.44,REL={x:-.30,y:1.86,z:-16.8},BASE=27.43,C45=Math.SQRT1_2;
var ZONE={hw:.216,lo:.50,hi:1.08},BR=.037;
/* 구종: 이름, 표시 속도(km/h), 날아오는 시간(초), 휘는 정도(가로·세로, 미터), 늦게 휘는 정도, 솟는 호, 제구 난이도 */
var PT={
  fast:{n:"직구",v:149,T:.70,bx:.05,by:.10,p:2,arc:.02,c:.7},
  slider:{n:"슬라이더",v:136,T:.79,bx:.62,by:-.22,p:2.3,arc:.05,c:1},
  curve:{n:"커브",v:119,T:.96,bx:.36,by:-.95,p:2,arc:.30,c:1.15},
  change:{n:"체인지업",v:127,T:.90,bx:-.26,by:-.34,p:2.1,arc:.10,c:.95},
  fork:{n:"포크볼",v:133,T:.81,bx:-.04,by:-.78,p:3.1,arc:.05,c:1.2}
};
var KEYS=["fast","slider","curve","change","fork"];
var SPD={1:1.22,2:1,3:.86};
/* 야수 자리 [x, 앞쪽 거리], 뛰는 속도 */
var FLD=[["투수",0,16.9,5.2],["포수",0,-1.35,4.6],["1루수",17.5,26,5.0],["2루수",10.5,39,5.3],["3루수",-17.5,26,5.0],["유격수",-10.5,39,5.4],["좌익수",-34,82,6.0],["중견수",0,95,6.2],["우익수",34,82,6.0]];
/* 수비 위치(던지는 쪽이 고름): 0 보통, 1 전진(번트·홈 승부), 2 병살, 3 깊게(장타) */
var DEFN=["보통","전진","병살","깊게"];
var FLDS=[FLD,shift({2:[13.5,19],3:[9.5,32],4:[-13.5,19],5:[-9.5,32]}),shift({2:[17,23.5],3:[6.5,35.5],4:[-17,24],5:[-6.5,35.5]}),shift({2:[18.5,29],3:[11.5,42.5],4:[-18.5,29],5:[-11.5,42.5],6:[-36,89],7:[0,104],8:[36,89]})];
function shift(m){return FLD.map(function(f,i){return m[i]?[f[0],m[i][0],m[i][1],f[3]]:f;});}
function fld(d){return FLDS[d]||FLD;}
var BS=[[BASE*C45,BASE*C45],[0,BASE*2*C45],[-BASE*C45,BASE*C45],[0,0]];   /* 1·2·3루, 홈 [x, 앞쪽] */
var RUN1=4.25,RUNB=3.55;                                              /* 1루까지, 그 뒤 한 루마다 */
function rnd(seed){var s=(seed>>>0)||1;return function(){s=(s+0x6D2B79F5)>>>0;var t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
function gauss(r){return Math.sqrt(-2*Math.log(Math.max(1e-9,r())))*Math.cos(6.283185*r());}
function clamp(v,a,b){return v<a?a:v>b?b:v;}
/* 가운데(2루 쪽)에서 잰 각도(도)마다 담까지 거리. 블렌더 야구장과 같은 식 */
function fence(deg){var a=Math.abs(deg);return a<=45?100+21*Math.cos(a*2*Math.PI/180):20+80*Math.exp(-(a-45)/21);}

/* ── 던진 공 ── */
function makePitch(k,tx,ty,q,seed,spd,pa){
  pa=pa||{};var tr=pa.tr||0;                                          /* tr: 지친 정도 0~1 */
  var d=PT[k]||PT.fast,r=rnd(seed),aq=Math.min(1,Math.abs(q)),sg=(.018+.085*aq*aq+.03*aq+.030*tr)*d.c*(pa.c||1);
  var x=clamp(tx,-.75,.75)+gauss(r)*sg,y=clamp(ty,.12,1.6)+gauss(r)*sg*1.05,hang=0;
  if(aq>.8&&r()<.55||tr>0&&r()<.16*tr){hang=1;x*=.45;y=y+(.80-y)*.6;}                 /* 실투: 가운데로 몰리고 덜 휨 */
  var dv=(pa.v||0)-7*tr,T=d.T*(SPD[spd]||1)*(1+.07*aq)*(1-dv*.0085);
  return {k:PT[k]?k:"fast",m:pa.l?-1:1,x:+x.toFixed(3),y:+Math.max(.03,y).toFixed(3),T:+T.toFixed(3),v:Math.round((d.v+dv)*(1-.06*aq)+gauss(r)*1.5),h:hang,q:+aq.toFixed(2)};
}
/* 던진 뒤 t 초의 공 자리. 1 을 넘으면 포수 쪽으로 계속 감 */
function pitchPos(p,t,o){
  var d=PT[p.k],s=t/p.T,m=p.h?.35:1,ml=p.m||1,rx=REL.x*ml,k=s<=1?Math.pow(Math.max(0,s),d.p)-s:(d.p-1)*(s-1);
  o=o||{};
  o.x=rx+(p.x-rx)*s+d.bx*m*ml*k;
  o.y=REL.y+(p.y-REL.y)*s+d.by*m*-k*-1+(s<=1?d.arc*4*s*(1-s):-d.arc*4*(s-1));
  o.z=REL.z*(1-s);
  if(o.y<.04)o.y=.04;
  return o;
}
function isStrike(p){return Math.abs(p.x)<=ZONE.hw+BR&&p.y>=ZONE.lo-BR&&p.y<=ZONE.hi+BR;}

/* ── 볼 배합 ── 한 타석에서 같은 공이 이어지면 눈에 익고(+), 앞 공과 빠르기가 크게 다르면 타이밍을 뺏김(-).
   seq: 이 타석에 지금까지 던진 구종들. 돌려주는 값은 맞히기 쉬운 정도의 더하기·빼기 */
function mixOf(seq,k){
  var n=0,i=seq.length-1;if(i<0)return 0;
  while(i>=0&&seq[i]===k){n++;i--;}
  if(n)return n===1?.05:n===2?.11:.16;
  var d=PT[seq[seq.length-1]].v-PT[k].v;return d>=18?-.13:d>=12?-.08:d<=-18?-.08:0;
}
/* ── 스윙 ── dt: 배트가 지나간 때 - 공이 온 때(초, 음수면 빠름), (x,y) 배트 자리, pw 1 강한 스윙, 2 번트. ba: 타자 {c 맞히기, p 힘, l 왼손} */
function contact(p,sw,seed,ba){
  ba=ba||{c:1,p:0,l:0};if(p.mx)ba={c:ba.c*(1+p.mx*.5),p:ba.p+(p.mx>0?p.mx*8:0),l:ba.l};
  if(sw.pw===2)return bunt(p,sw,seed,ba);
  var r=rnd(seed^0x5bd1e995),tol=(sw.pw?.072:.092)*(1+(p.mx||0)),ex=(p.x-sw.x)/((sw.pw?.27:.32)*ba.c),ey=(p.y-sw.y)/((sw.pw?.112:.142)*ba.c),e=ex*ex+ey*ey,td=sw.dt/tol;
  if(e>1||Math.abs(td)>1) return {hit:false,late:sw.dt>0?1:sw.dt<0?-1:0,off:e>1?1:0};
  var Q=(1-.62*e)*(1-.55*td*td),spray=(td*64)*(ba.l?-1:1)+(p.x-sw.x)*22+gauss(r)*7,la=12+ey*38+gauss(r)*4.5+(sw.pw?3:0);
  var ev=19+28*Math.pow(Q,.75)+(sw.pw?3.2:0)+ba.p+gauss(r)*1.1;
  if(Q<.44&&r()<.75){spray=(r()<.5?-1:1)*(50+r()*70);la=25+r()*45;ev=14+r()*14;}     /* 빗맞음: 거의 파울 */
  ev-=Math.max(0,Math.abs(la-18)-24)*.18;
  return {hit:true,q:+Q.toFixed(3),ev:+clamp(ev,9,51).toFixed(2),la:+clamp(la,-24,78).toFixed(2),sp:+clamp(spray,-130,130).toFixed(2),bx:p.x,by:p.y,pf:Q>.86?1:0};
}
/* 번트: 배트를 대고만 있으므로 때는 상관없고 자리만 맞으면 됨. 어디로 굴릴지는 배트 자리가 정함 */
function bunt(p,sw,seed,ba){
  var r=rnd(seed^0x1b873593),ex=(p.x-sw.x)/.34,ey=(p.y-sw.y)/(.17*ba.c),e=ex*ex+ey*ey;
  if(e>1)return {hit:false,late:0,off:1};
  var bad=e>.55&&r()<.7,sp=(sw.x>.02?1:sw.x<-.02?-1:(r()<.5?-1:1))*(18+r()*20)+gauss(r)*6;
  if(bad)sp=(r()<.5?-1:1)*(50+r()*45);
  return {hit:true,q:+(1-.6*e).toFixed(3),ev:+(8.4+6*e+r()*2.4).toFixed(2),la:+(bad?14+r()*40:-14+ey*18+gauss(r)*4).toFixed(2),sp:+sp.toFixed(2),bx:p.x,by:p.y,pf:0};
}
/* 맞은 공의 길. dt 간격 점들 [x,y,z] 과 첫 튐·담 넘음 */
var DT=1/60;
function flight(h,maxT){
  var a=h.la*Math.PI/180,b=h.sp*Math.PI/180,vx=h.ev*Math.cos(a)*Math.sin(b),vy=h.ev*Math.sin(a),vz=-h.ev*Math.cos(a)*Math.cos(b),x=h.bx||0,y=h.by||.8,z=-.25;
  var P=[[x,y,z]],land=-1,over=-1,wall=-1,dead=-1,n=Math.round((maxT||9)/DT),i,j,H=DT/2,out=false;
  for(i=1;i<=n;i++){
    for(j=0;j<2;j++){
      var v=Math.hypot(vx,vy,vz),k=.0052*v*(y>.06?1:.4);
      vx-=vx*k*H;vz-=vz*k*H;vy-=(vy*k+9.81-(y>.06?.052*v*Math.max(0,Math.cos(a))*(h.la>8?1:0):0))*H;
      x+=vx*H;y+=vy*H;z+=vz*H;
      if(y<BR&&!out){y=BR;if(land<0)land=i;if(vy<-1.1){vy=-vy*.44;vx*=.80;vz*=.80;}else{vy=0;var g=Math.hypot(vx,vz),f=Math.max(0,1-3.4*H/Math.max(g,.01));vx*=f;vz*=f;}}
      if(out&&y<.3){y=.3;vx*=.9;vz*=.9;vy=0;}
      var R=Math.hypot(x,z),dg=Math.atan2(x,-z)*180/Math.PI,F=fence(dg);
      if(!out&&R>=F-.05){
        var hgt=Math.abs(dg)<=45?3.02:1.25;
        if(y>hgt){out=true;if(over<0)over=i;}
        else{if(wall<0)wall=i;var nx=x/R,nz=z/R,vn=vx*nx+vz*nz;if(vn>0){vx-=1.38*vn*nx;vz-=1.38*vn*nz;vx*=.8;vz*=.8;}x=nx*(F-.06);z=nz*(F-.06);}
      }
    }
    P.push([x,y,z]);
    if(out&&i>over+110) break;
  }
  return {P:P,land:land,over:over,wall:wall};
}
/* 수비: 누가 언제 어디서 잡나 */
function field(F,bt,df){
  var best=null,i,t,p,Q=fld(df);
  for(t=8;t<F.P.length;t++){
    if(F.over>=0&&t>=F.over) break;
    p=F.P[t];if(p[1]>2.75) continue;
    for(i=0;i<9;i++){
      var f=Q[i],d=Math.hypot(p[0]-f[1],-p[2]-f[2]),tm=t*DT,rc=i===0?.62:i===1?.75:i<6?.42:.62;if(bt&&(i<3||i===4))rc-=.12;
      if(d-1.05<=f[3]*Math.max(0,tm-rc)){
        if(i===0&&tm<.75&&p[1]>1.2) continue;                         /* 투수 머리 위로 빠른 공은 못 잡음 */
        best={f:i,t:tm,i:t,x:p[0],z:p[2],y:p[1],fly:F.land<0||t<=F.land};break;
      }
    }
    if(best) break;
  }
  return best;
}
/* ── 타구 뒤 ── 야수는 저절로, 주자는 자동(판단까지) 또는 수동(치는 사람의 지시)으로 움직임.
   pl 하나만 있으면 누구 기기에서나 같은 장면이 나오는 순수 계산: 공(h)·아웃(o0)·주자(on0)·발(sv)·출발 자리(jp)·자동 여부(au)·지시(cmds [[초, 누구, 방향]])
   누구: 0 타자, 1~3 그 루에 있던 주자, 9 모두. 방향: 1 다음 루로, -1 돌아가기. 주자 자리 p 는 루 단위(0 홈 … 1 1루 … 4 홈인) */
var SMAX=16;
function bpos(b){return b<=0||b>=4?[0,0]:[BS[b-1][0],-BS[b-1][1]];}
var COV=[[1,0],[2,0,3],[3,5],[4,5,0],[1,0]];                                   /* 루마다 들어갈 야수 차례(0 안 씀, 4 홈) */
function simPlay(pl){
  var F=pl._F||flight(pl.h,9.5),fl=pl.fl,N=Math.round(SMAX/DT),au=pl.au,o0=pl.o0,t,k,i,r,S={F:F,rn:[],th:[],ev:[],outs:[],runs:0};
  var caught=fl.fly,tf=fl.t,land=F.land>0?F.land*DT:99,cmds=(pl.cmds||[]).slice(),ci=0,used={},cov={},tc={},b,q;
  used[fl.f]=1;
  var slow=!caught&&pl.df!==1&&(fl.f===3||fl.f===5)&&o0<2;                       /* 전진 수비가 아니면 2루수·유격수 땅볼에 3루 주자가 홈으로 뛰고, 수비는 1루를 잡음 */
  for(b=1;b<=4;b++){for(k=0;k<COV[b].length;k++){q=COV[b][k];if(!used[q]){used[q]=1;cov[b]=q;break;}}
    if(cov[b]==null)cov[b]=b===2?3:b===1?0:b===3?5:0;var f=fld(pl.df)[cov[b]],bp=bpos(b);tc[b]=.35+Math.hypot(f[1]-bp[0],-f[2]-bp[1])/5.6;}
  S.cov=cov;S.tc=tc;
  function mk(w,p){var v=pl.sv[w]/BASE;return {w:w,fb:w,p:p,v:v,tgt:w?p:1,wait:w?(pl.jg&&pl.jg[w-1]?0:.18):(pl.bt?.22:.34),dir:w&&pl.jg&&pl.jg[w-1]?1:0,mx:w,alive:true,x:[],idle:!!w,force:false,rt:0};}
  S.rn.push(mk(0,0));for(i=0;i<3;i++)if(pl.on0[i])S.rn.push(mk(i+1,i+1+(pl.jp?pl.jp[i]:.08)));
  var R=S.rn,B=R[0],nf=1;for(i=1;i<R.length;i++){if(R[i].w===i&&nf){R[i].force=true;}else nf=0;}
  B.force=true;
  R.forEach(function(z){if(z.w&&z.dir)z.tgt=z.fb+1;});                         /* 이미 뛰던 주자(도루·치고 달리기) */
  var H=null,thr=null,last=0,rel=0,rd=0,done=0,nxtD=0;                         /* H 공을 가진 야수 {f,x,z,b,at,rc} */
  function out(z,t,b,ty){if(!z.alive)return;z.alive=false;z.out=t;z.ob=b;S.outs.push({w:z.w,t:t,b:b,ty:ty,p0:z.mx<1&&z.w===0?1:0});S.ev.push({t:t,k:"out",w:z.w,b:b,ty:ty});last=t;
    for(var a=0;a<R.length;a++)if(R[a].w>z.w)R[a].force=false;
    if(o0+S.outs.length>=3)done=t+.5;}
  function forcedTo(z,b){return z.force&&b===z.fb+1&&z.mx<b;}
  function go(z){if(!z.alive)return;z.idle=false;if(z.rt){z.q=1;return;}var n=Math.floor(z.p+1e-6)+1;z.tgt=z.tgt>=n?Math.min(4,Math.ceil(z.tgt-1e-6)+1):n;if(z.w===0&&z.tgt<1)z.tgt=1;}
  function back(z){if(!z.alive)return;z.q=0;var n=Math.floor(z.p+1e-6)+1,lo=n-1;if(z.w===0&&z.p<1){z.tgt=1;return;}if(z.tgt>n){z.tgt=n;return;}if(z.force&&z.mx<z.fb+1&&!caught)return;z.idle=false;z.tgt=lo;}
  function ahead(z){for(var a=0;a<R.length;a++)if(R[a].w>z.w&&R[a].alive)return R[a];return null;}
  function toBase(x,z,b){var p=bpos(b);return Math.hypot(p[0]-x,p[1]-z);}
  /* 공이 b 루에 닿을 수 있는 가장 빠른 때 */
  function ballAt(b,t){
    if(H){if(H.b===b)return t;var d=toBase(H.x,H.z,b),s=Math.max(t,H.at+H.rc);return Math.max(Math.min(s+d/33,s+d/5.8),s+d/5.8<tc[b]?0:tc[b]);}
    if(thr){if(thr.base===b)return thr.e;var e=bpos(thr.base);return Math.max(thr.e+.42+toBase(e[0],e[1],b)/33,tc[b]);}
    var d2=toBase(fl.x,fl.z,b),s2=tf+(fl.f<6?.50:.60);return Math.max(Math.min(s2+d2/33,s2+d2/5.8),s2+d2/5.8<tc[b]?0:tc[b]);
  }
  function eta(z,b,t){
    if(!z.alive)return 99;
    if(z.rt&&b===z.fb)return t+(z.p-b)/z.v;
    if(z.tgt>=b&&z.p<b)return t+(b-z.p)/z.v+(z.wait>t?z.wait-t:0);
    if(z.tgt<=b&&z.p>b&&z.p<b+1)return t+(z.p-b)/z.v;
    return 99;
  }
  function pass(b,t,run){H=null;}
  function throwTo(b,t,s){
    var d=toBase(H.x,H.z,b),walk=d/5.8<.30+d/33||H.f===cov[b],e=walk?s+d/5.8:Math.max(s+d/33,tc[b]),bp=bpos(b);
    if(walk&&d<.5)e=s;
    thr={a:[+H.x.toFixed(2),1.6,+H.z.toFixed(2)],b:[bp[0],1.2,bp[1]],s:s,e:e,f:H.f,c:walk?H.f:cov[b],base:b,walk:walk?1:0};S.th.push(thr);H=null;last=e;
  }
  function decide(t){                                                  /* 공을 든 야수의 판단 */
    if(t<H.at+H.rc*.5||t<nxtD)return;nxtD=t+.05;
    var best=null,need=3-o0-S.outs.length;
    R.forEach(function(z){if(!z.alive)return;[z.tgt>z.p?Math.floor(z.p+1e-6)+1:Math.floor(z.p-1e-6),z.fb].forEach(function(b,k){
      if(b<1||b>4||k&&!z.rt)return;var fo=forcedTo(z,b)||z.rt&&b===z.fb,m=eta(z,b,t)-ballAt(b,t)-(fo?0:.12);if(eta(z,b,t)>90)return;
      if(H.b===b&&!fo)return;                                                  /* 이미 그 루에서 기다리는 중 */
      if(m<(b===1||fo?0:b===4&&slow&&need>1?.35:.06))return;var v=need===1?m+10:b*1+(fo?.2:0);if(!best||v>best.v)best={v:v,b:b,z:z};});});
    if(best){if(best.z.w>=0&&best.z.dir<0){best.z.rd=(best.z.rd||0)+1;}throwTo(best.b,t,Math.max(t,H.at+H.rc));return;}
    /* 잡을 사람이 없으면: 외야수는 앞선 주자의 다음 루로 되던져 묶어 둠 */
    if(H.f>=6&&H.b==null&&t>=H.at+H.rc*.6){
      var g=2,mv=0;R.forEach(function(z){if(z.alive&&z.tgt!==z.p&&z.tgt>z.p){var c=Math.ceil(z.tgt-1e-6);if(c<4||ballAt(4,t)<eta(z,4,t)+.9){if(c>mv)mv=c;}}});
      if(mv)g=mv;else if(R.some(function(z){return z.alive&&Math.round(z.p)===2;}))g=3;
      throwTo(g,t,Math.max(t,H.at+H.rc));
    }
  }
  function think(t){                                                   /* 자동 주루 */
    for(var a=R.length-1;a>=0;a--){var z=R[a];if(!z.alive||z.rt)continue;
      var tg=z.idle?z.fb:z.tgt;if(tg>=4||Math.abs(tg-Math.round(tg))>1e-6)continue;
      if(!z.idle&&(tg-z.p)/z.v>.5)continue;if(z.w===0&&z.mx<1&&(1-z.p)/z.v>.5)continue;
      if(caught&&t<tf)continue;
      var A=ahead(z),nb=tg+1;if(A&&nb<4&&A.tgt<=nb&&!(A.idle&&A.tgt<=nb&&0))continue;if(A&&nb===4&&A.p<3.6)continue;
      var e=t+(nb-z.p)/z.v+(z.idle||z.p===tg?.2:0),m=ballAt(nb,t)-e,o=o0+S.outs.length;
      if(m>(o===2?.12:nb===4?(slow&&z.w===3?-.5:.22):.38)){z.idle=false;z.tgt=nb;}
    }
  }
  for(k=0;k<=N;k++){
    t=k*DT;
    while(ci<cmds.length&&cmds[ci][0]<=t){var c=cmds[ci++];if(!au){var L=R.filter(function(z){return z.alive&&(c[1]===9||z.w===c[1]);});if(c[2]>0)L.sort(function(a,b){return b.w-a.w;});L.forEach(c[2]>0?go:back);last=t;}}
    /* 땅에 닿거나 2아웃이면 밀리는 주자는 저절로 출발 */
    if(!caught||o0===2){var st=o0===2||fl.t<land||land<.45||au?.08:land;if(k===Math.round(st/DT))R.forEach(function(z){if(z.w&&z.force&&(z.idle||z.tgt<z.fb+1)){z.idle=false;z.tgt=Math.max(z.tgt,z.fb+1);}});}
    if(caught&&!S.got&&t>=tf){S.got=1;out(B,t,0,"fly");R.forEach(function(z){if(!z.alive)return;if(z.p>z.fb+1e-3){z.rt=1;z.q=0;z.wait=Math.max(z.wait,t+(z.p>z.fb+.22?.25:0));z.tgt=z.fb;}else z.tgt=z.p=z.fb;z.idle=false;});}
    if(!H&&!thr&&t>=tf)H={f:fl.f,x:fl.x,z:fl.z,b:null,at:t,rc:fl.f<6?.50:.60};
    if(H&&!caught&&!S.hold){S.hold=1;R.forEach(function(z){if(z.idle){z.idle=false;z.tgt=z.fb;}});}
    if(thr&&t>=thr.e){var p0=bpos(thr.base),bb=thr.base;H={f:thr.c,x:p0[0],z:p0[1],b:bb,at:t,rc:bb===2?(pl.df===2?.44:.66):.40};thr=null;S.ev.push({t:t,k:"in",b:bb});
      R.forEach(function(z){if(z.alive&&(forcedTo(z,bb)&&z.p<bb||z.rt&&z.fb===bb))out(z,t,bb,z.rt?"touch":"force");else if(z.alive&&z.rd>=3&&Math.abs(z.p-bb)<1&&z.p!==Math.round(z.p))out(z,t,bb,"tag");});}
    if(done&&t>=done)break;
    if(au&&k%3===0)think(t);
    /* 주자 움직임 */
    for(i=R.length-1;i>=0;i--){r=R[i];if(!r.alive){r.x.push(r.p);continue;}
      var A2=ahead(r);
      if(A2&&!r.rt&&r.tgt>r.p&&r.tgt<4&&Math.abs(A2.tgt-r.tgt)<.5&&A2.tgt<=r.tgt+.3){if(forcedTo(r,r.tgt)){if((!caught||o0===2)&&A2.tgt<r.tgt+1&&!A2.rt){A2.idle=false;A2.tgt=r.tgt+1;}}else if(A2.p<=r.tgt+.02||A2.tgt<=r.tgt)r.tgt=Math.max(r.fb,r.tgt-1);}
      if(!r.idle&&r.tgt!==r.p&&t>=r.wait){
        var dn=r.tgt>r.p?1:-1;if(r.dir&&r.dir!==dn&&r.p!==Math.round(r.p)){r.wait=t+.28;r.dir=dn;}
        else{r.dir=dn;var np=r.p+dn*r.v*DT;if(A2&&dn>0&&np>A2.p-.05&&A2.p<4)np=Math.max(r.p,Math.min(np,A2.p-.05));if(dn>0?np>=r.tgt:np<=r.tgt){np=r.tgt;r.dir=0;last=Math.max(last,t);}
          /* 태그: 공이 먼저 와 있는 루로 들어가면 아웃 */
          if(H&&H.b!=null&&t-H.at>=.05){var bt=H.b,d0=Math.abs(np-bt);if(d0<.045&&r.p!==bt&&(dn>0?r.p<bt:r.p>bt)){r.p=np;r.x.push(r.p);out(r,t,bt,"tag");continue;}}
          r.p=np;var fb=Math.floor(np+1e-6);if(fb>r.mx)r.mx=fb;
          if(r.p>=4){r.alive=false;r.sc=t;S.ev.push({t:t,k:"run",w:r.w});last=t;}
          if(r.rt&&r.p<=r.fb+1e-6){r.p=r.fb;r.rt=0;r.dir=0;if(r.q){r.q=0;r.tgt=r.fb+1;r.wait=t+.08;}}
        }
      }
      r.x.push(r.p);
    }
    if(done)continue;
    if(H)decide(t);
    var live=R.filter(function(z){return z.alive;}),mvg=live.some(function(z){return !z.idle&&(z.tgt!==z.p||z.rt);});
    if(!mvg&&H&&(H.f<6||H.b!=null)&&t>=tf&&!live.some(function(z){return z.idle;})){if(t-Math.max(last,H.at)>=(au||!live.length?.15:1.15)){done=t;break;}}
  }
  S.T=+(done||SMAX).toFixed(3);S.k=k;
  S.outs=S.outs.slice(0,3-o0);
  /* 점수: 셋째 아웃이 밀어내기(또는 1루 전 타자) 아웃이면 무효, 아니면 그 전에 들어온 점수만 */
  var lo=S.outs[S.outs.length-1],third=lo&&o0+S.outs.length>=3,nor=third&&(lo.ty!=="tag"||lo.p0);
  S.on=[0,0,0];S.sc=[];
  R.forEach(function(z){if(z.sc!=null){if(!nor&&(!third||z.sc<lo.t))S.sc.push(z.w);}else if(z.alive){var e=clamp(Math.floor(z.p+1e-3),z.w?1:0,3);if(z.w===0&&e<1)e=1;while(e>1&&S.on[e-1])e--;S.on[e-1]=z.w+1;}});
  S.runs=S.sc.length;
  return S;
}
/* 결과 이름 붙이기 */
function judge(pl,S){
  var B=S.rn[0],n=S.outs.length,bo=S.outs.filter(function(o){return o.w===0;})[0],nb=Math.min(4,B.mx);
  pl.outs=n;pl.runs=S.runs;pl.on1=S.on;pl.sc=S.sc;pl.dur=+(S.T+.35).toFixed(2);pl.x=0;
  if(pl.fl.fly){pl.r=n>1?"DP":S.runs?"SF":pl.h.la<16&&pl.fl.f<6?"LO":"FO";}
  else if(bo&&bo.p0){pl.r=n>1?"DP":"GO";if(n===1&&pl.bt&&pl.o0<2&&(S.runs||S.rn.some(function(z){return z.w&&z.alive&&z.p>=z.w+.9;})))pl.sb=1;}
  else if(S.outs.some(function(o){return o.ty==="force";})){pl.r=n>1?"DP":"FC";}
  else{pl.r=nb+"B";if(pl.fl.f<6)pl.inf=1;pl.x=n;}                      /* 안타인데 주자가 잡히면 x */
  var last=n?S.outs[n-1].t:0;pl.rv=+(/^[1-4]B$/.test(pl.r)&&!n?Math.max(1.2,Math.min(pl.fl.t+.15,3.4)):pl.r==="SF"?S.rn.reduce(function(a,z){return z.sc!=null?Math.max(a,z.sc):a;},0):last+.05).toFixed(2);
  return pl;
}
/* 스윙 결과. 그라운드 안의 타구면 pl.fl 이 있고, 자동 주루면 끝까지 계산해 둠. 수동이면 live 로 남겨 지시를 받음 */
function resolve(g,pit,sw,seed){
  var pl={n:g.n,r:"",mv:[],outs:0,runs:0,seed:seed,sw:sw?{dt:+(+sw.dt).toFixed(3),x:+(+sw.x).toFixed(3),y:+(+sw.y).toFixed(3),pw:sw.pw}:null},ba=batA(g);
  if(!sw){pl.r=isStrike(pit)?"S":"B";pl.dur=1.25;return pl;}
  var c=contact(pit,sw,seed,ba);
  if(!c.hit){pl.r="W";pl.late=c.late;pl.off=c.off;pl.dur=1.35;return pl;}
  if(sw.pw===2){pl.bt=1;pl.sw.dt=0;}
  pl.h={ev:c.ev,la:c.la,sp:c.sp,bx:c.bx,by:c.by};pl.q=c.q;pl.pf=c.pf;
  var F=flight(pl.h,9.5),fl=field(F,pl.bt,g.df),L=F.land>0?F.P[F.land]:F.P[F.P.length-1],ld=Math.atan2(L[0],-L[2])*180/Math.PI,foul,i;
  if(F.over>=0&&(F.land<0||F.over<=F.land)){var o=F.P[F.over];foul=Math.abs(Math.atan2(o[0],-o[2])*180/Math.PI)>45;}
  else foul=Math.abs(ld)>45.2||(F.land>0&&Math.hypot(L[0],L[2])<20&&Math.abs(c.sp)>45);
  pl.dist=Math.round(Math.hypot(L[0],L[2]));
  if(foul){
    if(fl&&fl.fly&&fl.t>1.1){pl.r="FO";pl.fl=pack(fl);pl.outs=1;pl.foul=1;pl.dur=fl.t+1.6;return pl;}
    pl.r="F";pl.foul=1;pl.dur=Math.min(2.9,Math.max(1.5,(F.land>0?F.land*DT:2.4)+.5));return pl;
  }
  if(F.over>=0&&(F.land<0||F.over<=F.land)){
    pl.r="HR";pl.dist=Math.round(carry(pl.h));for(i=2;i>=0;i--)if(g.on[i])pl.mv.push([i,3]);pl.mv.push([-1,3]);pl.runs=pl.mv.length;pl.dur=Math.max(6.6,F.over*DT+4);return pl;
  }
  if(!fl){fl={f:c.sp<-15?6:c.sp>15?8:7,t:F.P.length*DT-.2,i:F.P.length-12,x:F.P[F.P.length-12][0],z:F.P[F.P.length-12][2],y:.05,fly:false};}
  pl.fl=pack(fl);pl.o0=g.outs;pl.on0=g.on.slice();pl.au=sw.m?0:1;pl.cmds=[];
  pl.df=g.df||0;pl.sv=[runV(g,g.lu[batSeat(g)][g.up[batSeat(g)]%9])];pl.jp=[];pl.jg=[];
  for(i=0;i<3;i++){pl.sv.push(g.on[i]?runV(g,g.on[i]-1):7.6);pl.jg.push(g.stl[i]&&g.on[i]?1:0);pl.jp.push(+Math.min(.62,(leadM(g,i)+(pl.jg[i]?pl.sv[i+1]*Math.max(0,pit.T+jump(g,i)-.25):0))/BASE).toFixed(3));}
  if(fl.fly&&fl.f<6&&!pl.bt&&g.outs<2&&g.on[0]&&g.on[1]&&c.la>=32&&fl.t>2.2)pl.iff=1;
  if(pl.au)judge(pl,simPlay(pl));else{pl.live=1;pl.r="IP";pl.dur=1;}
  return pl;
}
function pack(f){return {f:f.f,t:+f.t.toFixed(3),x:+f.x.toFixed(2),z:+f.z.toFixed(2),y:+f.y.toFixed(2),fly:f.fly?1:0};}
function carry(h){var F=flight0(h);return F;}
/* 담이 없다고 치고 떨어질 곳까지의 거리(홈런 비거리) */
function flight0(h){
  var a=h.la*Math.PI/180,vx=h.ev*Math.cos(a),vy=h.ev*Math.sin(a),x=0,y=h.by||.8,H=DT/2;
  for(var i=0;i<1600;i++){var v=Math.hypot(vx,vy),k=.0052*v;vx-=vx*k*H;vy-=(vy*k+9.81-(.052*v*Math.max(0,Math.cos(a))*(h.la>8?1:0)))*H;x+=vx*H;y+=vy*H;if(y<0)break;}
  return x;
}

/* ── 선수 ── 이름은 모두 지어낸 별명(실존 선수·구단과 무관). h 던지고 치는 손, c 맞히기, p 힘, s 발 (1~5)
   투수: v 빠르기, c 제구(작을수록 좋음), st 체력(3이닝 경기에서 던질 수 있는 공), k 던질 줄 아는 공 */
function bt(n,h,c,p,s){return {n:n,h:h,c:c,p:p,s:s};}
function pt(n,h,v,c,st,k){return {n:n,h:h,v:v,c:c,st:st,k:k};}
var TEAM=[
  {bat:[bt("번개","L",4,1,5),bt("너울","R",4,2,4),bt("솔개","L",5,3,3),bt("바위","R",3,5,1),bt("한결","R",4,3,2),bt("우직","L",2,4,2),bt("새벽","R",3,3,3),bt("차돌","R",2,3,2),bt("나루","L",3,1,4),
    bt("노을","L",4,3,2),bt("방울","R",5,1,3),bt("곰돌","R",2,5,1),bt("단비","L",3,2,5)],
   pit:[pt("서리","R",1,.95,33,["fast","slider","curve","change","fork"]),pt("가람","L",-2,.85,24,["fast","slider","curve","change"]),pt("벼락","R",5,1.2,13,["fast","slider","fork"]),pt("물결","L",0,1,14,["fast","slider","change"]),pt("고요","R",-4,.72,15,["fast","curve","change","fork"])]},
  {bat:[bt("돌풍","R",4,1,5),bt("두레","L",4,2,4),bt("여울","R",5,3,3),bt("망치","L",3,5,1),bt("불꽃","R",4,3,2),bt("듬직","R",2,4,2),bt("맑음","L",3,3,3),bt("재빛","R",2,3,2),bt("해솔","R",3,1,4),
    bt("산들","R",4,3,2),bt("도담","L",5,1,3),bt("우레","L",2,5,1),bt("미르","R",3,2,5)],
   pit:[pt("성에","R",1,.95,33,["fast","slider","curve","change","fork"]),pt("해일","L",-2,.85,24,["fast","slider","curve","change"]),pt("화살","R",5,1.2,13,["fast","slider","fork"]),pt("달무리","L",0,1,14,["fast","slider","change"]),pt("이슬","R",-4,.72,15,["fast","curve","change","fork"])]}];
var KEYCOST={fast:1,slider:1.1,curve:1.05,change:.9,fork:1.3};
/* ── 경기 ── 자리 0 = 홈팀(나중 공격), 1 = 원정팀(먼저 공격). on[i] 는 0 또는 (선수 번호 + 1) */
var CAP=8;   /* 한 이닝에 8점이면 공격이 바뀜(일방적인 이닝이 끝없이 이어지지 않게) */
function st0(){return {h:0,hr:0,k:0,bb:0,ab:0,ev:0,ds:0,tb:0,pc:0,dp:0,rbi:0,sb:0,cs:0,hb:0};}
function newGame(players,o){
  var inn=o.inn||3,m=inn===1?.5:inn===5?1.6:1;
  function sta(s){return TEAM[s].pit.map(function(p){return Math.round(p.st*m);});}
  return {P:players.map(function(p){return {id:p.id,name:p.name,bot:p.bot||0};}),inn:inn,spd:o.spd||2,i:1,half:0,sc:[0,0],ln:[[],[0]],outs:0,b:0,s:0,on:[0,0,0],n:1,ph:"pitch",pit:null,play:null,hr:0,st:[st0(),st0()],over:false,win:-1,ch:0,wk:0,mode:"i"+inn,
    lu:[[0,1,2,3,4,5,6,7,8],[0,1,2,3,4,5,6,7,8]],up:[0,0],bu:[[0,0,0,0],[0,0,0,0]],pi:[0,0],pu:[[1,0,0,0,0],[1,0,0,0,0]],sta:[sta(0),sta(1)],sm:[sta(0),sta(1)],
    stl:[0,0,0],lead:1,pk:0,tm:-1,seq:[],df:0};
}
function batSeat(g){return g.half===0?1:0;}
function pitSeat(g){return g.half===0?0:1;}
function batter(g){var s=batSeat(g);return TEAM[s].bat[g.lu[s][g.up[s]%9]];}
function pitcherOf(g){var s=pitSeat(g);return TEAM[s].pit[g.pi[s]];}
function runner(g,i){return g.on[i]?TEAM[batSeat(g)].bat[g.on[i]-1]:null;}
function staLeft(g,s){return clamp(g.sta[s][g.pi[s]]/g.sm[s][g.pi[s]],0,1);}
function tired(g,s){return clamp((.42-staLeft(g,s))/.42,0,1);}
function runV(g,id){return +(7.16+.27*(TEAM[batSeat(g)].bat[id].s-1)).toFixed(2);}
/* 타자 능력: 같은 손 투수에게는 조금 약하고 다른 손에게는 조금 강함 */
function batA(g){var b=batter(g),same=b.h===pitcherOf(g).h;return {c:.94+.03*(b.c-1)+(same?-.02:.03),p:(b.p-3)*1.05,l:b.h==="L"?1:0};}
/* ── 도루 ── 리드(미터), 출발(공을 놓기 전 몇 초에 뛰기 시작하나) */
function leadM(g,i){return [2.3,3.1,4.0][g.lead]+(i===1?1.3:0);}
function jump(g,i){var r=rnd(((g.n*7919+i*31+(+String(g.gs||1).slice(-6)||1))>>>0));return .36+gauss(r)*.05-(g.pk?.10:0)-(pitcherOf(g).h==="L"&&i===0?.08:0);}
function canSteal(g,i){return i<2&&!!g.on[i]&&(!g.on[i+1]||(i===0&&!!g.stl[1]));}
function throwIt(g,a,seed){
  if(g.over||g.ph!=="pitch"||g.tm===batSeat(g)) return false;
  var s=pitSeat(g),P=pitcherOf(g),k=P.k.indexOf(a.k)<0?"fast":a.k;
  g.pit=makePitch(k,+a.x||0,+a.y||.8,clamp(+a.q||0,-1,1),seed,g.spd,{l:P.h==="L"?1:0,v:P.v,c:P.c,tr:tired(g,s)});
  if(!g.seq)g.seq=[];var mx=mixOf(g.seq,k);if(mx)g.pit.mx=mx;g.seq.push(k);if(g.seq.length>6)g.seq.shift();
  if(a.lv)g.pit.T=+(g.pit.T*(a.lv===1?1.14:a.lv===3?.95:1)).toFixed(3);
  g.sta[s][g.pi[s]]=+(g.sta[s][g.pi[s]]-KEYCOST[k]).toFixed(1);
  for(var i=2;i>=0;i--)if(g.stl[i]&&!canSteal(g,i))g.stl[i]=0;
  g.gs=seed%1000003;g.st[s].pc++;g.tm=-1;g.ph="fly";g.play=null;return true;
}
function swingIt(g,sw,seed){
  if(g.over||g.ph!=="fly") return false;
  if(sw){var pw=sw.pw===2?2:sw.pw?1:0;sw={dt:clamp(+sw.dt||0,-3,3),x:clamp(+sw.x||0,-1.2,1.2),y:clamp(+sw.y||0,-.2,2),pw:pw,m:sw.m?1:0};}
  var p=resolve(g,g.pit,sw,seed),st=g.stl[0]||g.stl[1];
  if(/^[SWB]$/.test(p.r))loose(g,p,seed);
  g.play=p;
  if(p.live){g.ph="run";return true;}
  /* 공이 포수에게 갔고 주자가 뛰었으면 도루 승부 */
  if(st&&/^[SWB]$/.test(p.r)&&!p.wp&&!p.nk&&!(p.r!=="B"&&g.s===2&&g.outs===2)){
    if(p.r==="B"&&g.b===3){var ok=g.stl[0]?(g.stl[1]?0:1):0;if(ok)st=0;else if(!g.on[0]&&g.stl[1]){}else st=0;}
    if(st){p.stl=[g.stl[0]&&g.on[0]?1:0,g.stl[1]&&g.on[1]?1:0];p.ld=[leadM(g,0),leadM(g,1)];p.jm=[+jump(g,0).toFixed(3),+jump(g,1).toFixed(3)];p.sv=[0,g.on[0]?runV(g,g.on[0]-1):0,g.on[1]?runV(g,g.on[1]-1):0];p.live=2;g.ph="steal";return true;}
  }
  finish(g,p);return true;
}
/* 치지 않은 공이 빗나갔을 때: 몸에 맞는 공(hb), 낫아웃(nk), 폭투(wp).
   낫아웃은 셋째 스트라이크를 포수가 못 잡고 1루가 비었거나 2아웃일 때. 가까이 떨어지면(near) 1루 송구로 잡고, 멀리 빠지면 발 승부 */
function loose(g,p,seed){
  var r=rnd(seed^0x3c6ef372),q=g.pit,L=batter(g).h==="L",ix=q.x*(L?1:-1),u=r(),far=r()<.55,w=r(),i;
  if(p.r==="B"&&ix>.46&&q.y>.15&&q.y<1.6&&u<clamp((ix-.44)/.14,0,.9)){p.r="HB";p.dur=2.9;return;}
  var bad=Math.max(0,.36-q.y)*.75+Math.max(0,Math.abs(q.x)-.42)*.5;
  var third=p.r!=="B"&&g.s===2,can=third&&(!g.on[0]||g.outs===2),any=g.on[0]||g.on[1]||g.on[2],drop=bad*2.4+Math.max(0,.46-q.y)*.9;
  if(can&&u<drop){
    var tg=far?1.7+w*1.5:.9+w*.5,tb=tg+(far?.55:.45)+(BASE+(far?9:2))/33,run=.55+BASE/runV(g,g.lu[batSeat(g)][g.up[batSeat(g)]%9]);
    p.nk={far:far?1:0,tg:+tg.toFixed(2),tb:+tb.toFixed(2),run:+run.toFixed(2),out:tb<run?1:0};
    p.dur=+(Math.max(tb,run)+1.3).toFixed(2);
    if(p.nk.out&&g.outs===2)return;
    if(far)adv(g,p);if(!p.nk.out)p.mv.push([-1,0]);
  }else if(any&&u<bad&&!(p.r==="B"&&g.b===3)){p.wp=1;adv(g,p);p.dur=3.9;}
}
/* 포수가 공을 잡은 뒤 rt 초 만에 던짐. 앞선 주자를 노림 */
var CATCH=.12,THR=30;
function stealTimes(g,p,rt){
  var i=p.stl[1]?1:0,b=i+2,bp=bpos(b),D=Math.hypot(bp[0],bp[1]-1.4),low=g.pit.y<.45?.10:0;
  return {i:i,b:b,ball:g.pit.T+CATCH+.38+low+rt+D/THR,run:(BASE-p.ld[i])/p.sv[i+1]+.25-p.jm[i]};
}
function csIt(g,rt){
  var p=g.play;if(g.over||g.ph!=="steal"||!p||p.live!==2) return false;
  rt=clamp(+rt||0,0,1.6);if(rt<.06)rt=.55;                             /* 공이 오기 전에 누르면 더듬음 */
  var T=stealTimes(g,p,rt),out=T.ball+.10<T.run,j;p.live=0;p.cs={t0:+g.pit.T.toFixed(3),b:T.b,i:T.i,rt:+rt.toFixed(3),ball:+T.ball.toFixed(2),run:+T.run.toFixed(2),out:out?1:0};
  for(j=1;j>=0;j--)if(p.stl[j]&&!(out&&j===T.i))p.mv.push([j,j+1]);
  p.dur=+(Math.max(T.ball,T.run)-g.pit.T+1.5).toFixed(2);finish(g,p);return true;
}
/* 수동 주루: 지시를 더하거나(cmd), 다 끝났으면 마무리(done) */
function runCmd(g,c){var p=g.play;if(g.ph!=="run"||!p||p.live!==1||!Array.isArray(c)||p.cmds.length>60)return false;var t=clamp(+c[0]||0,0,SMAX),w=[0,1,2,3,9].indexOf(c[1])<0?9:c[1],l=p.cmds[p.cmds.length-1];if(l&&l[0]>t)t=l[0];p.cmds.push([+t.toFixed(3),w,c[2]<0?-1:1]);return true;}
function runDone(g,cm){
  var p=g.play;if(g.ph!=="run"||!p||p.live!==1)return false;
  if(Array.isArray(cm)&&cm.length>=p.cmds.length&&cm.length<=61){p.cmds=[];cm.forEach(function(c){runCmd(g,c);});}
  p.live=0;judge(p,simPlay(p));finish(g,p);return true;
}
/* ── 견제 ── b: 0 1루, 1 2루, 2 3루. 한 타석에 두 번까지는 자유, 세 번째에 못 잡으면 보크 */
function pickIt(g,b,seed){
  if(g.over||g.ph!=="pitch"||!g.on[b]||g.tm===batSeat(g)) return false;
  var r=rnd(seed^0x2545F491),P=pitcherOf(g),L=P.h==="L",c=[.012,.035,.11][g.lead]*(b===0?(L?1.9:1):b===1?.75:.6)*(g.stl[b]?3.4:1)*(1.25-.1*runner(g,b).s),s=pitSeat(g),u=r(),p;
  g.pk++;g.sta[s][g.pi[s]]=+(g.sta[s][g.pi[s]]-.5).toFixed(1);
  p={n:g.n,r:"PK",pb:b,mv:[],outs:0,runs:0,seed:seed,dur:2.3,pn:g.pk};
  if(u<c){p.outs=1;p.x0=b+1;g.st[s].pko=(g.st[s].pko||0)+1;}
  else if(g.pk>=3){p.bk=1;adv(g,p);}
  else if(u>.985){p.er=1;adv(g,p);p.dur=3.2;}
  g.gs=seed%1000003;g.play=p;finish(g,p);return true;
}
function adv(g,p){for(var i=2;i>=0;i--)if(g.on[i]){p.mv.push([i,i+1]);if(i===2)p.runs=1;}}
/* ── 작전 ── 수비: 투수 교체, 수비 위치, 고의4구. 공격: 도루 지시, 리드, 대타. 잠깐 타임(tm): 고르는 동안 투수가 못 던짐 */
function subP(g,k){var s=pitSeat(g);if(g.over||g.ph!=="pitch"||!(k>=0&&k<5)||g.pu[s][k]||k===g.pi[s])return false;g.pi[s]=k;g.pu[s][k]=1;g.seq=[];g.nw=1;return true;}
function subB(g,k){var s=batSeat(g);if(g.over||g.ph!=="pitch"||!(k>=0&&k<4)||g.bu[s][k])return false;g.bu[s][k]=1;g.lu[s][g.up[s]%9]=9+k;g.seq=[];g.tm=-1;g.nw=2;return true;}
function setDef(g,k){if(g.over||g.ph!=="pitch"||!(k>=0&&k<4)||(g.df||0)===k)return false;g.df=k|0;return true;}
function walkIt(g){if(g.over||g.ph!=="pitch"||g.tm===batSeat(g))return false;finish(g,{n:g.n,r:"BB",ib:1,mv:[],outs:0,runs:0,seed:0,dur:2.9});return true;}
function orders(g,a){
  if(g.over||g.ph!=="pitch")return false;var ch=false,i;
  if(Array.isArray(a.stl)){var o=g.stl.slice();g.stl=[a.stl[0]?1:0,a.stl[1]?1:0,0];for(i=1;i>=0;i--)if(g.stl[i]&&!canSteal(g,i))g.stl[i]=0;ch=o.join()!==g.stl.join();}
  if(a.lead===0||a.lead===1||a.lead===2){if(g.lead!==a.lead)ch=true;g.lead=a.lead;}
  return ch;
}
function timeOut(g,on){if(g.over||g.ph!=="pitch")return false;var v=on?batSeat(g):-1;if(g.tm===v||on&&g.tn===g.n)return false;g.tm=v;if(on)g.tn=g.n;return true;}
function finish(g,p){apply(g,p);g.play=p;g.ph="show";}
function apply(g,p){
  var bs=batSeat(g),B=g.st[bs],A=g.st[1-bs],end=false,on,id=g.lu[bs][g.up[bs]%9]+1,o0=g.on.slice(),i;
  p.bs=bs;p.o0=g.outs;p.b0=g.b;p.s0=g.s;p.on0=o0;p.sc0=g.sc.slice();p.bi=id-1;
  if(p.h){B.ev=Math.max(B.ev,Math.round(p.h.ev*3.6*1.02));}
  function moves(){on=g.on.slice();p.mv.forEach(function(m){if(m[0]>=0)on[m[0]]=0;});if(p.x0)on[p.x0-1]=0;p.mv.forEach(function(m){if(m[1]<3)on[m[1]]=m[0]<0?id:o0[m[0]];});g.on=on;}
  if(p.r==="PK"){moves();}
  else if(p.r==="HB"||p.ib){end=true;if(p.ib)B.bb++;else B.hb++;walk(g,p,id);}
  else if(/^[BSW]$/.test(p.r)){
    if(p.r==="B"){g.b++;if(g.b>=4){p.r="BB";B.bb++;}}
    else{g.s++;if(g.s>=3){p.k=1;p.outs=p.nk&&!p.nk.out?0:1;A.k++;B.ab++;end=true;}}
    if(p.wp||p.nk)moves();
    if(p.cs){if(p.cs.out){p.x0=p.cs.i+1;p.outs++;A.cs++;}p.mv.forEach(function(){B.sb++;});moves();}
    if(p.r==="BB"){end=true;walk(g,p,id);}
  }
  else if(p.r==="F"){if(g.s<2)g.s++;else if(p.bt){p.k=1;p.outs=1;A.k++;B.ab++;end=true;}}
  else{
    end=true;if(p.r!=="SF"&&!p.sb)B.ab++;
    var nb={"1B":1,"2B":2,"3B":3,"4B":4,HR:4}[p.r]||0;
    if(nb){B.h++;B.tb+=nb;if(nb===4){B.hr++;B.ds=Math.max(B.ds,p.dist);}}
    if(p.r==="DP")A.dp++;
    if(p.on1){g.on=p.on1.map(function(w){return !w?0:w===1?id:o0[w-2];});}
    else if(p.r==="HR")g.on=[0,0,0];
  }
  if(p.runs){g.sc[bs]+=p.runs;B.rbi+=p.runs;var L=g.ln[bs];L[L.length-1]+=p.runs;}
  g.outs+=p.outs;if(end){g.b=0;g.s=0;g.pk=0;g.seq=[];g.up[bs]++;}
  g.stl=[0,0,0];p.end=end?1:0;
  /* 끝내기 / 이닝 바뀜 / 끝 */
  var last=g.i>=g.inn,lead0=g.sc[0]-g.sc[1];
  p.chg=0;p.fin=0;
  if(g.half===1&&last&&lead0>0){p.fin=1;g.wk=1;}
  else if(g.outs>=3||g.ln[bs][g.ln[bs].length-1]>=CAP){
    p.chg=1;
    if(g.half===0&&last&&lead0>0)p.fin=1;                             /* 홈팀이 이기고 있으면 말 공격 없음 */
    else if(g.half===1&&last&&lead0<0)p.fin=1;
    else if(g.half===1&&last&&lead0===0&&g.i>=g.inn+2)p.fin=1;        /* 연장 두 이닝까지 비기면 무승부 */
  }
  if(p.end)p.dur+=.5;if(p.chg&&!p.fin)p.dur+=1.7;if(p.fin)p.dur+=.8;
  p.dur=+p.dur.toFixed(2);
}
function walk(g,p,id){
  var on=g.on,w=[];
  if(on[0]&&on[1]&&on[2]){w.push([2,3]);p.runs=1;}
  if(on[0]&&on[1])w.push([1,2]);if(on[0])w.push([0,1]);w.push([-1,0]);
  if(on[0]&&on[1])on[2]=on[1];if(on[0])on[1]=on[0];on[0]=id;if(!p.cs)p.mv=w;p.dur=Math.max(p.dur||0,2.9);
}
/* 결과를 다 보여 준 뒤 다음 공으로 */
function next(g){
  if(g.ph!=="show"||g.over) return false;
  var p=g.play;
  if(p.fin){g.over=true;g.ph="over";g.win=g.sc[0]>g.sc[1]?0:g.sc[1]>g.sc[0]?1:-1;return true;}
  if(p.chg){g.outs=0;g.b=0;g.s=0;g.on=[0,0,0];g.pk=0;g.lead=1;g.df=0;g.seq=[];if(g.half===0){g.half=1;if(g.ln[0].length<g.i)g.ln[0].push(0);}else{g.half=0;g.i++;g.ln[1].push(0);}
    if(g.i>g.inn){var s=batSeat(g);g.on=[0,g.lu[s][(g.up[s]+8)%9]+1,0];}       /* 연장은 앞 타자가 2루에서 시작 */
  }
  g.stl=[0,0,0];g.tm=-1;g.n++;g.ph="pitch";g.pit=null;return true;
}
function ranking(g){var a=[0,1].map(function(s){return {s:s,p:g.sc[s],rank:1};});if(a[0].p<a[1].p)a.reverse();if(a[1].p<a[0].p)a[1].rank=2;return a;}

/* 같은 씨앗이면 누구 기기에서나 같은 결과: 친 사람은 서버 왕복을 기다리지 않고 바로 봄 */
function seedOf(gid,n,k){return ((+String(gid).slice(-9)||1)*31+n*7919+(k||0)*104729)>>>0;}
function preview(g,sw,seed){var c=JSON.parse(JSON.stringify(g));return swingIt(c,sw,seed)?c.play:null;}
/* 맞은 뒤 몇 초에 결과를 알려 줄지(점수판·글자) */
function reveal(p){
  if(p.r==="PK") return p.er||p.bk?1.1:.95;
  if(p.nk) return +(Math.min(p.nk.tb,p.nk.run)+.15).toFixed(2);if(p.wp) return .8;
  if(p.cs) return +(Math.max(p.cs.ball,p.cs.run)+.12-p.cs.t0).toFixed(2);
  if(!p.h) return .16;if(p.r==="HR"){var F=flight(p.h,9);return +(F.over*DT+.1).toFixed(2);}
  if(p.r==="F") return .7;if(p.foul) return p.fl.t+.1;
  return p.rv||1.2;
}

/* ── 봇 ── 1 쉬움, 2 보통, 3 어려움 */
function botPitch(g,lv,r){
  r=r||Math.random;var K=pitcherOf(g).k,u=r(),k=u<.40?"fast":u<.58?"slider":u<.72?"change":u<.87?"curve":"fork",w=lv===1?.26:lv===2?.36:.42,x,y,l=pitcherOf(g).h==="L"?-1:1;
  if(K.indexOf(k)<0)k=K[Math.floor(r()*K.length)];
  if(lv>1&&g.seq&&mixOf(g.seq,k)>0&&r()<(lv===2?.55:.85)){var o=K.filter(function(x){return x!==k;});k=o[Math.floor(r()*o.length)];}   /* 같은 공을 잇따라 던지지 않으려 함 */
  if(g.b>=3)w*=.45;if(g.s===2&&g.b<3)w+=.16;
  if(r()<w){                                                          /* 유인구: 존 살짝 밖 */
    if(r()<.55){x=(r()<.5?-1:1)*(.29+r()*.13);y=.55+r()*.5;}else{x=(r()-.5)*.4;y=r()<.72?.40-r()*.14:1.17+r()*.12;}
  }else if(lv===1){x=(r()-.5)*.30;y=.62+r()*.34;}
  else{x=(r()<.5?-1:1)*(.05+r()*.16);y=r()<.5?.54+r()*.14:.86+r()*.18;}
  return {k:k,x:x*l,y:y,q:gauss(r)*(lv===1?.5:lv===2?.34:.22),lv:lv};
}
function botSwing(g,lv,r){
  r=r||Math.random;var p=g.pit,st=isStrike(p),hard=(p.k==="fast"?0:.35)+(p.y<.45?.25:0),dist=Math.max(Math.abs(p.x)-ZONE.hw,ZONE.lo-p.y,p.y-ZONE.hi,0),B=batter(g),lead=g.sc[batSeat(g)]-g.sc[pitSeat(g)];
  /* 번트: 주자가 1루(또는 1·2루)이고 힘이 약한 타자일 때 가끔 */
  if(lv>1&&g.on[0]&&!g.on[2]&&g.outs===0&&g.s<2&&B.p<=2&&Math.abs(lead)<=2&&st&&g.gs%100<34)return {dt:0,x:p.x+gauss(r)*.09,y:p.y+gauss(r)*.055,pw:2};
  if(g.stl[0]&&r()<.35&&g.s<2)return null;                             /* 도루 도와주기 */
  var chase=(lv===1?.55:lv===2?.46:.36)*(g.s===2?1.35:1)*Math.max(0,1-dist/(lv===1?.42:.30)),go=st?(lv===1?.70:lv===2?.77:.80)+(g.s===2?.15:0)-(g.b===3&&g.s<2?.22:0):chase;
  if(r()>go) return null;
  var sa=(lv===1?.108:lv===2?.092:.080)*(1+hard*.8)*(p.h?.6:1),sm=(lv===1?.054:lv===2?.044:.037)*(1+hard*.6);
  return {dt:gauss(r)*sm+(p.k==="change"||p.k==="curve"?-.016:p.k==="fast"?.008:0),x:p.x+gauss(r)*sa*1.25,y:p.y+gauss(r)*sa*.80,pw:r()<(g.s<2?.28:.10)?1:0};
}
/* 공 하나 앞에서 봇 감독이 낼 작전(없으면 null). side: "pit" 수비, "bat" 공격 */
function botOrder(g,lv,side,r){
  r=r||Math.random;var s,i;
  if(side==="pit"){
    s=pitSeat(g);
    if(staLeft(g,s)<(lv===1?.02:lv===2?.10:.18)&&g.b+g.s===0){
      var L=batter(g).h,best=-1,bv=-9;for(i=0;i<5;i++)if(!g.pu[s][i]){var v=(TEAM[s].pit[i].h===L?1:0)+r()*1.2+(i===2&&g.i>=g.inn?1.2:0);if(v>bv){bv=v;best=i;}}
      if(best>=0)return {t:"subp",k:best};
    }
    if(lv>1&&!g.on[0]&&(g.on[1]||g.on[2])&&g.i>=g.inn&&g.b+g.s===0&&g.outs>0&&Math.abs(g.sc[s]-g.sc[1-s])<=1&&strong(batter(g))&&r()<.6)return {t:"ibb"};
    if(g.on[0]&&!g.on[1]&&g.pk<2&&r()<[0,.03,.07,.10][lv]*(runner(g,0).s>=4?2:1)*(g.lead===2?1.8:1))return {t:"pick",b:0};
    return null;
  }
  s=batSeat(g);var late=g.i>=g.inn,df=g.sc[s]-g.sc[1-s];
  if(lv>1&&late&&g.b+g.s===0&&df<=0){
    var B=batter(g),ph=pitcherOf(g).h,c=B.c+B.p-(B.h===ph?.6:0),bi=-1,bb=c+1;
    if(!(g.up[s]%9<5&&lv<3))for(i=0;i<4;i++)if(!g.bu[s][i]){var q=TEAM[s].bat[9+i],e=q.c+q.p-(q.h===ph?.6:0);if(e>bb){bb=e;bi=i;}}
    if(bi>=0&&r()<.7)return {t:"subb",k:bi};
  }
  var a={t:"ord",stl:[0,0,0],lead:1};
  if(g.on[0]&&!g.on[1]){var sp=runner(g,0).s;a.lead=sp>=4?2:1;if(g.outs<3&&g.pk<2&&r()<[0,.03,.05,.07][lv]*(sp-2))a.stl[0]=1;}
  else if(g.on[1]&&!g.on[2]&&runner(g,1).s>=5&&r()<.02*lv)a.stl[1]=1;
  return a.lead!==g.lead||a.stl[0]||a.stl[1]?a:null;
}
/* 봇 감독의 수비 위치 */
function botDef(g,lv){
  if(lv<2)return 0;var s=pitSeat(g),late=g.i>=g.inn,df=g.sc[s]-g.sc[1-s],B=batter(g);
  if(g.on[2]&&g.outs<2&&late&&df<=1&&df>=-1)return 1;
  if(g.on[0]&&g.outs===0&&!g.on[2]&&B.p<=2&&lv>2)return 1;
  if(g.on[0]&&g.outs<2)return 2;
  return B.p>=4?3:0;
}
function strong(b){return b.c+b.p>=8;}
/* ── 상황 도움말 ── 지금 가장 도움이 될 야구 상식 한 줄. side "pit" 던지는 쪽, "bat" 치는 쪽 */
function tip(g,side){
  var B=batter(g),P=pitcherOf(g),o=g.on,q=g.seq||[],l=q[q.length-1],two=q.length>1&&q[q.length-2]===l,same=B.h===P.h,tr=tired(g,pitSeat(g))>.3;
  if(side==="pit"){
    if(two)return "같은 공이 이어지면 눈에 익어요. 다른 공을 섞어 보세요";
    if(g.b===3)return "3볼이에요. 하나만 더 빠지면 타자가 걸어 나가요";
    if(o[2]&&g.outs<2)return "3루 주자가 있어요. 전진 수비를 하면 땅볼 때 홈에서 잡기 쉬워요";
    if(tr)return "투수가 지쳤어요. 바꿔 줄 때예요";
    if(g.s===2)return "2스트라이크예요. 낮게 떨어지는 공으로 헛스윙을 노려 보세요";
    if(!o[0]&&(o[1]||o[2])&&strong(B))return "1루가 비었어요. 강한 타자는 고의4구로 거르는 방법도 있어요";
    if(o[0]&&g.outs<2)return "땅볼이면 한 번에 둘을 잡을 수 있어요. 병살 수비가 어울려요";
    if(l==="fast")return "빠른 공 다음의 느린 공은 타이밍을 뺏어요";
    if(B.p>=4)return "힘이 센 타자예요. 깊은 수비가 장타를 줄여 줘요";
    if(g.outs===2)return "2아웃이에요. 타자만 잡으면 이닝이 끝나요";
    return "빠르기가 다른 공을 섞으면 타자가 헷갈려요";
  }
  if(g.b===3&&g.s<2)return "3볼이에요. 하나만 더 빠지면 걸어 나가니 좋은 공만 치세요";
  if(g.s===2)return "2스트라이크예요. 비슷한 공은 휘둘러서 삼진을 피하세요";
  if(two)return "투수가 같은 공을 던지고 있어요. 다음도 같은 공이면 맞히기 쉬워요";
  if(o[2]&&g.outs<2)return "외야로 뜬공만 보내도 3루 주자가 들어올 수 있어요(희생플라이)";
  if(o[0]&&!o[1]&&!o[2]&&g.outs===0&&B.p<=2)return "번트로 주자를 2루에 보내기 좋은 때예요";
  if(o[0]&&!o[1]&&g.outs<3&&runner(g,0).s>=4)return "1루 주자가 발이 빨라요. 도루를 노려 볼 만해요";
  if(o[0]&&g.outs<2)return "땅볼이면 둘 다 잡힐 수 있어요. 공을 띄워 보세요";
  if(g.outs===2&&(o[0]||o[1]||o[2]))return "2아웃이라 주자는 치는 순간 바로 뛰어요";
  if(o[1])return "2루 주자는 안타 하나로 홈까지 올 수 있어요";
  if(tr)return "투수가 지쳤어요. 가운데로 몰리는 공을 노리세요";
  if(l==="fast")return "빠른 공 다음에는 느린 공이 자주 와요. 서두르지 마세요";
  return same?"투수와 같은 손이라 조금 불리해요. 대타도 방법이에요":"투수와 다른 손이라 조금 유리해요";
}
function botCatch(lv,r){r=r||Math.random;return clamp((lv===1?.52:lv===2?.40:.31)+gauss(r)*.09,.12,1.2);}
root.BB={PT:PT,KEYS:KEYS,ZONE:ZONE,MOUND:MOUND,REL:REL,BR:BR,FLD:FLD,BS:BS,BASE:BASE,RUN1:RUN1,RUNB:RUNB,DT:DT,CAP:CAP,TEAM:TEAM,CATCH:CATCH,fence:fence,rnd:rnd,makePitch:makePitch,pitchPos:pitchPos,isStrike:isStrike,contact:contact,flight:flight,field:field,bpos:bpos,
  newGame:newGame,batSeat:batSeat,pitSeat:pitSeat,batter:batter,pitcherOf:pitcherOf,runner:runner,staLeft:staLeft,tired:tired,canSteal:canSteal,leadM:leadM,jump:jump,runV:runV,throwIt:throwIt,swingIt:swingIt,csIt:csIt,runCmd:runCmd,runDone:runDone,pickIt:pickIt,subP:subP,subB:subB,orders:orders,timeOut:timeOut,simPlay:simPlay,
  next:next,ranking:ranking,seedOf:seedOf,preview:preview,reveal:reveal,botPitch:botPitch,botSwing:botSwing,botOrder:botOrder,botCatch:botCatch,botDef:botDef,setDef:setDef,walkIt:walkIt,mixOf:mixOf,tip:tip,fld:fld,DEFN:DEFN};
})(typeof window!=="undefined"?window:globalThis);
