/* 오목 배경음. 음원 파일(../assets/omok/bgm, 출처.md)을 쓰고, 못 받으면 아래 직접 지은 가락 "툇마루의 한 수"로 대신합니다. 오음 음계, 8마디 두 바퀴, 78bpm. D Bm G A | D F#m G A */
(function(){
var S=window.G3SND,ev=[],root=[38,35,43,45,38,42,43,45],pad=[[62,66,69],[59,62,66],[59,62,67],[61,64,69],[62,66,69],[61,66,69],[59,62,67],[61,64,69]];
/* 가락: [박, 음, 길이] (D 오음: D E F# A B) */
var lead=[[[0,74,1.5],[1.5,76,.5],[2,78,2]],[[0,76,1],[1,74,1],[2,71,2]],[[0,71,1],[1,74,1],[2,76,1.5],[3.5,74,.5]],[[0,76,3],[3,78,1]],
  [[0,81,1.5],[1.5,78,.5],[2,76,1],[3,74,1]],[[0,78,2],[2,81,1],[3,83,1]],[[0,81,1],[1,78,1],[2,76,1],[3,71,1]],[[0,74,4]]];
for(var p=0;p<2;p++)for(var b=0;b<8;b++){
  var o=(p*8+b)*4;
  ev.push([o,"bass",root[b],1.8],[o+2.5,"bass",root[b]+7,1.2]);
  pad[b].forEach(function(n){ev.push([o,"pad",n,3.6]);});
  ev.push([o+1,"stab",pad[b][2]+12,.3],[o+3,"stab",pad[b][1]+12,.3]);
  ev.push([o+2,"hat",0]);
  if(p===0||b>1)lead[b].forEach(function(n){ev.push([o+n[0],p?"vibe":"pluck",n[1]-(p?0:12),n[2]]);});
}
S.tracks.omok={bpm:78,len:64,vol:.36,ev:ev};
if(!/[?&]noassets/.test(location.search))S.tracks.omok.file="../assets/omok/bgm/omok.mp3";   /* 못 받으면 위 가락으로 대신 */
/* 효과음: 돌 놓는 소리(딱), 금지된 자리, 다섯 줄, 이김·짐 */
S.def("put",function(k){k.noise(k.t,"bandpass",3200,1800,3,.03,.5);k.tone(k.t,"triangle",1150,620,.05,.28);k.tone(k.t,"sine",210,140,.09,.2);});
S.def("ban",function(k){k.tone(k.t,"square",k.hz(57),k.hz(55),.12,.05);k.tone(k.t+.1,"square",k.hz(55),k.hz(52),.14,.05);});
S.def("line",function(k){[74,78,81,86].forEach(function(m,i){k.tone(k.t+i*.08,"sine",k.hz(m),0,.4,.13);});});
S.def("win",function(k){[[74,0],[78,.12],[81,.24],[86,.4],[90,.4]].forEach(function(n){k.tone(k.t+n[1],"triangle",k.hz(n[0]),0,n[1]>.3?.9:.3,.14);});});
S.def("lose",function(k){[[69,0],[66,.18],[62,.36]].forEach(function(n){k.tone(k.t+n[1],"sine",k.hz(n[0]),0,.45,.12);});});
})();
