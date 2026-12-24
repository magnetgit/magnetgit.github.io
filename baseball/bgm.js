/* 한방 야구 배경음과 효과음. 모두 직접 지어 코드로 냅니다(음원 파일 없음).
   배경음 "일요일 두 시 경기": 8마디 두 바퀴, 118bpm, 행진곡처럼 통통 튀는 C장조. C Am F G | C Em F G C */
(function(){
var S=window.G3SND,ev=[],root=[48,45,41,43,48,40,41,43],ch=[[60,64,67],[60,64,69],[60,65,69],[59,62,67],[60,64,67],[59,64,67],[60,65,69],[59,65,67]];
var lead=[[[0,72,.5],[.5,76,.5],[1,79,1],[2.5,76,.5],[3,79,1]],[[0,81,1],[1,79,.5],[1.5,76,.5],[2,72,2]],[[0,77,.5],[.5,76,.5],[1,77,.5],[1.5,79,.5],[2,81,1],[3,84,1]],[[0,83,1.5],[1.5,81,.5],[2,79,2]],
  [[0,84,.5],[.5,83,.5],[1,79,1],[2,76,.5],[2.5,79,1.5]],[[0,83,1],[1,79,.5],[1.5,76,.5],[2,71,1],[3,76,1]],[[0,81,.5],[.5,81,.5],[1,79,.5],[1.5,77,.5],[2,81,1],[3,77,1]],[[0,79,.5],[.5,81,.5],[1,83,.5],[1.5,86,.5],[2,84,2]]];
for(var p=0;p<2;p++)for(var b=0;b<8;b++){
  var o=(p*8+b)*4;
  ev.push([o,"bass",root[b],.8],[o+1,"bass",root[b]+7,.4],[o+2,"bass",root[b],.8],[o+3,"bass",root[b]+7,.4]);
  [.5,1.5,2.5,3.5].forEach(function(k){ch[b].forEach(function(n){ev.push([o+k,"stab",n,.22]);});});
  ev.push([o,"kick"],[o+2,"kick"],[o+1,"brush"],[o+3,"brush"]);for(var k=0;k<4;k++)ev.push([o+k+.5,"hat",0]);
  lead[b].forEach(function(n){ev.push([o+n[0],p?"vibe":"pluck",n[1],n[2]]);});
}
S.tracks.baseball={bpm:118,len:64,vol:.30,ev:ev};
/* 던짐(휙), 포수 미트(퍽), 휘두름(붕), 잘 맞음(딱!), 보통, 빗맞음(틱), 글러브, 던지기, 담, 스트라이크, 볼, 아웃, 안타 환호, 홈런 환호 */
S.def("bbthrow",function(k){k.noise(k.t,"bandpass",900,2600,1.4,.16,.12);});
S.def("bbmitt",function(k){k.noise(k.t,"lowpass",1500,420,1,.07,.5);k.tone(k.t,"sine",190,90,.09,.35);});
S.def("bbswing",function(k){k.noise(k.t,"bandpass",420,1500,1.1,.17,.22);});
S.def("bbcrack",function(k){k.noise(k.t,"bandpass",2300,1200,1.6,.05,.75);k.tone(k.t,"triangle",980,520,.09,.45);k.tone(k.t,"sine",330,180,.16,.3);});
S.def("bbbat",function(k){k.noise(k.t,"bandpass",1700,900,1.8,.05,.5);k.tone(k.t,"triangle",640,360,.08,.32);});
S.def("bbtick",function(k){k.noise(k.t,"highpass",2600,0,1,.03,.3);k.tone(k.t,"triangle",1300,900,.04,.18);});
S.def("bbglove",function(k){k.noise(k.t,"lowpass",1200,380,1,.06,.35);k.tone(k.t,"sine",170,95,.07,.2);});
S.def("bbtoss",function(k){k.noise(k.t,"bandpass",700,1700,1.4,.11,.09);});
S.def("bbwall",function(k){k.noise(k.t,"lowpass",420,150,1,.16,.5);k.tone(k.t,"sine",105,62,.18,.35);});
S.def("bbstrike",function(k){k.tone(k.t,"square",392,392,.07,.05);k.tone(k.t+.09,"square",523,523,.12,.05);});
S.def("bbball",function(k){k.tone(k.t,"sine",330,300,.14,.11);});
S.def("bbout",function(k){[67,64,60].forEach(function(m,i){k.tone(k.t+i*.09,"triangle",k.hz(m),0,.16,.13);});});
function crowd(k,d,v){for(var i=0;i<5;i++){k.noise(k.t+i*d*.16,"bandpass",650+i*170,900+i*120,.8,d*(.55+.1*(i%3)),v*(.6+.1*i));}}
S.def("bbhit",function(k){crowd(k,1.1,.10);[72,76,79].forEach(function(m,i){k.tone(k.t+i*.08,"sine",k.hz(m),0,.22,.12);});});
S.def("bbcheer",function(k){crowd(k,3.2,.16);[60,64,67,72,67,72,76].forEach(function(m,i){k.tone(k.t+.1+i*.13,"triangle",k.hz(m),0,.26,.13);k.tone(k.t+.1+i*.13,"sine",k.hz(m+12),0,.3,.07);});});
})();
