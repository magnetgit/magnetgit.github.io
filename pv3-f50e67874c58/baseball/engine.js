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
var BS=[[BASE*C45,BASE*C45],[0,BASE*2*C45],[-BASE*C45,BASE*C45],[0,0]];   /* 1·2·3루, 홈 [x, 앞쪽] */
var RUN1=4.25,RUNB=3.55;                                              /* 1루까지, 그 뒤 한 루마다 */
function rnd(seed){var s=(seed>>>0)||1;return function(){s=(s+0x6D2B79F5)>>>0;var t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
function gauss(r){return Math.sqrt(-2*Math.log(Math.max(1e-9,r())))*Math.cos(6.283185*r());}
function clamp(v,a,b){return v<a?a:v>b?b:v;}
/* 가운데(2루 쪽)에서 잰 각도(도)마다 담까지 거리. 블렌더 야구장과 같은 식 */
function fence(deg){var a=Math.abs(deg);return a<=45?100+21*Math.cos(a*2*Math.PI/180):20+80*Math.exp(-(a-45)/21);}

/* ── 던진 공 ── */
function makePitch(k,tx,ty,q,seed,spd){
  var d=PT[k]||PT.fast,r=rnd(seed),aq=Math.min(1,Math.abs(q)),sg=(.018+.085*aq*aq+.03*aq)*d.c;
  var x=clamp(tx,-.75,.75)+gauss(r)*sg,y=clamp(ty,.12,1.6)+gauss(r)*sg*1.05,hang=0;
  if(aq>.8&&r()<.55){hang=1;x*=.45;y=y+(.80-y)*.6;}                 /* 실투: 가운데로 몰리고 덜 휨 */
  var T=d.T*(SPD[spd]||1)*(1+.07*aq);
  return {k:PT[k]?k:"fast",x:+x.toFixed(3),y:+Math.max(.03,y).toFixed(3),T:+T.toFixed(3),v:Math.round(d.v*(1-.06*aq)+gauss(r)*1.5),h:hang,q:+aq.toFixed(2)};
}
/* 던진 뒤 t 초의 공 자리. 1 을 넘으면 포수 쪽으로 계속 감 */
function pitchPos(p,t,o){
  var d=PT[p.k],s=t/p.T,m=p.h?.35:1,k=s<=1?Math.pow(Math.max(0,s),d.p)-s:(d.p-1)*(s-1);
  o=o||{};
  o.x=REL.x+(p.x-REL.x)*s+d.bx*m*k;
  o.y=REL.y+(p.y-REL.y)*s+d.by*m*-k*-1+(s<=1?d.arc*4*s*(1-s):-d.arc*4*(s-1));
  o.z=REL.z*(1-s);
  if(o.y<.04)o.y=.04;
  return o;
}
function isStrike(p){return Math.abs(p.x)<=ZONE.hw+BR&&p.y>=ZONE.lo-BR&&p.y<=ZONE.hi+BR;}

/* ── 스윙 ── dt: 배트가 지나간 때 - 공이 온 때(초, 음수면 빠름), (x,y) 배트 자리, pw 강한 스윙 */
function contact(p,sw,seed){
  var r=rnd(seed^0x5bd1e995),tol=sw.pw?.072:.092,ex=(p.x-sw.x)/(sw.pw?.27:.32),ey=(p.y-sw.y)/(sw.pw?.112:.142),e=ex*ex+ey*ey,td=sw.dt/tol;
  if(e>1||Math.abs(td)>1) return {hit:false,late:sw.dt>0?1:sw.dt<0?-1:0,off:e>1?1:0};
  var Q=(1-.62*e)*(1-.55*td*td),spray=td*64+(p.x-sw.x)*22+gauss(r)*7,la=12+ey*38+gauss(r)*4.5+(sw.pw?3:0);
  var ev=19+28*Math.pow(Q,.75)+(sw.pw?3.2:0)+gauss(r)*1.1;
  if(Q<.44&&r()<.75){spray=(r()<.5?-1:1)*(50+r()*70);la=25+r()*45;ev=14+r()*14;}     /* 빗맞음: 거의 파울 */
  ev-=Math.max(0,Math.abs(la-18)-24)*.18;
  return {hit:true,q:+Q.toFixed(3),ev:+clamp(ev,9,51).toFixed(2),la:+clamp(la,-24,78).toFixed(2),sp:+clamp(spray,-130,130).toFixed(2),bx:p.x,by:p.y,pf:Q>.86?1:0};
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
function field(F){
  var best=null,i,t,p;
  for(t=8;t<F.P.length;t++){
    if(F.over>=0&&t>=F.over) break;
    p=F.P[t];if(p[1]>2.75) continue;
    for(i=0;i<9;i++){
      var f=FLD[i],d=Math.hypot(p[0]-f[1],-p[2]-f[2]),tm=t*DT,rc=i===0?.62:i===1?.75:i<6?.42:.62;
      if(d-1.05<=f[3]*Math.max(0,tm-rc)){
        if(i===0&&tm<.75&&p[1]>1.2) continue;                         /* 투수 머리 위로 빠른 공은 못 잡음 */
        best={f:i,t:tm,i:t,x:p[0],z:p[2],y:p[1],fly:F.land<0||t<=F.land};break;
      }
    }
    if(best) break;
  }
  return best;
}
/* 결과 계산. g 의 주자·아웃을 보고 play 를 만듦(적용은 apply) */
function resolve(g,pit,sw,seed){
  var pl={n:g.n,r:"",mv:[],outs:0,runs:0,seed:seed,sw:sw?{dt:+(+sw.dt).toFixed(3),x:+(+sw.x).toFixed(3),y:+(+sw.y).toFixed(3),pw:sw.pw?1:0}:null};
  if(!sw){pl.r=isStrike(pit)?"S":"B";pl.dur=1.25;return pl;}
  var c=contact(pit,sw,seed);
  if(!c.hit){pl.r="W";pl.late=c.late;pl.off=c.off;pl.dur=1.35;return pl;}
  pl.h={ev:c.ev,la:c.la,sp:c.sp,bx:c.bx,by:c.by};pl.q=c.q;pl.pf=c.pf;
  var F=flight(pl.h,9),fl=field(F),L=F.land>0?F.P[F.land]:F.P[F.P.length-1],ld=Math.atan2(L[0],-L[2])*180/Math.PI,foul;
  if(F.over>=0&&(F.land<0||F.over<=F.land)){var o=F.P[F.over];foul=Math.abs(Math.atan2(o[0],-o[2])*180/Math.PI)>45;}
  else foul=Math.abs(ld)>45.2||(F.land>0&&Math.hypot(L[0],L[2])<20&&Math.abs(c.sp)>45);
  var cu=g.outs,on=g.on.slice(),i;
  pl.dist=Math.round(Math.hypot(L[0],L[2]));
  if(foul){
    if(fl&&fl.fly&&fl.t>1.1){pl.r="FO";pl.fl=pack(fl);pl.outs=1;pl.foul=1;pl.dur=fl.t+1.6;return pl;}
    pl.r="F";pl.foul=1;pl.dur=Math.min(2.9,Math.max(1.5,(F.land>0?F.land*DT:2.4)+.5));return pl;
  }
  if(F.over>=0&&(F.land<0||F.over<=F.land)){
    pl.r="HR";pl.dist=Math.round(carry(pl.h));pl.mv=[];for(i=2;i>=0;i--)if(on[i])pl.mv.push([i,3]);pl.mv.push([-1,3]);pl.runs=pl.mv.length;pl.dur=Math.max(6.6,F.over*DT+4);return pl;
  }
  if(!fl){fl={f:c.sp<-15?6:c.sp>15?8:7,t:F.P.length*DT-.2,i:F.P.length-12,x:F.P[F.P.length-12][0],z:F.P[F.P.length-12][2],y:.05,fly:false};}
  pl.fl=pack(fl);
  var depth=Math.hypot(fl.x,fl.z);
  if(fl.fly){
    pl.r=c.la<16&&fl.f<6?"LO":"FO";pl.outs=1;pl.dur=fl.t+1.7;
    if(on[2]&&cu<2&&depth>62&&fl.f>=6){pl.r="SF";pl.mv.push([2,3]);pl.runs=1;pl.dur=fl.t+3.4;pl.th=[[3,+(fl.t+.55+depth/33).toFixed(2)]];}
    return pl;
  }
  function thr(b,from){return Math.hypot(BS[b][0]-from[0],BS[b][1]-from[1]);}
  var fp=[fl.x,-fl.z],inf=fl.f<6,t1=fl.t+.62+thr(0,fp)/33;if(fl.f===2)t1=fl.t+.25+thr(0,fp)/6.2;
  if(inf&&t1<RUN1){
    if(on[0]&&cu<2){
      var t2=fl.t+.58+thr(1,fp)/33,t3=t2+.62+BASE/34;
      if(t2<RUNB+.15&&t3<RUN1){
        pl.r="DP";pl.outs=2;pl.th=[[1,+t2.toFixed(2)],[0,+t3.toFixed(2)]];pl.mv=[];if(on[2]&&cu===0){pl.mv.push([2,3]);pl.runs=1;}if(on[1])pl.mv.push([1,2]);pl.x0=1;pl.dur=t3+1.6;return pl;
      }
    }
    pl.r="GO";pl.outs=1;pl.th=[[0,+t1.toFixed(2)]];pl.dur=Math.max(t1,RUN1)+1.0;
    if(cu<2){if(on[2]&&on[1]&&on[0]){pl.mv.push([2,3]);pl.runs=1;}if(on[1]&&(!on[2]||on[0]))pl.mv.push([1,2]);if(on[0])pl.mv.push([0,1]);}
    return pl;
  }
  /* 안타: 공이 돌아오는 시간과 뛰는 시간을 견줌 */
  var nb=1;if(!inf){if(fl.t+.8+thr(1,fp)/31>RUN1+RUNB+.62)nb=2;if(nb===2&&fl.t+.9+thr(2,fp)/30>RUN1+RUNB*2-.55)nb=3;}
  pl.r=nb+"B";if(inf)pl.inf=1;
  if(on[2]){pl.mv.push([2,3]);}
  if(on[1])pl.mv.push([1,!inf&&(nb>1||fl.t>2.3)?3:Math.min(3,1+nb)]);
  if(on[0])pl.mv.push([0,nb===2&&(fl.t>4.6||cu===2)?3:Math.min(3,nb)]);
  if(on[1]&&on[0]){var a=pl.mv[pl.mv.length-2],b=pl.mv[pl.mv.length-1];if(b[1]!==3&&b[1]>=a[1])b[1]=a[1]-1;}
  pl.mv.push([-1,nb-1]);
  pl.mv.forEach(function(m){if(m[1]===3)pl.runs++;});
  var tb=nb===3?2:nb===2?1:inf?0:1;pl.th=[[tb,+(fl.t+.8+thr(tb,fp)/31).toFixed(2)]];
  pl.dur=Math.max(RUN1+RUNB*(nb-1),pl.th[0][1])+1.0;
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

/* ── 경기 ── 자리 0 = 홈팀(나중 공격), 1 = 원정팀(먼저 공격) */
var CAP=8;   /* 한 이닝에 8점이면 공격이 바뀜(일방적인 이닝이 끝없이 이어지지 않게) */
function st0(){return {h:0,hr:0,k:0,bb:0,ab:0,ev:0,ds:0,tb:0,pc:0,dp:0,rbi:0};}
function newGame(players,o){
  return {P:players.map(function(p){return {id:p.id,name:p.name,bot:p.bot||0};}),inn:o.inn||3,spd:o.spd||2,i:1,half:0,sc:[0,0],ln:[[],[0]],outs:0,b:0,s:0,on:[0,0,0],n:1,ph:"pitch",pit:null,play:null,hr:0,st:[st0(),st0()],over:false,win:-1,ch:0,wk:0,mode:"i"+(o.inn||3)};
}
function batSeat(g){return g.half===0?1:0;}
function pitSeat(g){return g.half===0?0:1;}
function throwIt(g,a,seed){
  if(g.over||g.ph!=="pitch") return false;
  g.pit=makePitch(a.k,+a.x||0,+a.y||.8,clamp(+a.q||0,-1,1),seed,g.spd);
  if(a.lv)g.pit.T=+(g.pit.T*(a.lv===1?1.14:a.lv===3?.95:1)).toFixed(3);
  g.st[pitSeat(g)].pc++;g.ph="fly";g.play=null;return true;
}
function swingIt(g,sw,seed){
  if(g.over||g.ph!=="fly") return false;
  if(sw){sw={dt:clamp(+sw.dt||0,-3,3),x:clamp(+sw.x||0,-1.2,1.2),y:clamp(+sw.y||0,-.2,2),pw:sw.pw?1:0};}
  var p=resolve(g,g.pit,sw,seed);apply(g,p);g.play=p;g.ph="show";return true;
}
function apply(g,p){
  var bs=batSeat(g),B=g.st[bs],A=g.st[1-bs],end=false;
  p.bs=bs;p.o0=g.outs;p.b0=g.b;p.s0=g.s;p.on0=g.on.slice();p.sc0=g.sc.slice();
  if(p.h){B.ev=Math.max(B.ev,Math.round(p.h.ev*3.6*1.02));}
  if(p.r==="B"){g.b++;if(g.b>=4){p.r="BB";B.bb++;walk(g,p);end=true;}}
  else if(p.r==="S"||p.r==="W"){g.s++;if(g.s>=3){p.k=1;p.outs=1;A.k++;B.ab++;end=true;}}
  else if(p.r==="F"){if(g.s<2)g.s++;}
  else{
    end=true;if(p.r!=="SF")B.ab++;
    var nb={"1B":1,"2B":2,"3B":3,HR:4}[p.r]||0;
    if(nb){B.h++;B.tb+=nb;if(nb===4){B.hr++;B.ds=Math.max(B.ds,p.dist);}}
    if(p.r==="DP")A.dp++;
    if(g.outs+p.outs>=3&&p.r!=="SF"){p.mv=p.outs?[]:p.mv;if(p.outs)p.runs=0;}
    if(p.r==="SF"&&g.outs>=2)p.runs=0;
    var on=g.on.slice();
    p.mv.forEach(function(m){if(m[0]>=0)on[m[0]]=0;});if(p.x0)on[0]=0;
    p.mv.forEach(function(m){if(m[1]<3)on[m[1]]=1;});g.on=on;
  }
  if(p.runs){g.sc[bs]+=p.runs;B.rbi+=p.runs;var L=g.ln[bs];L[L.length-1]+=p.runs;}
  g.outs+=p.outs;if(end){g.b=0;g.s=0;}
  p.end=end?1:0;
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
function walk(g,p){
  var on=g.on;p.mv=[];
  if(on[0]&&on[1]&&on[2]){p.mv.push([2,3]);p.runs=1;}
  if(on[0]&&on[1])p.mv.push([1,2]);if(on[0])p.mv.push([0,1]);p.mv.push([-1,0]);
  if(on[0]&&on[1])on[2]=1;if(on[0])on[1]=1;on[0]=1;p.dur=2.9;
}
/* 결과를 다 보여 준 뒤 다음 공으로 */
function next(g){
  if(g.ph!=="show"||g.over) return false;
  var p=g.play;
  if(p.fin){g.over=true;g.ph="over";g.win=g.sc[0]>g.sc[1]?0:g.sc[1]>g.sc[0]?1:-1;return true;}
  if(p.chg){g.outs=0;g.b=0;g.s=0;g.on=[0,0,0];if(g.half===0){g.half=1;if(g.i>1||g.ln[0].length>1||g.i===1){if(g.ln[0].length<g.i)g.ln[0].push(0);}}else{g.half=0;g.i++;g.ln[1].push(0);}
    if(g.i>g.inn)g.on=[0,1,0];                                        /* 연장은 주자 2루에서 시작 */
  }
  g.n++;g.ph="pitch";g.pit=null;return true;
}
function ranking(g){var a=[0,1].map(function(s){return {s:s,p:g.sc[s],rank:1};});if(a[0].p<a[1].p)a.reverse();if(a[1].p<a[0].p)a[1].rank=2;return a;}

/* 같은 씨앗이면 누구 기기에서나 같은 결과: 친 사람은 서버 왕복을 기다리지 않고 바로 봄 */
function seedOf(gid,n,k){return ((+String(gid).slice(-9)||1)*31+n*7919+(k||0)*104729)>>>0;}
function preview(g,sw,seed){var c=JSON.parse(JSON.stringify(g));return swingIt(c,sw,seed)?c.play:null;}
/* 맞은 뒤 몇 초에 결과를 알려 줄지(점수판·글자) */
function reveal(p){
  if(!p.h) return .16;if(p.r==="HR"){var F=flight(p.h,9);return +(F.over*DT+.1).toFixed(2);}
  if(p.r==="F") return .7;if(p.r==="FO"||p.r==="LO") return p.fl.t+.1;if(p.r==="SF") return p.th[0][1]+.05;
  if(p.r==="GO"||p.r==="DP") return p.th[p.th.length-1][1]+.05;
  return Math.max(1.2,Math.min(p.fl.t+.15,3.4));
}

/* ── 봇 ── 1 쉬움, 2 보통, 3 어려움 */
function botPitch(g,lv,r){
  r=r||Math.random;var u=r(),k=u<.40?"fast":u<.58?"slider":u<.72?"change":u<.87?"curve":"fork",w=lv===1?.26:lv===2?.36:.42,x,y;
  if(g.b>=3)w*=.45;if(g.s===2&&g.b<3)w+=.16;
  if(r()<w){                                                          /* 유인구: 존 살짝 밖 */
    if(r()<.55){x=(r()<.5?-1:1)*(.29+r()*.13);y=.55+r()*.5;}else{x=(r()-.5)*.4;y=r()<.72?.40-r()*.14:1.17+r()*.12;}
  }else if(lv===1){x=(r()-.5)*.30;y=.62+r()*.34;}
  else{x=(r()<.5?-1:1)*(.05+r()*.16);y=r()<.5?.54+r()*.14:.86+r()*.18;}
  return {k:k,x:x,y:y,q:gauss(r)*(lv===1?.5:lv===2?.34:.22),lv:lv};
}
function botSwing(g,lv,r){
  r=r||Math.random;var p=g.pit,st=isStrike(p),d=PT[p.k],hard=(p.k==="fast"?0:.35)+(p.y<.45?.25:0),dist=Math.max(Math.abs(p.x)-ZONE.hw,ZONE.lo-p.y,p.y-ZONE.hi,0);
  var chase=(lv===1?.55:lv===2?.46:.36)*(g.s===2?1.35:1)*Math.max(0,1-dist/(lv===1?.42:.30)),go=st?(lv===1?.70:lv===2?.77:.80)+(g.s===2?.15:0)-(g.b===3&&g.s<2?.22:0):chase;
  if(r()>go) return null;
  var sa=(lv===1?.108:lv===2?.092:.080)*(1+hard*.8)*(p.h?.6:1),sm=(lv===1?.054:lv===2?.044:.037)*(1+hard*.6);
  return {dt:gauss(r)*sm+(p.k==="change"||p.k==="curve"?-.016:p.k==="fast"?.008:0),x:p.x+gauss(r)*sa*1.25,y:p.y+gauss(r)*sa*.80,pw:r()<(g.s<2?.28:.10)?1:0};
}
root.BB={PT:PT,KEYS:KEYS,ZONE:ZONE,MOUND:MOUND,REL:REL,BR:BR,FLD:FLD,BS:BS,RUN1:RUN1,RUNB:RUNB,DT:DT,CAP:CAP,fence:fence,rnd:rnd,makePitch:makePitch,pitchPos:pitchPos,isStrike:isStrike,contact:contact,flight:flight,field:field,
  newGame:newGame,batSeat:batSeat,pitSeat:pitSeat,throwIt:throwIt,swingIt:swingIt,next:next,ranking:ranking,seedOf:seedOf,preview:preview,reveal:reveal,botPitch:botPitch,botSwing:botSwing};
})(typeof window!=="undefined"?window:globalThis);
