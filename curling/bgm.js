/* 컬링 소리. 배경음은 음원 파일(../assets/curling/bgm, 출처.md)이고 못 받으면 아래 코드 가락("얼음 위의 오후", 직접 지은 것)으로 대신합니다. 효과음은 파형과 잡음으로 만듭니다(파일 없음).
   D장조 92bpm: D  Bm  G  A | D  F#m G  A. 부드러운 패드 위에 퉁기는 아르페지오, 비브라폰 멜로디. */
(function(){
var S=window.G3SND,ev=[];
var ch=[[62,66,69],[59,62,66],[55,59,62],[57,61,64],[62,66,69],[54,57,61],[55,59,62],[57,61,64]];
var bs=[38,35,31,33,38,30,31,33];
var lead=[[[0,74,1],[1,76,.5],[1.5,78,1.5],[3,76,1]],[[0,74,1.5],[2,71,1],[3,73,1]],[[0,74,1],[1,71,1],[2,67,2]],[[0,69,1],[1,71,.5],[1.5,73,1],[2.5,76,1.5]],
  [[0,78,1.5],[2,76,.5],[2.5,74,1.5]],[[0,73,1],[1,74,1],[2,76,2]],[[0,79,1],[1,78,1],[2,76,1],[3,74,1]],[[0,73,2],[2,76,1],[3,74,1]]];
for(var p=0;p<2;p++)for(var b=0;b<8;b++){
  var o=(p*8+b)*4;
  ev.push([o,"bass",bs[b],1.6],[o+2,"bass",bs[b]+7,1.4]);
  ch[b].forEach(function(n){ev.push([o,"pad",n,3.8]);});
  [0,.5,1,1.5,2,2.5,3,3.5].forEach(function(k,i){ev.push([o+k,"pluck",ch[b][i%3]+(i>3?12:0),.4]);});
  ev.push([o+1,"brush"],[o+3,"brush"]);if(p)ev.push([o,"kick"],[o+2.5,"hat",0]);
  if(p===1||b%2===0)lead[b].forEach(function(n){ev.push([o+n[0],"vibe",n[1]+(p?0:-12),n[2]]);});
}
S.tracks.curling={bpm:92,len:64,vol:.36,ev:ev};
if(!/[?&]noassets/.test(location.search))S.tracks.curling.file="../assets/curling/bgm/curling.mp3";   /* 못 받으면 위 가락으로 대신 */
if(S.def){
/* 돌이 미끄러져 나감 */
S.def("cthrow",function(k){k.noise(k.t,"lowpass",420,180,.7,.9,.22);k.tone(k.t,"sine",90,70,.5,.12);});
/* 돌끼리 부딪침: 묵직한 '딱' */
S.def("chit",function(k){k.tone(k.t,"triangle",340,180,.09,.45);k.tone(k.t,"sine",130,80,.16,.35);k.noise(k.t,"bandpass",1500,700,1.2,.05,.25);});
S.def("chit2",function(k){k.tone(k.t,"triangle",300,190,.06,.18);k.noise(k.t,"bandpass",1300,700,1.2,.03,.1);});
/* 브룸으로 쓰는 소리 */
S.def("csweep",function(k){k.noise(k.t,"bandpass",2400,1500,.9,.14,.16);});
/* 돌이 판 밖으로 나감 */
S.def("cout",function(k){k.tone(k.t,"sine",220,110,.25,.22);});
}
})();
