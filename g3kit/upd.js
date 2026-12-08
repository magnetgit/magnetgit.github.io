/* 새 버전 알림. 이 페이지가 올라온 뒤 서버에 새 버전이 올라오면 화면 위쪽에 "새 버전이 있어요 · 새로고침" 띠를 띄웁니다.
   방법: 지금 페이지 주소를 캐시 없이 다시 받아, 그 안의 파일 꼬리표(?v=…)가 지금 화면에 붙은 것과 다르거나
   처음 받아 본 내용과 달라졌으면 새 버전으로 봅니다. 처음 15초 뒤, 그다음 3분마다, 탭으로 돌아올 때 확인합니다.
   판이 진행 중이면(#play 가 보이면) 끝날 때까지 미뤘다가 띄웁니다. 번쩍임 없음. */
(function(){
"use strict";
if(window.G3UPD) return;
var base=null,shown=false,busy=false,wait=0,lastAt=0;
function tags(list){var o={};list.forEach(function(u){var m=/[?&]v=([^&"'#]+)/.exec(u||"");if(m)o[u.split("?")[0]]=m[1];});return o;}
function mine(){var a=[];document.querySelectorAll("script[src],link[rel=stylesheet][href]").forEach(function(e){a.push(e.getAttribute("src")||e.getAttribute("href"));});return tags(a);}
function theirs(html){var a=[],re=/(?:src|href)="([^"]+\?v=[^"]+)"/g,m;while((m=re.exec(html)))a.push(m[1]);return tags(a);}
function hash(s){var h=0;for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return h;}
function playing(){var p=document.getElementById("play");return !!(p&&!p.hidden);}
function show(){
  if(shown) return;
  if(playing()){clearTimeout(wait);wait=setTimeout(show,8000);return;}
  shown=true;
  var st=document.createElement("style");
  st.textContent="#g3upd{position:fixed;top:calc(8px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);z-index:2147483000;display:flex;align-items:center;gap:10px;white-space:nowrap;"+
    "padding:6px 8px 6px 14px;border-radius:999px;background:rgba(20,26,24,.94);color:#f3efe6;font:600 13.5px/1.2 'IBM Plex Sans KR',system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.12)}"+
    "#g3upd button{font:inherit;border:0;border-radius:999px;padding:6px 12px;background:#f2b63c;color:#2a1d00;cursor:pointer}"+
    "#g3upd .x{background:transparent;color:#b9b3a6;padding:6px 8px}";
  document.head.appendChild(st);
  var d=document.createElement("div");d.id="g3upd";d.setAttribute("role","status");
  d.innerHTML='<span>새 버전이 있어요</span><button type="button" class="go">새로고침</button><button type="button" class="x" aria-label="닫기">✕</button>';
  d.querySelector(".go").onclick=function(){location.reload();};
  d.querySelector(".x").onclick=function(){d.remove();};
  document.body.appendChild(d);
}
function check(){
  if(shown||busy||document.hidden) return;
  var now=Date.now();if(now-lastAt<20000) return;lastAt=now;busy=true;
  fetch(location.pathname+"?upd="+now,{cache:"no-store"}).then(function(r){return r.ok?r.text():null;}).then(function(t){
    busy=false;if(!t) return;
    var h=hash(t),tv=theirs(t);
    if(base===null){base=h;var cur=mine();for(var k in tv)if(cur[k]&&cur[k]!==tv[k]){show();break;}return;}
    if(h!==base) show();
  },function(){busy=false;});
}
setTimeout(check,15000);
setInterval(check,180000);
document.addEventListener("visibilitychange",function(){if(!document.hidden)check();});
window.G3UPD={check:check,show:show};
})();
