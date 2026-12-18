/* 별명 칸 도우미(모든 새 게임 공통). 게임 코드를 고치지 않고 첫 화면의 #nick 칸에 붙습니다.
   - 로그인해서 칸이 잠기면 칸 아래에 이유를 보여 줍니다(휴대폰에서는 마우스를 올려 보는 설명이 안 보이므로).
   - 친구용 시험 링크(?t=, 기록이 안 남음)에서는 잠그지 않습니다.
   - 별명이 비었으면 방 만들기·들어가기·혼자 하기를 누를 때 막고, 칸을 강조하고 커서를 옮겨 알려 줍니다.
   - 게임이 "별명" 문제로 알림을 띄우면(다른 사람이 쓰는 별명 등) 같은 방식으로 칸을 강조합니다. 번쩍이지 않습니다. */
(function(){
"use strict";
var N=window.G3NET;
function $(id){return document.getElementById(id);}
var st=document.createElement("style");
st.textContent=".g3nHint{font-size:12px;color:var(--dim,#9aa7b4);margin:-4px 0 0;line-height:1.4}.g3nHint.bad{color:#ffb0a6;font-weight:700}"+
  "#nick.g3nBad{border-color:#ff9a8c!important;box-shadow:0 0 0 3px rgba(255,140,120,.28)}";
document.head.appendChild(st);
function start(){
  var inp=$("nick");if(!inp) return;
  var fld=inp.closest(".fld")||inp,hint=document.createElement("p");hint.className="g3nHint";hint.hidden=true;fld.parentNode.insertBefore(hint,fld.nextSibling);
  function tell(t,bad){hint.textContent=t;hint.hidden=!t;hint.classList.toggle("bad",!!bad);}
  function bad(t){
    inp.classList.add("g3nBad");tell(t,true);
    if(!inp.disabled){try{inp.scrollIntoView({block:"center",behavior:"smooth"});}catch(e){}setTimeout(function(){inp.focus();},250);}
  }
  inp.addEventListener("input",function(){if(inp.value.trim()){inp.classList.remove("g3nBad");if(hint.classList.contains("bad"))tell("");}});
  /* 잠김 살피기: 게임이 로그인 뒤에 잠그므로 잠깐씩 봅니다 */
  var share=N&&N.NS==="share",n=0;
  /* 지난번에 로그인해 있었으면(acct.js 가 적어 둔 계정 줄 모습) 서버 답을 기다리지 않고 바로 잠그고 안내를 보여 줌.
     칸 아래 안내 줄이 늦게 생기며 첫 화면이 커지지 않게. 로그인이 풀렸으면 다시 풀어 줌 */
  var snap=null;
  try{if(!share&&N&&!(N.Q&&N.Q.has("nodb"))&&localStorage.getItem("yd-auth"))snap=JSON.parse(localStorage.getItem("g3-acct-snap")||"null");}catch(e){snap=null;}
  if(snap&&typeof snap.name==="string"&&snap.name&&!inp.disabled){
    inp.value=snap.name.slice(0,12);inp.disabled=true;inp.title="로그인한 계정의 별명입니다";
    N.account().then(function(a){if(!a){inp.disabled=false;inp.title="";if(!hint.classList.contains("bad"))tell("");}},function(){});
  }
  function chk(){
    if(inp.disabled){
      if(share){inp.disabled=false;inp.title="";tell("시험판에서는 별명을 마음대로 바꿔도 돼요. 기록은 남지 않아요.");}
      else if(!hint.classList.contains("bad")) tell("로그인한 계정의 별명이에요. 바꾸려면 위쪽 마이페이지에서 바꿔요.");
    }
    if(++n>40) clearInterval(iv);
  }
  var iv=setInterval(chk,250);chk();
  /* 별명이 비었을 때 막기 */
  document.addEventListener("click",function(e){
    var b=e.target.closest("#bMake,#bQuick,#bJoin,#bSolo,#rooms [data-code]");if(!b||inp.disabled) return;
    if(!inp.value.trim()){e.preventDefault();e.stopImmediatePropagation();bad("별명을 먼저 적어 주세요. 방에서 다른 사람에게 이 이름으로 보여요.");}
  },true);
  /* 게임 알림에 별명 문제가 나오면 칸 강조 */
  var msg=$("msg");
  if(msg&&window.MutationObserver) new MutationObserver(function(){
    var t=msg.textContent||"";if(!msg.hidden&&/별명/.test(t)&&!/로그인한 계정/.test(t)) bad(t);
  }).observe(msg,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:["hidden"]});
}
if(document.readyState==="loading"&&!$("nick")) document.addEventListener("DOMContentLoaded",start); else start();
})();
