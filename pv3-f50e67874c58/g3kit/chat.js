/* 새 3D 게임 5종이 함께 쓰는 채팅 부품.
   - 방 채팅(방 사람끼리, 서버에 저장 안 됨)과 서버 채팅(라운지 전체, 기존 lobby_chat 표)을 골라 씁니다.
   - 서버 채팅 쓰기는 로그인한 계정만(서버 규칙). 도배·욕설·링크는 서버가 다시 걸러 냅니다.
   - 이모티콘은 라운지 것(stickers.js)을 그대로 씁니다. 읽어 주기 설정(yd-chattts, yd-ttsv)과 차단 목록(yd-block)도 라운지와 같이 씁니다.
   - 이모티콘 원본이 쓰는 이름(esc, $, toast)을 여기서 마련합니다. */
(function(){
"use strict";
var N=window.G3NET,Q=N.Q,NODB=Q.has("nodb");
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
if(!window.esc) window.esc=esc;
if(!window.$) window.$=function(id){return document.getElementById(id);};
var el=function(id){return document.getElementById(id);};
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null;}}
var o=null,room=null,acc=null,tab="lg",open=false,unread=0,lines={room:[],lg:[]},seen={},lgOn=false,lgCh=null,lastSend=0,lastText="",lastTextAt=0,flood={},ready=false;
var BADW=["시발","씨발","씨빨","시빨","씨팔","시팔","ㅅㅂ","ㅆㅂ","병신","ㅂㅅ","ㅄ","좆","존나","ㅈㄴ","지랄","ㅈㄹ","개새끼","새끼","니미","느금","엠창","미친놈","미친년","fuck","shit","bitch"],badLoaded=false;
var WCH=/[가-힣ㄱ-ㅎㅏ-ㅣa-z]/;
function mask(s){
  if(typeof s!=="string"||!s) return s;
  var t="",idx=[],i;for(i=0;i<s.length;i++){var c=s[i].toLowerCase();if(c.length!==1)c=s[i];if(WCH.test(c)){t+=c;idx.push(i);}}
  var hit=null;
  BADW.forEach(function(w){var at=t.indexOf(w);while(at>=0){hit=hit||{};for(var k=at;k<at+w.length;k++)hit[idx[k]]=1;at=t.indexOf(w,at+1);}});
  if(!hit) return s;var out="";for(i=0;i<s.length;i++)out+=hit[i]?"*":s[i];return out;
}
function loadWords(){
  if(badLoaded||NODB) return;badLoaded=true;
  N.sb().then(function(c){return c.from("filter_words").select("word,kind");}).then(function(r){
    if(r&&r.data) r.data.forEach(function(w){if(w.kind==="abuse"&&w.word&&BADW.indexOf(w.word)<0)BADW.push(String(w.word).toLowerCase());});
  }).catch(function(){});
}
function blocked(uid,cid){
  try{var a=JSON.parse(ls("yd-block")||"[]");for(var i=0;i<a.length;i++){if((uid&&a[i].k==="u:"+uid)||(cid&&a[i].k==="c:"+cid))return true;}}catch(e){}
  return false;
}
function toast(t){if(o&&o.say)o.say(t);}
if(!window.toast) window.toast=toast;
var WHY={fast:"너무 빨리 보내고 있어요. 잠깐 뒤에 보내 주세요.",dup:"같은 말을 이어서 보낼 수 없어요.",link:"링크는 보낼 수 없어요.",phone:"전화번호는 보낼 수 없어요.",abuse:"보낼 수 없는 말이 들어 있어요.",word:"보낼 수 없는 말이 들어 있어요."};

/* ───── 읽어 주기 ───── */
var TTSV={basic:{p:1,r:1},low:{p:.6,r:.95,g:"m"},high:{p:1.45,r:1.05,g:"f"},fast:{p:1.05,r:1.45},slow:{p:.95,r:.78},anchor:{p:1,r:1.12,g:"f"},kid:{p:1.9,r:1.15,g:"f"},grandpa:{p:.45,r:.8,g:"m"},robot:{p:.1,r:1.05}};
var ttsOK="speechSynthesis" in window,ttsQ=0,MALE=/injoon|hyunsu|minjun|bongjin|gookmin|jimin|male|남성|남자/i;
function ttsOn(){return ls("yd-chattts")!=="off";}
function myVoice(){var v=ls("yd-ttsv");return TTSV[v]?v:"basic";}
function pickVoice(g){
  var vs=[];try{vs=speechSynthesis.getVoices().filter(function(x){return /^ko/i.test(x.lang);});}catch(e){}
  if(!vs.length) return null;
  var m=vs.filter(function(x){return MALE.test(x.name);}),f=vs.filter(function(x){return !MALE.test(x.name);});
  var pool=(g==="m"&&m.length?m:g==="f"&&f.length?f:vs).slice();
  pool.sort(function(a,b){return (b.localService?1:0)-(a.localService?1:0);});
  return pool[0];
}
function say(text,key){
  if(!ttsOK||!ttsOn()||(window.G3SND&&G3SND.mode()>=2)) return;
  var t=String(text||"").replace(/https?:\/\/\S+/gi,"링크").replace(/\*{2,}/g," ").replace(/(.)\1{3,}/g,"$1$1$1").slice(0,80);
  if(!t.trim()) return;
  try{
    if(!speechSynthesis.speaking&&!speechSynthesis.pending) ttsQ=0;
    if(ttsQ>=3){speechSynthesis.cancel();ttsQ=0;}
    if(speechSynthesis.paused) speechSynthesis.resume();
    var pr=TTSV[key]||TTSV.basic,u=new SpeechSynthesisUtterance(t),v=pickVoice(pr.g);
    u.lang="ko-KR";u.pitch=pr.p;u.rate=pr.r;u.volume=0.9;if(v)u.voice=v;
    u.onend=u.onerror=function(){ttsQ=Math.max(0,ttsQ-1);};ttsQ++;speechSynthesis.speak(u);
  }catch(e){}
}
var warmed=false;
function warm(){if(warmed||!ttsOK)return;warmed=true;try{var u=new SpeechSynthesisUtterance(" ");u.volume=0;speechSynthesis.speak(u);}catch(e){}}

/* ───── 줄 받기·그리기 ───── */
/* 이름: 칭호·닉네임 효과(G3DECO)가 있으면 입힘 */
function who(m){return window.G3DECO?window.G3DECO.nameHTML(mask(m.name),m.uid):esc(mask(m.name));}
/* 보낸 때: 월/일 시:분 */
function when(t){var d=new Date(+t||Date.now()),p=function(n){return (n<10?"0":"")+n;};return (d.getMonth()+1)+"/"+d.getDate()+" "+p(d.getHours())+":"+p(d.getMinutes());}
/* 남의 이름을 누르면 작은 메뉴: 방 초대(방장일 때, 친구에게)·친구 추가(계정 줄 G3ACCT)·신고(신고 부품 G3REP 를 쓰는 게임에서만) */
function canRep(m){return !!(window.G3REP&&!m.mine&&(m.uid||m.cid));}
function frOf(m){var A=window.G3ACCT;return !m.mine&&m.uid&&A&&A.fr?A.fr(m.uid):"";}
function canAct(m){return canRep(m)||!!frOf(m)&&frOf(m)!=="me";}
function lineHTML(m){return '<div class="g3c-ln'+(m.mine?" mine":"")+'"><b'+(canAct(m)?' class="g3c-rep" data-mid="'+esc(String(m.id))+'" title="눌러서 초대·친구 추가·신고"':'')+'>'+who(m)+'</b><span>'+window.msgHTML(mask(m.x))+'</span><time class="g3c-t">'+when(m.t)+'</time></div>';}
function paintList(){
  var box=el("g3cList"),a=lines[tab];
  if(tab==="room"&&!room){box.innerHTML='<p class="g3c-dim">방에 들어가면 방 사람들과 이야기할 수 있어요.</p>';return;}
  if(tab==="lg"&&NODB){box.innerHTML='<p class="g3c-dim">서버를 쓰지 않는 시험 주소라서 서버 채팅이 꺼져 있어요.</p>';return;}
  box.innerHTML=a.length?a.map(lineHTML).join(""):'<p class="g3c-dim">아직 대화가 없어요.</p>';
  box.scrollTop=box.scrollHeight;
}
function paintTabs(){
  el("g3cTabRoom").classList.toggle("on",tab==="room");el("g3cTabLg").classList.toggle("on",tab==="lg");
  el("g3cTabRoom").disabled=!room;
  var inp=el("g3cIn"),can=true,ph="메시지 (100자)";
  if(tab==="lg"){
    if(NODB){can=false;ph="시험 주소라 쓸 수 없어요";}
    else if(!acc){can=false;ph="로그인하면 쓸 수 있어요";}
  }else if(!room){can=false;ph="방에 들어가면 쓸 수 있어요";}
  inp.disabled=!can;inp.placeholder=ph;el("g3cSend").disabled=!can;el("g3cStk").disabled=!can;
  el("g3cTts").textContent=ttsOn()?"읽어 주기 켬":"읽어 주기 끔";
  el("g3cLogin").hidden=!(tab==="lg"&&!acc&&!NODB);
}
function badge(){var b=el("g3cBadge");b.hidden=!unread;b.textContent=unread>9?"9+":String(unread);}
function float(m){
  var box=el("g3cFloat"),d=document.createElement("div");d.className="g3c-bub";d.innerHTML='<b>'+who(m)+'</b> '+window.msgHTML(mask(m.x));
  box.appendChild(d);while(box.children.length>3)box.removeChild(box.firstChild);
  setTimeout(function(){d.classList.add("out");setTimeout(function(){if(d.parentNode)d.parentNode.removeChild(d);},400);},6000);
}
function push(src,m,fresh){
  if(seen[src+m.id]) return;seen[src+m.id]=1;
  if(blocked(m.uid,m.cid)) return;
  var a=lines[src];a.push(m);if(a.length>120)a.splice(0,a.length-120);
  if(src===tab){if(open)paintList();}
  if(!fresh||m.mine) return;
  if(src===tab){
    if(!open){unread++;badge();float(m);}
    say(window.stkSay(mask(m.x)),src==="room"?m.tv:"basic");
  }else if(src==="room"){unread++;badge();}
}
/* 방 채팅: 방 통로로 받은 것 */
function onRoomMsg(p){
  if(!p||!p.m||typeof p.m.x!=="string"||!/^[a-z0-9]{4,16}$/.test(String(p.m.id))||p.m.x.length<1||p.m.x.length>100) return;
  var from=String(p.from||""),now=Date.now(),f=flood[from]=(flood[from]||[]).filter(function(t){return now-t<10000;});
  f.push(now);if(f.length>5) return;                                   /* 한 사람이 10초에 5줄 넘으면 숨김 */
  push("room",{id:p.m.id,name:String(p.name||"손님").slice(0,12),uid:p.uid||null,cid:from,x:p.m.x,t:+p.m.t||now,tv:p.tv,mine:false},ready);
}
/* 서버 채팅 */
function lgRow(r,fresh){push("lg",{id:"L"+r.id,name:String(r.name||"손님").slice(0,12),uid:r.user_id,x:String(r.body||""),t:Date.parse(r.created_at)||Date.now(),mine:!!(acc&&r.user_id===acc.uid)},fresh);}
function lgStart(){
  if(lgOn||NODB) return;lgOn=true;loadWords();
  N.sb().then(function(c){
    lgCh=c.channel("g3-lcfeed-"+o.cid.slice(-8)+Math.random().toString(36).slice(2,6));
    lgCh.on("postgres_changes",{event:"INSERT",schema:"public",table:"lobby_chat"},function(e){if(e&&e.new)lgRow(e.new,true);});
    lgCh.on("postgres_changes",{event:"DELETE",schema:"public",table:"lobby_chat"},function(e){
      var id=e&&e.old&&e.old.id;if(id==null)return;lines.lg=lines.lg.filter(function(m){return m.id!=="L"+id;});if(open&&tab==="lg")paintList();});
    lgCh.subscribe(function(s){
      if(s!=="SUBSCRIBED") return;
      c.from("lobby_chat").select("id,user_id,name,body,created_at").order("created_at",{ascending:false}).limit(50).then(function(r){
        if(r&&r.data){r.data.slice().reverse().forEach(function(x){lgRow(x,false);});lines.lg.sort(function(a,b){return a.t-b.t;});if(open&&tab==="lg")paintList();}
      });
    });
  }).catch(function(){lgOn=false;});
}
function send(text){
  var x=String(text==null?el("g3cIn").value:text).replace(/\s+/g," ").trim().slice(0,100),now=Date.now();
  if(!x) return;
  if(now-lastSend<600){toast(WHY.fast);return;}
  if(x===lastText&&now-lastTextAt<15000){toast(WHY.dup);return;}
  lastSend=now;lastText=x;lastTextAt=now;
  if(text==null) el("g3cIn").value="";
  if(tab==="room"){
    if(!room) return;
    var m={id:Math.random().toString(36).slice(2,10)+now.toString(36).slice(-4),t:now,x:mask(x)};
    room.send({t:"chat",from:o.cid,name:o.name(),uid:acc?acc.uid:null,tv:myVoice(),m:m});
    push("room",{id:m.id,name:o.name(),uid:acc?acc.uid:null,cid:o.cid,x:m.x,t:now,mine:true},true);
    if(open) paintList();
  }else{
    if(!acc||NODB) return;
    N.sb().then(function(c){return c.from("lobby_chat").insert({body:x});}).then(function(r){
      if(!r||!r.error) return;
      var msg=String(r.error.message||""),k=/spam:(\w+)/.exec(msg);
      toast(/banned/.test(msg)?"채팅이 제한된 상태예요.":k&&WHY[k[1]]?WHY[k[1]]:"메시지를 보내지 못했어요.");
    },function(){toast("메시지를 보내지 못했어요.");});
  }
}
function setTab(t){menuClose();tab=t;if(t==="lg")lgStart();unread=0;badge();paintTabs();paintList();}
function setOpen(v){
  open=v;menuClose();el("g3cPanel").hidden=!v;el("g3cBtn").classList.toggle("on",v);
  if(v){warm();unread=0;badge();el("g3cFloat").innerHTML="";if(tab==="lg")lgStart();paintTabs();paintList();}
  el("g3cPop").hidden=true;
}
function build(){
  var d=document.createElement("div");d.id="g3chat";
  d.innerHTML='<div id="g3cFloat"></div>'+
    '<button id="g3cBtn" type="button" aria-label="채팅 열기">채팅<span id="g3cBadge" hidden></span></button>'+
    '<div id="g3cPanel" hidden><div class="g3c-head"><div class="g3c-tabs"><button id="g3cTabRoom" type="button">방 채팅</button><button id="g3cTabLg" type="button">서버 채팅</button></div>'+
    '<button id="g3cTts" type="button" class="g3c-sm"></button><button id="g3cClose" type="button" class="g3c-sm" aria-label="채팅 닫기">닫기</button></div>'+
    '<div id="g3cList"></div><button id="g3cLogin" type="button" hidden>로그인하면 서버 채팅을 쓸 수 있어요 → 로그인</button>'+
    '<div class="g3c-row"><button id="g3cStk" type="button" aria-label="이모티콘">😊</button><input id="g3cIn" maxlength="100" autocomplete="off" enterkeyhint="send"><button id="g3cSend" type="button">보내기</button></div>'+
    '<div id="g3cPop" class="stkpop" hidden></div></div>';
  document.body.appendChild(d);
  el("g3cBtn").onclick=function(){setOpen(!open);};
  el("g3cClose").onclick=function(){setOpen(false);};
  el("g3cTabRoom").onclick=function(){if(room)setTab("room");};
  el("g3cTabLg").onclick=function(){setTab("lg");};
  el("g3cLogin").onclick=function(){if(window.G3ACCT&&window.G3ACCT.login)window.G3ACCT.login();};
  el("g3cTts").onclick=function(){ls("yd-chattts",ttsOn()?"off":"on");if(!ttsOn()&&ttsOK){try{speechSynthesis.cancel();}catch(e){}}paintTabs();};
  el("g3cSend").onclick=function(){send();};
  el("g3cList").addEventListener("click",function(e){
    var b=e.target.closest("[data-mid]");if(!b) return;
    var m=null;lines[tab].forEach(function(x){if(String(x.id)===b.dataset.mid)m=x;});
    if(m&&canAct(m)) menuOpen(m,b);
  });
  el("g3cList").addEventListener("scroll",menuClose);
  el("g3cIn").addEventListener("keydown",function(e){if(e.key==="Enter"&&!e.isComposing){e.preventDefault();send();}});
  var pop=el("g3cPop");
  el("g3cStk").onclick=function(){
    if(pop.hidden&&!pop.innerHTML) pop.innerHTML=STK.map(function(s){return '<button type="button" data-stk="'+s.id+'"'+(s.lv?' data-lv="'+s.lv+'"':'')+' title="'+esc(s.t)+'">'+window.stkHTML(s)+'</button>';}).join("");
    pop.hidden=!pop.hidden;
    if(!pop.hidden){var lv=acc?acc.level:0;Array.prototype.forEach.call(pop.querySelectorAll("[data-lv]"),function(k){k.classList.toggle("lock",lv<+k.dataset.lv);});}
  };
  pop.addEventListener("click",function(e){
    var k=e.target.closest("[data-stk]");if(!k) return;
    if(k.dataset.lv&&(acc?acc.level:0)<+k.dataset.lv){toast("레벨 "+k.dataset.lv+"이 되면 쓸 수 있는 이모티콘이에요.");return;}
    pop.hidden=true;send("[s:"+k.dataset.stk+"]");
  });
}
/* 이름 메뉴(채팅 창 안에 작게). 친구 상태·초대 가능 여부는 계정 줄(G3ACCT)이 알려 줌 */
function menuClose(){var d=el("g3cMenu");if(d)d.remove();}
function menuOpen(m,anchor){
  menuClose();
  var A=window.G3ACCT,f=frOf(m),iw=m.uid&&A&&A.inv?A.inv.why(m.uid):null,h='<b class="g3c-mn">'+who(m)+'</b>';
  if(iw!=null) h+='<button type="button" data-k="inv"'+(iw?' disabled':'')+'>방에 초대하기</button>'+(iw?'<small>'+esc(iw)+'</small>':'');
  if(f==="none") h+='<button type="button" data-k="add">친구 추가</button>';
  else if(f==="inc") h+='<button type="button" data-k="add">친구 요청 수락</button>';
  else if(f==="out") h+='<small>친구 요청을 보냈어요</small>';
  else if(f==="friend"&&iw==null) h+='<small>친구예요. 방을 만들면 여기서 초대할 수 있어요.</small>';
  if(canRep(m)) h+='<button type="button" data-k="rep" class="g3c-mrep">신고하기</button>';
  h+='<button type="button" data-k="x" class="g3c-mx">닫기</button>';
  var d=document.createElement("div");d.id="g3cMenu";d.setAttribute("role","menu");d.innerHTML=h;
  var pan=el("g3cPanel");pan.appendChild(d);
  var pr=pan.getBoundingClientRect(),ar=anchor.getBoundingClientRect(),top=ar.bottom-pr.top+4,mh=d.offsetHeight||0;
  if(top+mh>pr.height-8) top=Math.max(8,ar.top-pr.top-mh-4);
  d.style.top=top+"px";d.style.left=Math.max(8,Math.min(ar.left-pr.left,pr.width-(d.offsetWidth||200)-8))+"px";
  d.addEventListener("click",function(e){
    var b=e.target.closest("button[data-k]");if(!b||b.disabled) return;var k=b.dataset.k;menuClose();
    if(k==="inv"&&A&&A.inv) A.inv.send(m.uid);
    else if(k==="add"&&A&&A.add) Promise.resolve(A.add(m.uid)).then(function(){if(open)paintList();});
    else if(k==="rep"&&canRep(m)) window.G3REP.open({uid:m.uid,cid:m.cid,name:m.name,ctx:function(){return repCtx(m.uid,m.cid);}});
  });
}
/* 신고 증거: 지금 방 코드와 그 사람의 최근 채팅(방·서버 채팅 합쳐 10줄) */
function repCtx(uid,cid){
  var out=[];if(room&&room.code)out.push((location.pathname.replace(/\/(index\.html)?$/,"").split("/").pop()||"lounge")+" 방 "+room.code);
  var a=lines.room.concat(lines.lg).filter(function(m){return (uid&&m.uid===uid)||(cid&&m.cid===cid);}).sort(function(x,y){return x.t-y.t;}).slice(-10);
  a.forEach(function(m){out.push(when(m.t)+" "+(m.name||"")+": "+m.x);});
  return out.join("\n");
}
window.G3CHAT={
  repCtx:repCtx,
  /* opt: {cid, name():별명, say(글):짧은 알림} */
  init:function(opt){
    o=opt;build();paintTabs();badge();
    N.account().then(function(a){acc=a;paintTabs();});
    setTimeout(function(){ready=true;},1500);
    if(!NODB&&!/^zz/.test(o.cid)) N.sb().then(function(c){return c.rpc("checkin",{p_cid:o.cid,p_name:o.name()||null});}).catch(function(){});
  },
  /* 방에 들어가거나 나올 때. r: G3NET.Room 또는 null */
  setRoom:function(r){
    room=r&&!r.solo?r:null;lines.room=[];flood={};ready=false;setTimeout(function(){ready=true;},1500);
    tab=room?"room":"lg";unread=0;badge();paintTabs();if(open){if(tab==="lg")lgStart();paintList();}
  },
  onRoomMsg:onRoomMsg,
  account:function(){return acc;},
  state:function(){return {tab:tab,open:open,unread:unread,room:lines.room.length,lg:lines.lg.length,acc:!!acc};}
};
window.addEventListener("g3deco",function(){try{if(open)paintList();}catch(e){}});
})();
