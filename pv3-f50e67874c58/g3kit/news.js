/* 업데이트 내역. 내역은 이 파일 옆 news.json 한 곳에만 적습니다(위가 최신).
   - 첫 화면(게임 라운지): 소개 글 아래에 "업데이트 소식" 한 줄 → 누르면 모든 게임의 내역을 게임별로 걸러 보는 창.
   - 게임 화면: 첫 화면 단추 줄(순위·상점 옆)에 "업데이트 내역" 단추 → 그 게임 내역만 먼저 보여 줌(전체·공통으로 바꿔 볼 수 있음).
   - 어느 페이지인지는 주소의 폴더 이름(omok/, quiz/ …)으로 정합니다. 쓰는 법: <script src="../g3kit/news.js?v=…"></script> 한 줄.
   - 안 본 새 내역이 있으면 단추에 작은 점. 본 기록은 이 기기에만(g3-upd-seen-<게임>).
   - news.json 은 페이지가 뜨고 조금 뒤(한가할 때) 한 번만 받습니다. 번쩍이는 효과 없음.
   news.json 한 줄 = {"d":"2026-12-17","t":"13:18","g":"quiz","items":["…"]}  (+ 고를 수 있는 것: "v" 버전, "old":1 옛 2D판, "shots":[{cap,before,after}])
   g 는 아래 GAMES 의 키. "all" = 모든 게임 공통(공통 탭과 전체에서만 보임). */
(function(){
"use strict";
if(window.G3NEWS) return;
var GAMES=[["all","공통"],["yacht","요트 다이스"],["rogue","요트 로그라이크"],["raid","주사위 원정대"],["onecard","원카드"],["darts","다트"],["bowling","볼링"],
  ["golf","골프"],["pool","포켓볼"],["carom","3구·4구"],["ludo","루도"],["yut","윷놀이"],["hockey","에어하키"],["tabletennis","탁구"],["freecell","프리셀"],
  ["spider","스파이더"],["klondike","클론다이크"],["crossword","십자말풀이"],["alkkagi","알까기"],["omok","오목"],["curling","컬링"],["mines","지뢰찾기 대전"],["quiz","퀴즈쇼"],["mage","견습 냥법사"],["hills","눈썰매 배달"],["pinball","도깨비 야시장 핀볼"],["snowdef","눈고개 수비대"],["archery","바람 양궁"],["plane","다락방 비행기"],["board","털뭉치 보더즈"],["baseball","한방 야구"]];
var NAME={};GAMES.forEach(function(g){NAME[g[0]]=g[1];});
var me=document.currentScript,SRC=me&&me.src?me.src.replace(/news\.js(\?.*)?$/,"news.json"+((me.src.split("?")[1])?"?"+me.src.split("?")[1]:"")):"";
/* 어느 페이지인가: 폴더 이름. 게임 폴더가 아니면 첫 화면으로 봄 */
var parts=location.pathname.split("/").filter(function(x){return x&&!/\.html?$/.test(x);});
var dir=parts.length?parts[parts.length-1]:"";
var PAGE=NAME[dir]&&dir!=="all"?dir:"lounge";
var DATA=null,loading=null;
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null;}}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function load(){
  if(DATA) return Promise.resolve(DATA);
  if(!loading) loading=fetch(SRC).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(a){
    DATA=(Array.isArray(a)?a:[]).filter(function(e){return e&&e.d&&NAME[e.g]&&Array.isArray(e.items);});
    DATA.forEach(function(e,i){e._k=e.d+" "+(e.t||"00:00");e._i=i;});
    return DATA;
  }).catch(function(){loading=null;return null;});
  return loading;
}
/* 공통(all) 내역은 '공통' 탭(과 '전체')에서만 보이고, 게임 탭·게임 안 창에는 그 게임 내역만 나와요(사용자 요청 12-17) */
function mine(e,g){return g==="*"||e.g===g;}
function seenKey(){return "g3-upd-seen-"+PAGE;}
function newest(){if(!DATA)return null;var g=PAGE==="lounge"?"*":PAGE;for(var i=0;i<DATA.length;i++)if(mine(DATA[i],g))return DATA[i];return null;}
function unseen(){var n=newest();return !!n&&(ls(seenKey())||"")<n._k;}
var WD=["일","월","화","수","목","금","토"];
function dayTxt(d){var p=d.split("-").map(Number),x=new Date(p[0],p[1]-1,p[2]);return (p[1])+"월 "+p[2]+"일 ("+WD[x.getDay()]+")";}
function shortDay(d){var p=d.split("-").map(Number);return p[1]+"/"+p[2];}

/* ── 모양 ── 게임 화면(어두운 판)과 첫 화면(밝은·어두운 테마) 모두에서 읽히게, 창은 자체 색을 씀 */
function css(){
  if(document.getElementById("g3nwCss")) return;
  var s=document.createElement("style");s.id="g3nwCss";
  s.textContent=
  ".g3nwBtn{position:relative}.g3nwBtn .g3nw-dot,.g3nwStrip .g3nw-dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:#e0613f;margin-left:6px;vertical-align:middle;box-shadow:0 0 0 2px rgba(224,97,63,.22)}"+
  ".g3nwStrip{display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;margin:-14px 0 22px;padding:10px 14px;border-radius:14px;border:1px solid var(--line,#e3ddd0);background:var(--panel,#fffdf8);color:var(--ink,#1c2420);font:inherit;text-align:left;cursor:pointer;box-shadow:0 2px 6px rgba(50,36,10,.05)}"+
  ".g3nwStrip:hover,.g3nwStrip:focus-visible{border-color:var(--brass,#ad7f24)}"+
  ".g3nwStrip .g3nw-lb{flex:none;font-size:12px;font-weight:800;letter-spacing:.04em;color:var(--brass,#ad7f24)}"+
  ".g3nwStrip .g3nw-tx{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:14.5px;color:var(--ink2,#38433e)}"+
  ".g3nwStrip .g3nw-tx b{color:var(--ink,#1c2420);font-weight:700;margin-right:6px}"+
  ".g3nwStrip .g3nw-go{flex:none;font-size:13px;font-weight:700;color:var(--accent,#c6442f)}"+
  "#g3nw{position:fixed;inset:0;z-index:2147482000;display:flex;align-items:center;justify-content:center;padding:12px;background:rgba(6,9,13,.72)}"+
  "#g3nw .g3nw-bx{width:min(720px,100%);height:min(100%,860px);display:flex;flex-direction:column;background:#17201e;color:#eef1ec;border:1px solid rgba(255,255,255,.12);border-radius:16px;font-family:'IBM Plex Sans KR',system-ui,-apple-system,'Malgun Gothic',sans-serif;overflow:hidden}"+
  "#g3nw .g3nw-hd{display:flex;align-items:center;gap:8px;padding:12px 14px 8px}#g3nw .g3nw-hd b{font-size:12px;letter-spacing:1.2px;color:#f2b63c}#g3nw .g3nw-hd h2{margin:0;font-size:17px;flex:1;min-width:0}"+
  "#g3nw .g3nw-x{appearance:none;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#eef1ec;border-radius:999px;font:inherit;font-size:13px;font-weight:700;padding:7px 14px;cursor:pointer;min-height:36px}"+
  "#g3nw .g3nw-ch{display:flex;gap:6px;overflow-x:auto;padding:2px 14px 10px;scrollbar-width:thin;-webkit-overflow-scrolling:touch;border-bottom:1px solid rgba(255,255,255,.1)}"+
  "#g3nw .g3nw-ch button{appearance:none;flex:none;border:1px solid rgba(255,255,255,.16);background:transparent;color:#c9d0ca;border-radius:999px;font:inherit;font-size:13px;font-weight:600;padding:6px 12px;cursor:pointer;min-height:34px;white-space:nowrap}"+
  "#g3nw .g3nw-ch button.g3nw-on{background:#f2b63c;border-color:#f2b63c;color:#221a05}"+
  "#g3nw .g3nw-ls{flex:1;min-height:0;overflow:auto;padding:4px 14px calc(14px + env(safe-area-inset-bottom));overscroll-behavior:contain}"+
  "#g3nw h3{position:sticky;top:0;z-index:1;margin:0;padding:12px 0 6px;font-size:13px;color:#93a09a;background:#17201e}"+
  "#g3nw .g3nw-it{margin:0 0 10px;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08)}"+
  "#g3nw .g3nw-tg{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;font-size:12px;color:#93a09a}"+
  "#g3nw .g3nw-tg .g3nw-gm{font-weight:800;color:#17201e;background:#9fd3b8;border-radius:999px;padding:2px 9px}#g3nw .g3nw-tg .g3nw-gm.g3nw-all{background:#c9c2f0}#g3nw .g3nw-tg .g3nw-gm.g3nw-old{background:#d8cdb4}"+
  "#g3nw ul{margin:0;padding-left:18px;display:flex;flex-direction:column;gap:4px;font-size:14.5px;line-height:1.55}"+
  "#g3nw .g3nw-sh{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}#g3nw .g3nw-sh figure{margin:0;flex:1 1 220px;min-width:0}#g3nw .g3nw-sh figcaption{font-size:12px;color:#93a09a;margin-bottom:4px}"+
  "#g3nw .g3nw-sh .g3nw-ba{display:flex;gap:4px}#g3nw .g3nw-sh a{position:relative;flex:1;min-width:0;display:block}#g3nw .g3nw-sh img{width:100%;height:auto;display:block;border-radius:8px;border:1px solid rgba(255,255,255,.12)}"+
  "#g3nw .g3nw-sh .g3nw-bl{position:absolute;left:6px;top:6px;font-size:11px;font-weight:700;background:rgba(0,0,0,.6);color:#fff;border-radius:6px;padding:1px 6px}"+
  "#g3nw .g3nw-more{display:block;width:100%;margin:6px 0 4px;appearance:none;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#eef1ec;border-radius:12px;font:inherit;font-weight:700;padding:10px;cursor:pointer;min-height:44px}"+
  "#g3nw .g3nw-nt{color:#93a09a;font-size:14px;padding:20px 0;text-align:center}"+
  "@media (max-width:600px){#g3nw{padding:0}#g3nw .g3nw-bx{border-radius:0;height:100%;width:100%}#g3nw .g3nw-hd{padding-top:calc(10px + env(safe-area-inset-top))}#g3nw ul{font-size:14px}.g3nwStrip{margin:-18px 0 20px;padding:9px 12px}.g3nwStrip .g3nw-go{display:none}}"+
  "@media (max-height:520px){#g3nw{padding:0 env(safe-area-inset-right) 0 env(safe-area-inset-left)}#g3nw .g3nw-bx{height:100%;border-radius:0;width:min(760px,100%)}#g3nw .g3nw-hd{padding:6px 14px 4px}#g3nw .g3nw-hd b{display:none}#g3nw .g3nw-ch{padding-bottom:6px}}"+
  "@media (prefers-reduced-motion:reduce){#g3nw *{scroll-behavior:auto}}";
  document.head.appendChild(s);
}

/* ── 창 ── */
var box=null,filt="*",shown=0,PAGE_N=30,back=null;
function chips(){
  var have={};DATA.forEach(function(e){have[e.g]=1;});
  var list=[["*","전체"]].concat(GAMES.filter(function(g){return have[g[0]];}));
  /* 게임 화면이면 그 게임을 맨 앞에 */
  if(PAGE!=="lounge"){list=list.filter(function(g){return g[0]!==PAGE;});list.unshift([PAGE,NAME[PAGE]]);}
  return list.map(function(g){return '<button type="button" data-f="'+g[0]+'" aria-pressed="'+(filt===g[0])+'"'+(filt===g[0]?' class="g3nw-on"':'')+'>'+esc(g[1])+'</button>';}).join("");
}
function itemHTML(e){
  var gm=e.g==="all"?"공통":NAME[e.g];
  var tag='<span class="g3nw-gm'+(e.g==="all"?" g3nw-all":e.old?" g3nw-old":"")+'">'+esc(gm)+(e.old?" · 옛 2D판":"")+'</span>'+(e.v?'<span>ver '+esc(e.v)+'</span>':'')+'<span>'+esc(e.t||"")+'</span>';
  var sh="";
  if(Array.isArray(e.shots)&&e.shots.length) sh='<div class="g3nw-sh">'+e.shots.map(function(s){
    var one=function(u,l){return u?'<a href="'+esc(u)+'" target="_blank" rel="noopener"><img src="'+esc(u)+'" alt="'+esc(l==="이전"?"이전 모습":"바뀐 모습")+'" loading="lazy" decoding="async"><span class="g3nw-bl">'+l+'</span></a>':"";};
    return '<figure>'+(s.cap?'<figcaption>'+esc(s.cap)+'</figcaption>':'')+'<div class="g3nw-ba">'+one(s.before,"이전")+one(s.after,s.before?"이후":"NEW")+'</div></figure>';
  }).join("")+'</div>';
  return '<div class="g3nw-it"><div class="g3nw-tg">'+tag+'</div><ul>'+e.items.map(function(x){return '<li>'+esc(x)+'</li>';}).join("")+'</ul>'+sh+'</div>';
}
function listHTML(){
  var rows=DATA.filter(function(e){return mine(e,filt);}),h="",last="";
  if(!rows.length) return '<p class="g3nw-nt">아직 적힌 내역이 없어요.</p>';
  rows.slice(0,shown).forEach(function(e){if(e.d!==last){last=e.d;h+='<h3>'+dayTxt(e.d)+'</h3>';}h+=itemHTML(e);});
  if(rows.length>shown) h+='<button type="button" class="g3nw-more">더 보기 ('+(rows.length-shown)+'개 남음)</button>';
  return h;
}
function draw(keepScroll){
  var ls_=box.querySelector(".g3nw-ls"),top=ls_.scrollTop;
  box.querySelector(".g3nw-ch").innerHTML=chips();
  ls_.innerHTML=listHTML();
  if(keepScroll) ls_.scrollTop=top;else ls_.scrollTop=0;
}
function close(){
  if(!box) return;box.remove();box=null;document.removeEventListener("keydown",onKey,true);
  if(back&&back.focus) try{back.focus();}catch(e){}
}
function onKey(ev){if(ev.key==="Escape"){ev.stopPropagation();close();}}
function open(f){
  css();back=document.activeElement;
  if(box) close();
  filt=f||(PAGE==="lounge"?"*":PAGE);shown=PAGE_N;
  box=document.createElement("div");box.id="g3nw";box.setAttribute("role","dialog");box.setAttribute("aria-modal","true");box.setAttribute("aria-labelledby","g3nwT");
  box.innerHTML='<div class="g3nw-bx"><div class="g3nw-hd"><div style="flex:1;min-width:0"><b>UPDATES</b><h2 id="g3nwT">업데이트 내역</h2></div><button type="button" class="g3nw-x">닫기</button></div><div class="g3nw-ch" role="group" aria-label="게임 고르기"></div><div class="g3nw-ls" tabindex="-1"><p class="g3nw-nt">불러오는 중…</p></div></div>';
  document.body.appendChild(box);
  box.addEventListener("click",function(ev){
    if(ev.target===box){close();return;}
    if(ev.target.closest(".g3nw-x")){close();return;}
    var c=ev.target.closest(".g3nw-ch button");if(c&&DATA){filt=c.getAttribute("data-f");shown=PAGE_N;draw();return;}
    if(ev.target.closest(".g3nw-more")){shown+=PAGE_N*2;draw(true);}
  });
  document.addEventListener("keydown",onKey,true);
  box.querySelector(".g3nw-x").focus();
  load().then(function(d){
    if(!box) return;
    if(!d){box.querySelector(".g3nw-ls").innerHTML='<p class="g3nw-nt">내역을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p>';return;}
    draw();
    var n=newest();if(n) ls(seenKey(),n._k);mark();
  });
}

/* ── 단추·한 줄 ── */
var btn=null,strip=null;
function mark(){
  var u=unseen();
  if(btn){var d=btn.querySelector(".g3nw-dot");if(u&&!d){d=document.createElement("span");d.className="g3nw-dot";d.setAttribute("aria-label","새 내역");btn.appendChild(d);}else if(!u&&d)d.remove();}
  if(strip){
    var n=newest();
    if(n){var first=n.items[0]||"";strip.querySelector(".g3nw-tx").innerHTML='<b>'+shortDay(n.d)+' · '+esc(n.g==="all"?"공통":NAME[n.g])+'</b>'+esc(first);}
    var sd=strip.querySelector(".g3nw-dot");if(u&&!sd){sd=document.createElement("span");sd.className="g3nw-dot";sd.setAttribute("aria-label","새 소식");strip.querySelector(".g3nw-lb").appendChild(sd);}else if(!u&&sd)sd.remove();
  }
}
function mountGame(){
  if(btn&&btn.isConnected) return true;
  var home=document.getElementById("home");if(!home) return false;
  var anchor=home.querySelector("#bLook")||home.querySelector("#bRec");
  btn=document.createElement("button");btn.type="button";btn.className="btn sm ghost g3nwBtn";btn.textContent="업데이트 내역";
  btn.onclick=function(){open();};
  if(anchor&&anchor.parentNode) anchor.parentNode.appendChild(btn);
  else{var sub=home.querySelector(".sub");if(!sub) return false;sub.insertAdjacentElement("afterend",btn);}
  return true;
}
function mountLounge(){
  if(strip&&strip.isConnected) return true;
  var lead=document.querySelector("main .lead");if(!lead) return false;
  strip=document.createElement("button");strip.type="button";strip.className="g3nwStrip";
  strip.innerHTML='<span class="g3nw-lb">업데이트 소식</span><span class="g3nw-tx">게임마다 바뀐 점을 모아 봐요</span><span class="g3nw-go">전체 보기 →</span>';
  strip.setAttribute("aria-label","업데이트 내역 전체 보기");
  strip.onclick=function(){open("*");};
  lead.insertAdjacentElement("afterend",strip);
  return true;
}
function start(){
  css();
  var ok=PAGE==="lounge"?mountLounge():mountGame();
  if(!ok) return;
  var go=function(){load().then(mark);};
  if(window.requestIdleCallback) requestIdleCallback(go,{timeout:4000});else setTimeout(go,2500);
}
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",function(){setTimeout(start,0);});else setTimeout(start,0);
window.G3NEWS={open:open,page:PAGE};
})();
