/* 털뭉치 보더즈: 방 규칙(방장 쪽)과 화면 연결. 활강 규칙은 engine.js(BD), 맵은 maps.js(BDMAP), 3D 는 view.js(BDV).
   - 혼자 하기: 봇 0~7명과 같은 산을 내려감. 경주 방: 방에 모여 방장이 시작하면 모두 출발선에서 함께 출발(최대 8명, 달리는 중 난입 없음, 관전은 됨).
   - 저마다 자기 기기에서 달리고 위치를 방장에게 보냄. 서로 부딪히지 않음(다른 사람은 가까우면 반투명).
   - 대결 방식: 종합(기술 점수 + 도착 순위 점수) / 순위(먼저 도착) / 점수(기술 점수만).
   - 초안: 서버 기록·업적·상점 구매는 SQL 승인 뒤에 붙임. 지금은 이 기기에 내 최고 기록만 남음. */
(function(){
"use strict";
var BD=window.BD,MP=window.BDMAP,BDV=window.BDV,BDR=window.BDR,N=window.G3NET,Q=N.Q,me=N.cid(),SND=window.G3SND;
var BOTN=["봇 눈송","봇 얼음","봇 솔방울","봇 모찌","봇 솜솜","봇 콩콩","봇 고드름"];
var LVN={1:"쉬움",2:"보통",3:"어려움"},MDN=["종합 대결","순위 대결","점수 대결"],MDD=["기술 점수에 도착 순위 점수(1등 3,000 · 2등 2,200 · 3등 1,600 …)를 더해 겨뤄요.","기술 점수와 상관없이 먼저 도착한 순서로 겨뤄요.","도착 순서와 상관없이 기술 점수만으로 겨뤄요."];
var DBG=Q.has("debug"),NODB=Q.has("nodb"),MAXP=8,COUNT=5200,ENDWAIT=45000,MAXRUN=360000,ABS=20000;
var acct=null,room=null,G=null,watch=null,overFor=null,sheetOpen=false,msgT=0;
var CHK=Object.keys(BDR.CH),SEATC=["#ff6b5a","#ffc23d","#3ecfb0","#7d8cff","#f07fc4","#58c4ee","#a9d94a","#e0a070"];
var $=function(id){return document.getElementById(id);};
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null;}}
function jget(k,d){try{return JSON.parse(store(k))||d;}catch(e){return d;}}
function uidOf(id){var u=null;if(G&&G.players)G.players.forEach(function(p){if(p.id===id)u=p.u||null;});if(id===me&&acct)u=acct.uid;return u;}
function dnm(name,id,t){var D=window.G3DECO;return D?(t?D.nameHTML(name,uidOf(id)):D.nickHTML(name,uidOf(id))):esc(name);}
function clean(s){return String(s||"").replace(/[<>\u0000-\u001f]/g,"").trim().slice(0,10)||"손님";}
function myName(){return clean($("nick").value);}
function say(t){var m=$("msg");m.textContent=t;m.hidden=false;holdMsg=0;clearTimeout(msgT);msgT=setTimeout(function(){m.hidden=true;},2800);}
var holdMsg=0;function sayHold(t){var m=$("msg");m.textContent=t;m.hidden=false;holdMsg=1;clearTimeout(msgT);}
function unhold(){if(!holdMsg)return;holdMsg=0;$("msg").hidden=true;}
function uidOk(u){return typeof u==="string"&&/^[0-9a-f-]{36}$/.test(u)?u:null;}
function fmt(n){return Math.round(n).toLocaleString();}
function tfmt(t){if(!t)return "-";var m=Math.floor(t/60),s=t-m*60;return m+":"+(s<10?"0":"")+s.toFixed(2);}
/* 내 보더(이 기기에 저장). 의상·모자·보드는 겉모습만 */
/* 새 옷 10벌·머리 3종(12-24, g3-34 로 상점 판매). 미리보기에서 주소에 ?suit3 를 붙이면 사지 않고 입어 볼 수 있음 */
var S3A=!!BDR.SUIT3,S3T=S3A&&!!window.G3PREVIEW&&/[?&]suit3/.test(location.search);if(S3A)Object.assign(BDR.SUIT,BDR.SUIT3);if(S3A&&BDR.HAT3)Object.keys(BDR.HAT3).forEach(function(k){BDR.HAT[k]=[BDR.HAT3[k],k==="bucket"?"#d8cbb2":"#34363d"];});
var LOOK0={ch:"fox",suit:"classic",hat:"goggle",deck:"classic"},mine=Object.assign({},LOOK0,jget("bd-look",{}));
function okLook(o){o=o||{};return {ch:BDR.CH[o.ch]?o.ch:"fox",suit:BDR.SUIT[o.suit]?o.suit:"classic",hat:BDR.HAT[o.hat]?o.hat:"goggle",deck:BDR.DECK[o.deck]?o.deck:"classic",win:BDR.WIN[o.win]?o.win:"cheer"};}
mine=okLook(mine);
/* 코스 = 산 다섯 × 난이도 셋. 혼자 하기에서는 앞 코스를 1등으로 완주해야 다음이 열림(쉬움 1등 → 그 산 보통 + 다음 산 쉬움, 보통 1등 → 어려움). 같이 하기는 모두 열림. 이 기기에 저장 */
function cnm(id){var d=MP.D[id];return d?d.n+" · "+MP.LVN[d.lv]:"";}
function cid(th,lv){return lv>1?th+lv:th;}
function needOf(id){var d=MP.D[id],i=MP.LIST.indexOf(d.th);return d.lv===3?d.th+"2":d.lv===2?d.th:i>0?MP.LIST[i-1]:null;}
function isOpen(id){var n=needOf(id);return !n||!!jget("bd-win",{})[n]||!!jget("bd-best",{})[id];}
/* 쇼 기술 해금(12-24): 1등 한 코스 수로 열림. 방에서도 내 기록으로 판단 */
function showUl(){var n=Object.keys(jget("bd-win",{})).length,u=0;BD.COMBO.forEach(function(c,i){if(c&&c.need&&(n>=c.need||(DBG&&Q.has("show"))))u|=1<<(i-13);});return u;}
function winSave(id){var w=jget("bd-win",{});if(w[id])return [];var was=MP.ALL.filter(isOpen);w[id]=1;store("bd-win",JSON.stringify(w));return MP.ALL.filter(function(c){return was.indexOf(c)<0&&isOpen(c);});}
var solo=Object.assign({n:3,lv:2,md:0,map:"pine"},jget("bd-solo",{}));if(!MP.D[solo.map]||!isOpen(solo.map))solo.map="pine";if(!(solo.n>=0&&solo.n<=7))solo.n=3;if(!LVN[solo.lv])solo.lv=2;if(!MDN[solo.md])solo.md=0;

/* ───── 방장 쪽 규칙 ───── */
var absent={},botR={},dirty=false,hitAt={};
function seatOf(G,id){if(!G||!G.g)return -1;for(var i=0;i<G.g.P.length;i++)if(G.g.P[i].id===id)return i;return -1;}
function newP(p,i){var l=okLook(p.lk);return {id:p.id,name:p.name,bot:p.bot||0,lk:l,s:-4,u:0,y:0,vs:0,vu:0,vy:0,h:0,sp:0,fl:0,sw:0,m:"gnd",gr:0,sg:0,sc:0,pd:0,fin:0,at:0};}
function botLook(i){var s=Object.keys(BDR.SUIT),h=Object.keys(BDR.HAT),d=Object.keys(BDR.DECK);return {ch:CHK[(i*5+2)%6],suit:s[(i*3+1)%s.length],hat:h[1+(i*2)%(h.length-3)],deck:d[(i*3+2)%d.length],win:Object.keys(BDR.WIN)[(i*5+1)%6]};}
function reduce(G,from,a){var r=reduce0(G,from,a);if(r!==false)G.hn=Date.now();return r;}
function reduce0(G,from,a){
  var host=from===G.host,i,g=G.g,now=Date.now(),p;
  switch(a.t){
    case "hello":
      for(i=0;i<G.players.length;i++) if(G.players[i].id===from){ if(G.phase==="lobby"){G.players[i].name=clean(a.name);G.players[i].u=uidOk(a.u);} return true; }
      if(G.players.length>=MAXP||G.phase!=="lobby") return false;     /* 달리는 중에는 들어올 수 없음(관전만) */
      G.players.push({id:from,name:clean(a.name),bot:0,u:uidOk(a.u),lk:okLook(null)}); return true;
    case "me":
      if(G.phase!=="lobby") return false;
      for(i=0;i<G.players.length;i++) if(G.players[i].id===from){G.players[i].lk=okLook(a.lk);return true;}
      return false;
    case "vote":                                   /* 산 투표: 대기실의 누구나 한 표(다시 누르면 바뀜) */
      if(G.phase!=="lobby"||!MP.D[a.map]) return false;
      for(i=0;i<G.players.length;i++) if(G.players[i].id===from){G.players[i].vote=a.map;return true;}
      return false;
    case "leave":
      if(G.phase!=="lobby") return false;
      G.players=G.players.filter(function(p){return p.id!==from;}); return true;
    case "opts":
      if(!host||G.phase!=="lobby") return false;
      if(typeof a.pub==="boolean") G.pub=a.pub;
      if(a.md===0||a.md===1||a.md===2) G.opts.md=a.md;
      return true;
    case "bot+":
      if(!host||G.phase!=="lobby"||G.players.length>=MAXP) return false;
      G.bn=(G.bn||0)+1; G.players.push({id:"bot"+G.bn,name:BOTN[(G.bn-1)%BOTN.length],bot:2,lk:botLook(G.bn)}); return true;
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
      if(!G.solo){var tl=tally(G),top=(tl.max?MP.ALL:MP.LIST).filter(function(m){return tl.n[m]===tl.max;}),rb=new Uint32Array(1);crypto.getRandomValues(rb);G.opts.map=top[rb[0]%top.length];G.voted={n:tl.n,tie:top.length>1&&tl.max>0,none:!tl.max};}   /* 가장 많이 받은 산, 같으면 그중 무작위(아무도 안 찍었으면 다섯 곳 중 무작위) */
      G.gid=String(Math.floor(now/100));
      G.g={map:G.opts.map,md:G.opts.md|0,t0:now+COUNT,P:G.players.map(newP),over:0,rk:null,end:0,T:[],H:[],tn:0};hitAt={};
      G.g.P.forEach(function(p,i){var R=BD.newRun(G.g.map,i);p.s=R.s;p.u=R.u;p.y=R.y;});
      G.phase="play";absent={};botR={};
      return true;
    case "pos":                                    /* 달리는 중 위치(자주 옴): 판에 적어 두고 묶어서 알림(tick) */
      if(G.phase!=="play"||a.gid!==G.gid) return false;
      i=seatOf(G,from);if(i<0) return false;p=g.P[i];if(p.fin||p.bot||p.out) return false;
      setPos(p,a,now);delete absent[from];dirty=true;return false;
    case "fin":
      if(G.phase!=="play"||a.gid!==G.gid) return false;
      i=seatOf(G,from);if(i<0) return false;p=g.P[i];if(p.fin||p.bot) return false;
      var el=(now-g.t0)/1000,ft=+a.fin;if(!(ft>20)||ft>el+4||ft<el-30) ft=Math.max(20,el);   /* 방장 시계와 크게 다르면 방장 시계로 */
      setPos(p,a,now);p.fin=+ft.toFixed(2);p.sc=Math.max(0,Math.min(99990,a.sc|0));p.pd=0;p.st=statOk(a.st);p.s=MP.build(g.map).len;
      if(!g.end)g.end=now+ENDWAIT;return true;
    case "throw":                                  /* 숨은 요소: 눈덩이 던지기(모두에게 날아가는 모습을 알림) */
      if(G.phase!=="play"||a.gid!==G.gid) return false;
      i=seatOf(G,from);if(i<0||g.P[i].bot||g.P[i].out) return false;
      g.T.push({n:++g.tn,by:from,s:+a.s||0,u:+a.u||0,y:+a.y||0,vs:Math.max(-60,Math.min(60,+a.vs||0)),vu:Math.max(-40,Math.min(40,+a.vu||0)),vy:Math.max(-30,Math.min(30,+a.vy||0))});g.T=g.T.slice(-6);return true;
    case "hit":
      if(G.phase!=="play"||a.gid!==G.gid) return false;
      i=seatOf(G,from);var j=seatOf(G,a.to);if(i<0||j<0||i===j||g.P[j].fin||g.P[j].out||now-(hitAt[a.to]||0)<3000) return false;
      hitAt[a.to]=now;g.H.push({n:++g.tn,to:a.to,by:from});g.H=g.H.slice(-6);
      if(g.P[j].bot){var bb=botR[G.gid+":"+a.to];if(bb)BD.knock(bb.R);}
      return true;
    case "again":
      if(!host||G.phase!=="over") return false;
      G.phase="lobby"; G.g=null; G.voted=null; G.players.forEach(function(p){p.vote=null;}); return true;
  }
  return false;
}
function tally(G){var n={},max=0;MP.ALL.forEach(function(m){n[m]=0;});G.players.forEach(function(p){if(!p.bot&&MP.D[p.vote]){n[p.vote]++;if(n[p.vote]>max)max=n[p.vote];}});var lead=MP.ALL.filter(function(m){return n[m]===max;});return {n:n,max:max,lead:max?lead[0]:G.opts.map};}
function statOk(s){s=s||{};return {tr:s.tr|0,cr:s.cr|0,cb:Math.max(0,s.cb|0),wire:s.wire?1:0,pf:s.pf|0};}
function setPos(p,a,now){p.s=+a.s||0;p.u=+a.u||0;p.y=+a.y||0;p.vs=+a.vs||0;p.vu=+a.vu||0;p.vy=+a.vy||0;p.h=+a.h||0;p.sp=+a.sp||0;p.fl=+a.fl||0;p.sw=a.sw?1:0;p.m=String(a.m||"gnd").slice(0,5);p.gr=a.gr|0;p.sg=+a.sg||0;p.sc=Math.max(0,Math.min(99990,a.sc|0));p.pd=Math.max(0,a.pd|0);p.hb=a.hb?1:0;p.at=now;}
function posOf(R){return {s:+R.s.toFixed(2),u:+R.u.toFixed(2),y:+R.y.toFixed(2),vs:+R.vs.toFixed(1),vu:+R.vu.toFixed(1),vy:+R.vy.toFixed(1),h:+R.h.toFixed(2),sp:+(R.sp-(R.wa||0)*1.5708).toFixed(2),fl:+R.fl.toFixed(2),sw:R.sw?1:0,m:R.md,gr:R.gr,sg:R.sg>0&&R.sg<1?+R.sg.toFixed(2):0,cm:R.cm?+(R.cm+Math.min(.99,R.ct)).toFixed(2):0,sc:R.sc,pd:Math.round(R.pend*Math.max(1,R.mult))};}
/* 봇: 방장 기기에서 실제로 달림. 화면이 그려질 때마다(frame) 그리고 방 시계(tick)마다 시간만큼 진행 */
function botsTo(G,now){
  var g=G.g,i,p,ch=false;if(!g)return false;
  for(i=0;i<g.P.length;i++){p=g.P[i];if(!p.bot||p.fin||p.out)continue;
    var k=G.gid+":"+p.id,b=botR[k];if(!b){b=botR[k]={R:BD.newRun(g.map,i),rnd:MP.rng(1+((+G.gid%100000)*7+i*131)%2147483000),I:{}};}
    var R=b.R,want=Math.floor((now-g.t0)/1000*60),n=0;if(want>0&&!R.go)R.go=1;
    while(R.go&&R.f<want&&!R.fin&&n++<360){b.I=BD.bot(R,p.bot,b.rnd);BD.step(R,b.I);}
    var o=posOf(R);setPos(p,o,now);if(R.fin){p.fin=+R.fin.toFixed(2);p.pd=0;p.st=statOk({tr:R.st.tr,cr:R.st.cr,cb:R.st.combo,wire:R.st.wire,pf:R.st.perf});if(!g.end)g.end=now+ENDWAIT;}
    ch=true;}
  return ch;
}
var botAt=0;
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
  var g=G.g;if(botsTo(G,now))ch=true;
  var hum=0,humAll=0;
  for(i=0;i<g.P.length;i++){p=g.P[i];if(p.bot)continue;humAll++;if(p.fin||p.out)continue;
    var here=ctx.solo||ctx.present[p.id];
    if(here) delete absent[p.id]; else if(!absent[p.id]) absent[p.id]=now;
    if(!here&&now-absent[p.id]>ABS){p.out=1;ch=true;continue;}
    hum++;}
  var left=g.P.some(function(q){return !q.fin&&!q.out;});
  /* 끝: 모두 도착 / 사람이 모두 끝남(혼자 하기는 봇을 기다리지 않음) / 첫 도착 뒤 45초 / 너무 오래 걸림 */
  if(!left||(humAll&&!hum)||(g.end&&now>g.end&&!ctx.solo)||now-g.t0>MAXRUN){
    for(i=0;i<g.P.length;i++){p=g.P[i];if(!p.bot||p.fin)continue;var b=botR[G.gid+":"+p.id];if(!b)continue;var R=b.R,n=0,lim=ctx.solo?7200:Math.max(0,Math.floor(((g.end||now)-now)/1000*60));
      while(!R.fin&&n++<lim){BD.step(R,BD.bot(R,p.bot,b.rnd));}setPos(p,posOf(R),now);if(R.fin){p.fin=+R.fin.toFixed(2);p.pd=0;}}
    g.over=1;g.rk=BD.rank(g.P.map(function(q){return {sc:q.sc,fin:q.fin,x:q.s};}),g.md);G.phase="over";ch=true;}
  if(dirty){dirty=false;ch=true;}
  if(ch)G.hn=Date.now();
  return ch;
}
function newRoomState(){return {v:1,host:me,code:"",pub:true,phase:"lobby",opts:{map:solo.map,md:solo.md},players:[{id:me,name:myName(),bot:0,u:acct?acct.uid:null,lk:okLook(mine)}],g:null,bn:0};}

/* ───── 들어가기·나가기 ───── */
var skew=-1e15;function hnow(){return Date.now()+(skew<-1e14?0:skew);}
function makeRoom(){
  store("g3-name",myName());skew=-1e15;
  return new N.Room({game:"board",cid:me,name:myName(),uid:function(){return acct?acct.uid:null;},reduce:reduce,tick:tick,
    onState:function(g){if(g&&g.hn)skew=Math.max(skew,g.hn-Date.now());var was=G&&myIn();G=g;if(!was&&myIn()&&G.phase==="lobby")sendMe();paint();},
    onChat:function(p){window.G3CHAT.onRoomMsg(p);},
    onError:function(m){say(m);leave();}});
}
function myIn(){return !!(G&&G.players&&G.players.some(function(p){return p.id===me;}));}
function myVote(){var v=null;if(G&&G.players)G.players.forEach(function(p){if(p.id===me)v=p.vote||null;});return MP.D[v]?v:null;}
function sendMe(){if(room&&G&&G.phase==="lobby")room.act({t:"me",lk:okLook(mine)});}
function stopWatch(){if(watch){watch.close();watch=null;}}
function locked(){if(window.G3PVLOCK){say("미리보기는 관리자 계정으로 로그인해야 열립니다.");return true;}return false;}
function startSolo(){
  if(locked()) return;
  stopWatch();room=makeRoom();var s=newRoomState();s.pub=false;s.solo=true;s.opts={map:solo.map,md:solo.md};
  for(var i=0;i<solo.n;i++){s.bn++;s.players.push({id:"bot"+s.bn,name:BOTN[i],bot:solo.lv,lk:botLook(s.bn)});}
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
function joinRoom(code){
  code=String(code||"").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,5);
  if(code.length<5){say("방 코드 5글자를 넣어 주세요.");return;}
  if(locked()) return;
  if(NODB&&N.MODE!=="bc"){say("서버를 쓰지 않는 시험 주소라서 방에 들어갈 수 없습니다.");return;}
  nameOk().then(function(ok){
    if(!ok||room) return;
    stopWatch();room=makeRoom();room.join(code);location.hash=code;window.G3CHAT.setRoom(room);
    $("home").hidden=true;sayHold("방에 들어가는 중…");
  });
}
function leave(){
  if(room){room.leave();room=null;}
  window.G3CHAT.setRoom(null);
  G=null;overFor=null;sheetOpen=false;my=null;unhold();$("modal").hidden=true;closePick();
  if(location.hash) history.replaceState(null,"",location.pathname+location.search);
  BDV.demo();BDV.clear();paint();startWatch();
}
function startWatch(){
  if(NODB||watch) return;
  watch=N.watchRooms("board",me,function(list){
    var el=$("rooms");
    if(!list.length){el.innerHTML='<p class="dim">지금 열려 있는 방이 없습니다.</p>';return;}
    el.innerHTML=list.slice(0,12).map(function(r){var n=+r.n||0,c=esc(r.code),lbl='<span>'+esc(r.name)+'의 방 · '+esc(cnm(r.mp))+' · '+(r.st?"달리는 중":"기다리는 중")+'</span><span>'+n+'/'+MAXP+' ';
      if(!r.st&&n<MAXP) return '<div class="rmRow"><button class="btn sm" data-code="'+c+'">'+lbl+'들어가기</span></button><button class="btn sm ghost rmW" data-code="'+c+'" data-w="1">관전</button></div>';
      return '<button class="btn sm" data-code="'+c+'" data-w="1">'+lbl+'관전</span></button>';}).join("");
  });
}

/* ───── 내 활강(내 기기에서 바로) ───── */
var my=null,acc=0,lastPos=0,ghosts={},KEY={},TCH={st:0,up:0,jmp:0,bst:0,gr:0,sp:0,cm:0,cm2:0,rst:0};
function myPi(){return seatOf(G,me);}
function ensureMine(){
  var mi=myPi();if(!G.g){my=null;return;}
  if(my&&my.gid===G.gid) return;
  ghosts={};BDV.clear();popClear();sbReset();
  if(mi<0){my={gid:G.gid,R:null,watch:1};return;}
  var R=BD.newRun(G.g.map,mi);R.ul=showUl();my={gid:G.gid,R:R,sent:false,seat:mi,best0:jget("bd-best",{})[G.g.map]||null,newBest:0};acc=0;
  if(G.g.P[mi].fin){R.fin=G.g.P[mi].fin;R.sc=G.g.P[mi].sc;R.s=R.M.len;my.sent=true;}
}
/* 커맨드 입력(12-24 시험): 조합 키(터치는 조합 단추)를 누른 동안 방향을 순서대로 넣고, 떼면 맞는 기술이 나감. 땅에서 미리 넣으면 1.5초 동안 기다렸다가 뜨는 순간 나감. 틀려도 감점 없음 */
var CQ={on:0,kb:0,seq:"",pend:0,pt:0,msg:"",mt:0,hit:0},ARW={U:"↑",D:"↓",L:"←",R:"→"};
function cqArrows(q){return q.split("").map(function(c){return ARW[c];}).join("");}
function cqOpen(i){var c=BD.COMBO[i];return !c.need||!!(showUl()>>(i-13)&1);}
function cqStart(kb){if(!my||!my.R||my.R.fin||$("play").hidden)return;CQ.on=1;CQ.kb=kb;CQ.seq="";CQ.msg="";CQ.hit=0;}
function cqPush(d){if(!CQ.on||CQ.seq.length>=4)return;CQ.seq+=d;}
function cqEnd(){if(!CQ.on)return;CQ.on=0;var id=0,i;for(i=1;i<BD.COMBO.length;i++)if(BD.COMBO[i].q===CQ.seq&&cqOpen(i))id=i;
  if(id){CQ.pend=id;CQ.pt=Date.now()+1500;CQ.hit=id;CQ.msg=BD.COMBO[id].n;CQ.mt=Date.now()+900;}else if(CQ.seq){CQ.msg="x";CQ.hit=0;CQ.mt=Date.now()+700;}}
function cqPaint(){var now=Date.now(),show=CQ.on||now<CQ.mt,key=show?(CQ.on?"1":"0")+CQ.seq+"|"+CQ.msg+"|"+CQ.hit:"",el=$("cq");if(hk.cq===key)return;hk.cq=key;el.hidden=!show;if(!show)return;
  el.textContent="";var d=document.createElement("div");d.className="in";d.textContent=cqArrows(CQ.seq)||"…";el.appendChild(d);
  if(!CQ.on){d=document.createElement("div");d.className=CQ.hit?"c hit":"x";d.textContent=CQ.hit?CQ.msg:"맞는 기술이 없어요";el.appendChild(d);return;}
  var L=[],i;for(i=1;i<BD.COMBO.length;i++){var c=BD.COMBO[i];if(c.q.indexOf(CQ.seq)===0&&cqOpen(i))L.push(c);}L.sort(function(a,b){return a.q.length-b.q.length;});
  L.slice(0,CQ.seq?5:4).forEach(function(c){var r=document.createElement("div"),b=document.createElement("b"),n=document.createElement("span");r.className="c"+(c.q===CQ.seq?" hit":"");b.textContent=cqArrows(c.q);n.textContent=c.n;r.appendChild(b);r.appendChild(n);el.appendChild(r);});}
function input(){
  var k=KEY,kc=CQ.on&&CQ.kb&&my&&my.R&&my.R.air>.05,st=(kc?0:(k.ArrowRight||0)-(k.ArrowLeft||0))+TCH.st,up=(kc?0:(k.ArrowUp||0)-(k.ArrowDown||0))+TCH.up,cx=0;if(CQ.pend){if(Date.now()>CQ.pt||(my&&my.R&&(my.R.cm===CQ.pend||my.R.md==="crash")))CQ.pend=0;else cx=CQ.pend;}var gr=k.KeyQ?1:k.KeyW?2:k.KeyE?3:k.KeyA?4:k.KeyS?5:k.KeyD?6:TCH.gr;
  return {st:Math.max(-1,Math.min(1,st)),up:Math.max(-1,Math.min(1,up)),jmp:!!(k.Space||TCH.jmp),bst:!!(k.ShiftLeft||k.ShiftRight||TCH.bst),gr:gr,sp:!!(k.KeyF||TCH.sp),cm:kc?1:0,cx:cx,rst:!!(k.KeyR||TCH.rst)};
}
/* 3D 가 매 장마다 부름: 고정 걸음으로 진행하고 그릴 것을 돌려줌 */
var cdN=-1,lastI={};
function frame(dt){
  if(!G||!G.g) return null;
  var g=G.g,now=hnow(),rem=g.t0-now;
  if(my&&my.R&&!BDV.ready(g.map)){paintHud(rem);return null;}
  if(room&&room.isHost()&&G.phase==="play"&&now-botAt>30){botAt=now;botsTo(G,Date.now());}
  if(my&&my.R&&G.phase!=="lobby"){
    var R=my.R,I=input();lastI=I;
    if(!R.go&&rem<=0){R.go=1;SND.sfx("bdgo");}
    if(DBG&&window.__bdPause){}
    else{acc+=dt;var n=0;while(acc>=BD.DT&&n<5){acc-=BD.DT;n++;if(DBG&&window.__bdBot)I=BD.bot(R,3,Math.random);BD.step(R,I);events(R);}if(n>=5)acc=0;}
    if(R.fin&&!my.sent&&(R.md==="gnd"||R.md==="rail"))finish();
    var t=Date.now();if(room&&G.phase==="play"&&!my.sent&&t-lastPos>(G.solo?500:130)){lastPos=t;var o=posOf(R);o.t="pos";o.gid=my.gid;if(sb.have)o.hb=1;room.act(o);}
    snowStep(dt,R);
  }
  /* 출발 신호 */
  var c=rem>0?Math.ceil(rem/1000):0;if(c!==cdN){cdN=c;if(c>0&&c<=3)SND.sfx("bdcount");}
  paintHud(rem);
  return viewState(rem);
}
var LOSE={snow:"누가 던진 눈덩이에 맞음",grab:"기술을 끝내기 전에 착지",land:"착지 실패",hit:"쾅! 부딪힘",wall:"쾅! 부딪힘",ball:"눈덩이에 맞음",ice:"고드름에 맞음",aval:"눈사태에 휩쓸림",river:"강에 풍덩",fall:"아래로 떨어짐",wire:"와이어에서 떨어짐",off:"길 밖으로",stuck:"",btn:"",sink:""};
var LANDN=["흔들! 점수 절반","","깔끔한 착지","완벽한 착지! +20%"];
function events(R){
  R.ev.forEach(function(e){var k=e[0];
    if(k==="trick"){SND.sfx("bdtrick");comboPaint(R);}
    else if(k==="bank"){SND.sfx("bdbank");bankPop(e[1],e[2]);comboPaint(R);}
    else if(k==="lose"){comboPaint(R);if(e[2]||e[3])losePop(LOSE[e[1]]||"",e[2],e[3]);}
    else if(k==="crash"){SND.sfx("bdcrash");buzz(40);if(e[1]==="land"||e[1]==="grab")vox("fall");else vox("hurt",3);}
    else if(k==="bump"){if(e[1]>4)vox("hurt",3);}
    else if(k==="fence"){SND.sfx("bdland");buzz(25);if(e[1]>9)vox("hurt",3);}
    else if(k==="land"){SND.sfx(e[1]===0?"bdlandhard":"bdland");if(e[3]>.45&&R.list.length&&LANDN[e[1]])note(LANDN[e[1]],e[1]===3?"good":e[1]===0?"bad":"");if(e[1]===3){SND.sfx("bdperfect");if(R.list.length)vox("yay",2);}}
    else if(k==="air"){note("체공 "+e[1].toFixed(1)+"초 +"+e[2],"");}
    else if(k==="jump")SND.sfx("bdjump");
    else if(k==="rail"){SND.sfx("bdrail");if(e[1]==="wire")note(COARSE?"스틱 위로: 정면 타기 (균형 잡으면 점수 더)":"↑ 정면 타기 (균형 잡으면 점수 더)","");}
    else if(k==="wfwd")note("정면 타기! 좌우로 균형","good");
    else if(k==="rslip")note("미끄러졌어요! 넓게 탈 땐 좌우로 균형","");
    else if(k==="grind"){grindPaint(R,e[2]);}
    else if(k==="grab")SND.sfx("bdgrab");
    else if(k==="combo"){SND.sfx("bdspecial");vox("effort");note("조합 기술! "+BD.COMBO[e[1]].n,"good");}
    else if(k==="special"){SND.sfx("bdspecial");vox("effort");note("특기! "+BDR.CH[myLook().ch].sp,"good");}
    else if(k==="boost")SND.sfx("bdboost");
    else if(k==="flake")SND.sfx("bdflake");
    else if(k==="pt"){SND.sfx("bdbank");note(e[1]+" +"+e[2],"good");}
    else if(k==="smash"){SND.sfx("bdsmash");buzz(30);}
    else if(k==="geyser")SND.sfx("bdgeyser");
    else if(k==="drum")SND.sfx("bddrum");
    else if(k==="aval"){if(e[1]===1){note("눈사태다! 달아나요","bad");SND.sfx("bdaval");}}
    else if(k==="splash"){SND.sfx("bdsplash");vox("brr");}
    else if(k==="skim")note("물수제비!","good");
    else if(k==="wade")note("느려서 물에 빠졌어요","bad");
    else if(k==="back"){if(e[1]==="off")note("길로 돌아가요","");}
    else if(k==="goal"){goalT=Date.now();SND.sfx("bdgoal");vox("yay",2);}
  });
}
function buzz(n){if(navigator.vibrate)try{navigator.vibrate(n);}catch(_){}}
function myLook(){var mi=myPi();return mi>=0?G.g.P[mi].lk:mine;}
function finish(){
  if(!my||my.sent) return;my.sent=true;
  var R=my.R,b=jget("bd-best",{}),o=b[G.g.map]||{sc:0,t:0},nb=0;
  if(R.sc>o.sc){o.sc=R.sc;nb=1;}if(!o.t||R.fin<o.t){o.t=+R.fin.toFixed(2);nb=nb||2;}b[G.g.map]=o;store("bd-best",JSON.stringify(b));my.newBest=my.best0?nb:0;
  toast("도착! "+tfmt(R.fin)+" · 기술 "+fmt(R.sc)+"점",my.newBest?"good":"");
  srvSave(R);
  var a=posOf(R);a.t="fin";a.gid=my.gid;a.fin=+R.fin.toFixed(2);a.st={tr:R.st.tr,cr:R.st.cr,cb:R.st.combo,wire:R.st.wire,pf:R.st.perf};if(room)room.act(a);
}
/* ── 숨은 요소: 넘어져 멈췄을 때 눈덩이를 뭉쳐 들고 다니다 던지기. 맞은 보더는 넘어짐(점수는 깎이지 않음). 설명서에는 적지 않음 ── */
var sb={have:0,mk:0,aim:0,yaw:0,pit:.32,fly:[],seen:0,btnT:0},lastRs=[],SBV=24,SBG=14;
function sbReset(){sb.have=0;sb.mk=0;sb.aim=0;sb.fly=[];sb.btnT=0;sb.seen=0;if(G&&G.g){(G.g.T||[]).concat(G.g.H||[]).forEach(function(x){if(x.n>sb.seen)sb.seen=x.n;});}$("bSnow").hidden=true;$("tSnow").hidden=true;BDV.sb.balls=sb.fly;BDV.sb.arc=null;}
function sbStopped(R){return R&&R.go&&(R.md==="crash"&&R.cr>.3||R.md==="gnd"&&R.inv>.7||R.md==="gnd"&&Math.hypot(R.vs,R.vu)<3);}
function sbStart(R){var c=Math.cos(sb.pit);return {s:R.s+.5,u:R.u,y:R.y+1.15,vs:c*Math.cos(sb.yaw)*SBV+Math.max(0,R.vs)*.8,vu:c*Math.sin(sb.yaw)*SBV+R.vu*.8,vy:Math.sin(sb.pit)*SBV};}
function sbAsk(){var R=my&&my.R;if(!R||sb.have||sb.mk>0||!sbStopped(R)||G.phase!=="play")return;sb.btnT=Date.now()+4000;$("bSnow").hidden=false;}
function sbMake(){var R=my&&my.R;$("bSnow").hidden=true;sb.btnT=0;if(!R||sb.have||sb.mk>0)return;sb.mk=.7;SND.sfx("bdland");}
function sbThrow(){var R=my&&my.R;if(!R||!sb.have||G.phase!=="play")return;var b=sbStart(R);sb.have=0;sb.aim=0;b.mine=1;sb.fly.push(b);SND.sfx("bdjump");if(room)room.act({t:"throw",gid:my.gid,s:+b.s.toFixed(2),u:+b.u.toFixed(2),y:+b.y.toFixed(2),vs:+b.vs.toFixed(1),vu:+b.vu.toFixed(1),vy:+b.vy.toFixed(1)});}
function snowStep(dt,R){
  var g=G.g,i,j,b,M=R.M;
  if(sb.btnT&&(Date.now()>sb.btnT||!sbStopped(R))){sb.btnT=0;$("bSnow").hidden=true;}
  if(sb.mk>0){sb.mk-=dt;if(sb.mk<=0){sb.mk=0;sb.have=1;}}
  var ts=$("tSnow"),wantT=!!(sb.have&&COARSE);if(ts.hidden===wantT)ts.hidden=!wantT;
  /* 방에서 온 소식: 남이 던진 눈덩이, 누가 맞았는지 */
  (g.T||[]).forEach(function(t){if(t.n<=sb.seen)return;if(t.by!==me)sb.fly.push({s:t.s,u:t.u,y:t.y,vs:t.vs,vu:t.vu,vy:t.vy,mine:0});});
  (g.H||[]).forEach(function(h){if(h.n<=sb.seen)return;var nm=function(id){var q=g.P[seatOf(G,id)];return q?q.name:"";};
    if(h.to===me){if(BD.knock(R)){SND.sfx("bdcrash");buzz(40);comboPaint(R);note(nm(h.by)+"의 눈덩이에 맞았어요!","bad");}}
    else if(h.by===me)note("명중! "+nm(h.to),"good");});
  (g.T||[]).concat(g.H||[]).forEach(function(x){if(x.n>sb.seen)sb.seen=x.n;});
  for(i=sb.fly.length-1;i>=0;i--){b=sb.fly[i];b.s+=b.vs*dt;b.u+=b.vu*dt;b.vy-=SBG*dt;b.y+=b.vy*dt;var hit=b.y<=MP.terr(M,b.s,b.u)+.05||b.s>M.L-2||b.s<0;
    if(b.mine&&!hit)for(j=0;j<lastRs.length;j++){var e=lastRs[j],Q=e.R;if(e.me||Q.fin)continue;if(Math.abs(Q.s-b.s)<1.15&&Math.abs(Q.u-b.u)<.95&&b.y>Q.y-.2&&b.y<Q.y+1.9){hit=1;if(room)room.act({t:"hit",gid:my.gid,to:e.k});break;}}
    if(hit){BDV.splat(b.s,b.u,b.y);sb.fly.splice(i,1);}}
  BDV.sb.balls=sb.fly;
  if(sb.aim&&sb.have){var a=sbStart(R),pts=[],k;for(k=0;k<60;k++){a.s+=a.vs*.045;a.u+=a.vu*.045;a.vy-=SBG*.045;a.y+=a.vy*.045;if(k%2)pts.push({s:a.s,u:a.u,y:a.y});if(a.y<=MP.terr(M,a.s,a.u)){pts.push({s:a.s,u:a.u,y:MP.terr(M,a.s,a.u)+.1});break;}}BDV.sb.arc=pts;}else BDV.sb.arc=null;
}
/* 다른 사람: 받은 위치에서 조금 앞을 내다보고 부드럽게 따라감 */
function ghost(p,i,now){
  var q=ghosts[p.id],age=Math.min(.7,Math.max(0,(now-p.at)/1000)),run=p.m!=="crash"&&p.m!=="back"&&p.m!=="sink"&&!p.fin,ts=p.s+(run?p.vs*age:0),tu=p.u+(run?p.vu*age:0),ty=p.y+(p.m==="air"?p.vy*age-5.75*age*age:0);
  if(!q){q=ghosts[p.id]={s:ts,u:tu,y:ty,vs:0,vu:0,vy:0,h:0,sp:0,fl:0,sw:0,md:"gnd",edge:0,ch:0,gr:0,sg:0,sv:0,bal:0,wob:0,cr:0,crT:1.6,skid:0,bon:0,rail:null,fin:0,M:null};}
  if(Math.abs(ts-q.s)>40){q.s=ts;q.u=tu;q.y=ty;}
  var k=.2;q.s+=(ts-q.s)*k;q.u+=(tu-q.u)*k;q.vs=p.vs;q.vu=p.vu;q.vy=p.vy;var M=BDV.ready(G.g.map)?MP.build(G.g.map):null,air=p.m==="air"||p.m==="rail";
  var gy=M?BD.surf(M,Math.max(-4,q.s),q.u,1e9):ty;if(air||p.m==="sink")q.y+=(Math.max(ty,p.m==="sink"?-1e9:gy)-q.y)*.3;else q.y=q.y<gy-3?gy:q.y+(gy-q.y)*.5;
  q.h+=(p.h-q.h)*.3;var ds=p.sp-q.sp;q.sv=ds*6;q.sp+=ds*.35;q.fl+=(p.fl-q.fl)*.35;q.sw=p.sw;q.gr=p.gr;q.sg=p.sg;q.cm=Math.floor(p.cm||0);q.ct=(p.cm||0)%1;
  var md=p.m==="rail"?"gnd":p.m;if(md==="crash"&&q.md!=="crash")q.cr=0;if(md==="crash")q.cr+=1/60;if(md==="back")q.cr=.45;if(md==="sink")q.cr=0;q.md=md;q.fin=p.fin;q.edge+=((Math.abs(p.vs)>3?Math.max(-1,Math.min(1,(p.h-Math.atan2(p.vu,p.vs))*.9+p.vu*.04)):0)-q.edge)*.15;
  return q;
}
var watchI=-1;
function viewState(rem){
  var g=G.g,mi=myPi(),now=hnow(),rs=[],cam=0,i,host=room&&room.isHost();
  for(i=0;i<g.P.length;i++){var p=g.P[i],R,e;
    if(i===mi&&my&&my.R){R=my.R;}
    else if(p.bot&&host&&botR[G.gid+":"+p.id]){R=botR[G.gid+":"+p.id].R;}
    else{if(p.out)continue;R=ghost(p,i,now);}
    e={k:p.id,ch:p.lk.ch,o:p.lk,R:R,me:i===mi,hold:i===mi?(sb.have?1:sb.mk>0?1-sb.mk/.7:0):p.hb?1:0,name:p.name,c:SEATC[i%8],seat:i,up:i===mi?lastI.up:(p.bot&&host?botR[G.gid+":"+p.id].I.up:0)};
    if(rem>0){e.idle=3;e.kq=1-Math.min(1,Math.max(0,(rem-600)/1400));e.k0=2.2;}
    rs.push(e);if(i===mi)cam=rs.length-1;}
  if(!rs.length) return null;lastRs=rs;
  if(mi<0){   /* 관전: 앞선 사람을 따라감 */
    var b=0;rs.forEach(function(e,j){if(!e.R.fin&&(rs[b].R.fin||e.R.s>rs[b].R.s))b=j;});cam=b;rs[b].me=true;watchI=rs[b].seat;}
  var tm=my&&my.R?my.R.f*BD.DT:Math.max(0,(now-g.t0)/1000);
  return {map:g.map,rs:rs,cam:cam,t:tm};
}

/* ───── 그리기 ───── */
function show(id){["home","room","play","look","pickS"].forEach(function(k){$(k).hidden=k!==id;});document.body.classList.toggle("playing",id==="play");document.body.classList.toggle("looking",id==="look"||id==="pickS");}
/* 로딩 표시: 3D 도구(0~30%) + 산 만들기(30~100%). 남은 시간은 지금까지 걸린 속도로 어림 */
var votedFor=null,lastMap="",LD={t0:Date.now(),p:.04,on:1,boot:0};
function ldSet(p,name){LD.p=Math.max(LD.p,Math.min(1,p));if(name)$("ldN").textContent=name;var el=(Date.now()-LD.t0)/1000,left=LD.p>.08&&el>.6?Math.ceil(el/LD.p*(1-LD.p)):0;
  $("ldB").style.width=Math.round(LD.p*100)+"%";$("ldT").textContent="포포가 눈길을 고르는 중… "+Math.round(LD.p*100)+"%"+(left?" · 약 "+left+"초 남음":"");}
function ldShow(name){LD.t0=Date.now();LD.p=.04;LD.on=1;$("load").hidden=false;ldSet(.04,name);}
function ldHide(){LD.on=0;document.body.classList.add("bdrdy");$("load").hidden=true;$("load").classList.remove("full");}
function ldFull(){$("load").classList.toggle("full",!!(LD.on&&G&&G.phase&&G.phase!=="lobby"));}
function wantMap(id){if(lastMap===id){ldFull();return;}lastMap=id;if(LD.boot)ldShow(cnm(id));else $("ldN").textContent=cnm(id);LD.boot=1;ldFull();var b0=LD.p;
  BDV.open(id,function(p){if(lastMap===id)ldSet(b0+(1-b0)*p*.98);}).then(function(){if(lastMap===id)ldHide();},function(){ldHide();say("맵을 불러오지 못했습니다. 새로고침해 주세요.");});}
/* 소리 파일(assets/board/bgm·sfx): 있으면 파일, 없으면 bgm.js 의 합성음. 곡은 첫 화면 menu, 달릴 때는 산마다 한 곡 */
var SFM={bdcount:"count",bdgo:"go",bdland:"land",bdlandhard:"landhard",bdperfect:"perfect",bdtrick:"trick",bdbank:"bank",bdspecial:"special",bdboost:"boost",bdsmash:"smash",bdgeyser:"geyser",bdsplash:"splash",bdgoal:"goal"},bgmNow="";
function sndFiles(){var A=window.BDLIST||{},base="../assets/board/",b0=SND.tracks.board;if(Q.has("nosnd"))return;
  (A.bgm||[]).forEach(function(n){var tr=Object.assign({},b0,{file:base+"bgm/"+n+".mp3"+AV});SND.tracks[n==="menu"?"board":"board-"+n]=tr;});
  var have=(A.sfx||[]).filter(function(n){if(n.slice(0,2)==="v-")return true;for(var k in SFM)if(SFM[k]===n)return true;return false;});if(!have.length)return;SND.loadSfx(base+"sfx/",have);
  var f0=SND.sfx;SND.sfx=function(k){var f=SFM[k];if(f&&SND.files()["sfx:"+f]==="ok")return f0.call(SND,f);return f0.apply(SND,arguments);};}
/* 내 동물 목소리: 파일(v-<동물>-<종류>[번호])이 있으면 파일, 없으면 합성 소리. 너무 잦지 않게 */
var voxT=0;
function vox(kind,n){var now=Date.now();if(now-voxT<500)return;voxT=now;var ch=myLook().ch,f="v-"+ch+"-"+kind+(n?1+Math.floor(Math.random()*n):"");if(SND.files&&SND.files()["sfx:"+f]==="ok")SND.sfx(f);else SND.sfx("bdv-"+ch+"-"+kind);}
/* 경기가 끝나면 달리던 곡을 이어 두었다가 시상대와 함께 끝 음악 한 곡만 틂(1등 win, 그 밖 result). 골인 소리가 다 난 뒤에 시작 */
var endM="",goalT=0;
function endMusic(){var g=G&&G.g,id=G&&G.gid;if(!g)return;setTimeout(function(){if(G&&G.phase==="over"&&G.gid===id){endM=id;bgmFor();}},Math.max(0,goalT+2050-Date.now()));}
function endPre(){var t=SND.tracks[endKey()];if(t&&t.file&&SND.mode()<1)fetch(t.file).catch(function(){});}   /* 결과가 나온 순간 미리 받아 둠 */
function endKey(){var mi=myPi(),g=G.g,w=mi>=0&&g.rk&&g.P[mi].fin&&g.rk.rk[mi]===1,k=w?"board-win":"board-result";return SND.tracks[k]?k:"board";}
function bgmFor(){if(G&&G.g&&G.phase==="over"){if(endM!==G.gid)return;var e=endKey();if(e!==bgmNow){bgmNow=e;SND.play(e);}return;}var k=G&&G.g&&G.phase!=="lobby"&&G.phase!=="over"&&SND.tracks["board-"+MP.D[G.g.map].th]?"board-"+MP.D[G.g.map].th:"board";if(k!==bgmNow){bgmNow=k;SND.play(k);}}
function paint(){
  bgmFor();
  if(!G){if($("look").hidden&&$("pickS").hidden)show("home");wantMap(solo.map);return;}
  if(holdMsg&&(myPi()>=0||G.phase==="lobby"||G.phase))unhold();
  if(room&&room.isHost()&&!G.solo){var hp=G.players.filter(function(p){return p.id===G.host;})[0]||G.players[0]||{};room.advertise(G.pub&&G.phase!=="over"?{code:G.code,name:hp.name||"",n:G.players.length,st:G.phase==="lobby"?0:1,mp:G.phase==="lobby"?tally(G).lead:G.opts.map}:null);}
  if(G.phase==="lobby"){wantMap(myVote()||tally(G).lead);if($("pickS").hidden){show("room");}paintRoom();$("modal").hidden=true;overFor=null;sheetOpen=false;my=null;if($("pickS").hidden)BDV.demo();return;}
  closePick(1);wantMap(G.g.map);show("play");ensureMine();if(!(G.phase==="over"&&BDV.podOn()))BDV.play(frame);$("play").classList.toggle("pod",G.phase==="over"&&BDV.podOn());
  $("hMode").textContent=cnm(G.g.map)+" · "+MDN[G.g.md];
  if(G.voted&&votedFor!==G.gid&&G.phase==="play"){votedFor=G.gid;toast((G.voted.none?"무작위로 고른 산: ":G.voted.tie?"동률! 무작위로 고른 산: ":"투표 결과: ")+cnm(G.g.map),"good");}
  if(G.phase==="over"&&overFor!==G.gid){overFor=G.gid;winCheck();setTimeout(function(){if(!G||G.phase!=="over")return;endMusic();if(BDV.ready(G.g.map))podShow();},1300);setTimeout(function(){if(G&&G.phase==="over")openSheet(true);},6200);endPre();}
  else if(sheetOpen) openSheet(G.phase==="over");
}
function face(l,c){var a=BDR.CH[l.ch];return '<span class="fc" style="background:'+a.c+';border-color:'+(c||"#fff")+'">'+a.k.slice(-2,-1)+a.k.slice(-1)+'</span>';}
function paintRoom(){
  var host=G.host===me,n=G.players.length;
  $("rCode").textContent=G.solo?"혼자":G.code;
  $("bCopy").hidden=!!G.solo;
  $("rPlayers").innerHTML=G.players.map(function(p,i){var l=okLook(p.lk),a=BDR.CH[l.ch];
    var r='<div class="p"><span class="dot" style="background:'+SEATC[i%8]+'"></span><span class="nm">'+(window.G3DECO?window.G3DECO.nameHTML(p.name,p.u):esc(p.name))+' <small class="dim">'+a.k+' '+a.n+'</small></span>';
    if(p.bot){
      if(host) r+='<select data-bot="'+esc(p.id)+'">'+[1,2,3].map(function(l){return '<option value="'+l+'"'+(p.bot===l?" selected":"")+'>'+LVN[l]+'</option>';}).join("")+'</select><button class="x" data-del="'+esc(p.id)+'" aria-label="봇 빼기">×</button>';
      else r+='<small>봇 · '+LVN[p.bot]+'</small>';
    }else r+='<small>'+(p.id===G.host?"방장":"")+(p.id===me?" (나)":"")+'</small>';
    return r+'</div>';
  }).join("");
  $("rHost").hidden=!host;$("bBot").disabled=n>=MAXP;
  $("oPubL").hidden=!!G.solo;$("oPub").checked=!!G.pub;
  var tl=tally(G),mv=myVote(),vs=MP.ALL.filter(function(m){return tl.n[m]>0;}).sort(function(a,b){return tl.n[b]-tl.n[a];});
  $("oMapN").innerHTML=vs.length?vs.map(function(m){return '<span class="vt'+(tl.n[m]===tl.max?" top":"")+(m===mv?" my":"")+'">'+cnm(m)+' <b>'+tl.n[m]+'표</b></span>';}).join(""):'<span class="dim">아직 아무도 투표하지 않았어요</span>';
  $("bMap").hidden=!myIn();$("bMap").textContent=mv?"내 표: "+cnm(mv)+" · 바꾸기":"산 투표하기";
  Array.prototype.forEach.call($("oMode").children,function(b){b.classList.toggle("on",+b.dataset.v===(G.opts.md|0));b.disabled=!host;});
  var ml=okLook((G.players.filter(function(p){return p.id===me;})[0]||{}).lk||mine);$("bChar").textContent="내 보더: "+BDR.CH[ml.ch].k+" "+BDR.CH[ml.ch].n+" · 바꾸기";$("bChar").hidden=!myIn();
  $("oDesc").textContent=MDD[G.opts.md|0]+" 산은 투표로 정해요. 가장 많이 받은 산으로 가고, 같으면 그중에서 무작위예요. 모두 출발선에서 함께 출발해요. 서로 부딪히지 않고, 달리는 중에는 새로 들어올 수 없어요(관전은 돼요). 첫 도착 뒤 45초가 지나면 끝나요. 최대 8명.";
  $("rInfo").textContent=host?(n<2?"혼자서도 시작할 수 있어요. 봇을 넣거나 친구를 불러 보세요.":""):"방장이 시작하기를 기다리는 중입니다.";
  $("bStart").hidden=!host;
}
function hostStart(){if(room&&G)room.act({t:"start"});}

/* ── 게임 중 표시: 순위·시간·점수·속도·부스터·콤보·작은 지도·머리 위 이름 ── */
var hk={},mmT=0,MM=null;
function setT(id,v){if(hk[id]!==v){hk[id]=v;$(id).textContent=v;}}
function setH(id,v){if(hk[id]!==v){hk[id]=v;$(id).innerHTML=v;}}
function liveRank(){var g=G.g;return BD.rank(g.P.map(function(p,i){var m=i===myPi()&&my&&my.R;return {sc:m?my.R.sc:p.sc,fin:m?my.R.fin:p.fin,x:m?my.R.s:p.s};}),g.md);}
/* 속도감: 빠를수록·부스터·웅크려 가속할 때 화면 가장자리에 부드러운 바람 줄이 흘러감(번쩍임 없음, 움직임 줄이기 설정이면 끔) */
var SF={c:null,x:null,k:0,to:0,L:null,on:0,t:0,off:window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches};
function spdFx(v,bst,tuck){
  if(SF.off)return;var k=Math.max(0,Math.min(1,(v-19)/15))*.75+(bst?.45:0)+(tuck&&v>13?.18:0);SF.to=Math.min(1,k);
  if(!SF.on&&SF.to>.03){SF.on=1;SF.t=performance.now();requestAnimationFrame(spdDraw);}}
function spdDraw(now){
  var c=SF.c,i,p;if(!c){c=SF.c=document.createElement("canvas");c.id="sfx";c.style.cssText="position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none";var h=$("hud2");h.parentNode.insertBefore(c,h);SF.x=c.getContext("2d");
    SF.L=[];for(i=0;i<54;i++)SF.L.push({a:Math.random()*6.283,r:Math.random(),s:.5+Math.random()*.8,w:.6+Math.random()*1.6,l:.05+Math.random()*.1});}
  var dt=Math.min(.05,(now-SF.t)/1000);SF.t=now;SF.k+=(SF.to-SF.k)*Math.min(1,dt*(SF.to>SF.k?5:2.2));if($("play").hidden)SF.to=0;
  var W=c.clientWidth,H=c.clientHeight,x=SF.x;if(c.width!==W||c.height!==H){c.width=W;c.height=H;}x.clearRect(0,0,W,H);
  if(SF.k<.02&&SF.to<.03){SF.on=0;SF.k=0;return;}
  var cx=W/2,cy=H*.46,D=Math.hypot(W,H)/2,k=SF.k;x.lineCap="round";var vg=x.createRadialGradient(cx,cy,D*.55,cx,cy,D*1.05);vg.addColorStop(0,"rgba(120,160,215,0)");vg.addColorStop(1,"rgba(120,160,215,"+(k*.3).toFixed(3)+")");x.fillStyle=vg;x.fillRect(0,0,W,H);
  for(i=0;i<SF.L.length;i++){p=SF.L[i];p.r+=dt*p.s*(.7+1.6*k);if(p.r>1){p.r-=1;p.a=Math.random()*6.283;}
    var r0=D*(.44+.58*p.r),r1=r0+D*p.l*(.7+2*k),ca=Math.cos(p.a),sa=Math.sin(p.a),al=k*.6*Math.sin(Math.PI*p.r);if(al<.01)continue;
    x.strokeStyle=(i%3?"rgba(255,255,255,":"rgba(140,180,230,")+al.toFixed(3)+")";x.lineWidth=p.w*(1.2+1.3*k);x.beginPath();x.moveTo(cx+ca*r0,cy+sa*r0*.8);x.lineTo(cx+ca*r1,cy+sa*r1*.8);x.stroke();}
  requestAnimationFrame(spdDraw);}
function paintHud(rem){
  if(!G||!G.g) return;
  var g=G.g,mi=myPi(),R=my&&my.R,now=Date.now(),rk=g.rk||liveRank(),n=g.P.length,vi=mi>=0?mi:watchI>=0&&watchI<n?watchI:0,P=g.P[vi];
  var cd=$("cd");if(rem>0&&G.phase==="play"){var c=Math.ceil(rem/1000);cd.hidden=false;setT("cd",c>3?"준비":String(c));}else if(rem>-900&&G.phase==="play"){cd.hidden=false;setT("cd","출발!");}else cd.hidden=true;
  setH("hRank",'<b>'+rk.rk[vi]+'</b><small>/'+n+'등</small>');
  var el=R?R.t:P.fin||Math.max(0,(hnow()-g.t0)/1000);setT("hTime",tfmt(R&&R.fin?R.fin:el));
  var sc=R?R.sc:P.sc;setT("hScore",fmt(sc));setT("hScoreL",g.md===1?"기술 점수(참고)":"기술 점수");
  var v=R?Math.hypot(R.vs,R.vu):Math.hypot(P.vs,P.vu);setT("hSpd",String(Math.round(v*3.6)));spdFx(R&&G.phase==="play"&&!R.fin&&R.md!=="crash"&&R.md!=="back"&&R.md!=="sink"?v:0,R&&R.bon,R&&R.md==="gnd"&&lastI&&lastI.up>.3);
  var bo=R?R.bo:0;if(hk.bo!==Math.round(bo)){hk.bo=Math.round(bo);$("bstF").style.transform="scaleX("+(bo/100).toFixed(3)+")";$("bst").classList.toggle("sp",bo>=60);$("bst").classList.toggle("on",!!(R&&R.bon));}
  $("hud2").classList.toggle("watch",!R);
  /* 와이어 균형 */
  var w=R&&R.md==="rail"&&R.rail&&(R.rail.k==="wire"||Math.abs(Math.sin(R.sp))>.7);if(hk.w!==w){hk.w=w;$("bal").hidden=!w;}if(w)$("balD").style.left=(50+R.bal*46)+"%";
  /* 진행 중 기술(공중·타기) */
  var live="";if(R&&R.md==="air"){var s=Math.round(Math.abs(R.sp)/Math.PI)*180,f=Math.round(Math.abs(R.fl)/(2*Math.PI));var TL=window.G3I18N&&G3I18N.t?G3I18N.t:function(x){return x;};live=(R.gr?TL(BD.GRAB[R.gr].n)+" ":"")+(f?TL(R.fl>0?"백플립":"프런트플립")+" "+(f>1?"×"+f+" ":""):"")+(s?s+"°":"");if(R.sg>0&&R.sg<1)live="특기!";}setT("cbLive",live);
  if(now-mmT>90){mmT=now;miniMap(g,mi,vi);chips(g,rk,mi);tags();}
  var ft="";
  if(G.phase==="over") ft="경기가 끝났어요";
  else if(mi<0) ft="관전 중 · 앞선 보더를 따라가요";
  else if(R&&R.fin) ft="도착! 다른 보더를 기다리는 중"+(g.end?" · "+Math.max(0,Math.ceil((g.end-hnow())/1000))+"초 뒤 끝":"");
  else if(g.end&&!G.solo) ft="첫 도착! "+Math.max(0,Math.ceil((g.end-hnow())/1000))+"초 안에 들어와야 해요";
  else if(R&&R.t<9&&R.go) ft=COARSE?"왼쪽 막대로 방향 · 점프를 꾹 눌렀다 떼면 높이 뛰어요 · 공중에서 막대와 그랩으로 기술":"← → 방향 · 스페이스 꾹 눌렀다 떼면 점프 · 공중에서 ← → 회전, ↑ ↓ 공중제비, Q W E A S D 그랩 · Shift 부스터";
  setT("fTurn",ft);cqPaint();
  var el=G.phase!=="over"&&mi>=0&&R&&!R.fin&&g.end&&!G.solo?Math.max(0,Math.ceil((g.end-hnow())/1000)):-1;if(hk.el!==el){hk.el=el;var eE=$("endT");eE.hidden=el<0;if(el>=0){eE.textContent="1등 도착! "+el+"초 안에 들어오세요";eE.classList.toggle("last",el<=10);}}
  var ar=R&&R.md==="air"&&!R.fin;if(hk.ar!==ar){hk.ar=ar;$("pad").classList.toggle("air",!!ar);}
  var st=R&&(R.off>1.5||R.slow>1.6);if(hk.st!==st){hk.st=st;$("tRst").classList.toggle("hot",!!st);}
}
var COARSE=false;try{COARSE=matchMedia("(pointer: coarse)").matches;}catch(e){}
function chips(g,rk,mi){
  var o=rk.ord,h=o.map(function(i,k){var p=g.P[i],m=i===mi&&my&&my.R,sc=m?my.R.sc:p.sc,fin=m?my.R.fin:p.fin;
    return '<div class="rkR'+(i===mi?" me":"")+(p.out?" out":"")+'"><b>'+(k+1)+'</b><i style="background:'+SEATC[i%8]+'"></i><span class="n">'+dnm(p.name,p.id)+'</span><span class="v">'+(p.out?"나감":g.md===1?(fin?tfmt(fin):Math.round(Math.max(0,(m?my.R.s:p.s)))+"m"):fmt(rk.tot[i])+(fin?" ✓":""))+'</span></div>';}).join("");
  setH("hRk",h);
}
function miniMap(g,mi,vi){
  var c=$("mm"),M=MP.build(g.map),x=c.getContext("2d"),W=c.width,H=c.height,i;if(!BDV.ready(g.map))return;
  if(!MM||MM.id!==g.map){var a=[],x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(i=0;i<=M.len;i+=10){a.push([M.X[i],M.Z[i]]);x0=Math.min(x0,M.X[i]);x1=Math.max(x1,M.X[i]);z0=Math.min(z0,M.Z[i]);z1=Math.max(z1,M.Z[i]);}
    var k=Math.min((W-24)/(x1-x0+1),(H-24)/(z1-z0+1));MM={id:g.map,a:a,k:k,ox:W/2-(x0+x1)/2*k,oy:H/2+(z0+z1)/2*k,f:function(s,u){var o=MP.world(M,Math.max(0,Math.min(M.len,s)),u||0,0);return [MM.ox+o.x*k,MM.oy-o.z*k*-1];}};
    MM.f=function(s,u){var o=MP.world(M,Math.max(0,Math.min(M.len,s)),u||0,0);return [MM.ox+o.x*k,MM.oy+o.z*k];};MM.oy=H/2-(z0+z1)/2*k;
    var b=document.createElement("canvas");b.width=W;b.height=H;var y=b.getContext("2d");y.lineCap=y.lineJoin="round";
    [["rgba(10,20,40,.55)",11],["#f4f8ff",6]].forEach(function(l){y.strokeStyle=l[0];y.lineWidth=l[1];y.beginPath();for(i=0;i<=M.len;i+=10){var p=MM.f(i,0);y.lineTo(p[0],p[1]);}y.stroke();});
    M.chan.forEach(function(ch){y.strokeStyle="#ffd25e";y.lineWidth=2.5;y.setLineDash([4,3]);y.beginPath();for(i=ch.s;i<=ch.e;i+=8){var p=MM.f(i,MP.key(ch.pu,i)*2.2);y.lineTo(p[0],p[1]);}y.stroke();y.setLineDash([]);});
    M.gap.forEach(function(gp){if(gp.u0!=null)return;var p=MM.f((gp.s+gp.e)/2,0);y.fillStyle=gp.k==="river"?"#3f8fd6":"#5b6b85";y.beginPath();y.arc(p[0],p[1],4,0,7);y.fill();});
    var e=MM.f(M.len,0);y.fillStyle="#22252e";y.fillRect(e[0]-5,e[1]-5,10,10);y.fillStyle="#fff";y.fillRect(e[0]-5,e[1]-5,5,5);y.fillRect(e[0],e[1],5,5);MM.bg=b;}
  x.clearRect(0,0,W,H);x.drawImage(MM.bg,0,0);
  g.P.forEach(function(p,i){if(i===vi||p.out)return;var q=MM.f(p.s,p.u*2);x.fillStyle=SEATC[i%8];x.strokeStyle="rgba(10,20,40,.8)";x.lineWidth=1.5;x.beginPath();x.arc(q[0],q[1],4,0,7);x.fill();x.stroke();});
  var m=g.P[vi],R=vi===mi&&my&&my.R,q=MM.f(R?R.s:m.s,(R?R.u:m.u)*2);x.fillStyle="#fff";x.strokeStyle=SEATC[vi%8];x.lineWidth=3;x.beginPath();x.arc(q[0],q[1],5.5,0,7);x.fill();x.stroke();
}
/* 머리 위 이름표: 별명과 나와의 거리 */
var tagEl={};
function tags(){
  var T=BDV.tags||[],box=$("tags"),keep={},g=G.g;
  T.forEach(function(t){var e=tagEl[t.k];keep[t.k]=1;if(!e){var p=null;g.P.forEach(function(q){if(q.id===t.k)p=q;});if(!p)return;e=tagEl[t.k]=document.createElement("div");e.className="bdtag";e.innerHTML='<span class="n" style="border-color:'+t.c+'">'+dnm(p.name,p.id)+'</span><span class="d"></span>';box.appendChild(e);}
    e.style.transform="translate(-50%,-100%) translate("+Math.round(t.x)+"px,"+Math.round(t.y)+"px)";var d=Math.round(t.d),s=d>0?"▲ "+d+"m 앞":d<0?"▼ "+(-d)+"m 뒤":"나란히";if(e._d!==s){e._d=s;e.lastChild.textContent=s;e.lastChild.className="d "+(d>0?"a":"b");}e.style.opacity=t.a;});
  Object.keys(tagEl).forEach(function(k){if(!keep[k]){tagEl[k].remove();delete tagEl[k];}});
}
/* 콤보 상자 */
function comboPaint(R){
  var l=R.list.slice(-5),h=l.map(function(x){return '<div><span>'+esc(x.n)+'</span><b>+'+fmt(x.p)+'</b></div>';}).join("");
  if(R.list.length){h+='<div class="tot"><span>'+(R.mult>1?"× "+R.mult.toFixed(2).replace(/0$/,""):"모으는 중")+'</span><b>'+fmt(Math.round(R.pend*Math.max(1,R.mult)/10)*10)+'</b></div>';}
  $("cbList").innerHTML=h;$("cb").classList.toggle("on",!!R.list.length);
}
function grindPaint(R,v){setT("cbLive",BD.RAILN[R.rail?R.rail.k:"fence"]+" 타기 +"+v);}
function bankPop(v,m,n){var e=$("bank");e.innerHTML='+'+fmt(v)+(m>1?' <small>콤보 ×'+(+m).toFixed(2).replace(/0$/,"")+'</small>':"");e.className="";void e.offsetWidth;e.className="on";}
function losePop(why,p,pend){var e=$("bank");e.innerHTML=(p?'-'+fmt(p):"0")+' <small>'+esc(why)+(pend?" · 모으던 "+fmt(pend)+"점도 사라짐":"")+'</small>';e.className="";void e.offsetWidth;e.className="on bad";}
function note(t,cls){var el=$("pop");el.textContent=t;el.className="on "+(cls||"");clearTimeout(el._t);el._t=setTimeout(function(){el.className="";},1300);}
function toast(t,cls){var el=$("toast");el.textContent=t;el.className="on "+(cls||"");clearTimeout(el._t);el._t=setTimeout(function(){el.className="";},3000);}
function popClear(){$("cbList").innerHTML="";$("cb").classList.remove("on");$("bank").className="";$("pop").className="";$("toast").className="";hk={};$("tags").innerHTML="";tagEl={};MM=null;}
function sheetHTML(){
  var g=G.g,mi=myPi(),rk=g.rk||liveRank(),md=g.md;
  return '<div class="sheetwrap"><table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>도착</th><th>기술 점수</th>'+(md===0?'<th>순위 점수</th><th>합계</th>':"")+'</tr></thead><tbody>'+rk.ord.map(function(i){
    var p=g.P[i],m=i===mi&&my&&my.R,sc=m&&!g.over?my.R.sc:p.sc,fin=m&&!g.over?my.R.fin:p.fin;
    return '<tr'+(i===mi?' class="me"':'')+'><td class="num">'+rk.rk[i]+'</td><td class="nm"><span style="color:'+SEATC[i%8]+'">●</span> '+dnm(p.name,p.id,1)+(p.bot?' <small class="dim">봇</small>':"")+'</td><td class="num">'+(fin?rk.by[i]+"번째 · "+tfmt(fin):p.out?"나감":g.over?"못 들어옴":"달리는 중")+'</td><td class="'+(md===2?"big":"num")+'">'+fmt(sc)+'</td>'+(md===0?'<td class="num">'+(fin?"+"+fmt(BD.PLACE[rk.by[i]-1]||0):"-")+'</td><td class="big">'+fmt(rk.tot[i])+'</td>':"")+'</tr>';
  }).join("")+'</tbody></table></div><p class="dim" style="margin-top:6px">'+MDD[md]+'</p>';
}
function openSheet(final){
  sheetOpen=true;
  var g=G.g,rk=g.rk||liveRank(),w=g.P.filter(function(p,i){return rk.rk[i]===1;}).map(function(p){return p.name;}),R=my&&my.R,x="";
  $("mTitle").textContent=final?(g.P.length>1?"결과 · 1등 "+w.join(", "):"결과"):"지금 순위";
  if(final&&R&&R.fin){x='<p class="dim" style="margin-top:6px">내 기록: 기술 '+R.st.tr+'번 · 가장 큰 콤보 '+fmt(R.st.combo)+'점 · 완벽 착지 '+R.st.perf+'번 · 넘어짐 '+R.st.cr+'번'+(R.lost?' · 감점 '+fmt(R.lost)+'점':'')+'</p>'+(my.newBest?'<p class="good">이 산의 내 최고 기록을 새로 썼어요!</p>':"");}
  $("mBody").innerHTML=sheetHTML()+x;
  var b="";
  if(final){
    b+=G.host===me?'<button class="btn pri" id="mAgain">'+(G.solo?"다시 달리기":"한 판 더")+'</button>':'<p class="dim" style="flex:1 1 100%">방장이 다시 시작하기를 기다리는 중입니다.</p>';
    b+='<button class="btn ghost" id="mLeave">나가기</button><button class="btn ghost" id="mClose">판 보기</button>';
  }else b='<button class="btn" id="mClose">닫기</button>';
  $("mBtns").innerHTML=b;$("modal").hidden=false;
}
/* 기술 배치표 */
function trickSheet(){var UL=showUl(),WN=Object.keys(jget("bd-win",{})).length;
  sheetOpen=false;var K=COARSE?["그랩 ↖","그랩 ↑","그랩 ↗","그랩 ↙","그랩 ↓","그랩 ↘"]:["Q","W","E","A","S","D"],a=BDR.CH[mine.ch];
  $("mTitle").textContent="기술 배치표";
  $("mBody").innerHTML='<div class="sheetwrap"><table class="sheet tk"><thead><tr><th>단추</th><th>기술</th><th>점수</th></tr></thead><tbody>'+
    BD.GRAB.slice(1).map(function(g,i){return '<tr><td><kbd>'+K[i]+'</kbd></td><td class="nm">'+g.n+'<br><small class="dim">'+g.d+'</small></td><td class="num">'+g.p+' + 초당 '+g.v+'</td></tr>';}).join("")+
    '<tr><td><kbd>'+(COARSE?"막대 ← →":"← →")+'</kbd></td><td class="nm">회전 180° · 360° · 540° …<br><small class="dim">공중에서 누르는 동안 돌아요. 떼면 가까운 착지 방향으로 맞춰져요</small></td><td class="num">95 · 260 · 495 · 800</td></tr>'+
    '<tr><td><kbd>'+(COARSE?"막대 ↑ ↓":"↑ ↓")+'</kbd></td><td class="nm">프런트플립 · 백플립<br><small class="dim">한 바퀴를 다 돌아야 해요. 덜 돌고 착지하면 넘어져요</small></td><td class="num">350 · 두 바퀴 900 · 세 바퀴 1,800</td></tr>'+
    '<tr><td><kbd>'+(COARSE?"특기":"F")+'</kbd></td><td class="nm">특기: '+a.sp+' <small class="dim">('+a.k+' '+a.n+')</small><br><small class="dim">부스터 60을 써요. 1.15초 동안 끝내야 하니 높이 떴을 때만</small></td><td class="num">1,200</td></tr>'+
    BD.COMBO.slice(1).map(function(c,i){var op=cqOpen(i+1);return '<tr><td><kbd>'+(COARSE?"조합":"C")+'</kbd> '+cqArrows(c.q)+'</td><td class="nm">'+c.n+' <small class="dim">('+c.t+'초)</small><br><small class="dim">'+(op?c.d:'🔒 코스 '+c.need+'곳에서 1등 하면 열려요 (지금 '+WN+'곳)')+'</small></td><td class="num">'+c.p.toLocaleString()+'</td></tr>';}).join("")+
    '<tr><td>타기</td><td class="nm">레일 · 난간 · 통나무 · 줄<br><small class="dim">위로 뛰어올라 닿으면 타요. 타는 동안 ← → 로 돌 수 있어요</small></td><td class="num">60 + 초당 100~170</td></tr>'+
    '</tbody></table></div><p class="dim" style="margin-top:6px">기술은 모아 두었다가 착지 뒤 1.5초를 버티면 확정돼요. 서로 다른 기술을 이으면 종류마다 ×0.25씩 곱(최대 ×5). 같은 기술을 되풀이하면 점수가 줄어요. 완벽한 착지 +20%, 흔들린 착지 절반. 조합 기술은 한 번의 점프에 종류마다 한 번씩 쓸 수 있고, 끝나기 전에 착지하면 넘어져요.'+(COARSE?' 조합 기술은 조합 단추를 누른 채 표의 화살표 순서대로 긋고 손을 떼면 나와요. 점프를 모으는 동안 미리 그어 둘 수 있어요.':' 조합 기술은 C(또는 V)를 누른 채 표의 방향키를 순서대로 누르고 C를 떼면 나와요. 점프를 모으는 동안 미리 입력할 수 있어요.')+' 순서가 틀리면 기술만 안 나오고 감점은 없어요. 🔒 표시 기술은 코스에서 1등을 할수록 하나씩 열려요. 그랩을 잡은 채 착지하거나 덜 돌고 착지하면 넘어지고 250점 감점. 기술을 쓸 때마다 부스터가 차요.</p>';
  $("mBtns").innerHTML='<button class="btn" id="mClose">닫기</button>';$("modal").hidden=false;
}

/* ───── 맵 고르기 · 캐릭터 고르기 화면 ───── */
var PK=null;
var FEAT={pine:["깃발 슬라롬","무지개 레일","새들만 아는 길","반원통","강 건너뛰기"],glacier:["미끄러운 얼음길","크레바스","고래 등뼈 타기","얼음 동굴과 고드름","얼음벽 깨기 지름길"],town:["기와 지붕 타기","큰 북 점프","구르는 눈덩이","등 고리 통과","지붕 샛길"],storm:["눈사태 탈출","옆바람","출렁다리","눈처마 낙하","벼랑 샛길"],onsen:["간헐천 솟구침","온천 물수제비","육각 기둥 바위","대나무 물길","간헐천 지름길"]};
function mapCard(th){var sel=MP.D[PK.sel],on=sel.th===th,id=on?PK.sel:th,d=MP.D[id],b=jget("bd-best",{})[id],fr=PK.from==="room";
  return '<div class="mpC'+(on?" on":"")+(!fr&&!isOpen(th)?" lock":"")+'" data-th="'+th+'" role="button" tabindex="0"><i class="mpI" style="background-image:url(../assets/board/map/'+th+'.webp'+AV+'),linear-gradient(160deg,'+MPG[th]+')"></i><b>'+d.n+'</b><span class="dim">'+d.sub+'</span>'+
    '<span class="lvR">'+[1,2,3].map(function(l){var c=cid(th,l),op=fr||isOpen(c);return '<button class="lvB'+(c===PK.sel?" on":"")+(op?"":" lock")+'" data-map="'+c+'">'+(op?"":"🔒 ")+MP.LVN[l]+'</button>';}).join("")+'</span>'+
    '<span class="st">난이도 '+"★".repeat(d.d)+"☆".repeat(5-d.d)+' · '+(d.len/1000).toFixed(1)+'km</span><span class="ft">'+(d.ft||FEAT[th]).join(" · ")+'</span>'+(b?'<small>내 최고 '+fmt(b.sc)+'점 · '+tfmt(b.t)+'</small>':'<small>아직 기록 없음</small>')+'</div>';}
function pickLock(){return PK&&PK.kind==="map"&&PK.from!=="room"&&!isOpen(PK.sel);}
function podShow(){   /* 시상식: 순위대로 단상에. 같은 등수가 둘이면 옆으로 살짝 비켜 세움 */
  var g=G.g,rk=g.rk,mi=myPi(),seen={};if(!rk)return;$("modal").hidden=true;
  BDV.podium(g.P.map(function(p,i){var r=p.fin?rk.rk[i]:Math.max(4,rk.rk[i]),d=seen[r]||0;seen[r]=d+1;return {ch:p.lk.ch,o:p.lk,vm:p.lk.win||"cheer",rk:r,dup:d,fin:!!p.fin,name:p.name,me:i===mi};}));
  $("play").classList.add("pod");
}
function winCheck(){   /* 둘 이상이 탄 판에서 1등으로 도착하면 다음 코스가 열림 */
  var mi=myPi(),g=G&&G.g;if(!g||mi<0||!g.rk||g.P.length<2||!g.P[mi].fin||g.rk.rk[mi]!==1)return;
  var ul0=showUl(),nw=winSave(g.map),ul1=showUl()&~ul0;if(ul1)setTimeout(function(){toast("새 기술이 열렸어요: "+BD.COMBO.filter(function(c,i){return c&&c.need&&(ul1>>(i-13)&1);}).map(function(c){return c.n;}).join(", ")+" (기술표에서 확인)","good");},nw.length?6200:2600);if(nw.length)setTimeout(function(){toast("새 코스가 열렸어요: "+nw.map(cnm).join(", "),"good");},2600);
}
var MPG={pine:"#6db6ee,#f7faff 70%",glacier:"#1f7fc0,#cdeef6 70%",town:"#0a1440,#5868a6 80%",storm:"#5d6e85,#dfe5ee 70%",onsen:"#4a3a86,#ffc58a 75%"},AV="?v=1224-bd73-live";
function openPick(kind,done,sel){
  PK={kind:kind,done:done,sel:sel,from:G?"room":"home"};show("pickS");paintPick();
  if(kind==="ch")BDV.look({ch:PK.sel,o:mine,gr:0});else BDV.demo();
}
function paintPick(){
  if(!PK)return;var m=PK.kind==="map";$("pkT").textContent=m?"어느 산을 탈까요?":"누구와 탈까요?";$("pickS").className=m?"map":"ch";
  if(m){$("pkList").innerHTML=MP.LIST.map(mapCard).join("");var lk=pickLock();$("pkInfo").innerHTML=lk?'<b>🔒 '+cnm(PK.sel)+'</b><span>'+cnm(needOf(PK.sel))+' 코스를 1등으로 완주하면 열려요.</span><span class="dim">봇이나 친구가 한 명 이상 함께 탄 판이어야 해요. 같이 하기 방에서는 모든 코스가 열려 있어요.</span>':"";wantMap(PK.sel);}
  else{$("pkList").innerHTML=CHK.map(function(k){var a=BDR.CH[k];return '<button class="chC'+(k===PK.sel?" on":"")+'" data-ch="'+k+'"><i style="background:'+a.c+'"></i><b>'+a.n+'</b><span class="dim">'+a.k+'</span></button>';}).join("");
    var a=BDR.CH[PK.sel];$("pkInfo").innerHTML='<b>'+a.k+' '+a.n+'</b><span>'+a.d+'</span><span class="sp">특기 · '+a.sp+'</span><span class="dim">누구를 골라도 속도와 점수는 같아요. 모습과 특기 몸짓만 달라요.</span>';}
  $("pkOk").textContent=PK.done.label||"고르기";$("pkOk").disabled=pickLock();
}
function closePick(silent){if(!PK)return;var from=PK.from;PK=null;$("pickS").hidden=true;if(silent)return;BDV.demo();if(G)paint();else show("home");}
function soloFlow(){   /* 혼자 하기: 맵 → 캐릭터 → 출발 */
  openPick("map",{label:"이 산으로 · 다음",f:function(id){solo.map=id;store("bd-solo",JSON.stringify(solo));
    openPick("ch",{label:"출발!",f:function(ch){setChar(ch);PK=null;$("pickS").hidden=true;startSolo();}},mine.ch);}},solo.map);
}
function setChar(ch){mine.ch=ch;mine=okLook(mine);store("bd-look",JSON.stringify(mine));sendMe();}

/* ───── 서버: 끝까지 내려간 판을 한 줄씩(_sql/board/g3-31). 로그인했을 때만, 친구 링크·?nodb 는 남기지 않음 ───── */
var SRVOFF=NODB||!!window.G3PVFRIEND,sendQ=[],sending=false;
function rpc(n,a){return N.sb().then(function(c){return c.rpc(n,a);}).then(function(r){if(r.error)throw r.error;return r.data;});}
function srvSave(R){
  if(SRVOFF||!acct||!G||!G.g||!R.fin)return;var P=G.g.P,pl=1,i;for(i=0;i<P.length;i++)if(i!==my.seat&&P[i].fin)pl++;
  sendQ.push({p_key:"bd-"+Date.now().toString(36)+"-"+Math.floor(Math.random()*1e9).toString(36),p_map:G.g.map,p_md:G.g.md|0,p_n:P.length,p_place:Math.min(pl,P.length),p_sc:Math.min(200000,Math.max(0,Math.round(R.sc))),p_ms:Math.round(R.fin*1000),
    p_st:{tr:R.st.tr|0,cr:R.st.cr|0,pf:R.st.perf|0,wire:R.st.wire|0,sp:R.st.sp|0,spin:R.st.spin|0}});pump();
}
function pump(k){
  if(sending&&!k||!sendQ.length)return;sending=true;k=k||0;
  function next(){sendQ.shift();sending=false;pump();}
  rpc("g3bd_add",sendQ[0]).then(function(){
    next();
    return rpc("g3bd_claim",{}).then(function(x){if(x&&x.length)say("업적 달성: "+x.map(function(y){return y.name+" (+"+y.points+"P)";}).join(", "));},function(){})
      .then(function(){return rpc("g3_claim_items",{});}).then(null,function(){})
      .then(function(){return rpc("claim_level_rewards",{});}).then(function(l){if(l&&l.length)say("레벨 보상: "+l.map(function(x){return x.name;}).join(", "));},function(){});
  },function(e){if(k<2&&/too fast/.test(String(e&&e.message||e)))setTimeout(function(){pump(k+1);},31000);else next();});
}
/* ───── 기록 창: 순위(산·기간) · 내 전적 · 업적 · 이 기기 ───── */
var recTab="best",recPer="week",recMap="pine",recLv=1,PERN={day:"오늘",week:"이번 주",month:"이번 달",all:"전체"};
function rkn(r){var D=window.G3DECO;return D&&r.user_id?D.nameHTML(r.name,r.user_id):esc(r.name);}
function dprep(a){return window.G3DECO&&window.G3DECO.prep&&Array.isArray(a)?window.G3DECO.prep(a.map(function(r){return r.user_id;})).then(function(){return a;}):a;}
function recOpen(){
  function tabs(id,at,o,cur,hide){return '<div class="seg" id="'+id+'" style="margin-top:6px;flex-wrap:wrap"'+(hide?" hidden":"")+'>'+o.map(function(t){return '<button '+at+'="'+t[0]+'"'+(cur===t[0]?' class="on"':"")+'>'+t[1]+'</button>';}).join("")+'</div>';}
  sheetOpen=false;$("mTitle").textContent="털뭉치 보더즈 기록";
  $("mBody").innerHTML=tabs("recTabs","data-tab",[["best","순위"],["hist","내 전적"],["ach","업적"],["dev","이 기기"]],recTab)+tabs("recMap","data-rmap",MP.LIST.map(function(id){return [id,MP.D[id].n];}),recMap,recTab!=="best")+tabs("recLv","data-rlv",[1,2,3].map(function(l){return [l,MP.LVN[l]];}),recLv,recTab!=="best")+tabs("recPer","data-per",Object.keys(PERN).map(function(k){return [k,PERN[k]];}),recPer,recTab!=="best")+'<div id="recBox" class="sheetwrap" style="margin-top:8px;min-height:120px"><p class="dim">불러오는 중…</p></div>';
  $("mBtns").innerHTML='<button class="btn" id="mClose">닫기</button>';$("modal").hidden=false;
  var tab=recTab,per=recPer,mp=cid(recMap,recLv),box=$("recBox");
  function put(h){if($("recBox")===box)box.innerHTML=h;}
  function none(x){put('<p class="dim">'+x+'</p>');}
  function fail(){none("기록을 불러오지 못했습니다. (인터넷 문제일 수 있어요)");}
  if(tab==="dev"){var b=jget("bd-best",{});
    return put('<table class="sheet"><thead><tr><th>산</th><th>내 최고 기술 점수</th><th>가장 빠른 도착</th></tr></thead><tbody>'+MP.ALL.filter(function(id){return MP.D[id].lv===1||b[id];}).map(function(id){var o=b[id];return '<tr><td class="nm">'+cnm(id)+'</td><td class="big">'+(o&&o.sc?fmt(o.sc):"-")+'</td><td class="num">'+(o&&o.t?tfmt(o.t):"-")+'</td></tr>';}).join("")+'</tbody></table><p class="dim" style="margin-top:8px">이 기기에 남은 기록이에요. 로그인하고 끝까지 내려가면 순위·전적·업적에 남아요.</p>');}
  if(SRVOFF)return none("서버를 쓰지 않는 시험 주소입니다.");
  if(tab==="hist"&&!acct)return none("로그인하면 내 전적이 남습니다.");
  if(tab==="best")rpc("g3bd_best_board",{p_period:per,p_map:mp}).then(dprep).then(function(a){
    if(!a||!a.length)return none("아직 기록이 없습니다. 로그인하고 끝까지 내려가면 순위에 들어가요.");
    put('<table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>최고 기술 점수</th><th>가장 빠른 도착</th><th>판</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':"")+'><td class="num">'+(i+1)+'</td><td class="nm">'+rkn(r)+'</td><td class="big">'+fmt(+r.best)+'</td><td class="num">'+tfmt(+r.best_ms/1000)+'</td><td class="num">'+r.games+'</td></tr>';}).join("")+'</tbody></table><p class="dim" style="margin-top:8px">기술 점수가 높은 순이에요. 같으면 빨리 도착한 사람이 앞이에요.</p>');
  },fail);
  else if(tab==="ach")N.sb().then(function(c){return Promise.all([c.from("achievements").select("id,name,descr,hidden,points,sort").eq("game","board").order("sort"),acct?c.from("user_achievements").select("ach_id").eq("user_id",acct.uid):Promise.resolve({data:[]})]);}).then(function(r){
    if(r[0].error)return fail();var a=r[0].data||[],got={};(r[1].data||[]).forEach(function(x){got[x.ach_id]=1;});
    if(!a.length)return none("업적이 아직 준비 중입니다.");
    put((acct?"":'<p class="dim">로그인하면 업적을 받을 수 있습니다.</p>')+'<table class="sheet"><tbody>'+a.map(function(x){var hide=x.hidden&&!got[x.id];
      return '<tr'+(got[x.id]?' class="me"':"")+'><td>'+(got[x.id]?"✔":"")+'</td><td class="nm" style="max-width:none;white-space:normal">'+esc(hide?"숨은 업적":x.name)+'<br><small class="dim" style="font-weight:400">'+esc(hide?"해내면 알 수 있어요":x.descr)+'</small></td><td class="num">'+x.points+'P</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else rpc("g3_my_history",{p_game:"board",p_limit:30}).then(function(a){
    if(!a||!a.length)return none("아직 끝까지 내려간 기록이 없습니다.");
    put('<table class="sheet"><thead><tr><th>날짜</th><th>산</th><th>기술 점수</th><th>시간</th><th>도착</th></tr></thead><tbody>'+a.map(function(r){var d=new Date(r.at),s=r.stat||{};
      return '<tr'+(+s.pb?' class="me"':"")+'><td class="num">'+(d.getMonth()+1)+"/"+d.getDate()+'</td><td class="nm">'+(MP.D[r.mode]?cnm(r.mode):"-")+'</td><td class="big">'+fmt(+r.score||0)+'</td><td class="num">'+tfmt((+s.ms||0)/1000)+'</td><td class="num">'+(+s.n>1?(+s.pl||1)+"/"+s.n:"혼자")+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
}
/* ───── 상점(의상 bdsuit · 모자 bdhat · 보드 bddeck, 겉모습만). 품목은 서버 items, 포인트로 사고 g3_equip 에 장착. 기본 묶음은 누구나 ───── */
var TBL={suit:BDR.SUIT,hat:BDR.HAT,deck:BDR.DECK,win:BDR.WIN};
var CAT={win:{kind:"bdwin",list:Object.keys(BDR.WIN).map(function(k){return [k,BDR.WIN[k][0]];})},suit:{kind:"bdsuit",list:Object.keys(BDR.SUIT).map(function(k){return [k,BDR.SUIT[k][0]];})},hat:{kind:"bdhat",list:Object.keys(BDR.HAT).map(function(k){return [k,BDR.HAT[k][0]];})},deck:{kind:"bddeck",list:Object.keys(BDR.DECK).map(function(k){return [k,BDR.DECK[k][0]];})}};
var FREE={suit:{classic:1,mint:1},hat:{none:1,goggle:1,beanie:1},deck:{classic:1,wave:1},win:{cheer:1,pump:1}},SLOTT={bdsuit:"suit",bdhat:"hat",bddeck:"deck",bdwin:"win"},ACHN={bd_maps:"업적 ‘다섯 산 정복’",bd_win10:"업적 ‘결승선 단골’",bd_pf100:"업적 ‘착지의 달인’"};
if(S3T)Object.keys(BDR.SUIT3).forEach(function(k){FREE.suit[k]=1;});if(S3T&&BDR.HAT3)Object.keys(BDR.HAT3).forEach(function(k){FREE.hat[k]=1;});
var SHOP={tab:"suit",sel:{},by:{},owned:{},bal:null,busy:false,arm:null,got:0};
function swatch(t,k){if(t==="suit"){var s=BDR.SUIT[k],s2=BDR.SUIT2&&BDR.SUIT2[k];if(s2)return "linear-gradient(180deg,"+s2[0]+" 0 40%,"+s2[1]+" 40% 55%,"+s2[4]+" 55%)";return "linear-gradient(180deg,"+s[1]+" 0 55%,"+s[4]+" 55%)";}if(t==="win")return "radial-gradient(circle at 50% 35%,#fff 0 18%,"+BDR.WIN[k][1]+" 19%)";if(t==="hat")return k==="none"?"repeating-linear-gradient(45deg,#334 0 4px,#445 4px 8px)":BDR.HAT[k][1];var d=BDR.DECK[k];return "linear-gradient(90deg,"+d[1]+" 0 50%,"+d[2]+" 50% 75%,"+d[3]+" 75%)";}
/* 계정에 장착해 둔 것을 내 모습에 맞춤(다른 기기에서 산 것도 보이게). 사지 않은 것이 이 기기에 남아 있으면 기본으로 */
function lookSync(){if(SRVOFF||!acct)return Promise.resolve();
  return rpc("g3_looks",{ids:[acct.uid]}).then(function(rows){var got={},t;(rows||[]).forEach(function(r){var t=SLOTT[r.slot],k=r.data&&r.data.k;if(t&&TBL[t][k])got[t]=k;});
    for(t in CAT){if(got[t])mine[t]=got[t];else if(!FREE[t][mine[t]])mine[t]=t==="hat"?"goggle":t==="win"?"cheer":"classic";}
    mine=okLook(mine);store("bd-look",JSON.stringify(mine));sendMe();},function(){});}
function shopLoad(){
  if(SRVOFF)return Promise.resolve();
  return N.sb().then(function(c){return Promise.all([c.from("items").select("id,kind,name,price,data").in("kind",["bdsuit","bdhat","bddeck","bdwin"]),
      acct?rpc("g3_claim_items",{}).then(null,function(){}).then(function(){return rpc("claim_level_rewards",{}).then(null,function(){});}).then(function(){return Promise.all([c.from("owned").select("item_id").eq("user_id",acct.uid),rpc("my_points",{}).then(null,function(){return null;})]);}):null]);})
  .then(function(r){SHOP.got=1;SHOP.by={};((r[0]&&r[0].data)||[]).forEach(function(it){var t=SLOTT[it.kind],k=it.data&&it.data.k;if(t&&TBL[t][k])SHOP.by[t+":"+k]=it;});
    if(r[1]){SHOP.owned={};((r[1][0]&&r[1][0].data)||[]).forEach(function(o){SHOP.owned[o.item_id]=true;});var pt=r[1][1];SHOP.bal=pt&&typeof pt.balance==="number"?pt.balance:null;}},function(){SHOP.got=1;});
}
function shopState(t,k){
  var eq=mine[t]===k,it=SHOP.by[t+":"+k];
  if(FREE[t][k])return {st:eq?"eq":"own",txt:eq?"장착 중":"기본",free:true};
  if(!it)return {st:"none",txt:SRVOFF?"시험 주소":SHOP.got?"준비 중":"불러오는 중"};
  if(SHOP.owned[it.id])return {st:eq?"eq":"own",txt:eq?"장착 중":"가진 것",it:it};
  var d=it.data||{};
  if(d.ach)return {st:"rew",txt:ACHN[d.ach]||"업적 보상",it:it};
  if(d.lv)return {st:"rew",txt:"레벨 "+d.lv+" 보상",it:it};
  return {st:"buy",txt:it.price+"P",it:it};
}
function lookPaint(){
  Array.prototype.forEach.call($("lkTabs").children,function(b){b.classList.toggle("on",b.dataset.t===SHOP.tab);});
  var t=SHOP.tab,sel=SHOP.sel[t],b=$("lkAct"),s=shopState(t,sel),ls=$("lkList"),sx=ls.scrollLeft;
  ls.innerHTML=CAT[t].list.map(function(it){var q=shopState(t,it[0]);return '<button data-k="'+it[0]+'" class="'+(sel===it[0]?"on ":"")+"s-"+q.st+'"><i style="background:'+swatch(t,it[0])+'"></i><span>'+it[1]+'</span><small>'+q.txt+'</small></button>';}).join("");ls.scrollLeft=sx;
  $("lkBal").textContent=SRVOFF?"시험 주소 · 입혀 보기만":!acct?"로그인하면 사고 장착할 수 있어요":SHOP.bal==null?"":"내 포인트 "+SHOP.bal.toLocaleString()+"P";
  var short=s.st==="buy"&&SHOP.bal!=null&&SHOP.bal<s.it.price,can=!SHOP.busy&&(s.free||acct&&!SRVOFF);b.hidden=false;
  b.textContent=s.st==="eq"?"장착 중":s.st==="own"?"장착":s.st!=="buy"?s.txt:!acct?"로그인하면 살 수 있어요":short?"포인트 부족 ("+s.it.price+"P)":SHOP.arm===s.it.id?"한 번 더 누르면 삽니다":"사기 "+s.it.price+"P";
  b.disabled=!can||short||(s.st!=="own"&&s.st!=="buy");
  BDV.look({ch:mine.ch,o:okLook(Object.assign({},mine,SHOP.sel)),gr:0,win:t==="win"?sel:""});
}
function lookAct(){
  var t=SHOP.tab,k=SHOP.sel[t],s=shopState(t,k),p;if(SHOP.busy)return;
  function wear(){mine[t]=k;store("bd-look",JSON.stringify(mine));sendMe();SND.sfx("click");}
  if(s.st==="own"&&(SRVOFF||!acct)){if(s.free){wear();lookPaint();}return;}
  if(SRVOFF||!acct)return;
  if(s.st==="buy"){
    if(SHOP.arm!==s.it.id){SHOP.arm=s.it.id;lookPaint();return;}
    p=rpc("buy_item",{item:s.it.id}).then(function(){SHOP.owned[s.it.id]=true;SND.sfx("bdbank");return rpc("my_points",{});}).then(function(pt){if(pt&&typeof pt.balance==="number")SHOP.bal=pt.balance;},function(e){say("사지 못했습니다. "+(e&&e.message||""));});
  }else if(s.st==="own")p=rpc("g3_equip_set",{p_slot:CAT[t].kind,p_item:s.free?null:s.it.id}).then(wear,function(e){say("장착하지 못했습니다. "+(e&&e.message||""));});
  else return;
  SHOP.busy=true;SHOP.arm=null;lookPaint();p.then(function(){SHOP.busy=false;if(!$("look").hidden)lookPaint();});
}
function lookOpen(){if(locked())return;SHOP.sel={suit:mine.suit,hat:mine.hat,deck:mine.deck,win:mine.win};SHOP.arm=null;show("look");lookPaint();shopLoad().then(function(){if(!$("look").hidden)lookPaint();});}
function lookClose(){BDV.demo();show("home");}

/* ───── 버튼·입력 ───── */
function sndLabel(){var t=SND.label();$("bSnd").textContent=t;$("bSnd0").textContent=t;}
function on(id,ev,f){$(id).addEventListener(ev,f);}
function paintSolo(){[["sM","md"],["sN","n"],["sLv","lv"]].forEach(function(a){var s=$(a[0]);if(s)Array.prototype.forEach.call(s.children,function(b){b.classList.toggle("on",+b.dataset.v===solo[a[1]]);});});var w=$("sLvW");if(w)w.hidden=!solo.n;if($("sMd"))$("sMd").textContent=MDD[solo.md];}
on("bSolo","click",function(){
  if(locked()) return;
  sheetOpen=false;$("mTitle").textContent="혼자 하기";
  $("mBody").innerHTML='<h2>대결 방식</h2><div class="seg" id="sM">'+MDN.map(function(n,i){return '<button data-v="'+i+'">'+n+'</button>';}).join("")+'</div><p class="dim" id="sMd"></p>'+
    '<h2>봇 수</h2><div class="seg" id="sN">'+[0,1,3,5,7].map(function(n){return '<button data-v="'+n+'">'+(n?n+"명":"혼자")+'</button>';}).join("")+'</div>'+
    '<div id="sLvW"><h2>봇 수준</h2><div class="seg" id="sLv">'+[1,2,3].map(function(l){return '<button data-v="'+l+'">'+LVN[l]+'</button>';}).join("")+'</div></div>';
  paintSolo();
  $("mBtns").innerHTML='<button class="btn pri" id="mSolo">산 고르러 가기</button><button class="btn ghost" id="mClose">닫기</button>';$("modal").hidden=false;
});
on("bMake","click",startRoom);
on("bJoin","click",function(){joinRoom($("code").value);});
on("rooms","click",function(e){var b=e.target.closest("[data-code]");if(b){if(b.dataset.w==="1")N.wantWatch=1;joinRoom(b.dataset.code);}});
on("bLeave","click",leave);
on("bQuit","click",function(){if(G&&G.phase==="play"&&my&&my.R&&!my.R.fin&&!confirm("경기를 그만두고 나갈까요?"))return;leave();});
on("bStart","click",hostStart);
on("bBot","click",function(){room.act({t:"bot+"});});
on("rPlayers","click",function(e){var b=e.target.closest("[data-del]");if(b)room.act({t:"bot-",id:b.dataset.del});});
on("rPlayers","change",function(e){var s=e.target.closest("[data-bot]");if(s)room.act({t:"botlv",id:s.dataset.bot,lv:+s.value});});
on("oPub","change",function(e){room.act({t:"opts",pub:e.target.checked});});
on("oMode","click",function(e){var b=e.target.closest("[data-v]");if(b&&room&&G&&G.host===me)room.act({t:"opts",md:+b.dataset.v});});
on("bMap","click",function(){if(!G||!myIn())return;openPick("map",{label:"이 산에 투표",f:function(id){room.act({t:"vote",map:id});closePick();}},myVote()||tally(G).lead);});
on("bChar","click",function(){openPick("ch",{label:"이 보더로",f:function(ch){setChar(ch);closePick();}},mine.ch);});
on("bChar0","click",function(){openPick("ch",{label:"이 보더로",f:function(ch){setChar(ch);closePick();}},mine.ch);});
on("pkList","click",function(e){var b=e.target.closest("[data-map],[data-ch],[data-th]");if(!b||!PK)return;if(b.dataset.th){var th=b.dataset.th,l=MP.D[PK.sel].lv;if(MP.D[PK.sel].th===th)return;while(l>1&&PK.from!=="room"&&!isOpen(cid(th,l)))l--;PK.sel=cid(th,l);}else PK.sel=b.dataset.map||b.dataset.ch;SND.sfx("click");paintPick();if(PK.kind==="ch")BDV.look({ch:PK.sel,o:mine,gr:0});});
on("pkOk","click",function(){if(PK&&!pickLock())PK.done.f(PK.sel);});
on("pkBack","click",function(){closePick();});
on("bCopy","click",function(){
  var u=location.origin+location.pathname+location.search+"#"+G.code;
  if(navigator.clipboard) navigator.clipboard.writeText(u).then(function(){say("초대 링크를 복사했습니다.");},function(){say(u);}); else say(u);
});
on("bRec","click",recOpen);
on("bLook","click",lookOpen);
on("lkBack","click",lookClose);
on("lkAct","click",lookAct);
on("mBody","click",function(e){var b=e.target.closest("[data-tab],[data-per],[data-rmap],[data-rlv]");if(!b)return;if(b.dataset.tab)recTab=b.dataset.tab;else if(b.dataset.per)recPer=b.dataset.per;else if(b.dataset.rlv)recLv=+b.dataset.rlv;else recMap=b.dataset.rmap;SND.sfx("click");recOpen();});
$("lkTabs").addEventListener("click",function(e){var b=e.target.closest("button");if(b){SHOP.tab=b.dataset.t;SHOP.arm=null;lookPaint();}});
$("lkList").addEventListener("click",function(e){var b=e.target.closest("button");if(b){SHOP.sel[SHOP.tab]=b.dataset.k;SHOP.arm=null;lookPaint();}});
on("mBody","click",function(e){
  var s=e.target.closest("#sM [data-v],#sN [data-v],#sLv [data-v]");
  if(s){var k={sM:"md",sN:"n",sLv:"lv"}[s.parentNode.id];solo[k]=+s.dataset.v;store("bd-solo",JSON.stringify(solo));paintSolo();}
});
on("bSheet","click",function(){if(G&&G.g)openSheet(G.phase==="over");});
on("bTricks","click",trickSheet);on("bTricks0","click",trickSheet);
on("mBtns","click",function(e){
  var id=e.target.id;
  if(id==="mClose"){sheetOpen=false;$("modal").hidden=true;}
  else if(id==="mAgain"){room.act({t:"again"});if(G&&G.solo)setTimeout(function(){if(G&&G.phase==="lobby")hostStart();},50);}
  else if(id==="mLeave"){leave();}
  else if(id==="mSolo"){$("modal").hidden=true;soloFlow();}
});
function sndNext(){SND.setMode(SND.mode()+1);sndLabel();SND.sfx("click");}
on("bSnd","click",sndNext);on("bSnd0","click",sndNext);
on("nick","change",function(){store("g3-name",myName());});
/* 키보드 */
var USE={ArrowLeft:1,ArrowRight:1,ArrowUp:1,ArrowDown:1,Space:1,ShiftLeft:1,ShiftRight:1,KeyQ:1,KeyW:1,KeyE:1,KeyA:1,KeyS:1,KeyD:1,KeyF:1,KeyR:1,KeyC:1,KeyV:1};
window.addEventListener("keydown",function(e){
  if($("play").hidden||!$("modal").hidden||e.target.closest&&e.target.closest("input,textarea"))return;
  if(e.code==="Tab"){e.preventDefault();trickSheet();return;}
  if(USE[e.code]){if(!e.repeat){if(e.code==="KeyC"||e.code==="KeyV"){if(!CQ.on)cqStart(1);}else if(CQ.on&&CQ.kb&&ADIR[e.code])cqPush(ADIR[e.code]);}KEY[e.code]=1;e.preventDefault();}
});
var ADIR={ArrowUp:"U",ArrowDown:"D",ArrowLeft:"L",ArrowRight:"R"};
window.addEventListener("keyup",function(e){if(USE[e.code])KEY[e.code]=0;if((e.code==="KeyC"||e.code==="KeyV")&&!KEY.KeyC&&!KEY.KeyV&&CQ.kb)cqEnd();});
function drop(){CQ.on=0;KEY={};TCH.st=TCH.up=TCH.jmp=TCH.bst=TCH.gr=TCH.sp=TCH.rst=0;$("stkK").style.transform="";}
window.addEventListener("blur",drop);document.addEventListener("visibilitychange",function(){if(document.hidden){drop();acc=0;}});
/* 눈덩이(숨은 요소): 멈췄을 때 화면을 누르면 뭉치기 단추, 오른쪽 단추를 누르고 있으면 길이 보이고 왼쪽 단추로 던짐. 터치는 던지기 단추를 누른 채 끌어 겨누고 떼면 던짐 */
(function(){
  var tap=$("tap");
  function aimAt(x,y){sb.yaw=Math.max(-.9,Math.min(.9,(x/innerWidth-.5)*1.7));sb.pit=Math.max(-.25,Math.min(.9,(1-y/innerHeight)*1.2-.35));}
  tap.addEventListener("pointerdown",function(e){if(e.pointerType==="mouse"){if(e.button===2){if(sb.have){sb.aim=1;aimAt(e.clientX,e.clientY);}return;}if(e.button!==0)return;if(sb.aim&&sb.have){sbThrow();return;}}sbAsk();});
  tap.addEventListener("pointermove",function(e){if(sb.aim&&e.pointerType==="mouse")aimAt(e.clientX,e.clientY);});
  window.addEventListener("pointerup",function(e){if(e.pointerType==="mouse"&&e.button===2)sb.aim=0;});
  on("bSnow","click",sbMake);
  var ts=$("tSnow"),id=null,x0=0,y0=0;
  ts.addEventListener("pointerdown",function(e){if(!sb.have)return;id=e.pointerId;x0=e.clientX;y0=e.clientY;sb.aim=1;sb.yaw=0;sb.pit=.2;try{ts.setPointerCapture(id);}catch(_){}e.preventDefault();});
  ts.addEventListener("pointermove",function(e){if(e.pointerId!==id)return;sb.yaw=Math.max(-.9,Math.min(.9,(e.clientX-x0)/110));sb.pit=Math.max(-.25,Math.min(.9,.2-(e.clientY-y0)/150));});
  ts.addEventListener("pointerup",function(e){if(e.pointerId!==id)return;id=null;sbThrow();});
  ts.addEventListener("pointercancel",function(){id=null;sb.aim=0;});
})();
/* 터치: 왼쪽 막대(방향·숙이기/회전·공중제비), 오른쪽 단추 */
(function(){
  var st=$("stk"),id=null,cx=0,cy=0;
  function mv(e){var r=52,x=(e.clientX-cx)/r,y=(e.clientY-cy)/r,l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}TCH.st=Math.abs(x)>.18?x:0;TCH.up=Math.abs(y)>.3?-y:0;$("stkK").style.transform="translate("+(x*r*.7)+"px,"+(y*r*.7)+"px)";}
  st.addEventListener("pointerdown",function(e){id=e.pointerId;var b=st.getBoundingClientRect();cx=b.left+b.width/2;cy=b.top+b.height/2;st.setPointerCapture(id);mv(e);e.preventDefault();});
  st.addEventListener("pointermove",function(e){if(e.pointerId===id)mv(e);});
  function up(e){if(e.pointerId!==id)return;id=null;TCH.st=TCH.up=0;$("stkK").style.transform="";}
  st.addEventListener("pointerup",up);st.addEventListener("pointercancel",up);
  function hold(el,k,v){el.addEventListener("pointerdown",function(e){TCH[k]=v||1;el.classList.add("dn");try{el.setPointerCapture(e.pointerId);}catch(_){}e.preventDefault();});function u(){if(TCH[k]===(v||1))TCH[k]=0;el.classList.remove("dn");}el.addEventListener("pointerup",u);el.addEventListener("pointercancel",u);}
  hold($("tJmp"),"jmp");hold($("tBst"),"bst");hold($("tSp"),"sp");hold($("tRst"),"rst");
  /* 조합 단추: 누른 채 긋는 방향을 순서대로 읽음(30px 마다 한 번, 같은 방향이 이어지면 한 번으로 침) */
  (function(){var el=$("tCm"),pid=null,ax=0,ay=0,last="";
    el.addEventListener("pointerdown",function(e){pid=e.pointerId;ax=e.clientX;ay=e.clientY;last="";cqStart(0);el.classList.add("dn");try{el.setPointerCapture(pid);}catch(_){}e.preventDefault();});
    el.addEventListener("pointermove",function(e){if(e.pointerId!==pid)return;var dx=e.clientX-ax,dy=e.clientY-ay;if(Math.hypot(dx,dy)<30)return;var d=Math.abs(dx)>Math.abs(dy)?(dx>0?"R":"L"):(dy>0?"D":"U");ax=e.clientX;ay=e.clientY;if(d!==last){last=d;cqPush(d);}});
    function u(e){if(e.pointerId!==pid)return;pid=null;el.classList.remove("dn");cqEnd();}el.addEventListener("pointerup",u);el.addEventListener("pointercancel",u);})();
  /* 그랩 단추: 누르면 둘레에 여섯 가지가 펼쳐지고, 민 쪽의 그랩을 누르고 있는 동안 잡음 */
  (function(){var el=$("tGb"),ring=$("tGr"),bs=ring.children,pid=null,cx=0,cy=0,A=[[-58,-34],[0,-66],[58,-34],[-58,34],[0,66],[58,34]];
    function pick(e){var dx=e.clientX-cx,dy=e.clientY-cy,g=0,i,b=1e9;if(Math.hypot(dx,dy)>=22)for(i=0;i<6;i++){var d=Math.hypot(dx-A[i][0],dy-A[i][1]);if(d<b){b=d;g=i+1;}}TCH.gr=g;for(i=0;i<6;i++)bs[i].classList.toggle("dn",i+1===g);}
    el.addEventListener("pointerdown",function(e){pid=e.pointerId;var r=el.getBoundingClientRect();cx=r.left+r.width/2;cy=r.top+r.height/2;ring.classList.add("open");el.classList.add("dn");try{el.setPointerCapture(pid);}catch(_){}pick(e);e.preventDefault();});
    el.addEventListener("pointermove",function(e){if(e.pointerId===pid)pick(e);});
    function u(e){if(e.pointerId!==pid)return;pid=null;TCH.gr=0;ring.classList.remove("open");el.classList.remove("dn");for(var i=0;i<6;i++)bs[i].classList.remove("dn");}el.addEventListener("pointerup",u);el.addEventListener("pointercancel",u);})();
  $("play").addEventListener("contextmenu",function(e){e.preventDefault();});
})();

/* ───── 시작 ───── */
$("nick").value=clean(Q.get("name")||store("g3-name")||("손님"+Math.floor(100+Math.random()*900)));
window.G3CHAT.init({cid:me,name:myName,say:say});
N.account().then(function(a){if(!a)return;acct=a;lookSync();if(room&&G&&G.phase==="lobby")room.act({t:"hello",name:clean(a.name),u:a.uid});$("nick").value=clean(a.name);$("nick").disabled=true;$("nick").title="로그인한 계정의 별명입니다";});
sndLabel();
BDV.opt.v=AV;
ldSet(.06);var ldI=setInterval(function(){if(LD.boot||!LD.on){clearInterval(ldI);return;}ldSet(Math.min(.28,LD.p+.02));},400);
BDV.init().then(function(){ldSet(.3);sndFiles();paint();bgmFor();if(Q.has("look")&&!location.hash&&!G)setTimeout(function(){if(!G&&$("look").hidden)lookOpen();},50);},function(e){ldHide();say("3D 도구를 받지 못했습니다. 인터넷을 확인하고 새로고침해 주세요.");if(DBG)console.error(e);});
if(DBG) window.__g3={paint:paint,winSave:winSave,winCheck:winCheck,isOpen:isOpen,state:function(){return G;},room:function(){return room;},my:function(){return my;},me:me,key:KEY,tch:TCH,solo:function(n,lv,md,map,ch){solo.n=n|0;solo.lv=lv||2;solo.md=md|0;if(map)solo.map=map;if(ch)mine.ch=ch;startSolo();},leave:function(){leave();},pick:openPick,tricks:trickSheet,look:lookOpen,sb:sb,sbThrow:sbThrow,sbMake:sbMake,sbAsk:sbAsk};
var h0=location.hash.replace("#","");
if(h0.length===5&&!NODB&&window.G3PVLOCK){window.addEventListener("g3pvopen",function(){if(!room)joinRoom(h0);});startWatch();}
else if(h0.length===5&&(!NODB||N.MODE==="bc")) joinRoom(h0); else startWatch();
window.addEventListener("g3deco",function(){try{paint();}catch(e){}});
})();
