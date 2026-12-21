/* 라운지(게임 고르는 첫 화면)에 산 테마를 입힘.
   - 장면 테마(용의 화산·겨울 눈밤 등 27종): 요트 시절부터 쓰던 원래 테마 그림(yacht/theme.js 의 장면)을 화면 맨 뒤에 그대로 깝니다.
     날아가는 용·산타 썰매·벚나무·등대 같은 그 테마만의 장면이 그대로 나옵니다.
   - 색 테마(라벤더·민트·코랄·미드나잇·모카): 라운지 색(바탕·금색 글자·펠트·단추)을 그 테마 색으로 바꿉니다.
   - 테마가 없으면 지금 라운지 그대로(아무 파일도 더 받지 않음). 내 화면에서만 보입니다.
   - 장면 그림은 초당 30장 이하, 탭을 숨기면 멈춤, 움직임 줄이기를 켜면 한 장만(요트 theme.js 의 규칙 그대로).
   테마 이름(장착·미리보기 주소)은 theme3d.js 가 정하고, 라운지에서는 3D 를 그리지 않습니다(PROF.lounge.no3d).
   - 테마 이름을 정하는 theme3d.js 는 저장된 테마가 없으면 첫 화면을 다 그린 뒤에 불러옵니다(첫 로딩 줄이기, 12-18).
   쓰는 법: 라운지 페이지에 이 파일만 넣으면 됩니다. 이 파일이 theme3d.js 와 yacht/theme.js 를 불러옵니다. */
(function(){
"use strict";
if(window.G3LTH)return;
window.G3TH3D_GAME="lounge";
var me=document.currentScript&&document.currentScript.src||"";
var S={cur:null,busy:false,q:[]};
var VAR={bg:"--bg",accent:"--accent",brass:"--brass",felt:"--felt",felt2:"--felt2"};

function loadYT(cb){
  if(window.YTHEME)return cb();
  S.q.push(cb);if(S.busy)return;S.busy=true;
  var s=document.createElement("script");s.src=me.replace(/g3kit\/loungeth\.js.*$/,"yacht/theme.js?v=1218-p3d-live");
  s.onload=function(){S.busy=false;var q=S.q;S.q=[];q.forEach(function(f){try{f();}catch(e){}});};
  s.onerror=function(){S.busy=false;S.q=[];};
  document.head.appendChild(s);
}
/* 3D 풍경(pano3d.js): 그 테마의 3D 장면이 있으면 2D 그림 대신. 불러오지 못하면(오래된 기기 등) 2D 그림 그대로 */
var PANO=me.replace(/loungeth\.js.*$/,"pano3d.js?v=1218-p3d-live");
function loadPano(){if(!S.pano)S.pano=import(PANO).then(function(){return window.G3PANO;},function(){return null;});return S.pano;}
function css(o){var a=[];for(var k in VAR)if(o[k])a.push(VAR[k]+":"+o[k]);return a.join(";");}
function colors(c){
  var st=document.getElementById("g3lthc");
  if(!c){if(st)st.remove();document.documentElement.classList.remove("lthc");return;}
  if(!st){st=document.createElement("style");st.id="g3lthc";document.head.appendChild(st);}
  /* 밝은 화면·어두운 화면(기기 설정, 또는 라운지의 밝게/어둡게 고름) 각각 */
  st.textContent="html.lthc{"+css(c.l)+"}@media (prefers-color-scheme:dark){html.lthc:not([data-theme=\"light\"]){"+css(c.d)+"}}html.lthc[data-theme=\"dark\"]{"+css(c.d)+"}";
  document.documentElement.classList.add("lthc");
}
function scene(on){
  var cv=document.getElementById("siteBg");
  document.documentElement.classList.toggle("lth",!!(on&&cv));
  if(!cv)return;
  cv.style.zIndex="-1";cv.style.transition="opacity .9s ease";
  if(!cv.__lth){cv.__lth=1;cv.style.opacity="0";requestAnimationFrame(function(){requestAnimationFrame(function(){cv.style.opacity="1";});});}
}
function apply(k){
  if(k===S.cur)return;S.cur=k;
  if(!k){if(window.G3PANO)G3PANO.apply("");if(window.YTHEME)YTHEME.apply("");scene(false);colors(null);return;}
  loadYT(function(){
    if(S.cur!==k)return;
    var info=YTHEME.info(k)||{};
    if(!info.scene){if(window.G3PANO)G3PANO.apply("");YTHEME.apply("");scene(false);colors(info.col||null);return;}
    loadPano().then(function(P){
      if(S.cur!==k)return;
      var three=!!(P&&P.has(k));
      if(three){YTHEME.apply(k,{noScene:true});three=P.apply(k);}
      if(!three){if(P)P.apply("");YTHEME.apply(k);}
      scene(true);colors(null);
    });
  });
}
function check(){apply(window.G3TH3D&&G3TH3D.key()||"");}
/* theme3d 는 테마를 바꿀 때마다 resize 이벤트를 한 번 보냄 → 그때 켜고 끔 */
addEventListener("resize",function(){setTimeout(check,0);});
addEventListener("g3theme",function(){setTimeout(check,60);});
window.G3LTH={check:check};
/* 테마 이름 정하기(3D 게임과 같은 파일) */
/* 이 기기에 장착 테마가 저장돼 있으면 바로, 아니면 첫 화면을 다 그린 뒤 한가할 때 불러옴(첫 로딩에서 약 38KB 덜 받음) */
function th3d(){
  if(document.getElementById("g3th3dJs")||!me)return;
  var s=document.createElement("script");s.id="g3th3dJs";s.src=me.replace(/loungeth\.js.*$/,"theme3d.js?v=1221-flyfix-live");
  s.onload=function(){setTimeout(check,30);};document.head.appendChild(s);
}
var saved="";try{saved=localStorage.getItem("g3-th3d")||"";}catch(e){}
if(saved||/[?&]theme=/.test(location.search))th3d();
else{
  var idle=function(){(window.requestIdleCallback||function(f){setTimeout(f,300);})(th3d,{timeout:2500});};
  if(document.readyState==="complete")idle();else addEventListener("load",idle);
  addEventListener("g3theme",th3d);   /* 그 사이 상점에서 장착하면 바로 */
}
})();
