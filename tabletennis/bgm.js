/* 탁구 배경음. 음원 파일(../assets/tabletennis/bgm, 출처.md)을 쓰고, 못 받으면 아래 직접 지은 가락 "체육관의 오후"로 대신합니다. 8마디 두 바퀴, 112bpm. D Bm G A | D F#m G A */
(function(){
var S=window.G3SND,ev=[],root=[50,47,43,45,50,42,43,45],ch=[[62,66,69],[59,62,66],[59,62,67],[61,64,69],[62,66,69],[61,66,69],[59,62,67],[61,64,69]];
var lead=[[[0,74,.5],[.5,78,.5],[1,81,1],[2,78,.5],[2.5,76,1.5]],[[0,74,1],[1,71,.5],[1.5,74,.5],[2,78,2]],[[0,79,.5],[.5,78,.5],[1,76,1],[2,74,1],[3,71,1]],[[0,73,1],[1,76,1],[2,81,2]],
  [[0,86,.5],[.5,85,.5],[1,81,1],[2,78,1],[3,81,1]],[[0,85,1],[1,81,.5],[1.5,78,1.5],[3,73,1]],[[0,79,1],[1,83,1],[2,86,1],[3,83,1]],[[0,85,1.5],[1.5,81,.5],[2,76,2]]];
for(var p=0;p<2;p++)for(var b=0;b<8;b++){
  var o=(p*8+b)*4;
  ev.push([o,"bass",root[b],.9],[o+1.5,"bass",root[b]+7,.4],[o+2,"bass",root[b],.9],[o+3.5,"bass",root[b]+12,.4]);
  [1,3].forEach(function(k){ch[b].forEach(function(n){ev.push([o+k,"stab",n,.35]);});ev.push([o+k,"brush"]);});
  ev.push([o,"kick"],[o+2,"kick"]);for(var k=0;k<8;k++)ev.push([o+k*.5,"hat",0]);
  if(p===0||b>1)lead[b].forEach(function(n){ev.push([o+n[0],p?"vibe":"pluck",n[1],n[2]]);});
}
S.tracks.tabletennis={bpm:112,len:64,vol:.38,ev:ev};
if(!/[?&]noassets/.test(location.search))S.tracks.tabletennis.file="../assets/tabletennis/bgm/tabletennis.mp3";   /* 못 받으면 위 가락으로 대신 */
/* 효과음: 라켓(톡), 서브(톡 높게), 탁구대(딱), 네트(툭), 득점, 실점 */
S.def("thit",function(k){k.tone(k.t,"triangle",1250,700,.05,.32);k.noise(k.t,"bandpass",4200,2500,4,.025,.25);});
S.def("tserve",function(k){k.tone(k.t,"triangle",1450,800,.05,.3);k.noise(k.t,"bandpass",4800,3000,4,.02,.22);});
S.def("tbounce",function(k){k.tone(k.t,"sine",2100,1500,.04,.2);k.noise(k.t,"highpass",3000,0,1,.02,.12);});
S.def("tnet",function(k){k.noise(k.t,"lowpass",700,300,1,.08,.25);k.tone(k.t,"sine",220,160,.07,.15);});
S.def("tpoint",function(k){[76,83].forEach(function(m,i){k.tone(k.t+i*.08,"sine",k.hz(m),0,.25,.14);});});
S.def("tlose",function(k){k.tone(k.t,"triangle",k.hz(60),k.hz(55),.3,.12);});
})();
