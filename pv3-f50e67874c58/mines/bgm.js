/* 지뢰찾기 대전 배경음. 음원 파일(../assets/mines/bgm, 출처.md)을 쓰고, 못 받으면 아래 직접 지은 가락 "들판의 깃발"로 대신합니다. 8마디 두 바퀴, 96bpm, 생각을 방해하지 않게 조용하고 가볍게.
   Dmaj7 Bm7 Gmaj7 A7 | F#m7 Bm7 Em7 A7sus4-A7 */
(function(){
var S=window.G3SND,ev=[];
var root=[38,35,43,45,42,35,40,45],ch=[[62,66,69,73],[62,66,69],[59,62,66],[61,64,67],[61,64,69],[62,66,69],[62,67,71],[62,64,67]];
var lead=[[[0,78,.5],[.5,76,.5],[1,74,1],[2.5,73,1]],[[0,74,1.5],[2,71,.5],[2.5,73,.5],[3,74,.5]],[[0,71,1],[1,74,1],[2,78,1.5]],[[0,76,2],[2.5,73,1]],
  [[0,73,.5],[.5,76,.5],[1,81,1],[2,78,1]],[[0,74,1],[1.5,78,.5],[2,76,1.5]],[[0,79,1],[1,78,.5],[1.5,76,.5],[2,74,1]],[[0,76,1.5],[2,73,1.5]]];
for(var p=0;p<2;p++)for(var b=0;b<8;b++){
  var o=(p*8+b)*4;
  ev.push([o,"bass",root[b],1.2],[o+1.5,"bass",root[b]+7,.5],[o+2,"bass",root[b]+12,1],[o+3.5,"bass",root[b]+7,.4]);
  ch[b].forEach(function(n){ev.push([o,"pad",n,3.8]);});
  ev.push([o+1,"brush"],[o+3,"brush"]);for(var k=0;k<4;k++)ev.push([o+k+.5,"hat",0]);
  lead[b].forEach(function(n){ev.push([o+n[0],p?"vibe":"pluck",n[1],n[2]]);});
}
S.tracks.mines={bpm:96,len:64,vol:.3,ev:ev};
if(!/[?&]noassets/.test(location.search))S.tracks.mines.file="../assets/mines/bgm/mines.mp3";   /* 못 받으면 위 가락으로 대신 */
/* 칸 열기(작은 톡), 넓게 열림(흙 쓸리는 소리), 깃발(천 펄럭), 지뢰(낮은 둥 + 흙 튐, 번쩍임 없음), 안 됨(낮은 툭) */
S.def("mnopen",function(k){k.tone(k.t,"triangle",620,420,.05,.08);k.noise(k.t,"bandpass",3200,1400,1.4,.03,.06);});
S.def("mnwide",function(k){k.noise(k.t,"bandpass",1800,900,1.2,.18,.14);[74,78,81].forEach(function(m,i){k.tone(k.t+i*.04,"sine",k.hz(m),0,.12,.05);});});
S.def("mnflag",function(k){k.noise(k.t,"highpass",3000,0,.9,.06,.12);k.noise(k.t+.05,"highpass",3600,0,.9,.05,.08);k.tone(k.t,"sine",880,1040,.06,.05);});
S.def("mnboom",function(k){k.tone(k.t,"sine",110,40,.45,.4);k.noise(k.t,"lowpass",900,200,1,.35,.32);k.noise(k.t+.05,"bandpass",1500,600,1.2,.25,.12);});
S.def("mnno",function(k){k.tone(k.t,"triangle",210,140,.12,.16);});
})();
