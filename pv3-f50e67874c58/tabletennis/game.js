/* 탁구: 방(대기실·점수)과 실시간 경기 연결. 물리·심판·봇은 engine.js, 3D 는 view.js
   ── 실시간 방식 ──
   점수·판의 시작과 끝은 방(G)으로 주고받고(방장이 정함), 친 공과 라켓 자리는 방 채널로 따로 보냅니다(판에는 안 넣음).
   공을 친 사람은 "친 순간의 공"만 보내고, 그 공을 받는 쪽 기기가 받아치기와 점수를 판정합니다.
   그래서 내 라켓으로 받는 느낌은 늘 바로 옵니다. 봇과 자리를 비운 사람은 방장 기기가 맡습니다. */
(function(){
"use strict";
var K=window.TT,N=window.G3NET,Q=N.Q,me=N.cid(),V=window.TV;
var GAME="tabletennis",GNAME="탁구",MAXP=2,BOTN=["봇 똑딱","봇 회오리","봇 땀방울","봇 깃털"];
var LVN={1:"쉬움",2:"보통",3:"어려움"},TON={7:"7점 게임",11:"11점 게임"},BON={1:"한 게임",3:"3게임 중 2승"};
var NODB=Q.has("nodb"),SEND_MS=50;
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
      if(BON[a.bo]) G.opts.bo=+a.bo;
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
      G.g=K.newMatch(G.players,{to:G.opts.to,bo:G.opts.bo,first:+G.gid%2});
      G.phase="play"; absent={}; return true;
    case "pt":                                    /* 한 점: 친 공을 받던 쪽 기기가 알림. 같은 점은 한 번만 */
      if(G.phase!=="play"||a.gid!==G.gid||a.n!==g.pn||(a.w!==0&&a.w!==1)) return false;
      if(!host&&seatOf(G,from)<0) return false;
      K.point(g,a.w,+a.r||0,{net:1,out:1,own:1,fault:1,double:1,miss:1}[a.why]?a.why:"");
      if(g.over) G.phase="over";
      return true;
    case "st":                                    /* 내 기록(스매시·친 수)을 방에 적음. 판이 끝나도 받음 */
      if(!G.g||a.gid!==G.gid) return false;
      i=host&&typeof a.as==="number"?a.as:seatOf(G,from);if(i<0) return false;
      var s=g.st[i],sm=Math.max(0,Math.min(500,+a.sm||0)),h=Math.max(0,Math.min(5000,+a.h||0));
      if(sm<=s.sm&&h<=s.hit) return false;
      s.sm=Math.max(s.sm,sm);s.hit=Math.max(s.hit,h);return true;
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
function newRoomState(){return {v:1,host:me,code:"",pub:true,phase:"lobby",opts:{to:11,bo:1},players:[{id:me,name:myName(),bot:0,u:acct?acct.uid:null}],g:null,bn:0};}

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
  stopWatch();room=makeRoom();var s=newRoomState();s.pub=false;s.solo=true;s.bn=1;s.opts.to=soloTo;s.opts.bo=soloBo;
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
  pxStop();srvQuit();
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
    el.innerHTML=list.slice(0,12).map(function(r){var x='<button class="btn sm" data-code="'+esc(r.code)+'"><span>'+esc(r.name)+'의 방 · '+(TON[r.to]||TON[11])+(r.bo===3?" · 3게임":"")+'</span><span>'+(+r.n||0)+'/2 '+(r.st?"관전":"들어가기")+'</span></button>';return r.st?x:'<div class="rrow">'+x+'<button class="btn sm ghost rw" data-code="'+esc(r.code)+'" data-w="1">관전</button></div>';}).join("");
  });
}

/* ───── 그리기 ───── */
function show(id){["home","room","play","look"].forEach(function(k){$(k).hidden=k!==id;});document.body.classList.toggle("playing",id==="play");document.body.classList.toggle("looking",id==="look");}
function myPi(){if(!G||!G.g)return -1;return seatOf(G,me);}
function paint(){
  if(!G){if(PX){show("play");return;}if($("look").hidden)show("home");return;}
  if(room&&room.isHost()&&!G.solo) room.advertise(G.pub&&G.phase!=="over"?{code:G.code,name:(G.players[0]||{}).name||"",n:G.players.length,to:G.opts.to,bo:G.opts.bo,st:G.phase==="lobby"?0:1}:null);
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
  Array.prototype.forEach.call($("oBo").children,function(b){b.classList.toggle("on",+b.dataset.v===G.opts.bo);});
  $("oPubL").hidden=!!G.solo;$("oPub").checked=!!G.pub;
  $("oDesc").textContent=G.opts.to+"점을 먼저 내면 한 게임을 이겨요("+(G.opts.to-1)+":"+(G.opts.to-1)+"이면 2점 차가 날 때까지). "+(G.opts.bo===3?"두 게임을 먼저 이기면 승리. ":"")+"서브는 2점마다 바뀌어요.";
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
  $("hMode").textContent=(g.to+"점")+(g.bo===3?" · "+g.gn+"게임":"");
  var key=g.sc.join(":")+"|"+g.gs.join(":")+"|"+g.srv+"|"+g.P.map(function(p){return p.name;}).join(",")+"|"+mine+"|"+(window.G3DECO?1:0);
  if(V.score)V.score(g.sc[0],g.sc[1],g.gs[0],g.gs[1]);
  if(chipKey!==key){chipKey=key;
    var view=mine===1?[1,0]:[0,1];
    $("hChips").innerHTML=view.map(function(i){var p=g.P[i];return '<div class="chip'+(i===mine?" me":"")+'" style="--c:'+V.COL[i]+'"><span class="n">'+dnm(p.name,p.id)+(i===mine?" (나)":"")+'</span>'+(g.bo===3?'<small class="gs">'+g.gs[i]+'게임</small>':"")+(g.srv===i&&!g.over?'<i class="sv" title="서브"></i>':"")+'<b class="sc">'+g.sc[i]+'</b></div>';}).join('<span class="vs">:</span>');
  }
  if(G.phase==="over"&&overFor!==G.gid){overFor=G.gid;setTimeout(function(){if(G&&G.phase==="over"&&overFor===G.gid){openSheet(true);srvPractice();}},1400);SND.sfx("over");sendStats(true);}
  else if(sheetOpen) openSheet(G.phase==="over");
  srvSync();
}
function sheetHTML(){
  var g=G.g,mine=myPi();
  return '<div class="sheetwrap"><table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>게임</th><th>얻은 점수</th><th>서브 에이스</th><th>스매시</th></tr></thead><tbody>'+K.ranking(g).map(function(r){
    var t=g.st[r.s],p=g.P[r.s];
    return '<tr'+(r.s===mine?' class="me"':'')+'><td class="num">'+r.rank+'</td><td class="nm"><span style="color:'+V.COL[r.s]+'">●</span> '+dnm(p.name,p.id,1)+'</td><td class="big">'+g.gs[r.s]+'</td><td class="num">'+t.p+'</td><td class="num">'+t.ace+'</td><td class="num">'+t.sm+'</td></tr>';
  }).join("")+'</tbody></table></div><p class="dim">가장 긴 랠리: '+g.best+'번</p>';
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

/* ───── 실시간 경기 ─────
   공은 "친 순간의 공(자리·속도·회전)"만 보냅니다. 그 뒤의 길은 모두의 기기가 같은 물리로 계산합니다.
   친 공을 받는 쪽 기기가 판정합니다: 받아치면 새 공을 보내고, 못 받거나 실수가 나면 점수를 알립니다. */
var R=null;
var PZ0=-K.HL-0.35;   /* 라켓 기본 깊이(내 쪽 좌표) */
function rtStart(){
  var g=G.g;
  if(R&&R.gid===G.gid){rtG();return;}
  rtStop();
  var mine=myPi();
  R={gid:G.gid,pn:-1,b:K.ball(),rf:null,live:false,dead:false,kick:0,hits:0,lat:.07,rtt:[],ptN:-1,ptAt:0,sentAt:0,
     pd:[{x:0,y:.15,z:-K.HL-.35,tilt:0,side:0},{x:0,y:.15,z:K.HL+.35,tilt:0,side:0}],tgt:{x:0,z:PZ0},hist:[],rem:[[],[]],
     my:[{sm:0,h:0},{sm:0,h:0}],stSent:["",""],bot:[{},{}],lastHit:0,res:null,resAt:0};
  V.demo(false);V.idle=false;V.setSeat(mine===1?1:0);myTable();paddleLooks();
  rtG();
  $("fHint").hidden=mine<0;
  setTimeout(function(){$("fHint").hidden=true;},7000);
}
function rtStop(){R=null;V.idle=true;}
function rtG(){
  var g=G.g,mine=myPi();
  if(R.pn!==g.pn){
    var first=R.pn<0,last=g.log.length?g.log[g.log.length-1]:null,gameEnd=!first&&g.pn>0&&g.sc[0]===0&&g.sc[1]===0;
    R.pn=g.pn;R.rf=null;R.live=false;R.dead=false;R.hits=0;R.res=null;R.ptN=-1;
    R.kick=performance.now()+(first?1800:gameEnd?2600:1100);
    holdBall();
    if(!first&&last){var w=last[0];SND.sfx(w===mine||mine<0?"tpoint":"tlose");
      var why={net:"네트",out:"밖으로",own:"내 쪽에 떨어짐",fault:"서브 실수",double:"두 번 튐",miss:"못 받음"}[last[2]]||"";
      if(gameEnd&&!g.over) toast((mine<0?nm(w)+" ":w===mine?"":"상대 ")+"게임 승리 · "+g.gs[0]+":"+g.gs[1],w===mine?"good":"",2200);
      else if(!g.over) toast((w===mine?"득점":mine<0?nm(w)+" 득점":"실점")+(why?" · "+why:""),w===mine?"good":mine<0?"":"bad");
    }
    else if(first) toast(g.srv===mine?"내 서브부터":"준비…","",1300);
  }
  if(g.over){R.live=false;R.kick=Infinity;}
}
/* 서브 전: 공이 서브하는 사람 라켓 앞에 떠 있음 */
function holdBall(){
  var s=G.g.srv,p=R.pd[s],L=K.toLocal({x:p.x,y:0,z:p.z,vx:0,vy:0,vz:0},s);
  var w=K.toWorld({x:L.x,y:.28+Math.sin(performance.now()*.005)*.04,z:L.z+.12,vx:0,vy:0,vz:0,sp:0},s);
  R.b=w;R.b.dead=0;
}
function present(id){return !room||room.solo||!!(room.present&&room.present[id]);}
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
function bArr(b){return [b.x,b.y,b.z,b.vx,b.vy,b.vz,b.sp].map(function(v){return +(+v).toFixed(4);});}
function rtMsg(p){
  if(!R||!G||p.g!==R.gid) return;
  if(p.k==="pi"){if(p.to===me)rtSend({t:"rt",g:R.gid,k:"po",a:p.a,to:p.f});return;}
  if(p.k==="po"){if(p.to===me){var rt=performance.now()-p.a;if(rt>0&&rt<3000){R.rtt.push(rt);if(R.rtt.length>8)R.rtt.shift();var a=R.rtt.slice().sort(function(x,y){return x-y;});R.lat=Math.max(.02,Math.min(.25,a[Math.floor(a.length/2)]/2000));}}return;}
  var s=p.s;if(s!==0&&s!==1||ctrl(s)) return;
  if(p.k==="p"){var q=R.rem[s];q.push({t:performance.now(),x:+p.x,y:+p.y,z:+p.z,tl:+p.tl||0,sd:+p.sd||0});if(q.length>8)q.shift();return;}
  if(p.k==="h"&&p.n===R.pn&&p.h>R.hits&&Array.isArray(p.b)){
    var b={x:+p.b[0],y:+p.b[1],z:+p.b[2],vx:+p.b[3],vy:+p.b[4],vz:+p.b[5],sp:+p.b[6]||0};
    if(!isFinite(b.x+b.y+b.z+b.vx+b.vy+b.vz)) return;
    R.b=b;R.rf={k:p.rf==="serve"?"serve":"rally",by:s,ob:0,nb:0};R.hits=p.h;R.live=true;R.dead=false;R.res=null;R.ptN=-1;
    if(p.sm)toast("스매시!","",900);
    ballStep(R.lat);                              /* 오는 데 걸린 시간만큼 앞으로 */
    hitFx(s);
  }
}
function hitFx(s){var now=performance.now();if(now-R.lastHit<80)return;R.lastHit=now;V.hit(R.b.x,R.b.y,R.b.z,V.COL[s]);SND.sfx(R.hits===1?"tserve":"thit");}
/* 공 움직이기 + 심판 */
function ballStep(dt){
  if(!R.live||R.dead) return;
  K.step(R.b,dt,function(e,side){
    if(e==="bounce")SND.sfx("tbounce");else if(e==="net")SND.sfx("tnet");
    if(R.res||!R.rf) return;
    var r=K.referee(R.rf,e,side);
    if(r){R.res=r;R.resAt=performance.now();}
  });
  if(R.res){
    /* 친 공을 받는 쪽(판정하는 쪽)만 점수를 알림. 공은 바닥까지 조금 더 굴러가게 둠 */
    var to=1-R.rf.by;
    if(ctrl(to)&&R.ptN!==R.pn) sendPt(R.res.w,R.res.why);
    if(R.b.dead||performance.now()-R.resAt>900){R.dead=true;}
  }
}
function sendPt(w,why){
  R.ptN=R.pn;R.ptW=w;R.ptWhy=why;R.ptAt=performance.now();
  if(room) room.act({t:"pt",gid:R.gid,n:R.pn,w:w,r:R.hits,why:why});
}
/* 상대 라켓: 받은 자리 사이를 100ms 늦게 이어 그림 */
function remPad(s,now){
  var q=R.rem[s],d=R.pd[s];if(!q.length) return;
  var t=now-100,a=q[0],b=q[q.length-1],i;
  for(i=0;i<q.length-1;i++)if(q[i].t<=t&&q[i+1].t>=t){a=q[i];b=q[i+1];break;}
  var k=b.t>a.t?Math.max(0,Math.min(1,(t-a.t)/(b.t-a.t))):1;
  d.x=a.x+(b.x-a.x)*k;d.y=a.y+(b.y-a.y)*k;d.z=a.z+(b.z-a.z)*k;d.tilt=b.tl;d.side=b.sd;
}
/* 내 라켓: 내 쪽 좌표로 움직이고 최근 자리로 휘두른 속도를 구함 */
function clampL(L){L.x=Math.max(-1.25,Math.min(1.25,L.x));L.z=Math.max(-K.HL-1.0,Math.min(-K.HL+.3,L.z));return L;}
function swing(now){
  var h=R.hist,a=null,b=h[h.length-1];if(!b) return {x:0,z:0};
  for(var i=h.length-1;i>=0;i--){if(now-h[i].t>=90){a=h[i];break;}a=h[i];}
  var dt=Math.max(.03,(b.t-a.t)/1000);return {x:(b.x-a.x)/dt,z:(b.z-a.z)/dt};
}
function movePad(s,L,dt,vmax,yAuto){
  var d=R.pd[s],cur=K.toLocal({x:d.x,y:d.y,z:d.z,vx:0,vy:0,vz:0},s),dx=L.x-cur.x,dz=L.z-cur.z,dd=Math.hypot(dx,dz),st=vmax*dt;
  if(dd>st){dx*=st/dd;dz*=st/dd;}
  cur.x+=dx;cur.z+=dz;clampL(cur);
  var y=d.y+(yAuto-d.y)*Math.min(1,dt*10);
  var w=K.toWorld({x:cur.x,y:y,z:cur.z,vx:0,vy:0,vz:0},s);d.x=w.x;d.y=y;d.z=w.z;
  return cur;
}
function autoY(s){
  /* 공이 내 쪽으로 오면 라켓 높이를 공에 맞춤 */
  if(R.live&&R.rf&&R.rf.by!==s){var L=K.toLocal(R.b,s);if(L.z<0.3)return Math.max(.02,Math.min(.75,R.b.y));}
  return .16;
}
function tryHit(s,L0,Lb,sw,isBot){
  /* 받는 쪽: 라켓 깊이를 지나는 순간 맞으면 침 */
  var pd=K.toLocal({x:R.pd[s].x,y:R.pd[s].y,z:R.pd[s].z,vx:0,vy:0,vz:0},s),pz=pd.z;
  if(!(L0.z>pz&&Lb.z<=pz&&Lb.vz<0)) return false;
  if(Lb.y<-.06||Lb.y>.95) return false;
  var off=Lb.x-pd.x;if(Math.abs(off)>K.REACH) return false;
  /* 라켓을 탁구대 위로 내밀어 튀기 전에 공을 막으면(공이 내 쪽에 떨어질 공이면) 그대로 받아침. 그래야 공이 라켓을 뚫고 지나가지 않음 */
  if(!K.canHit(R.rf,s)&&!(R.rf&&R.rf.by!==s&&R.rf.nb===0&&Lb.z>-K.HL&&K.landsOn(R.b,s))) return false;
  R.pd[s].x+=(R.b.x-R.pd[s].x)*0.75;            /* 라켓이 공 쪽으로 뻗어 맞는 것처럼 보이게 */
  var S=isBot?K.botShot(G.g.P[s].bot||2,Lb,off):K.shot(Lb,sw,off);
  if(isBot&&S.smash===undefined)S.smash=false;
  doHit(s,S,"rally");
  return true;
}
function doHit(s,S,kind){
  var w=K.toWorld(S,s);w.sp=S.sp;R.b=w;R.rf={k:kind,by:s,ob:0,nb:0};R.hits++;R.live=true;R.dead=false;R.res=null;
  var my=R.my[s];my.h++;if(S.smash){my.sm++;if(s===myPi())toast("스매시!","good",900);}
  rtSend({t:"rt",g:R.gid,k:"h",s:s,n:R.pn,h:R.hits,b:bArr(w),rf:kind,sm:S.smash?1:0});
  hitFx(s);
}
function doServe(s,p,aim){
  if(!R||R.live||R.rf||G.phase!=="play"||G.g.srv!==s||performance.now()<R.kick) return;
  var d=R.pd[s],L=K.toLocal({x:d.x,y:d.y,z:d.z,vx:0,vy:0,vz:0},s);
  doHit(s,K.serve(L.x,p,aim),"serve");
}
function rtFrame(dt,now){
  if(!R||!G||!G.g||G.phase==="lobby") return false;
  var g=G.g,mine=myPi(),s,pl=G.phase==="play";
  dt=Math.min(dt,.04);
  var Lprev=[K.toLocal(R.b,0),K.toLocal(R.b,1)];
  /* 공 */
  if(R.live) ballStep(dt);
  else if(pl&&!R.rf) holdBall();
  /* 라켓 */
  for(s=0;s<2;s++){
    if(!ctrl(s)){remPad(s,now);continue;}
    var Lb=K.toLocal(R.b,s);
    if(s===mine){
      var cur=movePad(s,R.tgt,dt,9,autoY(s));R.hist.push({t:now,x:cur.x,z:cur.z});while(R.hist.length>12)R.hist.shift();
      var sw=swing(now);R.pd[s].tilt=Math.max(-1,Math.min(1,sw.z/4));R.pd[s].side=Math.max(-1,Math.min(1,sw.x/4));
      if(R.live&&R.rf&&!R.res) tryHit(s,Lprev[s],Lb,sw,false);
      /* 서브: 라켓을 앞으로 휙 */
      if(pl&&!R.rf&&g.srv===s&&now>=R.kick&&sw.z>1.3) doServe(s,Math.min(1,(sw.z-1.3)/3.2),Math.max(-1,Math.min(1,sw.x/2.5)));
    }else{
      var B=R.bot[s],tz=PZ0,tx=0;
      if(R.live&&R.rf&&R.rf.by!==s&&!R.res){
        if(!B.pr||now-B.at>120){B.at=now;B.pr=K.predict(R.b,s,PZ0);B.err=B.err==null?0:B.err;}
        if(B.pr)tx=B.pr.x;
      }else{B.pr=null;var bl=K.toLocal(R.b,s);tx=bl.x*.3;}
      var lv=g.P[s].bot||2;
      var c2=movePad(s,{x:tx,z:tz},dt,K.BV[lv],autoY(s));R.pd[s].tilt=R.pd[s].tilt*.9;
      if(R.live&&R.rf&&!R.res) tryHit(s,Lprev[s],Lb,null,true);
      if(pl&&!R.rf&&g.srv===s&&now>=R.kick+700) doServe(s,Math.random()*.7+.1,Math.random()*2-1);
    }
    /* 사람이 서브를 너무 오래 안 하면 저절로 */
    if(pl&&!R.rf&&g.srv===s&&now>=R.kick+9000) doServe(s,.3,0);
  }
  /* 판정 알림이 안 닿았으면 다시, 판정할 기기가 사라졌으면 방장이 대신 */
  if(pl&&R.res&&R.ptN===R.pn&&now-R.ptAt>1500) sendPt(R.ptW,R.ptWhy);
  if(pl&&R.res&&R.ptN!==R.pn&&room&&room.isHost()&&now-R.resAt>4000) sendPt(R.res.w,R.res.why);
  /* 보내기: 내가 맡은 라켓 자리(1초에 20번), 지연 재기 */
  if(now-R.sentAt>=SEND_MS){R.sentAt=now;for(s=0;s<2;s++)if(ctrl(s)){var d=R.pd[s];rtSend({t:"rt",g:R.gid,k:"p",s:s,x:+d.x.toFixed(3),y:+d.y.toFixed(3),z:+d.z.toFixed(3),tl:+(d.tilt||0).toFixed(2),sd:+(d.side||0).toFixed(2)});}
    if((R.pi||0)<now-1000){R.pi=now;var to=null;g.P.forEach(function(p){if(p.id!==me&&!p.bot)to=p.id;});if(mine>=0&&to)rtSend({t:"rt",g:R.gid,k:"pi",a:now,f:me,to:to});}}
  if(now-(R.stAt||0)>4000){R.stAt=now;sendStats(false);}
  V.show({b:{x:R.b.x,y:R.b.y,z:R.b.z,show:!(R.dead&&R.b.dead)},pd:R.pd});
  hint(now);
  return true;
}
function sendStats(force){
  if(!R||!room||!G||!G.g) return;
  for(var s=0;s<2;s++){if(!ctrl(s))continue;var m=R.my[s],k=m.sm+":"+m.h;if(!force&&(k===R.stSent[s]||!m.h))continue;R.stSent[s]=k;
    var a={t:"st",gid:G.gid,sm:m.sm,h:m.h};if(G.g.P[s].id!==me)a.as=s;room.act(a);}
}
var hintK="";
function hint(now){
  var g=G.g,mine=myPi(),t="",sb=false;
  if(G.phase==="over") t=g.win===mine?"이겼어요!":mine<0?nm(g.win)+" 승리":"졌어요";
  else if(mine<0) t="관전 중 · "+nm(g.srv)+"의 서브";
  else if(!R.rf){
    if(g.srv===mine){sb=now>=R.kick;t=now<R.kick?"내 서브 · 준비":"내 서브 · 라켓을 앞으로 휙!";}
    else t="상대 서브";
  }else if(R.live&&!R.res) t=R.hits>=4?"랠리 "+R.hits:"";
  var ab=[0,1].filter(function(s){return isAuto(s);});if(ab.length&&G.phase==="play")t=nm(ab[0])+" 연결이 끊겨 자동으로 칩니다";
  if(t!==hintK){hintK=t;$("fTurn").textContent=t;}
  var b=$("bServe");if(b.hidden===sb)b.hidden=!sb;
}

/* ───── 연습·도전: 공 기계가 던지는 공을 받아쳐 과녁 맞히기 ─────
   문제는 puzzles.js. 방·서버·전적·업적과 무관하고, 푼 기록은 이 기기에만 남김. 오늘의 문제는 한국 날짜마다 하나, 모두 같은 문제.
   경기와 같은 물리·같은 치기 계산(K.shot)을 씀. R(라켓·공)을 빌려 쓰고 G 는 비워 둠 */
var PZ=window.TT_PZ||null,PX=null,pzLv=1;
function pzDay(){return Math.floor((Date.now()+9*3600000)/86400000);}
function pzSave(){var o={c:{},d:0,b:{}};try{o=JSON.parse(store("g3tt-pz"))||o;}catch(e){}o.c=o.c||{};o.b=o.b||{};return o;}
function pzName(x){return x.k==="F"?"공 기계 연습":x.k==="D"?"오늘의 문제":"도전 "+(x.i+1);}
function pzGoal(p){return p.goal==="free"?"오는 공을 받아넘겨요":p.goal==="row"?"실수 없이 "+p.need+"번 이어서 넘기기":p.goal==="smash"?"스매시로 "+p.need+"번 넘기기":"과녁에 "+p.need+"번 맞히기";}
function pzRowHTML(){
  if(!PZ) return "";
  var s=pzSave(),n=0;PZ.C.forEach(function(_,i){if(s.c[i])n++;});
  return '<h2>연습 · 도전</h2><div class="pzrow"><button class="btn sm" id="pzFree">공 기계 연습</button><button class="btn sm" id="pzDaily">오늘의 문제'+(s.d===pzDay()?" ✓":"")+'</button><button class="btn sm" id="pzList">도전 문제 '+n+'/'+PZ.C.length+'</button></div><p class="dim" style="margin-top:6px">공 기계가 던지는 공을 받아쳐 과녁을 맞혀요. 오늘의 문제는 날마다 바뀌고 모두에게 같아요.</p>';
}
function pzFreeOpen(){
  var s=pzSave();$("mTitle").textContent="공 기계 연습";
  $("mBody").innerHTML='<h2>공 빠르기</h2><div class="seg">'+[1,2,3].map(function(l){return '<button data-pl="'+l+'"'+(pzLv===l?' class="on"':'')+'>'+["","느리게","보통","빠르게"][l]+'</button>';}).join("")+'</div><p class="dim" style="margin-top:8px">공이 끝없이 나와요. 실수 없이 몇 번 이어서 넘기는지 세어 줘요.'+(s.b[pzLv]?' 내 기록: '+s.b[pzLv]+'번':'')+'</p>';
  $("mBtns").innerHTML='<button class="btn pri" id="pzGo">시작</button><button class="btn ghost" id="pzBack">뒤로</button><button class="btn ghost" id="mClose">닫기</button>';$("modal").hidden=false;
}
function pzListOpen(){
  var s=pzSave();$("mTitle").textContent="도전 문제";
  $("mBody").innerHTML='<div class="pzgrid">'+PZ.C.map(function(p,i){return '<button class="btn sm'+(s.c[i]?" ok":"")+'" data-pz="'+i+'"><b>'+(i+1)+(s.c[i]?" ✓":"")+'</b><small>'+p.t+'</small></button>';}).join("")+'</div><p class="dim" style="margin-top:8px">뒤로 갈수록 어려워요.</p>';
  $("mBtns").innerHTML='<button class="btn ghost" id="pzBack">뒤로</button><button class="btn ghost" id="mClose">닫기</button>';$("modal").hidden=false;
}
function pxStart(x){
  if(!PZ||locked()||room||G) return;
  var p=x.k==="F"?{t:"공 기계 연습",goal:"free",n:Infinity,need:0,z:[],f:PZ.FREE[x.lv]||PZ.FREE[1]}:x.k==="D"?PZ.daily(pzDay()):PZ.C[x.i];if(!p) return;
  $("modal").hidden=true;sheetOpen=false;stopWatch();
  PX={x:x,p:p,seed:x.k==="F"?Math.floor(Math.random()*1e6):x.k==="D"?p.seed:1000+x.i,k:0,cnt:0,row:0,best:0,over:0,st:"wait",nextAt:performance.now()+1700,endAt:0,done:false,win:false,zi:-1,fz:-1,fAt:0,sm:false,hud:""};
  R={gid:"px",pn:0,b:K.ball(),rf:null,live:false,dead:true,kick:0,hits:0,lat:0,
     pd:[{x:0,y:.15,z:-K.HL-.35,tilt:0,side:0},{x:0,y:.15,z:K.HL+.35,tilt:0,side:0}],tgt:{x:0,z:PZ0},hist:[],lastHit:0,res:null};
  V.demo(false);V.idle=false;V.setSeat(0);myTable();V.setPaddle(0,SHOP.eq.paddle||"classic");V.machine(true);
  show("play");pxHud();pxZones();$("bServe").hidden=true;hintK="";$("fTurn").textContent=pzGoal(p);
  $("fHint").hidden=false;setTimeout(function(){$("fHint").hidden=true;},6000);
  toast(pzGoal(p),"",1800);
}
function pxStop(){if(!PX) return;PX=null;V.machine(false);V.zones(null);chipKey="";hintK="";if(V.score)V.score(0,0,0,0);}
function pxHud(){
  var P=PX,p=P.p,free=p.goal==="free",a=free?P.row:p.goal==="row"?P.row:P.cnt,left=free?P.best:Math.max(0,p.n-P.k),key=a+"|"+left;
  if(key===P.hud) return;P.hud=key;
  $("hMode").textContent=pzName(P.x)+(P.x.k==="C"?" · "+p.t:"");
  $("hChips").innerHTML='<div class="chip me" style="--c:#ffd23f"><span class="n">'+(free?"이어서 넘긴 수":pzGoal(p))+'</span><b class="sc">'+a+(free?"":"/"+p.need)+'</b></div><div class="chip" style="--c:#7fb6ff"><span class="n">'+(free?"가장 길게":"남은 공")+'</span><b class="sc">'+left+'</b></div>';
  if(V.score)V.score(a,free?P.best:left,0,0);
}
function pxZones(){
  var P=PX,z=P.p.z||[],now=performance.now();
  V.zones(z.map(function(r,i){return {r:r,s:P.fz===i&&now-P.fAt<700?2:(!P.p.alt||i===P.zi)?1:0};}));
}
/* 공 하나의 결과: ok 상대 쪽에 넘김, tg 켜진 과녁에 맞음 */
function pxBall(ok,why,tg){
  var P=PX,p=P.p;if(P.st!=="feed"&&P.st!=="ret") return;
  var now=performance.now(),good=false;P.st="res";P.nextAt=Math.max(P.nextAt,now+750);
  if(ok){P.over++;P.row++;if(P.row>P.best)P.best=P.row;}else P.row=0;
  if(p.goal==="tg"){if(tg){P.cnt++;good=true;}}
  else if(p.goal==="smash"){if(ok&&P.sm){P.cnt++;good=true;}}
  else good=ok;
  if(good){SND.sfx("tpoint");toast(p.goal==="tg"?"과녁!":p.goal==="smash"?"스매시!":P.row>=3?P.row+"번 이어서":"좋아요","good",800);}
  else if(ok) toast(p.goal==="smash"?"더 세게 쳐야 스매시예요":"넘겼지만 과녁 밖이에요","",900);
  else{SND.sfx("tlose");toast(why,"bad",800);}
  if(p.goal==="free"){if(!ok&&P.best){var s=pzSave(),l=P.x.lv;if(P.best>(s.b[l]||0)){s.b[l]=P.best;store("g3tt-pz",JSON.stringify(s));}}}
  else{
    var a=p.goal==="row"?P.row:P.cnt,left=p.n-P.k;
    if(a>=p.need){P.done=true;P.win=true;}else if(a+left<p.need){P.done=true;P.win=false;}
    if(P.done)P.endAt=now+1100;
  }
  pxHud();
}
function pxResult(){
  var P=PX,p=P.p,z=P.x,a=p.goal==="row"?P.best:P.cnt,ok=P.win;P.endAt=0;
  if(ok){var s=pzSave();if(z.k==="D")s.d=pzDay();else s.c[z.i]=1;store("g3tt-pz",JSON.stringify(s));SND.sfx("over");}
  $("mTitle").textContent=pzName(z)+" · "+(ok?"성공!":"아쉬워요");
  $("mBody").innerHTML='<p>'+pzGoal(p)+'</p><p class="dim">'+(ok?"해냈어요! 공 "+P.k+"개로 끝냈어요.":p.goal==="row"?"가장 길게 "+a+"번 이어서 넘겼어요.":a+"번 했어요. "+p.need+"번이 필요해요.")+'</p>';
  $("mBtns").innerHTML=(ok&&z.k==="C"&&z.i+1<PZ.C.length?'<button class="btn pri" id="pzNext">다음 문제</button><button class="btn" id="pzRetry">다시 하기</button>':'<button class="btn'+(ok?"":" pri")+'" id="pzRetry">다시 하기</button>')+'<button class="btn ghost" id="mLeave">나가기</button>';
  $("modal").hidden=false;
}
function pxSheet(){
  var P=PX;if(P.done){pxResult();return;}
  $("mTitle").textContent=pzName(P.x);
  $("mBody").innerHTML='<p>'+pzGoal(P.p)+'</p><p class="dim">던진 공 '+P.k+'개 · 넘긴 공 '+P.over+'개 · 가장 길게 '+P.best+'번 이어서</p>';
  $("mBtns").innerHTML='<button class="btn" id="mClose">닫기</button><button class="btn ghost" id="pzRetry">처음부터</button><button class="btn ghost" id="mLeave">나가기</button>';$("modal").hidden=false;
}
function pxFrame(dt,now){
  var P=PX,p=P.p;dt=Math.min(dt,.04);
  var L0=K.copy(R.b);
  if(R.live&&!R.b.dead) K.step(R.b,dt,function(e,side){
    if(e==="bounce")SND.sfx("tbounce");else if(e==="net")SND.sfx("tnet");
    if(P.st==="feed"){if(e==="bounce"){if(side===0){R.rf.nb++;if(R.rf.nb>=2)pxBall(false,"두 번 튐");}}else if(e==="floor")pxBall(false,"못 받음");}
    else if(P.st==="ret"){
      if(e==="bounce"){if(side===1){var x=R.b.x,z=R.b.z,hit=-1;(p.z||[]).forEach(function(r,i){if((!p.alt||i===P.zi)&&x>=r[0]&&x<=r[1]&&z>=r[2]&&z<=r[3])hit=i;});if(hit>=0){P.fz=hit;P.fAt=now;}pxBall(true,"",hit>=0);}else pxBall(false,"내 쪽에 떨어짐");}
      else if(e==="net")pxBall(false,"네트");else if(e==="floor")pxBall(false,"밖으로");
    }
  });
  var cur=movePad(0,R.tgt,dt,9,autoY(0));R.hist.push({t:now,x:cur.x,z:cur.z});while(R.hist.length>12)R.hist.shift();
  var sw=swing(now);R.pd[0].tilt=Math.max(-1,Math.min(1,sw.z/4));R.pd[0].side=Math.max(-1,Math.min(1,sw.x/4));
  if(R.live&&P.st==="feed"){
    var Lb=R.b,pz=cur.z,off=Lb.x-cur.x;
    if(L0.z>pz&&Lb.z<=pz&&Lb.vz<0&&Lb.y>=-.06&&Lb.y<=.95&&Math.abs(off)<=K.REACH&&(R.rf.nb===1||(R.rf.nb===0&&Lb.z>-K.HL&&K.landsOn(R.b,0)))){
      R.pd[0].x+=(R.b.x-R.pd[0].x)*0.75;
      var S=K.shot(Lb,sw,off);P.sm=!!S.smash;R.b={x:S.x,y:S.y,z:S.z,vx:S.vx,vy:S.vy,vz:S.vz,sp:S.sp};R.rf={k:"rally",by:0,ob:0,nb:0};R.hits=2;P.st="ret";hitFx(0);
    }
  }
  if(P.done){if(P.endAt&&now>=P.endAt)pxResult();}
  else if((P.st==="wait"||P.st==="res")&&now>=P.nextAt){
    P.k++;P.zi=p.alt&&p.z.length?(P.k-1)%p.z.length:-1;P.sm=false;P.st="feed";P.nextAt=now+p.f.gap*1000;
    R.b=PZ.feed(K,p.f,P.seed,P.k-1);R.rf={k:"rally",by:1,ob:0,nb:0};R.live=true;R.hits=1;
    V.hit(R.b.x,R.b.y,R.b.z,"#f08a24");SND.sfx("tserve");pxHud();
  }
  else if((P.st==="feed"||P.st==="ret")&&now>=P.nextAt+2500) pxBall(false,"못 받음");   /* 공이 어디에도 닿지 않고 멈춘 드문 경우 */
  pxZones();
  V.show({b:{x:R.b.x,y:R.b.y,z:R.b.z,show:R.live&&!R.b.dead},pd:R.pd});
  return true;
}
V.tick=function(dt,now){return PX&&R?pxFrame(dt,now):rtFrame(dt,now);};
V.onPoint=function(x,z,type,k){
  if(PX&&R&&x!=null){var Lp={x:x,z:z};if(type!=="mouse")Lp.z+=.22;R.tgt=clampL(Lp);return;}
  if(!R||!G||!G.g||x==null) return;var mine=myPi();if(mine<0) return;
  var L=K.toLocal({x:x,y:0,z:z,vx:0,vy:0,vz:0},mine);
  if(type!=="mouse")L.z+=.22;                     /* 손가락에 가리지 않게 조금 앞에 */
  R.tgt=clampL({x:L.x,z:L.z});
};
function paddleLooks(){if(!G||!G.g)return;for(var i=0;i<2;i++)V.setPaddle(i,(lookOf(i)||{}).paddle||"classic");}

/* ───── 서버 전적 ─────
   사람끼리(로그인한 사람 2명) 한 판: 시작할 때 자리를 잡고(g3t_open), 끝나면 각자 결과를 알립니다(g3t_report).
   알린 결과가 서로 맞을 때만 서버가 기록합니다(g3t_close). 서버 기능이 없거나 안 되면 기록만 안 남습니다. */
var SRV=!NODB&&(((N.NS==="live"||(N.PV&&N.NS==="pv"))&&!/^zz/i.test(me))||(Q.has("srv")&&!N.PV)),sv=null,pracFor=null;
function rpc(n,a){return N.sb().then(function(c){return c.rpc(n,a);}).then(function(r){if(r.error)throw r.error;return r.data;});}
function scid(x){return String(x||me).toLowerCase().replace(/[^a-z0-9]/g,"").slice(0,40);}
function humans(g){var n=0;for(var i=0;i<g.P.length;i++)if(!g.P[i].bot)n++;return n;}
/* 모두의 기기에서 똑같이 나오는 결과: {자리: {r 등수, p 얻은 점수, g 이긴 게임, a 서브 에이스, m 스매시, b 가장 긴 랠리, d 듀스 끝에 이긴 게임}} */
function stOf(g,s){var t=g.st[s];return {p:Math.min(99,t.p),g:g.gs[s],a:Math.min(99,t.ace),m:Math.min(99,t.sm),b:Math.min(999,g.best),d:Math.min(3,t.du)};}
function resultOf(g){var o={};K.ranking(g).forEach(function(r){var x=stOf(g,r.s);x.r=r.rank;o[scid(g.P[r.s].id)]=x;});return o;}
function srvSync(){
  if(!SRV||!G||!G.g||G.solo) return;
  var g=G.g,mine=myPi(); if(mine<0||humans(g)<2||scid().length<8) return;
  var key=G.code+":"+G.gid,s=sv;
  if(!s||s.key!==key){
    s=sv={key:key,secret:null,dead:false,done:false};
    rpc("g3t_open",{p_key:key,p_cid:scid(),p_mode:g.mode}).then(function(d){if(d&&d.secret){s.secret=d.secret;if(G&&G.g)srvSync();}else s.dead=true;},function(){s.dead=true;});
    return;
  }
  if(G.phase==="over"&&s.secret&&!s.dead&&!s.done){s.done=true;
    /* 서로의 기록(가장 빠른 슛)이 방에 다 적힐 때까지 조금 기다렸다 알림 */
    setTimeout(function(){if(!G||!G.g||G.code+":"+G.gid!==s.key){s.done=false;return;}rpc("g3t_report",{p_key:s.key,p_cid:scid(),p_secret:s.secret,p_res:resultOf(G.g)}).then(function(){srvClose(s,0);},function(){});},2500);}
}
function srvClose(s,n){
  rpc("g3t_close",{p_key:s.key,p_cid:scid(),p_secret:s.secret}).then(function(r){
    if(r&&r.wait&&n<30) setTimeout(function(){srvClose(s,n+1);},4000); else srvAfter(r&&r.saved>0);
  },function(){if(n<6)setTimeout(function(){srvClose(s,n+1);},5000);});
}
function srvQuit(){var s=sv;if(s&&s.secret&&!s.done&&G&&G.phase==="play"&&s.key===G.code+":"+G.gid){s.done=true;rpc("g3t_report",{p_key:s.key,p_cid:scid(),p_secret:s.secret,p_res:null}).then(null,function(){});}}
function srvPractice(){
  if(!SRV||!acct||!G||!G.g||pracFor===G.gid) return;
  var g=G.g,mine=myPi(); if(mine<0||humans(g)!==1) return;
  pracFor=G.gid;
  var b=g.P[1-mine].bot||2,r=K.ranking(g).filter(function(x){return x.s===mine;})[0],t=g.st[mine];
  rpc("g3_practice_add",{p_game:GAME,p_mode:g.mode,p_key:(G.code||"solo")+"-"+G.gid,p_level:b===1?"easy":b===3?"hard":"normal",
    p_bots:1,p_rank:r.rank,p_score:Math.min(99,t.p),p_stat:stOf(g,mine)}).then(function(){srvAfter(true);},function(){});
}
function srvAfter(saved){
  if(!acct||!saved) return;
  rpc("g3t_claim",{}).then(function(a){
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
    put('<table class="sheet"><thead><tr><th>날짜</th><th>종류</th><th>결과</th><th>게임</th><th>얻은 점수</th></tr></thead><tbody>'+a.map(function(r){
      var d=new Date(r.at),st=r.stat||{};
      return '<tr><td class="num">'+(d.getMonth()+1)+"/"+d.getDate()+'</td><td>'+(BL[r.kind]||"")+'</td><td>'+(+r.rank===1?"승":"패")+'</td><td class="big">'+(+st.g||0)+'</td><td class="num">'+(+st.p||+r.score||0)+'</td></tr>';}).join("")+'</tbody></table>');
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

/* ───── 꾸미기: 탁구대는 내 화면에만, 라켓은 모두에게 보입니다 ───── */
var CAT={table:{kind:"ttable",list:[["classic","기본 파랑"],["green","초록 탁구대"],["wood","나무 탁구대"],["sakura","벚꽃"],["night","야간 경기"],["gold","황금 탁구대"]]},
  paddle:{kind:"tpaddle",list:[["classic","기본 라켓"],["blue","파랑 러버"],["lime","라임"],["candy","사탕"],["carbon","카본"],["star","별밤"],["gold","황금 라켓"]]}};
var ACHN={tt_rally20:"업적 ‘끝없는 랠리’",tt_wins_10:"업적 ‘탁구장의 주인’"};
var SLOT={ttable:"table",tpaddle:"paddle"},BASEL={table:"classic",paddle:"classic"};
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
  rpc("g3_looks",{ids:ids}).then(function(rows){ids.forEach(function(u){LK[u]={};});rowsToLooks(rows);if(G&&G.g)paddleLooks();},function(){ids.forEach(function(u){delete LKQ[u];});});
}
function myLookLoad(){
  if(NODB||!acct) return Promise.resolve();
  return G3LOAD.wait(rpc("g3_looks",{ids:[acct.uid]}),5000).then(function(rows){LK[acct.uid]={};rowsToLooks(rows);SHOP.eq=Object.assign({},BASEL,LK[acct.uid]);},function(){});
}
function shopLoad(){
  if(NODB) return Promise.resolve();
  return N.sb().then(function(c){
    var jobs=[c.from("items").select("id,kind,name,price,data").in("kind",["ttable","tpaddle"])];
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
function lookNow(){V.setTable(SHOP.sel.table);V.setPaddle(0,SHOP.sel.paddle);V.setPaddle(1,SHOP.sel.paddle);}
function swatch(t,k){
  if(t==="table"){var a=V.TABLES[k];return "linear-gradient(90deg,transparent 47%,"+a.ln+" 47% 53%,transparent 53%),linear-gradient("+a.top+","+a.top+")";}
  var b=V.PADS[k];return "radial-gradient(circle at 50% 42%,"+b.f+" 0 46%,"+b.h+" 47% 50%,transparent 51%),linear-gradient(transparent 70%,"+b.h+" 70%) center/18% 100% no-repeat";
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
function lookClose(){V.setPaddle(0,"classic");V.setPaddle(1,"classic");myTable();show("home");fitPad();}

/* ───── 소리 ───── */
function sndLabel(){var t=SND.label();$("bSnd").textContent=t;$("bSnd0").textContent=t;}
/* ───── 버튼 ───── */
function on(id,ev,f){$(id).addEventListener(ev,f);}
function soloOpen(){
  if(locked()) return;
  sheetOpen=false;$("mTitle").textContent="혼자 하기";
  $("mBody").innerHTML='<h2>봇 수준</h2><div class="seg" id="sLv">'+[1,2,3].map(function(l){return '<button data-lv="'+l+'"'+(soloLv===l?' class="on"':'')+'>'+LVN[l]+'</button>';}).join("")+'</div><h2>한 게임</h2><div class="seg" id="sTo">'+[7,11].map(function(l){return '<button data-to="'+l+'"'+(soloTo===l?' class="on"':'')+'>'+l+'점</button>';}).join("")+'</div><h2>게임 수</h2><div class="seg" id="sBo">'+[1,3].map(function(l){return '<button data-bo="'+l+'"'+(soloBo===l?' class="on"':'')+'>'+BON[l]+'</button>';}).join("")+'</div>'+pzRowHTML();
  $("mBtns").innerHTML='<button class="btn pri" id="mSolo">시작</button><button class="btn ghost" id="mClose">닫기</button>';$("modal").hidden=false;
}
var soloTo=11,soloBo=1;
on("bSolo","click",soloOpen);on("bMake","click",startRoom);
on("bJoin","click",function(){joinRoom($("code").value);});
on("rooms","click",function(e){var b=e.target.closest("[data-code]");if(b){if(b.dataset.w==="1")N.wantWatch=1;joinRoom(b.dataset.code);}});
on("bLeave","click",leave);
on("bQuit","click",function(){if(G&&G.phase==="play"&&myPi()>=0&&!confirm("판에서 나갈까요?"))return;leave();});
on("bStart","click",function(){if(room)room.act({t:"start"});});
on("bBot","click",function(){room.act({t:"bot+"});});
on("rPlayers","click",function(e){var b=e.target.closest("[data-del]");if(b)room.act({t:"bot-",id:b.dataset.del});});
on("rPlayers","change",function(e){var s=e.target.closest("[data-bot]");if(s)room.act({t:"botlv",id:s.dataset.bot,lv:+s.value});});
on("oTo","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",to:+b.dataset.v});});
on("oBo","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",bo:+b.dataset.v});});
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
  var b=e.target.closest("[data-tab],[data-per],[data-lv],[data-to],[data-bo],[data-pz],[data-pl],#pzFree,#pzDaily,#pzList");if(!b)return;
  if(b.id==="pzFree"){pzFreeOpen();return;}
  if(b.id==="pzDaily"){pxStart({k:"D"});return;}
  if(b.id==="pzList"){pzListOpen();return;}
  if(b.dataset.pz){pxStart({k:"C",i:+b.dataset.pz});return;}
  if(b.dataset.pl){pzLv=+b.dataset.pl;pzFreeOpen();return;}
  if(b.dataset.bo){soloBo=+b.dataset.bo;soloOpen();return;}
  if(b.dataset.lv){soloLv=+b.dataset.lv;soloOpen();return;}
  if(b.dataset.to){soloTo=+b.dataset.to;soloOpen();return;}
  if(b.dataset.tab)recTab=b.dataset.tab;else recPer=b.dataset.per;recOpen();
});
on("bSheet","click",function(){if(PX)pxSheet();else if(G&&G.g)openSheet(G.phase==="over");});
on("mBtns","click",function(e){
  var id=e.target.id;
  if(id==="mClose"){sheetOpen=false;$("modal").hidden=true;}
  else if(id==="mAgain"){room.act({t:"again"});if(G&&G.solo)setTimeout(function(){if(room&&G&&G.phase==="lobby")room.act({t:"start"});},50);}
  else if(id==="mLeave"){leave();}
  else if(id==="mSolo"){$("modal").hidden=true;startSolo(soloLv);}
  else if(id==="pzGo"){pxStart({k:"F",lv:pzLv});}
  else if(id==="pzBack"){soloOpen();}
  else if(id==="pzRetry"||id==="pzNext"){var z=PX&&PX.x;if(z){leave();pxStart(z.k==="C"?{k:"C",i:z.i+(id==="pzNext"?1:0)}:z);}}
});
function sndNext(){SND.setMode(SND.mode()+1);sndLabel();SND.sfx("click");}
on("bSnd","click",sndNext);on("bSnd0","click",sndNext);
on("nick","change",function(){store("g3-name",myName());});
/* 서브 단추와 스페이스바: 보통 세기로, 라켓 반대쪽 대각선으로 */
function easyServe(){var mine=myPi();if(mine<0||!R)return;var L=K.toLocal({x:R.pd[mine].x,y:0,z:R.pd[mine].z,vx:0,vy:0,vz:0},mine);doServe(mine,.35,-L.x*.8);}
on("bServe","click",easyServe);
window.addEventListener("keydown",function(e){if(e.code==="Space"&&!/INPUT|TEXTAREA|SELECT|BUTTON/.test((e.target||{}).tagName||"")&&!$("play").hidden){e.preventDefault();easyServe();}});

/* ───── 시작 ───── */
$("nick").value=clean(Q.get("name")||store("g3-name")||("손님"+Math.floor(100+Math.random()*900)));
function fitPad(){if(!$("look").hidden)return;var pl=!$("play").hidden,h=pl?$("hud").getBoundingClientRect().height+4:16,f=pl?$("foot").getBoundingClientRect().height:8;V.setPad(Math.round(h),Math.round(f));}
window.G3CHAT.init({cid:me,name:myName,say:say});
N.account().then(function(a){if(!a)return;acct=a;if(room&&G&&G.phase==="lobby")room.act({t:"hello",name:clean(a.name),u:a.uid});myLookLoad().then(function(){if($("look").hidden)myTable();});$("nick").value=clean(a.name);$("nick").disabled=true;$("nick").title="로그인한 계정의 별명입니다";});
SND.play(GAME);sndLabel();
V.init($("cv")).then(function(){fitPad();myTable();paint();if(Q.has("look")&&!location.hash&&!G)N.account().then(function(){setTimeout(function(){if(!G&&$("look").hidden)lookOpen();},50);});},function(){say("3D 도구를 받지 못했습니다. 인터넷을 확인하고 새로고침해 주세요.");});
window.addEventListener("resize",function(){setTimeout(fitPad,50);});
new MutationObserver(function(){fitPad();}).observe($("play"),{attributes:true,attributeFilter:["hidden"]});
if(Q.has("debug")) window.__g3={state:function(){return G;},room:function(){return room;},rt:function(){return R;},srv:function(){return sv;},me:me,point:function(x,z){V.onPoint(x,z,"mouse","move");},serve:easyServe};
var h0=location.hash.replace("#","");
if(h0.length===5&&!NODB&&window.G3PVLOCK){window.addEventListener("g3pvopen",function(){if(!room)joinRoom(h0);});startWatch();}
else if(h0.length===5&&!NODB) joinRoom(h0); else startWatch();
window.addEventListener("g3deco",function(){chipKey="";try{paint();}catch(e){}});
})();
