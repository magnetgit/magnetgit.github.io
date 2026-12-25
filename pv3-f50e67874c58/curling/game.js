/* 컬링: 방 규칙(방장 쪽)과 화면 연결. 규칙·물리·봇은 engine.js, 3D 는 view.js. 뼈대는 3구·4구 game.js 와 같습니다.
   던지기: 던지는 사람이 {u,v,c} 를 보내면 방장이 "굴러가는 중"(G.mv)으로 둡니다. 같은 편 사람은 쓸기를 누르고 떼며 걸음 번호를 보내고,
   방장이 그 기록을 모아 G.mv.log 에 둡니다. 다 굴렀을 시간이 지나면 방장이 기록대로 다시 굴려(같은 결과) 판에 넣습니다. */
(function(){
"use strict";
var D=window.CURL,C=D.C,N=window.G3NET,Q=N.Q,me=N.cid(),PV=window.PV;
var TEAMC=PV.TEAMC,TEAMN=PV.TEAMN;
var BOTN=["봇 서리","봇 얼음","봇 눈송","봇 고드"];
var LVN={1:"쉬움",2:"보통",3:"어려움"},ENDS=[2,4,6],STN=[4,6],MAXP=4;
var TURN_MS=+Q.get("turn")||30000,BOT_MS=+Q.get("bot")||900,NODB=Q.has("nodb"),SPD=PV.SPD;
var acct=null,room=null,G=null,watch=null,overFor=null,sheetOpen=false,msgT=0,toastT=0,SND=window.G3SND;
/* 화면이 어디까지 보여 줬는지: vg 판, shown 보여 준 던지기 수, playN 지금 보여 주는 던지기(G.mv.n), endShow 엔드 끝 장면 */
var vg=null,shown=0,playN=-1,myLog=[],swOn=false,aimKey="",ballKey="",turnAt=0,endShow=null,sent=null;
var $=function(id){return document.getElementById(id);};
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function uidOf(id){var u=null;if(G&&G.players)G.players.forEach(function(p){if(p.id===id)u=p.u||null;});if(id===me&&acct)u=acct.uid;return u;}
function dnm(name,id,t){var X=window.G3DECO;return X?(t?X.nameHTML(name,uidOf(id)):X.nickHTML(name,uidOf(id))):esc(name);}
function dprep(a){return window.G3DECO&&window.G3DECO.prep&&Array.isArray(a)?window.G3DECO.prep(a.map(function(r){return r.user_id;})).then(function(){return a;}):a;}
function rkn(r){var X=window.G3DECO;return X&&r.user_id?X.nameHTML(r.name,r.user_id):esc(r.name);}
function clean(s){return String(s||"").replace(/[<>\u0000-\u001f]/g,"").trim().slice(0,10)||"손님";}
function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null;}}
function myName(){return clean($("nick").value);}
function say(t){var m=$("msg");m.textContent=t;m.hidden=false;clearTimeout(msgT);msgT=setTimeout(function(){m.hidden=true;},2600);}
function on(id,ev,f){$(id).addEventListener(ev,f);}

/* ───── 방장 쪽 규칙 ───── */
var absent={},hd={key:"",at:0},mvAt=0,mvRes=null;     /* hd: 이번 차례가 시작될 때(방장 기기 시계), mvAt: 돌이 떠난 때 */
function tcount(G){var n=[0,0];G.players.forEach(function(p){n[p.team?1:0]++;});return n;}
function canStart(G){var n=tcount(G);return G.players.length>=2&&n[0]>=1&&n[1]>=1&&n[0]<=2&&n[1]<=2;}
function smallTeam(G){var n=tcount(G);return n[0]<=n[1]?0:1;}
function pIndex(g,id){for(var i=0;i<g.P.length;i++)if(g.P[i].id===id)return i;return -1;}
function settle(G){if(G.g.over){G.phase="over";G.mv=null;}return true;}
function uidOk(u){return typeof u==="string"&&/^[0-9a-f-]{36}$/.test(u)?u:null;}
function hostStep(){return Math.floor((Date.now()-mvAt)/1000*60*SPD);}
function startMv(G,pi,inp,to){var g=G.g;G.mv={n:g.n,pi:pi,t:g.P[pi].team,bef:g.b,in:inp,log:[],to:to?1:0,sw:{}};mvAt=Date.now();mvRes=null;}
function reduce(G,from,a){
  var host=from===G.host,i,g=G.g;
  switch(a.t){
    case "hello":
      for(i=0;i<G.players.length;i++) if(G.players[i].id===from){ if(G.phase==="lobby"){G.players[i].name=clean(a.name);G.players[i].u=uidOk(a.u);} return true; }
      if(G.phase!=="lobby"||G.players.length>=MAXP) return false;
      G.players.push({id:from,name:clean(a.name),bot:0,u:uidOk(a.u),team:smallTeam(G)}); return true;
    case "leave":
      if(G.phase==="play"){i=pIndex(g,from);return i>=0&&D.drop(g,i)?settle(G):false;}
      if(G.phase!=="lobby") return false;
      G.players=G.players.filter(function(p){return p.id!==from;}); return true;
    case "opts":
      if(!host||G.phase!=="lobby") return false;
      if(ENDS.indexOf(a.ends)>=0) G.opts.ends=a.ends;
      if(STN.indexOf(a.st)>=0) G.opts.st=a.st;
      if(typeof a.fg==="boolean") G.opts.fg=a.fg;
      if(typeof a.pub==="boolean") G.pub=a.pub;
      return true;
    case "team":
      if(G.phase!=="lobby") return false;
      for(i=0;i<G.players.length;i++){var q=G.players[i];if(q.id===a.id&&(q.id===from||(host&&q.bot))){q.team=q.team?0:1;return true;}}
      return false;
    case "bot+":
      if(!host||G.phase!=="lobby"||G.players.length>=MAXP) return false;
      G.bn=(G.bn||0)+1; G.players.push({id:"bot"+G.bn,name:BOTN[(G.bn-1)%BOTN.length],bot:2,team:smallTeam(G)}); return true;
    case "bot-":
      if(!host||G.phase!=="lobby") return false;
      G.players=G.players.filter(function(p){return !(p.bot&&p.id===a.id);}); return true;
    case "botlv":
      if(!host||G.phase!=="lobby") return false;
      for(i=0;i<G.players.length;i++) if(G.players[i].bot&&G.players[i].id===a.id) G.players[i].bot=a.lv===1?1:a.lv===3?3:2;
      return true;
    case "start":
      if(!host||G.phase!=="lobby"||!canStart(G)) return false;
      if(G.players.length===2){G.players[0].team=0;G.players[1].team=1;}
      G.g=D.newGame(G.players,{ends:G.opts.ends,stones:G.opts.st,fg:!!G.opts.fg},Math.random); G.gid=String(Math.floor(Date.now()/100));
      if(G.pz){g=G.g;g.ends=0;g.extra=1;g.ham=0;g.k=2*g.st-1;g.b=G.pz.b.map(function(s){return [s[0],s[1],s[2],s[2]];});}   /* 문제: 내 마지막 돌 하나만 남은 엔드 */
      G.phase="play";G.mv=null; hd.key=""; return true;
    case "throw":
      if(G.phase!=="play"||G.mv||!a.in||a.n!==g.n) return false;              /* 같은 던지기가 두 번 오거나 늦게 온 것은 무시 */
      i=pIndex(g,from);if(i<0||D.who(g)!==i) return false;
      startMv(G,i,D.clampIn(a.in),0); return true;
    case "sw":
      var m=G.mv;if(!m||a.n!==m.n) return false;
      i=pIndex(g,from);if(i<0||g.P[i].bot||g.P[i].out||g.P[i].team!==m.t) return false;
      var was=Object.keys(m.sw).some(function(k){return m.sw[k];});
      m.sw[from]=a.on?1:0;
      var now=Object.keys(m.sw).some(function(k){return m.sw[k];});
      if(was===now||m.log.length>=400) return true;
      var last=m.log.length?m.log[m.log.length-1][0]:0,s=Math.max(last,Math.min(Math.max(0,a.s|0),hostStep()+120));
      m.log.push([s,now?1:0]); return true;
    case "again":
      if(!host||G.phase!=="over") return false;
      G.phase="lobby"; G.g=null;G.mv=null; return true;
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
  if(!ctx.solo) for(i=0;i<g.P.length;i++){p=g.P[i];
    if(p.bot||p.out||p.id===G.host||ctx.present[p.id]){delete absent[p.id];continue;}
    if(!absent[p.id]) absent[p.id]=now; else if(now-absent[p.id]>20000){delete absent[p.id];D.drop(g,i);ch=true;if(g.over){settle(G);return true;}}
  }
  var m=G.mv;
  if(m){
    if(!mvAt) mvAt=now;                                                   /* 방장이 새로 고침한 뒤: 처음부터 기다림 */
    var lk=JSON.stringify(m.log);
    if(!mvRes||mvRes.lk!==lk){mvRes=D.run(m.bef,m.in,m.t,m.log,m.pi);mvRes.lk=lk;}
    if(now-mvAt>mvRes.k/(60*SPD)*1000+900||now-mvAt>60000){
      var endBefore=g.end;D.apply(g,m.in,m.log,mvRes,m.pi,!!m.to);G.mv=null;mvRes=null;mvAt=0;
      hd.key=G.gid+":"+g.n;hd.at=now+(g.end!==endBefore?3400:700)+(rpKind(g.last)?RP_MS:0);
      return settle(G);
    }
    return ch;
  }
  var key=G.gid+":"+g.n;
  if(hd.key!==key){hd.key=key;hd.at=now+700;}
  p=g.P[D.who(g)];
  if(p.bot){
    if(now>=hd.at+BOT_MS){startMv(G,D.who(g),D.botPlan(g,p.bot,Math.random),0);return true;}
  }else if(!G.pz&&now>hd.at+TURN_MS+4000){startMv(G,D.who(g),{u:0,v:C.VMIN,c:1},1);return true;}   /* 시간 초과: 힘없이 굴러 호그 선 앞에서 빠짐 */
  return ch;
}
/* 느린 다시 보기를 할 던지기: 엔드의 마지막 돌(1), 상대 돌 둘 이상 쳐 냄(2). 방장은 그만큼 다음 차례를 늦춤 */
var RP_MS=7500;
function rpKind(L){if(!L||L.timeout||L.short||L.fg)return 0;if(L.end)return L.rest||(L.gone&&L.gone.length)?1:0;return L.gone&&L.gone.filter(function(x){return x!==L.t;}).length>1?2:0;}
function newRoomState(){return {v:1,host:me,code:"",pub:true,phase:"lobby",opts:{ends:4,st:4,fg:false},players:[{id:me,name:myName(),bot:0,u:acct?acct.uid:null,team:0}],g:null,mv:null,bn:0};}

/* ───── 들어가기·나가기 ───── */
function makeRoom(){
  store("g3-name",myName());
  return new N.Room({game:"curling",cid:me,name:myName(),uid:function(){return acct?acct.uid:null;},reduce:reduce,tick:tick,
    onState:function(g){G=g;paint();},
    onChat:function(p){window.G3CHAT.onRoomMsg(p);},
    onError:function(m){say(m);leave();}});
}
function stopWatch(){if(watch){watch.close();watch=null;}}
function locked(){if(window.G3PVLOCK){say("미리보기는 관리자 계정으로 로그인해야 열립니다.");return true;}return false;}
var solo={vs:1,lv:2,ends:4,fg:0};
function startSolo(){
  if(locked()) return;
  stopWatch();room=makeRoom();var s=newRoomState();s.pub=false;s.solo=true;s.opts.ends=solo.ends;s.opts.fg=!!solo.fg;
  if(solo.vs===2){s.players.push({id:"bot1",name:BOTN[0],bot:solo.lv,team:0});s.players.push({id:"bot2",name:BOTN[1],bot:solo.lv,team:1});s.players.push({id:"bot3",name:BOTN[2],bot:solo.lv,team:1});s.bn=3;}
  else{s.players.push({id:"bot1",name:BOTN[0],bot:solo.lv,team:1});s.bn=1;}
  room.solo_(s);window.G3CHAT.setRoom(null);room.act({t:"start"});
}
function soloOpen(){
  if(locked()) return;
  sheetOpen=false;$("mTitle").textContent="혼자 하기";
  function seg(id,k,list){return '<div class="seg" id="'+id+'">'+list.map(function(x){return '<button data-'+k+'="'+x[0]+'"'+(solo[k]===x[0]?' class="on"':'')+'>'+x[1]+'</button>';}).join("")+'</div>';}
  $("mBody").innerHTML='<h2>편</h2>'+seg("sVs","vs",[[1,"1:1"],[2,"2:2 (봇 동료와)"]])+'<h2>봇 수준</h2>'+seg("sLv","lv",[[1,"쉬움"],[2,"보통"],[3,"어려움"]])+'<h2>엔드 수</h2>'+seg("sEnds","ends",[[2,"2엔드"],[4,"4엔드"],[6,"6엔드"]])+'<h2>가드 보호</h2>'+seg("sFg","fg",[[0,"끔"],[1,"켬"]])+
    '<p class="dim" style="margin-top:8px">한 편이 엔드마다 돌 4개를 던집니다. 2:2 에서는 봇 동료와 번갈아 던지고, 동료 돌도 쓸 수 있어요.</p>'+(solo.fg?'<p class="dim" style="margin-top:6px">'+FGT(4)+'</p>':'')+pzRowHTML();
  $("mBtns").innerHTML='<button class="btn pri" id="mSolo">시작</button><button class="btn ghost" id="mClose">닫기</button>';$("modal").hidden=false;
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
  srvQuit();sweep(false);
  if(room){room.leave();room=null;}
  window.G3CHAT.setRoom(null);
  G=null;overFor=null;sheetOpen=false;$("modal").hidden=true;
  if(location.hash) history.replaceState(null,"",location.pathname+location.search);
  paint();startWatch();
}
function startWatch(){
  if(NODB||watch) return;
  watch=N.watchRooms("curling",me,function(list){
    var el=$("rooms");
    if(!list.length){el.innerHTML='<p class="dim">지금 열려 있는 방이 없습니다.</p>';return;}
    el.innerHTML=list.slice(0,12).map(function(r){var x='<button class="btn sm" data-code="'+esc(r.code)+'"><span>'+esc(r.name)+'의 방 · '+(+r.ends||4)+'엔드</span><span>'+(+r.n||0)+'/'+MAXP+' '+(r.st?"관전":"들어가기")+'</span></button>';return r.st?x:'<div class="rrow">'+x+'<button class="btn sm ghost rw" data-code="'+esc(r.code)+'" data-w="1">관전</button></div>';}).join("");
  });
}

/* ───── 연습·도전: 돌 하나로 푸는 문제 ─────
   문제는 puzzles.js. 푼 기록은 이 기기에만 남김(서버·순위·업적과 무관). 오늘의 문제는 한국 날짜마다 하나, 모두 같은 문제 */
var PZ=window.CURL_PZ||{C:[],D:[]};
function FGT(st){return "가드 보호: 엔드의 처음 "+(st===6?4:3)+"개 돌을 던지는 동안에는 하우스 앞에 선 상대 돌을 판 밖으로 쳐 낼 수 없어요. 쳐 내면 판을 되돌려요.";}
function pzDay(){return Math.floor((Date.now()+9*3600000)/86400000);}
function pzToday(){return PZ.D.length?pzDay()%PZ.D.length:0;}
function pzSave(){var o={c:{},d:0};try{o=JSON.parse(store("g3cu-pz"))||o;}catch(e){}o.c=o.c||{};return o;}
function pzName(z){return z.k==="D"?"오늘의 문제":"도전 "+(z.i+1);}
function pzRowHTML(){
  if(!PZ.C.length) return "";
  var s=pzSave(),n=0;PZ.C.forEach(function(_,i){if(s.c[i])n++;});
  return '<h2>연습 · 도전</h2><div class="pzrow"><button class="btn sm" id="pzDaily">오늘의 문제'+(s.d===pzDay()?" ✓":"")+'</button><button class="btn sm" id="pzList">도전 문제 '+n+'/'+PZ.C.length+'</button></div><p class="dim" style="margin-top:6px">돌 하나로 판을 푸는 문제예요. 오늘의 문제는 날마다 바뀌고 모두에게 같아요.</p>';
}
function pzListOpen(){
  var s=pzSave();$("mTitle").textContent="도전 문제";
  $("mBody").innerHTML='<div class="pzgrid">'+PZ.C.map(function(p,i){return '<button class="btn sm'+(s.c[i]?" ok":"")+'" data-pz="'+i+'"><b>'+(i+1)+(s.c[i]?" ✓":"")+'</b><small>'+p.need+'점 만들기</small></button>';}).join("")+'</div><p class="dim" style="margin-top:8px">뒤로 갈수록 어려워요.</p>';
  $("mBtns").innerHTML='<button class="btn ghost" id="pzBack">뒤로</button><button class="btn ghost" id="mClose">닫기</button>';$("modal").hidden=false;
}
function startPuzzle(k,i){
  var p=PZ[k]&&PZ[k][i];if(!p||locked()) return;
  $("modal").hidden=true;stopWatch();room=makeRoom();var s=newRoomState();s.pub=false;s.solo=true;s.pz={k:k,i:i,b:p.b,need:p.need};
  s.players.push({id:"bot1",name:BOTN[0],bot:2,team:1});s.bn=1;
  room.solo_(s);window.G3CHAT.setRoom(null);room.act({t:"start"});
  setTimeout(function(){if(G&&G.pz)toast("돌 하나로 "+p.need+"점 만들기","");},500);
}
function pzResult(){
  var z=G.pz,g=G.g,e=g.last&&g.last.end,got=e&&e.t===0?e.p:0,ok=got>=z.need;
  if(ok){var s=pzSave();if(z.k==="D")s.d=pzDay();else s.c[z.i]=1;store("g3cu-pz",JSON.stringify(s));SND.sfx("fin");}else SND.sfx("miss");
  sheetOpen=false;$("mTitle").textContent=pzName(z)+" · "+(ok?"성공!":"아쉬워요");
  $("mBody").innerHTML='<p>'+(ok?"빨강 "+got+"점. 잘했어요!":"빨강 "+got+"점이에요. "+z.need+"점이 필요해요.")+'</p>';
  $("mBtns").innerHTML=(ok&&z.k==="C"&&z.i+1<PZ.C.length?'<button class="btn pri" id="pzNext">다음 문제</button><button class="btn" id="pzRetry">다시 하기</button>':'<button class="btn'+(ok?"":" pri")+'" id="pzRetry">다시 하기</button><button class="btn ghost" id="mClose">판 보기</button>')+'<button class="btn ghost" id="mLeave">나가기</button>';
  $("modal").hidden=false;
}

/* ───── 그리기 ───── */
function show(id){["home","room","play","look"].forEach(function(k){$(k).hidden=k!==id;});document.body.classList.toggle("playing",id==="play");document.body.classList.toggle("looking",id==="look");if(window.PV&&PV.setHome)PV.setHome(id==="home"||id==="room");}
function myPi(){return G&&G.g?pIndex(G.g,me):-1;}
function myTeam(){var i=myPi();return i>=0&&!G.g.P[i].out?G.g.P[i].team:-1;}
var DEMO=[[.25,28.1,0,-2],[-.55,28.9,1,-3],[.1,25.6,0,-2],[.9,29.6,1,-3]];
function resetView(){vg=null;playN=-1;aimKey=ballKey="";endShow=null;sent=null;sweep(false);PV.stop();PV.aimOff();}
function idleIce(){if(PV.ready()){PV.setStones(DEMO);}}
function paint(){
  if(!G){if($("look").hidden){show("home");PV.setInfo(null);if(vg!=="home"&&PV.ready()){resetView();vg="home";idleIce();}}return;}
  if(room&&room.isHost()&&!G.solo) room.advertise(G.pub&&G.phase!=="over"?{code:G.code,name:(G.players[0]||{}).name||"",n:G.players.length,ends:G.opts.ends,st:G.phase==="lobby"?0:1}:null);
  if(G.phase==="lobby"){show("room");paintRoom();$("modal").hidden=true;overFor=null;sheetOpen=false;if(vg!=="lobby"&&PV.ready()){resetView();vg="lobby";idleIce();}return;}
  show("play");paintPlay();
}
function paintRoom(){
  var host=G.host===me;
  $("rCode").textContent=G.solo?"봇전":G.code;
  $("bCopy").hidden=!!G.solo;
  $("rPlayers").innerHTML=G.players.map(function(p){
    var r='<div class="p"><span class="dot" style="background:'+TEAMC[p.team?1:0]+'"></span><span class="nm">'+(window.G3DECO?window.G3DECO.nameHTML(p.name,p.u):esc(p.name))+'</span>';
    r+=(p.id===me||(host&&p.bot))?'<button class="tm" data-team="'+esc(p.id)+'">'+TEAMN[p.team?1:0]+' 편 ▸</button>':'<small>'+TEAMN[p.team?1:0]+' 편</small>';
    if(p.bot){
      if(host) r+='<select data-bot="'+esc(p.id)+'">'+[1,2,3].map(function(l){return '<option value="'+l+'"'+(p.bot===l?" selected":"")+'>'+LVN[l]+'</option>';}).join("")+'</select><button class="x" data-del="'+esc(p.id)+'" aria-label="봇 빼기">×</button>';
      else r+='<small>봇 · '+LVN[p.bot]+'</small>';
    }else r+='<small>'+(p.id===G.host?"방장":"")+(p.id===me?" (나)":"")+'</small>';
    return r+'</div>';
  }).join("");
  $("rHost").hidden=!host;
  $("bBot").disabled=G.players.length>=MAXP;
  Array.prototype.forEach.call($("oEnds").children,function(b){b.classList.toggle("on",+b.dataset.v===G.opts.ends);});
  Array.prototype.forEach.call($("oSt").children,function(b){b.classList.toggle("on",+b.dataset.v===G.opts.st);});
  Array.prototype.forEach.call($("oFg").children,function(b){b.classList.toggle("on",(+b.dataset.v===1)===!!G.opts.fg);});
  $("oPubL").hidden=!!G.solo;$("oPub").checked=!!G.pub;
  $("oDesc").textContent="빨강 편과 노랑 편이 번갈아 돌을 던져 하우스(과녁) 가운데에 더 가까이 붙입니다. 엔드마다 한 편이 "+G.opts.st+"개씩, "+G.opts.ends+"엔드. 가운데에 가장 가까운 돌의 편만, 상대 돌보다 가까운 돌 수만큼 점수를 받습니다. 같으면 연장 1엔드, 그래도 같으면 무승부. 2:2 는 같은 편이 돌을 나눠 던집니다.";
  $("oFgD").hidden=!G.opts.fg;$("oFgD").textContent=FGT(G.opts.st);
  var n=tcount(G),ok=canStart(G);
  $("rInfo").textContent=G.players.length<2?"두 명부터 할 수 있습니다. 봇을 넣어도 됩니다.":!ok?(n[0]>2||n[1]>2?"한 편은 두 명까지예요.":"빨강 편과 노랑 편에 한 명씩은 있어야 합니다."):host?"":"방장이 시작하기를 기다리는 중입니다.";
  $("bStart").hidden=!host;$("bStart").disabled=!ok;
}
function tname(g,t){return g.T[t].m.map(function(k){return g.P[k].name;}).join(" · ");}
function looksMap(){
  var m={};if(!G||!G.g) return m;
  G.g.P.forEach(function(p,i){var u=uidOf(p.id);if(u&&LK[u])m[i]={stone:LK[u].stone,broom:LK[u].broom};});
  return m;
}
/* 쓸기 기록: 방장이 모은 기록과 내가 막 누른 것을 합침(어느 하나라도 쓸고 있으면 쓸기) */
function mergeLog(a,b){
  if(!b.length) return a; if(!a.length) return b;
  var ks=[];a.concat(b).forEach(function(x){if(ks.indexOf(x[0])<0)ks.push(x[0]);});ks.sort(function(x,y){return x-y;});
  var out=[],prev=0;ks.forEach(function(k){var v=(D.swAt(a,k)||D.swAt(b,k))?1:0;if(v!==prev){out.push([k,v]);prev=v;}});
  return out;
}
function hostLog(n){if(G&&G.mv&&G.mv.n===n)return G.mv.log;var L=G&&G.g&&G.g.last;if(L&&L.n===n+1)return L.log||[];return [];}
/* 판을 화면에 맞춰 한 걸음 진행 */
function advance(){
  var g=G.g,mine=myPi(),key;
  if(!PV.ready()) return;
  if(vg!==G.gid){resetView();vg=G.gid;shown=g.n;}
  if(PV.busy()||endShow) return;
  var m=G.mv;
  if(g.n>shown){
    var L=g.last;
    if(g.n===shown+1&&L&&!L.timeout&&playN!==shown){startPlay(shown,L.bef,L.in,L.t,L.pi,0);return;}
    finishThrow();                                                         /* 다 보여 준 던지기 → 판 상태로 맞춤 */
    if(endShow) return;
  }
  if(m&&m.n===shown&&playN!==shown){startPlay(m.n,m.bef,m.in,m.t,m.pi,0);return;}
  if(m) return;
  key=G.gid+":"+g.n;
  if(ballKey!==key){ballKey=key;PV.setStones(g.b);turnAt=Date.now();}
  if(G.phase==="play"&&mine>=0&&D.who(g)===mine&&!sent){
    if(aimKey!==key){aimKey=key;aimReset();SND.sfx("turn");}
  }else if(aimKey){aimKey="";PV.aimOff();}
}
function startPlay(n,bef,inp,t,pi,late){
  playN=n;myLog=[];aimKey="";PV.aimOff();PV.setLooks(looksMap());
  if(pi===myPi())sent=null;
  PV.play({bef:bef,in:inp,team:t,o:pi,late:late,log:function(){return mergeLog(hostLog(n),myLog);},
    cb:function(){sweep(false);if(!G||!G.g)return;paint();}});
}
/* 던지기 하나가 다 끝남: 판 상태와 알림 */
function finishThrow(){
  var g=G.g,L=g.last;shown=g.n;playN=-1;myLog=[];sweep(false);ballKey="";
  if(!L||L.n!==g.n) return;
  /* 느린 다시 보기(한 번, 건너뛸 수 있음). 끝나면 알림과 엔드 점수로 이어짐 */
  if(rpKind(L)&&!document.hidden&&PV.replay({bef:L.bef,in:L.in,team:L.t,o:L.pi,log:L.log||[],cb:function(){if(rpDone)rpDone();}})){
    var gid=G.gid;endShow={rp:1};$("rp").hidden=false;
    rpDone=function(){rpDone=null;$("rp").hidden=true;if(PV.replaying())PV.stop();endShow=null;if(!G||!G.g||G.gid!==gid)return;afterThrow();paint();};
    return;
  }
  afterThrow();
}
var rpDone=null;
function afterThrow(){
  var g=G.g,L=g.last;if(!L) return;
  if(L.fg){toast("가드 보호 · 돌을 되돌렸어요","bad");SND.sfx("miss");}
  else
  if(L.timeout){toast(g.P[L.pi].name+" 시간 초과","bad");SND.sfx("bust");}
  else if(L.short){toast("호그 선을 못 넘어 빠졌어요","bad");SND.sfx("miss");}
  else if(L.tout){toast("판 밖으로 나갔어요","bad");}
  else if(L.gone&&L.gone.length){var opp=L.gone.filter(function(x){return x!==L.t;}).length;if(opp)toast(opp>1?"더블 테이크아웃!":"쳐 냈어요!","good");}
  else if(L.rest&&D.dist(L.rest)<=C.RINGS[3]+C.R){toast("버튼!","good");SND.sfx("good");}
  if(L.end){
    var e=L.end;endShow={until:Date.now()+2800};PV.setStones(e.b);
    setTimeout(function(){toast(e.t<0?"블랭크 엔드 (점수 없음)":TEAMN[e.t]+" 편 "+e.p+"점",e.t<0?"":"good");SND.sfx(e.t<0?"turn":"fin");},600);
    setTimeout(function(){endShow=null;ballKey="";if(G&&G.g)paint();},2800);
  }
}
function paintPlay(){
  fetchLooks();
  var g=G.g,mine=myPi();
  advance();
  var caught=!PV.busy()&&!endShow&&shown===g.n&&!G.mv,w=D.who(g),can=caught&&G.phase==="play"&&w>=0&&w===mine&&!sent;
  $("ctl").classList.toggle("off",!can);$("mini").classList.toggle("off",!can);
  $("hMode").textContent=G.pz?pzName(G.pz):"컬링 · "+((g.over?"끝":g.end>g.ends?"연장 엔드":g.end+"/"+g.ends+" 엔드"));
  var fgT=!G.pz&&D.fgOn(g)&&!g.over?"· 가드 보호 "+(g.fg-g.k):"";if($("hFg").textContent!==fgT)$("hFg").textContent=fgT;
  $("hChips").innerHTML=[0,1].map(function(t){
    var left=D.left(g,t),dots="";for(var i=0;i<g.st;i++)dots+=i<left?"●":"○";
    return '<div class="chip'+(t===myTeam()?" me":"")+(!g.over&&D.teamNow(g)===t?" view":"")+'" style="--c:'+TEAMC[t]+'"><span class="n">'+g.T[t].m.map(function(k){return dnm(g.P[k].name,g.P[k].id)+(g.P[k].out?" (나감)":"");}).join(" · ")+'</span><span class="s">'+g.T[t].pts+'<small>점</small><span class="dots">'+dots+'</span>'+(g.ham===t&&!g.over?'<span class="ham">해머</span>':'')+'</span></div>';
  }).join("");
  PV.setInfo({p:[g.T[0].pts,g.T[1].pts],left:[D.left(g,0),D.left(g,1)],st:g.st,end:g.end,ends:g.ends,pz:G.pz?1:0});
  var ft=$("fTurn"),h,sw=sweepable();
  $("bSweep").hidden=!sw;
  if(sw) h="같은 편 돌이에요 · 화면을 문질러 쓸면 더 멀리, 덜 휘어요";
  else if(endShow&&endShow.rp) h="다시 보기";
  else if(PV.busy()){var pp=g.P[playPi()];h=pp?dnm(pp.name,pp.id)+"의 돌":"&nbsp;";}
  else if(endShow) h="엔드 끝";
  else if(!caught) h=sent?"보내는 중…":"&nbsp;";
  else if(G.phase==="over"&&G.pz) h="&nbsp;";
  else if(can&&G.pz) h="돌 하나로 "+G.pz.need+"점을 만드세요";
  else if(G.phase==="over") h='<span>판이 끝났습니다</span><button class="btn sm" id="bRes">결과 보기</button>';
  else if(can) h="내 차례 · 방향·회전·힘을 고르고 던지세요";
  else h=dnm(g.P[w].name,g.P[w].id)+"의 차례"+(mine<0?" (구경 중)":"");
  if(ft._h!==h){ft._h=h;ft.innerHTML=h;}
  fitPad();miniDraw();
  srvSync();
  if(G.phase==="over"&&overFor!==G.gid&&caught&&G.pz){overFor=G.gid;PV.aimOff();pzResult();}
  else if(G.phase==="over"&&overFor!==G.gid&&caught){overFor=G.gid;PV.aimOff();setTimeout(function(){if(G&&G.phase==="over")openSheet(true);},400);SND.sfx("over");if(g.win>=0&&g.win===myTeam())party();srvPractice();}
  else if(sheetOpen&&caught&&!G.pz) openSheet(G.phase==="over");
}
function playPi(){var m=G&&G.mv;if(m&&m.n===playN)return m.pi;var L=G&&G.g&&G.g.last;return L&&L.n===playN+1?L.pi:0;}
function playTeam(){var m=G&&G.mv;if(m&&m.n===playN)return m.t;var L=G&&G.g&&G.g.last;return L&&L.n===playN+1?L.t:-1;}
function party(){if(Q.has("noassets"))return;var d=document.createElement("div");d.id="party";document.body.appendChild(d);setTimeout(function(){d.remove();},3600);}
function toast(t,cls){var el=$("toast");el.textContent=t;el.className="on "+(cls||"");clearTimeout(toastT);toastT=setTimeout(function(){el.className="";},1800);}

/* ───── 겨누기 ───── */
var aim={x:-1.2,y:C.TEE,c:1,s:475,moved:false};
/* 힘 막대(0~1000) ↔ 빠르기: 앞 10% 는 호그 선 못 넘음, 다음 50% 는 드로우(가드~하우스 뒤), 나머지는 쳐 내기 */
function s2v(s){s=Math.max(0,Math.min(1000,s));return s<100?2.4+s/100*.3:s<600?2.7+(s-100)/500*.48:3.18+(s-600)/400*1.82;}
function zone(v){var d=v*v/(2*C.F);return d<C.HOG+C.R?"약함 · 호그 선을 못 넘어요":d<C.GUARD?"가드 (하우스 앞)":d<=C.BACK+C.R?"드로우 (하우스 안)":v<3.9?"가볍게 쳐 내기":"세게 쳐 내기";}
function aimReset(){if(!aim.moved)aim.x=-1.2*aim.c;aimApply();}
function aimApply(){
  var v=s2v(aim.s);$("wt").value=aim.s;$("wtL").textContent="힘 "+Math.round(aim.s/10)+" · "+zone(v);
  Array.prototype.forEach.call($("oCurl").children,function(b){b.classList.toggle("on",+b.dataset.c===aim.c);});
  drPaint();
  PV.aimOn({x:aim.x,y:aim.y,c:aim.c,v:v,broom:(SHOP.eq.broom||"classic")});miniDraw();
}
function setBroom(x,y){aim.x=Math.max(-C.W+.1,Math.min(C.W-.1,x));aim.y=Math.max(C.HOG,Math.min(C.BACK+2,y));aim.moved=true;PV.setAim({x:aim.x,y:aim.y});drPaint();miniDraw();}
/* 방향 막대: 던지는 각도(옆으로/앞으로 ×1000). 브룸은 같은 깊이에서 그 방향으로 옮김 */
function drPaint(){
  var u=Math.round(aim.x/aim.y*1000),el=$("dr");if(+el.value!==u)el.value=u;
  var deg=Math.abs(Math.atan(aim.x/aim.y)*180/Math.PI);
  $("drL").textContent="방향 "+(deg<.05?"가운데":(aim.x<0?"왼쪽 ":"오른쪽 ")+deg.toFixed(1)+"°");
}
function setDir(u){u=Math.max(-.08,Math.min(.08,u));setBroom(u*aim.y,aim.y);}
PV.onPick=function(x,y){if(canAim())setBroom(x,y);};
function canAim(){return !$("ctl").classList.contains("off");}
function doThrow(){
  if(!G||G.phase!=="play"||G.mv||sent||PV.busy()||shown!==G.g.n||!canAim()) return;
  var g=G.g,mine=myPi();if(mine<0||D.who(g)!==mine) return;
  var q=D.clampIn({u:aim.x/aim.y,v:s2v(aim.s),c:aim.c});
  sent={n:g.n,at:Date.now(),a:{t:"throw",n:g.n,in:q},tries:1};
  PV.aimOff();aimKey="";room.act(sent.a);paint();
}
/* ───── 쓸기 ───── */
function sweepable(){
  if(!G||!G.g||!PV.busy()||playN<0) return false;
  var t=myTeam(),th=PV.thrown();
  return t>=0&&t===playTeam()&&!!th&&th[2];
}
function sweep(onp){
  onp=!!onp;if(onp===swOn) return;
  if(onp&&!sweepable()) return;
  swOn=onp;$("bSweep").classList.toggle("on",onp);
  var s=PV.step();
  if(playN>=0&&s>=0){var last=myLog.length?myLog[myLog.length-1][0]:0;myLog.push([Math.max(last,s),onp?1:0]);}
  if(room&&playN>=0&&s>=0)room.act({t:"sw",n:playN,on:onp?1:0,s:s});
}
/* 손가락·마우스로 화면(얼음이나 쓸기 판)을 문지르면 쓸기. 문지르기를 멈추고 잠깐 지나면 멈춤.
   키보드는 스페이스를 누르고 있는 동안 쓸기 */
var rub={id:null,x:0,y:0,acc:0,t:0,last:0},swKey=false,RUB_ON=46,RUB_OFF=260;
function rubDown(e){if(!sweepable()||rub.id!==null)return;e.preventDefault();rub.id=e.pointerId;rub.x=e.clientX;rub.y=e.clientY;rub.acc=0;rub.t=performance.now();try{e.target.setPointerCapture(rub.id);}catch(_){}}
function rubMove(e){
  if(rub.id!==e.pointerId)return;
  var now=performance.now(),dx=e.clientX-rub.x,dy=e.clientY-rub.y;rub.x=e.clientX;rub.y=e.clientY;
  rub.acc=Math.max(0,rub.acc-(now-rub.t)*.18)+Math.sqrt(dx*dx+dy*dy);rub.t=now;   /* 최근에 움직인 거리 */
  if(rub.acc>=RUB_ON){rub.last=now;if(!swOn)sweep(true);}
  if(swOn&&!swKey&&PV.rub)PV.rub(dx/36);
}
function rubUp(e){if(rub.id!==e.pointerId)return;rub.id=null;rub.acc=0;if(swOn&&!swKey)sweep(false);}
function rubTick(){if(swOn&&!swKey&&performance.now()-rub.last>RUB_OFF)sweep(false);}
[$("bSweep"),$("cv")].forEach(function(el){
  el.addEventListener("pointerdown",rubDown);el.addEventListener("pointermove",rubMove);
  ["pointerup","pointercancel","lostpointercapture"].forEach(function(k){el.addEventListener(k,rubUp);});
});
$("bSweep").addEventListener("contextmenu",function(e){e.preventDefault();});
setInterval(function(){if(swOn)rubTick();},80);
window.addEventListener("keydown",function(e){
  if(!G||G.phase!=="play"||/INPUT|SELECT|TEXTAREA/.test((e.target||{}).tagName||""))return;
  if(e.code==="Space"){e.preventDefault();if(!e.repeat){swKey=true;sweep(true);}return;}
  if(!canAim())return;
  if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();setBroom(aim.x+(e.key==="ArrowLeft"?-1:1)*(e.shiftKey?.02:.1),aim.y);}
  else if(e.key==="ArrowUp"||e.key==="ArrowDown"){e.preventDefault();aim.s=Math.max(0,Math.min(1000,aim.s+(e.key==="ArrowUp"?1:-1)*(e.shiftKey?1:5)));aimApply();}
  else if(e.key==="Enter")doThrow();
});
window.addEventListener("keyup",function(e){if(e.code==="Space"){swKey=false;sweep(false);}});
window.addEventListener("blur",function(){swKey=false;rub.id=null;sweep(false);});

/* ───── 하우스 지도 ───── */
var MY0=C.HOG-.5,MY1=C.BACK+1.2;
function miniDraw(){
  var cv=$("mini");if(!cv||$("play").hidden) return;
  var tv=PV.topView();cv.style.visibility=tv?"hidden":"";if(tv)return;   /* 위에서 보는 동안은 같은 그림이라 지도를 숨김 */
  var r=cv.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1),w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);
  if(!w||!h) return;
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
  var x=cv.getContext("2d"),sx=w/(2*C.W),sy=h/(MY1-MY0);
  function X(v){return w/2+v*sx;}function Y(v){return h-(v-MY0)*sy;}
  var sh=PV.SHEETS[SHOP.eq.sheet]||PV.SHEETS.classic;
  x.fillStyle=sh.ice;x.fillRect(0,0,w,h);
  [[C.RINGS[0],sh.o],[C.RINGS[1],sh.ice],[C.RINGS[2],sh.i],[C.RINGS[3],sh.ice]].forEach(function(a){x.beginPath();x.ellipse(X(0),Y(C.TEE),a[0]*sx,a[0]*sy,0,0,7);x.fillStyle=a[1];x.fill();});
  x.strokeStyle="#c0392b";x.lineWidth=2*dpr;x.beginPath();x.moveTo(0,Y(C.HOG));x.lineTo(w,Y(C.HOG));x.stroke();
  x.strokeStyle="#33415c";x.lineWidth=1*dpr;x.beginPath();x.moveTo(0,Y(C.TEE));x.lineTo(w,Y(C.TEE));x.moveTo(0,Y(C.BACK));x.lineTo(w,Y(C.BACK));x.moveTo(X(0),0);x.lineTo(X(0),h);x.stroke();
  var st=PV.busy()&&PV.sim(),list=[];
  if(st) st.s.forEach(function(a){if(!a.out)list.push([a.x,a.y,a.t]);});
  else if(G&&G.g) (endShow&&G.g.last&&G.g.last.end?G.g.last.end.b:G.g.b).forEach(function(a){list.push(a);});
  else DEMO.forEach(function(a){list.push(a);});
  list.forEach(function(a){if(a[1]<MY0-.3)return;x.beginPath();x.arc(X(a[0]),Y(a[1]),Math.max(3*dpr,C.R*sx),0,7);x.fillStyle=TEAMC[a[2]];x.fill();x.strokeStyle="#222";x.lineWidth=dpr;x.stroke();});
  if(canAim()){x.strokeStyle="#2c7be5";x.lineWidth=2*dpr;x.beginPath();x.arc(X(aim.x),Y(Math.min(aim.y,MY1)),6*dpr,0,7);x.stroke();x.beginPath();x.moveTo(X(aim.x)-9*dpr,Y(aim.y));x.lineTo(X(aim.x)+9*dpr,Y(aim.y));x.stroke();}
}
(function(){
  var cv=$("mini"),id=null;
  function at(e){var r=cv.getBoundingClientRect();setBroom(((e.clientX-r.left)/r.width-.5)*2*C.W,MY0+(1-(e.clientY-r.top)/r.height)*(MY1-MY0));}
  cv.addEventListener("pointerdown",function(e){if(!canAim())return;e.preventDefault();id=e.pointerId;try{cv.setPointerCapture(id);}catch(_){}at(e);});
  cv.addEventListener("pointermove",function(e){if(id===e.pointerId&&canAim())at(e);});
  ["pointerup","pointercancel"].forEach(function(k){cv.addEventListener(k,function(e){if(id===e.pointerId)id=null;});});
})();
setInterval(function(){if(PV.busy()&&!$("play").hidden){miniDraw();if(G&&G.g){var b=sweepable();if($("bSweep").hidden===b){$("bSweep").hidden=!b;if(!b)sweep(false);paint();}}}},120);

/* ───── 점수표 ───── */
function sheetHTML(){
  var g=G.g,n=Math.max(g.ends+g.extra,g.hist.length),h='<div class="sheetwrap"><table class="sheet ends"><thead><tr><th>편</th>';
  for(var e=1;e<=n;e++)h+='<th>'+(e>g.ends?"연장":e)+'</th>';
  h+='<th>합계</th></tr></thead><tbody>';
  [0,1].forEach(function(t){
    h+='<tr'+(t===myTeam()?' class="me"':'')+'><td class="nm"><span style="color:'+TEAMC[t]+'">●</span> '+TEAMN[t]+'</td>';
    for(var e=0;e<n;e++){var r=g.hist[e];h+='<td class="num">'+(r?r.s[t]:"")+'</td>';}
    h+='<td class="big">'+g.T[t].pts+'</td></tr>';
  });
  h+='</tbody></table></div><div class="sheetwrap" style="margin-top:8px"><table class="sheet"><thead><tr><th>이름</th><th>던짐</th><th>하우스</th><th>버튼</th><th>쳐 냄</th></tr></thead><tbody>';
  var mine=myPi();
  g.P.forEach(function(p,k){h+='<tr'+(k===mine?' class="me"':'')+'><td class="nm"><span style="color:'+TEAMC[p.team]+'">●</span> '+dnm(p.name,p.id,1)+(p.out?' <small class="dim">나감</small>':'')+'</td><td class="num">'+p.thr+'</td><td class="num">'+p.inh+'</td><td class="num">'+p.btn+'</td><td class="num">'+p.tko+'</td></tr>';});
  return h+'</tbody></table></div>';
}
function openSheet(final){
  sheetOpen=true;var g=G.g;
  $("mTitle").textContent=(final?(g.win>=0?"결과 · "+TEAMN[g.win]+" 편 승리 · "+tname(g,g.win):"결과 · 무승부"):"점수표")+" · "+g.T[0].pts+" : "+g.T[1].pts;
  $("mBody").innerHTML=(final&&g.why?'<p class="dim" style="margin-bottom:8px">'+esc(g.why)+'</p>':'')+sheetHTML();
  var b="";
  if(final){
    b+=G.host===me?'<button class="btn pri" id="mAgain">한 판 더</button>':'<p class="dim" style="flex:1 1 100%">방장이 다시 시작하기를 기다리는 중입니다.</p>';
    b+='<button class="btn ghost" id="mLeave">나가기</button><button class="btn ghost" id="mClose">판 보기</button>';
  }else b='<button class="btn" id="mClose">닫기</button>';
  $("mBtns").innerHTML=b;$("modal").hidden=false;
}

/* ───── 서버 전적 ─────
   로그인한 사람이 둘 이상인 판(1:1, 2:2): 시작할 때 자리를 잡고(g3cu_open), 끝나면 각자 결과를 알립니다(g3cu_report).
   알린 결과가 서로 맞을 때만 서버가 기록합니다(g3cu_close, game='curling'). 업적은 g3cu_claim.
   서버 SQL(_sql/curling/g3-15-curling.sql)이 아직 없거나 안 되면 기록만 안 남습니다. */
var SRV=!NODB&&(((N.NS==="live"||(N.PV&&N.NS==="pv"))&&!/^zz/i.test(me))||(Q.has("srv")&&!N.PV)),sv=null,pracFor=null;
function rpc(n,a){return N.sb().then(function(c){return c.rpc(n,a);}).then(function(r){if(r.error)throw r.error;return r.data;});}
function scid(x){return String(x||me).toLowerCase().replace(/[^a-z0-9]/g,"").slice(0,40);}
function humans(g){var n=0;for(var i=0;i<g.P.length;i++)if(!g.P[i].bot)n++;return n;}
function steals(g,t){return g.hist.filter(function(r){return r.stole&&r.s[t]>0;}).length;}
/* 모두의 기기에서 똑같이 나오는 결과: {자리: {r 등수(무승부면 둘 다 1), p 편 점수, o 상대 점수, h 하우스, b 버튼, k 쳐 냄, d 두 개 쳐 냄, s 스틸, e 최고 엔드, dr 무승부, tm 2:2}} */
function stats(g,p){var t=p.team,r=D.ranking(g).filter(function(x){return x.t===t;})[0];
  return {r:r.rank,p:g.T[t].pts,o:g.T[1-t].pts,h:p.inh,b:p.btn,k:p.tko,d:p.dbl,s:steals(g,t),e:p.best,dr:g.win<0?1:0,tm:g.T[t].m.length>1||g.T[1-t].m.length>1?1:0};}
function resultOf(g){var o={};g.P.forEach(function(p){if(!p.bot)o[scid(p.id)]=stats(g,p);});return o;}
function srvSync(){
  if(!SRV||!G||!G.g||G.solo) return;
  var g=G.g,mine=myPi(); if(mine<0||humans(g)<2||scid().length<8) return;
  var key=G.code+":"+G.gid,s=sv;
  if(!s||s.key!==key){
    s=sv={key:key,secret:null,dead:false,done:false};
    rpc("g3cu_open",{p_key:key,p_cid:scid(),p_ends:g.ends,p_st:g.st}).then(function(d){if(d&&d.secret){s.secret=d.secret;if(G&&G.g)srvSync();}else s.dead=true;},function(){s.dead=true;});
    return;
  }
  if(G.phase==="over"&&s.secret&&!s.dead&&!s.done){s.done=true;
    rpc("g3cu_report",{p_key:s.key,p_cid:scid(),p_secret:s.secret,p_res:resultOf(g)}).then(function(){srvClose(s,0);},function(){});}
}
function srvClose(s,n){
  rpc("g3cu_close",{p_key:s.key,p_cid:scid(),p_secret:s.secret}).then(function(r){
    if(r&&r.wait&&n<30) setTimeout(function(){srvClose(s,n+1);},4000); else srvAfter(r&&r.saved>0);
  },function(){if(n<6)setTimeout(function(){srvClose(s,n+1);},5000);});
}
function srvQuit(){var s=sv;if(s&&s.secret&&!s.done&&G&&G.phase==="play"&&s.key===G.code+":"+G.gid){s.done=true;rpc("g3cu_report",{p_key:s.key,p_cid:scid(),p_secret:s.secret,p_res:null}).then(null,function(){});}}
/* 봇하고만 한 판(사람은 나 혼자): 로그인한 사람은 결과를 올립니다(적은 포인트, 하루 상한) */
function srvPractice(){
  if(!SRV||!acct||!G||!G.g||pracFor===G.gid) return;
  var g=G.g,mine=myPi(); if(mine<0||humans(g)!==1) return;
  pracFor=G.gid;
  var lv=3,i,st=stats(g,g.P[mine]);
  for(i=0;i<g.P.length;i++) if(g.P[i].bot&&g.P[i].team!==g.P[mine].team) lv=Math.min(lv,g.P[i].bot);
  rpc("g3_practice_add",{p_game:"curling",p_mode:g.ends+"-"+g.st,p_key:(G.code||"solo")+"-"+G.gid,p_level:lv===1?"easy":lv===3?"hard":"normal",
    p_bots:g.P.length-1,p_rank:st.r,p_score:st.p,p_stat:st}).then(function(){srvAfter(true);},function(){});
}
function srvAfter(saved){
  if(!acct||!saved) return;
  rpc("g3cu_claim",{}).then(function(a){
    if(a&&a.length) say("업적 달성: "+a.map(function(x){return x.name+" (+"+x.points+"P)";}).join(", "));
    return rpc("claim_level_rewards",{});
  }).then(function(l){if(l&&l.length) setTimeout(function(){say("레벨 보상: "+l.map(function(x){return x.name;}).join(", "));},2800);},function(){});
}

/* ───── 순위 · 전적 · 업적 화면 ───── */
var recTab="rank",recPer="week";
var PERN={day:"오늘",week:"이번 주",month:"이번 달",all:"전체"};
function recOpen(){
  sheetOpen=false;$("mTitle").textContent="컬링 기록";
  $("mBody").innerHTML='<div class="seg" id="recTabs">'+[["rank","순위"],["best","승률"],["hist","내 전적"],["ach","업적"]].map(function(t){return '<button data-tab="'+t[0]+'"'+(recTab===t[0]?' class="on"':'')+'>'+t[1]+'</button>';}).join("")+'</div>'+
    '<div class="seg" id="recPer" style="margin-top:6px"'+(recTab==="rank"||recTab==="best"?"":" hidden")+'>'+Object.keys(PERN).map(function(k){return '<button data-per="'+k+'"'+(recPer===k?' class="on"':'')+'>'+PERN[k]+'</button>';}).join("")+'</div><div id="recBox" class="sheetwrap" style="margin-top:8px;min-height:120px"><p class="dim">불러오는 중…</p></div>';
  $("mBtns").innerHTML='<button class="btn" id="mClose">닫기</button>';$("modal").hidden=false;
  var tab=recTab,per=recPer,box=$("recBox");
  function put(h){if(recTab===tab&&recPer===per&&$("recBox")===box)box.innerHTML=h;}
  function none(t){put('<p class="dim">'+t+'</p>');}
  function fail(){none("기록을 불러오지 못했습니다. (서버 준비 중이거나 인터넷 문제)");}
  if(NODB){none("서버를 쓰지 않는 시험 주소입니다.");return;}
  if((tab==="hist")&&!acct){none("로그인하면 내 전적이 남습니다.");return;}
  if(tab==="rank") rpc("g3_rank_board",{p_game:"curling",p_period:per,p_friends:false}).then(dprep).then(function(a){
    if(!a||!a.length) return none("아직 기록이 없습니다. 사람끼리 한 판(로그인한 사람 2명 이상)이 순위에 들어갑니다.");
    put('<table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>1등</th><th>판 수</th><th>평균 등수</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm">'+rkn(r)+'</td><td class="big">'+r.wins+'</td><td class="num">'+r.games+'</td><td class="num">'+r.avg_rank+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else if(tab==="best") rpc("g3cu_rate_board",{p_period:per}).then(dprep).then(function(a){
    if(!a||!a.length) return none("아직 기록이 없습니다. 사람끼리 3판 이상 한 사람의 승률입니다.");
    put('<table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>승률</th><th>판 수</th><th>최고 엔드</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm">'+rkn(r)+'</td><td class="big">'+(+r.rate)+'%</td><td class="num">'+(+r.games)+'</td><td class="num">'+(+r.best)+'점</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else if(tab==="hist") rpc("g3_my_history",{p_game:"curling",p_limit:30}).then(function(a){
    if(!a||!a.length) return none("아직 전적이 없습니다.");
    var BL={"bot:easy":"봇전 쉬움","bot:normal":"봇전 보통","bot:hard":"봇전 어려움",match:"대전"};
    put('<table class="sheet"><thead><tr><th>날짜</th><th>종류</th><th>결과</th><th>점수</th><th>하우스</th></tr></thead><tbody>'+a.map(function(r){
      var d=new Date(r.at),st=r.stat||{};
      return '<tr><td class="num">'+(d.getMonth()+1)+"/"+d.getDate()+'</td><td>'+(BL[r.kind]||"")+'</td><td>'+(st.dr?"무승부":+r.rank===1?"승":"패")+'</td><td class="big">'+(+r.score)+':'+(+st.o||0)+'</td><td class="num">'+(+st.h||0)+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else N.sb().then(function(c){
    return Promise.all([c.from("achievements").select("id,name,descr,hidden,points,sort").eq("game","curling").order("sort"),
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

/* ───── 소리 ───── */
PV.onEvent=function(n,v){if(n==="throw")SND.sfx("cthrow");else if(n==="hit")SND.sfx(v>.3?"chit":"chit2");else if(n==="out")SND.sfx("cout");else if(n==="sweep")SND.sfx("csweep");};
function sndLabel(){var t=SND.label();$("bSnd").textContent=t;$("bSnd0").textContent=t;}

/* ───── 꾸미기: 상점 + 사람마다 자기 돌·브룸 보이기(시트는 나에게만) ───── */
var CAT={stone:{kind:"custone",list:[["classic","회색 화강암"],["ocean","바다"],["jade","옥"],["rose","장미 화강암"],["night","밤하늘"],["gold","황금 띠"],["aurora","오로라"],["ember","불씨"]]},
  broom:{kind:"cubroom",list:[["classic","기본 브룸"],["red","빨강"],["sky","하늘"],["lime","라임"],["violet","보라"],["gold","황금"],["ember","불씨"]]},
  sheet:{kind:"cusheet",list:[["classic","기본 시트"],["green","초록 고리"],["violet","보라 고리"],["sunset","노을"],["night","밤 경기장"],["rink","얼음 궁전"]]}};
var ACHN={cu_three:"업적 ‘한 엔드 3점’",cu_wins10:"업적 ‘빙판 단골’"};
var SLOT={custone:"stone",cubroom:"broom",cusheet:"sheet"},BASEL={stone:"classic",broom:"classic",sheet:"classic"};
function known(tab,k){return CAT[tab].list.some(function(x){return x[0]===k;});}
var LK={},SHOP={tab:"stone",sel:{},by:{},owned:{},eq:Object.assign({},BASEL),bal:null,busy:false,arm:null};
function rowsToLooks(rows){(rows||[]).forEach(function(r){var t=SLOT[r.slot],k=r.data&&r.data.k;if(!t||!known(t,k))return;(LK[r.user_id]=LK[r.user_id]||{})[t]=k;});}
var LKQ={};
function fetchLooks(){
  if(NODB||!G) return;
  var ids=[];G.players.forEach(function(p){if(p.u&&ids.indexOf(p.u)<0&&!LKQ[p.u])ids.push(p.u);});
  if(acct&&ids.indexOf(acct.uid)<0&&!LKQ[acct.uid])ids.push(acct.uid);
  if(!ids.length) return;
  ids.forEach(function(u){LKQ[u]=1;});
  rpc("g3_looks",{ids:ids}).then(function(rows){ids.forEach(function(u){LK[u]=LK[u]||{};});rowsToLooks(rows);PV.setLooks(looksMap());if(G&&G.phase==="play")paint();},function(){ids.forEach(function(u){delete LKQ[u];});});
}
function myLookLoad(){
  if(NODB||!acct) return Promise.resolve();
  return G3LOAD.wait(rpc("g3_looks",{ids:[acct.uid]}),5000).then(function(rows){LK[acct.uid]={};rowsToLooks(rows);SHOP.eq=Object.assign({},BASEL,LK[acct.uid]);if($("look").hidden)myLook();},function(){});
}
function shopLoad(){
  if(NODB) return Promise.resolve();
  return N.sb().then(function(c){
    var jobs=[c.from("items").select("id,kind,name,price,data").in("kind",["custone","cubroom","cusheet"])];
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
function myLook(){PV.setSheet(SHOP.eq.sheet||"classic");miniDraw();}
function swatch(t,k){
  if(t==="stone"){var a=PV.STONES[k];return "radial-gradient(circle at 50% 50%,"+a.band+" 0 18%,"+a.g+" 20% 62%,"+a.band+" 64% 70%,"+a.d+" 72%)";}
  if(t==="broom"){var b=PV.BROOMS[k];return "linear-gradient(160deg,"+b.s+" 0 40%,"+b.h+" 40%)";}
  var s=PV.SHEETS[k];return "radial-gradient(circle,"+s.ice+" 0 14%,"+s.i+" 15% 34%,"+s.ice+" 35% 52%,"+s.o+" 53% 72%,"+s.ice+" 73%)";
}
function lookPaint(){
  Array.prototype.forEach.call($("lkTabs").children,function(b){b.classList.toggle("on",b.dataset.t===SHOP.tab);});
  var t=SHOP.tab,sel=SHOP.sel[t],b=$("lkAct"),s=shopState(t,sel);
  $("lkList").innerHTML=CAT[t].list.map(function(it){
    var q=shopState(t,it[0]);
    return '<button data-k="'+it[0]+'" class="'+(sel===it[0]?"on ":"")+"s-"+q.st+'"><i style="background:'+swatch(t,it[0])+'"></i><span>'+it[1]+'</span><small>'+(q.st==="eq"?"장착 중":q.txt)+'</small></button>';
  }).join("");
  $("lkNote").textContent=t==="sheet"?"시트는 나에게만 보여요":"돌과 브룸은 판에서 모두에게 보여요";
  $("lkBal").textContent=NODB?"시험 주소 · 입혀 보기만":!acct?"로그인하면 사고 장착할 수 있어요":SHOP.bal==null?"":"내 포인트 "+SHOP.bal.toLocaleString()+"P";
  b.hidden=false;var can=acct&&!NODB&&!SHOP.busy;
  if(s.st==="eq"){b.textContent="장착 중";b.disabled=true;}
  else if(s.st==="own"){b.textContent="장착";b.disabled=!can;}
  else if(s.st==="buy"){var short=SHOP.bal!=null&&SHOP.bal<s.it.price;b.textContent=short?"포인트 부족 ("+s.it.price+"P)":SHOP.arm===s.it.id?"한 번 더 누르면 삽니다":"사기 "+s.it.price+"P";b.disabled=!can||short;}
  else{b.textContent=s.st==="rew"?s.txt:"준비 중";b.disabled=true;}
}
function lookNow(){PV.setSheet(SHOP.sel.sheet||"classic");PV.setShow(SHOP.tab,SHOP.sel.stone||"classic",SHOP.sel.broom||"classic");}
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
  if(locked()||!PV.ready())return;
  SHOP.sel=Object.assign({},SHOP.eq);SHOP.arm=null;
  show("look");lookPaint();PV.setPad(56,$("look").querySelector(".lkSheet").offsetHeight,0);lookNow();
  shopLoad().then(function(){if(!$("look").hidden)lookPaint();});
}
function lookClose(){PV.setShow(null);myLook();vg=null;show("home");paint();fitPad();}
on("bLook","click",lookOpen);on("lkBack","click",lookClose);on("lkAct","click",lookAct);
$("lkTabs").addEventListener("click",function(e){var b=e.target.closest("button");if(b){SHOP.tab=b.dataset.t;SHOP.arm=null;lookNow();lookPaint();}});
$("lkList").addEventListener("click",function(e){var b=e.target.closest("button");if(b)lookPick(b.dataset.k);});

/* ───── 버튼 ───── */
on("bSolo","click",soloOpen);on("bMake","click",startRoom);
on("bJoin","click",function(){joinRoom($("code").value);});
on("rooms","click",function(e){var b=e.target.closest("[data-code]");if(b){if(b.dataset.w==="1")N.wantWatch=1;joinRoom(b.dataset.code);}});
on("bLeave","click",leave);
on("bQuit","click",function(){if(G&&G.phase==="play"&&!confirm("판에서 나갈까요?"))return;leave();});
on("bStart","click",function(){room.act({t:"start"});});
on("bBot","click",function(){room.act({t:"bot+"});});
on("rPlayers","click",function(e){var t=e.target.closest("[data-team]");if(t){room.act({t:"team",id:t.dataset.team});return;}var b=e.target.closest("[data-del]");if(b)room.act({t:"bot-",id:b.dataset.del});});
on("rPlayers","change",function(e){var s=e.target.closest("[data-bot]");if(s)room.act({t:"botlv",id:s.dataset.bot,lv:+s.value});});
on("oEnds","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",ends:+b.dataset.v});});
on("oSt","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",st:+b.dataset.v});});
on("oFg","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",fg:b.dataset.v==="1"});});
on("rpSkip","click",function(){if(rpDone)rpDone();});
on("oPub","change",function(e){room.act({t:"opts",pub:e.target.checked});});
on("bCopy","click",function(){
  var u=location.origin+location.pathname+location.search+"#"+G.code;
  if(navigator.clipboard) navigator.clipboard.writeText(u).then(function(){say("초대 링크를 복사했습니다.");},function(){say(u);}); else say(u);
});
on("fTurn","click",function(e){if(e.target.id==="bRes")openSheet(true);});
on("bThrow","click",doThrow);
on("wt","input",function(e){aim.s=+e.target.value;aimApply();});
on("dr","input",function(e){setDir(+e.target.value/1000);});
on("drM","click",function(){setDir(Math.round(aim.x/aim.y*1000-2)/1000);});
on("drP","click",function(){setDir(Math.round(aim.x/aim.y*1000+2)/1000);});
on("wtM","click",function(){aim.s=Math.max(0,aim.s-5);aimApply();});
on("wtP","click",function(){aim.s=Math.min(1000,aim.s+5);aimApply();});
on("oCurl","click",function(e){var b=e.target.closest("[data-c]");if(!b)return;var c=+b.dataset.c;if(c!==aim.c){aim.c=c;if(!aim.moved)aim.x=-1.2*c;else aim.x=-aim.x;}aimApply();});
on("bView","click",function(){var m=PV.mode()==="top"?"back":"top";PV.setMode(m);store("g3cu-view",m);viewLabel();miniDraw();});
function viewLabel(){$("bView").textContent=PV.mode()==="top"?"뒤에서":"위에서";}
on("bRec","click",recOpen);
on("mBody","click",function(e){
  var b=e.target.closest("[data-tab],[data-per],[data-vs],[data-lv],[data-ends],[data-fg],[data-pz],#pzDaily,#pzList");if(!b)return;
  if(b.id==="pzDaily"){startPuzzle("D",pzToday());return;}
  if(b.id==="pzList"){pzListOpen();return;}
  if(b.dataset.pz){startPuzzle("C",+b.dataset.pz);return;}
  if(b.dataset.fg){solo.fg=+b.dataset.fg;soloOpen();return;}
  if(b.dataset.vs){solo.vs=+b.dataset.vs;soloOpen();return;}
  if(b.dataset.lv){solo.lv=+b.dataset.lv;soloOpen();return;}
  if(b.dataset.ends){solo.ends=+b.dataset.ends;soloOpen();return;}
  if(b.dataset.tab)recTab=b.dataset.tab;else recPer=b.dataset.per;recOpen();
});
on("bSheet","click",function(){if(G&&G.g){if(G.pz&&G.phase==="over")pzResult();else openSheet(G.phase==="over");}});
on("mBtns","click",function(e){
  var id=e.target.id;
  if(id==="mClose"){sheetOpen=false;$("modal").hidden=true;}
  else if(id==="mAgain"){room.act({t:"again"});if(G&&G.solo)setTimeout(function(){if(room&&G&&G.phase==="lobby")room.act({t:"start"});},50);}
  else if(id==="mLeave"){leave();}
  else if(id==="mSolo"){$("modal").hidden=true;startSolo();}
  else if(id==="pzRetry"||id==="pzNext"){var z=G&&G.pz;if(z){leave();startPuzzle(z.k,z.i+(id==="pzNext"?1:0));}}
  else if(id==="pzBack"){soloOpen();}
});
function sndNext(){SND.setMode(SND.mode()+1);sndLabel();SND.sfx("click");}
on("bSnd","click",sndNext);on("bSnd0","click",sndNext);
on("nick","change",function(){store("g3-name",myName());});
setInterval(function(){
  if(!G||G.phase==="lobby"||!G.g) return;
  /* 보낸 던지기가 방장에게 닿지 않았으면 다시 보내고, 그래도 안 되면 다시 던질 수 있게 */
  if(sent){
    if(G.g.n!==sent.n||(G.mv&&G.mv.n===sent.n)){if(G.g.n!==sent.n)sent=null;}
    else if(Date.now()-sent.at>3000){if(sent.tries++<3){sent.at=Date.now();room.act(sent.a);}else{sent=null;aimKey="";paint();}}
  }
  var el=$("fTimer");
  if(G.phase!=="play"||PV.busy()||G.mv||endShow||sent||G.pz){el.style.visibility="hidden";return;}
  var left=Math.max(0,Math.min(1,1-(Date.now()-turnAt)/TURN_MS));
  el.style.visibility="visible";el.firstChild.style.transform="scaleX("+left+")";el.classList.toggle("low",left<0.25);
},200);

/* ───── 시작 ───── */
$("nick").value=clean(Q.get("name")||store("g3-name")||("손님"+Math.floor(100+Math.random()*900)));
function fitPad(){if(!$("look").hidden)return;var pl=!$("play").hidden,h=$("hud").getBoundingClientRect().height,f=$("foot").getBoundingClientRect().height;
  /* 단추·글줄이 생겼다 없어질 때마다 판이 가까워졌다 멀어졌다 하지 않게: 같은 화면 크기에서는 가장 컸던 높이를 유지(요트와 같은 방식) */
  var key=innerWidth+"x"+innerHeight+(pl?"p":"");if(fitPad.k!==key){fitPad.k=key;fitPad.h=0;fitPad.f=0;}
  h=fitPad.h=Math.max(fitPad.h,h);f=fitPad.f=Math.max(fitPad.f,f);PV.setPad(pl?Math.round(h):20,pl?Math.round(f):20,0);}
window.G3CHAT.init({cid:me,name:myName,say:say});
N.account().then(function(a){if(!a)return;acct=a;if(room&&G&&G.phase==="lobby")room.act({t:"hello",name:clean(a.name),u:a.uid});myLookLoad();$("nick").value=clean(a.name);$("nick").disabled=true;$("nick").title="로그인한 계정의 별명입니다";});
SND.play("curling");sndLabel();
PV.init($("cv")).then(function(){if(store("g3cu-view")==="top")PV.setMode("top");viewLabel();myLook();fitPad();vg=null;paint();if(Q.has("look")&&!location.hash&&!G)N.account().then(function(){setTimeout(function(){if(!G&&$("look").hidden)lookOpen();},50);});},function(){say("3D 도구를 받지 못했습니다. 인터넷을 확인하고 새로고침해 주세요.");});
window.addEventListener("resize",function(){setTimeout(function(){fitPad();miniDraw();},50);});
/* 관전 띠가 뜨면 위 공통 줄을 그만큼 내려서 단추를 가리지 않게 */
setInterval(function(){var w=document.getElementById("g3watch"),on=!!(w&&!w.hidden&&!$("play").hidden);if(document.body.classList.contains("wbar")!==on){document.body.classList.toggle("wbar",on);fitPad();}},400);
/* 힘 막대에 초점이 있어도 엔터로 던지기 */
on("wt","keydown",function(e){if(e.key==="Enter"&&canAim()){e.preventDefault();doThrow();}});
new MutationObserver(function(){fitPad();}).observe($("play"),{attributes:true,attributeFilter:["hidden"]});
if(Q.has("debug")) window.__g3={state:function(){return G;},room:function(){return room;},view:function(){return {vg:vg,shown:shown,playN:playN,sent:sent,endShow:endShow,aim:aim};},srv:function(){return sv;},me:me,throw:doThrow,sweep:sweep,resultOf:resultOf,setAim:function(x,y,s,c){if(c)aim.c=c;if(s!=null)aim.s=s;setBroom(x,y);aimApply();}};
var h0=location.hash.replace("#","");
if(h0.length===5&&!NODB&&window.G3PVLOCK){window.addEventListener("g3pvopen",function(){if(!room)joinRoom(h0);});startWatch();}
else if(h0.length===5&&!NODB) joinRoom(h0); else startWatch();
window.addEventListener("g3deco",function(){try{paint();}catch(e){}});
})();
