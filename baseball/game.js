/* 한방 야구: 방(대기실·점수)과 던지기·치기 조작 연결. 규칙·공 움직임·봇은 engine.js, 3D 는 view.js
   ── 두 사람 대전 방식 ──
   투수가 던지면(구종·자리·정확도) 방장이 공을 정해 모두에게 알리고, 타자 기기가 "언제 어디를 휘둘렀나"를 재서 보냅니다.
   결과는 같은 씨앗으로 계산하므로 친 사람은 바로 봅니다. 방장이 투수일 때는 왕복 시간만큼 내 화면을 늦춰 서로 맞춥니다. */
(function(){
"use strict";
var K=window.BB,N=window.G3NET,Q=N.Q,me=N.cid(),V=window.BV;
var GAME="baseball",GNAME="한방 야구",MAXP=2,BOTN=["봇 만루","봇 강속구","봇 번트","봇 홈송구"];
var LVN={1:"쉬움",2:"보통",3:"어려움"},INN={1:"1이닝",3:"3이닝",5:"5이닝"},SPN={1:"느린 공",2:"보통 공",3:"빠른 공"};
var NODB=Q.has("nodb");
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
      if(INN[a.inn]) G.opts.inn=+a.inn;
      if(SPN[a.spd]) G.opts.spd=+a.spd;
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
      /* 먼저 공격할 사람은 판마다 바뀜(혼자 하기는 고른 대로) */
      var ps=G.players.slice(),f=G.solo&&G.opts.first!=null?G.opts.first:+G.gid%2;if(f===1)ps.reverse();
      G.g=K.newGame(ps,{inn:G.opts.inn,spd:G.opts.spd});
      G.phase="play"; absent={}; return true;
    case "pitch":                                 /* 던짐: 투수 쪽 사람(봇·자리 비움은 방장) */
      if(G.phase!=="play"||a.gid!==G.gid||a.n!==g.n||g.ph!=="pitch") return false;
      if(seatOf(G,from)!==K.pitSeat(g)&&!host) return false;
      if(g.tm>=0&&host&&a.fc)K.timeOut(g,0);
      return K.throwIt(g,{k:a.k,x:a.x,y:a.y,q:a.q,lv:host?a.lv:0},K.seedOf(G.gid,g.n,1));
    case "swing":                                 /* 휘두름(또는 지켜봄): 타자 쪽 사람 */
      if(G.phase!=="play"||a.gid!==G.gid||a.n!==g.n||g.ph!=="fly") return false;
      if(seatOf(G,from)!==K.batSeat(g)&&!host) return false;
      return K.swingIt(g,a.sw||null,K.seedOf(G.gid,g.n,2));
    case "ord": case "subb": case "tm": case "run": case "rdone":      /* 공격 쪽 작전과 주루 */
      if(G.phase!=="play"||a.gid!==G.gid||a.n!==g.n) return false;
      if(seatOf(G,from)!==K.batSeat(g)&&!host) return false;
      return a.t==="ord"?K.orders(g,a):a.t==="subb"?K.subB(g,a.k):a.t==="tm"?K.timeOut(g,a.on):a.t==="run"?K.runCmd(g,a.c):K.runDone(g,a.cm);
    case "subp": case "pick": case "cs": case "df": case "ibb":                              /* 수비 쪽: 투수 교체, 견제, 도루 송구 */
      if(G.phase!=="play"||a.gid!==G.gid||a.n!==g.n) return false;
      if(seatOf(G,from)!==K.pitSeat(g)&&!host) return false;
      return a.t==="df"?K.setDef(g,a.k):a.t==="ibb"?K.walkIt(g):a.t==="subp"?K.subP(g,a.k):a.t==="pick"?K.pickIt(g,a.b,K.seedOf(G.gid,g.n,5)):K.csIt(g,a.rt);
    case "next":
      if(!host||G.phase!=="play"||a.gid!==G.gid||a.n!==g.n) return false;
      if(!K.next(g)) return false;
      if(g.over) G.phase="over";
      return true;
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
function newRoomState(){return {v:1,host:me,code:"",pub:true,phase:"lobby",opts:{inn:3,spd:2},players:[{id:me,name:myName(),bot:0,u:acct?acct.uid:null}],g:null,bn:0};}

/* ───── 들어가기·나가기 ───── */
function makeRoom(){
  store("g3-name",myName());
  var r=new N.Room({game:GAME,cid:me,name:myName(),uid:function(){return acct?acct.uid:null;},reduce:reduce,tick:tick,
    onState:function(g){G=g;paint();},
    onChat:function(p){window.G3CHAT.onRoomMsg(p);},
    onError:function(m){say(m);leave();}});
  /* 실시간 쪽지(t:"rt", 지연 재기)는 판에 넣지 않습니다. 나머지는 원래대로 */
  var base=r._msg;r._msg=function(p){if(p&&p.t==="rt"){if(!this.closed)rtMsg(p);return;}base.call(this,p);};
  return r;
}
function stopWatch(){if(watch){watch.close();watch=null;}}
function locked(){if(window.G3PVLOCK){say("미리보기는 관리자 계정으로 로그인해야 열립니다.");return true;}return false;}
var soloLv=1,soloInn=3,soloSpd=2,soloFirst=1;
function startSolo(lv){
  if(locked()) return;
  stopWatch();room=makeRoom();var s=newRoomState();s.pub=false;s.solo=true;s.bn=1;s.opts.inn=soloInn;s.opts.spd=soloSpd;s.opts.first=soloFirst;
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
  V.mode("home");myField();
  paint();startWatch();
}
function startWatch(){
  if(NODB||watch) return;
  watch=N.watchRooms(GAME,me,function(list){
    var el=$("rooms");
    if(!list.length){el.innerHTML='<p class="dim">지금 열려 있는 방이 없습니다.</p>';return;}
    el.innerHTML=list.slice(0,12).map(function(r){var x='<button class="btn sm" data-code="'+esc(r.code)+'"><span>'+esc(r.name)+'의 방 · '+(INN[r.inn]||INN[3])+'</span><span>'+(+r.n||0)+'/2 '+(r.st?"관전":"들어가기")+'</span></button>';return r.st?x:'<div class="rrow">'+x+'<button class="btn sm ghost rw" data-code="'+esc(r.code)+'" data-w="1">관전</button></div>';}).join("");
  });
}

/* ───── 그리기 ───── */
var COL=["#5aa2f0","#f0705a"];
function show(id){["home","room","play","look"].forEach(function(k){$(k).hidden=k!==id;});document.body.classList.toggle("playing",id==="play");document.body.classList.toggle("looking",id==="look");}
function myPi(){if(!G||!G.g)return -1;return seatOf(G,me);}
function paint(){
  if(!G){if($("look").hidden)show("home");return;}
  if(room&&room.isHost()&&!G.solo) room.advertise(G.pub&&G.phase!=="over"?{code:G.code,name:(G.players[0]||{}).name||"",n:G.players.length,inn:G.opts.inn,st:G.phase==="lobby"?0:1}:null);
  if(G.phase==="lobby"){show("room");paintRoom();$("modal").hidden=true;overFor=null;sheetOpen=false;rtStop();V.mode("home");myField();return;}
  show("play");paintPlay();
}
function paintRoom(){
  var host=G.host===me,n=G.players.length;
  $("rCode").textContent=G.solo?"봇전":G.code;
  $("bCopy").hidden=!!G.solo;
  $("rPlayers").innerHTML=G.players.map(function(p,i){
    var r='<div class="p"><span class="dot" style="background:'+COL[i]+'"></span><span class="nm">'+(window.G3DECO?window.G3DECO.nameHTML(p.name,p.u):esc(p.name))+'</span>';
    if(p.bot){
      if(host) r+='<select data-bot="'+esc(p.id)+'">'+[1,2,3].map(function(l){return '<option value="'+l+'"'+(p.bot===l?" selected":"")+'>'+LVN[l]+'</option>';}).join("")+'</select><button class="x" data-del="'+esc(p.id)+'" aria-label="봇 빼기">×</button>';
      else r+='<small>봇 · '+LVN[p.bot]+'</small>';
    }else r+='<small>'+(p.id===G.host?"방장":"")+(p.id===me?" (나)":"")+'</small>';
    return r+'</div>';
  }).join("");
  $("rHost").hidden=!host;
  $("bBot").disabled=n>=MAXP;
  Array.prototype.forEach.call($("oInn").children,function(b){b.classList.toggle("on",+b.dataset.v===G.opts.inn);});
  Array.prototype.forEach.call($("oSpd").children,function(b){b.classList.toggle("on",+b.dataset.v===G.opts.spd);});
  $("oPubL").hidden=!!G.solo;$("oPub").checked=!!G.pub;
  $("oDesc").textContent=INN[G.opts.inn]+" 동안 번갈아 던지고 쳐요. "+SPN[G.opts.spd]+". 수비는 저절로 돼요. 주루는 각자 자동과 수동 중에 골라요. 비기면 연장 두 이닝(주자 2루에서 시작)까지 해요.";
  $("rInfo").textContent=n<2?"두 명이 있어야 시작할 수 있어요. 봇을 넣어도 돼요.":host?"":"방장이 시작하기를 기다리는 중입니다.";
  $("bStart").hidden=!host;$("bStart").disabled=n!==2;
}
function nm(s){return G.g.P[s].name;}
function toast(t,cls,ms,sub){var el=$("toast");el.innerHTML="<b></b><small></small>";el.firstChild.textContent=t;el.lastChild.textContent=sub||"";el.className="on "+(cls||"");clearTimeout(toastT);toastT=setTimeout(function(){el.className="";},ms||1300);}
/* 아직 화면에서 안 끝난 공이면 점수판은 치기 전 그대로 보여 줌 */
function seen(){
  var g=G.g,p=g.play;if(!p||g.ph!=="show"&&g.ph!=="over"||!R||R.shown||R.n!==g.n) return g;
  var o=Object.assign({},g,{outs:p.o0,b:p.b0,s:p.s0,on:p.on0,sc:p.sc0});
  o.ln=g.ln.map(function(a,s){a=a.slice();if(s===p.bs)a[a.length-1]-=p.runs;return a;});return o;
}
function dots(n,m,c){var h="";for(var i=0;i<m;i++)h+='<i class="'+(i<n?c:"")+'"></i>';return h;}
var chipKey="",brdKey="";
function paintHud(){
  var g=G.g,mine=myPi(),v=seen(),bs=K.batSeat(g);
  var key=v.sc.join(":")+"|"+bs+"|"+g.P.map(function(p){return p.name;}).join(",")+"|"+mine+"|"+(window.G3DECO?1:0);
  if(chipKey!==key){chipKey=key;
    var view=mine===1?[1,0]:[0,1];
    $("hChips").innerHTML=view.map(function(i){var p=g.P[i];return '<div class="chip'+(i===mine?" me":"")+'" style="--c:'+COL[i]+'"><span class="n">'+dnm(p.name,p.id)+(i===mine?" (나)":"")+'</span><small class="ro'+(bs===i?" at":"")+'">'+(bs===i?"공격":"수비")+'</small><b class="sc">'+v.sc[i]+'</b></div>';}).join('<span class="vs">:</span>');
  }
  var k2=[g.i,g.half,v.b,v.s,v.outs,v.on.join(""),v.sc.join(":"),g.n,g.P[0].name,g.P[1].name].join("|");
  if(brdKey!==k2){brdKey=k2;
    $("hCnt").innerHTML='<b class="in">'+g.i+"회"+(g.half?"말":"초")+'</b><svg viewBox="0 0 34 24" width="34" height="24">'+[[24,12],[17,5],[10,12]].map(function(p,i){return '<rect x="-4.4" y="-4.4" width="8.8" height="8.8" transform="translate('+p[0]+' '+(p[1]+2)+') rotate(45)" class="'+(v.on[i]?"on":"")+'"/>';}).join("")+'</svg><span class="ct"><em>B</em>'+dots(v.b,3,"g")+'</span><span class="ct"><em>S</em>'+dots(v.s,2,"y")+'</span><span class="ct"><em>O</em>'+dots(v.outs,2,"r")+'</span>';
    V.board(v);
  }
  paintVs(g,mine);
}
/* 투수(체력)와 타자 소개 줄 */
var vsKey="",HN={L:"좌",R:"우"};
function stam(g,s){var u=K.staLeft(g,s);return '<span class="stm'+(u<.2?" low":u<.45?" mid":"")+'"><i style="width:'+Math.round(u*100)+'%"></i></span>';}
function paintVs(g,mine){
  var P=K.pitcherOf(g),B=K.batter(g),ps=K.pitSeat(g),bs=K.batSeat(g),k=[g.pi.join(),Math.round(K.staLeft(g,ps)*50),g.lu[bs][g.up[bs]%9],g.up[bs],bs,mine,g.df].join("|");
  if(k===vsKey)return;vsKey=k;
  $("hVs").innerHTML='<span class="pp"><em>'+HN[P.h]+'투</em><b>'+P.n+'</b>'+stam(g,ps)+'</span><span class="bp"><em>'+HN[B.h]+'타</em><b>'+(g.up[bs]%9+1)+'번 '+B.n+'</b><small>'+btype(B)+'</small></span>'+(g.df?'<span class="dp">수비 '+K.DEFN[g.df]+'</span>':"");
}
function btype(b){return b.p>=4?"거포":b.s>=4?"준족":b.c>=4?"교타자":"만능";}
/* 상황 도움말: 지금 떠올리면 좋은 야구 상식 한 줄. 누르면 접히고 다시 누르면 펴짐(기기에 저장) */
var tipM=store("bb-tip")==="0"?0:1,tipK="";
function setTip(v){tipM=v?1:0;store("bb-tip",String(tipM));tipK="";}
function paintTip(){
  var g=G.g,mine=myPi(),on=mine>=0&&G.phase==="play"&&g.ph==="pitch"&&R&&R.n===g.n&&!R.sent,s=on?(tipM?K.tip(g,mine===K.pitSeat(g)?"pit":"bat"):"-"):"";
  if(s===tipK)return;tipK=s;var e=$("tip");e.hidden=!s;e.className=tipM?"":"off";e.lastChild.textContent=tipM?s:"도움말";
}
function paintPlay(){
  fetchLooks();
  var g=G.g;
  rtStart();
  $("hMode").textContent=INN[g.inn]+(g.i>g.inn?" · 연장":"");
  paintHud();
  if(G.phase==="over"&&overFor!==G.gid){overFor=G.gid;V.board(g);setTimeout(function(){if(G&&G.phase==="over"&&overFor===G.gid){openSheet(true);srvPractice();}},900);SND.sfx("over");}
  else if(sheetOpen) openSheet(G.phase==="over");
  srvSync();
}
function sheetHTML(){
  var g=G.phase==="over"?G.g:seen(),mine=myPi(),n=Math.max(g.inn,g.ln[0].length,g.ln[1].length),h='<div class="sheetwrap"><table class="sheet ln"><thead><tr><th></th>',i;
  for(i=1;i<=n;i++)h+="<th>"+i+"</th>";h+="<th>R</th><th>H</th></tr></thead><tbody>";
  [1,0].forEach(function(s){h+='<tr'+(s===mine?' class="me"':'')+'><td class="nm"><span style="color:'+COL[s]+'">●</span> '+dnm(g.P[s].name,g.P[s].id)+'</td>';for(i=0;i<n;i++)h+='<td class="num">'+(g.ln[s][i]==null?(G.phase==="over"&&s===0&&i===g.i-1?"X":""):g.ln[s][i])+'</td>';h+='<td class="big">'+g.sc[s]+'</td><td class="num">'+g.st[s].h+'</td></tr>';});
  h+='</tbody></table><table class="sheet" style="margin-top:8px"><thead><tr><th>등수</th><th>이름</th><th>점수</th><th>홈런</th><th>볼넷</th><th>잡은 삼진</th><th>도루</th><th>빠른 타구</th></tr></thead><tbody>'+K.ranking(g).map(function(r){
    var t=g.st[r.s],p=g.P[r.s];
    return '<tr'+(r.s===mine?' class="me"':'')+'><td class="num">'+r.rank+'</td><td class="nm">'+dnm(p.name,p.id,1)+'</td><td class="big">'+g.sc[r.s]+'</td><td class="num">'+t.hr+'</td><td class="num">'+t.bb+'</td><td class="num">'+t.k+'</td><td class="num">'+t.sb+'</td><td class="num">'+(t.ev?t.ev+"km/h":"-")+'</td></tr>';
  }).join("")+'</tbody></table></div>';
  var d=Math.max(g.st[0].ds,g.st[1].ds);if(d)h+='<p class="dim">가장 멀리 날아간 홈런: '+d+'m</p>';
  return h;
}
function openSheet(final){
  sheetOpen=true;
  var g=G.g;
  $("mTitle").textContent=final?(g.win<0?"결과 · 무승부":"결과 · 1등 "+nm(g.win)):"점수표";
  $("mBody").innerHTML=sheetHTML();
  var b="";
  if(final){
    b+=G.host===me?'<button class="btn pri" id="mAgain">한 판 더</button>':'<p class="dim" style="flex:1 1 100%">방장이 다시 시작하기를 기다리는 중입니다.</p>';
    b+='<button class="btn ghost" id="mLeave">나가기</button><button class="btn ghost" id="mClose">판 보기</button>';
  }else b='<button class="btn" id="mClose">닫기</button>';
  $("mBtns").innerHTML=b;$("modal").hidden=false;
}

/* ───── 실시간 진행 ─────
   R: 지금 공 하나의 화면 진행. n 공 번호, at 준비 시각, go 던지기 시작함, arr 홈플레이트에 닿는 시각, res 결과, shown 결과를 화면에 알림 */
var R=null,RTT=[],rttV=.08,aim={x:0,y:.79},cur={x:0,y:.79},kind="fast",gz=null,PLIM=22,keyD={};
function rtStart(){
  if(R&&R.gid===G.gid) return;
  R={gid:G.gid,n:-1};gz=null;teamLooks();myField();
}
function rtStop(){R=null;gz=null;V.cur=V.aim=null;if(half)half.className="";}
function teamLooks(){
  if(!G||!G.g)return;var g=G.g,bu=["red","green","sakura","night"],h=+String(G.gid).slice(-4)||0;
  V.setTeams([0,1].map(function(i){var p=g.P[i],l=lookOf(i)||{};return {u:p.bot?bu[(h+i)%4]:l.uni||(i?"away":"classic"),b:p.bot?["classic","black"][h%2]:l.bat||"classic"};}));
}
var half=null,goneAt={};
function present(id){return !room||room.solo||!!(room.present&&room.present[id]);}
/* 방장 기기가 대신 움직이는 자리: 봇, 3초 넘게 자리를 비운 사람 */
function auto(s){
  if(!room||!room.isHost()) return false;
  var p=G.g.P[s];if(p.bot) return true;if(p.id===me) return false;
  if(present(p.id)){delete goneAt[p.id];return false;}
  if(!goneAt[p.id])goneAt[p.id]=Date.now();
  return Date.now()-goneAt[p.id]>3000;
}
function act(a){a.gid=G.gid;a.n=G.g.n;if(room)room.act(a);}
function rtMsg(p){
  if(p.k==="pi"&&p.to===me)room.send({t:"rt",k:"po",a:p.a,to:p.f});
  else if(p.k==="po"&&p.to===me){var r=(performance.now()-p.a)/1000;if(r>0&&r<3){RTT.push(r);if(RTT.length>7)RTT.shift();rttV=RTT.slice().sort(function(a,b){return a-b;})[RTT.length>>1];}}
}
var piAt=0;
function drive(){
  if(!G||!G.g||!R||G.phase==="lobby"||!V.ready()) return;
  var g=G.g,t=V.now(),mine=myPi(),ps=K.pitSeat(g),bs=K.batSeat(g),host=room&&room.isHost();
  if(room&&!room.solo&&room.ready&&mine>=0&&t-piAt>1.2){piAt=t;g.P.forEach(function(p){if(p.id!==me&&!p.bot)room.send({t:"rt",k:"pi",a:performance.now(),f:me,to:p.id});});}
  if(G.phase==="over") return;
  if(R.n!==g.n){                                  /* 새 공 준비 */
    var first=R.n<0;R={gid:G.gid,n:g.n,at:t,go:false,arr:0,res:null,shown:false,wait:1.1+Math.random()*.9+(first?1.2:0),cl:0};gz=null;half.className="";sel=9;
    if(!first)subClose();
    if(first||g.half!==R0.h||g.i!==R0.i)halfToast(g,mine);if(first||g.half!==R0.h){R0.pi=g.pi[ps];R0.ba=-1;}
    R0.h=g.half;R0.i=g.i;R0.up=-1;
    if(g.ph!=="pitch"&&first&&g.ph!=="fly")R.skip=1;     /* 끝나 가는 공 중간에 들어옴: 다음 공부터 */
    paintHud();foot();
  }
  setScene(g,mine,ps,bs);
  if(R.skip){if(!host)return;if(t-R.at>1.5)act(g.ph==="run"?{t:"rdone"}:g.ph==="steal"?{t:"cs",rt:1.6}:{t:"next"});return;}
  if(g.ph==="show"&&(g.play.r==="PK"||g.play.ib)&&!R.res){R.go=true;R.res=g.play;R.resAt=t;R.rv=K.reveal(g.play);R.arr=g.play.ib?V.free(g.play):V.pick(g.play);gz=null;subClose();foot();}
  if(g.ph!=="pitch"&&!R.go){                      /* 던지기 시작 */
    R.go=true;var op=g.P[bs],dl=host&&mine===ps&&!op.bot&&op.id!==me?Math.min(.35,rttV):0;R.stl=g.stl[0]||g.stl[1];subClose();
    R.arr=V.pitch(g.pit,dl,R.stl?[0,1,2].map(function(i){return g.stl[i]&&g.on[i]?{jm:K.jump(g,i),v:K.runV(g,g.on[i]-1)}:null;}):null);gz=null;if(R.bunt&&mine===bs)V.bunt(true);foot();
  }
  if(g.ph!=="pitch"&&g.ph!=="fly"&&g.play&&!R.res) setRes(g.play);
  var L=V.live();if(L&&R.res&&R.res.h)R.arr=L.arr;
  if(R.res&&R.res.live){                          /* 아직 안 끝난 장면: 수동 주루, 도루 승부 */
    if(g.ph==="show")settle(g.play);
    else if(R.res.live===1&&mine!==bs&&g.ph==="run"&&g.play.cmds.length!==R.cl){R.cl=g.play.cmds.length;R.res=g.play;V.update(g.play);}
  }
  if(R.res&&R.res.live===1){
    var S=V.sim(),u=t-R.arr;
    if(S&&u>=S.T){if(mine===bs&&!R.dn){R.dn=1;act({t:"rdone",cm:R.res.cmds});}else if(host&&g.ph==="run"&&(auto(bs)||u>S.T+2.5)&&!(R.dn&&u<S.T+2.5)){R.dn=1;act({t:"rdone"});}}
  }
  if(R.res&&R.res.live===2){
    var c0=R.arr+K.CATCH;
    if(mine===ps&&!R.csd){if(R.cs!=null)sendCs(R.cs-c0);else if(t>c0+1.6)sendCs(1.6);}
    else if(host&&!R.csd){if(auto(ps)){if(R.bcs==null)R.bcs=K.botCatch(g.P[ps].bot||2);if(t>c0+R.bcs)sendCs(R.bcs);}else if(mine!==ps&&t>c0+3.2)sendCs(1.6);}
  }
  if(R.res&&!R.res.live&&!R.shown){if(t>=R.arr+R.rv){R.shown=true;R.shAt=t;announce(R.res,mine);paintHud();foot();}}
  if(R.shown&&R.res.chg&&!R.res.fin&&!R.hf&&t>R.shAt+1.25){R.hf=1;halfCard(g);}
  /* 내가 타자인데 안 휘두름 = 지켜봄 */
  if(g.ph==="fly"&&mine===bs&&!R.res&&R.bunt&&t>=R.arr-.01) sendSwing({dt:0,x:cur.x,y:cur.y,pw:2});
  if(g.ph==="fly"&&mine===bs&&!R.res&&t>R.arr+.10) sendSwing(null);
  if(g.tm>=0&&R.tmA==null)R.tmA=t;if(g.tm<0&&R.tmA!=null){R.at+=Math.min(12,t-R.tmA);R.tmA=null;}
  if(host&&g.tm>=0&&t-R.tmA>12)act({t:"tm",on:0});
  if(g.ph==="pitch"&&mine===ps&&g.tm<0&&!R.sent&&t-R.at>PLIM) throwNow(gz?gpos(t):.5+(Math.random()-.5)*.5);
  if(!host) return;
  if(g.ph==="pitch"&&g.tm<0){
    if(auto(bs)&&!R.bo&&t-R.at>.35){R.bo=1;var bo=K.botOrder(g,g.P[bs].bot||2,"bat");if(bo){act(bo);if(bo.t==="subb"){R.wait+=1.2;R.bo=0;}}}
    if(auto(ps)&&!R.dfd&&t-R.at>.3){R.dfd=1;var dk=K.botDef(g,g.P[ps].bot||2);if(dk!==g.df)act({t:"df",k:dk});}
    if(auto(ps)&&!R.po&&t-R.at>R.wait-.25){R.po=1;var po=K.botOrder(g,g.P[ps].bot||2,"pit");if(po){R.wait+=po.t==="subp"?1.6:0;act(po);if(po.t==="pick"||po.t==="ibb")return;}}
    if(auto(ps)){if(t-R.at>R.wait+(g.P[ps].bot?0:1)&&!R.sent){R.sent=1;var a=K.botPitch(g,g.P[ps].bot||2);a.t="pitch";act(a);}}
    else if(mine!==ps&&t-R.at>PLIM+4&&!R.sent){R.sent=1;act({t:"pitch",fc:1,k:"fast",x:0,y:.8,q:.4});}
  }else if(g.ph==="fly"&&R.go){
    if(auto(bs)){if(R.bot===undefined){R.bot=K.botSwing(g,g.P[bs].bot||2);}
      if(t>=(R.bot?R.arr+Math.min(.1,R.bot.dt)-V.SWD:R.arr+.03)){act({t:"swing",sw:R.bot});}}
    else if(mine!==bs&&t>R.arr+1.6+rttV) act({t:"swing",sw:null});
  }else if(g.ph==="show"&&R.res&&!R.res.live){
    if(!R.end)R.end=Math.max(R.arr,R.resAt)+R.res.dur;
    if(R.shown&&t>=Math.max(R.end,R.shAt+.9)) act({t:"next"});
  }
}
var R0={h:-1,i:-1};
/* 3D 장면: 누가 던지고 치고 뛰는지. 선수가 바뀌면 알림 */
function setScene(g,mine,ps,bs){
  var bid=g.lu[bs][g.up[bs]%9],P=K.pitcherOf(g),B=K.batter(g);
  if(g.ph==="pitch"){
    var ld=[0,1,2].map(function(i){return K.leadM(g,i);});
    V.mode(mine===ps?"pit":"bat");
    V.scene(ps,bs,g.on,{p:g.pi[ps],pl:P.h==="L",b:bid,bl:B.h==="L",lead:ld,df:g.df},G.gid+":"+g.n+":"+g.pi[ps]+":"+bid);V.leads(ld,g.df);
    if(R0.pi!==g.pi[ps]&&R0.pi!=null){toast("투수 교체","",1900,P.n+" · "+(P.h==="L"?"좌완":"우완"));R.at=V.now();SND.sfx("click");}R0.pi=g.pi[ps];
    if(R0.up===g.up[bs]&&R0.ba!==bid){toast("대타","",1900,B.n+" · "+(B.h==="L"?"좌타자":"우타자"));SND.sfx("click");}R0.ba=bid;R0.up=g.up[bs];
  }else if(R.n===g.n&&!R.sc){R.sc=1;V.mode(mine===ps?"pit":"bat");}
}
function setRes(p){R.res=p;R.resAt=V.now();R.cl=p.cmds?p.cmds.length:0;R.rv=p.live?0:K.reveal(p);V.result(p);foot();}
/* 수동 주루·도루 승부가 끝남 */
function settle(p){var t=V.now();R.res=p;R.resAt=Math.min(R.resAt,t);R.rv=p.cs?K.reveal(p):Math.max(0,t-R.arr);if(p.cs)R.end=R.arr+Math.max(p.dur,p.cs.t0?p.cs.ball-p.cs.t0+1.3:0);V.update(p);foot();}
/* 포수 송구: 공을 잡은 뒤 얼마 만에 눌렀나 */
function sendCs(rt){
  R.csd=1;rt=+Math.max(0,Math.min(1.6,rt)).toFixed(3);var c=JSON.parse(JSON.stringify(G.g));
  if(K.csIt(c,rt))settle(c.play);act({t:"cs",rt:rt});
}
/* 수동 주루: 고른 주자(sel 9 모두, 0 타자, 1~3 그 루의 주자)에게 지시 */
var sel=9;
function runner(d){
  var g=G&&G.g;if(!g||!R||!R.res||R.res.live!==1||R.dn||myPi()!==K.batSeat(g))return;
  var u=V.now()-R.arr,S=V.sim();if(u<0)u=0;if(!S||u>=S.T)return;
  var c=[+u.toFixed(3),sel,d];if(R.res===g.play)R.res=JSON.parse(JSON.stringify(R.res));R.res.cmds.push(c);V.update(R.res);SND.sfx("click");act({t:"run",c:c});
}
function sendSwing(sw){
  if(!R||R.res||G.g.ph!=="fly") return;
  if(sw)sw={dt:+sw.dt.toFixed(3),x:+sw.x.toFixed(3),y:+sw.y.toFixed(3),pw:sw.pw,m:runM};
  var p=K.preview(G.g,sw,K.seedOf(G.gid,G.g.n,2));if(p)setRes(p);       /* 서버 왕복을 기다리지 않고 바로 보여 줌 */
  act({t:"swing",sw:sw});foot();
}
function swing(pw){
  if(!R||!G||!G.g||!R.go||R.res||myPi()!==K.batSeat(G.g)||G.g.ph!=="fly") return;
  var t=V.now(),dt=t+V.SWD-R.arr;if(dt<-G.g.pit.T-.05) return;           /* 던지기 전 헛손질은 무시 */
  sendSwing({dt:dt,x:cur.x,y:cur.y,pw:pw});
}
/* 던지기: 한 번 누르면 막대가 움직이고, 다시 누를 때 가운데에 가까울수록 정확 */
function gpos(t){var u=((t-gz)/.82)%2;return u<1?u:2-u;}
function throwNow(pos){gz=null;R.sent=1;act({t:"pitch",k:kind,x:+aim.x.toFixed(3),y:+aim.y.toFixed(3),q:+((pos-.5)*2).toFixed(2)});foot();}
function pitchBtn(){
  if(!R||!G||!G.g||myPi()!==K.pitSeat(G.g)||G.g.ph!=="pitch"||R.sent) return;
  if(G.g.tm>=0){say("상대가 대타를 고르는 중이에요.");return;}
  var t=V.now();if(t-R.at<.35) return;
  if(gz==null){gz=t;SND.sfx("click");foot();}else if(t-gz>.12) throwNow(gpos(t));
}
function skip(){if(G&&G.solo&&R&&R.shown&&V.now()>R.shAt+.6&&!(R.res&&R.res.fin)){act({t:"next"});return true;}return false;}
function mainBtn(){if(!G||!G.g||skip())return;var m=myPi();if(m<0)return;if(m===K.pitSeat(G.g)){if(csOn())csBtn();else pitchBtn();}else if(R&&R.res&&R.res.live===1)runner(1);else if(R&&R.bunt)buntBtn();else swing(0);}

/* 결과 알리기 */
var KN=function(k){return K.PT[k].n;};
function hname(g){return g.i+"회"+(g.half?"말":"초");}
function halfToast(g,mine){var bs=K.batSeat(g);toast(hname(g),"",1500,mine<0?nm(bs)+"의 공격":mine===bs?"내 공격 · 쳐요":"내 수비 · 던져요");}
function halfCard(g){var n=g.half?(g.i+1)+"회초":g.i+"회말",v=g.sc;half.innerHTML='<b>공수 교대</b><span></span><small></small>';half.children[1].textContent=v[1]+" : "+v[0];half.children[2].textContent=n+(g.i+(g.half?1:0)>g.inn?" · 연장, 주자 2루에서 시작":"");half.className="on";}
function timing(p){var d=p.sw.dt,a=Math.abs(d);return a<.022?"타이밍 딱!":a>.055?(d<0?"많이 빨랐어요":"많이 늦었어요"):d<0?"조금 빨랐어요":"조금 늦었어요";}
function announce(p,mine){
  var g=G.g,bat=mine===p.bs,pit=mine>=0&&!bat,T="",sub=g.pit?KN(g.pit.k)+" "+g.pit.v+"km/h":"",good=0,ms=1300,s="";
  if(p.r==="PK"){sub="";ms=1500;if(p.x0){T="견제 아웃!";good=-1;s="bbout";}else if(p.bk){T="보크";good=1;s="bbball";sub="한 타석에 견제 세 번째, 주자가 한 루씩 가요";}else if(p.er){T="견제 공이 빠졌어요";good=1;s="bbhit";}else{T="견제";sub="주자가 돌아왔어요";ms=900;}}
  else if(p.r==="HB"){T="몸에 맞는 공";good=1;s="bbball";sub="타자가 1루로 걸어 나가요";}
  else if(p.r==="S"){T=p.k?"삼진!":"스트라이크";good=-1;s=p.k?"bbout":"bbstrike";}
  else if(p.r==="W"){T=p.k?"헛스윙 삼진!":"헛스윙";good=-1;s=p.k?"bbout":"bbstrike";if(bat)sub=p.off&&Math.abs(p.sw.dt)<.06?"배트가 공과 멀었어요":timing(p);}
  else if(p.r==="B"){T="볼";good=0;s="bbball";}
  else if(p.r==="BB"){T=p.ib?"고의4구":"볼넷";good=1;s="bbball";if(p.ib)sub="1루를 채우고 다음 타자와 승부해요";}
  else if(p.r==="F"){T="파울";s="";if(bat)sub=timing(p);}
  else if(p.r==="FO"){T=p.foul?"파울 플라이 아웃":"뜬공 아웃";good=-1;s="bbout";}
  else if(p.r==="LO"){T="직선타 아웃";good=-1;s="bbout";}
  else if(p.r==="GO"){T="땅볼 아웃";good=-1;s="bbout";}
  else if(p.r==="DP"){T="병살!";good=-1;s="bbout";ms=1700;}
  else if(p.r==="SF"){T="희생플라이";good=1;s="bbhit";}
  else if(p.r==="HR"){T=p.runs===4?"만루 홈런!":"홈런!";good=1;ms=3200;sub=p.dist+"m · 타구 "+Math.round(p.h.ev*3.67)+"km/h";}
  else{T={"1B":p.inf?"내야 안타!":"안타!","2B":"2루타!","3B":"3루타!","4B":"그라운드 홈런!"}[p.r];good=1;s="bbhit";ms=1700;sub="타구 "+Math.round(p.h.ev*3.67)+"km/h";}
  if(p.r==="FC"){T="야수 선택";sub="앞선 주자가 아웃됐어요";good=-1;s="bbout";}
  if(p.r==="4B"){T="그라운드 홈런!";ms=2600;}
  if(p.bt&&p.r==="GO"){T=p.sb?"희생번트 성공":"번트 아웃";good=p.sb?1:-1;}else if(p.bt&&/^[1-3]B$/.test(p.r))T="번트 안타!";
  if(p.iff&&p.r==="FO"){T="인필드 플라이";sub="타자는 아웃, 주자는 그대로 있어요";ms=1700;}
  if(p.nk){if(p.nk.out){T="낫아웃, 1루에서 아웃!";good=-1;s="bbout";}else{T="낫아웃 출루!";good=1;s="bbhit";}sub="포수가 셋째 스트라이크를 놓쳤어요";ms=1900;}
  if(p.wp){T=p.k?"삼진, 폭투로 진루":"폭투!";good=p.k?-1:1;s=p.k?"bbout":"bbhit";sub="공이 뒤로 빠져 주자가 한 루씩 가요";ms=1700;}
  var mx=g.pit&&g.pit.mx||0;if(mx>0&&pit&&/^(HR|[1-4]B)$/.test(p.r))sub="같은 공이 이어져 읽혔어요";else if(mx<0&&p.r==="W"&&!p.nk&&!p.wp&&!p.cs)sub=pit?"빠르기를 바꿔 타이밍을 뺏었어요":"빠르기가 달라 타이밍을 뺏겼어요";
  if(p.x){sub="주자 "+p.x+"명이 잡혔어요";}
  if(p.cs){var bn=p.cs.b+"루 ";if(p.cs.out){T=p.k?"삼진에 도루 저지!":bn+"도루 저지!";good=-1;s="bbout";}else{T=p.k?"삼진, 도루 성공":p.r==="BB"?T:bn+"도루 성공!";good=p.k?-1:1;s="bbhit";}ms=1700;}
  if(p.runs&&p.r!=="HR")sub=p.runs+"점 들어왔어요";
  if(p.fin){T=g.wk?"끝내기!":T;ms=2600;sub=g.sc[1]+" : "+g.sc[0]+" · 경기 끝";}
  toast(T,mine<0||!good?"":(good>0)===bat?"good":"bad",ms,sub);if(s)SND.sfx(s);
}
V.onEvent=function(n,p){
  if(n==="release")SND.sfx("bbthrow");else if(n==="mitt")SND.sfx("bbmitt");else if(n==="plunk")SND.sfx("bbbat");else if(n==="wild")SND.sfx("bbwall");else if(n==="swing")SND.sfx("bbswing");
  else if(n==="contact")SND.sfx(p.q>.62?"bbcrack":p.r==="F"?"bbtick":"bbbat");
  else if(n==="catch"||n==="glove")SND.sfx("bbglove");else if(n==="throw")SND.sfx("bbtoss");
  else if(n==="steal"){if(G&&G.g&&R&&!R.res)toast("주자가 뛰어요!","",800);}
  else if(n==="sim"&&R&&R.res&&R.res.live===1){if(p.k==="out"){toast(p.w?"주자 아웃!":"타자 아웃!","",900);SND.sfx("bbout");}else if(p.k==="run"){toast("홈인!","",900);SND.sfx("bbhit");}}
  else if(n==="wall")SND.sfx("bbwall");else if(n==="homer")SND.sfx("bbcheer");
};

/* 아래쪽 단추와 안내 */
var footK="",runM=+store("bb-run")===1?1:0,subT="";
function setRun(v){runM=v?1:0;store("bb-run",String(runM));}
function arsenal(){return G&&G.g?K.pitcherOf(G.g).k:K.KEYS;}
function csOn(){return !!(R&&G&&G.g&&R.go&&R.stl&&!R.csd&&myPi()===K.pitSeat(G.g)&&(!R.res||R.res.live===2)&&(G.g.ph==="fly"||G.g.ph==="steal"));}
/* 도루 송구: 잡기 전에 누르면 더듬으므로, 공이 거의 왔을 때부터 받음 */
function csBtn(){if(!csOn()||R.cs!=null)return;var t=V.now();if(t<R.arr-.12)return;R.cs=t;SND.sfx("click");foot();}
function buntBtn(){if(!R||!G||!G.g||R.res||myPi()!==K.batSeat(G.g))return;R.bunt=!R.bunt;V.bunt(R.bunt);SND.sfx("click");foot();}
/* 작전 단추들. 수비: 견제, 투수 교체 / 공격: 도루, 리드, 번트, 대타, 주루 방식 */
var LDN=["짧게","보통","길게"];
function opsHTML(g,pit){
  var h="",i;function b(o,t,k,on,cl){h+='<button data-o="'+o+'" class="'+(on?"on ":"")+(cl||"")+'">'+t+(k?'<small>'+k+'</small>':"")+'</button>';}
  if(pit){
    for(i=0;i<3;i++)if(g.on[i])b("pk"+i,(i+1)+"루 견제",["Q","E",""][i],0,g.pk>=2?"warn":"");
    b("df","수비 "+K.DEFN[g.df||0],"F",g.df);
    if(!(g.on[0]&&g.on[1]&&g.on[2]))b("ibb",R.ib?"한 번 더!":"고의4구","I",R.ib);
    b("sub","투수 교체","P",0,K.staLeft(g,K.pitSeat(g))<.2?"hot":"");
  }else{
    for(i=0;i<2;i++)if(K.canSteal(g,i)||g.stl[i])b("st"+i,(i+2)+"루 도루",["R","T"][i],g.stl[i]);
    if(g.on[0]||g.on[1])b("lead","리드 "+LDN[g.lead],"L");
    b("bunt","번트","B",R.bunt);
    if(g.bu[K.batSeat(g)].some(function(x){return !x;}))b("sub","대타","P");
    b("run","주루 "+(runM?"수동":"자동"),"M");
  }
  return h;
}
function ops(o){
  var g=G&&G.g;if(!g||!R)return;var mine=myPi(),pit=mine===K.pitSeat(g),bat=mine===K.batSeat(g);
  if(o==="run"){setRun(!runM);SND.sfx("click");foot();return;}
  if(o==="bunt"){if(bat)buntBtn();return;}
  if(g.ph!=="pitch"||R.sent)return;
  if(o==="sub"){if(pit&&gz==null||bat)subOpen();return;}
  if(pit&&o==="df"&&gz==null){act({t:"df",k:((g.df||0)+1)%4});SND.sfx("click");foot();return;}
  if(pit&&gz==null&&g.tm>=0){say("상대가 대타를 고르는 중이에요.");return;}
  if(pit&&o==="ibb"&&gz==null){SND.sfx("click");if(!R.ib){R.ib=1;foot();setTimeout(function(){if(R&&R.ib&&!R.sent){R.ib=0;foot();}},2500);return;}R.sent=1;act({t:"ibb"});foot();return;}
  if(pit&&/^pk/.test(o)&&gz==null){R.sent=1;act({t:"pick",b:+o[2]});foot();return;}
  if(!bat)return;SND.sfx("click");
  if(o==="lead")act({t:"ord",lead:(g.lead+1)%3});
  else{var s=g.stl.slice(),i=+o[2];s[i]=s[i]?0:1;if(i===1&&!s[1]&&s[0])s[0]=0;act({t:"ord",stl:s});}
  foot();
}
/* 투수 교체·대타 고르기 */
function bar5(v){var h='<span class="b5">';for(var i=1;i<=5;i++)h+='<i class="'+(i<=v?"on":"")+'"></i>';return h+"</span>";}
function subOpen(){
  var g=G.g,pit=myPi()===K.pitSeat(g),s=myPi(),h="",T=K.TEAM[s];
  subT=pit?"p":"b";sheetOpen=false;
  if(pit){
    $("mTitle").textContent="투수 교체";
    h='<p class="dim">지치면 공이 느려지고 자꾸 가운데로 몰려요. 내려간 투수는 다시 못 나와요.</p><div class="subs">';
    T.pit.forEach(function(p,i){var u=Math.max(0,g.sta[s][i])/g.sm[s][i],now=i===g.pi[s],used=g.pu[s][i]&&!now;
      h+='<button data-sub="'+(i+1)+'"'+(now||used?" disabled":"")+'><span class="h '+p.h+'">'+HN[p.h]+'</span><b>'+p.n+'</b><span class="ab">'+(p.v>0?"빠른 공":p.c<.8?"정확한 제구":"고른 공")+' · '+Math.round(144+p.v)+'km/h</span><span class="stm'+(u<.2?" low":u<.45?" mid":"")+'"><i style="width:'+Math.round(u*100)+'%"></i></span><small>'+(now?"던지는 중":used?"내려감":p.k.map(function(k){return K.PT[k].n;}).join(" · "))+'</small></button>';});
  }else{
    act({t:"tm",on:1});$("mTitle").textContent="대타";var B=K.batter(g),P=K.pitcherOf(g);
    h='<p class="dim">지금 타자 '+B.n+' 대신 나와요. 나온 선수는 경기 끝까지 그 타순에 남아요. 투수와 다른 손으로 치면 조금 유리해요. (지금 '+(P.h==="L"?"좌완":"우완")+')</p><div class="subs">';
    [g.lu[s][g.up[s]%9],9,10,11,12].forEach(function(id,n){var b=T.bat[id],used=n&&g.bu[s][n-1];
      h+='<button data-sub="'+n+'"'+(!n||used?" disabled":"")+'><span class="h '+b.h+'">'+HN[b.h]+'</span><b>'+b.n+'</b><span class="ab"><span>맞히기'+bar5(b.c)+'</span><span>힘'+bar5(b.p)+'</span><span>발'+bar5(b.s)+'</span></span><small>'+(!n?"지금 타자":used?"이미 나왔어요":b.h!==P.h?"유리":"")+'</small></button>';});
  }
  $("mBody").innerHTML=h+"</div>";$("mBtns").innerHTML='<button class="btn ghost" id="mClose">닫기</button>';$("modal").hidden=false;
}
function subClose(){if(!subT)return;var b=subT==="b";subT="";$("modal").hidden=true;if(b&&G&&G.g&&G.g.tm>=0&&myPi()===K.batSeat(G.g))act({t:"tm",on:0});}
function subPick(i){var p=subT==="p";if(!subT||!i&&!p)return;act({t:p?"subp":"subb",k:i-1});if(!p)subT="x";subClose();gz=null;foot();}
function foot(){
  if(!G||!G.g||!R) return;
  var g=G.g,mine=myPi(),pit=mine===K.pitSeat(g),bat=mine===K.batSeat(g),pl=G.phase==="play",pr=pl&&pit&&g.ph==="pitch"&&!R.sent,sw=pl&&bat&&(g.ph==="pitch"||g.ph==="fly")&&!R.res,rr=pl&&bat&&!!R.res&&R.res.live===1&&!R.dn,cs=pl&&csOn()&&R.cs==null,op=pr&&gz==null||sw&&g.ph==="pitch";
  if(pr&&arsenal().indexOf(kind)<0)kind="fast";
  var k=[pr,sw,bat,gz!=null,kind,mine,rr,cs,op,R.bunt,runM,sel,g.on.join(),g.stl.join(),g.lead,g.pi.join(),g.pk,K.staLeft(g,K.pitSeat(g))<.2,g.bu.join(),g.df,R.ib,(g.seq||[]).join()].join();
  if(k!==footK){footK=k;
    $("kinds").hidden=!pr;$("bThrow").hidden=!pr;$("gz").hidden=!(pr&&gz!=null);$("bSwing").hidden=!sw;$("bPow").hidden=!sw||!!R.bunt;
    $("bCs").hidden=!cs;$("bGo").hidden=$("bBack").hidden=!rr;
    $("bSwing").textContent=R.bunt?"번트 거두기":"스윙";
    $("bThrow").textContent=gz==null?"던지기":"지금!";
    if(pr)$("kinds").innerHTML=arsenal().map(function(k,i){var mx=K.mixOf(g.seq||[],k);return '<button data-k="'+k+'" class="'+(k===kind?"on":"")+'"><i>'+{fast:"↑",slider:K.pitcherOf(g).h==="L"?"↙":"↘",curve:"↓",change:"○",fork:"⇣"}[k]+'</i>'+K.PT[k].n+(mx>0||mx<-.1?'<em class="'+(mx>0?"rd":"tk")+'">'+(mx>0?"읽힘":"기습")+'</em>':"")+'<small>'+(i+1)+'</small></button>';}).join("");
    $("ops").hidden=!op;$("ops").className=pit?"pit":"bat";if(op)$("ops").innerHTML=opsHTML(g,pit);
  }
  V.aim=pr?aim:null;V.cur=sw?cur:null;
}
/* 작은 그림판: 맞은 공이 날아가는 동안 공·야수·주자를 위에서 봄. 수동 주루일 때 주자를 눌러 고름 */
var mpos=[],miniOn=false;
function mini(t){
  var L=V.live(),S=V.sim(),on=!!(S&&L&&L.hit&&!$("play").hidden&&G.phase!=="over"),c=$("mini");
  if(on!==miniOn){miniOn=on;c.hidden=!on;}if(!on)return;
  var x=c.getContext("2d"),w=300,s=t-L.arr,k=Math.max(0,Math.min(S.k,Math.floor(s/K.DT))),man=R.res&&R.res.live===1&&myPi()===K.batSeat(G.g);
  function X(a){return 150+a*1.72;}function Y(z){return 284+z*2.02;}
  x.clearRect(0,0,w,w);x.fillStyle="rgba(10,24,18,.80)";x.beginPath();x.roundRect(0,0,w,w,22);x.fill();
  x.fillStyle="#3f7d46";x.beginPath();x.moveTo(X(0),Y(0));for(var a=-45;a<=45;a+=5){var r=K.fence(a);x.lineTo(X(Math.sin(a*Math.PI/180)*r),Y(-Math.cos(a*Math.PI/180)*r));}x.closePath();x.fill();
  x.fillStyle="#b98a58";x.beginPath();x.moveTo(X(0),Y(0));[[19.4,-19.4],[0,-38.8],[-19.4,-19.4]].forEach(function(p){x.lineTo(X(p[0]*1.12),Y(p[1]*1.12));});x.closePath();x.fill();
  x.fillStyle="#fff";[1,2,3,4].forEach(function(b){var p=K.bpos(b);x.save();x.translate(X(p[0]),Y(p[1]));x.rotate(Math.PI/4);x.fillRect(-5,-5,10,10);x.restore();});
  var v=V._();x.fillStyle="#9fd0ff";v.fl.forEach(function(p){var q=p.o.position;x.beginPath();x.arc(X(q.x),Y(q.z),6,0,7);x.fill();});
  mpos=[];S.rn.forEach(function(r){var p=r.x[Math.min(k,r.x.length-1)]||0;if(p>=4||r.out!=null&&s>r.out+.3)return;var i=Math.min(3,Math.floor(p)),u=p-i,A=K.bpos(i),B=K.bpos(i+1),px=X(A[0]+(B[0]-A[0])*u),py=Y(A[1]+(B[1]-A[1])*u),hot=man&&(sel===9||sel===r.w);mpos.push([r.w,px,py]);
    x.beginPath();x.arc(px,py,hot?13:11,0,7);x.fillStyle=hot?"#ffd34d":"#e8643f";x.fill();x.lineWidth=3;x.strokeStyle="#fff";x.stroke();x.fillStyle=hot?"#2b1e00":"#fff";x.font="800 17px sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText(r.w||"B",px,py+1);});
  var b=V.balls();x.beginPath();x.arc(X(b.x),Y(b.z),5+Math.min(6,b.y*.25),0,7);x.fillStyle="#fff";x.fill();x.lineWidth=2;x.strokeStyle="#c0392b";x.stroke();
}
function miniPick(e){if(!R||!R.res||R.res.live!==1)return;var c=$("mini").getBoundingClientRect(),x=(e.clientX-c.left)/c.width*300,y=(e.clientY-c.top)/c.height*300,b=null,bd=34;mpos.forEach(function(m){var d=Math.hypot(m[1]-x,m[2]-y);if(d<bd){bd=d;b=m[0];}});sel=b==null||b===sel?9:b;foot();}
var hintK="";
function hint(t){
  var g=G.g,mine=myPi(),s="",ps=K.pitSeat(g),bs=K.batSeat(g);
  if(G.phase==="over")s=g.win<0?"비겼어요":g.win===mine?"이겼어요!":mine<0?nm(g.win)+" 승리":"졌어요";
  else if(auto(ps)&&!g.P[ps].bot||auto(bs)&&!g.P[bs].bot)s="상대 연결이 끊겨 봇이 대신해요";
  else if(R.shown)s=G.solo&&t>R.shAt+1?"누르면 다음 공으로":"";
  else if(mine===ps&&g.ph==="pitch"){var left=Math.ceil(PLIM-(t-R.at));s=gz!=null?"초록 가운데에서 멈추세요":"구종과 자리를 고르고 던지세요"+(left<=9?" · "+Math.max(0,left)+"초":"");}
  else if(csOn())s="공을 잡는 순간 바로 던지세요";
  else if(R.res&&R.res.live===1)s=mine===bs?(sel===9?"모든 주자":sel?sel+"루에 있던 주자":"타자")+"에게 지시해요":"주자들이 뛰는 중";
  else if(g.tm>=0&&mine===ps)s="상대가 대타를 고르는 중이에요";
  else if(mine===bs&&g.ph==="pitch")s=R.bunt?"번트: 커서를 공에 맞춰 두면 저절로 대요":g.stl[0]||g.stl[1]?"공을 던지면 주자가 뛰어요":"투수가 공을 고르는 중";
  else if(mine<0)s="관전 중 · "+nm(bs)+"의 공격";
  paintTip();
  if(s!==hintK){hintK=s;$("fTurn").textContent=s;}
}
/* 화면 장마다(3D 가 부름): 막대, 방향키 */
V.tick=function(dt,t){
  if(!R||!G||!G.g||G.phase==="lobby") return;
  drive();if(!R||!G||!G.g)return;hint(t);mini(t);
  if(gz!=null)$("gzM").style.left=(gpos(t)*100).toFixed(1)+"%";
  if(R.res&&R.res.live===1)return;
  var pit=myPi()===K.pitSeat(G.g),q=pit?aim:cur,m=pit?-1:1,vx=(keyD.ArrowRight?1:0)-(keyD.ArrowLeft?1:0),vy=(keyD.ArrowUp?1:0)-(keyD.ArrowDown?1:0);
  if(vx||vy)put(q.x+vx*m*dt*.8,q.y+vy*dt*.8);
};
setInterval(function(){if(document.hidden||!V.clock)drive();},120);
function put(x,y){var pit=myPi()===K.pitSeat(G.g),q=pit?aim:cur;q.x=Math.max(-.5,Math.min(.5,x));q.y=Math.max(.18,Math.min(1.42,y));}
/* 마우스: 가리키는 곳으로, 누르면 스윙·던지기(오른쪽은 강한 스윙). 손가락: 아무 데나 끌면 그만큼 움직임 */
var tp=null;
V.onPtr=function(e){
  if(!G||!G.g||$("play").hidden||!R) return;
  var L=V.live(),free=!(L&&L.hit);
  if(e.pointerType==="mouse"){
    if(free){var p=V.toPlate(e.clientX,e.clientY);if(p&&isFinite(p.x))put(p.x,p.y);}
    if(e.type==="pointerdown"){if(e.button===2){if(myPi()===K.batSeat(G.g))swing(1);}else if(e.button===0)mainBtn();}
    return;
  }
  if(e.type==="pointerdown"){tp={id:e.pointerId,x:e.clientX,y:e.clientY};skip();}
  else if(e.type==="pointermove"){if(tp&&tp.id===e.pointerId&&free){var a=V.toPlate(tp.x,tp.y),b=V.toPlate(e.clientX,e.clientY),pit=myPi()===K.pitSeat(G.g),q=pit?aim:cur,k=pit?.8:1.25;if(a&&b)put(q.x+(b.x-a.x)*k,q.y+(b.y-a.y)*k);tp.x=e.clientX;tp.y=e.clientY;}}
  else tp=null;
};

/* ───── 서버 전적 ─────
   사람끼리(로그인한 사람 2명) 한 판: 시작할 때 자리를 잡고(g3bb_open), 끝나면 각자 결과를 알립니다(g3bb_report).
   알린 결과가 서로 맞을 때만 서버가 기록합니다(g3bb_close). 서버 기능이 없거나 안 되면 기록만 안 남습니다. */
var SRV=!NODB&&(((N.NS==="live"||(N.PV&&N.NS==="pv"))&&!/^zz/i.test(me))||(Q.has("srv")&&!N.PV)),sv=null,pracFor=null;
function rpc(n,a){return N.sb().then(function(c){return c.rpc(n,a);}).then(function(r){if(r.error)throw r.error;return r.data;});}
function scid(x){return String(x||me).toLowerCase().replace(/[^a-z0-9]/g,"").slice(0,40);}
function humans(g){var n=0;for(var i=0;i<g.P.length;i++)if(!g.P[i].bot)n++;return n;}
/* 모두의 기기에서 똑같이 나오는 결과: {자리: {r 등수(무승부는 둘 다 1), p 점수, o 준 점수, h 안타, w 홈런, k 잡은 삼진, d 가장 먼 홈런, e 가장 빠른 타구, b 병살, c 끝내기}} */
function stOf(g,s){var t=g.st[s];return {p:Math.min(99,g.sc[s]),o:Math.min(99,g.sc[1-s]),h:Math.min(99,t.h),w:Math.min(99,t.hr),k:Math.min(99,t.k),d:Math.min(250,t.ds),e:Math.min(250,t.ev),b:Math.min(20,t.dp),c:g.wk&&s===0?1:0};}
function resultOf(g){var o={};K.ranking(g).forEach(function(r){var x=stOf(g,r.s);x.r=r.rank;o[scid(g.P[r.s].id)]=x;});return o;}
function srvSync(){
  if(!SRV||!G||!G.g||G.solo) return;
  var g=G.g,mine=myPi(); if(mine<0||humans(g)<2||scid().length<8) return;
  var key=G.code+":"+G.gid,s=sv;
  if(!s||s.key!==key){
    s=sv={key:key,secret:null,dead:false,done:false};
    rpc("g3bb_open",{p_key:key,p_cid:scid(),p_mode:g.mode}).then(function(d){if(d&&d.secret){s.secret=d.secret;if(G&&G.g)srvSync();}else s.dead=true;},function(){s.dead=true;});
    return;
  }
  if(G.phase==="over"&&s.secret&&!s.dead&&!s.done){s.done=true;
    setTimeout(function(){if(!G||!G.g||G.code+":"+G.gid!==s.key){s.done=false;return;}rpc("g3bb_report",{p_key:s.key,p_cid:scid(),p_secret:s.secret,p_res:resultOf(G.g)}).then(function(){srvClose(s,0);},function(){});},900);}
}
function srvClose(s,n){
  rpc("g3bb_close",{p_key:s.key,p_cid:scid(),p_secret:s.secret}).then(function(r){
    if(r&&r.wait&&n<30) setTimeout(function(){srvClose(s,n+1);},4000); else srvAfter(r&&r.saved>0);
  },function(){if(n<6)setTimeout(function(){srvClose(s,n+1);},5000);});
}
function srvQuit(){var s=sv;if(s&&s.secret&&!s.done&&G&&G.phase==="play"&&s.key===G.code+":"+G.gid){s.done=true;rpc("g3bb_report",{p_key:s.key,p_cid:scid(),p_secret:s.secret,p_res:null}).then(null,function(){});}}
function srvPractice(){
  if(!SRV||!acct||!G||!G.g||pracFor===G.gid) return;
  var g=G.g,mine=myPi(); if(mine<0||humans(g)!==1) return;
  pracFor=G.gid;
  var b=g.P[1-mine].bot||2,r=K.ranking(g).filter(function(x){return x.s===mine;})[0];
  rpc("g3_practice_add",{p_game:GAME,p_mode:g.mode,p_key:(G.code||"solo")+"-"+G.gid,p_level:b===1?"easy":b===3?"hard":"normal",
    p_bots:1,p_rank:r.rank,p_score:Math.min(99,g.sc[mine]),p_stat:stOf(g,mine)}).then(function(){srvAfter(true);},function(){});
}
function srvAfter(saved){
  if(!acct||!saved) return;
  rpc("g3bb_claim",{}).then(function(a){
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
    put('<table class="sheet"><thead><tr><th>날짜</th><th>종류</th><th>결과</th><th>점수</th><th>홈런</th></tr></thead><tbody>'+a.map(function(r){
      var d=new Date(r.at),st=r.stat||{};
      return '<tr><td class="num">'+(d.getMonth()+1)+"/"+d.getDate()+'</td><td>'+(BL[r.kind]||"")+'</td><td>'+(st.o!=null&&+st.o===+st.p?"무":+r.rank===1?"승":"패")+'</td><td class="big">'+(+st.p||+r.score||0)+" : "+(+st.o||0)+'</td><td class="num">'+(+st.w||0)+'</td></tr>';}).join("")+'</tbody></table>');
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

/* ───── 꾸미기: 유니폼·배트는 모두에게, 구장 하늘은 내 화면에만 ───── */
var CAT={uni:{kind:"bbuni",list:Object.keys(V.UNI).filter(function(k){return k!=="away";}).map(function(k){return [k,V.UNI[k].n];})},
  bat:{kind:"bbbat",list:Object.keys(V.BATS).map(function(k){return [k,V.BATS[k].n];})},
  field:{kind:"bbfield",list:[["classic","맑은 낮"],["dusk","노을"],["night","야간 경기"],["snow","첫눈"]]}};
var ACHN={bb_wins10:"업적 ‘홈구장의 주인’",bb_hr30:"업적 ‘담장 밖 단골’"};
var SLOT={bbuni:"uni",bbbat:"bat",bbfield:"field"},BASEL={uni:"classic",bat:"classic",field:"classic"};
function known(tab,k){return CAT[tab].list.some(function(x){return x[0]===k;});}
var LK={},SHOP={tab:"uni",sel:{},by:{},owned:{},eq:Object.assign({},BASEL),bal:null,busy:false,arm:null};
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
  rpc("g3_looks",{ids:ids}).then(function(rows){ids.forEach(function(u){LK[u]={};});rowsToLooks(rows);if(G&&G.g)teamLooks();},function(){ids.forEach(function(u){delete LKQ[u];});});
}
function myLookLoad(){
  if(NODB||!acct) return Promise.resolve();
  return rpc("g3_looks",{ids:[acct.uid]}).then(function(rows){LK[acct.uid]={};rowsToLooks(rows);SHOP.eq=Object.assign({},BASEL,LK[acct.uid]);},function(){});
}
function shopLoad(){
  if(NODB) return Promise.resolve();
  return N.sb().then(function(c){
    var jobs=[c.from("items").select("id,kind,name,price,data").in("kind",["bbuni","bbbat","bbfield"])];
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
function skyOf(k){return k==="classic"?"day":k;}
function myField(){V.setSky(skyOf(SHOP.eq.field));}
function lookNow(){V.setSky(skyOf(SHOP.sel.field));V.wear(SHOP.sel.uni,SHOP.sel.bat);}
function swatch(t,k){
  if(t==="uni"){var u=V.UNI[k];return "radial-gradient(circle at 50% 30%,"+u.t+" 0 22%,transparent 23%),linear-gradient("+u.j+" 0 62%,"+u.t+" 62% 68%,"+u.p+" 68%)";}
  if(t==="field"){var f=V.SKY[skyOf(k)];return "linear-gradient("+f.a+","+f.b+" 58%,#5fa345 59%,#4a8c3a)";}
  var c={classic:["#e0b06a","#b57f3d"],black:["#4a4d55","#1d1f24"],metal:["#f1f5f8","#9aa7b4"],leek:["#5fb04a","#f2f5e6"],candy:["#f6f6f6","#e2393f"],fish:["#4b7ea0","#dfe9ee"],gold:["#ffe08a","#d59a1e"]}[k];
  return "linear-gradient(135deg,#0b1220 38%,"+c[0]+" 38% 50%,"+c[1]+" 50% 62%,#0b1220 62%)";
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
  show("look");lookPaint();V.mode("look");V.setPad(56,$("look").querySelector(".lkSheet").offsetHeight+8);lookNow();
  shopLoad().then(function(){if(!$("look").hidden)lookPaint();});
}
function lookClose(){V.mode("home");V.redress();myField();show("home");fitPad();}

/* ───── 소리 ───── */
function sndLabel(){var t=SND.label();$("bSnd").textContent=t;$("bSnd0").textContent=t;}
/* ───── 버튼 ───── */
function on(id,ev,f){$(id).addEventListener(ev,f);}
function soloOpen(){
  if(locked()) return;
  sheetOpen=false;$("mTitle").textContent="혼자 하기";
  function seg(id,k,a,v){return '<div class="seg" id="'+id+'">'+a.map(function(x){return '<button data-'+k+'="'+x[0]+'"'+(v===x[0]?' class="on"':'')+'>'+x[1]+'</button>';}).join("")+'</div>';}
  $("mBody").innerHTML='<h2>봇 수준</h2>'+seg("sLv","lv",[1,2,3].map(function(l){return [l,LVN[l]];}),soloLv)+'<h2>이닝</h2>'+seg("sInn","inn",[1,3,5].map(function(l){return [l,INN[l]];}),soloInn)+'<h2>공 빠르기</h2>'+seg("sSpd","spd",[1,2,3].map(function(l){return [l,SPN[l]];}),soloSpd)+'<h2>먼저 할 것</h2>'+seg("sF","fst",[[1,"먼저 치기"],[0,"먼저 던지기"]],soloFirst)+'<h2>주루</h2>'+seg("sRun","run",[[0,"자동"],[1,"수동"]],runM)+'<p class="dim">자동은 주자가 알아서 뛰고, 수동은 타구를 보고 직접 보내고 돌려요. 경기 중에도 바꿀 수 있어요.</p><h2>상황 도움말</h2>'+seg("sTip","tip",[[1,"켜기"],[0,"끄기"]],tipM);
  $("mBtns").innerHTML='<button class="btn pri" id="mSolo">시작</button><button class="btn ghost" id="mClose">닫기</button>';$("modal").hidden=false;
}
on("bSolo","click",soloOpen);on("bMake","click",startRoom);
on("bJoin","click",function(){joinRoom($("code").value);});
on("rooms","click",function(e){var b=e.target.closest("[data-code]");if(b){if(b.dataset.w==="1")N.wantWatch=1;joinRoom(b.dataset.code);}});
on("bLeave","click",leave);
on("bQuit","click",function(){if(G&&G.phase==="play"&&myPi()>=0&&!confirm("판에서 나갈까요?"))return;leave();});
on("bStart","click",function(){if(room)room.act({t:"start"});});
on("bBot","click",function(){room.act({t:"bot+"});});
on("rPlayers","click",function(e){var b=e.target.closest("[data-del]");if(b)room.act({t:"bot-",id:b.dataset.del});});
on("rPlayers","change",function(e){var s=e.target.closest("[data-bot]");if(s)room.act({t:"botlv",id:s.dataset.bot,lv:+s.value});});
on("oInn","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",inn:+b.dataset.v});});
on("oSpd","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",spd:+b.dataset.v});});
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
  var b=e.target.closest("[data-tab],[data-per],[data-lv],[data-inn],[data-spd],[data-fst],[data-run],[data-sub],[data-tip]");if(!b)return;
  if(b.dataset.sub){subPick(+b.dataset.sub);return;}
  if(b.dataset.tip){setTip(+b.dataset.tip);soloOpen();return;}
  if(b.dataset.run){setRun(+b.dataset.run);soloOpen();return;}
  if(b.dataset.inn){soloInn=+b.dataset.inn;soloOpen();return;}
  if(b.dataset.spd){soloSpd=+b.dataset.spd;soloOpen();return;}
  if(b.dataset.lv){soloLv=+b.dataset.lv;soloOpen();return;}
  if(b.dataset.fst){soloFirst=+b.dataset.fst;soloOpen();return;}
  if(b.dataset.tab)recTab=b.dataset.tab;else recPer=b.dataset.per;recOpen();
});
on("bSheet","click",function(){if(subT)subClose();if(G&&G.g)openSheet(G.phase==="over");});
on("mBtns","click",function(e){
  var id=e.target.id;
  if(id==="mClose"){if(subT)subClose();sheetOpen=false;$("modal").hidden=true;}
  else if(id==="mAgain"){room.act({t:"again"});if(G&&G.solo)setTimeout(function(){if(room&&G&&G.phase==="lobby")room.act({t:"start"});},50);}
  else if(id==="mLeave"){leave();}
  else if(id==="mSolo"){$("modal").hidden=true;startSolo(soloLv);}
});
function sndNext(){SND.setMode(SND.mode()+1);sndLabel();SND.sfx("click");}
on("bSnd","click",sndNext);on("bSnd0","click",sndNext);
on("nick","change",function(){store("g3-name",myName());});
/* 경기 단추: 누르는 순간 바로(손 떼기를 기다리지 않음) */
on("kinds","pointerdown",function(e){var b=e.target.closest("[data-k]");if(b&&gz==null){kind=b.dataset.k;SND.sfx("click");foot();}});
on("bThrow","pointerdown",function(e){e.preventDefault();pitchBtn();});
on("bSwing","pointerdown",function(e){e.preventDefault();if(R&&R.bunt)buntBtn();else swing(0);});
on("bCs","pointerdown",function(e){e.preventDefault();csBtn();});
on("bGo","pointerdown",function(e){e.preventDefault();runner(1);});
on("bBack","pointerdown",function(e){e.preventDefault();runner(-1);});
on("ops","pointerdown",function(e){var b=e.target.closest("[data-o]");if(b){e.preventDefault();ops(b.dataset.o);}});
on("mini","pointerdown",function(e){e.preventDefault();miniPick(e);});
on("tip","click",function(){setTip(!tipM);SND.sfx("click");this.blur();});
on("bPow","pointerdown",function(e){e.preventDefault();swing(1);});
$("cv").addEventListener("contextmenu",function(e){e.preventDefault();});
function typing(e){return /INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||"")||$("play").hidden||!$("modal").hidden;}
window.addEventListener("keydown",function(e){
  if(typing(e)||!G||!G.g) return;
  if(R&&R.res&&R.res.live===1&&myPi()===K.batSeat(G.g)){
    if(e.code==="ArrowUp"||e.code==="KeyW"){runner(1);e.preventDefault();return;}
    if(e.code==="ArrowDown"||e.code==="KeyS"){runner(-1);e.preventDefault();return;}
    if(/^(Digit|Numpad)[0-3]$/.test(e.code)){sel=+e.code.slice(-1);foot();return;}
    if(e.code==="KeyA"||e.code==="Digit4"){sel=9;foot();return;}
  }
  var ok={KeyB:"bunt",KeyR:"st0",KeyT:"st1",KeyL:"lead",KeyP:"sub",KeyQ:"pk0",KeyE:"pk1",KeyM:"run",KeyF:"df",KeyI:"ibb"}[e.code];
  if(ok&&!e.repeat&&$("ops").querySelector('[data-o="'+ok+'"]')){ops(ok);return;}
  if(e.code==="KeyH"&&!e.repeat){setTip(!tipM);return;}
  if(/^Arrow/.test(e.code)){keyD[e.code]=1;e.preventDefault();return;}
  if(e.repeat){if(e.code==="Space")e.preventDefault();return;}
  if(e.code==="Space"||e.code==="Enter"){e.preventDefault();if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();mainBtn();}
  else if(e.code==="ShiftLeft"||e.code==="ShiftRight"||e.code==="KeyX"){if(myPi()===K.batSeat(G.g))swing(1);}
  else if(/^(Digit|Numpad)[1-5]$/.test(e.code)&&gz==null){var kk=arsenal()[+e.code.slice(-1)-1];if(kk){kind=kk;foot();}}
});
window.addEventListener("keyup",function(e){delete keyD[e.code];});
window.addEventListener("blur",function(){keyD={};});
half=$("half");

/* ───── 시작 ───── */
$("nick").value=clean(Q.get("name")||store("g3-name")||("손님"+Math.floor(100+Math.random()*900)));
function fitPad(){if(!$("look").hidden)return;var pl=!$("play").hidden,low=innerHeight<520,h=pl?$("hud").getBoundingClientRect().height+(low?0:4):16,f=pl?(low?8:innerWidth<700?150:104):8;V.setPad(Math.round(low?h*.6:h),Math.round(f));}
window.G3CHAT.init({cid:me,name:myName,say:say});
N.account().then(function(a){if(!a)return;acct=a;if(room&&G&&G.phase==="lobby")room.act({t:"hello",name:clean(a.name),u:a.uid});myLookLoad().then(function(){if($("look").hidden)myField();});$("nick").value=clean(a.name);$("nick").disabled=true;$("nick").title="로그인한 계정의 별명입니다";});
SND.play(GAME);sndLabel();
V.onLoad=function(p){var e=$("ldg");if(e){e.hidden=p>=1;e.textContent="야구장을 준비하는 중 "+Math.round(p*100)+"%";}};
V.init($("cv")).then(function(){fitPad();myField();$("ldg").hidden=true;paint();if(Q.has("look")&&!location.hash&&!G)N.account().then(function(){setTimeout(function(){if(!G&&$("look").hidden)lookOpen();},50);});},function(){say("3D 도구를 받지 못했습니다. 인터넷을 확인하고 새로고침해 주세요.");});
window.addEventListener("resize",function(){setTimeout(fitPad,50);});
new MutationObserver(function(){fitPad();}).observe($("play"),{attributes:true,attributeFilter:["hidden"]});
if(Q.has("debug")) window.__g3={state:function(){return G;},room:function(){return room;},rt:function(){return R;},srv:function(){return sv;},me:me,aim:aim,cur:cur,main:mainBtn,swing:swing,runner:runner,ops:ops,act:act,reduce:reduce};
var h0=location.hash.replace("#","");
if(h0.length===5&&!NODB&&window.G3PVLOCK){window.addEventListener("g3pvopen",function(){if(!room)joinRoom(h0);});startWatch();}
else if(h0.length===5&&!NODB) joinRoom(h0); else startWatch();
window.addEventListener("g3deco",function(){chipKey=vsKey="";try{paint();}catch(e){}});
})();
