/* 바람 양궁 배경음: 직접 지은 가락 "노을 사로"(음원 파일이 없을 때 쓰는 합성 곡). 8마디 두 바퀴, 92bpm, 잔잔하게(D장조).
   D A/C# Bm G | D A Em A */
(function(){
var S=window.G3SND,ev=[],NOA=/[?&]noassets/.test(location.search),VAR={ardraw:2,arshot:3,arhit:3,arhit10:2,armiss:2};
var root=[38,37,35,43,38,45,40,45],ch=[[62,66,69],[61,64,69],[62,66,71],[62,67,71],[62,66,69],[61,64,69],[64,67,71],[61,64,67]];
var lead=[[[0,74,1],[1,78,.5],[1.5,81,1.5],[3,78,1]],[[0,76,1.5],[1.5,73,.5],[2,69,2]],
  [[0,74,1],[1,78,1],[2,83,1],[3,81,.5],[3.5,78,.5]],[[0,79,1.5],[1.5,78,.5],[2,74,2]],
  [[0,81,1],[1,78,.5],[1.5,74,.5],[2,78,1.5]],[[0,76,.5],[.5,78,.5],[1,81,1],[2,85,2]],
  [[0,83,1],[1,79,1],[2,76,1],[3,79,1]],[[0,81,1.5],[2,76,.5],[2.5,73,.5],[3,69,1]]];
for(var p=0;p<2;p++)for(var b=0;b<8;b++){
  var o=(p*8+b)*4;
  ev.push([o,"bass",root[b],1.6],[o+2.5,"bass",root[b]+7,.8]);
  ch[b].forEach(function(n,i){ev.push([o+.5+i*.5,"pluck",n,.8],[o+2.5+i*.5,"pluck",n+(i===2?0:12),.6]);ev.push([o,"pad",n,4]);});
  ev.push([o+1,"brush"],[o+3,"brush"]);if(p)ev.push([o,"kick"],[o+2.5,"kick"]);
  lead[b].forEach(function(n){ev.push([o+n[0],p?"vibe":"pad",n[1],n[2]]);if(!p)ev.push([o+n[0],"vibe",n[1]-12,n[2]]);});
}
S.tracks.archery={bpm:92,len:64,vol:.26,ev:ev,file:NOA?null:"../assets/archery/bgm/archery.mp3?v=1225-ar2"};   /* 음원 파일(AI 작곡, 출처.md)을 못 받으면 위 합성 곡 */
/* 효과음 파일(AI 로 지은 소리, 출처.md). 못 받으면 아래 합성 소리 */
if(!NOA)S.loadSfx("../assets/archery/sfx/",["ardraw","arshot","arhit","arhit10","armiss","arhit2","archeer"].concat(Object.keys(VAR).reduce(function(a,n){for(var i=2;i<=VAR[n];i++)a.push(n+"_"+i);return a;},[])));
/* 같은 소리를 되풀이하지 않게 변주 중 하나를 고름(파일을 받았을 때만) */
window.ARSFX=function(n){var k=VAR[n]||1,i=1+((Math.random()*k)|0);if(i>1&&S.files()["sfx:"+n+"_"+i]==="ok")n=n+"_"+i;S.sfx(n);};
/* 결과 화면 음악(AI 작곡). 파일을 못 받으면 조용히 넘어감 */
if(!NOA)S.tracks.archery_result={bpm:104,len:64,vol:.3,file:"../assets/archery/bgm/archery-result.mp3?v=1225-ar2"};
/* 바람 소리: 이음매 없는 고리 하나를 바람 세기에 맞춰 크게·작게. 소리 장치는 효과음 쪽에 얹음 */
(function(){
  var W={ab:null,buf:null,busy:0,src:null,g:null,out:null,want:0},LOOP=10.9315,PAD=.15;
  if(!NOA)fetch("../assets/archery/sfx/arwind.mp3?v=1225-ar2").then(function(r){return r.ok?r.arrayBuffer():null;}).then(function(ab){W.ab=ab;},function(){});
  S.def("arwind0",function(k){W.out=k.out;});
  function up(){
    if(!W.out){if(W.want<=0)return;S.sfx("arwind0");if(!W.out)return;}
    var ctx=W.out.context;
    if(!W.buf){if(W.ab&&!W.busy){W.busy=1;var ab=W.ab;W.ab=null;try{ctx.decodeAudioData(ab,function(b){W.buf=b;up();},function(){});}catch(e){}}return;}
    if(!W.src){try{W.g=ctx.createGain();W.g.gain.value=0;W.g.connect(W.out);W.src=ctx.createBufferSource();W.src.buffer=W.buf;W.src.loop=true;W.src.loopStart=PAD;W.src.loopEnd=PAD+LOOP;W.src.connect(W.g);W.src.start(0,PAD);}catch(e){W.src=null;return;}}
    try{W.g.gain.setTargetAtTime(S.mode()>=2?0:W.want,ctx.currentTime,.7);}catch(e){}
  }
  /* sp = 바람 세기(m/s). 0 이면 끔 */
  window.ARWIND=function(sp){W.want=sp>0?Math.min(1,.1+sp*.11):0;up();};
})();
/* 시위 당김(나무 삐걱), 발사(시위 튕김 + 바람), 꽂힘(짚 과녁 퍽), 10점·X(맑은 화음, 번쩍임 없음), 빗나감(풀숲), 남은 시간 똑딱 */
S.def("ardraw",function(k){k.noise(k.t,"bandpass",420,760,6,.07,.38,.05);k.tone(k.t,"triangle",92,118,.36,.035,.08);});
S.def("arshot",function(k){k.tone(k.t,"triangle",210,96,.16,.2,.002);k.tone(k.t,"sine",420,180,.07,.07,.002);k.noise(k.t+.02,"bandpass",2600,900,1.1,.11,.34,.02);});
S.def("arshot2",function(k){k.tone(k.t,"triangle",200,100,.12,.06,.002);k.noise(k.t+.02,"bandpass",2200,900,1.1,.035,.28,.02);});
S.def("arhit",function(k){k.tone(k.t,"sine",150,70,.14,.3,.002);k.noise(k.t,"lowpass",1300,300,1,.24,.11);k.tone(k.t+.01,"triangle",620,480,.05,.04);});
S.def("arhit2",function(k){k.tone(k.t,"sine",140,70,.1,.08,.002);k.noise(k.t,"lowpass",1000,300,1,.07,.09);});
S.def("arhit10",function(k){k.tone(k.t,"sine",160,70,.14,.3,.002);k.noise(k.t,"lowpass",1500,300,1,.24,.1);});
S.def("arten",function(k){[74,78,81].forEach(function(m,i){k.tone(k.t+.08+i*.07,"sine",k.hz(m),0,.5,.07,.01);});});
S.def("arx",function(k){[74,78,81,86].forEach(function(m,i){k.tone(k.t+.08+i*.08,"sine",k.hz(m),0,.7,.075,.01);k.tone(k.t+.08+i*.08,"triangle",k.hz(m+12),0,.3,.02,.01);});});
S.def("armiss",function(k){k.noise(k.t,"bandpass",1500,500,.8,.12,.3,.03);k.tone(k.t+.05,"sine",110,70,.2,.1);});
S.def("armiss2",function(k){k.noise(k.t,"bandpass",1500,500,.8,.04,.25,.03);});
S.def("artick",function(k){k.tone(k.t,"triangle",880,0,.05,.05,.002);});
})();
