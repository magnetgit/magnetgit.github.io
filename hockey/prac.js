/* 에어하키 연습·도전. 혼자 하는 것이라 방·규칙·전적과 이어지지 않고, 기록은 이 기기에만 남습니다.
   - 오늘의 문제(day): 기둥이 선 탁자에서 퍽 다섯 개를 한 번씩만 쳐서 넣기. 한국 날짜로 정해져 모두에게 같음(shots.js 의 배치에서 고름)
   - 1분 골 넣기(score): 골대 앞을 오가는 지킴이를 피해 1분 동안 넣은 골 수
   - 막기 연습(save): 점점 빨라지는 퍽을 막기. 세 골을 먹으면 끝
   퍽·말렛 계산은 engine.js(K.step)를 그대로 쓰고, 기둥만 여기서 따로 튕깁니다. */
(function(){
"use strict";
var K=window.HK,V=window.HV,A=null,M=null,$=function(id){return document.getElementById(id);};
var PO=0.045,H=1/240,NAME={day:"오늘의 문제",score:"1분 골 넣기",save:"막기 연습"};
var P=window.HKPRAC={on:false,init:init,quit:quit,state:function(){return M;},today:today,dayShots:dayShots};
/* 한국 날짜 번호(1970-01-01 부터 며칠째) */
function today(){return Math.floor((Date.now()+9*36e5)/864e5);}
function dayName(d){var t=new Date(d*864e5);return (t.getUTCMonth()+1)+"월 "+t.getUTCDate()+"일";}
function load(){try{return JSON.parse(A.store("g3h-prac")||"{}")||{};}catch(e){return {};}}
function save(o){A.store("g3h-prac",JSON.stringify(o));}
/* 오늘의 문제 다섯 개: 정수 계산만 써서 어느 기기에서나 같음. 쉬운 것부터 */
function dayShots(d){
  var L=window.HKSHOTS,s=(d*48271+7)%2147483647,pick=[],i;
  function rnd(m){s=s*48271%2147483647;return s%m;}
  while(pick.length<5){i=rnd(L.length);if(pick.indexOf(i)<0)pick.push(i);}
  return pick.map(function(i){return L[i];}).sort(function(a,b){return b[4]-a[4];});
}
function init(h){
  A=h;
  var t0=V.tick,p0=V.onPoint;
  V.tick=function(dt,now){return P.on?frame(dt,now):t0(dt,now);};
  V.onPoint=function(x,y,t){if(P.on){if(M)M.tgt={x:x,y:y};}else p0(x,y,t);};
  document.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-pr]");if(!b) return;
    var k=b.dataset.pr;
    if(NAME[k]) begin(k);
    else if(k==="again") begin(M?M.k:"day");
    else if(k==="out") quit();
  });
  var keys={};
  window.addEventListener("keydown",function(e){if(/INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||""))return;keys[e.code]=1;});
  window.addEventListener("keyup",function(e){delete keys[e.code];});
  setInterval(function(){
    if(!P.on||!M) return;
    var dx=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0),dy=(keys.ArrowUp||keys.KeyW?1:0)-(keys.ArrowDown||keys.KeyS?1:0);
    if(dx||dy) M.tgt={x:M.m[0].x+dx*.12,y:M.m[0].y+dy*.12};
  },16);
}
function begin(k){
  if(A.busy()||A.locked()||!V.ready()) return;
  if(!P.on){P.on=true;A.start();}
  $("modal").hidden=true;
  M={k:k,day:today(),n:0,miss:0,i:0,t:0,ph:"",at:0,p:K.puck(0),m:[K.mallet(0),K.mallet(1)],tgt:{x:0,y:-K.HL+.2},posts:[],use:[1,0],done:false,lastHit:-9,lastWall:0,res:[],gv:1,hintK:"",chipK:""};
  M.m[1].show=k!=="day";
  if(k==="day"){M.list=dayShots(M.day);var o=load();if(!o.day||o.day.d!==M.day)o.day={d:M.day,n:-1,t:0};o.day.t++;save(o);}
  $("hMode").textContent=k==="day"?NAME[k]+" · "+dayName(M.day):NAME[k];
  next(true);
}
function quit(){if(!P.on)return;P.on=false;M=null;V.posts([]);$("modal").hidden=true;A.end();}
/* 다음 퍽 놓기 */
function next(first){
  var now=performance.now();
  M.ph="ready";M.at=now+(first?1500:900);M.hit=false;M.use=[1,0];M.shotT=0;
  if(M.k==="day"){
    var q=M.list[M.i];M.p={x:q[0]/1000,y:q[1]/1000,vx:0,vy:0};M.posts=q[2].map(function(c){return {x:c[0]/1000,y:c[1]/1000};});
    V.posts(M.posts);M.m[0]=K.mallet(0);M.tgt={x:0,y:-K.HL+.2};
  }else if(M.k==="score"){
    M.p=K.puck(0);M.use=[1,1];M.stall=0;
  }else{
    var x0=(Math.random()-.5)*.6,gx=(Math.random()-.5)*.26,bank=M.n+M.miss>1&&Math.random()<.4,w=K.HW-K.PR,sp=Math.min(K.VMAX,2.2+.14*(M.n+M.miss));
    M.p={x:x0,y:.55,vx:0,vy:0};M.m[1].x=x0;M.m[1].y=.55+K.PR+K.MR+.01;
    if(bank){var sgn=Math.random()<.5?-1:1;gx=sgn*2*w-gx;}
    var dx=gx-x0,dy=-K.HL-.55,d=Math.sqrt(dx*dx+dy*dy);M.fire={vx:dx/d*sp,vy:dy/d*sp};
  }
  if(first) A.toast("준비…","",1100);
  hud();
}
function ev(k,a){
  var now=performance.now();
  if(k==="hit"){
    if(now-M.lastHit>70){M.lastHit=now;V.hit(M.p.x,M.p.y,V.COL[a]);A.sfx("hhit");}
    if(a===0) M.hit=true;
  }else if(k==="wall"&&a>.6&&now-M.lastWall>60){M.lastWall=now;A.sfx("hwall");}
}
/* 기둥에 튕기기(골대 기둥과 같은 계산) */
function posts(p){
  for(var k=0;k<M.posts.length;k++){
    var c=M.posts[k],dx=p.x-c.x,dy=p.y-c.y,d2=dx*dx+dy*dy,rr=K.PR+PO;
    if(d2<rr*rr&&d2>1e-9){var d=Math.sqrt(d2),nx=dx/d,ny=dy/d,vn=p.vx*nx+p.vy*ny;p.x=c.x+nx*rr;p.y=c.y+ny*rr;if(vn<0){p.vx-=1.88*vn*nx;p.vy-=1.88*vn*ny;ev("wall",-vn);}}
  }
}
/* 퍽 움직이기. 기둥은 상대 쪽 절반에만 있고 말렛은 내 쪽 절반에만 있어서, 퍽이 넘어간 뒤에는 잘게 나눠 기둥만 봅니다 */
function stepPuck(dt){
  if(M.posts.length&&M.p.y>.11){
    var n=Math.max(1,Math.ceil(dt/H)),h=dt/n,i,r;
    for(i=0;i<n;i++){r=K.step(M.p,h,null,null,ev);if(r>=0)return r;posts(M.p);}
    return -1;
  }
  return K.step(M.p,dt,M.m,M.use,ev);
}
function frame(dt,now){
  if(!M) return false;
  dt=Math.min(dt,.04);
  var m=M.m,i,r=-1;
  for(i=0;i<2;i++){m[i].ox=m[i].x;m[i].oy=m[i].y;}
  /* 내 말렛. 오늘의 문제에서는 한 번 치고 나면 제자리로 돌아감 */
  if(M.k==="day"&&M.hit) K.moveM(m[0],0,-K.HL+.2,dt,0,3);
  else K.moveM(m[0],M.tgt.x,M.tgt.y,dt,0);
  /* 지킴이: 골대 앞을 오감. 골을 넣을수록 조금씩 빨라짐 */
  if(M.k==="score"){
    var gs=Math.min(1.7,.7+.1*Math.floor(M.n/2));
    if(m[1].x>.2)M.gv=-1;else if(m[1].x<-.2)M.gv=1;
    K.moveM(m[1],m[1].x+M.gv,K.HL-.15,dt,1,gs);
  }
  if(M.ph==="ready"){
    K.sep(m[0],0,M.p);
    if(now>=M.at){
      M.ph="play";M.shotT=0;
      if(M.k==="score"&&!M.t0){M.t0=now;A.toast("시작!","good",900);}
      if(M.k==="save"){M.p.vx=M.fire.vx;M.p.vy=M.fire.vy;A.sfx("hhit");V.hit(M.p.x,M.p.y,V.COL[1]);}
    }
  }else if(M.ph==="play"){
    var was=M.hit;
    r=stepPuck(dt);
    if(M.k==="day"){
      if(!was&&M.hit){M.use=[0,0];}
      if(M.hit)M.shotT+=dt;
      if(r===0) shotEnd(true);
      else if(r===1||(M.hit&&(M.shotT>7||(M.shotT>.5&&K.speed(M.p)<.12)))) shotEnd(false);
    }else if(M.k==="score"){
      if(r===0){M.n++;V.goal(1);A.sfx("hgoal");A.toast("골!","good",700);next();}
      else if(r===1){V.goal(0);A.sfx("hlose");next();}
      else{
        /* 퍽이 상대 쪽에서 멈추거나 오래 머물면 다시 받음 */
        if(M.p.y>0){M.stall+=K.speed(M.p)<.15?dt*3:dt;if(M.stall>4)next();}else M.stall=0;
      }
    }else{
      M.shotT+=dt;
      if(r===1){M.miss++;V.goal(0);A.sfx("hlose");A.toast("먹혔어요","bad",800);if(M.miss>=3)finish();else next();}
      else if(r===0||(M.hit&&M.p.y>.15&&M.p.vy>0)||M.shotT>5||(M.shotT>1&&K.speed(M.p)<.15)){M.n++;A.sfx("good");A.toast("막았어요!","good",700);next();}
    }
  }
  if(M&&M.k==="score"&&M.t0&&!M.done&&now-M.t0>=60000) finish();
  if(!M) return true;
  V.show({p:M.p,m:m});
  hud(now);
  return true;
}
function shotEnd(ok){
  M.res.push(ok?1:0);if(ok){M.n++;V.goal(1);A.sfx("hgoal");A.toast("골!","good",800);}else{A.sfx("hlose");A.toast("아쉬워요","bad",800);}
  M.i++;
  if(M.i>=M.list.length) finish(); else next();
}
function best(){var o=load();return M.k==="day"?(o.day&&o.day.d===M.day&&o.day.n>=0?o.day.n:null):(o[M.k]==null?null:o[M.k]);}
function finish(){
  if(M.done) return;M.done=true;M.ph="over";
  var o=load(),b=best(),nw=b==null||M.n>b,t;
  if(nw){if(M.k==="day"){o.day=o.day&&o.day.d===M.day?o.day:{d:M.day,t:1};o.day.n=M.n;}else o[M.k]=M.n;save(o);}
  A.sfx("over");
  t=M.k==="day"?"다섯 개 가운데 "+M.n+"개를 넣었어요.":M.k==="score"?"1분 동안 "+M.n+"골을 넣었어요.":"퍽을 "+M.n+"개 막았어요.";
  var dots=M.k==="day"?'<p class="prDots">'+M.res.map(function(v){return '<i class="'+(v?"ok":"no")+'"></i>';}).join("")+'</p>':"";
  setTimeout(function(){
    if(!M||!M.done) return;
    $("mTitle").textContent=NAME[M.k]+(M.k==="day"?" · "+dayName(M.day):"");
    $("mBody").innerHTML='<p class="prBig">'+t+'</p>'+dots+'<p class="dim">'+(nw&&b!=null?"내 최고 기록을 새로 썼어요!":nw?"첫 기록이에요.":(M.k==="score"?"내 최고 기록은 "+b+"골이에요.":"내 최고 기록은 "+b+"개예요."))+'</p>'+
      (M.k==="day"?'<p class="dim">오늘의 문제는 모두에게 같은 배치이고, 내일 새로 바뀌어요. 기록은 이 기기에만 남아요.</p>':'<p class="dim">기록은 이 기기에만 남아요.</p>');
    $("mBtns").innerHTML='<button class="btn pri" data-pr="again">다시 하기</button><button class="btn ghost" data-pr="out">나가기</button>';
    $("modal").hidden=false;
  },900);
  hud();
}
function hud(now){
  var b=best(),L,R=b==null?"-":String(b),nm,k;
  if(M.k==="day"){L=M.n+" / "+M.list.length;nm=Math.min(M.i+1,M.list.length)+"번째 퍽";}
  else if(M.k==="score"){var left=M.t0?Math.max(0,60-Math.floor(((now||performance.now())-M.t0)/1000)):60;if(M.done)left=0;L=String(M.n);nm="남은 시간 "+left+"초";}
  else{L=String(M.n);nm="먹은 골 "+M.miss+" / 3";}
  k=L+"|"+nm+"|"+R;
  if(k!==M.chipK){M.chipK=k;
    $("hChips").innerHTML='<div class="chip me" style="--c:'+V.COL[0]+'"><span class="n">'+nm+'</span><b class="sc">'+L+'</b></div><div class="chip" style="--c:#7a8aa0"><span class="n">내 최고 기록</span><b class="sc">'+R+'</b></div>';}
  var t="";
  if(!M.done){
    if(M.k==="day") t=M.hit?"":"한 번만 칠 수 있어요 · 벽에 "+M.list[M.i][3]+"번 튕기면 길이 있어요";
    else if(M.k==="score") t="지킴이를 피해 골을 넣어요";
    else t="골대를 지켜요 · 세 골을 먹으면 끝나요";
  }
  if(t!==M.hintK){M.hintK=t;$("fTurn").textContent=t;}
}
})();
