/* 루도: 방 규칙(방장 쪽)과 화면 연결. 놀이 규칙은 engine.js, 3D 는 view.js */
(function(){
"use strict";
var D=window.LUDO,N=window.G3NET,Q=N.Q,me=N.cid(),LV=window.LV;
var COLORS=LV.COL;
var BOTN=["봇 초롱","봇 다람","봇 모루","봇 여울"];
var LVN={1:"쉬움",2:"보통",3:"어려움"}, BLOCKN=["건너뛰기 가능","내 말은 못 건너뜀","모든 말 못 건너뜀"],STARTN={auto:"저절로 나오기",three:"6 나올 때까지 3번",one:"6 나올 때까지 1번"},ENDN={f:"1등 나오면 끝",a:"모두 골인할 때까지"};
var TURN_MS=+Q.get("turn")||20000, BOT_MS=Q.has("bot")?+Q.get("bot"):650, NODB=Q.has("nodb"), MAXP=4;
var acct=null,room=null,G=null,padFor=null,watch=null,overFor=null,sheetOpen=false,msgT=0,toastT=0,SND=window.G3SND;
/* 화면에 어디까지 보여 줬나: vg = 판 번호, vn = 마지막으로 보여 준 일의 번호 */
var vg=null,vn=0,sent=null,turnKey="",turnAt=0;
LV.speed=+Q.get("speed")||1;
var $=function(id){return document.getElementById(id);};
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
/* 이름에 칭호·닉네임 효과(G3DECO). t 가 참이면 칭호까지 */
function uidOf(id){var u=null;if(G&&G.players)G.players.forEach(function(p){if(p.id===id)u=p.u||null;});if(id===me&&acct)u=acct.uid;return u;}
function dnm(name,id,t){var D=window.G3DECO;return D?(t?D.nameHTML(name,uidOf(id)):D.nickHTML(name,uidOf(id))):esc(name);}
function dprep(a){return window.G3DECO&&window.G3DECO.prep&&Array.isArray(a)?window.G3DECO.prep(a.map(function(r){return r.user_id;})).then(function(){return a;}):a;}
function rkn(r){var D=window.G3DECO;return D&&r.user_id?D.nameHTML(r.name,r.user_id):esc(r.name);}
function clean(s){return String(s||"").replace(/[<>\u0000-\u001f]/g,"").trim().slice(0,10)||"손님";}
function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null;}}
function myName(){return clean($("nick").value);}
function say(t){var m=$("msg");m.textContent=t;m.hidden=false;clearTimeout(msgT);msgT=setTimeout(function(){m.hidden=true;},2600);}

/* ───── 방장 쪽 규칙 ───── */
var absent={},away={},hostBusy=false;
function dice(){try{var b=new Uint32Array(1);do{crypto.getRandomValues(b);}while(b[0]>=4294967292);return b[0]%6+1;}catch(e){return 1+Math.floor(Math.random()*6);}}
/* 방금 일이 화면에 다 나오는 데 걸리는 시간(대략) */
function stamp(G,now){
  var ms=0,n0=G.sn&&G.sn[0]===G.gid?G.sn[1]:0;
  G.g.ev.forEach(function(e){if(e.i>n0)ms+=e.t==="roll"?1100+(e.x?700:0):(e.a<0?400:(e.b-e.a)*160)+(e.h.length?700:0)+150;});
  G.sn=[G.gid,G.g.en];
  G.next=now+ms*LV.speed;G.dl=G.next+TURN_MS;
  if(G.g.over) G.phase="over";
}
function seatOf(G,id){for(var i=0;i<G.g.P.length;i++)if(G.g.P[i].id===id)return i;return -1;}
function reduce(G,from,a){
  var host=from===G.host,i,g=G.g;
  switch(a.t){
    case "hello":
      for(i=0;i<G.players.length;i++) if(G.players[i].id===from){ if(G.phase==="lobby"){G.players[i].name=clean(a.name);G.players[i].u=uidOk(a.u);} return true; }
      if(G.phase!=="lobby"||G.players.length>=MAXP) return false;
      G.players.push({id:from,name:clean(a.name),bot:0,u:uidOk(a.u)}); return true;
    case "leave":
      if(G.phase!=="lobby") return false;
      G.players=G.players.filter(function(p){return p.id!==from;}); return true;
    case "opts":
      if(!host||G.phase!=="lobby") return false;
      if(BLOCKN[a.block]) G.opts.block=a.block;
      if(STARTN.hasOwnProperty(a.start)) G.opts.start=a.start;
      if(ENDN.hasOwnProperty(a.end)) G.opts.end=a.end;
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
      if(!host||G.phase!=="lobby"||G.players.length<2) return false;
      G.gid=String(Math.floor(Date.now()/100));
      G.g=D.newGame(G.players,{block:G.opts.block,start:G.opts.start,end:G.opts.end,first:+G.gid%G.players.length});
      G.srv=a.srv?1:0; G.phase="play"; away={}; absent={}; stamp(G,Date.now()); return true;
    case "srvoff":                              /* 서버 주사위가 안 되면 방장 기기 주사위로 이어 감(기록은 안 남음) */
      if(G.phase!=="play"||!G.srv||a.gid!==G.gid) return false;
      G.srv=0; return true;
    case "roll": case "move":
      if(G.phase!=="play"||a.gid!==G.gid) return false;
      var byHost=host&&typeof a.as==="number";
      i=byHost?a.as:seatOf(G,from);
      if(i!==g.turn) return false;
      if(!byHost) delete away[i];
      if(a.t==="roll"){
        if(a.seq!==g.seq||g.die) return false;       /* 같은 굴림이 두 번 오면 무시 */
        if(!D.roll(g,G.srv?a.d:dice())) return false;
      }else{
        if(a.seq!==g.seq||!g.die||!D.move(g,a.k)) return false;
      }
      G.away=Object.keys(away).map(Number);
      stamp(G,Date.now()); return true;
    case "again":
      if(!host||G.phase!=="over") return false;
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
  var g=G.g;i=g.turn;p=g.P[i];
  var here=p.bot||ctx.solo||ctx.present[p.id];
  if(here) delete absent[p.id]; else if(!absent[p.id]) absent[p.id]=now;
  var auto=p.bot?now>=G.next+BOT_MS:now>G.dl+1500||(!here&&now-absent[p.id]>6000&&(!G.srv||away[i])&&now>=G.next+BOT_MS);
  if(!auto||hostBusy) return false;
  if(!p.bot) away[i]=1;
  play(g.turn,g.die?"move":"roll",g.die?D.bot(g,p.bot||2):0,true);
  return false;                                 /* play 가 방에 알림 */
}
/* 굴리기·옮기기 한 번. 서버 주사위를 쓰는 판이면 서버에 먼저 묻습니다 */
function play(seat,what,k,byHost){
  var g=G.g,gid=G.gid,seq=g.seq,rm=room,a={t:what,gid:gid,seq:seq};
  if(what==="move") a.k=k;
  if(byHost) a.as=seat;
  if(!G.srv){rm.act(a);return;}
  if(byHost) hostBusy=true;
  srvPlay(what,seq,k,0).then(function(d){
    hostBusy=false;if(room!==rm||!G||G.gid!==gid)return;
    if(what==="roll")a.d=d;rm.act(a);
  },function(){hostBusy=false;if(room===rm&&G&&G.gid===gid){sent=null;rm.act({t:"srvoff",gid:gid});}});
}
function uidOk(u){return typeof u==="string"&&/^[0-9a-f-]{36}$/.test(u)?u:null;}
function newRoomState(){return {v:1,host:me,code:"",pub:true,phase:"lobby",opts:{block:0,start:"auto",end:"f"},players:[{id:me,name:myName(),bot:0,u:acct?acct.uid:null}],g:null,bn:0};}

/* ───── 들어가기·나가기 ───── */
function makeRoom(){
  store("g3-name",myName());
  return new N.Room({game:"ludo",cid:me,name:myName(),uid:function(){return acct?acct.uid:null;},reduce:reduce,tick:tick,
    onState:function(g){G=g;paint();},
    onChat:function(p){window.G3CHAT.onRoomMsg(p);},
    onError:function(m){say(m);leave();}});
}
function stopWatch(){if(watch){watch.close();watch=null;}}
function locked(){if(window.G3PVLOCK){say("미리보기는 관리자 계정으로 로그인해야 열립니다.");return true;}return false;}
function startSolo(){
  if(locked()) return;
  stopWatch();room=makeRoom();var s=newRoomState();s.pub=false;s.solo=true;s.bn=1;
  s.players.push({id:"bot1",name:BOTN[0],bot:2});room.solo_(s);window.G3CHAT.setRoom(null);
}
/* 손님은 계정이 쓰는 별명을 쓸 수 없습니다(라운지와 같은 규칙). 확인이 안 되면 막지 않습니다 */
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
  if(room){room.leave();room=null;}
  window.G3CHAT.setRoom(null);
  G=null;vg=null;sent=null;hostBusy=false;overFor=null;sheetOpen=false;$("modal").hidden=true;
  if(location.hash) history.replaceState(null,"",location.pathname+location.search);
  LV.demo();myBoard();
  paint();startWatch();
}
function startWatch(){
  if(NODB||watch) return;
  watch=N.watchRooms("ludo",me,function(list){
    var el=$("rooms");
    if(!list.length){el.innerHTML='<p class="dim">지금 열려 있는 방이 없습니다.</p>';return;}
    el.innerHTML=list.slice(0,12).map(function(r){var x='<button class="btn sm" data-code="'+esc(r.code)+'"><span>'+esc(r.name)+'의 방 · '+(BLOCKN[r.block]||BLOCKN[0])+'</span><span>'+(+r.n||0)+'/4 '+(r.st?"관전":"들어가기")+'</span></button>';return r.st?x:'<div class="rrow">'+x+'<button class="btn sm ghost rw" data-code="'+esc(r.code)+'" data-w="1">관전</button></div>';}).join("");
  });
}

/* ───── 그리기 ───── */
function show(id){["home","room","play","look"].forEach(function(k){$(k).hidden=k!==id;});document.body.classList.toggle("playing",id==="play");document.body.classList.toggle("looking",id==="look");}
function myPi(){if(!G||!G.g)return -1;return seatOf(G,me);}
function paint(){
  if(!G){if($("look").hidden)show("home");return;}
  if(room&&room.isHost()&&!G.solo) room.advertise(G.pub&&G.phase!=="over"?{code:G.code,name:(G.players[0]||{}).name||"",n:G.players.length,block:G.opts.block,st:G.phase==="lobby"?0:1}:null);
  if(G.phase==="lobby"){show("room");paintRoom();$("modal").hidden=true;overFor=null;sheetOpen=false;if(vg){vg=null;sent=null;LV.demo();}return;}
  show("play");paintPlay();
}
function colorAt(i,n){return COLORS[n===2&&i===1?2:i];}
function paintRoom(){
  var host=G.host===me,n=G.players.length;
  $("rCode").textContent=G.solo?"봇전":G.code;
  $("bCopy").hidden=!!G.solo;
  $("rPlayers").innerHTML=G.players.map(function(p,i){
    var r='<div class="p"><span class="dot" style="background:'+colorAt(i,n)+'"></span><span class="nm">'+(window.G3DECO?window.G3DECO.nameHTML(p.name,p.u):esc(p.name))+'</span>';
    if(p.bot){
      if(host) r+='<select data-bot="'+esc(p.id)+'">'+[1,2,3].map(function(l){return '<option value="'+l+'"'+(p.bot===l?" selected":"")+'>'+LVN[l]+'</option>';}).join("")+'</select><button class="x" data-del="'+esc(p.id)+'" aria-label="봇 빼기">×</button>';
      else r+='<small>봇 · '+LVN[p.bot]+'</small>';
    }else r+='<small>'+(p.id===G.host?"방장":"")+(p.id===me?" (나)":"")+'</small>';
    return r+'</div>';
  }).join("");
  $("rHost").hidden=!host;
  $("bBot").disabled=n>=MAXP;
  Array.prototype.forEach.call($("oBlock").children,function(b){b.classList.toggle("on",+b.dataset.v===G.opts.block);});
  Array.prototype.forEach.call($("oStart").children,function(b){b.classList.toggle("on",b.dataset.v===G.opts.start);});
  Array.prototype.forEach.call($("oEnd").children,function(b){b.classList.toggle("on",b.dataset.v===G.opts.end);});
  $("oPubL").hidden=!!G.solo;$("oPub").checked=!!G.pub;
  $("oDesc").textContent=["앞에 있는 말을 건너뛸 수 있어요.","같은 색인 내 말은 건너뛸 수 없고, 상대 말은 건너뛸 수 있어요.","내 말도 상대 말도 건너뛸 수 없어요. 상대 말이 있는 칸에 딱 멈춰 잡는 건 돼요."][G.opts.block]+" "+{auto:"나와 있는 내 말이 없으면 차례에 하나가 저절로 나와요.",three:"모두 집에서 시작하고, 나와 있는 내 말이 없으면 6이 나올 때까지 세 번 굴려요.",one:"모두 집에서 시작하고, 나와 있는 내 말이 없어도 한 번만 굴려요. 오래 걸릴 수 있어요."}[G.opts.start]+" "+{f:"1등이 나오면 끝나고, 나머지는 들어간 말이 많은 순서예요(같으면 같은 등수).",a:"등수가 모두 정해질 때까지 계속해요."}[G.opts.end];
  $("rInfo").textContent=n<2?"두 명부터 시작할 수 있습니다.":host?"":"방장이 시작하기를 기다리는 중입니다.";
  $("bStart").hidden=!host;$("bStart").disabled=n<2;
}
function setupView(){
  var g=G.g,mine=myPi();
  return LV.setup(g.P.map(function(p,i){return {c:p.c,look:(lookOf(i)||{}).token};}),g.k,mine>=0?g.P[mine].c:0);
}
/* 아직 안 보여 준 일을 하나씩 보여 줍니다. 다 보여 줬으면 true */
function advance(){
  var g=G.g; if(!LV.ready()||LV.busy()) return false;
  if(vg!==G.gid){vg=G.gid;vn=g.en;sent=null;setupView();LV.snap(g.pos);}
  var e=null,i;for(i=0;i<g.ev.length;i++)if(g.ev[i].i===vn+1)e=g.ev[i];
  if(!e){
    var moved=setupView();                       /* 꾸미기가 늦게 도착했을 때 */
    if(vn!==g.en||moved){vn=g.en;LV.snap(g.pos);}
    return true;
  }
  var gid=G.gid,fin=function(){if(!G||!G.g||G.gid!==gid)return;vn=e.i;after(e);setTimeout(paint,0);};
  if(e.t==="roll") LV.roll(e.d,fin); else LV.move(e,fin);
  return false;
}
function nm(s){return G.g.P[s].name;}
function after(e){
  var mine=myPi();
  if(e.t==="roll"){
    if(e.d===6) SND.sfx("lsix");
    if(e.x==="try") toast(e.d+" · 6이 나와야 해요 ("+(e.n+1)+"/3번째 굴리기)","");
    else if(e.x==="none") toast(e.d===6?"움직일 말이 없어요 · 6이라서 한 번 더":e.d+" · 움직일 말이 없어요","");
  }else if(e.h.length){
    var lost=e.h.some(function(h){return h[0]===mine;});
    toast(e.s===mine?(e.x==="again"?"잡았다! 6이라서 한 번 더":"잡았다!"):lost?nm(e.s)+"에게 잡혔어요":nm(e.s)+" → "+nm(e.h[0][0])+" 잡음",e.s===mine?"good":lost?"bad":"");
    if(e.s===mine) SND.sfx("good");
  }else if(e.x==="fin"){toast(e.s===mine?e.n+"등으로 골인!":nm(e.s)+" "+e.n+"등 골인",e.s===mine?"good":"");SND.sfx("fin");}
  else if(e.b>=40&&e.a<40&&e.x!=="win") toast(e.s===mine?(e.x==="again"?"도착! 6이라서 한 번 더":"도착!"):nm(e.s)+"의 말이 도착했어요",e.s===mine?"good":"");
  else if(e.x==="again"&&e.s===mine) toast("6이라서 한 번 더!","good");
  else if(e.auto&&e.s===mine) toast("나와 있는 말이 없어서 하나가 나왔어요","");
}
function act(what,k){
  if(!G||G.phase!=="play"||sent) return;
  var mine=myPi();if(G.g.turn!==mine)return;
  sent={key:G.gid+":"+G.g.seq+":"+(G.g.die?1:0),at:Date.now()};
  LV.pick(null);LV.canRoll(null);play(mine,what,k);paint();
}
function doRoll(){if(G&&G.g&&!G.g.die)act("roll");}
function doMove(k){if(G&&G.g&&G.g.die)act("move",k);}
function paintPlay(){
  fetchLooks();
  var g=G.g,mine=myPi(),key=G.gid+":"+g.seq+":"+(g.die?1:0)+":"+g.en;
  if(padFor!==G.gid){padFor=G.gid;setTimeout(fitPad,0);fetchLooks();myBoard();srvOpen();}
  if(sent&&sent.key!==G.gid+":"+g.seq+":"+(g.die?1:0)) sent=null;
  var caught=advance();
  if(caught&&turnKey!==key){turnKey=key;turnAt=Date.now();if(g.turn===mine&&!g.die&&!g.over)SND.sfx("turn");}
  var ne=g.ev.filter(function(x){return x.i===vn+1;})[0],seat=caught||!ne?g.turn:ne.s;
  LV.turn(g.over?-1:seat);
  $("hMode").textContent=BLOCKN[g.block]+" · "+ENDN[g.end];
  var aw=G.away||[],vpos=LV.ready()&&vg===G.gid?LV.state().pos:g.pos;
  $("hChips").innerHTML=g.P.map(function(p,i){
    var dots="",hn=(vpos[i]||[]).filter(function(x){return x>=40;}).length;for(var k=0;k<g.k;k++)dots+='<i class="'+(k<hn?"in":"")+'"></i>';
    return '<div class="chip'+(i===mine?" me":"")+(i===seat&&!g.over?" view":"")+'" style="--c:'+COLORS[p.c]+'"><span class="n">'+dnm(p.name,p.id)+(g.fin.indexOf(i)>=0?" · "+(g.fin.indexOf(i)+1)+"등":aw.indexOf(i)>=0?" (자동)":"")+'</span><span class="pips">'+dots+'</span></div>';
  }).join("");
  var my=caught&&G.phase==="play"&&g.turn===mine&&!sent,h,btn=false;
  if(my&&!g.die){LV.canRoll(doRoll);h="내 차례예요";btn=true;}
  else LV.canRoll(null);
  if(my&&g.die){
    var L=D.legal(g),hot=L.filter(function(k){var p=g.pos[mine][k];return D.hits(g,mine,D.dest(p,g.die)).length;}),one=L.every(function(k){return g.pos[mine][k]===g.pos[mine][L[0]];});
    if(one){doMoveSoon(L[0],key);h="말이 움직입니다";}
    else{var st=LV.state().pick;if(!st||st.join()!==L.join())LV.pick(mine,L,doMove,hot);h=hot.length?g.die+" · 빨간 테두리 말로 잡을 수 있어요":g.die+" · 움직일 말을 누르세요";}
  }else if(!LV.busy()) LV.pick(null);
  if(!h) h=g.over&&caught?"판이 끝났습니다":seat!==mine?dnm(nm(seat),G.g.P[seat].id)+"의 차례"+(mine<0?" (구경 중)":""):"&nbsp;";
  var ft=$("fTurn");if(ft._h!==h){ft._h=h;ft.innerHTML=h;}
  $("bRoll").style.visibility=btn?"visible":"hidden";
  srvFinish();
  if(G.phase==="over"&&overFor!==G.gid&&caught){overFor=G.gid;openSheet(true);SND.sfx("over");srvPractice();}
  else if(sheetOpen) openSheet(G.phase==="over"&&caught);
}
var soonKey="";
function doMoveSoon(k,key){if(soonKey===key)return;soonKey=key;var gid=G.gid,seq=G.g.seq;setTimeout(function(){if(G&&G.g&&G.gid===gid&&G.g.seq===seq&&G.g.die)doMove(k);},180);}
function toast(t,cls){var el=$("toast");el.textContent=t;el.className="on "+(cls||"");clearTimeout(toastT);toastT=setTimeout(function(){el.className="";},1500);}
function sheetHTML(){
  var g=G.g,mine=myPi();
  return '<div class="sheetwrap"><table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>도착</th><th>나아간 칸</th><th>잡음</th><th>잡힘</th></tr></thead><tbody>'+D.ranking(g).map(function(r){
    var t=g.st[r.s],p=g.P[r.s];
    return '<tr'+(r.s===mine?' class="me"':'')+'><td class="num">'+r.rank+'</td><td class="nm"><span style="color:'+COLORS[p.c]+'">●</span> '+dnm(p.name,p.id,1)+'</td><td class="big">'+r.home+'/'+g.k+'</td><td class="num">'+r.score+'</td><td class="num">'+t.cap+'</td><td class="num">'+t.lost+'</td></tr>';
  }).join("")+'</tbody></table></div>';
}
function openSheet(final){
  sheetOpen=true;
  var w=D.ranking(G.g).filter(function(r){return r.rank===1;}).map(function(r){return nm(r.s);});
  $("mTitle").textContent=final?"결과 · 1등 "+w.join(", "):"점수표";
  $("mBody").innerHTML=sheetHTML();
  var b="";
  if(final){
    b+=G.host===me?'<button class="btn pri" id="mAgain">한 판 더</button>':'<p class="dim" style="flex:1 1 100%">방장이 다시 시작하기를 기다리는 중입니다.</p>';
    b+='<button class="btn ghost" id="mLeave">나가기</button><button class="btn ghost" id="mClose">말판 보기</button>';
  }else b='<button class="btn" id="mClose">닫기</button>';
  $("mBtns").innerHTML=b;$("modal").hidden=false;
}

/* ───── 서버 주사위·심판 ─────
   로그인한 사람이 둘 이상인 방: 주사위를 서버가 굴리고 말 옮긴 것도 서버가 따로 적어, 그 기록으로 순위를 남깁니다.
   서버 기능이 아직 없거나 안 되면 방장 기기가 주사위를 굴리고 기록만 안 남습니다. */
var SRV=!NODB&&(((N.NS==="live"||(N.PV&&N.NS==="pv"))&&!/^zz/i.test(me))||Q.has("srv")),sv=null,pracFor=null;
function rpc(n,a){return N.sb().then(function(c){return c.rpc(n,a);}).then(function(r){if(r.error)throw r.error;return r.data;});}
function scid(){return String(me).toLowerCase().replace(/[^a-z0-9]/g,"").slice(0,40);}
function humans(g){var n=0;for(var i=0;i<g.P.length;i++)if(!g.P[i].bot)n++;return n;}
function users(){var n=0;G.players.forEach(function(p){if(!p.bot&&p.u)n++;});return n;}
/* 방장이 시작을 누를 때: 서버 기능이 있는지 먼저 봅니다(없으면 바로 시작) */
function hostStart(){
  var rm=room;
  if(!SRV||G.solo||users()<2){rm.act({t:"start"});return;}
  $("bStart").disabled=true;
  Promise.race([rpc("g3l_ready40",{}),wait(2500)]).then(null,function(){return false;}).then(function(ok){if(room===rm)rm.act({t:"start",srv:ok===true});});
}
function srvOpen(){
  if(!G.srv) return;
  var g=G.g,mine=myPi(),gid=G.gid;if(mine<0) return;
  var s=sv={gid:gid,key:G.code+":"+gid,secret:null,closing:false};
  s.p=(scid().length<8?Promise.reject():rpc("g3l_open",{p_key:s.key,p_cid:scid(),p_seat:mine,p_mode:g.mode,p_first:+gid%g.P.length,p_bots:g.P.map(function(p){return p.bot?1:0;})})).then(function(d){
    if(!d||!d.secret) throw new Error("open");s.secret=d.secret;
  });
  s.p.then(null,function(){if(G&&G.gid===gid&&room)room.act({t:"srvoff",gid:gid});});
}
function wait(ms){return new Promise(function(r){setTimeout(r,ms);});}
function srvPlay(what,seq,k,n){
  var s=sv;if(!s||!G||s.gid!==G.gid) return Promise.reject();
  return s.p.then(function(){
    var a={p_key:s.key,p_cid:scid(),p_secret:s.secret,p_seq:seq};if(what==="move")a.p_tok=k;
    return rpc(what==="roll"?"g3l_roll":"g3l_move",a);
  }).then(function(r){if(r&&r.err==="wait"&&n<25)return wait(900).then(function(){return srvPlay(what,seq,k,n+1);});if(!r||r.err)throw new Error("refused");return r.d;},
    function(e){if(n<9)return wait(700).then(function(){return srvPlay(what,seq,k,n+3);});throw e;});
}
function srvFinish(){
  var s=sv;if(!s||!G.srv||G.phase!=="over"||s.gid!==G.gid||s.closing||!s.secret) return;
  s.closing=true;srvClose(s,0);
}
function srvClose(s,n){
  rpc("g3l_close",{p_key:s.key,p_cid:scid(),p_secret:s.secret}).then(function(r){
    if(r&&r.wait&&n<6) setTimeout(function(){srvClose(s,n+1);},3000); else srvAfter(r&&r.saved>0);
  },function(){if(n<6)setTimeout(function(){srvClose(s,n+1);},5000);});
}
function stats(g,i){return {home:D.homeN(g,i),cap:g.st[i].cap,lost:g.st[i].lost,six:g.st[i].six};}
/* 봇하고만 한 판: 로그인한 사람은 결과를 올립니다(적은 포인트, 하루 상한) */
function srvPractice(){
  if(!SRV||!acct||!G||!G.g||pracFor===G.gid) return;
  var g=G.g,mine=myPi(); if(mine<0||humans(g)!==1||g.P.length<2) return;
  pracFor=G.gid;
  var lv=3,r=D.ranking(g).filter(function(x){return x.s===mine;})[0];
  g.P.forEach(function(p){if(p.bot)lv=Math.min(lv,p.bot);});
  rpc("g3_practice_add",{p_game:"ludo",p_mode:g.mode,p_key:(G.code||"solo")+"-"+G.gid,p_level:lv===1?"easy":lv===3?"hard":"normal",
    p_bots:g.P.length-1,p_rank:r.rank,p_score:r.score,p_stat:stats(g,mine)}).then(function(){srvAfter(true);},function(){});
}
/* 기록이 남은 뒤: 새로 딴 업적·레벨 보상을 알립니다 */
function srvAfter(saved){
  if(!acct||!saved) return;
  rpc("g3l_claim",{}).then(function(a){
    if(a&&a.length) say("업적 달성: "+a.map(function(x){return x.name+" (+"+x.points+"P)";}).join(", "));
    return rpc("claim_level_rewards",{});
  }).then(function(l){if(l&&l.length) setTimeout(function(){say("레벨 보상: "+l.map(function(x){return x.name;}).join(", "));},2800);},function(){});
}

/* ───── 순위 · 전적 · 업적 화면 ───── */
var recTab="rank",recPer="week";
var PERN={day:"오늘",week:"이번 주",month:"이번 달",all:"전체"};
function recOpen(){
  sheetOpen=false;$("mTitle").textContent="루도 기록";
  $("mBody").innerHTML='<div class="seg" id="recTabs">'+[["rank","순위"],["hist","내 전적"],["ach","업적"]].map(function(t){return '<button data-tab="'+t[0]+'"'+(recTab===t[0]?' class="on"':'')+'>'+t[1]+'</button>';}).join("")+'</div>'+
    '<div class="seg" id="recPer" style="margin-top:6px"'+(recTab==="rank"||recTab==="best"?"":" hidden")+'>'+Object.keys(PERN).map(function(k){return '<button data-per="'+k+'"'+(recPer===k?' class="on"':'')+'>'+PERN[k]+'</button>';}).join("")+'</div><div id="recBox" class="sheetwrap" style="margin-top:8px;min-height:120px"><p class="dim">불러오는 중…</p></div>';
  $("mBtns").innerHTML='<button class="btn" id="mClose">닫기</button>';$("modal").hidden=false;
  var tab=recTab,per=recPer,box=$("recBox");
  function put(h){if(recTab===tab&&recPer===per&&$("recBox")===box)box.innerHTML=h;}
  function none(t){put('<p class="dim">'+t+'</p>');}
  function fail(){none("기록을 불러오지 못했습니다. (서버 준비 중이거나 인터넷 문제)");}
  if(NODB){none("서버를 쓰지 않는 시험 주소입니다.");return;}
  if((tab==="hist")&&!acct){none("로그인하면 내 전적이 남습니다. 로그인은 요트 다이스 화면에서 할 수 있어요.");return;}
  if(tab==="rank") rpc("g3_rank_board",{p_game:"ludo",p_period:per,p_friends:false}).then(dprep).then(function(a){
    if(!a||!a.length) return none("아직 기록이 없습니다. 사람끼리 한 판(로그인한 사람 2명 이상)이 순위에 들어갑니다.");
    put('<table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>1등</th><th>판 수</th><th>평균 등수</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm">'+rkn(r)+'</td><td class="big">'+r.wins+'</td><td class="num">'+r.games+'</td><td class="num">'+r.avg_rank+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else if(tab==="hist") rpc("g3_my_history",{p_game:"ludo",p_limit:30}).then(function(a){
    if(!a||!a.length) return none("아직 전적이 없습니다.");
    var BL={"bot:easy":"봇전 쉬움","bot:normal":"봇전 보통","bot:hard":"봇전 어려움",match:"대전"};
    put('<table class="sheet"><thead><tr><th>날짜</th><th>종류</th><th>등수</th><th>도착한 말</th><th>잡은 말</th></tr></thead><tbody>'+a.map(function(r){
      var d=new Date(r.at),st=r.stat||{};
      return '<tr><td class="num">'+(d.getMonth()+1)+"/"+d.getDate()+'</td><td>'+(BL[r.kind]||"")+'</td><td class="num">'+(+r.rank)+"/"+(+r.players)+'</td><td class="big">'+(+st.home||0)+'</td><td class="num">'+(+st.cap||0)+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else N.sb().then(function(c){
    return Promise.all([c.from("achievements").select("id,name,descr,hidden,points,sort").eq("game","ludo").order("sort"),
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
LV.onEvent=function(n){SND.sfx({roll:"lroll",die:"ldie",step:"lstep",hit:"lhit",goal:"lhome"}[n]);};
function sndLabel(){var t=SND.label();$("bSnd").textContent=t;$("bSnd0").textContent=t;}
/* ───── 버튼 ───── */
function on(id,ev,f){$(id).addEventListener(ev,f);}
on("bSolo","click",startSolo);on("bMake","click",startRoom);
on("bJoin","click",function(){joinRoom($("code").value);});
on("rooms","click",function(e){var b=e.target.closest("[data-code]");if(b){if(b.dataset.w==="1")N.wantWatch=1;joinRoom(b.dataset.code);}});
on("bLeave","click",leave);
on("bQuit","click",function(){if(G&&G.phase==="play"&&!confirm("판에서 나갈까요?"))return;leave();});
on("bStart","click",hostStart);
on("bRoll","click",doRoll);
window.addEventListener("keydown",function(e){if(e.code==="Space"&&!/INPUT|TEXTAREA|SELECT|BUTTON/.test((e.target||{}).tagName||"")&&$("bRoll").style.visibility==="visible"&&!$("play").hidden){e.preventDefault();doRoll();}});
on("bBot","click",function(){room.act({t:"bot+"});});
on("rPlayers","click",function(e){var b=e.target.closest("[data-del]");if(b)room.act({t:"bot-",id:b.dataset.del});});
on("rPlayers","change",function(e){var s=e.target.closest("[data-bot]");if(s)room.act({t:"botlv",id:s.dataset.bot,lv:+s.value});});
on("oBlock","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",block:+b.dataset.v});});
on("oStart","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",start:b.dataset.v});});
on("oEnd","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",end:b.dataset.v});});
on("oPub","change",function(e){room.act({t:"opts",pub:e.target.checked});});
on("bCopy","click",function(){
  var u=location.origin+location.pathname+location.search+"#"+G.code;
  if(navigator.clipboard) navigator.clipboard.writeText(u).then(function(){say("초대 링크를 복사했습니다.");},function(){say(u);}); else say(u);
});
on("bRec","click",recOpen);
on("bRule","click",function(){
  sheetOpen=false;$("mTitle").textContent="루도 규칙";
  $("mBody").innerHTML='<ul class="how"><li>주사위를 굴려 말 네 개를 한 바퀴 돌린 뒤, 내 색 <b>도착 칸 네 개</b>에 먼저 다 넣으면 이깁니다.</li><li>집에 있는 말은 <b>6</b>이 나오면 꺼낼 수 있어요. </li><li>대기실에서 룰을 고를 수 있어요. <b>건너뛰기</b>(앞에 있는 말을 건너뛸 수 있는지)와 <b>말 꺼내기</b>(나와 있는 내 말이 하나도 없을 때 저절로 나올지, 6을 노려 굴릴지)예요.</li><li>도착 칸에 들어갔어도 <b>아직 끝까지 못 간 말</b>은 나와 있는 말로 쳐요. 그때는 6이 나와야만 새 말을 꺼낼 수 있어요.</li><li><b>6이 나오면 한 번 더</b> 굴립니다. 또 6이 나오면 계속 굴려요.</li><li>상대 말이 있는 칸에 멈추면 그 말을 <b>집으로 돌려보냅니다</b>. 출발 칸도 마찬가지고, 집에서 나오면서도 잡아요. 도착 칸에 들어간 말만 안전해요.</li><li>내 말끼리는 <b>한 칸에 겹칠 수 없어요</b>. 그럴 때는 앞에 있는 말을 먼저 옮겨야 해요.</li><li>도착 칸을 <b>넘는 수</b>로는 갈 수 없어요.</li><li>판이 끝나는 조건도 고를 수 있어요. <b>1등이 나오면 끝</b>(나머지는 들어간 말이 많은 순서, 같으면 같은 등수) 또는 <b>모두 골인할 때까지</b>(한 명만 남으면 꼴찌가 정해져 끝나요).</li><li>차례마다 20초가 있고, 시간이 지나면 자동으로 둡니다.</li></ul>';
  $("mBtns").innerHTML='<button class="btn" id="mClose">닫기</button>';$("modal").hidden=false;
});
/* ── 꾸미기: 장착 화면 + 사람마다 자기 꾸미기 보이기 ──
   말판은 내 화면에만, 말은 모두에게 보입니다. 값·얻는 방법·가졌는지는 서버(items, owned)에서 읽습니다. 서버에 없는 것은 "준비 중". */
var CAT={board:{kind:"lboard",list:[["classic","기본 말판"],["forest","숲속"],["sea","바닷가"],["candy","사탕"],["night","밤하늘"],["gold","황금"]]},
  token:{kind:"ltoken",list:[["classic","기본 말"],["wood","나무"],["candy","사탕"],["glass","유리"],["steel","은빛"],["gold","황금 왕관"]]}};
var ACHN={ld_cap50:"업적 ‘추격자’",ld_wins_10:"업적 ‘거실의 왕’"};
var SLOT={lboard:"board",ltoken:"token"},BASEL={board:"classic",token:"classic"};
function known(tab,k){return CAT[tab].list.some(function(x){return x[0]===k;});}
var LK={},SHOP={tab:"board",sel:{},by:{},owned:{},eq:Object.assign({},BASEL),bal:null,busy:false,arm:null};
function rowsToLooks(rows){(rows||[]).forEach(function(r){var t=SLOT[r.slot],k=r.data&&r.data.k;if(!t||!known(t,k))return;(LK[r.user_id]=LK[r.user_id]||{})[t]=k;});}
function lookOf(pi){
  if(!G||!G.g||!G.g.P[pi]) return null;
  var id=G.g.P[pi].id,u=null;G.players.forEach(function(p){if(p.id===id)u=p.u;});
  if(id===me&&acct) u=acct.uid;
  return u?LK[u]:null;
}
/* 다른 사람 꾸미기 불러오기. 판마다 한 번만 하던 것을, 새로 보이는 사람(관전 중 들어온 사람·늦게 로그인한 방장)이 생길 때마다 그 사람만 더 불러옵니다 */
var LKQ={};
function fetchLooks(){
  if(NODB||!G) return;
  var ids=[];G.players.forEach(function(p){if(p.u&&ids.indexOf(p.u)<0&&!LKQ[p.u])ids.push(p.u);});
  if(acct&&ids.indexOf(acct.uid)<0&&!LKQ[acct.uid])ids.push(acct.uid);
  if(!ids.length) return;
  ids.forEach(function(u){LKQ[u]=1;});
  rpc("g3_looks",{ids:ids}).then(function(rows){ids.forEach(function(u){LK[u]={};});rowsToLooks(rows);if(G&&G.phase==="play")paint();},function(){ids.forEach(function(u){delete LKQ[u];});});
}
function myLookLoad(){
  if(NODB||!acct) return Promise.resolve();
  return rpc("g3_looks",{ids:[acct.uid]}).then(function(rows){LK[acct.uid]={};rowsToLooks(rows);SHOP.eq=Object.assign({},BASEL,LK[acct.uid]);},function(){});
}
function shopLoad(){
  if(NODB) return Promise.resolve();
  return N.sb().then(function(c){
    var jobs=[c.from("items").select("id,kind,name,price,data").in("kind",["lboard","ltoken"])];
    if(acct) jobs.push(rpc("g3_claim_items",{}).then(null,function(){}).then(function(){return rpc("claim_level_rewards",{}).then(null,function(){});})
      .then(function(){return Promise.all([c.from("owned").select("item_id").eq("user_id",acct.uid),rpc("my_points",{}).then(null,function(){return null;}),myLookLoad()]);}));
    return Promise.all(jobs);
  }).then(function(r){
    SHOP.by={};((r[0]&&r[0].data)||[]).forEach(function(it){var t=SLOT[it.kind],k=it.data&&it.data.k;if(t&&known(t,k))SHOP.by[t+":"+k]=it;});
    if(r[1]){SHOP.owned={};((r[1][0]&&r[1][0].data)||[]).forEach(function(o){SHOP.owned[o.item_id]=true;});
      var p=r[1][1];SHOP.bal=p&&typeof p.balance==="number"?p.balance:null;}
    },function(){});
}
/* 한 칸의 상태: def 기본, eq 장착 중, own 가진 것, buy 살 수 있음, rew 보상, none 준비 중 */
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
function myBoard(){LV.setBoard(SHOP.eq.board);}
function lookNow(){
  LV.setBoard(SHOP.sel.board);
  var t=SHOP.sel.token;if(LV.setup([0,1,2,3].map(function(c){return {c:c,look:t};}),4,0))LV.snap([[4,17,-1,-1],[8,-1,-1,-1],[13,23,-1,-1],[6,41,-1,-1]]);
}
function swatch(t,k){
  if(t==="board"){var a=LV.BOARDS[k];return "conic-gradient("+COLORS[1]+" 0 25%,"+COLORS[2]+" 0 50%,"+COLORS[3]+" 0 75%,"+COLORS[0]+" 0) center/44% 44% no-repeat,"+a.bg;}
  var b=LV.TOKENS[k];return "radial-gradient(circle at 35% 30%,#fffc,transparent "+(b.rough<.35?"30%":"12%")+"),radial-gradient(circle,"+COLORS[0]+" 56%,"+(b.ring||"#a93a2a")+" 58%)";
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
  if(locked()||!LV.ready())return;
  SHOP.sel=Object.assign({},SHOP.eq);SHOP.arm=null;
  show("look");lookPaint();LV.demo();LV.setPad(56,$("look").querySelector(".lkSheet").offsetHeight);lookNow();
  shopLoad().then(function(){if(!$("look").hidden)lookPaint();});
}
function lookClose(){LV.demo();myBoard();show("home");fitPad();}
on("bLook","click",lookOpen);
on("lkBack","click",lookClose);
on("lkAct","click",lookAct);
$("lkTabs").addEventListener("click",function(e){var b=e.target.closest("button");if(b){SHOP.tab=b.dataset.t;SHOP.arm=null;lookPaint();}});
$("lkList").addEventListener("click",function(e){var b=e.target.closest("button");if(b)lookPick(b.dataset.k);});
on("mBody","click",function(e){
  var b=e.target.closest("[data-tab],[data-per]");if(!b)return;
  if(b.dataset.tab)recTab=b.dataset.tab;else recPer=b.dataset.per;recOpen();
});
on("bSheet","click",function(){if(G&&G.g)openSheet(G.phase==="over");});
on("mBtns","click",function(e){
  var id=e.target.id;
  if(id==="mClose"){sheetOpen=false;$("modal").hidden=true;}
  else if(id==="mAgain"){room.act({t:"again"});}
  else if(id==="mLeave"){leave();}
});
function sndNext(){SND.setMode(SND.mode()+1);sndLabel();SND.sfx("click");}
on("bSnd","click",sndNext);on("bSnd0","click",sndNext);
on("nick","change",function(){store("g3-name",myName());});
setInterval(function(){
  if(!G||G.phase==="lobby"||!G.g) return;
  /* 보낸 것이 방장에게 닿지 않았으면 다시 할 수 있게(서버 주사위를 기다리는 동안은 더 오래) */
  if(sent&&Date.now()-sent.at>(G.srv?12000:4000)){sent=null;soonKey="";paint();}
  var el=$("fTimer");
  if(G.phase!=="play"||LV.busy()||vn!==G.g.en){el.style.visibility="hidden";return;}
  var left=Math.max(0,Math.min(1,1-(Date.now()-turnAt)/TURN_MS));
  el.style.visibility="visible";el.firstChild.style.transform="scaleX("+left+")";el.classList.toggle("low",left<0.25);
},200);

/* ───── 시작 ───── */
$("nick").value=clean(Q.get("name")||store("g3-name")||("손님"+Math.floor(100+Math.random()*900)));
function fitPad(){if(!$("look").hidden)return;var pl=!$("play").hidden,wide=innerHeight<=520,h=pl?$("hud").getBoundingClientRect().height:20,f=pl&&!wide?$("foot").getBoundingClientRect().height:8;LV.setPad(Math.round(h),Math.round(f));}
window.G3CHAT.init({cid:me,name:myName,say:say});
N.account().then(function(a){if(!a)return;acct=a;if(room&&G&&G.phase==="lobby")room.act({t:"hello",name:clean(a.name),u:a.uid});/* 방을 먼저 만들고 로그인이 늦게 확인되면 내 계정을 방에 알림(그래야 남들이 내 꾸미기를 봄) */myLookLoad().then(function(){if($("look").hidden)myBoard();});$("nick").value=clean(a.name);$("nick").disabled=true;$("nick").title="로그인한 계정의 별명입니다";});
SND.play("ludo");sndLabel();
LV.init($("cv")).then(function(){fitPad();myBoard();paint();if(Q.has("look")&&!location.hash&&!G)N.account().then(function(){setTimeout(function(){if(!G&&$("look").hidden)lookOpen();},50);});},function(){say("3D 도구를 받지 못했습니다. 인터넷을 확인하고 새로고침해 주세요.");});
window.addEventListener("resize",function(){setTimeout(fitPad,50);});
new MutationObserver(function(){fitPad();}).observe($("play"),{attributes:true,attributeFilter:["hidden"]});
if(Q.has("debug")) window.__g3={state:function(){return G;},room:function(){return room;},view:function(){return {vg:vg,vn:vn,sent:sent};},srv:function(){return sv;},me:me,roll:doRoll,move:doMove};
var h0=location.hash.replace("#","");
if(h0.length===5&&!NODB&&window.G3PVLOCK){window.addEventListener("g3pvopen",function(){if(!room)joinRoom(h0);});startWatch();}
else if(h0.length===5&&!NODB) joinRoom(h0); else startWatch();
/* 칭호·닉네임 효과를 불러오면 다시 그림 */
window.addEventListener("g3deco",function(){try{paint();}catch(e){}});
})();
