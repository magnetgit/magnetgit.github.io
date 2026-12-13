
(function(){
"use strict";
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const MAXP=8;
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const clone=o=>JSON.parse(JSON.stringify(o));
const isInt=(x,lo,hi)=>Number.isInteger(x)&&x>=lo&&x<=hi;
const isUUID=u=>typeof u==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(u);

const rid=()=>Math.floor(Math.random()*2e9)+1;
/* ---------- sound ---------- */
// S.vol (0..1) is the master volume for every sound and the spoken combo names; kept on this device.
const S={ctx:null,master:null,noise:null,on:store.get("yd-sound")!=="off",rattle:null,
  vol:(()=>{const v=store.get("yd-vol");const n=v===null?80:+v;return Math.min(100,Math.max(0,isFinite(n)?n:80))/100})()};
function setVol(v){S.vol=Math.min(1,Math.max(0,v));store.set("yd-vol",String(Math.round(S.vol*100)));if(S.master)S.master.gain.value=.9*S.vol;paintVol()}
function paintVol(){const el=$("volume");el.value=Math.round(S.vol*100);el.style.setProperty("--p",Math.round(S.vol*100)+"%");el.setAttribute("aria-valuetext",Math.round(S.vol*100)+"%");el.classList.toggle("off",!S.on)}
function unlock(){
  if(!S.ctx){
    try{
      const AC=window.AudioContext||window.webkitAudioContext;S.ctx=new AC();
      S.master=S.ctx.createGain();S.master.gain.value=.9*S.vol;
      // a leveller after the volume. Here it is set to do nothing (ratio 1); 요트 로그라이크 turns it on while a run is open (rgLimit), because there
      // several sounds often land on the same instant and came out 3-4 times louder than one sound.
      try{const l=S.ctx.createDynamicsCompressor(),pg=S.ctx.createGain();l.threshold.value=0;l.knee.value=0;l.ratio.value=1;pg.gain.value=1;S.master.connect(l);l.connect(pg);pg.connect(S.ctx.destination);S.lim=l;S.limG=pg}catch(e){S.lim=S.limG=null;S.master.connect(S.ctx.destination)}
      const len=S.ctx.sampleRate*.6,b=S.ctx.createBuffer(1,len,S.ctx.sampleRate),d=b.getChannelData(0);
      for(let i=0;i<len;i++)d[i]=Math.random()*2-1;S.noise=b;
      // the browser starts and pauses the audio on its own schedule: follow it at once (button label, music)
      S.ctx.onstatechange=()=>{paintSound();if(typeof bgmRefresh==="function")bgmRefresh()};
    }catch(e){S.ctx=null}
  }
  if(S.ctx&&S.ctx.state==="suspended")S.ctx.resume().catch(()=>{});
  paintSound();
}
document.addEventListener("pointerdown",unlock,true);
document.addEventListener("keydown",unlock,true);
function ready(){return S.on&&S.ctx&&S.ctx.state==="running"}
function clack(when,amp,freq){
  if(!ready())return;const c=S.ctx;
  const src=c.createBufferSource();src.buffer=S.noise;
  const bp=c.createBiquadFilter();bp.type="bandpass";bp.frequency.value=freq;bp.Q.value=5;
  const g=c.createGain();g.gain.setValueAtTime(.0001,when);g.gain.exponentialRampToValueAtTime(amp,when+.002);g.gain.exponentialRampToValueAtTime(.0001,when+.07);
  src.connect(bp);bp.connect(g);g.connect(S.master);src.start(when,Math.random()*.4,.09);
  const o=c.createOscillator();o.type="triangle";o.frequency.setValueAtTime(freq*.42,when);o.frequency.exponentialRampToValueAtTime(freq*.25,when+.05);
  const og=c.createGain();og.gain.setValueAtTime(.0001,when);og.gain.exponentialRampToValueAtTime(amp*.55,when+.003);og.gain.exponentialRampToValueAtTime(.0001,when+.06);
  o.connect(og);og.connect(S.master);o.start(when);o.stop(when+.08);
}
function thump(when,amp){
  if(!ready())return;const c=S.ctx;
  const src=c.createBufferSource();src.buffer=S.noise;
  const lp=c.createBiquadFilter();lp.type="lowpass";lp.frequency.value=380;
  const g=c.createGain();g.gain.setValueAtTime(.0001,when);g.gain.exponentialRampToValueAtTime(amp,when+.005);g.gain.exponentialRampToValueAtTime(.0001,when+.16);
  src.connect(lp);lp.connect(g);g.connect(S.master);src.start(when,0,.2);
}
function startRattle(){
  if(S.rattle||!S.ctx)return;
  const tick=()=>{if(ready()){const t=S.ctx.currentTime;const n=1+Math.floor(Math.random()*3);for(let k=0;k<n;k++)clack(t+Math.random()*.04,.12+Math.random()*.22,1700+Math.random()*2200);if(Math.random()<.25)thump(t,.18)}S.rattle=setTimeout(tick,45+Math.random()*55)};
  tick();
}
function stopRattle(){if(S.rattle){clearTimeout(S.rattle);S.rattle=null}}
function paintSound(){if($("volume"))paintVol();
  const b=$("soundBtn");const live=S.ctx&&S.ctx.state==="running";
  b.setAttribute("aria-pressed",S.on?"true":"false");
  // repainted on every touch: only touch the DOM when it really changed (rebuilding the icon under a finger swallowed the tap)
  const html=(S.on?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/></svg>':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>')+'<span class="st">'+(S.on?(live?"소리 켜짐":"소리 켜기"):"소리 꺼짐")+"</span>";if(b._html!==html){b._html=html;b.innerHTML=html}b.setAttribute("aria-label",S.on?(live?"소리 켜짐":"소리 켜기"):"소리 꺼짐");
  b.classList.toggle("nudge",S.on&&!live);
}
// volume bar: moving it also turns sound on, and plays a short preview at the new level
let volPrev=0;
$("volume").addEventListener("input",e=>{
  const nv=+e.target.value/100;   // read first: unlock() repaints the bar from the old value
  unlock();setVol(nv);
  if(!S.on&&S.vol>0){S.on=true;store.set("yd-sound","on");paintSound()}
  const n=Date.now();if(n-volPrev>140&&ready()){volPrev=n;clack(S.ctx.currentTime+.01,.4,2600)}
});
$("soundBtn").onclick=()=>{
  if(S.on&&!(S.ctx&&S.ctx.state==="running")){unlock();}else{S.on=!S.on;store.set("yd-sound",S.on?"on":"off")}
  unlock();paintSound();
  // act on it now: cut what is still sounding (effects, the chat voice) and stop or start the music without waiting for its next check
  if(S.master)S.master.gain.value=S.on?.9*S.vol:0;
  if(!S.on&&"speechSynthesis" in window)try{speechSynthesis.cancel()}catch(e){}
  if(typeof bgmRefresh==="function")bgmRefresh();
  if(ready())clack(S.ctx.currentTime+.01,.4,2600);
};

/* ---------- network: PeerJS star, no sign-up ----------
   The table code is the host's peer id; the host relays everyone's presence.
   If the host drops, the remaining players race to re-open the same code. */
const PFX="oclounge-";
// Relay (TURN) servers. Two devices normally connect directly; on mobile networks (5G/LTE),
// many iPhones and some Wi-Fi this fails and the data must go through a relay. PeerJS's own
// free relays are gone, so we use a free TURN relay credential (TURN-only; it cannot manage the
// account). The TLS-on-443 entry gets through strict networks that only allow web traffic.
// Test hook: add ?relay to the address to force every connection through the relay.
const ICE_SERVERS=[
  {urls:"stun:stun.l.google.com:19302"},
];
// Relay: ExpressTURN free plan (1,000 GB a month, port 3478 TCP/UDP). The Metered relay that was here
// was a one-time free trial; it ran out on 2026-11-29 and its login was switched off, so it is gone.
ICE_SERVERS.push({urls:["turn:free.expressturn.com:3478","turn:free.expressturn.com:3478?transport=tcp"],
  username:"000000002111202594",credential:"wJgCYhntF6auPGuVum3GTSL5zlA="});
// test hook: ?turnonly=xt (ExpressTURN) or ?turnonly=mt (Metered) keeps just that relay
{const q=new URLSearchParams(location.search).get("turnonly");if(q==="xt"||q==="mt"){const keep=ICE_SERVERS.filter(x=>!x.username||(q==="xt")===/expressturn/.test(String(x.urls)));ICE_SERVERS.length=0;ICE_SERVERS.push(...keep)}}
const PEER_OPTS={debug:0,config:Object.assign({iceServers:ICE_SERVERS},
  new URLSearchParams(location.search).has("relay")?{iceTransportPolicy:"relay"}:{})};
/* Who I am at a table. A guest is this browser's own random id. Once logged in it is the account's
   id instead, so the same account in another browser or phone (KakaoTalk's, Samsung Internet...) is the
   same player: it takes over the seat and carries on, and the older screen steps out. */
let myCid=(()=>{
  const q=new URLSearchParams(location.search).get("cid"); // test hook: two tabs in one browser
  if(q&&/^[a-z0-9]{8,40}$/.test(q))return q;
  const ac=store.get("yd-acid");if(ac&&/^u[0-9a-f]{32}$/.test(ac))return ac;
  let c=store.get("yd-cid");if(!c||!/^[a-z0-9]{8,40}$/.test(c)){c=Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>(b%36).toString(36)).join("");store.set("yd-cid",c)}return c})();
let myJt=0,cidLater=false;
function acctCidSync(){
  if(new URLSearchParams(location.search).get("cid"))return;
  const want=ACC.uid?"u"+String(ACC.uid).replace(/-/g,"").toLowerCase():store.get("yd-cid");
  store.set("yd-acid",ACC.uid?want:"");
  if(!want||want===myCid||!/^[a-z0-9]{8,40}$/.test(want))return;
  if(mode){cidLater=true;return}   // at a table: switch once I leave it
  cidLater=false;myCid=want;
  if(typeof LC!=="undefined"&&LC.ch&&ACC.sb){try{ACC.sb.removeChannel(LC.ch)}catch(e){}LC.ch=null;LC.last="";lcStart()}
}
/* Coming back to a table under another id than the seat I had (the device id before logging in, or
   the account id since): take my old seat back if it is empty, and keep it if it has more done than a
   seat that was just made for me. Without this a returning player started over as a new player. */
function adoptSeat(){
  if(mode!=="online"||!G||!T||new URLSearchParams(location.search).get("cid"))return false;
  const F=typeof filled==="function"?filled:()=>0,pr=presentCids(),mine=G.players.find(p=>p.cid===myCid);
  for(const c of [store.get("yd-cid"),store.get("yd-acid")]){
    if(!c||c===myCid||!/^[a-z0-9]{8,40}$/.test(c)||pr.has(c))continue;
    const seat=G.players.find(p=>p.cid===c);if(!seat)continue;
    const mineN=F(myBoard&&myBoard.gid===G.gid?myBoard:null),oldB=boards.get(c),oldN=F(oldB&&oldB.gid===G.gid?oldB:null);
    if(mine&&!(G.phase==="play"&&oldN>mineN))continue;
    diag("adoptSeat",[myCid,c,mineN,oldN]);const prev=myCid;myCid=c;myBoard=null;
    T.presence({cid:myCid,board:null,name:myName,left:prev}).catch(()=>{});   // "left": the seat just made for me can gotoast("하던 자리로 돌아왔어요.");
    return true;
  }
  return false;
}
function netReady(){return typeof window.Peer==="function"}
function openTable(c,asHost,pw,hostWait){
  pw=pw||"";
  return new Promise((resolve,reject)=>{
    if(PREVIEW&&!ACC.admin){reject({code:"net"});return}
    const hostId=PFX+(PREVIEW?"pv-":"")+c.toLowerCase();   // preview rooms: their own ids, so a real-site code never opens one
    let peer;try{peer=asHost?new Peer(hostId,PEER_OPTS):new Peer(PEER_OPTS)}catch(e){reject({code:"net"});return}
    const pres={},conns=new Map(),heard=new Map(),lastTo=new Map();
    let lastSent=0;
    let myId=null,onPeersFn=null,onErrFn=null,closed=false,settled=false,hostConn=null,to=null,hb=null,hostHeard=0;
    const shut=()=>{closed=true;clearInterval(hb);window.removeEventListener("pagehide",shut);try{peer.destroy()}catch(_){}};
    window.addEventListener("pagehide",shut);
    const fail=e=>{if(!settled){settled=true;clearTimeout(to);shut();reject(e)}};
    const lost=e=>{if(settled&&!closed){shut();if(onErrFn)onErrFn(e)}};
    // Deliver peer updates on a microtask, coalesced: the app may announce from inside its own
    // update handler, and a synchronous call back into it could recurse.
    let emitQueued=false;
    function emitPeers(){
      if(emitQueued)return;emitQueued=true;
      queueMicrotask(()=>{emitQueued=false;if(onPeersFn&&!closed)onPeersFn({peers:Object.keys(pres).map(id=>({peer:id,presence:pres[id],sameTab:id===myId}))})});
    }
    // What the relay sends. It used to send everyone's whole presence to everyone on every change
    // (that was most of the TURN relay traffic); now a guest gets the full map once when it joins,
    // then only what changed: {t:"d",id,p} merges a patch into one peer, {t:"x",id} removes one.
    // Guests from older pages (no "v" in their auth) still get the full map every time.
    const v2=new Set();
    const sendTo=(k,msg)=>{if(k.open)try{k.send(msg)}catch(e){}};
    function fullTo(k){sendTo(k,{t:"peers",pres})}
    function pushPatch(id,patch){for(const [gid,k] of conns){if(!v2.has(gid))fullTo(k);else if(gid!==id)sendTo(k,{t:"d",id,p:patch})}emitPeers()}
    function pushGone(id){for(const [gid,k] of conns){if(!v2.has(gid))fullTo(k);else sendTo(k,{t:"x",id})}emitPeers()}
    let onDmFn=null;
    const dmIn=(from,m)=>{if(onDmFn)queueMicrotask(()=>{if(!closed)onDmFn(from,m)})};
    const api={
      isHost:asHost,
      onDm(fn){onDmFn=fn},
      // a message for one peer only (the relay passes it on without showing it to anyone else)
      dm(to,m){
        if(closed||!myId)return;
        if(to===myId){dmIn(myId,m);return}
        if(asHost){const k=conns.get(to);if(k&&k.open)try{k.send({t:"dm",from:myId,m})}catch(e){}}
        else if(hostConn&&hostConn.open)try{hostConn.send({t:"dm",to,m})}catch(e){}
      },
      onPeers(fn,err){onPeersFn=fn;onErrFn=err;emitPeers()},
      presence(patch){
        if(closed||!myId)return Promise.resolve();
        pres[myId]=Object.assign({},pres[myId],patch);
        if(asHost)pushPatch(myId,patch);else{if(hostConn&&hostConn.open)try{hostConn.send({t:"p",patch})}catch(e){}emitPeers()}
        return Promise.resolve();
      },
      leave(){shut();return Promise.resolve()},
      poke(){try{if(!closed&&!peer.destroyed&&peer.disconnected)peer.reconnect()}catch(e){}},
      // relay only: cut one guest off and tell them they were removed
      drop(id){
        const k=conns.get(id);if(!k)return;
        conns.delete(id);heard.delete(id);delete pres[id];v2.delete(id);
        try{k.send({t:"kick"})}catch(e){}
        setTimeout(()=>{try{k.close()}catch(e){}},300);pushGone(id);
      }
    };
    to=setTimeout(()=>fail({code:"net"}),12000);   // step 1: reach the signalling server
    peer.on("error",e=>{
      const t=e&&e.type;
      if(t==="unavailable-id"&&!settled)fail({code:"taken"});
      else if(t==="peer-unavailable")fail({code:"notfound"});
      else if(!settled)fail({code:"net"});
      // the relay came back from sleep and someone else holds the table id now: rejoin as a guest
      else if(asHost&&t==="unavailable-id")lost({code:"hostgone"});
    });
    peer.on("disconnected",()=>{if(!closed)setTimeout(()=>{try{if(!closed&&!peer.destroyed&&peer.disconnected)peer.reconnect()}catch(e){}},1500)});
    peer.on("open",pid=>{
      // "open" comes again each time the link to the signalling server is restored. Starting over there wiped
      // what this page was announcing (a relay then sent newcomers an empty table) and wired everything twice.
      if(myId)return;
      myId=pid;pres[myId]={};
      if(asHost){
        settled=true;clearTimeout(to);resolve(api);
        // Heartbeat: ping guests, and drop any guest silent for 20 s. Pings are also answered
        // the moment they arrive (below), because browsers slow timers in background tabs to
        // about once a minute while message events still arrive at once: as long as either
        // side's timer runs, both keep hearing each other.
        hb=setInterval(()=>{
          const now=Date.now(),gone=[];
          for(const [id,k] of conns){if(now-(heard.get(id)||0)>20000){conns.delete(id);heard.delete(id);delete pres[id];v2.delete(id);gone.push(id);try{k.close()}catch(e){}}else if(k.open){lastTo.set(id,now);try{k.send({t:"hb"})}catch(e){}}}
          for(const id of gone)pushGone(id);
        },2000);
        peer.on("connection",k=>{
          // a guest is let in only after its first message carries the right password
          let ok=false;
          k.on("open",()=>setTimeout(()=>{if(!ok)try{k.close()}catch(e){}},8000));
          k.on("data",m=>{
            if(!ok){
              if(!m||m.t!=="auth")return;
              if(pw&&m.pw!==pw){try{k.send({t:"deny"})}catch(e){}setTimeout(()=>{try{k.close()}catch(e){}},400);return}
              if(conns.size>=MAXP+12){try{k.close()}catch(e){}return}
              ok=true;conns.set(k.peer,k);heard.set(k.peer,Date.now());if(m.v===2)v2.add(k.peer);else v2.delete(k.peer);
              pres[k.peer]=pres[k.peer]||{};fullTo(k);pushPatch(k.peer,pres[k.peer]);return;
            }
            heard.set(k.peer,Date.now());
            if(m&&m.t==="hb"){const n=Date.now();if(n-(lastTo.get(k.peer)||0)>1500){lastTo.set(k.peer,n);try{k.send({t:"hb"})}catch(e){}}return}
            if(m&&m.t==="dm"&&typeof m.to==="string"){
              try{if(JSON.stringify(m.m).length>20000)return}catch(e){return}
              if(m.to===myId)dmIn(k.peer,m.m);else{const t=conns.get(m.to);if(t&&t.open)try{t.send({t:"dm",from:k.peer,m:m.m})}catch(e){}}
              return;
            }
            if(!m||m.t!=="p"||!m.patch||typeof m.patch!=="object"||Array.isArray(m.patch))return;
            try{if(JSON.stringify(m.patch).length>80000)return}catch(e){return}
            pres[k.peer]=Object.assign({},pres[k.peer],m.patch);pushPatch(k.peer,m.patch);
          });
          const gone=()=>{if(conns.get(k.peer)===k){conns.delete(k.peer);heard.delete(k.peer);delete pres[k.peer];v2.delete(k.peer);pushGone(k.peer)}};
          k.on("close",gone);k.on("error",gone);
        });
      }else{
        hostConn=peer.connect(hostId,{reliable:true});
        // Why the host could not be reached: no answer to our offer means the host's page is
        // asleep (screen off / another app); an answer but no connection means the network blocks it.
        const hostWhy=()=>{try{const pc=hostConn&&hostConn.peerConnection;if(!pc||!pc.remoteDescription)return"asleep";return["checking","failed","disconnected","new"].includes(pc.iceConnectionState)?"blocked":"slow"}catch(e){return""}};
        clearTimeout(to);to=setTimeout(()=>fail({code:"unreachable",why:hostWhy()}),hostWait||9000);   // step 2: reach the host
        hostConn.on("open",()=>{try{hostConn.send({t:"auth",pw,v:2})}catch(e){}});
        hostConn.on("data",m=>{
          hostHeard=Date.now();
          if(m&&m.t==="deny"){fail({code:"badpw"});return}
          if(m&&m.t==="kick"){if(settled)lost({code:"kicked"});else fail({code:"kicked"});return}
          if(m&&m.t==="hb"){const n=Date.now();if(settled&&n-lastSent>1500&&hostConn.open){lastSent=n;try{hostConn.send({t:"hb"})}catch(e){}}return}
          if(m&&m.t==="dm"){if(settled&&typeof m.from==="string")dmIn(m.from,m.m);return}
          // changes since the full map: merge one peer's patch, or drop a peer
          if(m&&(m.t==="d"||m.t==="x")){
            if(!settled||typeof m.id!=="string"||m.id===myId||m.id==="__proto__")return;
            if(m.t==="x")delete pres[m.id];
            else if(m.p&&typeof m.p==="object"&&!Array.isArray(m.p))pres[m.id]=Object.assign({},pres[m.id],m.p);
            else return;
            emitPeers();return;
          }
          if(!m||m.t!=="peers"||!m.pres||typeof m.pres!=="object")return;
          if(!settled){
            settled=true;clearTimeout(to);resolve(api);
            // heartbeat: ping the host, and treat 20 s of silence as the host being gone
            hb=setInterval(()=>{if(Date.now()-hostHeard>20000){lost({code:"hostgone"});return}if(hostConn.open){lastSent=Date.now();try{hostConn.send({t:"hb"})}catch(e){}}},2000);
          }
          const mine=pres[myId];for(const k in pres)delete pres[k];
          for(const k in m.pres)if(m.pres[k]&&typeof m.pres[k]==="object")pres[k]=m.pres[k];
          pres[myId]=mine;emitPeers();
        });
        hostConn.on("close",()=>lost({code:"hostgone"}));
        hostConn.on("error",()=>lost({code:"hostgone"}));
      }
    });
  });
}
function newCode(){const A="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";let s="";for(let i=0;i<4;i++)s+=A[Math.floor(Math.random()*A.length)];return s}
/* ---------- room directory ----------
   No server: open pages keep the room list for each other, at several "keeper" slots (well-known
   peer ids). Every page connects to each keeper that answers and merges what they report, so one
   dead keeper (a phone left in the background, an old tab, a blocked network) can't take the list
   down; it is simply skipped. If fewer than two keepers answer, a page takes a free slot itself.
   Every member of a table announces it to every keeper it can reach, so a room shows up as long
   as anyone in it gets through. The "hub2" ids also keep older versions of the page apart. */
// test hook: ?hubns=abc uses a separate set of room-list slots, so tests don't touch the real list
const HUBNS=(new URLSearchParams(location.search).get("hubns")||(PREVIEW?"pv":"")).replace(/[^a-z0-9]/g,"").slice(0,12);   // the preview build always has its own room list
const HUBS=[0,1,2,3,4,5].map(i=>PFX+"hub2-"+(HUBNS?HUBNS+"-":"")+i);
const Dir={cpeer:null,hpeer:null,hubSlot:-1,hubConns:new Map(),reg:null,rooms:null,shown:"",timer:null,gen:0,claimAt:0,noHubSince:0,
  slots:HUBS.map((id,i)=>({i,id,conn:null,heard:0,retryAt:0,free:0,deadUntil:0,rooms:[],lastReg:0,regSent:""}))};
// release our ids right away when the page goes, so others can take over quickly
window.addEventListener("pagehide",()=>{try{if(Dir.cpeer)Dir.cpeer.destroy()}catch(e){}try{if(Dir.hpeer)Dir.hpeer.destroy()}catch(e){}});
if(new URLSearchParams(location.search).has("debug"))window.__yd={Dir,get G(){return G},get T(){return T},get code(){return code},get boards(){return boards},get myCid(){return myCid},get acc(){return ACC},acctUI:()=>acctUI(),get wc(){return winsCache},get ban(){return BAN},get ach(){return ACH},get lc(){return LC},get eng(){return ENG},get hand(){return myHand},act:a=>act(a),engAct:(c,a)=>engAct(c,a),get sel(){return sel}};
// A private room is listed by name only: its code never leaves the table.
function validRoom(r){return !!r&&typeof r==="object"&&typeof r.id==="string"&&/^[a-z0-9]{6,20}$/.test(r.id)&&typeof r.pub==="boolean"&&(r.pub?typeof r.code==="string"&&/^[A-Z0-9]{4}$/.test(r.code):r.code===undefined)&&typeof r.title==="string"&&r.title.length<=20&&typeof r.lock==="boolean"&&isInt(r.count,0,MAXP)&&["lobby","play","over"].includes(r.phase)&&(r.sc===undefined||isInt(r.sc,0,30))&&(r.ts===undefined||(typeof r.ts==="number"&&isFinite(r.ts)))}
function liveHubs(){return Dir.slots.filter(s=>s.conn&&s.conn.open).length+(Dir.hubSlot>=0?1:0)}
function dirStop(){
  Dir.gen++;clearInterval(Dir.timer);Dir.timer=null;
  for(const s of Dir.slots){try{if(s.conn)s.conn.close()}catch(e){}s.conn=null;s.rooms=[];s.retryAt=0;s.free=0;s.deadUntil=0;s.regSent=""}
  try{if(Dir.cpeer)Dir.cpeer.destroy()}catch(e){}Dir.cpeer=null;
  try{if(Dir.hpeer)Dir.hpeer.destroy()}catch(e){}Dir.hpeer=null;Dir.hubSlot=-1;Dir.hubConns.clear();
}
function dirStart(){
  if(!netReady())return;
  dirStop();const g=Dir.gen;
  Dir.noHubSince=Date.now();Dir.claimAt=Date.now()+1200+Math.random()*2500;
  let p;try{p=new Peer(PEER_OPTS)}catch(e){setTimeout(()=>{if(g===Dir.gen)dirStart()},5000);return}
  Dir.cpeer=p;
  p.on("open",()=>{if(g===Dir.gen)dirTick()});
  p.on("error",e=>{
    if(g!==Dir.gen)return;
    if(e&&e.type==="peer-unavailable"){
      // nobody holds that slot: note it as free (we may claim it) and stop waiting on it
      const msg=String(e.message||"");const s=Dir.slots.find(x=>msg.includes(x.id));
      if(s){s.free=Date.now();s.retryAt=Date.now()+15000;s.fail=Math.min(6,(s.fail||0)+1);if(s.conn){try{s.conn.close()}catch(_){}s.conn=null}}
      dirTick();return;
    }
    if(p.destroyed||!p.open)setTimeout(()=>{if(g===Dir.gen)dirStart()},4000+Math.random()*3000);
  });
  p.on("disconnected",()=>{if(g===Dir.gen)setTimeout(()=>{try{if(g===Dir.gen&&p.disconnected&&!p.destroyed)p.reconnect()}catch(e){}},1500)});
  Dir.timer=setInterval(()=>{if(g===Dir.gen)dirTick()},3000);
  renderRooms();
}
function dirTick(){
  const now=Date.now(),p=Dir.cpeer;
  if(p&&!p.destroyed&&p.open){
    for(const s of Dir.slots){
      if(s.i===Dir.hubSlot)continue;
      if(s.conn&&s.conn.open){
        if(now-s.heard>25000){try{s.conn.close()}catch(e){}s.conn=null;s.rooms=[];s.retryAt=now+2000;continue}
        sendReg(s,now-s.lastReg>12000);continue;
      }
      if(!s.conn&&now>=s.retryAt){
        if(liveHubs()>=2&&s.fail&&now-(s.lastTry||0)<Math.min(90000,6000*Math.pow(2,s.fail)))continue;
        s.lastTry=now;connectSlot(s);
      }
    }
  }
  if(Dir.hubSlot>=0){
    for(const [id,c] of Dir.hubConns)if(now-c.heard>25000){Dir.hubConns.delete(id);try{c.k.close()}catch(e){}}
    hubBroadcast();
  }
  maybeClaim();
  mergeRooms();
}
function connectSlot(s){
  const g=Dir.gen;let c;
  try{c=Dir.cpeer.connect(s.id,{reliable:true})}catch(e){s.retryAt=Date.now()+10000;return}
  s.conn=c;
  // No answer: the slot is either empty or held by a keeper that never answers. The server does
  // not reliably say which, so we try to take the slot (maybeClaim); if it turns out to be taken,
  // claimSlot marks it unresponsive and we move on (a dead keeper used to stall everyone).
  const to=setTimeout(()=>{if(g===Dir.gen&&s.conn===c&&!c.open){try{c.close()}catch(e){}s.conn=null;
    s.retryAt=Date.now()+(s.deadUntil>Date.now()?45000:6000);s.fail=Math.min(6,(s.fail||0)+1);if(!(s.deadUntil>Date.now()))s.free=Date.now()}},6000);
  c.on("open",()=>{if(g!==Dir.gen||s.conn!==c)return;clearTimeout(to);s.heard=Date.now();s.free=0;s.fail=0;s.regSent="";sendReg(s,true);mergeRooms()});
  c.on("data",m=>{
    if(g!==Dir.gen||s.conn!==c)return;s.heard=Date.now();
    if(m&&m.t==="list"&&Array.isArray(m.rooms)){
      s.rooms=m.rooms.filter(validRoom).slice(0,100);mergeRooms();
      // answer from the message event too, so a background tab (slowed timers) stays listed
      if(Date.now()-s.lastReg>12000)sendReg(s,true);
    }
  });
  const gone=()=>{if(s.conn===c){clearTimeout(to);s.conn=null;s.rooms=[];s.retryAt=Date.now()+1500;mergeRooms()}};
  c.on("close",gone);c.on("error",gone);
}
function sendReg(s,force){
  if(!s.conn||!s.conn.open)return;
  const str=JSON.stringify(Dir.reg);if(!force&&str===s.regSent)return;
  s.regSent=str;s.lastReg=Date.now();
  try{s.conn.send({t:"reg",room:Dir.reg})}catch(e){}
}
function dirSetReg(r){
  Dir.reg=r;
  for(const s of Dir.slots)sendReg(s,false);
  if(Dir.hubSlot>=0)hubBroadcast();else mergeRooms();
}
// become a keeper when fewer than two answer and a slot is known to be free
function maybeClaim(){
  if(Dir.hpeer||Dir.hubSlot>=0)return;
  const now=Date.now();if(now<Dir.claimAt||liveHubs()>=2)return;
  const s=Dir.slots.find(x=>x.free&&now-x.free<30000&&!(x.conn&&x.conn.open)&&!(x.deadUntil>now));
  if(s)claimSlot(s);
}
function claimSlot(s){
  const g=Dir.gen;let hp;try{hp=new Peer(s.id,PEER_OPTS)}catch(e){return}
  Dir.hpeer=hp;
  hp.on("error",()=>{
    if(g!==Dir.gen||Dir.hpeer!==hp||Dir.hubSlot>=0)return;
    // taken: either someone just became keeper (we will connect to them) or it is held by one
    // that never answers; don't try to take it again for a minute
    try{hp.destroy()}catch(_){}Dir.hpeer=null;s.free=0;s.deadUntil=Date.now()+60000;s.retryAt=Date.now()+800;Dir.claimAt=Date.now()+600+Math.random()*1500;
  });
  hp.on("disconnected",()=>{if(g===Dir.gen)setTimeout(()=>{try{if(Dir.hpeer===hp&&hp.disconnected&&!hp.destroyed)hp.reconnect()}catch(e){}},1500)});
  hp.on("open",()=>{
    if(g!==Dir.gen||Dir.hpeer!==hp)return;
    Dir.hubSlot=s.i;s.free=0;if(s.conn){try{s.conn.close()}catch(e){}s.conn=null}
    hp.on("connection",k=>{
      k.on("open",()=>{Dir.hubConns.set(k.peer,{k,heard:Date.now(),room:null});hubBroadcast()});
      k.on("data",m=>{
        const c=Dir.hubConns.get(k.peer);if(!c)return;c.heard=Date.now();
        if(m&&m.t==="reg"){c.room=validRoom(m.room)?Object.assign({},m.room,{ts:Date.now()}):null;hubBroadcast()}
      });
      const gone=()=>{if(Dir.hubConns.delete(k.peer))hubBroadcast()};
      k.on("close",gone);k.on("error",gone);
    });
    hubBroadcast();
  });
}
const latest=list=>{const by=new Map();for(const r of list){const o=by.get(r.id);if(!o||(r.ts||0)>=(o.ts||0))by.set(r.id,r)}return [...by.values()]};
function hubList(){
  const all=[];for(const c of Dir.hubConns.values())if(c.room)all.push(c.room);
  if(Dir.reg)all.push(Object.assign({},Dir.reg,{ts:Date.now()}));
  return latest(all).slice(0,100);
}
// Sent to everyone only when the list changed (timestamps aside). Otherwise a connection gets it
// again only after 10 s of silence, as a keep-alive. This used to go to every connection on every
// listing update, which grew with the square of the number of open pages.
function hubBroadcast(){
  const rooms=hubList(),sig=JSON.stringify(rooms.map(r=>Object.assign({},r,{ts:0}))),now=Date.now(),msg={t:"list",rooms};
  const changed=sig!==Dir.hubSig;Dir.hubSig=sig;
  for(const c of Dir.hubConns.values())if(c.k.open&&(changed||now-(c.sent||0)>10000))try{c.k.send(msg);c.sent=now}catch(e){}
  mergeRooms();
}
// what this page shows: every keeper's list merged, plus our own room
function mergeRooms(){
  const any=liveHubs()>0;
  if(any)Dir.noHubSince=0;else if(!Dir.noHubSince)Dir.noHubSince=Date.now();
  const all=[];for(const s of Dir.slots)if(s.conn&&s.conn.open)all.push(...s.rooms);
  if(Dir.hubSlot>=0)all.push(...hubList());
  if(Dir.reg)all.push(Object.assign({},Dir.reg,{ts:Date.now()}));
  Dir.rooms=any||Dir.reg?latest(all):null;
  renderRooms();
}
// 새로고침: reconnect to the keepers from scratch
function refreshRooms(){if(!netReady())return;Dir.rooms=null;Dir.shown="";dirStart()}
// Keep this table's entry in the room list up to date. Every member announces it, so the room
// is listed as long as anyone in it can reach a keeper.
function updateReg(){
  let r=null;
  if(mode==="online"&&T&&G&&code&&!rejoining){
    const pr=presentCids();
    const count=G.phase==="over"?G.players.filter(p=>pr.has(p.cid)).length:G.players.length;
    const pub=G.pub!==false;
    const inG=new Set(G.players.map(p=>p.cid));let sc=0;for(const c of pr)if(!inG.has(c))sc++;
    r={id:listId(),pub,title:String(G.title||"").slice(0,20)||"요트 테이블",lock:!!G.lock,count:Math.min(count,MAXP),phase:G.phase,sc:Math.min(sc,30)};
    if(pub)r.code=code;
  }
  if(JSON.stringify(r)!==JSON.stringify(Dir.reg))dirSetReg(r);
}
// Listing id: random, made when the room is created and carried in G, so it reveals nothing
// about the code and stays the same if another member takes over relaying the table.
const randId=()=>Array.from(crypto.getRandomValues(new Uint8Array(10)),b=>(b%36).toString(36)).join("");
function listId(){return G&&typeof G.lid==="string"&&/^[a-z0-9]{6,20}$/.test(G.lid)?G.lid:(G.lid=randId())}
const LOCK='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" aria-label="비밀번호 방"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
function renderRooms(){
  const box=$("roomList");
  let html;
  if(!netReady())html='<li class="empty">온라인 연결을 쓸 수 없어요.</li>';
  else if(Dir.rooms===null)html=Dir.noHubSince&&Date.now()-Dir.noHubSince>20000
    ?'<li class="empty">방 목록에 연결하지 못했어요. 코드로는 들어갈 수 있어요.<br>잠시 뒤 새로고침을 눌러 보세요.</li>'
    :'<li class="empty">방 목록 불러오는 중…</li>';
  else{
    const rooms=Dir.rooms.slice().sort((a,b)=>(a.phase==="lobby"?0:1)-(b.phase==="lobby"?0:1)||a.title.localeCompare(b.title,"ko"));
    $("roomCount").textContent=rooms.length?rooms.length+"개":"0개";
    html=rooms.length?rooms.map(r=>{
      const full=r.phase!=="over"&&r.count>=MAXP;
      const st=r.phase==="lobby"?"대기 중":r.phase==="play"?"게임 중":"게임 끝";
      const tags=(r.pub?"":' <span class="tag">비공개</span>')+(r.lock?` <span class="lock">${LOCK}</span>`:"");
      const attrs=`type="button" data-code="${esc(r.code)}" data-lock="${r.lock?1:""}" data-title="${esc(r.title)}"`;
      const btn=!r.pub?'<span class="note" style="white-space:nowrap">코드로만 입장</span>'
        :`<span class="rbtns"><button class="btn small${r.phase==="lobby"?"":" ghost"}" ${attrs}${full?" disabled":""}>${full?"가득 참":r.phase==="lobby"?"입장":"들어가기"}</button><button class="btn small ghost" ${attrs} data-spec="1" title="게임에는 참가하지 않고 보기만 해요. 채팅은 할 수 있어요.">관전</button></span>`;
      return `<li class="ph-${r.phase}"><div class="rinfo"><span><b>${esc(maskBad(r.title))}</b>${tags}</span><span class="note">${r.count}/${MAXP} · ${st}${r.sc?" · 관전 "+r.sc:""}${r.pub?" · "+esc(r.code):""}</span></div>${btn}</li>`;
    }).join(""):'<li class="empty">지금 열린 방이 없어요. 방을 만들어 보세요.</li>';
  }
  if(html===Dir.shown)return;   // the hub re-sends the list every few seconds; skip no-op redraws
  Dir.shown=html;box.innerHTML=html;
  box.querySelectorAll("button[data-code]").forEach(b=>b.onclick=()=>{
    const c=b.dataset.code,spec=!!b.dataset.spec;
    if(b.dataset.lock&&!store.get("oc-pw-"+c))showPwBox(c,b.dataset.title,"비밀번호가 필요한 방이에요.",spec);
    else enterTable(c,false,undefined,undefined,false,spec);
  });
}
let pwFor=null,pwSpec=false;
function showPwBox(c,title,msg,spec){
  pwFor=c;pwSpec=!!spec;$("pwBox").hidden=false;
  $("pwMsg").innerHTML=`<b>${esc(title||c)}</b> · ${esc(msg)}`;
  $("pwInput").value="";setTimeout(()=>$("pwInput").focus(),0);
}
function hidePwBox(){pwFor=null;$("pwBox").hidden=true}
function netMsg(e){return e&&e.code==="notfound"?"이 코드의 테이블을 찾지 못했어요. 코드가 맞는지, 방장이 페이지를 열어 두었는지 확인해 주세요.":e&&e.code==="unreachable"&&e.why==="asleep"?"방장 기기가 응답하지 않아요. 방장이 다른 앱(카카오톡 등)에 가 있거나 화면이 꺼져 있으면 이렇게 돼요. 방장에게 게임 화면을 켜 달라고 한 뒤 다시 입장해 주세요."
  :e&&e.code==="unreachable"&&e.why==="blocked"?"방장은 찾았지만 지금 네트워크에서 연결이 막혔어요. 와이파이와 모바일 데이터를 바꿔 보거나, VPN·광고 차단 앱을 끄고 다시 시도해 주세요."
  :e&&e.code==="unreachable"?"테이블에 연결하지 못했어요. 코드가 맞는지, 방장의 화면이 켜져 있는지 확인하고 다시 시도해 주세요. 회사·학교 와이파이 등 일부 네트워크에서는 연결이 막힐 수 있어요(모바일 데이터로 바꾸면 될 때가 많아요).":e&&e.code==="taken"?"이미 쓰고 있는 코드예요. 다시 시도해 주세요.":"연결 서버에 닿지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요."}

/* ---------- state ----------
   G (shared, versioned): {phase:"lobby"|"play"|"over", gid, players:[{cid,name,ready}], st:{public table}, final}
   During a game only the 방장's page writes G; the hands stay secret (see the engine below). */
let mode=null;               // "online" | "ai"
let T=null,code=null,G=null,peers=[],mePeer=null,creating=false,joinTimer=null,rejoining=false;
let myName=(store.get("yd-nick")||"").slice(0,12);
let myReady=false,overDismissed=null;
let mySpec=false;            // watching only: never given a seat, can still chat
const boards=new Map(),lastK=new Map(),busy=new Map();
function resetViews(){}function stopRattle(){}function startRattle(){}
function validG(g){
  try{
    if(!g||typeof g!=="object"||!isInt(g.v,1,1e9)||!["lobby","play","over"].includes(g.phase))return false;
    if(!Array.isArray(g.players)||g.players.length<1||g.players.length>MAXP)return false;
    for(const p of g.players)if(!p||typeof p.cid!=="string"||!/^[A-Za-z0-9]{1,40}$/.test(p.cid)||typeof p.name!=="string"||p.name.length>12)return false;
    if(g.phase!=="lobby"){
      if(!isInt(g.gid,1,2e9)||!g.st||typeof g.st!=="object"||!Array.isArray(g.st.order)||!validCard(g.st.top)||!g.st.counts||typeof g.st.counts!=="object")return false;
    }
    if(g.title!==undefined&&(typeof g.title!=="string"||g.title.length>20))return false;
    if(g.lock!==undefined&&typeof g.lock!=="boolean")return false;
    if(g.pub!==undefined&&typeof g.pub!=="boolean")return false;
    if(g.owner!==undefined&&(typeof g.owner!=="string"||g.owner.length>40))return false;
    if(g.closed!==undefined&&typeof g.closed!=="boolean")return false;
    if(g.lid!==undefined&&(typeof g.lid!=="string"||!/^[a-z0-9]{6,20}$/.test(g.lid)))return false;
    if(g.banned!==undefined&&(!Array.isArray(g.banned)||g.banned.length>50||!g.banned.every(c=>typeof c==="string"&&c.length<=40)))return false;
    if(g.phase==="over"){
      if(!Array.isArray(g.final)||!g.final.length||g.final.length>MAXP)return false;
      for(const f of g.final)if(!f||typeof f.cid!=="string"||typeof f.name!=="string"||f.name.length>12||!isInt(f.rank,1,8)||!isInt(f.cards,0,60)||typeof f.bust!=="boolean"||(f.uid!==undefined&&!isUUID(f.uid)))return false;
    }
    return true;
  }catch(e){return false}
}
function better(a,b){if(!b)return true;if(a.v!==b.v)return a.v>b.v;return String(a.w)>String(b.w)}
function peerCid(p){const c=p&&p.presence&&p.presence.cid;return typeof c==="string"&&/^[a-z0-9]{8,40}$/.test(c)?c:null}
/* Word filter. Text is compared after keeping only Hangul (incl. single jamo) and latin letters,
   so "시 1 발", "ㅅ.ㅂ" and "F.u.c.k" are caught. Matching letters are replaced with *. */
const BADW={abuse:["시발","씨발","씨빨","시빨","씨팔","시팔","ㅅㅂ","ㅆㅂ","병신","ㅂㅅ","ㅄ","좆","존나","ㅈㄴ","지랄","ㅈㄹ","개새끼","새끼","니미","느금","엠창","미친놈","미친년","fuck","shit","bitch"],spam:["토토","카지노","바카라","먹튀","대출","텔레그램","오픈채팅"],loaded:false};
const WCH=/[가-힣ㄱ-ㅎㅏ-ㅣa-z]/;
function normMap(s){let t="";const idx=[];for(let i=0;i<s.length;i++){let c=s[i].toLowerCase();if(c.length!==1)c=s[i];if(WCH.test(c)){t+=c;idx.push(i)}}return{t,idx}}
function maskBad(s){
  if(typeof s!=="string"||!s)return s;
  const {t,idx}=normMap(s);let hit=null;
  for(const w of BADW.abuse){let at=t.indexOf(w);while(at>=0){hit=hit||new Set();for(let k=at;k<at+w.length;k++)hit.add(idx[k]);at=t.indexOf(w,at+1)}}
  if(!hit)return s;let o="";for(let i=0;i<s.length;i++)o+=hit.has(i)?"*":s[i];return o;
}
function badKind(s){const t=normMap(String(s||"")).t;return BADW.abuse.some(w=>t.includes(w))?"abuse":BADW.spam.some(w=>t.includes(w))?"spam":null}
function loadWords(){
  if(!ACC.sb||BADW.loaded)return;
  ACC.sb.from("filter_words").select("word,kind").then(({data,error})=>{
    if(error||!Array.isArray(data)||!data.length)return;
    BADW.abuse=data.filter(r=>r.kind==="abuse").map(r=>r.word);BADW.spam=data.filter(r=>r.kind==="spam").map(r=>r.word);BADW.loaded=true;
    try{render()}catch(e){}
  },()=>{});
}
function peerName(p){const n=p&&p.presence&&typeof p.presence.name==="string"?p.presence.name.slice(0,12).trim():"";return n?maskBad(n):"손님"}
function peerByCid(c){return peers.find(p=>peerCid(p)===c)}
function presentCids(){const s=new Set();for(const p of peers){const c=peerCid(p);if(c)s.add(c)}return s}
/* Diagnosis: a short list of recent table events. If the game suddenly switches to another game while
   one is being played (everyone's scores would look wiped), the list is sent to the server once so the
   cause can be found. It holds table codes, device ids and game numbers only. */
const DIAG={log:[],sent:0};
function diag(ev,d){try{DIAG.log.push([Date.now()%1e8,ev,d===undefined?null:d]);if(DIAG.log.length>60)DIAG.log.shift()}catch(e){}}
function diagSend(why){
  if(!ACC.sb||Date.now()-DIAG.sent<120000)return;DIAG.sent=Date.now();
  try{ACC.sb.rpc("diag_put",{w:why,d:{ver:APP_VER,code,cid:myCid,host:!!(T&&T.isHost),ua:navigator.userAgent.slice(0,120),log:DIAG.log.slice(-45)}}).then(()=>{},()=>{})}catch(e){}
}
// someone came into the table: a bright two-note chime; someone dropped or left: a soft falling one
let seenCids=null;
function sfxJoin(){blip(784,784,.13,.11,"sine");blip(1175,1175,.24,.1,"sine",.11)}
function sfxLeave(){blip(523,392,.18,.1,"triangle");blip(392,262,.3,.09,"triangle",.15)}
function peopleSfx(){
  if(mode!=="online"||!G){seenCids=null;return}
  const now=presentCids();now.delete(myCid);
  if(seenCids){
    const joined=[...now].filter(c=>!seenCids.has(c)),left=[...seenCids].filter(c=>!now.has(c));
    if(joined.length||left.length)diag("people",{in:joined.length,out:left.length});
    if(joined.length)sfxJoin();else if(left.length)sfxLeave();
  }
  seenCids=now;
}
/* Bots in a room: the 방장 adds them in the waiting room (봇 추가), one at a time, each with its own
   level. They sit in G.players as bot1..bot8 and are run by whoever does the table's chores. */
const botSeat=c=>typeof c==="string"&&/^bot[1-8]$/.test(c);
const BOT_LV={easy:"쉬움",normal:"보통",hard:"어려움"};
function botSeatName(n,lv){return`${ACH_GAME==="onecard"?"카드봇":"요트봇"}${n} (${BOT_LV[lv]||"보통"})`}
const humansOf=list=>(list||[]).filter(p=>!botSeat(p.cid));
function addBot(){
  if(mode!=="online"||!G||G.phase!=="lobby"||!isOwner())return;
  if(G.players.length>=MAXP){toast(`자리가 다 찼어요(${MAXP}명).`);return}
  let n=1;while(G.players.some(p=>p.cid==="bot"+n))n++;
  const lv=BOT_LV[store.get("yd-botlv")]?store.get("yd-botlv"):"normal";
  commitG(Object.assign(clone(G),{players:G.players.concat({cid:"bot"+n,name:botSeatName(n,lv),ready:true,bot:true,lv})}));
}
function setBotLv(cid,lv){
  if(!G||G.phase!=="lobby"||!isOwner()||!BOT_LV[lv])return;store.set("yd-botlv",lv);
  commitG(Object.assign(clone(G),{players:G.players.map(p=>p.cid===cid?Object.assign({},p,{lv,name:botSeatName(+cid.slice(3),lv)}):p)}));
}
function removeBot(cid){if(!G||G.phase!=="lobby"||!isOwner())return;commitG(Object.assign(clone(G),{players:G.players.filter(p=>p.cid!==cid)}))}
const botLvOf=cid=>{const p=G&&G.players.find(x=>x.cid===cid);return p&&BOT_LV[p.lv]?p.lv:"normal"};
function isAway(cid){return mode==="online"&&!botSeat(cid)&&!presentCids().has(cid)}
// a spectator asked to watch only; the 방장 always plays
function isSpec(cid){if(cid===myCid)return mySpec;const p=peerByCid(cid);return !!(p&&p.presence&&p.presence.spec===true)}
// everyone connected to the room: seated players (here or dropped) and spectators
function roomPeople(){
  const pr=presentCids(),inG=new Set(G?G.players.map(p=>p.cid):[]),banned=new Set(G&&G.banned||[]);
  const players=(G?G.players:[]).map(p=>({cid:p.cid,name:p.cid===myCid?myName:p.name,away:!botSeat(p.cid)&&!pr.has(p.cid)}));
  const specs=[],seen=new Set();
  for(const p of peers){const c=peerCid(p);if(!c||inG.has(c)||banned.has(c)||seen.has(c))continue;seen.add(c);specs.push({cid:c,name:c===myCid?myName:peerName(p)})}
  return{players,specs};
}
function seated(){return !!(G&&G.players.some(p=>p.cid===myCid))}
// 방장 = the room owner (G.owner). It changes only when the owner leaves on purpose, hands it over,
// or stays away for over a minute.
function ownerCid(){if(!G)return null;if(typeof G.owner==="string"&&G.owner)return G.owner;return G.players[0]?G.players[0].cid:null}
const meMode=()=>mode==="online"||mode==="ai";
function isOwner(){return mode==="ai"||(!!G&&ownerCid()===myCid)}
function dutyCid(){if(!G)return null;if(mode==="ai")return myCid;const pr=presentCids();const o=ownerCid();if(o&&pr.has(o))return o;const h=G.players.find(p=>pr.has(p.cid));return h?h.cid:null}
function isOver(){return !!G&&G.phase==="over"}
let seenV=0;
function commitG(ng){
  // room settings ride along on every version unless explicitly changed
  if(G)for(const k of ["title","lock","pub","banned","lid","owner","bgm"])if(ng[k]===undefined&&G[k]!==undefined)ng[k]=G[k];
  // always above every copy anyone holds, so a refreshed page's updates are never ignored
  ng.v=Math.max(G&&G.v?G.v:0,mode==="online"?seenV:0)+1;seenV=ng.v;ng.w=mePeer||"local";diag("commit",[ng.phase,ng.gid,ng.v,ng.st&&ng.st.seq]);G=ng;
  if(mode==="online"&&T)T.presence({game:G}).catch(()=>{});
  render();
}
/* ---------- online ---------- */
function attach(t){
  T=t;
  T.onPeers(onPeers,onLost);T.onDm(onDm);sentHand.clear();
  T.presence({name:myName,ready:myReady,game:G,cid:myCid,chat:chat.mine,spec:mySpec,uid:ACC.uid}).catch(()=>{});
  T.presence({jt:myJt}).catch(()=>{});
  ttsAnnounce();
}
let tablePw="",newRoom=null,joining=false;
// Returns "ok" or an error code. restoreG: reopen this code myself with my saved copy of the game.
let nickChecking=false;
async function enterTable(c,isCreate,pwIn,restoreG,quick,spec){
  if(joining)return "busy";
  const nick=$("nick").value.trim().slice(0,12);
  if(!nick){$("homeMsg").textContent="닉네임을 먼저 적어 주세요.";$("nick").focus();return "nonick"}
  if(badKind(nick)==="abuse"){$("homeMsg").textContent="닉네임에 쓸 수 없는 말이 있어요.";$("nick").focus();return "badnick"}
  if(!restoreG&&!quick){
    if(nickChecking)return "busy";nickChecking=true;
    let np=null;try{np=await nickProblem(nick)}finally{nickChecking=false}
    if(joining)return "busy";
    if(np){$("homeMsg").textContent=np;$("nick").focus();return "nicktaken"}
  }
  if(BAN.info){$("banned").hidden=false;return "banned"}
  if(isCreate&&!restoreG&&badKind($("roomTitle").value)==="abuse"){$("homeMsg").textContent="방 이름에 쓸 수 없는 말이 있어요.";$("roomTitle").focus();return "badtitle"}
  c=c.toUpperCase().replace(/[^A-Z0-9]/g,"");
  if(c.length<4){$("homeMsg").textContent="4글자 테이블 코드를 입력해 주세요.";$("joinCode").focus();return "nocode"}
  // codes never use 0, 1, O or I (they look alike); someone typing those usually has the room's password instead
  if(!isCreate&&!restoreG&&/[01OI]/.test(c)){$("homeMsg").textContent="방 코드에는 0·1·O·I를 쓰지 않아요. 혹시 비밀번호라면, 방 목록에서 그 방을 눌러 비밀번호 칸에 넣어 주세요.";$("joinCode").focus();return "nocode"}
  if(!netReady()){$("netErr").hidden=false;$("homeMsg").textContent="온라인 연결 모듈을 불러오지 못했어요.";return "net"}
  myName=nick;store.set("yd-nick",nick);
  const fresh=isCreate&&!restoreG;
  let pw=fresh?$("roomPw").value:(pwIn!==undefined?pwIn:(store.get("oc-pw-"+c)||""));
  if(fresh){
    const pub=document.querySelector('input[name=vis]:checked').value==="pub";
    newRoom={title:($("roomTitle").value.trim()||nick+"의 방").slice(0,20),lock:!!pw,pub,lid:randId(),owner:myCid};
  }
  $("homeMsg").textContent=restoreG?"테이블을 다시 여는 중…":isCreate?"테이블 만드는 중…":"테이블 찾는 중…";
  joining=true;$("createBtn").disabled=$("joinBtn").disabled=$("watchBtn").disabled=$("pwGo").disabled=true;
  let t=null;
  try{
    for(let tries=0;;tries++){
      try{t=await openTable(c,isCreate,pw,quick?6000:0);break}
      catch(e){
        if(e&&e.code==="taken"&&fresh&&tries<4){c=newCode();continue}
        if(quick&&e&&e.code!=="badpw"&&e.code!=="kicked")return e.code||"net";
        if(!isCreate&&e&&(e.code==="unreachable"||e.code==="notfound"||e.code==="net")&&tries<1){
          $("homeMsg").textContent=`한 번 더 연결해 보는 중… (2/2)`;await new Promise(r=>setTimeout(r,800));continue;
        }
        if(e&&e.code==="badpw"){
          store.set("oc-pw-"+c,"");$("homeMsg").textContent="";
          showPwBox(c,(Dir.rooms||[]).find(r=>r.code===c)?.title||c,pw?"비밀번호가 틀렸어요. 다시 입력해 주세요.":"비밀번호가 필요한 방이에요.",spec);
        }else $("homeMsg").textContent=e&&e.code==="kicked"?"이 방에서 내보내져서 들어갈 수 없어요.":netMsg(e);
        return (e&&e.code)||"net";
      }
    }
  }finally{joining=false;$("createBtn").disabled=$("joinBtn").disabled=$("watchBtn").disabled=$("pwGo").disabled=false}
  hidePwBox();
  tablePw=pw;if(pw)store.set("oc-pw-"+c,pw);
  store.set("oc-last-"+myCid,JSON.stringify({code:c,at:Date.now()}));store.set("oc-ai","");
  mySpec=!fresh&&!!spec;store.set("oc-spec-"+c,mySpec?"1":"");
  diag("enter",{c,cr:!!isCreate,rs:restoreG?[restoreG.gid,restoreG.phase,restoreG.v]:null});seenCids=null;myJt=Date.now();
  seenV=restoreG&&+restoreG.v||0;
  mode="online";code=c;creating=fresh;G=restoreG||null;mePeer=null;peers=[];myReady=false;ENG=null;myHand=[];myHandGid=0;myHandSeq=0;
  boards.clear();lastK.clear();resetViews();chatReset(c);
  if(G)restoreBoards();
  try{history.replaceState(null,"",location.pathname+location.search+"#"+c)}catch(e){}
  attach(t);
  clearTimeout(joinTimer);
  if(!isCreate)joinTimer=setTimeout(()=>{if(!G)$("lobbyMsg").textContent="테이블에 연결됐지만 게임 정보를 아직 받지 못했어요. 잠시만 기다려 주세요."},5000);
  $("homeMsg").textContent="";
  render();
  return "ok";
}
// After a refresh: go straight back to the table I was at. If nobody is holding it any more
// (e.g. I was alone, or everyone refreshed), reopen it from my saved copy of the game.
async function autoRejoin(c){
  const lbl=t=>{$("homeMsg").textContent=t};
  let g=null;try{g=JSON.parse(store.get("oc-g-"+c)||"null")}catch(e){}
  const canReopen=validG(g),until=Date.now()+60000,spec=store.get("oc-spec-"+c)==="1";
  try{history.replaceState(null,"",location.pathname+location.search+"#"+c)}catch(e){}
  $("joinCode").value=c;
  for(let n=1;Date.now()<until&&!mode;n++){
    lbl(n===1?"하던 테이블에 다시 들어가는 중…":"테이블에 다시 연결하는 중이에요. 잠시만 기다려 주세요… ("+n+")");
    const r=await enterTable(c,false,undefined,undefined,true,spec);
    if(mode||!["notfound","net","unreachable","busy"].includes(r))return;   // in, or wrong password / kicked
    if(canReopen){
      const r2=await enterTable(c,true,undefined,g,true,spec);
      if(mode||r2==="ok")return;
    }
    await new Promise(res=>setTimeout(res,700+Math.random()*900));
  }
  if(!mode)lbl("하던 테이블에 다시 들어가지 못했어요. 코드를 확인하고 다시 입장해 주세요.");
}
// The relay (host) vanished: keep our copy of everything, rejoin the code or take it over.
async function onLost(err){
  if(mode!=="online"||rejoining)return;
  if(err&&err.code==="kicked"){kickedOut();return}
  rejoining=true;T=null;peers=peers.filter(p=>p.sameTab);seenCids=null;diag("lost",err&&err.code||"?");
  toast("연결이 끊겼어요. 다시 연결하는 중…");render();
  const c=code,until=Date.now()+90000;
  while(mode==="online"&&code===c&&Date.now()<until){
    try{const t=await openTable(c,false,tablePw,6000);if(mode!=="online"||code!==c){t.leave();break}attach(t);rejoining=false;diag("rejoined");toast("다시 연결됐어요.");return}
    catch(e){if(e&&e.code==="kicked"){rejoining=false;kickedOut();return}}
    await new Promise(r=>setTimeout(r,400+Math.random()*1200));
    if(mode!=="online"||code!==c)break;
    if(!G)continue;
    try{const t=await openTable(c,true,tablePw);if(mode!=="online"||code!==c){t.leave();break}attach(t);rejoining=false;diag("tookover",G&&[G.gid,G.v]);toast("테이블을 이어받았어요.");return}catch(e){}
    await new Promise(r=>setTimeout(r,700+Math.random()*900));
  }
  rejoining=false;
  if(mode==="online"&&code===c){toast("다시 연결하지 못했어요. 같은 코드로 다시 입장해 주세요.");leave()}
}
function onPeers(ch){
  peers=ch.peers.slice();
  // my account came into this table from another browser/phone after me: that one carries on, I step out
  if(myJt&&/^u[0-9a-f]{32}$/.test(myCid)&&peers.some(p=>!p.sameTab&&p.presence&&p.presence.cid===myCid&&typeof p.presence.jt==="number"&&p.presence.jt>myJt)){
    diag("handover");leave();const m="같은 계정으로 다른 기기(브라우저)에서 이 방에 들어와서, 이 화면은 방에서 나왔어요.";$("homeMsg").textContent=m;toast(m);return;
  }
  const mine=peers.find(p=>p.sameTab);if(mine)mePeer=mine.peer;
  let adopted=false;
  for(const p of peers){
    const pr=p.presence||{};
    if(pr.game&&validG(pr.game))seenV=Math.max(seenV,+pr.game.v||0);
    if(typeof pr.gv==="number"&&pr.gv>0&&pr.gv<1e9)seenV=Math.max(seenV,pr.gv);   // the version each one holds now
    if(pr.game&&validG(pr.game)&&better(pr.game,G)){if(G&&pr.game.gid!==G.gid){const sw=G.phase==="play"&&pr.game.phase==="play";diag(sw?"gidswap":"newgame",{from:[G.gid,G.phase,G.v,G.w],to:[pr.game.gid,pr.game.phase,pr.game.v,pr.game.w],by:peerCid(p)});if(sw){setTimeout(()=>diagSend("gidswap"),1500);const q=pr.game.gid;setTimeout(()=>{if(T)T.presence({dq:q}).catch(()=>{})},300)}}G=pr.game;adopted=true}
    if(pr.dq&&!p.sameTab&&G&&pr.dq===G.gid&&G.w===mePeer)diagSend("gidswap-src");
  }
  if(adopted)restoreBoards();
  adoptSeat();   // (my board is picked up right after, by syncMyBoard)
  if(adopted&&T)T.presence({gv:G.v}).catch(()=>{});
  if(adopted&&T&&(G.phase!=="play"||!presentCids().has(ownerCid())))T.presence({game:G}).catch(()=>{});
  chatIngest();peopleSfx();
  if(typeof afterPeers==="function")afterPeers();
  if(creating&&!G&&mePeer){creating=false;commitG(Object.assign({phase:"lobby",players:[{cid:myCid,name:myName,ready:true}],banned:[]},newRoom));return}
  if(G)creating=false;
  const banned=new Set(G&&G.banned||[]);
  if(banned.has(myCid)){kickedOut();return}
  // whoever relays the table also shuts the door on removed players
  if(T&&T.isHost)for(const p of peers)if(!p.sameTab&&banned.has(peerCid(p)))T.drop(p.peer);
  hostDuties();
  engIngest();
  render();
}
function hostDuties(){
  if(mode!=="online"||!G||dutyCid()!==myCid)return;
  banSweep();
  checkOwnerAway();
  if(G.phase==="play"){engGuard();return}
  if(G.phase!=="lobby")return;
  const pr=presentCids(),own=ownerCid();const list=[];
  const readyOf=c=>c===own?true:c===myCid?myReady:!!(peerByCid(c)?.presence?.ready===true);
  const watching=c=>c!==own&&isSpec(c);
  for(const p of G.players){
    if(botSeat(p.cid)){list.push({cid:p.cid,name:p.name,ready:true,bot:true,lv:BOT_LV[p.lv]?p.lv:"normal"});continue}
    if(pr.has(p.cid)){if(!watching(p.cid))list.push({cid:p.cid,name:p.cid===myCid?myName:peerName(peerByCid(p.cid)),ready:readyOf(p.cid)})}
    else if(p.cid===own)list.push({cid:p.cid,name:p.name,ready:true});   // keep the 방장's seat while they're briefly away
  }
  for(const p of peers){
    if(list.length>=MAXP)break;
    const c=peerCid(p);if(!c||list.some(x=>x.cid===c)||(G.banned||[]).includes(c)||watching(c))continue;
    if(!p.presence||typeof p.presence.name!=="string")continue;
    list.push({cid:c,name:peerName(p),ready:p.presence.ready===true});
  }
  if(JSON.stringify(list)!==JSON.stringify(G.players)){const ng=clone(G);ng.players=list;commitG(ng)}
}
// The 방장 stays 방장 through short drops. Only after a minute away does it pass, to whoever is
// doing upkeep (the first player still here).
let ownerGoneAt=0;
function checkOwnerAway(){
  const own=ownerCid();
  if(!own||own===myCid||presentCids().has(own)){ownerGoneAt=0;return}
  if(!ownerGoneAt){ownerGoneAt=Date.now();return}
  if(Date.now()-ownerGoneAt<(G.phase==="play"?30000:60000))return;
  ownerGoneAt=0;
  const name=(G.players.find(p=>p.cid===own)||{}).name||"방장";
  commitG(Object.assign(clone(G),{owner:myCid}));
  toast(`${name}님이 1분 넘게 자리를 비워서 내가 방장이 됐어요.`);
}
setInterval(()=>{if(mode==="online"&&G&&dutyCid()===myCid)checkOwnerAway()},5000);
// 방장 hands the role to someone who is here now
function giveOwner(cid){
  if(mode!=="online"||!G||!isOwner()||cid===myCid||!presentCids().has(cid))return;
  const p=G.players.find(x=>x.cid===cid);if(!p)return;
  if(!confirm(`"${p.name}"님에게 방장을 넘길까요?`))return;
  commitG(Object.assign(clone(G),{owner:cid}));toast(`${p.name}님이 방장이 됐어요.`);
}
// Leaving on purpose: pass 방장 to someone still here first, then go (give the message a moment to send).
function leaveTable(){
  if(mode==="online"&&G&&T&&seated()){
    const pr=presentCids();const next=G.players.find(p=>p.cid!==myCid&&pr.has(p.cid));
    if(next&&isOwner()){commitG(Object.assign(clone(G),{owner:next.cid}));setTimeout(leave,400);return}
    // I am the last player here: close the room so the spectators aren't left in an empty one
    if(!next&&roomPeople().specs.length){commitG(Object.assign(clone(G),{closed:true}));setTimeout(leave,400);return}
  }
  leave();
}
// A room with only spectators left is closed: at once when the last player leaves on purpose
// (G.closed), or after a minute with no player connected (they may be refreshing until then).
let noPlayersSince=0;
function closeCheck(){
  if(mode!=="online"||!G||seated()){noPlayersSince=0;return}
  const pr=presentCids(),anyPlayer=G.players.some(p=>pr.has(p.cid));
  if(anyPlayer&&!G.closed){noPlayersSince=0;return}
  if(!G.closed){if(!noPlayersSince){noPlayersSince=Date.now();return}if(Date.now()-noPlayersSince<60000)return}
  noPlayersSince=0;leave();
  $("homeMsg").textContent="플레이어가 모두 나가서 방이 해산됐어요.";toast("플레이어가 모두 나가서 방이 해산됐어요.");
}
setInterval(closeCheck,5000);
// Mid-game arrivals get a seat and a fresh board; they play their own 12 rounds from round 1.
// Seats of players who dropped are kept so they can come back.
function seatLateJoiners(){
  const banned=G.banned||[];const add=[];
  for(const p of peers){
    if(G.players.length+add.length>=MAXP)break;
    const c=peerCid(p);
    if(!c||G.players.some(x=>x.cid===c)||add.some(x=>x.cid===c)||banned.includes(c)||isSpec(c))continue;
    if(!p.presence||typeof p.presence.name!=="string")continue;
    add.push({cid:c,name:peerName(p)});
  }
  if(!add.length)return;
  const ng=clone(G);ng.players=ng.players.concat(add);commitG(ng);
  toast(add.map(x=>x.name).join(", ")+"님이 중간에 들어왔어요.");
}
// 방장 only: remove a player or spectator and keep them out of this room
function kick(cid){
  if(mode!=="online"||!G||G.phase==="over"||!isOwner()||cid===myCid)return;
  const p=G.players.find(x=>x.cid===cid),sp=!p&&peerByCid(cid);if(!p&&!sp)return;
  const name=p?p.name:peerName(sp);
  if(!confirm(`"${name}"님을 이 방에서 내보낼까요? 다시 들어올 수 없어요.`))return;
  const ng=clone(G);ng.players=ng.players.filter(x=>x.cid!==cid);ng.banned=[...(G.banned||[]),cid].slice(-50);
  if(!ng.players.length)return;
  commitG(ng);toast(`${name}님을 내보냈어요.`);
  if(p&&G.phase==="play")engRemove(cid);
}
// switch between watching and playing (watching only from the waiting room; the 방장 always plays)
function setSpec(on){
  if(mode!=="online"||!G||on===mySpec)return;
  if(on&&(isOwner()||G.phase!=="lobby"))return;
  if(!on){
    if(!seated()&&G.players.length>=MAXP){toast("자리가 가득 찼어요.");return}
    if(G.phase!=="lobby"){toast("게임 중에는 참가할 수 없어요. 다음 판부터 함께해요.");return}
  }
  mySpec=on;myReady=false;store.set("oc-spec-"+code,on?"1":"");
  if(T)T.presence({spec:on,ready:false}).catch(()=>{});
  toast(on?"관전으로 바꿨어요. 채팅은 계속 할 수 있어요.":"참가할게요. 자리에 앉는 중…");
  render();
}
function kickedOut(){
  const title=G&&G.title;
  leave();
  $("homeMsg").textContent=`방장이 ${title?"「"+title+"」":"이 방"}에서 내보냈어요.`;
}
function setPublic(pub){
  if(mode!=="online"||!G||!isOwner())return;
  commitG(Object.assign(clone(G),{pub}));
  toast(pub?"공개방으로 바꿨어요. 목록에서 바로 들어올 수 있어요.":"비공개방으로 바꿨어요. 목록에는 '비공개'로 보이고, 코드나 링크로만 들어올 수 있어요.");
}
function leave(){
  stopBot();chatClear();rejoining=false;tablePw="";$("suitPick").hidden=true;
  store.set("oc-last-"+myCid,"");store.set("oc-ai","");   // I left on purpose: a refresh shouldn't pull me back in
  if(T){T.leave().catch(()=>{});T=null}
  if(code)store.set("oc-spec-"+code,"");$("people").hidden=true;
  mode=null;G=null;code=null;mePeer=null;peers=[];mySpec=false;ENG=null;myHand=[];myHandGid=0;sel=null;pendingAct=null;
  try{history.replaceState(null,"",location.pathname+location.search)}catch(e){}
  render();
  if(cidLater)acctCidSync();
}

/* ---------- cards and rules ----------
   54 cards: 4 suits x A..K, plus a black joker (JB) and a colour joker (JC).
   A card is a short string: suit letter + rank ("S10", "HA", "DK") or "JB" / "JC".
   With 5 or more players two decks are used; the second copy of a card ends in "*" ("SA*"),
   so every card is still unique. The rules only look at the card without the "*". */
const SUITS=["S","H","D","C"],RANKS=["A","2","3","4","5","6","7","8","9","10","J","Q","K"];
const SUIT_CH={S:"♠",H:"♥",D:"♦",C:"♣"},SUIT_NAME={S:"스페이드",H:"하트",D:"다이아",C:"클로버"};
const cBase=c=>typeof c==="string"&&c.endsWith("*")?c.slice(0,-1):c;
const isJoker=c=>{const b=cBase(c);return b==="JB"||b==="JC"};
const cSuit=c=>isJoker(c)?null:c[0];
const cRank=c=>isJoker(c)?"JK":cBase(c).slice(1);
const validCard=c=>{if(typeof c!=="string"||c.length>5)return false;const b=cBase(c);return b==="JB"||b==="JC"||(SUITS.includes(b[0])&&RANKS.includes(b.slice(1)))};
// how many cards an attack card makes the next player take
function power(c){c=cBase(c);if(c==="JC")return 7;if(c==="JB")return 5;if(c==="SA")return 5;const r=cRank(c);return r==="A"?3:r==="2"?2:0}
const isAttack=c=>power(c)>0;
function cardName(c){c=cBase(c);if(c==="JC")return"컬러 조커";if(c==="JB")return"흑백 조커";return SUIT_CH[cSuit(c)]+cRank(c)}
// Korean particles after a card name, by how the last part is read (삼, 육, 칠, 팔, 십 end in a consonant)
const BAT={"3":1,"6":1,"7":2,"8":2,"10":1};   // 1 = consonant, 2 = ㄹ
const josa=(c,a,b)=>{const k=isJoker(c)?0:BAT[cRank(c)]||0;return k?a:b};
const eul=c=>cardName(c)+josa(c,"을","를");
const ro=c=>cardName(c)+(isJoker(c)?"로":BAT[cRank(c)]===1?"으로":"로");
function newDeck(decks){const d=[];for(let k=0;k<(decks||1);k++){const m=k?"*":"";for(const s of SUITS)for(const r of RANKS)d.push(s+r+m);d.push("JB"+m,"JC"+m)}return shuffle(d)}
const decksFor=n=>n>=5?2:1;
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const DEAL={2:7,3:6,4:5,5:6,6:6,7:5,8:5},BUST=20,TAKE_MAX=20,CALL_PEN=2;
/* What may be played on the table now (st: {top, suit, atk}).
   Under attack: a stronger-or-equal attack card that answers it, or a 3 of the same suit on a 2.
     on a 2: any 2, the A of the same suit, or a joker · on an A: any A or a joker
     on the ♠A: a joker only · on a joker: a joker at least as strong (colour beats black)
   Otherwise: same suit (or the suit named with a 7), same rank, or a joker. After a joker, anything. */
function canCounter(top,c){
  if(isJoker(c))return power(c)>=power(top);
  if(isJoker(top)||cBase(top)==="SA")return false;
  const tr=cRank(top),r=cRank(c);
  if(tr==="2")return r==="2"||(r==="A"&&cSuit(c)===cSuit(top));
  if(tr==="A")return r==="A";
  return false;
}
const isBlock=(top,c)=>!isJoker(top)&&cRank(top)==="2"&&cRank(c)==="3"&&cSuit(c)===cSuit(top);
function canPlay(st,c){
  if(!st||!st.top)return false;
  if(st.atk>0)return canCounter(st.top,c)||isBlock(st.top,c);
  if(isJoker(c)||isJoker(st.top))return true;
  const want=st.suit||cSuit(st.top);
  return cSuit(c)===want||cRank(c)===cRank(st.top);
}
const legalOf=(st,hand)=>hand.filter(c=>canPlay(st,c));
const SORT_S={S:0,H:1,D:2,C:3};
/* Why a card cannot be played now, in plain words (display only: says what canPlay already decided). */
function whyNot(st,c){
  if(!st||!st.top||canPlay(st,c))return"";
  const top=st.top;
  if(st.atk>0){
    if(cBase(top)==="JC")return"컬러 조커 공격은 컬러 조커로만 받아칠 수 있어요.";
    if(cBase(top)==="JB")return"흑백 조커 공격은 조커로만 받아칠 수 있어요.";
    if(cBase(top)==="SA")return"♠A 공격은 조커로만 받아칠 수 있어요.";
    if(cRank(top)==="2")return"2 공격은 다른 2, 같은 무늬 A, 조커로 받아치거나 같은 무늬 3으로 막을 수 있어요.";
    return"A 공격은 다른 A나 조커로만 받아칠 수 있어요.";
  }
  const want=st.suit||cSuit(top);
  if(st.suit&&st.suit!==cSuit(top))return`7로 무늬가 ${SUIT_NAME[want]}(${SUIT_CH[want]})로 바뀌었어요. ${SUIT_NAME[want]} 무늬나 숫자 ${cRank(top)} 카드, 조커만 낼 수 있어요.`;
  return`무늬(${SUIT_CH[want]} ${SUIT_NAME[want]})나 숫자(${cRank(top)})가 같아야 낼 수 있어요. 조커는 언제나 낼 수 있어요.`;
}
/* How my hand is laid out (display only; the order of the hand means nothing to the game):
   suit = by suit then number · rank = by number then suit · ok = cards I can play now first */
const SORT_MODES=["suit","rank","ok"],SORT_LABEL={suit:"무늬순",rank:"숫자순",ok:"낼 카드 먼저"};
function sortHandBy(h,m,st){
  const a=sortHand(h);
  if(m==="rank")return a.sort((x,y)=>{const jx=isJoker(x),jy=isJoker(y);if(jx||jy)return jx-jy;return RANKS.indexOf(cRank(x))-RANKS.indexOf(cRank(y))||SORT_S[x[0]]-SORT_S[y[0]]});
  if(m==="ok"&&st){const ok=new Set(legalOf(st,a));return a.filter(c=>ok.has(c)).concat(a.filter(c=>!ok.has(c)))}
  return a;
}
function sortHand(h){return h.slice().sort((a,b)=>{const ja=isJoker(a),jb=isJoker(b);if(ja||jb)return ja-jb||a.localeCompare(b);return SORT_S[a[0]]-SORT_S[b[0]]||RANKS.indexOf(cRank(a))-RANKS.indexOf(cRank(b))})}

/* ---------- the game itself (runs only on the 방장's page, or locally against bots) ----------
   ENG holds everything, including every hand. The table everyone sees (G.st) is built from it,
   with only the number of cards each player holds; each player is sent their own hand privately. */
let ENG=null;
function engNew(gid,players){
  const decks=decksFor(players.length),order=shuffle(players.map(p=>p.cid)),deck=newDeck(decks),hands={},stats={};
  const n=DEAL[order.length]||5;
  for(const c of order){hands[c]=deck.splice(0,n);stats[c]={drew:0,maxHand:n,counters:0,sevens:0,kRun:0,feats:new Set()}}
  // the first face-up card is never a joker
  let i=deck.findIndex(c=>!isJoker(c));const top=deck.splice(i,1)[0];
  ENG={gid,seq:1,decks,deck,disc:[top],hands,order,names:Object.fromEntries(players.map(p=>[p.cid,p.name])),turn:Math.floor(Math.random()*order.length),dir:1,
    atk:0,chain:[],suit:null,called:{},out:{},outN:0,watch:null,stats,lastAct:{},log:[],ev:{n:1,k:"start",text:"카드를 나눠 줬어요."},
    turnAt:Date.now(),over:false,lastWho:null};
  engSetWatch();
  return ENG;
}
const engActive=()=>ENG.order.filter(c=>!ENG.out[c]);
const engCur=()=>ENG.order[ENG.turn];
const engTop=()=>ENG.disc[ENG.disc.length-1];
const engSt=()=>({top:engTop(),suit:ENG.suit,atk:ENG.atk});
function engDraw(cid,n){
  const h=ENG.hands[cid];let got=0;
  for(let i=0;i<n;i++){
    if(!ENG.deck.length){const top=ENG.disc.pop();ENG.deck=shuffle(ENG.disc);ENG.disc=[top];if(ENG.deck.length)engEv("shuffle","남은 카드가 없어서 버린 카드를 다시 섞었어요.",null,true)}
    if(!ENG.deck.length)break;
    h.push(ENG.deck.pop());got++;
  }
  const s=ENG.stats[cid];s.drew+=got;s.maxHand=Math.max(s.maxHand,h.length);
  if(h.length!==1)ENG.called[cid]=false;
  return got;
}
function engStep(k){   // move the turn k active seats along (0 = same player again)
  const n=ENG.order.length;let i=ENG.turn;
  for(let m=0;m<k;){i=(i+ENG.dir+n)%n;if(!ENG.out[ENG.order[i]])m++}
  if(ENG.out[ENG.order[i]]){for(let t=0;t<n;t++){i=(i+ENG.dir+n)%n;if(!ENG.out[ENG.order[i]])break}}
  ENG.turn=i;ENG.turnAt=Date.now();
}
function engEv(k,text,who,quiet){
  ENG.ev={n:(ENG.ev?ENG.ev.n:0)+1,k,text,who:who||null};
  if(!quiet||k==="shuffle"){ENG.log.push(text);if(ENG.log.length>6)ENG.log.shift()}
}
// a player down to two cards who can play: anyone may now catch them before they call
function engSetWatch(){
  const c=engCur(),h=ENG.hands[c];
  ENG.watch=!ENG.over&&h&&h.length===2&&!ENG.called[c]&&legalOf(engSt(),h).length?{cid:c,at:Date.now()}:null;
}
function engBust(cid){
  ENG.out[cid]=++ENG.outN;
  const h=ENG.hands[cid];ENG.deck=shuffle(ENG.deck.concat(h));ENG.hands[cid]=[];
  engEv("bust",`${ENG.names[cid]}님이 카드가 ${BUST}장 이상이 돼서 파산했어요.`,cid);
}
function engFinish(winner,how){
  ENG.over=true;ENG.watch=null;ENG.winner=winner;
  const st=ENG.stats[winner],last=ENG.lastCard;
  if(how==="out"){
    if(last&&isJoker(last))st.feats.add("oc_joker_end");
    if(st.maxHand>=15)st.feats.add("oc_comeback");
    if(st.drew===0)st.feats.add("oc_clean");
    if(st.maxHand>=18)st.feats.add("oc_comeback18");
    if((st.tn||99)<=5)st.feats.add("oc_quick");   // out within five of my own turns
  }
  engEv("win",how==="out"?`${ENG.names[winner]}님이 카드를 모두 냈어요!`:`${ENG.names[winner]}님만 남아서 이겼어요!`,winner);
}
function engAfterDraw(cid){
  if(ENG.hands[cid].length>=BUST){engBust(cid);const act=engActive();if(act.length===1){engFinish(act[0],"last");return true}}
  return false;
}
/* Catching: the first press doesn't win at once. The 방장 waits a moment (CATCH_GRACE) for presses that
   are still on their way over the network, then the one with the quickest reaction on its own screen wins.
   Without this the 방장's own phone (no network trip) always beat a slower phone, e.g. an iPhone on a relay. */
const CATCH_GRACE=700;let engPendT=0;
function engCatchDue(){
  const P=ENG&&ENG.pend;if(ENG)ENG.pend=null;if(!P||ENG.over)return false;
  const w=ENG.watch,t=P.t;
  if(!w||w.at!==P.at||w.cid!==t||ENG.called[t]||!ENG.hands[t]||ENG.hands[t].length!==2||ENG.out[P.cid])return false;
  engDraw(t,CALL_PEN);ENG.watch=null;ENG.stats[P.cid].feats.add("oc_catch");
  engEv("catch",`${ENG.names[P.cid]}님이 먼저 "라스트 카드!" ${ENG.names[t]}님이 ${CALL_PEN}장을 먹었어요.`,P.cid);
  if(engAfterDraw(t))return true;
  if(engCur()===t&&ENG.out[t])engStep(1);
  engSetWatch();return true;
}
/* One action by one player. Returns an error text, or "" when done. */
function engAct(cid,a){
  if(!ENG||ENG.over)return"게임이 끝났어요.";
  const hand=ENG.hands[cid];if(!hand||ENG.out[cid])return"참가하지 않은 사람이에요.";
  const st=ENG.stats[cid],me=ENG.names[cid];
  if(a.k==="catch"){   // someone else spotted a player about to go down to one card without calling
    const w=ENG.watch,t=a.t;
    if(!w||w.cid!==t||t===cid||ENG.called[t]||ENG.hands[t].length!==2||Date.now()-w.at<500)return"";
    const r=Math.max(600,typeof a.r==="number"?a.r:Date.now()-w.at),P=ENG.pend;
    if(P&&P.at===w.at&&engPendT){if(r<P.r){P.cid=cid;P.r=r}return""}
    ENG.pend={t,at:w.at,cid,r};clearTimeout(engPendT);
    engPendT=setTimeout(()=>{engPendT=0;if(engCatchDue())engPublish();if(typeof render==="function")render()},CATCH_GRACE);
    return"";
  }
  if(engCur()!==cid)return"내 차례가 아니에요.";
  if(a.k==="call"){
    if(hand.length!==2||ENG.called[cid])return"";
    const P=ENG.pend,w=ENG.watch;
    if(P&&engPendT&&w&&P.at===w.at&&P.t===cid){   // someone already pressed to catch me: whoever was quicker on their own screen wins
      const r=typeof a.r==="number"?a.r:Date.now()-w.at;
      if(r>P.r){clearTimeout(engPendT);engPendT=0;engCatchDue();engPublish();return""}
    }
    ENG.pend=null;clearTimeout(engPendT);engPendT=0;
    ENG.called[cid]=true;ENG.watch=null;engEv("call",`${me}: 라스트 카드!`,cid);engPublish();return"";
  }
  // I play or draw while someone's catch on me is still waiting: the catch counts first (I never called)
  if(ENG.pend&&engPendT&&ENG.pend.t===cid){clearTimeout(engPendT);engPendT=0;engCatchDue()}
  // count my turns (a K or a Q that gives me another go stays the same turn)
  if(ENG.lastActor!==cid){st.tn=(st.tn||0)+1;ENG.lastActor=cid}
  if(a.k==="draw"){
    st.kRun=0;let ch=null;
    if(ENG.atk>0){
      const n=Math.min(ENG.atk,TAKE_MAX),got=engDraw(cid,n);ch=new Set(ENG.chain);ch.delete(cid);
      if(got>=10)for(const c of ch)if(ENG.stats[c])ENG.stats[c].feats.add("oc_attack10");
      if(got>=15)for(const c of ch)if(ENG.stats[c])ENG.stats[c].feats.add("oc_bomb15");
      ENG.atk=0;ENG.chain=[];
      engEv("take",`${me}님이 ${got}장을 먹었어요.`,cid);
    }else{engDraw(cid,1);engEv("draw",`${me}님이 한 장 뽑았어요.`,cid)}
    ENG.suit=ENG.suit;   // a named suit stays until someone plays on it
    const fin=engAfterDraw(cid);
    if(ch&&ENG.out[cid])for(const c of ch)if(ENG.stats[c])ENG.stats[c].feats.add("oc_finisher");   // my attack made them go bust
    if(fin){engPublish();return""}
    engStep(1);engSetWatch();engPublish();return"";
  }
  if(a.k!=="play")return"알 수 없는 동작이에요.";
  const c=a.c,i=hand.indexOf(c);
  if(i<0)return"가지고 있지 않은 카드예요.";
  const tab=engSt();if(!canPlay(tab,c))return"지금은 낼 수 없는 카드예요.";
  if(cRank(c)==="7"&&!SUITS.includes(a.s))return"바꿀 무늬를 골라 주세요.";
  const wasAtk=ENG.atk>0,hadTwo=hand.length===2,called=!!ENG.called[cid];
  hand.splice(i,1);ENG.disc.push(c);ENG.lastCard=c;ENG.lastWho=cid;ENG.watch=null;ENG.suit=null;
  let text=`${me}님이 ${eul(c)} 냈어요.`;
  // effects
  let step=1;
  if(wasAtk&&isBlock(tab.top,c)){ENG.atk=0;ENG.chain=[];st.feats.add("oc_block");text=`${me}님이 ${ro(c)} 공격을 막았어요!`}
  else if(isAttack(c)){
    if(wasAtk){st.counters++;if(st.counters>=3)st.feats.add("oc_counter3")}
    ENG.atk+=power(c);ENG.chain.push(cid);
    text=wasAtk?`${me}님이 ${ro(c)} 받아쳤어요! 다음 사람은 ${ENG.atk}장`:`${me}님이 ${cardName(c)} 공격! 다음 사람은 ${ENG.atk}장`;
  }else{
    const r=cRank(c),active=engActive().length;
    if(r==="7"){ENG.suit=a.s;st.sevens++;if(st.sevens>=5)st.feats.add("oc_seven5");text=`${me}님이 7을 내고 무늬를 ${SUIT_CH[a.s]} ${SUIT_NAME[a.s]}로 바꿨어요.`}
    else if(r==="J"){step=2;text=`${me}님이 J! 다음 사람을 건너뛰어요.`}
    else if(r==="Q"){ENG.dir=-ENG.dir;if(active===2)step=0;text=`${me}님이 Q! 순서가 거꾸로 바뀌었어요.`}
    else if(r==="K"){step=0;text=`${me}님이 K! 한 번 더 내요.`}
  }
  if(cRank(c)==="K"){st.kRun++;if(st.kRun>=3)st.feats.add("oc_king3")}else st.kRun=0;
  if(!hand.length){engEv("play",text,cid);engFinish(cid,"out");engPublish();return""}
  // two cards, played one without calling first: take the penalty
  if(hadTwo&&hand.length===1&&!called){
    engEv("play",text,cid);engDraw(cid,CALL_PEN);
    engEv("nocall",`${me}님이 라스트 카드를 외치지 않아서 ${CALL_PEN}장을 먹었어요.`,cid);
    if(engAfterDraw(cid)){engPublish();return""}
  }else engEv("play",text,cid);
  engStep(step);engSetWatch();engPublish();return"";
}
// The table as everyone sees it (no hands)
function engPublic(){
  const counts={},called={},out={};
  for(const c of ENG.order){counts[c]=ENG.hands[c].length;if(ENG.called[c]&&ENG.hands[c].length<=2)called[c]=true;if(ENG.out[c])out[c]=ENG.out[c]}
  return{seq:ENG.seq,decks:ENG.decks||1,order:ENG.order.slice(),turn:engCur(),dir:ENG.dir,top:engTop(),under:ENG.disc.length>1?ENG.disc[ENG.disc.length-2]:null,suit:ENG.suit,atk:ENG.atk,
    counts,called,out,deckN:ENG.deck.length,watch:ENG.watch,ev:ENG.ev,lastWho:ENG.lastWho};   // the event log is kept on each page
}
function engFinal(){
  const rest=ENG.order.filter(c=>c!==ENG.winner);
  const alive=rest.filter(c=>!ENG.out[c]).sort((a,b)=>ENG.hands[a].length-ENG.hands[b].length);
  const bust=rest.filter(c=>ENG.out[c]).sort((a,b)=>ENG.out[b]-ENG.out[a]);
  const list=[ENG.winner,...alive,...bust];
  return list.map((c,i)=>({cid:c,name:ENG.names[c],rank:i+1,cards:ENG.hands[c].length,bust:!!ENG.out[c],feats:[...ENG.stats[c].feats]}));
}

/* ---------- playing: engine <-> network <-> screen ----------
   The 방장 (or this page, against bots) runs ENG. Everyone else sends what they want to do in
   their presence ({act:{gid,n,k,c,s,t}}, n always grows) and gets their own hand by direct message. */
const BOT_NAMES={easy:["토끼봇","거북봇","다람봇"],normal:["여우봇","너구리봇","수달봇"],hard:["호랑봇","독수리봇","상어봇"]};
const isBot=c=>typeof c==="string"&&/^bot[1-8]$/.test(c);
// bots move on the page that runs the game: always in a bot game, and in a room on the 방장's page
const botsRun=()=>mode==="ai"||(mode==="online"&&runsGame());
const lvOf=c=>mode==="ai"?botLevel:botLvOf(c);
let actLast=0,pendingAct=null,sel=null,botLevel="normal",botGen=0,botTimers=[];
let myHand=[],myHandGid=0,myHandSeq=0;
const sentHand=new Map();   // cid -> "peer|seq" last sent
function handNow(){return G&&G.phase!=="lobby"&&myHandGid===G.gid?myHand:[]}
function engPublish(){
  ENG.seq++;
  const ng={phase:ENG.over?"over":"play",gid:ENG.gid,players:G.players.map(p=>({cid:p.cid,name:p.name})),st:engPublic()};
  if(ENG.over)ng.final=engFinal().map(f=>{const u=f.cid===myCid?ACC.uid:mode==="online"?uidOf(f.cid):null;if(isUUID(u))f.uid=u;return f});
  if(ENG.hands[myCid]){myHand=ENG.hands[myCid].slice();myHandGid=ENG.gid;myHandSeq=ENG.seq}   // before drawing the table
  commitG(ng);sendHands();saveEng();
  if(mode==="ai")saveAi();
  if(botsRun())botKick();
}
function sendHands(){
  if(!ENG||!G||G.gid!==ENG.gid)return;
  for(const c of ENG.order){
    const cards=ENG.hands[c]||[];
    if(c===myCid){myHand=cards.slice();myHandGid=ENG.gid;myHandSeq=ENG.seq;keepHand();continue}
    if(mode!=="online"||!T||isBot(c))continue;
    const p=peerByCid(c);if(!p)continue;
    // someone with stand-in cards: wait (up to 8 s) for their real cards before sending anything,
    // or their device would keep the stand-ins as its own copy
    if(ENG.prov&&ENG.prov[c]){ENG.provSeen=ENG.provSeen||{};if(!ENG.provSeen[c])ENG.provSeen[c]=Date.now();if(Date.now()-ENG.provSeen[c]<8000)continue;delete ENG.prov[c]}
    const k=p.peer+"|"+ENG.gid+"|"+cards.join();if(sentHand.get(c)===k)continue;sentHand.set(c,k);   // only when it changed
    T.dm(p.peer,{t:"hand",gid:ENG.gid,seq:ENG.seq,cards});
  }
}
let earlyHand=null;
function onDm(from,m){
  if(m&&m.t==="hand"&&G&&m.gid!==G.gid&&isInt(m.gid,1,2e9)){earlyHand={from,m,at:Date.now()};return}   // the table for it hasn't arrived yet
  if(!m||!G||m.gid!==G.gid)return;
  const p=peers.find(x=>x.peer===from),pc=p&&peerCid(p);if(!pc)return;
  // a new 방장 asks for my cards to carry the game on; I answer only the 방장
  // (it may ask before the change of 방장 reaches me: then its own newer table says it is the 방장)
  if(m.t==="handreq"){const pg=p.presence&&p.presence.game,isNew=pc===ownerCid()||(pg&&pg.owner===pc&&pg.gid===G.gid&&validG(pg)&&better(pg,G));
    // right after a refresh my cards may not have arrived yet: answer with the copy kept on this device
    const mine=myHandGid===G.gid&&myHand.length?myHand:(savedHand(G.gid)||(myHandGid===G.gid?myHand:null));
    if(isNew&&mine&&T)T.dm(from,{t:"myhand",gid:G.gid,cards:mine.slice()});return}
  if(m.t==="handplease"){if(ownerCid()===myCid&&runsGame()&&ENG.hands[pc]){sentHand.delete(pc);sendHands()}return}
  if(m.t==="myhand"&&runsGame()&&ENG.prov&&ENG.prov[pc]){engRestoreHand(pc,m.cards);return}
  if(m.t==="myhand"){if(ownerCid()===myCid&&handPool.gid===m.gid&&Array.isArray(m.cards)&&m.cards.length<=60&&m.cards.every(validCard))handPool.set(pc,m.cards.slice());return}
  if(m.t!=="hand"||!isInt(m.seq,1,1e9)||!Array.isArray(m.cards)||m.cards.length>60||!m.cards.every(validCard))return;
  if(pc!==ownerCid())return;   // only the 방장 deals
  if(myHandGid===m.gid&&m.seq<myHandSeq)return;
  myHand=m.cards;myHandGid=m.gid;myHandSeq=m.seq;keepHand();render();
}
// keep the running game on the 방장's device so a refresh can carry on
function saveEng(){
  if(mode!=="online"||!ENG||!code)return;
  try{store.set("oc-eng-"+code,JSON.stringify(Object.assign({},ENG,{stats:Object.fromEntries(Object.entries(ENG.stats).map(([k,v])=>[k,Object.assign({},v,{feats:[...v.feats]})]))})))}catch(e){}
}
// bot games are kept on this device too, so a refresh carries on (cleared when leaving)
function saveAi(){
  if(mode!=="ai"||!ENG||!G)return;
  if(ENG.over){store.set("oc-ai","");return}
  try{store.set("oc-ai",JSON.stringify({at:Date.now(),botLevel,G,eng:Object.assign({},ENG,{stats:Object.fromEntries(Object.entries(ENG.stats).map(([k,v])=>[k,Object.assign({},v,{feats:[...v.feats]})]))})}))}catch(e){}
}
function restoreAi(){
  let d=null;try{d=JSON.parse(store.get("oc-ai")||"null")}catch(e){}
  if(!d||!d.eng||!d.G||Date.now()-d.at>6*3600e3||!d.eng.hands||!d.eng.hands[myCid]){store.set("oc-ai","");return false}
  for(const k in d.eng.stats)d.eng.stats[k].feats=new Set(d.eng.stats[k].feats||[]);
  stopBot();mode="ai";botLevel=BOTLV[d.botLevel]?d.botLevel:"normal";ENG=d.eng;ENG.turnAt=Date.now();G=d.G;overDismissed=null;sel=null;
  myHand=ENG.hands[myCid].slice();myHandGid=ENG.gid;myHandSeq=ENG.seq;
  render();botKick();toast("하던 봇전을 이어서 해요.");return true;
}
// the 방장 removed a player during a game: their cards go back into the deck and they finish last
function engRemove(cid){
  if(!runsGame()||ENG.over||!ENG.hands[cid]||ENG.out[cid])return;
  const wasTurn=engCur()===cid;engBust(cid);
  ENG.ev.text=`${ENG.names[cid]}님이 내보내져서 게임에서 빠졌어요.`;ENG.log[ENG.log.length-1]=ENG.ev.text;
  const act=engActive();if(act.length===1)engFinish(act[0],"last");
  else{if(wasTurn)engStep(1);engSetWatch()}
  engPublish();
}
function loadEng(gid){
  try{const e=JSON.parse(store.get("oc-eng-"+code)||"null");if(!e||e.gid!==gid||!e.hands||(G&&G.st&&e.seq<G.st.seq))return false;
    for(const k in e.stats)e.stats[k].feats=new Set(e.stats[k].feats||[]);ENG=e;return true}catch(e){return false}
}
// The page running the game sees the table holding an older state than its own (e.g. it was refreshed
// and its first update went out before it heard the others, so they ignored it): send the current one
// again. Without this every page waited on a different player's turn and the game froze.
let reassertAt=0;
function afterPeers(){
  if(!runsGame()||mode!=="online"||!G.st||typeof G.st.seq!=="number")return;
  if((G.st.seq<ENG.seq||seenV>G.v)&&Date.now()-reassertAt>1500){reassertAt=Date.now();diag("reassert",[G.st.seq,ENG.seq,G.v]);engPublish()}
}
const runsGame=()=>!!G&&G.phase==="play"&&!!ENG&&ENG.gid===G.gid&&(mode==="ai"||ownerCid()===myCid);
// what I do: run it myself if my page runs the game, else ask the 방장
function act(a){
  if(!G||G.phase!=="play")return;
  if(runsGame()){const e=engAct(myCid,a);if(e)toast(e);sel=null;render();return}
  if(mode!=="online"||!T)return;
  actLast=Math.max(actLast+1,Date.now());
  pendingAct={n:actLast,seq:G.st.seq,at:Date.now()};
  T.presence({act:Object.assign({gid:G.gid,n:actLast},a)}).catch(()=>{});
  sel=null;render();
}
// the 방장 picks up everyone's requests
/* My own cards are kept on this device too (per table). If the 방장 changes while I'm away (e.g.
   everyone refreshed after an update), the new 방장 only has stand-in cards for me; when I'm back I
   send these and get my real cards again. */
function keepHand(){if(mode==="online"&&code&&myHandGid)store.set("oc-hand-"+code,JSON.stringify({gid:myHandGid,cards:myHand}))}
function savedHand(gid){try{const h=JSON.parse(store.get("oc-hand-"+code)||"null");return h&&h.gid===gid&&Array.isArray(h.cards)&&h.cards.every(validCard)?h.cards:null}catch(e){return null}}
// the 방장: someone who only had stand-in cards is back with their real ones
function engRestoreHand(c,cards){
  const cur=ENG.hands[c]||[];delete ENG.prov[c];
  if(!Array.isArray(cards)||cards.length!==cur.length||!cards.every(validCard)||new Set(cards).size!==cards.length)return;
  // the real cards may sit in the draw pile, in my stand-ins, or in another absent player's stand-ins
  const take=new Set(cards),others=Object.keys(ENG.prov||{}).filter(q=>q!==c);
  const holder=x=>ENG.deck.includes(x)||cur.includes(x)?"":others.find(q=>(ENG.hands[q]||[]).includes(x));
  if(cards.some(x=>holder(x)===undefined))return;   // some were played or drawn by someone here meanwhile: keep the stand-ins
  let spare=ENG.deck.concat(cur).filter(x=>!take.has(x));
  for(const q of others){const h=ENG.hands[q];for(let i=0;i<h.length;i++)if(take.has(h[i])){if(!spare.length)return;h[i]=spare.splice(Math.floor(Math.random()*spare.length),1)[0]}}
  ENG.deck=shuffle(spare);
  ENG.hands[c]=cards.slice();ENG.stats[c]&&(ENG.stats[c].maxHand=Math.max(ENG.stats[c].maxHand,cards.length));
  engPublish();
}
function askProv(){
  if(mode!=="online"||!runsGame()||!ENG.prov||!T)return;
  ENG.provAsk=ENG.provAsk||{};
  for(const c in ENG.prov){const p=peerByCid(c);if(!p||Date.now()-(ENG.provAsk[c]||0)<2000)continue;ENG.provAsk[c]=Date.now();T.dm(p.peer,{t:"handreq",gid:ENG.gid})}
  sendHands();   // gives up waiting after 8 s
}
setInterval(askProv,1000);
function engIngest(){
  if(mode!=="online"||!runsGame())return;
  for(const p of peers){
    if(p.sameTab)continue;
    const c=peerCid(p),a=p.presence&&p.presence.act;
    if(!c||!a||typeof a!=="object"||a.gid!==ENG.gid||!isInt(a.n,1,1e15)||a.n<=(ENG.lastAct[c]||0))continue;
    ENG.lastAct[c]=a.n;
    if(!["play","draw","call","catch"].includes(a.k))continue;
    if(a.k==="play"&&!validCard(a.c))continue;
    engAct(c,{k:a.k,c:a.c,s:SUITS.includes(a.s)?a.s:undefined,t:typeof a.t==="string"?a.t:undefined,r:isInt(a.r,0,600000)?a.r:undefined});
  }
  sendHands();
}
// start a game (방장 online, or against bots)
function startGame(players){
  const gid=rid();
  engNew(gid,players);
  sentHand.clear();
  G=Object.assign({v:0},G,{players:players.map(p=>isBot(p.cid)&&p.lv?{cid:p.cid,name:p.name,bot:true,lv:p.lv}:{cid:p.cid,name:p.name})});
  engPublish();
}
// A player who dropped is waited for: the others play on until it's that player's turn, then wait.


/* ---------- bots ---------- */
function stopBot(){botGen++;for(const t of botTimers)clearTimeout(t);botTimers=[]}
function botWait(ms,fn){const g=botGen;botTimers.push(setTimeout(()=>{if(g===botGen&&botsRun()&&ENG&&!ENG.over)fn()},ms))}
// call: how long a bot takes to say "라스트 카드" (you can catch it before that); catchAt: how long it
// gives you before catching you. Both sides get about the same time.
const BOTLV={easy:{think:[1300,1900],call:[2800,3600],forget:.3,catchAt:3600},normal:{think:[900,1400],call:[2000,2600],forget:.08,catchAt:2300},hard:{think:[650,1050],call:[1500,1900],forget:0,catchAt:1600}};
const rnd=([a,b])=>a+Math.random()*(b-a);
function botKick(){
  stopBot();
  if(!botsRun()||!ENG||ENG.over)return;
  const cur=engCur(),seq=ENG.seq,L=BOTLV[lvOf(cur)]||BOTLV.normal;
  // a person is about to go down to one card without calling: the sharpest bot still in may catch them
  const w=ENG.watch;
  if(w&&!isBot(w.cid)){const bs=ENG.order.filter(c=>isBot(c)&&!ENG.out[c]).sort((a,b)=>(BOTLV[lvOf(a)]||BOTLV.normal).catchAt-(BOTLV[lvOf(b)]||BOTLV.normal).catchAt);
    const b=bs[0];if(b){const t=w.cid,at=w.at;botWait((BOTLV[lvOf(b)]||BOTLV.normal).catchAt+Math.random()*700,()=>{if(ENG.watch&&ENG.watch.cid===t&&ENG.watch.at===at){engAct(b,{k:"catch",t});render()}})}}
  if(!isBot(cur))return;
  const h=ENG.hands[cur];
  if(h.length===2&&!ENG.called[cur]&&legalOf(engSt(),h).length&&Math.random()>=L.forget){
    botWait(rnd(L.call),()=>{if(ENG.seq===seq&&engCur()===cur){engAct(cur,{k:"call"});render()}});return;
  }
  botWait(rnd(L.think),()=>{if(ENG.seq!==seq||engCur()!==cur)return;const a=botChoose(cur);engAct(cur,a);render()});
}
function botChoose(cid){
  const botLevel=lvOf(cid);   // this bot's own level
  const h=ENG.hands[cid],st=engSt(),legal=legalOf(st,h);
  if(!legal.length)return{k:"draw"};
  const suitPick=rest=>{const n={S:0,H:0,D:0,C:0};for(const c of rest)if(!isJoker(c))n[cSuit(c)]++;return SUITS.reduce((a,b)=>n[b]>n[a]?b:a,SUITS[Math.floor(Math.random()*4)])};
  const play=c=>({k:"play",c,s:cRank(c)==="7"?suitPick(h.filter(x=>x!==c)):undefined});
  if(botLevel==="easy"){
    if(st.atk>0&&Math.random()<.35)return{k:"draw"};
    return play(legal[Math.floor(Math.random()*legal.length)]);
  }
  if(st.atk>0){
    const blk=legal.find(c=>isBlock(st.top,c));if(blk)return play(blk);
    // answer with the weakest card that works; a hard bot takes a small hit rather than spend a joker
    const cs=legal.filter(c=>isAttack(c)).sort((a,b)=>power(a)-power(b));
    if(botLevel==="hard"&&st.atk<=2&&cs.length&&isJoker(cs[0])&&h.length<8)return{k:"draw"};
    return cs.length?play(cs[0]):{k:"draw"};
  }
  const act=engActive(),n=act.length,i=act.indexOf(cid),next=act[(i+ENG.dir+n)%n],nextN=ENG.hands[next].length;
  const cnt={S:0,H:0,D:0,C:0};for(const c of h)if(!isJoker(c))cnt[cSuit(c)]++;
  let best=null,bs=-1e9;
  for(const c of legal){
    const r=cRank(c);let s=0;
    if(!isJoker(c))s+=cnt[cSuit(c)]*1.2;
    if(isAttack(c))s+=nextN<=2?9:(botLevel==="hard"?-4:-2)+(h.length<=3?4:0);
    if(isJoker(c))s-=3;
    if(r==="J")s+=nextN<=2?7:1;
    if(r==="Q")s+=nextN<=2?5:.5;
    if(r==="K"){const rest=h.filter(x=>x!==c);s+=legalOf({top:c,suit:null,atk:0},rest).length?4:-3}
    if(r==="7")s+=-1.5+(legal.length===1?3:0);
    s+=Math.random()*(botLevel==="hard"?.6:1.6);
    if(s>bs){bs=s;best=c}
  }
  return play(best);
}
function startAI(level,bots){
  let nick=($("nick").value.trim()||myName||"나").slice(0,12);
  if(badKind(nick)==="abuse"){$("homeMsg").textContent="닉네임에 쓸 수 없는 말이 있어요.";$("nick").focus();return}
  if(BAN.info){$("banned").hidden=false;return}
  myName=nick;store.set("yd-nick",nick);
  stopBot();botLevel=BOTLV[level]?level:"normal";store.set("oc-ailevel",botLevel);store.set("oc-aibots",String(bots));
  mode="ai";overDismissed=null;sel=null;G=null;ENG=null;store.set("oc-last-"+myCid,"");
  const names=shuffle(BOT_NAMES[botLevel].slice());
  const players=[{cid:myCid,name:nick}];for(let i=0;i<bots;i++)players.push({cid:"bot"+(i+1),name:names[i]});
  G={v:0,phase:"lobby",players};startGame(players);
}
function fanfare(vol){
  if(!ready())return;const c=S.ctx,t0=c.currentTime+.02;
  [[523.25,0],[659.25,.09],[783.99,.18],[1046.5,.27],[1318.5,.42]].forEach(([f,d],i)=>{
    const o=c.createOscillator(),g=c.createGain();o.type=i===4?"sine":"triangle";o.frequency.value=f;
    const len=i===4?.6:.16;g.gain.setValueAtTime(.0001,t0+d);g.gain.exponentialRampToValueAtTime(.22*vol,t0+d+.015);g.gain.exponentialRampToValueAtTime(.0001,t0+d+len);
    o.connect(g);g.connect(S.master);o.start(t0+d);o.stop(t0+d+len+.05);
  });
}
function blip(f1,f2,dur,vol,type,delay){
  if(!ready())return;const c=S.ctx,t=c.currentTime+(delay||0);
  const o=c.createOscillator(),g=c.createGain();o.type=type||"sine";
  o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+dur);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(g);g.connect(S.master);o.start(t);o.stop(t+dur+.03);
}

/* My cards must match the count everyone sees. If they don't (a private message got lost, or the
   cards came before the table), use the early copy or ask the 방장 to send them again. */
let handAskAt=0;
setInterval(()=>{
  if(mode!=="online"||!G||G.phase!=="play"||!G.st||!T||runsGame())return;
  const st=G.st;if(!st.order.includes(myCid)||(st.out&&st.out[myCid]))return;
  if(earlyHand&&earlyHand.m.gid===G.gid){const e=earlyHand;earlyHand=null;onDm(e.from,e.m)}
  const ok=myHandGid===G.gid&&myHand.length===st.counts[myCid];
  if(ok){handAskAt=0;return}
  if(!handAskAt){handAskAt=Date.now();return}           // give a normal update a moment to arrive
  if(Date.now()-handAskAt<1500)return;
  const o=peerByCid(ownerCid());if(o){T.dm(o.peer,{t:"handplease",gid:G.gid});handAskAt=Date.now()}
},500);

/* ---------- a new 방장 carries on the game ----------
   The 방장 who ran the game dropped and the role passed on. Nobody else ever had the whole game, so
   the new 방장 asks each player for their own cards (privately) and rebuilds it from those plus the
   table everyone sees. Cards of someone who is gone (usually the old 방장) are unknown: they get the
   same number of cards from what is left. */
const handPool=new Map();handPool.gid=0;
let engLostAt=0;
function askHands(){
  if(!T||!G||!G.st)return;
  for(const c of G.st.order){
    if(c===myCid||isBot(c)||handPool.has(c)||(G.st.out&&G.st.out[c]))continue;
    const p=peerByCid(c);if(p)T.dm(p.peer,{t:"handreq",gid:G.gid});
  }
}
function engGuard(){
  if(mode!=="online"||!G||G.phase!=="play"||!G.st)return;
  if(ownerCid()!==myCid){if(ENG&&ENG.gid===G.gid&&!ENG.over)ENG=null;engLostAt=0;return}   // someone else runs it now
  if(ENG&&ENG.gid===G.gid){engLostAt=0;return}
  // my own saved copy (I am the 방장 and refreshed): carry on, and send the table again in case
  // the last change never went out before the page closed
  if(loadEng(G.gid)){engLostAt=0;sentHand.clear();ENG.turnAt=Date.now();engPublish();return}
  if(!engLostAt||handPool.gid!==G.gid){engLostAt=Date.now();handPool.clear();handPool.gid=G.gid;askHands();return}
  const pr=presentCids(),need=G.st.order.filter(c=>c!==myCid&&!isBot(c)&&!(G.st.out&&G.st.out[c])&&pr.has(c));
  // everyone here must answer (we keep asking); only someone gone for good is given new cards
  if(need.every(c=>handPool.has(c))||Date.now()-engLostAt>20000){engLostAt=0;engRebuild();return}
  askHands();
}
setInterval(()=>{if(mode==="online")engGuard()},1000);
function engRebuild(){
  const st=G.st,order=st.order.slice(),hands={},used=new Set();
  const put=(c,cards)=>{const ok=(cards||[]).filter(x=>validCard(x)&&!used.has(x));ok.forEach(x=>used.add(x));hands[c]=ok};
  put(myCid,myHandGid===G.gid?myHand:[]);
  for(const [c,cards] of handPool)if(order.includes(c)&&c!==myCid)put(c,cards);
  const disc=[];used.add(st.top);if(st.under&&validCard(st.under)&&!used.has(st.under)){disc.push(st.under);used.add(st.under)}disc.push(st.top);
  const decks=st.decks===2?2:1,rest=shuffle(newDeck(decks).filter(x=>!used.has(x)));
  const prov={};
  for(const c of order){if(hands[c]&&(handPool.has(c)||c===myCid))continue;const n=st.out&&st.out[c]?0:(st.counts[c]||0);hands[c]=rest.splice(0,n);if(n)prov[c]=true}
  const stats={};for(const c of order)stats[c]={drew:0,maxHand:hands[c].length,counters:0,sevens:0,kRun:0,feats:new Set()};
  // requests already sitting in everyone's presence belong to the old game: don't replay them
  const lastAct={};for(const p of peers){const c=peerCid(p),a=p.presence&&p.presence.act;if(c&&a&&isInt(a.n,1,1e15))lastAct[c]=a.n}
  const names=Object.fromEntries(G.players.map(p=>[p.cid,p.name]));for(const c of order)if(!names[c])names[c]="?";
  const outs=Object.values(st.out||{}).map(Number).filter(n=>n>0);
  ENG={gid:G.gid,seq:st.seq,decks,deck:rest,disc,hands,order,names,turn:Math.max(0,order.indexOf(st.turn)),dir:st.dir===-1?-1:1,atk:Math.max(0,st.atk|0),chain:[],
    suit:SUITS.includes(st.suit)?st.suit:null,prov,called:Object.assign({},st.called||{}),out:Object.assign({},st.out||{}),outN:outs.length?Math.max(...outs):0,watch:null,stats,lastAct,
    log:[],ev:{n:((st.ev&&st.ev.n)||0)+1,k:"takeover",text:`${myName}님이 방장을 이어받아서 하던 판을 이어가요.`,who:myCid},turnAt:Date.now(),over:false,lastWho:st.lastWho||null};
  if(ENG.out[engCur()])engStep(1);
  engSetWatch();sentHand.clear();handPool.clear();engPublish();
  toast("방장을 이어받았어요. 하던 판을 그대로 이어가요.");
}

// screen theme: auto (follow the phone), light, dark; kept on this device
const THEMES=["auto","light","dark"],THEME_NAME={auto:"자동",light:"밝게",dark:"어둡게"};
const THEME_ICON={
  auto:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg>',
  light:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>',
  dark:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>'};
function curTheme(){const t=store.get("yd-theme");return t==="light"||t==="dark"?t:"auto"}
function paintTheme(){const t=curTheme(),b=$("themeBtn");if(t==="auto")document.documentElement.removeAttribute("data-theme");else document.documentElement.setAttribute("data-theme",t);
  if(b){b.innerHTML=THEME_ICON[t];b.setAttribute("aria-label","화면: "+THEME_NAME[t]+" · 누르면 바꿔요");b.title="화면 "+THEME_NAME[t]+(t==="auto"?" (휴대폰 설정을 따라요)":"")+" · 누르면 바꿔요"}}
/* ---------- render ---------- */
function show(id){const was=$("home").hidden;for(const s of["home","lobby","game"])$(s).hidden=s!==id;}
function render(){
  $("codeChip").hidden=!(mode==="online"&&code);$("codeChipVal").textContent=code||"";
  if(!mode){show("home");$("over").hidden=true;$("ended").hidden=true;stopRattle();return}
  if(!G||G.phase==="lobby"){if(mode==="online")renderLobby();$("over").hidden=true;$("ended").hidden=true;stopRattle();return}
  show("game");renderGame();
}
function renderLobby(){
  show("lobby");$("lobbyCode").textContent=code;$("copyLink").hidden=!shareLink();$("hostTip").hidden=!(mode==="online"&&isOwner());
  const ul=$("plist");ul.innerHTML="";
  if(!G){$("readyBtn").hidden=true;$("startBtn").hidden=true;$("specBtn").hidden=true;$("specList").hidden=true;if(!$("lobbyMsg").textContent)$("lobbyMsg").textContent="테이블을 찾는 중…";return}
  clearTimeout(joinTimer);
  const host=ownerCid(),amHost=isOwner(),pub=G.pub!==false;
  $("lobbyTitle").textContent=G.title||"원카드 테이블";
  // room settings line; the 방장 can flip public/private here
  const info=$("lobbyInfo");info.innerHTML="";
  info.insertAdjacentHTML("beforeend",`<span class="tag${pub?" ok":""}">${pub?"공개방":"비공개방"}</span> ${G.lock?`<span class="tag"><span class="lock">${LOCK}</span> 비밀번호</span> `:""}`);
  if(amHost){
    const b=document.createElement("button");b.type="button";b.className="btn ghost small";b.style.marginLeft="6px";
    b.textContent=pub?"비공개로 바꾸기":"공개로 바꾸기";b.onclick=()=>setPublic(!pub);info.appendChild(b);
  }
  const pr=presentCids();
  G.players.forEach(p=>{
    const li=document.createElement("li");
    const away=!pr.has(p.cid);
    if(botSeat(p.cid)){
      li.className="botrow";
      li.innerHTML=`<span class="av" aria-hidden="true">🤖</span><b>${esc(p.name)}</b><span class="sp"></span>${amHost?`<select class="botlv" data-botlv="${p.cid}" aria-label="봇 난이도">${Object.entries(BOT_LV).map(([k,v])=>`<option value="${k}"${(p.lv||"normal")===k?" selected":""}>${v}</option>`).join("")}</select><button class="btn ghost small" type="button" data-botdel="${p.cid}">빼기</button>`:`<span class="tag ok">준비 완료</span>`}`;
      ul.appendChild(li);return;
    }
    li.innerHTML=`<span class="av" aria-hidden="true">${esc([...p.name][0]||"?")}</span><b data-pcid="${esc(p.cid)}">${nickHTML(p.name,lookOfCid(p.cid))}${medalOfCid(p.cid)}</b>${titleHTML(lookOfCid(p.cid))}${p.cid===myCid?' <span class="tag">나</span>':""}<span class="sp"></span>${away?'<span class="tag bad">자리 비움</span> ':""}${p.cid===host?'<span class="tag host">방장</span>':(p.ready?'<span class="tag ok">준비 완료</span>':'<span class="tag">대기 중</span>')}`;
    if(amHost&&p.cid!==myCid){
      if(!away){const g=document.createElement("button");g.type="button";g.className="btn ghost small";g.textContent="방장 넘기기";g.onclick=()=>giveOwner(p.cid);li.appendChild(g)}
      const k=document.createElement("button");k.type="button";k.className="btn ghost small";k.textContent="내보내기";k.onclick=()=>kick(p.cid);li.appendChild(k);
    }
    ul.appendChild(li);
  });
  const {specs}=roomPeople();
  $("specList").hidden=!specs.length;
  $("specList").innerHTML=specs.length?`<span>관전 중 ${specs.length}명</span>`+specs.map(s=>`<span class="tag">${esc(s.name)}${s.cid===myCid?" (나)":""}</span>`).join(""):"";
  const full=G.players.length>=MAXP;
  $("specBtn").hidden=myCid===host||(!seated()&&!mySpec);
  $("specBtn").textContent=seated()?"관전으로 바꾸기":"게임 참가";
  $("specBtn").className=seated()?"btn ghost":"btn";
  $("specBtn").disabled=!seated()&&full;
  const ownerAway=!!host&&!pr.has(host);
  const allReady=G.players.filter(p=>p.cid!==host).every(p=>p.ready);
  if(myCid===host){
    $("readyBtn").hidden=true;$("startBtn").hidden=false;
    $("addBotBtn").hidden=false;$("addBotBtn").disabled=G.players.length>=MAXP;
    $("startBtn").disabled=!allReady||G.players.length<2;
    $("startBtn").textContent=G.players.length===1?"2명부터 시작":`게임 시작 (${G.players.length}명)`;
    const notReady=G.players.filter(p=>p.cid!==host&&!p.ready).map(p=>p.name);
    $("lobbyMsg").textContent=allReady?(G.players.length===1?"친구를 기다리거나 🤖 봇 추가로 봇과 할 수 있어요(2~8명). 코드를 보낸 뒤에는 이 화면으로 돌아와 주세요. 다른 앱에 가 있으면(특히 아이폰) 연결이 멈춰서 친구가 들어오지 못해요.":"모두 준비됐어요. 시작해 주세요."):`준비를 기다리는 중: ${notReady.join(", ")}`;
  }else{
    $("startBtn").hidden=true;$("addBotBtn").hidden=true;$("readyBtn").hidden=!seated();
    $("readyBtn").textContent=myReady?"준비 취소":"준비";
    $("readyBtn").className=myReady?"btn ghost":"btn";
    $("lobbyMsg").textContent=ownerAway?"방장이 잠시 자리를 비웠어요. 1분 안에 돌아오지 않으면 다른 사람이 방장이 돼요.":seated()?"준비를 누르면 방장이 게임을 시작할 수 있어요.":mySpec?(full?"관전 중이에요. 자리가 가득 차서 지금은 참가할 수 없어요. 채팅은 함께 할 수 있어요.":"관전 중이에요. 채팅은 함께 할 수 있고, 같이 하려면 '게임 참가'를 눌러 주세요."):(full?"자리가 가득 찼어요. 다음 판을 기다려 주세요.":"자리에 앉는 중…");
  }
}
/* ---------- drawing the cards ---------- */
const FACE_FX=new Set(["gold","holo","sakura","wave","cyber","kraft","night","starnight","abyss","bigbang"]),BACK_PATS=new Set(["diamond","check","dots","deco","crest","stars","dragon","petal","wave","pumpkin","snow","circuit","gem","gift","snowman","constel","stormchart","blackhole"]);
function faceVars(f){
  if(!f)return"";const bg=hex(f.bg,null),ink=hex(f.ink,null),red=hex(f.red,null);
  return(bg?`--cf-bg:${bg};`:"")+(ink?`--cf-ink:${ink};`:"")+(red?`--cf-red:${red};`:"");
}
function faceCls(f){return f?(f.four?" cf-four":"")+(FACE_FX.has(f.fx)?" cf-"+f.fx:""):""}
function backVars(b){
  if(!b)return"";const a=hex(b.a,null),c=hex(b.b,null),l=hex(b.line,null);
  return(a?`--cb-a:${a};`:"")+(c?`--cb-b:${c};`:"")+(l?`--cb-line:${l};`:"");
}
function backCls(b){return b?(BACK_PATS.has(b.pat)?" pat-"+b.pat:"")+(["sheen","stars","gold","glitch","sparkle"].includes(b.fx)?" cbfx-"+b.fx:""):""}
// the four suits are drawn, not typed: phone fonts make the ♠ and ♣ glyphs look alike at card-corner size.
// spade = one smooth pointed blade; club = three round lobes with open notches between them
const SUIT_D={
  S:"M50 3C44 17 7 42 7 64C7 78 18 87 30 87C38 87 44 83 48 77C47 86 43 93 35 97H65C57 93 53 86 52 77C56 83 62 87 70 87C82 87 93 78 93 64C93 42 56 17 50 3Z",
  H:"M50 93C22 70 6 52 6 33C6 18 17 8 29 8C38 8 46 13 50 22C54 13 62 8 71 8C83 8 94 18 94 33C94 52 78 70 50 93Z",
  D:"M50 3C58 20 72 37 89 50C72 63 58 80 50 97C42 80 28 63 11 50C28 37 42 20 50 3Z",
  C:"M50 3a21 21 0 1 1-.01 0ZM24 39a21 21 0 1 1-.01 0ZM76 39a21 21 0 1 1-.01 0ZM50 42a9 9 0 1 1-.01 0ZM50 56C50 72 54 88 66 97H34C46 88 50 72 50 56Z"};
const suitSVG=s=>`<svg class="su" viewBox="0 0 100 100" aria-hidden="true"><path d="${SUIT_D[s]}"/></svg>`;
// one card, face up. f: the face look of whoever owns it (null = plain)
function cardHTML(c,f,extra){
  const st=faceVars(f),cls=faceCls(f)+(extra?" "+extra:"");
  if(isJoker(c))return`<span class="card joker ${cBase(c)==="JC"?"jc":"jb"}${cls}" style="${st}" data-c="${c}" role="img" aria-label="${cardName(c)}"><span class="jt">JOKER</span><span class="jm">★</span><span class="jt b">JOKER</span></span>`;
  const s=cSuit(c),r=cRank(c),red=s==="H"||s==="D";
  const mid=["J","Q","K"].includes(r)?`<span class="fc">${r}<i>${suitSVG(s)}</i></span>`:r==="A"?`<span class="ace">${suitSVG(s)}</span>`:`<span class="pip">${suitSVG(s)}</span>`;
  return`<span class="card s-${s}${red?" red":""}${cls}" style="${st}" data-c="${c}" role="img" aria-label="${cardName(c)}"><span class="cn">${r}<i>${suitSVG(s)}</i></span>${mid}<span class="cn b">${r}<i>${suitSVG(s)}</i></span></span>`;
}
function backHTML(b,extra){return`<span class="card back${backCls(b)}${extra?" "+extra:""}" style="${backVars(b)}" aria-hidden="true"><span class="bp"></span></span>`}
const looksOf=cid=>{const lk=isBot(cid)?null:lookOfCid(cid);return{face:lk&&lk.cface||null,back:lk&&lk.cback||null}};

/* ---------- sounds: a short paper swish for each card ---------- */
let noiseBuf=null;
function sfx(k){
  if(!ready())return;
  const ctx=S.ctx,t=ctx.currentTime+.01;
  if(!noiseBuf){noiseBuf=ctx.createBuffer(1,ctx.sampleRate*.4|0,ctx.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  const swish=(at,dur,f,v)=>{const s=ctx.createBufferSource();s.buffer=noiseBuf;const bp=ctx.createBiquadFilter();bp.type="bandpass";bp.frequency.value=f;bp.Q.value=.9;const g=ctx.createGain();
    g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(v,at+.012);g.gain.exponentialRampToValueAtTime(.0005,at+dur);s.connect(bp);bp.connect(g);g.connect(S.master);s.start(at);s.stop(at+dur+.02)};
  const tone=(at,f,dur,v)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type="triangle";o.frequency.value=f;g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(v,at+.01);g.gain.exponentialRampToValueAtTime(.0005,at+dur);o.connect(g);g.connect(S.master);o.start(at);o.stop(at+dur+.02)};
  // a card slapped on the table: a short bright noise plus the same "tak" the dice use (clack)
  const slap=(at,v)=>{swish(at,.12,3000,v);clack(at+.01,.5*v,1500)};
  if(k==="play")slap(t,1);
  else if(k==="draw"){swish(t,.22,1800,.9);clack(t+.06,.2,1100)}
  else if(k==="take"){for(let i=0;i<4;i++){swish(t+i*.08,.14,2000,.8);clack(t+i*.08+.01,.18,1200)}}
  else if(k==="attack"){slap(t,1);tone(t+.03,170,.3,.45)}
  else if(k==="call"){tone(t,880,.2,.45);tone(t+.13,1175,.3,.45)}
  else if(k==="catch"){tone(t,560,.14,.5);tone(t+.12,350,.35,.5)}
  else if(k==="deal"){for(let i=0;i<6;i++){swish(t+i*.09,.1,2800,.7);clack(t+i*.09,.15,1700)}}
  else if(k==="turn"){tone(t,660,.12,.3);tone(t+.1,990,.18,.3)}
  else if(k==="win"){[523,659,784,1047].forEach((f,i)=>tone(t+i*.12,f,.35,.4))}
}

/* ---------- the game screen ---------- */
// only touch the page when a part actually changed (render runs on every chat line or presence update)
function setHTML(el,h){if(el._h!==h){el._h=h;el.innerHTML=h}}
let lastEvN=0,lastGid=0,dealAnim=0,lastGidSeen=0,shoutT=0,turnDing=0,prevTurn=null;const evLog=[];
function shout(t,k){const el=$("shout");el.textContent=t;el.className="shout"+(k?" k-"+k:"");el.hidden=false;void el.offsetWidth;el.classList.add("in");clearTimeout(shoutT);shoutT=setTimeout(()=>{el.hidden=true;el.classList.remove("in")},1800)}
function seatOrder(){
  const o=G.st.order,i=o.indexOf(myCid);
  return i<0?o.slice():o.slice(i+1).concat(o.slice(0,i));
}
function renderGame(){
  show("game");
  const st=G.st;if(!st){return}
  const over=G.phase==="over",meIn=st.order.includes(myCid)&&(mode==="ai"||seated());
  const pr=presentCids(),cur=st.turn,hand=sortHandBy(handNow(),sortMode,G.phase==="play"&&st.turn===myCid?st:null),curAway=mode==="online"&&!isBot(cur)&&!pr.has(cur)&&!over;
  // new events: sounds and a little motion
  if(G.gid!==lastGid){lastGid=G.gid;lastEvN=0;dealAnim=Date.now();sel=null;peek=null;sfx("deal");evLog.length=0}
  const ev=st.ev||{};
  if(ev.n&&ev.n!==lastEvN){
    if(lastEvN)sfx(ev.k==="play"?(isAttack(st.top)&&st.atk>0?"attack":"play"):ev.k==="take"?"take":ev.k==="draw"?"draw":ev.k==="call"?"call":ev.k==="catch"||ev.k==="nocall"?"catch":ev.k==="win"?"win":"play");
    lastEvN=ev.n;if(ev.text&&ev.k!=="start"){evLog.push(ev.text);if(evLog.length>5)evLog.shift()}
    // big notice in the middle of everyone's screen
    if(lastGidSeen===G.gid&&(ev.k==="call"||ev.k==="catch"||ev.k==="nocall")){
      const who=(G.players.find(x=>x.cid===ev.who)||{}).name||"";
      shout(ev.k==="call"?`${who} 라스트 카드!`:ev.k==="catch"?`${who} 잡았다!`:`${who} 안 외침! +${CALL_PEN}장`,ev.k);
    }
    lastGidSeen=G.gid;
  }
  if(pendingAct&&(st.seq>pendingAct.seq||Date.now()-pendingAct.at>4000))pendingAct=null;
  // opponents around the table
  const opps=seatOrder().filter(c=>c!==myCid||!meIn);
  $("opps").dataset.n=opps.length;
  setHTML($("opps"),opps.map(c=>{
    const p=G.players.find(x=>x.cid===c)||{name:"?"},n=st.counts[c]||0,lk=looksOf(c),out=st.out&&st.out[c],away=mode==="online"&&!isBot(c)&&!pr.has(c);
    const fan=Array.from({length:Math.min(n,10)},(_,i)=>backHTML(lk.back,"mini")).join("");
    const tags=(c===cur&&!over?'<span class="tag turn">차례</span>':"")+(st.called&&st.called[c]?'<span class="tag lc">라스트 카드</span>':"")+(out?'<span class="tag bad">파산</span>':"")+(away?'<span class="tag bad">연결 끊김</span>':"")+(c===ownerCid()&&mode==="online"?'<span class="tag host">방장</span>':"");
    return`<div class="opp${c===cur&&!over?" turn":""}${out?" out":""}" data-cid="${esc(c)}"><div class="fan" data-n="${n}">${fan}</div><div class="onm"><b data-pcid="${esc(c)}">${nickHTML(p.name,isBot(c)?null:lookOfCid(c))}</b>${isBot(c)?"":medalOfCid(c)}</div><div class="otg"><span class="cnt">${n}장</span>${tags}</div></div>`;
  }).join(""));
  // centre: draw pile and the card on top
  setHTML($("deckPile"),backHTML(null,"pile")+`<span class="dn">${st.deckN}장</span>`);
  const who=st.lastWho,topLk=who?looksOf(who):{face:null};
  // a new card on the pile drops in; the same card is not drawn again
  const dp=$("discPile"),dk=st.top+"|"+st.under+"|"+JSON.stringify(topLk.face);
  if(dp._k!==dk){
    const fresh=!!dp._k&&ev.k==="play",rot=((st.seq*37)%13)-6;dp._k=dk;
    dp.innerHTML=(st.under?cardHTML(st.under,null,"under"):"")+cardHTML(st.top,topLk.face,"top"+(fresh?" drop":"")).replace('style="','style="--rot:'+rot+'deg;');
    // attack cards, jokers and blocks burst in the player's card-face theme
    if(fresh){const blk=/막았어요/.test(ev.text||""),c=st.top,fc=topLk.face;if(blk||isAttack(c))setTimeout(()=>cardFx(c,fc,blk?"block":"attack"),170)}
  }
  setHTML($("dirInfo"),`<span class="dir${st.dir<0?" rev":""}" title="진행 방향">${st.dir>0?"↻":"↺"}</span>`);
  setHTML($("suitInfo"),st.suit?`<span class="suitb s-${st.suit}${st.suit==="H"||st.suit==="D"?" red":""}">${SUIT_CH[st.suit]} ${SUIT_NAME[st.suit]}로 바뀜</span>`:"");
  setHTML($("atkInfo"),st.atk>0?`<span class="atkb">공격 +${st.atk}장</span>`:"");
  $("evLine").textContent=over?"":ev.text||"";
  // my side
  const myTurn=!over&&meIn&&cur===myCid&&!pendingAct;
  if(!over&&meIn&&cur===myCid&&st.seq!==turnDing&&prevTurn!==myCid&&lastGid===G.gid&&st.ev&&st.ev.k!=="start"){turnDing=st.seq;setTimeout(()=>sfx("turn"),260)}
  prevTurn=cur;
  const legal=myTurn?new Set(legalOf(st,hand)):new Set();
  if(sel&&!hand.includes(sel))sel=null;
  const lk=looksOf(myCid),newDeal=Date.now()-dealAnim<1500;
  $("mine").hidden=!meIn;
  $("mine").classList.toggle("myturn",myTurn);
  $("hand").dataset.n=hand.length;
  setHTML($("hand"),hand.map((c,i)=>`<button type="button" class="hc${legal.has(c)?" ok":""}${sel===c?" sel":""}${newDeal?" deal":""}" data-c="${c}" style="--i:${i}" aria-label="${cardName(c)}${legal.has(c)?" (낼 수 있음)":""}">${cardHTML(c,lk.face)}</button>`).join(""));
  // the card I tapped, shown large with a line saying whether it can be played and why not
  if(peek&&(!hand.includes(peek)||over))peek=null;
  $("peek").hidden=!peek;
  if(peek){const okp=legal.has(peek),why=myTurn?(okp?"낼 수 있어요. 한 번 더 누르면 바로 내요.":whyNot(st,peek)||"지금은 낼 수 없는 카드예요."):"지금은 내 차례가 아니에요.";
    setHTML($("peek"),cardHTML(peek,lk.face)+`<span><b>${cardName(peek)}</b><span class="${myTurn&&okp?"yes":"no"}">${esc(why)}</span></span>`)}
  $("sortBtn").textContent="↕ "+SORT_LABEL[sortMode];
  $("myCount").textContent=meIn?`내 카드 ${hand.length}장`:"";
  const iCalled=st.called&&st.called[myCid];
  setHTML($("myTags"),(myTurn?'<span class="tag turn">내 차례</span>':"")+(iCalled?'<span class="tag lc">라스트 카드</span>':"")+(st.out&&st.out[myCid]?'<span class="tag bad">파산</span>':""));
  const canCall=myTurn&&hand.length===2&&!iCalled&&legal.size>0;
  $("playBtn").disabled=!myTurn||!sel||!legal.has(sel);
  // the same button also catches someone else who is at two cards and hasn't called yet
  const w=st.watch,canCatch=!over&&meIn&&!(st.out&&st.out[myCid])&&!!w&&w.cid!==myCid&&!(st.called&&st.called[w.cid]);
  if(w){const k=w.cid+"|"+w.at;if(watchSeen.k!==k){watchSeen.k=k;watchSeen.at=Date.now()}}
  $("callBtn").hidden=!(meIn&&!over&&!(st.out&&st.out[myCid]));
  $("callBtn").textContent=canCatch&&!canCall?"라스트 카드! (잡기)":"라스트 카드";
  paintCallBtns();
  $("drawBtn").disabled=!myTurn;
  $("drawBtn").textContent=st.atk>0?`${Math.min(st.atk,TAKE_MAX)}장 먹기`:"한 장 뽑기";
  $("drawBtn").classList.toggle("danger",st.atk>0);
  let note="";
  if(over)note="";
  else if(!meIn)note=mode==="online"?"관전 중이에요. 다른 사람의 카드는 보이지 않아요.":"";
  else if(st.out&&st.out[myCid])note="파산했어요. 끝날 때까지 구경해요.";
  else if(pendingAct)note="보내는 중…";
  else if(myTurn){
    if(canCall)note="카드가 2장이에요. 내기 전에 '라스트 카드'를 먼저 눌러요! 늦으면 다른 사람이 먼저 누를 수 있어요.";
    else if(!legal.size)note=st.atk>0?"막을 카드가 없어요. 카드를 먹어야 해요.":"낼 카드가 없어요. 한 장 뽑아요.";
    else note=st.atk>0?"같거나 더 센 공격 카드로 받아치거나(2에는 같은 무늬 3으로 막기) 카드를 먹어요.":"낼 카드를 누르고 '내기'를 눌러요. 한 번 더 누르면 바로 내요.";
  }else{const p=G.players.find(x=>x.cid===cur)||{name:(G.final||[]).find(x=>x.cid===cur)?.name||""};note=curAway?`${p.name}님 연결이 끊겼어요. 다시 들어올 때까지 기다려요.`:p.name?`${p.name}님 차례예요.`:""}
  $("handNote").textContent=note;
  // catching someone else who is about to go down to one card
  $("catchBtn").hidden=true;   // catching is done with the 라스트 카드 button under my cards
  // banner
  if(over)$("statusMain").textContent="게임 종료";
  else if(!meIn)$("statusMain").textContent=mode==="online"&&!seated()?"관전 중":"게임 중";
  else $("statusMain").textContent=myTurn?"내 차례":curAway?`${(G.players.find(x=>x.cid===cur)||{}).name||""}님 기다리는 중`:`${(G.players.find(x=>x.cid===cur)||{}).name||""}님 차례`;
  $("statusSub").textContent=`${st.order.length}명 · 남은 카드 ${st.deckN}장`;
  $("joinPlayBtn").hidden=true;
  setHTML($("ocLog"),evLog.slice().reverse().map(t=>`<li>${esc(t)}</li>`).join(""));
  renderOver();
}
let peek=null,peekT=0,sortMode=SORT_MODES.includes(store.get("yd-ocsort"))?store.get("yd-ocsort"):"suit";
function peekSet(c){peek=c;clearTimeout(peekT);if(c)peekT=setTimeout(()=>{peek=null;try{render()}catch(e){}},4500)}
function tapCard(c){
  if(!G||G.phase!=="play")return;
  const ok=G.st.turn===myCid&&!pendingAct&&legalOf(G.st,handNow()).includes(c);
  if(ok&&sel===c){peekSet(null);playSel();return}
  if(ok)sel=c;
  peekSet(!ok&&peek===c?null:c);render();
}
$("sortBtn").onclick=()=>{sortMode=SORT_MODES[(SORT_MODES.indexOf(sortMode)+1)%SORT_MODES.length];store.set("yd-ocsort",sortMode);render()};
function playSel(){
  const c=sel;if(!c)return;
  if(cRank(c)==="7"){$("suitPick").hidden=false;return}
  act({k:"play",c});
}
$("hand").addEventListener("click",e=>{const b=e.target.closest(".hc");if(b)tapCard(b.dataset.c)});
$("playBtn").onclick=playSel;
$("drawBtn").onclick=()=>act({k:"draw"});
// how long after this screen showed the chance I pressed: the 방장 compares these, so a slow phone isn't beaten by a fast one
const reactMs=()=>Math.max(0,Date.now()-watchSeen.at);
$("callBtn").onclick=()=>{const c=callState();if(c.call)act({k:"call",r:reactMs()});else if(c.catchReady)act({k:"catch",t:G.st.watch.cid,r:reactMs()})};
$("catchBtn").onclick=()=>{const w=G&&G.st&&G.st.watch;if(w)act({k:"catch",t:w.cid})};
$("suitPick").addEventListener("click",e=>{
  if(e.target.id==="suitPick"){$("suitPick").hidden=true;return}
  const b=e.target.closest("[data-s]");if(!b)return;
  $("suitPick").hidden=true;if(sel&&cRank(sel)==="7")act({k:"play",c:sel,s:b.dataset.s});
});
// the catch button only lights up a moment after it appears, so a player has time to call first
// Timed on this screen (when I first saw it), not by comparing clocks with the 방장's phone.
const watchSeen={k:"",at:0},CATCH_WAIT=650;
function callState(){
  const st=G&&G.st,over=!G||G.phase!=="play";if(!st||over)return{call:false,catchReady:false};
  const meIn=st.order.includes(myCid)&&(mode==="ai"||seated()),out=st.out&&st.out[myCid],hand=handNow(),w=st.watch;
  const myTurn=meIn&&!out&&st.turn===myCid&&!pendingAct;
  const call=myTurn&&hand.length===2&&!(st.called&&st.called[myCid])&&legalOf(st,hand).length>0;
  const catchReady=meIn&&!out&&!!w&&w.cid!==myCid&&!(st.called&&st.called[w.cid])&&watchSeen.k===w.cid+"|"+w.at&&Date.now()-watchSeen.at>=CATCH_WAIT&&!pendingAct;
  return{call,catchReady};
}
function paintCallBtns(){const c=callState(),on=c.call||c.catchReady;$("callBtn").disabled=!on;$("callBtn").classList.toggle("hot",on);$("catchBtn").disabled=!c.catchReady}
setInterval(()=>{if(G&&G.phase==="play"&&G.st&&G.st.watch)paintCallBtns()},120);
function ordinal(n){return n+"등"}
function renderOver(){
  if(!isOver()){$("over").hidden=true;$("ended").hidden=true;return}
  $("ended").hidden=true;
  if(overDismissed===G.gid){$("over").hidden=true;return}
  $("over").hidden=false;
  const f=G.final||[],w=f[0];
  $("winner").innerHTML=w?`<div class="wn">"${esc(w.name)}"</div><div class="wr">WIN!</div><div class="ws">${f.length}명 중 1등</div>`:"";
  $("rank").innerHTML=f.map(p=>`<li class="${p.rank===1?"first":""}"><span class="pl">${ordinal(p.rank)}</span><span class="nm">"${nickHTML(p.name,isBot(p.cid)?null:lookOfCid(p.cid))}"${isBot(p.cid)?"":medalOfCid(p.cid)}</span><span class="sc">${p.rank===1?"다 냄":p.bust?"파산":p.cards+"장 남음"}</span></li>`).join("");
  $("overRec").textContent=recNote();
  const host=isOwner();
  $("againBtn").hidden=!host;
  $("overNote").textContent=host?(mode==="online"?"다시 하기를 누르면 모두 대기실로 가요. 모두 준비하면 시작할 수 있어요.":""):"방장이 다시 하기를 누르면 대기실로 가요. 그때 준비를 눌러 주세요.";
}
/* ---------- attack cards, jokers and blocks: a burst in the player's card-face theme ---------- */
const CARD_FX={
  sakura:{burst:["petal","petal","spark"],col:["#ffd3e2","#ffffff"],ring:"rgba(255,190,215,.9)"},
  wave:{burst:["drop","bubble","drop"],ring:"rgba(190,235,255,.95)"},
  cyber:{burst:["zap","glitch","zap"],ring:"rgba(57,243,255,.95)"},
  gold:{burst:["gold","spark","gold"],col:["#ffe08a","#fff6d0","#e3b440"],ring:"rgba(255,215,110,.95)"},
  holo:{burst:["spark","star"],col:["#ff7ad9","#7fdcff","#9dff9a","#ffe066","#c69bff"],ring:"rgba(255,255,255,.9)"},
  night:{burst:["star","spark"],col:["#ffffff","#e3d7ff","#9fd0ff"],ring:"rgba(200,180,255,.85)"},
  kraft:{burst:["dust","leaf","dust"],ring:"rgba(234,215,180,.85)"},
  plain:{burst:["spark","spark","dust"],col:["#fff3c4","#ffd36a","#ffffff"],ring:"rgba(255,240,200,.85)"}
};
function cardFx(c,face,kind){
  if(typeof reduced!=="undefined"&&reduced)return;
  const host=document.querySelector("#game .ctable"),dp=$("discPile");if(!host||!dp)return;
  const hr=host.getBoundingClientRect(),r=(dp.querySelector(".card.top")||dp).getBoundingClientRect();if(!r.width)return;
  const x=r.left+r.width/2-hr.left,y=r.top+r.height/2-hr.top,s=Math.min(96,r.width*1.15);
  const L=fxLayer(host),f=CARD_FX[face&&face.fx]||CARD_FX.plain,block=kind==="block",pw=block?3:power(c),jk=isJoker(c);
  // a flash on the card, then the burst
  fxAdd(L,{k:"blob",x,y,vx:0,vy:0,life:.4,sz:s*.35,grow:s*(.5+pw*.06),a:.75,col:block?"rgba(150,230,255,1)":f.ring});
  const n=Math.round(12+pw*4);
  for(let i=0;i<n;i++){const a=i/n*6.28+Math.random()*.5,sp=(40+pw*10)*(.5+Math.random()*.8)*s/40;
    fxSpawn(L,f.burst[i%f.burst.length],x+Math.cos(a)*s*.25,y+Math.sin(a)*s*.35,Math.cos(a)*sp*5,Math.sin(a)*sp*5,s,f.col)}
  fxSpawn(L,"ring",x,y,0,0,s*(.9+pw*.12),[block?"rgba(150,230,255,.95)":f.ring]);
  if(block)setTimeout(()=>fxSpawn(L,"ring",x,y,0,0,s*.7,["rgba(255,255,255,.9)"]),110);
  if(pw>=5)setTimeout(()=>fxSpawn(L,"ring",x,y,0,0,s*1.5,[f.ring]),130);
  if(jk){
    const col=cBase(c)==="JC"?["#ff4d4d","#ffb000","#3ecf6a","#3b82f6","#a855f7"]:["#ffffff","#c9c9d6","#8a8a99"];
    for(let i=0;i<16;i++){const a=i/16*6.28,sp=120*s/40;fxSpawn(L,"star",x+Math.cos(a)*s*.4,y+Math.sin(a)*s*.4,Math.cos(a)*sp*8,Math.sin(a)*sp*8,s*1.2,col)}
    setTimeout(()=>fxSpawn(L,"ring",x,y,0,0,s*2,[cBase(c)==="JC"?"rgba(255,180,60,.9)":"rgba(230,230,240,.9)"]),220);
  }
  if(pw>=5||jk){host.classList.remove("hit");void host.offsetWidth;host.classList.add("hit");setTimeout(()=>host.classList.remove("hit"),460)}
  fxGo();
}

let toastT=null;function toast(t){const el=$("toast");el.textContent=t;el.classList.add("show");clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove("show"),Math.max(2400,t.length*90))}

/* ---------- accounts, records, rankings (Supabase) ----------
   Optional: playing needs no account. Logged-in players get their online results recorded.
   The key below is the public "publishable" key; what it may do is limited by the database's
   row-level security (see yacht-dice-supabase.sql). Never put a secret key here.
   Records: when a game ends, each logged-in player reports the places of every logged-in player
   in it; a result counts once two different players have reported the same thing. */
const SB_URL="https://wpitelbsqzbatoxhdwlp.supabase.co",SB_KEY="sb_publishable_xERLsODPJjOYXWD27oMFoQ_7jyRiGxX",SB_MAIL="@yacht-dice.local";
const ACC={sb:null,failed:false,uid:null,username:null,reported:new Set(),rec:{},nickSent:null,shown:""};
const MEDALS=[[100,"m4","다이아 메달"],[30,"m3","금메달"],[10,"m2","은메달"],[1,"m1","동메달"]];
function medalHTML(w){if(!(w>0))return"";const m=MEDALS.find(x=>w>=x[0]);return`<span class="medal ${m[1]}" role="img" title="${m[2]} · 통산 ${w}승" aria-label="${m[2]} ${w}승"></span>`}
// remember who each seat belongs to: a player whose connection drops for a moment (common on
// phones and through the relay) is missing from the room for a few seconds, and without this
// their dice and felt went back to the plain look until they came back.
const cidUid=new Map();
function uidOf(cid){
  if(cid===myCid)return ACC.uid;
  const p=peerByCid(cid),u=p&&p.presence&&p.presence.uid;if(isUUID(u)){cidUid.set(cid,u);return u}
  if(p&&p.presence&&p.presence.cid===cid&&"uid" in p.presence){cidUid.delete(cid);return null}   // here and logged out
  const f=G&&G.final&&G.final.find(x=>x.cid===cid);if(f&&isUUID(f.uid))return f.uid;
  return cidUid.get(cid)||null;
}
// total wins per account, fetched in small batches and kept for five minutes
const winsCache=new Map(),winsWant=new Set();let winsT=0;
function winsOf(uid){
  if(!isUUID(uid))return 0;
  const c=winsCache.get(uid);
  if(!c||Date.now()-c.t>300000){winsWant.add(uid);if(!winsT)winsT=setTimeout(fetchWins,250)}
  return c?c.w:0;
}
function medalOfCid(cid){if(mode==="local")return"";const u=uidOf(cid);return lvHTML(lvOfUid(u))+medalHTML(winsOf(u))+adminTag(u)}
// "관리자" badge next to admin accounts, wherever names are shown
const ADMINS=new Set();
function adminTag(uid){return isUUID(uid)&&ADMINS.has(uid)?'<span class="adm" title="사이트 관리자">관리자</span>':""}
function loadAdmins(){if(!ACC.sb)return;ACC.sb.from("admins").select("user_id").then(({data})=>{if(!Array.isArray(data))return;ADMINS.clear();for(const r of data)if(isUUID(r.user_id))ADMINS.add(r.user_id);try{render();if(LC){lcRender();lcRenderWho()}if(!$("ranks").hidden)setRMode(rMode)}catch(e){}},()=>{})}
// keep known wins but make sure the cosmetics get fetched too
function setW(uid,w){const c=winsCache.get(uid);winsCache.set(uid,c?Object.assign({},c,{w}):{w,t:0,lk:null})}
function lookOfUid(uid){if(!isUUID(uid))return null;winsOf(uid);const c=winsCache.get(uid);return opsTryLook(uid,c&&c.lk||null)}
function lookOfCid(cid){
  if(isBot(cid))return null;
  const uid=uidOf(cid);if(!isUUID(uid))return null;
  // a player who changes their look bumps "lkv" in their presence; then we fetch it again
  const pr=peerByCid(cid),lkv=pr&&pr.presence&&pr.presence.lkv,c=winsCache.get(uid);
  if(c&&typeof lkv==="number"&&c.lkv!==lkv){c.lkv=lkv;c.t=0}
  return lookOfUid(uid);
}
const HEX=/^#[0-9a-f]{6}$/i,hex=(x,d)=>typeof x==="string"&&HEX.test(x)?x:d;
const NICK_FX=new Set(["gold","neon","rainbow","aurora","sakura","ocean","pumpkin","xmas","cyber","fire","sunset","ice","candy","toxic","thunder","lava","holo","royal","stardust"]),TIERS=new Set(["plain","silver","gold","legend","god"]);
function nickHTML(name,lk){
  const n=lk&&lk.nick;if(!n)return esc(name);
  if(NICK_FX.has(n.fx))return`<span class="nk nk-${n.fx}">${esc(name)}</span>`;
  const c=hex(n.c,null);return c?`<span class="nk" style="color:${c}">${esc(name)}</span>`:esc(name);
}
const TITLE_ST=new Set(["dawn","lucky","sakura","straight","lastcard","hunter","yacht","comeback","jewel","legend","cardking","cyber","lvstar"]);
function titleHTML(lk){const t=lk&&lk.title;if(!t||typeof t.t!=="string")return"";const tx=esc(t.t.slice(0,16));return`<span class="ttl t-${TIERS.has(t.tier)?t.tier:"plain"}${TITLE_ST.has(t.st)?" ts-"+t.st:""}" data-t="${tx}">${tx}</span>`}
/* ---------- themed dice: particles while thrown, a burst on landing, a glow at rest ----------
   One small 2D canvas per tray (under the dice), drawn by one shared animation loop that stops
   when nothing is left to draw. Which effect a die gets comes from its skin (item data fx). */
const SKIN={
  ink:{trail:["ink","ink","inkdrop"],land:"ink"},
  ruby:{trail:["spark"],col:["#ff5a6e","#ffd0d6","#ff9aa8"],land:"gem",glint:1},
  mint:{trail:["leaf","spark"],col:["#8ff0c8","#e8fff6"],land:"leaf"},
  sakura:{trail:["petal","petal"],land:"petal"},
  ocean:{trail:["bubble","drop"],land:"splash"},
  pumpkin:{trail:["smoke","bat"],land:"spook"},
  xmas:{trail:["snow","snow","spark"],col:["#ffe08a","#ff6b6b","#7be08f"],land:"snow"},
  marble:{trail:["dust"],land:"dust"},
  pearl:{trail:["pearl","spark"],col:["#ffffff","#ffd6ec","#d6ecff"],land:"pearl",glint:1},
  cyber:{trail:["glitch","zap"],land:"zap",aura:"zap"},
  emerald:{trail:["gem","spark"],col:["#5fe0a8","#d9fff0","#13c27a"],land:"gem",glint:1},
  sapphire:{trail:["gem","spark"],col:["#7fb2ff","#e1ecff","#3a7bff"],land:"gem",glint:1},
  gold:{trail:["gold","spark"],col:["#ffe08a","#fff6d0","#e3b440"],land:"gold",aura:"glint"},
  stars:{trail:["meteor","star"],col:["#ffffff","#e3d7ff","#9fd0ff","#ff9ae6"],land:"star",aura:"twinkle"},
  fire:{trail:["flame","flame","ember"],land:"fire",aura:"flame"},
  starlight:{trail:["node","sdust","sdust"],col:["#ffffff","#cfe0ff","#9fd0ff","#ffe9a8"],land:"constel",aura:"orbit"},
  nova:{trail:["plasma","warp","shard","shard"],col:["#fff3c4","#ff9a5c","#ff5fa8","#ffffff"],land:"nova",aura:"corona"}
};
const skinOf=v=>{const d=v&&v.look&&v.look.dice;return d&&SKIN[d.fx]?d.fx:null};
const FXP={max:420,run:0,last:0,layers:new Set()};
const fxReduced=()=>typeof reduced!=="undefined"&&reduced;
// soft round sprites, made once per color (much cheaper than gradients per particle)
const fxSpr=new Map();
function fxSprite(col){
  let c=fxSpr.get(col);if(c)return c;
  c=document.createElement("canvas");c.width=c.height=64;const x=c.getContext("2d"),g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,col);g.addColorStop(.35,col.replace(/[\d.]+\)$/,m=>(parseFloat(m)*.55)+")"));g.addColorStop(1,col.replace(/[\d.]+\)$/,"0)"));
  x.fillStyle=g;x.fillRect(0,0,64,64);fxSpr.set(col,c);return c;
}
function fxLayer(host){
  let L=host.__fx;if(L&&L.cv.parentNode===host)return L;
  const cv=document.createElement("canvas");cv.className="fxc";host.appendChild(cv);
  L={host,cv,ctx:cv.getContext("2d"),ps:[],rb:new Map(),W:0,H:0,pr:Math.min(2,window.devicePixelRatio||1),aura:null,d:40};
  host.__fx=L;FXP.layers.add(L);fxFit(L);return L;
}
function fxFit(L){
  const W=L.host.clientWidth,H=L.host.clientHeight;
  if(W!==L.W||H!==L.H){L.W=W;L.H=H;L.cv.width=Math.max(1,Math.round(W*L.pr));L.cv.height=Math.max(1,Math.round(H*L.pr))}
}
function fxGo(){if(!FXP.run)FXP.run=requestAnimationFrame(fxFrame)}
const fxR=(a,b)=>a+Math.random()*(b-a),fxPick=a=>a[Math.floor(Math.random()*a.length)];
let fxCount=0;
function fxAdd(L,p){if(fxCount>=FXP.max)return;p.t=0;p.vr=p.vr||0;p.rot=p.rot||0;L.ps.push(p);fxCount++}
/* one particle of a kind at x,y (px), moving roughly along vx,vy (px/s); s = die size in px */
function fxSpawn(L,kind,x,y,vx,vy,s,col){
  const k=s/40,c=col||[];
  switch(kind){
  case"petal":return fxAdd(L,{k:"petal",x,y,vx:vx*.15+fxR(-40,40)*k,vy:vy*.15+fxR(-30,20)*k,ay:28*k,dr:1.6,life:fxR(1.1,1.8),sz:fxR(4,6.5)*k,rot:fxR(0,6.3),vr:fxR(-6,6),sw:fxR(0,6.3),col:fxPick(["#ffd3e2","#ffb7cf","#fff0f5","#ff9fc0"])});
  case"leaf":return fxAdd(L,{k:"leaf",x,y,vx:vx*.12+fxR(-30,30)*k,vy:vy*.12+fxR(-30,20)*k,ay:22*k,dr:1.8,life:fxR(.9,1.4),sz:fxR(4,6)*k,rot:fxR(0,6.3),vr:fxR(-5,5),sw:fxR(0,6.3),col:fxPick(["#5fd39a","#8ff0c8","#3fb07c"])});
  case"bubble":return fxAdd(L,{k:"bubble",x:x+fxR(-.3,.3)*s,y:y+fxR(-.3,.3)*s,vx:vx*.08+fxR(-12,12)*k,vy:-fxR(20,55)*k+vy*.05,dr:1.2,life:fxR(.8,1.4),sz:fxR(2,5)*k,sw:fxR(0,6.3)});
  case"drop":return fxAdd(L,{k:"dot",x,y,vx:-vx*.1+fxR(-60,60)*k,vy:-vy*.1+fxR(-70,10)*k,ay:220*k,dr:.6,life:fxR(.35,.6),sz:fxR(1.2,2.4)*k,col:fxPick(["rgba(190,235,255,.95)","rgba(120,200,255,.9)","rgba(255,255,255,.95)"])});
  case"ink":return fxAdd(L,{k:"blob",x:x+fxR(-.25,.25)*s,y:y+fxR(-.25,.25)*s,vx:vx*.05,vy:vy*.05,dr:2.5,grow:fxR(18,30)*k,life:fxR(.8,1.3),sz:fxR(5,9)*k,a:.62,col:"rgba(8,8,12,1)"});
  case"inkdrop":return fxAdd(L,{k:"dot",x,y,vx:vx*.12+fxR(-40,40)*k,vy:vy*.12+fxR(-40,20)*k,ay:160*k,dr:.8,life:fxR(.4,.7),sz:fxR(1.4,2.6)*k,col:"rgba(10,10,14,.95)"});
  case"smoke":return fxAdd(L,{k:"blob",x:x+fxR(-.2,.2)*s,y:y+fxR(-.2,.2)*s,vx:vx*.06+fxR(-10,10)*k,vy:vy*.06-fxR(5,18)*k,dr:1.5,grow:fxR(16,26)*k,life:fxR(.8,1.3),sz:fxR(4,7)*k,a:.5,col:fxPick(["rgba(130,60,190,1)","rgba(255,140,40,1)","rgba(255,110,20,1)","rgba(60,30,80,1)"])});
  case"bat":if(Math.random()<.6)return;return fxAdd(L,{k:"bat",x,y,vx:fxR(-80,80)*k,vy:-fxR(50,100)*k,dr:.4,life:fxR(1,1.5),sz:fxR(8,11)*k,sw:fxR(0,6.3)});
  case"snow":return fxAdd(L,{k:"snow",x:x+fxR(-.3,.3)*s,y:y+fxR(-.3,.3)*s,vx:vx*.1+fxR(-20,20)*k,vy:vy*.1+fxR(-20,10)*k,ay:18*k,dr:1.8,life:fxR(1,1.6),sz:fxR(1.8,3.6)*k,sw:fxR(0,6.3),rot:fxR(0,1),vr:fxR(-2,2)});
  case"dust":return fxAdd(L,{k:"dot",x:x+fxR(-.3,.3)*s,y:y+fxR(-.3,.3)*s,vx:vx*.08+fxR(-15,15)*k,vy:vy*.08+fxR(-15,15)*k,dr:2,life:fxR(.4,.8),sz:fxR(.8,1.8)*k,col:fxPick(["rgba(235,232,225,.9)","rgba(190,186,180,.8)","rgba(214,180,110,.8)"])});
  case"pearl":return fxAdd(L,{k:"pearl",x:x+fxR(-.3,.3)*s,y:y+fxR(-.3,.3)*s,vx:vx*.08+fxR(-12,12)*k,vy:vy*.08-fxR(5,25)*k,dr:1.2,life:fxR(.7,1.2),sz:fxR(1.8,3.6)*k});
  case"spark":return fxAdd(L,{k:"spark",x:x+fxR(-.35,.35)*s,y:y+fxR(-.35,.35)*s,vx:vx*.1+fxR(-25,25)*k,vy:vy*.1+fxR(-25,25)*k,dr:2,life:fxR(.3,.6),sz:fxR(2.5,5)*k,col:fxPick(c.length?c:["#fff"]),rot:fxR(0,.8)});
  case"gem":return fxAdd(L,{k:"gem",x:x+fxR(-.3,.3)*s,y:y+fxR(-.3,.3)*s,vx:vx*.12+fxR(-40,40)*k,vy:vy*.12+fxR(-40,40)*k,ay:60*k,dr:1.4,life:fxR(.45,.8),sz:fxR(2.4,4.2)*k,rot:fxR(0,6.3),vr:fxR(-10,10),col:fxPick(c.length?c:["#fff"])});
  case"gold":return fxAdd(L,{k:"dot",x:x+fxR(-.35,.35)*s,y:y+fxR(-.35,.35)*s,vx:vx*.1+fxR(-20,20)*k,vy:vy*.1+fxR(-20,20)*k,ay:40*k,dr:1.5,life:fxR(.5,.9),sz:fxR(1,2.2)*k,col:fxPick(["rgba(255,224,138,1)","rgba(255,246,208,1)","rgba(227,180,64,1)"]),glow:1});
  case"star":return fxAdd(L,{k:"star",x:x+fxR(-.4,.4)*s,y:y+fxR(-.4,.4)*s,vx:vx*.12+fxR(-20,20)*k,vy:vy*.12+fxR(-20,20)*k,dr:1.6,life:fxR(.5,1),sz:fxR(2.5,4.5)*k,col:fxPick(c.length?c:["#fff"]),rot:fxR(0,6.3),vr:fxR(-3,3)});
  case"flame":return fxAdd(L,{k:"flame",x:x+fxR(-.32,.32)*s,y:y+fxR(-.32,.32)*s,vx:vx*.12+fxR(-12,12)*k,vy:vy*.12-fxR(40,90)*k,dr:1.5,life:fxR(.4,.7),sz:fxR(10,17)*k});
  case"ember":return fxAdd(L,{k:"dot",x:x+fxR(-.3,.3)*s,y:y+fxR(-.3,.3)*s,vx:vx*.15+fxR(-30,30)*k,vy:vy*.1-fxR(40,90)*k,dr:.8,life:fxR(.5,1),sz:fxR(.9,1.8)*k,col:fxPick(["rgba(255,210,90,1)","rgba(255,140,40,1)","rgba(255,90,30,1)"]),glow:1,flick:1});
  case"glitch":if(Math.random()<.45)return;return fxAdd(L,{k:"glitch",x:x+fxR(-.6,.6)*s,y:y+fxR(-.5,.5)*s,vx:0,vy:0,life:fxR(.07,.18),w:fxR(.3,1.1)*s,h:fxR(.06,.18)*s,col:fxPick(["rgba(57,243,255,.75)","rgba(255,43,214,.7)","rgba(240,255,255,.6)"])});
  case"zap":if(Math.random()<.3)return;{const a=fxR(0,6.3),r1=fxR(.35,.55)*s,r2=r1+fxR(.5,1)*s;return fxAdd(L,{k:"zap",x,y,vx:vx*.6,vy:vy*.6,dr:4,life:fxR(.08,.16),x1:Math.cos(a)*r1,y1:Math.sin(a)*r1,x2:Math.cos(a+fxR(-.8,.8))*r2,y2:Math.sin(a+fxR(-.8,.8))*r2,col:fxPick(["#7ff8ff","#ff7ae6","#e9ffff"])})}
  case"sdust":return fxAdd(L,{k:"dot",x:x+fxR(-.4,.4)*s,y:y+fxR(-.4,.4)*s,vx:vx*.05+fxR(-10,10)*k,vy:vy*.05+fxR(-10,10)*k,dr:2,life:fxR(.5,1.1),sz:fxR(.7,1.5)*k,col:fxPick(["rgba(255,255,255,1)","rgba(190,215,255,1)","rgba(255,233,168,1)"]),glow:1,flick:1});
  case"plasma":if(Math.random()<.45)return;{const a=fxR(0,6.3),r1=fxR(.2,.45)*s,r2=r1+fxR(.6,1.2)*s;return fxAdd(L,{k:"plasma",x,y,vx:vx*.3,vy:vy*.3,dr:5,life:fxR(.14,.26),x1:Math.cos(a)*r1,y1:Math.sin(a)*r1,x2:Math.cos(a+fxR(-.6,.6))*r2,y2:Math.sin(a+fxR(-.6,.6))*r2,bow:fxR(-.3,.3),j:4*k})}
  case"warp":if(Math.random()<.6)return;return fxAdd(L,{k:"warp",x,y,vx:0,vy:0,life:fxR(.35,.55),sz:fxR(.5,.75)*s});
  case"shard":return fxAdd(L,{k:"shard",x:x+fxR(-.2,.2)*s,y:y+fxR(-.2,.2)*s,vx:vx*.5+fxR(-90,90)*k,vy:vy*.5+fxR(-90,90)*k,dr:1.6,life:fxR(.35,.7),sz:fxR(1.2,2.4)*k,col:fxPick(["rgba(255,240,200,.95)","rgba(255,160,90,.9)","rgba(255,110,190,.9)"])});
  case"ring":return fxAdd(L,{k:"ring",x,y,vx:0,vy:0,life:.55,sz:.45*s,grow:1.4*s,col:col&&col[0]||"rgba(255,255,255,.7)"});
  }
}
// a die moved from (x0,y0) to (x,y) this frame: leave its skin's trail behind it
function fxTrail(L,fx,id,x,y,x0,y0,dt,s){
  const sk=SKIN[fx];if(!sk||dt<=0)return;
  const dx=x-x0,dy=y-y0,dist=Math.hypot(dx,dy),vx=dx/dt,vy=dy/dt;
  if(sk.trail.includes("meteor")){let rb=L.rb.get(id);if(!rb){rb=[];L.rb.set(id,rb)}rb.push({x,y,t:performance.now(),s})}
  // starlight: a star is set down every half die-width and joined to the one before it
  if(sk.trail.includes("node")){const cn=L.cn||(L.cn=new Map()),o=cn.get(id),nw=performance.now();if(!o||Math.hypot(x-o.x,y-o.y)>s*.5){const near=o&&nw-o.t<400;fxAdd(L,{k:"node",x,y,vx:0,vy:0,life:.75,sz:fxR(3,4.6)*s/40,col:fxPick(sk.col),rot:fxR(0,6),vr:1.5,lx:near?o.x:undefined,ly:near?o.y:undefined});cn.set(id,{x,y,t:nw});fxGo()}}
  if(dist<.4)return;
  const n=Math.min(6,dist/(s*.12));let acc=n;
  while(acc>0){if(acc<1&&Math.random()>acc)break;acc--;const f=Math.random(),kind=fxPick(sk.trail);if(kind!=="meteor"&&kind!=="node")fxSpawn(L,kind,x0+dx*f,y0+dy*f,vx,vy,s,sk.col)}
}
// a die came to rest at x,y
function fxBurst(L,fx,x,y,s){
  const sk=SKIN[fx];if(!sk)return;const c=sk.col;
  const burst=(kind,m,spd)=>{for(let i=0;i<m;i++){const a=i/m*6.28+fxR(-.3,.3),sp=fxR(.6,1.2)*(spd||90)*s/40;fxSpawn(L,kind,x+Math.cos(a)*s*.3,y+Math.sin(a)*s*.3,Math.cos(a)*sp*6,Math.sin(a)*sp*6,s,c)}};
  switch(sk.land){
  case"petal":burst("petal",9,70);break;
  case"leaf":burst("leaf",6,60);burst("spark",4);break;
  case"splash":fxSpawn(L,"ring",x,y,0,0,s,["rgba(200,240,255,.85)"]);burst("drop",10,70);burst("bubble",4);break;
  case"spook":burst("smoke",6,30);fxSpawn(L,"bat",x,y,0,0,s);fxSpawn(L,"bat",x,y,0,0,s);break;
  case"snow":burst("snow",10,50);break;
  case"dust":burst("dust",10,50);fxSpawn(L,"ring",x,y,0,0,s,["rgba(235,230,220,.45)"]);break;
  case"pearl":burst("pearl",7,40);fxSpawn(L,"ring",x,y,0,0,s,["rgba(255,235,250,.6)"]);break;
  case"zap":for(let i=0;i<5;i++)fxSpawn(L,"zap",x,y,0,0,s);for(let i=0;i<4;i++)fxSpawn(L,"glitch",x,y,0,0,s);fxSpawn(L,"ring",x,y,0,0,s,["rgba(57,243,255,.8)"]);break;
  case"gem":burst("gem",8,80);burst("spark",4);break;
  case"gold":burst("gold",12,70);burst("spark",5);break;
  case"star":burst("star",8,70);fxSpawn(L,"ring",x,y,0,0,s,["rgba(200,180,255,.6)"]);break;
  case"fire":burst("flame",8,30);burst("ember",10,60);break;
  case"constel":{const nw=performance.now(),ld=L.lands||(L.lands=[]);for(const o of ld)if(nw-o.t<1500)fxAdd(L,{k:"link",x,y,vx:0,vy:0,life:1.1,x2:o.x,y2:o.y,sz:5*s/40});ld.push({x,y,t:nw});if(ld.length>6)ld.shift();
    fxAdd(L,{k:"halo",x,y,vx:0,vy:0,life:.9,sz:.5*s,grow:.75*s,rot:fxR(0,6)});
    for(let i=0;i<8;i++){const a=i/8*6.283;fxAdd(L,{k:"node",x:x+Math.cos(a)*s*.5,y:y+Math.sin(a)*s*.5,vx:Math.cos(a)*70*s/40,vy:Math.sin(a)*70*s/40,dr:2.2,life:fxR(.6,.95),sz:fxR(3,5)*s/40,col:fxPick(c),rot:fxR(0,6),vr:3})}
    burst("sdust",10,60);break}
  case"nova":fxAdd(L,{k:"flash",x,y,vx:0,vy:0,life:.4,sz:1.5*s});fxAdd(L,{k:"shock",x,y,vx:0,vy:0,life:.6,sz:.4*s,grow:1.7*s});fxAdd(L,{k:"shock",x,y,vx:0,vy:0,life:.85,sz:.3*s,grow:1.1*s});
    for(let i=0;i<14;i++)fxAdd(L,{k:"ray",x,y,vx:0,vy:0,life:fxR(.3,.5),a:i/14*6.283+fxR(-.1,.1),r0:.45*s,grow:.7*s,len:fxR(.5,1.1)*s,sz:fxR(1.6,3.2)*s/40});
    burst("shard",14,120);for(let i=0;i<3;i++)fxSpawn(L,"plasma",x,y,0,0,s);break;
  case"ink":burst("ink",5,20);break;
  }
  fxGo();
}
// resting dice of premium skins keep a little life: flames, twinkles, sparks, glints
function fxAuraTick(L,dt){
  const a=L.aura;if(!a)return;
  if(document.hidden)return;
  const r0=L.host.getBoundingClientRect();if(r0.bottom<0||r0.top>innerHeight)return;
  a.acc=(a.acc||0)+dt;
  const rate={flame:34,twinkle:3.5,zap:3.5,glint:1.6,orbit:.0001,corona:.7}[a.kind]||2;
  for(const el of a.els()){
    if(!el.isConnected||el.style.visibility==="hidden"||el.parentNode!==L.host)continue;
    const s=el.offsetWidth;if(!s)continue;
    const x=el.offsetLeft,y=el.offsetTop;   // the flat die is centered on its left/top
    let n=rate*dt;
    while(n>0){if(n<1&&Math.random()>n)break;n--;
      if(a.kind==="flame"){const ang=fxR(0,6.3),rr=s*.5;fxSpawn(L,Math.random()<.8?"flame":"ember",x+Math.cos(ang)*rr,y+Math.sin(ang)*rr*.7,0,0,s*.75)}
      else if(a.kind==="twinkle"){const ang=fxR(0,6.3),rr=fxR(.55,.95)*s;fxAdd(L,{k:"star",x:x+Math.cos(ang)*rr,y:y+Math.sin(ang)*rr,vx:0,vy:0,life:fxR(.6,1.2),sz:fxR(2,3.6)*s/40,col:fxPick(SKIN.stars.col),rot:fxR(0,6),vr:fxR(-1,1),tw:1})}
      else if(a.kind==="zap"){fxSpawn(L,"zap",x,y,0,0,s);if(Math.random()<.4)fxSpawn(L,"glitch",x,y,0,0,s)}
      else if(a.kind==="corona"){const els=[...a.els()].filter(e=>e!==el&&e.isConnected&&e.parentNode===L.host&&e.style.visibility!=="hidden");
        if(els.length&&Math.random()<.7){const o=fxPick(els);fxAdd(L,{k:"plasma",x,y,vx:0,vy:0,life:fxR(.16,.3),x1:0,y1:0,x2:o.offsetLeft-x,y2:o.offsetTop-y,bow:fxR(-.25,.25),j:5*s/40})}else{fxSpawn(L,"plasma",x,y,0,0,s);fxSpawn(L,"plasma",x,y,0,0,s)}}
      else if(a.kind==="glint"){const cx=x+fxR(-.38,.38)*s,cy=y+fxR(-.38,.38)*s;fxAdd(L,{k:"spark",x:cx,y:cy,vx:0,vy:0,life:.5,sz:fxR(4,6.5)*s/40,col:a.col||"#fff",rot:fxR(0,.8),tw:1})}
    }
  }
}
// auras that are drawn rather than spawned: stars circling a die (starlight), a spinning corona (nova)
function fxAuraDraw(L,x,now){
  const a=L.aura,t=now/1000;x.save();x.globalCompositeOperation="lighter";
  for(const el of a.els()){
    if(!el.isConnected||el.style.visibility==="hidden"||el.parentNode!==L.host)continue;const s=el.offsetWidth;if(!s)continue;const cx=el.offsetLeft,cy=el.offsetTop,ph=cx*.013+cy*.007;
    if(a.kind==="orbit"){
      for(let k=0;k<2;k++){const rx=s*(.8+k*.15),ry=s*(.3+k*.09),tilt=(k?-.5:.45)+Math.sin(t*.3+ph)*.1,sp=k?-1.1:1.5;
        x.save();x.translate(cx,cy);x.rotate(tilt);x.strokeStyle=`rgba(170,205,255,${.3+.1*Math.sin(t*2+k+ph)})`;x.lineWidth=1.2;x.beginPath();x.ellipse(0,0,rx,ry,0,0,7);x.stroke();
        for(let j=0;j<2;j++){const ang=t*sp+j*Math.PI+ph+k,px=Math.cos(ang)*rx,py=Math.sin(ang)*ry,r=s*.1*(1+.3*Math.sin(ang));
          x.strokeStyle="rgba(215,235,255,.8)";x.lineWidth=2;x.beginPath();x.ellipse(0,0,rx,ry,0,ang-Math.sign(sp)*.8,ang,sp<0);x.stroke();
          x.drawImage(fxSprite("rgba(190,215,255,.8)"),px-r*2.4,py-r*2.4,r*4.8,r*4.8);x.fillStyle=j?"#ffe9a8":"#ffffff";x.save();x.translate(px,py);x.rotate(t*2);fxStarPath(x,r,4,.35);x.fill();x.restore()}
        x.restore()}
    }else{
      const pul=1+.12*Math.sin(t*5+ph),n=14,r0=s*.56;x.save();x.translate(cx,cy);x.rotate(t*.5+ph);
      for(let i=0;i<n;i++){const ang=i/n*6.283,len=s*(i%2?.34:.62)*pul*(.8+.2*Math.sin(t*7+i*1.7)),c0=Math.cos(ang),s0=Math.sin(ang);
        const g=x.createLinearGradient(c0*r0,s0*r0,c0*(r0+len),s0*(r0+len));g.addColorStop(0,"rgba(255,240,200,.75)");g.addColorStop(.4,"rgba(255,150,90,.4)");g.addColorStop(1,"rgba(255,80,170,0)");x.fillStyle=g;
        x.beginPath();x.moveTo(Math.cos(ang-.11)*r0,Math.sin(ang-.11)*r0);x.lineTo(c0*(r0+len),s0*(r0+len));x.lineTo(Math.cos(ang+.11)*r0,Math.sin(ang+.11)*r0);x.fill()}
      x.restore();const hr=s*(1.05+.08*Math.sin(t*5+ph));x.drawImage(fxSprite("rgba(255,170,110,.35)"),cx-hr,cy-hr,hr*2,hr*2);
    }
  }
  x.restore();
}
function fxFrame(now){
  FXP.run=0;const dt=Math.min(.05,Math.max(0,(now-(FXP.last||now))/1000));FXP.last=now;
  for(const L of FXP.layers){
    if(!L.host.isConnected){FXP.layers.delete(L);fxCount-=L.ps.length;continue}
    fxFit(L);fxAuraTick(L,dt);
    const x=L.ctx;x.setTransform(L.pr,0,0,L.pr,0,0);x.clearRect(0,0,L.W,L.H);
    // comet tails (galaxy dice)
    for(const [id,rb] of L.rb){while(rb.length&&now-rb[0].t>320)rb.shift();if(!rb.length){L.rb.delete(id);continue}fxTail(x,rb,now)}
    const keep=[];
    for(const p of L.ps){
      p.t+=dt;if(p.t>=p.life){fxCount--;continue}
      const dr=p.dr?Math.exp(-p.dr*dt):1;p.vx*=dr;p.vy*=dr;p.vy+=(p.ay||0)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;
      if(p.sw!==undefined){p.sw+=dt*4;p.x+=Math.sin(p.sw)*8*dt*(p.sz/4)}
      fxDraw(x,p);keep.push(p);
    }
    L.ps=keep;
    if(L.aura&&(L.aura.kind==="orbit"||L.aura.kind==="corona"))fxAuraDraw(L,x,now);
    if(!L.ps.length&&!L.rb.size&&!L.aura){x.clearRect(0,0,L.W,L.H);L.cv.remove();FXP.layers.delete(L);L.host.__fx=null}
  }
  if(FXP.layers.size)FXP.run=requestAnimationFrame(fxFrame);else FXP.last=0;
}
function fxTail(x,rb,now){
  x.save();x.globalCompositeOperation="lighter";x.lineCap="round";
  for(let i=1;i<rb.length;i++){const a=rb[i-1],b=rb[i],f=1-(now-b.t)/320;if(f<=0)continue;
    x.strokeStyle=`rgba(${Math.round(170+80*f)},${Math.round(150+90*f)},255,${.55*f})`;x.lineWidth=b.s*.32*f;x.beginPath();x.moveTo(a.x,a.y);x.lineTo(b.x,b.y);x.stroke();
    x.strokeStyle=`rgba(255,255,255,${.7*f})`;x.lineWidth=b.s*.08*f;x.stroke()}
  x.restore();
}
function fxStarPath(x,r,n,inner){x.beginPath();for(let i=0;i<n*2;i++){const a=i/(n*2)*Math.PI*2-Math.PI/2,rr=i%2?r*inner:r;x.lineTo(Math.cos(a)*rr,Math.sin(a)*rr)}x.closePath()}
function fxDraw(x,p){
  const f=p.t/p.life,fade=f<.15?f/.15:1-(f-.15)/.85;
  x.save();x.translate(p.x,p.y);
  switch(p.k){
  case"petal":x.rotate(p.rot);x.globalAlpha=fade*.95;x.fillStyle=p.col;x.beginPath();x.ellipse(0,0,p.sz,p.sz*.62,0,0,7);x.fill();
    x.fillStyle="rgba(255,255,255,.55)";x.beginPath();x.ellipse(-p.sz*.25,-p.sz*.15,p.sz*.35,p.sz*.2,0,0,7);x.fill();break;
  case"leaf":x.rotate(p.rot);x.globalAlpha=fade;x.fillStyle=p.col;x.beginPath();x.moveTo(-p.sz,0);x.quadraticCurveTo(0,-p.sz*.7,p.sz,0);x.quadraticCurveTo(0,p.sz*.7,-p.sz,0);x.fill();
    x.strokeStyle="rgba(255,255,255,.6)";x.lineWidth=.8;x.beginPath();x.moveTo(-p.sz*.8,0);x.lineTo(p.sz*.8,0);x.stroke();break;
  case"bubble":x.globalAlpha=fade*.9;x.strokeStyle="rgba(220,245,255,.9)";x.lineWidth=Math.max(.8,p.sz*.25);x.beginPath();x.arc(0,0,p.sz,0,7);x.stroke();
    x.fillStyle="rgba(255,255,255,.8)";x.beginPath();x.arc(-p.sz*.35,-p.sz*.35,p.sz*.28,0,7);x.fill();break;
  case"dot":x.globalAlpha=fade*(p.flick?.6+.4*Math.random():1);if(p.glow){x.globalCompositeOperation="lighter";x.drawImage(fxSprite(p.col.replace(/,1\)$/,",.8)")),-p.sz*4,-p.sz*4,p.sz*8,p.sz*8)}
    x.fillStyle=p.col;x.beginPath();x.arc(0,0,p.sz,0,7);x.fill();break;
  case"blob":{const r=p.sz+(p.grow||0)*f;x.globalAlpha=fade*(p.a||.4);x.drawImage(fxSprite(p.col.replace(/,1\)$/,",.9)")),-r,-r,r*2,r*2);break}
  case"bat":{const fl=Math.sin(p.t*28)*.6;x.globalAlpha=fade;x.fillStyle="#140a1c";x.scale(1,1);x.beginPath();
    x.moveTo(0,0);x.quadraticCurveTo(-p.sz*.6,-p.sz*fl,-p.sz*1.4,-p.sz*.2*fl);x.quadraticCurveTo(-p.sz*.9,p.sz*.1,-p.sz*.5,p.sz*.35);x.quadraticCurveTo(-p.sz*.2,p.sz*.15,0,p.sz*.35);
    x.quadraticCurveTo(p.sz*.2,p.sz*.15,p.sz*.5,p.sz*.35);x.quadraticCurveTo(p.sz*.9,p.sz*.1,p.sz*1.4,-p.sz*.2*fl);x.quadraticCurveTo(p.sz*.6,-p.sz*fl,0,0);x.fill();
    x.fillStyle="#ffb347";x.fillRect(-p.sz*.18,-p.sz*.02,p.sz*.1,p.sz*.1);x.fillRect(p.sz*.08,-p.sz*.02,p.sz*.1,p.sz*.1);break}
  case"snow":x.rotate(p.rot);x.globalAlpha=fade;x.strokeStyle="rgba(255,255,255,.95)";x.lineWidth=Math.max(.7,p.sz*.28);x.beginPath();
    for(let i=0;i<3;i++){const a=i*Math.PI/3;x.moveTo(Math.cos(a)*p.sz,Math.sin(a)*p.sz);x.lineTo(-Math.cos(a)*p.sz,-Math.sin(a)*p.sz)}x.stroke();break;
  case"pearl":{x.globalAlpha=fade;const g=x.createRadialGradient(-p.sz*.35,-p.sz*.35,0,0,0,p.sz);g.addColorStop(0,"#fff");g.addColorStop(.5,"#ffe3f3");g.addColorStop(1,"#bcd8ff");x.fillStyle=g;x.beginPath();x.arc(0,0,p.sz,0,7);x.fill();break}
  case"spark":{x.globalCompositeOperation="lighter";const tw=p.tw?Math.sin(f*Math.PI):fade;x.globalAlpha=tw;x.rotate(p.rot);x.fillStyle=p.col;
    x.beginPath();x.moveTo(0,-p.sz);x.lineTo(p.sz*.18,-p.sz*.18);x.lineTo(p.sz,0);x.lineTo(p.sz*.18,p.sz*.18);x.lineTo(0,p.sz);x.lineTo(-p.sz*.18,p.sz*.18);x.lineTo(-p.sz,0);x.lineTo(-p.sz*.18,-p.sz*.18);x.closePath();x.fill();
    x.drawImage(fxSprite("rgba(255,255,255,.7)"),-p.sz*.7,-p.sz*.7,p.sz*1.4,p.sz*1.4);break}
  case"gem":x.globalAlpha=fade;x.rotate(p.rot);x.fillStyle=p.col;x.beginPath();x.moveTo(0,-p.sz);x.lineTo(p.sz*.7,0);x.lineTo(0,p.sz);x.lineTo(-p.sz*.7,0);x.closePath();x.fill();
    x.fillStyle="rgba(255,255,255,.75)";x.beginPath();x.moveTo(0,-p.sz);x.lineTo(p.sz*.35,-p.sz*.1);x.lineTo(-p.sz*.1,-p.sz*.1);x.closePath();x.fill();break;
  case"star":{x.globalCompositeOperation="lighter";x.globalAlpha=p.tw?Math.sin(f*Math.PI):fade;x.drawImage(fxSprite("rgba(200,180,255,.55)"),-p.sz*2,-p.sz*2,p.sz*4,p.sz*4);x.rotate(p.rot);x.fillStyle=p.col;fxStarPath(x,p.sz,5,.45);x.fill();break}
  case"flame":{x.globalCompositeOperation="lighter";const r=p.sz*(1-f*.6);x.globalAlpha=fade*.85;
    x.drawImage(fxSprite(f<.35?"rgba(255,225,120,.95)":f<.7?"rgba(255,130,40,.9)":"rgba(200,50,20,.75)"),-r,-r*1.3,r*2,r*2.6);break}
  case"glitch":x.globalCompositeOperation="lighter";x.globalAlpha=Math.random()<.3?.2:.9;x.fillStyle=p.col;x.fillRect(-p.w/2,-p.h/2,p.w,p.h);
    x.fillStyle="rgba(255,43,214,.5)";x.fillRect(-p.w/2+3,-p.h/2+1,p.w*.6,p.h*.5);break;
  case"zap":{x.globalCompositeOperation="lighter";x.globalAlpha=Math.random()<.25?.35:1;const seg=5;let px=p.x1,py=p.y1;x.beginPath();x.moveTo(px,py);
    for(let i=1;i<=seg;i++){const t=i/seg,jx=i<seg?fxR(-1,1)*5:0,jy=i<seg?fxR(-1,1)*5:0;px=p.x1+(p.x2-p.x1)*t+jx;py=p.y1+(p.y2-p.y1)*t+jy;x.lineTo(px,py)}
    x.strokeStyle=p.col;x.lineWidth=3.2;x.globalAlpha*=.35;x.stroke();x.globalAlpha/=.35;x.lineWidth=1.2;x.strokeStyle="#fff";x.stroke();break}
  case"node":{x.globalCompositeOperation="lighter";if(p.lx!==undefined){x.strokeStyle=`rgba(190,215,255,${.75*fade})`;x.lineWidth=1.3;x.beginPath();x.moveTo(0,0);x.lineTo(p.lx-p.x,p.ly-p.y);x.stroke()}
    x.globalAlpha=fade;x.drawImage(fxSprite("rgba(170,200,255,.7)"),-p.sz*2.6,-p.sz*2.6,p.sz*5.2,p.sz*5.2);x.rotate(p.rot);x.fillStyle=p.col;fxStarPath(x,p.sz*(1+.25*Math.sin(p.t*14)),4,.3);x.fill();break}
  case"link":{x.globalCompositeOperation="lighter";const dx=p.x2-p.x,dy=p.y2-p.y,q=Math.min(1,f*2.2);x.strokeStyle=`rgba(200,222,255,${.8*(1-f)})`;x.lineWidth=1.4;x.setLineDash([4,3]);x.beginPath();x.moveTo(0,0);x.lineTo(dx*q,dy*q);x.stroke();x.setLineDash([]);
    x.globalAlpha=1-f;x.drawImage(fxSprite("rgba(255,255,255,.9)"),dx*q-p.sz,dy*q-p.sz,p.sz*2,p.sz*2);break}
  case"halo":{x.globalCompositeOperation="lighter";const r=p.sz+p.grow*f,al=1-f;x.rotate(p.rot+f*1.5);x.strokeStyle=`rgba(200,222,255,${.8*al})`;x.lineWidth=1.4;x.beginPath();x.arc(0,0,r,0,7);x.stroke();x.beginPath();x.arc(0,0,r*.78,0,7);x.stroke();
    x.lineWidth=1.2;for(let i=0;i<12;i++){const an=i*Math.PI/6;x.beginPath();x.moveTo(Math.cos(an)*r*.82,Math.sin(an)*r*.82);x.lineTo(Math.cos(an)*r*.96,Math.sin(an)*r*.96);x.stroke()}
    x.fillStyle=`rgba(255,240,190,${al})`;for(let i=0;i<4;i++){const an=i*Math.PI/2;x.save();x.translate(Math.cos(an)*r,Math.sin(an)*r);fxStarPath(x,p.sz*.16,4,.3);x.fill();x.restore()}break}
  case"plasma":{x.globalCompositeOperation="lighter";x.globalAlpha=(1-f)*(Math.random()<.2?.4:1);const seg=7;x.beginPath();x.moveTo(p.x1,p.y1);
    for(let i=1;i<=seg;i++){const q=i/seg,bow=Math.sin(q*Math.PI)*p.bow,jx=i<seg?fxR(-1,1)*p.j:0,jy=i<seg?fxR(-1,1)*p.j:0;x.lineTo(p.x1+(p.x2-p.x1)*q-(p.y2-p.y1)*bow+jx,p.y1+(p.y2-p.y1)*q+(p.x2-p.x1)*bow+jy)}
    x.lineCap="round";x.lineJoin="round";x.strokeStyle="rgba(255,90,190,.5)";x.lineWidth=6;x.stroke();x.strokeStyle="rgba(255,200,120,.8)";x.lineWidth=2.6;x.stroke();x.strokeStyle="#fff";x.lineWidth=1;x.stroke();break}
  case"warp":{x.globalCompositeOperation="lighter";const r=p.sz*(1-f*.85),al=1-f;x.lineWidth=2;x.strokeStyle=`rgba(255,120,200,${.6*al})`;x.beginPath();x.arc(1.5,0,r,0,7);x.stroke();x.strokeStyle=`rgba(255,220,140,${.7*al})`;x.beginPath();x.arc(-1.5,0,r,0,7);x.stroke();
    x.strokeStyle=`rgba(255,255,255,${.5*al})`;x.lineWidth=1;x.beginPath();x.arc(0,0,r*.8,0,7);x.stroke();break}
  case"shard":{x.globalCompositeOperation="lighter";x.globalAlpha=fade;x.strokeStyle=p.col;x.lineWidth=p.sz;x.lineCap="round";x.beginPath();x.moveTo(0,0);x.lineTo(-p.vx*.045,-p.vy*.045);x.stroke();x.drawImage(fxSprite("rgba(255,240,200,.9)"),-p.sz*2,-p.sz*2,p.sz*4,p.sz*4);break}
  case"ray":{x.globalCompositeOperation="lighter";const r0=p.r0+p.grow*f,r1=r0+p.len*(1-f*.5),c0=Math.cos(p.a),s0=Math.sin(p.a),g=x.createLinearGradient(c0*r0,s0*r0,c0*r1,s0*r1);g.addColorStop(0,`rgba(255,250,225,${.9*(1-f)})`);g.addColorStop(1,"rgba(255,120,190,0)");
    x.strokeStyle=g;x.lineWidth=p.sz*(1-f*.6);x.lineCap="round";x.beginPath();x.moveTo(c0*r0,s0*r0);x.lineTo(c0*r1,s0*r1);x.stroke();break}
  case"shock":{x.globalCompositeOperation="lighter";const r=p.sz+p.grow*(1-Math.pow(1-f,3)),al=1-f;
    for(const [dx,col,lw] of [[2.5,`rgba(255,90,190,${.7*al})`,5*al+1],[-2.5,`rgba(255,215,130,${.8*al})`,5*al+1],[0,`rgba(255,255,255,${al})`,2*al+.6]]){x.strokeStyle=col;x.lineWidth=lw;x.beginPath();x.arc(dx,0,r,0,7);x.stroke()}break}
  case"flash":{x.globalCompositeOperation="lighter";const r=p.sz*(.4+f*1.4);x.globalAlpha=(1-f)*(1-f);x.drawImage(fxSprite("rgba(255,250,235,1)"),-r,-r,r*2,r*2);x.fillStyle="#fff";x.fillRect(-r*1.6,-1,r*3.2,2);x.fillRect(-1,-r*1.1,2,r*2.2);break}
  case"ring":x.globalAlpha=(1-f)*.9;x.strokeStyle=p.col;x.lineWidth=2.2*(1-f)+.6;x.beginPath();x.arc(0,0,p.sz+p.grow*f,0,7);x.stroke();break;
  }
  x.restore();
}
/* hooks used by the tray code */
// 3D throw: every frame, from the dice meshes (screen position via the camera)
function fxFrom3D(a,now){
  const v=a.v,fx=skinOf(v);if(!fx||fxReduced()||!a.cam)return;
  const L=fxLayer(v.tray),T3=D3.T3;if(!a.fxp){a.fxp=[];a.fxv=new T3.Vector3()}
  const s=(v.probe&&v.probe.offsetWidth)||40,dt=a.fxl?(now-a.fxl)/1000:0;a.fxl=now;
  a.meshes.forEach((m,i)=>{
    if(m.layers.mask===1&&!a.tick)return;            // still inside the cup
    const p=a.fxv.copy(m.position).project(a.cam),x=(p.x+1)/2*a.W,y=(1-p.y)/2*a.H,o=a.fxp[i];
    a.fxp[i]={x,y};
    if(o&&dt>0&&!a.tick)fxTrail(L,fx,"d"+i,x,y,o.x,o.y,dt,s);
  });
  fxGo();
}
// 2D throw (no 3D): follow the flat dice while they fly in
function fxFrom2D(v,els,dur){
  const fx=skinOf(v);if(!fx||fxReduced()||!els.length)return;
  const t0=performance.now(),prev=new Map();let last=t0;
  const step=now=>{
    if(!v.tray.isConnected||now-t0>dur)return;const dt=(now-last)/1000;last=now;const tr=v.tray.getBoundingClientRect(),L=fxLayer(v.tray);
    els.forEach((el,i)=>{const r=el.getBoundingClientRect(),x=r.left+r.width/2-tr.left,y=r.top+r.height/2-tr.top,o=prev.get(i);prev.set(i,{x,y});if(o&&dt>0)fxTrail(L,fx,"f"+i,x,y,o.x,o.y,dt,el.offsetWidth||40)});
    fxGo();requestAnimationFrame(step)};
  requestAnimationFrame(step);
}
function fxLand(v,pts){const fx=skinOf(v);if(!fx||fxReduced())return;const L=fxLayer(v.tray),s=(v.probe&&v.probe.offsetWidth)||(v.dieEls[0]&&v.dieEls[0].offsetWidth)||40;for(const [x,y] of pts)fxBurst(L,fx,x*L.W/100,y*L.H/100,s)}
// keep the resting glow running on boards whose dice have one
function fxAuraSync(v){
  const fx=skinOf(v),sk=fx&&SKIN[fx],kind=sk&&(sk.aura||(sk.glint?"glint":null));
  if(!kind||fxReduced()){if(v.tray.__fx)v.tray.__fx.aura=null;return}
  const L=fxLayer(v.tray);
  if(!L.aura||L.aura.kind!==kind)L.aura={kind,col:sk.col&&sk.col[1],els:()=>v.dieEls};
  fxGo();
}
// shop: the die rolls back and forth on a little loop, with its trail
// dice previews in the shop: an effect starts only when its card comes on screen (a few at a time), and rests while it is off screen
let pvIO=null;
function fxPvWatch(root){
  const all=root.querySelectorAll("[data-pvfx]");
  if(typeof IntersectionObserver!=="function"){for(const pv of all)fxPreview(pv,pv.dataset.pvfx);return}
  if(!pvIO)pvIO=new IntersectionObserver(es=>{let n=0;for(const e of es){const el=e.target;el.__vis=e.isIntersecting;if(e.isIntersecting&&!el.__pv){el.__pv=1;setTimeout(()=>{if(el.isConnected)fxPreview(el,el.dataset.pvfx)},40*n++)}}},{rootMargin:"40px"});
  for(const pv of all)pvIO.observe(pv)}
function fxPreview(box,fx){
  if(!SKIN[fx]||fxReduced())return;
  const die=box.querySelector(".die");if(!die)return;
  const L=fxLayer(box);let prev=null,last=0;
  L.aura={kind:"pv",els:()=>[]};
  const step=now=>{
    if(!box.isConnected){return}
    if(box.__vis===false){prev=null;last=0;requestAnimationFrame(step);return}
    const dt=last?(now-last)/1000:0;last=now;const br=box.getBoundingClientRect(),r=die.getBoundingClientRect();
    const x=r.left+r.width/2-br.left,y=r.top+r.height/2-br.top;
    if(prev&&dt>0&&br.bottom>0&&br.top<innerHeight)fxTrail(L,fx,"pv",x,y,prev.x,prev.y,dt,r.width*.9);
    if(SKIN[fx].aura&&Math.random()<dt*3)fxBurst(L,fx,x,y,r.width*.7);
    prev={x,y};requestAnimationFrame(step);
  };
  requestAnimationFrame(step);fxGo();
}
// dice look → CSS for the flat dice
const PIP_RING=new Set(["xmas","ocean","marble","sakura","pumpkin","ruby","emerald","sapphire","gold","pearl","mint"]);
function pipRing(d){if(!d||!PIP_RING.has(d.fx))return null;const n=parseInt(hex(d.pip,"#1c2422").slice(1),16),l=(.2126*(n>>16&255)+.7152*(n>>8&255)+.0722*(n&255))/255;return l>.55?"rgba(8,18,40,.6)":"rgba(255,255,255,.85)"}
function diceCSS(d){
  const st=(Array.isArray(d.bg)?d.bg:[]).map(x=>hex(x,null)).filter(Boolean);if(!st.length)return null;
  let bg=`linear-gradient(145deg,${st.join(",")})`;
  if(d.fx==="stars")bg="radial-gradient(circle at 24% 30%,#fff 0 1px,transparent 1.6px),radial-gradient(circle at 70% 22%,#fff 0 .8px,transparent 1.4px),radial-gradient(circle at 62% 74%,#fff 0 1px,transparent 1.6px),radial-gradient(circle at 30% 80%,#cfc3ff 0 .8px,transparent 1.4px),radial-gradient(circle at 85% 55%,#fff 0 .7px,transparent 1.3px),"+bg;
  else if(d.fx==="marble")bg="linear-gradient(118deg,transparent 0 30%,rgba(120,118,126,.35) 31%,transparent 34% 58%,rgba(150,146,150,.28) 60%,transparent 63%),linear-gradient(62deg,transparent 0 44%,rgba(130,128,136,.22) 45%,transparent 48%),"+bg;
  else if(d.fx==="sheen"||d.fx==="pearl"||d.fx==="gold")bg="linear-gradient(125deg,transparent 0 35%,rgba(255,255,255,.75) 45%,transparent 56%),"+bg;
  else if(FLAT_TEX[d.fx])bg=FLAT_TEX[d.fx]+","+bg;
  return{bg,pip:hex(d.pip,"#1c2422"),red:hex(d.red,"#c33f2b"),ring:pipRing(d)};
}
const feltFx=f=>f?(f.fx||({"#1f3c7a":"navy","#7a1f33":"wine","#4d2a80":"violet"})[String(f.a||"").toLowerCase()]||""):"";
const FELT_FX=new Set(["gold","velvet","stars","royal","jewel","cyber","sakura","ocean","halloween","xmas","navy","wine","violet"]),DICE_FX=new Set(["marble","pearl","gold","stars","ruby","emerald","sapphire","fire","cyber"]);
const FLAT_TEX={
  ink:"radial-gradient(ellipse 60% 40% at 30% 35%,rgba(255,255,255,.14),transparent 70%),radial-gradient(ellipse 50% 30% at 70% 72%,rgba(255,255,255,.1),transparent 70%)",
  ruby:"conic-gradient(from 22deg at 50% 50%,rgba(255,255,255,.3),rgba(0,0,0,.18),rgba(255,255,255,.22),rgba(0,0,0,.25),rgba(255,255,255,.3),rgba(0,0,0,.18),rgba(255,255,255,.22),rgba(0,0,0,.25),rgba(255,255,255,.3))",
  mint:"radial-gradient(ellipse 22% 10% at 26% 28%,rgba(255,255,255,.45),transparent 75%),radial-gradient(ellipse 22% 10% at 74% 72%,rgba(255,255,255,.4),transparent 75%)",
  sakura:"radial-gradient(circle at 24% 26%,rgba(255,255,255,.9) 0 2.5px,transparent 3px),radial-gradient(circle at 76% 30%,rgba(255,255,255,.8) 0 2px,transparent 2.6px),radial-gradient(circle at 30% 78%,rgba(255,255,255,.8) 0 2px,transparent 2.6px),radial-gradient(circle at 72% 74%,rgba(255,150,190,.8) 0 2.5px,transparent 3px)",
  ocean:"repeating-radial-gradient(ellipse 120% 60% at 50% 130%,transparent 0 5px,rgba(255,255,255,.28) 5px 6.5px,transparent 6.5px 11px)",
  pumpkin:"repeating-linear-gradient(90deg,rgba(110,35,0,.28) 0 2px,transparent 2px 9px)",
  xmas:"repeating-linear-gradient(45deg,rgba(212,42,42,.85) 0 3px,transparent 3px 7px)",
  cyber:"linear-gradient(rgba(150,110,255,.2) 1px,transparent 1px) 0 0/7px 7px,linear-gradient(90deg,rgba(150,110,255,.2) 1px,transparent 1px) 0 0/7px 7px",
  fire:"radial-gradient(circle at 30% 72%,rgba(255,120,30,.75),transparent 38%),radial-gradient(circle at 74% 28%,rgba(255,80,0,.6),transparent 34%),radial-gradient(circle at 60% 60%,rgba(255,210,90,.35),transparent 25%)"};
FLAT_TEX.emerald=FLAT_TEX.sapphire=FLAT_TEX.ruby;
FLAT_TEX.starlight="radial-gradient(circle at 24% 30%,#fff 0 1.2px,transparent 2px),radial-gradient(circle at 72% 24%,#cfe0ff 0 1px,transparent 1.8px),radial-gradient(circle at 62% 74%,#fff 0 1.2px,transparent 2px),radial-gradient(circle at 30% 78%,#ffe9a8 0 1px,transparent 1.8px),linear-gradient(118deg,transparent 0 28%,rgba(190,215,255,.5) 29% 30%,transparent 31%)";
FLAT_TEX.nova="radial-gradient(circle at 40% 42%,rgba(255,255,240,.95) 0 8%,rgba(255,200,110,.7) 20%,rgba(255,90,150,.4) 48%,transparent 75%),repeating-conic-gradient(from 10deg at 40% 42%,rgba(255,240,200,.35) 0 4deg,transparent 4deg 22deg)";
// what moves over each themed felt
function feltLayer(fx){
  const n=(k,f)=>Array.from({length:k},(_,i)=>f(i)).join(""),r=(a,b)=>(a+Math.random()*(b-a)).toFixed(1),nap='<i class="nap"></i>',vg='<i class="vg"></i>';
  switch(fx){
  case"navy":case"wine":case"violet":return`<div class="fz fz-plain fz-${fx}">${nap}<i class="em"></i><i class="stc"></i><i class="sh"></i>${vg}</div>`;
  case"gold":return`<div class="fz fz-gold">${nap}<i class="sb"></i><i class="fr"></i>${n(9,i=>`<i class="sp" style="--x:${r(5,92)}%;--y:${r(8,86)}%;--dl:-${r(0,3.6)}s;scale:${r(.5,1.1)}"></i>`)}${vg}</div>`;
  case"stars":return'<div class="gx"><i class="neb"></i><i class="mw"></i><i class="st s1"></i><i class="st s2"></i><i class="st s3"></i><i class="pl"></i><i class="sh"></i><i class="sh h2"></i></div>';
  case"sakura":return`<div class="fz fz-sakura">${nap}<i class="lt"></i><i class="br"></i><i class="br b2"></i>${n(12,i=>`<i class="pt${i%4?"":" p2"}" style="--x:${r(0,100)}%;--d:${r(6,11)}s;--dl:-${r(0,10)}s;scale:${r(.7,1.3)}"></i>`)}${vg}</div>`;
  case"ocean":return`<div class="fz fz-ocean"><i class="cs c1"></i><i class="cs c2"></i><i class="ry"></i><i class="fs"></i><i class="fs f2"></i><i class="wv w1"></i><i class="wv w2"></i>${n(7,i=>`<i class="bb" style="--x:${r(4,94)}%;--s:${r(3,7)}px;--d:${r(5,9)}s;--dl:-${r(0,9)}s"></i>`)}${vg}</div>`;
  case"halloween":return`<div class="fz fz-halloween">${nap}<i class="mn"></i><i class="pk"></i><i class="fog f1"></i><i class="fog f2"></i><i class="gl g1"></i><i class="gl g2"></i><i class="web"></i><i class="bt b1"></i><i class="bt b2"></i>${vg}</div>`;
  case"xmas":return`<div class="fz fz-xmas">${nap}<i class="sn s1"></i><i class="sn s2"></i>${n(5,i=>`<i class="fk" style="--x:${r(4,92)}%;--s:${r(9,15)}px;--d:${r(8,14)}s;--dl:-${r(0,13)}s"></i>`)}<i class="hl"></i><i class="hl h2"></i><i class="lt"></i></div>`;
  case"cyber":return'<div class="fz fz-cyber"><i class="sun"></i><i class="sky"></i><i class="gd"></i><i class="hz"></i><i class="sc"></i><i class="gl g1"></i><i class="gl g2"></i><i class="hud"></i></div>';
  case"royal":return`<div class="fz fz-royal">${nap}<i class="lr"></i><i class="cr"></i><i class="cn"></i>${n(6,i=>`<i class="gt" style="--x:${[3,50,97,3,50,97][i]}%;--y:${i<3?"4px":"calc(100% - 4px)"};--dl:-${r(0,4.4)}s"></i>`)}<i class="sh"></i></div>`;
  case"jewel":return`<div class="fz fz-jewel">${nap}<i class="fc"></i><i class="pr"></i><i class="fr"></i>${n(9,i=>`<i class="gm" style="--x:${r(6,90)}%;--y:${r(8,86)}%;--dl:-${r(0,3.2)}s;--c:${["#9be7ff","#5fe0a8","#ff7aa8","#ffd36a","#c69bff"][i%5]}"></i>`)}</div>`;
  }
  return"";
}
function syncGalaxy(v){
  const fx=[...FELT_FX].find(x=>v.el.classList.contains("ft-"+x)),html=feltLayer(fx),host=v.tray.classList.contains("c3")&&v.felt?v.felt:v.tray;
  if(!html){if(v.gx){v.gx.remove();v.gx=null}return}
  if(!v.gx||v.gx.dataset.fx!==fx){if(v.gx)v.gx.remove();const t=document.createElement("div");t.innerHTML=html;v.gx=t.firstChild;v.gx.dataset.fx=fx}
  if(v.gx.parentNode!==host)host.prepend(v.gx);
}
// dice and felt too close in brightness: outline the dice (light outline on dark dice, dark on light)
const lum=h=>{const n=parseInt(h.slice(1),16),c=[n>>16&255,n>>8&255,n&255].map(x=>{x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)});return .2126*c[0]+.7152*c[1]+.0722*c[2]};
function outlineFor(dc,d,f){
  const rc=rootCols(),ds=dc?d.bg.map(x=>hex(x,null)).filter(Boolean):[hex(rc.die,"#fbf8f1")],fs=f&&hex(f.a,null)&&hex(f.b,null)?[f.a,f.b]:[hex(rc.felt,"#165a4d"),hex(rc.felt2,"#0c3a32")];
  const L1=ds.reduce((s,x)=>s+lum(x),0)/ds.length,L2=fs.reduce((s,x)=>s+lum(x),0)/fs.length;
  const ratio=(Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05);
  return ratio<2.6?(L1<.3?"l":"d"):"";
}
function applyLook(v,lk){
  const d=lk&&lk.dice,f=lk&&lk.felt,dc=d?diceCSS(d):null;
  const key=JSON.stringify([dc,f&&[hex(f.a,""),hex(f.b,""),f.fx]]);
  if(v.lookKey===key)return;v.lookKey=key;v.look=lk&&{dice:dc?d:null,felt:f};
  const st=v.el.style;
  if(dc){st.setProperty("--die",dc.bg);st.setProperty("--pip",dc.pip);st.setProperty("--pipred",dc.red);if(dc.ring){st.setProperty("--pipring",dc.ring);st.setProperty("--pipringw","1.5px")}else{st.removeProperty("--pipring");st.removeProperty("--pipringw")}}else for(const k of["--die","--pip","--pipred","--pipring","--pipringw"])st.removeProperty(k);
  const a=f&&hex(f.a,null),b=f&&hex(f.b,null);
  if(a&&b){st.setProperty("--felt",a);st.setProperty("--felt2",b)}else{st.removeProperty("--felt");st.removeProperty("--felt2")}
  for(const x of FELT_FX)v.el.classList.toggle("ft-"+x,!!(a&&b&&feltFx(f)===x));
  for(const x of DICE_FX)v.el.classList.toggle("dx-"+x,!!(dc&&d.fx===x));
  v.outline=outlineFor(dc,d,a&&b?f:null);v.el.classList.toggle("dxo-l",v.outline==="l");v.el.classList.toggle("dxo-d",v.outline==="d");
  syncGalaxy(v);
  v.rest=null;   // redraw the resting 3D dice with the new colors
}
async function fetchWins(){
  winsT=0;
  if(!ACC.sb){if(!ACC.failed&&winsWant.size)winsT=setTimeout(fetchWins,1500);return}
  const ids=[...winsWant];winsWant.clear();if(!ids.length)return;
  for(const u of ids){const c=winsCache.get(u);winsCache.set(u,Object.assign({w:0,lk:null},c,{t:Date.now()}))}
  try{
    ACC.sb.rpc("levels_of",{ids}).then(r=>{let ch=false;for(const x of r&&r.data||[]){const c=winsCache.get(x.user_id);if(c&&c.lv!==x.lv){c.lv=x.lv;ch=true}}if(ch){render();refreshNames();if(LC){lcRenderWho();if(LC.msgs.length)lcRender()}}},()=>{});
    const {data,error}=await ACC.sb.rpc("oc_looks_of",{ids});if(error)throw error;
    let ch=false;
    for(const r of data||[]){
      const c=winsCache.get(r.user_id),lk={nick:r.nick,title:r.title,cback:r.cback,cface:r.cface},ks=JSON.stringify(lk);
      if(!c||c.w!==r.wins||c.lks!==ks)ch=true;
      winsCache.set(r.user_id,{w:r.wins,t:Date.now(),lk,lks:ks,lkv:c&&c.lkv,lv:c&&c.lv});
    }
    if(ch){render();refreshNames();if(LC){lcRenderWho();if(LC.msgs.length)lcRender()}}
  }catch(e){}
}
function setAcct(sess){
  const su=sess&&sess.user,u=su&&!su.is_anonymous?su:null,uid=u?u.id:null;   // an anonymous session is only for voting
  ACC.username=u?((u.user_metadata&&u.user_metadata.username)||(u.email||"").split("@")[0]):null;
  if(uid===ACC.uid)return;
  ACC.uid=uid;ACC.nickSent=null;acctCidSync();setTimeout(checkAdmin,0);if(ACC.ready){setTimeout(checkBan,0);if(uid){setTimeout(()=>claimAch([]),1500);setTimeout(attendTick,1200)}}setTimeout(frLoad,uid?1600:0);setTimeout(siteLoadAcct,uid?900:0);
  if(T)T.presence({uid}).catch(()=>{});
  try{render()}catch(e){}
}
if(!new URLSearchParams(location.search).has("nodb"))
  import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm").then(async({createClient})=>{
    ACC.sb=createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,storageKey:"yd-auth"}});
    const {data}=await ACC.sb.auth.getSession();
    setAcct(data&&data.session);
    ACC.sb.auth.onAuthStateChange((ev,sess)=>setTimeout(()=>setAcct(sess),0));
    ACC.ready=true;acctUI();loadWords();checkBan();wrapInit();lcStart();loadAdmins();if(ACC.uid)setTimeout(()=>claimAch([]),3000);setTimeout(attendTick,2000);setTimeout(frLoad,2200);if(ACC.uid)setTimeout(siteLoadAcct,1200);
  }).catch(()=>{ACC.failed=true;acctUI();lcInputState()});
else{ACC.failed=true}
// keep the nickname shown on the rankings up to date
function syncNick(){
  if(!ACC.sb||!ACC.uid||!myName||ACC.nickSent===myName)return;
  ACC.nickSent=myName;ACC.sb.from("profiles").update({nick:myName}).eq("id",ACC.uid).then(({error})=>{if(error&&/nick taken|duplicate|unique/i.test(error.message))toast("이 닉네임은 다른 회원이 쓰고 있어서 기록에는 저장하지 않았어요.")},()=>{});
}
/* Nicknames don't repeat: not another member's nickname or ID (checked by the database), and not
   the name of someone else who is on the site right now (lounge presence). */
async function nickProblem(n){
  n=String(n||"").trim();if(!n)return null;const low=n.toLowerCase();
  if(LC&&LC.people.some(x=>x.cid!==myCid&&String(x.name).toLowerCase()===low))return"지금 접속 중인 사람이 쓰고 있는 닉네임이에요. 다른 닉네임을 써 주세요.";
  if(!ACC.sb)return null;
  try{const {data,error}=await ACC.sb.rpc("nick_taken",{n});if(!error&&data===true)return"이미 사용 중인 닉네임이에요. 다른 닉네임을 써 주세요."}catch(e){}
  return null;
}
function acctUI(){
  if(LC&&LC.ch){lcTrack();lcInputState()}
  const el=$("acctBox");let h;
  if(ACC.failed)h='<span class="who note">전적 서버에 연결하지 못했어요. 게임은 그대로 할 수 있어요.</span>';
  else if(!ACC.ready)h='<span class="who note">전적 서버에 연결하는 중…</span>';
  else if(!ACC.uid)h='<span class="who note">로그인하면 전적과 순위, 메달이 남아요.</span><div class="acts"><button class="btn small" type="button" data-a="login">로그인 / 가입</button><button class="btn ghost small" type="button" data-a="ranks">순위</button></div>';
  else{const w=winsOf(ACC.uid);h=`<span class="who"><button class="plink" type="button" data-raw="1" data-prof="${ACC.uid}" title="내 프로필 보기"><b>${esc(ACC.username)}</b></button>${lvHTML(lvOfUid(ACC.uid))}${medalHTML(w)} <span class="note">· 통산 ${w}승</span></span><span class="links">${ACC.admin?'<button class="tlink" type="button" data-a="admin">관리</button>':""}<button class="tlink" type="button" data-a="logout">로그아웃</button></span><div class="acts"><button class="btn small" type="button" data-prof="${ACC.uid}">마이페이지</button><button class="btn ghost small" type="button" data-a="shop">상점</button><button class="btn ghost small" type="button" data-a="ranks">순위</button></div>`}
  if(h!==ACC.shown){ACC.shown=h;el.innerHTML=h}
  if(ACC.uid&&mode==="online"&&G)syncNick();
  reportTick();
}
$("acctBox").addEventListener("click",e=>{
  const a=e.target.closest("button")&&e.target.closest("button").dataset.a;
  if(a==="login")openAcct();
  else if(a==="ranks")openRanks();
  else if(a==="shop")openShop();
  else if(a==="admin")openAdmin();
  else if(a==="logout"&&ACC.sb){ACC.sb.auth.signOut().then(()=>toast("로그아웃했어요."),()=>{})}
});
function openAcct(){$("acctMsg").textContent="";$("acct").hidden=false;setTimeout(()=>$("acctId").focus(),30)}
function acctErr(e){
  const m=String(e&&(e.message||e.msg)||e||"");
  if(/invalid login credentials/i.test(m))return"아이디나 비밀번호가 맞지 않아요.";
  if(/already registered|already exists/i.test(m))return"이미 있는 아이디예요. 다른 아이디를 써 주세요.";
  if(/password/i.test(m)&&/(least|short|weak|characters)/i.test(m))return"비밀번호는 6자 이상이어야 해요.";
  if(/rate limit|too many/i.test(m))return"시도가 너무 많아요. 잠시 후 다시 해 주세요.";
  if(/database error/i.test(m))return"가입하지 못했어요. 이미 있는 아이디일 수 있어요.";
  return"연결 문제로 실패했어요. 잠시 후 다시 해 주세요.";
}
let acctBusy=false;
async function acctGo(sign){
  if(acctBusy)return;
  if(!ACC.sb){$("acctMsg").textContent="전적 서버에 아직 연결되지 않았어요.";return}
  const id=$("acctId").value.trim().toLowerCase(),pw=$("acctPw").value;
  if(!/^[a-z0-9_]{3,16}$/.test(id)){$("acctMsg").textContent="아이디는 영문 소문자, 숫자, _ 로 3~16자예요.";$("acctId").focus();return}
  if(pw.length<6){$("acctMsg").textContent="비밀번호는 6자 이상이어야 해요.";$("acctPw").focus();return}
  acctBusy=true;$("acctMsg").textContent=sign?"가입하는 중…":"로그인하는 중…";
  try{
    const nick=(myName||$("nick").value.trim()).slice(0,12)||null;
    if(sign){
      const [idT,nkT]=await Promise.all([ACC.sb.rpc("nick_taken",{n:id}).then(r=>r.data===true,()=>false),nick?ACC.sb.rpc("nick_taken",{n:nick}).then(r=>r.data===true,()=>false):false]);
      if(idT){$("acctMsg").textContent="이미 쓰이고 있는 아이디예요. 다른 아이디를 써 주세요.";acctBusy=false;return}
      if(nkT){$("acctMsg").textContent="닉네임이 이미 사용 중이에요. 첫 화면에서 닉네임을 바꾼 뒤 가입해 주세요.";acctBusy=false;return}
    }
    const r=sign?await ACC.sb.auth.signUp({email:id+SB_MAIL,password:pw,options:{data:{username:id,nick}}})
               :await ACC.sb.auth.signInWithPassword({email:id+SB_MAIL,password:pw});
    if(r.error)throw r.error;
    if(!r.data||!r.data.session)throw new Error("no session");
    setAcct(r.data.session);
    $("acct").hidden=true;$("acctPw").value="";
    toast(sign?"가입했어요! 이제 온라인 대전 기록이 남아요.":"로그인했어요.");
  }catch(e){$("acctMsg").textContent=acctErr(e)}
  acctBusy=false;
}
$("acctDoLogin").onclick=()=>acctGo(false);
$("acctDoSign").onclick=()=>acctGo(true);
$("acctPw").addEventListener("keydown",e=>{if(e.key==="Enter")acctGo(false)});
$("acctId").addEventListener("keydown",e=>{if(e.key==="Enter")$("acctPw").focus()});
$("acctClose").onclick=()=>{$("acct").hidden=true};
$("acct").addEventListener("click",e=>{if(e.target.id==="acct")$("acct").hidden=true});
// record the result once per game (online games with at least two logged-in players)
function gameKey(){return code+":"+G.gid}
// when a game ends, everyone (logged in or not) re-reads the players' win counts a little later,
// once the players have had time to report
const overSeen=new Set();
function refreshWinsAfter(){
  if(mode!=="online"||!G||G.phase!=="over"||!Array.isArray(G.final))return;
  const k=gameKey();if(overSeen.has(k))return;overSeen.add(k);
  const ids=G.final.map(f=>f.uid).filter(isUUID);if(!ids.length)return;
  // (mark them stale rather than forgetting them: forgetting also dropped their dice and felt
  // looks until the new answer came back, so the skins blinked off for a moment)
  for(const d of [5000,15000])setTimeout(()=>{for(const u of ids){const c=winsCache.get(u);if(c)c.t=0;winsOf(u)}},d);
}
// 봇전: 나만 볼 수 있는 기록 (증인이 없어 순위·메달에는 쓰지 않는다)
const roomBotGame=()=>mode==="online"&&!!G&&Array.isArray(G.final)&&G.final.length>1&&G.final.filter(f=>!isBot(f.cid)).length===1;
function practiceTick(){
  if(!(mode==="ai"||roomBotGame())||!G||G.phase!=="over"||!Array.isArray(G.final)||!ACC.sb||!ACC.uid)return;
  const me=G.final.find(f=>f.cid===myCid);if(!me)return;
  const k=mode==="ai"?"ai:"+G.gid:"bots:"+gameKey();
  const lvs=G.players.filter(p=>isBot(p.cid)).map(p=>p.lv),lvl=mode==="ai"?botLevel:lvs.includes("hard")?"hard":lvs.includes("normal")?"normal":"easy";if(ACC.reported.has(k))return;ACC.reported.add(k);
  if(store.get("oc-rep-"+k)){ACC.rec[k]="ok";return}
  const row={game_key:k,level:lvl,bots:Math.max(1,Math.min(3,G.final.length-1)),rank:me.rank,cards:Math.min(60,me.cards)};ACC.rec[k]="saving";
  ACC.sb.from("oc_practice").insert(row).then(({error})=>{
    if(error&&error.code!=="23505"){ACC.rec[k]=/too fast/.test(error.message||"")?"fast":"fail";renderOver();return}
    store.set("oc-rep-"+k,"1");ACC.rec[k]="ok";renderOver();
  },()=>{ACC.rec[k]="fail";renderOver()});
}
function practiceKey(){return mode==="ai"&&G?"ai:"+G.gid:roomBotGame()?"bots:"+gameKey():""}
function reportTick(){
  refreshWinsAfter();practiceTick();achTick();
  if(mode!=="online"||!G||G.phase!=="over"||!Array.isArray(G.final)||!ACC.sb||!ACC.uid)return;
  const k=gameKey();if(ACC.reported.has(k))return;
  ACC.reported.add(k);
  if(store.get("oc-rep-"+k)){ACC.rec[k]="ok";return}
  const me=G.final.find(f=>f.cid===myCid);
  if(!me||me.uid!==ACC.uid){ACC.rec[k]="none";return}
  // people only, ranked among themselves (bots don't count for records)
  const ppl=G.final.filter(f=>!isBot(f.cid)).sort((a,b)=>a.rank-b.rank),n=ppl.length,rows=[];
  ppl.forEach((f,i)=>{if(isUUID(f.uid)&&!rows.some(r=>r.subject===f.uid))rows.push({game_id:k,subject:f.uid,rank:i+1,players:n,cards:Math.min(60,f.cards),bankrupt:!!f.bust})});
  if(n<2||rows.length<2){ACC.rec[k]="solo";renderOver();return}
  ACC.rec[k]="saving";
  ACC.sb.from("oc_reports").insert(rows).then(({error})=>{
    if(error&&error.code!=="23505"){ACC.rec[k]="fail";ACC.reported.delete(k);renderOver();return}
    store.set("oc-rep-"+k,"1");ACC.rec[k]="ok";renderOver();
  },()=>{ACC.rec[k]="fail";renderOver()});
}
function recNote(){
  if(ACC.failed)return"";
  const pk=practiceKey();
  if(pk){
    if(!ACC.uid)return"로그인하면 봇전도 마이페이지에 기록돼요.";
    const st=ACC.rec[pk];
    return st==="ok"?"마이페이지에 기록했어요. 나만 볼 수 있고, 기록판과 순위에는 들어가지 않아요."
      :st==="saving"?"기록하는 중…":st==="fast"?"너무 빨리 끝난 판이라 기록하지 않았어요.":st==="fail"?"기록하지 못했어요. 인터넷 연결을 확인해 주세요.":"";
  }
  if(mode!=="online"||!G)return"";
  if(!ACC.uid)return"로그인하면 다음 판부터 전적이 남아요.";
  const st=ACC.rec[gameKey()];
  return st==="ok"?"전적을 저장했어요. 같은 판의 다른 로그인 참가자도 저장하면 순위에 반영돼요."
    :st==="saving"?"전적을 저장하는 중…"
    :st==="solo"?"로그인한 참가자가 2명 이상인 판만 기록돼요."
    :st==="fail"?"전적을 저장하지 못했어요. 인터넷 연결을 확인해 주세요."
    :st==="none"?"게임 시작 뒤에 로그인해서 이번 판은 기록되지 않았어요.":"";
}
// rankings
/* Which day / week / month / year a ranking tab covers, in Korean time (weeks start on Monday, as
   the database counts them). A week belongs to the month its Thursday falls in, so the week of
   Dec 29 ~ Jan 4 is "1월 1주차"; its number counts the Thursdays of that month. */
function periodLabel(p){
  const k=new Date(Date.now()+9*3600e3),D=(d,o)=>new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()+o));
  const md=d=>`${d.getUTCMonth()+1}.${d.getUTCDate()}`,day="일월화수목금토"[k.getUTCDay()];
  if(p==="day")return`${k.getUTCMonth()+1}월 ${k.getUTCDate()}일 (${day}) 기록이에요.`;
  if(p==="week"){const mon=D(k,-((k.getUTCDay()+6)%7)),thu=D(mon,3),sun=D(mon,6),n=Math.ceil(thu.getUTCDate()/7);
    return`${thu.getUTCMonth()+1}월 ${n}주차 · ${md(mon)} ~ ${md(sun)} 기록이에요.`}
  if(p==="month")return`${k.getUTCFullYear()}년 ${k.getUTCMonth()+1}월 기록이에요.`;
  if(p==="year")return`${k.getUTCFullYear()}년 기록이에요.`;
  return"처음부터 지금까지의 기록이에요.";
}
let rPeriod="week",rMode="wins";
function openRanks(m){if(m)rMode=m;$("ranks").hidden=false;setRMode(rMode)}
function setRMode(m){rMode=m;document.querySelectorAll("#rMode [data-rmode]").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.rmode===m)));
  $("rBest").hidden=m!=="best";$("rWins").hidden=m!=="wins";if(m==="best")loadRec(recPeriod);else loadRanks(rPeriod)}
async function loadRanks(p){
  rPeriod=p;document.querySelectorAll("#rTabs input").forEach(i=>i.checked=i.value===p);$("rLabel").textContent=periodLabel(p);
  const body=$("ranksBody");
  if(!ACC.sb){body.innerHTML='<p class="note">전적 서버에 연결하지 못했어요.</p>';return}
  body.innerHTML='<p class="note">불러오는 중…</p>';
  try{
    const rq=opsRankQ(p),{data,error}=await (rq?rq.q:ACC.sb.rpc("oc_leaderboard",{period:p}));if(error)throw error;
    if(rPeriod!==p||(rq&&rq.k!==opsRankKey()))return;
    if(!data||!data.length){body.innerHTML='<p class="note">아직 기록이 없어요. 로그인한 친구들과 한 판 해 보세요!</p>';return}
    
    body.innerHTML=`<table class="rtab"><thead><tr><th>#</th><th>이름</th><th class="num">1등</th><th class="num">판</th><th class="num">평균 등수</th></tr></thead><tbody>${data.map((r,i)=>`<tr class="${r.user_id===ACC.uid?"mine":""}"><td class="num">${i+1}</td><td class="nm">${plink(r.user_id,r.name)}${medalHTML(r.total_wins)}${adminTag(r.user_id)}</td><td class="num">${r.wins}</td><td class="num">${r.games}</td><td class="num">${Number(r.avg_rank).toFixed(1)}</td></tr>`).join("")}</tbody></table>`;
  }catch(e){if(rPeriod===p)body.innerHTML='<p class="note">순위를 불러오지 못했어요. 잠시 후 다시 해 주세요.</p>'}
}
$("rTabs").addEventListener("change",e=>{if(e.target.name==="rperiod")loadRanks(e.target.value)});
$("rMode").addEventListener("click",e=>{const b=e.target.closest("[data-rmode]");if(b)setRMode(b.dataset.rmode)});
$("ranksClose").onclick=()=>{$("ranks").hidden=true};
$("ranks").addEventListener("click",e=>{if(e.target.id==="ranks")$("ranks").hidden=true});
$("overRanks").onclick=()=>openRanks();

/* ---------- lobby records board and player profiles ---------- */
function plink(uid,name){return isUUID(uid)?`<button class="plink" type="button" data-prof="${uid}">${nickHTML(name,lookOfUid(uid))}</button>`:esc(name)}
const p2=n=>String(n).padStart(2,"0");
function shortWhen(s,period){const d=new Date(s);return period==="day"?`${p2(d.getHours())}:${p2(d.getMinutes())}`:`${d.getMonth()+1}.${d.getDate()}`}
let recPeriod="week",recSeq=0,recData=null;
let refreshT=0;function refreshNames(){clearTimeout(refreshT);refreshT=setTimeout(()=>{document.querySelectorAll(".plink[data-prof]").forEach(b=>{if(b.dataset.raw)return;const lk=lookOfUid(b.dataset.prof),h=nickHTML(b.textContent,lk);if(b.innerHTML!==h)b.innerHTML=h})},50)}
async function loadRec(p){
  recPeriod=p;document.querySelectorAll("#recTabs input").forEach(i=>i.checked=i.value===p);$("recLabel").textContent=periodLabel(p);
  const body=$("recBody"),seq=++recSeq;
  if(!ACC.sb){body.innerHTML='<p class="note">전적 서버에 연결하지 못했어요.</p>';return}
  if(!body.querySelector("table"))body.innerHTML='<p class="note">불러오는 중…</p>';
  try{
    const {data,error}=await ACC.sb.rpc("period_records",{period:p});if(error)throw error;
    if(seq!==recSeq)return;
    const name={day:"오늘은",week:"이번 주는",month:"이번 달은",year:"올해는"}[p];
    if(!data||!data.length){body.innerHTML=`<p class="note">${name} 아직 기록이 없어요. 로그인한 친구들과 한 판 해 보세요!</p>`;return}
    
    recData=data;
    body.innerHTML=`<table class="rtab"><thead><tr><th>#</th><th>이름</th><th class="num">최고점</th><th class="num">${p==="day"?"시각":"날짜"}</th><th class="num">판</th></tr></thead><tbody>${data.map((r,i)=>`<tr class="pl${i+1}${r.user_id===ACC.uid?" mine":""}"><td class="num rk">${i+1}</td><td class="nm">${plink(r.user_id,r.name)}${medalHTML(r.total_wins)}${adminTag(r.user_id)}</td><td class="num big">${r.best}</td><td class="num when">${shortWhen(r.best_at,p)}</td><td class="num">${r.games}</td></tr>`).join("")}</tbody></table>`;
  }catch(e){if(seq===recSeq)body.innerHTML='<p class="note">기록을 불러오지 못했어요. 잠시 후 다시 해 주세요.</p>'}
}
$("recTabs").addEventListener("change",e=>{if(e.target.name==="recperiod")loadRec(e.target.value)});

let profSeq=0;
/* ---------- lounge chat: everyone on the site, over Supabase Realtime (a websocket, so no TURN) ----------
   Who is online comes from Realtime presence; messages are rows in lobby_chat (the database checks
   words, links, numbers and flooding; we also mask words before sending and when showing). */
var LC={ch:null,msgs:[],people:[],busy:false,last:"",trackT:0};
/* 친구 목록·접속자에 보이는 "어디에 있는지". 요트 다이스 밖의 게임은 게임 이름을 붙여요(3D 게임 쪽 친구 목록에도 그대로 보임). */
function lcWhere(){const gn=ACH_GAME==="yacht"?"":(GAME_NAME[ACH_GAME]||"");if(opsOnVoyage())return"요트 로그라이크 하는 중";if(mode==="online")return gn?gn+" 하는 중":"게임 중";if(mode==="ai")return gn?gn+" 봇전 중":"봇전 중";if(typeof s3rg==="function"&&s3rg())return"요트 로그라이크 첫 화면";return gn?gn+" 첫 화면":"로비"}
function lcTrackInfo(){let away=false;try{away=FR.away}catch(e){}return{name:(myName||$("nick").value.trim()||"손님").slice(0,12),uid:ACC.uid||null,where:lcWhere(),g:ACH_GAME,away,rc:opsRoomCode(),ph:opsRoomCode()&&G?String(G.phase||""):"",ns:HUBNS,at:Date.now()}}
// the presence update is remembered as sent only when the server says ok (it can time out while
// the connection re-joins, e.g. right after logging in); otherwise it is tried again
function lcTrack(){if(!LC.ch||LC.trackT)return;LC.trackT=setTimeout(()=>{LC.trackT=0;const inf=lcTrackInfo(),k=JSON.stringify([inf.name,inf.uid,inf.where,inf.away,inf.rc,inf.ph]);if(k===LC.last)return;LC.last=k;
  Promise.resolve(LC.ch.track(inf)).then(r=>{if(r!=="ok"){if(LC.last===k)LC.last="";setTimeout(lcTrack,3000)}},()=>{if(LC.last===k)LC.last="";setTimeout(lcTrack,3000)})},400)}
function lcStart(){
  if(!ACC.sb||LC.ch)return;
  LC.ch=ACC.sb.channel("lounge",{config:{presence:{key:myCid}}});
  LC.ch.on("presence",{event:"sync"},()=>{
    const st=LC.ch.presenceState(),list=[];
    for(const [k,arr] of Object.entries(st)){const x=arr[arr.length-1];if(x)list.push({cid:k,name:maskBad(String(x.name||"손님").slice(0,12)),uid:isUUID(x.uid)?x.uid:null,where:typeof x.where==="string"?x.where.slice(0,16):"",g:typeof x.g==="string"?x.g.slice(0,12):"yacht",away:x.away===true,rc:typeof x.rc==="string"&&/^[A-Z0-9]{4}$/.test(x.rc)&&(x.ns||"")===HUBNS?x.rc:"",ph:typeof x.ph==="string"?x.ph.slice(0,8):"",rg:isInt(x.rg,1,9999)&&(x.ns||"")===HUBNS?x.rg:0})}
    LC.people=list.sort((a,b)=>(b.cid===myCid)-(a.cid===myCid)||a.name.localeCompare(b.name));lcRenderWho();
  });
  LC.ch.on("broadcast",{event:"freq"},m=>frOnSay("freq",m&&m.payload));
  LC.ch.on("broadcast",{event:"fok"},m=>frOnSay("fok",m&&m.payload));
  LC.ch.on("broadcast",{event:"look"},m=>{const u=m&&m.payload&&m.payload.uid;if(!isUUID(u))return;const c=winsCache.get(u);if(c)c.t=0;winsOf(u)});
  LC.ch.on("postgres_changes",{event:"INSERT",schema:"public",table:"lobby_chat"},p=>{const r=p.new;if(r&&!LC.msgs.some(m=>m.id===r.id)){LC.msgs.push(r);if(LC.msgs.length>80)LC.msgs.shift();lcRender(true);opsLcIn(r)}});
  LC.ch.on("postgres_changes",{event:"DELETE",schema:"public",table:"lobby_chat"},p=>{const id=p.old&&p.old.id;if(id){LC.msgs=LC.msgs.filter(m=>m.id!==id);lcRender()}});
  LC.ch.subscribe(st=>{if(st==="SUBSCRIBED"){LC.last="";lcTrack();lcLoad()}});
  lcInputState();
}
async function lcLoad(){
  const {data,error}=await ACC.sb.from("lobby_chat").select("id,user_id,name,body,created_at").order("created_at",{ascending:false}).limit(50);
  if(error)return;const have=new Set((data||[]).map(m=>m.id));
  LC.msgs=(data||[]).concat(LC.msgs.filter(m=>!have.has(m.id))).sort((a,b)=>a.created_at<b.created_at?-1:a.created_at>b.created_at?1:a.id-b.id).slice(-80);lcRender(true);
}
function lcRender(stick){
  const ul=$("lcMsgs");if(!ul)return;const atEnd=ul.scrollHeight-ul.scrollTop-ul.clientHeight<40;
  if(!LC.msgs.length){ul.innerHTML='<li class="empty">아직 대화가 없어요. 먼저 인사해 보세요!</li>';return}
  ul.innerHTML=LC.msgs.filter(m=>!opsBlocked(m.user_id)).map(m=>{const d=new Date(m.created_at),t=`${d.getMonth()+1}/${d.getDate()} ${p2(d.getHours())}:${p2(d.getMinutes())}`;
    return`<li class="${m.user_id===ACC.uid?"mine":""}"><span class="n">${plink(m.user_id,maskBad(m.name||"손님"))}${lvHTML(lvOfUid(m.user_id))}${medalHTML(winsOf(m.user_id))}${adminTag(m.user_id)}</span>${msgHTML(maskBad(m.body))}<span class="t">${t}</span>${ACC.admin?`<button class="del" type="button" data-lcdel="${m.id}" title="지우기">✕</button>`:""}</li>`}).join("");
  if(stick||atEnd)ul.scrollTop=ul.scrollHeight;
}
function lcRenderWho(){
  $("lcCount").textContent=LC.people.length;
  $("lcWhoList").innerHTML=LC.people.map(x=>`<li>${x.uid?plink(x.uid,x.name):esc(x.name)}${lvHTML(lvOfUid(x.uid))}${adminTag(x.uid)}${x.cid===myCid?' <span class="st">나</span>':""}${x.where&&x.where!=="로비"?` <span class="st">${esc(x.where)}</span>`:""}</li>`).join("")||'<li>아무도 없어요</li>';
}
function lcInputState(){
  const on=!!(ACC.sb&&ACC.uid&&!BAN.info);$("lcInput").disabled=!on;$("lcSend").disabled=!on;
  $("lcInput").placeholder=!ACC.sb?"채팅 서버에 연결하지 못했어요":!ACC.uid?"로그인하면 채팅할 수 있어요":BAN.info?"이용이 제한된 상태예요":"메시지를 입력해 주세요";
}
async function lcSend(from){
  if(LC.busy||!ACC.uid)return;const inp=from&&from.nodeType===1?from:$("lcInput"),raw=inp.value.replace(/\s+/g," ").trim().slice(0,100);if(!raw)return;
  const why=spamWhy(raw);if(why&&why!=="abuse"){toast(SPAM_MSG[why]);return}
  const body=maskBad(raw);if(body!==raw)toast("욕설이나 비속어는 *로 가려서 보내요.");
  LC.busy=true;
  const {error}=await ACC.sb.from("lobby_chat").insert({body});
  LC.busy=false;
  if(error){const m=String(error.message),sp=/spam:(\w+)/.exec(m);toast(sp?(sp[1]==="fast"?"조금 천천히 보내 주세요.":sp[1]==="dup"?"같은 말은 조금 있다가 다시 보내 주세요.":SPAM_MSG[sp[1]]||"보내지 못했어요."):/banned/.test(m)?"이용이 제한된 상태라 보낼 수 없어요.":"보내지 못했어요. 잠시 후 다시 해 주세요.");return}
  inp.value="";
}
$("lcSend").onclick=lcSend;
$("nick").addEventListener("change",async()=>{const n=$("nick").value.trim().slice(0,12);if(!n)return;const np=await nickProblem(n);if(np)$("homeMsg").textContent=np;else if(/닉네임/.test($("homeMsg").textContent))$("homeMsg").textContent=""});
$("nick").addEventListener("input",()=>lcTrack());
$("lcInput").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.isComposing){e.preventDefault();lcSend()}});
$("lcWho").onclick=()=>{const l=$("lcWhoList"),o=l.hidden;l.hidden=!o;$("lcWho").setAttribute("aria-expanded",String(o))};
$("lcMsgs").addEventListener("click",async e=>{const b=e.target.closest("[data-lcdel]");if(!b)return;if(!confirm("이 대화를 지울까요?"))return;const {error}=await ACC.sb.from("lobby_chat").delete().eq("id",+b.dataset.lcdel);if(error)toast("지우지 못했어요.")});
function wrapInit(){}
/* ---------- achievements ----------
   auto ones are judged by the database from the records; "feat" ones (things that happened in a
   game) are noticed here and sent at the end of the game. Each can be earned once. */
const ACH={done:new Set(),catalog:null,queue:[],showing:false};
const ACH_GAME="onecard";
// the game's result carries the feats each player earned (counted by the page that ran the game)
function achTick(){
  if(!G||G.phase!=="over"||!Array.isArray(G.final)||!ACC.sb||!ACC.uid)return;
  const k=(mode||"")+":"+G.gid;if(ACH.done.has(k))return;ACH.done.add(k);
  const me=G.final.find(f=>f.cid===myCid);if(!me)return;
  const feats=(Array.isArray(me.feats)?me.feats:[]).filter(x=>typeof x==="string"&&/^oc_[a-z0-9_]{2,20}$/.test(x));
  setTimeout(()=>claimAch(feats),3500);      // after this game's record is saved
  if(mode==="online")setTimeout(()=>claimAch([]),16000);   // once the others have confirmed the result
}
async function claimAch(feats){
  if(!ACC.sb||!ACC.uid)return;
  try{const {data,error}=await ACC.sb.rpc("claim_achievements",{feats});if(error||!Array.isArray(data))return;for(const a of data)ACH.queue.push(a);achShow()}catch(e){}
}
function achShow(){
  if(ACH.showing||!ACH.queue.length)return;ACH.showing=true;
  const a=ACH.queue.shift(),el=$("achPop");
  el.innerHTML=`<span class="ai" aria-hidden="true">🏆</span><span><small>${a.small||(a.hidden?"히든 업적 달성!":"업적 달성!")}</small><b>${esc(a.name)}</b></span><span class="ap">+${a.points}P</span>`;
  el.hidden=false;el.classList.remove("out");void el.offsetWidth;el.classList.add("in");
  if(ready())try{fanfare(.6)}catch(e){}
  setTimeout(()=>{el.classList.add("out");setTimeout(()=>{el.hidden=true;el.classList.remove("in","out");ACH.showing=false;achShow()},400)},3200);
}
async function achSection(uid,mine){
  try{
    if(!ACH.catalog){const r=await ACC.sb.from("achievements").select("id,name,descr,hidden,points,sort").eq("game","onecard").order("sort");if(r.error)throw r.error;ACH.catalog=r.data||[]}
    if(mine)await opsAchLoad();
    // how many of all users earned each one (re-read at most every 5 minutes); shown only on the ones earned
    const [u]=await Promise.all([ACC.sb.from("user_achievements").select("ach_id,at").eq("user_id",uid),
      ACH.rates&&Date.now()-ACH.ratesT<300000?null:ACC.sb.rpc("ach_rates",{g:ACH_GAME}).then(r=>{if(!r.error&&r.data&&typeof r.data==="object"){ACH.rates=r.data;ACH.ratesT=Date.now()}},()=>{})]);if(u.error)throw u.error;
    const rateTxt=id=>{const v=ACH.rates&&+ACH.rates[id];return v>0?`<small class="apct">전체 유저의 ${v<.1?"0.1% 미만":(v>=10?Math.round(v):v)+"%"}가 달성</small>`:""};
    const all=ACH.catalog,ids=new Set(all.map(a=>a.id)),got=new Map((u.data||[]).filter(r=>ids.has(r.ach_id)).map(r=>[r.ach_id,r.at]));
    const list=mine?all:all.filter(a=>got.has(a.id));
    const hiddenLeft=all.filter(a=>a.hidden&&!got.has(a.id)).length;
    return`<h3>업적 ${got.size} / ${all.length}</h3>${list.length?`<ul class="achl">${list.map(a=>{const on=got.has(a.id),secret=a.hidden&&!on;
      return`<li class="${on?"on":""}${a.hidden?" hid":""}"><span class="ai" aria-hidden="true">${on?"🏆":secret?"❔":"🔒"}</span><span class="at"><b>${secret?"???":esc(a.name)}</b><small>${secret?"히든 업적 · 조건은 달성하면 공개돼요":esc(a.descr)}</small>${on?rateTxt(a.id):mine&&!secret?opsAchBar(a.id):""}</span><span class="ap">${on?fmtDate(got.get(a.id)).slice(0,10):"+"+a.points+"P"}</span></li>`}).join("")}</ul>`:'<p class="note">아직 달성한 업적이 없어요.</p>'}${!mine&&hiddenLeft?`<p class="note" style="margin:0">숨겨진 업적이 ${hiddenLeft}개 더 있어요.</p>`:""}`;
  }catch(e){return'<h3>업적</h3><p class="note">업적을 불러오지 못했어요.</p>'}
}
/* ---------- moderation: ban check, reports, admin panel ---------- */
const BAN={info:null};
async function checkBan(){
  if(!ACC.sb)return;
  try{const {data,error}=await ACC.sb.rpc("checkin",{p_cid:myCid,p_name:myName||null});if(error)return;BAN.info=data||null}catch(e){return}
  const b=BAN.info;$("banned").hidden=!b;if(LC.ch)lcInputState();if(!b)return;
  $("banWhy").textContent=b.reason;$("banUntil").textContent=b.until?fmtDate(b.until)+"까지":"영구";
  if(mode){try{leave()}catch(e){}}
}
// the 방장 (or whoever does the table's chores) turns away restricted players and devices
const banChecked=new Map();let banSweepT=0,banSweepLater=0;
function banSweep(){
  if(!ACC.sb||mode!=="online"||!G||dutyCid()!==myCid)return;
  const cids=[],uids=[];
  for(const p of peers){const c=peerCid(p);if(!c||c===myCid)continue;const t=banChecked.get(c);if(t&&Date.now()-t<120000)continue;cids.push(c);const u=p.presence&&p.presence.uid;if(isUUID(u))uids.push(u)}
  if(!cids.length)return;
  const wait=8000-(Date.now()-banSweepT);
  if(wait>0){if(!banSweepLater)banSweepLater=setTimeout(()=>{banSweepLater=0;banSweep()},wait);return}
  banSweepT=Date.now();for(const c of cids)banChecked.set(c,Date.now());
  ACC.sb.rpc("banned_among",{cids,uids}).then(({data})=>{
    if(!Array.isArray(data)||!data.length||!G||mode!=="online"||dutyCid()!==myCid)return;
    const bad=new Set();for(const p of peers){const c=peerCid(p),u=p.presence&&p.presence.uid;if(c&&(data.includes(c)||(isUUID(u)&&data.includes("uid:"+u))))bad.add(c)}
    if(!bad.size)return;
    const ng=clone(G);ng.players=ng.players.filter(x=>!bad.has(x.cid));ng.banned=[...new Set([...(G.banned||[]),...bad])].slice(-50);
    if(ng.players.length)commitG(ng);
  },()=>{});
}
const REP={t:null,busy:false};
const REASON={abuse:"욕설·비매너",spam:"광고·스팸",cheat:"부정행위",nickname:"부적절한 닉네임",other:"기타"};
function openReport(t){
  REP.t=t;$("repWho").textContent=t.post?`게시글: "${t.name}"`:`신고할 사람: ${t.name}`;
  $("repDetail").value="";$("repMsg").textContent="";$("rep").hidden=false;
}
function reportContext(t){
  const lines=[];
  if(code)lines.push("방 "+code+(G&&G.title?` 「${G.title}」`:""));
  if(t.cid){const mine=chat.log.filter(m=>m.cid===t.cid).slice(-10);for(const m of mine)lines.push(new Date(m.t).toTimeString().slice(0,5)+" "+(m.name||"")+": "+m.x)}
  if(t.post){const p=BD.posts.find(x=>x.id===t.post);if(p)lines.push("제목: "+p.title,"내용: "+p.body.slice(0,800))}
  return lines.join("\n").slice(0,1500);
}
$("repSend").onclick=async()=>{
  if(REP.busy||!REP.t)return;if(!ACC.sb){$("repMsg").textContent="서버에 연결하지 못했어요.";return}
  REP.busy=true;$("repMsg").textContent="보내는 중…";
  try{
    await voterId();   // a session is needed; people who aren't logged in get an anonymous one
    const t=REP.t,why=document.querySelector('input[name=repwhy]:checked').value;
    const {error}=await ACC.sb.rpc("report_user",{p_cid:myCid,t_uid:isUUID(t.uid)?t.uid:null,t_cid:t.cid||null,t_name:(t.name||"").slice(0,40),t_post:t.post||null,p_reason:why,p_detail:$("repDetail").value.trim().slice(0,300)||null,p_context:reportContext(t)||null});
    if(error)throw error;
    $("rep").hidden=true;toast("신고를 보냈어요. 관리자가 확인할게요.");
  }catch(e){const m=String(e&&e.message);$("repMsg").textContent=/too many/.test(m)?"신고는 10분에 5번까지 할 수 있어요.":/banned/.test(m)?"이용이 제한된 상태라 신고할 수 없어요.":"보내지 못했어요. 잠시 후 다시 해 주세요."}
  REP.busy=false;
};
$("repClose").onclick=()=>{$("rep").hidden=true};
$("rep").addEventListener("click",e=>{if(e.target.id==="rep")$("rep").hidden=true});
// admin panel
let admTab="reports";
function openAdmin(){$("admin").hidden=false;loadAdmin()}
let admSeq=0;
async function loadAdmin(){
  const body=$("adminBody"),seq=++admSeq,tab=admTab;if(opsAdmin(tab,body,()=>seq===admSeq))return;body.innerHTML='<p class="note">불러오는 중…</p>';
  try{
    const {data,error}=await ACC.sb.rpc(tab==="reports"?"admin_reports":"admin_bans");if(seq!==admSeq)return;if(error)throw error;
    body.innerHTML=tab==="reports"?admReportsHTML(data||[]):admBansHTML(data||[]);
  }catch(e){if(seq===admSeq)body.innerHTML='<p class="note">불러오지 못했어요. 관리자 계정으로 로그인했는지 확인해 주세요.</p>'}
}
const devTag=c=>c?"기기 "+esc(String(c).slice(-6)):"";
function admReportsHTML(list){
  if(!list.length)return'<p class="note">아직 신고가 없어요.</p>';
  return`<ul class="alist">${list.map(r=>{
    const who=r.target_username?`${esc(r.target_name||"")} (@${esc(r.target_username)})`:`${esc(r.target_name||"")} <span class="note">${devTag(r.target_cid)}</span>`;
    const banBtn=r.target_uid||r.target_cid?`<span class="acts"><select data-days><option value="1">1일</option><option value="3">3일</option><option value="7" selected>7일</option><option value="30">30일</option><option value="">영구 제명</option></select><label class="chk"><input type="checkbox" data-ip> IP도 막기</label><input type="text" data-why maxlength="200" value="${esc(REASON[r.reason]+(r.detail?": "+r.detail.slice(0,80):""))}" aria-label="제한 사유"><button class="btn small" type="button" data-ban="${r.id}">이용 제한</button></span>`:"";
    return`<li class="${r.status==="done"?"done":""}" data-rid="${r.id}" data-uid="${r.target_uid||""}" data-cid="${esc(r.target_cid||"")}" data-name="${esc(r.target_name||"")}">
      <div class="ah"><b>[${esc(REASON[r.reason]||r.reason)}]</b><span>대상 ${who}</span>${r.times_reported>1?`<span class="warnc">누적 ${r.times_reported}회</span>`:""}<span class="d">${fmtDate(r.created_at)}${r.status==="done"?" · 처리함":""}</span></div>
      <div>신고자 ${r.reporter_name?esc(r.reporter_name):"로그인 안 함"} <span class="note">${devTag(r.reporter_cid)}</span>${r.same_ip?' <span class="warnc">· 신고자와 같은 IP</span>':""}</div>
      ${r.detail?`<div>${esc(r.detail)}</div>`:""}
      ${r.context?`<details><summary>증거 보기 (채팅·글)</summary><pre>${esc(r.context)}</pre></details>`:""}
      <div class="acts">${r.status!=="done"?`<button class="btn ghost small" type="button" data-done="${r.id}">처리 완료</button>`:""}</div>
      ${banBtn}
    </li>`}).join("")}</ul>`;
}
function admBansHTML(list){
  if(!list.length)return'<p class="note">이용 제한 기록이 없어요.</p>';
  return`<ul class="alist">${list.map(b=>`<li class="${b.active?"":"done"}">
    <div class="ah"><b>${esc(b.target_name||"")}${b.target_username?" (@"+esc(b.target_username)+")":""}</b><span class="note">${devTag(b.target_cid)}${b.ip_count?" · IP "+b.ip_count+"개":""}</span><span class="d">${fmtDate(b.created_at)}</span></div>
    <div>사유: ${esc(b.reason)}</div>
    <div>${b.lifted_at?"해제됨 ("+fmtDate(b.lifted_at)+")":b.until?(b.active?fmtDate(b.until)+"까지":"기간 끝남"):"영구 제명"}</div>
    ${b.active?`<div class="acts"><button class="btn ghost small" type="button" data-unban="${b.id}">제한 풀기</button></div>`:""}
  </li>`).join("")}</ul>`;
}
$("adminTabs").addEventListener("change",e=>{if(e.target.name==="admtab"){admTab=e.target.value;loadAdmin()}});
$("adminBody").addEventListener("click",async e=>{
  const b=e.target.closest("button");if(!b)return;
  let r;
  if(b.dataset.done){r=await ACC.sb.rpc("admin_report_done",{rep_id:+b.dataset.done})}
  else if(b.dataset.unban){if(!confirm("이 제한을 풀까요?"))return;r=await ACC.sb.rpc("admin_unban",{ban_id:+b.dataset.unban})}
  else if(b.dataset.ban){
    const li=b.closest("li"),days=li.querySelector("[data-days]").value,ip=li.querySelector("[data-ip]").checked,why=li.querySelector("[data-why]").value.trim()||"관리자 판단";
    const name=li.dataset.name||"이 사용자";
    if(!confirm(`${name}님을 ${days?days+"일 동안":"영구히"} 이용 제한할까요?${ip?" (같은 IP도 함께 막아요)":""}`))return;
    r=await ACC.sb.rpc("admin_ban",{t_uid:li.dataset.uid||null,t_cid:li.dataset.cid||null,t_name:name,p_reason:why,days:days?+days:null,with_ip:ip});
    if(!r.error){await ACC.sb.rpc("admin_report_done",{rep_id:+li.dataset.rid});toast("이용을 제한했어요.")}
  }else return;
  if(r&&r.error){toast(/cannot ban admin/.test(r.error.message)?"관리자는 제한할 수 없어요.":"처리하지 못했어요.");return}
  loadAdmin();
});
$("adminClose").onclick=()=>{$("admin").hidden=true};
$("admin").addEventListener("click",e=>{if(e.target.id==="admin")$("admin").hidden=true});
const SHOP={kind:"nick",items:null,owned:new Set(),eq:{},pts:null,busy:false};
const SLOT_COL={nick:"eq_nick",title:"eq_title",cback:"eq_cback",cface:"eq_cface",theme:"eq_theme",bgm:"eq_bgm"};
function ptsHTML(pt){if(!pt)return"<span>포인트를 불러오지 못했어요.</span>";const n=x=>x||0,rows=[["요트 대전",n(pt.games)+"판",n(pt.win_pts)],["원카드 대전",n(pt.oc_games)+"판",n(pt.oc_win_pts)]];if(pt.tg_games)rows.push(["블랙잭·홀덤 대전",n(pt.tg_games)+"판",n(pt.tg_win_pts)]);if(pt.g3_games)rows.push(["3D 게임 대전",n(pt.g3_games)+"판",n(pt.g3_win_pts)]);rows.push(["매일 첫 판","",n(pt.daily_pts)],["봇전","",n(pt.bot_pts)+n(pt.oc_bot_pts)+n(pt.tg_bot_pts)+n(pt.g3_bot_pts)]);if(pt.rg_pts)rows.push(["요트 로그라이크","",pt.rg_pts]);if(pt.q_pts)rows.push(["퀘스트","",pt.q_pts]);if(pt.rk_pts)rows.push(["순위 보상","",pt.rk_pts]);if(pt.ach_pts)rows.push(["업적","",pt.ach_pts]);if(pt.att_days){rows.push(["출석",pt.att_days+"일",n(pt.att_pts)]);if(pt.level)rows.push(["레벨 "+pt.level+" 달성","",n(pt.lv_pts)])}if(pt.spent)rows.push(["상점에서 사용","",-pt.spent]);return`<span>내 포인트</span><b>${pt.balance}P</b><details class="how ptsd"><summary>포인트는 어떻게 모으나요?</summary><div class="ptsin"><h4>지금까지 받은 포인트</h4><ul class="ptsl">${rows.map(r=>`<li><span>${r[0]}${r[1]?` <small>${r[1]}</small>`:""}</span><b class="${r[2]<0?"neg":""}">${r[2]<0?"":"+"}${r[2]}P</b></li>`).join("")}</ul><h4>받는 방법</h4><ul class="ptsr"><li><b>온라인 대전</b>판마다 참가 3P · 1등 +15P · 2등 +7P(3명 이상) · 3등 +3P(4명 이상)</li><li><b>하루 첫 온라인 판</b>+10P</li><li><b>봇전 승리</b>쉬움 3P · 보통 5P · 어려움 8P (게임마다 하루 최대 40P)</li><li><b>업적</b>달성하면 보상을 받아요</li><li><b>출석</b>누적 3·7·15·30·50·100일에 보너스(30~800P), 그 뒤로 50일마다 400P</li><li><b>레벨</b>오를 때마다 20P, 5의 배수 레벨에서는 50P 더</li></ul><p class="ptsn">요트 다이스와 원카드가 같은 포인트예요.</p></div></details>`}
async function openShop(){
  $("shop").hidden=false;$("shopPts").innerHTML='<span>포인트 불러오는 중…</span>';
  if(!ACC.sb||!ACC.uid){$("shopPts").innerHTML='<span>로그인하면 포인트를 모으고 꾸미기를 살 수 있어요.</span>';}
  document.querySelectorAll("#shopTabs input").forEach(i=>i.checked=i.value===SHOP.kind);
  $("shopBody").innerHTML='<p class="note">불러오는 중…</p>';
  await loadShop();
}
async function loadShop(){
  if(!ACC.sb){$("shopBody").innerHTML='<p class="note">전적 서버에 연결하지 못했어요.</p>';return}
  try{
    const jobs=[SHOP.items?null:ACC.sb.from("items").select("id,kind,name,price,data").order("sort")];
    if(ACC.uid)jobs.push(ACC.sb.from("owned").select("item_id"),ACC.sb.rpc("my_points"),ACC.sb.from("profiles").select("eq_nick,eq_title,eq_cback,eq_cface,eq_theme,eq_bgm").eq("id",ACC.uid).single());
    const [it,ow,pt,pr]=await Promise.all(jobs.map(j=>j||Promise.resolve(null)));
    if(it){if(it.error)throw it.error;SHOP.items=it.data||[]}
    if(ACC.uid){SHOP.owned=new Set((ow&&ow.data||[]).map(r=>r.item_id));SHOP.pts=pt&&!pt.error?pt.data:null;SHOP.eq=pr&&pr.data||{};$("shopPts").innerHTML=ptsHTML(SHOP.pts)}
    else{SHOP.owned=new Set();SHOP.pts=null;SHOP.eq={}}
    renderShop();
  }catch(e){$("shopBody").innerHTML='<p class="note">상점을 불러오지 못했어요. 잠시 후 다시 해 주세요.</p>'}
}
function itemPreview(it){
  const d=it.data||{};
  if(it.kind==="theme")return themePreview(d);
  if(it.kind==="bgm")return bgmPreview(d);
  if(it.kind==="nick")return`<div class="pv">${nickHTML(myName||$("nick").value.trim()||ACC.username||"닉네임",{nick:d})}</div>`;
  if(it.kind==="title")return`<div class="pv">${titleHTML({title:d})}</div>`;
  if(it.kind==="cback")return`<div class="pv"><div class="cpair">${backHTML(d)}${backHTML(d)}</div></div>`;
  return`<div class="pv"><div class="cpair">${(d.four?["HA","DQ","CK"]:["HA","SK","JC"]).map(c=>cardHTML(c,d)).join("")}</div></div>`;
}
// felt previews: the first time a felt's effect layer is put on screen the browser stalls for a moment (masks, noise, gradients),
// so new ones are added one at a time between frames instead of all at once; ones seen before go in straight away
const FZ_SEEN=new Set(),FZ_Q=[];let fzBusy=false;
function feltFill(root){for(const el of root.querySelectorAll("[data-fzl]"))FZ_Q.push(el);fzPump()}
function fzPump(){
  if(fzBusy)return;let el;while((el=FZ_Q.shift())&&!el.isConnected);if(!el)return;fzBusy=true;
  setTimeout(()=>requestAnimationFrame(()=>{try{const fx=el.dataset.fzl;el.removeAttribute("data-fzl");el.innerHTML=feltLayer(fx);FZ_SEEN.add(fx)}catch(e){}fzBusy=false;fzPump()}),60)}
/* grades: by what an item does (its price follows that). An item can name its own grade in data.tier. */
const ITEM_TIERS={common:"일반",rare:"고급",epic:"희귀",legend:"전설"};
function tierOf(it){const t=it.data&&it.data.tier;if(ITEM_TIERS[t])return t;const p=it.price|0;return p>=250?"legend":p>=110?"epic":p>=50?"rare":"common"}
SHOP.hot=null;
async function loadHot(){if(SHOP.hot||!ACC.sb)return;try{const {data}=await ACC.sb.rpc("shop_hot");SHOP.hot=new Set((data||[]).map(x=>x.id))}catch(e){SHOP.hot=new Set()}if(!$("shop").hidden)renderShop()}
function renderShop(){
  loadHot();
  const list=(SHOP.items||[]).filter(i=>i.kind===SHOP.kind),bal=SHOP.pts?SHOP.pts.balance:0,eq=SHOP.eq[SLOT_COL[SHOP.kind]];
  $("shopBody").innerHTML=`<div class="sgrid">${list.map(it=>{
    const own=SHOP.owned.has(it.id),on=eq===it.id,lvq=it.data&&+it.data.lv||0,rgq=it.data&&+it.data.rg||0;
    const btn=!ACC.uid?`<button class="btn ghost small" type="button" data-a="login">${rgq?"로그인하고 항해하기":lvq?"로그인하고 레벨 올리기":"로그인하고 사기"}</button>`
      :on?`<button class="btn ghost small" type="button" data-eq="">해제</button>`
      :own?`<button class="btn small" type="button" data-eq="${it.id}">장착</button>`
      :rgq?`<button class="btn ghost small" type="button" disabled title="요트 로그라이크에서 한 항해에 스테이지 ${rgq}개 통과">⚓ ${rgq}스테이지 돌파</button>`
      :lvq?`<button class="btn ghost small" type="button" disabled>레벨 ${lvq} 달성 시 획득</button>`
      :`<button class="btn small" type="button" data-buy="${it.id}" ${bal<it.price?"disabled":""}>${bal<it.price?`${it.price-bal}P 부족`:"사기"}</button>`;
    const tr=tierOf(it),hot=SHOP.hot&&SHOP.hot.has(it.id);
    return`<div class="sitem t-${tr}${on?" on":""}${lvq?" lvr":""}"><span class="tierb">${rgq?"항해 보상":lvq?"레벨 보상":ITEM_TIERS[tr]}</span>${hot?'<span class="hotb">HOT</span>':""}${itemPreview(it)}<div class="nm2"><span>${esc(it.name)}</span><span class="pr">${own?"보유":rgq?"⚓ "+rgq:lvq?"Lv "+lvq:it.price+"P"}</span></div>${btn}${opsTryBtn(it,own)}</div>`}).join("")}</div>`;
  fxPvWatch($("shopBody"));
  themeThumbs($("shopBody"));feltFill($("shopBody"));
}
$("shopTabs").addEventListener("change",e=>{if(e.target.name==="shopkind"){SHOP.kind=e.target.value;renderShop()}});
$("shopBody").addEventListener("click",async e=>{
  const b=e.target.closest("button");if(!b||SHOP.busy)return;
  if(b.dataset.thtry){themeTry(b.dataset.thtry);return}
  if(b.dataset.bgtry){bgmTry(b.dataset.bgtry);return}
  if(b.dataset.a==="login"){$("shop").hidden=true;openAcct();return}
  const buy=b.dataset.buy,eqv=b.dataset.eq;
  if(buy){
    const it=SHOP.items.find(i=>i.id===buy);if(!it||!confirm(`'${it.name}'을(를) ${it.price}P에 살까요?`))return;
    SHOP.busy=true;b.disabled=true;
    const {data,error}=await ACC.sb.rpc("buy_item",{item:buy});SHOP.busy=false;
    if(error){toast(/enough/.test(error.message)?"포인트가 모자라요.":/owned/.test(error.message)?"이미 가지고 있어요.":"사지 못했어요. 잠시 후 다시 해 주세요.");return loadShop()}
    SHOP.owned.add(buy);SHOP.pts=data;$("shopPts").innerHTML=ptsHTML(data);toast(`'${it.name}'을(를) 샀어요! 장착을 눌러 써 보세요.`);renderShop();return;
  }
  if(eqv!==undefined){
    SHOP.busy=true;b.disabled=true;
    const {error}=await ACC.sb.rpc("equip_item",{slot:SHOP.kind,item:eqv||null});SHOP.busy=false;
    if(error){toast("바꾸지 못했어요. 잠시 후 다시 해 주세요.");return loadShop()}
    SHOP.eq[SLOT_COL[SHOP.kind]]=eqv||null;renderShop();
    if(SHOP.kind==="theme"){clearTimeout(thTryT);$("shop").classList.remove("peek");setMyTheme(eqv?eqv.replace(/^th_/,""):"");toast(eqv?"테마를 적용했어요.":"기본 화면으로 돌아왔어요.");return}
    if(SHOP.kind==="bgm"){bgmPick(eqv?eqv.replace(/^bg_/,""):"auto");if(eqv&&!BG.on)bgmToggle();else toast(eqv?"이 곡으로 틀게요.":"테마에 맞는 곡으로 틀게요.");return}
    // fetch my look again and tell the table
    const c=winsCache.get(ACC.uid);if(c)c.t=0;winsOf(ACC.uid);
    if(T)T.presence({lkv:Date.now()}).catch(()=>{});
    if(LC&&LC.ch)LC.ch.send({type:"broadcast",event:"look",payload:{uid:ACC.uid}}).catch(()=>{});
    toast(eqv?"장착했어요.":"해제했어요.");
  }
});
$("shopClose").onclick=()=>{$("shop").hidden=true};
$("shop").addEventListener("click",e=>{if(e.target.id==="shop")$("shop").hidden=true});
const LV={easy:"쉬움",normal:"보통",hard:"어려움"};
function practiceHTML(pr){
  if(!pr)return'<h3>봇전</h3><p class="note">기록을 불러오지 못했어요.</p>';
  const bl=pr.by_level||{},rec=pr.recent||[];
  return`<h3>원카드 봇전 <span class="lock">나만 보여요</span></h3>
    <div class="pstats b4"><div><b>${pr.wins}승</b><span>봇전 ${pr.games}판</span></div>${["easy","normal","hard"].map(l=>`<div><b>${bl[l]?bl[l].wins:0}승</b><span>${LV[l]} ${bl[l]?bl[l].games:0}판</span></div>`).join("")}</div>
    ${rec.length?`<h3>최근 봇전</h3><ol class="ptop">${rec.map((t,i)=>`<li><span class="no">${i+1}</span><span class="sc">${t.rank}등</span><span class="pl">봇 ${t.bots}명 · ${LV[t.level]}${t.rank===1?" 🏆":` · ${t.cards}장 남음`}</span><span class="dt">${fmtDate(t.created_at)}</span></li>`).join("")}</ol>`:'<p class="note">아직 봇전 기록이 없어요.</p>'}`;
}
async function openProfile(uid){
  if(!isUUID(uid))return;
  $("prof").hidden=false;const body=$("profBody"),seq=++profSeq;
  $("profTitle").textContent="프로필";
  if(!ACC.sb){body.innerHTML='<p class="note">전적 서버에 연결하지 못했어요.</p>';return}
  body.innerHTML='<p class="note">불러오는 중…</p>';
  try{
    const mine=uid===ACC.uid;
    const [pa,pb,lk,pr,pt]=await Promise.all([
      ACC.sb.rpc("profile_of",{uid}),ACC.sb.rpc("oc_profile",{uid}),
      ACC.sb.rpc("oc_looks_of",{ids:[uid]}).then(r=>r.data&&r.data[0]?{nick:r.data[0].nick,title:r.data[0].title,cback:r.data[0].cback,cface:r.data[0].cface}:null,()=>null),
      mine?ACC.sb.rpc("oc_my_practice").then(r=>r.error?null:r.data,()=>null):null,
      mine?ACC.sb.rpc("my_points").then(r=>r.error?null:r.data,()=>null):null]);
    if(seq!==profSeq)return;
    if(pa.error)throw pa.error;
    const d=pa.data,o=pb&&!pb.error&&pb.data||{games:0,wins:0,recent:[]};
    if(!d){body.innerHTML='<p class="note">없는 계정이에요.</p>';return}
    setW(d.id,o.wins);
    const day=s=>fmtDate(s).slice(0,10),lose=o.games-o.wins,rate=o.games?Math.round(o.wins/o.games*100):null,rec=o.recent||[];
    $("profTitle").textContent=mine?"마이페이지":"프로필";
    const back=lk&&lk.cback,ba=back&&hex(back.a,null),bb=back&&hex(back.b,null);
    const tabs=[["rec","전적"],["ach","업적"]].concat(mine?[["prac","봇전"],["pts","포인트"],["ttl","칭호"],["voice","목소리"]]:[]);
    body.innerHTML=`<div class="pcard" style="${ba&&bb?`--pa:${ba};--pb:${bb}`:""}">
        <span class="pav" aria-hidden="true">${esc([...(d.name||"?")][0]||"?")}</span>
        <div class="pid"><b>${nickHTML(d.name,lk)}${lvHTML(lvOfUid(d.id))}${medalHTML(o.wins)}${adminTag(d.id)}</b><div class="ptitle">${titleHTML(lk)}</div><div class="lvbox" data-lvbox="${d.id}"></div>
          <span class="pmeta2">@${esc(d.username)} · ${day(d.joined)} 가입${o.last_played?` · 마지막 판 ${day(o.last_played)}`:""}</span></div>
        <div class="pchips"><span><b>${o.wins}</b>승</span><span><b>${lose}</b>패</span><span><b>${rate===null?"-":rate+"%"}</b>승률</span><span><b>${o.games?Number(o.avg_rank).toFixed(1):"-"}</b>평균 등수</span>${mine&&pt?`<span class="pp"><b>${pt.balance}</b>P</span>`:""}</div>
      </div>
      <div class="ptabs" role="tablist">${tabs.map((t,k)=>`<button type="button" role="tab" data-ptab="${t[0]}" aria-selected="${k===0}">${t[1]}</button>`).join("")}</div>
      <section class="ppane" data-pane="rec">
        <h3>원카드 온라인 대전</h3>
        <div class="pstats"><div><b>${o.wins}승 ${lose}패</b><span>${o.games}판${o.games?` · 승률 ${rate}%`:""}</span></div><div><b>${o.games?Number(o.avg_rank).toFixed(1):"-"}</b><span>평균 등수</span></div><div><b>${o.busts||0}</b><span>파산</span></div></div>
        <h3>최근 10판</h3>
        ${rec.length?`<ol class="ptop">${rec.map((t,i)=>`<li><span class="no">${i+1}</span><span class="sc">${t.rank}등</span><span class="pl">${t.players}명 중${t.rank===1?" 🏆":t.bankrupt?" · 파산":` · ${t.cards}장 남음`}</span><span class="dt">${fmtDate(t.played_at)}</span></li>`).join("")}</ol>`:'<p class="note">로그인한 친구와 원카드를 하면 여기에 기록돼요.</p>'}
        <p class="note">요트 다이스 기록은 <a href="../yacht-dice/">요트 다이스</a>의 마이페이지에서 볼 수 있어요.</p>
      </section>
      <section class="ppane" data-pane="ach" hidden><p class="note">업적 불러오는 중…</p></section>
      ${mine?`<section class="ppane" data-pane="prac" hidden>${practiceHTML(pr)}</section>
      <section class="ppane" data-pane="pts" hidden><h3>포인트 <span class="lock">요트 다이스와 함께 써요</span></h3><div class="pts">${ptsHTML(pt)}</div><button class="btn small" type="button" id="profShop">꾸미기 상점 열기</button><div class="attbox"><p class="note">출석 기록 불러오는 중…</p></div></section>
      <section class="ppane" data-pane="ttl" hidden><p class="note">칭호 불러오는 중…</p></section>
      <section class="ppane" data-pane="voice" hidden>${voicePaneHTML()}</section>`:""}`;
    body.querySelector(".ptabs").addEventListener("click",e=>{const b=e.target.closest("[data-ptab]");if(!b)return;
      body.querySelectorAll("[data-ptab]").forEach(x=>x.setAttribute("aria-selected",String(x===b)));
      body.querySelectorAll(".ppane").forEach(x=>x.hidden=x.dataset.pane!==b.dataset.ptab)});
    const ps=$("profShop");if(ps)ps.onclick=()=>{$("prof").hidden=true;openShop()};
    wireVoicePane(body);if(mine){loadTitlePane(body);loadAttPane(body)}
    achSection(d.id,mine).then(h=>{if(seq===profSeq){const a=body.querySelector('[data-pane="ach"]');if(a)a.innerHTML=h;const n=/업적 (\d+)/.exec(h);const t=body.querySelector('[data-ptab="ach"]');if(n&&t)t.textContent="업적 "+n[1]}});
    if(!mine){const rb=document.createElement("button");rb.className="btn ghost small repb";rb.type="button";rb.textContent="이 사람 신고하기";rb.style.alignSelf="flex-start";rb.onclick=()=>openReport({uid:d.id,name:d.name+" (@"+d.username+")"});body.appendChild(rb)}
  }catch(e){if(seq===profSeq)body.innerHTML='<p class="note">프로필을 불러오지 못했어요. 잠시 후 다시 해 주세요.</p>'}
}
document.addEventListener("click",e=>{const b=e.target.closest("[data-prof]");if(b){e.preventDefault();openProfile(b.dataset.prof)}});
$("profClose").onclick=()=>{$("prof").hidden=true};
$("prof").addEventListener("click",e=>{if(e.target.id==="prof")$("prof").hidden=true});

/* ---------- boards: 공지 (notice, admins write) and 피드백 (feedback, anyone; can be anonymous) ----------
   Votes: one per account and post. People who are not logged in vote through an anonymous
   sign-in (one per device/browser). Pressing the same button again takes the vote back. */
const BD={board:"feedback",posts:[],mine:{},open:new Set(),busy:false,composing:false};
async function voterId(){
  if(!ACC.sb)throw new Error("nodb");
  const {data}=await ACC.sb.auth.getSession();
  if(data&&data.session)return data.session.user.id;
  const r=await ACC.sb.auth.signInAnonymously();if(r.error)throw r.error;
  return r.data.user.id;
}
/* Preview door (preview build only). Admin = a row in the admins table for the logged-in account, the same test the
   관리 button and the notice board use. Until that is confirmed the page stays covered and no table can be opened. */
let pvBusy=0;
function pvGate(){
  if(!PREVIEW)return;
  const ok=!!ACC.admin;document.documentElement.classList.toggle("pvlock",!ok);$("pvTag").textContent="미리보기 · "+PREVIEW+(ok?"":" · 잠김");
  if(ok)return;
  const wait=!ACC.failed&&(!ACC.ready||pvBusy>0);
  $("pvMsg").textContent=ACC.failed?"서버에 연결하지 못했어요. 잠시 뒤 새로고침해 주세요.":wait?"확인하는 중…":ACC.uid?"지금 로그인한 계정("+(ACC.username||"")+")은 관리자 계정이 아니에요.":"관리자 계정으로 로그인해 주세요.";
  const b=$("pvLogin");b.hidden=wait||ACC.failed;b.textContent=ACC.uid?"로그아웃":"로그인";
}
if(PREVIEW){$("pvLogin").onclick=()=>{if(!ACC.sb)return;if(ACC.uid)ACC.sb.auth.signOut().then(()=>{},()=>{});else openAcct()};setTimeout(pvGate,0);setInterval(pvGate,1500)}
async function checkAdmin(){
  ACC.admin=false;
  if(!ACC.sb||!ACC.uid){pvGate();return}
  const uid=ACC.uid;pvBusy++;pvGate();
  try{const {data}=await ACC.sb.from("admins").select("user_id").eq("user_id",uid);ACC.admin=!!(data&&data.length)&&ACC.uid===uid}catch(e){}
  pvBusy--;pvGate();
  if(!$("board").hidden)renderBoard();
  if(!$("news").hidden)renderNewsBody();
  acctUI();
}
function fmtDate(s){const d=new Date(s),p=n=>String(n).padStart(2,"0");return`${d.getFullYear()}.${p(d.getMonth()+1)}.${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`}
function openBoard(which){
  BD.board=which||BD.board;BD.composing=false;BD.open.clear();
  $("board").hidden=false;loadBoard();
}
async function loadBoard(){
  const body=$("boardList");renderBoardHead();
  if(!ACC.sb){body.innerHTML=`<p class="note">${ACC.failed?"게시판 서버에 연결하지 못했어요.":"게시판 서버에 연결하는 중…"}</p>`;if(!ACC.failed)setTimeout(()=>{if(!$("board").hidden)loadBoard()},1200);return}
  body.innerHTML='<p class="note">불러오는 중…</p>';
  const b=BD.board;
  try{
    const {data,error}=await ACC.sb.from("post_list").select("*").eq("board",b).order("created_at",{ascending:false}).limit(50);
    if(error)throw error;if(BD.board!==b)return;
    BD.posts=data||[];BD.mine={};
    const {data:s}=await ACC.sb.auth.getSession(),me=s&&s.session&&s.session.user.id;
    if(me&&BD.posts.length){const {data:v}=await ACC.sb.from("votes").select("post_id,value").eq("voter",me).in("post_id",BD.posts.map(p=>p.id));for(const x of v||[])BD.mine[x.post_id]=x.value}
    renderBoard();
  }catch(e){if(BD.board===b)body.innerHTML='<p class="note">게시판을 불러오지 못했어요. 잠시 후 다시 해 주세요.</p>'}
}
function renderBoardHead(){
  document.querySelectorAll("#bTabs input").forEach(i=>i.checked=i.value===BD.board);
  const canWrite=BD.board==="feedback"||ACC.admin;
  $("bWriteBtn").hidden=!canWrite||BD.composing;
  $("bForm").hidden=!BD.composing;
  $("bAnonRow").hidden=BD.board!=="feedback"||!ACC.uid;
  $("bAnonNote").hidden=BD.board!=="feedback"||!!ACC.uid;
  $("bIntro").textContent=BD.board==="notice"?"운영자가 올리는 공지예요.":"불편한 점이나 바라는 기능을 남겨 주세요. 로그인하지 않아도, 익명으로도 쓸 수 있어요.";
}
const THUMB=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${d<0?'style="transform:scaleY(-1)"':""}><path d="M7 10v11H4V10zM7 10l4-7a2 2 0 0 1 3 2l-1 5h6a2 2 0 0 1 2 2.3l-1.3 7A2 2 0 0 1 17.7 21H7"/></svg>`;
// ---- photos: shrunk in the browser (longest side 1600px, JPEG) and stored in Supabase Storage
const IMG_BASE=SB_URL+"/storage/v1/object/public/feedback/u/",CAM=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="12" cy="12" r="3.2"/></svg>`;
function postImgs(p){return Array.isArray(p.images)?p.images.filter(u=>typeof u==="string"&&u.startsWith(IMG_BASE)&&!/[<>"' ]/.test(u)).slice(0,4):[]}
BD.files=[];
async function shrinkImage(file){
  const url=URL.createObjectURL(file);
  try{
    const img=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=url});
    const k=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight)),w=Math.max(1,Math.round(img.naturalWidth*k)),h=Math.max(1,Math.round(img.naturalHeight*k));
    const c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,w,h);x.drawImage(img,0,0,w,h);
    let q=.85,blob=await new Promise(r=>c.toBlob(r,"image/jpeg",q));
    while(blob&&blob.size>2.8e6&&q>.4){q-=.15;blob=await new Promise(r=>c.toBlob(r,"image/jpeg",q))}
    return blob;
  }finally{URL.revokeObjectURL(url)}
}
function renderThumbs(){
  $("bThumbs").innerHTML=BD.files.map((f,i)=>`<div class="th"><img src="${f.url}" alt="첨부할 사진 ${i+1}"><button type="button" data-rm="${i}" aria-label="사진 빼기">×</button></div>`).join("");
  $("bFileNote").textContent=BD.files.length?`${BD.files.length}/4장`:"최대 4장";
  $("bFileBtn").style.display=BD.files.length>=4?"none":"";
}
function clearFiles(){for(const f of BD.files)URL.revokeObjectURL(f.url);BD.files=[];renderThumbs()}
$("bFile").addEventListener("change",async e=>{
  const list=[...e.target.files].filter(f=>/^image\//.test(f.type));e.target.value="";
  for(const f of list){
    if(BD.files.length>=4){toast("사진은 4장까지 붙일 수 있어요.");break}
    try{const blob=await shrinkImage(f);if(!blob)throw 0;BD.files.push({blob,url:URL.createObjectURL(blob)})}catch(err){toast("이 사진은 열 수 없어요.")}
  }
  renderThumbs();
});
$("bThumbs").addEventListener("click",e=>{const b=e.target.closest("button[data-rm]");if(!b)return;const f=BD.files.splice(+b.dataset.rm,1)[0];if(f)URL.revokeObjectURL(f.url);renderThumbs()});
async function uploadFiles(){
  const urls=[];
  for(const f of BD.files){
    const name="u/"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,10)+".jpg";
    const {error}=await ACC.sb.storage.from("feedback").upload(name,f.blob,{contentType:"image/jpeg",upsert:false});
    if(error)throw error;
    urls.push(ACC.sb.storage.from("feedback").getPublicUrl(name).data.publicUrl);
  }
  return urls;
}
function renderBoard(){
  renderBoardHead();
  const list=$("boardList");
  if(!BD.posts.length){list.innerHTML=`<p class="note">${BD.board==="notice"?"아직 공지가 없어요.":"아직 피드백이 없어요. 첫 글을 남겨 주세요!"}</p>`;return}
  list.innerHTML=`<ul class="posts">${BD.posts.map(p=>{
    const my=BD.mine[p.id]||0,open=BD.open.has(p.id),canDel=ACC.admin||(ACC.uid&&p.author===ACC.uid);
    return`<li class="post${open?" open":""}" data-id="${p.id}">
      <button class="ptitle" type="button" data-act="toggle" aria-expanded="${open}">${esc(p.board==="notice"?p.title:maskBad(p.title))}</button>
      <div class="pmeta">${esc(p.author_name)} · ${fmtDate(p.created_at)}${postImgs(p).length?`<span class="pic">${CAM}${postImgs(p).length}</span>`:""}</div>
      ${open?`<div class="pbody">${esc(p.board==="notice"?p.body:maskBad(p.body))}</div>${postImgs(p).length?`<div class="pimgs">${postImgs(p).map(u=>`<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="첨부 사진" loading="lazy"></a>`).join("")}</div>`:""}`:""}
      <div class="pacts">
        <button class="vote up${my===1?" on":""}" type="button" data-act="vote" data-v="1" aria-pressed="${my===1}" title="추천">${THUMB(1)}<span>추천</span> <b>${p.up}</b></button>
        <button class="vote down${my===-1?" on":""}" type="button" data-act="vote" data-v="-1" aria-pressed="${my===-1}" title="비추천">${THUMB(-1)}<span>비추천</span> <b>${p.down}</b></button>
        ${canDel?`<button class="btn ghost small" type="button" data-act="del">삭제</button>`:""}
        ${p.board==="feedback"?`<button class="btn ghost small repb" type="button" data-act="report">신고</button>`:""}
      </div></li>`}).join("")}</ul>`;
}
$("boardList").addEventListener("click",async e=>{
  const b=e.target.closest("button[data-act]");if(!b)return;
  const li=b.closest("li.post"),id=+li.dataset.id,p=BD.posts.find(x=>x.id===id);if(!p)return;
  if(b.dataset.act==="toggle"){BD.open.has(id)?BD.open.delete(id):BD.open.add(id);renderBoard();return}
  if(b.dataset.act==="report"){openReport({post:id,uid:p.author||null,name:p.title});return}
  if(b.dataset.act==="del"){
    if(!confirm("이 글을 지울까요? 지우면 되돌릴 수 없어요."))return;
    const {error}=await ACC.sb.from("posts").delete().eq("id",id);
    if(error){toast("지우지 못했어요.");return}
    BD.posts=BD.posts.filter(x=>x.id!==id);renderBoard();toast("글을 지웠어요.");return;
  }
  if(b.dataset.act==="vote"){
    if(BD.busy)return;BD.busy=true;
    const v=+b.dataset.v,cur=BD.mine[id]||0,next=cur===v?0:v,old={up:p.up,down:p.down,cur};
    // show it right away, then save
    if(cur===1)p.up--;if(cur===-1)p.down--;if(next===1)p.up++;if(next===-1)p.down++;BD.mine[id]=next;renderBoard();
    try{
      const me=await voterId();let r;
      if(next===0)r=await ACC.sb.from("votes").delete().eq("post_id",id).eq("voter",me);
      else if(cur===0)r=await ACC.sb.from("votes").insert({post_id:id,value:next});
      else r=await ACC.sb.from("votes").update({value:next}).eq("post_id",id).eq("voter",me);
      if(r.error)throw r.error;
    }catch(err){p.up=old.up;p.down=old.down;BD.mine[id]=old.cur;renderBoard();toast("반영하지 못했어요. 잠시 후 다시 눌러 주세요.")}
    BD.busy=false;
  }
});
// same rules the database applies (it has the final say)
const SPAM_MSG={link:"링크나 사이트 주소는 올릴 수 없어요.",phone:"전화번호나 긴 숫자는 올릴 수 없어요.",abuse:"욕설이나 비속어가 있어서 올릴 수 없어요.",word:"광고로 보이는 말이 있어서 올릴 수 없어요.",fast:"글은 30초에 하나씩 올릴 수 있어요. 잠시 뒤에 다시 해 주세요.",daily:"오늘 올릴 수 있는 글(10개)을 다 썼어요. 내일 다시 올려 주세요.",dup:"같은 내용의 글이 이미 올라와 있어요."};
function spamWhy(raw){
  if(/(https?:\/\/|www\.|[a-z0-9-]+\.(com|net|org|kr|io|me|xyz|top|co|ly|gg|site|shop|club|biz|info|link|app)([^a-z]|$)|open\.kakao|t\.me\/|discord\.gg)/i.test(raw))return"link";
  if(/01[016789][0-9]{7,8}/.test(raw.replace(/[\s.\-()]/g,""))||/[0-9]{9,}/.test(raw.replace(/[.\-]/g,"")))return"phone";
  const k=badKind(raw);return k==="abuse"?"abuse":k==="spam"?"word":null;
}
$("bTabs").addEventListener("change",e=>{if(e.target.name==="bboard"){BD.board=e.target.value;BD.composing=false;BD.open.clear();loadBoard()}});
$("bWriteBtn").onclick=()=>{BD.composing=true;renderBoardHead();$("bMsg").textContent="";setTimeout(()=>$("bTitle").focus(),30)};
$("bCancel").onclick=()=>{BD.composing=false;clearFiles();renderBoardHead()};
$("bSend").onclick=async()=>{
  if(!ACC.sb||BD.busy)return;
  const title=$("bTitle").value.trim(),body=$("bBody").value.trim();
  if(!title){$("bMsg").textContent="제목을 적어 주세요.";$("bTitle").focus();return}
  if(!body){$("bMsg").textContent="내용을 적어 주세요.";$("bBody").focus();return}
  const anon=BD.board==="feedback"&&(!ACC.uid||$("bAnon").checked);
  if(BD.board==="feedback"&&!ACC.admin){const why=spamWhy(title+" "+body);if(why){$("bMsg").textContent=SPAM_MSG[why];return}}
  if($("bSite").value){$("bTitle").value="";$("bBody").value="";BD.composing=false;renderBoardHead();return}   // filled only by bots
  BD.busy=true;$("bMsg").textContent=BD.files.length?"사진 올리는 중…":"올리는 중…";
  try{
    const row={board:BD.board,title:title.slice(0,60),body:body.slice(0,2000)};if(!anon)row.author=ACC.uid;
    if(BD.files.length){row.images=await uploadFiles();$("bMsg").textContent="올리는 중…"}
    const {error}=await ACC.sb.from("posts").insert(row);
    if(error)throw error;
    $("bTitle").value="";$("bBody").value="";$("bAnon").checked=false;clearFiles();BD.composing=false;$("bMsg").textContent="";
    toast("글을 올렸어요.");await loadBoard();
  }catch(err){const m=String(err&&err.message),sp=/spam:(\w+)/.exec(m);$("bMsg").textContent=sp&&SPAM_MSG[sp[1]]?SPAM_MSG[sp[1]]:/too many/i.test(m)?"잠깐만요! 1분 뒤에 다시 올려 주세요.":"올리지 못했어요. 잠시 후 다시 해 주세요."}
  BD.busy=false;
};
$("boardClose").onclick=()=>{$("board").hidden=true};
$("board").addEventListener("click",e=>{if(e.target.id==="board")$("board").hidden=true});
$("feedbackBtn").onclick=()=>openBoard("feedback");

/* ---------- update notes ----------
   One line on the start screen shows the newest version ("2026.11.25 ver 1.6 업데이트 공지");
   clicking it lists what changed, newest first. Add an entry at the top for every release. */
const CHANGELOG=[
  {ver:"1.72",time:"13:06",date:"2026.12.08",items:[
    "새 게임(다트·볼링·골프·포켓볼·루도) 업적으로 받는 칭호 10개, 닉네임 효과 5개, 테마 5개가 생겼어요. 업적을 깬 뒤 로그인하면 자동으로 받아요.",
  ]},
  {ver:"1.71",time:"23:00",date:"2026.12.07",items:[
    "꾸미기 상점 위쪽에 게임 이름이 생겼어요. 게임을 고르면 그 게임의 꾸미기만 모아서 보여요. 닉네임·칭호·테마·BGM은 '공통'에 있어요.",
    "볼링·포켓볼·골프·루도는 개발 중이에요. 조금만 기다려 주세요.",
  ]},
  {ver:"1.70",time:"22:11",date:"2026.12.07",items:[
    "상점의 '지금까지 받은 포인트' 내역에 빠져 있던 줄을 넣었어요: 다트 대전, 요트 로그라이크, 퀘스트, 순위 보상. 봇전 줄에는 다트 봇전도 더해져요.",
    "내 포인트 합계와 받는 방법은 그대로예요. 보여 주는 내역만 맞췄어요.",
  ]},
  {ver:"1.69",time:"20:14",date:"2026.12.07",items:[
    "대전 화면 위쪽 상대 칸에서 이름 옆 레벨 표시가 두 번 나오던 것을 고쳤어요. 이제 한 번만 보여요.",
    "게임 규칙과 점수는 그대로예요.",
  ]},
  {ver:"1.68",time:"12:50",date:"2026.12.07",items:[
    "'용의 화산' 테마를 쓰는 분이 페이지를 새로 열면 잠깐(로그인하지 않았으면 계속) 기본 화면으로 보이던 것을 고쳤어요. 이제 열자마자 화산 배경이 나와요.",
    "'빅뱅' 테마 배경을 조금 다듬었어요. 은하가 더 크고 또렷하게 보이고, 따뜻한 빛 속에 푸르고 보랏빛 구름이 살짝 섞여요.",
  ]},
  {ver:"1.67",time:"12:08",date:"2026.12.07",items:[
    "카드 앞면 고급화 1차: J·Q·K에 겹테두리 판과 직접 그린 문양을 넣었어요 (J 백합, Q 관, K 왕관). A는 무늬 둘레에 장식 고리가 생겼어요. 모든 카드 앞면 꾸미기에 같이 적용돼요.",
    "숫자와 무늬는 그대로 양쪽 모서리에서 읽을 수 있고, 게임 규칙은 그대로예요.",
  ]},
  {ver:"1.66",time:"11:39",date:"2026.12.07",items:[
    "카드 뒷면 고급화 1차 (7종): 기본 무늬 3종(다이아·체크·도트)에 겹테두리와 가운데 장식을 넣었어요. 데코는 햇살 무늬, 문장 2종은 직접 그린 왕관과 방패, 은하수는 비스듬한 은하 띠와 잔별로 다시 그렸어요. 색은 그대로예요.",
    "닉네임 고급화 2차: 불·용암·노을·벚꽃·바다 닉네임 글자가 밝은 화면에서도 또렷하게 보여요.",
  ]},
  {ver:"1.65",time:"11:22",date:"2026.12.07",items:[
    "닉네임·칭호 고급화 1차: 글자 테두리를 또렷하게 하고 금속·에나멜 느낌의 마감을 넣었어요. 칭호마다 움직임도 따로 넣었어요 (새벽반: 해가 떠오름, 라스트 카드 장인: 하트가 두근 등).",
  ]},
  {ver:"1.64",time:"11:05",date:"2026.12.07",items:[
    "닉네임 효과 다섯 개에 각자 다른 움직임을 넣었어요. 벚꽃: 꽃잎이 떨어짐 / 바다: 물빛이 위아래로 차오르고 파도가 출렁임 / 호박: 촛불처럼 깜빡임 / 크리스마스: 전구가 깜빡임 / 노을: 해가 지듯 색이 천천히 바뀜",
  ]},
  {ver:"1.63",time:"21:51",date:"2026.12.04",items:[
    "휴대폰에서 방에 들어가면 화면이 옆으로 넓어져서, 화면을 축소하면 배경이 오른쪽에서 잘려 보이던 문제를 고쳤어요. 방 안에서는 위쪽 줄의 로고가 숨고 아이콘 간격이 조금 좁아져요.",
  ]},
  {ver:"1.62",time:"11:09",date:"2026.12.04",items:[
    "일일·주간 퀘스트가 생겼어요. 홈 화면의 퀘스트에서 오늘 3개, 이번 주 3개를 볼 수 있고, 다 채운 뒤 받기를 누르면 포인트가 들어와요. 퀘스트는 날마다·주마다 바뀌고, 여러 게임을 골고루 하도록 섞여 나와요.",
    "레벨 보상에 주사위와 펠트가 더해졌어요. 레벨 50 초신성 펠트, 레벨 75 블랙홀 주사위와 사건의 지평선 펠트, 레벨 100 빅뱅 주사위와 빅뱅 펠트. 이미 그 레벨을 넘었다면 로그인할 때 바로 받아요.",
    "주사위 원정대에 업적 8개와 꾸미기 보상 7개가 생겼어요(칭호 2, 펠트, 주사위, 닉네임 효과, BGM, 테마 '용의 화산'). 로그인하고 토벌에 성공하면 쌓이고, 받은 보상은 모든 게임에서 쓸 수 있어요.",
    "칭호와 닉네임 효과가 새로 그려졌어요. '용 사냥꾼' 칭호는 붉은 비늘·눈·날개·불꽃으로, '용의 숨결' 닉네임은 타오르는 글자로, '크라켄 학살자' 칭호는 빨판 달린 다리가 움직이도록 바뀌었어요.",
  ]},
  {ver:"1.61",time:"06:07",date:"2026.12.04",items:[
    "테마 '빅뱅'을 새로 그렸어요. 초신성과 헷갈리지 않게, 금빛 격자가 늘어나며 은하들이 서로 멀어지는 모습이에요.",
    "레벨 100 칭호, 빅뱅 닉네임 효과, 카드 앞면, 레벨 100 배지, 버튼 무늬도 금빛 격자로 맞췄어요.",
  ]},
  {ver:"1.60",time:"01:33",date:"2026.12.04",items:[
    "블랙잭과 텍사스 홀덤을 당분간 닫았어요. 모아 둔 포인트와 꾸미기, 전적은 그대로 남아 있어요.",
  ]},
  {ver:"1.59",time:"01:20",date:"2026.12.04",items:[
    "꾸미기 상점이 훨씬 빨리 열려요. 테마 그림은 보이는 것만 그리고, 한 번 그린 그림은 기억해 둬요.",
    "새 테마 4개(대항해 범선, 검은 해적선, 블랙홀, 빅뱅)에 각자 어울리는 배경 음악이 생겼어요.",
    "첫 화면이 조금 가벼워졌어요(3D 주사위는 필요할 때 받아요).",
  ]},
  {ver:"1.58",time:"23:59",date:"2026.12.03",items:[
    "꾸미기 상점: 휴대폰에서 항해 보상 버튼 글자가 칸 밖으로 넘치던 것을 고쳤어요('⚓ 6스테이지 돌파').",
    "브라우저 탭에 주사위 아이콘이 보여요.",
    "테마 '빅뱅' 배경을 조금 가볍게 했어요.",
  ]},
  {ver:"1.57",time:"23:01",date:"2026.12.03",items:[
    "새 달성 보상 '항해 보상' 8종: 요트 로그라이크에서 한 번의 항해에 스테이지 3·6·9·12·15개를 통과하면 받아요. 칭호 '노련한 항해사'·'일곱 바다의 패자'·'크라켄 학살자', 테마 '대항해 범선'·'검은 해적선', 카드 뒷면 '폭풍 해도', 카드 앞면 '심해의 밤', 닉네임 효과 '폭풍우'. 포인트로는 살 수 없고, 이미 기록이 있으면 로그인할 때 바로 받아요.",
    "레벨 상한이 50에서 100으로 올랐어요. 레벨 75(블랙홀)에 칭호 '사건의 지평선'·카드 뒷면·테마, 레벨 100(빅뱅)에 칭호·닉네임 효과·카드 앞면·테마를 받아요. 경험치 계산은 그대로예요.",
    "테마마다 UI 한 벌: 고른 테마에 따라 버튼 모양, 창 테두리, 점수 문구의 글꼴과 장식이 함께 바뀌어요.",
    "레벨 보상 카드 '별자리'(뒷면)와 '별밤'(앞면)에 별똥별이 지나가요.",
  ]},
  {ver:"1.56",time:"22:11",date:"2026.12.03",items:[
    "지난 버전에서 넣은 소리 안전장치를 다시 맞췄어요. 요트 로그라이크를 하는 동안에만 작동하고, 다른 때는 예전 소리 그대로예요.",
  ]},
  {ver:"1.55",time:"20:00",date:"2026.12.03",items:[
    "여러 효과음이 한순간에 겹칠 때 소리가 갑자기 크게 튀던 것을 막았어요. 평소 소리 크기는 그대로예요.",
  ]},
  {ver:"1.54",time:"15:51",date:"2026.12.03",items:[
    "가만히 있을 때 덜 버벅이게 했어요. 화면에 안 보이는 별명·칭호 효과(라운지 채팅에서 위로 지나간 줄, 접힌 창, 다른 탭을 볼 때)는 멈춰 두고, 보일 때만 움직여요. 보이는 모양은 그대로예요.",
    "받는 글꼴을 줄였어요. 본문 글씨는 기기에 들어 있는 기본 글꼴로 나오고, 제목 글씨와 숫자 글씨는 그대로예요. 처음 들어올 때 받는 양이 줄어요.",
  ]},
  {ver:"1.53",time:"14:33",date:"2026.12.03",items:[
    "이용 통계를 조금 더 나눠 세요. 날짜별 합계 숫자에 어떤 방식(사람끼리·봇 상대·혼자·요트 로그라이크), 기기 종류(PC·안드로이드·아이폰·카카오톡 안 화면), 사람 수, 끝낸 판이 걸린 시간(5분 이하·5~15분·15분 넘게)을 붙여요. 누가 했는지, 기기 번호, 브라우저 버전, 화면 크기는 남기지 않아요.",
  ]},
  {ver:"1.52",time:"14:01",date:"2026.12.03",items:[
    "라운지 채팅에서 이모티콘을 보낸 줄의 별명·레벨·시간이 말풍선 옆에 같은 높이로 나와요. 전에는 별명이 아래로 처져 보였어요.",
  ]},
  {ver:"1.51",time:"13:51",date:"2026.12.03",items:[
    "첫 화면에 큰 '바로 하기' 버튼이 생겼어요. 기다리는 공개방이 있으면 들어가고, 없으면 봇과 바로 시작해요. 휴대폰에서는 '방 직접 만들기 · 코드로 입장'을 눌러야 나머지가 펼쳐져요.",
    "게임이 끝나면 이번 판에서 눈에 띈 장면과 받은 포인트를 보여주고, '다시 하기' 버튼이 가장 크게 나와요.",
    "친구 목록에 '같이 하기' 버튼이 생겼어요. 친구가 비밀번호 없는 공개방에 있으면 그 방으로 바로 가요. 다른 게임을 하고 있어도 그 게임으로 옮겨 가요.",
    "순위를 게임별로, 그리고 '친구만' 따로 볼 수 있어요. 블랙잭과 홀덤 화면에서도 순위 버튼이 보여요.",
    "상점에서 사기 전에 '입어 보기'를 할 수 있어요. 내 화면에서만 바뀌어 보이고, 다른 사람에게는 보이지 않아요.",
    "채팅에서 보기 싫은 사람을 '차단'할 수 있어요. 차단하면 그 사람의 방 채팅과 라운지 채팅이 내 화면에 안 보여요. 설정에서 풀 수 있어요. 차단 목록은 이 브라우저에만 저장돼요.",
    "한 사람이 10초 안에 채팅을 너무 많이 올리면 넘친 줄은 내 화면에 안 보여요.",
    "'의견 남기기'와 설정의 '의견 보내기'를 '의견·버그 보내기' 하나로 합쳤어요. 누르면 지금 화면이 자동으로 찍혀서 붙고, 설명만 쓰면 돼요. 찍힌 화면은 뺄 수 있고, 사진을 따로 붙일 수도 있어요. 운영자에게만 보낼지, 의견 게시판에 올릴지 고를 수 있어요.",
    "오류 정보를 보내도 되는지 먼저 물어봐요. '보낼게요'를 누른 경우에만 익명으로 보내요. 설정에서 언제든 바꿀 수 있어요. 보내는 내용은 전과 같아요(계정, 별명, 채팅, IP는 보내지 않아요).",
    "상점의 포인트 설명을 접어 두었어요. '포인트는 어떻게 모으나요?'를 누르면 펼쳐져요.",
    "라운지 접속자 목록에서 요트 로그라이크를 하는 사람은 '요트 로그라이크 플레이 중'이라고 보여요.",
    "내 카드를 정렬할 수 있어요. '무늬순 / 숫자순 / 낼 카드 먼저' 버튼을 누르면 바뀌어요.",
    "내 카드를 누르면 낼 수 있는지, 못 내면 왜 못 내는지 알려줘요. 버린 카드 더미를 누르면 맨 위 카드를 크게 볼 수 있어요. 규칙은 그대로예요.",
  ]},
  {ver:"1.50",time:"11:53",date:"2026.12.03",items:[
    "'설정' 버튼(톱니바퀴)이 생겼어요. 빠른 연출, 큰 결정은 한 번 더 묻기, 배경 움직임을 켜고 끌 수 있어요. 게임 규칙은 그대로예요.",
    "설정 안에 '의견 보내기'가 생겼어요. 불편한 점이나 바라는 점을 적어 보내면 운영자가 읽어요. 글과 함께 버전, 화면 크기, 어느 게임·화면인지만 붙어요.",
    "오류가 나면 오류 정보를 익명으로 모아요. 모으는 것은 오류 내용과 위치, 버전, 화면 크기, 브라우저 종류, 어느 게임·화면인지, 기기마다 아무렇게나 만든 번호예요. 계정, 별명, 채팅, IP는 모으지 않아요.",
    "하루에 몇 번 방문했고 몇 판을 시작하고 끝냈는지, 날짜별 합계 숫자만 세요. 누가 했는지는 남기지 않아요.",
    "방 안에서도 라운지 채팅을 할 수 있어요. 채팅 입력칸 옆의 '방/라운지' 버튼을 누르면 바뀌어요.",
    "채팅 읽어주기는 지금 보고 있는 채팅(방 또는 라운지)만 읽어요. 라운지 채팅을 보는 동안 방에 새 채팅이 오면 '방 새 채팅'과 개수가 떠요.",
    "내 프로필의 업적에 진행도가 보여요. 아직 못 딴 업적이 얼마나 남았는지 '3 / 10'처럼 나와요.",
    "배터리가 20% 아래로 내려가면 배경 움직임이 알아서 멈춰요. 충전하면 다시 움직여요.",
    "카카오톡 같은 곳에 링크를 보내면 게임 그림과 설명이 함께 보여요.",
    "AI 수집 로봇이 사이트 내용을 가져가지 않도록 차단 요청을 넣었어요.",
    "내 차례가 되면 화면 테두리가 빛나고, 다른 탭을 보고 있으면 탭 제목으로 알려줘요. 마지막 10초에는 남은 시간이 화면 위에 떠요. 휴대폰은 짧게 진동해요(설정에서 끌 수 있어요).",
    "빠른 연출을 켜면 내 화면에서 카드가 움직이는 모습이 더 빨라져요. 차례가 넘어가는 시간과 규칙은 그대로예요.",
  ]},
  {ver:"1.49",time:"00:45",date:"2026.12.03",items:[
    "소리 켜고 끄는 버튼이 눌러도 반응하지 않던 문제를 고쳤어요. 버튼의 스피커 그림 부분을 누르면 탭이 무시되고 있었어요. 이제 어디를 눌러도 한 번에 돼요.",
    "소리를 끄면 배경 음악과 나오던 효과음, 채팅 읽어 주는 목소리가 바로 멈춰요. 전에는 배경 음악이 몇 초 늦게 꺼지거나 켜질 때가 있었어요.",
  ]},
  {ver:"1.48",time:"00:41",date:"2026.12.03",items:[
    "A 카드의 가운데 문양을 숫자 카드와 같은 크기로 맞췄어요. 전에는 A만 문양이 더 컸어요.",
  ]},
  {ver:"1.47",time:"00:35",date:"2026.12.03",items:[
    "카드의 ♠ 스페이드와 ♣ 클로버가 휴대폰에서도 잘 구별되게 문양을 새로 그렸어요. 스페이드는 끝이 뾰족한 한 덩어리, 클로버는 동그란 잎 세 장으로 보여요.",
    "문양을 글꼴 대신 그림으로 그려서, 휴대폰 기종이 달라도 네 무늬가 똑같은 모양으로 나와요. 모서리의 작은 문양도 조금 커졌어요.",
  ],shots:[{"cap": "카드 문양 · 휴대폰 크기", "before": "notes/suit-before.jpg", "after": "notes/suit-after.jpg"}]},
  {ver:"1.46",time:"20:38",date:"2026.12.02",items:[
    "화면 테마 '로열 카지노'를 다시 그렸어요. 방 전체를 하나의 원근에 맞춰, 멀리 있는 것일수록 같은 비율로 작아져요.",
    "슬롯머신을 벽 쪽으로 옮겼어요. 화면을 줄여도 테이블과 사람을 가리지 않아요.",
    "딜러와 손님을 실제 사람 비율로 다시 그렸어요. 만화 같던 얼굴과 몸을 차분한 모습으로 바꾸고, 바·룰렛 테이블·샹들리에도 새로 그렸어요.",
  ],shots:[{"cap": "테마 · 로열 카지노", "before": "notes/th3-casino-before.jpg", "after": "notes/th3-casino-after.jpg"}]},
  {ver:"1.45",time:"19:14",date:"2026.12.02",items:[
    "새 테마 '카드 느와르'가 상점에 나왔어요(480P). 영화 오프닝 타이틀 같은 평면 종이오림 아트로 그린 카지노예요. 진홍·검정·크림·금색만 써서, 천천히 도는 룰렛과 반대로 구르는 공, 겹겹이 도는 카드 문양 고리, 카드를 날리는 턱시도 실루엣과 벽에 드리운 긴 그림자, 뒤집히며 날아오는 카드들, 스쳐 가는 빛줄기를 담았어요. 기존 '로열 카지노' 테마는 그대로 있어요.",
  ],shots:[{"cap": "테마 · 카드 느와르", "after": "notes/noir.jpg"}]},
  {ver:"1.44",time:"17:01",date:"2026.12.02",items:[
    "테마 실사화 3차: 할로윈 밤, 가을 단풍, 햇살 비치는 바닷속, 벚꽃 바람을 손봤어요. 할로윈은 달빛 받은 구름과 묘지 안개, 가을은 뭉게구름과 나무 사이로 드는 햇살, 바닷속은 깊어질수록 어두워지는 물과 모래 위의 빛 그물, 벚꽃은 뭉게구름과 햇빛, 나무 그늘이 들어갔어요.",
    "패치노트의 시각을 바로잡았어요. 최근 항목들이 실제 배포 시각보다 늦게(12월 3일 새벽으로) 잘못 적혀 있었어요.",
  ],shots:[{"cap": "테마 · 할로윈 밤", "before": "notes/th5-halloween-before.jpg", "after": "notes/th5-halloween-after.jpg"}, {"cap": "테마 · 가을 단풍", "before": "notes/th5-autumn-before.jpg", "after": "notes/th5-autumn-after.jpg"}, {"cap": "테마 · 햇살 비치는 바닷속", "before": "notes/th5-deep-before.jpg", "after": "notes/th5-deep-after.jpg"}, {"cap": "테마 · 벚꽃 바람", "before": "notes/th5-sakura-before.jpg", "after": "notes/th5-sakura-after.jpg"}]},
  {ver:"1.43",time:"16:52",date:"2026.12.02",items:[
    "테마 실사화 2차: 열대 휴양지, 파도치는 바다, 겨울 눈밤을 손봤어요. 휴양지는 사람들은 그대로 두고 하늘·바다·모래사장을 새로 칠했고, 파도치는 바다에는 노을빛 뭉게구름과 수평선 안개, 겨울 눈밤에는 빛과 그늘이 있는 설산과 산허리 안개, 눈밭의 달빛과 서리 반짝임이 들어갔어요.",
  ],shots:[{"cap": "테마 · 열대 휴양지", "before": "notes/th4-resort-before.jpg", "after": "notes/th4-resort-after.jpg"}, {"cap": "테마 · 파도치는 바다", "before": "notes/th4-ocean-before.jpg", "after": "notes/th4-ocean-after.jpg"}, {"cap": "테마 · 겨울 눈밤", "before": "notes/th4-winter-before.jpg", "after": "notes/th4-winter-after.jpg"}]},
  {ver:"1.42",time:"16:48",date:"2026.12.02",items:[
    "수정 동굴 테마를 다시 짰어요. 멀리 빛이 드는 굴 안쪽으로 물길이 이어지고, 큰 수정 무리 하나를 중심으로 벽·천장·바닥의 바위 틈에서 크고 작은 수정이 제각각 방향으로 자라요.",
  ],shots:[{"cap": "테마 · 수정 동굴", "before": "notes/th3-cave-after.jpg", "after": "notes/cave4.jpg"}]},
  {ver:"1.41",time:"16:43",date:"2026.12.02",items:[
    "테마 실사화 1차: 봄 들판, 한여름 바다, 수정 동굴을 새로 그렸어요. 봄 들판은 뭉게구름과 먼 산, 개울, 꽃밭과 흔들리는 풀. 한여름 바다는 모래사장으로 밀려오는 파도와 파라솔. 수정 동굴은 암벽과 종유석, 빛줄기, 호수에 비치는 수정이에요. 나머지 테마도 차례로 바꿀 예정이에요.",
  ],shots:[{"cap": "테마 · 봄 들판", "before": "notes/th3-spring-before.jpg", "after": "notes/th3-spring-after.jpg"}, {"cap": "테마 · 한여름 바다", "before": "notes/th3-summer-before.jpg", "after": "notes/th3-summer-after.jpg"}, {"cap": "테마 · 수정 동굴", "before": "notes/th3-cave-before.jpg", "after": "notes/th3-cave-after.jpg"}]},
  {ver:"1.40",time:"16:35",date:"2026.12.02",items:[
    "로열 카지노 테마를 실제 카지노처럼 다시 그렸어요. 블랙잭 테이블에서 딜러가 카드를 돌리고 손님들이 앉아 있어요. 룰렛 테이블과 크루피어, 술병이 진열된 바, 옆면이 보이는 슬롯머신, 금장 기둥과 벽등, 샹들리에가 있어요.",
    "이모티콘 3개가 늘었어요: 맛있다!, 이거 맛없다ㅠㅠ, 이거지!",
  ],shots:[{"cap": "테마 · 로열 카지노", "before": "notes/th2-casino-after.jpg", "after": "notes/casino3.jpg"}]},
  {ver:"1.39",time:"16:31",date:"2026.12.02",items:[
    "PC에서 주사위나 카드를 누르다가 끌려서 브라우저 검색창으로 넘어가던 것을 막았어요. 게임 화면의 그림은 끌어다 놓기와 글자 선택이 되지 않아요.",
    "게임 중에는 '새 버전이 있어요' 알림을 미뤘다가 판이 끝나면 보여줘요. 알림이 뜨면서 화면이 밀리던 것을 막기 위해서예요.",
  ]},
  {ver:"1.38",time:"16:20",date:"2026.12.02",items:[
    "이모티콘 2개가 늘었어요: 신고합니다!, 너 수상해…",
  ]},
  {ver:"1.37",time:"16:11",date:"2026.12.02",items:[
    "레벨 전용 보상이 나왔어요. 포인트로는 살 수 없고, 그 레벨에 오르면 받아요. 컨셉은 '별빛 → 초신성'이에요: Lv 5 칭호 별지기 · Lv 10 별빛 주사위 · Lv 15 카드 뒷면 별자리 · Lv 20 이모티콘 3종 · Lv 25 카드 앞면 별밤 · Lv 30 BGM 별의 노래 · Lv 35 닉네임 효과 별무리 · Lv 40 테마 별빛 천문대 · Lv 50 초신성 주사위와 테마 초신성.",
    "이미 도달한 레벨의 보상은 접속하면 한꺼번에 지급돼요. 받은 보상은 꾸미기 상점의 해당 탭에서 장착하고, 마이페이지의 '레벨 보상'에서 목록을 볼 수 있어요.",
    "태엽 공방: 왼쪽 증기구가 시계에 가려지지 않게 배관을 옮겼고, 빨간 핸들 밸브와 배관을 더 넣었어요.",
  ],shots:[{"cap": "레벨 보상 · 칭호·닉네임·주사위·이모티콘과 보상 목록", "after": "notes/lv-rewards.jpg"}, {"cap": "레벨 보상 · 카드 뒷면 별자리와 앞면 별밤", "after": "notes/lv-cards.jpg"}, {"cap": "레벨 보상 테마 · 별빛 천문대(Lv 40)와 초신성(Lv 50)", "after": "notes/lv-themes.jpg"}, {"cap": "태엽 공방 · 밸브와 배관", "after": "notes/steam-valves.jpg"}]},
  {ver:"1.36",time:"15:58",date:"2026.12.02",items:[
    "태엽 공방 테마를 실사 느낌으로 바꿔 봤어요(시험 적용). 기어에 금속 결과 광택, 솟은 테두리와 볼트, 바닥 그림자가 생겼고, 벽은 리벳 박힌 철판, 배관은 둥근 구리관으로 보여요. 시계와 무브먼트에는 유리 반사와 그림자가 들어갔어요.",
  ],shots:[{"cap": "태엽 공방 · 실사 느낌", "before": "notes/th2-steam.jpg", "after": "notes/steam-real.jpg"}]},
  {ver:"1.35",time:"15:51",date:"2026.12.02",items:[
    "태엽 공방의 시계 무브먼트를 실제 오토매틱 시계 뒷면처럼 다시 그렸어요. 줄무늬 브리지와 각인, 금테 루비와 청색 나사, 조정 나사가 달린 밸런스 휠과 숨 쉬는 헤어스프링, 똑딱이는 이스케이프 휠, 위에서 흔들리는 금색 로터가 있어요.",
    "라스트 카드를 잡거나 잡혔을 때 뜨는 알림이 화면 아래까지 세로로 길게 늘어나던 것을 고쳤어요.",
  ],shots:[{"cap": "태엽 공방 · 오토매틱 무브먼트", "after": "notes/movement.jpg"}]},
  {ver:"1.34",time:"15:46",date:"2026.12.02",items:[
    "태엽 공방 테마를 보강했어요. 크고 작은 기어가 40개 넘게 맞물려 돌아요. 넓은 모니터에서는 시계가 왼쪽 여백, 밸런스 휠이 오른쪽 여백에 놓여서 가운데 창에 가려지지 않아요.",
    "태엽 공방 배경음에 밸브에서 증기가 뿜어지는 소리가 간간이 들려요. 기어 걸리는 소리는 처음 그대로예요.",
  ],shots:[{"cap": "태엽 공방 · 넓은 화면", "after": "notes/steam2.jpg"}]},
  {ver:"1.33",time:"15:39",date:"2026.12.02",items:[
    "계정 레벨이 생겼어요. 게임을 하면 경험치가 쌓이고 레벨이 올라요(최고 50). 사람과 겨루면 승리 100 / 패배 50, 봇전은 승리 15(쉬움)·25(보통)·40(어려움) / 패배 10이고 봇전 경험치는 하루 300까지예요. 네 게임이 같은 레벨을 써요.",
    "지금까지의 전적으로 경험치를 소급해서, 기존 유저는 이미 그만큼 레벨이 올라 있어요.",
    "레벨이 오를 때마다 20P, 5의 배수 레벨에서는 50P를 더 받아요. 이미 오른 레벨만큼의 포인트도 지급됐어요.",
    "이름 옆에 레벨 뱃지가 붙어요(대기실·게임 화면·채팅·로비·프로필). 10레벨마다 브론즈 → 실버 → 골드 → 플래티넘 → 다이아로 바뀌고, 50레벨은 초신성 뱃지예요.",
    "승수 메달을 새로 그렸어요. 리본이 달린 동·은·금메달과, 100승부터는 빛나는 보석 메달이에요.",
    "마이페이지에서 다음 레벨까지 남은 경험치를 막대로 볼 수 있어요.",
    "레벨 전용 보상(포인트로는 살 수 없는 주사위·카드·테마 등)은 지금 만들고 있어요. 나오는 날, 이미 달성한 레벨의 보상을 한꺼번에 받게 돼요.",
    "채팅창에서 닉네임 효과(오로라·용암·황금 왕관 등)가 잘려 보이던 것을 고쳤어요. 이름 주변에 여유를 두고 줄 간격도 조금 넓혔어요.",
    "닉네임 효과 '홀로그램'을 오로라와 확실히 다르게 바꿨어요. 어두운 포일 판 위에 무지갯빛 글자가 흐르고 빛줄기가 지나가요.",
    "태엽 공방 배경음에서 기어 걸리는 소리가 주사위 굴리는 소리처럼 들리던 것을, 짧고 맑은 금속음으로 바꾸고 줄였어요.",
  ],shots:[{"cap": "레벨 뱃지와 새 메달", "after": "notes/level.jpg"}]},
  {ver:"1.32",time:"15:26",date:"2026.12.02",items:[
    "닉네임 효과 8종이 상점에 새로 나왔어요: 석양(60P), 얼음 결정(90P), 캔디(130P), 맹독(140P), 번개(160P), 용암(320P), 홀로그램(380P), 황금 왕관(400P).",
    "꾸미기 효과를 가격에 맞춰 차등했어요. 비쌀수록 움직임과 빛이 풍성해요. 전설 등급 닉네임(용암·홀로그램·황금 왕관)은 이름 뒤로 빛이 번지고 장식이 움직여요.",
    "칭호도 가격대에 맞춰 보강했어요. 150P대는 금빛 테두리, 320P(펠트 위의 전설·카드의 제왕)는 더 크게·빛줄기·숨 쉬는 후광, 500P 사이버 펑크는 네온 테두리가 맥동하고 스캔 빔과 깜빡이는 커서가 생겼어요. 이미 가진 분도 그대로 적용돼요.",
  ],shots:[{"cap": "새 닉네임 효과 8종", "after": "notes/nick2.jpg"}, {"cap": "가격대별 칭호", "after": "notes/title2.jpg"}]},
  {ver:"1.31",time:"15:16",date:"2026.12.02",items:[
    "새 테마 '태엽 공방'(스팀펑크)이 상점에 나왔어요. 서로 맞물려 도는 황동·구리 기어, 실제 시각을 가리키는 스켈레톤 시계, 오토매틱 시계처럼 뛰는 밸런스 휠, 배관과 증기, 전구가 있는 작업실이에요. (전설 등급 · 520P)",
    "태엽 공방 테마에서는 전용 배경음 '태엽 소리'가 나와요. 초침의 똑딱 소리, 기어가 걸리는 소리, 낮은 기계 울림에 오르골 가락이 얹혀요. (♪에서 BGM을 켜면 들려요)",
  ],shots:[{"cap": "테마 · 태엽 공방", "after": "notes/th2-steam.jpg"}]},
  {ver:"1.30",time:"15:07",date:"2026.12.02",items:[
    "화면 테마 7종의 그림을 크게 보강했어요. 로열 카지노(슬롯머신·룰렛 테이블·샹들리에), 할로윈 밤(유령의 집·해골·유령·허수아비·빗자루 탄 마녀·제각각인 호박), 가을 단풍(진짜 단풍잎·은행잎 모양, 낙엽 더미, 숲), 겨울 눈밤(산타와 루돌프 썰매, 눈밭을 걷는 사슴·여우·토끼, 오두막), 파도치는 바다(뾰족한 파도 마루와 거품, 바위 물보라, 등대), 햇살 비치는 바닷속(침몰선, 거북·해파리·가오리·상어·물고기 떼), 벚꽃 바람(크게 퍼진 벚나무).",
    "그림을 많이 보강한 가을 단풍·겨울 눈밤·할로윈 밤·파도치는 바다 테마는 상점 등급이 전설로 올랐어요. 가격은 그대로예요.",
    "이모티콘 2개가 늘었어요: 쏘옥 쏙쏙, 까비~",
    "카드 뒷면 '황금 용'을 용 없이 새로 그리고 이름을 '황금 태양'으로 바꿨어요. 금테 액자와 햇살 메달, 보석 장식에 빛이 은은하게 흘러요.",
  ],shots:[{"cap": "카드 뒷면 · 황금 태양", "after": "notes/goldback.jpg"}, {"cap": "테마 · 로열 카지노", "before": "notes/th2-casino-before.jpg", "after": "notes/th2-casino-after.jpg"}, {"cap": "테마 · 할로윈 밤", "before": "notes/th2-halloween-before.jpg", "after": "notes/th2-halloween-after.jpg"}, {"cap": "테마 · 가을 단풍", "before": "notes/th2-autumn-before.jpg", "after": "notes/th2-autumn-after.jpg"}, {"cap": "테마 · 겨울 눈밤", "before": "notes/th2-winter-before.jpg", "after": "notes/th2-winter-after.jpg"}, {"cap": "테마 · 파도치는 바다", "before": "notes/th2-ocean-before.jpg", "after": "notes/th2-ocean-after.jpg"}, {"cap": "테마 · 햇살 비치는 바닷속", "before": "notes/th2-deep-before.jpg", "after": "notes/th2-deep-after.jpg"}, {"cap": "테마 · 벚꽃 바람", "before": "notes/th2-sakura-before.jpg", "after": "notes/th2-sakura-after.jpg"}]},
  {ver:"1.29",time:"14:12",date:"2026.12.02",items:[
    "위쪽 ♪ 버튼을 누르면 배경 음악 창이 열려요. 켜기/끄기, 곡 넘김(◀ ▶), BGM 음량과 효과음 음량을 따로 조절할 수 있어요. 음량은 각자 자기 화면에만 적용돼요.",
    "방에서는 방장이 고른 곡이 모두에게 나와요. 방장이 가진 곡 중에서 ◀ ▶로 고르고, 다른 사람 화면에서는 곡 넘김 버튼이 꺼져 있어요. 방장이 곡을 정하지 않으면 각자 고른 곡이 나와요.",
  ]},
  {ver:"1.28",time:"13:52",date:"2026.12.02",items:[
    "방에 들어갔는데 '테이블에 연결됐지만 게임 정보를 아직 받지 못했어요'만 뜨고 멈추던 문제를 고쳤어요. 방장의 인터넷이 잠깐 끊겼다 다시 붙으면 방 정보가 비워진 채로 전달되던 것이 원인이었어요. (방장 화면이 새 버전이어야 해요. 방장이 새로고침하면 바로 적용돼요.)",
  ]},
  {ver:"1.27",time:"13:28",date:"2026.12.02",items:[
    "타짜 패러디 이모티콘 3개가 늘었어요: 싸늘하다…, 자 지금부터 확인 들어가겠습니다잉, 이봐 예림이! 그 패 봐봐!",
  ]},
  {ver:"1.26",time:"13:02",date:"2026.12.02",items:[
    "이모티콘 7개가 늘었어요: 사기치지마, 말도 안 돼, 살려주세요, 선물이에요, You just activated my trap card!, Take the L~, 요트 가즈아!!!",
    "새 버전 알림이 화면 위에 떠서 창 제목·닫기 버튼과 위쪽 칸을 가리던 것을, 페이지 맨 위의 얇은 띠로 바꿨어요.",
  ]},
  {ver:"1.25",time:"12:20",date:"2026.12.02",items:[
    "카드 뒷면 '황금 용'을 다시 그렸어요. S자로 몸을 튼 금빛 쌍룡이 여의주를 사이에 두고 좌우 대칭으로 마주 봐요.",
    "처음 화면 위쪽에 블랙잭·텍사스 홀덤으로 바로 가는 링크가 생겼어요.",
  ],shots:[{cap:"카드 뒷면 · 황금 용 (쌍룡)",after:"notes/dragon.png"}]},
  {ver:"1.24",time:"12:00",date:"2026.12.02",items:[
    "카드 뒷면 '황금 용'이 새로워졌어요. 금빛 용이 카드 테두리를 따라 구불구불 돌면서 여의주를 쫓아가요. 이미 가진 분도 바로 바뀌어요.",
    "블랙잭과 텍사스 홀덤이 새로 열렸어요! 처음 화면의 [게임 고르기]에서 갈 수 있고, 카드 앞·뒷면 꾸미기는 세 카드 게임이 함께 써요.",
  ],shots:[{cap:"카드 뒷면 · 황금 용",after:"notes/dragon.png"}]},
  {ver:"1.23",time:"11:26",date:"2026.12.02",items:[
    "상점에 [테마]가 생겼어요. 사이트 전체 배경이 바뀌고, 요트·원카드 둘 다에 적용돼요. 색만 바꾸는 테마 5종(40P)과 움직이는 배경 11종(봄·여름·가을·겨울·할로윈·바다·수정 동굴·카지노·바닷속·벚꽃 바람·열대 휴양지)이 있어요. 사기 전에 [미리보기]로 10초 동안 볼 수 있어요.",
    "배경 음악(BGM)이 생겼어요. 위쪽 ♪ 버튼으로 켜고 꺼요. 기본은 라운지 재즈이고, 움직이는 테마를 쓰면 그 테마에 맞는 곡이 나와요. 상점 [BGM]에서 곡만 따로 사서 고를 수도 있어요. 모든 곡은 직접 만든 창작곡이에요.",
    "코드 입장 칸에 0·1·O·I가 들어간 값을 넣으면, 방 코드에는 그 글자를 쓰지 않는다고 알려 줘요(비밀번호와 헷갈릴 때).",
  ],shots:[{cap:"테마 · 열대 휴양지",after:"notes/theme-resort.jpg"},{cap:"테마 · 햇살 비치는 바닷속",after:"notes/theme-deep.jpg"},{cap:"테마 · 벚꽃 바람",after:"notes/theme-sakura.jpg"}]},
  {ver:"1.22",time:"11:05",date:"2026.12.02",items:[
    "게임 도중 튕겼다가 다시 들어오면 새 사람으로 처음부터 시작하던 문제를 고쳤어요. 이제 하던 자리와 기록으로 돌아와요. (오늘 낮 업데이트 뒤에 생긴 문제였어요)",
    "이모티콘 말풍선 글씨가 흐리게 보이던 것을 또렷하게 고쳤어요.",
    "상점 아이템에 등급(일반·고급·희귀·전설)이 표시돼요. 최근 많이 팔린 아이템에는 🔥 HOT 표시가 붙어요.",
    "봇전 포인트를 올렸어요. 이기면 쉬움 3P·보통 5P·어려움 8P, 하루 최대 40P예요.",
  ]},
  {ver:"1.21",time:"10:38",date:"2026.12.02",items:[
    "게임 중에도 대기실·게임판·채팅의 닉네임을 누르면 그 사람 프로필이 열려요. 거기서 바로 친구 추가를 할 수 있어요.",
    "같은 계정이면 다른 브라우저나 폰(카카오톡 안, 삼성 인터넷 등)으로 들어와도 같은 사람으로 봐요. 하던 방에 들어오면 내 자리와 점수·손패를 그대로 이어받고, 먼저 있던 화면은 방에서 나가요. (로그인했을 때)",
    "대기실에 봇전 포인트(이기면 쉬움 2P·보통 3P·어려움 5P, 하루 최대 20P)를 항상 보여 줘요.",
  ]},
  {ver:"1.20",time:"10:19",date:"2026.12.02",items:[
    "봇전이 방 안으로 들어왔어요. 방을 만든 뒤 대기실에서 [🤖 봇 추가]를 누를 때마다 봇이 한 명씩 들어와요(8명까지). 봇마다 쉬움·보통·어려움을 고를 수 있어요.",
    "친구와 봇이 섞인 판도 할 수 있어요. 혼자 봇만 넣고 하면 봇전으로 마이페이지에 기록되고, 사람이 2명 이상이면 사람끼리의 순위만 전적에 남아요.",
    "처음 화면의 봇전 칸은 없어졌어요.",
    "휴대폰에서 방에 들어가면 위쪽의 테이블 코드 칸이 찌그러져 '테이블' 글자가 세로로 깨지고 로고를 가리던 문제를 고쳤어요.",
  ],shots:[{cap:"봇전: 처음 화면의 봇과 대결 → 방 안에서 봇 추가",before:"notes/bots-before.jpg",after:"notes/bots-after.jpg"},{cap:"휴대폰 방 화면 위쪽",before:"notes/header-before.jpg",after:"notes/header-after.jpg"}]},
  {ver:"1.19",time:"10:06",date:"2026.12.02",items:[
    "친구 기능이 생겼어요. 닉네임을 눌러 프로필을 열고 [친구 추가]를 누르면 요청이 가요. 요청이 오면 화면 위에 바로 수락/거절 알림이 떠요.",
    "오른쪽 아래 [친구] 버튼에서 친구가 지금 어디서 노는지(온라인(요트다이스)·온라인(원카드)) 또는 오프라인인지 볼 수 있어요. 원하면 나를 자리비움으로 표시할 수도 있어요.",
    "친구마다 10자 메모를 달 수 있어요. 메모는 나만, 친구 목록에서만 보여요.",
  ]},
  {ver:"1.18",time:"10:03",date:"2026.12.02",items:[
    "게임 도중 방장이 새로고침하면 사람마다 차례가 다르게 보여서 아무도 카드를 못 내고 멈추던 문제를 고쳤어요.",
    "카드마다 윤곽선이 생겨서, 겹쳐 있어도 한 장씩 구별돼요. 모서리의 무늬 표시도 조금 커졌어요.",
    "어두운 카드(미드나이트·사이버 네온)는 무늬를 더 또렷하게 하고, 낼 수 없는 카드도 덜 어둡게 보여요.",
    "채팅에 이모티콘이 생겼어요. 입력창 옆 😊을 누르면 동글동글한 몽이가 말풍선으로 인사하고, 응원하고, 도발해요. (라운지 채팅에서도 돼요)",
    "조커의 별이 카드 정가운데에 오도록 맞췄어요. 어두운 카드에서 검은 조커가 바탕에 묻히던 것도 고쳤어요.",
    "크리스마스 카드 뒷면이 리본을 묶은 선물 포장 디자인으로 바뀌었어요. 이미 산 분도 바로 바뀌어요.",
    "새 카드 뒷면 '눈사람 친구'가 상점에 나왔어요. 눈 오는 밤에 목도리를 두른 눈사람이 살랑살랑 흔들려요.",
  ],shots:[{cap:"카드 윤곽선 (겹친 어두운 카드)",before:"notes/outline-before.jpg",after:"notes/outline-after.jpg"},{cap:"조커 가운데 맞춤 · 어두운 카드의 검은 조커",before:"notes/joker-before.jpg",after:"notes/joker-after.jpg"},{cap:"크리스마스 카드 뒷면",before:"notes/xmas-before.jpg",after:"notes/xmas-after.jpg"},{cap:"새 카드 뒷면 '눈사람 친구'",after:"notes/snowman.jpg"},{cap:"채팅 이모티콘",after:"notes/stickers.jpg"}]},
  {ver:"1.17",time:"17:56",date:"2026.12.01",items:[
    "얻기 힘든 업적 7개가 생겼어요. 판수가 아니라 실력과 상황으로 받는 업적이에요: 원카드 3연승·5연승, 6명 이상 판에서 1등, 그리고 숨은 업적 몇 개.",
    "카드 앞면 크래프트지·골드 포일에서 빨간 무늬(♥♦)와 검은 무늬(♠♣)가 잘 구별되게 색을 바꿨어요. 이미 산 분도 바로 바뀌어요.",
    "어두운 카드 뒷면(느와르 골드 등)이 어두운 펠트 위에서도 카드 테두리가 보여요.",
  ]},
  {ver:"1.16",time:"17:17",date:"2026.12.01",items:[
    "누가 방에 들어오면 입장음이, 누가 나가거나 연결이 끊기면 오프라인 효과음이 나요. (소리가 켜져 있을 때)",
    "새로고침하거나 연결이 잠깐 끊겼다 돌아와도 다른 사람 점수표가 빈칸으로 보이지 않고 바로 이어서 보여요.",
    "게임 도중 점수표가 모두 비는 문제를 찾고 있어요. 그런 일이 생기면 원인 확인용 연결 기록(테이블 코드와 기기 번호만)을 자동으로 한 번 보내요.",
  ]},
  {ver:"1.15",time:"15:47",date:"2026.12.01",items:[
    "채팅 읽어 주기가 더 빨리 시작돼요. 인터넷에서 받아오는 목소리보다 기기에 들어 있는 목소리를 먼저 쓰고, 처음 화면을 누를 때 목소리를 미리 준비해 둬요.",
    "상점의 '네 가지 색' 카드 앞면 미리보기에 ♥·♦·♣ 카드가 보여서, 다른 앞면과 무엇이 다른지 알 수 있어요.",
  ]},
  {ver:"1.14",time:"12:14",date:"2026.12.01",items:[
    "채팅 기록을 열면 가장 최근 대화부터 보여요. 게임을 하다 로비로 돌아와도 라운지 채팅이 최신 대화에 맞춰져 있어요.",
  ]},
  {ver:"1.13",time:"11:57",date:"2026.12.01",items:[
    "출석 체크가 생겼어요. 로그인하고 들어오면 하루 한 번 자동으로 출석돼요. 누적 출석 3·7·15·30·50·100일에 보너스 포인트(30~800P)를 받고, 그 뒤로는 50일마다 400P를 받아요. 연속이 아니라 누적이라 빠진 날이 있어도 괜찮아요.",
    "마이페이지 포인트 탭에서 이번 달 출석 달력과 다음 보너스까지 남은 날을 볼 수 있어요."
  ]},
  {ver:"1.12",time:"09:43",date:"2026.12.01",items:[
    "업적 목록에서 달성한 업적마다 전체 유저의 몇 %가 달성했는지 보여요.",
    "프로필의 업적 개수에 다른 게임 업적까지 같이 세던 문제를 고쳤어요."
  ]},
  {ver:"1.11",time:"07:44",date:"2026.12.01",items:[
    "가끔 카드와 꾸미기이 잠깐 기본 모양으로 돌아가던 문제를 고쳤어요. 상대 연결이 잠깐 끊기거나, 판이 끝나고 기록을 새로 읽을 때 생기던 일이에요.",
    "서버를 덜 쓰도록 다듬었어요. 다른 사람의 꾸미기와 메달은 5분마다 다시 읽고, 꾸미기를 바꾸면 그때 바로 다시 읽어요. 데이터베이스의 보안 규칙과 색인도 더 빠르게 손봤어요."
  ]},
  {ver:"1.10",time:"02:51",date:"2026.12.01",items:[
    "공격 카드(2·A·조커)를 내거나 3으로 공격을 막으면, 낸 사람의 카드 앞면 테마로 효과가 터져요. 벚꽃은 꽃잎, 바다는 물보라, 사이버는 전기 스파크, 골드는 금가루, 홀로그램은 무지개 별이에요. 센 공격과 조커는 테이블이 흔들려요.",
    "칭호마다 디자인이 달라졌어요. 사이버 펑크는 네온 글리치, 벚꽃 엔딩은 꽃잎이 흩날리는 분홍, 펠트 위의 전설은 초록 펠트와 굴러가는 주사위, 카드의 제왕은 왕관과 바뀌는 카드 무늬예요. 주사위의 신은 황금 후광 그대로예요.",
    "마이페이지에 '칭호' 탭이 생겼어요. 가진 칭호를 모두 볼 수 있고, 그중 하나를 대표 칭호로 고르면 다른 사람에게는 그 칭호만 보여요.",
    "효과가 화려해진 고급 상품은 값을 올렸어요. 이미 산 상품은 산 값 그대로 계산돼서 남은 포인트는 줄지 않아요."]},
  {ver:"1.9",time:"02:39",date:"2026.12.01",items:[
    "카드 뒷면도 테마 무늬로 바꿨어요(벚꽃 꽃잎, 물결 비늘, 잭오랜턴, 크리스마스 눈꽃, 네온 회로, 보석). 은하수 뒷면에는 가끔 별똥별이 지나가요.",
    "카드 앞면도 벚꽃, 바다 물결, 사이버 네온(번쩍임), 크래프트지 결, 미드나이트 별빛이 들어갔어요.",
    "요트 다이스 상점의 주사위와 펠트에도 테마마다 움직이는 효과가 생겼어요."]},
  {ver:"1.8",time:"19:24",date:"2026.11.30",items:[
    "'라스트 카드' 버튼이 이제 내 카드 위(내 카드 장수 옆)에 늘 떠 있어요. 누를 수 있을 때만 빨갛게 켜지고, 버튼이 갑자기 나타나면서 '한 장 뽑기'가 잘못 눌리던 일이 없어요.",
    "라스트 카드 잡기를 공평하게 바꿨어요. 이제 먼저 도착한 사람이 아니라, 각자 화면에서 더 빨리 반응한 사람이 이겨요. 그래서 인터넷이 느린 휴대폰(특히 아이폰)도 손해 보지 않아요. 대신 잡기 결과가 0.7초쯤 늦게 떠요.",
    "포인트를 훨씬 쉽게 모을 수 있게 바꿨어요. 온라인 판마다 참가 3P에 1등 +15P, 2등 +7P(3명 이상), 3등 +3P(4명 이상)를 받아요. 하루 첫 온라인 판은 +10P를 더 받아요. 봇전 승리는 쉬움 2P·보통 3P·어려움 5P(게임마다 하루 최대 20P)예요. 지금까지 한 판에도 똑같이 적용돼요.",
    "상점에 벚꽃·바다·할로윈·크리스마스·사이버 네온·보석 테마 상품 42가지를 더했어요(닉네임, 칭호, 주사위, 펠트, 카드 뒷면, 카드 앞면).",
    "채팅 말풍선의 닉네임을 밝은 이름표 위에 보여 줘서, 어두운 색이나 네온 닉네임도 잘 보여요.",
    "휴대폰에서 채팅 읽어 주기가 안 들리던 문제를 고쳤어요. 화면을 처음 터치할 때 소리를 미리 깨워 둬요.",
    "연결을 도와주던 중계 서버 중 하나(체험판)가 끝나서 빼고, 남은 무료 중계 서버로 연결해요."]},
  {ver:"1.7",time:"16:25",date:"2026.11.29",items:[
    "업데이트 뒤 여럿이 한꺼번에 새로고침했을 때 내 카드가 바뀌던 문제를 고쳤어요. 내 카드를 이 기기에도 저장해 두고, 방장이 바뀐 사이에 나가 있었어도 돌아오면 원래 카드로 되돌려 받아요.",
    "방장이 새로고침해도 방장이 쉽게 넘어가지 않게, 게임 중 방장이 넘어가는 시간을 20초에서 30초로 늘렸어요."]},
  {ver:"1.6",time:"16:11",date:"2026.11.29",items:[
    "방 채팅을 소리 내어 읽어 줘요. 마이페이지의 '목소리' 탭에서 내 목소리(기본, 낮고 굵은, 높고 맑은, 빠른, 느긋한, 아나운서, 아이, 할아버지, 로봇)를 고르면, 내가 쓴 채팅이 다른 사람에게 그 목소리로 들려요. 목소리는 계정에 저장돼서 요트 다이스와 원카드에서 똑같아요.",
    "읽어 주기를 듣기 싫으면 마이페이지 '목소리' 탭에서 끌 수 있어요(이 기기에서만). 소리가 꺼져 있으면 읽지 않아요.",
    "방 채팅에도 라운지처럼 링크·전화번호·광고 문구를 막고, 같은 말을 연달아 보내지 못하게 했어요. 욕설은 가려지고 읽어 줄 때도 빠져요."]},
  {ver:"1.5",time:"16:04",date:"2026.11.29",items:[
    "이제 원카드를 최대 8명까지 할 수 있어요. 5명 이상이면 카드 두 벌(108장, 조커 4장)을 써서 카드가 모자라지 않아요. 5~6명은 6장씩, 7~8명은 5장씩 받아요.",
    "휴대폰에서 상대가 5명 이상이면 두 줄로 보여요."]},
  {ver:"1.4",time:"15:59",date:"2026.11.29",items:[
    "게임 시작 때 내 카드가 0장으로 보이고 차례가 멈추던 문제를 고쳤어요. 내 카드 수가 판과 다르면 방장에게 자동으로 다시 받아와요.",
    "방장이 튕겨서 20초 넘게 안 돌아오면 다음 사람이 방장을 이어받고, 하던 판을 그대로 이어가요. 남은 사람들의 카드는 그대로예요. 튕긴 방장의 카드는 같은 장수만큼 새로 받아요.",
    "방장이 새로고침했을 때 다른 사람 화면에 카드 장수가 하나 다르게 보이던 문제를 고쳤어요.",
    "화면 아래에 따로 뜨던 큰 잡기 버튼을 없앴어요. 잡기는 내 카드 아래 '라스트 카드' 버튼으로 해요. 알림 문구도 한 줄로 짧게 줄였어요."]},
  {ver:"1.3",time:"15:39",date:"2026.11.29",items:[
    "봇전 중에 새로고침해도 하던 판이 그대로 이어져요. 나가기를 누르면 저장된 판은 지워져요.",
    "온라인에서 누가 튕기면 다른 사람들은 계속 하다가, 그 사람 차례가 오면 돌아올 때까지 기다려요. 예전처럼 대신 한 장을 뽑지 않아요. 화면에 '○○님 기다리는 중'이 보여요.",
    "돌아오지 않는 사람은 방장이 내보낼 수 있어요. 게임 중에 내보내면 그 사람 카드는 덱으로 돌아가고 꼴찌가 돼요.",
    "'라스트 카드!' 알림 크기를 작게 줄였어요."]},
  {ver:"1.2",time:"15:32",date:"2026.11.29",items:[
    "다른 사람이 카드 2장이 되면 내 카드 아래 '라스트 카드' 버튼이 '라스트 카드! (잡기)'로 바뀌어 켜져요. 그 사람보다 먼저 누르면 그 사람이 2장을 먹어요.",
    "잡기 버튼이 켜지는 시간을 내 화면 기준으로 바꿨어요. 휴대폰마다 시계가 조금 달라도 늦게 켜지지 않아요.",
    "봇이 '라스트 카드'를 너무 빨리 외쳐서 잡을 틈이 없던 문제를 고쳤어요. 봇이 외치는 데 걸리는 시간과 나를 잡기까지 기다리는 시간을 비슷하게 맞췄어요.",
    "누가 '라스트 카드'를 외치거나, 잡히거나, 안 외쳐서 벌칙을 받으면 모두의 화면 가운데에 큰 알림이 떠요.",
    "카드 소리를 크게 바꿨어요. 카드를 낼 때 '착' 하는 소리가 나고, 내 차례가 오면 짧은 알림음이 울려요."]},
  {ver:"1.1",time:"11:21",date:"2026.11.29",items:[
    "순위 창에 어느 기간의 기록인지 보여 줘요. 오늘은 '11월 29일 (일)', 이번 주는 '11월 4주차 · 11.23 ~ 11.29', 이번 달은 '2026년 11월', 올해는 '2026년'처럼 나와요."]},
  {ver:"1.0",time:"10:58",date:"2026.11.29",items:[
    "원카드 라운지를 열었어요! 2~4명이 온라인으로 하거나, 카드봇 1~3명과 바로 할 수 있어요.",
    "공격(2·A·♠A·조커), 받아치기, 3으로 막기, J 건너뛰기, Q 방향 바꾸기, K 한 번 더, 7 무늬 바꾸기, 20장 파산 규칙이에요.",
    "카드가 2장일 때 '라스트 카드'를 먼저 눌러야 해요. 그냥 내거나 다른 사람이 먼저 누르면 2장을 먹어요.",
    "내 카드는 나만 보여요. 관전하는 사람도 다른 사람의 카드는 볼 수 없어요.",
    "요트 다이스 계정 그대로 로그인돼요. 포인트를 함께 쓰고, 원카드 업적·순위·전적이 따로 쌓여요. 상점에 카드 뒷면·앞면 꾸미기가 생겼어요."]}
];
// One 공지 window for everything the players should know: version update notes (CHANGELOG, in this
// file) and notices the admin writes (posts with board = 'notice'), newest first. Every item can be
// liked or disliked; pressing the same button again cancels. Update notes count in news_votes
// (per version), written notices in votes (per post).
const NV={counts:{},mine:{},pcounts:{},pmine:{},notices:[],busy:false,ok:false,composing:false};
// release time (KST) of an update, so written notices fall between updates in the right order
function clTime(c,i){const [y,m,d]=c.date.split(".").map(Number),[hh,mm]=(c.time||"23:59").split(":").map(Number);return new Date(y,m-1,d,hh,mm,0).getTime()-i*1000}
function newsItems(){
  const u=CHANGELOG.map((c,i)=>({kind:"u",key:"u:"+c.ver,t:clTime(c,i),c}));
  const n=NV.notices.map(p=>({kind:"n",key:"n:"+p.id,t:new Date(p.created_at).getTime(),p}));
  return u.concat(n).sort((a,b)=>b.t-a.t);
}
function newsLabel(it){return it.kind==="u"?`${it.c.date} ver ${it.c.ver} 업데이트 공지`:`${fmtDate(it.p.created_at).slice(0,10)} ${it.p.title}`}
function newsSeen(key){const s=store.get("oc-news-seen");return s===key||"u:"+s===key}
function renderNews(){
  const top=newsItems()[0];
  $("newsText").textContent=newsLabel(top);
  $("newsNew").hidden=newsSeen(top.key);
}
function newsActs(kind,id){
  const c=(kind==="u"?NV.counts[id]:NV.pcounts[id])||{up:0,down:0},my=(kind==="u"?NV.mine[id]:NV.pmine[id])||0;
  return`<div class="pacts nacts" data-kind="${kind}" data-id="${esc(id)}" ${NV.ok?"":"hidden"}>
    <button class="vote up${my===1?" on":""}" type="button" data-v="1" aria-pressed="${my===1}" title="좋아요">${THUMB(1)}<span>좋아요</span> <b>${c.up}</b></button>
    <button class="vote down${my===-1?" on":""}" type="button" data-v="-1" aria-pressed="${my===-1}" title="싫어요">${THUMB(-1)}<span>싫어요</span> <b>${c.down}</b></button>
    ${kind==="n"&&ACC.admin?`<button class="btn ghost small" type="button" data-del="${esc(id)}">삭제</button>`:""}</div>`;
}
function newsItemHTML(it){
  const li=x=>`<ul class="cl">${x.map(s=>`<li>${esc(s)}</li>`).join("")}</ul>`;
  // pictures of what changed: "이전 / 이후" side by side (or just the new look)
  const shots=x=>Array.isArray(x)&&x.length?`<div class="clshots">${x.map(s=>`<figure class="clba">${s.cap?`<figcaption>${esc(s.cap)}</figcaption>`:""}<div class="ba${s.before?"":" one"}">${s.before?`<a href="${esc(s.before)}" target="_blank" rel="noopener"><img src="${esc(s.before)}" alt="이전 모습" loading="lazy" decoding="async"><span class="bal">이전</span></a>`:""}<a href="${esc(s.after)}" target="_blank" rel="noopener"><img src="${esc(s.after)}" alt="${s.before?"바뀐 모습":"새 모습"}" loading="lazy" decoding="async"><span class="bal aft">${s.before?"이후":"NEW"}</span></a></div></figure>`).join("")}</div>`:"";
  if(it.kind==="u")return{head:`ver ${esc(it.c.ver)}<span class="d">${esc(it.c.date)} · 업데이트</span>`,body:li(it.c.items)+shots(it.c.shots)+newsActs("u",it.c.ver)};
  return{head:`${esc(it.p.title)}<span class="d">${fmtDate(it.p.created_at)} · ${esc(it.p.author_name)}</span>`,body:`<div class="nbody">${esc(it.p.body)}</div>`+newsActs("n",String(it.p.id))};
}
function renderNewsBody(){
  const open=new Set([...document.querySelectorAll("#newsBody details[open]")].map(d=>d.dataset.key));
  const [top,...rest]=newsItems(),h=newsItemHTML(top);
  $("newsWrite").hidden=!ACC.admin||NV.composing;$("newsForm").hidden=!NV.composing;
  $("newsBody").innerHTML=`<p class="clhead">${h.head}</p>${h.body}`
    +(rest.length?`<h3>지난 공지</h3>`+rest.map(it=>{const x=newsItemHTML(it);return`<details class="clv" data-key="${esc(it.key)}" ${open.has(it.key)?"open":""}><summary>${x.head}</summary>${x.body}</details>`}).join(""):"");
}
async function loadNews(){
  if(!ACC.sb){if(!ACC.failed)setTimeout(loadNews,1200);return}
  try{
    const {data:posts,error:pe}=await ACC.sb.from("post_list").select("*").eq("board","notice").order("created_at",{ascending:false}).limit(30);
    if(pe)throw pe;
    NV.notices=posts||[];NV.pcounts={};for(const p of NV.notices)NV.pcounts[p.id]={up:p.up,down:p.down};
    const {data,error}=await ACC.sb.from("news_vote_counts").select("*");if(error)throw error;
    NV.counts={};for(const r of data||[])NV.counts[r.ver]={up:r.up,down:r.down};
    NV.mine={};NV.pmine={};
    const {data:s}=await ACC.sb.auth.getSession(),me=s&&s.session&&s.session.user.id;
    if(me){
      const {data:v}=await ACC.sb.from("news_votes").select("ver,value").eq("voter",me);for(const x of v||[])NV.mine[x.ver]=x.value;
      if(NV.notices.length){const {data:pv}=await ACC.sb.from("votes").select("post_id,value").eq("voter",me).in("post_id",NV.notices.map(p=>p.id));for(const x of pv||[])NV.pmine[x.post_id]=x.value}
    }
    NV.ok=true;
  }catch(e){NV.ok=false}
  renderNews();
  if(!$("news").hidden)renderNewsBody();
}
function openNews(){
  NV.composing=false;renderNewsBody();
  $("news").hidden=false;store.set("oc-news-seen",newsItems()[0].key);$("newsNew").hidden=true;
  loadNews();
}
$("newsBody").addEventListener("click",async e=>{
  const del=e.target.closest("button[data-del]");
  if(del){
    if(!confirm("이 공지를 지울까요? 지우면 되돌릴 수 없어요."))return;
    const {error}=await ACC.sb.from("posts").delete().eq("id",+del.dataset.del);
    if(error){toast("지우지 못했어요.");return}
    toast("공지를 지웠어요.");loadNews();return;
  }
  const b=e.target.closest(".nacts button.vote");if(!b||NV.busy)return;
  const box=b.closest(".nacts"),kind=box.dataset.kind,id=box.dataset.id,v=+b.dataset.v;
  const counts=kind==="u"?NV.counts:NV.pcounts,mine=kind==="u"?NV.mine:NV.pmine;
  const cur=mine[id]||0,next=cur===v?0:v,c=counts[id]||(counts[id]={up:0,down:0}),old={up:c.up,down:c.down,cur};
  NV.busy=true;
  if(cur===1)c.up--;if(cur===-1)c.down--;if(next===1)c.up++;if(next===-1)c.down++;mine[id]=next;renderNewsBody();
  try{
    const me=await voterId();let r;
    const tbl=kind==="u"?"news_votes":"votes",col=kind==="u"?"ver":"post_id",key=kind==="u"?id:+id;
    if(next===0)r=await ACC.sb.from(tbl).delete().eq(col,key).eq("voter",me);
    else if(cur===0)r=await ACC.sb.from(tbl).insert({[col]:key,value:next});
    else r=await ACC.sb.from(tbl).update({value:next}).eq(col,key).eq("voter",me);
    if(r.error)throw r.error;
  }catch(err){c.up=old.up;c.down=old.down;mine[id]=old.cur;renderNewsBody();toast("반영하지 못했어요. 잠시 후 다시 눌러 주세요.")}
  NV.busy=false;
});
// the admin writes notices right here
$("newsWrite").onclick=()=>{NV.composing=true;renderNewsBody();$("nMsg").textContent="";setTimeout(()=>$("nTitle").focus(),30)};
$("nCancel").onclick=()=>{NV.composing=false;renderNewsBody()};
$("nSend").onclick=async()=>{
  if(!ACC.sb||!ACC.admin||NV.busy)return;
  const title=$("nTitle").value.trim(),body=$("nBody").value.trim();
  if(!title){$("nMsg").textContent="제목을 적어 주세요.";return}
  if(!body){$("nMsg").textContent="내용을 적어 주세요.";return}
  NV.busy=true;$("nMsg").textContent="올리는 중…";
  const {error}=await ACC.sb.from("posts").insert({board:"notice",title:title.slice(0,60),body:body.slice(0,2000),author:ACC.uid});
  NV.busy=false;
  if(error){$("nMsg").textContent="올리지 못했어요. 잠시 후 다시 해 주세요.";return}
  $("nTitle").value="";$("nBody").value="";NV.composing=false;toast("공지를 올렸어요.");
  await loadNews();store.set("oc-news-seen",newsItems()[0].key);$("newsNew").hidden=true;
};
$("newsBtn").onclick=openNews;
$("newsClose").onclick=()=>{$("news").hidden=true};
$("news").addEventListener("click",e=>{if(e.target.id==="news")$("news").hidden=true});
renderNews();loadNews();

/* ---------- wiring ---------- */
$("nick").value=myName;
$("createBtn").onclick=()=>enterTable(newCode(),true);
$("joinBtn").onclick=()=>enterTable($("joinCode").value,false);
$("joinCode").addEventListener("keydown",e=>{if(e.key==="Enter")$("joinBtn").click()});
$("nick").addEventListener("keydown",e=>{if(e.key==="Enter")$("createBtn").click()});
$("readyBtn").onclick=()=>{myReady=!myReady;if(T)T.presence({ready:myReady}).catch(()=>{});renderLobby()};
$("addBotBtn").onclick=addBot;
// a player's name in a room (waiting room, table, chat): open their profile, where 친구 추가 is
document.addEventListener("click",e=>{
  const el=e.target.closest("[data-pcid]");if(!el||e.target.closest("button,a,select,input"))return;
  const cid=el.dataset.pcid;if(!cid||botSeat(cid))return;
  const u=cid===myCid?ACC.uid:uidOf(cid);
  if(isUUID(u))openProfile(u);else toast(cid===myCid?"로그인하면 마이페이지가 생겨요.":"로그인하지 않은 손님이라 프로필이 없어요.");
});
$("plist").addEventListener("change",e=>{const s=e.target.closest("[data-botlv]");if(s)setBotLv(s.dataset.botlv,s.value)});
$("plist").addEventListener("click",e=>{const b=e.target.closest("[data-botdel]");if(b)removeBot(b.dataset.botdel)});
$("startBtn").onclick=()=>{
  if(!G||!isOwner()||G.phase!=="lobby")return;   // only from the waiting room: never over a game in progress
  diag("start",[G.gid||0,G.v,G.players.length,peers.length]);
  if(G.players.length<2){toast("2명부터 시작할 수 있어요. 혼자라면 🤖 봇 추가로 봇을 넣어 주세요.");return}
  startGame(G.players.map(p=>botSeat(p.cid)?{cid:p.cid,name:p.name,lv:botLvOf(p.cid)}:{cid:p.cid,name:p.name}));
};
$("leaveBtn").onclick=leaveTable;$("quitBtn").onclick=leaveTable;$("overLeave").onclick=leaveTable;
$("endedOk").onclick=()=>{leave();$("homeMsg").textContent="종료된 게임이라 처음 화면으로 돌아왔어요."};
$("closeOver").onclick=()=>{overDismissed=G&&G.gid;$("over").hidden=true};
// 다시 하기: everyone goes back to the waiting room; once all press 준비, the 방장 starts.
$("againBtn").onclick=()=>{
  if(mode==="ai"){startAI(botLevel,G.players.length-1);return}
  if(!isOwner()||!G||G.phase!=="over")return;
  diag("again",[G.gid||0,G.v]);
  const pr=presentCids();
  commitG({phase:"lobby",players:G.players.filter(p=>pr.has(p.cid)).map(p=>({cid:p.cid,name:p.name,ready:p.cid===myCid}))});
  myReady=false;
  toast("대기실로 돌아왔어요. 모두 준비하면 시작할 수 있어요.");
};
$("copyCode").onclick=()=>{
  const done=()=>toast("코드를 복사했어요: "+code+(isOwner()?" · 보낸 뒤 이 화면으로 돌아와 주세요!":""));
  try{navigator.clipboard.writeText(code).then(done,()=>toast("코드: "+code))}catch(e){toast("코드: "+code)}
};
// A link only works when the page is hosted on the web (not opened as a local file).
function shareLink(){return /^https?:$/.test(location.protocol)&&code?location.origin+location.pathname+"#"+code:null}
$("copyLink").onclick=()=>{
  const l=shareLink();if(!l)return;
  try{navigator.clipboard.writeText(l).then(()=>toast("링크를 복사했어요."+(isOwner()?" 보낸 뒤 이 화면으로 돌아와 주세요!":"")),()=>toast(l))}catch(e){toast(l)}
};
// reset my ready flag whenever a table returns to the lobby
// Remember the phase BEFORE announcing anything: announcing re-renders, and if the phase still
// looked "new" it would announce again, forever (this froze the page on 다시 하기).
let prevPhase=null;const _render=render;render=function(){
  if(G&&G.phase!==prevPhase){
    const back=G.phase==="lobby"&&prevPhase&&prevPhase!=="lobby"&&mode==="online";
    prevPhase=G.phase;
    if(back){
      myReady=false;if(T)T.presence({ready:false}).catch(()=>{});
      if(!isOwner())setTimeout(()=>toast("대기실로 돌아왔어요. 준비를 눌러 주세요!"),0);
    }
  }
  _render();updateReg();saveTable();saveBoards();chatUI();peopleUI();acctUI();if(G&&G.closed)setTimeout(closeCheck,0);
};
// 접속자: a chip in the header with the head count; it opens the list of players and spectators
let peopleShown="";
function peopleUI(){
  const on=mode==="online"&&!!G;
  $("peopleBtn").hidden=!on;
  if(!on){$("people").hidden=true;peopleShown="";return}
  const {players,specs}=roomPeople();
  const here=players.filter(p=>!p.away).length+specs.length;
  $("peopleN").textContent=here;
  $("peopleBtn").setAttribute("aria-label",`접속자 ${here}명 보기`);
  if(!$("people").hidden)renderPeople(players,specs);
}
function renderPeople(players,specs){
  const own=ownerCid(),canKick=isOwner()&&G.phase!=="over",lobby=G.phase==="lobby";
  const item=(p,isPlayer)=>{
    let tags=(p.cid===myCid?'<span class="tag">나</span>':"")+(p.cid===own?'<span class="tag host">방장</span>':"");
    if(isPlayer&&p.away)tags+='<span class="tag bad">연결 끊김</span>';
    else if(isPlayer&&lobby&&p.cid!==own){const gp=G.players.find(x=>x.cid===p.cid);tags+=gp&&gp.ready?'<span class="tag ok">준비 완료</span>':'<span class="tag">대기 중</span>'}
    const kb=(p.cid!==myCid?`<button class="btn ghost small repb" type="button" data-rep="${esc(p.cid)}">신고</button>`+(p.bot?"":`<button class="btn ghost small" type="button" data-blk="${esc(p.cid)}">${opsBlocked(uidOf(p.cid),p.cid)?"가리기 풀기":"채팅 가리기"}</button>`):"")+(canKick&&p.cid!==myCid?`<button class="btn ghost small" type="button" data-kick="${esc(p.cid)}">내보내기</button>`:"");
    return `<li class="${isPlayer&&p.away?"away":""}"><span class="av" aria-hidden="true">${esc([...p.name][0]||"?")}</span><b data-pcid="${esc(p.cid)}">${nickHTML(p.name,lookOfCid(p.cid))}${medalOfCid(p.cid)}</b>${titleHTML(lookOfCid(p.cid))}${tags}<span class="sp" style="flex:1"></span>${kb}</li>`;
  };
  const html=`<h3>플레이어 ${players.length}명</h3><ul class="pplist">${players.map(p=>item(p,true)).join("")}</ul>`
    +`<h3>관전 ${specs.length}명</h3><ul class="pplist">${specs.length?specs.map(p=>item(p,false)).join(""):'<li class="empty">관전하는 사람이 없어요.</li>'}</ul>`;
  if(html===peopleShown)return;peopleShown=html;
  const body=$("peopleBody");body.innerHTML=html;
  body.querySelectorAll("button[data-kick]").forEach(b=>b.onclick=()=>kick(b.dataset.kick));
  body.querySelectorAll("button[data-blk]").forEach(b=>b.onclick=()=>{const c=b.dataset.blk,pr=peerByCid(c),u=uidOf(c);opsBlockSet(u,c,pr?peerName(pr):(G.players.find(x=>x.cid===c)||{}).name,!opsBlocked(u,c))});
  body.querySelectorAll("button[data-rep]").forEach(b=>b.onclick=()=>{const c=b.dataset.rep,pr=peerByCid(c);openReport({cid:c,uid:uidOf(c),name:pr?peerName(pr):(G.players.find(x=>x.cid===c)||{}).name||"손님"})});
}
$("peopleBtn").onclick=()=>{peopleShown="";$("people").hidden=false;peopleUI()};
$("peopleClose").onclick=()=>{$("people").hidden=true};
$("themeBtn").onclick=()=>{const t=THEMES[(THEMES.indexOf(curTheme())+1)%3];store.set("yd-theme",t);paintTheme();try{render()}catch(e){}
  toast(t==="auto"?"화면 색을 휴대폰 설정에 맞춰요.":t==="light"?"밝은 화면으로 바꿨어요.":"어두운 화면으로 바꿨어요.")};
paintTheme();
$("people").addEventListener("click",e=>{if(e.target.id==="people")$("people").hidden=true});
document.addEventListener("keydown",e=>{if(e.key!=="Escape")return;if(!$("wrap").hidden)return;if(!$("rep").hidden){$("rep").hidden=true;return}if(!$("prof").hidden){$("prof").hidden=true;return}if(!$("shop").hidden){$("shop").hidden=true;return}for(const id of ["people","voices","acct","ranks","news","board","admin"])if(!$(id).hidden)$(id).hidden=true});
$("watchBtn").onclick=()=>enterTable($("joinCode").value,false,undefined,undefined,false,true);
$("specBtn").onclick=()=>setSpec(seated());
$("joinPlayBtn").onclick=()=>setSpec(false);
// keep a copy of the table state on this device so a refresh can reopen it if nobody else holds it
let savedG="";
function saveTable(){
  if(mode!=="online"||!G||!code)return;
  const s=JSON.stringify(G);if(s===savedG)return;savedG=s;
  store.set("oc-g-"+code,s);store.set("oc-last-"+myCid,JSON.stringify({code,at:Date.now()}));
}
// Everyone else's boards are saved here too, so after a refresh (or while they reconnect) their
// scores show at once instead of empty boxes until they come back.
let savedBs="";
function saveBoards(){
  if(typeof validBoard!=="function"||mode!=="online"||!G||!code||G.phase==="lobby")return;
  const m={};for(const p of G.players){if(p.cid===myCid)continue;const b=boards.get(p.cid);if(validBoard(b)&&b.gid===G.gid)m[p.cid]=b}
  const s=JSON.stringify({gid:G.gid,m});if(s===savedBs)return;savedBs=s;store.set("yd-bs-"+code,s);
}
function restoreBoards(){
  if(typeof validBoard!=="function"||mode!=="online"||!G||!code||G.phase==="lobby")return;
  let d=null;try{d=JSON.parse(store.get("yd-bs-"+code)||"null")}catch(e){}
  if(!d||d.gid!==G.gid||!d.m||typeof d.m!=="object")return;
  for(const c in d.m){const b=d.m[c];if(c===myCid||!validBoard(b)||b.gid!==G.gid)continue;const o=boards.get(c);if(!o||o.gid!==G.gid||filled(b)>filled(o))boards.set(c,Object.assign(clone(b),{rolling:false}))}
}
// room list: password prompt + create-form hints
$("pwGo").onclick=()=>{if(pwFor)enterTable(pwFor,false,$("pwInput").value,undefined,false,pwSpec)};
$("pwInput").addEventListener("keydown",e=>{if(e.key==="Enter")$("pwGo").click()});
$("pwCancel").onclick=hidePwBox;
$("roomRefresh").onclick=refreshRooms;
function paintVis(){const pub=document.querySelector('input[name=vis]:checked').value==="pub";$("visNote").textContent=pub?"방 목록에서 누구나 보고 바로 들어올 수 있어요.":"방 목록에 '비공개'로만 보이고, 코드나 링크를 받은 사람만 들어와요."}
document.querySelectorAll('input[name=vis]').forEach(r=>r.addEventListener("change",paintVis));paintVis();
$("createOpts").onclick=()=>{const c=$("createOpts").closest(".a-create"),on=!c.classList.contains("open");c.classList.toggle("open",on);$("createOpts").textContent=on?"설정 닫기":"설정 열기";$("createOpts").setAttribute("aria-expanded",String(on))};

$("aiBtn").onclick=async()=>{
  const n=($("nick").value.trim()||myName||"").slice(0,12);
  if(n){const np=await nickProblem(n);if(np){$("homeMsg").textContent=np;$("nick").focus();return}}
  startAI(document.querySelector('input[name=aidiff]:checked').value,+document.querySelector('input[name=aibots]:checked').value);
};
{const lv=store.get("oc-ailevel");const r=document.querySelector(`input[name=aidiff][value="${lv}"]`);if(r)r.checked=true;
 const nb=store.get("oc-aibots");const r2=document.querySelector(`input[name=aibots][value="${nb}"]`);if(r2)r2.checked=true}
$("rulesBtn").onclick=$("rulesBtn2").onclick=()=>{$("rules").hidden=false};
$("rulesClose").onclick=()=>{$("rules").hidden=true};
$("rules").addEventListener("click",e=>{if(e.target.id==="rules")$("rules").hidden=true});
/* ---------- chat ----------
   Each player keeps their own last few messages in their presence; everyone merges what they
   see by message id. No extra connection is needed, it works through the relay, and a player
   who reconnects still receives recent messages. History lives only while you are in the room:
   it survives a refresh (tab-only storage) and is wiped when you leave, so nothing is kept. */
const tabStore={get(k){try{return sessionStorage.getItem(k)}catch(e){return null}},set(k,v){try{sessionStorage.setItem(k,v)}catch(e){}},del(k){try{sessionStorage.removeItem(k)}catch(e){}}};
const chat={code:null,mine:[],log:[],seen:new Set(),ready:false,unread:false,lastSend:0};
function chatReset(c){
  chat.code=c;chat.mine=[];chat.log=[];chat.seen=new Set();chat.ready=false;chat.unread=false;
  try{const saved=JSON.parse(tabStore.get("yd-chat-"+c)||"[]");if(Array.isArray(saved))for(const m of saved.slice(-150)){if(m&&typeof m.id==="string"&&!chat.seen.has(m.id)){chat.seen.add(m.id);chat.log.push(m)}}}catch(e){}
  $("chatFeed").innerHTML="";
}
function chatSave(){if(chat.code)tabStore.set("yd-chat-"+chat.code,JSON.stringify(chat.log.slice(-150)))}
function chatClear(){if(chat.code)tabStore.del("yd-chat-"+chat.code);chat.code=null;chat.mine=[];chat.log=[];chat.seen=new Set();$("chatFeed").innerHTML="";$("chatHist").hidden=true}
const validMsg=m=>m&&typeof m==="object"&&typeof m.id==="string"&&/^[a-z0-9]{4,16}$/.test(m.id)&&typeof m.x==="string"&&m.x.length>0&&m.x.length<=100&&typeof m.t==="number"&&isFinite(m.t);
/* ---------- chat read aloud (TTS) ----------
   Each member picks a voice in 마이페이지; it is saved with the account (same in both games and on
   every device) and travels in the room presence ("tv"), so everyone hears that person's chat lines
   in it. Devices have different voices, so a voice here is a pitch, a speed and a preference for a
   lower or higher Korean voice; each device does its best with what it has. */
const TTS_V={
  basic:{n:"기본",p:1,r:1},
  low:{n:"낮고 굵은 목소리",p:.6,r:.95,g:"m"},
  high:{n:"높고 맑은 목소리",p:1.45,r:1.05,g:"f"},
  fast:{n:"빠른 말투",p:1.05,r:1.45},
  slow:{n:"느긋한 말투",p:.95,r:.78},
  anchor:{n:"아나운서",p:1,r:1.12,g:"f"},
  kid:{n:"아이",p:1.9,r:1.15,g:"f"},
  grandpa:{n:"할아버지",p:.45,r:.8,g:"m"},
  robot:{n:"로봇",p:.1,r:1.05}};
const TTS={on:store.get("yd-chattts")!=="off",mine:TTS_V[store.get("yd-ttsv")]?store.get("yd-ttsv"):"basic",q:0,acct:null};
const ttsOK="speechSynthesis" in window;
function ttsVoices(){if(!ttsOK)return[];try{return speechSynthesis.getVoices().filter(x=>/^ko/i.test(x.lang))}catch(e){return[]}}
const TTS_MALE=/injoon|hyunsu|minjun|bongjin|gookmin|jimin|male|남성|남자/i;
/* Speed first: a voice on the device starts in a few hundredths of a second; an online voice
   (Edge "Online (Natural)", Chrome "Google") first fetches the sound and can take a second or more.
   So a device voice wins; an online one is used only when the device has none (or none of the
   wanted kind, e.g. no male voice). The pick is kept until the voice list changes. */
const TTS_PICK={n:-1,m:{}};
function ttsPickVoice(g){
  const vs=ttsVoices();if(!vs.length)return null;
  if(TTS_PICK.n!==vs.length){TTS_PICK.n=vs.length;TTS_PICK.m={}}
  const k=g||"-";if(TTS_PICK.m[k])return TTS_PICK.m[k];
  const sc=x=>(x.localService?20:0)+(/natural|neural/i.test(x.name)?8:0)+(/premium|enhanced|향상|고품질/i.test(x.name)?6:0)+(/google/i.test(x.name)?2:0)-(/online/i.test(x.name)?3:0);
  const m=vs.filter(x=>TTS_MALE.test(x.name)),f=vs.filter(x=>!TTS_MALE.test(x.name));
  const pool=(g==="m"&&m.length?m:g==="f"&&f.length?f:vs).slice().sort((a,b)=>sc(b)-sc(a));
  return TTS_PICK.m[k]=pool[0];
}
function ttsText(x){return String(x||"").replace(/https?:\/\/\S+/gi,"링크").replace(/\*{2,}/g," ").replace(/(.)\1{3,}/g,"$1$1$1").slice(0,80)}
// say a chat line (force: preview in 마이페이지 even when reading is off)
function ttsSay(text,key,force){
  if(!ttsOK)return;
  if(!force&&(!TTS.on||!S.on||S.vol<=0))return;
  const pr=TTS_V[key]||TTS_V.basic,t=ttsText(text);if(!t.trim())return;
  try{
    if(!speechSynthesis.speaking&&!speechSynthesis.pending)TTS.q=0;   // some phones never report the end
    if(TTS.q>=3){speechSynthesis.cancel();TTS.q=0}   // a busy chat: skip ahead rather than fall behind
    if(speechSynthesis.paused)speechSynthesis.resume();   // Android Chrome can get stuck paused
    const u=new SpeechSynthesisUtterance(t);u.lang="ko-KR";u.pitch=pr.p;u.rate=pr.r;u.volume=Math.min(1,Math.max(.1,force?Math.max(.5,S.vol):S.vol));
    const v=ttsPickVoice(pr.g);if(v)u.voice=v;
    TTS.q++;u.onend=u.onerror=()=>{TTS.q=Math.max(0,TTS.q-1)};
    speechSynthesis.speak(u);
  }catch(e){}
}
/* Phones (iPhone Safari above all) only let a page speak after it has spoken once during a tap.
   So on the first taps a silent, empty line is spoken; after that chat lines can be read anytime. */
// The silent line is said in the voices chat will use, so each is loaded before the first message
// (the first line in a voice is the slowest). Taps keep warming until the voice list has loaded.
function ttsWarm(){
  if(!ttsOK||TTS.warmed)return;
  try{
    const vs=[...new Set([ttsPickVoice(),ttsPickVoice("m"),ttsPickVoice("f")].filter(Boolean))];
    for(const v of vs.length?vs:[null]){const u=new SpeechSynthesisUtterance(" ");u.volume=0;u.lang="ko-KR";if(v)u.voice=v;speechSynthesis.speak(u)}
    TTS.warmed=vs.length>0;
  }catch(e){}
}
for(const ev of ["touchend","click","keydown"])document.addEventListener(ev,ttsWarm,true);
function ttsAnnounce(){if(typeof T!=="undefined"&&T)T.presence({tv:TTS.mine}).catch(()=>{})}
// the account's voice: read once after logging in
function ttsLoadAcct(){
  if(!ACC.sb||!ACC.uid||TTS.acct===ACC.uid)return;TTS.acct=ACC.uid;
  ACC.sb.from("profiles").select("tts_voice").eq("id",ACC.uid).single().then(({data})=>{
    const v=data&&data.tts_voice;if(v&&TTS_V[v]&&v!==TTS.mine){TTS.mine=v;store.set("yd-ttsv",v);ttsAnnounce()}
  },()=>{});
}
setInterval(ttsLoadAcct,3000);
function ttsSet(v){
  if(!TTS_V[v])return;TTS.mine=v;store.set("yd-ttsv",v);ttsAnnounce();
  if(ACC.sb&&ACC.uid)ACC.sb.rpc("set_tts_voice",{v}).then(({error})=>{if(error)toast("목소리를 저장하지 못했어요. 이 기기에서만 바뀌었어요.")},()=>{});
}
// 마이페이지 tab
// 마이페이지 '칭호': every title I own; the one I pick is the only one others see
async function loadTitlePane(body){
  const pane=body.querySelector('[data-pane="ttl"]');if(!pane||!ACC.sb||!ACC.uid)return;
  try{
    const [ow,it,pr]=await Promise.all([ACC.sb.from("owned").select("item_id").eq("user_id",ACC.uid),
      ACC.sb.from("items").select("id,name,data,sort").eq("kind","title").order("sort"),
      ACC.sb.from("profiles").select("eq_title").eq("id",ACC.uid).single()]);
    if(ow.error||it.error)throw 0;
    const have=new Set((ow.data||[]).map(r=>r.item_id)),mine=(it.data||[]).filter(t=>have.has(t.id)),cur=pr.data&&pr.data.eq_title||null;
    const tab=body.querySelector('[data-ptab="ttl"]');if(tab)tab.textContent="칭호 "+mine.length;
    pane.innerHTML=`<h3>내 칭호 ${mine.length}개</h3><p class="note">다른 사람에게는 대표 칭호 하나만 보여요. 대표를 고르지 않으면 칭호가 보이지 않아요.</p>`+
      (mine.length?`<div class="tlist">${mine.map(t=>`<div class="trow${t.id===cur?" on":""}">${titleHTML({title:t.data})||esc(t.name)}<span class="tsub">${t.id===cur?"대표 칭호":""}</span><button class="btn small${t.id===cur?" ghost":""}" type="button" data-tsel="${t.id===cur?"":t.id}">${t.id===cur?"대표 해제":"대표로"}</button></div>`).join("")}</div>`
        :'<p class="note">아직 가진 칭호가 없어요.</p>')+
      `<p class="note">아직 못 가진 칭호 ${(it.data||[]).length-mine.length}개는 꾸미기 상점에서 살 수 있어요.</p>`;
    pane.onclick=async e=>{
      const b=e.target.closest("[data-tsel]");if(!b)return;b.disabled=true;
      const item=b.dataset.tsel||null,{error}=await ACC.sb.rpc("equip_item",{slot:"title",item});
      if(error){toast("바꾸지 못했어요. 잠시 후 다시 해 주세요.");b.disabled=false;return}
      const c=winsCache.get(ACC.uid);if(c)c.t=0;winsOf(ACC.uid);
      if(typeof T!=="undefined"&&T)T.presence({lkv:Date.now()}).catch(()=>{});
      if(typeof LC!=="undefined"&&LC&&LC.ch)LC.ch.send({type:"broadcast",event:"look",payload:{uid:ACC.uid}}).catch(()=>{});
      if(typeof SHOP!=="undefined"&&SHOP.eq)SHOP.eq.eq_title=item;
      const t=item&&mine.find(x=>x.id===item),hd=body.querySelector(".ptitle");if(hd)hd.innerHTML=t?titleHTML({title:t.data}):"";
      toast(item?"대표 칭호를 바꿨어요.":"칭호를 숨겼어요.");loadTitlePane(body);
    };
  }catch(e){pane.innerHTML='<p class="note">칭호를 불러오지 못했어요. 잠시 후 다시 해 주세요.</p>'}
}
// 출석: logged in and here today = one day (the server picks the date, Korean time).
// Every so many days in total there is a bonus; the server adds it to the points.
const ATT={key:null,busy:false};
function attBonusAt(n){const m={3:30,7:70,15:150,30:300,50:400,100:800};return m[n]||(n>100&&n%50===0?400:0)}
function attNext(n){for(let x=n+1;x<n+60;x++)if(attBonusAt(x))return x;return 0}
const kstDay=()=>new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
async function attendTick(){
  if(!ACC.sb||!ACC.uid||ATT.busy||document.hidden)return;
  const key=ACC.uid+":"+kstDay();if(ATT.key===key)return;
  ATT.busy=true;
  try{
    const {data,error}=await ACC.sb.rpc("attend");if(error||!data)return;
    ATT.key=key;
    if(!data.new)return;
    if(data.bonus>0){ACH.queue.push({name:`누적 출석 ${data.days}일`,points:data.bonus,small:"출석 보너스!"});achShow()}
    else toast(`출석 ${data.days}일째예요!${data.next_at?` ${data.next_at-data.days}일 더 오면 +${data.next_pts}P 보너스`:""}`);
    if(typeof SHOP!=="undefined"&&SHOP)SHOP.pts=null;
  }catch(e){}finally{ATT.busy=false}
}
document.addEventListener("visibilitychange",()=>{if(!document.hidden)setTimeout(attendTick,800)});
setInterval(attendTick,10*60e3);   // a page left open past midnight
// 마이페이지 > 포인트: this month's calendar, the total, the next bonus
async function loadAttPane(body){
  const box=body.querySelector(".attbox");if(!box||!ACC.sb||!ACC.uid)return;
  try{
    const r=await ACC.sb.from("attendance").select("day",{count:"exact"}).eq("user_id",ACC.uid).order("day",{ascending:false}).limit(62);
    if(r.error)throw 0;
    const days=new Set((r.data||[]).map(x=>x.day)),n=r.count||days.size,today=kstDay(),[Y,M]=today.split("-").map(Number);
    const first=new Date(Date.UTC(Y,M-1,1)).getUTCDay(),len=new Date(Date.UTC(Y,M,0)).getUTCDate(),nx=attNext(n);
    let cal="";for(let i=0;i<first;i++)cal+="<i></i>";
    for(let d=1;d<=len;d++){const k=`${Y}-${String(M).padStart(2,"0")}-${String(d).padStart(2,"0")}`;cal+=`<i class="${days.has(k)?"on":""}${k===today?" td":""}">${d}</i>`}
    const ms=[3,7,15,30,50,100,150,200].map(x=>`<span class="${n>=x?"got":""}">${x}일<b>+${attBonusAt(x)}P</b></span>`).join("");
    box.innerHTML=`<div class="atthead"><b>누적 출석 ${n}일</b>${nx?`<small>${nx-n}일 더 오면 +${attBonusAt(nx)}P 보너스</small>`:""}</div>
      <div class="attcal"><div class="attm">${M}월</div>${["일","월","화","수","목","금","토"].map(x=>`<em>${x}</em>`).join("")}${cal}</div>
      <div class="attms">${ms}</div><p class="note">로그인하고 들어오면 하루 한 번 자동으로 출석돼요. 연속이 아니라 누적이라 빠진 날이 있어도 괜찮아요. 100일 뒤로는 50일마다 +400P예요.</p>`;
  }catch(e){box.innerHTML='<p class="note">출석 기록을 불러오지 못했어요.</p>'}
}
// 채팅 이모티콘: a round mochi character "몽이" with a speech bubble. A sticker travels in chat as the
// text "[s:id]" (so the lounge, the room chat and the filters need nothing new); pages that know it draw
// the picture, older pages just show the text.
const STK=[
  {id:"hi",t:"안녕하세요",e:"happy",m:"smile",p:"wave",c:"#ffe9c7"},
  {id:"can",t:"할 수 있다! 나라면!",e:"spark",m:"open",p:"fist",c:"#ffd6c2"},
  {id:"did",t:"내가 해냄!",e:"happy",m:"grin",p:"crown",c:"#fff0b8"},
  {id:"tease",t:"너 못하잖아~",e:"smug",m:"cat",p:"cover",c:"#e6dcff"},
  {id:"night",t:"굿밤",e:"sleep",m:"small",p:"moon",c:"#d6e4ff"},
  {id:"gg",t:"GG! 잘했어",e:"happy",m:"smile",p:"thumb",c:"#d7f5dc"},
  {id:"wow",t:"대박!",e:"star",m:"o",p:"spark",c:"#fff0b8"},
  {id:"lol",t:"ㅋㅋㅋㅋ",e:"laugh",m:"grin",p:"tears",c:"#ffe9c7"},
  {id:"sorry",t:"미안해…",e:"sad",m:"wobble",p:"sweat",c:"#dcecff"},
  {id:"angry",t:"두고 보자!",e:"angry",m:"pout",p:"steam",c:"#ffd0d0"},
  {id:"thx",t:"고마워!",e:"happy",m:"smile",p:"heart",c:"#ffdbe8"},
  {id:"wait",t:"잠깐만!",e:"dot",m:"o",p:"stop",c:"#e8f1ff"},
  {id:"ready",t:"준비 완료!",e:"spark",m:"grin",p:"flag",c:"#d7f5dc"},
  {id:"luck",t:"행운을 빌어!",e:"happy",m:"smile",p:"clover",c:"#e2f7d2"},
  {id:"scam",t:"사기치지마",e:"angry",m:"pout",p:"point",c:"#ffd9c2"},
  {id:"noway",t:"말도 안 돼",e:"shock",m:"o",p:"spark2",c:"#e6dcff"},
  {id:"help",t:"살려주세요",e:"sad",m:"wobble",p:"tears2",c:"#dcecff"},
  {id:"gift",t:"선물이에요",e:"happy",m:"smile",p:"gift",c:"#ffdbe8"},
  {id:"trap",t:"You just activated my trap card!",e:"smug",m:"grin",p:"card",c:"#d7f5dc"},
  {id:"tkl",t:"Take the L~",e:"smug",m:"grin",p:"ell",c:"#fff0b8"},
  {id:"pray",t:"요트 가즈아!!!",e:"shut",m:"wobble",p:"pray",c:"#ffe9c7"},
  {id:"cold",t:"싸늘하다…",e:"cold",m:"flat",p:"chill",c:"#d6e4ff"},
  {id:"check",t:"자, 지금부터 확인 들어가겠습니다잉",e:"smug",m:"cat",p:"lens",c:"#ffe9c7"},
  {id:"yerim",t:"이봐 예림이! 그 패 봐봐!",e:"angry",m:"open",p:"point2",c:"#ffd9c2"},
  {id:"ssok",t:"쏘옥 쏙쏙",e:"happy",m:"cat",p:"pop",c:"#ffe3ef"},
  {id:"kkabi",t:"까비~",e:"shut",m:"wobble",p:"miss",c:"#e8f1ff"},
  {id:"report",t:"신고합니다!",e:"angry",m:"open",p:"report",c:"#ffd9c2"},
  {id:"sus",t:"너 수상해…",e:"cold",m:"flat",p:"sus",c:"#e6dcff"},
  {id:"yum",t:"맛있다!",e:"happy",m:"grin",p:"yum",c:"#ffe9c7"},
  {id:"yuck",t:"이거 맛없다ㅠㅠ",e:"sad",m:"wobble",p:"yuck",c:"#dff0d0"},
  {id:"thatsit",t:"이거지!",e:"spark",m:"grin",p:"yes",c:"#fff0b8"},
  {id:"lvs1",t:"반짝반짝!",e:"star",m:"smile",p:"spark",c:"#c9d6ff",lv:20},
  {id:"lvs2",t:"소원을 빌어 봐",e:"happy",m:"cat",p:"moon",c:"#d6e4ff",lv:20},
  {id:"lvs3",t:"별 따러 가자!",e:"spark",m:"grin",p:"fist",c:"#ffe9c7",lv:20}];
const STK_MAP=new Map(STK.map(s=>[s.id,s]));
const stkOf=x=>{const m=/^\[s:([a-z]{2,8})\]$/.exec(String(x||"").trim());return m&&STK_MAP.get(m[1])||null};
function stkSVG(s){
  const L="#5b3d2a",B=s.c;
  const eyes={
    happy:`<path d="M45 76q4-5 8 0M67 76q4-5 8 0" stroke="${L}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
    spark:`<circle cx="49" cy="75" r="4.2" fill="${L}"/><circle cx="71" cy="75" r="4.2" fill="${L}"/><circle cx="50.5" cy="73.5" r="1.6" fill="#fff"/><circle cx="72.5" cy="73.5" r="1.6" fill="#fff"/>`,
    smug:`<path d="M44 76h9M66 76h9" stroke="${L}" stroke-width="2.6" stroke-linecap="round"/><path d="M44 73q4-2 9 0M66 73q4-2 9 0" stroke="${L}" stroke-width="1.6" fill="none"/>`,
    sleep:`<path d="M44 77q4.5 3 9 0M66 77q4.5 3 9 0" stroke="${L}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
    star:`<path d="M49 69l1.9 4 4.3.5-3.2 3 .9 4.3L49 78.6l-3.9 2.2.9-4.3-3.2-3 4.3-.5zM71 69l1.9 4 4.3.5-3.2 3 .9 4.3L71 78.6l-3.9 2.2.9-4.3-3.2-3 4.3-.5z" fill="#ffb72c" stroke="${L}" stroke-width="1"/>`,
    laugh:`<path d="M44 73l7 3-7 3M76 73l-7 3 7 3" stroke="${L}" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
    sad:`<circle cx="49" cy="76" r="3.6" fill="${L}"/><circle cx="71" cy="76" r="3.6" fill="${L}"/><path d="M43 71l8-3M77 71l-8-3" stroke="${L}" stroke-width="2" stroke-linecap="round"/>`,
    angry:`<circle cx="49" cy="77" r="3.4" fill="${L}"/><circle cx="71" cy="77" r="3.4" fill="${L}"/><path d="M43 70l9 4M77 70l-9 4" stroke="${L}" stroke-width="2.4" stroke-linecap="round"/>`,
    shock:`<circle cx="49" cy="75" r="5" fill="#fff" stroke="${L}" stroke-width="2"/><circle cx="71" cy="75" r="5" fill="#fff" stroke="${L}" stroke-width="2"/><circle cx="49" cy="75" r="1.8" fill="${L}"/><circle cx="71" cy="75" r="1.8" fill="${L}"/>`,
    shut:`<path d="M43 72l8 4l-8 4M77 72l-8 4l8 4" stroke="${L}" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M42 67l9 2M78 67l-9 2" stroke="${L}" stroke-width="2" stroke-linecap="round"/>`,
    cold:`<path d="M44 76h9M67 76h9" stroke="${L}" stroke-width="3" stroke-linecap="round"/><path d="M43 71l10 1M77 71l-10 1" stroke="${L}" stroke-width="2" stroke-linecap="round"/><circle cx="50" cy="76" r="1.3" fill="#fff"/><circle cx="73" cy="76" r="1.3" fill="#fff"/>`,
    dot:`<circle cx="49" cy="76" r="3.8" fill="${L}"/><circle cx="71" cy="76" r="3.8" fill="${L}"/><circle cx="50.3" cy="74.8" r="1.3" fill="#fff"/><circle cx="72.3" cy="74.8" r="1.3" fill="#fff"/>`}[s.e];
  const mouth={
    smile:`<path d="M55 84q5 5 10 0" stroke="${L}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
    open:`<path d="M53 83q7 10 14 0z" fill="#e8636f" stroke="${L}" stroke-width="2"/>`,
    grin:`<path d="M52 82q8 11 16 0z" fill="#e8636f" stroke="${L}" stroke-width="2"/><path d="M54 83h12" stroke="#fff" stroke-width="2"/>`,
    cat:`<path d="M54 84q3 3 6 0q3 3 6 0" stroke="${L}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
    small:`<ellipse cx="60" cy="85" rx="2.4" ry="1.8" fill="${L}"/>`,
    o:`<ellipse cx="60" cy="86" rx="4" ry="5" fill="#e8636f" stroke="${L}" stroke-width="2"/>`,
    wobble:`<path d="M53 87q2.3-3 4.6 0t4.6 0 4.6 0" stroke="${L}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
    flat:`<path d="M55 87h10" stroke="${L}" stroke-width="2.4" stroke-linecap="round"/>`,
    pout:`<path d="M55 87q5-5 10 0" stroke="${L}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`}[s.m];
  const arm=(x,y,r)=>`<ellipse cx="${x}" cy="${y}" rx="7" ry="6" fill="${B}" stroke="${L}" stroke-width="2.4" transform="rotate(${r} ${x} ${y})"/>`;
  const prop={
    wave:arm(96,70,-30)+`<path d="M103 58q4 3 3 8M107 55q5 4 4 10" stroke="${L}" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".7"/>`,
    fist:arm(98,74,0)+`<path d="M90 50q8-12 18-4q-6 0-6 8q-6-6-12-4z" fill="#ff7a3d" opacity=".85"/>`,
    crown:`<path d="M44 52l6 10 10-12 10 12 6-10v14H44z" fill="#ffc83d" stroke="${L}" stroke-width="2" stroke-linejoin="round"/><circle cx="60" cy="58" r="2" fill="#e8636f"/>`,
    cover:`<ellipse cx="69" cy="88" rx="8" ry="6" fill="${B}" stroke="${L}" stroke-width="2.4"/>`,
    moon:`<path d="M95 52a10 10 0 1 0 8 15a8 8 0 0 1-8-15z" fill="#ffd95a" stroke="${L}" stroke-width="1.6"/><text x="84" y="62" font-size="9" font-weight="700" fill="${L}">z</text><text x="90" y="54" font-size="7" font-weight="700" fill="${L}">z</text>`,
    thumb:arm(98,76,0)+`<rect x="95" y="62" width="6" height="10" rx="3" fill="${B}" stroke="${L}" stroke-width="2.2"/>`,
    spark:`<path d="M24 58l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM98 54l1.5 3.5 3.5 1.5-3.5 1.5L98 64l-1.5-3.5L93 59l3.5-1.5z" fill="#ffc83d"/>`,
    tears:`<path d="M41 80q-5 6-1 9q4-3 1-9zM79 80q5 6 1 9q-4-3-1-9z" fill="#7cc4ff"/>`,
    sweat:`<path d="M84 62q-4 6-1 8q4-2 1-8z" fill="#7cc4ff" stroke="${L}" stroke-width="1"/>`,
    steam:`<path d="M90 52q4-4 0-8q4-4 0-8M98 54q4-4 0-8q4-4 0-8" stroke="#ff6b6b" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M40 82h6M74 82h6" stroke="#ff6b6b" stroke-width="2" opacity=".6"/>`,
    heart:`<path d="M96 66c-6-5-10 2-5 6l5 5 5-5c5-4 1-11-5-6z" fill="#ff5d8f" stroke="${L}" stroke-width="1.6"/>`,
    stop:arm(98,68,0)+`<path d="M93 60v-6M97 59v-7M101 60v-6" stroke="${L}" stroke-width="2.2" stroke-linecap="round"/>`,
    flag:`<path d="M96 46v36" stroke="${L}" stroke-width="2.4" stroke-linecap="round"/><path d="M96 47h16l-4 5 4 5H96z" fill="#5cc87a" stroke="${L}" stroke-width="1.6"/>`+arm(94,76,0),
    point:arm(97,72,0)+`<path d="M101 70l10 -4" stroke="${L}" stroke-width="4" stroke-linecap="round"/><path d="M101 70l10 -4" stroke="${B}" stroke-width="2" stroke-linecap="round"/><path d="M88 50l3 6M96 46l1 7M104 50l-2 6" stroke="#ff6b6b" stroke-width="2.2" stroke-linecap="round"/>`,
    spark2:`<path d="M22 60l-6 -4M22 68h-7M98 60l6 -4M98 68h7" stroke="${L}" stroke-width="2.2" stroke-linecap="round"/><text x="90" y="52" font-size="15" font-weight="900" fill="#e5484d">?!</text>`,
    tears2:`<path d="M43 80q-6 9 -1 13q5 -4 1 -13zM77 80q6 9 1 13q-5 -4 -1 -13z" fill="#7cc4ff"/>`+arm(30,66,30)+arm(90,66,-30),
    gift:`<g transform="translate(84 66)"><rect x="0" y="6" width="22" height="17" rx="2" fill="#ff5d8f" stroke="${L}" stroke-width="1.8"/><rect x="-2" y="1" width="26" height="7" rx="2" fill="#ff86aa" stroke="${L}" stroke-width="1.8"/><path d="M11 1v22" stroke="#ffd95a" stroke-width="3.4"/><path d="M11 1q-7 -9 -9 -2q3 4 9 2q7 -9 9 -2q-3 4 -9 2" fill="#ffd95a" stroke="${L}" stroke-width="1.4"/></g>`,
    card:`<g transform="translate(86 54) rotate(12)"><rect width="19" height="27" rx="2.5" fill="#7a3fd6" stroke="${L}" stroke-width="1.8"/><rect x="3" y="3" width="13" height="21" rx="1.5" fill="none" stroke="#e9dcff" stroke-width="1.2"/><path d="M9.5 8l2 4l4 .5l-3 3l.8 4.2l-3.8 -2l-3.8 2l.8 -4.2l-3 -3l4 -.5z" fill="#ffd95a"/></g>`+arm(92,84,0),
    ell:`<path d="M52 52v15h11" fill="none" stroke="${L}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M52 52v15h11" fill="none" stroke="#ff5d8f" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>`+arm(66,60,-20)+`<path d="M92 60l8 -5M94 68h9M92 76l8 5" stroke="${L}" stroke-width="2" stroke-linecap="round" opacity=".7"/>`,
    pray:`<path d="M54 100q-2 -9 5 -12q3 4 1 12zM66 100q2 -9 -5 -12q-3 4 -1 12z" fill="${B}" stroke="${L}" stroke-width="2.2" stroke-linejoin="round"/><path d="M28 60l-5 -5M24 68h-7M92 60l5 -5M96 68h7" stroke="#ffb72c" stroke-width="2.4" stroke-linecap="round"/><path d="M84 60q-3 6 0 8q3 -2 0 -8z" fill="#7cc4ff"/><g transform="translate(92 78)"><rect width="13" height="13" rx="3" fill="#fff" stroke="${L}" stroke-width="1.6" transform="rotate(12)"/><circle cx="5" cy="7.5" r="1.5" fill="#e5484d"/></g>`,
    chill:`<path d="M84 60q-3 7 0 9q3 -2 0 -9z" fill="#7cc4ff" stroke="${L}" stroke-width="1"/><g stroke="#7fb6ff" stroke-width="2" stroke-linecap="round"><path d="M20 58v12M14 64h12M16 60l8 8M24 60l-8 8"/><path d="M100 82v10M95 87h10"/></g><path d="M30 96q4 -4 8 0M82 98q4 -4 8 0" stroke="#9cc8ff" stroke-width="2" fill="none" stroke-linecap="round"/>`,
    lens:arm(92,82,0)+`<circle cx="98" cy="64" r="9" fill="#dff4ff" fill-opacity=".8" stroke="${L}" stroke-width="2.4"/><path d="M94 60q3 -3 7 -1" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M95 72l-3 8" stroke="${L}" stroke-width="3.4" stroke-linecap="round"/>`,
    point2:arm(97,74,0)+`<path d="M101 72l11 -3" stroke="${L}" stroke-width="4" stroke-linecap="round"/><path d="M101 72l11 -3" stroke="${B}" stroke-width="2" stroke-linecap="round"/><g transform="translate(14 58) rotate(-14)"><rect width="15" height="21" rx="2" fill="#fffdf8" stroke="${L}" stroke-width="1.6"/><text x="7.5" y="15" text-anchor="middle" font-size="11" font-weight="800" fill="#c0392b">A</text></g><path d="M88 52l3 6M96 48l1 7" stroke="#ff6b6b" stroke-width="2.2" stroke-linecap="round"/>`,
    pop:`<path d="M40 50q-5 -6 -2 -13M60 46v-13M80 50q5 -6 2 -13" fill="none" stroke="#ff8fb8" stroke-width="2.6" stroke-linecap="round"/><path d="M26 58l2.2 4.6l5 .6l-3.7 3.4l1 5l-4.5 -2.5l-4.5 2.5l1 -5l-3.700 -3.4l5 -.6z" fill="#ffd95a" stroke="${L}" stroke-width="1"/><circle cx="97" cy="60" r="3" fill="#ffd95a" stroke="${L}" stroke-width="1"/><rect x="16" y="93" width="88" height="13" rx="6.5" fill="#d9b382" stroke="${L}" stroke-width="2.2"/><path d="M26 99h68" stroke="#b98d58" stroke-width="1.4" stroke-linecap="round"/>`+arm(40,92,0)+arm(80,92,0),
    miss:`<g transform="translate(24 62)"><circle r="12" fill="#fff" stroke="${L}" stroke-width="1.8"/><circle r="7.600" fill="#ff8a8a" stroke="${L}" stroke-width="1"/><circle r="3.2" fill="#fff" stroke="${L}" stroke-width="1"/></g><path d="M40 46l-7 9" stroke="${L}" stroke-width="2.2" stroke-linecap="round"/><path d="M40 46l1 -6l4 4z" fill="#ffd95a" stroke="${L}" stroke-width="1"/><path d="M33.500 54.500l-3.600 1l1.400 -3.400z" fill="${L}"/><path d="M84 60q-3 7 0 9q3 -2 0 -9z" fill="#7cc4ff" stroke="${L}" stroke-width="1"/>`+arm(93,78,-25)+`<path d="M99 68l5 -5M103 74h7" stroke="${L}" stroke-width="2" stroke-linecap="round" opacity=".7"/>`,
    report:`<g transform="translate(60 49)"><rect x="-9" y="2" width="18" height="5" rx="1.5" fill="#5d6470" stroke="${L}" stroke-width="1.4"/><path d="M-7 2a7 8 0 0 1 14 0z" fill="#ff4d4d" stroke="${L}" stroke-width="1.4"/><path d="M-3 -3a3 3.500 0 0 1 3 -2.500" fill="none" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/></g><path d="M40 44l-6 -5M80 44l6 -5M60 38v-7" stroke="#ff4d4d" stroke-width="2.4" stroke-linecap="round"/>`+arm(88,66,-35)+`<path d="M83 62l-9 -3" stroke="${L}" stroke-width="2" stroke-linecap="round"/><g transform="translate(20 74) rotate(-10)"><rect width="14" height="18" rx="2" fill="#fffdf8" stroke="${L}" stroke-width="1.6"/><path d="M3 5h8M3 9h8M3 13h5" stroke="${L}" stroke-width="1.2" stroke-linecap="round"/></g>`,
    sus:`<path d="M42 68l11 3M78 66l-11 4" stroke="${L}" stroke-width="2.6" stroke-linecap="round"/><text x="90" y="56" font-size="19" font-weight="900" fill="#7a3fd6" stroke="${L}" stroke-width=".6">?</text><text x="101" y="46" font-size="12" font-weight="900" fill="#b08cff">?</text>`+arm(58,97,0)+`<path d="M52 93q6 -6 12 0" fill="none" stroke="${L}" stroke-width="1.6" stroke-linecap="round"/><path d="M22 60l5 3M21 68h6" stroke="${L}" stroke-width="2" stroke-linecap="round" opacity=".6"/>`,
    yum:`<path d="M55 90q5 8 10 0z" fill="#ff7a9c" stroke="${L}" stroke-width="1.3" stroke-linejoin="round"/><g transform="translate(96 54) rotate(18)"><path d="M0 8v26" stroke="${L}" stroke-width="3.4" stroke-linecap="round"/><path d="M0 8v26" stroke="#dfe3e9" stroke-width="1.8" stroke-linecap="round"/><path d="M-4 -6v10q4 4 8 0v-10M0 -6v10" fill="none" stroke="${L}" stroke-width="1.8" stroke-linecap="round"/><ellipse cx="0" cy="-8" rx="7" ry="5.500" fill="#c9783a" stroke="${L}" stroke-width="1.5"/><path d="M-3 -9q3 -2 5 0" stroke="#f0b47a" stroke-width="1.3" fill="none" stroke-linecap="round"/></g><path d="M22 60q-3 -4 0 -6q3 2 0 6zM28 70q-2.500 -3 0 -4.500q2.500 1.500 0 4.500z" fill="#ff7a9c"/><path d="M86 46l2 4l4 .5l-3 3l.8 4l-3.800 -2l-3.800 2l.8 -4l-3 -3l4 -.5z" fill="#ffd95a" stroke="${L}" stroke-width=".8"/>`+arm(92,84,0),
    yuck:`<path d="M43 80q-6 9 -1 13q5 -4 1 -13zM77 80q6 9 1 13q-5 -4 -1 -13z" fill="#7cc4ff"/><path d="M55 90q5 9 10 0z" fill="#9ccf6a" stroke="${L}" stroke-width="1.3" stroke-linejoin="round"/><g transform="translate(84 84)"><path d="M0 0h24q-1 12 -12 12q-11 0 -12 -12z" fill="#f4f1ea" stroke="${L}" stroke-width="1.6"/><path d="M2 0q4 -7 10 -3q5 -5 10 3z" fill="#8fbf4a" stroke="${L}" stroke-width="1.4"/><circle cx="8" cy="-2" r="1.2" fill="#5a8a2a"/><circle cx="15" cy="-1" r="1" fill="#5a8a2a"/></g><path d="M90 72q-3 -5 1 -8M98 74q-2 -5 2 -8" stroke="#8fbf4a" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
    yes:arm(28,62,30)+arm(92,62,-30)+`<path d="M20 50l-5 -6M14 60h-8M100 50l5 -6M106 60h8M60 42v-9M48 44l-3 -7M72 44l3 -7" stroke="#ffb72c" stroke-width="2.6" stroke-linecap="round"/>`,
    clover:`<g transform="translate(97 62)" stroke="${L}" stroke-width="1.4" fill="#5cc87a"><circle cx="-4" cy="-4" r="4.5"/><circle cx="4" cy="-4" r="4.5"/><circle cx="-4" cy="4" r="4.5"/><circle cx="4" cy="4" r="4.5"/><path d="M0 4l3 12" fill="none" stroke-width="2"/></g>`}[s.p]||"";
  return`<svg class="stk" viewBox="0 30 120 82" role="img" aria-label="${esc(s.t)}"><ellipse cx="60" cy="106" rx="30" ry="4" fill="#000" opacity=".12"/><path d="M40 52q-6-12 4-12q6 2 8 9M80 52q6-12-4-12q-6 2-8 9" fill="${B}" stroke="${L}" stroke-width="2.4"/><path d="M26 82q0-34 34-34t34 34q0 22-34 22T26 82z" fill="${B}" stroke="${L}" stroke-width="2.6"/><ellipse cx="41" cy="84" rx="6" ry="3.6" fill="#ff9bb0" opacity=".6"/><ellipse cx="79" cy="84" rx="6" ry="3.6" fill="#ff9bb0" opacity=".6"/>${eyes}${mouth}${prop}</svg>`;
}
// text for a chat line: a sticker picture, or the plain (escaped) text
function stkHTML(s){return`<span class="stkw"><span class="stkb">${esc(s.t)}</span>${stkSVG(s)}</span>`}
function msgHTML(x){const s=stkOf(x);return s?stkHTML(s):esc(x)}
// what the voice reads for a sticker
function stkSay(x){const s=stkOf(x);return s?s.t:x}
// the picker: a 😊 button beside a chat input; picking one sends "[s:id]" through that input's send
function stkPicker(inputId,send){
  const inp=$(inputId);if(!inp||inp.dataset.stk)return;inp.dataset.stk="1";
  const b=document.createElement("button");b.type="button";b.className="btn ghost small stkbtn";b.setAttribute("aria-label","이모티콘");b.textContent="😊";
  const pop=document.createElement("div");pop.className="stkpop";pop.hidden=true;pop.setAttribute("role","dialog");pop.setAttribute("aria-label","이모티콘 고르기");
  pop.innerHTML=STK.map(s=>`<button type="button" data-stk="${s.id}"${s.lv?` data-lv="${s.lv}"`:""} title="${esc(s.t)}">${stkHTML(s)}</button>`).join("");
  const myLv=()=>typeof LVL!=="undefined"&&LVL.me&&LVL.me.level||0,locks=()=>{for(const k of pop.querySelectorAll("[data-lv]"))k.classList.toggle("lock",myLv()<+k.dataset.lv)};
  inp.insertAdjacentElement("beforebegin",b);document.body.appendChild(pop);
  const place=()=>{const r=b.getBoundingClientRect(),w=Math.min(360,innerWidth-16);pop.style.width=w+"px";pop.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left))+"px";pop.style.bottom=(innerHeight-r.top+8)+"px"};
  b.onclick=e=>{e.preventDefault();if(b.disabled||inp.disabled)return;pop.hidden=!pop.hidden;if(!pop.hidden){locks();place()}};
  pop.addEventListener("click",e=>{const k=e.target.closest("[data-stk]");if(!k)return;if(k.dataset.lv&&myLv()<+k.dataset.lv){toast(`레벨 ${k.dataset.lv}이 되면 쓸 수 있는 이모티콘이에요.`);return}pop.hidden=true;const old=inp.value,code=`[s:${k.dataset.stk}]`;inp.value=code;send();setTimeout(()=>{if(inp.value===code)inp.value=old},60)});
  document.addEventListener("pointerdown",e=>{if(!pop.hidden&&!pop.contains(e.target)&&e.target!==b)pop.hidden=true},true);
  addEventListener("resize",()=>{if(!pop.hidden)place()});
  new MutationObserver(()=>{b.disabled=inp.disabled}).observe(inp,{attributes:true,attributeFilter:["disabled"]});b.disabled=inp.disabled;
}
/* ---------- 친구 ----------
   Requests and the list live in the database (friend_* RPCs). Who is online comes from the shared
   lounge channel, which both games join: each page tells which game it is ("g") and whether its
   player chose to look away ("away"). A new request is announced on that channel so the other side
   sees it at once; the popup only re-reads the list, it never trusts the message itself. */
const FR={list:[],inc:[],out:new Set(),loaded:0,busy:false,away:store.get("yd-away")==="1",open:false,seen:new Set()};
const GAME_NAME={yacht:"요트다이스",onecard:"원카드",blackjack:"블랙잭",holdem:"홀덤",raid:"주사위 원정대",bowling:"볼링",golf:"골프",pool:"포켓볼",ludo:"루도",darts:"다트",lounge:"게임 고르는 중"};
async function frLoad(){
  if(!ACC.sb||!ACC.uid){FR.list=[];FR.inc=[];FR.out=new Set();frBadge();if(FR.open)frRender();return}
  try{
    const {data,error}=await ACC.sb.rpc("friend_list");if(error||!data)return;
    FR.list=Array.isArray(data.friends)?data.friends:[];FR.inc=Array.isArray(data.incoming)?data.incoming:[];
    FR.out=new Set(Array.isArray(data.outgoing)?data.outgoing:[]);FR.loaded=Date.now();
    frBadge();if(FR.open)frRender();
  }catch(e){}
}
function frIs(uid){return FR.list.some(f=>f.id===uid)}
function frStatus(uid){
  const here=(LC.people||[]).filter(x=>x.uid===uid);
  if(!here.length)return{k:"off",t:"오프라인"};
  const on=here.find(x=>!x.away);
  if(!on)return{k:"away",t:"자리비움"};
  return{k:"on",t:on.where&&on.where!=="로비"?on.where:`온라인(${GAME_NAME[on.g]||"요트다이스"})`,g:on.g,rc:on.rc||"",ph:on.ph||"",rg:on.rg||0,cid:on.cid};
}
function frBadge(){
  const b=$("frBtn");if(!b)return;
  b.hidden=!ACC.uid;
  const n=FR.inc.length,d=b.querySelector(".n");d.textContent=n>9?"9+":String(n);d.hidden=!n;
}
function frSay(ev,to,extra){try{if(LC.ch)LC.ch.send({type:"broadcast",event:ev,payload:Object.assign({to,from:ACC.uid,name:myName||ACC.username||""},extra||{})})}catch(e){}}
async function frRequest(uid){
  if(!ACC.sb||!ACC.uid){toast("로그인하면 친구를 추가할 수 있어요.");return}
  const {data,error}=await ACC.sb.rpc("friend_request",{target:uid});
  if(error){const m=String(error.message||"");toast(/too many/.test(m)?"친구 요청을 너무 많이 보냈어요. 잠시 후 다시 해 주세요.":/full/.test(m)?"친구는 200명까지 둘 수 있어요.":/banned/.test(m)?"이용이 제한된 상태예요.":"친구 요청을 보내지 못했어요.");return}
  if(data==="friends"){toast("서로 요청해서 바로 친구가 됐어요!");frSay("fok",uid)}
  else if(data==="already")toast("이미 친구예요.");
  else{toast("친구 요청을 보냈어요.");frSay("freq",uid)}
  await frLoad();
}
async function frRespond(uid,accept){
  const {data,error}=await ACC.sb.rpc("friend_respond",{other:uid,accept});
  if(error){toast("처리하지 못했어요. 잠시 후 다시 해 주세요.");return}
  if(accept&&data==="friends"){toast("친구가 됐어요!");frSay("fok",uid)}
  else if(!accept)toast("요청을 거절했어요.");
  await frLoad();
}
async function frRemove(uid,name){
  if(!confirm(`${name}님을 친구에서 지울까요?`))return;
  const {error}=await ACC.sb.rpc("friend_remove",{other:uid});if(error){toast("지우지 못했어요.");return}
  toast("친구에서 지웠어요.");await frLoad();
}
async function frMemo(uid,m){
  const v=String(m||"").trim().slice(0,10);
  const {error}=await ACC.sb.rpc("friend_memo",{other:uid,m:v});if(error){toast("메모를 저장하지 못했어요.");return}
  const f=FR.list.find(x=>x.id===uid);if(f)f.memo=v;frRender();
}
function frSetAway(on){FR.away=!!on;store.set("yd-away",FR.away?"1":"");if(typeof lcTrack==="function"){LC.last="";lcTrack()}toast(FR.away?"친구들에게 자리비움으로 보여요.":"친구들에게 다시 온라인으로 보여요.")}
// the list (only I see the memos, and only here)
function frRender(){
  const box=$("frList");if(!box)return;
  if(!ACC.uid){box.innerHTML='<p class="note">로그인하면 친구를 추가하고 접속 상태를 볼 수 있어요.</p>';return}
  const inc=FR.inc.map(r=>`<li class="frreq"><span class="frn">${plink(r.id,maskBad(r.name||"?"))}</span><span class="frs">친구 요청</span><button class="btn small" type="button" data-fracc="${r.id}">수락</button><button class="btn ghost small" type="button" data-frdec="${r.id}">거절</button></li>`).join("");
  const order={on:0,away:1,off:2};
  const fl=FR.list.map(f=>({f,s:frStatus(f.id)})).sort((a,b)=>order[a.s.k]-order[b.s.k]||String(a.f.name).localeCompare(String(b.f.name)));
  const rows=fl.map(({f,s})=>`<li><i class="frdot ${s.k}" aria-hidden="true"></i><span class="frn">${plink(f.id,maskBad(f.name||"?"))}${f.memo?`<em class="frmemo">${esc(f.memo)}</em>`:""}</span><span class="frs ${s.k}">${s.t}</span>
      ${s.rc&&!(s.g===ACH_GAME&&mode==="online"&&code===s.rc)?`<button class="btn small frgo" type="button" data-frgo="${f.id}" title="${s.ph&&s.ph!=="lobby"&&s.g!=="yacht"?"이미 게임이 시작된 방이라 관전으로 들어가요":"친구가 있는 방으로 들어가요"}">${s.ph&&s.ph!=="lobby"&&s.g!=="yacht"?"관전하기":"같이 하기"}</button>`:s.rg&&s.cid&&!(typeof RG!=="undefined"&&RG.watch&&RG.watch.cid===s.cid)?`<button class="btn small frgo" type="button" data-frrgw="${esc(s.cid)}" data-name="${esc(f.name||"")}" title="친구의 요트 로그라이크 항해를 지켜봐요">관전하기</button>`:""}<button class="btn ghost small" type="button" data-frmemo="${f.id}" title="메모">메모</button><button class="btn ghost small frx" type="button" data-frdel="${f.id}" data-name="${esc(f.name||"")}" title="친구 지우기" aria-label="친구 지우기">✕</button></li>`).join("");
  box.innerHTML=(inc?`<h3>받은 요청</h3><ul class="frul">${inc}</ul>`:"")+`<h3>친구 ${FR.list.length}명</h3>`+(rows?`<ul class="frul">${rows}</ul>`:'<p class="note">아직 친구가 없어요. 라운지나 순위에서 닉네임을 누르면 친구 추가를 할 수 있어요.</p>');
  $("frAway").checked=FR.away;
}
function frOpen(){FR.open=true;$("frPanel").hidden=false;frRender();frLoad()}
function frClose(){FR.open=false;$("frPanel").hidden=true}
// the popup when someone asks
function frPopup(r){
  if(!r||FR.seen.has(r.id))return;FR.seen.add(r.id);
  const old=$("frPop");if(old)old.remove();
  const d=document.createElement("div");d.id="frPop";d.setAttribute("role","alert");
  d.innerHTML=`<span><b>${esc(maskBad(r.name||"누군가"))}</b>님이 친구 추가를 요청했어요</span><button class="btn small" type="button" data-a="1">수락</button><button class="btn ghost small" type="button" data-a="0">거절</button>`;
  d.addEventListener("click",e=>{const b=e.target.closest("[data-a]");if(!b)return;d.remove();frRespond(r.id,b.dataset.a==="1")});
  document.body.appendChild(d);blip(880,1320,.08,.08);
  setTimeout(()=>{if(d.isConnected){d.classList.add("out");setTimeout(()=>d.remove(),500)}},8000);   // still waiting in the list
}
// 친구 추가 button in someone's profile
function frProfileBtn(body,uid){
  const pid=body.querySelector(".pid");if(!pid||!ACC.uid||uid===ACC.uid)return;
  const b=document.createElement("button");b.type="button";b.className="btn small frpbtn";
  const paint=()=>{const f=frIs(uid),sent=FR.out.has(uid),inc=FR.inc.some(r=>r.id===uid);
    b.textContent=f?"친구 ✓":sent?"요청 보냄":inc?"요청 수락":"친구 추가";b.disabled=f||sent};
  paint();b.onclick=async()=>{b.disabled=true;if(FR.inc.some(r=>r.id===uid))await frRespond(uid,true);else await frRequest(uid);paint()};
  pid.appendChild(b);
  if(!FR.loaded)frLoad().then(paint);
}
(function frInit(){
  const btn=document.createElement("button");btn.id="frBtn";btn.type="button";btn.className="btn";btn.hidden=true;btn.setAttribute("aria-label","친구 목록");
  btn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.3-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><circle cx="17" cy="9" r="2.6"/><path d="M16 14.6c2.6.1 4.6 1.8 5.3 4.6"/></svg><span>친구</span><b class="n" hidden>0</b>';
  const pn=document.createElement("div");pn.id="frPanel";pn.hidden=true;pn.setAttribute("role","dialog");pn.setAttribute("aria-label","친구 목록");
  pn.innerHTML=`<div class="frhead"><h2>친구</h2><label class="chk"><input type="checkbox" id="frAway"> 자리비움으로 표시</label><button class="btn ghost small" type="button" id="frClose">닫기</button></div><div id="frList"></div>`;
  document.body.append(btn,pn);
  btn.onclick=()=>FR.open?frClose():frOpen();
  pn.addEventListener("click",async e=>{
    const t=e.target;let b;
    if(t.id==="frClose"){frClose();return}
    if((b=t.closest("[data-fracc]"))){b.disabled=true;await frRespond(b.dataset.fracc,true);return}
    if((b=t.closest("[data-frdec]"))){b.disabled=true;await frRespond(b.dataset.frdec,false);return}
    if((b=t.closest("[data-frgo]"))){opsFollow(b.dataset.frgo);return}
    if((b=t.closest("[data-frrgw]"))){opsWatchRun(b.dataset.frrgw,b.dataset.name);return}
    if((b=t.closest("[data-frdel]"))){await frRemove(b.dataset.frdel,b.dataset.name);return}
    if((b=t.closest("[data-frmemo]"))){const f=FR.list.find(x=>x.id===b.dataset.frmemo);const v=prompt(`${f?f.name:""}님 메모 (10자까지, 나만 보여요)`,f&&f.memo||"");if(v!==null)frMemo(b.dataset.frmemo,v);return}
  });
  pn.addEventListener("change",e=>{if(e.target.id==="frAway")frSetAway(e.target.checked)});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&FR.open)frClose()});
  setInterval(()=>{if(ACC.uid&&document.visibilityState==="visible"&&Date.now()-FR.loaded>120000)frLoad()},30000);   // a request missed while away still shows up
  setInterval(()=>{if(FR.open)frRender()},15000);   // statuses change
})();
// called from the lounge channel
function frOnSay(ev,p){
  if(!p||p.to!==ACC.uid||!isUUID(p.from))return;
  frLoad().then(()=>{
    if(ev==="freq"){const r=FR.inc.find(x=>x.id===p.from);if(r)frPopup(r)}
    else if(ev==="fok"&&frIs(p.from))toast(`${maskBad(String(p.name||"").slice(0,12))}님과 친구가 됐어요!`);
  });
}
/* ---------- 사이트 테마 (배경) ----------
   Color themes only change the page colors. Scene themes draw an animated background on a canvas behind
   everything (the panels turn slightly see-through). The scene runs at most 30 frames a second, 15 during a
   game, stops while the tab is hidden, and draws one still frame for people who turn motion down. */
const SITE_TH={
  lavender:{n:"라벤더",col:{l:{bg:"#efeaf6",bg2:"#e6dff1",accent:"#7b55c7",accent2:"#6440ad",brass:"#8a63c9",brass2:"#b598e6",felt:"#4b3a7a",felt2:"#2f2453"},d:{bg:"#120f1b",bg2:"#181424",accent:"#b292ff",accent2:"#9a78f0",brass:"#c3a6ff",brass2:"#dcc8ff",felt:"#3a2d63",felt2:"#221a3d"}}},
  mint:{n:"민트",col:{l:{bg:"#e8f4ef",bg2:"#dcefe6",accent:"#1f9e7a",accent2:"#178263",brass:"#2b9c84",brass2:"#6fcfb6",felt:"#16695a",felt2:"#0d4439"},d:{bg:"#0b1513",bg2:"#0f1d1a",accent:"#47d6ab",accent2:"#33bd94",brass:"#5fd9bd",brass2:"#9cebd6",felt:"#11564a",felt2:"#08332c"}}},
  coral:{n:"코랄",col:{l:{bg:"#f8ece7",bg2:"#f3e0d8",accent:"#e2573f",accent2:"#c4442e",brass:"#d9744f",brass2:"#f0a587",felt:"#8a3b2e",felt2:"#5a2219"},d:{bg:"#170f0d",bg2:"#1f1412",accent:"#ff7d63",accent2:"#f06549",brass:"#ff9a79",brass2:"#ffc1aa",felt:"#5e2a21",felt2:"#3a1913"}}},
  midnight:{n:"미드나잇",col:{l:{bg:"#e9edf6",bg2:"#dde3f1",accent:"#3d5bd9",accent2:"#2c47bd",brass:"#4f6fd6",brass2:"#8ea6f0",felt:"#1f3270",felt2:"#132049"},d:{bg:"#0a0e1a",bg2:"#0e1424",accent:"#6f8cff",accent2:"#5574f2",brass:"#8ba3ff",brass2:"#b9c8ff",felt:"#1b2a5e",felt2:"#0f193b"}}},
  mocha:{n:"모카",col:{l:{bg:"#f1ebe4",bg2:"#e8dfd4",accent:"#9a5b34",accent2:"#7e4826",brass:"#a8783f",brass2:"#d1aa76",felt:"#4f3424",felt2:"#331f14"},d:{bg:"#14100d",bg2:"#1b1611",accent:"#d38b5c",accent2:"#bf7646",brass:"#d9a86a",brass2:"#ecc89a",felt:"#3f2a1c",felt2:"#261810"}}},
  spring:{n:"봄 들판",scene:"spring",bgm:"spring"},summer:{n:"한여름 바다",scene:"summer",bgm:"bossa"},
  autumn:{n:"가을 단풍",scene:"autumn",bgm:"autumn"},winter:{n:"겨울 눈밤",scene:"winter",bgm:"winter"},
  halloween:{n:"할로윈 밤",scene:"halloween",bgm:"spooky"},ocean:{n:"파도치는 바다",scene:"ocean",bgm:"ocean"},
  cave:{n:"수정 동굴",scene:"cave",bgm:"cave"},casino:{n:"로열 카지노",scene:"casino",bgm:"casino"},
  deep:{n:"햇살 비치는 바닷속",scene:"deep",bgm:"ocean"},sakura:{n:"벚꽃 바람",scene:"sakura",bgm:"sakura"},
  resort:{n:"열대 휴양지",scene:"resort",bgm:"bossa"},steam:{n:"태엽 공방",scene:"steam",bgm:"steam"},starobs:{n:"별빛 천문대",scene:"starobs",bgm:"starsong"},nova:{n:"초신성",scene:"nova",bgm:"starsong"},noir:{n:"카드 느와르",scene:"noir",bgm:"casino"}};
const ST={key:"",scene:null,cv:null,ctx:null,raf:0,last:0,w:0,h:0,dpr:1,t:0};
const rr=(a,b)=>a+Math.random()*(b-a);
// ----- scenes: each has init(w,h) and draw(c,t,dt,w,h) -----
function skyGrad(c,h,stops){const g=c.createLinearGradient(0,0,0,h);stops.forEach(([o,col])=>g.addColorStop(o,col));return g}
function hill(c,w,h,y,amp,len,col,ph){c.fillStyle=col;c.beginPath();c.moveTo(0,h);for(let x=0;x<=w+20;x+=20)c.lineTo(x,y+Math.sin(x/len+ph)*amp+Math.sin(x/(len*.37)+ph*2)*amp*.3);c.lineTo(w,h);c.closePath();c.fill()}
function petal(c,x,y,s,rot,col){c.save();c.translate(x,y);c.rotate(rot);c.fillStyle=col;c.beginPath();c.ellipse(0,0,s,s*.62,0,0,Math.PI*2);c.fill();c.fillStyle="rgba(255,255,255,.35)";c.beginPath();c.ellipse(-s*.25,-s*.15,s*.4,s*.2,0,0,Math.PI*2);c.fill();c.restore()}
function leaf(c,x,y,s,rot,col){c.save();c.translate(x,y);c.rotate(rot);c.fillStyle=col;c.beginPath();
  for(let i=0;i<5;i++){const a=-Math.PI/2+i*Math.PI*2/5,a2=a+Math.PI/5;c.lineTo(Math.cos(a)*s,Math.sin(a)*s);c.lineTo(Math.cos(a2)*s*.45,Math.sin(a2)*s*.45)}c.closePath();c.fill();
  c.strokeStyle="rgba(80,30,0,.35)";c.lineWidth=.8;c.beginPath();c.moveTo(0,0);c.lineTo(0,s*1.3);c.stroke();c.restore()}
function many(n,f){const a=[];for(let i=0;i<n;i++)a.push(f(i));return a}
const area=(w,h)=>Math.max(.35,Math.min(1.6,w*h/(1280*800)));
const SCENES={
  spring:{init(w,h){this.p=many(Math.round(46*area(w,h)),()=>({x:rr(0,w),y:rr(-h,h),s:rr(3,6.5),v:rr(18,42),sw:rr(.6,1.6),ph:rr(0,6),r:rr(0,6),vr:rr(-1.5,1.5)}));this.bf=many(3,()=>({x:rr(0,w),y:rr(h*.35,h*.7),ph:rr(0,6),v:rr(20,35),c:["#ffd84d","#ff9ec7","#9fd7ff"][Math.floor(rr(0,3))]}))},
    draw(c,t,dt,w,h){c.fillStyle=skyGrad(c,h,[[0,"#bfe6ff"],[.6,"#e9f7ff"],[1,"#fff6e8"]]);c.fillRect(0,0,w,h);
      c.fillStyle="rgba(255,255,255,.8)";for(let i=0;i<4;i++){const x=((t*8+i*w/3)%(w+300))-150,y=h*(.12+i*.07);c.beginPath();c.ellipse(x,y,90,24,0,0,7);c.ellipse(x+50,y-12,60,22,0,0,7);c.fill()}
      hill(c,w,h,h*.72,18,260,"#a8d98a",.5);hill(c,w,h,h*.8,14,180,"#86c76c",2);hill(c,w,h,h*.88,10,130,"#6bb457",4);
      for(let i=0;i<40;i++){const x=(i*97.3)%w,y=h*.86+((i*53)%40);c.fillStyle=["#fff","#ffd6e8","#fff3a8"][i%3];c.beginPath();c.arc(x,y,2.6,0,7);c.fill()}
      for(const b of this.bf){b.x+=b.v*dt;if(b.x>w+30)b.x=-30;const y=b.y+Math.sin(t*1.3+b.ph)*30,fl=Math.abs(Math.sin(t*12+b.ph));c.fillStyle=b.c;c.beginPath();c.ellipse(b.x-4*fl,y,6*fl+1,4,-.4,0,7);c.ellipse(b.x+4*fl,y,6*fl+1,4,.4,0,7);c.fill()}
      for(const p of this.p){p.y+=p.v*dt;p.x+=Math.sin(t*p.sw+p.ph)*20*dt+10*dt;p.r+=p.vr*dt;if(p.y>h+10){p.y=-10;p.x=rr(0,w)}petal(c,p.x%w,p.y,p.s,p.r,"#ffc2d8")}}},
  summer:{init(w,h){this.g=many(4,i=>({x:rr(0,w),y:rr(h*.1,h*.35),v:rr(25,45),ph:rr(0,6)}))},
    draw(c,t,dt,w,h){c.fillStyle=skyGrad(c,h,[[0,"#4fb3ff"],[.55,"#a9e0ff"],[.56,"#1ea0c9"],[1,"#0b6f9c"]]);c.fillRect(0,0,w,h);
      const sx=w*.78,sy=h*.18;const sg=c.createRadialGradient(sx,sy,10,sx,sy,160);sg.addColorStop(0,"rgba(255,250,210,1)");sg.addColorStop(.25,"rgba(255,240,170,.8)");sg.addColorStop(1,"rgba(255,240,170,0)");c.fillStyle=sg;c.fillRect(sx-160,sy-160,320,320);
      for(let i=0;i<14;i++){const y=h*.57+i*i*2.6+((t*12)%10),a=.25-i*.012;c.strokeStyle=`rgba(255,255,255,${Math.max(.03,a)})`;c.lineWidth=1.5;c.beginPath();for(let x=0;x<=w;x+=16)c.lineTo(x,y+Math.sin(x/60+t*1.4+i)*2.2);c.stroke()}
      for(let i=0;i<26;i++){const x=sx+Math.sin(i*7.1+t*.7)*60+(i-13)*6,y=h*.6+i*7;c.fillStyle=`rgba(255,250,220,${.5-i*.015})`;c.fillRect(x,y,20-i*.5,2)}
      for(const g of this.g){g.x+=g.v*dt;if(g.x>w+40)g.x=-40;const y=g.y+Math.sin(t+g.ph)*8,fl=Math.sin(t*6+g.ph)*5;c.strokeStyle="#33475a";c.lineWidth=2;c.beginPath();c.moveTo(g.x-10,y+fl);c.quadraticCurveTo(g.x-5,y-4,g.x,y);c.quadraticCurveTo(g.x+5,y-4,g.x+10,y+fl);c.stroke()}}},
  autumn:{init(w,h){this.l=many(Math.round(34*area(w,h)),()=>({x:rr(0,w),y:rr(-h,h),s:rr(6,11),v:rr(25,55),ph:rr(0,6),r:rr(0,6),vr:rr(-2,2),c:["#e8572a","#f29b30","#c93a1f","#f5c143","#a8431c"][Math.floor(rr(0,5))]}))},
    draw(c,t,dt,w,h){c.fillStyle=skyGrad(c,h,[[0,"#f7c98f"],[.5,"#f7e2c0"],[1,"#e9b98a"]]);c.fillRect(0,0,w,h);
      for(let i=0;i<9;i++){const x=(i+.5)*w/9,y=h*.72;c.fillStyle=["#c1522a","#d9862e","#b0401f"][i%3];c.beginPath();c.arc(x,y-50,48+(i%3)*10,0,7);c.fill();c.fillStyle="#6b3b1f";c.fillRect(x-5,y-10,10,60)}
      hill(c,w,h,h*.8,10,200,"#b9783c",1);hill(c,w,h,h*.88,8,150,"#8f5a2c",3);
      for(const p of this.l){p.y+=p.v*dt;p.x+=(Math.sin(t*.9+p.ph)*30+15)*dt;p.r+=p.vr*dt;if(p.y>h+12){p.y=-12;p.x=rr(-50,w)}leaf(c,(p.x%(w+40)+w+40)%(w+40)-20,p.y,p.s,p.r,p.c)}}},
  winter:{init(w,h){this.s=many(Math.round(120*area(w,h)),()=>({x:rr(0,w),y:rr(0,h),z:rr(.3,1),ph:rr(0,6)}))},
    draw(c,t,dt,w,h){c.fillStyle=skyGrad(c,h,[[0,"#0d1b3a"],[.6,"#25406e"],[1,"#5d7fae"]]);c.fillRect(0,0,w,h);
      c.fillStyle="#fffbe6";c.beginPath();c.arc(w*.18,h*.17,30,0,7);c.fill();c.fillStyle="#25406e";c.beginPath();c.arc(w*.18+12,h*.17-6,27,0,7);c.fill();
      hill(c,w,h,h*.74,22,300,"#cfe0f2",.3);
      for(let i=0;i<11;i++){const x=(i*137)%w,y=h*.78+(i%3)*12,s=34+(i%4)*10;c.fillStyle="#1c3a3a";for(let k=0;k<3;k++){c.beginPath();c.moveTo(x,y-s*(1.2-k*.3)-s*.4);c.lineTo(x-s*(.55-k*.08),y-s*(.4-k*.3)+s*.1);c.lineTo(x+s*(.55-k*.08),y-s*(.4-k*.3)+s*.1);c.fill()}c.fillStyle="#f4f9ff";c.beginPath();c.moveTo(x,y-s*1.6);c.lineTo(x-s*.18,y-s*1.25);c.lineTo(x+s*.18,y-s*1.25);c.fill()}
      hill(c,w,h,h*.86,12,200,"#eef5ff",2.2);
      for(let i=0;i<6;i++){const x=w*(.1+i*.16),y=h*.83;c.fillStyle=`rgba(255,214,120,${.55+.25*Math.sin(t*2+i)})`;c.fillRect(x,y,8,6)}
      for(const p of this.s){p.y+=(20+40*p.z)*dt;p.x+=Math.sin(t*.8+p.ph)*12*dt*p.z;if(p.y>h+4){p.y=-4;p.x=rr(0,w)}c.fillStyle=`rgba(255,255,255,${.45+.5*p.z})`;c.beginPath();c.arc(p.x,p.y,1+2.2*p.z,0,7);c.fill()}}},
  halloween:{init(w,h){this.b=many(7,()=>({x:rr(0,w),y:rr(h*.1,h*.5),v:rr(40,90),ph:rr(0,6),s:rr(.6,1.2)}));this.f=many(5,()=>({x:rr(0,w),v:rr(8,18),y:rr(h*.7,h*.9)}))},
    draw(c,t,dt,w,h){c.fillStyle=skyGrad(c,h,[[0,"#1a0b2e"],[.6,"#3b1650"],[1,"#5a2240"]]);c.fillRect(0,0,w,h);
      const mx=w*.75,my=h*.24;const mg=c.createRadialGradient(mx,my,40,mx,my,170);mg.addColorStop(0,"rgba(255,220,150,.35)");mg.addColorStop(1,"rgba(255,220,150,0)");c.fillStyle=mg;c.fillRect(mx-170,my-170,340,340);c.fillStyle="#ffe6a8";c.beginPath();c.arc(mx,my,56,0,7);c.fill();
      c.fillStyle="#0d0614";c.beginPath();c.moveTo(w*.06,h*.8);c.lineTo(w*.08,h*.45);c.lineTo(w*.1,h*.8);c.fill();c.lineWidth=4;c.strokeStyle="#0d0614";c.beginPath();c.moveTo(w*.08,h*.55);c.lineTo(w*.03,h*.48);c.moveTo(w*.08,h*.6);c.lineTo(w*.14,h*.5);c.stroke();
      hill(c,w,h,h*.82,14,170,"#160a20",1);
      for(let i=0;i<5;i++){const x=w*(.18+i*.16),y=h*.88;const gl=.6+.4*Math.sin(t*3+i*1.7);c.fillStyle="#ff8a1c";c.beginPath();c.ellipse(x,y,22,17,0,0,7);c.fill();c.fillStyle=`rgba(255,230,90,${gl})`;c.beginPath();c.moveTo(x-10,y-4);c.lineTo(x-5,y-10);c.lineTo(x,y-4);c.moveTo(x+10,y-4);c.lineTo(x+5,y-10);c.lineTo(x,y-4);c.fill();c.fillRect(x-9,y+3,18,4);c.fillStyle="#3c6b2a";c.fillRect(x-2,y-22,4,7)}
      for(const f of this.f){f.x+=f.v*dt;if(f.x>w+200)f.x=-200;const g=c.createRadialGradient(f.x,f.y,10,f.x,f.y,180);g.addColorStop(0,"rgba(200,180,230,.12)");g.addColorStop(1,"rgba(200,180,230,0)");c.fillStyle=g;c.fillRect(f.x-180,f.y-180,360,360)}
      for(const b of this.b){b.x+=b.v*dt;if(b.x>w+40){b.x=-40;b.y=rr(h*.1,h*.5)}const y=b.y+Math.sin(t*2+b.ph)*14,fl=Math.sin(t*14+b.ph),s=b.s*12;c.fillStyle="#0a0410";c.beginPath();c.moveTo(b.x,y);c.quadraticCurveTo(b.x-s,y-s*fl,b.x-s*1.8,y+s*.2*fl);c.quadraticCurveTo(b.x-s,y+s*.3,b.x,y+s*.25);c.quadraticCurveTo(b.x+s,y+s*.3,b.x+s*1.8,y+s*.2*fl);c.quadraticCurveTo(b.x+s,y-s*fl,b.x,y);c.fill()}}},
  ocean:{init(){},draw(c,t,dt,w,h){c.fillStyle=skyGrad(c,h,[[0,"#ffcf9e"],[.38,"#ffe6c4"],[.4,"#2f86b8"],[1,"#0b3a5c"]]);c.fillRect(0,0,w,h);
      c.fillStyle="rgba(255,240,200,.9)";c.beginPath();c.arc(w*.5,h*.38,40,Math.PI,0);c.fill();
      for(let L=0;L<6;L++){const y=h*(.42+L*.1),amp=6+L*4,sp=.5+L*.25,col=`rgba(${20+L*6},${110-L*10},${160-L*12},.85)`;c.fillStyle=col;c.beginPath();c.moveTo(0,h);for(let x=0;x<=w+20;x+=14)c.lineTo(x,y+Math.sin(x/(90+L*20)+t*sp+L)*amp);c.lineTo(w,h);c.fill();
        c.strokeStyle=`rgba(255,255,255,${.12+L*.04})`;c.lineWidth=1.6;c.beginPath();for(let x=0;x<=w+20;x+=14)c.lineTo(x,y+Math.sin(x/(90+L*20)+t*sp+L)*amp);c.stroke()}
      const bx=((t*14)%(w+120))-60,by=h*.47+Math.sin(t*1.2)*3;c.fillStyle="#fff";c.beginPath();c.moveTo(bx,by-30);c.lineTo(bx,by);c.lineTo(bx+22,by);c.fill();c.fillStyle="#7a4b2a";c.beginPath();c.moveTo(bx-16,by);c.lineTo(bx+26,by);c.lineTo(bx+18,by+7);c.lineTo(bx-10,by+7);c.fill()}},
  cave:{init(w,h){this.ff=many(Math.round(26*area(w,h)),()=>({x:rr(0,w),y:rr(h*.2,h*.9),ph:rr(0,6),v:rr(.2,.6)}));this.dr=many(4,()=>({x:rr(.1,.9),y:0,t:rr(0,3)}));this.rp=[]},
    draw(c,t,dt,w,h){c.fillStyle=skyGrad(c,h,[[0,"#0b0d14"],[.6,"#141a26"],[1,"#0d1018"]]);c.fillRect(0,0,w,h);
      c.fillStyle="#05070b";c.beginPath();c.moveTo(0,0);for(let x=0;x<=w;x+=w/18){const d=40+((x*13)%70);c.lineTo(x,d*.4);c.lineTo(x+w/36,d)}c.lineTo(w,0);c.fill();
      c.beginPath();c.moveTo(0,h);for(let x=0;x<=w;x+=w/14){c.lineTo(x,h-30-((x*7)%50));}c.lineTo(w,h);c.fill();
      const cr=[[.12,.82,"#7af0ff"],[.3,.88,"#c38bff"],[.7,.84,"#7af0ff"],[.86,.9,"#ff8bd8"],[.52,.9,"#9effa8"]];
      for(const [fx,fy,col] of cr){const x=w*fx,y=h*fy,gl=.5+.5*Math.sin(t*1.5+fx*9);const g=c.createRadialGradient(x,y-20,4,x,y-20,90);g.addColorStop(0,col+"55");g.addColorStop(1,col+"00");c.fillStyle=g;c.fillRect(x-90,y-110,180,180);
        c.globalAlpha=.65+.35*gl;c.fillStyle=col;for(let k=-1;k<=1;k++){c.beginPath();c.moveTo(x+k*12,y);c.lineTo(x+k*12-6,y-20-(k===0?20:0));c.lineTo(x+k*12,y-36-(k===0?18:0));c.lineTo(x+k*12+6,y-20-(k===0?20:0));c.fill()}c.globalAlpha=1}
      for(const d of this.dr){d.t+=dt;const x=w*d.x;if(d.t>3){d.t=0;this.rp.push({x,y:h*.93,r:0})}const y=40+Math.max(0,d.t-1.5)*d.t*h*.3;if(d.t>1.5&&y<h*.93){c.fillStyle="#9fd8ff";c.beginPath();c.ellipse(x,y,2,4,0,0,7);c.fill()}}
      this.rp=this.rp.filter(r=>(r.r+=30*dt)<40);for(const r of this.rp){c.strokeStyle=`rgba(160,220,255,${1-r.r/40})`;c.lineWidth=1;c.beginPath();c.ellipse(r.x,r.y,r.r,r.r*.25,0,0,7);c.stroke()}
      for(const f of this.ff){const x=f.x+Math.sin(t*f.v+f.ph)*30,y=f.y+Math.cos(t*f.v*1.3+f.ph)*20,a=.4+.6*Math.abs(Math.sin(t*2+f.ph));c.fillStyle=`rgba(220,255,150,${a})`;c.beginPath();c.arc(x,y,1.8,0,7);c.fill();c.fillStyle=`rgba(220,255,150,${a*.2})`;c.beginPath();c.arc(x,y,6,0,7);c.fill()}}},
  casino:{init(w,h){this.it=many(Math.round(14*area(w,h)),()=>({x:rr(0,w),y:rr(0,h),v:rr(8,20),r:rr(0,6),vr:rr(-.4,.4),k:Math.random()<.5?"chip":"card",c:["#d63b3b","#2c6fd6","#1f9e5a","#e9b32a","#222"][Math.floor(rr(0,5))]}))},
    draw(c,t,dt,w,h){c.fillStyle=skyGrad(c,h,[[0,"#1a0508"],[.5,"#3a0c14"],[1,"#140306"]]);c.fillRect(0,0,w,h);
      c.globalAlpha=.08;c.strokeStyle="#ffd77a";c.lineWidth=1;for(let x=-h;x<w;x+=36){c.beginPath();c.moveTo(x,0);c.lineTo(x+h,h);c.stroke();c.beginPath();c.moveTo(x+h,0);c.lineTo(x,h);c.stroke()}c.globalAlpha=1;
      for(let i=0;i<2;i++){const a=Math.sin(t*.35+i*2.2)*.5,x=w*(i?.8:.2);const g=c.createLinearGradient(x,0,x+Math.sin(a)*h,h);g.addColorStop(0,"rgba(255,230,160,.22)");g.addColorStop(1,"rgba(255,230,160,0)");c.fillStyle=g;c.beginPath();c.moveTo(x-10,0);c.lineTo(x+10,0);c.lineTo(x+Math.sin(a)*h+180,h);c.lineTo(x+Math.sin(a)*h-180,h);c.fill()}
      const nx=w/2,ny=h*.1,fl=Math.random()<.02?.4:1;c.font=`900 ${Math.max(26,w*.04)}px "Black Han Sans",sans-serif`;c.textAlign="center";c.shadowColor="#ff3d6e";c.shadowBlur=18*fl;c.fillStyle=`rgba(255,120,160,${.9*fl})`;c.fillText("ROYAL LOUNGE",nx,ny+20);c.shadowBlur=0;
      for(const p of this.it){p.y+=p.v*dt;p.r+=p.vr*dt;if(p.y>h+40){p.y=-40;p.x=rr(0,w)}c.save();c.translate(p.x,p.y);c.rotate(p.r);
        if(p.k==="chip"){c.fillStyle=p.c;c.beginPath();c.arc(0,0,14,0,7);c.fill();c.strokeStyle="#fff";c.setLineDash([4,4]);c.lineWidth=3;c.beginPath();c.arc(0,0,11,0,7);c.stroke();c.setLineDash([])}
        else{c.fillStyle="#fbf7ee";c.fillRect(-11,-16,22,32);c.fillStyle=p.c==="#222"||p.c==="#2c6fd6"?"#222":"#c62828";c.font="bold 12px serif";c.fillText(["♠","♥","♦","♣"][Math.floor(p.x)%4],0,4)}c.restore()}
      for(let i=0;i<20;i++){const x=(i*173+t*20)%w,y=(i*97)%h,a=Math.max(0,Math.sin(t*3+i));c.fillStyle=`rgba(255,215,120,${a*.8})`;c.fillRect(x,y,2,2)}}},
  deep:{init(w,h){this.fish=many(Math.round(9*area(w,h)),()=>({x:rr(0,w),y:rr(h*.3,h*.8),v:rr(20,50)*(Math.random()<.5?-1:1),s:rr(.6,1.3),c:["#ffb547","#ff7a5c","#7fd6ff","#ffe36e"][Math.floor(rr(0,4))],ph:rr(0,6)}));this.bub=many(Math.round(30*area(w,h)),()=>({x:rr(0,w),y:rr(0,h),r:rr(1.5,5),v:rr(20,50),ph:rr(0,6)}));this.dust=many(60,()=>({x:rr(0,w),y:rr(0,h),r:rr(.5,1.4)}))},
    draw(c,t,dt,w,h){c.fillStyle=skyGrad(c,h,[[0,"#5fd0ee"],[.25,"#1b8fbf"],[.7,"#0b4f7a"],[1,"#062d4a"]]);c.fillRect(0,0,w,h);
      c.strokeStyle="rgba(255,255,255,.35)";c.lineWidth=2;for(let k=0;k<3;k++){c.beginPath();for(let x=0;x<=w;x+=12)c.lineTo(x,8+k*7+Math.sin(x/40+t*2+k)*3);c.stroke()}
      c.save();c.globalCompositeOperation="lighter";for(let i=0;i<7;i++){const x0=w*(.05+i*.15)+Math.sin(t*.4+i)*40,a=.06+.04*Math.sin(t*.9+i*1.3);const g=c.createLinearGradient(0,0,0,h*.9);g.addColorStop(0,`rgba(255,255,220,${a*2})`);g.addColorStop(1,"rgba(255,255,220,0)");c.fillStyle=g;c.beginPath();c.moveTo(x0,0);c.lineTo(x0+40,0);c.lineTo(x0+40+h*.35,h*.9);c.lineTo(x0-20+h*.35,h*.9);c.fill()}c.restore();
      for(const d of this.dust){c.fillStyle="rgba(255,255,255,.25)";c.fillRect((d.x+t*3)%w,(d.y+Math.sin(t+d.x)*4)%h,d.r,d.r)}
      c.fillStyle="#d9c08a";c.beginPath();c.moveTo(0,h);for(let x=0;x<=w+20;x+=20)c.lineTo(x,h*.9+Math.sin(x/120)*10);c.lineTo(w,h);c.fill();
      for(let i=0;i<14;i++){const x=(i*91.7)%w,base=h*.92,len=60+(i%4)*30;c.strokeStyle=i%2?"#2e8b57":"#3fa66a";c.lineWidth=5;c.beginPath();c.moveTo(x,base);for(let k=1;k<=8;k++)c.lineTo(x+Math.sin(t*1.2+k*.6+i)*k*1.6,base-len*k/8);c.stroke()}
      for(let i=0;i<5;i++){const x=(i*233)%w+30,y=h*.93;c.fillStyle=["#ff7a9c","#ffb35c","#c68bff"][i%3];for(let k=0;k<5;k++){c.beginPath();c.arc(x+k*6-12,y-6-Math.abs(k-2)*6,6,0,7);c.fill()}}
      for(const f of this.fish){f.x+=f.v*dt;if(f.x>w+60)f.x=-60;if(f.x<-60)f.x=w+60;const y=f.y+Math.sin(t*1.5+f.ph)*10,d=f.v>0?1:-1,s=f.s*14,wg=Math.sin(t*10+f.ph)*.3;c.save();c.translate(f.x,y);c.scale(d,1);c.fillStyle=f.c;c.beginPath();c.ellipse(0,0,s,s*.55,0,0,7);c.fill();c.beginPath();c.moveTo(-s*.8,0);c.lineTo(-s*1.5,-s*.5+wg*s);c.lineTo(-s*1.5,s*.5+wg*s);c.fill();c.fillStyle="#fff";c.beginPath();c.arc(s*.5,-s*.12,s*.16,0,7);c.fill();c.fillStyle="#123";c.beginPath();c.arc(s*.55,-s*.12,s*.08,0,7);c.fill();c.restore()}
      for(const b of this.bub){b.y-=b.v*dt;if(b.y<10){b.y=h;b.x=rr(0,w)}c.strokeStyle="rgba(255,255,255,.55)";c.lineWidth=1;c.beginPath();c.arc(b.x+Math.sin(t*2+b.ph)*4,b.y,b.r,0,7);c.stroke()}}},
  sakura:{init(w,h){this.p=many(Math.round(70*area(w,h)),()=>this.np(w,h,true));this.gust=0;this.nextG=4;this.ground=many(Math.round(60*area(w,h)),()=>({x:rr(0,w),y:rr(h*.9,h),r:rr(0,6),s:rr(3,5)}))},
    np(w,h,scatter){const tx=w*.22,ty=h*.32;return{x:scatter?rr(0,w):tx+rr(-w*.18,w*.2),y:scatter?rr(0,h):ty+rr(-h*.15,h*.12),s:rr(3,6.5),vx:rr(10,30),vy:rr(20,40),r:rr(0,6),vr:rr(-2,2),ph:rr(0,6)}},
    draw(c,t,dt,w,h){c.fillStyle=skyGrad(c,h,[[0,"#cfe8ff"],[.65,"#f6e9f2"],[1,"#f3d9e4"]]);c.fillRect(0,0,w,h);
      hill(c,w,h,h*.86,8,240,"#cfe5b8",1);c.fillStyle="#f7c9d9";for(const g of this.ground)petal(c,g.x,g.y,g.s,g.r,"#f8b8cf");
      // the tree: trunk and branches, then blossom clusters that sway with the wind
      this.nextG-=dt;if(this.nextG<=0){this.gust=1;this.nextG=rr(5,9)}this.gust=Math.max(0,this.gust-dt*.35);
      const sway=Math.sin(t*.8)*.02+this.gust*.05,tx=w*.2,base=h*.95;c.fillStyle="#5b3a2c";c.beginPath();c.moveTo(tx-26,base);c.quadraticCurveTo(tx-10,h*.6,tx-4,h*.45);c.lineTo(tx+14,h*.45);c.quadraticCurveTo(tx+10,h*.65,tx+30,base);c.fill();
      c.strokeStyle="#5b3a2c";c.lineCap="round";const br=[[tx,h*.48,tx-w*.14,h*.3,10],[tx+6,h*.47,tx+w*.18,h*.28,9],[tx+4,h*.5,tx+w*.1,h*.42,6],[tx,h*.47,tx-w*.04,h*.2,8]];
      for(const [x1,y1,x2,y2,lw] of br){c.lineWidth=lw;c.beginPath();c.moveTo(x1,y1);c.quadraticCurveTo((x1+x2)/2,y1-30,x2+Math.sin(t)*3,y2);c.stroke()}
      const cl=[[-.16,.27,70],[-.06,.18,80],[.06,.17,85],[.18,.25,75],[.1,.36,60],[-.12,.38,55],[0,.29,70],[.24,.34,50]];
      for(const [dx,dy,r] of cl){const x=tx+w*dx+Math.sin(t*.9+dx*9)*6*(1+this.gust*3),y=h*dy;for(let k=0;k<3;k++){c.fillStyle=["#ffc9dc","#ffb3cd","#ffe0ea"][k];c.beginPath();c.arc(x+(k-1)*r*.35,y+(k%2)*r*.2,r*(.85-k*.12),0,7);c.fill()}}
      // petals: more come loose in a gust and stream across
      const emit=(this.gust>.2?40:4)*dt*area(w,h);for(let i=0;i<emit;i++)if(this.p.length<220)this.p.push(this.np(w,h,false));
      this.p=this.p.filter(p=>p.x<w+20&&p.y<h+20);
      for(const p of this.p){p.x+=(p.vx+this.gust*140+Math.sin(t*1.7+p.ph)*20)*dt;p.y+=(p.vy+Math.cos(t*1.3+p.ph)*10)*dt;p.r+=p.vr*dt*(1+this.gust*2);petal(c,p.x,p.y,p.s,p.r,"#ffb8d0")}
      if(this.p.length<40)for(let i=0;i<5;i++)this.p.push(this.np(w,h,false));}},
  resort:{init(w,h){const u=Math.max(.7,Math.min(1.5,h/760));this.u=u;
      this.sw=[{x:.34,y:.63,k:"ring",c:"#ff6b6b",ph:0},{x:.47,y:.67,k:"swim",ph:1.3},{x:.62,y:.64,k:"ring",c:"#ffd23f",ph:2.2},{x:.73,y:.69,k:"swim",ph:3.1},{x:.85,y:.65,k:"wave",ph:4}];
      this.plane={x:-200,t:0};this.jumpers=[];this.pg={x:w*.68,y:h*.2}},
    // a small person: head, hair, body, arms and legs in a pose
    man(c,x,y,s,o){const sk=o.skin||"#f2c9a0",L=(x1,y1,x2,y2,col,lw)=>{c.strokeStyle=col;c.lineWidth=lw;c.lineCap="round";c.beginPath();c.moveTo(x+x1*s,y+y1*s);c.lineTo(x+x2*s,y+y2*s);c.stroke()};
      const a=o.arm||0,g=o.leg||0;
      if(o.pose==="free"){   // belly to earth: arms and legs spread
        L(-2,0,-9,-7+a*3,sk,2.4*s);L(2,0,9,-7-a*3,sk,2.4*s);L(-2,6,-7,14+g*2,o.pants,2.8*s);L(2,6,7,14-g*2,o.pants,2.8*s);
        c.fillStyle=o.shirt;c.beginPath();c.ellipse(x,y+3*s,4.2*s,5.5*s,0,0,7);c.fill();c.fillStyle="#333";c.fillRect(x-2.5*s,y+.5*s,5*s,5*s);
      }else if(o.pose==="hang"){   // under a canopy, hands on the risers, legs dangling
        L(-2,0,-5,-9,sk,2.2*s);L(2,0,5,-9,sk,2.2*s);L(-1.5,7,-3+g,15,o.pants,2.8*s);L(1.5,7,3+g,15,o.pants,2.8*s);
        c.fillStyle=o.shirt;c.beginPath();c.ellipse(x,y+3.5*s,3.8*s,5*s,0,0,7);c.fill();
      }else if(o.pose==="stand"){
        L(-2.5,1,-7,5-a*6,sk,2.2*s);L(2.5,1,7,5+a*6-(o.up?12:0),sk,2.2*s);if(!o.wet){L(-1.5,8,-2.5,17,sk,2.6*s);L(1.5,8,2.5,17,sk,2.6*s)}
        c.fillStyle=o.shirt;c.beginPath();if(o.wet)c.ellipse(x,y+3*s,3.8*s,4*s,0,Math.PI,0);else c.ellipse(x,y+4*s,3.8*s,5*s,0,0,7);c.fill();if(!o.wet){c.fillStyle=o.pants;c.fillRect(x-3.6*s,y+6.5*s,7.2*s,4*s)}
      }
      c.fillStyle=sk;c.beginPath();c.arc(x,y-5*s,3.6*s,0,7);c.fill();c.fillStyle=o.hair||"#3a2a1c";c.beginPath();c.arc(x,y-6*s,3.7*s,Math.PI,0);c.fill();
      if(o.long){c.fillRect(x-3.7*s,y-6*s,1.6*s,6*s);c.fillRect(x+2.1*s,y-6*s,1.6*s,6*s)}},
    draw(c,t,dt,w,h){const u=this.u,M=this.man;
      if(this.BG)this.bg(c,t,w,h);else{c.fillStyle=skyGrad(c,h,[[0,"#41b8ff"],[.45,"#bfeaff"],[.46,"#38d6d0"],[.62,"#1fb5c4"],[.7,"#7de6d9"],[.74,"#f7e7c1"],[1,"#f2d9a3"]]);c.fillRect(0,0,w,h);
      c.fillStyle="rgba(255,255,255,.85)";for(let i=0;i<3;i++){const x=((t*6+i*w/2.5)%(w+260))-130,y=h*(.1+i*.08);c.beginPath();c.ellipse(x,y,80,20,0,0,7);c.ellipse(x+40,y-10,50,18,0,0,7);c.fill()}}
      // far island and a sailboat on the horizon
      c.fillStyle="#3f9d7a";c.beginPath();c.ellipse(w*.16,h*.46,w*.09,h*.035,0,Math.PI,0);c.fill();
      const sbx=w*.8+Math.sin(t*.05)*w*.05;c.fillStyle="#fff";c.beginPath();c.moveTo(sbx,h*.455);c.lineTo(sbx,h*.42);c.lineTo(sbx+14*u,h*.455);c.fill();c.fillStyle="#b5533c";c.fillRect(sbx-8*u,h*.455,24*u,3*u);
      // the jump plane: every lap three skydivers leave it one after another, fall spread out, then open their canopies
      const P=this.plane;P.x+=90*u*dt;if(P.x>w+220){P.x=-220;P.t=0}const py=h*.11;
      const cols=[["#ff5a5a","#fff"],["#ffd23f","#2f6fd6"],["#7be08f","#ff7ad9"]];
      if(P.x>w*.22+P.t*70*u&&P.t<3){const k=cols[P.t];this.jumpers.push({x:P.x-10*u,y:py+8*u,vy:20,open:0,c:k[0],c2:k[1],ph:P.t*2,suit:["#e23b3b","#2f6fd6","#7a3fd6"][P.t]});P.t++}
      c.save();c.translate(P.x,py);c.scale(u,u);c.fillStyle="#fff";c.beginPath();c.ellipse(0,0,34,8,0,0,7);c.fill();c.fillStyle="#e24a4a";c.beginPath();c.moveTo(-34,0);c.lineTo(-44,-14);c.lineTo(-30,-4);c.fill();c.fillRect(-8,-3,16,3);c.fillStyle="#e24a4a";c.fillRect(-14,-9,30,4);c.fillStyle="#9cd0ff";c.fillRect(14,-5,10,4);c.fillStyle="#222";c.fillRect(-6,6,5,7);
      c.strokeStyle="rgba(80,80,80,.5)";c.lineWidth=2;c.beginPath();c.ellipse(36,0,2,10*Math.abs(Math.sin(t*40)),0,0,7);c.stroke();c.restore();
      this.jumpers=this.jumpers.filter(j=>j.y<h*.6);
      for(const j of this.jumpers){const s=1.5*u;j.open=Math.min(1,j.open+(j.y>py+h*.13?dt*1.2:0));j.vy=j.open>0?Math.max(22*u,j.vy-dt*160*u):Math.min(150*u,j.vy+dt*110*u);j.y+=j.vy*dt;j.x+=(j.open?10+Math.sin(t+j.ph)*14:38)*u*dt;
        if(j.open>0){const o=j.open,cw=30*s*o,cy=j.y-34*s*o;   // a ram-air canopy with cells
          c.strokeStyle="rgba(40,40,40,.45)";c.lineWidth=.8;for(const k of [-1,-.5,0,.5,1]){c.beginPath();c.moveTo(j.x+k*cw*.9,cy+3*s);c.lineTo(j.x+(k<0?-2:2)*s,j.y-9*s);c.stroke()}
          c.fillStyle=j.c;c.beginPath();c.moveTo(j.x-cw,cy+4*s);c.quadraticCurveTo(j.x,cy-10*s*o,j.x+cw,cy+4*s);c.quadraticCurveTo(j.x,cy-2*s,j.x-cw,cy+4*s);c.fill();
          c.fillStyle=j.c2;for(const k of [-.6,-.2,.2,.6]){c.beginPath();c.ellipse(j.x+k*cw,cy-1.5*s*o,cw*.09,3.2*s*o,k*.3,0,7);c.fill()}
          M(c,j.x,j.y,s,{pose:"hang",shirt:j.suit,pants:"#2b3442",leg:Math.sin(t*2+j.ph)*1.5});
        }else{c.save();c.translate(j.x,j.y);c.rotate(Math.sin(t*3+j.ph)*.25);M(c,0,0,s,{pose:"free",shirt:j.suit,pants:"#2b3442",arm:Math.sin(t*6+j.ph)*.4,leg:Math.sin(t*5+j.ph)});c.restore()}}
      // a paraglider circling slowly, the pilot sitting in the harness
      const G=this.pg,gx=G.x+Math.sin(t*.12)*w*.2,gy=G.y+Math.sin(t*.25)*22,tilt=Math.cos(t*.12)*.18,gs=1.5*u;c.save();c.translate(gx,gy);c.rotate(tilt);
      c.strokeStyle="rgba(40,40,40,.4)";c.lineWidth=.8;for(const k of [-1,-.5,0,.5,1]){c.beginPath();c.moveTo(k*40*gs,0);c.lineTo(k*3*gs,34*gs);c.stroke()}
      c.fillStyle="#ff8a2c";c.beginPath();c.moveTo(-44*gs,2*gs);c.quadraticCurveTo(0,-20*gs,44*gs,2*gs);c.quadraticCurveTo(0,-8*gs,-44*gs,2*gs);c.fill();c.fillStyle="#2f6fd6";for(const k of [-.66,-.33,0,.33,.66]){c.beginPath();c.ellipse(k*40*gs,-6*gs+Math.abs(k)*6*gs,2.6*gs,4.5*gs,k*.5,0,7);c.fill()}
      this.man(c,0,42*gs,gs,{pose:"hang",shirt:"#1f9e7a",pants:"#333",leg:3});c.restore();
      // lagoon shine and the shoreline
      for(let i=0;i<10;i++){const y=h*(.48+i*.025);c.strokeStyle=`rgba(255,255,255,${.25-i*.02})`;c.lineWidth=1.2;c.beginPath();for(let x=0;x<=w;x+=18)c.lineTo(x,y+Math.sin(x/50+t*1.2+i)*1.6);c.stroke()}
      // people in the water: tube riders waving, swimmers doing the crawl, one just splashing about
      for(const s of this.sw){const x=w*s.x+Math.sin(t*.3+s.ph)*18*u,y=h*s.y+Math.sin(t*1.5+s.ph)*2.5*u,z=1.7*u;
        c.strokeStyle="rgba(255,255,255,.7)";c.lineWidth=1.2;c.beginPath();c.ellipse(x,y+7*z,15*z,3.2*z,0,0,7);c.stroke();
        if(s.k==="ring"){c.fillStyle=s.c;c.beginPath();c.ellipse(x,y+5*z,12*z,5*z,0,0,7);c.fill();c.fillStyle="#fff";for(const a of [-.9,0,.9]){c.beginPath();c.ellipse(x+Math.sin(a)*9*z,y+5*z-Math.cos(a)*1*z,2*z,4.4*z,a,0,7);c.fill()}
          M(c,x,y+2*z,z,{pose:"stand",wet:1,shirt:"#ffb3c7",pants:s.c,arm:.2+Math.sin(t*5+s.ph)*.5,up:1,long:s.ph>1,hair:s.ph>1?"#6b3b1f":"#2a1c12"});c.fillStyle=s.c;c.beginPath();c.ellipse(x,y+8*z,12.5*z,4*z,0,0,Math.PI);c.fill()}
        else if(s.k==="swim"){const st=Math.sin(t*4+s.ph);c.strokeStyle="#f2c9a0";c.lineWidth=2.4*z;c.lineCap="round";c.beginPath();c.moveTo(x+2*z,y+4*z);c.quadraticCurveTo(x+9*z,y-8*z*Math.max(0,st),x+15*z,y+4*z);c.stroke();
          c.fillStyle="#f2c9a0";c.beginPath();c.arc(x,y+1*z,3.6*z,0,7);c.fill();c.fillStyle="#2a1c12";c.beginPath();c.arc(x,y,3.7*z,Math.PI,0);c.fill();c.fillStyle="#38b6d6";c.fillRect(x-3*z,y-.5*z,6*z,1.6*z);
          c.fillStyle="rgba(255,255,255,.85)";for(let k=0;k<3;k++){c.beginPath();c.arc(x-9*z-k*4*z,y+5*z-Math.abs(Math.sin(t*8+k))*3*z,1.3*z,0,7);c.fill()}}
        else{M(c,x,y+3*z,z,{pose:"stand",wet:1,shirt:"#7bd3ff",pants:"#1f6fd6",arm:Math.sin(t*6)*.8,up:1});c.fillStyle="rgba(255,255,255,.85)";for(let k=0;k<5;k++){const a=k*1.3+t*5;c.beginPath();c.arc(x+Math.cos(a)*11*z,y+6*z-Math.abs(Math.sin(a*1.7))*7*z,1.4*z,0,7);c.fill()}}}
      c.strokeStyle="rgba(255,255,255,.85)";c.lineWidth=3;c.beginPath();for(let x=0;x<=w;x+=12)c.lineTo(x,h*.735+Math.sin(x/40+t*1.6)*3);c.stroke();
      // on the sand: two kids tossing a beach ball, a sandcastle, someone resting under a parasol
      const k1=w*.5,k2=w*.6,ky=h*.83,ks=2*u,ph=(t*.55)%2,f=ph<1?ph:2-ph,bx=k1+(k2-k1)*f,by=ky-14*ks-Math.sin(f*Math.PI)*46*u;
      M(c,k1,ky,ks,{pose:"stand",shirt:"#ffd23f",pants:"#e2573f",up:f<.25,arm:.3,hair:"#3a2a1c"});M(c,k2,ky,ks,{pose:"stand",shirt:"#7be08f",pants:"#2f6fd6",up:f>.75,arm:-.3,long:1,hair:"#6b3b1f"});
      c.fillStyle="#fff";c.beginPath();c.arc(bx,by,7*u,0,7);c.fill();for(const [a,col] of [[0,"#ff4d4d"],[2.1,"#3c8cff"],[4.2,"#ffd23f"]]){c.fillStyle=col;c.beginPath();c.moveTo(bx,by);c.arc(bx,by,7*u,a+t*3,a+t*3+1);c.fill()}
      const cx=w*.72,cy=h*.9;c.fillStyle="#e6c88a";c.fillRect(cx-22*u,cy-16*u,44*u,16*u);c.fillRect(cx-9*u,cy-30*u,18*u,14*u);for(const k of [-22,-10,2,14])c.fillRect(cx+k*u,cy-21*u,7*u,6*u);c.fillStyle="#e23b3b";c.beginPath();c.moveTo(cx,cy-30*u);c.lineTo(cx,cy-44*u);c.lineTo(cx+10*u,cy-39*u);c.lineTo(cx,cy-35*u);c.fill();c.fillStyle="#8a6a3a";c.fillRect(cx-3*u,cy-8*u,6*u,8*u);
      const px=w*.3,pyy=h*.9;c.fillStyle="#3aa0e8";c.fillRect(px-46*u,pyy-4*u,92*u,10*u);c.fillStyle="#fff";for(const k of [-30,-10,10,30])c.fillRect(px+k*u,pyy-4*u,8*u,10*u);
      c.save();c.translate(px-8*u,pyy-6*u);c.rotate(-Math.PI/2);M(c,0,0,2*u,{pose:"stand",shirt:"#ff8fb0",pants:"#7a3fd6",arm:.1,long:1,hair:"#2a1c12"});c.restore();
      c.strokeStyle="#8a5a3c";c.lineWidth=4*u;c.beginPath();c.moveTo(px+30*u,pyy+4*u);c.lineTo(px+22*u,pyy-76*u);c.stroke();c.fillStyle="#e85d75";c.beginPath();c.moveTo(px-34*u,pyy-64*u);c.quadraticCurveTo(px+22*u,pyy-118*u,px+78*u,pyy-64*u);c.fill();c.fillStyle="#fff";for(const k of [-18,22,62]){c.beginPath();c.moveTo(px+k*u-10*u,pyy-64*u);c.quadraticCurveTo(px+22*u,pyy-112*u,px+k*u+10*u,pyy-64*u);c.quadraticCurveTo(px+22*u,pyy-100*u,px+k*u-10*u,pyy-64*u);c.fill()}
      const palm=(x,y,s,lean)=>{c.strokeStyle="#7a5232";c.lineWidth=7*s;c.lineCap="round";c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+lean*40*s,y-90*s,x+lean*70*s,y-170*s);c.stroke();const tx=x+lean*70*s,ty=y-170*s;
        for(let k=0;k<7;k++){const a=-Math.PI/2+(k-3)*.5+Math.sin(t*1.1+k)*.06;c.strokeStyle=k%2?"#2f9e4a":"#3dbb5a";c.lineWidth=6*s;c.beginPath();c.moveTo(tx,ty);c.quadraticCurveTo(tx+Math.cos(a)*50*s,ty+Math.sin(a)*50*s-20*s,tx+Math.cos(a)*95*s,ty+Math.sin(a)*60*s+35*s);c.stroke()}
        c.fillStyle="#6b4a2a";c.beginPath();c.arc(tx+4,ty+6,5*s,0,7);c.arc(tx-5,ty+8,5*s,0,7);c.fill()};
      palm(w*.06,h*.98,1.1*u,.6);palm(w*.93,h*.99,u,-.7);palm(w*.86,h*.96,.75*u,-.3)}}};
/* ---------- detailed scenes (second pass) ----------
   Everything that never moves is painted once into an off-screen layer when the scene starts (or the window
   changes size); each frame then draws that layer and only the moving things on top. */
function stLayer(w,h,fn){const d=ST.dpr||1,cv=document.createElement("canvas");cv.width=Math.max(1,Math.round(w*d));cv.height=Math.max(1,Math.round(h*d));const x=cv.getContext("2d");x.setTransform(d,0,0,d,0,0);try{fn(x)}catch(e){}return cv}
function stRand(seed){let s=seed>>>0;return(a,b)=>{s=(s*1664525+1013904223)>>>0;const v=s/4294967296;return a===undefined?v:a+v*(b-a)}}
const uOf=h=>Math.max(.55,Math.min(1.5,h/760));
function rrect(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function stBranch(c,R,x,y,a,len,wd,dep,tips,bend){
  const x2=x+Math.cos(a)*len,y2=y+Math.sin(a)*len,mx=(x+x2)/2+Math.cos(a+1.57)*len*bend,my=(y+y2)/2+Math.sin(a+1.57)*len*bend;
  c.lineWidth=wd;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(mx,my,x2,y2);c.stroke();
  if(dep<=0||len<5){tips.push([x2,y2,dep]);return}
  if(dep<=2)tips.push([mx,my,dep]);
  const n=dep>3?2:2+(R()<.5?1:0);for(let i=0;i<n;i++)stBranch(c,R,x2,y2,a+R(-.7,.7)+(i-(n-1)/2)*.4,len*R(.62,.8),Math.max(1,wd*.66),dep-1,tips,R(-.25,.25));
}
const MLF=[[0,-1],[.13,-.6],[.36,-.74],[.3,-.4],[.66,-.52],[.52,-.2],[.96,-.1],[.62,.1],[.74,.34],[.4,.28],[.3,.56],[.08,.36]];
function mleaf(c,x,y,s,rot,col,flip){
  c.save();c.translate(x,y);c.rotate(rot);c.scale(s*(flip===undefined?1:flip)||.001,s);c.fillStyle=col;c.beginPath();c.moveTo(0,-1);for(const p of MLF)c.lineTo(p[0],p[1]);
  c.lineTo(.04,.4);c.lineTo(.04,.95);c.lineTo(-.04,.95);c.lineTo(-.04,.4);for(let i=MLF.length-1;i>=0;i--)c.lineTo(-MLF[i][0],MLF[i][1]);c.closePath();c.fill();
  if(s>5){c.strokeStyle="rgba(90,30,0,.38)";c.lineWidth=.06;c.beginPath();c.moveTo(0,.4);c.lineTo(0,-.8);c.moveTo(0,.3);c.lineTo(.7,-.12);c.moveTo(0,.3);c.lineTo(-.7,-.12);c.moveTo(0,.1);c.lineTo(.45,-.45);c.moveTo(0,.1);c.lineTo(-.45,-.45);c.stroke()}
  c.restore();
}
function gleaf(c,x,y,s,rot,col,flip){
  c.save();c.translate(x,y);c.rotate(rot);c.scale(s*(flip===undefined?1:flip)||.001,s);c.fillStyle=col;c.beginPath();c.moveTo(0,.9);c.quadraticCurveTo(-.95,.1,-.8,-.5);c.quadraticCurveTo(-.4,-.9,-.06,-.55);c.lineTo(0,-.25);c.lineTo(.06,-.55);
  c.quadraticCurveTo(.4,-.9,.8,-.5);c.quadraticCurveTo(.95,.1,0,.9);c.fill();c.restore();
}
// a cherry petal: a soft heart with a small notch at the tip
function spetal(c,x,y,s,rot,col,flip){
  c.save();c.translate(x,y);c.rotate(rot);c.scale(s*(flip===undefined?1:flip)||.001,s);c.fillStyle=col;c.beginPath();c.moveTo(0,1);c.bezierCurveTo(-1.1,.3,-.8,-.9,-.15,-.75);c.lineTo(0,-.5);c.lineTo(.15,-.75);c.bezierCurveTo(.8,-.9,1.1,.3,0,1);c.fill();c.restore();
}
// a four-legged animal seen from the side (deer, reindeer, fox): legs swing with the gait
function quad(c,x,y,s,dir,ph,o){
  c.save();c.translate(x,y);c.scale(dir*s,s);c.lineCap="round";c.lineJoin="round";
  const g=o.gait||.5,sw=Math.sin(ph)*g,sw2=Math.sin(ph+Math.PI)*g,leg=(lx,a)=>{c.beginPath();c.moveTo(lx,-12);const kx=lx+Math.sin(a)*7,ky=-12+Math.cos(a)*7;c.lineTo(kx,ky);c.lineTo(kx+Math.sin(a*.4-.15)*7,ky+Math.cos(a*.4)*7);c.stroke()};
  c.strokeStyle=o.dark;c.lineWidth=2.6;leg(-9,sw2);leg(8,sw);
  c.fillStyle=o.col;c.beginPath();c.ellipse(0,-17,14,6.5,0,0,7);c.fill();
  if(o.tail==="fox"){c.beginPath();c.moveTo(-12,-18);c.quadraticCurveTo(-26,-26,-30,-14);c.quadraticCurveTo(-22,-12,-12,-15);c.fill();c.fillStyle="#fff";c.beginPath();c.ellipse(-28,-16,3.4,3,0,0,7);c.fill()}
  else{c.fillStyle="#fff";c.beginPath();c.ellipse(-14,-19,2.6,3,0,0,7);c.fill()}
  c.strokeStyle=o.col;c.lineWidth=5.5;c.beginPath();c.moveTo(11,-19);c.lineTo(17,-28);c.stroke();
  c.fillStyle=o.col;c.beginPath();c.ellipse(20,-30,5.6,3.8,-.25,0,7);c.fill();
  c.beginPath();c.moveTo(16,-33);c.lineTo(14,-39);c.lineTo(19,-34);c.fill();
  if(o.antler){c.strokeStyle=o.antler;c.lineWidth=1.4;c.beginPath();c.moveTo(17,-33);c.lineTo(15,-44);c.moveTo(16,-39);c.lineTo(11,-43);c.moveTo(15.5,-42);c.lineTo(19,-47);c.moveTo(18,-33);c.lineTo(21,-43);c.moveTo(20,-39);c.lineTo(24,-42);c.stroke()}
  c.fillStyle="#1a1210";c.beginPath();c.arc(21.5,-31,.9,0,7);c.fill();
  if(o.nose){const gr=c.createRadialGradient(25.5,-29.5,0,25.5,-29.5,9);gr.addColorStop(0,"rgba(255,80,60,.9)");gr.addColorStop(1,"rgba(255,80,60,0)");c.fillStyle=gr;c.fillRect(16,-39,19,19);c.fillStyle="#ff3b2e";c.beginPath();c.arc(25.5,-29.5,1.9,0,7);c.fill()}
  else{c.fillStyle="#1a1210";c.beginPath();c.arc(25.3,-29.6,1,0,7);c.fill()}
  c.strokeStyle=o.col;c.lineWidth=2.8;leg(-7,sw);leg(10,sw2);
  c.restore();
}
/* ===== 할로윈 밤: haunted house, graveyard, odd pumpkins, a skeleton, ghosts, a scarecrow, a witch on a broom ===== */
SCENES.halloween={
  init(w,h){
    const u=this.u=uOf(h),R=stRand(31);
    this.b=many(7,()=>({x:rr(0,w),y:rr(h*.08,h*.45),v:rr(40,90),ph:rr(0,6),s:rr(.6,1.2)}));this.f=many(5,()=>({x:rr(0,w),v:rr(8,18),y:rr(h*.72,h*.94)}));
    this.gh=many(w<700?2:3,i=>({x:w*(.3+i*.22)+rr(-30,30),y:h*(.5+((i*37)%20)/100),ph:rr(0,6),s:rr(.8,1.15)}));
    // pumpkins: every one a different shape and face
    const pn=Math.max(4,Math.round(w/(210*u)));this.pk=many(pn,i=>({x:w*(i+.5)/pn+R(-30,30)*u,y:h*(.9+R(0,.06)),rx:R(17,34)*u,ry:R(14,27)*u,tilt:R(-.18,.18),face:i%5,hue:R(18,34),ph:R(0,6),tall:R()<.3}));
    for(const p of this.pk)if(p.tall){const k=p.rx;p.rx=p.ry*.82;p.ry=k*.95}
    this.sk={x:w*(w<700?.8:.63),y:h*.9};this.mx=w*.74;this.my=h*.22;this.mr=Math.min(86*u,w*.13);this.win=[];
    this.L=stLayer(w,h,c=>{
      c.fillStyle=skyGrad(c,h,[[0,"#120822"],[.45,"#34134a"],[.8,"#5a2240"],[1,"#3a1630"]]);c.fillRect(0,0,w,h);
      for(let i=0;i<70;i++){c.fillStyle=`rgba(255,240,220,${R(.2,.8)})`;c.fillRect(R(0,w),R(0,h*.55),R(.8,1.8),R(.8,1.8))}
      const mx=this.mx,my=this.my,mr=this.mr;let g=c.createRadialGradient(mx,my,mr*.6,mx,my,mr*2.6);g.addColorStop(0,"rgba(255,220,150,.38)");g.addColorStop(1,"rgba(255,220,150,0)");c.fillStyle=g;c.fillRect(mx-mr*2.6,my-mr*2.6,mr*5.2,mr*5.2);
      g=c.createRadialGradient(mx-mr*.3,my-mr*.3,mr*.1,mx,my,mr);g.addColorStop(0,"#fff3cf");g.addColorStop(1,"#f1cf86");c.fillStyle=g;c.beginPath();c.arc(mx,my,mr,0,7);c.fill();
      c.fillStyle="rgba(190,150,90,.35)";for(const [dx,dy,r] of [[-.3,-.2,.2],[.25,.1,.26],[-.1,.4,.14],[.4,-.4,.1],[-.5,.25,.09]]){c.beginPath();c.arc(mx+dx*mr,my+dy*mr,r*mr,0,7);c.fill()}
      for(let i=0;i<5;i++)stCloud(c,R(0,w),R(h*.08,h*.42),R(60,130)*u,R,i%2?"120,96,160":"92,70,130","18,8,32");
      // far hill with the haunted house
      {const mg=c.createLinearGradient(0,h*.5,0,h*.72);mg.addColorStop(0,"rgba(150,110,190,0)");mg.addColorStop(1,"rgba(150,110,190,.3)");c.fillStyle=mg;c.fillRect(0,h*.5,w,h*.22)}stHill(c,w,h,h*.7,22,240,"#342050","#140a20",.8);
      {const s=u*Math.min(1,w/900+.35),x=w*.24,y=h*.7;c.fillStyle="#0f0618";c.fillRect(x-60*s,y-90*s,120*s,96*s);c.fillRect(x-86*s,y-64*s,30*s,70*s);c.fillRect(x+52*s,y-120*s,34*s,126*s);
        c.beginPath();c.moveTo(x-70*s,y-90*s);c.lineTo(x,y-140*s);c.lineTo(x+70*s,y-90*s);c.fill();c.beginPath();c.moveTo(x-92*s,y-64*s);c.lineTo(x-71*s,y-104*s);c.lineTo(x-50*s,y-64*s);c.fill();c.beginPath();c.moveTo(x+46*s,y-120*s);c.lineTo(x+69*s,y-176*s);c.lineTo(x+92*s,y-120*s);c.fill();
        c.fillRect(x+20*s,y-150*s,10*s,30*s);c.strokeStyle="#0f0618";c.lineWidth=2*s;c.beginPath();c.moveTo(x+69*s,y-176*s);c.lineTo(x+69*s,y-192*s);c.stroke();c.beginPath();c.moveTo(x+69*s,y-190*s);c.lineTo(x+80*s,y-186*s);c.lineTo(x+69*s,y-182*s);c.fill();
        this.win=[[x-36*s,y-70*s],[x+8*s,y-70*s],[x-36*s,y-36*s],[x+62*s,y-100*s],[x-76*s,y-44*s],[x-6*s,y-112*s]].map(([a,b],i)=>({x:a,y:b,w:(i===5?12:14)*s,h:(i===5?12:20)*s,ph:i*1.9}));
        c.fillStyle="#1a0c22";c.fillRect(x-8*s,y-26*s,18*s,32*s)}
      // crooked fence along the hill
      c.strokeStyle="#0d0614";c.lineCap="round";for(let x=w*.42;x<w*1.02;x+=22*u){const y=h*.7+Math.sin(x/240+.8)*22+Math.sin(x/88.8+1.6)*6.6,l=R(-.12,.12);c.lineWidth=4*u;c.beginPath();c.moveTo(x,y+12*u);c.lineTo(x+l*30*u,y-22*u-R(0,8)*u);c.stroke()}
      // a dead tree
      c.strokeStyle="#0d0614";c.lineCap="round";stBranch(c,stRand(5),w*.07,h*.86,-1.52,h*.2,13*u,5,[],.12);
      // graveyard ground
      stHill(c,w,h,h*.8,14,170,"#2a183c","#0e0616",1);{const ml=c.createRadialGradient(w*.74,h*.8,10,w*.74,h*.8,w*.45);ml.addColorStop(0,"rgba(255,220,160,.12)");ml.addColorStop(1,"rgba(255,220,160,0)");c.fillStyle=ml;c.fillRect(0,h*.74,w,h*.26)}
      const tn=Math.max(3,Math.round(w/(250*u)));for(let i=0;i<tn;i++){const x=w*(.14+.8*i/tn)+R(-20,20)*u,y=h*.83+R(0,12)*u,s=R(.8,1.25)*u,tilt=R(-.14,.14);c.save();c.translate(x,y);c.rotate(tilt);
        if(i%3===2){c.fillStyle="#463a52";c.fillRect(-5*s,-52*s,10*s,56*s);c.fillRect(-18*s,-40*s,36*s,9*s)}
        else{const tg=c.createLinearGradient(-18*s,0,18*s,0);tg.addColorStop(0,"#5a4d68");tg.addColorStop(1,"#352b42");c.fillStyle=tg;c.beginPath();c.moveTo(-18*s,4*s);c.lineTo(-18*s,-30*s);c.arc(0,-30*s,18*s,Math.PI,0);c.lineTo(18*s,4*s);c.fill();
          c.fillStyle="rgba(20,10,30,.7)";c.font=`bold ${11*s}px serif`;c.textAlign="center";c.fillText("RIP",0,-24*s);c.strokeStyle="rgba(20,10,30,.6)";c.lineWidth=1;c.beginPath();c.moveTo(-9*s,-14*s);c.lineTo(9*s,-14*s);c.moveTo(-7*s,-8*s);c.lineTo(7*s,-8*s);c.moveTo(6*s,-44*s);c.lineTo(2*s,-36*s);c.lineTo(8*s,-30*s);c.stroke()}
        c.restore()}
      // the scarecrow
      {const s=u*1.05,x=w*(w<700?.2:.36),y=h*.9;c.strokeStyle="#3a2414";c.lineWidth=5*s;c.lineCap="round";c.beginPath();c.moveTo(x,y+6*s);c.lineTo(x,y-104*s);c.moveTo(x-46*s,y-78*s);c.lineTo(x+46*s,y-74*s);c.stroke();
        c.fillStyle="#6b3a1c";c.beginPath();c.moveTo(x-22*s,y-84*s);c.lineTo(x+22*s,y-82*s);c.lineTo(x+18*s,y-30*s);c.lineTo(x-18*s,y-30*s);c.fill();c.fillStyle="#8a4a22";c.fillRect(x-44*s,y-84*s,24*s,11*s);c.fillRect(x+20*s,y-82*s,24*s,11*s);
        c.fillStyle="#b34a1e";c.fillRect(x-8*s,y-70*s,7*s,7*s);c.fillStyle="#3f5a2a";c.fillRect(x+3*s,y-52*s,8*s,8*s);
        c.strokeStyle="#e0b54a";c.lineWidth=1.6*s;for(let k=0;k<6;k++){c.beginPath();c.moveTo(x-46*s,y-78*s);c.lineTo(x-56*s-R(0,4)*s,y-86*s+k*4*s);c.moveTo(x+46*s,y-74*s);c.lineTo(x+56*s+R(0,4)*s,y-82*s+k*4*s);c.moveTo(x-14*s+k*5.6*s,y-30*s);c.lineTo(x-16*s+k*6*s,y-18*s);c.stroke()}
        c.fillStyle="#d9b77a";c.beginPath();c.arc(x,y-104*s,15*s,0,7);c.fill();c.fillStyle="#1a0c12";c.beginPath();c.moveTo(x-9*s,y-108*s);c.lineTo(x-3*s,y-108*s);c.lineTo(x-6*s,y-102*s);c.fill();c.beginPath();c.moveTo(x+3*s,y-108*s);c.lineTo(x+9*s,y-108*s);c.lineTo(x+6*s,y-102*s);c.fill();
        c.strokeStyle="#1a0c12";c.lineWidth=1.4*s;c.beginPath();c.moveTo(x-8*s,y-96*s);c.quadraticCurveTo(x,y-90*s,x+8*s,y-96*s);for(let k=-2;k<=2;k++){c.moveTo(x+k*3.4*s,y-95*s);c.lineTo(x+k*3.4*s,y-91*s)}c.stroke();
        c.fillStyle="#2a1a10";c.beginPath();c.ellipse(x,y-116*s,24*s,4.5*s,-.06,0,7);c.fill();c.beginPath();c.moveTo(x-13*s,y-117*s);c.lineTo(x+4*s,y-150*s);c.lineTo(x+14*s,y-116*s);c.fill();
        c.fillStyle="#08040c";c.beginPath();c.ellipse(x+34*s,y-84*s,9*s,5.5*s,-.2,0,7);c.fill();c.beginPath();c.arc(x+42*s,y-90*s,4*s,0,7);c.fill();c.beginPath();c.moveTo(x+45*s,y-91*s);c.lineTo(x+52*s,y-89*s);c.lineTo(x+45*s,y-88*s);c.fill();c.beginPath();c.moveTo(x+26*s,y-84*s);c.lineTo(x+16*s,y-80*s);c.lineTo(x+27*s,y-80*s);c.fill()}
      // front ground and the pumpkins' bodies
      stHill(c,w,h,h*.9,8,130,"#1c1028","#07030c",3);
      for(const p of this.pk){c.save();c.translate(p.x,p.y);c.rotate(p.tilt);c.fillStyle="rgba(0,0,0,.4)";c.beginPath();c.ellipse(0,p.ry*.95,p.rx*1.1,p.ry*.2,0,0,7);c.fill();
        for(const k of [-2,2,-1,1,0]){const a=Math.abs(k),pg=c.createRadialGradient(k*p.rx*.34,-p.ry*.3,1,k*p.rx*.34,0,p.ry*1.1);pg.addColorStop(0,`hsl(${p.hue+4},95%,${58-a*7}%)`);pg.addColorStop(1,`hsl(${p.hue-6},90%,${36-a*6}%)`);c.fillStyle=pg;c.beginPath();c.ellipse(k*p.rx*.36,a*p.ry*.03,p.rx*(.46-a*.07),p.ry*(1-a*.09),0,0,7);c.fill()}
        c.strokeStyle="#3d5a1e";c.lineWidth=Math.max(3,p.rx*.2);c.lineCap="round";c.beginPath();c.moveTo(0,-p.ry*.92);c.quadraticCurveTo(p.rx*.1,-p.ry*1.3,p.rx*.34*(p.face%2?1:-1),-p.ry*1.34);c.stroke();
        if(p.face%2){c.strokeStyle="#4f7a2a";c.lineWidth=1.6*u;c.beginPath();c.moveTo(0,-p.ry*.95);c.bezierCurveTo(-p.rx*.6,-p.ry*1.4,-p.rx*.9,-p.ry*.7,-p.rx*.6,-p.ry*1.05);c.stroke()}c.restore()}
    });
  },
  draw(c,t,dt,w,h){
    const u=this.u;c.drawImage(this.L,0,0,w,h);
    // windows of the house flicker
    for(const k of this.win){const a=.55+.35*Math.sin(t*(2.3+k.ph*.3)+k.ph)*(Math.sin(t*.7+k.ph)>-.6?1:.2);c.fillStyle=`rgba(255,196,84,${Math.max(.12,a)})`;c.fillRect(k.x,k.y,k.w,k.h);c.strokeStyle="#0f0618";c.lineWidth=1.4;c.beginPath();c.moveTo(k.x+k.w/2,k.y);c.lineTo(k.x+k.w/2,k.y+k.h);c.moveTo(k.x,k.y+k.h/2);c.lineTo(k.x+k.w,k.y+k.h/2);c.stroke()}
    // the witch crosses the moon
    {const per=19,p=(t%per)/per,x=-160*u+p*(w+320*u),y=this.my+Math.sin(p*Math.PI*2)*this.mr*.5+Math.sin(t*2)*6*u,s=u*1.15,fl=Math.sin(t*9);c.save();c.translate(x,y);c.rotate(-.08+Math.sin(t*1.3)*.05);c.fillStyle="#0a0410";c.strokeStyle="#0a0410";c.lineCap="round";
      c.lineWidth=3*s;c.beginPath();c.moveTo(-58*s,6*s);c.lineTo(46*s,-2*s);c.stroke();c.beginPath();c.moveTo(-58*s,6*s);c.lineTo(-88*s,-2*s+fl*2*s);c.lineTo(-90*s,8*s);c.lineTo(-86*s,16*s-fl*2*s);c.closePath();c.fill();
      c.beginPath();c.moveTo(-6*s,2*s);c.quadraticCurveTo(-4*s,-28*s,12*s,-30*s);c.lineTo(20*s,-2*s);c.closePath();c.fill();
      c.beginPath();c.moveTo(2*s,-26*s);c.quadraticCurveTo(-30*s,-22*s+fl*5*s,-52*s,-8*s+fl*8*s);c.quadraticCurveTo(-26*s,-6*s,-4*s,0);c.closePath();c.fill();
      c.beginPath();c.arc(15*s,-35*s,7*s,0,7);c.fill();c.beginPath();c.moveTo(20*s,-34*s);c.lineTo(27*s,-31*s);c.lineTo(20*s,-30*s);c.fill();
      c.beginPath();c.ellipse(14*s,-41*s,14*s,3*s,-.2,0,7);c.fill();c.beginPath();c.moveTo(5*s,-41*s);c.quadraticCurveTo(8*s,-62*s,-4*s,-66*s);c.quadraticCurveTo(14*s,-62*s,22*s,-43*s);c.fill();
      c.lineWidth=3.4*s;c.beginPath();c.moveTo(12*s,-20*s);c.lineTo(30*s,-10*s);c.lineTo(34*s,-3*s);c.moveTo(8*s,0);c.lineTo(16*s,14*s);c.lineTo(24*s,13*s);c.stroke();c.restore()}
    for(const f of this.f){f.x+=f.v*dt;if(f.x>w+200)f.x=-200;const g=c.createRadialGradient(f.x,f.y,10,f.x,f.y,180);g.addColorStop(0,"rgba(200,180,230,.13)");g.addColorStop(1,"rgba(200,180,230,0)");c.fillStyle=g;c.fillRect(f.x-180,f.y-60,360,120)}
    // ghosts
    for(const g of this.gh){const s=g.s*u,x=g.x+Math.sin(t*.5+g.ph)*40*u,y=g.y+Math.sin(t*1.1+g.ph)*16*u;const gl=c.createRadialGradient(x,y,6,x,y,70*s);gl.addColorStop(0,"rgba(210,225,255,.2)");gl.addColorStop(1,"rgba(210,225,255,0)");c.fillStyle=gl;c.fillRect(x-70*s,y-70*s,140*s,140*s);
      c.fillStyle="rgba(240,244,255,.82)";c.beginPath();c.moveTo(x-20*s,y+26*s);c.lineTo(x-20*s,y-8*s);c.arc(x,y-8*s,20*s,Math.PI,0);c.lineTo(x+20*s,y+26*s);for(let k=0;k<4;k++){const xx=x+20*s-k*10*s;c.quadraticCurveTo(xx-5*s,y+20*s+(k%2?-8:8)*s*Math.sin(t*4+g.ph+k),xx-10*s,y+26*s)}c.fill();
      c.beginPath();c.ellipse(x-24*s,y+2*s+Math.sin(t*3+g.ph)*3*s,7*s,4*s,-.5,0,7);c.ellipse(x+24*s,y+2*s-Math.sin(t*3+g.ph)*3*s,7*s,4*s,.5,0,7);c.fill();
      c.fillStyle="#1c1030";c.beginPath();c.ellipse(x-7*s,y-10*s,3.6*s,5.4*s,0,0,7);c.ellipse(x+7*s,y-10*s,3.6*s,5.4*s,0,0,7);c.ellipse(x,y+3*s,4.5*s,(4+2*Math.sin(t*2+g.ph))*s,0,0,7);c.fill()}
    // the skeleton waves
    {const s=u*1.1,x=this.sk.x,y=this.sk.y,B="#e9e4d6";c.strokeStyle=B;c.fillStyle=B;c.lineCap="round";c.lineJoin="round";c.lineWidth=3.2*s;const sway=Math.sin(t*1.6)*2*s;
      c.beginPath();c.moveTo(x-6*s,y-44*s);c.lineTo(x-10*s,y-22*s);c.lineTo(x-8*s,y);c.lineTo(x-15*s,y+1*s);c.moveTo(x+6*s,y-44*s);c.lineTo(x+10*s,y-22*s);c.lineTo(x+8*s,y);c.lineTo(x+15*s,y+1*s);c.stroke();
      c.beginPath();c.moveTo(x-10*s,y-46*s);c.lineTo(x+10*s,y-46*s);c.lineTo(x+6*s,y-40*s);c.lineTo(x-6*s,y-40*s);c.closePath();c.fill();
      c.beginPath();c.moveTo(x+sway*.3,y-46*s);c.lineTo(x+sway,y-86*s);c.stroke();c.lineWidth=2.2*s;for(let k=0;k<4;k++){const ry=y-80*s+k*7*s,rw=(13-k*1.4)*s;c.beginPath();c.moveTo(x+sway-rw,ry+3*s);c.quadraticCurveTo(x+sway,ry-4*s,x+sway+rw,ry+3*s);c.stroke()}
      c.lineWidth=3*s;c.beginPath();c.moveTo(x+sway-14*s,y-84*s);c.lineTo(x+sway-19*s,y-64*s);c.lineTo(x+sway-16*s,y-46*s);c.stroke();
      const a1=-.9+Math.sin(t*1.2)*.12,a2=a1-1.0+Math.sin(t*5)*.45,ex=x+sway+14*s+Math.cos(a1)*20*s,ey=y-84*s+Math.sin(a1)*20*s,hx=ex+Math.cos(a2)*19*s,hy=ey+Math.sin(a2)*19*s;c.beginPath();c.moveTo(x+sway+14*s,y-84*s);c.lineTo(ex,ey);c.lineTo(hx,hy);c.stroke();
      c.lineWidth=1.6*s;for(let k=-1;k<=1;k++){c.beginPath();c.moveTo(hx,hy);c.lineTo(hx+Math.cos(a2+k*.45)*7*s,hy+Math.sin(a2+k*.45)*7*s);c.stroke()}
      c.beginPath();c.arc(x+sway,y-99*s,12*s,0,7);c.fill();rrect(c,x+sway-7*s,y-92*s,14*s,9*s,2*s);c.fill();
      c.fillStyle="#160a20";c.beginPath();c.ellipse(x+sway-4.6*s,y-100*s,3.2*s,3.8*s,0,0,7);c.ellipse(x+sway+4.6*s,y-100*s,3.2*s,3.8*s,0,0,7);c.fill();c.beginPath();c.moveTo(x+sway,y-96*s);c.lineTo(x+sway-1.6*s,y-92.5*s);c.lineTo(x+sway+1.6*s,y-92.5*s);c.fill();
      c.strokeStyle="#160a20";c.lineWidth=1*s;c.beginPath();c.moveTo(x+sway-6*s,y-88*s);c.lineTo(x+sway+6*s,y-88*s);for(let k=-2;k<=2;k++){c.moveTo(x+sway+k*2.4*s,y-90*s);c.lineTo(x+sway+k*2.4*s,y-86*s)}c.stroke()}
    // pumpkin faces: candle light flickering inside
    for(const p of this.pk){const gl=.62+.3*Math.sin(t*5+p.ph)+.08*Math.sin(t*17+p.ph*2),rx=p.rx,ry=p.ry;c.save();c.translate(p.x,p.y);c.rotate(p.tilt);
      const g=c.createRadialGradient(0,0,2,0,0,rx*2.2);g.addColorStop(0,`rgba(255,170,40,${.22*gl})`);g.addColorStop(1,"rgba(255,170,40,0)");c.fillStyle=g;c.fillRect(-rx*2.2,-rx*2.2,rx*4.4,rx*4.4);
      c.fillStyle=`rgba(255,${Math.round(205+30*gl)},90,${Math.min(1,gl+.15)})`;const ex=rx*.36,ey=-ry*.22,es=rx*.2;c.beginPath();
      if(p.face===0){c.moveTo(-ex-es,ey+es*.7);c.lineTo(-ex,ey-es);c.lineTo(-ex+es,ey+es*.7);c.moveTo(ex-es,ey+es*.7);c.lineTo(ex,ey-es);c.lineTo(ex+es,ey+es*.7);c.moveTo(-rx*.55,ry*.2);for(let k=0;k<=6;k++)c.lineTo(-rx*.55+k*rx*.183,ry*.2+(k%2?ry*.24:0)+ry*.12*Math.sin(k/6*Math.PI));c.lineTo(rx*.4,ry*.56);c.lineTo(-rx*.4,ry*.56)}
      else if(p.face===1){c.ellipse(-ex,ey,es*.8,es,0,0,7);c.moveTo(ex+es*.8,ey);c.ellipse(ex,ey,es*.8,es,0,0,7);c.moveTo(rx*.2,ry*.38);c.ellipse(0,ry*.38,rx*.2,ry*.24,0,0,7)}
      else if(p.face===2){c.moveTo(-ex-es,ey-es*.8);c.lineTo(-ex+es,ey);c.lineTo(-ex-es*.6,ey+es*.6);c.moveTo(ex+es,ey-es*.8);c.lineTo(ex-es,ey);c.lineTo(ex+es*.6,ey+es*.6);c.moveTo(-rx*.5,ry*.3);c.lineTo(rx*.5,ry*.3);c.lineTo(rx*.36,ry*.55);c.lineTo(-rx*.36,ry*.55)}
      else if(p.face===3){c.moveTo(-ex-es,ey);c.lineTo(-ex+es,ey-es*.3);c.lineTo(-ex+es,ey+es*.3);c.moveTo(ex+es*1.2,ey);c.arc(ex,ey,es*1.2,0,7);c.moveTo(-rx*.45,ry*.28);c.quadraticCurveTo(0,ry*.82,rx*.55,ry*.14);c.quadraticCurveTo(0,ry*.5,-rx*.45,ry*.28)}
      else{c.moveTo(-ex,ey-es);c.lineTo(-ex+es,ey);c.lineTo(-ex,ey+es);c.lineTo(-ex-es,ey);c.moveTo(ex,ey-es);c.lineTo(ex+es,ey);c.lineTo(ex,ey+es);c.lineTo(ex-es,ey);c.moveTo(-rx*.5,ry*.26);c.quadraticCurveTo(0,ry*.7,rx*.5,ry*.26);c.quadraticCurveTo(0,ry*.44,-rx*.5,ry*.26)}
      c.fill();c.beginPath();c.moveTo(0,-ry*.05);c.lineTo(-es*.5,ry*.12);c.lineTo(es*.5,ry*.12);c.fill();
      if(p.face===2){c.fillStyle=`hsl(${p.hue},90%,40%)`;for(let k=-1;k<=1;k++)c.fillRect(k*rx*.22-rx*.05,ry*.3,rx*.1,ry*.1)}c.restore()}
    // bats
    for(const b of this.b){b.x+=b.v*dt;if(b.x>w+40){b.x=-40;b.y=rr(h*.08,h*.45)}const y=b.y+Math.sin(t*2+b.ph)*14,fl=Math.sin(t*14+b.ph),s=b.s*12*u;c.fillStyle="#0a0410";c.beginPath();c.moveTo(b.x,y);c.quadraticCurveTo(b.x-s,y-s*(.6+fl*.5),b.x-s*2,y+fl*4);c.quadraticCurveTo(b.x-s*1.4,y+s*.1,b.x-s,y+s*.35);c.quadraticCurveTo(b.x-s*.5,y+s*.1,b.x,y+s*.4);c.quadraticCurveTo(b.x+s*.5,y+s*.1,b.x+s,y+s*.35);c.quadraticCurveTo(b.x+s*1.4,y+s*.1,b.x+s*2,y+fl*4);c.quadraticCurveTo(b.x+s,y-s*(.6+fl*.5),b.x,y);c.fill();c.beginPath();c.moveTo(b.x-s*.2,y);c.lineTo(b.x-s*.2,y-s*.4);c.lineTo(b.x,y-s*.1);c.lineTo(b.x+s*.2,y-s*.4);c.lineTo(b.x+s*.2,y);c.fill()}
  }};
/* ===== 가을 단풍: layered mountains, a maple wood, leaf piles, real leaf shapes tumbling down ===== */
SCENES.autumn={
  init(w,h){
    const u=this.u=uOf(h),R=stRand(71),PAL=["#e8572a","#f29b30","#c93a1f","#f5c143","#a8431c","#d9702a","#b8321a"];this.PAL=PAL;
    this.l=many(Math.round(30*area(w,h)),()=>({x:rr(0,w),y:rr(-h,h),s:rr(7,13),v:rr(26,58),ph:rr(0,6),r:rr(0,6),vr:rr(-2,2),fs:rr(1.5,3.5),g:Math.random()<.28,c:PAL[Math.floor(rr(0,PAL.length))]}));
    this.sk=many(5,()=>({x:rr(0,w),v:rr(40,90),ph:rr(0,6),s:rr(6,9),c:PAL[Math.floor(rr(0,PAL.length))]}));
    this.piles=(w<700?[.3,.78]:[.2,.5,.83]).map((f,i)=>({x:w*f,y:h*(.93+(i%2)*.03),rx:(70+i*14)*u,ry:(26+i*4)*u}));
    this.L=stLayer(w,h,c=>{
      c.fillStyle=skyGrad(c,h,[[0,"#f2a65a"],[.4,"#f9cf96"],[.7,"#fde6c4"],[1,"#f3c592"]]);c.fillRect(0,0,w,h);
      const sx=w*.7,sy=h*.34;let g=c.createRadialGradient(sx,sy,8,sx,sy,260*u);g.addColorStop(0,"rgba(255,244,214,.95)");g.addColorStop(.18,"rgba(255,226,160,.7)");g.addColorStop(1,"rgba(255,226,160,0)");c.fillStyle=g;c.fillRect(0,0,w,h);
      for(let i=0;i<5;i++)stCloud(c,R(0,w),R(h*.06,h*.28),R(50,105)*u,R,"255,240,220","226,160,120");
      // mountains fading into the haze
      stHill(c,w,h,h*.47,46,330,"#f0c8a4","#e2ac86",.4);stHill(c,w,h,h*.53,36,230,"#e3a67c","#cf8a5c",2);stHill(c,w,h,h*.59,24,180,"#cf8552","#b56a3c",3.4);{const mg=c.createLinearGradient(0,h*.5,0,h*.66);mg.addColorStop(0,"rgba(255,226,190,0)");mg.addColorStop(1,"rgba(255,226,190,.5)");c.fillStyle=mg;c.fillRect(0,h*.5,w,h*.16)}
      // the wood: rows of trees, each a cluster of leaf clumps
      const tree=(x,y,s,kind)=>{c.fillStyle="#4a2a18";c.beginPath();c.moveTo(x-3*s,y);c.lineTo(x-1.5*s,y-34*s);c.lineTo(x+1.5*s,y-34*s);c.lineTo(x+3*s,y);c.fill();
        if(kind===2){for(let k=0;k<4;k++){c.fillStyle=["#2f4a2a","#365632","#2a4226","#3d5e36"][k];c.beginPath();c.moveTo(x,y-70*s+k*12*s);c.lineTo(x-(9+k*5)*s,y-34*s+k*10*s);c.lineTo(x+(9+k*5)*s,y-34*s+k*10*s);c.fill()}return}
        const base=kind===1?[46,90,58]:[R(8,30),88,50];for(let k=0;k<9;k++){const a=R(0,6.28),d=R(0,17)*s,r=R(9,16)*s;c.fillStyle=`hsl(${base[0]+R(-7,7)},${base[1]}%,${base[2]+R(-11,9)-(Math.sin(a)>0?6:0)}%)`;c.beginPath();c.arc(x+Math.cos(a)*d,y-46*s+Math.sin(a)*d*.75,r,0,7);c.fill()}
        c.fillStyle="rgba(255,236,170,.35)";for(let k=0;k<5;k++){c.beginPath();c.arc(x+R(-14,10)*s,y-54*s+R(-10,6)*s,R(3,5)*s,0,7);c.fill()}};
      for(let row=0;row<2;row++){const y0=h*(.66+row*.05),s=(.8+row*.35)*u,step=(44+row*14)*u;for(let x=-20+row*17;x<w+30;x+=step*R(.75,1.2)){const k=R();tree(x,y0+Math.sin(x/170+row)*8+R(-4,4)*u,s*R(.85,1.2),k<.14?2:k<.34?1:0)}
        if(row===0)stHill(c,w,h,h*.69,8,210,"#c98248","#a05c2c",.6)}
      stHill(c,w,h,h*.76,10,200,"#d2954e","#a86a30",1);
      // a path winding into the wood, a bench beside it
      c.fillStyle="#e2c08a";c.beginPath();c.moveTo(w*.38,h);c.quadraticCurveTo(w*.5,h*.86,w*.47,h*.8);c.quadraticCurveTo(w*.45,h*.775,w*.49,h*.762);c.lineTo(w*.505,h*.762);c.quadraticCurveTo(w*.5,h*.78,w*.55,h*.8);c.quadraticCurveTo(w*.66,h*.86,w*.62,h);c.fill();
      stHill(c,w,h,h*.9,7,150,"rgba(170,108,52,.94)","rgba(110,64,28,.96)",3);
      {const s=u,x=w*.66,y=h*.86;c.fillStyle="#5a3418";c.fillRect(x-30*s,y-12*s,60*s,4.5*s);c.fillRect(x-30*s,y-26*s,60*s,4*s);c.fillRect(x-30*s,y-19*s,60*s,3.5*s);c.fillRect(x-26*s,y-26*s,3.5*s,26*s);c.fillRect(x+22.5*s,y-26*s,3.5*s,26*s);c.fillStyle="rgba(0,0,0,.2)";c.beginPath();c.ellipse(x,y+1*s,36*s,4*s,0,0,7);c.fill()}
      // leaves lying on the ground
      for(let i=0;i<Math.round(120*area(w,h));i++){const y=R(h*.78,h),x=R(0,w),s=(4+(y-h*.78)/(h*.22)*7)*u;(R()<.25?gleaf:mleaf)(c,x,y,s,R(0,6.28),PAL[Math.floor(R(0,PAL.length))],R(.4,1))}
      // leaf piles: a mound, then leaves heaped on it
      for(const p of this.piles){c.fillStyle="rgba(0,0,0,.2)";c.beginPath();c.ellipse(p.x,p.y+3*u,p.rx*1.08,p.ry*.3,0,0,7);c.fill();c.fillStyle="#9c4a1c";c.beginPath();c.ellipse(p.x,p.y,p.rx,p.ry,0,Math.PI,0);c.fill();
        for(let i=0;i<110;i++){const a=R(0,Math.PI),d=Math.sqrt(R()),x=p.x+Math.cos(a)*p.rx*d*1.04,y=p.y-Math.sin(a)*p.ry*d*1.05+R(0,4)*u;(R()<.22?gleaf:mleaf)(c,x,y,R(7,11)*u,R(0,6.28),PAL[Math.floor(R(0,PAL.length))],R(.5,1))}}
      // the big maple in front: trunk, boughs, then masses of real leaf shapes
      {const tips=[],bx=w*(w<700?.9:.88),by=h*1.02;c.strokeStyle="#3d2112";c.lineCap="round";stBranch(c,stRand(9),bx,by,-1.72,h*.3,26*u,5,tips,.1);
        c.strokeStyle="rgba(255,220,170,.16)";c.lineWidth=3*u;c.beginPath();c.moveTo(bx-6*u,by);c.quadraticCurveTo(bx-12*u,h*.86,bx-22*u,h*.74);c.stroke();
        for(const [tx,ty] of tips){for(let k=0;k<3;k++){c.fillStyle=`hsla(${R(8,26)},86%,${R(38,50)}%,.5)`;c.beginPath();c.arc(tx+R(-22,22)*u,ty+R(-18,18)*u,R(14,24)*u,0,7);c.fill()}}
        for(const [tx,ty] of tips)for(let k=0;k<9;k++)mleaf(c,tx+R(-34,34)*u,ty+R(-28,28)*u,R(8,13)*u,R(0,6.28),PAL[Math.floor(R(0,PAL.length))],R(.55,1))}
      // a ginkgo on the left
      {const tips=[],bx=w*.05,by=h*1.02;c.strokeStyle="#4a3520";c.lineCap="round";stBranch(c,stRand(23),bx,by,-1.45,h*.24,18*u,4,tips,-.08);
        for(const [tx,ty] of tips){c.fillStyle="rgba(240,190,50,.5)";c.beginPath();c.arc(tx,ty,22*u,0,7);c.fill()}
        for(const [tx,ty] of tips)for(let k=0;k<8;k++)gleaf(c,tx+R(-28,28)*u,ty+R(-24,24)*u,R(7,11)*u,R(0,6.28),["#f5c143","#f2d25a","#e8ae2a"][Math.floor(R(0,3))],R(.6,1))}
    });
  },
  draw(c,t,dt,w,h){
    const u=this.u;c.drawImage(this.L,0,0,w,h);
    {c.save();c.globalCompositeOperation="lighter";const sx=w*.7,sy=h*.36;for(let k=0;k<6;k++){const a=1.75+k*.2+Math.sin(t*.2+k)*.03,len=h*1.1,wd=.045+.02*Math.sin(t*.5+k*1.7);const g=c.createLinearGradient(sx,sy,sx+Math.cos(a)*len,sy+Math.sin(a)*len);g.addColorStop(0,"rgba(255,226,160,.1)");g.addColorStop(1,"rgba(255,226,160,0)");c.fillStyle=g;c.beginPath();c.moveTo(sx,sy);c.lineTo(sx+Math.cos(a-wd)*len,sy+Math.sin(a-wd)*len);c.lineTo(sx+Math.cos(a+wd)*len,sy+Math.sin(a+wd)*len);c.fill()}c.restore()}
    // geese going south
    {const gx=((t*16)%(w+500))-250,gy=h*.14+Math.sin(t*.3)*10;c.strokeStyle="rgba(70,45,30,.75)";c.lineWidth=1.8*u;c.lineCap="round";for(let i=0;i<7;i++){const k=Math.ceil(i/2)*(i%2?1:-1),x=gx-Math.abs(k)*24*u,y=gy+k*11*u,fl=Math.sin(t*5+i)*4*u;c.beginPath();c.moveTo(x-8*u,y-fl);c.lineTo(x,y);c.lineTo(x-8*u,y+3*u+fl*.4);c.stroke()}}
    // a gust now and then
    const gust=Math.max(0,Math.sin(t*.23)*1.6-.9);
    for(const p of this.l){p.y+=p.v*dt*(1-gust*.3);p.x+=(Math.sin(t*.9+p.ph)*30+18+gust*170)*dt;p.r+=p.vr*dt*(1+gust*2);if(p.y>h+14){p.y=-14;p.x=rr(-80,w)}if(p.x>w+30)p.x-=w+60;
      (p.g?gleaf:mleaf)(c,p.x,p.y,p.s*u,p.r,p.c,Math.cos(t*p.fs+p.ph))}
    // leaves skittering along the ground
    for(const k of this.sk){k.x+=(k.v+gust*220)*dt;if(k.x>w+20)k.x=-20;const hop=Math.abs(Math.sin(t*3+k.ph))*10*u*(1+gust);mleaf(c,k.x,h*.95-hop+Math.sin(k.ph)*20*u,k.s*u,t*4+k.ph,k.c,Math.cos(t*5+k.ph))}
    // light dust in the sun
    for(let i=0;i<14;i++){const x=(i*211+t*9)%w,y=h*.3+((i*97+t*5)%(h*.5)),a=.25+.25*Math.sin(t*1.7+i);c.fillStyle=`rgba(255,240,200,${a})`;c.beginPath();c.arc(x,y,1.4,0,7);c.fill()}
  }};
/* ===== 겨울 눈밤: snowy peaks, a cabin, pines under snow, Santa's sleigh, animals crossing the snow ===== */
SCENES.winter={
  init(w,h){
    const u=this.u=uOf(h),R=stRand(53);
    this.s=many(Math.round(130*area(w,h)),()=>({x:rr(0,w),y:rr(0,h),z:rr(.3,1),ph:rr(0,6)}));this.fl=many(7,()=>({x:rr(0,w),y:rr(0,h),v:rr(18,32),ph:rr(0,6),s:rr(5,9)}));
    this.cab={x:w*(w<700?.7:.72),y:h*.84,s:u*(w<700?.8:1)};
    this.L=stLayer(w,h,c=>{
      c.fillStyle=skyGrad(c,h,[[0,"#081430"],[.5,"#1c3766"],[.8,"#4a6da0"],[1,"#6f8fbb"]]);c.fillRect(0,0,w,h);
      for(let i=0;i<110;i++){const a=R(.25,.95),r=R(.5,1.5);c.fillStyle=`rgba(255,255,255,${a})`;c.beginPath();c.arc(R(0,w),R(0,h*.6),r,0,7);c.fill()}
      // aurora
      for(let k=0;k<3;k++){const g=c.createLinearGradient(0,h*.08,0,h*.42);g.addColorStop(0,"rgba(110,255,190,0)");g.addColorStop(.5,`rgba(${k===1?150:110},255,${k===2?230:190},.09)`);g.addColorStop(1,"rgba(110,255,190,0)");c.fillStyle=g;c.beginPath();c.moveTo(0,h*.42);for(let x=0;x<=w;x+=30)c.lineTo(x,h*(.12+k*.04)+Math.sin(x/190+k*2)*h*.05);c.lineTo(w,h*.42);c.fill()}
      const mx=w*.16,my=h*.16,mr=34*u;let g=c.createRadialGradient(mx,my,mr*.5,mx,my,mr*4);g.addColorStop(0,"rgba(255,250,220,.3)");g.addColorStop(1,"rgba(255,250,220,0)");c.fillStyle=g;c.fillRect(mx-mr*4,my-mr*4,mr*8,mr*8);
      c.save();c.translate(mx,my);c.rotate(-.35);c.fillStyle="#fffbe6";c.beginPath();c.moveTo(0,-mr);c.arc(0,0,mr,-Math.PI/2,Math.PI/2,true);c.quadraticCurveTo(-mr*.62,0,0,-mr);c.fill();c.restore();
      // snowy peaks
      const pk=[[.08,.3,.2],[.3,.24,.26],[.52,.33,.2],[.74,.22,.28],[.95,.31,.2]];for(const [fx,fy,fw] of pk){const x=w*fx,y=h*fy,hw=w*fw,by=h*.74;{let mg=c.createLinearGradient(x-hw,y,x+hw*.3,by);mg.addColorStop(0,"#5878b4");mg.addColorStop(.5,"#34508a");mg.addColorStop(1,"#22386a");c.fillStyle=mg;c.beginPath();c.moveTo(x-hw,by);c.lineTo(x,y);c.lineTo(x+hw,by);c.fill();mg=c.createLinearGradient(x,y,x+hw,by);mg.addColorStop(0,"#1c2f5c");mg.addColorStop(1,"#16264c");c.fillStyle=mg;c.beginPath();c.moveTo(x,y);c.lineTo(x+hw,by);c.lineTo(x+hw*.25,by);c.fill();c.strokeStyle="rgba(190,215,255,.12)";c.lineWidth=1;for(let q=0;q<7;q++){const qx=x-hw*(.15+q*.11),qy=y+(by-y)*(.3+q*.09);c.beginPath();c.moveTo(qx,qy);c.lineTo(qx-hw*.08,qy+(by-y)*.16);c.stroke()}}
        const ch=(by-y)*.34;{const sg=c.createLinearGradient(x-hw*.3,y,x+hw*.3,y+ch);sg.addColorStop(0,"#ffffff");sg.addColorStop(.55,"#dbe7fa");sg.addColorStop(1,"#9fb6dc");c.fillStyle=sg}c.beginPath();c.moveTo(x,y);c.lineTo(x-hw*.34,y+ch);c.lineTo(x-hw*.2,y+ch*.8);c.lineTo(x-hw*.08,y+ch*1.12);c.lineTo(x+hw*.04,y+ch*.82);c.lineTo(x+hw*.16,y+ch*1.08);c.lineTo(x+hw*.34,y+ch);c.fill()}
      {const mg=c.createLinearGradient(0,h*.56,0,h*.76);mg.addColorStop(0,"rgba(170,195,235,0)");mg.addColorStop(1,"rgba(170,195,235,.55)");c.fillStyle=mg;c.fillRect(0,h*.56,w,h*.2)}
      stHill(c,w,h,h*.72,22,300,"#dbe7f8","#9fb6d8",.3);
      // pines with snow on every bough
      const pine=(x,y,s)=>{c.fillStyle="#3a2416";c.fillRect(x-2.5*s,y-8*s,5*s,12*s);for(let k=0;k<4;k++){const ty=y-66*s+k*15*s,hw=(11+k*6.5)*s,by=ty+24*s;c.fillStyle=k%2?"#1d4038":"#17352f";c.beginPath();c.moveTo(x,ty);c.lineTo(x-hw,by);c.lineTo(x+hw,by);c.fill();
          c.fillStyle="#f2f7ff";c.beginPath();c.moveTo(x,ty-1*s);c.lineTo(x-hw*.62,ty+15*s);c.quadraticCurveTo(x-hw*.36,ty+10*s,x-hw*.16,ty+15*s);c.quadraticCurveTo(x,ty+9*s,x+hw*.2,ty+14*s);c.quadraticCurveTo(x+hw*.4,ty+9*s,x+hw*.6,ty+15*s);c.fill()}};
      for(let x=10;x<w+30;x+=R(44,74)*u){if(Math.abs(x-this.cab.x)<92*this.cab.s)continue;pine(x,h*.79+R(-6,10)*u,R(.75,1.25)*u)}
      stHill(c,w,h,h*.84,12,200,"#f4f8ff","#b9cbe6",2.2);
      // the cabin
      {const s=this.cab.s,x=this.cab.x,y=this.cab.y;g=c.createRadialGradient(x-18*s,y+10*s,4,x-18*s,y+14*s,120*s);g.addColorStop(0,"rgba(255,214,120,.38)");g.addColorStop(1,"rgba(255,214,120,0)");c.fillStyle=g;c.fillRect(x-140*s,y-30*s,260*s,100*s);
        c.fillStyle="#6b4226";c.fillRect(x-56*s,y-46*s,112*s,48*s);c.strokeStyle="rgba(40,20,8,.55)";c.lineWidth=1.2*s;for(let k=1;k<6;k++){c.beginPath();c.moveTo(x-56*s,y-46*s+k*8*s);c.lineTo(x+56*s,y-46*s+k*8*s);c.stroke()}
        c.fillStyle="#4a2c18";c.beginPath();c.moveTo(x-66*s,y-44*s);c.lineTo(x,y-90*s);c.lineTo(x+66*s,y-44*s);c.fill();
        c.fillStyle="#f4f8ff";c.beginPath();c.moveTo(x-70*s,y-42*s);c.lineTo(x,y-96*s);c.lineTo(x+70*s,y-42*s);c.lineTo(x+62*s,y-40*s);c.quadraticCurveTo(x+40*s,y-58*s,x+30*s,y-58*s);c.lineTo(x,y-82*s);c.lineTo(x-30*s,y-58*s);c.quadraticCurveTo(x-44*s,y-52*s,x-62*s,y-40*s);c.fill();
        c.fillStyle="#5a3a22";c.fillRect(x+26*s,y-98*s,14*s,30*s);c.fillStyle="#f4f8ff";rrect(c,x+23*s,y-103*s,20*s,7*s,3*s);c.fill();
        c.fillStyle="#3a2010";c.fillRect(x+12*s,y-30*s,20*s,32*s);c.fillStyle="#e2b24a";c.beginPath();c.arc(x+28*s,y-13*s,1.6*s,0,7);c.fill();
        c.fillStyle="#1f7a3a";c.beginPath();c.arc(x+22*s,y-22*s,5.5*s,0,7);c.fill();c.fillStyle="#3a2010";c.beginPath();c.arc(x+22*s,y-22*s,2.6*s,0,7);c.fill();c.fillStyle="#e3263e";c.beginPath();c.arc(x+22*s,y-27*s,1.5*s,0,7);c.fill();
        this.wn=[[x-44*s,y-34*s],[x-16*s,y-34*s]].map(([a,b])=>({x:a,y:b,w:20*s,h:20*s}));
        c.fillStyle="#f4f8ff";c.beginPath();c.ellipse(x,y+4*s,74*s,7*s,0,0,7);c.fill()}
      // a snowman
      {const s=u*1.25,x=w*(w<700?.24:.42),y=h*.905;c.fillStyle="rgba(120,150,200,.3)";c.beginPath();c.ellipse(x+6*s,y+2*s,26*s,5*s,0,0,7);c.fill();
        for(const [dy,r] of [[-16,18],[-43,13],[-63,9.5]]){g=c.createRadialGradient(x-r*.3*s,y+dy*s-r*.3*s,1,x,y+dy*s,r*s);g.addColorStop(0,"#fff");g.addColorStop(.7,"#dfe9f8");g.addColorStop(1,"#a9bfe0");c.fillStyle=g;c.beginPath();c.arc(x,y+dy*s,r*s,0,7);c.fill();c.strokeStyle="rgba(110,140,190,.55)";c.lineWidth=1.2*s;c.stroke()}
        c.strokeStyle="#4a2c18";c.lineWidth=2*s;c.lineCap="round";c.beginPath();c.moveTo(x-11*s,y-46*s);c.lineTo(x-30*s,y-58*s);c.moveTo(x-25*s,y-55*s);c.lineTo(x-29*s,y-48*s);c.moveTo(x+11*s,y-46*s);c.lineTo(x+30*s,y-54*s);c.moveTo(x+24*s,y-52*s);c.lineTo(x+30*s,y-46*s);c.stroke();
        c.fillStyle="#d8263c";c.fillRect(x-10*s,y-55*s,20*s,5*s);c.fillRect(x+3*s,y-52*s,5*s,14*s);c.fillStyle="#1a1a22";c.fillRect(x-9*s,y-78*s,18*s,3*s);c.fillRect(x-6*s,y-90*s,12*s,13*s);
        c.beginPath();c.arc(x-3.2*s,y-65*s,1.2*s,0,7);c.arc(x+3.2*s,y-65*s,1.2*s,0,7);c.arc(x,y-46*s,1.3*s,0,7);c.arc(x,y-39*s,1.3*s,0,7);c.arc(x,y-20*s,1.4*s,0,7);c.fill();c.fillStyle="#f08a1e";c.beginPath();c.moveTo(x,y-63*s);c.lineTo(x+9*s,y-61*s);c.lineTo(x,y-60*s);c.fill()}
      stHill(c,w,h,h*.92,8,160,"#ffffff","#c6d6ee",4);
      {const ml=c.createRadialGradient(w*.2,h*.9,10,w*.2,h*.9,w*.5);ml.addColorStop(0,"rgba(255,252,230,.2)");ml.addColorStop(1,"rgba(255,252,230,0)");c.fillStyle=ml;c.fillRect(0,h*.78,w,h*.22)}
      c.fillStyle="rgba(150,180,225,.22)";for(let i=0;i<7;i++){c.beginPath();c.ellipse(R(0,w),R(h*.9,h),R(60,130)*u,R(5,10)*u,0,0,7);c.fill()}
    });
  },
  draw(c,t,dt,w,h){
    const u=this.u;c.drawImage(this.L,0,0,w,h);
    // Santa's sleigh arcs across the sky, Rudolph leading
    {const per=24,p=(t%per)/per;if(p<.62){const q=p/.62,s=u*(w<700?.8:1.05),x=-220*s+q*(w+440*s),y=h*.26-Math.sin(q*Math.PI)*h*.1,tilt=-Math.cos(q*Math.PI)*.16;c.save();c.translate(x,y);c.rotate(tilt);
        for(let i=0;i<12;i++){const a=Math.max(0,Math.sin(t*7+i*1.3)),tx=-70*s-i*17*s,ty=10*s+Math.sin(i*1.9+t*2)*8*s+i*1.5*s;c.fillStyle=`rgba(255,236,160,${a*(1-i/13)})`;c.fillRect(tx-.9,ty-4*a,1.8,8*a);c.fillRect(tx-4*a,ty-.9,8*a,1.8)}
        c.strokeStyle="rgba(240,220,160,.8)";c.lineWidth=1*s;c.beginPath();c.moveTo(-26*s,-10*s);c.lineTo(22*s,-16*s);c.lineTo(66*s,-20*s);c.lineTo(112*s,-25*s);c.stroke();
        for(let i=0;i<3;i++)quad(c,34*s+i*42*s,10*s-i*4*s,s*.9,1,t*11+i*1.4,{col:"#8a5a34",dark:"#5a3820",antler:"#d9c3a0",gait:.95,nose:i===2});
        // the sleigh
        c.strokeStyle="#e2b24a";c.lineWidth=2.4*s;c.lineCap="round";c.beginPath();c.moveTo(-74*s,14*s);c.quadraticCurveTo(-80*s,22*s,-66*s,22*s);c.lineTo(-10*s,22*s);c.quadraticCurveTo(4*s,22*s,4*s,10*s);c.stroke();c.beginPath();c.moveTo(-58*s,22*s);c.lineTo(-56*s,12*s);c.moveTo(-22*s,22*s);c.lineTo(-22*s,12*s);c.stroke();
        c.fillStyle="#c81e32";c.beginPath();c.moveTo(-74*s,-6*s);c.quadraticCurveTo(-76*s,14*s,-60*s,14*s);c.lineTo(-14*s,14*s);c.quadraticCurveTo(0,12*s,-2*s,-8*s);c.quadraticCurveTo(-10*s,0,-24*s,0);c.lineTo(-58*s,0);c.quadraticCurveTo(-68*s,-2*s,-74*s,-6*s);c.fill();c.strokeStyle="#f2d27a";c.lineWidth=1.4*s;c.beginPath();c.moveTo(-70*s,6*s);c.lineTo(-6*s,6*s);c.stroke();
        c.fillStyle="#7a5a2e";c.beginPath();c.ellipse(-58*s,-10*s,13*s,12*s,-.2,0,7);c.fill();c.fillStyle="#2f8a4a";c.fillRect(-52*s,-20*s,7*s,7*s);c.fillStyle="#3d7fd6";c.fillRect(-64*s,-22*s,6*s,6*s);
        c.fillStyle="#c81e32";c.beginPath();c.ellipse(-30*s,-8*s,10*s,11*s,0,0,7);c.fill();c.fillStyle="#fff";c.fillRect(-40*s,-3*s,20*s,3*s);c.fillStyle="#f2c9a0";c.beginPath();c.arc(-26*s,-22*s,6*s,0,7);c.fill();
        c.fillStyle="#fff";c.beginPath();c.ellipse(-24*s,-18*s,6*s,5*s,0,0,3.3);c.fill();c.fillStyle="#c81e32";c.beginPath();c.moveTo(-32*s,-24*s);c.quadraticCurveTo(-30*s,-36*s,-40*s,-30*s+Math.sin(t*6)*2*s);c.lineTo(-21*s,-25*s);c.fill();c.fillStyle="#fff";c.beginPath();c.arc(-40*s,-30*s+Math.sin(t*6)*2*s,2.4*s,0,7);c.fill();c.fillRect(-33*s,-27*s,13*s,3*s);
        c.strokeStyle="#c81e32";c.lineWidth=3.5*s;c.beginPath();c.moveTo(-26*s,-10*s);c.lineTo(-14*s,-12*s);c.stroke();c.restore()}}
    // cabin windows and chimney smoke
    for(const k of this.wn||[]){const a=.78+.16*Math.sin(t*3.1+k.x)+.05*Math.sin(t*11);c.fillStyle=`rgba(255,206,110,${a})`;c.fillRect(k.x,k.y,k.w,k.h);c.strokeStyle="#3a2010";c.lineWidth=2*this.cab.s;c.strokeRect(k.x,k.y,k.w,k.h);c.beginPath();c.moveTo(k.x+k.w/2,k.y);c.lineTo(k.x+k.w/2,k.y+k.h);c.moveTo(k.x,k.y+k.h/2);c.lineTo(k.x+k.w,k.y+k.h/2);c.stroke();c.fillStyle="#f4f8ff";c.fillRect(k.x-2,k.y+k.h,k.w+4,3*this.cab.s)}
    {const s=this.cab.s,x=this.cab.x+33*s,y=this.cab.y-104*s;for(let i=0;i<6;i++){const p=((t*.22+i/6)%1),r=(5+p*16)*s;c.fillStyle=`rgba(220,228,245,${.34*(1-p)})`;c.beginPath();c.arc(x+Math.sin(p*5+i)*10*s+p*26*s,y-p*80*s,r,0,7);c.fill()}}
    // animals on the snow: a fox trots past the trees, a deer walks in front, a rabbit hops the other way
    {const p=(t%33)/33,x=w+60*u-p*(w+120*u);quad(c,x,h*.86,u*.8,-1,t*9,{col:"#d9702a",dark:"#8a3f14",tail:"fox",gait:.7})}
    {const p=((t+9)%41)/41,x=-70*u+p*(w+140*u),stop=Math.sin(t*.5)>.86;quad(c,x,h*.94,u*1.5,1,stop?0:t*5,{col:"#9a6a40",dark:"#5f3d22",antler:"#e6d2ae",gait:stop?0:.5})}
    {const p=((t+4)%23)/23,x=w+40*u-p*(w+80*u),hop=Math.abs(Math.sin(t*4.2)),y=h*.97-hop*16*u,s=u*1.1;c.fillStyle="#d8ccc0";c.beginPath();c.ellipse(x,y-8*s,10*s,7*s,0,0,7);c.fill();c.beginPath();c.arc(x-9*s,y-13*s,5*s,0,7);c.fill();
      c.beginPath();c.ellipse(x-7*s,y-23*s,1.8*s,6.5*s,.25-hop*.3,0,7);c.ellipse(x-10*s,y-23*s,1.8*s,6.5*s,-.05-hop*.3,0,7);c.fill();c.fillStyle="#fff";c.beginPath();c.arc(x+10*s,y-9*s,3*s,0,7);c.fill();c.fillStyle="#2a1a14";c.beginPath();c.arc(x-11*s,y-14*s,.9*s,0,7);c.fill();
      c.strokeStyle="#d8ccc0";c.lineWidth=3*s;c.lineCap="round";c.beginPath();c.moveTo(x+5*s,y-4*s);c.lineTo(x+9*s+hop*5*s,y);c.moveTo(x-5*s,y-4*s);c.lineTo(x-9*s-hop*4*s,y);c.stroke()}
    // frost glinting on the snow field
    for(let i=0;i<18;i++){const a=Math.max(0,Math.sin(t*2.2+i*1.7)),x=(i*211+53)%w,y=h*.86+((i*67)%Math.round(h*.13));c.fillStyle=`rgba(255,255,255,${a*.9})`;c.fillRect(x-.7,y-3*a,1.4,6*a);c.fillRect(x-3*a,y-.7,6*a,1.4)}
    // snow, with a few big crystals
    for(const p of this.s){p.y+=(20+40*p.z)*dt;p.x+=Math.sin(t*.8+p.ph)*12*dt*p.z;if(p.y>h+4){p.y=-4;p.x=rr(0,w)}c.fillStyle=`rgba(255,255,255,${.45+.5*p.z})`;c.beginPath();c.arc(p.x,p.y,1+2.2*p.z,0,7);c.fill()}
    c.strokeStyle="rgba(255,255,255,.85)";c.lineWidth=1.2;c.lineCap="round";for(const f of this.fl){f.y+=f.v*dt;if(f.y>h+12){f.y=-12;f.x=rr(0,w)}const x=f.x+Math.sin(t*.6+f.ph)*26,r=f.s*u,a0=t*.5+f.ph;c.beginPath();for(let k=0;k<6;k++){const a=a0+k*Math.PI/3,cx=Math.cos(a),sy=Math.sin(a);c.moveTo(x,f.y);c.lineTo(x+cx*r,f.y+sy*r);c.moveTo(x+cx*r*.55,f.y+sy*r*.55);c.lineTo(x+Math.cos(a+.6)*r*.82,f.y+Math.sin(a+.6)*r*.82);c.moveTo(x+cx*r*.55,f.y+sy*r*.55);c.lineTo(x+Math.cos(a-.6)*r*.82,f.y+Math.sin(a-.6)*r*.82)}c.stroke()}    for(let i=0;i<7;i++){const sp=40+i*9,x=((i*197+t*14)%(w+80))-40,y=((i*131+t*sp)%(h+80))-40,r=(9+i%3*5)*u,g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,"rgba(255,255,255,.34)");g.addColorStop(1,"rgba(255,255,255,0)");c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
  }};
/* ===== 파도치는 바다: sunset, layered swells with sharp crests and foam, rocks with spray, a lighthouse ===== */
SCENES.ocean={
  init(w,h){
    const u=this.u=uOf(h),R=stRand(17);this.hz=h*.4;
    this.gl=many(4,()=>({x:rr(0,w),y:rr(h*.08,h*.3),v:rr(22,40),ph:rr(0,6)}));this.sp=[];
    this.L=stLayer(w,h,c=>{
      c.fillStyle=skyGrad(c,h,[[0,"#3b4f8a"],[.14,"#8a6aa0"],[.27,"#f08d6c"],[.36,"#ffc98e"],[.4,"#ffe2b4"],[.401,"#2a7fae"],[1,"#0a3454"]]);c.fillRect(0,0,w,h);
      const sx=w*.5,sy=this.hz;let g=c.createRadialGradient(sx,sy,10,sx,sy,330*u);g.addColorStop(0,"rgba(255,246,214,.95)");g.addColorStop(.2,"rgba(255,214,150,.55)");g.addColorStop(1,"rgba(255,190,120,0)");c.fillStyle=g;c.fillRect(0,0,w,this.hz);
      c.fillStyle="#fff3cf";c.beginPath();c.arc(sx,sy,46*u,Math.PI,0);c.fill();
      // clouds lit from below
      for(let i=0;i<6;i++)stCloud(c,R(0,w),R(h*.07,h*.3),R(55,120)*u,R,i%2?"255,196,150":"255,222,190","104,78,130");
      {const hg=c.createLinearGradient(0,this.hz-h*.1,0,this.hz);hg.addColorStop(0,"rgba(255,214,170,0)");hg.addColorStop(1,"rgba(255,214,170,.5)");c.fillStyle=hg;c.fillRect(0,this.hz-h*.1,w,h*.1)}
      // an island with a lighthouse on the horizon
      {const x=w*.84,y=this.hz,s=u;c.fillStyle="#2a2f52";c.beginPath();c.moveTo(x-90*s,y);c.quadraticCurveTo(x-50*s,y-26*s,x-10*s,y-22*s);c.quadraticCurveTo(x+40*s,y-34*s,x+100*s,y);c.fill();
        c.fillStyle="#e9e4d8";c.beginPath();c.moveTo(x+26*s,y-28*s);c.lineTo(x+30*s,y-74*s);c.lineTo(x+40*s,y-74*s);c.lineTo(x+44*s,y-28*s);c.fill();c.fillStyle="#c8323e";c.fillRect(x+28.4*s,y-56*s,13.2*s,8*s);c.fillRect(x+27.2*s,y-40*s,15.6*s,7*s);
        c.fillStyle="#2a2f52";c.fillRect(x+28*s,y-82*s,14*s,8*s);c.beginPath();c.moveTo(x+26*s,y-82*s);c.lineTo(x+35*s,y-92*s);c.lineTo(x+44*s,y-82*s);c.fill();this.lh={x:x+35*s,y:y-78*s}}
    });
  },
  draw(c,t,dt,w,h){
    const u=this.u,hz=this.hz;c.drawImage(this.L,0,0,w,h);
    // the lighthouse beam
    {const a=t*.7,k=Math.cos(a);if(Math.abs(k)>.15){const len=(260+120*Math.abs(k))*u,dir=k>0?1:-1;const g=c.createLinearGradient(this.lh.x,0,this.lh.x+dir*len,0);g.addColorStop(0,`rgba(255,246,200,${.5*Math.abs(k)})`);g.addColorStop(1,"rgba(255,246,200,0)");c.fillStyle=g;c.beginPath();c.moveTo(this.lh.x,this.lh.y);c.lineTo(this.lh.x+dir*len,this.lh.y-26*u);c.lineTo(this.lh.x+dir*len,this.lh.y+26*u);c.fill()}
      c.fillStyle=`rgba(255,250,210,${.6+.4*Math.abs(k)})`;c.beginPath();c.arc(this.lh.x,this.lh.y,3.4*u,0,7);c.fill()}
    // gulls
    for(const g of this.gl){g.x+=g.v*dt;if(g.x>w+40)g.x=-40;const y=g.y+Math.sin(t+g.ph)*8,fl=Math.sin(t*6+g.ph)*5*u;c.strokeStyle="rgba(40,40,70,.8)";c.lineWidth=2*u;c.lineCap="round";c.beginPath();c.moveTo(g.x-11*u,y+fl);c.quadraticCurveTo(g.x-5*u,y-5*u,g.x,y);c.quadraticCurveTo(g.x+5*u,y-5*u,g.x+11*u,y+fl);c.stroke()}
    // the sun's glitter on the water
    for(let i=0;i<34;i++){const yy=hz+4+i*i*.42*u,x=w*.5+Math.sin(i*7.1+t*.9)*(14+i*3.2)*u,wd=(26-i*.4)*u*(.6+.4*Math.sin(t*3+i*2.1));if(yy>h)break;c.fillStyle=`rgba(255,238,190,${Math.max(.06,.6-i*.016)})`;c.fillRect(x-wd/2,yy,wd,1.6+i*.05)}
    // a sailboat far out
    {const bx=((t*11)%(w+160))-80,by=hz+h*.035+Math.sin(t*1.2)*2*u,s=u*.9,tl=Math.sin(t*1.1)*.05;c.save();c.translate(bx,by);c.rotate(tl);c.fillStyle="#5a3520";c.beginPath();c.moveTo(-22*s,0);c.lineTo(24*s,0);c.lineTo(16*s,9*s);c.lineTo(-16*s,9*s);c.fill();c.strokeStyle="#3a2414";c.lineWidth=1.6*s;c.beginPath();c.moveTo(0,0);c.lineTo(0,-42*s);c.stroke();c.fillStyle="#fff7ea";c.beginPath();c.moveTo(2*s,-40*s);c.quadraticCurveTo(26*s,-22*s,22*s,-3*s);c.lineTo(2*s,-3*s);c.fill();c.fillStyle="#f0d9c0";c.beginPath();c.moveTo(-2*s,-36*s);c.lineTo(-16*s,-3*s);c.lineTo(-2*s,-3*s);c.fill();c.restore()}
    // swells: each crest is sharpened, lit along the top and capped with foam where it peaks
    const NL=7;
    for(let L=0;L<NL;L++){const y0=hz+h*(.03+L*L*.0122+L*.02),A=(3.5+L*L*1.4)*u,len=(24+L*13)*u,sp=.7+L*.22,off=L*1.9,pts=[];
      // sharp crests, long flat troughs; sets of bigger and smaller waves along each line
      for(let x=-12;x<=w+12;x+=8){const th=x/len-t*sp+off+Math.sin(x/(len*4.3)+L*1.3)*1.1,s=Math.sin(th),env=.5+.5*Math.sin(x/(len*5.7)+t*.21+L*2.2),cr=s>0?Math.pow(s,1.9):s*.3;pts.push([x,y0-A*cr*(.35+.65*env)+Math.sin(x/(len*2.9)+t*.3+L*2)*A*.25,s*(.4+.6*env)])}
      const g=c.createLinearGradient(0,y0-A,0,y0+A*1.6+46*u);g.addColorStop(0,`hsl(${188+L*2},${62+L*2}%,${60-L*3.4}%)`);g.addColorStop(.3,`hsl(${197+L*2},66%,${42-L*2.6}%)`);g.addColorStop(1,`hsl(${207+L},72%,${25-L*1.6}%)`);
      c.fillStyle=g;c.beginPath();c.moveTo(-12,h);for(const p of pts)c.lineTo(p[0],p[1]);c.lineTo(w+12,h);c.fill();
      c.strokeStyle=`rgba(210,245,255,${.2+L*.035})`;c.lineWidth=1+L*.25;c.beginPath();for(const p of pts)c.lineTo(p[0],p[1]);c.stroke();
      // foam: a ragged white cap on each crest
      c.fillStyle=`rgba(255,255,255,${.66+L*.045})`;let seg=null;const flush=()=>{if(seg&&seg.length>1){c.beginPath();c.moveTo(seg[0][0],seg[0][1]);for(const p of seg)c.lineTo(p[0],p[1]-1);for(let i=seg.length-1;i>=0;i--){const p=seg[i],k=i/(seg.length-1);c.lineTo(p[0],p[1]+(1.6+L*1.5)*u*Math.sin(k*Math.PI)*(.65+.5*Math.sin(p[0]*.37+L+t*2)))}c.fill()}seg=null};
      for(const p of pts){if(p[2]>.55)(seg=seg||[]).push(p);else flush()}flush();
      // streaks of foam sliding down the back of the swell
      if(L>=1){c.fillStyle=`rgba(255,255,255,${.14+L*.03})`;const n=8+L*4;for(let i=0;i<n;i++){const x=((i*131.7+L*57+t*(8+L*5))%(w+40))-20,p=pts[Math.max(0,Math.min(pts.length-1,Math.round((x+12)/8)))];c.beginPath();c.ellipse(x,p[1]+(5+((i*7)%5)*3.2+L*2.2)*u,(5+L*2.4)*u*(.6+((i*13)%7)/9),(.8+L*.22)*u,0,0,7);c.fill()}}
      // rocks stand in the fifth swell and throw spray when a crest hits them
      if(L===4){const rx=w*(w<700?.14:.12),ry=y0+10*u,s=u*1.1;const hit=Math.sin(rx/len-t*sp+off+.4);
        if(hit>.9&&this.sp.length<70)for(let k=0;k<5;k++)this.sp.push({x:rx+rr(-34,24)*s,y:ry-rr(8,30)*s,vx:rr(-50,50)*s,vy:rr(-170,-70)*s,l:1});
        c.fillStyle="#262c44";c.beginPath();c.moveTo(rx-70*s,ry+30*s);c.lineTo(rx-52*s,ry-18*s);c.lineTo(rx-26*s,ry-44*s);c.lineTo(rx+4*s,ry-30*s);c.lineTo(rx+22*s,ry-52*s);c.lineTo(rx+50*s,ry-14*s);c.lineTo(rx+72*s,ry+30*s);c.fill();
        c.fillStyle="#3a4466";c.beginPath();c.moveTo(rx-26*s,ry-44*s);c.lineTo(rx+4*s,ry-30*s);c.lineTo(rx-8*s,ry+6*s);c.lineTo(rx-40*s,ry-6*s);c.fill();c.beginPath();c.moveTo(rx+22*s,ry-52*s);c.lineTo(rx+50*s,ry-14*s);c.lineTo(rx+28*s,ry-8*s);c.fill();
        c.fillStyle="rgba(255,255,255,.75)";for(let k=0;k<9;k++){c.beginPath();c.ellipse(rx-66*s+k*17*s,ry+22*s+Math.sin(t*3+k)*3*s,11*s,4*s,0,0,7);c.fill()}
        this.sp=this.sp.filter(p=>(p.l-=dt*.9)>0);for(const p of this.sp){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=260*s*dt;c.fillStyle=`rgba(255,255,255,${p.l*.85})`;c.beginPath();c.arc(p.x,p.y,(1.4+p.l*2.2)*s,0,7);c.fill()}}
    }
  }};
/* ===== 햇살 비치는 바닷속: a sunken ship, corals of many kinds, a turtle, jellyfish, a ray, a shark, schools of fish ===== */
SCENES.deep={
  init(w,h){
    const u=this.u=uOf(h),R=stRand(97),A=area(w,h);
    this.bub=many(Math.round(26*A),()=>({x:rr(0,w),y:rr(0,h),r:rr(1.5,5),v:rr(20,50),ph:rr(0,6)}));this.dust=many(60,()=>({x:rr(0,w),y:rr(0,h),r:rr(.5,1.4)}));
    const kinds=["clown","tang","angel","butter","clown","tang","angel","butter"];this.fish=many(Math.round(7*A)+3,i=>({k:kinds[i%8],x:rr(0,w),y:rr(h*.28,h*.78),v:rr(18,44)*(Math.random()<.5?-1:1),s:rr(.75,1.25),ph:rr(0,6)}));
    this.school=many(16,i=>({dx:rr(-70,70),dy:rr(-26,26),ph:rr(0,6)}));
    this.jel=many(w<700?2:3,i=>({x:w*(.16+i*.3)+rr(-30,30),y:rr(h*.2,h*.5),ph:rr(0,6),s:rr(.8,1.2),c:["255,150,200","190,160,255","150,220,255"][i%3]}));
    this.kelp=many(Math.max(5,Math.round(w/(150*u))),i=>({x:R(0,w),len:R(120,260)*u,ph:R(0,6),c:i%2?"#2e8b57":"#3a9c5f"}));
    this.ship={x:w*(w<700?.62:.63),y:h*.9,s:u*(w<700?.72:1.15)};this.an=[{x:w*.22,y:h*.93},{x:w*.9,y:h*.94}];
    this.L=stLayer(w,h,c=>{
      c.fillStyle=skyGrad(c,h,[[0,"#6fd8f2"],[.2,"#1f97c6"],[.62,"#0b547f"],[1,"#052a45"]]);c.fillRect(0,0,w,h);
      // far rocks in the blue
      c.fillStyle="rgba(8,50,80,.55)";c.beginPath();c.moveTo(0,h);for(let x=0;x<=w+40;x+=40)c.lineTo(x,h*.72-Math.abs(Math.sin(x/170+1))*h*.14-Math.sin(x/53)*10);c.lineTo(w,h);c.fill();
      c.fillStyle="rgba(6,40,66,.7)";c.beginPath();c.moveTo(0,h);for(let x=0;x<=w+40;x+=30)c.lineTo(x,h*.8-Math.abs(Math.sin(x/120+2.4))*h*.08-Math.sin(x/37)*6);c.lineTo(w,h);c.fill();
      {const dg=c.createLinearGradient(0,h*.35,0,h);dg.addColorStop(0,"rgba(4,30,56,0)");dg.addColorStop(1,"rgba(4,30,56,.38)");c.fillStyle=dg;c.fillRect(0,h*.35,w,h*.65)}
      // sand with ripples
      const sg=c.createLinearGradient(0,h*.86,0,h);sg.addColorStop(0,"#d9c08a");sg.addColorStop(1,"#a88f5e");c.fillStyle=sg;c.beginPath();c.moveTo(0,h);for(let x=0;x<=w+20;x+=20)c.lineTo(x,h*.9+Math.sin(x/120)*10);c.lineTo(w,h);c.fill();
      c.strokeStyle="rgba(120,95,50,.35)";c.lineWidth=1.2;for(let r=0;r<5;r++){c.beginPath();for(let x=0;x<=w;x+=14)c.lineTo(x,h*.925+r*h*.016+Math.sin(x/46+r*1.7)*3);c.stroke()}
      // the sunken ship, heeled over and half buried
      {const s=this.ship.s,x=this.ship.x,y=this.ship.y;c.save();c.translate(x,y);c.rotate(-.13);
        c.strokeStyle="#3a2414";c.lineWidth=7*s;c.lineCap="round";c.beginPath();c.moveTo(-30*s,-70*s);c.lineTo(-52*s,-200*s);c.stroke();c.lineWidth=4*s;c.beginPath();c.moveTo(-70*s,-150*s);c.lineTo(-22*s,-166*s);c.stroke();
        c.beginPath();c.moveTo(70*s,-66*s);c.lineTo(84*s,-128*s);c.lineTo(112*s,-104*s);c.stroke();
        c.fillStyle="rgba(214,200,170,.5)";c.beginPath();c.moveTo(-68*s,-150*s);c.quadraticCurveTo(-58*s,-120*s,-74*s,-96*s);c.lineTo(-60*s,-100*s);c.quadraticCurveTo(-48*s,-112*s,-40*s,-98*s);c.lineTo(-30*s,-158*s);c.fill();
        c.fillStyle="#3a2414";c.fillRect(-64*s,-214*s,24*s,12*s);
        const hg=c.createLinearGradient(0,-80*s,0,20*s);hg.addColorStop(0,"#6b4426");hg.addColorStop(1,"#3a2212");c.fillStyle=hg;c.beginPath();c.moveTo(-170*s,-78*s);c.lineTo(-128*s,-70*s);c.lineTo(-110*s,-58*s);c.lineTo(-84*s,-72*s);c.lineTo(-20*s,-70*s);c.lineTo(0,-52*s);c.lineTo(24*s,-68*s);c.lineTo(118*s,-70*s);c.lineTo(170*s,-104*s);c.lineTo(184*s,-100*s);c.quadraticCurveTo(160*s,-10*s,96*s,14*s);c.lineTo(-104*s,14*s);c.quadraticCurveTo(-158*s,0,-170*s,-78*s);c.fill();
        c.strokeStyle="rgba(30,16,6,.6)";c.lineWidth=1.3*s;for(let k=1;k<6;k++){c.beginPath();c.moveTo(-164*s+k*5*s,-70*s+k*14*s);c.quadraticCurveTo(0,-62*s+k*17*s,170*s-k*14*s,-92*s+k*17*s);c.stroke()}
        for(let k=0;k<9;k++){c.beginPath();c.moveTo(-140*s+k*36*s,-70*s);c.lineTo(-136*s+k*34*s,10*s);c.stroke()}
        // a hole with the ribs showing
        c.fillStyle="#150b05";c.beginPath();c.moveTo(-12*s,-42*s);c.lineTo(34*s,-48*s);c.lineTo(54*s,-22*s);c.lineTo(30*s,-2*s);c.lineTo(-6*s,-8*s);c.lineTo(-22*s,-24*s);c.fill();c.strokeStyle="#7d5230";c.lineWidth=3*s;for(let k=0;k<4;k++){c.beginPath();c.moveTo(-6*s+k*14*s,-44*s);c.quadraticCurveTo(-12*s+k*14*s,-24*s,-2*s+k*13*s,-5*s);c.stroke()}
        for(let k=0;k<3;k++){const px=-120*s+k*34*s,py=-40*s+k*3*s;c.fillStyle="#150b05";c.beginPath();c.arc(px,py,7*s,0,7);c.fill();c.strokeStyle="#b08a3a";c.lineWidth=2*s;c.stroke()}
        c.fillStyle="#7d5230";c.fillRect(120*s,-108*s,60*s,7*s);c.strokeStyle="#7d5230";c.lineWidth=3*s;for(let k=0;k<5;k++){c.beginPath();c.moveTo(126*s+k*12*s,-104*s);c.lineTo(124*s+k*12*s,-86*s);c.stroke()}
        // weed and barnacles on the planks
        for(let k=0;k<26;k++){const px=R(-150,150)*s,py=R(-60,6)*s;c.fillStyle=`rgba(${R(40,70)},${R(120,160)},${R(70,100)},.55)`;c.beginPath();c.ellipse(px,py,R(4,12)*s,R(2,5)*s,R(0,3),0,7);c.fill()}
        c.restore();
        // anchor and chain, a chest of gold
        const ax=x-190*s,ay=y+2*s;c.strokeStyle="#5d6470";c.lineWidth=5*s;c.lineCap="round";c.beginPath();c.moveTo(ax,ay-58*s);c.lineTo(ax+8*s,ay-4*s);c.moveTo(ax-18*s,ay-22*s);c.quadraticCurveTo(ax+10*s,ay+12*s,ax+34*s,ay-16*s);c.moveTo(ax-10*s,ay-46*s);c.lineTo(ax+10*s,ay-48*s);c.stroke();c.lineWidth=2.4*s;c.beginPath();c.arc(ax-1*s,ay-64*s,6*s,0,7);c.stroke();
        c.setLineDash([5*s,4*s]);c.beginPath();c.moveTo(ax+2*s,ay-70*s);c.quadraticCurveTo(ax+50*s,ay-110*s,x-150*s,y-66*s);c.stroke();c.setLineDash([]);
        const cx=x+150*s,cy=y+16*s;this.chest={x:cx,y:cy-22*s,s};c.fillStyle="#f2c744";for(let k=0;k<14;k++){c.beginPath();c.ellipse(cx+R(-30,30)*s,cy-20*s+R(-6,6)*s,5*s,2.4*s,0,0,7);c.fill()}
        c.fillStyle="#6b3d1c";c.fillRect(cx-26*s,cy-20*s,52*s,24*s);c.fillStyle="#b08a3a";c.fillRect(cx-26*s,cy-12*s,52*s,3*s);c.fillRect(cx-3*s,cy-20*s,6*s,24*s);
        c.save();c.translate(cx-26*s,cy-20*s);c.rotate(-.75);c.fillStyle="#7d4a24";c.beginPath();c.moveTo(0,0);c.lineTo(52*s,0);c.quadraticCurveTo(52*s,-18*s,26*s,-18*s);c.quadraticCurveTo(0,-18*s,0,0);c.fill();c.fillStyle="#b08a3a";c.fillRect(22*s,-18*s,6*s,18*s);c.restore();
        for(let k=0;k<9;k++){c.fillStyle=k%3===0?"#ff6b9a":k%3===1?"#7fe0ff":"#f6dc6a";c.beginPath();c.arc(cx-20*s+k*5*s,cy-23*s-Math.sin(k*1.3)*3*s,2.4*s,0,7);c.fill()}}
      // rocks
      for(let i=0;i<7;i++){const x=R(0,w),y=h*.93+R(0,30)*u,r=R(12,30)*u;c.fillStyle=`rgb(${Math.round(R(60,90))},${Math.round(R(80,105))},${Math.round(R(110,130))})`;c.beginPath();c.ellipse(x,y,r*1.4,r*.8,0,Math.PI,0);c.fill()}
      // corals: branching, brain, tubes, fans
      const N=Math.max(6,Math.round(w/(130*u)));for(let i=0;i<N;i++){const x=w*(i+.5)/N+R(-30,30)*u,y=h*.94+R(-6,16)*u,s=R(.8,1.3)*u,k=i%4;if(Math.abs(x-this.ship.x)<150*this.ship.s&&k!==1)continue;
        if(k===0){c.strokeStyle=["#ff7a9c","#ff9a5c","#ffd25c"][i%3];c.lineCap="round";stBranch(c,stRand(100+i),x,y,-1.57,30*s,7*s,4,[],.1)}
        else if(k===1){const g=c.createRadialGradient(x-6*s,y-18*s,2,x,y-8*s,30*s);g.addColorStop(0,"#ffb3c6");g.addColorStop(1,"#c85a7c");c.fillStyle=g;c.beginPath();c.ellipse(x,y,30*s,24*s,0,Math.PI,0);c.fill();c.strokeStyle="rgba(120,30,60,.5)";c.lineWidth=1.5*s;for(let r=0;r<4;r++){c.beginPath();for(let q=0;q<=10;q++){const a=Math.PI+q/10*Math.PI,rr2=(26-r*6)*s+Math.sin(q*2.6+r)*2.4*s;c.lineTo(x+Math.cos(a)*rr2,y+Math.sin(a)*rr2*.8)}c.stroke()}}
        else if(k===2){for(let q=0;q<5;q++){const tx=x+(q-2)*9*s,th=(26+((q*7)%5)*9)*s,col=["#b07aff","#ffd25c","#7fe0c8"][i%3];c.fillStyle=col;rrect(c,tx-4.5*s,y-th,9*s,th,4*s);c.fill();c.fillStyle="rgba(20,10,40,.55)";c.beginPath();c.ellipse(tx,y-th+2*s,3.2*s,1.8*s,0,0,7);c.fill()}}
        else{c.strokeStyle="#e0484e";c.lineWidth=1.3*s;c.lineCap="round";for(let q=0;q<13;q++){const a=-Math.PI*.9+q/12*Math.PI*.8;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(a)*20*s,y+Math.sin(a)*26*s,x+Math.cos(a)*36*s,y+Math.sin(a)*48*s);c.stroke()}c.strokeStyle="rgba(224,72,78,.5)";for(let r=1;r<4;r++){c.beginPath();c.arc(x,y,r*13*s,-Math.PI*.9,-Math.PI*.1);c.stroke()}}}
      // starfish and shells
      for(let i=0;i<5;i++){const x=R(0,w),y=h*.955+R(0,24)*u,s=R(6,10)*u,rot=R(0,6);c.fillStyle=i%2?"#ff8a5c":"#ffb35c";c.beginPath();for(let k=0;k<10;k++){const a=rot+k*Math.PI/5,r=k%2?s*.42:s;c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r*.7)}c.fill()}
      for(let i=0;i<4;i++){const x=R(0,w),y=h*.965+R(0,18)*u,s=R(5,8)*u;c.fillStyle="#f6e6d2";c.beginPath();c.arc(x,y,s,Math.PI,0);c.fill();c.strokeStyle="rgba(150,110,80,.6)";c.lineWidth=.8;for(let k=1;k<5;k++){c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(Math.PI+k*Math.PI/5)*s,y+Math.sin(Math.PI+k*Math.PI/5)*s);c.stroke()}}
    });
  },
  fishDraw(c,k,s,t,ph){
    const wg=Math.sin(t*10+ph)*.3;
    if(k==="clown"){c.fillStyle="#ff7a1c";c.beginPath();c.ellipse(0,0,15*s,8.5*s,0,0,7);c.fill();c.beginPath();c.moveTo(-12*s,0);c.lineTo(-22*s,-8*s+wg*8*s);c.lineTo(-22*s,8*s+wg*8*s);c.fill();c.fillStyle="#fff";for(const x of [-7,1.5,9]){c.beginPath();c.ellipse(x*s,0,1.9*s,(8-Math.abs(x)*.28)*s,0,0,7);c.fill()}c.fillStyle="#ff7a1c";c.beginPath();c.ellipse(-1*s,-8*s,6*s,3*s,0,Math.PI,0);c.fill()}
    else if(k==="tang"){c.fillStyle="#2a6fe0";c.beginPath();c.ellipse(0,0,16*s,10*s,0,0,7);c.fill();c.fillStyle="#122a66";c.beginPath();c.moveTo(8*s,-5*s);c.quadraticCurveTo(-6*s,-9*s,-12*s,-2*s);c.quadraticCurveTo(-2*s,-3*s,4*s,2*s);c.fill();c.fillStyle="#ffd43a";c.beginPath();c.moveTo(-13*s,0);c.lineTo(-23*s,-8*s+wg*8*s);c.lineTo(-23*s,8*s+wg*8*s);c.fill()}
    else if(k==="angel"){c.fillStyle="#ffd95a";c.beginPath();c.moveTo(14*s,0);c.quadraticCurveTo(2*s,-10*s,-4*s,-24*s);c.quadraticCurveTo(-6*s,-8*s,-12*s,0);c.quadraticCurveTo(-6*s,8*s,-4*s,24*s);c.quadraticCurveTo(2*s,10*s,14*s,0);c.fill();c.fillStyle="#1c1c2a";for(const x of [6,0,-6]){c.fillRect(x*s-1*s,-9*s,2*s,18*s)}c.fillStyle="#ffd95a";c.beginPath();c.moveTo(-11*s,0);c.lineTo(-19*s,-6*s+wg*6*s);c.lineTo(-19*s,6*s+wg*6*s);c.fill()}
    else{c.fillStyle="#fff2a8";c.beginPath();c.ellipse(0,0,13*s,10*s,0,0,7);c.fill();c.fillStyle="#f29b1c";c.beginPath();c.ellipse(-3*s,0,5*s,9.4*s,0,0,7);c.fill();c.fillStyle="#1c1c2a";c.fillRect(6*s,-7*s,2.4*s,14*s);c.fillStyle="#fff2a8";c.beginPath();c.moveTo(-11*s,0);c.lineTo(-19*s,-6*s+wg*6*s);c.lineTo(-19*s,6*s+wg*6*s);c.fill()}
    c.fillStyle="#fff";c.beginPath();c.arc(9.5*s,-2.4*s,2.2*s,0,7);c.fill();c.fillStyle="#12202e";c.beginPath();c.arc(10*s,-2.4*s,1.1*s,0,7);c.fill();
  },
  draw(c,t,dt,w,h){
    const u=this.u;c.drawImage(this.L,0,0,w,h);
    c.strokeStyle="rgba(255,255,255,.35)";c.lineWidth=2;for(let k=0;k<3;k++){c.beginPath();for(let x=0;x<=w;x+=12)c.lineTo(x,8+k*7+Math.sin(x/40+t*2+k)*3);c.stroke()}
    // far away: a shark and a ray, only shapes in the blue
    {const p=(t%47)/47,x=w+200*u-p*(w+400*u),y=h*.3+Math.sin(t*.4)*20*u,s=u*1.5,wg=Math.sin(t*3)*6*s;c.fillStyle="rgba(6,40,70,.42)";c.beginPath();c.moveTo(x-70*s,y);c.quadraticCurveTo(x-30*s,y-17*s,x+40*s,y-6*s);c.lineTo(x+78*s,y-22*s+wg);c.lineTo(x+66*s,y+wg*.4);c.lineTo(x+80*s,y+16*s+wg);c.lineTo(x+40*s,y+5*s);c.quadraticCurveTo(x-30*s,y+13*s,x-70*s,y);c.fill();c.beginPath();c.moveTo(x-14*s,y-13*s);c.lineTo(x+2*s,y-36*s);c.lineTo(x+12*s,y-11*s);c.fill();c.beginPath();c.moveTo(x-26*s,y+8*s);c.lineTo(x-12*s,y+26*s);c.lineTo(x-4*s,y+9*s);c.fill()}
    {const p=((t+20)%58)/58,x=-220*u+p*(w+440*u),y=h*.2+Math.sin(t*.5+2)*26*u,s=u*1.3,fl=Math.sin(t*1.8)*18*s;c.fillStyle="rgba(8,46,78,.4)";c.beginPath();c.moveTo(x+46*s,y);c.quadraticCurveTo(x+10*s,y-14*s,x-10*s,y-46*s+fl);c.quadraticCurveTo(x-22*s,y-8*s,x-44*s,y);c.quadraticCurveTo(x-22*s,y+8*s,x-10*s,y+46*s-fl);c.quadraticCurveTo(x+10*s,y+14*s,x+46*s,y);c.fill();c.strokeStyle="rgba(8,46,78,.4)";c.lineWidth=2*s;c.beginPath();c.moveTo(x-44*s,y);c.quadraticCurveTo(x-80*s,y+Math.sin(t*2)*8*s,x-112*s,y+Math.sin(t*2+1)*12*s);c.stroke()}
    {c.save();c.globalCompositeOperation="lighter";c.lineWidth=1.6;for(let k=0;k<7;k++){const y=h*(.9+k*.016);c.strokeStyle=`rgba(210,245,255,${.1+.05*Math.sin(t*1.3+k)})`;c.beginPath();for(let x=0;x<=w;x+=14)c.lineTo(x,y+Math.sin(x/38+t*1.4+k*1.9)*4+Math.sin(x/17-t*.9+k)*2);c.stroke()}c.restore()}
    // shafts of sunlight
    c.save();c.globalCompositeOperation="lighter";for(let i=0;i<7;i++){const x0=w*(.05+i*.15)+Math.sin(t*.4+i)*40,a=.06+.04*Math.sin(t*.9+i*1.3);const g=c.createLinearGradient(0,0,0,h*.9);g.addColorStop(0,`rgba(255,255,220,${a*2})`);g.addColorStop(1,"rgba(255,255,220,0)");c.fillStyle=g;c.beginPath();c.moveTo(x0,0);c.lineTo(x0+50,0);c.lineTo(x0+170+Math.sin(t*.3+i)*30,h*.9);c.lineTo(x0+40+Math.sin(t*.3+i)*30,h*.9);c.fill()}c.restore();
    for(const d of this.dust){c.fillStyle="rgba(255,255,255,.25)";c.fillRect((d.x+t*3)%w,(d.y+Math.sin(t+d.x)*4)%h,d.r,d.r)}
    // kelp with blades
    for(const k of this.kelp){const base=h*.95,n=10;c.strokeStyle=k.c;c.lineWidth=4*u;c.lineCap="round";c.beginPath();c.moveTo(k.x,base);const pts=[];for(let i=1;i<=n;i++){const px=k.x+Math.sin(t*1.1+i*.55+k.ph)*i*2.4*u,py=base-k.len*i/n;pts.push([px,py]);c.lineTo(px,py)}c.stroke();c.fillStyle=k.c;for(let i=1;i<pts.length;i+=1){const [px,py]=pts[i],d=i%2?1:-1,a=Math.sin(t*1.3+i+k.ph)*.3;c.save();c.translate(px,py);c.rotate(d*(.9+a));c.beginPath();c.ellipse(0,-11*u,3.4*u,12*u,0,0,7);c.fill();c.restore()}}
    // anemones with a clownfish each
    for(const a of this.an){for(let k=0;k<11;k++){const ang=-Math.PI/2+(k-5)*.2+Math.sin(t*1.6+k)*.14,len=(26+(k%3)*6)*u;c.strokeStyle=k%2?"#ff8fb8":"#ffb3d0";c.lineWidth=4.5*u;c.lineCap="round";c.beginPath();c.moveTo(a.x+(k-5)*3*u,a.y);c.quadraticCurveTo(a.x+(k-5)*4*u+Math.cos(ang)*len*.5,a.y+Math.sin(ang)*len*.6,a.x+(k-5)*3*u+Math.cos(ang)*len,a.y+Math.sin(ang)*len);c.stroke();c.fillStyle="#fff0f6";c.beginPath();c.arc(a.x+(k-5)*3*u+Math.cos(ang)*len,a.y+Math.sin(ang)*len,2.4*u,0,7);c.fill()}
      const fx=a.x+Math.sin(t*.9+a.x)*26*u,fy=a.y-46*u+Math.sin(t*1.7+a.x)*8*u,d=Math.cos(t*.9+a.x)>0?1:-1;c.save();c.translate(fx,fy);c.scale(d,1);this.fishDraw(c,"clown",u*.8,t,a.x);c.restore()}
    // a school keeps together and turns as one
    {const cx=w*.5+Math.sin(t*.21)*w*.36,cy=h*.42+Math.sin(t*.33+1)*h*.13,d=Math.cos(t*.21)>0?1:-1;for(const f of this.school){const x=cx+f.dx*u+Math.sin(t*1.4+f.ph)*8*u,y=cy+f.dy*u+Math.cos(t*1.7+f.ph)*5*u,s=u*.5,wg=Math.sin(t*12+f.ph)*3*s;c.fillStyle="#bfe9ff";c.beginPath();c.ellipse(x,y,11*s,4*s,0,0,7);c.fill();c.beginPath();c.moveTo(x-d*9*s,y);c.lineTo(x-d*17*s,y-5*s+wg);c.lineTo(x-d*17*s,y+5*s+wg);c.fill();c.fillStyle="rgba(20,60,100,.7)";c.fillRect(x+d*5*s,y-1.6*s,1.8*s,1.8*s)}}
    for(const f of this.fish){f.x+=f.v*dt;if(f.x>w+60)f.x=-60;if(f.x<-60)f.x=w+60;const y=f.y+Math.sin(t*1.5+f.ph)*10;c.save();c.translate(f.x,y);c.scale(f.v>0?1:-1,1);this.fishDraw(c,f.k,f.s*u,t,f.ph);c.restore()}
    // the turtle
    {const p=((t+6)%52)/52,x=-120*u+p*(w+240*u),y=h*.34+Math.sin(t*.6)*30*u,s=u*1.25,fl=Math.sin(t*2.2);c.save();c.translate(x,y);c.rotate(Math.sin(t*.6)*.08);
      c.fillStyle="#6fae5a";c.save();c.translate(16*s,-8*s);c.rotate(-.7+fl*.5);c.beginPath();c.ellipse(10*s,0,20*s,6*s,0,0,7);c.fill();c.restore();c.save();c.translate(14*s,8*s);c.rotate(.6-fl*.4);c.beginPath();c.ellipse(9*s,0,17*s,5.5*s,0,0,7);c.fill();c.restore();
      c.save();c.translate(-20*s,6*s);c.rotate(2.5+fl*.3);c.beginPath();c.ellipse(6*s,0,11*s,4.5*s,0,0,7);c.fill();c.restore();c.beginPath();c.ellipse(36*s,-2*s,9.5*s,7*s,0,0,7);c.fill();c.fillStyle="#1c2a1c";c.beginPath();c.arc(40*s,-4*s,1.5*s,0,7);c.fill();
      const g=c.createRadialGradient(-2*s,-6*s,2,0,0,30*s);g.addColorStop(0,"#5f8f3a");g.addColorStop(1,"#2f5a26");c.fillStyle=g;c.beginPath();c.ellipse(0,0,29*s,19*s,0,0,7);c.fill();
      c.strokeStyle="rgba(210,235,160,.55)";c.lineWidth=1.3*s;c.beginPath();c.ellipse(0,0,13*s,8*s,0,0,7);c.stroke();for(let k=0;k<6;k++){const a=k*Math.PI/3;c.beginPath();c.moveTo(Math.cos(a)*13*s,Math.sin(a)*8*s);c.lineTo(Math.cos(a)*28*s,Math.sin(a)*18*s);c.stroke()}c.restore()}
    // jellyfish
    for(const j of this.jel){const pulse=.5+.5*Math.sin(t*2+j.ph),s=j.s*u,x=j.x+Math.sin(t*.3+j.ph)*30*u,y=j.y+Math.sin(t*.45+j.ph)*h*.12-pulse*6*u,bw=(26-pulse*4)*s,bh=(20+pulse*4)*s;
      const g=c.createRadialGradient(x,y,2,x,y,bw*2.4);g.addColorStop(0,`rgba(${j.c},.22)`);g.addColorStop(1,`rgba(${j.c},0)`);c.fillStyle=g;c.fillRect(x-bw*2.4,y-bw*2.4,bw*4.8,bw*4.8);
      c.strokeStyle=`rgba(${j.c},.55)`;c.lineWidth=1.5*s;c.lineCap="round";for(let k=0;k<7;k++){const tx=x+(k-3)*bw*.26;c.beginPath();c.moveTo(tx,y);for(let q=1;q<=8;q++)c.lineTo(tx+Math.sin(t*2.4+q*.8+k+j.ph)*(3+q*.7)*s,y+q*(7+pulse*2)*s);c.stroke()}
      c.fillStyle=`rgba(${j.c},.62)`;c.beginPath();c.moveTo(x-bw,y);c.quadraticCurveTo(x-bw,y-bh*1.5,x,y-bh*1.5);c.quadraticCurveTo(x+bw,y-bh*1.5,x+bw,y);for(let k=0;k<5;k++){const xx=x+bw-k*bw*.4;c.quadraticCurveTo(xx-bw*.2,y+5*s,xx-bw*.4,y)}c.fill();
      c.fillStyle="rgba(255,255,255,.45)";c.beginPath();c.ellipse(x-bw*.3,y-bh*.9,bw*.26,bh*.34,-.4,0,7);c.fill()}
    // a crab on the sand
    {const p=(t%30)/30,x=p<.5?w*.1+p*2*w*.5:w*.6-(p-.5)*2*w*.5,y=h*.965,s=u,st=Math.sin(t*12);c.strokeStyle="#c8322a";c.lineWidth=2.2*s;c.lineCap="round";for(let k=0;k<3;k++)for(const d of [-1,1]){c.beginPath();c.moveTo(x+d*8*s,y);c.lineTo(x+d*(15+k*3)*s,y-4*s+(k%2?st:-st)*2*s);c.lineTo(x+d*(19+k*3)*s,y+5*s);c.stroke()}
      c.fillStyle="#e0483a";c.beginPath();c.ellipse(x,y-2*s,12*s,7.5*s,0,0,7);c.fill();for(const d of [-1,1]){c.beginPath();c.moveTo(x+d*9*s,y-6*s);c.lineTo(x+d*17*s,y-13*s);c.stroke();c.beginPath();c.arc(x+d*19*s,y-15*s,4*s,0,7);c.fill();c.fillStyle="#fff";c.beginPath();c.arc(x+d*4*s,y-10*s,2.2*s,0,7);c.fill();c.fillStyle="#1a1a1a";c.beginPath();c.arc(x+d*4*s,y-10.4*s,1*s,0,7);c.fill();c.fillStyle="#e0483a"}}
    // gold glints, and bubbles (a steady stream from the chest)
    if(this.chest)for(let i=0;i<5;i++){const a=Math.max(0,Math.sin(t*3.3+i*1.7)),x=this.chest.x+(i-2)*11*this.chest.s,y=this.chest.y-Math.sin(i*2)*4*this.chest.s;c.fillStyle=`rgba(255,250,200,${a})`;c.fillRect(x-.8,y-5*a,1.6,10*a);c.fillRect(x-5*a,y-.8,10*a,1.6)}
    c.strokeStyle="rgba(255,255,255,.55)";c.lineWidth=1;
    if(this.chest)for(let i=0;i<6;i++){const p=((t*.35+i/6)%1),x=this.chest.x+Math.sin(p*9+i)*8*u,y=this.chest.y-p*h*.5;c.globalAlpha=1-p;c.beginPath();c.arc(x,y,(1.5+p*4)*u,0,7);c.stroke()}c.globalAlpha=1;
    for(const b of this.bub){b.y-=b.v*dt;if(b.y<10){b.y=h;b.x=rr(0,w)}c.beginPath();c.arc(b.x+Math.sin(t*2+b.ph)*4,b.y,b.r,0,7);c.stroke()}
  }};
/* ===== 벚꽃 바람: one great old cherry tree spreading over the whole view, petals streaming in the wind ===== */
SCENES.sakura={
  init(w,h){
    const u=this.u=uOf(h),R=stRand(203);
    this.p=many(Math.round(70*area(w,h)),()=>this.np(w,h,true));this.gust=0;this.nextG=4;
    // behind the tree: sky, hills, a far row of cherry trees, a pond, the grass
    this.L=stLayer(w,h,c=>{
      c.fillStyle=skyGrad(c,h,[[0,"#a9d4f7"],[.5,"#dcecfb"],[.72,"#f8e6ef"],[1,"#f3d3e0"]]);c.fillRect(0,0,w,h);
      {const sx=w*.84,sy=h*.12,sg=c.createRadialGradient(sx,sy,6,sx,sy,300*u);sg.addColorStop(0,"rgba(255,253,235,.95)");sg.addColorStop(.1,"rgba(255,246,215,.6)");sg.addColorStop(1,"rgba(255,246,215,0)");c.fillStyle=sg;c.fillRect(0,0,w,h*.7)}
      for(let i=0;i<5;i++)stCloud(c,R(0,w),R(h*.05,h*.3),R(55,110)*u,R,"255,255,255","186,180,214");
      stHill(c,w,h,h*.62,26,330,"#dbe8f2","#bcd0e0",.6);stHill(c,w,h,h*.68,20,240,"#cfe6d0","#a6cdb0",2.2);{const mg=c.createLinearGradient(0,h*.56,0,h*.72);mg.addColorStop(0,"rgba(246,232,240,0)");mg.addColorStop(1,"rgba(246,232,240,.6)");c.fillStyle=mg;c.fillRect(0,h*.56,w,h*.16)}
      // far cherry trees in bloom along the hill
      for(let x=-10;x<w+40;x+=R(34,60)*u){const y=h*.71+Math.sin(x/240+2.2)*14,s=R(.7,1.2)*u;c.fillStyle="#6b4a3a";c.fillRect(x-1.5*s,y-14*s,3*s,16*s);for(let k=0;k<6;k++){c.fillStyle=["#ffd3e2","#ffbcd3","#ffe4ee","#f7a9c4"][Math.floor(R(0,4))];c.beginPath();c.arc(x+R(-13,13)*s,y-22*s+R(-9,9)*s,R(7,12)*s,0,7);c.fill()}}
      stHill(c,w,h,h*.76,10,260,"#d2ecb8","#a2cf88",1);
      // a pond that mirrors the pink
      {const x=w*.66,y=h*.84,rx=w*.22,ry=h*.035;const g=c.createLinearGradient(0,y-ry,0,y+ry);g.addColorStop(0,"#bfe2f5");g.addColorStop(1,"#f6cfe0");c.fillStyle=g;c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);c.fill();c.strokeStyle="rgba(255,255,255,.7)";c.lineWidth=1;for(let k=0;k<5;k++){c.beginPath();c.ellipse(x+R(-.6,.6)*rx,y+R(-.5,.5)*ry,R(14,40)*u,2*u,0,0,7);c.stroke()}this.pond={x,y,rx,ry}}
      stHill(c,w,h,h*.88,8,240,"#bfe29e","#7fba62",1);
      {const bx=w*(w<700?.42:.36);c.fillStyle="rgba(40,80,40,.22)";c.beginPath();c.ellipse(bx+40*u,h*.975,Math.min(w*.42,430*u),30*u,0,0,7);c.fill()}
      for(let i=0;i<Math.round(260*area(w,h));i++){const y=R(h*.86,h),x=R(0,w),near=1-Math.min(1,Math.hypot((x-w*.3)/(w*.5),(y-h*.96)/(h*.12)));if(R()>.25+near*.75)continue;spetal(c,x,y,R(3,5.5)*u,R(0,6.28),["#fbc4d6","#ffd8e5","#f5a9c2"][Math.floor(R(0,3))],R(.5,1))}
      for(let i=0;i<60;i++){const x=R(0,w),y=R(h*.88,h);c.strokeStyle="rgba(90,150,70,.5)";c.lineWidth=1.2;c.beginPath();c.moveTo(x,y);c.lineTo(x+R(-3,3)*u,y-R(5,11)*u);c.stroke()}
    });
    // the tree itself (it sways a little, so it is its own layer)
    this.T=stLayer(w,h,c=>{
      const bx=w*(w<700?.42:.36),by=h*1.0,tips=[];c.lineCap="round";
      // roots and the thick, twisted trunk
      const tg=c.createLinearGradient(bx-50*u,0,bx+50*u,0);tg.addColorStop(0,"#2f1c16");tg.addColorStop(.45,"#5d3d30");tg.addColorStop(1,"#33201a");c.fillStyle=tg;
      c.beginPath();c.moveTo(bx-74*u,by);c.quadraticCurveTo(bx-38*u,by-22*u,bx-34*u,by-70*u);c.quadraticCurveTo(bx-40*u,by-150*u,bx-22*u,by-220*u);c.lineTo(bx+34*u,by-226*u);c.quadraticCurveTo(bx+22*u,by-140*u,bx+40*u,by-70*u);c.quadraticCurveTo(bx+46*u,by-22*u,bx+86*u,by);c.fill();
      c.strokeStyle="rgba(20,10,8,.45)";c.lineWidth=2*u;for(let k=0;k<7;k++){const ox=(k-3)*9*u;c.beginPath();c.moveTo(bx+ox*1.6,by-6*u);c.bezierCurveTo(bx+ox+R(-8,8)*u,by-70*u,bx+ox*.6+R(-8,8)*u,by-140*u,bx+ox*.5+6*u,by-216*u);c.stroke()}
      c.fillStyle="rgba(20,10,8,.5)";c.beginPath();c.ellipse(bx+4*u,by-120*u,7*u,12*u,.2,0,7);c.fill();c.fillStyle="rgba(255,225,200,.14)";c.beginPath();c.ellipse(bx-16*u,by-120*u,7*u,80*u,.05,0,7);c.fill();
      // boughs reaching wide to both sides and up
      c.strokeStyle="#3a241c";const RB=stRand(77),top=by-218*u;
      for(const [a,len,wd,bend] of [[-2.86,h*.15,20,-.2],[-2.35,h*.16,24,.1],[-1.85,h*.16,22,-.08],[-1.35,h*.16,22,.08],[-.85,h*.17,24,-.12],[-.4,h*.17,22,-.2],[-.12,h*.14,16,-.25]])stBranch(c,RB,bx+(Math.cos(a)*14+6)*u,top+10*u,a,len,wd*u,5,tips,bend);
      this.tips=tips;
      // blossom: deep shade first, then the body of the clouds, then sunlit tops
      const RC=stRand(11),cl=[];for(const [tx,ty,dep] of tips){const n=dep<=0?9:5;for(let k=0;k<n;k++){const a=RC(0,6.28),d=Math.sqrt(RC())*46*u;cl.push([tx+Math.cos(a)*d,ty+Math.sin(a)*d*.72,RC(9,21)*u])}}
      c.fillStyle="rgba(214,110,150,.5)";for(const [x,y,r] of cl){c.beginPath();c.arc(x+3*u,y+7*u,r*1.02,0,7);c.fill()}
      for(const [x,y,r] of cl){c.fillStyle=["#f9a8c4","#fbb6ce","#f79dbd"][Math.floor(RC(0,3))];c.beginPath();c.arc(x,y,r,0,7);c.fill()}
      for(const [x,y,r] of cl){c.fillStyle=["#ffd0e0","#ffdce8","#ffc5d9"][Math.floor(RC(0,3))];c.beginPath();c.arc(x-r*.22,y-r*.3,r*.68,0,7);c.fill()}
      for(const [x,y,r] of cl)if(RC()<.6){c.fillStyle="rgba(255,246,250,.85)";c.beginPath();c.arc(x-r*.34,y-r*.46,r*.3,0,7);c.fill()}
      // single five-petal flowers scattered over the clouds, a few dark twigs showing through
      const flower=(x,y,s)=>{for(let k=0;k<5;k++){const a=k*1.2566;spetal(c,x+Math.cos(a)*s*.9,y+Math.sin(a)*s*.9,s*.75,a+Math.PI/2,"#fff0f5")}c.fillStyle="#e86a9a";c.beginPath();c.arc(x,y,s*.3,0,7);c.fill()};
      for(const [x,y,r] of cl)if(RC()<.2)flower(x+RC(-r,r)*.6,y+RC(-r,r)*.6,RC(3,5)*u);
      // sprays of blossom drooping from the lower edge of the crown
      for(const [tx,ty,dep] of tips)if(dep<=0&&RC()<.035){const n=5+Math.floor(RC(0,5));for(let k=0;k<n;k++){const r=(9-k*.7)*u;c.fillStyle=k%2?"#ffc5d9":"#f9a8c4";c.beginPath();c.arc(tx+Math.sin(k*.9)*5*u,ty+k*11*u,r,0,7);c.fill()}}
    });
    // a bough hanging into the top-right corner, close to the eye
    this.F=stLayer(w,h,c=>{
      const RF=stRand(5),tips=[];c.strokeStyle="#33201a";c.lineCap="round";stBranch(c,RF,w*1.02,h*.04,2.7,h*.13,7*u,3,tips,.12);
      for(const [tx,ty] of tips)for(let k=0;k<5;k++){const x=tx+RF(-22,22)*u,y=ty+RF(-16,20)*u,s=RF(6,9)*u;for(let q=0;q<5;q++){const a=q*1.2566+k;spetal(c,x+Math.cos(a)*s*.9,y+Math.sin(a)*s*.9,s*.78,a+Math.PI/2,q%2?"#ffd3e2":"#ffe6ee")}c.fillStyle="#e2578c";c.beginPath();c.arc(x,y,s*.3,0,7);c.fill();c.fillStyle="#ffe58a";for(let q=0;q<5;q++){c.beginPath();c.arc(x+Math.cos(q*1.2566)*s*.42,y+Math.sin(q*1.2566)*s*.42,s*.07,0,7);c.fill()}}
    });
  },
  np(w,h,scatter){const t=this.tips&&this.tips.length?this.tips[Math.floor(Math.random()*this.tips.length)]:[w*.3,h*.3];return{x:scatter?rr(0,w):t[0]+rr(-40,40),y:scatter?rr(0,h):t[1]+rr(-20,30),s:rr(3.2,6.5),vx:rr(10,30),vy:rr(20,42),r:rr(0,6),vr:rr(-2,2),ph:rr(0,6),fs:rr(1.5,4)}},
  draw(c,t,dt,w,h){
    const u=this.u;c.drawImage(this.L,0,0,w,h);
    // ripples on the pond
    if(this.pond){const p=this.pond;c.strokeStyle="rgba(255,255,255,.55)";c.lineWidth=1;for(let k=0;k<3;k++){const q=((t*.25+k/3)%1);c.globalAlpha=1-q;c.beginPath();c.ellipse(p.x-p.rx*.3+k*p.rx*.3,p.y,q*46*u,q*9*u,0,0,7);c.stroke()}c.globalAlpha=1}
    this.nextG-=dt;if(this.nextG<=0){this.gust=1;this.nextG=rr(5,9)}this.gust=Math.max(0,this.gust-dt*.35);
    // the tree leans a touch with the wind
    const sw=Math.sin(t*.8)*1.6*u+this.gust*5*u;c.drawImage(this.T,sw*.5,Math.sin(t*.6)*.6*u,w,h);
    // petals: more come loose in a gust and stream across
    const emit=(this.gust>.2?46:5)*dt*area(w,h);for(let i=0;i<emit;i++)if(this.p.length<240)this.p.push(this.np(w,h,false));
    this.p=this.p.filter(p=>p.x<w+20&&p.y<h+20);
    for(const p of this.p){p.x+=(p.vx+this.gust*150+Math.sin(t*1.7+p.ph)*20)*dt;p.y+=(p.vy+Math.cos(t*1.3+p.ph)*10)*dt;p.r+=p.vr*dt*(1+this.gust*2);spetal(c,p.x,p.y,p.s*u,p.r,p.ph>3?"#ffc2d6":"#ffdbe7",Math.cos(t*p.fs+p.ph))}
    if(this.p.length<40)for(let i=0;i<5;i++)this.p.push(this.np(w,h,false));
    c.drawImage(this.F,-sw*1.4,Math.sin(t*.9)*1.5*u,w,h);
  }};
/* ===== 태엽 공방 (steampunk): meshing brass gear trains, a skeleton clock that shows the real time,
   the beating balance wheel of an automatic watch, pipes, gauges and steam ===== */
function stMetal(c,x,y,cols,a0){if(!c.createConicGradient){const g=c.createLinearGradient(x-100,y-100,x+100,y+100);cols.forEach((k,i)=>g.addColorStop(i/(cols.length-1),k));return g}const g=c.createConicGradient(a0||0,x,y);cols.forEach((k,i)=>g.addColorStop(i/(cols.length-1),k));return g}
function stGear(c,x,y,r,n,rot,o){
  // r is the pitch radius; teeth stand out by `th` and sink in by the same
  const th=o.th||Math.max(3,r*.11),ro=r+th*.55,ri=r-th*.6,st=Math.PI*2/n;
  c.save();c.translate(x,y);c.rotate(rot);c.globalAlpha=o.a===undefined?1:o.a;
  c.beginPath();for(let i=0;i<n;i++){const a=i*st;c.lineTo(Math.cos(a-st*.3)*ri,Math.sin(a-st*.3)*ri);c.lineTo(Math.cos(a-st*.16)*ro,Math.sin(a-st*.16)*ro);c.lineTo(Math.cos(a+st*.16)*ro,Math.sin(a+st*.16)*ro);c.lineTo(Math.cos(a+st*.3)*ri,Math.sin(a+st*.3)*ri)}c.closePath();
  // cut-outs between the spokes
  const sp=o.sp||5,rin=ri-r*.14,hub=Math.max(r*.2,5);
  if(r>16)for(let i=0;i<sp;i++){const a0=i*Math.PI*2/sp+.22,a1=(i+1)*Math.PI*2/sp-.22;c.moveTo(Math.cos(a0)*rin,Math.sin(a0)*rin);c.arc(0,0,rin,a0,a1);c.lineTo(Math.cos(a1-.1)*(hub+r*.1),Math.sin(a1-.1)*(hub+r*.1));c.arc(0,0,hub+r*.1,a1-.1,a0+.1,true);c.closePath()}
  const g=c.createRadialGradient(-r*.3,-r*.3,r*.1,0,0,ro);g.addColorStop(0,o.c0);g.addColorStop(.6,o.c1);g.addColorStop(1,o.c2);c.fillStyle=g;c.fill("evenodd");
  c.strokeStyle=o.edge||"rgba(40,22,8,.7)";c.lineWidth=Math.max(1,r*.025);c.stroke();
  c.beginPath();c.arc(0,0,ri-r*.05,0,7);c.strokeStyle="rgba(255,235,170,.28)";c.lineWidth=Math.max(.8,r*.02);c.stroke();
  c.fillStyle=o.c2;c.beginPath();c.arc(0,0,hub,0,7);c.fill();c.stroke();c.fillStyle="#1a0f08";c.beginPath();c.arc(0,0,hub*.42,0,7);c.fill();
  if(r>30){c.fillStyle="rgba(255,240,190,.5)";for(let i=0;i<sp;i++){const a=i*Math.PI*2/sp;c.beginPath();c.arc(Math.cos(a)*hub*.72,Math.sin(a)*hub*.72,Math.max(1,r*.025),0,7);c.fill()}}
  c.restore();
}
// a gear painted once as a picture: lathe-turned metal, a raised rim and hub, chamfered teeth, bolts.
// Each frame only turns the picture; a fixed light and a soft shadow are laid over it so the shine does not spin.
function stGearSprite(r,n,o){
  const th=o.th||Math.max(3,r*.11),ro=r+th*.55,S=Math.ceil(ro*2+6),ri=r-th*.6,st=Math.PI*2/n,sp=o.sp||5,rin=ri-r*.14,hub=Math.max(r*.2,5);
  const cv=stLayer(S,S,c=>{c.translate(S/2,S/2);
    const path=()=>{c.beginPath();for(let i=0;i<n;i++){const a=i*st;c.lineTo(Math.cos(a-st*.3)*ri,Math.sin(a-st*.3)*ri);c.lineTo(Math.cos(a-st*.16)*ro,Math.sin(a-st*.16)*ro);c.lineTo(Math.cos(a+st*.16)*ro,Math.sin(a+st*.16)*ro);c.lineTo(Math.cos(a+st*.3)*ri,Math.sin(a+st*.3)*ri)}c.closePath();
      if(r>16)for(let i=0;i<sp;i++){const a0=i*Math.PI*2/sp+.22,a1=(i+1)*Math.PI*2/sp-.22;c.moveTo(Math.cos(a0)*rin,Math.sin(a0)*rin);c.arc(0,0,rin,a0,a1);c.lineTo(Math.cos(a1-.1)*(hub+r*.1),Math.sin(a1-.1)*(hub+r*.1));c.arc(0,0,hub+r*.1,a1-.1,a0+.1,true);c.closePath()}};
    const cols=[];for(let i=0;i<=28;i++)cols.push(i%2?o.c1:(i%4?o.c0:o.c2));
    path();c.fillStyle=stMetal(c,0,0,cols,.3);c.fill("evenodd");
    c.save();path();c.clip("evenodd");
    // lathe rings, then the step up to the rim and the step down from it
    c.lineWidth=.7;for(let q=hub;q<ro;q+=Math.max(1.4,r*.028)){c.strokeStyle=(Math.round(q*3)%2)?"rgba(255,255,255,.09)":"rgba(0,0,0,.09)";c.beginPath();c.arc(0,0,q,0,7);c.stroke()}
    c.strokeStyle="rgba(0,0,0,.4)";c.lineWidth=Math.max(1,r*.03);c.beginPath();c.arc(0,0,ri-r*.01,0,7);c.stroke();c.strokeStyle="rgba(255,255,255,.4)";c.lineWidth=Math.max(.8,r*.018);c.beginPath();c.arc(0,0,ri-r*.045,0,7);c.stroke();
    if(r>16){c.strokeStyle="rgba(255,255,255,.3)";c.lineWidth=Math.max(.8,r*.02);c.beginPath();c.arc(0,0,rin+r*.03,0,7);c.stroke()}
    c.restore();
    // chamfer: a bright line inside a dark outline
    path();c.strokeStyle="rgba(255,250,230,.5)";c.lineWidth=Math.max(1.2,r*.035);c.lineJoin="round";c.stroke();path();c.strokeStyle=o.edge||"rgba(26,14,5,.9)";c.lineWidth=Math.max(.8,r*.013);c.stroke();
    // hub boss, bolts, axle
    c.fillStyle="rgba(0,0,0,.35)";c.beginPath();c.arc(hub*.06,hub*.1,hub*1.08,0,7);c.fill();
    const hg=c.createRadialGradient(-hub*.35,-hub*.35,hub*.08,0,0,hub);hg.addColorStop(0,o.c0);hg.addColorStop(.65,o.c1);hg.addColorStop(1,o.c2);c.fillStyle=hg;c.beginPath();c.arc(0,0,hub,0,7);c.fill();c.strokeStyle="rgba(20,10,4,.75)";c.lineWidth=Math.max(.8,r*.014);c.stroke();
    if(r>30)for(let i=0;i<sp;i++){const a=i*Math.PI*2/sp+.6,bx=Math.cos(a)*hub*.7,by=Math.sin(a)*hub*.7,br=Math.max(1.2,r*.03);c.fillStyle="rgba(0,0,0,.45)";c.beginPath();c.arc(bx+br*.2,by+br*.3,br*1.1,0,7);c.fill();const bg=c.createRadialGradient(bx-br*.3,by-br*.3,br*.1,bx,by,br);bg.addColorStop(0,"#fff8e0");bg.addColorStop(1,o.c2);c.fillStyle=bg;c.beginPath();c.arc(bx,by,br,0,7);c.fill()}
    c.fillStyle="#120a05";c.beginPath();c.arc(0,0,hub*.44,0,7);c.fill();const ag=c.createRadialGradient(-hub*.1,-hub*.1,hub*.03,0,0,hub*.32);ag.addColorStop(0,"#f1f3f6");ag.addColorStop(1,"#4a4f58");c.fillStyle=ag;c.beginPath();c.arc(0,0,hub*.3,0,7);c.fill();
  });
  return{cv,S};
}
const ST_MET={brass:{c0:"#f6dc8c",c1:"#c9973a",c2:"#7a5416"},copper:{c0:"#f0b08a",c1:"#b5653a",c2:"#6a3216"},steel:{c0:"#d9dee6",c1:"#8a909a",c2:"#4a4f58"},bronze:{c0:"#c9a06a",c1:"#8a6230",c2:"#4a3010"},gold:{c0:"#fff0b0",c1:"#e0b04a",c2:"#96701c"}};
SCENES.steam={
  // a train of gears that really mesh: each one is placed against the last and turns at the right speed
  train(x,y,list,u,sp0){
    const out=[];let px=x,py=y,pr=0,pn=0,prot0=0,pw=sp0;
    list.forEach((g,i)=>{const r=g.r*u,n=Math.max(8,Math.round(g.r/4.2));
      if(i===0)out.push({x:px,y:py,r,n,w:pw,rot0:0,m:g.m,sp:g.sp});
      else{const cx=px+Math.cos(g.a)*(pr+r),cy=py+Math.sin(g.a)*(pr+r),w=-pw*pn/n,rot0=-prot0*pn/n+g.a*(1+pn/n)+Math.PI/n;out.push({x:cx,y:cy,r,n,w,rot0,m:g.m,sp:g.sp});px=cx;py=cy;pw=w;prot0=rot0}
      pr=r;pn=n;if(i===0){prot0=0}});
    return out;
  },
  init(w,h){
    const u=this.u=uOf(h),R=stRand(141),sm=w<700;
    // side margins beside the page (wide monitors): the clock and the balance wheel go there, where nothing covers them
    const m=Math.max(0,(w-1440)/2),wide=m>=150;
    // gear trains: big and small wheels all over, each train really meshing
    const T=(x,y,l,sp)=>this.train(x,y,l,u,sp);
    this.gears=[].concat(
      T(w*(sm?.16:.13),h*.78,[{r:118,m:"brass",sp:6},{r:52,a:-.5,m:"copper"},{r:84,a:-1.15,m:"bronze",sp:5},{r:34,a:-.2,m:"steel"},{r:60,a:.75,m:"brass"},{r:22,a:-.3,m:"copper"},{r:40,a:.9,m:"steel"}],.22),
      T(w*.9,h*.2,[{r:96,m:"bronze",sp:6},{r:44,a:2.3,m:"brass"},{r:70,a:1.5,m:"copper",sp:5},{r:30,a:2.9,m:"steel"},{r:18,a:1.9,m:"gold"},{r:50,a:2.6,m:"bronze"}],-.3),
      sm?[]:T(w*.5,h*.94,[{r:72,m:"copper",sp:5},{r:40,a:-.35,m:"steel"},{r:92,a:.25,m:"brass",sp:6},{r:26,a:-.9,m:"gold"},{r:46,a:-.2,m:"bronze"}],.34),
      // small fast wheels: a cluster top left, one top middle, one low on the right
      T(w*.22,h*.12,[{r:38,m:"steel"},{r:16,a:.5,m:"gold"},{r:28,a:1.3,m:"copper"},{r:14,a:.2,m:"brass"},{r:22,a:-.6,m:"steel"}],.9),
      sm?[]:T(w*.6,h*.3,[{r:30,m:"gold"},{r:14,a:2.4,m:"steel"},{r:44,a:.4,m:"copper",sp:5},{r:18,a:-.8,m:"brass"}],-.7),
      T(w*.84,h*.9,[{r:56,m:"brass",sp:5},{r:20,a:-2.2,m:"steel"},{r:34,a:-2.9,m:"copper"},{r:14,a:-1.6,m:"gold"},{r:26,a:-2.2,m:"bronze"}],.5),
      T(w*.06,h*.5,[{r:44,m:"copper",sp:5},{r:18,a:-.9,m:"gold"},{r:30,a:.9,m:"steel"}],-.6),
      // wide monitors: columns of wheels down both margins
      wide?T(m*.5,h*.86,[{r:Math.min(110,m*.3/u),m:"brass",sp:6},{r:36,a:-1.2,m:"copper"},{r:60,a:-1.9,m:"bronze",sp:5},{r:22,a:-1.1,m:"gold"}],.3):[],
      wide?T(w-m*.5,h*.86,[{r:Math.min(100,m*.28/u),m:"copper",sp:6},{r:30,a:-1.9,m:"steel"},{r:54,a:-1.3,m:"brass",sp:5},{r:20,a:-2.1,m:"gold"}],-.3):[],
      wide?T(m*.3,h*.1,[{r:50,m:"bronze",sp:5},{r:20,a:.4,m:"steel"},{r:32,a:1.2,m:"gold"}],.6):[],
      wide?T(w-m*.3,h*.1,[{r:46,m:"steel",sp:5},{r:18,a:2.7,m:"gold"},{r:30,a:1.9,m:"copper"}],-.6):[]);
    this.back=[{x:w*.3,y:h*.2,r:210*u,n:46,w:.05,m:"bronze"},{x:w*.74,y:h*.74,r:250*u,n:54,w:-.04,m:"bronze"},{x:w*.02,y:h*.98,r:170*u,n:38,w:.07,m:"bronze"}];
    {const sc=new Map(),spr=g=>{const k=[Math.round(g.r),g.n,g.m,g.sp||5].join();if(!sc.has(k))sc.set(k,stGearSprite(g.r,g.n,Object.assign({sp:g.sp||5},ST_MET[g.m])));return sc.get(k)};
      for(const g of this.gears)g.spr=spr(g);for(const g of this.back){g.sp=8;g.spr=spr(g)}
      this.shd=stLayer(128,128,c=>{const g=c.createRadialGradient(64,64,26,64,64,64);g.addColorStop(0,"rgba(0,0,0,.62)");g.addColorStop(.72,"rgba(0,0,0,.5)");g.addColorStop(1,"rgba(0,0,0,0)");c.fillStyle=g;c.fillRect(0,0,128,128)});
      this.lit=stLayer(128,128,c=>{c.beginPath();c.arc(64,64,64,0,7);c.clip();const g=c.createLinearGradient(22,8,106,120);g.addColorStop(0,"rgba(255,255,255,.95)");g.addColorStop(.5,"rgba(128,128,128,0)");g.addColorStop(1,"rgba(0,0,0,.95)");c.fillStyle=g;c.fillRect(0,0,128,128)})}
    this.clock=wide?{x:m*.5,y:h*.4,r:Math.min(150*u,m*.4)}:{x:w*(sm?.5:.36),y:h*(sm?.26:.3),r:(sm?92:118)*u};
    this.bal=wide?{x:w-m*.5,y:h*.42,r:Math.min(92*u,m*.26)}:{x:w*(sm?.52:.67),y:h*(sm?.6:.52),r:(sm?64:84)*u};
    // the watch movement: everything that does not move is painted once, in two layers (under and over the wheels)
    {const M=this.bal.r*1.45,S=Math.ceil(M*2.6),B=ST_MET.brass,jewel=(c,x,y,r)=>{c.fillStyle="rgba(20,22,28,.45)";c.beginPath();c.arc(x+r*.12,y+r*.18,r*1.75,0,7);c.fill();c.fillStyle=stMetal(c,x,y,["#fff3c0","#b98a2a","#ffe9a0","#8a6414","#fff3c0"],.6);c.beginPath();c.arc(x,y,r*1.55,0,7);c.fill();c.strokeStyle="rgba(70,46,8,.8)";c.lineWidth=M*.005;c.stroke();c.fillStyle="rgba(60,10,20,.55)";c.beginPath();c.arc(x,y,r*1.08,0,7);c.fill();const g=c.createRadialGradient(x-r*.3,y-r*.3,r*.1,x,y,r);g.addColorStop(0,"#ff9db4");g.addColorStop(.5,"#d81f4a");g.addColorStop(1,"#7a0c26");c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,7);c.fill();c.fillStyle="rgba(255,255,255,.75)";c.beginPath();c.arc(x-r*.35,y-r*.35,r*.22,0,7);c.fill()},
      screw=(c,x,y,r,a)=>{const g=c.createRadialGradient(x-r*.3,y-r*.3,r*.1,x,y,r);g.addColorStop(0,"#8fb4ff");g.addColorStop(.6,"#2f4fb0");g.addColorStop(1,"#16254a");c.fillStyle="rgba(15,18,24,.5)";c.beginPath();c.arc(x+r*.1,y+r*.16,r*1.12,0,7);c.fill();c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,7);c.fill();c.strokeStyle="rgba(200,220,255,.55)";c.lineWidth=r*.1;c.beginPath();c.arc(x,y,r*.92,Math.PI*1.05,Math.PI*1.75);c.stroke();c.strokeStyle="rgba(190,210,255,.5)";c.lineWidth=r*.34;c.beginPath();c.moveTo(x-Math.cos(a)*r*.8+r*.05,y-Math.sin(a)*r*.8+r*.07);c.lineTo(x+Math.cos(a)*r*.8+r*.05,y+Math.sin(a)*r*.8+r*.07);c.stroke();c.strokeStyle="rgba(6,10,28,.95)";c.lineWidth=r*.26;c.beginPath();c.moveTo(x-Math.cos(a)*r*.8,y-Math.sin(a)*r*.8);c.lineTo(x+Math.cos(a)*r*.8,y+Math.sin(a)*r*.8);c.stroke()};
      this.mvM=M;this.mvS=S;this.mvJ=jewel;this.mvSc=screw;
      // a bridge: brushed steel with Geneva stripes and a polished bevel
      const bridge=(c,path)=>{c.save();c.shadowColor="rgba(0,0,0,.6)";c.shadowBlur=M*.07;c.shadowOffsetX=M*.015;c.shadowOffsetY=M*.03;path();c.fillStyle="#9aa0aa";c.fill();c.restore();c.save();path();c.clip();const g=c.createLinearGradient(-M,-M,M,M);g.addColorStop(0,"#eef0f4");g.addColorStop(.5,"#aeb4be");g.addColorStop(1,"#d6dae0");c.fillStyle=g;c.fillRect(-M,-M,2*M,2*M);
        for(let k=-14;k<=14;k++){const x0=k*M*.13,sg=c.createLinearGradient(x0-M*.065,0,x0+M*.065,0);sg.addColorStop(0,"rgba(30,36,48,.2)");sg.addColorStop(.5,"rgba(255,255,255,.34)");sg.addColorStop(1,"rgba(30,36,48,.2)");c.save();c.rotate(-.7);c.fillStyle=sg;c.fillRect(x0-M*.065,-M*2,M*.13,M*4);c.restore()}const lf=c.createLinearGradient(-M,-M,M,M);lf.addColorStop(0,"rgba(255,255,255,.3)");lf.addColorStop(.6,"rgba(0,0,0,0)");lf.addColorStop(1,"rgba(0,0,10,.3)");c.fillStyle=lf;c.fillRect(-M,-M,2*M,2*M);c.restore();
        path();c.strokeStyle=stMetal(c,0,0,["#ffffff","#8d939d","#f4f6f9","#6f7580","#ffffff"],-.8);c.lineWidth=M*.034;c.lineJoin="round";c.stroke();path();c.strokeStyle="rgba(30,34,44,.7)";c.lineWidth=M*.006;c.stroke()};
      this.mv0=stLayer(S,S,c=>{c.translate(S/2,S/2);
        c.fillStyle="rgba(8,5,3,.5)";c.beginPath();c.arc(M*.05,M*.07,M*1.18,0,7);c.fill();
        // case: polished steel with a knurled edge and a crown
        let g=c.createLinearGradient(-M,-M,M,M);g.addColorStop(0,"#f4f6f9");g.addColorStop(.45,"#8a909b");g.addColorStop(.7,"#d6dae0");g.addColorStop(1,"#6f7580");
        c.fillStyle=g;rrect(c,M*1.1,-M*.1,M*.16,M*.2,M*.03);c.fill();c.strokeStyle="rgba(30,34,40,.6)";c.lineWidth=1;for(let k=0;k<5;k++){c.beginPath();c.moveTo(M*1.17,-M*.08+k*M*.04);c.lineTo(M*1.25,-M*.08+k*M*.04);c.stroke()}
        c.fillStyle=stMetal(c,0,0,["#f8fafc","#7a808b","#e6e9ee","#5a606a","#f1f3f6","#8a909b","#ffffff","#6f7580","#f8fafc"],.4);c.beginPath();c.arc(0,0,M*1.15,0,7);c.fill();c.strokeStyle="rgba(30,34,40,.45)";c.lineWidth=M*.008;for(let k=0;k<120;k++){const a=k*Math.PI/60;c.beginPath();c.moveTo(Math.cos(a)*M*1.1,Math.sin(a)*M*1.1);c.lineTo(Math.cos(a)*M*1.15,Math.sin(a)*M*1.15);c.stroke()}
        c.strokeStyle="#262a32";c.lineWidth=M*.03;c.beginPath();c.arc(0,0,M*1.035,0,7);c.stroke();c.strokeStyle="#d9a93a";c.lineWidth=M*.012;c.beginPath();c.arc(0,0,M*1.01,0,7);c.stroke();
        // main plate with perlage (overlapping polished circles)
        c.save();c.beginPath();c.arc(0,0,M,0,7);c.clip();c.fillStyle="#8f95a0";c.fillRect(-M,-M,2*M,2*M);const st=M*.078;c.lineWidth=M*.011;
        for(let y=-M,r=0;y<=M;y+=st*.82,r++)for(let x=-M+(r%2?st/2:0);x<=M;x+=st){c.strokeStyle="rgba(255,255,255,.3)";c.beginPath();c.arc(x,y,st*.6,Math.PI*.9,Math.PI*1.9);c.stroke();c.strokeStyle="rgba(30,36,48,.26)";c.beginPath();c.arc(x,y,st*.6,-.1*Math.PI,.9*Math.PI);c.stroke()}
        const sh=c.createRadialGradient(-M*.3,-M*.4,M*.1,0,0,M);sh.addColorStop(0,"rgba(255,255,255,.22)");sh.addColorStop(1,"rgba(0,0,0,.3)");c.fillStyle=sh;c.fillRect(-M,-M,2*M,2*M);const rc=c.createRadialGradient(0,0,M*.8,0,0,M);rc.addColorStop(0,"rgba(0,0,0,0)");rc.addColorStop(1,"rgba(0,0,0,.5)");c.fillStyle=rc;c.fillRect(-M,-M,2*M,2*M);c.restore();c.shadowColor="rgba(0,0,0,.55)";c.shadowBlur=M*.05;c.shadowOffsetY=M*.02;
        // the mainspring barrel and its ratchet wheel
        stGear(c,-M*.42,-M*.36,M*.36,64,.2,Object.assign({sp:6,th:M*.022},B));stGear(c,-M*.42,-M*.36,M*.2,36,.1,Object.assign({sp:3,th:M*.02},ST_MET.steel));
      });
      this.mv1=stLayer(S,S,c=>{c.translate(S/2,S/2);
        // barrel bridge (upper left) and train bridge (upper right)
        bridge(c,()=>{c.beginPath();c.arc(0,0,M*.965,Math.PI*.99,Math.PI*1.7);c.quadraticCurveTo(-M*.1,-M*.5,-M*.12,-M*.2);c.quadraticCurveTo(-M*.36,M*.06,-M*.7,-M*.04);c.closePath()});
        bridge(c,()=>{c.beginPath();c.arc(0,0,M*.965,-Math.PI*.46,Math.PI*.1);c.quadraticCurveTo(M*.5,M*.34,M*.26,M*.2);c.quadraticCurveTo(M*.04,-M*.06,M*.06,-M*.5);c.closePath()});
        const eng=(tx)=>{c.fillStyle="rgba(20,24,32,.75)";c.fillText(tx,M*.004,M*.006);c.fillStyle="#b8902e";c.fillText(tx,0,0)};c.textAlign="center";c.textBaseline="middle";
        c.save();c.translate(-M*.56,-M*.62);c.rotate(-.72);c.font=`600 ${M*.082}px Georgia,serif`;eng("AUTOMATIC");c.restore();
        c.save();c.translate(M*.6,-M*.5);c.rotate(.82);c.font=`600 ${M*.064}px Georgia,serif`;eng("TWENTY-FIVE JEWELS");c.restore();
        c.save();c.translate(M*.42,-M*.12);c.rotate(.5);c.font=`italic 600 ${M*.058}px Georgia,serif`;eng("Swiss made");c.restore();
        for(const [x,y,r] of [[.36,-.34,.036],[.56,.04,.034],[.2,-.62,.03]])jewel(c,x*M,y*M,r*M);
        c.fillStyle="#c9ced6";c.beginPath();c.arc(-M*.42,-M*.36,M*.07,0,7);c.fill();c.strokeStyle="rgba(40,44,54,.7)";c.lineWidth=M*.008;c.stroke();screw(c,-M*.42,-M*.36,M*.04,.6);
        [[-.8,-.3,.3],[-.22,-.84,1.2],[-.2,-.12,2.1],[.78,-.44,.9],[.18,-.86,2.5],[.74,.2,.2],[.16,-.18,1.7]].forEach(([x,y,a])=>screw(c,x*M,y*M,M*.04,a));
      });
      // the balance cock, drawn over the balance wheel
      this.mv2=stLayer(S,S,c=>{c.translate(S/2,S/2);const bx=-M*.3,by=M*.44;
        bridge(c,()=>{c.beginPath();c.arc(0,0,M*.965,Math.PI*.6,Math.PI*.8);c.quadraticCurveTo(-M*.52,M*.36,bx-M*.02,by-M*.1);c.arc(bx,by,M*.1,-Math.PI*.6,Math.PI*.5);c.quadraticCurveTo(-M*.44,M*.62,-M*.56,M*.78);c.closePath()});
        // regulator: a scale, the pointer, a swan-neck spring
        c.strokeStyle="rgba(36,40,50,.75)";c.lineWidth=M*.007;for(let k=0;k<9;k++){const a=Math.PI*.86+k*.045;c.beginPath();c.moveTo(bx+Math.cos(a)*M*.2,by+Math.sin(a)*M*.2);c.lineTo(bx+Math.cos(a)*M*(k%4?.225:.24),by+Math.sin(a)*M*(k%4?.225:.24));c.stroke()}
        c.fillStyle="rgba(36,40,50,.8)";c.font=`700 ${M*.07}px Georgia,serif`;c.textAlign="center";c.textBaseline="middle";c.fillText("+",bx-M*.27,by-M*.02);c.fillText("−",bx-M*.21,by+M*.2);
        c.strokeStyle="#e8ebf0";c.lineWidth=M*.022;c.lineCap="round";c.beginPath();c.moveTo(bx,by);c.lineTo(bx-M*.2,by+M*.07);c.stroke();c.strokeStyle="rgba(40,44,54,.6)";c.lineWidth=M*.006;c.stroke();
        c.strokeStyle="#dfe3e9";c.lineWidth=M*.014;c.beginPath();c.moveTo(-M*.72,M*.52);c.bezierCurveTo(-M*.6,M*.4,-M*.62,M*.3,-M*.5,M*.34);c.bezierCurveTo(-M*.42,M*.38,-M*.5,M*.5,-M*.56,M*.46);c.stroke();
        jewel(c,bx,by,M*.04);screw(c,bx+M*.07,by-M*.055,M*.02,.4);screw(c,bx-M*.06,by+M*.06,M*.02,1.9);screw(c,-M*.7,M*.6,M*.042,1.1);
      });
    }
    const px=this.px=wide?Math.min(this.clock.x+this.clock.r*1.3,m-24*u):w*.04;this.vents=[{x:px,y:h*.36},{x:w*(sm?.96:.57),y:h*.1},{x:w*.955,y:h*.62}];this.puffs=[];
    this.gauges=[{x:Math.max(px,30*u),y:h*.2,r:24*u,ph:1},{x:Math.min(w*.955,w-30*u),y:h*.8,r:24*u,ph:4}];
    this.bulbs=(sm?[.2,.8]:[.2,.5,.8]).map((f,i)=>({x:w*f,y:h*.02,len:(50+i%2*26)*u,ph:i*2.1}));
    this.L=stLayer(w,h,c=>{
      c.fillStyle=skyGrad(c,h,[[0,"#1c120b"],[.5,"#2e1d10"],[1,"#150c07"]]);c.fillRect(0,0,w,h);
      // riveted iron plates
      const pw=170*u,ph=120*u;for(let y=0,row=0;y<h;y+=ph,row++)for(let x=-(row%2)*pw/2;x<w;x+=pw){const g=c.createLinearGradient(x,y,x+pw,y+ph);g.addColorStop(0,"rgba(120,82,44,.16)");g.addColorStop(1,"rgba(20,10,4,.2)");c.fillStyle=g;c.fillRect(x+1.5,y+1.5,pw-3,ph-3);
        c.strokeStyle="rgba(255,220,170,.035)";c.lineWidth=1;for(let q=3;q<ph-3;q+=2.2){c.beginPath();c.moveTo(x+3,y+q);c.lineTo(x+pw-3,y+q+R(-.6,.6));c.stroke()}
        c.strokeStyle="rgba(0,0,0,.6)";c.lineWidth=2.4;c.strokeRect(x+1,y+1,pw-2,ph-2);c.strokeStyle="rgba(255,210,150,.16)";c.lineWidth=1;c.beginPath();c.moveTo(x+3,y+ph-3);c.lineTo(x+3,y+3);c.lineTo(x+pw-3,y+3);c.stroke();c.strokeStyle="rgba(0,0,0,.4)";c.beginPath();c.moveTo(x+pw-3,y+3);c.lineTo(x+pw-3,y+ph-3);c.lineTo(x+3,y+ph-3);c.stroke();
        for(const [dx,dy] of [[10,10],[pw-10,10],[10,ph-10],[pw-10,ph-10],[pw/2,10],[pw/2,ph-10]]){const rx=x+dx,ry=y+dy,rr2=3.2*u;const rg=c.createLinearGradient(rx,ry,rx,ry+26*u);rg.addColorStop(0,"rgba(120,50,14,.35)");rg.addColorStop(1,"rgba(120,50,14,0)");c.fillStyle=rg;c.fillRect(rx-2*u,ry,4*u,26*u);
          c.fillStyle="rgba(0,0,0,.55)";c.beginPath();c.arc(rx+rr2*.25,ry+rr2*.4,rr2*1.15,0,7);c.fill();const g2=c.createRadialGradient(rx-rr2*.35,ry-rr2*.35,rr2*.1,rx,ry,rr2);g2.addColorStop(0,"#e9c493");g2.addColorStop(.6,"#8a5a2c");g2.addColorStop(1,"#3a2010");c.fillStyle=g2;c.beginPath();c.arc(rx,ry,rr2,0,7);c.fill()}}
      for(let i=0;i<26;i++){c.fillStyle=`rgba(${R(60,110)},${R(30,50)},10,.08)`;c.beginPath();c.ellipse(R(0,w),R(0,h),R(20,90)*u,R(10,40)*u,R(0,3),0,7);c.fill()}
      // pipes with flanges and valve wheels
      const pipe=(pts,wd)=>{c.lineCap="round";c.lineJoin="round";const tr=(dx,dy)=>{c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0]+dx,p[1]+dy):c.moveTo(p[0]+dx,p[1]+dy))};
        tr(wd*.25,wd*.45);c.strokeStyle="rgba(0,0,0,.45)";c.lineWidth=wd*1.25;c.stroke();
        tr(0,0);c.strokeStyle="#2a1508";c.lineWidth=wd+3*u;c.stroke();
        [["#6a3a1c",1],["#9a5a30",.82],["#c07a48",.6],["#e0a070",.34],["#f6cfa0",.12]].forEach(([col,k],i)=>{tr(-wd*.09*i,-wd*.09*i);c.strokeStyle=col;c.lineWidth=wd*k;c.stroke()});
        c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));
        for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,ang=Math.atan2(b[1]-a[1],b[0]-a[0]);c.save();c.translate(mx,my);c.rotate(ang);const fg=c.createLinearGradient(0,-wd*.8,0,wd*.8);fg.addColorStop(0,"#f0c090");fg.addColorStop(.35,"#b0703c");fg.addColorStop(1,"#4a2810");c.fillStyle=fg;c.fillRect(-5.5*u,-wd*.8,11*u,wd*1.6);c.strokeStyle="#201005";c.lineWidth=1.2;c.strokeRect(-5.5*u,-wd*.8,11*u,wd*1.6);c.fillStyle="#3a2010";for(const q of [-.55,.55]){c.beginPath();c.arc(0,wd*q,1.6*u,0,7);c.fill()}c.restore()}};
      pipe([[0,h*.36],[px,h*.36],[px,h*.06],[w*.6,h*.06]],16*u);pipe([[w,h*.62],[w*.955,h*.62],[w*.955,h*.98]],13*u);if(!sm)pipe([[w*.57,h*.06],[w*.57,h*.1]],11*u);
      // a thinner line low on the wall, and one feeding the right riser
      pipe([[0,h*.93],[w*.3,h*.93],[w*.3,h*.985],[w*.62,h*.985]],9*u);if(!sm)pipe([[w*.955,h*.3],[w*.955,h*.5],[w,h*.5]],9*u);
      // hand-wheel valves: a red cast wheel on a stem, bolted to the pipe
      const valve=(x,y,r)=>{c.fillStyle="rgba(0,0,0,.45)";c.beginPath();c.arc(x+r*.12,y+r*.2,r*1.1,0,7);c.fill();const bg=c.createLinearGradient(x-r*.4,0,x+r*.4,0);bg.addColorStop(0,"#f0c090");bg.addColorStop(1,"#5a3418");c.fillStyle=bg;c.fillRect(x-r*.34,y-r*.5,r*.68,r);c.strokeStyle="#201005";c.lineWidth=1;c.strokeRect(x-r*.34,y-r*.5,r*.68,r);
        c.strokeStyle="#5a0c10";c.lineWidth=r*.26;c.beginPath();c.arc(x,y,r*.86,0,7);c.stroke();c.strokeStyle=stMetal(c,x,y,["#ff7a6a","#a81c22","#ff5a4e","#7a1016","#ff7a6a"],.5);c.lineWidth=r*.18;c.beginPath();c.arc(x,y,r*.86,0,7);c.stroke();
        c.lineWidth=r*.13;c.lineCap="butt";for(let k=0;k<5;k++){const a=k*Math.PI*2/5+.3;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*r*.8,y+Math.sin(a)*r*.8);c.stroke()}
        const ng=c.createRadialGradient(x-r*.08,y-r*.08,r*.02,x,y,r*.24);ng.addColorStop(0,"#f6dc8c");ng.addColorStop(1,"#7a5416");c.fillStyle=ng;c.beginPath();c.arc(x,y,r*.22,0,7);c.fill();c.strokeStyle="rgba(40,22,8,.8)";c.lineWidth=1;c.stroke()};
      valve(px,h*.27,15*u);valve(w*.34,h*.06,15*u);valve(w*.955,h*.72,13*u);valve(w*.16,h*.93,11*u);if(!sm)valve(w*.955,h*.4,11*u);
      for(const v of this.vents){c.fillStyle="#2a1508";c.beginPath();c.arc(v.x,v.y,10*u,0,7);c.fill();const ng=c.createRadialGradient(v.x-3*u,v.y-3*u,1,v.x,v.y,9*u);ng.addColorStop(0,"#f6dc8c");ng.addColorStop(.6,"#b0803a");ng.addColorStop(1,"#5a3a10");c.fillStyle=ng;c.beginPath();c.arc(v.x,v.y,8*u,0,7);c.fill();c.fillStyle="#120a05";c.beginPath();c.arc(v.x+1.5*u,v.y-1.5*u,3.4*u,0,7);c.fill()}
      // gauge bodies
      for(const gg of this.gauges){c.fillStyle="#3a2010";c.beginPath();c.arc(gg.x,gg.y,gg.r*1.18,0,7);c.fill();const g=c.createRadialGradient(gg.x-gg.r*.3,gg.y-gg.r*.3,2,gg.x,gg.y,gg.r*1.15);g.addColorStop(0,"#f6dc8c");g.addColorStop(1,"#8a5a1c");c.fillStyle=g;c.beginPath();c.arc(gg.x,gg.y,gg.r*1.1,0,7);c.fill();
        c.fillStyle="#f3ead2";c.beginPath();c.arc(gg.x,gg.y,gg.r*.88,0,7);c.fill();c.strokeStyle="#3a2414";c.lineWidth=1.2;for(let k=0;k<=10;k++){const a=Math.PI*.8+k*Math.PI*1.4/10;c.beginPath();c.moveTo(gg.x+Math.cos(a)*gg.r*.7,gg.y+Math.sin(a)*gg.r*.7);c.lineTo(gg.x+Math.cos(a)*gg.r*.84,gg.y+Math.sin(a)*gg.r*.84);c.stroke()}
        c.strokeStyle="#c8322a";c.lineWidth=3*u;c.beginPath();c.arc(gg.x,gg.y,gg.r*.78,Math.PI*1.95,Math.PI*2.2);c.stroke()}
      // lamp cords
      for(const b of this.bulbs){c.strokeStyle="#1a0f08";c.lineWidth=2*u;c.beginPath();c.moveTo(b.x,0);c.lineTo(b.x,b.y+b.len);c.stroke();c.fillStyle="#7a5416";c.fillRect(b.x-5*u,b.y+b.len-2*u,10*u,9*u)}
    });
  },
  draw(c,t,dt,w,h){
    const u=this.u;c.drawImage(this.L,0,0,w,h);
    // great dim wheels far behind
    const dg=(g,rot,a)=>{const q=g.spr,ro=q.S/2;c.globalAlpha=a*.85;c.drawImage(this.shd,g.x-ro*1.14+ro*.06,g.y-ro*1.14+ro*.11,ro*2.28,ro*2.28);c.globalAlpha=a;c.save();c.translate(g.x,g.y);c.rotate(rot);c.drawImage(q.cv,-ro,-ro,q.S,q.S);c.restore();
      c.globalCompositeOperation="overlay";c.globalAlpha=a*.42;c.drawImage(this.lit,g.x-ro,g.y-ro,ro*2,ro*2);c.globalCompositeOperation="source-over";c.globalAlpha=1};
    for(const g of this.back)dg(g,t*g.w,.18);
    // the working trains (big wheels first, so small ones sit on top of them)
    for(const g of this.gears)dg(g,g.rot0+t*g.w,1);
    // the skeleton clock: its own wheels show through the dial, and the hands tell the real time
    {const k=this.clock,x=k.x,y=k.y,r=k.r,d=new Date(),sec=d.getSeconds()+d.getMilliseconds()/1000,mn=d.getMinutes()+sec/60,hr=(d.getHours()%12)+mn/60;
      c.fillStyle="rgba(10,6,3,.55)";c.beginPath();c.arc(x+5*u,y+7*u,r*1.12,0,7);c.fill();
      c.fillStyle="#1d130b";c.beginPath();c.arc(x,y,r*1.02,0,7);c.fill();
      stGear(c,x-r*.34,y+r*.26,r*.36,22,t*.5,Object.assign({sp:5},ST_MET.brass));stGear(c,x+r*.3,y+r*.2,r*.28,18,-t*.5*22/18+.3,Object.assign({sp:4},ST_MET.copper));stGear(c,x+r*.02,y-r*.36,r*.3,20,t*.3,Object.assign({sp:5},ST_MET.steel));
      const g=stMetal(c,x,y,["#fff6c8","#a8761a","#ffe9a0","#7a5416","#f6dc8c","#96700f","#fff6c8","#7a5416","#fff6c8"],.5);c.strokeStyle=g;c.lineWidth=r*.13;c.beginPath();c.arc(x,y,r*1.04,0,7);c.stroke();c.strokeStyle="rgba(40,22,8,.8)";c.lineWidth=1.4;c.beginPath();c.arc(x,y,r*1.105,0,7);c.stroke();c.beginPath();c.arc(x,y,r*.975,0,7);c.stroke();
      c.strokeStyle="rgba(255,236,170,.9)";c.lineWidth=r*.035;c.beginPath();c.arc(x,y,r*.8,0,7);c.stroke();
      const RN=["XII","I","II","III","IV","V","VI","VII","VIII","IX","X","XI"];c.fillStyle="#fff0c4";c.font=`700 ${r*.15}px Georgia,serif`;c.textAlign="center";c.textBaseline="middle";
      for(let i=0;i<12;i++){const a=i*Math.PI/6-Math.PI/2;c.save();c.translate(x+Math.cos(a)*r*.88,y+Math.sin(a)*r*.88);c.rotate(a+Math.PI/2);c.fillText(RN[i],0,0);c.restore()}
      c.strokeStyle="rgba(255,236,170,.8)";c.lineWidth=1;for(let i=0;i<60;i++){const a=i*Math.PI/30;c.beginPath();c.moveTo(x+Math.cos(a)*r*.77,y+Math.sin(a)*r*.77);c.lineTo(x+Math.cos(a)*r*(i%5?.74:.7),y+Math.sin(a)*r*(i%5?.74:.7));c.stroke()}
      const hand=(a,len,wd,col,tail)=>{c.save();c.translate(x,y);c.shadowColor="rgba(0,0,0,.6)";c.shadowBlur=r*.05;c.shadowOffsetX=r*.02;c.shadowOffsetY=r*.035;c.rotate(a);c.fillStyle=col;c.strokeStyle="rgba(20,10,4,.7)";c.lineWidth=1;c.beginPath();c.moveTo(-wd,tail);c.lineTo(-wd*1.6,-len*.55);c.lineTo(0,-len);c.lineTo(wd*1.6,-len*.55);c.lineTo(wd,tail);c.closePath();c.fill();c.stroke();c.restore()};
      hand(hr*Math.PI/6,r*.5,r*.03,"#f6dc8c",r*.1);hand(mn*Math.PI/30,r*.72,r*.022,"#f6dc8c",r*.12);
      c.save();c.translate(x,y);c.rotate(Math.floor(sec)*Math.PI/30+Math.min(1,(sec%1)*8)*Math.PI/30-Math.PI/30);c.strokeStyle="#e0483a";c.lineWidth=1.6*u;c.beginPath();c.moveTo(0,r*.16);c.lineTo(0,-r*.76);c.stroke();c.fillStyle="#e0483a";c.beginPath();c.arc(0,r*.1,r*.03,0,7);c.fill();c.restore();
      c.fillStyle="#7a5416";c.beginPath();c.arc(x,y,r*.05,0,7);c.fill();c.fillStyle="#fff0b0";c.beginPath();c.arc(x,y,r*.022,0,7);c.fill();c.save();c.beginPath();c.arc(x,y,r*.97,0,7);c.clip();const gl=c.createLinearGradient(x-r,y-r,x+r,y+r);gl.addColorStop(0,"rgba(255,255,255,.2)");gl.addColorStop(.3,"rgba(255,255,255,.02)");gl.addColorStop(.44,"rgba(255,255,255,.12)");gl.addColorStop(.52,"rgba(255,255,255,0)");gl.addColorStop(1,"rgba(0,0,10,.2)");c.fillStyle=gl;c.fillRect(x-r,y-r,2*r,2*r);c.restore();c.textBaseline="alphabetic"}
    // the automatic movement: train wheels turn under the bridges, the escape wheel ticks, the pallet fork rocks,
    // the balance swings on its breathing hairspring, and the rotor sways over it all
    {const b=this.bal,x=b.x,y=b.y,M=this.mvM,S=this.mvS,beat=t*Math.PI*2*2.5,sw=Math.sin(beat)*1.3,G=ST_MET.gold;
      c.drawImage(this.mv0,x-S/2,y-S/2,S,S);
      c.save();c.shadowColor="rgba(0,0,0,.5)";c.shadowBlur=M*.04;c.shadowOffsetY=M*.02;
      stGear(c,x+M*.02,y-M*.02,M*.3,48,t*.05,Object.assign({sp:5,th:M*.018},G));stGear(c,x+M*.36,y-M*.34,M*.2,40,-t*.12,Object.assign({sp:5,th:M*.016},G));stGear(c,x+M*.56,y+M*.04,M*.19,38,t*Math.PI/30,Object.assign({sp:5,th:M*.016},G));c.restore();
      c.drawImage(this.mv1,x-S/2,y-S/2,S,S);this.mvJ(c,x+M*.02,y-M*.02,M*.036);
      // escape wheel: club teeth, moving one half-tooth per beat
      {const ex=x+M*.36,ey=y+M*.5,r=M*.15,tk=Math.floor(t*5)*(Math.PI/15)+Math.min(1,(t*5%1)*6)*(Math.PI/15);c.save();c.translate(ex,ey);c.rotate(tk);
        c.fillStyle="#e6c15a";c.strokeStyle="rgba(60,40,8,.8)";c.lineWidth=M*.006;c.beginPath();for(let i=0;i<15;i++){const a=i*Math.PI*2/15;c.lineTo(Math.cos(a)*r*.62,Math.sin(a)*r*.62);c.lineTo(Math.cos(a+.2)*r*.98,Math.sin(a+.2)*r*.98);c.lineTo(Math.cos(a+.3)*r,Math.sin(a+.3)*r);c.lineTo(Math.cos(a+.27)*r*.62,Math.sin(a+.27)*r*.62)}c.closePath();
        for(let i=0;i<5;i++){const a0=i*Math.PI*2/5+.3,a1=(i+1)*Math.PI*2/5-.3;c.moveTo(Math.cos(a0)*r*.5,Math.sin(a0)*r*.5);c.arc(0,0,r*.5,a0,a1);c.lineTo(Math.cos(a1-.1)*r*.2,Math.sin(a1-.1)*r*.2);c.arc(0,0,r*.2,a1-.1,a0+.1,true);c.closePath()}
        c.fill("evenodd");c.stroke();c.restore();this.mvJ(c,ex,ey,M*.024)}
      // pallet fork with its two ruby pallets
      {const px=x+M*.08,py=y+M*.47,a=Math.sin(beat)*.16;c.save();c.translate(px,py);c.rotate(a);c.strokeStyle="#c9ced6";c.lineCap="round";c.lineWidth=M*.03;c.beginPath();c.moveTo(-M*.2,0);c.lineTo(M*.1,0);c.moveTo(M*.1,0);c.lineTo(M*.2,-M*.09);c.moveTo(M*.1,0);c.lineTo(M*.2,M*.1);c.stroke();
        c.strokeStyle="rgba(40,44,54,.6)";c.lineWidth=M*.006;c.beginPath();c.moveTo(-M*.2,0);c.lineTo(M*.1,0);c.stroke();c.strokeStyle="#c9ced6";c.lineWidth=M*.02;c.beginPath();c.moveTo(-M*.2,-M*.035);c.lineTo(-M*.24,-M*.035);c.moveTo(-M*.2,M*.035);c.lineTo(-M*.24,M*.035);c.stroke();
        c.fillStyle="#d81f4a";c.fillRect(M*.18,-M*.115,M*.045,M*.03);c.fillRect(M*.18,M*.085,M*.045,M*.03);c.restore();this.mvJ(c,px,py,M*.022)}
      // hairspring (blued) and balance wheel with timing screws
      {const bx=x-M*.3,by=y+M*.44,r=M*.34;
        c.strokeStyle="rgba(52,84,170,.95)";c.lineWidth=M*.007;c.beginPath();const turns=9,br=1+Math.sin(beat)*.05;for(let a=0;a<turns*Math.PI*2;a+=.16){const q=M*.04+a/(turns*Math.PI*2)*M*.2*br;c.lineTo(bx+Math.cos(a+sw)*q,by+Math.sin(a+sw)*q)}c.stroke();
        c.save();c.translate(bx,by);c.shadowColor="rgba(0,0,0,.5)";c.shadowBlur=M*.045;c.shadowOffsetY=M*.022;c.rotate(sw);const g=c.createLinearGradient(-r,-r,r,r);g.addColorStop(0,"#fff0b0");g.addColorStop(.5,"#d9a93a");g.addColorStop(1,"#9a7016");
        c.strokeStyle=g;c.lineWidth=r*.11;c.beginPath();c.arc(0,0,r*.9,0,7);c.stroke();c.strokeStyle="rgba(60,40,8,.8)";c.lineWidth=M*.005;c.beginPath();c.arc(0,0,r*.955,0,7);c.stroke();c.beginPath();c.arc(0,0,r*.845,0,7);c.stroke();
        c.strokeStyle=g;c.lineWidth=r*.07;c.lineCap="butt";for(let i=0;i<3;i++){const a=i*Math.PI*2/3+.5;c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a)*r*.86,Math.sin(a)*r*.86);c.stroke()}
        for(let i=0;i<12;i++){const a=i*Math.PI/6+.26;c.fillStyle="#f6dc8c";c.beginPath();c.arc(Math.cos(a)*r*1.0,Math.sin(a)*r*1.0,r*.05,0,7);c.fill();c.strokeStyle="rgba(60,40,8,.8)";c.lineWidth=M*.004;c.stroke();c.beginPath();c.moveTo(Math.cos(a)*r*.96,Math.sin(a)*r*.96);c.lineTo(Math.cos(a)*r*1.04,Math.sin(a)*r*1.04);c.stroke()}
        c.fillStyle="#d81f4a";c.beginPath();c.arc(Math.cos(-.2)*r*.2,Math.sin(-.2)*r*.2,r*.035,0,7);c.fill();c.fillStyle="#d9a93a";c.beginPath();c.arc(0,0,r*.1,0,7);c.fill();c.restore()}
      c.drawImage(this.mv2,x-S/2,y-S/2,S,S);
      // the rotor: a skeleton half-ring that swings as if the watch were on a wrist
      {const ph=-Math.PI/2+Math.sin(t*.55)*1.25+Math.sin(t*1.7)*.12,h=1.35;c.save();c.translate(x,y);c.rotate(ph);
        const g=stMetal(c,0,0,["#fff3c0","#b98a2a","#ffe9a0","#8a6414","#f6dc8c","#a87c20","#fff3c0","#8a6414","#ffe9a0","#b98a2a","#fff3c0"],0);
        c.shadowColor="rgba(0,0,0,.6)";c.shadowBlur=M*.09;c.shadowOffsetX=M*.02;c.shadowOffsetY=M*.045;c.fillStyle=g;c.strokeStyle="rgba(60,40,8,.75)";c.lineWidth=M*.008;c.beginPath();c.arc(0,0,M*.96,-h,h);c.arc(0,0,M*.76,h,-h,true);c.closePath();c.fill();c.stroke();
        c.save();c.beginPath();c.arc(0,0,M*.96,-h,h);c.arc(0,0,M*.76,h,-h,true);c.closePath();c.clip();c.shadowColor="transparent";c.strokeStyle="rgba(255,255,255,.16)";c.lineWidth=M*.006;for(let k=-60;k<=60;k++){const a=k*.0233;c.beginPath();c.moveTo(Math.cos(a)*M*.76,Math.sin(a)*M*.76);c.lineTo(Math.cos(a)*M*.96,Math.sin(a)*M*.96);c.stroke()}c.restore();
        c.beginPath();c.moveTo(Math.cos(-h+.12)*M*.77,Math.sin(-h+.12)*M*.77);c.quadraticCurveTo(M*.2,-M*.1,M*.1,-M*.07);c.lineTo(M*.1,M*.07);c.quadraticCurveTo(M*.2,M*.1,Math.cos(h-.12)*M*.77,Math.sin(h-.12)*M*.77);c.lineTo(Math.cos(h-.32)*M*.77,Math.sin(h-.32)*M*.77);c.quadraticCurveTo(M*.34,0,Math.cos(-h+.32)*M*.77,Math.sin(-h+.32)*M*.77);c.closePath();c.fillStyle=g;c.fill();c.stroke();
        c.fillStyle=g;c.beginPath();c.arc(0,0,M*.13,0,7);c.fill();c.stroke();c.shadowColor="transparent";c.strokeStyle="rgba(255,250,220,.75)";c.lineWidth=M*.012;c.beginPath();c.arc(0,0,M*.772,-h+.03,h-.03);c.stroke();c.fillStyle="rgba(60,40,8,.75)";c.font=`700 ${M*.07}px Georgia,serif`;c.textAlign="center";c.textBaseline="middle";c.save();c.rotate(Math.PI/2);c.fillText("21K",0,-M*.86);c.restore();c.restore();
        this.mvSc(c,x,y,M*.05,ph)}
      // a soft reflection on the crystal
      c.save();c.beginPath();c.arc(x,y,M,0,7);c.clip();const gl=c.createLinearGradient(x-M,y-M,x+M,y+M);gl.addColorStop(0,"rgba(255,255,255,.16)");gl.addColorStop(.28,"rgba(255,255,255,.02)");gl.addColorStop(.42,"rgba(255,255,255,.13)");gl.addColorStop(.5,"rgba(255,255,255,0)");gl.addColorStop(1,"rgba(0,0,20,.14)");c.fillStyle=gl;c.fillRect(x-M,y-M,2*M,2*M);c.restore();c.textBaseline="alphabetic"}
    // gauge needles tremble
    for(const g of this.gauges){const a=Math.PI*.8+(.55+.18*Math.sin(t*.7+g.ph)+.03*Math.sin(t*19+g.ph))*Math.PI*1.4;c.strokeStyle="#1a0f08";c.lineWidth=2*u;c.lineCap="round";c.beginPath();c.moveTo(g.x-Math.cos(a)*g.r*.16,g.y-Math.sin(a)*g.r*.16);c.lineTo(g.x+Math.cos(a)*g.r*.72,g.y+Math.sin(a)*g.r*.72);c.stroke();c.fillStyle="#7a5416";c.beginPath();c.arc(g.x,g.y,g.r*.1,0,7);c.fill();
      c.fillStyle="rgba(255,255,255,.18)";c.beginPath();c.ellipse(g.x-g.r*.25,g.y-g.r*.35,g.r*.42,g.r*.2,-.6,0,7);c.fill()}
    // lamps with glowing filaments
    for(const b of this.bulbs){const sway=Math.sin(t*.9+b.ph)*.05,gl=.82+.12*Math.sin(t*7+b.ph)+.06*Math.sin(t*23+b.ph),bx=b.x+Math.sin(sway)*b.len,by=b.y+b.len+20*u;
      const g=c.createRadialGradient(bx,by,2,bx,by,150*u);g.addColorStop(0,`rgba(255,190,90,${.36*gl})`);g.addColorStop(1,"rgba(255,190,90,0)");c.fillStyle=g;c.fillRect(bx-150*u,by-150*u,300*u,300*u);
      c.fillStyle=`rgba(255,226,150,${.28*gl})`;c.strokeStyle="rgba(255,236,190,.55)";c.lineWidth=1.2;c.beginPath();c.moveTo(bx-5*u,by-14*u);c.bezierCurveTo(bx-18*u,by-4*u,bx-15*u,by+18*u,bx,by+19*u);c.bezierCurveTo(bx+15*u,by+18*u,bx+18*u,by-4*u,bx+5*u,by-14*u);c.closePath();c.fill();c.stroke();
      c.strokeStyle=`rgba(255,${Math.round(190+50*gl)},110,${gl})`;c.lineWidth=1.8*u;c.beginPath();c.moveTo(bx-4*u,by-10*u);for(let k=0;k<=6;k++)c.lineTo(bx-5*u+k*1.7*u,by+(k%2?8:-2)*u);c.lineTo(bx+4*u,by-10*u);c.stroke()}
    // steam from the valves
    for(const v of this.vents){const on=Math.sin(t*.6+v.x)>.2;if(on&&this.puffs.length<46&&Math.random()<.5)this.puffs.push({x:v.x,y:v.y,vx:rr(18,46)*u,vy:rr(-34,-12)*u,r:rr(5,9)*u,l:1})}
    this.puffs=this.puffs.filter(p=>(p.l-=dt*.5)>0);for(const p of this.puffs){p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=16*u*dt;c.fillStyle=`rgba(235,225,210,${p.l*.26})`;c.beginPath();c.arc(p.x,p.y,p.r,0,7);c.fill()}
    // dust in the lamplight
    for(let i=0;i<16;i++){const x=(i*197+t*7)%w,y=(i*131+t*4+Math.sin(t+i)*8)%h,a=.2+.2*Math.sin(t*1.3+i);c.fillStyle=`rgba(255,220,160,${a})`;c.beginPath();c.arc(x,y,1.3,0,7);c.fill()}
  }};
/* ===== level rewards: 별빛 천문대 (Lv 40) and 초신성 (Lv 50) ===== */
SCENES.starobs={
  init(w,h){
    const u=this.u=uOf(h),R=stRand(404);
    this.tw=many(Math.round(46*area(w,h)),()=>({x:rr(0,w),y:rr(0,h*.62),s:rr(.8,2),ph:rr(0,6),sp:rr(1,3)}));this.sh=[];this.next=2;
    this.ff=many(Math.round(14*area(w,h)),()=>({x:rr(0,w),y:rr(h*.66,h*.95),ph:rr(0,6),v:rr(.2,.6)}));
    this.obs={x:w*(w<700?.72:.76),y:h*.66,s:u*(w<700?.8:1.15)};
    this.L=stLayer(w,h,c=>{
      c.fillStyle=skyGrad(c,h,[[0,"#03040f"],[.35,"#0a1233"],[.6,"#172a5c"],[.72,"#2b4a7a"],[.78,"#3f6a8c"]]);c.fillRect(0,0,w,h);
      // the Milky Way: a soft band of dust with thousands of faint stars, running up to the right
      c.save();c.translate(w*.45,h*.3);c.rotate(-.5);for(let i=0;i<60;i++){const x=R(-w*.7,w*.7),y=R(-1,1)*R(0,1)*h*.11,r=R(60,170)*u;const g=c.createRadialGradient(x,y,0,x,y,r);const col=["190,170,255","255,210,180","150,190,255","255,255,255"][Math.floor(R(0,4))];g.addColorStop(0,`rgba(${col},${R(.03,.075)})`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
      for(let i=0;i<Math.round(1500*area(w,h));i++){const x=R(-w*.75,w*.75),y=R(-1,1)*R(0,1)*h*.12;c.fillStyle=`rgba(255,255,255,${R(.15,.75)})`;c.fillRect(x,y,R(.5,1.3),R(.5,1.3))}
      c.fillStyle="rgba(4,6,20,.35)";for(let i=0;i<9;i++){c.beginPath();c.ellipse(R(-w*.6,w*.6),R(-.03,.03)*h,R(50,150)*u,R(6,14)*u,R(-.2,.2),0,7);c.fill()}c.restore();
      // stars: many small, some bright with a glow and a tint
      for(let i=0;i<Math.round(520*area(w,h));i++){c.fillStyle=`rgba(255,255,255,${R(.25,.9)})`;const s=R(.5,1.5);c.fillRect(R(0,w),R(0,h*.7),s,s)}
      for(let i=0;i<26;i++){const x=R(0,w),y=R(0,h*.6),r=R(1.2,2.4)*u,col=["255,255,255","190,215,255","255,225,190"][i%3];const g=c.createRadialGradient(x,y,0,x,y,r*6);g.addColorStop(0,`rgba(${col},.55)`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.fillRect(x-r*6,y-r*6,r*12,r*12);c.fillStyle=`rgb(${col})`;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
      // a constellation drawn in faint lines
      {const P=[[.14,.2],[.19,.28],[.25,.25],[.3,.33],[.27,.42],[.19,.4]].map(([a,b])=>[w*a,h*b]);c.strokeStyle="rgba(170,200,255,.28)";c.lineWidth=1;c.beginPath();P.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.lineTo(P[1][0],P[1][1]);c.stroke();for(const p of P){c.fillStyle="#eaf2ff";c.beginPath();c.arc(p[0],p[1],2.2*u,0,7);c.fill()}}
      // glow along the horizon, mountain ranges fading with distance
      const hg=c.createLinearGradient(0,h*.55,0,h*.8);hg.addColorStop(0,"rgba(90,160,200,0)");hg.addColorStop(1,"rgba(110,190,210,.3)");c.fillStyle=hg;c.fillRect(0,h*.55,w,h*.25);
      const range=(y,amp,len,col,seed)=>{const Q=stRand(seed);c.fillStyle=col;c.beginPath();c.moveTo(0,h);let yy=y;for(let x=0;x<=w+len;x+=len){yy=y-Q(.2,1)*amp;c.lineTo(x,yy);c.lineTo(x+len*.5,y-Q(0,.5)*amp)}c.lineTo(w,h);c.fill()};
      range(h*.72,h*.13,w/7,"#1b2f55",3);range(h*.76,h*.1,w/9,"#13233f",5);range(h*.8,h*.07,w/6,"#0c1830",8);
      // the lake: the sky upside down, dimmer, with a band of light
      const lg=c.createLinearGradient(0,h*.8,0,h);lg.addColorStop(0,"#1c355c");lg.addColorStop(.4,"#0c1a36");lg.addColorStop(1,"#050a18");c.fillStyle=lg;c.fillRect(0,h*.8,w,h*.2);
      for(let i=0;i<Math.round(120*area(w,h));i++){c.fillStyle=`rgba(255,255,255,${R(.08,.35)})`;c.fillRect(R(0,w),R(h*.81,h),R(1,5),1)}
      // the hill with the observatory
      {const o=this.obs,s=o.s,x=o.x,y=o.y;c.fillStyle="#070d1e";c.beginPath();c.moveTo(x-330*s,h*.86);c.quadraticCurveTo(x-150*s,y+10*s,x,y+18*s);c.quadraticCurveTo(x+170*s,y+12*s,x+340*s,h*.88);c.lineTo(x+340*s,h);c.lineTo(x-330*s,h);c.fill();
        for(let i=0;i<9;i++){const tx=x-250*s+i*62*s+R(-10,10)*s,ty=y+34*s+Math.abs(i-4)*7*s,ts=R(.7,1.2)*s;c.fillStyle="#050a16";for(let k=0;k<3;k++){c.beginPath();c.moveTo(tx,ty-46*ts+k*11*ts);c.lineTo(tx-(8+k*5)*ts,ty-18*ts+k*10*ts);c.lineTo(tx+(8+k*5)*ts,ty-18*ts+k*10*ts);c.fill()}}
        // building and dome, lit from the upper left by starlight
        let g=c.createLinearGradient(x-46*s,0,x+46*s,0);g.addColorStop(0,"#9fb0c8");g.addColorStop(.5,"#5f6f8a");g.addColorStop(1,"#27324a");c.fillStyle=g;c.fillRect(x-46*s,y-22*s,92*s,42*s);
        c.fillStyle="#1a2338";c.fillRect(x-50*s,y-26*s,100*s,6*s);
        g=c.createRadialGradient(x-18*s,y-62*s,4*s,x,y-26*s,56*s);g.addColorStop(0,"#f1f5fb");g.addColorStop(.5,"#a9b7cc");g.addColorStop(1,"#39465f");c.fillStyle=g;c.beginPath();c.arc(x,y-26*s,46*s,Math.PI,0);c.fill();
        c.strokeStyle="rgba(20,28,46,.5)";c.lineWidth=1;for(let k=1;k<6;k++){c.beginPath();c.ellipse(x,y-26*s,46*s*Math.abs(Math.cos(k*.52)),46*s,0,Math.PI,0);c.stroke()}
        c.fillStyle="#060a16";c.beginPath();c.moveTo(x+6*s,y-26*s);c.lineTo(x+10*s,y-71*s);c.lineTo(x+24*s,y-66*s);c.lineTo(x+22*s,y-26*s);c.fill();
        // the telescope looking out of the slit
        c.save();c.translate(x+15*s,y-52*s);c.rotate(-1.05);g=c.createLinearGradient(0,-6*s,0,6*s);g.addColorStop(0,"#e8edf5");g.addColorStop(1,"#5a6880");c.fillStyle=g;c.fillRect(-6*s,-5*s,44*s,10*s);c.fillStyle="#2a3550";c.fillRect(36*s,-6.500*s,6*s,13*s);c.restore();
        this.win=[[x-30*s,y-10*s],[x-8*s,y-10*s],[x+16*s,y-10*s]].map(([a,b])=>({x:a,y:b,w:12*s,h:16*s}));c.fillStyle="#121a2e";c.fillRect(x-6*s,y+2*s,12*s,18*s)}
    });
  },
  draw(c,t,dt,w,h){
    const u=this.u;c.drawImage(this.L,0,0,w,h);
    // faint aurora curtains low in the sky
    c.save();c.globalCompositeOperation="lighter";for(let k=0;k<3;k++){const g=c.createLinearGradient(0,h*.42,0,h*.72);g.addColorStop(0,"rgba(80,255,190,0)");g.addColorStop(.6,`rgba(${k===1?120:70},255,${k===2?240:180},.07)`);g.addColorStop(1,"rgba(80,255,190,0)");c.fillStyle=g;c.beginPath();c.moveTo(0,h*.74);for(let x=0;x<=w;x+=28)c.lineTo(x,h*(.5+k*.03)+Math.sin(x/210+t*.25+k*2)*h*.04);c.lineTo(w,h*.74);c.fill()}c.restore();
    // twinkling
    for(const s of this.tw){const a=.35+.65*Math.abs(Math.sin(t*s.sp+s.ph)),r=s.s*u;c.fillStyle=`rgba(255,255,255,${a})`;c.fillRect(s.x-.6,s.y-r*2.2*a,1.2,r*4.4*a);c.fillRect(s.x-r*2.2*a,s.y-.6,r*4.4*a,1.2);c.beginPath();c.arc(s.x,s.y,r*.8,0,7);c.fill()}
    // shooting stars
    this.next-=dt;if(this.next<=0){this.next=rr(2.5,7);this.sh.push({x:rr(w*.1,w*.9),y:rr(0,h*.3),vx:rr(-520,-260)*u,vy:rr(160,300)*u,l:1})}
    this.sh=this.sh.filter(s=>(s.l-=dt*1.1)>0);for(const s of this.sh){s.x+=s.vx*dt;s.y+=s.vy*dt;const g=c.createLinearGradient(s.x,s.y,s.x-s.vx*.16,s.y-s.vy*.16);g.addColorStop(0,`rgba(255,255,255,${s.l})`);g.addColorStop(1,"rgba(255,255,255,0)");c.strokeStyle=g;c.lineWidth=2*u;c.lineCap="round";c.beginPath();c.moveTo(s.x,s.y);c.lineTo(s.x-s.vx*.16,s.y-s.vy*.16);c.stroke()}
    // observatory windows, a light sweeping from the dome now and then
    for(const k of this.win||[]){c.fillStyle=`rgba(255,214,130,${.75+.15*Math.sin(t*2+k.x)})`;c.fillRect(k.x,k.y,k.w,k.h)}
    {const o=this.obs,s=o.s,x=o.x+15*s,y=o.y-52*s,a=-1.05;c.save();c.translate(x,y);c.rotate(a);const g=c.createLinearGradient(40*s,0,420*s,0);g.addColorStop(0,`rgba(190,220,255,${.16+.06*Math.sin(t*.8)})`);g.addColorStop(1,"rgba(190,220,255,0)");c.fillStyle=g;c.beginPath();c.moveTo(40*s,-6*s);c.lineTo(420*s,-46*s);c.lineTo(420*s,46*s);c.lineTo(40*s,6*s);c.fill();c.restore()}
    // lake shimmer and fireflies
    for(let i=0;i<22;i++){const x=(i*173+t*9)%w,y=h*.82+((i*61)%Math.round(h*.16)),a=.12+.2*Math.abs(Math.sin(t*1.7+i));c.fillStyle=`rgba(200,225,255,${a})`;c.fillRect(x,y,(8+i%5*4)*u,1.2)}
    for(const f of this.ff){const x=f.x+Math.sin(t*f.v+f.ph)*30,y=f.y+Math.cos(t*f.v*1.3+f.ph)*14,a=.3+.7*Math.abs(Math.sin(t*2+f.ph));c.fillStyle=`rgba(220,255,160,${a})`;c.beginPath();c.arc(x,y,1.7,0,7);c.fill()}
  }};
SCENES.nova={
  init(w,h){
    const u=this.u=uOf(h),R=stRand(909);this.cx=w*(w<700?.5:.62);this.cy=h*(w<700?.34:.42);
    this.pt=many(Math.round(90*area(w,h)),()=>({a:rr(0,6.283),d:rr(0,1),v:rr(.05,.22),s:rr(.8,2.4),c:["255,240,200","255,170,110","255,120,190","170,190,255"][Math.floor(rr(0,4))]}));
    this.L=stLayer(w,h,c=>{
      c.fillStyle="#02020a";c.fillRect(0,0,w,h);
      // nebula: layers of coloured gas around the blast
      for(let i=0;i<90;i++){const a=R(0,6.283),d=Math.pow(R(0,1),.7)*Math.max(w,h)*.55,x=this.cx+Math.cos(a)*d,y=this.cy+Math.sin(a)*d*.8,r=R(60,220)*u,col=["255,90,140","255,150,70","120,90,255","60,170,220","255,210,150"][Math.floor(R(0,5))];const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${col},${R(.04,.11)})`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
      for(let i=0;i<Math.round(700*area(w,h));i++){c.fillStyle=`rgba(255,255,255,${R(.2,.9)})`;const s=R(.5,1.6);c.fillRect(R(0,w),R(0,h),s,s)}
      // filaments thrown out by the explosion
      c.save();c.translate(this.cx,this.cy);c.globalCompositeOperation="lighter";c.lineCap="round";
      for(let i=0;i<120;i++){const a=R(0,6.283),r0=R(40,120)*u,r1=r0+R(60,330)*u,bend=R(-.25,.25),col=["255,150,90","255,90,150","255,220,160","150,130,255"][Math.floor(R(0,4))];
        c.strokeStyle=`rgba(${col},${R(.05,.2)})`;c.lineWidth=R(.8,2.6)*u;c.beginPath();c.moveTo(Math.cos(a)*r0,Math.sin(a)*r0*.85);c.quadraticCurveTo(Math.cos(a+bend)*(r0+r1)/2,Math.sin(a+bend)*(r0+r1)/2*.85,Math.cos(a+bend*1.6)*r1,Math.sin(a+bend*1.6)*r1*.85);c.stroke()}
      c.restore();
      // a dark planet and its moon in front
      {const x=w*.14,y=h*.86,r=150*u;let g=c.createRadialGradient(x+r*.5,y-r*.6,r*.1,x,y,r);g.addColorStop(0,"#5a3550");g.addColorStop(.5,"#231428");g.addColorStop(1,"#05030a");c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,7);c.fill();
        c.strokeStyle="rgba(255,170,120,.45)";c.lineWidth=2*u;c.beginPath();c.arc(x,y,r,-1.5,-.05);c.stroke();
        const mx=w*.3,my=h*.74,mr=20*u;g=c.createRadialGradient(mx+mr*.4,my-mr*.5,1,mx,my,mr);g.addColorStop(0,"#d9b8b0");g.addColorStop(1,"#1a1016");c.fillStyle=g;c.beginPath();c.arc(mx,my,mr,0,7);c.fill()}
    });
    // the rays of the core, turned slowly each frame
    const S=Math.ceil(Math.min(w,h)*.9);this.rs=S;this.rays=stLayer(S,S,c=>{c.translate(S/2,S/2);for(let i=0;i<46;i++){const a=R(0,6.283),len=R(.18,.5)*S,wd=R(.006,.03);const g=c.createLinearGradient(0,0,Math.cos(a)*len,Math.sin(a)*len);g.addColorStop(0,"rgba(255,245,220,.5)");g.addColorStop(1,"rgba(255,180,120,0)");c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a-wd)*len,Math.sin(a-wd)*len);c.lineTo(Math.cos(a+wd)*len,Math.sin(a+wd)*len);c.fill()}});
  },
  draw(c,t,dt,w,h){
    const u=this.u,x=this.cx,y=this.cy;c.drawImage(this.L,0,0,w,h);
    c.save();c.globalCompositeOperation="lighter";
    // shock waves rolling outward
    for(let k=0;k<3;k++){const p=((t*.09+k/3)%1),r=(40+p*520)*u,a=(1-p)*.5;c.strokeStyle=`rgba(255,${Math.round(200-p*90)},${Math.round(150+p*80)},${a})`;c.lineWidth=(10-p*8)*u;c.beginPath();c.ellipse(x,y,r,r*.85,0,0,7);c.stroke();c.strokeStyle=`rgba(255,255,255,${a*.6})`;c.lineWidth=1.5*u;c.beginPath();c.ellipse(x,y,r+7*u,(r+7*u)*.85,0,0,7);c.stroke()}
    // rays, two layers turning opposite ways
    const pul=1+.06*Math.sin(t*2.2),S=this.rs;c.save();c.translate(x,y);c.rotate(t*.03);c.globalAlpha=.8;c.drawImage(this.rays,-S/2*pul,-S/2*pul,S*pul,S*pul);c.rotate(-t*.07+1);c.globalAlpha=.5;c.drawImage(this.rays,-S*.36,-S*.36,S*.72,S*.72);c.restore();c.globalAlpha=1;
    // matter streaming away
    for(const p of this.pt){p.d+=p.v*dt;if(p.d>1){p.d=0;p.a=rr(0,6.283)}const r=(30+p.d*p.d*620)*u,px=x+Math.cos(p.a)*r,py=y+Math.sin(p.a)*r*.85,a=(1-p.d)*.9;c.fillStyle=`rgba(${p.c},${a})`;c.beginPath();c.arc(px,py,p.s*u*(1+p.d),0,7);c.fill()}
    // the core: white heart, golden and rose halos, a lens streak
    const core=(r,col,a)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${col},${a})`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)};
    core(300*u*pul,"255,120,170",.2);core(170*u*pul,"255,190,110",.45);core(80*u*pul,"255,240,200",.9);core(34*u*pul,"255,255,255",1);
    const fl=c.createLinearGradient(x-420*u,0,x+420*u,0);fl.addColorStop(0,"rgba(180,200,255,0)");fl.addColorStop(.5,`rgba(220,230,255,${.5+.2*Math.sin(t*3)})`);fl.addColorStop(1,"rgba(180,200,255,0)");c.fillStyle=fl;c.fillRect(x-420*u,y-2*u,840*u,4*u);
    c.restore();
    for(let i=0;i<18;i++){const sx=(i*197)%w,sy=(i*131)%h,a=Math.max(0,Math.sin(t*2.3+i*1.7));c.fillStyle=`rgba(255,255,255,${a})`;c.fillRect(sx-.7,sy-4*a,1.4,8*a);c.fillRect(sx-4*a,sy-.7,8*a,1.4)}
  }};
/* ===== 로열 카지노 (third build): one room in one-point perspective. Everything is placed in metres and projected
   through a single camera, so walls, tables, machines and people all shrink with distance the same way.
   Slot machines stand along the walls (never in front of the tables); people have real proportions. ===== */
SCENES.casino={
  init(w,h){
    const R=stRand(77),F=this.F=Math.min(h,w*1.7),cx=w/2,hy=h*.36,EY=this.EY=2.3,ZW=13,CH=4.3;
    const P=this.P=(X,Y,Z)=>[cx+X*F/Z,hy+(EY-Y)*F/Z],pm=Z=>F/Z;
    const XW=Math.max(3.4,Math.min(7.5,(w/2)/pm(ZW)*.56)),bw=Math.min(2.6,XW-2.3);
    const poly=(c,p)=>{c.beginPath();for(let i=0;i<p.length;i++)i?c.lineTo(p[i][0],p[i][1]):c.moveTo(p[i][0],p[i][1]);c.closePath()};
    const ell=(c,X,Y,Z,rx,rz)=>{c.beginPath();for(let i=0;i<=28;i++){const a=i/28*Math.PI*2,p=P(X+Math.cos(a)*rx,Y,Z+Math.sin(a)*rz);i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])}c.closePath()};
    const lg=(c,x0,y0,x1,y1,st)=>{const g=c.createLinearGradient(x0,y0,x1,y1);for(const s of st)g.addColorStop(s[0],s[1]);return g};
    const rg=(c,x,y,r,st)=>{const g=c.createRadialGradient(x,y,0,x,y,r);for(const s of st)g.addColorStop(s[0],s[1]);return g};
    const fr=(X0,Y1,X1,Y0,Z)=>{const a=P(X0,Y1,Z),b=P(X1,Y0,Z);return[a[0],a[1],b[0]-a[0],b[1]-a[1]]};   // screen rect of a rectangle facing the camera
    const glow=(c,x,y,r,col,a)=>{c.save();c.globalCompositeOperation="lighter";c.fillStyle=rg(c,x,y,r,[[0,`rgba(${col},${a})`],[1,`rgba(${col},0)`]]);c.fillRect(x-r,y-r,2*r,2*r);c.restore()};
    const shadow=(c,X,Z,rx,rz)=>{for(let i=0;i<3;i++){ell(c,X,0,Z,rx*(1-i*.22),rz*(1-i*.22));c.fillStyle="rgba(0,0,0,.2)";c.fill()}};

    /* ---------- people (drawn in metres, y up, origin at the feet) ---------- */
    const head=(c,cy,o,back)=>{const y=v=>cy+v,f=o.sex==="f";
      c.fillStyle=o.skin2;c.fillRect(-.043,cy-.06,.086,.1);
      if(!back){c.fillStyle="rgba(0,0,0,.3)";c.beginPath();c.ellipse(0,cy-.012,.05,.02,0,0,7);c.fill()}
      c.fillStyle=o.skin2;c.beginPath();c.ellipse(-.082,y(.122),.012,.024,0,0,7);c.ellipse(.082,y(.122),.012,.024,0,0,7);c.fill();
      c.fillStyle=lg(c,0,y(.24),0,cy,[[0,o.skin],[.55,o.skin],[1,o.skin2]]);
      c.beginPath();c.moveTo(0,cy);c.bezierCurveTo(-.056,cy,-.079,y(.06),-.08,y(.13));c.bezierCurveTo(-.081,y(.205),-.045,y(.232),0,y(.232));c.bezierCurveTo(.045,y(.232),.081,y(.205),.08,y(.13));c.bezierCurveTo(.079,y(.06),.056,cy,0,cy);c.fill();
      if(!back){
        c.fillStyle="rgba(35,18,10,.3)";c.beginPath();c.ellipse(-.033,y(.128),.022,.012,0,0,7);c.ellipse(.033,y(.128),.022,.012,0,0,7);c.fill();
        c.fillStyle="rgba(20,10,6,.6)";c.beginPath();c.ellipse(-.033,y(.124),.011,.005,0,0,7);c.ellipse(.033,y(.124),.011,.005,0,0,7);c.fill();
        c.strokeStyle="rgba(35,18,10,.5)";c.lineWidth=.007;c.beginPath();c.moveTo(-.052,y(.146));c.lineTo(-.016,y(.149));c.moveTo(.016,y(.149));c.lineTo(.052,y(.146));c.stroke();
        c.strokeStyle="rgba(60,25,12,.3)";c.lineWidth=.008;c.beginPath();c.moveTo(.004,y(.122));c.lineTo(.011,y(.084));c.lineTo(-.005,y(.079));c.stroke();
        c.strokeStyle="rgba(110,40,35,.6)";c.lineWidth=.008;c.beginPath();c.moveTo(-.022,y(.05));c.quadraticCurveTo(0,y(.046),.022,y(.05));c.stroke()}
      c.fillStyle=lg(c,0,y(.26),0,y(.08),[[0,o.hair2],[.5,o.hair],[1,o.hair]]);c.beginPath();
      if(back){c.moveTo(-.084,y(.1));c.bezierCurveTo(-.097,y(.23),-.045,y(.26),0,y(.26));c.bezierCurveTo(.045,y(.26),.097,y(.23),.084,y(.1));
        if(f&&o.long){c.quadraticCurveTo(.115,cy-.08,.085,cy-.24);c.lineTo(-.085,cy-.24);c.quadraticCurveTo(-.115,cy-.08,-.084,y(.1))}else{c.quadraticCurveTo(.07,y(.035),0,y(.025));c.quadraticCurveTo(-.07,y(.035),-.084,y(.1))}c.fill();
        if(f&&!o.long){c.beginPath();c.ellipse(0,y(.215),.052,.05,0,0,7);c.fill()}}
      else{c.moveTo(-.084,y(.12));c.bezierCurveTo(-.097,y(.23),-.045,y(.26),0,y(.26));c.bezierCurveTo(.045,y(.26),.097,y(.23),.084,y(.12));c.quadraticCurveTo(.076,y(.19),.03,y(.202));c.quadraticCurveTo(-.04,y(.214),-.084,y(.12));c.fill()}};
    const torso=(c,o,sw,wa,hw,ny,by,wy)=>{
      c.beginPath();c.moveTo(-.05,ny);c.quadraticCurveTo(-sw+.03,ny-.005,-sw,ny-.075);c.quadraticCurveTo(-sw+.03,(ny+wy)/2,-wa,wy);c.lineTo(-hw,by);c.lineTo(hw,by);c.lineTo(wa,wy);c.quadraticCurveTo(sw-.03,(ny+wy)/2,sw,ny-.075);c.quadraticCurveTo(sw-.03,ny-.005,.05,ny);c.closePath();
      c.fillStyle=lg(c,-sw,0,sw,0,[[0,o.top],[.55,o.top],[1,o.top2]]);c.fill();c.fillStyle=lg(c,0,ny,0,by,[[0,"rgba(0,0,0,0)"],[1,"rgba(0,0,0,.4)"]]);c.fill();
      if(o.back){
        if(o.fit==="dress"){c.fillStyle=o.skin;c.beginPath();c.moveTo(-sw+.03,ny-.05);c.quadraticCurveTo(-.06,ny,-.05,ny);c.lineTo(.05,ny);c.quadraticCurveTo(.06,ny,sw-.03,ny-.05);c.quadraticCurveTo(0,ny-.3,-sw+.03,ny-.05);c.fill();c.strokeStyle="rgba(60,25,12,.22)";c.lineWidth=.007;c.beginPath();c.moveTo(0,ny-.02);c.lineTo(0,ny-.17);c.stroke()}
        else{c.strokeStyle="rgba(0,0,0,.28)";c.lineWidth=.008;c.beginPath();c.moveTo(0,ny-.04);c.lineTo(0,by+.02);c.stroke();c.strokeStyle=o.top2;c.lineWidth=.022;c.beginPath();c.moveTo(-.06,ny-.004);c.quadraticCurveTo(0,ny-.03,.06,ny-.004);c.stroke()}}
      else if(o.fit==="vest"){
        c.fillStyle=lg(c,-sw,0,sw,0,[[0,"#26262e"],[1,"#0b0b0f"]]);c.beginPath();c.moveTo(-sw+.04,ny-.06);c.lineTo(-.055,ny-.006);c.lineTo(0,ny-.3);c.lineTo(.055,ny-.006);c.lineTo(sw-.04,ny-.06);c.quadraticCurveTo(sw-.05,(ny+wy)/2,wa,wy);c.lineTo(hw,by);c.lineTo(-hw,by);c.lineTo(-wa,wy);c.quadraticCurveTo(-sw+.05,(ny+wy)/2,-sw+.04,ny-.06);c.fill();
        c.fillStyle="#0b0b0f";c.beginPath();c.moveTo(0,ny-.032);c.lineTo(-.046,ny-.01);c.lineTo(-.046,ny-.054);c.closePath();c.moveTo(0,ny-.032);c.lineTo(.046,ny-.01);c.lineTo(.046,ny-.054);c.closePath();c.fill();
        c.fillStyle="rgba(214,184,116,.75)";for(let i=0;i<3;i++){c.beginPath();c.arc(0,ny-.34-i*.065,.008,0,7);c.fill()}}
      else if(o.fit==="suit"){
        c.fillStyle="#dcdce2";c.beginPath();c.moveTo(-.04,ny-.004);c.lineTo(0,ny-.21);c.lineTo(.04,ny-.004);c.fill();
        c.fillStyle=o.tie||"#4a0e16";c.beginPath();c.moveTo(-.012,ny-.02);c.lineTo(.012,ny-.02);c.lineTo(.017,ny-.17);c.lineTo(0,ny-.205);c.lineTo(-.017,ny-.17);c.fill();
        c.strokeStyle="rgba(0,0,0,.4)";c.lineWidth=.008;c.beginPath();c.moveTo(-.05,ny-.01);c.lineTo(-.088,ny-.1);c.lineTo(0,ny-.225);c.lineTo(.088,ny-.1);c.lineTo(.05,ny-.01);c.stroke()}
      else if(o.fit==="dress"){c.fillStyle=o.skin;c.beginPath();c.moveTo(-sw+.03,ny-.05);c.quadraticCurveTo(-.06,ny,-.05,ny);c.lineTo(.05,ny);c.quadraticCurveTo(.06,ny,sw-.03,ny-.05);c.quadraticCurveTo(0,ny-.24,-sw+.03,ny-.05);c.fill()}};
    const rim=(c,sw,ny,cy)=>{c.save();c.globalCompositeOperation="lighter";c.strokeStyle="rgba(255,214,150,.22)";c.lineWidth=.014;c.beginPath();c.moveTo(-sw+.012,ny-.07);c.quadraticCurveTo(-sw+.04,ny-.01,-.06,ny-.006);c.moveTo(sw-.012,ny-.07);c.quadraticCurveTo(sw-.04,ny-.01,.06,ny-.006);c.stroke();c.beginPath();c.ellipse(0,cy+.135,.08,.118,0,Math.PI*.18,Math.PI*.82);c.stroke();c.restore()};
    const sleeves=o=>o.fit==="dress"?[o.skin,o.skin2,.066]:[o.sleeve||o.top,o.sleeve2||o.top2,.086];
    const stand=(c,X,Z,o)=>{const k=pm(Z)*(o.h||1),g=P(X,0,Z),f=o.sex==="f",sw=f?.185:.215,wa=f?.125:.155,hw=f?.175:.165,sl=sleeves(o);
      shadow(c,X,Z,.36,.2);c.save();c.translate(g[0],g[1]);c.scale(o.flip?-k:k,-k);c.lineCap="round";c.lineJoin="round";
      if(f&&o.long&&!o.back){c.fillStyle=o.hair;c.beginPath();c.moveTo(-.095,1.7);c.quadraticCurveTo(-.13,1.5,-.1,1.36);c.lineTo(.1,1.36);c.quadraticCurveTo(.13,1.5,.095,1.7);c.fill()}
      if(f){c.fillStyle=o.skin2;c.beginPath();c.moveTo(-.12,.45);c.lineTo(-.085,.06);c.lineTo(-.045,.06);c.lineTo(-.03,.45);c.closePath();c.moveTo(.03,.45);c.lineTo(.045,.06);c.lineTo(.085,.06);c.lineTo(.12,.45);c.closePath();c.fill();
        c.fillStyle="#0d0a0c";c.beginPath();c.ellipse(-.065,.035,.04,.035,0,0,7);c.ellipse(.065,.035,.04,.035,0,0,7);c.fill();
        c.fillStyle=lg(c,-.2,0,.2,0,[[0,o.top],[.5,o.top],[1,o.top2]]);c.beginPath();c.moveTo(-wa,1.08);c.quadraticCurveTo(-hw-.035,.92,-hw-.01,.42);c.lineTo(hw+.01,.42);c.quadraticCurveTo(hw+.035,.92,wa,1.08);c.fill();c.fillStyle=lg(c,0,1.08,0,.42,[[0,"rgba(0,0,0,.25)"],[1,"rgba(0,0,0,.5)"]]);c.fill()}
      else{c.fillStyle=lg(c,-.2,0,.2,0,[[0,o.bot||"#1c1c22"],[1,"#09090c"]]);c.beginPath();c.moveTo(-hw,1);c.lineTo(-hw+.005,.5);c.lineTo(-.15,.05);c.lineTo(-.045,.05);c.lineTo(-.012,.5);c.lineTo(0,.84);c.lineTo(.012,.5);c.lineTo(.045,.05);c.lineTo(.15,.05);c.lineTo(hw-.005,.5);c.lineTo(hw,1);c.fill();
        c.fillStyle="#070709";c.beginPath();c.ellipse(-.1,.03,.065,.035,0,0,7);c.ellipse(.1,.03,.065,.035,0,0,7);c.fill()}
      if(o.arms!==false)for(const d of[-1,1]){c.strokeStyle=d<0?sl[0]:sl[1];c.lineWidth=sl[2];c.beginPath();c.moveTo(d*(sw-.02),1.41);c.lineTo(d*(sw+.035),1.13);c.lineTo(d*(sw+.02),.9);c.stroke();c.fillStyle=o.skin2;c.beginPath();c.ellipse(d*(sw+.02),.84,.034,.052,0,0,7);c.fill()}
      torso(c,o,sw,wa,hw,1.5,.94,1.08);head(c,1.535,o,o.back);rim(c,sw,1.5,1.535);c.restore()};
    const stool=(c,X,Z)=>{const k=pm(Z),a=P(X,0,Z),b=P(X,.68,Z);shadow(c,X,Z,.3,.3);ell(c,X,.02,Z,.2,.2);c.fillStyle="#141012";c.fill();
      c.strokeStyle=lg(c,a[0]-.03*k,0,a[0]+.03*k,0,[[0,"#3a3a40"],[.4,"#b9bcc6"],[1,"#2a2a30"]]);c.lineWidth=.05*k;c.lineCap="butt";c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke();
      ell(c,X,.26,Z,.16,.16);c.strokeStyle="#8d7848";c.lineWidth=Math.max(1,.02*k);c.stroke();
      const l=P(X-.2,.67,Z),r=P(X+.2,.74,Z);ell(c,X,.67,Z,.2,.2);c.fillStyle="#1a0c0e";c.fill();c.fillRect(l[0],r[1],r[0]-l[0],l[1]-r[1]);ell(c,X,.74,Z,.2,.2);c.fillStyle=lg(c,l[0],0,r[0],0,[[0,"#6a1f28"],[1,"#3a0e14"]]);c.fill()};
    const sit=(c,X,Z,o)=>{const k=pm(Z)*(o.h||1),g=P(X,0,Z),f=o.sex==="f",sw=f?.185:.215,sl=sleeves(o),T=()=>{c.save();c.translate(g[0],g[1]);c.scale(o.flip?-k:k,-k);c.lineCap="round";c.lineJoin="round"};
      stool(c,X,Z);T();
      for(const d of[-1,1]){c.fillStyle=f?lg(c,d*.05,0,d*.22,0,[[0,o.skin2],[1,o.skin]]):lg(c,d*.05,0,d*.22,0,[[0,"#0a0a0d"],[1,"#1d1d24"]]);c.beginPath();c.moveTo(d*.085,.72);c.lineTo(d*.095,.31);c.lineTo(d*.16,.31);c.lineTo(d*.2,.72);c.fill()}
      c.fillStyle="#070709";c.beginPath();c.ellipse(-.125,.285,.055,.04,0,0,7);c.ellipse(.125,.285,.055,.04,0,0,7);c.fill();
      for(const d of[-1,1]){c.strokeStyle=d<0?sl[0]:sl[1];c.lineWidth=sl[2];c.beginPath();c.moveTo(d*(sw-.02),1.3);c.lineTo(d*(sw+.06),1.05);c.lineTo(d*(sw-.04),1.01);c.stroke()}
      c.fillStyle=f?o.top2:"#0e0e12";c.beginPath();c.ellipse(0,.78,.2,.055,0,0,7);c.fill();
      torso(c,o,sw,f?.14:.165,.19,1.375,.77,.98);head(c,1.41,o,true);rim(c,sw,1.375,1.41);c.restore()};
    const arm=this.arm=(c,S,E,H,c1,c2,skin)=>{const a=P(S[0],S[1],S[2]),b=P(E[0],E[1],E[2]),d=P(H[0],H[1],H[2]),k=pm(H[2]);c.lineCap="round";c.lineJoin="round";
      c.strokeStyle=c2;c.lineWidth=.09*k;c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.lineTo(d[0],d[1]);c.stroke();c.strokeStyle=c1;c.lineWidth=.07*k;c.stroke();
      c.fillStyle=skin;c.beginPath();c.ellipse(d[0],d[1],.045*k,.032*k,0,0,7);c.fill()};
    const SK=[["#e3b592","#ae7a56"],["#d1a07a","#986846"],["#96623f","#603b25"],["#efcbae","#bd8d6b"]];
    const per=(sex,sk,hair,hair2,top,top2,fit,x)=>Object.assign({sex,skin:SK[sk][0],skin2:SK[sk][1],hair,hair2,top,top2,fit},x||{});
    const DEAL=x=>per("m",0,"#1c1410","#4a3628","#ecebf0","#b4b7c2","vest",x);

    /* ---------- slot machine: a cabinet whose front is the surface S(u,v) (metres across, metres down) ---------- */
    const HUE=[["#f3d28a","#a8721a","#1e1104"],["#e79ab8","#8a2456","#1c0612"],["#93cfe6","#1c6388","#04121a"],["#b4dc9c","#35783a","#071a0a"],["#bfa6e6","#55349a","#100722"]];
    const SYM=this.SYM=["7","★","♦","♣","♥","$"],SCOL=this.SCOL=["#c81d30","#c98a10","#c81d30","#1b1b1f","#c81d30","#1a7a43"];
    const mat=(S,u0,v0,u1,v1,lw,lh)=>{const o=S(u0,v0),a=S(u1,v0),b=S(u0,v1);return[(a[0]-o[0])/lw,(a[1]-o[1])/lw,(b[0]-o[0])/lh,(b[1]-o[1])/lh,o[0],o[1]]};
    this.slots=[];
    const slotDraw=(c,S,i,act)=>{const W=.62,H=1.9,hue=HUE[i%5],q=(u0,v0,u1,v1)=>[S(u0,v0),S(u1,v0),S(u1,v1),S(u0,v1)],a=S(0,0),b=S(W,H);
      poly(c,q(0,0,W,H));c.fillStyle=lg(c,a[0],0,b[0],0,[[0,"#26262e"],[.5,"#16161c"],[1,"#0a0a0e"]]);c.fill();c.strokeStyle="rgba(190,195,215,.4)";c.lineWidth=1;c.stroke();
      const t0=S(.04,.05),t1=S(.04,.36);poly(c,q(.04,.05,W-.04,.36));c.fillStyle=lg(c,0,t0[1],0,t1[1],[[0,hue[0]],[1,hue[1]]]);c.fill();
      poly(c,q(.05,.42,W-.05,.98));c.fillStyle="#04050a";c.fill();
      const r0=S(0,.46)[1],r1=S(0,.94)[1];for(let r=0;r<3;r++){poly(c,q(.075+r*.16,.46,.225+r*.16,.94));c.fillStyle=lg(c,0,r0,0,r1,[[0,"#7d7a70"],[.5,"#f1ede0"],[1,"#7d7a70"]]);c.fill()}
      const d0=S(0,1.02)[1],d1=S(0,1.15)[1];poly(c,q(-.015,1.02,W+.015,1.15));c.fillStyle=lg(c,0,d0,0,d1,[[0,"#5a5d68"],[1,"#1c1d24"]]);c.fill();
      ["#e0b23a","#3aa3d0","#d0507c","#5cba6c"].forEach((col,j)=>{poly(c,q(.08+j*.125,1.06,.165+j*.125,1.11));c.fillStyle=col;c.fill()});
      const p0=S(0,1.22)[1],p1=S(0,1.72)[1];poly(c,q(.06,1.22,W-.06,1.72));c.fillStyle=lg(c,0,p0,0,p1,[[0,hue[1]],[1,hue[2]]]);c.fill();
      poly(c,[S(W/2,1.3),S(W-.15,1.47),S(W/2,1.64),S(.15,1.47)]);c.fillStyle="rgba(255,255,255,.16)";c.fill();
      poly(c,q(0,1.78,W,H));c.fillStyle="#07070a";c.fill();
      c.save();c.transform.apply(c,mat(S,.04,.05,W-.04,.36,100,56));c.textAlign="center";c.textBaseline="middle";c.font='900 30px "Black Han Sans",sans-serif';c.fillStyle="rgba(40,14,4,.85)";c.fillText(["LUCKY","777","BAR","GOLD","WILD"][i%5],50,30);c.restore();
      const m=mat(S,.075,.46,.545,.94,94,96);
      if(!act){c.save();c.transform.apply(c,m);c.textAlign="center";c.textBaseline="middle";c.font='900 34px "Black Han Sans",sans-serif';for(let r=0;r<3;r++){const s=(i*3+r*5+2)%6;c.fillStyle=SCOL[s];c.fillText(SYM[s],15+r*32,50)}c.restore()}
      const g=S(W/2,.7);glow(c,g[0],g[1],(b[1]-a[1])*.55,"255,236,190",.1);
      this.slots.push({m,tq:q(.04,.05,W-.04,.36),sq:q(.05,.42,W-.05,.98),act,ph:i*1.7,g,gr:(b[1]-a[1])*.7})};

    this.ch=[];
    this.L=stLayer(w,h,c=>{c.lineJoin="round";
      /* ---------- the room ---------- */
      c.fillStyle="#080304";c.fillRect(0,0,w,h);const NZ=1.2,wb=P(0,0,ZW)[1],wt=P(0,CH,ZW)[1],kw=pm(ZW);
      poly(c,[P(-XW,CH,ZW),P(XW,CH,ZW),P(XW,CH,NZ),P(-XW,CH,NZ)]);c.fillStyle=lg(c,0,0,0,wt,[[0,"#060203"],[1,"#1d0a0d"]]);c.fill();
      {const n=Math.max(2,Math.round(2*XW/1.7)),sx=2*XW/n;c.strokeStyle="rgba(214,170,90,.2)";c.lineWidth=1.2;
        for(let i=0;i<=n;i++){const a=P(-XW+i*sx,CH,ZW),b=P(-XW+i*sx,CH,NZ);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()}
        for(let Z=ZW;Z>2.4;Z-=1.7){const a=P(-XW,CH,Z),b=P(XW,CH,Z);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()}
        for(let Z=ZW-.85;Z>3.4;Z-=1.7)for(let i=0;i<n;i++){const X=-XW+(i+.5)*sx,p=P(X,CH,Z);ell(c,X,CH,Z,.11,.11);c.fillStyle="#ffe9bd";c.fill();glow(c,p[0],p[1],.7*pm(Z),"255,214,150",.3)}}
      poly(c,[P(-XW,0,ZW),P(XW,0,ZW),P(XW,0,NZ),P(-XW,0,NZ)]);c.fillStyle=lg(c,0,wb,0,h,[[0,"#1c070b"],[.35,"#3b0e17"],[1,"#2c0a11"]]);c.fill();
      for(let Z=ZW-.6,zi=0;Z>3.2;Z-=1.1,zi++)for(let X=-XW+.55+(zi%2)*.55;X<XW;X+=1.1){poly(c,[P(X,0,Z+.3),P(X+.3,0,Z),P(X,0,Z-.3),P(X-.3,0,Z)]);c.fillStyle="rgba(214,170,90,.09)";c.fill();ell(c,X,0,Z,.1,.1);c.fillStyle="rgba(18,4,8,.35)";c.fill()}
      this.lamps=[];
      for(const d of[-1,1]){const xc=P(d*XW,0,ZW)[0];poly(c,[P(d*XW,0,ZW),P(d*XW,CH,ZW),P(d*XW,CH,NZ),P(d*XW,0,NZ)]);c.fillStyle=lg(c,xc,0,xc+d*w*.45,0,[[0,"#2e0c14"],[1,"#12050a"]]);c.fill();
        poly(c,[P(d*XW,0,ZW),P(d*XW,1,ZW),P(d*XW,1,NZ),P(d*XW,0,NZ)]);c.fillStyle="rgba(0,0,0,.3)";c.fill();
        for(const Y of[1,CH-.14]){const a=P(d*XW,Y,ZW),b=P(d*XW,Y,NZ);c.strokeStyle="rgba(214,170,90,.45)";c.lineWidth=1.4;c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()}
        for(let Z=ZW-1.7;Z>2.5;Z-=1.7){const a=P(d*XW,0,Z),b=P(d*XW,CH,Z);c.strokeStyle="rgba(201,160,80,.5)";c.lineWidth=Math.max(1.5,.1*pm(Z)*.35);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke();
          const l=P(d*XW,2.85,Z+.85);c.fillStyle="#f6e3b4";c.beginPath();c.ellipse(l[0],l[1],.05*pm(Z+.85),.12*pm(Z+.85),0,0,7);c.fill();glow(c,l[0],l[1],1.1*pm(Z+.85),"255,200,130",.3)}}
      c.fillStyle=lg(c,0,wt,0,wb,[[0,"#1a070b"],[.3,"#3c1119"],[1,"#2a0b12"]]);c.fillRect.apply(c,fr(-XW,CH,XW,0,ZW));
      {const n=Math.max(2,Math.round(2*XW/1.9)),pw=2*XW/n;
        for(let i=0;i<n;i++){const X0=-XW+i*pw,r=fr(X0+.24,3.7,X0+pw-.24,1.36,ZW);c.fillStyle="rgba(255,170,110,.045)";c.fillRect.apply(c,r);c.strokeStyle="rgba(214,170,90,.34)";c.lineWidth=1.2;c.strokeRect.apply(c,r)}
        c.fillStyle="rgba(8,2,3,.5)";c.fillRect.apply(c,fr(-XW,1.1,XW,0,ZW));c.fillStyle="#b08a3e";c.fillRect.apply(c,fr(-XW,1.13,XW,1.08,ZW));
        for(let i=0;i<=n;i++){const X0=-XW+i*pw,r=fr(X0-.07,CH,X0+.07,0,ZW);c.fillStyle=lg(c,r[0],0,r[0]+r[2],0,[[0,"#4a300c"],[.4,"#cfa856"],[1,"#5a3c10"]]);c.fillRect.apply(c,r);
          if(Math.abs(X0)>bw+.4&&i>0&&i<n){const l=P(X0,2.9,ZW);c.fillStyle="#f6e3b4";c.beginPath();c.ellipse(l[0],l[1],.07*kw,.13*kw,0,0,7);c.fill();glow(c,l[0],l[1],1.2*kw,"255,200,130",.34)}}
        const r=fr(-XW,CH,XW,CH-.17,ZW);c.fillStyle=lg(c,0,r[1],0,r[1]+r[3],[[0,"#6b4a12"],[.5,"#e9c97a"],[1,"#5a3c10"]]);c.fillRect.apply(c,r)}

      /* ---------- the bar on the back wall ---------- */
      {const ZC=ZW-1;c.fillStyle="#110506";c.fillRect.apply(c,fr(-bw,3.1,bw,0,ZW));c.strokeStyle="#8d6c2c";c.lineWidth=1.5;c.strokeRect.apply(c,fr(-bw,3.1,bw,0,ZW));
        const gl=fr(-bw+.15,2.9,bw-.15,1.2,ZW);c.fillStyle=lg(c,0,gl[1],0,gl[1]+gl[3],[[0,"rgba(255,198,112,.8)"],[1,"rgba(204,104,48,.5)"]]);c.fillRect.apply(c,gl);
        const BC=["#1f4a30","#5a3210","#8a6420","#4a1018","#1c3550","#b9b3a0","#26262a"];
        for(const Y of[1.25,1.8,2.35]){c.fillStyle="#2a1208";c.fillRect.apply(c,fr(-bw+.15,Y+.035,bw-.15,Y,ZW));for(let X=-bw+.26;X<bw-.24;X+=R(.1,.15)){const bh=R(.2,.34);c.fillStyle=BC[Math.floor(R(0,7))];c.fillRect.apply(c,fr(X-.034,Y+.035+bh,X+.034,Y+.035,ZW));c.fillRect.apply(c,fr(X-.012,Y+.035+bh+.09,X+.012,Y+.035+bh,ZW));c.fillStyle="rgba(255,255,255,.3)";c.fillRect.apply(c,fr(X-.026,Y+.02+bh,X-.012,Y+.06,ZW))}}
        {const p=P(0,3.52,ZW);c.textAlign="center";c.textBaseline="middle";c.font=`700 ${.36*kw}px Georgia,"Times New Roman",serif`;glow(c,p[0],p[1],1.6*kw,"255,200,120",.22);c.fillStyle="#f0d38a";c.fillText("R O Y A L",p[0],p[1]);c.textBaseline="alphabetic"}
        stand(c,bw*.3,ZW-.45,DEAL({sex:"f",long:1,hair:"#3a2014",hair2:"#6a3c22",h:.95}));
        const cf=fr(-bw-.25,1.1,bw+.25,0,ZC);c.fillStyle=lg(c,0,cf[1],0,cf[1]+cf[3],[[0,"#5c3218"],[.15,"#3a1c0e"],[1,"#130805"]]);c.fillRect.apply(c,cf);
        for(let X=-bw-.1;X<bw;X+=.78){c.strokeStyle="rgba(0,0,0,.4)";c.lineWidth=1;c.strokeRect.apply(c,fr(X,.95,X+.66,.3,ZC))}
        {const a=P(-bw-.3,.18,ZC-.12),b=P(bw+.3,.18,ZC-.12);c.strokeStyle="#b08a3e";c.lineWidth=Math.max(1.2,.035*pm(ZC));c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()}
        poly(c,[P(-bw-.3,1.12,ZC-.05),P(bw+.3,1.12,ZC-.05),P(bw+.3,1.12,ZC+.4),P(-bw-.3,1.12,ZC+.4)]);c.fillStyle=lg(c,0,P(0,1.12,ZC+.4)[1],0,P(0,1.12,ZC-.05)[1],[[0,"#a8703c"],[1,"#6a3c1c"]]);c.fill();
        for(let X=-bw+.2;X<bw;X+=R(.5,.9)){c.fillStyle="rgba(235,240,250,.5)";c.fillRect.apply(c,fr(X,1.26,X+.05,1.13,ZC+.15));c.fillStyle="rgba(214,140,60,.7)";c.fillRect.apply(c,fr(X+.006,1.2,X+.044,1.135,ZC+.15))}
        const PT=[per("m",1,"#15110f","#3a2c24","#3d434c","#16181c"),per("f",3,"#b5925a","#e2c88c","#7a1f3c","#330a18","dress",{long:1}),per("m",2,"#101012","#2c2c34","#1f2a4e","#0c1126")];
        for(let X=-bw+.45,i=0;X<bw;X+=.72,i++){if(i%3===1)stool(c,X,ZC-.5);else sit(c,X,ZC-.5,Object.assign({back:1,flip:i%2},PT[i%3]))}}

      /* ---------- slot machines: a bank on the back wall, a row down each side wall ---------- */
      {const ZS=ZW-.62;let n=0;const xs=[];for(let X=bw+.78;X<=XW-1.25;X+=.68)xs.push(X);
        for(const d of[-1,1])for(let j=xs.length-1;j>=0;j--){const xc=d*xs[j],x0=xc-.31,x1=xc+.31,xi=xc-d*.31;
          poly(c,[P(xi,0,ZS),P(xi,1.9,ZS),P(xi,1.9,ZW),P(xi,0,ZW)]);c.fillStyle="#0b0b0f";c.fill();poly(c,[P(x0,1.9,ZS),P(x1,1.9,ZS),P(x1,1.9,ZW),P(x0,1.9,ZW)]);c.fillStyle="#1c1c22";c.fill();
          slotDraw(c,(u,v)=>P(x0+u,1.9-v,ZS),n++,j===0);
          if((j+(d>0?1:0))%2===0)sit(c,xc,ZS-.5,Object.assign({back:1},d<0?per("f",0,"#5a2f14","#8a5226","#2f5a4a","#12261e",0,{long:0}):per("m",1,"#77777c","#a9a9ae","#4a3a2a","#1e160e")));else stool(c,xc,ZS-.5)}
        for(const d of[-1,1]){let first=null;for(let z=ZW-1.6;z>=6.2;z-=.68){const z0=z-.62,xf=d*(XW-.6);
          poly(c,[P(d*XW,1.9,z0),P(xf,1.9,z0),P(xf,1.9,z),P(d*XW,1.9,z)]);c.fillStyle="#1c1c22";c.fill();
          poly(c,[P(d*XW,0,z0),P(d*XW,1.9,z0),P(xf,1.9,z0),P(xf,0,z0)]);c.fillStyle=lg(c,P(d*XW,0,z0)[0],0,P(xf,0,z0)[0],0,[[0,"#08080b"],[1,"#1a1a20"]]);c.fill();
          slotDraw(c,d<0?(u,v)=>P(xf,1.9-v,z0+u):(u,v)=>P(xf,1.9-v,z-u),n++,false);first=this.slots[this.slots.length-1];
          if(Math.round(z*3)%2)stool(c,d*(XW-1.1),z-.31)}
          if(first)first.act=2}}      // the nearest machine of each row spins too (its printed symbols are covered by the live reels)

      /* ---------- mid floor: roulette on the left, guests on the right ---------- */
      if(XW>=5){const RX=-Math.min(3.1,XW-2.5),RZ=8.9,Y=.92,k=pm(RZ),top=(m,y)=>[P(RX-1.3+m,y,RZ+.62-m),P(RX+1.3-m,y,RZ+.62-m),P(RX+1.3-m,y,RZ-.62+m),P(RX-1.3+m,y,RZ-.62+m)];
        stand(c,RX-.1,RZ+.95,DEAL({arms:false,hair:"#2a1a12"}));shadow(c,RX,RZ,1.6,.9);
        poly(c,[P(RX-1.2,.86,RZ-.55),P(RX+1.2,.86,RZ-.55),P(RX+1.02,0,RZ-.4),P(RX-1.02,0,RZ-.4)]);c.fillStyle=lg(c,0,P(0,.86,RZ)[1],0,P(0,0,RZ)[1],[[0,"#3a1c0e"],[1,"#0e0503"]]);c.fill();
        poly(c,top(0,.85));c.fillStyle="#120704";c.strokeStyle="#120704";c.lineWidth=.07*k;c.fill();c.stroke();
        poly(c,top(0,Y));c.fillStyle=c.strokeStyle=lg(c,0,P(0,Y,RZ+.62)[1],0,P(0,Y,RZ-.62)[1],[[0,"#5a2c12"],[1,"#8a4f24"]]);c.fill();c.stroke();
        poly(c,top(.1,Y+.005));c.fillStyle=lg(c,0,P(0,Y,RZ+.62)[1],0,P(0,Y,RZ-.62)[1],[[0,"#0b4a2e"],[1,"#157048"]]);c.fill();
        for(let i=0;i<12;i++)for(let j=0;j<3;j++){const x0=RX-.2+i*.108,z0=RZ-.3+j*.2;poly(c,[P(x0,Y+.006,z0+.2),P(x0+.108,Y+.006,z0+.2),P(x0+.108,Y+.006,z0),P(x0,Y+.006,z0)]);c.fillStyle=(i+j)%2?"rgba(150,24,34,.9)":"rgba(16,16,18,.85)";c.fill();c.strokeStyle="rgba(255,240,200,.4)";c.lineWidth=.6;c.stroke()}
        ell(c,RX-.72,Y+.01,RZ,.47,.47);c.fillStyle="#2a1208";c.fill();c.strokeStyle="#c9a043";c.lineWidth=Math.max(1,.02*k);c.stroke();this.wheel={X:RX-.72,Y:Y+.03,Z:RZ};
        ["#c9982a","#b03030","#2c5fb0","#e6e6e6"].forEach((col,i)=>{for(let j=0;j<3+i%3;j++){ell(c,RX+.1+i*.26,Y+.01+j*.012,RZ+.38-(i%2)*.1,.034,.034);c.fillStyle=col;c.fill();c.strokeStyle="rgba(0,0,0,.45)";c.lineWidth=.5;c.stroke()}});
        arm(c,[RX+.1,1.42,RZ+.95],[RX+.22,1.14,RZ+.85],[RX+.3,Y+.05,RZ+.45],"#ecebf0","#b4b7c2","#e3b592");arm(c,[RX-.3,1.42,RZ+.95],[RX-.42,1.14,RZ+.85],[RX-.36,Y+.05,RZ+.52],"#ecebf0","#b4b7c2","#e3b592");
        stand(c,RX-.5,RZ-1.05,per("m",1,"#16110f","#3c2e26","#2b2f38","#0e1014",0,{back:1,h:1.02}));stand(c,RX+.45,RZ-.98,per("f",3,"#2a1610","#5a3220","#7d1730","#3a0814","dress",{back:1,long:1,h:.94}));
        const GX=Math.min(3.2,XW-2.4);stand(c,GX+.32,9.7,per("m",2,"#0f0f11","#2c2c34","#3a3f4a","#14161c","suit",{h:1.03}));stand(c,GX-.26,9.3,per("f",0,"#b5925a","#e2c88c","#16463a","#081f1a","dress",{back:1,h:.95,flip:1}))}

      /* ---------- chandeliers ---------- */
      for(const X of(XW>=5?[-2.6,2.6]:[0])){const Z=XW>=5?8.6:4.2,k=pm(Z),a=P(X,CH,Z),b=P(X,3.55,Z);c.strokeStyle="#8a6a2a";c.lineWidth=Math.max(1,.04*k);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke();
        {const p=P(X,3.3,Z);c.fillStyle=rg(c,p[0],p[1],.5*k,[[0,"rgba(255,236,190,.55)"],[1,"rgba(255,236,190,0)"]]);c.fillRect(p[0]-.5*k,p[1]-.5*k,k,k)}
        const TI=[[3.62,.2,8],[3.42,.62,20],[3.25,.46,15],[3.1,.27,10],[2.98,.09,5]];
        TI.forEach((q,ti)=>{if(!ti)return;const u=TI[ti-1];c.strokeStyle="rgba(255,240,205,.3)";c.lineWidth=Math.max(.6,.008*k);for(let i=0;i<12;i++){const an=i/12*6.283,a=P(X+Math.cos(an)*u[1],u[0],Z+Math.sin(an)*u[1]),b=P(X+Math.cos(an)*q[1],q[0],Z+Math.sin(an)*q[1]);c.beginPath();c.moveTo(a[0],a[1]);c.quadraticCurveTo((a[0]+b[0])/2,Math.max(a[1],b[1])+.05*k,b[0],b[1]);c.stroke()}});
        TI.forEach((q,ti)=>{const Y=q[0],r=q[1],n=q[2];ell(c,X,Y,Z,r,r);c.strokeStyle=lg(c,b[0]-r*k,0,b[0]+r*k,0,[[0,"#6b4a12"],[.4,"#f1d489"],[1,"#5a3a10"]]);c.lineWidth=Math.max(1,.03*k);c.stroke();
          for(let i=0;i<n;i++){const an=i/n*6.283+ti,p=P(X+Math.cos(an)*r,Y,Z+Math.sin(an)*r),L=(.1+.05*((i+ti)%2))*k;c.strokeStyle="rgba(255,244,214,.55)";c.lineWidth=Math.max(.6,.008*k);c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(p[0],p[1]+L);c.stroke();
            c.fillStyle="rgba(232,242,255,.85)";c.beginPath();c.moveTo(p[0],p[1]+L);c.lineTo(p[0]+.014*k,p[1]+L+.03*k);c.lineTo(p[0],p[1]+L+.07*k);c.lineTo(p[0]-.014*k,p[1]+L+.03*k);c.fill();
            if(ti===1){c.fillStyle="#fff1c9";c.beginPath();c.ellipse(p[0],p[1]-.05*k,.012*k,.035*k,0,0,7);c.fill()}}});
        const m=P(X,3.3,Z),f=P(X,0,Z);this.ch.push({x:m[0],y:m[1],r:2.6*k,k});glow(c,f[0],f[1],3.2*k,"255,206,140",.1)}

      /* ---------- the blackjack table ---------- */
      {const ZT=6.2,hv=(w/2)/pm(5.5),big=hv>=2.3,rx=big?1.45:Math.max(.9,Math.min(1.25,hv*.68)),rz=1.05,Y=.97,k=pm(ZT);
        const tp=(y,m,zo)=>{c.beginPath();for(let i=0;i<=32;i++){const a=Math.PI*i/32,p=P((rx-m)*Math.cos(a),y,ZT-(zo||0)-(rz-m)*Math.sin(a));i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])}c.closePath()};
        stand(c,0,ZT+.32,DEAL({arms:false}));
        shadow(c,0,ZT-.45,rx+.15,rz*.8);
        c.beginPath();for(let i=0;i<=32;i++){const a=Math.PI*i/32,p=P((rx-.06)*Math.cos(a),.88,ZT-(rz-.06)*Math.sin(a));i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])}for(let i=32;i>=0;i--){const a=Math.PI*i/32,p=P(rx*.5*Math.cos(a),.02,ZT-.3-rz*.42*Math.sin(a));c.lineTo(p[0],p[1])}c.closePath();c.fillStyle=lg(c,0,P(0,.88,ZT-rz)[1],0,P(0,0,ZT-rz)[1],[[0,"#2e170c"],[1,"#0b0403"]]);c.fill();
        tp(.9,0);c.fillStyle="#0e0604";c.fill();
        tp(Y,0);c.fillStyle=lg(c,0,P(0,Y,ZT)[1],0,P(0,Y,ZT-rz)[1],[[0,"#2a1510"],[.55,"#4a2a1c"],[1,"#1e0e0a"]]);c.fill();
        {const hl=P(0,Y,ZT-rz+.03);c.save();tp(Y,.02);c.clip();c.strokeStyle="rgba(255,220,180,.2)";c.lineWidth=.035*pm(ZT-rz);c.beginPath();c.ellipse(hl[0],P(0,Y,ZT)[1],(rx-.05)*pm(ZT-rz*.5),hl[1]-P(0,Y,ZT)[1],0,.5,Math.PI-.5);c.stroke();c.restore()}
        tp(Y+.004,.14,.02);{const p=P(0,Y,ZT-.5);c.fillStyle=rg(c,p[0],p[1],rx*k*1.05,[[0,"#1f8a58"],[.6,"#0f603c"],[1,"#083a25"]]);c.fill()}
        c.strokeStyle="rgba(255,232,170,.5)";c.lineWidth=1.3;c.beginPath();for(let i=0;i<=24;i++){const a=Math.PI*(.14+.72*i/24),p=P(rx*.74*Math.cos(a),Y+.005,ZT-.1-rz*.6*Math.sin(a));i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])}c.stroke();
        const SA=(big?[22,56,90,124,158]:[40,90,140]).map(v=>v*Math.PI/180),occ=big?[0,1,3,4]:[0,2];
        const spots=this.spots=SA.map(a=>[rx*.66*Math.cos(a),ZT-.08-rz*.7*Math.sin(a)]);
        for(const s of spots){ell(c,s[0],Y+.005,s[1],.085,.085);c.strokeStyle="rgba(255,232,170,.6)";c.lineWidth=1.2;c.stroke()}
        // chip tray, shoe
        poly(c,[P(-.34,Y+.01,ZT-.07),P(.34,Y+.01,ZT-.07),P(.34,Y+.01,ZT-.22),P(-.34,Y+.01,ZT-.22)]);c.fillStyle="#08060a";c.fill();c.strokeStyle="#a88838";c.lineWidth=1;c.stroke();
        ["#b03030","#c9982a","#2c5fb0","#1f8a50","#e6e6e6","#222226"].forEach((col,i)=>{for(let j=0;j<3;j++){ell(c,-.27+i*.108,Y+.02,ZT-.11-j*.04,.036,.022);c.fillStyle=col;c.fill();c.strokeStyle="rgba(0,0,0,.5)";c.lineWidth=.5;c.stroke()}});
        {const x0=-.82,x1=-.6,z0=ZT-.42,z1=ZT-.12;poly(c,[P(x0,Y,z0),P(x1,Y,z0),P(x1,Y+.13,z0+.06),P(x0,Y+.13,z0+.06)]);c.fillStyle="#2c3038";c.fill();poly(c,[P(x0,Y+.13,z0+.06),P(x1,Y+.13,z0+.06),P(x1,Y+.13,z1),P(x0,Y+.13,z1)]);c.fillStyle="#3c414c";c.fill();poly(c,[P(x0+.03,Y+.01,z0),P(x1-.03,Y+.01,z0),P(x1-.03,Y+.07,z0+.03),P(x0+.03,Y+.07,z0+.03)]);c.fillStyle="#f4f0e4";c.fill();this.shoe=[-.71,ZT-.42]}
        const card=this.card=(c,X,y,Z,rot,face,red)=>{const cw=.05,cd=.07,cs=Math.cos(rot),sn=Math.sin(rot),q=[[-cw,-cd],[cw,-cd],[cw,cd],[-cw,cd]].map(v=>P(X+v[0]*cs-v[1]*sn,y,Z+v[0]*sn+v[1]*cs));
          c.beginPath();q.forEach((p,i)=>i?c.lineTo(p[0],p[1]+1.5):c.moveTo(p[0],p[1]+1.5));c.closePath();c.fillStyle="rgba(0,0,0,.35)";c.fill();
          c.beginPath();q.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fillStyle=face?"#f6f2e6":"#1b3a7c";c.fill();c.strokeStyle=face?"rgba(0,0,0,.3)":"rgba(255,255,255,.4)";c.lineWidth=.6;c.stroke();
          if(face){const m=P(X,y,Z);c.fillStyle=red?"#b8242c":"#18181c";c.beginPath();c.ellipse(m[0],m[1],.016*pm(Z),.008*pm(Z),0,0,7);c.fill()}};
        card(c,-.07,Y+.008,ZT-.42,-.08,1,1);card(c,.07,Y+.008,ZT-.42,.07,0);
        for(const i of occ){const s=spots[i],dz=.17;card(c,s[0]-.05,Y+.008,s[1]+dz,-.14,1,i%2===0);card(c,s[0]+.06,Y+.008,s[1]+dz+.01,.1,1,i%2===1);
          for(let j=0;j<3+i%3;j++){ell(c,s[0],Y+.01+j*.012,s[1],.034,.034);c.fillStyle=["#b03030","#c9982a","#2c5fb0"][i%3];c.fill();c.strokeStyle="rgba(0,0,0,.45)";c.lineWidth=.5;c.stroke()}}
        // the dealer's left arm rests on the table (the right one deals, drawn each frame)
        arm(c,[.2,1.42,ZT+.32],[.31,1.13,ZT+.2],[.24,Y+.05,ZT-.3],"#ecebf0","#b4b7c2","#e3b592");
        this.D={S:[-.2,1.42,ZT+.32],rest:[-.24,Y+.05,ZT-.3],Y,occ,k};
        // seats: far ones first
        const LOOK=[per("m",0,"#15110f","#3a2c24","#2c3a5e","#0e1630"),per("f",3,"#4a2412","#8a4c26","#8a1c2c","#3c0812","dress",{long:1}),null,per("m",2,"#18181c","#3a3a44","#5a5e66","#22252a"),per("f",1,"#0f0f12","#30303a","#3b2458","#160c24",0,{long:0})];
        SA.map((a,i)=>({i,X:(rx+.36)*Math.cos(a),Z:ZT-(rz+.42)*Math.sin(a)})).sort((a,b)=>b.Z-a.Z).forEach(s=>{const L=big?LOOK[s.i]:[LOOK[0],null,LOOK[1]][s.i];if(L)sit(c,s.X,s.Z,Object.assign({back:1,flip:s.X>0},L));else stool(c,s.X,s.Z)});
        const p=P(0,Y,ZT-.5);this.T={x:p[0],y:p[1],r:rx*k*1.7}}

      /* ---------- air: a little haze toward the back, darker corners ---------- */
      c.fillStyle=lg(c,0,wt,0,wb+.2*kw*3,[[0,"rgba(255,170,100,0)"],[.6,"rgba(255,170,100,.05)"],[1,"rgba(255,170,100,0)"]]);c.fillRect(0,wt,w,wb-wt+.6*kw);
      const vr=Math.hypot(w,h)*.62;c.fillStyle=c.createRadialGradient(cx,h*.56,vr*.45,cx,h*.56,vr);c.fillStyle.addColorStop(0,"rgba(0,0,0,0)");c.fillStyle.addColorStop(1,"rgba(0,0,0,.55)");c.fillRect(0,0,w,h);
    });
  },
  draw(c,t,dt,w,h){
    const P=this.P,F=this.F;c.drawImage(this.L,0,0,w,h);
    c.save();c.globalCompositeOperation="lighter";
    for(const k of this.ch){const g=c.createRadialGradient(k.x,k.y,2,k.x,k.y,k.r);g.addColorStop(0,`rgba(255,226,160,${.3+.035*Math.sin(t*2+k.x)})`);g.addColorStop(1,"rgba(255,226,160,0)");c.fillStyle=g;c.fillRect(k.x-k.r,k.y-k.r,2*k.r,2*k.r)}
    {const T=this.T,g=c.createRadialGradient(T.x,T.y,4,T.x,T.y,T.r);g.addColorStop(0,"rgba(255,244,210,.15)");g.addColorStop(1,"rgba(255,244,210,0)");c.fillStyle=g;c.fillRect(T.x-T.r,T.y-T.r,2*T.r,2*T.r)}
    c.restore();
    for(const k of this.ch)for(let i=0;i<7;i++){const a=Math.max(0,Math.sin(t*3.1+i*1.9+k.x)),px=k.x+Math.cos(i*2.4)*(.55-i*.05)*k.k,py=k.y+((i%3)-1)*.2*k.k,s=.045*k.k;c.fillStyle=`rgba(255,255,255,${a*.9})`;c.fillRect(px-.7,py-s*a,1.4,2*s*a);c.fillRect(px-s*a,py-.7,2*s*a,1.4)}
    // roulette wheel turning
    if(this.wheel){const k=this.wheel,p=P(k.X,k.Y,k.Z),r=.4*F/k.Z,a0=t*1.2;c.save();c.translate(p[0],p[1]);c.scale(1,(this.EY-k.Y)/k.Z);
      for(let i=0;i<18;i++){c.fillStyle=i===0?"#1f8a50":i%2?"#a81c28":"#141414";c.beginPath();c.moveTo(0,0);c.arc(0,0,r,a0+i*Math.PI/9,a0+(i+1)*Math.PI/9);c.fill()}
      c.strokeStyle="#c9a043";c.lineWidth=Math.max(1,r*.05);c.beginPath();c.arc(0,0,r,0,7);c.stroke();c.fillStyle="#4a2410";c.beginPath();c.arc(0,0,r*.6,0,7);c.fill();c.stroke();for(let i=0;i<4;i++){c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a0+i*1.571)*r*.5,Math.sin(a0+i*1.571)*r*.5);c.stroke()}
      c.fillStyle="#e6c878";c.beginPath();c.arc(0,0,r*.16,0,7);c.fill();const ba=-t*2;c.fillStyle="#fff";c.beginPath();c.arc(Math.cos(ba)*r*.82,Math.sin(ba)*r*.82,Math.max(1,r*.07),0,7);c.fill();c.restore()}
    // the dealer's right arm: takes a card from the shoe, slides it toward a seat, comes back to rest
    {const D=this.D,n=D.occ.length,cyc=(t*.45)%(n+2),i=Math.floor(cyc),f=cyc-i,sp=i<n?this.spots[D.occ[i]]:null,e=q=>q<.5?2*q*q:1-Math.pow(-2*q+2,2)/2,mix=(a,b,q)=>[a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q,a[2]+(b[2]-a[2])*q];
      let H=D.rest,cd=null;
      if(sp){const sh=[this.shoe[0]+.14,D.Y+.06,this.shoe[1]+.02],tg=[sp[0],D.Y+.01,sp[1]+.17],toss=mix(sh,[tg[0],D.Y+.07,tg[2]],.34);
        if(f<.25)H=mix(D.rest,sh,e(f/.25));
        else if(f<.5){const q=e((f-.25)/.25);H=mix(sh,toss,q);cd={p:[H[0]+.03,H[1]-.03,H[2]-.03],r:q*.6}}
        else{H=mix(toss,D.rest,e((f-.5)/.5));const q=Math.min(1,(f-.5)/.3),qq=1-Math.pow(1-q,3);if(q<1)cd={p:mix([toss[0]+.03,toss[1]-.03,toss[2]-.03],tg,qq),r:.6+qq*2.4}}}
      if(cd)this.card(c,cd.p[0],cd.p[1],cd.p[2],cd.r,0);
      const E=[(D.S[0]+H[0])/2-.1,(D.S[1]+H[1])/2-.06,(D.S[2]+H[2])/2+.04];this.arm(c,D.S,E,H,"#ecebf0","#b4b7c2","#e3b592")}
    // slot machines: sign lights, live reels on a few of them, a flash on a win
    c.textAlign="center";c.textBaseline="middle";
    for(const m of this.slots){const cyc=(t+m.ph*2)%7,n=Math.floor((t+m.ph*2)/7),jack=(n+Math.floor(m.ph))%3===0,win=m.act&&jack&&cyc>2.7&&cyc<5.6;
      c.fillStyle=`rgba(255,255,255,${win?.2+.2*Math.sin(t*18):.05+.05*Math.sin(t*2.2+m.ph)})`;c.beginPath();m.tq.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.fill();
      if(m.act){c.save();c.transform(m.m[0],m.m[1],m.m[2],m.m[3],m.m[4],m.m[5]);c.font='900 34px "Black Han Sans",sans-serif';
        if(m.act===2){c.fillStyle="#f1ede0";for(let r=0;r<3;r++)c.fillRect(1+r*32,22,28,56)}
        for(let r=0;r<3;r++){const stop=1.2+r*.7,spin=cyc<stop,idx=spin?Math.floor(t*14+r*3+m.ph*5)%6:jack?0:(n*7+r*(3+Math.floor(m.ph))+Math.floor(m.ph*3))%6;c.fillStyle=this.SCOL[idx];c.globalAlpha=spin?.45:1;c.fillText(this.SYM[idx],15+r*32,50+(spin?Math.sin(t*40+r)*7:0))}
        c.restore();
        if(win){c.save();c.globalCompositeOperation="lighter";const g=c.createRadialGradient(m.g[0],m.g[1],2,m.g[0],m.g[1],m.gr);g.addColorStop(0,`rgba(255,236,170,${.2+.1*Math.sin(t*18)})`);g.addColorStop(1,"rgba(255,236,170,0)");c.fillStyle=g;c.fillRect(m.g[0]-m.gr,m.g[1]-m.gr,2*m.gr,2*m.gr);c.restore()}}}
    c.textBaseline="alphabetic";c.textAlign="start";
  }};
/* ===== realistic pass, part 1: 봄 들판 · 한여름 바다 · 수정 동굴 ===== */
// a cumulus cloud: a soft grey-blue underside, bright tops lit from above
function stCloud(c,x,y,s,R,lit,shade){lit=lit||"255,255,255";shade=shade||"150,172,205";
  const n=9,pf=[];for(let i=0;i<n;i++){const a=i/(n-1),k=Math.sin(a*Math.PI);pf.push([x+(a-.5)*s*2.3+R(-.1,.1)*s,y-k*s*.42+R(-.07,.07)*s,s*(.36+k*.3)])}
  for(const [px,py,r] of pf){const g=c.createRadialGradient(px,py+r*.3,r*.1,px,py+r*.3,r*1.1);g.addColorStop(0,`rgba(${shade},.5)`);g.addColorStop(1,`rgba(${shade},0)`);c.fillStyle=g;c.fillRect(px-r*1.2,py-r,r*2.4,r*2.4)}
  for(const [px,py,r] of pf){const g=c.createRadialGradient(px-r*.2,py-r*.3,r*.05,px,py-r*.1,r);g.addColorStop(0,`rgba(${lit},.98)`);g.addColorStop(.6,`rgba(${lit},.7)`);g.addColorStop(1,`rgba(${lit},0)`);c.fillStyle=g;c.fillRect(px-r,py-r*1.2,r*2,r*2.2)}
}
// a hill with light on its crest and shade lower down
function stHill(c,w,h,y,amp,len,top,bot,ph){
  const g=c.createLinearGradient(0,y-amp,0,Math.min(h,y+amp*8+60));g.addColorStop(0,top);g.addColorStop(1,bot);c.fillStyle=g;c.beginPath();c.moveTo(0,h);for(let x=0;x<=w+20;x+=16)c.lineTo(x,y+Math.sin(x/len+ph)*amp+Math.sin(x/(len*.37)+ph*2)*amp*.3);c.lineTo(w,h);c.closePath();c.fill();
}
SCENES.spring={
  init(w,h){
    const u=this.u=uOf(h),R=stRand(21),A=area(w,h);
    this.p=many(Math.round(34*A),()=>({x:rr(0,w),y:rr(-h,h),s:rr(3,6),v:rr(16,38),ph:rr(0,6),r:rr(0,6),vr:rr(-1.5,1.5),fs:rr(1.5,4)}));
    this.bf=many(4,i=>({x:rr(0,w),y:rr(h*.45,h*.78),v:rr(18,36),ph:rr(0,6),c:["#ffb347","#ff7aa8","#7ab8ff","#fff27a"][i%4]}));
    this.sd=many(Math.round(12*A),()=>({x:rr(0,w),y:rr(h*.2,h*.8),ph:rr(0,6),v:rr(8,18)}));
    this.tf=many(Math.round(w/(26*u)),i=>({x:i*26*u+rr(-8,8)*u,h:rr(26,54)*u,ph:rr(0,6),c:["#3f8a2e","#4c9a34","#5aa83c","#2f7a28"][i%4]}));
    this.CL=stLayer(w,Math.ceil(h*.5),c=>{for(let i=0;i<6;i++)stCloud(c,R(0,w),R(h*.07,h*.3),R(50,100)*u,R)});
    this.L=stLayer(w,h,c=>{
      c.fillStyle=skyGrad(c,h,[[0,"#4d9fe6"],[.4,"#9ccdf3"],[.66,"#dff0fb"],[.7,"#eef7fc"]]);c.fillRect(0,0,w,h);
      const sx=w*.82,sy=h*.14;let g=c.createRadialGradient(sx,sy,6,sx,sy,300*u);g.addColorStop(0,"rgba(255,253,235,1)");g.addColorStop(.08,"rgba(255,248,210,.85)");g.addColorStop(.3,"rgba(255,244,200,.25)");g.addColorStop(1,"rgba(255,244,200,0)");c.fillStyle=g;c.fillRect(0,0,w,h*.8);
      // mountains in the haze, each nearer range darker and warmer
      const range=(y,amp,len,col,seed)=>{const Q=stRand(seed);c.fillStyle=col;c.beginPath();c.moveTo(0,h);for(let x=0;x<=w+len;x+=len){c.lineTo(x,y-Q(.2,1)*amp);c.lineTo(x+len*.5,y-Q(0,.45)*amp)}c.lineTo(w,h);c.fill()};
      range(h*.6,h*.16,w/6,"#a9c6e2",4);range(h*.63,h*.11,w/8,"#8fb4d2",9);
      g=c.createLinearGradient(0,h*.5,0,h*.68);g.addColorStop(0,"rgba(235,245,252,0)");g.addColorStop(1,"rgba(235,245,252,.75)");c.fillStyle=g;c.fillRect(0,h*.5,w,h*.18);
      stHill(c,w,h,h*.66,16,300,"#9fd07e","#6faa58",.5);
      // far woods and a village of tiny roofs
      for(let x=0;x<w;x+=R(14,26)*u){const y=h*.66+Math.sin(x/300+.5)*16+R(-2,4)*u,r=R(6,11)*u;c.fillStyle=`hsl(${R(95,125)},${R(34,48)}%,${R(30,42)}%)`;c.beginPath();c.arc(x,y-r*.6,r,0,7);c.fill()}
      stHill(c,w,h,h*.72,14,210,"#a6da7c","#5e9e48",2);
      // a stream winding down from the hills
      c.save();c.beginPath();c.moveTo(w*.6,h*.72);c.bezierCurveTo(w*.5,h*.78,w*.72,h*.84,w*.46,h*.92);c.lineTo(w*.2,h);c.lineTo(w*.5,h);c.bezierCurveTo(w*.82,h*.86,w*.58,h*.78,w*.62,h*.72);c.closePath();g=c.createLinearGradient(0,h*.72,0,h);g.addColorStop(0,"#bfe3f5");g.addColorStop(1,"#5aa9d6");c.fillStyle=g;c.fill();c.clip();c.strokeStyle="rgba(255,255,255,.5)";c.lineWidth=1.2;for(let i=0;i<40;i++){const y=R(h*.74,h),x=R(w*.2,w*.8);c.beginPath();c.moveTo(x,y);c.lineTo(x+R(10,40)*u,y+R(-1,1));c.stroke()}c.restore();
      stHill(c,w,h,h*.8,10,150,"#8fd062","#4a8e3a",4);
      // the old tree on the left: bark, boughs, leaves in three tones, blossom
      {const tips=[],bx=w*(w<700?.16:.14),by=h*.86;c.fillStyle="rgba(20,50,20,.3)";c.beginPath();c.ellipse(bx+60*u,by+8*u,150*u,16*u,0,0,7);c.fill();
        c.strokeStyle="#4a3324";c.lineCap="round";stBranch(c,stRand(31),bx,by,-1.5,h*.17,22*u,4,tips,.08);c.strokeStyle="rgba(255,230,190,.2)";c.lineWidth=3*u;c.beginPath();c.moveTo(bx-6*u,by);c.lineTo(bx-4*u,by-h*.14);c.stroke();
        const Q=stRand(8),cl=[];for(const [tx,ty] of tips)for(let k=0;k<14;k++){const a=Q(0,6.28),d=Math.sqrt(Q())*50*u;cl.push([tx+Math.cos(a)*d,ty+Math.sin(a)*d*.8,Q(8,16)*u])}
        for(const [x,y,r] of cl){c.fillStyle="rgba(30,80,30,.55)";c.beginPath();c.arc(x+3*u,y+6*u,r,0,7);c.fill()}
        for(const [x,y,r] of cl){const lg=c.createRadialGradient(x-r*.3,y-r*.4,r*.1,x,y,r);lg.addColorStop(0,"#7cc552");lg.addColorStop(.7,"#4f9a36");lg.addColorStop(1,"rgba(53,120,42,.85)");c.fillStyle=lg;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
        for(const [x,y,r] of cl)for(let k=0;k<5;k++){c.fillStyle=`hsla(${Q(88,118)},${Q(50,68)}%,${Q(34,62)}%,.9)`;c.beginPath();c.ellipse(x+Q(-r,r),y+Q(-r,r),Q(1.6,3.4)*u,Q(1,2)*u,Q(0,3),0,7);c.fill()}
        for(const [x,y,r] of cl)if(Q()<.4)for(let k=0;k<2;k++){c.fillStyle=k?"#ffffff":"#ffd9ea";c.beginPath();c.arc(x+Q(-r,r)*.7,y+Q(-r,r)*.7,Q(1.4,2.6)*u,0,7);c.fill()}}
      // flowers: small and many far away, larger with petals close by
      for(let i=0;i<Math.round(500*A);i++){const y=R(h*.74,h*.86),x=R(0,w);c.fillStyle=["#ffffff","#ffd6e8","#fff3a8","#ff9bb8","#c9b6ff"][Math.floor(R(0,5))];c.beginPath();c.arc(x,y,R(.8,1.8)*u,0,7);c.fill()}
      const flower=(x,y,s,kind)=>{c.strokeStyle="#3d7a2c";c.lineWidth=1.6*s;c.lineCap="round";c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+R(-6,6)*s,y+12*s,x+R(-3,3)*s,y+26*s);c.stroke();c.fillStyle="#4c9a34";c.beginPath();c.ellipse(x+5*s,y+16*s,6*s,2.2*s,-.6,0,7);c.fill();
        const col=[["#ffffff","#ffd84a"],["#ff5a4e","#3a1a10"],["#ff8fc0","#ffe27a"],["#7fa8ff","#f4f0ff"],["#ffe14a","#c98a10"]][kind],n=kind===2?6:kind===1?5:9;
        for(let k=0;k<n;k++){const a=k*Math.PI*2/n;c.save();c.translate(x,y);c.rotate(a);const pg=c.createLinearGradient(0,0,0,-8*s);pg.addColorStop(0,col[0]);pg.addColorStop(1,"#fff");c.fillStyle=kind===1?col[0]:pg;c.beginPath();c.ellipse(0,-5*s,kind===1?3.6*s:2.2*s,5*s,0,0,7);c.fill();c.restore()}
        c.fillStyle=col[1];c.beginPath();c.arc(x,y,2.4*s,0,7);c.fill()};
      for(let i=0;i<Math.round(70*A);i++){const y=R(h*.84,h*.99),s=(.5+(y-h*.84)/(h*.15)*.9)*u;flower(R(0,w),y-26*s,s,Math.floor(R(0,5)))}
      // grass: thousands of blades, darker at the root
      for(let i=0;i<Math.round(1400*A);i++){const y=R(h*.8,h),x=R(0,w),l=(6+(y-h*.8)/(h*.2)*20)*u;c.strokeStyle=`hsla(${R(92,122)},${R(45,62)}%,${R(28,48)}%,.85)`;c.lineWidth=1.1;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+R(-4,4)*u,y-l*.6,x+R(-7,7)*u,y-l);c.stroke()}
    });
  },
  draw(c,t,dt,w,h){
    const u=this.u;c.drawImage(this.L,0,0,w,h);
    // clouds drift across; their shadows slide over the meadow
    const off=(t*7)%w;c.drawImage(this.CL,-off,0,w,h*.5);c.drawImage(this.CL,w-off,0,w,h*.5);
    c.fillStyle="rgba(30,70,40,.07)";for(let i=0;i<3;i++){const x=((t*14+i*w*.4)%(w+500))-250;c.beginPath();c.ellipse(x,h*(.76+i*.07),220*u,26*u,0,0,7);c.fill()}
    // the stream glitters
    for(let i=0;i<16;i++){const a=Math.max(0,Math.sin(t*3+i*1.7)),x=w*(.36+((i*37)%30)/100),y=h*(.76+((i*53)%22)/100);c.fillStyle=`rgba(255,255,255,${a*.8})`;c.fillRect(x,y,(6+i%4*3)*u,1.4)}
    // butterflies
    for(const b of this.bf){b.x+=b.v*dt;if(b.x>w+30)b.x=-30;const y=b.y+Math.sin(t*1.3+b.ph)*30,fl=Math.abs(Math.sin(t*11+b.ph)),s=u;c.save();c.translate(b.x,y);c.rotate(Math.sin(t*2+b.ph)*.3);
      for(const d of [-1,1]){c.fillStyle=b.c;c.beginPath();c.ellipse(d*5*s*fl,-2*s,6*s*fl+1,5*s,d*.5,0,7);c.ellipse(d*4*s*fl,4*s,4*s*fl+1,3.5*s,d*-.4,0,7);c.fill();c.fillStyle="rgba(255,255,255,.5)";c.beginPath();c.arc(d*5*s*fl,-2*s,1.6*s,0,7);c.fill()}
      c.fillStyle="#2a1a10";c.fillRect(-.9*s,-5*s,1.8*s,10*s);c.restore()}
    // petals and dandelion seeds on the breeze
    for(const p of this.p){p.y+=p.v*dt;p.x+=(Math.sin(t*.9+p.ph)*20+12)*dt;p.r+=p.vr*dt;if(p.y>h+10){p.y=-10;p.x=rr(0,w)}spetal(c,((p.x%w)+w)%w,p.y,p.s*u,p.r,p.ph>3?"#ffd0e2":"#ffffff",Math.cos(t*p.fs+p.ph))}
    c.strokeStyle="rgba(255,255,255,.85)";c.lineWidth=1;for(const s of this.sd){s.x+=s.v*dt;if(s.x>w+10)s.x=-10;const y=s.y+Math.sin(t*.7+s.ph)*24;for(let k=0;k<6;k++){const a=k*Math.PI/3+t*.5;c.beginPath();c.moveTo(s.x,y);c.lineTo(s.x+Math.cos(a)*4*u,y+Math.sin(a)*4*u);c.stroke()}}
    // tall grass at the very front sways
    c.lineCap="round";for(const g of this.tf){const sw=Math.sin(t*1.4+g.ph)*8*u+Math.sin(t*.5+g.x/200)*5*u;for(let k=-2;k<=2;k++){c.strokeStyle=g.c;c.lineWidth=2.2*u;c.beginPath();c.moveTo(g.x+k*4*u,h+2);c.quadraticCurveTo(g.x+k*5*u+sw*.4,h-g.h*.6,g.x+k*8*u+sw,h-g.h*(1-Math.abs(k)*.14));c.stroke()}}
  }};
SCENES.summer={
  init(w,h){
    const u=this.u=uOf(h),R=stRand(57),A=area(w,h),hz=this.hz=h*.42,sy=this.sy=h*.67;
    this.g=many(4,()=>({x:rr(0,w),y:rr(h*.08,h*.3),v:rr(25,45),ph:rr(0,6)}));
    this.CL=stLayer(w,Math.ceil(h*.42),c=>{for(let i=0;i<5;i++)stCloud(c,R(0,w),R(h*.1,h*.34),R(60,120)*u,R)});
    this.L=stLayer(w,h,c=>{
      c.fillStyle=skyGrad(c,h,[[0,"#1f7fe0"],[.25,"#56a8f0"],[.42,"#bfe2fb"]]);c.fillRect(0,0,w,hz);
      const sx=w*.2,syy=h*.12;let g=c.createRadialGradient(sx,syy,5,sx,syy,340*u);g.addColorStop(0,"rgba(255,255,245,1)");g.addColorStop(.06,"rgba(255,250,220,.9)");g.addColorStop(.3,"rgba(255,246,205,.28)");g.addColorStop(1,"rgba(255,246,205,0)");c.fillStyle=g;c.fillRect(0,0,w,hz);
      // sea: deep at the horizon, turquoise, then pale over the sand
      g=c.createLinearGradient(0,hz,0,sy+10*u);g.addColorStop(0,"#0f5fae");g.addColorStop(.35,"#1689c2");g.addColorStop(.7,"#2fc2cf");g.addColorStop(.92,"#9fe6dc");g.addColorStop(1,"#e9f7e6");c.fillStyle=g;c.fillRect(0,hz,w,sy-hz+12*u);
      c.fillStyle="rgba(255,255,255,.35)";c.fillRect(0,hz,w,1.2);
      // an island on the horizon, a sailing boat
      c.fillStyle="#3f6f8a";c.beginPath();c.moveTo(w*.6,hz);c.quadraticCurveTo(w*.66,hz-26*u,w*.72,hz-12*u);c.quadraticCurveTo(w*.78,hz-30*u,w*.86,hz);c.fill();c.fillStyle="#2f5f4a";c.beginPath();c.moveTo(w*.64,hz-10*u);c.quadraticCurveTo(w*.7,hz-34*u,w*.8,hz-12*u);c.quadraticCurveTo(w*.72,hz-18*u,w*.64,hz-10*u);c.fill();
      // sand: warm, with grain, ripples, a wet band by the water
      g=c.createLinearGradient(0,sy,0,h);g.addColorStop(0,"#d9c196");g.addColorStop(.12,"#f2dfb2");g.addColorStop(1,"#e3c68f");c.fillStyle=g;c.fillRect(0,sy,w,h-sy);
      for(let i=0;i<Math.round(5000*A);i++){c.fillStyle=`rgba(${R()<.5?"120,90,50":"255,250,230"},${R(.08,.3)})`;c.fillRect(R(0,w),R(sy,h),1.2,1.2)}
      c.strokeStyle="rgba(150,110,60,.14)";c.lineWidth=1.4;for(let r=0;r<9;r++){c.beginPath();for(let x=0;x<=w;x+=18)c.lineTo(x,sy+h*.07+r*h*.03+Math.sin(x/70+r*1.3)*5*u);c.stroke()}
      // parasol, towel, ball, bucket: each with its shadow
      {const x=w*(w<700?.7:.72),y=h*.9,s=u*1.15;c.fillStyle="rgba(90,60,20,.28)";c.beginPath();c.ellipse(x+70*s,y+6*s,120*s,18*s,0,0,7);c.fill();
        c.save();c.translate(x-26*s,y-8*s);c.rotate(-.08);for(let k=0;k<7;k++){c.fillStyle=k%2?"#ffffff":"#2f8fd6";c.fillRect(k*14*s,0,14*s,44*s)}c.strokeStyle="rgba(0,0,0,.12)";c.strokeRect(0,0,98*s,44*s);c.restore();
        c.strokeStyle="#c9ced6";c.lineWidth=4*s;c.lineCap="round";c.beginPath();c.moveTo(x-20*s,y+4*s);c.lineTo(x+4*s,y-150*s);c.stroke();
        c.save();c.translate(x+4*s,y-150*s);c.rotate(.16);for(let k=0;k<8;k++){const a0=Math.PI+k*Math.PI/8,a1=a0+Math.PI/8;g=c.createRadialGradient(0,0,4*s,0,0,96*s);g.addColorStop(0,k%2?"#ffffff":"#ff6a5a");g.addColorStop(1,k%2?"#d9d9d9":"#c8362c");c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.arc(0,0,96*s,a0,a1);c.fill()}
        c.fillStyle="rgba(0,0,0,.14)";c.beginPath();c.ellipse(0,0,96*s,10*s,0,0,Math.PI);c.fill();c.restore();
        const bx=x-90*s,byy=y-2*s,br=17*s;c.fillStyle="rgba(90,60,20,.3)";c.beginPath();c.ellipse(bx+8*s,byy+br,br*1.1,br*.3,0,0,7);c.fill();["#ff5a4e","#ffffff","#2f8fd6","#ffd84a","#ffffff","#3fbf6a"].forEach((col,i)=>{c.fillStyle=col;c.beginPath();c.moveTo(bx,byy);c.arc(bx,byy,br,i*Math.PI/3,(i+1)*Math.PI/3);c.fill()});
        g=c.createRadialGradient(bx-br*.4,byy-br*.4,br*.1,bx,byy,br);g.addColorStop(0,"rgba(255,255,255,.55)");g.addColorStop(.6,"rgba(255,255,255,0)");g.addColorStop(1,"rgba(0,0,0,.25)");c.fillStyle=g;c.beginPath();c.arc(bx,byy,br,0,7);c.fill()}
      for(let i=0;i<5;i++){const x=R(0,w*.6),y=R(sy+h*.1,h*.98),s=R(5,9)*u,rot=R(0,6);c.fillStyle=i%2?"#ff8a5c":"#f6e6d2";c.beginPath();for(let k=0;k<10;k++){const a=rot+k*Math.PI/5,r=k%2?s*.42:s;c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r*.6)}c.fill()}
      // palm fronds reaching in from the top-right corner
      const frond=(x,y,a,len)=>{c.save();c.translate(x,y);c.rotate(a);const fg=c.createLinearGradient(0,0,len,0);fg.addColorStop(0,"#1f6a2e");fg.addColorStop(1,"#3da548");c.strokeStyle="#1a4a22";c.lineWidth=3*u;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(len*.5,-len*.14,len,len*.1);c.stroke();
        for(let k=1;k<24;k++){const q=k/24,px=len*q,py=-len*.14*4*q*(1-q)*.5+len*.1*q*q,ll=len*.24*Math.sin(q*Math.PI)+8*u;c.fillStyle=fg;for(const d of [-1,1]){c.beginPath();c.moveTo(px,py);c.quadraticCurveTo(px+ll*.5,py+d*ll*.4,px+ll*.9,py+d*ll);c.quadraticCurveTo(px+ll*.3,py+d*ll*.3,px,py);c.fill()}}c.restore()};
      frond(w*1.02,-10*u,2.5,300*u);frond(w*1.03,20*u,2.85,260*u);frond(w*.96,-20*u,2.1,240*u);frond(w*1.04,60*u,3.1,220*u);
    });
  },
  draw(c,t,dt,w,h){
    const u=this.u,hz=this.hz,sy=this.sy;c.drawImage(this.L,0,0,w,h);
    const off=(t*5)%w;c.drawImage(this.CL,-off,0,w,h*.42);c.drawImage(this.CL,w-off,0,w,h*.42);
    // swell lines out at sea, sun glitter near the horizon
    for(let i=0;i<10;i++){const y=hz+6*u+i*i*2.4*u+((t*6)%8),a=.22-i*.016;c.strokeStyle=`rgba(255,255,255,${Math.max(.03,a)})`;c.lineWidth=1.3;c.beginPath();for(let x=0;x<=w;x+=18)c.lineTo(x,y+Math.sin(x/(50+i*10)+t*.9+i)*2.2);c.stroke()}
    for(let i=0;i<30;i++){const y=hz+3+i*i*.3*u,x=w*.2+Math.sin(i*7.1+t*.8)*(16+i*3)*u,wd=(24-i*.5)*u*(.5+.5*Math.sin(t*3+i*2.1));c.fillStyle=`rgba(255,252,225,${Math.max(.05,.55-i*.016)})`;c.fillRect(x-wd/2,y,wd,1.5)}
    // boat
    {const bx=((t*9)%(w+140))-70,by=hz+h*.02+Math.sin(t*1.1)*1.5*u,s=u*.8;c.fillStyle="#f4f4f4";c.beginPath();c.moveTo(bx-18*s,by);c.lineTo(bx+20*s,by);c.lineTo(bx+13*s,by+7*s);c.lineTo(bx-13*s,by+7*s);c.fill();c.fillStyle="#fff";c.beginPath();c.moveTo(bx+1*s,by-34*s);c.lineTo(bx+18*s,by-2*s);c.lineTo(bx+1*s,by-2*s);c.fill();c.fillStyle="#ffd3c2";c.beginPath();c.moveTo(bx-2*s,by-30*s);c.lineTo(bx-14*s,by-2*s);c.lineTo(bx-2*s,by-2*s);c.fill()}
    for(const g of this.g){g.x+=g.v*dt;if(g.x>w+40)g.x=-40;const y=g.y+Math.sin(t+g.ph)*8,fl=Math.sin(t*6+g.ph)*5*u;c.strokeStyle="rgba(255,255,255,.95)";c.lineWidth=2.2*u;c.lineCap="round";c.beginPath();c.moveTo(g.x-11*u,y+fl);c.quadraticCurveTo(g.x-5*u,y-5*u,g.x,y);c.quadraticCurveTo(g.x+5*u,y-5*u,g.x+11*u,y+fl);c.stroke()}
    // surf: three waves run up the sand and slide back, leaving a wet shine and a line of foam
    for(let k=0;k<3;k++){const ph=t*.5+k*2.1,run=(Math.sin(ph)+1)/2,y0=sy-6*u+run*(34+k*10)*u,pts=[];for(let x=-10;x<=w+10;x+=14)pts.push([x,y0+Math.sin(x/90+k*1.7+t*.4)*6*u+Math.sin(x/37+k)*2.5*u]);
      c.fillStyle=`rgba(190,235,230,${.22-k*.05})`;c.beginPath();c.moveTo(-10,sy-10*u);for(const p of pts)c.lineTo(p[0],p[1]);c.lineTo(w+10,sy-10*u);c.fill();
      c.strokeStyle=`rgba(255,255,255,${.85-k*.2})`;c.lineWidth=(3.4-k*.7)*u;c.lineCap="round";c.beginPath();for(const p of pts)c.lineTo(p[0],p[1]);c.stroke();
      c.fillStyle=`rgba(255,255,255,${.5-k*.12})`;for(let i=0;i<pts.length;i+=2){c.beginPath();c.arc(pts[i][0]+((i*13+k*7)%9),pts[i][1]-(3+(i*7)%5)*u,(1.2+(i%3)*.6)*u,0,7);c.fill()}}
  }};
/* ===== realistic pass, part 2: a painted backdrop for 열대 휴양지 (the people and props keep their own code) ===== */
{const ri=SCENES.resort.init;
SCENES.resort.init=function(w,h){ri.call(this,w,h);const u=this.u,R=stRand(88),A=area(w,h),hz=h*.46,sh=h*.72;
  this.CL=stLayer(w,Math.ceil(h*.46),c=>{for(let i=0;i<5;i++)stCloud(c,R(0,w),R(h*.07,h*.32),R(60,120)*u,R)});
  this.BG=stLayer(w,h,c=>{
    c.fillStyle=skyGrad(c,h,[[0,"#1c86e2"],[.28,"#62b8f6"],[.46,"#d2effd"]]);c.fillRect(0,0,w,hz);
    const sx=w*.86,sy=h*.1;let g=c.createRadialGradient(sx,sy,5,sx,sy,340*u);g.addColorStop(0,"rgba(255,255,245,1)");g.addColorStop(.06,"rgba(255,250,220,.9)");g.addColorStop(.3,"rgba(255,246,205,.26)");g.addColorStop(1,"rgba(255,246,205,0)");c.fillStyle=g;c.fillRect(0,0,w,hz);
    // the lagoon: deep blue far out, turquoise, then clear water over pale sand
    g=c.createLinearGradient(0,hz,0,sh+h*.03);g.addColorStop(0,"#0e62b0");g.addColorStop(.3,"#149ac6");g.addColorStop(.62,"#2fd0cc");g.addColorStop(.88,"#a6ecdc");g.addColorStop(1,"#eaf6df");c.fillStyle=g;c.fillRect(0,hz,w,sh-hz+h*.03);
    c.fillStyle="rgba(255,255,255,.4)";c.fillRect(0,hz,w,1.2);
    // darker patches where the reef lies under the water
    for(let i=0;i<14;i++){const x=R(0,w),y=R(hz+h*.05,sh-h*.04),rx=R(60,180)*u;g=c.createRadialGradient(x,y,2,x,y,rx);g.addColorStop(0,"rgba(10,90,120,.2)");g.addColorStop(1,"rgba(10,90,120,0)");c.fillStyle=g;c.fillRect(x-rx,y-rx*.3,rx*2,rx*.6)}
    // sand with grain and wind ripples; damp near the water
    g=c.createLinearGradient(0,sh,0,h);g.addColorStop(0,"#dcc79c");g.addColorStop(.14,"#f6e6bc");g.addColorStop(1,"#e9cf9a");c.fillStyle=g;c.fillRect(0,sh+h*.02,w,h-sh);
    for(let i=0;i<Math.round(4200*A);i++){c.fillStyle=`rgba(${R()<.5?"125,95,55":"255,250,232"},${R(.07,.28)})`;c.fillRect(R(0,w),R(sh+h*.02,h),1.2,1.2)}
    c.strokeStyle="rgba(150,112,62,.13)";c.lineWidth=1.3;for(let r=0;r<8;r++){c.beginPath();for(let x=0;x<=w;x+=18)c.lineTo(x,sh+h*.07+r*h*.027+Math.sin(x/70+r*1.3)*5*u);c.stroke()}
  })};
SCENES.resort.bg=function(c,t,w,h){
  const u=this.u,hz=h*.46,sh=h*.72;c.drawImage(this.BG,0,0,w,h);
  const off=(t*5)%w;c.drawImage(this.CL,-off,0,w,h*.46);c.drawImage(this.CL,w-off,0,w,h*.46);
  for(let i=0;i<9;i++){const y=hz+6*u+i*i*2.6*u+((t*6)%8),a=.2-i*.016;c.strokeStyle=`rgba(255,255,255,${Math.max(.03,a)})`;c.lineWidth=1.3;c.beginPath();for(let x=0;x<=w;x+=18)c.lineTo(x,y+Math.sin(x/(50+i*10)+t*.9+i)*2.2);c.stroke()}
  for(let i=0;i<26;i++){const y=hz+3+i*i*.34*u,x=w*.86+Math.sin(i*7.1+t*.8)*(14+i*3)*u,wd=(22-i*.5)*u*(.5+.5*Math.sin(t*3+i*2.1));c.fillStyle=`rgba(255,252,225,${Math.max(.05,.5-i*.017)})`;c.fillRect(x-wd/2,y,wd,1.5)}
  // small waves lapping at the beach
  for(let k=0;k<2;k++){const run=(Math.sin(t*.55+k*2.4)+1)/2,y0=sh+h*.012+run*(14+k*8)*u;c.strokeStyle=`rgba(255,255,255,${.8-k*.25})`;c.lineWidth=(3-k*.8)*u;c.lineCap="round";c.beginPath();for(let x=-10;x<=w+10;x+=14)c.lineTo(x,y0+Math.sin(x/90+k*1.7+t*.4)*5*u);c.stroke()}
}}
/* ===== 수정 동굴 (recomposed): a passage running back to a far opening, rock walls on both sides, an uneven
   floor with a winding pool. Crystals grow out of the rock wherever a seam lets them: one large cluster, a few
   middling ones on walls and ceiling, and many small ones along the cracks. ===== */
SCENES.cave={
  init(w,h){
    const u=this.u=uOf(h),R=stRand(271),A=area(w,h),sm=w<700;
    this.ff=many(Math.round(18*A),()=>({x:rr(0,w),y:rr(h*.25,h*.85),ph:rr(0,6),v:rr(.2,.6)}));this.dr=many(3,()=>({x:rr(.3,.6),t:rr(0,3)}));this.rp=[];this.cr=[];this.mo=many(Math.round(36*A),()=>({x:rr(0,1),y:rr(0,1),ph:rr(0,6)}));
    const ox=this.ox=w*(sm?.5:.56),oy=this.oy=h*.4;                         // the far opening
    // one prism: a lit face, a shaded face, a bright cap and edge. It grows from (x,y) along `ang`.
    const prism=(c,x,y,len,wd,ang,hue,sat,al)=>{c.save();c.translate(x,y);c.rotate(ang+Math.PI/2);const tip=wd*1.1;c.globalAlpha=al===undefined?1:al;
      let g=c.createLinearGradient(0,0,0,-len);g.addColorStop(0,`hsla(${hue},${sat}%,34%,.95)`);g.addColorStop(.5,`hsla(${hue},${sat}%,66%,.95)`);g.addColorStop(1,`hsla(${hue},${sat}%,86%,.98)`);c.fillStyle=g;c.beginPath();c.moveTo(-wd,0);c.lineTo(-wd,-len+tip);c.lineTo(0,-len);c.lineTo(0,0);c.fill();
      g=c.createLinearGradient(0,0,0,-len);g.addColorStop(0,`hsla(${hue},${sat}%,18%,.95)`);g.addColorStop(1,`hsla(${hue},${sat}%,52%,.95)`);c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.lineTo(0,-len);c.lineTo(wd,-len+tip);c.lineTo(wd,0);c.fill();
      c.fillStyle=`hsla(${hue},${sat}%,92%,.5)`;c.beginPath();c.moveTo(-wd,-len+tip);c.lineTo(0,-len);c.lineTo(wd,-len+tip);c.lineTo(0,-len+tip*1.8);c.fill();
      c.strokeStyle="rgba(255,255,255,.7)";c.lineWidth=Math.max(.7,wd*.09);c.beginPath();c.moveTo(0,-2);c.lineTo(0,-len);c.stroke();c.restore()};
    // a cluster: prisms fanned around a growth direction, the middle ones longest, with rubble at the root
    const cluster=(c,x,y,dir,sc,hue,n,sat)=>{const Q=stRand(Math.round(x*7+y*13));this.cr.push({x:x+Math.cos(dir)*30*sc,y:y+Math.sin(dir)*30*sc,hue,r:(60+n*9)*sc});
      const g=c.createRadialGradient(x,y,2,x,y,(70+n*10)*sc);g.addColorStop(0,`hsla(${hue},90%,60%,.22)`);g.addColorStop(1,`hsla(${hue},90%,60%,0)`);c.fillStyle=g;c.fillRect(x-200*sc,y-200*sc,400*sc,400*sc);
      const list=[];for(let k=0;k<n;k++){const q=n>1?k/(n-1)-.5:0,a=dir+q*Q(1.2,1.9)+Q(-.12,.12);list.push({a,len:(Q(.55,1)*(1-Math.abs(q)*1.1)+.25)*78*sc,wd:Q(4.5,9.5)*sc,off:q*Q(20,34)*sc,h:hue+Q(-10,10)})}
      list.sort((p,q)=>p.len-q.len);for(const p of list)prism(c,x+Math.cos(dir+1.571)*p.off,y+Math.sin(dir+1.571)*p.off,p.len,p.wd,p.a,p.h,sat||85);
      for(let k=0;k<6;k++){const rx=x+Math.cos(dir+1.571)*Q(-30,30)*sc-Math.cos(dir)*Q(0,6)*sc,ry=y+Math.sin(dir+1.571)*Q(-30,30)*sc-Math.sin(dir)*Q(0,6)*sc,rr2=Q(5,10)*sc,gg=c.createLinearGradient(rx-rr2,ry-rr2,rx+rr2,ry+rr2);gg.addColorStop(0,"hsl(214,20%,24%)");gg.addColorStop(1,"hsl(220,24%,9%)");c.fillStyle=gg;c.beginPath();c.ellipse(rx,ry,rr2,rr2*.72,Q(0,3),0,7);c.fill()}};
    this.L=stLayer(w,h,c=>{
      c.fillStyle="#04060a";c.fillRect(0,0,w,h);
      // daylight far down the passage, fading through the damp air
      let g=c.createRadialGradient(ox,oy,4,ox,oy,h*.75);g.addColorStop(0,"rgba(205,232,250,.95)");g.addColorStop(.08,"rgba(150,200,235,.6)");g.addColorStop(.3,"rgba(60,110,150,.3)");g.addColorStop(1,"rgba(10,20,34,0)");c.fillStyle=g;c.fillRect(0,0,w,h);
      // a rock: an irregular block with a lit upper-left plane and a few facet lines
      const rock=(x,y,r,l,tone)=>{const n=8,pts=[];for(let i=0;i<n;i++){const a=i/n*6.283+R(-.25,.25),d=r*R(.72,1.12);pts.push([x+Math.cos(a)*d,y+Math.sin(a)*d*.82])}const gg=c.createLinearGradient(x-r,y-r,x+r,y+r);gg.addColorStop(0,`hsl(${tone},20%,${l+10}%)`);gg.addColorStop(.45,`hsl(${tone},22%,${l}%)`);gg.addColorStop(1,`hsl(${tone+6},26%,${Math.max(1,l-8)}%)`);c.fillStyle=gg;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fill();
        c.strokeStyle="rgba(180,210,240,.08)";c.lineWidth=1;c.beginPath();c.moveTo(pts[4][0],pts[4][1]);c.lineTo(pts[5][0],pts[5][1]);c.lineTo(pts[6][0],pts[6][1]);c.moveTo(x,y);c.lineTo(pts[5][0],pts[5][1]);c.stroke()};
      // the passage: rings of rock closing toward the opening; nearer rings are darker and larger
      for(let ring=0;ring<6;ring++){const k=ring/5,rad=h*(.2+k*.62),l=20-k*14,cnt=Math.round((10+ring*5)*(sm?.7:1));for(let i=0;i<cnt;i++){const a=i/cnt*6.283+R(-.15,.15)+ring;const ex=ox+(w/2-ox)*k,ey=oy+(h*.5-oy)*k,x=ex+Math.cos(a)*rad*(w/h)*.72,y=ey+Math.sin(a)*rad*.86;if(Math.sin(a)>.45&&Math.abs(Math.cos(a))<.55)continue;rock(x,y,(40+k*90)*u*R(.8,1.25),l,214)}}
      // the floor: slabs stepping down toward us, and a pool that follows the low ground
      for(let i=0;i<Math.round(46*A);i++){const y=R(h*.62,h*1.02),k=(y-h*.62)/(h*.4);rock(R(-40,w+40),y,(30+k*80)*u*R(.8,1.3),13-k*7,220)}
      const pool=q=>{q.beginPath();q.moveTo(ox-10*u,h*.6);q.bezierCurveTo(ox-90*u,h*.66,ox-10*u,h*.7,ox-150*u,h*.76);q.bezierCurveTo(ox-330*u,h*.84,ox-150*u,h*.9,ox-420*u,h*1.02);q.lineTo(ox+90*u,h*1.02);q.bezierCurveTo(ox+190*u,h*.9,ox-20*u,h*.84,ox+60*u,h*.76);q.bezierCurveTo(ox+110*u,h*.7,ox+20*u,h*.66,ox+16*u,h*.6);q.closePath()};
      this.pool=pool;c.save();pool(c);c.clip();g=c.createLinearGradient(0,h*.6,0,h);g.addColorStop(0,"#9fd3ee");g.addColorStop(.12,"#3f86aa");g.addColorStop(.45,"#103a52");g.addColorStop(1,"#041420");c.fillStyle=g;c.fillRect(0,h*.58,w,h*.44);
      g=c.createLinearGradient(ox-20*u,0,ox+20*u,0);g.addColorStop(0,"rgba(220,240,255,0)");g.addColorStop(.5,"rgba(220,240,255,.22)");g.addColorStop(1,"rgba(220,240,255,0)");c.fillStyle=g;c.fillRect(ox-60*u,h*.6,120*u,h*.22);c.restore();
      c.strokeStyle="rgba(190,225,245,.3)";c.lineWidth=1.4;pool(c);c.stroke();
      // stones along the water's edge
      for(let i=0;i<Math.round(22*A);i++){const t=R(0,1),y=h*(.62+t*.4),x=ox+(R()<.5?-1:1)*(40+t*230)*u+R(-30,30)*u;rock(x,y,(10+t*26)*u,9-t*4,222)}
      // ceiling: hanging rock and stalactites, long ones in groups
      const spike=(x,y,wd,len,up)=>{const d=up?-1:1,gg=c.createLinearGradient(x-wd,0,x+wd,0);gg.addColorStop(0,"#32405a");gg.addColorStop(.45,"#141c28");gg.addColorStop(1,"#04070b");c.fillStyle=gg;c.beginPath();c.moveTo(x-wd,y);c.quadraticCurveTo(x-wd*.3,y+d*len*.5,x,y+d*len);c.quadraticCurveTo(x+wd*.3,y+d*len*.5,x+wd,y);c.fill();c.strokeStyle="rgba(170,205,240,.16)";c.lineWidth=1;c.beginPath();c.moveTo(x-wd*.6,y+d*2);c.quadraticCurveTo(x-wd*.25,y+d*len*.5,x-1,y+d*len*.92);c.stroke()};
      for(let i=0;i<Math.round(16*A);i++)rock(R(0,w),R(-20,h*.1),R(60,130)*u,6,220);
      for(let gI=0;gI<(sm?4:7);gI++){const gx=R(.04,.96)*w,n=3+Math.floor(R(0,5));if(Math.abs(gx-ox)<w*.07)continue;for(let k=0;k<n;k++)spike(gx+(k-n/2)*R(14,26)*u,h*.06+R(0,h*.05),R(7,18)*u,R(30,150)*u*(1-Math.abs(k-n/2)/n),false)}
      // --- crystals ---
      // the large cluster on a rise beside the pool, leaning a little toward the light
      const hx=w*(sm?.74:.72),hy=h*.83;rock(hx,hy+26*u,80*u,9,220);cluster(c,hx,hy,-1.45,1.9*u,188,13,88);
      // its reflection in the pool
      c.save();this.pool(c);c.clip();c.globalAlpha=.22;c.translate(0,2*(hy+34*u));c.scale(1,-1);cluster(c,hx-20*u,hy,-1.45,1.6*u,188,9,80);c.restore();this.cr.pop();
      // middling clusters: from the left wall, from the ceiling, low on the right, across the pool
      cluster(c,w*(sm?.1:.13),h*.56,-.55,1.25*u,278,8,70);cluster(c,w*(sm?.3:.34),h*.13,1.35,1.05*u,190,7,85);cluster(c,w*.93,h*.6,-2.5,1.15*u,318,7,72);cluster(c,w*(sm?.2:.27),h*.9,-1.75,1.2*u,170,8,80);
      if(!sm){cluster(c,w*.84,h*.2,1.9,.9*u,268,6,68);cluster(c,w*.05,h*.86,-1.2,1.0*u,196,6,84)}
      // small crystals along seams in the rock: singles and pairs, pointing every which way
      for(let i=0;i<Math.round(46*A);i++){const x=R(0,w),y=R(h*.1,h*.98);if(Math.hypot(x-ox,(y-oy)*1.2)<h*.2)continue;const dir=y<h*.3?R(.9,2.2):y>h*.7?R(-2.4,-.7):(x<w/2?R(-1.2,.2):R(2.9,4.3)),hue=[188,196,176,280,318][Math.floor(R(0,5)*R(0,1)+.2)],n=1+Math.floor(R(0,3));for(let k=0;k<n;k++)prism(c,x+k*5*u,y+R(-3,3)*u,R(9,24)*u,R(2.2,4.4)*u,dir+R(-.5,.5),hue,78,.92);if(R()<.35)this.cr.push({x,y,hue,r:34*u})}
      // rock in the very front, left and right, framing the view
      c.fillStyle="#020306";c.beginPath();c.moveTo(0,h);c.lineTo(0,h*.3);c.quadraticCurveTo(w*.07,h*.5,w*.03,h*.72);c.quadraticCurveTo(w*.12,h*.9,w*.2,h);c.fill();c.beginPath();c.moveTo(w,h);c.lineTo(w,h*.36);c.quadraticCurveTo(w*.94,h*.56,w*.975,h*.76);c.quadraticCurveTo(w*.9,h*.93,w*.82,h);c.fill();
      for(let i=0;i<Math.round(7*A)+3;i++)spike(R(0,w),h+R(0,6)*u,R(10,26)*u,R(24,90)*u,true);
    });
  },
  draw(c,t,dt,w,h){
    const u=this.u;c.drawImage(this.L,0,0,w,h);
    c.save();c.globalCompositeOperation="lighter";
    // crystals breathe with light and throw it on the rock around them; glints run along their edges
    for(const k of this.cr){const a=.08+.07*Math.sin(t*1.2+k.x*.013+k.y*.007),g=c.createRadialGradient(k.x,k.y,2,k.x,k.y,k.r*1.6);g.addColorStop(0,`hsla(${k.hue},95%,68%,${a})`);g.addColorStop(1,`hsla(${k.hue},95%,68%,0)`);c.fillStyle=g;c.fillRect(k.x-k.r*1.6,k.y-k.r*1.6,k.r*3.2,k.r*3.2);
      if(k.r>50*u)for(let i=0;i<4;i++){const tw=Math.max(0,Math.sin(t*2.4+i*1.9+k.x)),x=k.x+Math.cos(i*2.3+k.hue)*k.r*.45,y=k.y+Math.sin(i*1.7+k.hue)*k.r*.4;c.fillStyle=`rgba(255,255,255,${tw})`;c.fillRect(x-.8,y-5*tw,1.6,10*tw);c.fillRect(x-5*tw,y-.8,10*tw,1.6)}}
    // dust drifting in the light from the opening
    for(const m of this.mo){const a0=m.ph,d=((m.y+t*.015)%1),x=this.ox+Math.cos(a0)*d*w*.4,y=this.oy+Math.sin(a0)*d*h*.36+Math.sin(t*.6+m.ph)*6*u,al=(.15+.3*Math.abs(Math.sin(t*1.4+m.ph)))*(1-d);c.fillStyle=`rgba(220,238,255,${al})`;c.beginPath();c.arc(x,y,1.3,0,7);c.fill()}
    // the pool: daylight and crystal light wavering on the surface
    c.save();this.pool(c);c.clip();for(let i=0;i<9;i++){const y=h*(.63+i*.04),wd=(30+i*16)*u*(.6+.4*Math.sin(t*1.6+i)),x=this.ox-i*10*u+Math.sin(t*.9+i*1.3)*10*u;c.fillStyle=`rgba(200,232,250,${.22-i*.02})`;c.fillRect(x-wd/2,y,wd,1.6)}
    for(let i=0;i<6;i++){const y=h*(.86+i*.022),wd=(70-i*8)*u*(.7+.3*Math.sin(t*1.8+i)),x=w*.68+Math.sin(t*1.2+i*1.4)*8*u;c.fillStyle=`hsla(188,90%,70%,${.14-i*.02})`;c.fillRect(x-wd/2,y,wd,2)}c.restore();
    c.restore();
    // drops fall from the ceiling into the pool
    for(const d of this.dr){d.t+=dt;const x=w*d.x,py=h*.8;if(d.t>3.4){d.t=0;this.rp.push({x,y:py,r:0})}const y=h*.12+Math.max(0,d.t-1.8)*d.t*h*.28;if(d.t>1.8&&y<py){c.fillStyle="#cfeeff";c.beginPath();c.ellipse(x,y,1.6*u,4*u,0,0,7);c.fill()}}
    this.rp=this.rp.filter(r=>(r.r+=34*dt)<60);for(const r of this.rp){c.strokeStyle=`rgba(190,230,255,${(1-r.r/60)*.8})`;c.lineWidth=1.2;c.beginPath();c.ellipse(r.x,r.y,r.r*u,r.r*.22*u,0,0,7);c.stroke()}
    for(const f of this.ff){const x=f.x+Math.sin(t*f.v+f.ph)*30,y=f.y+Math.cos(t*f.v*1.3+f.ph)*20,a=.35+.6*Math.abs(Math.sin(t*2+f.ph));c.fillStyle=`rgba(200,250,255,${a})`;c.beginPath();c.arc(x,y,1.6,0,7);c.fill()}
  }};
/* ===== 카드 느와르: a casino drawn the way a film's opening titles might be: flat paper-cut shapes in crimson,
   black, cream and gold. A roulette wheel turning in one corner, rings of card suits turning in another, a figure in
   silhouette flicking cards across the screen, hard shadows, slow sweeping light. (Original artwork.) ===== */
function nrSuit(c,k,x,y,s,rot){
  c.save();c.translate(x,y);if(rot)c.rotate(rot);c.beginPath();
  if(k===0){c.moveTo(0,-s);c.bezierCurveTo(s*1.35,-s*.05,s*.62,s*.95,0,s*.3);c.bezierCurveTo(-s*.62,s*.95,-s*1.35,-s*.05,0,-s);c.moveTo(0,s*.15);c.lineTo(s*.34,s);c.lineTo(-s*.34,s);c.closePath()}       // spade
  else if(k===1){c.moveTo(0,s*.92);c.bezierCurveTo(-s*1.35,-s*.05,-s*.62,-s*1.1,0,-s*.38);c.bezierCurveTo(s*.62,-s*1.1,s*1.35,-s*.05,0,s*.92)}                                                        // heart
  else if(k===2){c.moveTo(0,-s);c.lineTo(s*.72,0);c.lineTo(0,s);c.lineTo(-s*.72,0);c.closePath()}                                                                                                   // diamond
  else{c.arc(0,-s*.46,s*.42,0,7);c.moveTo(-s*.04,s*.16);c.arc(-s*.46,s*.16,s*.42,0,7);c.moveTo(s*.88,s*.16);c.arc(s*.46,s*.16,s*.42,0,7);c.moveTo(0,s*.1);c.lineTo(s*.32,s);c.lineTo(-s*.32,s);c.closePath()} // club
  c.fill();c.restore();
}
// the standing figure, as one flat shape (feet at 0,0; about 305 units tall)
function nrFigure(c,col){
  c.fillStyle=col;c.strokeStyle=col;c.lineCap="round";c.lineJoin="round";
  c.beginPath();c.moveTo(-25,0);c.lineTo(-7,0);c.lineTo(-2,-142);c.lineTo(-21,-152);c.closePath();c.fill();
  c.beginPath();c.moveTo(7,0);c.lineTo(25,0);c.lineTo(21,-152);c.lineTo(2,-142);c.closePath();c.fill();
  c.beginPath();c.ellipse(-19,-1,13,4.5,0,0,7);c.ellipse(19,-1,13,4.5,0,0,7);c.fill();
  c.beginPath();c.moveTo(-22,-148);c.lineTo(22,-148);c.lineTo(27,-200);c.lineTo(36,-250);c.quadraticCurveTo(30,-264,14,-266);c.lineTo(-14,-266);c.quadraticCurveTo(-30,-264,-36,-250);c.lineTo(-27,-200);c.closePath();c.fill();
  c.beginPath();c.moveTo(-36,-252);c.quadraticCurveTo(-47,-215,-43,-178);c.lineTo(-33,-150);c.lineTo(-23,-156);c.lineTo(-31,-190);c.lineTo(-26,-236);c.closePath();c.fill();   // arm, hand in the pocket
  c.lineWidth=14;c.beginPath();c.moveTo(31,-250);c.lineTo(56,-218);c.lineTo(67,-270);c.stroke();                                                                          // arm raised
  c.fillRect(-6,-276,12,14);c.beginPath();c.arc(0,-288,17,0,7);c.fill();
  c.beginPath();c.moveTo(-17,-292);c.quadraticCurveTo(-14,-310,4,-307);c.quadraticCurveTo(18,-304,17,-290);c.quadraticCurveTo(6,-299,-17,-292);c.fill();                   // hair
}
SCENES.noir={
  init(w,h){
    const u=this.u=uOf(h),R=stRand(1953),sm=this.sm=w<700,CR="#f2e6cf",BK="#0c0a0b",GD="#d9a441",RD="#b3202c";
    this.wheel={x:w*(sm?.92:.9),y:h*(sm?.93:.92),r:(sm?.26:.4)*h};
    this.man={x:w*(sm?.14:.1),y:h*.985,s:u*(sm?.62:.95)};
    this.md={x:w*(sm?.08:.07),y:h*(sm?.1:.12),r:u*(sm?120:190)};
    // roulette wheel, painted once and spun as a picture
    {const r=this.wheel.r,S=Math.ceil(r*2+8);this.wSpr=stLayer(S,S,c=>{c.translate(S/2,S/2);
      c.fillStyle=BK;c.beginPath();c.arc(0,0,r,0,7);c.fill();c.fillStyle=GD;c.beginPath();c.arc(0,0,r*.965,0,7);c.fill();c.fillStyle=BK;c.beginPath();c.arc(0,0,r*.945,0,7);c.fill();
      const n=24;for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832;c.fillStyle=i===0?"#1d7a4a":i%2?RD:"#161214";c.beginPath();c.arc(0,0,r*.93,a,b);c.arc(0,0,r*.66,b,a,true);c.closePath();c.fill();
        c.fillStyle=CR;c.save();c.rotate((a+b)/2);c.beginPath();c.arc(r*.86,0,r*.012,0,7);c.fill();c.restore()}
      c.strokeStyle=CR;c.lineWidth=Math.max(1,r*.006);for(let i=0;i<n;i++){const a=i/n*6.2832;c.beginPath();c.moveTo(Math.cos(a)*r*.66,Math.sin(a)*r*.66);c.lineTo(Math.cos(a)*r*.93,Math.sin(a)*r*.93);c.stroke()}
      c.beginPath();c.arc(0,0,r*.795,0,7);c.stroke();
      c.fillStyle=CR;c.beginPath();c.arc(0,0,r*.66,0,7);c.fill();c.fillStyle=RD;c.beginPath();c.arc(0,0,r*.6,0,7);c.fill();
      c.fillStyle=BK;for(let i=0;i<12;i++){c.save();c.rotate(i/12*6.2832);c.beginPath();c.moveTo(r*.2,0);c.lineTo(r*.58,-r*.05);c.lineTo(r*.58,r*.05);c.closePath();c.fill();c.restore()}
      c.fillStyle=GD;c.beginPath();c.arc(0,0,r*.2,0,7);c.fill();c.strokeStyle=GD;c.lineWidth=r*.035;c.lineCap="round";for(let i=0;i<4;i++){const a=i*1.5708;c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a)*r*.36,Math.sin(a)*r*.36);c.stroke();c.fillStyle=GD;c.beginPath();c.arc(Math.cos(a)*r*.36,Math.sin(a)*r*.36,r*.035,0,7);c.fill()}
      c.fillStyle=BK;c.beginPath();c.arc(0,0,r*.09,0,7);c.fill();c.fillStyle=CR;c.beginPath();c.arc(0,0,r*.035,0,7);c.fill()})}
    // rings of suits, each a picture of its own
    this.rings=[[1,10,.2,CR,.2],[.7,8,.24,BK,-.3],[.42,6,.3,GD,.45]].map(([f,n,sz,col,sp],j)=>{const r=this.md.r*f,s=this.md.r*sz*.5,S=Math.ceil((r+s*1.2)*2);
      return{sp,S,spr:stLayer(S,S,c=>{c.translate(S/2,S/2);c.fillStyle=col;for(let i=0;i<n;i++){const a=i/n*6.2832;nrSuit(c,(i+j)%4,Math.cos(a)*r,Math.sin(a)*r,s,a+1.5708)}c.strokeStyle=col;c.globalAlpha=.5;c.lineWidth=1.2*u;c.beginPath();c.arc(0,0,r-s*1.25,0,7);c.stroke()})}});
    this.drift=many(sm?5:9,i=>({x:rr(.05,.95)*w,y:rr(0,h),k:i%4,s:rr(26,70)*u,v:rr(6,16)*u,r:rr(0,6),vr:rr(-.12,.12),a:rr(.05,.12),c:i%3?BK:CR}));
    this.cards=many(sm?6:10,i=>({o:i/(sm?6:10),k:i%4,sp:rr(2.2,3.6),ph:rr(0,6)}));
    this.L=stLayer(w,h,c=>{
      const g=c.createRadialGradient(w*.42,h*.38,0,w*.42,h*.38,Math.hypot(w,h)*.75);g.addColorStop(0,"#9c1626");g.addColorStop(.45,"#6a0d18");g.addColorStop(1,"#1e0407");c.fillStyle=g;c.fillRect(0,0,w,h);
      // halftone: dots that shrink away from the top-right corner
      c.fillStyle="rgba(12,10,11,.5)";const st=13*u;for(let y=-st;y<h*.75;y+=st)for(let x=w*.45+((y/st)&1)*st*.5;x<w+st;x+=st){const d=Math.hypot(w-x,y)/(Math.min(w,h)*.85),r=st*.46*(1-d);if(r>.5){c.beginPath();c.arc(x,y,r,0,7);c.fill()}}
      // gold quarter rings in the top-right, like a rising sun cut from foil
      c.strokeStyle=GD;for(let i=0;i<5;i++){c.globalAlpha=.75-i*.13;c.lineWidth=(5-i*.8)*u;c.beginPath();c.arc(w,0,(70+i*34)*u,1.5708,3.1416);c.stroke()}c.globalAlpha=1;
      c.fillStyle=GD;c.beginPath();c.moveTo(w,0);c.arc(w,0,46*u,1.5708,3.1416);c.closePath();c.fill();
      // black paper band along the bottom: the floor everything stands on
      c.fillStyle=BK;c.beginPath();c.moveTo(0,h);c.lineTo(0,h*.93);c.lineTo(w*.34,h*.965);c.lineTo(w,h*.985);c.lineTo(w,h);c.closePath();c.fill();
      // the figure: a long shadow thrown up the wall behind, then the cut-out itself
      const m=this.man;c.save();c.translate(m.x,m.y);c.transform(m.s*1.5,0,-m.s*1.1,m.s*1.5,0,0);c.globalAlpha=.33;nrFigure(c,"#150205");c.restore();
      c.save();c.translate(m.x,m.y);c.scale(m.s,m.s);nrFigure(c,BK);
      c.fillStyle=CR;c.beginPath();c.moveTo(-8,-266);c.lineTo(8,-266);c.lineTo(0,-226);c.closePath();c.fill();                                   // shirt front
      c.fillStyle=BK;c.beginPath();c.moveTo(0,-262);c.lineTo(-9,-268);c.lineTo(-9,-256);c.closePath();c.moveTo(0,-262);c.lineTo(9,-268);c.lineTo(9,-256);c.closePath();c.fill();
      c.strokeStyle=CR;c.lineWidth=1.4;c.beginPath();c.moveTo(-8,-266);c.lineTo(-3,-205);c.moveTo(8,-266);c.lineTo(3,-205);c.stroke();
      c.fillStyle=RD;c.beginPath();c.moveTo(-26,-236);c.lineTo(-17,-238);c.lineTo(-20,-229);c.closePath();c.fill();                                // pocket square
      c.restore();
      // chips stacked on the floor beside him
      const stack=(x,y,n,col)=>{const cw=17*u*(sm?.7:1),ch=5*u*(sm?.7:1);for(let i=0;i<n;i++){const yy=y-i*ch;c.fillStyle=i%2?col:CR;c.fillRect(x-cw,yy-ch,cw*2,ch);c.fillStyle=i%2?CR:col;c.fillRect(x-cw*.35,yy-ch,cw*.7,ch)}c.fillStyle=col;c.beginPath();c.ellipse(x,y-n*ch,cw,cw*.3,0,0,7);c.fill();c.strokeStyle=CR;c.lineWidth=1.2*u;c.beginPath();c.ellipse(x,y-n*ch,cw*.62,cw*.18,0,0,7);c.stroke()};
      const bx=m.x+70*m.s,by=h*.975;stack(bx,by,7,RD);stack(bx+38*u*(sm?.7:1),by+3*u,4,GD);stack(bx+19*u*(sm?.7:1),by+7*u,2,"#1d7a4a");
      // grain, so the flat colours read as printed paper
      for(let i=0;i<Math.round(2600*area(w,h));i++){c.fillStyle=R()<.5?"rgba(255,240,220,.05)":"rgba(0,0,0,.09)";c.fillRect(R(0,w),R(0,h),R(.6,1.8),R(.6,1.8))}
      const v=c.createRadialGradient(w/2,h/2,Math.min(w,h)*.45,w/2,h/2,Math.hypot(w,h)*.62);v.addColorStop(0,"rgba(0,0,0,0)");v.addColorStop(1,"rgba(0,0,0,.5)");c.fillStyle=v;c.fillRect(0,0,w,h)});
  },
  draw(c,t,dt,w,h){
    const u=this.u,sm=this.sm,CR="#f2e6cf",BK="#0c0a0b",GD="#d9a441",RD="#b3202c";c.drawImage(this.L,0,0,w,h);
    // rays turning slowly behind everything, from the wheel's hub
    const W=this.wheel;c.save();c.translate(W.x,W.y);c.rotate(t*.03);c.fillStyle="rgba(12,10,11,.1)";const far=Math.hypot(w,h);for(let i=0;i<18;i++){const a=i/18*6.2832;c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a)*far,Math.sin(a)*far);c.lineTo(Math.cos(a+.09)*far,Math.sin(a+.09)*far);c.closePath();c.fill()}c.restore();
    // big suits drifting down, far away
    for(const d of this.drift){d.y+=d.v*dt;d.r+=d.vr*dt;if(d.y>h+d.s*1.5){d.y=-d.s*1.5;d.x=rr(.05,.95)*w}c.globalAlpha=d.a;c.fillStyle=d.c;nrSuit(c,d.k,d.x,d.y,d.s,d.r)}c.globalAlpha=1;
    // rings of suits
    const M=this.md;for(const r of this.rings){c.save();c.translate(M.x,M.y);c.rotate(t*r.sp*.35);c.drawImage(r.spr,-r.S/2,-r.S/2,r.S,r.S);c.restore()}
    c.fillStyle=GD;c.beginPath();c.arc(M.x,M.y,M.r*.13,0,7);c.fill();c.fillStyle=BK;nrSuit(c,0,M.x,M.y,M.r*.075,0);
    // the wheel, its hard shadow first; the ball runs the other way round
    const S=this.wSpr,ws=W.r*2+8;c.fillStyle="rgba(10,2,4,.4)";c.beginPath();c.arc(W.x-W.r*.05,W.y+W.r*.05,W.r*1.01,0,7);c.fill();
    c.save();c.translate(W.x,W.y);c.rotate(t*.22);c.drawImage(S,-ws/2,-ws/2,ws,ws);c.restore();
    {const a=-t*.9,rb=W.r*(.795+.02*Math.sin(t*2.3));c.fillStyle="rgba(0,0,0,.45)";c.beginPath();c.arc(W.x+Math.cos(a)*rb-2*u,W.y+Math.sin(a)*rb+2*u,W.r*.03,0,7);c.fill();c.fillStyle="#fffaf0";c.beginPath();c.arc(W.x+Math.cos(a)*rb,W.y+Math.sin(a)*rb,W.r*.028,0,7);c.fill()}
    // the card in his hand, and the cards he has flicked: they leave the hand, turn over as they fly, and grow as they come
    const m=this.man,hx=m.x+68*m.s,hy=m.y-282*m.s,ex=w*(sm?.95:.8),ey=-h*.12,qx=w*(sm?.5:.42),qy=h*(sm?.2:.06);
    const card=(x,y,s,rot,flip,k,al)=>{c.save();c.translate(x,y);c.rotate(rot);c.scale(Math.max(.06,Math.abs(flip)),1);c.globalAlpha=al;
      c.fillStyle="rgba(10,2,4,.35)";rrect(c,-s*.5+s*.1,-s*.7+s*.12,s,s*1.4,s*.09);c.fill();
      if(flip>0){c.fillStyle=CR;rrect(c,-s*.5,-s*.7,s,s*1.4,s*.09);c.fill();c.fillStyle=k%2?RD:BK;nrSuit(c,k,0,0,s*.26,0);nrSuit(c,k,-s*.32,-s*.5,s*.09,0);nrSuit(c,k,s*.32,s*.5,s*.09,3.1416)}
      else{c.fillStyle=BK;rrect(c,-s*.5,-s*.7,s,s*1.4,s*.09);c.fill();c.strokeStyle=GD;c.lineWidth=Math.max(1,s*.04);rrect(c,-s*.38,-s*.58,s*.76,s*1.16,s*.05);c.stroke();c.fillStyle=GD;nrSuit(c,2,0,0,s*.2,0)}
      c.restore()};
    for(const k of this.cards){const p=(t*.085+k.o)%1,q=1-p,x=q*q*hx+2*q*p*qx+p*p*ex,y=q*q*hy+2*q*p*qy+p*p*ey,s=(16+p*p*74)*u*(sm?.7:1);
      card(x,y,s,k.ph+p*5,Math.cos(t*k.sp+k.ph),k.k,Math.min(1,p*9,(1-p)*5))}
    card(hx,hy-8*m.s,30*m.s,.3+.05*Math.sin(t*1.7),1,0,1);
    // two bands of light crossing slowly
    c.save();c.globalCompositeOperation="lighter";for(let i=0;i<2;i++){const x=((t*(i?26:17)*u+i*w*.6)%(w*1.7))-w*.35,bw=(i?90:150)*u;const g=c.createLinearGradient(x,0,x+bw,0);g.addColorStop(0,"rgba(255,230,200,0)");g.addColorStop(.5,"rgba(255,230,200,.055)");g.addColorStop(1,"rgba(255,230,200,0)");c.fillStyle=g;c.save();c.transform(1,0,-.35,1,0,0);c.fillRect(x,0,bw,h);c.restore()}c.restore();
  }
};
// ----- runner -----
function stSize(){const c=ST.cv;if(!c)return;ST.dpr=Math.min(1.5,devicePixelRatio||1);ST.w=innerWidth;ST.h=innerHeight;c.width=Math.round(ST.w*ST.dpr);c.height=Math.round(ST.h*ST.dpr);ST.ctx.setTransform(ST.dpr,0,0,ST.dpr,0,0);if(ST.scene)ST.scene.init(ST.w,ST.h)}
function stLoop(now){
  ST.raf=0;if(!ST.scene||document.hidden)return;
  const playing=typeof G!=="undefined"&&G&&G.phase==="play",step=playing?(innerWidth<=700?1500:1000/15):1000/30;
  if(now-ST.last>=step-2){const dt=Math.min(.1,(now-ST.last)/1000||.033);ST.last=now;ST.t+=dt;try{ST.scene.draw(ST.ctx,ST.t,dt,ST.w,ST.h)}catch(e){}}
  if(!matchMedia("(prefers-reduced-motion: reduce)").matches&&!opsBgStill())ST.raf=requestAnimationFrame(stLoop);
}
function stKick(){if(!ST.raf&&ST.scene&&!document.hidden){ST.last=performance.now()-40;ST.raf=requestAnimationFrame(stLoop)}}
document.addEventListener("visibilitychange",stKick);
addEventListener("resize",()=>{clearTimeout(ST.rz);ST.rz=setTimeout(()=>{stSize();stKick()},150)});
// apply a theme key ("" = the normal look)
/*RW-JS-BEGIN*/
/* ---------- 달성 보상: 항해(요트 로그라이크) · 블랙홀 · 빅뱅 ----------
   rw-src/rw.js (붙이기: python rw-src/paste.py). 그림은 전부 여기서 도형으로 직접 그린다.
   배경 장면 4개(대항해 범선, 검은 해적선, 블랙홀, 빅뱅) + 이름 등록 + 항해 보상 받기(claim_rogue_rewards). */
// ----- 비, 번개, 너울, 배: 두 바다 장면이 같이 쓴다 -----
function rwBoltPath(x,y0,y1,u){const p=[[x,y0]];let cx=x,cy=y0;while(cy<y1){cy+=rr(14,34)*u;cx+=rr(-24,24)*u;p.push([cx,cy])}return p}
function rwStorm(S,c,dt,w,h,u,o){
  S.bt=(S.bt===undefined?rr(1.5,3):S.bt)-dt;
  if(S.bt<=0){S.bt=rr(o.min,o.max);const x=rr(w*.08,w*.92);S.bolt={p:rwBoltPath(x,o.top,o.bot,u),l:1,br:Math.random()<.65?rwBoltPath(x+rr(-30,30)*u,o.top+(o.bot-o.top)*.4,o.bot*.92,u):null}}
  const b=S.bolt;if(!b||b.l<=0)return 0;b.l-=dt*2.4;const a=Math.max(0,b.l),fl=a>.8||(a>.42&&a<.58)?1:a*.45;
  c.fillStyle=`rgba(${o.col},${.26*fl*o.flash})`;c.fillRect(0,0,w,h);
  c.save();c.lineJoin="round";c.lineCap="round";c.shadowColor=`rgba(${o.col},1)`;c.shadowBlur=18*u;
  for(const [pp,lw] of [[b.p,3.2],[b.br,1.6]]){if(!pp)continue;c.strokeStyle=`rgba(255,255,255,${Math.min(1,a*1.5)})`;c.lineWidth=lw*u;c.beginPath();pp.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.stroke()}
  c.restore();return fl;
}
function rwRain(S,c,dt,w,h,u,n,a,sl){
  if(!S.rn)S.rn=many(n,()=>({x:rr(-w*.25,w*1.05),y:rr(-h,h),v:rr(700,1100),l:rr(10,24)}));
  c.strokeStyle=`rgba(205,228,255,${a})`;c.lineWidth=1.1*u;c.beginPath();
  for(const d of S.rn){d.y+=d.v*u*dt;d.x+=d.v*u*dt*sl;if(d.y>h){d.y=rr(-80,-10);d.x=rr(-w*.3,w*1.05)}c.moveTo(d.x,d.y);c.lineTo(d.x-d.l*u*sl,d.y-d.l*u)}c.stroke();
}
// one swell line; returns y(x) so things can float on it
function rwSwell(c,t,w,h,L,hz,u,pal,rough){
  const y0=hz+h*(.03+L*L*.0125+L*.022),A=(3+L*L*1.5)*u*rough,len=(26+L*14)*u,sp=.8+L*.24,off=L*1.9,pts=[];
  for(let x=-12;x<=w+12;x+=10){const s=Math.sin(x/len-t*sp+off+Math.sin(x/(len*4.3)+L*1.3)*1.1),env=.5+.5*Math.sin(x/(len*5.7)+t*.21+L*2.2),cr=s>0?Math.pow(s,1.8):s*.3;pts.push([x,y0-A*cr*(.35+.65*env)+Math.sin(x/(len*2.9)+t*.3+L*2)*A*.3,s*(.4+.6*env)])}
  const g=c.createLinearGradient(0,y0-A,0,y0+A*1.6+50*u);g.addColorStop(0,pal(L,0));g.addColorStop(.35,pal(L,1));g.addColorStop(1,pal(L,2));
  c.fillStyle=g;c.beginPath();c.moveTo(-12,h);for(const p of pts)c.lineTo(p[0],p[1]);c.lineTo(w+12,h);c.fill();
  c.fillStyle=pal(L,3);for(const p of pts)if(p[2]>.6){c.beginPath();c.ellipse(p[0],p[1]+1.5*u,8*u,(1.1+L*.5)*u*(p[2]-.4)*2,0,0,7);c.fill()}
  return x=>pts[Math.max(0,Math.min(pts.length-1,Math.round((x+12)/10)))][1];
}
// a three-masted ship seen from the side, bow to the right. o: colours, tat (torn sails), lamp, skull
function rwShip(c,x,y,s,tilt,o,t){
  c.save();c.translate(x,y);c.rotate(tilt);c.lineJoin="round";c.lineCap="round";
  const P=(a,b)=>[a*s,b*s];
  // masts and yards
  const M=[[-34,-92,34,3],[2,-112,42,3],[36,-88,32,2]];
  c.strokeStyle=o.mast;c.lineWidth=3*s;c.beginPath();for(const m of M){c.moveTo(m[0]*s,-14*s);c.lineTo(m[0]*s,m[1]*s)}c.moveTo(56*s,-18*s);c.lineTo(104*s,-40*s);c.stroke();
  // rigging
  c.strokeStyle=o.rope;c.lineWidth=.8*s;c.beginPath();for(const m of M){c.moveTo(m[0]*s,m[1]*s);c.lineTo((m[0]-16)*s,-14*s);c.moveTo(m[0]*s,m[1]*s);c.lineTo((m[0]+16)*s,-14*s)}c.moveTo(36*s,-88*s);c.lineTo(104*s,-40*s);c.moveTo(-34*s,-92*s);c.lineTo(-66*s,-32*s);c.stroke();
  // jibs
  const sg=(x0,x1)=>{const g=c.createLinearGradient(x0*s,0,x1*s,0);g.addColorStop(0,o.sail2);g.addColorStop(.6,o.sail);g.addColorStop(1,o.sail2);return g};
  c.fillStyle=sg(40,100);c.beginPath();c.moveTo(...P(40,-84));c.quadraticCurveTo(...P(74,-50),...P(98,-39));c.lineTo(...P(44,-24));c.fill();
  // square sails: a top edge on the yard, a belly blown towards the bow, a bottom edge that is torn when o.tat
  const sail=(mx,top,wd,ht,seed)=>{const b=wd*.2+Math.sin(t*1.3+seed)*wd*.03,l=mx-wd/2,r=mx+wd/2;
    c.fillStyle=sg(l,r+b);c.beginPath();c.moveTo(...P(l,top));c.lineTo(...P(r,top));c.quadraticCurveTo(...P(r+b*1.5,top+ht*.5),...P(r+b*.5,top+ht));
    if(o.tat){const n=7;for(let i=1;i<=n;i++){const k=i/n,xx=r+b*.5-(wd+b*.2)*k,up=((seed*7+i*5)%4)*ht*.11;c.lineTo(...P(xx+wd/n*.5,top+ht-up-ht*.06));c.lineTo(...P(xx,top+ht-(i%2?ht*.02:ht*.16)))}}
    else c.quadraticCurveTo(...P(mx+b,top+ht*.86),...P(l+b*.3,top+ht));
    c.quadraticCurveTo(...P(l+b*.9,top+ht*.5),...P(l,top));c.fill();
    c.strokeStyle=o.mast;c.lineWidth=2*s;c.beginPath();c.moveTo(...P(l-2,top));c.lineTo(...P(r+2,top));c.stroke();
    if(o.cross&&ht>24){c.fillStyle=o.cross;c.fillRect((mx+b*.6-2)*s,(top+ht*.22)*s,4*s,ht*.56*s);c.fillRect((mx+b*.6-ht*.2)*s,(top+ht*.42)*s,ht*.4*s,4*s)}};
  M.forEach((m,i)=>{const top=m[1]+6,n=m[3],H=(-20-top),hs=[.44,.32,.22];let yy=-22;for(let k=0;k<n;k++){const ht=H*hs[k]*(n===2?1.3:1),wd=m[2]*(1-k*.22);sail(m[0],yy-ht,wd,ht-2,i*3+k);yy-=ht}});
  // flags
  const flag=(mx,my,col,len)=>{c.fillStyle=col;c.beginPath();c.moveTo(...P(mx,my));for(let i=0;i<=6;i++)c.lineTo(...P(mx-len*i/6,my+Math.sin(t*5+i*.9)*1.6*i/3));for(let i=6;i>=0;i--)c.lineTo(...P(mx-len*i/6,my+7+Math.sin(t*5+i*.9+.5)*1.6*i/3));c.fill()};
  flag(2,-118,o.flag,22);flag(-34,-97,o.flag2||o.flag,14);
  if(o.skull){c.fillStyle="#e8e8e8";c.beginPath();c.arc(-9*s,-114.5*s,2.3*s,0,7);c.fill();c.fillRect(-10.3*s,-113*s,2.6*s,2.2*s)}
  // hull: high stern castle on the left, the bow sweeping up on the right
  const hg=c.createLinearGradient(0,-34*s,0,18*s);hg.addColorStop(0,o.hull2);hg.addColorStop(1,o.hull);c.fillStyle=hg;
  c.beginPath();c.moveTo(...P(-70,-36));c.lineTo(...P(-40,-36));c.lineTo(...P(-38,-22));c.lineTo(...P(-46,-14));c.lineTo(...P(42,-14));c.quadraticCurveTo(...P(62,-15),...P(80,-26));c.quadraticCurveTo(...P(70,2),...P(52,14));c.quadraticCurveTo(...P(44,18),...P(30,18));c.lineTo(...P(-50,18));c.quadraticCurveTo(...P(-64,10),...P(-70,-36));c.fill();
  c.fillStyle=o.trim;c.fillRect(-72*s,-38*s,34*s,3*s);c.fillRect(-48*s,-15*s,92*s,2.4*s);c.fillRect(-60*s,-2*s,124*s,1.8*s);
  c.fillStyle=o.port;for(let i=0;i<7;i++)c.fillRect((-40+i*13)*s,-9*s,4.5*s,4.5*s);
  c.fillStyle=o.win;for(let i=0;i<3;i++)c.fillRect((-66+i*8)*s,-30*s,4.5*s,5*s);
  if(o.lamp){const g=c.createRadialGradient(-72*s,-44*s,0,-72*s,-44*s,30*s);g.addColorStop(0,"rgba(255,214,120,.95)");g.addColorStop(.25,"rgba(255,170,60,.4)");g.addColorStop(1,"rgba(255,150,40,0)");c.fillStyle=g;c.fillRect(-104*s,-76*s,64*s,64*s);c.fillStyle="#fff2c0";c.beginPath();c.arc(-72*s,-44*s,2.4*s,0,7);c.fill()}
  c.restore();
}
// a tentacle that rises from (x,y), tapers and curls; drawn as overlapping discs
function rwTent(c,x,y,len,th,t,ph,dir,col,lit){
  const n=26;let px=x,py=y,a=-Math.PI/2+dir*.12;
  for(let i=0;i<n;i++){const k=i/n,r=th*(1-k*.86)+1;
    a+=dir*(.035+k*k*.2)+Math.sin(t*1.1+ph+i*.32)*.055*(.4+k);px+=Math.cos(a)*len/n;py+=Math.sin(a)*len/n;
    c.fillStyle=col;c.beginPath();c.arc(px,py,r,0,7);c.fill();
    if(i%2===0){c.fillStyle=lit;c.beginPath();c.arc(px+Math.cos(a+dir*1.5)*r*.62,py+Math.sin(a+dir*1.5)*r*.62,r*.26,0,7);c.fill()}}
}
// ----- 대항해 범선: 소나기가 지나가는 낮 바다를 범선이 가른다 -----
SCENES.galleon={
  init(w,h){
    const u=this.u=uOf(h),R=stRand(1492);this.hz=h*.42;this.rn=null;this.bolt=null;this.bt=undefined;
    this.gl=many(3,()=>({x:rr(0,w),y:rr(h*.1,h*.28),v:rr(20,36),ph:rr(0,6)}));
    this.L=stLayer(w,h,c=>{
      c.fillStyle=skyGrad(c,h,[[0,"#3c5f86"],[.2,"#6f9bbd"],[.34,"#f1d9a6"],[.42,"#ffeccc"],[.421,"#2c88a8"],[1,"#0d3f5c"]]);c.fillRect(0,0,w,h);
      // the sun breaking through on the right
      const sx=w*.74,sy=this.hz-h*.1;let g=c.createRadialGradient(sx,sy,6,sx,sy,300*u);g.addColorStop(0,"rgba(255,250,224,.95)");g.addColorStop(.25,"rgba(255,226,160,.5)");g.addColorStop(1,"rgba(255,210,140,0)");c.fillStyle=g;c.fillRect(0,0,w,this.hz);
      c.save();c.beginPath();c.rect(0,0,w,this.hz);c.clip();c.globalAlpha=.16;c.fillStyle="#fff6d8";for(let i=0;i<6;i++){const a=.55+i*.22;c.beginPath();c.moveTo(sx,sy);c.lineTo(sx+Math.cos(a)*h,sy+Math.sin(a)*h);c.lineTo(sx+Math.cos(a+.07)*h,sy+Math.sin(a+.07)*h);c.fill()}c.restore();
      // fair clouds on the right, a dark squall on the left
      for(let i=0;i<5;i++)stCloud(c,R(w*.45,w),R(h*.06,h*.26),R(50,110)*u,R,"255,244,222","150,160,190");
      for(let i=0;i<8;i++)stCloud(c,R(-w*.05,w*.5),R(h*.02,h*.2),R(80,150)*u,R,"120,134,160","52,62,88");
      // rain hanging under the squall, far away
      for(let i=0;i<30;i++){const x=R(w*.0,w*.42),wd=R(10,34)*u,y0=h*R(.14,.2),g=c.createLinearGradient(0,y0,0,this.hz);g.addColorStop(0,"rgba(62,78,108,0)");g.addColorStop(.3,`rgba(62,78,108,${R(.1,.24)})`);g.addColorStop(1,"rgba(62,78,108,0)");c.fillStyle=g;c.beginPath();c.moveTo(x,y0);c.lineTo(x+wd,y0);c.lineTo(x+wd-w*.07,this.hz);c.lineTo(x-w*.07,this.hz);c.fill()}
      // a far coast with a fort
      {const x=w*.9,y=this.hz;c.fillStyle="#4a6f86";c.beginPath();c.moveTo(x-140*u,y);c.quadraticCurveTo(x-60*u,y-30*u,x,y-22*u);c.quadraticCurveTo(x+60*u,y-36*u,x+150*u,y);c.fill();c.fillStyle="#3c5c72";c.fillRect(x-14*u,y-38*u,20*u,16*u);for(let i=0;i<3;i++)c.fillRect(x-14*u+i*8*u,y-42*u,4*u,4*u)}
    });
  },
  draw(c,t,dt,w,h){
    const u=this.u,hz=this.hz;c.drawImage(this.L,0,0,w,h);
    rwStorm(this,c,dt,w,h,u,{min:5,max:10,top:h*.1,bot:hz,col:"255,246,210",flash:.55});
    if(this.bolt&&this.bolt.l>0&&this.bolt.p[0][0]>w*.5){this.bolt.p.forEach(q=>q[0]*=.45);if(this.bolt.br)this.bolt.br.forEach(q=>q[0]*=.45)}
    for(const g of this.gl){g.x+=g.v*dt;if(g.x>w+40)g.x=-40;const y=g.y+Math.sin(t+g.ph)*8,fl=Math.sin(t*6+g.ph)*5*u;c.strokeStyle="rgba(40,48,70,.8)";c.lineWidth=2*u;c.lineCap="round";c.beginPath();c.moveTo(g.x-11*u,y+fl);c.quadraticCurveTo(g.x-5*u,y-5*u,g.x,y);c.quadraticCurveTo(g.x+5*u,y-5*u,g.x+11*u,y+fl);c.stroke()}
    for(let i=0;i<26;i++){const yy=hz+4+i*i*.5*u,x=w*.74+Math.sin(i*7.1+t*.9)*(14+i*3.4)*u,wd=(24-i*.4)*u*(.6+.4*Math.sin(t*3+i*2.1));if(yy>h)break;c.fillStyle=`rgba(255,244,200,${Math.max(.05,.5-i*.018)})`;c.fillRect(x-wd/2,yy,wd,1.6+i*.05)}
    const pal=(L,k)=>k===3?`rgba(255,255,255,${.5+L*.05})`:`hsl(${186+L*3+k*6},${56+L*2}%,${[58,42,24][k]-L*3}%)`;
    const sm=w<700,sx=w*(sm?.6:.58),sc=u*(sm?1.05:1.9);let fy=null;
    for(let L=0;L<7;L++){const f=rwSwell(c,t,w,h,L,hz,u,pal,1);
      // a second ship far away
      if(L===0){const bx=((t*7)%(w+200))-100;rwShip(c,bx,f(bx)+3*u,u*.26,Math.sin(t*.9)*.03,this.O,t)}
      if(L===3){const y=f(sx),tl=(f(sx+40*u)-f(sx-40*u))/(80*u)*.5;rwShip(c,sx,y+6*sc,sc,tl+Math.sin(t*.8)*.02,this.O,t);
        // bow wave
        c.fillStyle="rgba(255,255,255,.8)";for(let k=0;k<7;k++){c.beginPath();c.ellipse(sx+(62+k*6)*sc+Math.sin(t*4+k)*2,y+(12-k*.6)*sc,(9-k)*sc,(3.2-k*.3)*sc,0,0,7);c.fill()}}}
    rwRain(this,c,dt,w,h,u,Math.round(90*area(w,h)),.3,.28);
  },
  O:{hull:"#4a2c18",hull2:"#7a4a26",trim:"#e3b54a",port:"#22140a",win:"#ffe08a",mast:"#3a2414",rope:"rgba(50,34,20,.6)",sail:"#fff6e2",sail2:"#d8c7a2",flag:"#c8323e",flag2:"#e3b54a",cross:"rgba(200,50,62,.75)"}
};
// ----- 검은 해적선: 폭풍우 치는 밤바다, 번개, 크라켄 -----
SCENES.pirate={
  init(w,h){
    const u=this.u=uOf(h),R=stRand(1717);this.hz=h*.4;this.rn=null;this.bolt=null;this.bt=undefined;this.fl=0;
    this.L=stLayer(w,h,c=>{
      c.fillStyle=skyGrad(c,h,[[0,"#05070f"],[.2,"#0d1424"],[.34,"#1c2a3e"],[.4,"#2c4052"],[.401,"#12303e"],[1,"#03080e"]]);c.fillRect(0,0,w,h);
      // the moon behind torn clouds
      const mx=w*.24,my=h*.14;let g=c.createRadialGradient(mx,my,4,mx,my,190*u);g.addColorStop(0,"rgba(214,230,255,.75)");g.addColorStop(.2,"rgba(150,180,230,.3)");g.addColorStop(1,"rgba(120,150,210,0)");c.fillStyle=g;c.fillRect(0,0,w,this.hz);
      c.fillStyle="#e4ecff";c.beginPath();c.arc(mx,my,26*u,0,7);c.fill();c.fillStyle="rgba(150,170,210,.5)";for(const q of[[-8,-6,6],[9,4,4],[-2,10,3]]){c.beginPath();c.arc(mx+q[0]*u,my+q[1]*u,q[2]*u,0,7);c.fill()}
      for(let i=0;i<16;i++)stCloud(c,R(-w*.05,w*1.05),R(h*.0,h*.27),R(80,170)*u,R,"62,74,100","10,14,26");
      // jagged rocks on the horizon
      c.fillStyle="#070b14";for(const q of[[.06,60],[.12,34],[.93,74],[.87,40]]){const x=w*q[0],s=q[1]*u;c.beginPath();c.moveTo(x-s*.7,this.hz+2);c.lineTo(x-s*.2,this.hz-s*.6);c.lineTo(x,this.hz-s);c.lineTo(x+s*.25,this.hz-s*.5);c.lineTo(x+s*.7,this.hz+2);c.fill()}
    });
  },
  draw(c,t,dt,w,h){
    const u=this.u,hz=this.hz;c.drawImage(this.L,0,0,w,h);
    const fl=rwStorm(this,c,dt,w,h,u,{min:2.6,max:6.5,top:0,bot:hz+h*.04,col:"200,220,255",flash:1});this.fl=fl;
    // the moon's path on the water
    for(let i=0;i<22;i++){const yy=hz+4+i*i*.55*u,x=w*.24+Math.sin(i*7.1+t*.9)*(12+i*3)*u,wd=(20-i*.4)*u*(.6+.4*Math.sin(t*3+i*2.1));if(yy>h)break;c.fillStyle=`rgba(190,214,255,${Math.max(.04,.34-i*.014)})`;c.fillRect(x-wd/2,yy,wd,1.6)}
    const k=fl*.22,pal=(L,i)=>i===3?`rgba(220,236,255,${.42+L*.05+k})`:`hsl(${200+L*2+i*5},${40+L*2}%,${[30,17,6][i]-L*1.6+fl*10}%)`;
    const sm=w<700,sx=w*(sm?.4:.36),sc=u*(sm?1.05:1.9),kx=w*(sm?.8:.76);
    const TC="#3a1746",TL="rgba(214,150,235,.75)";
    for(let L=0;L<7;L++){const f=rwSwell(c,t,w,h,L,hz,u,pal,1.45);
      if(L===1){ // the kraken's head: a dark dome with two burning eyes, far off
        const y=f(kx)+6*u,s=u*(sm?.8:1.25),bob=Math.sin(t*.7)*4*u;c.fillStyle="#2a1034";c.beginPath();c.ellipse(kx,y+bob,46*s,40*s,0,Math.PI,0);c.fill();c.fillStyle="#3d1a4c";c.beginPath();c.ellipse(kx-10*s,y+bob-18*s,22*s,14*s,-.3,0,7);c.fill();
        const bl=Math.sin(t*.9)>.96?.1:1;for(const dx of[-17,17]){const g=c.createRadialGradient(kx+dx*s,y+bob-12*s,0,kx+dx*s,y+bob-12*s,16*s);g.addColorStop(0,"rgba(255,230,120,1)");g.addColorStop(.3,"rgba(255,120,30,.7)");g.addColorStop(1,"rgba(255,80,20,0)");c.fillStyle=g;c.fillRect(kx+dx*s-16*s,y+bob-28*s,32*s,32*s);c.fillStyle="#1a0508";c.beginPath();c.ellipse(kx+dx*s,y+bob-12*s,1.6*s,5*s*bl,0,0,7);c.fill()}
        rwTent(c,kx-70*s,y+8*u,120*s,9*s,t,1,-1,TC,TL);rwTent(c,kx+74*s,y+8*u,130*s,9*s,t,2.4,1,TC,TL)}
      if(L===2){const y=f(sx),tl=(f(sx+40*u)-f(sx-40*u))/(80*u)*.6;rwShip(c,sx,y+7*sc,sc,tl+Math.sin(t*.9)*.035,this.O,t);
        c.fillStyle="rgba(230,240,255,.7)";for(let i=0;i<7;i++){c.beginPath();c.ellipse(sx+(62+i*6)*sc+Math.sin(t*4+i)*2,y+(13-i*.6)*sc,(9-i)*sc,(3.2-i*.3)*sc,0,0,7);c.fill()}}
      if(L===3){const s=u*(sm?.9:1.5);rwTent(c,kx-10*s,f(kx)+14*u,170*s,13*s,t,.3,-1,TC,TL);rwTent(c,kx+96*s,f(kx+96*s)+14*u,150*s,12*s,t,3.1,1,TC,TL)}
      if(L===5){const s=u*(sm?1:1.7);rwTent(c,w*(sm?.08:.1),f(w*.1)+18*u,150*s,15*s,t,4.4,1,"#2c1036",TL);if(!sm)rwTent(c,w*.93,f(w*.93)+18*u,170*s,16*s,t,5.2,-1,"#2c1036",TL)}}
    rwRain(this,c,dt,w,h,u,Math.round(210*area(w,h)),.42,.42);
    // spray blown off the crests
    c.fillStyle="rgba(210,228,255,.1)";c.fillRect(0,hz-6*u,w,h-hz+6*u);
  },
  O:{hull:"#07070a",hull2:"#1c1a1e",trim:"#5a4a2a",port:"#b23a1e",win:"#ffb84a",mast:"#0a0a0c",rope:"rgba(10,10,14,.7)",sail:"#2a2c33",sail2:"#0d0e12",flag:"#0a0a0c",tat:1,lamp:1,skull:1}
};
// ----- 블랙홀: 검은 그림자, 그 둘레로 휘어 도는 빛의 고리, 가로지르는 원반 -----
SCENES.blackhole={
  init(w,h){
    const u=this.u=uOf(h),R=stRand(2015),sm=w<700;this.cx=w*.5;this.cy=h*(sm?.36:.42);this.R=Math.min(w,h)*(sm?.15:.125);
    this.st=many(Math.round(46*area(w,h)),()=>({a:rr(0,6.28),r:rr(1.6,7),v:rr(.03,.09),s:rr(.6,1.6)}));
    this.bl=many(90,i=>({a:rr(0,6.28),f:rr(1.25,4.3),s:rr(.5,1.4),l:rr(.25,.8),hot:Math.random()}));
    this.L=stLayer(w,h,c=>{
      c.fillStyle="#020207";c.fillRect(0,0,w,h);
      for(let i=0;i<14;i++){const x=R(0,w),y=R(0,h),r=R(120,340)*u,g=c.createRadialGradient(x,y,0,x,y,r),col=["60,40,110","30,50,110","90,40,60","20,60,80"][i%4];g.addColorStop(0,`rgba(${col},.2)`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
      for(let i=0;i<Math.round(900*area(w,h));i++){c.fillStyle=`rgba(255,255,255,${R(.12,.8)})`;const s=R(.5,1.5);c.fillRect(R(0,w),R(0,h),s,s)}
      for(let i=0;i<26;i++){const x=R(0,w),y=R(0,h),r=R(1.2,2.4)*u;c.fillStyle=["#cfe0ff","#ffe9c4","#ffffff"][i%3];c.beginPath();c.arc(x,y,r,0,7);c.fill()}
    });
  },
  draw(c,t,dt,w,h){
    const u=this.u,cx=this.cx,cy=this.cy,R=this.R,dy=cy+R*.1,RY=.105;c.drawImage(this.L,0,0,w,h);
    // stars pulled slowly round and inward
    c.fillStyle="rgba(255,244,220,.85)";for(const s of this.st){s.a+=s.v*dt*(8/(s.r*s.r));s.r-=dt*.012;if(s.r<1.5){s.r=rr(5,7);s.a=rr(0,6.28)}const x=cx+Math.cos(s.a)*s.r*R,y=cy+Math.sin(s.a)*s.r*R*.62;c.globalAlpha=Math.min(1,(s.r-1.5)*.5);c.fillRect(x,y,s.s*u,s.s*u)}c.globalAlpha=1;
    // the wide glow
    let g=c.createRadialGradient(cx,cy,R*.9,cx,cy,R*4.4);g.addColorStop(0,"rgba(255,150,50,.34)");g.addColorStop(.4,"rgba(255,96,20,.1)");g.addColorStop(1,"rgba(255,80,10,0)");c.fillStyle=g;c.fillRect(cx-R*4.5,cy-R*4.5,R*9,R*9);
    const disk=(front)=>{c.save();if(front){c.beginPath();c.rect(cx-R*6,dy,R*12,R*2);c.clip()}
      const dg=c.createLinearGradient(cx-R*4.6,0,cx+R*4.6,0);dg.addColorStop(0,"rgba(255,90,0,0)");dg.addColorStop(.14,"rgba(255,130,30,.75)");dg.addColorStop(.36,"rgba(255,226,160,1)");dg.addColorStop(.47,"rgba(255,255,255,1)");dg.addColorStop(.62,"rgba(255,196,110,.95)");dg.addColorStop(.86,"rgba(255,110,24,.6)");dg.addColorStop(1,"rgba(255,90,0,0)");
      c.shadowColor="rgba(255,150,50,.9)";c.shadowBlur=16*u;c.fillStyle=dg;c.beginPath();c.ellipse(cx,dy,R*4.6,R*4.6*RY,0,0,7);c.ellipse(cx,dy,R*1.12,R*1.12*RY*.5,0,0,7,true);c.fill("evenodd");c.shadowBlur=0;
      // brighter knots streaming round the disk; the side coming towards us (left) is brighter
      for(const b of this.bl){const s=Math.sin(b.a);if((s>0)!==front)continue;const co=Math.cos(b.a),x=cx+co*b.f*R,y=dy+s*b.f*R*RY,al=(.3+.5*b.hot)*(1-co*.45)*(1-(b.f-1.25)/3.4);c.fillStyle=b.hot>.6?`rgba(255,255,255,${al})`:`rgba(255,214,150,${al})`;c.beginPath();c.ellipse(x,y,R*b.l*.5*Math.abs(s)+R*b.l*.12,1.3*u*b.s,0,0,7);c.fill()}
      c.restore()};
    for(const b of this.bl)b.a+=dt*.9/Math.pow(b.f,1.5);
    disk(false);
    // the far side of the disk, bent up and over (and under) the shadow: the ring of light
    c.save();c.shadowColor="rgba(255,160,60,1)";c.shadowBlur=22*u;
    g=c.createRadialGradient(cx,cy,R*.98,cx,cy,R*1.72);g.addColorStop(0,"rgba(255,255,255,1)");g.addColorStop(.16,"rgba(255,238,186,1)");g.addColorStop(.44,"rgba(255,160,60,.82)");g.addColorStop(.8,"rgba(255,96,16,.22)");g.addColorStop(1,"rgba(255,80,10,0)");
    c.fillStyle=g;c.beginPath();c.ellipse(cx,cy,R*1.72,R*1.64,0,0,7);c.fill();c.restore();
    // a shimmer running round the ring
    c.save();c.lineCap="round";for(let i=0;i<3;i++){const a=t*(.5+i*.17)+i*2.1;c.strokeStyle=`rgba(255,255,255,${.3+.2*Math.sin(t*1.7+i)})`;c.lineWidth=(2.4-i*.5)*u;c.beginPath();c.ellipse(cx,cy,R*(1.14+i*.09),R*(1.11+i*.085),0,a,a+1.1);c.stroke()}c.restore();
    // the shadow, and the thin ring of light right at its edge
    c.fillStyle="#000";c.beginPath();c.arc(cx,cy,R,0,7);c.fill();
    c.strokeStyle="rgba(255,244,214,.95)";c.lineWidth=1.6*u;c.beginPath();c.arc(cx,cy,R*1.012,0,7);c.stroke();
    disk(true);
  }
};
// ----- 빅뱅: 공간 전체가 생겨나 늘어난다. 금빛 격자가 계속 벌어지고 그 위의 은하들이 서로 멀어진다 (가운데 별 없음) -----
const bbMottle=(w,h,seed,cols,n)=>stLayer(w,h,c=>{const R=stRand(seed);for(let i=0;i<n;i++){const x=R(0,w),y=R(0,h),r=R(.03,.11)*Math.max(w,h),col=cols[Math.floor(R(0,cols.length))],g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${col},${R(.10,.26)})`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}});
const bbGal=(S,hue)=>stLayer(S,S,c=>{c.translate(S/2,S/2);c.scale(1,.5);const g=c.createRadialGradient(0,0,0,0,0,S/2);g.addColorStop(0,`hsla(${hue},100%,94%,.95)`);g.addColorStop(.25,`hsla(${hue},95%,70%,.4)`);g.addColorStop(1,`hsla(${hue},90%,55%,0)`);c.fillStyle=g;c.fillRect(-S/2,-S/2,S,S);c.strokeStyle=`hsla(${hue},100%,86%,.55)`;c.lineWidth=Math.max(1,S*.03);for(let arm=0;arm<2;arm++){c.beginPath();for(let i=0;i<16;i++){const a=arm*Math.PI+i*.33,r=S*(.05+i*.027);c.lineTo(Math.cos(a)*r,Math.sin(a)*r)}c.stroke()}});
const bbHash=(a,b)=>{let x=Math.imul(a*73856093^b*19349663,2654435761)>>>0;x^=x>>>15;x=Math.imul(x,2246822519)>>>0;x^=x>>>13;return(x>>>0)/4294967296};
SCENES.bigbang={
  init(w,h){const u=this.u=uOf(h);this.sp=Math.max(w,h)/9;
    this.L=stLayer(w,h,c=>{const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,"#4a2203");g.addColorStop(.45,"#1f0d03");g.addColorStop(1,"#070302");c.fillStyle=g;c.fillRect(0,0,w,h);
      c.globalAlpha=.45;c.drawImage(bbMottle(w,h,71,["255,190,90","255,140,50","230,100,40","255,225,160"],26),0,0);c.globalAlpha=1;
      c.globalAlpha=.26;c.drawImage(bbMottle(w,h,93,["200,110,255","110,170,255","255,120,190"],16),0,0);c.globalAlpha=1;   // cooler clouds in the warm glow: depth, so the scene is not one flat brown
      {const g2=c.createRadialGradient(w*.12,h*.1,0,w*.12,h*.1,Math.max(w,h)*.9);g2.addColorStop(0,"rgba(255,214,140,.34)");g2.addColorStop(.4,"rgba(255,150,60,.10)");g2.addColorStop(1,"rgba(255,120,40,0)");c.fillStyle=g2;c.fillRect(0,0,w,h)}
      const R=stRand(72);for(let i=0;i<Math.round(520*area(w,h));i++){c.fillStyle=`rgba(255,235,190,${R(.12,.7)})`;const s=R(.5,1.3);c.fillRect(R(0,w),R(0,h),s,s)}});
    this.gal=[40,26,50,16].map(hh=>bbGal(Math.round(96*u),hh))},
  draw(c,t,dt,w,h){const u=this.u,cx=w/2,cy=h/2,f=(t/16)%1,s=Math.pow(2,f),sp=this.sp*s;c.drawImage(this.L,0,0,w,h);
    c.save();c.globalCompositeOperation="lighter";
    // the light that fills all of space at once: a slow warm breath, no centre
    c.fillStyle=`rgba(255,200,120,${.05+.035*Math.sin(t*.4)})`;c.fillRect(0,0,w,h);
    // the grid of space, stretching; new lines fade in between the old ones
    const nx=Math.ceil(w/2/sp)+1,ny=Math.ceil(h/2/sp)+1;c.lineWidth=1.2*u;
    for(let k=-nx;k<=nx;k++){const a=(k&1?f:1)*.34;c.strokeStyle=`rgba(255,205,120,${a})`;c.beginPath();c.moveTo(cx+k*sp,0);c.lineTo(cx+k*sp,h);c.stroke()}
    for(let j=-ny;j<=ny;j++){const a=(j&1?f:1)*.34;c.strokeStyle=`rgba(255,205,120,${a})`;c.beginPath();c.moveTo(0,cy+j*sp);c.lineTo(w,cy+j*sp);c.stroke()}
    // galaxies ride on the grid and drift apart with it
    for(let k=-nx;k<=nx;k++)for(let j=-ny;j<=ny;j++){if(!k&&!j)continue;let a=k,b=j;while(!(a&1)&&!(b&1)){a>>=1;b>>=1}const hv=bbHash(a,b);if(hv>.5)continue;
      const al=((k&1)||(j&1))?f:1,x=cx+(k+(bbHash(a+7,b)-.5)*.5)*sp,y=cy+(j+(bbHash(a,b+7)-.5)*.5)*sp,im=this.gal[Math.floor(hv*13.3)%4],S=im.width/ST.dpr*(.95+bbHash(a+3,b+3)*1.0);
      c.globalAlpha=al*(.88+.12*Math.sin(t*1.3+hv*40));c.save();c.translate(x,y);c.rotate(hv*20+t*.05);c.drawImage(im,-S/2,-S/2,S,S);c.restore()}
    c.globalAlpha=1;c.restore()}};
// ----- 이름 등록 -----
Object.assign(SITE_TH,{galleon:{n:"대항해 범선",scene:"galleon",bgm:"voyage"},pirate:{n:"검은 해적선",scene:"pirate",bgm:"blackflag"},blackhole:{n:"블랙홀",scene:"blackhole",bgm:"horizon"},bigbang:{n:"빅뱅",scene:"bigbang",bgm:"genesis"}});
for(const k of["rgsail","rgsea","rgkraken","lvbh","lvbb"])TITLE_ST.add(k);
for(const k of["tempest","bigbang"])NICK_FX.add(k);
// ----- 항해 보상: 한 항해에서 통과한 스테이지 수로 받는다 (서버 claim_rogue_rewards 가 내 최고 기록을 보고 넣어 준다) -----
const RW_ROGUE=[[3,"칭호","노련한 항해사"],[3,"카드 뒷면","폭풍 해도"],[6,"테마","대항해 범선"],[6,"닉네임 효과","폭풍우"],[9,"칭호","일곱 바다의 패자"],[9,"카드 앞면","심해의 밤"],[12,"테마","검은 해적선"],[15,"칭호","크라켄 학살자"]];
const RW={busy:false,uid:null};
function rwRogueHTML(best){
  return`<details class="lvrw rwrg"${best<3?" open":""}><summary>⚓ 항해 보상 <b>${RW_ROGUE.filter(r=>best>=r[0]).length} / ${RW_ROGUE.length}</b></summary><ul>${RW_ROGUE.map(r=>`<li class="${best>=r[0]?"got":""}"><span class="rwst">${r[0]}</span><span class="rw"><b>${r[2]}</b><small>${r[1]} · 스테이지 ${r[0]}개 통과</small></span><i>${best>=r[0]?"받음":"🔒"}</i></li>`).join("")}</ul>
    <p class="lvnote">한 번의 항해에서 통과한 스테이지 수로 받아요(로그인한 계정의 기록). 포인트로는 살 수 없고, 받은 보상은 꾸미기 상점의 해당 탭에서 장착해요.</p></details>`;
}
async function rwClaim(){
  if(!ACC.sb||!ACC.uid||RW.busy)return;RW.busy=true;
  try{const cr=await ACC.sb.rpc("claim_rogue_rewards");const got=cr&&!cr.error&&Array.isArray(cr.data)?cr.data:[];
    if(got.length){for(const g of got){if(typeof SHOP!=="undefined"&&SHOP.owned)SHOP.owned.add(g.id)}
      toast(`⚓ 항해 보상을 받았어요: ${got.map(g=>g.name).join(", ")}`);try{if(!$("shop").hidden)loadShop()}catch(e){}}
  }catch(e){}finally{RW.busy=false}
}
setInterval(()=>{if(ACC.uid&&RW.uid!==ACC.uid){RW.uid=ACC.uid;setTimeout(rwClaim,4000)}if(!ACC.uid)RW.uid=null},1500);
/* ---------- /달성 보상 ---------- */
/*RW-JS-END*/
/*G3W-JS-BEGIN*/
/* ---------- 새 3D 게임 보상 (g3w-src/g3w.js, 붙이기: python g3w-src/paste.py) ----------
   다트·볼링·골프·포켓볼·루도 업적으로 받는 테마 5개의 장면과 이름 등록. 칭호·닉네임 효과 모양은 g3w.css.
   아이템 자체(이름, 받는 업적)는 g3-src/sql/g3-4-acct-rewards.sql 이 넣고, 주는 일은 g3_claim_items 가 한다.
   규칙(사용자 요청): 번쩍임·깜빡임 없음. 모든 움직임은 느리게 흐르거나 천천히 숨 쉬는 것만. */
// a soft round light (used by several scenes)
function g3wGlow(c,x,y,r,col,a){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${col},${a})`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
// a hanging lamp: cord, shade, warm pool of light under it
function g3wLamp(c,x,y,u,s,shade){c.strokeStyle="rgba(20,14,10,.8)";c.lineWidth=1.4*u;c.beginPath();c.moveTo(x,0);c.lineTo(x,y-14*u*s);c.stroke();
  c.fillStyle=shade;c.beginPath();c.moveTo(x-30*u*s,y);c.quadraticCurveTo(x,y-26*u*s,x+30*u*s,y);c.closePath();c.fill();c.fillStyle="#ffe7b0";c.beginPath();c.ellipse(x,y,22*u*s,4*u*s,0,0,7);c.fill()}

// ----- 다트: 선술집의 밤. 벽돌 벽, 과녁, 등불 셋이 천천히 숨 쉼, 창밖에 눈 -----
SCENES.g3pub={
  init(w,h){const u=this.u=uOf(h),R=stRand(180),nar=w<700;this.bx=w*(nar?.5:.66);this.by=h*.42;this.br=(nar?84:118)*u;
    this.lamps=[w*.16,w*.5,w*.84].map((x,i)=>({x,y:h*.16+i%2*14*u,ph:i*2.1}));
    this.sn=many(Math.round(40*area(w,h)),()=>({x:rr(0,1),y:rr(0,1),v:rr(.03,.07),s:rr(1,2.4)}));
    this.wx=w*(nar?.08:.12);this.wy=h*.3;this.ww=(nar?90:150)*u;this.wh=(nar?120:170)*u;
    this.L=stLayer(w,h,c=>{
      c.fillStyle="#3a1f17";c.fillRect(0,0,w,h);
      // bricks
      const bw=46*u,bh=20*u;for(let y=0,r=0;y<h*.78;y+=bh,r++)for(let x=-(r%2)*bw/2;x<w;x+=bw){const k=R(.75,1.1);c.fillStyle=`rgb(${92*k|0},${46*k|0},${32*k|0})`;c.fillRect(x+1.2*u,y+1.2*u,bw-2.4*u,bh-2.4*u)}
      // window with the night outside
      c.fillStyle="#0e1630";c.fillRect(this.wx,this.wy,this.ww,this.wh);c.strokeStyle="#5a3520";c.lineWidth=7*u;c.strokeRect(this.wx,this.wy,this.ww,this.wh);c.lineWidth=3*u;c.beginPath();c.moveTo(this.wx+this.ww/2,this.wy);c.lineTo(this.wx+this.ww/2,this.wy+this.wh);c.moveTo(this.wx,this.wy+this.wh/2);c.lineTo(this.wx+this.ww,this.wy+this.wh/2);c.stroke();
      // the board: cabinet, rings and wedges drawn plainly
      const bx=this.bx,by=this.by,br=this.br;c.fillStyle="#2a160d";c.fillRect(bx-br*1.45,by-br*1.35,br*2.9,br*2.7);c.fillStyle="#140b07";c.beginPath();c.arc(bx,by,br*1.12,0,7);c.fill();
      for(let i=0;i<20;i++){const a0=(i-.5)*Math.PI/10-Math.PI/2,a1=a0+Math.PI/10;for(const[r0,r1,ca,cb]of[[.1,.58,"#f1e3c2","#1b1410"],[.58,.64,"#2f7d4a","#b8322b"],[.64,.94,"#f1e3c2","#1b1410"],[.94,1,"#2f7d4a","#b8322b"]]){c.fillStyle=i%2?ca:cb;c.beginPath();c.arc(bx,by,br*r1,a0,a1);c.arc(bx,by,br*r0,a1,a0,true);c.fill()}}
      c.fillStyle="#2f7d4a";c.beginPath();c.arc(bx,by,br*.1,0,7);c.fill();c.fillStyle="#b8322b";c.beginPath();c.arc(bx,by,br*.045,0,7);c.fill();
      // three darts in the board
      for(const[dx,dy,a]of[[.05,-.12,-.5],[-.3,.22,-.7],[.4,.05,-.35]]){const x=bx+dx*br,y=by+dy*br;c.strokeStyle="#c9ced6";c.lineWidth=2*u;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*30*u,y+Math.sin(a)*30*u);c.stroke();c.fillStyle="#d84a3a";c.beginPath();c.moveTo(x+Math.cos(a)*30*u,y+Math.sin(a)*30*u);c.lineTo(x+Math.cos(a-.5)*44*u,y+Math.sin(a-.5)*44*u);c.lineTo(x+Math.cos(a+.3)*46*u,y+Math.sin(a+.3)*46*u);c.fill()}
      // bar counter at the bottom
      let g=c.createLinearGradient(0,h*.78,0,h);g.addColorStop(0,"#6b3a1e");g.addColorStop(.08,"#4a2512");g.addColorStop(1,"#1e0e07");c.fillStyle=g;c.fillRect(0,h*.78,w,h*.22);c.fillStyle="rgba(255,210,150,.18)";c.fillRect(0,h*.78,w,2*u);
      // glasses on the counter
      for(let i=0;i<5;i++){const x=R(w*.05,w*.95),y=h*.78;c.fillStyle="rgba(255,200,90,.55)";c.fillRect(x-7*u,y-24*u,14*u,22*u);c.fillStyle="rgba(255,250,230,.7)";c.fillRect(x-7*u,y-27*u,14*u,4*u)}
    });},
  draw(c,t,dt,w,h){const u=this.u;c.drawImage(this.L,0,0,w,h);
    // slow snow in the window
    c.save();c.beginPath();c.rect(this.wx,this.wy,this.ww,this.wh);c.clip();c.fillStyle="rgba(235,240,255,.8)";
    for(const s of this.sn){s.y+=s.v*dt;if(s.y>1)s.y-=1;const x=this.wx+((s.x+Math.sin(t*.4+s.y*6)*.03)%1)*this.ww,y=this.wy+s.y*this.wh;c.beginPath();c.arc(x,y,s.s*u,0,7);c.fill()}c.restore();
    // lamps: a warm pool that breathes very slowly (no flicker)
    for(const L of this.lamps){const b=.85+.15*Math.sin(t*.5+L.ph);g3wGlow(c,L.x,L.y+60*u,220*u,"255,190,110",.22*b);g3wLamp(c,L.x,L.y,u,1,"#7a3b1f")}
    g3wGlow(c,this.bx,this.by,this.br*1.6,"255,200,140",.08);
  }};

// ----- 볼링: 달밤 볼링장. 레인 셋이 멀리 이어지고, 레인 불빛이 천천히 흘러감, 창밖 달 -----
SCENES.g3alley={
  init(w,h){const u=this.u=uOf(h),R=stRand(300);this.vx=w*.5;this.vy=h*.36;
    this.L=stLayer(w,h,c=>{
      let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,"#160f33");g.addColorStop(.36,"#3b2a6b");g.addColorStop(.37,"#20183f");g.addColorStop(1,"#0b0818");c.fillStyle=g;c.fillRect(0,0,w,h);
      // moon and stars over the pin deck
      for(let i=0;i<80;i++){c.fillStyle=`rgba(255,255,255,${R(.2,.7)})`;c.fillRect(R(0,w),R(0,h*.3),1.4*u,1.4*u)}
      c.fillStyle="#ffe9b8";c.beginPath();c.arc(w*.8,h*.12,24*u,0,7);c.fill();
      // hills on the masking panel
      for(const[yy,col]of[[h*.3,"#3a2b66"],[h*.33,"#241c48"]]){c.fillStyle=col;c.beginPath();c.moveTo(0,h*.37);for(let x=0;x<=w;x+=8*u)c.lineTo(x,yy+Math.sin(x*.01/u+yy)*8*u);c.lineTo(w,h*.37);c.fill()}
      // three lanes in perspective
      const vx=this.vx,vy=this.vy;for(let k=-1;k<=1;k++){const tw=w*.07,bw=w*.34,x0=vx+k*tw*1.4,x1=vx+k*bw*1.25;
        g=c.createLinearGradient(0,vy,0,h);g.addColorStop(0,"#8a6a44");g.addColorStop(1,"#d9a868");c.fillStyle=g;c.beginPath();c.moveTo(x0-tw/2,vy);c.lineTo(x0+tw/2,vy);c.lineTo(x1+bw/2,h);c.lineTo(x1-bw/2,h);c.fill();
        c.strokeStyle="rgba(90,53,23,.35)";c.lineWidth=1;for(let i=1;i<14;i++){const f=i/14;c.beginPath();c.moveTo(x0-tw/2+tw*f,vy);c.lineTo(x1-bw/2+bw*f,h);c.stroke()}
        // arrows
        c.fillStyle="#5a3517";for(let i=-3;i<=3;i++){const f=.62,ax=(x0+(x1-x0)*f)+i*bw*(.1+.9*f)*.11,ay=vy+(h-vy)*f;c.beginPath();c.moveTo(ax,ay-10*u);c.lineTo(ax+3*u,ay);c.lineTo(ax-3*u,ay);c.fill()}
        // pins far away
        for(let r=0;r<4;r++)for(let i=0;i<=r;i++){const px=x0+(i-r/2)*tw*.18,py=vy-2*u-r*2.2*u;c.fillStyle="#f6f3ea";c.fillRect(px-1.6*u,py-7*u,3.2*u,7*u);c.fillStyle="#c8322b";c.fillRect(px-1.6*u,py-5.5*u,3.2*u,1*u)}
        // gutters
        c.fillStyle="#2a2c38";for(const s of[-1,1]){c.beginPath();c.moveTo(x0+s*tw/2,vy);c.lineTo(x0+s*tw*.62,vy);c.lineTo(x1+s*bw*.62,h);c.lineTo(x1+s*bw/2,h);c.fill()}}
    });},
  draw(c,t,dt,w,h){const u=this.u;c.drawImage(this.L,0,0,w,h);
    // soft bands of light gliding down the lanes toward the pins, then a calm glow on the pins
    c.save();c.globalCompositeOperation="lighter";for(let k=-1;k<=1;k++){const f=((t*.12+k*.33)%1+1)%1,y=h-(h-this.vy)*f,x=this.vx+k*(w*.34*1.25*(1-f)+w*.07*1.4*f),r=(80*(1-f)+16*f)*u;g3wGlow(c,x,y,r,"160,140,255",.14*(1-f*.6))}
    g3wGlow(c,this.vx,this.vy,w*.3,"255,120,180",.06+.03*Math.sin(t*.4));c.restore();
  }};

// ----- 골프: 바람 언덕. 겹친 언덕, 깃발이 바람에 흔들리고 구름이 흘러감 -----
SCENES.g3hill={
  init(w,h){const u=this.u=uOf(h),R=stRand(918);this.cl=many(6,()=>({x:rr(0,w),y:rr(h*.06,h*.3),s:rr(.7,1.4),v:rr(6,14)}));this.fx=w*.68;this.fy=h*.56;
    this.L=stLayer(w,h,c=>{
      let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,"#3f97e0");g.addColorStop(.5,"#d8efff");g.addColorStop(.5,"#9bd36a");g.addColorStop(1,"#4e8a3c");c.fillStyle=g;c.fillRect(0,0,w,h);
      const hill=(y,amp,col,ph)=>{c.fillStyle=col;c.beginPath();c.moveTo(0,h);for(let x=0;x<=w;x+=6*u)c.lineTo(x,y+Math.sin(x/w*3.2+ph)*amp*u+Math.sin(x/w*7+ph*2)*amp*.3*u);c.lineTo(w,h);c.fill()};
      hill(h*.46,18,"#9cc7a0",0);hill(h*.52,22,"#7fbf5e",1.3);
      // fairway band and the green with the flag
      hill(h*.6,16,"#6aab46",2.4);c.fillStyle="#92d868";c.beginPath();c.ellipse(this.fx,this.fy+8*u,80*u,18*u,0,0,7);c.fill();c.fillStyle="#1d2a14";c.beginPath();c.ellipse(this.fx,this.fy+8*u,5*u,2*u,0,0,7);c.fill();
      // sand bunker and pond
      c.fillStyle="#ecdcaa";c.beginPath();c.ellipse(this.fx-130*u,this.fy+40*u,46*u,12*u,0,0,7);c.fill();c.fillStyle="#2f88bd";c.beginPath();c.ellipse(w*.22,h*.74,90*u,20*u,0,0,7);c.fill();
      hill(h*.78,12,"#4e8a3c",4);
      // a few round trees
      for(let i=0;i<9;i++){const x=R(0,w),y=h*R(.48,.6),r=R(10,20)*u;c.fillStyle="#2f6b33";c.beginPath();c.arc(x,y-r,r,0,7);c.fill();c.fillStyle="#3c7d3a";c.beginPath();c.arc(x-r*.3,y-r*1.2,r*.6,0,7);c.fill()}
    });},
  draw(c,t,dt,w,h){const u=this.u;
    // clouds sit behind the hills, so draw sky first: the base layer already has the sky; clouds go on top but only above the horizon
    c.drawImage(this.L,0,0,w,h);c.save();c.beginPath();c.rect(0,0,w,h*.46);c.clip();
    for(const k of this.cl){k.x+=k.v*dt;if(k.x>w+120*u)k.x=-120*u;for(let i=0;i<4;i++)g3wGlow(c,k.x+(i-1.5)*30*u*k.s,k.y+Math.sin(i*1.7)*6*u,40*u*k.s,"255,255,255",.55)}c.restore();
    // flag on the pin, waving slowly
    const x=this.fx,y=this.fy+8*u;c.strokeStyle="#f2f2f2";c.lineWidth=2*u;c.beginPath();c.moveTo(x,y);c.lineTo(x,y-70*u);c.stroke();
    c.fillStyle="#e8604c";c.beginPath();c.moveTo(x,y-70*u);for(let i=0;i<=10;i++){const f=i/10;c.lineTo(x+f*34*u,y-70*u+Math.sin(t*2.2-f*4)*3*u*f)}for(let i=10;i>=0;i--){const f=i/10;c.lineTo(x+f*34*u,y-52*u+Math.sin(t*2.2-f*4)*3*u*f-f*4*u)}c.fill();
  }};

// ----- 포켓볼: 늦은 당구장. 초록 천 위 낮은 등 하나, 공 몇 개, 연기가 천천히 피어오름 -----
SCENES.g3pool={
  init(w,h){const u=this.u=uOf(h),R=stRand(808),nar=w<700;this.cx=w*.5;this.cy=h*.62;this.tw=(nar?.92:.7)*w;this.th=this.tw*.34;
    this.sm=many(9,(i)=>({k:i/9,o:rr(-1,1),s:rr(.7,1.3)}));
    this.L=stLayer(w,h,c=>{
      c.fillStyle="#120c0a";c.fillRect(0,0,w,h);
      // wood panel wall
      for(let x=0;x<w;x+=60*u){c.fillStyle=`rgb(${38+R(0,10)|0},${24+R(0,6)|0},${18})`;c.fillRect(x+2*u,0,56*u,h*.5)}
      const cx=this.cx,cy=this.cy,tw=this.tw,th=this.th;
      // table: rail, cloth, pockets, a few balls
      c.fillStyle="#3a2112";c.beginPath();c.ellipse(cx,cy,tw/2+26*u,th/2+20*u,0,0,7);c.fill();
      c.fillStyle="#5a331c";c.fillRect(cx-tw/2-14*u,cy-th/2-14*u,tw+28*u,th+28*u);
      let g=c.createRadialGradient(cx,cy,0,cx,cy,tw*.6);g.addColorStop(0,"#2a9a68");g.addColorStop(1,"#155a3c");c.fillStyle=g;c.fillRect(cx-tw/2,cy-th/2,tw,th);
      c.fillStyle="#0a0806";for(const px of[-1,0,1])for(const py of[-1,1]){c.beginPath();c.arc(cx+px*tw/2,cy+py*th/2,9*u,0,7);c.fill()}
      const BC=["#f4f1e6","#f0c02c","#2456b8","#d2312c","#5c3a92","#ee7b22","#1d1d20"];
      for(let i=0;i<7;i++){const x=cx+R(-.4,.4)*tw,y=cy+R(-.35,.35)*th,r=7*u;c.fillStyle="rgba(0,0,0,.35)";c.beginPath();c.ellipse(x+2*u,y+3*u,r,r*.6,0,0,7);c.fill();c.fillStyle=BC[i];c.beginPath();c.arc(x,y,r,0,7);c.fill();c.fillStyle="rgba(255,255,255,.5)";c.beginPath();c.arc(x-2.5*u,y-2.5*u,2*u,0,7);c.fill()}
      // cue lying across the rail
      c.strokeStyle="#e3c796";c.lineWidth=4*u;c.lineCap="round";c.beginPath();c.moveTo(cx-tw*.45,cy+th/2+30*u);c.lineTo(cx+tw*.1,cy+th/2+6*u);c.stroke();c.strokeStyle="#6b3a1e";c.lineWidth=6*u;c.beginPath();c.moveTo(cx-tw*.45,cy+th/2+30*u);c.lineTo(cx-tw*.25,cy+th/2+21*u);c.stroke();
    });},
  draw(c,t,dt,w,h){const u=this.u;c.drawImage(this.L,0,0,w,h);
    // the lamp light breathes very slowly
    const b=.9+.1*Math.sin(t*.35);c.save();c.globalCompositeOperation="lighter";g3wGlow(c,this.cx,this.cy,this.tw*.55,"255,230,170",.12*b);c.restore();g3wLamp(c,this.cx,this.cy-this.th*.95,u,1.8,"#1f5a3c");
    // smoke rising and curling
    for(const s of this.sm){const k=(s.k+t*.025)%1,x=this.cx+this.tw*.3+(s.o*12+Math.sin(k*5+s.o)*30*k)*u,y=this.cy-k*h*.6,r=(10+k*60)*u*s.s;g3wGlow(c,x,y,r,"200,200,210",(1-k)*.12*Math.min(1,k*6))}
  }};

// ----- 루도: 거실의 오후. 창으로 드는 햇살, 탁자 위 말판, 찻잔 김이 천천히 오름 -----
SCENES.g3room={
  init(w,h){const u=this.u=uOf(h),R=stRand(44),nar=w<700;this.bx=w*.5;this.by=h*.66;this.bs=(nar?.46:.3)*w;
    this.dust=many(Math.round(30*area(w,h)),()=>({x:rr(0,1),y:rr(0,1),v:rr(.01,.03),s:rr(.8,1.8),ph:rr(0,6)}));
    this.L=stLayer(w,h,c=>{
      c.fillStyle="#f0dcc0";c.fillRect(0,0,w,h*.55);
      // wallpaper stripes and a window
      for(let x=0;x<w;x+=34*u){c.fillStyle="rgba(200,150,110,.12)";c.fillRect(x,0,12*u,h*.55)}
      const wx=w*.08,wy=h*.08,ww=w*.3,wh=h*.34;c.fillStyle="#bfe6ff";c.fillRect(wx,wy,ww,wh);c.fillStyle="#d8f0ff";c.fillRect(wx,wy+wh*.6,ww,wh*.4);c.fillStyle="#9bd36a";c.fillRect(wx,wy+wh*.78,ww,wh*.22);
      c.strokeStyle="#fffaf0";c.lineWidth=8*u;c.strokeRect(wx,wy,ww,wh);c.lineWidth=4*u;c.beginPath();c.moveTo(wx+ww/2,wy);c.lineTo(wx+ww/2,wy+wh);c.stroke();
      // floor
      let g=c.createLinearGradient(0,h*.55,0,h);g.addColorStop(0,"#8a5a3a");g.addColorStop(1,"#5a3b28");c.fillStyle=g;c.fillRect(0,h*.55,w,h*.45);
      for(let y=h*.55;y<h;y+=22*u){c.fillStyle="rgba(0,0,0,.12)";c.fillRect(0,y,w,1.2*u)}
      // round rug and low table
      c.fillStyle="#3f6a66";c.beginPath();c.ellipse(this.bx,this.by+20*u,this.bs*.95,this.bs*.32,0,0,7);c.fill();c.strokeStyle="#f0d9ae";c.lineWidth=4*u;c.beginPath();c.ellipse(this.bx,this.by+20*u,this.bs*.85,this.bs*.27,0,0,7);c.stroke();
      // the board, seen at a slant: four colour corners and the cross
      const s=this.bs*.62,bx=this.bx,by=this.by;c.save();c.translate(bx,by);c.scale(1,.42);c.rotate(.2);
      c.fillStyle="#6b4226";c.fillRect(-s/2-8*u,-s/2-8*u,s+16*u,s+16*u);c.fillStyle="#fffaf0";c.fillRect(-s/2,-s/2,s,s);
      const COL=["#e8604c","#f0b429","#2fa58e","#6a6fd8"];[[-1,1],[-1,-1],[1,-1],[1,1]].forEach((q,i)=>{c.fillStyle=COL[i];c.beginPath();c.arc(q[0]*s*.3,q[1]*s*.3,s*.16,0,7);c.fill()});
      c.fillStyle="rgba(176,138,90,.5)";c.fillRect(-s*.09,-s/2,s*.18,s);c.fillRect(-s/2,-s*.09,s,s*.18);c.restore();
      // a few tokens standing on it
      [[-.2,-.05,0],[.15,.02,2],[.02,.1,3]].forEach(p=>{const x=bx+p[0]*s,y=by+p[1]*s,col=["#e8604c","#f0b429","#2fa58e","#6a6fd8"][p[2]];c.fillStyle="rgba(0,0,0,.25)";c.beginPath();c.ellipse(x,y+2*u,8*u,3*u,0,0,7);c.fill();c.fillStyle=col;c.beginPath();c.moveTo(x-7*u,y);c.lineTo(x-3*u,y-16*u);c.lineTo(x+3*u,y-16*u);c.lineTo(x+7*u,y);c.fill();c.beginPath();c.arc(x,y-19*u,5*u,0,7);c.fill()});
      // tea cup
      this.tx=bx+s*.75;this.ty=by-4*u;c.fillStyle="#f2ead9";c.beginPath();c.ellipse(this.tx,this.ty,16*u,6*u,0,0,7);c.fill();c.fillRect(this.tx-14*u,this.ty-18*u,28*u,18*u);c.fillStyle="#8a4b22";c.beginPath();c.ellipse(this.tx,this.ty-18*u,14*u,4*u,0,0,7);c.fill();
    });},
  draw(c,t,dt,w,h){const u=this.u;c.drawImage(this.L,0,0,w,h);
    // sunbeam from the window and slow dust in it
    c.save();c.globalCompositeOperation="lighter";c.fillStyle=`rgba(255,236,190,${.07+.02*Math.sin(t*.3)})`;c.beginPath();c.moveTo(w*.08,h*.08);c.lineTo(w*.38,h*.08);c.lineTo(w*.78,h*.95);c.lineTo(w*.38,h*.95);c.fill();
    c.fillStyle="rgba(255,245,215,.6)";for(const d of this.dust){d.y-=d.v*dt;if(d.y<0)d.y+=1;const k=d.y,x=w*(.08+.3*d.x+.4*(1-k)),y=h*(.08+.87*(1-k))+Math.sin(t*.5+d.ph)*6*u;c.beginPath();c.arc(x,y,d.s*u,0,7);c.fill()}c.restore();
    // steam over the tea
    for(let i=0;i<3;i++){const k=((t*.18+i/3)%1);c.strokeStyle=`rgba(255,255,255,${(1-k)*.35})`;c.lineWidth=2*u;c.beginPath();for(let j=0;j<=8;j++){const f=j/8,y=this.ty-22*u-k*40*u-f*20*u,x=this.tx+(i-1)*6*u+Math.sin(f*5+t*1.2+i)*4*u;j?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()}
  }};

// ----- 이름 등록 -----
Object.assign(SITE_TH,{g3pub:{n:"선술집의 밤",scene:"g3pub",bgm:"autumn"},g3alley:{n:"달밤 볼링장",scene:"g3alley",bgm:"bossa"},g3hill:{n:"바람 언덕",scene:"g3hill",bgm:"spring"},g3pool:{n:"늦은 당구장",scene:"g3pool",bgm:"jazz"},g3room:{n:"거실의 오후",scene:"g3room",bgm:"sakura"}});
for(const k of["g3bull","g3180","g3turkey","g3perfect","g3birdie","g3ace","g3cue","g3break","g3chase","g3king"])TITLE_ST.add(k);
for(const k of["g3rings","g3lane","g3breeze","g3chalk","g3petal"])NICK_FX.add(k);
/* ---------- /새 3D 게임 보상 ---------- */
/* 라운지에 로그인하면 새 3D 게임 업적으로 받을 꾸미기를 한 번 챙겨요(g3_claim_items, 서버 함수가 없으면 조용히 넘어감) */
const G3W={uid:null,busy:false};
async function g3wClaim(){
  if(!ACC.sb||!ACC.uid||G3W.busy)return;G3W.busy=true;
  try{const r=await ACC.sb.rpc("g3_claim_items");const got=r&&!r.error&&Array.isArray(r.data)?r.data:[];
    if(got.length){for(const g of got){if(typeof SHOP!=="undefined"&&SHOP.owned)SHOP.owned.add(g.id)}
      toast(`🎯 새 게임 업적 보상을 받았어요: ${got.map(g=>g.name).join(", ")}`);try{if(!$("shop").hidden)loadShop()}catch(e){}}
  }catch(e){}finally{G3W.busy=false}
}
setInterval(()=>{if(ACC.uid&&G3W.uid!==ACC.uid){G3W.uid=ACC.uid;setTimeout(g3wClaim,5000)}if(!ACC.uid)G3W.uid=null},1500);
/*G3W-JS-END*/
/*UIK-JS-BEGIN*/
// 테마별 UI 한 벌의 제목 글꼴: 그 테마를 쓸 때만 받아 온다 (skins/uikit_gen.py 가 만든 블록)
const UIK_FONT={"lavender": "Gowun+Dodum", "mint": "Jua", "coral": "Bagel+Fat+One", "midnight": "Orbit", "mocha": "Gowun+Batang", "spring": "Gaegu", "summer": "Jua", "autumn": "Song+Myung", "winter": "Hi+Melody", "halloween": "Kirang+Haerang", "ocean": "Do+Hyeon", "cave": "Gugi", "deep": "Sunflower:wght@500", "sakura": "Yeon+Sung", "resort": "Bagel+Fat+One", "steam": "Stylish", "starobs": "Orbit", "nova": "Gugi", "noir": "Black+And+White+Picture", "galleon": "Song+Myung", "pirate": "Black+And+White+Picture", "blackhole": "Orbit", "bigbang": "Gugi"};
function uikFont(k){const f=UIK_FONT[k];if(!f||document.getElementById("uikf-"+k))return;try{const l=document.createElement("link");l.id="uikf-"+k;l.rel="stylesheet";l.href="https://fonts.googleapis.com/css2?family="+f+"&display=swap";document.head.appendChild(l)}catch(e){}}
/*UIK-JS-END*/
function applySiteTheme(key){
  const th=SITE_TH[key]||null;ST.key=th?key:"";
  const root=document.documentElement;root.dataset.site=ST.key;
  for(const v of ["bg","bg2","accent","accent2","brass","brass2","felt","felt2"])root.style.removeProperty("--"+v);
  if(th&&th.col){const dark=root.dataset.theme==="dark"||(root.dataset.theme!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);const c=th.col[dark?"d":"l"];for(const k in c)root.style.setProperty("--"+k,c[k])}
  if(th&&th.scene){
    if(!ST.cv){ST.cv=document.createElement("canvas");ST.cv.id="siteBg";ST.cv.setAttribute("aria-hidden","true");document.body.prepend(ST.cv);ST.ctx=ST.cv.getContext("2d")}
    ST.scene=Object.create(SCENES[th.scene]);ST.t=0;stSize();ST.scene.draw(ST.ctx,0,.016,ST.w,ST.h);stKick();
  }else{ST.scene=null;if(ST.cv){ST.cv.remove();ST.cv=null}}
  root.classList.toggle("scenic",!!(th&&th.scene));
  uikFont(ST.key);
  store.set("yd-site",ST.key);
  if(typeof bgmRefresh==="function")bgmRefresh();
}
// the color themes follow the light/dark switch
new MutationObserver(()=>{if(ST.key&&SITE_TH[ST.key].col)applySiteTheme(ST.key)}).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
try{matchMedia("(prefers-color-scheme: dark)").addEventListener("change",()=>{if(ST.key&&SITE_TH[ST.key].col)applySiteTheme(ST.key)})}catch(e){}
/* ---------- BGM ----------
   Every tune is played live by the browser (WebAudio): a small sequencer with a few synth voices, and
   each track is a chord loop plus rules for bass, comping, drums and a wandering melody. Nothing is
   recorded or sampled, so there is nothing to license. It has its own volume (apart from effects), stops
   while the tab is hidden, and only starts after the first tap (browsers require that). */
const BG={vol:(()=>{const v=store.get("yd-bgmvol"),n=v===null?70:+v;return Math.min(100,Math.max(0,isFinite(n)?n:70))/100})(),on:store.get("yd-bgm")==="on",pick:store.get("yd-bgmpick")||"auto",key:"",tr:null,timer:0,next:0,step:0,out:null,dly:null,seed:1,mel:60,owned:new Set()};
const BG_TR={
  jazz:{n:"라운지 재즈",bpm:116,sw:.64,spb:8,ch:[[50,"m7"],[55,"7"],[48,"M7"],[57,"7"],[50,"m7"],[55,"7"],[52,"m7"],[57,"7"]],style:"swing",lead:"vibe",scale:[0,2,4,5,7,9,11],root:48},
  casino:{n:"카지노 스윙",bpm:138,sw:.66,spb:8,ch:[[48,"m6"],[48,"m6"],[53,"m7"],[55,"7"],[48,"m6"],[56,"M7"],[50,"m7b5"],[55,"7"]],style:"swing",lead:"vibe",busy:1,scale:[0,2,3,5,7,8,10],root:48},
  bossa:{n:"해변의 보사노바",bpm:126,sw:.5,spb:8,ch:[[50,"M7"],[50,"M7"],[52,"m7"],[57,"7"],[54,"m7"],[59,"7"],[52,"m7"],[57,"7"]],style:"bossa",lead:"marimba",scale:[0,2,4,6,7,9,11],root:50},
  spring:{n:"봄날 오르골",bpm:96,sw:.5,spb:8,ch:[[48,"M"],[55,"M"],[57,"m"],[53,"M"]],style:"arp",lead:"bell",scale:[0,2,4,7,9],root:60},
  autumn:{n:"가을 기타",bpm:82,sw:.5,spb:8,ch:[[57,"m"],[53,"M"],[48,"M"],[55,"M"]],style:"pluck",lead:"pluck",scale:[0,2,3,5,7,8,10],root:57},
  winter:{n:"겨울 종소리",bpm:92,sw:.5,spb:8,ch:[[50,"M"],[59,"m"],[55,"M"],[57,"M"]],style:"arp",lead:"bell",sleigh:1,scale:[0,2,4,7,9],root:62},
  spooky:{n:"으스스한 왈츠",bpm:118,sw:.5,spb:6,ch:[[50,"m"],[50,"m"],[55,"m"],[57,"7"],[50,"m"],[58,"M"],[55,"m"],[57,"7"]],style:"waltz",lead:"ther",scale:[0,2,3,5,7,8,11],root:62},
  ocean:{n:"잔잔한 바다",bpm:62,sw:.5,spb:8,ch:[[53,"M7"],[57,"m7"],[50,"m7"],[48,"M7"]],style:"pad",lead:"bell",waves:1,scale:[0,2,4,7,9],root:60},
  cave:{n:"동굴의 울림",bpm:52,sw:.5,spb:8,ch:[[45,"m"],[45,"m"],[41,"M"],[43,"M"]],style:"drone",lead:"pluck",echo:1,scale:[0,3,5,7,10],root:57},
  sakura:{n:"벚꽃 가락",bpm:78,sw:.5,spb:8,ch:[[50,"5"],[50,"5"],[57,"5"],[50,"5"]],style:"koto",lead:"koto",scale:[0,2,4,7,9],root:62},
  starsong:{n:"별의 노래",bpm:72,sw:.5,spb:8,ch:[[57,"m7"],[53,"M7"],[48,"M7"],[55,"M"]],style:"arp",lead:"bell",sleigh:0,scale:[0,2,4,7,9],root:64},
  steam:{n:"태엽 소리",bpm:60,sw:.5,spb:8,ch:[[50,"m"],[58,"M"],[53,"M"],[57,"7"]],style:"clock",lead:"bell",scale:[0,2,3,5,7,8,10],root:62}};
const CHT={M:[0,4,7],m:[0,3,7],"7":[0,4,7,10],M7:[0,4,7,11],m7:[0,3,7,10],m6:[0,3,7,9],m7b5:[0,3,6,10],"5":[0,7,12]};
const mtof=m=>440*Math.pow(2,(m-69)/12);
function bgRand(){BG.seed=(BG.seed*1664525+1013904223)>>>0;return BG.seed/4294967296}
function bgTone(t,m,dur,type,vol,o){
  const c=S.ctx,os=c.createOscillator(),g=c.createGain();o=o||{};
  os.type=type;os.frequency.setValueAtTime(mtof(m),t);if(o.bend)os.frequency.exponentialRampToValueAtTime(mtof(m+o.bend),t+dur);
  if(o.vib){const l=c.createOscillator(),lg=c.createGain();l.frequency.value=5.5;lg.gain.value=mtof(m)*.012;l.connect(lg);lg.connect(os.frequency);l.start(t);l.stop(t+dur+.1)}
  const a=o.a||.005;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+a);
  if(o.hold)g.gain.setValueAtTime(vol,t+dur-.05),g.gain.exponentialRampToValueAtTime(.0001,t+dur);else g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  let n=os;if(o.lp){const f=c.createBiquadFilter();f.type="lowpass";f.frequency.value=o.lp;os.connect(f);n=f}
  n.connect(g);g.connect(o.dry?BG.out:BG.send||BG.out);if(!o.dry&&BG.send)g.connect(BG.out);
  os.start(t);os.stop(t+dur+.05);
}
function bgNoise(t,dur,vol,hp,lp){
  const c=S.ctx;if(!BG.nb){BG.nb=c.createBuffer(1,c.sampleRate,c.sampleRate);const d=BG.nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  const s=c.createBufferSource();s.buffer=BG.nb;s.loop=true;const g=c.createGain();let n=s;
  if(hp){const f=c.createBiquadFilter();f.type="highpass";f.frequency.value=hp;n.connect(f);n=f}
  if(lp){const f=c.createBiquadFilter();f.type="lowpass";f.frequency.value=lp;n.connect(f);n=f}
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+Math.min(.01,dur*.3)+(dur>1?dur*.4:0));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  n.connect(g);g.connect(BG.out);s.start(t,bgRand()*.5);s.stop(t+dur+.05);
}
// voices
const BGV={
  vibe:(t,m,d,v)=>{bgTone(t,m,d*1.6,"sine",v);bgTone(t,m+12,d*.5,"sine",v*.25)},
  marimba:(t,m,d,v)=>{bgTone(t,m,.28,"sine",v*1.1);bgTone(t,m+24,.07,"sine",v*.35)},
  bell:(t,m,d,v)=>{bgTone(t,m,1.2,"sine",v);bgTone(t,m+19,.5,"sine",v*.22);bgTone(t,m+12,.9,"triangle",v*.18)},
  pluck:(t,m,d,v)=>{bgTone(t,m,.7,"triangle",v*1.1,{lp:2200});bgTone(t,m+12,.18,"sawtooth",v*.12,{lp:3000})},
  koto:(t,m,d,v)=>{bgTone(t,m+.4,.9,"triangle",v*1.2,{bend:-.4,lp:2600});bgTone(t,m+12,.12,"square",v*.1,{lp:4000})},
  ther:(t,m,d,v)=>{bgTone(t,m,d*1.8,"sine",v*.9,{vib:1,a:.08,hold:1})},
  rhodes:(t,m,d,v)=>{bgTone(t,m,d,"sine",v);bgTone(t,m,d*.6,"triangle",v*.35,{lp:1800})},
  bass:(t,m,d,v)=>{bgTone(t,m,d,"triangle",v*1.5,{lp:500,dry:1});bgTone(t,m,d*.4,"sine",v*.8,{dry:1})},
  pad:(t,m,d,v)=>{bgTone(t,m-.07,d,"sawtooth",v*.5,{lp:700,a:d*.3,hold:1});bgTone(t,m+.07,d,"sawtooth",v*.5,{lp:700,a:d*.3,hold:1})}};
// one step of the current track
function bgStep(tr,i,t,sd){
  const spb=tr.spb,bar=Math.floor(i/spb),b=i%spb,[root,q]=tr.ch[bar%tr.ch.length],tones=CHT[q].map(x=>root+x),nx=tr.ch[(bar+1)%tr.ch.length][0];
  const lead=BGV[tr.lead],beat=sd*2;
  if(b===0&&bar%tr.ch.length===0)BG.seed=7919+bar;   // phrases repeat with small changes
  if(tr.style==="swing"){
    if(b%2===0){const k=b/2,walk=[tones[0],tones[1],tones[2],k===3?nx-1:tones[tones.length-1]-12+12][k]||tones[0];BGV.bass(t,walk-12,beat*.9,.11);
      bgNoise(t,.09,.035,6000);if(k===1||k===3)bgNoise(t,.05,.05,8000)}
    else if(b===3||b===7)bgNoise(t,.06,.022,6000);
    if((b===3||b===6||(tr.busy&&b===1))&&bgRand()<.7)for(const m of tones.slice(1))BGV.rhodes(t,m+12,beat*.8,.035);
    if(bgRand()<(tr.busy?.55:.38))bgMel(tr,lead,t,beat*.9,tones,.06);
  }else if(tr.style==="bossa"){
    if(b===0||b===3)BGV.bass(t,root-12,beat*.7,.1);if(b===4||b===7)BGV.bass(t,root-5,beat*.7,.09);
    if([0,3,6].includes(b)||(bar%2&&[2,5].includes(b)))for(const m of tones.slice(1))BGV.pluck(t,m+12,beat,.028);
    bgNoise(t,.04,b%2?.018:.03,7000);if(b===2||b===6)bgNoise(t,.03,.03,2500,5000);
    if(bgRand()<.42)bgMel(tr,lead,t,beat,tones,.065);
  }else if(tr.style==="arp"){
    const seq=[0,1,2,1,3,2,1,2],m=(tones[seq[b]%tones.length]||tones[0])+12+(seq[b]>=tones.length?12:0);lead(t,m+12,beat,.05);
    if(b===0){BGV.bass(t,root-12,beat*3.5,.06);BGV.pad(t,root+12,sd*spb,.02)}
    if(tr.sleigh&&b%2===0)bgNoise(t,.05,.02,9000);
    if(b===4&&bgRand()<.5)bgMel(tr,lead,t,beat*2,tones,.05,12);
  }else if(tr.style==="pluck"){
    const seq=[0,2,1,2,0,2,1,2],m=tones[seq[b]%tones.length]+(b%4===3?12:0);BGV.pluck(t,m,beat*1.5,.06);
    if(b===0)BGV.bass(t,root-12,beat*3.6,.07);
    if((b===2||b===6)&&bgRand()<.45)bgMel(tr,BGV.bell,t,beat*2,tones,.035,12);
  }else if(tr.style==="waltz"){
    if(b===0)BGV.bass(t,root-12,beat*.9,.11);
    if(b===2||b===4)for(const m of tones)bgTone(t,m,beat*.5,"square",.014,{lp:900});
    if(b%2===0&&bgRand()<.6)bgMel(tr,lead,t,beat*1.6,tones,.05,12);
  }else if(tr.style==="pad"){
    if(b===0){for(const m of tones)BGV.pad(t,m,sd*spb*1.02,.022);BGV.bass(t,root-12,sd*spb*.9,.05)}
    if(bgRand()<.3)bgMel(tr,lead,t,beat*3,tones,.04,12);
    if(tr.waves&&b===0&&bar%2===0)bgNoise(t,sd*spb*1.8,.05,300,1400);
  }else if(tr.style==="drone"){
    if(b===0){bgTone(t,root-12,sd*spb*1.05,"sine",.07,{a:1,hold:1,dry:1});bgTone(t,root-5,sd*spb*1.05,"sine",.03,{a:1.5,hold:1,dry:1})}
    if(bgRand()<.22)bgMel(tr,lead,t,beat*2,tones,.06,0);
    if(bgRand()<.1)bgTone(t,84+Math.floor(bgRand()*12),.12,"sine",.05,{bend:-5});   // a drip
  }else if(tr.style==="koto"){
    if(b===0)bgTone(t,root-12,sd*spb,"sine",.05,{a:.3,hold:1,dry:1});
    const pat=[1,0,1,1,0,1,0,1][b];if(pat&&bgRand()<.8)bgMel(tr,lead,t,beat*1.5,tones,.07,0);
    if(b===6&&bgRand()<.3){lead(t+sd*.33,BG.mel+2,beat,.04);lead(t+sd*.66,BG.mel,beat,.045)}
  }else if(tr.style==="clock"){
    // a clock: tick on the second, tock between; gears catching now and then; a low hum of the works; a music box over it
    if(b%2===0){bgNoise(t,.02,.1,3500,9000);bgTone(t,98,.03,"square",.03,{dry:1})}else{bgNoise(t,.022,.06,1800,5000);bgTone(t,91,.03,"square",.02,{dry:1})}
    if((b===3||b===7)&&bgRand()<.6)for(let k=0;k<6;k++)bgNoise(t+.06+k*.045,.012,.032,5000);
    if(b===5&&bgRand()<.3){bgNoise(t,1.5,.03,2600,9000);bgNoise(t+.05,.5,.02,6000)}   // a valve lets off steam now and then
    if(b===0){bgTone(t,root-24,sd*spb*1.02,"sawtooth",.028,{lp:180,a:.6,hold:1,dry:1});bgNoise(t,sd*spb,.011,200,700);if(bar%8===0)bgTone(t,root+12,2.6,"sine",.055)}
    if(b%4===0)BGV.pluck(t,tones[(b/4+bar)%tones.length],beat*2,.03);
    if(bgRand()<.45)bgMel(tr,lead,t,beat*2,tones,.045,12);
  }else if(typeof RW_BG!=="undefined"&&RW_BG[tr.style])RW_BG[tr.style](tr,{spb,bar,b,root,tones,nx,beat,t,sd});   // tracks added by rw-src/snd.js
}
// the melody wanders by steps along the track's scale, pulled back toward the middle and the chord
function bgMel(tr,voice,t,d,tones,v,up){
  const sc=tr.scale,base=tr.root+(up||12);let deg=BG.deg==null?sc.length:BG.deg;
  deg+=[-2,-1,-1,1,1,2,0][Math.floor(bgRand()*7)];if(deg<0)deg+=2;if(deg>sc.length*2)deg-=3;BG.deg=deg;
  let m=base+12*Math.floor(deg/sc.length)+sc[((deg%sc.length)+sc.length)%sc.length];
  if(bgRand()<.4){const pc=tones.map(x=>x%12);let best=m,bd=99;for(let k=-3;k<=3;k++)if(pc.includes(((m+k)%12+12)%12)&&Math.abs(k)<bd){bd=Math.abs(k);best=m+k}m=best}
  BG.mel=m;voice(t,m,d,v);
}
function bgTick(){
  const c=S.ctx;if(!c||!BG.tr)return;const tr=BG.tr,sd=60/tr.bpm/2;
  if(BG.next<c.currentTime)BG.next=c.currentTime+.05;
  while(BG.next<c.currentTime+.35){
    try{bgStep(tr,BG.step,BG.next,sd)}catch(e){}
    const odd=BG.step%2;BG.next+=tr.sw===.5?sd:(odd?2*sd*(1-tr.sw):2*sd*tr.sw);BG.step++;
  }
}
function bgStop(){clearInterval(BG.timer);BG.timer=0;if(BG.out&&S.ctx){try{BG.out.gain.cancelScheduledValues(S.ctx.currentTime);BG.out.gain.setTargetAtTime(.0001,S.ctx.currentTime,.15)}catch(e){}}}
function bgStart(key){
  const tr=BG_TR[key];if(!tr||!S.ctx||S.ctx.state!=="running")return;
  if(!BG.out){const c=S.ctx;BG.out=c.createGain();BG.out.gain.value=.0001;BG.bus=c.createGain();BG.bus.gain.value=BG.vol;BG.bus.connect(c.destination);BG.out.connect(BG.bus);
    BG.send=c.createGain();BG.send.gain.value=.35;const d=c.createDelay(1);d.delayTime.value=.33;const fb=c.createGain();fb.gain.value=.38;const lp=c.createBiquadFilter();lp.type="lowpass";lp.frequency.value=2200;
    BG.send.connect(d);d.connect(lp);lp.connect(fb);fb.connect(d);lp.connect(BG.out);BG.fb=fb}
  BG.fb.gain.value=tr.echo?.6:.32;
  BG.key=key;BG.tr=tr;BG.step=0;BG.deg=null;BG.next=S.ctx.currentTime+.12;
  BG.out.gain.cancelScheduledValues(S.ctx.currentTime);BG.out.gain.setTargetAtTime(.9,S.ctx.currentTime,.4);
  clearInterval(BG.timer);BG.timer=setInterval(bgTick,110);bgTick();
}
/*RW-SND-BEGIN*/
/* ---------- 달성 보상 테마의 배경 음악 4곡 (rw-src/snd.js, 붙이기: python rw-src/paste.py) ----------
   다른 곡처럼 브라우저가 그 자리에서 연주한다(녹음·샘플 없음). 가락은 전부 여기서 새로 지은 것.
   효과음(파도, 갈매기, 선종, 비, 천둥, 울림, 터지는 소리)은 곡 안에 섞여 나온다.
   bgStep 이 모르는 style 을 만나면 RW_BG[style] 을 부른다. x = {spb,bar,b,root,tones,nx,beat,t,sd}. */
Object.assign(BGV,{
  // a fiddle-like voice for the shanty: a filtered saw with a little vibrato
  fiddle:(t,m,d,v)=>{bgTone(t,m,d*1.1,"sawtooth",v*.55,{lp:2400,vib:1,a:.03,hold:1});bgTone(t,m+12,d*.5,"triangle",v*.12)},
  // an organ for the black hole: stacked sines that swell slowly
  organ:(t,m,d,v)=>{bgTone(t,m,d,"sine",v,{a:d*.35,hold:1});bgTone(t,m+12,d,"sine",v*.4,{a:d*.45,hold:1});bgTone(t,m+19,d,"sine",v*.16,{a:d*.5,hold:1})}});
Object.assign(BG_TR,{
  voyage:{n:"순풍의 뱃노래",bpm:108,sw:.5,spb:6,ch:[[50,"m"],[48,"M"],[50,"m"],[57,"m"],[53,"M"],[48,"M"],[50,"m"],[50,"m"]],style:"shanty",lead:"fiddle",scale:[0,2,3,5,7,9,10],root:62},
  blackflag:{n:"검은 깃발",bpm:96,sw:.5,spb:6,ch:[[45,"m"],[45,"m"],[41,"M"],[43,"M"],[45,"m"],[50,"m"],[52,"7"],[45,"m"]],style:"storm",lead:"ther",scale:[0,2,3,5,7,8,11],root:57},
  horizon:{n:"사건의 지평선",bpm:50,sw:.5,spb:8,ch:[[45,"m"],[41,"M"],[48,"M"],[43,"M"]],style:"void",lead:"bell",echo:1,scale:[0,3,5,7,10],root:57},
  genesis:{n:"빅뱅",bpm:124,sw:.5,spb:8,ch:[[48,"M7"],[55,"M"],[57,"m7"],[53,"M7"]],style:"burst",lead:"bell",scale:[0,2,4,7,9],root:60}});
const RW_BG={
  // 대항해 범선: 6박 뱃노래. 낮은 음이 쿵-짝, 손풍금 같은 화음, 바이올린 가락. 파도, 갈매기, 여덟 마디마다 선종.
  shanty(tr,x){const{b,bar,root,tones,beat,t,sd,spb}=x;
    if(b===0)BGV.bass(t,root-12,beat*1.3,.1);if(b===3)BGV.bass(t,root-5,beat*1.1,.085);
    if(b===2||b===5||(bar%2&&b===4))for(const m of tones)bgTone(t,m+12,beat*.42,"square",.011,{lp:1500});
    if(b===0||b===3)bgNoise(t,.05,.03,1500,5000);if(b===2||b===5)bgNoise(t,.03,.016,6000);
    if(bgRand()<(b%3===0?.75:.5))bgMel(tr,BGV.fiddle,t,beat*(b%3===0?1.4:.8),tones,.05,12);
    if(b===0&&bar%2===0)bgNoise(t,sd*spb*1.9,.04,300,1300);                                       // a wave
    if(b===0&&bar%8===0){bgTone(t,86,1.6,"sine",.04);bgTone(t+.42,86,1.8,"sine",.035)}           // the ship's bell: ding-ding
    if(b===4&&bgRand()<.07){bgTone(t,91,.16,"sine",.022,{bend:-4});bgTone(t+.2,90,.2,"sine",.02,{bend:-5})}   // a gull
    if(b===1&&bgRand()<.06)bgTone(t,38,.5,"sawtooth",.02,{bend:3,lp:400,dry:1});                 // the hull creaks
  },
  // 검은 해적선: 무거운 북, 낮은 현의 되풀이, 으스스한 가락. 비는 계속 오고, 가끔 천둥이 길게 구른다.
  storm(tr,x){const{b,bar,root,tones,beat,t,sd,spb}=x;
    if(b===0){bgTone(t,36,.5,"sine",.16,{bend:-12,dry:1});bgNoise(t,.22,.07,40,220)}             // the big drum
    if(b===3||(bar%4===3&&b===5)){bgTone(t,41,.3,"sine",.09,{bend:-9,dry:1});bgNoise(t,.12,.04,60,300)}
    bgTone(t,(b%2?tones[0]+7:tones[0])-12,beat*.42,"sawtooth",.03,{lp:620,dry:1});               // low strings, short strokes
    if(b===0)for(const m of tones)bgTone(t,m,sd*spb*.98,"sawtooth",.009,{lp:520,a:.5,hold:1});
    if((b===0||b===3)&&bgRand()<.55)bgMel(tr,BGV.ther,t,beat*1.6,tones,.04,12);
    if(b===0){bgNoise(t,sd*spb*1.05,.016,4500);if(bar%2===0)bgNoise(t,sd*spb*1.9,.045,250,1100)}  // rain, and a heavy sea
    if(b===0&&bar%2===1&&bgRand()<.34){bgNoise(t,.12,.08,1800,7000);bgNoise(t+.05,3.4,.11,30,170);bgTone(t+.1,30,2.6,"sine",.09,{bend:-7,a:.2,dry:1})}   // thunder: a crack, then a long roll
  },
  // 블랙홀: 느리게 부푸는 오르간, 아주 낮은 울림, 멀리서 드문드문 울리는 종. 가끔 소리가 아래로 끌려 내려간다.
  void(tr,x){const{b,bar,root,tones,beat,t,sd,spb}=x;
    if(b===0){for(const m of tones)BGV.organ(t,m,sd*spb*1.04,.014);
      bgTone(t,root-24,sd*spb*1.05,"sine",.055,{a:1.2,hold:1,dry:1});bgTone(t,root-12+.12,sd*spb*1.05,"sine",.03,{a:1.6,hold:1,dry:1});
      bgNoise(t,sd*spb*1.05,.009,120,480)}
    if(b===0||b===5){bgTone(t,33,.34,"sine",.08,{bend:-10,dry:1})}                                // a slow, deep pulse
    if(b%2===0&&bgRand()<.3)bgMel(tr,BGV.bell,t,beat*3,tones,.036,12);
    if(b===4&&bar%4===2)bgTone(t,root+24,sd*spb*.9,"sine",.02,{bend:-17,a:.4});                   // light bending as it falls in
    if(b===2&&bgRand()<.1)bgTone(t,96+Math.floor(bgRand()*7),.5,"sine",.018,{bend:-2});
  },
  // 빅뱅: 위로 퍼져 올라가는 밝은 가락, 넓은 화음, 가벼운 박. 네 마디마다 차오르다가 한 번 터진다.
  burst(tr,x){const{b,bar,root,tones,beat,t,sd,spb}=x;
    const up=[0,1,2,3,1,2,3,4][b],m=tones[up%tones.length]+12*Math.floor(up/tones.length)+12;
    BGV.marimba(t,m+12,beat,.05);if(b%2===1)BGV.marimba(t+sd*.5,m+19,beat,.026);
    if(b===0){BGV.bass(t,root-12,beat*1.8,.085);for(const q of tones)BGV.pad(t,q+12,sd*spb*1.02,.016)}
    if(b===4)BGV.bass(t,root-5,beat*1.2,.06);
    if(b===0||b===4)bgTone(t,43,.2,"sine",.09,{bend:-14,dry:1});if(b===2||b===6)bgNoise(t,.04,.022,7000);
    if((b===2||b===6)&&bgRand()<.5)bgMel(tr,BGV.bell,t,beat*2,tones,.042,12);
    if(b===0&&bar%4===3)bgNoise(t,sd*spb*.98,.035,2500,9000);                                     // the swell before
    if(b===0&&bar%4===0){bgTone(t,48,1.1,"sine",.12,{bend:-24,dry:1});bgNoise(t,.5,.05,300,6000);for(const k of[0,7,12,16,19,24])BGV.bell(t+k*.012,root+24+k,1.2,.022)}   // the bang
  }};
/* ---------- /달성 보상 음악 ---------- */
/*RW-SND-END*/
// which track should be playing now: in a room the one its 방장 chose (for everyone), otherwise my own choice
function bgRoom(){return typeof mode!=="undefined"&&mode==="online"&&typeof G!=="undefined"&&G?G:null}
function bgWant(){
  const g=bgRoom();if(g&&typeof g.bgm==="string"&&BG_TR[g.bgm])return g.bgm;
  if(BG.pick!=="auto"&&BG_TR[BG.pick])return BG.pick;
  const th=typeof SITE_TH!=="undefined"&&typeof ST!=="undefined"&&SITE_TH[ST.key];return th&&th.bgm&&BG_TR[th.bgm]?th.bgm:"jazz";
}
function bgmRefresh(){
  const b=$("bgmBtn");if(b){b.setAttribute("aria-pressed",BG.on?"true":"false");b.title=BG.on?`배경 음악 켜짐 · ${BG_TR[bgWant()].n}`:"배경 음악 꺼짐";b.classList.toggle("off",!BG.on)}
  bgmPopPaint();
  const can=BG.on&&S.on&&S.ctx&&S.ctx.state==="running"&&!document.hidden,want=bgWant();
  if(!can){if(BG.timer)bgStop();return}
  if(!BG.timer||BG.key!==want)bgStart(want);
}
function bgmToggle(){BG.on=!BG.on;store.set("yd-bgm",BG.on?"on":"off");if(BG.on)unlock();bgmRefresh();toast(BG.on?`♪ ${BG_TR[bgWant()].n}`:"배경 음악을 껐어요.")}
function bgmPick(k){BG.pick=k&&BG_TR[k]?k:"auto";store.set("yd-bgmpick",BG.pick);bgmRefresh()}
// the music has its own volume (each person's own; the sound slider is for effects and voices)
function bgmVol(v){BG.vol=Math.min(1,Math.max(0,v));store.set("yd-bgmvol",String(Math.round(BG.vol*100)));if(BG.bus&&S.ctx)try{BG.bus.gain.setTargetAtTime(BG.vol,S.ctx.currentTime,.03)}catch(e){}}
// the tracks I may choose from: the free one and those I bought
async function bgmLoadOwned(){
  if(typeof ACC==="undefined"||!ACC.sb||!ACC.uid){BG.owned=new Set();BG.ownedFor="";return}
  if(BG.ownedFor===ACC.uid&&Date.now()-(BG.ownedAt||0)<60000)return;
  try{const {data,error}=await ACC.sb.from("owned").select("item_id");if(error)return;
    BG.owned=new Set((data||[]).map(r=>String(r.item_id)).filter(x=>/^bg_/.test(x)).map(x=>x.slice(3)).filter(k=>BG_TR[k]));BG.ownedFor=ACC.uid;BG.ownedAt=Date.now()}catch(e){}
}
function bgmList(){return[""].concat(Object.keys(BG_TR).filter(k=>k==="jazz"||BG.owned.has(k)))}
// ◀ ▶ : in a room only its 방장 changes the track (for everyone); outside a room it is my own track
function bgmStep(d){
  const g=bgRoom(),list=bgmList();
  if(g){
    if(!isOwner()){toast("방에서는 방장만 곡을 바꿀 수 있어요.");return}
    const cur=typeof g.bgm==="string"&&BG_TR[g.bgm]?g.bgm:"",i=Math.max(0,list.indexOf(cur)),k=list[(i+d+list.length)%list.length];
    const ng=clone(G);ng.bgm=k;commitG(ng);
    toast(k?`♪ 방 BGM: ${BG_TR[k].n}`:"방 BGM을 풀었어요. 각자 고른 곡이 나와요.");
  }else{
    const cur=BG.pick!=="auto"&&BG_TR[BG.pick]?BG.pick:"",i=Math.max(0,list.indexOf(cur)),k=list[(i+d+list.length)%list.length];
    bgmPick(k||"auto");
  }
  if(!BG.on)bgmToggle();else bgmRefresh();
}
function bgmPopPaint(){
  const p=$("bgmPop");if(!p||p.hidden)return;
  const g=bgRoom(),own=!g||isOwner(),roomOn=!!(g&&typeof g.bgm==="string"&&BG_TR[g.bgm]),mineAuto=!g&&(BG.pick==="auto"||!BG_TR[BG.pick]);
  $("bgmOn").textContent=BG.on?"♪ 켜짐":"꺼짐";$("bgmOn").setAttribute("aria-pressed",BG.on?"true":"false");$("bgmOn").classList.toggle("ghost",!BG.on);
  $("bgmName").textContent=BG_TR[bgWant()].n+(g&&!roomOn?" (각자 설정)":mineAuto?" (테마에 맞춤)":"");
  $("bgmPrev").disabled=$("bgmNext").disabled=!own;
  $("bgmNote").textContent=g?(own?"방장이 고른 곡이 방의 모두에게 나와요. 내가 가진 곡 중에서 고를 수 있어요.":roomOn?"이 방의 곡은 방장이 골랐어요. 음량은 각자 조절해요.":"방장이 곡을 정하지 않아서 각자 고른 곡이 나와요."):"내가 가진 곡 중에서 골라요. 상점에서 곡을 더 살 수 있어요.";
  const bv=$("bgmVolR"),sv=$("sfxVolR");if(document.activeElement!==bv){bv.value=Math.round(BG.vol*100);bv.style.setProperty("--p",bv.value+"%")}
  if(document.activeElement!==sv){sv.value=Math.round(S.vol*100);sv.style.setProperty("--p",sv.value+"%")}
}
function bgmPopOpen(){
  let p=$("bgmPop");
  if(!p){
    p=document.createElement("div");p.id="bgmPop";p.className="bgmpop";p.hidden=true;p.setAttribute("role","dialog");p.setAttribute("aria-label","배경 음악");
    p.innerHTML=`<div class="bgmrow"><b>배경 음악</b><button id="bgmOn" class="btn small" type="button"></button></div>
      <div class="bgmrow pick"><button id="bgmPrev" class="btn ghost small" type="button" aria-label="이전 곡">◀</button><span id="bgmName" aria-live="polite"></span><button id="bgmNext" class="btn ghost small" type="button" aria-label="다음 곡">▶</button></div>
      <p id="bgmNote" class="bgmnote"></p>
      <label class="bgmrow"><span>BGM 음량</span><input id="bgmVolR" class="vol" type="range" min="0" max="100" step="5" aria-label="BGM 음량"></label>
      <label class="bgmrow"><span>효과음 음량</span><input id="sfxVolR" class="vol" type="range" min="0" max="100" step="5" aria-label="효과음 음량"></label>`;
    document.body.appendChild(p);
    $("bgmOn").onclick=bgmToggle;$("bgmPrev").onclick=()=>bgmStep(-1);$("bgmNext").onclick=()=>bgmStep(1);
    $("bgmVolR").oninput=e=>{bgmVol(e.target.value/100);e.target.style.setProperty("--p",e.target.value+"%")};
    $("sfxVolR").oninput=e=>{setVol(e.target.value/100);e.target.style.setProperty("--p",e.target.value+"%")};
    document.addEventListener("pointerdown",e=>{if(!p.hidden&&!p.contains(e.target)&&!e.target.closest("#bgmBtn"))p.hidden=true},true);
    document.addEventListener("keydown",e=>{if(e.key==="Escape")p.hidden=true});
    window.addEventListener("resize",()=>{p.hidden=true});
  }
  if(!p.hidden){p.hidden=true;return}
  const r=$("bgmBtn").getBoundingClientRect(),w=Math.min(270,innerWidth-16);
  p.style.width=w+"px";p.style.left=Math.max(8,Math.min(innerWidth-w-8,r.right-w))+"px";p.style.top=(r.bottom+8)+"px";
  p.hidden=false;bgmPopPaint();bgmLoadOwned().then(bgmPopPaint);
}
document.addEventListener("visibilitychange",bgmRefresh);
for(const ev of ["pointerdown","keydown"])document.addEventListener(ev,()=>setTimeout(bgmRefresh,250),true);
setInterval(bgmRefresh,4000);   // follows the sound switch and the theme
(function bgmInit(){
  const bar=document.querySelector(".soundbar");if(!bar)return;
  const b=document.createElement("button");b.id="bgmBtn";b.type="button";b.className="btn ghost small vbtn";b.setAttribute("aria-label","배경 음악");
  b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/></svg>';
  b.onclick=bgmPopOpen;b.setAttribute("aria-haspopup","dialog");bar.insertBefore(b,$("themeBtn")||null);bgmRefresh();
})();

// ----- theme + BGM: shop previews, my saved choice -----
function themePreview(d){const th=SITE_TH[d.k];if(!th)return'<div class="pv"></div>';
  if(th.col){const c=th.col.l,k=th.col.d;return`<div class="pv thpv"><span class="thsw" style="background:linear-gradient(135deg,${c.bg} 0 50%,${k.bg} 50%)"><i style="background:${c.accent}"></i><i style="background:${c.brass}"></i><i style="background:${c.felt}"></i></span><button class="btn ghost small" type="button" data-thtry="${esc(d.k)}">미리보기</button></div>`}
  return`<div class="pv thpv"><canvas class="thcv" data-thcv="${esc(d.k)}" width="240" height="120"></canvas><button class="btn ghost small" type="button" data-thtry="${esc(d.k)}">미리보기</button></div>`}
function bgmPreview(d){const tr=BG_TR[d.k];return`<div class="pv thpv"><span class="bgic" aria-hidden="true">♪</span><button class="btn ghost small" type="button" data-bgtry="${esc(d.k)}">${tr?"들어보기":"준비 중"}</button></div>`}
// theme thumbnails. Drawing a whole scene is heavy for the graphics card, so: only thumbnails that are on screen are drawn, one at a time
// with a pause between; each is drawn once per visit (TH_CACHE) and kept on this device as a small picture (yd-thumb-<key>, per app version),
// so from the second visit on the tab opens with no scene drawing at all.
const TH_CACHE=new Map(),TH_Q=[];let thBusy=false,thIO=null,thScr=null;
function thPaint(cv,img){try{cv.getContext("2d").drawImage(img,0,0,cv.width,cv.height)}catch(e){}}
function thStored(k){try{const j=JSON.parse(store.get("yd-thumb-"+k)||"null");return j&&j.v===APP_VER&&typeof j.d==="string"&&j.d.startsWith("data:image/")?j.d:null}catch(e){return null}}
function themeThumbs(root){
  if(!thIO&&typeof IntersectionObserver==="function")thIO=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){thIO.unobserve(e.target);TH_Q.push(e.target)}thPump()},{rootMargin:"80px"});
  for(const cv of root.querySelectorAll("canvas[data-thcv]")){const k=cv.dataset.thcv,th=SITE_TH[k];if(!th||!th.scene)continue;cv.width=240;cv.height=135;
    const got=TH_CACHE.get(k);if(got){if(got.complete===false)got.addEventListener("load",()=>thPaint(cv,got));else thPaint(cv,got);continue}
    const d=thStored(k);if(d){const im=new Image();im.onload=()=>thPaint(cv,im);im.onerror=()=>{TH_CACHE.delete(k)};im.src=d;TH_CACHE.set(k,im);continue}
    if(thIO)thIO.observe(cv);else TH_Q.push(cv)}
  thPump()}
function thPump(){
  if(thBusy)return;let cv;while((cv=TH_Q.shift())&&!cv.isConnected);if(!cv)return;thBusy=true;
  setTimeout(()=>requestAnimationFrame(()=>{const k=cv.dataset.thcv,d0=ST.dpr;
    try{let img=TH_CACHE.get(k);
      if(!img){if(!thScr){thScr=document.createElement("canvas");thScr.width=480;thScr.height=270}
        const c=thScr.getContext("2d"),sc=Object.create(SCENES[SITE_TH[k].scene]);ST.dpr=1;c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation="source-over";c.clearRect(0,0,480,270);c.save();sc.init(480,270);for(let i=0;i<3;i++)sc.draw(c,2+i*.3,.3,480,270);c.restore();
        img=document.createElement("canvas");img.width=240;img.height=135;img.getContext("2d").drawImage(thScr,0,0,240,135);TH_CACHE.set(k,img);
        try{img.toBlob(b=>{if(!b)return;const fr=new FileReader();fr.onload=()=>{store.set("yd-thumb-"+k,JSON.stringify({v:APP_VER,d:fr.result}))};fr.readAsDataURL(b)},"image/jpeg",.82)}catch(e){}}
      if(img.complete!==false)thPaint(cv,img)}catch(e){}
    ST.dpr=d0;thBusy=false;thPump()}),110)}
let thTryT=0;
function themeTry(k){const mine=store.get("yd-site-mine")||"";clearTimeout(thTryT);applySiteTheme(k);store.set("yd-site",mine);toast("10초 동안 미리 보여 드려요.");$("shop").classList.add("peek");
  thTryT=setTimeout(()=>{$("shop").classList.remove("peek");applySiteTheme(store.get("yd-site-mine")||"")},10000)}
let bgTryT=0;
function bgmTry(k){if(!BG_TR[k])return;unlock();clearTimeout(bgTryT);const was=BG.on,pk=BG.pick;BG.on=true;BG.pick=k;bgmRefresh();toast(`♪ ${BG_TR[k].n} · 12초 들려 드려요`);
  bgTryT=setTimeout(()=>{BG.on=store.get("yd-bgm")==="on";BG.pick=store.get("yd-bgmpick")||"auto";bgmRefresh()},12000)}
function setMyTheme(k){store.set("yd-site-mine",SITE_TH[k]?k:"");applySiteTheme(SITE_TH[k]?k:"")}
// my saved theme and track come with the account
async function siteLoadAcct(){
  if(!ACC.sb||!ACC.uid){setMyTheme("");bgmPick("auto");return}
  try{const {data}=await ACC.sb.from("profiles").select("eq_theme,eq_bgm").eq("id",ACC.uid).single();if(!data)return;
    setMyTheme(data.eq_theme?String(data.eq_theme).replace(/^th_/,""):"");bgmPick(data.eq_bgm?String(data.eq_bgm).replace(/^bg_/,""):"auto")}catch(e){}
}
applySiteTheme(store.get("yd-site-mine")||"");
/* ---------- account level ----------
   Experience is worked out on the server from every recorded game (levels_of / my_level), so nothing is
   stored here. A badge with the level sits beside names; my own page shows the bar to the next level. */
const LVL={me:null,ph:null,busy:false};
const LV_TIERS=[[100,"l8","빅뱅"],[75,"l7","블랙홀"],[50,"l6","초신성"],[40,"l5","다이아"],[30,"l4","플래티넘"],[20,"l3","골드"],[10,"l2","실버"],[1,"l1","브론즈"]];
function lvHTML(lv){if(!(lv>=1))return"";const t=LV_TIERS.find(x=>lv>=x[0]);return`<span class="lvb ${t[1]}" role="img" title="레벨 ${lv} · ${t[2]} 등급" aria-label="레벨 ${lv}">${lv}</span>`}
function lvOfCidHTML(cid){try{return lvHTML(lvOfUid(uidOf(cid)))}catch(e){return""}}
function lvOfUid(uid){if(!isUUID(uid))return 0;winsOf(uid);const c=winsCache.get(uid);return c&&c.lv||0}
// what each level gives (the items themselves live in the shop tabs; they cannot be bought)
const LV_REWARDS=[[5,"칭호","별지기"],[10,"주사위","별빛 주사위"],[15,"카드 뒷면","별자리"],[20,"이모티콘 3종","반짝반짝! · 소원을 빌어 봐 · 별 따러 가자!"],[25,"카드 앞면","별밤"],[30,"BGM","별의 노래"],[35,"닉네임 효과","별무리"],[40,"테마","별빛 천문대"],[50,"주사위 · 테마","초신성 주사위 · 초신성"],[75,"칭호 · 카드 뒷면 · 테마","사건의 지평선 · 블랙홀 · 블랙홀"],[100,"칭호 · 닉네임 효과 · 카드 앞면 · 테마","빅뱅 · 빅뱅 · 빅뱅 · 빅뱅"]];
function lvRewardsHTML(lv){
  return`<details class="lvrw"${lv<5?" open":""}><summary>레벨 보상 <b>${LV_REWARDS.filter(r=>lv>=r[0]).length} / ${LV_REWARDS.length}</b></summary><ul>${LV_REWARDS.map(r=>`<li class="${lv>=r[0]?"got":""}">${lvHTML(r[0])}<span class="rw"><b>${r[2]}</b><small>${r[1]}</small></span><i>${lv>=r[0]?"받음":"🔒"}</i></li>`).join("")}</ul>
    <p class="lvnote">레벨 보상은 포인트로 살 수 없어요. 받은 보상은 꾸미기 상점의 해당 탭에서 장착하고, 이모티콘은 채팅의 😊에서 바로 쓸 수 있어요.</p></details>`;
}
function lvBarHTML(m){
  const top=m.next===null||m.next===undefined,span=top?1:m.next-m.base,got=top?1:m.xp-m.base,pc=Math.max(0,Math.min(100,Math.round(got/span*100)));
  return`<div class="lvrow">${lvHTML(m.level)}<div class="lvbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pc}" aria-label="다음 레벨까지"><i style="width:${pc}%"></i></div><span class="lvnum">${top?"최고 레벨":`${got} / ${span} XP`}</span></div>
    <p class="lvnote">${top?`누적 ${m.xp} XP`:`다음 레벨까지 <b>${span-got} XP</b> · 누적 ${m.xp} XP`} · 사람과 겨루면 승리 100 / 패배 50, 봇전은 승리 15~40 / 패배 10(하루 300까지)</p>${lvRewardsHTML(m.level)}`;
}
// fill the level boxes of profile windows as they appear
async function lvBoxes(){
  if(!ACC.sb)return;
  for(const el of document.querySelectorAll("[data-lvbox]:not([data-done])")){
    el.dataset.done="1";const uid=el.dataset.lvbox;if(!isUUID(uid))continue;
    try{
      if(uid===ACC.uid){const {data,error}=await ACC.sb.rpc("my_level");if(error||!data)continue;LVL.me=data;el.innerHTML=lvBarHTML(data)}
      else{const {data}=await ACC.sb.rpc("levels_of",{ids:[uid]});const lv=data&&data[0]&&data[0].lv;if(lv)el.innerHTML=`<div class="lvrow">${lvHTML(lv)}<span class="lvnum">레벨 ${lv}</span></div>`}
    }catch(e){}
  }
}
setInterval(lvBoxes,700);
// level-up: compare with the level this browser last saw for the account
async function lvCheck(){
  if(!ACC.sb||!ACC.uid||LVL.busy)return;LVL.busy=true;
  try{
    const {data,error}=await ACC.sb.rpc("my_level");if(error||!data)return;LVL.me=data;
    const k="yd-lv-"+ACC.uid,old=+store.get(k)||0,c=winsCache.get(ACC.uid);if(c)c.lv=data.level;
    if(old&&data.level>old){let p=0;for(let l=old+1;l<=data.level;l++)p+=20+(l%5===0?50:0);toast(`🎉 레벨 업! Lv ${data.level} · 포인트 +${p}P`);try{blip(784,1175,.16,.1,"sine");blip(1175,1568,.3,.1,"sine",.14)}catch(e){}}
    if(old!==data.level){store.set(k,String(data.level));try{acctUI();render()}catch(e){}}
    // rewards for every level reached so far (also gives earlier ones to people who played before rewards existed)
    try{const cr=await ACC.sb.rpc("claim_level_rewards");const got=cr&&cr.data||[];
      if(got.length){for(const g of got){if(typeof SHOP!=="undefined"&&SHOP.owned)SHOP.owned.add(g.id)}if(typeof BG!=="undefined")BG.ownedAt=0;
        setTimeout(()=>toast(`🎁 레벨 보상을 받았어요: ${got.map(g=>g.name).join(", ")}`),old&&data.level>old?2600:0);try{if(!$("shop").hidden)loadShop()}catch(e){}}}catch(e){}
  }catch(e){}finally{LVL.busy=false}
}
setInterval(()=>{const ph=typeof G!=="undefined"&&G?G.phase:null;if(ph==="over"&&LVL.ph!=="over")setTimeout(lvCheck,6000);LVL.ph=ph;if(ACC.uid&&LVL.uid!==ACC.uid){LVL.uid=ACC.uid;setTimeout(lvCheck,2500)}if(!ACC.uid)LVL.uid=null},1500);
function voicePaneHTML(){
  return`<h3>내 목소리 <span class="lock">방 채팅을 읽어 줄 때 다른 사람에게 이 목소리로 들려요</span></h3>
    <ul class="vlist">${Object.entries(TTS_V).map(([k,v])=>`<li class="${k===TTS.mine?"on":""}"><label><input type="radio" name="ttsv" value="${k}" ${k===TTS.mine?"checked":""}><span>${esc(v.n)}</span></label><button class="btn ghost small" type="button" data-ttstry="${k}">들어보기</button></li>`).join("")}</ul>
    <label class="ttson"><input type="checkbox" id="ttsOn" ${TTS.on?"checked":""}> 방 채팅을 소리 내어 읽어 주기 <span class="note">(이 기기에서만, 소리가 켜져 있을 때)</span></label>
    ${ttsOK?"":'<p class="note">이 브라우저는 읽어 주기를 지원하지 않아요.</p>'}`;
}
function wireVoicePane(root){
  const pane=root.querySelector('[data-pane="voice"]');if(!pane)return;
  pane.addEventListener("change",e=>{
    if(e.target.name==="ttsv"){ttsSet(e.target.value);pane.querySelectorAll(".vlist li").forEach(li=>li.classList.toggle("on",li.querySelector("input").value===TTS.mine));ttsSay("안녕하세요, 제 목소리예요.",TTS.mine,true)}
    else if(e.target.id==="ttsOn"){TTS.on=e.target.checked;store.set("yd-chattts",TTS.on?"on":"off");if(!TTS.on&&ttsOK)try{speechSynthesis.cancel()}catch(_){};toast(TTS.on?"방 채팅을 읽어 줘요.":"방 채팅을 읽어 주지 않아요.")}
  });
  pane.addEventListener("click",e=>{const b=e.target.closest("[data-ttstry]");if(b)ttsSay("안녕하세요, 이 목소리로 읽어 줄게요.",b.dataset.ttstry,true)});
}

function chatAdd(m,float){
  if(chat.seen.has(m.id))return;chat.seen.add(m.id);
  m.x=maskBad(m.x);m.name=maskBad(m.name);
  chat.log.push(m);chat.log.sort((a,b)=>a.t-b.t);if(chat.log.length>150)chat.log.splice(0,chat.log.length-150);
  chatSave();
  if(float)chatFloat(m);
  if(!$("chatHist").hidden)chatRenderHist();else if(float&&m.cid!==myCid)chat.unread=true;
  chatBadge();
}
function chatIngest(){
  if(mode!=="online")return;
  const banned=new Set(G&&G.banned||[]);
  for(const p of peers){
    if(p.sameTab)continue;
    const c=peerCid(p),list=p.presence&&p.presence.chat;
    if(!c||banned.has(c)||!Array.isArray(list))continue;
    for(const m of list.slice(-12))if(validMsg(m)&&!chat.seen.has(m.id)){
      {const why=spamWhy(m.x);if(why&&why!=="abuse"){chat.seen.add(m.id);continue}}
      if(opsChatDrop(c,m)){chat.seen.add(m.id);continue}   // someone I hid, or a flood   // an older page may still send links: don't show them
      // float only fresh messages, and not the backlog we receive right after joining
      chatAdd({id:m.id,cid:c,name:peerName(p),t:m.t,x:m.x},chat.ready&&Date.now()-m.t<20000&&!opsChatLounge());
      if(chat.ready&&ready())blip(880,1320,.06,.07);
      if(chat.ready&&Date.now()-m.t<20000){if(opsChatLounge())opsRoomNew();else ttsSay(stkSay(maskBad(m.x)),p.presence.tv)}   // read it out in the sender's voice
    }
  }
  chat.ready=true;
}
function chatSend(){
  const inp=$("chatInput"),raw=inp.value.replace(/\s+/g," ").trim().slice(0,100),x=maskBad(raw);
  // same rules as the lounge: no links, phone numbers or ad words; the same line twice in a row is not sent
  const why=raw&&spamWhy(raw);if(why&&why!=="abuse"){toast(SPAM_MSG[why]);return}
  const last=chat.mine[chat.mine.length-1];if(last&&last.x===x&&Date.now()-last.t<15000){toast("같은 말을 연달아 보낼 수 없어요.");return}
  if(x!==raw)toast("욕설이나 비속어는 *로 가려서 보내요.");
  if(!x||mode!=="online"||!T)return;
  const now=Date.now();if(now-chat.lastSend<600)return;chat.lastSend=now;
  const m={id:Math.random().toString(36).slice(2,10)+now.toString(36).slice(-4),t:now,x};
  chat.mine.push(m);if(chat.mine.length>12)chat.mine.shift();
  T.presence({chat:chat.mine}).catch(()=>{});
  chatAdd({id:m.id,cid:myCid,name:myName,t:m.t,x:m.x},true);
  inp.value="";
}
// a bubble above the input; older bubbles move up as new ones arrive, then fade away
function chatFloat(m){
  const feed=$("chatFeed");
  const d=document.createElement("div");d.className="cbub"+(m.cid===myCid?" mine":"");
  const b=document.createElement("b");b.dataset.pcid=m.cid;b.innerHTML=nickHTML(m.name||"손님",lookOfCid(m.cid))+lvHTML(lvOfUid(uidOf(m.cid)));d.appendChild(b);if(stkOf(m.x)){d.classList.add("hasstk");d.insertAdjacentHTML("beforeend",msgHTML(m.x))}else d.appendChild(document.createTextNode(m.x));
  feed.appendChild(d);
  while(feed.children.length>6)feed.firstChild.remove();
  setTimeout(()=>{d.classList.add("out");setTimeout(()=>d.remove(),650)},8000);
}
function chatRenderHist(){
  if(opsChatLounge()&&!$("chatBar").hidden){opsLcHist();return}
  $("chatHistTitle").textContent="채팅 내역";
  const ul=$("chatHistList");ul.innerHTML="";
  if(!chat.log.length){ul.innerHTML='<li class="empty">아직 대화가 없어요.</li>';return}
  for(const m of chat.log){if(opsBlocked(uidOf(m.cid),m.cid))continue;
    const li=document.createElement("li");if(m.cid===myCid)li.className="mine";
    const meta=document.createElement("div");meta.className="meta";
    const b=document.createElement("b");b.dataset.pcid=m.cid;b.innerHTML=nickHTML(m.name||"손님",lookOfCid(m.cid))+lvHTML(lvOfUid(uidOf(m.cid)));
    const tm=document.createElement("span");const dt=new Date(m.t);tm.textContent=(dt.getMonth()+1)+"/"+dt.getDate()+" "+String(dt.getHours()).padStart(2,"0")+":"+String(dt.getMinutes()).padStart(2,"0");
    meta.append(b,tm);
    const tx=document.createElement("div");tx.className="txt";if(stkOf(m.x))tx.innerHTML=msgHTML(m.x);else tx.textContent=m.x;
    li.append(meta,tx);ul.appendChild(li);
  }
  ul.scrollTop=ul.scrollHeight;
}
function chatBadge(){
  const b=$("chatHistBtn");let dot=b.querySelector(".dot");
  if(chat.unread&&!dot){dot=document.createElement("span");dot.className="dot";b.appendChild(dot)}
  else if(!chat.unread&&dot)dot.remove();
}
// chat is shown in online rooms only (waiting room and game)
function chatUI(){
  const room=mode==="online"&&!!G,on=opsChatUI(room);   // (the bar also serves the lounge chat: see "chat bar" in the ops part)
  $("chatBar").hidden=!on;$("chatFeed").hidden=!on;document.body.classList.toggle("chat-on",room);
  if(!on)$("chatHist").hidden=true;
  chatPlace();
}
// On the PC game screen, line the chat up under my board so it never covers the score table
// or the standings beside it; elsewhere it stays centred at the bottom.
function chatPlace(){for(const el of [$("chatBar"),$("chatFeed")]){el.style.left="";el.style.width=""}}
$("chatBar").addEventListener("submit",e=>{e.preventDefault();opsChatSubmit()});
stkPicker("chatInput",()=>opsChatSubmit());stkPicker("lcInput",lcSend);
// open first, then fill: a hidden list can't be scrolled, so it used to open at the oldest message
$("chatHistBtn").onclick=()=>{chat.unread=false;chatBadge();$("chatHist").hidden=false;chatRenderHist()};
// a chat list that comes back into view (opened, or back from a game to the lobby) shows the newest message
try{const ro=new ResizeObserver(es=>{for(const e of es){const ul=e.target,h=ul.clientHeight;if(h&&!ul._h)ul.scrollTop=ul.scrollHeight;ul._h=h}});
  for(const id of ["chatHistList","lcMsgs"])if($(id))ro.observe($(id))}catch(e){}
$("chatHistClose").onclick=()=>{$("chatHist").hidden=true};
$("chatHist").addEventListener("click",e=>{if(e.target.id==="chatHist")$("chatHist").hidden=true});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("chatHist").hidden)$("chatHist").hidden=true});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){$("suitPick").hidden=true;$("rules").hidden=true}});

/*RW2-JS-BEGIN*/
/* ---------- 달성 보상 2 (rw2-src/rw2.js, 붙이기: python rw2-src/paste.py) ----------
   레벨 보상에 주사위·펠트 추가(초신성 펠트, 블랙홀·빅뱅 주사위와 펠트), 항해 보상에 펠트·주사위 추가(항해 지도, 해적 금화),
   주사위 원정대 보상 7개(칭호 2, 펠트, 주사위, 닉네임 효과, BGM, 테마). 그림과 소리는 전부 여기서 도형·파형으로 직접 만든다.
   아이템 자체(이름, 조건)는 yacht-dice-rewards2.sql 이 넣는다. 여기는 그 fx 이름들이 어떻게 보이고 들리는지만 정한다. */
// ----- 주사위 면 (3D): x = 면 그림, 돌려주는 캔버스 = 스스로 빛나는 부분 -----
if(typeof DTEX!=="undefined")Object.assign(DTEX,{   // 카드 게임 페이지에는 3D 주사위가 없다
  // 블랙홀: 별이 박힌 검은 면, 기울어진 강착 원반, 한가운데 검은 구멍
  blackhole(x,v,N){const em=glowCanvas(N),g=em.getContext("2d"),r=sRand(v*311+7),cx=N*(.5+(r()-.5)*.16),cy=N*(.5+(r()-.5)*.16),tilt=-.5+r();
    for(let k=0;k<26;k++){x.fillStyle=`rgba(255,${220+r()*35|0},${190+r()*60|0},${.25+r()*.5})`;const s=1+r()*2.2;x.fillRect(N*r(),N*r(),s,s)}
    for(const c of[x,g]){c.save();c.translate(cx,cy);c.rotate(tilt);c.scale(1,.36);
      for(let k=0;k<7;k++){c.strokeStyle=`rgba(255,${130+k*18},${30+k*26},${c===g?.5-k*.04:.6-k*.05})`;c.lineWidth=N*(.03-k*.002);c.beginPath();c.arc(0,0,N*(.42-k*.026),0,7);c.stroke()}
      c.restore()}
    for(const c of[x,g]){c.fillStyle="#000";c.beginPath();c.arc(cx,cy,N*.15,0,7);c.fill()}
    for(const c of[x,g]){c.strokeStyle="rgba(255,214,150,.9)";c.lineWidth=N*.012;c.beginPath();c.arc(cx,cy,N*.158,0,7);c.stroke();
      c.strokeStyle="rgba(255,170,80,.75)";c.lineWidth=N*.02;c.beginPath();c.arc(cx,cy,N*.19,Math.PI*1.08+tilt,Math.PI*1.92+tilt);c.stroke()}   // the far side of the disc, bent over the top
    return em},
  // 빅뱅: 한 점에서 뻗는 빛살, 퍼져 나가는 고리, 튀어 나간 알갱이
  bigbang(x,v,N){const em=glowCanvas(N),g=em.getContext("2d"),r=sRand(v*173+3),cx=N*(.5+(r()-.5)*.24),cy=N*(.5+(r()-.5)*.24);
    for(let k=0;k<44;k++){const a=r()*6.283,len=N*(.3+r()*.6),wd=.012+r()*.03;x.fillStyle=`rgba(255,255,${200+r()*55|0},${.14+r()*.22})`;x.beginPath();x.moveTo(cx,cy);x.lineTo(cx+Math.cos(a-wd)*len,cy+Math.sin(a-wd)*len);x.lineTo(cx+Math.cos(a+wd)*len,cy+Math.sin(a+wd)*len);x.fill()}
    for(let k=0;k<3;k++){x.strokeStyle=`rgba(150,60,0,${.22-k*.05})`;x.lineWidth=N*.012;x.beginPath();x.arc(cx,cy,N*(.2+k*.17),0,7);x.stroke()}
    for(let k=0;k<30;k++){const a=r()*6.283,d=N*(.12+r()*.55);x.fillStyle=`rgba(${120+r()*60|0},40,0,${.3+r()*.35})`;x.beginPath();x.arc(cx+Math.cos(a)*d,cy+Math.sin(a)*d,1+r()*2.4,0,7);x.fill()}
    const q=g.createRadialGradient(cx,cy,0,cx,cy,N*.34);q.addColorStop(0,"rgba(255,255,255,.95)");q.addColorStop(.3,"rgba(255,220,130,.5)");q.addColorStop(1,"rgba(255,160,40,0)");g.fillStyle=q;g.fillRect(0,0,N,N);
    const w=x.createRadialGradient(cx,cy,0,cx,cy,N*.2);w.addColorStop(0,"rgba(255,255,255,.95)");w.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=w;x.fillRect(0,0,N,N);
    return em},
  // 해적 금화: 톱니 테두리, 두 겹 테, 구슬 띠, 가운데에 도드라진 해골과 엇갈린 뼈, 긁힌 자국
  doubloon(x,v,N){const r=sRand(v*97+11),c=N/2;
    const vg=x.createRadialGradient(c,c,N*.3,c,c,N*.74);vg.addColorStop(0,"rgba(120,70,8,0)");vg.addColorStop(1,"rgba(90,48,4,.5)");x.fillStyle=vg;x.fillRect(0,0,N,N);   // worn, darker toward the corners
    x.strokeStyle="rgba(90,50,5,.5)";x.lineWidth=N*.012;for(let k=0;k<56;k++){const a=k/56*6.283;x.beginPath();x.moveTo(c+Math.cos(a)*N*.445,c+Math.sin(a)*N*.445);x.lineTo(c+Math.cos(a)*N*.48,c+Math.sin(a)*N*.48);x.stroke()}
    x.strokeStyle="rgba(90,50,5,.55)";x.lineWidth=N*.022;x.beginPath();x.arc(c,c,N*.43,0,7);x.stroke();
    x.strokeStyle="rgba(255,246,200,.7)";x.lineWidth=N*.01;x.beginPath();x.arc(c,c,N*.41,0,7);x.stroke();
    for(let k=0;k<44;k++){const a=k/44*6.283,bx=c+Math.cos(a)*N*.378,by=c+Math.sin(a)*N*.378;x.fillStyle="rgba(90,50,5,.45)";x.beginPath();x.arc(bx+N*.003,by+N*.004,N*.011,0,7);x.fill();x.fillStyle="rgba(255,248,205,.8)";x.beginPath();x.arc(bx,by,N*.008,0,7);x.fill()}   // beading
    // crossed bones, then the skull over them: raised (pale) with a dark edge, so the pips still read on top
    const R=N*.215,lift="rgba(255,248,214,.62)",edge="rgba(74,38,2,.62)";x.lineCap="round";
    for(const sg of[1,-1]){const ax=c-R*1.25,ay=c-R*1.05*sg,bx=c+R*1.25,by=c+R*1.05*sg;
      for(const[col,w]of[[edge,N*.07],[lift,N*.05]]){x.strokeStyle=col;x.lineWidth=w;x.beginPath();x.moveTo(ax,ay);x.lineTo(bx,by);x.stroke()}
      for(const[px,py]of[[ax,ay],[bx,by]])for(const d of[-1,1]){const kx=px+d*N*.022*sg,ky=py-d*N*.022;x.fillStyle=edge;x.beginPath();x.arc(kx,ky,N*.034,0,7);x.fill();x.fillStyle="rgba(255,246,205,.5)";x.beginPath();x.arc(kx,ky,N*.024,0,7);x.fill()}}
    x.lineCap="butt";x.beginPath();x.arc(c,c-R*.18,R*.78,0,7);x.rect(c-R*.42,c+R*.32,R*.84,R*.56);x.fillStyle="rgba(226,178,70,1)";x.fill();x.fillStyle=lift;x.fill();
    x.strokeStyle=edge;x.lineWidth=N*.016;x.beginPath();x.arc(c,c-R*.18,R*.78,Math.PI*.8,Math.PI*2.2);x.stroke();x.strokeRect(c-R*.42,c+R*.4,R*.84,R*.48);
    x.fillStyle="rgba(58,28,2,.88)";for(const d of[-1,1]){x.beginPath();x.ellipse(c+d*R*.31,c-R*.12,R*.21,R*.25,d*.25,0,7);x.fill()}
    x.beginPath();x.moveTo(c,c+R*.1);x.lineTo(c-R*.1,c+R*.32);x.lineTo(c+R*.1,c+R*.32);x.fill();
    x.strokeStyle="rgba(74,40,4,.5)";x.lineWidth=N*.008;for(const d of[-1,0,1]){x.beginPath();x.moveTo(c+d*R*.2,c+R*.5);x.lineTo(c+d*R*.2,c+R*.86);x.stroke()}
    x.strokeStyle="rgba(255,250,215,.55)";x.lineWidth=N*.03;x.lineCap="round";x.beginPath();x.arc(c,c,N*.39,3.5,4.6);x.stroke();
    x.lineCap="butt";for(let k=0;k<9;k++){x.strokeStyle=`rgba(${r()<.5?"70,40,0":"255,250,220"},${.12+r()*.16})`;x.lineWidth=1+r()*1.4;const px=N*(.18+r()*.64),py=N*(.18+r()*.64),a=r()*3.14,l=N*(.04+r()*.1);x.beginPath();x.moveTo(px,py);x.lineTo(px+Math.cos(a)*l,py+Math.sin(a)*l);x.stroke()}},
  // 용 비늘 (서버의 fx 이름은 예전 그대로 "tusk"): 검붉은 비늘이 기와처럼 겹치고, 비늘 틈으로 불빛이 샌다
  tusk(x,v,N){const em=glowCanvas(N),g=em.getContext("2d"),r=sRand(v*53+19),w=N/4,h=w*.96,st=h*.6;
    const bc=document.createElement("canvas");bc.width=bc.height=N;const bq=bc.getContext("2d");bq.fillStyle="#000";bq.fillRect(0,0,N,N);em.__bump=bc;   // height map: each scale rises toward its tip
    const bg=x.createLinearGradient(0,0,N,N);bg.addColorStop(0,"#7a1612");bg.addColorStop(.55,"#3d090b");bg.addColorStop(1,"#170304");x.fillStyle=bg;x.fillRect(0,0,N,N);
    for(let row=Math.ceil(N/st)+1;row>=-1;row--){const y=row*st,off=(row&1)?w/2:0;   // from the bottom up: each row lies over the one below it
      for(let c=-1;c<=4;c++){const cx=c*w+off+w/2,t=r(),hot=r()<.22;
        const path=q=>{q.beginPath();q.moveTo(cx-w*.5,y);q.lineTo(cx+w*.5,y);q.bezierCurveTo(cx+w*.5,y+h*.62,cx+w*.2,y+h*.94,cx,y+h);q.bezierCurveTo(cx-w*.2,y+h*.94,cx-w*.5,y+h*.62,cx-w*.5,y)};
        // the scale throws a shadow on the row under it
        x.save();x.shadowColor="rgba(0,0,0,.85)";x.shadowBlur=N*.035;x.shadowOffsetX=N*.008;x.shadowOffsetY=N*.03;path(x);x.fillStyle="#2a0607";x.fill();x.restore();
        // a domed body: lit from the upper left, falling to near black at the lower right edge
        const q=x.createRadialGradient(cx-w*.16,y+h*.3,w*.03,cx,y+h*.42,w*.72);q.addColorStop(0,`hsl(${8+t*10} 86% ${58+t*10}%)`);q.addColorStop(.3,`hsl(${3+t*8} 82% ${40+t*8}%)`);q.addColorStop(.72,`hsl(${358+t*5} 80% ${20+t*5}%)`);q.addColorStop(1,"hsl(354 76% 7%)");
        path(x);x.fillStyle=q;x.fill();
        x.save();path(x);x.clip();
        const sh=x.createLinearGradient(0,y,0,y+h*.4);sh.addColorStop(0,"rgba(0,0,0,.6)");sh.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=sh;x.fillRect(cx-w*.5,y,w,h*.4);   // tucked under the scale above
        x.strokeStyle="rgba(0,0,0,.6)";x.lineWidth=N*.03;x.beginPath();x.moveTo(cx+w*.5,y+h*.1);x.bezierCurveTo(cx+w*.5,y+h*.62,cx+w*.2,y+h*.94,cx,y+h);x.stroke();                // the dark side of the rim
        x.strokeStyle="rgba(255,196,150,.6)";x.lineWidth=N*.016;x.beginPath();x.moveTo(cx-w*.46,y+h*.3);x.bezierCurveTo(cx-w*.44,y+h*.64,cx-w*.2,y+h*.9,cx-w*.02,y+h*.97);x.stroke(); // the lit side of the rim
        x.restore();
        x.strokeStyle="rgba(255,205,170,.5)";x.lineWidth=N*.008;x.beginPath();x.moveTo(cx-w*.03,y+h*.3);x.lineTo(cx-w*.03,y+h*.88);x.stroke();                                         // the keel: a lit line with its shadow beside it
        x.strokeStyle="rgba(0,0,0,.4)";x.lineWidth=N*.01;x.beginPath();x.moveTo(cx+w*.035,y+h*.3);x.lineTo(cx+w*.035,y+h*.9);x.stroke();
        x.fillStyle="rgba(255,236,214,.55)";x.beginPath();x.ellipse(cx-w*.2,y+h*.36,w*.09,h*.05,-.6,0,7);x.fill();                                                                     // a glint
        path(x);x.strokeStyle="rgba(6,0,0,.9)";x.lineWidth=N*.012;x.stroke();
        const bh=bq.createLinearGradient(0,y,0,y+h);bh.addColorStop(0,"#3a3a3a");bh.addColorStop(.75,"#e8e8e8");bh.addColorStop(1,"#ffffff");path(bq);bq.fillStyle=bh;bq.fill();bq.strokeStyle="#000";bq.lineWidth=N*.014;bq.stroke();
        bq.strokeStyle="rgba(255,255,255,.5)";bq.lineWidth=N*.012;bq.beginPath();bq.moveTo(cx,y+h*.3);bq.lineTo(cx,y+h*.9);bq.stroke();
        path(g);g.fillStyle="#000";g.fill();g.strokeStyle=hot?"rgba(255,170,60,.95)":"rgba(255,96,24,.5)";g.lineWidth=N*(hot?.016:.01);g.stroke()}}                 // glowing seams (the scale itself stays dark)
    return em}
});
// ----- 주사위 면 (납작한 화면) -----
FLAT_TEX.blackhole="radial-gradient(circle at 50% 50%,#000 0 17%,rgba(255,214,150,.95) 18% 20%,transparent 22%),radial-gradient(ellipse 48% 15% at 50% 50%,rgba(255,150,40,.85),rgba(255,90,10,.35) 60%,transparent 100%),radial-gradient(circle at 20% 22%,#fff 0 1px,transparent 1.8px),radial-gradient(circle at 78% 74%,#ffe7c0 0 1px,transparent 1.8px),radial-gradient(circle at 76% 20%,#fff 0 .8px,transparent 1.6px)";
FLAT_TEX.bigbang="radial-gradient(circle at 46% 46%,rgba(255,255,255,.95) 0 9%,rgba(255,255,255,0) 30%),repeating-conic-gradient(from 8deg at 46% 46%,rgba(255,255,230,.5) 0 5deg,transparent 5deg 19deg),radial-gradient(circle at 46% 46%,transparent 0 38%,rgba(150,60,0,.22) 39% 41%,transparent 42% 60%,rgba(150,60,0,.14) 61% 63%,transparent 64%)";
{const svg="<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'><g fill='none' stroke-linecap='round'><path d='M9 10L31 30M31 10L9 30' stroke='#5a3205' stroke-opacity='.5' stroke-width='4.6'/><path d='M9 10L31 30M31 10L9 30' stroke='#fff3c0' stroke-opacity='.75' stroke-width='3'/></g><g fill='#f2d47a' stroke='#5a3205' stroke-opacity='.6' stroke-width='.9'><circle cx='20' cy='18' r='8.2'/><rect x='15.6' y='22.5' width='8.8' height='6.4' rx='1.4'/></g><g fill='#4a2804' fill-opacity='.75'><ellipse cx='16.7' cy='18.6' rx='2.3' ry='2.6'/><ellipse cx='23.3' cy='18.6' rx='2.3' ry='2.6'/><path d='M20 21.2l-1.3 2.3h2.6z'/></g></svg>";
  FLAT_TEX.doubloon="url('data:image/svg+xml,"+encodeURIComponent(svg).replace(/'/g,"%27").replace(/\(/g,"%28").replace(/\)/g,"%29")+"') 50% 50%/74% 74% no-repeat,radial-gradient(circle at 50% 50%,transparent 0 58%,rgba(90,50,5,.5) 59% 62%,rgba(255,246,200,.6) 63% 65%,transparent 66%),repeating-conic-gradient(from 0deg at 50% 50%,rgba(90,50,5,.35) 0 3deg,transparent 3deg 7deg),radial-gradient(circle at 50% 50%,transparent 45%,rgba(90,48,4,.4) 100%)"}
// 용 비늘: 반달 모양 비늘을 두 줄 엇갈려 깔고, 비늘 끝에 불빛 한 줄
{const sc="radial-gradient(ellipse 50% 100% at 50% 0,rgba(0,0,0,.6) 0,rgba(0,0,0,.18) 30%,rgba(40,4,4,.0) 44%,rgba(20,0,0,.55) 60%,rgba(6,0,0,.92) 64% 74%,rgba(255,120,36,.8) 78% 87%,transparent 91%)",   // dark where it is tucked in, a dark rim, a line of fire at the tip
    hl="radial-gradient(ellipse 17% 30% at 36% 50%,rgba(255,214,180,.85),rgba(255,120,80,.35) 55%,transparent 100%)",                                                                                                // the lit shoulder of each scale
    lay=(gr,ox,oy)=>gr+" "+ox+" "+oy+"/25% 23%";
  FLAT_TEX.tusk=[lay(hl,"0","0"),lay(hl,"16.67%","14.94%"),lay(sc,"0","0"),lay(sc,"16.67%","14.94%"),"radial-gradient(ellipse 60% 45% at 30% 25%,rgba(255,130,90,.3),transparent 70%)"].join(",")}
// 서버에 들어 있는 색(예전 상아색)과 상관없이, 용 비늘은 여기 색으로 그린다
const DICE_RECOL={tusk:{bg:["#7a1612","#3d090b","#170304"],pip:"#ffe2a0",red:"#ff9a2e"}};
if(typeof diceCSS==="function"){const base=diceCSS;diceCSS=function(d){const c=d&&DICE_RECOL[d.fx];return base(c?Object.assign({},d,c):d)}}
// ----- 던질 때의 입자: 이미 있는 것들을 색만 바꿔 쓴다 -----
Object.assign(SKIN,{
  // 블랙홀: 빛이 휘돌며 빨려 든다 / 빅뱅: 한 점에서 물질이 퍼져 나가며 식는다 (아래 "주사위 전용 효과")
  blackhole:{trail:["bhin","bhin","bhvoid"],col:["#ffcf8a","#ff7a1a","#ffffff"],land:"implode",aura:"accrete"},
  bigbang:{trail:["bbmat","bbmat","bbwave"],col:["#ffffff","#ffe9a8","#ffb347"],land:"bang",aura:"expand"},
  // 해적 금화: 금화가 뒤집히며 튄다 / 멈춘 자리에 보물 지도의 X 표시, 금화가 솟았다 떨어진다
  doubloon:{trail:["coin","gold","spark"],col:["#fff3b0","#f4cf4a","#d29a1e"],land:"treasure",aura:"booty"},
  // 용 비늘: 색이 도는 용의 불 (주황 → 금 → 초록 → 파랑 → 보라 → 진홍), 비늘 조각이 튄다
  tusk:{trail:["dflame","dflame","dember","dscale"],land:"dbreath",aura:"dflame"}});
if(typeof skinMat==="function"){const base=skinMat;
  skinMat=function(T3,fx,t,em){
    if(fx==="blackhole")return new T3.MeshStandardMaterial({map:t,roughness:.35,metalness:.3,emissiveMap:em,emissive:0xffffff,emissiveIntensity:1.4});
    if(fx==="bigbang")return new T3.MeshStandardMaterial({map:t,roughness:.6,metalness:.05,emissiveMap:em,emissive:0xffffff,emissiveIntensity:1.05});
    if(fx==="doubloon")return new T3.MeshPhysicalMaterial({map:t,roughness:.26,metalness:.55,clearcoat:1,clearcoatRoughness:.15,emissive:0x2a1a00});
    if(fx==="tusk"){const m=new T3.MeshPhysicalMaterial({map:t,roughness:.36,metalness:.25,clearcoat:.8,clearcoatRoughness:.18,emissiveMap:em,emissive:0xffffff,emissiveIntensity:1.05});
      try{const bc=em&&em.image&&em.image.__bump;if(bc){m.bumpMap=new T3.CanvasTexture(bc);m.bumpScale=typeof DSCALE_BUMP==="number"?DSCALE_BUMP:2.2}}catch(e){}   // real relief under the light
      return m}
    return base(T3,fx,t,em)}}
// ----- 주사위 전용 효과: 블랙홀(안으로), 빅뱅(밖으로). 초신성의 빛살·번개와 겹치지 않게 따로 그린다 -----
if(typeof fxDraw==="function"&&typeof fxSpawn==="function"&&typeof fxBurst==="function"&&typeof fxAuraTick==="function"){
  // 용의 불 색: u 가 0→1 로 가는 동안 한 바퀴. 같은 때 나온 불꽃은 같은 색이라, 불 전체가 색을 바꾸는 것처럼 보인다
  const DFIRE=[[255,96,24],[255,196,48],[96,232,96],[56,170,255],[170,96,255],[255,60,120]];
  const dfCol=u=>{u=((u%1)+1)%1*DFIRE.length;const i=Math.floor(u),f=u-i,a=DFIRE[i],b=DFIRE[(i+1)%DFIRE.length];return[0,1,2].map(k=>Math.min(255,Math.round((a[k]+(b[k]-a[k])*f)/16)*16))};   // steps of 16: few sprites to keep
  const dfNow=()=>performance.now()/5200;
  const RW2_DRAW={
    // a tongue of dragon fire: a colored body with a white-hot heart, and a dark core underneath so it shows on a pale felt
    dflame(x,p,f){const al=f<.15?f/.15:1-(f-.15)/.85,r=p.sz*(1-f*.55),c=dfCol(p.u+f*.08);x.translate(p.x,p.y);
      x.globalAlpha=al*.4;x.fillStyle=`rgb(${c[0]>>2},${c[1]>>2},${c[2]>>2})`;x.beginPath();x.ellipse(0,0,r*.42,r*.7,0,0,7);x.fill();
      x.globalCompositeOperation="lighter";x.globalAlpha=al*.9;x.drawImage(fxSprite(`rgba(${c[0]},${c[1]},${c[2]},.9)`),-r,-r*1.35,r*2,r*2.7);
      if(f<.5){const q=r*.42;x.globalAlpha=al*.85*(1-f*2);x.drawImage(fxSprite("rgba(255,250,225,.95)"),-q,-q*.8,q*2,q*2.2)}},
    // a ring of fire that opens where the die stops
    dring(x,p,f){const e=1-(1-f)*(1-f),r=p.sz+p.grow*e,c=dfCol(p.u+f*.22);x.translate(p.x,p.y);
      x.strokeStyle=`rgba(${c[0]>>1},${c[1]>>1},${c[2]>>1},${(1-f)*.55})`;x.lineWidth=p.w+2;x.beginPath();x.arc(0,0,r,0,7);x.stroke();
      x.globalCompositeOperation="lighter";x.strokeStyle=`rgba(${c[0]},${c[1]},${c[2]},${(1-f)*.9})`;x.lineWidth=p.w*(1-.5*f);x.beginPath();x.arc(0,0,r,0,7);x.stroke()},
    // a scale knocked loose: dark red, its edge lit by the fire
    dscale(x,p,f){const al=f<.1?f/.1:1-(f-.1)/.9,s=p.sz,c=dfCol(p.u);x.translate(p.x,p.y);x.rotate(p.rot);x.globalAlpha=al;
      x.beginPath();x.moveTo(-s*.7,-s*.6);x.lineTo(s*.7,-s*.6);x.bezierCurveTo(s*.7,s*.2,s*.25,s*.8,0,s);x.bezierCurveTo(-s*.25,s*.8,-s*.7,s*.2,-s*.7,-s*.6);
      x.fillStyle="#5a0d10";x.fill();x.strokeStyle=`rgba(${c[0]},${c[1]},${c[2]},.95)`;x.lineWidth=Math.max(.8,s*.24);x.stroke();
      x.fillStyle="rgba(255,190,150,.55)";x.beginPath();x.ellipse(-s*.2,-s*.22,s*.24,s*.12,-.5,0,7);x.fill()},
    // a gold coin turning over in the air: it narrows to its edge and flashes when it faces us
    coin(x,p,f){const al=f>.8?(1-f)/.2:Math.min(1,f*8),w=Math.cos(p.t*p.sp+p.ph),a=Math.abs(w),s=p.sz;x.translate(p.x,p.y);x.rotate(p.rot);x.globalAlpha=al;x.scale(Math.max(.14,a),1);
      x.fillStyle="#7a4c0c";x.beginPath();x.arc(0,s*.16,s,0,7);x.fill();
      x.fillStyle=w>0?"#f6d04a":"#e0b030";x.beginPath();x.arc(0,0,s,0,7);x.fill();
      x.strokeStyle="rgba(120,70,10,.75)";x.lineWidth=Math.max(.6,s*.17);x.beginPath();x.arc(0,0,s*.64,0,7);x.stroke();
      x.fillStyle="rgba(255,252,225,.85)";x.beginPath();x.ellipse(-s*.3,-s*.34,s*.3,s*.16,-.6,0,7);x.fill();
      if(a>.9){x.globalCompositeOperation="lighter";x.globalAlpha=al*(a-.9)*9;x.drawImage(fxSprite("rgba(255,246,200,.9)"),-s*2,-s*2,s*4,s*4)}},
    // "X marks the spot": the red cross of a treasure map, stamped under the die and fading
    xmark(x,p,f){const al=f<.1?f/.1:1-(f-.1)/.9,s=p.sz*(f<.1?1.5-f*5:1);x.translate(p.x,p.y);x.rotate(p.rot);x.globalAlpha=al*.9;x.lineCap="round";
      for(const[c,w]of[["rgba(50,8,4,.6)",s*.3],["#c8281c",s*.19],["rgba(255,150,120,.7)",s*.05]]){x.strokeStyle=c;x.lineWidth=w;x.beginPath();x.moveTo(-s,-s*.92);x.lineTo(s,s*.92);x.moveTo(s,-s*.92);x.lineTo(-s,s*.92);x.stroke()}},
    // a streak of light circling in toward (cx,cy): slow and orange far out, fast and white near the hole
    bhin(x,p,f){const at=q=>{const r=p.r1+(p.r0-p.r1)*Math.pow(1-q,1.5),a=p.a+p.w*q*(1+1.6*q);return[p.cx+Math.cos(a)*r,p.cy+Math.sin(a)*r*p.fl]};
      const A=at(f),B=at(Math.max(0,f-.07)),C=at(Math.max(0,f-.14)),al=Math.min(1,f*6)*(p.r1?Math.min(1,(1-f)*4):1);
      x.globalCompositeOperation="lighter";x.lineCap="round";x.strokeStyle=`rgba(255,${Math.round(140+105*f)},${Math.round(40+190*f)},${al})`;x.lineWidth=p.sz*(1-.4*f);
      x.beginPath();x.moveTo(C[0],C[1]);x.quadraticCurveTo(B[0],B[1],A[0],A[1]);x.stroke();
      const g=p.sz*2.2;x.globalAlpha=al*.8;x.drawImage(fxSprite("rgba(255,190,110,.8)"),A[0]-g,A[1]-g,g*2,g*2)},
    // a ring that closes instead of opening
    bhring(x,p,f){const r=p.sz+(p.end-p.sz)*f*f,al=f<.15?f/.15:1;x.translate(p.x,p.y);x.globalCompositeOperation="lighter";
      x.strokeStyle=`rgba(255,${Math.round(150+90*f)},${Math.round(50+150*f)},${al*.85})`;x.lineWidth=1+3*f;x.beginPath();x.ellipse(0,0,r,r*.62,p.rot,0,7);x.stroke()},
    // the hole itself for a moment: a dark disc with a thin bright rim
    bhdisc(x,p,f){const k=Math.sin(Math.PI*Math.min(1,f*1.15)),r=p.sz*(.45+.55*k);x.translate(p.x,p.y);
      const g=x.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,`rgba(0,0,0,${.9*k})`);g.addColorStop(.62,`rgba(0,0,0,${.75*k})`);g.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=g;x.beginPath();x.arc(0,0,r,0,7);x.fill();
      x.globalCompositeOperation="lighter";x.strokeStyle=`rgba(255,205,140,${.8*k})`;x.lineWidth=1.3;x.beginPath();x.arc(0,0,r*.64,0,7);x.stroke()},
    // a wave that cools as it spreads: white, then gold, then a dull red
    bbwave(x,p,f){const e=1-(1-f)*(1-f),r=p.sz+p.grow*e,c=f<.3?[255,255,255-Math.round(f*300)]:f<.7?[255,Math.round(230-(f-.3)*200),Math.round(165-(f-.3)*250)]:[Math.round(255-(f-.7)*250),Math.round(150-(f-.7)*300),65];
      x.translate(p.x,p.y);
      // (on a pale felt, light added to light does not show: a dark amber line goes underneath first)
      x.strokeStyle=`rgba(150,62,0,${(1-f)*.6})`;x.lineWidth=p.w*(1-.6*f)+1.6;x.beginPath();x.arc(0,0,r,0,7);x.stroke();
      x.globalCompositeOperation="lighter";x.strokeStyle=`rgba(${c[0]},${c[1]},${c[2]},${(1-f)*.85})`;x.lineWidth=p.w*(1-.6*f);x.beginPath();x.arc(0,0,r,0,7);x.stroke()},
    // matter thrown out: a white-hot point that turns gold, then settles into a small blue-white star
    bbmat(x,p,f){const al=f<.1?f/.1:1-(f-.1)/.9,col=f<.25?"rgba(255,255,255,1)":f<.6?"rgba(255,214,120,1)":"rgba(185,210,255,1)",r=p.sz*(1+.5*f);
      x.translate(p.x,p.y);x.globalAlpha=al*.75;x.fillStyle=f<.6?"rgba(196,88,0,1)":"rgba(40,70,170,1)";x.beginPath();x.arc(0,0,r*1.7,0,7);x.fill();   // dark body under the glow (shows on a pale felt)
      x.globalCompositeOperation="lighter";x.globalAlpha=al;x.drawImage(fxSprite(col.replace(",1)",",.8)")),-r*3.4,-r*3.4,r*6.8,r*6.8);x.fillStyle=col;
      if(f>.6){x.rotate(p.rot);fxStarPath(x,r*1.9,4,.32);x.fill()}else{x.beginPath();x.arc(0,0,r,0,7);x.fill()}}};
  const bhIn=(L,cx,cy,s,o)=>fxAdd(L,Object.assign({k:"bhin",x:cx,y:cy,vx:0,vy:0,cx,cy,a:fxR(0,6.283),w:fxR(3.2,5)*(Math.random()<.5?1:1),r0:fxR(.8,1.25)*s,r1:0,fl:.6,life:fxR(.45,.75),sz:fxR(1.2,2.2)*s/40},o));
  {const base=fxDraw;fxDraw=function(x,p){const d=RW2_DRAW[p.k];if(!d)return base(x,p);x.save();try{d(x,p,p.t/p.life)}finally{x.restore()}}}
  {const base=fxSpawn;fxSpawn=function(L,kind,x,y,vx,vy,s,col){const k=s/40;
    switch(kind){
    case"bhin":return bhIn(L,x,y,s,{});
    case"bhvoid":if(Math.random()<.5)return;return fxAdd(L,{k:"blob",x:x+fxR(-.15,.15)*s,y:y+fxR(-.15,.15)*s,vx:vx*.04,vy:vy*.04,dr:3,grow:fxR(8,16)*k,life:fxR(.5,.9),sz:fxR(9,14)*k,a:.6,col:"rgba(0,0,0,1)"});
    case"bbmat":return fxAdd(L,{k:"bbmat",x:x+fxR(-.2,.2)*s,y:y+fxR(-.2,.2)*s,vx:vx*.1+fxR(-110,110)*k,vy:vy*.1+fxR(-110,110)*k,dr:2.4,life:fxR(.6,1.1),sz:fxR(.9,1.8)*k,rot:fxR(0,6.283),vr:fxR(-2,2)});
    case"dflame":return fxAdd(L,{k:"dflame",x:x+fxR(-.32,.32)*s,y:y+fxR(-.32,.32)*s,vx:vx*.12+fxR(-14,14)*k,vy:vy*.12-fxR(45,95)*k,dr:1.5,life:fxR(.45,.75),sz:fxR(10,17)*k,u:dfNow()+fxR(-.03,.03)});
    case"dember":{const c=dfCol(dfNow()+fxR(-.05,.05));return fxAdd(L,{k:"dot",x:x+fxR(-.3,.3)*s,y:y+fxR(-.3,.3)*s,vx:vx*.15+fxR(-30,30)*k,vy:vy*.1-fxR(40,95)*k,dr:.8,life:fxR(.5,1),sz:fxR(.9,1.8)*k,col:`rgba(${c[0]},${c[1]},${c[2]},1)`,glow:1,flick:1})}
    case"dscale":if(Math.random()<.72)return;return fxAdd(L,{k:"dscale",x,y,vx:vx*.2+fxR(-70,70)*k,vy:vy*.2+fxR(-90,10)*k,ay:240*k,dr:.8,life:fxR(.5,.9),sz:fxR(2.6,4.2)*k,rot:fxR(0,6.283),vr:fxR(-9,9),u:dfNow()});
    case"coin":if(Math.random()<.55)return;return fxAdd(L,{k:"coin",x:x+fxR(-.25,.25)*s,y:y+fxR(-.25,.25)*s,vx:vx*.18+fxR(-45,45)*k,vy:vy*.18-fxR(30,110)*k,ay:380*k,dr:.6,life:fxR(.55,.95),sz:fxR(2.6,4)*k,rot:fxR(-.5,.5),vr:fxR(-2,2),sp:fxR(9,16),ph:fxR(0,6.283)});
    case"bbwave":if(Math.random()<.65)return;return fxAdd(L,{k:"bbwave",x,y,vx:0,vy:0,life:fxR(.45,.7),sz:.2*s,grow:fxR(.45,.7)*s,w:1.6});
    }
    return base(L,kind,x,y,vx,vy,s,col)}}
  {const base=fxBurst;fxBurst=function(L,fx,x,y,s){const sk=SKIN[fx],k=s/40;
    if(sk&&sk.land==="implode"){
      fxAdd(L,{k:"bhring",x,y,vx:0,vy:0,life:.45,sz:1.7*s,end:.42*s,rot:fxR(-.5,.5)});fxAdd(L,{k:"bhring",x,y,vx:0,vy:0,life:.62,sz:1.25*s,end:.36*s,rot:fxR(-.5,.5)});
      for(let i=0;i<18;i++)bhIn(L,x,y,s,{a:i/18*6.283+fxR(-.15,.15),r0:fxR(1.1,1.8)*s,life:fxR(.5,.8),sz:fxR(1.4,2.6)*k});
      fxAdd(L,{k:"bhdisc",x,y,vx:0,vy:0,life:.75,sz:1.05*s});return fxGo()}
    if(sk&&sk.land==="bang"){
      fxAdd(L,{k:"flash",x,y,vx:0,vy:0,life:.22,sz:.9*s});
      fxAdd(L,{k:"bbwave",x,y,vx:0,vy:0,life:.7,sz:.2*s,grow:1.9*s,w:3.4});fxAdd(L,{k:"bbwave",x,y,vx:0,vy:0,life:.95,sz:.15*s,grow:1.3*s,w:2.4});fxAdd(L,{k:"bbwave",x,y,vx:0,vy:0,life:1.2,sz:.1*s,grow:.8*s,w:1.6});
      for(let i=0;i<26;i++){const a=i/26*6.283+fxR(-.12,.12),sp=fxR(130,300)*k;fxAdd(L,{k:"bbmat",x:x+Math.cos(a)*s*.2,y:y+Math.sin(a)*s*.2,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,dr:2.3,life:fxR(.7,1.25),sz:fxR(1,2.1)*k,rot:fxR(0,6.283),vr:fxR(-2,2)})}
      return fxGo()}
    if(sk&&sk.land==="dbreath"){const u=dfNow();
      fxAdd(L,{k:"dring",x,y,vx:0,vy:0,life:.65,sz:.3*s,grow:1.5*s,w:1+4.5*k,u});fxAdd(L,{k:"dring",x,y,vx:0,vy:0,life:.95,sz:.2*s,grow:1*s,w:1+3*k,u:u+.17});
      for(let i=0;i<16;i++){const a=i/16*6.283+fxR(-.15,.15),sp=fxR(90,190)*k;fxAdd(L,{k:"dflame",x:x+Math.cos(a)*s*.35,y:y+Math.sin(a)*s*.35,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-30*k,dr:2.6,life:fxR(.5,.85),sz:fxR(12,19)*k,u:u+i/16*.34})}   // around the ring the fire runs through a third of its colors
      for(let i=0;i<7;i++){const a=fxR(0,6.283),sp=fxR(120,230)*k;fxAdd(L,{k:"dscale",x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-80*k,ay:300*k,dr:.7,life:fxR(.6,1),sz:fxR(3,4.8)*k,rot:fxR(0,6.283),vr:fxR(-10,10),u:u+fxR(0,.3)})}
      for(let i=0;i<10;i++)fxSpawn(L,"dember",x,y,fxR(-300,300),fxR(-300,300),s);
      return fxGo()}
    if(sk&&sk.land==="treasure"){
      {const pv=L.aura&&L.aura.kind==="pv";if(!pv||Math.random()<.4)fxAdd(L,{k:"xmark",x,y,vx:0,vy:0,life:pv?.7:1.6,sz:.8*s,rot:fxR(-.12,.12)})}   // (the shop preview lands again and again: fewer, shorter crosses there)
      fxSpawn(L,"ring",x,y,0,0,s,["rgba(255,224,138,.85)"]);
      for(let i=0;i<11;i++){const a=-Math.PI/2+fxR(-1.25,1.25),sp=fxR(150,290)*k;fxAdd(L,{k:"coin",x:x+fxR(-.2,.2)*s,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,ay:560*k,dr:.5,life:fxR(.8,1.25),sz:fxR(3,4.6)*k,rot:fxR(-.5,.5),vr:fxR(-2,2),sp:fxR(9,16),ph:fxR(0,6.283)})}
      for(let i=0;i<8;i++)fxSpawn(L,"spark",x,y,fxR(-200,200),fxR(-200,200),s,sk.col);
      return fxGo()}
    return base(L,fx,x,y,s)}}
  {const base=fxAuraTick;fxAuraTick=function(L,dt){base(L,dt);const a=L.aura;if(!a||!["accrete","expand","dflame","booty"].includes(a.kind)||document.hidden)return;
    const r0=L.host.getBoundingClientRect();if(r0.bottom<0||r0.top>innerHeight)return;
    for(const el of a.els()){if(!el.isConnected||el.style.visibility==="hidden"||el.parentNode!==L.host)continue;const s=el.offsetWidth;if(!s)continue;const x=el.offsetLeft,y=el.offsetTop;
      let n=({accrete:7,dflame:24,booty:1.7}[a.kind]||.9)*dt;
      while(n>0){if(n<1&&Math.random()>n)break;n--;
        if(a.kind==="dflame"){const g=fxR(0,6.283),rr=s*.5;fxSpawn(L,Math.random()<.85?"dflame":"dember",x+Math.cos(g)*rr,y+Math.sin(g)*rr*.7,0,0,s*.75)}   // the die keeps burning, and the fire keeps changing color
        else if(a.kind==="booty"){if(Math.random()<.3)fxAdd(L,{k:"coin",x:x+fxR(-.3,.3)*s,y:y-s*.3,vx:fxR(-40,40)*s/40,vy:-fxR(130,190)*s/40,ay:430*s/40,dr:.4,life:fxR(.7,.95),sz:fxR(2.6,3.6)*s/40,rot:fxR(-.4,.4),vr:fxR(-2,2),sp:fxR(10,15),ph:fxR(0,6.283)});   // now and then a coin is flipped
          else fxAdd(L,{k:"spark",x:x+fxR(-.38,.38)*s,y:y+fxR(-.38,.38)*s,vx:0,vy:0,life:.5,sz:fxR(4,6.5)*s/40,col:"#fff6d0",rot:fxR(0,.8),tw:1})}
        else if(a.kind==="accrete")bhIn(L,x,y,s,{r0:fxR(.78,1)*s,r1:.56*s,fl:.5,w:fxR(2.2,3.2),life:fxR(1,1.6),sz:fxR(1,1.7)*s/40});   // light held in orbit at the die's edge
        else if(a.kind==="expand"){fxAdd(L,{k:"bbwave",x,y,vx:0,vy:0,life:1,sz:.5*s,grow:.5*s,w:1.5});
          for(let i=0;i<2;i++){const g=fxR(0,6.283);fxAdd(L,{k:"bbmat",x:x+Math.cos(g)*s*.5,y:y+Math.sin(g)*s*.5,vx:Math.cos(g)*fxR(25,55)*s/40,vy:Math.sin(g)*fxR(25,55)*s/40,dr:1.2,life:fxR(.9,1.5),sz:fxR(.8,1.5)*s/40,rot:fxR(0,6.283),vr:fxR(-1.5,1.5)})}}
      }}}}
}
// ----- 펠트 위에서 움직이는 것 -----
for(const k of["nova","blackhole","bigbang","chart","forest"])FELT_FX.add(k);
{const base=feltLayer;
  feltLayer=function(fx){
    const n=(k,f)=>Array.from({length:k},(_,i)=>f(i)).join(""),r=(a,b)=>(a+Math.random()*(b-a)).toFixed(1),vg='<i class="vg"></i>';
    const fly=(k,cls,far)=>n(k,i=>{const a=Math.random()*6.283,d=far*(.6+Math.random()*.5);return`<i class="${cls}" style="--dx:${(Math.cos(a)*d).toFixed(1)}cqw;--dy:${(Math.sin(a)*d).toFixed(1)}cqh;--d:${r(3,6.5)}s;--dl:-${r(0,6)}s;--s:${r(2,5)}px;--c:${["#ffffff","#ffe9a8","#ffc24a","#ff9a2e"][i%4]}"></i>`});
    const sp=k=>n(k,()=>`<i class="sp" style="--x:${r(3,96)}%;--y:${r(5,92)}%;--dl:-${r(0,2.8)}s"></i>`);
    switch(fx){
    case"nova":return`<div class="fz fz-nova"><i class="ry"></i><i class="sk"></i><i class="sk" style="--dl:-2s"></i><i class="sk" style="--dl:-4s"></i><i class="co"></i>${sp(10)}${vg}</div>`;
    case"blackhole":return`<div class="fz fz-blackhole">${sp(12)}<i class="hz"></i><i class="dw"><i class="dk"></i></i>${fly(9,"in",46)}<i class="hl"></i>${vg}</div>`;
    case"bigbang":return`<div class="fz fz-bigbang"><i class="ry"></i><i class="sk"></i><i class="sk" style="--dl:-1.2s"></i><i class="sk" style="--dl:-2.4s"></i>${fly(14,"pt",58)}<i class="co"></i>${vg}</div>`;
    case"chart":return`<div class="fz fz-chart"><i class="nap"></i><i class="gd"></i><i class="is"></i><i class="rt"></i><i class="cp"></i><i class="nd"></i><i class="bd"></i>${vg}</div>`;
    case"forest":return`<div class="fz fz-forest"><i class="nap"></i><i class="mn"></i><i class="bm"></i><i class="tr t2"></i><i class="mist"></i><i class="tr"></i>${n(9,()=>`<i class="ff" style="--x:${r(4,94)}%;--y:${r(28,88)}%;--d:${r(5,10)}s;--dl:-${r(0,9)}s"></i>`)}${vg}</div>`;
    }
    return base(fx)}}
// ----- 칭호, 닉네임 효과, 테마 이름 -----
for(const k of["rdhunt","rdslay"])TITLE_ST.add(k);
NICK_FX.add("ember");
Object.assign(SITE_TH,{volcano:{n:"용의 화산",scene:"volcano",bgm:"rdmarch"}});
try{UIK_FONT.volcano="Black+Han+Sans"}catch(e){}
// ----- 배경 장면: 용의 화산. 분화구의 불빛, 흘러내리는 용암, 올라가는 불티, 가끔 지나가는 용 -----
SCENES.volcano={
  init(w,h){
    const u=this.u=uOf(h),R=stRand(4242),nar=w<700,vx=this.vx=w*(nar?.5:.64),by=this.by=h*.8,py=this.py=h*.36,hw=(nar?230:330)*u,cw=40*u;
    const side=(dir)=>{const p=[];for(let i=0;i<=9;i++){const k=i/9;p.push([vx+dir*(cw+(hw-cw)*Math.pow(k,1.25))+R(-7,7)*u*(i&&i<9?1:0),py+(by-py)*k+R(-4,4)*u*(i&&i<9?1:0)])}return p};
    const Lf=side(-1),Rt=side(1);
    // three rivers of lava from the rim down the slope
    this.rv=[-.55,.1,.7].map(o=>{const p=[[vx+o*cw*.8,py+3*u]];let x=p[0][0],y=p[0][1];const dir=o+R(-.15,.15);while(y<by-6*u){y+=R(16,30)*u;x+=(dir*R(8,22)+R(-9,9))*u;p.push([x,y])}return p});
    this.em=many(Math.round(70*area(w,h)),()=>({x:0,y:0,v:0,l:0,s:0,ph:rr(0,6.283)}));
    this.sm=many(12,(i)=>({k:i/12,s:rr(.7,1.3),o:rr(-1,1)}));
    this.L=stLayer(w,h,c=>{
      let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,"#0d0408");g.addColorStop(.45,"#3a0d10");g.addColorStop(.8,"#7a2412");g.addColorStop(1,"#1a0806");c.fillStyle=g;c.fillRect(0,0,w,h);
      // the glow the crater throws on the sky, then the ash clouds
      g=c.createRadialGradient(vx,py,0,vx,py,520*u);g.addColorStop(0,"rgba(255,130,40,.42)");g.addColorStop(.4,"rgba(200,60,20,.16)");g.addColorStop(1,"rgba(120,20,10,0)");c.fillStyle=g;c.fillRect(0,0,w,h);
      for(let i=0;i<70;i++){const x=R(-60,w+60),y=R(-20,h*.42),r=R(70,210)*u;const q=c.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(16,6,9,${R(.1,.24)})`);q.addColorStop(1,"rgba(16,6,9,0)");c.fillStyle=q;c.fillRect(x-r,y-r,2*r,2*r)}
      // far ridges
      for(const[yy,col,amp]of[[h*.66,"#2a0c0e",46],[h*.73,"#1c080a",34]]){c.fillStyle=col;c.beginPath();c.moveTo(0,h);let x=0;c.lineTo(0,yy);while(x<w){x+=R(30,80)*u;c.lineTo(x,yy-R(0,amp)*u)}c.lineTo(w,h);c.fill()}
      // the mountain
      g=c.createLinearGradient(0,py,0,by);g.addColorStop(0,"#34141a");g.addColorStop(.5,"#1a090c");g.addColorStop(1,"#0b0405");c.fillStyle=g;
      c.beginPath();c.moveTo(Lf[9][0],by+2);for(let i=9;i>=0;i--)c.lineTo(Lf[i][0],Lf[i][1]);c.lineTo(vx-cw*.4,py+9*u);c.lineTo(vx+cw*.3,py+7*u);for(const p of Rt)c.lineTo(p[0],p[1]);c.lineTo(Rt[9][0],by+2);c.fill();
      // ribs of rock on the slope, lit from the crater
      c.lineCap="round";for(let i=0;i<26;i++){const k=R(.08,.95),d=R(-1,1),x0=vx+d*(cw+(hw-cw)*Math.pow(k,1.25))*.9,y0=py+(by-py)*k;c.strokeStyle=`rgba(255,${Math.round(R(90,150))},60,${(1-k)*.22})`;c.lineWidth=R(.8,2)*u;c.beginPath();c.moveTo(x0,y0);c.lineTo(x0+d*R(8,26)*u,y0+R(14,40)*u);c.stroke()}
      // the rivers: a wide dull glow under a bright thread
      for(const[lw,col]of[[16,"rgba(255,80,20,.16)"],[7,"rgba(255,110,30,.5)"],[2.4,"rgba(255,220,130,.9)"]]){c.strokeStyle=col;c.lineWidth=lw*u;c.lineJoin="round";for(const p of this.rv){c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.stroke()}}
      // the lake of lava at the foot and the black rocks in front
      g=c.createLinearGradient(0,by-4*u,0,h);g.addColorStop(0,"rgba(255,140,40,.75)");g.addColorStop(.25,"rgba(190,50,15,.7)");g.addColorStop(1,"rgba(40,8,6,.9)");c.fillStyle=g;c.fillRect(0,by-4*u,w,h-by+4*u);
      for(let i=0;i<40;i++){c.fillStyle=`rgba(20,6,6,${R(.25,.55)})`;c.beginPath();c.ellipse(R(0,w),R(by+4*u,h),R(18,70)*u,R(2,6)*u,0,0,7);c.fill()}
      c.fillStyle="#070203";c.beginPath();c.moveTo(0,h);let x=0;c.lineTo(0,h*.9);while(x<w){x+=R(18,60)*u;c.lineTo(x,h*(.93)-R(0,nar?26:54)*u*(x<w*.32||x>w*.86?1.6:.5))}c.lineTo(w,h);c.fill();
    });
  },
  draw(c,t,dt,w,h){
    const u=this.u,vx=this.vx,py=this.py,by=this.by;c.drawImage(this.L,0,0,w,h);
    // smoke climbing out of the crater and leaning with the wind
    for(const s of this.sm){const k=(s.k+t*.035)%1,x=vx+(s.o*18+k*k*150)*u,y=py-k*h*.42,r=(22+k*90)*u*s.s,a=(1-k)*.34*Math.min(1,k*8);const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(40,22,26,${a})`);g.addColorStop(1,"rgba(40,22,26,0)");c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
    c.save();c.globalCompositeOperation="lighter";
    // the breathing crater
    const pul=.75+.25*Math.sin(t*1.3)+.08*Math.sin(t*5.1);let g=c.createRadialGradient(vx,py,0,vx,py,150*u);g.addColorStop(0,`rgba(255,210,120,${.6*pul})`);g.addColorStop(.3,`rgba(255,110,30,${.3*pul})`);g.addColorStop(1,"rgba(255,60,10,0)");c.fillStyle=g;c.fillRect(vx-150*u,py-150*u,300*u,300*u);
    // bright beads running down the rivers
    this.rv.forEach((p,ri)=>{for(let k=0;k<5;k++){const f=((t*.07+k/5+ri*.13)%1)*(p.length-1),i=Math.floor(f),q=p[i],q2=p[Math.min(p.length-1,i+1)],x=q[0]+(q2[0]-q[0])*(f-i),y=q[1]+(q2[1]-q[1])*(f-i);c.fillStyle="rgba(255,240,180,.8)";c.beginPath();c.ellipse(x,y,3.2*u,5*u,0,0,7);c.fill()}});
    // the lake shimmers
    for(let k=0;k<7;k++){const x=((k*.151+t*.012*(k%2?1:-1))%1+1)%1*w,y=by+(6+k*9)*u,a=.1+.08*Math.sin(t*1.7+k);c.fillStyle=`rgba(255,180,80,${a})`;c.beginPath();c.ellipse(x,y,(60+k*14)*u,2.4*u,0,0,7);c.fill()}
    // sparks
    for(const e of this.em){e.l-=dt;if(e.l<=0){const fromRim=Math.random()<.6;e.x=fromRim?vx+rr(-34,34)*u:rr(0,w);e.y=fromRim?py+rr(-4,8)*u:by+rr(0,30)*u;e.v=rr(30,fromRim?150:70)*u;e.l=e.m=rr(1.6,4.2);e.s=rr(.9,2.3)}
      e.y-=e.v*dt;e.x+=(Math.sin(t*2+e.ph)*14+22)*u*dt;const a=Math.min(1,e.l/e.m*1.6);c.fillStyle=`rgba(255,${Math.round(140+80*a)},60,${a})`;c.fillRect(e.x,e.y,e.s*u,e.s*u)}
    c.restore();
    // the dragon: a shadow that crosses the sky now and then
    const p=(t/27)%1;if(p<.3){const k=p/.3,x=-90*u+k*(w+180*u),y=h*.17+Math.sin(k*5)*h*.04,f=Math.sin(t*6.5),s=u*1.9;
      c.save();c.translate(x,y);c.rotate(-.06+Math.cos(k*5)*.08);c.scale(s,s);c.fillStyle="#080304";
      c.beginPath();c.moveTo(46,0);c.quadraticCurveTo(30,-7,8,-5);c.quadraticCurveTo(-22,-4,-46,3);c.quadraticCurveTo(-62,9,-78,4);c.lineTo(-70,11);c.quadraticCurveTo(-50,13,-30,8);c.quadraticCurveTo(0,10,24,7);c.quadraticCurveTo(38,7,46,4);c.fill();   // body and tail
      c.beginPath();c.moveTo(46,0);c.lineTo(60,-4);c.lineTo(70,2);c.lineTo(58,6);c.lineTo(46,4);c.fill();c.beginPath();c.moveTo(56,-3);c.lineTo(52,-11);c.lineTo(61,-4);c.fill();                                                                              // head and horn
      for(const z of[.75,1]){const ty=-34*f*z-(f>0?6:-2);c.beginPath();c.moveTo(22,-3);c.quadraticCurveTo(14,ty*.7,4*z,ty);c.lineTo(-8,ty*.62);c.lineTo(-16*z,ty*.8);c.lineTo(-20,ty*.4);c.lineTo(-30*z,ty*.5);c.quadraticCurveTo(-20,0,-8,2);c.fill()}   // wings: far, near
      c.restore()}
  }
};
// ----- BGM: 원정대 행진곡. 큰북과 작은북, 나팔 가락. 가락은 새로 지은 것 -----
try{
  BGV.brass=(t,m,d,v)=>{bgTone(t,m,d,"sawtooth",v*.5,{lp:1700,a:.04,hold:1});bgTone(t,m-12,d,"square",v*.12,{lp:900,a:.05})};
  Object.assign(BG_TR,{rdmarch:{n:"원정대 행진곡",bpm:112,sw:.5,spb:8,ch:[[50,"m"],[50,"m"],[46,"M"],[48,"M"],[50,"m"],[53,"M"],[48,"M"],[45,"7"]],style:"march",lead:"brass",scale:[0,2,3,5,7,8,10],root:62}});
  RW_BG.march=function(tr,x){const{b,bar,root,tones,beat,t,sd}=x;
    if(b===0||b===4){bgTone(t,38,.32,"sine",.15,{bend:-10,dry:1});bgNoise(t,.1,.04,50,260)}          // the big drum: left, right
    if(b===2||b===6)bgNoise(t,.09,.045,1400,6500);                                                     // the snare
    if(bar%4===3&&b>=6){bgNoise(t,.04,.03,1800,7000);bgNoise(t+sd*.5,.04,.035,1800,7000)}             // a roll into the next phrase
    if(b===0)BGV.bass(t,root-12,beat*1.6,.1);if(b===4)BGV.bass(t,root-5,beat*1.4,.085);
    if(b===3||b===7)for(const m of tones)bgTone(t,m+12,beat*.35,"square",.01,{lp:1400});
    if(b%2===0&&bgRand()<(b===0?.9:.6))bgMel(tr,BGV.brass,t,beat*(b===0?1.8:1),tones,.05,12);
    if(b===0&&bar%8===0){bgTone(t,root+12,1.4,"sawtooth",.03,{lp:1200,a:.08,hold:1});bgTone(t,root+19,1.4,"sawtooth",.025,{lp:1200,a:.08,hold:1})}   // a horn call
  };
}catch(e){}
// ----- 보상 목록에 새 줄 -----
try{RW_ROGUE.push([6,"펠트","항해 지도 펠트"],[12,"주사위","해적 금화 주사위"]);RW_ROGUE.sort((a,b)=>a[0]-b[0])}catch(e){}
try{LV_REWARDS.push([50,"펠트","초신성 펠트"],[75,"주사위","블랙홀 주사위"],[75,"펠트","사건의 지평선 펠트"],[100,"주사위","빅뱅 주사위"],[100,"펠트","빅뱅 펠트"]);LV_REWARDS.sort((a,b)=>a[0]-b[0])}catch(e){}
// ----- 주사위 원정대 보상: 조건 문구, 받기, 상점 표시 -----
const RW2_RAID=[["boar",1,"칭호","멧돼지 사냥꾼"],["win",3,"펠트","달빛 숲 펠트"],["win",5,"주사위","용 비늘 주사위"],["drake",1,"닉네임 효과","용의 숨결"],["win",10,"BGM","원정대 행진곡"],["drake",3,"테마","용의 화산"],["drake",5,"칭호","용 사냥꾼"]];
function rw2Cond(k,n){return(k==="boar"?"멧돼지 토벌 ":k==="drake"?"붉은 용 토벌 ":"보스 토벌 ")+n+"번"}
function rw2Have(st,k){return st?+(st[k==="boar"?"rd_boar":k==="drake"?"rd_drake":"rd_wins"]||0):0}
const RW2={uid:null,busy:false,st:null};
async function rw2Claim(){
  if(!ACC.sb||!ACC.uid||RW2.busy)return;RW2.busy=true;
  try{const cr=await ACC.sb.rpc("claim_raid_rewards");const got=cr&&!cr.error&&Array.isArray(cr.data)?cr.data:[];
    if(got.length){for(const g of got){if(typeof SHOP!=="undefined"&&SHOP.owned)SHOP.owned.add(g.id)}
      toast(`⚔ 원정 보상을 받았어요: ${got.map(g=>g.name).join(", ")}`);try{if(!$("shop").hidden)loadShop()}catch(e){}}
    const pr=await ACC.sb.rpc("raid_progress");if(pr&&!pr.error&&pr.data&&typeof pr.data==="object")RW2.st=pr.data;
  }catch(e){}finally{RW2.busy=false}
  try{if(typeof raidRewards==="function")raidRewards()}catch(e){}
}
setInterval(()=>{if(ACC.uid&&RW2.uid!==ACC.uid){RW2.uid=ACC.uid;setTimeout(rw2Claim,5200)}if(!ACC.uid){RW2.uid=null;RW2.st=null}},1500);
{const base=renderShop;
  renderShop=function(){
    base.apply(this,arguments);
    try{const list=(SHOP.items||[]).filter(i=>i.kind===SHOP.kind),els=$("shopBody").querySelectorAll(".sitem");
      list.forEach((it,i)=>{const q=it.data&&it.data.rd,el=els[i];if(!q||!el)return;const[k,n]=String(q).split(":"),own=SHOP.owned.has(it.id);
        el.classList.add("rdr");const tb=el.querySelector(".tierb");if(tb)tb.textContent="원정 보상";
        if(own)return;const pr=el.querySelector(".pr");if(pr)pr.textContent="⚔ "+(+n||1);
        const b=el.querySelector("button");if(b){if(ACC.uid){b.textContent="⚔ "+rw2Cond(k,+n||1);b.title="주사위 원정대에서 "+rw2Cond(k,+n||1)+" 성공"}else b.textContent="로그인하고 원정 가기"}});
    }catch(e){}}}
try{if(window.__yd)window.__yd.rw2={claim:rw2Claim,get st(){return RW2.st},felt:f=>feltLayer(f),RAID:RW2_RAID,pv:it=>itemPreview(it),pvw:el=>fxPvWatch(el),lv:LV_REWARDS,rg:RW_ROGUE,th:SITE_TH,bg:BG_TR,shop:()=>SHOP,render:()=>renderShop(),scene:k=>SCENES[k]}}catch(e){}
/* ===== 주사위 효과 리메이크 1 (2026-12-07): 서로 겹치던 효과를 주사위마다 다르게 (보이는 것만, 주사위 눈과는 무관) =====
   루비 = 깎은 면과 붉은 빛줄기 / 에메랄드 = 수정 기둥이 자라남 / 사파이어 = 여섯 갈래 별빛이 돌고 푸른 고리가 조여 듦 / 골드 = 나부끼는 금박과 빛띠
   민트 = 바람 소용돌이 / 진주 = 무지갯빛 방울과 구르는 진주 / 대리석 = 돌 조각과 금 간 자국. 전에는 루비·에메랄드·사파이어가 색만 다른 같은 효과였고, 반짝임 꼬리를 8종이 같이 썼다. */
if(typeof fxDraw==="function"&&typeof fxSpawn==="function"&&typeof fxBurst==="function"&&typeof SKIN==="object"){
  Object.assign(SKIN.ruby,{trail:["rfacet","rfacet","rglow"],land:"rcut"});
  Object.assign(SKIN.emerald,{trail:["ecol","ecol","emote"],land:"egrow"});
  Object.assign(SKIN.sapphire,{trail:["saster","sdrift"],land:"sstar"});
  Object.assign(SKIN.gold,{trail:["gleaf","gleaf","gold"],land:"gfoil"});
  Object.assign(SKIN.mint,{trail:["leaf","mswirl"],land:"mgust"});
  Object.assign(SKIN.pearl,{trail:["pbub","pbub","pearl"],land:"pnacre"});
  Object.assign(SKIN.marble,{trail:["mchip","dust"],land:"mcrack"});
  if(SKIN.doubloon)SKIN.doubloon.trail=["coin","coin","gold"];
  const fd=f=>f<.15?f/.15:1-(f-.15)/.85,TAU=6.283;
  const RM_DRAW={
    rfacet(x,p,f){const r=p.sz*(1.25-.5*f);x.translate(p.x,p.y);x.rotate(p.rot);x.globalAlpha=fd(f);x.lineWidth=Math.max(1,p.sz*.28);x.strokeStyle="#ff3355";x.beginPath();x.moveTo(0,-r*1.4);x.lineTo(r,0);x.lineTo(0,r*1.4);x.lineTo(-r,0);x.closePath();x.fillStyle="rgba(255,90,110,.28)";x.fill();x.stroke();x.strokeStyle="rgba(255,255,255,.9)";x.beginPath();x.moveTo(0,-r*1.4);x.lineTo(-r,0);x.stroke()},
    // a ray of light: a long thin wedge from r0 outward (ruby: still; sapphire: the whole star turns)
    rray(x,p,f){const l=p.len*(.3+.7*Math.min(1,f*3));x.translate(p.x,p.y);x.rotate(p.a+p.rot);x.globalCompositeOperation="lighter";x.globalAlpha=1-f;const g=x.createLinearGradient(p.r0,0,p.r0+l,0);g.addColorStop(0,p.c0);g.addColorStop(1,p.c1);x.fillStyle=g;x.beginPath();x.moveTo(p.r0,-p.w);x.lineTo(p.r0+l,0);x.lineTo(p.r0,p.w);x.fill()},
    // the outline of a cut stone seen from above: girdle, table, and the edges between them
    rgirdle(x,p,f){const r=p.sz*(.5+.9*f),P=(rr,i)=>[Math.cos(i/8*TAU)*rr,Math.sin(i/8*TAU)*rr];x.translate(p.x,p.y);x.rotate(p.rot);x.globalAlpha=1-f;x.strokeStyle="#ff5a6e";x.lineWidth=p.w;x.beginPath();
      for(const k of[1,.55]){for(let i=0;i<8;i++){const[q,w]=P(r*k,i);i?x.lineTo(q,w):x.moveTo(q,w)}x.closePath()}
      for(let i=0;i<8;i++){const a=P(r,i),b=P(r*.55,i);x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1])}x.stroke()},
    ecol(x,p,f){const a=fd(f),w=p.sz,h=p.sz*2.6;x.translate(p.x,p.y);x.rotate(p.rot);x.globalAlpha=a;x.fillStyle="#13a86a";x.beginPath();x.moveTo(-w/2,h/2);x.lineTo(-w/2,-h/2+w*.6);x.lineTo(0,-h/2);x.lineTo(w/2,-h/2+w*.6);x.lineTo(w/2,h/2);x.closePath();x.fill();
      x.globalAlpha=a*.75;x.fillStyle="#b8ffe0";x.beginPath();x.moveTo(-w/2,h/2);x.lineTo(-w/2,-h/2+w*.6);x.lineTo(0,-h/2);x.lineTo(0,h/2);x.closePath();x.fill()},
    // a crystal that shoots out of the ground and stays a moment
    espike(x,p,f){const g=Math.min(1,f*4),l=p.len*(1-(1-g)*(1-g)),w=p.w;x.translate(p.x,p.y);x.rotate(p.a);x.globalAlpha=f<.6?1:1-(f-.6)/.4;x.fillStyle="#0e8a58";x.beginPath();x.moveTo(0,-w);x.lineTo(l*.8,-w);x.lineTo(l,0);x.lineTo(l*.8,w);x.lineTo(0,w);x.closePath();x.fill();
      x.fillStyle="#7df0bd";x.beginPath();x.moveTo(0,-w);x.lineTo(l*.8,-w);x.lineTo(l,0);x.lineTo(0,0);x.closePath();x.fill();x.fillStyle="rgba(255,255,255,.8)";x.fillRect(l*.15,-w*.7,l*.5,Math.max(1,w*.25))},
    saster(x,p,f){const a=Math.sin(f*Math.PI),r=p.sz*(.6+.6*a);x.translate(p.x,p.y);x.rotate(p.rot);x.globalCompositeOperation="lighter";x.globalAlpha=a;x.drawImage(fxSprite("rgba(90,150,255,.8)"),-r*.7,-r*.7,r*1.4,r*1.4);x.strokeStyle="#cfe2ff";x.lineWidth=Math.max(1,p.sz*.14);x.beginPath();
      for(let i=0;i<3;i++){const an=i/3*Math.PI;x.moveTo(Math.cos(an)*r,Math.sin(an)*r);x.lineTo(-Math.cos(an)*r,-Math.sin(an)*r)}x.stroke()},
    sring(x,p,f){x.translate(p.x,p.y);x.globalCompositeOperation="lighter";x.globalAlpha=Math.sin(f*Math.PI)*.8;x.strokeStyle="#6fa0ff";x.lineWidth=p.w;x.beginPath();x.arc(0,0,p.sz*(1.6-1.1*f),0,7);x.stroke()},
    gleaf(x,p,f){const fl=Math.cos(p.ph+p.t*p.sp);x.translate(p.x,p.y);x.rotate(p.rot);x.scale(1,fl||.01);x.globalAlpha=fd(f);x.fillStyle=fl>0?"#ffe08a":"#c8912a";x.beginPath();x.moveTo(-p.sz,-p.sz*.5);x.lineTo(p.sz*.7,-p.sz*.8);x.lineTo(p.sz,p.sz*.4);x.lineTo(-p.sz*.6,p.sz*.7);x.closePath();x.fill();
      if(fl>.8){x.fillStyle="rgba(255,255,255,.85)";x.fillRect(-p.sz*.5,-p.sz*.3,p.sz,p.sz*.25)}},
    // a band of light sliding across the face of the die
    gsweep(x,p,f){const s=p.sz,o=(f*2-1)*s*.9;x.translate(p.x,p.y);x.beginPath();x.rect(-s*.5,-s*.5,s,s);x.clip();x.rotate(-.6);x.globalCompositeOperation="lighter";x.globalAlpha=Math.sin(f*Math.PI);x.fillStyle="rgba(255,246,208,.9)";x.fillRect(o-s*.09,-s,s*.18,s*2);x.fillRect(o+s*.16,-s,s*.05,s*2)},
    mswirl(x,p,f){const r=p.sz;x.translate(p.x,p.y);x.rotate(p.rot+f*2.5*p.dir);x.globalAlpha=Math.sin(f*Math.PI)*.85;x.strokeStyle="#bff5df";x.lineWidth=Math.max(1,p.sz*.16);x.lineCap="round";x.beginPath();
      for(let i=0;i<=14;i++){const t=i/14,an=t*4.2*p.dir,rr=r*(1-t*.75),q=Math.cos(an)*rr,w=Math.sin(an)*rr;i?x.lineTo(q,w):x.moveTo(q,w)}x.stroke()},
    pbub(x,p,f){const r=p.sz*(1+.3*f);x.translate(p.x,p.y);x.globalAlpha=fd(f);x.lineWidth=Math.max(1,r*.22);x.strokeStyle="rgba(255,200,230,.95)";x.beginPath();x.arc(0,0,r,.3,3.4);x.stroke();x.strokeStyle="rgba(180,220,255,.95)";x.beginPath();x.arc(0,0,r,3.4,6.58);x.stroke();
      x.fillStyle="rgba(255,255,255,.9)";x.beginPath();x.arc(-r*.35,-r*.35,r*.22,0,7);x.fill()},
    pring(x,p,f){const r=p.sz+p.grow*f,C=["rgba(255,205,232,1)","rgba(205,228,255,1)","rgba(255,250,225,1)"];x.translate(p.x,p.y);x.rotate(p.rot+f*1.5);x.globalAlpha=(1-f)*.9;x.lineWidth=p.w*(1-.5*f);
      for(let i=0;i<6;i++){x.strokeStyle=C[i%3];x.beginPath();x.arc(0,0,r,i*1.047,i*1.047+1.06);x.stroke()}},
    mchip(x,p,f){x.translate(p.x,p.y);x.rotate(p.rot);x.globalAlpha=fd(f);x.fillStyle=p.col;x.beginPath();x.moveTo(-p.sz,p.sz*.5);x.lineTo(-p.sz*.2,-p.sz*.8);x.lineTo(p.sz,p.sz*.3);x.closePath();x.fill();x.strokeStyle="rgba(255,255,255,.7)";x.lineWidth=1;x.beginPath();x.moveTo(-p.sz,p.sz*.5);x.lineTo(-p.sz*.2,-p.sz*.8);x.stroke()},
    // a crack running out from under the die: it opens fast and fades slowly
    mcrk(x,p,f){const n=Math.max(1,Math.ceil(p.pts.length*Math.min(1,f*6)));x.translate(p.x,p.y);x.globalAlpha=(f<.5?1:1-(f-.5)/.5)*.85;x.lineJoin="round";
      for(const[col,w,o]of[["rgba(255,255,255,.55)",Math.max(.6,p.w*.5),1],["rgba(62,58,52,1)",p.w,0]]){x.strokeStyle=col;x.lineWidth=w;x.beginPath();x.moveTo(o,o);for(let i=0;i<n;i++)x.lineTo(p.pts[i][0]+o,p.pts[i][1]+o);x.stroke()}}
  };
  {const base=fxDraw;fxDraw=function(x,p){const d=RM_DRAW[p.k];if(!d)return base(x,p);x.save();try{d(x,p,p.t/p.life)}finally{x.restore()}}}
  {const base=fxSpawn;fxSpawn=function(L,kind,x,y,vx,vy,s,col){const k=s/40,j=(a)=>fxR(-a,a)*s;
    switch(kind){
    case"rfacet":if(Math.random()<.35)return;return fxAdd(L,{k:"rfacet",x:x+j(.3),y:y+j(.3),vx:vx*.06,vy:vy*.06,dr:3,life:fxR(.35,.6),sz:fxR(2.4,4)*k,rot:fxR(-.5,.5),vr:fxR(-1.5,1.5)});
    case"rglow":return fxAdd(L,{k:"dot",x:x+j(.3),y:y+j(.3),vx:vx*.05+fxR(-15,15)*k,vy:vy*.05+fxR(-15,15)*k,dr:2,life:fxR(.35,.7),sz:fxR(1,2)*k,col:"rgba(255,70,95,1)",glow:1});
    case"ecol":if(Math.random()<.3)return;return fxAdd(L,{k:"ecol",x:x+j(.3),y:y+j(.3),vx:vx*.08+fxR(-25,25)*k,vy:vy*.08-fxR(10,50)*k,ay:210*k,dr:.8,life:fxR(.5,.85),sz:fxR(1.8,3)*k,rot:fxR(-.35,.35),vr:fxR(-1,1)});
    case"emote":return fxAdd(L,{k:"dot",x:x+j(.35),y:y+j(.35),vx:fxR(-12,12)*k,vy:-fxR(8,30)*k,dr:1.5,life:fxR(.5,.9),sz:fxR(.9,1.8)*k,col:"rgba(95,224,168,1)",glow:1});
    case"saster":if(Math.random()<.45)return;return fxAdd(L,{k:"saster",x:x+j(.45),y:y+j(.45),vx:0,vy:0,life:fxR(.4,.75),sz:fxR(3.5,6)*k,rot:fxR(0,1),vr:fxR(-.6,.6)});
    case"sdrift":return fxAdd(L,{k:"dot",x:x+j(.35),y:y+j(.35),vx:vx*.04+fxR(-8,8)*k,vy:vy*.04+fxR(-8,8)*k,dr:2,life:fxR(.5,1),sz:fxR(.8,1.6)*k,col:"rgba(127,178,255,1)",glow:1});
    case"gleaf":if(Math.random()<.3)return;return fxAdd(L,{k:"gleaf",x:x+j(.3),y:y+j(.3),vx:vx*.1+fxR(-35,35)*k,vy:vy*.1+fxR(-45,5)*k,ay:60*k,dr:1.4,life:fxR(.8,1.3),sz:fxR(2.2,3.8)*k,rot:fxR(0,TAU),vr:fxR(-3,3),sw:fxR(0,TAU),sp:fxR(7,13),ph:fxR(0,TAU)});
    case"mswirl":if(Math.random()<.6)return;return fxAdd(L,{k:"mswirl",x:x+j(.3),y:y+j(.3),vx:vx*.15,vy:vy*.15,dr:2,life:fxR(.45,.7),sz:fxR(6,10)*k,rot:fxR(0,TAU),dir:Math.random()<.5?1:-1});
    case"pbub":if(Math.random()<.35)return;return fxAdd(L,{k:"pbub",x:x+j(.3),y:y+j(.3),vx:vx*.05+fxR(-10,10)*k,vy:-fxR(12,34)*k,dr:.9,life:fxR(.7,1.2),sz:fxR(2.4,4.6)*k,sw:fxR(0,TAU)});
    case"mchip":if(Math.random()<.35)return;return fxAdd(L,{k:"mchip",x:x+j(.25),y:y+j(.25),vx:vx*.15+fxR(-60,60)*k,vy:vy*.15-fxR(20,90)*k,ay:420*k,dr:.5,life:fxR(.4,.7),sz:fxR(1.6,3)*k,rot:fxR(0,TAU),vr:fxR(-12,12),col:fxPick(["#d8d3c8","#bdb7ab","#8f8a80"])});
    }
    return base(L,kind,x,y,vx,vy,s,col)}}
  {const base=fxBurst;fxBurst=function(L,fx,x,y,s){const sk=SKIN[fx],k=s/40,ld=sk&&sk.land,ring=(m,f)=>{for(let i=0;i<m;i++)f(i/m*TAU+fxR(-.15,.15),i)};
    if(ld==="rcut"){
      ring(8,(a,i)=>fxAdd(L,{k:"rray",x,y,vx:0,vy:0,life:i%2?.4:.6,a:i/8*TAU,r0:.42*s,len:(i%2?.55:1.05)*s,w:(i%2?1.6:2.6)*k,c0:"rgba(255,230,235,.95)",c1:"rgba(255,40,80,0)"}));
      fxAdd(L,{k:"rgirdle",x,y,vx:0,vy:0,life:.6,sz:.75*s,w:Math.max(1,1.4*k),rot:fxR(0,.4)});
      ring(6,a=>fxAdd(L,{k:"rfacet",x:x+Math.cos(a)*s*.4,y:y+Math.sin(a)*s*.4,vx:Math.cos(a)*120*k,vy:Math.sin(a)*120*k,dr:3,life:fxR(.45,.7),sz:fxR(2.6,4.2)*k,rot:a,vr:0}));
      return fxGo()}
    if(ld==="egrow"){
      ring(7,a=>fxAdd(L,{k:"espike",x:x+Math.cos(a)*s*.32,y:y+Math.sin(a)*s*.32,vx:0,vy:0,life:fxR(.75,1.05),a,len:fxR(.45,.95)*s,w:fxR(2.2,3.6)*k}));
      ring(6,a=>fxAdd(L,{k:"ecol",x:x+Math.cos(a)*s*.4,y:y+Math.sin(a)*s*.4,vx:Math.cos(a)*90*k,vy:Math.sin(a)*90*k-70*k,ay:300*k,dr:.8,life:fxR(.5,.8),sz:fxR(1.8,2.8)*k,rot:fxR(-.4,.4),vr:fxR(-2,2)}));
      for(let i=0;i<5;i++)fxSpawn(L,"emote",x,y,0,0,s*1.6);
      return fxGo()}
    if(ld==="sstar"){const r=fxR(0,1),vr=Math.random()<.5?.9:-.9;
      for(let i=0;i<6;i++)fxAdd(L,{k:"rray",x,y,vx:0,vy:0,life:.95,a:i/6*TAU,rot:r,vr,r0:.3*s,len:1.25*s,w:1.8*k,c0:"rgba(215,230,255,.95)",c1:"rgba(60,120,255,0)"});
      fxAdd(L,{k:"sring",x,y,vx:0,vy:0,life:.6,sz:s,w:Math.max(1,2*k)});fxAdd(L,{k:"sring",x,y,vx:0,vy:0,life:.85,sz:s*.75,w:Math.max(1,1.4*k)});
      ring(6,a=>fxAdd(L,{k:"saster",x:x+Math.cos(a)*s*fxR(.8,1.2),y:y+Math.sin(a)*s*fxR(.8,1.2),vx:0,vy:0,life:fxR(.5,.9),sz:fxR(3,5)*k,rot:fxR(0,1),vr:.5}));
      return fxGo()}
    if(ld==="gfoil"){
      fxAdd(L,{k:"gsweep",x,y,vx:0,vy:0,life:.55,sz:s});
      ring(10,a=>fxAdd(L,{k:"gleaf",x:x+Math.cos(a)*s*.3,y:y+Math.sin(a)*s*.3,vx:Math.cos(a)*fxR(60,130)*k,vy:Math.sin(a)*fxR(60,130)*k-60*k,ay:90*k,dr:1.8,life:fxR(.9,1.5),sz:fxR(2.4,4.2)*k,rot:fxR(0,TAU),vr:fxR(-3,3),sw:fxR(0,TAU),sp:fxR(7,13),ph:fxR(0,TAU)}));
      for(let i=0;i<6;i++)fxSpawn(L,"gold",x,y,fxR(-200,200),fxR(-200,200),s);
      return fxGo()}
    if(ld==="mgust"){const dir=Math.random()<.5?1:-1;
      for(let i=0;i<3;i++)fxAdd(L,{k:"mswirl",x,y,vx:0,vy:0,life:.6+i*.12,sz:(.55+i*.3)*s,rot:i*2.1,dir});
      ring(7,a=>fxAdd(L,{k:"leaf",x:x+Math.cos(a)*s*.45,y:y+Math.sin(a)*s*.45,vx:(-Math.sin(a)*dir*150+Math.cos(a)*40)*k,vy:(Math.cos(a)*dir*150+Math.sin(a)*40)*k,ay:20*k,dr:2,life:fxR(.8,1.2),sz:fxR(4,6)*k,rot:fxR(0,TAU),vr:fxR(-5,5),sw:fxR(0,TAU),col:fxPick(["#5fd39a","#8ff0c8","#bff5df"])}));
      return fxGo()}
    if(ld==="pnacre"){
      fxAdd(L,{k:"pring",x,y,vx:0,vy:0,life:.7,sz:.4*s,grow:.9*s,w:Math.max(1.5,3*k),rot:fxR(0,TAU)});fxAdd(L,{k:"pring",x,y,vx:0,vy:0,life:1,sz:.3*s,grow:.55*s,w:Math.max(1,2*k),rot:fxR(0,TAU)});
      ring(6,a=>fxAdd(L,{k:"pearl",x:x+Math.cos(a)*s*.4,y:y+Math.sin(a)*s*.4,vx:Math.cos(a)*150*k,vy:Math.sin(a)*150*k,dr:3.2,life:fxR(.8,1.2),sz:fxR(2.4,3.8)*k}));
      for(let i=0;i<4;i++)fxSpawn(L,"pbub",x,y,0,0,s*1.4);
      return fxGo()}
    if(ld==="mcrack"){
      ring(5,a=>{const pts=[];let r=.35*s,an=a;for(let i=0;i<6;i++){r+=fxR(.12,.24)*s;an+=fxR(-.35,.35);pts.push([Math.cos(an)*r,Math.sin(an)*r])}fxAdd(L,{k:"mcrk",x,y,vx:0,vy:0,life:fxR(1.1,1.5),pts,w:Math.max(1,1.6*k)})});
      ring(8,a=>fxAdd(L,{k:"mchip",x:x+Math.cos(a)*s*.35,y:y+Math.sin(a)*s*.35,vx:Math.cos(a)*fxR(80,170)*k,vy:Math.sin(a)*fxR(80,170)*k-90*k,ay:460*k,dr:.5,life:fxR(.45,.75),sz:fxR(1.8,3.2)*k,rot:fxR(0,TAU),vr:fxR(-12,12),col:fxPick(["#d8d3c8","#bdb7ab","#8f8a80"])}));
      for(let i=0;i<6;i++)fxSpawn(L,"dust",x,y,fxR(-150,150),fxR(-150,150),s);
      return fxGo()}
    return base(L,fx,x,y,s)}}
}
/* ===== 주사위 효과 리메이크 2 (2026-12-07): 별·초신성·빅뱅이 모두 "퍼지는 고리"였다. 별 = 별똥별이 주사위로 떨어짐, 빅뱅 = 한 점에서 소용돌이 은하가 풀려 나감, 초신성 = 충격파 고리(그대로) ===== */
if(typeof fxDraw==="function"&&typeof fxBurst==="function"&&typeof SKIN==="object"&&SKIN.stars){
  SKIN.stars.land="mshower";if(SKIN.bigbang)SKIN.bigbang.land="bang2";
  {const base=fxDraw;fxDraw=function(x,p){if(p.k!=="mstreak")return base(x,p);
    const f=p.t/p.life,l=p.len*(1-f*.3),n=Math.hypot(p.vx,p.vy)||1,ux=p.vx/n,uy=p.vy/n;x.save();x.globalCompositeOperation="lighter";x.globalAlpha=f<.8?1:1-(f-.8)/.2;
    const g=x.createLinearGradient(p.x,p.y,p.x-ux*l,p.y-uy*l);g.addColorStop(0,"rgba(255,255,255,1)");g.addColorStop(1,"rgba(160,150,255,0)");x.strokeStyle=g;x.lineWidth=p.w;x.lineCap="round";x.beginPath();x.moveTo(p.x,p.y);x.lineTo(p.x-ux*l,p.y-uy*l);x.stroke();x.restore()}}
  {const base=fxBurst;fxBurst=function(L,fx,x,y,s){const sk=SKIN[fx],k=s/40,ld=sk&&sk.land;
    if(ld==="mshower"){
      for(let i=0;i<5;i++){const life=fxR(.22,.5),ox=-fxR(1.1,1.9)*s+fxR(-.3,.3)*s,oy=-fxR(1.3,2.1)*s,tx=x+fxR(-.3,.3)*s,ty=y+fxR(-.3,.3)*s;
        fxAdd(L,{k:"mstreak",x:tx+ox,y:ty+oy,vx:-ox/life,vy:-oy/life,life,len:fxR(.7,1.2)*s,w:Math.max(1,fxR(1.4,2.4)*k)})}
      for(let i=0;i<7;i++){const a=fxR(0,6.283);fxSpawn(L,"star",x+Math.cos(a)*s*.35,y+Math.sin(a)*s*.35,Math.cos(a)*400,Math.sin(a)*400,s,sk.col)}
      return fxGo()}
    if(ld==="bang2"){const dir=Math.random()<.5?1:-1;
      fxAdd(L,{k:"flash",x,y,vx:0,vy:0,life:.22,sz:.9*s});fxAdd(L,{k:"bbwave",x,y,vx:0,vy:0,life:.8,sz:.15*s,grow:1.5*s,w:2.2});
      for(let arm=0;arm<2;arm++)for(let i=0;i<14;i++){const t=i/14,a=arm*Math.PI+t*3.6*dir+fxR(-.12,.12),sp=(70+t*230)*k;   // two arms: the further along the arm, the faster outward, with a sideways push so the arms wind
        fxAdd(L,{k:"bbmat",x:x+Math.cos(a)*s*.15,y:y+Math.sin(a)*s*.15,vx:Math.cos(a)*sp-Math.sin(a)*dir*90*k,vy:Math.sin(a)*sp+Math.cos(a)*dir*90*k,dr:2.1,life:fxR(.8,1.3),sz:fxR(1,2.1)*k,rot:fxR(0,6.283),vr:fxR(-2,2)})}
      return fxGo()}
    return base(L,fx,x,y,s)}}
}
/* 용의 화산 테마는 이 파일에서 뒤늦게 등록된다. 페이지가 열릴 때의 첫 적용(applySiteTheme)은 그보다 앞이라, 화산을 쓰는 사람은 새로 열 때마다 기본 화면이 먼저 보였다(로그인 정보가 올 때까지, 로그인 안 했으면 계속). 등록 뒤에 한 번 더 적용한다. */
try{if(store.get("yd-site-mine")==="volcano"&&ST.key!=="volcano")applySiteTheme("volcano")}catch(e){}
/* ---------- 일일·주간 퀘스트 (rw2-src/quest.js) ----------
   무엇이 오늘·이번 주 퀘스트인지, 얼마나 했는지, 포인트를 줄지는 전부 서버가 정한다(yacht-dice-quests.sql: quests, quest_claim).
   여기는 보여 주고 "받기"를 누르는 것만 한다. 서버에 함수가 아직 없으면 패널은 아예 나오지 않는다. */
const QST={data:null,busy:false,at:0,uid:undefined,home:false};
const QST_PAGE={yacht:"yacht",rogue:"yacht",onecard:"onecard",raid:"raid"},QST_URL={yacht:"../yacht-dice/",onecard:"../onecard/",raid:"../raid/"},QST_GO={yacht:"요트 다이스로",rogue:"요트 로그라이크로",onecard:"원카드로",raid:"주사위 원정대로"};
function qstBox(){
  let b=$("questBox");if(b)return b;const me=document.querySelector("#home .me-card");if(!me)return null;
  b=document.createElement("div");b.id="questBox";b.className="panel stack a-quest";b.hidden=true;me.after(b);
  b.addEventListener("click",e=>{const t=e.target.closest("[data-qc]");if(t)qstClaim(t.dataset.qc)});
  return b;
}
async function qstLoad(force){
  if(!ACC.sb||QST.busy)return;if(!force&&Date.now()-QST.at<45000)return;QST.busy=true;QST.at=Date.now();
  try{const r=await ACC.sb.rpc("quests");QST.data=r&&!r.error&&r.data&&Array.isArray(r.data.list)?r.data:null}catch(e){QST.data=null}finally{QST.busy=false}
  qstRender();
}
function qstRow(q){
  const cur=Math.min(+q.cur||0,q.goal),done=cur>=q.goal,pg=QST_PAGE[q.grp],here=typeof ACH_GAME==="string"?ACH_GAME:"";
  const go=pg&&pg!==here&&!done?`<a href="${QST_URL[pg]}">${QST_GO[q.grp]} →</a>`:"";
  const btn=q.claimed?"<span>받음 ✓</span>":!ACC.uid?"":done?`<button class="btn small" type="button" data-qc="${esc(q.id)}">받기</button>`:`<span>${cur} / ${q.goal}</span>`;
  return`<li class="${q.claimed?"got":done?"done":""}"><span class="qn">${esc(q.name)}${go}<small>${esc(q.descr)}</small></span><span class="qr"><b>+${q.pts}P</b>${btn}</span><span class="qb"><i style="width:${Math.round(cur/q.goal*100)}%"></i></span></li>`;
}
function qstRender(){
  const b=qstBox();if(!b)return;const d=QST.data;if(!d||!d.list.length){b.hidden=true;return}
  const day=d.list.filter(q=>q.scope==="d"),wk=d.list.filter(q=>q.scope==="w"),left=d.list.filter(q=>!q.claimed&&(+q.cur||0)>=q.goal).length;
  b.hidden=false;
  b.innerHTML=`<div class="card-h"><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18l-6-4-6 4z"/><path d="m9.500 9 2 2 3.500-4"/></svg></span><h2>퀘스트${left?` <small style="font-size:13px;color:var(--accent)">받을 보상 ${left}개</small>`:""}</h2></div>
    <div class="qh"><span>오늘의 퀘스트</span><small>매일 0시에 바뀌어요</small></div><ul>${day.map(qstRow).join("")}</ul>
    <div class="qh"><span>이번 주 퀘스트</span><small>월요일 0시에 바뀌어요</small></div><ul>${wk.map(qstRow).join("")}</ul>
    <p class="note qnote">${ACC.uid?"다 채운 퀘스트는 받기를 눌러야 포인트가 들어와요. 판이 끝난 뒤 조금 있다가 반영돼요.":"로그인하면 퀘스트를 채우고 포인트를 받을 수 있어요."}</p>`;
}
async function qstClaim(id){
  if(!ACC.sb||!ACC.uid||QST.busy)return;QST.busy=true;let r=null;
  try{r=await ACC.sb.rpc("quest_claim",{p_id:id})}catch(e){}finally{QST.busy=false}
  const d=r&&!r.error&&r.data;
  if(d&&d.ok){toast(d.dup?"이미 받은 퀘스트예요.":`퀘스트 완료! +${d.pts}P`);try{if(!$("shop").hidden)loadShop()}catch(e){}}
  else toast("아직 받을 수 없어요. 잠시 뒤에 다시 눌러 주세요.");
  qstLoad(true);
}
// reload when the account changes, and each time the home screen comes back (a game just ended)
setInterval(()=>{
  const uid=ACC.uid||null,home=!$("home").hidden;
  if(ACC.sb&&QST.uid!==uid){QST.uid=uid;QST.at=0;qstLoad(true)}
  else if(home&&!QST.home)qstLoad(false);
  QST.home=home;
},1500);
try{if(window.__yd)window.__yd.quest={load:qstLoad,render:qstRender,get data(){return QST.data},set data(v){QST.data=v;qstRender()}}}catch(e){}
/*RW2-JS-END*/
/*S3-JS-BEGIN*/
/* ---- 3D 게임과 같은 첫 화면 구성(html.s3: 요트 로그라이크 ?rg=1, 주사위 원정대). 그림체는 그대로 둡니다. ---- */
function s3on(){return document.documentElement.classList.contains("s3")}
function s3rg(){return document.documentElement.classList.contains("s3rg")}
(function(){
  if(!s3on())return;
  const home=$("home");
  const back=document.createElement("a");back.className="s3back";back.href="/";back.textContent="← 게임 라운지";home.prepend(back);
  if(s3rg()){
    document.title="요트 로그라이크";
    const h1=document.querySelector("header .brand h1");if(h1)h1.innerHTML="<small>Yacht Roguelike</small>요트 로그라이크";
    /* 친구 목록의 '관전하기'로 오면(?rgw=친구 접속 키&rgn=이름) 그 친구의 항해를 바로 지켜봐요 */
    try{const q=new URLSearchParams(location.search),c=q.get("rgw"),n=(q.get("rgn")||"").slice(0,12);
      if(c&&/^[A-Za-z0-9_-]{4,40}$/.test(c)&&typeof rgwOpen==="function"){
        q.delete("rgw");q.delete("rgn");history.replaceState(null,"",location.pathname+"?"+q.toString()+location.hash);
        let k=0;const go=()=>{if(RG.on||mode)return;if(!ACC.sb||!LC.ch||document.documentElement.classList.contains("pvlock")){if(k++<60)setTimeout(go,500);else toast("친구의 항해에 연결하지 못했어요.");return}rgwOpen(c,n)};
        setTimeout(go,800)}}catch(x){}
  }else{
    const hero=document.querySelector("#home .hero > div"),h1=document.querySelector("header .brand h1");
    if(hero&&h1){const t=document.createElement("h2");t.className="s3title";t.textContent=(h1.lastChild&&h1.lastChild.textContent||"").trim()||document.title;hero.prepend(t)}
  }
  /* 계정 줄에 '친구' 버튼(받은 요청 수 표시). 떠 있는 친구 버튼 대신이에요. */
  const base=acctUI;
  acctUI=function(){
    base();
    const acts=document.querySelector("#acctBox .acts");if(!acts||!ACC.uid)return;
    let b=acts.querySelector('[data-a="fr"]');
    if(!b){b=document.createElement("button");b.type="button";b.className="btn ghost small";b.dataset.a="fr";acts.insertBefore(b,acts.children[1]||null)}
    const n=(typeof FR==="object"&&FR.inc)?FR.inc.length:0,h="친구"+(n?` <span class="s3dot">${n>9?"9+":n}</span>`:"");
    if(b.innerHTML!==h)b.innerHTML=h;
  };
  $("acctBox").addEventListener("click",e=>{const b=e.target.closest('[data-a="fr"]');if(!b)return;try{FR.open?frClose():frOpen()}catch(x){}});
  setInterval(()=>{try{acctUI()}catch(x){}},4000);
  /* 채팅: 오른쪽 아래 버튼으로 라운지 채팅 카드를 열고 닫아요 */
  const cb=document.createElement("button");cb.id="s3Chat";cb.type="button";cb.className="btn";cb.innerHTML='<span>채팅</span><b class="n" hidden></b>';
  document.body.append(cb);let seen=0;
  const cnt=()=>{try{return LC.msgs.length}catch(x){return 0}};
  cb.onclick=()=>{const on=document.documentElement.classList.toggle("s3chat");seen=cnt();cb.querySelector(".n").hidden=true;cb.querySelector("span").textContent=on?"닫기":"채팅";
    if(on)setTimeout(()=>{const m=$("lcMsgs");if(m)m.scrollTop=m.scrollHeight;const i=$("lcInput");if(i&&!i.disabled&&matchMedia("(pointer:fine)").matches)i.focus()},30)};
  setTimeout(()=>{seen=cnt()},4000);
  setInterval(()=>{if(document.documentElement.classList.contains("s3chat")){seen=cnt();return}const d=cnt()-seen,n=cb.querySelector(".n");if(d>0){n.hidden=false;n.textContent=d>99?"99+":d}},1500);
})();
/*S3-JS-END*/
/*OPS-JS-BEGIN*/
/* ---------- ops: settings, my-turn cue, faster effects, "are you sure", opinions, error reports, usage counts ----------
   Shared by the four games (pasted into the yacht page by ops-src/paste.py; the card games inherit it).
   What is sent to the server, and what never is:
   - an error: its text and place, page version, screen size, browser kind, which game and screen, and a random
     number made just for this (yd-eid). Never the account, the nickname, chat, the table code or the device/seat id.
   - usage: "+1" to today's count of visits / games started / games finished for this game, split by mode (people / bot /
     alone / roguelike), kind of device (pc / android / ios / kakao in-app / other), number of people (1..4, 5+) and, for a
     finished game, how long it took (short / medium / long). Totals only: nothing about who, no device number, no browser
     version, no screen size, no table code.
   - an opinion: the text the person wrote, plus version, screen size, browser kind, game and screen.
   Test pages (?cid=zz…) send nothing unless ?ops is added, and then only as game "zztest". */
const OPS_Q=new URLSearchParams(location.search),OPS_TEST=/^zz/.test(OPS_Q.get("cid")||"")||/^(localhost|127\.0\.0\.1|)$/.test(location.hostname);   // test pages: a zz device id, or a page opened from this computer
const opsOn=()=>!!ACC.sb&&(!OPS_TEST||OPS_Q.has("ops"));
const opsGame=()=>OPS_TEST?"zztest":ACH_GAME;
function opsVer(){try{return APP_VER}catch(e){return"unknown"}}
// lounge "who is here" list: someone on a roguelike voyage is shown as such (the list is refreshed when the voyage starts or ends)
function opsOnVoyage(){try{return typeof RG!=="undefined"&&!!RG.on}catch(e){return false}}
try{if(window.__yd)window.__yd.lcInfo=()=>lcTrackInfo()}catch(e){}
let opsRgWas=false;setInterval(()=>{const on=opsOnVoyage();if(on!==opsRgWas){opsRgWas=on;try{lcTrack()}catch(e){}}},700);
function opsScreen(){try{if(typeof RG!=="undefined"&&RG.on)return"rogue"}catch(e){}return !mode||!G?"home":G.phase==="lobby"?"lobby":G.phase==="over"?"over":"game"}
function opsBr(){
  const u=navigator.userAgent;let b="기타",m;
  if(/KAKAOTALK/i.test(u))b="카카오톡";else if((m=/SamsungBrowser\/(\d+)/.exec(u)))b="삼성 인터넷 "+m[1];else if((m=/Whale\/(\d+)/.exec(u)))b="Whale "+m[1];
  else if((m=/Edg(?:e|A|iOS)?\/(\d+)/.exec(u)))b="Edge "+m[1];else if((m=/(?:Chrome|CriOS)\/(\d+)/.exec(u)))b="Chrome "+m[1];
  else if((m=/Firefox\/(\d+)/.exec(u)))b="Firefox "+m[1];else if((m=/Version\/(\d+).*Safari/.exec(u)))b="Safari "+m[1];
  return b+" · "+(/Android/.test(u)?"Android":/iPhone|iPad|iPod/.test(u)?"iOS":/Windows/.test(u)?"Windows":/Mac OS X/.test(u)?"Mac":/Linux/.test(u)?"Linux":"기타");
}
// a random number only for error reports: not the seat id, not the account
function opsDev(){let d=store.get("yd-eid");if(!d||!/^[a-z0-9]{10}$/.test(d)){d=Array.from(crypto.getRandomValues(new Uint8Array(10)),b=>(b%36).toString(36)).join("");store.set("yd-eid",d)}return OPS_TEST?"zz"+d.slice(2):d}

/* ----- settings (kept on this device) ----- */
const OPT={fast:store.get("yd-fast")==="on",ask:store.get("yd-ask")!=="off",vib:store.get("yd-vib")!=="off",bg:store.get("yd-bgmove")!=="off"};
const opsFast=()=>OPT.fast;
function optPaint(){
  document.documentElement.classList.toggle("fast",OPT.fast);
  $("optFast").checked=OPT.fast;$("optAsk").checked=OPT.ask;$("optVib").checked=OPT.vib;$("optBg").checked=OPT.bg;
}
function optOpen(){optPaint();try{$("optErr").checked=store.get("yd-errok")==="on"}catch(e){}try{opsBlockList()}catch(e){}$("opts").hidden=false}
{
  const card=ACH_GAME!=="yacht";
  $("optVibRow").hidden=!card||typeof navigator.vibrate!=="function";
  $("optFastNote").textContent=card?"카드가 움직이는 장면이 빨리 지나가요. 제한 시간과 규칙, 판 사이 쉬는 시간은 그대로예요.":"내 주사위가 더 빨리 굴러요. 구르는 동안 판을 누르면 바로 결과를 봐요. 나온 눈과 규칙은 그대로예요.";
  $("optAskNote").textContent=ACH_GAME==="yacht"?"0점을 적게 되는 칸을 누르면 한 번 더 물어봐요.":ACH_GAME==="holdem"?"올인하기 전에 한 번 더 물어봐요.":ACH_GAME==="blackjack"?"칩을 전부 걸기 전에 한 번 더 물어봐요.":"되돌릴 수 없는 큰 결정 앞에서 한 번 더 물어봐요.";
  if(ACH_GAME==="onecard")$("optAsk").closest("li").hidden=true;   // nothing to ask about in 원카드 yet
  const bar=document.querySelector("header .soundbar");
  if(bar){const b=document.createElement("button");b.id="optBtn";b.type="button";b.className="btn ghost small vbtn";b.setAttribute("aria-haspopup","dialog");b.setAttribute("aria-label","설정");b.title="설정 · 의견 보내기";
    b.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="pointer-events:none"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/></svg>';
    b.onclick=optOpen;bar.appendChild(b)}
  const set=(k,key,el,after)=>{el.addEventListener("change",()=>{OPT[k]=el.checked;store.set(key,el.checked?"on":"off");optPaint();if(after)after()})};
  set("fast","yd-fast",$("optFast"));set("ask","yd-ask",$("optAsk"));set("vib","yd-vib",$("optVib"));
  set("bg","yd-bgmove",$("optBg"),()=>{try{stKick()}catch(e){}});
  $("optsClose").onclick=()=>{$("opts").hidden=true};$("opts").addEventListener("click",e=>{if(e.target.id==="opts")$("opts").hidden=true});
  $("optOpn").onclick=()=>opnOpen();
  const home=$("home");if(home){const p=document.createElement("p");p.className="opsnote";p.textContent="오류 정보는 허락한 경우에만 익명으로 모아요(계정·별명·채팅은 모으지 않아요). 설정에서 언제든 바꿀 수 있어요. 불편한 점은 위쪽 ⚙ 설정의 '의견·버그 보내기'로 알려 주세요.";home.appendChild(p)}
  optPaint();
}
/* ----- background saver: the moving theme background stands still when switched off, on a low battery
   (20% or less and not charging) or when the browser asks to save data ----- */
const PWR={low:false,told:false};
function opsBgStill(){return !OPT.bg||PWR.low||(function(){try{var c=navigator.connection;return !!(c&&c.saveData);}catch(e){return false;}})()}
try{if(navigator.getBattery)navigator.getBattery().then(b=>{
  const up=()=>{const low=!b.charging&&b.level<=.2;if(low===PWR.low)return;PWR.low=low;
    if(low&&OPT.bg&&!PWR.told&&document.documentElement.dataset.site){PWR.told=true;toast("배터리가 적어서 배경 움직임을 멈췄어요.")}
    try{stKick()}catch(e){}};
  b.addEventListener("levelchange",up);b.addEventListener("chargingchange",up);up()},()=>{})}catch(e){}

/* ----- "are you sure?" before a big decision. Only asks; what happens after "네" is exactly what the button did before ----- */
let askRes=null;
function askSure(text,yes){
  if(!OPT.ask)return Promise.resolve(true);
  if(askRes){askRes(false);askRes=null}
  $("askText").textContent=text;$("askYes").textContent=yes||"네";$("ask").hidden=false;setTimeout(()=>$("askNo").focus(),30);
  return new Promise(r=>{askRes=r});
}
function askDone(v){$("ask").hidden=true;const r=askRes;askRes=null;if(r)r(v)}
$("askYes").onclick=()=>askDone(true);$("askNo").onclick=()=>askDone(false);
$("ask").addEventListener("click",e=>{if(e.target.id==="ask")askDone(false)});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("ask").hidden){e.stopPropagation();askDone(false)}},true);
// yacht: a box that would score 0 (my own click only; the bot and the rules do not come through here)
function opsPick(cid,c){
  let pts=1;try{const b=boardOf(cid);if(b&&!b.rolling&&b.rolls>=1&&b.scores[c]===null&&isMine(cid))pts=calc(b.dice,c)}catch(e){}
  if(pts!==0){pick(cid,c);return}
  const rid0=(boardOf(cid)||{}).rollId;
  askSure(`'${CATS[c][0]}' 칸에 0점을 적어요. 한 번 적으면 바꿀 수 없어요. 적을까요?`,"0점 적기").then(ok=>{const b=boardOf(cid);if(ok&&b&&b.rollId===rid0)pick(cid,c)});
}

/* ----- my turn (card games): light around the screen, a short buzz, a counter for the last seconds, and the tab title
   while the page is in the background. The sound was already there. ----- */
const TURN={on:false,title:""};
function opsMyTurn(){
  try{
    if(ACH_GAME==="yacht"||!G||G.phase!=="play"||!G.st||!mode)return null;
    const st=G.st;if(!G.players.some(p=>p.cid===myCid)||(st.out&&st.out[myCid]))return null;
    const on=ACH_GAME==="onecard"?st.turn===myCid:ACH_GAME==="holdem"?st.phase==="bet"&&st.turn===myCid:
      (st.phase==="turn"&&st.turn===myCid)||(st.phase==="bet"&&Array.isArray(st.order)&&st.order.includes(myCid)&&!(st.bets&&st.bets[myCid]));
    return on?{left:st.dl?st.dl-Date.now():null}:null;
  }catch(e){return null}
}
setInterval(()=>{
  const t=opsMyTurn(),on=!!t,low=on&&t.left!==null&&t.left<=10000,root=document.documentElement;
  root.classList.toggle("myturn",on);root.classList.toggle("turnlow",low);
  if(low)$("turnPill").textContent="내 차례 · "+Math.max(0,Math.ceil(t.left/1000))+"초";
  const bar=$("tgBar");if(bar)bar.classList.toggle("low",low);
  if(on&&!TURN.on&&OPT.vib){try{if(navigator.vibrate)navigator.vibrate([70,50,70])}catch(e){}}
  if(on&&document.hidden){if(!TURN.title){TURN.title=document.title;document.title="● 내 차례예요! — "+TURN.title}}
  else if(TURN.title){document.title=TURN.title;TURN.title=""}
  TURN.on=on;
},250);
// yacht: while my thrown dice are still rolling, a tap on the tray shows the result at once (the dice were already decided)
document.addEventListener("pointerdown",e=>{try{
  if(typeof views==="undefined"||typeof busy==="undefined"||!busy.get(myCid))return;
  const v=views.get(myCid);if(!v||!v.anim||v.anim.live||!v.tray.contains(e.target))return;
  clearTimeout(v.busyT);busy.set(myCid,false);v.anim.finish();
}catch(_){}},true);

/* ----- opinions ----- */
function opnMeta(){return{p_game:opsGame(),p_screen:opsScreen(),p_ver:opsVer(),p_vw:innerWidth|0,p_vh:innerHeight|0,p_br:opsBr()}}
const OPS_GN={yacht:"요트 다이스",onecard:"원카드",blackjack:"블랙잭",holdem:"텍사스 홀덤",zztest:"테스트"},OPS_SN={home:"첫 화면",lobby:"대기실",game:"게임 중",over:"결과 화면",rogue:"로그라이크"};
/* One way to send an opinion or a bug report, from any screen: the screen as it was when the button was pressed is attached
   (it can be removed), photos can be added, and it goes to the operator only — or, if the box is ticked, to the public board. */
const OPN={files:[],busy:false,last:0};
// the page as it looks now, as a jpeg: the document is copied into an SVG image (styles are all inside the page; each canvas shows its picture as a background)
async function opsShot(){
  try{
    const W=innerWidth,H=innerHeight,root=document.documentElement,doc=root.cloneNode(true);
    const src=root.querySelectorAll("canvas"),dst=doc.querySelectorAll("canvas");
    src.forEach((c,i)=>{const d=dst[i];if(!d)return;try{if(c.width&&c.height)d.setAttribute("style",(c.getAttribute("style")||"")+";background:url("+c.toDataURL("image/png")+") 0 0/100% 100% no-repeat")}catch(e){}});
    doc.querySelectorAll("script,link,iframe,audio,video,noscript,object,embed").forEach(e=>e.remove());
    doc.querySelectorAll("img").forEach(e=>{if(!/^data:/.test(e.getAttribute("src")||""))e.removeAttribute("src")});
    const lv=root.querySelectorAll("input,textarea"),cv=doc.querySelectorAll("input,textarea");
    lv.forEach((e,i)=>{const d=cv[i];if(!d)return;if(e.type==="password"){d.setAttribute("value","");return}if(e.tagName==="TEXTAREA")d.textContent=e.value;else if(e.type==="checkbox"||e.type==="radio"){if(e.checked)d.setAttribute("checked","");else d.removeAttribute("checked")}else d.setAttribute("value",e.value)});
    const body=doc.querySelector("body");if(body&&scrollY)body.style.marginTop=(-scrollY)+"px";
    const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("width",W);svg.setAttribute("height",H);
    for(const a of root.attributes)if(a.name!=="xmlns")try{svg.setAttribute(a.name,a.value)}catch(e){}   // theme classes on the page root must also be on the picture's root
    const fo=document.createElementNS("http://www.w3.org/2000/svg","foreignObject");fo.setAttribute("width","100%");fo.setAttribute("height","100%");fo.appendChild(doc);svg.appendChild(fo);
    const url="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(new XMLSerializer().serializeToString(svg));
    const img=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=url;setTimeout(no,6000)});
    const k=Math.min(2,Math.max(1,devicePixelRatio||1),1600/Math.max(W,H)),c=document.createElement("canvas");c.width=Math.round(W*k);c.height=Math.round(H*k);
    const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);
    return await new Promise(r=>c.toBlob(b=>r(b&&b.size>3000?b:null),"image/jpeg",.8));
  }catch(e){return null}
}
function opnThumbs(){
  $("opnThumbs").innerHTML=OPN.files.map((f,i)=>`<div class="th${f.auto?" auto":""}"><img src="${f.url}" alt="${f.auto?"자동으로 담은 화면":"붙인 사진 "+(i+1)}">${f.auto?'<span class="cap">방금 화면</span>':""}<button type="button" data-rm="${i}" aria-label="빼기">×</button></div>`).join("");
  $("opnFileBtn").style.display=OPN.files.length>=4?"none":"";
  $("opnShotNote").textContent=OPN.files.some(f=>f.auto)?"화면에 보이던 별명·채팅도 그대로 담겨요. 빼려면 ×를 눌러요.":OPN.files.length?OPN.files.length+"/4장":"";
}
function opnClear(){for(const f of OPN.files)URL.revokeObjectURL(f.url);OPN.files=[];opnThumbs()}
function opnPaint(){const pub=$("opnPub").checked;$("opnAnonRow").hidden=!(pub&&ACC.uid);const m=opnMeta();
  $("opnMeta").textContent=`같이 보내는 정보: ${OPS_GN[m.p_game]||m.p_game} · ${OPS_SN[m.p_screen]||m.p_screen} · 버전 ${m.p_ver} · 화면 ${m.p_vw}×${m.p_vh} · ${m.p_br}`+(pub?" (게시판 글 끝에 붙어요)":"")}
// shot: take a picture of the screen first (the dialogs that are open now are closed before it). pub: start with the public box ticked.
async function opnOpen(o){
  o=o||{};if(!$("opn").hidden)return;
  $("opts").hidden=true;OPN.meta=opnMeta();opnClear();
  if(o.shot!==false){await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const b=await opsShot();if(b)OPN.files.push({blob:b,url:URL.createObjectURL(b),auto:true})}
  $("opnPub").checked=!!o.pub;$("opnMsg").textContent="";opnThumbs();opnPaint();$("opn").hidden=false;setTimeout(()=>$("opnBody").focus(),30);
}
$("opnPub").onchange=opnPaint;
$("opnThumbs").addEventListener("click",e=>{const b=e.target.closest("button[data-rm]");if(!b)return;const f=OPN.files.splice(+b.dataset.rm,1)[0];if(f)URL.revokeObjectURL(f.url);opnThumbs()});
$("opnFile").addEventListener("change",async e=>{const list=[...e.target.files].filter(f=>/^image\//.test(f.type));e.target.value="";
  for(const f of list){if(OPN.files.length>=4){toast("사진은 4장까지 붙일 수 있어요.");break}try{const blob=await shrinkImage(f);if(!blob)throw 0;OPN.files.push({blob,url:URL.createObjectURL(blob)})}catch(err){toast("이 사진은 열 수 없어요.")}}
  opnThumbs()});
$("opnBoard").onclick=()=>{$("opn").hidden=true;openBoard("feedback")};
const opnName=()=>"u/"+Date.now().toString(36)+"-"+Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>(b%36).toString(36)).join("")+".jpg";
$("opnSend").onclick=async()=>{
  if(OPN.busy)return;const body=$("opnBody").value.trim(),pub=$("opnPub").checked,m=OPN.meta||opnMeta();
  if(body.length<2){$("opnMsg").textContent="내용을 적어 주세요.";$("opnBody").focus();return}
  if(!opsOn()){$("opnMsg").textContent=ACC.sb?"테스트 화면에서는 보내지 않아요.":"서버에 아직 연결되지 않았어요. 잠시 뒤에 다시 눌러 주세요.";return}
  if(Date.now()-OPN.last<20000){$("opnMsg").textContent="방금 보냈어요. 잠시 뒤에 다시 보내 주세요.";return}
  if(pub&&!ACC.admin){const why=spamWhy(body);if(why){$("opnMsg").textContent=SPAM_MSG[why];return}}
  OPN.busy=true;$("opnMsg").textContent=OPN.files.length?"사진 올리는 중…":"보내는 중…";
  try{
    if(pub){
      const urls=[];for(const f of OPN.files){const name=opnName();const {error}=await ACC.sb.storage.from("feedback").upload(name,f.blob,{contentType:"image/jpeg",upsert:false});if(error)throw error;urls.push(ACC.sb.storage.from("feedback").getPublicUrl(name).data.publicUrl)}
      const info=`\n\n(자동 정보: ${OPS_GN[m.p_game]||m.p_game} · ${OPS_SN[m.p_screen]||m.p_screen} · 버전 ${m.p_ver} · 화면 ${m.p_vw}×${m.p_vh} · ${m.p_br})`;
      const row={board:"feedback",title:body.split("\n")[0].slice(0,40),body:(body+info).slice(0,2000)};if(ACC.uid&&!$("opnAnon").checked)row.author=ACC.uid;if(urls.length)row.images=urls;
      const {error}=await ACC.sb.from("posts").insert(row);if(error)throw error;
      OPN.last=Date.now();$("opnBody").value="";opnClear();$("opn").hidden=true;toast("피드백 게시판에 올렸어요. 고맙습니다!");
    }else{
      const paths=[];for(const f of OPN.files){const name=opnName();const {error}=await ACC.sb.storage.from("reports").upload(name,f.blob,{contentType:"image/jpeg",upsert:false});if(error)throw error;paths.push(name)}
      $("opnMsg").textContent="보내는 중…";
      const {data,error}=await ACC.sb.rpc("opinion_put2",Object.assign({p_body:body.slice(0,500),p_images:paths.length?paths:null},m));if(error)throw error;
      if(data==="ok"){OPN.last=Date.now();$("opnBody").value="";opnClear();$("opn").hidden=true;toast("보냈어요. 고맙습니다!")}
      else $("opnMsg").textContent=data==="busy"?"지금은 의견이 너무 많이 들어오고 있어요. 잠시 뒤에 다시 보내 주세요.":"보내지 못했어요. 내용을 확인해 주세요.";
    }
  }catch(e){$("opnMsg").textContent="보내지 못했어요. 잠시 뒤에 다시 해 주세요."}
  OPN.busy=false;
};
// the two old ways in (home "피드백 남기기", the board's 글쓰기) now open this same form
try{const fb=$("feedbackBtn");if(fb){fb.textContent="의견·버그 보내기";fb.onclick=()=>opnOpen()}}catch(e){}
try{const bw=$("bWriteBtn"),old=bw.onclick;bw.onclick=e=>{if(BD.board==="feedback"){$("board").hidden=true;opnOpen({shot:false,pub:true})}else old.call(bw,e)}}catch(e){}
try{if(window.__yd)window.__yd.shot=()=>opsShot()}catch(e){}
$("opnClose").onclick=$("opnCancel").onclick=()=>{$("opn").hidden=true};
$("opn").addEventListener("click",e=>{if(e.target.id==="opn")$("opn").hidden=true});

/* ----- error reports ----- */
const ERR={n:0,seen:new Set(),q:[]};
// keep only what describes the bug: no host, nothing after ? or # (a table code lives there), no Korean text
// (nicknames, chat), and quoted pieces only when they look like a name in the code
function opsClean(s){
  return String(s==null?"":s).replace(/(https?:\/\/[^\s)?#]+)[?#][^\s):]*/g,"$1").replace(/https?:\/\/[^\/\s]+/g,"")
    .replace(/[ᄀ-ᇿ㄰-㆏가-힯]+/g,"□").replace(/(["'`])((?:(?!\1).){0,200})\1/g,(m,q,x)=>/^[A-Za-z0-9_$.\-]{1,40}$/.test(x)?m:q+"…"+q);
}
function opsErr(msg,src,stack){
  try{
    if(ERR.n>=5)return;
    msg=opsClean(msg).slice(0,300).trim();src=opsClean(src).slice(0,200);
    if(!msg||(/^Script error\.?$/i.test(msg)&&!/\d/.test(src)))return;   // another site's script: the browser tells us nothing
    const k=msg+"|"+src;if(ERR.seen.has(k))return;ERR.seen.add(k);ERR.n++;
    ERR.q.push({p_game:opsGame(),p_screen:opsScreen(),p_ver:opsVer(),p_msg:msg,p_src:src||null,
      p_stack:opsClean(stack).split("\n").slice(0,6).map(x=>x.trim()).join("\n").slice(0,600)||null,p_vw:innerWidth|0,p_vh:innerHeight|0,p_br:opsBr(),p_dev:opsDev()});
    opsErrFlush();
  }catch(e){}
}
function opsErrFlush(){if(!ERR.q.length||!ACC.sb)return;const okk=store.get("yd-errok");if(!opsOn()||okk==="off"){ERR.q.length=0;return}if(okk!=="on")return;   // not answered yet: the few waiting reports stay in this page until the person answers
for(const r of ERR.q.splice(0))try{ACC.sb.rpc("err_put",r).then(()=>{},()=>{})}catch(e){}}
window.addEventListener("error",e=>{if(e&&e.message)opsErr(e.message,(e.filename||"")+":"+(e.lineno||0)+":"+(e.colno||0),e.error&&e.error.stack)});
// promises: only real program errors (TypeError and the like). A server's answer ("duplicate nickname …") is not sent.
window.addEventListener("unhandledrejection",e=>{const r=e&&e.reason;if(r instanceof Error&&r.name!=="AbortError")opsErr(r.name+": "+r.message,"",r.stack)});

/* ----- usage counts: one visit a day per browser and game; a game started / finished is counted once, by the page
   that runs the table (the owner, or me in a bot game), and only when it saw the game begin ----- */
const USE={q:[],seen:(()=>{try{return JSON.parse(sessionStorage.getItem("yd-use")||"{}")}catch(e){return{}}})()};
// (a count made before the server link is ready waits in USE.q, at most 6, and goes out when the link is up)
function opsEnv(){try{const u=navigator.userAgent||"";return /KAKAOTALK/i.test(u)?"kakao":/Android/i.test(u)?"android":/iPhone|iPad|iPod/.test(u)?"ios":/Windows|Macintosh|Mac OS X|Linux|CrOS/.test(u)?"pc":"other"}catch(e){return"other"}}
// x = {mode,size,len}: which kind of game it was ("-" when not known). Only these few fixed words are sent.
function opsBump(kind,x){x=x||{};try{if(!ACC.sb){if(USE.q.length<6)USE.q.push([kind,x]);return}if(opsOn())ACC.sb.rpc("stat_bump2",{p_game:opsGame(),p_kind:kind,p_mode:x.mode||"-",p_env:opsEnv(),p_size:x.size||"-",p_len:x.len||"-"}).then(()=>{},()=>{})}catch(e){}}
// people at the table (bots are not counted) -> mode and size
function opsModeSize(){try{const ps=(G&&G.players)||[],isBot=p=>!!p.bot||/^bot/i.test(p.cid||""),hum=ps.filter(p=>!isBot(p)).length,bots=ps.length-hum,sz=n=>n>=5?"5+":String(Math.max(1,n));
  if(mode==="online")return hum>=2?{mode:"online",size:sz(hum)}:{mode:bots?"bot":"solo",size:"1"};
  if(mode==="ai")return{mode:ps.length>1||bots?"bot":"solo",size:"1"};
  return hum<=1?{mode:"solo",size:"1"}:{mode:"-",size:sz(hum)};   // one device passed around: people counted, mode unknown
 }catch(e){return{}}}
const opsLen=t0=>{if(!(t0>0))return"-";const m=(Date.now()-t0)/60000;return m<0||m>600?"-":m<=5?"s":m<=15?"m":"l"};
USE.t=(()=>{try{return JSON.parse(sessionStorage.getItem("yd-uset")||"{}")}catch(e){return{}}})();
function opsUseT(k,v){if(v)USE.t[k]=v;else delete USE.t[k];const ks=Object.keys(USE.t);if(ks.length>30)delete USE.t[ks[0]];try{sessionStorage.setItem("yd-uset",JSON.stringify(USE.t))}catch(e){}}
// roguelike voyages: a start when a new voyage is first seen, a finish when it reaches its end screen (giving up midway is not a finish)
function opsRogueUse(){try{if(typeof RG==="undefined"||!RG.on||!RG.run||!RG.run.id)return;const R=RG.run,id=String(R.id),k="rg:"+id;
  if(R.phase!=="over"){if(store.get("yd-rgst")!==id){store.set("yd-rgst",id);opsUseT(k,Date.now());opsBump("start",{mode:"rogue",size:"1"})}}
  else if(store.get("yd-rgfin")!==id){store.set("yd-rgfin",id);if(store.get("yd-rgst")===id)opsBump("finish",{mode:"rogue",size:"1",len:opsLen(USE.t[k])});opsUseT(k,0)}}catch(e){}}
setInterval(()=>{
  try{
    if(ACC.sb){opsErrFlush();for(const k of USE.q.splice(0))opsBump(k[0],k[1])}
    if(ACC.sb&&!USE.visit){USE.visit=true;const d=new Date(),day=d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate(),key="yd-vis-"+ACH_GAME;if(store.get(key)!==day||OPS_TEST){store.set(key,day);opsBump("visit")}}
    opsRogueUse();
    if(!G||!mode)return;
    const k=mode+":"+(code||""),was=USE.seen[k]||"",runs=mode!=="online"||ownerCid()===myCid;
    if(G.phase===was)return;
    // (a bot game has no waiting room: it counts when first seen. A room counts when it goes from waiting to playing.)
    if(G.phase==="play"&&(was==="lobby"||was==="over"||(mode!=="online"&&!was))&&runs){opsUseT(k,Date.now());opsBump("start",opsModeSize())}
    if(G.phase==="over"&&was==="play"&&runs){opsBump("finish",Object.assign(opsModeSize(),{len:opsLen(USE.t[k])}));opsUseT(k,0)}
    USE.seen[k]=G.phase;const ks=Object.keys(USE.seen);if(ks.length>30)delete USE.seen[ks[0]];
    try{sessionStorage.setItem("yd-use",JSON.stringify(USE.seen))}catch(e){}
  }catch(e){}
},400);

/* ----- achievements: how far along (my own list only) ----- */
const APG={meta:null,val:null,t:0};
async function opsAchLoad(){
  try{
    if(!APG.meta){const r=await ACC.sb.from("achievements").select("id,kind,metric,threshold");if(!r.error&&Array.isArray(r.data)){APG.meta={};for(const a of r.data)APG.meta[a.id]=a}}
    if(ACC.uid&&Date.now()-APG.t>20000){const r=await ACC.sb.rpc("ach_progress");if(!r.error&&r.data&&typeof r.data==="object"){APG.val=r.data;APG.t=Date.now()}}
  }catch(e){}
}
function opsAchBar(id){
  const a=APG.meta&&APG.meta[id];if(!a||a.kind!=="auto"||!a.metric||!(a.threshold>1)||!APG.val||typeof APG.val[a.metric]!=="number")return"";
  const v=Math.max(0,Math.min(a.threshold,APG.val[a.metric])),best=a.metric==="best";
  return`<span class="apg" role="img" aria-label="진행 ${v} / ${a.threshold}"><i style="width:${Math.round(v/a.threshold*100)}%"></i></span><small class="apn">${best?"내 최고 "+v+"점 / "+a.threshold+"점":v+" / "+a.threshold}</small>`;
}

/* ----- admin: errors, usage, opinions (three more tabs in the 관리 window; the server checks the admin again) ----- */
$("adminTabs").insertAdjacentHTML("beforeend",'<label><input type="radio" name="admtab" value="errors"><span>오류</span></label><label><input type="radio" name="admtab" value="usage"><span>이용 통계</span></label><label><input type="radio" name="admtab" value="opinions"><span>의견</span></label>');
function opsAdmin(tab,body,live){
  if(!["errors","usage","opinions"].includes(tab))return false;
  body.innerHTML='<p class="note">불러오는 중…</p>';
  ACC.sb.rpc(tab==="errors"?"admin_errors2":tab==="usage"?"admin_usage":"admin_opinions2",tab==="opinions"?{}:{days:14}).then(({data,error})=>{
    if(!live())return;if(error)throw error;const list=tab==="errors"?(data&&data.groups)||[]:data||[],envs=tab==="errors"?(data&&data.by_env)||[]:[];
    const envLine=a=>(a||[]).map(x=>`<span class="envc">${esc(x.br||"모름")} · ${esc(x.size||"")} <b>${x.n}건</b>${x.devices>1?` (기기 ${x.devices}대)`:""}</span>`).join("");
    if(tab==="errors")body.innerHTML=list.length?`<p class="note" style="margin:0">최근 14일 · 같은 오류끼리 묶었어요. 보내기를 허락한 사람의 것만 모여요. 계정·별명·채팅·IP는 모으지 않아요.</p>
      <div class="envbox"><b>어떤 환경에서 오류가 많이 났나</b><div class="envs">${envs.map(x=>`<span class="envc">${esc(x.br||"모름")} · ${esc(x.size||"")} <b>${x.n}건</b> (기기 ${x.devices}대, 오류 ${x.kinds}종류)</span>`).join("")}</div></div><ul class="alist">${list.map(r=>`<li>
      <div class="ah"><b>${esc(r.msg)}</b><span class="warnc">${r.n}번 · 기기 ${r.devices}대</span><span class="d">${fmtDate(r.last_at)}</span></div>
      <div>${esc(OPS_GN[r.game]||r.game)} · ${esc(OPS_SN[r.screen]||r.screen||"")} · 버전 ${esc(r.ver||"")} · 화면 ${r.vw||"?"}×${r.vh||"?"} · ${esc(r.br||"")}</div>
      <div class="envs">${envLine(r.envs)}</div>${(r.vers||[]).length>1?`<div class="note">난 버전: ${r.vers.map(esc).join(", ")}</div>`:""}${(r.envs||[]).length===1&&r.n>=3?`<div class="note"><b>이 환경에서만 났어요.</b></div>`:""}
      ${r.src?`<div class="note">${esc(r.src)}</div>`:""}${r.stack?`<details><summary>호출 위치</summary><pre class="stk">${esc(r.stack)}</pre></details>`:""}</li>`).join("")}</ul>`:'<p class="note">최근 14일 동안 모인 오류가 없어요.</p>';
    else if(tab==="usage"){
      const days=[...new Set(list.map(r=>r.day))].sort().reverse(),gs=["yacht","onecard","blackjack","holdem"],at=(d,g,k)=>{const r=list.find(x=>x.day===d&&x.game===g&&x.kind===k);return r?r.n:0};
      body.innerHTML=days.length?`<p class="note" style="margin:0">날짜별 합계 숫자만 있어요(누가 했는지는 남기지 않아요). 칸마다 방문 / 시작한 판 / 끝낸 판.</p><div id="useDetail"></div><div class="uwrap"><table class="utab"><thead><tr><th>날짜</th>${gs.map(g=>`<th>${OPS_GN[g]}</th>`).join("")}<th>합계</th></tr></thead><tbody>${days.map(d=>`<tr><td>${esc(String(d).slice(5))}</td>${gs.map(g=>`<td>${at(d,g,"visit")} / ${at(d,g,"start")} / ${at(d,g,"finish")}</td>`).join("")}<td><b>${["visit","start","finish"].map(k=>gs.reduce((s,g)=>s+at(d,g,k),0)).join(" / ")}</b></td></tr>`).join("")}</tbody></table></div>`:'<p class="note">아직 모인 숫자가 없어요.</p>';
      opsUseDetail(live);
    }else body.innerHTML=list.length?`<ul class="alist">${list.map(r=>`<li class="${r.done?"done":""}">
      <div class="ah"><b>${esc(OPS_GN[r.game]||r.game)} · ${esc(OPS_SN[r.screen]||r.screen)}</b><span class="d">${fmtDate(r.at)}${r.done?" · 읽음":""}</span></div>
      <div style="white-space:pre-wrap">${esc(r.body)}</div><div class="note">버전 ${esc(r.ver)} · 화면 ${r.vw||"?"}×${r.vh||"?"} · ${esc(r.br||"")}</div>${Array.isArray(r.images)&&r.images.length?`<div class="opimgs" data-opimgs="${esc(r.images.join(","))}"></div>`:""}
      ${r.done?"":`<div class="acts"><button class="btn ghost small" type="button" data-opdone="${r.id}">읽음 표시</button></div>`}</li>`).join("")}</ul>`:'<p class="note">아직 들어온 의견이 없어요.</p>';
  }).catch(()=>{if(live())body.innerHTML='<p class="note">불러오지 못했어요. 관리자 계정으로 로그인했는지 확인해 주세요.</p>'});
  return true;
}
$("adminBody").addEventListener("click",e=>{const b=e.target.closest("[data-opdone]");if(!b||!ACC.sb)return;ACC.sb.rpc("admin_opinion_done",{op_id:+b.dataset.opdone}).then(()=>loadAdmin(),()=>toast("처리하지 못했어요."))});

/* ----- chat bar: 방 / 라운지 switch next to the input (in a room), and lounge chat while playing 요트 로그라이크 -----
   The bar at the bottom of a room can talk to the room (as before) or to the lounge (the same chat as on the first
   screen). In the roguelike there is no room, so it is the lounge only, folded into one small button until tapped. */
const CW={to:"room",open:false,rg:false,roomNew:0};
// only the chat on screen is floated and read aloud. A room line that arrives while the bar shows the lounge is counted on the switch.
function opsRoomNew(){CW.roomNew++;opsChatPaint()}
const opsRogueOn=()=>{try{return typeof RG!=="undefined"&&!!RG.on&&!mode}catch(e){return false}};
const opsChatLounge=()=>CW.rg||CW.to==="lounge";
{
  const b=document.createElement("button");b.id="chatWhere";b.type="button";b.className="btn ghost small";b.setAttribute("aria-label","채팅 보낼 곳 고르기");
  $("chatBar").insertBefore(b,$("chatBar").firstChild);
  b.onclick=()=>{if(CW.rg){CW.open=!CW.open}else{CW.to=CW.to==="room"?"lounge":"room";CW.roomNew=0;toast(CW.to==="lounge"?"라운지 채팅으로 바꿨어요. 사이트에 있는 모두가 봐요.":"방 채팅으로 바꿨어요. 이 방 사람들만 봐요.")}
    opsChatPaint();if(!CW.rg||CW.open)$("chatInput").focus()};
}
function opsChatPaint(){
  const b=$("chatWhere"),lg=opsChatLounge(),mini=CW.rg&&!CW.open;
  document.body.classList.toggle("chatmini",mini);document.body.classList.toggle("chatlg",lg);
  b.textContent=CW.rg?(CW.open?"접기":"라운지 채팅"):lg?"라운지":"방";
  if(!CW.rg&&lg&&CW.roomNew>0){const n=document.createElement("span");n.className="cwn";n.textContent="방 새 채팅 "+(CW.roomNew>99?"99+":CW.roomNew);b.appendChild(n)}b.title=CW.rg?"라운지 채팅 열기/접기":"누르면 방 채팅 ↔ 라운지 채팅";
  b.setAttribute("aria-pressed",String(lg));
  $("chatInput").placeholder=!lg?"방 채팅 (Enter로 보내기)":!ACC.uid?"라운지 채팅은 로그인해야 칠 수 있어요":"라운지 채팅 (모두에게 보여요)";
  if(!$("chatHist").hidden)chatRenderHist();
}
// called by chatUI(): is the bar on, and in which shape
function opsChatUI(room){CW.rg=!room&&opsRogueOn();if(!CW.rg)CW.open=false;if(!room){CW.roomNew=0;if(!CW.rg)CW.to="room"}opsChatPaint();return room||CW.rg}
setInterval(()=>{if(opsRogueOn()!==CW.rg||(CW.rg&&$("chatBar").hidden))try{chatUI()}catch(e){}},400);
function opsChatSubmit(){
  if(!opsChatLounge()){chatSend();return}
  if(!ACC.uid){toast("라운지 채팅은 로그인해야 칠 수 있어요.");return}
  if(typeof BAN!=="undefined"&&BAN.info){toast("이용이 제한된 상태라 보낼 수 없어요.");return}
  lcSend($("chatInput"));
}
// a new lounge line: float it above the bar while the bar is set to the lounge
function opsLcIn(r){
  try{
    if($("chatBar").hidden||!opsChatLounge()||!r||opsBlocked(r.user_id))return;
    const d=document.createElement("div");d.className="cbub lg"+(r.user_id===ACC.uid?" mine":"");
    const b=document.createElement("b");b.textContent=maskBad(r.name||"손님");d.appendChild(b);d.insertAdjacentHTML("beforeend",msgHTML(maskBad(r.body)));
    const feed=$("chatFeed");feed.appendChild(d);while(feed.children.length>6)feed.firstChild.remove();
    setTimeout(()=>{d.classList.add("out");setTimeout(()=>d.remove(),650)},8000);
    if(r.user_id!==ACC.uid){try{if(ready())blip(880,1320,.06,.07)}catch(e){}try{ttsSay(stkSay(maskBad(r.body)))}catch(e){}}   // read aloud, like room chat, while the lounge is the chat on screen
    if(!$("chatHist").hidden)chatRenderHist();
  }catch(e){}
}
function opsLcHist(){
  const ul=$("chatHistList");$("chatHistTitle").textContent="라운지 채팅 내역";
  const ms=LC.msgs.filter(m=>!opsBlocked(m.user_id));ul.innerHTML=ms.length?ms.map(m=>{const d=new Date(m.created_at);return`<li class="${m.user_id===ACC.uid?"mine":""}"><div class="meta"><b>${esc(maskBad(m.name||"손님"))}</b><span>${d.getMonth()+1}/${d.getDate()} ${p2(d.getHours())}:${p2(d.getMinutes())}</span></div><div class="txt">${msgHTML(maskBad(m.body))}</div></li>`}).join(""):'<li class="empty">아직 대화가 없어요.</li>';
  ul.scrollTop=ul.scrollHeight;
}


/* ===== second bundle ===== */
/* ----- cards large: tap cards on the table to see them big (hold'em: the board and my two cards with my hand name;
   blackjack: a seat or the dealer; one card: the card on top of the pile). Tap anywhere to close. Display only. ----- */
document.addEventListener("click",e=>{
  const z=$("zoom");if(!z)return;
  if(!z.hidden){z.hidden=true;e.stopPropagation();return}
  const t=e.target;if(!t||!t.closest||t.closest("button,a,input,select"))return;
  const box=t.closest(".scards,.board,.dcards,#discPile");if(!box)return;
  const face=el=>[...el.querySelectorAll(".card:not(.back):not(.slot)")],copy=(to,list)=>{to.textContent="";for(const c of list){const n=c.cloneNode(true);n.classList.remove("top","under","drop","deal","win","lose");n.removeAttribute("id");n.style.removeProperty("--rot");to.appendChild(n)}};
  let a=[],b=[],cap="";
  if(ACH_GAME==="holdem"&&(box.id==="boardCards"||box.id==="myCards")){a=$("boardCards")?face($("boardCards")):[];b=$("myCards")?face($("myCards")):[];cap=($("myHandName")||{}).textContent||""}
  else if(box.id==="discPile"){const top=box.querySelector(".card.top:not(.back)");a=top?[top]:[]}
  else a=face(box);
  if(!a.length&&!b.length)return;
  copy($("zoomA"),a);copy($("zoomB"),b);$("zoomA").classList.toggle("many",a.length>3);$("zoomB").hidden=!b.length;$("zoomCap").textContent=cap;z.hidden=false;
},true);

/* ----- chat: my own hide list (kept in this browser only; the other person is not told) and a flood limit on what I receive.
   A hidden person's room chat and lounge chat are not shown and not read aloud on my screen. ----- */
const BLK={list:(()=>{try{const a=JSON.parse(store.get("yd-block")||"[]");return Array.isArray(a)?a.filter(x=>x&&typeof x.k==="string").slice(-100):[]}catch(e){return[]}})(),fl:{},flT:0};
function opsBlocked(uid,cid){if(!BLK.list.length)return false;return BLK.list.some(x=>(uid&&x.k==="u:"+uid)||(cid&&x.k==="c:"+cid))}
function opsBlockRefresh(){try{peopleShown="";peopleUI()}catch(e){}try{lcRender()}catch(e){}try{if(!$("chatHist").hidden)chatRenderHist()}catch(e){}try{opsBlockList()}catch(e){}}
function opsBlockSet(uid,cid,name,on){
  const keys=[uid?"u:"+uid:"",cid?"c:"+cid:""].filter(Boolean);if(!keys.length)return;
  BLK.list=BLK.list.filter(x=>!keys.includes(x.k));
  if(on){BLK.list.push({k:keys[0],n:String(name||"손님").slice(0,20)});if(BLK.list.length>100)BLK.list.shift()}
  store.set("yd-block",JSON.stringify(BLK.list));opsBlockRefresh();
  toast(on?`${String(name||"손님").slice(0,12)}님의 채팅을 내 화면에서 가렸어요. 설정에서 풀 수 있어요.`:"가리기를 풀었어요.");
}
function opsBlockBtn(body,uid,name){try{const b=document.createElement("button");b.className="btn ghost small";b.type="button";b.style.alignSelf="flex-start";
  const paint=()=>{b.textContent=opsBlocked(uid)?"채팅 가리기 풀기":"이 사람 채팅 가리기"};paint();b.onclick=()=>{opsBlockSet(uid,null,name,!opsBlocked(uid));paint()};body.appendChild(b)}catch(e){}}
// room chat I receive: more than 5 lines from one person within 10 seconds are not shown (the lounge has its own limit on the server)
function opsChatDrop(cid,m){
  try{
    if(opsBlocked(uidOf(cid),cid))return true;
    if(!chat.ready)return false;
    const now=Date.now(),a=BLK.fl[cid]=(BLK.fl[cid]||[]).filter(t=>now-t<10000);a.push(now);
    if(a.length>5){if(now-BLK.flT>15000){BLK.flT=now;toast("채팅이 너무 빨리 올라와서 일부를 가렸어요.")}return true}
  }catch(e){}
  return false;
}
function opsBlockList(){const ul=$("optBlk");if(!ul)return;$("optBlkBox").hidden=!BLK.list.length;
  ul.innerHTML=BLK.list.map((x,i)=>`<li><span>${esc(x.n)}</span><button class="btn ghost small" type="button" data-unblk="${i}">풀기</button></li>`).join("");
  ul.querySelectorAll("[data-unblk]").forEach(b=>b.onclick=()=>{const x=BLK.list[+b.dataset.unblk];if(x){BLK.list=BLK.list.filter(y=>y!==x);store.set("yd-block",JSON.stringify(BLK.list));opsBlockRefresh();toast("가리기를 풀었어요.")}})}

/* ----- follow a friend: my lounge presence carries my room code only while I am in a PUBLIC room without a password
   (such rooms are already in the public room list). The friends panel then shows "같이 하기". ----- */
function opsRoomCode(){try{return mode==="online"&&G&&G.pub&&!G.lock&&/^[A-Z0-9]{4}$/.test(code||"")?code:""}catch(e){return""}}
const OPS_DIR={yacht:"yacht-dice",onecard:"onecard",blackjack:"blackjack",holdem:"holdem"};
setTimeout(()=>gClosedApply(),0);
/* ----- games closed for now (switch: var CLOSED_GAMES in the page head). Links to them are taken out of the home line. ----- */
const GCLOSED=new Set((typeof CLOSED_GAMES==="string"?CLOSED_GAMES:"").split(",").filter(Boolean));
function gClosedApply(){try{for(const a of document.querySelectorAll(".homeback a")){const m=/^\.\.\/([a-z-]+)\/$/.exec(a.getAttribute("href")||""),g=m&&Object.keys(OPS_DIR).find(k=>OPS_DIR[k]===m[1]);if(g&&GCLOSED.has(g)){const pv=a.previousSibling;if(pv&&pv.nodeType===3)pv.remove();a.remove()}}}catch(e){}}
function opsFollow(uid){
  try{
    const s=frStatus(uid);if(!s.rc){toast("친구가 지금은 들어갈 수 있는 공개 방에 없어요.");frRender();return}
    if(mode){toast("지금 있는 방에서 나간 뒤에 눌러 주세요.");return}
    if(s.g===ACH_GAME){frClose();enterTable(s.rc,false);return}
    if(GCLOSED.has(s.g)){toast(`${GAME_NAME[s.g]||"그 게임"}은(는) 잠시 닫았어요.`);return}
    if(!OPS_DIR[s.g])return;
    if(!/\/$/.test(location.pathname)){toast(`친구는 ${GAME_NAME[s.g]||"다른 게임"}에 있어요. 그 게임으로 가서 코드 ${s.rc}로 들어가 주세요.`);return}   // (a local test file: no sibling game folders)
    location.href="../"+OPS_DIR[s.g]+"/?fj=1#"+s.rc;
  }catch(e){}
}
// 친구의 요트 로그라이크 항해 관전: 요트 페이지면 바로, 다른 게임이면 요트 페이지로 가서(?rg=1&rgw=) 열어요
function opsWatchRun(cid,name){
  try{
    if(!/^[A-Za-z0-9_-]{4,40}$/.test(cid||""))return;
    if(typeof rgwOpen==="function"){if(mode){toast("지금 있는 방에서 나간 뒤에 눌러 주세요.");return}if(RG.on&&!RG.watch){toast("항해를 마치거나 첫 화면으로 나간 뒤에 눌러 주세요.");return}if(RG.watch)rgwLeave();frClose();rgwOpen(cid,name);return}
    if(mode){toast("지금 있는 방에서 나간 뒤에 눌러 주세요.");return}
    location.href="../yacht-dice/?rg=1&rgw="+encodeURIComponent(cid)+"&rgn="+encodeURIComponent(String(name||"").slice(0,12));
  }catch(e){}
}
// arriving from "같이 하기" on another game's page: go straight in (a nickname is still needed; without one the code is already filled in)
function opsFollowArrive(h){
  try{
    const q=new URLSearchParams(location.search);if(!q.has("fj"))return;
    q.delete("fj");const rest=q.toString();history.replaceState(null,"",location.pathname+(rest?"?"+rest:"")+"#"+h);
    setTimeout(()=>{try{if(!mode)enterTable(h,false)}catch(e){}},1500);
  }catch(e){}
}
// my room code in presence follows the room I am in (joined, left, made public/private)
let opsRcWas="";setInterval(()=>{const rc=opsRoomCode()+(opsRoomCode()&&G?":"+G.phase:"");if(rc!==opsRcWas){opsRcWas=rc;try{lcTrack()}catch(e){}}},1000);
try{if(window.__yd)window.__yd.ops={get FR(){return FR},frRender:()=>frRender(),frOpen:()=>frOpen(),get BLK(){return BLK},get chat(){return chat},enter:(c)=>enterTable(c,false),myLook:()=>lookOfUid(ACC.uid)}}catch(e){}

/* ----- shop: try an item on for one game. Only my own screen changes: other players' pages read what I really wear
   from the server, so nothing is sent and nothing is saved. It ends when that game is over, or when I press 그만. ----- */
const TRY={it:null,st:""};const TRY_KINDS=["dice","felt","nick","title","cback","cface"];
function opsTryLook(uid,lk){try{if(TRY.it&&uid&&uid===ACC.uid)return Object.assign({},lk||{},{[TRY.it.kind]:TRY.it.data||{}})}catch(e){}return lk}
function opsTryBtn(it,own){if(!ACC.uid||own||!TRY_KINDS.includes(it.kind))return"";const on=TRY.it&&TRY.it.id===it.id;return`<button class="btn ghost small trybtn${on?" on":""}" type="button" data-try="${esc(it.id)}">${on?"입어 보는 중 · 그만":"한 판 입어 보기"}</button>`}
function opsTryRepaint(){try{renderShop()}catch(e){}try{peopleShown=""}catch(e){}try{render()}catch(e){}}
function opsTrySet(it){TRY.it=it;TRY.st=it?(G&&G.phase==="play"?"play":"wait"):"";opsTryRepaint();const c=$("tryChip");if(c){c.hidden=!it;if(it)c.firstChild.textContent="입어 보는 중: "+it.name+" "}}
$("shopBody").addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-try]");if(!b)return;
  const it=(SHOP.items||[]).find(x=>x.id===b.dataset.try);if(!it)return;
  if(TRY.it&&TRY.it.id===it.id){opsTrySet(null);toast("입어 보기를 그만뒀어요.");return}
  opsTrySet(it);toast(`'${it.name}'을(를) 한 판 동안 입어 봐요. 내 화면에서만 보이고, 다른 사람에게는 원래 모습으로 보여요.`)});
{const c=document.createElement("div");c.id="tryChip";c.hidden=true;c.innerHTML='<span></span><button type="button" class="btn ghost small">그만</button>';c.insertBefore(document.createTextNode(""),c.firstChild);document.body.appendChild(c);
 c.querySelector("button").onclick=()=>{opsTrySet(null);toast("입어 보기를 그만뒀어요.")}}
setInterval(()=>{try{
  if(!TRY.it)return;
  if(SHOP.owned&&SHOP.owned.has(TRY.it.id)){opsTrySet(null);return}   // bought it meanwhile
  const ph=mode&&G?G.phase:"";
  if(TRY.st==="wait"&&ph==="play")TRY.st="play";
  else if(TRY.st==="play"&&ph==="over")TRY.st="over";
  else if(TRY.st==="over"&&ph!=="over"){opsTrySet(null);toast("입어 보기가 끝났어요. 마음에 들면 상점에서 살 수 있어요.")}
}catch(e){}},500);

/* ----- ranking board split: by game (any of the four, from any page) and "friends only". The period tabs were already there.
   My own game with everyone keeps the old query (yacht, one card); every other choice asks rank_board. ----- */
const RK={g:ACH_GAME,fr:false};
const opsRankKey=()=>RK.g+"|"+RK.fr;
function opsRankQ(p){
  try{
    if(RK.fr&&!ACC.uid)RK.fr=false;
    if(RK.g===ACH_GAME&&!RK.fr&&(ACH_GAME==="yacht"||ACH_GAME==="onecard"))return null;
    const k=opsRankKey();
    return{k,q:Promise.resolve(ACC.sb.rpc("rank_board",{p_game:RK.g,p_period:p,p_friends:RK.fr})).then(r=>{if(r&&Array.isArray(r.data))for(const x of r.data)x.total_wins=winsOf(x.user_id);return r})};
  }catch(e){return null}
}
function opsRankPaint(){const fr=$("rFriends");if(!fr)return;fr.checked=RK.fr&&!!ACC.uid;fr.disabled=!ACC.uid;$("rFrNote").textContent=ACC.uid?"":"로그인하면 친구끼리 순위를 볼 수 있어요.";document.querySelectorAll("#rGame input").forEach(i=>i.checked=i.value===RK.g)}
{const w=$("rWins"),tabs=$("rTabs");
 if(w&&tabs){const d=document.createElement("div");d.className="rsplit";
  d.innerHTML='<div class="vstyles" id="rGame">'+["yacht","onecard","blackjack","holdem"].map(g=>`<label><input type="radio" name="rgame" value="${g}"><span>${OPS_GN[g]}</span></label>`).join("")+'</div><label class="rfr"><input type="checkbox" id="rFriends"> 친구끼리만 보기</label><span class="note" id="rFrNote"></span>';
  w.insertBefore(d,tabs);
  d.addEventListener("change",e=>{if(e.target.name==="rgame")RK.g=e.target.value;else if(e.target.id==="rFriends")RK.fr=e.target.checked;else return;opsRankPaint();try{loadRanks(rPeriod)}catch(x){}});
  opsRankPaint();new MutationObserver(()=>{if(!$("ranks").hidden)opsRankPaint()}).observe($("ranks"),{attributes:true,attributeFilter:["hidden"]})}}

/* ----- result screen: highlights of the game, the points this game gave me, and the play-again button made the biggest.
   Reads what the game already has (final list, score sheets, round history); nothing about scoring changes. ----- */
const OVR={gid:"",p0:null,pg:"",t:[]};
const OC_FEAT={oc_joker_end:"조커로 마지막 카드를 냈어요",oc_clean:"한 장도 뽑지 않고 끝냈어요",oc_quick:"다섯 차례 안에 끝냈어요",oc_comeback18:"카드를 18장 넘게 들었다가 다 냈어요",oc_comeback:"카드를 15장 넘게 들었다가 다 냈어요",oc_catch:"라스트 카드를 안 외친 사람을 잡았어요",oc_bomb15:"공격으로 15장 넘게 먹였어요",oc_attack10:"공격으로 10장 넘게 먹였어요",oc_finisher:"공격으로 상대를 파산시켰어요",oc_block:"3으로 공격을 막았어요",oc_counter3:"공격을 세 번 받아쳤어요",oc_seven5:"7을 다섯 번 냈어요",oc_king3:"K를 세 번 연달아 냈어요"};
function opsHighlights(){
  const out=[],f=(G&&G.final)||[],nm=c=>{const p=f.find(x=>x.cid===c)||(G.players||[]).find(x=>x.cid===c);return p&&p.name?p.name:"?"};
  try{
    if(ACH_GAME==="yacht"){
      const rows=f.filter(x=>!x.away).map(x=>({x,sc:(boardOf(x.cid)||{}).scores||[]}));let big=null;
      for(const r of rows){if(r.sc[11]===50)out.push(`${r.x.name}님이 요트(같은 눈 5개)를 했어요! +50`);r.sc.forEach((v,i)=>{if(i!==11&&v!=null&&(!big||v>big.v))big={v,i,n:r.x.name}})}
      for(const r of rows)if(totals(r.sc).bonus>0)out.push(`${r.x.name}님이 상단 보너스 +35를 받았어요`);
      if(big&&big.v>0)out.push(`가장 큰 한 칸: ${big.n}님 ${CATS[big.i][0]} ${big.v}점`);
      const t=rows.map(r=>r.x.t).sort((a,b)=>b-a);if(t.length>1)out.push(t[0]===t[1]?"1등과 2등이 같은 점수예요":`1등과 2등 차이는 ${t[0]-t[1]}점`);
    }else if(ACH_GAME==="onecard"){
      for(const p of f){const fs=(p.feats||[]).filter(k=>OC_FEAT[k]&&!(k==="oc_comeback"&&p.feats.includes("oc_comeback18"))&&!(k==="oc_attack10"&&p.feats.includes("oc_bomb15")));for(const k of fs.slice(0,2))out.push(`${p.name}님이 ${OC_FEAT[k]}`)}
      const most=f.filter(p=>p.rank!==1&&!p.bust).sort((a,b)=>b.cards-a.cards)[0];if(most&&most.cards>=8)out.push(`${most.name}님은 카드 ${most.cards}장을 들고 끝났어요`);
      const b=f.filter(p=>p.bust);if(b.length)out.push(`${b.map(p=>p.name).join(", ")}님이 파산했어요`);
    }else{
      const h=(G.st&&G.st.hist)||[],unit=ACH_GAME==="holdem"?"판":"라운드";let up=null,dn=null;
      h.forEach((r,i)=>{for(const c in r.d){const v=r.d[c];if(typeof v!=="number")continue;if(v>0&&(!up||v>up.v))up={v,c,i};if(v<0&&(!dn||v<dn.v))dn={v,c,i}}});
      if(up)out.push(`가장 크게 딴 ${unit}: ${nm(up.c)}님 ${up.i+1}번째 ${unit} +${up.v}칩`);
      if(dn)out.push(`가장 크게 잃은 ${unit}: ${nm(dn.c)}님 ${dn.i+1}번째 ${unit} ${dn.v}칩`);
      const s=f.slice().sort((a,b)=>a.rank-b.rank);if(s.length>1&&s[0].chips!=null)out.push(s[0].chips===s[1].chips?"1등과 2등의 칩이 같아요":`1등과 2등 차이는 ${s[0].chips-s[1].chips}칩`);
    }
  }catch(e){}
  return out.slice(0,5);
}
function opsPts(){try{if(!ACC.sb||!ACC.uid)return Promise.resolve(null);return Promise.resolve(ACC.sb.rpc("my_points")).then(r=>r&&!r.error&&r.data&&typeof r.data.balance==="number"?r.data.balance:null,()=>null)}catch(e){return Promise.resolve(null)}}
function opsGainPaint(gid,n,bal){const g=$("overGain");if(!g||OVR.gid!==gid)return;
  if(!ACC.uid){g.hidden=mode!=="online";g.className="overgain guest";g.textContent="로그인하면 판마다 기록과 포인트가 쌓여요.";return}
  if(n>0){g.hidden=false;g.className="overgain got";g.innerHTML=`<b>+${n}P</b><span>이번 판으로 받은 포인트 · 지금 ${bal}P</span>`}else g.hidden=true}
setInterval(()=>{try{
  const ph=mode&&G?G.phase:"",gid=G&&G.gid||"";
  if(ph==="play"&&OVR.pg!==gid){OVR.pg=gid;OVR.p0=null;opsPts().then(v=>{if(OVR.pg===gid)OVR.p0=v})}   // my points when the game began
  const ov=$("over");if(!ov||ov.hidden||ph!=="over"){return}
  if(OVR.gid===gid)return;OVR.gid=gid;for(const t of OVR.t)clearTimeout(t);OVR.t=[];
  let hi=$("overHi");if(!hi){hi=document.createElement("div");hi.id="overHi";$("rank").insertAdjacentElement("afterend",hi);const g=document.createElement("p");g.id="overGain";g.hidden=true;hi.insertAdjacentElement("afterend",g)}
  const hs=opsHighlights();hi.hidden=!hs.length;hi.innerHTML=hs.length?`<h3>이번 판 명장면</h3><ul>${hs.map(t=>`<li>${esc(t)}</li>`).join("")}</ul>`:"";
  opsGainPaint(gid,0,0);
  const p0=OVR.p0,ask=()=>opsPts().then(v=>{if(v!==null&&p0!==null&&v>p0)opsGainPaint(gid,v-p0,v)});
  if(ACC.uid&&OVR.pg===gid)OVR.t=[setTimeout(ask,3500),setTimeout(ask,9000),setTimeout(ask,20000)];
}catch(e){}},400);

/* ----- first screen: one big "바로 하기" under the nickname. It joins a public room that is waiting for players; if there is
   none it makes a public room, adds one bot (none in blackjack) and starts. On phones the make-a-room and enter-a-code
   panels fold behind one button (open when an invite code is in the address, or once opened). ----- */
const OQ={busy:false};
function opsQuick(){
  try{
    if(mode||OQ.busy)return;OQ.busy=true;const done=()=>{OQ.busy=false};setTimeout(done,15000);
    const rooms=(Dir.rooms||[]).filter(r=>r&&r.pub&&r.code&&!r.lock&&r.phase==="lobby"&&r.count<MAXP).sort((a,b)=>b.count-a.count);
    if(rooms.length){Promise.resolve(enterTable(rooms[0].code,false)).then(r=>{done();if(r==="ok")toast("기다리는 방에 들어갔어요. '준비'를 눌러 주세요.")},done);return}
    const pub=document.querySelector('input[name="vis"][value="pub"]');if(pub)pub.checked=true;try{paintVis()}catch(e){}if($("roomPw"))$("roomPw").value="";
    const want=ACH_GAME==="blackjack"?0:1;
    Promise.resolve(enterTable(newCode(),true)).then(r=>{
      if(r!=="ok"){done();return}
      let n=0;const t=setInterval(()=>{try{
        n++;if(n>50||!G||mode!=="online"||G.phase!=="lobby"||!isOwner()){clearInterval(t);done();return}
        if(G.players.filter(p=>p.bot).length<want){if(n%4===1)addBot();return}
        const sb=$("startBtn");if(sb&&!sb.disabled&&!sb.hidden){clearInterval(t);done();sb.click();toast(want?"봇과 바로 시작했어요. 친구는 방 코드로 들어올 수 있어요.":"바로 시작했어요. 친구는 방 코드로 들어올 수 있어요.")}
      }catch(e){clearInterval(t);done()}},300);
    },done);
  }catch(e){OQ.busy=false}
}
{const card=document.querySelector("#home .me-card"),nick=$("nick"),grid=document.querySelector("#home .home-grid");
 if(card&&nick&&grid){
  const b=document.createElement("button");b.id="quickBtn";b.type="button";b.className="btn quick";b.textContent="바로 하기";b.onclick=opsQuick;
  const n=document.createElement("p");n.className="note quicknote";n.textContent=ACH_GAME==="blackjack"?"기다리는 방이 있으면 들어가고, 없으면 바로 시작해요.":"기다리는 방이 있으면 들어가고, 없으면 봇과 바로 시작해요.";
  nick.insertAdjacentElement("afterend",b);b.insertAdjacentElement("afterend",n);
  const m=document.createElement("button");m.id="homeMore";m.type="button";m.className="btn ghost small";card.appendChild(m);
  const paint=()=>{const less=grid.classList.contains("less");m.textContent=less?"방 직접 만들기 · 코드로 입장 ▾":"방 만들기 · 코드 입장 접기 ▴";m.setAttribute("aria-expanded",String(!less))};
  const inv=/^#[A-Za-z0-9]{4}$/.test(location.hash||"");
  grid.classList.toggle("less",!(inv||OPS_Q.has("debug")||store.get("yd-homemore")==="1"));paint();
  m.onclick=()=>{const less=!grid.classList.contains("less");grid.classList.toggle("less",less);store.set("yd-homemore",less?"":"1");paint()};
 }}

// admin: pictures attached to a report live in a private store; they are shown through short-lived links only an admin can get
try{new MutationObserver(()=>{for(const d of $("adminBody").querySelectorAll("[data-opimgs]")){const list=d.dataset.opimgs.split(",").filter(x=>/^u\/[a-z0-9-]{8,40}\.jpg$/.test(x));d.removeAttribute("data-opimgs");
  if(!list.length||!ACC.sb)continue;ACC.sb.storage.from("reports").createSignedUrls(list,3600).then(r=>{for(const x of (r&&r.data)||[])if(x&&x.signedUrl){const a=document.createElement("a");a.href=x.signedUrl;a.target="_blank";a.rel="noopener";const im=document.createElement("img");im.src=x.signedUrl;im.alt="첨부 사진";a.appendChild(im);d.appendChild(a)}},()=>{})}}).observe($("adminBody"),{childList:true,subtree:true})}catch(e){}

/* ----- asking first: error reports are sent only after the person says yes (asked once on the first screen; the setting can be changed any time).
   Usage counts are date totals (game, mode, kind of device, people, length; no device number and nothing about who), and opinions are sent by hand, so they are not part of this question. ----- */
function opsErrOk(on){store.set("yd-errok",on?"on":"off");const a=$("errAsk");if(a)a.remove();try{$("optErr").checked=on}catch(e){}if(!on)ERR.q.length=0;toast(on?"고마워요! 오류가 나면 익명으로 보낼게요.":"오류 정보를 보내지 않아요. 설정에서 바꿀 수 있어요.")}
try{$("optErr").addEventListener("change",e=>opsErrOk(e.target.checked))}catch(e){}
{const grid=document.querySelector("#home .home-grid");
 if(grid&&!store.get("yd-errok")){const d=document.createElement("div");d.id="errAsk";d.className="panel errask";d.setAttribute("role","region");d.setAttribute("aria-label","오류 정보 보내기 묻기");
  d.innerHTML='<p><b>오류가 나면 오류 정보를 익명으로 보내도 될까요?</b></p><div class="row"><button class="btn small" type="button" data-ok="1">보낼게요</button><button class="btn ghost small" type="button" data-ok="0">안 보낼게요</button></div><details><summary>무엇을 보내나요?</summary><p>보내는 것: 오류 내용과 위치, 버전, 화면 크기, 브라우저 종류, 어느 게임·화면인지, 기기마다 아무렇게나 만든 번호.<br><b>계정·별명·채팅·IP는 보내지 않아요.</b> 문제를 찾아 고치는 데만 써요. 설정에서 언제든 바꿀 수 있어요.</p></details>';
  d.addEventListener("click",e=>{const b=e.target.closest("[data-ok]");if(b)opsErrOk(b.dataset.ok==="1")});grid.insertAdjacentElement("beforebegin",d)}}

try{if(window.__yd)window.__yd.opsAdmin=(t,b,l)=>opsAdmin(t,b,l)}catch(e){}

/* ----- admin, usage tab: the same counts split by mode / kind of device / number of people / length (kept since 2026-12-03) ----- */
function opsUseDetail(live){
  ACC.sb.rpc("admin_usage2",{days:14}).then(({data,error})=>{const box=$("useDetail");if(!live()||!box||error)return;const L=data||[];
    const sum=(f)=>L.filter(f).reduce((a,r)=>a+(+r.n||0),0);
    const tab=(title,col,names,kinds)=>{const keys=Object.keys(names).filter(v=>sum(r=>r[col]===v&&kinds.includes(r.kind))>0);if(!keys.length)return"";
      return `<div class="uwrap"><table class="utab"><thead><tr><th>${title}</th>${kinds.map(k=>`<th>${({visit:"방문",start:"시작한 판",finish:"끝낸 판"})[k]}</th>`).join("")}</tr></thead><tbody>${keys.map(v=>`<tr><td>${names[v]}</td>${kinds.map(k=>`<td>${sum(r=>r[col]===v&&r.kind===k)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`};
    const html=tab("모드별","mode",{online:"사람끼리",bot:"봇 상대",solo:"혼자",rogue:"요트 로그라이크","-":"모름"},["start","finish"])
      +tab("기기 종류별","env",{pc:"PC",android:"안드로이드",ios:"아이폰·아이패드",kakao:"카카오톡 안 화면",other:"그 밖"},["visit","start","finish"])
      +tab("사람 수별(봇 제외)","size",{"1":"1명","2":"2명","3":"3명","4":"4명","5+":"5명 이상","-":"모름"},["start","finish"])
      +tab("걸린 시간별","len",{s:"5분 이하",m:"5~15분",l:"15분 넘게","-":"모름"},["finish"]);
    box.innerHTML=html?`<p class="note" style="margin:10px 0 0"><b>최근 14일을 나눠 본 합계</b> · 2026-12-03 이전 날짜는 게임별 합계만 있어요.</p>${html}`:'<p class="note" style="margin:10px 0 0">모드·기기 종류별 숫자는 아직 모이지 않았어요.</p>';
  }).catch(()=>{});
}

/* ===== yacht tutorial: a first game played hand in hand (yacht only). It is a real game against the easy bot; the coach only
   watches my board and says what to press next. Nothing is forced and no rule is changed; "건너뛰기" ends it at any time. ===== */
const TUT={on:false,step:"",t:0,el:null,ring:null};
const TUT_TXT={
  shake:["1 / 5","<b>'흔들기'</b>를 눌러 주사위를 컵에 담아 흔들어요."],
  throw:["2 / 5","<b>'던지기'</b>를 누르면 주사위 5개가 나와요."],
  hold:["3 / 5","남기고 싶은 주사위를 눌러 <b>고정</b>해요. 고정한 주사위는 다시 굴려도 그대로예요. 예를 들어 같은 눈을 모아 보세요."],
  again:["4 / 5","<b>'다시 흔들기'</b>로 고정하지 않은 주사위만 다시 굴려요. 한 차례에 3번까지 굴릴 수 있어요. 지금 점수가 마음에 들면 바로 점수판에 적어도 돼요."],
  score:["5 / 5","이제 <b>점수판에서 칸 하나</b>를 눌러 점수를 적어요. 한 번 적은 칸은 다시 쓸 수 없으니, 어느 칸에 적을지 골라 보세요."],
  done:["끝","잘했어요! 이렇게 <b>12칸을 모두 채우면</b> 끝나고, 합계가 가장 높은 사람이 이겨요.<br>· 위쪽 여섯 칸(1~6)의 합이 <b>63점 이상이면 보너스 35점</b>을 받아요.<br>· 요트는 <b>모두 동시에</b> 굴려요. 상대를 기다리지 않아도 돼요.<br>이 판은 그대로 이어서 하면 돼요."]
};
function tutTarget(k){try{const v=views.get(myCid);if(!v)return null;return k==="shake"||k==="throw"||k==="again"?v.rollBtn:k==="hold"?v.tray:k==="score"?$("sheet"):null}catch(e){return null}}
function tutPaint(k){
  if(!TUT.el){const d=document.createElement("div");d.id="tutBox";d.setAttribute("role","status");d.setAttribute("aria-live","polite");
    d.innerHTML='<div class="tuth"><b>따라 하며 배우기</b><span id="tutStep"></span><button id="tutSkip" class="btn ghost small" type="button">건너뛰기</button></div><p id="tutMsg"></p><button id="tutOk" class="btn small" type="button" hidden>알겠어요</button>';
    document.body.appendChild(d);TUT.el=d;$("tutSkip").onclick=()=>tutEnd(true);$("tutOk").onclick=()=>tutEnd(false)}
  const t=TUT_TXT[k];$("tutStep").textContent=t[0];$("tutMsg").innerHTML=t[1];$("tutOk").hidden=k!=="done";$("tutSkip").hidden=k==="done";TUT.el.hidden=false;
  if(TUT.ring)TUT.ring.classList.remove("tutring");const el=tutTarget(k);TUT.ring=el;
  let top=false;if(el){el.classList.add("tutring");try{const r=el.getBoundingClientRect();if(r.bottom>innerHeight-8||r.top<60)el.scrollIntoView({block:"center",behavior:"smooth"});top=(r.top+r.height/2)>innerHeight*0.5}catch(e){}}
  TUT.el.classList.toggle("top",top);
}
function tutEnd(skipped){TUT.on=false;clearInterval(TUT.t);if(TUT.ring)TUT.ring.classList.remove("tutring");TUT.ring=null;if(TUT.el)TUT.el.hidden=true;store.set("yd-tut","1");const a=$("tutAsk");if(a)a.classList.remove("first");if(skipped)toast("건너뛰었어요. 첫 화면의 '따라 하며 배우기'로 다시 볼 수 있어요.")}
function tutTick(){
  try{
    if(!TUT.on)return;
    if(!G||mode!=="ai"||G.phase!=="play"){if(TUT.step)tutEnd(false);return}
    const b=boards.get(myCid);if(!b)return;const filled=b.scores.filter(x=>x!=null).length;
    const k=filled>=1?"done":b.rolling?"throw":b.rolls===0?"shake":b.rolls>=3?"score":(b.held.some(Boolean)||b.rolls>=2)?"again":"hold";
    if(k!==TUT.step){TUT.step=k;tutPaint(k)}else{const el=tutTarget(k);if(el&&TUT.ring!==el)tutPaint(k)}   // (the board is redrawn now and then: put the ring back)
  }catch(e){}
}
function tutStart(){
  try{
    if(mode||ACH_GAME!=="yacht")return;TUT.on=true;TUT.step="";
    startAI("easy");if(mode!=="ai"){TUT.on=false;return}
    clearInterval(TUT.t);TUT.t=setInterval(tutTick,300);setTimeout(tutTick,50);
  }catch(e){TUT.on=false}
}
if(ACH_GAME==="yacht"){const note=document.querySelector("#home .quicknote");
  if(note){const b=document.createElement("button");b.id="tutAsk";b.type="button";b.className="btn ghost small tutask"+(store.get("yd-tut")?"":" first");b.textContent="처음이에요 · 따라 하며 배우기";b.onclick=tutStart;note.insertAdjacentElement("afterend",b)}
  try{if(window.__yd)window.__yd.tut=TUT}catch(e){}}

/* ===== server referee, yacht (games between people only; bot games and solo play stay on the device) =====
   The server rolls my dice (yj_roll) and writes my score (yj_pick) with the same rules as calc()/totals(); when the game is over it
   ranks the boards it holds itself (yj_close -> judged_results, the only table rank rewards read). The page keeps working as before for
   everything else (who is at the table, chat, what the others see). If the server cannot be reached or disagrees, this game simply
   goes on with dice rolled here and is not counted for rewards ("unjudged"); nothing is blocked.
   Switched on in the preview build, or with ?judge=1 (test pages); the real site stays as it was until JUDGE_LIVE is set. */
const JUDGE_LIVE=true;
const JUDGE={on:ACH_GAME==="yacht"&&(JUDGE_LIVE||!!PREVIEW||OPS_Q.has("judge")),key:"",state:"",secret:"",chain:Promise.resolve(),busy:false,n:{roll:0,pick:0,bad:0},closed:""};
function opsJudgeKey(){try{return mode==="online"&&G&&G.gid&&code?gameKey():""}catch(e){return""}}
function opsJudgeFail(why){if(JUDGE.state==="off")return;JUDGE.state="off";JUDGE.why=why;JUDGE.n.bad++;try{opsJudgeChip()}catch(e){}try{toast("서버 심판과 연결이 어긋나서, 이 판은 순위 보상에서 빠져요. 게임은 그대로 할 수 있어요.")}catch(e){}}
// (called at every roll / score: is this game refereed? a new game key starts fresh)
function opsJudgeOn(cid){
  try{
    if(!JUDGE.on||cid!==myCid||!ACC.sb)return false;const k=opsJudgeKey();if(!k)return false;
    if(k!==JUDGE.key){JUDGE.key=k;JUDGE.state="";JUDGE.secret="";JUDGE.why="";JUDGE.chain=Promise.resolve();JUDGE.busy=false;
      if(opsModeSize().mode!=="online"){JUDGE.state="skip"}   // fewer than two people at the start: not a refereed game
      else{const b=boardOf(myCid);if(b&&(b.rolls>0||b.scores.some(x=>x!=null))&&!store.get("yd-yj-"+k)){JUDGE.state="skip"}}   // joined a game already under way without a server seat
      opsJudgeChip()}
    return JUDGE.state===""||JUDGE.state==="ok";
  }catch(e){return false}
}
function opsJudgeBusy(cid){return cid===myCid&&JUDGE.busy}
const yjCall=(fn,args,ms)=>new Promise(res=>{let done=false;const t=setTimeout(()=>{if(!done){done=true;res(null)}},ms||6000);
  try{ACC.sb.rpc(fn,args).then(({data,error})=>{if(done)return;done=true;clearTimeout(t);res(error?null:data)},()=>{if(!done){done=true;clearTimeout(t);res(null)}})}catch(e){if(!done){done=true;clearTimeout(t);res(null)}}});
function opsJudgeSeat(k){   // my seat on the server for this game (made once; the secret stays in this browser)
  if(JUDGE.state==="ok")return Promise.resolve(true);
  const sv=store.get("yd-yj-"+k);if(sv&&/^[0-9a-f-]{36}$/.test(sv)){JUDGE.secret=sv;JUDGE.state="ok";opsJudgeChip();return Promise.resolve(true)}
  return yjCall("yj_open",{p_key:k,p_cid:myCid}).then(d=>{if(k!==JUDGE.key)return false;
    if(!d||d.err||!d.secret){opsJudgeFail(d&&d.err||"net");return false}
    JUDGE.secret=d.secret;JUDGE.state="ok";store.set("yd-yj-"+k,d.secret);opsJudgeChip();return true});
}
// one call after another, in the order they were made
function opsJudgeQ(fn){const k=JUDGE.key;const p=JUDGE.chain.then(()=>k===JUDGE.key&&JUDGE.state!=="off"?fn(k):null,()=>null);JUDGE.chain=p.then(()=>{},()=>{});return p}
function opsJudgeRoll(held){
  JUDGE.busy=true;const h=held.map(Boolean);
  return opsJudgeQ(k=>opsJudgeSeat(k).then(ok=>ok?yjCall("yj_roll",{p_key:k,p_cid:myCid,p_secret:JUDGE.secret,p_held:h}):null)).then(d=>{JUDGE.busy=false;
    if(!d)return null;if(d.err||!Array.isArray(d.dice)||d.dice.length!==5||d.dice.some(v=>!(v>=1&&v<=6))){opsJudgeFail(d.err||"bad");return null}
    JUDGE.n.roll++;return d.dice.map(Number)},()=>{JUDGE.busy=false;return null}).then(d=>{if(!d&&JUDGE.state!=="off"&&JUDGE.state!=="skip")opsJudgeFail("net");return d});
}
function opsJudgePick(c,pts){
  opsJudgeQ(k=>opsJudgeSeat(k).then(ok=>ok?yjCall("yj_pick",{p_key:k,p_cid:myCid,p_secret:JUDGE.secret,p_cat:c},8000):null)).then(d=>{
    if(d===null){if(JUDGE.state==="ok"||JUDGE.state==="")opsJudgeFail("net");return}
    if(d.err||d.pts!==pts){opsJudgeFail(d.err||"pts");return}JUDGE.n.pick++});
}
function opsJudgeChip(){
  let c=$("judgeChip");if(!c){const sub=$("statusSub");if(!sub)return;c=document.createElement("span");c.id="judgeChip";c.className="judgechip";sub.insertAdjacentElement("afterend",c)}
  const on=!!opsJudgeKey()&&JUDGE.key===opsJudgeKey();c.hidden=!on||JUDGE.state==="skip"||(!JUDGE.state&&true);
  c.classList.toggle("off",JUDGE.state==="off");c.textContent=JUDGE.state==="off"?"심판 연결 끊김":"서버 심판";c.title=JUDGE.state==="off"?"이 판은 순위 보상에서 빠져요.":"주사위를 서버가 굴려요. 순위 보상에 들어가는 판이에요.";
}
// the game is over: ask the server to rank its own boards (asked again later if someone has not finished)
setInterval(()=>{try{
  if(!JUDGE.on)return;const k=opsJudgeKey();if(!k){const c=$("judgeChip");if(c)c.hidden=true;return}
  if(G.phase==="over"&&k===JUDGE.key&&JUDGE.state==="ok"&&JUDGE.closed!==k&&!JUDGE.closing){JUDGE.closing=true;
    opsJudgeQ(()=>yjCall("yj_close",{p_key:k,p_cid:myCid,p_secret:JUDGE.secret},8000)).then(d=>{JUDGE.last=d;if(d&&!d.wait&&!d.err)JUDGE.closed=k;setTimeout(()=>{JUDGE.closing=false},d&&d.wait?60000:15000)})}
}catch(e){}},1500);
try{if(window.__yd)window.__yd.judge=JUDGE}catch(e){}
try{if(window.__yd)window.__yd.act={roll:()=>doRoll(myCid),hold:i=>toggleHold(myCid,i),pick:c=>pick(myCid,c),board:()=>boardOf(myCid),total:()=>totals(boardOf(myCid).scores).total}}catch(e){}

/* ── 안 보이는 별명·칭호 효과 멈추기 ──
   별명 효과(.nk)·칭호(.ttl)의 끝없이 도는 CSS 애니메이션은 화면 밖이거나 접힌 패널 안에 있어도
   계속 계산됩니다(라운지 채팅에 수십 개가 쌓이면 대기 화면이 무거워짐). 보일 때만 돌게 합니다. */
(function(){try{
  const H=document.documentElement,vis=()=>H.classList.toggle("fxhide",!!document.hidden);
  document.addEventListener("visibilitychange",vis);vis();
  if(!("IntersectionObserver" in window)||!("MutationObserver" in window)||!document.body)return;
  const SEL=".nk,.ttl",seen=new WeakSet();
  const io=new IntersectionObserver(es=>{for(const e of es)e.target.classList.toggle("fxoff",!e.isIntersecting)},{rootMargin:"60px"});
  const add=el=>{if(seen.has(el))return;seen.add(el);io.observe(el)};
  const scan=n=>{if(!n||n.nodeType!==1)return;if(n.matches(SEL))add(n);if(n.firstElementChild)n.querySelectorAll(SEL).forEach(add)};
  new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)scan(n)}).observe(document.body,{childList:true,subtree:true});
  scan(document.body);
}catch(e){}})();

/* ── 기간 순위 보상 받기 (서버 심판이 켜진 곳에서만) ──
   로그인한 사람이 들어오면 서버에 "밀린 순위 보상 있나요"를 한 번 묻습니다(rank_claim). 서버가 지난 날·주·달을
   정산하고, 아직 못 본 보상을 돌려주면 한 줄로 알려 줍니다. 금액·순위는 전부 서버가 정합니다. */
const RKW={uid:null,busy:false};
function opsRankTxt(list){
  const G={yacht:"요트",onecard:"원카드",blackjack:"블랙잭",holdem:"홀덤"},P={day:"하루",week:"주간",month:"월간"};
  const sum=list.reduce((a,x)=>a+(+x.pts||0),0),f=list[0];
  return list.length===1?`${G[f.game]||f.game} ${P[f.period]||""} 순위 ${f.rank}위 보상 ${f.pts}P를 받았어요.`:`순위 보상 ${list.length}건, 모두 ${sum}P를 받았어요.`;
}
function opsRankClaim(){
  if(!JUDGE.on||!ACC.sb||!ACC.uid||RKW.busy||RKW.uid===ACC.uid)return;
  RKW.busy=true;const u=ACC.uid;
  Promise.resolve(ACC.sb.rpc("rank_claim")).then(r=>{RKW.uid=u;const l=r&&!r.error&&r.data&&Array.isArray(r.data.new)?r.data.new:[];RKW.last=l;if(l.length)toast(opsRankTxt(l))},()=>{}).then(()=>{RKW.busy=false});
}
setInterval(()=>{try{opsRankClaim()}catch(e){}},5000);
try{if(window.__yd)window.__yd.rank={RKW,txt:opsRankTxt}}catch(e){}
/* ----- shop by game: a row of game names above the kinds. Kinds another page sells are a link to that page's shop;
   games that are not made yet only say so. To open a new game's shelf: give it kinds (or a url) in SHOP_GAMES. ----- */
const SHOP_GAMES=[
  {k:"all",n:"공통",kinds:["nick","title","theme","bgm"]},
  {k:"yacht",n:"요트 다이스",kinds:["dice","felt"],url:"../yacht-dice/?shop=yacht"},
  {k:"rogue",n:"요트 로그라이크",has:i=>!!(i.data&&+i.data.rg)},
  {k:"raid",n:"주사위 원정대",has:i=>!!(i.data&&i.data.rd)},
  {k:"onecard",n:"원카드",kinds:["cback","cface"],url:"../onecard/?shop=onecard"},
  {k:"darts",n:"다트",kinds:["dboard","ddart","dfont"],url:"../darts/?look=1"},
  {k:"bowling",n:"볼링",kinds:["bball","blane","bpin","bfx"],url:"../bowling/?look=1"},{k:"pool",n:"포켓볼",kinds:["pball","pcue","ptable"],url:"../pool/?look=1"},{k:"golf",n:"골프",kinds:["gball","gtrail","gclub"],url:"../golf/?look=1"},{k:"ludo",n:"루도",kinds:["lboard","ltoken"],url:"../ludo/?look=1"}];
const SHOP_HERE=[...document.querySelectorAll("#shopTabs input")].map(i=>i.value);
SHOP.game="all";
{const st=document.createElement("style");st.textContent="#shopGames label{flex:0 1 auto;min-width:0}#shopGames span{padding:6px 11px;font-size:13.5px;border-radius:999px}#shopGames .soon:not(:checked)+span{opacity:.6;border-style:dashed}.shopmsg{padding:36px 12px;text-align:center;display:grid;gap:8px;justify-items:center}.shopmsg b{font-size:17px}.shopmsg p{margin:0}#shopBody .shopmore{margin:10px 0 0}";document.head.appendChild(st);
 const d=document.createElement("div");d.className="vstyles";d.id="shopGames";d.setAttribute("role","radiogroup");d.setAttribute("aria-label","게임별 상점");
 d.innerHTML=SHOP_GAMES.map(g=>`<label><input type="radio" name="shopgame" value="${g.k}"${g.soon?' class="soon"':""}${g.k==="all"?" checked":""}><span>${g.n}</span></label>`).join("");
 $("shopTabs").before(d);
 d.addEventListener("change",e=>{if(e.target.name==="shopgame")shopGame(e.target.value)})}
const shopG=()=>SHOP_GAMES.find(g=>g.k===SHOP.game)||SHOP_GAMES[0];
// the kinds this game sells, wherever they are sold
function shopKinds(g){return g.soon?[]:g.kinds||[...new Set((SHOP.items||[]).filter(g.has).map(i=>i.kind))]}
function shopTabsFix(){const ks=shopKinds(shopG()).filter(k=>SHOP_HERE.includes(k));if(ks.length&&!ks.includes(SHOP.kind))SHOP.kind=SHOP_HERE.find(k=>ks.includes(k));
  $("shopTabs").style.display=ks.length?"":"none";
  document.querySelectorAll("#shopTabs input").forEach(i=>{i.checked=i.value===SHOP.kind;i.closest("label").style.display=ks.includes(i.value)?"":"none"});return ks}
function shopGame(k){SHOP.game=k;document.querySelectorAll("#shopGames input").forEach(i=>i.checked=i.value===k);if(SHOP.items||shopG().soon)renderShop();else shopTabsFix()}
function shopLink(g){return`<a class="btn small" href="${g.url}"${mode?' target="_blank" rel="noopener"':""}>${g.n} 상점 열기</a>`}   // at a table: a new tab, so the game stays
{const base=renderShop;
  renderShop=function(){
    const g=shopG(),ks=shopTabsFix(),body=$("shopBody");
    if(g.soon){body.innerHTML=`<div class="shopmsg"><b>${g.n}</b><p>개발중... 기다려주세요</p></div>`;return}
    if(!ks.length){body.innerHTML=g.url?`<div class="shopmsg"><b>${g.n}</b><p class="note">${g.n} 꾸미기는 ${g.n} 화면에서 사고 장착해요.</p>${shopLink(g)}</div>`:`<div class="shopmsg"><b>${g.n}</b><p class="note">이 화면에서 볼 수 있는 보상이 없어요.</p></div>`;return}
    base.apply(this,arguments);
    if(g.has){
      const list=(SHOP.items||[]).filter(i=>i.kind===SHOP.kind);
      body.querySelectorAll(".sitem").forEach((el,i)=>{if(list[i]&&!g.has(list[i]))el.style.display="none"});
      const far=SHOP_GAMES.filter(x=>x.url&&x.kinds.some(k=>shopKinds(g).includes(k)&&!SHOP_HERE.includes(k)));
      if(far.length)body.insertAdjacentHTML("beforeend",`<p class="note shopmore">다른 게임에서 쓰는 보상도 있어요. ${far.map(shopLink).join(" ")}</p>`);
    }}}
// ?shop=<game>: another page's shop sent us here
{const q=OPS_Q.get("shop");if(SHOP_GAMES.some(g=>g.k===q)&&!location.hash){try{const u=new URL(location.href);u.searchParams.delete("shop");history.replaceState(null,"",u)}catch(e){}
  let n=0;const t=setInterval(()=>{if(ACC.ready||ACC.failed||++n>40){clearInterval(t);if(!mode){shopGame(q);openShop()}}},200)}}
/*OPS-JS-END*/
const h=(location.hash||"").replace("#","").toUpperCase();
if(/^[A-Z0-9]{4}$/.test(h)){$("joinCode").value=h;$("homeMsg").textContent="초대받은 테이블 코드("+h+")가 입력됐어요. 닉네임을 적고 입장을 눌러 주세요.";if(!myName)setTimeout(()=>$("nick").focus(),0);opsFollowArrive(h)}
$("netErr").hidden=netReady();
renderRooms();dirStart();
// New-version notice: every few minutes, compare our version with the one now on the site.
// (Reloading mid-game is safe: the page rejoins the table and keeps the scores.)
const APP_VER="oc-2026-12-08d";
// version.txt (a few bytes, written on every deploy) instead of downloading the whole page
function checkVersion(){
  if(!/^https?:$/.test(location.protocol)||document.hidden)return;
  fetch(new URL("version.txt",location.href).href+"?v="+Date.now(),{cache:"no-store"}).then(r=>r.ok?r.text():"").then(t=>{
    t=t.trim();if(/^[0-9a-z-]{6,30}$/.test(t)&&t!==APP_VER)showUpdate();
  }).catch(()=>{});
}
document.addEventListener("visibilitychange",()=>{if(!document.hidden)checkVersion()});
document.addEventListener("dragstart",e=>{const t=e.target;if(!(t&&t.closest&&t.closest("input,textarea,[contenteditable]")))e.preventDefault()});
let updWait=0;
function showUpdate(){
  if($("updBar"))return;
  // not in the middle of a game: the strip pushes the whole page down, and the table under the finger with it
  if(typeof G!=="undefined"&&G&&G.phase==="play"&&mode){clearTimeout(updWait);updWait=setTimeout(showUpdate,8000);return}
  const d=document.createElement("div");d.id="updBar";d.className="updbar";d.setAttribute("role","status");
  d.innerHTML='<span>새 버전이 있어요</span><button class="btn small" type="button">새로고침</button>';
  d.querySelector("button").onclick=()=>location.reload();$("app").prepend(d);
}
setTimeout(checkVersion,15000);setInterval(checkVersion,180000);
document.addEventListener("visibilitychange",()=>{
  if(document.visibilityState!=="visible")return;
  if(T&&T.poke)T.poke();
  for(const p of [Dir.cpeer,Dir.hpeer])try{if(p&&!p.destroyed&&p.disconnected)p.reconnect()}catch(e){}
  if(Dir.cpeer)dirTick();
});
window.addEventListener("pageshow",e=>{if(e.persisted)location.reload()});
paintSound();
render();
// refreshed while at a table (same code in the address, recent, nickname known)? go straight back in
(()=>{
  // the last table, under any id this browser has used (device or account): the newest one
  let last=null;for(const id of new Set([myCid,store.get("yd-cid"),store.get("yd-acid")])){if(!id)continue;try{const l=JSON.parse(store.get("oc-last-"+id)||"null");if(l&&l.code&&(!last||l.at>last.at))last=l}catch(e){}}
  if(!last||!/^[A-Z0-9]{4}$/.test(last.code||"")||!myName||!netReady())return;
  const age=Date.now()-last.at;
  if(/^[A-Z0-9]{4}$/.test(h)?(last.code===h&&age<3*3600e3):age<30*60e3)autoRejoin(last.code);
})();
if(!mode)restoreAi();
})();
