/* 언덕 달리기 규칙 엔진(그림 없음). 같은 판 번호(seed)면 누구에게나 같은 언덕·장애물·강화 후보가 나옵니다.
   - 앞으로는 저절로 달림. 누르고 있으면(hold) 아래로 더 세게 끌려감: 내리막에서 누르면 빨라지고, 오르막 끝에서 놓으면 멀리 날아오름.
   - 장애물에 부딪히면 체력 -1(잠깐 무적). 체력 0이면 끝. 멀리 갈수록·별사탕을 많이 주울수록 점수.
   - (12-22 사용자 요청으로 강화 고르기는 없앰)
   - 고정 시간(1/60초) 걸음이라 입력 기록(누름/뗌 바뀐 걸음 번호 + 고른 강화)만 있으면 처음부터 똑같이 다시 달려 볼 수 있음. */
(function(root){
"use strict";
var DT=1/60,G=15,HOLDK=3.2,AIRG=.8,LAUNCHK=.7,POP=.16,POPMAX=4.5,   /* AIRG: 안 누를 때 공중 중력 배수, LAUNCHK: 떼고 있을 때 날아오르는 문턱, POP: 꼭대기에서 튀어 오르는 힘(속도 비례) */
    EPS=.06,UPG_EVERY=400,MAXSTEP=60*60*10,
    TA0=30,TAADD=.5,TAMIN=.4,TAFADE=6000,TAMAX=60;   /* 타임어택: 처음 30초, 별사탕 하나에 +0.5초(멀리 갈수록 줄어 6km 넘으면 +0.2초), 최대 60초까지 쌓임. 시간은 별사탕으로만 늘어남 */
function rng(s){s=(s>>>0)||1;return function(){s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};}

/* ── 언덕: 꼭대기·골짜기 점을 이어 부드러운 코사인 곡선으로. 멀리 갈수록 높낮이가 커짐 ── */
function Course(seed,ta){
  this.seed=seed;this.ta=ta?1:0;this.r=rng(seed*2654435761);this.kx=[0,40];this.ky=[8,0];this.obs=[];this.seeds=[];this.hp=[];this.lakes=[];this.done=40;this.oi=0;this.lastUp=false;
}
Course.prototype.extend=function(to){
  var r=this.r;
  while(this.done<to+400){
    var n=this.kx.length,x0=this.kx[n-1],y0=this.ky[n-1],d=x0;
    var hard=Math.min(1,d/3500);    /* 3.5km 에 가장 어려움(예전 6km): 한 판이 너무 길지 않게 */
    /* 얼음 호수: 골짜기 바닥에 가끔 평평하고 미끄러운 얼음판(장애물 없음, 위로 별사탕 호) */
    if(!this.lastUp&&x0>300&&!this.lakeAt&&r()<.14){
      var ll=26+r()*22;this.kx.push(x0+ll);this.ky.push(y0);this.done=x0+ll;this.lakes.push([x0,x0+ll]);this.lakeAt=1;
      for(var q=0;q<7;q++){var tt=q/6;this.seeds.push({x:x0+ll*(.15+.7*tt),dy:2.2+Math.sin(tt*Math.PI)*2.2});}
      continue;
    }
    this.lakeAt=0;
    var up=!this.lastUp;this.lastUp=up;     /* 골짜기 다음엔 꼭대기, 꼭대기 다음엔 골짜기 */
    var len=17+r()*15+hard*6,amp=(3.5+r()*4.5)*(0.8+hard*0.7);
    if(r()<.12){len=14+r()*10;amp*=.35;}   /* 가끔 낮고 짧은 둔덕 */
    var y1=up?y0+amp:y0-amp;
    y1=Math.max(-14,Math.min(20,y1));
    this.kx.push(x0+len);this.ky.push(y1);this.done=x0+len;
    this.place(x0,x0+len,up,hard);
  }
};
/* 장애물·씨앗 놓기: 꼭대기 바로 뒤 내리막(잘 날면 넘음)과 골짜기 바닥(빠르면 날아서 지남)에 */
Course.prototype.place=function(a,b,up,hard){
  var r=this.r;if(a<120) return;
  var nObs=this.obs.length,nHp=this.hp.length;
  var len=b-a;
  if(!up&&this.lastAmp>2.5&&r()<.2+hard*.6){ var x=a+len*(.15+hard*.25+r()*.3); this.obs.push({x:x,w:1.2,h:.85,k:r()<.5?0:1}); var h2=Math.min(1,Math.max(0,(a-3500)/5000)); if(h2>0&&r()<h2*.7){ var xb=Math.max(x+5,a+len*(.55+r()*.3)); if(xb<b-1) this.obs.push({x:xb,w:1.2,h:.85,k:r()<.5?0:1}); } }   /* 3.5km 뒤로는 내리막에 하나 더(멀리 날아도 피하기 어렵게) */
  else if(!up&&hard>.2&&r()<hard*.45){ var x2=a+len*(.8+r()*.15); this.obs.push({x:x2,w:1.1,h:.8,k:2}); }
  this.lastAmp=Math.abs(this.ky[this.ky.length-1]-this.ky[this.ky.length-2]);
  /* 씨앗: 비탈을 따라 한 줄, 또는 꼭대기 위 하늘에 호 모양 */
  if(r()<.55){var n=5+Math.floor(r()*4),s0=a+len*.2;for(var i=0;i<n;i++)this.seeds.push({x:s0+i*1.6,dy:.9});}
  else if(!up&&r()<.6){var m=6,c0=a+len*.05;for(var j=0;j<m;j++){var t=j/(m-1);this.seeds.push({x:c0+j*2.2,dy:3+Math.sin(t*Math.PI)*4});}}
  if(r()<.035) this.hp.push({x:a+len*.5,dy:2.5});
  if(this.ta){this.obs.length=nObs;this.hp.length=nHp;}   /* 타임어택: 장애물·코코아 없음(같은 언덕·별사탕) */
};
Course.prototype.seg=function(x){
  this.extend(x);
  var kx=this.kx,lo=0,hi=kx.length-1;
  if(x<=0) return 0;
  while(hi-lo>1){var m=(lo+hi)>>1;if(kx[m]<=x)lo=m;else hi=m;}
  return lo;
};
Course.prototype.y=function(x){
  var i=this.seg(x),x0=this.kx[i],x1=this.kx[i+1],t=(x-x0)/(x1-x0),y0=this.ky[i],y1=this.ky[i+1];
  return y0+(y1-y0)*(1-Math.cos(Math.PI*t))/2;
};
Course.prototype.dy=function(x){            /* 기울기 dy/dx */
  var i=this.seg(x),x0=this.kx[i],x1=this.kx[i+1],L=x1-x0,t=(x-x0)/L;
  return (this.ky[i+1]-this.ky[i])*Math.PI*Math.sin(Math.PI*t)/(2*L);
};

Course.prototype.ddy=function(x){          /* 굽은 정도 d²y/dx² */
  var i=this.seg(x),x0=this.kx[i],x1=this.kx[i+1],L=x1-x0,t=(x-x0)/L;
  return (this.ky[i+1]-this.ky[i])*Math.PI*Math.PI*Math.cos(Math.PI*t)/(2*L*L);
};

/* ── 강화 ── 숫자만 바꾸고 판을 바꾸지는 않음(돈으로 파는 것 아님, 판 안에서만) */
var UPG={
  hp:{n:"튼튼한 몸",d:"최대 체력 +1, 체력 1 회복"},
  heal:{n:"한숨 돌리기",d:"체력을 모두 회복"},
  dive:{n:"묵직한 다이브",d:"누를 때 아래로 끌리는 힘 +20%"},
  land:{n:"매끈한 착지",d:"부드럽게 내려앉으면 받는 가속 +50%"},
  glide:{n:"바람 타기",d:"떼고 있으면 천천히 떨어짐(공중에 더 오래)"},
  mag:{n:"별사탕 자석",d:"별사탕 줍는 거리 2배"},
  shield:{n:"방패 껍질",d:"장애물 한 번을 막아 줌(400m 마다 다시 생김)"},
  mult:{n:"별사탕 욕심",d:"별사탕 점수 +50%"},
  air:{n:"높이뛰기",d:"꼭대기에서 날아오를 때 위로 +15%"}
};
var UKEYS=Object.keys(UPG);

/* 타임어택 별사탕 하나가 늘려 주는 시간: 멀리 갈수록(빨라져 별을 더 자주 먹으니) 조금씩 줄어듦 */
function taAdd(x){return TAADD*Math.max(TAMIN,1-x/TAFADE);}
function newRun(seed,ta){
  var c=new Course(seed,ta),x=2;
  return {seed:seed,c:c,ta:ta?1:0,tl:ta?TA0*60:0,tlMax:TA0*60,f:0,x:x,y:c.y(x)+EPS,vx:9,vy:0,gnd:1,hp:3,mhp:3,inv:0,sd:0,sdp:0,best:0,dead:0,
    up:{},shield:0,shT:0,next:UPG_EVERY,ch:null,chN:0,air:0,airMax:0,good:0,hits:0,si:0,hi:0,oi:0,ev:[],r:rng(seed*7919+13)};
}
function vmin(x){return 8+Math.min(10,x/450);}
function lv(R,k){return R.up[k]||0;}
function onLake(c,x){var L=c.lakes;for(var i=L.length-1;i>=0;i--){if(x>=L[i][0]&&x<=L[i][1])return true;if(L[i][1]<x)return false;}return false;}
/* 한 걸음. hold=누르고 있나. 돌려준 R.ev 에 이번 걸음의 일(소리·글자용)을 쌓음 */
function step(R,hold){
  R.ev.length=0;
  if(R.dead||R.ch) return R;
  var c=R.c,g=G*(hold?HOLDK*(1+.2*lv(R,"dive")):(R.gnd?1:AIRG));
  if(!hold&&lv(R,"glide")&&!R.gnd&&R.vy<0) g*=Math.pow(.72,lv(R,"glide"));
  R.f++;
  if(R.gnd){
    /* 땅 위: 비탈 방향 속도로 움직임. 중력의 비탈 성분 + 앞으로 미는 힘(최소 속도) */
    var s=c.dy(R.x),cs=1/Math.sqrt(1+s*s),sn=s*cs,sp=Math.sqrt(R.vx*R.vx+R.vy*R.vy);
    sp+=(-g*sn)*DT;
    var vm=vmin(R.x),ice=onLake(c,R.x);if(sp<vm)sp+=Math.min(vm-sp,6*DT);
    if(ice&&sp<vm*1.7)sp+=5*DT;            /* 얼음 호수 위는 미끄러워 조금씩 빨라짐 */
    sp=Math.max(2,Math.min(60,sp-sp*sp*(ice?.0004:.0009)*DT));
    R.vx=sp*cs;R.vy=sp*sn;
    var nx=R.x+R.vx*DT,ny=c.y(nx),k=c.ddy(R.x);
    /* 볼록한 꼭대기에서 빠르면 땅이 발밑에서 떨어져 나가 날아오름(누르면 중력이 커서 덜 뜸) */
    if(k<0&&sp*sp*(-k)*cs*cs>g*(hold?1:LAUNCHK)){R.gnd=0;R.air=0;if(!hold)R.vy+=Math.min(POPMAX,POP*sp);if(lv(R,"air")&&R.vy>0)R.vy*=1+.15*lv(R,"air");ny=R.y+R.vy*DT;R.ev.push("jump");}
    R.x=nx;R.y=ny;
  }else{
    R.vy-=g*DT;R.vx=Math.max(R.vx,vmin(R.x)*.6);
    R.x+=R.vx*DT;R.y+=R.vy*DT;R.air+=DT;
    var gy2=c.y(R.x);
    if(R.y<=gy2){
      /* 내려앉기: 비탈과 나란한 성분만 남김. 비탈과 거의 나란하면 '부드러운 착지' 가속 */
      var s2=c.dy(R.x),cs2=1/Math.sqrt(1+s2*s2),tx=cs2,ty=s2*cs2;
      var along=R.vx*tx+R.vy*ty,v=Math.sqrt(R.vx*R.vx+R.vy*R.vy),cosA=v?along/v:1;
      if(along<2)along=2;
      if(cosA>.96&&R.air>.35){along*=1+.06*(1+.5*lv(R,"land"));R.good++;R.ev.push("good");}
      else if(cosA<.8){R.ev.push("thud");}
      else R.ev.push("land");
      R.vx=along*tx;R.vy=along*ty;R.y=gy2;R.gnd=1;R.airMax=Math.max(R.airMax,R.air);
    }
  }
  if(R.inv>0)R.inv-=DT;
  /* 장애물: 내 발이 장애물 높이보다 낮을 때 x 가 겹치면 부딪힘 */
  var O=c.obs;
  while(R.oi<O.length&&O[R.oi].x+O[R.oi].w<R.x-1)R.oi++;
  for(var i=R.oi;i<O.length&&O[i].x-O[i].w<R.x+.6;i++){
    var o=O[i];if(o.hit)continue;
    if(Math.abs(o.x-R.x)<o.w*.5+.45&&R.y-c.y(o.x)<o.h){
      o.hit=R.f;
      if(R.inv>0) continue;
      if(R.shield){R.shield=0;R.shT=R.x;R.ev.push("block");R.inv=.6;continue;}
      R.hp--;R.hits++;R.inv=1.4;R.vx*=.75;R.vy*=.5;R.ev.push("hit");
      if(R.hp<=0){R.dead=R.f;R.ev.push("dead");return R;}
    }
  }
  /* 씨앗·하트 줍기 */
  var rad=1.1*(lv(R,"mag")?2:1),S=c.seeds;
  while(R.si<S.length&&S[R.si].x<R.x-rad-2)R.si++;
  for(var j=R.si;j<S.length&&S[j].x<R.x+rad+.5;j++){var q=S[j];    var qy=c.y(q.x)+q.dy,dx=q.x-R.x,dy=qy-(R.y+.5);if(dx*dx+dy*dy<rad*rad&&!q["g"+R.id]){q["g"+R.id]=1;R.sd++;R.ev.push("seed");if(R.ta)R.tl=Math.min(TAMAX*60,R.tl+taAdd(R.x)*60);}}
  var H=c.hp;
  for(var k=R.hi;k<H.length&&H[k].x<R.x+1.5;k++){var h=H[k];if(h["g"+R.id])continue;var hy=c.y(h.x)+h.dy,ex=h.x-R.x,ey=hy-(R.y+.5);
    if(ex*ex+ey*ey<1.6*1.6){h["g"+R.id]=1;if(R.hp<R.mhp)R.hp++;R.ev.push("heal");}}
  if(lv(R,"shield")&&!R.shield&&R.x-R.shT>UPG_EVERY)R.shield=1;
  R.best=Math.max(R.best,R.x);
  /* 강화 고르기는 없앰(사용자 12-22 "스킬 고르는건 아예 없애자"). offer/choose 는 예전 기록 재생용으로만 남김 */
  if(R.ta){R.tl--;if(R.tl<=0){R.tl=0;R.dead=R.f;R.ev.push("timeup");R.ev.push("dead");return R;}}
  if(R.f>=MAXSTEP){R.dead=R.f;R.ev.push("dead");}
  return R;
}
function offer(R){
  var pool=UKEYS.filter(function(k){return !(R.ta&&(k==="hp"||k==="heal"||k==="shield"))&&!(k==="heal"&&R.hp>=R.mhp)&&!(k==="mag"&&lv(R,k))&&!(k==="shield"&&lv(R,k))&&lv(R,k)<3;}),pick=[];
  while(pick.length<3&&pool.length){var i=Math.floor(R.r()*pool.length);pick.push(pool.splice(i,1)[0]);}
  if(!pick.length) return;            /* 고를 것이 다 떨어지면 건너뜀 */
  R.ch=pick;R.chN++;R.ev.push("offer");
}
function choose(R,i){
  if(!R.ch||!(i>=0&&i<R.ch.length)) return false;
  var k=R.ch[i];R.up[k]=(R.up[k]||0)+1;R.ch=null;
  if(k==="hp"){R.mhp++;R.hp=Math.min(R.mhp,R.hp+1);}
  if(k==="heal")R.hp=R.mhp;
  if(k==="shield"){R.shield=1;R.shT=R.x;}
  return true;
}
function score(R){return Math.floor(R.best)+Math.floor(R.sd*10*(1+.5*lv(R,"mult")));}

/* 입력 기록: "f.f.f…|c c c" — 누름/뗌이 바뀐 걸음 번호(36진수, 앞과의 차이)와 강화마다 고른 번호 */
function replay(seed,log,upto,ta){
  var p=String(log||"").split("|"),tg=p[0]?p[0].split("."):[],ch=p[1]||"",R=newRun(seed,ta),hold=false,ti=0,nf=tg.length?parseInt(tg[0],36):Infinity,acc=nf,ci=0;
  R.id="r";var lim=upto==null?MAXSTEP:upto;
  while(!R.dead&&R.f<lim){
    if(R.ch){if(ci>=ch.length)break;if(!choose(R,+ch[ci++]))return null;continue;}
    while(R.f===acc){hold=!hold;ti++;acc=ti<tg.length?acc+parseInt(tg[ti],36):Infinity;}
    step(R,hold);
    if(R.f>acc+1)return null;
  }
  return R;
}
/* 봇: 내리막이거나 공중에서 내리막을 향해 떨어지면 누름, 오르막이면 뗌. 수준이 낮으면 판단이 늦고 가끔 틀림 */
var BOTFADE=[2000,5500,8000],BOTSEE=[.15,.8,.9];
function bot(R,lvl,rand){
  var c=R.c,look=[-.15,0,.05][lvl-1]||.12,x=R.x+R.vx*look,s=c.dy(x);
  var h;
  if(R.gnd) h=s<-.05;
  else{var gx=R.x+R.vx*.3,O=c.obs,clear=true,bs=R.bs||(R.bs={});
    for(var i=R.oi;i<O.length&&O[i].x<R.x+R.vx*1.2;i++){
      if(bs[i]==null)bs[i]=rand()<BOTSEE[lvl-1]*Math.max(.1,1-O[i].x/BOTFADE[lvl-1])?1:0;      /* 장애물마다 한 번: 알아챘나(수준이 낮으면 자주 놓침) */
      if(bs[i]&&O[i].x>R.x&&!O[i].hit)clear=false;}   /* 앞에 장애물이 있으면 더 날아가려고 뗌 */
    h=clear&&R.vy<0&&c.dy(gx)<-.05;}
  if(rand()<[.12,.05,.01][lvl-1])h=!h;
  return h;
}
function botPick(R,rand){var pref=["hp","shield","dive","land","glide","heal","mag","air","mult"];if(!R.ch)return 0;var b=0,bs=99;R.ch.forEach(function(k,i){var s=pref.indexOf(k)+(k==="heal"&&R.hp<R.mhp-1?-9:0)+rand()*2;if(s<bs){bs=s;b=i;}});return b;}

root.RN={TA0:TA0,TAMAX:TAMAX,taAdd:taAdd,onLake:onLake,DT:DT,UPG:UPG,UPG_EVERY:UPG_EVERY,newRun:newRun,step:step,choose:choose,score:score,replay:replay,bot:bot,botPick:botPick,vmin:vmin,Course:Course};
})(typeof window!=="undefined"?window:globalThis);
