/* 숨은 미리보기 잠금. 미리보기 빌드(window.G3PREVIEW 에 빌드 표시가 있음)에서만 움직입니다.
   관리자 계정으로 로그인한 사람에게만 열립니다(서버의 is_admin). 로그인은 요트 다이스 화면에서 합니다. */
(function(){
"use strict";
var N=window.G3NET; if(!N||!N.PV) return;
window.G3PVLOCK=true;
/* 친구용 링크(?t=열쇠): 열쇠가 맞으면 관리자가 아니어도 열립니다. 여기에는 열쇠의 지문(SHA-256)만 둡니다.
   이 링크로 하는 판은 전적·포인트를 남기지 않습니다(게임의 SRV 조건이 N.NS==="pv" 를 보므로 이름을 바꿔 둠. 방 연결 공간은 그대로 pv).
   링크를 막으려면 SHARE 를 빈 글로 바꿉니다. */
var SHARE="02f3c07328f4c60f8118e05c0d785e03c2dc5ce54622d85369f9ed844ca9b8a9",KEY=N.Q.get("t")||"";
if(KEY) N.NS="share";
document.title="[미리보기] "+document.title;
var m=document.createElement("meta");m.name="robots";m.content="noindex,nofollow,noarchive";document.head.appendChild(m);
var el=document.createElement("div");el.id="g3pv";
el.style.cssText="position:fixed;inset:0;z-index:99;display:flex;align-items:center;justify-content:center;padding:20px;background:#0b1016;color:#e9eef4;font:16px/1.6 sans-serif;text-align:center";
el.innerHTML='<div style="max-width:340px"><h2 style="margin:0 0 8px">미리보기 · '+N.PV.replace(/[^0-9a-z-]/gi,"")+'</h2><p id="g3pvMsg">확인하는 중…</p><p><a href="/yacht-dice/" style="color:#f2b632">요트 다이스 화면에서 로그인하기</a></p><button id="g3pvRe" style="padding:10px 18px;border-radius:10px;border:1px solid #33414f;background:#18212b;color:inherit;font:inherit">다시 확인</button></div>';
function put(){if(document.body)document.body.appendChild(el);else document.addEventListener("DOMContentLoaded",function(){document.body.appendChild(el);});}
put();
el.addEventListener("click",function(e){if(e.target.id==="g3pvRe")location.reload();});
function msg(t){var x=document.getElementById("g3pvMsg");if(x)x.textContent=t;}
function open(label){window.G3PVLOCK=false;el.remove();var t=document.createElement("div");t.textContent=label;
  t.style.cssText="position:fixed;left:6px;bottom:6px;z-index:40;padding:2px 8px;border-radius:8px;background:#f2b632;color:#1b1400;font:700 11px sans-serif;pointer-events:none;opacity:.85";document.body.appendChild(t);
  if(location.hash.length===6) window.dispatchEvent(new Event("g3pvopen"));}
function shared(){
  if(!KEY||!SHARE||!window.crypto||!crypto.subtle) return Promise.resolve(false);
  return crypto.subtle.digest("SHA-256",new TextEncoder().encode(KEY)).then(function(b){return Array.from(new Uint8Array(b)).map(function(x){return ("0"+x.toString(16)).slice(-2);}).join("")===SHARE;},function(){return false;});
}
shared().then(function(ok){if(ok){open("시험판 · 기록 안 남음");return null;}return admin();});
function admin(){return N.account().then(function(a){
  if(!a){msg("관리자 계정으로 로그인해야 열립니다.");return;}
  return N.sb().then(function(c){return c.rpc("is_admin");}).then(function(r){
    if(r&&r.data===true) open("미리보기 · "+N.PV);
    else msg("이 계정은 관리자가 아니라서 열 수 없습니다.");
  });
}).catch(function(){msg("확인하지 못했습니다. 인터넷을 확인하고 다시 눌러 주세요.");});}
})();
