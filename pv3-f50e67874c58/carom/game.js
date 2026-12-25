/* 3구·4구(캐롬): 방 규칙(방장 쪽)과 화면 연결. 규칙은 engine.js, 물리는 phys.js, 봇은 bot.js, 3D 는 view.js (모두 포켓볼과 같은 코드, 캐롬대로 씀) */
(function(){
"use strict";
var D=window.POOL,PH=window.PPHYS,BOT=window.POOLBOT,N=window.G3NET,Q=N.Q,me=N.cid();
var COLORS=["#ff5d5d","#4da3ff","#ffd24d","#5fd38a","#c58bff","#ff9b4d","#4fd6d6","#ff7fc0"];
var BOTN=["봇 초롱","봇 다람","봇 모루","봇 여울","봇 바람","봇 솔","봇 누리","봇 가람"];
var LVN={1:"쉬움",2:"보통",3:"어려움"}, MODEN={"4":"4구","3":"3구"}, TEAMN="AB", GOALK={s:1,m:1,l:1};
function car(m){return m==="3"||m==="4";}           /* 3구·4구: 캐롬대, 두 편(흰 공 편 · 노란 공 편) */
function twoSide(m){return m==="8"||car(m);}
var TURN_MS=+Q.get("turn")||45000, BOT_MS=+Q.get("bot")||1100, NODB=Q.has("nodb");
var PRAC=window.G3PRAC,acct=null,room=null,G=null,padFor=null,watch=null,overFor=null,sheetOpen=false,msgT=0,toastT=0,SND=window.G3SND;
/* 화면이 어디까지 보여 줬는지: vg 판, shown 보여 준 샷 수, ack 내가 친 샷(방장이 받을 때까지) */
var vg=null,shown=0,ack=null,aimKey="",ballKey="",skipN=0,turnAt=0,hudG=null,spinA=0,spinB=0,spinE=0;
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
var absent={},hd={key:"",at:0},bw=null;       /* hd: 이번 차례가 시작된 때(방장 기기 시계), bw: 봇이 생각하는 중 */
function teamsOk(G){var s={};G.players.forEach(function(p){s[p.team?1:0]=1;});return !!(s[0]&&s[1]);}
function canStart(G){return G.players.length>=2&&(!twoSide(G.opts.mode)||G.players.length===2||teamsOk(G));}
function smallTeam(G){var n=[0,0];G.players.forEach(function(p){n[p.team?1:0]++;});return n[0]<=n[1]?0:1;}
function pIndex(g,id){for(var i=0;i<g.P.length;i++)if(g.P[i].id===id)return i;return -1;}
function settle(G){if(G.g.over)G.phase="over";return true;}
function reduce(G,from,a){
  var host=from===G.host,i;
  switch(a.t){
    case "hello":
      for(i=0;i<G.players.length;i++) if(G.players[i].id===from){ if(G.phase==="lobby"){G.players[i].name=clean(a.name);G.players[i].u=uidOk(a.u);} return true; }
      if(G.phase!=="lobby"||G.players.length>=8) return false;
      G.players.push({id:from,name:clean(a.name),bot:0,u:uidOk(a.u),team:smallTeam(G)}); return true;
    case "leave":
      if(G.phase==="play"){i=pIndex(G.g,from);return i>=0&&D.drop(G.g,i)?settle(G):false;}
      if(G.phase!=="lobby") return false;
      G.players=G.players.filter(function(p){return p.id!==from;}); return true;
    case "opts":
      if(!host||G.phase!=="lobby") return false;
      if(MODEN[a.mode]) G.opts.mode=a.mode;
      if(GOALK[a.goal]) G.opts.goal=a.goal;
      if(typeof a.pub==="boolean") G.pub=a.pub;
      return true;
    case "team":
      if(G.phase!=="lobby") return false;
      for(i=0;i<G.players.length;i++){var q=G.players[i];if(q.id===a.id&&(q.id===from||(host&&q.bot))){q.team=q.team?0:1;return true;}}
      return false;
    case "bot+":
      if(!host||G.phase!=="lobby"||G.players.length>=8) return false;
      G.bn=(G.bn||0)+1; G.players.push({id:"bot"+G.bn,name:BOTN[(G.bn-1)%BOTN.length],bot:2,team:smallTeam(G)}); return true;
    case "bot-":
      if(!host||G.phase!=="lobby") return false;
      G.players=G.players.filter(function(p){return !(p.bot&&p.id===a.id);}); return true;
    case "botlv":
      if(!host||G.phase!=="lobby") return false;
      for(i=0;i<G.players.length;i++) if(G.players[i].bot&&G.players[i].id===a.id) G.players[i].bot=a.lv===1?1:a.lv===3?3:2;
      return true;
    case "start":
      if(!host||G.phase!=="lobby"||!canStart(G)) return false;
      if(G.players.length===2){G.players[0].team=0;G.players[1].team=1;}
      G.g=D.newGame(G.players,G.opts.mode,Math.random,G.opts.goal||"m"); G.gid=String(Math.floor(Date.now()/100));
      G.phase="play"; hd.key="";bw=null; return true;
    case "shot":
      if(G.phase!=="play"||!a.in||a.n!==G.g.n||a.ev!==G.g.ev) return false;      /* 같은 샷이 두 번 오거나 늦게 온 것은 무시 */
      if(pIndex(G.g,from)!==D.who(G.g)||!D.shoot(G.g,PH.clampIn(a.in))) return false;
      return settle(G);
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
  var g=G.g;
  if(!ctx.solo) for(i=0;i<g.P.length;i++){p=g.P[i];
    if(p.bot||p.out||p.id===G.host||ctx.present[p.id]){delete absent[p.id];continue;}
    if(!absent[p.id]) absent[p.id]=now; else if(now-absent[p.id]>20000){delete absent[p.id];D.drop(g,i);ch=true;if(g.over){settle(G);return true;}}
  }
  var key=G.gid+":"+g.ev;
  if(hd.key!==key){hd.key=key;hd.at=now+(g.last?g.last.t+1300:400);bw=null;}       /* 앞 샷이 다 구른 때 */
  p=g.P[D.who(g)];
  if(p.bot){
    if(!bw) bw={key:key,plan:BOT.plan(JSON.parse(JSON.stringify(g)),p.bot,Math.random),at:hd.at+BOT_MS*(.6+Math.random()*.6)};
    if(now>=bw.at&&bw.plan.out){if(!D.shoot(g,bw.plan.out))D.skip(g);bw=null;return settle(G);}
    if(now>=bw.at&&!bw.plan.step) bw=null;
  }else if(now>hd.at+TURN_MS+4000){D.skip(g);return settle(G);}
  return ch;
}
/* 봇은 조금씩 나눠 생각합니다(한꺼번에 하면 화면이 끊깁니다) */
setInterval(function(){
  if(!bw||bw.plan.out||!room||!room.isHost()||!G||G.phase!=="play") return;
  var t0=performance.now();while(performance.now()-t0<4)if(bw.plan.step())return;
},25);
function uidOk(u){return typeof u==="string"&&/^[0-9a-f-]{36}$/.test(u)?u:null;}
function newRoomState(){return {v:1,host:me,code:"",pub:true,phase:"lobby",opts:{mode:"4",goal:"m"},players:[{id:me,name:myName(),bot:0,u:acct?acct.uid:null,team:0}],g:null,bn:0};}

/* ───── 들어가기·나가기 ───── */
function makeRoom(){
  store("g3-name",myName());
  return new N.Room({game:"carom",cid:me,name:myName(),uid:function(){return acct?acct.uid:null;},reduce:reduce,tick:tick,
    onState:function(g){G=g;paint();},
    onChat:function(p){window.G3CHAT.onRoomMsg(p);},
    onError:function(m){say(m);leave();}});
}
function stopWatch(){if(watch){watch.close();watch=null;}}
function locked(){if(window.G3PVLOCK){say("미리보기는 관리자 계정으로 로그인해야 열립니다.");return true;}return false;}
function startSolo(){
  if(locked()) return;
  stopWatch();room=makeRoom();var s=newRoomState();s.pub=false;s.solo=true;s.bn=1;
  s.players.push({id:"bot1",name:BOTN[0],bot:2,team:1});room.solo_(s);window.G3CHAT.setRoom(null);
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
  srvQuit();
  if(room){room.leave();room=null;}
  window.G3CHAT.setRoom(null);
  G=null;overFor=null;sheetOpen=false;$("modal").hidden=true;
  if(location.hash) history.replaceState(null,"",location.pathname+location.search);
  paint();startWatch();
}
function startWatch(){
  if(NODB||watch) return;
  watch=N.watchRooms("carom",me,function(list){
    var el=$("rooms");
    if(!list.length){el.innerHTML='<p class="dim">지금 열려 있는 방이 없습니다.</p>';return;}
    el.innerHTML=list.slice(0,12).map(function(r){var x='<button class="btn sm" data-code="'+esc(r.code)+'"><span>'+esc(r.name)+'의 방 · '+esc(MODEN[r.mode]||"")+'</span><span>'+(+r.n||0)+'/8 '+(r.st?"관전":"들어가기")+'</span></button>';return r.st?x:'<div class="rrow">'+x+'<button class="btn sm ghost rw" data-code="'+esc(r.code)+'" data-w="1">관전</button></div>';}).join("");
  });
}

/* ───── 그리기 ───── */
function show(id){["home","room","play","look"].forEach(function(k){$(k).hidden=k!==id;});document.body.classList.toggle("playing",id==="play");document.body.classList.toggle("looking",id==="look");if(id!=="play")document.body.classList.remove("replay");}
function myPi(){return G&&G.g?pIndex(G.g,me):-1;}
function resetView(){vg=null;ack=null;aimKey=ballKey="";hudG=null;spinOff();PV.stop();PV.aimOff();PV.setPower(0);}
function idleTable(){if(PV.ready()){PV.setTable("carom");PV.setBalls(PH.rackCarom("4",0));}}
function paint(){
  if(PRAC.on) return;                                              /* 연습·도전 중에는 prac.js 가 화면을 맡음 */
  if(!G){if($("look").hidden){show("home");if(vg!=="home"&&PV.ready()){resetView();vg="home";idleTable();}}return;}
  if(room&&room.isHost()&&!G.solo) room.advertise(G.pub&&G.phase!=="over"?{code:G.code,name:(G.players[0]||{}).name||"",n:G.players.length,mode:G.opts.mode,st:G.phase==="lobby"?0:1}:null);
  if(G.phase==="lobby"){show("room");paintRoom();$("modal").hidden=true;overFor=null;sheetOpen=false;if(vg!=="lobby"&&PV.ready()){resetView();vg="lobby";idleTable();}return;}
  show("play");paintPlay();
}
function paintRoom(){
  var host=G.host===me,md=G.opts.mode,m8=md==="8",team=twoSide(md)&&G.players.length>2,gk=G.opts.goal||"m";
  $("rCode").textContent=G.solo?"봇전":G.code;
  $("bCopy").hidden=!!G.solo;$("prBox").hidden=!G.solo;
  $("rPlayers").innerHTML=G.players.map(function(p,i){
    var r='<div class="p"><span class="dot" style="background:'+COLORS[team?(p.team?1:0):i%8]+'"></span><span class="nm">'+(window.G3DECO?window.G3DECO.nameHTML(p.name,p.u):esc(p.name))+'</span>';
    if(team) r+=(p.id===me||(host&&p.bot))?'<button class="tm" data-team="'+esc(p.id)+'">'+TEAMN[p.team?1:0]+'팀 ▸</button>':'<small>'+TEAMN[p.team?1:0]+'팀</small>';
    if(p.bot){
      if(host) r+='<select data-bot="'+esc(p.id)+'">'+[1,2,3].map(function(l){return '<option value="'+l+'"'+(p.bot===l?" selected":"")+'>'+LVN[l]+'</option>';}).join("")+'</select><button class="x" data-del="'+esc(p.id)+'" aria-label="봇 빼기">×</button>';
      else r+='<small>봇 · '+LVN[p.bot]+'</small>';
    }else r+='<small>'+(p.id===G.host?"방장":"")+(p.id===me?" (나)":"")+'</small>';
    return r+'</div>';
  }).join("");
  $("rHost").hidden=!host;
  $("bBot").disabled=G.players.length>=8;
  Array.prototype.forEach.call($("oMode").children,function(b){b.classList.toggle("on",b.dataset.v===G.opts.mode);});
  $("oGoalW").hidden=!car(md);
  if(car(md))Array.prototype.forEach.call($("oGoal").children,function(b){b.textContent=D.GOALS[md][b.dataset.v]+"점";b.classList.toggle("on",b.dataset.v===gk);});
  $("oPubL").hidden=!!G.solo;$("oPub").checked=!!G.pub;
  var gl=car(md)?D.GOALS[md][gk]:0;
  $("oDesc").textContent=md==="4"?"4구: 구멍 없는 당구대. 내 공(흰 공 또는 노란 공)으로 빨간 공 두 개를 모두 맞히면 1점, 한 번 더 칩니다. 상대 공을 맞히면 파울(-1점). "+gl+"점을 먼저 내면 이깁니다. 셋 이상이면 두 팀."
    :"3구(쓰리쿠션): 내 공으로 다른 두 공을 모두 맞히되, 두 번째 공에 닿기 전에 쿠션에 3번 이상 닿아야 1점. 점수를 내면 한 번 더 칩니다. "+gl+"점을 먼저 내면 이깁니다. 셋 이상이면 두 팀.";
  var ok=canStart(G);
  $("rInfo").textContent=G.players.length<2?"두 명부터 할 수 있습니다. 봇을 넣어도 됩니다.":!ok?"A팀과 B팀에 한 명씩은 있어야 합니다.":host?"":"방장이 시작하기를 기다리는 중입니다.";
  $("bStart").hidden=!host;$("bStart").disabled=!ok;
}
function sname(g,si){var s=g.S[si];return s.m.map(function(k){return g.P[k].name;}).join(" · ");}
function scolor(g,si){return COLORS[si%8];}
function pill(i,gone){return '<i class="b'+(i>8?" st":"")+(gone?" gone":"")+'" style="--k:'+PV.color(i)+'">'+i+'</i>';}
/* 판을 화면에 맞춰 한 걸음 진행 */
function advance(){
  var g=G.g,key=G.gid+":"+g.ev,mine=myPi();
  if(!PV.ready()) return;
  if(vg!==G.gid){resetView();PV.setTable("carom");vg=G.gid;shown=g.n;skipN=g.skip?g.skip.n:0;overFor=null;spinSet(0,0,0);}
  if(PV.busy()) return;
  if(ack&&g.n<ack.n&&g.ev!==ack.a.ev){ack=null;aimKey=ballKey="";say("시간이 지나서 방금 친 것은 무효가 됐습니다.");}
  if(g.n>shown){
    if(ack&&ack.n===g.n&&g.last&&g.last.pi===mine){ack=null;shown=g.n;after();}        /* 내 기기에서 이미 보여 준 샷 */
    else if(g.n===shown+1&&g.last){
      var gid=G.gid,n=g.n;ack=null;aimKey="";PV.setPower(0);PV.setShooter(lookOf(g.last.pi));
      brkNext=!!g.last.brk;PV.play(g.last.bef,g.last.in,.75,function(){if(!G||!G.g||G.gid!==gid)return;shown=n;after();paint();},g.last.ci|0);return;
    }else{shown=g.n;ack=null;}
  }
  if(ack) return;                                                      /* 보낸 샷을 방장이 받기를 기다림 */
  if(ballKey!==key){ballKey=key;PV.setBalls(g.b);turnAt=Date.now();}
  if(g.skip&&g.skip.n!==skipN){skipN=g.skip.n;toast(g.P[g.skip.pi].name+" 시간 초과","bad");SND.sfx("bust");}
  if(G.phase==="play"&&mine>=0&&D.who(g)===mine){
    if(aimKey!==key){aimKey=key;spinSet(0,0,0);PV.setShooter(lookOf(mine));var ci=D.cueOf(g);
      PV.aimOn({b:g.b.map(function(b){return b?b.slice():null;}),hand:g.hand,legal:g.brk?[]:D.legal(g),ci:ci,bad:g.mode==="4"?[1-ci]:[]});if(g.brk)PV.setDir(1,0);SND.sfx("turn");}
  }else{if(aimKey)aimKey="";spinOff();PV.aimOff();}
}
/* 샷 하나를 다 보여 준 뒤의 알림 (판은 이미 그 샷 뒤의 상태) */
function after(){
  var g=G.g,L=g.last;if(!L||g.over)return;
  if(car(g.mode)){
    var sp=g.S[D.sideOf(g,L.pi)].pts;
    if(L.foul){toast("파울: "+L.foul+" (-1점)","bad");SND.sfx("bust");}
    else if(L.score){toast("득점! "+sp+"점","good");SND.sfx(g.P[L.pi].run>2?"bull":"good");}
    else if(L.why) toast(L.why);
    return;
  }
  if(L.foul){toast("파울: "+L.foul,"bad");SND.sfx("bust");}
  else if(L.grp){toast(sname(g,D.sideOf(g,L.pi))+": "+(L.grp===1?"민무늬":"줄무늬"),"good");SND.sfx("good");}
  else if(L.pots.length){toast(L.pots.length>1?L.pots.length+"개!":L.pots[0]+"번 쏙","good");SND.sfx(L.pots.length>1?"bull":"good");}
}
/* 승부가 난 샷 하나를 끝난 뒤 한 번 천천히 보여 줌(건너뛸 수 있음). 나가서 끝난 판·이닝 제한으로 끝난 판은 없음 */
var rpFor=null;
function lastReplay(){
  var g=G.g,L=g.last,o=null,gid=G.gid;
  if(!L||L.n!==g.n||g.n<1||g.win<0||g.P.some(function(p){return p.out;})||(window.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches)) return false;
  if(car(g.mode)){if(!L.score)return false;o={objs:g.mode==="4"?[2,3]:[0,1,2].filter(function(k){return k!==L.ci;})};}
  else o={pot:g.mode==="9"?9:8};
  PV.setShooter(lookOf(L.pi));
  return PV.replay(L.bef,L.in,L.ci|0,o,function(){if(!G||!G.g||G.gid!==gid)return;PV.setBalls(G.g.b);paint();});
}
function paintPlay(){
  fetchLooks();
  var g=G.g,mine=myPi();
  if(padFor!==G.gid){padFor=G.gid;fetchLooks();}
  advance();
  var caught=!PV.busy()&&shown===g.n&&!ack,w=D.who(g),can=caught&&G.phase==="play"&&w>=0&&w===mine;
  $("ctl").classList.toggle("off",!can);$("pw").classList.toggle("off",!can);
  if(caught||hudG!==G.gid){
    hudG=G.gid;
    $("hMode").textContent=MODEN[g.mode]+(car(g.mode)?" · "+g.goal+"점":"");
    var two=twoSide(g.mode);$("hChips").className="chips"+(two?" two":"");
    $("hChips").innerHTML=g.S.map(function(s,si){
      var t="";
      if(car(g.mode))t='<span><i class="cb" style="background:'+PV.color(si)+'"></i><b>'+s.pts+'</b><small>/'+g.goal+'점 · '+(s.inn+(si===g.cur&&!g.over?1:0))+'이닝</small></span>';
      else if(two){if(!s.grp)t='<small>아직 안 정해짐</small>';else if(!D.left(g.b,s.grp).length)t=pill(8,!g.b[8]);else for(var k=s.grp===1?1:9,e=k+6;k<=e;k++)t+=pill(k,!g.b[k]);}
      else t='<b>'+s.m.reduce(function(x,k){return x+g.P[k].pots;},0)+'</b><small>개</small>';
      return '<div class="chip'+(s.m.indexOf(mine)>=0?" me":"")+(!g.over&&si===g.cur?" view":"")+(s.lost?" done":"")+'" style="--c:'+scolor(g,si)+'"><span class="n">'+g.S[si].m.map(function(k){return dnm(g.P[k].name,g.P[k].id);}).join(" · ")+'</span><span class="s">'+t+'</span></div>';
    }).join("");
    var hb="";if(!two)for(var i=1;i<10;i++)hb+=pill(i,!g.b[i]);$("hBalls").innerHTML=hb;$("hBalls").hidden=two;
  }
  var ft=$("fTurn"),h;document.body.classList.toggle("replay",PV.replaying());
  if(PV.replaying()) h='<span>느린 다시 보기</span><button class="btn sm" id="bSkipRp">건너뛰기</button>';
  else if(!caught) h=ack&&!PV.busy()?"보내는 중…":"&nbsp;";
  else if(G.phase==="over") h='<span>판이 끝났습니다</span><button class="btn sm" id="bRes">결과 보기</button>';
  else if(can&&g.mode==="4") h=(D.cueOf(g)?"노란":"흰")+" 공으로 빨간 공 둘을 맞히세요 · "+(D.cueOf(g)?"흰":"노란")+" 공은 파울";
  else if(can&&g.mode==="3") h=(D.cueOf(g)?"노란":"흰")+" 공으로 두 공을 맞히세요 · 두 번째 공 전에 쿠션 3번";
  else if(can) h=g.hand?"흰 공을 끌어 옮길 수 있습니다"+(g.hand===2?" (줄 뒤쪽)":""):g.mode==="9"?D.legal(g)[0]+"번을 먼저 맞히세요":D.legal(g)[0]===8?"8번을 넣으면 이깁니다":!g.S[g.cur].grp?"아무 공이나 노리세요 (8번 빼고)":g.S[g.cur].grp===1?"민무늬 공을 노리세요":"줄무늬 공을 노리세요";
  else h=dnm(g.P[w].name,g.P[w].id)+"의 차례"+(mine<0?" (구경 중)":"");
  if(ft._h!==h){ft._h=h;ft.innerHTML=h;}
  fitPad();
  srvSync();
  if(G.phase==="over"&&overFor!==G.gid&&caught&&rpFor!==G.gid){rpFor=G.gid;srvPractice();PV.aimOff();lastReplay();paint();}   /* 기록은 다시 보기 전에 남김 */
  else if(G.phase==="over"&&overFor!==G.gid&&caught){overFor=G.gid;PV.aimOff();openSheet(true);SND.sfx("over");if(g.win>=0&&g.win===D.sideOf(g,mine))party();}
  else if(sheetOpen&&caught) openSheet(G.phase==="over");
}
/* 이겼을 때 색종이가 한 번 천천히 내려옴 */
function party(){if(Q.has("noassets"))return;var d=document.createElement("div");d.id="party";document.body.appendChild(d);setTimeout(function(){d.remove();},3600);}
function toast(t,cls){var el=$("toast");el.textContent=t;el.className="on "+(cls||"");clearTimeout(toastT);toastT=setTimeout(function(){el.className="";},1700);}
function doShot(p){
  if(PRAC.on){PRAC.shot(PV.input(p,spinA,spinB,spinE));return;}
  if(!G||G.phase!=="play"||ack||PV.busy()||shown!==G.g.n) return;
  var g=G.g,mine=myPi();if(mine<0||D.who(g)!==mine||!PV.state().on) return;
  var q=PV.input(p,spinA,spinB,spinE),bef=g.b.map(function(b){return b?b.slice():null;}),ci=D.cueOf(g);
  if(g.hand&&q.cx!=null) bef[0]=[q.cx,q.cy];
  var gid=G.gid;ack={n:g.n+1,gid:gid,at:Date.now(),a:{t:"shot",n:g.n,ev:g.ev,in:q},tries:1};
  spinOff();PV.setPower(0);aimKey="";
  brkNext=!!g.brk;PV.play(bef,q,.09,function(){if(!G||!G.g||G.gid!==gid)return;if(ack)ack.at=Date.now();paint();},ci);
  room.act(ack.a);paint();
}
function sheetHTML(){
  var g=G.g,mine=myPi(),cr=car(g.mode),h='<div class="sheetwrap"><table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>'+(cr?"득점":"넣은 공")+'</th><th>최다 연속</th><th>파울</th><th>친 횟수</th></tr></thead><tbody>';
  D.ranking(g).forEach(function(r){g.S[r.si].m.forEach(function(k){var p=g.P[k];
    h+='<tr'+(k===mine?' class="me"':'')+'><td class="num">'+(g.over?r.rank:"-")+'</td><td class="nm"><span style="color:'+scolor(g,r.si)+'">●</span> '+dnm(p.name,p.id,1)+(p.out?' <small class="dim">나감</small>':'')+'</td><td class="big">'+p.pots+'</td><td class="num">'+p.best+'</td><td class="num">'+p.foul+'</td><td class="num">'+p.shots+'</td></tr>';});});
  return h+'</tbody></table></div>';
}
function openSheet(final){
  sheetOpen=true;var g=G.g;
  $("mTitle").textContent=final?(g.win>=0?"승리 · "+sname(g,g.win):"판이 끝났습니다"):"점수표";
  if(car(g.mode))$("mTitle").textContent+=" · "+g.S.map(function(s){return s.pts;}).join(" : ");
  $("mBody").innerHTML=(final&&g.why?'<p class="dim" style="margin-bottom:8px">'+esc(g.why)+'</p>':'')+sheetHTML();
  var b="";
  if(final){
    b+=G.host===me?'<button class="btn pri" id="mAgain">한 판 더</button>':'<p class="dim" style="flex:1 1 100%">방장이 다시 시작하기를 기다리는 중입니다.</p>';
    b+='<button class="btn ghost" id="mLeave">나가기</button><button class="btn ghost" id="mClose">당구대 보기</button>';
  }else b='<button class="btn" id="mClose">닫기</button>';
  $("mBtns").innerHTML=b;$("modal").hidden=false;
}

/* ───── 서버 전적 ─────
   사람이 둘인 1:1 3구·4구: 시작할 때 자리를 잡고(g3c_open, 모드·목표 점수), 끝나면 각자 결과를 알립니다(g3c_report).
   알린 결과가 서로 맞을 때만 서버가 기록합니다(g3c_close, game='carom'). 업적은 g3c_claim(포켓볼 업적과 따로).
   서버 SQL(_sql/carom/g3-carom.sql)이 아직 없거나 안 되면 기록만 안 남습니다. 팀전은 기록하지 않습니다. */
var SRV=!NODB&&(((N.NS==="live"||(N.PV&&N.NS==="pv"))&&!/^zz/i.test(me))||(Q.has("srv")&&!N.PV)),sv=null,pracFor=null;
function rpc(n,a){return N.sb().then(function(c){return c.rpc(n,a);}).then(function(r){if(r.error)throw r.error;return r.data;});}
function scid(x){return String(x||me).toLowerCase().replace(/[^a-z0-9]/g,"").slice(0,40);}
function humans(g){var n=0;for(var i=0;i<g.P.length;i++)if(!g.P[i].bot)n++;return n;}
function isTeam(g){return g.S.some(function(s){return s.m.length>1;});}
/* 모두의 기기에서 똑같이 나오는 결과: {자리: {r 등수(무승부면 둘 다 1), p 낸 점수, b 최다 연속 득점, f 파울, m 마세 득점}} */
function resultOf(g){var o={};D.ranking(g).forEach(function(r){g.S[r.si].m.forEach(function(k){var p=g.P[k];o[scid(p.id)]={r:r.rank,p:p.pots,b:p.best,f:p.foul,m:p.ms||0};});});return o;}
function srvSync(){
  if(!SRV||!G||!G.g||G.solo) return;
  var g=G.g,mine=myPi(); if(mine<0||isTeam(g)||humans(g)<2||scid().length<8) return;
  var key=G.code+":"+G.gid,s=sv;
  if(!s||s.key!==key){
    s=sv={key:key,secret:null,dead:false,done:false};
    rpc("g3c_open",{p_key:key,p_cid:scid(),p_mode:g.mode,p_goal:g.goal}).then(function(d){if(d&&d.secret){s.secret=d.secret;if(G&&G.g)srvSync();}else s.dead=true;},function(){s.dead=true;});
    return;
  }
  if(G.phase==="over"&&s.secret&&!s.dead&&!s.done){s.done=true;
    rpc("g3c_report",{p_key:s.key,p_cid:scid(),p_secret:s.secret,p_res:resultOf(g)}).then(function(){srvClose(s,0);},function(){});}
}
function srvClose(s,n){
  rpc("g3c_close",{p_key:s.key,p_cid:scid(),p_secret:s.secret}).then(function(r){
    if(r&&r.wait&&n<30) setTimeout(function(){srvClose(s,n+1);},4000); else srvAfter(r&&r.saved>0);
  },function(){if(n<6)setTimeout(function(){srvClose(s,n+1);},5000);});
}
/* 판 도중에 스스로 나감 */
function srvQuit(){var s=sv;if(s&&s.secret&&!s.done&&G&&G.phase==="play"&&s.key===G.code+":"+G.gid){s.done=true;rpc("g3c_report",{p_key:s.key,p_cid:scid(),p_secret:s.secret,p_res:null}).then(null,function(){});}}
/* 봇하고만 한 판: 로그인한 사람은 결과를 올립니다(적은 포인트, 하루 상한) */
function stats(p,g){return {pots:p.pots,best:p.best,foul:p.foul,ms:p.ms||0,shots:p.shots,draw:g.win<0?1:0};}
function srvPractice(){
  if(!SRV||!acct||!G||!G.g||isTeam(G.g)||pracFor===G.gid) return;
  var g=G.g,mine=myPi(); if(mine<0||humans(g)!==1||g.P.length!==2) return;          /* 서버는 1:1 봇전만 받음 */
  pracFor=G.gid;
  var lv=3,i,si=D.sideOf(g,mine),r=D.ranking(g).filter(function(x){return x.si===si;})[0];
  for(i=0;i<g.P.length;i++) if(g.P[i].bot) lv=Math.min(lv,g.P[i].bot);
  rpc("g3_practice_add",{p_game:"carom",p_mode:g.mode,p_key:(G.code||"solo")+"-"+G.gid,p_level:lv===1?"easy":lv===3?"hard":"normal",
    p_bots:g.P.length-1,p_rank:r.rank,p_score:g.P[mine].pots,p_stat:stats(g.P[mine],g)}).then(function(){srvAfter(true);},function(){});
}
/* 기록이 남은 뒤: 새로 딴 업적·레벨 보상을 알립니다 */
function srvAfter(saved){
  if(!acct||!saved) return;
  rpc("g3c_claim",{}).then(function(a){
    if(a&&a.length) say("업적 달성: "+a.map(function(x){return x.name+" (+"+x.points+"P)";}).join(", "));
    return rpc("claim_level_rewards",{});
  }).then(function(l){if(l&&l.length) setTimeout(function(){say("레벨 보상: "+l.map(function(x){return x.name;}).join(", "));},2800);},function(){});
}

/* ───── 순위 · 전적 · 업적 화면 ───── */
var recTab="rank",recPer="week";
var PERN={day:"오늘",week:"이번 주",month:"이번 달",all:"전체"};
function recOpen(){
  sheetOpen=false;$("mTitle").textContent="3구·4구 기록";
  $("mBody").innerHTML='<div class="seg" id="recTabs">'+[["rank","순위"],["best","승률"],["hist","내 전적"],["ach","업적"]].map(function(t){return '<button data-tab="'+t[0]+'"'+(recTab===t[0]?' class="on"':'')+'>'+t[1]+'</button>';}).join("")+'</div>'+
    '<div class="seg" id="recPer" style="margin-top:6px"'+(recTab==="rank"||recTab==="best"?"":" hidden")+'>'+Object.keys(PERN).map(function(k){return '<button data-per="'+k+'"'+(recPer===k?' class="on"':'')+'>'+PERN[k]+'</button>';}).join("")+'</div><div id="recBox" class="sheetwrap" style="margin-top:8px;min-height:120px"><p class="dim">불러오는 중…</p></div>';
  $("mBtns").innerHTML='<button class="btn" id="mClose">닫기</button>';$("modal").hidden=false;
  var tab=recTab,per=recPer,box=$("recBox");
  function put(h){if(recTab===tab&&recPer===per&&$("recBox")===box)box.innerHTML=h;}
  function none(t){put('<p class="dim">'+t+'</p>');}
  function fail(){none("기록을 불러오지 못했습니다. (서버 준비 중이거나 인터넷 문제)");}
  if(NODB){none("서버를 쓰지 않는 시험 주소입니다.");return;}
  if((tab==="hist")&&!acct){none("로그인하면 내 전적이 남습니다. 로그인은 요트 다이스 화면에서 할 수 있어요.");return;}
  if(tab==="rank") rpc("g3_rank_board",{p_game:"carom",p_period:per,p_friends:false}).then(dprep).then(function(a){
    if(!a||!a.length) return none("아직 기록이 없습니다. 사람끼리 한 판(로그인한 사람 2명 이상)이 순위에 들어갑니다.");
    put('<table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>1등</th><th>판 수</th><th>평균 등수</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm">'+rkn(r)+'</td><td class="big">'+r.wins+'</td><td class="num">'+r.games+'</td><td class="num">'+r.avg_rank+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else if(tab==="best") rpc("g3c_rate_board",{p_period:per}).then(dprep).then(function(a){
    if(!a||!a.length) return none("아직 기록이 없습니다. 사람끼리 3판 이상 한 사람의 승률입니다.");
    put('<table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>승률</th><th>판 수</th><th>최다 연속</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm">'+rkn(r)+'</td><td class="big">'+(+r.rate)+'%</td><td class="num">'+(+r.games)+'</td><td class="num">'+(+r.best)+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else if(tab==="hist") rpc("g3_my_history",{p_game:"carom",p_limit:30}).then(function(a){
    if(!a||!a.length) return none("아직 전적이 없습니다.");
    var BL={"bot:easy":"봇전 쉬움","bot:normal":"봇전 보통","bot:hard":"봇전 어려움",match:"대전"};
    put('<table class="sheet"><thead><tr><th>날짜</th><th>종류</th><th>등수</th><th>득점</th><th>최다 연속</th><th>파울</th></tr></thead><tbody>'+a.map(function(r){
      var d=new Date(r.at),st=r.stat||{};
      return '<tr><td class="num">'+(d.getMonth()+1)+"/"+d.getDate()+'</td><td>'+(BL[r.kind]||"")+'</td><td class="num">'+(+r.rank)+"/"+(+r.players)+'</td><td class="big">'+(+r.score)+'</td><td class="num">'+(+st.best||0)+'</td><td class="num">'+(+st.foul||0)+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else N.sb().then(function(c){
    return Promise.all([c.from("achievements").select("id,name,descr,hidden,points,sort").eq("game","carom").order("sort"),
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
var brkNext=false;
PV.onEvent=function(n,v){if(n==="cue")SND.sfx("pcue");else if(n==="ball")SND.sfx(brkNext&&v>.35?(brkNext=false,"pbreak"):v>.35?"pball":"pball2");else if(n==="rail")SND.sfx("prail");else if(n==="pot")SND.sfx("ppot");};
/* ───── 치는 막대 · 당점 · 미세 조준 ───── */
(function(){
  var el=$("pw"),bar=$("pwIn"),act=null,p=0;
  function set(v){p=v;bar.style.height=Math.round(v*100)+"%";el.classList.toggle("hot",v>.04);PV.setPower(v);}
  el.addEventListener("pointerdown",function(e){if(el.classList.contains("off")||act!==null)return;act=e.pointerId;el._y=e.clientY;try{el.setPointerCapture(act);}catch(_){}set(0);e.preventDefault();});
  el.addEventListener("pointermove",function(e){if(act!==e.pointerId)return;set(Math.max(0,Math.min(1,(e.clientY-el._y)/Math.max(110,el.clientHeight*.7))));});
  function end(e,ok){if(act!==e.pointerId)return;act=null;var v=p;set(0);if(ok&&v>.04&&!el.classList.contains("off"))doShot((v-.04)/.96);}
  el.addEventListener("pointerup",function(e){end(e,true);});el.addEventListener("pointercancel",function(e){end(e,false);});
})();
/* 당점(a 옆, b 위아래)과 큐 각도(도). deg 를 빼면 각도는 그대로 */
function spinSet(a,b,deg){
  spinA=a;spinB=b;var d=$("spDot");d.style.left=50+a*36+"%";d.style.top=50-b*36+"%";
  if(deg!=null){deg=Math.max(0,Math.min(80,Math.round(deg)));spinE=deg?Math.round(Math.sin(deg*Math.PI/180)*1e5)/1e5:0;$("spE").value=deg;$("spEv").textContent=deg+"°"+(deg>=30?" · 마세":"");$("spAng").textContent=deg?deg+"°":"";}
  PV.setSpin(spinA,spinB,spinE);
}
on("spE","input",function(e){spinSet(spinA,spinB,+e.target.value);});
/* 당점 시점(3D): 수구 바로 뒤로 카메라가 가서, 공을 눌러 당점을 찍고 공 밖을 위아래로 끌어 큐를 세움(view.js 가 손짓을 읽어 onSpin 으로 알림) */
var spinPrev=null;
function canAim(){return !$("ctl").classList.contains("off");}
function spinOn(){if(!canAim())return;if(PV.mode()!=="spin"){spinPrev=PV.mode();PV.setMode("spin");}$("sp3").hidden=false;$("bSpin").classList.add("on");}
function spinOff(){if(PV.mode()==="spin")PV.setMode(spinPrev==="cue"?"cue":"top");spinPrev=null;$("sp3").hidden=true;$("bSpin").classList.remove("on");}
PV.onSpin=function(a,b,deg){if(!canAim())return;spinSet(a==null?spinA:a,b==null?spinB:b,deg);};
PV.onBallTap=function(){if(canAim())spinOn();};
function hold(id,d){
  var iv=0,n=0,el=$(id);
  function go(){n++;PV.turn(d*(n>10?.008:.0018));}
  el.addEventListener("pointerdown",function(e){e.preventDefault();n=0;go();clearInterval(iv);iv=setInterval(go,60);});
  ["pointerup","pointerleave","pointercancel"].forEach(function(k){el.addEventListener(k,function(){clearInterval(iv);});});
}
hold("bL",1);hold("bR",-1);
window.addEventListener("keydown",function(e){if((!PRAC.on&&(!G||G.phase!=="play"))||/INPUT|SELECT|TEXTAREA/.test((e.target||{}).tagName||""))return;if(e.key==="ArrowLeft")PV.turn(e.shiftKey?.0009:.005);else if(e.key==="ArrowRight")PV.turn(e.shiftKey?-.0009:-.005);
  else if((e.key==="ArrowUp"||e.key==="ArrowDown")&&canAim()){e.preventDefault();spinSet(spinA,spinB,+$("spE").value+(e.key==="ArrowUp"?1:-1)*(e.shiftKey?5:1));}   /* 큐 각도 */
  else if(e.key==="Escape"&&PV.mode()==="spin")spinOff();});
function sndLabel(){var t=SND.label();$("bSnd").textContent=t;$("bSnd0").textContent=t;}
/* ───── 버튼 ───── */
function on(id,ev,f){$(id).addEventListener(ev,f);}
on("bSolo","click",startSolo);on("bMake","click",startRoom);
on("bJoin","click",function(){joinRoom($("code").value);});
on("rooms","click",function(e){var b=e.target.closest("[data-code]");if(b){if(b.dataset.w==="1")N.wantWatch=1;joinRoom(b.dataset.code);}});
on("bLeave","click",leave);
on("bQuit","click",function(){if(PRAC.on){PRAC.quit();return;}if(G&&G.phase==="play"&&!confirm("판에서 나갈까요?"))return;leave();});
on("bStart","click",function(){room.act({t:"start"});});
on("bBot","click",function(){room.act({t:"bot+"});});
on("rPlayers","click",function(e){var t=e.target.closest("[data-team]");if(t){room.act({t:"team",id:t.dataset.team});return;}var b=e.target.closest("[data-del]");if(b)room.act({t:"bot-",id:b.dataset.del});});
on("rPlayers","change",function(e){var s=e.target.closest("[data-bot]");if(s)room.act({t:"botlv",id:s.dataset.bot,lv:+s.value});});
on("oMode","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",mode:b.dataset.v});});
on("oGoal","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",goal:b.dataset.v});});
on("oPub","change",function(e){room.act({t:"opts",pub:e.target.checked});});
on("bCopy","click",function(){
  var u=location.origin+location.pathname+location.search+"#"+G.code;
  if(navigator.clipboard) navigator.clipboard.writeText(u).then(function(){say("초대 링크를 복사했습니다.");},function(){say(u);}); else say(u);
});
on("fTurn","click",function(e){if(e.target.id==="bRes")openSheet(true);else if(e.target.id==="bSkipRp")PV.skipReplay();});
on("bSpin","click",function(){if(PV.mode()==="spin")spinOff();else spinOn();});
on("spOk","click",spinOff);on("spZero","click",function(){spinSet(0,0,0);});
on("bView","click",function(){spinOff();var m=PV.mode()==="top"?"cue":"top";PV.setMode(m);store("g3p-view",m);viewLabel();});
function viewLabel(){$("bView").textContent=PV.mode()==="top"?"큐 시점":"위에서";}
on("bRec","click",recOpen);
/* ── 꾸미기: 장착 화면 + 사람마다 자기 꾸미기 보이기 ──
   판에서는 서버에 "장착"으로 저장된 것만 씁니다. 장착 화면 안에서는 사기 전에 입혀 볼 수 있습니다.
   목록의 순서·이름은 CAT, 값·얻는 방법·가졌는지는 서버(items, owned)에서 읽습니다. 서버에 없는 것은 "준비 중". */
var CAT={ball:{kind:"pball",list:[["classic","기본 공"],["marble","대리석"],["candy","사탕"],["jade","옥"],["ember","불씨"],["night","밤하늘"],["gold","황금 띠"]]},
  cue:{kind:"pcue",list:[["classic","기본 큐"],["walnut","호두나무"],["mint","민트"],["ocean","바다"],["ember","불씨"],["galaxy","은하수"],["gold","황금"]]},
  table:{kind:"ptable",list:[["classic","초록 천"],["blue","파란 천"],["wine","포도주"],["night","밤하늘"],["gold","황금 틀"]]}};
var ACHN={pl_run5:"업적 ‘다섯 개 연속’",pl_wins_10:"업적 ‘당구장 단골’"};
var SLOT={pball:"ball",pcue:"cue",ptable:"table"},BASEL={ball:"classic",cue:"classic",table:"classic"};
function known(tab,k){return CAT[tab].list.some(function(x){return x[0]===k;});}
var LK={},SHOP={tab:"cue",sel:{},by:{},owned:{},eq:Object.assign({},BASEL),bal:null,busy:false,arm:null};
function rowsToLooks(rows){(rows||[]).forEach(function(r){var t=SLOT[r.slot],k=r.data&&r.data.k;if(!t||!known(t,k))return;(LK[r.user_id]=LK[r.user_id]||{})[t]=k;});}
function lookOf(pi){
  if(!G||!G.g||!G.g.P[pi]) return null;
  var id=G.g.P[pi].id,u=null;G.players.forEach(function(p){if(p.id===id)u=p.u;});
  if(id===me&&acct) u=acct.uid;
  return u?LK[u]:null;
}
/* 다른 사람 꾸미기 불러오기. 새로 보이는 사람(관전 중 들어온 사람·늦게 로그인한 방장)이 생길 때마다 그 사람만 더 불러옵니다 */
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
  return G3LOAD.wait(rpc("g3_looks",{ids:[acct.uid]}),5000).then(function(rows){LK[acct.uid]={};rowsToLooks(rows);SHOP.eq=Object.assign({},BASEL,LK[acct.uid]);if($("look").hidden)myLook();},function(){});
}
function shopLoad(){
  if(NODB) return Promise.resolve();
  return N.sb().then(function(c){
    var jobs=[c.from("items").select("id,kind,name,price,data").in("kind",["pball","pcue","ptable"])];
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
function myLook(){PV.setLook(SHOP.eq);}
function lookNow(){PV.setLook(SHOP.sel);PV.setShooter(SHOP.sel);lookAim();}
/* 꾸미기 화면의 당구대: 큐를 겨눈 모습 */
function lookAim(){if(PV.busy())return;PV.setTable("carom");var b=PH.rackCarom("4",0);b[0]=[.3,0];PV.setBalls(b);PV.aimOn({b:b,hand:0,legal:[2,3],ci:0});PV.setDir(1,.02);PV.setPower(.25);}
function lookThrow(){if(PV.busy())return;PV.setTable("carom");var b=PH.rackCarom("4",0);b[0]=[.3,0];PV.setMode("top");PV.play(b,PH.clampIn({dx:1,dy:(Math.random()-.5)*.3,p:.7,a:.6,b:.2}),.6,function(){if(!$("look").hidden)setTimeout(function(){if(!$("look").hidden&&!PV.busy()){lookView();lookAim();}},900);});}
function swatch(t,k){
  if(t==="ball"){var a=PV.BALLS[k],c=(a.cols&&a.cols[3])||PV.COL[3];return "radial-gradient(circle at 34% 28%,#fffb,transparent 34%),radial-gradient(circle,#fffdf5 0 30%,"+(a.band||c)+" 31% 36%,"+c+" 37%)";}
  if(t==="cue"){var q=PV.CUES[k];return "linear-gradient(135deg,"+q.shaft+" 46%,"+q.ring+" 46% 54%,"+q.butt+" 54%)";}
  var d=PV.TABLES[k];return "radial-gradient(circle,"+d.cloth+" 0 56%,"+d.wood+" 58%)";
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
var lkMode="top";
function lookView(){PV.setMode(SHOP.tab==="cue"?"showcue":"show");}
function lookOpen(){
  if(locked()||!PV.ready())return;
  SHOP.sel=Object.assign({},SHOP.eq);SHOP.arm=null;lkMode=PV.mode();
  show("look");lookPaint();lookView();PV.setPad(56,$("look").querySelector(".lkSheet").offsetHeight,0);lookNow();
  shopLoad().then(function(){if(!$("look").hidden)lookPaint();});
}
function lookClose(){PV.setMode(lkMode);myLook();PV.setShooter(SHOP.eq);vg=null;show("home");paint();fitPad();}
on("bLook","click",lookOpen);
on("lkBack","click",lookClose);
on("lkThrow","click",lookThrow);
on("lkAct","click",lookAct);
$("lkTabs").addEventListener("click",function(e){var b=e.target.closest("button");if(b){SHOP.tab=b.dataset.t;SHOP.arm=null;lookView();lookPaint();}});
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
  /* 보낸 샷이 방장에게 닿지 않았으면 다시 보내고, 그래도 안 되면 다시 칠 수 있게 */
  if(ack&&!PV.busy()&&G.g.n<ack.n&&Date.now()-ack.at>3000){
    if(ack.tries++<3){ack.at=Date.now();room.act(ack.a);}else{ack=null;aimKey=ballKey="";paint();}
  }
  var el=$("fTimer");
  if(G.phase!=="play"||PV.busy()||ack){el.style.visibility="hidden";return;}
  var left=Math.max(0,Math.min(1,1-(Date.now()-turnAt)/TURN_MS));
  el.style.visibility="visible";el.firstChild.style.transform="scaleX("+left+")";el.classList.toggle("low",left<0.25);
},200);

/* ───── 시작 ───── */
$("nick").value=clean(Q.get("name")||store("g3-name")||("손님"+Math.floor(100+Math.random()*900)));
function fitPad(){if(!$("look").hidden)return;var pl=!$("play").hidden,h=$("hud").getBoundingClientRect().height,f=$("foot").getBoundingClientRect().height;
  /* 단추·글줄이 생겼다 없어질 때마다 판이 가까워졌다 멀어졌다 하지 않게: 같은 화면 크기에서는 가장 컸던 높이를 유지(요트와 같은 방식) */
  var key=innerWidth+"x"+innerHeight+(pl?"p":"");if(fitPad.k!==key){fitPad.k=key;fitPad.h=0;fitPad.f=0;}
  h=fitPad.h=Math.max(fitPad.h,h);f=fitPad.f=Math.max(fitPad.f,f);PV.setPad(pl?Math.round(h):20,pl?Math.round(f):20,pl?64:0);}
window.G3CHAT.init({cid:me,name:myName,say:say});
N.account().then(function(a){if(!a)return;acct=a;if(room&&G&&G.phase==="lobby")room.act({t:"hello",name:clean(a.name),u:a.uid});/* 방을 먼저 만들고 로그인이 늦게 확인되면 내 계정을 방에 알림 */myLookLoad();$("nick").value=clean(a.name);$("nick").disabled=true;$("nick").title="로그인한 계정의 별명입니다";});
SND.play("carom");sndLabel();
/* 연습·도전(prac.js)에 넘기는 것들 */
PRAC.init({car:car(newRoomState().opts.mode),PV:PV,PH:PH,D:D,SND:SND,toast:toast,store:store,fitPad:fitPad,pill:pill,spinSet:spinSet,spinOff:function(){spinOff();},
  start:function(){leave();stopWatch();show("play");resetView();vg="prac";PV.setShooter(SHOP.eq);$("fTimer").style.visibility="hidden";$("bSheet").hidden=true;$("modal").hidden=true;},
  end:function(){resetView();vg=null;$("bSheet").hidden=false;$("modal").hidden=true;$("hBalls").classList.remove("pr");startSolo();}});
PV.init($("cv")).then(function(){if(store("g3p-view")==="cue")PV.setMode("cue");viewLabel();myLook();fitPad();vg=null;paint();if(Q.has("look")&&!location.hash&&!G)N.account().then(function(){setTimeout(function(){if(!G&&$("look").hidden)lookOpen();},50);});},function(){say("3D 도구를 받지 못했습니다. 인터넷을 확인하고 새로고침해 주세요.");});
window.addEventListener("resize",function(){setTimeout(fitPad,50);});
new MutationObserver(function(){fitPad();}).observe($("play"),{attributes:true,attributeFilter:["hidden"]});
if(Q.has("debug")) window.__g3={state:function(){return G;},room:function(){return room;},view:function(){return {vg:vg,shown:shown,ack:ack,aimKey:aimKey};},srv:function(){return sv;},me:me,shot:doShot,resultOf:resultOf};
var h0=location.hash.replace("#","");
if(h0.length===5&&!NODB&&window.G3PVLOCK){window.addEventListener("g3pvopen",function(){if(!room)joinRoom(h0);});startWatch();}
else if(h0.length===5&&!NODB) joinRoom(h0); else startWatch();
/* 칭호·닉네임 효과를 불러오면 다시 그림 */
window.addEventListener("g3deco",function(){try{paint();}catch(e){}});
})();
