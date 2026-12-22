/* 다락방 비행기 소리: 직접 지은 가락 "햇살 드는 집"(음원 파일 없음). 8마디 두 바퀴, 112bpm, 느긋하고 설레게(G장조). G Em C D | G Bm C D */
(function(){
"use strict";
var S=window.G3SND,ev=[];
var root=[43,40,48,50,43,47,48,50],ch=[[67,71,74],[64,67,71],[64,67,72],[66,69,74],[67,71,74],[66,71,74],[64,67,72],[66,69,72]];
var lead=[[[0,74,1],[1,79,1],[2,78,.5],[2.5,79,.5],[3,83,1]],[[0,79,1.5],[2,76,.5],[2.5,74,.5],[3,71,1]],[[0,72,1],[1,76,1],[2,79,1.5]],[[0,78,1],[1,76,.5],[1.5,74,.5],[2,69,2]],
  [[0,71,.5],[.5,74,.5],[1,79,1],[2,83,1],[3,81,1]],[[0,78,1.5],[2,74,1],[3,78,1]],[[0,79,.5],[.5,76,.5],[1,72,1],[2,76,1],[3,79,1]],[[0,78,1],[1,81,1],[2,74,2]]];
for(var p=0;p<2;p++)for(var b=0;b<8;b++){
  var o=(p*8+b)*4;ev.push([o,"bass",root[b],1.4],[o+2,"bass",root[b]+7,1]);ch[b].forEach(function(n,i){ev.push([o+1+i*.04,"pluck",n-12,.5],[o+3+i*.04,"pluck",n-12,.5]);});ev.push([o,"pad",ch[b][0]-12,4],[o,"pad",ch[b][2]-12,4]);
  ev.push([o+1,"brush"],[o+3,"brush"],[o,"kick"],[o+2.5,"hat",0]);lead[b].forEach(function(n){ev.push([o+n[0],p?"vibe":"pluck",n[1],n[2]]);});
}
/* 음원 파일이 있으면 파일(집 안 house, 집 밖 outside), 없으면 위 합성 곡 */
var A=window.PLAST||{},no=/[?&]noassets/.test(location.search);
[["plane","house"],["planeout","outside"]].forEach(function(p){S.tracks[p[0]]={bpm:112,len:64,vol:.24,ev:ev,file:!no&&(A.bgm||[]).indexOf(p[1])>=0?A.base+"bgm/"+p[1]+".mp3?v="+A.v:null};});
S.def("plslide",function(k){k.noise(k.t,"bandpass",500,1500,.8,1.3,.16,.2);});
S.def("pllaunch",function(k){k.noise(k.t,"bandpass",600,2400,1,.4,.24,.08);k.tone(k.t,"triangle",k.hz(67),k.hz(79),.3,.08);});
S.def("plhit",function(k){k.tone(k.t,"triangle",210,90,.14,.3);k.noise(k.t,"lowpass",1500,400,1,.12,.24);});
S.def("plhit2",function(k){k.tone(k.t,"triangle",150,55,.24,.4);k.noise(k.t,"lowpass",1200,240,1,.24,.34);k.tone(k.t+.07,"triangle",330,250,.08,.08);});
S.def("plsoft",function(k){k.noise(k.t,"lowpass",900,300,.8,.22,.18,.03);});
S.def("plboom",function(k){k.tone(k.t,"sine",130,42,.6,.4);k.noise(k.t,"lowpass",1400,160,.8,.7,.36,.02);[0,.09,.16,.28,.37,.52].forEach(function(d,i){k.tone(k.t+.12+d,"triangle",420-i*45,260-i*25,.07,.09);});});
S.def("plpart",function(k){k.noise(k.t,"bandpass",2200,1400,2,.05,.14);[71,76,83].forEach(function(m,i){k.tone(k.t+.08+i*.08,"triangle",k.hz(m),0,.3,.09);});});
S.def("plprop",function(k){k.tone(k.t,"triangle",92,90,.13,.05,.03);k.tone(k.t+.06,"triangle",96,92,.12,.045,.03);});
S.def("plboost",function(k){k.noise(k.t,"bandpass",700,2200,1,.35,.14,.06);});
S.def("pldoor",function(k){[67,71,74,79,83].forEach(function(m,i){k.tone(k.t+i*.1,"sine",k.hz(m),0,.5,.09);});});
S.def("plnear",function(k){k.noise(k.t,"bandpass",900,2600,1.4,.16,.12,.05);});
/* 비행기를 노리는 방해꾼(파일이 있으면 파일이 먼저) */
S.def("plmeow",function(k){k.tone(k.t,"triangle",620,880,.14,.13);k.tone(k.t+.13,"triangle",880,520,.26,.13);});
S.def("plvac",function(k){k.tone(k.t,"triangle",120,210,.5,.1);k.noise(k.t,"bandpass",500,1100,.9,.9,.16,.2);});
S.def("plaim",function(k){[0,.13,.26].forEach(function(d){k.noise(k.t+d,"bandpass",1700,1300,3,.05,.14);k.tone(k.t+d,"triangle",300,260,.05,.08);});});
S.def("plpop",function(k){k.tone(k.t,"sine",190,520,.09,.32);k.noise(k.t,"lowpass",1600,500,1,.1,.2);});
S.def("plcaw",function(k){[0,.17,.34].forEach(function(d){k.noise(k.t+d,"bandpass",1500,1050,4,.11,.22);k.tone(k.t+d,"triangle",760,600,.1,.07);});});
})();
