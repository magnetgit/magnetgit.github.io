/* 첫 화면 바로가기: "내 게임"(즐겨찾기 ★ + 최근에 누른 게임)과 "열린 방"(지금 사람이 있는 공개방) 두 줄.
   - 게임이 많아져도 자주 하는 게임과 들어갈 수 있는 방을 맨 위에서 바로 고르게 합니다.
   - 즐겨찾기·최근은 이 기기에 저장합니다(localStorage g3-fav·g3-recent, 로그인 안 해도 됨).
   - 열린 방은 계정 줄(acct.js)이 이미 듣는 "lounge" 접속 자료를 씁니다. 새 채널·서버 요청은 없습니다.
     로그인한 사람이 있는 공개방만 보입니다(손님만 있는 방은 접속 자료에 위치가 없음). 끝난 방·혼자 하기·비공개 방은 빠집니다.
   - "같이 하기" 줄 맨 앞에는 늘 "빠른 매칭" 단추(qmatch.js 가 게임 고르는 창을 엶). 열린 방은 그 뒤에 이어 붙습니다.
   - 내 게임이 비어 있으면 그 줄은 아예 안 보입니다.
   쓰는 법: 첫 화면 .lead 와 .games 사이에 <div id="g3quick" hidden></div>, 계정 줄 스크립트 뒤에 이 파일. */
(function(){
"use strict";
var box=document.getElementById("g3quick");if(!box||window.G3QUICK)return;
var MAXR=4,MAXROOM=8;
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function rd(k){try{var a=JSON.parse(localStorage.getItem(k)||"[]");return Array.isArray(a)?a.filter(function(x){return typeof x==="string";}):[];}catch(e){return [];}}
function wr(k,a){try{localStorage.setItem(k,JSON.stringify(a));}catch(e){}}

/* 카드에서 게임 목록을 읽음(숨긴 카드는 뺌). 요트 로그라이크·주사위 원정대는 한 카드 안의 두 칸 */
var IT={};
document.querySelectorAll(".games [data-live]").forEach(function(el){
  var k=el.getAttribute("data-live"),card=el.closest(".game");if(!k||IT[k]||!card||card.style.display==="none"||card.classList.contains("soon"))return;
  var nm=el.classList.contains("mode")?(el.querySelector("b")||el).firstChild.textContent:(el.querySelector("h2")||{}).textContent;
  var sv=card.querySelector('.art img[data-k="'+k+'"]')||card.querySelector(".art img,.art svg");
  IT[k]={k:k,el:el,name:String(nm||k).trim(),art:sv?sv.outerHTML.replace(' loading="lazy"',""):""};
});
var fav=rd("g3-fav").filter(function(k){return IT[k];}),rec=rd("g3-recent").filter(function(k){return IT[k];});
var live={},rooms=[];

var STAR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.6 5.5 6 .7-4.5 4.1 1.2 5.9L12 16.4l-5.3 3 1.2-5.9L3.4 9.4l6-.7z"/></svg>';
var css=document.createElement("style");
css.textContent=
"#g3quick{margin:-10px 0 22px;display:flex;flex-direction:column;gap:10px}#g3quick[hidden]{display:none}"+
".g3qRow{display:flex;align-items:center;gap:10px;min-width:0}"+
".g3qL{flex:none;width:48px;font-size:12.5px;font-weight:700;color:var(--muted);line-height:1.25}"+
".g3qS{display:flex;flex-wrap:wrap;gap:8px;min-width:0;flex:1}"+
".g3qC{display:inline-flex;align-items:center;gap:9px;min-height:44px;padding:4px 12px 4px 4px;border-radius:14px;background:var(--panel);border:1px solid var(--line);box-shadow:0 1px 2px rgba(50,36,10,.06);color:inherit;text-decoration:none;font-weight:700;font-size:14px;white-space:nowrap;transition:transform .15s,box-shadow .15s}"+
".g3qC:hover,.g3qC:focus-visible{outline:none;transform:translateY(-2px);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 35%,transparent)}"+
".g3qA{flex:none;display:grid;place-items:center;width:46px;height:34px;border-radius:10px;overflow:hidden;background:radial-gradient(120% 90% at 50% 35%,var(--felt),var(--felt2))}"+
".g3qA svg{width:92%;height:auto}.g3qA img{display:block;width:100%;height:100%;object-fit:cover}"+
".g3qC .g3qStar{width:13px;height:13px;margin-left:-3px;fill:var(--brass)}"+
".g3qN{display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:700;color:var(--muted)}"+
".g3qN::before{content:'';width:7px;height:7px;border-radius:50%;background:#4cc38a}"+
".g3qR .g3qT{display:flex;flex-direction:column;line-height:1.25}"+
".g3qR small{font-weight:400;font-size:12px;color:var(--muted)}"+
".g3qGo{margin-left:4px;padding:5px 11px;border-radius:10px;background:var(--accent);color:#fff;font-size:13px}"+
".g3qGo.w{background:transparent;color:var(--ink2);border:1px solid var(--line)}"+
/* 빠른 매칭 단추: 다른 칩과 같은 모양, 그림 칸만 강조색 */
"button.g3qC{font:inherit;font-weight:700;font-size:14px;cursor:pointer}"+
".g3qM .g3qA{background:var(--accent);color:#fff}.g3qM .g3qA svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}"+
/* 카드 위 즐겨찾기 단추: 카드 오른쪽 아래(새 게임 표시·사람 수 표시와 안 겹침) */
".g3qF{position:absolute;right:14px;bottom:16px;z-index:2;display:grid;place-items:center;width:40px;height:40px;padding:0;border-radius:50%;border:1px solid var(--line);background:var(--panel);color:var(--muted);cursor:pointer;transition:color .15s,border-color .15s}"+
".g3qF svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linejoin:round}"+
".g3qF:hover,.g3qF:focus-visible{outline:none;color:var(--brass);border-color:var(--brass)}"+
".g3qF[aria-pressed=true]{color:var(--brass)}.g3qF[aria-pressed=true] svg{fill:currentColor}"+
".mode{position:relative}.mode>b{padding-right:34px}.mode .g3qF{right:8px;top:8px;bottom:auto;width:34px;height:34px}.mode .g3qF svg{width:17px;height:17px}"+
/* 휴대폰: 줄마다 한 줄로 두고 옆으로 밀어 봄(카드 목록이 아래로 밀리지 않게) */
"@media (max-width:680px){.g3qS{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;padding:2px 16px 4px 2px;margin:-2px -16px -4px -2px;scroll-snap-type:x proximity}.g3qS::-webkit-scrollbar{display:none}.g3qC{scroll-snap-align:start}.g3qL{width:40px}}"+
"@media (prefers-reduced-motion:reduce){.g3qC,.g3qF{transition:none}}"+
/* 산 테마 배경 위에서도 줄 이름이 읽히게 */
"html.lth .g3qL{background:color-mix(in srgb,var(--panel) 86%,transparent);border-radius:10px;padding:4px 6px;width:auto}";
document.head.appendChild(css);

function chip(it,extra){
  return '<a class="g3qC" href="'+esc(it.el.href)+'" data-qk="'+it.k+'"><i class="g3qA" aria-hidden="true">'+it.art+'</i><span>'+esc(it.name)+'</span>'+(extra||"")+'</a>';
}
function cnt(k){var c=live[k];var n=c?c.play+c.wait:0;return n?'<span class="g3qN" title="지금 '+n+'명">'+n+'</span>':"";}
function mine(){
  var a=fav.slice(),r=rec.filter(function(k){return a.indexOf(k)<0;}).slice(0,MAXR);
  return a.map(function(k){return chip(IT[k],'<svg class="g3qStar" viewBox="0 0 24 24" role="img" aria-label="즐겨찾기"><path d="M12 3.2l2.6 5.5 6 .7-4.5 4.1 1.2 5.9L12 16.4l-5.3 3 1.2-5.9L3.4 9.4l6-.7z"/></svg>'+cnt(k));})
    .concat(r.map(function(k){return chip(IT[k],cnt(k));})).join("");
}
function roomHTML(){
  return rooms.slice(0,MAXROOM).map(function(r){
    var it=IT[r.g],who=r.names[0]?esc(r.names[0])+(r.names.length>1?" 외 "+(r.names.length-1)+"명":""):"";
    var st=r.s3==="lobby"?"기다리는 중":"게임 중";
    return '<a class="g3qC g3qR" href="'+esc(r.url)+'" data-qk="'+r.g+'" title="'+esc(it.name+" · "+r.names.join(", "))+'"><i class="g3qA" aria-hidden="true">'+it.art+'</i>'+
      '<span class="g3qT"><span>'+esc(it.name)+'</span><small>'+who+" · "+st+'</small></span><b class="g3qGo'+(r.j3?"":" w")+'">'+(r.j3?"들어가기":"관전")+'</b></a>';
  }).join("");
}
var QM=!(window.G3NET&&window.G3NET.Q&&window.G3NET.Q.has("nodb"));
function qmHTML(){
  if(!QM)return "";
  var w=0;Object.keys(live).forEach(function(k){if(IT[k])w+=(live[k]&&live[k].wait)||0;});
  return '<button type="button" class="g3qC g3qR g3qM" data-g3qm="1" title="기다리는 방에 바로 들어가요. 없으면 새 방을 만들어 기다려요.">'+
    '<i class="g3qA" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/></svg></i>'+
    '<span class="g3qT"><span>빠른 매칭</span><small>'+(w?"지금 "+w+"명 대기":"빈 방 찾아 들어가기")+'</small></span></button>';
}
function row(id,label,html){return html?'<div class="g3qRow" id="'+id+'"><span class="g3qL">'+label+'</span><div class="g3qS">'+html+'</div></div>':"";}
function paint(){
  var h=row("g3qMine","내 게임",mine())+row("g3qRooms","같이 하기",qmHTML()+roomHTML());
  if(box._h===h)return;box._h=h;box.innerHTML=h;box.hidden=!h;
}

/* 카드마다 즐겨찾기 단추 */
function star(){
  Object.keys(IT).forEach(function(k){
    var it=IT[k],b=it.btn;
    if(!b){b=it.btn=document.createElement("button");b.type="button";b.className="g3qF";b.innerHTML=STAR;b.dataset.qf=k;it.el.appendChild(b);}
    var on=fav.indexOf(k)>=0;b.setAttribute("aria-pressed",on?"true":"false");
    b.setAttribute("aria-label",it.name+(on?" 즐겨찾기에서 빼기":" 즐겨찾기에 넣기"));b.title=on?"즐겨찾기에서 빼기":"즐겨찾기";
  });
}
document.addEventListener("click",function(e){
  var b=e.target.closest&&e.target.closest(".g3qF");
  if(b){e.preventDefault();e.stopPropagation();var k=b.dataset.qf,i=fav.indexOf(k);
    fav=rd("g3-fav").filter(function(x){return IT[x];});i=fav.indexOf(k);
    if(i>=0)fav.splice(i,1);else fav.push(k);wr("g3-fav",fav);star();paint();return;}
  /* 게임을 고르면 "최근"에 남김(카드·바로가기·열린 방 모두) */
  var a=e.target.closest&&e.target.closest(".games [data-live],#g3quick [data-qk]");if(!a)return;
  var g=a.getAttribute("data-live")||a.getAttribute("data-qk");if(!IT[g])return;
  rec=[g].concat(rd("g3-recent").filter(function(x){return x!==g&&IT[x];})).slice(0,8);wr("g3-recent",rec);
},true);
/* 다른 탭에서 바꾸면 따라 바꿈 */
addEventListener("storage",function(e){if(e.key==="g3-fav"||e.key==="g3-recent"){fav=rd("g3-fav").filter(function(k){return IT[k];});rec=rd("g3-recent").filter(function(k){return IT[k];});star();paint();}});
/* 뒤로 가기로 돌아왔을 때(페이지 보관) 최근 목록 다시 그림 */
addEventListener("pageshow",function(e){if(e.persisted){rec=rd("g3-recent").filter(function(k){return IT[k];});paint();}});

/* 열린 방: lounge 접속 자료에서 공개방(r3)을 방 코드별로 모음 */
function q(){
  var N=window.G3NET,p=[];if(!N||!N.Q)return "";
  ["t","hubns","net","debug"].forEach(function(n){var v=N.Q.get(n);if(v!==null&&/^[0-9a-zA-Z]{0,64}$/.test(v))p.push(n+(v?"="+v:""));});
  return p.join("&");
}
function collect(){
  var A=window.G3ACCT,N=window.G3NET,all=A&&A._fr&&A._fr.all||[],ns=N&&N.NS==="live"?"":(N&&N.NS)||"",m={},out=[];
  all.forEach(function(x){
    if(!x||!x.v3||!x.r3||x.ns!==ns||!IT[x.g]||(x.s3!=="lobby"&&x.s3!=="play")||!(x.j3||x.w3))return;
    var key=x.g+"|"+x.r3,r=m[key];
    if(!r){r=m[key]={g:x.g,code:x.r3,s3:x.s3,j3:false,w3:false,names:[],ids:{}};out.push(r);}
    if(x.s3==="play")r.s3="play";if(x.j3)r.j3=true;if(x.w3)r.w3=true;
    var id=x.uid||x.cid;if(!r.ids[id]){r.ids[id]=1;r.names.push(x.name||"?");}
  });
  out.forEach(function(r){var s=q(),k=r.j3?"fj=1":"w=1";r.url="../"+r.g+"/?"+k+(s?"&"+s:"")+"#"+r.code;});
  out.sort(function(a,b){return (b.j3-a.j3)||((a.s3==="lobby"?0:1)-(b.s3==="lobby"?0:1))||(b.names.length-a.names.length);});
  return out;
}
if(window.G3ACCT&&window.G3ACCT.onLive)window.G3ACCT.onLive(function(r){live=r||{};rooms=collect();paint();});

star();paint();
window.G3QUICK={paint:paint};
})();
