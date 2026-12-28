/* 바람 양궁: 방 규칙(방장 쪽)과 화면 연결. 규칙은 engine.js(AR), 3D 는 view.js(AV).
   - 모두 같은 판 번호(같은 바람)를 각자 자기 사로에서 동시에 쏩니다. 화살마다 20초.
   - 판 중간에도 들어와 첫 화살부터 같은 바람으로 쏠 수 있습니다(8명까지, 선두가 마지막 세 발에 들어가기 전까지).
   - 화살이 꽂히는 곳은 방장이 같은 계산(AR.hit)으로 다시 정합니다. 내 화면은 답을 기다리지 않고 바로 날립니다.
   - 서버 기록: 판이 끝나면 로그인한 사람마다 g3_practice 한 줄(_sql/archery). 혼자 연습(봇 없이)은 이 기기 최고 기록만. */
(function(){
"use strict";
var AR=window.AR,N=window.G3NET,Q=N.Q,me=N.cid(),AV=window.AV,SND=window.G3SND;
var BOTN=["봇 솔바람","봇 깃털","봇 과녁","봇 노을","봇 버들","봇 참새","봇 도토리"];
var LVN={1:"쉬움",2:"보통",3:"어려움"},WDN={1:"산들바람",2:"보통 바람",3:"돌풍"},DBG=Q.has("debug"),NODB=Q.has("nodb"),MAXP=8,ABS=20000;
var SHOT_MS=+Q.get("turn")||AR.SHOT_MS;
var lateWant=false,lateJoin=Q.has("fj"),acct=null,room=null,G=null,watch=null,overFor=null,sheetOpen=false,msgT=0,toastT=0;
var solo={n:+store("ar-bn"),lv:+store("ar-lv")||2,tot:+store("ar-tot")||12,wd:+store("ar-wd")||2};
if(!(solo.n>=0&&solo.n<=7)||store("ar-bn")==null)solo.n=1;if(!LVN[solo.lv])solo.lv=2;if(AR.TOTS.indexOf(solo.tot)<0)solo.tot=12;if(!WDN[solo.wd])solo.wd=2;
var $=function(id){return document.getElementById(id);};
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function uidOf(id){var u=null;if(G&&G.players)G.players.forEach(function(p){if(p.id===id)u=p.u||null;});if(id===me&&acct)u=acct.uid;return u;}
function dnm(name,id,t){var D=window.G3DECO;return D?(t?D.nameHTML(name,uidOf(id)):D.nickHTML(name,uidOf(id))):esc(name);}
function clean(s){return String(s||"").replace(/[<>\u0000-\u001f]/g,"").trim().slice(0,10)||"손님";}
function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null;}}
function myName(){return clean($("nick").value);}
var holdMsg=0;
function say(t){var m=$("msg");m.textContent=t;m.hidden=false;holdMsg=0;clearTimeout(msgT);msgT=setTimeout(function(){m.hidden=true;},2800);}
function sayHold(t){var m=$("msg");m.textContent=t;m.hidden=false;holdMsg=1;clearTimeout(msgT);}
function unhold(){if(!holdMsg)return;holdMsg=0;$("msg").hidden=true;}
function uidOk(u){return typeof u==="string"&&/^[0-9a-f-]{36}$/.test(u)?u:null;}
var SEATC=AV.SEATC,LANE=AV.LANE_ORDER;

/* ───── 방장 쪽 규칙 ───── */
var absent={},botR={};
function seatOf(G,id){if(!G||!G.g)return -1;for(var i=0;i<G.g.P.length;i++)if(G.g.P[i].id===id)return i;return -1;}
function lateOkG(G){if(!G||G.solo||G.phase!=="play"||!G.g||G.players.length>=MAXP)return false;var mx=0;G.g.P.forEach(function(p){if(p.n>mx)mx=p.n;});return mx<G.g.tot-3;}
function reduce(G,from,a){
  var host=from===G.host,i,g=G.g,now=Date.now(),p;
  switch(a.t){
    case "hello":
      for(i=0;i<G.players.length;i++) if(G.players[i].id===from){ if(G.phase==="lobby"){G.players[i].name=clean(a.name);G.players[i].u=uidOk(a.u);} return true; }
      if(G.players.length>=MAXP) return false;
      if(G.phase==="play"&&a.late&&g&&seatOf(G,from)<0){
        if(!lateOkG(G)) return false;
        var np={id:from,name:clean(a.name),bot:0,u:uidOk(a.u)};G.players.push(np);g.P.push(AR.newP(np,now));g.late=(g.late||0)+1;return true;
      }
      if(G.phase!=="lobby") return false;
      G.players.push({id:from,name:clean(a.name),bot:0,u:uidOk(a.u)}); return true;
    case "ch":   /* 궁수 캐릭터(0 남자, 1 여자): 겉모습뿐이라 언제든 바꿀 수 있음 */
      for(i=0;i<G.players.length;i++) if(G.players[i].id===from){ var cv=a.v?1:0; if((G.players[i].ch|0)===cv&&G.players[i].ch!=null) return false; G.players[i].ch=cv; return true; }
      return false;
    case "leave":
      if(G.phase!=="lobby") return false;
      G.players=G.players.filter(function(p){return p.id!==from;}); return true;
    case "opts":
      if(!host||G.phase!=="lobby") return false;
      if(typeof a.pub==="boolean") G.pub=a.pub;
      if(AR.TOTS.indexOf(a.tot)>=0) G.opts.tot=a.tot;
      if(WDN[a.wd]) G.opts.wd=a.wd;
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
      if(!host||G.phase!=="lobby"||G.players.length<1||!(a.seed>=1&&a.seed<=99999)) return false;
      if(acct)G.players.forEach(function(p){if(p.id===me&&!p.u)p.u=acct.uid;});
      G.gid=String(Math.floor(now/100));
      G.g={seed:a.seed,tot:G.opts.tot,wd:G.opts.wd,t0:now,P:G.players.map(function(p){return AR.newP(p,now);}),over:0,rk:null};
      G.phase="play";absent={};botR={};
      return true;
    case "shot":                                   /* 화살 하나: 조준점과 놓은 때만 받아 방장이 꽂힌 자리를 계산 */
      if(G.phase!=="play"||a.gid!==G.gid) return false;
      i=seatOf(G,from);if(i<0) return false;p=g.P[i];if(p.dead||p.bot||a.i!==p.n||!AR.okShot(a,g.tot)) return false;
      AR.add(p,AR.hit(g.seed,a.i,g.wd,a.ax,a.ay,a.ms/1000),g.tot,now);delete absent[from];return true;
    case "skip":                                   /* 시간 안에 못 쏜 화살 */
      if(G.phase!=="play"||a.gid!==G.gid) return false;
      i=seatOf(G,from);if(i<0) return false;p=g.P[i];if(p.dead||p.bot||a.i!==p.n) return false;
      AR.add(p,null,g.tot,now);return true;
    case "again":
      if(!host||G.phase!=="over") return false;
      G.phase="lobby"; G.g=null; return true;
  }
  return false;
}
function botFinish(g,p){while(!p.dead){var b=AR.bot(g.seed,p.n,g.wd,p.bot,Math.random);AR.add(p,AR.hit(g.seed,p.n,g.wd,b.ax,b.ay,b.ms/1000),g.tot,Date.now());}}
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
  var g=G.g,alive=0,hum=0;
  for(i=0;i<g.P.length;i++){p=g.P[i];if(p.dead)continue;
    if(p.bot){
      var k=G.gid+":"+p.id+":"+p.n,b=botR[k];
      if(!b){b=botR[k]=AR.bot(g.seed,p.n,g.wd,p.bot,Math.random);b.at=p.at+(p.n?AR.FLY_MS:2200)+b.ms*BOTK;}
      if(now>=b.at){delete botR[k];AR.add(p,AR.hit(g.seed,p.n,g.wd,b.ax,b.ay,b.ms/1000),g.tot,now);ch=true;}
    }else{
      var here=ctx.solo||ctx.present[p.id];
      if(here) delete absent[p.id]; else if(!absent[p.id]) absent[p.id]=now;
      if(!here&&now-absent[p.id]>ABS){while(!p.dead)AR.add(p,null,g.tot,now);p.gone=1;ch=true;}
      else if(now>p.dl+(SHOT_MS-AR.SHOT_MS)){AR.add(p,null,g.tot,now);ch=true;}
    }
    if(!p.dead){alive++;if(!p.bot)hum++;}
  }
  /* 사람이 모두 끝나면 봇을 기다리지 않고 남은 화살을 그 자리에서 계산해 끝 */
  var anyHum=g.P.some(function(q){return !q.bot;});
  if(!alive||(anyHum&&!hum)){
    g.P.forEach(function(q){if(q.bot&&!q.dead)botFinish(g,q);});
    g.over=1;g.stop=now;g.rk=AR.ranks(g.P);G.phase="over";ch=true;}
  return ch;
}
var BOTK=Q.has("bot")?+Q.get("bot"):1;
function newRoomState(){return {v:1,host:me,code:"",pub:true,phase:"lobby",opts:{tot:12,wd:2},players:[{id:me,name:myName(),bot:0,u:acct?acct.uid:null,ch:myCh}],g:null,bn:0};}

/* ───── 들어가기·나가기 ───── */
function makeRoom(){
  store("g3-name",myName());
  var late=lateJoin;lateJoin=false;
  return new N.Room({game:"archery",cid:me,name:myName(),late:late,uid:function(){return acct?acct.uid:null;},reduce:reduce,tick:tick,
    onState:function(g){G=g;paint();},
    onChat:function(p){window.G3CHAT.onRoomMsg(p);},
    onError:function(m){say(m);leave();}});
}
function lateOk(){return lateOkG(G);}
var LATEMSG="중간 참가하는 중… 같은 바람으로 첫 화살부터 쏴요.";
function joinLate(){
  if(!room||!G||myPi()>=0||!lateOk()) return;
  room.o.late=true;lateWant=true;sayHold(LATEMSG);room.sit();
}
function stopWatch(){if(watch){watch.close();watch=null;}}
function locked(){if(window.G3PVLOCK){say("미리보기는 관리자 계정으로 로그인해야 열립니다.");return true;}return false;}
function startSolo(){
  if(locked()) return;
  stopWatch();room=makeRoom();var s=newRoomState();s.pub=false;s.solo=true;s.opts={tot:solo.tot,wd:solo.wd};
  for(var i=0;i<solo.n;i++){s.bn++;s.players.push({id:"bot"+s.bn,name:BOTN[i],bot:solo.lv});}
  room.solo_(s);window.G3CHAT.setRoom(null);hostStart();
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
function joinRoom(code,late){
  code=String(code||"").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,5);
  if(code.length<5){say("방 코드 5글자를 넣어 주세요.");return;}
  if(locked()) return;
  if(NODB&&N.MODE!=="bc"){say("서버를 쓰지 않는 시험 주소라서 방에 들어갈 수 없습니다.");return;}
  nameOk().then(function(ok){
    if(!ok||room) return;
    stopWatch();if(late)lateJoin=true;room=makeRoom();room.join(code);location.hash=code;window.G3CHAT.setRoom(room);
    $("home").hidden=true;lateWant=!!late;sayHold(late?LATEMSG:"방에 들어가는 중…");
  });
}
var windAt=0;
function leave(){
  if(room){room.leave();room=null;}
  window.G3CHAT.setRoom(null);
  G=null;overFor=null;sheetOpen=false;my=null;viewFor=null;watchSeat=-1;lateWant=false;unhold();$("modal").hidden=true;
  if(location.hash) history.replaceState(null,"",location.pathname+location.search);
  AV.demo();myLook();ARWIND(0);SND.play("archery");
  paint();startWatch();
}
function startWatch(){
  if(NODB||watch) return;
  watch=N.watchRooms("archery",me,function(list){
    var el=$("rooms");
    if(!list.length){el.innerHTML='<p class="dim">지금 열려 있는 방이 없습니다.</p>';return;}
    el.innerHTML=list.slice(0,12).map(function(r){var n=+r.n||0,c=esc(r.code),lbl='<span>'+esc(r.name)+'의 방 · '+(AR.TOTS.indexOf(+r.tot)>=0?+r.tot:12)+'발 · '+(r.st?"쏘는 중":"기다리는 중")+'</span><span>'+n+'/'+MAXP+' ';
      if(!r.st) return '<div class="rmRow"><button class="btn sm" data-code="'+c+'">'+lbl+'들어가기</span></button><button class="btn sm ghost rmW" data-code="'+c+'" data-w="1">관전</button></div>';
      if(n>=MAXP||!r.lj) return '<button class="btn sm" data-code="'+c+'" data-w="1">'+lbl+'관전</span></button>';
      return '<div class="rmRow"><button class="btn sm" data-code="'+c+'" data-late="1">'+lbl+'중간 참가</span></button><button class="btn sm ghost rmW" data-code="'+c+'" data-w="1">관전</button></div>';}).join("");
  });
}

/* ───── 내 화살(내 기기에서 바로) ─────
   st: wait(다음 화살 준비 중) → ready(쏠 수 있음, 시간이 흐름) → draw(당기는 중) → fly(날아가는 중) → wait … done */
var my=null,viewFor=null,watchSeat=-1,hintT=0;
function myPi(){return seatOf(G,me);}
function ensureMine(){
  var mine=myPi();if(mine<0||!G.g){my=null;return;}
  if(my&&my.gid===G.gid) return;
  var p=G.g.P[mine];
  my={gid:G.gid,n:p.n,loc:[],st:p.dead?"done":"wait",readyAt:Date.now()+(p.n?500:2200),t0:0,aim:{x:0,y:0},base:{x:0,y:0},drawAt:0,ph:Math.random()*6,last:null,sentAt:0,best0:+store(bestKey())||0,newBest:false,pid:null,keys:{}};
  hintT=Date.now();watchSeat=-1;
}
function bestKey(){var g=G&&G.g;return "ar-best-"+(g?g.tot:12)+"-"+(g?g.wd:2);}
function drawK(now){return my&&my.st==="draw"?Math.min(1,(now-my.drawAt)/420):0;}
/* 손떨림: 오래 당기고 있을수록 커짐 */
function sway(now){
  var t=(now-my.drawAt)/1000,a=.02+Math.max(0,t-3.5)*.013;if(a>.1)a=.1;var p=my.ph;
  return {x:a*(.62*Math.sin(t*1.31+p)+.38*Math.sin(t*2.93+p*2)),y:a*(.62*Math.cos(t*1.71+p)+.38*Math.sin(t*3.67+p*3))};
}
function drawStart(){
  if(!my||my.st!=="ready"||G.phase!=="play") return false;
  my.st="draw";my.drawAt=Date.now();my.base={x:(Math.random()-.5)*.22,y:(Math.random()-.5)*.22};my.ph=Math.random()*6;ARSFX("ardraw");watchSeat=-1;return true;
}
function drawCancel(quiet){
  if(!my||my.st!=="draw") return;my.st="ready";my.pid=null;if(!quiet)floatTxt("취소 · 다시 당겨요","");
}
function aimMove(dx,dy){if(!my||my.st!=="draw")return;var k=AV.aimScale();my.base.x=Math.max(-1.2,Math.min(1.2,my.base.x+dx/k));my.base.y=Math.max(-1.2,Math.min(1.2,my.base.y-dy/k));}
function curAim(now){var s=sway(now);return {x:my.base.x+s.x,y:my.base.y+s.y};}
function release(){
  if(!my||my.st!=="draw") return;
  var now=Date.now();
  if(drawK(now)<1){my.st="ready";my.pid=null;floatTxt("끝까지 당긴 뒤에 놓아야 쏴요","");return;}
  var g=G.g,a=curAim(now),ms=Math.max(0,Math.min(SHOT_MS,now-my.t0)),i=my.n;
  if(SHOT_MS!==AR.SHOT_MS)ms=Math.min(ms,AR.SHOT_MS);
  var act={t:"shot",gid:my.gid,i:i,ax:Math.round(a.x*1000)/1000,ay:Math.round(a.y*1000)/1000,ms:ms};
  var h=AR.hit(g.seed,i,g.wd,act.ax,act.ay,ms/1000),s=AR.score(h.x,h.y);
  my.loc[i]=[Math.round(h.x*1000),Math.round(h.y*1000),s.X?11:s.s];my.n=i+1;my.st="fly";my.pid=null;my.last=act;my.sentAt=now;my.flyAt=now;
  AV.shoot(LANE[myPi()],i,h);
  if(room)room.act(act);
}
function skipShot(){
  if(!my||(my.st!=="ready"&&my.st!=="draw")) return;
  var i=my.n,act={t:"skip",gid:my.gid,i:i};my.loc[i]=[0,0,-1];my.n=i+1;my.st="wait";my.pid=null;my.readyAt=Date.now()+900;my.last=act;my.sentAt=Date.now();
  floatTxt("시간 초과 · 0점","bad");ARSFX("armiss");if(room)room.act(act);afterArrow();
}
function afterArrow(){if(my&&my.n>=G.g.tot){my.st="done";finishMine();}}
function finishMine(){
  if(!my||my.fin) return;my.fin=true;
  var sc=myTotal();
  if(G.g.P.length===1&&sc>my.best0){store(bestKey(),String(sc));my.newBest=my.best0>0;}
}
function myShots(){
  var mine=myPi();if(mine<0)return [];var sh=G.g.P[mine].sh.slice();
  if(my)for(var i=sh.length;i<my.n;i++)if(my.loc[i])sh.push(my.loc[i]);
  return sh;
}
/* 화면에 보이는 점수: 날아가는 화살은 꽂힌 뒤에 더함 */
function seenShots(){var sh=myShots();if(my&&my.st==="fly"&&sh.length>=my.n)sh.length=my.n-1;return sh;}
function val(s){return s[2]<0?0:s[2]===11?10:s[2];}
function myTotal(){return seenShots().reduce(function(a,s){return a+val(s);},0);}
/* 화살이 꽂혔을 때(3D 가 알려 줌) */
AV.onEvent=function(ev,lane,mine,idx){
  if(ev==="release"){if(mine)ARSFX("arshot");else SND.sfx("arshot2");return;}
  if(!mine){SND.sfx(ev==="hit"?"arhit2":"armiss2");return;}
  var s=my&&my.loc[idx];if(!s)return;
  var v=s[2]===11?"X":String(s[2]);
  if(s[2]===11){ARSFX("arhit10");SND.sfx("arx");floatTxt("X · 한가운데!","good");}
  else if(s[2]===10){ARSFX("arhit10");SND.sfx("arten");floatTxt("10점!","good");}
  else if(s[2]>=7){ARSFX("arhit");floatTxt(v+"점","");}
  else if(s[2]>0){ARSFX("arhit");floatTxt(v+"점","");}
  else{ARSFX("armiss");floatTxt("빗나감 · 0점","bad");}
  if(navigator.vibrate&&s[2]>=10)try{navigator.vibrate(20);}catch(_){}
  if(my&&my.st==="fly"){my.st="wait";my.readyAt=Date.now()+1250;afterArrow();}
};
/* 3D 가 매 장마다 부름 */
function frame(dt){
  if(!G||!G.g) return null;
  var g=G.g,mine=myPi(),now=Date.now(),out={lane:3,zoom:0,aim:null,draw:0,armed:false,nock:false,wind:null};
  if(my&&G.phase==="play"){
    if(DBG&&window.__arPause){/* 설명서 그림 찍을 때 멈춤 */}
    else if(my.st==="wait"&&now>=my.readyAt&&my.n<g.tot){my.st="ready";my.t0=now;}
    else if(my.st==="fly"&&now-my.flyAt>4000){my.st="wait";my.readyAt=now;afterArrow();}   /* 3D 가 답을 못 준 경우 */
    if((my.st==="ready"||my.st==="draw")&&!(DBG&&window.__arPause)){
      var left=SHOT_MS-(now-my.t0);
      if(left<=0){if(my.st==="draw"&&drawK(now)>=1)release();else{my.st="ready";skipShot();}}
      else if(left<5000&&Math.floor(left/1000)!==my.tk){my.tk=Math.floor(left/1000);SND.sfx("artick");}
    }
    if(my.st==="draw"){
      var kx=(my.keys.r?1:0)-(my.keys.l?1:0),ky=(my.keys.u?1:0)-(my.keys.d?1:0);
      if(kx||ky){my.base.x=Math.max(-1.2,Math.min(1.2,my.base.x+kx*dt*.3));my.base.y=Math.max(-1.2,Math.min(1.2,my.base.y+ky*dt*.3));}
    }
    /* 보낸 화살이 방장에게 닿지 않았으면 다시 보냄 */
    if(my.last&&mine>=0&&g.P[mine].n<=my.last.i&&now-my.sentAt>3500&&room){my.sentAt=now;room.act(my.last);}
  }
  var playing=my&&mine>=0&&my.st!=="done"&&G.phase==="play";
  if(playing&&watchSeat<0){
    out.own=true;out.lane=LANE[mine];out.armed=my.st==="ready"||my.st==="draw";out.nock=out.armed;
    out.zoom=my.st==="draw"||my.st==="fly"||(my.st==="wait"&&my.n>0&&now<my.readyAt-350)?1:0;
    if(my.st==="draw"){out.draw=drawK(now);out.aim=curAim(now);}
    var wi=Math.min(my.n,g.tot-1),wt=my.st==="ready"||my.st==="draw"?(now-my.t0)/1000:my.last&&my.last.ms?my.last.ms/1000:0;
    if(my.st!=="ready"&&my.st!=="draw")wi=Math.max(0,my.n-1);
    out.wind=AR.wind(g.seed,wi,g.wd,wt);
  }else{
    var w=watchSeat>=0&&g.P[watchSeat]?watchSeat:-1;
    if(w<0){w=0;for(var i=0;i<g.P.length;i++){if(g.P[i].dead)continue;if(g.P[w].dead||g.P[i].n<g.P[w].n)w=i;}}
    out.lane=LANE[w];out.zoom=watchSeat>=0?1:0;
    var p=g.P[w];out.wind=AR.wind(g.seed,Math.min(p.n,g.tot-1),g.wd,Math.max(0,Math.min(12,(now-p.at)/1000-2.6)));
  }
  curWind=out.wind;paintHud(now);
  if(G.phase==="play"&&out.wind&&now-windAt>400){windAt=now;ARWIND(out.wind.sp);}
  return out;
}
var curWind=null;

/* ───── 그리기 ───── */
function show(id){["home","room","play","look"].forEach(function(k){$(k).hidden=k!==id;});document.body.classList.toggle("playing",id==="play");document.body.classList.toggle("looking",id==="look");}
function paint(){
  if(!G){if($("look").hidden)show("home");return;}
  if(holdMsg&&(myPi()>=0||G.phase==="lobby"||!lateWant)){unhold();lateWant=false;}
  if(room&&room.isHost()&&!G.solo){var hp=G.players.filter(function(p){return p.id===G.host;})[0]||G.players[0]||{};room.advertise(G.pub&&G.phase!=="over"?{code:G.code,name:hp.name||"",n:G.players.length,st:G.phase==="lobby"?0:1,lj:lateOk()?1:0,tot:G.phase==="lobby"?G.opts.tot:G.g.tot}:null);}
  if(G.phase==="lobby"){show("room");paintRoom();$("modal").hidden=true;overFor=null;sheetOpen=false;my=null;if(viewFor){viewFor=null;AV.demo();myLook();}return;}
  show("play");ensureMine();fetchLooks();
  var inst=viewFor!==G.gid;
  if(inst){viewFor=G.gid;SND.play("archery");AV.reset();AV.play(frame);fitPad();$("hMode").textContent="바람 양궁 · "+G.g.tot+"발 · "+WDN[G.g.wd];}
  syncView(inst);
  /* 방장 기록과 내 화면이 어긋나면(시간 초과로 방장이 먼저 0점 처리 등) 방장 것을 따름 */
  var mine=myPi();
  if(my&&mine>=0){var P=G.g.P[mine];
    for(var i=0;i<P.n&&i<my.n;i++){var a=P.sh[i],b=my.loc[i];if(b&&(a[0]!==b[0]||a[1]!==b[1]||a[2]!==b[2])){my.loc=[];my.n=Math.max(P.n,0);AV.reset();syncView(true);break;}}
    if(P.n>my.n){my.n=P.n;if(my.st==="ready"||my.st==="draw"){my.st="wait";my.readyAt=Date.now()+600;}}
    if(P.dead&&my.st!=="done"&&my.n>=G.g.tot&&my.st!=="fly"){my.st="done";finishMine();}
  }
  paintChips();
  if(G.phase==="over"&&overFor!==G.gid){overFor=G.gid;srvSave();setTimeout(function(){if(G&&G.phase==="over")openSheet(true);},1500);SND.sfx("fin");SND.play("archery_result");ARWIND(0);var mi=myPi();if(mi>=0&&G.g.P.length>1&&(G.g.rk||[])[mi]===1)SND.sfx("archeer");}
  else if(sheetOpen) openSheet(G.phase==="over");
}
/* 궁수 캐릭터: 내 것은 이 기기에 저장하고 방에 알림. 봇과 아직 알리지 않은 사람은 자리 번호로 정함 */
var myCh=store("g3-ar-ch")==="1"?1:0,chSent=-1,chAt=0;
function chOf(id,i){var ps=G&&G.players||[];for(var k=0;k<ps.length;k++)if(ps[k].id===id)return ps[k].ch!=null?(ps[k].ch?1:0):i%2;return i%2;}
function chSend(){
  if(!room||!G)return;var ps=G.players||[],now=Date.now();
  for(var k=0;k<ps.length;k++)if(ps[k].id===me){if((ps[k].ch==null||(ps[k].ch|0)!==myCh)&&(chSent!==myCh||now-chAt>3000)){chSent=myCh;chAt=now;room.act({t:"ch",v:myCh});}return;}
}
function syncView(instant){
  var g=G.g,mine=myPi(),list=[];
  g.P.forEach(function(p,i){var lk=lookOf(i);list[LANE[i]]={shots:i===mine?myShots():p.sh,look:i===mine?SHOP.eq.arrow:(lk&&lk.arrow)||"classic",c:SEATC[i],done:!!p.dead,ch:chOf(p.id,i)};});
  chSend();
  for(var k=0;k<8;k++)if(!list[k])list[k]=null;
  AV.sync(list,instant);
}
function paintRoom(){
  var host=G.host===me,n=G.players.length;
  $("rCode").textContent=G.solo?"혼자":G.code;
  $("bCopy").hidden=!!G.solo;
  $("rPlayers").innerHTML=G.players.map(function(p,i){
    var r='<div class="p"><span class="dot" style="background:'+SEATC[i%8]+'"></span><span class="nm">'+(window.G3DECO?window.G3DECO.nameHTML(p.name,p.u):esc(p.name))+'</span>';
    if(p.bot){
      if(host) r+='<select data-bot="'+esc(p.id)+'">'+[1,2,3].map(function(l){return '<option value="'+l+'"'+(p.bot===l?" selected":"")+'>'+LVN[l]+'</option>';}).join("")+'</select><button class="x" data-del="'+esc(p.id)+'" aria-label="봇 빼기">×</button>';
      else r+='<small>봇 · '+LVN[p.bot]+'</small>';
    }else r+='<small>'+(p.id===G.host?"방장":"")+(p.id===me?" (나)":"")+'</small>';
    return r+'</div>';
  }).join("");
  $("rHost").hidden=!host;
  $("bBot").disabled=n>=MAXP;
  $("oPubL").hidden=!!G.solo;$("oPub").checked=!!G.pub;
  Array.prototype.forEach.call($("oTot").children,function(b){b.classList.toggle("on",+b.dataset.v===G.opts.tot);b.disabled=!host;});
  Array.prototype.forEach.call($("oWind").children,function(b){b.classList.toggle("on",+b.dataset.v===G.opts.wd);b.disabled=!host;});
  $("oDesc").textContent="모두 같은 바람을 자기 사로에서 동시에 쏴요. 화살은 "+G.opts.tot+"발(세 발씩 "+G.opts.tot/3+"엔드), 한 발에 20초. "+WINDD[G.opts.wd]+" 점수가 같으면 10점이 많은 사람, 그다음 X(한가운데)가 많은 사람이 앞서요. 쏘는 중에도 들어와 첫 화살부터 쏠 수 있어요(최대 8명).";
  $("rInfo").textContent=host?(n<2?"혼자서도 시작할 수 있어요. 봇을 넣거나 친구를 불러 보세요.":""):"방장이 시작하기를 기다리는 중입니다.";
  $("bStart").hidden=!host;
}
var WINDD={1:"산들바람: 바람이 약해서 조금만 비켜 겨누면 돼요.",2:"보통 바람: 깃발을 보고 바람 반대쪽으로 겨눠요.",3:"돌풍: 바람이 세고 자주 바뀌어요. 잦아드는 때를 노려요."};
function sv(s){return s[2]<0?"M":s[2]===11?"X":String(s[2]);}
function sc_(s){var v=s[2];return v<0?"m":v>=9?"g":v>=7?"r":v>=5?"b":v>=3?"k":v>=1?"w":"m";}
function paintChips(){
  var g=G.g,mine=myPi(),rk=g.rk||AR.ranks(g.P);
  $("hChips").innerHTML=g.P.map(function(p,i){
    var n=i===mine&&my?seenShots().length:p.n,sc=i===mine?myTotal():p.sc;
    var st=p.gone?"자리 비움":p.dead?"끝":n+"/"+g.tot+"발";
    return '<button class="chip'+(i===mine?" me":"")+(p.dead?" done":"")+(i===watchSeat?" view":"")+'" data-seat="'+i+'" style="--c:'+SEATC[i%8]+'"><span class="n">'+(G.phase==="over"?rk[i]+". ":"")+dnm(p.name,p.id)+'</span><span class="st"><b>'+sc+'</b> · '+st+'</span></button>';
  }).join("");
  $("hChips").hidden=g.P.length<2&&mine>=0;
}
var hudKey="",chipT=0,windKey="";
function paintHud(now){
  if(!G||!G.g) return;
  var g=G.g,mine=myPi(),i;
  if(now-chipT>500){chipT=now;paintChips();}
  /* 바람: 화살표는 위가 과녁 쪽 */
  var w=curWind;
  if(w){var deg=Math.round(90-w.th*180/Math.PI),sp=w.sp.toFixed(1),wk=deg+"|"+sp;
    if(wk!==windKey){windKey=wk;$("wArrow").style.transform="rotate("+deg+"deg)";$("wSp").textContent=sp;
      var lv=w.sp<1.5?"약함":w.sp<3.5?"보통":w.sp<6?"셈":"아주 셈";if($("wLv")._t!==lv){$("wLv")._t=lv;$("wLv").textContent=lv;}}}
  /* 내 점수 줄: 이번 엔드 세 발 + 합계 */
  var me_="",ft="",tl=-1;
  if(mine>=0){
    var sh=seenShots(),n=sh.length,e0=n&&n%3===0&&my&&my.st!=="ready"&&my.st!=="draw"?n-3:Math.floor(n/3)*3,bx="";
    if(n>=g.tot)e0=g.tot-3;
    for(i=0;i<3;i++){var s=sh[e0+i];bx+='<i class="ab '+(s?sc_(s):"e")+'">'+(s?sv(s):"")+'</i>';}
    me_='<span class="end">'+Math.min(g.tot/3,Math.floor(e0/3)+1)+'/'+g.tot/3+' 엔드</span>'+bx+'<span class="tot">'+myTotal()+'<small>점</small></span>';
  }
  if(G.phase==="over") ft="경기가 끝났어요";
  else if(mine<0) ft=lateOk()?'관전 중 · 이름을 누르면 그 과녁을 봐요 <button class="btn sm pri" id="bLate">중간 참가</button>':"관전 중 · 이름을 누르면 그 과녁을 봐요";
  else if(my&&my.st==="done") ft="내 화살은 다 쐈어요! "+(g.P.some(function(p){return !p.dead;})?"다른 사람을 기다리는 중 · 이름을 누르면 그 과녁을 봐요":"");
  else if(watchSeat>=0) ft='다른 과녁 보는 중 <button class="btn sm" id="bBack">내 사로로</button>';
  else if(my&&my.st==="draw") ft=drawK(now)<1?"당기는 중…":"끌어서 조준 · 떼면 발사"+(TOUCH?" · 다른 손가락으로 누르면 취소":" · Esc 취소");
  else if(my&&my.st==="ready") ft=now-hintT<12000||my.n<2?"화면을 누른 채 끌어 조준하고, 떼면 쏩니다 · 바람 반대쪽으로 겨눠요":"";
  if(my&&(my.st==="ready"||my.st==="draw")&&G.phase==="play")tl=Math.max(0,Math.min(1,1-(now-my.t0)/SHOT_MS));
  var k=me_+"|"+ft;
  if(k!==hudKey){hudKey=k;$("hMe").innerHTML=me_;var el=$("fTurn");el.innerHTML=ft;el.classList.toggle("hint",!!ft);}
  var tm=$("fTimer");if(tl<0){if(tm.style.visibility!=="hidden")tm.style.visibility="hidden";}
  else{tm.style.visibility="visible";tm.firstChild.style.transform="scaleX("+tl.toFixed(3)+")";tm.classList.toggle("low",tl<.25);}
}
var TOUCH=("ontouchstart" in window)||navigator.maxTouchPoints>0;
function floatTxt(t,cls){var el=$("pop");el.textContent=t;el.className="on "+(cls||"");clearTimeout(el._t);el._t=setTimeout(function(){el.className="";},1200);}
function toast(t,cls){var el=$("toast");el.textContent=t;el.className="on "+(cls||"");clearTimeout(toastT);toastT=setTimeout(function(){el.className="";},3200);}
function sheetHTML(){
  var g=G.g,mine=myPi(),rk=g.rk||AR.ranks(g.P),ord=g.P.map(function(p,i){return i;}).sort(function(a,b){return rk[a]-rk[b]||a-b;});
  return '<div class="sheetwrap"><table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>쏜 화살</th><th>10점</th><th>X</th><th>점수</th></tr></thead><tbody>'+ord.map(function(i){
    var p=g.P[i],sh=i===mine?myShots():p.sh,arr="";
    sh.forEach(function(s,k){arr+=(k&&k%3===0?'<i class="sp"></i>':"")+'<i class="ab sm '+sc_(s)+'">'+sv(s)+'</i>';});
    return '<tr'+(i===mine?' class="me"':'')+'><td class="num">'+rk[i]+'</td><td class="nm"><span style="color:'+SEATC[i%8]+'">●</span> '+dnm(p.name,p.id,1)+(p.gone?' <small class="dim">자리 비움</small>':p.dead?"":' <small class="dim">쏘는 중</small>')+'</td><td class="num">'+sh.length+'/'+g.tot+'</td><td class="num">'+p.tn+'</td><td class="num">'+p.xn+'</td><td class="big">'+(i===mine?myTotal():p.sc)+'</td></tr><tr class="arr'+(i===mine?" me":"")+'"><td></td><td colspan="5">'+(arr||'<small class="dim">아직 쏘지 않았어요</small>')+'</td></tr>';
  }).join("")+'</tbody></table></div><p class="dim" style="margin-top:6px">점수가 같으면 10점이 많은 사람, 그다음 X(한가운데)가 많은 사람이 앞서요. M 은 못 쏜 화살이에요.</p>';
}
function openSheet(final){
  sheetOpen=true;
  var g=G.g,rk=g.rk||AR.ranks(g.P),w=g.P.filter(function(p,i){return rk[i]===1;}).map(function(p){return p.name;});
  $("mTitle").textContent=final?(g.P.length>1?"결과 · 1등 "+w.join(", "):"결과 · "+g.P[0].sc+"점"):"지금 순위";
  $("mBody").innerHTML=sheetHTML()+(final&&my&&my.newBest?'<p class="good" style="margin-top:6px">내 최고 기록 갱신! 다음엔 이 점수를 넘어 보세요.</p>':"");
  var b="";
  if(final){
    b+=G.host===me?'<button class="btn pri" id="mAgain">'+(G.solo?"다시 쏘기":"한 판 더")+'</button>':'<p class="dim" style="flex:1 1 100%">방장이 다시 시작하기를 기다리는 중입니다.</p>';
    b+='<button class="btn ghost" id="mLeave">나가기</button><button class="btn ghost" id="mClose">양궁장 보기</button>';
  }else b='<button class="btn" id="mClose">닫기</button>';
  $("mBtns").innerHTML=b;$("modal").hidden=false;
}
function hostStart(){
  var rm=room;if(!rm||!G) return;
  var b=new Uint32Array(1);try{crypto.getRandomValues(b);}catch(e){b[0]=Math.floor(Math.random()*4294967296);}
  rm.act({t:"start",seed:1+b[0]%99999});
}

/* ───── 서버 기록: 판이 끝나면 로그인한 사람마다 한 줄(_sql/archery/g3-40) ───── */
function rpc(n,a){return N.sb().then(function(c){return c.rpc(n,a);}).then(function(r){if(r.error)throw r.error;return r.data;});}
function dprep(a){return window.G3DECO&&window.G3DECO.prep&&Array.isArray(a)?window.G3DECO.prep(a.map(function(r){return r.user_id;})).then(function(){return a;}):a;}
function rkn(r){var D=window.G3DECO;return D&&r.user_id?D.nameHTML(r.name,r.user_id):esc(r.name);}
var savedFor=null,SRV=!NODB&&(((N.NS==="live"||(N.PV&&N.NS==="pv"))&&!/^zz/i.test(me))||Q.has("srv"));
function srvSave(){
  if(!SRV||!acct||!G||!G.g||savedFor===G.gid) return;
  var g=G.g,mine=myPi();if(mine<0||g.P.length<2) return;
  var p=g.P[mine];if(p.gone||p.n<g.tot) return;
  savedFor=G.gid;
  var rk=g.rk||AR.ranks(g.P),n=0,lv=0,miss=0;
  g.P.forEach(function(q){if(q.bot)lv=lv?Math.min(lv,q.bot):q.bot;else n++;});
  p.sh.forEach(function(s){if(s[2]<=0)miss++;});
  var a={p_game:"archery",p_mode:(G.solo?"s":"r")+g.tot+"w"+g.wd,p_key:("ar-"+(G.code||"solo")+"-"+G.gid).slice(0,60),
    p_level:lv===1?"easy":lv===3?"hard":"normal",p_bots:Math.max(1,Math.min(7,g.P.length-1)),
    p_rank:rk[mine],p_score:p.sc,p_stat:{a:g.tot,w:g.wd,t:p.tn,x:p.xn,m:miss,n:Math.min(8,Math.max(1,n))}};
  function go(k){rpc("g3_practice_add",a).then(function(){
      return rpc("g3ar_claim",{}).then(function(x){if(x&&x.length) say("업적 달성: "+x.map(function(y){return y.name+" (+"+y.points+"P)";}).join(", "));},function(){})
        .then(function(){return rpc("claim_level_rewards",{});}).then(function(l){if(l&&l.length) say("레벨 보상: "+l.map(function(x){return x.name;}).join(", "));},function(){});
    },function(e){if(!k&&/too fast/.test(String(e&&e.message||e))) setTimeout(function(){go(1);},31000);});}
  go(0);
}

/* ───── 기록 화면: 높은 점수 순위(기간별) · 내 전적 · 업적 · 이 기기 최고 ───── */
var recTab="best",recPer="week",recTot=12;
var PERN={day:"오늘",week:"이번 주",month:"이번 달",all:"전체"};
function recOpen(){
  sheetOpen=false;$("mTitle").textContent="바람 양궁 기록";
  $("mBody").innerHTML='<div class="seg" id="recTabs">'+[["best","높은 점수 순"],["hist","내 전적"],["ach","업적"],["dev","내 최고"]].map(function(t){return '<button data-tab="'+t[0]+'"'+(recTab===t[0]?' class="on"':'')+'>'+t[1]+'</button>';}).join("")+'</div>'+
    '<div class="seg" id="recPer" style="margin-top:6px"'+(recTab==="best"?"":" hidden")+'>'+Object.keys(PERN).map(function(k){return '<button data-per="'+k+'"'+(recPer===k?' class="on"':'')+'>'+PERN[k]+'</button>';}).join("")+'</div><div class="seg" id="recMd" style="margin-top:6px"'+(recTab==="best"||recTab==="dev"?"":" hidden")+'>'+AR.TOTS.map(function(t){return '<button data-md="'+t+'"'+(recTot===t?' class="on"':"")+'>'+t+'발</button>';}).join("")+'</div><div id="recBox" class="sheetwrap" style="margin-top:8px;min-height:120px"><p class="dim">불러오는 중…</p></div>';
  $("mBtns").innerHTML='<button class="btn" id="mClose">닫기</button>';$("modal").hidden=false;
  var tab=recTab,per=recPer,tt=recTot,box=$("recBox");
  function put(h){if(recTab===tab&&recPer===per&&recTot===tt&&$("recBox")===box)box.innerHTML=h;}
  function none(t){put('<p class="dim">'+t+'</p>');}
  function fail(){none("기록을 불러오지 못했습니다. (서버 준비 중이거나 인터넷 문제)");}
  if(tab==="dev"){
    return put('<table class="sheet"><thead><tr><th>바람</th><th>혼자 연습 최고 점수</th></tr></thead><tbody>'+[1,2,3].map(function(w){var b=+store("ar-best-"+tt+"-"+w)||0;return '<tr><td>'+WDN[w]+'</td><td class="big">'+(b?b+" / "+tt*10:"-")+'</td></tr>';}).join("")+'</tbody></table><p class="dim" style="margin-top:8px">봇 없이 혼자 쏜 판의 이 기기 최고 점수예요. 봇이나 다른 사람과 겨룬 판은 로그인하면 순위와 전적에 남아요.</p>');}
  if(NODB){none("서버를 쓰지 않는 시험 주소입니다.");return;}
  if(tab==="hist"&&!acct){none("로그인하면 내 전적이 남습니다.");return;}
  if(tab==="best") rpc("g3ar_best_board",{p_period:per,p_tot:tt}).then(dprep).then(function(a){
    if(!a||!a.length) return none("아직 기록이 없습니다. 로그인하고 봇이나 다른 사람과 겨루면 순위에 들어가요.");
    put('<table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>최고 점수</th><th>10점</th><th>판 수</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm">'+rkn(r)+'</td><td class="big">'+(+r.best)+'</td><td class="num">'+(+r.tens||0)+'</td><td class="num">'+r.games+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else if(tab==="ach") N.sb().then(function(c){
    return Promise.all([c.from("achievements").select("id,name,descr,hidden,points,sort").eq("game","archery").order("sort"),
      acct?c.from("user_achievements").select("ach_id").eq("user_id",acct.uid):Promise.resolve({data:[]})]);
  }).then(function(r){
    if(r[0].error) return fail();
    var a=r[0].data||[],got={};(r[1].data||[]).forEach(function(x){got[x.ach_id]=1;});
    if(!a.length) return none("업적이 아직 준비 중입니다.");
    put((acct?"":'<p class="dim">로그인하면 업적을 받을 수 있습니다.</p>')+'<table class="sheet"><tbody>'+a.map(function(x){
      var hide=x.hidden&&!got[x.id];
      return '<tr'+(got[x.id]?' class="me"':'')+'><td>'+(got[x.id]?"✔":"")+'</td><td class="nm" style="max-width:none;white-space:normal">'+esc(hide?"숨은 업적":x.name)+'<br><small class="dim" style="font-weight:400">'+esc(hide?"해내면 알 수 있어요":x.descr)+'</small></td><td class="num">'+x.points+'P</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else rpc("g3_my_history",{p_game:"archery",p_limit:30}).then(function(a){
    if(!a||!a.length) return none("아직 전적이 없습니다.");
    put('<table class="sheet"><thead><tr><th>날짜</th><th>종류</th><th>등수</th><th>10점·X</th><th>점수</th></tr></thead><tbody>'+a.map(function(r){
      var d=new Date(r.at),st=r.stat||{},m=String(r.mode||"");
      return '<tr><td class="num">'+(d.getMonth()+1)+"/"+d.getDate()+'</td><td>'+(m.charAt(0)==="r"?"함께":"봇전")+" · "+(+st.a||12)+'발</td><td class="num">'+(+r.rank)+"/"+(+r.players)+'</td><td class="num">'+(+st.t||0)+" · "+(+st.x||0)+'</td><td class="big">'+(+r.score||0)+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
}

/* ───── 상점: 활·과녁(내 화면에만), 화살(모두에게 보임). 품목은 서버 items(arbow·ararrow·arface, _sql/archery/g3-41) ───── */
function L2(o){return Object.keys(o).map(function(k){return [k,o[k].n];});}
var CAT={bow:{kind:"arbow",list:L2(AV.BOWS)},arrow:{kind:"ararrow",list:L2(AV.ARROWS)},face:{kind:"arface",list:L2(AV.FACES)}};
var CHARS=[["0","남자 선수"],["1","여자 선수"]];
var ACHN={ar_x10:"업적 ‘한가운데 열 번’",ar_wins_10:"업적 ‘양궁장의 별’"};
var SLOT={arbow:"bow",ararrow:"arrow",arface:"face"},BASEL={bow:"classic",arrow:"classic",face:"classic"};
function known(tab,k){return CAT[tab].list.some(function(x){return x[0]===k;});}
var LK={},SHOP={tab:"bow",sel:{},by:{},owned:{},eq:Object.assign({},BASEL),bal:null,busy:false,arm:null};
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
  return G3LOAD.wait(rpc("g3_looks",{ids:[acct.uid]}),5000).then(function(rows){LK[acct.uid]={};rowsToLooks(rows);SHOP.eq=Object.assign({},BASEL,LK[acct.uid]);},function(){});
}
function shopLoad(){
  if(NODB) return Promise.resolve();
  return N.sb().then(function(c){
    var jobs=[c.from("items").select("id,kind,name,price,data").in("kind",["arbow","ararrow","arface"])];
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
function myLook(){AV.setLook(SHOP.eq);}
function swatch(t,k){
  if(t==="bow"){var b=AV.BOWS[k];return "linear-gradient(90deg,"+b.l+" 0 30%,"+b.r+" 30% 70%,"+b.l+" 70%)";}
  if(t==="arrow"){var a=AV.ARROWS[k];return "linear-gradient(135deg,"+a.s+" 0 55%,"+a.v+" 55%)";}
  var f=AV.FACES[k].c;return "radial-gradient(circle,"+f[9]+" 0 20%,"+f[7]+" 20% 40%,"+f[5]+" 40% 60%,"+f[3]+" 60% 80%,"+f[1]+" 80%)";
}
function lookPaint(){
  Array.prototype.forEach.call($("lkTabs").children,function(b){b.classList.toggle("on",b.dataset.t===SHOP.tab);});
  if(SHOP.tab==="char"){
    $("lkList").innerHTML=CHARS.map(function(it){var on=+it[0]===myCh;return '<button data-k="'+it[0]+'" class="'+(on?"on s-eq":"s-own")+'"><i class="chp chp'+it[0]+'"></i><span>'+it[1]+'</span><small>'+(on?"고른 선수":"무료")+'</small></button>';}).join("");
    $("lkBal").textContent="";$("lkAct").hidden=true;$("lkNote").textContent="고른 선수는 같은 방 사람들에게 보여요";return;
  }
  $("lkNote").textContent="화살은 모두에게 보이고, 활과 과녁은 내 화면에만 보여요";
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
function lookNow(){AV.setLook(SHOP.sel);AV.lookView(SHOP.tab);if(SHOP.tab==="char")AV.lookChar(myCh);}
function lookAct(){
  if(SHOP.tab==="char")return;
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
  if(locked()||!AV.ready())return;
  SHOP.sel=Object.assign({},SHOP.eq);SHOP.arm=null;
  show("look");lookPaint();AV.setPad(56,$("look").querySelector(".lkSheet").offsetHeight);lookNow();
  shopLoad().then(function(){if(!$("look").hidden)lookPaint();});
}
function lookClose(){AV.demo();myLook();show("home");fitPad();}

/* ───── 버튼·입력 ───── */
function sndLabel(){var t=SND.label();$("bSnd").textContent=t;$("bSnd0").textContent=t;}
function on(id,ev,f){$(id).addEventListener(ev,f);}
function paintSolo(){
  [["sN","n"],["sLv","lv"],["sTot","tot"],["sWd","wd"]].forEach(function(a){var s=$(a[0]);if(s)Array.prototype.forEach.call(s.children,function(b){b.classList.toggle("on",+b.dataset.v===solo[a[1]]);});});
  var w=$("sLvW");if(w)w.hidden=!solo.n;var d=$("sWdD");if(d)d.textContent=WINDD[solo.wd]+(solo.n?"":" 봇 없이 혼자 쏘면 이 기기에 최고 점수만 남아요.");
}
on("bSolo","click",function(){
  if(locked()) return;
  sheetOpen=false;$("mTitle").textContent="혼자 하기";
  $("mBody").innerHTML='<h2>봇 수</h2><div class="seg" id="sN">'+[0,1,3,5].map(function(n){return '<button data-v="'+n+'">'+(n?n+"명":"혼자 연습")+'</button>';}).join("")+'</div>'+
    '<div id="sLvW"><h2>봇 수준</h2><div class="seg" id="sLv">'+[1,2,3].map(function(l){return '<button data-v="'+l+'">'+LVN[l]+'</button>';}).join("")+'</div></div>'+
    '<h2>화살 수</h2><div class="seg" id="sTot">'+AR.TOTS.map(function(t){return '<button data-v="'+t+'">'+t+'발</button>';}).join("")+'</div>'+
    '<h2>바람</h2><div class="seg" id="sWd">'+[1,2,3].map(function(w){return '<button data-v="'+w+'">'+WDN[w]+'</button>';}).join("")+'</div><p class="dim" id="sWdD"></p>';
  paintSolo();
  $("mBtns").innerHTML='<button class="btn pri" id="mSolo">시작</button><button class="btn ghost" id="mClose">닫기</button>';$("modal").hidden=false;
});
on("bMake","click",startRoom);
on("bJoin","click",function(){joinRoom($("code").value);});
on("rooms","click",function(e){var b=e.target.closest("[data-code]");if(b){if(b.dataset.w==="1")N.wantWatch=1;joinRoom(b.dataset.code,b.dataset.late==="1");}});
on("bLeave","click",leave);
on("bQuit","click",function(){if(G&&G.phase==="play"&&my&&my.st!=="done"&&!confirm("경기를 그만두고 나갈까요?"))return;leave();});
on("bStart","click",hostStart);
on("bBot","click",function(){room.act({t:"bot+"});});
on("rPlayers","click",function(e){var b=e.target.closest("[data-del]");if(b)room.act({t:"bot-",id:b.dataset.del});});
on("rPlayers","change",function(e){var s=e.target.closest("[data-bot]");if(s)room.act({t:"botlv",id:s.dataset.bot,lv:+s.value});});
on("oPub","change",function(e){room.act({t:"opts",pub:e.target.checked});});
on("oTot","click",function(e){var b=e.target.closest("[data-v]");if(b&&room&&G&&G.host===me)room.act({t:"opts",tot:+b.dataset.v});});
on("oWind","click",function(e){var b=e.target.closest("[data-v]");if(b&&room&&G&&G.host===me)room.act({t:"opts",wd:+b.dataset.v});});
on("bCopy","click",function(){
  var u=location.origin+location.pathname+location.search+"#"+G.code;
  if(navigator.clipboard) navigator.clipboard.writeText(u).then(function(){say("초대 링크를 복사했습니다.");},function(){say(u);}); else say(u);
});
on("bRec","click",recOpen);
on("fTurn","click",function(e){if(e.target.id==="bLate")joinLate();else if(e.target.id==="bBack"){watchSeat=-1;paintChips();}});
on("hChips","click",function(e){
  var b=e.target.closest("[data-seat]");if(!b||!G||!G.g)return;var s=+b.dataset.seat,mine=myPi();
  if(my&&my.st==="draw")return;
  watchSeat=(s===watchSeat||(s===mine&&my&&my.st!=="done"))?-1:s;paintChips();
});
on("bLook","click",lookOpen);
/* 그래픽 설정(상·중·하). 고른 값은 이 기기에만 남고, 바꾸면 화면을 다시 불러옴 */
var GFX={auto:["자동","기기를 보고 알맞게 골라요"],hi:["상","가장 섬세한 모습. 컴퓨터에 알맞아요"],mid:["중","휴대폰과 태블릿에 알맞아요"],lo:["하","가장 가벼운 모습. 느린 기기에 알맞아요"]};
function gfxOpen(){
  $("mTitle").textContent="그래픽";
  $("mBody").innerHTML='<p>'+"화면이 끊기면 낮추고, 더 섬세하게 보고 싶으면 높여요. 고른 값은 이 기기에만 남아요."+'</p><div class="gfL">'+Object.keys(GFX).map(function(k){return '<button class="gfB'+(k===AV.gfx?" on":"")+'" data-gfx="'+k+'"><b>'+GFX[k][0]+'</b><small>'+GFX[k][1]+'</small>'+(k==="auto"&&AV.gfx==="auto"?'<i>'+{hi:"지금은 상",mid:"지금은 중",lo:"지금은 하"}[AV.qual]+'</i>':"")+'</button>';}).join("")+'</div>';
  $("mBtns").innerHTML='<button class="btn ghost" id="mClose">'+"닫기"+'</button>';$("modal").hidden=false;
}
on("bGfx","click",function(){SND.sfx("click");gfxOpen();});
on("mBody","click",function(e){var b=e.target.closest&&e.target.closest("[data-gfx]");if(!b)return;var k=b.dataset.gfx;$("modal").hidden=true;if(k===AV.gfx)return;try{localStorage.setItem("ar-gfx",k);}catch(x){}location.reload();});
on("lkBack","click",lookClose);
on("lkAct","click",lookAct);
$("lkTabs").addEventListener("click",function(e){var b=e.target.closest("button");if(b){SHOP.tab=b.dataset.t;SHOP.arm=null;lookPaint();lookNow();}});
$("lkList").addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;
  if(SHOP.tab==="char"){myCh=b.dataset.k==="1"?1:0;store("g3-ar-ch",String(myCh));SND.sfx("click");chSend();lookNow();lookPaint();return;}
  SHOP.sel[SHOP.tab]=b.dataset.k;SHOP.arm=null;lookNow();lookPaint();});
on("mBody","click",function(e){
  var rb=e.target.closest("[data-tab],[data-per]");
  if(rb){if(rb.dataset.tab)recTab=rb.dataset.tab;else recPer=rb.dataset.per;recOpen();return;}
  var rm=e.target.closest("[data-md]");if(rm){recTot=+rm.dataset.md;recOpen();return;}
  var s=e.target.closest("#sN [data-v],#sLv [data-v],#sTot [data-v],#sWd [data-v]");
  if(s){var k={sN:"n",sLv:"lv",sTot:"tot",sWd:"wd"}[s.parentNode.id];solo[k]=+s.dataset.v;store("ar-"+(k==="n"?"bn":k),String(solo[k]));paintSolo();}
});
on("bSheet","click",function(){if(G&&G.g)openSheet(G.phase==="over");});
on("mBtns","click",function(e){
  var id=e.target.id;
  if(id==="mClose"){sheetOpen=false;$("modal").hidden=true;}
  else if(id==="mAgain"){room.act({t:"again"});if(G&&G.solo)setTimeout(function(){if(G&&G.phase==="lobby")hostStart();},50);}
  else if(id==="mLeave"){leave();}
  else if(id==="mSolo"){$("modal").hidden=true;startSolo();}
});
function sndNext(){SND.setMode(SND.mode()+1);sndLabel();SND.sfx("click");}
on("bSnd","click",sndNext);on("bSnd0","click",sndNext);
on("nick","change",function(){store("g3-name",myName());});
/* 조준: 화면 아무 곳(단추 제외)을 누르고 있으면 당기고, 끌면 조준점이 움직이고, 떼면 쏨. 당기는 중 다른 손가락·오른쪽 단추·Esc = 취소.
   키보드: 스페이스를 누르고 있으면 당김, 화살표로 조준, 떼면 발사 */
var lastXY=null;
on("tap","pointerdown",function(e){
  if($("play").hidden||!my) return;
  if(my.st==="draw"){if(e.pointerId!==my.pid){drawCancel();e.preventDefault();}return;}
  if(e.button===2||(e.pointerType==="mouse"&&e.button!==0)) return;
  if(watchSeat>=0){watchSeat=-1;paintChips();return;}
  if(drawStart()){my.pid=e.pointerId;lastXY=[e.clientX,e.clientY];try{$("tap").setPointerCapture(e.pointerId);}catch(_){}e.preventDefault();}
});
on("tap","pointermove",function(e){if(!my||my.st!=="draw"||e.pointerId!==my.pid||!lastXY)return;aimMove(e.clientX-lastXY[0],e.clientY-lastXY[1]);lastXY=[e.clientX,e.clientY];});
var lastPT="";window.addEventListener("pointerdown",function(e){lastPT=e.pointerType||"";},true);
function upP(e){if(my&&my.st==="draw"&&e.pointerId===my.pid){if(e.type==="pointercancel")drawCancel();else release();}}
window.addEventListener("pointerup",upP);window.addEventListener("pointercancel",upP);
on("tap","contextmenu",function(e){e.preventDefault();if(lastPT&&lastPT!=="mouse")return;/* 터치로 길게 눌러 생긴 메뉴는 취소로 치지 않음 */drawCancel();});
window.addEventListener("blur",function(){drawCancel(true);});
var KEY={ArrowLeft:"l",ArrowRight:"r",ArrowUp:"u",ArrowDown:"d",a:"l",d:"r",w:"u",s:"d",A:"l",D:"r",W:"u",S:"d"};
window.addEventListener("keydown",function(e){
  if($("play").hidden||!my||(e.target.closest&&e.target.closest("input,textarea,select")))return;
  if(e.key==="Escape"){drawCancel();return;}
  if(e.code==="Space"){e.preventDefault();if(!e.repeat&&my.st==="ready"&&$("modal").hidden){if(drawStart())my.pid="key";}return;}
  if(KEY[e.key]){my.keys[KEY[e.key]]=1;if(my.st==="draw")e.preventDefault();}
});
window.addEventListener("keyup",function(e){
  if(!my)return;
  if(e.code==="Space"){if(my.st==="draw"&&my.pid==="key")release();return;}
  if(KEY[e.key])my.keys[KEY[e.key]]=0;
});
document.addEventListener("visibilitychange",function(){if(document.hidden)drawCancel(true);});

/* ───── 시작 ───── */
$("nick").value=clean(Q.get("name")||store("g3-name")||("손님"+Math.floor(100+Math.random()*900)));
function fitPad(){if(!$("look").hidden)return;var pl=!$("play").hidden,h=pl?$("hud").getBoundingClientRect().height:0,f=pl?$("foot").getBoundingClientRect().height:0;AV.setPad(Math.round(h),Math.round(f));}
window.G3CHAT.init({cid:me,name:myName,say:say});
N.account().then(function(a){if(!a)return;acct=a;if(room&&G&&G.phase==="lobby")room.act({t:"hello",name:clean(a.name),u:a.uid});myLookLoad().then(function(){if($("look").hidden)myLook();});$("nick").value=clean(a.name);$("nick").disabled=true;$("nick").title="로그인한 계정의 별명입니다";});
sndLabel();
AV.init($("cv")).then(function(){AV.whenAssets(function(){SND.play("archery");});myLook();paint();if(Q.has("look")&&!location.hash&&!G)setTimeout(function(){if(!G&&$("look").hidden)lookOpen();},50);},function(){say("3D 도구를 받지 못했습니다. 인터넷을 확인하고 새로고침해 주세요.");paint();});
window.addEventListener("resize",function(){setTimeout(fitPad,50);});
new MutationObserver(function(){setTimeout(fitPad,0);}).observe($("play"),{attributes:true,attributeFilter:["hidden"]});
if(DBG) window.__g3={state:function(){return G;},room:function(){return room;},my:function(){return my;},me:me,
  solo:function(n,lv,tot,wd){solo.n=n|0;solo.lv=lv||2;solo.tot=tot||12;solo.wd=wd||2;startSolo();},leave:function(){leave();},
  /* 시험용: 조준점(m)을 정해 바로 쏨. 바람을 읽어 맞추려면 comp=1 */
  shoot:function(x,y,comp){if(!my||my.st!=="ready")return false;drawStart();my.drawAt=Date.now()-3000;my.ph=0;var s=sway(Date.now());var w=AR.wind(G.g.seed,my.n,G.g.wd,(Date.now()-my.t0)/1000);my.base={x:(x||0)-s.x-(comp?AR.KX*w.cx:0),y:(y||0)-s.y-(comp?AR.KY*w.tl:0)};release();return true;},
  draw:function(x,y){if(!my||my.st!=="ready")return false;drawStart();my.drawAt=Date.now()-600;my.base={x:x||0,y:y||0};return true;},watch:function(s){watchSeat=s;}};
var h0=location.hash.replace("#","");
if(h0.length===5&&!NODB&&window.G3PVLOCK){window.addEventListener("g3pvopen",function(){if(!room)joinRoom(h0,lateJoin);});startWatch();}
else if(h0.length===5&&(!NODB||N.MODE==="bc")) joinRoom(h0,lateJoin); else startWatch();
window.addEventListener("g3deco",function(){try{paint();}catch(e){}});
})();
