/* 클론다이크 배경음 "창가의 솔리테어". 직접 지은 가락입니다(음원 파일·AI 생성 없음). 8마디 두 바퀴, 92bpm, 생각을 방해하지 않게 조용히.
   Fmaj7 Em7-A7 Dm7 G7 | Cmaj7 Am7 Dm7-G7 Cmaj7 */
(function(){
var S=window.G3SND,ev=[];
var root=[41,40,38,43,36,45,38,36],ch=[[57,60,64],[55,59,62],[57,60,65],[59,62,65],[59,64,67],[57,60,64],[57,60,65],[59,64,67]];
var lead=[[[0,72,1],[1,76,.5],[1.5,77,.5],[2,76,1.5]],[[0,74,1],[1,71,1],[2,73,1.5]],[[0,74,.5],[.5,77,.5],[1,81,1.5],[3,79,1]],[[0,77,1],[1,74,1],[2,71,1.5]],
  [[0,76,1.5],[2,79,.5],[2.5,76,1]],[[0,72,1],[1,76,1],[2,81,1.5]],[[0,77,1],[1,76,.5],[1.5,74,.5],[2,71,1.5]],[[0,72,2.5]]];
for(var p=0;p<2;p++)for(var b=0;b<8;b++){
  var o=(p*8+b)*4;
  ev.push([o,"bass",root[b],1.5],[o+2,"bass",root[b]+7,1],[o+3.5,"bass",root[b]+12,.4]);
  ch[b].forEach(function(n){ev.push([o,"pad",n,3.8]);});
  ev.push([o+1,"brush"],[o+3,"brush"]);for(var k=0;k<4;k++)ev.push([o+k+.5,"hat",0]);
  lead[b].forEach(function(n){ev.push([o+n[0],p?"vibe":"pluck",n[1],n[2]]);});
}
S.tracks.klondike={bpm:92,len:64,vol:.32,ev:ev};
/* 카드 내려놓기(종이 스침), 더미 넘기기(짧은 스침), 올리기(맑은 두 음), 안 됨(낮은 툭) */
S.def("klplace",function(k){k.noise(k.t,"bandpass",2500,1300,1.5,.05,.2);k.tone(k.t,"triangle",480,360,.04,.07);});
S.def("kldraw",function(k){k.noise(k.t,"bandpass",3000,1800,1.6,.05,.16);k.noise(k.t+.04,"bandpass",2600,1500,1.4,.04,.1);});
S.def("klhome",function(k){[84,91].forEach(function(m,i){k.tone(k.t+i*.06,"sine",k.hz(m),0,.18,.06);});k.noise(k.t,"bandpass",2500,1300,1.5,.04,.15);});
S.def("klno",function(k){k.tone(k.t,"triangle",210,140,.12,.16);});
})();
