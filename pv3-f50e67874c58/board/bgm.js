/* 털뭉치 보더즈 배경음: 직접 지은 가락 "눈가루 활강"(합성). 8마디 두 바퀴, 148bpm, 시원하게 달리는 느낌(D장조).
   D A Bm G | D A G A.  효과음도 모두 합성(번쩍이는 소리 없이 부드럽게). 음원 파일이 생기면 assets/board/list.json 의 bgm·sfx 로 바뀜 */
(function(){
var S=window.G3SND,ev=[];
var root=[38,45,47,43,38,45,43,45],ch=[[62,66,69],[61,64,69],[62,66,71],[62,67,71],[62,66,69],[61,64,69],[59,62,67],[61,64,69]];
var lead=[[[0,74,1],[1,78,.5],[1.5,81,1.5],[3,78,.5],[3.5,76,.5]],[[0,76,1.5],[1.5,73,.5],[2,69,1],[3,73,1]],
  [[0,74,.5],[.5,78,.5],[1,83,1.5],[2.5,81,.5],[3,78,1]],[[0,79,1],[1,78,.5],[1.5,74,.5],[2,71,2]],
  [[0,81,.5],[.5,78,.5],[1,81,.5],[1.5,86,1.5],[3,85,1]],[[0,85,1],[1,81,1],[2,76,1.5]],
  [[0,79,.5],[.5,83,.5],[1,86,1],[2,83,.5],[2.5,79,.5],[3,74,1]],[[0,76,1],[1,81,1],[2,85,2]]];
for(var p=0;p<2;p++)for(var b=0;b<8;b++){
  var o=(p*8+b)*4;
  for(var k=0;k<8;k++)ev.push([o+k*.5,"bass",root[b]+(k%4===3?12:k%2?7:0),.3]);
  ch[b].forEach(function(n){ev.push([o+1,"stab",n,.25],[o+2.5,"stab",n,.25],[o+3.5,"stab",n,.2]);});
  ev.push([o,"kick"],[o+1.5,"kick"],[o+2,"kick"],[o+1,"brush"],[o+3,"brush"]);for(k=0;k<8;k++)ev.push([o+k*.5+.25,"hat",0]);
  lead[b].forEach(function(n){ev.push([o+n[0],p?"vibe":"pluck",n[1],n[2]]);});
}
S.tracks.board={bpm:148,len:64,vol:.24,ev:ev,file:null};
S.def("bdcount",function(k){k.tone(k.t,"triangle",k.hz(69),0,.18,.09);});
S.def("bdgo",function(k){k.tone(k.t,"triangle",k.hz(81),0,.5,.1);k.tone(k.t,"sine",k.hz(88),0,.5,.05);});
S.def("bdjump",function(k){k.noise(k.t,"bandpass",700,2600,1.1,.12,.2);});
S.def("bdland",function(k){k.noise(k.t,"lowpass",1700,500,1,.15,.12);k.tone(k.t,"sine",110,60,.1,.12);});
S.def("bdlandhard",function(k){k.noise(k.t,"lowpass",1100,300,1,.2,.2);k.tone(k.t,"sine",90,50,.16,.2);});
S.def("bdperfect",function(k){[81,86,90].forEach(function(m,i){k.tone(k.t+i*.05,"sine",k.hz(m),0,.3,.06);});});
S.def("bdtrick",function(k){k.tone(k.t,"triangle",k.hz(86),k.hz(88),.08,.05);});
S.def("bdgrab",function(k){k.tone(k.t,"sine",k.hz(79),k.hz(83),.1,.05);});
S.def("bdbank",function(k){[74,78,81,86].forEach(function(m,i){k.tone(k.t+i*.045,"triangle",k.hz(m),0,.22,.06);});});
S.def("bdcrash",function(k){k.tone(k.t,"sine",150,55,.3,.3);k.noise(k.t,"lowpass",800,200,1,.3,.25);});
S.def("bdrail",function(k){k.noise(k.t,"bandpass",3200,2400,4,.25,.07);k.tone(k.t,"triangle",k.hz(93),0,.2,.03);});
S.def("bdspecial",function(k){[69,74,78,81,86].forEach(function(m,i){k.tone(k.t+i*.06,"sine",k.hz(m),0,.5,.06);});});
S.def("bdboost",function(k){k.noise(k.t,"bandpass",500,2400,1.4,.5,.16);k.tone(k.t,"sawtooth",90,180,.4,.04);});
S.def("bdflake",function(k){k.tone(k.t,"sine",k.hz(93),k.hz(98),.09,.05);});
S.def("bdsmash",function(k){k.noise(k.t,"highpass",2600,900,.9,.35,.2);k.tone(k.t,"sine",200,80,.2,.14);});
S.def("bdgeyser",function(k){k.noise(k.t,"bandpass",400,1800,.8,.6,.22);});
S.def("bddrum",function(k){k.tone(k.t,"sine",120,62,.4,.4);k.noise(k.t,"lowpass",500,200,1,.1,.1);});
S.def("bdaval",function(k){k.noise(k.t,"lowpass",260,120,.8,1.4,.3);});
S.def("bdsplash",function(k){k.noise(k.t,"bandpass",1400,500,.8,.5,.25);});
/* 동물 목소리(말이 아닌 짧은 소리). 파일 v-<동물>-<종류>.mp3 가 있으면 game.js 가 그쪽을 씀 */
var VP={fox:79,bear:57,rabbit:86,panda:74,leopard:64,husky:69};
Object.keys(VP).forEach(function(a){var p=VP[a];
  S.def("bdv-"+a+"-hurt",function(k){k.tone(k.t,"triangle",k.hz(p+7),k.hz(p-2),.13,.07);k.tone(k.t+.14,"triangle",k.hz(p+3),k.hz(p-5),.16,.05);});
  S.def("bdv-"+a+"-fall",function(k){k.tone(k.t,"triangle",k.hz(p+9),k.hz(p-7),.42,.06);});
  S.def("bdv-"+a+"-yay",function(k){k.tone(k.t,"triangle",k.hz(p),k.hz(p+5),.1,.05);k.tone(k.t+.11,"triangle",k.hz(p+7),k.hz(p+12),.2,.06);});
  S.def("bdv-"+a+"-effort",function(k){k.tone(k.t,"triangle",k.hz(p-3),k.hz(p+2),.12,.05);});
  S.def("bdv-"+a+"-brr",function(k){for(var i=0;i<5;i++)k.tone(k.t+i*.07,"triangle",k.hz(p+4-(i%2)*2),0,.05,.045);});
});
/* 시상식 팡파르(12-24): 도착 소리와 같은 소리가 두 번 나지 않게 따로. 오르는 가락 뒤에 화음을 길게, 부드럽게 */
S.def("bdpodium",function(k){[[0,69],[.16,74],[.32,78],[.48,81],[.72,78],[.88,81]].forEach(function(n){k.tone(k.t+n[0],"triangle",k.hz(n[1]),0,.3,.07);});[74,78,81,86].forEach(function(m,i){k.tone(k.t+1.08+i*.02,"triangle",k.hz(m),0,1.5,.055);});k.tone(k.t+1.08,"sine",k.hz(62),0,1.6,.06);k.tone(k.t+1.5,"sine",k.hz(93),0,.9,.025);});
S.def("bdgoal",function(k){[74,78,81,86,90].forEach(function(m,i){k.tone(k.t+i*.1,"triangle",k.hz(m),0,.4,.08);});});
})();
