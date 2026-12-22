/* 요트 다이스 3D: 방 규칙(방장 쪽)과 화면 연결. 놀이 규칙은 engine.js, 3D 는 view.js.
   기록·포인트·업적·꾸미기는 라운지 요트 다이스와 같은 서버 표와 기능을 그대로 씁니다(새 서버 기능 없음):
   봇전·혼자 = practice, 대전 = reports(로그인한 사람 2명 이상, 모두가 같은 결과를 올려야 인정), 업적 = game_stats + claim_achievements,
   꾸미기 = items(kind dice/felt) · owned · buy_item · equip_item · looks_of. 그래서 원래 요트 다이스에서 산 주사위·펠트, 포인트, 업적이 그대로 이어집니다. */
(function(){
"use strict";
var Y=window.YACHT,N=window.G3NET,Q=N.Q,me=N.cid(),YV=window.YV,SND=window.G3SND;
var BOTN=["요트봇 마루","요트봇 파도","요트봇 등대","요트봇 갈매기","요트봇 돛","요트봇 닻","요트봇 노을"];
var LVN={1:"쉬움",2:"보통",3:"어려움"},LVK={1:"easy",2:"normal",3:"hard"};
var IDLE_MS=+Q.get("idle")||90000, BOT_PACE=Q.has("bot")?+Q.get("bot"):1, NODB=Q.has("nodb"), MAXP=8;
var lateJoin=Q.has("fj"),acct=null,room=null,G=null,watch=null,overFor=null,sheetOpen=false,msgT=0,toastT=0,viewSeat=-1,sent=null,soloLv=2;
YV.speed=+Q.get("speed")||1;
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
function say(t){var m=$("msg");m.textContent=t;m.hidden=false;clearTimeout(msgT);msgT=setTimeout(function(){m.hidden=true;},2800);}
function rid(){return Math.floor(Math.random()*2e9)+1;}

/* ───── 방장 쪽 규칙 ───── */
var absent={},idle={},botAt={};
function d6(){try{var b=new Uint32Array(1);do{crypto.getRandomValues(b);}while(b[0]>=4294967292);return b[0]%6+1;}catch(e){return 1+Math.floor(Math.random()*6);}}
function seatOf(G,id){if(!G||!G.g)return -1;for(var i=0;i<G.g.P.length;i++)if(G.g.P[i].id===id)return i;return -1;}
function uidOk(u){return typeof u==="string"&&/^[0-9a-f-]{36}$/.test(u)?u:null;}
function newRoomState(){return {v:1,host:me,code:"",pub:true,phase:"lobby",players:[{id:me,name:myName(),bot:0,u:acct?acct.uid:null}],g:null,bn:0,away:[]};}
function doRoll(g,s,keep){var n=keep?keep.filter(function(x){return !x;}).length:5;if(g.B[s].r===0)n=5;var v=[];for(var i=0;i<n;i++)v.push(d6());return Y.roll(g,s,keep,v);}
function reduce(G,from,a){
  var host=from===G.host,i,g=G.g;
  switch(a.t){
    case "hello":
      for(i=0;i<G.players.length;i++) if(G.players[i].id===from){ if(G.phase==="lobby"){G.players[i].name=clean(a.name);G.players[i].u=uidOk(a.u);} return true; }
      if(G.players.length>=MAXP) return false;
      /* 친구 목록의 난입하기: 판이 진행 중이면 새 점수판으로 1라운드부터(옛 요트 다이스와 같음). 그냥 들어오면 관전 */
      if(G.phase==="play"&&a.late&&g&&!g.over&&seatOf(G,from)<0){
        G.players.push({id:from,name:clean(a.name),bot:0,u:uidOk(a.u)});
        g.P.push({id:from,name:clean(a.name),bot:0});g.B.push(Y.fresh());return true;
      }
      if(G.phase!=="lobby") return false;
      G.players.push({id:from,name:clean(a.name),bot:0,u:uidOk(a.u)}); return true;
    case "leave":
      if(G.phase!=="lobby") return false;
      G.players=G.players.filter(function(p){return p.id!==from;}); return true;
    case "opts":
      if(!host||G.phase!=="lobby") return false;
      if(typeof a.pub==="boolean") G.pub=a.pub; return true;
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
      if(acct)G.players.forEach(function(p){if(p.id===me&&!p.u)p.u=acct.uid;});   /* 방을 만든 뒤에 로그인이 끝났어도 방장 꾸미기가 보이게 */
      G.gid=rid(); G.g=Y.newGame(G.players); G.phase="play"; G.away=[]; absent={}; idle={}; botAt={}; return true;
    case "back":   /* 자리 비움 끝내기: 자동 진행을 끄고 다시 내가 둠 */
      if(G.phase!=="play"||a.gid!==G.gid) return false;
      i=seatOf(G,from);if(i<0||G.away.indexOf(i)<0) return false;
      idle[i]=Date.now();G.away=G.away.filter(function(x){return x!==i;});return true;
    case "roll": case "hold": case "score": case "shake": case "unshake":
      if(G.phase!=="play"||a.gid!==G.gid) return false;
      var byHost=host&&typeof a.as==="number";
      i=byHost?a.as:seatOf(G,from);
      if(i<0||!g.B[i]) return false;
      var b=g.B[i];
      if(a.n!==b.n||a.k!==b.k) return false;          /* 같은 일이 두 번 오면 무시 */
      if(!byHost){idle[i]=Date.now();G.away=G.away.filter(function(x){return x!==i;});}
      /* 옛 요트다이스와 같은 순서: 흔들기 → 던지기(또는 취소). 흔드는 동안은 붙잡기·점수 적기 안 됨 */
      if(a.t==="shake"){
        if(b.sh||b.r>=3||Y.done(b)||(b.r>0&&b.h.every(Boolean))) return false;
        b.sh=1; return true;
      }
      if(a.t==="unshake"){if(!b.sh) return false; b.sh=0; return true;}
      if(a.t==="roll"){if(!b.sh||!doRoll(g,i,a.keep)) return false; b.sh=0;}
      else if(b.sh) return false;
      else if(a.t==="hold"){if(!Y.hold(g,i,a.h)) return false;}
      else if(!Y.score(g,i,a.c)) return false;
      if(g.over){G.phase="over";G.final=Y.ranking(g).map(function(r){var p=g.P[r.s],u=null;G.players.forEach(function(q){if(q.id===p.id)u=q.u||null;});return {s:r.s,t:r.t,rank:r.rank,u:u,away:G.away.indexOf(r.s)>=0?1:0};});}
      return true;
    case "again":
      if(!host||G.phase!=="over") return false;
      G.phase="lobby"; G.g=null; G.final=null; return true;
  }
  return false;
}
/* 봇과 자리를 비운 사람의 손: 한 번에 한 가지씩, 사람이 보기 좋은 속도로 */
function autoStep(G,s,lv,now,pace){
  var g=G.g,b=g.B[s];
  if(Y.done(b)) return false;
  if(botAt[s]===undefined) botAt[s]=now+1200*pace;
  if(now<botAt[s]) return false;
  var a={gid:G.gid,n:b.n,k:b.k,as:s};
  /* 봇도 사람처럼: 흔들고 잠깐 뒤에 던짐 */
  if(b.sh){a.t="roll";a.keep=b.h.slice();botAt[s]=now+(2300+Math.random()*500)*pace;}
  else if(b.r===0){a.t="shake";botAt[s]=now+(800+Math.random()*600)*pace;}
  else{
    var d=Y.bot(b,lv);
    if(d.stop){a.t="score";a.c=d.cat;botAt[s]=now+(1100+Math.random()*500)*pace;}
    else if(d.hold.join()!==b.h.join()){a.t="hold";a.h=d.hold;botAt[s]=now+(650+Math.random()*300)*pace;}
    else{a.t="shake";botAt[s]=now+(800+Math.random()*600)*pace;}
  }
  return reduce(G,G.host,a);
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
  var g=G.g,humansLeft=g.P.some(function(q,s){return !q.bot&&!Y.done(g.B[s])&&G.away.indexOf(s)<0;});
  for(i=0;i<g.P.length;i++){
    p=g.P[i];if(Y.done(g.B[i])) continue;
    var pace=BOT_PACE*(humansLeft?(G.tut?1.8:1):.35);
    if(p.bot){if(autoStep(G,i,p.bot,now,pace)){ch=true;if(G.phase!=="play")break;}continue;}
    var here=ctx.solo||ctx.present[p.id];
    if(here) delete absent[p.id]; else if(!absent[p.id]) absent[p.id]=now;
    if(idle[i]===undefined) idle[i]=now;
    var gone=!here&&now-absent[p.id]>8000,slow=!ctx.solo&&g.P.filter(function(q){return !q.bot;}).length>1&&now-idle[i]>IDLE_MS;
    if(G.away.indexOf(i)<0&&(gone||slow)){G.away.push(i);ch=true;}
    if(G.away.indexOf(i)>=0){if(autoStep(G,i,2,now,BOT_PACE*.6)){ch=true;if(G.phase!=="play")break;}}
  }
  return ch;
}

/* ───── 들어가기·나가기 ───── */
function makeRoom(){
  store("g3-name",myName());
  var late=lateJoin;lateJoin=false;
  return new N.Room({game:"yacht",cid:me,name:myName(),late:late,uid:function(){return acct?acct.uid:null;},reduce:reduce,tick:tick,
    onState:function(g){G=g;paint();},
    onChat:function(p){window.G3CHAT.onRoomMsg(p);},
    onError:function(m){say(m);leave();}});
}
function stopWatch(){if(watch){watch.close();watch=null;}}
function locked(){if(window.G3PVLOCK){say("미리보기는 관리자 계정으로 로그인해야 열립니다.");return true;}return false;}
function startSolo(tut){
  if(locked()) return;
  var lv=tut===true?1:soloLv;
  stopWatch();room=makeRoom();var s=newRoomState();s.pub=false;s.solo=true;s.bn=1;if(tut===true)s.tut=true;
  s.players.push({id:"bot1",name:BOTN[0]+" ("+LVN[lv]+")",bot:lv});room.solo_(s);window.G3CHAT.setRoom(null);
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
  if(NODB){
    /* 서버 없는 시험 주소: 대기실만 혼자 써 봄(봇 넣기용) */
    stopWatch();room=makeRoom();var s=newRoomState();s.pub=false;s.solo=true;room.solo_(s);window.G3CHAT.setRoom(null);return;
  }
  nameOk().then(function(ok){
    if(!ok||room) return;
    stopWatch();room=makeRoom();var c=N.newCode();room.create(newRoomState(),c);location.hash=c;window.G3CHAT.setRoom(room);
  });
}
function joinRoom(code,late){
  code=String(code||"").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,5);
  if(code.length<5){say("방 코드 5글자를 넣어 주세요.");return;}
  if(locked()) return;
  if(NODB){say("서버를 쓰지 않는 시험 주소라서 방에 들어갈 수 없습니다.");return;}
  nameOk().then(function(ok){
    if(!ok||room) return;
    stopWatch();lateJoin=!!late;room=makeRoom();room.join(code);location.hash=code;window.G3CHAT.setRoom(room);
    $("home").hidden=true;say("방에 들어가는 중…");
  });
}
function leave(){
  if(room){room.leave();room=null;}
  window.G3CHAT.setRoom(null);
  G=null;sent=null;overFor=null;sheetOpen=false;viewSeat=-1;$("modal").hidden=true;YCOMBO.hide();
  if(location.hash) history.replaceState(null,"",location.pathname+location.search);
  YV.demo();YV.setLook(myLook());
  paint();startWatch();
}
function startWatch(){
  if(NODB||watch) return;
  watch=N.watchRooms("yacht",me,function(list){
    var el=$("rooms");
    if(!list.length){el.innerHTML='<p class="dim">지금 열려 있는 방이 없습니다.</p>';return;}
    /* 진행 중인 방도 자리가 남았으면 "중간 참가"(새 점수판으로 1라운드부터). 구경만 하려면 옆의 관전 */
    el.innerHTML=list.slice(0,12).map(function(r){var n=+r.n||0,c=esc(r.code),lbl='<span>'+esc(r.name)+'의 방</span><span>'+n+'/'+MAXP+' ';
      if(!r.st) return '<span class="rmRow"><button class="btn sm" data-code="'+c+'">'+lbl+'들어가기</span></button><button class="btn sm ghost rmW" data-code="'+c+'" data-w="1">관전</button></span>';
      if(n>=MAXP) return '<button class="btn sm" data-code="'+c+'">'+lbl+'관전</span></button>';
      return '<span class="rmRow"><button class="btn sm" data-code="'+c+'" data-late="1">'+lbl+'중간 참가</span></button><button class="btn sm ghost rmW" data-code="'+c+'">관전</button></span>';}).join("");
  });
}

/* ───── 그리기 ───── */
function show(id){["home","room","play","look"].forEach(function(k){$(k).hidden=k!==id;});document.body.classList.toggle("playing",id==="play");document.body.classList.toggle("looking",id==="look");setTimeout(fitPad,0);}
function myPi(){return seatOf(G,me);}
function paint(){
  if(!G){if($("look").hidden)show("home");return;}
  if(room&&room.isHost()&&!G.solo) room.advertise(G.pub&&G.phase!=="over"?{code:G.code,name:(G.players[0]||{}).name||"",n:G.players.length,st:G.phase==="lobby"?0:1}:null);
  if(G.phase==="lobby"){show("room");paintRoom();$("modal").hidden=true;overFor=null;sheetOpen=false;viewSeat=-1;return;}
  if($("play").hidden)show("play");
  fetchLooks();
  paintPlay();
}
function paintRoom(){
  var host=G.host===me,n=G.players.length;
  $("rCode").textContent=G.solo?"혼자":G.code;
  $("bCopy").hidden=!!G.solo;
  $("rPlayers").innerHTML=G.players.map(function(p){
    var r='<div class="p"><span class="dot" style="background:'+(p.bot?"#8fa3b5":"#f2b63c")+'"></span><span class="nm">'+(window.G3DECO?window.G3DECO.nameHTML(p.name,p.u):esc(p.name))+'</span>';
    if(p.bot){
      if(host) r+='<select data-bot="'+esc(p.id)+'">'+[1,2,3].map(function(l){return '<option value="'+l+'"'+(p.bot===l?" selected":"")+'>'+LVN[l]+'</option>';}).join("")+'</select><button class="x" data-del="'+esc(p.id)+'" aria-label="봇 빼기">×</button>';
      else r+='<small>봇 · '+LVN[p.bot]+'</small>';
    }else r+='<small>'+(p.id===G.host?"방장":"")+(p.id===me?" (나)":"")+'</small>';
    return r+'</div>';
  }).join("");
  $("rHost").hidden=!host;
  $("bBot").disabled=n>=MAXP;
  $("oPubL").hidden=!!G.solo;$("oPub").checked=!!G.pub;
  $("rInfo").textContent=host?(n<2?"혼자서도 시작할 수 있어요(혼자 한 판 기록). 친구를 기다리거나 봇을 넣어 보세요.":""):"방장이 시작하기를 기다리는 중입니다.";
  $("bStart").hidden=!host;
}
/* 화면에 보이는 점수판(굴리는 장면이 끝나기 전에는 앞 상태) */
var shown={key:"",n:-1,k:-1},animKey="";
function boardKey(s){return G.gid+":"+s;}
function advanceView(){
  var g=G.g,s=viewSeat,b=g.B[s],key=boardKey(s);
  if(!YV.ready()) return true;
  YV.setLook(lookOf(s));
  if(YV.busy()) return false;
  /* 내가 방금 고정/해제한 것은 방장 답이 늦게 와도(앞서 누른 것의 답) 되돌리지 않음 */
  if(pendH&&(s!==myPi()||b.n!==pendH.n||b.k!==pendH.k||b.sh||Date.now()-pendH.at>4000||b.h.join()===pendH.h)){if(s===myPi())pendH=null;}
  if(pendH&&s===myPi()){var bh=pendH.h.split(",").map(Number);b=JSON.parse(JSON.stringify(b));b.h=bh;}
  if(shown.key===key&&shown.n===b.n&&shown.k===b.k&&shown.h===b.h.join()&&shown.sh===(b.sh?1:0)) return true;
  var rolled=shown.key===key&&b.n===shown.n+1&&b.r>0;
  var prevK=shown.k,sameKey=shown.key===key,before=sameKey&&prevK===b.k&&shown.r>0?shown.d:null;   /* before: 같은 차례에 다시 굴리기 전 눈 */
  shown={key:key,n:b.n,k:b.k,h:b.h.join(),sh:b.sh?1:0,r:b.r,d:b.d.slice()};
  YV.show(b,key,function(){
    if(rolled) afterRoll(s,b,before);
    if(sameKey&&b.k===prevK+1) afterScore(s,b);
    setTimeout(paint,0);
  });
  return !rolled;
}
function nm(s){return G.g.P[s].name;}
/* 족보가 나오면 큰 글씨와 음성(combo.js) */
function afterRoll(s,b,before){
  var id=YCOMBO.find(b.d,b.sc,before);if(!id) return;
  if(id==="yacht") SND.sfx("yacht");
  YCOMBO.show(id,s===myPi()?"":nm(s));
}
function afterScore(s,b){
  var l=b.last;if(!l) return;
  var mine=s===myPi(),t=Y.totals(b.sc);
  if(mine){SND.sfx(l[1]?"yscore":"yzero");}
  if(l[0]<6&&t.bonus&&Y.totals(b.sc.map(function(v,i){return i===l[0]?null:v;})).bonus===0){YCOMBO.show("bonus",mine?"":nm(s));SND.sfx("ybonus");}
  else if(mine&&l[1]) toast(Y.KO[l[0]]+" +"+l[1],"");
}
function toast(t,cls){var el=$("toast");el.textContent=t;el.className="on "+(cls||"");clearTimeout(toastT);toastT=setTimeout(function(){el.className="";},1400);}
var lastSheet="",stale=false;
function paintPlay(){
  var g=G.g,mine=myPi();
  if(viewSeat<0||!g.B[viewSeat]) viewSeat=mine>=0?mine:0;
  var caught=advanceView(),b=g.B[viewSeat],cur=YV.state().cur||b,isMe=viewSeat===mine&&mine>=0,busy=YV.busy();
  stale=!caught||busy;
  var humans=g.P.filter(function(p){return !p.bot;}).length;
  $("hMode").textContent=G.solo?"요트봇과 1대1":humans>1?"대전 · "+humans+"명":"봇전";
  paintChips();
  /* 내 판은 내 화면의 흔들기 상태(방장 답보다 먼저)를 따름 */
  var vs=YV.state(),shk=isMe?!!(vs.cur&&vs.cur.sh):!!b.sh,pend=isMe&&(vs.pending||vs.mode==="throw");
  var my=isMe&&caught&&!busy&&G.phase==="play"&&!Y.done(b)&&!sent;
  var canMain=my&&(shk?vs.mode==="shake":b.r<3&&!(b.r>0&&cur.h.every(Boolean)));
  var canPick=my&&!shk&&b.r>=1&&b.r<3,canScore=my&&!shk&&b.r>=1;
  YV.canRoll(canMain?mainBtn:null);YV.canPick(canPick?toggleHold:null);
  var h,note="";
  if(G.phase==="over") h="판이 끝났습니다";
  else if(isMe&&(G.away||[]).indexOf(mine)>=0&&!Y.done(b)) h='자리 비움 · 자동으로 두는 중 <button class="btn sm pri" id="bAwayOff">돌아왔어요</button>';
  else if(!isMe) h=deco(nm(viewSeat),viewSeat)+"의 판을 보는 중"+(b.sh?" · 흔드는 중":"")+(mine>=0?' <button class="btn sm" id="bBack">내 판으로</button>':" (구경 중)");
  else if(Y.done(b)) h="12칸을 다 채웠어요 · 다른 사람을 기다리는 중";
  else if(pend||sent&&shk) h="던지는 중…";
  else if(shk){h="흔드는 중… 던지기를 눌러 주세요";note=b.r>0?"취소하면 고정할 주사위를 다시 고를 수 있어요":"취소하면 흔들기 전으로 돌아가요";}
  else if(b.r===0) h="흔들기를 눌러 시작하세요 · "+(b.k+1)+"번째 차례";
  else if(b.r<3) h="주사위를 눌러 고정하거나 점수판에서 칸을 고르세요";
  else h="점수판에서 칸을 골라 주세요";
  var ft=$("fTurn");if(ft._h!==h){ft._h=h;ft.innerHTML=h;}
  var rn=$("rNote");if(rn.textContent!==note)rn.textContent=note;
  var rb=$("bRoll"),cb=$("bCancel"),show=isMe&&G.phase==="play"&&!Y.done(b);
  rb.hidden=!show;cb.hidden=!show||!shk||pend||!!sent;rn.hidden=!show&&!note;cb.disabled=!my||vs.mode!=="shake";
  rb.disabled=!canMain;rb.classList.toggle("going",!!(pend||sent&&shk));
  var lbl=pend?"던지는 중…":shk?(sent?"던지는 중…":"던지기"):b.r===0?"흔들기":b.r<3?"다시 흔들기<small>"+(3-b.r)+"번 남음</small>":"다 굴렸어요";
  if(rb._l!==lbl){rb._l=lbl;rb.innerHTML=lbl;}
  paintCard(b,cur,canScore&&!busy&&!shk);
  if(G.phase==="over"&&overFor!==G.gid&&caught&&!busy){
    overFor=G.gid;record();
    /* 마지막 칸에서 보너스가 나오면 글씨를 다 보여 준 뒤 결과를 엶 */
    var endId=G.gid,openEnd=function(){if(!G||G.gid!==endId||G.phase!=="over")return;openSheet(true);SND.sfx("over");};
    if(YCOMBO.on()) setTimeout(openEnd,2000); else openEnd();
  }
  else if(sheetOpen) openSheet(G.phase==="over");
}
/* 위쪽 이름표: 사람마다 작은 판(흔들고 던지는 모습이 보임). 누르면 그 사람 판을 크게 봄 */
var chipSig="",minis=[];
/* 다른 사람 화면 크기: "전부"(작은 판) / "주사위만"(이름·점수·주사위 눈만). 고른 것은 기억 */
var chipMode=store("y3-chips")==="dice"?"dice":"full";
function setChipMode(m){chipMode=m;store("y3-chips",m);document.body.classList.toggle("chipsDice",m==="dice");chipSig="";if(G&&G.g)paintChips();setTimeout(fitPad,0);}
/* 자리 → 계정(uid), 이름에 닉네임 효과 */
function uidAt(s){var id=G.g.P[s]&&G.g.P[s].id,u=null;G.players.forEach(function(p){if(p.id===id)u=p.u||null;});if(id===me&&acct)u=acct.uid;return u;}
function deco(name,s){return window.G3DECO?window.G3DECO.nickHTML(name,uidAt(s)):esc(name);}
function paintChips(){
  var g=G.g,mine=myPi(),aw=G.away||[],el=$("hChips"),sig=G.gid+":"+g.P.map(function(p){return p.id;}).join(",");
  if(sig!==chipSig){
    chipSig=sig;minis=[];
    el.innerHTML=g.P.map(function(p,i){
      return '<button class="chip" data-seat="'+i+'" style="--c:'+(p.bot?"#8fa3b5":i===mine?"#f2b63c":"#6fb7e0")+'"><canvas class="mini"></canvas><span class="dd"></span><span class="row"><span class="n"></span><span class="s"></span></span></button>';
    }).join("")+'<button class="chipT" id="bChipT" title="다른 사람 화면 크기">'+(chipMode==="dice"?"판 보기":"주사위만")+'</button>';
    document.body.classList.toggle("chipsDice",chipMode==="dice");
    Array.prototype.forEach.call(el.querySelectorAll(".chip"),function(c,i){if(chipMode==="dice")return;minis[i]=window.YMINI?window.YMINI.make(c.querySelector("canvas")):null;});
    el.classList.toggle("many",g.P.length>4);setTimeout(fitPad,0);
  }
  Array.prototype.forEach.call(el.querySelectorAll(".chip"),function(c,i){
    var p=g.P[i],bb=g.B[i],t=Y.totals(bb.sc).total,dn=Y.done(bb);
    c.className="chip"+(i===mine?" me":"")+(i===viewSeat?" view":"")+(dn?" fin":"")+(bb.sh?" shk":"");
    var n=deco(p.name,i)+(aw.indexOf(i)>=0?" (자동)":""),sv=t+'<small>'+(dn?"완료":bb.sh?"흔드는 중":bb.k+"/12")+'</small>';
    var ne=c.querySelector(".n"),se=c.querySelector(".s");if(ne._n!==n){ne._n=n;ne.innerHTML=n;}if(se._v!==sv){se._v=sv;se.innerHTML=sv;}
    if(minis[i])minis[i].set(bb,lookOf(i),boardKey(i));
    if(chipMode==="dice"){var dv=bb.r>0||bb.sh?bb.d.map(function(v,k){return '<i class="'+(bb.h[k]?"h":"")+'">'+(bb.sh&&!bb.h[k]?"·":v)+'</i>';}).join(""):'<i></i><i></i><i></i><i></i><i></i>',de=c.querySelector(".dd");if(de._v!==dv){de._v=dv;de.innerHTML=dv;}}
  });
}
function paintCard(b,cur,can){
  var d=cur.d,best=-1,bv=-1;
  if(can){var bb=Y.bestBox(d,Y.openCats(b),b.sc);best=bb.c;}
  var t=Y.totals(b.sc),newC=b.last&&b.k?b.last[0]:-1;
  function row(i){
    var v=b.sc[i],cls="",txt="";
    if(v!==null){cls="done"+(i===newC?" new":"");txt=v;}
    else if(can){var p=Y.calc(d,i);cls="can"+(p?"":" zero")+(i===best?" best":"");txt=p;}
    return '<button data-c="'+i+'" class="'+cls+'" title="'+Y.CATS[i][1]+'"><span class="k">'+Y.CATS[i][0]+'</span><span class="v">'+txt+'</span></button>';
  }
  var L="",R="",i;for(i=0;i<6;i++)L+=row(i);for(i=6;i<12;i++)R+=row(i);
  L+='<div class="sum"><span>보너스 '+(t.bonus?"달성":t.up+"/63")+'</span><b>'+(t.bonus?"+35":"")+'</b></div>';
  R+='<div class="sum tot"><span>총점</span><b>'+t.total+'</b></div>';
  var h='<div class="col">'+L+'</div><div class="col">'+R+'</div>';
  if(h!==lastSheet){lastSheet=h;$("card").innerHTML=h;fitPad();}
}
function myAct(a){
  if(!G||G.phase!=="play"||sent) return;
  var s=myPi();if(s<0)return;var b=G.g.B[s];
  a.gid=G.gid;a.n=b.n;a.k=b.k;
  if(a.t==="roll"||a.t==="score") sent={key:b.n+":"+b.k,at:Date.now()};
  room.act(a);paint();
}
var localAt=0,paintedMode="";
/* 큰 버튼(또는 컵 누르기·스페이스): 흔들기 → 던지기 */
function mainBtn(){
  var s=myPi();if(s<0||viewSeat!==s||!G||G.phase!=="play"||sent)return;var b=G.g.B[s];if(Y.done(b))return;
  var vs=YV.state(),cur=vs.cur||b;
  if(cur.sh){
    if(vs.mode!=="shake")return;
    if(YV.throwLocal()){SND.sfx("ypour");myAct({t:"roll",keep:b.r===0?[0,0,0,0,0]:cur.h.slice()});}
    return;
  }
  if(b.r>=3)return;
  if(b.r>0&&cur.h.every(Boolean)){say("모두 고정하면 굴릴 수 없어요. 칸을 골라 적으세요.");return;}
  if(YV.shakeLocal()){localAt=Date.now();myAct({t:"shake"});}
}
function cancelNow(){
  var s=myPi();if(s<0||viewSeat!==s||!G||sent)return;
  if(YV.cancelLocal()){localAt=Date.now();myAct({t:"unshake"});paint();}
}
var rollNow=mainBtn;
var pendH=null;
function toggleHold(i){
  /* 고정 움직임이 끝나기 전에 또 눌러도 받음(예전엔 무시돼서 해제가 안 된 채 굴러감) */
  var s=myPi();if(s<0)return;var vq=YV.state();if(vq.mode!=="idle"||vq.pending||(vq.cur&&vq.cur.sh))return;var b=G.g.B[s],cur=vq.cur||b,h=cur.h.slice();h[i]=h[i]?0:1;
  YV.localHold(h);SND.sfx("yhold");
  pendH={h:h.join(),n:b.n,k:b.k,at:Date.now()};
  myAct({t:"hold",h:h});
}
function scoreNow(c){
  var s=myPi();if(s<0||viewSeat!==s)return;var b=G.g.B[s];
  if(b.r<1||b.sc[c]!==null||YV.busy()||(YV.state().cur||{}).sh)return;
  var p=Y.calc((YV.state().cur||b).d,c);
  if(p===0&&armZero!==c){armZero=c;say(Y.CATS[c][0]+"에 0점을 적을까요? 한 번 더 누르면 적습니다.");return;}
  armZero=-1;myAct({t:"score",c:c});
}
var armZero=-1;
function sheetHTML(){
  var g=G.g,mine=myPi(),rk=Y.ranking(g),order=rk.map(function(r){return r.s;});
  var th='<th></th>'+order.map(function(s){return '<th'+(s===mine?' style="color:var(--acc)"':'')+'>'+deco(g.P[s].name,s)+'</th>';}).join("");
  var rows=Y.CATS.map(function(c,i){return '<tr><td class="cat">'+c[0]+'</td>'+order.map(function(s){var v=g.B[s].sc[i];return '<td class="num'+(v===0?" void":"")+'">'+(v===null?"":v)+'</td>';}).join("")+'</tr>';});
  rows.splice(6,0,'<tr><td class="cat">보너스</td>'+order.map(function(s){var t=Y.totals(g.B[s].sc);return '<td class="num">'+(t.bonus?"+35":t.up+"/63")+'</td>';}).join("")+'</tr>');
  rows.unshift('<tr class="tot"><td class="cat">총점</td>'+order.map(function(s){return '<td class="big">'+Y.totals(g.B[s].sc).total+(G.phase==="over"?' <small class="dim">'+rk.filter(function(r){return r.s===s;})[0].rank+'등</small>':'')+'</td>';}).join("")+'</tr>');
  return '<div class="sheetwrap"><table class="sheet"><thead><tr>'+th+'</tr></thead><tbody>'+rows.join("")+'</tbody></table></div>'+(G.phase==="over"?'<p class="dim" id="recNote" style="margin-top:8px">'+recNote()+'</p>':"");
}
function openSheet(final){
  sheetOpen=true;
  var rk=Y.ranking(G.g),w=rk.filter(function(r){return r.rank===1;}).map(function(r){return nm(r.s);});
  $("mTitle").textContent=final?"결과 · 1등 "+w.join(", "):"점수표";
  $("mBody").innerHTML=sheetHTML();
  var b="";
  if(final){
    b+=G.host===me?'<button class="btn pri" id="mAgain">한 판 더</button>':'<p class="dim" style="flex:1 1 100%">방장이 다시 시작하기를 기다리는 중입니다.</p>';
    b+='<button class="btn ghost" id="mLeave">나가기</button><button class="btn ghost" id="mClose">판 보기</button>';
  }else b='<button class="btn" id="mClose">닫기</button>';
  $("mBtns").innerHTML=b;$("modal").hidden=false;
}

/* ───── 기록(라운지 요트 다이스와 같은 표) ─────
   진짜 사이트와 관리자 미리보기에서만 남깁니다. 친구용 시험 링크(?t=)와 ?nodb 에서는 남기지 않습니다. */
var REC=!NODB&&(N.NS==="live"||(N.PV&&N.NS==="pv")),recSt={};
function sbq(){return N.sb();}
function rpc(n,a){return N.sb().then(function(c){return c.rpc(n,a||{});}).then(function(r){if(r.error)throw r.error;return r.data;});}
function recKey(){return G.solo?"solo":G.code;}
function recNote(){
  var k=G.gid,st=recSt[k];
  if(!REC) return N.NS==="share"?"시험판이라 기록·포인트가 남지 않아요.":"";
  if(!acct) return "로그인하면 기록과 포인트, 업적이 남아요. 로그인은 라운지 요트 다이스 화면에서 할 수 있어요.";
  return st==="ok"?"기록했어요.":st==="saving"?"기록하는 중…":st==="away"?"자리를 비운 사이 자동으로 둔 판이라 기록하지 않았어요.":st==="fast"?"너무 빨리 끝난 판이라 기록하지 않았어요.":st==="fail"?"기록하지 못했어요. (인터넷 문제)":st==="solo"?"로그인한 사람이 2명 이상이어야 대전 기록이 남아요.":"";
}
function setRec(k,v){recSt[k]=v;var el=$("recNote");if(el&&G&&G.gid===k)el.textContent=recNote();}
function record(){
  if(!REC||!acct||!G||!G.final||G.tut) return;
  var g=G.g,s=myPi(),gid=G.gid;if(s<0) return;
  var f=G.final.filter(function(x){return x.s===s;})[0];if(!f) return;
  if(f.away){setRec(gid,"away");return;}
  var once="y3-rec-"+recKey()+":"+gid;if(store(once)){setRec(gid,"ok");return;}
  var b=g.B[s],hum=g.P.map(function(p,i){return i;}).filter(function(i){return !g.P[i].bot;}),bots=g.P.map(function(p,i){return i;}).filter(function(i){return g.P[i].bot;});
  var tt=Y.totals(b.sc).total,job=null;
  setRec(gid,"saving");
  if(hum.length===1){
    var row;
    if(bots.length){
      var lv=Math.max.apply(null,bots.map(function(i){return g.P[i].bot;})),top=Math.max.apply(null,bots.map(function(i){return Y.totals(g.B[i].sc).total;}));
      row={kind:"bot",level:LVK[lv],score:tt,bot_score:top,result:tt>top?"win":tt<top?"lose":"draw",game_key:((G.solo?"ai:":"bots:"+G.code+":")+gid).slice(0,60)};
    }else row={kind:"solo",score:tt,game_key:("solo:"+(G.solo?"ai":G.code)+":"+gid).slice(0,60)};
    job=sbq().then(function(c){return c.from("practice").insert(row);}).then(function(r){
      if(r.error&&r.error.code!=="23505"){setRec(gid,/too fast/.test(r.error.message||"")?"fast":"fail");return false;}
      store(once,"1");setRec(gid,"ok");return true;
    },function(){setRec(gid,"fail");return false;});
  }else{
    /* 사람끼리: 사람 등수만으로(봇은 빼고), 로그인한 사람마다 한 줄. 같은 판을 두 사람 이상이 올려야 서버가 인정 */
    var list=G.final.filter(function(x){return !g.P[x.s].bot;}).map(function(x){return {s:x.s,t:x.t,u:x.u};}).sort(function(a,c){return c.t-a.t;});
    list.forEach(function(x,i){x.rank=i&&list[i-1].t===x.t?list[i-1].rank:i+1;});
    var gkey=(G.code+":"+gid).slice(0,60),rows=[];
    list.forEach(function(x){if(x.u&&!rows.some(function(r){return r.subject===x.u;}))rows.push({game_id:gkey,subject:x.u,rank:x.rank,score:x.t,players:list.length});});
    if(rows.length<2||f.u!==acct.uid){setRec(gid,"solo");job=Promise.resolve(true);}
    else job=sbq().then(function(c){return c.from("reports").insert(rows);}).then(function(r){
      if(r.error&&r.error.code!=="23505"){setRec(gid,"fail");return false;}
      store(once,"1");setRec(gid,"ok");return true;
    },function(){setRec(gid,"fail");return false;});
  }
  /* 업적: 판 기록(game_stats) 뒤에 조건을 서버에 알림 */
  var mode=hum.length>1?"online":bots.length?"bot":"solo",feats=Y.feats(b);
  sbq().then(function(c){return c.from("game_stats").insert({game_key:((G.solo?"ai":G.code)+":"+gid).slice(0,60),mode:mode,score:Math.min(330,tt),yachts:Math.min(12,Y.yachts(b)),bonus:Y.totals(b.sc).bonus>0});}).then(function(){},function(){});
  job.then(function(){
    setTimeout(function(){claimAch(feats);},3500);
    if(mode==="online") setTimeout(function(){claimAch([]);},16000);
  });
}
function claimAch(feats){
  rpc("claim_achievements",{feats:feats}).then(function(a){
    if(Array.isArray(a)&&a.length){say("업적 달성: "+a.map(function(x){return x.name+" (+"+x.points+"P)";}).join(", "));SND.sfx("ybonus");}
    return rpc("claim_level_rewards",{});
  }).then(function(l){if(l&&l.length) setTimeout(function(){say("레벨 보상: "+l.map(function(x){return x.name;}).join(", "));},3000);},function(){});
}

/* ───── 순위 · 전적 · 업적 화면 ───── */
var recTab="wins",recPer="week";
var PERN={day:"오늘",week:"이번 주",month:"이번 달",year:"올해"},PERW={day:"오늘",week:"이번 주",month:"이번 달",year:"올해",all:"전체"};
function recOpen(){
  sheetOpen=false;$("mTitle").textContent="요트 다이스 기록";
  var pers=recTab==="wins"?PERW:PERN;if(!pers[recPer])recPer="week";
  $("mBody").innerHTML='<div class="seg" id="recTabs">'+[["wins","1등 순위"],["best","최고 점수"],["hist","내 전적"],["ach","업적"]].map(function(t){return '<button data-tab="'+t[0]+'"'+(recTab===t[0]?' class="on"':'')+'>'+t[1]+'</button>';}).join("")+'</div>'+
    '<div class="seg" id="recPer" style="margin-top:6px"'+(recTab==="wins"||recTab==="best"?"":" hidden")+'>'+Object.keys(pers).map(function(k){return '<button data-per="'+k+'"'+(recPer===k?' class="on"':'')+'>'+pers[k]+'</button>';}).join("")+'</div><div id="recBox" class="sheetwrap" style="margin-top:8px;min-height:120px"><p class="dim">불러오는 중…</p></div>';
  $("mBtns").innerHTML='<button class="btn" id="mClose">닫기</button>';$("modal").hidden=false;
  var tab=recTab,per=recPer,box=$("recBox");
  function put(h){if(recTab===tab&&recPer===per&&$("recBox")===box)box.innerHTML=h;}
  function none(t){put('<p class="dim" style="padding:10px">'+t+'</p>');}
  function fail(){none("기록을 불러오지 못했습니다. 잠시 후 다시 해 주세요.");}
  if(NODB){none("서버를 쓰지 않는 시험 주소입니다.");return;}
  if((tab==="hist")&&!acct){none("로그인하면 내 전적이 남습니다. 로그인은 라운지 요트 다이스 화면에서 할 수 있어요.");return;}
  if(tab==="wins") rpc("leaderboard",{period:per}).then(dprep).then(function(a){
    if(!a||!a.length) return none("아직 기록이 없어요. 로그인한 친구들과 한 판 해 보세요!");
    put('<table class="sheet"><thead><tr><th>#</th><th>이름</th><th>1등</th><th>판</th><th>평균 등수</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm">'+rkn(r)+'</td><td class="big">'+(+r.wins)+'</td><td class="num">'+(+r.games)+'</td><td class="num">'+Number(r.avg_rank).toFixed(1)+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else if(tab==="best") rpc("period_records",{period:per}).then(dprep).then(function(a){
    if(!a||!a.length) return none(PERN[per]+"은 아직 기록이 없어요.");
    put('<table class="sheet"><thead><tr><th>#</th><th>이름</th><th>최고점</th><th>판</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm">'+rkn(r)+'</td><td class="big">'+(+r.best)+'</td><td class="num">'+(+r.games)+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else if(tab==="hist") Promise.all([rpc("profile_of",{uid:acct.uid}),rpc("my_practice",{}).then(null,function(){return null;})]).then(function(r){
    var d=r[0]||{},pr=r[1]||{},top=d.top||[],bot=pr.bot||[],h='';
    h+='<table class="sheet"><tbody><tr><td class="cat">대전</td><td class="big">'+(+d.wins||0)+'승 '+((+d.games||0)-(+d.wins||0))+'패</td><td class="num">'+(+d.games||0)+'판</td><td class="num">평균 '+(d.games?Math.round(d.avg_score):"-")+'점</td></tr>';
    bot.forEach(function(x){h+='<tr><td class="cat">봇전 '+({easy:"쉬움",normal:"보통",hard:"어려움"}[x.level]||"")+'</td><td class="big">'+(+x.win)+'승 '+(+x.lose)+'패</td><td class="num">'+(+x.games)+'판</td><td class="num">'+(x.draw?"무 "+(+x.draw):"")+'</td></tr>';});
    if(pr.bot_best)h+='<tr><td class="cat">봇전 최고</td><td class="big">'+(+pr.bot_best.score)+'점</td><td colspan="2"></td></tr>';
    if(pr.solo_best)h+='<tr><td class="cat">혼자 최고</td><td class="big">'+(+pr.solo_best.score)+'점</td><td class="num" colspan="2">'+(+pr.solo_games||0)+'판</td></tr>';
    h+='</tbody></table>';
    if(top.length)h+='<p class="dim" style="padding:8px 8px 0">대전 최고 기록 TOP 5</p><table class="sheet"><tbody>'+top.map(function(t,i){var dt=new Date(t.played_at);return '<tr><td class="num">'+(i+1)+'</td><td class="big">'+(+t.score)+'</td><td class="num">'+(+t.players)+'명 중 '+(+t.rank)+'등</td><td class="num">'+(dt.getMonth()+1)+'/'+dt.getDate()+'</td></tr>';}).join("")+'</tbody></table>';
    put(h);
  },fail);
  else N.sb().then(function(c){
    return Promise.all([c.from("achievements").select("id,name,descr,hidden,points,sort").eq("game","yacht").order("sort"),
      acct?c.from("user_achievements").select("ach_id").eq("user_id",acct.uid):Promise.resolve({data:[]})]);
  }).then(function(r){
    if(r[0].error) return fail();
    var a=r[0].data||[],got={};(r[1].data||[]).forEach(function(x){got[x.ach_id]=1;});
    if(!a.length) return none("업적이 아직 준비 중입니다.");
    var n=a.filter(function(x){return got[x.id];}).length;
    put((acct?'<p class="dim" style="padding:8px">업적 '+n+' / '+a.length+' · 라운지 요트 다이스와 같은 업적이에요</p>':'<p class="dim" style="padding:8px">로그인하면 업적을 받을 수 있습니다.</p>')+'<table class="sheet"><tbody>'+a.map(function(x){
      var hide=x.hidden&&!got[x.id];
      return '<tr'+(got[x.id]?' class="me"':'')+'><td>'+(got[x.id]?"✔":"")+'</td><td class="nm" style="max-width:none;white-space:normal">'+esc(hide?"숨은 업적":x.name)+'<br><small class="dim" style="font-weight:400">'+esc(hide?"해내면 알 수 있어요":x.descr)+'</small></td><td class="num">'+x.points+'P</td></tr>';}).join("")+'</tbody></table>');
  },fail);
}

/* ───── 꾸미기: 라운지 요트 다이스의 주사위·펠트 상품 그대로 ───── */
var LK={},SHOP={tab:"dice",items:null,owned:{},eq:{dice:null,felt:null},sel:{dice:null,felt:null},bal:null,busy:false,arm:null};
function lookOf(s){
  if(!G||!G.g||!G.g.P[s]) return myLook();
  var id=G.g.P[s].id,u=null;G.players.forEach(function(p){if(p.id===id)u=p.u;});
  if(id===me) return myLook();
  var l=u&&LK[u];return l?{dice:l.dice||null,felt:l.felt||null}:{dice:null,felt:null};
}
function myLook(){var l=acct&&LK[acct.uid],o=l?{dice:l.dice||null,felt:l.felt||null}:{dice:null,felt:null};if(!o.felt&&SITE.felt)o.felt=SITE.felt;return o;}
/* 라운지에서 고른 사이트 테마(배경 장면·색)와 배경 음악: profiles.eq_theme / eq_bgm 그대로 */
var SITE={theme:"",bgm:"",felt:null};
function siteApply(){
  var info=window.YTHEME&&SITE.theme?window.YTHEME.info(SITE.theme):null;
  YCOMBO.theme(info?SITE.theme:"");
  var k=info?SITE.theme:"";
  /* 3D 풍경(g3kit/pano3d.js)이 있는 테마는 판 뒤를 3D 로, 없으면 2D 그림 */
  var done=function(scene){YV.setBackdrop(scene);};
  if(info&&info.scene&&window.YTHEME){
    import(new URL("../g3kit/pano3d.js?v=1218-p3d-live",location.href).href).then(function(){
      if((SITE.theme||"")!==k)return;var P=window.G3PANO;
      if(P&&P.has(k)){window.YTHEME.apply(k,{noScene:true});if(P.apply(k))return done(true);}
      if(P)P.apply("");done(window.YTHEME.apply(k));
    },function(){done(window.YTHEME.apply(k));});
  }else{if(window.G3PANO)G3PANO.apply("");done(window.YTHEME?window.YTHEME.apply(k):false);}
  SITE.felt=info&&info.felt?{a:info.felt[0],b:info.felt[1]}:null;
  var B=window.YBGM,k=SITE.bgm&&B&&B.has(SITE.bgm)?SITE.bgm:info&&info.bgm&&B&&B.has(info.bgm)?info.bgm:"";
  SND.play(k?"lg_"+k:"yacht");
  if(!G&&$("look").hidden)YV.setLook(myLook());
}
function siteLoad(){
  if(Q.has("debug")&&(Q.has("site")||Q.has("bgm"))){SITE.theme=Q.get("site")||"";SITE.bgm=Q.get("bgm")||"";siteApply();return;}
  if(NODB||!acct)return;
  N.sb().then(function(c){return c.from("profiles").select("eq_theme,eq_bgm").eq("id",acct.uid).single();}).then(function(r){var d=r&&r.data;if(!d)return;
    SITE.theme=d.eq_theme?String(d.eq_theme).replace(/^th_/,""):"";SITE.bgm=d.eq_bgm?String(d.eq_bgm).replace(/^bg_/,""):"";siteApply();},function(){});
}
/* 판에 있는 사람들의 주사위·펠트. 사람이 바뀌면(중간 참가 등) 새로 온 사람 것만 다시 불러옴 */
var lookAsked={};function lookOld(u){return !lookAsked[u]||Date.now()-lookAsked[u]>180000;}
function fetchLooks(){
  if(NODB||!G) return;
  var ids=[];G.players.forEach(function(p){if(p.u&&ids.indexOf(p.u)<0&&lookOld(p.u))ids.push(p.u);});
  if(acct&&ids.indexOf(acct.uid)<0&&lookOld(acct.uid))ids.push(acct.uid);
  if(!ids.length) return;
  ids.forEach(function(u){lookAsked[u]=Date.now();});
  rpc("looks_of",{ids:ids}).then(function(rows){(rows||[]).forEach(function(r){LK[r.user_id]={dice:r.dice||null,felt:r.felt||null};});if(G&&G.phase!=="lobby")paint();},function(){ids.forEach(function(u){delete lookAsked[u];});});
}
function myLookLoad(){
  if(NODB||!acct) return Promise.resolve();
  return rpc("looks_of",{ids:[acct.uid]}).then(function(rows){var r=(rows||[])[0];LK[acct.uid]={dice:r&&r.dice||null,felt:r&&r.felt||null};},function(){});
}
function shopLoad(){
  if(NODB) return Promise.resolve();
  return N.sb().then(function(c){
    var jobs=[SHOP.items?Promise.resolve({data:SHOP.items}):c.from("items").select("id,kind,name,price,data,sort").in("kind",["dice","felt"]).order("sort")];
    if(acct) jobs.push(rpc("claim_level_rewards",{}).then(null,function(){}).then(function(){return Promise.all([c.from("owned").select("item_id").eq("user_id",acct.uid),rpc("my_points",{}).then(null,function(){return null;}),c.from("profiles").select("eq_dice,eq_felt").eq("id",acct.uid).single()]);}));
    return Promise.all(jobs);
  }).then(function(r){
    if(r[0]&&r[0].data) SHOP.items=r[0].data;
    if(r[1]){SHOP.owned={};((r[1][0]&&r[1][0].data)||[]).forEach(function(o){SHOP.owned[o.item_id]=true;});
      var p=r[1][1];SHOP.bal=p&&typeof p.balance==="number"?p.balance:null;
      var e=r[1][2]&&r[1][2].data;if(e){SHOP.eq={dice:e.eq_dice||null,felt:e.eq_felt||null};}}
  },function(){});
}
function itemsOf(t){return (SHOP.items||[]).filter(function(it){return it.kind===t;});}
function itemById(id){return (SHOP.items||[]).filter(function(it){return it.id===id;})[0]||null;}
function shopState(t,id){
  var eq=SHOP.eq[t]===id;
  if(!id) return {st:eq?"eq":"own",txt:"기본",def:true};
  var it=itemById(id);if(!it) return {st:"none",txt:"준비 중"};
  if(SHOP.owned[id]) return {st:eq?"eq":"own",txt:eq?"장착 중":"가진 것",it:it};
  var d=it.data||{};
  if(typeof it.price!=="number"||d.ach||d.lv) return {st:"rew",txt:d.lv?"레벨 "+d.lv+" 보상":"특별 보상",it:it};
  return {st:"buy",txt:it.price+"P",it:it};
}
function swatch(t,it){
  var d=it&&it.data||{};
  if(t==="dice"){var L=YV.diceLook(it?d:null),bg=L.bg.length>1?"linear-gradient(145deg,"+L.bg.join(",")+")":L.bg[0];return '<i class="dz" style="background:'+bg+'"><b style="background:'+L.red+'"></b></i>';}
  var a=/^#[0-9a-f]{6}$/i.test(d.a||"")?d.a:"#165a4d",b=/^#[0-9a-f]{6}$/i.test(d.b||"")?d.b:"#0c3a32";
  return '<i class="fz" style="background:radial-gradient(circle,'+a+','+b+')"></i>';
}
function lookNow(){
  var di=itemById(SHOP.sel.dice),fi=itemById(SHOP.sel.felt);
  YV.setLook({dice:di?di.data:null,felt:fi?fi.data:null});
}
function lookPaint(){
  Array.prototype.forEach.call($("lkTabs").children,function(b){b.classList.toggle("on",b.dataset.t===SHOP.tab);});
  var t=SHOP.tab,sel=SHOP.sel[t],b=$("lkAct"),s=shopState(t,sel),list=[null].concat(itemsOf(t));
  $("lkList").innerHTML=list.map(function(it){
    var id=it?it.id:"",q=shopState(t,it?it.id:null);
    return '<button data-k="'+esc(id)+'" class="'+((sel||"")===id?"on ":"")+"s-"+q.st+'">'+swatch(t,it)+'<span>'+esc(it?it.name:"기본")+'</span><small>'+(q.st==="eq"?"장착 중":q.txt)+'</small></button>';
  }).join("")+(SHOP.items?"":'<p class="dim" style="padding:8px">'+(NODB?"서버를 쓰지 않는 시험 주소예요.":"상품을 불러오는 중…")+'</p>');
  $("lkBal").textContent=NODB?"시험 주소 · 입혀 보기만":!acct?"로그인하면 사고 장착할 수 있어요":SHOP.bal==null?"":"내 포인트 "+SHOP.bal.toLocaleString()+"P";
  b.hidden=false;var can=acct&&!NODB&&!SHOP.busy;
  if(s.st==="eq"){b.textContent="장착 중";b.disabled=true;}
  else if(s.st==="own"){b.textContent=s.def?"기본으로":"장착";b.disabled=!can;}
  else if(s.st==="buy"){var short=SHOP.bal!=null&&SHOP.bal<s.it.price;b.textContent=short?"포인트 부족 ("+s.it.price+"P)":SHOP.arm===s.it.id?"한 번 더 누르면 삽니다":"사기 "+s.it.price+"P";b.disabled=!can||short;}
  else{b.textContent=s.txt;b.disabled=true;}
}
function lookPick(id){SHOP.sel[SHOP.tab]=id||null;SHOP.arm=null;lookNow();lookPaint();}
function lookAct(){
  var t=SHOP.tab,id=SHOP.sel[t],s=shopState(t,id);if(!acct||SHOP.busy)return;
  if(s.st==="buy"){
    if(SHOP.arm!==s.it.id){SHOP.arm=s.it.id;lookPaint();return;}
    SHOP.busy=true;SHOP.arm=null;lookPaint();
    rpc("buy_item",{item:s.it.id}).then(function(p){SHOP.owned[s.it.id]=true;SND.sfx("good");if(p&&typeof p.balance==="number")SHOP.bal=p.balance;say("'"+s.it.name+"'을(를) 샀어요! 장착을 눌러 써 보세요.");},function(e){say(/not enough/.test(e&&e.message||"")?"포인트가 모자라요.":/already/.test(e&&e.message||"")?"이미 가지고 있어요.":"사지 못했어요. 잠시 후 다시 해 주세요.");})
      .then(function(){SHOP.busy=false;lookPaint();});
  }else if(s.st==="own"){
    SHOP.busy=true;lookPaint();
    rpc("equip_item",{slot:t,item:id||null}).then(function(){SHOP.eq[t]=id||null;var it=itemById(id);(LK[acct.uid]=LK[acct.uid]||{})[t]=it?it.data:null;SND.sfx("click");},function(){say("바꾸지 못했어요. 잠시 후 다시 해 주세요.");})
      .then(function(){SHOP.busy=false;lookPaint();});
  }
}
function lookOpen(){
  if(locked()||!YV.ready())return;
  SHOP.sel=Object.assign({},SHOP.eq);SHOP.arm=null;
  show("look");lookPaint();YV.demo();lookNow();
  shopLoad().then(function(){if(!$("look").hidden){SHOP.sel=Object.assign({},SHOP.eq);lookNow();lookPaint();}});
}
function lookClose(){YV.demo();YV.setLook(myLook());show("home");}

/* ───── 소리 ───── */
YV.onEvent=function(n){if(n==="pour"&&viewSeat===myPi())return;SND.sfx({shake:"yrat",rattle:"yrat",pour:"ypour",land:"yland",hold:"",settle:""}[n]||"");};
function sndLabel(){var t=SND.label();$("bSnd").textContent=t;$("bSnd0").textContent=t;}
/* ───── 버튼 ───── */
function on(id,ev,f){$(id).addEventListener(ev,f);}
function paintLv(){var s=$("sLv");if(!s)return;Array.prototype.forEach.call(s.children,function(b){b.classList.toggle("on",+b.dataset.v===soloLv);});}
on("mBody","click",function(e){var b=e.target.closest("#sLv [data-v]");if(b){soloLv=+b.dataset.v;store("y3-lv",String(soloLv));paintLv();}});
on("bSolo","click",function(){
  sheetOpen=false;$("mTitle").textContent="혼자 하기";
  $("mBody").innerHTML='<p class="dim">봇과 겨뤄요. 봇전은 순위에 들어가지 않아요.</p><h2>봇 수준</h2><div class="seg" id="sLv">'+[1,2,3].map(function(l){return '<button data-v="'+l+'">'+LVN[l]+'</button>';}).join("")+'</div>';
  paintLv();
  $("mBtns").innerHTML='<button class="btn pri" id="mSolo">시작</button><button class="btn ghost" id="mClose">닫기</button>';$("modal").hidden=false;
});
on("bTut","click",openHow);on("bHow","click",openHow);
/* 게임 방법: 실제 게임 화면 그림을 넘겨 보며 누르는 순서를 봅니다(g3kit/tut.js). 그림은 assets/yacht/tut/ */
function openHow(){
  var A="../assets/yacht/tut/";store("y3-tut","1");
  window.G3TUT.open({title:"요트 다이스 게임 방법",pages:[
    {img:A+"1.webp?v=1208-lobby",h:"① 시작하기",t:"<b>혼자 하기</b>는 요트봇과 1대1이에요. 난이도를 고르고 <b>혼자 하기 (봇전)</b>를 누르세요. <b>같이 하기</b>는 <b>방 만들기</b>를 눌러 친구에게 방 코드나 초대 링크를 보내요."},
    {img:A+"2.webp?v=1208-1300",h:"② 흔들기",t:"아래 <b>흔들기</b> 버튼(또는 나무 컵)을 누르면 주사위가 컵에 들어가고 컵을 계속 흔들어요. 시간 제한은 없어요."},
    {img:A+"3.webp?v=1208-1300",h:"③ 던지기 · 취소",t:"흔드는 동안 <b>던지기</b>를 누르면 컵이 기울며 주사위가 쏟아져 굴러요. <b>취소</b>를 누르면 굴린 횟수를 쓰지 않고 흔들기 전으로 돌아가요. 한 차례에 <b>3번까지</b> 던질 수 있어요."},
    {img:A+"4.webp?v=1208-1300",h:"④ 고정할 주사위 고르기",t:"남기고 싶은 <b>주사위를 누르면</b> 판 아래 칸으로 옮겨져 고정돼요. 다시 누르면 판으로 돌아가요. 흔드는 동안은 바꿀 수 없으니 취소한 뒤 다시 골라요."},
    {img:A+"5.webp?v=1208-1300",h:"⑤ 다시 흔들기",t:"<b>다시 흔들기</b>를 누르면 고정한 주사위는 그대로 두고 나머지만 컵에 담아 흔들어요. 버튼에 남은 횟수가 보여요."},
    {img:A+"6.webp?v=1208-1300",h:"⑥ 점수 칸에 적기",t:"아래 점수판의 <b>노란 칸</b>이 지금 적을 수 있는 점수예요. <b>가장 밝은 칸</b>이 추천이에요. 한 칸을 누르면 적히고 다음 차례로 넘어가요. 3번을 다 안 던져도 언제든 적을 수 있어요. 0점 칸은 한 번 더 눌러야 적혀요."},
    {img:A+"7.webp?v=1208-1300",h:"⑦ 다른 사람 판 보기 · 점수표",t:"모두 <b>동시에</b> 자기 판을 채워요. 위의 <b>작은 판</b>에서 다른 사람이 흔들고 던지는 모습과 고정한 주사위(오른쪽 칸)가 보여요. 누르면 그 사람 판을 크게 볼 수 있어요. <b>점수표</b>는 모두의 점수를 한눈에 보여 줘요."},
    {img:A+"8.webp?v=1208-1300",h:"⑧ 끝 · 결과",t:"모두 12칸을 채우면 끝나요. 위쪽 1~6 합이 <b>63 이상이면 +35</b> 보너스. 총점이 가장 높은 사람이 1등이고, 로그인했다면 기록·포인트·업적이 남아요. 방장은 <b>한 판 더</b>를 누를 수 있어요."}
  ]});
}on("bMake","click",startRoom);
on("bJoin","click",function(){joinRoom($("code").value);});
on("rooms","click",function(e){var b=e.target.closest("[data-code]");if(b){if(b.dataset.w==="1")N.wantWatch=1;joinRoom(b.dataset.code,b.dataset.late==="1");}});
on("bLeave","click",leave);
on("bQuit","click",function(){if(G&&G.phase==="play"&&!confirm("판에서 나갈까요?"))return;leave();});
on("bStart","click",function(){room.act({t:"start"});});
on("bRoll","click",mainBtn);on("bCancel","click",cancelNow);
on("card","click",function(e){var b=e.target.closest("[data-c]");if(b&&b.classList.contains("can"))scoreNow(+b.dataset.c);});
on("hChips","click",function(e){if(e.target.id==="bChipT"){setChipMode(chipMode==="dice"?"full":"dice");return;}var b=e.target.closest("[data-seat]");if(!b||!G||!G.g)return;if(viewSeat!==+b.dataset.seat)YCOMBO.hide();viewSeat=+b.dataset.seat;armZero=-1;paint();});
on("fTurn","click",function(e){if(e.target.id==="bBack"){YCOMBO.hide();viewSeat=myPi();paint();}
  else if(e.target.id==="bAwayOff"&&room&&G&&G.g){var b=G.g.B[myPi()];if(b){room.act({t:"back",gid:G.gid});say("자동 진행을 껐어요. 이어서 두세요.");}}});
window.addEventListener("keydown",function(e){
  if(/INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||"")||$("play").hidden) return;
  if(e.code==="Space"&&!$("bRoll").disabled&&!$("bRoll").hidden){e.preventDefault();mainBtn();}
  if(e.code==="Escape"&&!$("bCancel").hidden&&$("modal").hidden){cancelNow();}
  var k=+e.key;if(k>=1&&k<=5&&YV.state().pick){toggleHold(k-1);}
});
on("bBot","click",function(){room.act({t:"bot+"});});
on("rPlayers","click",function(e){var b=e.target.closest("[data-del]");if(b)room.act({t:"bot-",id:b.dataset.del});});
on("rPlayers","change",function(e){var s=e.target.closest("[data-bot]");if(s)room.act({t:"botlv",id:s.dataset.bot,lv:+s.value});});
on("oPub","change",function(e){room.act({t:"opts",pub:e.target.checked});});
on("bCopy","click",function(){
  var u=location.origin+location.pathname+location.search+"#"+G.code;
  if(navigator.clipboard) navigator.clipboard.writeText(u).then(function(){say("초대 링크를 복사했습니다.");},function(){say(u);}); else say(u);
});
on("bRec","click",recOpen);
on("bRule","click",function(){
  sheetOpen=false;$("mTitle").textContent="점수 규칙";
  $("mBody").innerHTML='<ul class="how"><li>한 차례에 <b>최대 3번</b> 굴려요. 흔들기를 누르면 컵을 흔들고, 던지기로 쏟아요(취소하면 횟수를 쓰지 않아요). 두 번째부터는 고정할 주사위를 눌러 판 아래 칸에 두고 나머지만 다시 흔들어요.</li><li>차례마다 <b>12칸 중 한 칸</b>을 골라 점수를 적어요. 맞지 않는 칸에 적으면 0점이에요. 12칸을 모두 채우면 끝.</li><li><b>Aces~Sixes</b>: 그 눈의 합. 여섯 칸 합이 <b>63점 이상이면 +35</b> 보너스.</li><li><b>Choice</b>: 주사위 5개의 합.</li><li><b>4 of a Kind</b>: 같은 눈 4개 이상이면 5개의 합.</li><li><b>Full House</b>: 같은 눈 3개+2개면 5개의 합.</li><li><b>S. Straight</b>: 4개 연속이면 15점. <b>L. Straight</b>: 5개 연속이면 30점.</li><li><b>Yacht</b>: 5개 모두 같은 눈이면 50점.</li><li>모두 <b>동시에</b> 자기 점수판을 채워요. 위쪽 이름표를 누르면 다른 사람 판을 볼 수 있어요.</li><li>방에서 오래(90초) 아무것도 안 하거나 나가면 자동으로 둡니다. 자동으로 둔 판은 기록되지 않아요.</li><li>컴퓨터에서는 스페이스바로 흔들고 던지고, Esc 로 흔들기를 취소하고, 숫자 1~5로 주사위를 고정할 수 있어요.</li></ul>';
  $("mBtns").innerHTML='<button class="btn" id="mClose">닫기</button>';$("modal").hidden=false;
});
on("bLook","click",lookOpen);
on("lkBack","click",lookClose);
on("lkAct","click",lookAct);
$("lkTabs").addEventListener("click",function(e){var b=e.target.closest("button");if(b){SHOP.tab=b.dataset.t;SHOP.arm=null;lookPaint();}});
$("lkList").addEventListener("click",function(e){var b=e.target.closest("button");if(b)lookPick(b.dataset.k);});
on("mBody","click",function(e){
  var b=e.target.closest("[data-tab],[data-per]");if(!b)return;
  if(b.dataset.tab)recTab=b.dataset.tab;else recPer=b.dataset.per;recOpen();
});
on("bSheet","click",function(){if(G&&G.g)openSheet(G.phase==="over");});
on("mBtns","click",function(e){
  var id=e.target.id;
  if(id==="mClose"){sheetOpen=false;$("modal").hidden=true;}
  else if(id==="mSolo"){$("modal").hidden=true;startSolo(false);}
  else if(id==="mAgain"){if(G.solo){room.act({t:"again"});room.act({t:"start"});}else room.act({t:"again"});}
  else if(id==="mLeave"){leave();}
});
function sndNext(){SND.setMode(SND.mode()+1);sndLabel();SND.sfx("click");}
on("bSnd","click",sndNext);on("bSnd0","click",sndNext);
on("nick","change",function(){store("g3-name",myName());});
setInterval(function(){
  if(!G||G.phase==="lobby"||!G.g) return;
  if(stale&&!YV.busy()){stale=false;paint();}
  var vm=YV.state().mode;if(vm!==paintedMode&&!YV.busy()){paintedMode=vm;paint();}
  /* 내 화면에서 먼저 흔들었는데(또는 취소) 방장 쪽이 끝내 다르면 방장 상태로 맞춤 */
  var ms=myPi();
  if(ms>=0&&viewSeat===ms&&!sent&&!YV.busy()&&Date.now()-localAt>2500){var vb=G.g.B[ms],vc=YV.state();if(vc.cur&&vc.mode!=="throw"&&!!vc.cur.sh!==!!vb.sh&&vc.cur.n===vb.n){shown.key="";paint();}}
  /* 보낸 것이 방장에게 닿지 않았으면 다시 할 수 있게 */
  if(sent){var s=myPi(),b=s>=0&&G.g.B[s];if(!b||sent.key!==b.n+":"+b.k||Date.now()-sent.at>4000){sent=null;paint();}}
},200);

/* ───── 시작 ───── */
$("nick").value=clean(Q.get("name")||store("g3-name")||("손님"+Math.floor(100+Math.random()*900)));
soloLv=+(store("y3-lv")||2)||2;if(!LVN[soloLv])soloLv=2;paintLv();
function fitPad(){
  if(!$("look").hidden){YV.setPad(56,$("look").querySelector(".lkSheet").offsetHeight,0);return;}
  /* 가로로 넓은 PC 화면: 점수판을 오른쪽에 두고 판을 크게(아래에 두면 판·주사위가 너무 작아짐) */
  var pl0=!$("play").hidden,wide=pl0&&innerHeight>520&&innerWidth>=980&&innerWidth>=innerHeight*1.3;
  document.body.classList.toggle("wide",wide);
  var pl=pl0,side=pl&&(innerHeight<=520||wide),h=pl?$("hud").getBoundingClientRect().height:20,f=pl&&!side?$("foot").getBoundingClientRect().height:8;
  /* 흔들 때 아래 글줄·버튼이 생겼다 없어져도 판 크기가 출렁이지 않게: 같은 화면 크기에서는 가장 컸던 높이를 유지 */
  var key=innerWidth+"x"+innerHeight+(pl?"p":"")+(side?"s":"")+chipMode;if(fitPad.k!==key){fitPad.k=key;fitPad.h=0;fitPad.f=0;}
  h=fitPad.h=Math.max(fitPad.h,h);f=fitPad.f=Math.max(fitPad.f,f);
  YV.setPad(Math.round(h)+4,Math.round(f)+4,side?Math.round($("foot").getBoundingClientRect().width):0);
  document.body.style.setProperty("--hudh",Math.round(h)+"px");
}
window.G3CHAT.init({cid:me,name:myName,say:say});
if(window.G3ACCT) window.G3ACCT.init({game:"yacht",mount:$("acctBar"),nick:myName,say:say});
N.account().then(function(a){if(!a)return;acct=a;siteLoad();myLookLoad().then(function(){if(!G&&$("look").hidden)YV.setLook(myLook());});shopLoad();$("nick").value=clean(a.name);$("nick").disabled=true;$("nick").title="로그인한 계정의 별명입니다";});
SND.play("yacht");sndLabel();
YV.init($("cv")).then(function(){fitPad();if(Q.has("debug")&&(Q.has("site")||Q.has("bgm")))siteLoad();YV.setLook(myLook());paint();if(Q.has("look")&&!location.hash&&!G)N.account().then(function(){setTimeout(function(){if(!G&&$("look").hidden)lookOpen();},50);});},function(){say("3D 도구를 받지 못했습니다. 인터넷을 확인하고 새로고침해 주세요.");});
window.addEventListener("resize",function(){setTimeout(fitPad,50);});
new MutationObserver(function(){fitPad();}).observe($("play"),{attributes:true,attributeFilter:["hidden"]});
if(Q.has("debug")) window.__g3={state:function(){return G;},room:function(){return room;},view:function(){return {seat:viewSeat,shown:shown,yv:YV.state()};},me:me,sent:function(){return sent;},roll:rollNow,hold:toggleHold,score:scoreNow,seat:myPi};
var h0=location.hash.replace("#","");
if(h0.length===5&&!NODB&&window.G3PVLOCK){window.addEventListener("g3pvopen",function(){if(!room)joinRoom(h0);});startWatch();}
else if(h0.length===5&&!NODB) joinRoom(h0); else startWatch();
/* 칭호·닉네임 효과를 불러오면 다시 그림 */
window.addEventListener("g3deco",function(){try{paint();}catch(e){}});
})();
