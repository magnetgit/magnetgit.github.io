/* 퀴즈쇼 배경음과 효과음. 켬/효과음만/끔과 배경음·효과음 크기는 공통 소리 부품(G3SND)의 설정과 조절바를 그대로 따릅니다
   (첫 화면·대기실 조절바, 게임 화면은 소리 단추).
   배경음: 음원 파일(../assets/quiz/bgm/quiz.mp3, 출처.md)이 있으면 그것을, 없거나 못 받으면 아래 직접 지은 가락 "불 켜진 무대"를 틉니다.
   가락: 112bpm, 8마디 두 바퀴(C Am F G | C Em F G7 → 두 번째 바퀴는 같은 멜로디를 비브라폰 소리로). 생각을 방해하지 않게 가볍고 밝게.
   효과음도 모두 코드로 만든 소리입니다. 번쩍임이나 갑자기 큰 소리는 없습니다. */
(function(){
"use strict";
var S=window.G3SND;if(!S) return;
var bg=null,noise=null,FILE=null,fbuf=null,fbad=false,fbusy=false;
/* 음원 파일이 생기면 아래 줄을 켭니다(없는 파일을 받으려다 404 가 나지 않게 지금은 꺼 둠) */
/* if(!/[?&]noassets/.test(location.search))FILE="../assets/quiz/bgm/quiz.mp3"; */
function nbuf(c){if(noise)return noise;var n=c.sampleRate,b=c.createBuffer(1,n,n),d=b.getChannelData(0);for(var i=0;i<n;i++)d[i]=Math.random()*2-1;return noise=b;}
function hz(m){return 440*Math.pow(2,(m-69)/12);}
function tn(out,t,type,f0,f1,dur,vol,att){
  var c=out.context,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);if(f1)o.frequency.exponentialRampToValueAtTime(f1,t+dur);
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+(att||.004));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(g);g.connect(out);o.start(t);o.stop(t+dur+.02);
}
function nz(out,t,ft,f,q,dur,vol,att){
  var c=out.context,s=c.createBufferSource(),fl=c.createBiquadFilter(),g=c.createGain();s.buffer=nbuf(c);fl.type=ft;fl.frequency.value=f;fl.Q.value=q;
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+(att||.003));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  s.connect(fl);fl.connect(g);g.connect(out);s.start(t,Math.random()*.5);s.stop(t+dur+.02);
}
/* ── 효과음: 공통 효과음 통로(k.out, 공통 효과음 크기가 걸려 있음)로 ── */
function def(name,f){S.def(name,function(k){f(k.out,k.t);});}
def("qzclick",function(o,t){tn(o,t,"triangle",880,700,.05,.07);});
def("qzpick",function(o,t){tn(o,t,"sine",hz(79),0,.12,.14);tn(o,t+.05,"sine",hz(84),0,.16,.1);nz(o,t,"highpass",4000,.7,.04,.05);});            /* 골랐어요: 톡 딩 */
def("qzother",function(o,t){tn(o,t,"sine",hz(91),0,.06,.035);});                                                                        /* 다른 사람이 골랐어요(작게) */
def("qzgood",function(o,t){[72,76,79,84].forEach(function(m,i){tn(o,t+i*.07,"triangle",hz(m),0,.32,.13);});tn(o,t+.28,"sine",hz(88),0,.5,.08);}); /* 정답 */
def("qzbad",function(o,t){tn(o,t,"triangle",hz(64),hz(60),.22,.14);tn(o,t+.18,"triangle",hz(60),hz(55),.34,.13);});                     /* 오답(낮게 두 음) */
def("qzout",function(o,t){tn(o,t,"sine",hz(55),hz(43),.6,.18);nz(o,t,"lowpass",700,.7,.3,.08,.02);});                                   /* 탈락 */
def("qzq",function(o,t){tn(o,t,"sine",hz(76),0,.18,.08);tn(o,t+.1,"sine",hz(83),0,.26,.08);nz(o,t,"bandpass",2400,1,.08,.03);});       /* 새 문제 */
def("qztick",function(o,t){tn(o,t,"square",1500,1300,.035,.035);tn(o,t,"triangle",620,0,.06,.05);});                                    /* 남은 3초 */
def("qzover",function(o,t){[[60,0],[64,.12],[67,.24],[72,.36],[76,.56],[79,.56],[84,.56]].forEach(function(n){tn(o,t+n[1],"triangle",hz(n[0]),0,n[1]>.5?.9:.3,.12);});});
def("qzbuy",function(o,t){tn(o,t,"sine",hz(84),0,.12,.1);tn(o,t+.08,"sine",hz(91),0,.25,.1);});

/* ── 배경음: 공통 부품의 "그 자리에서 짓는 곡"(gen) 자리를 씀. 크기는 공통 배경음 조절바를 따르고, 여기서는 음원·가락의 기본 크기만 맞춤 ── */
var BASEF=.52,BASEM=.5,ev=null,bpm=112,LEN=64;
function song(){
  if(ev) return ev;ev=[];
  var root=[36,33,41,43,36,40,41,43],ch=[[60,64,67],[57,60,64],[57,60,65],[59,62,67],[60,64,67],[59,64,67],[57,60,65],[59,62,65]];
  var mel=[[[0,72,.5],[.5,76,.5],[1,79,1],[2.5,76,.5],[3,74,1]],[[0,72,1],[1,69,.5],[1.5,72,.5],[2,76,1.5]],[[0,77,.5],[.5,76,.5],[1,74,.5],[1.5,72,.5],[2,74,1.5]],[[0,79,1.5],[2,74,.5],[2.5,76,.5],[3,77,1]],
           [[0,79,.5],[.5,76,.5],[1,72,1],[2.5,79,.5],[3,81,1]],[[0,79,1],[1,76,.5],[1.5,71,.5],[2,76,1.5]],[[0,77,.5],[.5,81,.5],[1,79,1],[2,79,.5],[2.5,77,.5],[3,74,1]],[[0,72,2.5],[3,67,.5],[3.5,71,.5]]];
  for(var p=0;p<2;p++)for(var b=0;b<8;b++){
    var o=(p*8+b)*4;
    ev.push([o,"bass",root[b],.9],[o+1.5,"bass",root[b]+7,.4],[o+2,"bass",root[b]+12,.9],[o+3,"bass",root[b]+7,.5]);
    ch[b].forEach(function(n){ev.push([o+1,"stab",n],[o+3,"stab",n]);});
    ev.push([o,"kick"],[o+2,"kick"],[o+1,"snap"],[o+3,"snap"]);for(var k=0;k<4;k++)ev.push([o+k+.5,"hat"]);
    mel[b].forEach(function(n){ev.push([o+n[0],p?"vibe":"lead",n[1],n[2]]);});
  }
  ev.sort(function(a,b){return a[0]-b[0];});return ev;
}
var INS={
  bass:function(o,t,m,d){tn(o,t,"triangle",hz(m),0,Math.max(.16,d*.85),.3,.01);tn(o,t,"sine",hz(m),0,Math.max(.16,d*.85),.24,.01);},
  stab:function(o,t,m){tn(o,t,"triangle",hz(m),0,.16,.045,.005);},
  lead:function(o,t,m,d){tn(o,t,"square",hz(m),0,Math.max(.2,d*.8),.028,.006);tn(o,t,"triangle",hz(m),0,Math.max(.2,d*.85),.07,.006);},
  vibe:function(o,t,m,d){tn(o,t,"sine",hz(m),0,Math.max(.45,d),.11,.006);tn(o,t,"sine",hz(m)*4,0,.1,.016,.003);},
  hat:function(o,t){nz(o,t,"highpass",7500,.7,.04,.026);},
  snap:function(o,t){nz(o,t,"bandpass",1900,.9,.09,.05,.004);},
  kick:function(o,t){tn(o,t,"sine",120,46,.15,.32);}
};
var run=null;
function bgmOut(out){bg=out.context.createGain();bg.gain.value=(fbuf?BASEF:BASEM)*(low?.3:1);bg.connect(out);return bg;}
function startFile(r){var s=r.ac.createBufferSource();s.buffer=fbuf;s.loop=true;s.connect(r.g);s.start(r.ac.currentTime+.05);r.src=s;}
function startMel(r){
  var E=song(),beat=60/bpm;r.i=0;r.t0=r.ac.currentTime+.12;
  r.iv=setInterval(function(){
    var ac=r.ac;if(ac.state!=="running") return;
    if(r.t0+E[r.i][0]*beat<ac.currentTime-.5) r.t0=ac.currentTime+.1-E[r.i][0]*beat;   /* 쉬었다 돌아오면 그 자리부터 */
    var until=ac.currentTime+.3;
    for(var guard=0;guard<300;guard++){
      var e=E[r.i],t=r.t0+e[0]*beat;if(t>until) break;
      if(t>ac.currentTime-.05) try{INS[e[1]](r.g,Math.max(t,ac.currentTime),e[2],(e[3]||1)*beat);}catch(x){}
      r.i++;if(r.i>=E.length){r.i=0;r.t0+=LEN*beat;}
    }
  },90);
}
function stopRun(){if(!run)return;var r=run;run=null;if(r.iv)clearInterval(r.iv);if(r.src)try{r.src.stop();}catch(e){}try{r.g.disconnect();}catch(e){}}
S.tracks.quiz={vol:.5,gen:{
  start:function(ac,out){
    stopRun();var r=run={ac:ac,g:null};
    if(FILE&&!fbad&&!fbuf){
      if(!fbusy){fbusy=true;fetch(FILE).then(function(x){if(!x.ok)throw 0;return x.arrayBuffer();}).then(function(ab){return new Promise(function(ok,no){ac.decodeAudioData(ab,ok,no);});})
        .then(function(b){fbuf=b;fbusy=false;if(run===r){stopRun();S.tracks.quiz.gen.start(ac,out);}},function(){fbad=true;fbusy=false;});}
    }
    r.g=bgmOut(out);
    if(fbuf) startFile(r); else startMel(r);
  },
  stop:stopRun
}};
/* 버저 모드에서 문제를 읽는 동안 배경음을 작게(부드럽게) */
var low=false;
function duck(on){on=!!on;if(on===low)return;low=on;if(bg)try{bg.gain.setTargetAtTime((fbuf?BASEF:BASEM)*(low?.3:1),bg.context.currentTime,.25);}catch(e){}}
def("qzbuzz",function(o,t){tn(o,t,"triangle",hz(76),0,.3,.2);tn(o,t+.02,"sine",hz(83),0,.42,.13);nz(o,t,"highpass",3500,.7,.03,.06);});            /* 버저: 띵 */
def("qzx",function(o,t){[0,.17].forEach(function(d){tn(o,t+d,"square",hz(59),0,.12,.07);tn(o,t+d,"triangle",hz(59),0,.13,.16);});});                    /* 틀림: 삐빅 */
def("qzo",function(o,t){[79,84].forEach(function(m,i){tn(o,t+i*.13,"triangle",hz(m),0,.5,.17);tn(o,t+i*.13,"sine",hz(m+12),0,.4,.05);});tn(o,t+.3,"sine",hz(88),0,.7,.09);});   /* 맞음: 딩동 */
window.QZSND={duck:duck,
  get:function(k){return (S.vol?S.vol(k):100)/100;},
  set:function(k,v){if(S.setVol)S.setVol(k,Math.round((+v||0)*100));},
  playing:function(){return !!run;},
  file:function(){return FILE?(fbuf?"ok":fbad?"bad":"wait"):"none";},
  stats:function(){var E=song(),by={};E.forEach(function(e){by[e[1]]=(by[e[1]]||0)+1;});return {n:E.length,by:by,beats:LEN,bpm:bpm,bad:E.filter(function(e){return !INS[e[1]]||e[0]<0||e[0]>=LEN;}).length};}
};
})();
