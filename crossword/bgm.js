/* 십자말풀이 배경음 "연필 끝의 오후". 직접 지은 가락입니다(음원 파일·AI 생성 없음). 8마디 두 바퀴, 84bpm, 생각을 방해하지 않게 조용히.
   Gmaj7 Em7 Cmaj7 D7 | Bm7 Em7 Am7-D7 Gmaj7 */
(function(){
var S=window.G3SND,ev=[];if(!S)return;
var root=[43,40,36,38,35,40,45,43],ch=[[59,62,66],[55,59,62],[59,64,67],[60,66,69],[57,62,66],[55,59,62],[60,64,67],[59,62,66]];
var lead=[[[0,74,1],[1.5,71,.5],[2,78,1.5]],[[0,76,.5],[.5,74,.5],[1,71,2]],[[0,72,1],[1,76,.5],[1.5,79,.5],[2,83,1.5]],[[0,81,1],[1,78,1],[2,74,1.5]],
  [[0,78,.5],[.5,76,.5],[1,74,1],[2.5,71,1]],[[0,79,1.5],[2,76,.5],[2.5,74,1]],[[0,72,.5],[.5,76,.5],[1,81,1],[2,78,1.5]],[[0,79,2.5]]];
for(var p=0;p<2;p++)for(var b=0;b<8;b++){
  var o=(p*8+b)*4;
  ev.push([o,"bass",root[b],1.6],[o+2.5,"bass",root[b]+7,1]);
  ch[b].forEach(function(n){ev.push([o,"pad",n,3.8]);});
  ev.push([o+1,"brush"],[o+3,"brush"],[o+1.5,"hat",0],[o+3.5,"hat",0]);
  lead[b].forEach(function(n){ev.push([o+n[0],p?"pluck":"vibe",n[1],n[2]]);});
}
S.tracks.crossword={bpm:84,len:64,vol:.3,ev:ev};
/* 칸 고르기(종이 톡), 맞힘(연필 사각 + 맑은 두 음), 남이 맞힘(작은 한 음), 틀림(낮은 툭), 글자 열기(종이 넘김) */
S.def("cwtap",function(k){k.noise(k.t,"bandpass",2200,1500,1.4,.03,.12);});
S.def("cwok",function(k){k.noise(k.t,"bandpass",3200,2200,1.8,.09,.14);[79,83,86].forEach(function(m,i){k.tone(k.t+.05+i*.06,"triangle",k.hz(m),0,.22,.09);});});
S.def("cwother",function(k){k.tone(k.t,"sine",k.hz(74),0,.14,.045);});
S.def("cwno",function(k){k.tone(k.t,"triangle",220,150,.14,.15);});
S.def("cwopen",function(k){k.noise(k.t,"bandpass",2600,1200,1.2,.14,.12);k.tone(k.t+.08,"sine",k.hz(81),0,.16,.05);});
})();
