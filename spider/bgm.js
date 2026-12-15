/* 스파이더 배경음 "거미줄 위의 오후". 직접 지은 가락입니다(음원 파일·AI 생성 없음). 8마디 두 바퀴, 88bpm, 생각을 방해하지 않게 조용히.
   Am7 Fmaj7 Dm7 E7 | Am7 Cmaj7 Fmaj7 Esus4-E */
(function(){
var S=window.G3SND,ev=[];
var root=[45,41,38,40,45,36,41,40],ch=[[60,64,67],[57,60,64],[57,60,65],[56,59,62],[60,64,67],[59,64,67],[57,60,64],[57,59,64]];
var lead=[[[0,76,1],[1,72,.5],[1.5,74,.5],[2,76,1.5]],[[0,77,1.5],[2,76,.5],[2.5,72,1]],[[0,74,1],[1,72,1],[2,69,1.5]],[[0,71,2],[2.5,68,1]],
  [[0,69,.5],[.5,72,.5],[1,76,1],[2,79,1.5]],[[0,79,1],[1,76,1],[2,74,1.5]],[[0,72,1],[1.5,74,.5],[2,76,1]],[[0,71,1.5],[2,68,1.5]]];
for(var p=0;p<2;p++)for(var b=0;b<8;b++){
  var o=(p*8+b)*4;
  ev.push([o,"bass",root[b],1.5],[o+2,"bass",root[b]+7,1],[o+3,"bass",root[b]+12,.8]);
  ch[b].forEach(function(n){ev.push([o,"pad",n,3.8]);});
  ev.push([o+1,"brush"],[o+3,"brush"]);for(var k=0;k<4;k++)ev.push([o+k+.5,"hat",0]);
  lead[b].forEach(function(n){ev.push([o+n[0],p?"pluck":"vibe",n[1],n[2]]);});
}
S.tracks.spider={bpm:88,len:64,vol:.32,ev:ev};
/* 카드 내려놓기(종이 스침), 더미 나누기(빠른 스침 여러 번), 줄 완성(오르는 세 음), 안 됨(낮은 툭) */
S.def("spplace",function(k){k.noise(k.t,"bandpass",2500,1300,1.5,.05,.2);k.tone(k.t,"triangle",480,360,.04,.07);});
S.def("spdeal",function(k){for(var i=0;i<5;i++)k.noise(k.t+i*.045,"bandpass",2800,1600,1.6,.04,.13);});
S.def("sprun",function(k){[81,85,88].forEach(function(m,i){k.tone(k.t+i*.07,"sine",k.hz(m),0,.24,.08);});k.noise(k.t,"highpass",5000,0,.8,.18,.04);});
S.def("spno",function(k){k.tone(k.t,"triangle",210,140,.12,.16);});
})();
