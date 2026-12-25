/* 도깨비 야시장 핀볼: 방 규칙(방장 쪽)과 화면 연결. 판 규칙·물리는 engine.js(PB), 3D 는 view.js(PV).
   - 각자 자기 기기에서 자기 판을 침(서로 부딪히지 않음). 다른 사람 공은 반투명 색 구슬로 내 판 위에 겹쳐 보임.
   - 판이 진행 중이어도 언제든 들어와(난입) 공 3개로 처음부터 칠 수 있음(8명까지). 관전도 가능.
   - 모두가 맞힌 횟수가 모이면 "잔치"가 열려 방 전체가 한동안 점수 2배(방장이 시각을 정해 알림).
   - 공 위치는 1초에 4번, 표본 4개씩 묶어 방에 뿌림(k:"pb"). 방장은 그 안의 점수·공 번호를 판에 적음.
   - 초안: 방장은 점수를 다시 계산해 보지 않음(각자 기기 계산을 믿음). */
(function(){
"use strict";
var PB=window.PB,N=window.G3NET,Q=N.Q,me=N.cid(),PV=window.PV,SND=window.G3SND,L=PB.L;
var BOTN=["봇 초롱","봇 방망이","봇 엿가락","봇 호떡","봇 감투","봇 달고나","봇 풍경"];
var LVN={1:"쉬움",2:"보통",3:"어려움"},DBG=Q.has("debug"),NODB=Q.has("nodb"),MAXP=8,ABS=20000,IDLE=90000,PARTY_MS=25000;
var lateWant=false,lateJoin=Q.has("fj"),acct=null,room=null,G=null,watch=null,overFor=null,sheetOpen=false,msgT=0,toastT=0;
var solo={n:+store("pb-bn")||0,lv:+store("pb-lv")||2,b5:store("pb-b5")==="1"};
if(!(solo.n>=0&&solo.n<=7))solo.n=0;if(!LVN[solo.lv])solo.lv=2;
var showGh=store("pb-gh")!=="0";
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
function fmt(n){return Math.floor(n).toLocaleString();}
var SEATC=["#ff7a5c","#ffc53a","#3fd0a8","#8a8ef0","#f08ac8","#5fc8f0","#b4e04a","#e0a060"];

/* ───── 방장 쪽 규칙 ───── */
var absent={},botR={},dirty=false;
function seatOf(G,id){if(!G||!G.g)return -1;for(var i=0;i<G.g.P.length;i++)if(G.g.P[i].id===id)return i;return -1;}
function newP(p,now){return {id:p.id,name:p.name,bot:p.bot||0,j:now,sc:0,bn:1,dead:0,at:now,c:0,c0:0,m:0,rp:0,jk:0,mb:0};}
function reduce(G,from,a){var r=reduce0(G,from,a);if(r!==false)G.hn=Date.now();return r;}
function reduce0(G,from,a){
  var host=from===G.host,i,g=G.g,now=Date.now(),p;
  switch(a.t){
    case "hello":
      for(i=0;i<G.players.length;i++) if(G.players[i].id===from){ if(G.phase==="lobby"){G.players[i].name=clean(a.name);G.players[i].u=uidOk(a.u);} return true; }
      if(G.players.length>=MAXP) return false;
      if(G.phase==="play"&&a.late&&g&&seatOf(G,from)<0){      /* 난입: 진행 중인 판에 새 자리 */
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
      if(typeof a.b5==="boolean"){G.opts=G.opts||{};G.opts.b5=a.b5;}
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
      if(!host||G.phase!=="lobby"||G.players.length<1) return false;
      if(acct)G.players.forEach(function(p){if(p.id===me&&!p.u)p.u=acct.uid;});
      G.gid=String(Math.floor(now/100));
      G.g={t0:now,nb:G.opts&&G.opts.b5?5:3,P:G.players.map(function(p){return newP(p,now);}),pg:0,pe:0,pn:0,over:0,rk:null};
      G.phase="play";absent={};botR={};
      return true;
    case "fin":                                    /* 내 판 끝 */
      if(G.phase!=="play"||a.gid!==G.gid) return false;
      i=seatOf(G,from);if(i<0) return false;p=g.P[i];if(p.dead||p.bot) return false;
      p.sc=Math.max(0,Math.min(99999999,a.s|0));p.rp=a.rp|0;p.jk=a.jk|0;p.mb=a.mb|0;p.bn=g.nb;p.dead=1;p.at=now;return true;
    case "again":
      if(!host||G.phase!=="over") return false;
      G.phase="lobby"; G.g=null; return true;
  }
  return false;
}
/* 공 위치 묶음(k:"pb")에 실려 온 점수·공 번호를 판에 적음(방장만) */
function hostPos(from,a){
  if(!G||G.phase!=="play"||!G.g||a.gid!==G.gid) return;
  var i=seatOf(G,from);if(i<0) return;var p=G.g.P[i];if(p.dead||p.bot) return;
  p.sc=Math.max(0,Math.min(99999999,a.s|0));p.bn=Math.max(1,Math.min(G.g.nb,a.n|0));p.c=Math.max(p.c,a.c|0);p.m=a.m|0;p.at=Date.now();delete absent[from];dirty=true;
}
/* 봇: 방장 기기에서 실제로 한 판을 침(시간만큼 걸음을 진행) */
function botsAdvance(now){
  if(!G||G.phase!=="play"||!G.g||!room||!room.isHost()) return;
  var g=G.g,pm=now<g.pe?2:1;
  for(var i=0;i<g.P.length;i++){var p=g.P[i];if(!p.bot||p.dead)continue;
    var k=G.gid+":"+p.id,b=botR[k];
    if(!b){b=botR[k]={R:PB.newRun(1+Math.floor(Math.random()*90000),{balls:g.nb}),t:now};
      if(p.sc>0){b.R.score=p.sc;b.R.ballNo=p.bn;}}              /* 방장이 바뀌었을 때: 점수·공 번호는 이어 감 */
    var R=b.R,n=Math.min(480,Math.floor((now-b.t)/1000*120));if(n<=0)continue;b.t+=n/120*1000;if(now-b.t>4000)b.t=now;
    R.pm=pm;
    while(n-->0&&!R.dead)PB.step(R,PB.bot(R,p.bot,Math.random));
    p.sc=R.score;p.bn=Math.min(g.nb,R.ballNo);p.c=R.pc;p.m=bits(R);p.rp=R.tot.ramp;p.jk=R.tot.jack;p.mb=R.tot.mb;p.at=now;
    if(R.dead)p.dead=1;
    dirty=true;
  }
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
  botsAdvance(now);
  var alive=0,hum=0;
  for(i=0;i<g.P.length;i++){p=g.P[i];if(p.dead)continue;
    if(!p.bot){var here=ctx.solo||ctx.present[p.id];
      if(here) delete absent[p.id]; else if(!absent[p.id]) absent[p.id]=now;
      if((!here&&now-absent[p.id]>ABS)||(!ctx.solo&&now-p.at>IDLE)){p.dead=1;p.gone=1;ch=true;continue;}}
    alive++;if(!p.bot)hum++;
  }
  /* 잔치: 모두가 맞힌 횟수를 모음. 다 차면 방 전체 점수 2배 */
  var add=0;for(i=0;i<g.P.length;i++){p=g.P[i];if(p.c>p.c0){add+=p.c-p.c0;p.c0=p.c;}}
  if(now>=g.pe){
    if(add){g.pg+=add;ch=true;}
    var need=partyNeed(g);
    if(g.pg>=need&&alive){g.pg=0;g.pe=now+PARTY_MS;g.pn=(g.pn||0)+1;ch=true;}
  }
  /* 사람이 모두 끝나면 봇은 남은 판을 그 자리에서 끝까지 계산 */
  var anyHum=g.P.some(function(q){return !q.bot;});
  if(!alive||(anyHum&&!hum)){
    for(i=0;i<g.P.length;i++){p=g.P[i];if(!p.bot||p.dead)continue;var bb=botR[G.gid+":"+p.id];if(!bb)continue;var RR=bb.R,n=0;RR.pm=1;
      while(!RR.dead&&n++<400000)PB.step(RR,PB.bot(RR,p.bot,Math.random));
      p.sc=RR.score;p.bn=g.nb;p.rp=RR.tot.ramp;p.jk=RR.tot.jack;p.mb=RR.tot.mb;p.dead=1;}
    g.over=1;g.stop=now;g.rk=PB.ranking(g.P);G.phase="over";ch=true;}
  if(dirty){dirty=false;ch=true;}
  return ch;
}
function partyNeed(g){var n=0;g.P.forEach(function(p){if(!p.dead)n++;});return 34+22*Math.max(1,n);}
function newRoomState(){return {v:1,host:me,code:"",pub:true,phase:"lobby",opts:{},players:[{id:me,name:myName(),bot:0,u:acct?acct.uid:null}],g:null,bn:0};}

/* ───── 들어가기·나가기 ───── */
function makeRoom(){
  store("g3-name",myName());
  var late=lateJoin;lateJoin=false;
  return new N.Room({game:"pinball",cid:me,name:myName(),late:late,uid:function(){return acct?acct.uid:null;},reduce:reduce,tick:tick,
    onState:function(g){if(G!==g&&g&&g.hn)skew=g.hn-Date.now();G=g;paint();},
    onChat:function(p){if(p&&p.k==="pb"){onBalls(p);return;}window.G3CHAT.onRoomMsg(p);},
    onError:function(m){say(m);leave();}});
}
var skew=0;
function hnow(){return room&&room.isHost()?Date.now():Date.now()+skew;}
function lateOk(){return !!(G&&!G.solo&&G.phase==="play"&&G.g&&G.players.length<MAXP);}
function joinLate(){
  if(!room||!G||myPi()>=0||!lateOk()) return;
  room.o.late=true;lateWant=true;sayHold("난입하는 중… 공 "+G.g.nb+"개로 처음부터 쳐요.");room.sit();
}
function stopWatch(){if(watch){watch.close();watch=null;}}
function locked(){if(window.G3PVLOCK){say("미리보기는 관리자 계정으로 로그인해야 열립니다.");return true;}return false;}
function startSolo(){
  if(locked()) return;
  stopWatch();room=makeRoom();var s=newRoomState();s.pub=false;s.solo=true;s.opts={b5:!!solo.b5};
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
    $("home").hidden=true;lateWant=!!late;sayHold(late?"난입하는 중… 처음부터 쳐요.":"방에 들어가는 중…");
  });
}
function leave(){
  if(room){room.leave();room=null;}
  window.G3CHAT.setRoom(null);
  G=null;overFor=null;sheetOpen=false;my=null;lateWant=false;gb={};watchId=null;unhold();$("modal").hidden=true;
  if(location.hash) history.replaceState(null,"",location.pathname+location.search);
  PV.demo();myLook();
  paint();startWatch();
}
function startWatch(){
  if(NODB||watch) return;
  watch=N.watchRooms("pinball",me,function(list){
    var el=$("rooms");
    if(!list.length){el.innerHTML='<p class="dim">지금 열려 있는 방이 없습니다.</p>';return;}
    el.innerHTML=list.slice(0,12).map(function(r){var n=+r.n||0,c=esc(r.code),lbl='<span>'+esc(r.name)+'의 방 · '+(r.st?"치는 중":"기다리는 중")+'</span><span>'+n+'/'+MAXP+' ';
      if(!r.st) return '<div class="rmRow"><button class="btn sm" data-code="'+c+'">'+lbl+'들어가기</span></button><button class="btn sm ghost rmW" data-code="'+c+'" data-w="1">관전</button></div>';
      if(n>=MAXP) return '<button class="btn sm" data-code="'+c+'" data-w="1">'+lbl+'관전</span></button>';
      return '<div class="rmRow"><button class="btn sm" data-code="'+c+'" data-late="1">'+lbl+'난입</span></button><button class="btn sm ghost rmW" data-code="'+c+'" data-w="1">관전</button></div>';}).join("");
  });
}

/* ───── 내 판(내 기기에서 바로) ───── */
var my=null,inp={l:0,r:0,p:0},acc=0,hintT=0,party=false;
function myPi(){return seatOf(G,me);}
function ensureMine(){
  var mine=myPi();if(mine<0||!G.g){my=null;return;}
  if(my&&my.gid===G.gid) return;
  var g=G.g,P=g.P[mine],b=new Uint32Array(1);try{crypto.getRandomValues(b);}catch(e){b[0]=Math.floor(Math.random()*4294967296);}
  var R=PB.newRun(1+b[0]%90000,{balls:g.nb});
  my={gid:G.gid,R:R,sent:false,best0:+store("pb-best")||0,newBest:false,t0:Date.now(),smp:[],smpT:0,sendT:0};
  inp.l=inp.r=inp.p=0;acc=0;hintT=Date.now();gb={};watchId=null;
  if(P.dead){R.dead=1;R.score=P.sc;my.sent=true;}
  else if(P.sc>0){R.score=P.sc;R.ballNo=P.bn;}                 /* 새로고침해 돌아왔을 때: 점수·공 번호는 이어 감 */
}
/* 판 모양을 숫자 하나로(관전하는 사람이 불을 그리도록) */
function bits(R){var m=0,i;for(i=0;i<3;i++)if(R.lanes[i])m|=1<<i;for(i=0;i<6;i++)if(R.tg[i])m|=1<<(3+i);
  m|=(R.mult&7)<<9;if(R.open)m|=1<<12;if(R.mb)m|=1<<13;if(R.save>0||R.mbSave>R.f)m|=1<<14;if(R.extra)m|=1<<15;m|=((R.comboT>0?R.combo:0)&7)<<16;return m;}
function sample(R){var a=[(R.fl[0]>0?1:0)|(R.fl[1]>0?2:0)];R.balls.forEach(function(b){if(b.st===1&&!R.auto)return;a.push(Math.round(b.x*1000),Math.round(b.y*1000),Math.round((b.st===2?b.h:b.st===3?-.012:0)*1000));});return a;}
/* 3D 가 매 장마다 부름 */
function frame(dt){
  if(!G||!G.g) return null;
  var now=Date.now(),hn=hnow(),g=G.g,pOn=hn<g.pe;
  if(pOn!==party){party=pOn;if(pOn&&G.phase==="play"){toast("잔치 시작! 모두 점수 2배","good");SND.sfx("pbparty");}}
  if(room&&room.isHost())botsAdvance(now);
  if(DBG&&window.__pbPause){paintHud();return viewState(dt);}
  if(my&&!my.R.dead&&G.phase==="play"){
    var R=my.R;R.pm=pOn?2:1;
    acc+=dt;var n=0;
    while(acc>=PB.DT&&n<8&&!R.dead){acc-=PB.DT;n++;PB.step(R,DBG&&window.__pbAuto?PB.bot(R,window.__pbAuto,Math.random):inp);events(R);}
    if(n>=8)acc=0;
    if(R.dead)finish();
    /* 공 위치 표본: 1초에 16번 모아 4개씩 보냄 */
    if(now-my.smpT>=62){my.smpT=now;my.smp.push(sample(R));}
    if(now-my.sendT>=250||R.dead){my.sendT=now;sendBalls();}
  }
  paintHud();
  return viewState(dt);
}
function sendBalls(){
  if(!my||!room||!G||G.phase!=="play") return;
  var R=my.R,a={t:"chat",k:"pb",f:me,gid:my.gid,s:R.score,n:R.ballNo,c:R.pc,m:bits(R),q:my.smp.slice(-4)};my.smp=[];
  if(room.isHost()){
    hostPos(me,a);
    var o=null;for(var k in botR){if(k.indexOf(G.gid+":")!==0)continue;var id=k.slice(G.gid.length+1),bR=botR[k].R;if(bR.dead)continue;(o=o||{})[id]=[bits(bR),sample(bR)];feed(id,[sample(bR)],bits(bR),250);}
    if(o)a.o=o;
  }
  if(!G.solo&&Object.keys(room.present||{}).length>1)room.send(a);
}
/* ── 다른 사람 공: 받은 표본을 0.3초 늦게, 사이를 이어서 그림 ── */
var gb={},watchId=null;
function feed(id,q,m,span){
  var b=gb[id]||(gb[id]={s:[],m:0}),now=performance.now(),n=q.length;
  for(var i=0;i<n;i++)b.s.push({t:now-(n-1-i)*(span/Math.max(1,n)),a:q[i]});
  if(b.s.length>14)b.s.splice(0,b.s.length-14);
  b.m=m|0;
}
function onBalls(p){
  if(!G||!G.g||p.gid!==G.gid||typeof p.f!=="string"||p.f===me) return;
  if(Array.isArray(p.q)&&p.q.length<=6)feed(p.f,p.q.filter(function(a){return Array.isArray(a)&&a.length<=19;}),p.m,250);
  if(p.o&&p.f===G.host)for(var id in p.o){var v=p.o[id];if(Array.isArray(v)&&Array.isArray(v[1])&&v[1].length<=19)feed(id,[v[1]],v[0],250);}
  if(room&&room.isHost())hostPos(p.f,p);
}
function ghostAt(id){
  var b=gb[id];if(!b||!b.s.length) return null;
  var t=performance.now()-300,s=b.s,i=s.length-1;
  if(t-s[i].t>1500) return null;
  while(i>0&&s[i].t>t)i--;
  var A=s[i].a,B=s[Math.min(s.length-1,i+1)].a,u=s[i+1]?Math.max(0,Math.min(1,(t-s[i].t)/Math.max(1,s[i+1].t-s[i].t))):0,out=[];
  if(A.length!==B.length){B=A;u=0;}
  for(var k=1;k+2<A.length;k+=3){var dx=B[k]-A[k],dy=B[k+1]-A[k+1],far=Math.abs(dx)+Math.abs(dy)>260;
    out.push([(A[k]+(far?0:dx*u))/1000,(A[k+1]+(far?0:dy*u))/1000,(A[k+2]+(far?0:(B[k+2]-A[k+2])*u))/1000]);}
  return {b:out,fl:A[0],m:b.m};
}
var wR=null;
function viewState(dt){
  var g=G.g,mine=myPi(),gh=[],i,p;
  var playing=my&&!my.R.dead&&G.phase==="play";
  /* 누구를 볼지: 내가 치는 중이면 나. 아니면 고른 사람, 없으면 지금 1등(치는 중인 사람) */
  var wi=-1;
  if(!playing){
    for(i=0;i<g.P.length;i++){p=g.P[i];if(p.dead||i===mine)continue;if(p.id===watchId){wi=i;break;}}
    if(wi<0){watchId=null;for(i=0;i<g.P.length;i++){p=g.P[i];if(p.dead||i===mine)continue;if(wi<0||p.sc>g.P[wi].sc)wi=i;}}
  }
  watchSeat=wi;
  if(showGh||!playing)for(i=0;i<g.P.length;i++){p=g.P[i];if(i===mine||p.dead||i===wi)continue;var q=ghostAt(p.id);if(q&&q.b.length)gh.push({c:SEATC[i%8],b:q.b});}
  if(playing){PV.score(fmt(my.R.score),"공 "+my.R.ballNo+"/"+my.R.total,"x"+my.R.mult+(party?" · 잔치":""));return {R:my.R,gh:gh};}
  if(wi>=0){
    var w=g.P[wi],d=ghostAt(w.id);
    if(!wR||wR.id!==w.id)wR={id:w.id,balls:[],fl:[L.FREST,L.FREST],fw:[0,0],lanes:[0,0,0],tg:[0,0,0,0,0,0],mult:1,open:0,mb:0,save:0,extra:0,combo:0,comboT:0,skillOn:0,skill:0,ch:0,spinA:0,f:0,mbSave:0,bLv:0};
    if(d){var m=d.m;wR.balls=d.b.map(function(a){return {x:a[0],y:a[1],h:Math.max(0,a[2]),st:a[2]>.001?2:a[2]<-.001?3:0,vy:1};});
      for(i=0;i<3;i++)wR.lanes[i]=m>>i&1;for(i=0;i<6;i++)wR.tg[i]=m>>(3+i)&1;wR.mult=(m>>9&7)||1;wR.open=m>>12&1;wR.mb=m>>13&1;wR.save=m>>14&1;wR.extra=m>>15&1;wR.combo=m>>16&7;wR.comboT=wR.combo?1:0;
      for(i=0;i<2;i++){var tgA=(d.fl>>i&1)?L.FUP:L.FREST;wR.fl[i]+=(tgA-wR.fl[i])*Math.min(1,dt*30);}}
    PV.score(fmt(w.sc),w.name,"공 "+w.bn+"/"+g.nb);
    return {R:wR,gh:gh};
  }
  if(my){PV.score(fmt(my.R.score),G.phase==="over"?"판 끝":"내 판 끝","");return {R:my.R,gh:gh};}
  return null;
}
var watchSeat=-1;

/* 놀이에서 생긴 일 → 소리·글·그림 */
var spinT=0,wallT=0;
function events(R){
  for(var i=0;i<R.ev.length;i++){var e=R.ev[i];PV.fx(e);
    switch(e.t){
      case "flip":SND.sfx("pbflip");break;
      case "bump":SND.sfx("pbbump");pop(e.x,e.y,e.p);break;
      case "sling":SND.sfx("pbsling");break;
      case "tg":SND.sfx("pbtg");if(!e.d)pop(e.x,e.y,e.p);break;
      case "bank":toast("간판 한 줄 완성! +"+fmt(e.p),"good");SND.sfx("good");break;
      case "bank2":toast("간판 모두 켬! +"+fmt(e.p),"good");SND.sfx("good");break;
      case "open":toast("야시장 개장! 항아리에 공을 넣어요","good");SND.sfx("pbsave");break;
      case "lane":SND.sfx("pblane");break;
      case "lanes":toast("도·깨·비 완성! 보너스 x"+e.m,"good");SND.sfx("good");break;
      case "skill":floatTxt("첫 길 맞히기! +"+fmt(e.p),"good");SND.sfx("good");break;
      case "in":SND.sfx("pblane");break;
      case "out":pop(e.x,e.y,e.p);break;
      case "spin":if(Date.now()-spinT>350){spinT=Date.now();SND.sfx("pbspin");}pop(e.x,e.y,e.p);break;
      case "ramp":SND.sfx("pbramp");floatTxt("구름다리"+(e.c>1?" "+e.c+"연속":"")+" +"+fmt(e.p),"good");break;
      case "jack":SND.sfx("pbjack");toast("대박! +"+fmt(e.p),"good");break;
      case "extra":toast("구름다리 5번! 공 하나 더","good");SND.sfx("good");break;
      case "pot":SND.sfx("pbpot");break;
      case "gift":floatTxt(e.g===0?"항아리 덤 +3,000":e.g===1?"항아리 선물: 공 살리기 15초":e.g===2?"항아리 선물: 간판 하나 켜기":"항아리 선물: 보너스 x"+e.m,"good");break;
      case "mb":toast("도깨비불 멀티볼! 구름다리가 대박","good");SND.sfx("pbmb");break;
      case "mbend":floatTxt("멀티볼 끝","");break;
      case "eject":SND.sfx("pbsling");break;
      case "launch":SND.sfx("pblaunch");hintT=0;break;
      case "drain":SND.sfx("pbdrain");if(window.PBMUS)PBMUS.duck();if(navigator.vibrate)try{navigator.vibrate(25);}catch(_){}break;
      case "save":floatTxt("공 살리기! 다시 나와요","good");SND.sfx("pbsave");break;
      case "bonus":toast("공 보너스 +"+fmt(e.p)+(e.m>1?" (x"+e.m+")":""),"");SND.sfx("pbbonus");break;
      case "again":floatTxt("공 하나 더!","good");break;
      case "ball":floatTxt("공 "+e.n+"/"+R.total,"");hintT=Date.now();break;
      case "wall":if(e.v>1.2&&Date.now()-wallT>90){wallT=Date.now();SND.sfx("pbwall");}break;
    }
  }
}
function finish(){
  if(!my||my.sent) return;my.sent=true;
  var R=my.R,sc=R.score,five=R.total===5;
  SND.sfx("pbend");
  if(!five&&sc>my.best0){store("pb-best",String(sc));my.newBest=my.best0>0;}
  toast((my.newBest?"새 최고 기록! ":"내 판 끝! ")+fmt(sc)+"점",my.newBest?"good":"");
  sendBalls();
  if(room)room.act({t:"fin",gid:my.gid,s:sc,rp:R.tot.ramp,jk:R.tot.jack,mb:R.tot.mb});
}

/* ───── 그리기 ───── */
function show(id){["home","room","play","look"].forEach(function(k){$(k).hidden=k!==id;});document.body.classList.toggle("playing",id==="play");document.body.classList.toggle("looking",id==="look");}
function paint(){
  if(!G){if($("look").hidden)show("home");return;}
  if(holdMsg&&(myPi()>=0||G.phase==="lobby"||!lateWant)){unhold();lateWant=false;}
  if(room&&room.isHost()&&!G.solo){var hp=G.players.filter(function(p){return p.id===G.host;})[0]||G.players[0]||{};room.advertise(G.pub&&G.phase!=="over"?{code:G.code,name:hp.name||"",n:G.players.length,st:G.phase==="lobby"?0:1,lj:lateOk()?1:0}:null);}
  if(G.phase==="lobby"){show("room");paintRoom();$("modal").hidden=true;overFor=null;sheetOpen=false;my=null;PV.demo();return;}
  show("play");ensureMine();PV.play(frame);
  paintChips();margins();
  if(G.phase==="over"&&overFor!==G.gid){overFor=G.gid;srvSave();setTimeout(function(){if(G&&G.phase==="over")openSheet(true);},1200);SND.sfx("over");}
  else if(sheetOpen) openSheet(G.phase==="over");
}
function margins(){var h=$("hud"),t=innerWidth>=900?14:Math.max(70,(h?h.offsetHeight:96)-6);PV.margins(t,44);}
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
  var b5=!!(G.opts&&G.opts.b5),om=$("oBalls");Array.prototype.forEach.call(om.children,function(b){b.classList.toggle("on",+b.dataset.v===(b5?1:0));b.disabled=!host;});
  $("oDesc").textContent="모두 각자 자기 판을 쳐요. 서로 부딪히지 않고, 다른 사람 공은 반투명 색 구슬로 보여요. 모두가 맞힌 횟수가 모이면 잔치가 열려 방 전체가 한동안 점수 2배! 공을 다 쓰면 그 사람의 판은 끝, 모두 끝나면 점수가 높은 순이에요. 치는 중에도 들어와(난입) 처음부터 칠 수 있어요(최대 8명)."+(b5?" 공 5개 판은 순위 기록에 들어가지 않아요.":"");
  $("rInfo").textContent=host?(n<2?"혼자서도 시작할 수 있어요. 봇을 넣거나 친구를 불러 보세요.":""):"방장이 시작하기를 기다리는 중입니다.";
  $("bStart").hidden=!host;
}
function paintChips(){
  var g=G.g,mine=myPi(),rk=g.rk||PB.ranking(g.P);
  $("hChips").innerHTML=g.P.map(function(p,i){
    var sc=i===mine&&my?my.R.score:p.sc;
    var st=p.dead?(p.gone?"자리 비움 · ":"끝 · ")+fmt(sc):fmt(sc)+" · 공 "+(i===mine&&my?my.R.ballNo:p.bn)+"/"+g.nb;
    return '<button class="chip'+(i===mine?" me":"")+(p.dead?" done":"")+(i===watchSeat?" wt":"")+'" data-w="'+esc(p.id)+'" style="--c:'+SEATC[i%8]+'"><span class="n">'+(G.phase==="over"?rk[i]+". ":"")+dnm(p.name,p.id)+'</span><span class="st">'+st+'</span></button>';
  }).join("");
  var hid=g.P.length<2;if($("hChips").hidden!==hid){$("hChips").hidden=hid;margins();}
  if($("bGh").hidden!==hid)$("bGh").hidden=hid;
}
var hudKey="",chipT=0;
function paintHud(){
  if(!G||!G.g) return;
  var g=G.g,mine=myPi(),R=my&&my.R,now=Date.now(),hn=hnow(),i;
  if(now-chipT>500){chipT=now;paintChips();}
  var lead=null;
  for(i=0;i<g.P.length;i++){if(i===mine)continue;if(!lead||g.P[i].sc>lead.sc)lead=g.P[i];}
  var mySc=R?R.score:0,mx;
  if(lead&&lead.sc>mySc) mx='<b>1등</b> '+fmt(lead.sc)+'점 <span class="dim">'+dnm(lead.name,lead.id)+'</span>';
  else if(!lead&&my&&my.best0>mySc&&R.total===3) mx='<b>최고</b> '+fmt(my.best0)+'점 <span class="dim">내 최고</span>';
  else if(R) mx='<b class="mine">1등</b> <span class="mine">'+fmt(mySc)+'점</span> <span class="dim">나</span>';
  else mx=lead?'<b>1등</b> '+fmt(lead.sc)+'점 <span class="dim">'+dnm(lead.name,lead.id)+'</span>':"";
  var left=Math.max(0,g.pe-hn),need=partyNeed(g),pct=left>0?100:Math.min(100,Math.round(g.pg/need*100));
  var pt='<div class="pty'+(left>0?" on":"")+'" title="모두가 맞힌 횟수가 모이면 잔치(점수 2배)"><i style="width:'+(left>0?Math.round(left/PARTY_MS*100):pct)+'%"></i><span>'+(left>0?"잔치 중! 점수 2배 · "+Math.ceil(left/1000)+"초":"잔치 "+pct+"%")+'</span></div>';
  var me_;
  if(R){me_='<div class="sc">'+fmt(R.score)+'</div><div class="bl">공 '+R.ballNo+'/'+R.total+'</div><div class="mu">보너스 x'+R.mult+'</div>'+(R.mb?'<div class="tag">도깨비불</div>':R.open?'<div class="tag">개장</div>':"")+((R.save>0||R.mbSave>R.f)&&!R.dead?'<div class="tag sv">공 살리기</div>':"");}
  else me_="";
  var k=mx+"|"+me_+"|"+pt;
  if(k!==hudKey){hudKey=k;$("hMax").innerHTML=mx;$("hMe").innerHTML=me_;$("hPty").innerHTML=pt;}
  var ft,wn=watchSeat>=0&&g.P[watchSeat]?g.P[watchSeat].name:"";
  if(G.phase==="over") ft="판이 모두 끝났어요";
  else if(mine<0) ft=(wn?esc(wn)+" 님의 판을 보는 중":"관전 중")+(lateOk()?' <button class="btn sm pri" id="bLate">난입하기</button>':"");
  else if(R&&R.dead) ft="내 판은 끝! "+(wn?esc(wn)+" 님의 판을 보며 기다리는 중":"");
  else if(R&&PB.waiting(R)&&!R.auto) ft='<span class="chg"><i style="width:'+Math.round(R.ch*100)+'%"></i></span> 화면을 꾹 눌렀다 떼면 발사 (스페이스)';
  else ft=now-hintT<9000?"화면 왼쪽·오른쪽을 눌러 플리퍼를 쳐요 (Z · / 또는 ← →)":"";
  var el=$("fTurn");if(el._h!==ft){el._h=ft;el.innerHTML=ft;el.classList.toggle("hint",!!ft&&!!R&&!R.dead&&mine>=0);}
}
function floatTxt(t,cls){var el=$("pop");el.textContent=t;el.className="on "+(cls||"");clearTimeout(el._t);el._t=setTimeout(function(){el.className="";},1300);}
function toast(t,cls){var el=$("toast");el.textContent=t;el.className="on "+(cls||"");clearTimeout(toastT);toastT=setTimeout(function(){el.className="";},2400);}
/* 판 위에 뜨는 작은 점수 글(천천히 떠오르며 흐려짐) */
var pops=[],popI=0;
function pop(x,y,p){
  if(!p||p<100) return;
  var box=$("pops");if(pops.length<10){var s=document.createElement("span");box.appendChild(s);pops.push(s);}
  var el=pops[popI++%pops.length],xy=PV.scr(x,y,.04);
  el.textContent="+"+fmt(p);el.className="";el.style.left=xy[0]+"px";el.style.top=xy[1]+"px";void el.offsetWidth;el.className="on"+(p>=1000?" big":"");
}
function sheetHTML(){
  var g=G.g,mine=myPi(),rk=g.rk||PB.ranking(g.P),ord=g.P.map(function(p,i){return i;}).sort(function(a,b){return rk[a]-rk[b]||a-b;});
  return '<div class="sheetwrap"><table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>구름다리</th><th>대박</th><th>점수</th></tr></thead><tbody>'+ord.map(function(i){
    var p=g.P[i],me_=i===mine&&my,sc=me_?my.R.score:p.sc;
    return '<tr'+(i===mine?' class="me"':'')+'><td class="num">'+rk[i]+'</td><td class="nm"><span style="color:'+SEATC[i%8]+'">●</span> '+dnm(p.name,p.id,1)+(p.bot?' <small class="dim">봇</small>':"")+(p.dead?"":' <small class="dim">치는 중</small>')+'</td><td class="num">'+(me_?my.R.tot.ramp:p.rp||0)+'</td><td class="num">'+(me_?my.R.tot.jack:p.jk||0)+'</td><td class="big">'+fmt(sc)+'</td></tr>';
  }).join("")+'</tbody></table></div><p class="dim" style="margin-top:6px">각자 자기 판을 공 '+g.nb+'개로 쳐요. 잔치는 '+(g.pn||0)+'번 열렸어요.</p>';
}
function openSheet(final){
  sheetOpen=true;
  var g=G.g,rk=g.rk||PB.ranking(g.P),w=g.P.filter(function(p,i){return rk[i]===1;}).map(function(p){return p.name;});
  $("mTitle").textContent=final?(g.P.length>1?"결과 · 1등 "+w.join(", "):"결과"):"지금 순위";
  $("mBody").innerHTML=sheetHTML()+(final&&my&&my.newBest?'<p class="good" style="margin-top:6px">내 최고 기록 갱신! 다음엔 이 점수를 넘어 보세요.</p>':"");
  var b="";
  if(final){
    b+=G.host===me?'<button class="btn pri" id="mAgain">'+(G.solo?"다시 하기":"한 판 더")+'</button>':'<p class="dim" style="flex:1 1 100%">방장이 다시 시작하기를 기다리는 중입니다.</p>';
    b+='<button class="btn ghost" id="mLeave">나가기</button><button class="btn ghost" id="mClose">판 보기</button>';
  }else b='<button class="btn" id="mClose">닫기</button>';
  $("mBtns").innerHTML=b;$("modal").hidden=false;
}
function hostStart(){var rm=room;if(!rm||!G) return;rm.act({t:"start"});}

/* ───── 서버 기록: 판이 끝나면 로그인한 사람마다 한 줄(_sql/pinball) ───── */
function rpc(n,a){return N.sb().then(function(c){return c.rpc(n,a);}).then(function(r){if(r.error)throw r.error;return r.data;});}
function dprep(a){return window.G3DECO&&window.G3DECO.prep&&Array.isArray(a)?window.G3DECO.prep(a.map(function(r){return r.user_id;})).then(function(){return a;}):a;}
function rkn(r){var D=window.G3DECO;return D&&r.user_id?D.nameHTML(r.name,r.user_id):esc(r.name);}
var savedFor=null;
function syncBest(){
  if(NODB||!acct) return;
  rpc("g3pb_my_best",{}).then(function(a){var r=a&&a[0];if(!r)return;
    if(+r.best>(+store("pb-best")||0))store("pb-best",String(+r.best));
    if(my&&!my.sent&&+r.best>my.best0)my.best0=+r.best;},function(){});
}
function srvSave(){
  if(NODB||!acct||!G||!G.g||!my||!my.sent||my.gid!==G.gid||savedFor===G.gid) return;
  var g=G.g,mine=myPi();if(mine<0) return;
  var p=g.P[mine],R=my.R;if(p.gone||!R||!R.dead||!R.tot) return;
  savedFor=G.gid;
  var rk=g.rk||PB.ranking(g.P),n=0,lv=0;
  g.P.forEach(function(q){if(q.bot)lv=lv?Math.min(lv,q.bot):q.bot;else n++;});
  var a={p_game:"pinball",p_mode:(g.nb===5?"f":"")+(g.P.length===1?"a1":(G.solo?"s":"r")+Math.min(8,Math.max(1,n))),p_key:("pb-"+(G.code||"solo")+"-"+G.gid).slice(0,60),
    p_level:lv===1?"easy":lv===3?"hard":"normal",p_bots:Math.max(1,Math.min(7,g.P.length-1)),
    p_rank:g.P.length>1?rk[mine]:(R.score>my.best0?1:2),p_score:R.score,
    p_stat:{b:R.tot.bump,g:R.tot.tg,r:R.tot.ramp,j:R.tot.jack,m:R.tot.mb,l:R.tot.lanes,p:R.tot.pot,t:Math.min(3600,Math.ceil(R.f/120)),n:Math.min(8,Math.max(1,n)),pn:g.pn||0}};
  function go(k){rpc("g3_practice_add",a).then(function(){syncBest();
      return rpc("g3pb_claim",{}).then(function(x){if(x&&x.length) say("업적 달성: "+x.map(function(y){return y.name+" (+"+y.points+"P)";}).join(", "));},function(){})
        .then(function(){return rpc("claim_level_rewards",{});}).then(function(l){if(l&&l.length) say("레벨 보상: "+l.map(function(x){return x.name;}).join(", "));},function(){});
    },function(e){if(!k&&/too fast/.test(String(e&&e.message||e))) setTimeout(function(){go(1);},31000);});}
  go(0);
}

/* ───── 기록 화면 ───── */
var recTab="best",recPer="week";
var PERN={day:"오늘",week:"이번 주",month:"이번 달",all:"전체"};
function recOpen(){
  sheetOpen=false;$("mTitle").textContent="도깨비 야시장 핀볼 기록";
  $("mBody").innerHTML='<div class="seg" id="recTabs">'+[["best","높은 점수 순"],["hist","내 전적"],["ach","업적"],["dev","내 최고"]].map(function(t){return '<button data-tab="'+t[0]+'"'+(recTab===t[0]?' class="on"':'')+'>'+t[1]+'</button>';}).join("")+'</div>'+
    '<div class="seg" id="recPer" style="margin-top:6px"'+(recTab==="best"?"":" hidden")+'>'+Object.keys(PERN).map(function(k){return '<button data-per="'+k+'"'+(recPer===k?' class="on"':'')+'>'+PERN[k]+'</button>';}).join("")+'</div><div id="recBox" class="sheetwrap" style="margin-top:8px;min-height:120px"><p class="dim">불러오는 중…</p></div>';
  $("mBtns").innerHTML='<button class="btn" id="mClose">닫기</button>';$("modal").hidden=false;
  var tab=recTab,per=recPer,box=$("recBox");
  function put(h){if(recTab===tab&&recPer===per&&$("recBox")===box)box.innerHTML=h;}
  function none(t){put('<p class="dim">'+t+'</p>');}
  function fail(){none("기록을 불러오지 못했습니다. (인터넷 문제일 수 있어요)");}
  if(tab==="dev"){var bs=+store("pb-best")||0;
    return put('<table class="sheet"><tbody><tr><td>내 최고 점수</td><td class="big">'+(bs?fmt(bs)+"점":"-")+'</td></tr></tbody></table><p class="dim" style="margin-top:8px">공 3개 판의 최고 점수예요.'+(acct?" 로그인한 계정 기록 기준이에요.":" 로그인하지 않으면 이 기기에만 남아요.")+'</p>');}
  if(NODB){none("서버를 쓰지 않는 시험 주소입니다.");return;}
  if(tab==="hist"&&!acct){none("로그인하면 내 전적이 남습니다.");return;}
  if(tab==="best") rpc("g3pb_best_board",{p_period:per}).then(dprep).then(function(a){
    if(!a||!a.length) return none("아직 기록이 없습니다. 로그인하고 치면 순위에 들어가요.");
    put('<table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>최고 점수</th><th>대박</th><th>판 수</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm">'+rkn(r)+'</td><td class="big">'+fmt(r.best)+'</td><td class="num">'+fmt(r.jacks||0)+'</td><td class="num">'+r.games+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else if(tab==="ach") N.sb().then(function(c){
    return Promise.all([c.from("achievements").select("id,name,descr,hidden,points,sort").eq("game","pinball").order("sort"),
      acct?c.from("user_achievements").select("ach_id").eq("user_id",acct.uid):Promise.resolve({data:[]})]);
  }).then(function(r){
    if(r[0].error) return fail();
    var a=r[0].data||[],got={};(r[1].data||[]).forEach(function(x){got[x.ach_id]=1;});
    if(!a.length) return none("업적이 아직 준비 중입니다.");
    put((acct?"":'<p class="dim">로그인하면 업적을 받을 수 있습니다.</p>')+'<table class="sheet"><tbody>'+a.map(function(x){
      var hide=x.hidden&&!got[x.id];
      return '<tr'+(got[x.id]?' class="me"':'')+'><td>'+(got[x.id]?"✔":"")+'</td><td class="nm" style="max-width:none;white-space:normal">'+esc(hide?"숨은 업적":x.name)+'<br><small class="dim" style="font-weight:400">'+esc(hide?"해내면 알 수 있어요":x.descr)+'</small></td><td class="num">'+x.points+'P</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else rpc("g3_my_history",{p_game:"pinball",p_limit:30}).then(function(a){
    if(!a||!a.length) return none("아직 전적이 없습니다.");
    put('<table class="sheet"><thead><tr><th>날짜</th><th>종류</th><th>등수·갱신</th><th>구름다리</th><th>점수</th></tr></thead><tbody>'+a.map(function(r){
      var d=new Date(r.at),st=r.stat||{},m=String(r.mode||"");
      var fv=m.charAt(0)==="f";if(fv)m=m.slice(1);
      var a1=m==="a1",kind=(fv?"공 5개 · ":"")+(a1?"혼자 치기":m.charAt(0)==="r"?"여럿이":"봇과 치기");
      return '<tr'+(a1&&+r.rank===1?' class="me"':'')+'><td class="num">'+(d.getMonth()+1)+"/"+d.getDate()+'</td><td>'+kind+'</td><td class="num">'+(a1?(+r.rank===1?"최고 갱신":"-"):(+r.rank)+"/"+(+r.players))+'</td><td class="num">'+(+st.r||0)+'</td><td class="big">'+fmt(+r.score||0)+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
}

/* ───── 상점(구슬·플리퍼 고무·초롱 빛깔, 내 화면에만). 품목은 서버 items(pbball·pbflip·pblant), 포인트로 사고 g3_equip 에 장착 ───── */
var CAT={ball:{kind:"pbball",list:Object.keys(PV.BALLS).map(function(k){return [k,PV.BALLS[k][0]];})},
  flip:{kind:"pbflip",list:Object.keys(PV.FLIPS).map(function(k){return [k,PV.FLIPS[k][0]];})},
  lant:{kind:"pblant",list:Object.keys(PV.LANTS).map(function(k){return [k,PV.LANTS[k][0]];})}};
var BASEL={ball:"classic",flip:"classic",lant:"classic"};
var SHOP={tab:"ball",sel:{},by:{},owned:{},bal:null,busy:false,arm:null,eq:Object.assign({},BASEL,JSON.parse(store("pb-look")||"{}"))};
function known(t,k){return CAT[t].list.some(function(x){return x[0]===k;});}
function apply(o){PV.setLook(o.ball,o.flip,o.lant);}
function myLook(){apply(SHOP.eq);}
function swatch(t,k){if(t==="ball")return PV.BALLS[k][1];var c=t==="flip"?PV.FLIPS[k][1]:PV.LANTS[k][1];return t==="flip"?"linear-gradient(135deg,#f2efe6 0 38%,"+c+" 39% 100%)":"radial-gradient(circle at 50% 45%,#fff8e0 0 18%,"+c+" 55%,#5a3a20 100%)";}
var FREE={classic:1};
var ACHN={pb_1m:"업적 ‘백만 점’",pb_mb:"업적 ‘도깨비불’",pb_party:"업적 ‘잔치꾼’"};
function saveLook(){store("pb-look",JSON.stringify(SHOP.eq));}
var SLOTT={pbball:"ball",pbflip:"flip",pblant:"lant"};
function shopLoad(){
  if(NODB) return Promise.resolve();
  return N.sb().then(function(c){
    var jobs=[c.from("items").select("id,kind,name,price,data").in("kind",["pbball","pbflip","pblant"])];
    if(acct) jobs.push(rpc("g3_claim_items",{}).then(null,function(){}).then(function(){return rpc("claim_level_rewards",{}).then(null,function(){});})
      .then(function(){return Promise.all([c.from("owned").select("item_id").eq("user_id",acct.uid),rpc("my_points",{}).then(null,function(){return null;}),myLookLoad()]);}));
    return Promise.all(jobs);
  }).then(function(r){
    SHOP.by={};((r[0]&&r[0].data)||[]).forEach(function(it){var t=SLOTT[it.kind],k=it.data&&it.data.k;if(t&&known(t,k))SHOP.by[t+":"+k]=it;});
    if(r[1]){SHOP.owned={};((r[1][0]&&r[1][0].data)||[]).forEach(function(o){SHOP.owned[o.item_id]=true;});
      var pt=r[1][1];SHOP.bal=pt&&typeof pt.balance==="number"?pt.balance:null;}
  },function(){});
}
function myLookLoad(){
  if(NODB||!acct) return Promise.resolve();
  return G3LOAD.wait(rpc("g3_looks",{ids:[acct.uid]}),5000).then(function(rows){
    var got={};(rows||[]).forEach(function(r){var t=SLOTT[r.slot],k=r.data&&r.data.k;if(t&&known(t,k))got[t]=k;});
    ["ball","flip","lant"].forEach(function(t){SHOP.eq[t]=got[t]||"classic";});
    saveLook();if($("look").hidden)myLook();
  },function(){});
}
function shopState(t,k){
  var eq=SHOP.eq[t]===k;
  if(FREE[k]) return {st:eq?"eq":"own",txt:eq?"장착 중":"기본",free:true};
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
  if(s.st==="own"&&(s.free&&(!acct||NODB))){SHOP.eq[t]=k;saveLook();SND.sfx("click");lookPaint();return;}
  if(!acct||NODB) return;
  if(s.st==="buy"){
    if(SHOP.arm!==s.it.id){SHOP.arm=s.it.id;lookPaint();return;}
    SHOP.busy=true;SHOP.arm=null;lookPaint();
    rpc("buy_item",{item:s.it.id}).then(function(){SHOP.owned[s.it.id]=true;SND.sfx("good");return rpc("my_points",{});})
      .then(function(pt){if(pt&&typeof pt.balance==="number")SHOP.bal=pt.balance;},function(e){say("사지 못했습니다. "+(e&&e.message||""));})
      .then(function(){SHOP.busy=false;lookPaint();});
  }else if(s.st==="own"){
    SHOP.busy=true;lookPaint();
    rpc("g3_equip_set",{p_slot:CAT[t].kind,p_item:s.free?null:s.it.id}).then(function(){SHOP.eq[t]=k;saveLook();SND.sfx("click");},function(e){say("장착하지 못했습니다. "+(e&&e.message||""));})
      .then(function(){SHOP.busy=false;lookPaint();});
  }
}
function lookOpen(){
  if(locked()||!PV.ready())return;
  SHOP.sel=Object.assign({},SHOP.eq);SHOP.arm=null;show("look");PV.margins(60,Math.max(180,$("look").querySelector(".lkSheet").offsetHeight+10));PV.demo(true);apply(SHOP.sel);lookPaint();
  shopLoad().then(function(){if(!$("look").hidden){PV.margins(60,$("look").querySelector(".lkSheet").offsetHeight+10);lookPaint();}});
}
function lookClose(){myLook();PV.demo();show("home");}

/* ───── 버튼·입력 ───── */
function sndLabel(){var t=SND.label();$("bSnd").textContent=t;$("bSnd0").textContent=t;}
function on(id,ev,f){$(id).addEventListener(ev,f);}
function paintSolo(){
  [["sN","n"],["sLv","lv"]].forEach(function(a){var s=$(a[0]);if(s)Array.prototype.forEach.call(s.children,function(b){b.classList.toggle("on",+b.dataset.v===solo[a[1]]);});});
  var sb=$("sB");if(sb)Array.prototype.forEach.call(sb.children,function(b){b.classList.toggle("on",+b.dataset.v===(solo.b5?1:0));});
  var w=$("sLvW");if(w)w.hidden=!solo.n;}
on("bSolo","click",function(){
  if(locked()) return;
  sheetOpen=false;$("mTitle").textContent="혼자 하기";
  $("mBody").innerHTML='<h2>공 수</h2><div class="seg" id="sB"><button data-v="0">공 3개</button><button data-v="1">공 5개 (연습)</button></div><p class="dim">공 5개 판은 순위 기록에 들어가지 않아요.</p>'+
    '<h2>봇 수</h2><div class="seg" id="sN">'+[0,1,3,5].map(function(n){return '<button data-v="'+n+'">'+(n?n+"명":"혼자")+'</button>';}).join("")+'</div>'+
    '<div id="sLvW"><h2>봇 수준</h2><div class="seg" id="sLv">'+[1,2,3].map(function(l){return '<button data-v="'+l+'">'+LVN[l]+'</button>';}).join("")+'</div></div>';
  paintSolo();
  $("mBtns").innerHTML='<button class="btn pri" id="mSolo">시작</button><button class="btn ghost" id="mClose">닫기</button>';$("modal").hidden=false;
});
on("bMake","click",startRoom);
on("bJoin","click",function(){joinRoom($("code").value);});
on("rooms","click",function(e){var b=e.target.closest("[data-code]");if(b){if(b.dataset.w==="1")N.wantWatch=1;joinRoom(b.dataset.code,b.dataset.late==="1");}});
on("bLeave","click",leave);
on("bQuit","click",function(){if(G&&G.phase==="play"&&my&&!my.R.dead&&!confirm("판을 그만두고 나갈까요?"))return;leave();});
on("bStart","click",hostStart);
on("bBot","click",function(){room.act({t:"bot+"});});
on("rPlayers","click",function(e){var b=e.target.closest("[data-del]");if(b)room.act({t:"bot-",id:b.dataset.del});});
on("rPlayers","change",function(e){var s=e.target.closest("[data-bot]");if(s)room.act({t:"botlv",id:s.dataset.bot,lv:+s.value});});
on("oPub","change",function(e){room.act({t:"opts",pub:e.target.checked});});
on("oBalls","click",function(e){var b=e.target.closest("[data-v]");if(b&&room&&G&&G.host===me)room.act({t:"opts",b5:b.dataset.v==="1"});});
on("bCopy","click",function(){
  var u=location.origin+location.pathname+location.search+"#"+G.code;
  if(navigator.clipboard) navigator.clipboard.writeText(u).then(function(){say("초대 링크를 복사했습니다.");},function(){say(u);}); else say(u);
});
on("bRec","click",recOpen);
on("fTurn","click",function(e){if(e.target.id==="bLate")joinLate();});
on("hChips","click",function(e){var b=e.target.closest("[data-w]");if(!b||!G||!G.g)return;if(my&&!my.R.dead&&G.phase==="play")return;watchId=b.dataset.w;chipT=0;});
function ghLabel(){$("bGh").textContent=showGh?"다른 공 켬":"다른 공 끔";}
on("bGh","click",function(){showGh=!showGh;store("pb-gh",showGh?"1":"0");ghLabel();SND.sfx("click");});
on("bLook","click",lookOpen);
on("lkBack","click",lookClose);
on("lkAct","click",lookAct);
$("lkTabs").addEventListener("click",function(e){var b=e.target.closest("button");if(b){SHOP.tab=b.dataset.t;lookPaint();}});
$("lkList").addEventListener("click",function(e){var b=e.target.closest("button");if(b){SHOP.sel[SHOP.tab]=b.dataset.k;SHOP.arm=null;apply(SHOP.sel);lookPaint();}});
on("mBody","click",function(e){
  var rb=e.target.closest("[data-tab],[data-per]");
  if(rb){if(rb.dataset.tab)recTab=rb.dataset.tab;else recPer=rb.dataset.per;recOpen();return;}
  var sb=e.target.closest("#sB [data-v]");
  if(sb){solo.b5=sb.dataset.v==="1";store("pb-b5",solo.b5?"1":"0");paintSolo();return;}
  var s=e.target.closest("#sN [data-v],#sLv [data-v]");
  if(s){var k=s.parentNode.id==="sN"?"n":"lv";solo[k]=+s.dataset.v;store("pb-"+(k==="n"?"bn":k),String(solo[k]));paintSolo();}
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
/* 누르기: 화면 왼쪽 절반 = 왼쪽 플리퍼, 오른쪽 절반 = 오른쪽 플리퍼. 공이 발사대에 있으면 어디를 눌러도 발사대(꾹 눌렀다 떼기).
   키보드: Z·←·왼쪽 Shift / 슬래시·→·오른쪽 Shift / 스페이스·↓·Enter(발사) */
var downs={},keys={};
function isUI(t){return !!(t&&t.closest&&t.closest("button,a,input,select,textarea,#modal,#g3cBtn,#g3cBox,.g3chat,#acctBar,#g3watch"));}
function sync(){
  var l=0,r=0,p=0,k,w=my&&!my.R.dead&&PB.waiting(my.R);
  for(k in downs){if(w)p=1;else if(downs[k]<0)l=1;else r=1;}
  if(keys.l)l=1;if(keys.r)r=1;if(keys.p)p=1;
  inp.l=l;inp.r=r;inp.p=p;
}
on("tap","pointerdown",function(e){if($("play").hidden||isUI(e.target))return;downs[e.pointerId]=e.clientX<innerWidth/2?-1:1;sync();e.preventDefault();});
function upP(e){if(downs[e.pointerId]){delete downs[e.pointerId];sync();}}
window.addEventListener("pointerup",upP);window.addEventListener("pointercancel",upP);
window.addEventListener("blur",function(){downs={};keys={};sync();});
function keyOf(e){var c=e.code;return c==="KeyZ"||c==="ArrowLeft"||c==="ShiftLeft"||c==="KeyA"?"l":c==="Slash"||c==="ArrowRight"||c==="ShiftRight"||c==="KeyL"||c==="Quote"?"r":c==="Space"||c==="ArrowDown"||c==="Enter"?"p":null;}
window.addEventListener("keydown",function(e){
  if($("play").hidden||!$("modal").hidden||e.target.closest&&e.target.closest("input,textarea"))return;
  var k=keyOf(e);if(!k)return;e.preventDefault();keys[k]=1;sync();
});
window.addEventListener("keyup",function(e){var k=keyOf(e);if(k){delete keys[k];sync();}});
document.addEventListener("visibilitychange",function(){if(document.hidden){downs={};keys={};sync();acc=0;}});
window.addEventListener("resize",function(){if(G&&G.g)setTimeout(margins,60);});

/* ───── 시작 ───── */
$("nick").value=clean(Q.get("name")||store("g3-name")||("손님"+Math.floor(100+Math.random()*900)));
window.G3CHAT.init({cid:me,name:myName,say:say});
N.account().then(function(a){if(!a)return;acct=a;syncBest();myLookLoad();if(room&&G&&G.phase==="lobby")room.act({t:"hello",name:clean(a.name),u:a.uid});$("nick").value=clean(a.name);$("nick").disabled=true;$("nick").title="로그인한 계정의 별명입니다";});
sndLabel();ghLabel();
PV.init($("cv")).then(function(){PV.whenAssets(function(){SND.play("pinball");});myLook();paint();if(Q.has("look")&&!location.hash&&!G)setTimeout(function(){if(!G&&$("look").hidden)lookOpen();},50);},function(){say("3D 도구를 받지 못했습니다. 인터넷을 확인하고 새로고침해 주세요.");paint();});
/* 배경음 상황: 첫 화면·대기실·결과는 느긋한 곡, 게임 중은 본 곡, 멀티볼·잔치 중은 신나는 곡 */
setInterval(function(){if(!window.PBMUS)return;var s="lob";if(G&&G.g&&G.phase==="play"){var w=my&&my.gid===G.gid&&!my.R.dead?my.R:null;s=party||(w&&w.mb)?"hot":"main";}PBMUS.set(s);},400);
if(DBG) window.__g3={state:function(){return G;},room:function(){return room;},my:function(){return my;},me:me,inp:inp,keys:keys,sync:sync,gb:function(){return gb;},solo:function(n,lv,b5){solo.n=n|0;solo.lv=lv||2;solo.b5=!!b5;startSolo();},leave:function(){leave();},late:joinLate};
var h0=location.hash.replace("#","");
if(h0.length===5&&!NODB&&window.G3PVLOCK){window.addEventListener("g3pvopen",function(){if(!room)joinRoom(h0,lateJoin);});startWatch();}
else if(h0.length===5&&(!NODB||N.MODE==="bc")) joinRoom(h0,lateJoin); else startWatch();
window.addEventListener("g3deco",function(){try{paint();}catch(e){}});
})();
