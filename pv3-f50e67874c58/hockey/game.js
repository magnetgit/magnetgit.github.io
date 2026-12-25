/* 에어하키: 방(대기실·점수)과 실시간 경기 연결. 물리·봇은 engine.js, 3D 는 view.js
   ── 실시간 방식 ──
   점수·판의 시작과 끝은 방(G)으로 주고받고(방장이 정함), 퍽과 말렛은 방 채널로 1초에 20번 따로 보냅니다(판에는 안 넣음).
   퍽은 "퍽이 있는 쪽 사람"이 판정합니다: 내 쪽에 퍽이 있으면 내 기기의 계산이 진짜이고, 상대 기기는 그 값을 받아 맞춥니다.
   그래서 내 말렛으로 치는 느낌은 늘 바로 오고, 골도 골을 먹은 쪽 기기가 알립니다. 봇과 자리를 비운 사람은 방장 기기가 맡습니다. */
(function(){
"use strict";
var K=window.HK,N=window.G3NET,Q=N.Q,me=N.cid(),V=window.HV;
var GAME="hockey",GNAME="에어하키",MAXP=2,BOTN=["봇 번개","봇 얼음","봇 퐁퐁","봇 바람"];
var LVN={1:"쉬움",2:"보통",3:"어려움"},TON={5:"5점 먼저",7:"7점 먼저",11:"11점 먼저"};
var NODB=Q.has("nodb"),SEND_MS=50,KICK_MS=1300;
var acct=null,room=null,G=null,watch=null,overFor=null,sheetOpen=false,msgT=0,toastT=0,SND=window.G3SND;
var $=function(id){return document.getElementById(id);};
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function uidOf(id){var u=null;if(G&&G.players)G.players.forEach(function(p){if(p.id===id)u=p.u||null;});if(id===me&&acct)u=acct.uid;return u;}
function dnm(name,id,t){var D=window.G3DECO;return D?(t?D.nameHTML(name,uidOf(id)):D.nickHTML(name,uidOf(id))):esc(name);}
function dprep(a){return window.G3DECO&&window.G3DECO.prep&&Array.isArray(a)?window.G3DECO.prep(a.map(function(r){return r.user_id;})).then(function(){return a;}):a;}
function rkn(r){var D=window.G3DECO;return D&&r.user_id?D.nameHTML(r.name,r.user_id):esc(r.name);}
function clean(s){return String(s||"").replace(/[<>\u0000-\u001f]/g,"").trim().slice(0,10)||"손님";}
function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null;}}
function myName(){return clean($("nick").value);}
function say(t){var m=$("msg");m.textContent=t;m.hidden=false;clearTimeout(msgT);msgT=setTimeout(function(){m.hidden=true;},2600);}

/* ───── 방장 쪽 규칙 ───── */
var absent={};
function seatOf(G,id){if(!G.g)return -1;for(var i=0;i<G.g.P.length;i++)if(G.g.P[i].id===id)return i;return -1;}
function reduce(G,from,a){
  var host=from===G.host,i,g=G.g;
  switch(a.t){
    case "hello":
      for(i=0;i<G.players.length;i++) if(G.players[i].id===from){ if(G.phase==="lobby"){G.players[i].name=clean(a.name);G.players[i].u=uidOk(a.u);} return true; }
      if(G.phase!=="lobby"||G.players.length>=MAXP) return false;
      G.players.push({id:from,name:clean(a.name),bot:0,u:uidOk(a.u)}); return true;
    case "leave":
      if(G.phase!=="lobby") return false;
      G.players=G.players.filter(function(p){return p.id!==from;}); return true;
    case "opts":
      if(!host||G.phase!=="lobby") return false;
      if(TON[a.to]) G.opts.to=+a.to;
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
      if(!host||G.phase!=="lobby"||G.players.length!==2) return false;
      G.gid=String(Math.floor(Date.now()/100));
      G.g=K.newMatch(G.players,{to:G.opts.to,first:+G.gid%2});
      G.phase="play"; absent={}; return true;
    case "pt":                                    /* 골: 골을 먹은 쪽(퍽을 판정하던 기기)이 알림. 같은 골은 한 번만 */
      if(G.phase!=="play"||a.gid!==G.gid||a.n!==g.pn||(a.w!==0&&a.w!==1)) return false;
      if(!host&&seatOf(G,from)<0) return false;
      K.goal(g,a.w);
      if(g.over) G.phase="over";
      return true;
    case "st":                                    /* 내 기록(가장 빠른 슛·친 수)을 방에 적음. 판이 끝나도 받음 */
      if(!G.g||a.gid!==G.gid) return false;
      i=host&&typeof a.as==="number"?a.as:seatOf(G,from);if(i<0) return false;
      var s=g.st[i],v=Math.max(0,Math.min(60,+a.v||0)),h=Math.max(0,Math.min(5000,+a.h||0));
      if(v<=s.v&&h<=s.hit) return false;
      s.v=Math.max(s.v,v);s.hit=Math.max(s.hit,h);return true;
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
  }
  return ch;
}
function uidOk(u){return typeof u==="string"&&/^[0-9a-f-]{36}$/.test(u)?u:null;}
function newRoomState(){return {v:1,host:me,code:"",pub:true,phase:"lobby",opts:{to:7},players:[{id:me,name:myName(),bot:0,u:acct?acct.uid:null}],g:null,bn:0};}

/* ───── 들어가기·나가기 ───── */
function makeRoom(){
  store("g3-name",myName());
  var r=new N.Room({game:GAME,cid:me,name:myName(),uid:function(){return acct?acct.uid:null;},reduce:reduce,tick:tick,
    onState:function(g){G=g;paint();},
    onChat:function(p){window.G3CHAT.onRoomMsg(p);},
    onError:function(m){say(m);leave();}});
  /* 실시간 쪽지(t:"rt")는 판에 넣지 않고 경기 화면이 바로 받습니다. 나머지는 원래대로 */
  var base=r._msg;r._msg=function(p){if(p&&p.t==="rt"){if(!this.closed)rtMsg(p);return;}base.call(this,p);};
  return r;
}
function stopWatch(){if(watch){watch.close();watch=null;}}
function locked(){if(window.G3PVLOCK){say("미리보기는 관리자 계정으로 로그인해야 열립니다.");return true;}return false;}
var soloLv=2;
function startSolo(lv){
  if(locked()) return;
  stopWatch();room=makeRoom();var s=newRoomState();s.pub=false;s.solo=true;s.bn=1;s.opts.to=soloTo;
  s.players.push({id:"bot1",name:BOTN[0],bot:lv||soloLv});room.solo_(s);window.G3CHAT.setRoom(null);
  room.act({t:"start"});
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
  G=null;overFor=null;sheetOpen=false;$("modal").hidden=true;rtStop();
  if(location.hash) history.replaceState(null,"",location.pathname+location.search);
  V.demo(true);myTable();
  paint();startWatch();
}
function startWatch(){
  if(NODB||watch) return;
  watch=N.watchRooms(GAME,me,function(list){
    var el=$("rooms");
    if(!list.length){el.innerHTML='<p class="dim">지금 열려 있는 방이 없습니다.</p>';return;}
    el.innerHTML=list.slice(0,12).map(function(r){var x='<button class="btn sm" data-code="'+esc(r.code)+'"><span>'+esc(r.name)+'의 방 · '+(TON[r.to]||TON[7])+'</span><span>'+(+r.n||0)+'/2 '+(r.st?"관전":"들어가기")+'</span></button>';return r.st?x:'<div class="rrow">'+x+'<button class="btn sm ghost rw" data-code="'+esc(r.code)+'" data-w="1">관전</button></div>';}).join("");
  });
}

/* ───── 그리기 ───── */
function show(id){["home","room","play","look"].forEach(function(k){$(k).hidden=k!==id;});document.body.classList.toggle("playing",id==="play");document.body.classList.toggle("looking",id==="look");}
function myPi(){if(!G||!G.g)return -1;return seatOf(G,me);}
function paint(){
  if(!G){if(window.HKPRAC&&HKPRAC.on)return;if($("look").hidden)show("home");return;}
  if(room&&room.isHost()&&!G.solo) room.advertise(G.pub&&G.phase!=="over"?{code:G.code,name:(G.players[0]||{}).name||"",n:G.players.length,to:G.opts.to,st:G.phase==="lobby"?0:1}:null);
  if(G.phase==="lobby"){show("room");paintRoom();$("modal").hidden=true;overFor=null;sheetOpen=false;rtStop();V.demo(true);myTable();return;}
  show("play");paintPlay();
}
function paintRoom(){
  var host=G.host===me,n=G.players.length;
  $("rCode").textContent=G.solo?"봇전":G.code;
  $("bCopy").hidden=!!G.solo;
  $("rPlayers").innerHTML=G.players.map(function(p,i){
    var r='<div class="p"><span class="dot" style="background:'+V.COL[i]+'"></span><span class="nm">'+(window.G3DECO?window.G3DECO.nameHTML(p.name,p.u):esc(p.name))+'</span>';
    if(p.bot){
      if(host) r+='<select data-bot="'+esc(p.id)+'">'+[1,2,3].map(function(l){return '<option value="'+l+'"'+(p.bot===l?" selected":"")+'>'+LVN[l]+'</option>';}).join("")+'</select><button class="x" data-del="'+esc(p.id)+'" aria-label="봇 빼기">×</button>';
      else r+='<small>봇 · '+LVN[p.bot]+'</small>';
    }else r+='<small>'+(p.id===G.host?"방장":"")+(p.id===me?" (나)":"")+'</small>';
    return r+'</div>';
  }).join("");
  $("rHost").hidden=!host;
  $("bBot").disabled=n>=MAXP;
  Array.prototype.forEach.call($("oTo").children,function(b){b.classList.toggle("on",+b.dataset.v===G.opts.to);});
  $("oPubL").hidden=!!G.solo;$("oPub").checked=!!G.pub;
  $("oDesc").textContent=G.opts.to+"점을 먼저 넣으면 이겨요. 골을 먹은 쪽이 퍽을 받아 다시 시작해요. 한쪽에 퍽이 "+K.HOLD+"초 넘게 머물면 상대에게 넘어가요.";
  $("rInfo").textContent=n<2?"두 명이 있어야 시작할 수 있어요. 봇을 넣어도 돼요.":host?"":"방장이 시작하기를 기다리는 중입니다.";
  $("bStart").hidden=!host;$("bStart").disabled=n!==2;
}
function nm(s){return G.g.P[s].name;}
function toast(t,cls,ms){var el=$("toast");el.textContent=t;el.className="on "+(cls||"");clearTimeout(toastT);toastT=setTimeout(function(){el.className="";},ms||1300);}
var chipKey="";
function paintPlay(){
  fetchLooks();
  var g=G.g,mine=myPi();
  rtStart();
  $("hMode").textContent=TON[g.to];
  var key=g.sc.join(":")+"|"+g.P.map(function(p){return p.name;}).join(",")+"|"+mine+"|"+(window.G3DECO?1:0);
  if(chipKey!==key){chipKey=key;
    var view=mine===1?[1,0]:[0,1];
    $("hChips").innerHTML=view.map(function(i){var p=g.P[i];return '<div class="chip'+(i===mine?" me":"")+'" style="--c:'+V.COL[i]+'"><span class="n">'+dnm(p.name,p.id)+(i===mine?" (나)":"")+'</span><b class="sc">'+g.sc[i]+'</b></div>';}).join('<span class="vs">:</span>');
  }
  if(G.phase==="over"&&overFor!==G.gid){overFor=G.gid;setTimeout(function(){if(G&&G.phase==="over"&&overFor===G.gid){openSheet(true);srvPractice();}},1400);SND.sfx("over");sendStats(true);}
  else if(sheetOpen) openSheet(G.phase==="over");
  srvSync();
}
function sheetHTML(){
  var g=G.g,mine=myPi();
  return '<div class="sheetwrap"><table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>골</th><th>가장 빠른 슛</th><th>친 수</th></tr></thead><tbody>'+K.ranking(g).map(function(r){
    var t=g.st[r.s],p=g.P[r.s];
    return '<tr'+(r.s===mine?' class="me"':'')+'><td class="num">'+r.rank+'</td><td class="nm"><span style="color:'+V.COL[r.s]+'">●</span> '+dnm(p.name,p.id,1)+'</td><td class="big">'+g.sc[r.s]+'</td><td class="num">'+t.v+'km/h</td><td class="num">'+t.hit+'</td></tr>';
  }).join("")+'</tbody></table></div>';
}
function openSheet(final){
  sheetOpen=true;
  var g=G.g,w=g.over?[nm(g.win)]:K.ranking(g).filter(function(r){return r.rank===1;}).map(function(r){return nm(r.s);});
  $("mTitle").textContent=final?"결과 · 1등 "+w.join(", "):"점수표";
  $("mBody").innerHTML=sheetHTML();
  var b="";
  if(final){
    b+=G.host===me?'<button class="btn pri" id="mAgain">한 판 더</button>':'<p class="dim" style="flex:1 1 100%">방장이 다시 시작하기를 기다리는 중입니다.</p>';
    b+='<button class="btn ghost" id="mLeave">나가기</button><button class="btn ghost" id="mClose">판 보기</button>';
  }else b='<button class="btn" id="mClose">닫기</button>';
  $("mBtns").innerHTML=b;$("modal").hidden=false;
}

/* ───── 실시간 경기 ───── */
var R=null;   /* 지금 경기 화면 상태 */
function rtStart(){
  var g=G.g;
  if(R&&R.gid===G.gid){rtG();return;}
  rtStop();
  var mine=myPi();
  R={gid:G.gid,pn:-1,P:K.puck(g.serve),M:[K.mallet(0),K.mallet(1)],tgt:null,sd:g.serve,hold:0,kick:0,wait:true,
     rem:[[],[]],last:[0,0],sentAt:0,mem:[{},{}],lat:.07,rtt:[],ptN:-1,ptAt:0,my:[{v:0,h:0},{v:0,h:0}],stSent:["",""],off:{x:0,y:0},lastHit:-9,lastWall:0,
     seen:{},showP:{x:0,y:0}};
  R.tgt=R.M[mine<0?0:mine];R.tgt={x:R.M[mine<0?0:mine].x,y:R.M[mine<0?0:mine].y};
  V.demo(false);V.idle=false;V.setSeat(mine===1?1:0);myTable();malletLooks();
  rtG();
  $("fHint").hidden=mine<0;
  setTimeout(function(){$("fHint").hidden=true;},6000);
}
function rtStop(){R=null;V.idle=true;}
/* 판(G)이 바뀌었을 때: 골이 나면 퍽을 서브 자리로 */
function rtG(){
  var g=G.g;
  if(R.pn!==g.pn){
    var first=R.pn<0;R.pn=g.pn;R.P=K.puck(g.serve);R.sd=g.serve;R.hold=0;R.kick=performance.now()+(first?1600:KICK_MS);R.wait=true;R.gw=false;R.off={x:0,y:0};
    if(!first&&g.log.length){var w=g.log[g.log.length-1],mine=myPi();V.goal(1-w);SND.sfx(w===mine?"hgoal":mine<0?"hgoal":"hlose");toast(mine<0?nm(w)+" 골!":w===mine?"골!":"먹혔어요",w===mine?"good":mine<0?"":"bad");}
    else if(first){toast("준비…","",1200);}
  }
  if(g.over){R.wait=true;R.kick=Infinity;}
}
function present(id){return !room||room.solo||!!(room.present&&room.present[id]);}
/* 이 자리를 내 기기가 움직이나: 내 자리, 또는 방장이 맡는 봇·자리 비운 사람 */
var goneAt={};
function ctrl(s){
  if(!G||!G.g) return false;
  var p=G.g.P[s];if(p.id===me) return true;
  if(!room||!room.isHost()) return false;
  if(p.bot) return true;
  if(present(p.id)){delete goneAt[p.id];return false;}
  if(!goneAt[p.id])goneAt[p.id]=Date.now();
  return Date.now()-goneAt[p.id]>3000;
}
function isAuto(s){var p=G.g.P[s];return !p.bot&&p.id!==me&&goneAt[p.id]&&Date.now()-goneAt[p.id]>3000;}
function rtSend(o){if(room&&!room.solo&&room.ready)room.send(o);}
function rtMsg(p){
  if(!R||!G||p.g!==R.gid) return;
  if(p.k==="pi"){if(p.to===me||!p.to)rtSend({t:"rt",g:R.gid,k:"po",a:p.a,to:p.f});return;}
  if(p.k==="po"){if(p.to===me){var rt=performance.now()-p.a;if(rt>0&&rt<3000){R.rtt.push(rt);if(R.rtt.length>8)R.rtt.shift();var a=R.rtt.slice().sort(function(x,y){return x-y;});R.lat=Math.max(.02,Math.min(.25,a[Math.floor(a.length/2)]/2000));}}return;}
  var s=p.s;if(s!==0&&s!==1||ctrl(s)) return;
  if(p.m){var q=R.rem[s];q.push({t:performance.now(),x:+p.m[0],y:+p.m[1]});if(q.length>8)q.shift();}
  if(p.p&&p.n===R.pn&&(performance.now()>=R.kick-50||R.gw)){
    var mineOwn=ctrlSide(K.side(R.P,R.sd));
    if(p.f||!mineOwn){
      /* 받은 퍽을 오는 데 걸린 시간만큼 앞으로 보낸 뒤 맞춤(보이는 자리는 부드럽게 따라감) */
      var np={x:+p.p[0],y:+p.p[1],vx:+p.p[2],vy:+p.p[3]};
      if(!isFinite(np.x+np.y+np.vx+np.vy)) return;
      K.step(np,R.lat,null,null);
      R.off.x+=R.P.x-np.x;R.off.y+=R.P.y-np.y;
      if(Math.abs(R.off.x)>.4||Math.abs(R.off.y)>.4)R.off={x:0,y:0};
      R.P=np;R.sd=K.side(np,s);R.hold=p.h?0:R.hold;R.wait=false;
      if(R.gw){R.gw=false;R.kick=0;}
      if(p.h&&performance.now()-R.lastHit>120){R.lastHit=performance.now();V.hit(np.x,np.y,V.COL[s]);SND.sfx("hhit");}
    }
  }
}
function ctrlSide(sd){return ctrl(sd);}
/* 상대 말렛: 받은 자리 사이를 100ms 늦게 이어 그림. 부딪힘 계산에는 가장 최근 값 + 속도 */
function remMallet(s,now){
  var q=R.rem[s],m=R.M[s];if(!q.length) return;
  var t=now-100,a=q[0],b=q[q.length-1],i;
  for(i=0;i<q.length-1;i++)if(q[i].t<=t&&q[i+1].t>=t){a=q[i];b=q[i+1];break;}
  var k=b.t>a.t?Math.max(0,Math.min(1,(t-a.t)/(b.t-a.t))):1,x=a.x+(b.x-a.x)*k,y=a.y+(b.y-a.y)*k;
  var L=q[q.length-1],P=q.length>1?q[q.length-2]:L,dt=Math.max(.016,(L.t-P.t)/1000);
  m.vx=(L.x-P.x)/dt;m.vy=(L.y-P.y)/dt;var sp=Math.hypot(m.vx,m.vy);if(sp>K.MV){m.vx*=K.MV/sp;m.vy*=K.MV/sp;}
  m.x=x;m.y=y;K.clampM(m,s);
}
function rtFrame(dt,now){
  if(!R||!G||!G.g||G.phase==="lobby") return false;
  var g=G.g,mine=myPi(),s,pl=G.phase==="play",i;
  dt=Math.min(dt,.04);
  /* 말렛 움직이기(움직이기 전 자리를 적어 두고 퍽 계산에서 그 사이를 잘게 나눔) */
  for(s=0;s<2;s++){R.M[s].ox=R.M[s].x;R.M[s].oy=R.M[s].y;}
  for(s=0;s<2;s++){
    if(ctrl(s)){
      if(s===mine) K.moveM(R.M[s],R.tgt.x,R.tgt.y,dt,s);
      else{var o=K.bot(g.P[s].bot||2,s,R.P,R.M[s],R.mem[s],now);K.moveM(R.M[s],o.x,o.y,dt,s,o.v);}
    }else remMallet(s,now);
  }
  /* 퍽을 움직이지 않는 동안(서브 준비·골 뒤)에도 말렛이 퍽을 덮지 않게 */
  if(!(pl&&now>=R.kick)) for(s=0;s<2;s++) K.sep(R.M[s],s,R.P);
  /* 퍽 */
  if(pl&&now>=R.kick){
    if(R.wait){R.wait=false;if(R.pn===0)toast("시작!","good",900);}
    var who=K.side(R.P,R.sd),own=ctrl(who),hitBy=-1,before=R.sd;
    var r=K.step(R.P,dt,R.M,[1,1],function(k,a,b){
      if(k==="hit"){hitBy=a;}
      else if(k==="wall"&&a>.6&&now-R.lastWall>60){R.lastWall=now;SND.sfx("hwall");}
    });
    var ns=K.side(R.P,R.sd);
    if(hitBy>=0&&now-R.lastHit>70){
      R.lastHit=now;V.hit(R.P.x,R.P.y,V.COL[hitBy]);SND.sfx("hhit");
      if(ctrl(hitBy)){var my=R.my[hitBy],v=K.kmh(K.speed(R.P));my.h++;if(v>my.v)my.v=v;R.hold=0;sendNow(hitBy,1);}
    }
    if(ns!==R.sd){R.sd=ns;R.hold=0;if(own)sendNow(before,0,true);}   /* 넘겨줄 때 마지막 값을 꼭 보냄 */
    else R.hold+=dt;
    if(r>=0){
      /* 골. 퍽을 판정하던 쪽(골을 먹은 쪽)만 알림 */
      var pn0=R.pn;R.P.vx=R.P.vy=0;R.wait=true;R.kick=Infinity;
      if(ctrl(1-r)) sendPt(r); else R.gw=true;   /* 내 판정이 아니면 판정하는 쪽의 값이 오면 다시 이어 감 */
      if(R.pn!==pn0) return true;                /* 방장 기기면 바로 다음 골로 넘어감 */
    }else if(R.hold>K.HOLD&&ctrl(R.sd)){
      var to=1-R.sd;R.P=K.puck(to);R.sd=to;R.hold=0;sendNow(1-to,0,true);
      if(mine>=0)toast(to===mine?"퍽이 넘어왔어요":"오래 머물러 상대에게 넘어가요","",1200);
    }
  }else if(pl&&R.ptN===R.pn&&now-R.ptAt>1500) sendPt(R.ptW);   /* 골 알림이 안 닿았으면 다시 */
  /* 보내기 */
  if(now-R.sentAt>=SEND_MS){R.sentAt=now;for(s=0;s<2;s++)if(ctrl(s))sendNow(s,0);if((R.pi||0)<now-1000){R.pi=now;var to=null;g.P.forEach(function(p){if(p.id!==me&&!p.bot)to=p.id;});if(mine>=0&&to)rtSend({t:"rt",g:R.gid,k:"pi",a:now,f:me,to:to});}}
  if(now-(R.stAt||0)>4000){R.stAt=now;sendStats(false);}
  /* 보이는 자리 */
  var f=Math.exp(-dt*10);R.off.x*=f;R.off.y*=f;
  R.showP.x=R.P.x+R.off.x;R.showP.y=R.P.y+R.off.y;R.showP.show=!(R.wait&&R.kick===Infinity&&pl);
  V.show({p:R.showP,m:R.M});
  hint(now);
  return true;
}
function sendNow(s,h,force){
  var o={t:"rt",g:R.gid,s:s,m:[+R.M[s].x.toFixed(4),+R.M[s].y.toFixed(4)],n:R.pn};
  var who=K.side(R.P,R.sd);
  if(h||force||(ctrl(who)&&who===s&&!R.wait)){o.p=[+R.P.x.toFixed(4),+R.P.y.toFixed(4),+R.P.vx.toFixed(3),+R.P.vy.toFixed(3)];if(h||force)o.f=1;if(h)o.h=1;}
  rtSend(o);
}
function sendPt(w){
  R.ptN=R.pn;R.ptW=w;R.ptAt=performance.now();
  if(room) room.act({t:"pt",gid:R.gid,n:R.pn,w:w});
}
/* 내가 맡은 자리(내 자리, 방장이면 봇)의 기록을 방에 적음 */
function sendStats(force){
  if(!R||!room||!G||!G.g) return;
  for(var s=0;s<2;s++){if(!ctrl(s))continue;var m=R.my[s],k=m.v+":"+m.h;if(!force&&k===R.stSent[s])continue;if(!m.h&&!force)continue;R.stSent[s]=k;
    var a={t:"st",gid:G.gid,v:m.v,h:m.h};if(G.g.P[s].id!==me)a.as=s;room.act(a);}
}
var hintK="";
function hint(now){
  var g=G.g,mine=myPi(),t;
  if(G.phase==="over") t=g.win===mine?"이겼어요!":mine<0?nm(g.win)+" 승리":"졌어요";
  else if(now<R.kick&&R.kick!==Infinity) t=(g.serve===mine?"내 퍽":mine<0?nm(g.serve)+"의 퍽":"상대 퍽")+" · "+Math.ceil((R.kick-now)/1000);
  else if(mine<0) t="관전 중";
  else{var ab=[0,1].filter(function(s){return isAuto(s);});t=ab.length?nm(ab[0])+" 연결이 끊겨 자동으로 칩니다":R.sd===mine&&R.hold>K.HOLD-3?"서둘러요! "+Math.ceil(K.HOLD-R.hold)+"초":"";}
  if(t!==hintK){hintK=t;$("fTurn").textContent=t;}
}
V.tick=rtFrame;
V.onPoint=function(x,y,type){
  if(!R||!G||!G.g) return;var mine=myPi();if(mine<0) return;
  if(mine===1){/* 판 좌표 그대로 */}
  R.tgt={x:x,y:y};
};
function malletLooks(){if(!G||!G.g)return;for(var i=0;i<2;i++)V.setMallet(i,(lookOf(i)||{}).mallet||"classic");}

/* ───── 서버 전적 ─────
   사람끼리(로그인한 사람 2명) 한 판: 시작할 때 자리를 잡고(g3h_open), 끝나면 각자 결과를 알립니다(g3h_report).
   알린 결과가 서로 맞을 때만 서버가 기록합니다(g3h_close). 서버 기능이 없거나 안 되면 기록만 안 남습니다. */
var SRV=!NODB&&(((N.NS==="live"||(N.PV&&N.NS==="pv"))&&!/^zz/i.test(me))||(Q.has("srv")&&!N.PV)),sv=null,pracFor=null;
function rpc(n,a){return N.sb().then(function(c){return c.rpc(n,a);}).then(function(r){if(r.error)throw r.error;return r.data;});}
function scid(x){return String(x||me).toLowerCase().replace(/[^a-z0-9]/g,"").slice(0,40);}
function humans(g){var n=0;for(var i=0;i<g.P.length;i++)if(!g.P[i].bot)n++;return n;}
/* 모두의 기기에서 똑같이 나오는 결과: {자리: {r 등수, p 넣은 골, a 먹은 골, v 가장 빠른 슛, c 3점 넘게 지다가 이김}} */
function resultOf(g){var o={};K.ranking(g).forEach(function(r){var p=g.P[r.s],t=g.st[r.s];o[scid(p.id)]={r:r.rank,p:g.sc[r.s],a:g.sc[1-r.s],v:Math.min(60,t.v),c:r.rank===1&&t.down>=3?1:0};});return o;}
function srvSync(){
  if(!SRV||!G||!G.g||G.solo) return;
  var g=G.g,mine=myPi(); if(mine<0||humans(g)<2||scid().length<8) return;
  var key=G.code+":"+G.gid,s=sv;
  if(!s||s.key!==key){
    s=sv={key:key,secret:null,dead:false,done:false};
    rpc("g3h_open",{p_key:key,p_cid:scid(),p_mode:g.mode}).then(function(d){if(d&&d.secret){s.secret=d.secret;if(G&&G.g)srvSync();}else s.dead=true;},function(){s.dead=true;});
    return;
  }
  if(G.phase==="over"&&s.secret&&!s.dead&&!s.done){s.done=true;
    /* 서로의 기록(가장 빠른 슛)이 방에 다 적힐 때까지 조금 기다렸다 알림 */
    setTimeout(function(){if(!G||!G.g||G.code+":"+G.gid!==s.key){s.done=false;return;}rpc("g3h_report",{p_key:s.key,p_cid:scid(),p_secret:s.secret,p_res:resultOf(G.g)}).then(function(){srvClose(s,0);},function(){});},2500);}
}
function srvClose(s,n){
  rpc("g3h_close",{p_key:s.key,p_cid:scid(),p_secret:s.secret}).then(function(r){
    if(r&&r.wait&&n<30) setTimeout(function(){srvClose(s,n+1);},4000); else srvAfter(r&&r.saved>0);
  },function(){if(n<6)setTimeout(function(){srvClose(s,n+1);},5000);});
}
function srvQuit(){var s=sv;if(s&&s.secret&&!s.done&&G&&G.phase==="play"&&s.key===G.code+":"+G.gid){s.done=true;rpc("g3h_report",{p_key:s.key,p_cid:scid(),p_secret:s.secret,p_res:null}).then(null,function(){});}}
function srvPractice(){
  if(!SRV||!acct||!G||!G.g||pracFor===G.gid) return;
  var g=G.g,mine=myPi(); if(mine<0||humans(g)!==1) return;
  pracFor=G.gid;
  var b=g.P[1-mine].bot||2,r=K.ranking(g).filter(function(x){return x.s===mine;})[0],t=g.st[mine];
  rpc("g3_practice_add",{p_game:GAME,p_mode:g.mode,p_key:(G.code||"solo")+"-"+G.gid,p_level:b===1?"easy":b===3?"hard":"normal",
    p_bots:1,p_rank:r.rank,p_score:g.sc[mine],p_stat:{g:g.sc[mine],a:g.sc[1-mine],v:Math.min(60,t.v),c:r.rank===1&&t.down>=3?1:0}}).then(function(){srvAfter(true);},function(){});
}
function srvAfter(saved){
  if(!acct||!saved) return;
  rpc("g3h_claim",{}).then(function(a){
    if(a&&a.length) say("업적 달성: "+a.map(function(x){return x.name+" (+"+x.points+"P)";}).join(", "));
    return rpc("claim_level_rewards",{});
  }).then(function(l){if(l&&l.length) setTimeout(function(){say("레벨 보상: "+l.map(function(x){return x.name;}).join(", "));},2800);},function(){});
}

/* ───── 순위 · 전적 · 업적 화면 ───── */
var recTab="rank",recPer="week";
var PERN={day:"오늘",week:"이번 주",month:"이번 달",all:"전체"};
function recOpen(){
  sheetOpen=false;$("mTitle").textContent=GNAME+" 기록";
  $("mBody").innerHTML='<div class="seg" id="recTabs">'+[["rank","순위"],["hist","내 전적"],["ach","업적"]].map(function(t){return '<button data-tab="'+t[0]+'"'+(recTab===t[0]?' class="on"':'')+'>'+t[1]+'</button>';}).join("")+'</div>'+
    '<div class="seg" id="recPer" style="margin-top:6px"'+(recTab==="rank"?"":" hidden")+'>'+Object.keys(PERN).map(function(k){return '<button data-per="'+k+'"'+(recPer===k?' class="on"':'')+'>'+PERN[k]+'</button>';}).join("")+'</div><div id="recBox" class="sheetwrap" style="margin-top:8px;min-height:120px"><p class="dim">불러오는 중…</p></div>';
  $("mBtns").innerHTML='<button class="btn" id="mClose">닫기</button>';$("modal").hidden=false;
  var tab=recTab,per=recPer,box=$("recBox");
  function put(h){if(recTab===tab&&recPer===per&&$("recBox")===box)box.innerHTML=h;}
  function none(t){put('<p class="dim">'+t+'</p>');}
  function fail(){none("기록을 불러오지 못했습니다. (서버 준비 중이거나 인터넷 문제)");}
  if(NODB){none("서버를 쓰지 않는 시험 주소입니다.");return;}
  if(tab==="hist"&&!acct){none("로그인하면 내 전적이 남습니다.");return;}
  if(tab==="rank") rpc("g3_rank_board",{p_game:GAME,p_period:per,p_friends:false}).then(dprep).then(function(a){
    if(!a||!a.length) return none("아직 기록이 없습니다. 사람끼리 한 판(로그인한 사람 2명)이 순위에 들어갑니다.");
    put('<table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>이긴 판</th><th>판 수</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm">'+rkn(r)+'</td><td class="big">'+r.wins+'</td><td class="num">'+r.games+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else if(tab==="hist") rpc("g3_my_history",{p_game:GAME,p_limit:30}).then(function(a){
    if(!a||!a.length) return none("아직 전적이 없습니다.");
    var BL={"bot:easy":"봇전 쉬움","bot:normal":"봇전 보통","bot:hard":"봇전 어려움",match:"대전"};
    put('<table class="sheet"><thead><tr><th>날짜</th><th>종류</th><th>결과</th><th>점수</th><th>빠른 슛</th></tr></thead><tbody>'+a.map(function(r){
      var d=new Date(r.at),st=r.stat||{};
      return '<tr><td class="num">'+(d.getMonth()+1)+"/"+d.getDate()+'</td><td>'+(BL[r.kind]||"")+'</td><td>'+(+r.rank===1?"승":"패")+'</td><td class="big">'+(+st.g||+r.score||0)+':'+(+st.a||0)+'</td><td class="num">'+(+st.v||0)+'km/h</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else N.sb().then(function(c){
    return Promise.all([c.from("achievements").select("id,name,descr,hidden,points,sort").eq("game",GAME).order("sort"),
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

/* ───── 꾸미기: 탁자는 내 화면에만, 말렛은 모두에게 보입니다 ───── */
var CAT={table:{kind:"hboard",list:[["classic","기본 탁자"],["ice","얼음 링크"],["wood","나무 탁자"],["candy","사탕 탁자"],["neon","네온 오락실"],["space","별빛 탁자"]]},
  mallet:{kind:"hmallet",list:[["classic","기본 말렛"],["glass","유리"],["wood","나무"],["neon","네온"],["chrome","크롬"],["star","별밤"],["gold","황금"]]}};
var ACHN={hk_goal100:"업적 ‘골 백 개’",hk_wins_10:"업적 ‘링크의 주인’"};
var SLOT={hboard:"table",hmallet:"mallet"},BASEL={table:"classic",mallet:"classic"};
function known(tab,k){return CAT[tab].list.some(function(x){return x[0]===k;});}
var LK={},SHOP={tab:"table",sel:{},by:{},owned:{},eq:Object.assign({},BASEL),bal:null,busy:false,arm:null};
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
  rpc("g3_looks",{ids:ids}).then(function(rows){ids.forEach(function(u){LK[u]={};});rowsToLooks(rows);if(G&&G.g)malletLooks();},function(){ids.forEach(function(u){delete LKQ[u];});});
}
function myLookLoad(){
  if(NODB||!acct) return Promise.resolve();
  return G3LOAD.wait(rpc("g3_looks",{ids:[acct.uid]}),5000).then(function(rows){LK[acct.uid]={};rowsToLooks(rows);SHOP.eq=Object.assign({},BASEL,LK[acct.uid]);},function(){});
}
function shopLoad(){
  if(NODB) return Promise.resolve();
  return N.sb().then(function(c){
    var jobs=[c.from("items").select("id,kind,name,price,data").in("kind",["hboard","hmallet"])];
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
function myTable(){V.setTable(SHOP.eq.table);}
function lookNow(){V.setTable(SHOP.sel.table);V.setMallet(0,SHOP.sel.mallet);V.setMallet(1,SHOP.sel.mallet);}
function swatch(t,k){
  if(t==="table"){var a=V.TABLES[k];return "linear-gradient("+a.ln+","+a.ln+") center/100% 3px no-repeat,radial-gradient(circle at 50% 50%,transparent 26%,"+a.ln+" 27% 30%,transparent 31%),"+a.top;}
  var b=V.MALLETS[k],c=b.tint||V.COL[0];return "radial-gradient(circle at 35% 30%,#fff"+(b.rough<.3?"c":"6")+",transparent "+(b.rough<.3?"30%":"14%")+"),radial-gradient(circle,"+c+" 40%,"+V.COL[0]+" 42% 52%,"+c+" 54%)";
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
function lookOpen(){
  if(locked()||!V.ready())return;
  SHOP.sel=Object.assign({},SHOP.eq);SHOP.arm=null;
  show("look");lookPaint();V.setPad(56,$("look").querySelector(".lkSheet").offsetHeight+8);lookNow();
  shopLoad().then(function(){if(!$("look").hidden)lookPaint();});
}
function lookClose(){V.setMallet(0,"classic");V.setMallet(1,"classic");myTable();show("home");fitPad();}

/* ───── 소리 ───── */
function sndLabel(){var t=SND.label();$("bSnd").textContent=t;$("bSnd0").textContent=t;}
/* ───── 버튼 ───── */
function on(id,ev,f){$(id).addEventListener(ev,f);}
function soloOpen(){
  if(locked()) return;
  sheetOpen=false;$("mTitle").textContent="혼자 하기";
  $("mBody").innerHTML='<h2>봇 수준</h2><div class="seg" id="sLv">'+[1,2,3].map(function(l){return '<button data-lv="'+l+'"'+(soloLv===l?' class="on"':'')+'>'+LVN[l]+'</button>';}).join("")+'</div><h2>몇 점 먼저</h2><div class="seg" id="sTo">'+[5,7,11].map(function(l){return '<button data-to="'+l+'"'+(soloTo===l?' class="on"':'')+'>'+l+'점</button>';}).join("")+'</div>';
  $("mBtns").innerHTML='<button class="btn pri" id="mSolo">시작</button><button class="btn ghost" id="mClose">닫기</button>';$("modal").hidden=false;
}
var soloTo=7;
on("bSolo","click",soloOpen);on("bMake","click",startRoom);
on("bJoin","click",function(){joinRoom($("code").value);});
on("rooms","click",function(e){var b=e.target.closest("[data-code]");if(b){if(b.dataset.w==="1")N.wantWatch=1;joinRoom(b.dataset.code);}});
on("bLeave","click",leave);
on("bQuit","click",function(){if(window.HKPRAC&&HKPRAC.on){HKPRAC.quit();return;}if(G&&G.phase==="play"&&myPi()>=0&&!confirm("판에서 나갈까요?"))return;leave();});
on("bStart","click",function(){if(room)room.act({t:"start"});});
on("bBot","click",function(){room.act({t:"bot+"});});
on("rPlayers","click",function(e){var b=e.target.closest("[data-del]");if(b)room.act({t:"bot-",id:b.dataset.del});});
on("rPlayers","change",function(e){var s=e.target.closest("[data-bot]");if(s)room.act({t:"botlv",id:s.dataset.bot,lv:+s.value});});
on("oTo","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",to:+b.dataset.v});});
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
  var b=e.target.closest("[data-tab],[data-per],[data-lv],[data-to]");if(!b)return;
  if(b.dataset.lv){soloLv=+b.dataset.lv;soloOpen();return;}
  if(b.dataset.to){soloTo=+b.dataset.to;soloOpen();return;}
  if(b.dataset.tab)recTab=b.dataset.tab;else recPer=b.dataset.per;recOpen();
});
on("bSheet","click",function(){if(G&&G.g)openSheet(G.phase==="over");});
on("mBtns","click",function(e){
  var id=e.target.id;
  if(id==="mClose"){sheetOpen=false;$("modal").hidden=true;}
  else if(id==="mAgain"){room.act({t:"again"});if(G&&G.solo)setTimeout(function(){if(room&&G&&G.phase==="lobby")room.act({t:"start"});},50);}
  else if(id==="mLeave"){leave();}
  else if(id==="mSolo"){$("modal").hidden=true;startSolo(soloLv);}
});
function sndNext(){SND.setMode(SND.mode()+1);sndLabel();SND.sfx("click");}
on("bSnd","click",sndNext);on("bSnd0","click",sndNext);
on("nick","change",function(){store("g3-name",myName());});
/* 키보드(PC): 화살표·WASD 로도 움직임 */
var keys={};
window.addEventListener("keydown",function(e){if(/INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||""))return;keys[e.code]=1;});
window.addEventListener("keyup",function(e){delete keys[e.code];});
setInterval(function(){
  if(!R||!G||!G.g||$("play").hidden) return;var mine=myPi();if(mine<0) return;
  var dx=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0),dy=(keys.ArrowUp||keys.KeyW?1:0)-(keys.ArrowDown||keys.KeyS?1:0);
  if(!dx&&!dy) return;if(mine===1){dx=-dx;dy=-dy;}
  var m=R.M[mine];R.tgt={x:m.x+dx*.12,y:m.y+dy*.12};
},16);

/* ───── 시작 ───── */
$("nick").value=clean(Q.get("name")||store("g3-name")||("손님"+Math.floor(100+Math.random()*900)));
function fitPad(){if(!$("look").hidden)return;var pl=!$("play").hidden,h=pl?$("hud").getBoundingClientRect().height+4:16,f=pl?$("foot").getBoundingClientRect().height:8;V.setPad(Math.round(h),Math.round(f));}
window.G3CHAT.init({cid:me,name:myName,say:say});
N.account().then(function(a){if(!a)return;acct=a;if(room&&G&&G.phase==="lobby")room.act({t:"hello",name:clean(a.name),u:a.uid});myLookLoad().then(function(){if($("look").hidden)myTable();});$("nick").value=clean(a.name);$("nick").disabled=true;$("nick").title="로그인한 계정의 별명입니다";});
SND.play(GAME);sndLabel();
V.init($("cv")).then(function(){fitPad();myTable();paint();if(Q.has("look")&&!location.hash&&!G)N.account().then(function(){setTimeout(function(){if(!G&&$("look").hidden)lookOpen();},50);});},function(){say("3D 도구를 받지 못했습니다. 인터넷을 확인하고 새로고침해 주세요.");});
window.addEventListener("resize",function(){setTimeout(fitPad,50);});
new MutationObserver(function(){fitPad();}).observe($("play"),{attributes:true,attributeFilter:["hidden"]});
/* 연습·도전(prac.js): 방 없이 혼자 하는 화면. 탁자·말렛은 내가 장착한 것 */
if(window.HKPRAC) HKPRAC.init({store:store,toast:toast,locked:locked,busy:function(){return !!G||!!room;},sfx:function(k){SND.sfx(k);},
  start:function(){V.demo(false);V.idle=false;V.setSeat(0);myTable();V.setMallet(0,SHOP.eq.mallet||"classic");V.setMallet(1,"classic");$("bSheet").hidden=true;show("play");$("fHint").hidden=false;setTimeout(function(){$("fHint").hidden=true;},6000);},
  end:function(){$("bSheet").hidden=false;$("fTurn").textContent="";chipKey="";V.setMallet(0,"classic");V.idle=true;V.demo(true);myTable();show("home");}});
if(Q.has("debug")) window.__g3={state:function(){return G;},room:function(){return room;},rt:function(){return R;},srv:function(){return sv;},me:me,point:function(x,y){V.onPoint(x,y,"mouse");}};
var h0=location.hash.replace("#","");
if(h0.length===5&&!NODB&&window.G3PVLOCK){window.addEventListener("g3pvopen",function(){if(!room)joinRoom(h0);});startWatch();}
else if(h0.length===5&&!NODB) joinRoom(h0); else startWatch();
window.addEventListener("g3deco",function(){chipKey="";try{paint();}catch(e){}});
})();
