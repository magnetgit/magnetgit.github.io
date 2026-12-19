/* 볼링 핀 소리. 실제 볼링장·볼링핀 녹음(모두 CC0, assets/bowling/출처.md)을 파형별로 잘라 씁니다.
   넘어진 개수에 맞는 묶음(one 1~2개, mid 3~5개, many 6~9개, strike 10개 모두)에서 그때그때 다른 조각을 뽑고, 높낮이·빠르기도 조금씩 달라집니다.
   여러 핀이 따로 부딪힌 때(phys.js 의 계산 결과)에는 작은 조각을 그 순간에 덧붙입니다. */
(function(){
"use strict";
var URL="../assets/bowling/sfx/pins.wav";
/* 조각: [시작 초, 길이 초, 크기 맞춤] */
/* strike = 스트라이크 녹음 두 개, many = 5.8초 녹음에서 두 번 나는 소리를 하나씩 나눈 것 */
var CUT={"strike":[[0.0139,1.15,0.74],[1.2349,1.15,0.96]],"many":[[2.4769,1.6,0.94],[4.1879,1.75,0.91]],"mid":[[0.1869,0.8,0.66],[0.398,0.6,0.92],[1.4019,0.85,0.73],[1.6729,0.7,0.74],[1.7649,0.6,0.73],[2.5829,0.9,1.25],[3.0459,0.7,1.85],[4.3249,0.75,0.8],[4.6019,0.7,0.81]],"one":[[6.042,0.31,0.73],[6.422,0.31,0.75],[6.802,0.31,0.78],[7.182,0.31,0.78]],"tap":[[6.042,0.31,0.73],[6.422,0.31,0.75],[6.802,0.31,0.78],[7.182,0.31,0.78],[0.6439,0.3,2.02],[1.9929,0.3,1.06],[3.3059,0.28,2.36],[4.4689,0.13,1.11],[4.9849,0.2,1.65],[5.4519,0.3,1.4]]};
var AC=null,out=null,buf=null,bytes=null,live=[],bag={};
fetch(URL).then(function(r){if(!r.ok)throw 0;return r.arrayBuffer();}).then(function(a){bytes=a;if(AC)decode();},function(){});
function decode(){if(!bytes||buf)return;var a=bytes;bytes=null;AC.decodeAudioData(a,function(b){buf=b;},function(){});}
function chain(C){
  var inp=C.createGain(),lim=C.createDynamicsCompressor(),m=C.createGain();
  inp.gain.value=1.5;lim.threshold.value=-7;lim.ratio.value=6;lim.attack.value=.002;lim.release.value=.15;m.gain.value=.85;
  inp.connect(lim);lim.connect(m);m.connect(C.destination);return inp;
}
function ensure(){
  if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)();out=chain(AC);}catch(e){AC=null;return false;}}
  decode();return true;
}
/* 뽑기: 묶음을 섞어 하나씩 다 쓴 뒤 다시 섞음. 방금 쓴 것이 바로 또 나오지 않음 */
function draw(k){
  if(CUT[k].length<3) return CUT[k][Math.floor(Math.random()*CUT[k].length)];      /* 두 개뿐이면 그때그때 아무거나 */
  var b=bag[k];
  if(!b||!b.q.length){
    var q=CUT[k].map(function(_,i){return i;}),i,j,t;for(i=q.length-1;i>0;i--){j=Math.floor(Math.random()*(i+1));t=q[i];q[i]=q[j];q[j]=t;}
    if(b&&q[0]===b.last&&q.length>1){q.push(q.shift());}
    b=bag[k]={q:q,last:b?b.last:-1};
  }
  b.last=b.q.shift();return CUT[k][b.last];
}
/* 던지기 한 번의 소리 짜기. n 넘어진 핀 수, ev 부딪힌 순간들 → [{t, c 조각, a 크기, x 좌우, r 빠르기}] */
function plan(n,ev){
  var o=[],t0=ev.length?ev[0].t:0,x0=ev.length?ev[0].x:0,kn=ev.filter(function(e){return e.k==="knock";}),rest=ev.filter(function(e){return e.t-t0>.06&&e.a>.2;});
  function add(t,k,a,x,w){o.push({t:t,c:draw(k),a:a,x:x,r:1+(Math.random()*2-1)*(w||.05)});}
  if(n<=0) return kn.length?(add(t0,"tap",.5,x0,.06),o):o;            /* 스치기만 함 */
  if(n<=2){
    /* 4번 녹음(핀끼리 부딪힌 네 번) 가운데 하나. 한 번만 맞으면 한 번만, 두 핀이 따로 맞으면 두 번 */
    add(t0,"one",n===1?1.35:1.5,x0,.06);
    if(n===2){var e2=kn.filter(function(e){return e.t-t0>.06;})[0];if(e2)add(e2.t,"one",.9+e2.a*.4,e2.x,.06);}
  }else if(n<=5){
    add(t0,"mid",.9+n*.07,x0,.05);
    rest.slice().sort(function(a,b){return b.a-a.a;}).slice(0,n-2).forEach(function(e){add(e.t,"tap",.2+e.a*.35,e.x,.09);});
  }else{
    add(t0,n===10?"strike":"many",n===10?1.1:.62+n*.04,x0,.04);
    if(n<10) rest.filter(function(e){return e.t-t0>.7;}).slice(0,2).forEach(function(e){add(e.t,"tap",.2+e.a*.3,e.x,.09);});
  }
  return o;
}
function put(C,dst,b,list,t0){
  return list.map(function(e){
    var s=C.createBufferSource(),g=C.createGain(),t=t0+Math.max(0,e.t),d=e.c[1]/e.r,v=Math.min(2.4,e.a*e.c[2]);
    s.buffer=b;s.playbackRate.value=e.r;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.002);
    g.gain.setValueAtTime(v,t+d*.6);g.gain.linearRampToValueAtTime(0,t+d);       /* 자른 끝이 뚝 끊기지 않게 */
    s.connect(g);
    if(C.createStereoPanner){var p=C.createStereoPanner();p.pan.value=Math.max(-.6,Math.min(.6,e.x*.8));g.connect(p);p.connect(dst);}else g.connect(dst);
    s.start(t,e.c[0],e.c[1]);return s;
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
function go(list){
  stop();
  if(quiet()||document.hidden||!ensure()) return;
  if(AC.state==="suspended") AC.resume();
  if(!buf){if(window.G3SND&&list.length)window.G3SND.sfx("bhit");return;}      /* 녹음을 아직 못 받았으면 예전 소리 */
  live=put(AC,out,buf,list,AC.currentTime+.005);
}
function bits(m){var c=0;while(m){c+=m&1;m>>=1;}return c;}
/* rec: phys.js 가 계산해 둔 움직임, before: 던지기 전 핀 */
function hit(rec,before,ST,SPOT){var ev=events(rec,ST,SPOT).filter(function(e){return e.k!=="pit"&&e.k!=="ball";});go(plan(bits(before&~rec.up),ev));}
/* 미리 계산한 것이 없을 때(느린 기기) */
function rough(n){go(plan(n,[{t:0,a:.8,x:0,k:"knock"}]));}
window.addEventListener("pointerdown",function(){if(ensure()&&AC.state==="suspended")AC.resume();},{passive:true});
document.addEventListener("visibilitychange",function(){if(document.hidden){stop();if(AC)AC.suspend();}else if(AC)AC.resume();});
/* 다른 페이지로 넘어가면 소리 장치를 닫음(뒤로 가기용으로 얼려 둔 페이지에서 소리가 계속 나지 않게). 받아 둔 녹음(buf)은 새 장치에서도 그대로 씀 */
window.addEventListener("pagehide",function(){stop();if(!AC)return;try{out.disconnect();}catch(e){}try{AC.close();}catch(e){}AC=null;out=null;});
window.PINSND={hit:hit,rough:rough,stop:stop,events:events,plan:plan,CUT:CUT,
  bake:function(list,sec){var C=new OfflineAudioContext(2,Math.floor(44100*sec),44100);return fetch(URL).then(function(r){return r.arrayBuffer();}).then(function(a){return C.decodeAudioData(a);}).then(function(b){put(C,chain(C),b,list,.02);return C.startRendering();});}};
})();
