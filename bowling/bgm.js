/* 볼링 배경음 "달밤 레인". 음원 파일(assets/bowling/bgm)을 먼저 틀고, 못 받으면 직접 지은 이 가락으로 대신합니다. 8마디 두 바퀴, 118bpm. Am F C G | Am F G E */
(function(){
var S=window.G3SND,ev=[],root=[45,41,48,43,45,41,43,40],ch=[[57,60,64],[57,60,65],[55,60,64],[55,59,62],[57,60,64],[57,60,65],[55,59,62],[56,59,64]];
var lead=[[[0,76,1],[1.5,72,.5],[2,74,1],[3,72,1]],[[0,69,1.5],[2,72,1],[3,77,1]],[[0,76,1],[1,79,.5],[1.5,76,1],[3,72,1]],[[0,74,2],[2.5,71,.5],[3,67,1]],
  [[0,72,.5],[.5,76,.5],[1,81,1.5],[3,79,1]],[[0,77,1],[1.5,76,.5],[2,72,1.5]],[[0,74,1],[1,71,.5],[1.5,74,.5],[2,79,1.5]],[[0,80,1],[1,76,1],[2,71,1.5]]];
for(var p=0;p<2;p++)for(var b=0;b<8;b++){
  var o=(p*8+b)*4;
  [0,1.5,2,3.5].forEach(function(k,i){ev.push([o+k,"bass",root[b]+(i===3?12:0)-(root[b]>45?12:0),.5]);});
  for(var k=0;k<8;k++)ev.push([o+k*.5,"hat",k%2]);
  ev.push([o,"kick"],[o+2.5,"kick"],[o+1,"brush"],[o+3,"brush"]);
  [.5,2.5].forEach(function(h){ch[b].forEach(function(n){ev.push([o+h,"stab",n,.4]);});});
  if(p===0||b%2)lead[b].forEach(function(n){ev.push([o+n[0],p?"pluck":"vibe",n[1]-(p?12:0),n[2]]);});
}
S.tracks.bowling={file:"../assets/bowling/bgm/bowling.mp3",bpm:118,len:64,vol:.45,ev:ev};
/* 효과음: 잡음과 파형으로 만든 것 */
S.def("broll",function(k){k.noise(k.t,"lowpass",190,320,1,2.1,.5,.2);k.tone(k.t,"sine",62,48,.2,.4);});
S.def("bhit",function(k){for(var i=0;i<9;i++){var t=k.t+Math.random()*.28*(i/9+.15);k.tone(t,"triangle",700+Math.random()*900,420,.07,.2);k.noise(t,"bandpass",1500+Math.random()*1600,900,2,.07,.3);}k.noise(k.t,"lowpass",900,200,.8,.3,.4);});
S.def("strike",function(k){[72,76,79,84].forEach(function(m,i){k.tone(k.t+i*.08,"triangle",k.hz(m),0,.4,.16);});});
S.def("spare",function(k){[76,81].forEach(function(m,i){k.tone(k.t+i*.09,"sine",k.hz(m),0,.3,.16);});});
S.def("bgut",function(k){k.tone(k.t,"sine",130,55,.3,.35);k.noise(k.t,"lowpass",260,120,1,.9,.3);});
S.loadSfx("../assets/bowling/sfx/",["broll","bhit","bgut","strike","spare","good","bust","over","click","turn"]);
})();
