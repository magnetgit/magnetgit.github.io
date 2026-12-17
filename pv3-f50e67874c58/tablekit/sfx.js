/* 칩·카드 소리. 모두 코드로 만든 소리입니다(음원 파일 없음) */
(function(){
var S=window.G3SND;
function clink(k,t,v){k.tone(t,"sine",2350+Math.random()*500,1900,.035,.07*v);k.tone(t,"triangle",1250+Math.random()*250,900,.03,.06*v);k.noise(t,"highpass",4200,0,.8,.02,.07*v);}
S.def("cdeal",function(k){k.noise(k.t,"bandpass",3200,1800,1.4,.07,.14);});
S.def("cflip",function(k){k.noise(k.t,"bandpass",1700,3600,1.3,.05,.15);k.noise(k.t+.06,"lowpass",1500,600,.8,.04,.16);});
S.def("cthrow",function(k){k.noise(k.t,"bandpass",2400,4200,1.2,.11,.16,.02);});
S.def("cshuffle",function(k){for(var i=0;i<9;i++)k.noise(k.t+i*.045,"bandpass",2600+Math.random()*900,1800,1.5,.04,.12);});
S.def("chip",function(k){clink(k,k.t,1);clink(k,k.t+.05,.7);});
S.def("chips",function(k){for(var i=0;i<6;i++)clink(k,k.t+i*.055,1-i*.1);});
S.def("knock",function(k){[0,.11].forEach(function(d){k.tone(k.t+d,"triangle",190,110,.06,.2);k.noise(k.t+d,"lowpass",700,300,.8,.04,.16);});});
S.def("allin",function(k){for(var i=0;i<8;i++)clink(k,k.t+i*.035,1);k.tone(k.t+.05,"triangle",k.hz(45),k.hz(52),.4,.18);});
S.def("win",function(k){[67,72,76,79].forEach(function(m,i){k.tone(k.t+i*.075,"triangle",k.hz(m),0,.35,.14);});for(var i=0;i<4;i++)clink(k,k.t+.2+i*.06,.8);});
S.def("lose",function(k){k.tone(k.t,"triangle",k.hz(60),k.hz(57),.2,.12);k.tone(k.t+.17,"triangle",k.hz(55),k.hz(52),.34,.12);});
S.def("miss0",function(k){k.noise(k.t,"lowpass",600,250,.8,.1,.16);});
})();
