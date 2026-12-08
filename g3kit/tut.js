/* 새 게임들이 함께 쓰는 "게임 방법" 넘겨 보기. 실제 게임 화면 그림 위에 누를 곳을 표시한 장면을 한 장씩 넘깁니다.
   쓰는 법: G3TUT.open({title:"요트 다이스 게임 방법", pages:[{img:"그림 주소", h:"제목", t:"설명(HTML)"}…]})
   화살표 버튼, 아래 점, 좌우로 밀기, 키보드 ←→ 로 넘깁니다. 번쩍이는 효과는 없습니다. */
(function(){
"use strict";
var el=null,cfg=null,i=0,x0=null;
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function build(){
  el=document.createElement("div");el.id="g3t";el.hidden=true;
  el.innerHTML='<div class="g3tBox"><div class="g3tHead"><b id="g3tTitle"></b><span id="g3tNo" class="dim"></span><button class="btn sm ghost" data-x>닫기</button></div>'+
    '<div class="g3tStage"><button class="g3tArr" data-d="-1" aria-label="이전">‹</button><div class="g3tPic"><img id="g3tImg" alt=""></div><button class="g3tArr" data-d="1" aria-label="다음">›</button></div>'+
    '<h2 id="g3tH"></h2><p id="g3tT"></p><div id="g3tDots" class="g3tDots"></div>'+
    '<div class="g3tFoot"><button class="btn" data-d="-1">이전</button><button class="btn pri" data-d="1" id="g3tNext">다음</button></div></div>';
  document.body.appendChild(el);
  el.addEventListener("click",function(e){
    if(e.target===el||e.target.closest("[data-x]")){close();return;}
    var b=e.target.closest("[data-d]");if(b){go(i+(+b.dataset.d));return;}
    var d=e.target.closest("[data-i]");if(d)go(+d.dataset.i);
  });
  var pic=el.querySelector(".g3tPic");
  pic.addEventListener("pointerdown",function(e){x0=e.clientX;});
  pic.addEventListener("pointerup",function(e){if(x0==null)return;var dx=e.clientX-x0;x0=null;if(Math.abs(dx)>40)go(i+(dx<0?1:-1));});
  window.addEventListener("keydown",function(e){if(!el||el.hidden)return;if(e.key==="ArrowRight")go(i+1);else if(e.key==="ArrowLeft")go(i-1);else if(e.key==="Escape")close();});
}
function go(n){
  var P=cfg.pages;if(n>=P.length){close();return;}i=Math.max(0,n);var p=P[i];
  document.getElementById("g3tImg").src=p.img;
  document.getElementById("g3tNo").textContent=(i+1)+" / "+P.length;
  document.getElementById("g3tH").textContent=p.h;
  document.getElementById("g3tT").innerHTML=p.t;
  document.getElementById("g3tNext").textContent=i===P.length-1?"다 봤어요":"다음";
  el.querySelectorAll(".g3tArr")[0].style.visibility=i?"visible":"hidden";
  el.querySelectorAll(".g3tArr")[1].style.visibility=i<P.length-1?"visible":"hidden";
  el.querySelector(".g3tFoot [data-d='-1']").disabled=!i;
  document.getElementById("g3tDots").innerHTML=P.map(function(q,k){return '<button data-i="'+k+'" class="'+(k===i?"on":"")+'" aria-label="'+(k+1)+'번째"></button>';}).join("");
  /* 다음 그림 미리 받기 */
  if(P[i+1]){var im=new Image();im.src=P[i+1].img;}
}
function close(){if(el)el.hidden=true;if(cfg&&cfg.onClose)cfg.onClose();}
window.G3TUT={
  open:function(c){cfg=c;if(!el)build();document.getElementById("g3tTitle").textContent=c.title||"게임 방법";el.hidden=false;go(c.start||0);},
  close:close,isOpen:function(){return !!el&&!el.hidden;}
};
})();
