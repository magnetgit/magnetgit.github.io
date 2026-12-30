/* 퀴즈쇼 목소리(버저 모드): 기기에 들어 있는 한국어 음성으로 문제와 답, 판정을 읽음. 음성이 없는 기기에서는 조용히 글자만 나옴.
   - 크기와 끔은 공통 소리 설정(효과음)을 따름. 화면을 처음 누를 때 소리 없이 한 번 읽어 휴대폰에서도 켜지게 함.
   - 읽는 빠르기: 기기마다 달라서, 끝까지 읽은 문제로 1초에 몇 글자 읽는지 재 두고 글자가 나오는 빠르기에 맞춤(qz-tts). */
(function(){
"use strict";
var S=window.speechSynthesis,U=window.SpeechSynthesisUtterance,OK=!!(S&&U),SND=window.G3SND,keep=null,open=false,cps=7;
var EN=!!(window.G3I18N&&window.G3I18N.lang==="en");
try{var v0=+localStorage.getItem("qz-tts");if(v0>=3&&v0<=14)cps=v0;}catch(e){}
function vol(){return !SND||SND.mode()>=2?0:(SND.vol?SND.vol("sfx"):100)/100;}
function voice(l){
  var a=[];try{a=S.getVoices().filter(function(v){return v.lang&&v.lang.toLowerCase().indexOf(l)===0;});}catch(e){}
  return a.filter(function(v){return /natural|premium|enhanced|google/i.test(v.name);})[0]||a[0]||null;
}
/* 목록이 비어 있으면(아직 못 받음) 모르는 것이라 null */
function has(){if(!OK)return false;var n=0;try{n=S.getVoices().length;}catch(e){}return n?!!voice("ko"):null;}
function stop(){keep=null;if(OK)try{S.cancel();}catch(e){}}
function speak(t,o){
  if(!OK||!t||vol()<=0||document.hidden) return;
  o=o||{};stop();
  try{
    var u=new U(t),v=voice(o.lang||"ko");u.lang=o.lang==="en"?"en-US":"ko-KR";if(v)u.voice=v;
    u.rate=o.rate||1;u.pitch=o.pitch||1;u.volume=vol();u.onend=function(){if(keep===u){keep=null;if(o.end)o.end();}};
    keep=u;if(S.paused)S.resume();S.speak(u);
  }catch(e){}
}
/* 문제 읽기: ms 동안 다 읽히게 */
function read(t,ms){
  var say=t.replace(/[《》〈〉「」『』‘’“”'"]/g,"").replace(/[·~]/g," "),n=say.length,rate=Math.max(.7,Math.min(1.7,n/(ms/1000)/cps)),t0=Date.now();
  speak(say,{rate:rate,end:function(){var s=(Date.now()-t0)/1000;if(n<14||s<.8)return;var c=n/s/rate;if(c>=3&&c<=14){cps=cps*.6+c*.4;try{localStorage.setItem("qz-tts",cps.toFixed(2));}catch(e){}}}});
}
function unlock(){
  if(open||!OK)return;open=true;
  try{var u=new U(" ");u.volume=0;u.lang="ko-KR";S.speak(u);}catch(e){}
}
if(OK){try{S.getVoices();}catch(e){}addEventListener("pointerdown",unlock,true);addEventListener("keydown",unlock,true);
  addEventListener("pagehide",stop);document.addEventListener("visibilitychange",function(){if(document.hidden)stop();});}
window.QZV={has:has,stop:stop,read:read,
  answer:function(t){speak(t,{rate:1.1,pitch:1.15});},
  trap:function(){if(EN)speak("It was a trap!",{lang:"en",rate:1.05});else speak("함정이었습니다!",{rate:1.1});},
  judge:function(ok){if(EN)speak(ok?"Correct!":"No!",{lang:"en",rate:1.05});else speak(ok?"정답!":"아닙니다!",{rate:1.1});}};
})();
