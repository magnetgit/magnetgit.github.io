/* 요트 다이스 배경음 "항구의 저녁". 직접 지은 가락입니다(음원 파일·AI 생성 없음). 8마디 두 바퀴, 96bpm.
   F Dm Bb C | F Am Bb C — 느긋한 스윙 느낌. 효과음도 모두 코드로 만든 소리입니다(번쩍이는 화면 효과 없음). */
(function(){
var S=window.G3SND,ev=[],root=[41,38,46,48,41,45,46,48],ch=[[65,69,72],[62,65,69],[62,65,70],[64,67,72],[65,69,72],[64,69,72],[62,65,70],[64,67,70]];
var lead=[[[0,77,1],[1,81,.5],[1.5,79,.5],[2,77,1.5]],[[0,74,.5],[.5,77,1],[2,81,1.5]],[[0,82,1],[1,81,.5],[1.5,77,1],[3,74,.5]],[[0,76,1.5],[2,79,1],[3,72,.5]],
  [[0,84,1],[1,81,.5],[1.5,77,1.5]],[[0,76,.5],[.5,77,.5],[1,81,1],[2.5,84,1]],[[0,82,.5],[.5,81,.5],[1,79,1],[2.5,77,1]],[[0,79,1],[1,76,1],[2,77,1.5]]];
for(var p=0;p<2;p++)for(var b=0;b<8;b++){
  var o=(p*8+b)*4;
  ev.push([o,"bass",root[b],.9],[o+2,"bass",root[b]+7,.9]);
  [1,3].forEach(function(k){ch[b].forEach(function(n){ev.push([o+k,"stab",n,.4]);});ev.push([o+k,"brush"]);});
  ev.push([o,"kick"]);for(var k=0;k<4;k++)ev.push([o+k+.66,"hat",0]);
  if(p===0||b>3)lead[b].forEach(function(n){ev.push([o+n[0],p?"vibe":"pluck",n[1],n[2]]);});
}
S.tracks.yacht={bpm:96,len:64,vol:.4,ev:ev};
/* 컵 흔들기: 나무 통 안에서 주사위가 달그락 */
S.def("yshake",function(k){for(var i=0;i<9;i++){var t=k.t+i*.055+Math.random()*.02;k.noise(t,"bandpass",1800+Math.random()*900,1100,3,.035,.22);k.tone(t,"triangle",700+Math.random()*300,420,.03,.07);}});
S.def("yrat",function(k){for(var i=0;i<3;i++){var t=k.t+i*.045+Math.random()*.02;k.noise(t,"bandpass",1900+Math.random()*900,1100,3,.03,.16);k.tone(t,"triangle",720+Math.random()*300,420,.025,.05);}});
S.def("ypour",function(k){k.noise(k.t,"bandpass",900,500,1.5,.18,.16);});
S.def("yland",function(k){for(var i=0;i<4;i++){var t=k.t+i*.07+Math.random()*.03;k.noise(t,"bandpass",2200+Math.random()*800,0,3,.025,.3);k.tone(t,"triangle",520+Math.random()*200,300,.05,.12);}});
S.def("yhold",function(k){k.tone(k.t,"triangle",620,440,.06,.14);k.noise(k.t,"bandpass",2600,0,3,.02,.1);});
S.def("yscore",function(k){k.tone(k.t,"sine",k.hz(76),0,.18,.13);k.tone(k.t+.08,"sine",k.hz(81),0,.28,.12);});
S.def("yzero",function(k){k.tone(k.t,"triangle",k.hz(60),k.hz(55),.25,.12);});
S.def("yacht",function(k){[72,76,79,84,88].forEach(function(m,i){k.tone(k.t+i*.1,"triangle",k.hz(m),0,.5,.13);});});
S.def("ybonus",function(k){[79,84,88].forEach(function(m,i){k.tone(k.t+i*.09,"sine",k.hz(m),0,.35,.14);});});
})();
