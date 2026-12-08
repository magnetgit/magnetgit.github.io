/* 볼링 핀 소리. 녹음이나 AI 가 아니라 나무 핀이 울리는 방식을 계산해서 만듭니다.
   핀 하나하나가 실제로 부딪힌 때와 세기(phys.js 의 계산 결과)에 맞춰 나므로, 한 개만 맞으면 "톡", 스트라이크면 "와장창" 하고 납니다.
   PINSND.events(rec, ST, SPOT) → [{t 초, a 세기 0~1, x 좌우, k 종류}], PINSND.play(events), PINSND.stop() */
(function(){
"use strict";
var AC=null,out=null,bank=null,live=[];
function rng(s){return function(){s=(s*16807)%2147483647;return s/2147483647;};}
/* 울림 하나: 여러 높이의 소리가 저마다 빨리 잦아듦 + 맞는 순간의 짧은 잡음 */
function ring(C,o,r){
  var sr=C.sampleRate,n=Math.floor(sr*o.len),b=C.createBuffer(1,n,sr),d=b.getChannelData(0),i,m,lp=0,hp=0,px=0;
  o.modes.forEach(function(q){
    var f=o.f*q[0]*(1+(r()-.5)*.05),w=2*Math.PI*f/sr,ph=r()*6.28,k=Math.exp(-1/(sr*q[2])),e=q[1];
    if(f>sr*.45) return;
    for(i=0;i<n;i++){d[i]+=Math.sin(w*i+ph)*e;e*=k;}
  });
  var ek=Math.exp(-1/(sr*o.nd)),en=o.na,al=1-Math.exp(-2*Math.PI*o.nhi/sr),ah=1-Math.exp(-2*Math.PI*o.nlo/sr);
  for(i=0;i<n;i++){var x=(r()*2-1);lp+=al*(x-lp);hp+=ah*(lp-hp);d[i]+=(lp-hp)*en*2.2;en*=ek;}
  /* 앞은 0.4ms 만에 올라오고(딱 소리가 튀지 않게) 끝은 0 으로 */
  var up=Math.floor(sr*.0004),dn=Math.floor(sr*.01),pk=0;
  for(i=0;i<n;i++){if(i<up)d[i]*=i/up;if(i>n-dn)d[i]*=(n-i)/dn;pk=Math.max(pk,Math.abs(d[i]));}
  for(i=0;i<n;i++)d[i]/=pk||1;
  return b;
}
function make(C){
  var r=rng(90210),o={knock:[],clack:[],floor:[]},i;
  /* 핀 몸통(단풍나무에 단단한 껍질): 낮은 통 울림과 밝은 "딱"이 함께 */
  var pin=[[1,.55,.050],[1.48,1,.044],[2.13,1,.034],[2.91,.8,.025],[3.87,.6,.018],[5.1,.42,.012],[6.8,.26,.008]];
  for(i=0;i<8;i++) o.knock.push(ring(C,{f:800+i*46+r()*30,len:.24,modes:pin,na:1.5,nd:.006,nlo:900,nhi:9000},r));
  /* 핀끼리 부딪힘: 더 짧고 밝음 */
  var cl=[[1,.4,.030],[1.56,1,.028],[2.2,1,.022],[3.1,.8,.016],[4.4,.5,.011]];
  for(i=0;i<8;i++) o.clack.push(ring(C,{f:1040+i*64+r()*40,len:.16,modes:cl,na:1.4,nd:.0045,nlo:1200,nhi:10000},r));
  /* 바닥·벽에 구르는 소리: 낮고 둔함 */
  var fl=[[1,1,.060],[1.9,.6,.038],[3.1,.4,.024],[4.7,.22,.014]];
  for(i=0;i<6;i++) o.floor.push(ring(C,{f:250+i*34+r()*20,len:.22,modes:fl,na:.5,nd:.008,nlo:150,nhi:3200},r));
  o.ball=ring(C,{f:118,len:.35,modes:[[1,1,.075],[1.7,.7,.05],[2.9,.45,.035],[4.6,.3,.02]],na:1.1,nd:.014,nlo:120,nhi:4500},r);
  o.pit=ring(C,{f:68,len:.5,modes:[[1,1,.13],[1.6,.6,.08],[2.4,.3,.05]],na:.7,nd:.06,nlo:40,nhi:700},r);
  return o;
}
/* 볼링장 울림: 0.9초 동안 잦아드는 잔향 */
function hall(C){
  var sr=C.sampleRate,n=Math.floor(sr*.9),b=C.createBuffer(2,n,sr),r=rng(777);
  for(var c=0;c<2;c++){var d=b.getChannelData(c),lp=0;for(var i=0;i<n;i++){var t=i/sr,x=(r()*2-1)*Math.exp(-t*6.2)*(t<.012?0:1),a=.55-.42*Math.min(1,t/.5);lp+=a*(x-lp);d[i]=lp;}}
  return b;
}
function chain(C){
  var inp=C.createGain(),dry=C.createGain(),wet=C.createGain(),cv=C.createConvolver(),lim=C.createDynamicsCompressor(),m=C.createGain();
  cv.buffer=hall(C);inp.gain.value=1.15;wet.gain.value=.5;m.gain.value=.8;
  lim.threshold.value=-10;lim.ratio.value=8;lim.attack.value=.001;lim.release.value=.12;
  inp.connect(dry);dry.connect(lim);inp.connect(cv);cv.connect(wet);wet.connect(lim);lim.connect(m);m.connect(C.destination);
  return inp;
}
function ensure(){
  if(AC) return true;
  try{AC=new (window.AudioContext||window.webkitAudioContext)();out=chain(AC);bank=make(AC);return true;}catch(e){AC=null;return false;}
}
function voice(C,dst,buf,t,a,x,rate){
  var s=C.createBufferSource(),g=C.createGain();s.buffer=buf;s.playbackRate.value=rate;g.gain.value=a;s.connect(g);
  if(C.createStereoPanner){var p=C.createStereoPanner();p.pan.value=Math.max(-.7,Math.min(.7,x*.9));g.connect(p);p.connect(dst);}else g.connect(dst);
  s.start(t);return s;
}
function put(C,dst,bk,ev,t0){
  return ev.map(function(e){
    var L=e.k==="ball"?[bk.ball]:e.k==="pit"?[bk.pit]:bk[e.k],b=L[Math.floor(Math.random()*L.length)];
    return voice(C,dst,b,Math.max(0,t0+e.t),e.a,e.x,e.k==="pit"||e.k==="ball"?1:.94+Math.random()*.12);
  });
}
/* 계산해 둔 움직임에서 부딪힌 순간 찾기: 핀 빠르기가 갑자기 바뀐 때 */
function events(rec,ST,SPOT){
  var d=rec.data,n=rec.n,out=[],i,f,first=1e9;
  if(!d||n<3) return out;
  function v(o,f,c){return (d[(f+1)*ST+o+c]-d[f*ST+o+c])*60;}
  for(i=0;i<10;i++){
    var o=3+i*7,last=-9,hits=0;
    if(!d[o]&&!d[o+1]&&!d[o+2]) continue;
    for(f=1;f<n-1;f++){
      var dx=v(o,f,0)-v(o,f-1,0),dy=v(o,f,1)-v(o,f-1,1)+.16,dz=v(o,f,2)-v(o,f-1,2),j=Math.sqrt(dx*dx+dy*dy+dz*dz);
      if(j<.45||f-last<3) continue;
      last=f;hits++;
      var up=dy>Math.abs(dx)+Math.abs(dz),a=Math.min(1,Math.pow(j/4.5,.8));       /* 위로 튄 것 = 바닥에 부딪힘 */
      if(hits===1) first=Math.min(first,f/60);
      out.push({t:f/60+Math.random()*.012,a:hits===1?Math.max(.3,a):a*(up?.5:.62),x:d[f*ST+o],k:up&&hits>1?"floor":hits===1?"knock":"clack"});
    }
  }
  if(out.length){
    out.push({t:Math.max(0,first-.004),a:.42,x:d[Math.floor(first*60)*ST],k:"ball"});
    for(f=1;f<n;f++) if(d[f*ST+2]<SPOT[9].z-.42){out.push({t:f/60,a:.3,x:d[f*ST],k:"pit"});break;}     /* 공이 뒤쪽 칸에 떨어짐 */
  }
  out=out.filter(function(e){return e.t-first<1.3;});               /* 한참 뒤에 혼자 톡톡거리는 소리는 뺌 */
  out.sort(function(a,b){return a.t-b.t;});
  /* 소리가 너무 많이 겹치지 않게 큰 것부터 46개 */
  return out.slice().sort(function(a,b){return b.a-a.a;}).slice(0,46).sort(function(a,b){return a.t-b.t;});
}
function quiet(){return window.G3SND&&window.G3SND.mode()>=2;}
function stop(){live.forEach(function(s){try{s.stop();}catch(e){}});live=[];}
function play(ev){
  stop();
  if(quiet()||document.hidden||!ensure()) return;
  if(AC.state==="suspended") AC.resume();
  live=put(AC,out,bank,ev,AC.currentTime+.005);
}
/* 계산해 둔 움직임이 없을 때(느린 기기): 쓰러질 법한 소리 묶음 */
function rough(n){
  var e=[{t:0,a:.42,x:0,k:"ball"}];
  for(var i=0;i<n;i++){var t=Math.pow(Math.random(),1.6)*.4;e.push({t:t,a:.9-t,x:Math.random()-.5,k:"knock"},{t:t+.06+Math.random()*.3,a:.4,x:Math.random()-.5,k:"clack"},{t:t+.3+Math.random()*.4,a:.22,x:Math.random()-.5,k:"floor"});}
  play(e);
}
function unlock(){if(ensure()&&AC.state==="suspended")AC.resume();}
window.addEventListener("pointerdown",unlock,{passive:true});
document.addEventListener("visibilitychange",function(){if(document.hidden){stop();if(AC)AC.suspend();}else if(AC)AC.resume();});
window.PINSND={events:events,play:play,rough:rough,stop:stop,
  /* 검사용: 파일로 굽기 */
  bake:function(ev,sec){var C=new OfflineAudioContext(2,Math.floor(44100*sec),44100);put(C,chain(C),make(C),ev,.05);return C.startRendering();}};
})();
