/* 클론다이크 멀티: 방 규칙(방장 쪽)과 화면 연결. 놀이 규칙은 engine.js, 뒤 탁자 3D 는 view.js(프리셀·스파이더와 같은 탁자). 스파이더 틀을 그대로 씀.
   - 모두가 같은 배분 번호·같은 뒤집기(1장·3장)의 판을 각자 동시에 풉니다. 내 판은 내 기기에서 바로 움직이고, 방장에게는 이동 기록을 보냅니다.
   - 방장은 받은 기록을 처음부터 다시 둬 보고(engine.replay) 올린 카드·뒤집은 카드·다 맞춤을 정합니다. 그래서 남의 판도 구경할 수 있어요.
   - 되돌리기는 뒷면 카드가 뒤집히기 전까지만(뒷면을 보고 되돌리는 것을 막음). 더미는 몇 번이고 다시 돌릴 수 있음.
   - 판이 진행 중이어도 자리(8명)가 남았으면 중간에 들어와 같은 배분으로 처음부터 시작합니다(판 시간은 모두 같이 끝남). */
(function(){
"use strict";
var KL=window.KL,N=window.G3NET,Q=N.Q,me=N.cid(),FV=window.FV,SND=window.G3SND;
var BOTN=["봇 초롱","봇 다람","봇 모루","봇 여울","봇 바람","봇 소금","봇 노을"];
var LVN={1:"쉬움",2:"보통",3:"어려움"},LIMS=[10,15,20],DRS=[1,3];
/* 봇이 한 수 두는 데 걸리는 대략의 초(수준별, 더미 뒤집기는 이 값의 절반). 보통 봇은 한 판(약 140수)을 6분쯤에 풉니다 */
var BOT_SEC={1:4,2:3,3:2};
var NODB=Q.has("nodb"),MAXP=8,LATE_CUT=60000,MAXLOG=6000;
var lateWant=false,lateJoin=Q.has("fj"),acct=null,room=null,G=null,watch=null,overFor=null,sheetOpen=false,msgT=0,toastT=0;
var solo={n:+store("kl-bn")||3,lv:+store("kl-lv")||2,lim:+store("kl-lim")||15,dr:+store("kl-dr")||1};
if(!(solo.n>=0&&solo.n<=7))solo.n=3;if(!LVN[solo.lv])solo.lv=2;if(LIMS.indexOf(solo.lim)<0)solo.lim=15;if(DRS.indexOf(solo.dr)<0)solo.dr=1;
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
/* 방에 들어가는 동안은 안내를 계속 보여 줌(판을 받거나 오류가 나면 내림). 사라지면 배경만 남아 멈춘 것처럼 보였음 */
var holdMsg=0,holdT=0;
function sayHold(t){var m=$("msg");m.textContent=t;m.hidden=false;holdMsg=1;clearTimeout(msgT);clearTimeout(holdT);}
function unhold(){if(!holdMsg)return;holdMsg=0;clearTimeout(holdT);holdT=0;$("msg").hidden=true;}
/* 판을 받은 뒤: 자리에 앉았거나 관전이면 안내를 내림. 중간 참가를 기다리는 중이면 잠깐 더 기다렸다가, 못 앉으면 까닭을 알려 줌 */
function settleJoin(){
  if(!holdMsg||!G) return;
  if(myPi()>=0||G.players.some(function(p){return p.id===me;})){unhold();if(lateWant&&G.phase==="play")setTimeout(function(){toast("같은 판을 처음부터 시작해요","");},300);lateWant=false;return;}
  if(G.phase==="lobby"||!lateWant){unhold();return;}
  if(!holdT) holdT=setTimeout(function(){holdT=0;if(!holdMsg)return;unhold();lateWant=false;
    if(G&&myPi()<0) say(G.phase==="play"?"자리가 다 찼거나 남은 시간이 1분이 안 돼서 관전으로 들어왔어요.":"판이 끝나서 관전으로 들어왔어요.");},6000);
}
function uidOk(u){return typeof u==="string"&&/^[0-9a-f-]{36}$/.test(u)?u:null;}
function mmss(ms){ms=Math.max(0,Math.round(ms/1000));return Math.floor(ms/60)+":"+("0"+ms%60).slice(-2);}

/* ───── 방장 쪽 규칙 ───── */
var absent={},sol=null,solFor=null,solJob=null;
function seatOf(G,id){if(!G||!G.g)return -1;for(var i=0;i<G.g.P.length;i++)if(G.g.P[i].id===id)return i;return -1;}
function newP(p,now){return {id:p.id,name:p.name,bot:p.bot||0,j:now,rn:0,up:0,mv:0,clr:0,ms:0,gave:0,L:""};}
function done(p){return !!(p.clr||p.gave);}
function reduce(G,from,a){var r=reduce0(G,from,a);if(r!==false)G.hn=Date.now();return r;}
function reduce0(G,from,a){
  var host=from===G.host,i,g=G.g,now=Date.now();
  switch(a.t){
    case "hello":
      for(i=0;i<G.players.length;i++) if(G.players[i].id===from){ if(G.phase==="lobby"){G.players[i].name=clean(a.name);G.players[i].u=uidOk(a.u);} return true; }
      if(G.players.length>=MAXP) return false;
      /* 중간 참가: 판이 진행 중이고 1분 넘게 남았으면 같은 배분으로 처음부터. 그냥 들어오면 관전 */
      if(G.phase==="play"&&a.late&&g&&g.end-now>LATE_CUT&&seatOf(G,from)<0){
        var np={id:from,name:clean(a.name),bot:0,u:uidOk(a.u)};
        G.players.push(np);g.P.push(newP(np,now));g.late=(g.late||0)+1;return true;
      }
      if(G.phase!=="lobby") return false;
      G.players.push({id:from,name:clean(a.name),bot:0,u:uidOk(a.u)}); return true;
    case "leave":
      if(G.phase!=="lobby") return false;
      G.players=G.players.filter(function(p){return p.id!==from;}); return true;
    case "opts":
      if(!host||G.phase!=="lobby") return false;
      if(LIMS.indexOf(a.lim)>=0) G.opts.lim=a.lim;
      if(DRS.indexOf(a.dr)>=0) G.opts.dr=a.dr;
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
      if(!host||G.phase!=="lobby"||G.players.length<1||!(a.seed>=1&&a.seed<=32000)) return false;
      if(acct)G.players.forEach(function(p){if(p.id===me&&!p.u)p.u=acct.uid;});
      G.gid=String(Math.floor(now/100));
      G.g={seed:a.seed,dr:KL.okDr(G.opts.dr)?G.opts.dr:1,lim:G.opts.lim*60000,t0:now,end:now+G.opts.lim*60000,P:G.players.map(function(p){return newP(p,now);}),over:0,rk:null};
      G.srv=a.srv?1:0;G.phase="play";absent={};
      G.g.P.forEach(function(p){if(p.bot)p.nx=now+1500+Math.random()*2500;});
      return true;
    case "prog":                                   /* 내 판의 이동 기록. 방장이 다시 둬 보고 완성한 줄·뒤집은 카드를 정함 */
      if(G.phase!=="play"||a.gid!==G.gid) return false;
      i=seatOf(G,from);if(i<0) return false;
      var p=g.P[i];if(done(p)||p.bot) return false;
      if(typeof a.L!=="string"||a.L.length>MAXLOG) return false;
      var s=KL.replay(g.seed,g.dr,a.L);if(!s) return false;
      var mv=Math.max(p.mv,Math.min(9999,a.mv|0));
      p.L=a.L;p.rn=KL.home(s);p.up=KL.up(s);p.mv=mv;delete absent[from];
      if(p.rn===52){var lim=now-p.j+15000;p.clr=1;p.ms=Math.max(15000,Math.min(lim,a.ms|0));}
      else if(a.gave) p.gave=1;
      return true;
    case "again":
      if(!host||G.phase!=="over") return false;
      G.phase="lobby"; G.g=null; return true;
  }
  return false;
}
/* 봇 풀이: 방장 기기에서 판마다 한 번 찾고(조금씩 나눠 찾아 화면이 멈추지 않음), 수준별 빠르기로 따라 둡니다.
   못 푸는 판이면 찾은 데까지 두고 멈춥니다 */
function solFor_(seed,dr){
  var k=seed*10+dr;
  if(solFor===k) return sol;
  if(!solJob||solJob.k!==k){solJob={k:k,v:new KL.Solver(seed,dr,3)};}
  if(solJob.v.step(1500)){solFor=k;sol=planOf(seed,dr,solJob.v);solJob=null;return sol;}
  return null;
}
/* 풀이 길을 칸마다 "그때까지의 기록·올린 카드·뒤집은 카드"로 바꿔 둠 */
function planOf(seed,dr,v){
  var s=KL.deal(seed,dr),st=v.steps||[],L="",out=[];
  for(var i=0;i<st.length;i++){KL.step(s,st[i]);L+=st[i];out.push({L:L,rn:KL.home(s),up:KL.up(s),dw:st[i]==="s00"});}
  return {base:{L:"",rn:0,up:0},st:out,ok:v.solved&&KL.home(s)===52};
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
  var g=G.g,pl=null;
  /* 봇 */
  for(i=0;i<g.P.length;i++){p=g.P[i];if(!p.bot||done(p))continue;
    if(!pl){pl=solFor_(g.seed,g.dr);if(!pl)break;}
    if(p.k==null){p.k=0;p.L=pl.base.L;p.rn=0;p.up=0;}
    if(now<p.nx)continue;
    var dw=false;if(p.k<pl.st.length){var stp=pl.st[p.k++];p.L=stp.L;p.rn=stp.rn;p.up=stp.up;p.mv++;dw=stp.dw;ch=true;}
    if(p.k>=pl.st.length){if(pl.ok&&p.rn===52){p.clr=1;p.ms=now-p.j;}else p.gave=1;ch=true;}
    var sec=(BOT_SEC[p.bot]||2.6)*(dw?.5:1);p.nx=now+sec*1000*(.55+Math.random()*.9)+(Math.random()<.08?sec*2500:0);
  }
  /* 사람: 오래 자리를 비우면(창을 닫음) 기다리지 않음 */
  var waitH=0,hum=0;
  for(i=0;i<g.P.length;i++){p=g.P[i];if(p.bot)continue;hum++;
    var here=ctx.solo||ctx.present[p.id];
    if(here) delete absent[p.id]; else if(!absent[p.id]) absent[p.id]=now;
    if(!done(p)&&(here||now-absent[p.id]<30000)) waitH++;
  }
  if(now>=g.end||(hum&&!waitH)||(!hum&&g.P.every(done))){
    g.over=1;g.stop=Math.min(now,g.end);g.rk=KL.ranks(g.P.map(fin));G.phase="over";ch=true;
  }
  return ch;
}
/* 순위 셈에 쓰는 값. 다 못 맞춘 사람의 시간은 셈에 안 들어감 */
function fin(p){return {home:p.rn,up:p.up,clr:p.clr,ms:p.ms,mv:p.mv};}
function newRoomState(){return {v:1,host:me,code:"",pub:true,phase:"lobby",opts:{lim:15,dr:1},players:[{id:me,name:myName(),bot:0,u:acct?acct.uid:null}],g:null,bn:0};}

/* ───── 들어가기·나가기 ───── */
function makeRoom(){
  store("g3-name",myName());
  var late=lateJoin;lateJoin=false;
  return new N.Room({game:"klondike",cid:me,name:myName(),late:late,uid:function(){return acct?acct.uid:null;},reduce:reduce,tick:tick,
    onState:function(g){if(G!==g&&g&&g.hn)skew=g.hn-Date.now();G=g;paint();},
    onChat:function(p){window.G3CHAT.onRoomMsg(p);},
    onError:function(m){say(m);leave();}});
}
var skew=0;
function hnow(){return Date.now()+skew;}
/* 판 중간에 들어올 수 있나: 자리(8명)가 남았고 1분 넘게 남음 */
function lateOk(){return !!(G&&!G.solo&&G.phase==="play"&&G.g&&G.players.length<MAXP&&G.g.end-hnow()>LATE_CUT);}
/* 관전 중에 "중간 참가": 같은 배분을 처음부터 */
function joinLate(){
  if(!room||!G||myPi()>=0||!lateOk()) return;
  room.o.late=true;lateWant=true;sayHold("중간 참가하는 중… 같은 판을 처음부터 시작해요.");room.sit();
}
function stopWatch(){if(watch){watch.close();watch=null;}}
function locked(){if(window.G3PVLOCK){say("미리보기는 관리자 계정으로 로그인해야 열립니다.");return true;}return false;}
function startSolo(){
  if(locked()) return;
  stopWatch();room=makeRoom();var s=newRoomState();s.pub=false;s.solo=true;s.opts.lim=solo.lim;s.opts.dr=solo.dr;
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
function joinRoom(code,late){
  code=String(code||"").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,5);
  if(code.length<5){say("방 코드 5글자를 넣어 주세요.");return;}
  if(locked()) return;
  if(NODB&&N.MODE!=="bc"){say("서버를 쓰지 않는 시험 주소라서 방에 들어갈 수 없습니다.");return;}
  nameOk().then(function(ok){
    if(!ok||room) return;
    stopWatch();if(late)lateJoin=true;room=makeRoom();room.join(code);location.hash=code;window.G3CHAT.setRoom(room);
    $("home").hidden=true;lateWant=!!late;sayHold(late?"중간 참가하는 중… 같은 판을 처음부터 시작해요.":"방에 들어가는 중…");
  });
}
function leave(){
  if(room){room.leave();room=null;}
  window.G3CHAT.setRoom(null);
  G=null;overFor=null;sheetOpen=false;viewSeat=-1;sel=null;lateWant=false;unhold();$("modal").hidden=true;
  if(location.hash) history.replaceState(null,"",location.pathname+location.search);
  FV.demo();myTable();
  paint();startWatch();
}
function startWatch(){
  if(NODB||watch) return;
  watch=N.watchRooms("klondike",me,function(list){
    var el=$("rooms");
    if(!list.length){el.innerHTML='<p class="dim">지금 열려 있는 방이 없습니다.</p>';return;}
    /* 진행 중인 방도 자리가 남았고 1분 넘게 남았으면 "중간 참가". 구경만 하려면 옆의 관전 */
    el.innerHTML=list.slice(0,12).map(function(r){var n=+r.n||0,c=esc(r.code),lbl='<span>'+esc(r.name)+'의 방 · '+(+r.dr===3?3:1)+'장씩 · '+(+r.lim||15)+'분</span><span>'+n+'/'+MAXP+' ';
      if(!r.st) return '<div class="rmRow"><button class="btn sm" data-code="'+c+'">'+lbl+'들어가기</span></button><button class="btn sm ghost rmW" data-code="'+c+'" data-w="1">관전</button></div>';
      if(n>=MAXP||!r.lj) return '<button class="btn sm" data-code="'+c+'" data-w="1">'+lbl+'관전</span></button>';
      return '<div class="rmRow"><button class="btn sm" data-code="'+c+'" data-late="1">'+lbl+'중간 참가</span></button><button class="btn sm ghost rmW" data-code="'+c+'" data-w="1">관전</button></div>';}).join("");
  });
}

/* ───── 내 판(내 기기에서 바로 움직임) ───── */
var my=null,viewSeat=-1,sel=null;
function runKey(){return "kl-run";}
function myPi(){return seatOf(G,me);}
/* 판에 앉아 있으면 내 판을 준비(새로고침이면 저장해 둔 기록에서 이어서) */
function ensureMine(){
  var mine=myPi();if(mine<0||!G.g){my=null;return;}
  if(my&&my.gid===G.gid) return;
  var g=G.g,P=g.P[mine],saved=null;
  try{saved=JSON.parse(store(runKey())||"null");}catch(e){}
  var s=null,L="",mv=0,t0=Date.now();
  if(saved&&saved.gid===G.gid&&saved.code===(G.code||"solo")){s=KL.replay(g.seed,g.dr,saved.L);if(s){L=saved.L;mv=saved.mv|0;t0=saved.t0||t0;}}
  if(!s&&P.L){s=KL.replay(g.seed,g.dr,P.L);if(s){L=P.L;mv=P.mv;t0=Date.now()-(hnow()-P.j);}}
  if(!s){s=KL.deal(g.seed,g.dr);L="";}
  my={gid:G.gid,s:s,L:L,mv:mv,t0:t0,und:[],clr:P.clr||KL.home(s)===52,gave:!!P.gave,ms:P.ms||0,sentL:null,sentAt:0,arm:0};
  viewSeat=mine;sel=null;save();
}
function save(){if(my)store(runKey(),JSON.stringify({gid:my.gid,code:G&&G.code||"solo",L:my.L,mv:my.mv,t0:my.t0}));}
function myDone(){return !my||my.clr||my.gave||!G||G.phase!=="play";}
/* 한 수 두기. fr="s" 이면 더미 뒤집기. 뒷면 카드가 뒤집히면 그 앞으로는 되돌릴 수 없음(뒷면을 보고 되돌리는 것을 막음) */
function tryMove(fr,to,n){
  if(myDone()||viewSeat!==myPi()) return false;
  var s=my.s,before=KL.clone(s),h0=KL.home(s),ev=KL.apply(s,fr,to,n);
  if(ev===null){SND.sfx("klno");if(fr==="s")say("더미와 버린 카드가 모두 비었어요.");return false;}
  my.L+=fr==="s"?"s00":fr+to+n.toString(36);my.mv++;sel=null;
  if(/f/.test(ev))my.und=[];else{my.und.push({s:before,L:my.L.slice(0,-3)});if(my.und.length>300)my.und.shift();}
  var up_=KL.home(s)>h0;
  SND.sfx(fr==="s"?"kldraw":up_?"klhome":"klplace");
  if(KL.home(s)===52){my.clr=1;my.ms=Date.now()-my.t0;stopAuto();SND.sfx("over");toast("다 맞췄어요! "+mmss(my.ms),"good");}
  else if(!autoT&&KL.canAuto(s)&&!my.autoSaid){my.autoSaid=1;toast("남은 카드를 다 올릴 수 있어요","good");}
  save();sendProg(up_||my.clr);paintBoard();paintPlay();return true;
}
function undo(){
  if(myDone()||!my.und.length||autoT) return;
  var u=my.und.pop();my.s=u.s;my.L=u.L;my.mv++;sel=null;SND.sfx("click");save();sendProg(false);paintBoard();paintPlay();
}
function giveUp(){
  if(myDone()) return;
  if(!my.arm||Date.now()-my.arm>3000){my.arm=Date.now();paintPlay();setTimeout(function(){if(my&&my.arm&&Date.now()-my.arm>=3000){my.arm=0;if(G&&G.g&&!$("play").hidden)paintPlay();}},3050);return;}
  stopAuto();my.gave=1;my.arm=0;sendProg(true);paintPlay();toast("여기까지 할게요 · "+KL.home(my.s)+"장","");
}
/* 자동 완성: 뒷면이 다 열리고 더미가 비면 남은 카드를 작은 숫자부터 한 장씩 올림(이동 기록은 보통 이동과 같음) */
var autoT=0;
function stopAuto(){clearInterval(autoT);autoT=0;}
function autoRun(){
  if(autoT||myDone()||!KL.canAuto(my.s)) return;
  autoT=setInterval(function(){
    if(myDone()||viewSeat!==myPi()){stopAuto();return;}
    var m=KL.autoStep(my.s);if(!m||!tryMove(m[0],m[1],1)){stopAuto();if(my)paintPlay();}
  },110);
  paintPlay();
}
/* 방장에게 기록 보내기. 올린 장수가 바뀌면 바로, 그 밖에는 2초에 한 번까지 */
var progT=0;
function sendProg(now){
  if(!my||!room||!G||G.phase!=="play") return;
  if(my.sentL===my.L&&!my.clr&&!my.gave&&!now) return;
  var wait=now?0:Math.max(0,2000-(Date.now()-my.sentAt));
  clearTimeout(progT);progT=setTimeout(function(){
    if(!my||!room||!G||G.phase!=="play"||G.gid!==my.gid) return;
    my.sentL=my.L;my.sentAt=Date.now();
    room.act({t:"prog",gid:my.gid,L:my.L,mv:my.mv,ms:my.clr?my.ms:0,gave:my.gave?1:0});
  },wait);
}

/* ───── 그리기 ───── */
function show(id){["home","room","play","look"].forEach(function(k){$(k).hidden=k!==id;});document.body.classList.toggle("playing",id==="play");document.body.classList.toggle("looking",id==="look");}
function paint(){
  if(!G){if($("look").hidden)show("home");return;}
  settleJoin();
  /* 방 목록의 방 이름은 지금 방장 이름(방장이 바뀌면 따라 바뀜) */
  if(room&&room.isHost()&&!G.solo){var lj=lateOk()?1:0,hp=G.players.filter(function(p){return p.id===G.host;})[0]||G.players[0]||{};room.advertise(G.pub&&G.phase!=="over"?{code:G.code,name:hp.name||"",n:G.players.length,lim:G.opts.lim,dr:G.opts.dr||1,st:G.phase==="lobby"?0:1,lj:lj}:null);}
  if(G.phase==="lobby"){show("room");paintRoom();$("modal").hidden=true;overFor=null;sheetOpen=false;my=null;viewSeat=-1;FV.demo();return;}
  show("play");FV.play();ensureMine();
  if(viewSeat<0||!G.g.P[viewSeat])viewSeat=Math.max(0,myPi());
  paintPlay();paintBoard();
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
  Array.prototype.forEach.call($("oLim").children,function(b){b.classList.toggle("on",+b.dataset.v===G.opts.lim);});
  Array.prototype.forEach.call($("oDr").children,function(b){b.classList.toggle("on",+b.dataset.v===(G.opts.dr||1));});
  $("oPubL").hidden=!!G.solo;$("oPub").checked=!!G.pub;
  $("oDesc").textContent="모두 같은 판을 더미 "+(G.opts.dr||1)+"장씩 뒤집기로 "+G.opts.lim+"분 안에 각자 풀어요. 다 맞춘 사람이 먼저(빨리 맞춘 순), 못 맞췄으면 올린 카드가 많은 순, 같으면 뒤집은 카드가 많은 순이에요. 판 중간에도 1분 넘게 남았으면 들어와 같은 판을 처음부터 할 수 있어요(최대 8명).";
  $("rInfo").textContent=host?(n<2?"혼자서도 시작할 수 있어요. 봇을 넣거나 친구를 불러 보세요.":""):"방장이 시작하기를 기다리는 중입니다.";
  $("bStart").hidden=!host;$("bStart").disabled=!!starting;
}
var SEATC=["#e8604c","#f0b429","#2fa58e","#6a6fd8","#d46fb0","#4fb3d9","#9bc53d","#c98a4b"];

/* ── 카드 판(HTML) ── 52장은 한 번 만들고 자리만 옮깁니다(CSS 로 부드럽게). 뒷면 카드는 무늬를 그리지 않음 */
var CEL=[],board=null,geom=null,drag=null;
function cardHTML(c){
  var r=KL.RK[KL.rank(c)].replace("T","10"),k=" k"+KL.suit(c),s=KL.SU[KL.suit(c)];
  return '<b class="r'+k+'">'+r+'</b><b class="s'+k+'">'+s+'</b><i class="big'+k+'">'+s+'</i>';
}
/* 자리 칸: 0~3 올린 칸(♣◆♥♠), 4 더미, 5 버린 더미, 6~12 줄 */
function buildBoard(){
  board=$("board");var h='<div class="slots">';
  for(var i=0;i<4;i++)h+='<div class="slot fnd" data-to="'+KL.FD[i]+'"><span>'+KL.SU[i]+'</span></div>';
  h+='<div class="slot stk" id="stk"><span>↻</span></div><div class="slot wst"></div>';
  for(i=0;i<7;i++)h+='<div class="slot col" data-to="'+i+'"><span>K</span></div>';
  board.innerHTML=h+'</div>';
  for(var c=0;c<52;c++){var e=document.createElement("div");e.className="cd";e.dataset.c=c;e.innerHTML=cardHTML(c);board.appendChild(e);CEL[c]=e;}
  board.addEventListener("pointerdown",down);
  addEventListener("pointermove",move);addEventListener("pointerup",up);addEventListener("pointercancel",up);
}
/* 크기 정하기: 일곱 줄이 화면 너비에 맞게. 줄마다 겹침을 따로 줄여 가장 긴 줄도 아래까지 들어가게(뒷면은 더 촘촘히).
   가로로 눕힌 휴대폰처럼 높이가 모자라면 올린 칸(왼쪽)·더미(오른쪽)를 옆으로 빼서 줄마다 높이를 다 씀 */
function layout(s){
  var top=$("hud").getBoundingClientRect().bottom+6,fb=$("foot").getBoundingClientRect().height+6,W=innerWidth,H=innerHeight-top-fb;
  var gap=W<500?4:8,cw=Math.min(92,Math.floor((Math.min(W,860)-gap*8)/7)),ch=Math.round(cw*1.4),side=false;
  if(ch*3.4>H&&W>innerHeight){
    var cwS=Math.min(92,Math.floor((Math.min(W,1300)-gap*13-16)/10),Math.floor(H/2.3/1.4));
    if(cwS>=Math.min(cw,Math.floor(H/3.4/1.4))){side=true;cw=cwS;ch=Math.round(cw*1.4);}
  }
  if(!side&&ch*3.4>H){ch=Math.max(40,Math.floor(H/3.4));cw=Math.round(ch/1.4);}
  var x0,cx,sx,rowY=top,colY;
  if(side){x0=Math.round((W-(cw*10+gap*11))/2);cx=x0+(cw+gap)*2+gap;sx=cx+cw*7+gap*6+gap*2;colY=top;}
  else{x0=cx=Math.round((W-(cw*7+gap*6))/2);sx=cx;colY=top+ch+gap*2;}
  var avail=innerHeight-fb-colY-ch,base=Math.round(ch*.3),oy=[],od=[];
  for(var i=0;i<7;i++){
    var n=s.t[i].length,d=Math.min(s.d[i],Math.max(0,n-1)),units=d*.42+Math.max(0,n-d-1);
    var o=units>0?Math.min(base,Math.floor(avail/units)):base;o=Math.max(o,Math.round(ch*.12));
    oy.push(o);od.push(Math.max(3,Math.round(o*.42)));
  }
  return {side:side,cw:cw,ch:ch,gap:gap,x0:x0,cx:cx,sx:sx,rowY:rowY,colY:colY,oy:oy,od:od,top:top,bot:fb};
}
/* 올린 칸(0~3): 위쪽 오른편 네 칸, 옆 배치면 왼쪽에 두 줄 두 칸씩 */
function fndXY(g,j){
  if(g.side) return [g.x0+(j%2)*(g.cw+g.gap),g.rowY+(j>>1)*(g.ch+g.gap)];
  return [g.cx+(3+j)*(g.cw+g.gap),g.rowY];
}
/* 더미: 위쪽 왼편, 옆 배치면 오른쪽 위 */
function stkXY(g){return g.side?[g.sx,g.rowY]:[g.cx,g.rowY];}
/* 버린 더미: 더미 옆(3장씩이면 맨 위 3장을 펼침), 옆 배치면 더미 아래 */
function wstXY(g,j){
  var y0=g.rowY+g.ch+g.gap*2,o=Math.round((g.side?Math.max(8,Math.min(g.ch*.24,(innerHeight-g.bot-y0-g.ch)/2)):g.cw*.3)*j);
  return g.side?[g.sx,y0+o]:[g.cx+g.cw+g.gap+o,g.rowY];
}
function colXY(g,s,i,k){var d=s.d[i],y=g.colY+Math.min(k,d)*g.od[i]+Math.max(0,k-d)*g.oy[i];return [g.cx+i*(g.cw+g.gap),y];}
/* 지금 보여 줄 판: 내 판 또는 구경하는 사람의 판 */
var viewCache={};
function viewState(){
  if(!G||!G.g) return null;
  var mine=myPi();if(viewSeat===mine&&my) return my.s;
  var p=G.g.P[viewSeat];if(!p) return null;
  var k=G.gid+":"+viewSeat;if(viewCache.k===k&&viewCache.L===p.L) return viewCache.s;
  var s=KL.replay(G.g.seed,G.g.dr,p.L||"")||KL.deal(G.g.seed,G.g.dr);viewCache={k:k,L:p.L,s:s};return s;
}
function paintBoard(){
  if(!board) buildBoard();
  var s=viewState();if(!s){board.hidden=true;return;}board.hidden=false;
  var g=geom=layout(s),i,k,p;
  board.style.setProperty("--cw",g.cw+"px");board.style.setProperty("--ch",g.ch+"px");
  var sl=board.querySelectorAll(".slot");
  for(i=0;i<4;i++){p=fndXY(g,i);sl[i].style.transform="translate("+p[0]+"px,"+p[1]+"px)";}
  p=stkXY(g);sl[4].style.transform="translate("+p[0]+"px,"+p[1]+"px)";sl[4].classList.toggle("can",!s.k.length&&!!s.w.length);
  p=wstXY(g,0);sl[5].style.transform="translate("+p[0]+"px,"+p[1]+"px)";
  for(i=0;i<7;i++){p=colXY(g,s,i,0);sl[6+i].style.transform="translate("+p[0]+"px,"+p[1]+"px)";}
  var mine=viewSeat===myPi()&&my,canHi=mine&&!myDone();
  function put(c,x,y,zz,cls){var e=CEL[c];if(drag&&drag.cards.indexOf(c)>=0)return;e.style.transform="translate("+x+"px,"+y+"px)";e.style.zIndex=zz;e.className="cd"+(KL.red(c)?" red":"")+(cls||"");}
  /* 더미: 겹쳐서(두께가 조금 보이게) */
  var nk=s.k.length;p=stkXY(g);
  for(k=0;k<nk;k++){var o=Math.min(3,Math.floor((nk-1-k)/8));put(s.k[k],p[0]-o,p[1]-o,5+(nk-k),(" back stock"+(canHi?"":" off")));}
  /* 버린 더미: 맨 위 몇 장만 펼침(1장씩이면 맨 위만) */
  var nw=s.w.length,fan=s.dr===3?Math.min(3,nw):1;
  for(k=0;k<nw;k++){var j=Math.max(0,k-(nw-fan));p=wstXY(g,j);put(s.w[k],p[0],p[1],20+k,k===nw-1?"":" low");}
  /* 올린 칸 */
  for(i=0;i<4;i++){p=fndXY(g,i);for(k=0;k<13;k++){var c=i*13+k;if(k<s.f[i])put(c,p[0],p[1],40+k,"");}}
  /* 줄 */
  for(i=0;i<7;i++){var a=s.t[i];for(k=0;k<a.length;k++){p=colXY(g,s,i,k);
    var cls="";if(k<s.d[i])cls=" back";else if(sel&&sel.fr===String(i)&&k>=a.length-sel.n)cls=" sel";
    put(a[k],p[0],p[1],60+k,cls);}}
  if(sel&&sel.fr==="w"&&nw)CEL[s.w[nw-1]].classList.add("sel");
  if(sel&&KL.FD.indexOf(sel.fr)>=0){var u=KL.FD.indexOf(sel.fr);if(s.f[u])CEL[u*13+s.f[u]-1].classList.add("sel");}
  board.classList.toggle("ro",!canHi);
  /* 고른 카드가 갈 수 있는 곳 표시 */
  for(i=0;i<4;i++)sl[i].classList.remove("hint");
  for(i=0;i<7;i++)sl[6+i].classList.remove("hint");
  for(var c2=0;c2<52;c2++)CEL[c2].classList.remove("tgt");
  if(sel&&canHi){
    for(i=0;i<7;i++){if(!KL.check(s,sel.fr,String(i),sel.n))continue;
      sl[6+i].classList.add("hint");
      var col_=s.t[i],tp=col_.length?col_[col_.length-1]:-1;
      if(tp>=0&&!(drag&&drag.cards.indexOf(tp)>=0))CEL[tp].classList.add("tgt");
    }
    for(i=0;i<4;i++){if(!KL.check(s,sel.fr,KL.FD[i],sel.n))continue;sl[i].classList.add("hint");if(s.f[i])CEL[i*13+s.f[i]-1].classList.add("tgt");}
  }
}
/* 누른 자리의 카드: 어디서(fr)·몇 장(n). 뒷면이나 맨 위가 아닌 버린 카드는 못 집음. 더미면 뒤집기 */
function hitCard(el){
  var c=+el.dataset.c,s=my&&my.s;if(!s) return null;
  if(s.k.indexOf(c)>=0) return {deal:1};
  var w=s.w.indexOf(c);if(w>=0) return w===s.w.length-1?{fr:"w",n:1,cards:[c]}:{bad:1};
  var u=KL.suit(c);if(KL.rank(c)<s.f[u]) return KL.rank(c)===s.f[u]-1?{fr:KL.FD[u],n:1,cards:[c]}:{bad:1};
  for(var i=0;i<7;i++){var a=s.t[i],k=a.indexOf(c);if(k>=0){if(k<s.d[i])return {bad:1};return {fr:String(i),n:a.length-k,cards:a.slice(k)};}}
  return null;
}
/* 놓은 곳: 줄 번호(0~6) 또는 올린 칸(맞는 무늬 칸으로) */
function dropAt(x,y,b){
  var g=geom;if(!g) return null;
  if(g.side){
    if(x<g.cx-g.gap) return KL.FD[KL.suit(b)];
  }else if(y<g.colY-g.gap){
    return x>=g.cx+3*(g.cw+g.gap)-g.gap?KL.FD[KL.suit(b)]:null;
  }
  var k=Math.floor((x-g.cx+g.gap/2)/(g.cw+g.gap));if(k<0||k>6) return null;
  return String(k);
}
function down(e){
  if(e.button>0) return;
  var el=e.target.closest(".cd"),slot=e.target.closest(".slot");
  if(myDone()||viewSeat!==myPi()){if(!myDone()&&viewSeat!==myPi()){viewSeat=myPi();paintBoard();paintPlay();}return;}
  if(autoT) return;
  if(slot&&slot.id==="stk"&&!el){tryMove("s","0",0);return;}
  if(!el){if(slot&&sel&&slot.dataset.to){var to=slot.dataset.to;if(KL.FD.indexOf(to)>=0){var b=KL.pick(my.s,sel.fr,sel.n);if(b>=0)to=KL.FD[KL.suit(b)];}tryMove(sel.fr,to,sel.n)||(sel=null,paintBoard());}return;}
  var h=hitCard(el);if(!h) return;
  if(h.deal){sel=null;tryMove("s","0",0);return;}
  if(h.bad){
    /* 고른 카드가 있으면 누른 카드의 줄로 옮겨 봄 */
    if(sel){var ci=+el.dataset.c,s=my.s;for(var i=0;i<7;i++)if(s.t[i].indexOf(ci)>=0&&String(i)!==sel.fr&&tryMove(sel.fr,String(i),sel.n))return;}
    el.classList.add("no");setTimeout(function(){el.classList.remove("no");},260);SND.sfx("klno");return;}
  if(sel&&sel.fr!==h.fr){if(tryMove(sel.fr,h.fr,sel.n))return;}
  var r=el.getBoundingClientRect();
  drag={h:h,x0:e.clientX,y0:e.clientY,dx:e.clientX-r.left,dy:e.clientY-r.top,on:false,cards:[],id:e.pointerId};
  e.preventDefault();
}
function move(e){
  if(!drag||e.pointerId!==drag.id) return;
  var dx=e.clientX-drag.x0,dy=e.clientY-drag.y0;
  if(!drag.on){if(dx*dx+dy*dy<64)return;drag.on=true;drag.cards=drag.h.cards;sel={fr:drag.h.fr,n:drag.h.n};paintBoard();
    drag.cards.forEach(function(c){CEL[c].classList.add("drag");});}
  var g=geom,o=g.oy[+drag.h.fr]||Math.round(g.ch*.3);drag.cards.forEach(function(c,k){var el=CEL[c];el.style.transform="translate("+(e.clientX-drag.dx)+"px,"+(e.clientY-drag.dy+k*o)+"px)";el.style.zIndex=900+k;});
}
function up(e){
  if(!drag||e.pointerId!==drag.id) return;
  var d=drag;drag=null;d.cards.forEach(function(c){CEL[c].classList.remove("drag");});
  if(d.on){
    var g=geom,cx=e.clientX-d.dx+g.cw/2,cy=e.clientY-d.dy+g.ch/3,to=dropAt(cx,cy,d.cards[0]);
    sel=null;if(!(to&&to!==d.h.fr&&tryMove(d.h.fr,to,d.h.n)))paintBoard();
    return;
  }
  /* 톡 누르기: 올릴 수 있으면 올리고, 아니면 갈 만한 줄로. 갈 곳이 없으면 골라 두고 다음에 누른 곳으로 */
  if(sel&&sel.fr===d.h.fr&&sel.n===d.h.n){sel=null;paintBoard();return;}
  var to2=KL.best(my.s,d.h.fr,d.h.n);
  if(to2&&tryMove(d.h.fr,to2,d.h.n)) return;
  sel={fr:d.h.fr,n:d.h.n};SND.sfx("click");paintBoard();
}
var turnN=0;
function paintPlay(){
  var g=G.g,mine=myPi(),now=hnow();
  var left=G.phase==="play"?Math.max(0,g.end-now):0;
  /* 휴대폰에서는 게임 이름과 뒤집기만(줄이 좁음). 판 시간은 아래 막대, 관전은 아래 글에 나옴 */
  $("hMode").innerHTML='클론다이크 · '+g.dr+'장씩<span class="hmL"> · 판 #'+g.seed+' · '+(g.lim/60000)+"분</span>"+(mine<0?' <span class="dim">(구경 중)</span>':"");
  var rk=g.rk||KL.ranks(g.P.map(fin));
  $("hChips").innerHTML=g.P.map(function(p,i){
    var st=p.clr?"✔ "+mmss(p.ms):p.gave?"멈춤 "+p.rn+"장":p.rn+"/52 · "+p.up;
    return '<button class="chip'+(i===mine?" me":"")+(i===viewSeat?" view":"")+(done(p)?" done":"")+'" data-seat="'+i+'" style="--c:'+SEATC[i%8]+'"><span class="n">'+(G.phase==="over"?rk[i]+". ":"")+dnm(p.name,p.id)+'</span><span class="bar"><i style="width:'+pct(p)+'%"></i></span><span class="st">'+st+'</span></button>';
  }).join("");
  var ft="";
  if(G.phase==="over") ft="판이 끝났습니다";
  else if(viewSeat!==mine&&g.P[viewSeat]) ft=dnm(g.P[viewSeat].name,g.P[viewSeat].id)+"의 판을 보는 중"+(mine>=0?' <button class="btn sm" id="bMine">내 판으로</button>':lateOk()?' <button class="btn sm pri" id="bLate">중간 참가</button>':"");
  else if(mine<0) ft=lateOk()?'관전 중 <button class="btn sm pri" id="bLate">중간 참가</button>':"관전 중 · 위쪽 이름을 누르면 그 사람의 판을 봐요";
  else if(my&&my.clr) ft="다 맞췄어요! "+mmss(my.ms)+" · 다른 사람을 기다리는 중";
  else if(my&&my.gave) ft="여기서 멈췄어요 · "+KL.home(my.s)+"장 · 다른 사람을 기다리는 중";
  else ft=footText(left);
  var el=$("fTurn");if(el._h!==ft){el._h=ft;el.innerHTML=ft;}
  var playing=mine>=0&&viewSeat===mine&&!myDone();
  $("bUndo").hidden=$("bGive").hidden=!playing;
  $("bUndo").disabled=!my||!my.und.length||!!autoT;
  $("bAuto").hidden=!(playing&&my&&KL.canAuto(my.s));$("bAuto").disabled=!!autoT;
  $("bGive").textContent=my&&my.arm&&Date.now()-my.arm<3000?"한 번 더 누르면 멈춰요":"그만하기";
  if(G.phase==="over"&&overFor!==G.gid){overFor=G.gid;sel=null;stopAuto();setTimeout(function(){if(G&&G.phase==="over")openSheet(true);},700);SND.sfx("over");srvAfterGame();}
  else if(sheetOpen) openSheet(G.phase==="over");
  if(G.phase==="play"&&my&&!myDone()&&g.P[mine]&&(g.P[mine].clr||g.P[mine].gave)){my.clr=g.P[mine].clr;my.gave=g.P[mine].gave;}
  lateShown=lateOk()&&mine<0;
  srvMine();
  /* 이름표 줄 수·아래 줄 높이가 바뀌면 판 자리를 다시 잡음(첫 판에서 이름표가 윗줄 카드를 덮던 문제) */
  if(geom&&board&&!board.hidden&&(Math.round($("hud").getBoundingClientRect().bottom)+6!==Math.round(geom.top)||Math.round($("foot").getBoundingClientRect().height)+6!==Math.round(geom.bot)))paintBoard();
}
var lateShown=false;
/* 진행 막대: 올린 카드가 대부분, 뒤집은 카드가 조금 */
function pct(p){return Math.round(Math.min(1,(p.rn||0)/52*.85+(p.up||0)/KL.DOWN0*.15)*100);}
function footText(left){var s=my&&my.s;return s?"올린 카드 "+KL.home(s)+"/52 · 남은 시간 "+mmss(left):"남은 시간 "+mmss(left);}
function toast(t,cls){var el=$("toast");el.textContent=t;el.className="on "+(cls||"");clearTimeout(toastT);toastT=setTimeout(function(){el.className="";},1700);}
function sheetHTML(){
  var g=G.g,mine=myPi(),rk=g.rk||KL.ranks(g.P.map(fin)),ord=g.P.map(function(p,i){return i;}).sort(function(a,b){return rk[a]-rk[b]||a-b;});
  return '<div class="sheetwrap klsheet"><table class="sheet"><thead><tr><th>등수</th><th>이름</th><th title="올린 카드">올림</th><th title="뒤집은 카드">뒤집기</th><th>시간</th><th>이동</th><th>점수</th></tr></thead><tbody>'+ord.map(function(i){
    var p=g.P[i];
    return '<tr'+(i===mine?' class="me"':'')+'><td class="num">'+rk[i]+'</td><td class="nm"><span style="color:'+SEATC[i%8]+'">●</span> '+dnm(p.name,p.id,1)+(p.bot?' <small class="dim">봇</small>':"")+'</td><td class="big">'+p.rn+'</td><td class="num">'+p.up+'</td><td class="num">'+(p.clr?mmss(p.ms):p.gave?"멈춤":"-")+'</td><td class="num">'+p.mv+'</td><td class="num">'+KL.points(fin(p),g.lim)+'</td></tr>';
  }).join("")+'</tbody></table></div><p class="dim" style="margin-top:6px">다 맞춘 사람이 먼저(빨리 맞춘 순), 그다음은 올린 카드가 많은 순, 같으면 뒤집은 카드가 많은 순이에요(그것도 같으면 같은 등수). 중간에 들어온 사람의 시간은 들어온 때부터 셉니다.</p>';
}
function openSheet(final){
  sheetOpen=true;
  var g=G.g,rk=g.rk||KL.ranks(g.P.map(fin)),w=g.P.filter(function(p,i){return rk[i]===1;}).map(function(p){return p.name;});
  $("mTitle").textContent=final?"결과 · 1등 "+w.join(", "):"지금 순위";
  $("mBody").innerHTML=sheetHTML();
  var b="";
  if(final){
    b+=G.host===me?'<button class="btn pri" id="mAgain">한 판 더</button>':'<p class="dim" style="flex:1 1 100%">방장이 다시 시작하기를 기다리는 중입니다.</p>';
    b+='<button class="btn ghost" id="mLeave">나가기</button><button class="btn ghost" id="mClose">판 보기</button>';
  }else b='<button class="btn" id="mClose">닫기</button>';
  $("mBtns").innerHTML=b;$("modal").hidden=false;
}

/* ───── 방장: 시작 ───── 모두가 끝까지 풀 수 있는 판이 되게, 봇이 쓰는 풀이 찾기로 먼저 풀어 보고 풀리는 판을 고릅니다(대개 1초 안).
   세 번 안에 못 찾으면 가장 멀리 간 판으로 */
var starting=null;
function hostStart(){
  var rm=room;if(!rm||!G||starting) return;
  var dr=KL.okDr(G.opts.dr)?G.opts.dr:1,seed=KL.pickSeed(),tries=0,best=null,maxT=3;
  starting={};if($("bStart"))$("bStart").disabled=true;
  function go(){starting=null;if(room!==rm)return;rm.act({t:"start",seed:seed,srv:SRV&&!G.solo&&users()>=2?1:0});}
  sayHold("풀 수 있는 판을 고르는 중…");
  var v=new KL.Solver(seed,dr,3);
  (function step(){
    if(room!==rm){starting=null;unhold();return;}
    if(!v.step(1500)){setTimeout(step,0);return;}
    if(!best||v.solved||v.bp>best.v.bp)best={seed:seed,v:v};
    if(v.solved||++tries>=maxT){seed=best.seed;solFor=seed*10+dr;sol=planOf(seed,dr,best.v);unhold();go();return;}
    seed=KL.pickSeed();v=new KL.Solver(seed,dr,3);setTimeout(step,0);
  })();
}

/* ───── 서버 기록 ─────
   로그인한 사람이 둘 이상인 방: 사람마다 자기 이동 기록을 서버에 보내고, 서버가 같은 배분으로 다시 둬 본 결과로 순위를 남깁니다.
   봇하고만 한 판: 로그인한 사람은 결과를 올립니다(적은 포인트, 하루 상한). */
var SRV=!NODB&&(((N.NS==="live"||(N.PV&&N.NS==="pv"))&&!/^zz/i.test(me))||Q.has("srv")),sv=null,pracFor=null;
function rpc(n,a){return N.sb().then(function(c){return c.rpc(n,a);}).then(function(r){if(r.error)throw r.error;return r.data;});}
function scid(){return String(me).toLowerCase().replace(/[^a-z0-9]/g,"").slice(0,40);}
function users(){var n=0;G.players.forEach(function(p){if(!p.bot&&p.u)n++;});return n;}
function humans(g){var n=0;for(var i=0;i<g.P.length;i++)if(!g.P[i].bot)n++;return n;}
function wait(ms){return new Promise(function(r){setTimeout(r,ms);});}
function srvMine(){
  if(!G.srv||!G.g||myPi()<0||!my) return;
  var gid=G.gid;
  if(!sv||sv.gid!==gid){
    var s=sv={gid:gid,key:G.code+":"+gid,secret:null,rep:false,closing:false};
    s.p=(scid().length<8?Promise.reject():rpc("g3k_open",{p_key:s.key,p_cid:scid(),p_seed:G.g.seed,p_dr:G.g.dr,p_lim:G.g.lim/60000})).then(function(d){if(!d||!d.secret)throw new Error("open");s.secret=d.secret;});
    s.p.then(null,function(){s.bad=true;});
  }
  var s2=sv;if(s2.bad||s2.rep||!(my.clr||my.gave||G.phase==="over")) return;
  s2.rep=true;
  s2.p.then(function(){return rpc("g3k_report",{p_key:s2.key,p_cid:scid(),p_secret:s2.secret,p_log:my.L,p_ms:my.clr?my.ms:0,p_gave:!my.clr});})
    .then(function(){s2.ok=true;if(G&&G.phase==="over")srvClose(s2,0);},function(){});
}
function srvClose(s,n){
  if(s.closing&&n===0) return;s.closing=true;
  rpc("g3k_close",{p_key:s.key,p_cid:scid(),p_secret:s.secret}).then(function(r){
    if(r&&r.wait&&n<8) setTimeout(function(){srvClose(s,n+1);},4000); else srvAfter(r&&r.saved>0);
  },function(){if(n<6)setTimeout(function(){srvClose(s,n+1);},5000);});
}
function srvAfterGame(){
  if(sv&&sv.gid===G.gid&&sv.ok) srvClose(sv,0);
  srvPractice();
}
function srvPractice(){
  if(!SRV||!acct||!G||!G.g||pracFor===G.gid) return;
  var g=G.g,mine=myPi();if(mine<0||humans(g)!==1||g.P.length<2) return;
  pracFor=G.gid;
  var lv=3,p=g.P[mine],rk=g.rk||KL.ranks(g.P.map(fin));
  g.P.forEach(function(q){if(q.bot)lv=Math.min(lv,q.bot);});
  rpc("g3_practice_add",{p_game:"klondike",p_mode:g.dr+"-"+(g.lim/60000),p_key:"solo-"+G.gid,p_level:lv===1?"easy":lv===3?"hard":"normal",
    p_bots:g.P.length-1,p_rank:rk[mine],p_score:KL.points(fin(p),g.lim),p_stat:{dr:g.dr,home:p.rn,up:p.up,clr:p.clr?1:0,ms:p.clr?p.ms:0,mv:Math.min(p.mv,9999)}}).then(function(){srvAfter(true);},function(){});
}
function srvAfter(saved){
  if(!acct||!saved) return;
  rpc("g3k_claim",{}).then(function(a){
    if(a&&a.length) say("업적 달성: "+a.map(function(x){return x.name+" (+"+x.points+"P)";}).join(", "));
    return rpc("claim_level_rewards",{});
  }).then(function(l){if(l&&l.length) setTimeout(function(){say("레벨 보상: "+l.map(function(x){return x.name;}).join(", "));},2800);},function(){});
}

/* ───── 순위 · 전적 · 업적 화면 ───── */
var recTab="rank",recPer="week",recDr=1;
var PERN={day:"오늘",week:"이번 주",month:"이번 달",all:"전체"};
function recOpen(){
  sheetOpen=false;$("mTitle").textContent="클론다이크 기록";
  $("mBody").innerHTML='<div class="seg" id="recTabs">'+[["rank","순위"],["best","빠른 기록"],["hist","내 전적"],["ach","업적"]].map(function(t){return '<button data-tab="'+t[0]+'"'+(recTab===t[0]?' class="on"':'')+'>'+t[1]+'</button>';}).join("")+'</div>'+
    '<div class="seg" id="recPer" style="margin-top:6px"'+(recTab==="rank"||recTab==="best"?"":" hidden")+'>'+Object.keys(PERN).map(function(k){return '<button data-per="'+k+'"'+(recPer===k?' class="on"':'')+'>'+PERN[k]+'</button>';}).join("")+'</div>'+
    '<div class="seg" id="recDr" style="margin-top:6px"'+(recTab==="best"?"":" hidden")+'>'+DRS.map(function(n){return '<button data-dr="'+n+'"'+(recDr===n?' class="on"':'')+'>'+n+'장씩</button>';}).join("")+'</div><div id="recBox" class="sheetwrap" style="margin-top:8px;min-height:120px"><p class="dim">불러오는 중…</p></div>';
  $("mBtns").innerHTML='<button class="btn" id="mClose">닫기</button>';$("modal").hidden=false;
  var tab=recTab,per=recPer,dr=recDr,box=$("recBox");
  function put(h){if(recTab===tab&&recPer===per&&recDr===dr&&$("recBox")===box)box.innerHTML=h;}
  function none(t){put('<p class="dim">'+t+'</p>');}
  function fail(){none("기록을 불러오지 못했습니다. (서버 준비 중이거나 인터넷 문제)");}
  if(NODB){none("서버를 쓰지 않는 시험 주소입니다.");return;}
  if(tab==="hist"&&!acct){none("로그인하면 내 전적이 남습니다.");return;}
  if(tab==="rank") rpc("g3_rank_board",{p_game:"klondike",p_period:per,p_friends:false}).then(dprep).then(function(a){
    if(!a||!a.length) return none("아직 기록이 없습니다. 사람끼리 한 판(로그인한 사람 2명 이상)이 순위에 들어갑니다.");
    put('<table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>1등</th><th>판 수</th><th>평균 등수</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm">'+rkn(r)+'</td><td class="big">'+r.wins+'</td><td class="num">'+r.games+'</td><td class="num">'+r.avg_rank+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else if(tab==="best") rpc("g3k_best_board",{p_period:per,p_dr:dr}).then(dprep).then(function(a){
    if(!a||!a.length) return none("아직 다 맞춘 기록이 없습니다. 사람끼리 한 판에서 다 맞추면 들어갑니다.");
    put('<table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>가장 빠른 시간</th><th>이동</th><th>다 맞춘 판</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm">'+rkn(r)+'</td><td class="big">'+mmss(r.best_ms)+'</td><td class="num">'+r.moves+'</td><td class="num">'+r.clears+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else if(tab==="hist") rpc("g3_my_history",{p_game:"klondike",p_limit:30}).then(function(a){
    if(!a||!a.length) return none("아직 전적이 없습니다.");
    var BL={"bot:easy":"봇전 쉬움","bot:normal":"봇전 보통","bot:hard":"봇전 어려움",match:"대전"};
    put('<table class="sheet"><thead><tr><th>날짜</th><th>종류</th><th>뒤집기</th><th>등수</th><th>올린 카드</th><th>시간</th></tr></thead><tbody>'+a.map(function(r){
      var d=new Date(r.at),st=r.stat||{};
      return '<tr><td class="num">'+(d.getMonth()+1)+"/"+d.getDate()+'</td><td>'+(BL[r.kind]||"")+'</td><td class="num">'+(+st.dr===3?3:1)+'장</td><td class="num">'+(+r.rank)+"/"+(+r.players)+'</td><td class="big">'+(+st.home||0)+'</td><td class="num">'+(+st.clr?mmss(+st.ms||0):"-")+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else N.sb().then(function(c){
    return Promise.all([c.from("achievements").select("id,name,descr,hidden,points,sort").eq("game","klondike").order("sort"),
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

/* ───── 상점(내 화면에만). 탁자는 프리셀·스파이더·클론다이크 공용, 카드 앞면·뒷면은 원카드·홀덤·블랙잭과 같은 꾸미기.
   물건 목록은 공용 g3kit/cardlook.js 가 합쳐 줌(같은 무늬를 두 번 사지 않게). 장착 자리: 탁자 g3_equip 'cdtable',
   카드는 profiles.eq_cface·eq_cback(equip_item). 예전에 이 게임에서 장착한 탁자(sptable)는 cdtable 이 없을 때만 읽음 ───── */
var TABS=["table","back","face"],TSLOT={table:"cdtable",back:"cback",face:"cface"},OLDT="";
var FACEK={big:1,retro:1,pastel:1,ink:1,neon:1,gold:1},BACKK={red:1,forest:1,wave:1,check:1,moon:1,gold:1};
/* 시험 주소(서버 없음)에서도 입혀 볼 수 있게 쓰는 목록 */
var LOCAL=[["table","navy","남색 펠트"],["table","wine","포도주색 펠트"],["table","wood","나무 탁자"],["table","slate","돌 탁자"],["table","night","밤하늘 탁자"],["table","gold","금빛 무늬 탁자"],
  ["face","big","큰 글씨 카드"],["face","retro","옛날 종이 카드"],["face","pastel","파스텔 카드"],["face","ink","먹색 밤 카드"],["face","neon","네온 카드"],["face","gold","금박 카드"],
  ["back","red","붉은 격자 뒷면"],["back","forest","숲 뒷면"],["back","wave","물결 뒷면"],["back","check","바둑판 뒷면"],["back","moon","달밤 뒷면"],["back","gold","금빛 거미줄 뒷면"]];
var LKIND={table:"sptable",face:"spface",back:"spback"};
var SHOP={tab:"table",sel:{},map:{items:[],byId:{}},owned:{},eq:{table:"",back:"",face:""},dat:{table:null,back:null,face:null},bal:null,busy:false,arm:null};
function kOf(d){return d&&typeof d.k==="string"&&/^[a-z]{2,12}$/.test(d.k)?d.k:"";}
function eqOf(t){return G3CL.canon(SHOP.map,SHOP.eq[t])||"";}
function itemOf(id){return id&&SHOP.map.byId[id]||null;}
function myLookLoad(){
  if(NODB||!acct) return Promise.resolve();
  return Promise.all([rpc("g3_looks",{ids:[acct.uid]}).then(null,function(){return null;}),rpc("oc_looks_of",{ids:[acct.uid]}).then(null,function(){return null;})]).then(function(r){
    if(r[0]){var t=null,old=null;r[0].forEach(function(x){if(x.slot==="cdtable")t=x;else if(OLDT&&x.slot===OLDT)old=x;});t=t||old;SHOP.eq.table=t?t.item_id:"";SHOP.dat.table=t?t.data:null;}
    var o=r[1]&&r[1][0],ob=function(x){return x&&typeof x==="object"?x:null;};
    if(o){SHOP.dat.back=ob(o.cback);SHOP.dat.face=ob(o.cface);}
  });
}
function shopLoad(){
  if(NODB){if(!SHOP.map.items.length)SHOP.map=G3CL.build(LOCAL.filter(function(x){return TABS.indexOf(x[0])>=0;}).map(function(x,i){return {id:"local_"+x[0]+"_"+x[1],kind:LKIND[x[0]],name:x[2],price:0,sort:i,data:{k:x[1]}};}));return Promise.resolve();}
  return N.sb().then(function(c){
    var jobs=[c.from("items").select("id,kind,name,price,sort,data").in("kind",G3CL.KINDS)];
    if(acct) jobs.push(rpc("g3_claim_items",{}).then(null,function(){}).then(function(){return rpc("claim_level_rewards",{}).then(null,function(){});})
      .then(function(){return Promise.all([c.from("owned").select("item_id").eq("user_id",acct.uid),rpc("my_points",{}).then(null,function(){return null;}),
        c.from("profiles").select("eq_cback,eq_cface").eq("id",acct.uid).single(),myLookLoad()]);}));
    return Promise.all(jobs);
  }).then(function(r){
    if(r[0]&&r[0].data)SHOP.map=G3CL.build(r[0].data);
    if(r[1]){SHOP.owned={};((r[1][0]&&r[1][0].data)||[]).forEach(function(o){SHOP.owned[o.item_id]=true;});
      var p=r[1][1];SHOP.bal=p&&typeof p.balance==="number"?p.balance:null;
      var e=r[1][2]&&r[1][2].data;if(e){SHOP.eq.back=e.eq_cback||"";SHOP.eq.face=e.eq_cface||"";}}
  },function(){});
}
function listOf(t){return [null].concat(SHOP.map.items.filter(function(i){return i.slot===TSLOT[t]&&(t!=="table"||FV.TABLES[kOf(i.data)]);}));}
function shopState(t,id){return G3CL.state(SHOP.map,SHOP.owned,id,eqOf(t));}
/* 꾸미기 입히기. 프리셀·스파이더 무늬(data.k)는 CSS 그대로, 원카드 쪽 무늬는 OCARD 가 그린 바탕 그림·색을 씀 */
var URLS={};
function picURL(kind,d){var key=kind+JSON.stringify(d);if(!URLS[key])URLS[key]=(kind==="back"?OCARD.back(d):OCARD.plain(d)).toDataURL();return URLS[key];}
function applyLook(t,d){
  var bd=document.body,B=bd.style,k=kOf(d);
  if(t==="table"){FV.setTable(FV.TABLES[k]?k:"classic");return;}
  if(t==="back"){
    B.removeProperty("--bk");B.removeProperty("--bkbd");
    if(BACKK[k]){bd.dataset.back=k;return;}
    if(!d||k||!window.OCARD){bd.dataset.back="classic";return;}
    bd.dataset.back="oc";B.setProperty("--bk","url("+picURL("back",d)+") center/100% 100% no-repeat");B.setProperty("--bkbd","rgba(0,0,0,.35)");return;
  }
  ["--cbg","--cbd","--cblk","--cred","--cfont"].forEach(function(v){B.removeProperty(v);});
  delete bd.dataset.four;delete bd.dataset.glow;
  if(FACEK[k]){bd.dataset.face=k;return;}
  if(!d||k||!window.OCARD){bd.dataset.face="classic";return;}
  var c=OCARD.colors(d);bd.dataset.face="oc";
  B.setProperty("--cbg","url("+picURL("face",d)+") center/100% 100% no-repeat,"+c.bg);
  B.setProperty("--cbd",c.dark?"rgba(255,255,255,.22)":"rgba(0,0,0,.22)");B.setProperty("--cblk",c.ink);B.setProperty("--cred",c.red);
  if(c.serif)B.setProperty("--cfont",'Georgia,"Nanum Myeongjo",serif');
  if(c.four)bd.dataset.four="1";if(c.glow)bd.dataset.glow="1";
}
function myTable(){TABS.forEach(function(t){applyLook(t,SHOP.dat[t]);});}
function lookNow(){TABS.forEach(function(t){var it=itemOf(SHOP.sel[t]);applyLook(t,it?it.data:null);});}
function swatch(k){var d=FV.TABLES[k]||FV.TABLES.classic;return "radial-gradient(circle,"+d.felt+" 40%,"+d.deep+" 72%,"+d.rim+" 74%)";}
var thumbs={};
function thumbOf(t,it){var key=t+":"+(it?it.id:"-");if(!thumbs[key])thumbs[key]=window.OCARD?OCARD.thumb(TSLOT[t],it?it.data:null):"";return thumbs[key];}
function lookPaint(){
  Array.prototype.forEach.call($("lkTabs").children,function(b){b.classList.toggle("on",b.dataset.t===SHOP.tab);});
  var t=SHOP.tab,sel_=SHOP.sel[t]||"",b=$("lkAct"),s=shopState(t,sel_);
  $("lkList").innerHTML=listOf(t).map(function(it){
    var id=it?it.id:"",q=shopState(t,id),ic=t==="table"?'<i style="background:'+swatch(kOf(it&&it.data))+'"></i>':'<img class="th" alt="" src="'+thumbOf(t,it)+'">';
    return '<button data-k="'+esc(id)+'" class="'+(sel_===id?"on ":"")+"s-"+q.st+'">'+ic+'<span>'+esc(it?it.name:t==="table"?"초록 펠트":"기본")+'</span><small>'+esc(NODB?"":q.st==="eq"?"장착 중":q.txt)+'</small></button>';
  }).join("")+(SHOP.map.items.length?"":'<p class="dim" style="padding:8px">물건을 불러오는 중…</p>');
  $("lkBal").textContent=NODB?"시험 주소 · 입혀 보기만":!acct?"로그인하면 사고 장착할 수 있어요":SHOP.bal==null?"":"내 포인트 "+SHOP.bal.toLocaleString()+"P";
  b.hidden=false;var can=acct&&!NODB&&!SHOP.busy;
  if(s.st==="eq"){b.textContent="장착 중";b.disabled=true;}
  else if(s.st==="own"){b.textContent="장착";b.disabled=!can;}
  else if(s.st==="buy"){var short=SHOP.bal!=null&&SHOP.bal<s.price;b.textContent=short?"포인트 부족 ("+s.price+"P)":SHOP.arm===s.buy?"한 번 더 누르면 삽니다":"사기 "+s.price+"P";b.disabled=!can||short;}
  else{b.textContent=s.full||s.txt||"준비 중";b.disabled=true;}
  lookDemo();
}
/* 상점에서 고른 카드 무늬를 보여 주는 견본 몇 장 */
function lookDemo(){
  var d=$("lkDemo");if(!d) return;
  d.innerHTML='<div class="cd back"></div><div class="cd back"></div>'+[12,25,38,51].map(function(c){return '<div class="cd'+(KL.red(c)?" red":"")+'">'+cardHTML(c)+'</div>';}).join("");
}
function lookPick(k){SHOP.sel[SHOP.tab]=k;SHOP.arm=null;lookNow();lookPaint();}
function lookAct(){
  var t=SHOP.tab,id=SHOP.sel[t]||"",s=shopState(t,id);if(!acct||NODB||SHOP.busy)return;
  if(s.st==="buy"){
    if(SHOP.arm!==s.buy){SHOP.arm=s.buy;lookPaint();return;}
    SHOP.busy=true;SHOP.arm=null;lookPaint();
    rpc("buy_item",{item:s.buy}).then(function(){SHOP.owned[s.buy]=true;SND.sfx("good");return rpc("my_points",{});})
      .then(function(p){if(p&&typeof p.balance==="number")SHOP.bal=p.balance;},function(e){say("사지 못했습니다. "+(e&&e.message||""));})
      .then(function(){SHOP.busy=false;lookPaint();});
  }else if(s.st==="own"){
    SHOP.busy=true;lookPaint();
    var own=s.own||null,job=t==="table"?rpc("g3_equip_set",{p_slot:"cdtable",p_item:own}).then(function(){if(!own&&OLDT)return rpc("g3_equip_set",{p_slot:OLDT,p_item:null}).then(null,function(){});})
      :rpc("equip_item",{slot:TSLOT[t],item:own});
    job.then(function(){SHOP.eq[t]=own||"";SHOP.dat[t]=s.it?s.it.data:null;SND.sfx("click");},function(e){say("장착하지 못했습니다. "+(e&&e.message||""));})
      .then(function(){SHOP.busy=false;lookPaint();});
  }
}
function lookOpen(){
  if(locked()||!FV.ready())return;
  var pick=function(){TABS.forEach(function(t){SHOP.sel[t]=eqOf(t);});};
  pick();SHOP.arm=null;
  show("look");FV.play();lookNow();lookPaint();
  shopLoad().then(function(){if(!$("look").hidden){pick();lookNow();lookPaint();}});
}
function lookClose(){FV.demo();myTable();show("home");}

/* ───── 소리 ───── */
function sndLabel(){var t=SND.label();$("bSnd").textContent=t;$("bSnd0").textContent=t;}
/* ───── 버튼 ───── */
function on(id,ev,f){$(id).addEventListener(ev,f);}
function paintSolo(){
  [["sN","n"],["sLv","lv"],["sLim","lim"],["sDr","dr"]].forEach(function(a){var s=$(a[0]);if(s)Array.prototype.forEach.call(s.children,function(b){b.classList.toggle("on",+b.dataset.v===solo[a[1]]);});});
}
on("bSolo","click",function(){
  if(locked()) return;
  sheetOpen=false;$("mTitle").textContent="혼자 하기";
  $("mBody").innerHTML='<p class="dim">같은 판을 봇과 동시에 풀어 누가 먼저 다 맞추나 겨뤄요. 봇 없이 혼자 연습도 돼요(봇이 없으면 기록은 안 남아요).</p>'+
    '<h2>더미 뒤집기</h2><div class="seg" id="sDr">'+DRS.map(function(n){return '<button data-v="'+n+'">'+n+'장씩'+(n===1?" (쉬움)":" (어려움)")+'</button>';}).join("")+'</div>'+
    '<h2>봇 수</h2><div class="seg" id="sN">'+[0,1,3,5,7].map(function(n){return '<button data-v="'+n+'">'+(n?n+"명":"혼자")+'</button>';}).join("")+'</div>'+
    '<h2>봇 수준</h2><div class="seg" id="sLv">'+[1,2,3].map(function(l){return '<button data-v="'+l+'">'+LVN[l]+'</button>';}).join("")+'</div>'+
    '<h2>판 시간</h2><div class="seg" id="sLim">'+LIMS.map(function(l){return '<button data-v="'+l+'">'+l+'분</button>';}).join("")+'</div>';
  paintSolo();
  $("mBtns").innerHTML='<button class="btn pri" id="mSolo">시작</button><button class="btn ghost" id="mClose">닫기</button>';$("modal").hidden=false;
});
on("bMake","click",startRoom);
on("bJoin","click",function(){joinRoom($("code").value);});
on("rooms","click",function(e){var b=e.target.closest("[data-code]");if(b){if(b.dataset.w==="1")N.wantWatch=1;joinRoom(b.dataset.code,b.dataset.late==="1");}});
on("bLeave","click",leave);
on("bQuit","click",function(){if(G&&G.phase==="play"&&myPi()>=0&&!myDone()&&!confirm("판에서 나갈까요? 지금까지 올린 카드로 순위가 정해져요."))return;leave();});
on("bStart","click",hostStart);
on("bUndo","click",undo);on("bGive","click",giveUp);on("bAuto","click",autoRun);
window.addEventListener("keydown",function(e){if((e.ctrlKey||e.metaKey)&&(e.key==="z"||e.key==="Z")&&!$("play").hidden){e.preventDefault();undo();}if(e.key==="Escape"&&sel){sel=null;paintBoard();}});
on("bBot","click",function(){room.act({t:"bot+"});});
on("rPlayers","click",function(e){var b=e.target.closest("[data-del]");if(b)room.act({t:"bot-",id:b.dataset.del});});
on("rPlayers","change",function(e){var s=e.target.closest("[data-bot]");if(s)room.act({t:"botlv",id:s.dataset.bot,lv:+s.value});});
on("oLim","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",lim:+b.dataset.v});});
on("oDr","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",dr:+b.dataset.v});});
on("oPub","change",function(e){room.act({t:"opts",pub:e.target.checked});});
on("bCopy","click",function(){
  var u=location.origin+location.pathname+location.search+"#"+G.code;
  if(navigator.clipboard) navigator.clipboard.writeText(u).then(function(){say("초대 링크를 복사했습니다.");},function(){say(u);}); else say(u);
});
on("bRec","click",recOpen);
on("hChips","click",function(e){var b=e.target.closest("[data-seat]");if(!b||!G||!G.g)return;viewSeat=+b.dataset.seat;sel=null;paintBoard();paintPlay();});
on("fTurn","click",function(e){if(e.target.id==="bMine"){viewSeat=myPi();sel=null;paintBoard();paintPlay();}else if(e.target.id==="bLate")joinLate();});
on("bLook","click",lookOpen);
on("lkBack","click",lookClose);
on("lkAct","click",lookAct);
$("lkTabs").addEventListener("click",function(e){var b=e.target.closest("button");if(b){SHOP.tab=b.dataset.t;SHOP.arm=null;lookPaint();}});
$("lkList").addEventListener("click",function(e){var b=e.target.closest("button");if(b)lookPick(b.dataset.k);});
on("mBody","click",function(e){
  var b=e.target.closest("[data-tab],[data-per],[data-dr]");
  if(b){if(b.dataset.tab)recTab=b.dataset.tab;else if(b.dataset.dr)recDr=+b.dataset.dr;else recPer=b.dataset.per;recOpen();return;}
  var s=e.target.closest("#sN [data-v],#sLv [data-v],#sLim [data-v],#sDr [data-v]");
  if(s){var k=s.parentNode.id==="sN"?"n":s.parentNode.id==="sLv"?"lv":s.parentNode.id==="sDr"?"dr":"lim";solo[k]=+s.dataset.v;store("kl-"+(k==="n"?"bn":k),String(solo[k]));paintSolo();}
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
/* 남은 시간 막대·글씨, 보낸 기록 다시 보내기 */
setInterval(function(){
  if(!G||!G.g||$("play").hidden) return;
  var g=G.g,el=$("fTimer"),left=G.phase==="play"?Math.max(0,g.end-hnow()):0,f=left/g.lim;
  el.firstChild.style.transform="scaleX("+f+")";el.classList.toggle("low",left<60000);
  if(G.phase==="play"){var mine=myPi();if(mine>=0&&viewSeat===mine&&my&&!myDone()){var ft=$("fTurn"),t=footText(left);if(ft._h!==t){ft._h=t;ft.textContent=t;}}
    /* 방장이 내 기록을 못 받았으면 다시 보냄 */
    if(my&&mine>=0&&g.P[mine]&&g.P[mine].L!==my.L&&Date.now()-my.sentAt>4000){my.sentL=null;sendProg(true);}
    if(mine<0&&lateShown!==lateOk())paintPlay();}
},250);

/* ───── 시작 ───── */
$("nick").value=clean(Q.get("name")||store("g3-name")||("손님"+Math.floor(100+Math.random()*900)));
window.G3CHAT.init({cid:me,name:myName,say:say});
N.account().then(function(a){if(!a)return;acct=a;if(room&&G&&G.phase==="lobby")room.act({t:"hello",name:clean(a.name),u:a.uid});myLookLoad().then(function(){if($("look").hidden)myTable();});$("nick").value=clean(a.name);$("nick").disabled=true;$("nick").title="로그인한 계정의 별명입니다";});
SND.play("klondike");sndLabel();
FV.init($("cv")).then(function(){myTable();paint();if(Q.has("look")&&!location.hash&&!G)N.account().then(function(){setTimeout(function(){if(!G&&$("look").hidden)lookOpen();},50);});},function(){say("3D 도구를 받지 못했습니다. 인터넷을 확인하고 새로고침해 주세요.");paint();});
window.addEventListener("resize",function(){setTimeout(function(){if(G&&G.g&&!$("play").hidden)paintBoard();},50);});
if(Q.has("debug")) window.__g3={state:function(){return G;},room:function(){return room;},my:function(){return my;},me:me,move:tryMove,undo:undo,give:giveUp,solve:function(lv){return my&&G?KL.solve(G.g.seed,G.g.dr,lv||3).log:null;}};
var h0=location.hash.replace("#","");
if(h0.length===5&&!NODB&&window.G3PVLOCK){window.addEventListener("g3pvopen",function(){if(!room)joinRoom(h0,lateJoin);});startWatch();}
else if(h0.length===5&&(!NODB||N.MODE==="bc")) joinRoom(h0,lateJoin); else startWatch();
window.addEventListener("g3deco",function(){try{paint();}catch(e){}});
})();
