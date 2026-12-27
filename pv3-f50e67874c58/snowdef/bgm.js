/* 눈고개 수비대 배경음과 효과음. 가락은 직접 지음(음원 파일 없음): 준비 "산장의 등불"(D장조 84bpm), 방어 "고갯길을 지켜라"(D단조 124bpm), 공격 "얼음 성채로"(E단조 132bpm).
   효과음은 PC 에서 온 파일(assets/snowdef/sfx, list.json 의 sfx)이 있으면 그것을, 없으면 아래 합성음을 씀.
   같은 소리는 한꺼번에 3개, 전체는 14개까지만(V.play 가 세어 줌). */
(function(){
var S=window.G3SND;if(!S)return;
function song(bpm,vol,roots,chords,lead,style){
  var ev=[],n=roots.length;
  for(var b=0;b<n;b++){var o=b*4,r=roots[b],c=chords[b];
    if(style==="calm"){ev.push([o,"bass",r,1.6],[o+2.5,"bass",r+7,.8]);c.forEach(function(m,i){ev.push([o,"pad",m,4],[o+.5+i*.5,"pluck",m+12,.8],[o+2.5+i*.5,"pluck",m+12,.6]);});if(b%2)ev.push([o+3,"brush"]);}
    else{for(var k=0;k<8;k++)ev.push([o+k*.5,"bass",k%4===3?r+12:k===6?r+7:r,.38]);
      c.forEach(function(m){ev.push([o,"pad",m,2],[o+2,"pad",m,2],[o+1.5,"stab",m,.2],[o+3.5,"stab",m,.2]);});
      ev.push([o,"kick"],[o+1.5,"kick"],[o+2,"kick"],[o+1,"brush"],[o+3,"brush"],[o+3.5,"rim"]);for(k=0;k<8;k++)ev.push([o+k*.5,"hat",k%2]);}
    (lead[b]||[]).forEach(function(q){ev.push([o+q[0],style==="calm"?"vibe":b%8<4?"pluck":"vibe",q[1],q[2]]);if(style!=="calm"&&b%8>3)ev.push([o+q[0],"pluck",q[1]-12,q[2]]);});}
  return {bpm:bpm,len:n*4,vol:vol,ev:ev};
}
S.tracks.sdcalm=song(84,.26,[38,43,35,45,38,42,43,45],[[62,66,69],[59,62,67],[59,62,66],[57,61,64],[62,66,69],[61,66,69],[59,62,67],[57,61,64]],
  [[[0,78,1.5],[1.5,76,.5],[2,74,2]],[[0,71,1],[1,74,1],[2,79,2]],[[0,78,1],[1,74,1],[2,71,1.5],[3.5,73,.5]],[[0,76,3]],[[0,81,1.5],[1.5,78,.5],[2,74,2]],[[0,73,1],[1,78,1],[2,81,2]],[[0,79,1],[1,78,.5],[1.5,76,.5],[2,74,1],[3,71,1]],[[0,73,1],[1,76,1],[2,74,2]]],"calm");
S.tracks.sdwar=song(124,.24,[38,38,34,36,38,41,43,45,38,38,34,36,43,41,45,45],[[62,65,69],[62,65,69],[58,62,65],[60,64,67],[62,65,69],[60,65,69],[62,67,70],[61,64,69],[62,65,69],[62,65,69],[58,62,65],[60,64,67],[62,67,70],[60,65,69],[61,64,69],[61,64,69]],
  [[[0,74,1],[1,77,.5],[1.5,76,.5],[2,74,1],[3,69,1]],[[0,74,.5],[.5,76,.5],[1,77,1],[2,81,2]],[[0,82,1],[1,81,.5],[1.5,79,.5],[2,77,2]],[[0,76,1],[1,79,1],[2,76,1],[3,72,1]],[[0,74,1.5],[1.5,81,.5],[2,79,1],[3,77,1]],[[0,77,1],[1,81,1],[2,84,2]],[[0,82,.5],[.5,81,.5],[1,79,1],[2,82,1],[3,79,1]],[[0,81,3]],
   [[0,86,1.5],[1.5,84,.5],[2,81,2]],[[0,77,.5],[.5,79,.5],[1,81,1],[2,86,2]],[[0,85,.5],[.5,86,.5],[1,82,1],[2,77,2]],[[0,79,1],[1,84,1],[2,88,1],[3,84,1]],[[0,86,1],[1,82,1],[2,79,2]],[[0,81,1],[1,84,1],[2,89,2]],[[0,88,1.5],[1.5,85,.5],[2,81,2]],[[0,76,1],[1,79,1],[2,81,2]]],"war");
S.tracks.sdoff=song(132,.24,[40,40,36,38,40,43,36,35],[[64,67,71],[64,67,71],[60,64,67],[62,66,69],[64,67,71],[62,67,71],[60,64,67],[59,63,66]],
  [[[0,76,.5],[.5,79,.5],[1,83,1.5],[2.5,81,.5],[3,79,1]],[[0,78,.5],[.5,79,.5],[1,76,3]],[[0,76,.5],[.5,79,.5],[1,84,1.5],[2.5,83,.5],[3,79,1]],[[0,81,1],[1,78,1],[2,74,2]],[[0,83,1.5],[1.5,86,.5],[2,88,2]],[[0,86,1],[1,83,1],[2,79,2]],[[0,84,.5],[.5,83,.5],[1,79,1],[2,76,1],[3,79,1]],[[0,78,1],[1,75,1],[2,71,2]]],"war");
var D=function(n,f){S.def(n,f);};
D("sdpick",function(k){k.tone(k.t,"triangle",k.hz(76),0,.09,.08);});
D("sdput",function(k){k.tone(k.t,"sine",190,80,.14,.32);k.noise(k.t,"lowpass",1400,400,1,.12,.16);k.tone(k.t+.05,"triangle",k.hz(79),0,.16,.05);});
D("sdtick",function(k){k.tone(k.t,"sine",k.hz(76),0,.12,.05);});
D("sdsell",function(k){[84,79].forEach(function(m,i){k.tone(k.t+i*.06,"triangle",k.hz(m),0,.14,.06);});});
D("sdno",function(k){k.tone(k.t,"triangle",200,150,.16,.12);});
D("sdhorn",function(k){[[50,0],[57,.18],[62,.36]].forEach(function(n){k.tone(k.t+n[1],"sawtooth",k.hz(n[0]),0,.5,.05,.04);k.tone(k.t+n[1],"triangle",k.hz(n[0]),0,.55,.14,.04);});});
D("sdshot",function(k){k.noise(k.t,"bandpass",1900,900,1.1,.07,.1);});
D("sdarrow",function(k){k.noise(k.t,"bandpass",900,2800,1.4,.12,.1);k.tone(k.t,"triangle",420,260,.05,.05);});
D("sdboom",function(k){k.tone(k.t,"sine",120,46,.3,.34);k.noise(k.t,"lowpass",900,180,.8,.3,.24);});
D("sddrum",function(k){k.tone(k.t,"sine",150,62,.26,.3);k.tone(k.t+.12,"sine",130,58,.24,.18);});
D("sdsteam",function(k){k.noise(k.t,"highpass",1800,3400,.7,.4,.06,.06);});
D("sdpour",function(k){k.noise(k.t,"bandpass",700,1000,2,.28,.05,.05);});
D("sdice",function(k){[88,93,97].forEach(function(m,i){k.tone(k.t+i*.02,"sine",k.hz(m),0,.16,.035);});k.noise(k.t,"highpass",3600,2400,.8,.1,.08);});
D("sdzap",function(k){k.tone(k.t,"sawtooth",900,260,.14,.035);k.noise(k.t,"bandpass",2600,1200,1.6,.14,.07);});
D("sdhook",function(k){k.noise(k.t,"bandpass",600,2000,1.8,.18,.12);k.tone(k.t+.16,"triangle",620,480,.08,.08);});
D("sdhit",function(k){k.noise(k.t,"lowpass",1300,500,1,.06,.1);});
D("sddown",function(k){k.noise(k.t,"highpass",2200,900,.8,.22,.1);k.tone(k.t,"sine",300,120,.18,.08);});
D("sdgate",function(k){k.tone(k.t,"triangle",130,70,.18,.3);k.noise(k.t,"bandpass",500,260,1.4,.16,.18);});
D("sdbreak",function(k){k.noise(k.t,"lowpass",1600,140,.7,.9,.4);k.tone(k.t,"sine",90,34,.7,.4);[0,.12,.26,.4].forEach(function(d){k.noise(k.t+d,"bandpass",900-d*900,300,1.6,.12,.16);});});
D("sdscrape",function(k){[0,.5].forEach(function(d){k.noise(k.t+d,"bandpass",500,1100,1.4,.34,.16,.04);});k.noise(k.t+1.3,"lowpass",420,160,1,.4,.2,.05);});
D("sdswing",function(k){[0,.62,1.16,1.62,2.02].forEach(function(d,i){k.tone(k.t+d,"sine",k.hz(i%2?71:69),0,.42,.03+.012*i);});});
D("sdbell",function(k){[[57,1],[64,.6],[69,.45],[76.3,.3]].forEach(function(n){k.tone(k.t,"sine",k.hz(n[0]),0,2.2,.16*n[1],.004);});k.noise(k.t,"highpass",3200,1800,.7,.7,.05,.02);});
D("sdcreak",function(k){k.tone(k.t,"sawtooth",58,112,1.5,.05,.3);k.noise(k.t,"bandpass",240,640,2,1.6,.1,.3);});
/* 모르펠라의 하프: 자장가 여섯 음 */
[76,72,69,67,69,64].forEach(function(n,i){D("sdharp"+i,function(k){k.tone(k.t,"triangle",k.hz(n),0,1.1,.07);k.tone(k.t+.01,"sine",k.hz(n+12),0,.7,.025);});});
D("sdinhale",function(k){k.noise(k.t,"bandpass",300,1500,1.2,1.1,.12,.7);});
D("sdslam",function(k){k.tone(k.t,"sine",96,30,.6,.5);k.noise(k.t,"lowpass",1100,130,.8,.6,.34);});
D("sdopen",function(k){[81,76,72].forEach(function(m,i){k.tone(k.t+i*.09,"triangle",k.hz(m),0,.3,.08);});});
D("sdcoin",function(k){k.tone(k.t,"sine",k.hz(91),0,.1,.035);k.tone(k.t+.05,"sine",k.hz(95),0,.14,.03);});
D("sdup",function(k){[69,74,78,81].forEach(function(m,i){k.tone(k.t+i*.06,"triangle",k.hz(m),0,.3,.08);});});
D("sdvar",function(k){[62,69,74,78,86].forEach(function(m,i){k.tone(k.t+i*.09,"triangle",k.hz(m),0,.6,.09);k.tone(k.t+i*.09,"sine",k.hz(m+12),0,.5,.04);});});
D("sdskill",function(k){k.noise(k.t,"bandpass",500,2200,1,.35,.12,.08);[74,81].forEach(function(m,i){k.tone(k.t+i*.08,"sine",k.hz(m),0,.5,.08);});});
D("sdwin",function(k){[[62,0],[66,.13],[69,.26],[74,.42],[78,.42],[81,.42]].forEach(function(n){k.tone(k.t+n[1],"triangle",k.hz(n[0]),0,n[1]>.4?1:.28,.11);});});
D("sdlose",function(k){[69,65,62,57].forEach(function(m,i){k.tone(k.t+i*.22,"triangle",k.hz(m),0,.5,.1);});});
/* 겹침 제한 */
var log=[],num={};
window.SDSND={files:function(list){var n=[];for(var k in list)for(var i=1;i<=list[k];i++)n.push(k+"_"+i);if(n.length&&S.loadSfx)S.loadSfx((window.SDA||"../assets/snowdef/")+"sfx/",n);num=list;},
  has:function(n){return !!num[n];},
  play:function(n,gap,ix){var now=performance.now();log=log.filter(function(q){return now-q[1]<420;});var same=log.filter(function(q){return q[0]===n;});if(log.length>=14||same.length>=3||same.length&&now-same[same.length-1][1]<(gap||60))return;log.push([n,now]);S.sfx(num[n]?n+"_"+(ix||1+Math.floor(Math.random()*num[n])):n);}};
})();
