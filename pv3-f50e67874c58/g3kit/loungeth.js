/* 라운지(게임 고르는 첫 화면)에도 산 테마를 입힘. 3D 게임과 같은 테마 층(theme3d.js)을 그대로 씁니다.
   - 장착한 테마가 있을 때만 three.js 를 불러 화면 맨 뒤에 하늘·먼 바닥·소품·떠다니는 효과를 그립니다(내 화면에서만).
   - 테마가 없으면 지금 라운지 그대로(three.js 를 받지 않음).
   - 게임 카드·계정 줄·글자는 그대로 위에 놓이고, 배경은 스크롤해도 제자리(고정)입니다.
   - 그리기는 테마 층이 효과를 움직일 때만 초당 30장 이하, 탭을 숨기면 멈춤, 움직임 줄이기를 켜면 한 장만.
   쓰는 법: 라운지 페이지에 importmap(three) 과 이 파일만 넣으면 됩니다. 이 파일이 theme3d.js 를 불러옵니다. */
(function(){
"use strict";
if(window.G3LTH)return;
window.G3TH3D_GAME="lounge";   /* theme3d.js 가 라운지용 손질(PROF.lounge)을 쓰게 */
var me=document.currentScript&&document.currentScript.src||"";
var MOB=Math.min(innerWidth,innerHeight)<600||/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
var S={T:null,ren:null,sc:null,cam:null,cv:null,on:false,busy:false};

function size(){
  var r=S.ren,c=S.cam;if(!r)return;var w=innerWidth,h=innerHeight;
  r.setSize(w,h,false);c.aspect=w/h;
  /* 지평선이 화면 위쪽 약 30% 에 오도록: 넓은 화면은 조금 더 높게, 휴대폰 세로는 조금 낮게 */
  c.fov=w/h<.8?58:46;c.updateProjectionMatrix();
}
function draw(){if(!S.ren||!S.on)return;S.ren.render(S.sc,S.cam);}
function build(T){
  var cv=document.createElement("canvas");cv.id="g3lth";cv.setAttribute("aria-hidden","true");
  cv.style.cssText="position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:-1;pointer-events:none;opacity:0;transition:opacity .9s ease";
  document.body.insertBefore(cv,document.body.firstChild);
  var ren=new T.WebGLRenderer({canvas:cv,antialias:!MOB,powerPreference:"low-power"});
  ren.setPixelRatio(Math.min(devicePixelRatio||1,MOB?1.5:1.75));
  ren.outputColorSpace=T.SRGBColorSpace;
  var sc=new T.Scene();sc.background=new T.Color("#808890");
  var cam=new T.PerspectiveCamera(46,innerWidth/innerHeight,.1,600);
  cam.position.set(0,2.1,7.5);cam.lookAt(0,0,-1.3);   /* 지평선이 화면 위에서 약 22~28% */
  /* 넓은 바닥 한 장: 테마 층이 이 위에 테마 바닥 무늬를 덧그림 */
  var fl=new T.Mesh(new T.PlaneGeometry(260,260),new T.MeshStandardMaterial({color:0x8a8f88,roughness:1}));
  fl.rotation.x=-Math.PI/2;fl.position.z=-40;fl.receiveShadow=true;sc.add(fl);
  sc.add(new T.AmbientLight(0xffffff,.55));
  var d=new T.DirectionalLight(0xffffff,1.25);d.position.set(4,9,6);sc.add(d);
  S.T=T;S.ren=ren;S.sc=sc;S.cam=cam;S.cv=cv;
  size();
  addEventListener("resize",function(){if(!S.ren)return;size();if(S.on){draw();draw();}});
}
function on(){
  if(S.on||S.busy)return;S.busy=true;
  import("three").then(function(T){
    S.busy=false;if(!(window.G3TH3D&&G3TH3D.key()))return;
    if(!S.ren)build(T);
    S.on=true;document.documentElement.classList.add("lth");
    draw();draw();   /* 첫 장에서 테마 층이 붙고, 둘째 장부터 테마 층이 다시 그리기 순서를 기억함 */
    setTimeout(function(){draw();if(S.cv)S.cv.style.opacity="1";},120);
  },function(){S.busy=false;});
}
function off(){
  S.on=false;document.documentElement.classList.remove("lth");
  if(S.cv)S.cv.style.opacity="0";
}
function check(){var k=window.G3TH3D&&G3TH3D.key();if(k)on();else off();}
/* theme3d 는 테마를 바꿀 때마다 resize 이벤트를 한 번 보냄 → 그때 켜고 끔 */
addEventListener("resize",function(){setTimeout(check,0);});
addEventListener("g3theme",function(){setTimeout(check,60);});
window.G3LTH={check:check,draw:draw};
/* 테마 층 불러오기(3D 게임과 같은 파일) */
if(!document.getElementById("g3th3dJs")&&me){
  var s=document.createElement("script");s.id="g3th3dJs";s.src=me.replace(/loungeth\.js.*$/,"theme3d.js?v=1218-lth");
  s.onload=function(){setTimeout(check,30);};document.head.appendChild(s);
}
})();
