/* 견습 마법사의 할로윈 밤 · 배경음 "호박밭 왈츠" (직접 지은 가락, 3/4 박자 느낌, 132bpm, 16마디 두 바퀴)
   Dm Gm A Dm | Bb Gm A A | Dm Gm C F | Bb Gm A Dm . 음원 파일 없이 G3SND 로 합성합니다. */
(function(){
var S=window.G3SND,ev=[],root=[38,43,45,38,46,43,45,45,38,43,48,41,46,43,45,38],
 ch=[[62,65,69],[62,67,70],[61,64,69],[62,65,69],[62,65,70],[62,67,70],[61,64,69],[61,64,67],[62,65,69],[62,67,70],[60,64,67],[60,65,69],[62,65,70],[62,67,70],[61,64,69],[62,65,69]],
 mel=[[74,1,77,1,76,1],[74,2,70,1],[73,1,76,1,81,1],[77,3],[77,1,74,1,70,1],[74,2,79,1],[76,1,73,1,69,1],[73,3],
      [81,1,77,1,74,1],[79,2,74,1],[76,1,79,1,84,1],[81,3],[82,1,81,1,77,1],[79,1,74,1,70,1],[73,1,76,1,79,1],[74,3]];
for(var p=0;p<2;p++)for(var b=0;b<16;b++){
  var o=(p*16+b)*3;
  ev.push([o,"bass",root[b],.9]);ev.push([o,"kick"]);
  ch[b].forEach(function(n){ev.push([o+1,"stab",n,.4],[o+2,"stab",n,.4]);});
  ev.push([o+1,"hat",0],[o+2,"hat",0]);
  var m=mel[b],t=0;for(var i=0;i<m.length;i+=2){ev.push([o+t,p?"vibe":"pluck",m[i],m[i+1]]);t+=m[i+1];}
  if(p&&b%4===3)ev.push([o,"pad",root[b]+24,3]);
}
S.tracks.mage={bpm:132,len:96,vol:.34,ev:ev,file:null};
/* 음원 파일(AI 작곡, 출처.md)은 3D 모델을 다 받은 뒤에 받습니다(view.js 가 MAGE_BGM_FILE 을 부름. 못 부르면 20초 뒤).
   그 전에는 위 합성 곡. 받아지면 듣고 있던 합성 곡을 음원으로 바꿈 */
var BF="../assets/mage/bgm/mage.mp3?v=1220-mga",bfOn=/[?&]noassets/.test(location.search);
window.MAGE_BGM_FILE=function(){if(bfOn)return;bfOn=true;
  fetch(BF).then(function(r){return r.ok?r.arrayBuffer():null;}).then(function(ab){if(!ab)return;S.tracks.mage.file=BF;
    if(S.running&&S.running()&&S.mode()===0){S.stop();S.play("mage");}},function(){});};
setTimeout(window.MAGE_BGM_FILE,20000);   /* 음원 파일(AI 작곡, 출처.md)을 못 받으면 위 합성 곡 */
/* 효과음: 마법(퐁), 맞음(톡), 레벨 업(띠링), 다침(웅), 쓰러짐, 바람(쉬익) */
S.def("mzap",function(k){k.tone(k.t,"triangle",1200,600,.05,.05);});
S.def("mpop",function(k){k.tone(k.t,"sine",520,260,.06,.08);});
S.def("mlv",function(k){[72,76,79,84].forEach(function(m,i){k.tone(k.t+i*.08,"triangle",k.hz(m),0,.22,.12);});});
S.def("mhurt",function(k){k.tone(k.t,"sine",180,110,.18,.18);});
S.def("mdown",function(k){k.tone(k.t,"triangle",k.hz(57),k.hz(45),.6,.16);});
S.def("mwind",function(k){k.noise(k.t,"bandpass",900,2400,1,.35,.12);});
S.def("mboss",function(k){[50,53,57].forEach(function(m,i){k.tone(k.t+i*.18,"sawtooth",k.hz(m),0,.4,.05);});});
})();
