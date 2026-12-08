/* 요트 다이스 3D: 위쪽 이름표의 작은 판(다른 사람 판을 위에서 내려다본 그림).
   흔들면 컵이 흔들리고, 던지면 같은 물리 계산으로 주사위가 굴러가 멈춥니다(이름표마다 따로 계산). 오른쪽 칸 = 붙잡은 주사위. */
(function(){
"use strict";
var K=window.YPHYS,YV=window.YV,list=[],W0=null,AX=null,FACE=[2,5,1,6,3,4];
var PIPS={1:[[0,0]],2:[[-1,-1],[1,1]],3:[[-1,-1],[0,0],[1,1]],4:[[-1,-1],[1,-1],[-1,1],[1,1]],5:[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],6:[[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]]};
function T(){return YV.T;}
function world(){if(!W0&&YV.PH)W0=YV.PH.World();return W0;}
function ax(){if(!AX)AX=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].map(function(a){return new (T().Vector3)(a[0],a[1],a[2]);});return AX;}
function copy(b){return {d:b.d.slice(),h:b.h.slice(),r:b.r,n:b.n,k:b.k,sh:b.sh?1:0,m:b.m?b.m.slice():null};}
function hex(v,d){return typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v)?v:d;}
function make(cv){
  var m={cv:cv,cur:null,key:"",mode:"idle",rec:null,t:0,R:[],spots:[],look:null,dirty:true,t0:0};
  m.set=function(b,look,key){
    m.look=look||null;
    var lk=JSON.stringify(look||null);if(lk!==m.lk){m.lk=lk;m.dirty=true;}
    if(key!==m.key||!m.cur){m.key=key;m.cur=copy(b);m.mode=b.sh?"shake":"idle";m.spots=[];m.rec=null;m.t0=performance.now();m.dirty=true;return;}
    var c=m.cur;
    if(b.n===c.n+1&&b.r>0){
      m.cur=copy(b);
      var w=world();if(!w){m.mode="idle";m.dirty=true;return;}
      var idx=[];for(var i=0;i<5;i++)if(b.m?b.m[i]:!(b.r>1&&b.h[i]))idx.push(i);
      var rec=w.quick(idx.map(function(i){return {i:i,q:[0,0,0,1]};}),.15);
      var Tt=T(),n=rec.n,f=rec.F-1;m.R=[];
      for(var k=0;k<n;k++){var o=(f*n+k)*7,j=K.upAxis([rec.D[o+3],rec.D[o+4],rec.D[o+5],rec.D[o+6]]);m.R[rec.idx[k]]=new Tt.Quaternion().setFromUnitVectors(ax()[FACE.indexOf(b.d[rec.idx[k]])],ax()[j]);}
      m.rec=rec;m.mode="throw";m.t0=performance.now();m.dirty=true;return;
    }
    if(b.sh&&!c.sh&&m.mode!=="throw"){m.cur=copy(b);m.mode="shake";m.t0=performance.now();return;}
    if(!b.sh&&c.sh&&m.mode==="shake"){m.cur=copy(b);m.mode="idle";m.dirty=true;return;}
    if(b.k!==c.k||b.h.join()!==c.h.join()||b.r!==c.r){m.cur=copy(b);if(b.r===0)m.spots=[];m.dirty=true;}
  };
  list.push(m);return m;
}
function rr(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath();}
function die(x,cx,cy,sz,yaw,v,L){
  x.save();x.translate(cx,cy);x.rotate(yaw);
  x.fillStyle="rgba(0,0,0,.35)";rr(x,-sz/2+sz*.08,-sz/2+sz*.12,sz,sz,sz*.22);x.fill();
  x.fillStyle=L.bg;rr(x,-sz/2,-sz/2,sz,sz,sz*.22);x.fill();
  if(v){var pr=Math.max(.6,sz*.09);(PIPS[v]||[]).forEach(function(p){x.beginPath();x.arc(p[0]*sz*.27,p[1]*sz*.27,v===1?pr*1.5:pr,0,7);x.fillStyle=v===1?L.red:L.pip;x.fill();});}
  x.restore();
}
function looks(m){
  var d=m.look&&m.look.dice||{},f=m.look&&m.look.felt||{};if(window.YDSKIN)d=window.YDSKIN.recolor(d)||d;
  var bg=Array.isArray(d.bg)&&hex(d.bg[0],null)||"#f6f1e6";
  return {bg:bg,pip:hex(d.pip,"#1c2422"),red:hex(d.red,"#c33f2b"),fa:hex(f.a,"#165a4d"),fb:hex(f.b,"#0c3a32")};
}
function draw(m,now){
  var cv=m.cv,dpr=Math.min(2,window.devicePixelRatio||1),cw=cv.clientWidth,ch=cv.clientHeight;if(!cw||!ch)return;
  if(cv.width!==Math.round(cw*dpr)){cv.width=Math.round(cw*dpr);cv.height=Math.round(ch*dpr);}
  var x=cv.getContext("2d");x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,cw,ch);
  var L=looks(m),slot=ch/5.3,side=slot*1.25,s=Math.min((cw-side-2)/(K.TW+1.2),ch/(K.TD+1.2)),ox=(cw-side-2)/2,oy=ch/2;
  function P(wx,wz){return [ox+wx*s,oy+wz*s];}
  /* 판 */
  x.fillStyle="#5c3d22";rr(x,ox-(K.TW/2+.6)*s,oy-(K.TD/2+.6)*s,(K.TW+1.2)*s,(K.TD+1.2)*s,4);x.fill();
  var g=x.createRadialGradient(ox,oy,2,ox,oy,K.TW*s*.6);g.addColorStop(0,L.fa);g.addColorStop(1,L.fb);x.fillStyle=g;rr(x,ox-K.TW/2*s,oy-K.TD/2*s,K.TW*s,K.TD*s,3);x.fill();
  /* 붙잡은 칸 */
  var c=m.cur,i;
  for(i=0;i<5;i++){var sx=cw-side/2,sy=(i+.5)*ch/5;x.strokeStyle="rgba(201,161,74,.45)";x.lineWidth=1;rr(x,sx-slot*.45,sy-slot*.45,slot*.9,slot*.9,2);x.stroke();
    if(c&&c.r>0&&c.h[i]&&m.mode!=="throw"||c&&m.mode==="throw"&&c.m&&!c.m[i])die(x,sx,sy,slot*.78,0,c.d[i],L);}
  if(!c)return;
  var ds=s*K.DS;
  function cupDraw(p,inside){
    var sa=Math.sin(p.a),ca=Math.cos(p.a),b=P(p.x,p.z),len=K.CUPH*sa*s,ro=K.CUPRO*s;
    if(Math.abs(sa)<.3){
      x.fillStyle="#7a4a26";x.beginPath();x.arc(b[0]-len*.5,b[1],ro,0,7);x.fill();
      x.fillStyle="#24160f";x.beginPath();x.arc(b[0]-len,b[1],K.CUPR*s,0,7);x.fill();
      if(inside)inside(b[0]-len,b[1]);
      x.strokeStyle="#c9a14a";x.lineWidth=1;x.beginPath();x.arc(b[0]-len*.5,b[1],ro,0,7);x.stroke();
    }else{
      x.fillStyle="rgba(0,0,0,.3)";x.fillRect(b[0]-len,b[1]-ro+2,len,ro*2);
      x.fillStyle="#7a4a26";x.fillRect(b[0]-len,b[1]-ro,len,ro*2);
      x.fillStyle="#c9a14a";x.fillRect(b[0]-len*.85,b[1]-ro,1.2,ro*2);x.fillRect(b[0]-len*.2,b[1]-ro,1.2,ro*2);
      x.fillStyle="#24160f";x.beginPath();x.ellipse(b[0]-len,b[1],Math.max(1.5,ro*Math.abs(ca)+1.5),ro*.92,0,0,7);x.fill();
    }
  }
  if(m.mode==="throw"&&m.rec){
    var rec=m.rec,f=Math.max(0,Math.min(rec.F-1,Math.floor((now-m.t0)/1000/K.DT))),n=rec.n,Tt=T(),q=new Tt.Quaternion(),up=new Tt.Vector3(0,1,0);
    var po=f*5;cupDraw({x:rec.P[po],z:rec.P[po+2],a:rec.P[po+3]});
    var ds2=[];
    for(var k=0;k<n;k++){
      var o=(f*n+k)*7,di=rec.idx[k];q.set(rec.D[o+3],rec.D[o+4],rec.D[o+5],rec.D[o+6]);
      /* 윗면 번호: 몸 기준 위쪽 축 → 그림 면 */
      var bj=K.upAxis([q.x,q.y,q.z,q.w]),mv=ax()[bj].clone().applyQuaternion(m.R[di].clone().invert()),best=0,bd=-2;
      ax().forEach(function(a,t){var d=a.dot(mv);if(d>bd){bd=d;best=t;}});
      /* 위에서 본 돌아간 각: 수평에 가장 가까운 축 */
      var hz=null,hy=2;ax().forEach(function(a){var w=a.clone().applyQuaternion(q);if(Math.abs(w.y)<hy){hy=Math.abs(w.y);hz=w;}});
      ds2.push({y:rec.D[o+1],p:P(rec.D[o],rec.D[o+2]),yaw:Math.atan2(hz.z,hz.x),v:FACE[best],sc:1+Math.max(0,rec.D[o+1]-.5)*.12});
      if(f>=rec.F-1)m.spots[di]={p:[rec.D[o],rec.D[o+2]],yaw:Math.atan2(hz.z,hz.x)};
    }
    ds2.sort(function(a,b){return a.y-b.y;}).forEach(function(d){die(x,d.p[0],d.p[1],ds*d.sc,d.yaw,d.v,L);});
    if(f>=rec.F-1){m.mode="idle";m.rec=null;}
    return;
  }
  if(m.mode==="shake"){
    var t=Math.max(0,(now-m.t0)/1000),p=K.shakePose(t),nm=0;for(i=0;i<5;i++)if(!(c.r>0&&c.h[i]))nm++;
    cupDraw(p,function(cx,cy){for(var j=0;j<nm;j++){var a=j*1.26+t*9+j,r=(j<3?.8:.35)*s;die(x,cx+Math.cos(a)*r,cy+Math.sin(a)*r,ds*.9,a,0,L);}});
    return;
  }
  /* 멈춤 */
  if(c.r===0){cupDraw(K.REST);return;}
  cupDraw(K.LIE);
  for(i=0;i<5;i++){
    if(c.h[i])continue;
    var sp=m.spots[i];
    if(!sp){sp=m.spots[i]={p:[-4.5+i*2.1,(i%2?1:-1)*1.2],yaw:(i*.7)%1.2-.6};}
    var pp=P(sp.p[0],sp.p[1]);die(x,pp[0],pp[1],ds,sp.yaw,c.d[i],L);
  }
}
function loop(now){
  requestAnimationFrame(loop);
  list=list.filter(function(m){return m.cv.isConnected;});
  for(var i=0;i<list.length;i++){var m=list[i];if(m.mode!=="idle"||m.dirty){m.dirty=false;draw(m,now);}}
}
requestAnimationFrame(loop);
window.YMINI={make:make};
})();
