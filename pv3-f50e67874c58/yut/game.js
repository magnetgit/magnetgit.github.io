/* 윷놀이: 방 규칙(방장 쪽)과 화면 연결. 놀이 규칙은 engine.js, 3D 는 view.js. 뼈대는 루도(ludo/game.js)와 같습니다 */
(function(){
"use strict";
var D=window.YUT,N=window.G3NET,Q=N.Q,me=N.cid(),YV=window.YV;
var COLORS=YV.COL;
var BOTN=["봇 돌쇠","봇 꽃님","봇 마루","봇 소담"];
var LVN={1:"쉬움",2:"보통",3:"어려움"},MODEN={p:"순정 윷놀이",s:"재주 윷놀이"},BACKN={1:"빽도 있음",0:"빽도 없음"};
var TURN_MS=+Q.get("turn")||25000, BOT_MS=Q.has("bot")?+Q.get("bot"):700, NODB=Q.has("nodb"), MAXP=4;
var acct=null,room=null,G=null,padFor=null,watch=null,overFor=null,sheetOpen=false,msgT=0,toastT=0,SND=window.G3SND;
var vg=null,vn=0,sent=null,turnKey="",turnAt=0,selR=0,cardSel=null,aim=null,soloLv=+(store("yt-lv")||2),soloMode=store("yt-mode")==="s"?"s":"p",soloN=+(store("yt-n")||1);
YV.speed=+Q.get("speed")||1;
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
function RN(r){return D.NAMES[r];}

/* ───── 방장 쪽 규칙 ───── */
var absent={},away={};
function rnd(){try{var b=new Uint32Array(1);crypto.getRandomValues(b);return b[0]/4294967296;}catch(e){return Math.random();}}
/* 방금 일이 화면에 다 나오는 데 걸리는 시간(대략) */
function evMs(e){
  if(e.t==="throw") return 1450;
  if(e.t==="move") return (e.a===-1?330:0)+e.path.length*175+(e.h.length?750:0)+(e.trap!=null?950:0)+200;
  if(e.t==="card") return e.c==="gust"?900:650;
  if(e.t==="skip") return 700;
  return 0;
}
function stamp(G,now){
  var ms=0,n0=G.sn&&G.sn[0]===G.gid?G.sn[1]:0;
  G.g.ev.forEach(function(e){if(e.i>n0)ms+=evMs(e);});
  G.sn=[G.gid,G.g.en];
  G.next=now+ms*YV.speed;G.dl=G.next+TURN_MS;
  if(G.g.over) G.phase="over";
}
function seatOf(G,id){for(var i=0;i<G.g.P.length;i++)if(G.g.P[i].id===id)return i;return -1;}
function okOpts(o){return {mode:o.mode==="s"?"s":"p",back:o.back===0?0:1,k:o.k===2||o.k===3?o.k:4};}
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
      if(a.mode==="p"||a.mode==="s") G.opts.mode=a.mode;
      if(a.back===0||a.back===1) G.opts.back=a.back;
      if(a.k===2||a.k===3||a.k===4) G.opts.k=a.k;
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
      G.g=D.newGame(G.players,{mode:G.opts.mode,back:G.opts.back,k:G.opts.k,first:+G.gid%G.players.length},rnd);
      G.srv=a.srv?1:0; G.phase="play"; away={}; absent={}; stamp(G,Date.now()); return true;
    case "throw": case "move": case "card":
      if(G.phase!=="play"||a.gid!==G.gid||a.seq!==g.seq) return false;
      var byHost=host&&typeof a.as==="number";
      i=byHost?a.as:seatOf(G,from);
      if(i!==g.turn) return false;
      if(!byHost) delete away[i];
      var ok=false;
      if(a.t==="throw"){var c=g.pick?{r:+a.r,f:D.faces(+a.r,rnd)}:D.cast(rnd,g.back);ok=D.throwIt(g,c.r,c.f);}
      else if(a.t==="move") ok=D.move(g,+a.ri,+a.k,rnd);
      else ok=D.card(g,+a.ci,a.a&&typeof a.a==="object"?{k:Array.isArray(a.a.k)?[+a.a.k[0],+a.a.k[1]]:undefined,n:+a.a.n}:{});
      if(!ok) return false;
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
  var auto=p.bot?now>=G.next+BOT_MS:now>G.dl+1500||(!here&&now-absent[p.id]>6000&&now>=G.next+BOT_MS);
  if(!auto) return false;
  if(!p.bot) away[i]=1;
  var b=D.bot(g,p.bot||2,rnd);if(!b) return false;
  /* 사람이 시간을 넘기면 카드는 쓰지 않고 던지기·옮기기만 */
  if(!p.bot&&b.t==="card"){b=g.ph==="throw"?{t:"throw",r:g.pick?3:0}:(function(){var L=D.legal(g);return L.length?{t:"move",ri:L[0][0],k:L[0][1]}:null;})();if(!b)return false;}
  var a={t:b.t,gid:G.gid,seq:g.seq,as:i};
  if(b.t==="throw"&&g.pick) a.r=b.r||3;
  if(b.t==="move"){a.ri=b.ri;a.k=b.k;}
  if(b.t==="card"){a.ci=b.ci;a.a=b.a||{};}
  room.act(a);
  return false;                                 /* act 가 방에 알림 */
}
function uidOk(u){return typeof u==="string"&&/^[0-9a-f-]{36}$/.test(u)?u:null;}
function newRoomState(){return {v:1,host:me,code:"",pub:true,phase:"lobby",opts:{mode:"p",back:1,k:4},players:[{id:me,name:myName(),bot:0,u:acct?acct.uid:null}],g:null,bn:0};}

/* ───── 들어가기·나가기 ───── */
function makeRoom(){
  store("g3-name",myName());
  return new N.Room({game:"yut",cid:me,name:myName(),uid:function(){return acct?acct.uid:null;},reduce:reduce,tick:tick,
    onState:function(g){G=g;paint();},
    onChat:function(p){window.G3CHAT.onRoomMsg(p);},
    onError:function(m){say(m);leave();}});
}
function stopWatch(){if(watch){watch.close();watch=null;}}
function locked(){if(window.G3PVLOCK){say("미리보기는 관리자 계정으로 로그인해야 열립니다.");return true;}return false;}
function startSolo(){
  if(locked()) return;
  stopWatch();room=makeRoom();var s=newRoomState();s.pub=false;s.solo=true;s.opts.mode=soloMode;
  for(var i=0;i<soloN;i++){s.bn++;s.players.push({id:"bot"+s.bn,name:BOTN[i],bot:soloLv});}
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
  if(room){if(sv&&G&&G.phase==="play"&&sv.gid===G.gid&&sv.secret&&!sv.closing)srvReport(sv,null);room.leave();room=null;}
  window.G3CHAT.setRoom(null);
  G=null;vg=null;sent=null;overFor=null;sheetOpen=false;cardSel=null;aim=null;$("modal").hidden=true;
  if(location.hash) history.replaceState(null,"",location.pathname+location.search);
  YV.demo();myLook();
  paint();startWatch();
}
function startWatch(){
  if(NODB||watch) return;
  watch=N.watchRooms("yut",me,function(list){
    var el=$("rooms");
    if(!list.length){el.innerHTML='<p class="dim">지금 열려 있는 방이 없습니다.</p>';return;}
    el.innerHTML=list.slice(0,12).map(function(r){var x='<button class="btn sm" data-code="'+esc(r.code)+'"><span>'+esc(r.name)+'의 방 · '+(MODEN[r.mode]||MODEN.p)+'</span><span>'+(+r.n||0)+'/4 '+(r.st?"관전":"들어가기")+'</span></button>';return r.st?x:'<div class="rrow">'+x+'<button class="btn sm ghost rw" data-code="'+esc(r.code)+'" data-w="1">관전</button></div>';}).join("");
  });
}

/* ───── 그리기 ───── */
function show(id){["home","room","play","look"].forEach(function(k){$(k).hidden=k!==id;});document.body.classList.toggle("playing",id==="play");document.body.classList.toggle("looking",id==="look");}
function myPi(){if(!G||!G.g)return -1;return seatOf(G,me);}
function paint(){
  if(!G){if($("look").hidden)show("home");return;}
  if(room&&room.isHost()&&!G.solo) room.advertise(G.pub&&G.phase!=="over"?{code:G.code,name:(G.players[0]||{}).name||"",n:G.players.length,mode:G.opts.mode,st:G.phase==="lobby"?0:1}:null);
  if(G.phase==="lobby"){show("room");paintRoom();$("modal").hidden=true;overFor=null;sheetOpen=false;if(vg){vg=null;sent=null;YV.demo();myLook();}return;}
  show("play");paintPlay();
}
function segOn(id,v){Array.prototype.forEach.call($(id).children,function(b){b.classList.toggle("on",b.dataset.v===String(v));});}
function paintRoom(){
  var host=G.host===me,n=G.players.length;
  $("rCode").textContent=G.solo?"봇전":G.code;
  $("bCopy").hidden=!!G.solo;
  $("rPlayers").innerHTML=G.players.map(function(p,i){
    var r='<div class="p"><span class="dot" style="background:'+COLORS[i]+'"></span><span class="nm">'+(window.G3DECO?window.G3DECO.nameHTML(p.name,p.u):esc(p.name))+'</span>';
    if(p.bot){
      if(host) r+='<select data-bot="'+esc(p.id)+'">'+[1,2,3].map(function(l){return '<option value="'+l+'"'+(p.bot===l?" selected":"")+'>'+LVN[l]+'</option>';}).join("")+'</select><button class="x" data-del="'+esc(p.id)+'" aria-label="봇 빼기">×</button>';
      else r+='<small>봇 · '+LVN[p.bot]+'</small>';
    }else r+='<small>'+(p.id===G.host?"방장":"")+(p.id===me?" (나)":"")+'</small>';
    return r+'</div>';
  }).join("");
  $("rHost").classList.toggle("ro",!host);
  $("bBot").hidden=!host;$("bBot").disabled=n>=MAXP;
  segOn("oMode",G.opts.mode);segOn("oBack",G.opts.back);segOn("oK",G.opts.k);
  $("oPubL").hidden=!!G.solo||!host;$("oPub").checked=!!G.pub;
  $("oDesc").innerHTML=(G.opts.mode==="s"?"<b>재주 윷놀이</b>: 순정 규칙에 <b>재주 카드</b>가 더해져요. 처음에 1장, 판의 <b>보물 칸</b>(노란 육각 테두리)에 멈추면 1장 더(최대 2장). 내 차례에 한 장씩 써요.":"<b>순정 윷놀이</b>: 도·개·걸·윷·모, 업기, 잡으면 한 번 더, 모·뒷모·방에서 지름길.")+" "+(G.opts.back?"빽도가 나오면 말 하나가 한 칸 뒤로 가요.":"빽도 없이 해요.")+" 말 "+G.opts.k+"개를 먼저 다 내보내면 이겨요.";
  $("rInfo").textContent=n<2?"두 명부터 시작할 수 있습니다.":host?"":"방장이 시작하기를 기다리는 중입니다.";
  $("bStart").hidden=!host;$("bStart").disabled=n<2;
}
function setupView(){
  var g=G.g;
  YV.skill(g.skill);
  return YV.setup(g.P.map(function(p,i){return {c:p.c,look:(lookOf(i)||{}).token};}),g.k);
}
/* 아직 안 보여 준 일을 하나씩 보여 줍니다. 다 보여 줬으면 true */
function advance(){
  var g=G.g; if(!YV.ready()||YV.busy()||holdT) return false;
  if(vg!==G.gid){vg=G.gid;vn=g.en;sent=null;setupView();YV.snap(g.pos,g.traps);}
  var e=null,i;for(i=0;i<g.ev.length;i++)if(g.ev[i].i===vn+1)e=g.ev[i];
  if(!e){
    if(g.ev.length&&g.ev[0].i>vn+1){vn=g.en;}       /* 너무 늦게 와서 놓친 일은 건너뜀 */
    var moved=setupView();
    if(vn!==g.en||moved){vn=g.en;YV.snap(g.pos,g.traps);}
    else YV.snap(g.pos,g.traps);
    return true;
  }
  var gid=G.gid,fin=function(){if(!G||!G.g||G.gid!==gid)return;vn=e.i;after(e);setTimeout(paint,0);};
  if(e.t==="throw"){YV.setSticks((lookOf(e.s)||{}).stick);YV.toss(e.f,fin);}
  else if(e.t==="move") YV.move(e,fin);
  else if(e.t==="card"&&e.c==="gust") YV.gust(e,fin);
  else if(e.t==="card"||e.t==="skip"){if(e.t==="card"&&e.c==="trap")YV.trapFx(e.n,e.s);hold(evMs(e)*.6,fin);if(e.t==="card")after(e,true);}
  else{vn=e.i;return advance();}
  return false;
}
var holdT=0;function hold(ms,f){holdT=setTimeout(function(){holdT=0;f();},ms*YV.speed);}
function nm(s){return G.g.P[s].name;}
function after(e,early){
  var mine=myPi(),who=e.s===mine?"":nm(e.s)+" · ";
  if(e.t==="throw"){
    SND.sfx(e.r===5?"ymo":e.r===4?"yyut":e.r<0?"yback":"yland");
    toast(who+RN(e.r)+(e.r>=4?"! 한 번 더":e.r<0?"! 한 칸 뒤로":"!"),e.r>=4?"good":"");
  }else if(e.t==="move"){
    if(e.h.length){var lost=e.h.some(function(h){return h[0]===mine;}),n=0;e.h.forEach(function(h){n+=h[1].length;});
      toast(e.s===mine?"잡았다! 한 번 더":lost?nm(e.s)+"에게 잡혔어요":nm(e.s)+"이(가) "+nm(e.h[0][0])+" 말 "+n+"개를 잡음",e.s===mine?"good":lost?"bad":"");
      if(e.s===mine) SND.sfx("good");}
    else if(e.trap!=null) toast(e.s===mine?"덫에 걸려 처음으로!":nm(e.s)+"이(가) 덫에 걸렸어요",e.s===mine?"bad":e.trap===mine?"good":"");
    else if(e.b===D.DONE) toast(e.s===mine?(e.k.length>1?"말 "+e.k.length+"개가 났어요!":"말 하나가 났어요!"):nm(e.s)+"의 말이 났어요",e.s===mine?"good":"");
    else if(e.card) toast(e.s===mine?"보물 칸! 재주 카드 ‘"+D.CARDS[e.card]+"’":nm(e.s)+"이(가) 재주 카드를 얻었어요",e.s===mine?"good":"");
    else if(e.full&&e.s===mine) toast("카드는 2장까지만 가질 수 있어요","");
    else if(e.k.length>1&&e.a!==-1&&e.s===mine) toast("말 "+e.k.length+"개가 업혀서 가요","");
  }else if(e.t==="card"&&early){
    SND.sfx("ycard");
    toast(who+"‘"+D.CARDS[e.c]+"’"+(e.c==="redo"?" · "+RN(e.r)+" 버리고 다시":e.c==="trap"?" · 덫을 놓았어요":""),e.s===mine?"good":"");
  }else if(e.t==="card"&&e.c==="gust"){toast(who+"‘회오리’ · "+(e.q===mine?"내 말이 뒤로 밀렸어요":nm(e.q)+"의 말을 뒤로"),e.q===mine?"bad":"");}
  else if(e.t==="skip") toast(e.s===mine?"판 위에 말이 없어서 빽도는 버려요":nm(e.s)+" · 빽도는 버림","");
}
function act(a){
  if(!G||G.phase!=="play"||sent) return;
  var mine=myPi();if(G.g.turn!==mine)return;
  sent={key:G.gid+":"+G.g.seq,at:Date.now()};
  a.gid=G.gid;a.seq=G.g.seq;
  YV.pick(null);YV.canThrow(null);cardSel=null;aim=null;room.act(a);paint();
}
function doThrow(r){if(G&&G.g&&G.g.ph==="throw"){var a={t:"throw"};if(G.g.pick)a.r=r||3;act(a);}}
function doMove(ri,k){act({t:"move",ri:ri,k:k});}
/* 지금 고른 결과로 옮길 수 있는 말들 [[자리, 말]] */
function moversFor(ri){var g=G.g,s=g.turn,r=g.res[ri];if(r==null)return [];return D.movers(g,s,r).map(function(k){return [s,k];});}
function hotFor(ri){var g=G.g,s=g.turn;return moversFor(ri).filter(function(x){var d=D.dest(g,s,x[1],g.res[ri]);return d.to!==D.DONE&&g.pos.some(function(ps,q){return q!==s&&ps.indexOf(d.to)>=0;});});}
function paintPlay(){
  fetchLooks();
  var g=G.g,mine=myPi(),key=G.gid+":"+g.seq+":"+g.en;
  if(padFor!==G.gid){padFor=G.gid;setTimeout(fitPad,0);fetchLooks();myLook();srvOpen();}
  if(sent&&sent.key!==G.gid+":"+g.seq) sent=null;
  var caught=advance();
  if(caught&&turnKey!==key){turnKey=key;turnAt=Date.now();if(g.turn===mine&&g.ph==="throw"&&!g.over&&!g.res.length)SND.sfx("turn");}
  var ne=g.ev.filter(function(x){return x.i===vn+1;})[0],seat=caught||!ne?g.turn:ne.s;
  YV.turn(g.over?-1:seat);
  $("hMode").textContent=(g.skill?"재주":"순정")+" · 말 "+g.k+"개";
  var aw=G.away||[],vpos=YV.ready()&&vg===G.gid?YV.state().pos:g.pos;
  $("hChips").innerHTML=g.P.map(function(p,i){
    var dots="",hn=(vpos[i]||[]).filter(function(x){return x===D.DONE;}).length;for(var k=0;k<g.k;k++)dots+='<i class="'+(k<hn?"in":"")+'"></i>';
    var cd=g.skill?'<span class="cd" title="재주 카드">'+"▮".repeat(g.cards[i].length)+'</span>':"";
    return '<div class="chip'+(i===mine?" me":"")+(i===seat&&!g.over?" view":"")+'" style="--c:'+COLORS[p.c]+'"><span class="n">'+dnm(p.name,p.id)+(g.fin.indexOf(i)>=0?" · 1등":aw.indexOf(i)>=0?" (자동)":"")+'</span><span class="pips">'+dots+cd+'</span></div>';
  }).join("");
  var my=caught&&G.phase==="play"&&g.turn===mine&&!sent,h="",showT=false,pickBtns=false;
  /* 모아 둔 결과 */
  var resHTML="";
  if(caught&&g.res.length&&!g.over){
    if(selR>=g.res.length)selR=0;
    resHTML=g.res.map(function(r,i){return '<button class="rs'+(my&&g.ph==="move"&&i===selR?" on":"")+(r<0?" bk":r>=4?" big":"")+'" data-ri="'+i+'"'+(my&&g.ph==="move"?"":" disabled")+'>'+RN(r)+'</button>';}).join("");
  }
  var fr=$("fRes");if(fr._h!==resHTML){fr._h=resHTML;fr.innerHTML=resHTML;}
  /* 재주 카드 */
  var cHTML="";
  if(g.skill&&mine>=0&&!g.over){
    cHTML=g.cards[mine].map(function(c,i){var can=my&&!g.used&&cardUsable(c);return '<button class="cardb'+(cardSel===i?" on":"")+'" data-ci="'+i+'"'+(can?"":" disabled")+'><b>'+D.CARDS[c]+'</b></button>';}).join("");
    if(!g.cards[mine].length) cHTML='<span class="dim">재주 카드 없음 · 보물 칸에 멈추면 얻어요</span>';
    else if(my&&g.used) cHTML+='<span class="dim">이번 차례에 카드를 썼어요</span>';
  }
  var fc=$("fCards");if(fc._h!==cHTML){fc._h=cHTML;fc.innerHTML=cHTML;}
  fc.hidden=!g.skill||mine<0||g.over;
  YV.canThrow(null);
  if(my&&cardSel!=null&&!g.cards[mine][cardSel]) cardSel=null;
  if(my&&aim){
    /* 회오리·덫 겨누기 */
    if(aim==="gust"){var L=[];g.pos.forEach(function(ps,q){if(q===mine)return;var seen={};ps.forEach(function(p,k){if(p>=0&&p<D.DONE&&!seen[p]){seen[p]=1;L.push([q,k]);}});});
      var st0=YV.state();if(!st0.pick||st0.node||JSON.stringify(st0.pick)!==JSON.stringify(L))YV.pick(0,L,function(x){useCard({k:x});},null,"#3fa9ff");h="밀어낼 <b>상대 말</b>을 누르세요";}
    else{var Ln=[];for(var n=1;n<=28;n++)if(D.cardOk(g,cardSel,{n:n}))Ln.push(n);var st1=YV.state();if(!st1.node||JSON.stringify(st1.pick)!==JSON.stringify(Ln))YV.pickNode(Ln,function(n){useCard({n:n});});h="덫을 놓을 <b>빈 칸</b>을 누르세요";}
  }else if(my&&g.ph==="throw"){
    if(g.pick){h="‘점지’ · 나올 결과를 고르세요";pickBtns=true;}
    else{YV.canThrow(function(){doThrow();});h=g.res.length?"한 번 더 던져요":"내 차례예요 · 윷을 던지세요";showT=true;}
    YV.pick(null);
  }else if(my&&g.ph==="move"){
    var L2=moversFor(selR),hot=hotFor(selR),one=g.res.length===1&&L2.length===1;
    if(one&&cardSel==null&&!(g.skill&&!g.used&&g.cards[mine].length)){doMoveSoon(0,L2[0][1],key);h="말이 움직입니다";YV.pick(null);}
    else{
      var st=YV.state();if(!st.pick||st.node||JSON.stringify(st.pick)!==JSON.stringify(L2))YV.pick(mine,L2,function(x){doMove(selR,x[1]);},hot);
      var r=g.res[selR];
      h=RN(r)+(r<0?" · 뒤로 갈 말을 누르세요":hot.length?" · 빨간 테두리 말로 잡을 수 있어요":" · 옮길 말을 누르세요")+(g.res.length>1?"<br><small>아래 결과를 눌러 쓸 순서를 바꿔요</small>":"");
    }
  }else if(!YV.busy()) YV.pick(null);
  if(cardSel!=null&&my&&!aim){var c=g.cards[mine][cardSel];h='<b>‘'+D.CARDS[c]+'’</b> '+D.CARDD[c];}
  if(!h) h=g.over&&caught?"판이 끝났습니다":seat!==mine?dnm(nm(seat),G.g.P[seat].id)+"의 차례"+(mine<0?" (구경 중)":""):"&nbsp;";
  var ft=$("fTurn");if(ft._h!==h){ft._h=h;ft.innerHTML=h;}
  $("bThrow").style.visibility=showT?"visible":"hidden";
  $("fPick").hidden=!pickBtns;
  var newOK=my&&g.ph==="move"&&!aim&&moversFor(selR).some(function(x){return g.pos[mine][x[1]]===-1;});
  $("bNew").hidden=!newOK;$("bThrow").style.display=newOK||pickBtns?"none":"";
  $("fUse").hidden=!(my&&cardSel!=null);
  $("bUse").textContent=aim?"그만두기":"쓰기";$("bUse").dataset.m=aim?"cancel":"use";
  srvFinish();
  if(G.phase==="over"&&overFor!==G.gid&&caught){overFor=G.gid;openSheet(true);SND.sfx("over");srvPractice();}
  else if(sheetOpen) openSheet(G.phase==="over"&&caught);
}
function cardUsable(c){var g=G.g;return c==="pick"?g.ph==="throw"&&!g.pick:c==="redo"?g.ph==="move"&&g.res.length>0:c==="gust"?g.pos.some(function(ps,q){return q!==g.turn&&ps.some(function(p){return p>=0&&p<D.DONE;});}):c==="trap"?true:true;}
function useCard(a){if(cardSel==null)return;var ci=cardSel;act({t:"card",ci:ci,a:a||{}});}
var soonKey="";
function doMoveSoon(ri,k,key){if(soonKey===key)return;soonKey=key;var gid=G.gid,seq=G.g.seq;setTimeout(function(){if(G&&G.g&&G.gid===gid&&G.g.seq===seq&&G.g.ph==="move")doMove(ri,k);},220);}
function toast(t,cls){var el=$("toast");el.textContent=t;el.className="on "+(cls||"");clearTimeout(toastT);toastT=setTimeout(function(){el.className="";},1600);}
function sheetHTML(){
  var g=G.g,mine=myPi();
  return '<div class="sheetwrap"><table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>난 말</th><th>잡음</th><th>잡힘</th><th>윷·모</th>'+(g.skill?'<th>카드</th>':'')+'</tr></thead><tbody>'+D.ranking(g).map(function(r){
    var t=g.st[r.s],p=g.P[r.s];
    return '<tr'+(r.s===mine?' class="me"':'')+'><td class="num">'+r.rank+'</td><td class="nm"><span style="color:'+COLORS[p.c]+'">●</span> '+dnm(p.name,p.id,1)+'</td><td class="big">'+r.home+'/'+g.k+'</td><td class="num">'+t.cap+'</td><td class="num">'+t.lost+'</td><td class="num">'+(t.yut+t.mo)+'</td>'+(g.skill?'<td class="num">'+t.card+'</td>':'')+'</tr>';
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
    b+='<button class="btn ghost" id="mLeave">나가기</button><button class="btn ghost" id="mClose">판 보기</button>';
  }else b='<button class="btn" id="mClose">닫기</button>';
  $("mBtns").innerHTML=b;$("modal").hidden=false;
}

/* ───── 서버 기록 ─────
   로그인한 사람이 둘 이상인 방: 판이 시작되면 각자 서버에 자리를 열고(g3y_open), 끝나면 각자 본 결과를 알립니다(g3y_report).
   알린 결과가 모두 같아야 서버가 순위·업적에 남깁니다(g3y_close). 서버 기능이 아직 없으면 기록만 안 남고 놀이는 그대로 됩니다. */
var SRV=!NODB&&(((N.NS==="live"||(N.PV&&N.NS==="pv"))&&!/^zz/i.test(me))||Q.has("srv")),sv=null,pracFor=null;
function rpc(n,a){return N.sb().then(function(c){return c.rpc(n,a);}).then(function(r){if(r.error)throw r.error;return r.data;});}
function scid(x){return String(x==null?me:x).toLowerCase().replace(/[^a-z0-9]/g,"").slice(0,40);}
function humans(g){var n=0;for(var i=0;i<g.P.length;i++)if(!g.P[i].bot)n++;return n;}
function users(){var n=0;G.players.forEach(function(p){if(!p.bot&&p.u)n++;});return n;}
function hostStart(){room.act({t:"start",srv:!!(SRV&&!G.solo&&users()>=2)});}
function srvOpen(){
  if(!G.srv||!acct) return;
  var g=G.g,mine=myPi(),gid=G.gid;if(mine<0||scid().length<8) return;
  var s=sv={gid:gid,key:G.code+":"+gid,secret:null,closing:false};
  s.p=rpc("g3y_open",{p_key:s.key,p_cid:scid(),p_mode:g.mode}).then(function(d){if(!d||!d.secret)throw new Error("open");s.secret=d.secret;});
  s.p.then(null,function(){});
}
function wait(ms){return new Promise(function(r){setTimeout(r,ms);});}
function resultMap(g){
  var o={};D.ranking(g).forEach(function(r){var t=g.st[r.s];o[scid(g.P[r.s].id)]={r:r.rank,h:r.home,c:Math.min(t.cap,999),l:Math.min(t.lost,999),m:Math.min(t.mo,999),d:Math.min(t.card,999)};});return o;
}
function srvReport(s,res){return s.p.then(function(){return rpc("g3y_report",{p_key:s.key,p_cid:scid(),p_secret:s.secret,p_res:res});});}
function srvFinish(){
  var s=sv;if(!s||!G.srv||G.phase!=="over"||s.gid!==G.gid||s.closing) return;
  s.closing=true;srvReport(s,resultMap(G.g)).then(function(){srvClose(s,0);},function(){});
}
function srvClose(s,n){
  rpc("g3y_close",{p_key:s.key,p_cid:scid(),p_secret:s.secret}).then(function(r){
    if(r&&r.wait&&n<6) setTimeout(function(){srvClose(s,n+1);},4000); else srvAfter(r&&r.saved>0);
  },function(){if(n<6)setTimeout(function(){srvClose(s,n+1);},5000);});
}
function stats(g,i){return {home:D.doneN(g,i),cap:g.st[i].cap,lost:g.st[i].lost,mo:g.st[i].mo,card:g.st[i].card};}
function srvPractice(){
  if(!SRV||!acct||!G||!G.g||pracFor===G.gid) return;
  var g=G.g,mine=myPi(); if(mine<0||humans(g)!==1||g.P.length<2) return;
  pracFor=G.gid;
  var lv=3,r=D.ranking(g).filter(function(x){return x.s===mine;})[0];
  g.P.forEach(function(p){if(p.bot)lv=Math.min(lv,p.bot);});
  rpc("g3_practice_add",{p_game:"yut",p_mode:g.mode,p_key:(G.code||"solo")+"-"+G.gid,p_level:lv===1?"easy":lv===3?"hard":"normal",
    p_bots:g.P.length-1,p_rank:r.rank,p_score:r.home,p_stat:stats(g,mine)}).then(function(){srvAfter(true);},function(){});
}
function srvAfter(saved){
  if(!acct||!saved) return;
  rpc("g3y_claim",{}).then(function(a){
    if(a&&a.length) say("업적 달성: "+a.map(function(x){return x.name+" (+"+x.points+"P)";}).join(", "));
    return rpc("g3_claim_items",{}).then(null,function(){}).then(function(){return rpc("claim_level_rewards",{});});
  }).then(function(l){if(l&&l.length) setTimeout(function(){say("레벨 보상: "+l.map(function(x){return x.name;}).join(", "));},2800);},function(){});
}

/* ───── 순위 · 전적 · 업적 화면 ───── */
var recTab="rank",recPer="week";
var PERN={day:"오늘",week:"이번 주",month:"이번 달",all:"전체"};
function recOpen(){
  sheetOpen=false;$("mTitle").textContent="윷놀이 기록";
  $("mBody").innerHTML='<div class="seg" id="recTabs">'+[["rank","순위"],["hist","내 전적"],["ach","업적"]].map(function(t){return '<button data-tab="'+t[0]+'"'+(recTab===t[0]?' class="on"':'')+'>'+t[1]+'</button>';}).join("")+'</div>'+
    '<div class="seg" id="recPer" style="margin-top:6px"'+(recTab==="rank"?"":" hidden")+'>'+Object.keys(PERN).map(function(k){return '<button data-per="'+k+'"'+(recPer===k?' class="on"':'')+'>'+PERN[k]+'</button>';}).join("")+'</div><div id="recBox" class="sheetwrap" style="margin-top:8px;min-height:120px"><p class="dim">불러오는 중…</p></div>';
  $("mBtns").innerHTML='<button class="btn" id="mClose">닫기</button>';$("modal").hidden=false;
  var tab=recTab,per=recPer,box=$("recBox");
  function put(h){if(recTab===tab&&recPer===per&&$("recBox")===box)box.innerHTML=h;}
  function none(t){put('<p class="dim">'+t+'</p>');}
  function fail(){none("기록을 불러오지 못했습니다. (서버 준비 중이거나 인터넷 문제)");}
  if(NODB){none("서버를 쓰지 않는 시험 주소입니다.");return;}
  if(tab==="hist"&&!acct){none("로그인하면 내 전적이 남습니다. 위쪽 계정 줄에서 로그인할 수 있어요.");return;}
  if(tab==="rank") rpc("g3_rank_board",{p_game:"yut",p_period:per,p_friends:false}).then(dprep).then(function(a){
    if(!a||!a.length) return none("아직 기록이 없습니다. 사람끼리 한 판(로그인한 사람 2명 이상)이 순위에 들어갑니다.");
    put('<table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>1등</th><th>판 수</th><th>평균 등수</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm">'+rkn(r)+'</td><td class="big">'+r.wins+'</td><td class="num">'+r.games+'</td><td class="num">'+r.avg_rank+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else if(tab==="hist") rpc("g3_my_history",{p_game:"yut",p_limit:30}).then(function(a){
    if(!a||!a.length) return none("아직 전적이 없습니다.");
    var BL={"bot:easy":"봇전 쉬움","bot:normal":"봇전 보통","bot:hard":"봇전 어려움",match:"대전"};
    put('<table class="sheet"><thead><tr><th>날짜</th><th>종류</th><th>방식</th><th>등수</th><th>난 말</th><th>잡은 말</th></tr></thead><tbody>'+a.map(function(r){
      var d=new Date(r.at),st=r.stat||{};
      return '<tr><td class="num">'+(d.getMonth()+1)+"/"+d.getDate()+'</td><td>'+(BL[r.kind]||"")+'</td><td>'+(String(r.mode||"").charAt(0)==="s"?"재주":"순정")+'</td><td class="num">'+(+r.rank)+"/"+(+r.players)+'</td><td class="big">'+(+st.home||0)+'</td><td class="num">'+(+st.cap||0)+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else N.sb().then(function(c){
    return Promise.all([c.from("achievements").select("id,name,descr,hidden,points,sort").eq("game","yut").order("sort"),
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
YV.onEvent=function(n){SND.sfx({throw:"ytoss",land:"yland",step:"ystep",hit:"yhit",goal:"yhome",trap:"ytrap",card:"ycard",gust:"ygust"}[n]);};
function sndLabel(){var t=SND.label();$("bSnd").textContent=t;$("bSnd0").textContent=t;}
/* ───── 버튼 ───── */
function on(id,ev,f){$(id).addEventListener(ev,f);}
on("bMake","click",startRoom);
on("bJoin","click",function(){joinRoom($("code").value);});
on("rooms","click",function(e){var b=e.target.closest("[data-code]");if(b){if(b.dataset.w==="1")N.wantWatch=1;joinRoom(b.dataset.code);}});
on("bLeave","click",leave);
on("bQuit","click",function(){if(G&&G.phase==="play"&&!confirm("판에서 나갈까요?"))return;leave();});
on("bStart","click",hostStart);
on("bThrow","click",function(){doThrow();});
on("fPick","click",function(e){var b=e.target.closest("[data-r]");if(b)doThrow(+b.dataset.r);});
on("fRes","click",function(e){var b=e.target.closest("[data-ri]");if(!b||b.disabled)return;selR=+b.dataset.ri;SND.sfx("click");YV.pick(null);paint();});
on("bNew","click",function(){var g=G&&G.g;if(!g)return;var mine=myPi(),x=moversFor(selR).filter(function(x){return g.pos[mine][x[1]]===-1;})[0];if(x)doMove(selR,x[1]);});
on("fCards","click",function(e){var b=e.target.closest("[data-ci]");if(!b||b.disabled)return;var ci=+b.dataset.ci;cardSel=cardSel===ci?null:ci;aim=null;SND.sfx("click");YV.pick(null);paint();});
on("bUse","click",function(){
  if(cardSel==null||!G||!G.g)return;
  if(this.dataset.m==="cancel"){aim=null;cardSel=null;YV.pick(null);paint();return;}
  var c=G.g.cards[myPi()][cardSel];
  if(c==="gust"||c==="trap"){aim=c;paint();return;}
  useCard({});
});
on("bCan","click",function(){cardSel=null;aim=null;YV.pick(null);paint();});
window.addEventListener("keydown",function(e){
  if(/INPUT|TEXTAREA|SELECT|BUTTON/.test((e.target||{}).tagName||"")||$("play").hidden) return;
  if(e.code==="Space"&&$("bThrow").style.visibility==="visible"){e.preventDefault();doThrow();}
  else if(G&&G.g&&G.g.ph==="move"&&/^Digit[1-5]$/.test(e.code)){var i=+e.code.slice(5)-1;if(i<G.g.res.length){selR=i;YV.pick(null);paint();}}
  else if(e.code==="Escape"&&cardSel!=null){cardSel=null;aim=null;YV.pick(null);paint();}
});
on("bBot","click",function(){room.act({t:"bot+"});});
on("rPlayers","click",function(e){var b=e.target.closest("[data-del]");if(b)room.act({t:"bot-",id:b.dataset.del});});
on("rPlayers","change",function(e){var s=e.target.closest("[data-bot]");if(s)room.act({t:"botlv",id:s.dataset.bot,lv:+s.value});});
on("oMode","click",function(e){var b=e.target.closest("[data-v]");if(b&&G&&G.host===me)room.act({t:"opts",mode:b.dataset.v});});
on("oBack","click",function(e){var b=e.target.closest("[data-v]");if(b&&G&&G.host===me)room.act({t:"opts",back:+b.dataset.v});});
on("oK","click",function(e){var b=e.target.closest("[data-v]");if(b&&G&&G.host===me)room.act({t:"opts",k:+b.dataset.v});});
on("oPub","change",function(e){room.act({t:"opts",pub:e.target.checked});});
on("bCopy","click",function(){
  var u=location.origin+location.pathname+location.search+"#"+G.code;
  if(navigator.clipboard) navigator.clipboard.writeText(u).then(function(){say("초대 링크를 복사했습니다.");},function(){say(u);}); else say(u);
});
on("bRec","click",recOpen);
/* 혼자 하기 창: 놀이 방식·봇 수준·봇 수 */
function paintSolo(){
  [["sMode",soloMode],["sLv",soloLv],["sN",soloN]].forEach(function(x){var s=$(x[0]);if(s)Array.prototype.forEach.call(s.children,function(b){b.classList.toggle("on",b.dataset.v===String(x[1]));});});
}
on("bSolo","click",function(){
  if(locked()) return;
  sheetOpen=false;$("mTitle").textContent="혼자 하기";
  $("mBody").innerHTML='<p class="dim">봇과 겨뤄요. 봇전은 순위에 들어가지 않아요.</p><h2>놀이 방식</h2><div class="seg" id="sMode"><button data-v="p">순정 윷놀이</button><button data-v="s">재주 윷놀이</button></div>'+
    '<h2>봇 수준</h2><div class="seg" id="sLv">'+[1,2,3].map(function(l){return '<button data-v="'+l+'">'+LVN[l]+'</button>';}).join("")+'</div>'+
    '<h2>봇 수</h2><div class="seg" id="sN"><button data-v="1">1명</button><button data-v="2">2명</button><button data-v="3">3명</button></div>';
  paintSolo();
  $("mBtns").innerHTML='<button class="btn pri" id="mSolo">시작</button><button class="btn ghost" id="mClose">닫기</button>';$("modal").hidden=false;
});
/* ── 꾸미기: 장착 화면 + 사람마다 자기 꾸미기 보이기 ──
   판은 내 화면에만, 윷가락(던질 때)과 말은 모두에게 보입니다. 값·얻는 방법·가졌는지는 서버(items, owned)에서 읽습니다. 서버에 없는 것은 "준비 중". */
var CAT={stick:{kind:"ystick",list:[["classic","박달나무 윷"],["bamboo","대나무 윷"],["lacquer","붉은 옻칠 윷"],["jade","옥 윷"],["najeon","자개 윷"],["star","별빛 윷"],["gold","금박 윷"]]},
  token:{kind:"ytoken",list:[["classic","기본 말"],["jar","항아리"],["pebble","조약돌"],["lantern","청사초롱"],["bead","유리구슬"],["gat","갓"],["gold","금 말"]]},
  board:{kind:"yboard",list:[["classic","한지 윷판"],["mat","멍석"],["silk","비단"],["snow","눈밭"],["night","달밤"],["royal","단청"]]}};
var ACHN={yt_wins_10:"업적 ‘마당의 왕’",yt_cap50:"업적 ‘윷판 사냥꾼’"};
var SLOT={ystick:"stick",ytoken:"token",yboard:"board"},BASEL={stick:"classic",token:"classic",board:"classic"};
function known(tab,k){return CAT[tab].list.some(function(x){return x[0]===k;});}
var LK={},SHOP={tab:"stick",sel:{},by:{},owned:{},eq:Object.assign({},BASEL),bal:null,busy:false,arm:null};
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
  rpc("g3_looks",{ids:ids}).then(function(rows){ids.forEach(function(u){LK[u]={};});rowsToLooks(rows);if(G&&G.phase==="play")paint();},function(){ids.forEach(function(u){delete LKQ[u];});});
}
function myLookLoad(){
  if(NODB||!acct) return Promise.resolve();
  return rpc("g3_looks",{ids:[acct.uid]}).then(function(rows){LK[acct.uid]={};rowsToLooks(rows);SHOP.eq=Object.assign({},BASEL,LK[acct.uid]);},function(){});
}
function shopLoad(){
  if(NODB) return Promise.resolve();
  return N.sb().then(function(c){
    var jobs=[c.from("items").select("id,kind,name,price,data").in("kind",["ystick","ytoken","yboard"])];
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
function myLook(){YV.setBoard(SHOP.eq.board);YV.setSticks(SHOP.eq.stick);}
function lookNow(){
  YV.setBoard(SHOP.sel.board);YV.setSticks(SHOP.sel.stick);
  var t=SHOP.sel.token;if(YV.setup([0,1,2,3].map(function(c){return {c:c,look:t};}),4))YV.snap([[3,3,-1,-1],[7,-1,-1,99],[22,-1,-1,-1],[16,12,-1,-1]],[]);
}
function swatch(t,k){
  if(t==="board"){var a=YV.BOARDS[k];return "radial-gradient(circle at 50% 50%,"+a.cn+" 0 14%,"+a.ln+" 15% 19%,transparent 20%),linear-gradient(45deg,transparent 47%,"+a.ln+" 48% 52%,transparent 53%),linear-gradient(-45deg,transparent 47%,"+a.ln+" 48% 52%,transparent 53%),"+a.bg;}
  if(t==="stick"){var s=YV.STICKS[k];return "linear-gradient(90deg,"+s.round+" 0 22%,"+s.flat+" 22% 39%,"+s.round+" 39% 61%,"+s.flat+" 61% 78%,"+s.round+" 78%)";}
  var b=YV.TOKENS[k],ring={classic:"#8f2618",jar:"#5a1a10",pebble:"#8d8a84",lantern:"#ffb36b",bead:"#ffffff",gat:"#1c1a1a",gold:"#ffd766"}[k];
  return "radial-gradient(circle at 35% 30%,#fffc,transparent "+(k==="bead"||k==="jar"?"30%":"12%")+"),radial-gradient(circle,"+COLORS[0]+" 52%,"+ring+" 55%)";
}
function lookPaint(){
  Array.prototype.forEach.call($("lkTabs").children,function(b){b.classList.toggle("on",b.dataset.t===SHOP.tab);});
  var t=SHOP.tab,sel=SHOP.sel[t],b=$("lkAct"),s=shopState(t,sel);
  $("lkList").innerHTML=CAT[t].list.map(function(it){
    var q=shopState(t,it[0]);
    return '<button data-k="'+it[0]+'" class="'+(sel===it[0]?"on ":"")+"s-"+q.st+'"><i class="sw-'+t+'" style="background:'+swatch(t,it[0])+'"></i><span>'+it[1]+'</span><small>'+(q.st==="eq"?"장착 중":q.txt)+'</small></button>';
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
  if(locked()||!YV.ready())return;
  SHOP.sel=Object.assign({},SHOP.eq);SHOP.arm=null;
  show("look");lookPaint();YV.demo();YV.setPad(56,$("look").querySelector(".lkSheet").offsetHeight);lookNow();
  shopLoad().then(function(){if(!$("look").hidden)lookPaint();});
}
function lookClose(){YV.demo();myLook();show("home");fitPad();}
on("bLook","click",lookOpen);
on("lkBack","click",lookClose);
on("lkAct","click",lookAct);
on("lkThrow","click",function(){if(!YV.busy()){var c=D.cast(Math.random,1);YV.toss(c.f,function(){toast(RN(c.r)+"!",c.r>=4?"good":"");});}});
$("lkTabs").addEventListener("click",function(e){var b=e.target.closest("button");if(b){SHOP.tab=b.dataset.t;SHOP.arm=null;lookPaint();}});
$("lkList").addEventListener("click",function(e){var b=e.target.closest("button");if(b)lookPick(b.dataset.k);});
on("mBody","click",function(e){
  var s=e.target.closest("#sMode [data-v],#sLv [data-v],#sN [data-v]");
  if(s){var p=s.parentNode.id;if(p==="sMode"){soloMode=s.dataset.v;store("yt-mode",soloMode);}else if(p==="sLv"){soloLv=+s.dataset.v;store("yt-lv",String(soloLv));}else{soloN=+s.dataset.v;store("yt-n",String(soloN));}paintSolo();return;}
  var b=e.target.closest("[data-tab],[data-per]");if(!b)return;
  if(b.dataset.tab)recTab=b.dataset.tab;else recPer=b.dataset.per;recOpen();
});
on("bSheet","click",function(){if(G&&G.g)openSheet(G.phase==="over");});
on("mBtns","click",function(e){
  var id=e.target.id;
  if(id==="mClose"){sheetOpen=false;$("modal").hidden=true;}
  else if(id==="mAgain"){room.act({t:"again"});}
  else if(id==="mLeave"){leave();}
  else if(id==="mSolo"){$("modal").hidden=true;startSolo();}
});
function sndNext(){SND.setMode(SND.mode()+1);sndLabel();SND.sfx("click");}
on("bSnd","click",sndNext);on("bSnd0","click",sndNext);
on("nick","change",function(){store("g3-name",myName());});
setInterval(function(){
  if(!G||G.phase==="lobby"||!G.g) return;
  if(sent&&Date.now()-sent.at>4000){sent=null;soonKey="";paint();}
  var el=$("fTimer");
  if(G.phase!=="play"||YV.busy()||vn!==G.g.en){el.style.visibility="hidden";return;}
  var left=Math.max(0,Math.min(1,1-(Date.now()-turnAt)/TURN_MS));
  el.style.visibility="visible";el.firstChild.style.transform="scaleX("+left+")";el.classList.toggle("low",left<0.25);
},200);

/* ───── 시작 ───── */
$("nick").value=clean(Q.get("name")||store("g3-name")||("손님"+Math.floor(100+Math.random()*900)));
function fitPad(){if(!$("look").hidden)return;var pl=!$("play").hidden,wide=innerHeight<=520,h=pl?$("hud").getBoundingClientRect().height:20,f=pl&&!wide?$("foot").getBoundingClientRect().height:8;
  /* 단추·글줄이 생겼다 없어질 때마다 판이 가까워졌다 멀어졌다 하지 않게: 같은 화면 크기에서는 가장 컸던 높이를 유지(요트와 같은 방식) */
  var key=innerWidth+"x"+innerHeight+(pl?"p":"");if(fitPad.k!==key){fitPad.k=key;fitPad.h=0;fitPad.f=pl&&!wide?152:0;}   /* 152 = 윷 결과 줄과 단추 줄이 함께 나왔을 때의 높이: 첫 던지기 때도 안 움직이게 미리 비워 둠 */
  h=fitPad.h=Math.max(fitPad.h,h);f=fitPad.f=Math.max(fitPad.f,f);YV.setPad(Math.round(h),Math.round(f));
  /* 채팅 버튼이 아래쪽 칸(카드·결과·버튼)을 가리지 않게 그 위로 */
  document.body.style.setProperty("--footH",Math.round(pl&&!wide?$("foot").getBoundingClientRect().height:76)+"px");}
window.G3CHAT.init({cid:me,name:myName,say:say});
N.account().then(function(a){if(!a)return;acct=a;if(room&&G&&G.phase==="lobby")room.act({t:"hello",name:clean(a.name),u:a.uid});myLookLoad().then(function(){if($("look").hidden)myLook();});$("nick").value=clean(a.name);$("nick").disabled=true;$("nick").title="로그인한 계정의 별명입니다";});
SND.play("yut");sndLabel();
YV.init($("cv")).then(function(){fitPad();myLook();paint();if(Q.has("look")&&!location.hash&&!G)N.account().then(function(){setTimeout(function(){if(!G&&$("look").hidden)lookOpen();},50);});},function(){say("3D 도구를 받지 못했습니다. 인터넷을 확인하고 새로고침해 주세요.");});
window.addEventListener("resize",function(){setTimeout(fitPad,50);});
new MutationObserver(function(){fitPad();}).observe($("play"),{attributes:true,attributeFilter:["hidden"]});
new MutationObserver(function(){setTimeout(fitPad,0);}).observe($("foot"),{childList:true,subtree:true,attributes:true,attributeFilter:["hidden"]});
if(Q.has("debug")) window.__g3={state:function(){return G;},room:function(){return room;},view:function(){return {vg:vg,vn:vn,sent:sent};},srv:function(){return sv;},me:me,doThrow:doThrow,move:doMove,card:function(ci,a){cardSel=ci;useCard(a);},sel:function(i){selR=i;paint();},solo:function(m,lv,n){soloMode=m||"p";soloLv=lv||2;soloN=n||1;startSolo();}};
var h0=location.hash.replace("#","");
if(h0.length===5&&!NODB&&window.G3PVLOCK){window.addEventListener("g3pvopen",function(){if(!room)joinRoom(h0);});startWatch();}
else if(h0.length===5&&!NODB) joinRoom(h0); else startWatch();
window.addEventListener("g3deco",function(){try{paint();}catch(e){}});
})();
