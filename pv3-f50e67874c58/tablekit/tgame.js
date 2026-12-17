/* 칩을 쓰는 카드 게임(블랙잭·홀덤)이 함께 쓰는 방·화면 연결. 놀이 규칙은 각 게임의 engine.js, 탁자는 view.js, 단추와 배치는 각 게임의 game.js.
   방 만들기·손패 가리기·신고·상점은 원카드 3D 와 같은 방식이고, 기록은 예전 2D 블랙잭·홀덤과 같은 서버 자리
   (tg_reports, tg_practice, rank_board, claim_achievements, items cback/cface)를 씁니다. 새 서버 SQL 은 없습니다. */
(function(){
"use strict";
window.TGAME=function(cfg){
var X=cfg.engine,N=window.G3NET,Q=N.Q,me=N.cid(),TV=window.TV,SEAL=window.G3SEAL,SND=window.G3SND,GK=cfg.game,GN=cfg.name,SK=cfg.key;
var BOTN={1:["토끼봇","거북봇","다람봇"],2:["여우봇","너구리봇","수달봇"],3:["호랑봇","독수리봇","상어봇"]},LVN={1:"쉬움",2:"보통",3:"어려움"},LVK={1:"easy",2:"normal",3:"hard"};
var NODB=Q.has("nodb"),MAXP=4,MINP=cfg.min,LK={};
var acct=null,room=null,G=null,E=null,watch=null,msgT=0,toastT=0,myHand=[],myGid=null,sheetFor=null,sent=null,seenEv=null,tk="",tkAt=0;
var $=function(id){return document.getElementById(id);};
function lookOfId(id){if(id===me&&acct)return LK[acct.uid]||{};var p=pl(id);return p&&p.u&&LK[p.u]||{};}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function clean(s){return String(s||"").replace(/[<>\u0000-\u001f]/g,"").trim().slice(0,10)||"손님";}
function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null;}}
function myName(){return clean($("nick").value);}
function say(t,ms){var m=$("msg");m.textContent=t;m.hidden=false;clearTimeout(msgT);msgT=setTimeout(function(){m.hidden=true;},ms||2600);}
function isBotId(id){return /^bot\d+$/.test(id);}
function pl(id){if(!G)return null;for(var i=0;i<G.players.length;i++)if(G.players[i].id===id)return G.players[i];return null;}
function nm(id){var p=pl(id);return p?p.name:(G&&G.s&&G.s.names&&G.s.names[id])||"?";}
/* ───── 방장 쪽 ───── */
var absent={},needPub=false;
function uidOk(u){return typeof u==="string"&&/^[0-9a-f-]{36}$/.test(u)?u:null;}
function newRoomState(){return {v:1,host:me,code:"",pub:true,phase:"lobby",players:[{id:me,name:myName(),bot:0,u:acct?acct.uid:null,pk:SEAL.pub()}],bn:0};}
/* 판이 바뀐 뒤: 모두가 보는 판(s)과, 그 사람만 풀 수 있게 가린 손패(hx) */
function sync(G){
  E.seq++;G.s=X.pub(E);G.s.names=E.names;G.hk=SEAL.pub();G.hx={};
  var P=X.priv(E);
  if(P) E.order.forEach(function(id){
    if(id===me||isBotId(id)) return;
    var p=pl(id);if(!p||!p.pk||!SEAL.has(p.pk)) return;
    var x=SEAL.seal(p.pk,G.gid+":"+E.seq,P[id].join(","));if(x)G.hx[id]=x;
  });
  if(E.over&&G.phase!=="over"){G.phase="over";G.fin=X.final(E).map(function(f){var p=pl(f.id);if(p&&p.u)f.u=p.u;if(p&&p.bot)f.bot=p.bot;return f;});}
  if(G.solo)saveSolo();else saveEng();
}
function missingHands(){
  if(!E||!G||G.phase!=="play"||!X.priv(E)) return false;
  return E.order.some(function(id){var p=pl(id);return id!==me&&p&&!p.bot&&p.pk&&SEAL.has(p.pk)&&!(G.hx&&G.hx[id]);});
}
function lvOf(id){var p=pl(id);return isBotId(id)?(p&&p.bot)||2:0;}
function reduce(G,from,a){
  var host=from===G.host,i,now=Date.now(),err,p;
  switch(a.t){
    case "hello":
      for(i=0;i<G.players.length;i++) if(G.players[i].id===from){ if(G.phase==="lobby"){G.players[i].name=clean(a.name);G.players[i].u=uidOk(a.u);} return true; }
      if(G.phase!=="lobby"||G.players.length>=MAXP) return false;
      G.players.push({id:from,name:clean(a.name),bot:0,u:uidOk(a.u)}); return true;
    case "pk":
      p=pl(from);if(!p||typeof a.pk!=="string"||a.pk.length>200||p.pk===a.pk) return false;
      p.pk=a.pk;if(G.hx)delete G.hx[from];SEAL.derive(a.pk,function(){needPub=true;});return true;
    case "leave":
      if(G.phase==="lobby"){G.players=G.players.filter(function(p){return p.id!==from;});return true;}
      if(G.phase==="play"&&E&&E.gid===G.gid&&X.drop(E,from,now)){sync(G);return true;}
      return false;
    case "pub": if(!host||G.phase!=="lobby") return false;G.pub=!!a.v;return true;
    case "bot+":
      if(!host||G.phase!=="lobby"||G.players.length>=MAXP) return false;
      G.bn=(G.bn||0)+1;var lv=a.lv===1||a.lv===3?a.lv:2;G.players.push({id:"bot"+G.bn,name:BOTN[lv][(G.bn-1)%3]+(G.bn>3?G.bn:""),bot:lv});return true;
    case "bot-": if(!host||G.phase!=="lobby") return false;G.players=G.players.filter(function(p){return !(p.bot&&p.id===a.id);});return true;
    case "botlv":
      if(!host||G.phase!=="lobby") return false;
      for(i=0;i<G.players.length;i++) if(G.players[i].bot&&G.players[i].id===a.id){var l=a.lv===1?1:a.lv===3?3:2,bn=+a.id.slice(3);G.players[i].bot=l;G.players[i].name=BOTN[l][(bn-1)%3]+(bn>3?bn:"");}
      return true;
    case "start":
      if(!host||G.phase!=="lobby"||G.players.length<MINP) return false;
      G.gid=String(Math.floor(now/100));E=X.create(G.players.map(function(p){return {id:p.id,name:p.name};}),now);E.gid=G.gid;
      G.phase="play";G.fin=null;G.s=null;absent={};sync(G);return true;
    case "go":
      if(G.phase!=="play"||!E||a.gid!==G.gid||E.gid!==G.gid||!a.a||typeof a.a!=="object") return false;
      if(a.tk!==E.tk) return false;                 /* 같은 동작이 두 번 오거나 늦게 온 것은 무시 */
      err=X.act(E,from,a.a,now);if(err){if(err!=="x"&&from===me)say(err);return false;}
      delete absent[from];sync(G);return true;
    case "again": if(!host||G.phase!=="over") return false;G.phase="lobby";G.s=null;G.hx=null;G.fin=null;E=null;return true;
  }
  return false;
}
function tick(G,ctx){
  var now=ctx.now,ch=false,i,p;
  if(G.phase==="lobby"){
    for(i=G.players.length-1;i>=0;i--){p=G.players[i];
      if(p.bot||p.id===G.host||ctx.present[p.id]){delete absent[p.id];continue;}
      if(!absent[p.id]) absent[p.id]=now; else if(now-absent[p.id]>6000){G.players.splice(i,1);delete absent[p.id];ch=true;}
    }
    if(G.hk!==SEAL.pub()&&SEAL.pub()){G.hk=SEAL.pub();ch=true;}
    return ch;
  }
  if(G.phase!=="play") return false;
  if(!E||E.gid!==G.gid){
    /* 방장이 새로고침했으면 이 기기에 적어 둔 판을 그대로, 다른 사람이 방장을 이어받았으면 치르던 판만 무르고 이어감 */
    var old=loadEng();E=old||X.rebuild(JSON.parse(JSON.stringify(G.s)),G.s.names||{},now);E.gid=G.gid;absent={};if(old){E.dl=now+(E.lim||4000);E.botAt={};}sync(G);return true;
  }
  if(needPub){needPub=false;if(missingHands()){sync(G);return true;}}
  E.order.forEach(function(id){if(isBotId(id)||id===me||ctx.solo||ctx.present[id])delete absent[id];else if(!absent[id])absent[id]=now;});
  if(X.tick(E,now,{solo:ctx.solo,lv:lvOf,gone:function(id){return !!absent[id]&&now-absent[id]>8000;}})){sync(G);return true;}
  return false;
}
function readJ(k){try{return JSON.parse(store(k)||"null");}catch(e){return null;}}
function saveEng(){if(!G||G.solo||!G.code||!E||E.gid!==G.gid)return;try{store(SK+"-eng-"+me,JSON.stringify({me:me,code:G.code,gid:G.gid,at:Date.now(),E:E}));}catch(e){}}
function loadEng(){
  var d=readJ(SK+"-eng-"+me);
  if(!d||!d.E||!G||!G.s||d.me!==me||d.code!==G.code||d.gid!==G.gid||d.E.seq!==G.s.seq||Date.now()-d.at>6*3600e3) return null;
  return d.E;
}

/* ───── 사람 신고하기(버그 악용·비매너 등). 창과 서버 보내기는 g3kit/report.js ───── */
function canRep(id){var p=pl(id);return !!(window.G3REP&&G&&!G.solo&&id!==me&&!isBotId(id)&&!(p&&p.bot));}
function repOpen(id){
  if(!canRep(id)) return;
  var p=pl(id)||{},code=G.code,gid=G.gid,seq=G.s&&G.s.seq;
  window.G3REP.open({uid:p.u||null,cid:id,name:nm(id),ctx:function(){
    var a=[GN+" 방 "+code+(gid?" · 판 "+gid+(seq?" #"+seq:""):"")+" · "+(G&&G.phase==="lobby"?"대기실":G&&G.phase==="over"?"판 끝남":"게임 중")];
    var c=window.G3CHAT&&window.G3CHAT.repCtx?window.G3CHAT.repCtx(p.u||null,id):"";if(c)a.push(c.replace(/^\S+ 방 [A-Z0-9]+\n?/,""));
    return a.join("\n");
  }});
}
if(window.G3REP) window.G3REP.say=function(t){say(t,3200);};
/* ───── 들어가기·나가기 ───── */
function makeRoom(){
  store("g3-name",myName());
  return new N.Room({game:GK,cid:me,name:myName(),uid:function(){return acct?acct.uid:null;},reduce:reduce,tick:tick,
    onState:function(g){G=g;onState();},
    onChat:function(p){window.G3CHAT.onRoomMsg(p);},
    onError:function(m){say(m);leave();}});
}
function stopWatch(){if(watch){watch.close();watch=null;}}
function locked(){if(window.G3PVLOCK){say("미리보기는 관리자 계정으로 로그인해야 열립니다.");return true;}return false;}
function startSolo(bots,lv){
  if(locked()||room) return;
  stopWatch();room=makeRoom();var s=newRoomState();s.pub=false;s.solo=true;
  for(var i=1;i<=bots;i++){s.bn=i;s.players.push({id:"bot"+i,name:BOTN[lv][(i-1)%3],bot:lv});}
  room.solo_(s);window.G3CHAT.setRoom(null);room.act({t:"start"});
}
function nameOk(){
  if(acct||NODB) return Promise.resolve(true);
  return N.sb().then(function(c){return c.rpc("nick_taken",{n:myName()});}).then(function(r){
    if(r&&r.data===true){say("다른 사람이 계정에 등록한 별명이에요. 다른 별명을 써 주세요.");return false;}
    return true;
  },function(){return true;});
}
function startRoom(){
  if(locked()) return;
  if(NODB&&N.MODE!=="bc"){say("서버를 쓰지 않는 시험 주소라서 방을 만들 수 없습니다.");return;}
  nameOk().then(function(ok){
    if(!ok||room) return;
    stopWatch();room=makeRoom();var c=N.newCode();room.create(newRoomState(),c);location.hash=c;window.G3CHAT.setRoom(room);
  });
}
function joinRoom(code){
  code=String(code||"").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,5);
  if(code.length<5){say("방 코드 5글자를 넣어 주세요.");return;}
  if(locked()) return;
  if(NODB&&N.MODE!=="bc"){say("서버를 쓰지 않는 시험 주소라서 방에 들어갈 수 없습니다.");return;}
  nameOk().then(function(ok){
    if(!ok||room) return;
    stopWatch();room=makeRoom();room.join(code);location.hash=code;window.G3CHAT.setRoom(room);
    $("home").hidden=true;say("방에 들어가는 중…");
  });
}
function leave(){
  if(room){room.leave();room=null;}
  if(G&&G.solo) store(SK+"-solo","");
  window.G3CHAT.setRoom(null);
  G=null;E=null;sent=null;myGid=null;myHand=[];handFor=null;sheetFor=null;seenEv=null;$("modal").hidden=true;$("toast").className="";if(cfg.reset)cfg.reset();
  if(location.hash) history.replaceState(null,"",location.pathname+location.search);
  paint();homeDemo();startWatch();
}
function startWatch(){
  if(NODB||watch) return;
  watch=N.watchRooms(GK,me,function(list){
    var el=$("rooms");
    if(!list.length){el.innerHTML='<p class="dim">지금 열려 있는 방이 없습니다.</p>';return;}
    el.innerHTML=list.slice(0,12).map(function(r){var x='<button class="btn sm" data-code="'+esc(r.code)+'"><span>'+esc(r.name)+'의 방</span><span>'+(+r.n||0)+'/4 '+(r.st?"구경":"들어가기")+'</span></button>';return r.st?x:'<div class="rrow">'+x+'<button class="btn sm ghost rw" data-code="'+esc(r.code)+'" data-w="1">관전</button></div>';}).join("");
  });
}
/* ───── 판 받기 ───── */
var pkSent=null,handFor=null;
function onState(){
  if(!G) return;
  if(G.host!==me&&!G.solo&&E) E=null;
  if(G.host===me&&!G.solo) G.players.forEach(function(p){if(p.pk&&p.id!==me&&!SEAL.has(p.pk))SEAL.derive(p.pk,function(){needPub=true;});});
  var mp=pl(me);
  if(room&&mp&&SEAL.pub()&&mp.pk!==SEAL.pub()&&pkSent!==G.host+G.v){pkSent=G.host+G.v;room.act({t:"pk",pk:SEAL.pub()});}
  if(G.hk&&G.host!==me&&!SEAL.has(G.hk)) SEAL.derive(G.hk,function(){if(G)onState();});
  if(G.phase!=="lobby"&&G.s){
    var hid=G.gid+":"+(cfg.handId?cfg.handId(G.s):"");
    if(handFor!==hid){handFor=hid;myHand=[];}
    myGid=G.gid;
    if(G.host===me&&E&&E.gid===G.gid){var P=X.priv(E);myHand=P&&P[me]?P[me].slice():[];}
    else if(G.hx&&G.hx[me]&&G.hk&&SEAL.has(G.hk)){var t=SEAL.open(G.hk,G.gid+":"+G.s.seq,G.hx[me]);if(t!==null)myHand=t?t.split(","):[];}
  }
  paint();
}

/* ───── 그리기 ───── */
function show(id){["home","room","play","look"].forEach(function(k){$(k).hidden=k!==id;});document.body.classList.toggle("playing",id==="play");document.body.classList.toggle("looking",id==="look");fitPad();}
function seatList(){var o=G.s.order,i=o.indexOf(me);return i<0?o.slice():o.slice(i).concat(o.slice(0,i));}
function inGame(){return !!(G&&G.s&&G.s.order.indexOf(me)>=0);}
function paint(){
  if(!G){if($("look").hidden)show("home");return;}
  if(room&&room.isHost()&&!G.solo) room.advertise(G.pub&&G.phase!=="over"?{code:G.code,name:(pl(G.host)||{}).name||"",n:G.players.length,max:MAXP,st:G.phase==="lobby"?0:1}:null);
  if(G.phase==="lobby"){show("room");paintRoom();$("modal").hidden=true;if(seenEv!==null){sheetFor=null;seenEv=null;if(cfg.reset)cfg.reset();homeDemo();}return;}
  if($("play").hidden)show("play");
  paintPlay();
}
function paintRoom(){
  var host=G.host===me,n=G.players.length,pk=G.players.map(function(p){return p.u||"";}).join();
  if(pk!==roomLookKey){roomLookKey=pk;fetchLooks();}
  $("rCode").textContent=G.code||"";$("bCopy").hidden=!!G.solo;
  $("rPlayers").innerHTML=G.players.map(function(p){
    var r='<div class="p"><span class="dot" style="background:'+(p.bot?"#8aa":"#f2b63c")+'"></span><span class="nm">'+nameHTML(p.id,p.name,true)+'</span>';
    if(p.bot){
      if(host) r+='<select data-bot="'+esc(p.id)+'" aria-label="봇 수준">'+[1,2,3].map(function(l){return '<option value="'+l+'"'+(p.bot===l?" selected":"")+'>'+LVN[l]+'</option>';}).join("")+'</select><button class="x" data-del="'+esc(p.id)+'" aria-label="봇 빼기">×</button>';
      else r+='<small>봇 · '+LVN[p.bot]+'</small>';
    }else r+='<small>'+(p.id===G.host?"방장":"")+(p.id===me?" (나)":"")+'</small>'+(canRep(p.id)?'<button class="btn sm ghost rp" data-rep="'+esc(p.id)+'">신고</button>':'');
    return r+'</div>';
  }).join("");
  $("rHost").hidden=!host;$("bBot").disabled=n>=MAXP;$("oPub").checked=!!G.pub;$("oDesc").textContent=cfg.desc;
  $("rInfo").textContent=n<MINP?"두 명부터 시작할 수 있습니다. 봇을 넣어도 돼요.":host?(n===1?"혼자 딜러와 겨룰 수도 있고, 친구나 봇을 넣어도 돼요.":""):"방장이 시작하기를 기다리는 중입니다.";
  $("bStart").hidden=!host;$("bStart").disabled=n<MINP;
}
var logs=[];
function logLine(t){if(!t)return;logs=logs.concat(t).slice(-5);$("log").innerHTML=logs.map(function(x,i,a){return '<div style="opacity:'+(.4+.6*(i+1)/a.length)+'">'+esc(x)+'</div>';}).join("");}
function toast(t,cls,ms){var el=$("toast");el.textContent=t;el.className="on "+(cls||"");clearTimeout(toastT);toastT=setTimeout(function(){el.className="";},ms||1700);}
function ctx(){
  var s=G.s;
  return {G:G,s:s,me:me,list:seatList(),inGame:inGame(),live:G.phase==="play"&&!s.over&&!sent,host:G.host===me,hand:myGid===G.gid?myHand:[],look:lookOfId,nm:nm,esc:esc,V:TV,P:TV.G.P,over:G.phase==="over",solo:!!G.solo};
}
/* 이름표: 자리의 화면 위치에 붙이고, 화면 밖으로 나가지 않게 실제 폭으로 들여놓음 */
function paintTags(c){
  var S=TV.size(),h=cfg.tags(c).map(function(t){
    var id=t.id,rp=id&&canRep(id),p=TV.at(t.x,t.z,t.y||0),tt=id&&!isBotId(id)?titleOf(lookOfId(id)):"";
    return '<div class="tag '+(t.cls||"")+(rp?" rp":"")+'"'+(rp?' data-rep="'+esc(id)+'" title="눌러서 신고하기"':'')+' style="left:'+Math.round(p[0])+'px;top:'+Math.round(p[1])+'px">'+(id?(tt?'<i>'+tt+'</i>':'')+'<b>'+nameHTML(id)+'</b>':'')+t.html+'</div>';
  }).join(""),el=$("tags");
  if(el._h===h) return;el._h=h;el.innerHTML=h;
  Array.prototype.forEach.call(el.children,function(d){var w=d.offsetWidth/2+4,x=parseFloat(d.style.left),q=Math.max(w,Math.min(S[0]-w,x));if(q!==x)d.style.left=Math.round(q)+"px";});
}
function paintPlay(){
  var s=G.s;if(!s) return;
  if(sent&&(sent.key!==G.gid+":"+s.tk+":"+s.en||Date.now()-sent.at>4000)) sent=null;
  if(lookFor!==G.gid){lookFor=G.gid;fetchLooks();}
  if(tk!==G.gid+":"+s.tk){tk=G.gid+":"+s.tk;tkAt=Date.now();}
  var first=seenEv===null||seenEv.gid!==G.gid,fresh=G.solo||s.en<=2;
  if(first){seenEv={gid:G.gid,n:s.en};logs=[];sheetFor=null;$("toast").className="";if(cfg.reset)cfg.reset();if(G.phase==="play"){SND.sfx("cshuffle");if(s.ev.length)logLine(s.ev[s.ev.length-1].text);}}
  var c=ctx();
  cfg.controls(c);fitPad();
  if(TV.ready()) TV.set(cfg.scene(c),first&&(G.phase==="over"||!fresh));
  s.ev.forEach(function(e){if(e.i>seenEv.n){seenEv.n=e.i;logLine(e.text);cfg.event(e,c,{toast:toast,sfx:SND.sfx});}});
  $("hMode").textContent=(window.innerWidth<560?(G.solo?"":G.code+" "):(G.solo?"혼자 하기":"방 "+G.code)+" · ")+cfg.mode(s);
  if(TV.ready()) paintTags(c);
  if(G.phase==="over"&&sheetFor!==G.gid){sheetFor=G.gid;var g0=G.gid;setTimeout(function(){if(G&&G.phase==="over"&&G.gid===g0)openSheet();},1500);SND.sfx("over");record();}
}
function act(a){
  if(!G||G.phase!=="play"||!room||sent) return;
  sent={key:G.gid+":"+G.s.tk+":"+G.s.en,at:Date.now()};
  var m={t:"go",gid:G.gid,tk:G.s.tk,a:a};
  if(room.isHost()){sent=null;room.act(m);}else{room.act(m);paint();}
}
function sheetHTML(){
  var f=G.fin||[],h=G.s.hist||[],cols=f.map(function(x){return x.id;});
  function cell(v){return v==null?'<td class="num dim">-</td>':'<td class="num '+(v>0?"up":v<0?"dn":"")+'">'+(v>0?"+":"")+v+'</td>';}
  return '<div class="sheetwrap"><table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>칩</th></tr></thead><tbody>'+f.map(function(r){
    return '<tr'+(r.id===me?' class="me"':'')+'><td class="num">'+r.rank+'</td><td class="nm">'+nameHTML(r.id,r.name)+(r.bot?' <small class="dim">봇</small>':"")+(canRep(r.id)?' <button class="btn sm ghost rp" data-rep="'+esc(r.id)+'">신고</button>':"")+'</td><td class="big">'+r.chips+'</td></tr>';
  }).join("")+'</tbody></table></div>'+(h.length?'<h2 style="margin:12px 0 6px">'+cfg.unit+'별 기록</h2><div class="sheetwrap"><table class="sheet"><thead><tr><th>'+cfg.unit+'</th>'+f.map(function(r){return '<th>'+esc(r.name)+'</th>';}).join("")+'</tr></thead><tbody>'+h.map(function(r,i){return '<tr><td class="num">'+(i+1)+'</td>'+cols.map(function(c){return cell(r[c]);}).join("")+'</tr>';}).join("")+'</tbody></table></div>':"");
}
function openSheet(){
  var f=G.fin||[];if(!f.length) return;
  $("mTitle").textContent="결과 · 1등 "+nm(f[0].id);
  $("mBody").innerHTML=sheetHTML()+'<p class="dim" id="recNote" style="margin-top:8px">'+recNote()+'</p>';
  $("mBtns").innerHTML=(G.host===me?'<button class="btn pri" id="mAgain">한 판 더</button>':'<p class="dim" style="flex:1 1 100%">방장이 다시 시작하기를 기다리는 중입니다.</p>')+'<button class="btn ghost" id="mLeave">나가기</button><button class="btn ghost" id="mClose">탁자 보기</button>';$("modal").hidden=false;
}

/* ───── 기록 (예전 2D 블랙잭·홀덤과 같은 자리) ───── */
var SRV=!NODB&&(N.NS==="live"||(N.PV&&N.NS==="pv")),recSt={};
function recNote(){
  if(!G||!G.fin) return "";
  if(!SRV) return N.NS==="share"?"친구용 시험판이라 기록이 남지 않아요.":"";
  if(!acct) return "로그인하면 기록이 남아요.";
  var s=recSt[G.gid],solo=G.fin.filter(function(f){return !f.bot;}).length===1;
  return s==="ok"?(solo?"혼자 하기 기록을 남겼어요. 나만 볼 수 있고 순위에는 들어가지 않아요.":"대전 기록을 보냈어요. 다른 사람도 같은 결과를 보내면 순위에 들어가요."):s==="saving"?"기록하는 중…":s==="fast"?"너무 빨리 끝난 판이라 기록하지 않았어요.":s==="solo"?"로그인한 사람이 둘 이상인 판만 대전 기록에 들어가요.":s==="fail"?"기록하지 못했어요. 인터넷을 확인해 주세요.":"";
}
function rpc(n,a){return N.sb().then(function(c){return c.rpc(n,a);}).then(function(r){if(r.error)throw r.error;return r.data;});}
function setRec(k,v){recSt[k]=v;var el=$("recNote");if(el&&G&&G.gid===k)el.textContent=recNote();}
function record(){
  var gid=G.gid,f=G.fin;if(!f||!SRV||!acct||recSt[gid]) return;
  var mine=f.filter(function(x){return x.id===me;})[0];if(!mine) return;
  var key=SK+"-rep-"+gid;if(store(key)){recSt[gid]="ok";return;}
  setRec(gid,"saving");
  var ppl=f.filter(function(x){return !x.bot;}),bots=f.filter(function(x){return x.bot;}),job;
  if(ppl.length===1){
    /* 딜러와 단둘이면 시작보다 칩이 늘었을 때 이긴 것으로 셈 */
    var lv=Math.max.apply(null,bots.map(function(x){return x.bot;}).concat([1]));
    job=N.sb().then(function(c){return c.from("tg_practice").insert({game:GK,game_key:"bots:g3:"+gid,level:LVK[lv],bots:Math.min(3,bots.length),rank:bots.length?Math.min(4,mine.rank):mine.chips>X.cfg.start?1:2,chips:Math.min(1e7,mine.chips)});});
  }else{
    var rows=[];ppl.forEach(function(x,i){if(uidOk(x.u)&&!rows.some(function(r){return r.subject===x.u;}))rows.push({game:GK,game_id:"g3-"+(G.code||"x")+"-"+gid,subject:x.u,rank:i+1,players:ppl.length,chips:Math.min(1e7,x.chips)});});
    if(rows.length<2){setRec(gid,"solo");claim(mine.feats,false);return;}
    job=N.sb().then(function(c){return c.from("tg_reports").insert(rows);});
  }
  job.then(function(r){if(r.error&&r.error.code!=="23505")throw r.error;store(key,"1");setRec(gid,"ok");claim(mine.feats,ppl.length>1);}).then(null,
    function(e){setRec(gid,/too fast/.test(e&&e.message||"")?"fast":"fail");});
}
function claim(feats,again){
  feats=(feats||[]).filter(function(x){return /^(bj|th)_[a-z0-9_]{2,20}$/.test(x);});
  function go(fs){rpc("claim_achievements",{feats:fs}).then(function(a){if(a&&a.length)say("업적 달성: "+a.map(function(x){return x.name+" (+"+x.points+"P)";}).join(", "),4200);return rpc("claim_level_rewards",{});})
    .then(function(l){if(l&&l.length)setTimeout(function(){say("레벨 보상: "+l.map(function(x){return x.name;}).join(", "));},4400);},function(){});}
  setTimeout(function(){go(feats);},3500);
  if(again) setTimeout(function(){go([]);},16000);
}

/* ───── 순위 · 전적 · 업적 ───── */
var recTab="rank",recPer="week",PERN={day:"오늘",week:"이번 주",month:"이번 달",year:"올해",all:"전체"};
function recOpen(){
  $("mTitle").textContent=GN+" 기록";
  $("mBody").innerHTML='<div class="seg" id="recTabs">'+[["rank","순위"],["hist","내 전적"],["prac","봇전"],["ach","업적"]].map(function(t){return '<button data-tab="'+t[0]+'"'+(recTab===t[0]?' class="on"':'')+'>'+t[1]+'</button>';}).join("")+'</div>'+
    '<div class="seg" id="recPer" style="margin-top:6px"'+(recTab==="rank"?"":" hidden")+'>'+Object.keys(PERN).map(function(k){return '<button data-per="'+k+'"'+(recPer===k?' class="on"':'')+'>'+PERN[k]+'</button>';}).join("")+'</div><div id="recBox" class="sheetwrap" style="margin-top:8px;min-height:120px"><p class="dim" style="padding:10px">불러오는 중…</p></div>';
  $("mBtns").innerHTML='<button class="btn" id="mClose">닫기</button>';$("modal").hidden=false;
  var tab=recTab,per=recPer,box=$("recBox");
  function put(h){if(recTab===tab&&recPer===per&&$("recBox")===box)box.innerHTML=h;}
  function none(t){put('<p class="dim" style="padding:10px">'+t+'</p>');}
  function fail(){none("기록을 불러오지 못했습니다. 잠시 후 다시 해 주세요.");}
  function day(s){var d=new Date(s);return (d.getMonth()+1)+"/"+d.getDate();}
  if(NODB){none("서버를 쓰지 않는 시험 주소입니다.");return;}
  if((tab==="hist"||tab==="prac")&&!acct){none("로그인하면 내 전적이 남습니다.");return;}
  if(tab==="rank") rpc("rank_board",{p_game:GK,p_period:per,p_friends:false}).then(function(a){
    if(!a||!a.length) return none("아직 기록이 없어요. 로그인한 친구들과 한 판 해 보세요! (로그인한 사람 2명 이상인 판만 들어가요)");
    function table(){put('<table class="sheet"><thead><tr><th>#</th><th>이름</th><th>1등</th><th>판</th><th>평균 등수</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm">'+nickOf(r.name,LK[r.user_id])+'</td><td class="big">'+(+r.wins||0)+'</td><td class="num">'+(+r.games||0)+'</td><td class="num">'+Number(r.avg_rank).toFixed(1)+'</td></tr>';}).join("")+'</tbody></table>');}
    table();var need=a.map(function(r){return r.user_id;}).filter(function(u){return u&&!LK[u];});
    if(need.length)rpc("oc_looks_of",{ids:need}).then(function(rows){rowsToLooks(rows);table();},function(){});
  }).then(null,fail);
  else if(tab==="hist"||tab==="prac") N.sb().then(function(c){
    return tab==="hist"?c.from("tg_results").select("rank,players,chips,played_at").eq("game",GK).eq("user_id",acct.uid).order("played_at",{ascending:false}).limit(50)
      :c.from("tg_practice").select("*").eq("game",GK).limit(200);
  }).then(function(r){
    if(r.error) throw r.error;var a=(r.data||[]).slice(),w;
    if(tab==="prac")a.sort(function(x,y){return String(y.played_at||y.created_at||"").localeCompare(String(x.played_at||x.created_at||""));});
    a=a.slice(0,50);w=a.filter(function(x){return x.rank===1;}).length;
    if(!a.length) return none(tab==="hist"?"로그인한 친구와 "+GN+" 대전을 하면 여기에 기록돼요.":"아직 봇전 기록이 없어요.");
    put('<p class="dim" style="padding:8px 10px 0">최근 '+a.length+'판 · '+w+'승</p><table class="sheet"><thead><tr><th>날짜</th><th>'+(tab==="hist"?"인원":"상대")+'</th><th>등수</th><th>남은 칩</th></tr></thead><tbody>'+a.map(function(t){
      return '<tr><td class="num">'+day(t.played_at||t.created_at)+'</td><td>'+(tab==="hist"?(+t.players||0)+"명":+t.bots?"봇 "+(+t.bots)+" · "+({easy:"쉬움",normal:"보통",hard:"어려움"}[t.level]||""):"딜러")+'</td><td class="big">'+(+t.rank||0)+'</td><td class="num">'+(+t.chips||0)+'</td></tr>';}).join("")+'</tbody></table>');
  }).then(null,fail);
  else N.sb().then(function(c){
    return Promise.all([c.from("achievements").select("id,name,descr,hidden,points,sort").eq("game",GK).order("sort"),
      acct?c.from("user_achievements").select("ach_id").eq("user_id",acct.uid):Promise.resolve({data:[]})]);
  }).then(function(r){
    if(r[0].error) return fail();
    var a=r[0].data||[],got={};(r[1].data||[]).forEach(function(x){got[x.ach_id]=1;});
    put('<p class="dim" style="padding:8px 10px 0">업적 '+a.filter(function(x){return got[x.id];}).length+' / '+a.length+(acct?"":" · 로그인하면 업적을 받을 수 있어요")+'</p><table class="sheet"><tbody>'+a.map(function(x){
      var hide=x.hidden&&!got[x.id];
      return '<tr'+(got[x.id]?' class="me"':'')+'><td>'+(got[x.id]?"✔":"")+'</td><td class="nm" style="max-width:none;white-space:normal">'+esc(hide?"숨은 업적":x.name)+'<br><small class="dim" style="font-weight:400">'+esc(hide?"해내면 알 수 있어요":x.descr)+'</small></td><td class="num">'+x.points+'P</td></tr>';}).join("")+'</tbody></table>');
  }).then(null,fail);
}

/* ───── 꾸미기 (카드 뒷면·앞면). 지금 원카드 상점과 같은 물건·같은 장착 자리 ───── */
var roomLookKey=null,lookFor=null,SHOP={tab:"cback",items:[],owned:{},eq:{cback:null,cface:null},bal:null,busy:false,arm:null,sel:{}};
function rowsToLooks(rows){(rows||[]).forEach(function(r){var ob=function(x){return x&&typeof x==="object"?x:null;};LK[r.user_id]={back:ob(r.cback),face:ob(r.cface),nick:ob(r.nick),title:ob(r.title)};});}
/* 칭호·닉네임 효과: 라운지와 같은 모양(nk.css). 값은 서버 물건 data 그대로 */
var HEXC=/^#[0-9a-f]{6}$/i,TIERS={plain:1,silver:1,gold:1,legend:1,god:1};
function nickOf(name,lk){var n=lk&&lk.nick;if(!n)return esc(name);if(typeof n.fx==="string"&&/^[a-z0-9]{2,16}$/.test(n.fx))return '<span class="nk nk-'+n.fx+'">'+esc(name)+'</span>';return HEXC.test(n.c||"")?'<span class="nk" style="color:'+n.c+'">'+esc(name)+'</span>':esc(name);}
function titleOf(lk){var t=lk&&lk.title;if(!t||typeof t.t!=="string")return "";var tx=esc(t.t.slice(0,16));return '<span class="ttl t-'+(TIERS[t.tier]?t.tier:"plain")+(typeof t.st==="string"&&/^[a-z0-9]{2,16}$/.test(t.st)?" ts-"+t.st:"")+'" data-t="'+tx+'">'+tx+'</span>';}
function nameHTML(id,name,withTitle){var l=lookOfId(id);return nickOf(name==null?nm(id):name,l)+(withTitle?titleOf(l):"");}
function fetchLooks(){
  if(NODB||!G) return;
  var ids=[];G.players.forEach(function(p){if(p.u&&ids.indexOf(p.u)<0)ids.push(p.u);});
  if(acct&&ids.indexOf(acct.uid)<0)ids.push(acct.uid);
  if(!ids.length) return;
  rpc("oc_looks_of",{ids:ids}).then(function(rows){rowsToLooks(rows);if(G){if(G.phase==="lobby")paintRoom();else paint();}},function(){});
}
function myLookLoad(){
  if(NODB||!acct) return Promise.resolve();
  return rpc("oc_looks_of",{ids:[acct.uid]}).then(function(rows){rowsToLooks(rows);},function(){});
}
function itemsOf(k){return SHOP.items.filter(function(i){return i.kind===k;});}
function shopLoad(){
  if(NODB) return Promise.resolve();
  return N.sb().then(function(c){
    var jobs=[c.from("items").select("id,kind,name,price,data").in("kind",["cback","cface"]).order("sort")];
    if(acct) jobs.push(rpc("claim_level_rewards",{}).then(null,function(){}).then(function(){return Promise.all([c.from("owned").select("item_id").eq("user_id",acct.uid),rpc("my_points",{}).then(null,function(){return null;}),
      c.from("profiles").select("eq_cback,eq_cface").eq("id",acct.uid).single()]);}));
    return Promise.all(jobs);
  }).then(function(r){
    SHOP.items=(r[0]&&r[0].data)||[];
    if(r[1]){SHOP.owned={};((r[1][0]&&r[1][0].data)||[]).forEach(function(o){SHOP.owned[o.item_id]=true;});
      var p=r[1][1];SHOP.bal=p&&typeof p.balance==="number"?p.balance:null;
      var e=r[1][2]&&r[1][2].data;if(e){SHOP.eq.cback=e.eq_cback||null;SHOP.eq.cface=e.eq_cface||null;}}
  },function(){});
}
function itemById(id){for(var i=0;i<SHOP.items.length;i++)if(SHOP.items[i].id===id)return SHOP.items[i];return null;}
function shopState(id){
  var eq=SHOP.eq[SHOP.tab]===id;
  if(!id) return {st:eq?"eq":"own",txt:"기본",def:true};
  var it=itemById(id);if(!it) return {st:"none",txt:""};
  if(SHOP.owned[it.id]) return {st:eq?"eq":"own",txt:eq?"장착 중":"가진 것",it:it};
  var d=it.data||{};
  if(+d.rg) return {st:"rew",txt:"요트 로그라이크 "+d.rg+"스테이지",it:it};
  if(+d.lv) return {st:"rew",txt:"레벨 "+d.lv+" 보상",it:it};
  if(d.rd) return {st:"rew",txt:"원정대 보상",it:it};
  if(!(it.price>0)) return {st:"rew",txt:"특별 보상",it:it};
  return {st:"buy",txt:it.price+"P",it:it};
}
var thumbs={};
function thumbOf(k,it){var key=k+":"+(it?it.id:"-");if(!thumbs[key])thumbs[key]=window.OCARD.thumb(k,it?it.data:null);return thumbs[key];}
function lookPaint(){
  Array.prototype.forEach.call($("lkTabs").children,function(b){b.classList.toggle("on",b.dataset.t===SHOP.tab);});
  var t=SHOP.tab,sel_=SHOP.sel[t]||"",b=$("lkAct"),s=shopState(sel_);
  var list=[null].concat(itemsOf(t));
  $("lkList").innerHTML=list.map(function(it){
    var id=it?it.id:"",q=shopState(id);
    return '<button data-k="'+esc(id)+'" class="'+(sel_===id?"on ":"")+"s-"+q.st+'"><img alt="" src="'+thumbOf(t,it)+'"><span>'+esc(it?it.name:"기본")+'</span><small>'+(q.st==="eq"?"장착 중":q.txt)+'</small></button>';
  }).join("")+(SHOP.items.length||NODB?"":'<p class="dim" style="padding:8px">물건을 불러오는 중…</p>');
  $("lkBal").textContent=NODB?"시험 주소 · 입혀 보기만":!acct?"로그인하면 사고 장착할 수 있어요":SHOP.bal==null?"":"내 포인트 "+SHOP.bal.toLocaleString()+"P";
  var can=acct&&!NODB&&!SHOP.busy;b.hidden=false;
  if(s.st==="eq"){b.textContent="장착 중";b.disabled=true;}
  else if(s.st==="own"){b.textContent="장착";b.disabled=!can;}
  else if(s.st==="buy"){var short=SHOP.bal!=null&&SHOP.bal<s.it.price;b.textContent=short?"포인트 부족 ("+s.it.price+"P)":SHOP.arm===s.it.id?"한 번 더 누르면 삽니다":"사기 "+s.it.price+"P";b.disabled=!can||short;}
  else{b.textContent=s.txt||"준비 중";b.disabled=true;}
}
function lookPreview(){
  var bi=itemById(SHOP.sel.cback||""),fi=itemById(SHOP.sel.cface||"");
  demo(bi?bi.data:null,fi?fi.data:null,true);
}
function lookAct(){
  var id=SHOP.sel[SHOP.tab]||"",s=shopState(id);if(!acct||SHOP.busy)return;
  if(s.st==="buy"){
    if(SHOP.arm!==s.it.id){SHOP.arm=s.it.id;lookPaint();return;}
    SHOP.busy=true;SHOP.arm=null;lookPaint();
    rpc("buy_item",{item:s.it.id}).then(function(p){SHOP.owned[s.it.id]=true;SND.sfx("good");if(p&&typeof p.balance==="number")SHOP.bal=p.balance;say("'"+s.it.name+"'을(를) 샀어요! 장착을 눌러 써 보세요.");},
      function(e){say(/enough/.test(e&&e.message||"")?"포인트가 모자라요.":"사지 못했습니다. 잠시 후 다시 해 주세요.");})
      .then(function(){SHOP.busy=false;lookPaint();});
  }else if(s.st==="own"){
    SHOP.busy=true;lookPaint();var tab=SHOP.tab;
    rpc("equip_item",{slot:tab,item:id||null}).then(function(){SHOP.eq[tab]=id||null;var l=LK[acct.uid]=LK[acct.uid]||{};l[tab==="cback"?"back":"face"]=s.it?s.it.data:null;SND.sfx("click");},function(){say("바꾸지 못했어요. 잠시 후 다시 해 주세요.");})
      .then(function(){SHOP.busy=false;lookPaint();});
  }
}
function lookOpen(){
  if(locked()||!TV.ready())return;
  SHOP.sel={cback:SHOP.eq.cback||"",cface:SHOP.eq.cface||""};SHOP.arm=null;
  show("look");lookPaint();fitPad();lookPreview();
  shopLoad().then(function(){SHOP.sel={cback:SHOP.eq.cback||"",cface:SHOP.eq.cface||""};if(!$("look").hidden){lookPaint();lookPreview();}});
}
function lookClose(){show("home");homeDemo();fitPad();}
function homeDemo(){var l=acct&&LK[acct.uid]||{};demo(l.back||null,l.face||null,false);}
/* 첫 화면 뒤 배경과 상점의 입혀 보기: 탁자 위에 카드를 펼쳐 둠 */
function demo(back,face,big){if(TV.ready())TV.set(cfg.demo(back,face,big,TV.G),true);}

/* ───── 혼자 하기 이어서 (새로고침해도) ───── */
function saveSolo(){if(!G||!G.solo||!E)return;if(E.over){store(SK+"-solo","");return;}try{store(SK+"-solo",JSON.stringify({at:Date.now(),G:G,E:E}));}catch(e){}}
function restoreSolo(){
  var d=readJ(SK+"-solo");
  if(!d||!d.E||!d.G||Date.now()-d.at>6*3600e3||d.E.order.indexOf(me)<0){store(SK+"-solo","");return false;}
  stopWatch();room=makeRoom();E=d.E;E.botAt={};if(E.stepAt)E.stepAt=Date.now()+800;E.dl=Date.now()+3000;d.G.host=me;room.solo_(d.G);window.G3CHAT.setRoom(null);say("하던 판을 이어서 해요.");return true;
}

/* ───── 소리·버튼 ───── */
TV.onEvent=function(n){SND.sfx({deal:"cdeal",flip:"cflip",chip:"chip"}[n]);};
function sndLabel(){var t=SND.label();$("bSnd").textContent=t;$("bSnd0").textContent=t;}
function sndNext(){SND.setMode(SND.mode()+1);sndLabel();SND.sfx("click");}
function on(id,ev,f){$(id).addEventListener(ev,f);}
on("bSolo","click",function(){
  var lv=+store(SK+"-lv")||2,b0=store(SK+"-bots"),ns=MINP===1?[0,1,2,3]:[1,2,3],bots=b0?+b0:2;if(ns.indexOf(bots)<0)bots=2;
  $("mTitle").textContent="혼자 하기";
  $("mBody").innerHTML='<p class="dim">'+cfg.soloText+'</p><h2>봇 수</h2><div class="seg" id="sBots">'+ns.map(function(n){return '<button data-v="'+n+'"'+(n===bots?' class="on"':'')+'>'+(n||"딜러만")+'</button>';}).join("")+'</div><h2>봇 수준</h2><div class="seg" id="sLv">'+[1,2,3].map(function(l){return '<button data-v="'+l+'"'+(l===lv?' class="on"':'')+'>'+LVN[l]+'</button>';}).join("")+'</div>';
  $("mBtns").innerHTML='<button class="btn pri" id="mSolo">시작</button><button class="btn ghost" id="mClose">닫기</button>';$("modal").hidden=false;
});
on("bMake","click",startRoom);
on("bJoin","click",function(){joinRoom($("code").value);});
on("code","keydown",function(e){if(e.key==="Enter")joinRoom($("code").value);});
on("rooms","click",function(e){var b=e.target.closest("[data-code]");if(b){if(b.dataset.w==="1")N.wantWatch=1;joinRoom(b.dataset.code);}});
on("bLeave","click",leave);
var quitAt=0;
on("bQuit","click",function(){if(G&&G.phase==="play"&&!G.solo&&inGame()&&!G.s.out[me]&&Date.now()-quitAt>4000){quitAt=Date.now();say("한 번 더 누르면 나갑니다. 나가면 칩을 잃고 탈락해요.",3800);return;}quitAt=0;leave();});
on("bStart","click",function(){if(room)room.act({t:"start"});});
on("bBot","click",function(){room.act({t:"bot+",lv:2});});
on("rPlayers","click",function(e){var r=e.target.closest("[data-rep]");if(r){repOpen(r.dataset.rep);return;}var b=e.target.closest("[data-del]");if(b)room.act({t:"bot-",id:b.dataset.del});});
on("tags","click",function(e){var r=e.target.closest("[data-rep]");if(r)repOpen(r.dataset.rep);});
on("rPlayers","change",function(e){var s=e.target.closest("[data-bot]");if(s)room.act({t:"botlv",id:s.dataset.bot,lv:+s.value});});
on("oPub","change",function(e){room.act({t:"pub",v:e.target.checked});});
on("bCopy","click",function(){var u=location.origin+location.pathname+location.search+"#"+G.code;if(navigator.clipboard)navigator.clipboard.writeText(u).then(function(){say("초대 링크를 복사했습니다.");},function(){say(u);});else say(u);});
on("bRec","click",recOpen);on("bLook","click",lookOpen);on("lkBack","click",lookClose);on("lkAct","click",lookAct);on("bSnd","click",sndNext);on("bSnd0","click",sndNext);
on("lkTabs","click",function(e){var b=e.target.closest("button");if(b){SHOP.tab=b.dataset.t;SHOP.arm=null;lookPaint();}});
on("lkList","click",function(e){var b=e.target.closest("button");if(!b)return;SHOP.sel[SHOP.tab]=b.dataset.k;SHOP.arm=null;lookPaint();lookPreview();SND.sfx("click");});
on("mBody","click",function(e){
  var rq=e.target.closest("[data-rep]");if(rq){repOpen(rq.dataset.rep);return;}
  var b=e.target.closest("[data-tab],[data-per],#sLv [data-v],#sBots [data-v]");if(!b)return;
  if(b.closest("#sLv")||b.closest("#sBots")){Array.prototype.forEach.call(b.parentNode.children,function(x){x.classList.toggle("on",x===b);});return;}
  if(b.dataset.tab)recTab=b.dataset.tab;else recPer=b.dataset.per;recOpen();
});
function segV(id,d){var o=$(id).querySelector(".on");return o?+o.dataset.v:d;}
on("mBtns","click",function(e){
  var id=e.target.id;
  if(id==="mClose") $("modal").hidden=true;
  else if(id==="mAgain"){if(G.solo){var s=room;$("modal").hidden=true;s.act({t:"again"});s.act({t:"start"});}else room.act({t:"again"});}
  else if(id==="mLeave") leave();
  else if(id==="mSolo"){var lv=segV("sLv",2),n=segV("sBots",2);store(SK+"-lv",String(lv));store(SK+"-bots",String(n));$("modal").hidden=true;startSolo(n,lv);}
});
on("nick","change",function(){store("g3-name",myName());});
setInterval(function(){
  if(!G||G.phase==="lobby"||!G.s) return;
  if(sent&&Date.now()-sent.at>4000){sent=null;paint();}
  var el=$("fTimer"),lim=G.s.lim;
  if(G.phase!=="play"||G.solo||!lim){el.style.visibility="hidden";return;}
  var left=Math.max(0,Math.min(1,1-(Date.now()-tkAt)/lim));el.style.visibility="visible";el.firstChild.style.transform="scaleX("+left+")";el.classList.toggle("low",left<.25);
},200);

/* 관전 띠(공통)가 위쪽 단추를 덮지 않게, 관전 중에는 위쪽 줄을 그만큼 내림 */
setInterval(function(){var w=$("g3watch"),on=!!(w&&!w.hidden&&!$("play").hidden);if(document.body.classList.contains("wbar")!==on){document.body.classList.toggle("wbar",on);$("tags")._h="";fitPad();if(G&&G.phase!=="lobby")paint();}},400);

/* ───── 시작 ───── */
$("nick").value=clean(Q.get("name")||store("g3-name")||store("yd-nick")||("손님"+Math.floor(100+Math.random()*900)));
function fitPad(){
  var t=20,b=20;
  if(!$("play").hidden){t=$("hud").getBoundingClientRect().height;b=$("foot").getBoundingClientRect().height;document.documentElement.style.setProperty("--footH",Math.round(b)+"px");}
  else if(!$("look").hidden){t=56;b=$("look").querySelector(".lkSheet").offsetHeight;}
  TV.setPad(Math.round(t),Math.round(b));
}
var layT=0;
TV.onLayout=function(){clearTimeout(layT);layT=setTimeout(function(){fitPad();$("tags")._h="";if(G&&G.phase!=="lobby")paint();else if(!$("look").hidden)lookPreview();else homeDemo();},30);};
window.G3CHAT.init({cid:me,name:myName,say:say});
if(window.G3ACCT) try{window.G3ACCT.init({game:GK,mount:$("acctBar"),nick:myName,say:say});}catch(e){}
N.account().then(function(a){if(!a)return;acct=a;if(room&&G&&G.phase==="lobby")room.act({t:"hello",name:clean(a.name),u:a.uid});$("nick").value=clean(a.name);$("nick").disabled=true;$("nick").title="로그인한 계정의 별명입니다";
  myLookLoad().then(function(){if(!G&&$("look").hidden)homeDemo();});shopLoad();});
SEAL.ready.then(function(){if(G)onState();});
SND.play(GK);sndLabel();
if(cfg.init) cfg.init({act:act,$:$,on:on,say:say,sfx:SND.sfx,paint:function(){if(G&&G.phase!=="lobby")paint();},ctx:function(){return G&&G.s&&G.phase!=="lobby"?ctx():null;}});
TV.init($("cv"),cfg.table).then(function(){fitPad();homeDemo();paint();if(Q.has("look")&&!location.hash&&!G)setTimeout(function(){if(!G)lookOpen();},50);},
  function(){say("3D 도구를 받지 못했습니다. 인터넷을 확인하고 새로고침해 주세요.",6000);});
if(Q.has("debug")) window.__tg={state:function(){return G;},eng:function(){return E;},hand:function(){return myHand;},me:me,act:act,room:function(){return room;},
  stage:function(f){f(E,G);sync(G);G.v++;onState();},freeze:function(){room.o.tick=function(){return false;};}};
var h0=location.hash.replace("#","");
function boot(){if(h0.length===5&&(!NODB||N.MODE==="bc"))joinRoom(h0);else if(!restoreSolo())startWatch();}
if(window.G3PVLOCK){window.addEventListener("g3pvopen",boot);if(h0.length!==5)setTimeout(function(){if(!window.G3PVLOCK&&!room)boot();},0);startWatch();}
else boot();
};
})();
