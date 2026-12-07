/* 골프 배경음 "바람 언덕". 직접 지은 가락입니다(음원 파일·AI 생성 없음). 8마디 두 바퀴, 92bpm. C G Am F | C Em F G */
(function(){
var S=window.G3SND,ev=[],root=[48,43,45,41,48,40,41,43],ch=[[60,64,67],[59,62,67],[60,64,69],[60,65,69],[60,64,67],[59,64,67],[60,65,69],[59,62,67]];
var lead=[[[0,79,1.5],[1.5,76,.5],[2,72,2]],[[0,74,1],[1,71,1],[2.5,74,1.5]],[[0,76,1],[1.5,72,.5],[2,69,2]],[[0,72,1],[1,77,1],[2,76,2]],
 [[0,79,1],[1,84,1],[2,79,1.5]],[[0,76,1.5],[2,74,.5],[2.5,71,1.5]],[[0,72,1],[1.5,74,.5],[2,77,2]],[[0,79,1.5],[2,74,2]]];
for(var p=0;p<2;p++)for(var b=0;b<8;b++){
  var o=(p*8+b)*4;ev.push([o,"bass",root[b],1.8],[o+2.5,"bass",root[b],1]);
  ch[b].forEach(function(n){ev.push([o,"pad",n,3.9]);});
  for(var k=0;k<4;k++)ev.push([o+k+.5,"pluck",ch[b][k%3],.5]);
  ev.push([o+1,"brush"],[o+3,"brush"],[o,"hat",0],[o+2,"hat",0]);
  if(p===0||b%2)lead[b].forEach(function(n){ev.push([o+n[0],"vibe",n[1]-(p?12:0),n[2]]);});
}
S.tracks.golf={bpm:92,len:64,vol:.42,ev:ev,file:/[?&]noassets/.test(location.search)?null:"../assets/golf/bgm/golf.mp3"};
if(!S.def) return;
S.def("gshot",function(k){k.noise(k.t,"bandpass",900,3200,1,.12,.3,.02);k.tone(k.t+.04,"triangle",1500,500,.06,.35);k.noise(k.t+.04,"highpass",3000,0,.7,.04,.3);});
S.def("gace",function(k){[72,76,79,84,88].forEach(function(m,i){k.tone(k.t+i*.09,"triangle",k.hz(m),0,.5,.16);});});
S.def("gclack",function(k){k.tone(k.t,"triangle",1250,700,.07,.4);k.tone(k.t,"sine",320,140,.14,.35);k.noise(k.t,"highpass",2600,0,.7,.04,.25);});
S.def("gputt",function(k){k.tone(k.t,"triangle",900,620,.06,.25);});
S.def("gland",function(k){k.tone(k.t,"sine",170,80,.1,.25);k.noise(k.t,"lowpass",600,200,.8,.08,.16);});
S.def("gsand",function(k){k.noise(k.t,"bandpass",1400,500,.6,.28,.32,.01);});
S.def("gwater",function(k){k.noise(k.t,"lowpass",1600,300,.8,.5,.4,.02);k.tone(k.t+.06,"sine",380,130,.25,.22);});
S.def("gtree",function(k){for(var i=0;i<4;i++)k.noise(k.t+i*.05,"bandpass",2200-i*250,1500,1.2,.09,.18);});
S.def("gpole",function(k){k.tone(k.t,"square",1300,1200,.08,.07);});
S.def("gcup",function(k){for(var i=0;i<4;i++)k.tone(k.t+i*.07,"triangle",520-i*50,380,.06,.28-i*.05);});
})();
