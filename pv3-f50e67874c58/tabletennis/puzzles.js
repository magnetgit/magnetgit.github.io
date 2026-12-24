/* 탁구 연습·도전: 공 기계가 던지는 공을 받아쳐 과녁을 맞히는 문제. window.TT_PZ
   좌표는 내 쪽에서 본 것(나는 z<0, 상대 쪽 탁구대는 z 0~1.37, x -0.76~0.76).
   z = 과녁 [x0,x1,z0,z1] 목록, alt = 과녁이 차례로 하나씩만 켜짐, n = 던지는 공 수, need = 채울 수,
   goal: "tg" 과녁 맞히기 · "row" 실수 없이 이어서 넘기기 · "smash" 스매시로 넘기기
   f = 공 기계: v 빠르기(m/s), x 내 쪽에 떨어지는 옆 자리, d 깊이(네트에서 내 쪽으로 몇 m), gap 공 사이 시간(초), sp 회전
   공이 떨어지는 자리는 문제마다 정해진 씨앗으로 뽑아서 누구에게나 같습니다. 모든 문제는 계산으로 풀리는 것을 확인했습니다(_ops 가 아니라 game-src 의 pzcheck.js). */
(function(){
"use strict";
var L=[-.76,-.05],Rt=[.05,.76],W=[-.76,.76];
function Z(x,z0,z1){return [x[0],x[1],z0,z1];}
var C=[
{t:"넘기기만 해요",goal:"row",n:8,need:5,z:[],f:{v:[3.1,3.3],x:[-.15,.15],d:[.75,.9],gap:2.1}},
{t:"왼쪽 반",goal:"tg",n:8,need:4,z:[Z(L,.1,1.37)],f:{v:[3.1,3.4],x:[-.2,.2],d:[.7,.9],gap:2.1}},
{t:"오른쪽 반",goal:"tg",n:8,need:4,z:[Z(Rt,.1,1.37)],f:{v:[3.1,3.4],x:[-.2,.2],d:[.7,.9],gap:2.1}},
{t:"깊게 보내기",goal:"tg",n:8,need:4,z:[Z(W,.85,1.37)],f:{v:[3.2,3.5],x:[-.3,.3],d:[.7,.9],gap:2.0}},
{t:"짧게 떨어뜨리기",goal:"tg",n:8,need:4,z:[Z(W,.1,.6)],f:{v:[3.2,3.5],x:[-.3,.3],d:[.7,.9],gap:2.0}},
{t:"좌우 번갈아",goal:"tg",alt:1,n:10,need:5,z:[Z(L,.1,1.37),Z(Rt,.1,1.37)],f:{v:[3.3,3.6],x:[-.35,.35],d:[.7,.95],gap:1.9}},
{t:"열 번 이어서",goal:"row",n:14,need:10,z:[],f:{v:[3.4,3.9],x:[-.5,.5],d:[.65,.95],gap:1.7}},
{t:"스매시!",goal:"smash",n:8,need:3,z:[],f:{v:[3.0,3.3],x:[-.2,.2],d:[.7,.9],gap:2.2}},
{t:"깊은 구석",goal:"tg",n:10,need:4,z:[[-.76,-.3,.8,1.37],[.3,.76,.8,1.37]],f:{v:[3.4,3.8],x:[-.4,.4],d:[.7,.95],gap:1.9}},
{t:"빠른 공 좌우",goal:"tg",alt:1,n:12,need:6,z:[Z(L,.1,1.37),Z(Rt,.1,1.37)],f:{v:[4.0,4.5],x:[-.5,.5],d:[.75,1.0],gap:1.5}},
{t:"짧게, 깊게",goal:"tg",alt:1,n:12,need:6,z:[Z(W,.1,.6),Z(W,.9,1.37)],f:{v:[3.5,4.0],x:[-.45,.45],d:[.7,.95],gap:1.7}},
{t:"네 구석 돌기",goal:"tg",alt:1,n:14,need:6,z:[[-.76,-.2,.1,.68],[.2,.76,.1,.68],[.2,.76,.75,1.37],[-.76,-.2,.75,1.37]],f:{v:[3.8,4.4],x:[-.5,.5],d:[.7,1.0],gap:1.6}}];
function rng(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
/* 오늘의 문제: 날짜 숫자로 틀과 수치를 고름. 모두 같은 문제 */
var DT=[
 function(r){var s=r()<.5;return {t:s?"왼쪽 반":"오른쪽 반",goal:"tg",n:10,need:5+Math.floor(r()*2),z:[Z(s?L:Rt,.1,1.37)]};},
 function(r){var s=r()<.5;return {t:s?"깊게 보내기":"짧게 떨어뜨리기",goal:"tg",n:10,need:5,z:[s?Z(W,.85,1.37):Z(W,.1,.6)]};},
 function(r){return {t:"좌우 번갈아",goal:"tg",alt:1,n:12,need:6+Math.floor(r()*2),z:[Z(L,.1,1.37),Z(Rt,.1,1.37)]};},
 function(r){return {t:"이어서 넘기기",goal:"row",n:16,need:9+Math.floor(r()*4),z:[]};},
 function(r){return {t:"깊은 구석",goal:"tg",n:12,need:4+Math.floor(r()*2),z:[[-.76,-.3,.8,1.37],[.3,.76,.8,1.37]]};},
 function(r){return {t:"짧게, 깊게",goal:"tg",alt:1,n:12,need:6,z:[Z(W,.1,.6),Z(W,.9,1.37)]};}];
function daily(day){
  var r=rng(day*7919+13),p=DT[Math.floor(r()*DT.length)](r),v=3.3+r()*.7,sx=.25+r()*.25;
  p.f={v:[v,v+.45],x:[-sx,sx],d:[.7,.95],gap:+(2.05-(v-3.3)*.5).toFixed(2)};p.seed=day*31+7;return p;
}
/* 공 기계 연습(끝없이): 수준 1~3 */
var FREE={1:{v:[3.0,3.3],x:[-.2,.2],d:[.75,.9],gap:2.2},2:{v:[3.4,4.0],x:[-.45,.45],d:[.7,.95],gap:1.8},3:{v:[4.1,4.8],x:[-.6,.6],d:[.7,1.05],gap:1.4}};
/* k 번째 공(내 쪽 좌표): 기계는 상대 쪽 끝 뒤에서 던짐. K = window.TT */
function feed(K,f,seed,k){
  var r=rng((seed|0)*1009+k*7717+1),v=f.v[0]+r()*(f.v[1]-f.v[0]),tx=f.x[0]+r()*(f.x[1]-f.x[0]),tz=-(f.d[0]+r()*(f.d[1]-f.d[0]));
  var x0=(r()*2-1)*.12,y0=.3,z0=K.HL+.3,dx=tx-x0,dz=tz-z0,d=Math.hypot(dx,dz),t=d/v,vy=(K.R-y0+.5*K.GR*t*t)/t;
  return {x:x0,y:y0,z:z0,vx:dx/d*v,vy:vy,vz:dz/d*v,sp:f.sp||0};
}
window.TT_PZ={C:C,daily:daily,FREE:FREE,feed:feed,rng:rng};
})();
