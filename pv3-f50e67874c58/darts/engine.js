/* 다트 규칙 두뇌. 화면·시간·통신을 모릅니다. 브라우저와 node 양쪽에서 돕니다.
   모두가 각자 자기 과녁에 동시에 던집니다(순서 없음). 한 차례 = 다트 3발.
   좌표: 과녁 가운데가 (0,0), 단위 mm, y 는 위쪽이 +.
   끝나는 조건은 endTurn() 한 곳에만 있습니다. */
(function(root){
"use strict";
var SEG=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
var R={bull:6.35,outer:15.9,t0:99,t1:107,d0:162,d1:170};
var MODES={cu:{start:0,cap:8},"301":{start:301,cap:10},"501":{start:501,cap:15},cr:{start:0,cap:15,cr:true}};
/* 크리켓: 20·19·18·17·16·15 와 불(25)을 세 번씩 채웁니다. 3배 = 3번, 2배 = 2번, 불 50 = 2번. 점수 없이 먼저(다트 적게) 다 채운 사람이 이깁니다 */
var CRN=[20,19,18,17,16,15,25];
function crMarks(g,pi){
  var m={},i,j,r=g.sc[pi].rounds;
  for(i=0;i<CRN.length;i++)m[CRN[i]]=0;
  for(i=0;i<r.length;i++)for(j=0;j<r[i].d.length;j++){var h=score(r[i].d[j].x,r[i].d[j].y);if(m[h.n]!=null)m[h.n]=Math.min(3,m[h.n]+h.m);}
  return m;
}
function crSum(g,pi){var m=crMarks(g,pi),s=0;for(var k in m)s+=m[k];return s;}
/* 남은 점수를 다트 n발 안에 0으로 만드는 길. 없으면 null. [{n:칸,m:배수}] (n=25 는 가운데) */
var CO_T=null;
function coTargets(){
  if(CO_T)return CO_T;var a=[],n;
  for(n=20;n>=1;n--)a.push({n:n,m:1,p:n,c:1});
  a.push({n:25,m:1,p:25,c:2.2});
  for(n=20;n>=1;n--)a.push({n:n,m:2,p:n*2,c:3});
  for(n=20;n>=1;n--)a.push({n:n,m:3,p:n*3,c:3.2});
  a.push({n:25,m:2,p:50,c:4});
  return CO_T=a;
}
var CO_PREF=[20,16,8,18,12,10,4,14,6,2,25];
function checkout(left,darts,dout){
  if(!(left>0)||left>180||darts<1)return null;
  var T=coTargets(),best=null,bc=1e9;
  function last(t){return !dout||t.m===2;}
  function fin(t){var i=dout?CO_PREF.indexOf(t.n):-1;return dout?(i<0?.6:i*.04):0;}
  function tryR(r,c){if(c<bc-1e-9){bc=c;best=r;}}
  var i,j,k,a,b,c;
  for(i=0;i<T.length;i++){a=T[i];if(a.p===left&&last(a))tryR([a],a.c+fin(a));}
  if(!best&&darts>=2)for(i=0;i<T.length;i++){a=T[i];if(a.p>=left)continue;
    for(j=0;j<T.length;j++){b=T[j];if(a.p+b.p===left&&last(b))tryR(!dout&&b.p>a.p?[b,a]:[a,b],a.c+b.c+fin(b));}}
  if(!best&&darts>=3)for(i=0;i<T.length;i++){a=T[i];if(a.p>=left)continue;
    for(j=i;j<T.length;j++){b=T[j];if(a.p+b.p>=left)continue;
      for(k=0;k<T.length;k++){c=T[k];if(a.p+b.p+c.p===left&&last(c))tryR(a.p>=b.p?[a,b,c]:[b,a,c],a.c+b.c+c.c+fin(c));}}}
  return best?best.map(function(t){return {n:t.n,m:t.m};}):null;
}
function tLabel(t){return t.n===25?(t.m===2?"불 50":"불 25"):(t.m===3?"3배 ":t.m===2?"2배 ":"")+t.n;}

/* 맞은 자리 → 점수. {p:점수, n:칸 숫자, m:배수(0=빗나감), dbl:2배 칸 여부, l:표시 글자} */
function score(x,y){
  if(x==null||y==null) return {p:0,n:0,m:0,dbl:false,l:"-"};
  var r=Math.sqrt(x*x+y*y);
  if(r<=R.bull) return {p:50,n:25,m:2,dbl:true,l:"불 50"};
  if(r<=R.outer) return {p:25,n:25,m:1,dbl:false,l:"불 25"};
  if(r>R.d1) return {p:0,n:0,m:0,dbl:false,l:"빗나감"};
  var a=Math.atan2(x,y)*180/Math.PI; if(a<0)a+=360;
  var n=SEG[Math.floor(((a+9)%360)/18)];
  var m=(r>=R.t0&&r<=R.t1)?3:(r>=R.d0)?2:1;
  return {p:n*m,n:n,m:m,dbl:m===2,l:(m===3?"3배 ":m===2?"2배 ":"")+n};
}
/* 칸 가운데 좌표 (봇 조준용). m: 1 바깥 넓은 칸, 2, 3. n=25 는 가운데 */
function spot(n,m){
  if(n===25) return {x:0,y:0};
  var i=SEG.indexOf(n), a=i*18*Math.PI/180;
  var r=m===3?(R.t0+R.t1)/2:m===2?(R.d0+R.d1)/2:134;
  return {x:Math.sin(a)*r,y:Math.cos(a)*r};
}

/* players: [{id,name,bot}], opts: {mode:"cu"|"301"|"501", dout:bool} */
function newGame(players,opts){
  var md=MODES[opts.mode]||MODES.cu,pz=opts.pz&&opts.pz.l>0?opts.pz:null;
  if(pz) md={start:Math.floor(pz.l),cap:1};          /* 도전 문제: 정해진 점수에서 한 차례(3발) 안에 0 만들기 */
  return {mode:pz?"pz":MODES[opts.mode]?opts.mode:"cu",dout:pz?!!pz.d:!!opts.dout&&md.start>0,start:md.start,cap:md.cap,cr:!pz&&!!md.cr,
    P:players.map(function(p){return {id:p.id,name:p.name,bot:p.bot||0};}),
    over:false,
    sc:players.map(function(){return {rounds:[],fin:null,done:false};}),
    last:{n:0}};
}
function roundPts(rd){if(!rd||rd.bust)return 0;var s=0;for(var i=0;i<rd.d.length;i++)s+=rd.d[i].p;return s;}
function total(g,pi){var s=0,r=g.sc[pi].rounds;for(var i=0;i<r.length;i++)s+=roundPts(r[i]);return s;}
function left(g,pi){return g.start?g.start-total(g,pi):0;}
function dartsUsed(g,pi){var s=0,r=g.sc[pi].rounds;for(var i=0;i<r.length;i++)s+=r[i].d.length;return s;}
/* 지금 던지는 차례(라운드) 번호. 다 끝났으면 -1 */
function turnOf(g,pi){
  var s=g.sc[pi]; if(s.done) return -1;
  var n=s.rounds.length, rd=s.rounds[n-1];
  return (rd&&!rd.end)?n-1:n;
}
/* 이 사람의 한 차례가 끝났을 때. 판이 끝나는 조건은 여기 한 곳 */
function endTurn(g,pi){
  var s=g.sc[pi]; s.rounds[s.rounds.length-1].end=true;
  if(s.fin||s.rounds.length>=g.cap) s.done=true;
  for(var i=0;i<g.sc.length;i++) if(!g.sc[i].done) return;
  g.over=true;
}
/* 한 발 던지기. 성공하면 true */
function throwDart(g,pi,x,y){
  var t=turnOf(g,pi); if(t<0) return false;
  var s=g.sc[pi], rd=s.rounds[t];
  if(!rd){rd={d:[],bust:false,end:false};s.rounds[t]=rd;}
  /* 저장하는 좌표(0.1mm)로 점수를 매깁니다 → 다시 계산해도 항상 같은 점수 */
  if(x!=null&&y!=null){x=Math.round(x*10)/10;y=Math.round(y*10)/10;}else{x=null;y=null;}
  var before=left(g,pi), h=score(x,y);
  rd.d.push({x:x,y:y,p:h.p,l:h.l});
  var bust=false,fin=false,done=rd.d.length>=3;
  if(g.start){
    var nl=before-h.p;
    if(nl<0||(g.dout&&nl===1)||(nl===0&&g.dout&&!h.dbl)){bust=true;rd.bust=true;done=true;}
    else if(nl===0){fin=true;done=true;s.fin={round:t,darts:dartsUsed(g,pi)};}
  }else if(g.cr&&crSum(g,pi)>=21){fin=true;done=true;s.fin={round:t,darts:dartsUsed(g,pi)};}
  g.last={n:g.last.n+1,pi:pi,x:x,y:y,p:h.p,l:h.l,bust:bust,fin:fin,i:rd.d.length-1,r:t};
  if(done) endTurn(g,pi);
  return true;
}
/* 시간 초과·자리 비움: 남은 다트를 0점으로 채우고 이 차례를 끝냅니다 */
function skipTurn(g,pi){
  var t=turnOf(g,pi); if(t<0) return false;
  var s=g.sc[pi], rd=s.rounds[t];
  if(!rd){rd={d:[],bust:false,end:false};s.rounds[t]=rd;}
  while(rd.d.length<3) rd.d.push({x:null,y:null,p:0,l:"-"});
  g.last={n:g.last.n+1,pi:pi,x:null,y:null,p:0,l:"시간 초과",bust:false,fin:false,i:2,r:t,skip:true};
  endTurn(g,pi);
  return true;
}
/* 순위. 같은 값이면 같은 등수. 카운트업: 합계 높은 순. 01: 끝낸 사람(다트 적게 쓴 순) → 남은 점수 적은 순 */
function ranking(g){
  var a=g.P.map(function(_,pi){return {pi:pi,total:total(g,pi),left:left(g,pi),fin:g.sc[pi].fin,best:bestTurn(g,pi),marks:g.cr?crSum(g,pi):0};});
  function key(o){
    if(g.cr) return o.fin? -100000+o.fin.darts : -o.marks;
    if(!g.start) return -o.total;
    return o.fin? -100000+o.fin.darts : o.left;
  }
  a.sort(function(p,q){return key(p)-key(q)||p.pi-q.pi;});
  for(var i=0;i<a.length;i++) a[i].rank=(i>0&&key(a[i])===key(a[i-1]))?a[i-1].rank:i+1;
  return a;
}
function bestTurn(g,pi){var b=0,r=g.sc[pi].rounds;for(var i=0;i<r.length;i++)b=Math.max(b,roundPts(r[i]));return b;}
function bulls(g,pi){var c=0,r=g.sc[pi].rounds;for(var i=0;i<r.length;i++)for(var j=0;j<r[i].d.length;j++)if(r[i].d[j].l.indexOf("불")===0)c++;return c;}

/* 봇이 겨눌 곳 + 흩어짐. rnd: 0~1 난수 함수. lv 1 쉬움, 2 보통, 3 어려움 */
var SIG={1:40,2:23,3:11};
function botTarget(g,pi){
  if(g.cr){var cm=crMarks(g,pi);for(var ci=0;ci<6;ci++)if(cm[CRN[ci]]<3)return spot(CRN[ci],3);return spot(25,1);}
  if(!g.start) return spot(20,3);
  var l=left(g,pi);
  if(g.dout){
    if(l===50) return spot(25,1);
    if(l<=40&&l%2===0) return spot(l/2,2);
    if(l<=41) return spot(1,1);                       /* 홀수 → 1 을 맞혀 짝수로 */
    if(l<=60) return spot(l-40,1);                    /* 40 을 남김 */
    return spot(20,3);
  }
  if(l===50) return spot(25,1);
  if(l<=20) return spot(l,1);
  if(l<=40&&l%2===0) return spot(l/2,2);
  if(l<=60&&l%3===0) return spot(l/3,3);
  if(l<=40) return spot(l-20>0?l-20:1,1);
  if(l<=60) return spot(l-40,1);
  return spot(20,3);
}
function gauss(rnd){var u=Math.max(1e-9,rnd()),v=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
function botThrow(g,pi,rnd){
  var t=botTarget(g,pi), s=SIG[g.P[pi].bot]||SIG[2];
  return {x:t.x+gauss(rnd)*s,y:t.y+gauss(rnd)*s};
}
/* 상태가 규칙에 맞는지 (검사용). 문제 목록을 돌려줍니다 */
function audit(g){
  var bad=[],all=true;
  for(var pi=0;pi<g.P.length;pi++){
    var s=g.sc[pi]; if(!s.done) all=false;
    if(s.rounds.length>g.cap) bad.push("라운드 상한 넘음 "+pi);
    for(var r=0;r<s.rounds.length;r++){
      var rd=s.rounds[r]; if(!rd){bad.push("빈 라운드 "+pi+":"+r);continue;}
      if(rd.d.length>3||rd.d.length<1) bad.push("다트 수 이상 "+pi+":"+r);
      if(r<s.rounds.length-1&&!rd.end) bad.push("안 끝난 앞 차례 "+pi+":"+r);
      for(var j=0;j<rd.d.length;j++){var h=score(rd.d[j].x,rd.d[j].y);if(h.p!==rd.d[j].p)bad.push("점수 불일치 "+pi+":"+r+":"+j);}
    }
    if(g.start){
      var l=left(g,pi);
      if(l<0) bad.push("남은 점수 음수 "+pi);
      if(g.dout&&l===1) bad.push("2배 마무리인데 1 남음 "+pi);
      if(!!s.fin!==(l===0)) bad.push("끝냄 표시 불일치 "+pi);
      if(s.fin&&!s.done) bad.push("끝냈는데 계속 던짐 "+pi);
    }
    if(g.cr){
      if(!!s.fin!==(crSum(g,pi)>=21)) bad.push("크리켓 끝냄 표시 불일치 "+pi);
      if(s.fin&&!s.done) bad.push("끝냈는데 계속 던짐 "+pi);
    }
    if(s.done&&!s.fin&&s.rounds.length!==g.cap) bad.push("일찍 끝남 "+pi);
  }
  if(g.over!==all) bad.push("판 끝 표시 불일치");
  return bad;
}
var API={SEG:SEG,R:R,MODES:MODES,score:score,spot:spot,newGame:newGame,turnOf:turnOf,roundPts:roundPts,
  total:total,left:left,dartsUsed:dartsUsed,throwDart:throwDart,skipTurn:skipTurn,ranking:ranking,bestTurn:bestTurn,
  bulls:bulls,CRN:CRN,crMarks:crMarks,crSum:crSum,checkout:checkout,tLabel:tLabel,botTarget:botTarget,botThrow:botThrow,audit:audit};
if(typeof module!=="undefined"&&module.exports) module.exports=API;
root.DARTS=API;
})(typeof window!=="undefined"?window:globalThis);
