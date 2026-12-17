/* 정식판 경로에 올려 두되 닫아 둔 게임의 안내 화면.
   index.html 의 body.closed 와 #closed 안내가 처음부터 화면을 덮고 있고, pvgate.js 가 잠금을 풀 때만(관리자 로그인, 친구용 열쇠) 걷습니다.
   이 파일이나 pvgate.js 를 못 받으면 안내가 그대로 남습니다. 정식으로 열 때는 이 파일, #closed, body.closed, G3PREVIEW 값을 뺍니다. */
(function(){
"use strict";
var shut=document.title,name=document.body.getAttribute("data-name")||"";
document.title=shut;
function fix(){if(document.title!==shut)document.title=shut;}
/* pvgate.js 가 제목 앞에 [미리보기] 를 붙이므로 닫혀 있는 동안은 닫힘 제목으로 되돌림 */
shut=shut.replace(/^\[미리보기\] /,"");fix();
if(!window.G3NET||!window.G3NET.PV) return;
/* 닫혀 있는 동안 누르기·키가 뒤의 게임으로 가지 않게(배경음이 켜지는 것도 막음). 링크 누르기 같은 브라우저 기본 동작은 그대로 */
["pointerdown","pointerup","mousedown","mouseup","touchstart","touchend","click","keydown","keyup"].forEach(function(n){
  window.addEventListener(n,function(e){if(window.G3PVLOCK!==false)e.stopImmediatePropagation();},true);});
var t=setInterval(function(){
  if(window.G3PVLOCK!==false){fix();return;}
  clearInterval(t);document.body.classList.remove("closed");
  var e=document.getElementById("closed");if(e)e.remove();
  document.title=name+" · 게임 라운지";window.dispatchEvent(new Event("resize"));
},60);
})();
