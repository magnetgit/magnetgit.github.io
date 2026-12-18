/* 알까기 소리. 배경음은 음원 파일(../assets/alkkagi/bgm, 출처.md)이고 못 받으면 아래 코드 가락("툇마루 오후", 직접 지은 것)으로 대신합니다. 효과음은 파형·잡음으로 만듭니다.
   라 장조 5음(레 미 파# 라 시)으로 쓴 느린 가락: 뜯는 소리(pluck) 멜로디 + 부드러운 화음(pad) + 가벼운 장단(rim·brush). */
(function(){
var S=window.G3SND,ev=[];
/* 8마디 화음 뿌리음(낮은 음)과 화음 */
var root=[38,43,47,45,38,43,45,38],ch=[[62,66,69],[62,67,71],[62,66,71],[61,64,69],[62,66,69],[59,62,67],[61,64,69],[62,66,69]];
/* 멜로디 [박, 음, 길이] — 마디마다 */
var mel=[[[0,74,1],[1,76,.5],[1.5,78,.5],[2,81,1.5]],[[0,83,1],[1,81,.5],[1.5,78,.5],[2,76,2]],
  [[0,78,.5],[.5,81,.5],[1,83,1],[2,86,1],[3,83,1]],[[0,81,1.5],[1.5,78,.5],[2,76,2]],
  [[0,74,.5],[.5,76,.5],[1,78,1],[2,76,.5],[2.5,74,.5],[3,71,1]],[[0,74,1],[1,76,1],[2,78,2]],
  [[0,81,1],[1,78,.5],[1.5,76,.5],[2,74,1],[3,71,1]],[[0,74,3]]];
for(var p=0;p<2;p++)for(var b=0;b<8;b++){
  var o=(p*8+b)*4;
  ev.push([o,"bass",root[b],1.6],[o+2,"bass",root[b]+7,1.2]);
  ch[b].forEach(function(n){ev.push([o,"pad",n,3.6]);});
  ev.push([o,"kick"],[o+1.5,"rim"],[o+2.5,"rim"],[o+3,"brush"]);
  [0,1,2,3].forEach(function(k){ev.push([o+k+.5,"hat",0]);});
  mel[b].forEach(function(n){ev.push([o+n[0],"pluck",n[1]-(p?0:12),n[2]]);});
}
S.tracks.alkkagi={bpm:92,len:64,vol:.38,ev:ev};
if(!/[?&]noassets/.test(location.search))S.tracks.alkkagi.file="../assets/alkkagi/bgm/alkkagi.mp3";   /* 못 받으면 위 가락으로 대신 */
/* 효과음: 손가락으로 튕김, 알끼리 딱, 판 밖으로 떨어짐 */
if(S.def){
S.def("akflick",function(k){k.noise(k.t,"bandpass",2600,1200,2,.03,.32);k.tone(k.t,"triangle",900,520,.04,.18);});
S.def("akhit",function(k){k.tone(k.t,"sine",2300,1900,.035,.4);k.tone(k.t,"triangle",3600,3000,.02,.18);k.noise(k.t,"highpass",4200,0,.9,.015,.16);});
S.def("akhit2",function(k){k.tone(k.t,"sine",2100,1800,.03,.14);});
S.def("akfall",function(k){k.tone(k.t,"sine",420,180,.22,.3);k.noise(k.t+.18,"lowpass",900,300,1,.08,.32);k.tone(k.t+.2,"sine",1500,1200,.04,.16);});
}
})();
