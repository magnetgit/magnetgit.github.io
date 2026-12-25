/* 다락방 비행기: 화면과 진행. 규칙은 engine.js(PL), 맵은 map.js, 3D 는 view.js(PLV).
   - 혼자 하는 게임. 새 판은 늘 동체부터. 그 판 안에서 터질 때마다 부품이 하나씩 붙고, 네 번째 비행부터 완성 비행기. 그 뒤로는 더 강해지지 않음.
   - 첫 화면에서 출발하거나 완주한 뒤 다시 하면 새 판. 부품은 저장하지 않고 최고 기록만 이 기기에 남음.
   - 현관문을 나가면 끊김 없이 집 밖으로 이어짐(내구도가 다시 참). 어디서 터져도 다락방에서 다시 출발.
   - 로그인하면 완성 비행기로 난 비행이 서버에 남아 순위와 업적이 되고, 상점에서 포인트로 산 겉모습을 장착함(_sql/plane/g3-30).
   - 아직 없는 것: 함께 하기(경주 방). */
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
var COURSE=M.build(),sv={parts:0,best:+store("pl-best")||0,runs:+store("pl-runs")||0,done:+store("pl-done")||0,inv:store("pl-inv")==="1"};
function save(){store("pl-best",String(sv.best));store("pl-runs",String(sv.runs));store("pl-done",String(sv.done));store("pl-inv",sv.inv?"1":"0");}
var R=null,acc=0,phase="home",boomAt=0,t0=0,paused=false,propT=0,bonP=0,scrT=0,flT=0,dmg=0;   /* dmg: 이번 비행에서 받은 피해 합계 */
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
function fresh(){sv.parts=0;begin();}   /* 새 판: 동체부터 */
function begin(rv){
  R=PL.newRun(COURSE,sv.parts);acc=0;dmg=0;phase="ready";paused=false;clearIn();$("card").hidden=true;$("modal").hidden=true;
  show("play");V.reset();V.setParts(R.n);if(rv)V.reveal(R.n);V.play(frame);SND.play("plane");
  document.body.classList.remove("flying");t0=Date.now();mapBar();hint();
  $("bBoost").hidden=R.n<2;
}
function hint(){
  var t="",c=touch?"화면을 끌면":"방향키나 마우스 끌기로";
  if(phase==="ready")t=(touch?"화면을 누르면":"스페이스나 클릭으로")+" 출발!";
  else if(phase==="fly")t=R.n===0?"날개가 없어 거의 조종할 수 없어요. 일단 멀리!":R.n===1?c+" 방향을 조금 바꿀 수 있어요":R.n===2?c+" 방향을, "+(touch?"가속 단추로":"스페이스로")+" 가속해요":c+" 자유롭게 날아요 · "+(touch?"가속 단추":"스페이스")+" 가속";
  $("fTurn").textContent=t;clearTimeout(flT);if(phase==="fly")flT=setTimeout(function(){$("fTurn").textContent="";},5200);
}
function mapBar(){var S=R.S,w=$("hMap").clientWidth;$("hRooms").innerHTML=S.rooms.map(function(r){var a=Math.max(0,r.z0),b=Math.min(S.len,r.z1);return '<span style="flex:'+Math.max(0,b-a)+' 0 0" data-z="'+r.z1+'"'+(r.z0===S.door?' class="dr"':"")+'>'+((b-a)/S.len*w>r.n.length*10+3?r.n:"")+'</span>';}).join("");
  var b=sv.best;$("hBest").style.display=b>5?"":"none";$("hBest").style.left=Math.min(100,b/S.len*100)+"%";}
function frame(dt){
  if(!R)return null;
  if(phase==="fly"&&!paused&&!R.dead){
    acc=Math.min(.1,acc+dt);
    while(acc>=PL.DT&&!R.dead&&!R.clear){acc-=PL.DT;var i=input(),h0=R.hp;PL.step(R,i[0],i[1],i[2]);if(R.hp<h0)dmg+=h0-R.hp;if(R.ev.length)events();}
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
    else if(e[0]==="door"){snd("pldoor");toast("현관문 통과! 내구도가 다시 찼어요");SND.play("planeout");}
    else if(e[0]==="clear")cleared();
  });
}
function rec(){var d=Math.floor(PL.dist(R)),nb=d>sv.best;if(nb)sv.best=d;return nb;}
function boomed(){
  phase="boom";document.body.classList.remove("flying");clearIn();$("fTurn").textContent="";sv.runs++;
  var nb=rec(),d=Math.floor(PL.dist(R)),old=R.n,add=sv.parts<3&&old===sv.parts;if(add)sv.parts++;save();srvSave(R);
  var r0=R;setTimeout(function(){if(R!==r0||$("play").hidden)return;card(d,nb,add);},1300);
}
function partsHtml(now){return '<div class="pts">'+PL.PARTS.map(function(p,i){return '<span class="'+(i===now?"now":i<=sv.parts?"on":"")+'">'+p.n+'</span>';}).join("")+'</div>';}
function card(d,nb,add){
  phase="card";boomAt=Date.now();var p=PL.PARTS[sv.parts],h='<h2>완전히 부서졌어요</h2><div class="big">'+d.toLocaleString()+'m</div><div class="nb">'+(nb?"새 최고 기록!":"내 최고 "+sv.best.toLocaleString()+"m")+'</div>';
  if(add){h+='<div class="new">새 부품<b>+ '+p.n+'</b><p>'+p.d+'</p></div>'+partsHtml(sv.parts);snd("plpart");}
  else h+='<p style="font-size:14px;line-height:1.5;margin:10px 0">'+tip(d)+'</p>'+guest();
  h+='<button class="btn pri" data-a="'+(add?"new":"s1")+'">'+(add?p.n+" 달고 다시 출발":"다시 출발")+'</button>';
  h+='<button class="btn ghost" data-a="home">나가기</button>';$("card").innerHTML=h;$("card").hidden=false;
}
function tip(d){return d<300?"문틀이 보이면 높이를 먼저 맞추고 가운데로 들어가요.":d<450?"식탁은 위로 넘는 길이 넓고, 밑으로 지나는 길이 빨라요.":d<640?"주전자 김은 위로 밀어 줘요. 찬장 아래로 낮게 날아 보세요.":d<790?"빨래는 푹신해서 스쳐도 덜 다쳐요. 세탁기는 피하세요!":d<900?"현관문이 바로 앞이에요. 옷걸이 사이를 조심해요.":d<1200?"나무 사이가 좁으면 위로 넘어가요. 까치는 내려올 때 방향을 바꿔요.":d<1540?"골목은 가로대 위로 갈지 아래로 갈지 미리 정해요.":"놀이터 끝의 결승문이 바로 앞이에요. 그네 사이를 조심해요.";}
function guest(){return acct||NODB?"":'<p class="dim" style="font-size:12px;margin:0 0 10px">로그인하고 날면 순위와 업적에 남아요.</p>';}
function cleared(){
  var d=Math.floor(PL.dist(R)),nb=rec();clearIn();$("fTurn").textContent="";document.body.classList.remove("flying");
  sv.done++;sv.runs++;save();srvSave(R);phase="card";boomAt=Date.now();snd("plgoal");
  $("card").innerHTML='<h2>놀이터 도착!</h2><div class="big">'+d.toLocaleString()+'m</div><div class="nb">걸린 시간 '+sec(R.f*1000/60)+'</div><p style="font-size:14px;line-height:1.5">남은 내구도 '+Math.ceil(R.hp)+' · 받은 피해 '+Math.ceil(dmg-.001)+'</p>'+guest()+'<button class="btn pri" data-a="fresh">새 판 시작</button><button class="btn ghost" data-a="home">나가기</button>';$("card").hidden=false;
}
$("card").addEventListener("click",function(e){var b=e.target.closest("[data-a]");if(!b)return;SND.sfx("click");var a=b.dataset.a;if(a==="home")home();else if(a==="fresh")fresh();else begin(a==="new");});
function home(){R=null;sv.parts=0;if(PS)propLoop(false);phase="home";clearIn();$("card").hidden=true;$("modal").hidden=true;V.reset();V.demo();show("home");note();SND.play("plane");}
function note(){$("homeNote").textContent=sv.runs?"내 최고 "+sv.best.toLocaleString()+"m · 새 판은 동체부터 시작해요":"첫 비행은 동체뿐이에요. 부서져도 괜찮아요!";}
var hk="";
function hud(){
  var S=R.S,z=Math.max(0,R.z),rm=M.roomAt(S,R.z),hp=Math.ceil(R.hp),k=Math.floor(PL.dist(R))+"|"+hp+"|"+rm.n+"|"+Math.round(R.bo)+"|"+phase;if(k===hk)return;hk=k;
  $("hMode").textContent=(rm.o?"집 밖":"집 안")+" · "+rm.n;$("hDist").textContent=Math.floor(PL.dist(R)).toLocaleString();
  var h=$("hHp");h.style.width=hp+"%";h.className=hp<30?"low":hp<60?"mid":"";$("hPos").style.left=Math.min(100,z/S.len*100)+"%";
  Array.prototype.forEach.call($("hRooms").children,function(s,i){s.className=(S.rooms[i]===rm?"on ":"")+(S.rooms[i].z0===S.door?"dr":"");});
  $("hBo").style.width=R.bo+"%";$("bBoost").classList.toggle("on",!!R.bon);
}

/* ── 첫 화면·상점·기록 ── */
function on(id,f){$(id).addEventListener("click",f);}
function modal(t,b,btn){$("mTitle").textContent=t;$("mBody").innerHTML=b;$("mBtns").innerHTML=btn;$("modal").hidden=false;}
function solo(){
  if(window.G3PVLOCK){say("미리보기는 관리자 계정으로 로그인해야 열립니다.");return;}
  modal("혼자 하기",'<p style="line-height:1.6">'+"새 판은 동체부터 시작하고, 터질 때마다 부품이 하나씩 붙어요. 네 번째 비행이면 비행기가 완성돼요."+'</p>'+partsHtml(0)+
    '<label class="opt"><input type="checkbox" id="oInv"'+(sv.inv?" checked":"")+'> 위아래 조종 뒤집기 (아래로 당기면 올라감)</label>',
    '<button class="btn pri" id="mSolo">다락방에서 출발</button>'+'<button class="btn ghost" id="mClose">닫기</button>');
}
on("bSolo",solo);
$("mBtns").addEventListener("click",function(e){var i=e.target.id;
  if(i==="mClose"){$("modal").hidden=true;paused=false;}
  else if(i==="mSolo")fresh();
  else if(i==="mQuit")home();});
$("mBody").addEventListener("change",function(e){if(e.target.id==="oInv"){sv.inv=e.target.checked;save();}});
on("bQuit",function(){if(phase==="fly"){paused=true;clearIn();modal("그만할까요?",'<p>지금 비행은 여기서 끝나요.</p>','<button class="btn pri" id="mClose">계속 날기</button><button class="btn ghost" id="mQuit">나가기</button>');}else home();});
/* ── 서버: 완성 비행기로 난 비행만 한 줄씩(_sql/plane/g3-30). 로그인했을 때만. 다른 기록과 15초 간격이 필요해서 줄을 세워 보냄 ── */
var NODB=Q.has("nodb"),acct=null,sendQ=[],sending=false;
function rpc(n,a){return N.sb().then(function(c){return c.rpc(n,a);}).then(function(r){if(r.error)throw r.error;return r.data;});}
function sec(ms){var s=Math.floor(ms/10)/100;return s>=60?Math.floor(s/60)+"분 "+(s%60).toFixed(2)+"초":s.toFixed(2)+"초";}
function srvSave(r){
  if(NODB||!acct||r.n<3)return;
  sendQ.push({p_key:"pn-"+Date.now().toString(36)+"-"+Math.floor(Math.random()*1e9).toString(36),p_d:Math.floor(PL.dist(r)),p_ms:Math.round(r.f*1000/60),p_dm:Math.min(2000,Math.ceil(dmg-.001))});pump();
}
function pump(k){
  if(sending&&!k||!sendQ.length)return;sending=true;k=k||0;
  function next(){sendQ.shift();sending=false;pump();}
  rpc("g3pn_add",sendQ[0]).then(function(){
    syncBest();next();
    return rpc("g3pn_claim",{}).then(function(x){if(x&&x.length)say("업적 달성: "+x.map(function(y){return y.name+" (+"+y.points+"P)";}).join(", "));},function(){})
      .then(function(){return rpc("claim_level_rewards",{});}).then(function(l){if(l&&l.length)say("레벨 보상: "+l.map(function(x){return x.name;}).join(", "));},function(){});
  },function(e){if(k<2&&/too fast/.test(String(e&&e.message||e)))setTimeout(function(){pump(k+1);},16000);else next();});
}
/* 계정 기록이 이 기기보다 높으면 맞춰 둠(첫 화면과 지도의 "내 최고") */
function syncBest(){if(NODB||!acct)return;rpc("g3pn_my_best",{}).then(function(a){var r=a&&a[0];if(r&&+r.best>sv.best){sv.best=+r.best;save();if(phase==="home")note();}},function(){});}

/* ── 기록 창: 순위(기간별) · 내 비행 · 업적 · 이 기기 ── */
var recTab="best",recPer="week",PERN={day:"오늘",week:"이번 주",month:"이번 달",all:"전체"};
function rkn(r){var D=window.G3DECO;return D&&r.user_id?D.nameHTML(r.name,r.user_id):esc(r.name);}
function dprep(a){return window.G3DECO&&window.G3DECO.prep&&Array.isArray(a)?window.G3DECO.prep(a.map(function(r){return r.user_id;})).then(function(){return a;}):a;}
function recOpen(){
  function tabs(id,at,o,cur,hide){return '<div class="seg" id="'+id+'" style="margin-top:6px"'+(hide?" hidden":"")+'>'+o.map(function(t){return '<button '+at+'="'+t[0]+'"'+(cur===t[0]?' class="on"':"")+'>'+t[1]+'</button>';}).join("")+'</div>';}
  modal("다락방 비행기 기록",tabs("recTabs","data-tab",[["best","순위"],["hist","내 비행"],["ach","업적"],["dev","내 최고"]],recTab)+tabs("recPer","data-per",Object.keys(PERN).map(function(k){return [k,PERN[k]];}),recPer,recTab!=="best")+
    '<div id="recBox" class="sheetwrap" style="margin-top:8px;min-height:120px"><p class="dim">불러오는 중…</p></div>','<button class="btn" id="mClose">닫기</button>');
  var tab=recTab,per=recPer,box=$("recBox");
  function put(h){if($("recBox")===box)box.innerHTML=h;}
  function none(t){put('<p class="dim">'+t+'</p>');}
  function fail(){none("기록을 불러오지 못했습니다. (인터넷 문제일 수 있어요)");}
  if(tab==="dev"){
    var h=function(b){put('<table class="sheet"><tbody><tr><td>가장 멀리</td><td class="big">'+(sv.best?sv.best.toLocaleString()+"m":"-")+'</td></tr>'+(b?'<tr><td>가장 빠른 완주</td><td class="num">'+(b.best_ms?sec(+b.best_ms):"-")+'</td></tr><tr><td>완주</td><td class="num">'+b.clears+'번</td></tr><tr><td>완성 비행기로 난 횟수</td><td class="num">'+b.games+'</td></tr>':'<tr><td>비행 횟수</td><td class="num">'+sv.runs+'</td></tr><tr><td>완주</td><td class="num">'+sv.done+'번</td></tr>')+'</tbody></table><p class="dim" style="margin-top:8px">'+(b?"로그인한 계정 기록이에요. ":acct?"":"로그인하지 않으면 이 기기에만 남아요. ")+"순위와 업적에는 네 번째 비행부터의 완성 비행기 기록만 들어가요."+'</p>');};
    h();if(acct&&!NODB)rpc("g3pn_my_best",{}).then(function(a){if(a&&a[0])h(a[0]);},function(){});return;}
  if(NODB)return none("서버를 쓰지 않는 시험 주소입니다.");
  if(tab==="hist"&&!acct)return none("로그인하면 내 비행이 남습니다.");
  if(tab==="best")rpc("g3pn_best_board",{p_period:per}).then(dprep).then(function(a){
    if(!a||!a.length)return none("아직 기록이 없습니다. 로그인하고 비행기를 완성해서 날면 순위에 들어가요.");
    put('<table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>가장 멀리</th><th>완주 시간</th><th>비행</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':"")+'><td class="num">'+(i+1)+'</td><td class="nm">'+rkn(r)+'</td><td class="big">'+(+r.best).toLocaleString()+'m</td><td class="num">'+(r.best_ms?sec(+r.best_ms):"-")+'</td><td class="num">'+r.games+'</td></tr>';}).join("")+'</tbody></table><p class="dim" style="margin-top:8px">멀리 간 순이에요. 완주한 사람끼리는 빠른 순으로 줄을 서요.</p>');
  },fail);
  else if(tab==="ach")N.sb().then(function(c){return Promise.all([c.from("achievements").select("id,name,descr,hidden,points,sort").eq("game","plane").order("sort"),acct?c.from("user_achievements").select("ach_id").eq("user_id",acct.uid):Promise.resolve({data:[]})]);}).then(function(r){
    if(r[0].error)return fail();var a=r[0].data||[],got={};(r[1].data||[]).forEach(function(x){got[x.ach_id]=1;});
    if(!a.length)return none("업적이 아직 준비 중입니다.");
    put((acct?"":'<p class="dim">로그인하면 업적을 받을 수 있습니다.</p>')+'<table class="sheet"><tbody>'+a.map(function(x){var hide=x.hidden&&!got[x.id];
      return '<tr'+(got[x.id]?' class="me"':"")+'><td>'+(got[x.id]?"✔":"")+'</td><td class="nm" style="max-width:none;white-space:normal">'+esc(hide?"숨은 업적":x.name)+'<br><small class="dim" style="font-weight:400">'+esc(hide?"해내면 알 수 있어요":x.descr)+'</small></td><td class="num">'+x.points+'P</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else rpc("g3_my_history",{p_game:"plane",p_limit:30}).then(function(a){
    if(!a||!a.length)return none("아직 완성 비행기로 난 기록이 없습니다.");
    put('<table class="sheet"><thead><tr><th>날짜</th><th>거리</th><th>시간</th><th>피해</th><th>결과</th></tr></thead><tbody>'+a.map(function(r){var d=new Date(r.at),s=r.stat||{};
      return '<tr'+(+s.pb?' class="me"':"")+'><td class="num">'+(d.getMonth()+1)+"/"+d.getDate()+'</td><td class="big">'+(+r.score||0).toLocaleString()+'m</td><td class="num">'+sec(+s.ms||0)+'</td><td class="num">'+(+s.dm||0)+'</td><td>'+(+s.pb?"최고":+s.c?"완주":"폭발")+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
}
on("bRec",recOpen);
$("mBody").addEventListener("click",function(e){var b=e.target.closest("[data-tab],[data-per]");if(!b)return;if(b.dataset.tab)recTab=b.dataset.tab;else recPer=b.dataset.per;SND.sfx("click");recOpen();});

/* ── 상점: 비행기 색(pnpaint)과 바람 줄기(pntrail). 품목은 서버 items, 포인트로 사고 g3_equip 에 장착. 겉모습만 바뀜. 기본은 누구나 ── */
var CAT={paint:{kind:"pnpaint",m:V.PAINT,put:V.paint},trail:{kind:"pntrail",m:V.TRAIL,put:V.trail}},SLOTT={pnpaint:"paint",pntrail:"trail"},ACHN={pn_clear5:"업적 ‘익숙한 항로’",pn_fast80:"업적 ‘바람을 타고’"};
var SHOP={tab:"paint",sel:{},by:{},owned:{},bal:null,busy:false,arm:null,eq:{paint:"classic",trail:"classic"}};
function wear(o){for(var t in CAT)CAT[t].put(o[t]);}
function myLook(){if(NODB||!acct)return Promise.resolve();
  return G3LOAD.wait(rpc("g3_looks",{ids:[acct.uid]}),5000).then(function(rows){var got={};(rows||[]).forEach(function(r){var t=SLOTT[r.slot],k=r.data&&r.data.k;if(t&&CAT[t].m[k])got[t]=k;});
    for(var t in CAT)SHOP.eq[t]=got[t]||"classic";if($("look").hidden)wear(SHOP.eq);},function(){});}
function shopLoad(){
  if(NODB)return Promise.resolve();
  return N.sb().then(function(c){return Promise.all([c.from("items").select("id,kind,name,price,data").in("kind",["pnpaint","pntrail"]),
      acct?rpc("g3_claim_items",{}).then(null,function(){}).then(function(){return rpc("claim_level_rewards",{}).then(null,function(){});}).then(function(){return Promise.all([c.from("owned").select("item_id").eq("user_id",acct.uid),rpc("my_points",{}).then(null,function(){return null;}),myLook()]);}):null]);})
  .then(function(r){SHOP.got=1;SHOP.by={};((r[0]&&r[0].data)||[]).forEach(function(it){var t=SLOTT[it.kind],k=it.data&&it.data.k;if(t&&CAT[t].m[k])SHOP.by[t+":"+k]=it;});
    if(r[1]){SHOP.owned={};((r[1][0]&&r[1][0].data)||[]).forEach(function(o){SHOP.owned[o.item_id]=true;});var pt=r[1][1];SHOP.bal=pt&&typeof pt.balance==="number"?pt.balance:null;}},function(){});
}
function shopState(t,k){
  var eq=SHOP.eq[t]===k,it=SHOP.by[t+":"+k];
  if(k==="classic")return {st:eq?"eq":"own",txt:eq?"장착 중":"기본",free:true};
  if(!it)return {st:"none",txt:NODB?"시험 주소":SHOP.got?"준비 중":"불러오는 중"};
  if(SHOP.owned[it.id])return {st:eq?"eq":"own",txt:eq?"장착 중":"가진 것",it:it};
  var d=it.data||{};
  if(d.ach)return {st:"rew",txt:ACHN[d.ach]||"업적 보상",it:it};
  if(d.lv)return {st:"rew",txt:"레벨 "+d.lv+" 보상",it:it};
  return {st:"buy",txt:it.price+"P",it:it};
}
function swatch(t,k){var p=CAT[t].m[k];return t==="paint"?"linear-gradient(120deg,"+p[1]+" 0 45%,"+p[2]+" 45% 72%,"+p[3]+" 72%)":"linear-gradient(115deg,#4a3a30 0 38%,"+p[1]+" 44% 50%,#4a3a30 56% 100%)";}
function lookPaint(){
  Array.prototype.forEach.call($("lkTabs").children,function(b){b.classList.toggle("on",b.dataset.t===SHOP.tab);});
  var t=SHOP.tab,sel=SHOP.sel[t],b=$("lkAct"),s=shopState(t,sel),ls=$("lkList"),sx=ls.scrollLeft;
  ls.innerHTML=Object.keys(CAT[t].m).map(function(k){var q=shopState(t,k);return '<button data-k="'+k+'" class="'+(sel===k?"on ":"")+"s-"+q.st+'"><i style="background:'+swatch(t,k)+'"></i><span>'+CAT[t].m[k][0]+'</span><small>'+q.txt+'</small></button>';}).join("");ls.scrollLeft=sx;
  $("lkBal").textContent=NODB?"시험 주소 · 칠해 보기만":!acct?"로그인하면 사고 장착할 수 있어요":SHOP.bal==null?"":"내 포인트 "+SHOP.bal.toLocaleString()+"P";
  var can=!SHOP.busy&&acct&&!NODB,short=s.st==="buy"&&SHOP.bal!=null&&SHOP.bal<s.it.price;
  b.textContent=s.st==="eq"?"장착 중":s.st==="own"?"장착":s.st!=="buy"?s.txt:!acct?"로그인하면 살 수 있어요":short?"포인트 부족 ("+s.it.price+"P)":SHOP.arm===s.it.id?"한 번 더 누르면 삽니다":"사기 "+s.it.price+"P";
  b.disabled=!can||short||(s.st!=="own"&&s.st!=="buy");
}
function lookAct(){
  var t=SHOP.tab,k=SHOP.sel[t],s=shopState(t,k),p;if(SHOP.busy||!acct||NODB)return;
  if(s.st==="buy"){
    if(SHOP.arm!==s.it.id){SHOP.arm=s.it.id;lookPaint();return;}
    p=rpc("buy_item",{item:s.it.id}).then(function(){SHOP.owned[s.it.id]=true;snd("plpart");return rpc("my_points",{});}).then(function(pt){if(pt&&typeof pt.balance==="number")SHOP.bal=pt.balance;},function(e){say("사지 못했습니다. "+(e&&e.message||""));});
  }else if(s.st==="own")p=rpc("g3_equip_set",{p_slot:CAT[t].kind,p_item:s.free?null:s.it.id}).then(function(){SHOP.eq[t]=k;SND.sfx("click");},function(e){say("장착하지 못했습니다. "+(e&&e.message||""));});
  else return;
  SHOP.busy=true;SHOP.arm=null;lookPaint();p.then(function(){SHOP.busy=false;lookPaint();});
}
on("bLook",function(){SHOP.sel=Object.assign({},SHOP.eq);SHOP.arm=null;show("look");V.look();lookPaint();shopLoad().then(function(){if(!$("look").hidden)lookPaint();});});
on("lkBack",function(){wear(SHOP.eq);V.demo();show("home");});on("lkAct",lookAct);
$("lkTabs").addEventListener("click",function(e){var b=e.target.closest("[data-t]");if(!b)return;SHOP.tab=b.dataset.t;SHOP.arm=null;SND.sfx("click");$("lkList").scrollLeft=0;lookPaint();});
$("lkList").addEventListener("click",function(e){var b=e.target.closest("[data-k]");if(!b)return;var t=SHOP.tab;SHOP.sel[t]=b.dataset.k;SHOP.arm=null;CAT[t].put(b.dataset.k);SND.sfx("click");lookPaint();});
function sndLabel(){var t=SND.label();$("bSnd").textContent=t;$("bSnd0").textContent=t;}
function sndNext(){SND.setMode(SND.mode()+1);sndLabel();SND.sfx("click");}on("bSnd",sndNext);on("bSnd0",sndNext);
$("nick").value=clean(Q.get("name")||store("g3-name")||("손님"+Math.floor(100+Math.random()*900)));
$("nick").addEventListener("change",function(){store("g3-name",clean($("nick").value));});
window.G3CHAT.init({cid:me,name:function(){return clean($("nick").value);},say:say});window.G3CHAT.setRoom(null);
N.account().then(function(a){if(!a)return;acct=a;syncBest();myLook();$("nick").value=clean(a.name);$("nick").disabled=true;$("nick").title="로그인한 계정의 별명입니다";});
sndLabel();note();show("home");
V.init($("cv")).then(function(){wear(SHOP.eq);SND.play("plane");},function(){say("3D 도구를 받지 못했습니다. 인터넷을 확인하고 새로고침해 주세요.");});
if(DBG)window.__pl={state:function(){return {R:R,phase:phase};},begin:begin,go:go,sv:sv,set:function(f){f(R);},shop:SHOP,q:sendQ,pause:function(v){paused=v;},ctl:function(x,y,b){if(x==null)drag=null;else drag={id:-1,x:x,y:y};boostB=!!b;}};
})();
