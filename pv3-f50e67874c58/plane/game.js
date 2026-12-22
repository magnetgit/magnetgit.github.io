/* 다락방 비행기: 화면과 진행. 규칙은 engine.js(PL), 맵은 map.js, 3D 는 view.js(PLV).
   - 혼자 하는 게임. 터질 때마다 부품이 하나씩 붙고(이 기기에 저장), 네 번째 비행부터 완성 비행기. 그 뒤로는 더 강해지지 않음.
   - 현관문을 나가면 2스테이지(집 밖). 2스테이지에서 터지면 거기서 다시 하거나 다락방부터 다시 할 수 있음.
   - 시험판: 서버 기록·업적·상점 구매·함께 하기는 아직 없음. */
(function(){
"use strict";
var N=window.G3NET,Q=N.Q,me=N.cid(),PL=window.PL,V=window.PLV,SND=window.G3SND,M=window.PLMAP,DBG=Q.has("debug");
var $=function(id){return document.getElementById(id);};
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null;}}
function clean(s){return String(s||"").replace(/[<>\u0000-\u001f]/g,"").trim().slice(0,10)||"손님";}
var msgT=0,toastT=0;
function say(t){var m=$("msg");m.textContent=t;m.hidden=false;clearTimeout(msgT);msgT=setTimeout(function(){m.hidden=true;},2800);}
function toast(t){var e=$("toast");e.textContent=t;e.className="on";clearTimeout(toastT);toastT=setTimeout(function(){e.className="";},2400);}
function pop(t,c){var e=$("pop");e.textContent=t;e.className="on "+(c||"");clearTimeout(e._t);e._t=setTimeout(function(){e.className="";},900);}
function show(id){["home","play","look"].forEach(function(k){$(k).hidden=k!==id;});document.body.classList.toggle("playing",id==="play");document.body.classList.toggle("looking",id==="look");if(id!=="play")document.body.classList.remove("flying");}
var ST=[null,M.build(1),M.build(2)],sv={parts:Math.max(0,Math.min(3,+store("pl-parts")||0)),best:+store("pl-best")||0,runs:+store("pl-runs")||0,done:+store("pl-done")||0,s2:+store("pl-s2")||0,paint:store("pl-paint")||"classic",inv:store("pl-inv")==="1"};
function save(){store("pl-parts",String(sv.parts));store("pl-best",String(sv.best));store("pl-runs",String(sv.runs));store("pl-done",String(sv.done));store("pl-s2",String(sv.s2));store("pl-paint",sv.paint);store("pl-inv",sv.inv?"1":"0");}
var R=null,acc=0,phase="home",boomAt=0,stageNo=1,t0=0,paused=false,propT=0,bonP=0,scrT=0,flT=0,best0=0;
var touch=matchMedia&&matchMedia("(pointer: coarse)").matches;

/* ── 소리: 파일(assets/plane/sfx)이 있으면 파일, 없으면 bgm.js 의 합성음. 프로펠러는 0.1~1.1초를 되풀이하고 속도에 따라 높낮이가 바뀜 ── */
var AST=window.PLAST||{},SF={plslide:"slide",pllaunch:"launch",plhit1:"hit1",plhit:"hit2",plhit2:"hit3",plsoft:"soft",plboom:"boom",plpart:"part",plboost:"boost",pldoor:"door",plgoal:"goal",plscrape:"scrape",plmeow:"meow",plvac:"vacuum",plpop:"pop",plcaw:"caw"},SB={plhit1:"plhit",plgoal:"pldoor",plscrape:""};
if((AST.sfx||[]).length&&!Q.has("noassets"))SND.loadSfx(AST.base+"sfx/",AST.sfx.filter(function(n){return n!=="prop";}));
function snd(k){var f=SND.files()["sfx:"+SF[k]];if(f==="ok"||f==="got")SND.sfx(SF[k]);if(f!=="ok"){k=k in SB?SB[k]:k;if(k)SND.sfx(k);}}
var PC=null,PG,PS=null,PB=null,PW=0;
function propLoop(on,rate,vol){
  if((AST.sfx||[]).indexOf("prop")<0||Q.has("noassets"))return false;
  if(on&&!PC&&!PW){PW=1;try{PC=new (window.AudioContext||window.webkitAudioContext)();PG=PC.createGain();PG.gain.value=0;PG.connect(PC.destination);
    fetch(AST.base+"sfx/prop.mp3").then(function(r){if(!r.ok)throw 0;return r.arrayBuffer();}).then(function(b){return PC.decodeAudioData(b);}).then(function(b){PB=b;},function(){PW=2;});}catch(e){PW=2;}}
  if(PW===2)return false;if(!PC||!PB)return true;
  if(on&&!PS){PS=PC.createBufferSource();PS.buffer=PB;PS.loop=true;PS.loopStart=.1;PS.loopEnd=1.1;PS.connect(PG);PS.start();if(PC.state==="suspended")PC.resume();}
  var v=on&&SND.mode()<2?vol*SND.vol("sfx")/100:0;PG.gain.setTargetAtTime(v,PC.currentTime,.12);if(PS&&on)PS.playbackRate.setTargetAtTime(rate,PC.currentTime,.15);
  if(!on&&PS){PS.stop(PC.currentTime+.6);PS=null;}return true;
}

/* ── 조작: 끌기(손가락·마우스)와 키보드 ── */
var keys={},drag=null,boostB=false;
function input(){
  var x=(keys.r?1:0)-(keys.l?1:0),y=(keys.u?1:0)-(keys.d?1:0);
  if(drag){x=x||drag.x;y=y||drag.y;}
  if(sv.inv)y=-y;return [x,y,!!(keys.b||boostB)];
}
function clearIn(){keys={};drag=null;boostB=false;$("stick").hidden=true;$("bBoost").classList.remove("on");}
function go(){
  if(phase==="ready"&&PL.launch(R)){phase="fly";snd("plslide");document.body.classList.add("flying");t0=Date.now();hint();}
}
$("tap").addEventListener("pointerdown",function(e){
  e.preventDefault();if(phase==="ready"){go();return;}
  if(phase!=="fly"||drag)return;drag={id:e.pointerId,x0:e.clientX,y0:e.clientY,x:0,y:0};
  var s=$("stick");s.style.left=e.clientX+"px";s.style.top=e.clientY+"px";s.firstElementChild.style.transform="";s.hidden=false;
});
addEventListener("pointermove",function(e){if(!drag||e.pointerId!==drag.id)return;var dx=e.clientX-drag.x0,dy=e.clientY-drag.y0,r=54,l=Math.hypot(dx,dy);
  if(l>r){dx*=r/l;dy*=r/l;}var f=function(v){var a=Math.abs(v)/r;return a<.1?0:Math.sign(v)*Math.min(1,(a-.1)/.8);};drag.x=f(dx);drag.y=-f(dy);$("stick").firstElementChild.style.transform="translate("+dx+"px,"+dy+"px)";});
function upP(e){if(drag&&e.pointerId===drag.id){drag=null;$("stick").hidden=true;}}
addEventListener("pointerup",upP);addEventListener("pointercancel",upP);addEventListener("blur",clearIn);
$("bBoost").addEventListener("pointerdown",function(e){e.preventDefault();e.stopPropagation();boostB=true;try{this.setPointerCapture(e.pointerId);}catch(_){}});
["pointerup","pointercancel","lostpointercapture"].forEach(function(k){$("bBoost").addEventListener(k,function(){boostB=false;});});
var KM={ArrowLeft:"l",KeyA:"l",ArrowRight:"r",KeyD:"r",ArrowUp:"u",KeyW:"u",ArrowDown:"d",KeyS:"d",Space:"b",ShiftLeft:"b"};
addEventListener("keydown",function(e){
  if($("play").hidden||!$("modal").hidden||e.target.closest&&e.target.closest("input,textarea"))return;var k=KM[e.code];
  if(phase==="card"&&(e.code==="Space"||e.code==="Enter")){e.preventDefault();if(!e.repeat&&Date.now()-boomAt>400){var b=$("card").querySelector(".pri");if(b)b.click();}return;}
  if(phase==="ready"&&(e.code==="Space"||e.code==="Enter")){e.preventDefault();if(!e.repeat)go();return;}
  if(k){e.preventDefault();keys[k]=1;}
});
addEventListener("keyup",function(e){var k=KM[e.code];if(k)keys[k]=0;});
document.addEventListener("visibilitychange",function(){if(document.hidden)clearIn();acc=0;});

/* ── 진행 ── */
function begin(no,rv){
  stageNo=no;R=PL.newRun(ST[no],no===2?3:sv.parts);acc=0;best0=sv.best;phase=no===2?"fly":"ready";paused=false;clearIn();$("card").hidden=true;$("modal").hidden=true;
  show("play");V.reset();V.setParts(R.n);if(rv)V.reveal(R.n);V.play(frame);SND.play(no===2?"planeout":"plane");
  document.body.classList.toggle("flying",no===2);t0=Date.now();mapBar();hint();
  $("bBoost").hidden=R.n<2;
}
function hint(){
  var t="",c=touch?"화면을 끌면":"방향키나 마우스 끌기로";
  if(phase==="ready")t=(touch?"화면을 누르면":"스페이스나 클릭으로")+" 출발!";
  else if(phase==="fly")t=R.n===0?"날개가 없어 거의 조종할 수 없어요. 일단 멀리!":R.n===1?c+" 방향을 조금 바꿀 수 있어요":R.n===2?c+" 방향을, "+(touch?"가속 단추로":"스페이스로")+" 가속해요":stageNo===2?"마당과 골목을 지나 놀이터의 결승문까지!":c+" 자유롭게 날아요 · "+(touch?"가속 단추":"스페이스")+" 가속";
  $("fTurn").textContent=t;clearTimeout(flT);if(phase==="fly")flT=setTimeout(function(){$("fTurn").textContent="";},5200);
}
function mapBar(){var S=R.S;$("hRooms").innerHTML=S.rooms.map(function(r){var a=Math.max(0,r.z0),b=Math.min(S.len,r.z1);return '<span style="flex:'+Math.max(0,b-a)+' 0 0" data-z="'+r.z1+'">'+(b-a>60?r.n:"")+'</span>';}).join("");
  var b=stageNo===1?Math.min(900,sv.best):sv.best-900;$("hBest").style.display=b>5?"":"none";$("hBest").style.left=Math.min(100,b/S.len*100)+"%";}
function frame(dt){
  if(!R)return null;
  if(phase==="fly"&&!paused&&!R.dead){
    acc=Math.min(.1,acc+dt);
    while(acc>=PL.DT&&!R.dead&&!R.clear){acc-=PL.DT;var i=input();PL.step(R,i[0],i[1],i[2]);if(R.ev.length)events();}
    var pv=Math.hypot(R.vx,R.vy,R.vz);if(R.n>=2&&!propLoop(true,.75+pv*.012+(R.bon?.12:0),.22+(R.bon?.1:0))&&(propT-=dt)<=0){propT=.12;SND.sfx("plprop");}
    if(R.scr&&pv>4&&(scrT-=dt)<=0){scrT=.5;snd("plscrape");}
    if(R.bon&&!bonP)snd("plboost");bonP=R.bon;
  }
  else if(PS)propLoop(false);
  if(R.dead&&!paused){acc=Math.min(.1,acc+dt);while(acc>=PL.DT){acc-=PL.DT;PL.after(R);}}
  hud();return {R:R,boom:!!R.dead};
}
/* 비행기를 노리는 방해꾼: 소리, 처음 만났을 때의 도움말, 맞았을 때의 말 */
var told={},WS={cat:"plmeow",vacuum:"plvac",cannon:"plaim",magpie:"plcaw"},WP={cat:"냥펀치!",vacuum:"청소기에 쿵!",cannon:"대포에 쿵!",magpie:"까치가 콕!",shot:"고무공에 퍽!"},
  WT={cat:"고양이가 노려요! 뛰어오르면 방향을 바꿔요",vacuum:"로봇 청소기가 빨아들여요! 높이 올라가요",cannon:"장난감 대포가 겨눠요! 쏘면 방향을 바꿔요",magpie:"까치가 노려요! 내려오면 방향을 바꿔요"};
function tell(t){$("fTurn").textContent=t;clearTimeout(flT);flT=setTimeout(function(){$("fTurn").textContent="";},2600);}
function events(){
  R.ev.slice().forEach(function(e){
    if(e[0]==="launch"){snd("pllaunch");}
    else if(e[0]==="hit"){if(e[2]>=1){snd(e[1]>12?"plhit2":"plhit");V.hit(R,e[1]>8?e[1]:0);if(e[2]>=8){pop("쿵! 내구도 -"+Math.round(e[2]),"bad");if(navigator.vibrate)try{navigator.vibrate(25);}catch(_){}}}}
    else if(e[0]==="knock"){if(e[1]>5)snd(e[1]>15?"plhit":"plhit1");}
    else if(e[0]==="warn"){snd(WS[e[1]]);if(!told[e[1]]){told[e[1]]=1;tell(WT[e[1]]);}}
    else if(e[0]==="leap"){snd(e[1]==="cannon"?"plpop":"plsoft");}
    else if(e[0]==="swat"){snd("plhit2");V.hit(R,10);pop(WP[e[1]]+" 내구도 -"+Math.round(e[2]),"bad");if(navigator.vibrate)try{navigator.vibrate(25);}catch(_){}}
    else if(e[0]==="soft"){snd("plsoft");}
    else if(e[0]==="boom"){snd("plboom");V.boom(R);boomed();}
    else if(e[0]==="clear")cleared();
  });
}
function rec(){var d=Math.floor(PL.dist(R)),nb=d>sv.best;if(nb)sv.best=d;return nb;}
function boomed(){
  phase="boom";document.body.classList.remove("flying");clearIn();$("fTurn").textContent="";sv.runs++;
  var nb=rec(),d=Math.floor(PL.dist(R)),old=R.n,add=stageNo===1&&sv.parts<3&&old===sv.parts;if(add)sv.parts++;save();
  var r0=R;setTimeout(function(){if(R!==r0||$("play").hidden)return;card(d,nb,add);},1300);
}
function partsHtml(now){return '<div class="pts">'+PL.PARTS.map(function(p,i){return '<span class="'+(i===now?"now":i<=sv.parts?"on":"")+'">'+p.n+'</span>';}).join("")+'</div>';}
function card(d,nb,add){
  phase="card";boomAt=Date.now();var p=PL.PARTS[sv.parts],h='<h2>완전히 부서졌어요</h2><div class="big">'+d.toLocaleString()+'m</div><div class="nb">'+(nb?"새 최고 기록!":"내 최고 "+sv.best.toLocaleString()+"m")+'</div>';
  if(add){h+='<div class="new">새 부품<b>+ '+p.n+'</b><p>'+p.d+'</p></div>'+partsHtml(sv.parts);snd("plpart");}
  else if(stageNo===1)h+='<p style="font-size:14px;line-height:1.5;margin:10px 0">'+tip(d)+'</p>';
  h+=stageNo===2?'<button class="btn pri" data-a="s2">집 밖에서 다시</button><button class="btn ghost" data-a="s1">다락방부터 다시</button>':'<button class="btn pri" data-a="'+(add?"new":"s1")+'">'+(add?p.n+" 달고 다시 출발":"다시 출발")+'</button>';
  h+='<button class="btn ghost" data-a="home">나가기</button>';$("card").innerHTML=h;$("card").hidden=false;
}
function tip(d){return d<300?"문틀이 보이면 높이를 먼저 맞추고 가운데로 들어가요.":d<450?"식탁은 위로 넘는 길이 넓고, 밑으로 지나는 길이 빨라요.":d<640?"주전자 김은 위로 밀어 줘요. 찬장 아래로 낮게 날아 보세요.":d<790?"빨래는 푹신해서 스쳐도 덜 다쳐요. 세탁기는 피하세요!":"현관문이 바로 앞이에요. 옷걸이 사이를 조심해요.";}
function cleared(){
  var d=Math.floor(PL.dist(R)),nb=rec();clearIn();document.body.classList.remove("flying");
  if(stageNo===1){sv.s2=1;save();phase="gate";snd("pldoor");toast("현관문 통과! 이제 집 밖이에요");var r0=R;setTimeout(function(){if(R===r0&&!$("play").hidden)begin(2);},1500);return;}
  sv.done++;sv.runs++;save();phase="card";boomAt=Date.now();snd("plgoal");
  $("card").innerHTML='<h2>놀이터 도착!</h2><div class="big">'+d.toLocaleString()+'m</div><div class="nb">집 안과 집 밖을 모두 지나왔어요</div><p style="font-size:14px;line-height:1.5">남은 내구도 '+Math.ceil(R.hp)+' · 완주 '+sv.done+'번째</p><button class="btn pri" data-a="s1">다락방부터 다시</button><button class="btn ghost" data-a="s2">집 밖 다시</button><button class="btn ghost" data-a="home">나가기</button>';$("card").hidden=false;
}
$("card").addEventListener("click",function(e){var b=e.target.closest("[data-a]");if(!b)return;SND.sfx("click");var a=b.dataset.a;if(a==="home")home();else if(a==="s2")begin(2);else begin(1,a==="new");});
function home(){R=null;if(PS)propLoop(false);phase="home";clearIn();$("card").hidden=true;$("modal").hidden=true;V.reset();V.demo();show("home");note();SND.play("plane");}
function note(){$("homeNote").textContent=sv.runs?"내 비행기: "+PL.PARTS.slice(0,sv.parts+1).map(function(p){return p.n;}).join(" + ")+" · 최고 "+sv.best.toLocaleString()+"m":"첫 비행은 동체뿐이에요. 부서져도 괜찮아요!";}
var hk="";
function hud(){
  var S=R.S,z=Math.max(0,R.z),rm=M.roomAt(S,R.z),hp=Math.ceil(R.hp),k=Math.floor(PL.dist(R))+"|"+hp+"|"+rm.n+"|"+Math.round(R.bo)+"|"+phase;if(k===hk)return;hk=k;
  $("hMode").textContent=S.n+" · "+rm.n;$("hDist").textContent=Math.floor(PL.dist(R)).toLocaleString();
  var h=$("hHp");h.style.width=hp+"%";h.className=hp<30?"low":hp<60?"mid":"";$("hPos").style.left=Math.min(100,z/S.len*100)+"%";
  Array.prototype.forEach.call($("hRooms").children,function(s,i){s.className=S.rooms[i]===rm?"on":"";});
  $("hBo").style.width=R.bo+"%";$("bBoost").classList.toggle("on",!!R.bon);
}

/* ── 첫 화면·상점·기록 ── */
function on(id,f){$(id).addEventListener("click",f);}
function modal(t,b,btn){$("mTitle").textContent=t;$("mBody").innerHTML=b;$("mBtns").innerHTML=btn;$("modal").hidden=false;}
function solo(){
  if(window.G3PVLOCK){say("미리보기는 관리자 계정으로 로그인해야 열립니다.");return;}
  modal("혼자 하기",'<p style="line-height:1.6">'+(sv.parts<3?"터질 때마다 부품이 하나씩 붙어요. 네 번째 비행이면 비행기가 완성돼요.":"비행기가 완성됐어요. 가구를 피해 현관문까지 날아가 보세요.")+'</p>'+partsHtml(sv.parts)+
    '<label class="opt"><input type="checkbox" id="oInv"'+(sv.inv?" checked":"")+'> 위아래 조종 뒤집기 (아래로 당기면 올라감)</label>',
    '<button class="btn pri" id="mSolo">다락방에서 출발</button>'+(sv.s2?'<button class="btn" id="mS2">집 밖에서 출발</button>':"")+(sv.parts?'<button class="btn ghost" id="mReset">동체부터 다시 키우기</button>':"")+'<button class="btn ghost" id="mClose">닫기</button>');
}
on("bSolo",solo);
$("mBtns").addEventListener("click",function(e){var i=e.target.id;
  if(i==="mClose"){$("modal").hidden=true;paused=false;}
  else if(i==="mSolo")begin(1);else if(i==="mS2")begin(2);
  else if(i==="mReset"){sv.parts=0;save();note();solo();say("동체만 남기고 처음부터 다시 키워요. 최고 기록은 그대로예요.");}
  else if(i==="mQuit")home();});
$("mBody").addEventListener("change",function(e){if(e.target.id==="oInv"){sv.inv=e.target.checked;save();}});
on("bQuit",function(){if(phase==="fly"||phase==="gate"){paused=true;clearIn();modal("그만할까요?",'<p>지금 비행은 여기서 끝나요.</p>','<button class="btn pri" id="mClose">계속 날기</button><button class="btn ghost" id="mQuit">나가기</button>');}else home();});
on("bRec",function(){modal("다락방 비행기 기록",'<table class="sheet"><tbody><tr><td>가장 멀리</td><td class="big">'+(sv.best?sv.best.toLocaleString()+"m":"-")+'</td></tr><tr><td>비행 횟수</td><td class="num">'+sv.runs+'</td></tr><tr><td>완주</td><td class="num">'+sv.done+'</td></tr></tbody></table><p class="dim" style="margin-top:8px">시험판이라 이 기기에만 남아요. 순위와 업적은 준비 중이에요.</p>','<button class="btn" id="mClose">닫기</button>');});
function lookPaint(){$("lkList").innerHTML=Object.keys(V.PAINT).map(function(k){var p=V.PAINT[k];return '<button data-k="'+k+'"'+(sv.paint===k?' class="on"':'')+'><i style="background:linear-gradient(120deg,'+p[1]+' 0 45%,'+p[2]+' 45% 72%,'+p[3]+' 72%)"></i>'+p[0]+'</button>';}).join("");}
on("bLook",function(){show("look");V.look();lookPaint();});on("lkBack",function(){V.demo();show("home");});
$("lkList").addEventListener("click",function(e){var b=e.target.closest("[data-k]");if(!b)return;sv.paint=b.dataset.k;save();V.paint(sv.paint);SND.sfx("click");lookPaint();});
function sndLabel(){var t=SND.label();$("bSnd").textContent=t;$("bSnd0").textContent=t;}
function sndNext(){SND.setMode(SND.mode()+1);sndLabel();SND.sfx("click");}on("bSnd",sndNext);on("bSnd0",sndNext);
$("nick").value=clean(Q.get("name")||store("g3-name")||("손님"+Math.floor(100+Math.random()*900)));
$("nick").addEventListener("change",function(){store("g3-name",clean($("nick").value));});
window.G3CHAT.init({cid:me,name:function(){return clean($("nick").value);},say:say});window.G3CHAT.setRoom(null);
N.account().then(function(a){if(!a)return;$("nick").value=clean(a.name);$("nick").disabled=true;$("nick").title="로그인한 계정의 별명입니다";});
sndLabel();note();show("home");
V.init($("cv")).then(function(){V.paint(sv.paint);SND.play("plane");},function(){say("3D 도구를 받지 못했습니다. 인터넷을 확인하고 새로고침해 주세요.");});
if(DBG)window.__pl={state:function(){return {R:R,phase:phase};},begin:begin,go:go,sv:sv,set:function(f){f(R);},pause:function(v){paused=v;},ctl:function(x,y,b){if(x==null)drag=null;else drag={id:-1,x:x,y:y};boostB=!!b;}};
})();
