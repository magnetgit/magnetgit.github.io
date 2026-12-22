/* 십자말풀이: 방 규칙(방장 쪽)과 화면 연결. 퍼즐 만들기·점수는 engine.js, 낱말은 bank.js, 뒤 책상 3D 는 view.js.
   - 솔로: 작은 판을 혼자 풂. 힌트(한 글자 열기)를 쓸 수 있고 걸린 시간이 기록됨. 새로고침해도 이어서 할 수 있음.
   - 멀티: 큰 판 하나를 모두가 같이 봄. 먼저 맞힌 사람이 그 낱말을 가져가고(10점), 다 풀리거나 시간이 끝나면 점수가 가장 많은 사람이 1등.
   - 방장이 답을 받은 순서대로 확인해 주인을 정함. 틀리면 그 낱말의 글자 수만큼 깎이고(글자당 1점, 0점까지만) 그 낱말만 3초 쉼. 한동안 아무도 못 맞히면 한 글자가 저절로 열림(막히지 않게). */
(function(){
"use strict";
var CW=window.CW,CWB=window.CWB,N=window.G3NET,Q=N.Q,me=N.cid(),FV=window.FV,SND=window.G3SND;
var BOTN=["봇 초롱","봇 다람","봇 모루","봇 여울","봇 바람","봇 소금","봇 노을"];
var LVN={1:"쉬움",2:"보통",3:"어려움"},LIMS=[10,15,20],SOLO_SZ=["s","m","l"],MULTI_SZ=["b","h"];
/* 봇이 낱말 하나를 맞히는 데 걸리는 대략의 초(수준별). 봇이 여럿이면 한 봇이 조금 더 천천히 */
var BOT_SEC={1:34,2:21,3:12};
var SEATC=["#d8513c","#d99a12","#1f9480","#5a60d0","#c4539d","#2f96bf","#6f9a1e","#a8693a"];
var NODB=Q.has("nodb"),MAXP=8,LATE_CUT=60000;
var lateWant=false,lateJoin=Q.has("fj"),acct=null,room=null,G=null,watch=null,overFor=null,sheetOpen=false,msgT=0,toastT=0;
var solo={md:store("cw-md")==="bot"?"bot":"solo",sz:store("cw-sz")||"m",df:+store("cw-df")||1,bsz:store("cw-bsz")||"b",n:+store("cw-bn")||3,lv:+store("cw-lv")||2,lim:+store("cw-lim")||15};
if(SOLO_SZ.indexOf(solo.sz)<0)solo.sz="m";if(MULTI_SZ.indexOf(solo.bsz)<0)solo.bsz="b";if(!LVN[solo.df])solo.df=1;if(!LVN[solo.lv])solo.lv=2;if(!(solo.n>=1&&solo.n<=7))solo.n=3;if(LIMS.indexOf(solo.lim)<0)solo.lim=15;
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
  if(myPi()>=0||G.players.some(function(p){return p.id===me;})){unhold();if(lateWant&&G.phase==="play")setTimeout(function(){toast("남은 낱말부터 같이 풀어요","");},300);lateWant=false;return;}
  if(G.phase==="lobby"||!lateWant){unhold();return;}
  if(!holdT) holdT=setTimeout(function(){holdT=0;if(!holdMsg)return;unhold();lateWant=false;
    if(G&&myPi()<0) say(G.phase==="play"?"자리가 다 찼거나 남은 시간이 1분이 안 돼서 관전으로 들어왔어요.":"판이 끝나서 관전으로 들어왔어요.");},6000);
}
function uidOk(u){return typeof u==="string"&&/^[0-9a-f-]{36}$/.test(u)?u:null;}
function mmss(ms){ms=Math.max(0,Math.round(ms/1000));return Math.floor(ms/60)+":"+("0"+ms%60).slice(-2);}

/* ───── 방장 쪽 규칙 ───── */
var absent={};
/* 판의 칸 정보는 낱말 자리로 다시 셈할 수 있어 판에 담지 않고 여기서 기억만 해 둠 */
var layFor=null,layC=null;
function L_(g){if(layFor!==g.W){if(!layFor||JSON.stringify(layFor)!==JSON.stringify(g.W))layC=CW.lay(g);layFor=g.W;}return layC;}
function seatOf(G,id){if(!G||!G.g)return -1;for(var i=0;i<G.g.P.length;i++)if(G.g.P[i].id===id)return i;return -1;}
function newP(p,now){return {id:p.id,name:p.name,bot:p.bot||0,j:now,sc:0,n:0,ch:0,at:0,bad:0};}
function isSolo(G){return !!(G&&G.opts&&G.opts.md==="solo");}
function reduce(G,from,a){var r=reduce0(G,from,a);if(r!==false)G.hn=Date.now();return r;}
function reduce0(G,from,a){
  var host=from===G.host,i,g=G.g,now=Date.now();
  switch(a.t){
    case "hello":
      for(i=0;i<G.players.length;i++) if(G.players[i].id===from){ if(G.phase==="lobby"){G.players[i].name=clean(a.name);G.players[i].u=uidOk(a.u);} return true; }
      if(G.players.length>=MAXP) return false;
      /* 중간 참가: 판이 진행 중이고 1분 넘게 남았으면 0점부터, 남은 낱말을 같이 풂. 그냥 들어오면 관전 */
      if(G.phase==="play"&&a.late&&g&&g.end-now>LATE_CUT&&seatOf(G,from)<0){
        G.players.push({id:from,name:clean(a.name),bot:0,u:uidOk(a.u)});g.P.push(newP({id:from,name:clean(a.name)},now));g.late=(g.late||0)+1;return true;
      }
      if(G.phase!=="lobby") return false;
      G.players.push({id:from,name:clean(a.name),bot:0,u:uidOk(a.u)}); return true;
    case "leave":
      if(G.phase!=="lobby") return false;
      G.players=G.players.filter(function(p){return p.id!==from;}); return true;
    case "opts":
      if(!host||G.phase!=="lobby") return false;
      if(LIMS.indexOf(a.lim)>=0) G.opts.lim=a.lim;
      if(MULTI_SZ.indexOf(a.sz)>=0) G.opts.sz=a.sz;
      if(LVN[a.df]) G.opts.df=a.df;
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
      if(!host||G.phase!=="lobby"||G.players.length<1||!a.pz||!a.pz.W||a.pz.W.length<5) return false;
      if(acct)G.players.forEach(function(p){if(p.id===me&&!p.u)p.u=acct.uid;});
      G.gid=String(Math.floor(now/100));
      G.g={bv:CWB.ver,sz:G.opts.sz,df:G.opts.df,w:a.pz.w,h:a.pz.h,W:a.pz.W,own:a.pz.W.map(function(){return -1;}),op:[],P:G.players.map(function(p){return newP(p,now);}),
        t0:now,last:now,lim:G.opts.lim*60000,end:isSolo(G)?0:now+G.opts.lim*60000,hint:0,over:0,rk:null,ev:0};
      G.srv=a.srv?1:0;G.phase="play";absent={};
      G.g.P.forEach(function(p){if(p.bot)p.nx=now+4000+botWait(G.g,p)*(.4+Math.random()*.8);});
      return true;
    case "ans":                                    /* 답. 받은 순서대로 확인해 먼저 온 사람이 가져감 */
      if(G.phase!=="play"||a.gid!==G.gid) return false;
      i=seatOf(G,from);if(i<0||g.P[i].bot||!(a.k>=0&&a.k<g.W.length)) return false;
      if(a.bad>0) g.P[i].bad+=Math.min(50,a.bad|0);
      if(g.own[a.k]!==-1||typeof a.s!=="string"||a.s.length>20||!CW.check(g,L_(g),a.k,a.s)) return !!a.bad;
      CW.award(g,L_(g),i,a.k,now);g.ev++;fin(G,now);return true;
    case "miss":                                   /* 멀티: 틀린 답. 그 사이 남이 맞힌 낱말이면 깎지 않음 */
      if(G.phase!=="play"||isSolo(G)||a.gid!==G.gid) return false;
      i=seatOf(G,from);if(i<0||g.P[i].bot||!(a.k>=0&&a.k<g.W.length)||g.own[a.k]!==-1) return false;
      CW.miss(g,L_(g),i,a.k,now);return true;
    case "hint":                                   /* 솔로만: 한 글자 열기 */
      if(G.phase!=="play"||!isSolo(G)||from!==G.host||!(a.k>=0&&a.k<g.W.length)||g.own[a.k]!==-1) return false;
      if(CW.openCell(g,L_(g),Math.random,a.k,a.c)<0) return false;
      g.hint++;credit(g,CW.settle(g,L_(g),0),0,now);g.ev++;fin(G,now);return true;
    case "give":
      if(G.phase!=="play"||!isSolo(G)||from!==G.host) return false;
      g.gave=1;end(G,now);return true;
    case "again":
      if(!host||G.phase!=="over") return false;
      G.phase="lobby"; G.g=null; return true;
  }
  return false;
}
function credit(g,got,s,now){if(!got.length)return;var p=g.P[s];got.forEach(function(q){p.n++;p.sc+=CW.PT;p.ch+=L_(g).K[q].length;});p.at=now;g.last=now;}
function end(G,now){var g=G.g;g.over=1;g.stop=g.end?Math.min(now,g.end):now;g.rk=CW.ranks(g.P);G.phase="over";}
function fin(G,now){if(G.phase==="play"&&!CW.left(G.g))end(G,now);}
function botWait(g,p){var n=0;g.P.forEach(function(q){if(q.bot)n++;});return (BOT_SEC[p.bot]||20)*1000*(1+Math.max(0,n-1)*.22);}
/* 봇이 고르는 낱말: 이미 열린 글자가 많고 쉬운 낱말일수록 먼저 */
function botPick(g){
  var L=L_(g),f=CW.filled(g,L),best=-1,bv=-1;
  g.own.forEach(function(o,k){if(o!==-1)return;var a=L.K[k],n=0;a.forEach(function(c){if(f[c])n++;});var v=(1+n/a.length*2)/(CW.W[g.W[k][0]][2]*.5+.5)*(.35+Math.random());if(v>bv){bv=v;best=k;}});
  return best;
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
  if(G.phase!=="play"||isSolo(G)) return false;
  var g=G.g;
  for(i=0;i<g.P.length&&G.phase==="play";i++){p=g.P[i];if(!p.bot||now<p.nx)continue;
    var k=botPick(g);if(k<0)break;CW.award(g,L_(g),i,k,now);g.ev++;p.nx=now+botWait(g,p)*(.5+Math.random());ch=true;fin(G,now);}
  if(G.phase!=="play") return true;
  /* 한동안 아무도 못 맞히면 한 글자를 열어 줌 */
  if(now-g.last>(CW.left(g)<=5?CW.OPEN_FAST:CW.OPEN_MS)){if(CW.openCell(g,L_(g),Math.random)>=0){CW.settle(g,L_(g),-2);g.opn=(g.opn||0)+1;}g.last=now;ch=true;fin(G,now);if(G.phase!=="play")return true;}
  /* 사람이 모두 자리를 비우면(창을 닫음) 30초 뒤에 끝냄 */
  var here=0,hum=0;
  for(i=0;i<g.P.length;i++){p=g.P[i];if(p.bot)continue;hum++;
    if(ctx.solo||ctx.present[p.id]){delete absent[p.id];here++;} else {if(!absent[p.id]) absent[p.id]=now;if(now-absent[p.id]<30000)here++;}
  }
  if(now>=g.end||(hum&&!here)){end(G,now);ch=true;}
  return ch;
}
function newRoomState(){return {v:1,host:me,code:"",pub:true,phase:"lobby",opts:{md:"multi",sz:"b",df:1,lim:15},players:[{id:me,name:myName(),bot:0,u:acct?acct.uid:null}],g:null,bn:0};}

/* ───── 들어가기·나가기 ───── */
function makeRoom(){
  store("g3-name",myName());
  var late=lateJoin;lateJoin=false;
  return new N.Room({game:"crossword",cid:me,name:myName(),late:late,uid:function(){return acct?acct.uid:null;},reduce:reduce,tick:tick,
    onState:function(g){if(G!==g&&g&&g.hn)skew=g.hn-Date.now();G=g;paint();},
    onChat:function(p){window.G3CHAT.onRoomMsg(p);},
    onError:function(m){say(m);leave();}});
}
var skew=0;
function hnow(){return Date.now()+skew;}
function lateOk(){return !!(G&&!G.solo&&G.phase==="play"&&G.g&&G.players.length<MAXP&&G.g.end-hnow()>LATE_CUT);}
function joinLate(){
  if(!room||!G||myPi()>=0||!lateOk()) return;
  room.o.late=true;lateWant=true;sayHold("중간 참가하는 중…");room.sit();
}
function stopWatch(){if(watch){watch.close();watch=null;}}
function locked(){if(window.G3PVLOCK){say("미리보기는 관리자 계정으로 로그인해야 열립니다.");return true;}return false;}
function startSolo(){
  if(locked()) return;
  stopWatch();room=makeRoom();var s=newRoomState();s.pub=false;s.solo=true;
  if(solo.md==="solo"){s.opts={md:"solo",sz:solo.sz,df:solo.df,lim:0};}
  else{s.opts={md:"multi",sz:solo.bsz,df:solo.df,lim:solo.lim};for(var i=0;i<solo.n;i++){s.bn++;s.players.push({id:"bot"+s.bn,name:BOTN[i],bot:solo.lv});}}
  room.solo_(s);window.G3CHAT.setRoom(null);hostStart();
}
/* 솔로 이어서 하기: 판을 이 기기에 저장해 두었다가 다시 엶(쉰 동안의 시간은 빼 줌) */
function saveSolo(){
  if(!G||!isSolo(G)) return;
  if(G.phase==="play") store("cw-run",JSON.stringify({gid:G.gid,opts:G.opts,g:G.g,el:Date.now()-G.g.t0,cur:cur}));
  else if(G.phase==="over") try{localStorage.removeItem("cw-run");}catch(e){}
}
function savedSolo(){
  try{var s=JSON.parse(store("cw-run")||"null");if(s&&s.g&&s.g.bv===CWB.ver&&s.g.W&&s.opts&&s.opts.md==="solo"&&CW.left(s.g)>0)return s;}catch(e){}return null;
}
function resumeSolo(){
  if(locked()) return;var s=savedSolo();if(!s)return;
  stopWatch();room=makeRoom();var st=newRoomState();st.pub=false;st.solo=true;st.opts=s.opts;st.gid=s.gid;st.g=s.g;
  st.g.t0=Date.now()-Math.max(0,s.el||0);st.g.P[0].id=me;st.g.P[0].name=myName();st.phase="play";if(s.cur)cur=s.cur;curFor=s.gid;
  room.solo_(st);window.G3CHAT.setRoom(null);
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
    $("home").hidden=true;lateWant=!!late;sayHold(late?"중간 참가하는 중…":"방에 들어가는 중…");
  });
}
function leave(){
  saveSolo();
  if(room){room.leave();room=null;}
  window.G3CHAT.setRoom(null);
  G=null;overFor=null;sheetOpen=false;lateWant=false;pend=null;curFor=null;unhold();$("modal").hidden=true;listOpen(false);$("ans").blur();
  if(location.hash) history.replaceState(null,"",location.pathname+location.search);
  FV.demo();myLook();
  paint();startWatch();
}
function startWatch(){
  if(NODB||watch) return;
  watch=N.watchRooms("crossword",me,function(list){
    var el=$("rooms");
    var put=function(h){if(el._h!==h){el._h=h;el.innerHTML=h;}};   /* 바뀐 것이 없으면 그대로 두어 누르는 중인 단추가 사라지지 않게 */
    if(!list.length){put('<p class="dim">지금 열려 있는 방이 없습니다.</p>');return;}
    put(list.slice(0,12).map(function(r){var n=+r.n||0,c=esc(r.code),lbl='<span>'+esc(r.name)+'의 방 · '+(r.sz==="h"?"60":"40")+'낱말 · '+(LVN[+r.df]||"쉬움")+' · '+(+r.lim||15)+'분</span><span>'+n+'/'+MAXP+' ';
      if(!r.st) return '<div class="rmRow"><button class="btn sm" data-code="'+c+'">'+lbl+'들어가기</span></button><button class="btn sm ghost rmW" data-code="'+c+'" data-w="1">관전</button></div>';
      if(n>=MAXP||!r.lj) return '<button class="btn sm" data-code="'+c+'" data-w="1">'+lbl+'관전</span></button>';
      return '<div class="rmRow"><button class="btn sm" data-code="'+c+'" data-late="1">'+lbl+'중간 참가</span></button><button class="btn sm ghost rmW" data-code="'+c+'" data-w="1">관전</button></div>';}).join(""));
  });
}
function myPi(){return seatOf(G,me);}

/* ───── 방장: 시작 ───── 최근 이 기기에서 나온 낱말은 되도록 피함 */
function seenGet(){var o={};(store("cw-seen")||"").split(",").forEach(function(w){if(w)o[w]=1;});return o;}
function seenAdd(g){var a=(store("cw-seen")||"").split(",").filter(Boolean),s={};g.W.forEach(function(p){s[CW.W[p[0]][0]]=1;});a=a.filter(function(w){return !s[w];}).concat(Object.keys(s));store("cw-seen",a.slice(-700).join(","));}
function hostStart(){
  var rm=room;if(!rm||!G||G.phase!=="lobby") return;
  $("bStart").disabled=true;sayHold("퍼즐을 만드는 중…");
  setTimeout(function(){
    $("bStart").disabled=false;unhold();if(room!==rm||!G||G.phase!=="lobby")return;
    var pz=CW.gen(CW.pickSeed(),G.opts.sz,G.opts.df,seenGet());
    rm.act({t:"start",pz:pz,srv:SRV&&!G.solo&&users()>=2?1:0});
  },30);
}

/* ───── 그리기 ───── */
function show(id){["home","room","play","look"].forEach(function(k){$(k).hidden=k!==id;});document.body.classList.toggle("playing",id==="play");document.body.classList.toggle("looking",id==="look");}
function paint(){
  if(!G){if($("look").hidden)show("home");return;}
  settleJoin();
  if(room&&room.isHost()&&!G.solo){var lj=lateOk()?1:0,hp=G.players.filter(function(p){return p.id===G.host;})[0]||G.players[0]||{};room.advertise(G.pub&&G.phase!=="over"?{code:G.code,name:hp.name||"",n:G.players.length,lim:G.opts.lim,sz:G.opts.sz,df:G.opts.df,st:G.phase==="lobby"?0:1,lj:lj}:null);}
  if(G.phase==="lobby"){if(G.solo)return;show("room");paintRoom();$("modal").hidden=true;overFor=null;sheetOpen=false;curFor=null;FV.demo();return;}
  if(G.g.bv!==CWB.ver){sayHold("방장과 게임 버전이 달라요. 새로고침(당겨서 새로고침)하면 이어서 볼 수 있어요.");return;}
  show("play");FV.play();
  paintPlay();
}
function paintRoom(){
  var host=G.host===me,n=G.players.length,S=CW.SIZES[G.opts.sz]||CW.SIZES.b;
  $("rCode").textContent=G.code;$("bCopy").hidden=!!G.solo;
  $("rPlayers").innerHTML=G.players.map(function(p,i){
    var r='<div class="p"><span class="dot" style="background:'+SEATC[i%8]+'"></span><span class="nm">'+(window.G3DECO?window.G3DECO.nameHTML(p.name,p.u):esc(p.name))+'</span>';
    if(p.bot){
      if(host) r+='<select data-bot="'+esc(p.id)+'">'+[1,2,3].map(function(l){return '<option value="'+l+'"'+(p.bot===l?" selected":"")+'>'+LVN[l]+'</option>';}).join("")+'</select><button class="x" data-del="'+esc(p.id)+'" aria-label="봇 빼기">×</button>';
      else r+='<small>봇 · '+LVN[p.bot]+'</small>';
    }else r+='<small>'+(p.id===G.host?"방장":"")+(p.id===me?" (나)":"")+'</small>';
    return r+'</div>';
  }).join("");
  $("rHost").hidden=!host;$("bBot").disabled=n>=MAXP;
  seg("oSz",G.opts.sz);seg("oDf",G.opts.df);seg("oLim",G.opts.lim);
  $("oPubL").hidden=!!G.solo;$("oPub").checked=!!G.pub;
  $("oDesc").textContent="낱말 "+S.w+"개짜리 큰 판 하나를 다 같이 봐요("+LVN[G.opts.df]+"). 먼저 맞힌 사람이 그 낱말을 가져가고 10점을 얻어요. 틀리면 글자당 1점씩 깎이고(네 글자 낱말이면 4점) 그 낱말만 3초 쉬어요. "+G.opts.lim+"분이 지나거나 다 풀리면 끝나고, 점수가 가장 많은 사람이 1등이에요.";
  $("rInfo").textContent=host?(n<2?"친구를 부르거나 봇을 넣어 겨뤄 보세요.":""):"방장이 시작하기를 기다리는 중입니다.";
  $("bStart").hidden=!host;
}
function seg(id,v){var e=$(id);if(e)Array.prototype.forEach.call(e.children,function(b){b.classList.toggle("on",b.dataset.v===String(v));});}

/* ── 판(HTML) ── 칸은 판마다 한 번 만들고 글자·색만 바꿈. 끌어서 옮기고, 두 손가락·바퀴·단추로 크기를 바꿈 */
var cur={k:0,c:-1},curFor=null,CEL={},cz=34,px=0,py=0,pend=null,lockTill={},badN=0,lastEv=null,ownWas=null,fitZ=true;
function playable(){return !!(G&&G.phase==="play"&&myPi()>=0);}
function buildBoard(){
  var g=G.g,L=L_(g),h="",c;CEL={};
  Object.keys(L.C).forEach(function(k){c=L.C[k];h+='<div class="cel" data-c="'+c.c+'" style="--x:'+c.x+';--y:'+c.y+'">'+(c.n?"<i>"+c.n+"</i>":"")+"<b></b></div>";});
  $("bd").innerHTML=h;Array.prototype.forEach.call($("bd").children,function(e){CEL[e.dataset.c]=e;});
  $("bd").style.setProperty("--w",g.w);$("bd").style.setProperty("--h",g.h);
}
function area(){var r=$("area").getBoundingClientRect();return {w:r.width,h:r.height,x:r.left,y:r.top};}
function fitSize(){var a=area(),g=G.g;return Math.min((a.w-16)/g.w,(a.h-16)/g.h);}
function minZ(){return Math.max(9,Math.min(26,fitSize()));}
function setZoom(z,ax,ay){
  var a=area(),mx=ax==null?a.w/2:ax,my=ay==null?a.h/2:ay,o=cz;cz=Math.max(minZ(),Math.min(64,z));
  px=mx-(mx-px)*cz/o;py=my-(my-py)*cz/o;clampPan();place();
}
function clampPan(){
  if(!G||!G.g)return;var a=area(),w=G.g.w*cz,h=G.g.h*cz,m=8;
  px=w<=a.w-m*2?(a.w-w)/2:Math.min(m,Math.max(a.w-w-m,px));py=h<=a.h-m*2?(a.h-h)/2:Math.min(m,Math.max(a.h-h-m,py));
}
function place(){var s=$("bd").style;s.setProperty("--c",cz+"px");s.transform="translate("+Math.round(px)+"px,"+Math.round(py)+"px)";$("bd").classList.toggle("tiny",cz<20);}
/* 고른 낱말이 화면 가운데쯤 오게 */
function center(k,soft){
  if(!G||!G.g)return;var L=L_(G.g),K=L.K[k];if(!K)return;var a=area(),A=L.C[K[0]],Z=L.C[K[K.length-1]];
  var l=px+A.x*cz,r=px+(Z.x+1)*cz,t=py+A.y*cz,b=py+(Z.y+1)*cz,m=Math.min(cz*.8,a.w*.08);
  if(soft&&l>=m&&r<=a.w-m&&t>=m*.6&&b<=a.h-m*.6) return;
  px=a.w/2-((A.x+Z.x+1)/2)*cz;py=a.h/2-((A.y+Z.y+1)/2)*cz;clampPan();$("bd").classList.add("glide");place();setTimeout(function(){$("bd").classList.remove("glide");},240);
}
function initView(){var f=fitSize();cz=Math.max(f>=26?Math.min(f,46):f,innerWidth<700?32:34);cz=Math.min(cz,60);px=py=0;clampPan();place();}
function footH(){var h=$("foot").offsetHeight;if(h&&h!==footH.h){footH.h=h;document.body.style.setProperty("--ft",h+"px");return true;}}
function relayout(){if(!G||!G.g||$("play").hidden)return;footH();if(cz<minZ())cz=minZ();clampPan();center(cur.k,true);place();}
/* 고른 낱말 바꾸기 */
function firstBlank(k){var g=G.g,L=L_(g),f=CW.filled(g,L);for(var i=0;i<L.K[k].length;i++)if(!f[L.K[k][i]])return L.K[k][i];return L.K[k][0];}
function pick(k,c,quiet){
  if(!G||!G.g||!(k>=0&&k<G.g.W.length))return;
  if(k!==cur.k)clearAns();
  cur.k=k;cur.c=c!=null?c:firstBlank(k);
  if(!quiet)SND.sfx("cwtap");paintCells();paintFoot();center(k,true);
}
function order(){var g=G.g,L=L_(g),a=g.W.map(function(p,k){return k;});a.sort(function(x,y){return g.W[x][3]-g.W[y][3]||L.num[x]-L.num[y];});return a;}
function step(d){var a=order(),i=a.indexOf(cur.k),n=a.length;for(var j=1;j<=n;j++){var k=a[(i+d*j+n*2)%n];if(G.g.own[k]===-1){pick(k);return;}}}
/* 맞힌 뒤 갈 곳: 방금 채운 낱말과 만나는 남은 낱말(글자가 많이 열린 것 먼저), 없으면 가까운 남은 낱말 */
function nextFrom(k){
  var g=G.g,L=L_(g),f=CW.filled(g,L),best=-1,bv=-1e9,A=L.C[L.K[k][0]];
  g.own.forEach(function(o,q){if(o!==-1)return;var n=0,x=false;L.K[q].forEach(function(c){if(f[c])n++;if(L.K[k].indexOf(c)>=0)x=true;});var B=L.C[L.K[q][0]],v=(x?100:0)+n*3-(Math.abs(A.x-B.x)+Math.abs(A.y-B.y));if(v>bv){bv=v;best=q;}});
  return best;
}
function tapCell(c){
  var C=L_(G.g).C[c];if(!C)return;var own=G.g.own,k;
  if(C.a>=0&&C.d>=0){
    if(cur.c===c) k=cur.k===C.a?C.d:C.a;
    else if(cur.k===C.a||cur.k===C.d) k=cur.k;
    else k=own[C.a]===-1||own[C.d]!==-1?C.a:C.d;
  }else k=C.a>=0?C.a:C.d;
  pick(k,c);if(playable()&&own[k]===-1)focusAns();
}
function focusAns(){var e=$("ans");if(document.activeElement!==e)try{e.focus({preventScroll:true});}catch(x){e.focus();}}
/* 넣는 글자: 한글 조합 중에 답이 맞아 다음 낱말로 넘어가면, 조합이 끝날 때까지 남은 글자(eat)는 못 본 척함 */
var eat="",comp=false,tail="",tailAt=0;
function rawText(){var v=CW.norm($("ans").value);if(!eat)return v;if(v.indexOf(eat)===0)return v.slice(eat.length);return v.length<=eat.length?"":v;}
/* 빈칸만으로 답이 먼저 맞아 넘어간 뒤, 치던 낱말의 나머지 글자(tail)가 다음 낱말 칸에 들어가지 않게 뺌 */
function tailOn(){return tail&&Date.now()-tailAt<2500;}
function ansText(){var v=rawText();if(!tailOn()||!v)return v;return v.indexOf(tail)===0?v.slice(tail.length):tail.indexOf(v)===0?"":v;}
function clearAns(){var e=$("ans");if(comp&&e.value){eat=CW.norm(e.value);}else{e.value="";eat="";}}
function onInput(){
  if(eat&&!comp){var t=ansText();$("ans").value=t;eat="";}
  if(!playable()||G.g.own[cur.k]!==-1){paintCells();return;}
  var s=ansText(),r=rawText();
  if(!lockLeft(cur.k))for(var i=0,a=[r,s];i<2;i++)if(a[i]&&CW.check(G.g,L_(G.g),cur.k,a[i])){var w=CW.word(G.g,cur.k),k=cur.k;send(k,a[i]);tail=a[i]!==w&&w.indexOf(a[i])===0?w.slice(a[i].length):"";tailAt=Date.now();return;}
  if(tail&&!comp&&r.indexOf(tail)===0){$("ans").value=s;eat="";tail="";}
  paintCells();
}
function lockLeft(k){var u=lockTill[k]||0,n=Date.now();return u>n?u-n:0;}
function send(k,s){
  if(!playable()||G.g.own[k]!==-1||(pend&&pend.k===k)) return;
  pend={k:k,at:Date.now(),gid:G.gid};var b=badN;badN=0;clearAns();
  room.act({t:"ans",gid:G.gid,k:k,s:s,bad:b});
  if(pend){paintCells();paintFoot();}
}
/* 확인 단추·엔터 */
function submit(){
  if(!playable()){return;}
  var k=cur.k,s=ansText();if(G.g.own[k]!==-1){step(1);return;}
  if(!s){return;}
  if(lockLeft(k)){return;}
  if(CW.check(G.g,L_(G.g),k,s)){send(k,s);return;}
  var n=L_(G.g).K[k].length,short=s.length<n&&s.length!==blanks(k),cut=0;   /* 글자를 덜 쓴 것은 쉬기만 하고 깎지 않음 */
  if(isSolo(G)||short)badN++;
  if(!isSolo(G)){lockTill[k]=Date.now()+CW.LOCK;if(!short){cut=Math.min(n,G.g.P[myPi()].sc);room.act({t:"miss",gid:G.gid,k:k});}}
  SND.sfx("cwno");toast(short?n+"글자예요":cut?"아니에요 · "+cut+"점 깎였어요":"아니에요","bad");
  comp=false;$("ans").value="";eat="";L_(G.g).K[k].forEach(function(c){var e=CEL[c];e.classList.remove("no");void e.offsetWidth;e.classList.add("no");});
  paintCells();paintFoot();
}
function blanks(k){var f=CW.filled(G.g,L_(G.g)),n=0;L_(G.g).K[k].forEach(function(c){if(!f[c])n++;});return n;}
function hint(){
  if(!playable()||!isSolo(G)||G.g.own[cur.k]!==-1) return;
  var f=CW.filled(G.g,L_(G.g)),c=cur.c>=0&&L_(G.g).K[cur.k].indexOf(cur.c)>=0&&!f[cur.c]?cur.c:firstBlank(cur.k);
  SND.sfx("cwopen");room.act({t:"hint",k:cur.k,c:c});
}
function paintCells(){
  if(!G||!G.g||curFor!==G.gid)return;
  var g=G.g,L=L_(g),f=CW.filled(g,L),over=G.phase==="over",so=isSolo(G),K=L.K[cur.k]||[],pv={},op={};
  (g.op||[]).forEach(function(c){op[c]=1;});
  if(g.own[cur.k]===-1&&!over){var t=pend&&pend.k===cur.k?"":ansText();if(t)CW.align(g,L,cur.k,t,f).forEach(function(s,i){if(s&&!f[K[i]])pv[K[i]]=s;});}
  Object.keys(CEL).forEach(function(c){
    var C=L.C[c],e=CEL[c],fl=!!f[c],own=-1;
    [C.a,C.d].forEach(function(k){if(k>=0&&g.own[k]>=0&&own<0)own=g.own[k];});
    var cls="cel"+(K.indexOf(+c)>=0?" on":"")+(+c===cur.c&&!over?" cu":"")+(fl?" fl":"")+(pv[c]?" pv":"")+(fl&&own<0&&op[c]?" op":"")+(over&&!fl?" ms":"")+(e.classList.contains("no")?" no":"");
    if(e._cls!==cls){e._cls=cls;e.className=cls;}
    var tx=fl||over?C.ch:pv[c]||"";if(e._t!==tx){e._t=tx;e.lastChild.textContent=tx;}
    var co=fl&&own>=0&&!so?SEATC[own%8]:"";if(e._co!==co){e._co=co;if(co)e.style.setProperty("--s",co);else e.style.removeProperty("--s");e.classList.toggle("sc",!!co);e._cls=null;}
    else if(co)e.classList.add("sc");
  });
}
function dirN(k){return G.g.W[k][3]?"세로":"가로";}
function paintFoot(){
  if(!G||!G.g||curFor!==G.gid)return;
  var g=G.g,L=L_(g),k=cur.k,mine=myPi(),over=G.phase==="over",o=g.own[k],n=L.K[k].length,h="";
  h='<b class="q">'+L.num[k]+" "+dirN(k)+'</b><span class="len">'+n+'글자</span><span class="tx">'+esc(CW.clue(g,k))+"</span>";
  if(o>=0||over)h+='<span class="who">'+(o>=0&&!isSolo(G)?'<i style="background:'+SEATC[o%8]+'"></i>'+dnm(g.P[o].name,g.P[o].id)+" · ":"")+"<b>"+esc(CW.word(g,k))+"</b></span>";else if(o===-2)h+='<span class="who"><b>'+esc(CW.word(g,k))+"</b> · 저절로 열림</span>";
  var el=$("clue");if(el._h!==h){el._h=h;el.innerHTML=h;}
  var can=playable();$("ansRow").hidden=!can;$("fNote").hidden=can;
  var e=$("ans"),lk=lockLeft(k),ph=o!==-1?"맞힌 낱말이에요. 다음 낱말로 가 보세요":lk?"잠깐 쉬었다가 다시":n+"글자를 써 보세요";if(e.placeholder!==ph)e.placeholder=ph;
  $("bOk").disabled=!!lk;$("bOk").textContent=lk?Math.ceil(lk/1000)+"초":o!==-1?"다음":"확인";
  $("bHint").hidden=!(can&&isSolo(G));$("bGive").hidden=!(can&&isSolo(G));$("bGive").textContent=giveArm&&Date.now()-giveArm<3000?"한 번 더 누르면 답을 봐요":"정답 보기";
  var nt=over?"판이 끝났습니다. 낱말을 누르면 답과 뜻풀이를 볼 수 있어요":lateOk()?'관전 중 <button class="btn sm pri" id="bLate">중간 참가</button>':"관전 중";
  if(!can&&$("fNote")._h!==nt){$("fNote")._h=nt;$("fNote").innerHTML=nt;}
  if(footH())relayout();
}
var giveArm=0;
function hModeText(){
  var g=G.g,S=CW.SIZES[g.sz]||{},d=g.W.length-CW.left(g);
  if(isSolo(G)) return '솔로<span class="hmL"> · '+(S.t||"")+" · "+LVN[g.df]+'</span> · <b>'+d+"/"+g.W.length+'</b> · <b class="tm">'+mmss(G.phase==="over"?g.stop-g.t0:hnow()-g.t0)+"</b>"+(g.hint?' · 힌트 '+g.hint:"");
  return '멀티<span class="hmL"> · '+LVN[g.df]+'</span> · 남은 낱말 <b>'+CW.left(g)+'</b> · <b class="tm">'+mmss(G.phase==="over"?0:g.end-hnow())+"</b>"+(myPi()<0?' <span class="dim">(구경 중)</span>':"");
}
function paintPlay(){
  var g=G.g,mine=myPi(),L=L_(g);
  if(curFor!==G.gid||!$("bd").firstChild||$("bd")._g!==G.gid){
    var keep=curFor===G.gid;curFor=G.gid;$("bd")._g=G.gid;ownWas=g.own.slice();lastEv=g.opn||0;lockTill={};pend=null;badN=0;giveArm=0;if(!keep){cur={k:order()[0],c:-1};}
    $("play").classList.toggle("solo",isSolo(G));buildBoard();if(!(cur.k<g.W.length))cur.k=0;if(g.own[cur.k]!==-1&&CW.left(g))cur.k=g.own.indexOf(-1);cur.c=firstBlank(cur.k);
    comp=false;$("ans").value="";eat="";hud();if(mine>=0&&G.phase==="play"&&g.own.every(function(o){return o===-1;}))seenAdd(g);
    initView();center(cur.k);if(mine>=0&&matchMedia("(pointer:fine)").matches&&$("modal").hidden)focusAns();
  }
  /* 새로 채워진 낱말 */
  var news=[],mineGot=0;
  g.own.forEach(function(o,k){if(o!==-1&&ownWas[k]===-1){news.push(k);if(o===mine&&mine>=0)mineGot++;}});ownWas=g.own.slice();
  hud();
  if(news.length){
    news.forEach(function(k){L.K[k].forEach(function(c){var e=CEL[c];e.classList.remove("pop");void e.offsetWidth;e.classList.add("pop");});});
    var was=pend&&news.indexOf(pend.k)>=0?pend.k:null;
    if(mineGot){SND.sfx("cwok");if(!isSolo(G))toast(mineGot>1?"+"+mineGot*CW.PT+"점! 낱말 "+mineGot+"개":"+"+CW.PT+"점","good");}
    else if(was!=null){var ow=g.own[was];if(ow>=0)toast(g.P[ow].name+" 님이 먼저 맞혔어요","");}
    else SND.sfx("cwother");
    if(was!=null)pend=null;
    if(g.own[cur.k]!==-1&&G.phase==="play"){var typed=ansText(),byOther=g.own[cur.k]!==mine;
      if(byOther&&was==null&&typed)toast((g.own[cur.k]>=0?g.P[g.own[cur.k]].name+" 님이 ":"")+(g.own[cur.k]>=0?"먼저 맞혔어요":"저절로 열렸어요"),"");
      clearAns();var nx=nextFrom(cur.k);if(nx>=0){cur.k=nx;cur.c=firstBlank(nx);center(nx,true);}}
  }
  if((g.opn||0)!==lastEv){if((g.opn||0)>lastEv&&!news.length)SND.sfx("cwopen");lastEv=g.opn||0;}
  var CC=CW.filled(g,L);if(cur.c>=0&&CC[cur.c]&&g.own[cur.k]===-1)cur.c=firstBlank(cur.k);
  paintCells();paintFoot();paintList();
  if(isSolo(G))saveSolo();
  if(G.phase==="over"&&overFor!==G.gid){overFor=G.gid;$("ans").blur();listOpen(false);setTimeout(function(){if(G&&G.phase==="over")openSheet(true);},900);SND.sfx("over");srvAfterGame();}
  else if(sheetOpen) openSheet(G.phase==="over");
  srvMine();
}
/* 위쪽 줄: 모드·남은 낱말·시간, 멀티는 이름표(점수) */
function hud(){
  var g=G.g,mine=myPi(),t=hModeText();if($("hMode")._h!==t){$("hMode")._h=t;$("hMode").innerHTML=t;}
  $("bSheet").hidden=isSolo(G);$("hChips").hidden=isSolo(G);if(isSolo(G))return;
  var rk=g.rk||CW.ranks(g.P),h=g.P.map(function(p,i){
    return '<div class="chip'+(i===mine?" me":"")+(rk[i]===1&&p.sc?" top":"")+'" style="--s:'+SEATC[i%8]+'"><span class="n">'+dnm(p.name,p.id)+'</span><b>'+p.sc+"</b></div>";}).join("");
  if($("hChips")._h!==h){$("hChips")._h=h;var b=$("hud").offsetHeight;$("hChips").innerHTML=h;$("hChips").style.setProperty("--n",Math.min(4,g.P.length));$("hChips").style.setProperty("--nw",g.P.length);if($("hud").offsetHeight!==b&&curFor===G.gid)relayout();}
}
/* 뜻풀이 목록: PC 는 왼쪽에 늘, 휴대폰은 "목록" 단추로 */
function listOpen(v){$("list").classList.toggle("open",!!v);$("play").classList.toggle("lst",!!v);}
function paintList(){
  var g=G.g,L=L_(g),a=order(),h="";
  [0,1].forEach(function(d){h+='<section><h3>'+(d?"세로":"가로")+"</h3>"+a.filter(function(k){return g.W[k][3]===d;}).map(function(k){var o=g.own[k];
    return '<button data-k="'+k+'" class="'+(k===cur.k?"on ":"")+(o!==-1?"ok":"")+'"'+(o>=0&&!isSolo(G)?' style="--s:'+SEATC[o%8]+'"':"")+"><i>"+L.num[k]+"</i><span>"+esc(CW.clue(g,k))+(o!==-1||G.phase==="over"?" <b>"+esc(CW.word(g,k))+"</b>":' <small>'+L.K[k].length+"글자</small>")+"</span></button>";}).join("")+"</section>";});
  var el=$("lsBody");if(el._h!==h){el._h=h;el.innerHTML=h;var on_=el.querySelector(".on");if(on_&&el._k!==cur.k){el._k=cur.k;var r=on_.getBoundingClientRect(),R=el.getBoundingClientRect();if(r.top<R.top||r.bottom>R.bottom)el.scrollTop+=r.top-R.top-R.height/3;}}
}
function toast(t,cls){var el=$("toast");el.textContent=t;el.className="on "+(cls||"");clearTimeout(toastT);toastT=setTimeout(function(){el.className="";},1500);}
function sheetHTML(){
  var g=G.g,mine=myPi(),rk=g.rk||CW.ranks(g.P),ord=g.P.map(function(p,i){return i;}).sort(function(a,b){return rk[a]-rk[b]||a-b;});
  return '<div class="sheetwrap"><table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>점수</th><th>맞힌 낱말</th><th>글자</th><th>오답</th></tr></thead><tbody>'+ord.map(function(i){
    var p=g.P[i];
    return '<tr'+(i===mine?' class="me"':'')+'><td class="num">'+rk[i]+'</td><td class="nm"><span style="color:'+SEATC[i%8]+'">●</span> '+dnm(p.name,p.id,1)+(p.bot?' <small class="dim">봇</small>':"")+'</td><td class="big">'+p.sc+'</td><td class="num">'+p.n+'</td><td class="num">'+p.ch+'</td><td class="num">'+(p.bot?"-":p.bad)+'</td></tr>';
  }).join("")+'</tbody></table></div><p class="dim" style="margin-top:6px">낱말 하나에 10점, 틀리면 글자당 1점씩 깎여요. 점수가 같으면 맞힌 글자가 많은 사람, 그것도 같으면 먼저 그 점수에 닿은 사람이 앞이에요.</p>';
}
function soloHTML(){
  var g=G.g,ms=g.stop-g.t0,t=CW.soloMs(ms,g.hint),bk="cw-best-"+g.sz+g.df,b=+store(bk)||0,nw=false;
  if(!g.gave&&!g.nb){g.nb=1;if(!b||t<b){nw=true;store(bk,String(t));g.nw=1;b=t;}}
  return '<div class="soloRes"><p class="big">'+(g.gave?g.P[0].n+" / "+g.W.length+"개":mmss(t))+'</p><p class="dim">'+esc((CW.SIZES[g.sz]||{}).t||"")+" · "+LVN[g.df]+" · 낱말 "+g.W.length+'개</p>'+
    (g.gave?'<p>여기서 답을 열어 봤어요. 판 보기를 누르면 못 푼 답이 연하게 나와요.</p>':'<p>푼 시간 '+mmss(ms)+(g.hint?" + 힌트 "+g.hint+"번("+g.hint*20+"초)":" · 힌트 없이!")+(g.P[0].bad?" · 오답 "+g.P[0].bad+"번":"")+'</p><p class="'+(g.nw?"acc":"dim")+'">'+(g.nw?"이 기기 새 기록이에요!":"이 기기 최고 기록 "+mmss(b))+'</p>')+'</div>';
}
function openSheet(final){
  sheetOpen=true;var g=G.g,so=isSolo(G);
  if(so){$("mTitle").textContent=g.gave?"솔로 · 정답 보기":"다 풀었어요!";$("mBody").innerHTML=soloHTML();
    $("mBtns").innerHTML='<button class="btn pri" id="mAgain">새 퍼즐</button><button class="btn ghost" id="mLeave">나가기</button><button class="btn ghost" id="mClose">판 보기</button>';$("modal").hidden=false;return;}
  var rk=g.rk||CW.ranks(g.P),w=g.P.filter(function(p,i){return rk[i]===1;}).map(function(p){return p.name;});
  $("mTitle").textContent=final?"결과 · 1등 "+w.join(", "):"지금 순위";$("mBody").innerHTML=sheetHTML();
  var b="";
  if(final){
    b+=G.host===me?'<button class="btn pri" id="mAgain">한 판 더</button>':'<p class="dim" style="flex:1 1 100%">방장이 다시 시작하기를 기다리는 중입니다.</p>';
    b+='<button class="btn ghost" id="mLeave">나가기</button><button class="btn ghost" id="mClose">판 보기</button>';
  }else b='<button class="btn" id="mClose">닫기</button>';
  $("mBtns").innerHTML=b;$("modal").hidden=false;
}

/* ───── 서버 기록 ─────
   로그인한 사람이 둘 이상인 방: 사람마다 자기 결과를 보내고 서버가 모아 순위를 남깁니다.
   봇하고만 한 판은 연습 기록(적은 포인트, 하루 상한), 솔로는 솔로 기록(크기·난이도마다 빠른 시간). */
var SRV=!NODB&&(((N.NS==="live"||(N.PV&&N.NS==="pv"))&&!/^zz/i.test(me))||Q.has("srv")),sv=null,pracFor=null;
function rpc(n,a){return N.sb().then(function(c){return c.rpc(n,a);}).then(function(r){if(r.error)throw r.error;return r.data;});}
function scid(){return String(me).toLowerCase().replace(/[^a-z0-9]/g,"").slice(0,40);}
function users(){var n=0;G.players.forEach(function(p){if(!p.bot&&p.u)n++;});return n;}
function humans(g){var n=0;for(var i=0;i<g.P.length;i++)if(!g.P[i].bot)n++;return n;}
function srvMine(){
  if(!G.srv||!G.g||myPi()<0) return;
  var g=G.g,gid=G.gid,p=g.P[myPi()];
  if(!sv||sv.gid!==gid){
    var s=sv={gid:gid,key:G.code+":"+gid,secret:null,rep:false,closing:false};
    s.p=(scid().length<8?Promise.reject():rpc("g3cw_open",{p_key:s.key,p_cid:scid(),p_sz:g.sz,p_df:g.df,p_lim:g.lim/60000,p_words:g.W.length})).then(function(d){if(!d||!d.secret)throw new Error("open");s.secret=d.secret;});
    s.p.then(null,function(){s.bad=true;});
  }
  var s2=sv;if(s2.bad||s2.rep||G.phase!=="over") return;
  s2.rep=true;
  s2.p.then(function(){return rpc("g3cw_report",{p_key:s2.key,p_cid:scid(),p_secret:s2.secret,p_n:p.n,p_ch:p.ch,p_at:Math.max(0,Math.min(g.lim,(p.at||g.t0)-g.t0)),p_bad:Math.min(999,p.bad),p_sc:p.sc});})
    .then(function(){s2.ok=true;srvClose(s2,0);},function(){});
}
function srvClose(s,n){
  if(s.closing&&n===0) return;s.closing=true;
  rpc("g3cw_close",{p_key:s.key,p_cid:scid(),p_secret:s.secret}).then(function(r){
    if(r&&r.wait&&n<8) setTimeout(function(){srvClose(s,n+1);},4000); else srvAfter(r&&r.saved>0);
  },function(){if(n<6)setTimeout(function(){srvClose(s,n+1);},5000);});
}
function srvAfterGame(){
  if(!SRV||!acct||!G||!G.g||pracFor===G.gid) return;
  var g=G.g,mine=myPi();if(mine<0||humans(g)!==1) return;pracFor=G.gid;var p=g.P[mine];
  if(isSolo(G)){
    if(g.gave) return;
    rpc("g3cw_solo",{p_key:"solo-"+G.gid,p_sz:g.sz,p_df:g.df,p_ms:Math.round(g.stop-g.t0),p_hints:g.hint,p_words:g.W.length,p_bad:Math.min(999,p.bad)}).then(function(){srvAfter(true);},function(){});return;
  }
  if(g.P.length<2) return;
  var lv=3,rk=g.rk||CW.ranks(g.P);g.P.forEach(function(q){if(q.bot)lv=Math.min(lv,q.bot);});
  rpc("g3_practice_add",{p_game:"crossword",p_mode:g.sz+"-"+g.df+"-"+(g.lim/60000),p_key:"solo-"+G.gid,p_level:lv===1?"easy":lv===3?"hard":"normal",
    p_bots:g.P.length-1,p_rank:rk[mine],p_score:p.sc,p_stat:{sz:g.sz,df:g.df,n:p.n,ch:p.ch,w:g.W.length,bad:Math.min(999,p.bad)}}).then(function(){srvAfter(true);},function(){});
}
function srvAfter(saved){
  if(!acct||!saved) return;
  rpc("g3cw_claim",{}).then(function(a){
    if(a&&a.length) say("업적 달성: "+a.map(function(x){return x.name+" (+"+x.points+"P)";}).join(", "));
    return rpc("claim_level_rewards",{});
  }).then(function(l){if(l&&l.length) setTimeout(function(){say("레벨 보상: "+l.map(function(x){return x.name;}).join(", "));},2800);},function(){});
}

/* ───── 순위 · 전적 · 업적 화면 ───── */
var recTab="rank",recPer="week",recSz="m",recDf=1;
var PERN={day:"오늘",week:"이번 주",month:"이번 달",all:"전체"};
function recOpen(){
  sheetOpen=false;$("mTitle").textContent="십자말풀이 기록";
  function sg(id,at,arr,v,hid){return '<div class="seg" id="'+id+'" style="margin-top:6px"'+(hid?" hidden":"")+">"+arr.map(function(x){return '<button data-'+at+'="'+x[0]+'"'+(String(v)===String(x[0])?' class="on"':"")+">"+x[1]+"</button>";}).join("")+"</div>";}
  var best=recTab==="best";
  $("mBody").innerHTML=sg("recTabs","tab",[["rank","멀티 순위"],["best","솔로 기록"],["hist","내 전적"],["ach","업적"]],recTab)+
    sg("recPer","per",Object.keys(PERN).map(function(k){return [k,PERN[k]];}),recPer,!(recTab==="rank"||best))+
    sg("recSz","sz",SOLO_SZ.map(function(k){return [k,CW.SIZES[k].t];}),recSz,!best)+sg("recDf","df",[1,2,3].map(function(k){return [k,LVN[k]];}),recDf,!best)+
    '<div id="recBox" class="sheetwrap" style="margin-top:8px;min-height:120px"><p class="dim">불러오는 중…</p></div>';
  $("mBtns").innerHTML='<button class="btn" id="mClose">닫기</button>';$("modal").hidden=false;
  var tab=recTab,per=recPer,box=$("recBox");
  function put(h){if($("recBox")===box)box.innerHTML=h;}
  function none(t){put('<p class="dim">'+t+'</p>');}
  function fail(){none("기록을 불러오지 못했습니다. (서버 준비 중이거나 인터넷 문제)");}
  if(NODB){none("서버를 쓰지 않는 시험 주소입니다.");return;}
  if(tab==="hist"&&!acct){none("로그인하면 내 전적이 남습니다.");return;}
  if(tab==="rank") rpc("g3_rank_board",{p_game:"crossword",p_period:per,p_friends:false}).then(dprep).then(function(a){
    if(!a||!a.length) return none("아직 기록이 없습니다. 사람끼리 한 판(로그인한 사람 2명 이상)이 순위에 들어갑니다.");
    put('<table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>1등</th><th>판 수</th><th>평균 등수</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm">'+rkn(r)+'</td><td class="big">'+r.wins+'</td><td class="num">'+r.games+'</td><td class="num">'+r.avg_rank+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else if(best) rpc("g3cw_best_board",{p_period:per,p_sz:recSz,p_df:recDf}).then(dprep).then(function(a){
    if(!a||!a.length) return none("아직 기록이 없습니다. 로그인하고 솔로 판을 끝까지 풀면 들어갑니다.");
    put('<table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>가장 빠른 시간</th><th>힌트</th><th>푼 판</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm">'+rkn(r)+'</td><td class="big">'+mmss(r.best_ms)+'</td><td class="num">'+r.hints+'</td><td class="num">'+r.clears+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else if(tab==="hist") rpc("g3_my_history",{p_game:"crossword",p_limit:30}).then(function(a){
    if(!a||!a.length) return none("아직 전적이 없습니다.");
    var BL={"bot:easy":"봇전 쉬움","bot:normal":"봇전 보통","bot:hard":"봇전 어려움",match:"대전"};
    put('<table class="sheet"><thead><tr><th>날짜</th><th>종류</th><th>판</th><th>등수·시간</th><th>맞힌 낱말</th></tr></thead><tbody>'+a.map(function(r){
      var d=new Date(r.at),st=r.stat||{};
      var so=+st.solo===1;
      return '<tr><td class="num">'+(d.getMonth()+1)+"/"+d.getDate()+'</td><td>'+(so?"솔로 "+(LVN[+st.df]||""):BL[r.kind]||"")+'</td><td class="num">'+(+st.w||"-")+'개</td><td class="num">'+(so?mmss(+st.tot||0):(+r.rank)+"/"+(+r.players))+'</td><td class="big">'+(+st.n||0)+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else N.sb().then(function(c){
    return Promise.all([c.from("achievements").select("id,name,descr,hidden,points,sort").eq("game","crossword").order("sort"),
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

/* ───── 상점(모두 내 화면에만 보임): 책상·판 종이·글씨 ───── */
var CAT={desk:{kind:"cwdesk",list:[["classic","초록 재단판"],["navy","남색 재단판"],["pink","분홍 재단판"],["oak","참나무 책상"],["walnut","호두나무 책상"],["marble","대리석 책상"],["night","별밤 책상"],["gold","금빛 책상"]]},
  paper:{kind:"cwpaper",list:[["classic","원고지"],["graph","모눈 공책"],["news","신문지"],["board","칠판"],["blossom","벚꽃 편지지"],["night","밤하늘"],["gold","금박 종이"]]},
  pen:{kind:"cwpen",list:[["classic","먹색 글씨"],["pencil","연필"],["red","빨간 색연필"],["blue","파란 만년필"],["chalk","분필"],["forest","숲빛 잉크"],["gold","금빛 붓펜"]]}};
var ACHN={cw_solo30:"업적 ‘서른 번째 원고지’",cw_words500:"업적 ‘낱말 부자’",cw_wins10:"업적 ‘낱말 대장’"};
var SLOT={cwdesk:"desk",cwpaper:"paper",cwpen:"pen"},BASEL={desk:"classic",paper:"classic",pen:"classic"};
function known(t,k){return CAT[t].list.some(function(x){return x[0]===k;});}
var SHOP={tab:"desk",sel:{},by:{},owned:{},eq:Object.assign({},BASEL),bal:null,busy:false,arm:null};
function myLookLoad(){
  if(NODB||!acct) return Promise.resolve();
  return rpc("g3_looks",{ids:[acct.uid]}).then(function(rows){var e=Object.assign({},BASEL);(rows||[]).forEach(function(r){var t=SLOT[r.slot],k=r.data&&r.data.k;if(t&&known(t,k))e[t]=k;});SHOP.eq=e;if($("look").hidden)myLook();},function(){});
}
function shopLoad(){
  if(NODB) return Promise.resolve();
  return N.sb().then(function(c){
    var jobs=[c.from("items").select("id,kind,name,price,data").in("kind",["cwdesk","cwpaper","cwpen"])];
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
function wear(o){FV.setDesk(o.desk==="classic"?"mat":o.desk);document.body.dataset.paper=o.paper||"classic";document.body.dataset.pen=o.pen||"classic";}
function myLook(){wear(SHOP.eq);}
function lookNow(){wear(SHOP.sel);}
function swatch(k){var d=FV.DESKS[k==="classic"?"mat":k];return "linear-gradient(135deg,"+d.b+" 0 60%,"+d.e+" 61%)";}
function lookPaint(){
  Array.prototype.forEach.call($("lkTabs").children,function(b){b.classList.toggle("on",b.dataset.t===SHOP.tab);});
  var t=SHOP.tab,sel_=SHOP.sel[t],b=$("lkAct"),s=shopState(t,sel_);
  $("lkList").innerHTML=CAT[t].list.map(function(it){
    var q=shopState(t,it[0]),ic=t==="desk"?'<i style="background:'+swatch(it[0])+'"></i>':t==="paper"?'<i class="pp" data-paper="'+it[0]+'"><b class="cel fl">말</b></i>':'<i class="pp" data-pen="'+it[0]+'"'+(it[0]==="chalk"?' data-paper="board"':"")+'><b class="cel fl">글</b></i>';
    return '<button data-k="'+it[0]+'" class="'+(sel_===it[0]?"on ":"")+"s-"+q.st+'">'+ic+'<span>'+it[1]+'</span><small>'+(q.st==="eq"?"장착 중":q.txt)+'</small></button>';
  }).join("");
  $("lkBal").textContent=NODB?"시험 주소 · 입혀 보기만":!acct?"로그인하면 사고 장착할 수 있어요":SHOP.bal==null?"":"내 포인트 "+SHOP.bal.toLocaleString()+"P";
  b.hidden=false;var can=acct&&!NODB&&!SHOP.busy;
  if(s.st==="eq"){b.textContent="장착 중";b.disabled=true;}
  else if(s.st==="own"){b.textContent="장착";b.disabled=!can;}
  else if(s.st==="buy"){var short=SHOP.bal!=null&&SHOP.bal<s.it.price;b.textContent=short?"포인트 부족 ("+s.it.price+"P)":SHOP.arm===s.it.id?"한 번 더 누르면 삽니다":"사기 "+s.it.price+"P";b.disabled=!can||short;}
  else{b.textContent=s.st==="rew"?s.txt:"준비 중";b.disabled=true;}
}
/* 상점 견본: 작은 판 하나 */
function lookDemo(){
  var P=[[0,1,"십",1],[1,1,"자"],[2,1,"말"],[3,1,"풀"],[4,1,"이"],[1,0,"의",2],[1,2,"석"],[4,2,"사",3],[3,3,"연"],[4,3,"필"]];P.pop();P.pop();
  $("lkDemo").innerHTML='<div class="dm">'+P.map(function(p,i){return '<div class="cel'+(i>6?"":" fl")+(p[1]===1?" on":"")+'" style="--x:'+p[0]+";--y:"+p[1]+'">'+(p[3]?"<i>"+p[3]+"</i>":"")+"<b>"+(i>6?"":p[2])+"</b></div>";}).join("")+"</div>";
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
    rpc("g3_equip_set",{p_slot:CAT[t].kind,p_item:s.def?null:s.it.id}).then(function(){SHOP.eq[t]=k;SND.sfx("cwtap");},function(e){say("장착하지 못했습니다. "+(e&&e.message||""));})
      .then(function(){SHOP.busy=false;lookPaint();});
  }
}
function lookOpen(){
  if(locked()||!FV.ready())return;
  SHOP.sel=Object.assign({},SHOP.eq);SHOP.arm=null;
  show("look");FV.play();lookNow();lookDemo();lookPaint();
  shopLoad().then(function(){if(!$("look").hidden){SHOP.sel=Object.assign({},SHOP.eq,SHOP.sel);lookPaint();}});
}
function lookClose(){FV.demo();myLook();show("home");}

/* ───── 소리 ───── */
function sndLabel(){var t=SND.label();$("bSnd").textContent=t;$("bSnd0").textContent=t;}
/* ───── 버튼 ───── */
function on(id,ev,f){$(id).addEventListener(ev,f);}
function soloModal(){
  if(locked()) return;
  sheetOpen=false;var bot=solo.md==="bot",sv_=savedSolo();$("mTitle").textContent="솔로 모드";
  function sg(id,k,arr){return '<div class="seg" id="'+id+'" data-s="'+k+'">'+arr.map(function(x){return '<button data-v="'+x[0]+'"'+(String(solo[k])===String(x[0])?' class="on"':"")+">"+x[1]+"</button>";}).join("")+"</div>";}
  $("mBody").innerHTML=sg("sMd","md",[["solo","혼자 풀기"],["bot","봇과 겨루기"]])+
    '<p class="dim" style="margin-top:8px">'+(bot?"멀티 모드와 같은 큰 판에서 봇보다 먼저 맞혀 점수를 모아요.":"시간 제한 없이 차분히 풀어요. 막히면 힌트로 한 글자를 열 수 있어요(기록에 20초가 더해져요).")+"</p>"+
    "<h2>판 크기</h2>"+(bot?sg("sBsz","bsz",[["b","크게 · 40낱말"],["h","아주 크게 · 60낱말"]]):sg("sSz","sz",[["s","작게 · 12낱말"],["m","보통 · 18낱말"],["l","크게 · 26낱말"]]))+
    "<h2>문제 난이도</h2>"+sg("sDf","df",[[1,"쉬움"],[2,"보통"],[3,"어려움"]])+
    (bot?"<h2>봇 수</h2>"+sg("sN","n",[[1,"1명"],[3,"3명"],[5,"5명"],[7,"7명"]])+"<h2>봇 수준</h2>"+sg("sLv","lv",[[1,"쉬움"],[2,"보통"],[3,"어려움"]])+"<h2>판 시간</h2>"+sg("sLim","lim",LIMS.map(function(l){return [l,l+"분"];})):"");
  $("mBtns").innerHTML=(sv_&&!bot?'<button class="btn pri" id="mCont">이어서 하기 ('+(sv_.g.W.length-CW.left(sv_.g))+"/"+sv_.g.W.length+")</button>":"")+'<button class="btn'+(sv_&&!bot?"":" pri")+'" id="mSolo">'+(sv_&&!bot?"새 퍼즐":"시작")+'</button><button class="btn ghost" id="mClose">닫기</button>';$("modal").hidden=false;
}
on("bSolo","click",soloModal);
on("bMake","click",startRoom);
on("bJoin","click",function(){joinRoom($("code").value);});
on("rooms","click",function(e){var b=e.target.closest("[data-code]");if(b){if(b.dataset.w==="1")N.wantWatch=1;joinRoom(b.dataset.code,b.dataset.late==="1");}});
on("bLeave","click",leave);
on("bQuit","click",function(){if(G&&G.phase==="play"&&myPi()>=0&&!isSolo(G)&&!confirm("판에서 나갈까요? 지금까지 얻은 점수로 순위가 정해져요."))return;if(G&&G.phase==="play"&&isSolo(G))say("여기까지 저장했어요. 솔로 모드에서 이어서 할 수 있어요.");leave();});
on("bStart","click",hostStart);
on("bBot","click",function(){room.act({t:"bot+"});});
on("rPlayers","click",function(e){var b=e.target.closest("[data-del]");if(b)room.act({t:"bot-",id:b.dataset.del});});
on("rPlayers","change",function(e){var s=e.target.closest("[data-bot]");if(s)room.act({t:"botlv",id:s.dataset.bot,lv:+s.value});});
on("oSz","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",sz:b.dataset.v});});
on("oDf","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",df:+b.dataset.v});});
on("oLim","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",lim:+b.dataset.v});});
on("oPub","change",function(e){room.act({t:"opts",pub:e.target.checked});});
on("bCopy","click",function(){
  var u=location.origin+location.pathname+location.search+"#"+G.code;
  if(navigator.clipboard) navigator.clipboard.writeText(u).then(function(){say("초대 링크를 복사했습니다.");},function(){say(u);}); else say(u);
});
on("bRec","click",recOpen);on("bLook","click",lookOpen);on("lkBack","click",lookClose);on("lkAct","click",lookAct);
$("lkTabs").addEventListener("click",function(e){var b=e.target.closest("button");if(b){SHOP.tab=b.dataset.t;SHOP.arm=null;lookPaint();}});
$("lkList").addEventListener("click",function(e){var b=e.target.closest("button");if(b)lookPick(b.dataset.k);});
on("mBody","click",function(e){
  var b=e.target.closest("[data-tab],[data-per],[data-sz],[data-df]");
  if(b){var d=b.dataset;if(d.tab)recTab=d.tab;else if(d.per)recPer=d.per;else if(d.sz)recSz=d.sz;else recDf=+d.df;recOpen();return;}
  var s=e.target.closest("[data-s] [data-v]");
  if(s){var k=s.parentNode.dataset.s,v=s.dataset.v;solo[k]=/^\d+$/.test(v)?+v:v;store("cw-"+(k==="n"?"bn":k),String(v));soloModal();}
});
on("bSheet","click",function(){if(G&&G.g)openSheet(G.phase==="over");});
on("mBtns","click",function(e){
  var id=e.target.id;
  if(id==="mClose"){sheetOpen=false;$("modal").hidden=true;}
  else if(id==="mAgain"){sheetOpen=false;if(G&&isSolo(G)){$("modal").hidden=true;overFor=null;room.act({t:"again"});hostStart();}else{var bots=G&&G.solo;room.act({t:"again"});if(bots){$("modal").hidden=true;overFor=null;hostStart();}}}
  else if(id==="mLeave"){leave();}
  else if(id==="mSolo"){$("modal").hidden=true;startSolo();}
  else if(id==="mCont"){$("modal").hidden=true;resumeSolo();}
});
/* 판: 누르기·끌기·두 손가락 확대 */
(function(){
  var pts={},n=0,st=null,moved=false,ar=$("area");
  function list(){return Object.keys(pts).map(function(k){return pts[k];});}
  function base(){var a=list(),r=area();if(a.length>=2){var dx=a[0].x-a[1].x,dy=a[0].y-a[1].y;st={d:Math.hypot(dx,dy)||1,z:cz,mx:(a[0].x+a[1].x)/2-r.x,my:(a[0].y+a[1].y)/2-r.y,px:px,py:py};}else if(a.length)st={x:a[0].x,y:a[0].y,px:px,py:py};}
  ar.addEventListener("pointerdown",function(e){if(e.button>0||e.target.closest("button"))return;e.preventDefault();pts[e.pointerId]={x:e.clientX,y:e.clientY};n=list().length;if(n===1)moved=false;base();try{ar.setPointerCapture(e.pointerId);}catch(x){}});
  ar.addEventListener("pointermove",function(e){
    if(!pts[e.pointerId]||!G||!G.g)return;pts[e.pointerId]={x:e.clientX,y:e.clientY};var a=list();
    if(a.length>=2&&st.d){moved=true;var r=area(),d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),mx=(a[0].x+a[1].x)/2-r.x,my=(a[0].y+a[1].y)/2-r.y,z=Math.max(minZ(),Math.min(64,st.z*d/st.d));px=mx-(st.mx-st.px)*z/st.z;py=my-(st.my-st.py)*z/st.z;cz=z;clampPan();place();}
    else if(st&&st.x!=null){var dx=e.clientX-st.x,dy=e.clientY-st.y;if(!moved&&dx*dx+dy*dy<81)return;moved=true;px=st.px+dx;py=st.py+dy;clampPan();place();}
  });
  function up(e){
    if(!pts[e.pointerId])return;delete pts[e.pointerId];
    if(!list().length){if(!moved&&e.type==="pointerup"&&G&&G.g){var r=area(),x=Math.floor((e.clientX-r.x-px)/cz),y=Math.floor((e.clientY-r.y-py)/cz);if(x>=0&&y>=0&&x<G.g.w&&y<G.g.h)tapCell(y*G.g.w+x);}st=null;}
    else base();
  }
  ar.addEventListener("pointerup",up);ar.addEventListener("pointercancel",up);
  ar.addEventListener("wheel",function(e){if(!G||!G.g)return;e.preventDefault();var r=area();setZoom(cz*Math.exp(-e.deltaY*.0014),e.clientX-r.x,e.clientY-r.y);},{passive:false});
})();
on("bZi","click",function(){setZoom(cz*1.25);center(cur.k,true);});on("bZo","click",function(){setZoom(cz/1.25);});
on("bList","click",function(){listOpen(!$("list").classList.contains("open"));});on("lsX","click",function(){listOpen(false);});
on("lsBody","click",function(e){var b=e.target.closest("[data-k]");if(!b||!G||!G.g)return;listOpen(false);pick(+b.dataset.k);if(playable())focusAns();});
on("bPrev","click",function(){step(-1);});on("bNext","click",function(){step(1);});
/* 단추를 눌러도 글자판이 닫히지 않게 */
["bPrev","bNext","bOk","bHint"].forEach(function(id){$(id).addEventListener("pointerdown",function(e){e.preventDefault();});});
on("bOk","click",submit);on("bHint","click",hint);
on("bGive","click",function(){if(!giveArm||Date.now()-giveArm>3000){giveArm=Date.now();paintFoot();setTimeout(function(){if(G&&G.g&&!$("play").hidden)paintFoot();},3050);return;}giveArm=0;room.act({t:"give"});});
on("fNote","click",function(e){if(e.target.id==="bLate")joinLate();});
var A=$("ans");
A.addEventListener("compositionstart",function(){comp=true;});
A.addEventListener("compositionend",function(){comp=false;if(eat){var t=ansText();A.value=t;eat="";}onInput();});
A.addEventListener("input",function(e){comp=!!e.isComposing;onInput();});
A.addEventListener("keydown",function(e){
  if(e.key==="Enter"){if(e.isComposing||e.keyCode===229){setTimeout(submit,0);}else submit();e.preventDefault();}
  else if(e.key==="Tab"){e.preventDefault();step(e.shiftKey?-1:1);}
  else if((e.key==="ArrowDown"||e.key==="ArrowUp")&&!e.isComposing){e.preventDefault();step(e.key==="ArrowDown"?1:-1);}
  else if(e.key===" "&&!e.isComposing){e.preventDefault();var C=G&&G.g&&L_(G.g).C[cur.c];if(C&&C.a>=0&&C.d>=0)pick(cur.k===C.a?C.d:C.a,cur.c);}
  else if(e.key==="Escape"){A.blur();}
});
/* PC: 어디를 보고 있든 글자를 치기 시작하면 답 칸으로 */
window.addEventListener("keydown",function(e){
  if($("play").hidden||!$("modal").hidden||e.ctrlKey||e.metaKey||e.altKey)return;var t=document.activeElement;if(t===A||(t&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;
  if(playable()&&(e.key.length===1||e.key==="Process")&&e.key!==" ")focusAns();else if(e.key==="Tab"&&playable()){e.preventDefault();focusAns();}
});
/* 화면 글자판이 올라오면 그만큼 줄어든 화면에 맞춤 */
function vv(){
  var v=window.visualViewport,h=v?v.height:innerHeight,t=v?v.offsetTop:0,k=innerHeight-h>120&&document.activeElement===A;
  document.body.classList.toggle("kbd",k);$("play").style.height=k?h+"px":"";$("play").style.top=k?t+"px":"";
  relayout();
}
if(window.visualViewport){visualViewport.addEventListener("resize",vv);visualViewport.addEventListener("scroll",vv);}
A.addEventListener("blur",function(){setTimeout(vv,60);});
window.addEventListener("resize",function(){setTimeout(vv,50);});
function sndNext(){SND.setMode(SND.mode()+1);sndLabel();SND.sfx("click");}
on("bSnd","click",sndNext);on("bSnd0","click",sndNext);
on("nick","change",function(){store("g3-name",myName());});
/* 남은 시간·쉬는 시간, 답이 방장에게 안 닿았으면 다시 보낼 수 있게 풀어 줌 */
var tickS=0,wasLk=0,wasLate=false;
setInterval(function(){
  if(!G||!G.g||$("play").hidden||G.phase!=="play") return;
  var t=hModeText();if($("hMode")._h!==t){$("hMode")._h=t;$("hMode").innerHTML=t;}
  if(!isSolo(G))$("hMode").classList.toggle("low",G.g.end-hnow()<60000);
  if(pend&&Date.now()-pend.at>3500){pend=null;toast("답이 안 갔어요. 다시 써 주세요","");paintCells();paintFoot();}
  var lk=Math.ceil(lockLeft(cur.k)/1000),lt=lateOk();if(lk!==wasLk||lt!==wasLate){wasLk=lk;wasLate=lt;paintFoot();if(!lk&&playable())onInput();}
  if(isSolo(G)&&++tickS%20===0)saveSolo();
},250);
window.addEventListener("pagehide",saveSolo);

/* ───── 시작 ───── */
$("nick").value=clean(Q.get("name")||store("g3-name")||("손님"+Math.floor(100+Math.random()*900)));
window.G3CHAT.init({cid:me,name:myName,say:say});
N.account().then(function(a){if(!a)return;acct=a;if(room&&G&&G.phase==="lobby")room.act({t:"hello",name:clean(a.name),u:a.uid});myLookLoad();$("nick").value=clean(a.name);$("nick").disabled=true;$("nick").title="로그인한 계정의 별명입니다";});
SND.play("crossword");sndLabel();wear(SHOP.eq);
FV.init($("cv")).then(function(){myLook();paint();if(Q.has("look")&&!location.hash&&!G)N.account().then(function(){setTimeout(function(){if(!G&&$("look").hidden)lookOpen();},50);});},function(){say("3D 도구를 받지 못했습니다. 인터넷을 확인하고 새로고침해 주세요.");paint();});
if(Q.has("debug")) window.__g3={state:function(){return G;},room:function(){return room;},me:me,cur:function(){return cur;},pick:pick,word:function(k){return CW.word(G.g,k==null?cur.k:k);},view:function(){return {cz:cz,px:px,py:py};},rules:{reduce:reduce,tick:tick,fresh:newRoomState}};
var h0=location.hash.replace("#","");
if(h0.length===5&&!NODB&&window.G3PVLOCK){window.addEventListener("g3pvopen",function(){if(!room)joinRoom(h0,lateJoin);});startWatch();}
else if(h0.length===5&&(!NODB||N.MODE==="bc")) joinRoom(h0,lateJoin); else startWatch();
window.addEventListener("g3deco",function(){try{paint();}catch(e){}});
})();
