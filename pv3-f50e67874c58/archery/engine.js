/* 바람 양궁: 순수 규칙(화면·방과 무관). window.AR
   - 모두 같은 판 번호(seed)의 같은 바람을 각자 쏩니다. 화살 번호(i)와 그 화살을 준비한 뒤 흐른 시간(t)으로 바람이 정해집니다.
   - 화살이 꽂히는 곳 = 놓는 순간의 조준점 + 바람에 밀린 만큼. 무작위는 없습니다(같은 입력이면 방장과 내 기기의 결과가 같음).
   - 길이는 m, 과녁 가운데가 (0,0), x 는 오른쪽, y 는 위. */
(function(root){
"use strict";
var DIST=50,R=.61,RING=.061,SHAFT=.003,KX=.07,KY=.028,SHOT_MS=20000,FLY_MS=2600;
var TOTS=[6,12,18],WINDS={1:{n:"산들바람",lo:.3,hi:2.6,g:.22},2:{n:"보통 바람",lo:1,hi:5,g:.3},3:{n:"돌풍",lo:2.2,hi:8,g:.42}};
function rng(a){a=a>>>0;return function(){a=(a+0x6D2B79F5)>>>0;var t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
/* 화살마다의 바탕 바람: 판마다 큰 방향이 있고, 화살이 넘어갈 때마다 천천히 돌고 세졌다 약해졌다 합니다 */
function base(seed,i,lv){
  var W=WINDS[lv]||WINDS[2],m=rng(seed*7919+13),d0=m()*6.2832,p1=m()*6.2832,p2=m()*6.2832,f1=.55+m()*.35,f2=.7+m()*.5;
  var r=rng(seed*104729+i*7907+71),j1=r(),j2=r();
  var u=.5+.38*Math.sin(i*f2+p2)+(j1-.5)*.24;u=u<0?0:u>1?1:u;
  return {s:W.lo+(W.hi-W.lo)*u,th:d0+1.15*Math.sin(i*f1+p1)+(j2-.5)*.5,g:W.g,a:r()*6.2832,b:r()*6.2832,c:r()*6.2832};
}
/* t 초 때의 바람. sp 세기(m/s), th 부는 쪽(0 = 오른쪽, 90도 = 과녁 쪽), cx 옆바람(+ 오른쪽으로 밀림), tl 뒷바람(+ 위로 뜸) */
function wind(seed,i,lv,t){
  var b=base(seed,i,lv);t=+t||0;
  var k=1+b.g*(.62*Math.sin(t*1.19+b.a)+.38*Math.sin(t*2.83+b.b));
  var sp=Math.max(0,b.s*k),th=b.th+.3*b.g/.3*Math.sin(t*.71+b.c)*.6;
  return {sp:sp,th:th,cx:sp*Math.cos(th),tl:sp*Math.sin(th)};
}
function r3(v){return Math.round(v*1000)/1000;}
function hit(seed,i,lv,ax,ay,t){var w=wind(seed,i,lv,t);return {x:r3(ax+KX*w.cx),y:r3(ay+KY*w.tl)};}
/* 점수: 금에 닿으면 높은 점수. X = 가운데 작은 원 */
function score(x,y){
  var d=Math.sqrt(x*x+y*y)-SHAFT;if(d<0)d=0;
  if(d>=R) return {s:0,X:0};
  return {s:10-Math.floor(d/RING),X:d<RING/2?1:0};
}
function okShot(a,tot){return a&&typeof a.ax==="number"&&typeof a.ay==="number"&&Math.abs(a.ax)<=2&&Math.abs(a.ay)<=2&&a.ms>=0&&a.ms<=SHOT_MS+800&&a.i>=0&&a.i<tot&&a.i===Math.floor(a.i);}
function newP(p,now){return {id:p.id,name:p.name,bot:p.bot||0,j:now,at:now,dl:now+SHOT_MS+4500,sh:[],n:0,sc:0,tn:0,xn:0,dead:0};}
/* 화살 하나를 적음. h = null 이면 못 쏜 화살(M) */
function add(p,h,tot,now){
  var s=h?score(h.x,h.y):{s:0,X:0};
  p.sh.push(h?[Math.round(h.x*1000),Math.round(h.y*1000),s.X?11:s.s]:[0,0,-1]);
  p.n=p.sh.length;p.sc+=s.s;if(s.s===10)p.tn++;if(s.X)p.xn++;
  p.at=now;p.dl=now+FLY_MS+SHOT_MS+3000;if(p.n>=tot)p.dead=1;
  return s;
}
/* 등수: 점수 → 10점 수 → X 수. 모두 같으면 같은 등수 */
function ranks(P){
  var o=P.map(function(p,i){return i;}).sort(function(a,b){return P[b].sc-P[a].sc||P[b].tn-P[a].tn||P[b].xn-P[a].xn||a-b;}),rk=[];
  o.forEach(function(i,k){var q=k>0?P[o[k-1]]:null,p=P[i];rk[i]=q&&q.sc===p.sc&&q.tn===p.tn&&q.xn===p.xn?rk[o[k-1]]:k+1;});
  return rk;
}
function gauss(rand){var u=0,v=0;while(u===0)u=rand();v=rand();return Math.sqrt(-2*Math.log(u))*Math.cos(6.2832*v);}
/* 봇: 바람을 읽고 반대로 겨누되, 수준에 따라 덜 읽거나 손이 흔들림. {ax,ay,ms} */
var BOT={1:{sd:.16,rd:.5,lo:4,hi:10},2:{sd:.09,rd:.28,lo:3.5,hi:9},3:{sd:.042,rd:.1,lo:3,hi:8}};
function bot(seed,i,lv,blv,rand){
  var B=BOT[blv]||BOT[2],t=B.lo+rand()*(B.hi-B.lo),w=wind(seed,i,lv,t),k=1+gauss(rand)*B.rd;
  var ax=-KX*w.cx*k+gauss(rand)*B.sd,ay=-KY*w.tl*k+gauss(rand)*B.sd;
  ax=Math.max(-1.9,Math.min(1.9,ax));ay=Math.max(-1.9,Math.min(1.9,ay));
  return {ax:r3(ax),ay:r3(ay),ms:Math.round(t*1000)};
}
var AR={DIST:DIST,R:R,RING:RING,KX:KX,KY:KY,SHOT_MS:SHOT_MS,FLY_MS:FLY_MS,TOTS:TOTS,WINDS:WINDS,rng:rng,wind:wind,hit:hit,score:score,okShot:okShot,newP:newP,add:add,ranks:ranks,bot:bot};
if(typeof module!=="undefined"&&module.exports)module.exports=AR;else root.AR=AR;
})(typeof window!=="undefined"?window:this);
