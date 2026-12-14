/* 윷놀이 배경음. 음원 파일(../assets/yut/bgm, 출처.md)을 쓰고, 못 받으면 아래 직접 지은 가락 "마당 한 바퀴"로 대신합니다.
   다섯 음(도 레 미 솔 라)으로 된 가락을 세 박씩 흔들리게(굿거리처럼) 짰습니다. 8마디 두 바퀴, 92bpm. */
(function(){
var S=window.G3SND,ev=[];
/* 한 마디 = 4박, 박마다 세 쪽(셋잇단) */
var root=[48,45,43,48,45,50,43,48];
var mel=[
  [[0,72,1],[1,74,.67],[1.67,76,.33],[2,79,1.5],[3.67,76,.33]],
  [[0,74,1],[1,72,.67],[1.67,69,.33],[2,72,2]],
  [[0,67,.67],[.67,69,.33],[1,72,1],[2,74,.67],[2.67,76,.33],[3,74,1]],
  [[0,72,1.5],[1.67,69,.33],[2,67,2]],
  [[0,76,1],[1,79,.67],[1.67,81,.33],[2,79,1],[3,76,1]],
  [[0,74,.67],[.67,76,.33],[1,74,1],[2,72,1.5],[3.67,74,.33]],
  [[0,76,1],[1,74,.67],[1.67,72,.33],[2,69,1],[3,67,1]],
  [[0,69,.67],[.67,72,.33],[1,74,1],[2,72,2]]
];
for(var p=0;p<2;p++)for(var b=0;b<8;b++){
  var o=(p*8+b)*4;
  ev.push([o,"bass",root[b],1.5],[o+2,"bass",root[b]+7,1.5]);
  /* 장구 비슷한 자리: 덩(kick+brush) 기덕(rim) */
  ev.push([o,"kick"],[o,"brush"],[o+1.67,"rim"],[o+2,"brush"],[o+3,"kick"],[o+3.67,"rim"]);
  for(var k=0;k<4;k++)ev.push([o+k+.67,"hat",0]);
  ev.push([o,"pad",root[b]+24,3.8],[o,"pad",root[b]+31,3.8]);
  mel[b].forEach(function(n){ev.push([o+n[0],p?"vibe":"pluck",n[1]+(p&&b>3?0:0),n[2]]);});
}
S.tracks.yut={bpm:92,len:64,vol:.4,ev:ev};
if(!/[?&]noassets/.test(location.search))S.tracks.yut.file="../assets/yut/bgm/yut.mp3";   /* 못 받으면 위 가락으로 대신 */
/* 효과음: 나무 윷가락 소리, 말 걸음, 잡기, 나기 */
S.def("ytoss",function(k){for(var i=0;i<4;i++){var t=k.t+i*.03;k.noise(t,"bandpass",900+i*180,500,3,.05,.2);}});
S.def("yland",function(k){for(var i=0;i<4;i++){var t=k.t+i*.045+Math.random()*.02;k.tone(t,"triangle",520+Math.random()*180,260,.07,.22);k.noise(t,"bandpass",2200,900,2,.04,.25);}});
S.def("yyut",function(k){[72,76,79].forEach(function(m,i){k.tone(k.t+i*.08,"triangle",k.hz(m),0,.25,.14);});});
S.def("ymo",function(k){[72,76,79,84].forEach(function(m,i){k.tone(k.t+i*.08,"triangle",k.hz(m),0,.3,.15);});k.tone(k.t+.34,"sine",k.hz(88),0,.5,.08);});
S.def("yback",function(k){k.tone(k.t,"triangle",500,260,.25,.18);});
S.def("ystep",function(k){k.tone(k.t,"triangle",620,420,.06,.15);k.noise(k.t,"bandpass",2400,0,2,.02,.1);});
S.def("yhit",function(k){k.tone(k.t,"triangle",320,90,.22,.4);k.noise(k.t,"lowpass",1200,300,1,.15,.32);k.tone(k.t+.12,"sine",700,1250,.35,.1);});
S.def("yhome",function(k){[76,79,84,88].forEach(function(m,i){k.tone(k.t+i*.09,"sine",k.hz(m),0,.35,.14);});});
S.def("ytrap",function(k){k.tone(k.t,"square",220,110,.25,.08);k.noise(k.t,"lowpass",800,200,1,.2,.25);});
S.def("ycard",function(k){[81,86,93].forEach(function(m,i){k.tone(k.t+i*.06,"sine",k.hz(m),0,.3,.09);});});
S.def("ygust",function(k){k.noise(k.t,"bandpass",600,1800,1.5,.7,.25);});
})();
