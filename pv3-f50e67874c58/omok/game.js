/* 오목: 방 규칙(방장 쪽)과 화면 연결. 놀이 규칙·봇은 engine.js, 3D 는 view.js */
(function(){
"use strict";
var D=window.OMOK,N=window.G3NET,Q=N.Q,me=N.cid(),OV=window.OV,GAME="omok";
var BOTN=["봇 바둑이","봇 솔바람","봇 돌담"];
var LVN={1:"쉬움",2:"보통",3:"어려움"},TLN={20:"20초",30:"30초",60:"60초"},COLN=["흑","백"];
var RULED={free:"자유룰: 금지된 자리가 없고, 다섯 개 이상 이어도 이겨요.",
  std:"일반룰: 흑백 모두 삼삼(열린 삼 두 줄을 한 번에 만드는 수)을 둘 수 없고, 딱 다섯 개만 이겨요. 여섯 개 이상(장목)은 이긴 걸로 치지 않아요.",
  renju:"렌주룰: 흑만 삼삼·사사·장목을 둘 수 없고 딱 다섯 개만 이겨요. 백은 금지된 자리가 없고 다섯 개 이상이면 이겨요."};
var ENDN={five:"다섯 줄 완성",resign:"기권",time:"시간 초과 세 번",left:"나감",draw:"판이 가득 참"};
var BOT_MS=Q.has("bot")?+Q.get("bot"):550, NODB=Q.has("nodb"), MAXP=2, PADMS=450;
var acct=null,room=null,G=null,padFor=null,watch=null,overFor=null,sheetOpen=false,msgT=0,toastT=0,SND=window.G3SND;
/* 화면에 보여 준 판: vg 판 번호, vm 보여 준 수 */
var vg=null,vm=[],vline=null,sent=null,turnKey="",turnAt=0,soloLv=2,soloCol=0;
OV.speed=+Q.get("speed")||1;
var $=function(id){return document.getElementById(id);};
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function uidOf(id){var u=null;if(G&&G.players)G.players.forEach(function(p){if(p.id===id)u=p.u||null;});if(id===me&&acct)u=acct.uid;return u;}
function dnm(name,id,t){var X=window.G3DECO;return X?(t?X.nameHTML(name,uidOf(id)):X.nickHTML(name,uidOf(id))):esc(name);}
function dprep(a){return window.G3DECO&&window.G3DECO.prep&&Array.isArray(a)?window.G3DECO.prep(a.map(function(r){return r.user_id;})).then(function(){return a;}):a;}
function rkn(r){var X=window.G3DECO;return X&&r.user_id?X.nameHTML(r.name,r.user_id):esc(r.name);}
function clean(s){return String(s||"").replace(/[<>\u0000-\u001f]/g,"").trim().slice(0,10)||"손님";}
function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null;}}
function myName(){return clean($("nick").value);}
function say(t){var m=$("msg");m.textContent=t;m.hidden=false;clearTimeout(msgT);msgT=setTimeout(function(){m.hidden=true;},2600);}
function rand2(){try{var b=new Uint8Array(1);crypto.getRandomValues(b);return b[0]&1;}catch(e){return Math.random()<.5?0:1;}}

/* ───── 방장 쪽 규칙 ───── */
var absent={};
function seatOf(G,id){if(!G.g)return -1;for(var i=0;i<2;i++)if(G.g.P[i].id===id)return i;return -1;}
function stamp(G,now){
  var g=G.g;G.next=now+PADMS*OV.speed;G.dl=G.next+g.tl*1000;
  if(g.over) G.phase="over";
}
function reduce(G,from,a){
  var host=from===G.host,i,g=G.g;
  switch(a.t){
    case "hello":
      for(i=0;i<G.players.length;i++) if(G.players[i].id===from){ if(G.phase==="lobby"){G.players[i].name=clean(a.name);G.players[i].u=uidOk(a.u);} return true; }
      if(G.phase!=="lobby"||G.players.length>=MAXP) return false;
      G.players.push({id:from,name:clean(a.name),bot:0,u:uidOk(a.u)}); return true;
    case "leave":
      if(G.phase==="play"&&g&&(i=seatOf(G,from))>=0){D.resign(g,i,"left");g.end="left";stamp(G,Date.now());return true;}
      if(G.phase!=="lobby") return false;
      G.players=G.players.filter(function(p){return p.id!==from;}); return true;
    case "opts":
      if(!host||G.phase!=="lobby") return false;
      if(D.RULES[a.rule]) G.opts.rule=a.rule;
      if(TLN[a.tl]) G.opts.tl=+a.tl;
      if(typeof a.pub==="boolean") G.pub=a.pub;
      return true;
    case "bot+":
      if(!host||G.phase!=="lobby"||G.players.length>=MAXP) return false;
      G.bn=(G.bn||0)+1; G.players.push({id:"bot"+G.bn,name:BOTN[(G.bn-1)%BOTN.length],bot:2}); return true;
    case "bot-":
      if(!host||G.phase!=="lobby") return false;
      G.players=G.players.filter(function(p){return !(p.bot&&p.id===a.id);}); return true;
    case "botlv":
      if(!host||G.phase!=="lobby") return false;
      for(i=0;i<G.players.length;i++) if(G.players[i].bot&&G.players[i].id===a.id) G.players[i].bot=a.lv===1?1:a.lv===3?3:2;
      return true;
    case "start":
      if(!host||G.phase!=="lobby"||G.players.length!==2) return false;
      G.gid=String(Math.floor(Date.now()/100));
      if(typeof G.bk!=="number") G.bk=rand2();
      G.g=D.newGame(G.players,{rule:G.opts.rule,tl:G.opts.tl,black:G.bk});
      G.und=0;G.tmo=[0,0];G.phase="play";absent={};stamp(G,Date.now());return true;
    case "put":
      if(G.phase!=="play"||a.gid!==G.gid) return false;
      var byHost=host&&typeof a.as==="number";
      i=byHost?a.as:seatOf(G,from);
      if(i!==g.turn||a.seq!==g.seq) return false;
      if(!D.put(g,i,+a.i,!!a.auto)) return false;
      if(!a.auto) G.tmo[i]=0;
      stamp(G,Date.now()); return true;
    case "resign":
      if(G.phase!=="play"||a.gid!==G.gid||(i=seatOf(G,from))<0) return false;
      if(!D.resign(g,i)) return false;
      stamp(G,Date.now()); return true;
    case "undo":                                /* 무르기: 봇전에서만, 그 판은 기록하지 않음 */
      if(!G.solo||a.gid!==G.gid||!g||(G.phase!=="play"&&!(G.phase==="over"&&g.end==="five"))) return false;
      i=seatOf(G,from);if(i<0||!g.mv.length) return false;
      var last=(g.mv.length-1)%2===0?(g.P[0].c===0?0:1):(g.P[0].c===0?1:0);
      if(!D.undo(g,last===i?1:2)) return false;
      if(g.turn!==i&&g.mv.length) D.undo(g,1);
      G.und=1;G.phase="play";stamp(G,Date.now()); return true;
    case "again":
      if(!host||G.phase!=="over") return false;
      if(!G.solo) G.bk=1-G.bk;                   /* 한 판 더: 흑백을 바꿈 */
      G.phase="lobby"; G.g=null; return true;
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
    return ch;
  }
  if(G.phase!=="play") return false;
  var g=G.g;
  /* 사람이 판을 떠나 12초 넘게 안 보이면 진 것으로 */
  for(i=0;i<2;i++){p=g.P[i];if(p.bot||ctx.solo)continue;
    if(ctx.present[p.id]){delete absent[p.id];continue;}
    if(!absent[p.id]) absent[p.id]=now; else if(now-absent[p.id]>12000){D.resign(g,i,"left");g.end="left";stamp(G,now);return true;}
  }
  i=g.turn;p=g.P[i];
  if(p.bot){
    if(now<G.next+BOT_MS) return false;
    var m=D.bot(g,p.bot);if(m<0) return false;
    D.put(g,i,m,false);stamp(G,Date.now());return true;
  }
  if(now<=G.dl+800) return false;
  /* 시간 초과: 보통 봇 수로 대신 둠. 세 번 잇달아 넘기면 짐 */
  G.tmo[i]=(G.tmo[i]||0)+1;
  if(G.tmo[i]>=3){D.resign(g,i,"time");stamp(G,now);return true;}
  var k=D.bot(g,2);if(k<0) return false;
  D.put(g,i,k,true);stamp(G,Date.now());return true;
}
function uidOk(u){return typeof u==="string"&&/^[0-9a-f-]{36}$/.test(u)?u:null;}
function newRoomState(){return {v:1,host:me,code:"",pub:true,phase:"lobby",opts:{rule:"std",tl:30},players:[{id:me,name:myName(),bot:0,u:acct?acct.uid:null}],g:null,bn:0};}

/* ───── 들어가기·나가기 ───── */
function makeRoom(){
  store("g3-name",myName());
  return new N.Room({game:GAME,cid:me,name:myName(),uid:function(){return acct?acct.uid:null;},reduce:reduce,tick:tick,
    onState:function(g){G=g;paint();},
    onChat:function(p){window.G3CHAT.onRoomMsg(p);},
    onError:function(m){say(m);leave();}});
}
function stopWatch(){if(watch){watch.close();watch=null;}}
function locked(){if(window.G3PVLOCK){say("미리보기는 관리자 계정으로 로그인해야 열립니다.");return true;}return false;}
function startSolo(lv,col){
  if(locked()) return;
  stopWatch();room=makeRoom();var s=newRoomState();s.pub=false;s.solo=true;s.bn=1;
  s.players.push({id:"bot1",name:BOTN[lv-1]||BOTN[0],bot:lv});
  s.bk=col===2?rand2():col;s.opts.rule=soloRule;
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
  if(NODB){say("서버를 쓰지 않는 시험 주소라서 방을 만들 수 없습니다.");return;}
  nameOk().then(function(ok){
    if(!ok||room) return;
    stopWatch();room=makeRoom();var c=N.newCode();room.create(newRoomState(),c);location.hash=c;window.G3CHAT.setRoom(room);
  });
}
function joinRoom(code){
  code=String(code||"").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,5);
  if(code.length<5){say("방 코드 5글자를 넣어 주세요.");return;}
  if(locked()) return;
  if(NODB){say("서버를 쓰지 않는 시험 주소라서 방에 들어갈 수 없습니다.");return;}
  nameOk().then(function(ok){
    if(!ok||room) return;
    stopWatch();room=makeRoom();room.join(code);location.hash=code;window.G3CHAT.setRoom(room);
    $("home").hidden=true;say("방에 들어가는 중…");
  });
}
function leave(){
  if(room){
    /* 판 중에 나가면 기권. 방장이면 먼저 판에 적고 나감 */
    if(G&&G.phase==="play"&&!G.solo&&myPi()>=0&&room.isHost()){srvQuit();room.act({t:"resign",gid:G.gid});}
    else if(G&&G.phase==="play"&&!G.solo&&myPi()>=0) srvQuit();
    room.leave();room=null;
  }
  window.G3CHAT.setRoom(null);
  G=null;vg=null;vm=[];sent=null;inFor="";banFor="";overFor=null;sheetOpen=false;$("modal").hidden=true;
  if(location.hash) history.replaceState(null,"",location.pathname+location.search);
  OV.demo();myBoard();myStones();
  paint();startWatch();
}
function startWatch(){
  if(NODB||watch) return;
  watch=N.watchRooms(GAME,me,function(list){
    var el=$("rooms");
    if(!list.length){el.innerHTML='<p class="dim">지금 열려 있는 방이 없습니다.</p>';return;}
    el.innerHTML=list.slice(0,12).map(function(r){var x='<button class="btn sm" data-code="'+esc(r.code)+'"><span>'+esc(r.name)+'의 방 · '+(D.RULES[r.rule]||D.RULES.std)+'</span><span>'+(+r.n||0)+'/2 '+(r.st?"관전":"들어가기")+'</span></button>';return r.st?x:'<div class="rrow">'+x+'<button class="btn sm ghost rw" data-code="'+esc(r.code)+'" data-w="1">관전</button></div>';}).join("");
  });
}

/* ───── 그리기 ───── */
function show(id){["home","room","play","look"].forEach(function(k){$(k).hidden=k!==id;});document.body.classList.toggle("playing",id==="play");document.body.classList.toggle("looking",id==="look");}
function myPi(){if(!G||!G.g)return -1;return seatOf(G,me);}
function paint(){
  if(!G){if($("look").hidden)show("home");return;}
  if(room&&room.isHost()&&!G.solo) room.advertise(G.pub&&G.phase!=="over"?{code:G.code,name:(G.players[0]||{}).name||"",n:G.players.length,rule:G.opts.rule,st:G.phase==="lobby"?0:1}:null);
  if(G.phase==="lobby"){show("room");paintRoom();$("modal").hidden=true;overFor=null;sheetOpen=false;if(vg){vg=null;vm=[];OV.demo();}return;}
  show("play");paintPlay();
}
function paintRoom(){
  var host=G.host===me,n=G.players.length;
  $("rCode").textContent=G.solo?"봇전":G.code;
  $("bCopy").hidden=!!G.solo;
  $("rPlayers").innerHTML=G.players.map(function(p,i){
    var c=typeof G.bk==="number"?(i===G.bk?0:1):-1;
    var r='<div class="p"><span class="dot st'+(c<0?"q":c)+'"></span><span class="nm">'+(window.G3DECO?window.G3DECO.nameHTML(p.name,p.u):esc(p.name))+'</span>';
    if(p.bot){
      if(host) r+='<select data-bot="'+esc(p.id)+'">'+[1,2,3].map(function(l){return '<option value="'+l+'"'+(p.bot===l?" selected":"")+'>'+LVN[l]+'</option>';}).join("")+'</select><button class="x" data-del="'+esc(p.id)+'" aria-label="봇 빼기">×</button>';
      else r+='<small>봇 · '+LVN[p.bot]+'</small>';
    }else r+='<small>'+(p.id===G.host?"방장":"")+(p.id===me?" (나)":"")+'</small>';
    return r+'</div>';
  }).join("");
  $("rHost").hidden=!host;
  $("bBot").disabled=n>=MAXP;
  Array.prototype.forEach.call($("oRule").children,function(b){b.classList.toggle("on",b.dataset.v===G.opts.rule);});
  Array.prototype.forEach.call($("oTl").children,function(b){b.classList.toggle("on",+b.dataset.v===G.opts.tl);});
  $("oPubL").hidden=!!G.solo;$("oPub").checked=!!G.pub;
  $("oDesc").textContent=RULED[G.opts.rule]+" 한 수에 "+TLN[G.opts.tl]+"이고, 넘기면 저절로 한 수를 둬요(세 번 잇달아 넘기면 져요). "+(typeof G.bk==="number"?"이번 판 흑(먼저 둠)은 "+((G.players[G.bk]||{}).name||"")+"이에요.":"첫 판 흑(먼저 둠)은 무작위로 정해요.")+" 한 판 더 하면 흑백이 바뀌어요.";
  $("rInfo").textContent=n<2?"두 명이 모이면 시작할 수 있습니다.":host?"":"방장이 시작하기를 기다리는 중입니다.";
  $("bStart").hidden=!host;$("bStart").disabled=n<2;
}
function stoneLooks(){
  var g=G.g,k=["classic","classic"];
  for(var s=0;s<2;s++){var l=lookOf(s);if(l&&l.stone)k[g.P[s].c]=l.stone;}
  OV.setStones(k[0],k[1]);
}
/* 돌·다섯 줄 움직임이 끝나면 다시 그림(끝난 판의 결과 창·기록이 움직임에 막혀 빠지지 않게) */
var idleT=0;
function waitIdle(){if(idleT)return;idleT=setInterval(function(){if(OV.busy())return;clearInterval(idleT);idleT=0;try{paint();}catch(e){}},120);}
/* 판 그림을 방 상태에 맞춤. 한 수만 늘었으면 떨어뜨리기, 아니면 통째로 */
function catchUp(){
  var g=G.g;if(!OV.ready()) return false;
  if(OV.busy()){waitIdle();return false;}
  if(vg!==G.gid){vg=G.gid;vm=g.mv.slice();vline=g.line;OV.sync(g.b,g.mv,g.line);return true;}
  var same=vm.length<=g.mv.length;for(var i=0;same&&i<vm.length;i++)if(vm[i]!==g.mv[i])same=false;
  if(same&&g.mv.length===vm.length+1){
    var p=g.mv[g.mv.length-1],gid=G.gid,line=g.line,c=g.b[p];
    vm=g.mv.slice();
    OV.drop(p,c,function(){if(!G||G.gid!==gid)return;if(line&&vline!==line){vline=line;OV.line(line);}setTimeout(paint,0);});
    return false;
  }
  if(!same||g.mv.length!==vm.length){vm=g.mv.slice();vline=g.line;OV.sync(g.b,g.mv,g.line);return true;}
  if(g.line&&vline!==g.line){vline=g.line;OV.line(g.line);}
  return true;
}
function nm(s){return G.g.P[s].name;}
function doPut(i){
  if(!G||G.phase!=="play"||sent) return;
  var g=G.g,mine=myPi();if(g.turn!==mine||!D.legal(g,i))return;
  sent={key:G.gid+":"+g.seq,at:Date.now()};
  OV.input(null);OV.bans(null);inFor="";banFor="";$("bPut").hidden=true;
  room.act({t:"put",gid:G.gid,seq:g.seq,i:i});paint();
}
var banFor="",inFor="";
function myTurnInput(g,mine){
  var col=g.P[mine].c,key=G.gid+":"+g.seq;
  if(inFor!==key){inFor=key;
    OV.input({col:col,can:function(i){
      var g=G&&G.g;if(!g)return "판이 없어요";
      if(g.b[i]!==-1) return "빈 자리가 아니에요";
      var w=D.why(g,i);return w?"금지된 자리예요 ("+w+")":true;
    },put:doPut});
  }
  if(banFor!==key){banFor=key;
    var list=[];if(g.rule!=="free"&&!(g.rule==="renju"&&col===1))for(var i=0;i<D.NN&&list.length<40;i++)if(g.b[i]===-1&&D.banned(g,i))list.push(i);
    OV.bans(list);
  }
}
function paintPlay(){
  fetchLooks();
  var g=G.g,mine=myPi(),key=G.gid+":"+g.seq;
  if(padFor!==G.gid){padFor=G.gid;setTimeout(fitPad,0);myBoard();srvSync();}
  stoneLooks();
  if(sent&&sent.key!==key) sent=null;
  if(G.phase==="play"&&overFor===G.gid) overFor=null;
  var caught=catchUp();
  if(caught&&turnKey!==key){turnKey=key;turnAt=Date.now();if(g.turn===mine&&!g.over)SND.sfx("turn");}
  $("hMode").textContent=D.RULES[g.rule]+" · 한 수 "+g.tl+"초"+(G.solo?" · 봇전":"");
  $("hChips").innerHTML=g.P.map(function(p,i){
    var c=p.c,res=g.over?(g.win<0?"무승부":g.win===i?"승":"패"):"";
    return '<div class="chip c'+c+(i===mine?" me":"")+(!g.over&&g.turn===i?" view":"")+'"><span class="n"><i class="st st'+c+'"></i>'+dnm(p.name,p.id)+'</span><span class="s">'+COLN[c]+" · "+D.stones(g,i)+'수'+(g.st[i].auto?" · 자동 "+g.st[i].auto:"")+(res?" · <b>"+res+"</b>":"")+'</span></div>';
  }).join("");
  var my=caught&&G.phase==="play"&&g.turn===mine&&!sent&&mine>=0,h;
  if(my){myTurnInput(g,mine);var a=OV.armed();h=a>=0?"한 번 더 누르거나 ‘여기 두기’를 누르세요":"내 차례예요 · "+COLN[g.P[mine].c]+"돌을 둘 자리를 누르세요";$("bPut").hidden=a<0;}
  else{if(inFor){OV.input(null);inFor="";}if(banFor){OV.bans(null);banFor="";}$("bPut").hidden=true;}
  if(!h) h=g.over&&caught?(g.win<0?"무승부입니다":dnm(nm(g.win),g.P[g.win].id)+" 승리 · "+ENDN[g.end]):caught?dnm(nm(g.turn),g.P[g.turn].id)+"의 차례"+(mine<0?" (구경 중)":""):"&nbsp;";
  var ft=$("fTurn");if(ft._h!==h){ft._h=h;ft.innerHTML=h;}
  $("bUndo").hidden=!G.solo||mine<0||!g.mv.length;
  $("bUndo").disabled=!!sent||OV.busy();
  $("bResign").hidden=mine<0||G.phase!=="play";
  srvSync();
  if(G.phase==="over"&&overFor!==G.gid&&caught){overFor=G.gid;var gid=G.gid;
    SND.sfx(g.win===mine?"win":g.win<0||mine<0?"over":"lose");
    setTimeout(function(){if(G&&G.phase==="over"&&G.gid===gid){openSheet(true);srvPractice();}},g.end==="five"?1300:300);}
  else if(sheetOpen&&G.phase==="over") openSheet(true);
}
function toast(t,cls){var el=$("toast");el.textContent=t;el.className="on "+(cls||"");clearTimeout(toastT);toastT=setTimeout(function(){el.className="";},1500);}
function sheetHTML(){
  var g=G.g,mine=myPi();
  return '<div class="sheetwrap"><table class="sheet"><thead><tr><th>결과</th><th>이름</th><th>돌</th><th>둔 수</th><th>자동</th></tr></thead><tbody>'+[0,1].map(function(s){
    var p=g.P[s],res=g.win<0?"무":g.win===s?"승":"패";
    return '<tr'+(s===mine?' class="me"':'')+'><td class="big">'+res+'</td><td class="nm">'+dnm(p.name,p.id,1)+'</td><td><i class="st st'+p.c+'"></i> '+COLN[p.c]+'</td><td class="num">'+D.stones(g,s)+'</td><td class="num">'+g.st[s].auto+'</td></tr>';
  }).join("")+'</tbody></table></div><p class="dim" style="margin:8px 0 0">'+ENDN[g.end]+' · 모두 '+g.mv.length+'수'+(G.und?' · 무르기를 써서 기록하지 않는 판이에요':'')+'</p>';
}
function openSheet(final){
  sheetOpen=true;
  var g=G.g;
  $("mTitle").textContent=g.win<0?"결과 · 무승부":"결과 · 1등 "+nm(g.win);
  $("mBody").innerHTML=sheetHTML();
  var b="";
  if(final){
    b+=G.host===me?'<button class="btn pri" id="mAgain">한 판 더</button>':'<p class="dim" style="flex:1 1 100%">방장이 다시 시작하기를 기다리는 중입니다.</p>';
    b+='<button class="btn ghost" id="mLeave">나가기</button><button class="btn ghost" id="mClose">판 보기</button>';
  }else b='<button class="btn" id="mClose">닫기</button>';
  $("mBtns").innerHTML=b;$("modal").hidden=false;
}

/* ───── 서버 전적 ─────
   사람끼리(로그인한 사람 2명) 한 판: 시작할 때 자리를 잡고(g3o_open), 끝나면 둘 다 결과(둔 수 전부)를 알립니다(g3o_report).
   서버는 둔 수를 처음부터 다시 놓아 보고(차례·빈 칸·다섯 줄), 두 사람 알림이 같을 때만 기록합니다(g3o_close).
   금지된 자리(삼삼 등)는 서버가 다시 보지 않습니다. 서버 기능이 없거나 안 되면 기록만 안 남습니다. */
var SRV=!NODB&&(((N.NS==="live"||(N.PV&&N.NS==="pv"))&&!/^zz/i.test(me))||(Q.has("srv")&&!N.PV)),sv=null,pracFor=null;
function rpc(n,a){return N.sb().then(function(c){return c.rpc(n,a);}).then(function(r){if(r.error)throw r.error;return r.data;});}
function scid(x){return String(x||me).toLowerCase().replace(/[^a-z0-9]/g,"").slice(0,40);}
function humans(g){var n=0;for(var i=0;i<2;i++)if(!g.P[i].bot)n++;return n;}
/* 두 사람 기기에서 똑같이 나오는 결과 */
function resultOf(g){
  var o={mv:D.mvStr(g),end:g.end,s:{}};
  D.ranking(g).forEach(function(r){var p=g.P[r.s];o.s[scid(p.id)]={c:p.c,r:r.rank};});
  return o;
}
function srvSync(){
  if(!SRV||!G||!G.g||G.solo) return;
  var g=G.g,mine=myPi(); if(mine<0||humans(g)<2||scid().length<8) return;
  var key=G.code+":"+G.gid,s=sv;
  if(!s||s.key!==key){
    if(G.phase!=="play") return;
    s=sv={key:key,secret:null,dead:false,done:false};
    rpc("g3o_open",{p_key:key,p_cid:scid(),p_mode:g.rule}).then(function(d){if(d&&d.secret){s.secret=d.secret;if(G&&G.g)srvSync();}else s.dead=true;},function(){s.dead=true;});
    return;
  }
  if(G.phase==="over"&&s.secret&&!s.dead&&!s.done&&g.end!=="draw"){s.done=true;
    rpc("g3o_report",{p_key:s.key,p_cid:scid(),p_secret:s.secret,p_res:resultOf(g)}).then(function(){srvClose(s,0);},function(){s.done=false;});}
}
function srvClose(s,n){
  rpc("g3o_close",{p_key:s.key,p_cid:scid(),p_secret:s.secret}).then(function(r){
    if(r&&r.wait&&n<30) setTimeout(function(){srvClose(s,n+1);},4000); else srvAfter(r&&r.saved>0);
  },function(){if(n<6)setTimeout(function(){srvClose(s,n+1);},5000);});
}
/* 판 중에 나가면 서버에도 기권을 알림 */
function srvQuit(){var s=sv;if(s&&s.secret&&!s.done&&G&&G.phase==="play"&&s.key===G.code+":"+G.gid){s.done=true;rpc("g3o_report",{p_key:s.key,p_cid:scid(),p_secret:s.secret,p_res:null}).then(null,function(){});}}
/* 봇하고만 한 판: 로그인한 사람은 결과를 올립니다(적은 포인트, 하루 상한). 무르기를 쓴 판·무승부는 올리지 않음 */
function srvPractice(){
  if(!SRV||!acct||!G||!G.g||pracFor===G.gid||G.und) return;
  var g=G.g,mine=myPi(); if(mine<0||humans(g)!==1||g.win<0) return;
  pracFor=G.gid;
  var b=g.P[1-mine].bot||2,r=g.win===mine?1:2,n=D.stones(g,mine);
  rpc("g3_practice_add",{p_game:GAME,p_mode:g.rule,p_key:(G.code||"solo")+"-"+G.gid,p_level:b===1?"easy":b===3?"hard":"normal",
    p_bots:1,p_rank:r,p_score:n,p_stat:{c:g.P[mine].c,n:g.mv.length,s:n,f:g.end==="five"&&r===1?1:0}}).then(function(){srvAfter(true);},function(){});
}
function srvAfter(saved){
  if(!acct||!saved) return;
  rpc("g3o_claim",{}).then(function(a){
    if(a&&a.length) say("업적 달성: "+a.map(function(x){return x.name+" (+"+x.points+"P)";}).join(", "));
    return rpc("claim_level_rewards",{});
  }).then(function(l){if(l&&l.length) setTimeout(function(){say("레벨 보상: "+l.map(function(x){return x.name;}).join(", "));},2800);},function(){});
}

/* ───── 순위 · 전적 · 업적 화면 ───── */
var recTab="rank",recPer="week";
var PERN={day:"오늘",week:"이번 주",month:"이번 달",all:"전체"};
function recOpen(){
  sheetOpen=false;$("mTitle").textContent="오목 기록";
  $("mBody").innerHTML='<div class="seg" id="recTabs">'+[["rank","순위"],["hist","내 전적"],["ach","업적"]].map(function(t){return '<button data-tab="'+t[0]+'"'+(recTab===t[0]?' class="on"':'')+'>'+t[1]+'</button>';}).join("")+'</div>'+
    '<div class="seg" id="recPer" style="margin-top:6px"'+(recTab==="rank"?"":" hidden")+'>'+Object.keys(PERN).map(function(k){return '<button data-per="'+k+'"'+(recPer===k?' class="on"':'')+'>'+PERN[k]+'</button>';}).join("")+'</div><div id="recBox" class="sheetwrap" style="margin-top:8px;min-height:120px"><p class="dim">불러오는 중…</p></div>';
  $("mBtns").innerHTML='<button class="btn" id="mClose">닫기</button>';$("modal").hidden=false;
  var tab=recTab,per=recPer,box=$("recBox");
  function put(h){if(recTab===tab&&recPer===per&&$("recBox")===box)box.innerHTML=h;}
  function none(t){put('<p class="dim">'+t+'</p>');}
  function fail(){none("기록을 불러오지 못했습니다. (서버 준비 중이거나 인터넷 문제)");}
  if(NODB){none("서버를 쓰지 않는 시험 주소입니다.");return;}
  if(tab==="hist"&&!acct){none("로그인하면 내 전적이 남습니다.");return;}
  if(tab==="rank") rpc("g3_rank_board",{p_game:GAME,p_period:per,p_friends:false}).then(dprep).then(function(a){
    if(!a||!a.length) return none("아직 기록이 없습니다. 사람끼리 한 판(로그인한 사람 2명)이 순위에 들어갑니다.");
    put('<table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>이긴 판</th><th>판 수</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm">'+rkn(r)+'</td><td class="big">'+r.wins+'</td><td class="num">'+r.games+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else if(tab==="hist") rpc("g3_my_history",{p_game:GAME,p_limit:30}).then(function(a){
    if(!a||!a.length) return none("아직 전적이 없습니다.");
    var BL={"bot:easy":"봇전 쉬움","bot:normal":"봇전 보통","bot:hard":"봇전 어려움",match:"대전"};
    put('<table class="sheet"><thead><tr><th>날짜</th><th>종류</th><th>결과</th><th>돌</th><th>둔 수</th></tr></thead><tbody>'+a.map(function(r){
      var d=new Date(r.at),st=r.stat||{};
      return '<tr><td class="num">'+(d.getMonth()+1)+"/"+d.getDate()+'</td><td>'+(BL[r.kind]||"")+'</td><td class="big">'+(+r.rank===1?"승":"패")+'</td><td>'+(COLN[+st.c]||"")+'</td><td class="num">'+(+st.s||0)+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else N.sb().then(function(c){
    return Promise.all([c.from("achievements").select("id,name,descr,hidden,points,sort").eq("game",GAME).order("sort"),
      acct?c.from("user_achievements").select("ach_id").eq("user_id",acct.uid):Promise.resolve({data:[]})]);
  }).then(function(r){
    if(r[0].error) return fail();
    var a=r[0].data||[],got={};(r[1].data||[]).forEach(function(x){got[x.ach_id]=1;});
    if(!a.length) return none("업적이 아직 준비 중입니다.");
    put((acct?"":'<p class="dim">로그인하면 업적을 받을 수 있습니다.</p>')+'<table class="sheet"><tbody>'+a.map(function(x){
      var hide=x.hidden&&!got[x.id];
      return '<tr'+(got[x.id]?' class="me"':'')+'><td>'+(got[x.id]?"✔":"")+'</td><td class="nm" style="max-width:none;white-space:normal">'+esc(hide?"숨은 업적":x.name)+'<br><small class="dim" style="font-weight:400">'+esc(hide?"해내면 알 수 있어요":x.descr)+'</small></td><td class="num">'+x.points+'P</td></tr>';}).join("")+'</tbody></table>');
  },fail);
}

/* ───── 소리 ───── */
OV.onEvent=function(n){if(n==="put")SND.sfx("put");else if(n==="line")SND.sfx("line");};
OV.onBan=function(i,why){if(why&&why!==true){toast(why,"bad");SND.sfx("ban");}};
OV.onArm=function(i,why){if(i<0){paint();return;}if(why!==true){toast(why,"bad");SND.sfx("ban");OV.disarm();}else SND.sfx("click");paint();};
function sndLabel(){var t=SND.label();$("bSnd").textContent=t;$("bSnd0").textContent=t;}

/* ───── 꾸미기: 바둑판은 내 화면에만, 돌은 모두에게 ───── */
var CAT={board:{kind:"oboard",list:[["classic","기본 비자 판"],["maple","단풍 판"],["paper","한지 판"],["jade","옥빛 판"],["ebony","먹빛 판"],["night","밤하늘 판"],["gold","금박 판"]]},
  stone:{kind:"ostone",list:[["classic","기본 돌"],["shell","조개 돌"],["wood","나무 돌"],["glass","유리 돌"],["candy","사탕 돌"],["star","별빛 돌"],["gold","금테 돌"]]}};
var ACHN={om_wins_30:"업적 ‘판 위의 고수’",om_hard5:"업적 ‘돌담 넘기’"};
var SLOT={oboard:"board",ostone:"stone"},BASEL={board:"classic",stone:"classic"};
function known(tab,k){return CAT[tab].list.some(function(x){return x[0]===k;});}
var LK={},SHOP={tab:"board",sel:{},by:{},owned:{},eq:Object.assign({},BASEL),bal:null,busy:false,arm:null};
function rowsToLooks(rows){(rows||[]).forEach(function(r){var t=SLOT[r.slot],k=r.data&&r.data.k;if(!t||!known(t,k))return;(LK[r.user_id]=LK[r.user_id]||{})[t]=k;});}
function lookOf(pi){
  if(!G||!G.g||!G.g.P[pi]) return null;
  var id=G.g.P[pi].id,u=null;G.players.forEach(function(p){if(p.id===id)u=p.u;});
  if(id===me&&acct) u=acct.uid;
  return u?LK[u]:null;
}
var LKQ={};
function fetchLooks(){
  if(NODB||!G) return;
  var ids=[];G.players.forEach(function(p){if(p.u&&ids.indexOf(p.u)<0&&!LKQ[p.u])ids.push(p.u);});
  if(acct&&ids.indexOf(acct.uid)<0&&!LKQ[acct.uid])ids.push(acct.uid);
  if(!ids.length) return;
  ids.forEach(function(u){LKQ[u]=1;});
  rpc("g3_looks",{ids:ids}).then(function(rows){ids.forEach(function(u){LK[u]={};});rowsToLooks(rows);if(G&&G.phase!=="lobby")paint();},function(){ids.forEach(function(u){delete LKQ[u];});});
}
function myLookLoad(){
  if(NODB||!acct) return Promise.resolve();
  return rpc("g3_looks",{ids:[acct.uid]}).then(function(rows){LK[acct.uid]={};rowsToLooks(rows);SHOP.eq=Object.assign({},BASEL,LK[acct.uid]);},function(){});
}
function shopLoad(){
  if(NODB) return Promise.resolve();
  return N.sb().then(function(c){
    var jobs=[c.from("items").select("id,kind,name,price,data").in("kind",["oboard","ostone"])];
    if(acct) jobs.push(rpc("g3_claim_items",{}).then(null,function(){}).then(function(){return rpc("claim_level_rewards",{}).then(null,function(){});})
      .then(function(){return Promise.all([c.from("owned").select("item_id").eq("user_id",acct.uid),rpc("my_points",{}).then(null,function(){return null;}),myLookLoad()]);}));
    return Promise.all(jobs);
  }).then(function(r){
    SHOP.by={};((r[0]&&r[0].data)||[]).forEach(function(it){var t=SLOT[it.kind],k=it.data&&it.data.k;if(t&&known(t,k))SHOP.by[t+":"+k]=it;});
    if(r[1]){SHOP.owned={};((r[1][0]&&r[1][0].data)||[]).forEach(function(o){SHOP.owned[o.item_id]=true;});
      var p=r[1][1];SHOP.bal=p&&typeof p.balance==="number"?p.balance:null;}
    },function(){});
}
function shopState(t,k){
  var eq=SHOP.eq[t]===k;
  if(k==="classic") return {st:eq?"eq":"own",txt:"기본",def:true};
  var it=SHOP.by[t+":"+k];
  if(!it) return {st:"none",txt:NODB?"":"준비 중"};
  if(SHOP.owned[it.id]) return {st:eq?"eq":"own",txt:eq?"장착 중":"가진 것",it:it};
  var d=it.data||{};
  if(d.ach) return {st:"rew",txt:ACHN[d.ach]||"업적 보상",it:it};
  if(d.lv) return {st:"rew",txt:"레벨 "+d.lv+" 보상",it:it};
  return {st:"buy",txt:it.price+"P",it:it};
}
function myBoard(){OV.setBoard(SHOP.eq.board);}
function myStones(){OV.setStones(SHOP.eq.stone,SHOP.eq.stone);}
function lookNow(){OV.setBoard(SHOP.sel.board);OV.setStones(SHOP.sel.stone,SHOP.sel.stone);}
function swatch(t,k){
  if(t==="board"){var a=OV.BOARDS[k];return "linear-gradient("+a.ln+" 0 0) center/2px 100% no-repeat,linear-gradient("+a.ln+" 0 0) center/100% 2px no-repeat,"+a.wood;}
  var b=OV.STONES[k];return "radial-gradient(circle at 30% 50%,"+b[0].c+" 0 30%,transparent 31%),radial-gradient(circle at 70% 50%,"+b[1].c+" 0 30%,transparent 31%),#00000033";
}
function lookPaint(){
  Array.prototype.forEach.call($("lkTabs").children,function(b){b.classList.toggle("on",b.dataset.t===SHOP.tab);});
  var t=SHOP.tab,sel=SHOP.sel[t],b=$("lkAct"),s=shopState(t,sel);
  $("lkList").innerHTML=CAT[t].list.map(function(it){
    var q=shopState(t,it[0]);
    return '<button data-k="'+it[0]+'" class="'+(sel===it[0]?"on ":"")+"s-"+q.st+'"><i style="background:'+swatch(t,it[0])+'"></i><span>'+it[1]+'</span><small>'+(q.st==="eq"?"장착 중":q.txt)+'</small></button>';
  }).join("");
  $("lkBal").textContent=NODB?"시험 주소 · 입혀 보기만":!acct?"로그인하면 사고 장착할 수 있어요":SHOP.bal==null?"":"내 포인트 "+SHOP.bal.toLocaleString()+"P";
  b.hidden=false;var can=acct&&!NODB&&!SHOP.busy;
  if(s.st==="eq"){b.textContent="장착 중";b.disabled=true;}
  else if(s.st==="own"){b.textContent="장착";b.disabled=!can;}
  else if(s.st==="buy"){var short=SHOP.bal!=null&&SHOP.bal<s.it.price;b.textContent=short?"포인트 부족 ("+s.it.price+"P)":SHOP.arm===s.it.id?"한 번 더 누르면 삽니다":"사기 "+s.it.price+"P";b.disabled=!can||short;}
  else{b.textContent=s.st==="rew"?s.txt:"준비 중";b.disabled=true;}
}
function lookPick(k){SHOP.sel[SHOP.tab]=k;SHOP.arm=null;lookNow();lookPaint();}
function lookAct(){
  var t=SHOP.tab,k=SHOP.sel[t],s=k&&shopState(t,k);if(!s||!acct||SHOP.busy)return;
  if(s.st==="buy"){
    if(SHOP.arm!==s.it.id){SHOP.arm=s.it.id;lookPaint();return;}
    SHOP.busy=true;SHOP.arm=null;lookPaint();
    rpc("buy_item",{item:s.it.id}).then(function(){SHOP.owned[s.it.id]=true;SND.sfx("good");return rpc("my_points",{});})
      .then(function(p){if(p&&typeof p.balance==="number")SHOP.bal=p.balance;},function(e){say("사지 못했습니다. "+(e&&e.message||""));})
      .then(function(){SHOP.busy=false;lookPaint();});
  }else if(s.st==="own"){
    SHOP.busy=true;lookPaint();
    rpc("g3_equip_set",{p_slot:CAT[t].kind,p_item:s.def?null:s.it.id}).then(function(){SHOP.eq[t]=k;(LK[acct.uid]=LK[acct.uid]||{})[t]=k;SND.sfx("click");},function(e){say("장착하지 못했습니다. "+(e&&e.message||""));})
      .then(function(){SHOP.busy=false;lookPaint();});
  }
}
function lookOpen(){
  if(locked()||!OV.ready())return;
  SHOP.sel=Object.assign({},SHOP.eq);SHOP.arm=null;
  show("look");lookPaint();OV.demo();OV.setPad(56,$("look").querySelector(".lkSheet").offsetHeight);lookNow();
  shopLoad().then(function(){if(!$("look").hidden)lookPaint();});
}
function lookClose(){OV.demo();myBoard();myStones();show("home");fitPad();}

/* ───── 혼자 하기 창 ───── */
var soloRule="std";
function soloOpen(){
  if(locked()) return;
  sheetOpen=false;$("mTitle").textContent="혼자 하기";
  $("mBody").innerHTML='<h2>봇 수준</h2><div class="seg" id="sLv">'+[1,2,3].map(function(l){return '<button data-lv="'+l+'"'+(soloLv===l?' class="on"':'')+'>'+LVN[l]+'</button>';}).join("")+'</div>'+
    '<h2>내 돌</h2><div class="seg" id="sCol">'+[["0","흑 (먼저)"],["1","백"],["2","무작위"]].map(function(c){return '<button data-col="'+c[0]+'"'+(soloCol===+c[0]?' class="on"':'')+'>'+c[1]+'</button>';}).join("")+'</div>'+
    '<h2>규칙</h2><div class="seg" id="sRule">'+["free","std","renju"].map(function(r){return '<button data-rule="'+r+'"'+(soloRule===r?' class="on"':'')+'>'+D.RULES[r]+'</button>';}).join("")+'</div>'+
    '<p class="dim">'+RULED[soloRule]+' 봇전에서는 ‘무르기’를 쓸 수 있어요(쓴 판은 기록하지 않아요).</p>';
  $("mBtns").innerHTML='<button class="btn pri" id="mSolo">시작</button><button class="btn ghost" id="mClose">닫기</button>';$("modal").hidden=false;
}

/* ───── 버튼 ───── */
function on(id,ev,f){$(id).addEventListener(ev,f);}
on("bSolo","click",soloOpen);on("bMake","click",startRoom);
on("bJoin","click",function(){joinRoom($("code").value);});
on("rooms","click",function(e){var b=e.target.closest("[data-code]");if(b){if(b.dataset.w==="1")N.wantWatch=1;joinRoom(b.dataset.code);}});
on("bLeave","click",leave);
on("bQuit","click",function(){if(G&&G.phase==="play"&&myPi()>=0&&!G.solo&&!confirm("판 중에 나가면 기권으로 집니다. 나갈까요?"))return;leave();});
on("bStart","click",function(){if(room)room.act({t:"start"});});
on("bBot","click",function(){room.act({t:"bot+"});});
on("rPlayers","click",function(e){var b=e.target.closest("[data-del]");if(b)room.act({t:"bot-",id:b.dataset.del});});
on("rPlayers","change",function(e){var s=e.target.closest("[data-bot]");if(s)room.act({t:"botlv",id:s.dataset.bot,lv:+s.value});});
on("oRule","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",rule:b.dataset.v});});
on("oTl","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",tl:+b.dataset.v});});
on("oPub","change",function(e){room.act({t:"opts",pub:e.target.checked});});
on("bCopy","click",function(){
  var u=location.origin+location.pathname+location.search+"#"+G.code;
  if(navigator.clipboard) navigator.clipboard.writeText(u).then(function(){say("초대 링크를 복사했습니다.");},function(){say(u);}); else say(u);
});
on("bRec","click",recOpen);
on("bPut","click",function(){var a=OV.armed();if(a>=0)doPut(a);});
on("bUndo","click",function(){if(G&&G.solo&&!sent&&!OV.busy())room.act({t:"undo",gid:G.gid});});
var resignArm=0;
on("bResign","click",function(){
  if(!G||G.phase!=="play"||myPi()<0) return;
  if(Date.now()-resignArm>2500){resignArm=Date.now();$("bResign").textContent="한 번 더 누르면 기권";setTimeout(function(){$("bResign").textContent="기권";},2500);return;}
  resignArm=0;$("bResign").textContent="기권";room.act({t:"resign",gid:G.gid});
});
on("bLook","click",lookOpen);
on("lkBack","click",lookClose);
on("lkAct","click",lookAct);
$("lkTabs").addEventListener("click",function(e){var b=e.target.closest("button");if(b){SHOP.tab=b.dataset.t;SHOP.arm=null;lookPaint();}});
$("lkList").addEventListener("click",function(e){var b=e.target.closest("button");if(b)lookPick(b.dataset.k);});
on("mBody","click",function(e){
  var b=e.target.closest("[data-tab],[data-per],[data-lv],[data-col],[data-rule]");if(!b)return;
  if(b.dataset.lv){soloLv=+b.dataset.lv;soloOpen();return;}
  if(b.dataset.col){soloCol=+b.dataset.col;soloOpen();return;}
  if(b.dataset.rule){soloRule=b.dataset.rule;soloOpen();return;}
  if(b.dataset.tab)recTab=b.dataset.tab;else recPer=b.dataset.per;recOpen();
});
on("mBtns","click",function(e){
  var id=e.target.id;
  if(id==="mClose"){sheetOpen=false;$("modal").hidden=true;}
  else if(id==="mAgain"){room.act({t:"again"});if(G&&G.solo){G.bk=soloCol===2?rand2():soloCol;setTimeout(function(){if(room&&G&&G.phase==="lobby")room.act({t:"start"});},50);}}
  else if(id==="mLeave"){leave();}
  else if(id==="mSolo"){$("modal").hidden=true;store("g3-omok-solo",soloLv+","+soloCol+","+soloRule);startSolo(soloLv,soloCol);}
});
function sndNext(){SND.setMode(SND.mode()+1);sndLabel();SND.sfx("click");}
on("bSnd","click",sndNext);on("bSnd0","click",sndNext);
on("nick","change",function(){store("g3-name",myName());});
setInterval(function(){
  if(!G||G.phase==="lobby"||!G.g) return;
  if(sent&&Date.now()-sent.at>4000){sent=null;paint();}
  var el=$("fTimer");
  if(G.phase!=="play"||OV.busy()){el.style.visibility="hidden";return;}
  var left=Math.max(0,Math.min(1,1-(Date.now()-turnAt)/(G.g.tl*1000)));
  el.style.visibility="visible";el.firstChild.style.transform="scaleX("+left+")";el.classList.toggle("low",left<0.25);
  var sec=$("fSec"),s=Math.ceil(left*G.g.tl);if(sec._s!==s){sec._s=s;sec.textContent=s+"초";}
},200);

/* ───── 시작 ───── */
$("nick").value=clean(Q.get("name")||store("g3-name")||("손님"+Math.floor(100+Math.random()*900)));
(function(){var s=String(store("g3-omok-solo")||"").split(",");if(LVN[+s[0]])soloLv=+s[0];if(s[1]==="0"||s[1]==="1"||s[1]==="2")soloCol=+s[1];if(D.RULES[s[2]])soloRule=s[2];})();
function fitPad(){if(!$("look").hidden)return;var pl=!$("play").hidden,wide=innerHeight<=520,h=pl?$("hud").getBoundingClientRect().height:20,f=pl&&!wide?$("foot").getBoundingClientRect().height:8;OV.setPad(Math.round(h)+4,Math.round(f)+4);}
window.G3CHAT.init({cid:me,name:myName,say:say});
N.account().then(function(a){if(!a)return;acct=a;if(room&&G&&G.phase==="lobby")room.act({t:"hello",name:clean(a.name),u:a.uid});myLookLoad().then(function(){if($("look").hidden){myBoard();if(!G)myStones();}});$("nick").value=clean(a.name);$("nick").disabled=true;$("nick").title="로그인한 계정의 별명입니다";});
SND.play(GAME);sndLabel();
OV.init($("cv")).then(function(){OV.demo();fitPad();myBoard();paint();if(Q.has("look")&&!location.hash&&!G)N.account().then(function(){setTimeout(function(){if(!G&&$("look").hidden)lookOpen();},50);});},function(){say("3D 도구를 받지 못했습니다. 인터넷을 확인하고 새로고침해 주세요.");});
window.addEventListener("resize",function(){setTimeout(fitPad,50);});
new MutationObserver(function(){fitPad();}).observe($("play"),{attributes:true,attributeFilter:["hidden"]});
if(Q.has("debug")) window.__g3={state:function(){return G;},room:function(){return room;},view:function(){return {vg:vg,vm:vm,sent:sent};},me:me,put:doPut,solo:startSolo,D:D,OV:OV};
var h0=location.hash.replace("#","");
if(h0.length===5&&!NODB&&window.G3PVLOCK){window.addEventListener("g3pvopen",function(){if(!room)joinRoom(h0);});startWatch();}
else if(h0.length===5&&!NODB) joinRoom(h0); else startWatch();
window.addEventListener("g3deco",function(){try{paint();}catch(e){}});
})();
