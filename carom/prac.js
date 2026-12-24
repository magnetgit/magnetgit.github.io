/* 연습·도전. 포켓볼(공 다 넣기)과 3구·4구(배치 풀기)가 같은 파일을 씁니다(pool/prac.js 와 carom/prac.js 는 똑같아야 함).
   혼자 하는 것이라 방·규칙·전적과 이어지지 않고, 기록은 이 기기에만 남습니다.
   "오늘의 문제"는 한국 날짜로 정해져 모두에게 같습니다. 쿠션 길 안내는 배치 풀기에서만 켤 수 있습니다. */
(function(){
"use strict";
var A=null,PV,PH,M=null,$=function(id){return document.getElementById(id);};
var P=window.G3PRAC={on:false,init:init,shot:shot,quit:quit,state:function(){return M;},dayBalls:dayBalls,today:today};
/* 한국 날짜 번호(1970-01-01 부터 며칠째) */
function today(){return Math.floor((Date.now()+9*36e5)/864e5);}
function dayName(d){var t=new Date(d*864e5);return (t.getUTCMonth()+1)+"월 "+t.getUTCDate()+"일";}
function load(){try{return JSON.parse(A.store(A.car?"g3c-prac":"g3p-prac")||"{}")||{};}catch(e){return {};}}
function save(o){A.store(A.car?"g3c-prac":"g3p-prac",JSON.stringify(o));}
function copy(b){return b.map(function(x){return x?x.slice():null;});}
/* 포켓볼 오늘의 문제: 날짜로 정한 자리에 공 다섯 개. 정수 계산만 써서 어느 기기에서나 같음 */
function dayBalls(d){
  var s=(d*48271+11)%2147483647,b=[[-.56,0]],i,k,x,y,ok,n=[1,2,3,4,5];
  function rnd(m){s=s*48271%2147483647;return s%m;}
  for(i=1;i<16;i++)b.push(null);
  n=n.map(function(q){return q+(rnd(2)?0:8);});
  n.forEach(function(no){for(k=0;k<200;k++){x=(rnd(1900)-950)/1000;y=(rnd(840)-420)/1000;ok=true;
    for(i=0;i<16;i++)if(b[i]&&(b[i][0]-x)*(b[i][0]-x)+(b[i][1]-y)*(b[i][1]-y)<.0225)ok=false;
    if(ok){b[no]=[x,y];break;}}});
  return b;
}
function init(h){
  A=h;PV=h.PV;PH=h.PH;
  document.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-pr]");if(!b) return;
    var k=b.dataset.pr;
    if(k==="day"||(k==="set"&&!A.car)) begin(k,0);
    else if(k==="set"||k==="list") list();
    else if(k==="go") begin("set",+b.dataset.n);
    else if(k==="next") begin("set",(M.i+1)%window.CAROMSET.length);
    else if(k==="again") begin(M.k,M.i);
    else if(k==="guide"){M.guide=!M.guide;if(M.guide)M.used=true;PV.setGuide(M.guide);hud();}
    else if(k==="sol") solution();
    else if(k==="shut") $("modal").hidden=true;
    else if(k==="out") quit();
  });
}
function begin(k,i){
  if(PV.busy()) return;
  if(!P.on){A.start();P.on=true;}
  $("modal").hidden=true;
  M={k:k,i:i,n:0,run:0,foul:0,hand:0,guide:false,used:false,sol:false,done:false,day:today(),t:M?M.t+1:1};
  if(A.car){var q=k==="day"?window.CAROMDAY[M.day%window.CAROMDAY.length]:window.CAROMSET[i];M.mode=q[0];M.b0=q[1];M.q=q[2];PV.setTable("carom");}
  else{M.b0=k==="day"?dayBalls(M.day):PH.rack("8",Math.random);M.hand=k==="day"?0:2;M.brk=k!=="day";PV.setTable("pool");}
  M.b=copy(M.b0);PV.setGuide(false);A.spinSet(0,0,0);aim();
}
function quit(){if(!P.on)return;P.on=false;M=null;PV.setGuide(false);PV.stop();A.end();}
function rest(){return M.b.reduce(function(n,b,i){return n+(i&&b?1:0);},0);}
function legal(){
  if(!A.car) return M.b.map(function(b,i){return i;}).filter(function(i){return i&&M.b[i];});
  return M.mode==="4"?[2,3]:[1,2];
}
function aim(){
  PV.setBalls(M.b);PV.aimOn({b:copy(M.b),hand:M.hand,legal:M.brk?[]:legal(),ci:0,bad:A.car&&M.mode==="4"?[1]:[]});
  if(M.brk)PV.setDir(1,0);
  ctl(true);hud();
}
function ctl(v){$("ctl").classList.toggle("off",!v);$("pw").classList.toggle("off",!v);}
function best(){var o=load();return A.car?(M.k==="day"?(o.day&&o.day.d===M.day?o.day.n:0):(o.set||{})[M.i]):M.k==="day"?(o.day&&o.day.d===M.day?o.day.n:0):o.all;}
/* 배치 풀기 기록: 1 안내를 켜고 풂, 2 안내 없이 풂 */
function hud(){
  var b=best(),L,R;
  $("hMode").textContent=M.k==="day"?"오늘의 문제":A.car?"배치 풀기 "+(M.i+1)+"/"+window.CAROMSET.length:"공 다 넣기";
  L='<b>'+M.n+'</b><small>번 침'+(M.foul?" · 벌타 "+M.foul:"")+'</small>';
  R=A.car&&M.k==="set"?'<small>'+(b===2?"안내 없이 풀었음":b?"안내를 켜고 풀었음":"아직 못 풂")+'</small>':b?'<b>'+b+'</b><small>번</small>':'<small>아직 없음</small>';
  $("hChips").className="chips two";
  $("hChips").innerHTML='<div class="chip me view" style="--c:var(--acc)"><span class="n">'+(M.k==="day"?dayName(M.day):"이번")+'</span><span class="s"><span>'+L+'</span></span></div><div class="chip" style="--c:#8a7a80"><span class="n">'+(A.car&&M.k==="set"?"기록":"내 최고 기록")+'</span><span class="s"><span>'+R+'</span></span></div>';
  var h="",i;if(!A.car)for(i=1;i<16;i++)if(M.b0[i])h+=A.pill(i,!M.b[i]);
  $("hBalls").innerHTML=h;$("hBalls").hidden=A.car;$("hBalls").classList.add("pr");
  var t=A.car?(M.mode==="4"?"4구: 흰 공으로 빨간 공 둘을 맞히세요. 노란 공은 피하세요":"3구: 쿠션에 3번 이상 닿은 뒤 두 번째 공을 맞히세요"):M.hand?"흰 공을 끌어 옮길 수 있습니다"+(M.hand===2?" (줄 뒤쪽)":""):"아무 공이나 넣으세요. 흰 공이 빠지면 벌타 1번";
  h='<span class="prT">'+t+'</span>';
  if(A.car&&M.k==="set")h+=btn("guide",M.guide?"쿠션 길 안내 끄기":"쿠션 길 안내 켜기")+btn("sol","풀이 보기")+btn("list","목록");
  else if(M.n)h+=btn("again","처음부터");
  $("fTurn")._h=null;$("fTurn").innerHTML=h;
  A.fitPad();
}
function btn(k,t,c,n){return '<button class="btn '+(c||"sm")+'" data-pr="'+k+'"'+(n!=null?' data-n="'+n+'"':"")+'>'+t+'</button>';}
function shot(q){
  if(!P.on||!M||M.done||PV.busy()||!PV.state().on) return;
  var bef=copy(M.b),tk=M.t;
  if(M.hand&&q.cx!=null)bef[0]=[q.cx,q.cy];
  A.spinOff();PV.setPower(0);ctl(false);M.n++;
  PV.play(bef,q,.09,function(r){if(!P.on||!M||M.t!==tk)return;(A.car?carom:pool)(r);},0);
}
function pool(r){
  var scr=r.pots.indexOf(0)>=0,p=r.pots.filter(function(x){return x>0;});
  M.b=r.balls;M.hand=0;M.brk=false;
  if(scr){M.foul++;M.hand=1;M.b[0]=PH.freeSpot(M.b);A.toast("흰 공이 빠짐 · 벌타 1번","bad");A.SND.sfx("bust");}
  else if(p.length){A.toast(p.length>1?p.length+"개!":p[0]+"번 쏙","good");A.SND.sfx(p.length>1?"bull":"good");}
  if(rest()) return aim();
  var n=M.n+M.foul,o=load(),b=best(),nw=!b||n<b;M.done=true;
  if(nw){if(M.k==="day")o.day={d:M.day,n:n};else o.all=n;save(o);}
  hud();A.SND.sfx("over");
  modal("공을 다 넣었어요!",'<p>'+n+'번 만에 끝냈어요'+(M.foul?' (벌타 '+M.foul+'번 포함)':'')+'.</p><p class="dim">'+(nw?"내 최고 기록이에요.":"내 최고 기록은 "+b+"번이에요.")+(M.k==="day"?" 내일은 새 문제가 나와요.":"")+'</p>',btn("again","다시 하기","pri")+btn("out","나가기","ghost"));
}
function carom(r){
  var j=A.D.judge(M.mode,0,r.seq),tk=M.t,o=load();
  if(!j.score){
    A.toast(j.foul?"노란 공을 맞힘":j.why,j.foul?"bad":"");if(j.foul)A.SND.sfx("bust");
    setTimeout(function(){if(P.on&&M&&M.t===tk&&!PV.busy())aim();},900);return;
  }
  M.done=true;A.SND.sfx("over");
  if(M.k==="day"){
    var had=best();if(!had){o.day={d:M.day,n:M.n};save(o);}hud();
    modal("풀었어요!",'<p>'+M.n+'번 만에 풀었어요.</p><p class="dim">'+(had?"오늘 처음 풀었을 때는 "+had+"번 걸렸어요. ":"")+'내일은 새 문제가 나와요.</p>',btn("again","다시 치기","pri")+btn("out","나가기","ghost"));
  }else{
    o.set=o.set||{};var v=M.used||M.sol?1:2;o.set[M.i]=Math.max(o.set[M.i]||0,v);save(o);hud();
    modal("풀었어요!",'<p>'+M.n+'번 만에 풀었어요'+(M.used?" (쿠션 길 안내 사용)":M.sol?" (풀이를 봄)":"")+'.</p>',btn("next","다음 배치","pri")+btn("again","다시 치기","")+btn("list","목록","ghost"));
  }
}
/* 풀이: 미리 찾아 둔 한 가지를 보여 줌 */
function solution(){
  if(!M||M.done||PV.busy()||!M.q) return;
  var q=M.q,tk=M.t;M.sol=true;A.spinOff();ctl(false);
  PV.play(copy(M.b0),PH.clampIn({dx:q[0],dy:q[1],p:q[2],a:q[3],b:q[4]}),.9,function(){if(!P.on||!M||M.t!==tk)return;A.toast("이렇게 풀 수 있어요","good");setTimeout(function(){if(P.on&&M&&M.t===tk&&!PV.busy())aim();},900);},0);
}
function list(){
  if(PV.busy()) return;
  var o=load().set||{},S=window.CAROMSET,h="";
  ["4","3"].forEach(function(m){h+='<h2>'+(m==="4"?"4구":"3구")+'</h2><div class="prGrid">';
    S.forEach(function(q,i){if(q[0]===m)h+='<button class="btn'+(o[i]===2?" ok":"")+'" data-pr="go" data-n="'+i+'">'+(i+1)+'<small>'+(o[i]===2?"풀었음":o[i]?"안내로 풂":"-")+'</small></button>';});
    h+='</div>';});
  modal("배치 풀기",'<p class="dim">뒤로 갈수록 어려워요. 쿠션 길 안내나 풀이 없이 풀면 ‘풀었음’이 돼요.</p>'+h,btn("shut","닫기",""));
}
function modal(t,b,f){$("mTitle").textContent=t;$("mBody").innerHTML=b;$("mBtns").innerHTML=f;$("modal").hidden=false;}
})();
