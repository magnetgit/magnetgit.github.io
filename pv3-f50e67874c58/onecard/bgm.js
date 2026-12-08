/* 원카드 배경음 "카드 탁자의 저녁". 직접 지은 가락입니다(음원 파일·AI 생성 없음). 느린 스윙, 92bpm, 8마디 두 바퀴. Dm7 G7 Cmaj7 A7 | Dm7 G7 Em7 A7 */
(function(){
var S=window.G3SND,ev=[],root=[50,43,48,45,50,43,52,45],ch=[[62,65,69,72],[59,62,65,67],[60,64,67,71],[61,64,67,69],[62,65,69,72],[59,62,65,67],[59,62,64,67],[61,64,67,69]];
var lead=[[[0,77,1],[1.5,76,.5],[2,74,1.5]],[[0,71,.5],[.66,74,.5],[1.33,77,1],[2.5,76,1]],[[0,76,2],[2,79,1.5]],[[0,76,1],[1,73,1],[2.5,69,1]],
  [[0,74,1],[1,77,.5],[1.66,81,1.5]],[[0,79,1],[1,77,.5],[1.66,74,1.5]],[[0,76,1],[1,74,1],[2,71,1.5]],[[0,73,1],[1,76,1],[2,69,2]]];
for(var p=0;p<2;p++)for(var b=0;b<8;b++){
  var o=(p*8+b)*4;
  [0,1,2,3].forEach(function(k){ev.push([o+k,"bass",root[b]+(k===2?7:k===3?(k%2?5:0):0),.8]);});
  ch[b].forEach(function(n){ev.push([o+1.66,"pad",n,1.2]);});
  [0,1,2,3].forEach(function(k){ev.push([o+k,"brush"]);ev.push([o+k+.66,"hat",0]);});
  if(p===1||b<4)lead[b].forEach(function(n){ev.push([o+n[0],p?"vibe":"pluck",n[1],n[2]]);});
}
S.tracks.onecard={bpm:92,len:64,vol:.38,ev:ev};
/* 카드 소리: 종이가 스치는 짧은 소리 */
S.def("cdeal",function(k){k.noise(k.t,"bandpass",3200,1800,1.4,.07,.16);});
S.def("cthrow",function(k){k.noise(k.t,"bandpass",2400,4200,1.2,.11,.18,.02);});
S.def("cland",function(k){k.noise(k.t,"lowpass",1800,700,.8,.05,.22);k.tone(k.t,"triangle",240,150,.05,.08);});
S.def("cshuffle",function(k){for(var i=0;i<9;i++)k.noise(k.t+i*.045,"bandpass",2600+Math.random()*900,1800,1.5,.04,.12);});
S.def("catk",function(k){k.tone(k.t,"triangle",220,140,.18,.2);k.noise(k.t,"lowpass",900,300,1,.14,.2);});
S.def("cblock",function(k){k.tone(k.t,"square",660,660,.05,.06);k.tone(k.t+.06,"square",880,880,.08,.05);});
S.def("ccall",function(k){[79,84].forEach(function(m,i){k.tone(k.t+i*.08,"sine",k.hz(m),0,.2,.15);});});
S.def("ccatch",function(k){k.tone(k.t,"triangle",520,260,.16,.2);k.tone(k.t+.1,"sine",k.hz(72),0,.25,.12);});
})();
