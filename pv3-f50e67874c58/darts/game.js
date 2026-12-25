/* 다트: 방 규칙(방장 쪽)과 화면 연결. 점수 규칙은 engine.js, 3D 는 view.js */
(function(){
"use strict";
var D=window.DARTS,N=window.G3NET,Q=N.Q,me=N.cid();
var COLORS=["#ff5d5d","#4da3ff","#ffd24d","#5fd38a","#c58bff","#ff9b4d","#4fd6d6","#ff7fc0"];
var BOTN=["봇 초롱","봇 다람","봇 모루","봇 여울","봇 바람","봇 솔","봇 누리","봇 가람"];
var LVN={1:"쉬움",2:"보통",3:"어려움"}, MODEN={cu:"카운트업","301":"301","501":"501",cr:"크리켓",pz:"도전"};
var TURN_MS=30000, NODB=Q.has("nodb");
var acct=null,room=null,G=null,padFor=null,viewPi=-1,watch=null,ack=null,lastN=0,overFor=null,sheetOpen=false,msgT=0,toastT=0;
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
var aimTk="";
var botAt={},absent={},lastSkip={};
function stamp(G,now){
  var g=G.g; G.dl=G.dl||{}; G.tk=G.tk||{};
  for(var pi=0;pi<g.P.length;pi++){var t=D.turnOf(g,pi);if(G.tk[pi]!==t){G.tk[pi]=t;G.dl[pi]=now+TURN_MS;}}
  if(g.over) G.phase="over";
}
function reduce(G,from,a){
  var host=from===G.host,i;
  switch(a.t){
    case "hello":
      for(i=0;i<G.players.length;i++) if(G.players[i].id===from){ if(G.phase==="lobby"){G.players[i].name=clean(a.name);G.players[i].u=uidOk(a.u);} return true; }
      if(G.phase!=="lobby"||G.players.length>=8) return false;
      G.players.push({id:from,name:clean(a.name),bot:0,u:uidOk(a.u)}); return true;
    case "leave":
      if(G.phase!=="lobby") return false;
      G.players=G.players.filter(function(p){return p.id!==from;}); return true;
    case "opts":
      if(!host||G.phase!=="lobby") return false;
      if(D.MODES[a.mode]) G.opts.mode=a.mode;
      if(typeof a.dout==="boolean") G.opts.dout=a.dout;
      if(typeof a.pub==="boolean") G.pub=a.pub;
      return true;
    case "bot+":
      if(!host||G.phase!=="lobby"||G.players.length>=8) return false;
      G.bn=(G.bn||0)+1; G.players.push({id:"bot"+G.bn,name:BOTN[(G.bn-1)%BOTN.length],bot:2}); return true;
    case "bot-":
      if(!host||G.phase!=="lobby") return false;
      G.players=G.players.filter(function(p){return !(p.bot&&p.id===a.id);}); return true;
    case "botlv":
      if(!host||G.phase!=="lobby") return false;
      for(i=0;i<G.players.length;i++) if(G.players[i].bot&&G.players[i].id===a.id) G.players[i].bot=a.lv===1?1:a.lv===3?3:2;
      return true;
    case "start":
      if(!host||G.phase!=="lobby"||!G.players.length) return false;
      var pz=a.pz&&G.solo?pzOf(a.pz.k,a.pz.i):null;
      G.pz=pz?{k:a.pz.k,i:a.pz.i,l:pz.l,d:pz.d}:null;
      G.g=pz?D.newGame([G.players[0]],{pz:pz}):D.newGame(G.players,G.opts); G.gid=String(Math.floor(Date.now()/100));   /* 숫자만: 서버 판 이름(방 코드:판 번호)에 씁니다 */
      G.phase="play"; G.dl={}; G.tk={}; botAt={}; stamp(G,Date.now()); return true;
    case "throw":
      if(G.phase!=="play") return false;
      for(i=0;i<G.g.P.length;i++) if(G.g.P[i].id===from) break;
      if(i>=G.g.P.length||typeof a.x!=="number"||typeof a.y!=="number"||!isFinite(a.x)||!isFinite(a.y)) return false;
      if(!D.throwDart(G.g,i,a.x,a.y)) return false;
      stamp(G,Date.now()); return true;
    case "again":
      if(!host||G.phase!=="over") return false;
      G.phase="lobby"; G.g=null; G.pz=null; return true;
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
  for(var pi=0;pi<g.P.length;pi++){
    var t=D.turnOf(g,pi); if(t<0) continue; p=g.P[pi];
    var rd=g.sc[pi].rounds[t], n=rd?rd.d.length:0, key=t+":"+n;
    if(p.bot){
      var b=botAt[pi];
      if(!b||b.key!==key){botAt[pi]={key:key,at:now+(n?850+Math.random()*450:1500+Math.random()*900)};continue;}
      if(now>=b.at){var th=D.botThrow(g,pi,Math.random);D.throwDart(g,pi,th.x,th.y);ch=true;}
    }else{
      var here=ctx.solo||ctx.present[p.id];
      if(here) delete absent[p.id]; else if(!absent[p.id]) absent[p.id]=now;
      if(!here&&now-absent[p.id]>6000&&now-(lastSkip[pi]||0)>3000){lastSkip[pi]=now;D.skipTurn(g,pi);ch=true;}
      else if(!G.pz&&now>G.dl[pi]){D.skipTurn(g,pi);ch=true;}
    }
  }
  if(ch) stamp(G,now);
  return ch;
}
function uidOk(u){return typeof u==="string"&&/^[0-9a-f-]{36}$/.test(u)?u:null;}
function newRoomState(){return {v:1,host:me,code:"",pub:true,phase:"lobby",opts:{mode:"cu",dout:false},players:[{id:me,name:myName(),bot:0,u:acct?acct.uid:null}],g:null,bn:0};}

/* ───── 들어가기·나가기 ───── */
function makeRoom(){
  store("g3-name",myName());
  return new N.Room({game:"darts",cid:me,name:myName(),uid:function(){return acct?acct.uid:null;},reduce:reduce,tick:tick,
    onState:function(g){G=g;paint();},
    onChat:function(p){window.G3CHAT.onRoomMsg(p);},
    onError:function(m){say(m);leave();}});
}
function stopWatch(){if(watch){watch.close();watch=null;}}
function locked(){if(window.G3PVLOCK){say("미리보기는 관리자 계정으로 로그인해야 열립니다.");return true;}return false;}
function startSolo(){
  if(locked()) return;
  stopWatch();room=makeRoom();var s=newRoomState();s.pub=false;s.solo=true;s.bn=1;
  s.players.push({id:"bot1",name:BOTN[0],bot:2});room.solo_(s);window.G3CHAT.setRoom(null);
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
  G=null;viewPi=-1;ack=null;overFor=null;sheetOpen=false;$("modal").hidden=true;
  if(location.hash) history.replaceState(null,"",location.pathname+location.search);
  if(window.DV) DV.reset();
  paint();startWatch();
}
function startWatch(){
  if(NODB||watch) return;
  watch=N.watchRooms("darts",me,function(list){
    var el=$("rooms");
    if(!list.length){el.innerHTML='<p class="dim">지금 열려 있는 방이 없습니다.</p>';return;}
    el.innerHTML=list.slice(0,12).map(function(r){var x='<button class="btn sm" data-code="'+esc(r.code)+'"><span>'+esc(r.name)+'의 방 · '+esc(MODEN[r.mode]||"")+'</span><span>'+(+r.n||0)+'/8 '+(r.st?"관전":"들어가기")+'</span></button>';return r.st?x:'<div class="rrow">'+x+'<button class="btn sm ghost rw" data-code="'+esc(r.code)+'" data-w="1">관전</button></div>';}).join("");
  });
}

/* ───── 그리기 ───── */
function show(id){["home","room","play","look"].forEach(function(k){$(k).hidden=k!==id;});document.body.classList.toggle("playing",id==="play");document.body.classList.toggle("looking",id==="look");if(window.DV&&DV.setView)DV.setView(id);}
function myPi(){if(!G||!G.g)return -1;for(var i=0;i<G.g.P.length;i++)if(G.g.P[i].id===me)return i;return -1;}
function paint(){
  if(!G){show("home");if(window.DV)DV.setAim(false);return;}
  if(room&&room.isHost()&&!G.solo) room.advertise(G.pub&&G.phase!=="over"?{code:G.code,name:(G.players[0]||{}).name||"",n:G.players.length,mode:G.opts.mode,st:G.phase==="lobby"?0:1}:null);
  if(G.phase==="lobby"){show("room");paintRoom();$("modal").hidden=true;overFor=null;sheetOpen=false;if(window.DV){DV.setAim(false);DV.reset();}viewPi=-1;return;}
  show("play");paintPlay();
}
function paintRoom(){
  var host=G.host===me;
  $("rCode").textContent=G.solo?"봇전":G.code;
  $("bCopy").hidden=!!G.solo;
  $("rPlayers").innerHTML=G.players.map(function(p,i){
    var r='<div class="p"><span class="dot" style="background:'+COLORS[i%8]+'"></span><span class="nm">'+(window.G3DECO?window.G3DECO.nameHTML(p.name,p.u):esc(p.name))+'</span>';
    if(p.bot){
      if(host) r+='<select data-bot="'+esc(p.id)+'">'+[1,2,3].map(function(l){return '<option value="'+l+'"'+(p.bot===l?" selected":"")+'>'+LVN[l]+'</option>';}).join("")+'</select><button class="x" data-del="'+esc(p.id)+'" aria-label="봇 빼기">×</button>';
      else r+='<small>봇 · '+LVN[p.bot]+'</small>';
    }else r+='<small>'+(p.id===G.host?"방장":"")+(p.id===me?" (나)":"")+'</small>';
    return r+'</div>';
  }).join("");
  $("rHost").hidden=!host;
  $("bBot").disabled=G.players.length>=8;
  Array.prototype.forEach.call($("oMode").children,function(b){b.classList.toggle("on",b.dataset.v===G.opts.mode);});
  $("oDoutL").hidden=G.opts.mode==="cu"||G.opts.mode==="cr";
  $("rPz").hidden=!(G.solo&&host);if(G.solo){var ps=pzLoad();$("pzDaily").textContent="오늘의 문제"+(ps.d===pzDay()?" ✓":"");$("pzList").textContent="도전 문제 "+ps.c.length+"/"+PZC.length;}$("oDout").checked=!!G.opts.dout;
  $("oPubL").hidden=!!G.solo;$("oPub").checked=!!G.pub;
  var md=D.MODES[G.opts.mode];
  $("oDesc").textContent=G.opts.mode==="cr"?"크리켓: 20·19·18·17·16·15와 불을 세 번씩 채웁니다. 3배 칸은 세 번, 2배 칸과 불 50은 두 번으로 칩니다. 다트를 적게 쓰고 먼저 다 채운 사람이 이깁니다. 최대 15번의 차례.":G.opts.mode==="cu"?"카운트업: 8번의 차례(다트 24발) 동안 점수를 더해 가장 높은 사람이 이깁니다.":
    G.opts.mode+": "+md.start+"점에서 맞힌 만큼 빼서 정확히 0을 만듭니다. 다트를 적게 쓴 사람이 이깁니다. 남은 점수보다 많이 맞히면 그 차례는 무효. 최대 "+md.cap+"번의 차례."+(G.opts.dout?" 마지막 한 발은 2배 칸(또는 한가운데)이어야 합니다.":"");
  $("rInfo").textContent=host?"":"방장이 시작하기를 기다리는 중입니다.";
  $("bStart").hidden=!host;
}
function turnDarts(pi){
  var g=G.g,s=g.sc[pi],t=D.turnOf(g,pi),ti=t>=0?t:s.rounds.length-1,rd=s.rounds[ti];
  return {t:t,ti:ti,rd:rd,d:rd?rd.d:[]};
}
function paintPlay(){
  fetchLooks();
  var g=G.g,mine=myPi();
  if(viewPi<0||viewPi>=g.P.length) viewPi=mine>=0?mine:0;
  if(padFor!==G.gid){padFor=G.gid;if(window.DV&&DV.fresh)DV.fresh();setTimeout(fitPad,0);fetchLooks();}
  applyLook(lookOf(viewPi));
  $("hMode").textContent=G.pz?pzName(G.pz):MODEN[g.mode]+(g.dout?" · 2배 마무리":"");
  /* 점수 칸 */
  $("hChips").innerHTML=g.P.map(function(p,pi){
    var s=g.sc[pi],t=D.turnOf(g,pi),val=g.cr?D.crSum(g,pi)+"/21":g.start?D.left(g,pi):D.total(g,pi);
    var sub=s.fin?"끝냄":s.done?"끝":(Math.min(t+1,g.cap)+"/"+g.cap);
    return '<button class="chip'+(pi===mine?" me":"")+(pi===viewPi?" view":"")+(s.done?" done":"")+'" data-pi="'+pi+'" style="--c:'+COLORS[pi%8]+'"><span class="n">'+dnm(p.name,p.id)+'</span><span class="s">'+val+'<small>'+sub+'</small></span></button>';
  }).join("");
  /* 과녁의 다트 */
  var td=turnDarts(viewPi),owner=viewPi+":"+td.t+":"+G.gid;
  if(td.t<0) owner=viewPi+":"+td.ti+":"+G.gid;
  var list=(td.t>=0||td.rd)?td.d.map(function(d,i){return {key:viewPi+":"+td.ti+":"+i+":"+G.gid,x:d.x,y:d.y,color:COLORS[viewPi%8]};}):[];
  if(window.DV) DV.sync(owner,list);
  /* 내 다트가 방장 판에 들어갔는지 */
  if(ack){var m=turnDartsAt(mine,ack.t);if(m>ack.i||G.gid!==ack.gid)ack=null;}
  var can=G.phase==="play"&&mine>=0&&viewPi===mine&&D.turnOf(g,mine)>=0&&!ack&&!DV.replaying();
  /* 차례가 넘어가면(시간 초과 포함) 겨누던 것을 버립니다 */
  var tk=G.gid+":"+(mine>=0?D.turnOf(g,mine):-1);
  if(window.DV){if(tk!==aimTk){aimTk=tk;DV.cancelAim();}DV.setAim(can,COLORS[mine%8],onThrow);}
  /* 아래 줄 */
  var ft=$("fTurn"),me_t=mine>=0?D.turnOf(g,mine):-1;
  if(viewPi!==mine) ft.innerHTML='<span>'+dnm(g.P[viewPi].name,g.P[viewPi].id)+'의 과녁을 구경하는 중</span>'+(mine>=0?'<button class="btn sm" id="bMine">내 과녁으로</button>':'');
  else if(me_t>=0) ft.textContent=(G.pz?pzGoal(G.pz):"차례 "+(me_t+1)+"/"+g.cap)+" · "+(DV.mode&&DV.mode()==="hold"?"과녁을 누른 채 겨누고, 손을 떼면 던집니다":(DV.locked()?"바늘이 가운데 올 때 화면을 누르세요":"과녁을 누른 채 겨누고, 손을 떼세요"));
  else ft.textContent=G.phase==="over"?"판이 끝났습니다":"다 던졌습니다. 다른 사람을 기다리는 중 (위 칸을 누르면 구경)";
  var sl=$("fDarts").children,sum=0;
  for(var i=0;i<3;i++){var d=td.d[i];sl[i].textContent=d?d.l:"·";sl[i].className=d?"":"e";if(d)sum+=d.p;}
  $("fSum").textContent=td.rd&&td.rd.bust?"무효":(td.d.length?sum:"");
  /* 크리켓: 보고 있는 사람이 채운 칸 */
  var fc=$("fCr"),crS="";
  if(g.cr){var cm=D.crMarks(g,viewPi);crS=D.CRN.map(function(n){var k=cm[n];return '<i class="k'+k+'"><b>'+(n===25?"불":n)+'</b><u>'+["","／","✕","●"][k]+'</u></i>';}).join("");}
  if(crS!==crLast){crLast=crS;fc.innerHTML=crS;fc.hidden=!crS;}
  /* 301·501: 이번 차례 남은 다트로 0을 만들 수 있으면 길을 작게 알려 줍니다 */
  var hS="";
  if((g.mode==="301"||g.mode==="501")&&mine>=0&&viewPi===mine&&me_t>=0){var co=D.checkout(D.left(g,mine),3-td.d.length,g.dout);if(co)hS='<span>끝내는 길</span>'+co.map(function(t){return '<b>'+D.tLabel(t)+'</b>';}).join('<em>→</em>');}
  if(hS!==hintLast){hintLast=hS;$("fHint").innerHTML=hS;$("fHint").hidden=!hS;setTimeout(fitPad,0);}
  /* 방금 맞힌 것 알림 */
  if(g.last.n!==lastN){
    var L=g.last;lastN=L.n;
    if(L.pi===viewPi){
      if(L.pi!==mine&&!L.skip) SND.sfx("throw");
      if(L.skip){toast("시간 초과","bad");SND.sfx("bust");}
      else if(L.bust){toast("넘쳤습니다 · 이번 차례 무효","bad");SND.sfx("bust");}
      else if(L.fin){toast(g.cr?"다 채웠습니다!":"0점! 끝냈습니다","good");SND.sfx("fin");}
      else if(L.pi!==mine) toast(g.cr?L.l:L.p?L.l+" · "+L.p+"점":L.l,L.p>=50?"good":"");
      if(L.i===2&&!L.skip&&!L.bust&&!g.over) rpCheck(L.pi,L.r);
    }
  }
  /* 끝 화면 */
  srvSync();
  if(G.phase==="over"&&overFor!==G.gid){overFor=G.gid;if(G.pz)pzResult();else openSheet(true);SND.sfx("over");srvPractice();}
  else if(sheetOpen) openSheet(G.phase==="over");
}
function turnDartsAt(pi,t){var rd=G.g.sc[pi].rounds[t];return rd?rd.d.length:0;}
function toast(t,cls){var el=$("toast");el.textContent=t;el.className="on "+(cls||"");clearTimeout(toastT);toastT=setTimeout(function(){el.className="";},1300);}
function onThrow(x,y){
  if(!G||G.phase!=="play"||ack) return;
  var g=G.g,mine=myPi(),t=D.turnOf(g,mine); if(t<0) return;
  var i=turnDartsAt(mine,t),h=D.score(x,y);
  ack={t:t,i:i,gid:G.gid,at:Date.now()};
  DV.setAim(false);
  DV.addOwn(mine+":"+t+":"+G.gid,{key:mine+":"+t+":"+i+":"+G.gid,x:x,y:y,color:COLORS[mine%8]});
  var L=DV.last,pwt="";if(L&&DV.mode()!=="hold"){DV.last=null;pwt=L.k===0?" · 정확!":L.k>0?" · 조금 셌어요":" · 조금 약했어요";if(Math.abs(L.k)>0.4)pwt=pwt.replace("조금","많이");}
  var cg=0;if(g.cr){var cm=D.crMarks(g,mine);cg=cm[h.n]!=null?Math.min(h.m,3-cm[h.n]):0;}
  toast((g.cr?h.l+(cg?" · +"+cg:""):h.p?h.l+" · "+h.p+"점":h.l)+pwt,g.cr?(cg?"good":""):h.p>=50?"good":"");SND.sfx("throw");
  room.act({t:"throw",x:x,y:y});
}
/* ── 느린 다시 보기: 한 차례에 3배 칸 세 번, 또는 불 세 번 ── */
var crLast="",hintLast="",rpT=0;
function rpCheck(pi,r){
  var rd=G.g.sc[pi].rounds[r],tr=0,bu=0;if(!rd||rd.d.length<3)return;
  rd.d.forEach(function(d){var h=D.score(d.x,d.y);if(h.m===3)tr++;if(h.n===25)bu++;});
  if(tr<3&&bu<3) return;
  var gid=G.gid,list=rd.d.map(function(d,i){return {key:pi+":"+r+":"+i+":"+gid,x:d.x,y:d.y,color:COLORS[pi%8]};});
  clearTimeout(rpT);rpT=setTimeout(function(){
    if(!G||G.gid!==gid||G.phase!=="play"||viewPi!==pi||!$("modal").hidden) return;
    if(DV.replay(list,function(){$("rp").hidden=true;paint();})){$("rp").hidden=false;paint();}
  },750);
}
/* ── 연습·도전: 남은 점수를 한 차례(다트 3발) 안에 0으로. 기록은 이 기기에만 남습니다 ── */
var PZC=[[20,0],[36,0],[50,0],[57,0],[81,0],[100,0],[32,1],[40,1],[56,1],[80,1],[101,1],[121,1]];
function pzOf(k,i){
  i=Math.floor(+i)||0;
  if(k==="c") return PZC[i]?{l:PZC[i][0],d:PZC[i][1]}:null;
  if(k==="d"){i=((i%60)+60)%60;return {l:41+(i*37)%90,d:i%2};}
  return null;
}
function pzDay(){return Math.floor((Date.now()+9*3600000)/86400000);}
function pzLoad(){var o=null;try{o=JSON.parse(store("g3d-pz")||"null");}catch(e){}if(!o||!Array.isArray(o.c))o={c:[],d:0};return o;}
function pzName(p){return p.k==="d"?"오늘의 문제":"도전 "+(p.i+1);}
function pzGoal(p){return p.l+"점 끝내기"+(p.d?" · 2배 마무리":"");}
function startPuzzle(k,i){
  if(!room||!G||!G.solo) return;
  $("modal").hidden=true;sheetOpen=false;
  if(G.phase!=="lobby") room.act({t:"again"});
  room.act({t:"start",pz:{k:k,i:i}});
}
function pzListOpen(){
  var ps=pzLoad();
  $("mTitle").textContent="도전 문제";
  $("mBody").innerHTML='<div class="pzgrid">'+PZC.map(function(c,i){return '<button class="btn'+(ps.c.indexOf(i)>=0?" ok":"")+'" data-pz="'+i+'"><span>'+(i+1)+(ps.c.indexOf(i)>=0?" ✓":"")+'</span><small>'+c[0]+(c[1]?" · 2배":"")+'</small></button>';}).join("")+'</div><p class="dim" style="margin-top:8px">뒤로 갈수록 어려워요. 7번부터는 마지막 한 발이 2배 칸(또는 한가운데)이어야 해요.</p>';
  $("mBtns").innerHTML='<button class="btn" id="mClose">닫기</button>';$("modal").hidden=false;
}
function pzResult(){
  var p=G.pz,ok=!!G.g.sc[0].fin,ps=pzLoad();
  if(ok){if(p.k==="d")ps.d=pzDay();else if(ps.c.indexOf(p.i)<0)ps.c.push(p.i);store("g3d-pz",JSON.stringify(ps));}
  sheetOpen=false;
  $("mTitle").textContent=pzName(p)+(ok?" · 성공!":" · 아쉬워요");
  $("mBody").innerHTML='<p>'+(ok?"다트 "+G.g.sc[0].fin.darts+"발로 0을 만들었어요. 잘했어요!":"남은 점수 "+D.left(G.g,0)+". 다시 해 보세요.")+'</p>';
  $("mBtns").innerHTML=(ok&&p.k==="c"&&p.i<PZC.length-1?'<button class="btn pri" id="pzNext">다음 문제</button>':'')+'<button class="btn'+(ok?"":" pri")+'" id="pzRetry">다시 하기</button><button class="btn ghost" id="mAgain">돌아가기</button>';
  $("modal").hidden=false;
}
function sheetHTML(){
  var g=G.g,mine=myPi(),rk=D.ranking(g),n=0,i;
  if(g.cr){
    var hc='<div class="sheetwrap"><table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>채운 칸</th>'+D.CRN.map(function(n){return '<th>'+(n===25?"불":n)+'</th>';}).join("")+'<th>다트</th></tr></thead><tbody>';
    rk.forEach(function(r){
      var cm=D.crMarks(g,r.pi);
      hc+='<tr'+(r.pi===mine?' class="me"':'')+'><td class="num">'+r.rank+'</td><td class="nm"><span style="color:'+COLORS[r.pi%8]+'">●</span> '+dnm(g.P[r.pi].name,g.P[r.pi].id,1)+'</td><td class="big">'+r.marks+'/21</td>'+D.CRN.map(function(n){return '<td class="num">'+["","／","✕","●"][cm[n]]+'</td>';}).join("")+'<td class="num">'+D.dartsUsed(g,r.pi)+'</td></tr>';
    });
    return hc+'</tbody></table></div>';
  }
  for(i=0;i<g.P.length;i++) n=Math.max(n,g.sc[i].rounds.length);
  n=Math.max(n,1);
  var h='<div class="sheetwrap"><table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>'+(g.start?"남은 점수":"합계")+'</th>';
  for(i=0;i<n;i++) h+='<th>'+(i+1)+'</th>';
  h+='<th>최고</th><th>가운데</th></tr></thead><tbody>';
  rk.forEach(function(r){
    var s=g.sc[r.pi];
    h+='<tr'+(r.pi===mine?' class="me"':'')+'><td class="num">'+r.rank+'</td><td class="nm"><span style="color:'+COLORS[r.pi%8]+'">●</span> '+dnm(g.P[r.pi].name,g.P[r.pi].id,1)+'</td><td class="big">'+(g.start?(r.fin?"0 ("+r.fin.darts+"발)":r.left):r.total)+'</td>';
    for(var k=0;k<n;k++){var rd=s.rounds[k];h+=rd?(rd.bust?'<td class="void">무효</td>':'<td class="num">'+D.roundPts(rd)+'</td>'):'<td></td>';}
    h+='<td class="num">'+r.best+'</td><td class="num">'+D.bulls(g,r.pi)+'</td></tr>';
  });
  return h+'</tbody></table></div>';
}
function openSheet(final){
  sheetOpen=true;
  var rk=D.ranking(G.g),w=rk.filter(function(r){return r.rank===1;}).map(function(r){return G.g.P[r.pi].name;});
  $("mTitle").textContent=final?"결과 · 1등 "+w.join(", "):"점수표";
  $("mBody").innerHTML=sheetHTML()+(final&&G.g.cr?'<p class="dim" style="margin-top:8px">다 채운 사람끼리는 다트를 적게 쓴 순서, 못 채운 사람은 채운 칸이 많은 순서입니다.</p>':final&&G.g.start?'<p class="dim" style="margin-top:8px">0을 만든 사람끼리는 다트를 적게 쓴 순서, 못 만든 사람은 남은 점수가 적은 순서입니다.</p>':'');
  var b="";
  if(final){
    b+=G.host===me?'<button class="btn pri" id="mAgain">한 판 더</button>':'<p class="dim" style="flex:1 1 100%">방장이 다시 시작하기를 기다리는 중입니다.</p>';
    b+='<button class="btn ghost" id="mLeave">나가기</button><button class="btn ghost" id="mClose">과녁 보기</button>';
  }else b='<button class="btn" id="mClose">닫기</button>';
  $("mBtns").innerHTML=b;$("modal").hidden=false;
}

/* ───── 서버 심판·전적 ─────
   사람이 둘 이상인 판: 각자 자기 다트를 서버에 그대로 알리고(g3d_throw), 서버가 점수와 순위를 따로 매겨 기록합니다.
   서버가 안 되면 기록만 안 남고 판은 그대로 계속됩니다. 시험 방(hubns·zz 기기·?nodb)은 서버에 쓰지 않습니다(?srv 로만 켭니다). */
var SRV=!NODB&&(((N.NS==="live"||(N.PV&&N.NS==="pv"))&&!/^zz/i.test(me))||Q.has("srv")),sv=null,pracFor=null;
function rpc(n,a){return N.sb().then(function(c){return c.rpc(n,a);}).then(function(r){if(r.error)throw r.error;return r.data;});}
function scid(){return String(me).toLowerCase().replace(/[^a-z0-9]/g,"").slice(0,40);}
function humans(g){var n=0;for(var i=0;i<g.P.length;i++)if(!g.P[i].bot)n++;return n;}
function flatDarts(g,pi){var o=[],r=g.sc[pi].rounds;for(var i=0;i<r.length;i++)for(var j=0;j<r[i].d.length;j++)o.push(r[i].d[j]);return o;}
function srvSync(){
  if(!SRV||!G||!G.g||G.solo) return;
  var g=G.g,mine=myPi(); if(mine<0||humans(g)<2||scid().length<8) return;
  var key=G.code+":"+G.gid,s=sv;
  if(!s||s.key!==key){
    s=sv={key:key,secret:null,sent:0,busy:true,dead:false,last:0,fail:0};
    rpc("g3d_open",{p_key:key,p_cid:scid(),p_mode:g.mode,p_dout:!!g.dout}).then(function(d){
      if(d&&d.secret){s.secret=d.secret;s.sent=(d.st&&d.st.used)||0;}else s.dead=true;
      s.busy=false;srvSync();
    },function(){s.dead=true;s.busy=false;});
    return;
  }
  if(s.dead||s.busy||!s.secret) return;
  var list=flatDarts(g,mine);
  if(s.sent<list.length){
    var d=list[s.sent]; s.busy=true;
    setTimeout(function(){
      rpc("g3d_throw",{p_key:s.key,p_cid:scid(),p_secret:s.secret,p_x:d.x,p_y:d.y}).then(function(r){
        if(r&&r.err==="fast"){}else if(r&&r.err&&r.err!=="done") s.dead=true; else s.sent++;
        s.last=Date.now();s.busy=false;srvSync();
      },function(){if(++s.fail>5)s.dead=true;s.busy=false;setTimeout(srvSync,1500);});
    },Math.max(0,330-(Date.now()-s.last)));
    return;
  }
  if(G.phase==="over"&&!s.closing){s.closing=true;srvClose(s,0);}
}
function srvClose(s,n){
  rpc("g3d_close",{p_key:s.key,p_cid:scid(),p_secret:s.secret}).then(function(r){
    if(r&&r.wait&&n<30) setTimeout(function(){srvClose(s,n+1);},5000); else srvAfter(r&&r.saved>0);
  },function(){if(n<6)setTimeout(function(){srvClose(s,n+1);},5000);});
}
/* 봇하고만 한 판: 로그인한 사람은 결과를 올립니다(적은 포인트, 하루 상한) */
function srvPractice(){
  if(!SRV||!acct||!G||!G.g||pracFor===G.gid) return;
  var g=G.g,mine=myPi(); if(mine<0||humans(g)!==1||g.P.length<2||G.pz) return;
  pracFor=G.gid;
  var lv=3,i,rk=D.ranking(g),r=null;
  for(i=0;i<g.P.length;i++) if(g.P[i].bot) lv=Math.min(lv,g.P[i].bot);
  for(i=0;i<rk.length;i++) if(rk[i].pi===mine) r=rk[i];
  var b3=0,rs=g.sc[mine].rounds;
  for(i=0;i<rs.length;i++){var c=0;if(!rs[i].bust)for(var j=0;j<rs[i].d.length;j++)if(rs[i].d[j].l.indexOf("불")===0)c++;b3=Math.max(b3,c);}
  rpc("g3_practice_add",{p_game:"darts",p_mode:g.mode+(g.dout?"d":""),p_key:(G.code||"solo")+"-"+G.gid,p_level:lv===1?"easy":lv===3?"hard":"normal",
    p_bots:g.P.length-1,p_rank:r.rank,p_score:g.cr?r.marks:g.start?r.left:r.total,
    p_stat:{best:r.best,bulls:D.bulls(g,mine),b3:b3,fin:r.fin?r.fin.darts:null,used:D.dartsUsed(g,mine)}}).then(function(){srvAfter(true);},function(){});
}
/* 기록이 남은 뒤: 새로 딴 업적·레벨 보상을 알립니다 */
function srvAfter(saved){
  if(!acct||!saved) return;
  rpc("g3_claim",{}).then(function(a){
    if(a&&a.length) say("업적 달성: "+a.map(function(x){return x.name+" (+"+x.points+"P)";}).join(", "));
    return rpc("claim_level_rewards",{});
  }).then(function(l){if(l&&l.length) setTimeout(function(){say("레벨 보상: "+l.map(function(x){return x.name;}).join(", "));},2800);},function(){});
}

/* ───── 순위 · 전적 · 업적 화면 ───── */
var recTab="rank",recPer="week";
var PERN={day:"오늘",week:"이번 주",month:"이번 달",all:"전체"};
function recOpen(){
  sheetOpen=false;$("mTitle").textContent="다트 기록";
  $("mBody").innerHTML='<div class="seg" id="recTabs">'+[["rank","순위"],["best","최고 기록"],["hist","내 전적"],["ach","업적"]].map(function(t){return '<button data-tab="'+t[0]+'"'+(recTab===t[0]?' class="on"':'')+'>'+t[1]+'</button>';}).join("")+'</div>'+
    '<div class="seg" id="recPer" style="margin-top:6px"'+(recTab==="rank"||recTab==="best"?"":" hidden")+'>'+Object.keys(PERN).map(function(k){return '<button data-per="'+k+'"'+(recPer===k?' class="on"':'')+'>'+PERN[k]+'</button>';}).join("")+'</div><div id="recBox" class="sheetwrap" style="margin-top:8px;min-height:120px"><p class="dim">불러오는 중…</p></div>';
  $("mBtns").innerHTML='<button class="btn" id="mClose">닫기</button>';$("modal").hidden=false;
  var tab=recTab,per=recPer,box=$("recBox");
  function put(h){if(recTab===tab&&recPer===per&&$("recBox")===box)box.innerHTML=h;}
  function none(t){put('<p class="dim">'+t+'</p>');}
  function fail(){none("기록을 불러오지 못했습니다. (서버 준비 중이거나 인터넷 문제)");}
  if(NODB){none("서버를 쓰지 않는 시험 주소입니다.");return;}
  if((tab==="hist")&&!acct){none("로그인하면 내 전적이 남습니다. 로그인은 요트 다이스 화면에서 할 수 있어요.");return;}
  if(tab==="rank") rpc("g3_rank_board",{p_game:"darts",p_period:per,p_friends:false}).then(dprep).then(function(a){
    if(!a||!a.length) return none("아직 기록이 없습니다. 사람끼리 한 판(로그인한 사람 2명 이상)이 순위에 들어갑니다.");
    put('<table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>1등</th><th>판 수</th><th>평균 등수</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm">'+rkn(r)+'</td><td class="big">'+r.wins+'</td><td class="num">'+r.games+'</td><td class="num">'+r.avg_rank+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else if(tab==="best") rpc("g3_best_board",{p_game:"darts",p_mode:"cu",p_period:per}).then(dprep).then(function(a){
    if(!a||!a.length) return none("아직 기록이 없습니다. 사람끼리 한 카운트업 판의 최고 점수입니다.");
    put('<table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>카운트업 최고</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm">'+rkn(r)+'</td><td class="big">'+r.best+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else if(tab==="hist") rpc("g3_my_history",{p_game:"darts",p_limit:30}).then(function(a){
    if(!a||!a.length) return none("아직 전적이 없습니다.");
    var BL={"bot:easy":"봇전 쉬움","bot:normal":"봇전 보통","bot:hard":"봇전 어려움",match:"대전"};
    put('<table class="sheet"><thead><tr><th>날짜</th><th>종류</th><th>규칙</th><th>등수</th><th>점수</th><th>최고</th></tr></thead><tbody>'+a.map(function(r){
      var d=new Date(r.at),m=String(r.mode||""),st=r.stat||{},dd=/d$/.test(m);m=m.replace(/d$/,"");
      return '<tr><td class="num">'+(d.getMonth()+1)+"/"+d.getDate()+'</td><td>'+(BL[r.kind]||"")+'</td><td>'+esc(MODEN[m]||m)+(dd?" 2배":"")+'</td><td class="num">'+r.rank+"/"+r.players+'</td><td class="big">'+(m==="cu"?r.score:m==="cr"?(st.fin?"21/21 ("+st.fin+"발)":r.score+"/21"):(st.fin?"0 ("+st.fin+"발)":"남음 "+r.score))+'</td><td class="num">'+(st.best==null?"":st.best)+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else N.sb().then(function(c){
    return Promise.all([c.from("achievements").select("id,name,descr,hidden,points,sort").eq("game","darts").order("sort"),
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

/* ───── 소리 (g3kit/snd.js) ───── */
var SND=window.G3SND;
function landSound(d){
  var r=Math.sqrt(d.x*d.x+d.y*d.y),h=D.score(d.x,d.y);
  SND.sfx(r>170?"miss":"stick");
  if(h.p===50) SND.sfx("bull"); else if(h.p>=40||h.m===3) SND.sfx("good");
}
function sndLabel(){var t=SND.label();$("bSnd").textContent=t;$("bSnd0").textContent=t;}
/* ───── 버튼 ───── */
function on(id,ev,f){$(id).addEventListener(ev,f);}
on("bSolo","click",startSolo);on("bMake","click",startRoom);
on("bJoin","click",function(){joinRoom($("code").value);});
on("rooms","click",function(e){var b=e.target.closest("[data-code]");if(b){if(b.dataset.w==="1")N.wantWatch=1;joinRoom(b.dataset.code);}});
on("bLeave","click",leave);
on("bQuit","click",function(){if(G&&G.phase==="play"&&!confirm("판에서 나갈까요?"))return;leave();});
on("bStart","click",function(){room.act({t:"start"});});
on("bBot","click",function(){room.act({t:"bot+"});});
on("rPlayers","click",function(e){var b=e.target.closest("[data-del]");if(b)room.act({t:"bot-",id:b.dataset.del});});
on("rPlayers","change",function(e){var s=e.target.closest("[data-bot]");if(s)room.act({t:"botlv",id:s.dataset.bot,lv:+s.value});});
on("oMode","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",mode:b.dataset.v});});
on("oDout","change",function(e){room.act({t:"opts",dout:e.target.checked});});
on("oPub","change",function(e){room.act({t:"opts",pub:e.target.checked});});
on("bCopy","click",function(){
  var u=location.origin+location.pathname+location.search+"#"+G.code;
  if(navigator.clipboard) navigator.clipboard.writeText(u).then(function(){say("초대 링크를 복사했습니다.");},function(){say(u);}); else say(u);
});
on("hChips","click",function(e){var b=e.target.closest("[data-pi]");if(b){viewPi=+b.dataset.pi;paint();}});
on("fTurn","click",function(e){if(e.target.id==="bMine"){viewPi=myPi();paint();}});
on("bRec","click",recOpen);
on("pzDaily","click",function(){startPuzzle("d",pzDay());});on("pzList","click",pzListOpen);on("rpSkip","click",function(){DV.skipReplay();});
/* ── 꾸미기: 장착 화면 + 사람마다 자기 꾸미기 보이기 ──
   판에서는 서버에 "장착"으로 저장된 것(가진 것만 저장됨)만 씁니다. 장착 화면 안에서는 사기 전에 입혀 볼 수 있습니다.
   목록의 순서·이름·모양은 아래 CAT, 값·얻는 방법·가졌는지는 서버(items, owned)에서 읽습니다. */
var CAT={board:{kind:"dboard",list:[["classic","기본 과녁"],["vintage","옛날 선술집"],["wood","원목"],["ice","얼음"],["night","밤하늘"],["neon","네온"],["gold","금박"],["aurora","오로라"]]},
  dart:{kind:"ddart",list:[["classic","기본 다트"],["brass","놋쇠"],["feather","깃털"],["ember","불씨"],["bolt","번개"],["crystal","수정"],["gold_star","금별"],["comet","혜성"]]},
  font:{kind:"dfont",list:[["classic","기본"],["chalk","분필 글씨"],["led","전광판"],["neon","네온 줄무늬"],["gold","금빛 굵은 숫자"]]},
  bgm:{kind:null,list:[["pub","선술집"],["pub_folk","선술집 포크"],["pub_late","늦은 밤 재즈"]]}};
var ACHN={dt_bull50:"업적 ‘불 쉰 번’",dt_180:"업적 ‘백팔십!’"};
var SLOT={dboard:"board",ddart:"dart",dfont:"font"};
function known(tab,k){return CAT[tab].list.some(function(x){return x[0]===k;});}
var LK={},cur={board:"classic",dart:"classic"},BGM="darts";
var SHOP={tab:"board",sel:{},by:{},owned:{},eq:{board:"classic",dart:"classic",font:"classic"},bal:null,busy:false,arm:null,n:0,loaded:false};
function setFont(k){document.documentElement.style.setProperty("--score-font",'"Darts Score'+(k==="classic"?"":" "+k)+'","IBM Plex Mono",ui-monospace,Consolas,monospace');}
function setBgm(k,play){if(!known("bgm",k))k="pub";BGM=k==="pub"?"darts":"darts_"+k.slice(4);store("g3d-bgm",k);if(play!==false)SND.play(BGM);}
/* 과녁·다트 모양 입히기(바뀔 때만). 다트는 새 모양을 읽은 뒤 꽂힌 다트를 다시 그립니다 */
function applyLook(l,after){
  l=l||{};var b=l.board||"classic",d=l.dart||"classic";
  if(!window.DV||!DV.assets||!DV.assets.dart){if(after)after();return;}   /* 그림을 아직 못 읽었으면 다음 그리기 때 다시 */
  if(b!==cur.board){cur.board=b;DV.setBoard(b);}
  if(d!==cur.dart){cur.dart=d;DV.setDart(d,function(){if(cur.dart!==d)return;if(after)after();else{DV.reset();paint();}});}
  else if(after) after();
}
function rowsToLooks(rows){(rows||[]).forEach(function(r){var t=SLOT[r.slot],k=r.data&&r.data.k;if(!t||!known(t,k))return;(LK[r.user_id]=LK[r.user_id]||{})[t]=k;});}
function lookOf(pi){
  if(!G||!G.g||!G.g.P[pi]) return null;
  var id=G.g.P[pi].id,u=null;G.players.forEach(function(p){if(p.id===id)u=p.u;});
  if(id===me&&acct) u=acct.uid;
  return u?LK[u]:null;
}
/* 다른 사람 꾸미기 불러오기. 판마다 한 번만 하던 것을, 새로 보이는 사람(관전 중 들어온 사람·늦게 로그인한 방장)이 생길 때마다 그 사람만 더 불러옵니다 */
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
  return G3LOAD.wait(rpc("g3_looks",{ids:[acct.uid]}),5000).then(function(rows){LK[acct.uid]={};rowsToLooks(rows);var l=LK[acct.uid];
    SHOP.eq={board:l.board||"classic",dart:l.dart||"classic",font:l.font||"classic"};setFont(SHOP.eq.font);},function(){});
}
function shopLoad(){
  if(NODB) return Promise.resolve();
  return N.sb().then(function(c){
    var jobs=[c.from("items").select("id,kind,name,price,data").in("kind",["dboard","ddart","dfont"])];
    if(acct) jobs.push(rpc("g3_claim_items",{}).then(null,function(){}).then(function(){return rpc("claim_level_rewards",{}).then(null,function(){});})
      .then(function(){return Promise.all([c.from("owned").select("item_id").eq("user_id",acct.uid),rpc("my_points",{}).then(null,function(){return null;}),myLookLoad()]);}));
    return Promise.all(jobs);
  }).then(function(r){
    SHOP.by={};((r[0]&&r[0].data)||[]).forEach(function(it){var t=SLOT[it.kind],k=it.data&&it.data.k;if(t&&known(t,k))SHOP.by[t+":"+k]=it;});
    if(r[1]){SHOP.owned={};((r[1][0]&&r[1][0].data)||[]).forEach(function(o){SHOP.owned[o.item_id]=true;});
      var p=r[1][1];SHOP.bal=p&&typeof p.balance==="number"?p.balance:null;}
    SHOP.loaded=true;
  },function(){SHOP.loaded=true;});
}
/* 한 칸의 상태: def 기본, eq 장착 중, own 가진 것, buy 살 수 있음, rew 보상, none 준비 중 */
function shopState(t,k){
  if(t==="bgm") return {st:(store("g3d-bgm")||"pub")===k?"eq":"own",txt:k==="pub"?"기본":""};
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
function lookThrow(){SHOP.n++;DV.sync("look:"+SHOP.n,[[0,103],[-9,98],[62,-38]].map(function(p,i){return {key:"look:"+SHOP.n+":"+i,x:p[0],y:p[1],color:COLORS[i%8]};}));SND.sfx("throw");}
function lookPaint(){
  Array.prototype.forEach.call($("lkTabs").children,function(b){b.classList.toggle("on",b.dataset.t===SHOP.tab);});
  var t=SHOP.tab,sel=SHOP.sel[t];
  $("lkList").innerHTML=CAT[t].list.map(function(it){
    var s=shopState(t,it[0]);
    var pic=t==="board"?'<img loading="lazy" src="../assets/darts/board/'+it[0]+'.webp" alt="">':t==="font"?'<span class="gl" style="font-family:\'Darts Score'+(it[0]==="classic"?"":" "+it[0])+'\'">180</span>':'<span class="gl">'+(t==="dart"?"🎯":"🎵")+'</span>';
    return '<button data-k="'+it[0]+'" class="'+(sel===it[0]?"on ":"")+"s-"+s.st+'">'+pic+'<span>'+it[1]+'</span><small>'+(s.st==="eq"&&t!=="bgm"?"장착 중":s.txt)+'</small></button>';
  }).join("");
  $("lkBal").textContent=NODB?"시험 주소 · 입혀 보기만":!acct?"로그인하면 사고 장착할 수 있어요":SHOP.bal==null?"":"내 포인트 "+SHOP.bal.toLocaleString()+"P";
  var b=$("lkAct"),s=sel?shopState(t,sel):null;b.hidden=!s||t==="bgm";
  if(s&&t!=="bgm"){
    var can=acct&&!NODB&&!SHOP.busy;
    if(s.st==="eq"){b.textContent="장착 중";b.disabled=true;}
    else if(s.st==="own"){b.textContent="장착";b.disabled=!can;}
    else if(s.st==="buy"){var short=SHOP.bal!=null&&SHOP.bal<s.it.price;b.textContent=short?"포인트 부족 ("+s.it.price+"P)":SHOP.arm===s.it.id?"한 번 더 누르면 삽니다":"사기 "+s.it.price+"P";b.disabled=!can||short;}
    else{b.textContent=s.st==="rew"?s.txt:"준비 중";b.disabled=true;}
  }
}
function lookPick(k){
  var t=SHOP.tab;SHOP.sel[t]=k;SHOP.arm=null;
  if(t==="board")applyLook({board:k,dart:cur.dart},function(){});
  else if(t==="dart")applyLook({board:cur.board,dart:k},lookThrow);
  else if(t==="font")setFont(k);
  else setBgm(k);
  lookPaint();
}
function lookAct(){
  var t=SHOP.tab,k=SHOP.sel[t],s=k&&shopState(t,k);if(!s||!acct||SHOP.busy||t==="bgm")return;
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
  if(locked())return;
  SHOP.sel={board:SHOP.eq.board,dart:SHOP.eq.dart,font:SHOP.eq.font,bgm:store("g3d-bgm")||"pub"};SHOP.arm=null;
  show("look");lookPaint();DV.setPad(56,$("look").querySelector(".lkSheet").offsetHeight);lookThrow();
  shopLoad().then(function(){SHOP.sel.board=SHOP.eq.board;SHOP.sel.dart=SHOP.eq.dart;SHOP.sel.font=SHOP.eq.font;applyLook(SHOP.eq,lookThrow);if(!$("look").hidden)lookPaint();});
}
function lookClose(){setFont(SHOP.eq.font);DV.reset();applyLook(SHOP.eq,function(){DV.reset();});show("home");fitPad();}
on("bLook","click",lookOpen);
on("lkBack","click",lookClose);
on("lkThrow","click",lookThrow);
on("lkAct","click",lookAct);
$("lkTabs").addEventListener("click",function(e){var b=e.target.closest("button");if(b){SHOP.tab=b.dataset.t;SHOP.arm=null;lookPaint();}});
$("lkList").addEventListener("click",function(e){var b=e.target.closest("button");if(b)lookPick(b.dataset.k);});
on("mBody","click",function(e){
  var z=e.target.closest("[data-pz]");if(z){startPuzzle("c",+z.dataset.pz);return;}
  var b=e.target.closest("[data-tab],[data-per]");if(!b)return;
  if(b.dataset.tab)recTab=b.dataset.tab;else recPer=b.dataset.per;recOpen();
});
on("bSheet","click",function(){if(G&&G.g)openSheet(G.phase==="over");});
on("mBtns","click",function(e){
  var id=e.target.id;
  if(id==="mClose"){sheetOpen=false;$("modal").hidden=true;}
  else if(id==="mAgain"){room.act({t:"again"});}
  else if(id==="mLeave"){leave();}
  else if(id==="pzNext"){startPuzzle("c",G.pz.i+1);}
  else if(id==="pzRetry"){startPuzzle(G.pz.k,G.pz.i);}
});
function sndNext(){SND.setMode(SND.mode()+1);sndLabel();SND.sfx("click");}
on("bSnd","click",sndNext);on("bSnd0","click",sndNext);
on("nick","change",function(){store("g3-name",myName());});
setInterval(function(){
  if(!G||G.phase!=="play"||!G.g) return;
  if(ack&&Date.now()-ack.at>3500){ack=null;DV.reset();paint();}
  var t=D.turnOf(G.g,viewPi),el=$("fTimer");
  if(t<0||!G.dl||G.pz){el.style.visibility="hidden";return;}
  var left=Math.max(0,Math.min(1,(G.dl[viewPi]-Date.now())/TURN_MS));
  el.style.visibility="visible";el.firstChild.style.transform="scaleX("+left+")";el.classList.toggle("low",left<0.25);
},200);

/* ───── 시작 ───── */
$("nick").value=clean(Q.get("name")||store("g3-name")||("손님"+Math.floor(100+Math.random()*900)));
function fitPad(){if(!window.DV)return;var h=$("hud").getBoundingClientRect().height||110,f=$("foot").getBoundingClientRect().height||110;DV.setPad(Math.max(96,h+34),Math.max(96,f+8));}
window.G3CHAT.init({cid:me,name:myName,say:say});
N.account().then(function(a){if(!a)return;acct=a;if(room&&G&&G.phase==="lobby")room.act({t:"hello",name:clean(a.name),u:a.uid});/* 방을 먼저 만들고 로그인이 늦게 확인되면 내 계정을 방에 알림(그래야 남들이 내 꾸미기를 봄) */myLookLoad();$("nick").value=clean(a.name);$("nick").disabled=true;$("nick").title="로그인한 계정의 별명입니다";});
/* 힘 게이지: 점수 칸 줄 자리에 잠깐 나옵니다(과녁을 가리지 않음). 이때는 아래 띠를 눌러도 던져집니다 */
var gOn=false;
DV.onGauge=function(on,k){
  if(on!==gOn){gOn=on;$("foot").classList.toggle("gauge",on);}
  if(on) $("gNeedle").style.left=(50+k*50)+"%";
};
DV.onLand=landSound;DV.onAim=function(){SND.sfx("aim");if(G&&G.phase==="play")paint();};setBgm(store("g3d-bgm")||"pub",false);SND.play(BGM);sndLabel();
var viewReady=DV.init($("cv")).then(function(){fitPad();paint();},function(){say("3D 도구를 받지 못했습니다. 인터넷을 확인하고 새로고침해 주세요.");});
window.addEventListener("resize",function(){setTimeout(fitPad,50);});
new MutationObserver(function(){fitPad();}).observe($("play"),{attributes:true,attributeFilter:["hidden"]});
if(Q.has("debug")) window.__g3={throw_:function(x,y){onThrow(x,y);},state:function(){return G;},room:function(){return room;},view:function(){return viewPi;},srv:function(){return sv;},me:me};
var h0=location.hash.replace("#","");
if(h0.length===5&&!NODB) joinRoom(h0); else startWatch();
/* ?look=1: 다른 게임의 상점에서 건너온 사람에게 꾸미기를 바로 열어 줍니다 */
if(Q.has("look")&&!h0){
  history.replaceState(null,"",location.pathname);
  Promise.all([viewReady,N.account().then(null,function(){})]).then(function(){if(!G&&!$("home").hidden)setTimeout(lookOpen,0);});
}
/* 칭호·닉네임 효과를 불러오면 다시 그림 */
window.addEventListener("g3deco",function(){try{paint();}catch(e){}});
})();
