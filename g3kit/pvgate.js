/* 숨은 미리보기 잠금. 미리보기 빌드(window.G3PREVIEW 에 빌드 표시가 있음)에서만 움직입니다.
   관리자 계정으로 로그인한 사람에게만 열립니다(서버의 is_admin). 로그인은 요트 다이스 화면에서 합니다. */
(function(){
"use strict";
var N=window.G3NET; if(!N||!N.PV) return;
window.G3PVLOCK=true;
/* 친구용 링크(?t=열쇠): 열쇠가 맞으면 관리자가 아니어도 열립니다. 여기에는 열쇠의 지문(SHA-256)만 둡니다.
   이 링크로 하는 판은 전적·포인트를 남기지 않습니다(게임의 SRV 조건이 N.NS==="pv" 를 보므로 이름을 바꿔 둠. 방 연결 공간은 그대로 pv).
   링크를 모두 막으려면 SHARE 를 빈 글로 바꿉니다. 한 게임만 막으려면 그 index.html 에서 이 파일보다 먼저 window.G3NOSHARE=true 를 둡니다
   (주소의 열쇠도 기억한 열쇠도 보지 않고 관리자만 열림. 기억한 열쇠는 다른 게임용이므로 지우지 않음). */
var SHARE="02f3c07328f4c60f8118e05c0d785e03c2dc5ce54622d85369f9ed844ca9b8a9",NOSHARE=window.G3NOSHARE===true,KEY=NOSHARE?"":N.Q.get("t")||"";
/* 열쇠 링크를 한 번 열면 이 기기가 기억합니다 → 첫 화면 카드나 로그인 화면을 거쳐 열쇠 없는 주소로 와도 열립니다.
   기억한 열쇠는 주소에도 다시 붙입니다(그래야 초대 링크를 받은 친구도 열 수 있습니다). */
if(!KEY&&SHARE&&!NOSHARE){
  try{KEY=localStorage.getItem("g3-share")||"";}catch(e){}
  if(KEY) history.replaceState(null,"",location.pathname+(location.search?location.search+"&":"?")+"t="+encodeURIComponent(KEY)+location.hash);
}
if(KEY) N.NS="share";
document.title="[미리보기] "+document.title;
var m=document.createElement("meta");m.name="robots";m.content="noindex,nofollow,noarchive";document.head.appendChild(m);
var el=document.createElement("div");el.id="g3pv";
el.style.cssText="position:fixed;inset:0;z-index:99;display:flex;align-items:center;justify-content:center;padding:20px;background:#0b1016;color:#e9eef4;font:16px/1.6 sans-serif;text-align:center";
el.innerHTML='<div style="max-width:340px"><h2 style="margin:0 0 8px">미리보기 · '+N.PV.replace(/[^0-9a-z-]/gi,"")+'</h2><p id="g3pvMsg">확인하는 중…</p><p><button id="g3pvIn" style="padding:0;border:0;background:none;color:#f2b632;font:inherit;text-decoration:underline;cursor:pointer">관리자는 여기서 로그인</button></p><button id="g3pvRe" style="padding:10px 18px;border-radius:10px;border:1px solid #33414f;background:#18212b;color:inherit;font:inherit">다시 확인</button></div>';
function put(){if(document.body)document.body.appendChild(el);else document.addEventListener("DOMContentLoaded",function(){document.body.appendChild(el);});}
put();
el.addEventListener("click",function(e){if(e.target.id==="g3pvRe")location.reload();if(e.target.id==="g3pvIn"&&window.G3ACCT){el.style.display="none";window.G3ACCT.login();}});
var SHUT="지금은 닫아 둔 게임입니다. 친구용 링크로도 열리지 않습니다.";
function msg(t){var x=document.getElementById("g3pvMsg");if(x)x.textContent=t;}
function open(label){window.G3PVLOCK=false;el.remove();var t=document.createElement("div");t.textContent=label;
  t.style.cssText="position:fixed;left:6px;bottom:6px;z-index:40;padding:2px 8px;border-radius:8px;background:#f2b632;color:#1b1400;font:700 11px sans-serif;pointer-events:none;opacity:.85";document.body.appendChild(t);
  if(location.hash.length===6) window.dispatchEvent(new Event("g3pvopen"));}
function shared(){
  if(!KEY||!SHARE||!window.crypto||!crypto.subtle) return Promise.resolve(false);
  return crypto.subtle.digest("SHA-256",new TextEncoder().encode(KEY)).then(function(b){return Array.from(new Uint8Array(b)).map(function(x){return ("0"+x.toString(16)).slice(-2);}).join("")===SHARE;},function(){return false;});
}
shared().then(function(ok){if(ok){try{localStorage.setItem("g3-share",KEY);}catch(e){}open("시험판 · 기록 안 남음");return null;}if(KEY)try{localStorage.removeItem("g3-share");}catch(e){}return admin();});
function admin(){return N.account().then(function(a){
  if(!a){msg(NOSHARE?SHUT:"시험판이라 친구용 링크로 열어야 합니다. 링크를 준 친구에게 주소 전체를 다시 받아 주세요.");return;}
  return N.sb().then(function(c){return c.rpc("is_admin");}).then(function(r){
    if(r&&r.data===true) open("미리보기 · "+N.PV);
    else msg(NOSHARE?SHUT:"시험판이라 친구용 링크로 열어야 합니다. 링크를 준 친구에게 주소 전체를 다시 받아 주세요. (로그인은 안 해도 됩니다)");
  });
}).catch(function(){msg("확인하지 못했습니다. 인터넷을 확인하고 다시 눌러 주세요.");});}
})();
