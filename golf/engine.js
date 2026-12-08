/* 골프 규칙 두뇌. 화면·물리·시간·통신을 모릅니다.
   모두 같은 홀을 동시에 칩니다. 적게 친 사람이 이깁니다. 물·코스 밖은 벌타 1. 한 홀은 파+4 에서 그만 칩니다. */
(function(root){
"use strict";
var OVER=4;
/* holes: [{i:홀 번호, pin:깃발 자리, wind:[x,z], par}] */
function newGame(players,holes){
  return {holes:holes,h:0,wait:false,over:false,P:players.map(function(p){return {id:p.id,name:p.name,bot:p.bot||0,card:[],n:0,x:0,z:0,done:false,sn:0,last:null,lp:0};})};
}
function par(g){return g.holes[g.h].par;}
function cap(g){return par(g)+OVER;}
function total(p){var s=0;for(var i=0;i<p.card.length;i++)s+=p.card[i];return s+(p.done?0:p.n);}
/* 파 대비. 아직 안 끝난 홀은 빼고 셉니다 */
function rel(g,p){var s=0;for(var i=0;i<p.card.length;i++)s+=p.card[i]-g.holes[i].par;return s;}
function settle(g){
  for(var i=0;i<g.P.length;i++) if(!g.P[i].done) return;
  if(g.h>=g.holes.length-1) g.over=true; else g.wait=true;
}
function end(g,p,v){p.done=true;p.card.push(Math.min(v,cap(g)));settle(g);}
/* 한 번 침. res={st:ok|hole|water|ob,x,z} */
function shot(g,pi,in_,res,dur,hits){
  var p=g.P[pi]; if(!p||p.done||g.over||g.wait) return false;
  if(!res||["ok","hole","water","ob"].indexOf(res.st)<0||!isFinite(res.x)||!isFinite(res.z)) return false;
  var pen=res.st==="water"||res.st==="ob"?1:0;
  p.sn++;p.last={sn:p.sn,h:g.h,in:in_,fx:p.x,fz:p.z,x:res.x,z:res.z,st:res.st,dur:dur||0};
  p.n+=1+pen;p.x=res.x;p.z=res.z;
  /* 공 날리기: 맞은 공은 날아간 자리에서 다시 칩니다. 물이나 코스 밖으로 날아가면 공 주인이 벌타 1, 홀에 들어가면 그대로 홀인. 그 사이 이미 친 공, 아직 티에 있는 공은 그대로 */
  (hits||[]).forEach(function(t){
    var q=g.P[t.pi];if(!q||q===p||q.done||q.n<1||t.sn!==q.sn||!isFinite(t.x)||!isFinite(t.z))return;
    q.sn++;q.x=t.x;q.z=t.z;q.last={sn:q.sn,h:g.h,knock:true,by:pi,bysn:p.sn,st:t.st,x:t.x,z:t.z,dur:dur||0};p.kn=(p.kn||0)+1;
    if(t.st==="hole")end(g,q,q.n);
    else if(t.st==="water"||t.st==="ob"){q.n++;if(q.n>=cap(g))end(g,q,cap(g));}
  });
  if(res.st==="hole") end(g,p,p.n);
  else if(p.n>=cap(g)) end(g,p,cap(g));
  return true;
}
/* 시간 초과·자리 비움: 1타만 더해짐 */
function skip(g,pi){
  var p=g.P[pi]; if(!p||p.done||g.over||g.wait) return false;
  p.sn++;p.last={sn:p.sn,h:g.h,skip:true,x:p.x,z:p.z};p.n++;
  if(p.n>=cap(g)) end(g,p,cap(g));
  return true;
}
function next(g){
  if(!g.wait||g.over) return false;
  g.h++;g.wait=false;g.P.forEach(function(p){p.n=0;p.x=0;p.z=0;p.done=false;});
  return true;
}
function ranking(g){
  var a=g.P.map(function(p,pi){return {pi:pi,score:total(p),rel:rel(g,p)};});
  a.sort(function(p,q){return p.score-q.score||p.pi-q.pi;});
  for(var i=0;i<a.length;i++)a[i].rank=i&&a[i].score===a[i-1].score?a[i-1].rank:i+1;
  return a;
}
function stats(g,p){
  var o={bd:0,eg:0,ace:0,pr:0,rel:rel(g,p),lp:p.lp||0,h:p.card.length};
  p.card.forEach(function(n,i){var d=n-g.holes[i].par;if(n===1)o.ace++;if(d<=-2)o.eg++;else if(d===-1)o.bd++;else if(d===0)o.pr++;});
  return o;
}
function term(n,par){var d=n-par;return n===1?"홀인원!":d<=-3?"알바트로스!":d===-2?"이글!":d===-1?"버디!":d===0?"파":d===1?"보기":d===2?"더블 보기":"+"+d;}
function relTxt(d){return d===0?"E":d>0?"+"+d:String(d);}
function audit(g){
  var bad=[];
  g.P.forEach(function(p,i){
    var want=g.over||g.wait||p.done?g.h+1:g.h;if(p.card.length!==want)bad.push("홀 수 "+i+" "+p.card.length+"/"+want);
    p.card.forEach(function(n,k){if(n<1||n>g.holes[k].par+OVER)bad.push("타수 "+i+":"+k+"="+n);});
    if(!p.done&&p.n>=cap(g))bad.push("한계 넘음 "+i);
  });
  return bad;
}
var API={OVER:OVER,newGame:newGame,par:par,cap:cap,total:total,rel:rel,shot:shot,skip:skip,next:next,ranking:ranking,stats:stats,term:term,relTxt:relTxt,audit:audit};
if(typeof module!=="undefined"&&module.exports)module.exports=API;
root.GOLF=API;
})(typeof window!=="undefined"?window:globalThis);
