/* 퀴즈쇼: 방 규칙(방장 쪽)과 화면 연결. 문제 고르기·등수·봇은 engine.js, 뒤 무대 3D 는 view.js, 소리는 bgm.js.
   - 한 판 30문제. 방장이 시작할 때 30문제(분야 고르게, 쉬운 것부터)와 보기 순서를 정해 모두에게 보냅니다.
   - 문제마다: 문제 읽기 2.5초 → 보기 A·B·C·D 가 나오고 생각할 시간(10·15·20초) → 정답 공개 5.5초.
     한 번 고른 답은 바꿀 수 없습니다. 모두(자리에 있는 사람·봇) 고르면 시간이 남아도 바로 정답 공개.
   - 고르는 동안에는 남의 자리에 "골랐어요"만 보이고, 정답 공개 때 모두가 고른 답(자리마다 글자, 보기마다 고른 사람 수와 색 점)이 보입니다.
   - 모드 full(끝까지 30문제): 틀려도 계속. 모드 surv(틀리면 탈락): 틀리거나 못 고르면 그 문제에서 탈락(맞힌 것까지 점수).
     살아남은 사람이 있는 동안 30번째 문제까지 계속하고, 남은 사람이 모두 같은 문제에서 틀리면 거기서 끝납니다.
   - 등수: 맞힌 수가 많은 순, 같으면 맞힌 문제에 걸린 시간 합이 짧은 순. 점수 = 맞힌 수(0~30).
   - 판이 시작된 뒤에는 들어올 수 없습니다(중간 참가 없음). 공개 방은 구경(관전)할 수 있고, 판이 끝나 대기실로 돌아가면 같이 할 수 있어요.
   - 모드 buzz(버저): 문제를 읽어 주며 한 글자씩 보여 주고, 버튼을 누른 순서대로 답을 글자로 씀. 규칙은 buzz.js, 목소리는 voice.js.
     한 판 10·20·30문제, 맞힌 사람만 점수(힌트가 열릴수록 적어짐). 서버 기록(순위·업적)은 아직 남기지 않음(서버 함수가 이 모드를 모름).
   - 최대 20명(봇 포함). 자리(좌석)는 판에 있는 사람 수만큼만 보입니다. */
(function(){
"use strict";
var QZ=window.QZ,N=window.G3NET,Q=N.Q,me=N.cid(),FV=window.FV,SND=window.G3SND,VS=window.QZSND;
var BOTN=["봇 초롱","봇 다람","봇 모루","봇 여울","봇 바람","봇 소금","봇 노을","봇 가람","봇 미르","봇 보리","봇 새벽","봇 하늬","봇 이슬","봇 누리","봇 들꽃","봇 별찌","봇 솔빛","봇 구름","봇 단비"];
var LVN={1:"쉬움",2:"보통",3:"어려움"},QTS=[10,15,20],MDN={full:"끝까지 30문제",surv:"틀리면 탈락",buzz:"버저"},MDS={full:"끝까지",surv:"탈락 모드",buzz:"버저 모드"};
var NODB=Q.has("nodb"),MAXP=20,NQ=QZ.NQ,PRE=2500,REV=5500,LET=QZ.LET;
var BZ=window.QZBZ,BK=BZ.K,VO=window.QZV,NQS=BK.NQS;
function mdOf(m){return MDN.hasOwnProperty(m)?m:"full";}
var SEATC=FV.SEATC;
var acct=null,room=null,G=null,watch=null,overFor=null,sheetOpen=false,msgT=0,toastT=0;
var solo={n:+store("qz-bn")||3,lv:+store("qz-lv")||2,qt:+store("qz-qt")||15,md:mdOf(store("qz-md")),nq:+store("qz-nq")||20};
if([0,1,3,5,7].indexOf(solo.n)<0)solo.n=3;if(!LVN[solo.lv])solo.lv=2;if(QTS.indexOf(solo.qt)<0)solo.qt=15;if(NQS.indexOf(solo.nq)<0)solo.nq=20;
var $=function(id){return document.getElementById(id);};
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function uidOf(id){var u=null;if(G&&G.players)G.players.forEach(function(p){if(p.id===id)u=p.u||null;});if(id===me&&acct)u=acct.uid;return u;}
function dnm(name,id,t){var D=window.G3DECO;return D?(t?D.nameHTML(name,uidOf(id)):D.nickHTML(name,uidOf(id))):esc(name);}
function dprep(a){return window.G3DECO&&window.G3DECO.prep&&Array.isArray(a)?window.G3DECO.prep(a.map(function(r){return r.user_id;})).then(function(){return a;}):a;}
function rkn(r){var D=window.G3DECO;return D&&r.user_id?D.nameHTML(r.name,r.user_id):esc(r.name);}
function clean(s){return String(s||"").replace(/[<>\u0000-\u001f]/g,"").trim().slice(0,10)||"손님";}
function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null;}}
function myName(){return clean($("nick").value);}
function say(t){var m=$("msg");m.textContent=t;m.hidden=false;holdMsg=0;clearTimeout(msgT);msgT=setTimeout(function(){m.hidden=true;},2800);}
var holdMsg=0,holdT=0;
function sayHold(t){var m=$("msg");m.textContent=t;m.hidden=false;holdMsg=1;clearTimeout(msgT);clearTimeout(holdT);}
function unhold(){if(!holdMsg)return;holdMsg=0;clearTimeout(holdT);holdT=0;$("msg").hidden=true;}
function settleJoin(){
  if(!holdMsg||!G) return;
  if(G.players.some(function(p){return p.id===me;})||G.phase==="lobby"&&room&&room.watchOnly){unhold();return;}
  if(G.phase==="lobby"){if(!holdT)holdT=setTimeout(function(){holdT=0;unhold();},6000);return;}
  unhold();say(G.phase==="play"?"이미 시작한 판이라 구경으로 들어왔어요. 판이 끝나 대기실로 돌아가면 같이 할 수 있어요.":"판이 끝난 방이라 구경으로 들어왔어요.");
}
function uidOk(u){return typeof u==="string"&&/^[0-9a-f-]{36}$/.test(u)?u:null;}
function sec1(ms){return (Math.round(ms/100)/10).toFixed(1);}
function rnd(){var b=new Uint32Array(1);try{crypto.getRandomValues(b);return b[0]/4294967296;}catch(e){return Math.random();}}

/* ───── 방장 쪽 규칙 ───── */
var absent={};
function seatOf(G,id){if(!G||!G.g)return -1;for(var i=0;i<G.g.P.length;i++)if(G.g.P[i].id===id)return i;return -1;}
function newP(p){return {id:p.id,name:p.name,bot:p.bot||0,c:0,t:0,out:-1,A:"",k:-1,ms:0,bk:-1,ba:0};}
function alive(g){var n=0;g.P.forEach(function(p){if(p.out<0)n++;});return n;}
function reduce(G,from,a){var r=reduce0(G,from,a);if(r!==false)G.hn=Date.now();return r;}
function okList(a,max,n){if(!Array.isArray(a)||a.length!==n)return false;for(var i=0;i<n;i++)if(!(a[i]===(a[i]|0)&&a[i]>=0&&a[i]<max))return false;return true;}
function reduce0(G,from,a){
  var host=from===G.host,i,g=G.g,now=Date.now();
  switch(a.t){
    case "hello":                                  /* 판이 시작된 뒤에는 새로 앉을 수 없음(구경만) */
      for(i=0;i<G.players.length;i++) if(G.players[i].id===from){ if(G.phase==="lobby"){G.players[i].name=clean(a.name);G.players[i].u=uidOk(a.u);} return true; }
      if(G.phase!=="lobby"||G.players.length>=MAXP) return false;
      G.players.push({id:from,name:clean(a.name),bot:0,u:uidOk(a.u)}); return true;
    case "leave":
      if(G.phase!=="lobby") return false;
      G.players=G.players.filter(function(p){return p.id!==from;}); return true;
    case "opts":
      if(!host||G.phase!=="lobby") return false;
      if(QTS.indexOf(a.qt)>=0) G.opts.qt=a.qt;
      if(MDN.hasOwnProperty(a.md)) G.opts.md=a.md;
      if(NQS.indexOf(a.nq)>=0) G.opts.nq=a.nq;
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
      if(!host||G.phase!=="lobby"||G.players.length<1||!okList(a.qs,QZ.size(),qn(G.opts))||!okList(a.pm,24,qn(G.opts))) return false;
      if(acct)G.players.forEach(function(p){if(p.id===me&&!p.u)p.u=acct.uid;});
      G.gid=String(Math.floor(now/100));
      G.g={md:mdOf(G.opts.md),qt:(QTS.indexOf(G.opts.qt)>=0?G.opts.qt:15)*1000,qs:a.qs.slice(),pm:a.pm.slice(),i:0,st:"pre",t:now,dl:now+PRE,t0:now,
        n:G.players.length,P:G.players.map(newP),rk:null,over:0};
      if(isBz(G)) BZ.init(G.g,now,Math.random);
      G.srv=a.srv?1:0;G.phase="play";absent={};
      return true;
    case "ans":                                    /* 답 고르기: 한 번만, 지금 문제에, 살아 있을 때 */
      if(G.phase!=="play"||!g||a.gid!==G.gid||a.i!==g.i||g.st!=="ask") return false;
      i=seatOf(G,from);if(i<0) return false;
      var p=g.P[i];if(p.bot||p.out>=0||p.k>=0||!(a.k===0||a.k===1||a.k===2||a.k===3)) return false;
      var el=now-g.t;
      p.k=a.k;p.ms=Math.round(Math.max(Math.max(100,el-3000),Math.min(g.qt,el+300,+a.ms||el)));delete absent[from];
      if(allIn(G,null)) reveal(G,now);
      return true;
    case "bz":case "wa":case "rp":                  /* 버저 모드: 누르기 · 답 쓰기 · 가위바위보 */
      if(G.phase!=="play"||!isBz(G)||a.gid!==G.gid||a.i!==g.i) return false;
      i=seatOf(G,from);if(i<0||g.P[i].bot) return false;delete absent[from];
      return a.t==="bz"?BZ.press(g,i,a,now,humans(g)):a.t==="wa"?BZ.say(g,i,a,now):BZ.rps(g,i,a);
    case "sn":                                     /* 본 문제 번호: 방장만 따로 들고 있고 판에는 넣지 않음 */
      if(G.players.some(function(p){return p.id===from;})) seenTake(from,a.s);
      return false;
    case "again":
      if(!host||G.phase!=="over") return false;
      G.phase="lobby"; G.g=null;
      G.players=G.players.filter(function(p){return p.bot||p.id===G.host||!absent[p.id];});
      return true;
  }
  return false;
}
function rkOf(g){return g.md==="buzz"?BZ.ranks(g.P):QZ.ranks(g.P);}
function isBz(G){return !!(G&&G.g&&G.g.md==="buzz");}
function qn(o){return o.md==="buzz"?(NQS.indexOf(o.nq)>=0?o.nq:20):NQ;}   /* 한 판 문제 수 */
/* 모두 골랐나: 살아 있는 사람 가운데 봇과 자리에 있는 사람이 다 골랐으면 */
function allIn(G,ctx){
  var g=G.g;
  for(var i=0;i<g.P.length;i++){var p=g.P[i];if(p.out>=0||p.k>=0)continue;
    if(p.bot){if(p.bk>=0)return false;continue;}
    if(!ctx||ctx.solo||ctx.present[p.id]||!absent[p.id]) return false;
  }
  return true;
}
function toAsk(G,now){
  var g=G.g,qq=QZ.q(g,g.i);g.st="ask";g.t=now;g.dl=now+g.qt;
  g.P.forEach(function(p){p.k=-1;p.ms=0;if(p.bot&&p.out<0&&qq){var b=QZ.bot(qq,p.bot,Math.random,g.qt);p.bk=b.k;p.ba=now+b.ms;}else{p.bk=-1;p.ba=0;}});
}
function reveal(G,now){
  var g=G.g,ans=QZ.ans(g,g.i),surv=g.md==="surv";
  g.P.forEach(function(p){
    if(p.out>=0){p.A+=".";return;}
    p.A+=p.k>=0?String(p.k):"-";
    if(p.k===ans){p.c++;p.t+=p.ms;}else if(surv) p.out=g.i;
  });
  g.st="rev";g.t=now;g.dl=now+REV;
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
  for(i=0;i<g.P.length;i++){p=g.P[i];if(p.bot)continue;
    if(ctx.solo||ctx.present[p.id]) delete absent[p.id]; else if(!absent[p.id]) absent[p.id]=now;
  }
  if(isBz(G)){
    ch=BZ.tick(g,now,Math.random,function(s){var q=g.P[s];return !!(q.bot||ctx.solo||ctx.present[q.id]||now-(absent[q.id]||now)<2500);},humans(g));
    if(g.fin&&!g.over){g.over=1;g.stop=now;g.rk=BZ.ranks(g.P);G.phase="over";}
    return ch;
  }
  if(g.st==="pre"){if(now>=g.dl){toAsk(G,now);ch=true;}return ch;}
  if(g.st==="ask"){
    for(i=0;i<g.P.length;i++){p=g.P[i];if(p.bot&&p.out<0&&p.k<0&&p.bk>=0&&now>=p.ba){p.k=p.bk;p.ms=Math.min(g.qt,p.ba-g.t);ch=true;}}
    if(now>=g.dl||allIn(G,ctx)){reveal(G,now);ch=true;}
    return ch;
  }
  if(g.st==="rev"&&now>=g.dl){
    if(g.i>=NQ-1||(g.md==="surv"&&alive(g)===0)){g.over=1;g.stop=now;g.rk=QZ.ranks(g.P);G.phase="over";}
    else{g.i++;g.st="pre";g.t=now;g.dl=now+PRE;g.P.forEach(function(q){q.k=-1;q.ms=0;q.bk=-1;});}
    return true;
  }
  return ch;
}
function newRoomState(){return {v:1,host:me,code:"",pub:true,phase:"lobby",opts:{qt:15,md:"full",nq:20},players:[{id:me,name:myName(),bot:0,u:acct?acct.uid:null}],g:null,bn:0};}

/* ───── 들어가기·나가기 ───── */
function makeRoom(){
  store("g3-name",myName());
  return new N.Room({game:"quiz",cid:me,name:myName(),uid:function(){return acct?acct.uid:null;},reduce:reduce,
    /* hn = 보낸 때의 방장 시계. 방장이 시간에 따라 바꿔 보낼 때도 늘 새로 적어야 손님 화면의 남은 시간이 맞음 */
    tick:function(G,ctx){G.hn=ctx.now;return tick(G,ctx);},
    onState:function(g,rm){if(rm&&rm.isHost())skew=0;else if(G!==g&&g&&g.hn)skew=g.hn-Date.now();G=g;bzClock();paint();},
    onChat:function(p){window.G3CHAT.onRoomMsg(p);},
    onError:function(m){say(m);leave();}});
}
var skew=0;
function hnow(){return Date.now()+skew;}
function stopWatch(){if(watch){watch.close();watch=null;}}
function locked(){if(window.G3PVLOCK){say("미리보기는 관리자 계정으로 로그인해야 열립니다.");return true;}return false;}
function startSolo(){
  if(locked()) return;
  stopWatch();room=makeRoom();var s=newRoomState();s.pub=false;s.solo=true;s.opts.qt=solo.qt;s.opts.md=solo.md;s.opts.nq=solo.nq;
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
  if(NODB&&N.MODE!=="bc"){say("서버를 쓰지 않는 시험 주소라서 방에 들어갈 수 없습니다.");return;}
  nameOk().then(function(ok){
    if(!ok||room) return;
    stopWatch();room=makeRoom();room.join(code);location.hash=code;window.G3CHAT.setRoom(room);
    $("home").hidden=true;sayHold("방에 들어가는 중…");
  });
}
function leave(){
  if(room){room.leave();room=null;}
  window.G3CHAT.setRoom(null);
  G=null;overFor=null;sheetOpen=false;unhold();VO.stop();VS.duck(false);$("modal").hidden=true;
  if(location.hash) history.replaceState(null,"",location.pathname+location.search);
  FV.demo();myLook();
  paint();startWatch();
}
function startWatch(){
  if(NODB||watch) return;
  watch=N.watchRooms("quiz",me,function(list){
    var el=$("rooms");
    if(!list.length){el.innerHTML='<p class="dim">지금 열려 있는 방이 없습니다.</p>';return;}
    el.innerHTML=list.slice(0,12).map(function(r){var n=+r.n||0,c=esc(r.code),lbl='<span>'+esc(r.name)+'의 방 · '+MDS[mdOf(r.md)]+' · '+(QTS.indexOf(+r.qt)>=0?+r.qt:15)+'초</span><span>'+n+'/'+MAXP+' ';
      if(!r.st&&n<MAXP) return '<div class="rmRow"><button class="btn sm" data-code="'+c+'">'+lbl+'들어가기</span></button><button class="btn sm ghost rmW" data-code="'+c+'" data-w="1">관전</button></div>';
      return '<button class="btn sm" data-code="'+c+'" data-w="1">'+lbl+(r.st?"게임 중 · ":"")+'관전</span></button>';}).join("");
  });
}

/* ───── 내 답 ───── */
var sent=null;   /* 보낸 답 {key, k}: 방장이 받을 때까지 다시 보냄 */
function myPi(){return seatOf(G,me);}
function qkey(){return G&&G.g?G.gid+":"+G.g.i:"";}
function canPick(){if(!G||!G.g||G.phase!=="play"||G.g.st!=="ask")return false;var m=myPi();if(m<0)return false;var p=G.g.P[m];return p.out<0&&p.k<0&&!(sent&&sent.key===qkey());}
function pick(k){
  if(!canPick()||!room) return;
  var g=G.g,ms=Math.max(0,hnow()-g.t);
  sent={key:qkey(),k:k,ms:ms,at:Date.now()};SND.sfx("qzpick");
  room.act({t:"ans",gid:G.gid,i:g.i,k:k,ms:Math.round(ms)});
  paintPlay();
}

/* ───── 그리기 ───── */
function show(id){["home","room","play","look"].forEach(function(k){$(k).hidden=k!==id;});document.body.classList.toggle("playing",id==="play");document.body.classList.toggle("looking",id==="look");}
function paint(){
  if(!G){if($("look").hidden)show("home");return;}
  settleJoin();
  if(room&&room.isHost()&&!G.solo){var hp=G.players.filter(function(p){return p.id===G.host;})[0]||G.players[0]||{};room.advertise(G.pub&&G.phase!=="over"?{code:G.code,name:hp.name||"",n:G.players.length,md:mdOf(G.opts.md),qt:G.opts.qt,st:G.phase==="lobby"?0:1}:null);}
  fetchLooks();seenTrack();seenSend();
  if(G.phase==="lobby"){show("room");paintRoom();$("modal").hidden=true;overFor=null;sheetOpen=false;FV.demo();return;}
  show("play");FV.play();paintPlay();
}
var QTH="다 읽은 뒤 누를 시간",BZD="버저: 문제를 읽어 주며 한 글자씩 나와요. 알면 바로 버튼을 누르고, 누른 순서대로 답을 글자로 써요. 띄어쓰기와 표기까지 정답과 똑같아야 맞아요. 틀리면 다음 순서로 넘어가고, 기회는 문제마다 각자 3번이에요. 누가 틀릴 때마다 힌트(글자 수, 그다음 초성 하나씩)가 나오고 점수가 100점에서 20점씩 줄어요(적어도 20점). 동시에 누르면 가위바위보로 정해요. 가끔 함정 문제도 있어요. 앞부분만 듣고 누르면 틀릴 수 있어요. 외국 사람 이름은 흔히 부르는 성만 써요(뉴턴, 베토벤).";
function paintRoom(){
  var host=G.host===me,n=G.players.length;
  $("rCode").textContent=G.solo?"혼자":G.code;
  $("bCopy").hidden=!!G.solo;
  $("rPlayers").innerHTML=G.players.map(function(p,i){
    var r='<div class="p"><span class="dot" style="background:'+SEATC[i%SEATC.length]+'"></span><span class="nm">'+(window.G3DECO?window.G3DECO.nameHTML(p.name,p.u):esc(p.name))+'</span>';
    if(p.bot){
      if(host) r+='<select data-bot="'+esc(p.id)+'">'+[1,2,3].map(function(l){return '<option value="'+l+'"'+(p.bot===l?" selected":"")+'>'+LVN[l]+'</option>';}).join("")+'</select><button class="x" data-del="'+esc(p.id)+'" aria-label="봇 빼기">×</button>';
      else r+='<small>봇 · '+LVN[p.bot]+'</small>';
    }else r+='<small>'+(p.id===G.host?"방장":"")+(p.id===me?" (나)":"")+'</small>';
    return r+'</div>';
  }).join("");
  $("rHost").hidden=!host;
  $("bBot").disabled=n>=MAXP;
  var md=mdOf(G.opts.md),bz=md==="buzz";
  $("oNqB").hidden=!bz;$("oQtH").textContent=bz?QTH:"문제마다 생각할 시간";
  Array.prototype.forEach.call($("oNq").children,function(b){b.classList.toggle("on",+b.dataset.v===qn(G.opts));});
  Array.prototype.forEach.call($("oMd").children,function(b){b.classList.toggle("on",b.dataset.v===md);});
  Array.prototype.forEach.call($("oQt").children,function(b){b.classList.toggle("on",+b.dataset.v===G.opts.qt);});
  $("oPubL").hidden=!!G.solo;$("oPub").checked=!!G.pub;
  $("oDesc").textContent=bz?BZD+" 다 읽은 뒤 "+G.opts.qt+"초 동안 아무도 안 누르면 다음 문제로 넘어가요. 시작한 뒤에는 들어올 수 없고 구경만 돼요(최대 20명).":(md==="surv"?"틀리면 탈락: 틀리거나 시간 안에 못 고르면 그 문제에서 탈락해요(맞힌 것까지 점수). 살아남은 사람이 있으면 30번째 문제까지 계속하고, 남은 사람이 모두 같은 문제에서 틀리면 거기서 끝나요.":"끝까지 30문제: 틀려도 30문제를 모두 풀어요.")+
    " 문제마다 "+G.opts.qt+"초 안에 A·B·C·D 가운데 하나를 골라요(한 번 고르면 못 바꿔요). 정답 공개 때 모두가 고른 답과 근거가 보여요. 많이 맞힌 순, 같으면 맞힌 문제에 걸린 시간이 짧은 순. 시작한 뒤에는 들어올 수 없고 구경만 돼요(최대 20명).";
  $("rInfo").textContent=host?(n<2?"혼자서도 시작할 수 있어요. 봇을 넣거나 친구를 불러 보세요.":""):"방장이 시작하기를 기다리는 중입니다.";
  $("bStart").hidden=!host;
}
/* 화면 크기에 맞춰 한 줄에 서는 사람 수: 사람 수만큼만 */
function wide(){return innerWidth>innerHeight*1.15;}   /* 가로 화면: 왼쪽 문제, 오른쪽 참가자(quiz.css 와 같은 기준) */
function seatCols(n){var w=innerWidth;if(n<=1)return 1;if(wide())return n<=2?n:n<=4?2:n<=9?3:n<=12?4:5;if(n<=4)return n;if(w<520)return n<=6?3:n<=12?4:5;if(n<=6)return 3;if(n<=8)return 4;return n<=10?5:n<=12?4:5;}
var castKey="",castNow=false,PH=window.QZP?window.QZP.hash:function(){return 0;};
var lastQ="",lastSt="",tickSec=-1,othersN=0;
function paintPlay(){
  var g=G.g,bz=isBz(G),mine=myPi(),now=hnow(),qq=QZ.q(g,g.i),key=qkey()+":"+g.st,mp=mine>=0?g.P[mine]:null,ans=qq?qq.ans:-1;
  var surv=g.md==="surv",al=alive(g),over=G.phase==="over",rev=g.st==="rev"||over,ask=g.st==="ask"&&!over;
  if(sent&&sent.key!==qkey())sent=null;
  if(mp&&mp.k>=0&&sent&&sent.key===qkey())sent=null;
  $("hMode").innerHTML='퀴즈쇼 · '+MDS[g.md]+'<span class="hmL"> · '+g.qt/1000+'초</span> · '+(over?"끝":(g.i+1)+"/"+g.qs.length)+(surv?' <span class="hmL">· 생존 '+al+'명</span>':"")+(mine<0?' <span class="dim">(구경 중)</span>':"");
  /* 문제 카드 */
  if(qq){
    var cat=$("qCat");cat.textContent=qq.cn;cat.style.background=qq.cc;
    $("qNum").textContent=(g.i+1)+"번째 문제";$("qLv").textContent="★★★".slice(0,qq.d)+"☆☆☆".slice(0,3-qq.d);$("qLv").title=["","쉬움","보통","어려움"][qq.d];
    var qt=$("qText"),qk=(bz?"b":"")+qq.id;if(bz)bzText();else if(qt._q!==qk){qt._q=qk;qt.textContent=qq.text;}
  }
  $("play").classList.toggle("buzz",bz);$("bz").hidden=!bz;$("opts").hidden=bz;$("bub").hidden=!bz;if(bz){bzHigh();bzBox(g,mine,mp,over);}
  $("qcard").className=g.st+(over?" over":"");
  /* 보기 */
  var cnt=[0,0,0,0],who=[[],[],[],[]];
  g.P.forEach(function(p,i){if(p.out>=0&&!(rev&&p.out===g.i))return;if(p.k>=0&&p.k<4){cnt[p.k]++;who[p.k].push(i);}});
  var myk=mp?(mp.k>=0?mp.k:sent&&sent.key===qkey()?sent.k:-1):-1;
  Array.prototype.forEach.call($("opts").children,function(b,k){
    var sp=b.children[1],em=b.children[2],wh=b.children[3],tx=g.st==="pre"&&!over?"":qq?qq.opts[k]:"";
    if(sp.textContent!==tx)sp.textContent=tx;
    var cls="opt"+(myk===k?" mine":"")+(rev&&k===ans?" ok":"")+(rev&&myk===k&&k!==ans?" no":"")+(rev&&k!==ans&&myk!==k?" dim":"");
    if(b.className!==cls)b.className=cls;
    b.disabled=!canPick();
    var e=rev&&cnt[k]?cnt[k]+"명":"";if(em.textContent!==e)em.textContent=e;
    var w=rev?who[k].slice(0,20).map(function(i){return '<u style="background:'+SEATC[i%SEATC.length]+'"></u>';}).join(""):"";if(wh._h!==w){wh._h=w;wh.innerHTML=w;}
  });
  $("opts").classList.toggle("hide",g.st==="pre"&&!over);
  /* 안내 줄 */
  var info="";
  if(over) info="판이 끝났습니다";
  else if(g.st==="pre") info=g.i===0?"곧 첫 문제가 나와요. 문제를 먼저 읽어 두세요":"문제를 읽어 두세요. 곧 보기가 나와요";
  else if(ask){
    if(mine<0) info="구경 중 · "+answered(g)+"명이 골랐어요";
    else if(mp.out>=0) info="탈락했어요 · 끝까지 구경해요";
    else if(myk>=0) info="<b>"+LET[myk]+"</b>를 골랐어요 · 다른 사람을 기다리는 중 ("+answered(g)+"/"+expectN(g)+")";
    else info="A·B·C·D 가운데 하나를 고르세요";
  }
  if(bz) info=bzInfo(g,mine,mp,qq,over);
  else if(rev&&qq){
    var me2=mp&&(mp.out<0||mp.out===g.i)?(mp.k===ans?'<b class="good">맞혔어요!</b> ':mp.out===g.i?'<b class="bad">탈락!</b> ':'<b class="bad">아쉬워요</b> '):"";
    info='<div>'+me2+'정답 <b class="ansL">'+LET[ans]+'</b> <span data-noi18n>'+esc(qq.opts[ans])+'</span> · 맞힌 사람 '+cnt[ans]+'명</div><div class="src">근거: '+esc(qq.src)+'</div>';
  }
  var ie=$("qInfo");if(ie._h!==info){ie._h=info;ie.innerHTML="<div>"+info+"</div>";infoFit();}
  /* 단상 이름표: 이름, 맞힌 수, 고른 답(정답이 공개된 뒤에만). 자리는 view.js 가 각자 단상 앞면에 맞춤 */
  var rk=over?(g.rk||rkOf(g)):null,n=g.P.length,cols=seatCols(n),se=$("seats"),cr=$("crowd"),rows=Math.ceil(n/cols);
  var small=cr.clientWidth/cols<130;
  $("play").classList.toggle("tight",rows>3);
  var mh=rows*(wide()&&innerHeight<480?54:rows>3?(innerHeight<720?46:56):74)+"px";if(cr.style.minHeight!==mh)cr.style.minHeight=mh;
  var sh=g.P.map(function(p,i){
    var st="",cl="seat";
    if(p.out>=0&&!(rev&&p.out===g.i&&!over)){st="<i>"+(small?"탈락":"탈락 · "+(p.out+1)+"번")+"</i>";cl+=" out";}
    else if(over) st="<i>"+rk[i]+"등</i>";
    else if(rev){st=p.k>=0?'<u data-k="'+p.k+'">'+LET[p.k]+"</u>":"<i>—</i>";cl+=p.k===ans?" ok":" no";}
    else if(ask){st="<i>"+(p.k>=0?(small?"✔":"✔ 골랐어요"):small?"…":"생각 중…")+"</i>";if(p.k>=0)cl+=" in";}
    if(bz){var bs=bzSeat(g,p,i,small,over,rk);st=bs[0];cl="seat"+bs[1];}
    if(i===mine)cl+=" me";
    var pl=plateOf(p);if(pl!=="classic")cl+=" pl-"+pl;
    return '<div class="'+cl+'" style="--c:'+SEATC[i%SEATC.length]+'"><span class="n">'+dnm(p.name,p.id)+'</span><span class="s"><b>'+(bz?p.pt:p.c)+'</b>'+st+'</span></div>';
  }).join("");
  FV.seats(g.P.map(function(p){return p.id;}),mine,cols);
  if(se._h!==sh){se._h=sh;se.innerHTML=sh;FV.tags(se,n,cols,g.P.reduce(function(m,p){return Math.max(m,nameLen(p.name));},0));fitNames(se);}
  /* 무대 위 사람들: 정답이 나오기 전 몸짓은 답과 상관없이 정함 */
  if(castKey!==G.gid+"|"+g.P.length){castKey=G.gid+"|"+g.P.length;castNow=true;}
  g.P.forEach(function(p,i){
    var a=over?(rk[i]===1&&p.c>0?"win":"clap"):p.out>=0&&!(rev&&p.out===g.i)?"out":bz?bzAct(g,p,i):rev?(p.k===ans?"good":"bad"):ask?(p.k>=0||(i===mine&&myk>=0)?"picked":"think"):"ready";
    var h=PH(p.id+"|"+G.gid+"|"+(a==="out"||over?"":g.i+(bz?"."+p.n:""))+"|"+a),d=a==="picked"?0:(h>>>8)%100/100*(a==="good"||a==="bad"?.35:.7);
    FV.act(i,a,h%60,d,castNow);
  });
  castNow=false;
  /* 소리·무대 빛 */
  if(bz){bzBub(g,over);bzSound(g,mine,over);}
  else if(key!==lastQ){
    var prevSt=lastSt;lastQ=key;lastSt=g.st;
    if(g.st==="ask"&&!over){SND.sfx("qzq");FV.mood("ask");tickSec=-1;othersN=answered(g);}
    else if(g.st==="pre"&&!over) FV.mood("idle");
    else if(g.st==="rev"&&!over&&prevSt){
      if(mp&&(mp.out<0||mp.out===g.i)){var good=mp.k===ans;SND.sfx(good?"qzgood":mp.out===g.i?"qzout":"qzbad");FV.mood(good?"good":"bad");toast(good?"정답!":mp.out===g.i?"탈락":"땡!",good?"good":"bad");}
      else FV.mood("good");
    }
  }else if(ask){var na=answered(g);if(na>othersN&&!(myk>=0&&na===othersN+1&&sent)){SND.sfx("qzother");}othersN=na;}
  if(over&&overFor!==G.gid){overFor=G.gid;FV.mood("idle");setTimeout(function(){if(G&&G.phase==="over")openSheet(true);},1100);SND.sfx("qzover");srvAfterGame();}
  else if(sheetOpen&&!sheetRev) openSheet(over);
  srvMine();
  timerPaint();
}
function nameLen(s){var w=0;String(s||"").split("").forEach(function(c){w+=c>"\u2000"?1:/[A-Z_mw@]/.test(c)?.75:.56;});return w;}
/* 긴 이름은 글자를 조금 줄여 넣고(최대 2/3), 이름표가 높으면 두 줄로, 그래도 넘치면 … 로 줄임 */
function fitNames(se){
  var lh=parseFloat(se.style.getPropertyValue("--lh"))||0,two=lh>=44;
  var L=Array.prototype.map.call(se.children,function(e){var n=e.firstChild;return [n,n.clientWidth,n.scrollWidth,parseFloat(getComputedStyle(n).fontSize)];});
  L.forEach(function(r){if(!r[1]||r[2]<=r[1])return;var f=Math.max(9.5,r[3]*Math.max(.66,r[1]/r[2]*.98));
    if(two&&r[2]*f/r[3]>r[1]){f=Math.min(r[3],Math.max(10.5,lh*.22));r[0].classList.add("two");}r[0].style.fontSize=f.toFixed(1)+"px";});
}
/* 해설 칸은 늘 같은 높이(quiz.css min-height): 긴 해설은 글자를 줄이고(fit1), 그래도 넘치면 근거를 한 줄로 줄임(fit2, 전체 근거는 '문제 다시 보기'에 있음).
   무대가 위아래로 움직이거나 해설이 사람을 가리지 않음 */
function infoFit(){var e=$("qInfo"),m=parseFloat(getComputedStyle(e).minHeight)||0,k=0;e.className="";
  while(k<2&&e.offsetHeight>m+1){k++;e.className=k===1?"fit1":"fit1 fit2";}
}
function answered(g){var n=0;g.P.forEach(function(p){if(p.out<0&&p.k>=0)n++;});return n;}
function expectN(g){return alive(g);}
function timerPaint(){
  if(!G||!G.g) return;
  if(isBz(G)){bzTimer();return;}
  var g=G.g,now=hnow(),el=$("qTimer").firstChild,s=$("qSec"),over=G.phase==="over";
  if(g.st==="ask"&&!over){
    var left=Math.max(0,g.dl-now),f=left/g.qt,sc=Math.ceil(left/1000);
    el.style.transform="scaleX("+f.toFixed(3)+")";$("qTimer").classList.toggle("low",left<3500);
    if(s.textContent!==String(sc))s.textContent=String(sc);
    if(sc<=3&&sc>=1&&sc!==tickSec&&canPick()){tickSec=sc;SND.sfx("qztick");}
  }else{
    el.style.transform=g.st==="pre"&&!over?"scaleX(1)":"scaleX(0)";$("qTimer").classList.remove("low");
    var t=over?"":g.st==="pre"?"":"";if(s.textContent!==t)s.textContent=t;
  }
}
function toast(t,cls){var el=$("toast");el.textContent=t;el.className="on "+(cls||"");clearTimeout(toastT);toastT=setTimeout(function(){el.className="";},1300);}
function sheetHTML(){
  var g=G.g,bz=isBz(G),mine=myPi(),rk=g.rk||rkOf(g),ord=g.P.map(function(p,i){return i;}).sort(function(a,b){return rk[a]-rk[b]||a-b;}),surv=g.md==="surv";
  return '<div class="sheetwrap qzsheet"><table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>'+(bz?"점수":"맞힌 수")+'</th>'+(bz?'<th>맞힌 수</th>':"")+'<th title="'+(bz?"맞힌 문제에서 버튼을 누르기까지 걸린 시간을 더한 것":"맞힌 문제에 걸린 시간을 더한 것")+'">걸린 시간</th>'+(surv?'<th>결과</th>':'')+'</tr></thead><tbody>'+ord.map(function(i){
    var p=g.P[i];
    return '<tr'+(i===mine?' class="me"':'')+'><td class="num">'+rk[i]+'</td><td class="nm"><span style="color:'+SEATC[i%SEATC.length]+'">●</span> '+dnm(p.name,p.id,1)+(p.bot?' <small class="dim">봇</small>':"")+'</td><td class="big">'+(bz?p.pt:p.c)+'</td>'+(bz?'<td class="num">'+p.c+'</td>':"")+'<td class="num">'+sec1(p.t)+'초</td>'+(surv?'<td>'+(p.out>=0?(p.out+1)+"번에서 탈락":G.phase==="over"?"끝까지 생존":"살아 있음")+'</td>':'')+'</tr>';
  }).join("")+'</tbody></table></div><p class="dim" style="margin-top:6px">'+(bz?"점수가 높은 순, 같으면 버튼을 더 빨리 누른 순이에요.":"많이 맞힌 순, 같으면 맞힌 문제에 걸린 시간을 더한 값이 짧은 순이에요. 점수는 맞힌 수예요.")+'</p>';
}
/* 문제 다시 보기: 나온 문제, 정답, 내가 고른 답, 근거 */
var sheetRev=false;
function reviewHTML(){
  var g=G.g,mine=myPi(),mp=mine>=0?g.P[mine]:null,last=G.phase==="over"?(g.md==="surv"?maxAsked(g):g.qs.length-1):g.st==="rev"?g.i:g.i-1,h="";
  for(var i=0;i<=last&&i<g.qs.length;i++){
    var qq=QZ.q(g,i);if(!qq)continue;
    if(isBz(G)){
      var w=g.log[i],b=mp?mp.A.charAt(i):"";
      h+='<li><div class="rq">'+(b==="o"?'<b class="good">○</b>':b==="x"?'<b class="bad">✕</b>':"")+'<span class="cat" style="background:'+qq.cc+'">'+qq.cn+'</span> '+(i+1)+'. <span data-noi18n>'+esc(qq.text)+'</span></div><div class="ra">정답 <span data-noi18n>'+esc(qq.opts[qq.ans])+'</span> <span class="dim">· '+(w>=0?'맞힌 사람 '+nk(g,w):'아무도 못 맞힘')+'</span></div><div class="src">근거: '+esc(qq.src)+'</div></li>';
      continue;
    }
    var a=mp?mp.A.charAt(i):"",mk=a>="0"&&a<="3"?+a:-1,res=!mp||a===""||a==="."?"":mk===qq.ans?'<b class="good">○</b>':'<b class="bad">✕</b>';
    h+='<li><div class="rq">'+res+'<span class="cat" style="background:'+qq.cc+'">'+qq.cn+'</span> '+(i+1)+'. '+esc(qq.text)+'</div><div class="ra">정답 '+LET[qq.ans]+' '+esc(qq.opts[qq.ans])+(mk>=0&&mk!==qq.ans?' <span class="dim">· 내 답 '+LET[mk]+' '+esc(qq.opts[mk])+'</span>':mp&&a==="-"?' <span class="dim">· 못 고름</span>':"")+'</div><div class="src">근거: '+esc(qq.src)+'</div></li>';
  }
  return '<ol class="qzrev">'+(h||'<li class="dim">아직 공개된 문제가 없어요.</li>')+'</ol><p class="dim">문제의 사실은 적힌 자료에서 확인할 수 있어요. 틀린 곳이 보이면 의견함으로 알려 주세요.</p>';
}
function maxAsked(g){var m=0;g.P.forEach(function(p){m=Math.max(m,p.A.length-1);});return m;}
function openSheet(final){
  sheetOpen=true;
  var g=G.g,rk=g.rk||rkOf(g),w=g.P.filter(function(p,i){return rk[i]===1;}).map(function(p){return p.name;});
  $("mTitle").textContent=final?"결과 · 1등 "+w.join(", "):"지금 순위";
  $("mBody").innerHTML='<div class="seg" id="shTabs"><button data-sh="0"'+(sheetRev?"":' class="on"')+'>순위</button><button data-sh="1"'+(sheetRev?' class="on"':"")+'>문제 다시 보기</button></div><div class="shBox">'+(sheetRev?reviewHTML():sheetHTML())+'</div>';
  var b="";
  if(final){
    b+=G.host===me?'<button class="btn pri" id="mAgain">한 판 더</button>':'<p class="dim" style="flex:1 1 100%">방장이 다시 시작하기를 기다리는 중입니다.</p>';
    b+='<button class="btn ghost" id="mLeave">나가기</button><button class="btn ghost" id="mClose">판 보기</button>';
  }else b='<button class="btn" id="mClose">닫기</button>';
  $("mBtns").innerHTML=b;$("modal").hidden=false;
}

/* ───── 버저 모드 화면 ─────
   시간은 단계(문제·단계·이어 읽기 번호·순서 번호)가 바뀐 것을 이 화면이 받은 때부터 잽니다(bzAt). 그래서 기기 시계가 달라도, 인터넷이 느려도
   "내 화면에 글자가 나온 때부터 누르기까지"가 그대로 견주어집니다. */
var bzK="",bzAt=0,bzSeg=0,bzSgK="",bzShown=0,bzPr=null,bzAn=null,bzRp=null,bzLast="",bzBubW=0,bzQ="",bzTk=-1,bzNq=0;
function pnow(){return performance.now();}
function bzStage(g){return qkey()+":"+g.st+":"+g.sg+":"+g.tn+":"+g.rn;}
function bzClock(){
  if(!isBz(G)) return;
  var g=G.g,k=bzStage(g),h=room&&room.isHost()?Date.now():G.hn||g.t,late=Math.max(0,h-g.t);
  if(k!==bzK){bzK=k;bzAt=pnow()-late;}
  if(g.st==="read"){k=qkey()+":"+g.sg;if(k!==bzSgK){bzSgK=k;bzSeg=pnow()-late;}}
}
function bzEl(){return pnow()-bzAt;}
function bzLeft(){return Math.max(0,G.g.dl-G.g.t-bzEl());}
function nm(g,s){return g.P[s]?g.P[s].name:"";}
function nk(g,s){var p=g.P[s]||{},n=nm(g,s);return '<span class="nk">'+esc(p.bot&&window.G3I18N?G3I18N.t(n):n)+'</span>';}
/* 문제 칸 높이를 모든 문제에 똑같이: 가장 긴 문제들이 이 폭에서 차지하는 높이로 정함. 칸 크기로 뒤에 글이 더 있는지(함정인지) 미리 알 수 없게 */
var bzHk="",bzLong=null;
function bzHigh(){
  var e=$("qText"),w=e.clientWidth,k=w+"|"+innerHeight+"|"+$("play").classList.contains("tight");if(!w||k===bzHk||$("play").classList.contains("kb")) return;bzHk=k;
  if(!bzLong)bzLong=BZ.long(12);
  var d=document.createElement("div"),h=0,cs=getComputedStyle(e);d.style.cssText="position:absolute;visibility:hidden;left:0;top:0;width:"+w+"px;word-break:keep-all;overflow-wrap:anywhere";d.setAttribute("data-noi18n","");
  d.style.fontSize=cs.fontSize;d.style.fontWeight=cs.fontWeight;d.style.lineHeight=cs.lineHeight;d.style.fontFamily=cs.fontFamily;document.body.appendChild(d);
  bzLong.forEach(function(t){d.textContent=t;h=Math.max(h,d.offsetHeight);});d.remove();$("play").style.setProperty("--qh",h+"px");
}
/* 지금 읽기 시계와 보여 줄 글자 수 */
function bzRead(g){return g.st==="read"?Math.min(g.lim,g.sb+bzEl()):g.el;}
function bzText(){
  var g=G.g,t=BZ.text(g),e=$("qText"),k="b"+qkey(),n=t.length;
  if(e._q!==k){e._q=k;bzShown=0;e.innerHTML='<span></span><span class="un" aria-hidden="true"></span>';e._n=-1;}
  if(g.st==="pre") n=0;else if(g.st!=="rev"&&G.phase!=="over") n=Math.min(t.length,Math.floor(bzRead(g)/BK.CH)+(g.st==="read"?1:0));
  bzShown=Math.max(bzShown,n);if(e._n===bzShown) return;e._n=bzShown;
  e.firstChild.textContent=t.slice(0,bzShown);e.lastChild.textContent=t.slice(bzShown);   /* 뒤 글자는 자리만 차지(줄이 흔들리지 않게) */
}
function bzAll(g){return bzRead(g)>=BZ.readMs(g);}
/* 내가 지금 무엇을 할 수 있나 */
function bzMine(g,s){
  if(s<0||G.phase!=="play") return "no";
  var p=g.P[s];
  if(g.cur&&g.cur.s===s) return g.st==="ans"?"ans":"said";
  if(g.st==="rps"&&g.rp.who.indexOf(s)>=0) return "rps";
  if(BZ.inq(g,s)||bzPr&&bzPr.k===qkey()+":"+g.sg) return "wait";
  if(p.n>=BK.TRY) return "used";
  return ["read","col","rps","rpr","ans","say","wr"].indexOf(g.st)>=0?"can":"off";
}
function bzPress(){
  if(!room||!isBz(G)) return;var g=G.g,s=myPi();if(bzMine(g,s)!=="can") return;
  if(g.st==="read"&&bzLeft()<=0) return;
  bzPr={k:qkey()+":"+g.sg,e:Math.round(pnow()-bzSeg),sg:g.sg,at:Date.now()};
  SND.sfx("qzbuzz");VO.stop();bzSendP();if(G)paintPlay();
}
function bzSendP(){room.act({t:"bz",gid:G.gid,i:G.g.i,sg:bzPr.sg,e:bzPr.e});}
function bzSendA(){room.act({t:"wa",gid:G.gid,i:G.g.i,tn:bzAn.tn,s:bzAn.s});}
function bzSubmit(){
  var g=G&&G.g;if(!room||!isBz(G)||bzMine(g,myPi())!=="ans"||bzAn&&bzAn.tn===g.tn) return;
  var t=BZ.clean($("bzIn").value);if(!t) return;
  bzAn={tn:g.tn,s:t,at:Date.now()};$("bzIn").blur();bzSendA();paintPlay();
}
function bzThrow(k){
  var g=G&&G.g;if(!room||!isBz(G)||bzMine(g,myPi())!=="rps"||bzRp&&bzRp.rn===g.rn) return;
  bzRp={rn:g.rn,k:k,at:Date.now()};SND.sfx("qzclick");room.act({t:"rp",gid:G.gid,i:g.i,rn:g.rn,k:k});paintPlay();
}
function bzKey(e){
  if(e.repeat) return;
  var m=bzMine(G.g,myPi());
  if(m==="can"&&(e.key===" "||e.key==="Enter")){if(e.target.closest&&e.target.closest("button")&&e.target.id!=="bzBtn")return;e.preventDefault();bzPress();setTimeout(bzFocus,0);}
  else if(m==="rps"&&"123".indexOf(e.key)>=0&&e.key.length===1){e.preventDefault();bzThrow(+e.key-1);}
}
/* 누른 손짓 안에서 글 칸을 잡아야 휴대폰 자판이 함께 올라옴. 앞사람이 있으면 말풍선을 볼 수 있게 내 차례에 올림 */
function bzFocus(){
  if(!isBz(G)) return;var g=G.g,s=myPi(),m=bzMine(g,s);
  if(m==="ans"||m==="wait"&&(g.st==="read"||g.st==="col")) $("bzIn").focus({preventScroll:true});
}
/* 아직 방장에게 안 닿은 것 다시 보내기 */
function bzResend(){
  if(!room||!isBz(G)||G.phase!=="play") return;
  var g=G.g,s=myPi(),n=Date.now();if(s<0) return;
  if(bzPr){
    if(bzPr.k.indexOf(qkey()+":")!==0||BZ.inq(g,s)||g.cur&&g.cur.s===s||g.sg>bzPr.sg+1||g.P[s].n>=BK.TRY){bzPr=null;paintPlay();}
    else if(n-bzPr.at>500){bzPr.at=n;bzSendP();}
  }
  if(bzAn&&g.st==="ans"&&g.tn===bzAn.tn&&n-bzAn.at>700){bzAn.at=n;bzSendA();}
  if(bzRp&&g.st==="rps"&&g.rn===bzRp.rn&&g.rp.k[s]===undefined&&n-bzRp.at>600){bzRp.at=n;room.act({t:"rp",gid:G.gid,i:g.i,rn:g.rn,k:bzRp.k});}
}
/* 자판이 올라와 문제나 답 칸이 가려지면 실제로 보이는 자리(visualViewport)에 문제·남은 시간·힌트·답 칸을 모음.
   자판이 화면을 밀어 올리는 기기(innerHeight 그대로)와 화면을 줄이는 기기(innerHeight 도 줄어듦) 둘 다 보이는 높이만 보고 정함 */
var kbMax={};
function bzKb(){
  var v=window.visualViewport,p=$("play"),w=innerWidth,h=v?v.height:innerHeight,t=v?v.offsetTop:0,on,b=document.body.classList;
  if(v&&v.scale>=1.05) return;
  kbMax[w]=Math.max(kbMax[w]||0,innerHeight,h);
  on=isBz(G)&&!p.hidden&&document.activeElement===$("bzIn")&&(touch()||h<kbMax[w]-90);
  if(on&&h>=400){   /* 넉넉하면 보통 화면 그대로 두고, 가려질 때만 */
    p.classList.remove("kb");b.remove("qzkb");
    on=$("qcard").getBoundingClientRect().top<t||$("bzForm").getBoundingClientRect().bottom>t+h;
  }
  p.classList.toggle("kb",on);p.classList.toggle("k2",on&&h<290);p.classList.toggle("k3",on&&h<175);b.toggle("qzkb",on);
  if(on){p.style.setProperty("--vt",Math.round(t)+"px");p.style.setProperty("--vh",Math.floor(h)+"px");}
}
(function(){
  var v=window.visualViewport;if(v){v.addEventListener("resize",bzKb);v.addEventListener("scroll",bzKb);}
  window.addEventListener("resize",bzKb);$("bzIn").addEventListener("focus",bzKb);$("bzIn").addEventListener("blur",function(){setTimeout(bzKb,0);});
})();
var RPE=["✌️","✊","✋"],RPN=["가위","바위","보"];
function dots(n){return "●●●".slice(0,n)+"○○○".slice(0,BK.TRY-n);}
function set(id,h){var e=$(id);if(e._h!==h){e._h=h;e.innerHTML=h;}}
function bzBox(g,mine,mp,over){
  if(bzQ!==qkey()){bzQ=qkey();$("bzIn").value="";}
  if(bzPr&&(BZ.inq(g,mine)||g.cur&&g.cur.s===mine))bzPr=null;
  var m=bzMine(g,mine),left=mp?BK.TRY-mp.n:0,vs=g.st==="rps"||g.st==="rpr",sub="",show=m==="ans"||m==="wait"&&g.st!=="rpr"?"form":m==="rps"?"rps":vs?"vs":"btn";
  if(over||g.st==="rev"||mine<0&&!vs) show=over||mine<0?"none":"btn";
  var el=$("bz");if(el.className!=="v-"+show)el.className="v-"+show;
  set("bzTry",over?"":(mp?'<span>남은 기회 <b class="dt">'+dots(left)+'</b> <b data-noi18n>'+left+(ENL?"":"번")+'</b></span>':"")+'<span>지금 맞히면 <b class="pt">'+BZ.points(g)+'점</b></span>');
  var hi=over?null:BZ.hint(g);set("bzHint",over?"":hi?hi.map(function(c){return '<i'+(c?' class="c"':"")+'>'+c+'</i>';}).join(""):'<small>틀리면 힌트가 나와요</small>');
  var b=$("bzBtn");b.disabled=m!=="can";
  if(m==="can") sub=g.cur?"누르면 다음 순서로 줄을 서요":touch()?"":"스페이스";
  else if(m==="used") sub="이 문제 기회를 다 썼어요";
  else if(m==="said"||m==="wait") sub=" ";
  else sub=g.st==="pre"?"곧 문제가 나와요":" ";
  if($("bzSub")._h!==sub){$("bzSub")._h=sub;$("bzSub").textContent=sub;}
  if(show==="form"){
    var turn=m==="ans"&&!(bzAn&&bzAn.tn===g.tn),i=$("bzIn"),ph=turn?"답을 쓰세요":m==="ans"?"보냈어요":"내 순서를 기다려요";
    if(i.placeholder!==ph)i.placeholder=ph;$("bzOk").disabled=!turn;$("bzForm").classList.toggle("turn",turn);
  }
  if(show==="rps"){var my=bzRp&&bzRp.rn===g.rn?bzRp.k:-1;Array.prototype.forEach.call($("bzRps").children,function(x,k){x.disabled=my>=0;x.classList.toggle("on",my===k);});}
  if(show==="vs") set("bzVs",g.rp.who.map(function(s){var k=g.rp.k[s],w=g.st==="rpr"&&g.rp.w.length===1&&g.rp.w[0]===s;
    return '<div'+(w?' class="w"':"")+'><i>'+(g.st==="rpr"?(k===undefined?"…":RPE[k]):k===undefined?"❔":"✔")+'</i>'+nk(g,s)+'</div>';}).join(""));
}
function touch(){return matchMedia("(pointer:coarse)").matches;}
function bzInfo(g,mine,mp,qq,over){
  if(over) return "판이 끝났습니다";
  var q=g.q.filter(function(x){return !g.cur||x.s!==g.cur.s;}).map(function(x){return nk(g,x.s);}),nx=q.length?'<div class="src">'+(ENL?'Next: ':'다음 순서: ')+q.join(", ")+'</div>':"",c=g.cur?g.cur.s:-1;
  switch(g.st){
    case "pre": return VO.has()===false&&g.i===0?"이 기기에는 한국어 목소리가 없어 글자로만 나와요":"곧 문제가 나와요. 잘 듣고 알면 바로 누르세요";
    case "read": return mine<0?"구경 중":mp.n>=BK.TRY?"기회를 다 썼어요. 다른 사람을 기다려요":bzAll(g)?"다 읽었어요. 시간 안에 누르세요":"정답을 알면 바로 누르세요";
    case "col": return "누가 먼저 눌렀는지 보는 중…";
    case "rps": return "동시에 눌렀어요! 가위바위보로 정해요";
    case "rpr": return g.rp.w.length===1?nk(g,g.rp.w[0])+'<span>님이 먼저 답해요</span>':"비겼어요. 한 번 더!";
    case "ans": return (c===mine?"<b>내 차례예요!</b> 답을 쓰고 답하기를 누르세요":nk(g,c)+'<span>님이 답을 쓰는 중이에요</span>')+nx;
    case "say": return nk(g,c)+'<span>님이 답했어요</span>'+nx;
    case "wr": return nk(g,c)+'<span class="bad">'+(g.to?"님의 시간이 다 됐어요":BZ.trapped(g)?"님이 함정에 걸렸어요":"님이 틀렸어요")+'</span> <span>'+(g.hn===1?"힌트: 글자 수가 나왔어요":g.hz?"":"힌트: 초성이 하나 나왔어요")+'</span>'+nx;
    case "rev": var w=g.log[g.i];return '<div>정답 <b class="ansL">'+esc(qq.opts[qq.ans])+'</b> · '+(w>=0?'<span>맞힌 사람</span> '+nk(g,w)+' <b class="pt">+'+BZ.points(g)+'점</b>':"아무도 못 맞혔어요")+'</div><div class="src">근거: '+esc(qq.src)+'</div>';
  }
  return "";
}
/* 단상 이름표: 남은 기회(문제마다 새로), 순서 */
function bzSeat(g,p,i,small,over,rk){
  if(over) return ["<i>"+rk[i]+"등</i>",""];
  var at=-1;g.q.forEach(function(x,j){if(x.s===i)at=j;});
  if(g.st==="rev") return [g.log[g.i]===i?"<i>정답!</i>":"",g.log[g.i]===i?" ok":""];
  var d='<i class="dt">'+(small?(at>=0?"":"●")+"<s>×"+(BK.TRY-p.n)+"</s>":dots(BK.TRY-p.n))+'</i>';
  if(g.st==="pre") return [d,""];
  if(g.cur&&g.cur.s===i) return [d,g.st==="wr"?" no":" turn"];
  if(at>=0&&(g.st==="col"||g.st==="rps"||g.st==="rpr")) return [d," in"];
  return [d+(at>=0?'<i class="od">'+(at+1)+'</i>':""),at>=0?" in":p.n>=BK.TRY?" out0":""];
}
function bzAct(g,p,i){
  if(g.st==="pre") return "ready";
  if(g.st==="rev"){var w=g.log[g.i];return w===i?"good":p.n?"bad":w>=0?"clap":"ready";}
  if(g.cur&&g.cur.s===i) return g.st==="wr"?"bad":"picked";
  return BZ.inq(g,i)?"picked":"think";
}
/* 말풍선: 답하는 사람 머리 위. 쓰는 동안 …, 답하면 그 답, 틀리면 빨간 X, 맞으면 초록 동그라미 */
function bzBub(g,over){
  var e=$("bub"),on=!over&&g.cur&&(g.st==="ans"||g.st==="say"||g.st==="wr"||g.st==="rev"&&g.log[g.i]===g.cur.s),k=on?bzStage(g):"";
  if(!on){if(e._k!==""){e._k="";e.className="";}return;}
  if(e._k!==k){e._k=k;
    e.firstChild.textContent=g.st==="ans"?"…":g.say||(ENL?"Time's up":"시간 초과");
    e.className="on "+(g.st==="ans"?"wri":g.st==="say"?"say":g.st==="wr"?"x":"o");bzBubW=0;
    /* 함정에 걸리면 X 를 보인 뒤 같은 말풍선이 "함정이었습니다!"로 바뀜 */
    if(g.st==="wr"&&BZ.trapped(g))setTimeout(function(){if(e._k!==k)return;e.firstChild.textContent=ENL?"It was a trap!":"함정이었습니다!";e.className="on trap";bzBubW=0;bzPlace();},900);
  }
  bzPlace();
}
var ENL=!!(window.G3I18N&&window.G3I18N.lang==="en");
/* O 는 답을 둘러싸고 X 는 얇게 가로질러, 긴 답도 읽히게 말풍선 크기에 맞춰 그림 */
function bzMark(e,side){
  var v=e.querySelector("svg"),p=v.children,f=parseFloat(e.style.getPropertyValue("--fs"))||20,W=e.offsetWidth+f*1.1,H=e.offsetHeight+(side?f*.35:f*.9),t=Math.max(3,f*.2),a=W/2-t,b=H/2-t;
  v.setAttribute("viewBox","0 0 "+W+" "+H);v.style.width=W+"px";v.style.height=H+"px";
  p[0].setAttribute("d","M"+W/2+" "+t+"a"+a+" "+b+" 0 1 1 -.1 0");
  p[1].setAttribute("d","M"+t*2+" "+t+"L"+(W-t*2)+" "+(H-t));p[2].setAttribute("d","M"+(W-t*2)+" "+t+"L"+t*2+" "+(H-t));
  for(var i=0;i<3;i++)p[i].style.strokeWidth=t;
}
function bzPlace(){
  var e=$("bub");if(!e||!e._k||!isBz(G)||!G.g.cur) return;
  var h=FV.head(G.g.cur.s);if(!h) return;
  /* 둘째 줄부터는 머리 위에 두면 윗사람 이름표를 덮으므로, 윗줄 이름표와 내 이름표 사이에서 사람 옆에 둠 */
  var side=h.r>0,gap=h.base-h.top,x,y,w;
  if(!bzBubW){e.style.setProperty("--fs",Math.round(side?Math.max(12,Math.min(30,(gap-6)/2.02)):Math.max(17,Math.min(34,h.s*.17)))+"px");bzBubW=e.offsetWidth;bzMark(e,side);}
  w=bzBubW;
  if(side){
    var half=Math.min(h.cw*.3,h.s*.2),left=h.x+half+w+8>innerWidth&&h.x-Math.max(8,$("crowd").getBoundingClientRect().left)>innerWidth-h.x;
    x=left?h.x-half-w:h.x+half;x=Math.max(8,Math.min(innerWidth-w-8,x));y=h.top+(gap-e.offsetHeight)/2;
    e.classList.toggle("sr",!left);e.classList.toggle("sl",left);
  }else{x=Math.max(8,Math.min(innerWidth-w-8,h.x-w/2));y=Math.max(52,h.y-e.offsetHeight-4);e.classList.remove("sr","sl");}
  e.style.transform="translate("+x.toFixed(1)+"px,"+y.toFixed(1)+"px)";e.style.setProperty("--tx",Math.max(16,Math.min(w-16,h.x-x)).toFixed(1)+"px");
}
FV.onMove=bzPlace;
if(ENL)$("bzBtn").firstElementChild.textContent="Buzz!";   /* "정답!"은 맞혔다는 말로도 쓰여 사전으로 못 바꿈 */
function bzSound(g,mine,over){
  var k=over?"over":bzStage(g);
  if(k===bzLast){if(g.q.length>bzNq&&!g.q.some(function(x){return x.s===mine;}))SND.sfx("qzother");bzNq=g.q.length;return;}
  var first=bzLast.indexOf(qkey()+":")!==0;bzLast=k;bzNq=g.q.length;bzTk=-1;
  VS.duck(!over&&(g.st==="read"||g.st==="say"||g.st==="wr"));
  if(over){VO.stop();return;}
  if(g.st!=="ans"&&g.st!=="rps"&&document.activeElement===$("bzIn")&&!(bzMine(g,mine)==="wait"))$("bzIn").blur();
  switch(g.st){
    case "pre": VO.stop();FV.mood("idle");break;
    case "read":
      FV.mood("ask");var t=BZ.text(g),at=Math.floor(bzRead(g)/BK.CH);
      if(at<t.length){var a=at;if(a>0)while(a>0&&t[a-1]!==" ")a--;VO.read(t.slice(a),(t.length-at)*BK.CH);}   /* 끊긴 낱말부터 이어 읽음 */
      break;
    case "col": VO.stop();if(!g.q.some(function(x){return x.s===mine;})||first)SND.sfx("qzbuzz");break;
    case "rps": SND.sfx("qzq");break;
    case "rpr": SND.sfx("qzpick");break;
    case "ans": VO.stop();if(g.cur.s===mine){SND.sfx("qzq");$("bzIn").focus({preventScroll:true});}break;
    case "say": SND.sfx("qzclick");VO.answer(g.say);break;
    case "wr": SND.sfx("qzx");FV.mood("bad");setTimeout(function(){if(G&&isBz(G)&&G.g.st==="wr"){if(BZ.trapped(G.g))VO.trap();else VO.judge(false);}},BZ.trapped(g)?900:330);if(g.cur.s===mine)$("bzIn").value="";break;
    case "rev":
      if(g.log[g.i]>=0){SND.sfx("qzo");FV.mood("good");setTimeout(function(){if(G&&isBz(G)&&G.g.st==="rev")VO.judge(true);},430);}else{FV.mood("idle");SND.sfx("qzbad");}
      break;
  }
}
function bzTimer(){
  var g=G.g,el=$("qTimer").firstChild,s=$("qSec"),over=G.phase==="over",f=0,sc="",low=false,l;
  if(!over){
    l=bzLeft();
    if(g.st==="read"){f=1;if(bzAll(g)){f=l/Math.max(1,g.lim-BZ.readMs(g));sc=Math.ceil(l/1000);low=l<3500;}}
    else if(g.st==="ans"||g.st==="rps"){f=l/(g.dl-g.t);sc=Math.ceil(l/1000);low=l<3500;}
    else if(g.st==="pre") f=1;
  }
  el.style.transform="scaleX("+Math.max(0,Math.min(1,f)).toFixed(3)+")";$("qTimer").classList.toggle("low",low);
  if(s.textContent!==String(sc))s.textContent=String(sc);
  if(low&&g.st==="ans"&&sc<=3&&sc>=1&&sc!==bzTk&&g.cur.s===myPi()){bzTk=sc;SND.sfx("qztick");}
}
/* 글자가 한 자씩 나오게, 시간이 다 된 뒤 안내 글이 바뀌게 */
var bzDone="";
setInterval(function(){
  if(!isBz(G)||$("play").hidden||G.phase!=="play") return;
  bzTimer();var g=G.g;
  if(g.st==="read"){bzText();var d=bzStage(g)+bzAll(g);if(d!==bzDone){bzDone=d;paintPlay();}}
  bzResend();
},50);
$("bzBtn").addEventListener("pointerdown",function(e){if(e.button)return;bzPress();});
$("bz").addEventListener("click",function(e){var r=e.target.closest("[data-r]");if(r){bzThrow(+r.dataset.r);return;}if(e.detail===0&&e.target.closest("#bzBtn"))bzPress();if(!e.target.closest("#bzOk"))bzFocus();});
$("bzForm").addEventListener("submit",function(e){e.preventDefault();bzSubmit();});

/* ───── 본 문제 덜 내기 ─────
   문제마다 바뀌지 않는 6글자 번호(QZ.id)로, 내가 본 문제를 이 기기(qz-seen2)와 로그인한 계정(g3q_seen)에 남깁니다.
   대기실에서 사람마다 최근에 본 번호를 방장에게 보내고(판에는 넣지 않음), 방장은 문제마다 "이 방에서 본 사람 수"가
   가장 적은 문제부터 고릅니다. 모두가 다 본 분야만 본 문제가 다시 나옵니다. */
try{localStorage.removeItem("qz-seen");}catch(e){}
var SEEN_SEND=1500,seenBy={},snKey=null,seenRec={},seenPend=[],seenSrv=!NODB,seenBusy=false;
function seenCap(){return Math.max(200,Math.min(1500,Math.floor(QZ.size()*0.6)));}
function seenList(){return (store("qz-seen2")||"").split(",").filter(function(x){return /^[0-9a-z]{6}$/.test(x);});}
function seenSave(L){var o={},out=[];for(var i=L.length-1;i>=0;i--)if(!o[L[i]]){o[L[i]]=1;out.push(L[i]);}out.reverse();store("qz-seen2",out.slice(-seenCap()).join(","));}
function seenAdd(ids){if(!ids.length)return;seenSave(seenList().concat(ids));if(acct&&seenSrv){seenPend=seenPend.concat(ids);}}
function seenPush(){
  if(!acct||!seenSrv||seenBusy||!seenPend.length) return;
  var b=seenPend.slice(0,60);seenBusy=true;
  rpc("g3q_seen_add",{p_ids:b.join(",")}).then(function(){seenPend=seenPend.slice(b.length);seenBusy=false;if(seenPend.length)seenPush();},
    function(e){seenBusy=false;if(e&&/function|not exist|PGRST202|404/i.test((e.message||"")+(e.code||"")))seenSrv=false;});
}
function seenPull(){
  if(!acct||!seenSrv) return;
  rpc("g3q_seen_get",{}).then(function(t){
    var L=String(t||"").split(",").filter(function(x){return /^[0-9a-z]{6}$/.test(x);});
    var mine=seenList(),has={};L.forEach(function(x){has[x]=1;});
    seenPend=seenPend.concat(mine.filter(function(x){return !has[x];})).slice(-300);
    seenSave(L.concat(mine));snKey=null;if(G)paint();seenPush();
  },function(e){if(e&&/function|not exist|PGRST202|404/i.test((e.message||"")+(e.code||"")))seenSrv=false;});
}
/* 화면에 나온 문제를 남김(앉아 있는 사람만, 문제가 나올 때마다) */
function seenTrack(){
  if(!G||G.phase==="lobby"||!G.g||myPi()<0) return;
  var g=G.g,k=G.gid,add=[];if(!seenRec.hasOwnProperty(k)){seenRec={};seenRec[k]=-1;}var r=seenRec[k];
  var top=g.st==="pre"?-1:Math.min(g.i,g.qs.length-1);
  for(var i=r+1;i<=top;i++){var id=QZ.id(g.qs[i]);if(id)add.push(id);}
  if(add.length){seenRec[k]=top;seenAdd(add);}
  if(G.phase==="over") seenPush();
}
/* 대기실에서 방장에게 내가 본 번호 보내기(방장·판·라운드가 바뀔 때마다 한 번) */
function seenSend(){
  if(!room||!G||G.phase!=="lobby"||room.isHost()||room.watchOnly||!G.players.some(function(p){return p.id===me;})) return;
  var key=G.code+"|"+G.host+"|"+(G.gid||"");if(key===snKey) return;snKey=key;
  room.act({t:"sn",s:seenList().slice(-SEEN_SEND).join(",")});
}
function seenTake(from,s){
  if(typeof s!=="string"||s.length>SEEN_SEND*7+10) return;
  var o={};s.split(",").forEach(function(x){if(/^[0-9a-z]{6}$/.test(x))o[x]=1;});seenBy[from]=o;
}
function seenCount(){
  var c={},mine={};seenList().forEach(function(x){mine[x]=1;});
  G.players.forEach(function(p){if(p.bot)return;var o=p.id===me?mine:seenBy[p.id];if(!o)return;for(var x in o)c[x]=(c[x]||0)+1;});
  return c;
}
function hostStart(){
  var rm=room;if(!rm||!G) return;
  var bz=G.opts.md==="buzz",p=bz?BZ.pick(rnd,seenCount(),qn(G.opts)):QZ.pick(rnd,seenCount());
  rm.act({t:"start",qs:p.qs,pm:p.pm,srv:SRV&&!G.solo&&users()>=2?1:0});
}

/* ───── 서버 기록 ─────
   로그인한 사람이 둘 이상인 방: 판이 끝나면 각자 모두의 결과(등수·맞힌 수·시간·탈락한 문제)를 서버에 알리고, 알린 결과가 모두 같을 때만 순위에 남습니다.
   봇하고만 한 판(봇 1~7명): 로그인한 사람은 결과를 올립니다(적은 포인트, 하루 상한). */
var SRV=!NODB&&(((N.NS==="live"||(N.PV&&N.NS==="pv"))&&!/^zz/i.test(me))||Q.has("srv")),sv=null,pracFor=null;
function rpc(n,a){return N.sb().then(function(c){return c.rpc(n,a);}).then(function(r){if(r.error)throw r.error;return r.data;});}
function scidOf(id){return String(id).toLowerCase().replace(/[^a-z0-9]/g,"").slice(0,40);}
function scid(){return scidOf(me);}
function users(){var n=0;G.players.forEach(function(p){if(!p.bot&&p.u)n++;});return n;}
function humans(g){var n=0;for(var i=0;i<g.P.length;i++)if(!g.P[i].bot)n++;return n;}
/* 기록에 남는 모드 글자: 끝까지 f, 탈락 s, 버저 b10·b20·b30(문제 수) */
function recMd(g){return isBz(G)?"b"+g.qs.length:g.md==="surv"?"s":"f";}
function statOf(p){var o={c:p.c,t:Math.min(9999,Math.round(p.t/100)),o:p.out>=0?p.out+1:0};if(isBz(G))o.p=p.pt;return o;}
function resOf(g){
  var rk=g.rk||rkOf(g),o={};
  g.P.forEach(function(p,i){if(p.bot)return;var k=scidOf(p.id);if(k.length<8)return;o[k]=Object.assign({r:rk[i]},statOf(p));});
  return o;
}
function srvMine(){
  if(!G.srv||!G.g||myPi()<0) return;
  var gid=G.gid,g=G.g;
  if(!sv||sv.gid!==gid){
    var s=sv={gid:gid,key:G.code+":"+gid,secret:null,rep:false,closing:false};
    s.p=(scid().length<8?Promise.reject():rpc("g3q_open",{p_key:s.key,p_cid:scid(),p_md:recMd(g),p_qt:g.qt/1000,p_n:g.P.length})).then(function(d){if(!d||!d.secret)throw new Error("open");s.secret=d.secret;});
    s.p.then(null,function(){s.bad=true;});
  }
  var s2=sv;if(s2.bad||s2.rep||G.phase!=="over") return;
  s2.rep=true;var res=resOf(g);
  s2.p.then(function(){return rpc("g3q_report",{p_key:s2.key,p_cid:scid(),p_secret:s2.secret,p_res:res});})
    .then(function(){s2.ok=true;srvClose(s2,0);},function(){});
}
function srvClose(s,n){
  if(s.closing&&n===0) return;s.closing=true;
  rpc("g3q_close",{p_key:s.key,p_cid:scid(),p_secret:s.secret}).then(function(r){
    if(r&&r.wait&&n<8) setTimeout(function(){srvClose(s,n+1);},4000); else srvAfter(r&&r.saved>0);
  },function(){if(n<6)setTimeout(function(){srvClose(s,n+1);},5000);});
}
function srvAfterGame(){srvPractice();}
function srvPractice(){
  if(!SRV||!acct||!G||!G.g||pracFor===G.gid) return;
  var g=G.g,mine=myPi();if(mine<0||humans(g)!==1||g.P.length<2||g.P.length>8) return;
  pracFor=G.gid;
  var lv=3,p=g.P[mine],rk=g.rk||rkOf(g);
  g.P.forEach(function(q){if(q.bot)lv=Math.min(lv,q.bot);});
  rpc("g3_practice_add",{p_game:"quiz",p_mode:recMd(g)+"-"+g.qt/1000,p_key:"solo-"+G.gid,p_level:lv===1?"easy":lv===3?"hard":"normal",
    p_bots:g.P.length-1,p_rank:rk[mine],p_score:p.c,p_stat:statOf(p)}).then(function(){srvAfter(true);},function(){});
}
function srvAfter(saved){
  if(!acct||!saved) return;
  rpc("g3q_claim",{}).then(function(a){
    if(a&&a.length) say("업적 달성: "+a.map(function(x){return x.name+" (+"+x.points+"P)";}).join(", "));
    return rpc("claim_level_rewards",{});
  }).then(function(l){if(l&&l.length) setTimeout(function(){say("레벨 보상: "+l.map(function(x){return x.name;}).join(", "));},2800);},function(){});
}

/* ───── 순위 · 전적 · 업적 화면 ───── */
var recTab="rank",recPer="week";
var PERN={day:"오늘",week:"이번 주",month:"이번 달",all:"전체"};
function recOpen(){
  sheetOpen=false;$("mTitle").textContent="퀴즈쇼 기록";
  $("mBody").innerHTML='<div class="seg" id="recTabs" style="word-break:keep-all">'+[["rank","순위"],["best","많이 맞힌 순"],["buzz","버저 점수"],["hist","내 전적"],["ach","업적"]].map(function(t){return '<button data-tab="'+t[0]+'"'+(recTab===t[0]?' class="on"':'')+'>'+t[1]+'</button>';}).join("")+'</div>'+
    '<div class="seg" id="recPer" style="margin-top:6px"'+(recTab==="rank"||recTab==="best"||recTab==="buzz"?"":" hidden")+'>'+Object.keys(PERN).map(function(k){return '<button data-per="'+k+'"'+(recPer===k?' class="on"':'')+'>'+PERN[k]+'</button>';}).join("")+'</div><div id="recBox" class="sheetwrap" style="margin-top:8px;min-height:120px"><p class="dim">불러오는 중…</p></div>';
  $("mBtns").innerHTML='<button class="btn" id="mClose">닫기</button>';$("modal").hidden=false;
  var tab=recTab,per=recPer,box=$("recBox");
  function put(h){if(recTab===tab&&recPer===per&&$("recBox")===box)box.innerHTML=h;}
  function none(t){put('<p class="dim">'+t+'</p>');}
  function fail(){none("기록을 불러오지 못했습니다. (서버 준비 중이거나 인터넷 문제)");}
  if(NODB){none("서버를 쓰지 않는 시험 주소입니다.");return;}
  if(tab==="hist"&&!acct){none("로그인하면 내 전적이 남습니다.");return;}
  if(tab==="rank") rpc("g3_rank_board",{p_game:"quiz",p_period:per,p_friends:false}).then(dprep).then(function(a){
    if(!a||!a.length) return none("아직 기록이 없습니다. 사람끼리 한 판(로그인한 사람 2명 이상)이 순위에 들어갑니다.");
    put('<table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>1등</th><th>판 수</th><th>평균 등수</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm">'+rkn(r)+'</td><td class="big">'+r.wins+'</td><td class="num">'+r.games+'</td><td class="num">'+r.avg_rank+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else if(tab==="best") rpc("g3q_best_board",{p_period:per}).then(dprep).then(function(a){
    if(!a||!a.length) return none("아직 기록이 없습니다. 사람끼리 한 판이나 봇전(봇 1명 이상)이 들어갑니다.");
    put('<table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>가장 많이 맞힘</th><th>평균</th><th>판 수</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm">'+rkn(r)+'</td><td class="big">'+r.best+'/30</td><td class="num">'+r.avg+'</td><td class="num">'+r.games+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else if(tab==="buzz") rpc("g3q_buzz_board",{p_period:per}).then(dprep).then(function(a){
    if(!a||!a.length) return none("아직 기록이 없습니다. 버저 모드로 사람끼리 한 판이나 봇전(봇 1명 이상)이 들어갑니다.");
    put('<table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>최고 점수</th><th>평균</th><th>판 수</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm">'+rkn(r)+'</td><td class="big">'+r.best+'</td><td class="num">'+r.avg+'</td><td class="num">'+r.games+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else if(tab==="hist") rpc("g3_my_history",{p_game:"quiz",p_limit:30}).then(function(a){
    if(!a||!a.length) return none("아직 전적이 없습니다.");
    var BL={"bot:easy":"봇전 쉬움","bot:normal":"봇전 보통","bot:hard":"봇전 어려움",match:"대전"};
    put('<table class="sheet"><thead><tr><th>날짜</th><th>종류</th><th>모드</th><th>등수</th><th>맞힌 수</th><th>점수</th></tr></thead><tbody>'+a.map(function(r){
      var d=new Date(r.at),st=r.stat||{},m=String(r.mode||"");
      return '<tr><td class="num">'+(d.getMonth()+1)+"/"+d.getDate()+'</td><td>'+(BL[r.kind]||"")+'</td><td>'+({s:"탈락",b:"버저"}[m.charAt(0)]||"끝까지")+'</td><td class="num">'+(+r.rank)+"/"+(+r.players)+'</td><td class="num">'+(+st.c||+r.score||0)+'</td><td class="num">'+(m.charAt(0)==="b"?+st.p||0:"-")+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else N.sb().then(function(c){
    return Promise.all([c.from("achievements").select("id,name,descr,hidden,points,sort").eq("game","quiz").order("sort"),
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

/* ───── 상점(무대·보기 단추는 내 화면에만, 이름표는 같은 방 모두에게) ───── */
var CAT={stage:{kind:"qzstage",list:[["classic","밤 무대"],["sunny","아침 스튜디오"],["forest","숲속 무대"],["ocean","바다 무대"],["retro","복고 무대"],["night","별밤 무대"],["gold","황금 무대"],["aurora","오로라 무대"],["galaxy","은하 무대"]]},
  btn:{kind:"qzbtn",list:[["classic","기본 단추"],["mint","박하"],["candy","사탕"],["paper","원고지"],["wood","나무"],["neon","네온"],["gold","황금"],["jewel","보석"],["star","별빛"]]},
  plate:{kind:"qzplate",list:[["classic","기본 이름표"],["red","빨강"],["sky","하늘"],["lime","라임"],["violet","보라"],["gold","황금"],["crown","왕관"]]}};
var ACHN={qz_25:"업적 ‘스물다섯 고개’",qz_c500:"업적 ‘오백 정답’",qz_wins10:"업적 ‘퀴즈 단골 우승’"};
var SLOT={qzstage:"stage",qzbtn:"btn",qzplate:"plate"},BASEL={stage:"classic",btn:"classic",plate:"classic"};
var WHO={stage:"무대는 내 화면에만 보여요",btn:"보기 단추는 내 화면에만 보여요",plate:"이름표는 같은 방 모두의 자리에 보여요"};
function known(tab,k){return CAT[tab].list.some(function(x){return x[0]===k;});}
var LK={},LKQ={},SHOP={tab:"stage",sel:{},by:{},owned:{},eq:Object.assign({},BASEL),bal:null,busy:false,arm:null};
function rowsToLooks(rows){(rows||[]).forEach(function(r){var t=SLOT[r.slot],k=r.data&&r.data.k;if(!t||!known(t,k))return;(LK[r.user_id]=LK[r.user_id]||{})[t]=k;});}
function plateOf(p){
  if(p.bot) return "classic";
  if(p.id===me&&!$("look").hidden) return SHOP.sel.plate||"classic";
  var u=p.id===me&&acct?acct.uid:uidOf(p.id),l=u&&LK[u];return l&&l.plate||"classic";
}
function fetchLooks(){
  if(NODB||!G) return;
  var ids=[];G.players.forEach(function(p){if(p.u&&ids.indexOf(p.u)<0&&!LKQ[p.u])ids.push(p.u);});
  if(G.g)G.g.P.forEach(function(q){var u=uidOf(q.id);if(u&&ids.indexOf(u)<0&&!LKQ[u])ids.push(u);});
  if(!ids.length) return;
  ids=ids.slice(0,60);ids.forEach(function(u){LKQ[u]=1;});
  rpc("g3_looks",{ids:ids}).then(function(rows){ids.forEach(function(u){LK[u]=LK[u]||{};});rowsToLooks(rows);if(G&&G.phase!=="lobby")paintPlay();},function(){ids.forEach(function(u){delete LKQ[u];});});
}
function myLookLoad(){
  if(NODB||!acct) return Promise.resolve();
  return rpc("g3_looks",{ids:[acct.uid]}).then(function(rows){LK[acct.uid]={};rowsToLooks(rows);SHOP.eq=Object.assign({},BASEL,LK[acct.uid]);if($("look").hidden)myLook();},function(){});
}
function shopLoad(){
  if(NODB) return Promise.resolve();
  return N.sb().then(function(c){
    var jobs=[c.from("items").select("id,kind,name,price,data").in("kind",["qzstage","qzbtn","qzplate"])];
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
function setBtn(k){document.body.dataset.qbtn=known("btn",k)?k:"classic";}
function myLook(){FV.setStage(SHOP.eq.stage);setBtn(SHOP.eq.btn);}
function lookNow(){FV.setStage(SHOP.sel.stage);setBtn(SHOP.sel.btn);lookDemo();}
function lookPaint(){
  Array.prototype.forEach.call($("lkTabs").children,function(b){b.classList.toggle("on",b.dataset.t===SHOP.tab);});
  var t=SHOP.tab,sel_=SHOP.sel[t],b=$("lkAct"),s=shopState(t,sel_);
  $("lkList").innerHTML=CAT[t].list.map(function(it){
    var q=shopState(t,it[0]),ic=t==="stage"?'<i style="background:'+swatch(it[0])+'"></i>':t==="btn"?'<i class="btmini" data-qbtn="'+it[0]+'">A</i>':'<i class="plmini pl-'+it[0]+'"></i>';
    return '<button data-k="'+it[0]+'" class="'+(sel_===it[0]?"on ":"")+"s-"+q.st+'">'+ic+'<span>'+it[1]+'</span><small>'+(q.st==="eq"?"장착 중":q.txt)+'</small></button>';
  }).join("");
  $("lkWho").textContent=WHO[t];
  $("lkBal").textContent=NODB?"시험 주소 · 입혀 보기만":!acct?"로그인하면 사고 장착할 수 있어요":SHOP.bal==null?"":"내 포인트 "+SHOP.bal.toLocaleString()+"P";
  b.hidden=false;var can=acct&&!NODB&&!SHOP.busy;
  if(s.st==="eq"){b.textContent="장착 중";b.disabled=true;}
  else if(s.st==="own"){b.textContent="장착";b.disabled=!can;}
  else if(s.st==="buy"){var short=SHOP.bal!=null&&SHOP.bal<s.it.price;b.textContent=short?"포인트 부족 ("+s.it.price+"P)":SHOP.arm===s.it.id?"한 번 더 누르면 삽니다":"사기 "+s.it.price+"P";b.disabled=!can||short;}
  else{b.textContent=s.st==="rew"?s.txt:"준비 중";b.disabled=true;}
  lookDemo();
}
function swatch(k){var d=FV.STAGES[k];return "radial-gradient(circle,"+d.ring2+" 0 18%,"+d.floor+" 20% 55%,"+d.ring+" 57% 62%,"+d.bg+" 64%)";}
/* 상점 견본: 보기 단추 두 개(하나는 정답 모양)와 내 이름표 */
function lookDemo(){
  var d=$("lkDemo");if(!d) return;
  var pl=SHOP.sel.plate||"classic",nm=acct?clean(acct.name):myName();
  d.innerHTML='<div class="qzdemo" data-qbtn="'+(SHOP.sel.btn||"classic")+'"><div class="opt"><b>A</b><span>보기 단추</span></div><div class="opt ok"><b>B</b><span>정답이면 이렇게</span></div>'+
    '<div class="seat me'+(pl!=="classic"?" pl-"+pl:"")+'" style="--c:'+SEATC[0]+'"><span class="n">'+esc(nm)+'</span><span class="s"><b>7</b><u data-k="1">B</u></span></div></div>';
}
function lookPick(k){SHOP.sel[SHOP.tab]=k;SHOP.arm=null;lookNow();lookPaint();}
function lookAct(){
  var t=SHOP.tab,k=SHOP.sel[t],s=k&&shopState(t,k);if(!s||!acct||SHOP.busy)return;
  if(s.st==="buy"){
    if(SHOP.arm!==s.it.id){SHOP.arm=s.it.id;lookPaint();return;}
    SHOP.busy=true;SHOP.arm=null;lookPaint();
    rpc("buy_item",{item:s.it.id}).then(function(){SHOP.owned[s.it.id]=true;SND.sfx("qzbuy");return rpc("my_points",{});})
      .then(function(p){if(p&&typeof p.balance==="number")SHOP.bal=p.balance;},function(e){say("사지 못했습니다. "+(e&&e.message||""));})
      .then(function(){SHOP.busy=false;lookPaint();});
  }else if(s.st==="own"){
    SHOP.busy=true;lookPaint();
    rpc("g3_equip_set",{p_slot:CAT[t].kind,p_item:s.def?null:s.it.id}).then(function(){SHOP.eq[t]=k;(LK[acct.uid]=LK[acct.uid]||{})[t]=k;SND.sfx("qzclick");},function(e){say("장착하지 못했습니다. "+(e&&e.message||""));})
      .then(function(){SHOP.busy=false;lookPaint();});
  }
}
function lookOpen(){
  if(locked()||!FV.ready())return;
  SHOP.sel=Object.assign({},SHOP.eq);SHOP.arm=null;
  show("look");FV.play();lookNow();lookPaint();
  shopLoad().then(function(){if(!$("look").hidden){SHOP.sel=Object.assign({},SHOP.eq,SHOP.sel);lookPaint();}});
}
function lookClose(){FV.demo();myLook();show("home");}

/* ───── 소리: 켬/효과음만/끔과 배경음·효과음 조절바는 공통 소리 부품(g3kit/snd.js)이 그림(첫 화면·대기실, 게임 화면은 소리 단추) ───── */
function sndLabel(){var t=SND.label();$("bSnd").textContent=t;$("bSnd0").textContent=t;}

/* ───── 버튼 ───── */
function on(id,ev,f){$(id).addEventListener(ev,f);}
function paintSolo(){
  [["sN","n"],["sLv","lv"],["sQt","qt"],["sNq","nq"]].forEach(function(a){var s=$(a[0]);if(s)Array.prototype.forEach.call(s.children,function(b){b.classList.toggle("on",+b.dataset.v===solo[a[1]]);});});
  var m=$("sMd");if(!m) return;
  Array.prototype.forEach.call(m.children,function(b){b.classList.toggle("on",b.dataset.v===solo.md);});
  var bz=solo.md==="buzz";$("sNqB").hidden=!bz;$("sQtH").textContent=bz?QTH:"문제마다 생각할 시간";
  $("sTop").textContent="봇과 겨뤄요. 봇 없이 혼자 풀어 볼 수도 있어요(봇이 없으면 기록은 안 남아요).";
  $("sMdD").textContent=bz?BZD:solo.md==="surv"?"틀리거나 시간 안에 못 고르면 탈락해요. 살아남은 사람이 있는 동안 30번째 문제까지 계속해요.":"틀려도 30문제를 끝까지 풀어요. 많이 맞힌 사람이 1등이에요.";
}
on("bSolo","click",function(){
  if(locked()) return;
  sheetOpen=false;$("mTitle").textContent="혼자 하기";
  $("mBody").innerHTML='<p class="dim" id="sTop"></p>'+
    '<h2>모드</h2><div class="seg" id="sMd"><button data-v="full">끝까지 30문제</button><button data-v="surv">틀리면 탈락</button><button data-v="buzz">버저</button></div><p class="dim" id="sMdD"></p>'+
    '<div id="sNqB"><h2>문제 수</h2><div class="seg" id="sNq">'+NQS.map(function(n){return '<button data-v="'+n+'">'+n+'문제</button>';}).join("")+'</div></div>'+
    '<h2 id="sQtH">문제마다 생각할 시간</h2><div class="seg" id="sQt">'+QTS.map(function(n){return '<button data-v="'+n+'">'+n+'초</button>';}).join("")+'</div>'+
    '<h2>봇 수</h2><div class="seg" id="sN">'+[0,1,3,5,7].map(function(n){return '<button data-v="'+n+'">'+(n?n+"명":"혼자")+'</button>';}).join("")+'</div>'+
    '<h2>봇 수준</h2><div class="seg" id="sLv">'+[1,2,3].map(function(l){return '<button data-v="'+l+'">'+LVN[l]+'</button>';}).join("")+'</div>';
  paintSolo();
  $("mBtns").innerHTML='<button class="btn pri" id="mSolo">시작</button><button class="btn ghost" id="mClose">닫기</button>';$("modal").hidden=false;
});
on("bMake","click",startRoom);
on("bJoin","click",function(){joinRoom($("code").value);});
on("rooms","click",function(e){var b=e.target.closest("[data-code]");if(b){if(b.dataset.w==="1")N.wantWatch=1;joinRoom(b.dataset.code);}});
on("bLeave","click",leave);
on("bQuit","click",function(){if(G&&G.phase==="play"&&myPi()>=0&&!confirm("판에서 나갈까요? 남은 문제는 못 고른 것으로 처리돼요."))return;leave();});
on("bStart","click",hostStart);
on("opts","click",function(e){var b=e.target.closest(".opt");if(b&&!b.disabled)pick(+b.dataset.k);});
window.addEventListener("keydown",function(e){
  if($("play").hidden||e.target.closest&&e.target.closest("input,textarea,select"))return;
  var k="abcd".indexOf(String(e.key).toLowerCase());if(k<0)k="1234".indexOf(e.key);
  if(isBz(G)){bzKey(e);return;}
  if(k>=0&&canPick()){e.preventDefault();pick(k);}
});
on("bBot","click",function(){room.act({t:"bot+"});});
on("rPlayers","click",function(e){var b=e.target.closest("[data-del]");if(b)room.act({t:"bot-",id:b.dataset.del});});
on("rPlayers","change",function(e){var s=e.target.closest("[data-bot]");if(s)room.act({t:"botlv",id:s.dataset.bot,lv:+s.value});});
on("oMd","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",md:b.dataset.v});});
on("oNq","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",nq:+b.dataset.v});});
on("oQt","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",qt:+b.dataset.v});});
on("oPub","change",function(e){room.act({t:"opts",pub:e.target.checked});});
on("bCopy","click",function(){
  var u=location.origin+location.pathname+location.search+"#"+G.code;
  if(navigator.clipboard) navigator.clipboard.writeText(u).then(function(){say("초대 링크를 복사했습니다.");},function(){say(u);}); else say(u);
});
on("bRec","click",recOpen);
on("bLook","click",lookOpen);
on("lkBack","click",lookClose);
on("lkAct","click",lookAct);
$("lkTabs").addEventListener("click",function(e){var b=e.target.closest("button");if(b){SHOP.tab=b.dataset.t;SHOP.arm=null;lookPaint();}});
$("lkList").addEventListener("click",function(e){var b=e.target.closest("button");if(b)lookPick(b.dataset.k);});
on("mBody","click",function(e){
  var b=e.target.closest("[data-tab],[data-per]");
  if(b){if(b.dataset.tab)recTab=b.dataset.tab;else recPer=b.dataset.per;recOpen();return;}
  var sh=e.target.closest("[data-sh]");
  if(sh){sheetRev=sh.dataset.sh==="1";openSheet(G&&G.phase==="over");return;}
  var md=e.target.closest("#sMd [data-v]");
  if(md){solo.md=mdOf(md.dataset.v);store("qz-md",solo.md);paintSolo();return;}
  var s=e.target.closest("#sN [data-v],#sLv [data-v],#sQt [data-v],#sNq [data-v]");
  if(s){var k=s.parentNode.id==="sN"?"n":s.parentNode.id==="sLv"?"lv":s.parentNode.id==="sNq"?"nq":"qt";solo[k]=+s.dataset.v;store("qz-"+(k==="n"?"bn":k),String(solo[k]));paintSolo();}
});
on("bSheet","click",function(){if(G&&G.g){sheetRev=false;openSheet(G.phase==="over");}});
on("mBtns","click",function(e){
  var id=e.target.id;
  if(id==="mClose"){sheetOpen=false;sheetRev=false;$("modal").hidden=true;}
  else if(id==="mAgain"){sheetRev=false;room.act({t:"again"});}
  else if(id==="mLeave"){leave();}
  else if(id==="mSolo"){$("modal").hidden=true;startSolo();}
});
function sndNext(){SND.setMode(SND.mode()+1);sndLabel();SND.sfx("qzclick");}
on("bSnd","click",sndNext);on("bSnd0","click",sndNext);
on("nick","change",function(){store("g3-name",myName());});
/* 남은 시간, 보낸 답 다시 보내기(방장이 못 받았을 때) */
setInterval(function(){
  if(!G||!G.g||$("play").hidden){if(document.body.classList.contains("wbar"))document.body.classList.remove("wbar");return;}
  timerPaint();
  var w=$("g3watch"),wb=!!(w&&!w.hidden);if(document.body.classList.contains("wbar")!==wb)document.body.classList.toggle("wbar",wb);
  if(sent&&room&&G.phase==="play"&&G.g.st==="ask"&&sent.key===qkey()&&Date.now()-sent.at>1500){var p=G.g.P[myPi()];if(p&&p.k<0){sent.at=Date.now();room.act({t:"ans",gid:G.gid,i:G.g.i,k:sent.k,ms:Math.round(sent.ms)});}}
},200);
window.addEventListener("resize",function(){if(G&&G.g&&!$("play").hidden){bzBubW=0;$("seats")._h="";paintPlay();infoFit();}});

/* ───── 시작 ───── */
$("nick").value=clean(Q.get("name")||store("g3-name")||("손님"+Math.floor(100+Math.random()*900)));
window.G3CHAT.init({cid:me,name:myName,say:say});
N.account().then(function(a){if(!a)return;acct=a;seenPull();if(room&&G&&G.phase==="lobby")room.act({t:"hello",name:clean(a.name),u:a.uid});myLookLoad().then(function(){if($("look").hidden)myLook();});$("nick").value=clean(a.name);$("nick").disabled=true;$("nick").title="로그인한 계정의 별명입니다";});
SND.play("quiz");sndLabel();
FV.init($("cv")).then(function(){myLook();paint();if(Q.has("look")&&!location.hash&&!G)N.account().then(function(){setTimeout(function(){if(!G&&$("look").hidden)lookOpen();},50);});},function(){say("3D 도구를 받지 못했습니다. 인터넷을 확인하고 새로고침해 주세요.");paint();});
if(Q.has("debug")) window.__g3={state:function(){return G;},room:function(){return room;},me:me,pick:pick,can:canPick,vol:VS};
var h0=location.hash.replace("#","");
if(h0.length===5&&!NODB&&window.G3PVLOCK){window.addEventListener("g3pvopen",function(){if(!room)joinRoom(h0);});startWatch();}
else if(h0.length===5&&(!NODB||N.MODE==="bc")) joinRoom(h0); else startWatch();
window.addEventListener("g3deco",function(){try{paint();}catch(e){}});
})();
