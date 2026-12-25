/* 눈썰매 배달: 방 규칙(방장 쪽)과 화면 연결. 달리기 규칙은 engine.js(RN), 3D 는 view.js(HV).
   - 혼자 하기가 중심. 봇을 넣으면 같은 코스를 달리는 유령 썰매이 생김.
   - 경주 방: 모두 같은 판 번호(같은 언덕·장애물)를 각자 달림. 부딪힘 없음. 다른 사람은 반투명 유령 썰매과 위쪽 거리로 보임.
     판 중간에도 들어와 처음부터 달릴 수 있음(8명까지).
   - 위쪽 MAX: 지금 1등(다른 사람)의 거리·점수. 내가 넘어서면 내 거리·점수가 MAX 로 바뀌어 계속 올라감. 혼자면 이 기기의 내 최고 기록.
   - 끝나면 내 입력 기록(누름/뗌 걸음 번호)을 방장에게 보내고, 방장은 처음부터 다시 달려 본 결과로 순위를 정함.
   - 초안: 서버 기록(순위·업적·포인트)은 아직 붙이지 않음. 상점은 입혀 보기만. */
(function(){
"use strict";
var RN=window.RN,N=window.G3NET,Q=N.Q,me=N.cid(),HV=window.HV,SND=window.G3SND;
var BOTN=["봇 눈송","봇 얼음","봇 솔방울","봇 모찌","봇 솜솜","봇 콩콩","봇 고드름"];
var LVN={1:"쉬움",2:"보통",3:"어려움"},DBG=Q.has("debug"),NODB=Q.has("nodb"),MAXP=8,PICKWAIT=12000,ABS=20000;
var lateWant=false,lateJoin=Q.has("fj"),acct=null,room=null,G=null,watch=null,overFor=null,sheetOpen=false,msgT=0,toastT=0;
var solo={n:+store("hl-bn")||0,lv:+store("hl-lv")||2,ta:store("hl-ta")==="1"};
/* 타임어택(G.g.ta): 시간은 별사탕으로만 늘어남, 장애물·코코아 없음. 내 최고 기록은 모드마다 따로(이 기기 hl-best / hl-best-ta) */
function isTA(){return !!(G&&G.g&&G.g.ta);}
/* 12-22 강화 없앰 + 순위 새로 시작: 이 기기 최고 기록도 새 키(hl2-)로 */
function BK(k,ta){return k.replace(/^hl-/,"hl2-")+((ta==null?isTA():ta)?"-ta":"");}
if(!(solo.n>=0&&solo.n<=7))solo.n=0;if(!LVN[solo.lv])solo.lv=2;
var $=function(id){return document.getElementById(id);};
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function uidOf(id){var u=null;if(G&&G.players)G.players.forEach(function(p){if(p.id===id)u=p.u||null;});if(id===me&&acct)u=acct.uid;return u;}
function dnm(name,id,t){var D=window.G3DECO;return D?(t?D.nameHTML(name,uidOf(id)):D.nickHTML(name,uidOf(id))):esc(name);}
function clean(s){return String(s||"").replace(/[<>\u0000-\u001f]/g,"").trim().slice(0,10)||"손님";}
function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null;}}
function myName(){return clean($("nick").value);}
function say(t){var m=$("msg");m.textContent=t;m.hidden=false;holdMsg=0;clearTimeout(msgT);msgT=setTimeout(function(){m.hidden=true;},2800);}
var holdMsg=0;
function sayHold(t){var m=$("msg");m.textContent=t;m.hidden=false;holdMsg=1;clearTimeout(msgT);}
function unhold(){if(!holdMsg)return;holdMsg=0;$("msg").hidden=true;}
function uidOk(u){return typeof u==="string"&&/^[0-9a-f-]{36}$/.test(u)?u:null;}
function fmt(n){return Math.floor(n).toLocaleString();}
var SEATC=["#e8604c","#f0b429","#2fa58e","#6a6fd8","#d46fb0","#4fb3d9","#9bc53d","#c98a4b"];

/* ───── 방장 쪽 규칙 ───── */
var absent={},botR={},dirty=false;
function seatOf(G,id){if(!G||!G.g)return -1;for(var i=0;i<G.g.P.length;i++)if(G.g.P[i].id===id)return i;return -1;}
function newP(p,now){return {id:p.id,name:p.name,bot:p.bot||0,j:now,x:0,y:8,vx:9,a:0,hp:3,sd:0,sc:0,dead:0,at:now};}
function reduce(G,from,a){var r=reduce0(G,from,a);if(r!==false)G.hn=Date.now();return r;}
function reduce0(G,from,a){
  var host=from===G.host,i,g=G.g,now=Date.now(),p;
  switch(a.t){
    case "hello":
      for(i=0;i<G.players.length;i++) if(G.players[i].id===from){ if(G.phase==="lobby"){G.players[i].name=clean(a.name);G.players[i].u=uidOk(a.u);} return true; }
      if(G.players.length>=MAXP) return false;
      if(G.phase==="play"&&a.late&&g&&seatOf(G,from)<0){
        var np={id:from,name:clean(a.name),bot:0,u:uidOk(a.u)};G.players.push(np);g.P.push(newP(np,now));g.late=(g.late||0)+1;return true;
      }
      if(G.phase!=="lobby") return false;
      G.players.push({id:from,name:clean(a.name),bot:0,u:uidOk(a.u)}); return true;
    case "leave":
      if(G.phase!=="lobby") return false;
      G.players=G.players.filter(function(p){return p.id!==from;}); return true;
    case "opts":
      if(!host||G.phase!=="lobby") return false;
      if(typeof a.pub==="boolean") G.pub=a.pub;
      if(typeof a.ta==="boolean"){G.opts=G.opts||{};G.opts.ta=a.ta;}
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
      G.g={seed:a.seed,t0:now,ta:G.opts&&G.opts.ta?1:0,P:G.players.map(function(p){return newP(p,now);}),over:0,rk:null};
      G.phase="play";absent={};botR={};
      return true;
    case "pos":                                    /* 달리는 중 위치(자주 옴): 판에 적어 두고 묶어서 알림(tick) */
      if(G.phase!=="play"||a.gid!==G.gid) return false;
      i=seatOf(G,from);if(i<0) return false;p=g.P[i];if(p.dead||p.bot) return false;
      p.x=+a.x||0;p.y=+a.y||0;p.vx=+a.vx||0;p.a=+a.a||0;p.hp=a.hp|0;p.sd=a.sd|0;p.sc=Math.max(0,a.sc|0);p.at=now;p.pk=a.pk?1:0;p.tl=Math.max(0,Math.min(99,a.tl|0));delete absent[from];
      dirty=true;return false;
    case "fin":                                    /* 끝: 입력 기록을 처음부터 다시 달려 보고 점수를 정함 */
      if(G.phase!=="play"||a.gid!==G.gid) return false;
      i=seatOf(G,from);if(i<0) return false;p=g.P[i];if(p.dead||p.bot) return false;
      if(typeof a.L!=="string"||a.L.length>60000) return false;
      var R=RN.replay(g.seed,a.L,null,g.ta);
      if(R&&R.dead){p.x=R.best;p.y=R.y;p.sd=R.sd;p.sc=RN.score(R);p.hp=0;}
      else{p.bad=1;p.sc=Math.min(p.sc,0);}       /* 다시 달려 볼 수 없는 기록은 0점 */
      p.dead=1;p.at=now;return true;
    case "again":
      if(!host||G.phase!=="over") return false;
      G.phase="lobby"; G.g=null; return true;
  }
  return false;
}
/* 봇: 방장 기기에서 같은 코스를 실제로 달려 봄(시간만큼 걸음을 진행) */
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
  for(i=0;i<g.P.length;i++){p=g.P[i];if(!p.bot||p.dead)continue;
    var k=G.gid+":"+p.id,b=botR[k];
    if(!b){b=botR[k]={R:RN.newRun(g.seed,g.ta),f:0};b.R.id="b"+i;}
    var want=Math.floor((now-p.j)/1000*60),R=b.R,n=0;
    while(R.f<want&&!R.dead&&n++<400){if(R.ch){RN.choose(R,RN.botPick(R,Math.random));continue;}RN.step(R,RN.bot(R,p.bot,Math.random));}
    p.x=R.x;p.y=R.y;p.vx=R.vx;p.a=R.gnd?Math.atan(R.c.dy(R.x)):Math.atan2(R.vy,R.vx)*.8;p.hp=R.hp;p.sd=R.sd;p.sc=RN.score(R);p.at=now;p.tl=R.ta?Math.round(R.tl/60):0;
    if(R.dead){p.dead=1;p.x=R.best;}
    ch=true;
  }
  var alive=0,hum=0;
  for(i=0;i<g.P.length;i++){p=g.P[i];if(p.dead)continue;
    if(!p.bot){var here=ctx.solo||ctx.present[p.id];
      if(here) delete absent[p.id]; else if(!absent[p.id]) absent[p.id]=now;
      if(!here&&now-absent[p.id]>ABS){p.dead=1;p.gone=1;ch=true;continue;}}
    alive++;if(!p.bot)hum++;
  }
  /* 사람이 모두 끝나면 봇을 기다리지 않고 끝. 봇은 남은 달리기를 그 자리에서 끝까지 계산해 마지막 점수로(결과에 '달리는 중'이 남지 않게) */
  var anyHum=g.P.some(function(q){return !q.bot;});
  if(!alive||(anyHum&&!hum)){
    for(i=0;i<g.P.length;i++){p=g.P[i];if(!p.bot||p.dead)continue;var bb=botR[G.gid+":"+p.id];if(!bb)continue;var RR=bb.R;
      while(!RR.dead){if(RR.ch){RN.choose(RR,RN.botPick(RR,Math.random));continue;}RN.step(RR,RN.bot(RR,p.bot,Math.random));}
      p.x=RR.best;p.hp=RR.hp;p.sd=RR.sd;p.sc=RN.score(RR);p.dead=1;}
    g.over=1;g.stop=now;g.rk=ranks(g.P);G.phase="over";ch=true;}
  if(dirty){dirty=false;ch=true;}
  return ch;
}
function ranks(P){var ord=P.map(function(p,i){return i;}).sort(function(a,b){return P[b].sc-P[a].sc||P[b].x-P[a].x;}),rk=[];
  ord.forEach(function(i,k){rk[i]=k>0&&P[ord[k-1]].sc===P[i].sc?rk[ord[k-1]]:k+1;});return rk;}
function newRoomState(){return {v:1,host:me,code:"",pub:true,phase:"lobby",opts:{},players:[{id:me,name:myName(),bot:0,u:acct?acct.uid:null}],g:null,bn:0};}

/* ───── 들어가기·나가기 ───── */
function makeRoom(){
  store("g3-name",myName());
  var late=lateJoin;lateJoin=false;
  return new N.Room({game:"hills",cid:me,name:myName(),late:late,uid:function(){return acct?acct.uid:null;},reduce:reduce,tick:tick,
    onState:function(g){if(G!==g&&g&&g.hn)skew=g.hn-Date.now();G=g;paint();},
    onChat:function(p){window.G3CHAT.onRoomMsg(p);},
    onError:function(m){say(m);leave();}});
}
var skew=0;
function hnow(){return Date.now()+skew;}
function lateOk(){return !!(G&&!G.solo&&G.phase==="play"&&G.g&&G.players.length<MAXP);}
function joinLate(){
  if(!room||!G||myPi()>=0||!lateOk()) return;
  room.o.late=true;lateWant=true;sayHold("중간 참가하는 중… 같은 코스를 처음부터 달려요.");room.sit();
}
function stopWatch(){if(watch){watch.close();watch=null;}}
function locked(){if(window.G3PVLOCK){say("미리보기는 관리자 계정으로 로그인해야 열립니다.");return true;}return false;}
function startSolo(){
  if(locked()) return;
  stopWatch();room=makeRoom();var s=newRoomState();s.pub=false;s.solo=true;s.opts={ta:!!solo.ta};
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
    $("home").hidden=true;lateWant=!!late;sayHold(late?"중간 참가하는 중… 같은 코스를 처음부터 달려요.":"방에 들어가는 중…");
  });
}
function leave(){
  if(room){room.leave();room=null;}
  window.G3CHAT.setRoom(null);
  G=null;overFor=null;sheetOpen=false;my=null;lateWant=false;unhold();$("modal").hidden=true;$("pick").hidden=true;
  if(location.hash) history.replaceState(null,"",location.pathname+location.search);
  HV.demo();myLook();
  paint();startWatch();
}
function startWatch(){
  if(NODB||watch) return;
  watch=N.watchRooms("hills",me,function(list){
    var el=$("rooms");
    if(!list.length){el.innerHTML='<p class="dim">지금 열려 있는 방이 없습니다.</p>';return;}
    el.innerHTML=list.slice(0,12).map(function(r){var n=+r.n||0,c=esc(r.code),lbl='<span>'+esc(r.name)+'의 방 · '+(r.st?"달리는 중":"기다리는 중")+'</span><span>'+n+'/'+MAXP+' ';
      if(!r.st) return '<div class="rmRow"><button class="btn sm" data-code="'+c+'">'+lbl+'들어가기</span></button><button class="btn sm ghost rmW" data-code="'+c+'" data-w="1">관전</button></div>';
      if(n>=MAXP) return '<button class="btn sm" data-code="'+c+'" data-w="1">'+lbl+'관전</span></button>';
      return '<div class="rmRow"><button class="btn sm" data-code="'+c+'" data-late="1">'+lbl+'중간 참가</span></button><button class="btn sm ghost rmW" data-code="'+c+'" data-w="1">관전</button></div>';}).join("");
  });
}

/* ───── 내 달리기(내 기기에서 바로) ───── */
var my=null,hold=false,acc=0,lastPos=0,hintT=0;
function myPi(){return seatOf(G,me);}
function ensureMine(){
  var mine=myPi();if(mine<0||!G.g){my=null;return;}
  if(my&&my.gid===G.gid) return;
  var g=G.g,P=g.P[mine],R=RN.newRun(g.seed,g.ta);R.id="me";
  my={gid:G.gid,R:R,tg:[],lastF:0,ch:"",hold:false,pickAt:0,sent:false,dead:!!P.dead,best0:+store(BK("hl-best"))||0,newBest:false};
  hold=false;acc=0;hintT=Date.now();
  if(P.dead){my.R.dead=1;}
}
function setHold(h){hold=!!h;}   /* 실제 기록은 다음 걸음 앞에서(frame) */
function logStr(){return my.tg.join(".")+"|"+my.ch;}
/* 3D 가 매 장마다 부름: 고정 걸음으로 진행하고 그릴 것을 돌려줌 */
function frame(dt){
  if(!G||!G.g) return null;
  if(DBG&&window.__hlPause){if(my&&my.R.ch&&!my.pickAt){my.pickAt=Date.now();showPick();}paintHud();return viewState();}   /* 설명서 그림 찍을 때 멈춤(?debug 에서만) */
  if(my&&!my.R.dead&&G.phase==="play"){
    var R=my.R;
    if(R.ch){if(!my.pickAt){my.pickAt=Date.now();showPick();}
      else if(!G.solo&&Date.now()-my.pickAt>PICKWAIT)pickUp(0);}
    else{
      /* 누름 상태가 바뀐 걸음과 실제 걸음이 같도록, 바뀐 것은 다음 걸음 앞에서 적음 */
      if(my.hold!==hold){my.tg.push((R.f-my.lastF).toString(36));my.lastF=R.f;my.hold=hold;}
      acc+=dt;var n=0;
      while(acc>=RN.DT&&n<6&&!R.dead&&!R.ch){acc-=RN.DT;n++;RN.step(R,my.hold);events(R);}
      if(n>=6)acc=0;
      if(R.dead)finish();
    }
    var now=Date.now();
    if(room&&now-lastPos>(G.solo?1000:400)){lastPos=now;sendPos();}
  }
  paintHud();
  return viewState();
}
function events(R){
  R.ev.forEach(function(e){
    if(e==="jump")SND.sfx("hlhop");
    else if(e==="land")SND.sfx("hlland");
    else if(e==="good"){SND.sfx("hlgood");floatTxt("사뿐 착지!","good");}
    else if(e==="thud")SND.sfx("hlland");
    else if(e==="hit"){SND.sfx("hlhit");floatTxt("아야! 체력 -1","bad");if(navigator.vibrate)try{navigator.vibrate(30);}catch(_){}}
    else if(e==="block"){SND.sfx("hlblock");floatTxt("방패 껍질이 막았어요","good");}
    else if(e==="seed"){SND.sfx("hlfish");if(R.ta)tlBump();}
    else if(e==="heal"){SND.sfx("hlheal");floatTxt("따뜻한 코코아! 체력 +1","good");}
    else if(e==="offer"){SND.sfx("hlpick");}
  });
}
function sendPos(){
  if(!my||!room||!G||G.phase!=="play") return;
  var R=my.R;
  room.act({t:"pos",gid:my.gid,x:+R.x.toFixed(2),y:+R.y.toFixed(2),vx:+R.vx.toFixed(2),a:+(R.gnd?Math.atan(R.c.dy(R.x)):Math.atan2(R.vy,R.vx)*.8).toFixed(2),hp:R.hp,sd:R.sd,sc:RN.score(R),pk:R.ch?1:0,tl:R.ta?Math.round(R.tl/60):0});
}
function finish(){
  if(!my||my.sent) return;my.sent=true;
  var R=my.R,sc=RN.score(R);
  SND.sfx("hlend");
  if(sc>my.best0){store(BK("hl-best"),String(sc));store(BK("hl-bestm"),String(Math.floor(R.best)));my.newBest=my.best0>0;}
  toast((my.newBest?"새 최고 기록! ":R.ta?"해가 졌어요! ":"배달 끝! ")+fmt(R.best)+"m · "+fmt(sc)+"점",my.newBest?"good":"");
  $("pick").hidden=true;
  if(room)room.act({t:"fin",gid:my.gid,L:logStr()});
}
/* 강화 고르기 */
function showPick(){
  var R=my.R;if(!R.ch) return;
  $("pkTitle").textContent=Math.floor(R.x/RN.UPG_EVERY)*RN.UPG_EVERY+"m 배달 완료! 강화 하나를 골라요";
  $("pkList").innerHTML=R.ch.map(function(k,i){var u=RN.UPG[k],lv=R.up[k]||0;return '<button class="pkC" data-i="'+i+'">'+(HAS?'<img class="pkI" src="'+HAS+'icon/'+k+'.webp'+HAV+'" alt="" onerror="this.remove()">':'')+'<b>'+u.n+(lv?' <small>Lv'+(lv+1)+'</small>':"")+'</b><span>'+u.d+'</span><kbd>'+(i+1)+'</kbd></button>';}).join("");
  $("pkNote").textContent=G.solo?"고르는 동안은 멈춰 있어요":"고르는 동안 내 달리기만 멈춰요 · 12초 지나면 첫째 것으로";
  $("pick").hidden=false;
}
function pickUp(i){
  if(!my||!my.R.ch) return;
  var k=my.R.ch[i];if(!RN.choose(my.R,i)) return;
  my.ch+=String(i);my.pickAt=0;$("pick").hidden=true;SND.sfx("hlpick");floatTxt(RN.UPG[k].n,"good");
  acc=0;
}

/* 보는 화면: 내가 달리면 나, 끝났거나 관전이면 지금 1등(살아 있는 사람)의 위치를 따라감 */
var watchC=null,watchSeat=-1,ghostSm={};
function viewState(){
  var g=G.g,mine=myPi(),now=hnow(),gh=[],i;
  for(i=0;i<g.P.length;i++){var p=g.P[i];if(i===mine||p.dead)continue;
    var age=Math.min(.6,Math.max(0,(now-p.at)/1000)),gx=p.x+(p.pk?0:p.vx*age);
    var s=ghostSm[p.id]||(ghostSm[p.id]={x:gx,y:p.y});s.x+=(gx-s.x)*.25;s.y+=(p.y-s.y)*.25;if(Math.abs(gx-s.x)>20){s.x=gx;s.y=p.y;}
    gh.push({x:s.x,y:s.y,a:p.a,name:p.name,c:SEATC[i%8]});}
  if(my&&!my.R.dead) return {R:my.R,C:my.R.c,hold:my.hold,gh:gh,day:my.R.ta?my.R.tl/(RN.TA0*60):null};
  /* 따라갈 사람 */
  var best=-1;for(i=0;i<g.P.length;i++){if(g.P[i].dead||i===mine)continue;if(best<0||g.P[i].x>g.P[best].x)best=i;}
  if(best<0){if(my)return {R:my.R,C:my.R.c,hold:false,gh:gh,day:my.R.ta?0:null};best=0;}
  watchSeat=best;
  if(!watchC||watchC.seed!==g.seed||watchC.ta!==(g.ta?1:0)){watchC=new RN.Course(g.seed,g.ta);}
  var w=g.P[best],sm=ghostSm[w.id]||{x:w.x,y:w.y};
  var fake={x:sm.x,y:sm.y,vx:Math.max(8,w.vx),vy:0,gnd:Math.abs(sm.y-watchC.y(Math.max(0,sm.x)))<.2,inv:0,dead:0,id:"w"+best,c:watchC};
  return {R:fake,C:watchC,hold:false,gh:gh.filter(function(q){return q.name!==w.name;}),day:g.ta?(w.tl||0)/RN.TA0:null};
}

/* ───── 그리기 ───── */
function show(id){["home","room","play","look"].forEach(function(k){$(k).hidden=k!==id;});document.body.classList.toggle("playing",id==="play");document.body.classList.toggle("looking",id==="look");}
function paint(){
  if(!G){if($("look").hidden)show("home");return;}
  if(holdMsg&&(myPi()>=0||G.phase==="lobby"||!lateWant)){unhold();lateWant=false;}
  if(room&&room.isHost()&&!G.solo){var hp=G.players.filter(function(p){return p.id===G.host;})[0]||G.players[0]||{};room.advertise(G.pub&&G.phase!=="over"?{code:G.code,name:hp.name||"",n:G.players.length,st:G.phase==="lobby"?0:1,lj:lateOk()?1:0}:null);}
  if(G.phase==="lobby"){show("room");paintRoom();$("modal").hidden=true;$("pick").hidden=true;overFor=null;sheetOpen=false;my=null;HV.demo();return;}
  show("play");ensureMine();HV.play(frame);
  paintChips();
  if(G.phase==="over"&&overFor!==G.gid){overFor=G.gid;srvSave();$("pick").hidden=true;setTimeout(function(){if(G&&G.phase==="over")openSheet(true);},1200);SND.sfx("over");}
  else if(sheetOpen) openSheet(G.phase==="over");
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
  var ta=!!(G.opts&&G.opts.ta),om=$("oMode");Array.prototype.forEach.call(om.children,function(b){b.classList.toggle("on",+b.dataset.v===(ta?1:0));b.disabled=!host;});
  $("oDesc").textContent="모두 같은 눈 언덕 코스를 각자 달려요. 서로 부딪히지 않고, 다른 사람은 반투명 썰매로 보여요. "+(ta?"타임어택: 장애물 없이 30초로 시작하고, 별사탕을 먹어야만 시간이 늘어요. 시간이 다 되면(밤이 되면) 그 사람의 배달은 끝":"체력이 다 떨어지면 그 사람의 배달은 끝")+", 모두 끝나면 점수(거리 + 별사탕)가 높은 순이에요. 달리는 중에도 들어와 처음부터 달릴 수 있어요(최대 8명).";
  $("rInfo").textContent=host?(n<2?"혼자서도 시작할 수 있어요. 봇을 넣거나 친구를 불러 보세요.":""):"방장이 시작하기를 기다리는 중입니다.";
  $("bStart").hidden=!host;
}
function paintChips(){
  var g=G.g,mine=myPi(),rk=g.rk||ranks(g.P);
  $("hChips").innerHTML=g.P.map(function(p,i){
    var tl=i===mine&&my&&my.R.ta?Math.ceil(my.R.tl/60):p.tl|0;
    var st=p.dead?(p.gone?"자리 비움 · ":"끝 · ")+fmt(p.x)+"m":fmt(p.x)+"m · "+(g.ta?"⏱"+tl+"초":"❤"+p.hp);
    return '<div class="chip'+(i===mine?" me":"")+(p.dead?" done":"")+'" style="--c:'+SEATC[i%8]+'"><span class="n">'+(G.phase==="over"?rk[i]+". ":"")+dnm(p.name,p.id)+'</span><span class="st">'+st+'</span></div>';
  }).join("");
  $("hChips").hidden=g.P.length<2;
}
var hudKey="",chipT=0;
function paintHud(){
  if(!G||!G.g) return;
  var g=G.g,mine=myPi(),R=my&&my.R,now=Date.now();
  if(now-chipT>500){chipT=now;paintChips();}
  /* MAX: 다른 사람 중 1등(점수), 내가 넘으면 나. 혼자면 이 기기의 내 최고 기록 */
  var lead=null,i;
  for(i=0;i<g.P.length;i++){if(i===mine)continue;if(!lead||g.P[i].sc>lead.sc)lead=g.P[i];}
  var mySc=R?RN.score(R):0,myM=R?R.best:0,mx;
  if(lead&&lead.sc>mySc) mx='<b>MAX</b> '+fmt(lead.x)+'m · '+fmt(lead.sc)+'점 <span class="dim">'+dnm(lead.name,lead.id)+'</span>';
  else if(!lead&&my&&my.best0>mySc) mx='<b>MAX</b> '+fmt(+store(BK("hl-bestm"))||0)+'m · '+fmt(my.best0)+'점 <span class="dim">내 최고</span>';
  else if(R) mx='<b class="mine">MAX</b> <span class="mine">'+fmt(myM)+'m · '+fmt(mySc)+'점</span> <span class="dim">나</span>';
  else mx=lead?'<b>MAX</b> '+fmt(lead.x)+'m · '+fmt(lead.sc)+'점 <span class="dim">'+dnm(lead.name,lead.id)+'</span>':"";
  var me_="";
  if(R){var hearts="";for(i=0;i<R.mhp;i++)hearts+='<i class="ht'+(i<R.hp?"":" off")+'"></i>';
    var ups=Object.keys(R.up).map(function(k){return '<span class="up" title="'+esc(RN.UPG[k].d)+'">'+RN.UPG[k].n+(R.up[k]>1?" "+R.up[k]:"")+'</span>';}).join("");
    var tl=R.ta?R.tl/60:0,tlh=R.ta?'<div class="tl'+(tl<10?" low":"")+(tlUp>Date.now()?" up":"")+'" title="남은 시간 · 별사탕을 먹으면 늘어나요">⏱ '+(tl<10?tl.toFixed(1):Math.ceil(tl))+'<small>초</small></div>':"";
    me_=(R.ta?tlh:'<div class="hearts">'+hearts+(R.shield?'<i class="sh" title="방패 껍질"></i>':"")+'</div>')+'<div class="dist">'+fmt(R.x)+'<small>m</small></div><div class="fish">⭐ '+R.sd+'</div><div class="ups">'+ups+'</div>';}
  else me_='<div class="dist dim">'+(mine<0?"관전 중":"")+'</div>';
  var k=mx+"|"+me_;
  if(k!==hudKey){hudKey=k;$("hMax").innerHTML=mx;$("hMe").innerHTML=me_;}
  var ft;
  if(G.phase==="over") ft="배달이 모두 끝났어요";
  else if(mine<0) ft=lateOk()?'관전 중 · 1등을 따라가요 <button class="btn sm pri" id="bLate">중간 참가</button>':"관전 중 · 1등을 따라가요";
  else if(R&&R.dead) ft="내 배달은 끝! "+(g.P.some(function(p){return !p.dead;})?"다른 썰매를 따라가며 기다리는 중":"");
  else ft=now-hintT<7000?(R&&R.ta?"타임어택 · 별사탕을 먹으면 시간이 늘어요. 해가 지고 밤이 되면 끝!":"화면을 꾹 누르면 몸을 웅크려 빨리 떨어져요 · 내리막에서 누르고, 오르막에서 떼요"):"";
  var el=$("fTurn");if(el._h!==ft){el._h=ft;el.innerHTML=ft;el.classList.toggle("hint",!!ft&&!!R&&!R.dead&&mine>=0);}
}
var tlUp=0;function tlBump(){tlUp=Date.now()+350;}
function floatTxt(t,cls){var el=$("pop");el.textContent=t;el.className="on "+(cls||"");clearTimeout(el._t);el._t=setTimeout(function(){el.className="";},1100);}
function toast(t,cls){var el=$("toast");el.textContent=t;el.className="on "+(cls||"");clearTimeout(toastT);toastT=setTimeout(function(){el.className="";},2600);}
function sheetHTML(){
  var g=G.g,mine=myPi(),rk=g.rk||ranks(g.P),ord=g.P.map(function(p,i){return i;}).sort(function(a,b){return rk[a]-rk[b]||a-b;});
  return '<div class="sheetwrap"><table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>거리</th><th>별사탕</th><th>점수</th></tr></thead><tbody>'+ord.map(function(i){
    var p=g.P[i];
    return '<tr'+(i===mine?' class="me"':'')+'><td class="num">'+rk[i]+'</td><td class="nm"><span style="color:'+SEATC[i%8]+'">●</span> '+dnm(p.name,p.id,1)+(p.bot?' <small class="dim">봇</small>':"")+(p.dead?"":' <small class="dim">달리는 중</small>')+'</td><td class="num">'+fmt(p.x)+'m</td><td class="num">'+(p.sd||0)+'</td><td class="big">'+fmt(p.sc)+'</td></tr>';
  }).join("")+'</tbody></table></div><p class="dim" style="margin-top:6px">점수 = 간 거리(m) + 별사탕 하나에 10점. 모두 같은 코스를 달려요.</p>';
}
function openSheet(final){
  sheetOpen=true;
  var g=G.g,rk=g.rk||ranks(g.P),w=g.P.filter(function(p,i){return rk[i]===1;}).map(function(p){return p.name;});
  $("mTitle").textContent=(g.ta?"타임어택 ":"")+(final?(g.P.length>1?"결과 · 1등 "+w.join(", "):"결과"):"지금 순위");
  $("mBody").innerHTML=sheetHTML()+(final&&my&&my.newBest?'<p class="good" style="margin-top:6px">내 최고 기록 갱신! 다음엔 이 점수를 넘어 보세요.</p>':"");
  var b="";
  if(final){
    b+=G.host===me?'<button class="btn pri" id="mAgain">'+(G.solo?"다시 달리기":"한 판 더")+'</button>':'<p class="dim" style="flex:1 1 100%">방장이 다시 시작하기를 기다리는 중입니다.</p>';
    b+='<button class="btn ghost" id="mLeave">나가기</button><button class="btn ghost" id="mClose">판 보기</button>';
  }else b='<button class="btn" id="mClose">닫기</button>';
  $("mBtns").innerHTML=b;$("modal").hidden=false;
}
function hostStart(){
  var rm=room;if(!rm||!G) return;
  var b=new Uint32Array(1);try{crypto.getRandomValues(b);}catch(e){b[0]=Math.floor(Math.random()*4294967296);}
  rm.act({t:"start",seed:1+b[0]%99999});
}

/* ───── 서버 기록: 판이 끝나면(방장이 입력 기록을 다시 달려 본 뒤) 로그인한 사람마다 한 줄(_sql/hills/g3-23) ───── */
function rpc(n,a){return N.sb().then(function(c){return c.rpc(n,a);}).then(function(r){if(r.error)throw r.error;return r.data;});}
function dprep(a){return window.G3DECO&&window.G3DECO.prep&&Array.isArray(a)?window.G3DECO.prep(a.map(function(r){return r.user_id;})).then(function(){return a;}):a;}
function rkn(r){var D=window.G3DECO;return D&&r.user_id?D.nameHTML(r.name,r.user_id):esc(r.name);}
var savedFor=null;
/* 로그인하면 "내 최고"는 계정 기록(서버) 기준: 서버 최고가 이 기기보다 높으면 이 기기 값을 올려 둠.
   혼자 달리기(봇 없이 혼자, mode a1)는 끝이 정해져 있지 않음: 서버가 내 최고 점수를 넘었는지로 등수(1 갱신 / 2)를 정함(_sql/hills/g3-24) */
function syncBest(ta){
  if(NODB||!acct) return;
  if(ta==null){syncBest(false);syncBest(true);return;}
  rpc("g3hl_my_best",ta?{p_ta:true}:{}).then(function(a){var r=a&&a[0];if(!r)return;
    if(+r.best>(+store(BK("hl-best",ta))||0)){store(BK("hl-best",ta),String(+r.best));store(BK("hl-bestm",ta),String(+r.dist));}
    if(my&&!my.sent&&!!my.R.ta===ta&&+r.best>my.best0)my.best0=+r.best;},function(){});
}
function srvSave(){
  if(NODB||!acct||!G||!G.g||!my||!my.sent||my.gid!==G.gid||savedFor===G.gid) return;
  var g=G.g,mine=myPi();if(mine<0) return;
  var p=g.P[mine],R=my.R;if(p.bad||!R||!R.dead) return;
  savedFor=G.gid;
  var rk=g.rk||ranks(g.P),n=0,lv=0,d=Math.floor(R.best);
  g.P.forEach(function(q){if(q.bot)lv=lv?Math.min(lv,q.bot):q.bot;else n++;});
  var a={p_game:"hills",p_mode:(g.ta?"t":"")+(g.P.length===1?"a1":(G.solo?"s":"r")+Math.min(8,Math.max(1,n))),p_key:("hl-"+(G.code||"solo")+"-"+G.gid).slice(0,60),
    p_level:lv===1?"easy":lv===3?"hard":"normal",p_bots:Math.max(1,Math.min(7,g.P.length-1)),
    p_rank:g.P.length>1?rk[mine]:(RN.score(R)>my.best0?1:2),p_score:RN.score(R),
    p_stat:{d:d,s:R.sd,t:Math.min(605,Math.ceil(R.f/60)),n:Math.min(8,Math.max(1,n))}};
  function go(k){rpc("g3_practice_add",a).then(function(){syncBest(!!g.ta);
      return rpc("g3hl_claim",{}).then(function(x){if(x&&x.length) say("업적 달성: "+x.map(function(y){return y.name+" (+"+y.points+"P)";}).join(", "));},function(){})
        .then(function(){return rpc("claim_level_rewards",{});}).then(function(l){if(l&&l.length) say("레벨 보상: "+l.map(function(x){return x.name;}).join(", "));},function(){});
    },function(e){if(!k&&/too fast/.test(String(e&&e.message||e))) setTimeout(function(){go(1);},31000);});}
  go(0);
}

/* ───── 기록 화면: 높은 점수 순위(기간별) · 내 전적 · 이 기기 최고 ───── */
var recTab="best",recPer="week",recTA=false;
var PERN={day:"오늘",week:"이번 주",month:"이번 달",all:"전체"};
function recOpen(){
  sheetOpen=false;$("mTitle").textContent="눈썰매 배달 기록";
  $("mBody").innerHTML='<div class="seg" id="recTabs">'+[["best","높은 점수 순"],["hist","내 전적"],["ach","업적"],["dev","내 최고"]].map(function(t){return '<button data-tab="'+t[0]+'"'+(recTab===t[0]?' class="on"':'')+'>'+t[1]+'</button>';}).join("")+'</div>'+
    '<div class="seg" id="recPer" style="margin-top:6px"'+(recTab==="best"?"":" hidden")+'>'+Object.keys(PERN).map(function(k){return '<button data-per="'+k+'"'+(recPer===k?' class="on"':'')+'>'+PERN[k]+'</button>';}).join("")+'</div><div class="seg" id="recMd" style="margin-top:6px"'+(recTab==="best"||recTab==="dev"?"":" hidden")+'><button data-md="0"'+(recTA?"":' class="on"')+'>끝없이 달리기</button><button data-md="1"'+(recTA?' class="on"':"")+'>타임어택</button></div><div id="recBox" class="sheetwrap" style="margin-top:8px;min-height:120px"><p class="dim">불러오는 중…</p></div>';
  $("mBtns").innerHTML='<button class="btn" id="mClose">닫기</button>';$("modal").hidden=false;
  var tab=recTab,per=recPer,ta=recTA,box=$("recBox");
  function put(h){if(recTab===tab&&recPer===per&&recTA===ta&&$("recBox")===box)box.innerHTML=h;}
  function none(t){put('<p class="dim">'+t+'</p>');}
  function fail(){none("기록을 불러오지 못했습니다. (인터넷 문제일 수 있어요)");}
  if(tab==="dev"){var bs=+store(BK("hl-best",ta))||0,bm=+store(BK("hl-bestm",ta))||0;
    return put('<table class="sheet"><tbody><tr><td>내 최고 점수</td><td class="big">'+(bs?fmt(bs)+"점":"-")+'</td></tr><tr><td>그때 간 거리</td><td class="num">'+(bs?fmt(bm)+"m":"-")+'</td></tr></tbody></table><p class="dim" style="margin-top:8px">'+(ta?"타임어택 기록이에요. 별사탕을 많이 먹어 밤을 늦출수록 멀리 가요.":"혼자 달리기는 정해진 끝이 없어요. 이 점수를 넘으면 새 최고 기록이 돼요.")+''+(acct?" 로그인한 계정 기록 기준이에요.":" 로그인하지 않으면 이 기기에만 남아요.")+'</p>');}
  if(NODB){none("서버를 쓰지 않는 시험 주소입니다.");return;}
  if(tab==="hist"&&!acct){none("로그인하면 내 전적이 남습니다.");return;}
  if(tab==="best") rpc("g3hl_best_board",ta?{p_period:per,p_ta:true}:{p_period:per}).then(dprep).then(function(a){
    if(!a||!a.length) return none("아직 기록이 없습니다. 로그인하고 달리면 순위에 들어가요.");
    put('<table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>최고 점수</th><th>가장 멀리</th><th>판 수</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm">'+rkn(r)+'</td><td class="big">'+fmt(r.best)+'</td><td class="num">'+fmt(r.dist)+'m</td><td class="num">'+r.games+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else if(tab==="ach") N.sb().then(function(c){
    return Promise.all([c.from("achievements").select("id,name,descr,hidden,points,sort").eq("game","hills").order("sort"),
      acct?c.from("user_achievements").select("ach_id").eq("user_id",acct.uid):Promise.resolve({data:[]})]);
  }).then(function(r){
    if(r[0].error) return fail();
    var a=r[0].data||[],got={};(r[1].data||[]).forEach(function(x){got[x.ach_id]=1;});
    if(!a.length) return none("업적이 아직 준비 중입니다.");
    put((acct?"":'<p class="dim">로그인하면 업적을 받을 수 있습니다.</p>')+'<table class="sheet"><tbody>'+a.map(function(x){
      var hide=x.hidden&&!got[x.id];
      return '<tr'+(got[x.id]?' class="me"':'')+'><td>'+(got[x.id]?"✔":"")+'</td><td class="nm" style="max-width:none;white-space:normal">'+esc(hide?"숨은 업적":x.name)+'<br><small class="dim" style="font-weight:400">'+esc(hide?"해내면 알 수 있어요":x.descr)+'</small></td><td class="num">'+x.points+'P</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else rpc("g3_my_history",{p_game:"hills",p_limit:30}).then(function(a){
    if(!a||!a.length) return none("아직 전적이 없습니다.");
    put('<table class="sheet"><thead><tr><th>날짜</th><th>종류</th><th>등수·갱신</th><th>거리</th><th>점수</th></tr></thead><tbody>'+a.map(function(r){
      var d=new Date(r.at),st=r.stat||{},m=String(r.mode||"");
      var tm=m.charAt(0)==="t";if(tm)m=m.slice(1);
      var a1=m==="a1",kind=(tm?"타임어택 · ":"")+(a1?"혼자 달리기":m.charAt(0)==="r"?"경주방":"봇과 달리기");
      return '<tr'+(a1&&+r.rank===1?' class="me"':'')+'><td class="num">'+(d.getMonth()+1)+"/"+d.getDate()+'</td><td>'+kind+'</td><td class="num">'+(a1?(+r.rank===1?"최고 갱신":"-"):(+r.rank)+"/"+(+r.players))+'</td><td class="num">'+fmt(+st.d||0)+'m</td><td class="big">'+fmt(+r.score||0)+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
}

/* ───── 상점(모자·가방·눈밭, 내 화면에만). 품목은 서버 items(hlhat·hlbag·hlfield, _sql/hills/g3-25), 포인트로 사고 g3_equip 에 장착.
   캐릭터(순록·펭귄)·기본·모자 없음은 품목 없이 누구나 고름(이 기기에 저장). ───── */
var CAT={char:{kind:"hlchar",list:Object.keys(HV.CHARS).map(function(k){return [k,HV.CHARS[k]];})},hat:{kind:"hlhat",list:Object.keys(HV.HATS).map(function(k){return [k,HV.HATS[k][0]];})},
  bag:{kind:"hlbag",list:Object.keys(HV.BAGS).map(function(k){return [k,HV.BAGS[k][0]];})},
  field:{kind:"hlfield",list:Object.keys(HV.FIELDS).map(function(k){return [k,HV.FIELDS[k].n];})}};
var BASEL={char:"deer",hat:"classic",bag:"classic",field:"classic"};
var SHOP={tab:"char",sel:{},by:{},owned:{},bal:null,busy:false,arm:null,eq:Object.assign({},BASEL,JSON.parse(store("hl-look")||"{}"))};
function known(t,k){return CAT[t].list.some(function(x){return x[0]===k;});}
function apply(o){HV.setChar(o.char);HV.setLook(o.hat,o.bag);HV.setField(o.field);}
function myLook(){apply(SHOP.eq);}
var HAS=/[?&]noassets/.test(location.search)?"":"../assets/hills/",HAV="?v=1220-hla";   /* 캐릭터 얼굴 그림(assets/hills/face), 못 받으면 색 동그라미 */
function swatch(t,k){if(t==="char")return (HAS?"url("+HAS+"face/"+k+".webp"+HAV+") center/cover,":"")+(k==="deer"?"radial-gradient(circle at 40% 40%,#c08a58 0 30%,#9a6a42 31% 60%,#b8323a 61%)":"radial-gradient(circle at 40% 40%,#f7f7f2 0 30%,#1f2b45 31%)");if(t==="hat")return k==="none"?"repeating-linear-gradient(45deg,#334 0 4px,#445 4px 8px)":HV.HATS[k][1];if(t==="bag")return HV.BAGS[k][1];var f=HV.FIELDS[k];return "linear-gradient("+f.sky[0]+","+f.sky[2]+" 55%,"+f.snow+" 56%,"+f.ice[0]+")";}
var FREE={classic:1,none:1};
var ACHN={hl_5k:"업적 ‘5km 배달’",hl_race1:"업적 ‘경주 우승’"};
function saveLook(){store("hl-look",JSON.stringify(SHOP.eq));}
function shopLoad(){
  if(NODB) return Promise.resolve();
  return N.sb().then(function(c){
    var jobs=[c.from("items").select("id,kind,name,price,data").in("kind",["hlhat","hlbag","hlfield"])];
    if(acct) jobs.push(rpc("g3_claim_items",{}).then(null,function(){}).then(function(){return rpc("claim_level_rewards",{}).then(null,function(){});})
      .then(function(){return Promise.all([c.from("owned").select("item_id").eq("user_id",acct.uid),rpc("my_points",{}).then(null,function(){return null;}),myLookLoad()]);}));
    return Promise.all(jobs);
  }).then(function(r){
    SHOP.by={};((r[0]&&r[0].data)||[]).forEach(function(it){var t=SLOTT[it.kind],k=it.data&&it.data.k;if(t&&known(t,k))SHOP.by[t+":"+k]=it;});
    if(r[1]){SHOP.owned={};((r[1][0]&&r[1][0].data)||[]).forEach(function(o){SHOP.owned[o.item_id]=true;});
      var pt=r[1][1];SHOP.bal=pt&&typeof pt.balance==="number"?pt.balance:null;}
  },function(){});
}
var SLOTT={hlhat:"hat",hlbag:"bag",hlfield:"field"};
/* 로그인하면 장착은 서버(g3_equip) 기준. 서버에 없는 칸은 이 기기의 무료 값(기본·모자 없음)만 남김 */
function myLookLoad(){
  if(NODB||!acct) return Promise.resolve();
  return G3LOAD.wait(rpc("g3_looks",{ids:[acct.uid]}),5000).then(function(rows){
    var got={};(rows||[]).forEach(function(r){var t=SLOTT[r.slot],k=r.data&&r.data.k;if(t&&known(t,k))got[t]=k;});
    ["hat","bag","field"].forEach(function(t){SHOP.eq[t]=got[t]||(FREE[SHOP.eq[t]]?SHOP.eq[t]:"classic");});
    saveLook();if($("look").hidden)myLook();
  },function(){});
}
function shopState(t,k){
  var eq=SHOP.eq[t]===k;
  if(t==="char"||FREE[k]) return {st:eq?"eq":"own",txt:eq?"장착 중":k===BASEL[t]?"기본":"고르기",free:true};
  var it=SHOP.by[t+":"+k];
  if(!it) return {st:"none",txt:NODB?"시험 주소":"준비 중"};
  if(SHOP.owned[it.id]) return {st:eq?"eq":"own",txt:eq?"장착 중":"가진 것",it:it};
  var d=it.data||{};
  if(d.ach) return {st:"rew",txt:ACHN[d.ach]||"업적 보상",it:it};
  if(d.lv) return {st:"rew",txt:"레벨 "+d.lv+" 보상",it:it};
  return {st:"buy",txt:it.price+"P",it:it};
}
function lookPaint(){
  Array.prototype.forEach.call($("lkTabs").children,function(b){b.classList.toggle("on",b.dataset.t===SHOP.tab);});
  var t=SHOP.tab,sel=SHOP.sel[t],b=$("lkAct"),s=shopState(t,sel);
  $("lkList").innerHTML=CAT[t].list.map(function(it){var q=shopState(t,it[0]);
    return '<button data-k="'+it[0]+'" class="'+(sel===it[0]?"on ":"")+"s-"+q.st+'"><i style="background:'+swatch(t,it[0])+'"></i><span>'+it[1]+'</span><small>'+q.txt+'</small></button>';}).join("");
  $("lkBal").textContent=NODB?"시험 주소 · 입혀 보기만":!acct?"로그인하면 사고 장착할 수 있어요":SHOP.bal==null?"":"내 포인트 "+SHOP.bal.toLocaleString()+"P";
  b.hidden=false;var can=!SHOP.busy&&(s.free||(acct&&!NODB));
  if(s.st==="eq"){b.textContent="장착 중";b.disabled=true;}
  else if(s.st==="own"){b.textContent="장착";b.disabled=!can;}
  else if(s.st==="buy"){var short=SHOP.bal!=null&&SHOP.bal<s.it.price;b.textContent=!acct?"로그인하면 살 수 있어요":short?"포인트 부족 ("+s.it.price+"P)":SHOP.arm===s.it.id?"한 번 더 누르면 삽니다":"사기 "+s.it.price+"P";b.disabled=!can||short;}
  else{b.textContent=s.st==="rew"?s.txt:s.txt||"준비 중";b.disabled=true;}
}
function lookAct(){
  var t=SHOP.tab,k=SHOP.sel[t],s=k&&shopState(t,k);if(!s||SHOP.busy)return;
  if(s.st==="own"&&(s.free&&(!acct||NODB||t==="char"))){SHOP.eq[t]=k;saveLook();SND.sfx("click");lookPaint();return;}
  if(!acct||NODB) return;
  if(s.st==="buy"){
    if(SHOP.arm!==s.it.id){SHOP.arm=s.it.id;lookPaint();return;}
    SHOP.busy=true;SHOP.arm=null;lookPaint();
    rpc("buy_item",{item:s.it.id}).then(function(){SHOP.owned[s.it.id]=true;SND.sfx("hlgood");return rpc("my_points",{});})
      .then(function(pt){if(pt&&typeof pt.balance==="number")SHOP.bal=pt.balance;},function(e){say("사지 못했습니다. "+(e&&e.message||""));})
      .then(function(){SHOP.busy=false;lookPaint();});
  }else if(s.st==="own"){
    SHOP.busy=true;lookPaint();
    rpc("g3_equip_set",{p_slot:CAT[t].kind,p_item:s.free?null:s.it.id}).then(function(){SHOP.eq[t]=k;saveLook();SND.sfx("click");},function(e){say("장착하지 못했습니다. "+(e&&e.message||""));})
      .then(function(){SHOP.busy=false;lookPaint();});
  }
}
function lookOpen(){
  if(locked()||!HV.ready())return;
  SHOP.sel=Object.assign({},SHOP.eq);SHOP.arm=null;show("look");HV.demo();apply(SHOP.sel);lookPaint();
  shopLoad().then(function(){if(!$("look").hidden)lookPaint();});
}
function lookClose(){myLook();show("home");}

/* ───── 버튼·입력 ───── */
function sndLabel(){var t=SND.label();$("bSnd").textContent=t;$("bSnd0").textContent=t;}
function on(id,ev,f){$(id).addEventListener(ev,f);}
var MODED=["체력이 다 떨어질 때까지 달려요. 혼자 달리면 정해진 끝 없이 내 최고 기록을 넘는 게 목표예요.","장애물 없이 30초로 시작해요. 시간은 별사탕을 먹어야만 늘어나고, 해가 지고 밤이 되면 끝! 멀리 갈수록 별사탕 하나에 늘어나는 시간이 줄어요."];
function paintSolo(){var m=$("sM");if(m){Array.prototype.forEach.call(m.children,function(b){b.classList.toggle("on",+b.dataset.v===(solo.ta?1:0));});$("sMd").textContent=MODED[solo.ta?1:0]+" 봇을 넣으면 같은 코스를 달리는 유령 썰매와 겨뤄요.";}
  [["sN","n"],["sLv","lv"]].forEach(function(a){var s=$(a[0]);if(s)Array.prototype.forEach.call(s.children,function(b){b.classList.toggle("on",+b.dataset.v===solo[a[1]]);});});
  var w=$("sLvW");if(w)w.hidden=!solo.n;}
on("bSolo","click",function(){
  if(locked()) return;
  sheetOpen=false;$("mTitle").textContent="혼자 하기";
  $("mBody").innerHTML='<h2>모드</h2><div class="seg" id="sM"><button data-v="0">끝없이 달리기</button><button data-v="1">타임어택</button></div><p class="dim" id="sMd"></p>'+
    '<h2>봇 수</h2><div class="seg" id="sN">'+[0,1,3,5].map(function(n){return '<button data-v="'+n+'">'+(n?n+"명":"혼자")+'</button>';}).join("")+'</div>'+
    '<div id="sLvW"><h2>봇 수준</h2><div class="seg" id="sLv">'+[1,2,3].map(function(l){return '<button data-v="'+l+'">'+LVN[l]+'</button>';}).join("")+'</div></div>';
  paintSolo();
  $("mBtns").innerHTML='<button class="btn pri" id="mSolo">시작</button><button class="btn ghost" id="mClose">닫기</button>';$("modal").hidden=false;
});
on("bMake","click",startRoom);
on("bJoin","click",function(){joinRoom($("code").value);});
on("rooms","click",function(e){var b=e.target.closest("[data-code]");if(b){if(b.dataset.w==="1")N.wantWatch=1;joinRoom(b.dataset.code,b.dataset.late==="1");}});
on("bLeave","click",leave);
on("bQuit","click",function(){if(G&&G.phase==="play"&&my&&!my.R.dead&&!confirm("배달을 그만두고 나갈까요?"))return;leave();});
on("bStart","click",hostStart);
on("bBot","click",function(){room.act({t:"bot+"});});
on("rPlayers","click",function(e){var b=e.target.closest("[data-del]");if(b)room.act({t:"bot-",id:b.dataset.del});});
on("rPlayers","change",function(e){var s=e.target.closest("[data-bot]");if(s)room.act({t:"botlv",id:s.dataset.bot,lv:+s.value});});
on("oPub","change",function(e){room.act({t:"opts",pub:e.target.checked});});
on("oMode","click",function(e){var b=e.target.closest("[data-v]");if(b&&room&&G&&G.host===me)room.act({t:"opts",ta:b.dataset.v==="1"});});
on("bCopy","click",function(){
  var u=location.origin+location.pathname+location.search+"#"+G.code;
  if(navigator.clipboard) navigator.clipboard.writeText(u).then(function(){say("초대 링크를 복사했습니다.");},function(){say(u);}); else say(u);
});
on("bRec","click",recOpen);
on("fTurn","click",function(e){if(e.target.id==="bLate")joinLate();});
on("bLook","click",lookOpen);
on("lkBack","click",lookClose);
on("lkAct","click",lookAct);
$("lkTabs").addEventListener("click",function(e){var b=e.target.closest("button");if(b){SHOP.tab=b.dataset.t;lookPaint();}});
$("lkList").addEventListener("click",function(e){var b=e.target.closest("button");if(b){SHOP.sel[SHOP.tab]=b.dataset.k;SHOP.arm=null;apply(SHOP.sel);lookPaint();}});
on("mBody","click",function(e){
  var rb=e.target.closest("[data-tab],[data-per]");
  if(rb){if(rb.dataset.tab)recTab=rb.dataset.tab;else recPer=rb.dataset.per;recOpen();return;}
  var rm=e.target.closest("[data-md]");if(rm){recTA=rm.dataset.md==="1";recOpen();return;}
  var sm=e.target.closest("#sM [data-v]");
  if(sm){solo.ta=sm.dataset.v==="1";store("hl-ta",solo.ta?"1":"0");paintSolo();return;}
  var s=e.target.closest("#sN [data-v],#sLv [data-v]");
  if(s){var k=s.parentNode.id==="sN"?"n":"lv";solo[k]=+s.dataset.v;store("hl-"+(k==="n"?"bn":k),String(solo[k]));paintSolo();}
});
on("bSheet","click",function(){if(G&&G.g)openSheet(G.phase==="over");});
on("mBtns","click",function(e){
  var id=e.target.id;
  if(id==="mClose"){sheetOpen=false;$("modal").hidden=true;}
  else if(id==="mAgain"){room.act({t:"again"});if(G&&G.solo)setTimeout(function(){if(G&&G.phase==="lobby")hostStart();},50);}
  else if(id==="mLeave"){leave();}
  else if(id==="mSolo"){$("modal").hidden=true;startSolo();}
});
on("pkList","click",function(e){var b=e.target.closest("[data-i]");if(b)pickUp(+b.dataset.i);});
function sndNext(){SND.setMode(SND.mode()+1);sndLabel();SND.sfx("click");}
on("bSnd","click",sndNext);on("bSnd0","click",sndNext);
on("nick","change",function(){store("g3-name",myName());});
/* 누르기: 화면 아무 곳(단추·글칸 제외)을 누르고 있으면 웅크림. 키보드는 스페이스·아래 화살표 */
var downs={};
function isUI(t){return !!(t&&t.closest&&t.closest("button,a,input,select,textarea,#hud,#pick,#modal,#g3cBtn,#g3cBox,.g3chat,#acctBar,#g3watch"));}
on("tap","pointerdown",function(e){if($("play").hidden||isUI(e.target))return;downs[e.pointerId]=1;setHold(true);e.preventDefault();});
function upP(e){if(downs[e.pointerId]){delete downs[e.pointerId];if(!Object.keys(downs).length)setHold(false);}}
window.addEventListener("pointerup",upP);window.addEventListener("pointercancel",upP);
window.addEventListener("blur",function(){downs={};setHold(false);});
window.addEventListener("keydown",function(e){
  if($("play").hidden||e.target.closest&&e.target.closest("input,textarea"))return;
  if(my&&my.R.ch&&/^[123]$/.test(e.key)){pickUp(+e.key-1);return;}
  if(e.code==="Space"||e.key==="ArrowDown"||e.key==="s"||e.key==="S"){e.preventDefault();setHold(true);}
});
window.addEventListener("keyup",function(e){if(e.code==="Space"||e.key==="ArrowDown"||e.key==="s"||e.key==="S")setHold(false);});
document.addEventListener("visibilitychange",function(){if(document.hidden){downs={};setHold(false);acc=0;}});

/* ───── 시작 ───── */
$("nick").value=clean(Q.get("name")||store("g3-name")||("손님"+Math.floor(100+Math.random()*900)));
window.G3CHAT.init({cid:me,name:myName,say:say});
N.account().then(function(a){if(!a)return;acct=a;syncBest();myLookLoad();if(room&&G&&G.phase==="lobby")room.act({t:"hello",name:clean(a.name),u:a.uid});$("nick").value=clean(a.name);$("nick").disabled=true;$("nick").title="로그인한 계정의 별명입니다";});
sndLabel();
HV.init($("cv")).then(function(){HV.whenAssets(function(){SND.play("hills");});   /* 배경음(1.2MB)은 모델·그림을 다 받은 뒤에 받기 시작 */myLook();paint();if(Q.has("look")&&!location.hash&&!G)setTimeout(function(){if(!G&&$("look").hidden)lookOpen();},50);},function(){say("3D 도구를 받지 못했습니다. 인터넷을 확인하고 새로고침해 주세요.");paint();});
if(Q.has("debug")) window.__g3={state:function(){return G;},room:function(){return room;},my:function(){return my;},me:me,hold:setHold,pick:pickUp,solo:function(n,lv,ta){solo.n=n|0;solo.lv=lv||2;solo.ta=!!ta;startSolo();},leave:function(){leave();}};
var h0=location.hash.replace("#","");
if(h0.length===5&&!NODB&&window.G3PVLOCK){window.addEventListener("g3pvopen",function(){if(!room)joinRoom(h0,lateJoin);});startWatch();}
else if(h0.length===5&&(!NODB||N.MODE==="bc")) joinRoom(h0,lateJoin); else startWatch();
window.addEventListener("g3deco",function(){try{paint();}catch(e){}});
})();
