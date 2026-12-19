/* 새 3D 게임 5종이 함께 쓰는 소리 부품. 음원 파일(니트로5에서 만든 것)이 있으면 그것을 틀고,
   없거나 못 받으면 코드로 만든 소리와 가락으로 대신합니다.
   소리 설정(g3-snd): 0 = 모두 켬, 1 = 효과음만, 2 = 모두 끔
   음량(g3-bgmvol, g3-sfxvol): 0~100. 첫 화면·대기실에는 조절바가 바로 보이고, 게임 화면에서는 소리 단추(#bSnd)를 누르면 열립니다. */
(function(){
"use strict";
var AC=null,master,lim,sfxG,bgmG,noiseBuf,mode=0,cur=null,timer=0,want=null,bgmBase=0.5;
try{mode=+(localStorage.getItem("g3-snd")||0)||0;}catch(e){}
function loadVol(k){try{var v=localStorage.getItem(k);if(v===null||v==="")return 100;v=+v;return isFinite(v)?Math.max(0,Math.min(100,Math.round(v))):100;}catch(e){return 100;}}
var VOL={bgm:loadVol("g3-bgmvol"),sfx:loadVol("g3-sfxvol")};
function sfxLevel(){return 0.9*VOL.sfx/100;}
function bgmLevel(){return bgmBase*VOL.bgm/100;}
function setBgmBase(v){bgmBase=v;if(AC&&bgmG)bgmG.gain.setValueAtTime(bgmLevel(),AC.currentTime);}
function ensure(){
  if(AC) return true;
  try{
    AC=new (window.AudioContext||window.webkitAudioContext)();
    lim=AC.createDynamicsCompressor();lim.threshold.value=-14;lim.ratio.value=6;lim.attack.value=0.003;lim.release.value=0.2;
    master=AC.createGain();master.gain.value=0.8;master.connect(lim);lim.connect(AC.destination);
    sfxG=AC.createGain();sfxG.gain.value=sfxLevel();sfxG.connect(master);
    bgmG=AC.createGain();bgmG.gain.value=bgmLevel();bgmG.connect(master);
    var n=AC.sampleRate,b=AC.createBuffer(1,n,n),d=b.getChannelData(0);for(var i=0;i<n;i++)d[i]=Math.random()*2-1;noiseBuf=b;
    return true;
  }catch(e){AC=null;return false;}
}
function hz(m){return 440*Math.pow(2,(m-69)/12);}
/* 소리 한 알: 파형·주파수(끝 주파수)·길이·크기 */
function tone(out,t,type,f0,f1,dur,vol,att){
  var o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);
  if(f1&&f1!==f0)o.frequency.exponentialRampToValueAtTime(f1,t+dur);
  g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(vol,t+(att||0.004));g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.connect(g);g.connect(out);o.start(t);o.stop(t+dur+0.02);
}
function noise(out,t,ftype,f0,f1,q,dur,vol,att){
  var s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=noiseBuf;s.loop=true;
  f.type=ftype;f.frequency.setValueAtTime(f0,t);if(f1&&f1!==f0)f.frequency.exponentialRampToValueAtTime(f1,t+dur);f.Q.value=q||1;
  g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(vol,t+(att||0.003));g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  s.connect(f);f.connect(g);g.connect(out);s.start(t,Math.random()*0.5);s.stop(t+dur+0.02);
}
/* 효과음 */
var SFX={
  click:function(t){tone(sfxG,t,"square",880,660,0.04,0.05);},
  aim:function(t){tone(sfxG,t,"sine",520,560,0.05,0.05);},
  throw:function(t){noise(sfxG,t,"bandpass",700,2600,1.2,0.16,0.22,0.03);},                 /* 휙 */
  stick:function(t){tone(sfxG,t,"triangle",210,72,0.11,0.42);noise(sfxG,t,"highpass",2500,0,0.7,0.035,0.16);},  /* 탁, 꽂힘 */
  wire:function(t){tone(sfxG,t,"square",1900,1500,0.05,0.07);tone(sfxG,t,"triangle",210,72,0.1,0.3);},
  miss:function(t){noise(sfxG,t,"lowpass",420,160,0.8,0.16,0.4);tone(sfxG,t,"sine",110,60,0.14,0.25);},          /* 퍽, 벽 */
  good:function(t){tone(sfxG,t,"sine",hz(76),0,0.22,0.16);tone(sfxG,t+0.09,"sine",hz(81),0,0.34,0.16);},
  bull:function(t){[76,80,83,88].forEach(function(m,i){tone(sfxG,t+i*0.07,"sine",hz(m),0,0.36,0.15);});},
  bust:function(t){tone(sfxG,t,"sawtooth",hz(58),hz(52),0.2,0.1);tone(sfxG,t+0.18,"sawtooth",hz(52),hz(45),0.32,0.1);},
  fin:function(t){[72,76,79,84,88].forEach(function(m,i){tone(sfxG,t+i*0.085,"triangle",hz(m),0,0.42,0.16);});},
  turn:function(t){tone(sfxG,t,"sine",hz(79),0,0.12,0.08);},
  low:function(t){tone(sfxG,t,"square",hz(69),0,0.06,0.05);},
  over:function(t){[[60,0],[64,0.14],[67,0.28],[72,0.42],[76,0.62],[79,0.62],[84,0.62]].forEach(function(n){tone(sfxG,t+n[1],"triangle",hz(n[0]),0,n[1]>0.5?0.9:0.3,0.14);});}
};
/* 음원 파일: 미리 받아 두고(바이트), 소리 장치가 켜진 뒤에 풉니다 */
var FILES={};
function grab(url){return fetch(url).then(function(r){if(!r.ok)throw new Error("http "+r.status);return r.arrayBuffer();});}
function decode(f){
  if(f.buf||f.busy||!f.ab||!AC) return;
  f.busy=true;var ab=f.ab;f.ab=null;
  AC.decodeAudioData(ab,function(b){f.buf=b;f.busy=false;if(f.then){var t=f.then;f.then=null;t();}},function(){f.bad=true;f.busy=false;if(f.then){var t=f.then;f.then=null;t();}});
}
function addFile(key,url){
  var f=FILES[key]={url:url,ab:null,buf:null,bad:false,busy:false,then:null};
  grab(url).then(function(ab){f.ab=ab;if(AC)decode(f);},function(){f.bad=true;});
  return f;
}
/* 효과음 파일 묶음: loadSfx("../assets/darts/sfx/", ["throw","stick",…]) */
function loadSfx(base,names){names.forEach(function(n){addFile("sfx:"+n,base+n+".mp3");});}
function sfx(name){
  if(mode>=2||VOL.sfx<=0||!ensure()) return;
  if(AC.state==="suspended") AC.resume();
  var f=FILES["sfx:"+name];
  if(f&&f.buf){try{var s=AC.createBufferSource();s.buffer=f.buf;s.connect(sfxG);s.start(AC.currentTime+0.005);}catch(e){}return;}
  if(f&&f.ab) decode(f);
  if(!SFX[name]) return;
  try{SFX[name](AC.currentTime+0.005);}catch(e){}
}
/* 배경음 악기 */
var INS={
  bass:function(t,m,d){tone(bgmG,t,"triangle",hz(m),0,Math.max(0.18,d*0.9),0.34,0.01);tone(bgmG,t,"sine",hz(m),0,Math.max(0.18,d*0.9),0.3,0.01);},
  stab:function(t,m,d){tone(bgmG,t,"triangle",hz(m),0,0.2,0.055,0.006);},
  vibe:function(t,m,d){tone(bgmG,t,"sine",hz(m),0,Math.max(0.5,d),0.13,0.006);tone(bgmG,t,"sine",hz(m)*4,0,0.12,0.02,0.003);},
  pluck:function(t,m,d){tone(bgmG,t,"triangle",hz(m),0,Math.max(0.25,d*0.8),0.1,0.004);},
  pad:function(t,m,d){tone(bgmG,t,"sine",hz(m),0,d,0.05,d*0.3);},
  hat:function(t,m){noise(bgmG,t,"highpass",7000,0,0.7,0.045,m?0.05:0.028);},
  brush:function(t){noise(bgmG,t,"bandpass",1700,0,0.8,0.13,0.07,0.01);},
  kick:function(t){tone(bgmG,t,"sine",115,44,0.16,0.4);},
  rim:function(t){tone(bgmG,t,"square",1700,0,0.03,0.05);}
};
/* 곡: {bpm, len(박), ev:[[박, 악기, 음, 길이(박)]]}. 게임마다 G3SND.tracks.<이름> 으로 더합니다 */
var tracks={};
function play(name){
  want=name;
  if(mode>=1||!name||!tracks[name]){stop();return;}
  if(cur&&cur.name===name) return;
  if(!ensure()) return;
  stop();
  var tr=tracks[name];
  if(tr.gen){                                    /* 그 자리에서 짓는 곡(라운지 배경 음악 등) */
    setBgmBase(tr.vol||0.5);
    cur={name:name,gen:tr.gen};try{tr.gen.start(AC,bgmG);}catch(e){}return;
  }
  if(tr.file){                                   /* 음원 파일 곡: 이음매 없이 되풀이 */
    var f=FILES["bgm:"+name]||addFile("bgm:"+name,tr.file);
    if(f.buf){
      var src=AC.createBufferSource();src.buffer=f.buf;src.loop=true;src.connect(bgmG);
      setBgmBase(tr.vol||0.5);src.start(AC.currentTime+0.05);
      cur={name:name,src:src};return;
    }
    if(!f.bad){f.then=function(){if(want===name&&!cur)play(name);};decode(f);return;}
    if(!tr.ev) return;                            /* 파일을 못 받았고 대신할 가락도 없음 */
  }
  var beat=60/tr.bpm;
  var ev=tr.ev.slice().sort(function(a,b){return a[0]-b[0];});
  cur={name:name,ev:ev,i:0,t0:AC.currentTime+0.12,beat:beat,len:tr.len};
  setBgmBase(tr.vol||0.5);
  timer=setInterval(pump,90);pump();
}
function pump(){
  if(!cur||cur.src||cur.gen||!AC||AC.state!=="running") return;
  var until=AC.currentTime+0.3,c=cur;
  for(var guard=0;guard<400;guard++){
    var e=c.ev[c.i],t=c.t0+e[0]*c.beat;
    if(t>until) break;
    if(t>AC.currentTime-0.05) try{INS[e[1]](Math.max(t,AC.currentTime),e[2],(e[3]||1)*c.beat);}catch(x){}
    c.i++; if(c.i>=c.ev.length){c.i=0;c.t0+=c.len*c.beat;}
  }
}
function stop(){if(timer){clearInterval(timer);timer=0;}if(cur&&cur.src){try{cur.src.stop();}catch(e){}}if(cur&&cur.gen){try{cur.gen.stop();}catch(e){}}cur=null;}
function setMode(m){mode=m%3;try{localStorage.setItem("g3-snd",String(mode));}catch(e){}if(mode>=1)stop();else if(want)play(want);syncUI();}
/* 음량(0~100). 조절바를 올리면, 그 소리를 꺼 둔 설정(효과음만·소리 끔)도 함께 풀어 줍니다 */
function setVol(k,v){
  if(k!=="bgm"&&k!=="sfx") return;
  v=Math.max(0,Math.min(100,Math.round(+v||0)));VOL[k]=v;
  try{localStorage.setItem("g3-"+k+"vol",String(v));}catch(e){}
  if(AC){var g=k==="bgm"?bgmG:sfxG;try{g.gain.setTargetAtTime(k==="bgm"?bgmLevel():sfxLevel(),AC.currentTime,0.03);}catch(e){}}
  if(v>0){if(k==="bgm"&&mode>=1){setMode(0);return;}if(k==="sfx"&&mode>=2){setMode(1);return;}}
  syncUI();
}
document.addEventListener("visibilitychange",function(){
  if(!AC) return;
  if(document.hidden){AC.suspend();}
  else{AC.resume().then(function(){if(cur&&!cur.src&&cur.ev){cur.t0=AC.currentTime+0.1-(cur.ev[cur.i][0])*cur.beat;}});}
});
/* 다른 페이지로 넘어갈 때(라운지로 돌아가기 등): 소리 장치를 닫습니다. 브라우저가 이 페이지를 뒤로 가기용으로 얼려 두어도
   되풀이 중인 배경음은 계속 나기 때문에(같은 게임에 다시 들어가면 두 곡이 겹치고, 조절바는 새 페이지 것만 움직임) 여기서 끊습니다.
   뒤로 가기로 되살아나면(pageshow persisted) 새 소리 장치로 같은 곡을 다시 틉니다. 받아 둔 음원(AudioBuffer)은 그대로 씁니다. */
window.addEventListener("pagehide",function(){
  var w=want;stop();want=w;
  if(!AC) return;
  try{bgmG.disconnect();sfxG.disconnect();master.disconnect();lim.disconnect();}catch(e){}
  try{AC.close();}catch(e){}
  AC=null;
});
window.addEventListener("pageshow",function(e){if(e&&e.persisted&&want&&!document.hidden)play(want);});
/* 첫 손짓 뒤에야 소리가 납니다(브라우저 규칙) */
function unlock(){if(ensure()&&AC.state==="suspended")AC.resume();for(var k in FILES)decode(FILES[k]);if(want&&!cur)play(want);}
window.addEventListener("pointerdown",unlock,{passive:true});window.addEventListener("keydown",unlock);
/* 게임마다 자기 효과음을 코드로 더합니다: def("이름", function(k){ k.tone(...); k.noise(...); }) */
function def(name,f){SFX[name]=function(t){f({t:t,out:sfxG,hz:hz,tone:function(a,b,c,d,e,g,h){tone(sfxG,a,b,c,d,e,g,h);},noise:function(a,b,c,d,e,g,h,i){noise(sfxG,a,b,c,d,e,g,h,i);}});};}
window.G3SND={sfx:sfx,def:def,play:play,stop:function(){want=null;stop();},setMode:setMode,mode:function(){return mode;},
  vol:function(k){return VOL[k];},setVol:setVol,
  levels:function(){return AC?{bgm:+bgmG.gain.value.toFixed(3),sfx:+sfxG.gain.value.toFixed(3),state:AC.state}:null;},
  label:function(){return ["소리 켬","효과음만","소리 끔"][mode];},tracks:tracks,loadSfx:loadSfx,
  files:function(){var o={};for(var k in FILES)o[k]=FILES[k].buf?"ok":FILES[k].bad?"bad":FILES[k].ab?"got":"wait";return o;},
  /* 검사용: 한 곡의 음 개수와 가장 많이 겹치는 순간의 크기 합(대략) */
  stats:function(name){var tr=tracks[name];if(!tr)return null;var by={};tr.ev.forEach(function(e){by[e[1]]=(by[e[1]]||0)+1;});
    var bad=tr.ev.filter(function(e){return !INS[e[1]]||e[0]<0||e[0]>=tr.len||(e[2]!=null&&(e[2]<24||e[2]>100));}).length;
    return {bpm:tr.bpm,len:tr.len,sec:Math.round(tr.len*60/tr.bpm*10)/10,notes:tr.ev.length,by:by,bad:bad};},
  running:function(){return !!cur;}};

/* ───── 음량 조절바: 첫 화면(#home)·대기실(#room)에는 바로 보이고, 게임 화면에서는 소리 단추(#bSnd)로 엽니다 ───── */
var LBL={bgm:"배경음",sfx:"효과음"},popEl=null,lastTick=0;
function css(){
  if(document.getElementById("g3volCss")) return;
  var st=document.createElement("style");st.id="g3volCss";
  st.textContent=".g3vol{display:flex;flex-direction:column;gap:2px;background:rgba(255,255,255,.05);border:1px solid var(--line,rgba(255,255,255,.12));border-radius:12px;padding:4px 12px}"+
  ".g3vol label{display:flex;align-items:center;gap:10px;min-height:38px;font-size:13px;color:var(--dim,#9aa7b4)}"+
  ".g3vol label span{width:44px;flex:none;white-space:nowrap}.g3vol label b{width:40px;flex:none;text-align:right;font-size:13px;color:var(--ink,#eef2f6);font-variant-numeric:tabular-nums}"+
  ".g3vol label.off b{color:var(--dim,#9aa7b4);font-weight:600}.g3vol label.off input{opacity:.45}"+
  ".g3vol input[type=range]{-webkit-appearance:none;appearance:none;flex:1;min-width:0;width:auto;height:28px;min-height:0;margin:0;padding:0;border:0;border-radius:0;background:transparent;cursor:pointer;touch-action:pan-y}"+
  ".g3vol input[type=range]::-webkit-slider-runnable-track{height:6px;border-radius:999px;background:linear-gradient(90deg,var(--acc,#f2b63c) 0 var(--p,100%),rgba(255,255,255,.18) var(--p,100%) 100%)}"+
  ".g3vol input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:20px;height:20px;margin-top:-7px;border-radius:50%;background:#fff;border:2px solid var(--acc,#f2b63c);box-shadow:0 1px 3px rgba(0,0,0,.35)}"+
  ".g3vol input[type=range]::-moz-range-track{height:6px;border-radius:999px;background:rgba(255,255,255,.18)}"+
  ".g3vol input[type=range]::-moz-range-progress{height:6px;border-radius:999px;background:var(--acc,#f2b63c)}"+
  ".g3vol input[type=range]::-moz-range-thumb{width:18px;height:18px;border-radius:50%;background:#fff;border:2px solid var(--acc,#f2b63c)}"+
  "#g3volPop{position:fixed;z-index:9000;width:min(300px,calc(100vw - 16px));display:flex;flex-direction:column;gap:8px;padding:12px;background:var(--panel,rgba(22,30,40,.97));color:var(--ink,#eef2f6);border:1px solid var(--line,rgba(255,255,255,.12));border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.45)}"+
  "#g3volPop .seg{display:flex;border:1px solid var(--line,rgba(255,255,255,.12));border-radius:10px;overflow:hidden}"+
  "#g3volPop .seg button{flex:1;appearance:none;border:0;background:transparent;color:inherit;padding:8px 4px;font-size:13px;font-weight:700;cursor:pointer;min-height:38px}"+
  "#g3volPop .seg button.on{background:var(--acc,#f2b63c);color:var(--acc-ink,#221a05)}#g3volPop .g3vol{background:transparent;border:0;padding:0 2px}";
  document.head.appendChild(st);
}
function box(where){
  var d=document.createElement("div");d.className="g3vol";d.setAttribute("data-where",where);
  d.innerHTML=["bgm","sfx"].map(function(k){return '<label data-k="'+k+'"><span>'+LBL[k]+'</span><input type="range" min="0" max="100" step="5" data-k="'+k+'" aria-label="'+LBL[k]+' 음량"><b></b></label>';}).join("");
  d.addEventListener("input",function(e){var k=e.target&&e.target.getAttribute("data-k");if(!k)return;setVol(k,e.target.value);
    if(k==="sfx"){var n=Date.now();if(n-lastTick>160){lastTick=n;sfx("click");}}});
  return d;
}
function muted(k){return k==="bgm"?mode>=1:mode>=2;}
function syncUI(){
  var all=document.querySelectorAll(".g3vol label[data-k]");
  for(var i=0;i<all.length;i++){
    var l=all[i],k=l.getAttribute("data-k"),inp=l.querySelector("input"),b=l.querySelector("b"),off=muted(k);
    if(document.activeElement!==inp) inp.value=VOL[k];
    inp.style.setProperty("--p",VOL[k]+"%");inp.setAttribute("aria-valuetext",off?"꺼짐":VOL[k]+"%");
    b.textContent=off?"꺼짐":VOL[k]+"%";l.classList.toggle("off",off);
  }
  var t=["소리 켬","효과음만","소리 끔"][mode];
  ["bSnd","bSnd0"].forEach(function(id){var e=document.getElementById(id);if(e&&e.textContent!==t)e.textContent=t;});
  if(popEl){var bs=popEl.querySelectorAll(".seg button");for(var j=0;j<bs.length;j++)bs[j].classList.toggle("on",+bs[j].getAttribute("data-m")===mode);}
}
function closePop(){if(popEl)popEl.hidden=true;}
function openPop(btn){
  if(!popEl){
    popEl=document.createElement("div");popEl.id="g3volPop";popEl.hidden=true;popEl.setAttribute("role","dialog");popEl.setAttribute("aria-label","소리 조절");
    popEl.innerHTML='<div class="seg"><button type="button" data-m="0">소리 켬</button><button type="button" data-m="1">효과음만</button><button type="button" data-m="2">소리 끔</button></div>';
    popEl.appendChild(box("play"));
    popEl.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-m]");if(!b)return;setMode(+b.getAttribute("data-m"));sfx("click");});
    /* 조절바를 만지는 손짓·키가 뒤의 게임으로 넘어가지 않게 */
    ["pointerdown","pointermove","pointerup","mousedown","mouseup","touchstart","touchmove","touchend","wheel","keydown","keyup","click"].forEach(function(n){popEl.addEventListener(n,function(e){e.stopPropagation();if(n==="keydown"&&e.key==="Escape")closePop();});});
    document.addEventListener("keydown",function(e){if(e.key==="Escape")closePop();});
    window.addEventListener("resize",closePop);
    document.body.appendChild(popEl);
  }
  if(!popEl.hidden){closePop();return;}
  var r=btn.getBoundingClientRect(),w=Math.min(300,innerWidth-16);
  popEl.style.left=Math.max(8,Math.min(innerWidth-w-8,r.right-w))+"px";
  var top=r.bottom+8;popEl.hidden=false;syncUI();
  var h=popEl.offsetHeight;if(top+h>innerHeight-8&&r.top-8-h>=8)top=r.top-8-h;   /* 단추가 아래쪽에 있으면 위로 엽니다 */
  popEl.style.top=Math.max(8,top)+"px";
  clearInterval(popEl._w);popEl._w=setInterval(function(){if(popEl.hidden||!btn.isConnected||btn.offsetParent===null){clearInterval(popEl._w);closePop();}},400);   /* 게임 화면을 떠나면 닫음 */
}
function mountUI(){
  css();
  var b0=document.getElementById("bSnd0");
  if(b0&&!document.querySelector('.g3vol[data-where="home"]')){
    var row=(b0.closest&&b0.closest(".row"))||b0;
    row.parentNode.insertBefore(box("home"),row.nextSibling);
  }
  var rp=document.querySelector("#room .panel");
  if(rp&&!rp.querySelector(".g3vol")){
    var st=document.getElementById("bStart"),bx=box("room");
    if(st&&st.parentNode===rp)rp.insertBefore(bx,st);else rp.appendChild(bx);
  }
  /* 게임 화면의 소리 단추: 누르면 소리 켬/효과음만/소리 끔과 두 조절바가 열립니다 */
  window.addEventListener("click",function(e){
    var b=e.target&&e.target.closest&&e.target.closest("#bSnd");
    if(!b) return;
    e.stopPropagation();e.preventDefault();openPop(b);
  },true);
  document.addEventListener("pointerdown",function(e){if(popEl&&!popEl.hidden&&!popEl.contains(e.target)&&!(e.target.closest&&e.target.closest("#bSnd")))closePop();},true);
  document.addEventListener("visibilitychange",function(){if(document.hidden)closePop();});
  syncUI();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mountUI);else mountUI();
})();
