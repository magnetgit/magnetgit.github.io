/* 새 3D 게임 5종이 함께 쓰는 방·연결 부품.
   - 방장 기기가 판(G)을 가지고, 바뀔 때마다 모두에게 통째로 보냅니다. 다른 사람은 행동만 방장에게 보냅니다.
   - 연결 방법 두 가지: "rt" = Supabase 실시간 채널(실제), "bc" = 같은 브라우저 탭끼리(자동 검사용, 서버 안 씀).
   - 로그인은 라운지와 같은 저장 자리(yd-auth)를 읽기만 합니다. 로그인·가입·별명 바꾸기는 여기서 하지 않습니다.
   - 비밀 키는 없습니다(공개용 키만). ?nodb 주소에서는 서버에 전혀 붙지 않습니다. */
(function(){
"use strict";
var Q=new URLSearchParams(location.search);
var SB_URL="https://wpitelbsqzbatoxhdwlp.supabase.co", SB_KEY="sb_publishable_xERLsODPJjOYXWD27oMFoQ_7jyRiGxX";
var PV=String(window.G3PREVIEW||"");   /* 숨은 미리보기 빌드 표시. 미리보기는 방 목록도 따로 씁니다 */
var NS=(Q.get("hubns")||(PV?"pv":"live")).replace(/[^a-zA-Z0-9]/g,"").slice(0,16)||"live";
var MODE=Q.get("net")==="bc"?"bc":"rt";

function cid(){
  var c=Q.get("cid");
  if(c) return c.replace(/[^a-zA-Z0-9_]/g,"").slice(0,24);
  try{c=localStorage.getItem("yd-cid");if(c&&/^[a-z0-9]{8,40}$/.test(c))return c;}catch(e){}   /* 라운지와 같은 기기 번호(읽기만) */
  try{c=localStorage.getItem("g3-cid");if(!c){c="g"+Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);localStorage.setItem("g3-cid",c);}}
  catch(e){c="g"+Math.random().toString(36).slice(2,12);}
  return c;
}
var CODE_CH="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";   /* 0·1·O·I 없음 */
function newCode(){var s="";for(var i=0;i<5;i++)s+=CODE_CH[Math.floor(Math.random()*CODE_CH.length)];return s;}

var sbP=null;
function sb(){
  if(!sbP) sbP=import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm").then(function(m){
    return m.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,storageKey:"yd-auth"},realtime:{heartbeatIntervalMs:10000}});   /* 끊긴 것을 10~20초 안에 알아챔(기본값은 30~60초) */
  }).then(function(c){probeInit(c);return c;});
  return sbP;
}
/* 화면으로 돌아왔을 때 소켓이 살아 있는지 바로 묻기. 자는 동안 죽은 소켓은 붙어 있는 것처럼 보여서, 다음 심박까지 아무것도 오가지 않음.
   2초 안에 답이 없으면 소켓을 새로 엽니다(채널마다 CHANNEL_ERROR 가 가서 openRT 가 다시 붙임) */
function probeInit(c){
  var rt=c&&c.realtime,last=0,hidAt=0,busy=0;
  if(!rt||!rt.stateChangeCallbacks||!rt._triggerChanError) return;
  rt.stateChangeCallbacks.message.push(function(){last=Date.now();});
  function probe(){
    if(busy||!rt.channels.length) return;
    var t=Date.now();busy=1;
    try{if(rt.isConnected())rt.push({topic:"phoenix",event:"heartbeat",payload:{},ref:rt._makeRef()});}catch(e){}
    setTimeout(function(){
      busy=0;if(last>=t||document.hidden) return;
      try{rt._triggerChanError();rt.disconnect();rt.connect();}catch(e){}
    },2000);
  }
  document.addEventListener("visibilitychange",function(){if(document.hidden)hidAt=Date.now();else if(Date.now()-hidAt>3000)probe();});
  window.addEventListener("online",probe);
}
/* 로그인한 계정 읽기. 손님이면 null. {uid,name,level} */
var accP=null;
function account(){
  if(accP) return accP;
  if(Q.has("nodb")) return accP=Promise.resolve(null);
  return accP=sb().then(function(c){
    return c.auth.getSession().then(function(r){
      var u=r&&r.data&&r.data.session&&r.data.session.user;
      if(!u||u.is_anonymous) return null;
      var a={uid:u.id,name:"",level:0};
      return Promise.all([
        c.rpc("profile_of",{uid:u.id}).then(function(x){if(x.data&&x.data.name)a.name=String(x.data.name).slice(0,12);},function(){}),
        c.rpc("my_level").then(function(x){if(x.data&&x.data.level)a.level=+x.data.level||0;},function(){})
      ]).then(function(){return a.name?a:null;});
    });
  }).catch(function(){return null;});
}
/* 연결 하나. h: {onMsg(p), onPresence({cid:meta}), onReady(), onFail(why)}
   - 내 정보 알리기(track)는 2.5초에 한 번까지만 보냅니다. 방 옵션을 빠르게 여러 번 바꾸면 서버가
     "Client presence rate limit exceeded"로 연결을 닫아 방이 목록에서 사라졌기 때문입니다(마지막 정보만 보냄).
   - 서버가 연결을 닫거나(CLOSED) 오류가 이어지면 채널을 새로 만들어 다시 붙습니다(3초→6초→…최대 30초 간격).
   - 못 붙은 시간이 FAIL_NEW(처음 들어갈 때 12초)·FAIL_KEEP(한 번 붙었던 연결 45초)을 넘으면 onFail. 화면이 가려진 동안(다른 앱·탭,
     휴대폰 잠금)은 세지 않습니다. 돌아오자마자 끊김으로 쳐서 방에서 쫓겨나던 문제(12-28 오류 기록) 때문입니다.
   - 끊긴 동안 h.onDown(true, 초), 다시 붙으면 h.onDown(false) */
var TRACK_GAP=2500,FAIL_NEW=12000,FAIL_KEEP=45000;
function openRT(chan,me,meta,h,track){
  var ch=null,client=null,closed=false,cur=meta,failT=0,subOK=false,rejT=0,rejN=0,gen=0,ever=false,downMs=0,downAt=0,failed=false;
  var lastTrack=0,trackT=0,sentMeta=null;
  function sendTrack(){
    clearTimeout(trackT);trackT=0;
    if(closed||!ch||!track||!subOK) return;
    var wait=lastTrack+TRACK_GAP-Date.now();
    if(wait>0){trackT=setTimeout(sendTrack,wait);return;}
    if(sentMeta===cur) return;
    lastTrack=Date.now();sentMeta=cur;
    try{ch.track(cur);}catch(e){}
  }
  /* 못 붙은 시간 세기: 1초마다, 화면이 보일 때만 */
  function downStart(s){
    if(failT) return; downMs=0;downAt=Date.now();failed=false;if(h.onDown)h.onDown(true,0);
    failT=setInterval(function(){
      if(closed||subOK){downStop();return;}
      var n=Date.now(),gap=n-downAt;downAt=n;
      if(!document.hidden) downMs+=Math.min(gap,2000);   /* 멈춰 있다 깨어난 긴 시간은 세지 않음 */
      if(h.onDown&&!failed) h.onDown(true,downMs/1000);
      if(!failed&&downMs>=(ever?FAIL_KEEP:FAIL_NEW)){failed=true;if(h.onDown)h.onDown(false);if(h.onFail)h.onFail(s);}   /* 한 번 알린 뒤에는 다시 붙을 때까지 또 알리지 않음 */
    },1000);
  }
  function downStop(){clearInterval(failT);failT=0;downMs=0;if(h.onDown)h.onDown(false);}
  /* 화면으로 돌아오거나 인터넷이 돌아오면 기다리지 않고 바로 다시 붙기 */
  function wake(){
    if(closed||subOK||!rejT||document.hidden) return;
    clearTimeout(rejT);rejT=0;rejN=0;rejoin(true);
  }
  document.addEventListener("visibilitychange",wake);window.addEventListener("online",wake);
  function rejoin(now){
    if(closed||rejT) return;
    var d=now===true?200:Math.min(ever?12000:30000,3000*Math.pow(2,rejN++));
    rejT=setTimeout(function(){
      rejT=0; if(closed||subOK) return;
      var old=ch; ch=null;
      try{if(old&&client)client.removeChannel(old);}catch(e){}
      connect();
    },d);
  }
  function connect(){
    if(closed||!client) return;
    var my=++gen,c=client;
    subOK=false;sentMeta=null;
    ch=c.channel(chan,{config:{broadcast:{self:false},presence:{key:me}}});
    var mine=ch;
    ch.on("broadcast",{event:"m"},function(e){if(!closed&&my===gen&&h.onMsg)h.onMsg(e.payload);});
    ch.on("presence",{event:"sync"},function(){
      if(closed||my!==gen||!h.onPresence) return;
      var st=mine.presenceState(),out={};
      for(var k in st) if(st[k]&&st[k][0]) out[k]=st[k][0];
      h.onPresence(out);
    });
    /* 연결이 잠깐 실패해도 다시 붙습니다. 정한 시간 안에 못 붙을 때만 실패로 알립니다 */
    ch.subscribe(function(s){
      if(closed||my!==gen) return;
      if(window.G3NET&&G3NET.log) G3NET.log.push(chan.slice(-12)+" "+s);
      if(s==="SUBSCRIBED"){subOK=true;ever=true;rejN=0;clearTimeout(rejT);rejT=0;downStop();sendTrack();if(h.onReady)h.onReady();}
      else if(s==="CHANNEL_ERROR"||s==="TIMED_OUT"||s==="CLOSED"){
        subOK=false;
        downStart(s);
        rejoin();
      }
    });
  }
  sb().then(function(c){
    if(closed) return; client=c; connect();
  }).catch(function(){if(h.onFail)h.onFail("LOAD");});
  return {
    send:function(p){if(ch)ch.send({type:"broadcast",event:"m",payload:p});},
    setMeta:function(m){cur=m;sendTrack();},
    close:function(){closed=true;clearInterval(failT);clearTimeout(rejT);clearTimeout(trackT);document.removeEventListener("visibilitychange",wake);window.removeEventListener("online",wake);try{if(ch){if(track&&subOK)ch.untrack();if(client)client.removeChannel(ch);else ch.unsubscribe();}}catch(e){}}
  };
}
function openBC(chan,me,meta,h,track){
  var bc=new BroadcastChannel(chan),seen={},cur=meta,closed=false;
  function beat(){if(track)bc.postMessage({__p:1,cid:me,meta:cur});}
  function emit(){
    if(!h.onPresence) return;
    var out={},now=Date.now();
    for(var k in seen) if(now-seen[k].t<2500) out[k]=seen[k].meta; else delete seen[k];
    if(track) out[me]=cur;
    h.onPresence(out);
  }
  bc.onmessage=function(e){
    var d=e.data; if(closed||!d) return;
    if(d.__p){var isNew=!seen[d.cid];seen[d.cid]={t:Date.now(),meta:d.meta};if(isNew){beat();}emit();}
    else if(d.__bye){delete seen[d.cid];emit();}
    else if(h.onMsg) h.onMsg(d);
  };
  var iv=setInterval(function(){beat();emit();},700);
  setTimeout(function(){if(closed)return;beat();emit();if(h.onReady)h.onReady();},60);
  return {
    send:function(p){bc.postMessage(p);},
    setMeta:function(m){cur=m;beat();},
    close:function(){closed=true;clearInterval(iv);try{bc.postMessage({__bye:1,cid:me});bc.close();}catch(e){}}
  };
}
function open(chan,me,meta,h,track){return (MODE==="bc"?openBC:openRT)(chan,me,meta,h,track!==false);}
function chanName(game,what){return "g3-"+NS+"-"+game+"-"+what;}

/* 다시 잇는 중 알림(위쪽 작은 띠. 누르는 것이 아니라 아래 단추를 막지 않음) */
function netBar(on){
  var el=document.getElementById("g3netbar");
  if(!on){if(el)el.remove();return;}
  if(el) return;
  el=document.createElement("div");el.id="g3netbar";el.setAttribute("role","status");
  el.style.cssText="position:fixed;left:50%;top:calc(46px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:2147482001;max-width:92vw;white-space:nowrap;padding:7px 14px;border-radius:999px;background:rgba(20,26,24,.92);color:#f3efe6;font:600 13px/1.3 'IBM Plex Sans KR',system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.3);pointer-events:none";
  el.textContent="연결이 끊겨 다시 잇고 있어요…";document.body.appendChild(el);
}
/* 방. o: {game, cid, name, reduce(G,from,act)→false 면 무시, tick(G,ctx)→true 면 바뀜, onState(G,room), onError(msg), onPeers(present)} */
function Room(o){
  var self=this; this.o=o; this.G=null; this.present={}; this.solo=false; this.tr=null; this.lob=null;
  this.hostGone=0; this.helloN=0; this.closed=false; this.code=null;
  this.iv=setInterval(function(){self._tick();},300);
  var hid=0;this._vis=function(){if(document.hidden)hid=Date.now();else if(Date.now()-hid>3000){self.hostGone=0;self._resync();}};
  document.addEventListener("visibilitychange",this._vis);
  if(window.G3NET) window.G3NET.cur=this;   /* 지금 있는 방(친구 목록의 접속 상태·난입하기가 읽음) */
}
Room.prototype.isHost=function(){return !!this.G&&this.G.host===this.o.cid;};
Room.prototype._meta=function(){return {name:this.o.name};};
Room.prototype._open=function(code){
  var self=this,o=this.o; this.code=code;
  this.tr=open(chanName(o.game,code),o.cid,this._meta(),{
    onMsg:function(p){self._msg(p);},
    onPresence:function(st){self.present=st;if(o.onPeers)o.onPeers(st);},
    onDown:function(on,sec){
      if(self.closed)return;self.down=on;netBar(on&&sec>=3&&!!self.G);
    },
    onReady:function(){
      var again=self.ready;self.ready=true;self.down=false;
      if(self.G&&again)self._resync();
      else if(self.G&&self.isHost())self._publish();
      else self._hello();
    },
    onFail:function(w){
      /* 방에서 튕겨 나가는 경우라 오류 기록에 남김(허락한 사람만 보내짐). 다른 앱에 가 있었는지(hidden)·인터넷이 끊겼는지(offline)도 붙여 원인을 가림 */
      try{if(window.G3OPS&&window.G3OPS.err)window.G3OPS.err("Room connection failed: "+w+(self.G&&self.G.phase?" ("+self.G.phase+")":""),"net "+o.game+(document.hidden?" hidden":"")+(navigator.onLine===false?" offline":""));}catch(e){}
      if(o.onError)o.onError(w==="LOAD"?"연결 도구를 받지 못했습니다. 인터넷을 확인해 주세요.":"방 연결이 끊겼습니다.");}
  },true);
};
Room.prototype.solo_=function(G){this.solo=true;this.G=G;this.G.host=this.o.cid;this.G.v=1;this.present={};this.present[this.o.cid]=this._meta();this._emit();};
Room.prototype.create=function(G,code){this.G=G;G.host=this.o.cid;G.code=code;G.v=1;this._open(code);this._emit();};
/* 들어가기. 관전으로 들어가려면(방 목록의 "관전", 친구 목록의 "관전하기") 먼저 G3NET.wantWatch=1 을 두거나 주소에 ?w=1 을 붙입니다.
   관전자는 자리에 앉지 않고 판만 받습니다(대기실이어도). 주소의 w=1 은 한 번 쓰고 지웁니다. */
Room.prototype.join=function(code){
  var w=Q.get("w")==="1";
  if(w){try{var q=new URLSearchParams(location.search);q.delete("w");Q.delete("w");history.replaceState(null,"",location.pathname+(q.toString()?"?"+q:"")+location.hash);}catch(e){}}
  this.watchOnly=!!(this.o.watch||w||(window.G3NET&&window.G3NET.wantWatch));
  if(window.G3NET) window.G3NET.wantWatch=0;
  this._open(code);
};
Room.prototype._inG=function(){var G=this.G,me=this.o.cid;return !!(G&&G.players&&G.players.some(function(p){return p&&p.id===me;}));};
/* 들어가겠다는 인사. 방 상태(G)를 먼저 받았더라도 내가 아직 사람 목록에 없고 대기실이면(또는 난입이면) 계속 다시 보냅니다.
   (예전에는 G 를 받는 순간 멈춰서, 첫 인사가 사라지면 대기실에서 관전자로 남는 문제가 있었음) */
Room.prototype._hello=function(){
  var self=this; if(this.closed) return;
  if(this.G&&(this.watchOnly||this._inG()||(this.G.phase!=="lobby"&&!this.o.late))) return;
  /* 방에 나 말고 아무도 없으면(접속 명단이 비었으면) 약 5초 만에 알림. 누가 있는데 답이 늦으면 예전처럼 12번(약 14초)까지 기다림 */
  var alone=!this.G&&this.helloN>=4&&!Object.keys(this.present||{}).some(function(k){return k!==self.o.cid;});
  if(alone||this.helloN++>=12){if(!this.G&&this.o.onError)this.o.onError("방을 찾지 못했습니다. 코드를 확인해 주세요.");return;}
  this.tr.send({t:"hello",from:this.o.cid,name:this.o.name,u:this.o.uid?this.o.uid():null,late:this.o.late?1:0,w:this.watchOnly?1:0});
  setTimeout(function(){self._hello();},1200);
};
/* 어느 판이 새것인지. hv = 방장이 바뀐 횟수. v 만 보면 끊긴 동안 혼자 앞서 간 옛 방장의 판이 새 방장의 판을 덮을 수 있음 */
function newer(a,b){
  var x=a.hv||0,y=b.hv||0;
  return x!==y?x>y:a.v>b.v||(a.v===b.v&&a.host<b.host);
}
Room.prototype._others=function(){var me=this.o.cid,G=this.G;return !!(G&&G.players&&G.players.some(function(p){return p&&!p.bot&&p.id!==me;}));};
/* 끊겼다 돌아온 뒤: 내 판이 아직 새것인지 먼저 물어봄. 그동안(답이 오거나 3초) 방장 일은 멈추고 들어온 행동은 모아 둠.
   손님도 죽은 소켓으로 보낸 행동이 사라지지 않게 모았다가 보냄 */
Room.prototype._resync=function(){
  var self=this;
  if(this.closed||this.solo||!this.G||!this.tr||!this.ready) return;
  if(this.isHost()&&!this._others()){this._publish();return;}
  this.holdQ=this.holdQ||[];clearTimeout(this.holdT);this.holdT=setTimeout(function(){self._unhold();},3000);
  this.tr.send({t:"hello",from:this.o.cid,name:this.o.name,u:this.o.uid?this.o.uid():null,late:0,w:this._inG()?0:1});
};
Room.prototype._unhold=function(){
  var q=this.holdQ,me=this.o.cid,self=this;if(!q||this.closed) return;
  clearTimeout(this.holdT);if(this.down) return;   /* 연결이 끊긴 것으로 밝혀짐: 모아 둔 채 다시 붙을 때(_resync)까지 기다림 */
  this.holdQ=null;
  if(this.isHost()){q.forEach(function(x){self._msg(x);});this._publish();}
  else q.forEach(function(x){if(x.from===me&&x.t==="act")self.act(x.a);});   /* 손님이면(방장이 바뀐 경우 포함) 내 행동만 방장에게 보냄 */
};
Room.prototype._msg=function(p){
  if(!p||this.closed) return;
  if(this.holdQ&&(p.t==="act"||p.t==="hello")){if(this.holdQ.length<40)this.holdQ.push(p);return;}
  if(p.t==="G"&&p.G){
    var g=p.G;
    if(!this.G||newer(g,this.G)){this.G=g;this.hostGone=0;this._emit();}
    /* 돌아온 옛 방장이 옛 판을 뿌리면 지금 판을 바로 알려 줌 */
    else if(this.isHost()&&!this.holdQ&&g.host!==this.o.cid&&Date.now()-(this.lastPub||0)>500) this._publish();
    if(this.holdQ) this._unhold();
  }else if(p.t==="act"){ if(this.isHost()) this._apply(p.from,p.a); }
  else if(p.t==="chat"){ if(this.o.onChat) this.o.onChat(p); }
  else if(p.t==="hello"){ if(this.isHost()){ if(p.w===1){this._publish();return;} if(this.o.reduce(this.G,p.from,{t:"hello",name:p.name,u:p.u,late:p.late===1})!==false) this.G.v++; this._publish(); }
    /* 방장이 새로고침해서 판을 잃고 다시 들어오면, 남은 사람이 가진 판을 돌려줍니다(방장은 그대로 이어서 진행) */
    else if(this.G&&p.from===this.G.host&&this.tr&&this.ready) this.tr.send({t:"G",G:this.G}); }
};
Room.prototype._apply=function(from,a){
  if(!this.G) return;
  if(this.o.reduce(this.G,from,a)===false) return;
  this.G.v++; this._publish();
};
Room.prototype.act=function(a){
  if(!this.G) return;
  if(this.holdQ) this._msg({t:"act",from:this.o.cid,a:a});
  else if(this.isHost()) this._apply(this.o.cid,a);
  else if(this.tr) this.tr.send({t:"act",from:this.o.cid,a:a});
};
/* 방 사람 모두에게 그대로 보내기(채팅 등, 판에 넣지 않는 것) */
Room.prototype.send=function(p){if(this.tr&&this.ready)this.tr.send(p);};
Room.prototype._publish=function(){
  this.lastPub=Date.now();
  if(this.tr&&this.ready) this.tr.send({t:"G",G:this.G});
  this._emit();
};
Room.prototype._emit=function(){ if(this.o.onState) this.o.onState(this.G,this); this._watchBar(); };
/* 관전 중 표시. 자리에 없는 사람에게 위쪽에 작은 띠를 보여 주고, 대기실이면 "같이 하기"로 자리에 앉을 수 있게 합니다 */
Room.prototype.sit=function(){this.watchOnly=false;this.helloN=0;this._hello();};
Room.prototype._watchBar=function(){
  var G=this.G,el=document.getElementById("g3watch"),on=!!(G&&!this.closed&&!this.solo&&!G.solo&&G.players&&!this._inG()),self=this;
  if(!on){if(el)el.hidden=true;return;}
  if(!el){
    var st=document.createElement("style");
    st.textContent="#g3watch{position:fixed;top:calc(8px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);z-index:2147482000;display:flex;align-items:center;gap:8px;white-space:nowrap;padding:5px 6px 5px 12px;border-radius:999px;background:rgba(20,26,24,.9);color:#f3efe6;font:600 13px/1.2 'IBM Plex Sans KR',system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.3);pointer-events:auto}#g3watch[hidden]{display:none}#g3watch button{font:inherit;border:0;border-radius:999px;padding:5px 11px;background:#f2b63c;color:#2a1d00;cursor:pointer}";
    document.head.appendChild(st);
    el=document.createElement("div");el.id="g3watch";el.setAttribute("role","status");el.innerHTML='<span>관전 중</span><button type="button">같이 하기</button>';
    el.querySelector("button").onclick=function(){var r=window.G3NET&&window.G3NET.cur;if(r&&r.sit)r.sit();this.hidden=true;};
    document.body.appendChild(el);
  }
  el.hidden=false;var b=el.querySelector("button");b.hidden=G.phase!=="lobby";
};
Room.prototype._tick=function(){
  if(this.closed||!this.G) return;
  var now=Date.now(),G=this.G,me=this.o.cid,gap=now-(this.tickAt||now);this.tickAt=now;
  if(gap>5000) this.hostGone=0;   /* 기기가 자다 깸: 방장이 없어진 시간으로 세지 않음 */
  if(this.holdQ) return;
  /* 내 연결이 끊긴 동안은 멈춤: 방장이면 혼자 판을 돌려 다른 사람과 어긋나지 않게, 아니면 방장이 나간 것으로 잘못 보지 않게 */
  if(this.down&&!this.solo&&this._others()){this.hostGone=0;return;}
  if(this.isHost()){
    if(this.o.tick&&this.o.tick(G,{present:this.present,now:now,solo:this.solo})){G.v++;this._publish();}
    else if(!this.solo&&now-(this.lastPub||0)>8000) this._publish();   /* 놓친 사람을 위한 다시 보내기 */
  }else if(!this.solo){
    /* 방장이 사라지면 자리 순서가 가장 앞인 사람이 이어받습니다 */
    if(this.present[G.host]){this.hostGone=0;return;}
    if(!this.hostGone){this.hostGone=now;return;}
    if(now-this.hostGone<7000) return;
    var next=null;
    for(var i=0;i<G.players.length;i++){var p=G.players[i];if(!p.bot&&this.present[p.id]){next=p.id;break;}}
    if(next===me){G.host=me;G.hv=(G.hv||0)+1;G.v++;this.hostGone=0;this._publish();}
  }
};
Room.prototype.leave=function(){
  if(this.closed) return; this.closed=true; clearInterval(this.iv); clearTimeout(this.holdT); document.removeEventListener("visibilitychange",this._vis); netBar(false);
  var wb=document.getElementById("g3watch");if(wb)wb.hidden=true;
  if(window.G3NET&&window.G3NET.cur===this) window.G3NET.cur=null;
  if(this.tr){ if(this.G&&!this.isHost()) this.tr.send({t:"act",from:this.o.cid,a:{t:"leave"}}); var tr=this.tr; setTimeout(function(){tr.close();},80); }
  if(this.lob){this.lob.close();this.lob=null;}
};
/* 공개방 알리기 (방장만). info 가 null 이면 내림 */
Room.prototype.advertise=function(info){
  if(this.solo) return;
  var s=info?JSON.stringify(info):"";
  if(s===this._adv) return; this._adv=s;
  if(!info){if(this.lob){this.lob.close();this.lob=null;}return;}
  if(this.lob) this.lob.setMeta(info);
  else this.lob=open(chanName(this.o.game,"lobby"),this.o.cid,info,{},true);
};
/* 공개방 목록 보기. cb([{code,name,n,max,mode}]) */
function watchRooms(game,me,cb){
  /* 보기만 하는 사람도 자기 자리를 알려야 목록을 받습니다(코드 없는 빈 정보) */
  return open(chanName(game,"lobby"),me+"-w",{w:1},{onPresence:function(st){
    var a=[];for(var k in st) if(st[k]&&st[k].code) a.push(st[k]);
    cb(a);
  }},true);
}
/* 문서를 다 읽으면(뒤 스크립트들이 첫 화면에 단추·안내를 다 붙인 뒤) 첫 화면 상자를 보이게(kit.css) */
(function(){var d=document.documentElement,f=function(){d.classList.add("g3rdy");};if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",f);else f();})();
window.G3NET={cur:null,log:[],sb:sb,account:account,Room:Room,watchRooms:watchRooms,cid:cid,newCode:newCode,NS:NS,PV:PV,MODE:MODE,Q:Q};
})();
