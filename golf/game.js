/* 골프: 방 규칙(방장 쪽)과 화면 연결. 타수 규칙은 engine.js, 코스는 course.js, 공 물리는 phys.js, 3D 는 view.js */
(function(){
"use strict";
var D=window.GOLF,K=window.GCOURSE,PH=window.GPHYS,N=window.G3NET,Q=N.Q,me=N.cid();
var COLORS=["#ff5d5d","#4da3ff","#ffd24d","#5fd38a","#c58bff","#ff9b4d","#4fd6d6","#ff7fc0"];
var BOTN=["봇 초롱","봇 다람","봇 모루","봇 여울","봇 바람","봇 솔","봇 누리","봇 가람"];
var LVN={1:"쉬움",2:"보통",3:"어려움"},CN=K.COURSEN;
var LD_MS=25000,TURN_MS=+Q.get("turn")||40000,BOT_MS=+Q.get("bot")||2600,GAP_MS=5500,NODB=Q.has("nodb");
var acct=null,room=null,G=null,watch=null,overFor=null,sheetOpen=false,autoSheet="",msgT=0,toastT=0,SND=window.G3SND;
/* 화면에 보여 준 만큼만 담은 사람별 점수(날아가는 공의 결과를 먼저 보여 주지 않으려고) */
var disp=[],dg=null,dh=-1,vp=0,ack=null,readyKey="";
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
function holeOf(g,h){var o=g.holes[h];return K.make(o.i,o.pin);}

/* ───── 방장 쪽 규칙 ───── */
var botAt={},absent={},lastSkip={};
function stamp(G,now){
  var g=G.g;G.dl=G.dl||{};G.tk=G.tk||{};G.bz=G.bz||{};
  g.P.forEach(function(p,i){
    var t=(p.done?"x":"")+g.h+":"+p.sn;
    if(G.tk[i]!==t){G.tk[i]=t;if(G.aim)delete G.aim[i];var d=p.last&&p.last.sn===p.sn&&p.last.h===g.h?p.last.dur||0:0;G.bz[i]=now+d;G.dl[i]=now+d+TURN_MS;}
  });
  if((g.wait||g.over)&&!G.gapAt){var m=now;g.P.forEach(function(p,i){m=Math.max(m,G.bz[i]||0);});G.gapAt=m+GAP_MS;}
  if(g.over) G.phase="over";
}
function restOf(g,pi){return g.P.map(function(q,i){return {pi:i,x:q.x,z:q.z,sn:q.sn,ok:i!==pi&&!q.done&&q.n>0};}).filter(function(r){return r.ok;});}
/* 칠 때의 남의 공들: 멈춘 공, 날아가는 공, 곧 멈출 공. left = 화면에서 멈추기까지 남은 ms */
function ballsNow(G,pi,now,local){
  var g=G.g;
  return restOf(g,pi).map(function(r){
    var q=g.P[r.pi],L=q.last,left=(G.bz&&G.bz[r.pi]||0)-now,d=local&&disp[r.pi],fl=local?(GV.flying(r.pi)||d&&d.sn<q.sn):left>0;
    if(!fl||!L||L.h!==g.h||L.sn!==q.sn) return r;
    if(L.st!=="ok"&&!L.knock) return null;
    var e=local?GV.simT(r.pi):-1,k=L.in&&L.in.c>=PH.PUTT?1:1.5;
    if(L.in&&!(L.hits&&L.hits.length)){r.in=L.in;r.fx=L.fx;r.fz=L.fz;r.t=e>=0?e:local?0:Math.max(0,((L.dur||0)-left)/1000*k);}
    else r.at=Math.max(.05,Math.min(16,left/1000));
    return r;
  }).filter(Boolean);
}
function doShot(G,pi,in_,res,dur,hits,o){
  var g=G.g,p=g.P[pi],C=holeOf(g,g.h);
  res={st:res.st,x:Math.max(C.x0,Math.min(C.x1,+res.x)),z:Math.max(C.z0,Math.min(C.z1,+res.z))};
  var d=Math.hypot(p.x-C.pin.x,p.z-C.pin.z);
  if(!G.opts.bump) hits=null;
  else hits=(Array.isArray(hits)?hits:[]).slice(0,7).map(function(t){return {pi:t.pi|0,sn:t.sn|0,st:String(t.st),x:Math.max(C.x0,Math.min(C.x1,+t.x)),z:Math.max(C.z0,Math.min(C.z1,+t.z))};});
  if(!D.shot(g,pi,in_,res,Math.max(0,Math.min(28000,+dur||0)),hits)) return false;
  if(G.opts.bump){p.last.hits=hits;p.last.o=(Array.isArray(o)?o:[]).slice(0,7).map(function(r){var k={pi:r.pi|0,x:+r.x||0,z:+r.z||0};if(r.in){k.in=PH.clampIn(r.in);k.fx=+r.fx||0;k.fz=+r.fz||0;k.t=Math.max(0,Math.min(40,+r.t||0));}else if(r.at>0)k.at=Math.min(16,+r.at);return k;});}
  if(res.st==="hole"&&in_.c>=PH.PUTT)p.lp=Math.max(p.lp,Math.round(d*100));
  return true;
}
/* 날씨: 판마다 하나(바람 세 번째 칸). 맑음 40% · 맑고 건조 20% · 비 25% · 강풍 15%. 바람 세기 범위도 날씨마다 다름 */
var WXW=[[0,.4],[1,.2],[2,.25],[3,.15]],WXR={0:[0,5.5],1:[0,3.5],2:[1.5,6],3:[5,9]};
function rollWx(){var r=Math.random(),i;for(i=0;i<WXW.length;i++){r-=WXW[i][1];if(r<0)return WXW[i][0];}return 0;}
function wxMax(w){return (WXR[w&&w[2]|0]||WXR[0])[1];}
function rollHoles(c){var wx=rollWx(),R=WXR[wx];return K.COURSES[c].map(function(i){if(c==="all"){var pk=K.pick(i);i=pk[Math.floor(Math.random()*pk.length)];}else if(Math.random()<.5)i=K.alt(i);/* 자리마다 두 홀 가운데 하나(파는 같음) */var a=Math.random()*6.283,w=R[0]+Math.random()*(R[1]-R[0]);return {i:i,pin:Math.floor(Math.random()*3),par:K.H[i].par,wind:[Math.round(Math.cos(a)*w*10)/10,Math.round(Math.sin(a)*w*10)/10,wx]};});}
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
      if(K.COURSES[a.course]||a.course==="random") G.opts.course=a.course;
      if(typeof a.bump==="boolean") G.opts.bump=a.bump;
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
      G.cur=G.opts.course==="random"?K.RANDOM[Math.floor(Math.random()*K.RANDOM.length)]:G.opts.course;   /* 랜덤이면 여기서 코스를 고름 */
      G.g=D.newGame(G.players,G.opts.prac&&G.opts.prac.holes?JSON.parse(JSON.stringify(G.opts.prac.holes)):rollHoles(G.cur));G.gid=String(Math.floor(Date.now()/100));
      G.phase="play";G.dl={};G.tk={};G.bz={};G.gapAt=0;G.aim={};botAt={};stamp(G,Date.now());return true;
    case "shot":
      if(G.phase!=="play"||!a.in||!a.res) return false;
      for(i=0;i<G.g.P.length;i++) if(G.g.P[i].id===from) break;
      var p=G.g.P[i];if(!p||a.h!==G.g.h||a.sn!==p.sn+1) return false;      /* 같은 공이 두 번 오면 무시 */
      if(!doShot(G,i,PH.clampIn(a.in),a.res,a.dur,a.hits,a.o)) return false;
      stamp(G,Date.now());return true;
    case "aimat":      /* 공 날리기: 지금 조준선이 누구 공에 닿아 있는지 (그 사람에게 경고가 뜸) */
      if(G.phase!=="play"||!G.opts.bump) return false;
      for(i=0;i<G.g.P.length;i++) if(G.g.P[i].id===from) break;
      if(i>=G.g.P.length) return false;
      var to=a.pi|0;G.aim=G.aim||{};
      if(to<0||to===i||to>=G.g.P.length){if(G.aim[i]==null)return false;delete G.aim[i];return true;}
      if(G.aim[i]===to) return false;
      G.aim[i]=to;return true;
    case "ld":         /* 새 코스 모델을 받는 중(on:1)·다 받음(on:0). 받는 동안 그 사람의 차례 시간은 흐르지 않음. 한 번에 최대 LD_MS, 한 판에 3번까지 */
      for(i=0;i<G.players.length;i++) if(G.players[i].id===from) break;
      if(i>=G.players.length) return false;
      G.ld=G.ld||{};G.ldn=G.ldn||{};
      if(a.on){if(G.ld[from]||(G.ldn[from]||0)>=3) return false;G.ldn[from]=(G.ldn[from]||0)+1;G.ld[from]=Date.now()+LD_MS;return true;}
      if(!G.ld[from]) return false;
      delete G.ld[from];ldDone(G,from,Date.now());return true;
    case "again":
      if(!host||G.phase!=="over") return false;
      G.phase="lobby";G.g=null;return true;
  }
  return false;
}
/* 로딩이 끝난(또는 기다림이 다 된) 사람은 그때부터 차례 시간을 새로 셈 */
function ldDone(G,id,now){
  if(G.phase!=="play"||!G.g||!G.dl) return;
  G.g.P.forEach(function(p,i){if(p.id===id&&!p.done) G.dl[i]=Math.max(G.dl[i]||0,Math.max(now,G.bz&&G.bz[i]||0)+TURN_MS);});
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
  if(G.ld) for(var lk in G.ld) if(now>=G.ld[lk]){delete G.ld[lk];ldDone(G,lk,now);ch=true;}
  if(G.phase!=="play") return ch;
  var g=G.g;
  if(g.wait){
    if(now<G.gapAt) return false;
    D.next(g);G.gapAt=0;stamp(G,now);return true;
  }
  var C=holeOf(g,g.h),wd=g.holes[g.h].wind;
  for(i=0;i<g.P.length&&!g.wait&&!g.over;i++){
    p=g.P[i];if(p.done)continue;
    if(p.bot){
      var b=botAt[i],key=G.gid+":"+g.h+":"+p.sn;
      if(!b||b.key!==key){botAt[i]={key:key,b:askBot(PH.botStart(C,p,wd,p.bot),g.h),at:Math.max(now,G.bz[i]||0)+BOT_MS*(.6+Math.random()*.8)};continue;}
      if(b.b.in&&!b.plan){b.plan=b.b.in;if(G.opts.bump){var m0=botMean(C,p,b.b.in,ballsNow(G,i,now,false));if(m0!==b.b.in){b.plan=m0;b.at=Math.max(b.at,now+1600);G.aim=G.aim||{};G.aim[i]=m0.tg;ch=true;}}}
      if(now>=b.at&&b.plan){var o=G.opts.bump?ballsNow(G,i,now,false):null,bi=b.plan,s=o?PH.runBump(C,p,bi,wd,o):PH.run(C,p,bi,wd);if(doShot(G,i,bi,s.res,GV.dur(s),o&&tagHits(s.hits,o),o))ch=true;}
    }else{
      var here=ctx.solo||ctx.present[p.id];
      if(here) delete absent[p.id]; else if(!absent[p.id]) absent[p.id]=now;
      if(!here&&now-absent[p.id]>6000&&now-(lastSkip[i]||0)>1500){lastSkip[i]=now;D.skip(g,i);ch=true;}
      else if(!G.opts.prac&&!(G.ld&&G.ld[p.id])&&now>G.dl[i]+2500){D.skip(g,i);ch=true;}
    }
  }
  if(ch) stamp(G,now);
  return ch;
}
function tagHits(hits,o){return hits.map(function(t){o.forEach(function(r){if(r.pi===t.pi)t.sn=r.sn;});return t;});}
/* 공 날리기 모드의 봇: 가끔 홀 대신 가까운 남의 공을 노립니다 */
function botMean(C,p,in_,o){
  var d=Math.hypot(p.x-C.pin.x,p.z-C.pin.z);if(d<2.5||d>60||Math.random()>.35) return in_;
  var t=null,m=14;o.forEach(function(r){var q=Math.hypot(r.x-p.x,r.z-p.z);if(q>.5&&q<m){m=q;t=r;}});
  if(!t||C.surf(p.x,p.z)!==K.GREEN) return in_;
  var mi=PH.clampIn({c:PH.PUTT,a:PH.angTo(p,t)+(Math.random()-.5)*.03,p:Math.min(.9,(m*1.6+3)/30),k:0});mi.tg=t.pi;return mi;
}
/* 봇의 생각은 화면과 따로(워커에서) 계산하고, 안 되면 아래에서 조금씩 나눠 계산합니다 */
var prepFor="",wk=null,wkJobs={},wkN=0;
try{
  var ps=document.querySelector('script[src^="phys.js"]');
  wk=new Worker("bot.js"+(ps&&ps.getAttribute("src").indexOf("?")>0?ps.getAttribute("src").slice(ps.getAttribute("src").indexOf("?")):""));
  wk.onmessage=function(e){var b=wkJobs[e.data.id];delete wkJobs[e.data.id];if(b){b.wk=false;b.in=e.data.in||null;}};
  wk.onerror=function(){wk=null;for(var k in wkJobs)wkJobs[k].wk=false;wkJobs={};};
}catch(e){wk=null;}
function askBot(b,h){
  if(!wk) return b;
  var id=++wkN,o=G.g.holes[h];b.wk=true;wkJobs[id]=b;
  wk.postMessage({id:id,i:o.i,pin:o.pin,x:b.p.x,z:b.p.z,w:b.w,lv:b.lv});
  setTimeout(function(){if(wkJobs[id]){delete wkJobs[id];b.wk=false;}},4000);
  return b;
}
/* 봇의 생각은 조금씩 나눠 계산합니다(한꺼번에 하면 화면이 끊깁니다) */
setInterval(function(){
  if(!room||!room.isHost()||!G||G.phase!=="play") return;
  var t0=performance.now();for(var k in botAt){if(botAt[k].b.wk)continue;while(!PH.think(botAt[k].b,Math.random))if(performance.now()-t0>3)return;}
},30);
function uidOk(u){return typeof u==="string"&&/^[0-9a-f-]{36}$/.test(u)?u:null;}
function newRoomState(){return {v:1,host:me,code:"",pub:true,phase:"lobby",opts:{course:"random"},players:[{id:me,name:myName(),bot:0,u:acct?acct.uid:null}],g:null,bn:0};}

/* ───── 들어가기·나가기 ───── */
function makeRoom(){
  store("g3-name",myName());
  return new N.Room({game:"golf",cid:me,name:myName(),uid:function(){return acct?acct.uid:null;},reduce:reduce,tick:tick,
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
/* ───── 연습 · 오늘의 문제 ─────
   혼자 치는 판(봇 없음, 시간 제한 없음, 순위·전적·포인트에 남지 않음).
   연습: 코스를 골라 3홀. 오늘의 문제: 날짜로 정한 홀 하나(홀·깃발·바람·날씨가 모두에게 같음), 가장 적게 친 기록을 이 기기에 저장 */
function dayKey(){var d=new Date();return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2);}
function dailyHole(day){
  var n=+day.replace(/-/g,""),r=K.rng(n*7+13),i;for(i=0;i<4;i++)r();
  var hi=Math.floor(r()*K.H.length)%K.H.length,pin=Math.floor(r()*3)%3,wx=[0,0,1,3][Math.floor(r()*4)%4],R=WXR[wx],a=r()*6.283,w=R[0]+r()*(Math.min(R[1],7)-R[0]);
  return {i:hi,pin:pin,par:K.H[hi].par,wind:[Math.round(Math.cos(a)*w*10)/10,Math.round(Math.sin(a)*w*10)/10,wx]};
}
function dailyRec(){var o=null;try{o=JSON.parse(store("g3golf-daily")||"null");}catch(e){}return o&&o.d===dayKey()?o:{d:dayKey(),best:0,n:0};}
var pracGo="",pracSaved="";
function startPrac(kind,course){
  if(locked()) return;
  stopWatch();room=makeRoom();var s=newRoomState();s.pub=false;s.solo=true;
  if(kind==="daily"){var day=dayKey();s.opts.prac={k:"daily",day:day,holes:[dailyHole(day)]};s.opts.course=K.H[s.opts.prac.holes[0].i].th;}
  else{s.opts.prac={k:"free"};s.opts.course=K.COURSES[course]?course:"random";}
  $("modal").hidden=true;pracGo="";room.solo_(s);window.G3CHAT.setRoom(null);
}
function pracOpen(){
  var r=dailyRec(),o=dailyHole(dayKey()),H=K.H[o.i],h='<div class="pracbox"><h2>오늘의 문제</h2><p class="pracrec">'+esc(H.n)+'</p><p class="dim">파'+H.par+' · '+CN[H.th]+' 코스</p><p class="dim">오늘은 모두가 같은 홀, 같은 깃발 자리, 같은 바람이에요. 가장 적게 쳐 보세요.</p>'
    +'<p class="pracrec">'+(r.best?'오늘 내 최고 '+r.best+'타 · '+r.n+'번 도전':'아직 도전하지 않았어요')+'</p><button class="btn pri" id="pDaily">오늘의 문제 치기</button></div>'
    +'<div class="pracbox"><h2>연습</h2><p class="dim">봇 없이 혼자, 시간 제한 없이 쳐요. 코스를 고르세요.</p><div class="pracgrid">';
  K.RANDOM.forEach(function(c){h+='<button class="btn sm" data-prac="'+c+'">'+CN[c]+'</button>';});
  h+='<button class="btn sm" data-prac="all">'+CN.all+'</button></div></div><p class="dim">연습과 오늘의 문제는 순위·전적·포인트에 남지 않아요.</p>';
  $("mTitle").textContent="연습 · 오늘의 문제";$("mBody").innerHTML=h;$("mBtns").innerHTML='<button class="btn ghost" id="mClose">닫기</button>';$("modal").hidden=false;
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
  G=null;dg=null;ack=null;readyKey="";overFor=null;sheetOpen=false;autoSheet="";$("modal").hidden=true;
  if(location.hash) history.replaceState(null,"",location.pathname+location.search);
  idle();
  paint();startWatch();
}
function startWatch(){
  if(NODB||watch) return;
  watch=N.watchRooms("golf",me,function(list){
    var el=$("rooms");
    if(!list.length){el.innerHTML='<p class="dim">지금 열려 있는 방이 없습니다.</p>';return;}
    el.innerHTML=list.slice(0,12).map(function(r){var x='<button class="btn sm" data-code="'+esc(r.code)+'"><span>'+esc(r.name)+'의 방 · '+esc(CN[r.mode]||"")+(r.bump?" · 공 날리기":"")+'</span><span>'+(+r.n||0)+'/8 '+(r.st?"관전":"들어가기")+'</span></button>';return r.st?x:'<div class="rrow">'+x+'<button class="btn sm ghost rw" data-code="'+esc(r.code)+'" data-w="1">관전</button></div>';}).join("");
  });
}

/* ───── 그리기 ───── */
function show(id){["home","room","play","look"].forEach(function(k){$(k).hidden=k!==id;});document.body.classList.toggle("playing",id==="play");document.body.classList.toggle("looking",id==="look");GV.showTag=id==="play";$("pinTag").hidden=id!=="play";ldFull();}
/* 로딩 표시: 새 코스 모델을 받는 동안 포포가 %와 남은 시간을 알려 줌. 그동안 3D 화면은 가려 둠(옛 모델이 먼저 보이지 않게).
   3D 도구 0~15%, 코스 모델 15~100%. 못 받거나 25초가 넘으면 가림을 풀고 옛 장면으로 계속함 */
var LD={t0:Date.now(),p:.04,on:1,tm:0};
function ldSet(p){if(!LD.on)return;LD.p=Math.max(LD.p,Math.min(1,p));var el=(Date.now()-LD.t0)/1000,left=LD.p>.08&&el>.6?Math.ceil(el/LD.p*(1-LD.p)):0;
  $("ldB").style.width=Math.round(LD.p*100)+"%";$("ldT").textContent="포포가 잔디를 고르는 중… "+Math.round(LD.p*100)+"%"+(left?" · 약 "+left+"초 남음":"");}
function ldTell(){if(LD.on&&room&&G&&LD.told!==room){var i;for(i=0;i<G.players.length;i++)if(G.players[i].id===me){LD.told=room;room.act({t:"ld",on:1});break;}}}
function ldHide(){if(!LD.on)return;LD.on=0;if(LD.told&&LD.told===room)try{room.act({t:"ld",on:0});}catch(e){}LD.told=null;clearTimeout(LD.tm);$("load").hidden=true;$("load").classList.remove("full");document.body.classList.remove("gwait");try{GV.poke&&GV.poke();}catch(e){}}
function ldFull(){if(LD.on)$("load").classList.toggle("full",!$("play").hidden||!$("look").hidden);}
function ldBoot(){var A=window.GAAA;if(!A||!A.busy){ldHide();return;}ldSet(.15+.85*A.p);A.onProg=function(p){ldSet(.15+.83*p);};A.onDone=function(){setTimeout(ldHide,A.ok?250:0);};LD.tm=setTimeout(ldHide,25000);}
ldSet(.04);
function myPi(){if(!G||!G.g)return -1;for(var i=0;i<G.g.P.length;i++)if(G.g.P[i].id===me)return i;return -1;}
function idle(){GV.setAim(false);GV.stop();GV.setHole(K.make(0,0),[2,0]);GV.setBalls([{x:0,z:0,color:COLORS[1],look:SHOP.eq}],-1);GV.view(0);}
function paint(){
  ldTell();
  if(!G){if($("look").hidden){show("home");GV.setAim(false);}return;}
  if(!GV.ready()) return;
  if(room&&room.isHost()&&!G.solo) room.advertise(G.pub&&G.phase!=="over"?{code:G.code,name:(G.players[0]||{}).name||"",n:G.players.length,mode:G.opts.course,bump:G.opts.bump?1:0,st:G.phase==="lobby"?0:1}:null);
  if(G.phase==="lobby"&&G.opts.prac&&G.solo){$("modal").hidden=true;overFor=null;sheetOpen=false;autoSheet="";ack=null;if(room&&pracGo!=="go"){pracGo="go";room.act({t:"start"});}return;}
  pracGo="";
  if(G.phase==="lobby"){show("room");paintRoom();$("modal").hidden=true;overFor=null;sheetOpen=false;autoSheet="";if(dg){dg=null;idle();}GV.setAim(false);ack=null;return;}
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
  Array.prototype.forEach.call($("oMode").children,function(b){b.classList.toggle("on",b.dataset.v===G.opts.course);});
  Array.prototype.forEach.call($("oBump").children,function(b){b.classList.toggle("on",(b.dataset.v==="1")===!!G.opts.bump);});
  $("oPubL").hidden=!!G.solo;$("oPub").checked=!!G.pub;
  var hs=K.COURSES[G.opts.course],ps=0;if(hs)hs.forEach(function(i){ps+=K.H[i].par;});
  $("oDesc").textContent=(hs?CN[G.opts.course]+" · 기준 "+ps+"타. ":"랜덤 3홀 · 초원·바닷가·단풍·사막·호수·겨울 가운데 하나가 골라져요. ")+"날씨(맑음·건조·비·강풍)는 판마다 랜덤이에요. 모두가 같은 홀을 동시에 칩니다. 가장 적게 친 사람이 이깁니다."+(G.opts.bump?" 공 날리기: 공과 홀이 커지고, 멈춰 있는 남의 공을 맞히면 날려 버립니다. 물이나 코스 밖으로 날아간 공의 주인은 벌타 1을 받습니다. 순위·업적 기록은 남지 않습니다.":"");
  $("rInfo").textContent=host?"":"방장이 시작하기를 기다리는 중입니다.";
  $("bStart").hidden=!host;
}
function snapOf(p){return {sn:p.sn,n:p.n,card:p.card.slice(),done:p.done,x:p.x,z:p.z};}
function place(){GV.setBalls(disp.map(function(d,i){return {x:d.x,z:d.z,color:COLORS[i%8],look:lookOf(i),hide:d.done||d.gone,name:G&&G.g&&G.g.P[i]?G.g.P[i].name:""};}),myPi());}
function anyFly(){for(var i=0;i<disp.length;i++)if(GV.flying(i))return true;return false;}
function setView(i){vp=i;GV.view(i);}
/* 받은 판에 화면을 맞춥니다. 새로 친 공이 있으면 날려 보여 주고, 다 멈춘 뒤에 점수를 바꿉니다 */
function sync(){
  var g=G.g,mine=myPi();
  if(dg!==G.gid){dg=G.gid;dh=-1;ack=null;readyKey="";GV.stop();disp=[];vp=mine>=0?mine:0;fetchLooks();setTimeout(fitHud,0);}
  if(dh!==g.h){
    if(dh>=0&&anyFly()) return;
    GV.big=!!G.opts.bump;dh=g.h;disp=g.P.map(snapOf);ack=null;readyKey="";
    GV.setHole(holeOf(g,g.h),g.holes[g.h].wind);place();setView(mine>=0?mine:vp);
    if(autoSheet){autoSheet="";if(G.phase!=="over"){sheetOpen=false;$("modal").hidden=true;}}
    toast((g.h===0&&G.opts.course==="random"&&G.cur?CN[G.cur]+" · ":"")+(g.h+1)+"번 홀 · 파 "+D.par(g)+(g.h===0?" · "+(holeOf(g,0).th==="winter"&&PH.wxOf(g.holes[0].wind).k==="rain"?"눈":PH.wxOf(g.holes[0].wind).n):""),"");
  }
  g.P.forEach(function(p,i){
    var d=disp[i];if(p.sn<=d.sn||GV.flying(i))return;
    if(ack&&i===mine&&p.sn>=ack.sn) ack=null;
    var L=p.last;
    /* 남의 공에 맞은 공: 친 사람의 공이 다 날아간 뒤에 옮깁니다 */
    if(L&&L.knock&&L.sn===p.sn&&L.h===g.h){
      var by=disp[L.by];if(by&&by.sn<L.bysn&&g.P[L.by].sn===L.bysn) return;
      disp[i]=snapOf(p);if(i===mine)readyKey="";
      var pn=L.st==="water"?" 물에 빠져 벌타 1":L.st==="ob"?" 코스 밖, 벌타 1":L.st==="hole"?" 그런데 홀인!":"";
      if(i===vp||L.by===vp){toast(i===mine?g.P[L.by].name+"에게 맞았어요!"+pn:g.P[i].name+"의 공을 날렸어요!"+pn,i===mine?"bad":"good");}
      return;
    }
    if(!d.landed&&L&&!L.skip&&L.sn===p.sn&&L.h===g.h){launch(i,L);return;}
    disp[i]=snapOf(p);
    if(i===vp&&L){if(L.skip){toast("시간 초과 +1","bad");SND.sfx("bust");}else after(i,L);}
  });
  place();
}
function launch(i,L){
  var gid=G.gid,h=G.g.h;
  GV.fly(i,{x:L.fx,z:L.fz},L.in,G.g.holes[h].wind,{st:L.st,x:L.x,z:L.z},function(){if(!G||!G.g||dg!==gid||dh!==h||!disp[i])return;disp[i].landed=true;disp[i].gone=L.st==="hole";disp[i].x=L.x;disp[i].z=L.z;(L.hits||[]).forEach(function(t){var q=disp[t.pi];if(q){q.x=t.x;q.z=t.z;}});paint();paint();},G.opts.bump?L.o||[]:null);
}
/* 공 하나가 멈춘 뒤의 알림 */
function after(i,L){
  if(L.knock) return;
  var g=G.g,p=g.P[i],C=holeOf(g,g.h);
  if(p.done){
    var n=p.card[g.h],df=n-D.par(g),t=L.st==="hole"?D.term(n,D.par(g)):"여기까지 ("+n+"타)";
    toast(t,L.st==="hole"&&df<=0?"good":"bad");if(L.st==="hole"){SND.sfx(n===1?"gace":df<0?"fin":"good");if(df<=-2)GV.cheer(n===1);}return;
  }
  if(L.st==="water"){toast("물에 빠짐 · 벌타 1","bad");return;}
  if(L.st==="ob"){toast("코스 밖 · 벌타 1","bad");SND.sfx("bust");return;}
  var d=Math.hypot(L.x-C.pin.x,L.z-C.pin.z),sf=C.surf(L.x,L.z);
  toast(K.SURFN[sf]+" · "+(d<30?d.toFixed(1):Math.round(d))+"m 남음",sf===K.GREEN?"good":sf===K.SAND?"bad":"");
}
function paintPlay(){
  fetchLooks();
  var g=G.g,mine=myPi();
  if(ack&&(ack.gid!==G.gid||ack.h!==g.h)) ack=null;
  sync();
  var C=holeOf(g,dh),m=mine>=0?disp[mine]:null,caught=m&&m.sn===g.P[mine].sn&&!GV.flying(mine);
  $("hMode").innerHTML='<b>'+(dh+1)+'</b>/'+g.holes.length+'홀'+(G.opts.prac?(G.opts.prac.k==="daily"?' · 오늘의 문제':' · 연습'):'')+(G.opts.bump?' · 공 날리기':'')+' · 파 <b>'+g.holes[dh].par+'</b> · '+esc(C.name);
  var hc=g.P.map(function(p,i){
    var q=disp[i];
    return '<button class="chip'+(i===mine?" me":"")+(i===vp?" view":"")+(q.done?" done":"")+'" data-ci="'+i+'" style="--c:'+COLORS[i%8]+'"><span class="n">'+dnm(p.name,p.id)+'</span><span class="s">'+D.relTxt(D.rel(g,q))+'<small>'+(G.ld&&G.ld[p.id]&&!q.done?"불러오는 중":q.done?"홀 끝":q.n+"타")+'</small></span></button>';
  }).join("");
  if($("hChips")._h!==hc)$("hChips").innerHTML=$("hChips")._h=hc;
  if(g.wait&&dh===g.h&&!anyFly()&&g.P.every(function(p,i){return disp[i].sn===p.sn;})&&prepFor!==G.gid+g.h){prepFor=G.gid+g.h;var pg=G.g,ph=g.h+1;setTimeout(function(){if(G&&G.g&&G.g.wait&&G.g.h===ph-1)GV.prep(holeOf(G.g,ph),G.g.holes[ph].wind);},1900);}
  var can=G.phase==="play"&&!g.wait&&mine>=0&&vp===mine&&caught&&!ack&&!m.done&&!m.landed&&dh===g.h;
  if(can){
    var rk=G.gid+":"+g.h+":"+m.sn;
    if(readyKey!==rk){readyKey=rk;var p={x:m.x,z:m.z};GV.setShot(PH.angTo(p,PH.target(C,p)),PH.suggest(C,p));}
  }
  GV.setAim(can,onSwing);
  $("clubs").hidden=!can;
  bumpTip(can);
  if(can) paintClub();
  var ft=$("fTurn"),h;
  if(vp!==mine) h='<span>'+dnm(g.P[vp].name,g.P[vp].id)+' 구경 중</span>'+(mine>=0?'<button class="btn sm" id="bMine">내 공으로</button>':'');
  else if(m.done&&caught) h=G.phase==="over"?"판이 끝났습니다":g.wait?"곧 다음 홀로 넘어갑니다":"이 홀을 마쳤습니다. 위 칸을 누르면 구경합니다";
  else if(can) h="옆으로 끌어 방향 · 아래로 당겼다 놓으면 침";
  else h="&nbsp;";
  if(ft._h!==h){ft._h=h;ft.innerHTML=h;}
  lieTxt();
  srvSync();
  var all=!anyFly()&&g.P.every(function(p,i){return disp[i].sn===p.sn;});
  if(G.phase==="over"&&overFor!==G.gid&&all){overFor=G.gid;autoSheet="";var ov=G.gid;setTimeout(function(){if(G&&G.gid===ov&&G.phase==="over"){openSheet(true);SND.sfx("over");}},1500);srvPractice();}
  else if(g.wait&&all&&dh===g.h&&autoSheet!==G.gid+":"+g.h){autoSheet=G.gid+":"+g.h;var key=autoSheet;setTimeout(function(){if(autoSheet===key&&G&&G.g&&G.g.wait)openSheet(false);},1500);}
  else if(sheetOpen) openSheet(G.phase==="over");
}
function lieTxt(){
  var C=holeOf(G.g,dh),d=disp[vp];if(!d)return;
  var sf=C.surf(d.x,d.z),t=K.SURFN[sf];
  if(sf===K.GREEN||sf===K.FRINGE){var u=C.h(C.pin.x,C.pin.z)-C.h(d.x,d.z);t+=Math.abs(u)<.02?" · 평평":u>0?" · 오르막 "+Math.round(u*100)+"cm":" · 내리막 "+Math.round(-u*100)+"cm";}
  else if(sf===K.ROUGH||sf===K.SAND)t+=" · 거리 줄어듦";
  $("hLie").textContent=d.done?"":t;
}
/* ── 공 날리기 안내 ── 15m 안에 멈춰 있는 상대 공이 있으면 날려 보라고 부추기고, 맞을 만한 사람에게는 경고 */
var NEAR=15,tipKey="",warnKey="",aimT=0,aimSent=-1,aimWant=-1;
function nearOpp(){
  if(!G||!G.g||!G.opts.bump) return null;
  var mine=myPi(),m=mine>=0&&disp[mine],t=null,b=NEAR;if(!m||m.done||m.n<1) return null;
  disp.forEach(function(q,i){if(i===mine||!q||q.done||q.n<1||q.sn!==G.g.P[i].sn||GV.flying(i))return;var d=Math.hypot(q.x-m.x,q.z-m.z);if(d<b){b=d;t={pi:i,d:d};}});
  return t;
}
function bumpTip(can){
  var el=$("bumpTip");if(!G.opts.bump){if(!el.hidden)el.hidden=true;return;}
  var mine=myPi(),m=mine>=0&&disp[mine],h="",t=nearOpp(),hunted=false;
  if(m&&!m.done&&m.n>0&&G.phase==="play"&&!G.g.wait){
    for(var k in G.aim||{})if(+k!==mine&&G.aim[k]===mine&&!G.g.P[k].done)hunted=true;
    if(hunted||t)h+='<div class="warn'+(hunted?" hot":"")+'">누군가 나를 노리고 있어요!</div>';
    if(can&&t)h+='<div class="tip"><span>상대가 방해할 만한 위치에 있어요! <b>상대를 날려 버리세요!</b></span>'+(GV.state().club<PH.PUTT?'<button class="btn sm" id="bPutt">퍼터 들기</button>':'')+'</div>';
    var wk=G.gid+":"+G.g.h+":"+m.sn+(hunted?":h":"");if(hunted&&warnKey!==wk){warnKey=wk;SND.sfx("low");}
  }
  if(el._h!==h){el._h=h;el.innerHTML=h;}if(el.hidden!==!h)el.hidden=!h;
  GV.targets=can?restOf(G.g,mine).filter(function(r){return disp[r.pi].sn===r.sn&&!GV.flying(r.pi);}):[];
}
/* 조준선이 닿은 상대를 방에 알림(1초에 한 번까지) */
function sendAim(){
  if(!G||!G.opts.bump||G.phase!=="play"||!room||aimWant===aimSent||Date.now()-aimT<1000) return;
  aimT=Date.now();aimSent=aimWant;room.act({t:"aimat",pi:aimWant});
}
GV.onAim=function(pi){aimWant=pi==null?-1:pi;sendAim();};
setInterval(sendAim,400);
function paintClub(){
  var m=disp[myPi()],C=holeOf(G.g,dh),c=GV.state().club,a=PH.allowed(C,m,!!nearOpp()),sf=C.surf(m.x,m.z);
  $("cName").innerHTML=esc(PH.CLUBS[c].n)+(c>=PH.PUTT?"":' <small>최대 '+Math.round(PH.maxDist(c,sf))+'m</small>');
  $("cPrev").disabled=a.indexOf(c)<=0;$("cNext").disabled=a.indexOf(c)>=a.length-1;
}
function clubMove(k){
  if($("clubs").hidden) return;
  var m=disp[myPi()],C=holeOf(G.g,dh),a=PH.allowed(C,m,!!nearOpp()),i=a.indexOf(GV.state().club)+k;
  if(i>=0&&i<a.length){GV.setClub(a[i]);SND.sfx("click");paintClub();}
}
function toast(t,cls){var el=$("toast");el.textContent=t;el.className="on "+(cls||"");clearTimeout(toastT);toastT=setTimeout(function(){el.className="";},1700);}
function onSwing(in_){
  var mine=myPi();
  if(!G||!G.g||G.phase!=="play"||ack||mine<0||GV.flying(mine)) return;
  var g=G.g,p=g.P[mine];if(p.done||g.wait||dh!==g.h||disp[mine].sn!==p.sn) return;
  var C=holeOf(g,g.h),o=G.opts.bump?ballsNow(G,mine,Date.now(),true):null,s=o?PH.runBump(C,p,in_,g.holes[g.h].wind,o):PH.run(C,p,in_,g.holes[g.h].wind),a={t:"shot",sn:p.sn+1,h:g.h,in:in_,res:s.res,dur:GV.dur(s)};
  if(o){a.o=o;a.hits=tagHits(s.hits,o);}
  ack={sn:a.sn,h:g.h,gid:G.gid,a:a,at:Date.now(),n:0};
  if(in_.k===0&&in_.c<PH.PUTT)toast("정확!","good");
  GV.setAim(false);
  launch(mine,{fx:p.x,fz:p.z,in:in_,st:s.res.st,x:s.res.x,z:s.res.z,o:a.o,hits:a.hits});
  room.act(a);
}
function sheetHTML(){
  var g=G.g,mine=myPi(),rk=D.ranking(g),h='<div class="sheetwrap"><table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>합계</th><th>파 대비</th>';
  g.holes.forEach(function(o,i){h+='<th>'+(i+1)+'<br><small>파'+o.par+'</small></th>';});
  h+='</tr></thead><tbody>';
  rk.forEach(function(r){
    var p=g.P[r.pi];
    h+='<tr'+(r.pi===mine?' class="me"':'')+'><td class="num">'+r.rank+'</td><td class="nm"><span style="color:'+COLORS[r.pi%8]+'">●</span> '+dnm(p.name,p.id,1)+'</td><td class="big">'+r.score+'</td><td class="num">'+D.relTxt(r.rel)+'</td>';
    g.holes.forEach(function(o,i){var n=p.card[i];h+='<td class="num'+(n==null?"":n<o.par?" ud":n>o.par?" ov":"")+'">'+(n==null?"":n)+'</td>';});
    h+='</tr>';
  });
  return h+'</tbody></table></div>';
}
function openSheet(final){
  sheetOpen=true;
  var rk=D.ranking(G.g),w=rk.filter(function(r){return r.rank===1;}).map(function(r){return G.g.P[r.pi].name;});
  var pr=G.opts.prac,mp=myPi(),pn=mp>=0?D.total(G.g.P[mp]):0,rec=null;
  if(final&&pr&&pr.k==="daily"){rec=dailyRec();if(pracSaved!==G.gid&&pr.day===rec.d&&pn>0){pracSaved=G.gid;rec.n++;if(!rec.best||pn<rec.best)rec.best=pn;store("g3golf-daily",JSON.stringify(rec));}}
  $("mTitle").textContent=final&&pr?(pr.k==="daily"?"오늘의 문제 · "+pn+"타"+(rec&&rec.best?" (오늘 최고 "+rec.best+"타)":""):"연습 끝 · "+pn+"타"):final?"결과 · 1등 "+w.join(", "):G.g.wait?(G.g.h+1)+"번 홀 끝":"점수표";
  $("mBody").innerHTML=sheetHTML();
  var b="";
  if(final){
    b+=pr?'<button class="btn pri" id="mAgain">'+(pr.k==="daily"?"다시 도전":"한 번 더")+'</button>':G.host===me?'<button class="btn pri" id="mAgain">한 판 더</button>':'<p class="dim" style="flex:1 1 100%">방장이 다시 시작하기를 기다리는 중입니다.</p>';
    b+='<button class="btn ghost" id="mLeave">나가기</button><button class="btn ghost" id="mClose">코스 보기</button>';
  }else b='<button class="btn" id="mClose">닫기</button>';
  $("mBtns").innerHTML=b;$("modal").hidden=false;
}

/* ───── 서버 심판·전적 ─────
   사람이 둘 이상인 판: 각자 홀을 마칠 때마다 타수를 서버에 알리고(g3g_hole), 서버가 합계와 순위를 따로 매겨 기록합니다.
   서버 기능이 아직 없거나 안 되면 기록만 안 남고 판은 그대로 계속됩니다. 친구 초대 시험(share)과 시험 방은 기록하지 않습니다. */
var SRV=!NODB&&(((N.NS==="live"||(N.PV&&N.NS==="pv"))&&!/^zz/i.test(me))||Q.has("srv"))&&N.NS!=="share",sv=null,pracFor=null;
function rpc(n,a){return N.sb().then(function(c){return c.rpc(n,a);}).then(function(r){if(r.error)throw r.error;return r.data;});}
function scid(){return String(me).toLowerCase().replace(/[^a-z0-9]/g,"").slice(0,40);}
function humans(g){var n=0;for(var i=0;i<g.P.length;i++)if(!g.P[i].bot)n++;return n;}
function srvSync(){
  if(!SRV||!G||!G.g||G.solo||G.opts.bump) return;
  var g=G.g,mine=myPi(); if(mine<0||humans(g)<2||scid().length<8) return;
  var key=G.code+":"+G.gid,s=sv;
  if(!s||s.key!==key){
    s=sv={key:key,secret:null,sent:0,busy:true,dead:false,fail:0};
    rpc("g3g_open",{p_key:key,p_cid:scid(),p_course:G.cur||G.opts.course}).then(function(d){
      if(d&&d.secret){s.secret=d.secret;s.sent=d.used||0;}else s.dead=true;
      s.busy=false;if(G&&G.g)srvSync();
    },function(){s.dead=true;s.busy=false;});
    return;
  }
  if(s.dead||s.busy||!s.secret) return;
  var c=g.P[mine].card;
  if(s.sent<c.length){
    var i=s.sent;s.busy=true;
    rpc("g3g_hole",{p_key:s.key,p_cid:scid(),p_secret:s.secret,p_i:i,p_n:c[i]}).then(function(r){
      if(r&&r.err==="fast"){s.busy=false;setTimeout(srvSync,5500);return;}
      if(r&&r.err&&r.err!=="done") s.dead=true; else s.sent++;
      s.busy=false;srvSync();
    },function(){if(++s.fail>5)s.dead=true;s.busy=false;setTimeout(srvSync,1500);});
    return;
  }
  if(G.phase==="over"&&!s.closing){s.closing=true;srvClose(s,0);}
}
function srvClose(s,n){
  rpc("g3g_close",{p_key:s.key,p_cid:scid(),p_secret:s.secret}).then(function(r){
    if(r&&r.wait&&n<40) setTimeout(function(){srvClose(s,n+1);},5000); else srvAfter(r&&r.saved>0);
  },function(){if(n<6)setTimeout(function(){srvClose(s,n+1);},5000);});
}
/* 봇하고만 한 판: 로그인한 사람은 결과를 올립니다(적은 포인트, 하루 상한) */
function srvPractice(){
  if(!SRV||!acct||!G||!G.g||G.opts.bump||pracFor===G.gid) return;
  var g=G.g,mine=myPi(); if(mine<0||humans(g)!==1||g.P.length<2) return;
  pracFor=G.gid;
  var lv=3,i,r=D.ranking(g).filter(function(x){return x.pi===mine;})[0];
  for(i=0;i<g.P.length;i++) if(g.P[i].bot) lv=Math.min(lv,g.P[i].bot);
  rpc("g3_practice_add",{p_game:"golf",p_mode:G.cur||G.opts.course,p_key:(G.code||"solo")+"-"+G.gid,p_level:lv===1?"easy":lv===3?"hard":"normal",
    p_bots:g.P.length-1,p_rank:r.rank,p_score:r.score,p_stat:D.stats(g,g.P[mine])}).then(function(){srvAfter(true);},function(){});
}
/* 기록이 남은 뒤: 새로 딴 업적·레벨 보상을 알립니다 */
function srvAfter(saved){
  if(!acct||!saved) return;
  rpc("g3g_claim",{}).then(function(a){
    if(a&&a.length) say("업적 달성: "+a.map(function(x){return x.name+" (+"+x.points+"P)";}).join(", "));
    return rpc("claim_level_rewards",{});
  }).then(function(l){if(l&&l.length) setTimeout(function(){say("레벨 보상: "+l.map(function(x){return x.name;}).join(", "));},2800);},function(){});
}

/* ───── 순위 · 전적 · 업적 화면 ───── */
var recTab="rank",recPer="week";
var PERN={day:"오늘",week:"이번 주",month:"이번 달",all:"전체"};
function recOpen(){
  sheetOpen=false;$("mTitle").textContent="골프 기록";
  $("mBody").innerHTML='<div class="seg" id="recTabs">'+[["rank","순위"],["best","최고 기록"],["hist","내 전적"],["ach","업적"]].map(function(t){return '<button data-tab="'+t[0]+'"'+(recTab===t[0]?' class="on"':'')+'>'+t[1]+'</button>';}).join("")+'</div>'+
    '<div class="seg" id="recPer" style="margin-top:6px"'+(recTab==="rank"||recTab==="best"?"":" hidden")+'>'+Object.keys(PERN).map(function(k){return '<button data-per="'+k+'"'+(recPer===k?' class="on"':'')+'>'+PERN[k]+'</button>';}).join("")+'</div><div id="recBox" class="sheetwrap" style="margin-top:8px;min-height:120px"><p class="dim">불러오는 중…</p></div>';
  $("mBtns").innerHTML='<button class="btn" id="mClose">닫기</button>';$("modal").hidden=false;
  var tab=recTab,per=recPer,box=$("recBox");
  function put(h){if(recTab===tab&&recPer===per&&$("recBox")===box)box.innerHTML=h;}
  function none(t){put('<p class="dim">'+t+'</p>');}
  function fail(){none("기록을 불러오지 못했습니다. (서버 준비 중이거나 인터넷 문제)");}
  if(NODB){none("서버를 쓰지 않는 시험 주소입니다.");return;}
  if((tab==="hist")&&!acct){none("로그인하면 내 전적이 남습니다. 로그인은 요트 다이스 화면에서 할 수 있어요.");return;}
  if(tab==="rank") rpc("g3_rank_board",{p_game:"golf",p_period:per,p_friends:false}).then(dprep).then(function(a){
    if(!a||!a.length) return none("아직 기록이 없습니다. 사람끼리 한 판(로그인한 사람 2명 이상)이 순위에 들어갑니다.");
    put('<table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>1등</th><th>판 수</th><th>평균 등수</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm">'+rkn(r)+'</td><td class="big">'+r.wins+'</td><td class="num">'+r.games+'</td><td class="num">'+r.avg_rank+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else if(tab==="best") rpc("g3g_best_board",{p_period:per}).then(dprep).then(function(a){
    if(!a||!a.length) return none("아직 기록이 없습니다. 사람끼리 한 전체 9홀에서 가장 적게 친 기록입니다.");
    put('<table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>9홀 타수</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm">'+rkn(r)+'</td><td class="big">'+r.best+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else if(tab==="hist") rpc("g3_my_history",{p_game:"golf",p_limit:30}).then(function(a){
    if(!a||!a.length) return none("아직 전적이 없습니다.");
    var BL={"bot:easy":"봇전 쉬움","bot:normal":"봇전 보통","bot:hard":"봇전 어려움",match:"대전"};
    put('<table class="sheet"><thead><tr><th>날짜</th><th>종류</th><th>등수</th><th>타수</th><th>코스</th><th>버디 이상</th></tr></thead><tbody>'+a.map(function(r){
      var d=new Date(r.at),st=r.stat||{};
      return '<tr><td class="num">'+(d.getMonth()+1)+"/"+d.getDate()+'</td><td>'+(BL[r.kind]||"")+'</td><td class="num">'+(+r.rank)+"/"+(+r.players)+'</td><td class="big">'+(+r.score)+'</td><td class="num">'+esc(CN[r.mode]||"")+'</td><td class="num">'+((+st.bd||0)+(+st.eg||0))+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else N.sb().then(function(c){
    return Promise.all([c.from("achievements").select("id,name,descr,hidden,points,sort").eq("game","golf").order("sort"),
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
GV.onEvent=function(n,i){
  if(n==="shot")SND.sfx("gshot");else if(n==="putt")SND.sfx("gputt");
  if(n==="clack"){SND.sfx("gclack");return;}
  if(i!==vp&&G)return;
  if(n==="bounce")SND.sfx("gland");else if(n==="sand")SND.sfx("gsand");else if(n==="splash")SND.sfx("gwater");else if(n==="tree")SND.sfx("gtree");else if(n==="hole")SND.sfx("gcup");else if(n==="pole"||n==="lip")SND.sfx("gpole");
};
var needW=0;
GV.onPull=function(on,p,k){
  var g=$("gauge");if(g.hidden===on){g.hidden=!on;needW=0;if(on){fitHud();$("toast").className="";}}if(!on)return;
  $("gFill").style.transform="scaleY("+p.toFixed(3)+")";
  var c=GV.state().club,txt=Math.round(p*100)+"%",m=G&&G.g&&disp[myPi()];
  if(m)txt+=" · "+(c>=PH.PUTT?(PH.CLUBS[c].r*p).toFixed(1):Math.round(PH.maxDist(c,holeOf(G.g,dh).surf(m.x,m.z))*p))+"m";
  if(p<.06)txt="취소";if($("gTxt")._t!==txt)$("gTxt").textContent=$("gTxt")._t=txt;
  if(!needW)needW=$("gNeed").clientWidth||240;
  $("gPin").style.transform="translateX("+(k*.46*needW).toFixed(1)+"px)";g.classList.toggle("ok",Math.abs(k)<.07);
};
function sndLabel(){var t=SND.label();$("bSnd").textContent=t;$("bSnd0").textContent=t;}
/* ───── 버튼 ───── */
function on(id,ev,f){$(id).addEventListener(ev,f);}
on("bSolo","click",startSolo);on("bPrac","click",pracOpen);
on("mBody","click",function(e){var b=e.target.closest("#pDaily,[data-prac]");if(!b)return;if(b.id==="pDaily")startPrac("daily");else startPrac("free",b.dataset.prac);});on("bMake","click",startRoom);
on("bJoin","click",function(){joinRoom($("code").value);});
on("rooms","click",function(e){var b=e.target.closest("[data-code]");if(b){if(b.dataset.w==="1")N.wantWatch=1;joinRoom(b.dataset.code);}});
on("bLeave","click",leave);
on("bQuit","click",function(){if(G&&G.phase==="play"&&!confirm("판에서 나갈까요?"))return;leave();});
on("bStart","click",function(){room.act({t:"start"});});
on("bBot","click",function(){room.act({t:"bot+"});});
on("rPlayers","click",function(e){var b=e.target.closest("[data-del]");if(b)room.act({t:"bot-",id:b.dataset.del});});
on("rPlayers","change",function(e){var s=e.target.closest("[data-bot]");if(s)room.act({t:"botlv",id:s.dataset.bot,lv:+s.value});});
on("oMode","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",course:b.dataset.v});});
on("oBump","click",function(e){var b=e.target.closest("[data-v]");if(b)room.act({t:"opts",bump:b.dataset.v==="1"});});
on("oPub","change",function(e){room.act({t:"opts",pub:e.target.checked});});
on("bCopy","click",function(){
  var u=location.origin+location.pathname+location.search+"#"+G.code;
  if(navigator.clipboard) navigator.clipboard.writeText(u).then(function(){say("초대 링크를 복사했습니다.");},function(){say(u);}); else say(u);
});
on("hChips","click",function(e){var b=e.target.closest("[data-ci]");if(b&&+b.dataset.ci!==vp){setView(+b.dataset.ci);paint();}});
on("fTurn","click",function(e){if(e.target.id==="bMine"){setView(myPi());paint();}});
on("bumpTip","click",function(e){if(e.target.id!=="bPutt")return;var t=nearOpp(),m=disp[myPi()];if(!t||$("clubs").hidden)return;GV.setClub(PH.putterFor(holeOf(G.g,dh),m,t.d));SND.sfx("click");paint();});
on("cPrev","click",function(){clubMove(-1);});on("cNext","click",function(){clubMove(1);});
window.addEventListener("keydown",function(e){
  if($("clubs").hidden||/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||""))return;
  if(e.key==="ArrowLeft")GV.turn(-.006);else if(e.key==="ArrowRight")GV.turn(.006);else if(e.key==="ArrowUp")clubMove(-1);else if(e.key==="ArrowDown")clubMove(1);else return;
  e.preventDefault();
});
on("bRec","click",recOpen);
/* ── 꾸미기: 장착 화면 + 사람마다 자기 꾸미기 보이기 ──
   판에서는 서버에 "장착"으로 저장된 것만 씁니다. 장착 화면 안에서는 사기 전에 입혀 볼 수 있습니다.
   목록의 순서·이름은 CAT, 값·얻는 방법·가졌는지는 서버(items, owned)에서 읽습니다. 서버에 없는 것은 "준비 중". */
var CAT={ball:{kind:"gball",list:[["classic","기본 공"],["peach","복숭아"],["melon","수박"],["ocean","바다"],["ember","불씨"],["night","밤하늘"],["gold","황금"]]},
  trail:{kind:"gtrail",list:[["classic","하얀 줄"],["mint","민트"],["petal","꽃잎"],["wave","물결"],["sunset","노을"],["rainbow","무지개"],["gold","황금"]]},
  club:{kind:"gclub",list:[["classic","기본 채"],["walnut","호두나무"],["mint","민트"],["coral","산호"],["ice","얼음"],["gold","황금"]]}};
var ACHN={gf_eagle:"업적 ‘독수리 날다’",gf_ace:"업적 ‘한 번에 쏙’"};
var SLOT={gball:"ball",gtrail:"trail",gclub:"club"},BASEL={ball:"classic",trail:"classic",club:"classic"};
function known(tab,k){return CAT[tab].list.some(function(x){return x[0]===k;});}
var LK={},SHOP={tab:"ball",sel:{},by:{},owned:{},eq:Object.assign({},BASEL),bal:null,busy:false,arm:null};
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
  return rpc("g3_looks",{ids:[acct.uid]}).then(function(rows){LK[acct.uid]={};rowsToLooks(rows);SHOP.eq=Object.assign({},BASEL,LK[acct.uid]);},function(){});
}
function shopLoad(){
  if(NODB) return Promise.resolve();
  return N.sb().then(function(c){
    var jobs=[c.from("items").select("id,kind,name,price,data").in("kind",["gball","gtrail","gclub"])];
    if(acct) jobs.push(rpc("g3_claim_items",{}).then(null,function(){}).then(function(){return rpc("claim_level_rewards",{}).then(null,function(){});})
      .then(function(){return Promise.all([c.from("owned").select("item_id").eq("user_id",acct.uid),rpc("my_points",{}).then(null,function(){return null;}),myLookLoad()]);}));
    return Promise.all(jobs);
  }).then(function(r){
    SHOP.by={};((r[0]&&r[0].data)||[]).forEach(function(it){var t=SLOT[it.kind],k=it.data&&it.data.k;if(t&&known(t,k))SHOP.by[t+":"+k]=it;});
    if(r[1]){SHOP.owned={};((r[1][0]&&r[1][0].data)||[]).forEach(function(o){SHOP.owned[o.item_id]=true;});
      var p=r[1][1];SHOP.bal=p&&typeof p.balance==="number"?p.balance:null;}
    },function(){});
}
/* 한 칸의 상태: def 기본, eq 장착 중, own 가진 것, buy 살 수 있음, rew 보상, none 준비 중 */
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
function lookBall(){GV.setBalls([{x:0,z:0,color:COLORS[1],look:SHOP.sel}],0);}
function lookNow(){GV.close=SHOP.tab;if(GV.flying(0))return;lookBall();GV.setShot(0,4);GV.setAim(true);}
function lookThrow(){
  if(GV.flying(0))return;lookBall();
  var C=K.make(0,0),in_=PH.clampIn({c:4,a:0,p:.8,k:0}),s=PH.run(C,{x:0,z:0},in_,[0,0]);
  GV.setAim(false);GV.fly(0,{x:0,z:0},in_,[0,0],s.res,function(){if(!$("look").hidden)lookNow();});
}
function swatch(t,k){
  var a;
  if(t==="ball"){a=GV.BALLS[k];return "radial-gradient(circle at 35% 30%,#fff9,transparent 45%),url(../assets/golf/ball/"+k+".webp) center/200% 100%,linear-gradient(135deg,"+a.a+" 45%,"+(a.b||"#dfe5ea")+" 45% 60%,"+a.a+" 60%)";}
  if(t==="trail"){a=GV.TRAILS[k];return "url(../assets/golf/trail/"+k+".webp) center/100% 45% no-repeat,linear-gradient(90deg,"+(a.length>1?a.join(","):a[0]+"22,"+a[0])+")";}
  a=GV.CLUBS[k];return "linear-gradient(135deg,"+a.gr+" 25%,transparent 25%),url(../assets/golf/club/"+k+"-head.webp) center/cover,linear-gradient(135deg,"+a.gr+" 25%,"+a.sh+" 25% 65%,"+a.hd+" 65%)";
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
function lookPick(k){SHOP.sel[SHOP.tab]=k;SHOP.arm=null;lookNow();lookPaint();if(SHOP.tab==="club")setTimeout(function(){if(!$("look").hidden&&SHOP.tab==="club")GV.demo();},450);}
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
  if(locked()||!GV.ready())return;
  SHOP.sel=Object.assign({},SHOP.eq);SHOP.arm=null;
  show("look");lookPaint();idle();lookNow();GV.setPad(Math.round($("look").querySelector(".lkSheet").offsetHeight*.8));
  shopLoad().then(function(){if(!$("look").hidden)lookPaint();});
}
function lookClose(){GV.close="";GV.setPad(0);show("home");idle();}
on("bLook","click",lookOpen);
on("lkBack","click",lookClose);
on("lkThrow","click",lookThrow);
on("lkAct","click",lookAct);
$("lkTabs").addEventListener("click",function(e){var b=e.target.closest("button");if(b){SHOP.tab=b.dataset.t;SHOP.arm=null;lookNow();lookPaint();}});
$("lkList").addEventListener("click",function(e){var b=e.target.closest("button");if(b)lookPick(b.dataset.k);});
on("mBody","click",function(e){
  var b=e.target.closest("[data-tab],[data-per]");if(!b)return;
  if(b.dataset.tab)recTab=b.dataset.tab;else recPer=b.dataset.per;recOpen();
});
on("bSheet","click",function(){if(G&&G.g)openSheet(G.phase==="over");});
on("mBtns","click",function(e){
  var id=e.target.id;
  if(id==="mClose"){sheetOpen=false;$("modal").hidden=true;}
  else if(id==="mAgain"){room.act({t:"again"});}
  else if(id==="mLeave"){leave();}
});
function sndNext(){SND.setMode(SND.mode()+1);sndLabel();SND.sfx("click");}
on("bSnd","click",sndNext);on("bSnd0","click",sndNext);
on("nick","change",function(){store("g3-name",myName());});
setInterval(function(){
  if(!G||G.phase==="lobby"||!G.g||dh<0) return;
  var mine=myPi(),now=Date.now();
  /* 보낸 공이 방장에게 닿지 않았으면 다시 보내고, 그래도 안 되면 다시 칠 수 있게 */
  if(ack&&now-ack.at>2500){
    if(ack.n++<4){ack.at=now;room.act(ack.a);}
    else if(!GV.flying(mine)){ack=null;readyKey="";if(disp[mine])disp[mine]=snapOf(G.g.P[mine]);paint();}
  }
  var w=G.g.holes[dh].wind,sp=Math.hypot(w[0],w[1]);
  $("wArr").style.transform="rotate("+((Math.atan2(w[0],-w[1])-GV.camAng())*180/Math.PI).toFixed(0)+"deg)";$("wArr").style.visibility=sp<.3?"hidden":"visible";
  var wm=wxMax(w),wk=Math.min(1,sp/wm),wt=sp<.3?"바람 없음":sp.toFixed(1)+" m/s",wx=PH.wxOf(w),wl=WXL[wx.k]||"",wi=holeOf(G.g,dh).th==="winter";if(wi)wl=(wx.k==="rain"?"❄ 눈":"❄ "+wx.n)+" · 언 땅: 잘 튀고 멀리 굴러요";
  if($("wWx").textContent!==wl){$("wWx").textContent=wl;$("wWx").className=wi?"wx-ice":"wx-"+wx.k;$("wMax").textContent="최대 "+wm;}if($("wTxt").textContent!==wt){$("wTxt").textContent=wt;$("wFill").style.width=Math.round(wk*100)+"%";$("wFill").style.background=wk<.34?"#5fd38a":wk<.67?"#f2b63c":"#ff6f5e";}
  var el=$("fTimer"),d=mine>=0&&disp[mine],go=d&&!d.done&&G.dl&&!G.opts.prac&&!LD.on&&!(G.ld&&G.ld[me])&&G.phase==="play"&&!G.g.wait&&!GV.flying(mine)&&!ack;
  var vs=go?"visible":"hidden";if(el.style.visibility!==vs)el.style.visibility=vs;
  if(go){var left=Math.max(0,Math.min(1,(G.dl[mine]-now)/TURN_MS));el.firstChild.style.transform="scaleX("+left+")";el.classList.toggle("low",left<.25);}
},200);

/* 바람 칸에 보이는 지금 날씨 */
var WXL={clear:"☀ 맑음",dry:"☀ 맑고 건조 · 잘 굴러요",rain:"☂ 비 · 덜 날고 덜 굴러요",windy:"≋ 강풍"};
/* ───── 시작 ───── */
$("nick").value=clean(Q.get("name")||store("g3-name")||("손님"+Math.floor(100+Math.random()*900)));
/* 힘 조절 막대는 예상 착지점(화면 가운데쯤)을 가리지 않게 바람 칸 바로 아래(가로 화면은 맨 위)에 */
function fitHud(){var h=$("hud").getBoundingClientRect().height;if(!h)return;$("map").style.top=$("wind").style.top=Math.round(h+6)+"px";var wide=innerWidth>innerHeight;$("gauge").style.top=Math.round(h+(wide?12:14+($("wind").offsetHeight||96)))+"px";$("gauge").classList.toggle("wide",wide);needW=0;}
window.G3CHAT.init({cid:me,name:myName,say:say});
N.account().then(function(a){if(!a)return;acct=a;if(room&&G&&G.phase==="lobby")room.act({t:"hello",name:clean(a.name),u:a.uid});/* 방을 먼저 만들고 로그인이 늦게 확인되면 내 계정을 방에 알림(그래야 남들이 내 꾸미기를 봄) */myLookLoad();$("nick").value=clean(a.name);$("nick").disabled=true;$("nick").title="로그인한 계정의 별명입니다";});
if(!Q.has("noassets"))SND.loadSfx("../assets/golf/sfx/",["gshot","gputt","gland","gsand","gwater","gtree","gpole","gcup","gace","good","bust","over","click"]);
SND.play("golf");sndLabel();
GV.init($("cv"),$("map"),$("pinTag")).then(function(){ldBoot();if(!G)idle();paint();setTimeout(GV.warm,400);if(GV.noaccel){var gl=document.createElement("p");gl.className="dim";gl.style.color="#f2b63c";gl.textContent="이 브라우저는 그래픽 가속이 꺼져 있어 버벅일 수 있어요. 브라우저 설정의 '시스템'에서 '그래픽 가속 사용'을 켜고 다시 시작해 주세요.";$("bSolo").parentNode.insertBefore(gl,$("bSolo"));}},function(){ldHide();say("3D 도구를 받지 못했습니다. 인터넷을 확인하고 새로고침해 주세요.");});
window.addEventListener("resize",function(){setTimeout(fitHud,50);});
new MutationObserver(fitHud).observe($("play"),{attributes:true,attributeFilter:["hidden"]});
if(Q.has("debug")) window.__g3={state:function(){return G;},room:function(){return room;},view:function(){return {vp:vp,dh:dh,ack:ack,disp:disp};},srv:function(){return sv;},me:me,swing:onSwing};
var h0=location.hash.replace("#","");
function go(){if(h0.length===5&&!NODB&&!room)joinRoom(h0);else startWatch();}
if(window.G3PVLOCK) startWatch(); else go();
window.addEventListener("g3pvopen",go);
/* 칭호·닉네임 효과를 불러오면 다시 그림 */
window.addEventListener("g3deco",function(){try{paint();}catch(e){}});
})();
