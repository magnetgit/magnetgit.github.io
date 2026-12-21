/* 그래픽 가속이 꺼져 CPU 로 3D 를 그리는 브라우저(엣지·크롬 설정의 '그래픽 가속 사용' 끔 등)를 알아보고,
   그럴 때 3D 그림을 가볍게 하는 공용 도구입니다. 골프에서 쓰던 방법을 모든 3D 게임이 같이 씁니다.
   - 계단 현상 줄이기(안티에일리어싱) 끔, 그리는 화면 크기를 약 36만 화소로 제한
   - 그림자는 부드러운 방식 대신 단순한 방식, 텍스처 비등방 필터 끔
   - 3D 화면은 초당 30장까지만 그림
   - 시작 화면에 "그래픽 가속을 켜 주세요" 안내
   주소에 ?soft3d 를 붙이면 일부러 켜고, ?hard3d 를 붙이면 끕니다(시험용). */
(function(){
"use strict";
var G=window.G3GPU={soft:false,noaccel:false,renderer:""};
var q=location.search;
try{
  var c=document.createElement("canvas"),g=c.getContext("webgl2")||c.getContext("webgl");
  if(!g){G.noaccel=true;}
  else{
    var e=g.getExtension("WEBGL_debug_renderer_info");G.renderer=e?String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)):"";
    G.noaccel=/swiftshader|llvmpipe|softpipe|basic render|software|warp|microsoft basic/i.test(G.renderer);
    var x=g.getExtension("WEBGL_lose_context");if(x)x.loseContext();
  }
}catch(_){}
G.soft=/[?&]soft3d/.test(q)?true:/[?&]hard3d/.test(q)?false:G.noaccel;
/* 그릴 화소 비율. W,H 는 CSS 크기 */
G.ratio=function(W,H,max){
  var pr=Math.min(window.devicePixelRatio||1,max||2);
  if(G.soft)pr=Math.max(.3,Math.min(pr,Math.sqrt(360000/Math.max(1,W*H))));
  return pr;
};
/* WebGLRenderer 에 넘길 설정에 가벼운 값을 덮어씀 */
G.opts=function(o){if(G.soft)o.antialias=false;return o;};
/* 만든 뒤에 한 번: 그림자·비등방 필터를 가볍게 */
G.tune=function(ren,T){
  if(!G.soft||!ren) return ren;
  try{ren.capabilities.getMaxAnisotropy=function(){return 1;};}catch(_){}
  if(ren.shadowMap&&ren.shadowMap.enabled&&T)ren.shadowMap.type=T.BasicShadowMap;
  return ren;
};
/* 빛 하나의 그림자 지도 크기 */
G.shadow=function(n){return G.soft?Math.min(n,512):n;};
/* 그릴 차례인지: 가속이 꺼졌으면 초당 30장까지만. now 는 requestAnimationFrame 의 시간 */
var last=0;
G.go=function(now){
  if(!G.soft) return true;
  if(now-last<30) return false;
  last=now;return true;
};
/* 시작 화면에 안내 한 줄(번쩍이지 않는 차분한 노란 글씨). before: 이 요소 앞에 넣음 */
G.notice=function(before){
  if(!G.noaccel||!before||!before.parentNode||document.getElementById("g3gpuNote")) return;
  var p=document.createElement("p");p.id="g3gpuNote";p.className="dim";
  p.style.cssText="color:#f2b63c;font-size:13px;line-height:1.5;margin:6px 0";
  p.textContent="이 브라우저는 그래픽 가속이 꺼져 있어 3D 화면을 가볍게 줄여 보여 드려요. 더 부드럽게 하려면 브라우저 설정 > 시스템에서 '그래픽 가속 사용'을 켜고 브라우저를 다시 시작해 주세요.";
  before.parentNode.insertBefore(p,before);
};
/* 시작 화면의 '혼자 하기' 버튼 위에 자동으로 안내 */
function auto(){G.notice(document.getElementById("bSolo"));}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",auto);else auto();
/* 산 테마를 3D 장면에 입히는 공통 층(theme3d.js)을 함께 불러옴. 테마를 안 쓰는 사람은 three.js 를 건드리지 않음 */
(function(){var me=document.currentScript&&document.currentScript.src;if(!me||document.getElementById("g3th3dJs"))return;
  var s=document.createElement("script");s.id="g3th3dJs";s.src=me.replace(/gpu\.js.*$/,"theme3d.js?v=1221-flyfix-live");document.head.appendChild(s);})();
})();
