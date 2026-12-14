/* 3구·4구 소리. 배경음은 음원 파일(../assets/carom/bgm, 출처.md)이고 못 받으면 아래 코드 가락("오후의 캐롬", 직접 지은 것)으로 대신합니다. 공·쿠션 효과음은 포켓볼 것(../assets/pool/sfx)을 같이 씁니다.
   포켓볼 가락의 짜임을 4도 올리고(Gm7 C7 Fmaj7 D7 | Gm7 B♭m6 Am7 D7) 조금 빠르게(104bpm), 첫 바퀴 멜로디는 한 옥타브 높게. */
(function(){
var S=window.G3SND,ev=[],w=[[38,41,45,47],[43,47,50,49],[36,40,43,46],[45,49,52,51],[38,41,45,42],[41,44,48,41],[40,43,47,46],[45,43,40,37]];
var ch=[[60,65,69],[59,65,69],[59,64,67],[61,67,70],[60,65,69],[60,65,68],[59,62,67],[61,64,67]];
var lead=[[[.66,77,.6],[1.5,76,.4],[2,74,1.2],[3.66,72,.3]],[[0,71,1],[1.66,74,.5],[2.5,79,1.2]],[[0,76,1.4],[2,71,.5],[2.66,72,1]],[[.66,73,.5],[1.5,76,.5],[2.66,79,1]],
  [[0,81,1],[1.66,77,.6],[2.66,74,.8]],[[0,72,.6],[.66,74,.6],[2,80,1.4]],[[0,79,1],[1.66,76,.5],[2.5,71,1]],[[.66,73,.5],[1.5,70,.5],[2.5,69,1]]];
w=w.map(function(r){return r.map(function(n){return n+5;});});ch=ch.map(function(r){return r.map(function(n){return n+5;});});lead=lead.map(function(r){return r.map(function(n){return [n[0],n[1]+5,n[2]];});});
for(var p=0;p<2;p++)for(var b=0;b<8;b++){
  var o=(p*8+b)*4;
  w[b].forEach(function(n,i){ev.push([o+i,"bass",n,.9]);});
  [0,1,1.66,2,3,3.66].forEach(function(k){ev.push([o+k,"hat",k%2===1?1:0]);});
  ev.push([o+1,"brush"],[o+3,"brush"],[o,"kick"]);
  [p?.66:1.66,3.66].forEach(function(h){ch[b].forEach(function(n){ev.push([o+h,"stab",n,.3]);});});
  if(p===1||b<4)lead[b].forEach(function(n){ev.push([o+n[0],"vibe",n[1]-(p?12:0),n[2]]);});
}
S.tracks.carom={bpm:104,len:64,vol:.4,ev:ev};
if(!/[?&]noassets/.test(location.search)){
  S.tracks.carom.file="../assets/carom/bgm/carom.mp3";
  S.loadSfx("../assets/pool/sfx/",["pcue","pball","pball2","prail","ppot","pbreak","good","bust","over","click","turn"]);
}
/* 효과음: 파형과 잡음으로 만든 것 */
if(S.def){
S.def("pcue",function(k){k.tone(k.t,"triangle",520,260,.06,.4);k.noise(k.t,"bandpass",1800,900,1.5,.04,.3);});
S.def("pball",function(k){k.tone(k.t,"sine",1900,1500,.05,.34);k.tone(k.t,"triangle",3100,2400,.025,.16);k.noise(k.t,"highpass",3500,0,.8,.02,.14);});
S.def("pball2",function(k){k.tone(k.t,"sine",1700,1400,.04,.1);});
S.def("prail",function(k){k.tone(k.t,"sine",170,95,.1,.3);k.noise(k.t,"lowpass",500,220,.8,.07,.2);});
S.def("pbreak",function(k){for(var i=0;i<5;i++)k.tone(k.t+i*.018,"sine",1900-i*90,1400,.05,.26);k.noise(k.t,"highpass",2800,0,.8,.09,.2);});
S.def("ppot",function(k){k.tone(k.t,"sine",210,85,.2,.4);k.tone(k.t+.09,"triangle",420,300,.06,.16);k.noise(k.t+.12,"lowpass",420,160,1,.3,.22);});
}
})();
