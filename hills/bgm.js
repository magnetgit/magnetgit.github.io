/* 눈썰매 배달 배경음: 직접 지은 가락 "눈길 배달"(음원 파일 없음). 8마디 두 바퀴, 132bpm, 가볍고 경쾌하게(F장조).
   F Dm Bb C | F Am Bb C */
(function(){
var S=window.G3SND,ev=[];
var root=[41,38,46,48,41,45,46,48],ch=[[65,69,72],[62,65,69],[62,65,70],[64,67,72],[65,69,72],[64,69,72],[62,65,70],[64,67,70]];
var lead=[[[0,72,.5],[.5,74,.5],[1,77,1],[2,76,.5],[2.5,74,.5],[3,72,1]],[[0,74,1],[1,77,.5],[1.5,74,.5],[2,69,1.5]],
  [[0,70,.5],[.5,72,.5],[1,74,1],[2,77,1],[3,74,.5],[3.5,72,.5]],[[0,72,1.5],[2,79,.5],[2.5,77,.5],[3,76,1]],
  [[0,77,.5],[.5,76,.5],[1,77,.5],[1.5,79,.5],[2,81,1.5]],[[0,79,.5],[.5,77,.5],[1,76,1],[2,72,1.5]],
  [[0,74,.5],[.5,77,.5],[1,81,1],[2,79,.5],[2.5,77,.5],[3,74,1]],[[0,76,1],[1,79,1],[2,77,2]]];
for(var p=0;p<2;p++)for(var b=0;b<8;b++){
  var o=(p*8+b)*4;
  ev.push([o,"bass",root[b],.5],[o+1,"bass",root[b]+12,.4],[o+2,"bass",root[b]+7,.5],[o+3,"bass",root[b]+12,.4]);
  ch[b].forEach(function(n){ev.push([o+.5,"stab",n,.3],[o+2.5,"stab",n,.3]);});
  ev.push([o,"kick"],[o+2,"kick"],[o+1,"brush"],[o+3,"brush"]);for(var k=0;k<4;k++)ev.push([o+k+.5,"hat",0]);
  lead[b].forEach(function(n){ev.push([o+n[0],p?"vibe":"pluck",n[1],n[2]]);});
}
S.tracks.hills={bpm:132,len:64,vol:.26,ev:ev,file:/[?&]noassets/.test(location.search)?null:"../assets/hills/bgm/hills.mp3?v=1221-hlb"};   /* 음원 파일(AI 작곡, 출처.md)을 못 받으면 위 합성 곡 */
/* 날아오름(바람 휙), 착지(눈 사각), 부드러운 착지(맑은 딩), 부딪힘(낮은 퍽, 번쩍임 없음), 별사탕(톡), 코코아(따뜻한 화음), 강화 고름, 배달 끝 */
S.def("hlhop",function(k){k.noise(k.t,"bandpass",900,2600,1.1,.12,.22);});
S.def("hlland",function(k){k.noise(k.t,"lowpass",1800,600,1,.14,.1);});
S.def("hlgood",function(k){[79,84].forEach(function(m,i){k.tone(k.t+i*.06,"sine",k.hz(m),0,.25,.07);});k.noise(k.t,"highpass",4000,0,.8,.06,.06);});
S.def("hlhit",function(k){k.tone(k.t,"sine",160,60,.3,.35);k.noise(k.t,"lowpass",700,200,1,.25,.25);});
S.def("hlfish",function(k){k.tone(k.t,"triangle",k.hz(88),k.hz(91),.07,.06);});
S.def("hlheal",function(k){[72,76,79].forEach(function(m,i){k.tone(k.t+i*.05,"sine",k.hz(m),0,.4,.06);});});
S.def("hlpick",function(k){[76,81].forEach(function(m,i){k.tone(k.t+i*.08,"triangle",k.hz(m),0,.2,.07);});});
S.def("hlblock",function(k){k.tone(k.t,"triangle",520,380,.18,.1);k.noise(k.t,"bandpass",2400,1200,1.2,.08,.08);});
S.def("hlend",function(k){[72,67,64,60].forEach(function(m,i){k.tone(k.t+i*.14,"triangle",k.hz(m),0,.3,.08);});});
})();
