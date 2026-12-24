/* 도깨비 야시장 핀볼 배경음과 효과음.
   배경음: 상황 따라 바뀌는 음원 파일 셋(assets/pinball/bgm/pb_*.mp3, AI 작곡 · 출처.md, 아래 PBMUS). 못 받으면 아래 직접 지은 가락 "야시장 가는 길"(가단조 5음 음계, 116bpm).
   효과음: 음원 파일(assets/pinball/sfx). 못 받으면 아래 합성 소리. 모두 부드럽게(날카로운 소리·갑작스러운 큰 소리 없음). */
(function(){
var S=window.G3SND,ev=[],NOAS=/[?&]noassets/.test(location.search);
var root=[45,45,43,40,45,48,43,45],lead=[[[0,69,.5],[.5,72,.5],[1,74,1],[2,76,.5],[2.5,74,.5],[3,72,1]],[[0,69,1],[1,67,.5],[1.5,69,.5],[2,72,1.5]],
  [[0,67,.5],[.5,69,.5],[1,72,1],[2,74,1],[3,72,.5],[3.5,69,.5]],[[0,64,1.5],[2,67,.5],[2.5,69,.5],[3,72,1]],
  [[0,76,.5],[.5,74,.5],[1,72,.5],[1.5,74,.5],[2,76,1.5]],[[0,79,.5],[.5,76,.5],[1,74,1],[2,72,1.5]],
  [[0,74,.5],[.5,72,.5],[1,69,1],[2,67,.5],[2.5,69,.5],[3,72,1]],[[0,69,1],[1,72,1],[2,69,2]]];
for(var p=0;p<2;p++)for(var b=0;b<8;b++){
  var o=(p*8+b)*4;
  ev.push([o,"bass",root[b],.5],[o+1.5,"bass",root[b]+12,.3],[o+2,"bass",root[b]+7,.5],[o+3,"bass",root[b]+12,.4]);
  ev.push([o,"kick"],[o+2,"kick"],[o+2.5,"kick"],[o+1,"brush"],[o+3,"brush"]);for(var k=0;k<4;k++)ev.push([o+k+.5,"hat",0]);
  lead[b].forEach(function(n){ev.push([o+n[0],p?"vibe":"pluck",n[1],n[2]]);});
}
var SYN={bpm:116,len:64,vol:.24,ev:ev};
/* ── 상황 따라 바뀌는 배경음 ──
   곡 셋: lob(첫 화면·대기실·결과, 느긋한 야시장) · main(게임 중) · hot(멀티볼·잔치). 모두 가단조라 겹쳐 넘겨도 부딪히지 않음.
   파일은 "되풀이 길이 + 꼬리 1박"으로 잘라 둠(출처.md). 되풀이할 때 꼬리와 다음 머리를 1박 동안 겹쳐 넘겨 이음매가 없음(mp3 앞뒤 빈 곳과 무관).
   곡을 바꿀 때는 1.6초 동안 겹쳐 넘김. 공을 잃으면 잠깐 소리를 먹먹하게(duck). 파일을 못 받으면 위의 합성 가락. */
var MUS={lob:{f:"pb_lob.mp3",loop:101.0381,tail:0.6315},main:{f:"pb_main.mp3",loop:98.2635,tail:0.5118},hot:{f:"pb_hot.mp3",loop:100.2948,tail:0.4477,g:.9}};
var AV="?v=1225-pb2",P={AC:null,out:null,lp:null,st:"lob",buf:{},lay:{},on:false,tm:0,bad:0};
function mload(k){
  if(P.buf[k]||!MUS[k]) return;P.buf[k]="wait";
  fetch("../assets/pinball/bgm/"+MUS[k].f+AV).then(function(r){if(!r.ok)throw 0;return r.arrayBuffer();})
    .then(function(ab){return new Promise(function(ok,no){P.AC.decodeAudioData(ab,ok,no);});})
    .then(function(b){P.buf[k]=b;if(P.on)msync();if(k==="lob")mload("main");else if(k==="main")mload("hot");},
      function(){P.buf[k]="bad";if(k==="lob"||(k==="main"&&P.buf.lob==="bad"))mfail();else if(P.on)msync();});
}
function mfail(){if(P.bad)return;P.bad=1;setTimeout(function(){mstop();S.tracks.pinball=SYN;var w=S.mode&&S.mode();S.stop();if(!w)S.play("pinball");},0);}
function layer(k){
  var L=P.lay[k];if(L)return L;
  L=P.lay[k]={g:P.AC.createGain(),next:0,src:[],run:false};L.g.gain.value=0;L.g.connect(P.lp);return L;
}
function pumpL(k){                                   /* 되풀이: 다음 차례를 미리 걸어 둠 */
  var L=P.lay[k],m=MUS[k],b=P.buf[k],AC=P.AC;if(!L||!L.run||!b||typeof b==="string")return;
  while(L.next<AC.currentTime+1.2){
    var t=Math.max(L.next,AC.currentTime+.03),s=AC.createBufferSource(),e=AC.createGain(),first=!L.src.length&&L.next===0;
    s.buffer=b;s.connect(e);e.connect(L.g);
    if(first)e.gain.setValueAtTime(1,t);else{e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(1,t+m.tail);}
    e.gain.setValueAtTime(1,t+m.loop);e.gain.linearRampToValueAtTime(0,t+m.loop+m.tail);
    s.start(t);s.stop(t+m.loop+m.tail+.05);L.src.push(s);if(L.src.length>3)L.src.shift();
    L.next=t+m.loop;
  }
}
function msync(){                                    /* 지금 상황의 곡만 들리게 */
  if(!P.on)return;var AC=P.AC,now=AC.currentTime,want=P.st;
  if(typeof P.buf[want]==="string"||!P.buf[want]){mload(want);want=P.cur&&P.buf[P.cur]&&typeof P.buf[P.cur]!=="string"?P.cur:(P.buf.main&&typeof P.buf.main!=="string"?"main":P.buf.lob&&typeof P.buf.lob!=="string"?"lob":null);if(!want)return;}
  if(P.cur===want)return;
  var F=P.cur?1.6:.6;
  for(var k in P.lay){(function(L,k){if(k===want||!L.run)return;L.run=false;L.g.gain.cancelScheduledValues(now);L.g.gain.setValueAtTime(L.g.gain.value,now);L.g.gain.linearRampToValueAtTime(0,now+F);
    var ss=L.src;L.src=[];L.next=0;setTimeout(function(){ss.forEach(function(s){try{s.stop();}catch(_){}});},F*1000+80);})(P.lay[k],k);}
  var L=layer(want);L.run=true;L.next=0;L.src=[];L.g.gain.cancelScheduledValues(now);L.g.gain.setValueAtTime(L.g.gain.value,now);L.g.gain.linearRampToValueAtTime(MUS[want].g||1,now+F);
  P.cur=want;pumpL(want);
}
function mstop(){P.on=false;clearInterval(P.tm);P.tm=0;for(var k in P.lay){var L=P.lay[k];L.run=false;L.src.forEach(function(s){try{s.stop();}catch(_){}});try{L.g.disconnect();}catch(_){}}P.lay={};P.cur=null;if(P.lp){try{P.lp.disconnect();}catch(_){}P.lp=null;}}
var GEN={start:function(AC,out){
    if(P.AC!==AC){P.AC=AC;P.buf={};}
    P.out=out;P.lp=AC.createBiquadFilter();P.lp.type="lowpass";P.lp.frequency.value=20000;P.lp.Q.value=.5;P.lp.connect(out);
    P.on=true;P.cur=null;mload("lob");if(P.st!=="lob")mload(P.st);msync();
    P.tm=setInterval(function(){if(P.on&&P.cur&&AC.state==="running")pumpL(P.cur);},250);
  },stop:mstop};
window.PBMUS={set:function(s){if(!MUS[s]||P.st===s)return;P.st=s;if(P.on)msync();},
  duck:function(){if(!P.on||!P.lp)return;var f=P.lp.frequency,t=P.AC.currentTime;f.cancelScheduledValues(t);f.setValueAtTime(f.value,t);f.exponentialRampToValueAtTime(600,t+.25);f.setValueAtTime(600,t+.9);f.exponentialRampToValueAtTime(20000,t+2.2);},
  info:function(){var o={st:P.st,cur:P.cur,on:P.on,bad:P.bad};for(var k in MUS)o[k]=typeof P.buf[k]==="string"?P.buf[k]:P.buf[k]?"ok":"-";return o;}};
S.tracks.pinball=(NOAS||!MUS.lob||!MUS.main)?SYN:{vol:.3,gen:GEN};
S.def("pbflip",function(k){k.noise(k.t,"bandpass",1500,700,1.4,.05,.16);k.tone(k.t,"sine",150,90,.05,.1);});
S.def("pbbump",function(k){k.tone(k.t,"sine",210,120,.12,.2);k.tone(k.t,"triangle",k.hz(84),0,.18,.05);k.noise(k.t,"lowpass",1200,400,1,.06,.1);});
S.def("pbsling",function(k){k.tone(k.t,"triangle",320,180,.08,.12);k.noise(k.t,"bandpass",2000,900,1.2,.05,.08);});
S.def("pbtg",function(k){k.tone(k.t,"sine",k.hz(72),0,.05,.12);k.tone(k.t+.01,"triangle",k.hz(79),0,.2,.06);});
S.def("pblaunch",function(k){k.noise(k.t,"bandpass",500,2200,1.1,.3,.16);k.tone(k.t,"sine",110,70,.1,.14);});
S.def("pbdrain",function(k){[67,64,60,55].forEach(function(m,i){k.tone(k.t+i*.13,"sine",k.hz(m),0,.3,.07);});});
S.def("pbramp",function(k){k.noise(k.t,"bandpass",900,3200,1.5,.5,.1);[72,76,79].forEach(function(m,i){k.tone(k.t+.1+i*.09,"triangle",k.hz(m),0,.22,.05);});});
S.def("pbpot",function(k){k.tone(k.t,"sine",180,110,.25,.2);k.tone(k.t+.05,"sine",k.hz(76),0,.4,.05);});
S.def("pbjack",function(k){[72,76,79,84,88].forEach(function(m,i){k.tone(k.t+i*.07,"triangle",k.hz(m),0,.5,.08);});k.tone(k.t,"sine",k.hz(48),0,.9,.12);});
S.def("pbspin",function(k){for(var i=0;i<4;i++)k.noise(k.t+i*.05,"bandpass",2600,0,2,.025,.05);});
S.def("pblane",function(k){k.tone(k.t,"sine",k.hz(84),0,.3,.07);});
S.def("pbmb",function(k){k.noise(k.t,"bandpass",400,2400,1,.7,.1);[69,72,76,81].forEach(function(m,i){k.tone(k.t+.2+i*.1,"sine",k.hz(m),0,.6,.07);});});
S.def("pbsave",function(k){[72,76,79,84].forEach(function(m,i){k.tone(k.t+i*.06,"sine",k.hz(m),0,.3,.06);});});
S.def("pbbonus",function(k){[72,74,76,79,81,84].forEach(function(m,i){k.tone(k.t+i*.08,"triangle",k.hz(m),0,.14,.06);});});
S.def("pbparty",function(k){k.tone(k.t,"sine",k.hz(45),0,1.2,.14);[69,72,76,79,81,84].forEach(function(m,i){k.tone(k.t+.1+i*.09,"triangle",k.hz(m),0,.5,.07);});});
S.def("pbwall",function(k){k.noise(k.t,"lowpass",900,300,1,.04,.07);});
S.def("pbend",function(k){[72,69,67,64,60].forEach(function(m,i){k.tone(k.t+i*.15,"triangle",k.hz(m),0,.35,.08);});});
window.PBSFX=["pbflip","pbbump","pbsling","pbtg","pblaunch","pbdrain","pbramp","pbpot","pbjack","pbspin","pblane","pbmb","pbsave","pbbonus","pbparty"];
if(!NOAS)S.loadSfx("../assets/pinball/sfx/",window.PBSFX);
})();
