/* 빠른 매칭: 기다리는 공개방을 찾아 바로 들어가고, 없으면 내 공개방을 만들어 기다립니다.
   - 게임 첫 화면: "방 만들기" 옆에 "빠른 매칭" 단추(같은 줄 반반). 누르면 그 게임의 공개방 목록(lobby 채널)을 잠깐 듣고
     시작 전·자리 남은 방 중 사람이 가장 많은 방에 들어갑니다(게임의 #code·#bJoin 을 그대로 씀).
     없으면 게임의 #bMake 로 공개방을 만듭니다(새 방은 원래 공개). 들어가다 방이 사라지면 한 번 더 찾습니다.
   - 라운지 첫 화면: quick.js 의 "빠른 매칭" 줄 단추(data-g3qm)를 누르면 게임 고르는 창. 고르면 ../게임/?qm=1 로 가서 바로 찾습니다.
   - 서버 표·SQL 없음. 게임 파일은 고치지 않습니다(19개 게임 첫 화면의 #bMake·#code·#bJoin·#home 이 같음).
   - acct.js 가 3D 게임·라운지에서 불러옵니다(?nodb 에서는 안 붙음). */
(function(){
"use strict";
if(window.G3QM) return;
var N=window.G3NET;if(!N||N.Q.has("nodb")) return;
var $=function(id){return document.getElementById(id);};
var GN={yacht:"요트 다이스",onecard:"원카드",bowling:"볼링",golf:"골프",pool:"포켓볼",carom:"3구·4구",ludo:"루도",darts:"다트",yut:"윷놀이",hockey:"에어하키",tabletennis:"탁구",freecell:"프리셀",spider:"스파이더",klondike:"클론다이크",crossword:"십자말풀이",mines:"지뢰찾기 대전",omok:"오목",alkkagi:"알까기",curling:"컬링",quiz:"퀴즈쇼",blackjack:"블랙잭",holdem:"텍사스 홀덤"};
var MAXG={ludo:4,yut:4,hockey:2,tabletennis:2,omok:2,alkkagi:2,curling:4,quiz:20,blackjack:4,holdem:4};   /* 나머지 8명 */
var WAIT_MAX=3500,SETTLE=700;
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function sayA(t){try{var k=window.G3ACCT&&window.G3ACCT._k;if(k&&k.say)k.say(t);}catch(e){}}
function keep(){   /* 미리보기 열쇠·시험용 설정만 이어 감 */
  var p=[];["t","hubns","net","debug"].forEach(function(n){var v=N.Q.get(n);if(v!==null&&/^[0-9a-zA-Z]{0,64}$/.test(v))p.push(n+(v?"="+v:""));});
  return p;
}
var css=document.createElement("style");
css.textContent=
/* 게임 첫 화면: 빠른 매칭 | 방 만들기 반반 */
".g3qmRow{display:flex;gap:8px}.g3qmRow>.btn{flex:1;min-width:0;margin:0}"+
".g3qmS{display:flex;align-items:center;gap:8px;margin:0;padding:8px 10px;border-radius:10px;border:1px solid var(--line,rgba(255,255,255,.14));font-size:13.5px}"+
".g3qmS[hidden]{display:none}.g3qmS span{flex:1;min-width:0}"+
".g3qmDot{flex:none;width:8px;height:8px;border-radius:50%;background:var(--acc,var(--accent,#f2b63c));animation:g3qmP 1.4s ease-in-out infinite}"+
"@keyframes g3qmP{0%,100%{opacity:.35}50%{opacity:1}}"+
/* 라운지: 게임 고르는 창 */
"#g3qmBg{position:fixed;inset:0;z-index:60;display:grid;place-items:center;padding:16px;background:rgba(10,8,4,.45)}#g3qmBg[hidden]{display:none}"+
"#g3qmBox{width:min(460px,100%);max-height:min(620px,calc(100dvh - 32px));display:flex;flex-direction:column;background:var(--panel,#fff);color:var(--ink,inherit);border:1px solid var(--line,#ddd);border-radius:16px;box-shadow:0 12px 40px rgba(0,0,0,.3);overflow:hidden}"+
"#g3qmBox header{display:flex;align-items:center;gap:8px;padding:14px 14px 4px 16px}#g3qmBox h2{flex:1;margin:0;font-size:17px}"+
"#g3qmBox .g3qmX{width:36px;height:36px;border:0;border-radius:50%;background:transparent;color:inherit;font-size:20px;cursor:pointer}"+
"#g3qmBox p{margin:0 16px 10px;font-size:13px;color:var(--muted,#888);line-height:1.45}"+
".g3qmL{list-style:none;margin:0;padding:0 10px 12px;overflow-y:auto;display:grid;grid-template-columns:1fr 1fr;gap:6px}"+
".g3qmL button{display:flex;align-items:center;justify-content:space-between;gap:6px;width:100%;min-height:44px;padding:6px 10px;border-radius:12px;border:1px solid var(--line,#ddd);background:transparent;color:inherit;font:inherit;font-size:14px;font-weight:700;text-align:left;cursor:pointer}"+
".g3qmL button:hover,.g3qmL button:focus-visible{outline:none;border-color:var(--accent,#c88a2a);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent,#c88a2a) 30%,transparent)}"+
".g3qmL small{flex:none;font-size:11.5px;font-weight:700;color:#2f9e6c}"+
"@media (max-width:420px){.g3qmL{grid-template-columns:1fr}}"+
"@media (prefers-reduced-motion:reduce){.g3qmDot{animation:none}}";
document.head.appendChild(css);

/* ───── 게임 첫 화면 ───── */
function gameKey(){var a=window.G3ACCT&&window.G3ACCT._k;return a&&a.game?a.game():"";}
var S={busy:false,w:null,t:0,st:null,tried:{},tries:0,watchT:0};
function status(t,cancel){
  if(!S.st) return;
  if(!t){S.st.hidden=true;return;}
  S.st.innerHTML='<i class="g3qmDot" aria-hidden="true"></i><span>'+esc(t)+'</span>'+(cancel?'<button class="btn sm ghost" type="button" data-qmx="1">취소</button>':"");
  S.st.hidden=false;
}
function stop(){clearTimeout(S.t);clearInterval(S.watchT);S.watchT=0;if(S.w){try{S.w.close();}catch(e){}S.w=null;}S.busy=false;}
function inRoom(){var r=N.cur;return !!(r&&!r.closed);}
function pick(list,g){
  var mx=MAXG[g]||8,me=N.cid();
  var a=list.filter(function(r){var n=+r.n||0;return r&&typeof r.code==="string"&&/^[A-Z0-9]{5}$/.test(r.code)&&!r.st&&n>=1&&n<mx&&!S.tried[r.code];});
  if(!a.length) return null;
  var top=Math.max.apply(null,a.map(function(r){return +r.n||0;}));   /* 사람이 많은 방부터 채움(빨리 시작) */
  a=a.filter(function(r){return (+r.n||0)===top;});
  return a[Math.floor(Math.random()*a.length)];
}
function run(auto){
  var g=gameKey();if(!g||S.busy||inRoom()) return;
  if(window.G3PVLOCK){$("bJoin").click();return;}   /* 미리보기 문이 닫혀 있으면 게임이 안내 */
  var nk=$("nick");if(nk&&!nk.disabled&&!nk.value.trim()){if(auto)$("bQuick").click();return;}   /* 별명 안내는 nick.js 가 */
  S.busy=true;var last=null,first=0;
  status("같이 할 방을 찾는 중…",true);
  function decide(){
    if(!S.busy) return;   /* 취소함 */
    var r=pick(last||[],g);stop();
    if(inRoom()){status("");return;}
    if(r){
      S.tried[r.code]=1;S.tries++;
      status((r.name?r.name+"의 방":"방")+"에 들어가는 중…");
      var c=$("code");if(c)c.value=r.code;$("bJoin").click();
      /* 방이 없어졌거나 꽉 차서 첫 화면으로 돌아오면 다른 방을 한 번 더 찾음 */
      var t0=Date.now();S.watchT=setInterval(function(){
        var dt=Date.now()-t0;
        if(inRoom()&&N.cur.G){clearInterval(S.watchT);S.watchT=0;status("");return;}
        if(!inRoom()&&dt>1500){clearInterval(S.watchT);S.watchT=0;status("");if(S.tries<3)run(false);return;}
        if(dt>20000){clearInterval(S.watchT);S.watchT=0;status("");}
      },500);
      return;
    }
    status("");
    sayA("기다리는 방이 없어서 새 방을 만들었어요. 빠른 매칭으로 다른 사람이 들어올 수 있어요.");
    $("bMake").click();
  }
  try{
    S.w=N.watchRooms(g,N.cid()+"q",function(list){
      if(!S.busy) return;
      last=list;if(!first){first=Date.now();clearTimeout(S.t);S.t=setTimeout(decide,SETTLE);}
    });
  }catch(e){stop();status("");sayA("방 목록을 읽지 못했어요. 잠시 후 다시 해 주세요.");return;}
  S.t=setTimeout(decide,WAIT_MAX);
}
function gameInit(){
  var mk=$("bMake"),home=$("home");if(!mk||!home||!$("bJoin")||mk._qm) return;mk._qm=1;
  var row=document.createElement("div");row.className="g3qmRow";
  var b=document.createElement("button");b.type="button";b.id="bQuick";b.className="btn";b.textContent="빠른 매칭";
  b.title="기다리는 방에 바로 들어가요. 없으면 새 방을 만들어 기다려요.";
  mk.parentNode.insertBefore(row,mk);row.appendChild(b);row.appendChild(mk);
  S.st=document.createElement("div");S.st.className="g3qmS";S.st.hidden=true;S.st.setAttribute("role","status");
  row.parentNode.insertBefore(S.st,row.nextSibling);
  b.addEventListener("click",function(){S.tried={};S.tries=0;run(false);});
  S.st.addEventListener("click",function(e){if(e.target.closest("[data-qmx]")){stop();status("");}});
  /* 라운지에서 ?qm=1 로 왔으면 주소 표시를 지우고 바로 찾음(방 코드가 붙어 왔으면 그 방이 먼저) */
  if(N.Q.has("qm")){
    var q=new URLSearchParams(location.search);q.delete("qm");var s=q.toString();
    history.replaceState(null,"",location.pathname+(s?"?"+s:"")+location.hash);
    if(location.hash.length===6) return;
    var n=0,iv=setInterval(function(){
      n++;if(inRoom()||n>120){clearInterval(iv);return;}
      if(window.G3PVLOCK||!N.cur&&home.hidden) return;   /* 미리보기 문 열림·첫 화면이 보일 때까지 */
      var nk=$("nick");if(nk&&!nk.disabled&&!nk.value.trim()&&n<6) return;   /* 저장된 별명이 채워질 틈 */
      clearInterval(iv);run(true);
    },500);
  }
}

/* ───── 라운지 첫 화면: 게임 고르는 창 ───── */
var bg=null,live={};
function cards(){
  var a=[],seen={};
  document.querySelectorAll(".games [data-live]").forEach(function(el){
    var k=el.getAttribute("data-live"),card=el.closest(".game");
    if(!GN[k]||seen[k]||!card||card.style.display==="none"||card.classList.contains("soon")) return;
    seen[k]=1;a.push(k);
  });
  return a;
}
function rd(k){try{var a=JSON.parse(localStorage.getItem(k)||"[]");return Array.isArray(a)?a:[];}catch(e){return [];}}
function sheet(){
  var ks=cards(),fav=rd("g3-fav"),rec=rd("g3-recent");
  function rank(k){var w=(live[k]&&live[k].wait)||0,f=fav.indexOf(k),r=rec.indexOf(k);return [-w,f<0?99:f,r<0?99:r,ks.indexOf(k)];}
  ks.sort(function(x,y){var a=rank(x),b=rank(y);for(var i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]-b[i];return 0;});
  return ks.map(function(k){var w=(live[k]&&live[k].wait)||0;
    return '<li><button type="button" data-qmg="'+k+'"><span>'+esc(GN[k])+'</span>'+(w?'<small>'+w+'명 대기</small>':"")+'</button></li>';}).join("");
}
function openSheet(){
  if(!bg){
    bg=document.createElement("div");bg.id="g3qmBg";bg.hidden=true;
    bg.innerHTML='<div id="g3qmBox" role="dialog" aria-modal="true" aria-labelledby="g3qmT"><header><h2 id="g3qmT">빠른 매칭</h2><button class="g3qmX" type="button" aria-label="닫기">×</button></header>'+
      '<p>게임을 고르면 기다리는 방에 바로 들어가요. 없으면 새 방을 만들어 기다려요.</p><ul class="g3qmL"></ul></div>';
    document.body.appendChild(bg);
    bg.addEventListener("click",function(e){
      if(e.target===bg||e.target.closest(".g3qmX")){bg.hidden=true;return;}
      var b=e.target.closest("[data-qmg]");if(!b) return;
      var k=b.dataset.qmg;if(!GN[k]) return;
      try{var r=[k].concat(rd("g3-recent").filter(function(x){return x!==k&&typeof x==="string";})).slice(0,8);localStorage.setItem("g3-recent",JSON.stringify(r));}catch(x){}
      location.href="../"+k+"/?"+["qm=1"].concat(keep()).join("&");
    });
    addEventListener("keydown",function(e){if(e.key==="Escape"&&bg&&!bg.hidden)bg.hidden=true;});
  }
  bg.querySelector(".g3qmL").innerHTML=sheet();bg.hidden=false;
  var f=bg.querySelector("[data-qmg]");if(f)f.focus();
}
function loungeInit(){
  document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-g3qm]");if(!b)return;e.preventDefault();openSheet();});
  if(window.G3ACCT&&window.G3ACCT.onLive) window.G3ACCT.onLive(function(r){live=r||{};if(bg&&!bg.hidden)bg.querySelector(".g3qmL").innerHTML=sheet();});
}

window.G3QM={run:function(){run(false);},_pick:pick};
if(document.querySelector(".games [data-live]")) loungeInit(); else gameInit();
})();
