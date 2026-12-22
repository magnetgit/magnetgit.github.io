/* 물건 물리(그림 없음): 비행기에 부딪힌 물건이 무게에 맞게 밀리고, 넘어지고, 구르고, 옆 물건을 침. 매달린 것은 흔들림.
   상자 하나짜리 강체: 자리·속도·회전(사원수). 모서리마다 바닥·벽·가구와의 충격량과 마찰을 풂. 고정 걸음, 무작위 없음.
   상태는 판(R.ob, R.sw)에만 있어 맵은 그대로 다시 쓸 수 있음. */
(function(root){
"use strict";
var M=root.PLMAP,DT=1/60,G=14;
function rotv(q,x,y,z){var a=2*(q[1]*z-q[2]*y),b=2*(q[2]*x-q[0]*z),c=2*(q[0]*y-q[1]*x);return [x+q[3]*a+q[1]*c-q[2]*b,y+q[3]*b+q[2]*a-q[0]*c,z+q[3]*c+q[0]*b-q[1]*a];}
function inv(q){return [-q[0],-q[1],-q[2],q[3]];}
function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
function make(it,x,y,z){
  var m=it.mass,o={id:it.id,k:it.k,m:m,x:x,y:y,z:z,v:[0,0,0],w:[0,0,0],q:[0,0,0,1],t:0,slp:0,rs:0,hx:it.hx,hy:it.hy,hz:it.hz,lo:it.bot-it.cy,hi:it.top-it.cy},a=it.hx*2,b=it.hy*2,c=it.hz*2,k=it.k==="ball"?.4*it.hx*it.hx*m:0;
  o.I=k?[1/k,1/k,1/k]:[12/(m*(b*b+c*c)),12/(m*(a*a+c*c)),12/(m*(a*a+b*b))];o.r=(it.hx+it.hy+it.hz)/3;return o;
}
function wake(R,it){
  var o=R.ob[it.id];if(o){o.slp=0;o.rs=0;return o;}
  var x=it.x,y=it.by,v=[0,0,0];if(it.m){var a=M.off(it,R.f*DT),b=M.off(it,(R.f-1)*DT);x+=a[0];y+=a[1];v=[(a[0]-b[0])/DT,(a[1]-b[1])/DT,0];}
  o=R.ob[it.id]=make(it,x+it.cx,y+it.cy,it.z+it.cz);o.v=v;
  /* 위에 얹힌 것도 함께 깨움 */
  R.S.mv.forEach(function(u){if(u!==it&&!R.ob[u.id]&&Math.abs(u.by-(it.by+it.top))<.4&&Math.abs(u.x-it.x)<u.hx+it.hx&&Math.abs(u.z-it.z)<u.hz+it.hz)wake(R,u);});
  return o;
}
function iw(o,a){var l=rotv(inv(o.q),a[0],a[1],a[2]);return rotv(o.q,l[0]*o.I[0],l[1]*o.I[1],l[2]*o.I[2]);}
function push(o,r,j){o.v[0]+=j[0]/o.m;o.v[1]+=j[1]/o.m;o.v[2]+=j[2]/o.m;var a=iw(o,cross(r,j));o.w[0]+=a[0];o.w[1]+=a[1];o.w[2]+=a[2];}
function velAt(o,r){var c=cross(o.w,r);return [o.v[0]+c[0],o.v[1]+c[1],o.v[2]+c[2]];}
/* 법선 n 방향의 1/유효 질량 */
function im(o,r,n){return 1/o.m+dot(cross(iw(o,cross(r,n)),r),n);}
function contact(o,r,n,pen,e,mu){
  var v=velAt(o,r),vn=dot(v,n);
  if(vn<0){var j=-(1+(vn<-1.5?e:0))*vn/im(o,r,n);push(o,r,[n[0]*j,n[1]*j,n[2]*j]);
    v=velAt(o,r);vn=dot(v,n);var t=[v[0]-n[0]*vn,v[1]-n[1]*vn,v[2]-n[2]*vn],l=Math.hypot(t[0],t[1],t[2]);
    if(l>1e-4){t=[t[0]/l,t[1]/l,t[2]/l];var f=Math.min(mu*j,l/im(o,r,t));push(o,r,[-t[0]*f,-t[1]*f,-t[2]*f]);}
  }
  if(pen>.02){var k=(pen-.02)*.35;o.x+=n[0]*k;o.y+=n[1]*k;o.z+=n[2]*k;}
}
function probes(o){
  if(o.k==="ball"){var h=o.hx;return [[0,-h,0],[h,0,0],[-h,0,0],[0,0,h],[0,0,-h],[0,h,0]];}
  var a=[],i;for(i=0;i<8;i++)a.push(rotv(o.q,i&1?o.hx:-o.hx,i&2?o.hi:o.lo,i&4?o.hz:-o.hz));return a;
}
function one(R,o){
  var S=R.S,i,j;o.t+=DT;o.v[1]-=G*DT;var s=Math.hypot(o.v[0],o.v[1],o.v[2]);if(s>45)o.v=o.v.map(function(q){return q*45/s;});
  o.x+=o.v[0]*DT;o.y+=o.v[1]*DT;o.z+=o.v[2]*DT;
  var q=o.q,w=o.w,h=DT/2;o.q=[q[0]+h*(w[0]*q[3]+w[1]*q[2]-w[2]*q[1]),q[1]+h*(w[1]*q[3]+w[2]*q[0]-w[0]*q[2]),q[2]+h*(w[2]*q[3]+w[0]*q[1]-w[1]*q[0]),q[3]-h*(w[0]*q[0]+w[1]*q[1]+w[2]*q[2])];
  var l=Math.hypot(o.q[0],o.q[1],o.q[2],o.q[3]);for(i=0;i<4;i++)o.q[i]/=l;
  var d=o.k==="ball"?.995:.985;w[0]*=d;w[1]*=d;w[2]*=d;o.v[0]*=.998;o.v[2]*=.998;
  var e=o.k==="ball"?.72:o.k==="kettle"?.35:.22,mu=o.k==="ball"?.5:.45,P=probes(o),rm=M.roomAt(S,o.z),L=S.grid[Math.floor(o.z/10)]||[];
  for(i=0;i<P.length;i++){var r=P[i],x=o.x+r[0],y=o.y+r[1],z=o.z+r[2],fl=S.floor(z);
    if(y<fl)contact(o,r,[0,1,0],fl-y,e,mu);
    if(x>rm.hw)contact(o,r,[-1,0,0],x-rm.hw,e,mu);else if(x<-rm.hw)contact(o,r,[1,0,0],-rm.hw-x,e,mu);
    if(y>rm.c&&!S.out)contact(o,r,[0,-1,0],y-rm.c,e,mu);
    for(j=0;j<L.length;j++){var b=S.bx[L[j]];if(b.s||b.it)continue;var ax=b.w-Math.abs(x-b.x),ay=b.h-Math.abs(y-b.y),az=b.d-Math.abs(z-b.z);if(ax<=0||ay<=0||az<=0)continue;
      if(ay<=ax&&ay<=az)contact(o,r,[0,y>b.y?1:-1,0],ay,e,mu);else if(ax<az)contact(o,r,[x>b.x?1:-1,0,0],ax,e,mu);else contact(o,r,[0,0,z>b.z?1:-1],az,e,mu);}
  }
  /* 옆에 있는 다른 물건을 침 */
  var sp=Math.hypot(o.v[0],o.v[2]);
  if(sp>1.5){var N=S.mgrid[Math.floor(o.z/10)]||[];for(i=0;i<N.length;i++){var it=N[i];if(R.ob[it.id]||it.id===o.id)continue;
    if(Math.abs(it.x+it.cx-o.x)<it.hx+o.r&&Math.abs(it.z+it.cz-o.z)<it.hz+o.r&&o.y+o.r>it.by+it.bot&&o.y-o.r<it.by+it.top)wake(R,it);}}
  s=dot(o.v,o.v)+dot(o.w,o.w);o.rs=s<.35?o.rs+DT:0;if(o.rs>.4||o.t>14)o.slp=1;
}
function step(R){
  var K=Object.keys(R.ob),i,j,A=[];for(i=0;i<K.length;i++){var o=R.ob[K[i]];if(!o.slp&&o.z>R.z-70){one(R,o);A.push(o);}}
  for(i=0;i<A.length;i++)for(j=0;j<K.length;j++){var a=A[i],b=R.ob[K[j]];if(a===b||(!b.slp&&b.id<a.id))continue;
    var dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,D=Math.hypot(dx,dy,dz)||1,p=(a.r+b.r)*.92-D;if(p<=0)continue;var n=[dx/D,dy/D,dz/D],vn=(b.v[0]-a.v[0])*n[0]+(b.v[1]-a.v[1])*n[1]+(b.v[2]-a.v[2])*n[2],mt=a.m+b.m;
    a.x-=n[0]*p*.3*b.m/mt;a.z-=n[2]*p*.3*b.m/mt;b.x+=n[0]*p*.3*a.m/mt;b.z+=n[2]*p*.3*a.m/mt;
    if(vn<-.6){b.slp=0;b.rs=0;var J=-1.2*vn*a.m*b.m/mt;push(a,[n[0]*a.r,n[1]*a.r,n[2]*a.r],[-n[0]*J,-n[1]*J,-n[2]*J]);push(b,[-n[0]*b.r,-n[1]*b.r,-n[2]*b.r],[n[0]*J,n[1]*J,n[2]*J]);}}
  /* 매달린 것: 줄 길이에 맞는 흔들림(진자) */
  K=Object.keys(R.sw);for(i=0;i<K.length;i++){var s=R.sw[K[i]];if(s.slp)continue;s.va-=(G/s.l*Math.sin(s.a)+s.va*s.c)*DT;s.vb-=(G/s.l*Math.sin(s.b)+s.vb*s.c)*DT;s.a+=s.va*DT;s.b+=s.vb*DT;s.a=Math.max(-1.3,Math.min(1.3,s.a));s.b=Math.max(-1.3,Math.min(1.3,s.b));if(Math.abs(s.a)+Math.abs(s.b)+Math.abs(s.va)+Math.abs(s.vb)<.01)s.slp=1;}
}
var HL={chandelier:[4.6,7,.5],pendant:[6.6,2.2,.45],curtain:[11,3,1.1],sheet:[6,1.6,.9],towel:[4.5,.9,.9]};
/* 매달린 것을 (ix,iz) 만큼 침(운동량) */
function swing(R,it,ix,iz){var h=HL[it.k];if(!h)return;var s=R.sw[it.id]||(R.sw[it.id]={a:0,b:0,va:0,vb:0,l:h[0],c:h[2]});s.slp=0;s.va=Math.max(-5,Math.min(5,s.va+ix/(h[1]*h[0])));s.vb=Math.max(-5,Math.min(5,s.vb+iz/(h[1]*h[0])));}
/* 비행기 공(px,py,pz 반지름 r)과 물건: 닿으면 {n 물건→비행기, pen, b 조각, c 물건 가운데에서 닿은 점} */
function touch(o,it,px,py,pz,r){
  var i=inv(o.q),l=rotv(i,px-o.x,py-o.y,pz-o.z),best=null,k;
  if(it.k==="ball"){var D=Math.hypot(px-o.x,py-o.y,pz-o.z)||1,p=r+o.hx-D;return p<=0?null:{n:[(px-o.x)/D,(py-o.y)/D,(pz-o.z)/D],pen:p,b:it.b[0],c:[(px-o.x)/D*o.hx,(py-o.y)/D*o.hx,(pz-o.z)/D*o.hx]};}
  for(k=0;k<it.b.length;k++){var b=it.b[k],bx=b.x-it.cx,by=b.y-it.cy,bz=b.z-it.cz,cx=Math.max(bx-b.w,Math.min(bx+b.w,l[0])),cy=Math.max(by-b.h,Math.min(by+b.h,l[1])),cz=Math.max(bz-b.d,Math.min(bz+b.d,l[2])),dx=l[0]-cx,dy=l[1]-cy,dz=l[2]-cz,d=Math.hypot(dx,dy,dz);
    if(d>=r)continue;var n,pen=r-d;if(d>1e-4)n=[dx/d,dy/d,dz/d];else{n=[0,0,-1];n=rotv(i,0,0,-1);pen=r+b.d;}
    if(!best||(best.b.s&&!b.s)||(best.b.s===b.s&&pen>best.pen))best={n:rotv(o.q,n[0],n[1],n[2]),pen:pen,b:b,c:rotv(o.q,cx,cy,cz)};}
  return best;
}
function copy(R){var o={},s={},k;for(k in R.ob){var a=R.ob[k];o[k]=Object.assign({},a,{v:a.v.slice(),w:a.w.slice(),q:a.q.slice()});}for(k in R.sw)s[k]=Object.assign({},R.sw[k]);return {ob:o,sw:s};}
root.PLPHY={make:make,wake:wake,step:step,one:one,touch:touch,push:push,velAt:velAt,im:im,swing:swing,copy:copy,rotv:rotv};
})(typeof window!=="undefined"?window:globalThis);
