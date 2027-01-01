/* 견습 냥법사의 할로윈 밤: 방(대기실·결과)과 실시간 판 연결. 규칙·봇은 engine.js(SV), 3D 는 view.js(MV)
   ── 실시간 방식 ──
   판의 시작과 끝은 방(G)으로 주고받고(방장이 정함), 판 안의 일(적·마법·사탕)은 방장 기기만 계산합니다.
   방장은 1초에 9번쯤 판 모습을 방 채널로 보내고(t:"rt",k:"s"), 다른 사람은 받은 모습 사이를 부드럽게 이어 그립니다.
   내 견습생의 걸음은 내 기기가 바로 움직이고(손맛), 자리를 1초에 15번 방장에게 보냅니다(k:"p").
   레벨 업 카드는 각자 고르고(k:"pk"), 혼자 하기에서는 고르는 동안 판이 멈춥니다. 같이 하기에서는 멈추지 않아요. */
(function(){
"use strict";
var K=window.SV,N=window.G3NET,Q=N.Q,me=N.cid(),V=window.MV,MS=window.MSTORY,MM=window.MM;
var GAME="mage",GNAME="견습 냥법사의 할로윈 밤",MAXP=4,BOTN=["봇 호두","봇 솔방울","봇 도토리"];
var LVN={1:"쉬움",2:"보통",3:"어려움"},MINN={5:"5분",10:"10분"},CATS=K.CATS,MAPS=K.MAPS,ROLE=K.ROLE;
var NODB=Q.has("nodb"),SNAP_MS=110,POS_MS=66,STEP=1/30;
var acct=null,room=null,G=null,watch=null,overFor=null,msgT=0,toastT=0,SND=window.G3SND;
var $=function(id){return document.getElementById(id);};
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function uidOf(id){var u=null;if(G&&G.players)G.players.forEach(function(p){if(p.id===id)u=p.u||null;});if(id===me&&acct)u=acct.uid;return u;}
function dnm(name,id,t){var D=window.G3DECO;return D?(t?D.nameHTML(name,uidOf(id)):D.nickHTML(name,uidOf(id))):esc(name);}
function clean(s){return String(s||"").replace(/[<>\u0000-\u001f]/g,"").trim().slice(0,10)||"손님";}
function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null;}}
function myName(){return clean($("nick").value);}
function say(t){var m=$("msg");m.textContent=t;m.hidden=false;clearTimeout(msgT);msgT=setTimeout(function(){m.hidden=true;},2600);}
function hk(v){v=+v;return v>=0&&v<CATS.length?v:0;}
function myHero(){var v=hk(store("mage-hero")||0);return MM.catOpen(v)?v:0;}
function mp(v){v=+v;return v>=0&&v<MAPS.length?v:0;}
function myMap(){var v=mp(store("mage-map")||0);return MM.mapOpen(v)?v:0;}
function catNm(i){var c=CATS[hk(i)];return ROLE[c.role].ic+" "+c.n;}
function fmt(s){s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+":"+("0"+s%60).slice(-2);}

/* ───── 방장 쪽 규칙 ───── */
var absent={};
function reduce(G,from,a){
  var host=from===G.host,i;
  switch(a.t){
    case "hello":
      for(i=0;i<G.players.length;i++) if(G.players[i].id===from){ if(G.phase==="lobby"){G.players[i].name=clean(a.name);G.players[i].u=uidOk(a.u);} return true; }
      if(G.phase!=="lobby"||G.players.length>=MAXP) return false;
      G.players.push({id:from,name:clean(a.name),bot:0,u:uidOk(a.u),hk:0}); return true;
    case "leave":
      if(G.phase!=="lobby") return false;
      G.players=G.players.filter(function(p){return p.id!==from;}); return true;
    case "hero":                                   /* 내 견습생(방장은 봇 것도) */
      if(G.phase!=="lobby") return false;
      for(i=0;i<G.players.length;i++){var p=G.players[i];if((a.id?host&&p.bot&&p.id===a.id:p.id===from))p.hk=hk(a.hk);}
      return true;
    case "opts":
      if(!host||G.phase!=="lobby") return false;
      if(MINN[a.min]) G.opts.min=+a.min;
      if(LVN[a.lv]) G.opts.lv=+a.lv;
      if(a.map!=null&&MAPS[a.map]) G.opts.map=+a.map;
      if(typeof a.ff==="boolean") G.opts.ff=a.ff;
      if(typeof a.pub==="boolean") G.pub=a.pub;
      return true;
    case "bot+":
      if(!host||G.phase!=="lobby"||G.players.length>=MAXP) return false;
      G.bn=(G.bn||0)+1; G.players.push({id:"bot"+G.bn,name:BOTN[(G.bn-1)%BOTN.length],bot:1,hk:(G.bn*3)%CATS.length}); return true;
    case "bot-":
      if(!host||G.phase!=="lobby") return false;
      G.players=G.players.filter(function(p){return !(p.bot&&p.id===a.id);}); return true;
    case "start":
      if(!host||G.phase!=="lobby"||!G.players.length) return false;
      G.gid=String(Math.floor(Date.now()/100));
      G.g={P:G.players.map(function(p){return {id:p.id,name:p.name,bot:p.bot,hero:hk(p.hk)};}),min:G.opts.min,lv:G.opts.lv,map:mp(G.opts.map),ff:!!G.opts.ff&&!G.solo};
      G.res=null;G.phase="play";absent={};return true;
    case "end":                                    /* 방장 기기의 계산이 끝을 알림 */
      if(!host||G.phase!=="play"||a.gid!==G.gid||!a.res) return false;
      G.res=a.res;G.phase="over";return true;
    case "again":
      if(!host||G.phase!=="over") return false;
      G.phase="lobby";G.g=null;G.res=null;return true;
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
  }
  return ch;
}
function uidOk(u){return typeof u==="string"&&/^[0-9a-f-]{36}$/.test(u)?u:null;}
function newRoomState(){return {v:1,host:me,code:"",pub:true,phase:"lobby",opts:{min:10,lv:2,map:myMap(),ff:false},players:[{id:me,name:myName(),bot:0,u:acct?acct.uid:null,hk:myHero()}],g:null,bn:0};}

/* ───── 들어가기·나가기 ───── */
function makeRoom(){
  store("g3-name",myName());
  var r=new N.Room({game:GAME,cid:me,name:myName(),uid:function(){return acct?acct.uid:null;},reduce:reduce,tick:tick,
    onState:function(g){G=g;paint();},
    onChat:function(p){window.G3CHAT.onRoomMsg(p);},
    onError:function(m){say(m);leave();}});
  var base=r._msg;r._msg=function(p){if(p&&p.t==="rt"){if(!this.closed)rtMsg(p);return;}base.call(this,p);};
  return r;
}
function stopWatch(){if(watch){watch.close();watch=null;}}
function locked(){if(window.G3PVLOCK){say("미리보기는 관리자 계정으로 로그인해야 열립니다.");return true;}return false;}
var solo={hk:0,min:10,lv:2,map:0};
function startSolo(){
  if(locked()) return;
  stopWatch();room=makeRoom();var s=newRoomState();s.pub=false;s.solo=true;s.opts={min:solo.min,lv:solo.lv,map:solo.map,ff:false};s.players[0].hk=solo.hk;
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
  window.G3CHAT.setRoom(null);
  G=null;overFor=null;$("modal").hidden=true;rtStop();demoOn();
  if(location.hash) history.replaceState(null,"",location.pathname+location.search);
  paint();startWatch();
}
function startWatch(){
  if(NODB||watch) return;
  watch=N.watchRooms(GAME,me,function(list){
    var el=$("rooms");
    if(!list.length){el.innerHTML='<p class="dim">지금 열려 있는 방이 없습니다.</p>';return;}
    el.innerHTML=list.slice(0,12).map(function(r){var x='<button class="btn sm" data-code="'+esc(r.code)+'"><span>'+esc(r.name)+'의 방 · '+esc((MAPS[r.map]||MAPS[0]).n)+' · '+(MINN[r.min]||"10분")+' · '+(LVN[r.lv]||"보통")+(r.ff?' · <b class="ffTag">팀킬</b>':"")+'</span><span>'+(+r.n||0)+'/'+MAXP+' '+(r.st?"관전":"들어가기")+'</span></button>';return r.st?x:'<div class="rrow">'+x+'<button class="btn sm ghost rw" data-code="'+esc(r.code)+'" data-w="1">관전</button></div>';}).join("");
  });
}

/* ───── 그리기 ───── */
function show(id){["home","room","play","look"].forEach(function(k){$(k).hidden=k!==id;});document.body.classList.toggle("playing",id==="play");document.body.classList.toggle("looking",id==="look");}
function myPi(){if(!G||!G.g)return -1;for(var i=0;i<G.g.P.length;i++)if(G.g.P[i].id===me)return i;return -1;}
function paint(){
  if(!G){if($("look").hidden)show("home");return;}
  if(room&&room.isHost()&&!G.solo) room.advertise(G.pub&&G.phase!=="over"?{code:G.code,name:(G.players[0]||{}).name||"",n:G.players.length,min:G.opts.min,lv:G.opts.lv,map:G.opts.map||0,ff:G.opts.ff?1:0,st:G.phase==="lobby"?0:1}:null);
  if(G.phase==="lobby"){show("room");paintRoom();$("modal").hidden=true;overFor=null;rtStop();demoOn();return;}
  show("play");paintPlay();
}
function heroBtns(sel,attr){return MM.catCards(sel,attr);}
function paintRoom(){
  var host=G.host===me,n=G.players.length,mine=null;
  G.players.forEach(function(p){if(p.id===me)mine=p;});
  $("rCode").textContent=G.solo?"혼자":G.code;
  $("bCopy").hidden=!!G.solo;
  $("rPlayers").innerHTML=G.players.map(function(p,i){
    var r='<div class="p"><span class="dot" style="background:'+V.COLS[i]+'"></span><span class="nm">'+(window.G3DECO?window.G3DECO.nameHTML(p.name,p.u):esc(p.name))+'</span>';
    if(p.bot&&host) r+='<select data-bot="'+esc(p.id)+'">'+CATS.map(function(h,j){return '<option value="'+j+'"'+(hk(p.hk)===j?" selected":"")+'>'+esc(catNm(j))+'</option>';}).join("")+'</select><button class="x" data-del="'+esc(p.id)+'" aria-label="봇 빼기">×</button>';
    else r+='<small>'+esc(catNm(p.hk))+(p.bot?" · 봇":"")+(p.id===G.host?" · 방장":"")+(p.id===me?" (나)":"")+'</small>';
    return r+'</div>';
  }).join("");
  $("oHero").innerHTML=mine?heroBtns(hk(mine.hk),"hk"):"";$("oHero").previousElementSibling.hidden=$("oHero").hidden=!mine;
  $("rHost").hidden=!host;
  $("bBot").disabled=n>=MAXP;
  Array.prototype.forEach.call($("oMin").children,function(b){b.classList.toggle("on",+b.dataset.v===G.opts.min);});
  Array.prototype.forEach.call($("oLv").children,function(b){b.classList.toggle("on",+b.dataset.v===G.opts.lv);});
  $("oMap").innerHTML=MM.mapCards(G.opts.map||0,"map");
  Array.prototype.forEach.call($("oFF").children,function(b){b.classList.toggle("on",+b.dataset.v===(G.opts.ff?1:0));});
  $("oFFL").hidden=$("oFF").hidden=!!G.solo;
  $("oPubL").hidden=!!G.solo;$("oPub").checked=!!G.pub;
  var M0=MAPS[G.opts.map||0];
  $("oDesc").textContent="맵: "+M0.n+" · "+MS.MAP1[G.opts.map||0]+" "+MINN[G.opts.min]+" 동안 버티면 이겨요("+LVN[G.opts.lv]+"). 사탕은 다 같이 모아 함께 레벨이 오르고, 카드는 각자 골라요. 쓰러진 친구 곁에 3초 서 있으면 다시 일으켜요(치유 고양이는 두 배 빨리)."+(G.opts.ff?" 팀킬 켜짐: 내 마법이 친구에게도 맞아요(피해 25%).":"");
  $("rInfo").textContent=host?(n<2?"혼자서도 시작할 수 있어요. 친구를 부르거나 봇 견습생을 넣어도 돼요.":""):"방장이 시작하기를 기다리는 중입니다.";
  $("bStart").hidden=!host;$("bStart").disabled=!n;
}
function toast(t,cls,ms){var el=$("toast");el.textContent=t;el.className="on "+(cls||"");clearTimeout(toastT);toastT=setTimeout(function(){el.className="";},ms||1500);}
function paintPlay(){
  rtStart();
  if(G.phase==="over"&&overFor!==G.gid){overFor=G.gid;$("cards").hidden=true;SND.sfx("over");
    var gid=G.gid;talkQ=[];if(MS.open()){var c0=MS.end;c0();talkQ=[];}talk(G.res&&G.res.win?"win":"lose",function(){var tryOpen=function(){if(!(G&&G.phase==="over"&&overFor===gid))return;if(MS.open()){setTimeout(tryOpen,300);return;}openSheet(true);};setTimeout(tryOpen,400);});
    saveRun();}
}
function spName(k){var S=K.SP[k];return S?S.n:k;}
function spTag(k,lv){var S=K.SP[k];if(!S)return esc(k);var T=K.TIER[S.tier];return '<span class="spn" style="--tc:'+T.c+'" title="'+esc(T.n)+'">'+MM.elTag(S.el)+' '+esc(S.n)+(lv?' '+lv:'')+'</span>';}
function sheetHTML(){
  var r=G.res,mine=myPi();
  var my=r.rows.filter(function(x){return x.s===mine;})[0]||r.rows[0],c=CATS[my?my.hk:0]||CATS[0];
  var ban='<div class="rsB'+(r.win?" win":" lose")+'"><span class="rsPic">'+(window.MSTORY?MSTORY.face(c.look,r.win?"h":"c",88):"")+'</span><div class="rsT"><b>'+(r.win?"🌅 새벽까지 버텼어요!":"🌙 모두 쓰러졌어요")+'</b><small>'+esc(MAPS[r.map||0].n)+(r.boss?" · "+esc(K.FOE[MAPS[r.map||0].boss].n)+" 혼내 줌":"")+'</small>'+
    '<span class="rsC"><span>⏳ '+fmt(r.t)+'</span><span>Lv '+r.tlv+'</span><span>🎃 '+r.kills+'</span>'+(my?'<span>⭐ '+my.sc+'점</span>':'')+'</span></div></div>';
  return ban+
    '<div class="sheetwrap"><table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>점수</th><th>🎃</th><th>마법</th></tr></thead><tbody>'+r.rows.map(function(x){
    return '<tr'+(x.s===mine?' class="me"':'')+'><td class="num">'+x.rank+'</td><td class="nm"><span style="color:'+V.COLS[x.s]+'">●</span> '+dnm(x.name,x.id,1)+' <span class="dim">'+esc(catNm(x.hk))+'</span></td><td class="big">'+x.sc+'</td><td class="num">'+x.kills+'</td><td class="hk">'+(x.W||[]).map(function(w){return spTag(w[0],w[1]);}).join(" ")+((x.mk||[]).length?'<br><small class="dim">조합 '+x.mk.length+'번</small>':"")+'</td></tr>';
  }).join("")+'</tbody></table></div><div id="gain" class="gain">'+(gainHTML||"")+'</div>';
}
var gainHTML="",savedFor=null;
function saveRun(){
  var mine=myPi();if(mine<0||!G.res||savedFor===G.gid)return;savedFor=G.gid;gainHTML="";
  var row=G.res.rows.filter(function(x){return x.s===mine;})[0];if(!row)return;
  srvRun(row);
  MM.runEnd({score:row.sc,map:G.res.map||0,win:G.res.win,made:row.mk||[],t:G.res.t}).then(function(o){
    var t=[];
    if(!o.saved)t.push("손님은 기록이 남지 않아요. 로그인하면 별가루가 쌓여 고양이와 맵이 열려요.");
    else{t.push("별가루 +"+o.gain);if(o.rankUp)t.push("견습 등급 "+o.rankUp+" 달성!");if(o.cats.length)t.push("새 고양이: "+o.cats.join(", "));if(o.maps.length)t.push("새 맵: "+o.maps.join(", "));}
    if(o.newDex.length)t.push("도감에 새 조합 "+o.newDex.length+"개");
    gainHTML='<p>'+t.map(esc).join(" · ")+'</p>';var g=$("gain");if(g)g.innerHTML=gainHTML;
  });
}
function openSheet(){
  if(!G||!G.res) return;
  var r=G.res,best=r.rows.filter(function(x){return x.rank===1;}).map(function(x){return x.name;});
  $("mTitle").textContent=(r.win?"새벽이 왔어요":"결과")+" · 1등 "+best.join(", ");
  $("mBody").innerHTML=sheetHTML();
  var b=G.host===me?'<button class="btn pri" id="mAgain">한 판 더</button>':'<p class="dim" style="flex:1 1 100%">방장이 다시 시작하기를 기다리는 중입니다.</p>';
  b+='<button class="btn ghost" id="mLeave">나가기</button><button class="btn ghost" id="mClose">판 보기</button>';
  $("mBtns").innerHTML=b;$("modal").hidden=false;
}

/* ───── 대사 창(이야기) ───── */
var talkQ=[];
function talk(beat,done){
  var mine=myPi();
  if(!L||mine<0||!G||!G.g||Q.has("nostory")){if(done)done();return;}
  if(MS.open()){talkQ.push([beat,done]);return;}
  var c=CATS[G.g.P[mine].hero]||CATS[0];
  if(G.solo)L.talk=true;
  var ok=MS.play({lines:beat&&beat.lines,map:G.g.map||0,beat:beat,hk:G.g.P[mine].hero,name:c.n,look:c.look,auto:!G.solo,done:function(){if(L)L.talk=false;if(done)done();var n=talkQ.shift();if(n)setTimeout(function(){talk(n[0],n[1]);},200);}});
  if(!ok&&L)L.talk=false;
}

/* ───── 실시간 판 ───── */
var L=null;     /* 지금 판: {gid, R(방장), snap(받은 모습), ...} */
var inp={x:0,y:0};
function rtStart(){
  if(L&&L.gid===G.gid){return;}
  rtStop();
  var mine=myPi();
  L={gid:G.gid,acc:0,sentAt:0,posAt:0,seq:0,lastSeq:-1,snaps:[],paused:false,ended:false,evq:[],my:{x:0,y:0,fx:0,fy:1},picked:"",gone:{},pend:[],elite:0,talk:false,seen:{},got:{},PL:K.places(G.g.map||0,+G.gid%2147483647|0)};pings=[];
  if(room&&room.isHost()){L.R=K.newRun(G.g.P,{min:G.g.min,lv:G.g.lv,map:G.g.map||0,ff:!!G.g.ff,seed:+G.gid%2147483647});}
  else if(mine>=0){var a=mine/Math.max(1,G.g.P.length)*Math.PI*2;L.my={x:Math.cos(a)*1.2,y:Math.sin(a)*1.2,fx:0,fy:1};}
  demoStop();V.idle=false;V.jump();talkQ=[];gainHTML="";
  if(window.MSND&&G&&G.g){var mp_=myPi();if(mp_>=0)MSND.prep(G.g.P[mp_].hero);}
  if(matchMedia("(pointer:fine)").matches)$("fHint").innerHTML="<b>W A S D</b>·<b>화살표 키</b>로 걸어요(끌어도 돼요). 마법은 저절로 나가요"+(G.solo?" · <b>Esc</b>·<b>P</b> 멈춤":"");
  $("fHint").hidden=mine<0;setTimeout(function(){$("fHint").hidden=true;},7000);
  $("bPause").hidden=!G.solo;$("mini").hidden=false;$("bPing").hidden=G.solo||G.g.P.length<2;$("pingW").hidden=true;$("mapP").hidden=true;
  if(window.MFX)MFX.reset();fetchLooks();
  toast(MAPS[G.g.map||0].n+" · 새벽까지 버텨요!","good",1800);
  if(G.phase==="play")setTimeout(function(){talk("start");},500);
}
function rtStop(){document.body.classList.remove("mgcards");L=null;V.idle=true;$("cards").hidden=true;$("stick").hidden=true;$("labels").innerHTML="";lbN=-1;$("mini").hidden=true;pauseShow(false);MS.end();talkQ=[];}
function rtSend(o){if(room&&!room.solo&&room.ready)room.send(o);}
/* 압축용 번호표 */
var KC=Object.keys(K.FOE),SPK=Object.keys(K.SP),EBK=["web","hex","bone","bomb"];
/* 방장 → 모두: 판 모습 */
function snapOut(R){
  var H=R.H.map(function(h){return [r1(h.x),r1(h.y),r1(h.fx),r1(h.fy),Math.round(h.hp),h.mhp,h.down?1:0,r1(h.rev),h.inv>0?1:0,h.pend,h.offer?h.offer.join(","):"",h.W,h.Ps,h.kills,h.gone?1:0,h.made.length,h.nine,h.slowT>0?1:0,h.spq||0];});
  var E=[],B=[],Z=[],X=[],EB=[],W=[],near=function(x,y){for(var i=0;i<R.H.length;i++){var h=R.H[i];if(Math.abs(h.x-x)<20&&Math.abs(h.y-y)<20)return true;}return false;};
  R.E.forEach(function(e){E.push(e.id,KC.indexOf(e.k),i10(e.x),i10(e.y),(e.hf>0?1:0)+(e.frz>0?2:0)+(e.wind>0?4:0)+(e.shy?8:0)+(e.burnT>0?16:0)+(e.poisT>0?32:0));});
  R.B.forEach(function(b){if(near(b.x,b.y))B.push(SPK.indexOf(b.k),i10(b.x),i10(b.y),i10(b.vx),i10(b.vy),i10(b.size||1));});
  R.Z.forEach(function(z){Z.push(i10(z.x),i10(z.y),i10(z.r),i10(z.life),i10(z.max),SPK.indexOf(z.sp));});
  R.X.forEach(function(g){if(near(g.x,g.y))X.push(i10(g.x),i10(g.y),g.v*8+(g.c|0));});
  R.EB.forEach(function(q){EB.push(EBK.indexOf(q.k),i10(q.x),i10(q.y),i10(q.tx||0),i10(q.ty||0),i10(q.k==="bomb"?q.life/q.max:0));});
  R.W.forEach(function(w){W.push(i10(w.x),i10(w.y),i10(w.r),i10(w.t),i10(w.max),SPK.indexOf(w.sp));});
  var BM=[];(R.BM||[]).forEach(function(b){BM.push(b.s,Math.round(b.a*100),i10(b.len),i10(b.w),i10(b.life),i10(b.max),SPK.indexOf(b.sp),b.cone?1:0);});
  return {t:"rt",g:L.gid,k:"s",q:++L.seq,tm:r1(R.t),xp:R.xp,nd:R.need,lv:R.tlv,ki:R.kills,end:R.end,H:H,E:E,B:B,Z:Z,X:X,EB:EB,W:W,BM:BM,gt:Object.keys(R.got).map(Number),ev:L.evq.splice(0,30)};
}
function r1(v){return Math.round(v*100)/100;}
function i10(v){return Math.round(v*10);}
function snapIn(p){
  var o={at:performance.now(),q:p.q,t:p.tm,xp:p.xp,need:p.nd,tlv:p.lv,kills:p.ki,end:p.end,H:[],E:[],B:[],Z:[],X:[],EB:[],W:[]},i;
  p.H.forEach(function(a,s){o.H.push({x:a[0],y:a[1],fx:a[2],fy:a[3],hp:a[4],mhp:a[5],down:!!a[6],rev:a[7],inv:a[8],pend:a[9],offer:a[10]?a[10].split(","):null,W:a[11]||{},Ps:a[12]||{},kills:a[13],gone:!!a[14],madeN:a[15]||0,nine:a[16]||0,slowT:a[17]?1:0,spq:a[18]||0,cat:G.g.P[s]?G.g.P[s].hero:0});});
  for(i=0;i+4<p.E.length;i+=5)o.E.push({id:p.E[i],k:KC[p.E[i+1]],x:p.E[i+2]/10,y:p.E[i+3]/10,hf:p.E[i+4]&1?.15:0,frz:p.E[i+4]&2?1:0,wind:p.E[i+4]&4?1:0,shy:p.E[i+4]&8?1:0,bn:p.E[i+4]&16?1:0,ps:p.E[i+4]&32?1:0});
  for(i=0;i+5<p.B.length;i+=6){var sk=SPK[p.B[i]]||"fb";o.B.push({k:sk,v:(K.SP[sk]||{}).v||"bolt",x:p.B[i+1]/10,y:p.B[i+2]/10,vx:p.B[i+3]/10,vy:p.B[i+4]/10,size:p.B[i+5]/10});}
  for(i=0;i+5<p.Z.length;i+=6)o.Z.push({x:p.Z[i]/10,y:p.Z[i+1]/10,r:p.Z[i+2]/10,life:p.Z[i+3]/10,max:p.Z[i+4]/10,sp:SPK[p.Z[i+5]]});
  for(i=0;i+2<p.X.length;i+=3)o.X.push({x:p.X[i]/10,y:p.X[i+1]/10,v:p.X[i+2]>>3,c:p.X[i+2]&7});
  var eb=p.EB||[];for(i=0;i+5<eb.length;i+=6)o.EB.push({k:EBK[eb[i]],x:eb[i+1]/10,y:eb[i+2]/10,tx:eb[i+3]/10,ty:eb[i+4]/10,life:eb[i+5]/10,max:1,r:1.4});
  var w=p.W||[];for(i=0;i+5<w.length;i+=6)o.W.push({x:w[i]/10,y:w[i+1]/10,r:w[i+2]/10,t:w[i+3]/10,max:w[i+4]/10,sp:SPK[w[i+5]]});
  o.BM=[];var bm=p.BM||[];for(i=0;i+7<bm.length;i+=8)o.BM.push({s:bm[i],a:bm[i+1]/100,len:bm[i+2]/10,w:bm[i+3]/10,life:bm[i+4]/10,max:bm[i+5]/10,sp:SPK[bm[i+6]],cone:!!bm[i+7]});
  return o;
}
function rtMsg(p){
  if(!L||!G||p.g!==L.gid) return;
  var host=room&&room.isHost();
  if(p.k==="ping"){if(p.f!==me)gotPing(p);return;}
  if(p.k==="s"&&!host){
    if(p.q<=L.lastSeq) return;L.lastSeq=p.q;
    var o=snapIn(p);L.snaps.push(o);if(p.gt){L.got={};p.gt.forEach(function(i){L.got[i]=1;});}if(L.snaps.length>3)L.snaps.shift();
    (p.ev||[]).forEach(fxEv);
    var mine=myPi(),h=o.H[mine];
    if(h&&(h.down||Math.hypot(h.x-L.my.x,h.y-L.my.y)>4)){L.my.x=h.x;L.my.y=h.y;}   /* 쓰러졌거나 많이 어긋나면 맞춤 */
    return;
  }
  if(!host||!L.R) return;
  var s=-1;G.g.P.forEach(function(q,i){if(q.id===p.f)s=i;});if(s<0) return;
  var hh=L.R.H[s];if(!hh) return;
  if(p.k==="p"){if(hh.down) return;var x=+p.x,y=+p.y;if(!isFinite(x+y)) return;
    /* 한 번에 너무 멀리 가면 거름(빠른 걸음의 2배까지) */
    var d=Math.hypot(x-hh.x,y-hh.y);if(d<K.stat(hh,"spd")*1.2+1.5){hh.x=x;hh.y=y;K.solid(L.R.map,hh,K.HERO_R);}hh.fx=+p.fx||hh.fx;hh.fy=+p.fy||hh.fy;hh.mv=!!p.mv;L.gone[s]=performance.now();}
  else if(p.k==="pk"){if(K.pick(L.R,s,String(p.id),p.d==null?null:String(p.d)))SND.sfx("click");}
  else if(p.k==="cb"){K.combine(L.R,s,p.ri|0);}
}
/* 이어지는 소리(광선·블랙홀·숨결): 내 둘레 14칸 안에서 켜진 것만, 가까울수록 크게. 판 화면이 아니면 0.5초 안에 끔 */
var loopT=0,LOOPT={beam:1,vortex:1};
function loopWant(st,mi){var me_=st.H&&st.H[mi],o={};if(!me_)return o;
  var add=function(k,x,y){var d=Math.hypot(x-me_.x,y-me_.y),v=1-d/14;if(v>0&&(!o[k]||o[k]<v))o[k]=v;};
  (st.BM||[]).forEach(function(b){var h_=st.H[b.s]||me_;add(b.sp,b.x!=null?b.x:h_.x,b.y!=null?b.y:h_.y);});
  (st.Z||[]).forEach(function(z){var S_=K.SP[z.sp];if(S_&&S_.t==="vortex")add(z.sp,z.x,z.y);});
  return o;}
setInterval(function(){if(window.MSND&&MSND.loops&&performance.now()-loopT>450)MSND.loops({});},500);
/* 판 안의 일 → 소리·효과·이야기 */
var DIECOL={a:"#ff9b3d",j:"#9be07a",j2:"#9be07a",p:"#ff9b3d",k:"#7a5ad8",b:"#8a6ad8",f:"#c8a070",c:"#d8c08a",d:"#e8e0d0",x:"#e8e0d0",m:"#e8dcc0",s:"#6a5a8a",w:"#b08050",h:"#b07ae8",g:"#e8e4f6",e:"#e8e4f6"};
function pname(s){return G.g.P[s]?G.g.P[s].name:"";}
function fxEv(e){
  var mine=myPi();
  if(window.MFX)MFX.ev(e,mine);
  switch(e.k){
    case "pulse":if(!(window.MFX&&MFX.has&&MFX.has(e.sp)))V.pulse(e.x,e.y,e.r);break;
    case "cast":if(e.s===mine&&window.MSND)MSND.cast(e.sp);break;
    case "swing":if(window.MSND)MSND.mob("c","atk");break;
    case "bomb":if(window.MSND)MSND.mob("p","atk");break;
    case "blink":if(window.MSND)MSND.mob("g","atk");break;
    case "rise":if(window.MSND)MSND.mob("m","call");break;
    case "brew":if(window.MSND)MSND.mob("k","atk");break;
    case "die":V.puff(e.x,e.y,DIECOL[e.t]||"#e8e4f6");if(window.MSND)MSND.mob(e.t,"die");break;
    case "lv":SND.sfx("mlv");break;
    case "round":toast("라운드 "+e.n+" / 5 · 새 마법을 골라요","good",2000);SND.sfx("mlv");break;
    case "hurt":if(e.s===mine)SND.sfx("mhurt");break;
    case "down":SND.sfx("mdown");toast(e.s===mine?"쓰러졌어요… 친구가 곁에 오면 일어나요":pname(e.s)+" 쓰러짐! 곁에 3초 서 있으면 일으켜요","bad",2200);break;
    case "up":toast((e.s===mine?"다시 일어났어요":pname(e.s)+" 다시 일어남"),"good");break;
    case "nine":toast(e.s===mine?"아홉 목숨! 한 번 버텼어요":pname(e.s)+" 아홉 목숨 발동","good",1800);break;
    case "combo":
      var o=K.SP[e.o],nw=MM.discover(e.r);
      if(e.s===mine){toast((e.hid?"숨은 조합 발견! ":"조합 성공! ")+(o?o.n:"")+(o?" ("+K.TIER[o.tier].n+")":""),"good",2400);SND.sfx("mlv");}
      else if(o)toast(pname(e.s)+" 조합: "+o.n,"",1600);
      break;
    case "ff":if(e.s===mine)toast(pname(e.by)+"의 마법에 맞았어요(팀킬)","bad",1200);break;
    case "ring":toast("몹이 둥글게 에워싸요!","bad",1400);break;
    case "loot":
      var who_=e.s===mine?"":pname(e.s)+": ";
      if(e.it==="chest")toast(who_+"보물 상자! 마법 카드를 한 번 더 골라요","good",2000);
      else if(e.it==="pile")toast(who_+"사탕 더미를 찾았어요","good",1600);
      else if(e.it==="relic"){var rl=K.RELIC[e.rel]||{n:"유물",d:""};toast(who_+"유물 '"+rl.n+"' · "+rl.d,"good",2400);}
      else if(e.it==="page"){var nw2=MM.lore(e.pg);toast(who_+"이야기 쪽지를 찾았어요"+(nw2?" (새 쪽지!)":""),"good",2000);talk({lines:MS.loreLines(e.pg)});}
      SND.sfx("mlv");break;
    case "elite":L.elite++;toast("유령 대장이 나타났어요!","bad");talk(L.elite>1?"e2":"e1");break;
    case "bossin":SND.sfx("mboss");if(window.MSND)MSND.mob(e.b,"call");toast((K.FOE[e.b]||{n:"우두머리"}).n+" 등장!","bad",2500);talk("bossin");break;
    case "boss":toast("우두머리를 혼내 줬어요!","good",2200);talk("boss");break;
  }
}
function ctrlBot(s){var p=G.g.P[s];if(p.bot) return true;if(p.id===me) return false;if(room&&room.solo) return false;
  var seen=L.gone[s]||0;if(!seen&&!L.started){return false;}
  return room&&!(room.present&&room.present[p.id])&&performance.now()-seen>4000;}
/* 방장 한 걸음 */
function hostFrame(dt,now){
  var R=L.R,mine=myPi(),i;
  if(!L.started)L.started=now;
  /* 판에서 나간 사람(4초 넘게 소식 없음)은 봇처럼 움직임 */
  R.H.forEach(function(h,s){
    if(s===mine){h.mx=inp.x;h.my=inp.y;h.mv=!!(inp.x||inp.y);}
    else if(G.g.P[s].bot||ctrlBot(s)||(!L.gone[s]&&now-L.started>6000)){K.botMove(R,h);h.mv=true;var g=0;while(h.offer&&g++<8)K.botPick(R,s);}
    else{h.mx=h.my=0;}
  });
  var me_=R.H[mine],stop=G.solo&&(L.paused||L.talk||L.dex||(me_&&me_.offer));
  if(!stop&&!R.over){
    L.acc+=Math.min(dt,.1);
    while(L.acc>=STEP){L.acc-=STEP;R.ev=[];K.step(R,STEP);R.ev.forEach(function(e){fxEv(e);if(e.k!=="hit"&&e.k!=="die"&&!(e.k==="cast"&&K.SP[e.sp]&&K.SP[e.sp].base))L.evq.push(e);else if(e.k==="die"&&L.evq.length<24)L.evq.push(e);});}
  }
  if(R.over&&!L.ended){L.ended=true;room.act({t:"end",gid:L.gid,res:resOf(R)});}
  if(!G.solo&&now-L.sentAt>=SNAP_MS){L.sentAt=now;rtSend(snapOut(R));}
  var st={t:R.t,xp:R.xp,need:R.need,tlv:R.tlv,kills:R.kills,end:R.end,H:R.H.map(function(h,s){return {x:h.x,y:h.y,fx:h.fx,fy:h.fy,hp:h.hp,mhp:h.mhp,down:h.down,rev:h.rev,inv:h.inv,mv:h.mv,offer:h.offer,pend:h.pend,W:h.W,Ps:h.Ps,kills:h.kills,gone:h.gone,cat:h.cat,nine:h.nine,slowT:h.slowT,spq:h.spq||0,madeN:h.made.length};}),
    E:R.E,B:R.B,Z:R.Z,X:R.X,EB:R.EB,W:R.W,BM:R.BM};
  return st;
}
/* 받는 쪽 한 걸음: 내 걸음은 바로, 나머지는 받은 두 모습 사이를 이어 그림 */
function clientFrame(dt,now){
  var S=L.snaps;if(!S.length) return null;
  var b=S[S.length-1],a=S.length>1?S[S.length-2]:b,rt=now-SNAP_MS,k=b.at>a.at?Math.max(0,Math.min(1.2,(rt-a.at)/(b.at-a.at))):1;
  var mine=myPi(),am={};a.E.forEach(function(e){am[e.id]=e;});
  var E=b.E.map(function(e){var p=am[e.id];return p?{id:e.id,k:e.k,x:p.x+(e.x-p.x)*k,y:p.y+(e.y-p.y)*k,hf:e.hf,frz:e.frz,wind:e.wind,shy:e.shy,bn:e.bn,ps:e.ps}:e;});
  var H=b.H.map(function(h,s){var p=a.H[s]||h,o=Object.assign({},h);o.x=p.x+(h.x-p.x)*k;o.y=p.y+(h.y-p.y)*k;o.mv=Math.hypot(h.x-p.x,h.y-p.y)>.02;return o;});
  var t=a.t+(b.t-a.t)*k;
  if(mine>=0&&H[mine]&&!H[mine].down){
    var c=CATS[G.g.P[mine].hero]||CATS[0];
    var l=Math.hypot(inp.x,inp.y),vf=b.Z&&b.Z.length?K.vortexHero(b.Z,L.my,l>.05?inp.x:0,l>.05?inp.y:0,dt):1;
    var sp=4.4*(1+.08*(H[mine].Ps.swift||0)+(c.spd||0))*(H[mine].slowT?.6:1)*(K.terrSpd?K.terrSpd(G.g.map||0,L.my.x,L.my.y,true):1)*vf;
    if(l>.05){var q=Math.min(1,l)/l;L.my.x+=inp.x*q*sp*dt;L.my.y+=inp.y*q*sp*dt;L.my.fx=inp.x/l;L.my.fy=inp.y/l;K.solid(G.g.map||0,L.my,K.HERO_R);}
    else if(vf<1)K.solid(G.g.map||0,L.my,K.HERO_R);
    K.sepFrom(G.g.map||0,L.my,H,mine);
    H[mine].x=L.my.x;H[mine].y=L.my.y;H[mine].fx=L.my.fx;H[mine].fy=L.my.fy;H[mine].mv=l>.05;
    if(now-L.posAt>=POS_MS){L.posAt=now;rtSend({t:"rt",g:L.gid,k:"p",f:me,x:r1(L.my.x),y:r1(L.my.y),fx:r1(L.my.fx),fy:r1(L.my.fy),mv:l>.05?1:0});}
  }
  /* 날아가는 마법은 속도로 앞으로 밀어 그림 */
  var dtb=Math.max(0,(now-b.at)/1000);
  var B=b.B.map(function(x){return {k:x.k,v:x.v,size:x.size,x:x.x+x.vx*Math.min(dtb,.2),y:x.y+x.vy*Math.min(dtb,.2),vx:x.vx,vy:x.vy};});
  /* 방장이 사라져 내가 방장이 되면: 받은 마지막 모습으로 판을 끝냄 */
  if(room&&room.isHost()&&!L.ended&&G.phase==="play"){L.ended=true;room.act({t:"end",gid:L.gid,res:resOfSnap(b)});}
  var BMs=(b.BM||[]).map(function(q){var hh=H[q.s]||{x:0,y:0};return {s:q.s,x:hh.x,y:hh.y,a:q.a,len:q.len,w:q.w,life:q.life,max:q.max,sp:q.sp,cone:q.cone};});
  return {t:t,xp:b.xp,need:b.need,tlv:b.tlv,kills:b.kills,end:b.end,H:H,E:E,B:B,Z:b.Z,X:b.X,EB:b.EB,W:b.W,BM:BMs};
}
function wl(W){return Object.keys(W).map(function(k){return [k,W[k]];});}
function resOf(R){
  var rk=K.ranking(R);
  return {win:R.win,t:Math.round(R.t),tlv:R.tlv,kills:R.kills,boss:!!R.bossDown,map:R.map,rows:rk.map(function(x){var h=R.H[x.s],p=G.g.P[x.s];return {s:x.s,rank:x.rank,sc:x.sc,id:p.id,name:p.name,hk:p.hero,kills:h.kills,W:wl(h.W),mk:h.made.slice(0,40)};})};
}
function resOfSnap(b){
  var rows=b.H.map(function(h,s){var p=G.g.P[s];return {s:s,sc:h.kills+Math.round(b.t/2)+b.tlv*10,id:p.id,name:p.name,hk:p.hero,kills:h.kills,W:wl(h.W),mk:[]};}).sort(function(x,y){return y.sc-x.sc;});
  rows.forEach(function(r,i){r.rank=i&&rows[i-1].sc===r.sc?rows[i-1].rank:i+1;});
  return {win:false,t:Math.round(b.t),tlv:b.tlv,kills:b.kills,boss:false,map:G.g.map||0,rows:rows};
}
var lastHud=0,cardKey="";
function frame(dt,now){
  if(!L){if(demo)demoFrame(dt);return;}
  if(!G||!G.g) return;
  var st=(room&&room.isHost()&&L.R)?hostFrame(dt,now):clientFrame(dt,now);
  if(!st) return;
  st.O=K.orbs({t:st.t,H:st.H});st.map=G.g.map||0;
  var mine=myPi();V.show(st,mine<0?0:mine);L.st=st;
  if(now-lastHud>120){lastHud=now;hud(st,mine);mini(st,mine);if(window.MSND&&!(L&&(L.paused||L.talk)))MSND.ambient(st.E,st.H[mine]);if(window.MSND&&MSND.loops){loopT=now;MSND.loops(L&&(L.paused||L.talk)?{}:loopWant(st,mine));}if(!$("mapP").hidden)mapDraw();}
}
function affHTML(c,h){
  var S=K.SP[c.key];if(S&&S.rd&&!c.fit&&!c.aff)return '<span class="aff off">'+esc(K.ROLE[S.role].n.replace(" 특화","").replace("·지원","")+" 고양이가 들면 "+S.rd.replace(/^[^:]*: /,""))+'</span>';
  if(!S||(!c.aff&&!c.fit))return "";var o=[],rl=K.ROLE[(K.CATS[h&&h.cat]||K.CATS[0]).role]||{};
  if(c.aff)o.push('⭐ 잘 맞음 · '+esc(c.aff));
  if(!c.fit&&S.rd)o.push('<span class="off">'+esc(K.ROLE[S.role].n+" 고양이가 들면 "+S.rd.replace(/^[^:]*: /,""))+'</span>');
  if(c.fit)o.push(S.rd?'🎯 '+esc(S.rd):'🎯 '+esc(rl.n||"특화")+' 피해 +'+Math.round((rl.mb||.2)*100)+'%');
  return '<span class="aff">'+o.join('<br>')+'</span>';
}
function cardHTML(id,h,i){
  var nl=lastHudSt?K.learnLv(lastHudSt):1,c=K.cardInfo(id,h,nl),sw=K.needDrop(id,h),ri=id.slice(0,2)==="c:"?+id.slice(2):-1;
  if(ri>=0&&!MM.known(ri)){var rr=K.RC[ri];c.n="❔ ???";c.d=K.SP[rr.a].n+" + "+K.SP[rr.b].n+" → 처음 만드는 조합";c.aff="";c.fit=false;}
  var tp=ri>=0?mixTip(ri):c.kind==="w"?spTip(c.key,h,c.lv):"";var T=c.tier!=null?K.TIER[c.tier]:null,ic=c.el?MM.elTag(c.el):ICON[c.key]||"✨";
  var lv=c.kind==="x"?"":c.kind==="c"?(c.hid?"숨은 조합!":"조합!"):sw?"바꾸기 · Lv "+c.lv:c.isNew?(c.lv>1?"새로 배움 · Lv "+c.lv:"새로 배움"):"Lv "+c.lv+(c.lv>=c.max?" (최대)":"");
  return '<button data-card="'+esc(id)+'"'+(tp?' data-tip="'+esc(tp)+'"':'')+' class="k-'+c.kind+(c.hid?" hid":"")+'"'+(T?' style="--tc:'+T.c+'"':'')+'>'+(T?'<span class="tier">'+T.n+'</span>':'')+'<span class="ic">'+ic+'</span><b>'+esc(c.n)+'</b><span class="lv'+(c.isNew&&c.kind!=="c"?" nw":"")+'">'+lv+'</span><small>'+esc(c.d)+'</small>'+affHTML(c,h)+'<kbd>'+(i+1)+'</kbd></button>';
}
/* 바꾸기 카드를 고른 뒤: 가진 마법 가운데 내놓을 것 하나 고르기 */
var swapFor=null;
function swapHTML(h){
  var nk=swapFor.slice(2),pair=function(k){return K.RC.some(function(r,i){return (!r.hid||MM.known(i))&&((r.a===k&&r.b===nk)||(r.b===k&&r.a===nk));});};
  return Object.keys(h.W).map(function(k,i){var S=K.SP[k],T=K.TIER[S.tier],lv=h.W[k];
    return '<button data-drop="'+k+'" data-tip="'+esc(spTip(k,h,lv))+'" class="k-w" style="--tc:'+T.c+'"><span class="tier">'+T.n+'</span><span class="ic">'+MM.elTag(S.el)+'</span><b>'+esc(S.n)+'</b><span class="lv">Lv '+lv+(lv>=K.MAXLV[S.tier]?" (최대)":"")+'</span>'+(pair(k)?'<span class="aff">⚗️ 새 마법의 조합 재료</span>':'')+'<kbd>'+(i+1)+'</kbd></button>';}).join("")+
    '<button data-back="1" class="k-x"><span class="ic">↩️</span><b>돌아가기</b><kbd>'+(Object.keys(h.W).length+1)+'</kbd></button>';
}
var hSpK="",hmK="",mixK="";
/* 설명 글: "제목|본문|본문…" */
function spTip(k,h,lv){
  var S=K.SP[k];if(!S)return "";var T=K.TIER[S.tier],c=h?CATS[h.cat]||CATS[0]:null,o=[S.n+" · "+T.n+(lv?" Lv"+lv+"/"+K.MAXLV[S.tier]:""),S.d];
  if(lv>=2&&K.lvNote){var gl=[];for(var v=2;v<=lv;v++){var nt=K.lvNote(k,v);if(nt)gl.push("Lv"+v+" "+nt.replace(/ · 피해 ↑$/,""));}if(gl.length)o.push("📈 "+gl.join(" / "));}
  if(c&&K.isAff(c,k))o.push("⭐ 잘 맞음: 피해 +15% · "+K.AFF[c.af].n+" ("+K.AFF[c.af].d+")");
  if(S.rd)o.push((c&&c.role===S.role?"🎯 ":"· ")+S.rd+(c&&c.role===S.role?"":" (그 역할 고양이만)"));
  else if(c&&K.roleFit(c,k))o.push("🎯 "+K.ROLE[c.role].n+": 피해 +"+Math.round((K.ROLE[c.role].mb||.2)*100)+"%");
  return o.join("|");
}
function mixTip(ri){var r=K.RC[ri],o=K.SP[r.o],T=K.TIER[o.tier];return MM.known(ri)?spTip(r.o,null,0):"❔ ??? · "+T.n+"|처음 만드는 조합이라 아직 어떤 마법인지 몰라요. 만들면 도감에 남아요";}
/* 내 마법 칸: 고양이 칸 수만큼 고정, 빈 칸은 점선. 맨 앞은 기본 마법탄(칸 아님) */
function slotsHTML(h){
  var c=CATS[h.cat]||CATS[0],n=c.slots||K.MAXW,ks=Object.keys(h.W),el=K.EL[c.el],o='<span class="sl base" data-tip="기본 마법탄|칸을 차지하지 않고 늘 쏘는 원거리 공격. 레벨 5마다 세져요" style="--tc:'+el.c+'"><i>'+el.ic+'</i><em>기본</em></span><span class="slSep"></span>';
  for(var i=0;i<n;i++){var k=ks[i];
    if(!k){o+='<span class="sl empty" title="빈 칸"><i>+</i></span>';continue;}
    var S=K.SP[k],T=K.TIER[S.tier],mx=K.MAXLV[S.tier],lv=h.W[k],af=K.isAff(c,k),ft=K.roleFit(c,k);
    o+='<span class="sl'+(af?" af":"")+'" style="--tc:'+T.c+'" data-tip="'+esc(spTip(k,h,lv))+'"><i>'+MM.elTag(S.el)+'</i><em>'+esc(S.n)+'</em><u>'+(lv>=mx?"MAX":"Lv"+lv)+'</u>'+(af||ft?'<s>'+(af?"⭐":"")+(ft?"🎯":"")+'</s>':'')+'</span>';}
  return o;
}
var lastHudSt=null;
function hud(st,mine){lastHudSt=st;
  var left=st.end-st.t;
  var nar=innerWidth<520;
  var hm_='<span class="hmT'+(left<60&&G.phase!=="over"?" late":"")+'">'+(G.phase==="over"?"끝":"🌙 "+fmt(left))+'</span><span class="hmK" title="쓰러뜨린 몹">🎃 '+st.kills+'</span>'+(mine<0&&G&&!G.solo?'<span class="hmW">관전 중</span>':'');
  if(hmK!==hm_){hmK=hm_;$("hMode").innerHTML=hm_;}$("xpLv").textContent="Lv "+st.tlv;
  $("xpBar").firstChild.style.width=Math.min(100,st.xp/st.need*100)+"%";$("xpTxt").textContent="사탕 "+st.xp+"/"+st.need;
  $("hChips").innerHTML=st.H.map(function(h,s){var p=G.g.P[s];return '<div class="chip'+(s===mine?" me":"")+(h.down?" down":"")+'" style="--c:'+V.COLS[s]+'"><span class="n">'+dnm(p.name,p.id)+' · '+esc(catNm(p.hero))+'</span><span class="hp"><i style="width:'+Math.max(0,h.hp/h.mhp*100)+'%"></i><em>'+(h.down?"쓰러짐":Math.ceil(Math.max(0,h.hp))+"/"+Math.round(h.mhp))+'</em></span></div>';}).join("");
  /* 내 마법 칸 */
  var hm=st.H[mine];
  if(hm){var ws=slotsHTML(hm);if(hSpK!==ws){hSpK=ws;$("hSp").innerHTML=ws;}
    var rc=hm.down?[]:K.combos(hm),nc=hm.down?[]:K.nearCombos(hm);$("bMix").hidden=!(rc.length||nc.length)||mine<0;$("bMix").classList.toggle("ready",rc.length>0);$("mixN").textContent=rc.length||"";
    if(!$("mixP").hidden){var mk=rc.join()+"|"+nc.length+"|"+JSON.stringify(hm.W);if(mk!==mixK){mixK=mk;$("mixB").innerHTML=mixHTML(hm,rc,nc);}}}
  /* 카드 */
  var h=hm,off=h&&!h.down&&G.phase==="play"?h.offer:null,key=off?off.join(",")+"|"+h.pend:"";
  if(key&&key===L.picked)off=null;
  if(swapFor&&(!off||off.indexOf(swapFor)<0||!K.needDrop(swapFor,h)))swapFor=null;
  if(swapFor)key+="|"+swapFor+JSON.stringify(h.W);
  if(!off){$("cards").hidden=true;cardKey="";document.body.classList.remove("mgcards");}
  else if(key!==cardKey){cardKey=key;
    $("cards").classList.toggle("swap",!!swapFor);
    $("cTitle").textContent=swapFor?K.SP[swapFor.slice(2)].n+": 어느 마법과 바꿀까요?":(h.spq>0?"🎃 새 마법 고르기! 하나를 골라요":"레벨 업! 배울 마법을 하나 골라요")+(h.pend>1?" ("+h.pend+"번 남음)":"")+(G.solo?"":" · 판은 계속 흘러가요");
    $("cList").innerHTML=swapFor?swapHTML(h):off.map(function(id,i){return cardHTML(id,h,i);}).join("");
    $("cards").hidden=false;$("fHint").hidden=true;document.body.classList.add("mgcards");if(!swapFor&&!swapBack)SND.sfx("good");swapBack=false;
  }
  var t="";
  if(G.phase==="over")t=G.res&&G.res.win?"새벽이 왔어요!":"판이 끝났어요";
  else if(h&&h.down)t="쓰러졌어요"+(st.H.length>1?" · 친구가 곁에 3초 있으면 일어나요":"");
  $("fTurn").textContent=t;
}
/* 같이 하기: 작은 지도(오른쪽 위) */
function mini(st,mine){
  var cv=$("mini");if(cv.hidden)return;
  var x=cv.getContext("2d"),W=cv.width,me_=st.H[mine]||st.H[0],sc=W/2/30;
  x.clearRect(0,0,W,W);x.fillStyle="rgba(20,14,36,.62)";x.beginPath();x.arc(W/2,W/2,W/2-1,0,Math.PI*2);x.fill();
  x.strokeStyle="rgba(255,255,255,.18)";x.stroke();
  if(K.terrain){x.save();x.beginPath();x.arc(W/2,W/2,W/2-2,0,7);x.clip();trOrder(K.terrain(st.map||G.g.map||0,me_.x,me_.y,31)).forEach(function(p){trPaint(x,p,W/2+(p.x-me_.x)*sc,W/2-(p.y-me_.y)*sc,sc);});x.restore();}
  x.fillStyle="rgba(255,120,90,.55)";st.E.forEach(function(e,i){if(i%3)return;var dx=(e.x-me_.x)*sc,dy=(e.y-me_.y)*sc;if(dx*dx+dy*dy<(W/2-3)*(W/2-3))x.fillRect(W/2+dx-1,W/2-dy-1,2,2);});
  st.E.forEach(function(e){if(!/^z|^e$/.test(e.k))return;var dx=(e.x-me_.x)*sc,dy=(e.y-me_.y)*sc,l=Math.hypot(dx,dy),m=W/2-6;if(l>m){dx*=m/l;dy*=m/l;}x.fillStyle="#ff5a7a";x.beginPath();x.arc(W/2+dx,W/2-dy,4,0,7);x.fill();});
  (L.PL||[]).forEach(function(p){if(!L.seen[p.id])return;var dx=(p.x-me_.x)*sc,dy=(p.y-me_.y)*sc;if(dx*dx+dy*dy>(W/2-4)*(W/2-4))return;x.strokeStyle="rgba(216,200,255,.8)";x.lineWidth=1.5;x.beginPath();x.arc(W/2+dx,W/2-dy,Math.max(3,p.r*sc),0,7);x.stroke();});
  var nowp=performance.now();pings=pings.filter(function(g){return nowp-g.at<8000;});
  pings.forEach(function(g){var dx=(g.x-me_.x)*sc,dy=(g.y-me_.y)*sc,l=Math.hypot(dx,dy),m=W/2-8;if(l>m){dx*=m/l;dy*=m/l;}x.font="12px sans-serif";x.textAlign="center";x.fillText(PING[g.p].e,W/2+dx,W/2-dy+4);});
  st.H.forEach(function(h,s){if(h.gone)return;var dx=(h.x-me_.x)*sc,dy=(h.y-me_.y)*sc,l=Math.hypot(dx,dy),m=W/2-6;if(l>m){dx*=m/l;dy*=m/l;}
    x.fillStyle=h.down?"#888":V.COLS[s];x.beginPath();x.arc(W/2+dx,W/2-dy,s===mine?4.5:3.8,0,7);x.fill();if(s===mine){x.strokeStyle="#fff";x.lineWidth=1.5;x.stroke();}});
}
var ICON={might:"🪄",haste:"⏳",swift:"🧹",vigor:"🍲",magnet:"🍬",regen:"🍵",armor:"🧥",heal:"🥧",gold:"🎃"};
var swapBack=false;
function pickCard(id,drop){
  if(!L||!L.st) return;var mine=myPi();if(mine<0) return;
  if(!drop&&K.needDrop(id,L.st.H[mine])){swapFor=id;SND.sfx("click");tipHide();return;}
  swapFor=null;
  if(L.R){if(K.pick(L.R,mine,id,drop))SND.sfx("click");}
  else{var h=L.st.H[mine];L.picked=(h.offer||[]).join(",")+"|"+h.pend;rtSend({t:"rt",g:L.gid,k:"pk",f:me,id:id,d:drop||null});SND.sfx("click");}
  cardKey="";$("cards").hidden=true;document.body.classList.remove("mgcards");
}
/* 이름표(머리 위) + 화면 밖 동료는 가장자리 표: 고양이 얼굴·방향 화살표·거리(칸), 쓰러진 동료는 "살려 줘요" 표시(번쩍임 없이) */
var lbN=-1,NOAS_=/[?&]noassets/.test(location.search);
V.onLabels=function(pos){
  if(!L||!L.st||!G||!G.g){return;}
  var el=$("labels"),st=L.st,mine=myPi(),multi=st.H.length>1,Wd=innerWidth,Hd=innerHeight,top=($("hud").getBoundingClientRect().bottom||60)+34,bot=Hd-(innerWidth<700?150:110),me_=st.H[mine];
  if(lbN!==pos.length){lbN=pos.length;el.innerHTML=pos.map(function(){return '<div class="lb"><span class="nm"></span><span class="hp"><i></i></span><b class="ar">➤</b><span class="fc"></span><em class="ds"></em></div>';}).join("");}
  pos.forEach(function(p,s){var d=el.children[s],h=st.H[s];if(!d)return;if(!p||!h){d.style.display="none";return;}d.style.display="";
    var x=p.x,y=p.y,off=s!==mine&&multi&&(x<14||x>Wd-14||y<top||y>bot),q=d.querySelector.bind(d);
    if(off){var dk=$("dock"),dl=dk&&dk.getClientRects().length?dk.getBoundingClientRect().left-40:Wd-44,lf=44,rt=Math.max(Wd/2+60,Math.min(Wd-44,dl)),cx=(lf+rt)/2,cy=(top+bot)/2,dx=x-cx,dy=y-cy,kx=((rt-lf)/2)/Math.abs(dx||1),ky=((bot-top)/2-6)/Math.abs(dy||1),kk=Math.min(kx,ky,1);x=cx+dx*kk;y=cy+dy*kk;
      q(".ar").style.transform="rotate("+Math.atan2(dy,dx).toFixed(2)+"rad) translateX(40px)";
      var fc=q(".fc"),ck=String(h.cat|0);if(fc.dataset.c!==ck){fc.dataset.c=ck;fc.innerHTML=NOAS_?'🐱':'<img src="../assets/mage/card/'+ck+'.webp?v=1221-mge" alt="" onerror="this.replaceWith(\'🐱\')">';}
      var dist=me_?Math.round(Math.hypot(h.x-me_.x,h.y-me_.y)):0,dt_=h.down?"살려 줘요 · "+dist+"칸":dist+"칸";if(q(".ds").textContent!==dt_)q(".ds").textContent=dt_;}
    d.style.left=x+"px";d.style.top=y+"px";d.className="lb"+(h.down?" down":"")+(off?" off":"");
    var nm=multi?(G.g.P[s].name+(s===mine?" (나)":"")):"";if(q(".nm").textContent!==nm)q(".nm").textContent=nm;q(".nm").style.color=V.COLS[s];if(off)d.style.borderColor=V.COLS[s];
    q(".hp i").style.width=(h.down?Math.min(1,(h.rev||0)/3):Math.max(0,h.hp/h.mhp))*100+"%";});
};
V.tick=frame;

/* ───── 첫 화면 구경: 봇 견습생 셋이 천천히 ───── */
var demo=null;
function demoOn(){if(demo)return;demo={R:K.newRun([{id:"d0",hero:0},{id:"d1",hero:3},{id:"d2",hero:5}],{min:10,lv:1,seed:7,map:0}),acc:0};V.idle=true;V.jump();}
function demoStop(){demo=null;}
function demoFrame(dt){
  var R=demo.R;demo.acc+=Math.min(dt,.1);
  while(demo.acc>=STEP){demo.acc-=STEP;R.H.forEach(function(h,s){K.botMove(R,h);h.mx*=.7;h.my*=.7;h.mv=Math.hypot(h.mx,h.my)>.1;var g=0;while(h.offer&&g++<8)K.botPick(R,s);});R.ev=[];K.step(R,STEP);R.ev.forEach(function(e){if(window.MFX)MFX.ev(e,-1);if(e.k==="pulse")V.pulse(e.x,e.y,e.r);else if(e.k==="die")V.puff(e.x,e.y,DIECOL[e.t]);});}
  if(R.over||R.t>150){demo=null;demoOn();return;}
  var st={t:R.t,map:0,H:R.H.map(function(h){return {x:h.x,y:h.y,fx:h.fx,fy:h.fy,hp:h.hp,mhp:h.mhp,down:h.down,inv:0,mv:true,W:h.W,cat:h.cat};}),E:R.E,B:R.B,Z:R.Z,X:R.X,EB:R.EB,W:R.W,BM:R.BM};
  st.O=K.orbs(st);V.show(st,0);
}

/* ───── 조작: 화면을 누른 채 끌기(휴대폰·마우스) + 키보드 ───── */
var drag=null,keys={};
function stickSet(){
  var kx=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0),ky=(keys.ArrowUp||keys.KeyW?1:0)-(keys.ArrowDown||keys.KeyS?1:0);
  if(drag){inp.x=drag.vx;inp.y=drag.vy;}
  else if(kx||ky){var l=Math.hypot(kx,ky);inp.x=kx/l;inp.y=ky/l;}
  else{inp.x=0;inp.y=0;}
}
$("cv").addEventListener("pointerdown",function(e){
  if(!L||myPi()<0) return;
  drag={id:e.pointerId,x0:e.clientX,y0:e.clientY,vx:0,vy:0};try{$("cv").setPointerCapture(e.pointerId);}catch(_){}
  var s=$("stick");s.style.left=e.clientX+"px";s.style.top=e.clientY+"px";s.firstChild.style.transform="";s.hidden=false;stickSet();
});
$("cv").addEventListener("pointermove",function(e){
  if(!drag||drag.id!==e.pointerId) return;
  var dx=e.clientX-drag.x0,dy=e.clientY-drag.y0,l=Math.hypot(dx,dy),R0=50;
  if(l>R0){drag.x0+=dx*(1-R0/l);drag.y0+=dy*(1-R0/l);dx=e.clientX-drag.x0;dy=e.clientY-drag.y0;l=R0;var s=$("stick");s.style.left=drag.x0+"px";s.style.top=drag.y0+"px";}  /* 멀리 끌면 손잡이가 따라옴 */
  var m=l<6?0:Math.min(1,l/R0*1.25);drag.vx=l?dx/l*m:0;drag.vy=l?-dy/l*m:0;
  $("stick").firstChild.style.transform="translate("+dx+"px,"+dy+"px)";stickSet();
});
function dragEnd(e){if(drag&&drag.id===e.pointerId){drag=null;$("stick").hidden=true;stickSet();}}
$("cv").addEventListener("pointerup",dragEnd);$("cv").addEventListener("pointercancel",dragEnd);
window.addEventListener("keydown",function(e){if(/INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||""))return;
  if(MS.open())return;
  if(/^(Arrow|Key[WASD])/.test(e.code)){keys[e.code]=1;stickSet();if(L)e.preventDefault();}
  if(L&&!$("cards").hidden&&/^Digit[1-6]$/.test(e.code)){var b=$("cList").children[+e.code.slice(5)-1];if(b)b.click();}
  if(L&&(e.code==="KeyP"||e.code==="Escape")&&G&&G.solo&&G.phase==="play"){e.preventDefault();togglePause();}
  if(L&&e.code==="KeyR"){$("dexP").hidden?dexOpen():dexClose();}
  if(L&&e.code==="KeyC"){$("mixP").hidden?mixOpen():mixClose();}
  if(L&&e.code==="KeyM")mapToggle();
  if(L&&e.code==="KeyT"&&!G.solo)$("pingW").hidden=!$("pingW").hidden;});
window.addEventListener("keyup",function(e){delete keys[e.code];stickSet();});
function autoPause(){keys={};drag=null;$("stick").hidden=true;stickSet();if(L&&G&&G.solo&&G.phase==="play"&&!L.paused)togglePause();}
window.addEventListener("blur",autoPause);
document.addEventListener("visibilitychange",function(){if(document.hidden)autoPause();});
/* 혼자 하기 멈춤: 곧바로 소리 끄고 화면을 흐리게 가림(다시 누르면 이어서) */
var sndBefore=null;
function pauseShow(on){
  $("pauseP").hidden=!on;document.body.classList.toggle("mgpause",!!on);
  if(on&&G&&G.g){var c=CATS[(G.g.P[myPi()]||{}).hero]||CATS[0];$("pzPic").innerHTML=window.MSTORY?MSTORY.face(c.look,"z",84):"";}
  if(on){if(sndBefore==null){sndBefore=SND.mode();if(sndBefore!==2&&SND.setMode)SND.setMode(2);}}
  else if(sndBefore!=null){if(SND.setMode)SND.setMode(sndBefore);sndBefore=null;sndLabel();}
}
function togglePause(){if(!L||!G||!G.solo)return;L.paused=!L.paused;$("bPause").innerHTML=L.paused?"<i>▶</i><span>이어서</span>":"<i>⏸</i><span>멈춤</span>";pauseShow(L.paused);}
/* 조합식(도감): 언제든 열기. 혼자 하기는 여는 동안 멈춤 */
function dexOpen(){
  $("dexP").hidden=false;var hw=L&&lastHudSt?lastHudSt.H[myPi()]:null;$("dexB").innerHTML=MM.dexHTML(hw?hw.W:null,hw);
  if(L&&G&&G.solo)L.dex=true;
}
function mixHTML(h,rc,nc){
  var row=function(ri,ok,need){var r=K.RC[ri],o=K.SP[r.o],T=K.TIER[o.tier],kn=MM.known(ri),ing=function(x){var q=K.SP[x];return '<span class="mxI" style="--tc:'+K.TIER[q.tier].c+'" data-tip="'+esc(spTip(x,h,h.W[x]))+'">'+MM.elTag(q.el)+' '+esc(q.n)+' <u>Lv'+h.W[x]+'</u></span>';};
    return '<div class="mx'+(ok?"":" no")+'">'+ing(r.a)+'<b>+</b>'+ing(r.b)+'<b>→</b><span class="mxO'+(kn?"":" q")+'" style="--tc:'+T.c+'" data-tip="'+esc(mixTip(ri))+'"><small>'+T.n+'</small>'+(kn?MM.elTag(o.el)+' '+esc(o.n):'❔ ???')+'</span>'+
      (ok?'<button class="btn pri sm" data-mix="'+ri+'">조합</button>':'<small class="dim">Lv'+need[1]+' + Lv'+need[2]+' 이상이면 돼요</small>')+'</div>';};
  var a=rc.map(function(id){return row(+id.slice(2),true);}).join(""),b=nc.map(function(x){return row(x[0],false,x);}).join("");
  return (a||'<p class="dim">지금 바로 만들 수 있는 조합은 없어요.</p>')+(b?'<h2>조금만 더 키우면</h2>'+b:"");
}
function mixOpen(){if(!L)return;mixK="";$("mixP").hidden=false;var st=lastHudSt,h=st&&st.H[myPi()];if(h){mixK="x";$("mixB").innerHTML=mixHTML(h,K.combos(h),K.nearCombos(h));}if(G&&G.solo)L.dex=true;}
function mixClose(){$("mixP").hidden=true;if(L&&$("dexP").hidden)L.dex=false;tipHide();}
function mixDo(ri){
  if(!L)return;var mine=myPi();if(mine<0)return;
  if(L.R){if(K.combine(L.R,mine,ri))SND.sfx("click");}
  else{rtSend({t:"rt",g:L.gid,k:"cb",f:me,ri:ri});SND.sfx("click");}
  setTimeout(function(){mixK="";},50);
}
/* 설명 풍선: PC 는 마우스 올리기, 휴대폰은 꾹 누르기 */
var tipEl=null,tipT=0;
function tipShow(t,x,y){var d=$("tip"),p=String(t).split("|");d.innerHTML='<b>'+esc(p[0])+'</b>'+p.slice(1).map(function(q){return '<span>'+esc(q)+'</span>';}).join("");d.hidden=false;
  var w=d.offsetWidth,hh=d.offsetHeight;d.style.left=Math.max(6,Math.min(innerWidth-w-6,x-w/2))+"px";d.style.top=(y-hh-14<6?y+18:y-hh-14)+"px";}
function tipHide(){$("tip").hidden=true;tipEl=null;clearTimeout(tipT);}
/* 설명 창이 가리키던 것이 사라지거나(카드 고름·창 닫힘) 가려지면(멈춤 창) 설명 창도 닫음 */
setInterval(function(){if($("tip").hidden||!tipEl)return;var r=tipEl.isConnected&&tipEl.getClientRects().length?tipEl.getBoundingClientRect():null,top=r&&document.elementFromPoint(r.left+r.width/2,r.top+Math.min(8,r.height/2));
  if(!r||!top||(top!==tipEl&&!tipEl.contains(top)&&top!==$("tip")&&!$("tip").contains(top)))tipHide();},250);
document.addEventListener("pointerover",function(e){if(e.pointerType!=="mouse")return;var t=e.target.closest&&e.target.closest("[data-tip]");if(!t){if(tipEl)tipHide();return;}if(t===tipEl)return;tipEl=t;var r=t.getBoundingClientRect();tipShow(t.dataset.tip,r.left+r.width/2,r.top);});
document.addEventListener("pointerdown",function(e){if(e.pointerType==="mouse")return;var t=e.target.closest&&e.target.closest("[data-tip]");tipHide();if(!t)return;tipT=setTimeout(function(){tipEl=t;var r=t.getBoundingClientRect();tipShow(t.dataset.tip,r.left+r.width/2,r.top);t._tipped=1;},420);},true);
document.addEventListener("pointerup",function(e){clearTimeout(tipT);if(tipEl&&e.pointerType!=="mouse")setTimeout(tipHide,1600);},true);
/* 꾹 눌러 설명을 본 뒤 손을 떼면 카드가 골라지지 않게 */
document.addEventListener("click",function(e){var t=e.target.closest&&e.target.closest("[data-tip]");if(t&&t._tipped){t._tipped=0;e.stopPropagation();e.preventDefault();}},true);
document.addEventListener("contextmenu",function(e){if(e.target.closest&&e.target.closest("[data-tip]"))e.preventDefault();},true);
function dexClose(){$("dexP").hidden=true;if(L)L.dex=false;}

/* ───── 서버 기록 ─────
   이 게임은 다 같이 새벽까지 버티는 게임이라, 한 판을 "밤과 겨룬 한 판"으로 봅니다(_sql/mage/g3-22-mage-records.sql).
   로그인한 사람은 판이 끝나면 각자 내 결과 한 줄(g3_practice: 버팀 = 1등, 쓰러짐 = 2등)을 올리고, 업적·레벨 보상을 받습니다.
   손님·친구 링크·?nodb·zz 시험 주소는 올리지 않습니다. 서버 SQL 이 아직 없으면 조용히 넘어갑니다. */
var SRV=!NODB&&N.NS!=="share"&&(((N.NS==="live"||(N.PV&&N.NS==="pv"))&&!/^zz/i.test(me))||Q.has("srv")),srvFor=null;
function rpc(n,a){return N.sb().then(function(c){return c.rpc(n,a);}).then(function(r){if(r.error)throw r.error;return r.data;});}
function topTier(W){var t=0;Object.keys(W||{}).forEach(function(k){var S=K.SP[k];if(S&&!S.base)t=Math.max(t,S.tier|0);});return t;}
function srvRun(row){
  if(!SRV||!acct||!G||!G.g||!G.res||srvFor===G.gid) return;srvFor=G.gid;
  var g=G.g,r=G.res,lv=Math.max(1,Math.min(3,g.lv|0||2)),mn=g.min===5?5:10,W={};(row.W||[]).forEach(function(x){W[x[0]]=x[1];});
  rpc("g3_practice_add",{p_game:"mage",p_mode:(r.map|0)+"-"+lv+"-"+mn,p_key:("mg-"+(G.code||"solo")+"-"+G.gid).replace(/[^A-Za-z0-9:-]/g,"").slice(0,60),
    p_level:lv===1?"easy":lv===3?"hard":"normal",p_bots:1,p_rank:r.win?1:2,p_score:Math.min(60000,row.sc|0),
    p_stat:{w:r.win?1:0,t:Math.min(r.t|0,mn*60+5),k:Math.min(40000,row.kills|0),n:Math.max(1,Math.min(4,g.P.length)),tp:topTier(W),mk:Math.min(99,(row.mk||[]).length)}})
    .then(srvAfter,function(){});
}
function srvAfter(){
  rpc("g3mg_claim",{}).then(function(a){
    if(a&&a.length) say("업적 달성: "+a.map(function(x){return x.name+" (+"+x.points+"P)";}).join(", "));
    return rpc("claim_level_rewards",{});
  }).then(function(l){if(l&&l.length) setTimeout(function(){say("레벨 보상: "+l.map(function(x){return x.name;}).join(", "));},2800);},function(){});
}
function dprep(a){var D=window.G3DECO;if(!D||!a)return a;return D.prep(a.map(function(r){return r.user_id;})).then(function(){return a;},function(){return a;});}
function rkn(r){var D=window.G3DECO;return D?D.nameHTML(r.name||"",r.user_id):esc(r.name||"");}

/* ───── 기록 · 전적 · 업적 · 이야기 쪽지 ───── */
var recTab="best",recPer="week",PERN={day:"오늘",week:"이번 주",month:"이번 달",all:"전체"};
function recOpen(){
  $("mTitle").textContent=GNAME+" 기록";
  $("mBody").innerHTML=MM.profHTML()+'<div class="seg" id="recTabs">'+[["best","높은 점수"],["hist","내 전적"],["ach","업적"],["lore","이야기 쪽지"]].map(function(t){return '<button data-tab="'+t[0]+'"'+(recTab===t[0]?' class="on"':'')+'>'+t[1]+'</button>';}).join("")+'</div>'+
    '<div class="seg" id="recPer" style="margin-top:6px"'+(recTab==="best"?"":" hidden")+'>'+Object.keys(PERN).map(function(k){return '<button data-per="'+k+'"'+(recPer===k?' class="on"':'')+'>'+PERN[k]+'</button>';}).join("")+'</div><div id="recBox" class="sheetwrap" style="margin-top:8px;min-height:120px"><p class="dim">불러오는 중…</p></div>';
  $("mBtns").innerHTML='<button class="btn sm" id="mDex">조합식 · 도감</button><button class="btn" id="mClose">닫기</button>';$("modal").hidden=false;
  var tab=recTab,per=recPer,box=$("recBox");
  function put(h){if(recTab===tab&&recPer===per&&$("recBox")===box)box.innerHTML=h;}
  function none(t){put('<p class="dim">'+t+'</p>');}
  function fail(){none("기록을 불러오지 못했어요. (서버 준비 중이거나 인터넷 문제)");}
  if(tab==="lore"){put(MS.loreHTML(MM.state().lore||[]));return;}
  if(NODB){none("서버를 쓰지 않는 시험 주소예요.");return;}
  if(tab==="hist"&&!acct){none("로그인하면 내 전적이 남아요.");return;}
  var MAPN=K.MAPS.map(function(m){return m.n;}),LVN_={1:"쉬움",2:"보통",3:"어려움"};
  if(tab==="best") rpc("g3mg_best_board",{p_period:per}).then(dprep).then(function(a){
    if(!a||!a.length) return none("아직 기록이 없어요. 로그인하고 한 판을 끝내면 들어가요.");
    put('<table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>최고 점수</th><th>새벽</th><th>판 수</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm">'+rkn(r)+'</td><td class="big">'+(+r.best)+'</td><td class="num">'+(+r.dawns)+'</td><td class="num">'+(+r.games)+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else if(tab==="hist") rpc("g3_my_history",{p_game:"mage",p_limit:30}).then(function(a){
    if(!a||!a.length) return none("아직 전적이 없어요.");
    put('<table class="sheet"><thead><tr><th>날짜</th><th>맵</th><th>난이도</th><th>결과</th><th>점수</th><th>🎃</th></tr></thead><tbody>'+a.map(function(r){
      var d=new Date(r.at),st=r.stat||{},m=String(r.mode||"").split("-");
      return '<tr><td class="num">'+(d.getMonth()+1)+"/"+d.getDate()+'</td><td>'+esc(MAPN[+m[0]]||"")+'</td><td>'+(LVN_[+m[1]]||"")+" · "+(+m[2]||10)+'분</td><td>'+(+r.rank===1?"🌅 새벽":"쓰러짐")+'</td><td class="num">'+(+r.score||0)+'</td><td class="num">'+(+st.k||0)+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else N.sb().then(function(c){
    return Promise.all([c.from("achievements").select("id,name,descr,hidden,points,sort").eq("game","mage").order("sort"),
      acct?c.from("user_achievements").select("ach_id").eq("user_id",acct.uid):Promise.resolve({data:[]})]);
  }).then(function(r){
    if(r[0].error) return fail();
    var a=r[0].data||[],got={};(r[1].data||[]).forEach(function(x){got[x.ach_id]=1;});
    if(!a.length) return none("업적은 정식 공개 때 서버와 함께 열려요.");
    put((acct?"":'<p class="dim">로그인하면 업적을 받을 수 있어요.</p>')+'<table class="sheet"><tbody>'+a.map(function(x){
      var hide=x.hidden&&!got[x.id];
      return '<tr'+(got[x.id]?' class="me"':'')+'><td>'+(got[x.id]?"✔":"")+'</td><td class="nm" style="max-width:none;white-space:normal">'+esc(hide?"숨은 업적":x.name)+'<br><small class="dim" style="font-weight:400">'+esc(hide?"해내면 알 수 있어요":x.descr)+'</small></td><td class="num">'+x.points+'P</td></tr>';}).join("")+'</tbody></table>');
  },fail);
}
document.addEventListener("click",function(e){
  var t=e.target.closest&&e.target.closest("#recTabs [data-tab]");if(t){recTab=t.dataset.tab;recOpen();return;}
  var p=e.target.closest&&e.target.closest("#recPer [data-per]");if(p){recPer=p.dataset.per;recOpen();}
});

/* ───── 상점: 망토·모자(같이 하는 사람 모두에게 보임) · 발자국 빛(모두에게 보임) ───── */
/* 망토 색 몇 가지는 여기서 더함(view.js 의 ROBES 표에 값만 보탬, 그리는 방법은 그대로) */
(function(R){if(!R)return;
  R.forest=R.forest||{n:"숲 초록",robe:"#2f6a3a",hat:"#1c3f24",trim:"#cfe8a8"};
  R.moon=R.moon||{n:"달빛 은색",robe:"#aab4c8",hat:"#6e7890",trim:"#fff6d0"};
  R.witch=R.witch||{n:"대마녀의 망토",robe:"#3a1c5c",hat:"#1e0c34",trim:"#f2c14e",stars:true};
})(V.ROBES);
var CAT={robe:{kind:"mgrobe",list:[["classic","기본 망토"],["night","한밤 남색"],["pumpkin","호박 주황"],["ghost","유령 하양"],["candy","사탕 분홍"],["forest","숲 초록"],["star","별빛 보라"],["moon","달빛 은색"],["witch","대마녀의 망토"]]},
  trail:{kind:"mgtrail",list:[["classic","없음"],["ember","불씨"],["frost","서리"],["petal","꽃잎"],["candy","사탕"],["star","별가루"],["bat","박쥐 그림자"],["moon","달빛"],["dawn","새벽빛"]]}};
var ACHN={mg_dawn10:"업적 ‘새벽 단골’",mg_maps:"업적 ‘네 곳의 새벽’"};
var SLOT={mgrobe:"robe",mgtrail:"trail"},BASEL={robe:"classic",trail:"classic"};
var WHO={robe:"망토·모자 색은 같이 하는 사람 모두에게 보여요",trail:"발자국 빛은 같이 하는 사람 모두에게 보여요"};
var TRC={ember:["#ff9a3a","#ffc46a"],frost:["#d8f2ff","#9fdcff"],petal:["#ffc8e4","#ffe6f2"],candy:["#ff8fb8","#8fe3ff","#ffd25a"],star:["#ffe68a","#fff2c0"],bat:["#6a4a8a","#3a2a52"],moon:["#eef2ff","#c8d0ff"],dawn:["#ffcf7a","#ff9f7a","#ffe6a0"]};
function known(t,k){return CAT[t].list.some(function(x){return x[0]===k;});}
var LK={},LKQ={},SHOP={tab:"robe",sel:{},by:{},owned:{},eq:Object.assign({},BASEL),bal:null,busy:false,arm:null};
function rowsToLooks(rows){(rows||[]).forEach(function(r){var t=SLOT[r.slot],k=r.data&&r.data.k;if(!t||!known(t,k))return;(LK[r.user_id]=LK[r.user_id]||{})[t]=k;});}
/* 자리 s 의 겉모습: 나는 상점에서 고른 것(입혀 보기 포함), 다른 사람은 서버에 장착한 것 */
function lookOf(s,mi,t){
  if(s===mi||(!L&&s===0)) return t==="robe"?myLook:myTrail;
  if(!G||!G.g||!G.g.P[s]||G.g.P[s].bot) return "classic";
  var u=uidOf(G.g.P[s].id),l=u&&LK[u];return l&&l[t]||"classic";
}
function fetchLooks(){
  if(NODB||!G||!G.g) return;
  var ids=[];G.g.P.forEach(function(q){var u=uidOf(q.id);if(u&&ids.indexOf(u)<0&&!LKQ[u])ids.push(u);});
  if(!ids.length) return;ids.forEach(function(u){LKQ[u]=1;});
  rpc("g3_looks",{ids:ids}).then(function(rows){ids.forEach(function(u){LK[u]=LK[u]||{};});rowsToLooks(rows);},function(){ids.forEach(function(u){delete LKQ[u];});});
}
function myLookLoad(){
  if(NODB||!acct) return Promise.resolve();
  return rpc("g3_looks",{ids:[acct.uid]}).then(function(rows){LK[acct.uid]={};rowsToLooks(rows);SHOP.eq=Object.assign({},BASEL,LK[acct.uid]);if($("look").hidden)lookMine();},function(){});
}
function shopLoad(){
  if(NODB) return Promise.resolve();
  return N.sb().then(function(c){
    var jobs=[c.from("items").select("id,kind,name,price,data").in("kind",["mgrobe","mgtrail"])];
    if(acct) jobs.push(rpc("g3_claim_items",{}).then(null,function(){}).then(function(){return rpc("claim_level_rewards",{}).then(null,function(){});})
      .then(function(){return Promise.all([c.from("owned").select("item_id").eq("user_id",acct.uid),rpc("my_points",{}).then(null,function(){return null;}),myLookLoad()]);}));
    return Promise.all(jobs);
  }).then(function(r){
    SHOP.by={};((r[0]&&r[0].data)||[]).forEach(function(it){var t=SLOT[it.kind],k=it.data&&it.data.k;if(t&&known(t,k))SHOP.by[t+":"+k]=it;});
    if(r[1]){SHOP.owned={};((r[1][0]&&r[1][0].data)||[]).forEach(function(o){SHOP.owned[o.item_id]=true;});var p=r[1][1];SHOP.bal=p&&typeof p.balance==="number"?p.balance:null;}
  },function(){});
}
function shopState(t,k){
  var eq=SHOP.eq[t]===k;
  if(k==="classic") return {st:eq?"eq":"own",txt:"기본",def:true};
  var it=SHOP.by[t+":"+k];
  if(!it) return {st:"none",txt:NODB?"":"개발중"};
  if(SHOP.owned[it.id]) return {st:eq?"eq":"own",txt:eq?"장착 중":"가진 것",it:it};
  var d=it.data||{};
  if(d.ach) return {st:"rew",txt:ACHN[d.ach]||"업적 보상",it:it};
  if(d.lv) return {st:"rew",txt:"레벨 "+d.lv+" 보상",it:it};
  return {st:"buy",txt:it.price+"P",it:it};
}
function swatch(t,k){
  if(t==="robe"){var r=V.ROBES[k]||{},h0=V.HEROES[0];return "linear-gradient(160deg,"+(r.hat||h0.hat)+" 0 38%,"+(r.robe||h0.robe)+" 40%)";}
  var c=TRC[k];return c?"radial-gradient(circle at 30% 60%,"+c[0]+" 0 18%,transparent 20%),radial-gradient(circle at 65% 40%,"+(c[1]||c[0])+" 0 14%,transparent 16%),radial-gradient(circle at 55% 78%,"+(c[2]||c[0])+" 0 10%,transparent 12%),#1d1630":"#1d1630";
}
function lookPaint(){
  Array.prototype.forEach.call($("lkTabs").children,function(b){b.classList.toggle("on",b.dataset.t===SHOP.tab);});
  var t=SHOP.tab,sel_=SHOP.sel[t],b=$("lkAct"),s=shopState(t,sel_);
  $("lkList").innerHTML=CAT[t].list.map(function(it){var q=shopState(t,it[0]);
    return '<button data-k="'+it[0]+'" class="'+(sel_===it[0]?"on ":"")+"s-"+q.st+'"><i style="background:'+swatch(t,it[0])+'"></i><span>'+it[1]+'</span><small>'+(q.st==="eq"?"장착 중":q.txt)+'</small></button>';}).join("");
  $("lkWho").textContent=WHO[t];
  $("lkBal").textContent=NODB?"시험 주소 · 입혀 보기만":!acct?"로그인하면 사고 장착할 수 있어요":SHOP.bal==null?"":"내 포인트 "+SHOP.bal.toLocaleString()+"P";
  b.hidden=false;var can=acct&&!NODB&&!SHOP.busy;
  if(s.st==="eq"){b.textContent="장착 중";b.disabled=true;}
  else if(s.st==="own"){b.textContent="장착";b.disabled=!can;}
  else if(s.st==="buy"){var short=SHOP.bal!=null&&SHOP.bal<s.it.price;b.textContent=short?"포인트 부족 ("+s.it.price+"P)":SHOP.arm===s.it.id?"한 번 더 누르면 삽니다":"사기 "+s.it.price+"P";b.disabled=!can||short;}
  else{b.textContent=s.st==="rew"?s.txt:"개발중";b.disabled=true;}
}
var myLook="classic",myTrail="classic";
function lookMine(){myLook=SHOP.eq.robe||"classic";myTrail=SHOP.eq.trail||"classic";if(demo)demo.look=myLook;}
function lookNow(){myLook=SHOP.sel.robe||"classic";myTrail=SHOP.sel.trail||"classic";if(demo)demo.look=myLook;}
function lookPick(k){SHOP.sel[SHOP.tab]=k;SHOP.arm=null;lookNow();lookPaint();}
function lookAct(){
  var t=SHOP.tab,k=SHOP.sel[t],s=k&&shopState(t,k);if(!s||!acct||SHOP.busy)return;
  if(s.st==="buy"){
    if(SHOP.arm!==s.it.id){SHOP.arm=s.it.id;lookPaint();return;}
    SHOP.busy=true;SHOP.arm=null;lookPaint();
    rpc("buy_item",{item:s.it.id}).then(function(){SHOP.owned[s.it.id]=true;SND.sfx("click");return rpc("my_points",{});})
      .then(function(p){if(p&&typeof p.balance==="number")SHOP.bal=p.balance;},function(e){say("사지 못했어요. "+(e&&e.message||""));})
      .then(function(){SHOP.busy=false;lookPaint();});
  }else if(s.st==="own"){
    SHOP.busy=true;lookPaint();
    rpc("g3_equip_set",{p_slot:CAT[t].kind,p_item:s.def?null:s.it.id}).then(function(){SHOP.eq[t]=k;(LK[acct.uid]=LK[acct.uid]||{})[t]=k;SND.sfx("click");},function(e){say("장착하지 못했어요. "+(e&&e.message||""));})
      .then(function(){SHOP.busy=false;lookPaint();});
  }
}
function lookOpen(){
  if(locked()||!V.ready())return;
  SHOP.sel=Object.assign({},SHOP.eq);SHOP.arm=null;show("look");lookNow();lookPaint();V.setPad(56,$("look").querySelector(".lkSheet").offsetHeight+8);
  shopLoad().then(function(){if(!$("look").hidden){SHOP.sel=Object.assign({},SHOP.eq,SHOP.sel);lookNow();lookPaint();}});
}
function lookClose(){lookMine();show("home");fitPad();}

/* ───── 소리·버튼 ───── */
function sndLabel(){var t=SND.label();$("bSnd").textContent=t;$("bSnd0").textContent=t;}
function on(id,ev,f){$(id).addEventListener(ev,f);}
function soloOpen(){
  if(locked()) return;
  $("mTitle").textContent="혼자 하기";
  $("mBody").innerHTML=MM.profHTML()+'<h2>고양이 고르기</h2>'+heroBtns(solo.hk,"shk")+'<h2>맵</h2>'+MM.mapCards(solo.map,"smap")+
    '<h2>버틸 시간</h2><div class="seg">'+[5,10].map(function(m){return '<button data-smin="'+m+'"'+(solo.min===m?' class="on"':'')+'>'+MINN[m]+'</button>';}).join("")+'</div>'+
    '<h2>난이도</h2><div class="seg">'+[1,2,3].map(function(l){return '<button data-slv="'+l+'"'+(solo.lv===l?' class="on"':'')+'>'+LVN[l]+'</button>';}).join("")+'</div>';
  $("mBtns").innerHTML='<button class="btn pri" id="mSolo">시작</button><button class="btn ghost" id="mClose">닫기</button>';$("modal").hidden=false;
}
on("bSolo","click",soloOpen);on("bMake","click",startRoom);
on("bJoin","click",function(){joinRoom($("code").value);});
on("rooms","click",function(e){var b=e.target.closest("[data-code]");if(b){if(b.dataset.w==="1")N.wantWatch=1;joinRoom(b.dataset.code);}});
on("bLeave","click",leave);
on("bQuit","click",function(){if(G&&G.phase==="play"&&myPi()>=0&&!confirm("판에서 나갈까요?"))return;leave();});
on("bPause","click",togglePause);
on("bStart","click",function(e){assetWait(e.currentTarget,function(){if(room)room.act({t:"start"});});});
on("bBot","click",function(){room.act({t:"bot+"});});
on("rPlayers","click",function(e){var b=e.target.closest("[data-del]");if(b)room.act({t:"bot-",id:b.dataset.del});});
on("rPlayers","change",function(e){var s=e.target.closest("[data-bot]");if(s)room.act({t:"hero",id:s.dataset.bot,hk:+s.value});});
on("oHero","click",function(e){var b=e.target.closest("[data-hk]");if(!b)return;if(b.getAttribute("aria-disabled")){say(MM.catLock(+b.dataset.hk));return;}store("mage-hero",b.dataset.hk);room.act({t:"hero",hk:+b.dataset.hk});});
on("oMap","click",function(e){var b=e.target.closest("[data-map]");if(!b)return;if(b.getAttribute("aria-disabled")){say(MM.mapLock(+b.dataset.map));return;}store("mage-map",b.dataset.map);room.act({t:"opts",map:+b.dataset.map});});
on("oFF","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",ff:b.dataset.v==="1"});});
on("bMix","click",function(){$("mixP").hidden?mixOpen():mixClose();});on("mixX","click",mixClose);
on("mixB","click",function(e){var b=e.target.closest("[data-mix]");if(b)mixDo(+b.dataset.mix);});
on("bDex","click",dexOpen);on("bDex0","click",dexOpen);on("dexX","click",dexClose);on("bMap","click",mapToggle);on("mapX","click",mapToggle);
on("pauseGo","click",togglePause);on("pauseQuit","click",function(){togglePause();leave();});
on("bPing","click",function(){$("pingW").hidden=!$("pingW").hidden;});
on("pingW","click",function(e){var b=e.target.closest("[data-p]");if(b){sendPing(b.dataset.p);$("pingW").hidden=true;}});
on("storyT","toggle",function(){store("mage-story",$("storyT").open?"1":"0");});
on("oMin","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",min:+b.dataset.v});});
on("oLv","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",lv:+b.dataset.v});});
on("oPub","change",function(e){room.act({t:"opts",pub:e.target.checked});});
on("cList","click",function(e){var b=e.target.closest("button");if(!b)return;if(b.dataset.back){swapFor=null;swapBack=true;SND.sfx("click");tipHide();}else if(b.dataset.drop)pickCard(swapFor,b.dataset.drop);else if(b.dataset.card)pickCard(b.dataset.card);});
on("bCopy","click",function(){
  var u=location.origin+location.pathname+location.search+"#"+G.code;
  if(navigator.clipboard) navigator.clipboard.writeText(u).then(function(){say("초대 링크를 복사했습니다.");},function(){say(u);}); else say(u);
});
on("bRec","click",recOpen);
on("bLook","click",lookOpen);
on("lkBack","click",lookClose);
$("lkList").addEventListener("click",function(e){var b=e.target.closest("button");if(b)lookPick(b.dataset.k);});
$("lkTabs").addEventListener("click",function(e){var b=e.target.closest("button");if(b&&CAT[b.dataset.t]){SHOP.tab=b.dataset.t;SHOP.arm=null;lookPaint();}});
on("lkAct","click",lookAct);
on("mBody","click",function(e){
  if(e.target.closest("#mDex")){$("modal").hidden=true;dexOpen();return;}
  var b=e.target.closest("[data-shk],[data-smin],[data-slv],[data-smap]");if(!b)return;
  if(b.getAttribute("aria-disabled")){say(b.dataset.shk!=null?MM.catLock(+b.dataset.shk):MM.mapLock(+b.dataset.smap));return;}
  if(b.dataset.smap!=null){solo.map=mp(b.dataset.smap);store("mage-map",solo.map);}
  if(b.dataset.shk!=null){solo.hk=hk(b.dataset.shk);store("mage-hero",solo.hk);}
  if(b.dataset.smin)solo.min=+b.dataset.smin;
  if(b.dataset.slv)solo.lv=+b.dataset.slv;
  var sc=$("mBody").scrollTop;soloOpen();$("mBody").scrollTop=sc;
});
on("mBtns","click",function(e){
  var id=e.target.id;
  if(id==="mClose"){$("modal").hidden=true;}
  else if(id==="mAgain"){room.act({t:"again"});if(G&&G.solo)setTimeout(function(){if(room&&G&&G.phase==="lobby")room.act({t:"start"});},50);}
  else if(id==="mLeave"){leave();}
  else if(id==="mSolo"){assetWait(e.target,function(){$("modal").hidden=true;startSolo();});}
});
function sndNext(){SND.setMode(SND.mode()+1);sndLabel();SND.sfx("click");}
on("bSnd","click",sndNext);on("bSnd0","click",sndNext);
on("nick","change",function(){store("g3-name",myName());});

/* 겉모습: 지금은 내 화면에서만 입혀 보기(상점 공개 전) */
/* 3D 화면에 넘길 때: 새 몹·고양이는 그림이 올 때까지 비슷한 옛 모양으로(진짜 종류는 kk·cat 에 같이 줌) */
var faceA=[],faceT=[];
var VK={a:"a",j:"a",j2:"a",p:"a",k:"a",b:"b",f:"b",w:"b",h:"b",g:"b",c:"c",d:"c",x:"c",m:"c",s:"c",e:"e",z1:"z",z2:"z",z3:"z",z4:"z"},vNew=null;
/* 적 공격 첫 경고: 그런 몹(또는 우두머리)이 내 곁 화면에 처음 보일 때 한 번만. 기기에 기억(mage-warn) */
var warnSeen=null;
function warnCheck(st,mi){
  if(!L||!MS||!MS.WARN||!st.E||!st.H)return;var h=st.H[mi];if(!h||h.gone)return;
  if(!warnSeen){try{warnSeen=JSON.parse(store("mage-warn")||"{}")||{};}catch(e){warnSeen={};}}
  for(var i=0;i<st.E.length;i++){var e=st.E[i],k=e.k;if(!MS.WARN[k]||warnSeen[k])continue;
    if(Math.abs(e.x-h.x)<10&&Math.abs(e.y-h.y)<7){var first=!Object.keys(warnSeen).length;warnSeen[k]=1;store("mage-warn",JSON.stringify(warnSeen));
      var mine=G&&G.g&&G.g.P[myPi()]?G.g.P[myPi()].hero:0;talk({lines:MS.warnLines(k,mine,first)});return;}}
}
var _show=V.show;V.show=function(st,mi){
  if(vNew==null)vNew=!!V.KINDS;
  try{warnCheck(st,mi);}catch(e){}          /* 노트북 쪽 view 가 새 종류를 알면 V.KINDS 를 둠 */
  var o={t:st.t,map:st.map||0,O:st.O,X:st.X,EB:st.EB||[],W:st.W||[],BM:(st.BM||[]).map(function(q){return {s:q.s,x:q.x,y:q.y,a:q.a,len:q.len,w:q.w,life:q.life,max:q.max,sp:q.sp,cone:q.cone};})};
  o.H=st.H.map(function(h,s){var c=h.cat!=null?h.cat:(G&&G.g&&L?G.g.P[s].hero:s),q=Object.assign({},h);q.cat=c;q.cl=(CATS[c]||CATS[0]).look;q.hk=vNew?c:0;q.look=lookOf(s,mi,"robe");q.tr=lookOf(s,mi,"trail");
    /* 보는 방향은 화면에서만 부드럽게 돌림 */
    var a=Math.atan2(h.fy||0,h.fx||1),pa=faceA[s];if(pa==null||Math.abs(st.t-(faceT[s]||0))>1)pa=a;
    var da=Math.atan2(Math.sin(a-pa),Math.cos(a-pa)),dt_=Math.max(0,Math.min(.1,st.t-(faceT[s]||st.t)));pa+=da*Math.min(1,dt_*12);faceA[s]=pa;faceT[s]=st.t;
    q.fx=Math.cos(pa);q.fy=Math.sin(pa);return q;});
  o.E=vNew?st.E:st.E.map(function(e){return {id:e.id,k:VK[e.k]||"a",kk:e.k,x:e.x,y:e.y,hf:e.hf,shy:e.shy,frz:e.frz,bn:e.bn||e.burnT>0,ps:e.ps||e.poisT>0};});
  var fxOn=!!(window.MFX&&MFX.ok&&MFX.ok());   /* 마법 모양은 spellfx.js 가 그림(view 는 건너뜀) */
  if(fxOn){o.O2=o.O;o.O=[];}
  o.B=st.B.map(function(b){var v=b.v||(K.SP[b.k]||{}).v||"bolt";return {hide:fxOn,k:vNew?b.k:v,v:v,sp:b.k,x:b.x,y:b.y,vx:b.vx,vy:b.vy,c:K.spellColor(b.k),s:Math.min(2.2,b.size||1)};});
  var zn={};st.Z.forEach(function(z){zn[z.sp]=(zn[z.sp]||0)+1;});   /* 겹쳐 쌓이는 장판은 개수만큼 옅게(하얗게 번지지 않게) */
  /* 블랙홀·시계·마법 탑·지뢰는 spellfx.js 가 따로 그림(view 의 둥근 장판에서 뺌) */
  var ZSP={vortex:1,clock:1,sentry:1,mine:1};o.ZS=fxOn?st.Z.filter(function(z){return ZSP[(K.SP[z.sp]||{}).t];}):[];
  o.Z=st.Z.filter(function(z){return !fxOn||(!ZSP[(K.SP[z.sp]||{}).t]&&!(MFX.has&&MFX.has(z.sp)));}).map(function(z){return {x:z.x,y:z.y,r:z.r,life:z.life,max:z.max,sp:z.sp,c:dimC(K.spellColor(z.sp),fxOn?.55*Math.min(1,2.5/zn[z.sp]):1)};});
  var me_=o.H[mi]||o.H[0];
  if(me_){o.P=K.props(o.map,me_.x,me_.y,22);o.TR=K.terrain?K.terrain(o.map,me_.x,me_.y,26):[];o.PL=placesNow(o.map,me_);}
  if(window.MFX)MFX.draw(o,mi);
  _show(o,mi);
};
function dimC(h,k){if(k>=1||!/^#[0-9a-f]{6}$/i.test(h))return h;var n=parseInt(h.slice(1),16),f=function(v){return ("0"+Math.round(v*k).toString(16)).slice(-2);};return "#"+f(n>>16)+f((n>>8)&255)+f(n&255);}
function placesNow(map,me_){
  var P=L&&L.PL?L.PL:(demoPL[map]||(demoPL[map]=K.places(map,1)));
  var got=L?(L.R?L.R.got:(L.got||{})):{};
  if(L){P.forEach(function(p){if(!L.seen[p.id]&&Math.hypot(p.x-me_.x,p.y-me_.y)<16)L.seen[p.id]=1;});}
  return P.map(function(p){return {id:p.id,k:p.k,x:p.x,y:p.y,r:p.r,door:p.door,it:p.it,rel:p.rel,got:!!got[p.id]};});
}
var demoPL={};
/* 지형지물 그리기(지도·작은 지도): 물 파랑, 담·바위 회갈색, 다리 나무색, 덤불·언덕 초록 옅게, 흙길 */
var TRCOL={water:"#3d72b0",wall:"#8f8070",bridge:"#b08a58",slow:"rgba(96,150,80,.55)",fast:"rgba(170,140,96,.55)",deco:"#9a9aa8"};
function trPaint(x,p,cx,cy,sc){var T=K.TRK[p.k],s=p.s||1;x.fillStyle=TRCOL[T.fx]||"#888";
  if(T.sh==="c"){x.beginPath();x.arc(cx,cy,Math.max(1.2,T.r*s*sc),0,7);x.fill();return;}
  x.save();x.translate(cx,cy);x.rotate(-p.a);var l=T.l*s*sc,w=Math.max(1.2,T.w*s*sc);x.fillRect(-l/2,-w/2,l,w);x.restore();}
function trOrder(a){var o={slow:0,fast:1,water:2,deco:3,wall:4,bridge:5};return a.slice().sort(function(p,q){return o[K.TRK[p.k].fx]-o[K.TRK[q.k].fx];});}
/* ───── 지도(M) ───── */
function mapToggle(){var on=$("mapP").hidden;$("mapP").hidden=!on;if(on)mapDraw();if(L&&G&&G.solo)L.dex=on;}
function mapDraw(){
  if($("mapP").hidden||!L||!L.st)return;
  var cv=$("mapC"),W=Math.min(innerWidth-40,innerHeight-120,520);cv.width=cv.height=W;
  var x=cv.getContext("2d"),H=K.MAPHALF,sc=W/(2*H),X=function(v){return W/2+v*sc;},Y=function(v){return W/2-v*sc;},st=L.st,map=G.g.map||0;
  x.fillStyle=["#2a2140","#1f2a26","#1e2433","#2a2230"][map];x.fillRect(0,0,W,W);x.strokeStyle="rgba(255,255,255,.35)";x.lineWidth=2;x.strokeRect(1,1,W-2,W-2);
  if(K.terrAll)trOrder(K.terrAll(map)).forEach(function(p){trPaint(x,p,X(p.x),Y(p.y),sc);});
  var lm=K.landmark(map);x.fillStyle="#ffcf7a";x.beginPath();x.arc(X(lm.x),Y(lm.y),6,0,7);x.fill();
  (L.PL||[]).forEach(function(p){var seen=L.seen[p.id],got=(L.R?L.R.got:L.got||{})[p.id];x.strokeStyle=seen?"#d8c8ff":"rgba(216,200,255,.35)";x.lineWidth=2;x.beginPath();x.arc(X(p.x),Y(p.y),Math.max(4,p.r*sc),0,7);x.stroke();
    if(seen&&!got){x.font="14px sans-serif";x.textAlign="center";x.fillText({chest:"🎁",page:"📜",relic:"🔮",pile:"🍬"}[p.it]||"?",X(p.x),Y(p.y)+5);}});
  pings.forEach(function(g){x.font="16px sans-serif";x.textAlign="center";x.fillText(PING[g.p].e,X(g.x),Y(g.y)-6);});
  st.H.forEach(function(h,s){if(h.gone)return;x.fillStyle=h.down?"#888":V.COLS[s];x.beginPath();x.arc(X(h.x),Y(h.y),s===myPi()?6:5,0,7);x.fill();x.strokeStyle="#fff";x.lineWidth=1.5;x.stroke();});
}
/* ───── 핑(같이 하기): 내 자리에 표시 + 모두에게 알림. 너무 잦으면 막음 ───── */
var PING={here:{e:"🐾",t:"이쪽이야"},nogo:{e:"😾",t:"오지마"},help:{e:"😿",t:"도와줘"},danger:{e:"⚠️",t:"위험!"},item:{e:"🍬",t:"아이템 발견"},gather:{e:"🎩",t:"모여!"}};
var pings=[],pingLog=[];
function sendPing(k){
  if(!L||!L.st||!PING[k])return;var mine=myPi(),h=L.st.H[mine];if(!h)return;
  var now=performance.now();pingLog=pingLog.filter(function(t){return now-t<10000;});
  if(pingLog.length>=4||now-(pingLog[pingLog.length-1]||0)<1200){say("핑은 잠깐 쉬었다 보내요");return;}
  pingLog.push(now);var p={t:"rt",g:L.gid,k:"ping",f:me,s:mine,p:k,x:r1(h.x),y:r1(h.y)};rtSend(p);gotPing(p);
}
function gotPing(p){
  if(!PING[p.p]||!G||!G.g||!G.g.P[p.s])return;
  pings.push({p:p.p,x:+p.x,y:+p.y,s:p.s,at:performance.now()});if(pings.length>8)pings.shift();
  toast(G.g.P[p.s].name+": "+PING[p.p].e+" "+PING[p.p].t,"",1800);SND.sfx("click");
  if(window.MFX)MFX.ping(p.p,+p.x,+p.y,V.COLS[p.s]);
}

/* ───── 시작 ───── */
solo.hk=myHero();solo.map=myMap();
if(MS){$("storyT").querySelector("p").textContent=MS.LOBBY;if(store("mage-story")==="0")$("storyT").open=false;}
$("nick").value=clean(Q.get("name")||store("g3-name")||("손님"+Math.floor(100+Math.random()*900)));
function fitPad(){if(!$("look").hidden)return;var pl=!$("play").hidden,h=pl?$("hud").getBoundingClientRect().height+4:16,f=pl?60:8;document.body.style.setProperty("--hudh",Math.round(h)+"px");V.setPad(Math.round(h),Math.round(f));}
window.G3CHAT.init({cid:me,name:myName,say:say});
N.account().then(function(a){MM.init(a,NODB).then(function(){solo.hk=myHero();solo.map=myMap();if(G&&G.phase==="lobby")paint();});if(!a)return;acct=a;myLookLoad();if(room&&G&&G.phase==="lobby")room.act({t:"hello",name:clean(a.name),u:a.uid});$("nick").value=clean(a.name);$("nick").disabled=true;$("nick").title="로그인한 계정의 별명입니다";});
SND.play(GAME);sndLabel();
/* 3D 모델 받기 기다리기: view.js 가 고양이·몹 모델(glb)을 받는 동안 첫 화면 3D 를 가립니다(옛 모양이 잠깐 보였다 바뀌지 않게).
   고르기·대기실은 바로 쓸 수 있고, 판을 시작하는 단추(혼자 하기 "시작", 방장 "시작")만 다 받을 때까지 기다렸다가 저절로 시작합니다.
   view.js 에 MV.loaded() 가 있으면 그것으로 판단(진행률 MV.progress() 표시, 끊기면 view.js 의 late 가 풀어 줌, 70초 안전장치). 없으면 예전 방식: 브라우저 자원 기록으로 셉니다: 게임에 쓰는 15개(고양이 8 + 몹·소품 7, 예전 cat·owl·fox 는 빼고) 다 오거나,
   첫 파일 뒤 2.5초 동안 새 파일이 없거나, 15초가 지나면 엽니다. */
var ASSET={ok:/[?&]noassets/.test(location.search)||!window.performance||!performance.getEntriesByType,t0:performance.now(),last:0,n:0};
function assetDone(){ASSET.ok=true;setTimeout(function(){document.body.classList.remove("mgload");$("mgLoad").hidden=true;
  var w=ASSET.wait;ASSET.wait=null;if(w){w.b.classList.remove("mgWait");w.b.innerHTML=w.h;w.f();}},250);}
function assetProg(){var p=V.progress&&V.progress();if(!p||!p.total)return;var t=Math.round(100*p.done/p.total)+"%";
  $("mgLoad").lastChild.textContent="모델을 받는 중이에요("+t+"). 고양이를 고르는 동안 마저 받아요.";
  if(ASSET.wait)ASSET.wait.b.lastChild.textContent="받는 중 "+t+"… 곧 시작";}
function assetWait(b,f){
  if(ASSET.ok){f();return;}
  if(ASSET.wait){if(ASSET.wait.b!==b){ASSET.wait.b.classList.remove("mgWait");ASSET.wait.b.innerHTML=ASSET.wait.h;}else return;}
  ASSET.wait={b:b,f:f,h:b.innerHTML};b.classList.add("mgWait");b.innerHTML='<span class="mgSpin"></span>받는 중… 곧 시작';
}
function assetPoll(){
  if(ASSET.ok)return;var now=performance.now(),n=0;
  if(V.loaded){if(V.loaded()||now-ASSET.t0>70000)assetDone();else{assetProg();setTimeout(assetPoll,200);}return;}   /* 새 view.js: 받을 파일 수를 view 가 셈 */
  performance.getEntriesByType("resource").forEach(function(e){if(/\/assets\/mage\/3d\/[^/]+\.glb/.test(e.name)&&!/\/(cat|owl|fox)\.glb/.test(e.name))n++;});
  if(n!==ASSET.n){ASSET.n=n;ASSET.last=now;}
  if(n>=15||(n>0&&now-ASSET.last>2500)||now-ASSET.t0>15000)assetDone();else setTimeout(assetPoll,200);
}
if(!ASSET.ok){try{performance.setResourceTimingBufferSize(600);}catch(e){}document.body.classList.add("mgload");$("mgLoad").hidden=false;assetPoll();}
V.init($("cv")).then(function(){fitPad();demoOn();paint();},function(){say("3D 도구를 받지 못했습니다. 인터넷을 확인하고 새로고침해 주세요.");});
window.addEventListener("resize",function(){setTimeout(fitPad,50);});
new MutationObserver(function(){fitPad();}).observe($("play"),{attributes:true,attributeFilter:["hidden"]});
if(Q.has("debug")) window.__g3={mix:mixDo,mixOpen:mixOpen,state:function(){return G;},room:function(){return room;},L:function(){return L;},me:me,inp:inp,pick:pickCard,pause:togglePause,ping:sendPing,map:mapToggle,dex:dexOpen,talk:talk};
var h0=location.hash.replace("#","");
if(h0.length===5&&!NODB&&window.G3PVLOCK){window.addEventListener("g3pvopen",function(){if(!room)joinRoom(h0);});startWatch();}
else if(h0.length===5&&(!NODB||N.MODE==="bc")) joinRoom(h0); else startWatch();
window.addEventListener("g3deco",function(){try{paint();}catch(e){}});
})();
