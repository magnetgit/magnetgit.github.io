/* 공용 로딩 화면: 새 모델·그림을 다 받을 때까지 3D 화면(#cv)을 가리고 포포가 몇 %인지, 몇 초 남았는지 알려 줍니다.
   옛 모양(코드 도형)이 먼저 보였다가 새 모델로 바뀌는 일이 없게 하려는 것입니다. 골프·볼링은 같은 모양을 자기 파일에 따로 갖고 있습니다.
   쓰는 법
   - <canvas id="cv"> 바로 뒤에 script 로 부름(늦게 부르면 옛 모양이 먼저 보임). 문구는 아래 SAY 에 폴더 이름으로 한 줄.
   - view.js 에서 three 를 받자마자 G3LOAD.three(T). 그 뒤 three 로 받는 파일(모델·그림)은 저절로 셈.
   - three 로 받지 않는 기다림(도구 import, 서버)은 G3LOAD.wait(약속, 최대 ms). 같은 약속을 그대로 돌려줌.
   - G3LOAD.end(f): 다 받았거나 포기했을 때 한 번.
   받을 것이 모두 끝나고 0.25초 잠잠하면 걷습니다. 못 받은 파일도 끝난 것으로 셉니다.
   갇히지 않게: 15초 동안 아무것도 더 오지 않거나 모두 40초가 지나면 걷고 그때 있는 모양으로 계속합니다.
   첫 화면·대기실에서는 아래 작은 카드, 판(#play)·상점(#look)에서는 화면 전체.
   받는 중에 '혼자 하기'·'시작'을 누르면 화면 전체로 보여 주고, 다 받은 뒤 저절로 이어서 누릅니다. */
(function(){
"use strict";
var SAY={
  archery:["바람 양궁","포포가 과녁을 세우는 중","#22301f","#10180f"],
  baseball:["한방 야구","포포가 야구장을 고르는 중","#1d3a2a","#0c1b13"],
  carom:["3구·4구","포포가 당구대를 닦는 중","#33211c","#120c10"],
  curling:["컬링","포포가 얼음판을 닦는 중","#1f3350","#0d1420"],
  darts:["다트","포포가 과녁을 거는 중","#2a2a22","#0d1218"],
  hills:["눈썰매 배달","포포가 썰매에 선물을 싣는 중","#2a4672","#14223c"],
  hockey:["에어하키","포포가 하키 테이블을 닦는 중","#1d2a4c","#0b1220"],
  pinball:["도깨비 야시장 핀볼","포포가 야시장에 등을 켜는 중","#2a2148","#120f20"],
  plane:["다락방 비행기","포포가 비행기를 손보는 중","#5a4030","#33241a"],
  pool:["포켓볼","포포가 당구대를 닦는 중","#33211c","#120c10"],
  quiz:["퀴즈쇼","포포가 참가자를 부르는 중","#1d2150","#0d1030"],
  snowdef:["눈고개 수비대","포포가 눈길을 다지는 중","#4a3a66","#0d1430"],
  tabletennis:["탁구","포포가 탁구대를 펴는 중","#1c3050","#0f1826"]
};
var STALL=15000,MAX=40000,QUIET=250;
var key=location.pathname.replace(/\/(index\.html)?$/,"").split("/").pop(),S=SAY[key]||["게임","포포가 준비하는 중","#22304a","#0e1626"];
var on=true,t0=Date.now(),tick=t0,quiet=0,p=.04,T3=false,holds=0,items=0,ended=0,W={},tw=0,big=false,again=null,ends=[],iv=0;
var B=document.body,el=document.createElement("div");
var st=document.createElement("style");
st.textContent="#cv{transition:opacity .35s ease}body.gwait #cv{opacity:0;transition:none}"+
"#load{position:fixed;left:50%;bottom:calc(18px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:9;background:rgba(16,18,30,.92);border:1px solid rgba(255,255,255,.18);border-radius:16px;padding:8px 16px 8px 10px;color:#fff;font-size:12px;pointer-events:none;max-width:calc(100vw - 20px);box-sizing:border-box}"+
"#load[hidden]{display:none}#load>div{display:flex;align-items:center;gap:10px}"+
"#ldM{width:52px;height:52px;flex:none}#ldM .bob{animation:g3ldbob 1.4s ease-in-out infinite;transform-origin:60px 110px}"+
"@keyframes g3ldbob{0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-5px) rotate(3deg)}}"+
"#load p{margin:0;display:flex;flex-direction:column;gap:3px;min-width:180px}#load b{font-size:14px}#ldT{white-space:nowrap;font-variant-numeric:tabular-nums}"+
"#load i{display:block;height:8px;border-radius:4px;background:rgba(255,255,255,.22);overflow:hidden}#load u{display:block;height:100%;width:0;background:#f2b63c;transition:width .25s linear}"+
"#load.full{inset:0;transform:none;max-width:none;border:0;border-radius:0;background:linear-gradient("+S[2]+","+S[3]+");display:flex;align-items:center;justify-content:center;pointer-events:auto}"+
"#load.full[hidden]{display:none}#load.full>div{flex-direction:column;text-align:center;gap:14px}#load.full #ldM{width:132px;height:132px}#load.full p{min-width:240px;gap:8px;align-items:stretch}#load.full b{font-size:22px}#load.full #ldT{font-size:15px}#load.full i{height:12px;border-radius:6px}"+
"@media (max-height:300px){#load.full #ldM{width:80px;height:80px}}"+
"@media (max-width:700px){#load:not(.full){bottom:calc(84px + env(safe-area-inset-bottom))}#load:not(.full) #ldM{width:44px;height:44px}#load:not(.full) #ldT{font-size:11px}}"+
"@media (prefers-reduced-motion:reduce){#ldM .bob{animation:none}#cv{transition:none}}";
document.head.appendChild(st);
el.id="load";
el.innerHTML='<div><svg id="ldM" viewBox="0 0 120 120" aria-hidden="true"><g class="bob"><path d="M22 50 30 12 54 36Z" fill="#f4f8ff" stroke="#b9c8de" stroke-width="2"/><path d="M98 50 90 12 66 36Z" fill="#f4f8ff" stroke="#b9c8de" stroke-width="2"/><path d="M30 40 33 22 44 36Z" fill="#f6b7b0"/><path d="M90 40 87 22 76 36Z" fill="#f6b7b0"/><ellipse cx="60" cy="62" rx="40" ry="34" fill="#f8fbff" stroke="#b9c8de" stroke-width="2"/><path d="M24 44Q60 22 96 44L94 54Q60 36 26 54Z" fill="#2c3e5c"/><rect x="36" y="34" width="48" height="16" rx="8" fill="#ff9d3b" stroke="#2c3e5c" stroke-width="3"/><rect x="42" y="38" width="16" height="5" rx="2.5" fill="#ffe1b8"/><ellipse cx="45" cy="64" rx="5" ry="6.5" fill="#22283a"/><ellipse cx="75" cy="64" rx="5" ry="6.5" fill="#22283a"/><circle cx="46.5" cy="61.500" r="1.8" fill="#fff"/><circle cx="76.500" cy="61.500" r="1.8" fill="#fff"/><ellipse cx="60" cy="76" rx="5" ry="3.6" fill="#22283a"/><path d="M52 82Q60 90 68 82" fill="none" stroke="#22283a" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="34" cy="76" rx="6" ry="3.5" fill="#ffc9c2"/><ellipse cx="86" cy="76" rx="6" ry="3.5" fill="#ffc9c2"/><path d="M30 92Q60 108 90 92L92 104Q60 118 28 104Z" fill="#e2483d"/></g></svg><p><b id="ldN"></b><span id="ldT"></span><i><u id="ldB"></u></i></p></div>';
el.querySelector("#ldN").textContent=S[0];
B.classList.add("gwait");B.appendChild(el);
var bar=el.querySelector("#ldB"),txt=el.querySelector("#ldT");
function draw(){
  var s=(Date.now()-t0)/1000,left=p>.15&&s>.6?Math.ceil(s/p*(1-p)):0,n=Math.round(p*100);
  bar.style.width=n+"%";txt.textContent=S[1]+"… "+n+"%"+(left?" · 약 "+left+"초 남음":"");
}
function touch(){tick=Date.now();}
function set(v){v=Math.min(.98,v);if(v>p){p=v;draw();}}
/* 파일마다 무게(모델 6, 그림 1). 모델 안에 든 그림(blob:)은 끝났는지만 봄 */
function sum(){var a=0,k;for(k in W)a+=W[k].w*W[k].f;if(tw)set(Math.min(holds>0&&!big?.4:1,.15+.83*a/Math.max(tw,12)));}
function add(u){u=String(u);if(W[u]||/^(blob|data):/.test(u))return;var w=/\.(glb|gltf)(\?|$)/.test(u)?6:1;if(w>1)big=true;W[u]={w:w,f:0};tw+=w;}
function three(T){
  if(!on||T3)return;T3=true;touch();set(.12);
  var M=T.DefaultLoadingManager,s0=M.itemStart,e0=M.itemEnd;
  M.itemStart=function(u){items++;add(u);quiet=0;return s0.apply(M,arguments);};
  M.itemEnd=function(u){ended++;quiet=0;if(on){touch();if(W[u])W[u].f=1;sum();}return e0.apply(M,arguments);};
  /* 큰 모델은 받는 만큼 조금씩 올라가게 */
  var L=T.FileLoader.prototype,l0=L.load;
  L.load=function(u,ok,pr,no){
    var k=this.manager.resolveURL((this.path||"")+u);
    return l0.call(this,u,ok,function(e){if(on){touch();var q=W[k]||W[u];if(q&&e&&e.total>0){q.f=Math.max(q.f,Math.min(.95,e.loaded/e.total));sum();}}if(pr)pr(e);},no);
  };
}
function wait(pr,ms){
  if(!on||!pr||!pr.then)return pr;
  var off=false,done=function(){if(off)return;off=true;setTimeout(function(){holds--;quiet=0;touch();},0);};   /* 뒤에 이어진 .then 이 먼저 돌게 한 박자 늦춤 */
  holds++;pr.then(done,done);if(ms)setTimeout(done,ms);
  return pr;
}
function stop(){
  if(!on)return;on=false;clearInterval(iv);
  ends.splice(0).forEach(function(f){try{f();}catch(e){}});
  p=1;draw();
  var a=again;again=null;
  requestAnimationFrame(function(){requestAnimationFrame(function(){
    el.hidden=true;el.classList.remove("full");B.classList.remove("gwait");
    try{window.dispatchEvent(new Event("resize"));}catch(e){}     /* 쉬고 있던 화면도 한 번 다시 그리게 */
    if(a&&a.isConnected&&!a.disabled)a.click();
  });});
}
function poll(){
  var now=Date.now();draw();
  if(now-t0>MAX||now-tick>STALL){stop();return;}
  if(T3&&holds<=0&&ended>=items){if(!quiet)quiet=now;else if(now-quiet>=QUIET)stop();}else quiet=0;
}
function shown(id){var e=document.getElementById(id);return !!(e&&!e.hidden);}
function full(){if(on)el.classList.toggle("full",!!again||shown("play")||shown("look"));}
document.addEventListener("click",function(e){
  if(!on||again)return;var b=e.target&&e.target.closest&&e.target.closest("#bSolo,#bStart");if(!b||b.disabled)return;
  e.preventDefault();e.stopImmediatePropagation();again=b;full();
},true);
document.addEventListener("DOMContentLoaded",function(){
  if(!on)return;
  import("three").catch(stop);                                /* 3D 도구를 못 받으면 바로 걷음 */
  var mo=new MutationObserver(full);["play","look"].forEach(function(id){var e=document.getElementById(id);if(e)mo.observe(e,{attributes:true,attributeFilter:["hidden"]});});full();
  /* 로그인한 사람은 산 꾸미기까지 입힌 모습으로 시작하게 계정을 기다림(최대 5초) */
  try{if(localStorage.getItem("yd-auth")&&window.G3NET&&G3NET.account)wait(G3NET.account(),5000);}catch(e){}
});
draw();iv=setInterval(poll,100);
window.G3LOAD={three:three,wait:wait,end:function(f){if(on)ends.push(f);else f();},stop:stop,busy:function(){return on;},state:function(){return {three:T3,holds:holds,items:items,ended:ended};}};
})();
