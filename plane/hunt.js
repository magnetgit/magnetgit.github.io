/* 비행기를 노리는 방해꾼(그림 없음). engine.js 가 걸음마다 부름. 무작위 없음: 같은 조작이면 늘 같은 결과.
   - 완성된 비행기(n=3)일 때만 노림. 부품을 모으는 동안에는 평소처럼 돌아다니기만 함.
   - 모두 "노림(알려 줌) → 자리 정함 → 덤빔" 순서. 자리를 정한 뒤에는 따라가지 않으므로 그때 방향을 바꾸면 피할 수 있음.
   - 고양이: 웅크렸다가 비행기가 지나갈 자리로 뛰어오름(높이 REACH 까지). 로봇 청소기: 바닥에서 따라 달리며 위의 비행기를 빨아 내림.
     장난감 대포: 비행기가 갈 자리로 고무공을 세 번 쏨. 까치: 앞에서 맴돌다가 급강하. */
(function(root){
"use strict";
var M=root.PLMAP,DT=1/60,REACH=15;
/* 부딪힘 상자(반폭, 반높이, 반깊이, 가운데 높이)와 다치는 정도 */
var BOX={cat:[2.3,2.8,2.3,3.2],vacuum:[3.3,1,3.3,1],cannon:[2.2,2.7,2.7,2.8],magpie:[2.9,.8,1.6,0],shot:[.8,.8,.8,0]},DMG={cat:18,vacuum:14,cannon:16,magpie:16,shot:12};
var AIM={cat:.75,cannon:.8,magpie:.8},SHOTS=3;
function clamp(v,a,b){return v<a?a:v>b?b:v;}
function init(S){return S.hn.map(function(it){return {i:it.id,k:it.k,x:it.x,y:it.by,z:it.z,vx:0,vy:0,vz:0,s:0,t:0,c:0,n:0,tx:0,ty:0,tz:0,T:0,b:null};});}
function copy(R){return R.h.map(function(h){var o={};for(var k in h)o[k]=h[k];if(h.b)o.b={x:h.b.x,y:h.b.y,z:h.b.z,vx:h.b.vx,vy:h.b.vy,vz:h.b.vz,l:h.b.l,d:h.b.d};return o;});}
/* T 초 뒤 비행기가 있을 자리(지금 속도 그대로라면) */
function aim(R,h,T){var rm=M.roomAt(R.S,h.z);h.tx=clamp(R.x+R.vx*T,-rm.hw+1.5,rm.hw-1.5);h.ty=clamp(R.y+R.vy*T,1,rm.c-1);h.tz=R.z+R.vz*T;}
/* 빠르기 v 로 떠난 것이 비행기와 만나는 때 */
function meet(R,h,x,y,z,v){for(var T=.6,i=0;i<5;i++){aim(R,h,T);T=clamp(Math.hypot(h.tx-x,h.ty-y,h.tz-z)/v,.15,1.8);}aim(R,h,T);return T;}
function solid(S,x,y,z,r){var L=S.grid[Math.floor(z/10)]||[];for(var i=0;i<L.length;i++){var b=S.bx[L[i]];if(!b.s&&!b.it&&Math.abs(b.x-x)<b.w+r&&Math.abs(b.y-y)<b.h+Math.min(r,1)&&Math.abs(b.z-z)<b.d+r)return 1;}
  L=S.mgrid[Math.floor(z/10)]||[];for(i=0;i<L.length;i++){var t=L[i];if(r>1&&t.by<2&&Math.abs(t.x+t.cx-x)<t.hx+r&&Math.abs(t.z+t.cz-z)<t.hz+r)return 1;}return 0;}
function touch(R,k,o,E){
  if(R.f<(o.c||0))return 0;   /* 한 번 때리면 반 초 동안은 다시 밀지 않음 */
  var B=BOX[k],cr=Math.cos(R.roll),sr=Math.sin(R.roll),P=R.n===3?[[0,.7],[1.35,.35],[-1.35,.35]]:[[0,.75]];
  for(var i=0;i<P.length;i++){
    var ox=P[i][0]*cr,oy=P[i][0]*sr,r=P[i][1],x=R.x+ox,y=R.y+oy,cy=o.y+B[3],dx=x-clamp(x,o.x-B[0],o.x+B[0]),dy=y-clamp(y,cy-B[1],cy+B[1]),dz=R.z-clamp(R.z,o.z-B[2],o.z+B[2]);
    if(dx*dx+dy*dy+dz*dz>=r*r)continue;
    var nx=x-o.x,ny=(y-cy)*1.4,nz=(R.z-o.z)*.35,l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;if(o.y<2&&ny<.25){ny=.25;}
    /* 때린 쪽의 속도까지 넣어 튕겨 냄. 앞으로 가던 힘은 남겨서 다시 날 수 있게 */
    o.c=R.f+30;var j=Math.max(7,-((R.vx-o.vx)*nx+(R.vy-o.vy)*ny+(R.vz-o.vz)*nz)*.6);j=Math.min(j,16);
    R.vx+=nx*j;R.vy+=ny*j;R.vz=Math.max(R.vz*.8+nz*j,8);E.spin(R,nx*j,ny*j,0,ox,oy);
    if(!(R.inv>0)){R.inv=.6;E.hurt(R,DMG[k],"swat",k);}return 1;
  }
  return 0;
}
function step(R,E){
  var S=R.S,t=R.f*DT,on=R.n===3&&R.mode==="fly"&&!R.dead&&!R.clear;R.suck=0;
  for(var i=0;i<R.h.length;i++){
    var h=R.h[i],it=S.it[h.i];if(h.z-R.z>140||R.z-h.z>40)continue;
    var rm=M.roomAt(S,it.z),d=h.z-R.z,see=on&&M.roomAt(S,R.z)===rm,tta=d/Math.max(8,R.vz);h.t+=DT;
    if(h.k==="cat"){
      if(h.s===0){var o=M.off(it,t);h.x=it.x+o[0];h.vx=o[2];if(see&&tta<1.6&&tta>.9){h.s=1;h.t=0;h.vx=0;R.ev.push(["warn","cat"]);}}
      else if(h.s===1){aim(R,h,clamp(tta,.3,1));h.tx=clamp(h.tx,h.x-14,h.x+14);h.ty=Math.min(REACH,h.ty);h.tz=clamp(h.tz,it.z-5,it.z+5);
        if(h.t>=AIM.cat){h.T=clamp(tta,.35,1);h.s=2;h.t=0;h.vx=(h.tx-h.x)/h.T;h.vz=(h.tz-h.z)/h.T;h.vy=(h.ty-3-h.y+20*h.T*h.T)/h.T;R.ev.push(["leap","cat"]);}}
      else if(h.s===2){h.x+=h.vx*DT;h.z+=h.vz*DT;h.y+=h.vy*DT;h.vy-=40*DT;h.x=clamp(h.x,-rm.hw+2.5,rm.hw-2.5);if(h.vy<0&&h.y<=it.by){h.y=it.by;h.s=3;h.vx=h.vy=h.vz=0;}}
    }else if(h.k==="vacuum"){
      if(h.s===0&&see&&d<44&&d>4){h.s=1;h.t=0;R.ev.push(["warn","vacuum"]);}
      if(h.s===1){
        if(!see||d<-16||h.z>=it.h.z1)h.s=2;
        var wx=clamp((R.x+R.vx*.25-h.x)*2.2,-11,11),wz=d>26?0:clamp(R.vz*.86-d*.25,3,19);
        h.vx+=clamp(wx-h.vx,-26*DT,26*DT);h.vz+=clamp(wz-h.vz,-20*DT,20*DT);
      }else{h.vx*=.95;h.vz*=.95;}
      if(h.s){var x=h.x+h.vx*DT,z=h.z+h.vz*DT;if(Math.abs(x)>rm.hw-4||solid(S,x,1,h.z,3.2))h.vx=0;else h.x=x;if(z>it.h.z1||solid(S,h.x,1,z,3.2))h.vz=0;else h.z=z;}
      if(h.s===1){var ax=h.x-R.x,az=h.z-R.z,up=R.y-h.y-2,q=Math.hypot(ax,az);
        if(q<8&&up<16){var f=(1-q/8)*(1-Math.max(0,up)/16);R.vy-=62*f*DT;R.vx+=ax*4*f*DT;R.suck=f;}}
    }else if(h.k==="cannon"){
      if(h.s===0&&see&&h.n<SHOTS&&d<84&&d>20&&(h.n===0||h.t>.35)){h.s=1;h.t=0;R.ev.push(["warn","cannon"]);}
      if(h.s===1){h.T=meet(R,h,h.x,h.y+5,h.z-2.5,42);
        if(!see||d<14)h.s=0;
        else if(h.t>=AIM.cannon){h.b={x:h.x,y:h.y+5,z:h.z-2.5,vx:(h.tx-h.x)/h.T,vy:(h.ty-h.y-5)/h.T+5*h.T,vz:(h.tz-h.z+2.5)/h.T,l:3,d:0};h.n++;h.s=0;h.t=0;R.ev.push(["leap","cannon"]);}}
      var b=h.b;if(b){b.l-=DT;b.vy-=10*DT;b.x+=b.vx*DT;b.y+=b.vy*DT;b.z+=b.vz*DT;var fl=S.floor(b.z)+1;if(b.y<fl){b.y=fl;b.vy=Math.abs(b.vy)*.6;b.d=1;}
        if(!b.d&&solid(S,b.x,b.y,b.z,.8)){b.d=1;b.vx*=-.3;b.vz*=-.3;b.vy=2;}if(b.l<=0)h.b=null;else if(!b.d&&!R.dead&&touch(R,"shot",b,E)){b.d=1;b.vx*=.2;b.vz*=.2;b.vy=6;}}
    }else{
      if(h.s===0){h.x=it.x+Math.sin(t*1.1)*7;h.y=it.by+Math.sin(t*1.9)*1.5;h.vx=Math.cos(t*1.1);if(see&&d<88&&d>30){h.s=1;h.t=0;h.vx=0;R.ev.push(["warn","magpie"]);}}
      else if(h.s===1){h.T=meet(R,h,h.x,h.y,h.z,30);h.y+=2*DT;if(h.t>=AIM.magpie){h.s=2;h.t=0;h.vx=(h.tx-h.x)/h.T;h.vy=(h.ty-h.y)/h.T;h.vz=(h.tz-h.z)/h.T;R.ev.push(["leap","magpie"]);}}
      else{if(h.t>h.T+.12){h.s=3;h.vy+=46*DT;}h.x+=h.vx*DT;h.y=Math.max(S.floor(h.z)+1.2,h.y+h.vy*DT);h.z+=h.vz*DT;}
    }
    if(!R.dead&&!R.clear&&Math.abs(h.z-R.z)<6)touch(R,h.k,h,E);
  }
}
root.PLHUNT={init:init,copy:copy,step:step,AIM:AIM,BOX:BOX,DMG:DMG};
})(typeof window!=="undefined"?window:globalThis);
