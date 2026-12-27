/* 새 3D 게임들이 함께 쓰는 "FPS · 핑" 작은 표시.
   쓰는 법: <script src="../g3kit/perf.js"></script> 한 줄이면 화면 구석에 저절로 붙습니다.
   - FPS: 브라우저가 1초 동안 화면을 몇 장 그렸는지. 그래픽 가속이 꺼진 곳(초당 30장까지만 그림)에서는 30을 넘지 않게 보여 줍니다.
   - 핑: 게임 방이 쓰는 Supabase 실시간 서버에 작은 신호를 보내고 "받았다"가 돌아오기까지 걸린 시간(ms).
     5초마다 한 번, 화면이 보일 때만 잽니다. 서버에 붙지 않는 시험 주소(?nodb, ?net=bc)에서는 "—" 로 둡니다.
   - 숫자는 1초에 한 번만 바뀌고 색도 천천히 바뀝니다(번쩍임 없음). 표시는 눌리지 않아 게임 조작을 막지 않습니다.
   - 주소에 ?noperf 를 붙이면 숨깁니다. */
(function(){
"use strict";
var Q=location.search;
if(/[?&]noperf/.test(Q)||window.G3PERF) return;
var P=window.G3PERF={fps:0,ping:-1};

var css=document.createElement("style");
css.textContent="#g3perf{position:fixed;left:calc(6px + env(safe-area-inset-left));top:calc(2px + env(safe-area-inset-top));z-index:18;pointer-events:none;"+
  "font:600 10px/1.25 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:rgba(230,236,242,.72);background:rgba(8,12,16,.42);"+
  "border-radius:6px;padding:1px 6px;letter-spacing:.2px;white-space:nowrap;user-select:none;-webkit-user-select:none}"+
  /* 게임 중 위쪽 줄(#hud)을 표시 높이만큼 살짝 내려 글자가 겹치지 않게 */
  "#hud{padding-top:calc(19px + env(safe-area-inset-top))!important}"+
  "@media (min-width:800px) and (min-height:600px){#g3perf{font-size:12px}#hud{padding-top:calc(21px + env(safe-area-inset-top))!important}}"+
  "#g3perf b{font-weight:700;transition:color 1.2s}#g3perf .ok{color:#7fd69a}#g3perf .mid{color:#f2c46a}#g3perf .bad{color:#f08a7a}";
document.head.appendChild(css);
var el=null,fE=null,pE=null;
function mount(){
  if(el) return;
  el=document.createElement("div");el.id="g3perf";el.setAttribute("aria-hidden","true");
  el.innerHTML="<b class='f'>--</b> FPS · 핑 <b class='p'>—</b>";
  fE=el.querySelector(".f");pE=el.querySelector(".p");
  document.body.appendChild(el);
}
function cls(e,c){if(e.className!==c)e.className=c;}

/* FPS: requestAnimationFrame 횟수 */
var n=0,t0=0;
function tick(now){
  requestAnimationFrame(tick);
  if(!t0){t0=now;return;}
  n++;
  if(now-t0>=1000){
    var f=Math.round(n*1000/(now-t0));n=0;t0=now;
    var soft=(window.G3GPU&&G3GPU.soft)||(window.GV&&GV.soft3d);
    if(soft&&f>30)f=30;
    P.fps=f;
    if(fE){var s=String(f);if(fE.textContent!==s)fE.textContent=s;cls(fE,"f "+(f>=50||(soft&&f>=28)?"ok":f>=25?"mid":"bad"));}
  }
}
document.addEventListener("visibilitychange",function(){n=0;t0=0;});

/* 핑: 실시간 서버 왕복 시간 */
var ch=null,ready=false,busy=false;
function showPing(ms){
  P.ping=ms;
  if(!pE) return;
  var s=ms<0?"—":ms+"ms";if(pE.textContent!==s)pE.textContent=s;
  cls(pE,"p"+(ms<0?"":ms<100?" ok":ms<250?" mid":" bad"));
}
function ping(){
  if(!ready||busy||document.hidden) return;
  busy=true;var s=performance.now();
  ch.send({type:"broadcast",event:"p",payload:{}}).then(function(r){
    busy=false;showPing(r==="ok"?Math.round(performance.now()-s):-1);
  },function(){busy=false;showPing(-1);});
}
function startPing(){
  if(/[?&]nodb/.test(Q)||/[?&]net=bc/.test(Q)||!window.G3NET||!G3NET.sb) return;
  G3NET.sb().then(function(c){
    var me=(G3NET.cid&&G3NET.cid())||Math.random().toString(36).slice(2,10);
    ch=c.channel("g3ping-"+me,{config:{broadcast:{ack:true,self:false}}});
    ch.subscribe(function(st){
      if(st==="SUBSCRIBED"){ready=true;ping();}
      else if(st==="CHANNEL_ERROR"||st==="TIMED_OUT"||st==="CLOSED"){ready=false;showPing(-1);}
    });
  }).catch(function(){});
  setInterval(ping,5000);
  document.addEventListener("visibilitychange",function(){if(!document.hidden)ping();});
}

function go(){mount();requestAnimationFrame(tick);startPing();}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",go);else go();
})();
