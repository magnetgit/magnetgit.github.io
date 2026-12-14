/* 프리셀 배경음 "느린 오후의 카드". 직접 지은 가락입니다(음원 파일·AI 생성 없음). 8마디 두 바퀴, 84bpm, 생각을 방해하지 않게 조용히.
   Fmaj7 Em7 Dm7 Cmaj7 | Bbmaj7 Am7 Gm7 C */
(function(){
var S=window.G3SND,ev=[];
var root=[41,40,38,36,46,45,43,36],ch=[[57,60,64],[55,59,62],[57,60,65],[55,59,64],[57,62,65],[55,60,64],[58,62,65],[55,58,64]];
var lead=[[[0,72,1.5],[2,69,.5],[2.5,72,1]],[[0,71,2],[2.5,67,1]],[[0,69,1],[1,72,1],[2,74,1.5]],[[0,71,3]],
  [[0,74,1.5],[2,72,.5],[2.5,70,1]],[[0,72,1],[1,69,1],[2,67,1.5]],[[0,70,1],[1.5,69,.5],[2,67,1]],[[0,64,1],[1,67,1],[2,72,1.5]]];
for(var p=0;p<2;p++)for(var b=0;b<8;b++){
  var o=(p*8+b)*4;
  ev.push([o,"bass",root[b],1.6],[o+2.5,"bass",root[b]+7,1]);
  ch[b].forEach(function(n){ev.push([o,"pad",n,3.8]);});
  ev.push([o+1,"brush"],[o+3,"brush"]);for(var k=0;k<4;k++)ev.push([o+k+.5,"hat",0]);
  lead[b].forEach(function(n){ev.push([o+n[0],p?"vibe":"pluck",n[1],n[2]]);});
}
S.tracks.freecell={bpm:84,len:64,vol:.34,ev:ev};
/* 카드 내려놓기(종이 스침), 올리기(맑은 두 음), 안 됨(낮은 툭) */
S.def("fcplace",function(k){k.noise(k.t,"bandpass",2600,1400,1.5,.05,.22);k.tone(k.t,"triangle",520,380,.04,.08);});
S.def("fchome",function(k){k.noise(k.t,"bandpass",3000,1800,1.5,.04,.15);k.tone(k.t+.02,"sine",k.hz(84),0,.16,.09);k.tone(k.t+.08,"sine",k.hz(88),0,.22,.08);});
S.def("fcno",function(k){k.tone(k.t,"triangle",220,140,.12,.16);});
})();
