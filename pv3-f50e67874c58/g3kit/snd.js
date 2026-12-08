/* 새 3D 게임 5종이 함께 쓰는 소리 부품. 음원 파일(니트로5에서 만든 것)이 있으면 그것을 틀고,
   없거나 못 받으면 코드로 만든 소리와 가락으로 대신합니다.
   소리 설정(g3-snd): 0 = 모두 켬, 1 = 효과음만, 2 = 모두 끔 */
(function(){
"use strict";
var AC=null,master,lim,sfxG,bgmG,noiseBuf,mode=0,cur=null,timer=0,want=null;
try{mode=+(localStorage.getItem("g3-snd")||0)||0;}catch(e){}
function ensure(){
  if(AC) return true;
  try{
    AC=new (window.AudioContext||window.webkitAudioContext)();
    lim=AC.createDynamicsCompressor();lim.threshold.value=-14;lim.ratio.value=6;lim.attack.value=0.003;lim.release.value=0.2;
    master=AC.createGain();master.gain.value=0.8;master.connect(lim);lim.connect(AC.destination);
    sfxG=AC.createGain();sfxG.gain.value=0.9;sfxG.connect(master);
    bgmG=AC.createGain();bgmG.gain.value=0.5;bgmG.connect(master);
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
  if(mode>=2||!ensure()) return;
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
    bgmG.gain.setValueAtTime(tr.vol||0.5,AC.currentTime);
    cur={name:name,gen:tr.gen};try{tr.gen.start(AC,bgmG);}catch(e){}return;
  }
  if(tr.file){                                   /* 음원 파일 곡: 이음매 없이 되풀이 */
    var f=FILES["bgm:"+name]||addFile("bgm:"+name,tr.file);
    if(f.buf){
      var src=AC.createBufferSource();src.buffer=f.buf;src.loop=true;src.connect(bgmG);
      bgmG.gain.setValueAtTime(tr.vol||0.5,AC.currentTime);src.start(AC.currentTime+0.05);
      cur={name:name,src:src};return;
    }
    if(!f.bad){f.then=function(){if(want===name&&!cur)play(name);};decode(f);return;}
    if(!tr.ev) return;                            /* 파일을 못 받았고 대신할 가락도 없음 */
  }
  var beat=60/tr.bpm;
  var ev=tr.ev.slice().sort(function(a,b){return a[0]-b[0];});
  cur={name:name,ev:ev,i:0,t0:AC.currentTime+0.12,beat:beat,len:tr.len};
  bgmG.gain.setValueAtTime(tr.vol||0.5,AC.currentTime);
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
function setMode(m){mode=m%3;try{localStorage.setItem("g3-snd",String(mode));}catch(e){}if(mode>=1)stop();else if(want)play(want);}
document.addEventListener("visibilitychange",function(){
  if(!AC) return;
  if(document.hidden){AC.suspend();}
  else{AC.resume().then(function(){if(cur&&!cur.src&&cur.ev){cur.t0=AC.currentTime+0.1-(cur.ev[cur.i][0])*cur.beat;}});}
});
/* 첫 손짓 뒤에야 소리가 납니다(브라우저 규칙) */
function unlock(){if(ensure()&&AC.state==="suspended")AC.resume();for(var k in FILES)decode(FILES[k]);if(want&&!cur)play(want);}
window.addEventListener("pointerdown",unlock,{passive:true});window.addEventListener("keydown",unlock);
/* 게임마다 자기 효과음을 코드로 더합니다: def("이름", function(k){ k.tone(...); k.noise(...); }) */
function def(name,f){SFX[name]=function(t){f({t:t,out:sfxG,hz:hz,tone:function(a,b,c,d,e,g,h){tone(sfxG,a,b,c,d,e,g,h);},noise:function(a,b,c,d,e,g,h,i){noise(sfxG,a,b,c,d,e,g,h,i);}});};}
window.G3SND={sfx:sfx,def:def,play:play,stop:function(){want=null;stop();},setMode:setMode,mode:function(){return mode;},
  label:function(){return ["소리 켬","효과음만","소리 끔"][mode];},tracks:tracks,loadSfx:loadSfx,
  files:function(){var o={};for(var k in FILES)o[k]=FILES[k].buf?"ok":FILES[k].bad?"bad":FILES[k].ab?"got":"wait";return o;},
  /* 검사용: 한 곡의 음 개수와 가장 많이 겹치는 순간의 크기 합(대략) */
  stats:function(name){var tr=tracks[name];if(!tr)return null;var by={};tr.ev.forEach(function(e){by[e[1]]=(by[e[1]]||0)+1;});
    var bad=tr.ev.filter(function(e){return !INS[e[1]]||e[0]<0||e[0]>=tr.len||(e[2]!=null&&(e[2]<24||e[2]>100));}).length;
    return {bpm:tr.bpm,len:tr.len,sec:Math.round(tr.len*60/tr.bpm*10)/10,notes:tr.ev.length,by:by,bad:bad};},
  running:function(){return !!cur;}};
})();
