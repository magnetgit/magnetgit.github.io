/* 홈 화면 설치(PWA): 서비스 워커를 등록하고, 설치할 수 있는 기기에서만 첫 화면 소개 글 아래에 작은 "홈 화면에 설치" 단추를 띄웁니다.
   - 안드로이드·PC 크롬/엣지: 브라우저가 설치를 허락하면(beforeinstallprompt) 단추 → 브라우저 설치 창.
   - 아이폰·아이패드 사파리: 단추를 누르면 "공유 → 홈 화면에 추가" 안내 한 줄.
   - 이미 앱으로 열었거나, ✕ 로 닫았거나, 설치했으면 안 보임(이 기기 localStorage g3-pwa-x).
   - 주소에 ?nosw 를 붙이면 이 기기에서 서비스 워커를 풀고 저장본을 지웁니다(문제 생겼을 때).
   쓰는 법: 첫 화면에 <script src="g3kit/pwa.js?v=…"></script> 한 줄. sw.js 는 g3kit 폴더의 한 칸 위(루트 또는 미리보기 폴더)에 둡니다. */
(function(){
"use strict";
if(window.G3PWA)return;
var me=document.currentScript&&document.currentScript.src||"";
var base=me.replace(/g3kit\/pwa\.js.*$/,"");
var Q=new URLSearchParams(location.search);
var LS="g3-pwa-x";
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null;}}

/* 서비스 워커 */
if("serviceWorker" in navigator&&base){
  if(Q.has("nosw")){
    navigator.serviceWorker.getRegistrations().then(function(rs){rs.forEach(function(r){r.unregister();});});
    if(window.caches)caches.keys().then(function(ks){ks.forEach(function(k){if(/^g3-/.test(k))caches.delete(k);});});
  }else{
    var reg=function(){navigator.serviceWorker.register(base+"sw.js",{scope:new URL(base).pathname}).catch(function(){});};
    if(document.readyState==="complete")setTimeout(reg,1500);else addEventListener("load",function(){setTimeout(reg,1500);});
  }
}

/* 설치 단추 */
var standalone=(window.matchMedia&&matchMedia("(display-mode: standalone)").matches)||navigator.standalone===true;
var ua=navigator.userAgent||"";
var ios=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);
var iosSafari=ios&&/Safari/.test(ua)&&!/CriOS|FxiOS|EdgiOS|OPiOS|KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line\//.test(ua);
var later=null,box=null;

function css(){
  if(document.getElementById("g3pwaCss"))return;
  var st=document.createElement("style");st.id="g3pwaCss";
  st.textContent=
    ".g3pwa{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin:-16px 0 22px}"+
    ".g3pwa button{appearance:none;font:inherit;cursor:pointer;border-radius:999px}"+
    ".g3pwa-go{display:inline-flex;align-items:center;gap:7px;padding:7px 13px 7px 11px;border:1px solid var(--line,#ddd);"+
      "background:var(--panel,#fff);color:var(--ink2,#333);font-size:13px;font-weight:700;line-height:1.2}"+
    ".g3pwa-go:hover,.g3pwa-go:focus-visible{border-color:color-mix(in srgb,var(--accent,#c6442f) 55%,var(--line,#ddd));outline:none}"+
    ".g3pwa-go svg{width:16px;height:16px;flex:none}"+
    ".g3pwa-x{border:0;background:transparent;color:var(--muted,#888);font-size:15px;line-height:1;padding:6px 8px}"+
    ".g3pwa-tip{flex-basis:100%;margin:0;color:var(--muted,#777);font-size:13px;line-height:1.55}"+
    ".g3pwa-tip b{color:var(--ink2,#333)}";
  document.head.appendChild(st);
}
var ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+
  '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M12 7.5v7M9 11.5l3 3 3-3"/></svg>';
function hide(forever){if(forever)ls(LS,"1");if(box){box.remove();box=null;}}
function show(){
  if(box||standalone||ls(LS))return;
  var lead=document.querySelector("main .lead");if(!lead)return;
  css();
  box=document.createElement("div");box.className="g3pwa";
  box.innerHTML='<button type="button" class="g3pwa-go">'+ICON+'<span>홈 화면에 설치</span></button>'+
    '<button type="button" class="g3pwa-x" aria-label="설치 안내 닫기" title="다시 보지 않기">✕</button>';
  lead.insertAdjacentElement("afterend",box);
  box.querySelector(".g3pwa-x").onclick=function(){hide(true);};
  box.querySelector(".g3pwa-go").onclick=function(){
    if(later){
      var p=later;later=null;p.prompt();
      p.userChoice.then(function(c){if(c&&c.outcome==="accepted")hide(true);},function(){});
      return;
    }
    if(!box.querySelector(".g3pwa-tip")){
      var t=document.createElement("p");t.className="g3pwa-tip";
      t.innerHTML="사파리 아래쪽 <b>공유</b> 단추를 누르고 <b>홈 화면에 추가</b>를 고르면 앱처럼 열려요.";
      box.appendChild(t);
    }
  };
}
if(!standalone){
  addEventListener("beforeinstallprompt",function(e){e.preventDefault();later=e;
    if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",show);else show();});
  addEventListener("appinstalled",function(){hide(true);});
  if(iosSafari){if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",show);else show();}
}
window.G3PWA={standalone:standalone,show:show,hide:hide};
})();
