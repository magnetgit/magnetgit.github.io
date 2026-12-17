/* 원카드 3D: 방 규칙(방장 쪽)과 화면 연결. 놀이 규칙은 engine.js, 카드 그림은 cards.js, 3D 는 view.js, 손패 가리기는 seal.js
   기록·업적·꾸미기는 지금 라운지 원카드와 같은 서버 자리(oc_reports, oc_practice, claim_achievements, items cback/cface, equip_item)를 씁니다. */
(function(){
"use strict";
var O=window.OC,N=window.G3NET,Q=N.Q,me=N.cid(),OV=window.OV,SEAL=window.G3SEAL,SND=window.G3SND;
var BOTN={1:["토끼봇","거북봇","다람봇"],2:["여우봇","너구리봇","수달봇"],3:["호랑봇","독수리봇","상어봇"]},LVN={1:"쉬움",2:"보통",3:"어려움"},LVK={1:"easy",2:"normal",3:"hard"};
var TURN_MS=+Q.get("turn")||30000,NODB=Q.has("nodb"),MAXP=8,SPEED=+Q.get("speed")||1;
var acct=null,room=null,G=null,E=null,watch=null,msgT=0,toastT=0,sel=null,sortM="suit",myHand=[],myGid=null,sheetFor=null,tut=null;
var vg=null,vn=0,sent=null,watchSeen={};
var $=function(id){return document.getElementById(id);};
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function clean(s){return String(s||"").replace(/[<>\u0000-\u001f]/g,"").trim().slice(0,10)||"손님";}
function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null;}}
function myName(){return clean($("nick").value);}
function say(t,ms){var m=$("msg");m.textContent=t;m.hidden=false;clearTimeout(msgT);msgT=setTimeout(function(){m.hidden=true;},ms||2600);}
function isBotId(id){return /^bot\d+$/.test(id);}
function pl(id){if(!G)return null;for(var i=0;i<G.players.length;i++)if(G.players[i].id===id)return G.players[i];return null;}
function nm(id){var p=pl(id);return p?p.name:(G&&G.s&&G.s.names&&G.s.names[id])||"?";}

/* ───── 방장 쪽 ───── */
var absent={},plan={},reb=null,needPub=false;
function uidOk(u){return typeof u==="string"&&/^[0-9a-f-]{36}$/.test(u)?u:null;}
function newRoomState(){return {v:1,host:me,code:"",pub:true,phase:"lobby",players:[{id:me,name:myName(),bot:0,u:acct?acct.uid:null,pk:SEAL.pub()}],bn:0};}
/* 판이 바뀐 뒤: 모두가 보는 판(s), 각자 가린 손패(hx), 끝났으면 결과 */
function animMs(ev,from){
  var ms=0;ev.forEach(function(e){if(e.i<=from)return;
    ms+=e.k==="play"?480:e.k==="draw"||e.k==="take"||e.k==="catch"||e.k==="nocall"?320+Math.min(e.n||1,8)*(e.n>8?60:110):e.k==="shuffle"?900:e.k==="bust"?950:e.k==="call"?300:0;});
  return ms;
}
function sync(G,now){
  E.seq++;var lastEn=G.s?G.s.en:0;
  G.s=O.pub(E);G.s.names=E.names;
  G.next=now+animMs(E.ev,lastEn)*SPEED;
  G.hk=SEAL.pub();G.hx={};
  E.order.forEach(function(id){
    if(id===me||isBotId(id)) return;
    var p=pl(id);if(!p||!p.pk||!SEAL.has(p.pk)) return;
    var x=SEAL.seal(p.pk,G.gid+":"+E.seq,E.hands[id].join(","));if(x)G.hx[id]=x;
  });
  if(E.over&&G.phase!=="over"){
    G.phase="over";
    G.fin=O.final(E).map(function(f){var p=pl(f.id);if(p&&p.u)f.u=p.u;if(p&&p.bot)f.bot=p.bot;return f;});
  }
  if(G.solo) saveSolo(); else saveEng();
}
function missingHands(){
  if(!E||!G||G.phase!=="play") return false;
  return E.order.some(function(id){var p=pl(id);return id!==me&&p&&!p.bot&&p.pk&&SEAL.has(p.pk)&&!(G.hx&&G.hx[id]);});
}
function reduce(G,from,a){
  var host=from===G.host,i,now=Date.now(),err;
  switch(a.t){
    case "hello":
      for(i=0;i<G.players.length;i++) if(G.players[i].id===from){ if(G.phase==="lobby"){G.players[i].name=clean(a.name);G.players[i].u=uidOk(a.u);} return true; }
      if(G.phase!=="lobby"||G.players.length>=MAXP) return false;
      G.players.push({id:from,name:clean(a.name),bot:0,u:uidOk(a.u)}); return true;
    case "pk":
      var p=pl(from);if(!p||typeof a.pk!=="string"||a.pk.length>200) return false;
      if(p.pk===a.pk) return false;
      p.pk=a.pk;if(G.hx)delete G.hx[from];   /* 새로고침해서 열쇠가 바뀐 사람: 예전 열쇠로 가린 손패는 못 여니 새로 가려 보냄 */
      SEAL.derive(a.pk,function(){needPub=true;});return true;
    case "leave":
      if(G.phase==="lobby"){G.players=G.players.filter(function(p){return p.id!==from;});return true;}
      if(G.phase==="play"&&E&&E.gid===G.gid&&O.remove(E,from,now)){sync(G,now);return true;}
      return false;
    case "pub":
      if(!host||G.phase!=="lobby") return false;
      G.pub=!!a.v;return true;
    case "bot+":
      if(!host||G.phase!=="lobby"||G.players.length>=MAXP) return false;
      G.bn=(G.bn||0)+1;var lv=a.lv===1||a.lv===3?a.lv:2;
      G.players.push({id:"bot"+G.bn,name:BOTN[lv][(G.bn-1)%3]+(G.bn>3?G.bn:""),bot:lv});return true;
    case "bot-":
      if(!host||G.phase!=="lobby") return false;
      G.players=G.players.filter(function(p){return !(p.bot&&p.id===a.id);});return true;
    case "botlv":
      if(!host||G.phase!=="lobby") return false;
      for(i=0;i<G.players.length;i++) if(G.players[i].bot&&G.players[i].id===a.id){var l=a.lv===1?1:a.lv===3?3:2;G.players[i].bot=l;G.players[i].name=BOTN[l][(+a.id.slice(3)-1)%3];}
      return true;
    case "start":
      if(!host||G.phase!=="lobby"||G.players.length<2) return false;
      G.gid=String(Math.floor(now/100));
      E=O.newGame(G.players.map(function(p){return {id:p.id,name:p.name};}),now);E.gid=G.gid;
      G.phase="play";G.fin=null;G.s=null;absent={};plan={};sync(G,now);G.next=now+1400;return true;
    case "play": case "draw": case "call": case "catch":
      if(G.phase!=="play"||!E||a.gid!==G.gid||E.gid!==G.gid) return false;
      var b={k:a.t};
      if(a.t==="play"){if(!O.validCard(a.c))return false;b.c=a.c;b.s=O.SUITS.indexOf(a.s)>=0?a.s:undefined;}
      if(a.t==="catch") b.t=String(a.tg||"");
      if(typeof a.r==="number"&&a.r>=0&&a.r<600000) b.r=a.r;
      if((a.t==="play"||a.t==="draw")&&a.seq!==E.seq) return false;     /* 같은 동작이 두 번 오면 무시 */
      err=O.act(E,from,b,now);
      if(err){if(err!=="x"&&from===me)say(err);return false;}
      delete absent[from];sync(G,now);return true;
    case "myhand":                              /* 새 방장에게 내 손패 알려 주기 */
      var q=pl(from);if(!q||!q.pk||typeof a.x!=="string") return false;
      /* 방장이 새로고침한 뒤에는 그 사람 열쇠를 아직 모를 수 있음: 열쇠를 만든 뒤 다시 받음 */
      if(!SEAL.has(q.pk)){SEAL.derive(q.pk,function(){if(room&&room.G===G&&room.isHost())room._apply(from,a);});return false;}
      var txt=SEAL.open(q.pk,"reb:"+a.gid,a.x);if(txt===null) return false;
      var cs=txt?txt.split(","):[];if(!cs.every(O.validCard)) return false;
      if(reb&&a.gid===reb.gid){reb.known[from]=cs;return false;}
      /* 판을 다시 세울 때 자리에 없어서 손패를 몰랐던 사람: 돌아와서 알려 준 원래 카드로 바꿔 줌 */
      if(G.need&&G.need[from]&&E&&E.gid===a.gid&&G.phase==="play"){fixHand(E,from,cs,G.need);delete G.need[from];if(!Object.keys(G.need).length)G.need=null;sync(G,now);return true;}
      return false;
    case "again":
      if(!host||G.phase!=="over") return false;
      G.phase="lobby";G.s=null;G.hx=null;G.fin=null;E=null;return true;
  }
  return false;
}
function rnd(a){return a[0]+Math.random()*(a[1]-a[0]);}
function lvOf(id){var p=pl(id);return p&&p.bot||2;}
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
  if(!E||E.gid!==G.gid) return rebuildTick(G,ctx);
  if(needPub){needPub=false;if(missingHands()){var en=E.seq;sync(G,now);G.next=Math.max(G.next,now);return true;}}
  var acted=false;
  /* 잡기 기다림이 끝남 */
  if(E.pend&&now>=E.pend.due){if(O.catchDue(E,now))acted=true;else E.pend=null;}
  if(!acted&&now>=G.next){
    var w=E.watch,cur=O.cur(E),cp=pl(cur);
    /* 사람이 라스트 카드를 안 외치고 있으면 가장 빠른 봇이 잡음 */
    if(w&&!isBotId(w.cid)&&!E.pend){
      var bs=E.order.filter(function(c){return isBotId(c)&&!E.out[c];}).sort(function(a,b){return O.BOTLV[lvOf(a)].catchAt-O.BOTLV[lvOf(b)].catchAt;});
      if(bs.length){var key="c"+w.at;if(!plan[key])plan[key]=Math.max(now,G.next)+O.BOTLV[lvOf(bs[0])].catchAt*(tut?1.6:1)+Math.random()*700;
        if(now>=plan[key]&&!O.act(E,bs[0],{k:"catch",t:w.cid,r:now-w.at},now))acted=true;}
    }
    if(!acted&&isBotId(cur)){
      var L=O.BOTLV[lvOf(cur)],h=E.hands[cur],k2="b"+E.en+":"+cur;
      if(!plan[k2]){
        var wantCall=h.length===2&&!E.called[cur]&&O.legalOf(O.st(E),h).length&&Math.random()>=L.forget;
        plan[k2]={at:now+rnd(wantCall?L.call:L.think)*(tut?1.5:1),call:wantCall};
      }
      if(now>=plan[k2].at){var r=O.act(E,cur,plan[k2].call?{k:"call"}:O.bot(E,cur,lvOf(cur)),now);if(!r)acted=true;else if(plan[k2].call){plan[k2].call=false;}}
    }else if(!acted&&cp&&!cp.bot&&!ctx.solo){
      /* 사람: 30초가 지나거나, 자리를 비운 지 8초가 지나면 자동으로 한 장 가져옴 */
      var here=!!ctx.present[cur];
      if(here) delete absent[cur]; else if(!absent[cur]) absent[cur]=now;
      var start=Math.max(E.turnAt,G.next);
      if(now-start>TURN_MS+1500||(!here&&now-absent[cur]>8000)){if(!O.act(E,cur,{k:"draw"},now))acted=true;}
    }
  }
  if(acted){sync(G,now);for(var k in plan)if(k.charAt(0)==="b"&&+k.slice(1).split(":")[0]<E.en-40)delete plan[k];return true;}
  return false;
}
/* 방장이 바뀐 뒤: 모두에게 손패를 받아 판을 다시 세움(모르는 카드는 남은 카드를 섞어 채움) */
function rebuildTick(G,ctx){
  var now=ctx.now;
  if(!reb||reb.gid!==G.gid){
    /* 방장이 새로고침했으면 이 기기에 적어 둔 판을 그대로 이어감(모두의 손패·덱 그대로) */
    var old=loadEng();
    if(old){E=old;E.gid=G.gid;E.turnAt=now;E.pend=null;reb=null;G.reb=null;G.need=null;plan={};sync(G,now);G.next=now+600;return true;}
    var mh=myGid===G.gid?myHand:loadHand();
    reb={gid:G.gid,at:now,known:{}};if(mh)reb.known[me]=mh.slice();G.hk=SEAL.pub();G.reb=G.gid;return true;
  }
  var need=G.s.order.filter(function(id){var p=pl(id);return p&&!p.bot&&!G.s.out[id]&&id!==me&&ctx.present[id];});
  var got=need.every(function(id){return reb.known[id];});
  if(!got&&now-reb.at<5000) return false;
  /* 손패를 못 받은 사람은 일단 남은 카드로 채우고, 돌아와서 원래 손패를 알려 주면 바꿔 줌(G.need) */
  var fill={},nf=0;G.s.order.forEach(function(id){var p=pl(id);if(p&&!p.bot&&!G.s.out[id]&&id!==me&&!reb.known[id]){fill[id]=1;nf++;}});
  E=O.rebuild(G.s,G.s.names||{},reb.known,now);E.gid=G.gid;reb=null;G.reb=null;G.need=nf?fill:null;plan={};sync(G,now);return true;
}
/* 돌아온 사람의 원래 손패(T)로 바꿈. 그 카드가 덱·봇·아직 손패를 모르는 사람에게 가 있으면 서로 맞바꿈(같은 카드가 두 장이 되지 않게) */
function fixHand(E,id,T,need){
  var H=E.hands[id];if(!H||E.out[id]||T.length>H.length) return;
  var spare=H.filter(function(c){return T.indexOf(c)<0;});
  T.forEach(function(c){
    if(H.indexOf(c)>=0||!spare.length) return;
    var src=E.deck.indexOf(c)>=0?E.deck:null,o;
    if(!src) for(o in E.hands) if(o!==id&&(need[o]||isBotId(o))&&E.hands[o].indexOf(c)>=0){src=E.hands[o];break;}   /* 봇 손패도 다시 세울 때 임의로 채운 것 */
    if(!src) return;
    var x=spare.pop();src[src.indexOf(c)]=x;H[H.indexOf(x)]=c;
  });
}
/* 재접속해도 손패가 그대로: 방장은 판(E)을, 모두는 내 손패를 이 기기에 적어 둠(방 코드+판 번호가 같을 때만 씀) */
function readJ(k){try{return JSON.parse(store(k)||"null");}catch(e){return null;}}
function saveEng(){if(!G||G.solo||!G.code||!E||E.gid!==G.gid)return;try{store("oc3-eng-"+me,JSON.stringify({me:me,code:G.code,gid:G.gid,at:Date.now(),E:E}));}catch(e){}}
function loadEng(){
  var d=readJ("oc3-eng-"+me);
  if(!d||!d.E||!G||!G.s||d.me!==me||d.code!==G.code||d.gid!==G.gid||d.E.seq!==G.s.seq||Date.now()-d.at>6*3600e3) return null;
  return d.E;
}
function saveHand(){if(!G||G.solo||!G.code||myGid!==G.gid||(G.need&&G.need[me]))return;store("oc3-hand-"+me,JSON.stringify({me:me,code:G.code,gid:G.gid,h:myHand}));}
function loadHand(){
  var d=readJ("oc3-hand-"+me);
  if(!d||!G||G.solo||d.me!==me||d.code!==G.code||d.gid!==G.gid||!Array.isArray(d.h)||!d.h.every(O.validCard)) return null;
  return d.h.slice();
}
function hostStart(){if(room)room.act({t:"start"});}

/* ───── 사람 신고하기(버그 악용·비매너 등). 창과 서버 보내기는 g3kit/report.js ───── */
function canRep(id){var p=pl(id);return !!(window.G3REP&&G&&!G.solo&&id!==me&&!isBotId(id)&&!(p&&p.bot));}
function repOpen(id){
  if(!canRep(id)) return;
  var p=pl(id)||{},code=G.code,gid=G.gid,seq=G.s&&G.s.seq;
  window.G3REP.open({uid:p.u||null,cid:id,name:nm(id),ctx:function(){
    var a=["원카드 방 "+code+(gid?" · 판 "+gid+(seq?" #"+seq:""):"")+" · "+(G&&G.phase==="lobby"?"대기실":G&&G.phase==="over"?"판 끝남":"게임 중")];
    var c=window.G3CHAT&&window.G3CHAT.repCtx?window.G3CHAT.repCtx(p.u||null,id):"";if(c)a.push(c.replace(/^\S+ 방 [A-Z0-9]+\n?/,""));
    return a.join("\n");
  }});
}
if(window.G3REP) window.G3REP.say=function(t){say(t,3200);};

/* ───── 들어가기·나가기 ───── */
function makeRoom(){
  store("g3-name",myName());
  return new N.Room({game:"onecard",cid:me,name:myName(),uid:function(){return acct?acct.uid:null;},reduce:reduce,tick:tick,
    onState:function(g){G=g;onState();},
    onChat:function(p){window.G3CHAT.onRoomMsg(p);},
    onError:function(m){say(m);leave();}});
}
function stopWatch(){if(watch){watch.close();watch=null;}}
function locked(){if(window.G3PVLOCK){say("미리보기는 관리자 계정으로 로그인해야 열립니다.");return true;}return false;}
function startSolo(bots,lv,isTut){
  if(locked()) return;
  stopWatch();room=makeRoom();var s=newRoomState();s.pub=false;s.solo=true;
  for(var i=1;i<=bots;i++){s.bn=i;s.players.push({id:"bot"+i,name:BOTN[lv][(i-1)%3],bot:lv});}
  tut=isTut?{step:0,seen:{}}:null;
  room.solo_(s);window.G3CHAT.setRoom(null);
  if(isTut) room.act({t:"start"});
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
  if(G&&G.solo) store("oc3-solo","");
  window.G3CHAT.setRoom(null);
  G=null;E=null;vg=null;sent=null;sel=null;myGid=null;myHand=[];sheetFor=null;tut=null;reb=null;$("modal").hidden=true;$("suitPick").hidden=true;$("coach").hidden=true;
  if(location.hash) history.replaceState(null,"",location.pathname+location.search);
  homeDemo();paint();startWatch();
}
function startWatch(){
  if(NODB||watch) return;
  watch=N.watchRooms("onecard",me,function(list){
    var el=$("rooms");
    if(!list.length){el.innerHTML='<p class="dim">지금 열려 있는 방이 없습니다.</p>';return;}
    el.innerHTML=list.slice(0,12).map(function(r){var x='<button class="btn sm" data-code="'+esc(r.code)+'"><span>'+esc(r.name)+'의 방</span><span>'+(+r.n||0)+'/8 '+(r.st?"구경":"들어가기")+'</span></button>';return r.st?x:'<div class="rrow">'+x+'<button class="btn sm ghost rw" data-code="'+esc(r.code)+'" data-w="1">관전</button></div>';}).join("");
  });
}

/* ───── 내 손패 받기 ───── */
var pkSent=null,hostSeen=null,needAt=0;
function onState(){
  if(!G) return;
  /* 방장이 아니면 예전에 방장일 때 가졌던 판은 버림(다시 방장이 되면 낡은 판으로 이어 가지 않게) */
  if(G.host!==me&&!G.solo&&E) E=null;
  /* 방장: 사람들의 열쇠를 미리 만들어 둠(새로고침한 방장도 손패를 다시 가려 보낼 수 있게) */
  if(G.host===me&&!G.solo) G.players.forEach(function(p){if(p.pk&&p.id!==me&&!SEAL.has(p.pk))SEAL.derive(p.pk,function(){needPub=true;});});
  /* 방에 들어갔으면 내 공개 열쇠를 방장에게 */
  var mp=pl(me);
  if(room&&mp&&SEAL.pub()&&mp.pk!==SEAL.pub()&&pkSent!==G.host+G.v){pkSent=G.host+G.v;room.act({t:"pk",pk:SEAL.pub()});}
  if(G.hk&&G.host!==me&&!SEAL.has(G.hk)) SEAL.derive(G.hk,function(){if(G)onState();});
  /* 새로고침했으면 이 기기에 적어 둔 내 손패부터 보여 줌(방장이 새로 가려 보내면 그걸로 바뀜) */
  if(G.phase==="play"&&myGid!==G.gid){var sh=loadHand();if(sh){myHand=sh;myGid=G.gid;}}
  /* 새 방장이 판을 다시 세우는 중이면 내 손패를 보냄 */
  if(G.reb&&G.host!==me&&myGid===G.reb&&G.hk&&hostSeen!==G.host+":"+G.reb){
    if(SEAL.has(G.hk)){hostSeen=G.host+":"+G.reb;room.act({t:"myhand",gid:G.reb,x:SEAL.seal(G.hk,"reb:"+G.reb,myHand.join(","))});}
  }
  /* 판을 다시 세울 때 자리에 없었으면, 돌아와서 원래 손패를 알려 줌(그동안 받은 임시 손패는 쓰지 않음) */
  var needMe=!!(G.need&&G.need[me]&&G.host!==me&&myGid===G.gid);
  if(needMe&&G.hk&&SEAL.has(G.hk)&&Date.now()-needAt>2000){needAt=Date.now();room.act({t:"myhand",gid:G.gid,x:SEAL.seal(G.hk,"reb:"+G.gid,myHand.join(","))});}
  if(G.phase!=="lobby"&&G.s){
    if(G.host===me&&E&&E.gid===G.gid){myHand=(E.hands[me]||[]).slice();myGid=G.gid;}
    else if(!needMe&&G.hx&&G.hx[me]&&G.hk&&SEAL.has(G.hk)){var t=SEAL.open(G.hk,G.gid+":"+G.s.seq,G.hx[me]);if(t!==null){myHand=t?t.split(","):[];myGid=G.gid;}}
    else if(G.s.out&&G.s.out[me]&&myGid===G.gid) myHand=[];
    saveHand();
  }
  paint();
}

/* ───── 그리기 ───── */
function show(id){["home","room","play","look"].forEach(function(k){$(k).hidden=k!==id;});document.body.classList.toggle("playing",id==="play");document.body.classList.toggle("looking",id==="look");}
function seatList(){var o=G.s.order,i=o.indexOf(me);return i<0?o.slice():o.slice(i).concat(o.slice(0,i));}
function inGame(){return G&&G.s&&G.s.order.indexOf(me)>=0;}
function paint(){
  if(!G){if($("look").hidden)show("home");return;}
  if(room&&room.isHost()&&!G.solo) room.advertise(G.pub&&G.phase!=="over"?{code:G.code,name:(G.players[0]||{}).name||"",n:G.players.length,st:G.phase==="lobby"?0:1}:null);
  if(G.phase==="lobby"){show("room");paintRoom();$("modal").hidden=true;sheetFor=null;if(vg){vg=null;homeDemo();}return;}
  show("play");paintPlay();
}
function paintRoom(){
  var host=G.host===me,n=G.players.length,pk=G.players.map(function(p){return p.u||"";}).join();
  if(pk!==roomLookKey){roomLookKey=pk;fetchLooks();}
  $("rCode").textContent=G.solo?"봇전":G.code;$("bCopy").hidden=!!G.solo;
  $("rPlayers").innerHTML=G.players.map(function(p){
    var r='<div class="p"><span class="dot" style="background:'+(p.bot?"#8aa":"#f2b63c")+'"></span><span class="nm">'+nameHTML(p.id,p.name,true)+'</span>';
    if(p.bot){
      if(host) r+='<select data-bot="'+esc(p.id)+'">'+[1,2,3].map(function(l){return '<option value="'+l+'"'+(p.bot===l?" selected":"")+'>'+LVN[l]+'</option>';}).join("")+'</select><button class="x" data-del="'+esc(p.id)+'" aria-label="봇 빼기">×</button>';
      else r+='<small>봇 · '+LVN[p.bot]+'</small>';
    }else r+='<small>'+(p.id===G.host?"방장":"")+(p.id===me?" (나)":"")+'</small>'+(canRep(p.id)?'<button class="btn sm ghost rp" data-rep="'+esc(p.id)+'">신고</button>':'');
    return r+'</div>';
  }).join("");
  $("rHost").hidden=!host;$("bBot").disabled=n>=MAXP;
  $("oPubL").hidden=!!G.solo;$("oPub").checked=!!G.pub;
  $("rInfo").textContent=n<2?"두 명부터 시작할 수 있습니다. 봇을 넣어도 돼요.":host?(n>=5?"5명부터는 카드 두 벌(108장)을 씁니다.":""):"방장이 시작하기를 기다리는 중입니다.";
  $("bStart").hidden=!host;$("bStart").disabled=n<2;
}
/* 꾸미기: 사람마다 {back,face} */
var LK={};
function lookOfId(id){var p=pl(id),u=p&&p.u;if(id===me&&acct)u=acct.uid;return u&&LK[u]||{};}
function setupView(){
  var list=seatList();
  OV.setup(list.map(function(id){var l=lookOfId(id);return {id:id,back:l.back||null,face:l.face||null};}),inGame()?0:-1);
}
function snapView(){
  var s=G.s,list=seatList(),faces={},my=lookOfId(me);
  s.disc.forEach(function(c){faces[c]=discFaces[c]||null;});
  OV.snap({counts:list.map(function(id){return s.counts[id]||0;}),deckN:s.deckN,disc:s.disc,faces:faces,back:my.back||null,turn:s.over?-1:list.indexOf(s.turn),dir:s.dir});
}
var discFaces={},soundEv=0;
/* 아직 안 보여 준 일을 하나씩 */
function advance(){
  if(!OV.ready()||OV.busy()) return false;
  var s=G.s;
  if(vg!==G.gid){vg=G.gid;vn=s.ev.length?s.ev[0].i-1:0;if(s.ev.length&&s.ev[0].k==="start"){vn=s.ev[0].i;}else vn=s.en;setupView();snapView();syncHand(true);if(G.phase==="play")SND.sfx("cshuffle");}
  setupView();
  var e=null;for(var i=0;i<s.ev.length;i++)if(s.ev[i].i===vn+1)e=s.ev[i];
  if(!e){if(vn<s.en&&!s.ev.some(function(x){return x.i>vn;}))vn=s.en;if(vn>=s.en){snapView();syncHand(false);return true;}return true;}
  var gid=G.gid,list=seatList(),si=list.indexOf(e.who),fin=function(){if(!G||G.gid!==gid)return;vn=e.i;setTimeout(paint,0);};
  after(e);
  if(e.k==="play"){var f=lookOfId(e.who).face||null;discFaces[e.c]=f;OV.play(si,e.c,f,fin);}
  else if(e.k==="draw"||e.k==="take"||e.k==="nocall"){OV.draw(si,e.n||0,fin);if(e.who===me)setTimeout(function(){syncHand(false);},120);}
  else if(e.k==="catch"){var ti=list.indexOf(e.t);OV.draw(ti,e.n||0,fin);if(e.t===me)setTimeout(function(){syncHand(false);},120);}
  else if(e.k==="shuffle") OV.shuffle(fin);
  else if(e.k==="bust") OV.bust(si,fin);
  else {fin();}
  return false;
}
function syncHand(first){
  if(!inGame()){OV.setHand([],null,{});return;}
  var cards=myGid===G.gid?O.sortHandBy(myHand,sortM,O.st({disc:[G.s.disc[G.s.disc.length-1]],suit:G.s.suit,atk:G.s.atk})):[];
  /* 지금 화면에 보이는 판에서 낼 수 있는 카드 */
  var my=G.phase==="play"&&G.s.turn===me&&vn>=G.s.en&&!sent,st={top:G.s.disc[G.s.disc.length-1],suit:G.s.suit,atk:G.s.atk};
  var legal=my?O.legalOf(st,cards):[];
  if(sel&&legal.indexOf(sel)<0)sel=null;
  OV.setHand(cards,lookOfId(me).face||null,{legal:legal,sel:sel,dim:my});
}
function after(e){
  var mine=e.who===me,t;
  if(e.k==="play"){
    if(e.x==="atk"){toast(mine?"공격! 다음 사람 "+e.atk+"장":e.text,mine?"good":"");SND.sfx("catk");}
    else if(e.x==="block"){toast(e.text,"");SND.sfx("cblock");}
    else if(e.x==="seven"){toast(O.SUIT_CH[e.s]+" "+O.SUIT_NAME[e.s]+"(으)로 바뀜","");}
    else if(e.x==="skip"||e.x==="rev"||e.x==="again") toast(e.text.replace(/^.*?님이 /,nm(e.who)+" "),"");
  }else if(e.k==="take"){toast(mine?e.n+"장을 먹었어요":e.text,mine?"bad":"");}
  else if(e.k==="call"){toast(nm(e.who)+": 라스트 카드!",mine?"good":"");SND.sfx("ccall");}
  else if(e.k==="catch"){toast(e.who===me?"잡았다! "+nm(e.t)+" 2장":e.t===me?"잡혔어요! 2장":e.text,e.who===me?"good":e.t===me?"bad":"");SND.sfx("ccatch");}
  else if(e.k==="nocall"){toast(mine?"라스트 카드를 안 외쳐서 2장":e.text,mine?"bad":"");}
  else if(e.k==="bust"){toast(e.text,e.who===me?"bad":"");SND.sfx("bust");}
  else if(e.k==="win"){toast(e.who===me?"이겼어요!":e.text,e.who===me?"good":"");}
  else if(e.k==="shuffle"||e.k==="takeover") toast(e.text,"");
  logLine(e.text);
}
var logBuf=[];
function logLine(t){if(!t)return;logBuf.push(t);if(logBuf.length>5)logBuf.shift();$("log").innerHTML=logBuf.map(function(x,i){return '<div style="opacity:'+(.4+.6*(i+1)/logBuf.length)+'">'+esc(x)+'</div>';}).join("");}
function toast(t,cls){var el=$("toast");el.textContent=t;el.className="on "+(cls||"");clearTimeout(toastT);toastT=setTimeout(function(){el.className="";},1600);}
var turnKey="",turnAt=0;
function paintPlay(){
  var s=G.s;if(!s) return;
  if(sent&&sent.key!==G.gid+":"+s.seq) sent=null;
  if(lookFor!==G.gid){lookFor=G.gid;fetchLooks();}
  var caught=advance(),list=seatList(),meIn=inGame(),my=caught&&G.phase==="play"&&s.turn===me&&!sent;
  var tkey=G.gid+":"+s.en+":"+s.turn;if(caught&&turnKey!==tkey){turnKey=tkey;turnAt=Date.now();if(s.turn===me&&G.phase==="play")SND.sfx("turn");}
  $("hMode").textContent=(G.solo?(tut?"처음 해 보기":"혼자 하기"):"방 "+G.code)+" · "+list.length+"명";
  /* 자리 이름표 */
  var h="";list.forEach(function(id,i){
    var p=OV.seatAt(i);if(!p) return;
    var cnt=s.counts[id]||0,out=s.out[id],me_=id===me;
    if(me_&&meIn) return;
    var rp=canRep(id);
    h+='<div class="tag'+(caught&&s.turn===id&&!s.over?" on":"")+(out?" out":"")+(rp?" rp":"")+'"'+(rp?' data-rep="'+esc(id)+'" title="눌러서 신고하기"':'')+' style="left:'+Math.round(p[0])+'px;top:'+Math.round(p[1])+'px">'+(titleOf(lookOfId(id))?'<i>'+titleOf(lookOfId(id))+'</i>':'')+'<b>'+nameHTML(id)+'</b><span>'+(out?"파산":cnt+"장")+(s.called[id]?" · 라스트!":"")+'</span></div>';
  });
  var tg=$("tags");if(tg._h!==h){tg._h=h;tg.innerHTML=h;}
  /* 가운데 알림: 공격 장수, 바뀐 무늬, 덱 장수 */
  var d=OV.discAt(),dk=OV.deckAt(),c="";
  if(d&&caught){
    if(s.atk>0) c+='<div class="cen atk" style="left:'+Math.round(d[0])+'px;top:'+Math.round(d[1])+'px">공격 '+s.atk+'장</div>';
    else if(s.suit) c+='<div class="cen suit s-'+s.suit+'" style="left:'+Math.round(d[0])+'px;top:'+Math.round(d[1])+'px">'+O.SUIT_CH[s.suit]+' '+O.SUIT_NAME[s.suit]+'</div>';
  }
  if(dk) c+='<div class="cen dk" style="left:'+Math.round(dk[0])+'px;top:'+Math.round(dk[1])+'px">'+s.deckN+'장</div>';
  var ce=$("cen");if(ce._h!==c){ce._h=c;ce.innerHTML=c;}
  /* 내 손패와 버튼 */
  if(caught) syncHand(false);
  var mh=myGid===G.gid?myHand:[],stt={top:s.disc[s.disc.length-1],suit:s.suit,atk:s.atk},legal=my?O.legalOf(stt,mh):[];
  var w=s.watch;if(w&&!watchSeen[w.cid+w.at])watchSeen[w.cid+w.at]=Date.now();
  $("bCall").hidden=!(my&&mh.length===2&&!s.called[me]&&legal.length);
  var canCatch=caught&&meIn&&!s.out[me]&&w&&w.cid!==me&&G.phase==="play";
  $("bCatch").hidden=!canCatch;if(canCatch)$("bCatch").textContent="잡기! "+nm(w.cid)+" 라스트 카드 안 외침";
  $("bPlay").hidden=!(my&&sel);
  $("bDraw").hidden=!my;$("bDraw").textContent=s.atk>0?s.atk>20?"20장 먹기":s.atk+"장 먹기":"한 장 가져오기";
  $("bDraw").classList.toggle("pri",my&&!legal.length);
  $("bSort").hidden=!meIn;$("bSort").textContent={suit:"무늬순",rank:"숫자순",ok:"낼 카드 먼저"}[sortM];
  var ft;
  if(!caught) ft="&nbsp;";
  else if(G.phase==="over") ft="판이 끝났습니다";
  else if(my) ft=legal.length?(sel?"한 번 더 누르거나 [내기]":"낼 카드를 누르세요"):(s.atk>0?"받아칠 카드가 없어요":"낼 카드가 없어요");
  else ft=esc(nm(s.turn))+"의 차례"+(meIn?"":" (구경 중)");
  var fe=$("fTurn");if(fe._h!==ft){fe._h=ft;fe.innerHTML=ft;}
  document.documentElement.style.setProperty("--handH",OV.handH()+"px");
  coach(caught,my,legal,mh);
  if(G.phase==="over"&&caught&&sheetFor!==G.gid){sheetFor=G.gid;setTimeout(function(){if(G&&G.phase==="over")openSheet();},900);SND.sfx("over");record();}
}
/* 내 동작 보내기 */
function act(t,extra){
  if(!G||G.phase!=="play"||!room) return;
  var a={t:t,gid:G.gid,seq:G.s.seq};for(var k in extra)a[k]=extra[k];
  if(t==="play"||t==="draw") sent={key:G.gid+":"+G.s.seq,at:Date.now()};
  sel=null;room.act(a);paint();
}
function tapCard(c){
  if(!G||G.phase!=="play"||!inGame()) return;
  var s=G.s,my=s.turn===me&&!sent&&vn>=s.en;
  if(!my){SND.sfx("click");return;}
  var st={top:s.disc[s.disc.length-1],suit:s.suit,atk:s.atk};
  if(!O.canPlay(st,c)){say(O.whyNot(st,c));return;}
  if(sel===c){playSel();return;}
  sel=c;SND.sfx("click");syncHand(false);paint();
}
function playSel(){
  if(!sel) return;
  var c=sel;
  if(O.cRank(c)==="7"){openSuit(c);return;}
  act("play",{c:c});
}
function openSuit(c){
  var cnt={S:0,H:0,D:0,C:0};myHand.forEach(function(x){if(x!==c&&!O.isJoker(x))cnt[O.cSuit(x)]++;});
  $("suitBtns").innerHTML=O.SUITS.map(function(s){return '<button class="btn s-'+s+'" data-s="'+s+'">'+O.SUIT_CH[s]+' '+O.SUIT_NAME[s]+'<small>'+cnt[s]+'장</small></button>';}).join("");
  $("suitPick").hidden=false;$("suitPick").dataset.c=c;
}
function openSheet(){
  var f=G.fin||[];if(!f.length) return;
  $("mTitle").textContent="결과 · 1등 "+nm(f[0].id);
  $("mBody").innerHTML='<div class="sheetwrap"><table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>남은 카드</th></tr></thead><tbody>'+f.map(function(r){
    return '<tr'+(r.id===me?' class="me"':'')+'><td class="num">'+r.rank+'</td><td class="nm">'+nameHTML(r.id,r.name)+(r.bot?' <small class="dim">봇</small>':"")+(canRep(r.id)?' <button class="btn sm ghost rp" data-rep="'+esc(r.id)+'">신고</button>':"")+'</td><td class="num">'+(r.bust?"파산":r.cards+"장")+'</td></tr>';
  }).join("")+'</tbody></table></div><p class="dim" id="recNote">'+recNote()+'</p>';
  var b=G.host===me?'<button class="btn pri" id="mAgain">한 판 더</button>':'<p class="dim" style="flex:1 1 100%">방장이 다시 시작하기를 기다리는 중입니다.</p>';
  if(tut) b='<button class="btn pri" id="mTutEnd">튜토리얼 마치기</button>';
  $("mBtns").innerHTML=b+'<button class="btn ghost" id="mLeave">나가기</button><button class="btn ghost" id="mClose">탁자 보기</button>';$("modal").hidden=false;
}

/* ───── 기록 (지금 원카드와 같은 자리) ───── */
var SRV=!NODB&&(N.NS==="live"||(N.PV&&N.NS==="pv")),recSt={};
function recNote(){
  if(!G||!G.fin) return "";
  if(tut) return "튜토리얼 판은 기록하지 않아요.";
  if(!SRV) return N.NS==="share"?"친구용 시험판이라 기록이 남지 않아요.":"";
  if(!acct) return "로그인하면 기록이 남아요.";
  var s=recSt[G.gid];
  return s==="ok"?(humansIn()===1?"봇전 기록을 남겼어요. 나만 볼 수 있고 순위에는 들어가지 않아요.":"대전 기록을 보냈어요. 다른 사람도 같은 결과를 보내면 순위에 들어가요."):s==="saving"?"기록하는 중…":s==="fast"?"너무 빨리 끝난 판이라 기록하지 않았어요.":s==="solo"?"로그인한 사람이 둘 이상인 판만 대전 기록에 들어가요.":s==="fail"?"기록하지 못했어요. 인터넷을 확인해 주세요.":"";
}
function humansIn(){return (G.fin||[]).filter(function(f){return !f.bot;}).length;}
function rpc(n,a){return N.sb().then(function(c){return c.rpc(n,a);}).then(function(r){if(r.error)throw r.error;return r.data;});}
function setRec(k,v){recSt[k]=v;var el=$("recNote");if(el)el.textContent=recNote();}
function record(){
  var gid=G.gid,f=G.fin;if(!f||tut||!SRV||!acct||recSt[gid]) return;
  var mine=f.filter(function(x){return x.id===me;})[0];if(!mine) return;
  var key="oc3-rep-"+gid;if(store(key)){recSt[gid]="ok";return;}
  setRec(gid,"saving");
  var ppl=f.filter(function(x){return !x.bot;}),job;
  if(ppl.length===1){
    var lvs=f.filter(function(x){return x.bot;}).map(function(x){return x.bot;}),lv=Math.max.apply(null,lvs.concat([1]));
    job=N.sb().then(function(c){return c.from("oc_practice").insert({game_key:"g3:"+gid,level:LVK[lv],bots:Math.max(1,Math.min(3,f.length-1)),rank:mine.rank,cards:Math.min(60,mine.cards)});})
      .then(function(r){if(r.error&&r.error.code!=="23505")throw r.error;});
  }else{
    var rows=[];ppl.forEach(function(x,i){if(uidOk(x.u)&&!rows.some(function(r){return r.subject===x.u;}))rows.push({game_id:"g3-"+(G.code||"x")+"-"+gid,subject:x.u,rank:i+1,players:ppl.length,cards:Math.min(60,x.cards),bankrupt:!!x.bust});});
    if(rows.length<2){setRec(gid,"solo");claim(mine.feats,false);return;}
    job=N.sb().then(function(c){return c.from("oc_reports").insert(rows);}).then(function(r){if(r.error&&r.error.code!=="23505")throw r.error;});
  }
  job.then(function(){store(key,"1");setRec(gid,"ok");claim(mine.feats,ppl.length>1);},
    function(e){setRec(gid,/too fast/.test(e&&e.message||"")?"fast":"fail");});
}
function claim(feats,again){
  feats=(feats||[]).filter(function(x){return /^oc_[a-z0-9_]{2,20}$/.test(x);});
  function go(fs){rpc("claim_achievements",{feats:fs}).then(function(a){if(a&&a.length)say("업적 달성: "+a.map(function(x){return x.name+" (+"+x.points+"P)";}).join(", "),4200);return rpc("claim_level_rewards",{});})
    .then(function(l){if(l&&l.length)setTimeout(function(){say("레벨 보상: "+l.map(function(x){return x.name;}).join(", "));},4400);},function(){});}
  setTimeout(function(){go(feats);},3500);
  if(again) setTimeout(function(){go([]);},16000);
}

/* ───── 순위 · 전적 · 업적 ───── */
var recTab="rank",recPer="week",PERN={day:"오늘",week:"이번 주",month:"이번 달",year:"올해",all:"전체"};
function recOpen(){
  $("mTitle").textContent="원카드 기록";
  $("mBody").innerHTML='<div class="seg" id="recTabs">'+[["rank","순위"],["hist","내 전적"],["prac","봇전"],["ach","업적"]].map(function(t){return '<button data-tab="'+t[0]+'"'+(recTab===t[0]?' class="on"':'')+'>'+t[1]+'</button>';}).join("")+'</div>'+
    '<div class="seg" id="recPer" style="margin-top:6px"'+(recTab==="rank"?"":" hidden")+'>'+Object.keys(PERN).map(function(k){return '<button data-per="'+k+'"'+(recPer===k?' class="on"':'')+'>'+PERN[k]+'</button>';}).join("")+'</div><div id="recBox" class="sheetwrap" style="margin-top:8px;min-height:120px"><p class="dim">불러오는 중…</p></div>';
  $("mBtns").innerHTML='<button class="btn" id="mClose">닫기</button>';$("modal").hidden=false;
  var tab=recTab,per=recPer,box=$("recBox");
  function put(h){if(recTab===tab&&recPer===per&&$("recBox")===box)box.innerHTML=h;}
  function none(t){put('<p class="dim" style="padding:10px">'+t+'</p>');}
  function fail(){none("기록을 불러오지 못했습니다. 잠시 후 다시 해 주세요.");}
  function day(s){var d=new Date(s);return (d.getMonth()+1)+"/"+d.getDate();}
  if(NODB){none("서버를 쓰지 않는 시험 주소입니다.");return;}
  if(tab!=="rank"&&tab!=="ach"&&!acct){none("로그인하면 내 전적이 남습니다.");return;}
  if(tab==="rank") rpc("oc_leaderboard",{period:per}).then(function(a){
    if(!a||!a.length) return none("아직 기록이 없어요. 로그인한 친구들과 한 판 해 보세요! (로그인한 사람 2명 이상인 판만 들어가요)");
    put('<table class="sheet"><thead><tr><th>#</th><th>이름</th><th>1등</th><th>판</th><th>평균 등수</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm" data-u="'+esc(r.user_id)+'">'+nickOf(r.name,LK[r.user_id])+'</td><td class="big">'+r.wins+'</td><td class="num">'+r.games+'</td><td class="num">'+Number(r.avg_rank).toFixed(1)+'</td></tr>';}).join("")+'</tbody></table>');
  var need=a.map(function(r){return r.user_id;}).filter(function(u){return u&&!LK[u];});
    if(need.length&&!NODB)rpc("oc_looks_of",{ids:need}).then(function(rows){rowsToLooks(rows);var bx=$("recBox");if(bx)Array.prototype.forEach.call(bx.querySelectorAll("[data-u]"),function(td){var r=a.filter(function(x){return x.user_id===td.dataset.u;})[0];if(r)td.innerHTML=nickOf(r.name,LK[r.user_id]);});},function(){});
  },fail);
  else if(tab==="hist") rpc("oc_profile",{uid:acct.uid}).then(function(o){
    o=o||{games:0,wins:0,recent:[]};var rec=o.recent||[];
    put('<p class="dim" style="padding:8px 10px 0">대전 '+o.games+'판 · '+o.wins+'승 · 파산 '+(o.busts||0)+'번'+(o.games?' · 평균 '+Number(o.avg_rank).toFixed(1)+'등':'')+'</p>'+
      (rec.length?'<table class="sheet"><thead><tr><th>날짜</th><th>등수</th><th>인원</th><th>남은 카드</th></tr></thead><tbody>'+rec.map(function(t){return '<tr><td class="num">'+day(t.played_at)+'</td><td class="big">'+t.rank+'</td><td class="num">'+t.players+'명</td><td class="num">'+(t.bankrupt?"파산":t.cards+"장")+'</td></tr>';}).join("")+'</tbody></table>':'<p class="dim" style="padding:10px">로그인한 친구와 원카드를 하면 여기에 기록돼요.</p>'));
  },fail);
  else if(tab==="prac") rpc("oc_my_practice",{}).then(function(pr){
    var a=Array.isArray(pr)?pr:(pr&&pr.recent)||[],bl=pr&&pr.by_level||{};
    if(!a.length) return none("아직 봇전 기록이 없어요.");
    put((pr&&pr.games!=null?'<p class="dim" style="padding:8px 10px 0">봇전 '+pr.games+'판 · '+pr.wins+'승'+["easy","normal","hard"].map(function(l){return bl[l]?' · '+({easy:"쉬움",normal:"보통",hard:"어려움"}[l])+' '+bl[l].wins+'/'+bl[l].games:"";}).join("")+'</p>':"")+'<table class="sheet"><thead><tr><th>날짜</th><th>봇</th><th>등수</th><th>남은 카드</th></tr></thead><tbody>'+a.slice(0,30).map(function(t){return '<tr><td class="num">'+day(t.created_at)+'</td><td>'+({easy:"쉬움",normal:"보통",hard:"어려움"}[t.level]||"")+' '+t.bots+'</td><td class="big">'+t.rank+'</td><td class="num">'+t.cards+'장</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else N.sb().then(function(c){
    return Promise.all([c.from("achievements").select("id,name,descr,hidden,points,sort").eq("game","onecard").order("sort"),
      acct?c.from("user_achievements").select("ach_id").eq("user_id",acct.uid):Promise.resolve({data:[]})]);
  }).then(function(r){
    if(r[0].error) return fail();
    var a=r[0].data||[],got={};(r[1].data||[]).forEach(function(x){got[x.ach_id]=1;});
    var n=a.filter(function(x){return got[x.id];}).length;
    put('<p class="dim" style="padding:8px 10px 0">업적 '+n+' / '+a.length+(acct?"":" · 로그인하면 업적을 받을 수 있어요")+'</p><table class="sheet"><tbody>'+a.map(function(x){
      var hide=x.hidden&&!got[x.id];
      return '<tr'+(got[x.id]?' class="me"':'')+'><td>'+(got[x.id]?"✔":"")+'</td><td class="nm" style="max-width:none;white-space:normal">'+esc(hide?"숨은 업적":x.name)+'<br><small class="dim" style="font-weight:400">'+esc(hide?"해내면 알 수 있어요":x.descr)+'</small></td><td class="num">'+x.points+'P</td></tr>';}).join("")+'</tbody></table>');
  },fail);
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
  rpc("oc_looks_of",{ids:ids}).then(function(rows){rowsToLooks(rows);OV._key=null;if(G){if(G.phase==="lobby")paintRoom();else paint();}},function(){});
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
  OV.demo(bi?bi.data:null,fi?fi.data:null,true);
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
  if(locked()||!OV.ready())return;
  SHOP.sel={cback:SHOP.eq.cback||"",cface:SHOP.eq.cface||""};SHOP.arm=null;
  show("look");lookPaint();OV.setPad(56,0,$("look").querySelector(".lkSheet").offsetHeight);lookPreview();
  shopLoad().then(function(){SHOP.sel={cback:SHOP.eq.cback||"",cface:SHOP.eq.cface||""};if(!$("look").hidden){lookPaint();lookPreview();}});
}
function lookClose(){show("home");homeDemo();fitPad();}
function homeDemo(){var l=acct&&LK[acct.uid]||{};OV.demo(l.back||null,l.face||null,false);}

/* ───── 튜토리얼: 쉬운 봇 하나와 실제로 한 판, 상황마다 코치가 알려 줌 ───── */
function coach(caught,my,legal,mh){
  var el=$("coach");if(!tut||!G||G.phase==="lobby"){el.hidden=true;return;}
  var s=G.s,t="",k="";
  if(G.phase==="over"){t=s.winner===me?"축하해요! 손에 든 카드를 먼저 다 내면 이겨요. 이제 혼자 하기나 방 만들기로 해 보세요.":"아쉬워요. 공격 카드를 아껴 두었다가 상대가 카드가 적을 때 쓰면 좋아요.";k="end";}
  else if(!caught) {el.hidden=!el._t;return;}
  else if(s.watch&&s.watch.cid!==me){t="상대가 카드 2장에서 '라스트 카드'를 안 외쳤어요! 아래 [잡기!]를 누르면 상대가 2장을 먹어요.";k="catch";}
  else if(my&&mh.length===2&&!s.called[me]&&legal.length){t="카드가 2장 남았어요. 내기 전에 [라스트 카드!]를 먼저 누르세요. 안 누르고 내면 2장을 먹어요.";k="call";}
  else if(my&&s.atk>0){t=legal.length?"공격을 받았어요("+s.atk+"장). 밝게 올라온 카드로 받아치면 다음 사람에게 넘어가요. 아니면 ["+s.atk+"장 먹기]":"공격을 받았는데 받아칠 카드가 없어요. ["+s.atk+"장 먹기]를 누르세요.";k="atk";}
  else if(my&&!legal.length){t="낼 수 있는 카드가 없어요. [한 장 가져오기]를 누르면 차례가 넘어가요.";k="none";}
  else if(my&&sel&&O.cRank(sel)==="7"){t="7을 내면 다음에 낼 무늬를 바꿀 수 있어요. 한 번 더 누르면 무늬를 고르는 창이 떠요.";k="seven";}
  else if(my&&sel){t="좋아요! 같은 카드를 한 번 더 누르거나 [내기]를 누르면 냅니다.";k="sel";}
  else if(my){t="내 차례예요. 가운데 맨 위 카드와 무늬나 숫자가 같은 카드를 낼 수 있어요(밝게 올라온 카드). 하나를 눌러 보세요.";k="turn";
    if(tut.seen.turn>2)t="밝게 올라온 카드 중 하나를 누르세요. 2·A·조커는 공격, J는 건너뛰기, Q는 방향 바꾸기, K는 한 번 더, 7은 무늬 바꾸기예요.";}
  else{t="봇의 차례예요. 봇이 낸 카드를 지켜보세요.";k="wait";}
  if(k!==tut.last){tut.last=k;tut.seen[k]=(tut.seen[k]||0)+1;}
  el._t=t;$("coachT").textContent=t;el.hidden=false;
}

/* ───── 혼자 하기 이어서 (새로고침해도) ───── */
function saveSolo(){if(G&&G.solo&&!tut&&E){if(E.over){store("oc3-solo","");return;}try{store("oc3-solo",JSON.stringify({at:Date.now(),G:G,E:E}));}catch(e){}}}
function restoreSolo(){
  var d=null;try{d=JSON.parse(store("oc3-solo")||"null");}catch(e){}
  if(!d||!d.E||!d.G||Date.now()-d.at>6*3600e3||!d.E.hands[me]){store("oc3-solo","");return false;}
  stopWatch();room=makeRoom();E=d.E;E.turnAt=Date.now();d.G.host=me;room.solo_(d.G);G.next=Date.now()+600;window.G3CHAT.setRoom(null);say("하던 판을 이어서 해요.");return true;
}

/* 게임 방법 그림(실제 게임 화면을 찍어 누를 곳을 표시한 것) */
var HOW=[
 {img:"../assets/onecard/tut/1.webp",h:"① 시작하기",t:"<b>처음 해 보기</b>는 코치가 알려 주는 연습 한 판, <b>혼자 하기</b>는 봇전, <b>방 만들기</b>는 친구와 같이 하기예요. 친구가 만든 방은 <b>방 코드</b>나 <b>열려 있는 방</b>으로 들어가요."},
 {img:"../assets/onecard/tut/2.webp",h:"② 내 차례: 낼 카드 고르기",t:"가운데 맨 위 카드와 <b>무늬나 숫자가 같은 카드</b>를 낼 수 있어요. 낼 수 있는 카드는 <b>밝게 위로</b> 올라와 있어요. 하나를 누르세요."},
 {img:"../assets/onecard/tut/3.webp",h:"③ 내기",t:"고른 카드를 <b>한 번 더 누르거나</b> 아래 <b>[내기]</b>를 누르면 냅니다."},
 {img:"../assets/onecard/tut/4.webp",h:"④ 낼 카드가 없으면",t:"<b>[한 장 가져오기]</b>를 누르면 한 장 뽑고 차례가 넘어가요."},
 {img:"../assets/onecard/tut/5.webp",h:"⑤ 공격을 받았을 때",t:"2·A·조커는 공격 카드예요. 가운데에 <b>공격 n장</b>이 뜨면 더 센 공격 카드로 <b>받아치거나</b>(같은 무늬 3은 2 공격을 막아요) <b>[n장 먹기]</b>를 누르세요."},
 {img:"../assets/onecard/tut/6.webp",h:"⑥ 7: 무늬 바꾸기",t:"7을 내면 창이 떠요. 다음 사람이 낼 <b>무늬</b>를 고르세요. 많이 가진 무늬를 고르면 좋아요."},
 {img:"../assets/onecard/tut/7.webp",h:"⑦ 두 장 남으면 라스트 카드!",t:"카드가 2장이고 낼 수 있으면, 내기 전에 <b>[라스트 카드!]</b>를 먼저 누르세요. 안 누르고 내면 2장을 먹어요."},
 {img:"../assets/onecard/tut/8.webp",h:"⑧ 잡기!",t:"다른 사람이 2장에서 라스트 카드를 안 외치면 <b>[잡기!]</b>가 떠요. 먼저 누르면 그 사람이 2장을 먹어요."},
 {img:"../assets/onecard/tut/9.webp",h:"⑨ 끝",t:"카드를 먼저 다 내면 1등! 나머지는 남은 카드가 적은 순서예요(20장 이상이면 파산). 방장은 <b>[한 판 더]</b>로 다시 시작해요. 기록은 첫 화면 <b>순위 · 전적 · 업적</b>, 카드 꾸미기는 <b>상점</b>에서."}
];

/* ───── 소리 ───── */
OV.onEvent=function(n){SND.sfx({throw:"cthrow",land:"cland",deal:"cdeal",shuffle:"cshuffle"}[n]);};
function sndLabel(){var t=SND.label();$("bSnd").textContent=t;$("bSnd0").textContent=t;}
/* ───── 버튼 ───── */
function on(id,ev,f){$(id).addEventListener(ev,f);}
on("bSolo","click",function(){
  $("mTitle").textContent="혼자 하기";
  var lv=+store("oc3-lv")||2,bots=+store("oc3-bots")||2;
  $("mBody").innerHTML='<p class="dim">봇과 겨뤄요. 로그인하면 봇전 기록과 포인트가 조금 남아요(순위에는 안 들어가요).</p><h2>봇 수준</h2><div class="seg" id="sLv">'+[1,2,3].map(function(l){return '<button data-v="'+l+'"'+(l===lv?' class="on"':'')+'>'+LVN[l]+'</button>';}).join("")+'</div><h2>봇 수</h2><div class="seg" id="sBots">'+[1,2,3].map(function(n){return '<button data-v="'+n+'"'+(n===bots?' class="on"':'')+'>'+n+'</button>';}).join("")+'</div>';
  $("mBody").innerHTML+='<p class="dim" style="margin-top:12px">처음이면 <b>처음 해 보기</b>: 쉬운 봇 1명과 코치를 따라 한 판 해요.</p>';
  $("mBtns").innerHTML='<button class="btn pri" id="mSolo">시작</button><button class="btn" id="mTut">처음 해 보기</button><button class="btn ghost" id="mClose">닫기</button>';$("modal").hidden=false;
});
on("bMake","click",startRoom);
on("bJoin","click",function(){joinRoom($("code").value);});
on("rooms","click",function(e){var b=e.target.closest("[data-code]");if(b){if(b.dataset.w==="1")N.wantWatch=1;joinRoom(b.dataset.code);}});
on("bLeave","click",leave);
on("bQuit","click",function(){if(G&&G.phase==="play"&&!G.solo&&!confirm("판에서 나갈까요? 나가면 꼴찌가 돼요."))return;leave();});
on("bStart","click",hostStart);
on("bBot","click",function(){room.act({t:"bot+",lv:2});});
on("rPlayers","click",function(e){var r=e.target.closest("[data-rep]");if(r){repOpen(r.dataset.rep);return;}var b=e.target.closest("[data-del]");if(b)room.act({t:"bot-",id:b.dataset.del});});
on("tags","click",function(e){var r=e.target.closest("[data-rep]");if(r)repOpen(r.dataset.rep);});
on("rPlayers","change",function(e){var s=e.target.closest("[data-bot]");if(s)room.act({t:"botlv",id:s.dataset.bot,lv:+s.value});});
on("oPub","change",function(e){room.act({t:"pub",v:e.target.checked});});
on("bCopy","click",function(){
  var u=location.origin+location.pathname+location.search+"#"+G.code;
  if(navigator.clipboard) navigator.clipboard.writeText(u).then(function(){say("초대 링크를 복사했습니다.");},function(){say(u);}); else say(u);
});
on("bRec","click",recOpen);
on("bPlay","click",playSel);
on("bDraw","click",function(){if(G&&G.s&&G.s.turn===me)act("draw");});
on("bCall","click",function(){var w=G.s.watch;act("call",{r:w&&watchSeen[w.cid+w.at]?Date.now()-watchSeen[w.cid+w.at]:undefined});});
on("bCatch","click",function(){var w=G.s.watch;if(!w)return;act("catch",{tg:w.cid,r:watchSeen[w.cid+w.at]?Date.now()-watchSeen[w.cid+w.at]:undefined});SND.sfx("click");});
on("bSort","click",function(){sortM=sortM==="suit"?"rank":sortM==="rank"?"ok":"suit";store("oc3-sort",sortM);paint();});
on("suitBtns","click",function(e){var b=e.target.closest("[data-s]");if(!b)return;$("suitPick").hidden=true;act("play",{c:$("suitPick").dataset.c,s:b.dataset.s});});
on("suitX","click",function(){$("suitPick").hidden=true;});
function howOpen(){
  if(window.G3TUT){window.G3TUT.open({title:"원카드 게임 방법",pages:HOW});return;}
  $("bRule").click();
}
on("bHowPic","click",howOpen);
on("bRule","click",function(){
  $("mTitle").textContent="원카드 규칙";
  $("mBody").innerHTML='<ul class="how"><li><b>목표</b> 손에 든 카드를 가장 먼저 모두 내면 이겨요.</li><li><b>나눠 주기</b> 2~4명은 조커 2장을 포함한 54장 한 벌, 5~8명은 두 벌(108장). 2명 7장, 3명 6장, 4명 5장, 5~6명 6장, 7~8명 5장씩.</li><li><b>내기</b> 맨 위 카드와 무늬나 숫자가 같은 카드를 한 장 내요. 조커는 언제든 낼 수 있어요. 낼 카드가 없으면 한 장 뽑고 차례가 넘어가요.</li><li><b>공격</b> 2는 2장, A는 3장, ♠A는 5장, 흑백 조커는 5장, 컬러 조커는 7장을 다음 사람에게 먹여요.</li><li><b>받아치기</b> 공격을 받으면 같거나 센 공격 카드로 받아쳐서 넘길 수 있어요(장수가 쌓여요). 2에는 아무 2나 같은 무늬 A, A에는 아무 A, ♠A에는 조커만, 조커에는 같거나 센 조커만.</li><li><b>방어</b> 2 공격은 같은 무늬 3으로 막을 수 있어요. 막지 못하면 쌓인 장수만큼 먹어요(한 번에 최대 20장).</li><li><b>J</b> 다음 사람을 건너뛰어요. <b>Q</b> 순서를 거꾸로. <b>K</b> 한 번 더. <b>7</b> 다음에 낼 무늬를 바꿔요.</li><li><b>라스트 카드</b> 카드가 2장일 때 내기 전에 [라스트 카드!]를 눌러야 해요. 그냥 내면 2장을 먹어요. 내 차례에 다른 사람이 먼저 [잡기!]를 누르면 내가 2장을 먹어요.</li><li><b>파산</b> 손패가 20장 이상이 되면 파산해서 꼴찌가 돼요.</li><li><b>순위</b> 누군가 다 내면 끝나고, 나머지는 남은 카드가 적은 순서예요.</li><li>방에서는 차례마다 30초가 있고, 지나면 자동으로 한 장 가져와요.</li></ul>'+
    '<h2>혼자 하기와 같이 하기</h2><ul class="how"><li><b>혼자 하기</b>는 봇(쉬움·보통·어려움)과 겨루는 연습이에요. 기록은 나만 보고, 포인트는 조금(하루 상한) 받아요.</li><li><b>같이 하기</b>(방 만들기·들어가기)는 친구와 겨뤄요. 로그인한 사람이 2명 이상인 판이 순위와 대전 기록에 들어가고 포인트를 더 받아요. 빈자리는 봇으로 채울 수 있어요(봇은 기록에서 빠져요).</li><li>처음이면 <b>처음 해 보기</b>로 쉬운 봇과 코치를 따라 한 판 해 보세요.</li></ul>';
  $("mBtns").innerHTML='<button class="btn" id="mClose">닫기</button>';$("modal").hidden=false;
});
on("bHow","click",howOpen);
on("bLook","click",lookOpen);on("lkBack","click",lookClose);on("lkAct","click",lookAct);
$("lkTabs").addEventListener("click",function(e){var b=e.target.closest("button");if(b){SHOP.tab=b.dataset.t;SHOP.arm=null;lookPaint();}});
$("lkList").addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;SHOP.sel[SHOP.tab]=b.dataset.k;SHOP.arm=null;lookPaint();lookPreview();SND.sfx("click");});
on("mBody","click",function(e){
  var rq=e.target.closest("[data-rep]");if(rq){repOpen(rq.dataset.rep);return;}
  var b=e.target.closest("[data-tab],[data-per],#sLv [data-v],#sBots [data-v]");if(!b)return;
  if(b.closest("#sLv")||b.closest("#sBots")){Array.prototype.forEach.call(b.parentNode.children,function(x){x.classList.toggle("on",x===b);});return;}
  if(b.dataset.tab)recTab=b.dataset.tab;else recPer=b.dataset.per;recOpen();
});
on("mBtns","click",function(e){
  var id=e.target.id;
  if(id==="mClose"){$("modal").hidden=true;}
  else if(id==="mAgain"){room.act({t:"again"});}
  else if(id==="mLeave"||id==="mTutEnd"){if(id==="mTutEnd")store("oc3-tut","1");leave();}
  else if(id==="mTut"){$("modal").hidden=true;startSolo(1,1,true);}
  else if(id==="mSolo"){var lv=+(($("sLv").querySelector(".on")||{}).dataset||{}).v||2,n=+(($("sBots").querySelector(".on")||{}).dataset||{}).v||2;store("oc3-lv",lv);store("oc3-bots",n);$("modal").hidden=true;startSolo(n,lv,false);room.act({t:"start"});}
});
on("coachX","click",function(){$("coach").hidden=true;tut=null;});
function sndNext(){SND.setMode(SND.mode()+1);sndLabel();SND.sfx("click");}
on("bSnd","click",sndNext);on("bSnd0","click",sndNext);
on("nick","change",function(){store("g3-name",myName());});
OV.onTap(tapCard);
window.addEventListener("keydown",function(e){
  if(/INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||"")||$("play").hidden) return;
  if(e.key==="Enter"&&!$("bPlay").hidden){e.preventDefault();playSel();}
});
setInterval(function(){
  if(!G||G.phase==="lobby"||!G.s) return;
  if(sent&&Date.now()-sent.at>4000){sent=null;paint();}
  if(!OV.busy()&&vn<G.s.en) paint();
  var el=$("fTimer");
  if(G.phase!=="play"||G.solo||OV.busy()||vn!==G.s.en){el.style.visibility="hidden";return;}
  var left=Math.max(0,Math.min(1,1-(Date.now()-turnAt)/TURN_MS));
  el.style.visibility="visible";el.firstChild.style.transform="scaleX("+left+")";el.classList.toggle("low",left<0.25);
},200);

/* ───── 시작 ───── */
sortM=store("oc3-sort")||"suit";
$("nick").value=clean(Q.get("name")||store("g3-name")||store("yd-nick")||("손님"+Math.floor(100+Math.random()*900)));
function fitPad(){if(!$("look").hidden)return;var pl_=!$("play").hidden,h=pl_?$("hud").getBoundingClientRect().height:20,f=pl_?$("foot").getBoundingClientRect().height:8;OV.setPad(Math.round(h),Math.round(f));}
OV.onLayout=function(){if(G&&G.phase!=="lobby")paint();};
window.G3CHAT.init({cid:me,name:myName,say:say});
if(window.G3ACCT) try{window.G3ACCT.init({game:"onecard",mount:$("acctBar"),nick:myName,say:say});}catch(e){}
N.account().then(function(a){if(!a)return;acct=a;if(room&&G&&G.phase==="lobby")room.act({t:"hello",name:clean(a.name),u:a.uid});/* 방을 먼저 만들고 로그인이 늦게 확인되면 내 계정을 방에 알림(그래야 남들이 내 꾸미기를 봄) */$("nick").value=clean(a.name);$("nick").disabled=true;$("nick").title="로그인한 계정의 별명입니다";
  myLookLoad().then(function(){if(!G&&$("look").hidden)homeDemo();});shopLoad();});
SEAL.ready.then(function(){if(G)onState();});
SND.play("onecard");sndLabel();
OV.init($("cv")).then(function(){fitPad();homeDemo();paint();
  if((Q.has("look")||Q.get("shop")==="onecard")&&!location.hash&&!G)N.account().then(function(){setTimeout(function(){if(!G&&$("look").hidden)lookOpen();},50);});
},function(){say("3D 도구를 받지 못했습니다. 인터넷을 확인하고 새로고침해 주세요.");});
window.addEventListener("resize",function(){setTimeout(fitPad,50);});
new MutationObserver(function(){fitPad();}).observe($("play"),{attributes:true,attributeFilter:["hidden"]});
if(Q.has("debug")) window.__oc={state:function(){return G;},eng:function(){return E;},hand:function(){return myHand;},view:function(){return {vg:vg,vn:vn,sent:sent,sel:sel};},me:me,tap:tapCard,act:act,room:function(){return room;},
  stage:function(f){f(E,G);E.turnAt=Date.now();sync(G,Date.now());G.v++;room._publish();},plan:function(){return plan;},
  fakeLook:function(id,u,lk){var q=pl(id);if(q)q.u=u;LK[u]=lk;OV._key=null;paint();}};
var h0=location.hash.replace("#","");
function boot(){if(h0.length===5&&(!NODB||N.MODE==="bc"))joinRoom(h0);else{if(!restoreSolo())startWatch();}}
if(window.G3PVLOCK){window.addEventListener("g3pvopen",boot);if(!(h0.length===5))setTimeout(function(){if(!window.G3PVLOCK&&!room)boot();},0);startWatch();}
else boot();
})();
