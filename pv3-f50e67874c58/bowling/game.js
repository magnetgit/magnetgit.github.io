/* 볼링: 방 규칙(방장 쪽)과 화면 연결. 점수 규칙은 engine.js, 물리는 phys.js, 3D 는 view.js */
(function(){
"use strict";
var D=window.BOWL,PH=window.BPHYS,N=window.G3NET,Q=N.Q,me=N.cid();
var COLORS=["#ff5d5d","#4da3ff","#ffd24d","#5fd38a","#c58bff","#ff9b4d","#4fd6d6","#ff7fc0"];
var BOTN=["봇 초롱","봇 다람","봇 모루","봇 여울","봇 바람","봇 솔","봇 누리","봇 가람"];
var OILN={short:"짧은 기름",mid:"보통 기름",long:"긴 기름"},OILV={short:1,mid:2,long:3},OILD={short:"짧은 기름: 공이 일찍 바닥을 물어 많이 휩니다.",mid:"보통 기름: 지금까지의 레인입니다.",long:"긴 기름: 공이 오래 미끄러져 늦게, 조금만 휩니다."};
function oilOf(G){return OILV[G&&G.opts&&G.opts.oil]||2;}
var LVN={1:"쉬움",2:"보통",3:"어려움"}, MODEN={solo:"개인전",team:"팀전"}, TEAMN="ABCD";
var TURN_MS=+Q.get("turn")||40000, BOT_MS=+Q.get("bot")||6500, NODB=Q.has("nodb");
var acct=null,room=null,G=null,padFor=null,watch=null,overFor=null,sheetOpen=false,msgT=0,toastT=0,SND=window.G3SND;
/* 지금 보고 있는 레인: vc = 점수판 번호, vn = 화면에 이미 보여 준 공의 수 */
var vc=-1,vn=0,vg=null,readyKey="",ack=null,local="",skipN=0;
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
var botAt={},absent={},lastSkip={},GRACE=9000;   /* GRACE: 시간이 다 되기 직전에 던진 공이 다 구를 때까지 기다려 줌 */
function stamp(G,now){
  var g=G.g; G.dl=G.dl||{}; G.tk=G.tk||{};
  g.cards.forEach(function(c,ci){var t=c.done?-1:c.rolls.length;if(G.tk[ci]!==t){G.tk[ci]=t;G.dl[ci]=now+TURN_MS;}});
  if(g.over) G.phase="over";
}
function doRoll(G,ci,in_,up){
  if(!D.roll(G.g,ci,up)) return false;
  var c=G.g.cards[ci];c.inp={i:c.rolls.length-1,in:in_};       /* 구경하는 기기가 같은 공을 다시 굴려 보여 주게 */
  return true;
}
function teamsOk(G){var s={};G.players.forEach(function(p){s[p.team|0]=1;});return Object.keys(s).length>1;}
function smallTeam(G){var n=[0,0];G.players.forEach(function(p){if((p.team|0)<2)n[p.team|0]++;});return n[0]<=n[1]?0:1;}
function reduce(G,from,a){
  var host=from===G.host,i;
  switch(a.t){
    case "hello":
      for(i=0;i<G.players.length;i++) if(G.players[i].id===from){ if(G.phase==="lobby"){G.players[i].name=clean(a.name);G.players[i].u=uidOk(a.u);} return true; }
      if(G.phase!=="lobby"||G.players.length>=8) return false;
      G.players.push({id:from,name:clean(a.name),bot:0,u:uidOk(a.u),team:smallTeam(G)}); return true;
    case "leave":
      if(G.phase!=="lobby") return false;
      G.players=G.players.filter(function(p){return p.id!==from;}); return true;
    case "opts":
      if(!host||G.phase!=="lobby") return false;
      if(MODEN[a.mode]) G.opts.mode=a.mode;
      if(OILN[a.oil]) G.opts.oil=a.oil;
      if(typeof a.pub==="boolean") G.pub=a.pub;
      return true;
    case "team":
      if(G.phase!=="lobby") return false;
      for(i=0;i<G.players.length;i++){var q=G.players[i];if(q.id===a.id&&(q.id===from||(host&&q.bot))){q.team=((q.team|0)+1)%4;return true;}}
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
      if(!host||G.phase!=="lobby"||!G.players.length) return false;
      if(G.opts.mode==="team"&&!teamsOk(G)) return false;
      G.g=D.newGame(G.players,{team:G.opts.mode==="team"}); G.gid=String(Math.floor(Date.now()/100));
      G.phase="play"; G.dl={}; G.tk={}; botAt={}; stamp(G,Date.now()); return true;
    case "roll":
      if(G.phase!=="play"||!a.in||typeof a.up!=="number") return false;
      for(i=0;i<G.g.P.length;i++) if(G.g.P[i].id===from) break;
      var ci=D.cardOf(G.g,i); if(ci<0) return false;
      var c=G.g.cards[ci]; if(D.who(c)!==i||a.i!==c.rolls.length) return false;   /* 같은 공이 두 번 오면 무시 */
      var ain=PH.clampIn(a.in);ain.oil=oilOf(G);
      if(!doRoll(G,ci,ain,a.up)) return false;
      stamp(G,Date.now()); return true;
    case "ld":                                   /* 로딩 중인 사람: 차례 시간을 로딩 뒤부터(한 판에 한 번, 최대 25초) */
      if(G.phase!=="play") return false;
      for(i=0;i<G.g.P.length;i++) if(G.g.P[i].id===from) break;
      var lc=D.cardOf(G.g,i); if(lc<0||G.g.cards[lc].done||D.who(G.g.cards[lc])!==i) return false;
      G.ld=G.ld||{};var lk=G.gid+":"+from,ln=Date.now();
      if(a.on){if(G.ld[lk]) return false;G.ld[lk]=1;G.dl[lc]=ln+25000+TURN_MS;return true;}
      if(G.ld[lk]!==1) return false;G.ld[lk]=2;G.dl[lc]=Math.min(G.dl[lc],ln+TURN_MS);return true;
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
  for(var ci=0;ci<g.cards.length;ci++){
    var c=g.cards[ci]; if(c.done) continue; p=g.P[D.who(c)];
    if(p.bot){
      if(!BV.ready()) continue;
      var b=botAt[ci],key=G.gid+":"+c.rolls.length;
      if(!b||b.key!==key){var up=D.state(c).up,in_=PH.botInput(up,p.bot,Math.random);in_.oil=oilOf(G);
        var nb=botAt[ci]={key:key,up:up,in:in_,res:null,at:now+(c.rolls.length?BOT_MS:BOT_MS*.4)+Math.random()*BOT_MS*.3};
        /* 봇의 공은 화면과 따로(워커에서) 계산합니다 */
        (function(nb){PH.ask(nb.in,nb.up,false).then(function(r){nb.res=r.up;});})(nb);continue;}
      if(now>=b.at&&b.res!=null){if(doRoll(G,ci,b.in,b.res&b.up))ch=true;}
    }else{
      var here=ctx.solo||ctx.present[p.id];
      if(here) delete absent[p.id]; else if(!absent[p.id]) absent[p.id]=now;
      if(!here&&now-absent[p.id]>6000&&now-(lastSkip[ci]||0)>3000){lastSkip[ci]=now;D.skip(g,ci);ch=true;}
      else if(now>G.dl[ci]+GRACE){D.skip(g,ci);ch=true;}
    }
  }
  if(ch) stamp(G,now);
  return ch;
}
function uidOk(u){return typeof u==="string"&&/^[0-9a-f-]{36}$/.test(u)?u:null;}
/* 공 무게: 사람마다 두 개를 골라 두고(대기실), 던질 때마다 둘 중 하나를 씁니다. 이 기기에 기억 */
var WT=PH.WT,WNOTE={1:"아주 가벼움",2:"가벼움",3:"보통",4:"무거움",5:"아주 무거움"};
var MYW=(function(){var a=String(store("g3b-w")||"").split(",").map(Number).filter(function(w,i,l){return WT[w]&&l.indexOf(w)===i;});return a.length===2?a.sort().reverse():[4,2];})(),curW=MYW[0];
function pickW(w){
  if(!WT[w]||MYW.indexOf(w)>=0) return;
  /* 새로 고르면 먼저 골랐던 것이 빠집니다 */
  pickOrd=pickOrd.filter(function(x){return MYW.indexOf(x)>=0;});pickOrd.push(w);
  MYW=pickOrd=pickOrd.slice(-2);store("g3b-w",MYW.join(","));
  MYW=MYW.slice().sort().reverse();curW=MYW[0];paintW();
}
var pickOrd=MYW.slice();
function paintW(){
  $("rW").innerHTML=[1,2,3,4,5].map(function(w){var on=MYW.indexOf(w)>=0;return '<button data-w="'+w+'" aria-pressed="'+on+'"'+(on?' class="on"':'')+'><b>'+WT[w].lb+'</b><small>'+WNOTE[w]+'</small></button>';}).join("");
  $("pW").innerHTML=MYW.map(function(w){return '<button data-w="'+w+'" aria-pressed="'+(w===curW)+'"'+(w===curW?' class="on"':'')+'><b>'+WT[w].lb+'</b><small>'+(w===MYW[0]?"센 공":"휘는 공")+'</small></button>';}).join("");
}
function newRoomState(){return {v:1,host:me,code:"",pub:true,phase:"lobby",opts:{mode:"solo",oil:"mid"},players:[{id:me,name:myName(),bot:0,u:acct?acct.uid:null,team:0}],g:null,bn:0};}

/* ───── 들어가기·나가기 ───── */
function makeRoom(){
  store("g3-name",myName());
  return new N.Room({game:"bowling",cid:me,name:myName(),uid:function(){return acct?acct.uid:null;},reduce:reduce,tick:tick,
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
  if(room){room.leave();room=null;}
  window.G3CHAT.setRoom(null);
  G=null;vc=-1;vg=null;ack=null;readyKey="";overFor=null;sheetOpen=false;$("modal").hidden=true;
  if(location.hash) history.replaceState(null,"",location.pathname+location.search);
  BV.reset();
  paint();startWatch();
}
function startWatch(){
  if(NODB||watch) return;
  watch=N.watchRooms("bowling",me,function(list){
    var el=$("rooms");
    if(!list.length){el.innerHTML='<p class="dim">지금 열려 있는 방이 없습니다.</p>';return;}
    el.innerHTML=list.slice(0,12).map(function(r){var x='<button class="btn sm" data-code="'+esc(r.code)+'"><span>'+esc(r.name)+'의 방 · '+esc(MODEN[r.mode]||"")+'</span><span>'+(+r.n||0)+'/8 '+(r.st?"관전":"들어가기")+'</span></button>';return r.st?x:'<div class="rrow">'+x+'<button class="btn sm ghost rw" data-code="'+esc(r.code)+'" data-w="1">관전</button></div>';}).join("");
  });
}

/* ───── 그리기 ───── */
function show(id){["home","room","play","look"].forEach(function(k){$(k).hidden=k!==id;});document.body.classList.toggle("playing",id==="play");document.body.classList.toggle("looking",id==="look");BV.inset=id==="play"||id==="look";BV.slowmo=id==="play";BV.lobby=id==="home"||id==="room";ldFull();}
/* 로딩 표시: 새 볼링장을 받는 동안 포포가 %와 남은 시간을 알려 줌. 그동안 3D 화면은 가려 둠(옛 볼링장이 먼저 보이지 않게).
   3D 도구 0~15%, 볼링장 15~100%. 못 받거나 25초가 넘으면 가림을 풀고 옛 볼링장으로 계속함.
   판 도중이면 방장에게 알려서, 내 차례 시간이 로딩이 끝난 뒤부터 흐르게 함 */
var LD={t0:Date.now(),p:.04,on:1,tm:0,sent:"",iv:0},LOAD_MS=25000;
function ldSet(p){if(!LD.on)return;LD.p=Math.max(LD.p,Math.min(1,p));var el=(Date.now()-LD.t0)/1000,left=LD.p>.08&&el>.6?Math.ceil(el/LD.p*(1-LD.p)):0;
  $("ldB").style.width=Math.round(LD.p*100)+"%";$("ldT").textContent="포포가 레인을 닦는 중… "+Math.round(LD.p*100)+"%"+(left?" · 약 "+left+"초 남음":"");}
function ldHide(){if(!LD.on)return;LD.on=0;clearTimeout(LD.tm);clearInterval(LD.iv);$("load").hidden=true;$("load").classList.remove("full");document.body.classList.remove("gwait");
  if(LD.sent&&room&&G&&G.phase==="play"&&G.gid===LD.sent)room.act({t:"ld",on:0});}
function ldFull(){if(LD.on)$("load").classList.toggle("full",!$("play").hidden||!$("look").hidden);}
function ldTell(){if(!LD.on||!room||!G||G.phase!=="play"||!G.g||LD.sent===G.gid)return;var mi=myPi(),ci=mi<0?-1:D.cardOf(G.g,mi);if(ci<0||G.g.cards[ci].done||D.who(G.g.cards[ci])!==mi)return;LD.sent=G.gid;room.act({t:"ld",on:1});}
function ldBoot(){var A=BV.load;if(!A||!A.busy){ldHide();return;}ldSet(.15+.85*A.p);A.onProg=function(p){ldSet(.15+.83*p);};A.onDone=function(ok){setTimeout(ldHide,ok?250:0);};}
LD.tm=setTimeout(ldHide,LOAD_MS);LD.iv=setInterval(ldTell,400);
function myPi(){if(!G||!G.g)return -1;for(var i=0;i<G.g.P.length;i++)if(G.g.P[i].id===me)return i;return -1;}
function paint(){
  if(DR){drillPaint();return;}
  if(!G){if($("look").hidden)show("home");BV.setAim(false);return;}
  if(room&&room.isHost()&&!G.solo) room.advertise(G.pub&&G.phase!=="over"?{code:G.code,name:(G.players[0]||{}).name||"",n:G.players.length,mode:G.opts.mode,st:G.phase==="lobby"?0:1}:null);
  if(G.phase==="lobby"){show("room");paintRoom();$("modal").hidden=true;overFor=null;sheetOpen=false;if(vg){vg=null;BV.reset();}BV.setAim(false);vc=-1;ack=null;return;}
  show("play");paintPlay();
}
function paintRoom(){
  var host=G.host===me,team=G.opts.mode==="team";
  $("rCode").textContent=G.solo?"봇전":G.code;
  $("bCopy").hidden=!!G.solo;
  $("rPlayers").innerHTML=G.players.map(function(p,i){
    var r='<div class="p"><span class="dot" style="background:'+COLORS[(team?p.team|0:i)%8]+'"></span><span class="nm">'+(window.G3DECO?window.G3DECO.nameHTML(p.name,p.u):esc(p.name))+'</span>';
    if(team) r+=(p.id===me||(host&&p.bot))?'<button class="tm" data-team="'+esc(p.id)+'">'+TEAMN[p.team|0]+'팀 ▸</button>':'<small>'+TEAMN[p.team|0]+'팀</small>';
    if(p.bot){
      if(host) r+='<select data-bot="'+esc(p.id)+'">'+[1,2,3].map(function(l){return '<option value="'+l+'"'+(p.bot===l?" selected":"")+'>'+LVN[l]+'</option>';}).join("")+'</select><button class="x" data-del="'+esc(p.id)+'" aria-label="봇 빼기">×</button>';
      else r+='<small>봇 · '+LVN[p.bot]+'</small>';
    }else r+='<small>'+(p.id===G.host?"방장":"")+(p.id===me?" (나)":"")+'</small>';
    return r+'</div>';
  }).join("");
  $("rHost").hidden=!host;
  $("bBot").disabled=G.players.length>=8;
  Array.prototype.forEach.call($("oMode").children,function(b){b.classList.toggle("on",b.dataset.v===G.opts.mode);});
  var oil=OILN[G.opts.oil]?G.opts.oil:"mid";
  Array.prototype.forEach.call($("oOil").children,function(b){b.classList.toggle("on",b.dataset.v===oil);});
  $("oOilD").textContent=OILD[oil];
  $("rDrill").hidden=!G.solo;if(G.solo)$("rDaily").textContent=dailyNote();
  $("oPubL").hidden=!!G.solo||!host;$("oPub").checked=!!G.pub;
  $("oDesc").textContent=team?"팀전: 팀마다 레인 하나를 씁니다. 팀원이 프레임마다 번갈아 치고 점수는 함께 쌓입니다. 팀 단추를 눌러 팀을 바꾸세요.":"개인전: 10프레임 동안 각자 자기 레인에서 칩니다. 점수가 가장 높은 사람이 이깁니다.";
  var bad=team&&!teamsOk(G);
  $("rInfo").textContent=bad?"팀이 두 개 이상이어야 시작할 수 있습니다.":host?"":"방장이 시작하기를 기다리는 중입니다.";
  $("bStart").hidden=!host;$("bStart").disabled=bad;
}
/* 점수판의 앞 n 공까지만 (아직 굴러가는 공의 점수를 먼저 보여 주지 않으려고) */
function trunc(c,n){var t={name:c.name,team:c.team,members:c.members,rolls:c.rolls.slice(0,n),masks:c.masks.slice(0,n),by:c.by.slice(0,n),done:false};t.done=D.state(t).done;return t;}
function ccolor(ci){var c=G.g.cards[ci];return COLORS[(G.g.team?c.team:ci)%8];}
function setView(ci){if(ci===vc&&vg===G.gid)return;BV.stop();PINSND.stop();vc=ci;vg=G.gid;vn=G.g.cards[ci].rolls.length;readyKey="";local="";}
/* 보고 있는 레인을 서버 판에 맞춰 한 걸음 진행합니다 */
function advance(){
  if(!BV.ready()||BV.busy()) return;
  var c=G.g.cards[vc],key=function(){return vc+":"+vn+":"+G.gid;};
  if(vn>c.rolls.length) vn=c.rolls.length;
  while(vn<c.rolls.length){
    if(local===key()){local="";vn++;after();continue;}           /* 내 기기에서 이미 굴려 보여 준 공 */
    if(c.inp&&c.inp.i===vn){startBall(vc,vn,D.state(trunc(c,vn)).up,c.masks[vn],c.inp.in,c.by[vn]);return;}
    vn++;
  }
  if(G.g.last.skip&&G.g.last.ci===vc&&skipN!==G.g.last.n){skipN=G.g.last.n;toast("시간 초과","bad");SND.sfx("bust");}
  if(readyKey!==key()&&local!==key()){
    var w=D.who(c);readyKey=key();
    if(w>=0){BV.setLook(lookOf(w),ccolor(vc));var nx=D.state(c);BV.ready2(nx.up,(nx.f+1)+"프레임 "+(nx.ball+1)+"번째 투구");}
  }
}
function startBall(ci,idx,before,aft,in_,pi,own){
  var gid=G.gid;BV.setLook(lookOf(pi),ccolor(ci));
  BV.play(in_,before,aft,function(res){if(!G||G.gid!==gid||vc!==ci||!G.g)return;local=ci+":"+idx+":"+gid;if(own)own(res);if(G&&G.g)paint();});
}
/* 공 하나를 다 보여 준 뒤의 알림 */
function after(){
  var r=D.replay(trunc(G.g.cards[vc],vn)),L=r[r.length-1];if(!L)return;
  var run=0;for(var i=r.length-1;i>=0&&r[i].strike;i--)run++;
  if(L.strike||L.spare)BV.mood("yay");else if(L.k===0)BV.mood("aww");
  if(L.strike){toast(run===2?"더블!":run===3?"터키!":run>3?run+"연속 스트라이크!":"스트라이크!","good");SND.sfx("strike");}
  else if(L.spare){toast("스페어!","good");SND.sfx("spare");}
  else if(L.k===0) toast("0핀","bad");
  else toast(L.k+"핀"+(L.ball===0&&D.isSplit(G.g.cards[vc].masks[vn-1])?" · 스플릿":""),"");
}
function paintPlay(){
  fetchLooks();
  var g=G.g,mine=myPi(),mc=mine>=0?D.cardOf(g,mine):-1;
  if(vc<0||vg!==G.gid||vc>=g.cards.length){setView(mc>=0?mc:0);ack=null;}
  if(padFor!==G.gid){padFor=G.gid;setTimeout(fitPad,0);fetchLooks();}
  if(ack&&(ack.gid!==G.gid||g.cards[ack.ci].rolls.length>ack.i)) ack=null;
  advance();
  var c=g.cards[vc],t=trunc(c,Math.min(vn,c.rolls.length)),st=D.state(t),w=D.who(c),caught=vn>=c.rolls.length&&!BV.busy();
  $("hMode").textContent=(g.team?"팀전":"개인전")+(oilOf(G)!==2?" · "+OILN[G.opts.oil]:"");$("hFrames").className="frames";
  $("hChips").innerHTML=g.cards.map(function(k,ci){
    var q=ci===vc?t:k,s=D.state(q);
    return '<button class="chip'+(ci===mc?" me":"")+(ci===vc?" view":"")+(q.done?" done":"")+'" data-ci="'+ci+'" style="--c:'+ccolor(ci)+'"><span class="n">'+(g.team?esc(k.name):dnm(k.name,g.P[k.members[0]].id))+'</span><span class="s">'+D.score(q)+'<small>'+(q.done?"끝":G.ld&&G.dl&&G.ld[G.gid+":"+g.P[D.who(q)].id]===1&&G.dl[ci]-Date.now()>TURN_MS?"불러오는 중":(s.f+1)+"/10")+'</small></span></button>';
  }).join("");
  $("hFrames").innerHTML=D.frames(t).map(function(f,i){return '<div'+(!t.done&&i===st.f?' class="now"':'')+'><u>'+(f.r.join("")||"&nbsp;")+'</u><b>'+(f.cum==null?"&nbsp;":f.cum)+'</b></div>';}).join("");
  pinMon(t.done?0:st.up);
  lanesPaint(g);
  var can=G.phase==="play"&&vc===mc&&w===mine&&caught&&!ack&&!c.done;
  BV.setAim(can,onThrow);$("pW").hidden=!(vc===mc&&G.phase==="play"&&!c.done);$("pW").classList.toggle("off",!can);
  var ft=$("fTurn"),h;
  if(vc!==mc) h='<span>'+(g.team?esc(c.name):dnm(c.name,g.P[c.members[0]].id))+'의 레인을 구경하는 중</span>'+(mc>=0?'<button class="btn sm" id="bMine">내 레인으로</button>':'');
  else if(c.done&&caught) h=G.phase==="over"?"판이 끝났습니다":"다 쳤습니다. 위 칸을 누르면 다른 레인을 구경합니다";
  else if(can) h="옆으로 끌어 자리 잡고, 위로 튕겨 굴리세요";
  else if(w>=0&&w!==mine&&caught) h=dnm(g.P[w].name,g.P[w].id)+"의 차례";
  else h="&nbsp;";
  if(ft._h!==h){ft._h=h;ft.innerHTML=h;}
  srvSync();
  if(G.phase==="over"&&overFor!==G.gid&&caught){overFor=G.gid;openSheet(true);SND.sfx("over");srvPractice();}
  else if(sheetOpen) openSheet(G.phase==="over");
}
/* 옆 레인: 내가 보는 레인을 가운데에 두고 다른 점수판을 오른쪽·왼쪽 번갈아 놓습니다(최대 6개) */
var lnSeen={};
function lanesPaint(g){
  var list={},offs=[1,-1,2,-2,3,-3],k=0;
  g.cards.forEach(function(c,ci){
    if(ci===vc||k>=6) return;
    var off=offs[k++],n=c.rolls.length,key=G.gid+":"+ci+":"+n,last=lnSeen[ci],fresh=last!=null&&last.g===G.gid&&last.n===n-1;
    lnSeen[ci]={g:G.gid,n:n};
    var w=D.who(c),pi=w>=0?w:c.by[n-1];
    list[off]={key:key,up:c.done?0:D.state(c).up,before:n?D.state(trunc(c,n-1)).up:1023,inp:c.inp&&c.inp.i===n-1?c.inp.in:null,fresh:fresh,color:ccolor(ci)};
  });
  BV.lanes(list);
}
/* 남은 핀 모니터: 볼링장처럼 위에서 내려다본 핀 자리. 켜진 점이 서 있는 핀 */
var monUp=-1;
function pinMon(up){
  if(up===monUp) return;monUp=up;
  $("pinMon").innerHTML='<b>남은 핀 '+D.bits(up)+'</b>'+[[6,7,8,9],[3,4,5],[1,2],[0]].map(function(r){return '<div>'+r.map(function(i){return '<i'+(up>>i&1?' class="on"':'')+'></i>';}).join("")+'</div>';}).join("");
}
function toast(t,cls){var el=$("toast");el.textContent=t;el.className="on "+(cls||"");clearTimeout(toastT);toastT=setTimeout(function(){el.className="";},1400);}
function onThrow(in_){
  if(!G||G.phase!=="play"||ack||BV.busy()) return;
  var g=G.g,mine=myPi(),ci=D.cardOf(g,mine),c=g.cards[ci]; if(ci!==vc||D.who(c)!==mine) return;
  if(Date.now()>G.dl[ci]+1500) return;
  in_.w=curW;in_.oil=oilOf(G);in_=PH.clampIn(in_);
  var up=D.state(c).up,i=c.rolls.length,gid=G.gid,rm=room;
  ack={ci:ci,i:i,gid:G.gid,at:Date.now()};
  if(Math.abs(in_.spin)>.18) toast((in_.spin>0?"오른쪽":"왼쪽")+(Math.abs(in_.spin)>.6?" 큰 커브":" 커브"),"");
  BV.setAim(false);startBall(ci,i,up,null,in_,mine,function(aft){if(room===rm&&G&&G.gid===gid){ack&&(ack.at=Date.now());rm.act({t:"roll",i:i,in:in_,up:aft});}});
}
function sheetHTML(){
  var g=G.g,mine=myPi(),rk=D.ranking(g),h='<div class="sheetwrap"><table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>점수</th>',i;
  for(i=1;i<=10;i++) h+='<th>'+i+'</th>';
  h+='<th>스트라이크</th><th>스페어</th></tr></thead><tbody>';
  rk.forEach(function(r){
    var c=g.cards[r.ci],who=g.team?'<br><small class="dim">'+c.members.map(function(m){return dnm(g.P[m].name,g.P[m].id);}).join(", ")+'</small>':'';
    h+='<tr'+(c.members.indexOf(mine)>=0?' class="me"':'')+'><td class="num">'+r.rank+'</td><td class="nm"><span style="color:'+ccolor(r.ci)+'">●</span> '+(g.team?esc(c.name):dnm(c.name,g.P[c.members[0]].id,1))+who+'</td><td class="big">'+r.score+'</td>';
    D.frames(c).forEach(function(f){h+='<td class="num">'+(f.r.join(" ")||"")+'</td>';});
    h+='<td class="num">'+r.strikes+'</td><td class="num">'+r.spares+'</td></tr>';
  });
  return h+'</tbody></table></div>';
}
function openSheet(final){
  sheetOpen=true;
  var rk=D.ranking(G.g),w=rk.filter(function(r){return r.rank===1;}).map(function(r){return G.g.cards[r.ci].name;});
  $("mTitle").textContent=final?"결과 · 1등 "+w.join(", "):"점수표";
  $("mBody").innerHTML=sheetHTML();
  var b="";
  if(final){
    b+=G.host===me?'<button class="btn pri" id="mAgain">한 판 더</button>':'<p class="dim" style="flex:1 1 100%">방장이 다시 시작하기를 기다리는 중입니다.</p>';
    b+='<button class="btn ghost" id="mLeave">나가기</button><button class="btn ghost" id="mClose">레인 보기</button>';
  }else b='<button class="btn" id="mClose">닫기</button>';
  $("mBtns").innerHTML=b;$("modal").hidden=false;
}

/* ───── 연습 · 도전 ─────
   남은 핀 연습: 자주 남는 핀 배치 10개를 공 하나씩으로 처리해 봅니다(배치는 매번 섞임).
   오늘의 문제: 날짜(한국 시간)로 정해지는 배치 5개. 모두에게 같습니다. 가장 잘한 결과를 이 기기에 적어 둡니다.
   방·서버를 쓰지 않고 이 기기에서만 돕니다. 전적·업적에는 들어가지 않습니다. */
var DR=null;
var LEAVES=[[6],[9],[4],[2,9],[1,6],[5,9],[3,6],[0,1,3],[2,5,9],[1,3,4],[0,2,5],[4,7],[1,7],[2,8],[3,6,7],[5,8,9],[0,4],[1,2,4]],
    SPLITS=[[2,9],[1,6],[4,6],[4,9],[3,4],[6,8],[7,9],[3,5]];
function lmask(a){var m=0;a.forEach(function(i){m|=1<<i;});return m;}
function lname(m){var a=[];for(var i=0;i<10;i++)if(m>>i&1)a.push(i+1);return a.join("-")+"번 핀";}
function seeded(s){return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
function today(){var d=new Date(Date.now()+9*3600000);return d.getUTCFullYear()*10000+(d.getUTCMonth()+1)*100+d.getUTCDate();}
function pickN(pool,n,r){var p=pool.slice(),o=[];while(o.length<n&&p.length)o.push(p.splice(Math.floor(r()*p.length),1)[0]);return o;}
function dailyList(day){var r=seeded(day*7919+13);for(var i=0;i<5;i++)r();return pickN(LEAVES,4,r).concat(pickN(SPLITS,1,r)).map(lmask);}
function dailyBest(){try{var o=JSON.parse(store("g3b-daily")||"null");return o&&o.d===today()?o:null;}catch(e){return null;}}
function dailyNote(){var b=dailyBest();return "오늘의 문제는 날마다 바뀌고 모두에게 같습니다. "+(b?"오늘 최고 "+b.best+"/5 ("+b.n+"번 도전)":"오늘은 아직 도전하지 않았습니다.");}
function drillStart(kind){
  if(locked()||!BV.ready()) return;
  if(room){room.leave();room=null;}
  window.G3CHAT.setRoom(null);stopWatch();G=null;vc=-1;vg=null;ack=null;readyKey="";$("modal").hidden=true;
  var day=today();
  DR={kind:kind,day:day,list:kind==="daily"?dailyList(day):pickN(LEAVES.concat(SPLITS.slice(0,3)),10,Math.random).map(lmask),i:0,res:[],shown:-1,busy:false};
  BV.stop();BV.reset();BV.lanes(null);BV.setLook(SHOP.eq,COLORS[0]);show("play");setTimeout(fitPad,0);paint();
}
function drillEnd(){DR=null;$("modal").hidden=true;$("hFrames").className="frames";BV.stop();BV.reset();BV.setAim(false);paint();startWatch();}
function drillPaint(){
  var d=DR,n=d.list.length,done=d.i>=n,made=d.res.filter(Boolean).length,m=done?0:d.list[d.i];
  $("hMode").textContent=d.kind==="daily"?"도전":"연습";
  $("hChips").innerHTML='<button class="chip me view" style="--c:'+COLORS[0]+'"><span class="n">'+(d.kind==="daily"?"오늘의 문제":"남은 핀 연습")+'</span><span class="s">'+made+'<small>'+Math.min(d.i+1,n)+"/"+n+'</small></span></button>';
  $("hFrames").className="frames drill";
  $("hFrames").innerHTML=d.list.map(function(_,i){var r=d.res[i];return '<div class="'+(i===d.i?"now":r===true?"ok":r===false?"no":"")+'"><u>'+(r===true?"○":r===false?"✕":"&nbsp;")+'</u><b>'+(i+1)+'</b></div>';}).join("");
  pinMon(m);$("pW").hidden=done;$("pW").classList.toggle("off",d.busy);
  var ft=$("fTurn"),h=done?"끝났습니다":d.busy?"&nbsp;":lname(m)+"을 공 하나로 처리하세요";ft._h=null;
  if(ft._h!==h){ft._h=h;ft.innerHTML=h;}
  $("fTimer").style.visibility="hidden";
  if(done) return;
  if(d.shown!==d.i&&!BV.busy()){d.shown=d.i;BV.ready2(m,(d.kind==="daily"?"오늘의 문제 ":"연습 ")+(d.i+1)+"/"+n);}
  BV.setAim(!d.busy,drillThrow);
}
function drillThrow(in_){
  var d=DR;if(!d||d.busy||BV.busy()||d.i>=d.list.length) return;
  in_.w=curW;in_.oil=2;in_=PH.clampIn(in_);
  var m=d.list[d.i];d.busy=true;BV.setAim(false);
  BV.play(in_,m,null,function(res){
    if(DR!==d) return;
    var ok=res===0;d.res[d.i]=ok;d.i++;d.busy=false;
    if(ok){toast("처리 성공!","good");SND.sfx("spare");BV.mood("yay");}else toast(D.bits(res)+"핀 남음","bad");
    if(d.i>=d.list.length) setTimeout(function(){if(DR===d)drillOver();},1100);
    paint();
  });
  paint();
}
function drillOver(){
  var d=DR,n=d.list.length,made=d.res.filter(Boolean).length,note="";
  if(d.kind==="daily"){
    var b=dailyBest()||{d:d.day,best:0,n:0};b.n++;var up=made>b.best;b.best=Math.max(b.best,made);store("g3b-daily",JSON.stringify(b));
    note='<p class="dim">오늘 최고 '+b.best+'/'+n+(up&&b.n>1?" · 기록 갱신":"")+' · '+b.n+'번 도전. 내일 새 문제가 나옵니다.</p>';
  }
  $("mTitle").textContent=(d.kind==="daily"?"오늘의 문제 · ":"남은 핀 연습 · ")+made+"/"+n+" 성공";
  $("mBody").innerHTML='<p>'+d.list.map(function(m,i){return (d.res[i]?"○ ":"✕ ")+lname(m);}).join("<br>")+'</p>'+note;
  $("mBtns").innerHTML='<button class="btn pri" id="mDrAgain">다시 하기</button><button class="btn ghost" id="mDrEnd">나가기</button>';
  $("modal").hidden=false;SND.sfx("over");
}

/* ───── 서버 심판·전적 ─────
   사람이 둘 이상인 개인전: 각자 공마다 "남은 핀"을 서버에 알리고(g3b_roll), 서버가 점수와 순위를 따로 매겨 기록합니다.
   서버 기능이 아직 없거나 안 되면 기록만 안 남고 판은 그대로 계속됩니다. 팀전은 기록하지 않습니다. */
var SRV=!NODB&&(((N.NS==="live"||(N.PV&&N.NS==="pv"))&&!/^zz/i.test(me))||Q.has("srv")),sv=null,pracFor=null;
function rpc(n,a){return N.sb().then(function(c){return c.rpc(n,a);}).then(function(r){if(r.error)throw r.error;return r.data;});}
function scid(){return String(me).toLowerCase().replace(/[^a-z0-9]/g,"").slice(0,40);}
function humans(g){var n=0;for(var i=0;i<g.P.length;i++)if(!g.P[i].bot)n++;return n;}
function srvSync(){
  if(!SRV||!G||!G.g||G.solo||G.g.team) return;
  var g=G.g,mine=myPi(); if(mine<0||humans(g)<2||scid().length<8) return;
  var key=G.code+":"+G.gid,s=sv;
  if(!s||s.key!==key){
    s=sv={key:key,secret:null,sent:0,busy:true,dead:false,last:0,fail:0};
    rpc("g3b_open",{p_key:key,p_cid:scid()}).then(function(d){
      if(d&&d.secret){s.secret=d.secret;s.sent=d.used||0;}else s.dead=true;
      s.busy=false;if(G&&G.g)srvSync();
    },function(){s.dead=true;s.busy=false;});
    return;
  }
  if(s.dead||s.busy||!s.secret) return;
  var c=g.cards[D.cardOf(g,mine)];
  if(s.sent<c.masks.length){
    var i=s.sent,up=c.masks[i];s.busy=true;
    setTimeout(function(){
      rpc("g3b_roll",{p_key:s.key,p_cid:scid(),p_secret:s.secret,p_i:i,p_up:up}).then(function(r){
        if(r&&r.err==="fast"){}else if(r&&r.err&&r.err!=="done") s.dead=true; else s.sent++;
        s.last=Date.now();s.busy=false;srvSync();
      },function(){if(++s.fail>5)s.dead=true;s.busy=false;setTimeout(srvSync,1500);});
    },Math.max(0,700-(Date.now()-s.last)));
    return;
  }
  if(G.phase==="over"&&!s.closing){s.closing=true;srvClose(s,0);}
}
function srvClose(s,n){
  rpc("g3b_close",{p_key:s.key,p_cid:scid(),p_secret:s.secret}).then(function(r){
    if(r&&r.wait&&n<30) setTimeout(function(){srvClose(s,n+1);},5000); else srvAfter(r&&r.saved>0);
  },function(){if(n<6)setTimeout(function(){srvClose(s,n+1);},5000);});
}
/* 한 점수판의 기록: 스트라이크, 스페어, 가장 긴 연속 스트라이크, 스플릿 처리, 열린 프레임 없음 */
function stats(c){
  var r=D.replay(c),o={st:0,sp:0,run:0,split:0,clean:0},run=0,hit={};
  r.forEach(function(x,i){
    if(x.strike){o.st++;run++;o.run=Math.max(o.run,run);}else run=0;
    if(x.spare){o.sp++;if(i>0&&D.isSplit(c.masks[i-1]))o.split++;}
    if((x.strike||x.spare)&&!hit[x.f]){hit[x.f]=1;}
  });
  o.clean=Object.keys(hit).length===10?1:0;
  return o;
}
/* 봇하고만 한 개인전: 로그인한 사람은 결과를 올립니다(적은 포인트, 하루 상한) */
function srvPractice(){
  if(!SRV||!acct||!G||!G.g||G.g.team||pracFor===G.gid) return;
  var g=G.g,mine=myPi(); if(mine<0||humans(g)!==1||g.P.length<2) return;
  pracFor=G.gid;
  var lv=3,i,ci=D.cardOf(g,mine),r=D.ranking(g).filter(function(x){return x.ci===ci;})[0];
  for(i=0;i<g.P.length;i++) if(g.P[i].bot) lv=Math.min(lv,g.P[i].bot);
  rpc("g3_practice_add",{p_game:"bowling",p_mode:"ten",p_key:(G.code||"solo")+"-"+G.gid,p_level:lv===1?"easy":lv===3?"hard":"normal",
    p_bots:g.P.length-1,p_rank:r.rank,p_score:r.score,p_stat:stats(g.cards[ci])}).then(function(){srvAfter(true);},function(){});
}
/* 기록이 남은 뒤: 새로 딴 업적·레벨 보상을 알립니다 */
function srvAfter(saved){
  if(!acct||!saved) return;
  rpc("g3b_claim",{}).then(function(a){
    if(a&&a.length) say("업적 달성: "+a.map(function(x){return x.name+" (+"+x.points+"P)";}).join(", "));
    return rpc("claim_level_rewards",{});
  }).then(function(l){if(l&&l.length) setTimeout(function(){say("레벨 보상: "+l.map(function(x){return x.name;}).join(", "));},2800);},function(){});
}

/* ───── 순위 · 전적 · 업적 화면 ───── */
var recTab="rank",recPer="week";
var PERN={day:"오늘",week:"이번 주",month:"이번 달",all:"전체"};
function recOpen(){
  sheetOpen=false;$("mTitle").textContent="볼링 기록";
  $("mBody").innerHTML='<div class="seg" id="recTabs">'+[["rank","순위"],["best","최고 기록"],["hist","내 전적"],["ach","업적"]].map(function(t){return '<button data-tab="'+t[0]+'"'+(recTab===t[0]?' class="on"':'')+'>'+t[1]+'</button>';}).join("")+'</div>'+
    '<div class="seg" id="recPer" style="margin-top:6px"'+(recTab==="rank"||recTab==="best"?"":" hidden")+'>'+Object.keys(PERN).map(function(k){return '<button data-per="'+k+'"'+(recPer===k?' class="on"':'')+'>'+PERN[k]+'</button>';}).join("")+'</div><div id="recBox" class="sheetwrap" style="margin-top:8px;min-height:120px"><p class="dim">불러오는 중…</p></div>';
  $("mBtns").innerHTML='<button class="btn" id="mClose">닫기</button>';$("modal").hidden=false;
  var tab=recTab,per=recPer,box=$("recBox");
  function put(h){if(recTab===tab&&recPer===per&&$("recBox")===box)box.innerHTML=h;}
  function none(t){put('<p class="dim">'+t+'</p>');}
  function fail(){none("기록을 불러오지 못했습니다. (서버 준비 중이거나 인터넷 문제)");}
  if(NODB){none("서버를 쓰지 않는 시험 주소입니다.");return;}
  if((tab==="hist")&&!acct){none("로그인하면 내 전적이 남습니다. 로그인은 요트 다이스 화면에서 할 수 있어요.");return;}
  if(tab==="rank") rpc("g3_rank_board",{p_game:"bowling",p_period:per,p_friends:false}).then(dprep).then(function(a){
    if(!a||!a.length) return none("아직 기록이 없습니다. 사람끼리 한 판(로그인한 사람 2명 이상)이 순위에 들어갑니다.");
    put('<table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>1등</th><th>판 수</th><th>평균 등수</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm">'+rkn(r)+'</td><td class="big">'+r.wins+'</td><td class="num">'+r.games+'</td><td class="num">'+r.avg_rank+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else if(tab==="best") rpc("g3b_best_board",{p_period:per}).then(dprep).then(function(a){
    if(!a||!a.length) return none("아직 기록이 없습니다. 사람끼리 한 개인전의 최고 점수입니다.");
    put('<table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>최고 점수</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm">'+rkn(r)+'</td><td class="big">'+r.best+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else if(tab==="hist") rpc("g3_my_history",{p_game:"bowling",p_limit:30}).then(function(a){
    if(!a||!a.length) return none("아직 전적이 없습니다.");
    var BL={"bot:easy":"봇전 쉬움","bot:normal":"봇전 보통","bot:hard":"봇전 어려움",match:"대전"};
    put('<table class="sheet"><thead><tr><th>날짜</th><th>종류</th><th>등수</th><th>점수</th><th>스트라이크</th><th>스페어</th></tr></thead><tbody>'+a.map(function(r){
      var d=new Date(r.at),st=r.stat||{};
      return '<tr><td class="num">'+(d.getMonth()+1)+"/"+d.getDate()+'</td><td>'+(BL[r.kind]||"")+'</td><td class="num">'+(+r.rank)+"/"+(+r.players)+'</td><td class="big">'+(+r.score)+'</td><td class="num">'+(+st.st||0)+'</td><td class="num">'+(+st.sp||0)+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else N.sb().then(function(c){
    return Promise.all([c.from("achievements").select("id,name,descr,hidden,points,sort").eq("game","bowling").order("sort"),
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
BV.onEvent=function(n,d){if(n==="pins"){PINSND.hit(d,d.before,PH.ST,PH.SPOT);return;}if(n==="hit"){if(!d)PINSND.rough(5);return;}if(n==="throw")SND.sfx("broll");else if(n==="gutter")SND.sfx("bgut");};
function sndLabel(){var t=SND.label();$("bSnd").textContent=t;$("bSnd0").textContent=t;}
/* ───── 버튼 ───── */
function on(id,ev,f){$(id).addEventListener(ev,f);}
on("bSolo","click",startSolo);on("bMake","click",startRoom);
on("bJoin","click",function(){joinRoom($("code").value);});
on("rooms","click",function(e){var b=e.target.closest("[data-code]");if(b){if(b.dataset.w==="1")N.wantWatch=1;joinRoom(b.dataset.code);}});
on("bLeave","click",leave);
on("rW","click",function(e){var b=e.target.closest("[data-w]");if(b)pickW(+b.dataset.w);});
on("pW","click",function(e){var b=e.target.closest("[data-w]");if(b&&!$("pW").classList.contains("off")&&MYW.indexOf(+b.dataset.w)>=0){curW=+b.dataset.w;SND.sfx("click");paintW();}});
paintW();
on("bQuit","click",function(){if(DR){drillEnd();return;}if(G&&G.phase==="play"&&!confirm("판에서 나갈까요?"))return;leave();});
on("bStart","click",function(){room.act({t:"start"});});
on("bBot","click",function(){room.act({t:"bot+"});});
on("rPlayers","click",function(e){var t=e.target.closest("[data-team]");if(t){room.act({t:"team",id:t.dataset.team});return;}var b=e.target.closest("[data-del]");if(b)room.act({t:"bot-",id:b.dataset.del});});
on("rPlayers","change",function(e){var s=e.target.closest("[data-bot]");if(s)room.act({t:"botlv",id:s.dataset.bot,lv:+s.value});});
on("oMode","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",mode:b.dataset.v});});
on("oOil","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",oil:b.dataset.v});});
on("bSpare","click",function(){drillStart("spare");});on("bDaily","click",function(){drillStart("daily");});
on("oPub","change",function(e){room.act({t:"opts",pub:e.target.checked});});
on("bCopy","click",function(){
  var u=location.origin+location.pathname+location.search+"#"+G.code;
  if(navigator.clipboard) navigator.clipboard.writeText(u).then(function(){say("초대 링크를 복사했습니다.");},function(){say(u);}); else say(u);
});
on("hChips","click",function(e){var b=e.target.closest("[data-ci]");if(b&&+b.dataset.ci!==vc){if(ack&&BV.busy()){say("공이 멈춘 뒤에 구경할 수 있습니다.");return;}setView(+b.dataset.ci);paint();}});
on("fTurn","click",function(e){if(e.target.id==="bMine"){setView(D.cardOf(G.g,myPi()));paint();}});
on("bRec","click",recOpen);
/* ── 꾸미기: 장착 화면 + 사람마다 자기 꾸미기 보이기 ──
   판에서는 서버에 "장착"으로 저장된 것만 씁니다. 장착 화면 안에서는 사기 전에 입혀 볼 수 있습니다.
   목록의 순서·이름은 CAT, 값·얻는 방법·가졌는지는 서버(items, owned)에서 읽습니다. 서버에 없는 것은 "준비 중". */
var CAT={ball:{kind:"bball",list:[["classic","기본 공"],["marble","대리석"],["candy","사탕"],["forest","숲"],["ember","불씨"],["galaxy","은하수"],["gold","황금"]]},
  lane:{kind:"blane",list:[["classic","기본 레인"],["walnut","호두나무"],["mint","민트"],["night","밤하늘"],["gold","황금"]]},
  pin:{kind:"bpin",list:[["classic","기본 핀"],["mint","민트 띠"],["candy","사탕 띠"],["night","밤하늘"],["gold","황금"]]},
  fx:{kind:"bfx",list:[["classic","기본 터짐"],["petal","꽃잎"],["bubble","비눗방울"],["snow","눈송이"],["star","별무리"],["gold","금가루"]]},
  sign:{kind:"bsign",list:[["classic","달밤 볼링장"],["cats","고양이 지붕"],["ducks","오리 가족"],["penguins","펭귄 볼링"],["rabbits","달토끼"],["sea","바닷속"],["ghosts","꼬마 유령"]]}};
var ACHN={bw_turkey:"업적 ‘터키!’",bw_200:"업적 ‘이백 점’",bw_strike50:"업적 ‘스트라이크 쉰 번’",bw_clean:"업적 ‘빈틈없는 열 칸’"};
var SLOT={bball:"ball",blane:"lane",bpin:"pin",bfx:"fx",bsign:"sign"},BASEL={ball:"classic",lane:"classic",pin:"classic",fx:"classic",sign:"classic"};
function known(tab,k){return CAT[tab].list.some(function(x){return x[0]===k;});}
var LK={},SHOP={tab:"ball",sel:{},by:{},owned:{},eq:Object.assign({},BASEL),bal:null,busy:false,arm:null};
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
  return rpc("g3_looks",{ids:[acct.uid]}).then(function(rows){LK[acct.uid]={};rowsToLooks(rows);SHOP.eq=Object.assign({},BASEL,LK[acct.uid]);},function(){});
}
function shopLoad(){
  if(NODB) return Promise.resolve();
  return N.sb().then(function(c){
    var jobs=[c.from("items").select("id,kind,name,price,data").in("kind",["bball","blane","bpin","bfx","bsign"])];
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
function lookNow(){BV.setLook({ball:SHOP.sel.ball,lane:SHOP.sel.lane,pin:SHOP.sel.pin,fx:SHOP.sel.fx,sign:SHOP.sel.sign},COLORS[1]);}
/* 굴려 보기에서는 이펙트가 보이도록 스트라이크가 나는 자리에서 굴립니다 */
var skX=null;
function strikeX(){if(skX!=null)return skX;for(var x=.08;x<.13;x+=.01)if(PH.run({x:x,ang:0,spd:7.5,spin:0},1023).up===0)return skX=x;return skX=.1;}
function lookThrow(){if(BV.busy())return;var in_={x:strikeX(),ang:0,spd:7.5,spin:0};BV.play(in_,1023,null,function(){if(!$("look").hidden)BV.ready2(1023);});}
var sgThumb={};
function signThumb(k){if(!sgThumb[k]){var c=document.createElement("canvas");c.width=320;c.height=117;BSIGN.paint(c.getContext("2d"),k,k==="ducks"?9:k==="sea"?12:1.2);sgThumb[k]=c.toDataURL("image/jpeg",.8);}return sgThumb[k];}
function swatch(t,k){
  if(t==="sign") return k==="classic"?"radial-gradient(circle at 68% 34%,#ffe9b8 0 14%,transparent 15%),linear-gradient(#1b1747,#5b3a86 60%,#f08a5d)":"url("+signThumb(k)+") 50%/cover";
  if(t==="fx"){var f=BV.FXS[k];return f?"radial-gradient(circle at 30% 35%,"+f.col[0]+" 0 14%,transparent 15%),radial-gradient(circle at 68% 30%,"+f.col[1]+" 0 12%,transparent 13%),radial-gradient(circle at 55% 70%,"+(f.col[2]||f.col[0])+" 0 16%,transparent 17%),#1d1838":"url(../assets/bowling/fx/strike.webp) 50%/100%,#1d1838";}
  if(!(t==="ball"&&k==="classic"))return "url(../assets/bowling/"+t+"/"+k+".webp) "+(t==="ball"?"20% 70%/300%":t==="lane"?"50% 60%/180%":"50% 35%/220%");
  var a=t==="ball"?BV.BALLS[k]:t==="lane"?BV.LANES[k]:BV.PINS[k];
  if(t==="ball")return "radial-gradient(circle at 35% 30%,#fff8,transparent 40%),linear-gradient(135deg,"+(a.base||COLORS[1])+" 45%,"+a.swirl[0]+" 55%,"+(a.swirl[1]||a.base)+")";
  if(t==="lane")return "repeating-linear-gradient(90deg,rgb("+a.a+") 0 6px,"+a.line+"66 6px 7px)";
  return "linear-gradient("+a.base+" 25%,"+a.band+" 25% 34%,"+a.base+" 34% 42%,"+a.band+" 42% 51%,"+a.base+" 51%)";
}
function lookPaint(){
  Array.prototype.forEach.call($("lkTabs").children,function(b){b.classList.toggle("on",b.dataset.t===SHOP.tab);});
  var t=SHOP.tab,sel=SHOP.sel[t],b=$("lkAct"),s=shopState(t,sel);
  BV.inset=t!=="sign";BV.signOn=true;                    /* 간판을 고를 때는 핀 확대 창이 간판을 가리지 않게 */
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
  if(locked()||!BV.ready())return;
  SHOP.sel=Object.assign({},SHOP.eq);SHOP.arm=null;
  show("look");lookPaint();BV.reset();BV.setAim(false);BV.setPad(56,$("look").querySelector(".lkSheet").offsetHeight);lookNow();
  shopLoad().then(function(){if(!$("look").hidden)lookPaint();});
}
function lookClose(){BV.signOn=false;BV.stop();BV.reset();BV.setLook(SHOP.eq,COLORS[1]);show("home");fitPad();}
on("bLook","click",lookOpen);
on("lkBack","click",lookClose);
on("lkThrow","click",lookThrow);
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
  if(id==="mDrAgain"){var dk=DR?DR.kind:"spare";DR=null;drillStart(dk);return;}
  if(id==="mDrEnd"){drillEnd();return;}
  if(id==="mClose"){sheetOpen=false;$("modal").hidden=true;}
  else if(id==="mAgain"){room.act({t:"again"});}
  else if(id==="mLeave"){leave();}
});
function sndNext(){SND.setMode(SND.mode()+1);sndLabel();SND.sfx("click");}
on("bSnd","click",sndNext);on("bSnd0","click",sndNext);
on("nick","change",function(){store("g3-name",myName());});
setInterval(function(){
  if(!G||G.phase==="lobby"||!G.g||vc<0) return;
  /* 보낸 공이 방장에게 닿지 않았으면 다시 칠 수 있게 */
  if(ack&&!BV.busy()&&Date.now()-ack.at>4000){ack=null;local="";readyKey="";vn=Math.min(vn,G.g.cards[vc].rolls.length);paint();}
  var c=G.g.cards[vc],el=$("fTimer");
  if(c.done||!G.dl||BV.busy()||G.phase!=="play"){el.style.visibility="hidden";return;}
  var left=Math.max(0,Math.min(1,(G.dl[vc]-Date.now())/TURN_MS));
  el.style.visibility="visible";el.firstChild.style.transform="scaleX("+left+")";el.classList.toggle("low",left<0.25);
},200);

/* ───── 시작 ───── */
$("nick").value=clean(Q.get("name")||store("g3-name")||("손님"+Math.floor(100+Math.random()*900)));
function fitPad(){if(!$("look").hidden)return;var h=$("hud").getBoundingClientRect().height||190,f=$("foot").getBoundingClientRect().height||70;BV.setPad(Math.round(h),Math.round(f));$("pinMon").style.top=Math.round(h+6)+"px";}
window.G3CHAT.init({cid:me,name:myName,say:say});
N.account().then(function(a){if(!a)return;acct=a;if(room&&G&&G.phase==="lobby")room.act({t:"hello",name:clean(a.name),u:a.uid});/* 방을 먼저 만들고 로그인이 늦게 확인되면 내 계정을 방에 알림 */myLookLoad();$("nick").value=clean(a.name);$("nick").disabled=true;$("nick").title="로그인한 계정의 별명입니다";});
SND.play("bowling");sndLabel();
ldSet(.04);
var viewReady=BV.init($("cv")).then(function(){ldBoot();fitPad();paint();},function(){ldHide();say("3D 도구를 받지 못했습니다. 인터넷을 확인하고 새로고침해 주세요.");});
window.addEventListener("resize",function(){setTimeout(fitPad,50);});
new MutationObserver(function(){fitPad();}).observe($("play"),{attributes:true,attributeFilter:["hidden"]});
if(Q.has("debug")) window.__g3={drill:function(){return DR;},state:function(){return G;},room:function(){return room;},view:function(){return {vc:vc,vn:vn,ack:ack,local:local};},srv:function(){return sv;},me:me,stats:stats};
var h0=location.hash.replace("#","");
if(h0.length===5&&!NODB&&window.G3PVLOCK){window.addEventListener("g3pvopen",function(){if(!room)joinRoom(h0);});startWatch();}
else if(h0.length===5&&!NODB) joinRoom(h0); else startWatch();
/* ?look=1: 다른 게임의 상점에서 건너온 사람에게 꾸미기를 바로 열어 줍니다 */
if(Q.has("look")&&!h0) Promise.all([viewReady,N.account().then(null,function(){})]).then(function(){if(!G&&!$("home").hidden)setTimeout(lookOpen,0);});
/* 칭호·닉네임 효과를 불러오면 다시 그림 */
window.addEventListener("g3deco",function(){try{paint();}catch(e){}});
})();
