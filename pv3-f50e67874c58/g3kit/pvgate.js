/* 숨은 미리보기 잠금. 미리보기 빌드(window.G3PREVIEW 에 빌드 표시가 있음)에서만 움직입니다.
   관리자 계정으로 로그인한 사람에게만 열립니다(서버의 is_admin). 로그인은 요트 다이스 화면에서 합니다. */
(function(){
"use strict";
var N=window.G3NET; if(!N||!N.PV) return;
window.G3PVLOCK=true;
document.title="[미리보기] "+document.title;
var m=document.createElement("meta");m.name="robots";m.content="noindex,nofollow,noarchive";document.head.appendChild(m);
var el=document.createElement("div");el.id="g3pv";
el.style.cssText="position:fixed;inset:0;z-index:99;display:flex;align-items:center;justify-content:center;padding:20px;background:#0b1016;color:#e9eef4;font:16px/1.6 sans-serif;text-align:center";
el.innerHTML='<div style="max-width:340px"><h2 style="margin:0 0 8px">미리보기 · '+N.PV.replace(/[^0-9a-z-]/gi,"")+'</h2><p id="g3pvMsg">확인하는 중…</p><p><a href="/yacht-dice/" style="color:#f2b632">요트 다이스 화면에서 로그인하기</a></p><button id="g3pvRe" style="padding:10px 18px;border-radius:10px;border:1px solid #33414f;background:#18212b;color:inherit;font:inherit">다시 확인</button></div>';
function put(){if(document.body)document.body.appendChild(el);else document.addEventListener("DOMContentLoaded",function(){document.body.appendChild(el);});}
put();
el.addEventListener("click",function(e){if(e.target.id==="g3pvRe")location.reload();});
function msg(t){var x=document.getElementById("g3pvMsg");if(x)x.textContent=t;}
N.account().then(function(a){
  if(!a){msg("관리자 계정으로 로그인해야 열립니다.");return;}
  return N.sb().then(function(c){return c.rpc("is_admin");}).then(function(r){
    if(r&&r.data===true){window.G3PVLOCK=false;el.remove();var t=document.createElement("div");t.textContent="미리보기 · "+N.PV;
      t.style.cssText="position:fixed;left:6px;bottom:6px;z-index:40;padding:2px 8px;border-radius:8px;background:#f2b632;color:#1b1400;font:700 11px sans-serif;pointer-events:none;opacity:.85";document.body.appendChild(t);}
    else msg("이 계정은 관리자가 아니라서 열 수 없습니다.");
  });
}).catch(function(){msg("확인하지 못했습니다. 인터넷을 확인하고 다시 눌러 주세요.");});
})();
