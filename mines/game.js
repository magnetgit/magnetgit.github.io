/* 지뢰찾기 대전: 방 규칙(방장 쪽)과 화면 연결. 놀이 규칙은 engine.js, 뒤 들판 3D 는 view.js.
   - 모두가 같은 배분 번호·같은 단계(9×9·16×16·30×16)의 판을 각자 동시에 풉니다. 내 판은 내 기기에서 바로 움직이고, 방장에게는 연 칸 기록을 보냅니다.
   - 방장은 받은 기록을 처음부터 다시 둬 보고(engine.replay) 연 칸·밟은 지뢰·다 맞춤을 정합니다. 그래서 남의 판도 구경할 수 있어요.
   - 방장은 판을 고를 때 생각만으로 끝까지 풀리는 판(추측이 필요 없는 판)을 고릅니다.
   - 지뢰를 밟으면 판은 계속되고 시간에 10초가 더해집니다. 깃발은 내 화면에만 있습니다.
   - 판이 진행 중이어도 자리(8명)가 남았고 1분 넘게 남았으면 중간에 들어와 같은 판을 처음부터 합니다(판 시간은 모두 같이 끝남).
   차례 모드(방식 "turn"): 시작할 때 순서를 무작위로 정하고, 한 판을 돌아가며 한 칸씩 엽니다. 지뢰를 연 사람은 탈락.
   - 차례마다 15초. 시간이 다 되면 아무 닫힌 칸이나 저절로 열림(지뢰일 수도). 자리를 비운 사람은 4초 뒤 저절로.
   - 다 열었는데 2명 이상 살아 있으면 살아남은 사람끼리 새 판으로 이어 감(최대 5판, 그 뒤엔 공동 1등). 중간 참가는 없음(관전만). */
(function(){
"use strict";
var MS=window.MS,N=window.G3NET,Q=N.Q,me=N.cid(),FV=window.FV,SND=window.G3SND;
var BOTN=["봇 초롱","봇 다람","봇 모루","봇 여울","봇 바람","봇 소금","봇 노을"];
var LVN={1:"쉬움",2:"보통",3:"어려움"},LIMS=[5,10,15],LVS=[1,2,3],LVL={1:"초급 9×9",2:"중급 16×16",3:"고급 30×16"},LVS_={1:"초급",2:"중급",3:"고급"};
/* 봇이 한 칸 여는 데 걸리는 대략의 초(수준별). 보통 봇은 중급 판을 2분쯤에 풉니다. 쉬움·보통 봇은 가끔 지뢰를 밟음 */
var BOT_SEC={1:2.4,2:1.5,3:.9},BOT_BOOM={1:.05,2:.02,3:0};
var NODB=Q.has("nodb"),MAXP=8,LATE_CUT=60000,MAXLOG=960,TURN=15000,ABS=4000;
var MDN={race:"같은 판 경쟁",turn:"차례 모드"},TLL={1:"초급 9×9",2:"중급 12×12",3:"고급 16×16"};
var lateWant=false,lateJoin=Q.has("fj"),acct=null,room=null,G=null,watch=null,overFor=null,sheetOpen=false,msgT=0,toastT=0;
var solo={n:+store("mn-bn")||3,lv:+store("mn-lv")||2,lim:+store("mn-lim")||10,sz:+store("mn-sz")||2,md:store("mn-md")==="turn"?"turn":"race"};
if(!(solo.n>=0&&solo.n<=7))solo.n=3;if(!LVN[solo.lv])solo.lv=2;if(LIMS.indexOf(solo.lim)<0)solo.lim=10;if(LVS.indexOf(solo.sz)<0)solo.sz=2;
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
  if(myPi()>=0||G.players.some(function(p){return p.id===me;})){unhold();if(lateWant&&G.phase==="play")setTimeout(function(){toast("같은 판을 처음부터 시작해요","");},300);lateWant=false;return;}
  if(G.phase==="lobby"||!lateWant){unhold();return;}
  if(!holdT) holdT=setTimeout(function(){holdT=0;if(!holdMsg)return;unhold();lateWant=false;
    if(G&&myPi()<0) say(G.phase==="play"?"자리가 다 찼거나 남은 시간이 1분이 안 돼서 관전으로 들어왔어요.":"판이 끝나서 관전으로 들어왔어요.");},6000);
}
function uidOk(u){return typeof u==="string"&&/^[0-9a-f-]{36}$/.test(u)?u:null;}
function mmss(ms){ms=Math.max(0,Math.round(ms/1000));return Math.floor(ms/60)+":"+("0"+ms%60).slice(-2);}
function okLv(l){return LVS.indexOf(l)>=0?l:2;}
function isT(){return !!(G&&G.g&&G.g.md==="turn");}
function lvName(md,l){return md==="turn"?TLL[okLv(l)]:LVL[okLv(l)];}

/* ───── 방장 쪽 규칙 ───── */
var absent={},botS={};
function seatOf(G,id){if(!G||!G.g)return -1;for(var i=0;i<G.g.P.length;i++)if(G.g.P[i].id===id)return i;return -1;}
function newP(p,now){return {id:p.id,name:p.name,bot:p.bot||0,j:now,op:0,bm:0,mv:0,clr:0,ms:0,gave:0,L:""};}
function done(p){return !!(p.clr||p.gave);}
function reduce(G,from,a){var r=reduce0(G,from,a);if(r!==false)G.hn=Date.now();return r;}
function reduce0(G,from,a){
  var host=from===G.host,i,g=G.g,now=Date.now();
  switch(a.t){
    case "hello":
      for(i=0;i<G.players.length;i++) if(G.players[i].id===from){ if(G.phase==="lobby"){G.players[i].name=clean(a.name);G.players[i].u=uidOk(a.u);} return true; }
      if(G.players.length>=MAXP) return false;
      if(G.phase==="play"&&a.late&&g&&g.md!=="turn"&&g.end-now>LATE_CUT&&seatOf(G,from)<0){
        var np={id:from,name:clean(a.name),bot:0,u:uidOk(a.u)};
        G.players.push(np);var q=newP(np,now);q.op=MS.deal(g.seed,g.lv).op;g.P.push(q);g.late=(g.late||0)+1;return true;
      }
      if(G.phase!=="lobby") return false;
      G.players.push({id:from,name:clean(a.name),bot:0,u:uidOk(a.u)}); return true;
    case "leave":
      if(G.phase!=="lobby") return false;
      G.players=G.players.filter(function(p){return p.id!==from;}); return true;
    case "opts":
      if(!host||G.phase!=="lobby") return false;
      if(LIMS.indexOf(a.lim)>=0) G.opts.lim=a.lim;
      if(LVS.indexOf(a.lv)>=0) G.opts.lv=a.lv;
      if(typeof a.pub==="boolean") G.pub=a.pub;
      if(a.md==="race"||a.md==="turn") G.opts.md=a.md;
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
      var lv=okLv(G.opts.lv);
      if(G.opts.md==="turn"){
        if(G.players.length<2) return false;
        var ord=G.players.slice(),rb=new Uint32Array(ord.length);try{crypto.getRandomValues(rb);}catch(e){for(i=0;i<rb.length;i++)rb[i]=Math.floor(Math.random()*4294967296);}
        for(i=ord.length-1;i>0;i--){var j=rb[i]%(i+1),tq=ord[i];ord[i]=ord[j];ord[j]=tq;}
        G.g={md:"turn",seed:a.seed,lv:10+lv,n:ord.length,P:ord.map(function(p){return {id:p.id,name:p.name,bot:p.bot||0,dead:-1};}),L:"",mv:0,cur:0,rd:0,ts:now,dl:now+TURN,nx:now+1500+Math.random()*1500,t0:now,over:0,rk:null};
        G.srv=a.srv?1:0;G.phase="play";absent={};botS={};
        return true;
      }
      var op0=MS.deal(a.seed,lv).op;
      G.g={seed:a.seed,lv:lv,lim:G.opts.lim*60000,t0:now,end:now+G.opts.lim*60000,P:G.players.map(function(p){var q=newP(p,now);q.op=op0;return q;}),over:0,rk:null};
      G.srv=a.srv?1:0;G.phase="play";absent={};botS={};
      G.g.P.forEach(function(p){if(p.bot)p.nx=now+2000+Math.random()*2500;});
      return true;
    case "prog":                                   /* 내 판의 연 칸 기록. 방장이 다시 둬 보고 연 칸·밟은 수를 정함 */
      if(G.phase!=="play"||a.gid!==G.gid) return false;
      i=seatOf(G,from);if(i<0) return false;
      var p=g.P[i];if(done(p)||p.bot) return false;
      if(typeof a.L!=="string"||a.L.length>MAXLOG) return false;
      var s=MS.replay(g.seed,g.lv,a.L);if(!s) return false;
      p.L=a.L;p.op=s.op;p.bm=s.bm;p.mv=Math.max(p.mv,Math.min(9999,a.mv|0));delete absent[from];
      if(MS.clr(s)){var lim=now-p.j+15000;p.clr=1;p.ms=Math.max(3000,Math.min(lim,a.ms|0));}
      else if(a.gave) p.gave=1;
      return true;
    case "pick":                                   /* 차례 모드: 지금 차례인 사람이 칸 하나를 엶 */
      if(G.phase!=="play"||!g||g.md!=="turn"||a.gid!==G.gid||a.k!==g.mv) return false;
      i=seatOf(G,from);if(i<0||i!==g.cur||g.P[i].bot||g.P[i].dead>=0) return false;
      delete absent[from];
      return tmove(G,a.i|0,now);
    case "again":
      if(!host||G.phase!=="over") return false;
      G.phase="lobby"; G.g=null; return true;
  }
  return false;
}
/* 봇: 방장 기기에서 판마다 갈 길(생각으로 푼 차례)을 한 번 만들고, 수준별 빠르기로 따라 엶. 쉬움·보통 봇은 가끔 지뢰를 밟음 */
var plan=null,planFor=null;
function planOf(seed,lv){var k=seed*10+lv;if(planFor!==k){planFor=k;plan=MS.botPlan(seed,lv);}return plan;}
function botState(g,p){
  var k=G.gid+":"+p.id,b=botS[k];
  if(!b||b.L!==p.L){var s=MS.replay(g.seed,g.lv,p.L||"")||MS.deal(g.seed,g.lv);b=botS[k]={s:s,L:p.L||""};}
  return b;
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
  if(G.g&&G.g.md==="turn") return ttick(G,ctx);
  var g=G.g,pl=null;
  for(i=0;i<g.P.length;i++){p=g.P[i];if(!p.bot||done(p)||now<p.nx)continue;
    if(!pl)pl=planOf(g.seed,g.lv);
    var b=botState(g,p),s=b.s,q=-1;
    if(Math.random()<(BOT_BOOM[p.bot]||0)&&s.bm<3){
      /* 밟기: 아직 안 밟은 지뢰 하나 */
      var cand=[];for(var c=0;c<s.mine.length;c++)if(s.mine[c]&&!s.o[c])cand.push(c);
      if(cand.length)q=cand[Math.floor(Math.random()*cand.length)];
    }
    if(q<0){while(p.k==null||p.k<pl.length){p.k=p.k||0;var c2=pl[p.k++];if(!s.o[c2]){q=c2;break;}}}
    if(q>=0){MS.open(s,q);p.L+=MS.enc(q);b.L=p.L;p.op=s.op;p.bm=s.bm;p.mv++;ch=true;}
    if(MS.clr(s)){p.clr=1;p.ms=now-p.j;ch=true;}
    else if(q<0){p.gave=1;ch=true;}
    var sec=BOT_SEC[p.bot]||1.5;p.nx=now+sec*1000*(.55+Math.random()*.9)+(Math.random()<.06?sec*3000:0);
  }
  var waitH=0,hum=0;
  for(i=0;i<g.P.length;i++){p=g.P[i];if(p.bot)continue;hum++;
    var here=ctx.solo||ctx.present[p.id];
    if(here) delete absent[p.id]; else if(!absent[p.id]) absent[p.id]=now;
    if(!done(p)&&(here||now-absent[p.id]<30000)) waitH++;
  }
  if(now>=g.end||(hum&&!waitH)||(!hum&&g.P.every(done))){
    g.over=1;g.stop=Math.min(now,g.end);g.rk=MS.ranks(g.P.map(fin));G.phase="over";ch=true;
  }
  return ch;
}
function fin(p){return {op:p.op,bm:p.bm,clr:p.clr,ms:p.ms};}
/* 차례 모드(방장): 기록을 처음부터 다시 둬 본 결과를 둠(같은 기록이면 다시 안 둠) */
var tc={k:null,st:null};
function tst(G){var g=G.g,k=G.gid+":"+g.L;if(tc.k!==k){tc={k:k,st:MS.tplay(g.seed,g.lv,g.n,g.L)};}return tc.st;}
function tmove(G,c,now){
  var g=G.g,s0=tst(G);if(!s0||s0.over||!(c>=0&&c<s0.s.o.length)||s0.s.o[c]) return false;
  var L=g.L+MS.enc(c),st=MS.tplay(g.seed,g.lv,g.n,L);if(!st) return false;
  g.L=L;tc={k:G.gid+":"+L,st:st};g.mv=st.mv;g.cur=st.cur;g.rd=st.rd;
  for(var i=0;i<g.n;i++)g.P[i].dead=st.dead[i];
  g.ts=now;g.dl=now+TURN;g.nx=now+900+Math.random()*1800;
  if(st.over){g.over=1;g.stop=now;g.rk=MS.tranks(st.dead);G.phase="over";}
  return true;
}
function rndClosed(s){var a=[],b=new Uint32Array(1);for(var i=0;i<s.o.length;i++)if(!s.o[i])a.push(i);if(!a.length)return -1;try{crypto.getRandomValues(b);}catch(e){b[0]=Math.floor(Math.random()*4294967296);}return a[b[0]%a.length];}
function ttick(G,ctx){
  var g=G.g,now=ctx.now,p=g.P[g.cur],c=-1,st=tst(G);if(!st) return false;
  if(p.bot){if(now>=g.nx)c=MS.tbot(st.s,p.bot,Math.random);}
  else{var here=ctx.solo||ctx.present[p.id];if(now>=g.dl||(!here&&now-g.ts>ABS))c=rndClosed(st.s);}
  return c>=0?tmove(G,c,now):false;
}
function newRoomState(){return {v:1,host:me,code:"",pub:true,phase:"lobby",opts:{lim:10,lv:2,md:"race"},players:[{id:me,name:myName(),bot:0,u:acct?acct.uid:null}],g:null,bn:0};}

/* ───── 들어가기·나가기 ───── */
function makeRoom(){
  store("g3-name",myName());
  var late=lateJoin;lateJoin=false;
  return new N.Room({game:"mines",cid:me,name:myName(),late:late,uid:function(){return acct?acct.uid:null;},reduce:reduce,tick:tick,
    onState:function(g){if(G!==g&&g&&g.hn)skew=g.hn-Date.now();G=g;paint();},
    onChat:function(p){window.G3CHAT.onRoomMsg(p);},
    onError:function(m){say(m);leave();}});
}
var skew=0;
function hnow(){return Date.now()+skew;}
function lateOk(){return !!(G&&!G.solo&&G.phase==="play"&&G.g&&G.g.md!=="turn"&&G.players.length<MAXP&&G.g.end-hnow()>LATE_CUT);}
function joinLate(){
  if(!room||!G||myPi()>=0||!lateOk()) return;
  room.o.late=true;lateWant=true;sayHold("중간 참가하는 중… 같은 판을 처음부터 시작해요.");room.sit();
}
function stopWatch(){if(watch){watch.close();watch=null;}}
function locked(){if(window.G3PVLOCK){say("미리보기는 관리자 계정으로 로그인해야 열립니다.");return true;}return false;}
function startSolo(){
  if(locked()) return;
  stopWatch();room=makeRoom();var s=newRoomState();s.pub=false;s.solo=true;s.opts.lim=solo.lim;s.opts.lv=solo.sz;s.opts.md=solo.md;
  if(solo.md==="turn"&&!solo.n){solo.n=1;}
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
  G=null;overFor=null;sheetOpen=false;viewSeat=-1;lateWant=false;unhold();$("modal").hidden=true;
  if(location.hash) history.replaceState(null,"",location.pathname+location.search);
  FV.demo();myTable();
  paint();startWatch();
}
function startWatch(){
  if(NODB||watch) return;
  watch=N.watchRooms("mines",me,function(list){
    var el=$("rooms");
    if(!list.length){el.innerHTML='<p class="dim">지금 열려 있는 방이 없습니다.</p>';return;}
    el.innerHTML=list.slice(0,12).map(function(r){var n=+r.n||0,c=esc(r.code),lbl='<span>'+esc(r.name)+'의 방 · '+(r.md==="turn"?"차례 모드 · "+LVS_[okLv(+r.lv)]:LVS_[okLv(+r.lv)]+' · '+(LIMS.indexOf(+r.lim)>=0?+r.lim:10)+'분')+'</span><span>'+n+'/'+MAXP+' ';
      if(!r.st) return '<div class="rmRow"><button class="btn sm" data-code="'+c+'">'+lbl+'들어가기</span></button><button class="btn sm ghost rmW" data-code="'+c+'" data-w="1">관전</button></div>';
      if(n>=MAXP||!r.lj) return '<button class="btn sm" data-code="'+c+'" data-w="1">'+lbl+'관전</span></button>';
      return '<div class="rmRow"><button class="btn sm" data-code="'+c+'" data-late="1">'+lbl+'중간 참가</span></button><button class="btn sm ghost rmW" data-code="'+c+'" data-w="1">관전</button></div>';}).join("");
  });
}

/* ───── 내 판(내 기기에서 바로 움직임) ───── */
var my=null,viewSeat=-1,flagMode=false;
function runKey(){return "mn-run";}
function myPi(){return seatOf(G,me);}
function ensureMine(){
  var mine=myPi();if(mine<0||!G.g){my=null;return;}
  if(my&&my.gid===G.gid) return;
  var g=G.g,P=g.P[mine],saved=null;
  try{saved=JSON.parse(store(runKey())||"null");}catch(e){}
  var s=null,L="",mv=0,t0=Date.now(),fl=null;
  if(saved&&saved.gid===G.gid&&saved.code===(G.code||"solo")){s=MS.replay(g.seed,g.lv,saved.L);if(s){L=saved.L;mv=saved.mv|0;t0=saved.t0||t0;fl=saved.f||null;}}
  if(!s&&P.L){s=MS.replay(g.seed,g.lv,P.L);if(s){L=P.L;mv=P.mv;t0=Date.now()-(hnow()-P.j);}}
  if(!s){s=MS.deal(g.seed,g.lv);L="";}
  var flags=new Uint8Array(s.w*s.h);if(typeof fl==="string")fl.split(",").forEach(function(x){var i=+x;if(x!==""&&i>=0&&i<flags.length&&!s.o[i])flags[i]=1;});
  my={gid:G.gid,s:s,L:L,mv:mv,t0:t0,flags:flags,clr:P.clr||MS.clr(s),gave:!!P.gave,ms:P.ms||0,sentL:null,sentAt:0,arm:0,lock:0};
  viewSeat=mine;save();
}
function save(){if(!my)return;var f=[];for(var i=0;i<my.flags.length;i++)if(my.flags[i])f.push(i);store(runKey(),JSON.stringify({gid:my.gid,code:G&&G.code||"solo",L:my.L,mv:my.mv,t0:my.t0,f:f.join(",")}));}
function myDone(){return !my||my.clr||my.gave||!G||G.phase!=="play";}
function flagCount(){var n=0;if(my)for(var i=0;i<my.flags.length;i++)if(my.flags[i]&&!my.s.o[i])n++;return n;}
/* 한 칸 누르기: 닫힌 칸이면 열기, 열린 숫자면 둘레 열기(깃발 수가 맞을 때), 깃발 칸은 그대로 */
function press(i){
  if(isT()){tpress(i);return;}
  if(myDone()||viewSeat!==myPi()) return;
  if(Date.now()<my.lock) return;
  var s=my.s;
  if(flagMode&&!s.o[i]){toggleFlag(i);return;}
  var list;
  if(s.o[i]===1){list=MS.chord(s,i,my.flags);if(!list.length){if(s.num[i])nope(i);return;}}
  else if(s.o[i]===2) return;
  else if(my.flags[i]){nope(i);return;}
  else list=[i];
  var boom=0,opened=0;
  for(var k=0;k<list.length;k++){
    if(s.o[list[k]]||MS.clr(s)) continue;
    var r=MS.open(s,list[k]);if(r===null) continue;
    my.L+=MS.enc(list[k]);if(r==="b")boom++;else opened+=r;
  }
  my.mv++;
  if(boom){my.lock=Date.now()+1200;SND.sfx("mnboom");toast("지뢰! +"+(boom*MS.PEN/1000)+"초","bad");}
  else SND.sfx(opened>8?"mnwide":"mnopen");
  if(MS.clr(s)){my.clr=1;my.ms=Date.now()-my.t0;SND.sfx("over");toast("다 찾았어요! "+mmss(MS.tot({ms:my.ms,bm:s.bm})),"good");}
  save();sendProg(true);paintBoard();paintPlay();
}
function toggleFlag(i){
  if(isT()){var t=tview();if(!canTouch()||!t||t.s.o[i]||!tf)return;tf.flags[i]=tf.flags[i]?0:1;SND.sfx(tf.flags[i]?"mnflag":"click");paintCell(i);paintPlay();return;}
  if(myDone()||viewSeat!==myPi()||my.s.o[i]) return;
  my.flags[i]=my.flags[i]?0:1;SND.sfx(my.flags[i]?"mnflag":"click");save();paintCell(i);paintPlay();
}
/* ───── 차례 모드(손님·방장 같은 화면): 모두의 판 하나를 기록으로 다시 둬 보고 그림 ───── */
var tvc={k:null,st:null},tf=null,tlast=null,tpend=-1;
function tview(){if(!isT())return null;var g=G.g,k=G.gid+":"+g.L;if(tvc.k!==k){var st=MS.tplay(g.seed,g.lv,g.n,g.L);if(!st)return tvc.st;tvc={k:k,st:st};}return tvc.st;}
function tsync(){
  var g=G.g,st=tview();if(!st) return;
  if(!tf||tf.gid!==G.gid||tf.rd!==st.rd) tf={gid:G.gid,rd:st.rd,flags:new Uint8Array(st.s.w*st.s.h)};
  var L=tlast;tlast={gid:G.gid,mv:st.mv,rd:st.rd,dead:st.dead.slice(),cur:st.cur};
  if(!L||L.gid!==G.gid) return;
  if(st.mv===L.mv) return;
  tpend=-1;
  var died=[];st.dead.forEach(function(d,i){if(d>=0&&L.dead[i]<0)died.push(i);});
  var mine=myPi();
  if(died.length){SND.sfx("mnboom");toast(died.indexOf(mine)>=0?"지뢰! 탈락했어요":g.P[died[0]].name+" 탈락!","bad");}
  else if(st.rd>L.rd){SND.sfx("good");toast("다 열었어요! "+st.alive+"명이 새 판으로","good");}
  else SND.sfx("mnopen");
  if(st.rd===L.rd&&st.cur===mine&&L.cur!==mine&&G.phase==="play"&&!died.length) setTimeout(function(){if(isT()&&G.phase==="play"&&G.g.cur===myPi())toast("내 차례예요","good");},300);
}
function tpress(i){
  var g=G.g,m=myPi(),t=tview();if(!t||!canTouch()) return;
  if(flagMode&&!t.s.o[i]){toggleFlag(i);return;}
  if(t.s.o[i]||(tf&&tf.flags[i])){nope(i);return;}
  if(g.cur!==m){nope(i);say("아직 내 차례가 아니에요. "+g.P[g.cur].name+"의 차례예요.");return;}
  if(tpend===g.mv||!room) return;
  tpend=g.mv;SND.sfx("click");
  var e=CEL[cellPos(i)];if(e)e.classList.add("pk");
  room.act({t:"pick",gid:G.gid,i:i,k:g.mv});
}
function tpaintPlay(){
  var g=G.g,mine=myPi(),now=hnow(),st=tview();if(!st) return;
  $("hMode").innerHTML='지뢰찾기 · 차례 모드<span class="hmL"> · '+TLL[g.lv-10]+(st.rd?" · "+(st.rd+1)+"판째":"")+"</span>"+(mine<0?' <span class="dim">(구경 중)</span>':"");
  var rk=g.rk||MS.tranks(st.dead);
  $("hChips").innerHTML=g.P.map(function(p,i){
    var dd=st.dead[i]>=0,stt=dd?"💀 탈락":G.phase==="over"?"살아남음":i===g.cur?"▶ 차례":"살아 있음";
    return '<button class="chip'+(i===mine?" me":"")+(i===g.cur&&G.phase==="play"?" view":"")+(dd?" out":"")+'" data-seat="'+i+'" style="--c:'+SEATC[i%8]+'"><span class="n">'+(G.phase==="over"?rk[i]+"등 ":(i+1)+". ")+dnm(p.name,p.id)+'</span><span class="bar"><i style="width:'+(dd?0:100)+'%"></i></span><span class="st">'+stt+'</span></button>';
  }).join("");
  var ft=tfoot(now);var el=$("fTurn");if(el._h!==ft){el._h=ft;el.innerHTML=ft;}
  $("bFlag").hidden=!canTouch();$("bGive").hidden=true;
  $("bFlag").classList.toggle("pri",flagMode);$("bFlag").textContent=flagMode?"🚩 깃발 꽂는 중":"🚩 깃발 모드";
  if(G.phase==="over"&&overFor!==G.gid){overFor=G.gid;setTimeout(function(){if(G&&G.phase==="over")openSheet(true);},1200);SND.sfx("over");srvAfterGame();paintBoard();}
  else if(sheetOpen) openSheet(G.phase==="over");
  srvMine();
  if(wrap&&!wrap.hidden&&shown){var t=Math.round($("hud").getBoundingClientRect().bottom)+4;if(Math.abs(parseFloat(wrap.style.top)-t)>1)paintBoard();}
}
function tfoot(now){
  var g=G.g,st=tview(),m=myPi();if(!st) return "";
  if(G.phase==="over") return "판이 끝났습니다";
  var sec=Math.max(0,Math.ceil((g.dl-now)/1000)),fl=0;if(tf)for(var i=0;i<tf.flags.length;i++)if(tf.flags[i]&&!st.s.o[i])fl++;
  var bm=0;for(i=0;i<st.s.o.length;i++)if(st.s.o[i]===2)bm++;
  var left=" · 남은 지뢰 "+(st.s.m-bm-fl);
  if(m>=0&&st.dead[m]>=0) return "탈락했어요 · 끝까지 구경해요"+left;
  if(m>=0&&g.cur===m) return '<b class="myturn">내 차례예요! 닫힌 칸 하나를 여세요 · '+sec+"초</b>"+left;
  return dnm(g.P[g.cur].name,g.P[g.cur].id)+"의 차례 · "+sec+"초"+left;
}
function nope(i){var e=CEL[cellPos(i)];if(e){e.classList.add("no");setTimeout(function(){e.classList.remove("no");},260);}SND.sfx("mnno");}
function giveUp(){
  if(myDone()) return;
  if(!my.arm||Date.now()-my.arm>3000){my.arm=Date.now();paintPlay();setTimeout(function(){if(my&&my.arm&&Date.now()-my.arm>=3000){my.arm=0;if(G&&G.g&&!$("play").hidden)paintPlay();}},3050);return;}
  my.gave=1;my.arm=0;sendProg(true);paintPlay();paintBoard();toast("여기까지 할게요 · "+pctOf(my.s.op,my.s)+"%","");
}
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
  if(room&&room.isHost()&&!G.solo){var lj=lateOk()?1:0,hp=G.players.filter(function(p){return p.id===G.host;})[0]||G.players[0]||{};room.advertise(G.pub&&G.phase!=="over"?{code:G.code,name:hp.name||"",n:G.players.length,lim:G.opts.lim,lv:G.opts.lv||2,md:G.opts.md==="turn"?"turn":"race",st:G.phase==="lobby"?0:1,lj:lj}:null);}
  if(G.phase==="lobby"){show("room");paintRoom();$("modal").hidden=true;overFor=null;sheetOpen=false;my=null;viewSeat=-1;FV.demo();return;}
  show("play");FV.play();if(isT()){my=null;tsync();}else ensureMine();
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
  var md=G.opts.md==="turn"?"turn":"race";
  Array.prototype.forEach.call($("oMd").children,function(b){b.classList.toggle("on",b.dataset.v===md);});
  Array.prototype.forEach.call($("oLv").children,function(b){b.classList.toggle("on",+b.dataset.v===(G.opts.lv||2));b.textContent=lvName(md,+b.dataset.v);});
  $("oLimW").hidden=md==="turn";
  $("oPubL").hidden=!!G.solo;$("oPub").checked=!!G.pub;
  var d=MS.LV[okLv(G.opts.lv)];
  if(md==="turn"){var dt=MS.LV[10+okLv(G.opts.lv)];$("oDesc").textContent="시작하면 순서를 무작위로 정해요. "+TLL[okLv(G.opts.lv)]+"(지뢰 "+dt.m+"개) 한 판을 모두 함께 쓰며, 차례마다 15초 안에 닫힌 칸 하나를 열어요. 지뢰를 연 사람은 탈락하고, 마지막까지 살아남은 사람이 1등이에요(늦게 탈락할수록 높은 등수). 판을 다 열었는데 둘 이상 살아 있으면 살아남은 사람끼리 새 판으로 이어 가요(5판째까지, 그 뒤엔 공동 1등). 시간이 다 되면 아무 칸이나 저절로 열려요. 2~8명(봇 포함), 판 중간 참가는 없고 구경은 돼요.";}
  else $("oDesc").textContent="모두 같은 "+LVL[okLv(G.opts.lv)]+"(지뢰 "+d.m+"개) 판을 "+G.opts.lim+"분 안에 각자 풀어요. 가운데 칸은 처음부터 열려 있고, 생각만으로 끝까지 풀리는 판이 나와요. 지뢰를 밟으면 판은 계속되지만 시간에 10초가 더해져요. 다 찾은 사람이 먼저(빠른 순), 못 찾았으면 연 칸이 많은 순이에요. 판 중간에도 1분 넘게 남았으면 들어와 같은 판을 처음부터 할 수 있어요(최대 8명).";
  $("rInfo").textContent=host?(n<2?(md==="turn"?"차례 모드는 2명 이상이어야 해요. 봇을 넣거나 친구를 불러 보세요.":"혼자서도 시작할 수 있어요. 봇을 넣거나 친구를 불러 보세요."):""):"방장이 시작하기를 기다리는 중입니다.";
  $("bStart").hidden=!host;$("bStart").disabled=!!starting;
}
var SEATC=["#e8604c","#f0b429","#2fa58e","#6a6fd8","#d46fb0","#4fb3d9","#9bc53d","#c98a4b"];

/* ── 판(HTML 칸) ── 휴대폰 세로에서 가로로 긴 판(30×16)은 돌려서 세로로 보여 줌. 칸이 너무 작아지면 판을 밀어서 봄 */
var board=null,wrap=null,CEL=[],POS=null,geomKey="",rot=false,press0=null;
function cellPos(i){return POS?POS.inv[i]:i;}
function buildBoard(){
  wrap=$("board");board=$("grid");
  board.addEventListener("pointerdown",down);
  board.addEventListener("pointermove",move);
  board.addEventListener("pointerup",up);
  board.addEventListener("pointercancel",function(){cancelPress();});
  board.addEventListener("pointerleave",function(e){if(e.pointerType==="mouse")cancelPress();});
  board.addEventListener("contextmenu",function(e){e.preventDefault();});
}
function layout(s){
  var top=$("hud").getBoundingClientRect().bottom+4,fb=$("foot").getBoundingClientRect().height+4;
  /* 공통 채팅 단추(오른쪽 아래 고정)가 판의 아래 줄 칸을 가리지 않게, 판 아래 끝을 단추 위로 올림 */
  var cb=document.getElementById("g3cBtn"),cr=cb&&cb.getClientRects().length?cb.getBoundingClientRect():null;
  if(cr&&cr.height){var need=innerHeight-cr.top+4;if(need>fb)fb=need;}
  var W=innerWidth-12,H=innerHeight-top-fb;
  rot=s.w>s.h&&innerHeight>innerWidth;
  var cols=rot?s.h:s.w,rows=rot?s.w:s.h;
  /* 판 둘레 여백(#board 6+6, #grid 6+6)과 칸 사이 2px 를 뺀 자리에 맞춤. 18px 까지 줄여 360px 휴대폰에서도 16칸이 옆으로 넘치지 않게 */
  var cs=Math.floor(Math.min((innerWidth-24+2)/cols-2,(H-20)/rows-2,innerWidth>700?38:34));
  cs=Math.max(cs,18);
  var key=s.w+"x"+s.h+":"+(rot?1:0)+":"+cs;
  wrap.style.top=top+"px";wrap.style.bottom=fb+"px";
  if(key===geomKey) return;
  geomKey=key;
  board.style.setProperty("--cs",cs+"px");board.style.gridTemplateColumns="repeat("+cols+",var(--cs))";
  var N=s.w*s.h,map=[],inv=[];
  for(var r=0;r<rows;r++)for(var c=0;c<cols;c++){var x=rot?r:c,y=rot?c:r,i=y*s.w+x;inv[i]=map.length;map.push(i);}
  POS={map:map,inv:inv};
  var h="";for(var k=0;k<N;k++)h+='<div class="c" data-k="'+k+'"></div>';
  board.innerHTML=h;CEL=Array.prototype.slice.call(board.children);
  board._st=null;
}
var viewCache={};
function viewState(){
  if(!G||!G.g) return null;
  if(isT()){var t=tview();return t?t.s:null;}
  var mine=myPi();if(viewSeat===mine&&my) return my.s;
  var p=G.g.P[viewSeat];if(!p) return null;
  var k=G.gid+":"+viewSeat;if(viewCache.k===k&&viewCache.L===p.L) return viewCache.s;
  var s=MS.replay(G.g.seed,G.g.lv,p.L||"")||MS.deal(G.g.seed,G.g.lv);viewCache={k:k,L:p.L,s:s};return s;
}
var shown=null;
function paintBoard(){
  if(!board) buildBoard();
  var s=viewState();if(!s){wrap.hidden=true;return;}wrap.hidden=false;
  layout(s);shown=s;
  var fl=flagsNow(),over=boardOver();
  wrap.classList.toggle("ro",!canTouch()||(isT()&&G.g.cur!==myPi()&&!flagMode));
  wrap.classList.toggle("flagm",!!(flagMode&&canTouch()));
  for(var i=0;i<s.w*s.h;i++)paintCell(i,s,fl,over);
}
function flagsNow(){if(isT())return tf&&tf.gid===G.gid?tf.flags:null;var m=myPi();return viewSeat===m&&my?my.flags:null;}
function boardOver(){if(G.phase==="over")return true;if(isT())return false;var m=myPi();return !!(viewSeat===m&&my&&(my.gave||my.clr));}
function canTouch(){if(!G||!G.g||G.phase!=="play")return false;var m=myPi();if(m<0)return false;if(isT())return G.g.P[m].dead<0;return viewSeat===m&&!myDone();}
function paintCell(i,s,fl,over){
  if(s===undefined){s=shown;fl=flagsNow();over=boardOver();}
  if(!s||!CEL.length) return;
  var isMine=!!fl;
  var e=CEL[cellPos(i)];if(!e) return;
  var o=s.o[i],cls="c",tx="";
  if(o===1){cls+=" op";if(s.num[i]){cls+=" n"+s.num[i];tx=String(s.num[i]);}}
  else if(o===2) cls+=" op mine boom";
  else if(over&&s.mine[i]) cls+=(isMine&&fl[i]?" fl ok":" op mine");
  else if(isMine&&fl[i]) cls+=(over&&!s.mine[i]?" fl wrong":" fl");
  if(i===MS.startCell(s.lv)&&o===1&&!isT()) cls+=" st";
  if(e.className!==cls) e.className=cls;
  if(e.textContent!==tx) e.textContent=tx;
}
/* 누르기: 짧게 톡 = 열기(깃발 모드면 깃발), 길게 꾹 = 깃발. 마우스: 왼쪽 = 열기, 오른쪽 = 깃발, 가운데 = 둘레 열기 */
function cellOf(e){var el=e.target.closest&&e.target.closest(".c");if(!el||!POS)return -1;return POS.map[+el.dataset.k];}
function cancelPress(){if(press0){clearTimeout(press0.t);press0=null;}}
function down(e){
  var i=cellOf(e);if(i<0) return;
  if(!canTouch()){if(!isT()&&!myDone()&&myPi()>=0&&viewSeat!==myPi()){viewSeat=myPi();paintBoard();paintPlay();}return;}
  if(e.pointerType==="mouse"){
    if(e.button===2){toggleFlag(i);return;}
    if(e.button===1){e.preventDefault();if(!isT()&&my.s.o[i]===1)press(i);return;}
    if(e.button!==0) return;
  }
  cancelPress();
  press0={i:i,x:e.clientX,y:e.clientY,id:e.pointerId,long:false,t:e.pointerType==="mouse"?0:setTimeout(function(){
    if(!press0) return;press0.long=true;var vs=viewState();if(vs&&!vs.o[press0.i]){toggleFlag(press0.i);if(navigator.vibrate)try{navigator.vibrate(15);}catch(_){}}
  },380)};
}
function move(e){if(!press0||e.pointerId!==press0.id)return;var dx=e.clientX-press0.x,dy=e.clientY-press0.y;if(dx*dx+dy*dy>100)cancelPress();}
function up(e){
  if(!press0||e.pointerId!==press0.id) return;
  var p=press0;cancelPress();
  if(p.long) return;
  if(cellOf(e)!==p.i) return;
  press(p.i);
}
function pctOf(op,s){return Math.floor(op*100/s.safe);}
function pct(p){var g=G.g,safe=MS.size(g.lv)-MS.LV[g.lv].m;return Math.round(Math.min(1,(p.op||0)/safe)*100);}
function paintPlay(){
  if(isT()){tsync();tpaintPlay();return;}
  var g=G.g,mine=myPi(),now=hnow();
  var left=G.phase==="play"?Math.max(0,g.end-now):0;
  $("hMode").innerHTML='지뢰찾기 · '+LVS_[g.lv]+'<span class="hmL"> · 판 #'+g.seed+' · '+(g.lim/60000)+"분</span>"+(mine<0?' <span class="dim">(구경 중)</span>':"");
  var rk=g.rk||MS.ranks(g.P.map(fin));
  $("hChips").innerHTML=g.P.map(function(p,i){
    var st=p.clr?"✔ "+mmss(MS.tot(p)):p.gave?"멈춤 "+pct(p)+"%":pct(p)+"%";if(p.bm&&!p.clr)st+=" · 💥"+p.bm;
    return '<button class="chip'+(i===mine?" me":"")+(i===viewSeat?" view":"")+(done(p)?" done":"")+'" data-seat="'+i+'" style="--c:'+SEATC[i%8]+'"><span class="n">'+(G.phase==="over"?rk[i]+". ":"")+dnm(p.name,p.id)+'</span><span class="bar"><i style="width:'+pct(p)+'%"></i></span><span class="st">'+st+'</span></button>';
  }).join("");
  var ft="";
  if(G.phase==="over") ft="판이 끝났습니다";
  else if(viewSeat!==mine&&g.P[viewSeat]) ft=dnm(g.P[viewSeat].name,g.P[viewSeat].id)+"의 판을 보는 중"+(mine>=0?' <button class="btn sm" id="bMine">내 판으로</button>':lateOk()?' <button class="btn sm pri" id="bLate">중간 참가</button>':"");
  else if(mine<0) ft=lateOk()?'관전 중 <button class="btn sm pri" id="bLate">중간 참가</button>':"관전 중 · 위쪽 이름을 누르면 그 사람의 판을 봐요";
  else if(my&&my.clr) ft="다 찾았어요! "+mmss(MS.tot({ms:my.ms,bm:my.s.bm}))+" · 다른 사람을 기다리는 중";
  else if(my&&my.gave) ft="여기서 멈췄어요 · "+pctOf(my.s.op,my.s)+"% · 다른 사람을 기다리는 중";
  else ft=footText(left);
  var el=$("fTurn");if(el._h!==ft){el._h=ft;el.innerHTML=ft;}
  var playing=mine>=0&&viewSeat===mine&&!myDone();
  $("bFlag").hidden=$("bGive").hidden=!playing;
  $("bFlag").classList.toggle("pri",flagMode);$("bFlag").textContent=flagMode?"🚩 깃발 꽂는 중":"🚩 깃발 모드";
  $("bGive").textContent=my&&my.arm&&Date.now()-my.arm<3000?"한 번 더 누르면 멈춰요":"그만하기";
  if(G.phase==="over"&&overFor!==G.gid){overFor=G.gid;setTimeout(function(){if(G&&G.phase==="over")openSheet(true);},900);SND.sfx("over");srvAfterGame();paintBoard();}
  else if(sheetOpen) openSheet(G.phase==="over");
  if(G.phase==="play"&&my&&!myDone()&&g.P[mine]&&(g.P[mine].clr||g.P[mine].gave)){my.clr=g.P[mine].clr;my.gave=g.P[mine].gave;}
  lateShown=lateOk()&&mine<0;
  srvMine();
  if(wrap&&!wrap.hidden&&shown){var t=Math.round($("hud").getBoundingClientRect().bottom)+4;if(Math.abs(parseFloat(wrap.style.top)-t)>1)paintBoard();}
}
var lateShown=false;
function footText(left){
  var s=my&&my.s;if(!s) return "남은 시간 "+mmss(left);
  var el=Date.now()-my.t0+s.bm*MS.PEN;
  return "남은 지뢰 "+(s.m-s.bm-flagCount())+" · 내 시간 "+mmss(el)+(s.bm?" (💥"+s.bm+")":"")+" · 남은 시간 "+mmss(left);
}
function toast(t,cls){var el=$("toast");el.textContent=t;el.className="on "+(cls||"");clearTimeout(toastT);toastT=setTimeout(function(){el.className="";},1700);}
function tsheetHTML(){
  var g=G.g,st=tview(),mine=myPi(),rk=g.rk||MS.tranks(st.dead),ord=g.P.map(function(p,i){return i;}).sort(function(a,b){return rk[a]-rk[b]||a-b;});
  return '<div class="sheetwrap mnsheet"><table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>순서</th><th>결과</th><th title="내 차례에 연 안전한 칸">연 칸</th><th>점수</th></tr></thead><tbody>'+ord.map(function(i){
    var p=g.P[i],d=st.dead[i];
    return '<tr'+(i===mine?' class="me"':'')+'><td class="num">'+rk[i]+'</td><td class="nm"><span style="color:'+SEATC[i%8]+'">●</span> '+dnm(p.name,p.id,1)+(p.bot?' <small class="dim">봇</small>':"")+'</td><td class="num">'+(i+1)+'</td><td>'+(d<0?(G.phase==="over"?"살아남음":"살아 있음"):(d+1)+"번째 수에 탈락")+'</td><td class="num">'+(st.oc[i]||0)+'</td><td class="num">'+MS.tpoints(rk[i],g.n,st.oc[i])+'</td></tr>';
  }).join("")+'</tbody></table></div><p class="dim" style="margin-top:6px">마지막까지 살아남은 사람이 1등, 탈락한 사람은 늦게 탈락할수록 높은 등수예요. 점수는 등수 점수에 내가 연 안전한 칸×10을 더해요. '+(st.rd?"판을 "+st.rd+"번 다 열어 "+(st.rd+1)+"판째까지 갔어요.":"")+'</p>';
}
function sheetHTML(){
  if(isT()) return tsheetHTML();
  var g=G.g,mine=myPi(),rk=g.rk||MS.ranks(g.P.map(fin)),ord=g.P.map(function(p,i){return i;}).sort(function(a,b){return rk[a]-rk[b]||a-b;});
  return '<div class="sheetwrap mnsheet"><table class="sheet"><thead><tr><th>등수</th><th>이름</th><th title="연 칸">연 칸</th><th title="밟은 지뢰">밟음</th><th>시간</th><th>점수</th></tr></thead><tbody>'+ord.map(function(i){
    var p=g.P[i];
    return '<tr'+(i===mine?' class="me"':'')+'><td class="num">'+rk[i]+'</td><td class="nm"><span style="color:'+SEATC[i%8]+'">●</span> '+dnm(p.name,p.id,1)+(p.bot?' <small class="dim">봇</small>':"")+'</td><td class="big">'+pct(p)+'%</td><td class="num">'+(p.bm||0)+'</td><td class="num">'+(p.clr?mmss(MS.tot(p)):p.gave?"멈춤":"-")+'</td><td class="num">'+MS.points(fin(p),g.lv,g.lim)+'</td></tr>';
  }).join("")+'</tbody></table></div><p class="dim" style="margin-top:6px">다 찾은 사람이 먼저(걸린 시간 + 밟은 지뢰마다 10초가 짧은 순), 그다음은 연 칸이 많은 순, 같으면 덜 밟은 순이에요. 중간에 들어온 사람의 시간은 들어온 때부터 셉니다.</p>';
}
function openSheet(final){
  sheetOpen=true;
  var g=G.g,rk=g.rk||(isT()?MS.tranks(tview().dead):MS.ranks(g.P.map(fin))),w=g.P.filter(function(p,i){return rk[i]===1;}).map(function(p){return p.name;});
  $("mTitle").textContent=final?"결과 · 1등 "+w.join(", "):"지금 순위";
  $("mBody").innerHTML=sheetHTML();
  var b="";
  if(final){
    b+=G.host===me?'<button class="btn pri" id="mAgain">한 판 더</button>':'<p class="dim" style="flex:1 1 100%">방장이 다시 시작하기를 기다리는 중입니다.</p>';
    b+='<button class="btn ghost" id="mLeave">나가기</button><button class="btn ghost" id="mClose">판 보기</button>';
  }else b='<button class="btn" id="mClose">닫기</button>';
  $("mBtns").innerHTML=b;$("modal").hidden=false;
}

/* ───── 방장: 시작 ───── 생각만으로 끝까지 풀리는 판을 고릅니다(고급은 서른 판에 한 판쯤이라 조금씩 나눠 찾음) */
var starting=null;
function hostStart(){
  var rm=room;if(!rm||!G||starting) return;
  var lv=okLv(G.opts.lv),seed=MS.pickSeed(),tries=0;
  if(G.opts.md==="turn"){if(G.players.length<2){say("차례 모드는 2명 이상이어야 해요. 봇을 넣어 주세요.");return;}starting=null;rm.act({t:"start",seed:seed,srv:SRV&&!G.solo&&users()>=2?1:0});return;}
  starting={};if($("bStart"))$("bStart").disabled=true;
  function go(){starting=null;unhold();if(room!==rm)return;rm.act({t:"start",seed:seed,srv:SRV&&!G.solo&&users()>=2?1:0});}
  if(lv===3)sayHold("판을 고르는 중…");
  (function step(){
    if(room!==rm){starting=null;unhold();return;}
    var t=Date.now();
    while(Date.now()-t<40){if(MS.noGuess(seed,lv)||++tries>=4000){go();return;}seed=seed%32000+1;}
    setTimeout(step,0);
  })();
}

/* ───── 서버 기록 ─────
   로그인한 사람이 둘 이상인 방: 사람마다 자기 연 칸 기록을 서버에 보내고, 서버가 같은 판으로 다시 둬 본 결과로 순위를 남깁니다.
   봇하고만 한 판: 로그인한 사람은 결과를 올립니다(적은 포인트, 하루 상한). */
var SRV=!NODB&&(((N.NS==="live"||(N.PV&&N.NS==="pv"))&&!/^zz/i.test(me))||Q.has("srv")),sv=null,pracFor=null;
function rpc(n,a){return N.sb().then(function(c){return c.rpc(n,a);}).then(function(r){if(r.error)throw r.error;return r.data;});}
function scid(){return String(me).toLowerCase().replace(/[^a-z0-9]/g,"").slice(0,40);}
function users(){var n=0;G.players.forEach(function(p){if(!p.bot&&p.u)n++;});return n;}
function humans(g){var n=0;for(var i=0;i<g.P.length;i++)if(!g.P[i].bot)n++;return n;}
function srvMine(){
  var T_=isT();
  if(!G.srv||!G.g||myPi()<0||(!my&&!T_)) return;
  var gid=G.gid,g=G.g;
  if(!sv||sv.gid!==gid){
    var s=sv={gid:gid,key:G.code+":"+gid,secret:null,rep:false,closing:false};
    s.p=(scid().length<8?Promise.reject():rpc("g3m_open",{p_key:s.key,p_cid:scid(),p_seed:g.seed,p_lv:g.lv,p_lim:T_?0:g.lim/60000,p_n:T_?g.n:0})).then(function(d){if(!d||!d.secret)throw new Error("open");s.secret=d.secret;});
    s.p.then(null,function(){s.bad=true;});
  }
  var s2=sv;if(s2.bad||s2.rep||!(T_?G.phase==="over":(my.clr||my.gave||G.phase==="over"))) return;
  s2.rep=true;
  s2.p.then(function(){return rpc("g3m_report",T_?{p_key:s2.key,p_cid:scid(),p_secret:s2.secret,p_log:g.L,p_ms:0,p_gave:false,p_seat:myPi()}:{p_key:s2.key,p_cid:scid(),p_secret:s2.secret,p_log:my.L,p_ms:my.clr?my.ms:0,p_gave:!my.clr,p_seat:-1});})
    .then(function(){s2.ok=true;if(G&&G.phase==="over")srvClose(s2,0);},function(){});
}
function srvClose(s,n){
  if(s.closing&&n===0) return;s.closing=true;
  rpc("g3m_close",{p_key:s.key,p_cid:scid(),p_secret:s.secret}).then(function(r){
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
  var lv=3,p=g.P[mine];
  g.P.forEach(function(q){if(q.bot)lv=Math.min(lv,q.bot);});
  if(g.md==="turn"){
    var st=tview(),trk=g.rk||MS.tranks(st.dead);
    rpc("g3_practice_add",{p_game:"mines",p_mode:"t"+(g.lv-10),p_key:"solo-"+G.gid,p_level:lv===1?"easy":lv===3?"hard":"normal",
      p_bots:g.P.length-1,p_rank:trk[mine],p_score:MS.tpoints(trk[mine],g.n,st.oc[mine]),p_stat:{md:"t",lv:g.lv-10,n:g.n,alive:st.dead[mine]<0?1:0,rd:st.rd,mv:st.mv,oc:st.oc[mine]}}).then(function(){srvAfter(true);},function(){});
    return;
  }
  var rk=g.rk||MS.ranks(g.P.map(fin));
  rpc("g3_practice_add",{p_game:"mines",p_mode:g.lv+"-"+(g.lim/60000),p_key:"solo-"+G.gid,p_level:lv===1?"easy":lv===3?"hard":"normal",
    p_bots:g.P.length-1,p_rank:rk[mine],p_score:MS.points(fin(p),g.lv,g.lim),p_stat:{lv:g.lv,op:p.op,bm:p.bm,clr:p.clr?1:0,ms:p.clr?p.ms:0,mv:Math.min(p.mv,9999)}}).then(function(){srvAfter(true);},function(){});
}
function srvAfter(saved){
  if(!acct||!saved) return;
  rpc("g3m_claim",{}).then(function(a){
    if(a&&a.length) say("업적 달성: "+a.map(function(x){return x.name+" (+"+x.points+"P)";}).join(", "));
    return rpc("claim_level_rewards",{});
  }).then(function(l){if(l&&l.length) setTimeout(function(){say("레벨 보상: "+l.map(function(x){return x.name;}).join(", "));},2800);},function(){});
}

/* ───── 순위 · 전적 · 업적 화면 ───── */
var recTab="rank",recPer="week",recLv=2;
var PERN={day:"오늘",week:"이번 주",month:"이번 달",all:"전체"};
function recOpen(){
  sheetOpen=false;$("mTitle").textContent="지뢰찾기 대전 기록";
  $("mBody").innerHTML='<div class="seg" id="recTabs">'+[["rank","순위"],["best","빠른 기록"],["hist","내 전적"],["ach","업적"]].map(function(t){return '<button data-tab="'+t[0]+'"'+(recTab===t[0]?' class="on"':'')+'>'+t[1]+'</button>';}).join("")+'</div>'+
    '<div class="seg" id="recPer" style="margin-top:6px"'+(recTab==="rank"||recTab==="best"?"":" hidden")+'>'+Object.keys(PERN).map(function(k){return '<button data-per="'+k+'"'+(recPer===k?' class="on"':'')+'>'+PERN[k]+'</button>';}).join("")+'</div>'+
    '<div class="seg" id="recLv" style="margin-top:6px"'+(recTab==="best"?"":" hidden")+'>'+LVS.map(function(n){return '<button data-lvb="'+n+'"'+(recLv===n?' class="on"':'')+'>'+LVS_[n]+'</button>';}).join("")+'</div><div id="recBox" class="sheetwrap" style="margin-top:8px;min-height:120px"><p class="dim">불러오는 중…</p></div>';
  $("mBtns").innerHTML='<button class="btn" id="mClose">닫기</button>';$("modal").hidden=false;
  var tab=recTab,per=recPer,lv=recLv,box=$("recBox");
  function put(h){if(recTab===tab&&recPer===per&&recLv===lv&&$("recBox")===box)box.innerHTML=h;}
  function none(t){put('<p class="dim">'+t+'</p>');}
  function fail(){none("기록을 불러오지 못했습니다. (서버 준비 중이거나 인터넷 문제)");}
  if(NODB){none("서버를 쓰지 않는 시험 주소입니다.");return;}
  if(tab==="hist"&&!acct){none("로그인하면 내 전적이 남습니다.");return;}
  if(tab==="rank") rpc("g3_rank_board",{p_game:"mines",p_period:per,p_friends:false}).then(dprep).then(function(a){
    if(!a||!a.length) return none("아직 기록이 없습니다. 사람끼리 한 판(로그인한 사람 2명 이상)이 순위에 들어갑니다.");
    put('<table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>1등</th><th>판 수</th><th>평균 등수</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm">'+rkn(r)+'</td><td class="big">'+r.wins+'</td><td class="num">'+r.games+'</td><td class="num">'+r.avg_rank+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else if(tab==="best") rpc("g3m_best_board",{p_period:per,p_lv:lv}).then(dprep).then(function(a){
    if(!a||!a.length) return none("아직 다 찾은 기록이 없습니다. 사람끼리 한 판에서 다 찾으면 들어갑니다.");
    put('<table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>가장 빠른 시간</th><th>밟음</th><th>다 찾은 판</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm">'+rkn(r)+'</td><td class="big">'+mmss(r.best_ms)+'</td><td class="num">'+r.booms+'</td><td class="num">'+r.clears+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else if(tab==="hist") rpc("g3_my_history",{p_game:"mines",p_limit:30}).then(function(a){
    if(!a||!a.length) return none("아직 전적이 없습니다.");
    var BL={"bot:easy":"봇전 쉬움","bot:normal":"봇전 보통","bot:hard":"봇전 어려움",match:"대전"};
    put('<table class="sheet"><thead><tr><th>날짜</th><th>종류</th><th>판</th><th>등수</th><th>밟음</th><th>시간·결과</th></tr></thead><tbody>'+a.map(function(r){
      var d=new Date(r.at),st=r.stat||{},tm=st.md==="t";
      return '<tr><td class="num">'+(d.getMonth()+1)+"/"+d.getDate()+'</td><td>'+(BL[r.kind]||"")+'</td><td>'+(tm?"차례 ":"")+LVS_[okLv(+st.lv)]+'</td><td class="num">'+(+r.rank)+"/"+(+r.players)+'</td><td class="num">'+(tm?"-":(+st.bm||0))+'</td><td class="num">'+(tm?(+st.alive?"생존":"탈락"):(+st.clr?mmss((+st.ms||0)+(+st.bm||0)*MS.PEN):"-"))+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else N.sb().then(function(c){
    return Promise.all([c.from("achievements").select("id,name,descr,hidden,points,sort").eq("game","mines").order("sort"),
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

/* ───── 상점(들판·칸 덮개·깃발, 내 화면에만) ───── */
var CAT={table:{kind:"mntable",list:[["classic","풀밭"],["sand","모래 언덕"],["snow","눈밭"],["sea","바닷가"],["autumn","가을 숲"],["night","별밤"],["gold","금빛 들판"]]},
  cover:{kind:"mncover",list:[["classic","기본 칸"],["mint","박하"],["brick","벽돌"],["wood","나무"],["candy","사탕"],["stone","돌판"],["jewel","보석"]]},
  flag:{kind:"mnflag",list:[["classic","빨간 깃발"],["blue","파란 깃발"],["star","별"],["leaf","나뭇잎"],["heart","하트"],["crown","왕관"],["gold","금 깃발"]]}};
var ACHN={mn_wins_10:"업적 ‘지뢰밭의 주인’",mn_clear_50:"업적 ‘쉰 판 정리’",mn_clr3:"업적 ‘고급 정복’",mn_noboom:"업적 ‘깨끗한 발걸음’"};
var SLOT={mntable:"table",mncover:"cover",mnflag:"flag"},BASEL={table:"classic",cover:"classic",flag:"classic"};
function known(tab,k){return CAT[tab].list.some(function(x){return x[0]===k;});}
var SHOP={tab:"table",sel:{},by:{},owned:{},eq:Object.assign({},BASEL),bal:null,busy:false,arm:null};
function rowsToLook(rows){var o={};(rows||[]).forEach(function(r){var t=SLOT[r.slot],k=r.data&&r.data.k;if(t&&known(t,k))o[t]=k;});return o;}
function myLookLoad(){
  if(NODB||!acct) return Promise.resolve();
  return rpc("g3_looks",{ids:[acct.uid]}).then(function(rows){SHOP.eq=Object.assign({},BASEL,rowsToLook(rows));},function(){});
}
function shopLoad(){
  if(NODB) return Promise.resolve();
  return N.sb().then(function(c){
    var jobs=[c.from("items").select("id,kind,name,price,data").in("kind",["mntable","mncover","mnflag"])];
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
function setCover(k){document.body.dataset.cover=known("cover",k)?k:"classic";}
function setFlag(k){document.body.dataset.flag=known("flag",k)?k:"classic";}
function setTbl(k){k=known("table",k)?k:"classic";FV.setTable(k);document.body.dataset.tbl=k;}
function myTable(){setTbl(SHOP.eq.table);setCover(SHOP.eq.cover);setFlag(SHOP.eq.flag);}
function lookNow(){setTbl(SHOP.sel.table);setCover(SHOP.sel.cover);setFlag(SHOP.sel.flag);}
function swatch(k){var d=FV.TABLES[k];return "radial-gradient(circle,"+d.ground+" 40%,"+d.deep+" 72%,"+d.rim+" 74%)";}
function lookPaint(){
  Array.prototype.forEach.call($("lkTabs").children,function(b){b.classList.toggle("on",b.dataset.t===SHOP.tab);});
  var t=SHOP.tab,sel_=SHOP.sel[t],b=$("lkAct"),s=shopState(t,sel_);
  $("lkList").innerHTML=CAT[t].list.map(function(it){
    var q=shopState(t,it[0]),ic=t==="table"?'<i style="background:'+swatch(it[0])+'"></i>':t==="cover"?'<i class="cvmini" data-cover="'+it[0]+'"></i>':'<i class="flmini" data-flag="'+it[0]+'"></i>';
    return '<button data-k="'+it[0]+'" class="'+(sel_===it[0]?"on ":"")+"s-"+q.st+'">'+ic+'<span>'+it[1]+'</span><small>'+(q.st==="eq"?"장착 중":q.txt)+'</small></button>';
  }).join("");
  $("lkBal").textContent=NODB?"시험 주소 · 입혀 보기만":!acct?"로그인하면 사고 장착할 수 있어요":SHOP.bal==null?"":"내 포인트 "+SHOP.bal.toLocaleString()+"P";
  b.hidden=false;var can=acct&&!NODB&&!SHOP.busy;
  if(s.st==="eq"){b.textContent="장착 중";b.disabled=true;}
  else if(s.st==="own"){b.textContent="장착";b.disabled=!can;}
  else if(s.st==="buy"){var short=SHOP.bal!=null&&SHOP.bal<s.it.price;b.textContent=short?"포인트 부족 ("+s.it.price+"P)":SHOP.arm===s.it.id?"한 번 더 누르면 삽니다":"사기 "+s.it.price+"P";b.disabled=!can||short;}
  else{b.textContent=s.st==="rew"?s.txt:"준비 중";b.disabled=true;}
  lookDemo();
}
/* 상점 견본: 작은 판 한 조각(닫힌 칸·숫자·깃발·지뢰) */
function lookDemo(){
  var d=$("lkDemo");if(!d) return;
  var cells=["","fl","op n1","op n2","","op","op n1","op mine","","op n3","fl","op"],tx={"op n1":"1","op n2":"2","op n3":"3"};
  d.innerHTML='<div class="mngrid">'+cells.map(function(c){return '<div class="c '+c+'">'+(tx[c]||"")+'</div>';}).join("")+'</div>';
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
    rpc("g3_equip_set",{p_slot:CAT[t].kind,p_item:s.def?null:s.it.id}).then(function(){SHOP.eq[t]=k;SND.sfx("click");},function(e){say("장착하지 못했습니다. "+(e&&e.message||""));})
      .then(function(){SHOP.busy=false;lookPaint();});
  }
}
function lookOpen(){
  if(locked()||!FV.ready())return;
  SHOP.sel=Object.assign({},SHOP.eq);SHOP.arm=null;
  show("look");FV.play();lookNow();lookPaint();
  shopLoad().then(function(){if(!$("look").hidden)lookPaint();});
}
function lookClose(){FV.demo();myTable();show("home");}

/* ───── 소리 ───── */
function sndLabel(){var t=SND.label();$("bSnd").textContent=t;$("bSnd0").textContent=t;}
/* ───── 버튼 ───── */
function on(id,ev,f){$(id).addEventListener(ev,f);}
function paintSolo(){
  if(solo.md==="turn"&&!solo.n)solo.n=1;
  [["sN","n"],["sLv","lv"],["sLim","lim"],["sSz","sz"]].forEach(function(a){var s=$(a[0]);if(s)Array.prototype.forEach.call(s.children,function(b){b.classList.toggle("on",+b.dataset.v===solo[a[1]]);});});
  var m=$("sMd");if(!m) return;
  Array.prototype.forEach.call(m.children,function(b){b.classList.toggle("on",b.dataset.v===solo.md);});
  Array.prototype.forEach.call($("sSz").children,function(b){b.textContent=lvName(solo.md,+b.dataset.v);});
  Array.prototype.forEach.call($("sN").children,function(b){b.disabled=solo.md==="turn"&&+b.dataset.v===0;});
  $("sLimW").hidden=solo.md==="turn";
  $("sMdD").textContent=solo.md==="turn"?"순서를 정해 한 판을 봇과 돌아가며 한 칸씩 열어요. 지뢰를 연 사람은 탈락, 마지막까지 살아남으면 1등이에요.":"같은 판을 봇과 동시에 풀어 누가 먼저 다 찾나 겨뤄요.";
}
on("bSolo","click",function(){
  if(locked()) return;
  sheetOpen=false;$("mTitle").textContent="혼자 하기";
  $("mBody").innerHTML='<p class="dim">봇과 겨뤄요. 같은 판 경쟁은 봇 없이 혼자 연습도 돼요(봇이 없으면 기록은 안 남아요).</p>'+
    '<h2>방식</h2><div class="seg" id="sMd"><button data-v="race">같은 판 경쟁</button><button data-v="turn">차례 모드</button></div><p class="dim" id="sMdD"></p>'+
    '<h2>판 크기</h2><div class="seg" id="sSz">'+LVS.map(function(n){return '<button data-v="'+n+'">'+LVL[n]+'</button>';}).join("")+'</div>'+
    '<h2>봇 수</h2><div class="seg" id="sN">'+[0,1,3,5,7].map(function(n){return '<button data-v="'+n+'">'+(n?n+"명":"혼자")+'</button>';}).join("")+'</div>'+
    '<h2>봇 수준</h2><div class="seg" id="sLv">'+[1,2,3].map(function(l){return '<button data-v="'+l+'">'+LVN[l]+'</button>';}).join("")+'</div>'+
    '<div id="sLimW"><h2>판 시간</h2><div class="seg" id="sLim">'+LIMS.map(function(l){return '<button data-v="'+l+'">'+l+'분</button>';}).join("")+'</div></div>';
  paintSolo();
  $("mBtns").innerHTML='<button class="btn pri" id="mSolo">시작</button><button class="btn ghost" id="mClose">닫기</button>';$("modal").hidden=false;
});
on("bMake","click",startRoom);
on("bJoin","click",function(){joinRoom($("code").value);});
on("rooms","click",function(e){var b=e.target.closest("[data-code]");if(b){if(b.dataset.w==="1")N.wantWatch=1;joinRoom(b.dataset.code,b.dataset.late==="1");}});
on("bLeave","click",leave);
on("bQuit","click",function(){if(G&&G.phase==="play"&&myPi()>=0&&!myDone()&&!confirm("판에서 나갈까요? 지금까지 연 칸으로 순위가 정해져요."))return;leave();});
on("bStart","click",hostStart);
on("bGive","click",giveUp);
on("bFlag","click",function(){flagMode=!flagMode;SND.sfx("click");paintPlay();paintBoard();});
window.addEventListener("keydown",function(e){if($("play").hidden||e.target.closest&&e.target.closest("input,textarea"))return;if(e.key==="f"||e.key==="F"){flagMode=!flagMode;paintPlay();paintBoard();}});
on("bBot","click",function(){room.act({t:"bot+"});});
on("rPlayers","click",function(e){var b=e.target.closest("[data-del]");if(b)room.act({t:"bot-",id:b.dataset.del});});
on("rPlayers","change",function(e){var s=e.target.closest("[data-bot]");if(s)room.act({t:"botlv",id:s.dataset.bot,lv:+s.value});});
on("oLim","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",lim:+b.dataset.v});});
on("oLv","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",lv:+b.dataset.v});});
on("oMd","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",md:b.dataset.v});});
on("oPub","change",function(e){room.act({t:"opts",pub:e.target.checked});});
on("bCopy","click",function(){
  var u=location.origin+location.pathname+location.search+"#"+G.code;
  if(navigator.clipboard) navigator.clipboard.writeText(u).then(function(){say("초대 링크를 복사했습니다.");},function(){say(u);}); else say(u);
});
on("bRec","click",recOpen);
on("hChips","click",function(e){var b=e.target.closest("[data-seat]");if(!b||!G||!G.g||isT())return;viewSeat=+b.dataset.seat;paintBoard();paintPlay();});
on("fTurn","click",function(e){if(e.target.id==="bMine"){viewSeat=myPi();paintBoard();paintPlay();}else if(e.target.id==="bLate")joinLate();});
on("bLook","click",lookOpen);
on("lkBack","click",lookClose);
on("lkAct","click",lookAct);
$("lkTabs").addEventListener("click",function(e){var b=e.target.closest("button");if(b){SHOP.tab=b.dataset.t;SHOP.arm=null;lookPaint();}});
$("lkList").addEventListener("click",function(e){var b=e.target.closest("button");if(b)lookPick(b.dataset.k);});
on("mBody","click",function(e){
  var b=e.target.closest("[data-tab],[data-per],[data-lvb]");
  if(b){if(b.dataset.tab)recTab=b.dataset.tab;else if(b.dataset.lvb)recLv=+b.dataset.lvb;else recPer=b.dataset.per;recOpen();return;}
  var md=e.target.closest("#sMd [data-v]");
  if(md){solo.md=md.dataset.v==="turn"?"turn":"race";store("mn-md",solo.md);paintSolo();return;}
  var s=e.target.closest("#sN [data-v],#sLv [data-v],#sLim [data-v],#sSz [data-v]");
  if(s){var k=s.parentNode.id==="sN"?"n":s.parentNode.id==="sLv"?"lv":s.parentNode.id==="sSz"?"sz":"lim";solo[k]=+s.dataset.v;store("mn-"+(k==="n"?"bn":k),String(solo[k]));paintSolo();}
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
  var g=G.g,el=$("fTimer");
  if(isT()){var tl=G.phase==="play"?Math.max(0,g.dl-hnow()):0;el.firstChild.style.transform="scaleX("+(tl/TURN)+")";el.classList.toggle("low",tl<5000);
    var ft2=$("fTurn"),t2=tfoot(hnow());if(ft2._h!==t2){ft2._h=t2;ft2.innerHTML=t2;}return;}
  var left=G.phase==="play"?Math.max(0,g.end-hnow()):0,f=left/g.lim;
  el.firstChild.style.transform="scaleX("+f+")";el.classList.toggle("low",left<60000);
  if(G.phase==="play"){var mine=myPi();if(mine>=0&&viewSeat===mine&&my&&!myDone()){var ft=$("fTurn"),t=footText(left);if(ft._h!==t){ft._h=t;ft.textContent=t;}}
    if(my&&mine>=0&&g.P[mine]&&g.P[mine].L!==my.L&&Date.now()-my.sentAt>4000){my.sentL=null;sendProg(true);}
    if(mine<0&&lateShown!==lateOk())paintPlay();}
},250);

/* ───── 시작 ───── */
$("nick").value=clean(Q.get("name")||store("g3-name")||("손님"+Math.floor(100+Math.random()*900)));
window.G3CHAT.init({cid:me,name:myName,say:say});
N.account().then(function(a){if(!a)return;acct=a;if(room&&G&&G.phase==="lobby")room.act({t:"hello",name:clean(a.name),u:a.uid});myLookLoad().then(function(){if($("look").hidden)myTable();});$("nick").value=clean(a.name);$("nick").disabled=true;$("nick").title="로그인한 계정의 별명입니다";});
SND.play("mines");sndLabel();
FV.init($("cv")).then(function(){myTable();paint();if(Q.has("look")&&!location.hash&&!G)N.account().then(function(){setTimeout(function(){if(!G&&$("look").hidden)lookOpen();},50);});},function(){say("3D 도구를 받지 못했습니다. 인터넷을 확인하고 새로고침해 주세요.");paint();});
window.addEventListener("resize",function(){setTimeout(function(){if(G&&G.g&&!$("play").hidden){geomKey="";paintBoard();}},50);});
if(Q.has("debug")) window.__g3={state:function(){return G;},room:function(){return room;},my:function(){return my;},me:me,press:press,flag:toggleFlag,give:giveUp,plan:function(){return my&&G?MS.botPlan(G.g.seed,G.g.lv):null;}};
var h0=location.hash.replace("#","");
if(h0.length===5&&!NODB&&window.G3PVLOCK){window.addEventListener("g3pvopen",function(){if(!room)joinRoom(h0,lateJoin);});startWatch();}
else if(h0.length===5&&(!NODB||N.MODE==="bc")) joinRoom(h0,lateJoin); else startWatch();
window.addEventListener("g3deco",function(){try{paint();}catch(e){}});
})();
