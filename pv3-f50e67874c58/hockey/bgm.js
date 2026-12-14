/* 에어하키 배경음. 음원 파일(../assets/hockey/bgm, 출처.md)을 쓰고, 못 받으면 아래 직접 지은 가락 "네온 오락실"로 대신합니다. 8마디 두 바퀴, 128bpm. Am F C G | Am F G E */
(function(){
var S=window.G3SND,ev=[],root=[45,41,48,43,45,41,43,40],ch=[[57,60,64],[57,60,65],[55,60,64],[55,59,62],[57,60,64],[57,60,65],[55,59,62],[56,59,64]];
var lead=[[[0,76,.5],[.5,79,.5],[1,81,1],[2.5,79,.5],[3,76,1]],[[0,77,.5],[.5,76,.5],[1,72,1.5],[3,74,1]],[[0,76,1],[1,79,.5],[1.5,84,1.5]],[[0,83,.5],[.5,81,.5],[1,79,2]],
  [[0,81,.5],[.5,84,.5],[1,88,1],[2.5,84,.5],[3,81,1]],[[0,84,.5],[.5,81,.5],[1,77,1],[2.5,76,1]],[[0,79,1],[1,83,1],[2,86,1]],[[0,83,1],[1,80,1],[2,76,2]]];
for(var p=0;p<2;p++)for(var b=0;b<8;b++){
  var o=(p*8+b)*4;
  for(var k=0;k<4;k++){ev.push([o+k,"bass",root[b],.45]);ev.push([o+k+.5,"bass",root[b]+12,.3]);ev.push([o+k,"kick"]);ev.push([o+k+.5,"hat",0]);}
  ev.push([o+1,"brush"],[o+3,"brush"]);
  ch[b].forEach(function(n){ev.push([o,"stab",n,.5],[o+2.5,"stab",n,.4]);});
  if(p===1||b<4)lead[b].forEach(function(n){ev.push([o+n[0],p?"vibe":"pluck",n[1],n[2]]);});
}
S.tracks.hockey={bpm:128,len:64,vol:.36,ev:ev};
if(!/[?&]noassets/.test(location.search))S.tracks.hockey.file="../assets/hockey/bgm/hockey.mp3";   /* 못 받으면 위 가락으로 대신 */
/* 효과음: 말렛으로 침(딱), 벽(퉁), 골(삐리릭), 먹힘(뚜웅) */
S.def("hhit",function(k){k.tone(k.t,"triangle",900,420,.06,.3);k.noise(k.t,"bandpass",3200,1800,3,.03,.25);});
S.def("hwall",function(k){k.tone(k.t,"sine",260,140,.08,.22);k.noise(k.t,"lowpass",900,300,1,.05,.15);});
S.def("hgoal",function(k){[72,76,79,84].forEach(function(m,i){k.tone(k.t+i*.07,"square",k.hz(m),0,.16,.06);});k.noise(k.t,"bandpass",1800,600,1,.35,.12);});
S.def("hlose",function(k){k.tone(k.t,"sawtooth",k.hz(52),k.hz(45),.45,.08);k.tone(k.t,"sine",k.hz(40),k.hz(36),.5,.18);});
})();
