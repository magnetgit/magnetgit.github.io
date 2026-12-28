/* 눈고개 수비대: 판 진행·입력·화면 연결. 규칙은 engine.js(SD), 3D 는 view.js(SV), 게임 안 화면 조각은 ui.js(SU).
   - 혼자 하는 게임. "관전 허용"이면 공개 방으로 열고 판 상태를 1초마다 보냄. 보는 사람은 받은 상태를 제 기기에서 이어 돌림.
   - 저장: 이 기기(localStorage sd-run)에 저절로. 전투 중에도 저장되고, 지면 지움. 로그인하면 계정에도 올려 다른 기기에서 이어 함(cloud.js).
   - 서버 기록(순위·업적·포인트·상점)은 _sql/snowdef/g3-45. 친구 링크와 ?nodb 는 남기지 않음. */
(function(){
"use strict";
var SD=window.SD,SV=window.SV,SU=window.SU,N=window.G3NET,Q=N.Q,me=N.cid(),SND=window.G3SND,SS=window.SDSND;
var DBG=Q.has("debug"),NODB=Q.has("nodb"),SRV=!NODB&&(N.NS==="live"||N.NS==="pv"||Q.has("srv"));   /* 친구 링크(share)로 한 판은 서버 기록을 남기지 않음 */
var acct=null,room=null,G=null,S=null,host=false,watch=null,msgT=0,ready=false;
var speed=1,paused=false,acc=0,lastPh="",lastW=0,lastSave=0,lastPub=0,lastRun="";
var ui={card:null,tw:null,tab:"mob",open:null,g:0,bld:null,sk:-1,forge:null,arm:null,ghost:null,hov:null,iopen:false,pin:-1,skn:false};
var $=function(id){return document.getElementById(id);};
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function store(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch(e){return null;}}
function jget(k,d){try{return JSON.parse(store(k))||d;}catch(e){return d;}}
function clean(s){return String(s||"").replace(/[<>\u0000-\u001f]/g,"").trim().slice(0,10)||"손님";}
function myName(){return clean($("nick").value);}
function say(t){var m=$("msg");m.textContent=t;m.hidden=false;clearTimeout(msgT);msgT=setTimeout(function(){m.hidden=true;},2800);}
function html(el,h){if(el._h!==h){el._h=h;el.innerHTML=h;return true;}return false;}
function on(id,ev,f){$(id).addEventListener(ev,f);}
/* 세로로 든 태블릿도 휴대폰 세로 배치를 씀(css 의 1100px 와 같게) */
function mob(){return innerWidth<800||innerWidth<=1100&&innerHeight>=innerWidth;}
var HERO={fox:1,bear:1,rabbit:1,panda:1,leopard:1,husky:1};   /* 이름은 names.js */
function myHero(){var a=store("sd-an");return HERO[a]?a:"fox";}

/* 산 무기: SD.KEEP 이면 이 기기에 남아 다음 판으로 이어짐(서버에는 아직 남기지 않음). sd-arms 의 sh 는 없앤 눈꽃: 정식판이 같은 저장을 쓰는 동안 값만 그대로 둠 */
function myArms(){var a=SD.KEEP?jget("sd-arms",{}):{},o=(Array.isArray(a.own)?a.own:[]).filter(function(k){return SD.WP[k];});if(o.indexOf("ball")<0)o.unshift("ball");return {an:myHero(),wp:"ball",own:o,cb:(Array.isArray(a.cb)?a.cb:[]).filter(function(k){return SD.CB[k];}),rc:(Array.isArray(a.rc)?a.rc:[]).filter(function(k){return SD.RCP.indexOf(k)>=0;}),tc:(Array.isArray(a.tc)?a.tc:[]).filter(function(k){return SD.TRX.some(function(q){return q.r===k;});})};}

/* ───── 들어가기·나가기 ───── */
function locked(){if(window.G3PVLOCK){say("미리보기는 관리자 계정으로 로그인해야 열립니다.");return true;}return false;}
/* 인페르노 판은 sd-run-h 에 따로: 정식판은 지옥 몹을 모르고 이 기기의 저장을 함께 쓰므로, sd-run 은 들어가기 직전 그대로 둠.
   같은 판(씨앗이 같음)이거나 보통 판이 없으면 인페르노 판을 이어 하고, 그사이 다른 판을 시작했으면 그 판을 이어 함 */
function saved(ch){var a=SD.unpack(store(ch?"sd-run-ch":"sd-run")||""),h=ch?null:SD.unpack(store("sd-run-h")||"");return h&&(!a||a.seed===h.seed)?h:a;}
function rk(){return !S?"sd-run":S.tst?"sd-run-t":S.ch?"sd-run-ch":SD.hellOf(S)?"sd-run-h":"sd-run";}
function wipeRun(){var k=rk(),a;store(k,null);if(k==="sd-run-h"&&(a=SD.unpack(store("sd-run")||""))&&a.seed===S.seed)store("sd-run",null);}   /* 도전 판은 따로 저장해서, 하던 보통 판이 그대로 남음 */
/* 계정에 올려 다른 기기에서 이어 하기(cloud.js). 로그인한 뒤에만 CL 이 생김 */
var CL=null;function slotOf(){return {"sd-run-ch":"ch","sd-run-h":"h"}[rk()]||"run";}
/* 맵이 바뀌기 전(71 앞)에 저장된 판: 이어 할 수 없으니 그렇다고 알림. {w} */
function oldSaved(){return SD.oldRun(store("sd-run")||"");}
function save(){if(host&&S){if(SD.KEEP)!S.tst&&store("sd-arms",JSON.stringify({sh:+jget("sd-arms",{}).sh||0,own:S.own,cb:S.cb||[],rc:S.rc||[],tc:S.tc||[]}));if(S.ph==="over")wipeRun();else store(rk(),SD.pack(S));lastSave=Date.now();if(CL&&!S.tst)CL.touch(slotOf(),S.w+S.ph);}}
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
function begin(run,ch,seed){
  if(locked()||!ready||room) return;
  stopWatch();
  var b=new Uint32Array(1);try{crypto.getRandomValues(b);}catch(e){b[0]=Math.floor(Math.random()*4294967296);}
  S=run||SD.newRun(seed||1+b[0]%999999,myArms(),ch);if(run){var ar=myArms();["rc","tc"].forEach(function(k){S[k]=(S[k]||[]).concat(ar[k].filter(function(q){return (S[k]||[]).indexOf(q)<0;}));});}   /* 저장된 판을 이어도 그사이 알아낸 조합은 남음 */
  S.h.an=myHero();host=true;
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
  if(host){save();if(CL)CL.flush();}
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
/* 웨이브 사이 대기 시간: 창을 읽거나 카드를 고르는 동안, 잠시 멈춘 동안에는 줄지 않음. 다 되면 저절로 시작 */
var hold=false;
function held(){return hold||atGate()||gt||joy||!$("tint").hidden||!$("forge").hidden||!$("ask").hidden||!$("mrg").hidden||!!crOn()||!$("modal").hidden||ui.iopen||SV.hellOn()||document.hidden||!!(window.G3HOW&&G3HOW.isOpen&&G3HOW.isOpen());}
function waitUp(dt){
  if(!host||S.ph!=="place"||S.wt==null||lastPh!=="place"||held())return;var a=Math.ceil(S.wt);S.wt=Math.max(0,S.wt-dt);
  if(Math.ceil(S.wt)!==a){hudT=0;if(S.wt<5&&S.wt>0)SS.play("sdtick");}
  if(S.wt<=0&&beasts())goNow();}
function goNow(){SD.waveOf(S.seed,S.w).sum.forEach(function(x){seen[x.k]=1;});store("sd-seen",JSON.stringify(seen));ui.ghost=null;$("ghost").hidden=true;return A({t:"go"});}
function A(a){if(!host||!S)return false;var r=SD.act(S,a);if(r)dirty=true;return r;}
var dirty=true;
function frame(dt){
  if(!S)return null;
  var d=0;
  gateUp();
  cineUp();
  if(!paused&&!stopHidden&&!gt&&!cine&&!busy()){d=dt*(S.ph==="def"||S.ph==="off"?speed:1);
    if(S.ph==="def"||S.ph==="off"){acc=Math.min(.5,acc+d);var p=S.ph;while(acc>=SD.DT){acc-=SD.DT;SD.step(S);if(S.ph!==p)break;}}}
  var ev=SD.take();if(ev.length)heard(ev);
  if(room){waitUp(dt);hud(dt);}meUp();
  return {S:S,dt:d,ev:ev};
}
var stopHidden=false;
/* 전투 중에 합치기·특성·강화 창을 열면 시간이 멈춤 */
function busy(){return host&&(!$("mrg").hidden||!$("forge").hidden||!!crOn());}
var said={};
/* 이번 장면에 나올 모델이 다 올 때까지 시간을 멈추고 가림(오린 그림이나 빈자리가 먼저 보이지 않게). 20초가 지나면 그냥 시작 */
var gt=null;
/* 기다리는 동안은 꼭 필요한 것만 받고, 끝나면 이어서 쓸 것(몹, 잠긴 타워, 가진 무기)을 뒤에서 받음 */
var gtL=0;function later(){gtL=0;preload();SV.heroPre(S.h.an,S.own);}
function gate(L,t){L=L.filter(function(x,i){return L.indexOf(x)===i;});var q=SV.need(L);gt=q.n<q.all?{L:L,t0:Date.now()}:null;if(gt)$("wait").querySelector("p").textContent=t;gateUp();}
function gateUp(){var w=$("wait");if(gt&&room){var q=SV.need(gt.L);if(q.n>=q.all||Date.now()-gt.t0>20000){gt=null;if(gtL&&S&&S.ph==="place")later();}else w.querySelector("s").style.width=Math.round(8+92*q.n/q.all)+"%";}else gt=null;if(w.hidden!==!gt)w.hidden=!gt;}
function twN(k,v){if(v&&SD.UN[v]&&SD.UN[v].md)return SD.UN[v].md;v=SU.look(v);return "tw_"+k+(v?"_"+v:"");}
/* 고른 카드: "@" 는 뽑아서 손에 든 것 */
function ck(c){return c==="@"?S.hd?S.hd.k:null:c;}function cv(c){return c==="@"&&S.hd?S.hd.v||"":"";}
/* 소리: 파일이 온 캐릭터는 그 소리, 없으면 만든 소리 */
var SHK={peng:"sdarrow",squ:"sdshot",beav:"sdboom",racc:"sddrum",ott:"sdhook",alp:"sddrum",wal:"sdhit",deer:"sdsteam",aa:"sdarrow"};
function heard(ev){
  if(!room)return;
  ev.forEach(function(e){
    switch(e.e){
      case "atk":if(e.k==="alp"){setTimeout(function(){if(room&&S)SS.play(vfile("alp","attack",e.id)||SHK.alp,70);},300/(speed||1));break;}SS.play(vfile(e.k,"attack",e.id)||SHK[e.k]||"sdshot",e.k==="squ"?90:70);break;
      case "beam":SS.play("sdpour",520);break;case "chain":if(!(e.foe?SS.has("eb_bolt_attack"):own("racc",e.id)))SS.play("sdzap",120);break;case "cone":if(!own(e.k,e.id))SS.play("sdsteam",160);break;
      case "mgo":SS.play("sdhook",200);break;case "merge":if(S.ph==="def")SS.play("sdvar",200);break;case "mgx":SS.play("sdno",200);break;
      case "tr":if(e.k==="o4"||e.k==="ab"){SS.play("sdpick",200);if(SV.oncoin)SV.oncoin(e.x,e.z,e.n);}else if(e.k==="w3")SS.play("sdup");else if(e.k==="ice"||e.k==="b3")SS.play("sdice",350);else if(e.k==="ra"||e.k==="db"||e.k==="w4")SS.play("sdboom",350);else if(e.k==="a4")SS.play("sdhorn",900);break;
      case "last":ban("막판!","성채와 남은 탑이 조금씩 무너져요","대신 상대 공격이 점점 세져요. 부대를 끝까지 살려 두세요",0,3200);SS.play("sdup");break;
      case "combo":SS.play({bash:"sdhit",steam:"sdsteam",snap:"sdice",crack:"sdbreak",dizzy:"sdzap"}[e.k],240);break;
      case "boom":SS.play(e.k==="staff"?"sdice":"sdboom",90);break;
      case "hatk":SS.play({ball:"sdshot",sling:"sdarrow",glaive:"sdhit",blaster:"sdboom",staff:"sdice"}[e.k],80);break;
      case "mdie":var q="mb_"+SD.mbase(e.k)+"_down";SS.play(SS.has(q)?q:"sddown",70);break;
      case "skl":if(!said["sk"+e.v]){said["sk"+e.v]=1;var K_=SD.SKL[e.v];ban(SD.UN[e.v].n,K_.n,K_.j,0,3000);}SS.play("sdhorn",300);break;
      case "lwarn":var lt=S&&S.T.find(function(q){return q.id===e.to;}),lo=lt&&SD.UN[lt.v]&&SD.UN[lt.v].g<4;if(!said["lw"+e.k]){said["lw"+e.k]=1;ban(e.k==="owl"?hell()?(lo?"박쥐가 하늘 유닛을 노려요":"박쥐가 전설을 노려요"):(lo?"부엉이가 하늘 유닛을 노려요":"부엉이가 전설을 노려요"):"난쟁이가 큰 전설을 노려요",e.k==="owl"?hell()?"머리 위를 도는 박쥐를 먼저 떨어뜨리세요":"머리 위를 도는 부엉이를 먼저 떨어뜨리세요":"눈덩이를 던지기 전에 쓰러뜨리거나 멈추게 하세요","쓰러져도 이번 웨이브만 쉬고 다음 웨이브에 돌아와요",1,3400);}SS.play("sdno",400);break;
      case "tdown":case "udown":if(e.e==="tdown"&&e.v&&SD.UN[e.v]&&SD.UN[e.v].g>3)ban(SD.UN[e.v].n,"쓰러졌어요","이번 웨이브만 쉬고 다음 웨이브에 다시 일어나요",1,2600);SS.play(vfile(e.k||kOf(e.id),e.k==="log"?"break":"down",e.id)||"sddown",70);break;
      case "net":SS.play("sdhook",120);break;case "roll":SS.play("sdshot",120);break;case "rend":SS.play(e.r?"sdboom":"sdhit",120);break;case "prick":SS.play("sdhit",260);break;case "slip":SS.play("sdice",420);break;
      case "ghit":case "bhit":var gh=e.e==="ghit"?"ob_gate_hit":"ob_base_hit";SS.play(SS.has(gh)?gh:"sdgate",140);break;case "gbreak":if(!SS.has("ob_gate_break"))SS.play("sdbreak",200);break;case "bdie":var bb="eb_"+e.k+"_break";SS.play(SS.has(bb)?bb:"sdbreak",200);break;
      case "skill":SS.play("sdskill");break;case "gale":SS.play("sdhorn",300);break;case "prize":SS.play("sdup");break;case "batk":var ba="eb_"+e.k+"_attack";SS.play(SS.has(ba)?ba:e.k==="bolt"?"sdzap":e.k==="cata"?"sdboom":"sdice",120);break;
      case "defwin":case "offwin":SS.play("sdwin");break;case "over":SS.play("sdlose");break;
    }});
}
function kOf(id){var L=S.T.concat(S.off?S.off.U:[]),i;for(i=0;i<L.length;i++)if(L[i].id===id)return L[i].k;return "";}
/* 변종 소리가 있으면 그것, 없으면 기본 동물 소리 */
function vOf(id){var L=S.T.concat(S.off?S.off.U:[]),i;for(i=0;i<L.length;i++)if(L[i].id===id)return SU.look(L[i].v);return "";}
function own(k,id){return SS.has("tw_"+k+"_"+(vOf(id)||"-")+"_attack");}
function vfile(k,a,id){var f="tw_"+k+"_"+(vOf(id)||"-")+"_"+a;if(SS.has(f))return f;f="tw_"+k+"_"+a;return SS.has(f)?f:null;}
function mfile(id,a){var L=S.M.concat(S.off?S.off.G:[]),i;for(i=0;i<L.length;i++)if(L[i].id===id){var f="mb_"+SD.mbase(L[i].k)+"_"+a;return SS.has(f)?f:null;}return null;}
/* 몹 공격 소리: 동작을 고른 쪽(view)이 알려 줌 */
SV.onmatk=function(n,c){if(!room)return;var f=n+"_"+c;if(!SS.has(f))f=c==="roar"?"":n+"_attack";if(f)SS.play(SS.has(f)?f:"sdhit",120);};
SV.onmatk0=SV.onmatk;SV.onmatk=function(n,c){SV.onmatk0(bsn(n),c);};
function bsn(n){var k=n.replace(/^mb_/,"");return SD.MK[k]&&SD.MK[k].of?"mb_"+SD.MK[k].of:n;}
/* 보스: 예고, 터짐, 약점이 열림, 타워가 멈춤 */
SV.onboss=function(k){if(!room||$("play").hidden)return;if(/^note/.test(k)){SS.play("sdharp"+k.charAt(4),60);return;}if(k==="gturn"){if(jget("sd-cine",{}).g2)A({t:"gskip",v:2});}gloomCam(k);if(k==="gtwo"){var cg=jget("sd-cine",{});cg.g2=1;store("sd-cine",JSON.stringify(cg));}if(k==="gcross")ban(SD.MK.gloom.n,"산을 넘어와요","북쪽 길로 걸어와요. 성문 앞을 지켜요",1,3200);var n={gturn:"sdcreak",gtwo:"sdbell",gmelt:"sdopen",whip:"sdcreak",hit_whip:"sdboom",coil:"sdscrape",hit_coil:"sdcreak",hit_tug:"sdcreak",paw:"sdscrape",bell:"sdswing",lift:"sdcreak",breath:"sdinhale",ball:"sdinhale",hit_bell:"sdbell",hit_dash:"sdboom",hit_slam:"sdslam",hit_ball:"sdslam",palm:"sdinhale",hit_palm:"sdslam",glift:"sdcreak",ghold:"sdopen",gcross:"sdslam",cut:"sdcreak",winter:"sdinhale",beck:"sdscrape",step:"sdcreak",hit_cut:"sdslam",hit_winter:"sdscrape",hit_step:"sdboom",hit_harp:"sdbell",wind:"sdinhale",hit_wind:"sdscrape",plow:"sdscrape",hit_plow:"sdslam",push:"sdcreak",hit_push:"sdboom",dig:"sdscrape",digup:"sdboom",ladw:"sdcreak",lad:"sdhit",ladx:"sdbreak",tilt:"sdhook",perch:"sdhook",unhug:"sdbreak",capo:"sdbreak",merge2:"sdhit",steal:"sdopen",spring:"sdpick",kcut:"sdopen",krise:"sdswing",numb_palm:"sdhit",numb_cut:"sdhit",hit_roar:SS.has("mb_yeti_roar")?"mb_yeti_roar":"sdslam",numb_ice:"sdice",numb_snow:"sdhit",numb_stun:"sdzap",lava1:"sdcreak",lava2:"sdboom",lava3:"sdsteam",soot:"sdsteam",shat:"sdbreak",spill:"sdsteam",anvil:"sdhit",forge:"sdcreak",hit_forge:"sdopen",pour:"sdinhale",hit_pour:"sdswing",smash:"sdcreak",hit_smash:"sdslam",numb_smash:"sdhit",numb_slam:"sdhit",clank:"sdgate",lampo:"sdno"}[k]||(/^open/.test(k)?"sdopen":"");if(n)SS.play(n,/^numb/.test(k)?200:300);};
SV.onhit=function(n){n=bsn(n);if(!SS.has(n+"_hit"))n=n.replace(/_[ab]$/,"");if(room&&SS.has(n+"_hit"))SS.play(n+"_hit",110);};
SV.onbld=function(n,a,ix){n+="_"+a;if(room&&SS.has(n))SS.play(n,a==="hit"?230:120,ix);};   /* 상대 건물: 맞음·상함·둥지와 등대가 힘쓸 때 */
SV.oncoin=function(x,z,b){if(!room||$("play").hidden)return;var p=SV.proj(x,1.6,z);if(!p.ok)return;b=+b||0;
  /* 가까운 곳에서 거의 같이 나온 금액은 하나로 합쳐 보여 줌 */
  var now=performance.now(),q=coins.find(function(c){return c.b&&now-c.t0<900&&Math.abs(c.x-p.x)<74*COI&&Math.abs(c.y0-p.y)<34*COI;});
  if(q){q.b+=b;q.d.textContent="+"+q.b;flo(q);return;}
  floatAt(p.x,p.y,"+"+b,"mo",b);};
var PRZ={store:"보급품!",cage:"구출!",altar:"탑이 약해졌어요",keg:"쾅!"};
SV.onprize=function(e){if(!room||$("play").hidden)return;var p=SV.proj(e.x,2.4,e.z);if(p.ok)floatAt(p.x,p.y,PRZ[e.k]+(e.k==="store"?" +"+e.n:""),"bg");};
/* 연계: 터진 몹 위에 이름(같은 것이 몰리면 하나만), 처음 찾아냈으면 가운데 알림 */
var cbT={};
SV.oncombo=function(e){if(!room||$("play").hidden)return;var c=SD.CB[e.k],t=Date.now();if(e.nw){ban(c.n+"!","새 연계를 찾았어요 · 돈 +"+SD.CBS,c.a+" + "+c.b,0,2600);SS.play("sdup");save();return;}
  if(t-(cbT[e.k]||0)<700||t-(cbT._||0)<160)return;cbT[e.k]=cbT._=t;var p=SV.proj(e.x,2.6,e.z);if(!p.ok)return;floatAt(p.x-10,p.y,c.n+"!","cb",0,"c_"+e.k);};
var coins=[],COI=window.matchMedia&&matchMedia("(pointer:coarse)").matches?1.7:1;   /* 손으로 하는 기기는 더 넓게 모아 한 번에 적은 수만 띄움 */
/* 떠오르는 글자: transform 과 opacity 만 움직여 화면 배치를 다시 재지 않음(한꺼번에 쓰러질 때 끊기지 않게). 겹치면 금액은 아래로, 이름은 위로 비켜섬 */
var FLT={mo:[950,.26,0,20],bg:[1900,.16,0,24],cb:[1150,.3,0,26]},calm=window.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches;
function flo(c){var f=FLT[c.k],T="translate3d("+Math.round(c.x-12)+"px,",a=T+Math.round(c.y)+"px,0)",z=T+Math.round(c.y-(calm?0:34))+"px,0)";
  if(c.an)c.an.cancel();c.end=performance.now()+f[0];c.an=c.d.animate([{transform:a,opacity:1},{transform:T+Math.round(c.y-(calm?0:34*f[1]))+"px,0)",opacity:1,offset:f[1]},{transform:z,opacity:0}],{duration:f[0],easing:"linear",fill:"forwards"});}
function floatAt(x,y,t,k,b,cls){k=k||"bg";var now=performance.now(),y0=y,dn=k==="mo",h=FLT[k][3],i,c;
  for(i=0;i<4;i++){var o=coins.find(function(c){return c.end-250>now&&Math.abs(c.x-x)<(dn&&c.k==="mo"?62:96)&&Math.abs(c.y-y)<(h+FLT[c.k][3])/2+1;});if(!o)break;y=dn?o.y+(h+FLT[o.k][3])/2+2:o.y-(h+FLT[o.k][3])/2-2;}
  c=coins.find(function(c){return c.end<=now;});if(c)coins.splice(coins.indexOf(c),1);else if(coins.length>=(COI>1?8:14))c=coins.shift();else{c={d:document.createElement("div")};$("labels").appendChild(c.d);}
  c.d.className="cg "+k+(cls?" "+cls:"");c.d.textContent=t;c.x=x;c.y=y;c.y0=y0;c.t0=now;c.b=b||0;c.k=k;coins.push(c);flo(c);}

/* ───── 단계가 바뀔 때 ───── */
var banT=0;
function ban(t,s,p,ic,ms){var b=$("ban");b.className=ic?"cold":"";b.querySelector("b").textContent=t;b.querySelector("span").textContent=s||"";b.querySelector("p").textContent=p||"";void b.offsetWidth;b.classList.add("on");clearTimeout(banT);banT=setTimeout(function(){b.classList.remove("on");},ms||2400);}
function resetUI(){ui.card=ui.tw=ui.bld=ui.forge=ui.arm=ui.open=ui.mk=ui.cr=null;ui.sk=-1;ui.g=0;ui.tab="mob";ui.iopen=false;lastPh="";speed=1;paused=false;acc=0;dirty=true;closeAll();}
function closeAll(){document.body.classList.remove("sdend","sdintel","sdforge");tiClose();["forge","end","ask","stopv","ghost","info","mrg"].forEach(function(k){$(k).hidden=true;});$("modal").hidden=true;askF=null;ui.forge=null;ui.ghost=null;clearMarks();$("labels").textContent="";coins=[];spL=[];pnL=[];pnK="";$("ban").classList.remove("on");joy=null;cineEnd();SV.sceneOff();document.body.classList.remove("sdjoy");}
function clearMarks(){var M=SV.mark;M.spots=M.range=M.paths=M.nodes=M.aim=M.bad=M.info=M.lanes=null;M.buf=null;M.pins=null;M.sel=null;}
function phase(){
  var from=lastPh,ph=S.ph;lastPh=ph;lastW=S.w;dirty=true;
  ui.card=ui.tw=ui.bld=ui.mv=ui.ma=ui.ls=ui.hov=null;ui.iopen=false;document.body.classList.remove("sdintel","sdinfo");ui.sk=-1;ui.pin=-1;ui.skn=false;acc=0;$("info").hidden=true;clearMarks();spawnLabels();pinLabels();
  var B=document.body.classList;B.toggle("sdplace",ph==="place");B.toggle("sdplan",ph==="plan");B.toggle("sddef",ph==="def");B.toggle("sdoff",ph==="off");
  $("hC").classList.toggle("atk",ph==="plan"||ph==="off");
  var mobs=SD.waveOf(S.seed,S.w).sum.map(function(x){return SV.mbn(x.k);}),tws=S.T.map(function(t){return twN(t.k,t.v)+(t.u?"_up":"");}),ebs=function(){return S.off?S.off.B.map(function(b){return SV.ebn(b.k);}).concat(S.off.B.some(function(b){return b.k==="nest";})?hell()?["mb_briq","mb_bat"]:["mb_imp","mb_owl"]:[]):[];};
  if(CINH[S.w]&&S.w>1&&!S.ch&&cinOn())mobs.push("mb_bking");
  if(S.gl||SD.GLON&&S.w===SD.GL.w)mobs.push("mb_ghand","mb_hare","mb_ram");
  if(SD.bossOf(S.seed,S.w)&&!hell())mobs.push("mb_imp",{bowl:"pr_bell",bgol:"pr_tower",bking:"pr_snowball"}[SD.bossOf(S.seed,S.w).k]||"tw_roll_ball");
  SD.waveOf(S.seed,S.w).sum.forEach(function(x){if(GADN[x.k])mobs.push(GADN[x.k]);});
  if(ph==="place"){SV.set("place");gate(SD.TL.filter(function(k){return SD.isOpen(S,k);}).map(function(k){return twN(k);}).concat(tws),hell()?"돌길을 고르는 중…":"눈길을 다지는 중…");if(gt)gtL=1;else later();
    hold=false;var pn=SD.nextOff(S.w)-S.w,pt=!S.po&&(pn===1||pn===2)?(pn===2?"두 웨이브 뒤에 공격이 있어요. 우리 전투력 "+SU.n(SD.power(S))+", 상대 "+SU.n(SD.foePower(S.seed,S.w+pn,S.ch)):"다음 웨이브에 공격이 있어요. 우리 전투력 "+SU.n(SD.power(S))+", 상대 "+SU.n(SD.foePower(S.seed,S.w+pn,S.ch))):"";
    if(from==="plan")ban("공격 전 배치","타워를 더 뽑고 합쳐요","시간 제한은 없어요",0,2200);
    else if(from==="def")ban(S.w+"웨이브","",pt,0,pt?3400:2000);
    else if((from==="off"||from==="")&&atGate())finAsk();
    else if(from==="off"&&landNew())landShow();
    else if(from==="off"&&SD.turned(S.seed,S.w))ban(S.w+"웨이브","몹이 오는 길이 바뀌었어요","화살표를 보고 타워와 벽 자리를 살펴보세요",0,3600);
    else if(from==="off")ban(S.w+"웨이브","","산장이 조금 고쳐졌어요. 타워는 그 자리에 그대로 있어요.",0,3000);
    else if(from==="")ban(S.w+"웨이브",hell()?"인페르노":"고갯길을 지킬 타워를 세워요","",0,2000);
    if(!atGate())setTimeout(function(){if(S&&room&&S.ph==="place"){hellDeep();hellRule();}},from===""?900:2200);
    var w0=S.w;setTimeout(function(){if(S&&S.ph==="place"&&S.w===w0&&room)opened();},from===""?500:1000);SND.play("sdcalm");}
  else if(ph==="def"){SV.set("def");preload();gate(mobs.concat(tws),"적이 오는 길을 살피는 중…");SV.mark.dest=1;var bq=SD.bossOf(S.seed,S.w),bn=function(){if(!S||S.ph!=="def")return;if(bq)ban(SD.MK[bq.k].nmd?"정예 웨이브!":"보스 웨이브!",bq.k==="chal"?"칼리베아 · 네 팔의 대장장이":bq.k==="xkett"?"쌍둥이 솥이 서로 다른 길로 와요":bq.k==="gloom"?"산 너머에서 두 손이 내려와요":SD.GNP[bq.k]?SD.MK[bq.k].n+" · "+(SD.MK[bq.k].ds||"마왕의 장군"):SD.MK[bq.k].n+"의 차례는 맨 마지막이에요",SD.MK[bq.k].tip[0],0,3000);else if(SD.wxNow(S)==="ash")ban("재바람!",S.w+"웨이브 방어","하늘 유닛 곁에 벽이나 길을 막는 유닛을 두세요",1,2600);else if(SD.wxNow(S))ban("눈보라!",S.w+"웨이브 방어","하늘 유닛 곁에 따뜻한 유닛을 두세요",1,2600);else ban("적이 와요!",S.w+"웨이브 방어","",1,1700);SS.play("sdhorn");},co=cinOn()&&cineOf(S.w);if(!co||!cineSet(co,bn))bn();SND.play("sdwar");}
  else if(ph==="plan"){SV.set("plan");gate(ebs().concat(tws),(hell()?"거꾸로 선 성채로 가는 중…":"얼음 성채로 가는 중…"));preload();ui.g=0;ui.skn=S.w===SD.LOONW||SD.SK.some(function(s){return s.w===S.w;});ban("공격 준비",S.cbn>0?"이번 방어에서 연계 "+S.cbn+"번":"",hell()?"이제 거꾸로 선 성채를 칠 차례예요":"이제 얼음 성채를 칠 차례예요",0,2200);SND.play("sdcalm");}
  else if(ph==="off"){SV.set("off");gate(ebs().concat(tws),(hell()?"거꾸로 선 성채로 가는 중…":"얼음 성채로 가는 중…"));ban("공격 시작!","성채와 탑을 모두 부숴요","",1,1700);SS.play("sdhorn");SND.play("sdoff");}
  else if(ph==="over"){finish();}
  reveal(from);
  if(host){save();push();}
  if(ph==="plan"||ph==="place")SV.cam.d=SV.cam.td;
}
/* 막아 내거나 이긴 순간: 저장과 다음 단계는 바로 넘어가 있고, 판과 안내만 JOYT 초 늦게 올림(그동안 기뻐하는 모습). 누르거나 키를 치면 바로 넘어감 */
var joy=null,JOYT=2,eat=0;
function joyOn(){
  var from=lastPh,d=from==="def"&&(S.ph==="plan"||S.ph==="place");if(!d&&!(from==="off"&&S.ph==="place")||!SV.sceneOn(from))return false;
  var JT=d&&S.gl?4.8:JOYT;joy={ph:S.ph,w:S.w,t:JT};if(host){save();push();}preload();
  ui.sk=-1;ui.iopen=false;clearMarks();document.body.classList.remove("sdintel","sdinfo");document.body.classList.add("sdjoy");
  ["tray","plan","fight","info","intel"].forEach(function(k){$(k).hidden=true;});html($("hint"),"");txt("cN",SU.n(S.money));
  ban(d?S.ph==="place"?(S.w-1)+"웨이브 방어 성공!":"방어 성공!":(S.w-1)+"웨이브 돌파!",(d&&S.last&&S.last.kill!=null?"잡은 돈 "+SU.n(S.last.kill)+" · 막아 낸 보상 "+SU.n(S.last.earn-S.last.kill):"번 돈 "+SU.n(S.last&&S.last.earn||0)),"",0,JT*1000-350);return true;
}
/* 보스 웨이브를 시작할 때 산 너머의 우두머리를 잠깐 보여 줌(show.js). 그동안 시간은 멈추고, 누르거나 키를 치면 바로 넘어감. 처음 보는 모습은 길게, 되풀이하면 짧게. 멈춤 창에서 끌 수 있음 */
var cine=null,CINH={1:34,5:40,10:45,15:50,20:55};
function cineSet(o,b){if(!cinOn()||cine)return false;cine={o:o,b:b,on:0};return true;}
function cineUp(){if(!cine||gt||paused||document.hidden)return;
  if(!cine.on){if(!room||!SV.show(cine.o)){var b=cine.b;cine=null;if(b&&room)b(0);return;}cine.on=1;document.body.classList.add("sdjoy","sdcine");if(cine.b)cine.b(cine.o.T);return;}
  if(!SV.showOn())cineEnd();}
function cineEnd(){if(!cine)return;cine=null;SV.showOff();document.body.classList.remove("sdjoy","sdcine");dirty=true;}
function cinOn(v){if(v!=null)try{localStorage.setItem("sdCine",v?"1":"0");}catch(e){}var q=null;try{q=localStorage.getItem("sdCine");}catch(e){}return q!=null?q==="1":!(window.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches);}
/* 최종 보스가 모습을 바꾸는 장면: 처음 한 번은 끝까지, 그다음부터는 2초로. 누르거나 키를 치면 1초만 남기고 넘어감 */
/* 최종 보스가 산을 넘을 때와 모습을 바꿀 때 카메라가 그쪽으로 갔다가 제자리로 돌아옴. 그사이 손으로 옮겼으면 그대로 둠 */
var gcm=null;
function gloomCam(k){var c=SV.cam,m,p;if(k==="gcross"||k==="gturn"){m=S.M.filter(function(q){return q.k==="gloom";})[0];p=m||(S.gl?SD.pos(S.gl.r,0):null);if(!p)return;gcm={x:c.tx,z:c.tz,d:c.td};SV.go(p.x,p.z);if(k==="gturn")c.td=Math.max(c.min||0,c.td*.8);gcm.x1=c.tx;gcm.z1=c.tz;if(k==="gcross"){var g0=gcm;setTimeout(function(){if(gcm===g0&&S&&S.ph==="def")gloomBack();},4600);}}else if(k==="gtwo")gloomBack();}
function gloomBack(){var c=SV.cam,g=gcm;gcm=null;if(!g)return;if(Math.hypot(c.tx-g.x1,c.tz-g.z1)<1.5){c.tx=g.x;c.tz=g.z;c.td=g.d;}}
function turning(){return S&&S.ph==="def"&&S.gl&&S.M.some(function(m){return m.tf>1;});}
["pointerdown","keydown"].forEach(function(k){addEventListener(k,function(){if(turning())A({t:"gskip"});},true);});
/* 20웨이브에 설인 왕을 막아 낸 뒤 뒤에 더 큰 그림자가 드러나는 장면. 최종 보스를 켤 때(SD.GLON) 함께 켜짐 */
function reveal(from){if(SD.GLON&&from==="def"&&S.w===20&&!S.ch&&S.ph!=="def"&&S.ph!=="over"&&cinOn())cineSet({k:"reveal",T:4.4},null);}
/* 이 웨이브 방어를 시작할 때 보여 줄 장면. 설인 왕이 나오는 20웨이브까지만(그 뒤는 새 우두머리 그림이 온 뒤) */
function cineOf(w){if(S.ch||S.t>.2||!CINH[w])return null;var L=jget("sd-cine",{}),n=!L[w];if(n){L[w]=1;store("sd-cine",JSON.stringify(L));}return {k:"boss",h:CINH[w],z:-126+w*.9,T:n?3:2,roar:w>1};}
function joyEnd(){joy=null;SV.sceneOff();document.body.classList.remove("sdjoy");phase();SV.look();}
function joySkip(e){if(SV.hellOn()){if(e.target.closest&&e.target.closest("#hud,#ask,#stopv,#modal,[id^=g3c]"))return;SV.hellSkip();eat=e.type==="pointerdown"?1:0;e.preventDefault();e.stopPropagation();return;}if(cine&&cine.on){if(e.target.closest&&e.target.closest("#hud,#ask,#stopv,#modal,[id^=g3c]"))return;SV.showSkip();eat=e.type==="pointerdown"?1:0;e.preventDefault();e.stopPropagation();return;}if(!joy||e.target.closest&&e.target.closest("#hud,#ask,#stopv,#modal,[id^=g3c]"))return;joy.t=0;eat=e.type==="pointerdown"?1:0;e.preventDefault();e.stopPropagation();}
window.addEventListener("pointerdown",function(e){eat=0;joySkip(e);},true);window.addEventListener("keydown",function(e){if(!/^(Shift|Control|Alt|Meta|Tab)$/.test(e.key)&&!(e.target.closest&&e.target.closest("input,textarea")))joySkip(e);},true);
window.addEventListener("click",function(e){if(eat){eat=0;e.preventDefault();e.stopPropagation();}},true);   /* 넘기려고 누른 손가락이 막 올라온 단추를 누르지 않게 */
var GADN={shimp:"pr_shield",share:"pr_board",lgnome:"pr_lamp_back"};
/* 조합 책의 그림을 판이 시작된 뒤 조용히 몇 장씩 받아 둠: 책을 처음 열 때 빈 칸이 보이지 않게(모두 합쳐 1MB 안팎) */
var PIC=null;
function picPre(){if(PIC||navigator.connection&&navigator.connection.saveData)return;PIC=[];setTimeout(function(){var L=SU.pics(),n=0;function nx(){if(n>=L.length)return;var i=new Image();i.fetchPriority="low";i.onload=i.onerror=function(){setTimeout(nx,30);};i.src=L[n++];PIC.push(i);}nx();nx();nx();},2500);}
function preload(){picPre();var W=SD.waveOf(S.seed,S.w),L=SD.TL.map(function(k){return twN(k);});SD.DL.forEach(function(k){if(SD.isOpen(S,k)){L.push("tw_"+k);L.push("tw_"+k+"_up");}});S.T.forEach(function(t){if(SD.TK[t.k].g)L.push("tw_"+t.k);});SD.TRX.forEach(function(x){if(SD.plan(S,x.r).n<2)L.push("tw_"+x.r);});if(S.T.some(function(t){return t.k==="maker";})||SD.plan(S,"maker").n<2){L.push("tw_maker_man_a");L.push("tw_maker_man_b");}W.sum.forEach(function(x){L.push(SV.mbn(x.k));if(GADN[x.k])L.push(GADN[x.k]);if(x.k==="moth")L.push("pr_cradle");});L.push("tw_roll_ball");if(S.w===119&&hell())L.push("mb_chal");   /* 큰 모델이라 한 웨이브 먼저 받아 둠 */if(CINH[S.w]&&!S.ch&&cinOn())L.push("mb_bking");if(W.boss&&!hell()){L.push("mb_imp");if(W.boss.k==="bowl")L.push("pr_bell");if(W.boss.k==="bgol")L.push("pr_tower");if(W.boss.k==="bking")L.push("pr_snowball");}if(S.ph==="plan"||SD.nextOff(S.w)-S.w<2)SD.campOf(S.seed,SD.nextOff(S.w)).B.forEach(function(b){L.push(SV.ebn(b.k,SD.nextOff(S.w)));});if(S.w>=SD.LOONW)L.push("vh_balloon","tw_beav");SV.preload(L.filter(function(x,i){return L.indexOf(x)===i;}));}
/* 새 땅이 열림: 눈안개가 걷히는 새 땅을 잠깐 보여 주고 돌아옴. 화면을 만지면 그 자리에 그대로 둠 */
var LNM=["","동쪽 숲","서쪽 골짜기","북쪽 고개"];
function landNew(){var l=SD.landNo(S.w);return l>0&&SD.LANDS[l].w===S.w?l:0;}
function landShow(){var l=landNew(),q=SD.LANDS[l].rect,c=SV.cam,x,z;SV.landTo(l);SV.mist(l);SV.go((q[0]+q[1])/2,(q[2]+q[3])/2);x=c.tx;z=c.tz;
  ban("새 땅이 열렸어요",LNM[l],"새 눈길로도 적이 와요. 이 길은 미끄러워서 두 배로 빨리 지나가요",0,4200);SS.play("sdup");
  setTimeout(function(){if(S&&room&&S.ph==="place"&&c.tx===x&&c.tz===z)SV.view("place");},4300);}
/* 완주. 더 깊이 가면 눈이 녹고 인페르노(101웨이브부터)가 시작됨. 고를 때까지는 눈밭 그대로이고 다음 웨이브도 시작하지 않음 */
function hell(){return !!S&&SD.hellOf(S);}
function atGate(){return !!S&&S.fin&&S.w===SD.FIN+1&&S.ph==="place"&&!S.hl&&hell();}
function finAsk(now){if(!now){ban(SD.FIN+"웨이브 완주!","고개를 끝까지 지켰어요","",0,3000);SS.play("sdwin");}if(!host)return;
  setTimeout(function(){if(!room||!atGate())return;ask(SD.FIN+"웨이브 완주!","잡은 몹 "+SU.n(S.st.kill)+", 싸운 시간 "+Math.floor(S.play/60)+"분.<br>그런데 마왕이 쓰러진 자리에서 눈이 녹고 있어요. 마왕의 얼음이 누르고 있던 것이 올라와요. 더 깊이 가면 새 몹과 용암이 기다려요.","더 깊이 가기",hellGo,"산장으로 돌아가기");
    var b=$("ask").querySelector('[data-y="0"]');if(b)b.dataset.y="2";},now?0:2600);}
function hellGo(){if(!atGate())return;var s0=S;document.body.classList.add("sdjoy");SS.play("sdcreak");ban("눈이 녹아요","얼음 밑에서 불빛이 올라와요","",0,3600);
  SV.hellIn(function(){document.body.classList.remove("sdjoy");if(S!==s0||!room)return;SV.view("place");ban("인페르노","마왕의 배후에는 지옥이 있었어요","",0,3000);SND.play("sdcalm");setTimeout(function(){if(S===s0&&room)hellRule();},2200);},cinOn()?8:1.2);
  S.hl=1;dirty=true;save();push();}
/* 새 규칙이 처음 나오는 웨이브에 한 번씩: 용암 넘침과 식히기(101), 담금질 터(109) */
/* 지옥이 한 단계 깊어지는 웨이브(hell.js 의 STG 와 같은 때)에 짧게 알림 */
var DEEP={108:["불의 강","땅이 갈라지고 용암이 차올라요"],121:["뼈의 들","길가에 거인의 뼈와 사슬이 드러나요"],141:["지옥문 앞","뿔 달린 문이 열려 있어요"]};
function hellDeep(){var d=hell()&&DEEP[S.w];if(d&&$("modal").hidden)ban(d[0],d[1],"",0,2600);}
function hellRule(){if(!host||!hell()||S.ph!=="place"||atGate()||SV.hellOn()||!$("modal").hidden||!$("ask").hidden)return;var k=S.w>=SD.HLP.lava.w0?"t":"l",L=jget("sd-hell",{});if(L[k])return;L[k]=1;if(k==="t")L.l=1;store("sd-hell",JSON.stringify(L));
  $("mTitle").textContent=k==="t"?"새 규칙: 담금질 터":"인페르노의 새 규칙";$("mBody").innerHTML=SU.hrule(k);$("mBtns").innerHTML='<button class="btn pri" id="mClose">알겠어요</button>';$("modal").hidden=false;}
/* ───── 작은 지도: 땅이 넓어진 뒤부터. 누르거나 끌면 그곳을 봄 ───── */
var mmT=0,mmB=null,mmK="",mmV=null;
function miniOn(){var on=S.w>=SD.LANDS[1].w&&(S.ph==="place"||S.ph==="def");if($("mini").hidden===on)$("mini").hidden=!on;document.body.classList.toggle("sdmini",on);if(on)mini();}
function mini(){
  var t=Date.now();if(t-mmT<160)return;mmT=t;var c=$("mini"),l=SD.landNo(S.w),D=Math.min(2,window.devicePixelRatio||1),W=SD.waveOf(S.seed,S.w),bx=[l>1?-43:-24,l>0?43:24,l>2?-62:-36,20],r=c.parentNode&&c.clientWidth||120,k=r/(bx[1]-bx[0]),h=Math.round((bx[3]-bx[2])*k),key=l+":"+S.w+":"+r;
  if(c.style.height!==h+"px")c.style.height=h+"px";
  function X(x){return (x-bx[0])*k;}function Y(z){return (z-bx[2])*k;}
  if(mmK!==key){mmK=key;c.width=Math.round(r*D);c.height=Math.round(h*D);mmB=document.createElement("canvas");mmB.width=c.width;mmB.height=c.height;var g=mmB.getContext("2d");g.scale(D,D);
    SD.LANDS.forEach(function(q,i){if(i>l)return;q=q.rect;g.fillStyle="#dfe8ff2e";g.fillRect(X(q[0]),Y(q[2]),(q[1]-q[0])*k,(q[3]-q[2])*k);});
    g.lineCap=g.lineJoin="round";function road(R,s,w){g.strokeStyle=s;g.lineWidth=w;g.beginPath();SD.RT[R].p.forEach(function(p,i){if(i%3&&i<SD.RT[R].p.length-1)return;g[i?"lineTo":"moveTo"](X(p[0]),Y(p[1]));});g.stroke();}
    SD.ways(S.w).forEach(function(R){road(R,"#8492c8",3*k+.6);});W.rl.forEach(function(R){road(R,"#8fe6ff",Math.max(1.4,1.1*k));});
    g.fillStyle="#ffb24a";g.fillRect(X(-3.2),Y(8.2),6.4*k,1.8*k);g.beginPath();g.arc(X(0),Y(15.5),2.6*k,0,7);g.fill();}
  mmV=function(e){var b=c.getBoundingClientRect();SV.go(bx[0]+(e.clientX-b.left)/b.width*(bx[1]-bx[0]),bx[2]+(e.clientY-b.top)/b.height*(bx[3]-bx[2]));};
  var g2=c.getContext("2d");g2.setTransform(1,0,0,1,0,0);g2.clearRect(0,0,c.width,c.height);g2.drawImage(mmB,0,0);g2.scale(D,D);
  function dot(x,z,q,f){g2.fillStyle=f;g2.beginPath();g2.arc(X(x),Y(z),q,0,7);g2.fill();}
  S.T.forEach(function(o){dot(o.x,o.z,2.3,SD.TK[o.k].dev?"#c98a5a":"#ffc45e");});S.M.forEach(function(m){if(m.hp>0)dot(m.x,m.z,m.el||SD.MK[m.k].big===2?2.9:1.7,"#b78cff");});dot(S.h.x,S.h.z,2.4,"#ffffff");
  var v=SV.seen4();if(v[0]&&v[1]&&v[2]&&v[3]){g2.strokeStyle="#ffffffd0";g2.lineWidth=1.3;g2.beginPath();v.forEach(function(p,i){g2[i?"lineTo":"moveTo"](X(p.x),Y(p.z));});g2.closePath();g2.stroke();}
}
on("mini","pointerdown",function(e){e.stopPropagation();try{$("mini").setPointerCapture(e.pointerId);}catch(x){}if(mmV){mmV(e);mmT=0;}});
on("mini","pointermove",function(e){if(e.buttons&&mmV){mmV(e);mmT=0;}});
var endT=0;
function finish(){
  if(!host){endT=setTimeout(function(){if(S&&S.ph==="over")showEnd(false,0);},1500);return;}
  wipeRun();var w=SD.cleared(S),b,neu,C;
  if(S.tst){clearTimeout(endT);endT=setTimeout(function(){if(S&&S.ph==="over")showEnd(false,w);},1900);return;}   /* 미리보기에서 101웨이브부터 해 본 판은 아무 기록도 남기지 않음 */
  if(S.ch){C=jget("sd-ch",{});b=+C[S.ch]||0;neu=w>b;if(neu){C[S.ch]=w;store("sd-ch",JSON.stringify(C));}}   /* 도전 기록은 이 기기에만. 규칙이 달라 순위와 업적에는 넣지 않음 */
  else{b=+store("sd-best")||0;neu=w>b;if(neu)store("sd-best",String(w));}
  var H=jget("sd-hist",[]);H.unshift({t:Date.now(),w:w,k:S.st.kill,s:Math.round(S.play),y:S.why,c:S.ch||undefined});store("sd-hist",JSON.stringify(H.slice(0,20)));
  if(!S.ch){srvSave(w);runLog(w);}
  clearTimeout(endT);endT=setTimeout(function(){if(S&&S.ph==="over")showEnd(neu&&w>0,Math.max(b,w));},1900);
}
function showEnd(neu,best){$("end").innerHTML=SU.end(S,best,neu,host);$("end").hidden=false;document.body.classList.add("sdend");}

/* ───── 화면 그리기(값이 바뀔 때만 고침) ───── */
var hudT=0,seen=jget("sd-seen",{});
function hud(dt){
  if($("play").hidden)return;
  if(SV.hellOn()&&host){["tray","plan","fight","info","intel"].forEach(function(k){$(k).hidden=true;});dirty=true;return;}
  if(joy){if(!paused)joy.t-=dt;if(joy.ph!==S.ph||joy.w!==S.w||joy.t<=0)joyEnd();else return;}
  if(lastPh!==S.ph||lastW!==S.w){if(joyOn())return;phase();}
  var ph=S.ph;
  labelsPos();kxPos();leftPos();
  hudT-=dt;if(hudT>0&&!dirty)return;hudT=.12;
  txt("wNo",S.w);txt("wOf",S.ch?"/ "+SD.CHW:atGate()?"완주":hell()?"인페르노":S.w>SD.FIN?"무한":"/ "+SD.FIN);$("hWave").classList.toggle("inf",S.w>SD.FIN);miniOn();txt("cN",SU.n(S.money));document.body.classList.toggle("big",S.money>99999);
  wid("gB",S.gate/SD.GATEHP);wid("bB",S.base/SD.BASEHP);txt("gN",S.gate<=0?"부서짐":Math.ceil(S.gate));txt("bN",Math.ceil(S.base));
  var t="",s="",f=0;
  if(ph==="place"){t=S.po?"공격 전 배치":"배치";s=!host?"타워를 고르는 중":S.po?"다 되면 공격을 준비해요":S.wt==null?"준비되면 배치 완료를 눌러요":hold?"대기 시간을 멈췄어요":Math.ceil(S.wt)+"초 뒤에 시작해요";}
  else if(ph==="def"){var all=ui.tot&&ui.tot.w===S.w?ui.tot.n:(ui.tot={w:S.w,n:SD.waveOf(S.seed,S.w).Q.length}).n,left=S.Q.length+S.M.length;t="방어";s="남은 적 "+left;f=1-left/all;}
  else if(ph==="plan"){t="공격 준비";s="들를 곳과 조를 정해요";}
  else if(S.off){var mu=S.off.B.filter(SD.must),liv=mu.filter(function(b){return b.hp>0;}).length;t=S.off.ot?"막판":"공격";s=S.off.ot?"성채가 무너져 가요 · 상대 공격 +"+Math.floor(S.off.ot*SD.LSD*100)+"%":"남은 건물 "+liv+" · "+Math.max(0,Math.ceil(S.off.left))+"초";f=1-liv/mu.length;}
  else t="끝";
  $("hSub").classList.toggle("soon",ph==="place"&&S.wt!=null&&S.wt<=5&&!hold);
  var pw=ph==="place"||ph==="plan";$("hPw").hidden=!pw;if(pw)html($("hPw"),SU.pwr(S));document.body.classList.toggle("sdpw",pw);
  bossBar();txt("hPh",t);txt("hSub",s);$("hPg").firstChild.style.width=(f*100).toFixed(1)+"%";$("hPg").style.visibility=ph==="def"||ph==="off"?"":"hidden";
  $("intel").hidden=ph!=="place";$("tray").hidden=ph!=="place"&&!(ui.shop&&ph==="def")||!host;$("plan").hidden=ph!=="plan"||!host;$("fight").hidden=!(ph==="def"||ph==="off")||!host;
  pauseUp(ph);
  SV.mark.lanes=ph==="place"?lanesOf(SD.waveOf(S.seed,S.w).sum):ph==="def"?lanesOf(S.Q.concat(S.M)):null;
  if(ph==="place"&&dirty)paintPlace();
  if(ph==="plan"&&dirty)paintPlan();
  if(ph==="def"&&(ui.mv||ui.card))defMarks();if(ph==="def"||ph==="off")paintFight();shopUp();kxUp();
  html($("undo"),host&&(ph==="place"||ph==="plan")?SU.undo(S):host&&ph==="def"&&!SD.unNo(S)?SU.unmk(S):"");if(host&&ph==="def"&&!SD.unNo(S))$("undo").querySelector("small").textContent=SU.unmkS(S);   /* 단추는 그대로 두고 남은 초만 바꿈: 누르는 사이에 바뀌면 안 눌림 */
  html($("goal"),host&&(ph==="place"||ph==="def")?SU.goal(S):"");
  hint();dirty=false;
}
function txt(id,v){var e=$(id);v=String(v);if(e._t!==v){e._t=v;e.textContent=v;}}
function wid(id,f){f=(Math.max(0,Math.min(1,f))*100).toFixed(1)+"%";var e=$(id);if(e._w!==f){e._w=f;e.style.width=f;}}
function hint(){
  var h="",ph=S.ph;
  if(!host)h="관전 중";
  else if(ph==="place"){
    if(ui.card)h=putHint();
    else if(ui.tw)h=arm(ui.tw)?"빛나는 칸을 누르면 그리로 옮겨요":"";
    else h=S.T.length?"":mob()?"타워를 누르거나 끌어서 빛나는 칸에 놓아요":"타워를 끌어다 빛나는 칸에 놓거나, 누르고 칸을 골라요";
  }else if(ph==="def"&&ui.card)h=putHint();
  else if(ph==="def"&&ui.mv&&twOf(ui.mv)){var mt=twOf(ui.mv),no=SD.shiftNo(S,mt);h=no==="cd"?Math.ceil(mt.mc)+"초 뒤에 다시 옮길 수 있어요":no==="go"?"달려가는 중이에요":no==="zz"?"멈춰 있어 옮길 수 없어요":no==="dn"?"쓰러져 있어 옮길 수 없어요":no==="mg"?"합치는 중이에요":no==="no"?"함정은 싸우는 중에 옮길 수 없어요":!arm(ui.mv)?"옮기려면 옮기기를 눌러요. 바닥을 누르면 "+meN("이","가")+" 가요":"빛나는 칸을 누르면 그리로 달려가요. 달리는 동안은 공격하지 못해요";}
  else if(ph==="def"&&ui.sk>=0)h=SD.HS[S.h.wp].job;
  else if(ph==="def"&&meOn()&&S.t<25)h=meN("은","는")+" 직접 움직일 수 있어요. 바닥을 누르면 그리로 가요";
  else if(ph==="def"&&!hsK&&S.t>6&&!SD.hsNo(S)&&S.M.length>2)h="온기가 모였어요. "+SD.HS[S.h.wp].n+" 단추를 누르고 던질 곳을 눌러요";
  else if(ph==="def")h=S.t<10&&S.w===2?"타워를 누르면 전투 중에도 옮기거나 조합할 수 있어요":!(S.cb||[]).length&&S.w<5&&S.M.some(function(m){return m.bu>0;})?"불붙은 몹을 수비대장이 맞히면 뜨거운 김이 터져요":"";
  else if(ph==="off")h=ui.sk>=0?SD.SK[ui.sk].job:S.t<9&&S.w<3?"아래 기술을 고르고 도울 곳을 눌러요":"";
  html($("hint"),h);
}
/* 손에 든 것을 어디에 놓을지. 자리가 다 찼으면 합치기만 됨 */
function putHint(){var k=ui.card,m=canMate(k),q=SD.roadOf(ck(k),cv(k)),f=freeSpots(k).length;return f?(q===1?"빛나는 길목을 누르면 세워요":"빛나는 칸을 누르면 세워요")+(m?"<br><span>고리가 둘린 타워를 누르면 합쳐요</span>":""):m?"자리가 다 찼어요. 고리가 둘린 타워를 누르면 합쳐요":"자리가 다 찼어요. 놓인 타워끼리 합치면 자리가 나요";}
function trayBox(){var T=$("tray");if(!T.firstChild)T.innerHTML='<div class="tL"></div><button class="ib" id="shX" data-a="shop" aria-label="닫기">'+SU.ic("x")+'</button><div class="tR"><button class="gb" id="iBtn" data-a="intel"></button><button class="gb" id="fBtn" data-a="forge"></button><button class="go" data-a="go"></button></div>';}
function paintPlace(){
  html($("intel"),SU.intel(S,ui.tab,ui.open,seen));$("intel").classList.toggle("show",ui.iopen);document.body.classList.toggle("sdintel",ui.iopen);
  if(host){
    var T=$("tray");trayBox();
    html(T.querySelector(".tL"),SU.tray(S,ui.card));
    html($("fBtn"),SU.ic("merge")+'조합·강화'+rdy());html($("iBtn"),SU.ic("eye")+(ui.iopen?"닫기":"적 정보"));
    var g=T.querySelector(".go");var er=SD.early(S);html(g,S.po?'<span>공격 준비로</span><small>타워 '+SU.cnt(S)+'</small>':S.wt==null?'<span>배치 완료</span><small>타워 '+SU.cnt(S)+'</small>':'<span>바로 시작</span><small>'+(er?SU.ic("coin")+"+"+er:"")+'</small>');
    g.disabled=!beasts();
  }
  placeMarks();
}
/* 오른쪽 위 멈춤 단추: 방어와 공격은 판을, 웨이브 사이에는 대기 시간을 멈춤. 멈출 것이 없으면 숨김 */
function pauseUp(ph){var b=$("bPause"),pl=ph==="place",on_=pl?hold:paused;b.hidden=!host||!(ph==="def"||ph==="off"||pl&&S.wt!=null);if(b.hidden)return;
  html(b,SU.ic(on_?"play":"pause")+"<span>"+(on_?"이어 하기":"멈춤")+"</span>");b.classList.toggle("on",on_);b.setAttribute("aria-label",pl?(hold?"대기 시간 이어 가기":"대기 시간 멈추기"):paused?"이어서 하기":"잠시 멈춤");}
function beasts(){return S.T.filter(function(t){return !SD.TK[t.k].dev;}).length;}
function twOf(id){for(var i=0;i<S.T.length;i++)if(S.T[i].id===id)return S.T[i];return null;}
/* 합칠 수 있는 타워들: 손에 들거나 고른 것(k, 놓인 것이면 t)과 짝이 되는 것 */
function mateL(k0,t){var k=ck(k0),pl=t&&!ui.card,hd=k0==="@",df=S.ph==="def",a;if(!k)return [];if(SD.TK[k].dev)return SD.TK[k].g||pl&&t.u?[]:S.T.filter(function(o){return o!==t&&o.k===k&&!o.u&&!SD.noMat(S,o)&&!(df&&SD.nearMob(S,o));});a=pl?t:hd?S.hd:{k:k};var all=hd||pl&&(ui.mm||ui.ghost);if(pl&&df&&SD.mergeNo(S,t))return [];
  return S.T.filter(function(o){return o!==t&&!SD.TK[o.k].dev&&!(df&&SD.mergeNo(S,o))&&(all||SD.keyOf(o)===SD.keyOf(a))&&(SD.sums(S,o,a).length||pl&&SD.sums(S,a,o).length);});}
/* 끌고 있는 것(놓인 타워 id 나 손에 든 것)과 함께 전용 조합식에 들어가는 타워: {타워 id: 재료가 다 있으면 2, 모자라면 1}. 0.5초마다 다시 셈 */
function rxM(d){var o,n=Date.now();if(!d||!d.id&&!inHand(d.k))return {};if(d.rx&&n-d.rxT<500)return d.rx;d.rxT=n;d.rx={};o=d.id?{r:d.id,t:twOf(d.id)}:{r:"@",t:S.hd};if(o.t)S.T.forEach(function(q){if(q===o.t)return;var X=SU.pairRx(S,q,o);if(X.length)d.rx[q.id]=X[0].full?2:1;});return d.rx;}
function mateAt(cx,cy,k,t){var h=towerAt(cx,cy,1);return h&&mateL(k,t).some(function(o){return o.id===h;})?h:null;}
function inHand(k){return k==="@"&&!!S.hd;}
/* 바로 만들 수 있는 조합식 수(0.6초마다 다시 셈) */
var rdT=0,rdN=0;function rdyN(){var n=Date.now();if(n-rdT>600){rdT=n;rdN=SU.ready(S);}return rdN;}function rdy(){var n=rdyN();return n?'<em class="rdy">'+n+'</em>':"";}
function freeSpots(k,not){var t=not&&twOf(not),v=t?t.v||"":cv(k);k=ck(k);if(!k||v&&SD.UN[v]&&SD.UN[v].big)return [];var nm_=S.ph==="def"&&SD.TK[k].dev;return SD.SPOT.filter(function(q){return !SD.placeNo(S,k,q.i,not,v)&&!(nm_&&SD.nearMob(S,q));}).map(function(q){return q.i;});}
/* 알파카를 고르면 응원을 받을 타워들, 다른 타워를 고르면 그 자리를 응원하는 알파카 */
function buffed(k,s,q,not){return S.T.filter(function(o){if(o.id===not||SD.TK[o.k].dev||(o.k==="alp")===(k==="alp"))return false;return Math.hypot(o.x-s.x,o.z-s.z)<=(k==="alp"?q.R:SD.sOf(S,o).R);}).map(function(o){return {x:o.x,z:o.z,R:o.k==="alp"?SD.sOf(S,o).R:0};});}
/* 그 자리에 놓으면 설 곳. 두 칸을 차지하는 함정은 두 칸의 가운데(s2 는 나머지 한 칸) */
function seatAt(k,sp,t){var p=SD.TK[k]&&SD.TK[k].span&&SD.pair(S,sp,t&&t.id);if(!p)return SD.seat(k,SD.SPOT[sp]);var a=SD.SPOT[p[0]],b=SD.SPOT[p[1]];return {x:(a.x+b.x)/2,z:(a.z+b.z)/2,s2:p[0]===sp?p[1]:p[0]};}
/* 화살표를 그릴 길: 준비 중에는 이번 웨이브에 몹이 올 길 모두, 방어 중에는 아직 몹이 남은 길만 */
function lanesOf(L){return L.reduce(function(a,x){var r=x.r+(SD.MK[x.k].fly?SD.NR:0);if(SD.RT[r]&&a.indexOf(r)<0)a.push(r);return a;},[]).sort(function(a,b){return a-b;});}
/* 세로 화면: 되돌리기와 +− 가 창 바로 위에 서게, 창의 높이가 바뀔 때마다 알려 줌 */
function infoTop(){var inf=$("info");if(inf.hidden||!mob())return;var ih=Math.round(innerHeight-inf.getBoundingClientRect().top+8);if(inf._h!==ih)document.body.style.setProperty("--ih",(inf._h=ih)+"px");if(!inf._ro&&window.ResizeObserver)(inf._ro=new ResizeObserver(infoTop)).observe(inf);}
function placeMarks(){                             /* 자리·사거리·길 표시 */
  if(ui.ma&&ui.ma!==selId())ui.ma=null;
  var M=SV.mark,t=ui.tw&&twOf(ui.tw),k0=ui.card||(ui.ghost&&ui.ghost.k)||(t&&t.k),k=ck(k0),W=SD.waveOf(S.seed,S.w),sp=null;
  var am=!!t&&!ui.card&&arm(ui.tw);M.spots=k&&host&&(ui.card||ui.ghost||am)?freeSpots(k0,t&&t.id):null;M.mg=k&&host?mateL(k0,t).map(function(o){return {x:o.x,z:o.z,on:ui.ghost&&ui.ghost.mg===o.id};}):null;M.sel=M.sel2=null;M.range=null;M.buf=null;
  if(ui.ghost)sp=ui.ghost.sp;else if(ui.hov!=null&&k)sp=ui.hov;else if(t)sp=t.sp;
  if(sp!=null&&k){var s=seatAt(k,sp,t);M.sel2=s.s2;var q=t&&t.k===k&&!ui.card?SD.sOf(S,t):SD.stat(S,k,cv(k0));M.sel=sp;M.range={x:s.x,z:s.z,R:q.R,MIN:q.MIN,cover:SD.cover(s.x,s.z,q.R,q.MIN,W.rl)};M.buf=buffed(k,s,q,t&&t.id);}
  if(ui.mk)mkMarks();else if(ui.cr){M.sel=M.sel2=M.range=M.buf=M.spots=M.mg=null;}
  var inf=$("info"),show=k&&host&&S.ph==="place"&&!crOn()&&!((ui.ghost||am)&&mob());inf.hidden=!show;document.body.classList.toggle("sdinfo",!!show);if(show)html(inf,SU.info(S,k0,t&&!ui.card?t:null,k==="alp"&&M.buf?M.buf.length:-1,ui.mm,am));if(show&&mob())infoTop();if(!show||ui.card)inf._k="";else if(inf._k!==ui.tw){inf._k=ui.tw;seeT(inf);}
}
/* 길 어귀의 "누가 몇 마리" 표 */
var spL=[];
function spawnLabels(){spL.forEach(function(q){q.el.remove();});spL=[];if(S.ph!=="place")return;
  SU.spawn(S).forEach(function(q){var d=document.createElement("div");d.className="spw";d.innerHTML=q.h;$("labels").appendChild(d);spL.push({el:d,r:q.r});});}
/* 적이 셋 이하로 남으면 그 위에 화살표. 화면 밖이거나 위아래 단추에 가려진 자리면 가장자리에서 그쪽을 가리키고, 누르면 그리로 화면이 옮겨 감 */
var lfA=[],lfB=null;
function leftPos(){var L=$("play").hidden||!S?null:SV.lastFew(),i,q,m,s,W=innerWidth,H=innerHeight;if(!L){if(lfB){lfB=null;lfA.forEach(function(e){e.hidden=true;});}return;}
  if(!lfB||Date.now()-lfB.t>500){var tp=$("hC").getBoundingClientRect(),bt=H;["fBuy","fHero","fSk","hint"].forEach(function(k){var e=$(k),r=e&&!e.hidden&&(k!=="hint"||e.textContent&&getComputedStyle(e).opacity>.1)&&e.getBoundingClientRect();if(r&&r.height&&r.height<H*.6&&r.width>W*.12)bt=Math.min(bt,r.top);});lfB={t:Date.now(),y0:Math.max(tp.bottom,90)+26,y1:Math.max(H*.5,bt-24)};}
  for(i=0;i<3;i++){m=L[i];q=lfA[i];if(!m){if(q)q.hidden=true;continue;}
    if(!q){q=lfA[i]=document.createElement("button");q.className="lfA";q.innerHTML='<i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 3.5 10.5h5V3h7v7.5h5z"/></svg></i>';q.setAttribute("aria-label","남은 적 보기");q.addEventListener("click",function(){var c=SV.cam,z=this._m;if(z){c.tx=z.x;c.tz=z.z;}});$("labels").parentNode.insertBefore(q,$("labels").nextSibling);}
    q._m=m;s=SV.proj(m.x,SV.headOf(m.id)+.7,m.z);var g=SV.proj(m.x,.6,m.z),x=Math.max(26,Math.min(W-26,s.x)),y=Math.max(lfB.y0,Math.min(lfB.y1,s.y)),off=!s.ok||g.x<8||g.x>W-8||g.y>lfB.y1+14||g.y<lfB.y0-14,a=0,j;
    if(off){x=Math.max(30,Math.min(W-88,x));for(j=0;j<i;j++)if(lfA[j]._x!=null&&Math.abs(lfA[j]._x-x)<46&&Math.abs(lfA[j]._y-y)<46)x=lfA[j]._x+(x>W/2?-50:50);a=Math.atan2(g.y-y,g.x-x)-Math.PI/2;}q._x=off?x:null;q._y=y;
    q.hidden=false;q.classList.toggle("off",off);q.style.transform="translate("+Math.round(x)+"px,"+Math.round(y)+"px) rotate("+a.toFixed(2)+"rad)";}}
function labelsPos(){pinPos();if(!spL.length)return;var W=innerWidth,top=mob()?194:innerHeight<481?104:132,hc=$("hC").getBoundingClientRect(),L=[],mr=$("mini").hidden?null:$("mini").getBoundingClientRect(),mb=mr&&mr.width?mr.bottom+20:0;
  spL.forEach(function(q){var p=SD.RT[q.r].p[Math.min(14,SD.RT[q.r].p.length-1)],s=SV.proj(p[0],1.5,p[1]),w=q.w||(q.w=q.el.firstChild.offsetWidth),h=27;L.push({q:q,x:Math.max(w/2+(mob()||innerHeight<481?6:296),Math.min(W-w/2-(mb&&s.y<mb&&Math.max(top,s.y)>mr.top-44?W-mr.left+6:6),s.x)),y:Math.max(top,s.y),w:w,h:h});});
  if(hc.width)L.forEach(function(a){if(Math.abs(a.x-(hc.left+hc.right)/2)<(a.w+hc.width)/2+4)a.y=Math.max(a.y,hc.bottom+a.q.el.firstChild.offsetHeight/2+5);});   /* 위쪽 입구의 표가 "배치" 창 밑에 들어가지 않게 */
  var cb=$("g3cBtn"),cr=cb&&cb.getBoundingClientRect();   /* 채팅 단추 밑에 들어가지 않게 */
  if(cr&&cr.width)L.forEach(function(a){var hh=a.q.el.firstChild.offsetHeight/2;if(a.x-a.w/2<cr.right+4&&a.x+a.w/2>cr.left-4&&a.y-hh<cr.bottom+4&&a.y+hh>cr.top-4)a.y=cr.bottom+hh+5;});
  /* 용암이 올라올 네 칸의 점선을 덮지 않게 위나 아래로 비킴 */
  var lo=SD.hellOf(S)&&SD.lavaOf(S.seed,S.w);if(lo){var X=[],Y=[],c=SD.CELL+.3;[-c,c].forEach(function(a){[-c,c].forEach(function(b){var s=SV.proj(lo.x+a,.2,lo.z+b);X.push(s.x);Y.push(s.y);});});var lx=Math.min.apply(0,X),rx=Math.max.apply(0,X),ty=Math.min.apply(0,Y),by=Math.max.apply(0,Y);
    L.forEach(function(a){var hh=a.q.el.firstChild.offsetHeight/2;if(a.x-a.w/2<rx&&a.x+a.w/2>lx&&a.y-hh<by&&a.y+hh>ty)a.y=ty-hh-4>=Math.max(top,hc.width?hc.bottom+hh+5:0)&&a.y<(ty+by)/2?ty-hh-4:by+hh+4;});}
  L.sort(function(a,b){return a.x-b.x;});
  for(var i=1;i<L.length;i++)for(var j=0;j<i;j++)if(Math.abs(L[i].x-L[j].x)<(L[i].w+L[j].w)/2+4&&Math.abs(L[i].y-L[j].y)<52)L[i].y=L[j].y+54;
  L.forEach(function(a){a.q.el.style.transform="translate("+Math.round(a.x)+"px,"+Math.round(a.y)+"px)";});}
/* 공격 준비 */
var GC=["#ffa52e","#3fd0b8"];
function paintPlan(){
  if(ui.pin>=S.off.pin[ui.g].length)ui.pin=-1;
  var pl=$("plan").querySelector(".pins"),x=pl?pl.scrollLeft:0;if(html($("plan"),SU.plan(S,ui.g,ui.pin))){pl=$("plan").querySelector(".pins");pl.scrollLeft=ui.pend?1e4:x;ui.pend=0;}
  var O=S.off,M=SV.mark,G2=[0,1].filter(function(g){return O.U.some(function(u){return u.g===g;});}),two=G2.length>1,P=O.pin[ui.g];
  M.paths=G2.map(function(g){return {p:O.path[g],c:GC[g],o:two?(g?.45:-.45):0};});
  if(G2.indexOf(ui.g)<0)M.paths.push({p:O.path[ui.g],c:GC[ui.g],o:0});
  M.nodes=[];O.N.forEach(function(n,i){if(SD.pinOk(O,i)&&P.indexOf(i)<0)M.nodes.push(i);});
  M.pins=P.map(function(q){var p=SD.pinAt(O,q),b=typeof q==="number"?null:O.B.filter(function(z){return z.id===q;})[0];return {x:p.x,z:p.z,b:!!b,r:b?SD.BK[b.k].rad+.5:0,c:GC[ui.g]};});
  var un=SD.uncovered(O);M.bad=P.length?O.B.filter(function(b){return SD.must(b)&&un.indexOf(b.id)>=0;}).map(function(b){return b.id;}):null;M.info=ui.bld;
  var b=ui.bld&&O.B.filter(function(q){return q.id===ui.bld;})[0],nw=!b&&ui.skn&&(S.w===SD.LOONW?{loon:1}:SD.SK.filter(function(q){return q.w===S.w;})[0]);$("info").hidden=!b&&!nw;$("info").classList.toggle("nw_",!!nw);document.body.classList.toggle("sdpinfo",!!(b||nw));if(b)html($("info"),SU.bld(b,O.dm,S.w));else if(nw)html($("info"),nw.loon?SU.loonNew():SU.skNew(nw));
  $("play").style.setProperty("--ph",$("plan").offsetHeight+"px");pinLabels();
}
/* 지도 위 번호와 목표물 이름표 */
var pnL=[],pnK="",OBN={store:"돈 더 받기",cage:"우리 편 구하기",altar:"상대 약하게",keg:"크게 폭발"};
function pinLabels(){
  var O=S&&S.ph==="plan"?S.off:null,k=O?ui.g+JSON.stringify(O.pin[ui.g])+S.w:"";if(k===pnK)return;pnK=k;pnL.forEach(function(q){q.el.remove();});pnL=[];if(!O)return;
  function add(c,t,p,h){var d=document.createElement("div");d.innerHTML='<span class="'+c+'">'+t+'</span>';$("labels").appendChild(d);pnL.push({el:d,p:p,h:h});}
  O.B.forEach(function(b){if(!SD.must(b)&&b.hp>0)add("obT",OBN[b.k],b,-1.5);});
  O.pin[ui.g].forEach(function(q,i){var b=typeof q!=="number";add("pnN g"+ui.g,i+1,SD.pinAt(O,q),b?3.4:1.1);});
}
function pinPos(){pnL.forEach(function(q){var s=SV.proj(q.p.x,Math.max(0,q.h),q.p.z+(q.h<0?-q.h:0));var w=q.w||(q.w=q.el.firstChild.offsetWidth/2+3);q.el.style.transform="translate("+Math.round(Math.max(w,Math.min(innerWidth-w,s.x)))+"px,"+Math.round(s.y)+"px)";});}
function setPins(P,sel){if(P.length>SD.PINS){say("들를 곳은 "+SD.PINS+"개까지예요.");SS.play("sdno");return false;}if(!A({t:"pin",g:ui.g,p:P}))return false;ui.pin=sel==null?-1:sel;save();dirty=true;return true;}
/* 지도를 누름: 갈림길이나 건물을 들를 곳에 더하고, 이미 있으면 뺌 */
function tapPlan(cx,cy){
  var O=S.off,hit=null,bd=mob()?32:30,g=SV.pick(cx,cy);ui.skn=false;dirty=true;
  O.N.forEach(function(n,i){if(!SD.pinOk(O,i))return;var p=SV.proj(n.x,0,n.z),d=Math.hypot(p.x-cx,p.y-cy);if(d<bd){bd=d;hit=i;}});
  O.B.forEach(function(b){if(b.hp<=0)return;var big=b.k==="citadel",q=SV.proj(b.x,big?3:1.2,b.z),d=Math.min(Math.hypot(q.x-cx,q.y-cy),g?Math.hypot(b.x-g.x,b.z-g.z)*(mob()?14:16):99)*(big?.45:.9);if(d<bd){bd=d;hit=b.id;}});
  if(hit==null){ui.bld=null;ui.pin=-1;return;}
  var b=typeof hit==="string"?hit:null,P=O.pin[ui.g].slice(),at=P.indexOf(hit);
  if(b&&!SD.pinOk(O,hit)){ui.bld=ui.bld===b?null:b;SND.sfx("click");return;}
  if(at>=0){P.splice(at,1);ui.bld=null;if(setPins(P))SS.play("sdsell");return;}
  P.push(hit);ui.pend=1;if(setPins(P)){ui.bld=b;SS.play("sdpick");}
}
/* 전투 */
/* 방어 중 단추 줄: 뽑기나 손에 든 것, 공용 강화, 고를 특성. 타워를 고르면 그 타워로 할 수 있는 합치기 */
function paintBuy(){var B=$("fBuy"),df=S.ph==="def";B.hidden=!df&&S.ph!=="off";if(S.ph==="off"){html(B,'<button class="by" data-y="sup">'+SU.ic("up")+'<small>강화</small></button>');return;}if(!df)return;var t=ui.mv&&twOf(ui.mv),mm=ui.mm,rn=rdyN();ui.mm=1;ui.mo=t&&!ui.card&&mateL(t.k,t).length?1:0;ui.mm=mm;
  B.classList.toggle("sl",!!t);html(B,SU.cool(S)+SU.buy(S,ui.card)+(ui.ls&&SD.backOk(S,twOf(ui.ls))?'<button class="by mg" data-y="unmv">'+SU.ic("back")+'<small>되돌리기</small></button>':"")+(rn?'<button class="by mg" data-y="rcp">'+SU.ic("book")+'<small>조합식</small><em>'+rn+'</em></button>':""));}
on("fBuy","click",function(e){var b=e.target.closest("[data-y]");if(!b||!host||!S||S.ph!=="def"&&(S.ph!=="off"||b.dataset.y!=="sup"))return;var y=b.dataset.y;hudT=0;
  if(y==="cool"){coolGo(0);}else if(y==="draw"||y==="hand"){draw(b.dataset.h);defOff();}else if(y==="rcp"){SND.sfx("click");forgeOpen("rcp");}else if(y==="sup"){SND.sfx("click");forgeOpen("sup");}else if(y==="pick"){SND.sfx("click");pickOpen(SU.pend(S)[0]);}else if(y==="shop"){SND.sfx("click");ui.mv=null;ui.card=null;defMarks();shop(true);}else if(y==="unmv"){if(A({t:"unshift",id:ui.ls})){SS.play("sdsell");save();say("원래 자리로 돌아가요");}ui.ls=null;}
});
/* 보스 줄: 이름, 체력, 지금 하는 일과 막는 법 */
var BSW={pour:"쇳물을 떠서 뿌리려 해요. 수비대장이 두 번 맞히면 자리가 줄어요",smash:"망치를 휘두르려 해요. 수비대장이 두 번 맞히면 자리가 줄어요",forge:"몹을 두드려 갑옷을 입히고 있어요. 지금 몰아 때리면 망치를 놓쳐요",paw:"곧 돌진해요. 길을 막은 벽이나 빙판이 세워요",bell:"종을 울리려 해요. 쏘아서 종을 떨어뜨려요",lift:"땅을 내리치려 해요. 수비대장이 세 번 맞히면 멈춰요",breath:"포효하려 해요. 곧 몹이 빨라져요",ball:"눈덩이를 들었어요. 쏘아서 부숴요",cut:"길을 가로질러 내리치려 해요",winter:"차가운 숨을 모아요. 불 곁의 타워는 괜찮아요",beck:"부하들을 불러 재촉해요",step:"벽을 밟고 넘으려 해요. 지금 피해가 1.5배예요",palm:"장갑 둘이 내려와요. 길에 놓인 장갑을 때리면 함께 아파해요",whip:"사복검을 길게 휘두르려 해요. 벽이나 바다코끼리에 걸려요",coil:"사복검으로 하나를 감아 당기려 해요. 수비대장이 칼을 세 번 맞히면 풀려요",harp:"하프를 켜요. 북소리나 수비대장이 세 번 맞히면 멈춰요",wind:"바람길을 불려 해요. 불 곁의 타워는 괜찮아요",plow:"쟁기를 박았어요. 지금 몰아 때리면 뒤집혀요"};
function bossBar(){var b=null,H=$("hBs"),g=S.ph==="def"&&S.gl;if(S.ph==="def")S.M.forEach(function(m){if(SD.MK[m.k].boss&&!m.sm)b=m;});if(g&&g.ph<2)b={k:"ghand",hp:g.h[0].hp+g.h[1].hp,mh:g.h[0].mh+g.h[1].mh,gt:g.ph>1?"두 손이 물러갔어요. 산을 넘어와요!":g.c?"손을 내리치려 해요":g.on?"손이 길에 놓여 있어요. 지금 때려요":""};if(g&&g.ph<2&&g.on)S.M.forEach(function(m){if(m.id===g.on)b.hp+=m.hp-g.h[g.hd].hp;});
  if(b&&b.k==="xkett"){var tw={k:b.k,hp:0,mh:0,gt:""},tn=0;S.M.forEach(function(m){if(m.k==="xkett"){tw.hp+=Math.max(0,m.hp);tw.mh=Math.max(tw.mh,m.mh*2);tn++;}});tw.gt=tn>1?"두 솥의 체력을 합친 거예요":"하나 남았어요";b=tw;}   /* 쌍둥이 솥은 둘을 합쳐 한 줄로 */
  if(H.hidden!==!b)H.hidden=!b;$("hC").classList.toggle("bs",!!b);if(!b)return;
  var o=b.opn>0,c=b.cs;txt("hBn",SD.MK[b.k].n);txt("hBt",b.gt!=null?b.gt:b.tf>0?"누르면 넘어가요":b.co?"타워를 감아 당기고 있어요. 수비대장이 세 번 맞혀요":o&&b.nm?"가면을 바꾸고 있어요. 피해가 1.5배로 들어가요":o?"약점이 열렸어요! 피해가 1.5배로 들어가요":c?BSW[c.k]:b.psh>0?"벽을 미는 동안 배가 드러났어요. 피해가 1.25배예요":b.hi>0?"연줄이 "+b.hi+"개 남았어요. 얼레꾼을 쓰러뜨려요":b.dash?"돌진 중이에요!":"");H.className=o?"op":c||b.dash?"ca":"";$("hBb").style.width=Math.max(0,b.hp/b.mh*100).toFixed(1)+"%";}
var WPK=Object.keys(SD.WP),WPS={ball:"눈구슬",sling:"새총",glaive:"글레이브",blaster:"블래스터",staff:"지팡이"},SKC=SU.SKC;
function paintFight(){
  var off=S.ph==="off";paintBuy();
  var h=S.h,ow=WPK.filter(function(k){return S.own.indexOf(k)>=0;}),F=$("fHero");
  html(F,'<div>'+(off?'<p class="hhp'+(h.dn?" dn":"")+'"><span>'+(h.dn?meN("이","가")+" 쓰러졌어요. 다음 웨이브에 일어나요":meN())+'</span>'+(h.dn?"":'<u><s></s></u>')+'</p>':'<p class="wpN">'+SD.WP[h.wp].n+' · '+SD.WP[h.wp].job+'</p>')+(ow.length<2||off&&h.dn?"":'<div>'+ow.map(function(k){return '<button class="wp'+(h.wp===k?" on":"")+'" data-w="'+k+'" aria-label="'+SD.WP[k].n+'">'+SU.ic(k)+'<small>'+WPS[k]+'</small></button>';}).join("")+'</div>')+'</div>');
  if(off&&!h.dn){var hb=F.querySelector(".hhp s"),hw=Math.round(h.hp/h.mh*100);if(hb._w!==hw){hb._w=hw;hb.style.width=hw+"%";}}
  var K=$("fSk");
  if(!off){var hs=SD.HS[h.wp],hn=SD.hsNo(S),hw_=Math.floor(S.hw||0);html(K,SU.hskill(S));K.firstChild.querySelector("s").style.width=(S.hw||0).toFixed(1)+"%";var ht=K.firstChild.lastChild;if(ht._t!==hw_)ht.textContent=ht._t=hw_;var hb_=K.lastChild.firstChild,hc_="sk hs "+(ui.sk===0?"on ":"")+(hn==="mp"?"no mp":"");if(hb_._c!==hc_){hb_._c=hc_;hb_.className=hc_;}if(ui.sk>=0&&hn==="mp"){ui.sk=-1;SV.mark.aim=null;}
  }else{html(K,SU.skills(S));var O=S.off,mb=K.firstChild,mp=Math.floor(O.mp);
    mb.querySelector("s").style.width=(O.mp/SD.MP.max*100).toFixed(1)+"%";var t=mb.lastChild;if(t._t!==mp)t.textContent=t._t=mp;
    SD.SK.forEach(function(s,i){if(S.w<s.w)return;var b=K.lastChild.children[i],no=SD.skNo(S,i),c=(ui.sk===i?"on ":"")+(no&&no!=="gap"?"no "+no:"");if(b._c!==c){b._c=c;b.className="sk "+c;}var u=b.querySelector(".us_"),l=s.u-O.us[i];if(u._l!==l){u._l=l;for(var q=0;q<s.u;q++)u.children[q].className=q<l?"on":"";}});
    if(ui.sk>=0&&/lock|use|mp/.test(SD.skNo(S,ui.sk))){ui.sk=-1;SV.mark.aim=null;}}
  html($("bSpd"),"<b>×"+speed+"</b>");$("bSpd").setAttribute("aria-label","빠르기 "+speed+"배");
}
function setPause(p){if(!host||!S||S.ph!=="def"&&S.ph!=="off")p=false;paused=p;$("stopv").hidden=!p;hudT=0;}
function castAt(cx,cy){var p=SV.pick(cx,cy),i=ui.sk;ui.sk=-1;SV.mark.aim=null;hudT=0;if(!p||i<0)return;if(S.ph==="def"){if(A({t:"hskill",x:p.x,z:p.z})){hsUse();return;}}else if(A({t:"skill",i:i,x:p.x,z:p.z}))return;SS.play("sdno");}
function aim(cx,cy){if(ui.sk<0)return;var p=SV.pick(cx,cy);if(p)SV.mark.aim={x:p.x,z:p.z,r:skOf(ui.sk).r*SD.C,c:S.ph==="def"?"#ffd27a":SKC[ui.sk]};}
function skOf(i){return S.ph==="def"?SD.HS[S.h.wp]:SD.SK[i];}
function hsUse(){SS.play("sdskill");try{localStorage.setItem("sd-hs","1");}catch(e){}hsK=1;}
/* 직접 움직이는 동물 안내: 한 번 움직일 때까지 방어 중에 발밑 고리와 이름표를 보여 줌(이 기기에 기억) */
var mvK=0,meS=0;try{mvK=+localStorage.getItem("sd-mv")||0;}catch(e){}
function meOn(){return !mvK&&host&&S&&S.ph==="def";}
function meN(a,b){var n=SD.NM[S.h.an]?SD.NM[S.h.an][0]:"수비대장",c=n.charCodeAt(n.length-1)-44032;return n+(a?c>=0&&c%28?a:b:"");}
function meMoved(){if(mvK)return;mvK=1;try{localStorage.setItem("sd-mv","1");}catch(e){}}
function meUp(){var e=$("meTag"),on_=meOn()&&!joy&&!cine&&!$("play").hidden&&$("wait").hidden,p=on_&&SV.proj(S.h.x,3.1,S.h.z);SV.mark.me=on_?1:null;if(p&&!meS){meS=1;if(p.y>innerHeight*.62)SV.pan(0,innerHeight*.56-p.y);}   /* 단추에 가려 있으면 화면을 한 번만 살짝 옮겨 보이게 */
  on_=!!(on_&&p.ok);if(e.hidden===on_)e.hidden=!on_;
  if(on_){var t=meN();if(e.textContent!==t)e.textContent=t;e.style.transform="translate("+Math.round(p.x)+"px,"+Math.round(p.y)+"px) translate(-50%,-100%)";}}
var hsK=0;try{hsK=+localStorage.getItem("sd-hs")||0;}catch(e){}
function skWhy(i){if(S.ph==="def"){var q=SD.hsNo(S);return q==="mp"?"온기가 "+Math.ceil(SD.HS[S.h.wp].c-(S.hw||0))+" 모자라요. 몹이 쓰러지면 차올라요":"";}var n=SD.skNo(S,i),s=SD.SK[i];return n==="lock"?s.n+": "+s.w+"웨이브에 열려요":n==="use"?"이번 전투에서는 다 썼어요":n==="mp"?"온기가 "+Math.ceil(s.c-S.off.mp)+" 모자라요":"";}
function pickSk(i){if(S.ph==="def"&&(ui.card||ui.mv)){ui.card=ui.mv=null;defMarks();}var w=skWhy(i);if(w){say(w);SS.play("sdno");return false;}ui.sk=ui.sk===i?-1:i;SV.mark.aim=null;SND.sfx("click");hudT=0;return ui.sk>=0;}

/* ───── 대장간·확인 ───── */
function forgeOpen(k,kp){if(!kp)ui.bk={g:ui.bk&&ui.bk.g||0};ui.forge=k||(rdyN()?"rcp":ui.forge)||"rcp";ui.arm=null;$("forge").innerHTML=SU.forge(S,ui.forge,ui.bk);$("forge").hidden=false;document.body.classList.add("sdforge");SV.heroPre(S.h.an);}   /* 무기를 살 수 있는 창을 열 때 나머지 무기도 받아 둠 */
function forgeClose(){$("forge").hidden=true;document.body.classList.remove("sdforge");dirty=true;}
on("forge","keydown",function(e){if(e.key==="Enter"&&e.target.dataset&&e.target.dataset.go){e.preventDefault();e.target.click();}});
on("forge","click",function(e){
  var b=e.target.closest("[data-a],[data-k],[data-w],[data-b],[data-up],[data-cr],[data-bn],[data-gt],[data-all],[data-go],[data-jb]"),D,ok,i;if(!b||!S||!host)return;D=b.dataset;
  if(D.go){var gw=D.go.split("|");ui.bk={j:{g:+gw[0],w:gw[1]},up:ui.bk,y:bkY()};SND.sfx("click");keepScroll();bkY(BK0);return;}   /* 재료를 만드는 법으로, 뒤로는 온 자리로 */
  if(D.jb){var jy=ui.bk.y;ui.bk=ui.bk.up||{g:0};SND.sfx("click");keepScroll();bkY(jy);return;}
  if(D.gt||D.all){ui.bk={g:+D.gt||0};SND.sfx("click");keepScroll();return;}
  if(D.cr){ui.bk=ui.bk||{g:0};ui.bk.y=bkY();var ub=ui.bk;ui.tw=ui.mv=null;forgeClose();ui.bk=ub;mkOpen(D.cr,null,"book");return;}
  if(D.bn){if(A({t:"bench",i:+D.bn})){SS.play("sdput");save();keepScroll();dirty=true;}else SS.play("sdno");return;}
  if(b.dataset.up){if(A({t:"sup",k:b.dataset.up})){SS.play("sdup");save();keepScroll();}else SS.play("sdno");return;}
  if(b.dataset.a==="undo"){doUndo();return;}
  if(b.dataset.w){if(A({t:"wp",k:b.dataset.w})){SS.play("sdpick");save();keepScroll();}return;}
  if(b.dataset.b){if(A({t:"arm",k:b.dataset.b})){SS.play("sdvar");save();keepScroll();}else SS.play("sdno");return;}
  if(b.dataset.a==="close"){SND.sfx("click");forgeClose();return;}
  if(b.dataset.k){ui.forge=b.dataset.k;SND.sfx("click");keepScroll();return;}
});
/* 되돌리기: 전투를 시작하기 전까지 한 일을 하나씩 */
function doUndo(){if(!host||!S)return;if(S.ph==="def"){if(A({t:"unmake"})){SS.play("sdsell");save();ui.mv=null;defOff();rdT=0;hudT=0;say("조합을 되돌렸어요");}else SS.play("sdno");return;}var n=SU.undoN(S);if(!A({t:"undo"})){SS.play("sdno");return;}SS.play("sdsell");save();ui.card=ui.tw=ui.hov=null;say("되돌렸어요: "+n);if(!$("forge").hidden)keepScroll();dirty=true;}
on("goal","click",function(e){if(e.target.closest("[data-tgt]")&&S&&S.tgt)mkOpen(S.tgt);});
on("undo","click",function(e){if(e.target.closest("[data-a]"))doUndo();});
var BKS=[".fR",".two.bk",".rxs",".fB"],BK0=[0,0,0,0];
/* 보이지 않는 줄은 높이를 어림하므로(content-visibility) 맨 위에 보이던 줄 r 과 그 자리 o 도 함께 외워 맞춤 */
function bkY(y){var F=$("forge"),R=BKS.map(function(q,i){var e=F.querySelector(q);if(e&&y)e.scrollTop=y[i];return e?e.scrollTop:0;}),L=F.querySelectorAll(".rx"),b=F.querySelector(".fR"),i,t,e;
  if(!b||!L.length)return R;e=BKS.map(function(q){return F.querySelector(q);}).filter(function(q){return q&&q.scrollHeight>q.clientHeight+2&&/auto|scroll/.test(getComputedStyle(q).overflowY)&&q.contains(L[0]);}).pop()||b;t=e.getBoundingClientRect().top;
  if(y){if(y.r!=null&&L[y.r]){for(i=Math.max(0,y.r-8);i<Math.min(L.length,y.r+14);i++)L[i].style.contentVisibility="visible";e.scrollTop+=L[y.r].getBoundingClientRect().top-t-y.o;}return R;}
  for(i=0;i<L.length;i++){var c=L[i].getBoundingClientRect();if(c.bottom>t){if(e.scrollTop>0){R.r=i;R.o=c.top-t;}break;}}return R;}
function keepScroll(){var l=$("forge").querySelector(".fL"),x=l?l.scrollLeft:0,y=l?l.scrollTop:0;var r=$("forge").querySelector(".rxs"),z=r?r.scrollTop:0;$("forge").innerHTML=SU.forge(S,ui.forge,ui.bk);r=$("forge").querySelector(".rxs");if(r)r.scrollTop=z;l=$("forge").querySelector(".fL");l.scrollLeft=x;l.scrollTop=y;}
/* 타워 소개: 처음 열릴 때 저절로(이 기기에서 한 번), 그 뒤로는 목록에서 눌러 언제든. 전투 중에는 뜨지 않음 */
var tiL=[],tiN=0,tiNew=0,DEBUG_NOTINT=/[?&]notint/.test(location.search);
function tint(L,nw){L=L.filter(Boolean);if(!L.length||!S||S.ph!=="place"&&S.ph!=="plan")return;tiL=L;tiN=0;tiNew=nw?1:0;$("tint").hidden=false;document.body.classList.add("sdtint");tiDraw();}
function tiDraw(){$("tint").innerHTML=SU.intro(S,tiL[tiN],tiN,tiL.length,tiNew);SV.stage("tw_"+tiL[tiN],$("tiC"));var b=$("tint").querySelector(".go");if(b)b.focus({preventScroll:true});}
function tiClose(){if($("tint").hidden)return;$("tint").hidden=true;$("tint").innerHTML="";SV.stage(null);document.body.classList.remove("sdtint");dirty=true;}
function tiNext(){SND.sfx("click");if(tiN+1<tiL.length){tiN++;tiDraw();}else tiClose();}
on("tint","click",function(e){var b=e.target.closest("[data-a]");if(b?b.dataset.a==="next":0)tiNext();else if(b||e.target===$("tint")){SND.sfx("click");tiClose();}});
function opened(){if(DEBUG_NOTINT)return;var kn=jget("sd-tint",[]),L=SD.TL.concat(SD.DL).filter(function(k){return SD.OPEN[k]===S.w;}),nw=L.filter(function(k){return kn.indexOf(k)<0;});if(nw.length&&host){store("sd-tint",JSON.stringify(kn.concat(nw)));tint(nw,1);}else if(L.length&&S.w>1)say("새 타워가 열렸어요: "+L.map(function(k){return SD.TK[k].n;}).join(", "));}
var askF=null;
function ask(t,d,y,f,no,warn){askF=f;$("ask").innerHTML=SU.ask(t,d,y,no,warn);$("ask").hidden=false;var b=$("ask").querySelector('[data-y="1"]');if(b)b.focus({preventScroll:true});}
on("ask","click",function(e){var b=e.target.closest("[data-y]");if(!b&&e.target!==$("ask"))return;$("ask").hidden=true;SND.sfx("click");var f=askF;askF=null;if(b&&b.dataset.y==="1"&&f)f();else if(b&&b.dataset.y==="2"&&S)SD.finish(S);});
function goAsk(){
  if(atGate()){finAsk(1);return;}
  if(!beasts())return;if(S.po){A({t:"go"});return;}
  var W=SD.waveOf(S.seed,S.w),fly=W.sum.some(function(x){return SD.MK[x.k].fly;}),air=S.T.some(function(t){return SD.sOf(S,t).air;}),ln=[];W.sum.forEach(function(x){if(ln.indexOf(x.r)<0&&!SD.MK[x.k].fly)ln.push(x.r);});
  var bare=ln.filter(function(r){return !S.T.some(function(t){var q=SD.sOf(S,t);return q.ty!=="none"&&SD.cover(t.x,t.z,q.R,q.MIN,ln).some(function(c){return c.r===r;});});}),w="";
  if(fly&&!air)w+="<br><b>나는 몹이 오는데 막을 수 있는 타워가 없어요.</b>";
  if(S.hd)w+="<br><b>뽑은 타워를 아직 세우지 않았어요. 다음 웨이브에 세울 수도 있어요.</b>";
  if(SU.pend(S).length)w+="<br><b>아직 고르지 않은 특성 카드가 있어요.</b>";
  if(bare.length)w+="<br><b>"+bare.map(function(r){return SD.RN[r];}).join(", ")+"에 닿는 타워가 없어요.</b>";
  if(!w&&S.w>1){goNow();return;}   /* 빠뜨린 것이 있을 때만 물어봄 */
  ask("배치를 마칠까요?","타워 "+beasts()+"개, 남은 돈 "+SU.n(S.money)+". 시작하면 돌려놓거나 팔 수 없어요. 사기와 강화, 조합은 방어 중에도 돼요."+w,"방어 시작",goNow);
}

/* ───── 배치 입력: 카드 끌기 / 눌러 고르고 자리 누르기 ───── */
/* 옮기기는 단추를 누르거나 끌 때만(사용자, 12-28: 실수로 옮겨짐). ui.ma: 옮길 칸을 고르는 타워. 고른 타워가 바뀌면 저절로 풀림 */
function arm(id){return !!ui.ma&&ui.ma===id;}
/* 누른 곳의 칸: 칸 안을 누르면 그 칸, 조금 벗어나도 가장 가까운 빈 칸 */
function nearSpot(cx,cy,k,not){var p=SV.pick(cx,cy,.3),b=null,bd=S.ph==="def"?2:mob()?3.2:2.5;if(p)freeSpots(k,not).forEach(function(i){var s=SD.SPOT[i],d=Math.hypot(s.x-p.x,s.z-p.z);if(d<bd){bd=d;b=i;}});return b;}
/* 누른 곳의 타워. tight: 놓을 칸을 고르는 중이라 옆 칸 타워가 잡히지 않게 발치만 봄 */
function towerAt(cx,cy,tight,all){var a=SV.proj(-SD.CELL/2,0,-10),z=SV.proj(SD.CELL/2,0,-10),c=Math.hypot(a.x-z.x,a.y-z.y),b=null,bd=tight?c*.56:S.ph==="def"&&!all?Math.max(16,Math.min(30,c*.5)):mob()?36:34,hd=S.ph==="def"&&!tight&&!all?meDist(cx,cy):1e9;S.T.forEach(function(t){if(all&&all.length&&all.indexOf(t.id)<0)return;for(var h=.2;h<(tight?1.1:2.6);h+=.8){var q=SV.proj(t.x,h,t.z),d=Math.hypot(q.x-cx,q.y-cy);if(d<bd){bd=d;b=t.id;}}});return hd<bd?null:b;}
/* 방어 중에 수비대장이 타워와 겹쳐 서 있으면 누른 곳에 더 가까운 쪽 */
function meDist(cx,cy){var b=1e9;for(var h=.2;h<1.8;h+=.5){var q=SV.proj(S.h.x,h,S.h.z);b=Math.min(b,Math.hypot(q.x-cx,q.y-cy));}return b;}
function put(k,sp){var hd=inHand(k);if(A({t:"place",k:ck(k),sp:sp,hand:hd?1:0})){SS.play("sdput");save();ui.tw=null;ui.hov=null;if(hd||S.money<SD.TK[k].cost||!freeSpots(k).length)ui.card=null;return true;}SS.play("sdno");return false;}
function capFull(k){var dv=SD.TK[k].dev;if(dv?SD.devs(S)<SD.capD(S):SD.heads(S)<SD.capU(S))return false;say(dv?"함정은 지금 "+SD.capD(S)+"개까지예요. 합치면 자리가 나요.":"이 도전에서는 타워를 "+SD.capU(S)+"마리까지만 놓아요. 합치면 자리가 나요.");SS.play("sdno");return true;}
function dupIt(id){var t=twOf(id),c=t?SD.TK[t.k].cost:0;if(!t)return;if(S.money<c){say("돈이 "+(c-S.money)+" 모자라요.");SS.play("sdno");return;}if(A({t:"dup",id:id})){SS.play("sdvar");save();rdT=0;SV.preload(["tw_"+t.k+"_up"]);say("합쳤어요: "+SD.TK[t.k].u.n);dirty=true;}else SS.play("sdno");}
/* 놓인 함정(to) 위에 같은 함정을: id 놓여 있던 것, 없으면 새로 사서 */
function devMerge(o){var t=twOf(o.to);if(!o.id){dupIt(o.to);ui.card=null;ui.tw=o.to;return;}if(A({t:"dup",to:o.to,id:o.id})){SS.play("sdvar");save();rdT=0;ui.card=ui.mv=null;ui.tw=o.to;say("합쳤어요: "+SD.TK[t.k].u.n);}else SS.play("sdno");dirty=true;}
function canMate(k){return mateL(k,null).length>0;}
/* 뽑기(h 1 좋은 뽑기): 뽑자마자 손에 들고, 빛나는 자리나 합칠 타워를 누르면 됨 */
function draw(h){h=+h||0;var c=SD.DR[h].c;if(S.hd){ui.card=ui.card==="@"?null:"@";ui.mv=ui.hov=null;ui.sk=-1;SV.mark.aim=null;defOff();dirty=true;return;}if(S.money<c){say("돈이 "+(c-S.money)+" 모자라요.");SS.play("sdno");return;}
  if(!A({t:"draw",h:h})){say("자리가 다 찼어요. 타워를 합치거나 팔아 주세요.");SS.play("sdno");return;}SS.play("sdvar");save();ui.tw=ui.hov=ui.bld=ui.mv=null;ui.sk=-1;SV.mark.aim=null;ui.iopen=false;ui.card="@";var g=SD.gOf(S.hd);if(g>1){say(SD.GD[g].n+" 등급! "+SD.vt(S.hd.k,S.hd.v).n);SV.preload([twN(S.hd.k,S.hd.v)]);}$("tray").classList.remove("got");void $("tray").offsetWidth;$("tray").classList.add("got");var tl=$("tray").querySelector(".tL");if(tl)tl.scrollLeft=0;dirty=true;}
/* 방어 중에 고른 것을 풀면 표시를 지움 */
function defOff(){if(S.ph==="def")defMarks();}
/* 특성 카드 창: 힘을 보탠 타워 하나의 카드 */
function pickOpen(t){if(!t||!SD.cards(S,t))return;ui.pk=t.id;ui.mg=null;$("mrg").innerHTML=SU.pick(S,t);$("mrg").hidden=false;document.body.classList.add("sdtint");}
/* 합치기 창 */
/* 전용 조합식의 재료 칸 창을 두 타워를 넣은 채로 엶. 모자란 재료는 창이 알려 줌 */
function rxOpen(o,r){var X=SU.pairRx(S,twOf(o.to),o.hand?{r:"@",t:S.hd}:{r:o.id,t:twOf(o.id)}),q=X.filter(function(x){return !r||x.e.r===r;})[0];if(!q)return false;if(S.ph==="def")ui.mv=o.to;else ui.tw=o.to;
  var pk={},oi=o.hand?"@":o.id;q.P.forEach(function(p,j){if(p===o.to||p===oi)pk[j]=p;});mkOpen(q.e.r,o.to,"tw",pk);return true;}
function mergeOpen(o){if(!o)return;var a0=twOf(o.to),b0=o.hand?S.hd:o.id&&twOf(o.id);if(!a0||o.id&&!b0)return;if(b0&&!(SD.TK[a0.k].dev?a0.k===b0.k&&!a0.u&&!b0.u&&!SD.TK[a0.k].g:SD.sums(S,a0,b0).length||SD.sums(S,b0,a0).length)&&rxOpen(o))return;
  if(SD.TK[a0.k].dev){devMerge(o);return;}ui.mm=0;var a=twOf(o.to),b=o.id&&twOf(o.id),R;if(!o.id&&!o.hand&&S.money<SD.TK[a.k].cost){say("돈이 모자라요.");SS.play("sdno");return;}
  if(b&&(SD.gOf(b)>SD.gOf(a)||!SD.sums(S,a,b).length)&&SD.sums(S,b,a).length)o={to:o.id,id:o.to};R=SD.sums(S,twOf(o.to),o.id?twOf(o.id):o.hand?S.hd:{k:a.k});if(!R.length){say("이 둘은 합칠 수 없어요.");SS.play("sdno");return;}
  ui.mg=o;ui.pk=null;$("mrg").innerHTML=SU.merge(S,o,b0?SU.pairRx(S,twOf(o.to),o.hand?{r:"@",t:S.hd}:{r:o.id,t:twOf(o.id)}):null);$("mrg").hidden=false;document.body.classList.add("sdtint");SND.sfx("click");SV.preload(R.map(function(r){var z=r.r.split("_");return twN(z[0],z[1]);}));}
function mergeClose(){$("mrg").hidden=true;document.body.classList.remove("sdtint");ui.mg=ui.pk=null;hudT=0;defOff();dirty=true;}
on("mrg","click",function(e){var b=e.target.closest("[data-a],[data-r],[data-tr],[data-sw],[data-rx]"),o=ui.mg,t=ui.pk&&twOf(ui.pk),c;if(!b){if(e.target===$("mrg"))mergeClose();return;}
  if(b.dataset.rx){mergeClose();if(!o||!rxOpen(o,b.dataset.rx))SS.play("sdno");return;}
  if(b.dataset.tr){c=SD.cards(S,t);if(c&&A({t:"trait",id:t.id,c:c.c[+b.dataset.tr]})){SS.play("sdup");save();if(SD.cards(S,t))pickOpen(t);else mergeClose();}else SS.play("sdno");return;}
  if(b.dataset.sw){if(A({t:"swap",id:selId(),k:b.dataset.sw})){SS.play("sdvar");save();}else SS.play("sdno");mergeClose();return;}
  if(b.dataset.a==="reroll"){if(A({t:"reroll",id:t.id})){SS.play("sdpick");save();pickOpen(t);}else SS.play("sdno");return;}
  if(!b.dataset.r){SND.sfx("click");mergeClose();return;}
  if(o&&A({t:"merge",to:o.to,id:o.id,hand:o.hand,r:b.dataset.r,up:b.dataset.u?1:0})){save();ui.card=ui.mv=null;ui.tw=S.ph==="place"?o.to:null;t=twOf(o.to);if(S.ph==="place"){SS.play("sdvar");if(SD.cards(S,t)){pickOpen(t);dirty=true;return;}}mergeClose();}else SS.play("sdno");});
function chooseCard(k){if(S.ph==="def"){ui.mv=ui.ma=null;ui.sk=-1;SV.mark.aim=null;setTimeout(defOff,0);}if(k==="@"){SND.sfx("click");ui.tw=ui.hov=ui.bld=null;ui.card=ui.card==="@"?null:"@";ui.iopen=false;dirty=true;return;}if(!SD.isOpen(S,k)){SND.sfx("click");tint([k]);return;}SND.sfx("click");ui.tw=null;ui.hov=null;ui.bld=null;if(ui.card===k)ui.card=null;else if(!inHand(k)&&!canMate(k)&&capFull(k))ui.card=null;else if(!inHand(k)&&S.money<SD.TK[k].cost){ui.card=null;say("돈이 "+(SD.TK[k].cost-S.money)+" 모자라요.");SS.play("sdno");}else{ui.card=k;ui.iopen=false;SS.play("sdpick");}dirty=true;}
/* ───── 타워를 눌러 조합하기 ─────
   ui.cr {t 타워, e 조합, p 칸마다 넣은 것, s 고르는 칸}. 창이 떠 있는 동안 시간은 멈추고(busy, held), 지도의 재료 타워에 주황색 테두리(SV.mark.ol)와 이름표를 둠 */
var kxL=[],kxK="";
function selId(){return S&&(S.ph==="def"?ui.mv:ui.tw);}
function crOpen(id){var t=twOf(selId()),e=t&&SU.combos(S,t).filter(function(q){return q.id===id;})[0],P;if(!e)return;if((e.kn||e.g===1)&&e.kind!=="add"&&e.kind!=="up"){mkOpen(SU.mkR(e),t.id,"tw");return;}P=SU.first(S,e,t);ui.cr={t:t.id,e:e,p:P,s:0};crNext();ui.mm=0;ui.ma=ui.hov=null;SND.sfx("click");SV.preload([twN(e.k,e.v==="up"?"up":e.v)]);dirty=true;kxUp();}
function crNext(){var c=ui.cr,i;c.s=-1;for(i=0;i<c.p.length;i++)if(!c.p[i]){c.s=i;break;}}
function crClose(all){ui.cr=null;if(all){ui.tw=ui.mv=null;}defOff();dirty=true;kxUp();}
/* 재료로 고를 수 있는 타워인지 보고 칸에 넣거나 뺌. 고르던 칸에 먼저 */
function crPut(r){var c=ui.cr,t=twOf(c.t),L=SU.slotsOf(S,c.e,t),o=SU.pool(S,c.e).filter(function(q){return q.r===r;})[0],i=c.p.indexOf(r),j;if(r===c.t)return;
  if(i>=0){c.p[i]=null;c.s=i;SS.play("sdsell");kxUp();return;}
  if(o)for(j=-1;j<L.length;j++){i=j<0?c.s:j;if(i<0||c.p[i]||!SU.canPut(S,c.e,t,L,c.p,i,o))continue;c.p[i]=r;crNext();SS.play("sdpick");kxUp();return;}
  say(o?"이 조합의 빈칸에는 맞지 않아요.":"지금은 재료로 쓸 수 없어요.");SS.play("sdno");}
function crGo(){var c=ui.cr,e=c.e,t=twOf(c.t),L=SU.slotsOf(S,e,t),o=c.p[1],a=e.kind==="rx"?{t:"craft",r:e.r,to:c.t,use:c.p.map(function(p,i){return [L[i].i,p];})}:e.kind==="dup"?{t:"dup",to:c.t,id:o}:{t:"merge",to:c.t,id:o==="@"?0:o,hand:o==="@"?1:0,r:e.r,up:e.kind==="up"?1:0};
  if(!A(a)){say(S.ph==="def"&&SD.TK[t.k].dev?"몹이 가까이 있어 지금은 합칠 수 없어요.":"지금은 합칠 수 없어요.");SS.play("sdno");return;}
  SS.play("sdvar");save();rdT=0;ui.card=null;var u=e.v==="up"?SD.TK[e.k].u.n:SD.vt(e.k,e.v).n,df=S.ph==="def"&&!SD.TK[e.k].dev;say((df?"합치러 모여요: ":"합쳤어요: ")+u);crClose(1);t=twOf(c.t);if(!df&&t&&SD.cards(S,t))pickOpen(t);}
function crTap(cx,cy){var L=(SV.mark.ol||[]).map(function(q){return q.id;}),h=towerAt(cx,cy,0,L)||towerAt(cx,cy,0,1);if(h)crPut(h);}
/* 고른 타워가 창에 가려 있으면 창 위로 보이게 한 번만 옮김 */
function seeT(el){var t=twOf(ui.cr?ui.cr.t:selId());if(!t||!mob()||el.hidden)return;var p=SV.proj(t.x,.6,t.z),b=el.getBoundingClientRect();if(b.top>200&&p.y>b.top-46)SV.pan(0,b.top-90-p.y,1);else if(b.top>300&&p.y<235)SV.pan(0,Math.min(265,b.top-110)-p.y,1);}
/* ───── 한 번에 조합하기: ui.mk (ui.js 의 mk 를 볼 것) ───── */
function crOn(){return ui.cr||ui.mk;}
function mkOpen(r,me,from,pk){if(!host||S.ph!=="place"&&S.ph!=="def")return;var x=SU.plOf(S,r,pk,me);if(!x)return;ui.card=ui.ma=ui.hov=ui.cr=null;ui.sk=-1;SV.mark.aim=null;ui.mm=0;ui.mk={r:r,me:me||null,pk:pk||{},s:null,put:0,from:from||""};SND.sfx("click");SV.preload([twN(x.k,x.u?"up":x.v)]);dirty=true;hudT=0;defOff();kxUp();}
function mkClose(all){var c=ui.mk;ui.mk=null;ui.hov=null;if(all)ui.tw=ui.mv=null;defOff();dirty=true;kxUp();if(!all&&c&&c.from==="book"){forgeOpen("rcp",1);if(ui.bk&&ui.bk.y)bkY(ui.bk.y);}}
function mkX(){var c=ui.mk;return c&&SU.plOf(S,c.r,c.pk,c.me);}
/* 칸 j 에 넣을 것을 정함. "$" 사기 */
function mkSet(j,v){var c=ui.mk,x=mkX(),s=x.S[j];if(!s)return;x.S.forEach(function(q,i){if(i!==j&&q.e&&q.e.id===v)delete c.pk[i];if(i!==j&&c.pk[i]===v)delete c.pk[i];});if(s.e&&s.e.id===c.me&&v!==c.me)c.me=null;c.pk[j]=v;c.s=null;SS.play("sdpick");kxUp();}
function mkTap(cx,cy){var c=ui.mk,x=mkX(),i,h;if(!x)return;
  if(c.put){var sp=mkSpot(cx,cy,x);if(sp==null){say("밝은 칸을 눌러 주세요.");return;}mkDo(sp);return;}
  var L=(SV.mark.ol||[]).map(function(q){return q.id;});h=towerAt(cx,cy,0,L)||towerAt(cx,cy,0,1);if(!h||x.why==="hid")return;
  function fit(j){return SD.mk.swaps(S,x,j).some(function(o){return o.id===h;});}
  for(i=0;i<x.S.length;i++)if(x.S[i].e&&x.S[i].e.id===h){c.s=c.s===i?null:i;SND.sfx("click");kxUp();return;}
  if(c.s!=null&&fit(c.s)){mkSet(c.s,h);return;}
  for(i=0;i<x.S.length;i++)if(!x.S[i].e&&fit(i)){mkSet(i,h);return;}
  for(i=0;i<x.S.length;i++)if(fit(i)){mkSet(i,h);return;}
  say("이 조합에는 들어가지 않아요.");SS.play("sdno");}
/* 누른 곳에서 가장 가까운 놓을 수 있는 칸 */
function mkSpot(cx,cy,x){var p=SV.pick(cx,cy,.3),b=null,bd=mob()?3.2:2.5;if(p)ui.mk.C.forEach(function(i){var s=SD.SPOT[i],d=Math.hypot(s.x-p.x,s.z-p.z);if(d<bd){bd=d;b=i;}});return b;}
function mkGo(){var c=ui.mk,x=mkX();if(!x||!x.ok){SS.play("sdno");return;}var C=SD.cellsOf(S,x);if(C.length<2){mkDo(C[0]);return;}c.C=C;c.put=1;c.s=null;ui.hov=null;SND.sfx("click");kxUp();if(mob())SV.pan(0,-1,1);}
function mkDo(sp){var c=ui.mk,x=mkX(),a={t:"make",r:c.r,pk:c.pk,me:c.me};if(sp!=null)a.sp=sp;if(!x||!A(a)){say("지금은 합칠 수 없어요.");SS.play("sdno");return;}
  var df=S.ph==="def"&&!x.dev,id=S.ud&&S.ud.id,t;if(S.tgt===c.r)S.tgt="";SS.play("sdvar");save();rdT=0;ui.card=null;say((df?"합치러 모여요: ":"합쳤어요: ")+(x.u?SD.TK[x.k].u.n:x.dev?SD.TK[x.k].n:SD.vt(x.k,x.v).n));mkClose(1);t=id&&twOf(id);if(!df&&t&&SD.cards(S,t))pickOpen(t);}
/* 자리를 고를 때의 표시 */
function mkMarks(){var c=ui.mk,M=SV.mark,x=mkX();M.sel=M.sel2=M.range=M.buf=M.spots=M.mg=null;if(!c||!c.put||!x)return;M.spots=c.C;var sp=ui.hov;if(sp==null)return;var s=seatAt(x.k,sp,null),q=SD.stat(S,x.k,x.u?"u":x.v);M.sel=sp;M.sel2=s.s2;M.range={x:s.x,z:s.z,R:q.R,MIN:q.MIN,cover:SD.cover(s.x,s.z,q.R,q.MIN,3)};}
function kxUp(){
  var K=$("kx"),c=ui.cr,t,df=S&&S.ph==="def",on_=false;
  if(c&&(!S||!room||!host||S.ph!=="def"&&S.ph!=="place"||!(t=twOf(c.t))||SD.noMat(S,t)))c=ui.cr=null;
  var k_=ui.mk;if(k_&&(!S||!room||!host||S.ph!=="def"&&S.ph!=="place"||!mkX()))k_=ui.mk=null;
  if(k_){var kc=K.querySelector(".kxc"),kl=kc?kc.scrollLeft:0;if(k_.put&&!mkX().ok)k_.put=0;if(html(K,SU.mk(S,k_))&&(kc=K.querySelector(".kxc")))kc.scrollLeft=kl;on_=true;mkMarks();}
  else if(c){c.p=c.p.map(function(r){return r&&SD.refOf(S,r)?r:null;});var x=K.querySelector(".kxc"),l=x?x.scrollLeft:0;if(html(K,SU.craft(S,c))&&(x=K.querySelector(".kxc")))x.scrollLeft=l;on_=true;}
  else if(df&&host&&ui.mv&&!ui.card&&(t=twOf(ui.mv))){var y=K.querySelector(".kxr"),q=y?y.scrollLeft:0;if(html(K,SU.sel(S,t,arm(ui.mv)))&&(y=K.querySelector(".kxr")))y.scrollLeft=q;on_=true;}
  var was=K.hidden,wk=k_?"k"+k_.r+k_.put:(c?"c":"s")+selId();if(K.hidden===on_)K.hidden=!on_;if(on_&&(was||K._k!==wk)){K._k=wk;if(!k_||k_.me)seeT(K);}document.body.classList.toggle("sdcr",!!(c||k_));document.body.classList.toggle("sdkx",on_&&!c&&!k_);
  /* 테두리와 이름표 */
  var M=[],L,O;if(k_&&!k_.put){var x_=mkX();if(x_.why!=="hid"){x_.use.forEach(function(u){if(u.at==="T")M.push({id:u.id,on:1,me:u.id===k_.me});});if(k_.s!=null)SD.mk.swaps(S,x_,k_.s).forEach(function(o){if(o.at==="T"&&!M.some(function(m){return m.id===o.id;}))M.push({id:o.id});});}}
  else if(k_){}else if(c){t=twOf(c.t);L=SU.slotsOf(S,c.e,t);O=SU.pool(S,c.e);c.p.forEach(function(r){if(r&&twOf(r))M.push({id:r,on:1,me:r===c.t});});
    if(c.e.kn)O.forEach(function(o){if(!twOf(o.r)||c.p.indexOf(o.r)>=0)return;if(L.some(function(s,j){return !c.p[j]&&SU.canPut(S,c.e,t,L,c.p,j,o);}))M.push({id:o.r});});}
  SV.mark.ol=M.length?M:null;var k=M.map(function(m){return m.id+(m.on||0);}).join();if(k!==kxK){kxK=k;kxL.forEach(function(q){q.el.remove();});kxL=M.map(function(m){var d=document.createElement("div");d.innerHTML='<span class="kxt'+(m.on?" on":"")+'">'+(m.me?"고른 타워":m.on?SU.ic("check"):"재료")+'</span>';$("labels").appendChild(d);return {el:d,id:m.id};});}
}
function kxPos(){kxL.forEach(function(q){var t=twOf(q.id),p=t&&SV.proj(t.x,0,t.z+1.1);q.el.style.visibility=p&&p.ok?"":"hidden";if(p)q.el.style.transform="translate("+Math.round(p.x)+"px,"+Math.round(p.y)+"px)";});}
on("kx","click",function(e){var b=e.target.closest("[data-ka],[data-ks],[data-kc],[data-ce],[data-ma],[data-ms],[data-mc]"),c=ui.cr,D,t;if(!b||!S||!host)return;D=b.dataset;
  if(ui.mk){c=ui.mk;if(D.ms){c.s=c.s===+D.ms?null:+D.ms;SND.sfx("click");kxUp();}else if(D.mc)mkSet(c.s,D.mc);else if(D.ma==="x"){SND.sfx("click");mkClose(1);}else if(D.ma==="back"){SND.sfx("click");if(c.put){c.put=0;kxUp();}else mkClose();}else if(D.ma==="unput"){SND.sfx("click");c.put=0;kxUp();}
    else if(D.ma==="go")mkGo();else if(D.ma==="home")mkDo(null);else if(D.ma==="pin"){S.tgt=S.tgt===c.r?"":c.r;save();SND.sfx("click");say(S.tgt?"목표로 정했어요. 화면 위에 늘 보여요":"목표를 풀었어요");hudT=0;dirty=true;kxUp();}return;}
  if(D.ce){crOpen(D.ce);return;}
  if(D.kc){crPut(D.kc);return;}
  if(D.ks){var j=+D.ks;if(c.p[j]===c.t)return;if(c.p[j]){crPut(c.p[j]);return;}c.s=j;SND.sfx("click");kxUp();return;}
  switch(D.ka){
   case "x":SND.sfx("click");crClose(1);break;
   case "list":SND.sfx("click");crClose();break;
   case "fill":c.p=SU.fill(S,c.e,twOf(c.t),c.p);crNext();SS.play("sdpick");kxUp();break;
   case "go":crGo();break;
   case "draw":if(!A({t:"draw",h:0})){SS.play("sdno");break;}SS.play("sdvar");save();t=S.hd;SV.preload([twN(t.k,t.v)]);say("뽑았어요: "+SD.vt(t.k,t.v).n);kxUp();break;
   case "hand":crClose(1);ui.card="@";defOff();dirty=true;break;
   case "buy":crClose(1);if(S.ph==="def")shop(true);chooseCard(D.k);break;
   case "how":var g=D.go.split("|");SND.sfx("click");ui.bk={g:0,j:{g:+g[0],w:g[1]},up:{g:0},y:BK0};forgeOpen("rcp",1);break;
   case "mv":t=twOf(ui.mv);if(SD.shiftNo(S,t)){SS.play("sdno");break;}ui.ma=arm(ui.mv)?null:ui.mv;ui.mm=0;SND.sfx("click");defMarks();kxUp();break;
   case "swp":SND.sfx("click");ui.mg=ui.pk=null;$("mrg").innerHTML=SU.swap(S,twOf(ui.mv));$("mrg").hidden=false;document.body.classList.add("sdtint");break;
   case "dup":dupIt(ui.mv);kxUp();break;
   case "fix":if(A({t:"fix",id:ui.mv})){SS.play("sdup");save();}else SS.play("sdno");kxUp();break;
  }});
/* 방어 중 가게: 배치 때의 카드 줄을 그대로 씀. 시간은 흐름 */
function shop(v){ui.shop=!!v&&S&&S.ph==="def";if(!ui.shop&&S&&S.ph==="def"&&ui.card!=="@"){ui.card=null;defMarks();}hudT=0;}
function shopUp(){var v=ui.shop&&S.ph==="def"&&host;if(ui.shop&&!v)ui.shop=false;document.body.classList.toggle("sdshop",!!v);if(!v)return;trayBox();html($("tray").querySelector(".tL"),SU.tray(S,ui.card));}
var dg=null;                                       /* 끌기: {k, id(옮기는 타워), x0,y0, on} */
/* 방어 중에는 합치기만: 옮기기는 "옮기기" 단추로, 합칠 수 없는 곳에 놓으면 그대로. 끄는 동안에도 시간은 흐르고 타워는 싸움 */
function ghostMarks(){if(S.ph!=="def"){placeMarks();return;}var M=SV.mark,g=ui.ghost,X=rxM(dg),t=dg&&twOf(dg.id);M.spots=M.sel=M.range=null;M.mg=g&&t?S.T.filter(function(o){return o!==t&&(X[o.id]===2||g.L.indexOf(o.id)>=0);}).map(function(o){return {x:o.x,z:o.z,on:g.mg===o.id};}):null;}
function ghostMove(cx,cy,touch){
  if(dg.id&&!twOf(dg.id)||dg.ph!==S.ph){ghostEnd(false);return;}
  var g=$("ghost"),oy=touch?58:6,y=cy-oy;g.hidden=false;g.style.transform="translate("+cx+"px,"+y+"px)";
  var sp=nearSpot(cx,y,dg.k,dg.id),df=S.ph==="def",over=!df&&!$("tray").hidden&&cy>$("tray").getBoundingClientRect().top+40;if(over||df)sp=null;var t0=dg.id&&twOf(dg.id),mg=over?null:mateAt(cx,y,dg.k,t0)||mateAt(cx,cy,dg.k,t0),X=rxM(dg),h_;if(!mg&&!over){h_=towerAt(cx,y,1);if(!X[h_])h_=towerAt(cx,cy,1);if(X[h_])mg=h_;}if(mg)sp=null;dg.mg=mg;
  dg.sp=sp;dg.over=over;if(!ui.ghost||ui.ghost.sp!==sp||ui.ghost.mg!==mg){ui.ghost={k:dg.k,sp:sp,mg:mg,L:[]};if(df)ui.ghost.L=mateL(dg.k,t0).map(function(o){return o.id;});ghostMarks();if(sp!=null&&touch&&navigator.vibrate)try{navigator.vibrate(8);}catch(e){}}
  g.classList.toggle("no",sp==null&&!mg);var t=over&&dg.id?t0&&t0.fr<t0.paid?"놓으면 팔기":"놓으면 돌려놓기":mg?X[mg]===1&&!mateL(dg.k,t0).some(function(o){return o.id===mg;})?"놓으면 모자란 재료 보기":"놓으면 합치기":df?"합칠 타워 위에 놓아요":sp==null?"":dg.id?"여기로 옮기기":"여기에 세우기";if(g.lastChild.textContent!==t)g.lastChild.textContent=t;
}
function ghostStart(k,id){ui.card=null;ui.tw=id||null;ui.iopen=false;$("ghost").firstChild.src=SV.cut(twN(ck(k),id?twOf(id).u?"up":twOf(id).v:cv(k)));dg.on=true;dg.ph=S.ph;if(S.ph==="def"){ui.mv=ui.ma=ui.tw=null;}$("intel").classList.remove("show");dirty=true;}
function ghostEnd(ok){
  $("ghost").hidden=true;var d=dg;dg=null;ui.ghost=null;ui.hov=null;dirty=true;defOff();if(!d||!d.on)return;
  if(d.ph!==S.ph)return;if(ok&&d.mg){mergeOpen({to:d.mg,id:d.id||0,hand:!d.id&&inHand(d.k)?1:0});}
  else if(ok&&d.sp!=null){if(d.id){if(A({t:"move",id:d.id,sp:d.sp})){SS.play("sdput");save();}}else{put(d.k,d.sp);}ui.card=null;ui.tw=null;}
  else if(ok&&d.over&&d.id){sell(d.id);}
}
function sell(id){if(A({t:"sell",id:id})){SS.play("sdsell");save();}ui.tw=null;dirty=true;}
on("tray","pointerdown",function(e){var b=e.target.closest(".tc[data-k]");if(!b||!host||e.button>0)return;dg={k:b.dataset.k,pid:e.pointerId,x0:e.clientX,y0:e.clientY,touch:e.pointerType!=="mouse",card:1};});
var ate=0;
window.addEventListener("pointermove",function(e){
  if(dg&&dg.pid===e.pointerId){var dx=e.clientX-dg.x0,dy=e.clientY-dg.y0;
    if(!dg.on&&(dg.touch?dg.card?-dy>5&&Math.hypot(dx,dy)>8&&-dy>Math.abs(dx)*.45:Math.hypot(dx,dy)>20:Math.hypot(dx,dy)>(dg.card?7:11))){
      if(dg.card&&dg.k!=="@"&&!SD.isOpen(S,dg.k)){dg=null;return;}if(dg.card&&!inHand(dg.k)&&!canMate(dg.k)&&capFull(dg.k)){dg=null;return;}if(dg.card&&!inHand(dg.k)&&S.money<SD.TK[dg.k].cost){dg=null;say("돈이 모자라요.");return;}ghostStart(dg.k,dg.id);}
    if(dg&&dg.on){e.preventDefault();ghostMove(e.clientX,e.clientY,dg.touch);}return;}
  if(skD&&skD.pid===e.pointerId){if(!skD.on&&Math.hypot(e.clientX-skD.x,e.clientY-skD.y)>14&&(S.off||S.ph==="def")&&!skWhy(skD.i)){skD.on=1;ui.sk=skD.i;}if(skD.on)aim(e.clientX,e.clientY-(e.pointerType==="mouse"?0:46));}
},{passive:false});
/* 잡은 뒤에는 카드 줄이 함께 밀리지 않게(막지 않으면 브라우저가 옆으로 미는 손짓으로 알고 끌기를 끊음) */
window.addEventListener("touchmove",function(e){if(dg&&dg.on&&e.cancelable)e.preventDefault();},{passive:false});
function endP(e,ok){
  if(dg&&dg.pid===e.pointerId){if(dg.on){ate=Date.now();ghostEnd(ok);}else dg=null;}
  if(skD&&skD.pid===e.pointerId){if(skD.on){ate=Date.now();if(ok&&e.clientY<innerHeight-90)castAt(e.clientX,e.clientY-(e.pointerType==="mouse"?0:46));else{ui.sk=-1;SV.mark.aim=null;}}skD=null;}
}
window.addEventListener("pointerup",function(e){endP(e,true);});window.addEventListener("pointercancel",function(e){endP(e,false);});
on("tray","click",function(e){if(e.target.closest('[data-a="dvs"]')){SND.sfx("click");var tl=$("tray").querySelector(".tL"),dv=tl.querySelector(".tc.dv"),bk=tl.scrollLeft>tl.scrollWidth-tl.clientWidth-20;tl.scrollTo({left:bk?0:dv.offsetLeft-tl.offsetLeft-44,behavior:"smooth"});return;}
  if(Date.now()-ate<350||!S||!host)return;var c=e.target.closest(".tc[data-k]"),b=e.target.closest("[data-a]");
  if(c){chooseCard(c.dataset.k);return;}if(!b)return;
  if(b.dataset.a==="draw")draw(b.dataset.h);else if(b.dataset.a==="shop"){SND.sfx("click");shop(false);}else if(b.dataset.a==="go")goAsk();else if(b.dataset.a==="forge"){SND.sfx("click");forgeOpen();}else{ui.iopen=!ui.iopen;ui.card=ui.tw=null;SND.sfx("click");dirty=true;}
});
on("info","click",function(e){var ce=e.target.closest("[data-ce]");if(ce&&ui.tw){crOpen(ce.dataset.ce);return;}if(ui.skn&&S&&S.ph==="plan"&&!ui.bld){ui.skn=false;dirty=true;return;}if(e.target.closest('[data-a="tint"]')){SND.sfx("click");var it=twOf(ui.tw);tint([ui.card||it&&it.k+(it.v&&!SD.TK[it.k].dev?"_"+it.v:"")]);return;}if(e.target.closest('[data-a="pick"]')&&ui.tw){SND.sfx("click");pickOpen(twOf(ui.tw));return;}if(e.target.closest('[data-a="mv"]')&&ui.tw){ui.ma=arm(ui.tw)?null:ui.tw;ui.mm=0;SND.sfx("click");dirty=true;return;}if(e.target.closest('[data-a="mrg"]')&&ui.tw){ui.ma=null;ui.mm=ui.mm?0:1;SND.sfx("click");dirty=true;return;}if(e.target.closest('[data-a="bk"]')&&ui.tw){SND.sfx("click");ui.bk={t:ui.tw};forgeOpen("rcp",1);return;}if(e.target.closest('[data-a="swp"]')&&ui.tw){SND.sfx("click");ui.mg=ui.pk=null;$("mrg").innerHTML=SU.swap(S,twOf(ui.tw));$("mrg").hidden=false;document.body.classList.add("sdtint");return;}if(e.target.closest('[data-a="fix"]')&&ui.tw){if(A({t:"fix",id:ui.tw})){SS.play("sdup");save();}else SS.play("sdno");return;}if(e.target.closest('[data-a="dup"]')&&ui.tw){dupIt(ui.tw);return;}var b=e.target.closest('[data-a="sell"]');if(b&&ui.tw)sell(ui.tw);});
on("intel","click",function(e){var t=e.target.closest("[data-t]"),m=e.target.closest("[data-m]");if(t){ui.tab=t.dataset.t;ui.open=null;}else if(m)ui.open=ui.open===m.dataset.m?null:m.dataset.m;else return;SND.sfx("click");dirty=true;});
on("plan","click",function(e){
  var b=e.target.closest("button");if(!b||!host)return;var d=b.dataset;
  if(d.g){ui.g=+d.g;ui.pin=-1;SND.sfx("click");dirty=true;}
  else if(d.u){if(A({t:"grp",id:d.u}))SND.sfx("click");}
  else if(d.a==="redo"){setPins([]);ui.bld=null;SND.sfx("click");}
  else if(d.p){ui.pin=ui.pin===+d.p?-1:+d.p;ui.bld=null;SND.sfx("click");dirty=true;}
  else if(d.m){var P=S.off.pin[ui.g].slice(),i=ui.pin,m=+d.m;if(i<0)return;if(!m){P.splice(i,1);setPins(P);SS.play("sdsell");}else if(P[i+m]!==undefined){var q=P[i];P[i]=P[i+m];P[i+m]=q;setPins(P,i+m);SND.sfx("click");}}
  else if(d.a==="forge"){SND.sfx("click");forgeOpen();}
  else if(d.a==="loon"){if(A({t:"loon",g:ui.g})){SS.play("sdput");ui.skn=false;dirty=true;save();}else SS.play("sdno");}
  else if(d.a==="back"){if(A({t:"back"}))SND.sfx("click");}
  else if(d.a==="go"){var pw=SD.power(S,S.off.U),fw=SD.foePower(S.seed,S.w,S.ch),run=function(){if(!A({t:"goOff"}))SS.play("sdno");};
    if(SD.odds(pw,fw)>0)run();else ask("지금 치면 위험해요","우리 전투력 <b>"+SU.n(pw)+"</b>, 상대 <b>"+SU.n(fw)+"</b>. <b>공격에 지면 이 판이 끝나요.</b> 돌아가서 타워를 더 뽑거나 합칠 수 있어요.","그래도 공격",run,"더 준비할게요",1);}
});
var skD=null;
on("fight","pointerdown",function(e){var b=e.target.closest(".sk");if(b&&host){skD={i:+b.dataset.s,pid:e.pointerId,x:e.clientX,y:e.clientY};if(b.releasePointerCapture)try{b.releasePointerCapture(e.pointerId);}catch(_){}}});
on("fight","click",function(e){var w=e.target.closest("[data-w]"),s=e.target.closest("[data-s]");if(Date.now()-ate<350)return;if(w){if(A({t:"wp",k:w.dataset.w}))SND.sfx("click");hudT=0;}else if(s)pickSk(+s.dataset.s);});
on("bSpd","click",function(){speed=speed===1?2:1;SND.sfx("click");hudT=0;});
on("bPause","click",function(){if(S&&S.ph==="place"){hold=!hold;dirty=true;}else setPause(!paused);SND.sfx("click");});
on("stopv","click",function(){setPause(false);});
/* 화면 흔들림: 큰 폭발에만 약하게. 이 기기에 기억하고, 움직임 줄이기를 켠 기기는 처음부터 끔 */
function shk(v){if(v!=null)try{localStorage.setItem("sdShake",v?"1":"0");}catch(e){}var q=null;try{q=localStorage.getItem("sdShake");}catch(e){}
  var on_=q!=null?q==="1":!(window.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches);if(window.SV&&SV.nat)SV.nat.shake=on_?1:0;$("bShk").textContent=on_?"화면 흔들림 켬":"화면 흔들림 끔";$("bShk").setAttribute("aria-pressed",on_);return on_;}
on("bShk","click",function(e){e.stopPropagation();shk(!shk());SND.sfx("click");});shk();
function cinT(){var o=cinOn();$("bCin").textContent=o?"보스 등장 장면 켬":"보스 등장 장면 끔";$("bCin").setAttribute("aria-pressed",o);}
on("bCin","click",function(e){e.stopPropagation();cinOn(!cinOn());cinT();SND.sfx("click");});cinT();
on("end","click",function(e){var b=e.target.closest("[data-a]");if(!b)return;if(b.dataset.a==="leave"){leave();return;}
  if(b.dataset.a==="chl"){leave();chOpen();return;}
  var c=S&&S.ch,T=SD.today(Date.now());if(room)room.leave();room=null;G=null;S=null;closeAll();begin(null,c,c&&c===T.k?T.seed:0);});

/* ───── 3D 바탕: 끌기 = 시점, 누르기 = 고르기/이동, 두 손가락·휠 = 확대 ───── */
var pts={},tapS=null,pinch=0;
on("tap","pointerdown",function(e){
  if(!S)return;pts[e.pointerId]={x:e.clientX,y:e.clientY};var n=Object.keys(pts).length;
  if(n===1){tapS={id:e.pointerId,x:e.clientX,y:e.clientY,mv:false};
    if(S.ph==="place"&&host&&!ui.card&&!crOn()){var t=towerAt(e.clientX,e.clientY);if(t){dg={k:twOf(t).k,id:t,pid:e.pointerId,x0:e.clientX,y0:e.clientY,touch:e.pointerType!=="mouse"};}}
    else if(S.ph==="def"&&host&&!ui.card&&!crOn()&&!(ui.sk>=0)&&!arm(ui.mv)){var td=towerAt(e.clientX,e.clientY),to_=td&&twOf(td);   /* 방어 중: 합칠 짝이 있는 타워만 끌림. 없으면 지도가 밀림 */
      if(to_&&!SD.noMat(S,to_)){dg={k:to_.k,id:td,pid:e.pointerId,x0:e.clientX,y0:e.clientY,touch:e.pointerType!=="mouse"};ui.ghost={L:[]};var ha=mateL(to_.k,to_).length,X_=rxM(dg);ui.ghost=null;if(!ha&&!Object.keys(X_).length)dg=null;}}}
  else{tapS=null;pinch=0;if(dg&&!dg.on)dg=null;}
  try{$("tap").setPointerCapture(e.pointerId);}catch(_){}
});
on("tap","pointermove",function(e){
  var p=pts[e.pointerId];
  if(!p){if(!S||!host)return;if(ui.mk){if(ui.mk.put&&e.pointerType==="mouse"){var mx_=mkX(),ms=mx_?mkSpot(e.clientX,e.clientY,mx_):null;if(ms!==ui.hov){ui.hov=ms;mkMarks();}}return;}if(ui.sk>=0)aim(e.clientX,e.clientY);else if(S.ph==="def"&&(ui.mv&&arm(ui.mv)||ui.card)&&e.pointerType==="mouse"){var mt=twOf(ui.mv),mh=ui.card?nearSpot(e.clientX,e.clientY,ui.card):mt&&!SD.shiftNo(S,mt)?nearSpot(e.clientX,e.clientY,mt.k,mt.id):null;if(mh!==ui.hov){ui.hov=mh;defMarks();}}else if(S.ph==="place"&&(ui.card||ui.tw&&arm(ui.tw))&&e.pointerType==="mouse"){var t=ui.tw&&twOf(ui.tw),h=nearSpot(e.clientX,e.clientY,ui.card||t.k,t&&t.id);if(h!==ui.hov){ui.hov=h;placeMarks();}}return;}
  if(dg&&(dg.on||dg.pid===e.pointerId)){p.x=e.clientX;p.y=e.clientY;if(tapS&&Math.hypot(e.clientX-tapS.x,e.clientY-tapS.y)>(dg.touch?20:11))tapS.mv=true;return;}
  var ids=Object.keys(pts);
  if(ids.length===2){var o=pts[ids[0]==e.pointerId?ids[1]:ids[0]],d=Math.hypot(e.clientX-o.x,e.clientY-o.y);if(pinch)SV.zoom(pinch/d,(e.clientX+o.x)/2,(e.clientY+o.y)/2);pinch=d;SV.pan((e.clientX-p.x)/2,(e.clientY-p.y)/2);}
  else if(tapS){if(!tapS.mv&&Math.hypot(e.clientX-tapS.x,e.clientY-tapS.y)>9)tapS.mv=true;if(tapS.mv){if(ui.sk>=0)aim(e.clientX,e.clientY);else SV.pan(e.clientX-p.x,e.clientY-p.y);}else return;}
  p.x=e.clientX;p.y=e.clientY;
});
function tapEnd(e,ok){if(!pts[e.pointerId])return;delete pts[e.pointerId];pinch=0;var t=tapS;if(t&&t.id===e.pointerId){tapS=null;if(ok&&S&&host&&!(dg&&dg.on)&&Date.now()-ate>50){if(ui.sk>=0){castAt(e.clientX,e.clientY);}else if(!t.mv)tapped(e.clientX,e.clientY);}}}
on("tap","pointerup",function(e){tapEnd(e,true);});on("tap","pointercancel",function(e){tapEnd(e,false);});
on("zm","click",function(e){var b=e.target.closest("[data-z]");if(b)SV.zoom(b.dataset.z==="1"?.78:1.28);});
/* 손가락을 뗀 뒤 브라우저가 한 번 더 보내는 누름을 막음: 판을 눌러 창이 닫히면 그 자리로 옮겨 온 단추(되돌리기, 강화)가 잘못 눌리던 문제 */
$("tap").addEventListener("touchend",function(e){if(e.cancelable)e.preventDefault();},{passive:false});
on("tap","wheel",function(e){e.preventDefault();SV.zoom(Math.exp(Math.max(-120,Math.min(120,e.deltaY))*.0014),e.clientX,e.clientY);});
/* 방어 중: 타워를 누르면 고르기만 하고, "옮기기"를 누른 뒤에만 빈 칸으로 달려감. 빈 땅이나 길을 누르면 언제나 수비대장이 감 */
/* 용암 식히기: 용암을 누르거나 단추를 누르면 수비대장이 다가가 눈덩이를 던짐. 다른 곳을 누르면 그만두고 움직임 */
function lvHit(cx,cy){var L=S.lv,p=L&&(L.st===1||L.st===2)&&SV.pick(cx,cy);return !!p&&Math.max(Math.abs(p.x-L.x),Math.abs(p.z-L.z))<=SD.CELL*1.1;}
function coolGo(on){if(A(on?{t:"cool",on:1}:{t:"cool"})){SND.sfx("click");dirty=true;hudT=0;}}
function tapDef(cx,cy){
  var t=ui.mv&&twOf(ui.mv),am=t&&arm(ui.mv),h=towerAt(cx,cy,ui.card||am||ui.mm?1:0),q=h&&twOf(h),m,sp;
  if(ui.card){m=mateAt(cx,cy,ui.card,null);if(m){mergeOpen({to:m,hand:inHand(ui.card)?1:0});return true;}sp=nearSpot(cx,cy,ui.card);if(sp!=null){put(ui.card,sp);defMarks();return true;}ui.card=null;defMarks();return false;}
  if(q&&SD.TK[q.k].dev&&(q.gone||towerAt(cx,cy,1)!==h))h=null;
  if(t){if(h&&h!==ui.mv&&mateAt(cx,cy,t.k,t)){mergeOpen({to:h,id:t.id});return true;}
    if(am){sp=h?null:nearSpot(cx,cy,t.k,t.id);if(sp!=null&&sp!==t.sp&&!SD.shiftNo(S,t)&&A({t:"shift",id:t.id,sp:sp})){SS.play("sdput");save();ui.ls=t.id;ui.mv=ui.ma=null;defMarks();return true;}}
    ui.mm=0;ui.ma=null;if(!h||h===ui.mv){ui.mv=null;defMarks();return !!h;}}
  if(!h)return false;ui.mv=h;ui.ma=ui.hov=null;SND.sfx("click");defMarks();return true;
}
function defMarks(){
  var M=SV.mark,t=ui.mv&&twOf(ui.mv),k0=ui.card||t&&t.k,k=ck(k0);hudT=0;if(!k){ui.card=null;ui.mm=0;}if(!k||S.ph!=="def"){ui.mv=ui.ma=null;M.spots=M.sel=M.range=M.mg=null;return;}
  var no=ui.card?"":SD.shiftNo(S,t),sp=ui.hov!=null&&!no?ui.hov:ui.card?null:t.sp,s=sp!=null&&seatAt(k,sp,t),q=ui.card?SD.stat(S,k,cv(k0)):SD.sOf(S,t);
  M.spots=no||!ui.card&&!arm(ui.mv)?null:freeSpots(k0,ui.card?0:t.id);M.mg=ui.cr?null:mateL(k0,ui.card?null:t).map(function(o){return {x:o.x,z:o.z};});M.sel=ui.cr?null:sp;M.range=s&&!ui.cr?{x:s.x,z:s.z,R:q.R,MIN:q.MIN,cover:SD.cover(s.x,s.z,q.R,q.MIN,3)}:null;
}
function tapped(cx,cy){
  if(ui.iopen){ui.iopen=false;dirty=true;return;}
  if(ui.mk){mkTap(cx,cy);return;}if(ui.cr){crTap(cx,cy);return;}
  if(S.ph==="place"){
    var t=ui.tw&&twOf(ui.tw),am=t&&!ui.card&&arm(ui.tw),k=ui.card||t&&t.k,tw=towerAt(cx,cy,!!(ui.card||am||ui.mm)),sp=(ui.card||am)&&!(tw&&!ui.card)?nearSpot(cx,cy,k,t&&t.id):null;
    if(k&&tw&&tw!==ui.tw&&mateAt(cx,cy,k,t)){mergeOpen(ui.card?{to:tw,hand:inHand(k)?1:0}:{to:tw,id:t.id});dirty=true;return;}
    if(ui.card&&sp!=null){put(ui.card,sp);dirty=true;return;}
    ui.mm=0;if(tw){ui.card=null;ui.tw=ui.tw===tw?null:tw;SND.sfx("click");}
    else if(am&&sp!=null&&sp!==t.sp){if(A({t:"move",id:t.id,sp:sp})){SS.play("sdput");save();}ui.tw=null;}
    else ui.card=ui.tw=null;
    ui.hov=ui.ma=null;dirty=true;
  }else if(S.ph==="plan")tapPlan(cx,cy);
  else if(S.ph==="def"&&tapDef(cx,cy))return;
  else if(S.ph==="def"&&lvHit(cx,cy))coolGo(1);
  else if(S.ph==="def"||S.ph==="off"&&!S.h.dn){var p=SV.pick(cx,cy);if(p&&A({t:"hero",x:p.x,z:p.z}))meMoved();}
}
window.addEventListener("keydown",function(e){
  if($("play").hidden||!S||!host||e.target.closest&&e.target.closest("input,textarea")||e.altKey)return;
  if(e.ctrlKey||e.metaKey){if(e.code==="KeyZ"&&!e.shiftKey&&$("ask").hidden&&(S.ph==="place"||S.ph==="plan"||S.ph==="def"&&!SD.unNo(S))){e.preventDefault();doUndo();}return;}
  var k=e.key,ph=S.ph;
  if(!$("tint").hidden){if(k==="Escape")tiClose();return;}
  if(!$("mrg").hidden){if(k==="Escape")mergeClose();return;}
  if(k==="Escape"){if(!$("ask").hidden){$("ask").hidden=true;askF=null;}else if(!$("forge").hidden)forgeClose();else if(ui.mk){if(ui.mk.put){ui.mk.put=0;kxUp();}else mkClose();}else if(ui.cr)crClose();else if(ui.shop)shop(false);else if(ui.mv||ph==="def"&&ui.card){ui.mv=ui.ma=ui.card=null;defMarks();}else if(ui.card||ui.tw||ui.bld||ui.sk>=0){ui.card=ui.tw=ui.bld=null;ui.sk=-1;SV.mark.aim=null;dirty=true;}else if(ph==="def"||ph==="off")setPause(!paused);return;}
  if(!$("ask").hidden||!$("forge").hidden||!$("modal").hidden||crOn())return;
  if(ph==="place"){if(/^[0-9]$/.test(k))chooseCard(SD.TL.concat(SD.DL)[(+k+9)%10]);else if(e.code==="KeyR")draw(0);else if(e.code==="KeyT")draw(1);else if(k==="Enter"&&!(e.target.closest&&e.target.closest("button"))){e.preventDefault();goAsk();}}
  else if((ph==="def"||ph==="off")&&/^[1-5]$/.test(k)){A({t:"wp",k:WPK.filter(function(q){return S.own.indexOf(q)>=0;})[+k-1]});hudT=0;}
  else if(ph==="def"&&e.code==="KeyC")coolGo(0);else if(ph==="def"&&e.code==="KeyQ")pickSk(0);else if(ph==="def"&&(e.code==="KeyR"||e.code==="KeyT")){draw(e.code==="KeyT"?1:0);defOff();}
  else if(ph==="off"){var i=["KeyQ","KeyW","KeyE","KeyR"].indexOf(e.code);if(i>=0)pickSk(i);}
  if((ph==="def"||ph==="off")&&e.code==="Space"){e.preventDefault();setPause(!paused);}
});
document.addEventListener("visibilitychange",function(){if(document.hidden){save();if(host&&S&&(S.ph==="def"||S.ph==="off"))setPause(true);pts={};tapS=null;if(dg)ghostEnd(false);}});
window.addEventListener("pagehide",save);

/* ───── 다른 기기에서 하던 판 ───── */
var DEVN={pc:"컴퓨터",tablet:"태블릿",phone:"휴대폰"},PHN={place:"배치",def:"방어",plan:"공격 준비",off:"공격"};
function cloudOn(){
  if(!SRV||DBG||!acct||!window.SDCLOUD)return;CL=window.SDCLOUD;
  CL.init({uid:acct.uid,rpc:rpc,ok:function(d){return !!SD.unpack(d);},playing:function(){return host&&S&&!S.tst&&S.ph!=="over"&&room?slotOf():null;},
    leave:function(two){say(two?"다른 기기에서도 이 판을 이어 했어요. 어느 쪽을 이어 할지 골라 주세요.":"다른 기기에서 이어 한 판을 가져왔어요.");leave();},
    best:function(L){var a=SD.unpack(L[0]||""),h=SD.HELL?SD.unpack(L[1]||""):null;return h&&(!a||a.seed===h.seed)?h:a;},
    changed:function(ch,p){if(room)return;paintHome();if(p&&$("home").hidden===false&&($("modal").hidden||$("mSolo")))twoOpen(p);else if(ch&&!$("modal").hidden&&$("mSolo"))soloOpen();}});
}
function twoOpen(p){
  function b(k,t,s,x){return '<button class="chB" data-two="'+k+'"><span>'+SU.ic(k==="a"?"home":"play")+'</span><b>'+t+(s.ch&&SD.CHM[s.ch]?'<em>'+SD.CHM[s.ch].n+'</em>':"")+'</b><small>'+s.w+"웨이브 "+(PHN[s.ph]||"")+'</small>'+(x?'<i>'+x+'</i>':"")+'</button>';}
  var d=new Date(p.at),q=d.getMonth()+1+"/"+d.getDate()+" "+d.getHours()+":"+("0"+d.getMinutes()).slice(-2);
  $("mTitle").textContent="어느 판을 이어 할까요?";
  $("mBody").innerHTML='<p>이 기기와 다른 기기에 서로 다른 판이 있어요. 고른 판만 남고, 고르지 않은 판은 사라져요.</p>'+b("a","이 기기의 판",p.a)+b("b","다른 기기의 판",p.b,(DEVN[p.k]?DEVN[p.k]+" ":"")+q);
  $("mBtns").innerHTML='<button class="btn ghost" id="mClose">나중에 고르기</button>';$("modal").hidden=false;
}
on("mBody","click",function(e){var b=e.target.closest&&e.target.closest("[data-two]");if(!b||!CL)return;SND.sfx("click");$("modal").hidden=true;CL.choose(b.dataset.two==="a");soloOpen();});

/* ───── 첫 화면 ───── */
function show(id){["home","play","look"].forEach(function(k){$(k).hidden=k!==id;});var B=document.body.classList;B.toggle("playing",id==="play");B.toggle("looking",id==="look");if(id!=="play")B.remove("sdplace","sdplan","sddef","sdoff","sdforge","sdinfo");}
/* k 를 놓을 수 있는 가장 가까운 칸 */
function cellAt(k,x,z,q){var b=-1,bd=99;SD.SPOT.forEach(function(p){var d=Math.hypot(p.x-x,p.z-z);if(d<bd&&!SD.placeNo(q,k,p.i)){bd=d;b=p.i;}});return b;}
var demo=null;
function menuScene(){demo=demo||(function(){var d=SD.newRun(7,{an:myHero()});d.money=9999;[["peng",4,6],["squ",1.3,.7],["beav",1.3,-4.7],["deer",-4,.7],["racc",9.3,-7.3],["wal",4,.7],["ott",6.7,.7],["alp",1.3,-7.3],["log",-4,-7.3],["flame",-1.3,-2]].forEach(function(a){SD.act(d,{t:"place",k:a[0],sp:cellAt(a[0],a[1],a[2],d)});});return d;})();demo.h.an=myHero();demo.h.z=demo.h.tz=0;SV.reset();clearMarks();S=demo;SV.set("menu");}
var shopS=null;function shopScene(){shopS=shopS||SD.newRun(7,{an:myHero()});shopS.h.an=sel;shopS.h.x=shopS.h.tx=shopS.h.z=shopS.h.tz=0;SV.reset();clearMarks();S=shopS;}   /* 상점에서는 타워 없이 주인공만 */
function paintHome(){var s=saved();$("bSolo").textContent=s?"이어서 하기 ("+s.w+"웨이브)":"혼자 하기";}
function soloOpen(){
  if(locked()||!ready)return;var s=saved();$("mTitle").textContent="혼자 하기";
  var od=!s&&oldSaved();
  $("mBody").innerHTML=od?'<p>격자 땅이 새로 열리면서, '+od.w+'웨이브까지 저장된 예전 판은 이어 할 수 없게 됐어요. 산 무기는 그대로 있어요.</p><p class="dim">새 판은 저절로 저장돼서 언제든 나갔다가 이어 할 수 있어요.</p>':s?'<p>'+s.w+'웨이브'+({place:" 배치",def:" 방어",plan:" 공격 준비",off:" 공격"}[s.ph]||"")+' 중에 저장된 판이 있어요. 하던 곳에서 그대로 이어집니다.</p><p class="dim">새로 시작하면 저장된 판은 사라져요.</p>':'<p>타워를 세워 산장을 지키고, 막아 낸 타워들로 얼음 성채를 부숴요. 방어나 공격에 한 번이라도 지면 1웨이브부터 다시 시작해요.</p><p class="dim">판은 저절로 저장돼서 언제든 나갔다가 이어 할 수 있어요.'+(SRV&&!acct?" 로그인하면 다른 기기에서도 이어 할 수 있어요.":"")+'</p>';
  $("mBtns").innerHTML='<button class="btn pri" id="mSolo">'+(s?"이어서 하기":"시작")+'</button>'+(s?'<button class="btn" id="mNew">1웨이브부터 새로</button>':"")+'<button class="btn" id="mCh">도전 고르기</button>'+(window.G3PREVIEW&&SD.HELL?'<button class="btn" id="mHl">인페르노부터 해 보기 (시험용)</button>':"")+'<button class="btn ghost" id="mClose">닫기</button>';$("modal").hidden=false;
}
/* 미리보기에서만: 미리 만들어 둔 101웨이브 판으로 바로 시작. 하던 판과 기록은 건드리지 않음. 하던 시험 판이 있으면 이어 함 */
function hellTry(w){var t=SD.unpack(store("sd-run-t")||"");function go(s){if(!s)return say("시험 판을 불러오지 못했어요.");s.tst=1;s.hl=1;$("modal").hidden=true;begin(s);}
  if(!w){$("mTitle").textContent="인페르노부터 해 보기 (시험용)";$("mBody").innerHTML='<p>101웨이브 판으로 시작해요. 뒤쪽 구간도 같은 타워로 시작해서 몹이 훨씬 세니, 배경이나 보스 공격을 볼 때 골라 보세요.</p>'+(t&&t.tst?'<button class="chB on" data-hw="1"><span>'+SU.ic("play")+'</span><b>이어서 하기</b><small>'+t.w+'웨이브</small></button>':"")+
    [[101,"녹는 땅"],[108,"불의 강"],[120,"칼리베아"],[121,"뼈의 들"],[141,"지옥문 앞"]].map(function(q){return '<button class="chB" data-hw="'+q[0]+'"><span>'+SU.ic(q[0]===120?"crown":"gate")+'</span><b>'+q[1]+'</b><small>'+q[0]+'웨이브부터</small></button>';}).join("");$("mBtns").innerHTML='<button class="btn ghost" id="mClose">닫기</button>';return;}
  if(w===1)return go(t);fetch("hell101.json?v=1").then(function(r){return r.json();}).then(function(o){o=typeof o==="string"?JSON.parse(o):o;o.w=w;go(SD.unpack(o));},function(){go(null);});}
/* 도전 고르기: 20웨이브짜리 짧은 판 여섯 가지. 오늘의 도전은 맨 위, 나머지도 언제든 할 수 있음 */
function chOpen(){
  if(locked()||!ready)return;var T=SD.today(Date.now()),C=jget("sd-ch",{}),s=saved(1),L=SD.CHL.slice().sort(function(a,b){return (b.k===T.k)-(a.k===T.k);});$("mTitle").textContent="도전";
  $("mBody").innerHTML='<p>'+SD.CHW+'웨이브만 버티면 되는 짧은 판이에요. 도전마다 규칙이 하나씩 달라요.</p><p class="dim">하던 판은 그대로 남아 있어요. 도전 기록은 이 기기에만 남고, 순위와 업적에는 들어가지 않아요.</p>'+
    (s?'<button class="chB on" data-ch="@"><span>'+SU.ic("play")+'</span><b>이어서 하기 · '+SD.CHM[s.ch].n+'</b><small>'+s.w+'웨이브. 새 도전을 시작하면 이 판은 사라져요</small></button>':"")+
    L.map(function(c){var b=+C[c.k]||0;return '<button class="chB'+(c.k===T.k?" td":"")+'" data-ch="'+c.k+'"><span>'+SU.ic(c.ic)+'</span><b>'+c.n+(c.k===T.k?'<em>오늘의 도전</em>':"")+'</b><small>'+c.job+'</small><i>'+(b>=SD.CHW?"해냄":b?"최고 "+b+"웨이브":"아직 안 해 봄")+'</i></button>';}).join("");
  $("mBtns").innerHTML='<button class="btn ghost" id="mClose">닫기</button>';$("modal").hidden=false;
}
/* ───── 그래픽 설정: 고르면 이 기기에 적고 화면을 다시 엶(첫 화면에서만 고르므로 하던 판은 저장돼 있음) ───── */
var GFX={auto:["자동","기기와 빠르기를 보고 알맞게 골라요"],hi:["상","가장 섬세한 모습. 컴퓨터에 알맞아요"],mid:["중","휴대폰과 태블릿에 알맞아요"],lo:["하","가장 가벼운 모습. 느린 기기에 알맞아요"]};
function gfxOpen(){
  $("mTitle").textContent="그래픽";
  $("mBody").innerHTML='<p>화면이 끊기면 낮추고, 더 섬세하게 보고 싶으면 높여요. 고른 값은 이 기기에만 남아요.</p>'+Object.keys(GFX).map(function(k){return '<button class="chB gfB'+(k===SV.gfx?" on":"")+'" data-gfx="'+k+'"><b>'+GFX[k][0]+'</b><small>'+GFX[k][1]+'</small>'+(k==="auto"&&SV.gfx==="auto"?'<i>'+{hi:"지금은 상",mid:"지금은 중",lo:"지금은 하"}[SV.qual]+'</i>':"")+'</button>';}).join("");
  $("mBtns").innerHTML='<button class="btn ghost" id="mClose">닫기</button>';$("modal").hidden=false;
}
on("bGfx","click",function(){SND.sfx("click");gfxOpen();});
on("mBody","click",function(e){var b=e.target.closest&&e.target.closest("[data-gfx]");if(!b)return;var k=b.dataset.gfx;$("modal").hidden=true;if(k===SV.gfx)return;try{localStorage.setItem("sd-gfx",k);if(k==="auto")localStorage.removeItem("sd-gfxA");}catch(x){}location.reload();});
SV.onslow=function(){say("화면이 느려서 다음에 열 때는 그래픽을 한 단계 낮출게요");};
on("mBody","click",function(e){var h=e.target.closest&&e.target.closest("[data-hw]");if(h)return hellTry(+h.dataset.hw);var b=e.target.closest&&e.target.closest("[data-ch]");if(!b)return;var k=b.dataset.ch,T=SD.today(Date.now());$("modal").hidden=true;if(k==="@")begin(saved(1));else{store("sd-run-ch",null);begin(null,k,k===T.k?T.seed:0);}});
/* ───── 서버 기록(_sql/snowdef/g3-45): 한 웨이브 넘게 돌파한 판이 끝나면 한 줄 ───── */
function rpc(n,a){return N.sb().then(function(c){return c.rpc(n,a);}).then(function(r){if(r.error)throw r.error;return r.data;});}
function dprep(a){return window.G3DECO&&window.G3DECO.prep&&Array.isArray(a)?window.G3DECO.prep(a.map(function(r){return r.user_id;})).then(function(){return a;}):a;}
function rkn(r){var D=window.G3DECO;return D&&r.user_id?D.nameHTML(r.name,r.user_id):esc(r.name);}
function syncBest(){if(NODB||!acct)return;rpc("g3sd_my_best",{}).then(function(a){var r=a&&a[0];if(r&&+r.best>(+store("sd-best")||0))store("sd-best",String(+r.best));},function(){});}
/* 이름 없는 판 기록(_sql/snowdef/g3-48): 어느 길이 자주 뚫리는지 모아 난이도를 맞추고 몹 지휘관을 만들 때 씀. 계정·별명·기기는 보내지 않음. 서버가 8,000자까지만 받아 긴 판은 앞 웨이브부터 덜어 냄 */
var LOGON=1;
function runLog(w){if(!LOGON||!SRV||DBG||!S||w<3||acct&&/^zz/i.test(acct.name||""))return;var r=SD.report(S);while(r.l.length&&JSON.stringify(r).length>7000)r.l.shift();rpc("g3sd_log",{p:r}).then(null,function(){});}
function srvSave(w){
  if(!SRV||!acct||!S||w<1)return;var t=S.st,v=S.vs.map(function(q){return q.split("_")[0];}).filter(function(q,i,L){return L.indexOf(q)===i;}).length;   /* 합쳐 본 동물의 가짓수 */
  var a={p_game:"snowdef",p_mode:"a1",p_key:("sd-"+S.seed+"-"+w+"-"+t.kill+"-"+Math.round(S.play)).replace(/[^A-Za-z0-9:-]/g,"").slice(0,60),p_level:"normal",p_bots:1,p_rank:2,p_score:w,
    p_stat:{k:t.kill,b:t.built,bo:t.boss||0,bl:t.bld||0,cl:t.cl||0,t:Math.min(999999,Math.round(S.play)),v:v}};
  function go(k){rpc("g3_practice_add",a).then(function(){syncBest();
      return rpc("g3sd_claim",{}).then(function(x){if(x&&x.length)say("업적 달성: "+x.map(function(y){return y.name+" (+"+y.points+"P)";}).join(", "));},function(){})
        .then(function(){return rpc("claim_level_rewards",{});}).then(function(l){if(l&&l.length)say("레벨 보상: "+l.map(function(x){return x.name;}).join(", "));},function(){});
    },function(e){if(!k&&/too fast/.test(String(e&&e.message||e)))setTimeout(function(){go(1);},31000);});}
  go(0);
}
var recTab="best",recPer="week",PERN={day:"오늘",week:"이번 주",month:"이번 달",all:"전체"};
function recOpen(){
  $("mTitle").textContent="눈고개 수비대 기록";
  $("mBody").innerHTML='<div class="seg" id="recTabs">'+[["best","멀리 간 순"],["ach","업적"],["dev","내 기록"]].map(function(t){return '<button data-tab="'+t[0]+'"'+(recTab===t[0]?' class="on"':'')+'>'+t[1]+'</button>';}).join("")+'</div>'+
    '<div class="seg" id="recPer" style="margin-top:6px"'+(recTab==="best"?"":" hidden")+'>'+Object.keys(PERN).map(function(k){return '<button data-per="'+k+'"'+(recPer===k?' class="on"':'')+'>'+PERN[k]+'</button>';}).join("")+'</div><div id="recBox" class="sheetwrap" style="margin-top:8px;min-height:120px"><p class="dim">불러오는 중…</p></div>';
  $("mBtns").innerHTML='<button class="btn" id="mClose">닫기</button>';$("modal").hidden=false;
  var tab=recTab,per=recPer,box=$("recBox");
  function put(h){if(recTab===tab&&recPer===per&&$("recBox")===box)box.innerHTML=h;}
  function none(t){put('<p class="dim">'+t+'</p>');}
  function fail(){none("순위와 업적은 준비 중이에요.");}
  if(tab==="dev"){var b=+store("sd-best")||0,H=jget("sd-hist",[]);
    return put('<table class="sheet"><tbody><tr><td>내 최고</td><td class="big">'+(b?b+"웨이브":"-")+'</td></tr></tbody></table>'+(H.length?'<table class="sheet" style="margin-top:8px"><thead><tr><th>날짜</th><th>돌파</th><th>잡은 몹</th><th>시간</th></tr></thead><tbody>'+H.map(function(r){var d=new Date(r.t);return '<tr><td class="num">'+(d.getMonth()+1)+"/"+d.getDate()+'</td><td class="big">'+r.w+'웨이브'+(r.c&&SD.CHM[r.c]?'<br><small class="dim">'+SD.CHM[r.c].n+'</small>':"")+'</td><td class="num">'+SU.n(r.k)+'</td><td class="num">'+Math.floor(r.s/60)+'분</td></tr>';}).join("")+'</tbody></table>':'<p class="dim">아직 끝낸 판이 없어요.</p>')+'<p class="dim" style="margin-top:8px">이 기기에서 한 판들이에요.</p>');}
  if(NODB)return none("서버를 쓰지 않는 시험 주소입니다.");
  if(tab==="best")rpc("g3sd_best_board",{p_period:per}).then(dprep).then(function(a){
    if(!a||!a.length)return none("아직 기록이 없습니다. 로그인하고 하면 순위에 들어가요.");
    put('<table class="sheet"><thead><tr><th>등수</th><th>이름</th><th>돌파</th><th>잡은 몹</th><th>판 수</th></tr></thead><tbody>'+a.map(function(r,i){return '<tr'+(acct&&r.user_id===acct.uid?' class="me"':'')+'><td class="num">'+(i+1)+'</td><td class="nm">'+rkn(r)+'</td><td class="big">'+r.best+'웨이브</td><td class="num">'+SU.n(r.kills||0)+'</td><td class="num">'+r.games+'</td></tr>';}).join("")+'</tbody></table>');
  },fail);
  else N.sb().then(function(c){return Promise.all([c.from("achievements").select("id,name,descr,hidden,points,sort").eq("game","snowdef").order("sort"),acct?c.from("user_achievements").select("ach_id").eq("user_id",acct.uid):Promise.resolve({data:[]})]);}).then(function(r){
    if(r[0].error)return fail();var a=r[0].data||[],got={};(r[1].data||[]).forEach(function(x){got[x.ach_id]=1;});
    if(!a.length)return fail();
    put((acct?"":'<p class="dim">로그인하면 업적을 받을 수 있습니다.</p>')+'<table class="sheet"><tbody>'+a.map(function(x){var hide=x.hidden&&!got[x.id];
      return '<tr'+(got[x.id]?' class="me"':'')+'><td>'+(got[x.id]?"✔":"")+'</td><td class="nm" style="max-width:none;white-space:normal">'+esc(hide?"숨은 업적":x.name)+'<br><small class="dim" style="font-weight:400">'+esc(hide?"해내면 알 수 있어요":x.descr)+'</small></td><td class="num">'+x.points+'P</td></tr>';}).join("")+'</tbody></table>');
  },fail);
}
on("mBody","click",function(e){var t=e.target.closest("[data-tab]"),p=e.target.closest("[data-per]");if(t){recTab=t.dataset.tab;recOpen();}else if(p){recPer=p.dataset.per;recOpen();}});
on("bSolo","click",function(){if(!CL)return soloOpen();$("bSolo").disabled=true;CL.wait(3000).then(function(){$("bSolo").disabled=false;var p=CL.pick();if(room||locked()||!ready)return;if(p)twoOpen(p);else soloOpen();});});on("bRec","click",recOpen);
on("mBtns","click",function(e){var i=e.target.id;if(i==="mClose")$("modal").hidden=true;else if(i==="mCh")chOpen();else if(i==="mHl")hellTry();else if(i==="mSolo"){$("modal").hidden=true;begin(saved());}else if(i==="mNew"){$("modal").hidden=true;store("sd-run",null);store("sd-run-h",null);begin(null);}});
on("rooms","click",function(e){var b=e.target.closest("[data-code]");if(b)joinRoom(b.dataset.code);});
on("oPub","change",function(e){store("sd-pub",e.target.checked?"1":"0");});
on("bQuit","click",function(){if(!host||!S||S.ph==="over"){leave();return;}if(S.ph==="def"||S.ph==="off"){paused=true;hudT=0;}
  ask("산장을 잠시 떠날까요?","지금 이대로 저장돼요. 첫 화면에서 <b>이어서 하기</b>를 누르면 하던 곳부터 시작해요.","나가기",leave,"계속할게요");var f=$("ask");f._b=setInterval(function(){if(f.hidden){clearInterval(f._b);if(S&&host&&$("stopv").hidden)paused=false;hudT=0;}},120);});
/* ───── 상점: 주인공 동물(무료)과 꾸미기 셋(내 화면에만). 품목은 서버 items, 포인트로 사고 g3_equip 에 장착 ───── */
function lst(o){return Object.keys(o).map(function(k){return [k,o[k][0],o[k][1]];});}
var sel=null,CAT={lamp:{kind:"sdlamp",list:lst(SV.LAMPS)},pad:{kind:"sdpad",list:lst(SV.PADS)},trail:{kind:"sdtrail",list:lst(SV.TRAILS)}},SLOTT={sdlamp:"lamp",sdpad:"pad",sdtrail:"trail"};
var ACHN={sd_w15:"업적 ‘눈보라를 뚫고’",sd_gate:"업적 ‘흠집 없는 성문’"};
var SHOP={tab:"an",sel:{},by:{},owned:{},bal:null,busy:false,arm:null,eq:Object.assign({lamp:"classic",pad:"classic",trail:"classic"},jget("sd-look",{}))};
function known(t,k){return CAT[t].list.some(function(x){return x[0]===k;});}
function saveLook(){store("sd-look",JSON.stringify(SHOP.eq));}
function myLookLoad(){
  if(NODB||!acct)return Promise.resolve();
  return rpc("g3_looks",{ids:[acct.uid]}).then(function(rows){var got={};(rows||[]).forEach(function(r){var t=SLOTT[r.slot],k=r.data&&r.data.k;if(t&&known(t,k))got[t]=k;});
    ["lamp","pad","trail"].forEach(function(t){SHOP.eq[t]=got[t]||"classic";});saveLook();if($("look").hidden)SV.setLook(SHOP.eq);},function(){});
}
function shopLoad(){
  if(NODB)return Promise.resolve();
  return N.sb().then(function(c){var jobs=[c.from("items").select("id,kind,name,price,data").in("kind",["sdlamp","sdpad","sdtrail"])];
    if(acct)jobs.push(rpc("g3_claim_items",{}).then(null,function(){}).then(function(){return rpc("claim_level_rewards",{}).then(null,function(){});})
      .then(function(){return Promise.all([c.from("owned").select("item_id").eq("user_id",acct.uid),rpc("my_points",{}).then(null,function(){return null;}),myLookLoad()]);}));
    return Promise.all(jobs);
  }).then(function(r){SHOP.by={};((r[0]&&r[0].data)||[]).forEach(function(it){var t=SLOTT[it.kind],k=it.data&&it.data.k;if(t&&known(t,k))SHOP.by[t+":"+k]=it;});
    if(r[1]){SHOP.owned={};((r[1][0]&&r[1][0].data)||[]).forEach(function(o){SHOP.owned[o.item_id]=true;});var pt=r[1][1];SHOP.bal=pt&&typeof pt.balance==="number"?pt.balance:null;}
  },function(){});
}
function shopState(t,k){
  if(t==="an")return {st:myHero()===k?"eq":"own",txt:myHero()===k?"고른 동물":"무료",free:true};
  var eq=SHOP.eq[t]===k;if(k==="classic")return {st:eq?"eq":"own",txt:eq?"장착 중":"기본",free:true};
  var it=SHOP.by[t+":"+k];if(!it)return {st:"none",txt:NODB?"시험 주소":"준비 중"};
  if(SHOP.owned[it.id])return {st:eq?"eq":"own",txt:eq?"장착 중":"가진 것",it:it};
  var d=it.data||{};if(d.ach)return {st:"rew",txt:ACHN[d.ach]||"업적 보상",it:it};if(d.lv)return {st:"rew",txt:"레벨 "+d.lv+" 보상",it:it};
  return {st:"buy",txt:it.price+"P",it:it};
}
function lookPaint(){
  var t=SHOP.tab,an=t==="an",k=an?sel:SHOP.sel[t],b=$("lkAct"),s=shopState(t,k),L=an?Object.keys(HERO).map(function(q){return [q,SD.NM[q][0],SD.NM[q][2]];}):CAT[t].list;
  Array.prototype.forEach.call($("lkTabs").children,function(x){x.classList.toggle("on",x.dataset.t===t);});
  txt("lkNote",(SHOP.tab==="an"?"고른 동물은 직접 움직일 수 있어요. ":"")+"겉모습만 바뀌고, 내 화면에만 보여요");
  html($("lkList"),L.map(function(x){return '<button data-k="'+x[0]+'"'+(k===x[0]?' class="on"':"")+'><i style="background:'+(an?"url("+(window.SDA||"../assets/snowdef/")+"face/"+x[0]+".webp) center/cover,#33417a":t==="lamp"?"radial-gradient(circle at 50% 50%,#fffbe8 0 14%,"+x[2]+" 48%,#1b2550 100%)":t==="pad"?"radial-gradient(circle at 50% 50%,"+x[2]+" 0 56%,"+SV.PADS[x[0]][2][4]+" 58% 68%,#33417a 70%)":"radial-gradient(circle at 30% 62%,"+x[2]+" 0 9%,transparent 11%),radial-gradient(circle at 52% 38%,"+x[2]+" 0 11%,transparent 13%),radial-gradient(circle at 72% 60%,"+x[2]+" 0 7%,transparent 9%),#33417a")+'"></i><span>'+x[1]+'</span><small>'+(an?x[2]:shopState(t,x[0]).txt)+'</small></button>';}).join(""));
  $("lkBal").textContent=an?"":NODB?"시험 주소 · 입혀 보기만":!acct?"로그인하면 사고 장착할 수 있어요":SHOP.bal==null?"":"내 포인트 "+SHOP.bal.toLocaleString()+"P";
  var can=!SHOP.busy&&(s.free||acct&&!NODB);
  if(s.st==="eq"){b.textContent=an?"고른 동물":"장착 중";b.disabled=true;}
  else if(s.st==="own"){b.textContent=an?"이 동물로":"장착";b.disabled=!can;}
  else if(s.st==="buy"){var short=SHOP.bal!=null&&SHOP.bal<s.it.price;b.textContent=!acct?"로그인하면 살 수 있어요":short?"포인트 부족 ("+s.it.price+"P)":SHOP.arm===s.it.id?"한 번 더 누르면 삽니다":"사기 "+s.it.price+"P";b.disabled=!can||short;}
  else{b.textContent=s.txt||"준비 중";b.disabled=true;}
}
function lookAct(){
  var t=SHOP.tab;if(t==="an"){store("sd-an",sel);SND.sfx("click");lookPaint();return;}
  var k=SHOP.sel[t],s=shopState(t,k);if(SHOP.busy)return;
  if(s.st==="own"&&s.free&&(!acct||NODB)){SHOP.eq[t]=k;saveLook();SND.sfx("click");lookPaint();return;}
  if(!acct||NODB)return;
  if(s.st==="buy"){
    if(SHOP.arm!==s.it.id){SHOP.arm=s.it.id;lookPaint();return;}
    SHOP.busy=true;SHOP.arm=null;lookPaint();
    rpc("buy_item",{item:s.it.id}).then(function(){SHOP.owned[s.it.id]=true;SND.sfx("good");return rpc("my_points",{});})
      .then(function(pt){if(pt&&typeof pt.balance==="number")SHOP.bal=pt.balance;},function(e){say("사지 못했습니다. "+(e&&e.message||""));}).then(function(){SHOP.busy=false;lookPaint();});
  }else if(s.st==="own"){
    SHOP.busy=true;lookPaint();
    rpc("g3_equip_set",{p_slot:CAT[t].kind,p_item:s.free?null:s.it.id}).then(function(){SHOP.eq[t]=k;saveLook();SND.sfx("click");},function(e){say("장착하지 못했습니다. "+(e&&e.message||""));}).then(function(){SHOP.busy=false;lookPaint();});
  }
}
on("bLook","click",function(){if(locked()||!ready)return;sel=myHero();SHOP.sel=Object.assign({},SHOP.eq);SHOP.arm=null;SHOP.tab="an";SV.lookTab("an");shopScene();show("look");SV.set("look");lookPaint();shopLoad().then(function(){if(!$("look").hidden)lookPaint();});});
on("lkTabs","click",function(e){var b=e.target.closest("[data-t]");if(!b)return;SHOP.tab=b.dataset.t;SHOP.arm=null;SV.lookTab(SHOP.tab);SND.sfx("click");lookPaint();$("lkList").scrollLeft=0;});
on("lkList","click",function(e){var b=e.target.closest("[data-k]");if(!b)return;SHOP.arm=null;if(SHOP.tab==="an"){sel=b.dataset.k;shopS.h.an=sel;}else{SHOP.sel[SHOP.tab]=b.dataset.k;SV.setLook(SHOP.sel);}SND.sfx("click");lookPaint();});
on("lkAct","click",lookAct);
on("lkBack","click",function(){SV.setLook(SHOP.eq);SV.lookTab("an");show("home");menuScene();});
function sndLabel(){var t=SND.label();$("bSnd").textContent=t;$("bSnd0").textContent=t;}
function sndNext(){SND.setMode(SND.mode()+1);sndLabel();SND.sfx("click");}
on("bSnd","click",sndNext);on("bSnd0","click",sndNext);
on("nick","change",function(){store("g3-name",myName());});

/* 로비와 대기실: 스크롤 막대 대신 아래에 더 있음을 알리는 표시 */
["home","room"].forEach(function(id){var p=document.querySelector("#"+id+" .panel"),b;if(!p)return;b=document.createElement("div");b.className="moreB";b.setAttribute("aria-hidden","true");b.innerHTML='<svg viewBox="0 0 22 12" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 2l9 8 9-8"/></svg>';p.appendChild(b);
  function f(){b.classList.toggle("on",p.scrollHeight-p.clientHeight-p.scrollTop>24);}
  p.addEventListener("scroll",f,{passive:true});addEventListener("resize",f);if(window.ResizeObserver){var o=new ResizeObserver(f);o.observe(p);[].forEach.call(p.children,function(c){if(c!==b)o.observe(c);});}f();});

/* ───── 시작 ───── */
$("hCoin").firstChild.innerHTML=SU.ic("coin");$("hHp").querySelector(".g i").innerHTML=SU.ic("gate");$("hHp").querySelector(".b i").innerHTML=SU.ic("home");
$("nick").value=clean(Q.get("name")||store("g3-name")||("손님"+Math.floor(100+Math.random()*900)));$("oPub").checked=store("sd-pub")!=="0";
window.G3CHAT.init({cid:me,name:myName,say:say});
N.account().then(function(a){if(!a)return;acct=a;$("nick").value=clean(a.name);$("nick").disabled=true;$("nick").title="로그인한 계정의 별명입니다";syncBest();cloudOn();if(ready)myLookLoad();});
sndLabel();show("home");paintHome();
(window.G3LOAD?G3LOAD.wait(SV.load()):SV.load()).then(function(){
  ready=true;SV.setLook(SHOP.eq);myLookLoad();SV.frame(frame);menuScene();var L=SV.list();SS.files(L&&L.sfx||{});SND.play("sdcalm");
  var h=location.hash.replace("#","");
  if(h.length===5&&(!NODB||N.MODE==="bc")){if(window.G3PVLOCK)window.addEventListener("g3pvopen",function(){if(!room)joinRoom(h);});else joinRoom(h);}else startWatch();
},function(e){console.error(e);if(window.G3LOAD)G3LOAD.stop();say("3D 도구를 받지 못했습니다. 인터넷을 확인하고 새로고침해 주세요.");});
if(DBG)window.__sd={S:function(){return S;},G:function(){return G;},room:function(){return room;},act:A,ui:ui,begin:begin,run:function(s){S=s;resetUI();SV.reset();},leave:leave,paint:function(){dirty=true;hudT=0;},forge:forgeOpen,merge:mergeOpen,pick:pickOpen,draw:draw,cell:function(k,x,z){return cellAt(k,x,z,S);}};
})();
