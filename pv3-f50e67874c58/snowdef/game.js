/* 눈고개 수비대: 판 진행·입력·화면 연결. 규칙은 engine.js(SD), 3D 는 view.js(SV), 게임 안 화면 조각은 ui.js(SU).
   - 혼자 하는 게임. "관전 허용"이면 공개 방으로 열고 판 상태를 1초마다 보냄. 보는 사람은 받은 상태를 제 기기에서 이어 돌림.
   - 저장: 이 기기(localStorage sd-run)에 저절로. 전투 중에도 저장되고, 지면 지움.
   - 서버 기록(순위·업적·포인트)은 아직 붙이지 않음(_sql/snowdef 초안). 상점은 무료 주인공 고르기만. */
(function(){
"use strict";
var SD=window.SD,SV=window.SV,SU=window.SU,N=window.G3NET,Q=N.Q,me=N.cid(),SND=window.G3SND,SS=window.SDSND;
var DBG=Q.has("debug"),NODB=Q.has("nodb");
var acct=null,room=null,G=null,S=null,host=false,watch=null,msgT=0,ready=false;
var speed=1,paused=false,acc=0,lastPh="",lastW=0,lastSave=0,lastPub=0,lastRun="";
var ui={card:null,tw:null,tab:"mob",open:null,g:0,bld:null,sk:-1,forge:null,arm:null,ghost:null,hov:null,iopen:false};
var $=function(id){return document.getElementById(id);};
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function store(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch(e){return null;}}
function jget(k,d){try{return JSON.parse(store(k))||d;}catch(e){return d;}}
function clean(s){return String(s||"").replace(/[<>\u0000-\u001f]/g,"").trim().slice(0,10)||"손님";}
function myName(){return clean($("nick").value);}
function say(t){var m=$("msg");m.textContent=t;m.hidden=false;clearTimeout(msgT);msgT=setTimeout(function(){m.hidden=true;},2800);}
function html(el,h){if(el._h!==h){el._h=h;el.innerHTML=h;return true;}return false;}
function on(id,ev,f){$(id).addEventListener(ev,f);}
function mob(){return innerWidth<800;}
var HERO={fox:"여우",bear:"곰",rabbit:"토끼",panda:"판다",leopard:"표범",husky:"허스키"};
function myHero(){var a=store("sd-an");return HERO[a]?a:"fox";}

/* ───── 들어가기·나가기 ───── */
function locked(){if(window.G3PVLOCK){say("미리보기는 관리자 계정으로 로그인해야 열립니다.");return true;}return false;}
function saved(){return SD.unpack(store("sd-run")||"");}
function save(){if(host&&S){if(S.ph==="over")store("sd-run",null);else store("sd-run",SD.pack(S));lastSave=Date.now();}}
function reduce(g,from,a){
  if(a.t==="run"){if(from!==g.host)return false;g.run=a.run;g.sp=a.sp;g.ps=a.ps;g.ts=Date.now();g.phase=a.over?"over":"play";return true;}
  return false;                                   /* 앉을 자리는 하나뿐: 들어오는 사람은 모두 관전 */
}
function makeRoom(){
  store("g3-name",myName());
  return new N.Room({game:"snowdef",cid:me,name:myName(),uid:function(){return acct?acct.uid:null;},reduce:reduce,tick:function(){return false;},
    onState:function(g){G=g;onState();},onChat:function(p){window.G3CHAT.onRoomMsg(p);},onError:function(m){if(host&&S&&room&&!G.solo)alone();else{say(m);leave();}}});
}
/* 내가 하는 판은 연결이 끊겨도 멈추지 않음: 관전만 닫고 혼자 판으로 이어 감 */
function alone(){
  var g=Object.assign({},G,{pub:false,solo:true,code:"",run:SD.pack(S)}),old=room;room=null;try{old.leave();}catch(e){}
  if(location.hash)history.replaceState(null,"",location.pathname+location.search);
  room=makeRoom();room.solo_(g);window.G3CHAT.setRoom(null);say("연결이 끊겨 관전 없이 이어서 해요.");
}
function stopWatch(){if(watch){watch.close();watch=null;}}
function begin(run){
  if(locked()||!ready||room) return;
  stopWatch();
  var b=new Uint32Array(1);try{crypto.getRandomValues(b);}catch(e){b[0]=Math.floor(Math.random()*4294967296);}
  S=run||SD.newRun(1+b[0]%999999,{an:myHero(),wp:"ball"});S.h.an=myHero();host=true;
  var pub=$("oPub").checked&&!(NODB&&N.MODE!=="bc");
  var g={v:1,host:me,code:"",pub:pub,solo:!pub,phase:"play",players:[{id:me,name:myName(),bot:0,u:acct?acct.uid:null}],run:SD.pack(S),sp:1,ps:0,ts:Date.now()};
  room=makeRoom();SV.reset();SD.take();resetUI();
  if(pub){var c=N.newCode();room.create(g,c);window.G3CHAT.setRoom(room);room.advertise({code:c,name:myName(),n:1,st:1});}
  else{room.solo_(g);window.G3CHAT.setRoom(null);}
  save();SND.play("sdcalm");
}
function joinRoom(code){
  code=String(code||"").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,5);
  if(code.length<5||locked()||room) return;
  if(NODB&&N.MODE!=="bc"){say("서버를 쓰지 않는 시험 주소라서 방에 들어갈 수 없습니다.");return;}
  stopWatch();host=false;N.wantWatch=1;room=makeRoom();room.join(code);location.hash=code;window.G3CHAT.setRoom(room);say("관전하러 들어가는 중…");
}
function leave(){
  if(host)save();
  if(room){room.leave();room=null;}
  window.G3CHAT.setRoom(null);G=null;S=null;host=false;lastPh="";paused=false;
  if(location.hash) history.replaceState(null,"",location.pathname+location.search);
  closeAll();document.body.classList.remove("sdwatch");show("home");menuScene();paintHome();startWatch();SND.play("sdcalm");
}
function onState(){                                /* 방 상태가 바뀜: 보는 사람은 여기서 판을 받음 */
  if(!G)return;show("play");
  if(host)return;
  document.body.classList.add("sdwatch");
  if(G.run&&G.run!==lastRun){lastRun=G.run;var n=SD.unpack(G.run);if(n){var big=!S||S.seed!==n.seed||S.w!==n.w||S.ph!==n.ph;S=n;speed=G.sp||1;paused=!!G.ps;acc=0;if(big&&lastPh==="")SV.reset();}}
}
var goneAt=0;
setInterval(function(){
  if(!room||!G)return;var now=Date.now();
  if(host){
    if(S&&S.ph!=="over"&&(S.ph==="def"||S.ph==="off")&&now-lastSave>2000)save();
    if(!G.solo&&S&&now-lastPub>950){lastPub=now;var see=Object.keys(room.present||{}).length>1;
      if(see||S.ph==="over")push();else{G.run=SD.pack(S);G.sp=speed;G.ps=paused?1:0;}}
  }else if(room.present&&!room.present[G.host]){if(!goneAt)goneAt=now;else if(now-goneAt>9000){goneAt=0;say("하던 사람이 나가서 관전을 마쳤어요.");leave();}}
  else goneAt=0;
},500);
function push(){if(room&&host&&S&&!G.solo){room.act({t:"run",run:SD.pack(S),sp:speed,ps:paused?1:0,over:S.ph==="over"});if(G)room.advertise(G.pub&&G.phase!=="over"?{code:G.code,name:myName(),n:1,st:1}:null);}}
function startWatch(){
  if(NODB&&N.MODE!=="bc"||watch) return;
  watch=N.watchRooms("snowdef",me,function(list){
    html($("rooms"),list.length?list.slice(0,12).map(function(r){return '<button class="btn sm" data-code="'+esc(r.code)+'"><span>'+esc(r.name)+'의 방 · 수비 중</span><span>관전</span></button>';}).join(""):'<p class="dim">지금 열려 있는 방이 없습니다.</p>');
  });
}

/* ───── 판 진행 ───── */
function A(a){if(!host||!S)return false;var r=SD.act(S,a);if(r)dirty=true;return r;}
var dirty=true;
function frame(dt){
  if(!S)return null;
  var d=0;
  if(!paused&&!stopHidden){d=dt*(S.ph==="def"||S.ph==="off"?speed:1);
    if(S.ph==="def"||S.ph==="off"){acc=Math.min(.5,acc+d);var p=S.ph;while(acc>=SD.DT){acc-=SD.DT;SD.step(S);if(S.ph!==p)break;}}}
  var ev=SD.take();if(ev.length)heard(ev);
  if(room)hud(dt);
  return {S:S,dt:d,ev:ev};
}
var stopHidden=false;
/* 소리: 파일이 온 캐릭터는 그 소리, 없으면 만든 소리 */
var SHK={peng:"sdarrow",squ:"sdshot",beav:"sdboom",racc:"sddrum",ott:"sdhook",alp:"sddrum",wal:"sdhit",deer:"sdsteam"};
function heard(ev){
  if(!room)return;
  ev.forEach(function(e){
    switch(e.e){
      case "atk":SS.play(vfile(e.k,"attack")||SHK[e.k]||"sdshot",e.k==="squ"?90:70);break;
      case "beam":SS.play("sdpour",520);break;case "chain":if(!(e.foe?SS.has("eb_bolt_attack"):own("racc")))SS.play("sdzap",120);break;case "cone":if(!own(e.k))SS.play("sdsteam",160);break;
      case "boom":SS.play(e.k==="staff"?"sdice":"sdboom",90);break;
      case "hatk":SS.play({ball:"sdshot",sling:"sdarrow",glaive:"sdhit",blaster:"sdboom",staff:"sdice"}[e.k],80);break;
      case "mdie":var q="mb_"+e.k+"_down";SS.play(SS.has(q)?q:"sddown",70);break;
      case "tdown":case "udown":SS.play(vfile(e.k||kOf(e.id),e.k==="log"?"break":"down")||"sddown",70);break;
      case "ghit":case "bhit":var gh=e.e==="ghit"?"ob_gate_hit":"ob_base_hit";SS.play(SS.has(gh)?gh:"sdgate",140);break;case "gbreak":if(!SS.has("ob_gate_break"))SS.play("sdbreak",200);break;case "bdie":var bb="eb_"+e.k+"_break";SS.play(SS.has(bb)?bb:"sdbreak",200);break;
      case "skill":SS.play("sdskill");break;case "batk":var ba="eb_"+e.k+"_attack";SS.play(SS.has(ba)?ba:e.k==="bolt"?"sdzap":e.k==="cata"?"sdboom":"sdice",120);break;
      case "defwin":case "offwin":SS.play("sdwin");break;case "over":SS.play("sdlose");break;
    }});
}
function kOf(id){var L=S.T.concat(S.off?S.off.U:[]),i;for(i=0;i<L.length;i++)if(L[i].id===id)return L[i].k;return "";}
/* 변종 소리가 있으면 그것, 없으면 기본 동물 소리 */
function vname(k){return "tw_"+k+"_"+((S.up[k]||{}).v||"-");}
function own(k){return SS.has(vname(k)+"_attack");}
function vfile(k,a){var f=vname(k)+"_"+a;if(SS.has(f))return f;f="tw_"+k+"_"+a;return SS.has(f)?f:null;}
function mfile(id,a){var L=S.M.concat(S.off?S.off.G:[]),i;for(i=0;i<L.length;i++)if(L[i].id===id){var f="mb_"+L[i].k+"_"+a;return SS.has(f)?f:null;}return null;}
/* 몹 공격 소리: 동작을 고른 쪽(view)이 알려 줌 */
SV.onmatk=function(n,c){if(!room)return;var f=n+"_"+c;if(!SS.has(f))f=c==="roar"?"":n+"_attack";if(f)SS.play(SS.has(f)?f:"sdhit",120);};
SV.onhit=function(n){if(!SS.has(n+"_hit"))n=n.replace(/_[ab]$/,"");if(room&&SS.has(n+"_hit"))SS.play(n+"_hit",110);};
SV.onbld=function(n,a,ix){n+="_"+a;if(room&&SS.has(n))SS.play(n,a==="hit"?230:120,ix);};   /* 상대 건물: 맞음·상함·둥지와 등대가 힘쓸 때 */
SV.oncoin=function(x,z,b){if(!room||$("play").hidden)return;var p=SV.proj(x,1.6,z);if(!p.ok)return;floatAt(p.x,p.y,"+"+b);};
var coins=[];
function floatAt(x,y,t){var d=coins.length<14?document.createElement("div"):coins.shift();d.className="cg";d.textContent=t;d.style.cssText="opacity:1;margin-top:0;left:"+Math.round(x-12)+"px;top:"+Math.round(y)+"px;transition:none";$("labels").appendChild(d);coins.push(d);void d.offsetWidth;d.style.transition="";d.style.opacity=0;d.style.marginTop="-34px";}

/* ───── 단계가 바뀔 때 ───── */
var banT=0;
function ban(t,s,p,ic,ms){var b=$("ban");b.className=ic?"cold":"";b.querySelector("b").textContent=t;b.querySelector("span").textContent=s||"";b.querySelector("p").textContent=p||"";void b.offsetWidth;b.classList.add("on");clearTimeout(banT);banT=setTimeout(function(){b.classList.remove("on");},ms||2400);}
function resetUI(){ui.card=ui.tw=ui.bld=ui.forge=ui.arm=ui.open=null;ui.sk=-1;ui.g=0;ui.tab="mob";ui.iopen=false;lastPh="";speed=1;paused=false;acc=0;dirty=true;closeAll();}
function closeAll(){document.body.classList.remove("sdend","sdintel","sdforge");["forge","end","ask","stopv","ghost","info"].forEach(function(k){$(k).hidden=true;});$("modal").hidden=true;askF=null;ui.forge=null;ui.ghost=null;clearMarks();$("labels").textContent="";coins=[];spL=[];$("ban").classList.remove("on");}
function clearMarks(){var M=SV.mark;M.spots=M.range=M.paths=M.nodes=M.aim=M.bad=M.info=M.lanes=null;M.sel=null;}
function phase(){
  var from=lastPh,ph=S.ph;lastPh=ph;lastW=S.w;dirty=true;
  ui.card=ui.tw=ui.bld=null;ui.iopen=false;document.body.classList.remove("sdintel","sdinfo");ui.sk=-1;acc=0;$("info").hidden=true;clearMarks();spawnLabels();
  var B=document.body.classList;B.toggle("sdplace",ph==="place");B.toggle("sdplan",ph==="plan");B.toggle("sdoff",ph==="off");
  $("hC").classList.toggle("atk",ph==="plan"||ph==="off");
  if(ph==="place"){SV.set("place");preload();
    if(from==="off")ban((S.w-1)+"웨이브 돌파!","번 돈 "+SU.n(S.last&&S.last.earn||0),"산장이 조금 고쳐졌어요. 타워는 다시 세우고, 강화는 그대로예요.",0,3600);
    else if(from==="")ban(S.w+"웨이브","고갯길을 지킬 타워를 세워요","",0,2000);SND.play("sdcalm");}
  else if(ph==="def"){SV.set("def");SV.mark.dest=1;ban("적이 와요!",S.w+"웨이브 방어","",1,1700);SS.play("sdhorn");SND.play("sdwar");}
  else if(ph==="plan"){SV.set("plan");preload();ui.g=0;ban("방어 성공!","번 돈 "+SU.n(S.last&&S.last.earn||0),"이제 얼음 성채를 칠 차례예요",0,3000);SND.play("sdcalm");}
  else if(ph==="off"){SV.set("off");ban("공격 시작!","건물을 모두 부숴요","",1,1700);SS.play("sdhorn");SND.play("sdoff");}
  else if(ph==="over"){finish();}
  if(host){save();push();}
  if(ph==="plan"||ph==="place")SV.cam.d=SV.cam.td;
}
function preload(){var W=SD.waveOf(S.seed,S.w),L=SD.TL.map(function(k){var v=(S.up[k]||{}).v;return "tw_"+k+(v?"_"+v:"");});W.sum.forEach(function(x){L.push("mb_"+x.k);});if(S.ph==="plan"||S.w>1)SD.campOf(S.seed,S.w).B.forEach(function(b){L.push("eb_"+b.k);});SV.preload(L.filter(function(x,i){return L.indexOf(x)===i;}));}
var endT=0;
function finish(){
  if(!host){endT=setTimeout(function(){if(S&&S.ph==="over")showEnd(false,0);},1500);return;}
  store("sd-run",null);var w=SD.cleared(S),b=+store("sd-best")||0,neu=w>b;if(neu)store("sd-best",String(w));
  var H=jget("sd-hist",[]);H.unshift({t:Date.now(),w:w,k:S.st.kill,s:Math.round(S.play),y:S.why});store("sd-hist",JSON.stringify(H.slice(0,20)));
  clearTimeout(endT);endT=setTimeout(function(){if(S&&S.ph==="over")showEnd(neu&&w>0,Math.max(b,w));},1900);
}
function showEnd(neu,best){$("end").innerHTML=SU.end(S,best,neu,host);$("end").hidden=false;document.body.classList.add("sdend");}

/* ───── 화면 그리기(값이 바뀔 때만 고침) ───── */
var hudT=0,seen=jget("sd-seen",{});
function hud(dt){
  if($("play").hidden)return;
  if(lastPh!==S.ph||lastW!==S.w)phase();
  var ph=S.ph;
  labelsPos();
  hudT-=dt;if(hudT>0&&!dirty)return;hudT=.12;
  txt("wNo",S.w);txt("cN",SU.n(S.money));
  wid("gB",S.gate/SD.GATEHP);wid("bB",S.base/SD.BASEHP);txt("gN",S.gate<=0?"부서짐":Math.ceil(S.gate));txt("bN",Math.ceil(S.base));
  var t="",s="",f=0;
  if(ph==="place"){t="배치";s=host?"준비되면 배치 완료를 눌러요":"타워를 고르는 중";}
  else if(ph==="def"){var all=ui.tot&&ui.tot.w===S.w?ui.tot.n:(ui.tot={w:S.w,n:SD.waveOf(S.seed,S.w).Q.length}).n,left=S.Q.length+S.M.length;t="방어";s="남은 적 "+left;f=1-left/all;}
  else if(ph==="plan"){t="공격 준비";s="길과 조를 정해요";}
  else if(S.off){var liv=S.off.B.filter(function(b){return b.hp>0;}).length;t="공격";s="남은 건물 "+liv+" · "+Math.max(0,Math.ceil(S.off.left))+"초";f=1-liv/S.off.B.length;}
  else t="끝";
  txt("hPh",t);txt("hSub",s);$("hPg").firstChild.style.width=(f*100).toFixed(1)+"%";$("hPg").style.visibility=ph==="def"||ph==="off"?"":"hidden";
  $("intel").hidden=ph!=="place";$("tray").hidden=ph!=="place"||!host;$("plan").hidden=ph!=="plan"||!host;$("fight").hidden=!(ph==="def"||ph==="off")||!host;
  if(ph==="place"&&dirty)paintPlace();
  if(ph==="plan"&&dirty)paintPlan();
  if(ph==="def"||ph==="off")paintFight();
  hint();dirty=false;
}
function txt(id,v){var e=$(id);v=String(v);if(e._t!==v){e._t=v;e.textContent=v;}}
function wid(id,f){f=(Math.max(0,Math.min(1,f))*100).toFixed(1)+"%";var e=$(id);if(e._w!==f){e._w=f;e.style.width=f;}}
function hint(){
  var h="",ph=S.ph;
  if(!host)h="관전 중";
  else if(ph==="place"){
    if(ui.card)h=SD.TK[ui.card].road?"빛나는 길목을 누르면 세워요":"빛나는 자리를 누르면 세워요";
    else if(ui.tw)h="";
    else h=S.T.length?"":mob()?"타워를 누르거나 끌어서 빛나는 자리에 놓아요":"타워를 끌어다 빛나는 자리에 놓거나, 누르고 자리를 골라요";
  }else if(ph==="def")h=S.t<9&&S.w<3?"바닥을 누르면 주인공이 그리로 가요. 공격은 저절로 해요":"";
  else if(ph==="off")h=ui.sk>=0?SD.SK[ui.sk].job:S.t<9&&S.w<3?"아래 기술을 고르고 도울 곳을 눌러요":"";
  html($("hint"),h);
}
function paintPlace(){
  html($("intel"),SU.intel(S,ui.tab,ui.open,seen));$("intel").classList.toggle("show",ui.iopen);document.body.classList.toggle("sdintel",ui.iopen);
  if(host){
    var T=$("tray");if(!T.firstChild)T.innerHTML='<div class="tL"></div><div class="tR"><button class="gb" id="iBtn" data-a="intel"></button><button class="gb" data-a="forge">'+SU.ic("up")+'강화</button><button class="go" data-a="go"></button></div>';
    html(T.querySelector(".tL"),SU.tray(S,ui.card));
    html($("iBtn"),SU.ic("eye")+(ui.iopen?"닫기":"적 정보"));
    var g=T.querySelector(".go");html(g,'<span>배치 완료</span><small>타워 '+beasts()+'개</small>');g.disabled=!beasts();
  }
  placeMarks();
}
function beasts(){return S.T.filter(function(t){return !SD.TK[t.k].dev;}).length;}
function twOf(id){for(var i=0;i<S.T.length;i++)if(S.T[i].id===id)return S.T[i];return null;}
function freeSpots(k,not){var rd=!!SD.TK[k].road;return SD.SPOT.filter(function(s){return !!s.road===rd&&!S.T.some(function(t){return t.sp===s.i&&t.id!==not;});}).map(function(s){return s.i;});}
function placeMarks(){                             /* 자리·사거리·길 표시 */
  var M=SV.mark,t=ui.tw&&twOf(ui.tw),k=ui.card||(ui.ghost&&ui.ghost.k)||(t&&t.k),W=SD.waveOf(S.seed,S.w),sp=null;
  M.lanes=W.sum.reduce(function(a,x){var r=x.r+(SD.MK[x.k].fly?3:0);if(a.indexOf(r)<0)a.push(r);return a;},[]);
  M.spots=k&&host?freeSpots(k,t&&t.id):null;M.sel=null;M.range=null;
  if(ui.ghost)sp=ui.ghost.sp;else if(ui.hov!=null&&k)sp=ui.hov;else if(t)sp=t.sp;
  if(sp!=null&&k){var s=SD.seat(k,SD.SPOT[sp]),q=SD.stat(S,k);M.sel=sp;M.range={x:s.x,z:s.z,R:q.R,MIN:q.MIN,cover:SD.cover(s.x,s.z,q.R,q.MIN,W.rn)};}
  var inf=$("info"),show=k&&host&&!(ui.ghost&&mob());inf.hidden=!show;document.body.classList.toggle("sdinfo",!!show);if(show)html(inf,SU.info(S,k,t&&!ui.card?t:null));
}
/* 길 어귀의 "누가 몇 마리" 표 */
var spL=[];
function spawnLabels(){spL.forEach(function(q){q.el.remove();});spL=[];if(S.ph!=="place")return;
  SU.spawn(S).forEach(function(q){var d=document.createElement("div");d.innerHTML=q.h;$("labels").appendChild(d);spL.push({el:d,r:q.r});});}
function labelsPos(){if(!spL.length)return;var W=innerWidth,top=mob()?172:innerHeight<481?104:132,L=[];
  spL.forEach(function(q){var p=SD.RT[q.r].p[Math.min(14,SD.RT[q.r].p.length-1)],s=SV.proj(p[0],1.5,p[1]),w=q.w||(q.w=q.el.firstChild.offsetWidth),h=27;L.push({q:q,x:Math.max(w/2+(mob()||innerHeight<481?6:296),Math.min(W-w/2-6,s.x)),y:Math.max(top,s.y),w:w,h:h});});
  L.sort(function(a,b){return a.x-b.x;});
  for(var i=1;i<L.length;i++)for(var j=0;j<i;j++)if(Math.abs(L[i].x-L[j].x)<(L[i].w+L[j].w)/2+4&&Math.abs(L[i].y-L[j].y)<52)L[i].y=L[j].y+54;
  L.forEach(function(a){a.q.el.style.transform="translate("+Math.round(a.x)+"px,"+Math.round(a.y)+"px)";});}
/* 공격 준비 */
function paintPlan(){
  html($("plan"),SU.plan(S,ui.g));
  var O=S.off,M=SV.mark,G2=[0,1].filter(function(g){return O.U.some(function(u){return u.g===g;});}),two=G2.length>1,p=O.path[ui.g],last=p[p.length-1],nx=[];
  M.paths=G2.map(function(g){return {p:O.path[g],c:g?"#3fd0b8":"#ffa52e",o:two?(g?.45:-.45):0};});
  if(G2.indexOf(ui.g)<0)M.paths.push({p:p,c:ui.g?"#3fd0b8":"#ffa52e",o:0});
  O.N.forEach(function(n,i){if(i!==last&&p.indexOf(i)<0&&SD.linked(O,last,i))nx.push(i);});M.nodes=O.N[last].end?[]:nx;
  M.bad=G2.every(function(g){return SD.pathDone(O,g);})?SD.uncovered(O):null;M.info=ui.bld;
  var b=ui.bld&&O.B.filter(function(q){return q.id===ui.bld;})[0];$("info").hidden=!b;if(b)html($("info"),SU.bld(b,O.dm));
}
function tapPlan(cx,cy){
  var O=S.off,best=-1,bd=mob()?34:30,i,d,p;
  O.N.forEach(function(n,i){p=SV.proj(n.x,0,n.z);d=Math.hypot(p.x-cx,p.y-cy);if(d<bd){bd=d;best=i;}});
  if(best<0){var g=SV.pick(cx,cy),h=null;bd=1e9;O.B.forEach(function(b){var q=SV.proj(b.x,b.k==="citadel"?3:1.3,b.z),dd=Math.min(Math.hypot(q.x-cx,q.y-cy)/18,g?Math.hypot(b.x-g.x,b.z-g.z):99);if(dd<(b.k==="citadel"?4:2.2)&&dd<bd){bd=dd;h=b.id;}});ui.bld=h===ui.bld?null:h;dirty=true;if(h)SND.sfx("click");return;}
  var P=O.path[ui.g].slice(),at=P.indexOf(best);
  if(at>=0)P=P.slice(0,at===P.length-1&&at>0?at:at+1);
  else P=P.concat(walkTo(O,P[P.length-1],best));
  if(A({t:"path",g:ui.g,p:P}))SS.play("sdpick");
}
function walkTo(O,a,b){var from={},q=[a],c;from[a]=-1;while(q.length){c=q.shift();if(c===b)break;for(var i=0;i<O.N.length;i++)if(from[i]===undefined&&SD.linked(O,c,i)){from[i]=c;q.push(i);}}if(from[b]===undefined)return [];var r=[];for(c=b;c!==a;c=from[c])r.unshift(c);return r;}
/* 전투 */
var WPK=Object.keys(SD.WP),SKC=["#ffd27a","#ff9a5c","#8ff6ff","#dfe6ff"],SKK=["Q","W","E","R"];
function paintFight(){
  var off=S.ph==="off";
  html($("fHero"),off?"":'<div><p class="wpN">'+SD.WP[S.h.wp].n+' · '+SD.WP[S.h.wp].job+'</p><div>'+WPK.map(function(k,i){return '<button class="wp'+(S.h.wp===k?" on":"")+'" data-w="'+k+'" aria-label="'+SD.WP[k].n+'">'+SU.ic(k)+'<small>'+["눈구슬","새총","글레이브","블래스터","지팡이"][i]+'</small></button>';}).join("")+'</div></div>');
  var K=$("fSk");
  if(!off)html(K,"");else{if(!K.firstChild)html(K,SD.SK.map(function(s,i){return '<button class="sk" data-s="'+i+'" style="--k:'+SKC[i]+'"><kbd>'+SKK[i]+'</kbd>'+SU.ic(s.k)+'<small>'+s.n+'</small><u></u><b></b></button>';}).join(""));
    SD.SK.forEach(function(s,i){var b=K.children[i],c=S.off.sk[i];b.classList.toggle("on",ui.sk===i);b.children[3].style.height=(c>0?c/s.cd*100:0)+"%";var t=c>0?String(Math.ceil(c)):"";if(b.children[4]._t!==t)b.children[4].textContent=b.children[4]._t=t;});}
  html($("bSpd"),"<b>×"+speed+"</b>");$("bSpd").setAttribute("aria-label","빠르기 "+speed+"배");html($("bPause"),SU.ic(paused?"play":"pause"));$("bPause").setAttribute("aria-label",paused?"이어서 하기":"잠시 멈춤");
}
function setPause(p){if(!host||!S||S.ph!=="def"&&S.ph!=="off")p=false;paused=p;$("stopv").hidden=!p;hudT=0;}
function castAt(cx,cy){var p=SV.pick(cx,cy),i=ui.sk;ui.sk=-1;SV.mark.aim=null;hudT=0;if(!p||i<0)return;if(A({t:"skill",i:i,x:p.x,z:p.z}))return;SS.play("sdno");}
function aim(cx,cy){if(ui.sk<0)return;var p=SV.pick(cx,cy);if(p)SV.mark.aim={x:p.x,z:p.z,r:SD.SK[ui.sk].r*SD.C,c:SKC[ui.sk]};}
function pickSk(i){if(S.off.sk[i]>0){SS.play("sdno");return false;}ui.sk=ui.sk===i?-1:i;SV.mark.aim=null;SND.sfx("click");hudT=0;return ui.sk>=0;}

/* ───── 대장간·확인 ───── */
function forgeOpen(k){ui.forge=k||ui.forge||ui.card||(ui.tw&&(twOf(ui.tw)||{}).k)||S.off&&S.off.U[0]&&S.off.U[0].k||(S.T[0]||{}).k||"peng";if(SD.TK[ui.forge].dev)ui.forge="peng";ui.arm=null;$("forge").innerHTML=SU.forge(S,ui.forge,null);$("forge").hidden=false;document.body.classList.add("sdforge");}
function forgeClose(){$("forge").hidden=true;ui.forge=null;document.body.classList.remove("sdforge");dirty=true;}
on("forge","click",function(e){
  var b=e.target.closest("[data-a],[data-k],[data-v]");if(!b||!S||!host)return;
  if(b.dataset.a==="close"){SND.sfx("click");forgeClose();return;}
  if(b.dataset.k){ui.forge=b.dataset.k;SND.sfx("click");keepScroll();return;}
  if(b.dataset.a==="up"){if(A({t:"up",k:ui.forge})){SS.play("sdup");save();keepScroll();}else SS.play("sdno");return;}
  if(b.dataset.v){var k=ui.forge,v=b.dataset.v,T=SD.TK[k],o=v==="a"?"b":"a";
    ask("이 모습으로 바꿀까요? · "+T[v].n,'<div class="ar2">'+SU.art(k,v)+'</div>한 번 고르면 <b>이 판이 끝날 때까지 바꿀 수 없어요.</b> '+T[o].n+' 쪽은 이 판에서 고를 수 없게 돼요.',"이 모습으로",function(){if(A({t:"var",k:k,v:v})){SS.play("sdvar");save();SV.preload(["tw_"+k+"_"+v]);keepScroll();}},"더 생각할게요",1);}
});
function keepScroll(){var l=$("forge").querySelector(".fL"),x=l?l.scrollLeft:0,y=l?l.scrollTop:0;$("forge").innerHTML=SU.forge(S,ui.forge,ui.arm);l=$("forge").querySelector(".fL");l.scrollLeft=x;l.scrollTop=y;}
var askF=null;
function ask(t,d,y,f,no,warn){askF=f;$("ask").innerHTML=SU.ask(t,d,y,no,warn);$("ask").hidden=false;var b=$("ask").querySelector('[data-y="1"]');if(b)b.focus({preventScroll:true});}
on("ask","click",function(e){var b=e.target.closest("[data-y]");if(!b&&e.target!==$("ask"))return;$("ask").hidden=true;SND.sfx("click");var f=askF;askF=null;if(b&&b.dataset.y==="1"&&f)f();});
function goAsk(){
  if(!beasts())return;
  var W=SD.waveOf(S.seed,S.w),fly=W.sum.some(function(x){return SD.MK[x.k].fly;}),air=S.T.some(function(t){return SD.stat(S,t.k).air;}),ln=[];W.sum.forEach(function(x){if(ln.indexOf(x.r)<0&&!SD.MK[x.k].fly)ln.push(x.r);});
  var bare=ln.filter(function(r){return !S.T.some(function(t){var q=SD.stat(S,t.k);return q.ty!=="none"&&SD.cover(t.x,t.z,q.R,q.MIN,3).some(function(c){return c.r===r;});});}),w="";
  if(fly&&!air)w+="<br><b>나는 몹이 오는데 막을 수 있는 타워가 없어요.</b>";
  if(bare.length)w+="<br><b>"+bare.map(function(r){return SD.RN[r];}).join(", ")+"에 닿는 타워가 없어요.</b>";
  ask("배치를 마칠까요?","타워 "+beasts()+"개, 남은 돈 "+SU.n(S.money)+". 시작하면 이번 웨이브에서는 옮기거나 돌려놓을 수 없어요."+w,"방어 시작",function(){
    W.sum.forEach(function(x){seen[x.k]=1;});store("sd-seen",JSON.stringify(seen));A({t:"go"});});
}

/* ───── 배치 입력: 카드 끌기 / 눌러 고르고 자리 누르기 ───── */
function nearSpot(cx,cy,k,not){var p=SV.pick(cx,cy,.3),L=freeSpots(k,not),b=null,bd=3.2,px=mob()?46:40;L.forEach(function(i){var s=SD.SPOT[i],q=SV.proj(s.x,.3,s.z),d=p?Math.hypot(s.x-p.x,s.z-p.z):99,e=Math.hypot(q.x-cx,q.y-cy);if(d<bd||e<px&&d<bd+3){bd=Math.min(d,bd);b=i;}});return b;}
function towerAt(cx,cy){var b=null,bd=mob()?36:34;S.T.forEach(function(t){for(var h=.2;h<2.6;h+=.8){var q=SV.proj(t.x,h,t.z),d=Math.hypot(q.x-cx,q.y-cy);if(d<bd){bd=d;b=t.id;}}});return b;}
function put(k,sp){if(A({t:"place",k:k,sp:sp})){SS.play("sdput");save();ui.tw=null;ui.hov=null;if(S.money<SD.TK[k].cost||!freeSpots(k).length)ui.card=null;return true;}SS.play("sdno");return false;}
function chooseCard(k){SND.sfx("click");ui.tw=null;ui.hov=null;ui.bld=null;if(ui.card===k)ui.card=null;else if(S.money<SD.TK[k].cost){ui.card=null;say("돈이 "+(SD.TK[k].cost-S.money)+" 모자라요.");SS.play("sdno");}else{ui.card=k;ui.iopen=false;SS.play("sdpick");}dirty=true;}
var dg=null;                                       /* 끌기: {k, id(옮기는 타워), x0,y0, on} */
function ghostMove(cx,cy,touch){
  var g=$("ghost"),oy=touch?58:6,y=cy-oy;g.hidden=false;g.style.transform="translate("+cx+"px,"+y+"px)";
  var sp=nearSpot(cx,y,dg.k,dg.id),over=!$("tray").hidden&&cy>$("tray").getBoundingClientRect().top+40;if(over)sp=null;
  dg.sp=sp;dg.over=over;if(!ui.ghost||ui.ghost.sp!==sp){ui.ghost={k:dg.k,sp:sp};placeMarks();if(sp!=null&&touch&&navigator.vibrate)try{navigator.vibrate(8);}catch(e){}}
  g.classList.toggle("no",sp==null);var t=over&&dg.id?"놓으면 돌려놓기":sp==null?"":dg.id?"여기로 옮기기":"여기에 세우기";if(g.lastChild.textContent!==t)g.lastChild.textContent=t;
}
function ghostStart(k,id){ui.card=null;ui.tw=id||null;ui.iopen=false;$("ghost").firstChild.src=SV.cut("tw_"+k+((S.up[k]||{}).v?"_"+S.up[k].v:""));dg.on=true;$("intel").classList.remove("show");dirty=true;}
function ghostEnd(ok){
  $("ghost").hidden=true;var d=dg;dg=null;ui.ghost=null;ui.hov=null;dirty=true;if(!d||!d.on)return;
  if(ok&&d.sp!=null){if(d.id){if(A({t:"move",id:d.id,sp:d.sp})){SS.play("sdput");save();}}else{put(d.k,d.sp);}ui.card=null;ui.tw=null;}
  else if(ok&&d.over&&d.id){sell(d.id);}
}
function sell(id){if(A({t:"sell",id:id})){SS.play("sdsell");save();}ui.tw=null;dirty=true;}
on("tray","pointerdown",function(e){var b=e.target.closest(".tc");if(!b||!host||e.button>0)return;dg={k:b.dataset.k,pid:e.pointerId,x0:e.clientX,y0:e.clientY,touch:e.pointerType!=="mouse",card:1};});
var ate=0;
window.addEventListener("pointermove",function(e){
  if(dg&&dg.pid===e.pointerId){var dx=e.clientX-dg.x0,dy=e.clientY-dg.y0;
    if(!dg.on&&(dg.touch?dg.card?-dy>12&&-dy>Math.abs(dx):Math.hypot(dx,dy)>12:Math.hypot(dx,dy)>7)){
      if(dg.card&&S.money<SD.TK[dg.k].cost){dg=null;say("돈이 모자라요.");return;}ghostStart(dg.k,dg.id);}
    if(dg&&dg.on){e.preventDefault();ghostMove(e.clientX,e.clientY,dg.touch);}return;}
  if(skD&&skD.pid===e.pointerId){if(!skD.on&&Math.hypot(e.clientX-skD.x,e.clientY-skD.y)>14&&S.off&&!(S.off.sk[skD.i]>0)){skD.on=1;ui.sk=skD.i;}if(skD.on)aim(e.clientX,e.clientY-(e.pointerType==="mouse"?0:46));}
},{passive:false});
function endP(e,ok){
  if(dg&&dg.pid===e.pointerId){if(dg.on){ate=Date.now();ghostEnd(ok);}else dg=null;}
  if(skD&&skD.pid===e.pointerId){if(skD.on){ate=Date.now();if(ok&&e.clientY<innerHeight-90)castAt(e.clientX,e.clientY-(e.pointerType==="mouse"?0:46));else{ui.sk=-1;SV.mark.aim=null;}}skD=null;}
}
window.addEventListener("pointerup",function(e){endP(e,true);});window.addEventListener("pointercancel",function(e){endP(e,false);});
on("tray","click",function(e){
  if(Date.now()-ate<350||!S||!host)return;var c=e.target.closest(".tc"),b=e.target.closest("[data-a]");
  if(c){chooseCard(c.dataset.k);return;}if(!b)return;
  if(b.dataset.a==="go")goAsk();else if(b.dataset.a==="forge"){SND.sfx("click");forgeOpen();}else{ui.iopen=!ui.iopen;ui.card=ui.tw=null;SND.sfx("click");dirty=true;}
});
on("info","click",function(e){var b=e.target.closest('[data-a="sell"]');if(b&&ui.tw)sell(ui.tw);});
on("intel","click",function(e){var t=e.target.closest("[data-t]"),m=e.target.closest("[data-m]");if(t){ui.tab=t.dataset.t;ui.open=null;}else if(m)ui.open=ui.open===m.dataset.m?null:m.dataset.m;else return;SND.sfx("click");dirty=true;});
on("plan","click",function(e){
  var b=e.target.closest("button");if(!b||!host)return;var d=b.dataset;
  if(d.g){ui.g=+d.g;SND.sfx("click");dirty=true;}
  else if(d.u){if(A({t:"grp",id:d.u}))SND.sfx("click");}
  else if(d.a==="redo"){A({t:"path",g:ui.g,p:[0]});SND.sfx("click");}
  else if(d.a==="forge"){SND.sfx("click");forgeOpen();}
  else if(d.a==="go"){if(!A({t:"goOff"}))SS.play("sdno");}
});
var skD=null;
on("fight","pointerdown",function(e){var b=e.target.closest(".sk");if(b&&host){skD={i:+b.dataset.s,pid:e.pointerId,x:e.clientX,y:e.clientY};if(b.releasePointerCapture)try{b.releasePointerCapture(e.pointerId);}catch(_){}}});
on("fight","click",function(e){var w=e.target.closest("[data-w]"),s=e.target.closest("[data-s]");if(Date.now()-ate<350)return;if(w){if(A({t:"wp",k:w.dataset.w}))SND.sfx("click");hudT=0;}else if(s)pickSk(+s.dataset.s);});
on("bSpd","click",function(){speed=speed===1?2:1;SND.sfx("click");hudT=0;});
on("bPause","click",function(){setPause(!paused);SND.sfx("click");});
on("stopv","click",function(){setPause(false);});
on("end","click",function(e){var b=e.target.closest("[data-a]");if(!b)return;if(b.dataset.a==="leave"){leave();return;}
  if(room)room.leave();room=null;G=null;S=null;closeAll();begin(null);});

/* ───── 3D 바탕: 끌기 = 시점, 누르기 = 고르기/이동, 두 손가락·휠 = 확대 ───── */
var pts={},tapS=null,pinch=0;
on("tap","pointerdown",function(e){
  if(!S)return;pts[e.pointerId]={x:e.clientX,y:e.clientY};var n=Object.keys(pts).length;
  if(n===1){tapS={id:e.pointerId,x:e.clientX,y:e.clientY,mv:false};
    if(S.ph==="place"&&host&&!ui.card){var t=towerAt(e.clientX,e.clientY);if(t){dg={k:twOf(t).k,id:t,pid:e.pointerId,x0:e.clientX,y0:e.clientY,touch:e.pointerType!=="mouse"};}}}
  else{tapS=null;pinch=0;if(dg&&!dg.on)dg=null;}
  try{$("tap").setPointerCapture(e.pointerId);}catch(_){}
});
on("tap","pointermove",function(e){
  var p=pts[e.pointerId];
  if(!p){if(!S||!host)return;if(ui.sk>=0)aim(e.clientX,e.clientY);else if(S.ph==="place"&&(ui.card||ui.tw)&&e.pointerType==="mouse"){var t=ui.tw&&twOf(ui.tw),h=nearSpot(e.clientX,e.clientY,ui.card||t.k,t&&t.id);if(h!==ui.hov){ui.hov=h;placeMarks();}}return;}
  if(dg&&(dg.on||dg.pid===e.pointerId)){p.x=e.clientX;p.y=e.clientY;if(tapS&&Math.hypot(e.clientX-tapS.x,e.clientY-tapS.y)>7)tapS.mv=true;return;}
  var ids=Object.keys(pts);
  if(ids.length===2){var o=pts[ids[0]==e.pointerId?ids[1]:ids[0]],d=Math.hypot(e.clientX-o.x,e.clientY-o.y);if(pinch)SV.zoom(pinch/d,(e.clientX+o.x)/2,(e.clientY+o.y)/2);pinch=d;SV.pan((e.clientX-p.x)/2,(e.clientY-p.y)/2);}
  else if(tapS){if(!tapS.mv&&Math.hypot(e.clientX-tapS.x,e.clientY-tapS.y)>9)tapS.mv=true;if(tapS.mv){if(ui.sk>=0)aim(e.clientX,e.clientY);else SV.pan(e.clientX-p.x,e.clientY-p.y);}else return;}
  p.x=e.clientX;p.y=e.clientY;
});
function tapEnd(e,ok){if(!pts[e.pointerId])return;delete pts[e.pointerId];pinch=0;var t=tapS;if(t&&t.id===e.pointerId){tapS=null;if(ok&&S&&host&&!(dg&&dg.on)&&Date.now()-ate>50){if(ui.sk>=0){castAt(e.clientX,e.clientY);}else if(!t.mv)tapped(e.clientX,e.clientY);}}}
on("tap","pointerup",function(e){tapEnd(e,true);});on("tap","pointercancel",function(e){tapEnd(e,false);});
on("zm","click",function(e){var b=e.target.closest("[data-z]");if(b)SV.zoom(b.dataset.z==="1"?.78:1.28);});
on("tap","wheel",function(e){e.preventDefault();SV.zoom(Math.exp(Math.max(-120,Math.min(120,e.deltaY))*.0014),e.clientX,e.clientY);});
function tapped(cx,cy){
  if(ui.iopen){ui.iopen=false;dirty=true;return;}
  if(S.ph==="place"){
    var t=ui.tw&&twOf(ui.tw),k=ui.card||t&&t.k,tw=towerAt(cx,cy),sp=k&&!(tw&&!ui.card)?nearSpot(cx,cy,k,t&&t.id):null;
    if(ui.card&&sp!=null){put(ui.card,sp);dirty=true;return;}
    if(tw){ui.card=null;ui.tw=ui.tw===tw?null:tw;SND.sfx("click");}
    else if(t&&sp!=null&&sp!==t.sp){if(A({t:"move",id:t.id,sp:sp})){SS.play("sdput");save();}ui.tw=null;}
    else ui.card=ui.tw=null;
    ui.hov=null;dirty=true;
  }else if(S.ph==="plan")tapPlan(cx,cy);
  else if(S.ph==="def"){var p=SV.pick(cx,cy);if(p)A({t:"hero",x:p.x,z:p.z});}
}
window.addEventListener("keydown",function(e){
  if($("play").hidden||!S||!host||e.target.closest&&e.target.closest("input,textarea")||e.ctrlKey||e.metaKey||e.altKey)return;
  var k=e.key,ph=S.ph;
  if(k==="Escape"){if(!$("ask").hidden){$("ask").hidden=true;askF=null;}else if(!$("forge").hidden)forgeClose();else if(ui.card||ui.tw||ui.bld||ui.sk>=0){ui.card=ui.tw=ui.bld=null;ui.sk=-1;SV.mark.aim=null;dirty=true;}else if(ph==="def"||ph==="off")setPause(!paused);return;}
  if(!$("ask").hidden||!$("forge").hidden||!$("modal").hidden)return;
  if(ph==="place"){if(/^[0-9]$/.test(k))chooseCard(SD.TL.concat(SD.DL)[(+k+9)%10]);else if(k==="Enter"&&!(e.target.closest&&e.target.closest("button"))){e.preventDefault();goAsk();}}
  else if(ph==="def"&&/^[1-5]$/.test(k)){A({t:"wp",k:WPK[+k-1]});hudT=0;}
  else if(ph==="off"){var i=["KeyQ","KeyW","KeyE","KeyR"].indexOf(e.code);if(i>=0)pickSk(i);}
  if((ph==="def"||ph==="off")&&e.code==="Space"){e.preventDefault();setPause(!paused);}
});
document.addEventListener("visibilitychange",function(){if(document.hidden){save();if(host&&S&&(S.ph==="def"||S.ph==="off"))setPause(true);pts={};tapS=null;if(dg)ghostEnd(false);}});
window.addEventListener("pagehide",save);

/* ───── 첫 화면 ───── */
function show(id){["home","play","look"].forEach(function(k){$(k).hidden=k!==id;});var B=document.body.classList;B.toggle("playing",id==="play");B.toggle("looking",id==="look");if(id!=="play")B.remove("sdplace","sdplan","sdoff","sdforge","sdinfo");}
var demo=null;
function menuScene(){demo=demo||(function(){var d=SD.newRun(7,{an:myHero()});d.money=9999;[["peng",17],["squ",14],["beav",5],["deer",16],["racc",7],["wal",29],["ott",15],["alp",3],["log",25],["flame",28]].forEach(function(a){SD.act(d,{t:"place",k:a[0],sp:a[1]});});return d;})();demo.h.an=myHero();demo.h.z=demo.h.tz=0;SV.reset();clearMarks();S=demo;SV.set("menu");}
function paintHome(){var s=saved();$("bSolo").textContent=s?"이어서 하기 ("+s.w+"웨이브)":"혼자 하기";}
function soloOpen(){
  if(locked()||!ready)return;var s=saved();$("mTitle").textContent="혼자 하기";
  $("mBody").innerHTML=s?'<p>'+s.w+'웨이브'+({place:" 배치",def:" 방어",plan:" 공격 준비",off:" 공격"}[s.ph]||"")+' 중에 저장된 판이 있어요. 하던 곳에서 그대로 이어집니다.</p><p class="dim">새로 시작하면 저장된 판은 사라져요.</p>':'<p>타워를 세워 산장을 지키고, 막아 낸 타워들로 얼음 성채를 부숴요. 방어나 공격에 한 번이라도 지면 1웨이브부터 다시 시작해요.</p><p class="dim">판은 저절로 저장돼서 언제든 나갔다가 이어 할 수 있어요.</p>';
  $("mBtns").innerHTML='<button class="btn pri" id="mSolo">'+(s?"이어서 하기":"시작")+'</button>'+(s?'<button class="btn" id="mNew">1웨이브부터 새로</button>':"")+'<button class="btn ghost" id="mClose">닫기</button>';$("modal").hidden=false;
}
function recOpen(){
  var b=+store("sd-best")||0,H=jget("sd-hist",[]);$("mTitle").textContent="눈고개 수비대 기록";
  $("mBody").innerHTML='<table class="sheet"><tbody><tr><td>내 최고</td><td class="big">'+(b?b+"웨이브":"-")+'</td></tr></tbody></table>'+(H.length?'<div class="sheetwrap" style="margin-top:8px"><table class="sheet"><thead><tr><th>날짜</th><th>돌파</th><th>잡은 몹</th><th>시간</th></tr></thead><tbody>'+H.map(function(r){var d=new Date(r.t);return '<tr><td class="num">'+(d.getMonth()+1)+"/"+d.getDate()+'</td><td class="big">'+r.w+'웨이브</td><td class="num">'+SU.n(r.k)+'</td><td class="num">'+Math.floor(r.s/60)+'분</td></tr>';}).join("")+'</tbody></table></div>':'<p class="dim">아직 끝낸 판이 없어요.</p>')+'<p class="dim" style="margin-top:8px">지금은 이 기기에만 남아요. 순위와 업적은 준비 중이에요.</p>';
  $("mBtns").innerHTML='<button class="btn" id="mClose">닫기</button>';$("modal").hidden=false;
}
on("bSolo","click",soloOpen);on("bRec","click",recOpen);
on("mBtns","click",function(e){var i=e.target.id;if(i==="mClose")$("modal").hidden=true;else if(i==="mSolo"){$("modal").hidden=true;begin(saved());}else if(i==="mNew"){$("modal").hidden=true;store("sd-run",null);begin(null);}});
on("rooms","click",function(e){var b=e.target.closest("[data-code]");if(b)joinRoom(b.dataset.code);});
on("oPub","change",function(e){store("sd-pub",e.target.checked?"1":"0");});
on("bQuit","click",function(){if(!host||!S||S.ph==="over"){leave();return;}if(S.ph==="def"||S.ph==="off"){paused=true;hudT=0;}
  ask("산장을 잠시 떠날까요?","지금 이대로 저장돼요. 첫 화면에서 <b>이어서 하기</b>를 누르면 하던 곳부터 시작해요.","나가기",leave,"계속할게요");var f=$("ask");f._b=setInterval(function(){if(f.hidden){clearInterval(f._b);if(S&&host&&$("stopv").hidden)paused=false;hudT=0;}},120);});
/* 상점: 주인공 고르기(무료). 겉모습만 */
var sel=null;
function lookPaint(){var c=myHero();html($("lkList"),Object.keys(HERO).map(function(k){return '<button data-k="'+k+'"'+(sel===k?' class="on"':"")+'><i style="background:url(../assets/snowdef/face/'+k+'.webp) center/cover,#33417a"></i><span>'+HERO[k]+'</span><small>'+(c===k?"고른 동물":"고르기")+'</small></button>';}).join(""));$("lkBal").textContent="꾸미기 상품은 준비 중이에요";$("lkAct").textContent=c===sel?"고른 동물":"이 동물로";$("lkAct").disabled=c===sel;}
on("bLook","click",function(){if(locked()||!ready)return;sel=myHero();show("look");SV.set("look");lookPaint();});
on("lkList","click",function(e){var b=e.target.closest("[data-k]");if(!b)return;sel=b.dataset.k;demo.h.an=sel;SND.sfx("click");lookPaint();});
on("lkAct","click",function(){store("sd-an",sel);SND.sfx("click");lookPaint();});
on("lkBack","click",function(){show("home");menuScene();});
function sndLabel(){var t=SND.label();$("bSnd").textContent=t;$("bSnd0").textContent=t;}
function sndNext(){SND.setMode(SND.mode()+1);sndLabel();SND.sfx("click");}
on("bSnd","click",sndNext);on("bSnd0","click",sndNext);
on("nick","change",function(){store("g3-name",myName());});

/* ───── 시작 ───── */
$("hCoin").firstChild.innerHTML=SU.ic("coin");$("hHp").querySelector(".g i").innerHTML=SU.ic("gate");$("hHp").querySelector(".b i").innerHTML=SU.ic("home");
$("nick").value=clean(Q.get("name")||store("g3-name")||("손님"+Math.floor(100+Math.random()*900)));$("oPub").checked=store("sd-pub")!=="0";
window.G3CHAT.init({cid:me,name:myName,say:say});
N.account().then(function(a){if(!a)return;acct=a;$("nick").value=clean(a.name);$("nick").disabled=true;$("nick").title="로그인한 계정의 별명입니다";});
sndLabel();show("home");paintHome();
SV.load(function(f){$("load").querySelector("s").style.width=Math.round(8+f*92)+"%";}).then(function(){
  ready=true;SV.frame(frame);menuScene();var L=SV.list();SS.files(L&&L.sfx||{});SND.play("sdcalm");
  $("load").classList.add("off");setTimeout(function(){$("load").hidden=true;},700);
  var h=location.hash.replace("#","");
  if(h.length===5&&(!NODB||N.MODE==="bc")){if(window.G3PVLOCK)window.addEventListener("g3pvopen",function(){if(!room)joinRoom(h);});else joinRoom(h);}else startWatch();
},function(e){console.error(e);$("load").classList.add("off");say("3D 도구를 받지 못했습니다. 인터넷을 확인하고 새로고침해 주세요.");});
if(DBG)window.__sd={S:function(){return S;},G:function(){return G;},room:function(){return room;},act:A,ui:ui,begin:begin,run:function(s){S=s;resetUI();SV.reset();},leave:leave,paint:function(){dirty=true;hudT=0;},forge:forgeOpen};
})();
