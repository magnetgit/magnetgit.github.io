/* 루도 배경음 "거실의 오후". 직접 지은 가락입니다(음원 파일·AI 생성 없음). 8마디 두 바퀴, 104bpm. C Am F G | C Em F G */
(function(){
var S=window.G3SND,ev=[],root=[48,45,41,43,48,40,41,43],ch=[[60,64,67],[60,64,69],[60,65,69],[59,62,67],[60,64,67],[59,64,67],[60,65,69],[59,62,67]];
var lead=[[[0,76,1],[1,79,.5],[1.5,76,.5],[2,72,1.5]],[[.5,72,.5],[1,76,1],[2,74,.5],[2.5,72,1]],[[0,69,1],[1,72,.5],[1.5,77,1.5]],[[0,74,1],[1.5,71,.5],[2,74,1.5]],
  [[0,79,.5],[.5,76,.5],[1,79,1],[2.5,84,1]],[[0,83,1],[1,79,.5],[1.5,76,1.5]],[[0,77,.5],[.5,76,.5],[1,72,1],[2.5,69,1]],[[0,71,1],[1,74,1],[2,67,1.5]]];
for(var p=0;p<2;p++)for(var b=0;b<8;b++){
  var o=(p*8+b)*4;
  ev.push([o,"bass",root[b],.9],[o+2,"bass",root[b]+7>50?root[b]-5:root[b]+7,.9]);
  [1,3].forEach(function(k){ch[b].forEach(function(n){ev.push([o+k,"stab",n,.4]);});ev.push([o+k,"brush"]);});
  ev.push([o,"kick"]);for(var k=0;k<4;k++)ev.push([o+k+.5,"hat",0]);
  if(p===0||b>3)lead[b].forEach(function(n){ev.push([o+n[0],p?"vibe":"pluck",n[1],n[2]]);});
}
S.tracks.ludo={bpm:104,len:64,vol:.42,ev:ev};
S.def("lroll",function(k){for(var i=0;i<6;i++){var t=k.t+i*.1+Math.random()*.03;k.noise(t,"bandpass",1500+Math.random()*700,900,2,.045,.35);k.tone(t,"triangle",420+Math.random()*160,240,.05,.16);}});
S.def("ldie",function(k){k.noise(k.t,"bandpass",1200,700,2,.06,.4);k.tone(k.t,"triangle",330,180,.08,.22);});
S.def("lhome",function(k){[76,81,88].forEach(function(m,i){k.tone(k.t+i*.09,"sine",k.hz(m),0,.35,.15);});});
S.def("lsix",function(k){k.tone(k.t,"sine",k.hz(79),0,.14,.12);k.tone(k.t+.1,"sine",k.hz(84),0,.25,.12);});
S.def("lstep",function(k){k.tone(k.t,"triangle",560,390,.06,.16);k.noise(k.t,"bandpass",2000,0,2,.02,.12);});
S.def("lhit",function(k){k.tone(k.t,"triangle",300,90,.2,.4);k.noise(k.t,"lowpass",1200,300,1,.15,.35);k.tone(k.t+.12,"sine",700,1250,.4,.1);});
})();
/* 니트로5에서 만든 음원(assets/ludo, 출처.md 참고). 못 받으면 위의 가락과 코드 소리로 대신합니다 */
(function(){
var S=window.G3SND,A="../assets/ludo/";
if(/[?&]noassets/.test(location.search)) return;
S.tracks.ludo.file=A+"bgm/ludo.mp3";
S.loadSfx(A+"sfx/",["bust","click","good","ldie","lhit","lhome","lroll","lsix","lstep","over","turn"]);
})();
