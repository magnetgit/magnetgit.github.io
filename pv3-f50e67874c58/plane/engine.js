/* 집 안 비행기 규칙 엔진(그림 없음). 고정 걸음(1/60초), 무작위 없음: 같은 조작이면 늘 같은 결과.
   - 부품 단계 n: 0 동체만, 1 +미익, 2 +프로펠러, 3 +주익(완성). 터질 때마다 하나씩 붙고(game.js), 완성 뒤에는 더 강해지지 않음.
   - 날개가 없으면 던진 물건처럼 떨어짐(조작은 살짝만). 주익이 붙으면 기수 방향으로 날아감.
   - 부딪힌 세기만큼 내구도가 줄고 0 이면 폭발. 바닥에 끌리거나 멈춰도 계속 닳음. */
(function(root){
"use strict";
var M=root.PLMAP,DT=1/60,G=14,HP=100,BMAX=100;
var PARTS=[{k:"body",n:"동체"},{k:"tail",n:"미익",d:"이제 기수를 좌우, 위아래로 움직일 수 있어요."},{k:"prop",n:"프로펠러",d:"스스로 앞으로 밀고 나가요. 가속도 쓸 수 있어요."},{k:"wing",n:"주익",d:"완성! 떨어지지 않고 마음대로 날 수 있어요."}];
/* ax,ay: 조작으로 옆·위로 미는 힘, th 미는 힘, bo 가속할 때 더하는 힘, dr 공기 저항, li 떨어지는 힘을 덜어 주는 정도 */
var SP=[{ax:4,ay:1.5,th:0,bo:0,dr:.012,li:-.25},{ax:13,ay:5,th:0,bo:0,dr:.004,li:.1},{ax:14,ay:6.5,th:9,bo:9,dr:.0125,li:.3},{ax:0,ay:0,th:9,bo:9,dr:.02,li:1}];
function clamp(v,a,b){return v<a?a:v>b?b:v;}
function newRun(stage,parts){
  var S=stage&&stage.bx?stage:M.build(stage||1),z=S.start;
  return {S:S,n:parts|0,f:0,x:0,y:S.i===1?S.floor(z)+1:11,z:z,vx:0,vy:0,vz:S.i===1?0:20,yaw:0,pitch:S.i===1?-.24:0,roll:0,hp:HP,bo:BMAX,bon:0,mode:S.i===1?"ready":"fly",inv:0,still:0,best:0,hits:0,dead:0,clear:0,soft:0,ev:[]};
}
function launch(R){if(R.mode!=="ready")return false;R.mode="slide";R.vz=7;R.ev.push(["slide"]);return true;}
function hurt(R,d,kind,vn){R.hp-=d;R.hits++;R.ev.push([kind,vn,d]);if(R.hp<=0){R.hp=0;R.dead=R.f||1;R.mode="boom";R.ev.push(["boom"]);}}
/* 부딪힘: 법선 (nx,ny,nz) 방향으로 튕김 */
function bounce(R,nx,ny,nz,soft,floor){
  var vn=-(R.vx*nx+R.vy*ny+R.vz*nz);if(vn<=0)return;
  var e=soft?.05:floor?.42:.3,fr=soft?.86:floor?.86:.8;
  R.vx=(R.vx+nx*vn)*fr+nx*vn*e;R.vy=(R.vy+ny*vn)*fr+ny*vn*e;R.vz=(R.vz+nz*vn)*fr+nz*vn*e;
  if(R.inv>0&&!floor)return;
  var d=soft?Math.max(0,vn-6)*.35:Math.max(0,vn-2.5)*(floor?1.35:1.3);
  if(vn>2.5){hurt(R,d,soft?"soft":"hit",vn);if(!floor)R.inv=.35;}
}
function sphere(R,ox,oy,oz,r,b,bx,by,bz){
  var px=R.x+ox,py=R.y+oy,pz=R.z+oz,cx=clamp(px,bx-b.w,bx+b.w),cy=clamp(py,by-b.h,by+b.h),cz=clamp(pz,bz-b.d,bz+b.d),dx=px-cx,dy=py-cy,dz=pz-cz,d2=dx*dx+dy*dy+dz*dz;
  if(d2>=r*r)return 0;
  var d=Math.sqrt(d2),nx,ny,nz,pen;
  if(d>1e-4){nx=dx/d;ny=dy/d;nz=dz/d;pen=r-d;}
  else{   /* 속에 들어감: 가장 가까운 면으로 */
    var a=[[bx+b.w-px,1,0,0],[px-bx+b.w,-1,0,0],[by+b.h-py,0,1,0],[py-by+b.h,0,-1,0],[pz-bz+b.d,0,0,-1]],m=a[0];a.forEach(function(q){if(q[0]<m[0])m=q;});nx=m[1];ny=m[2];nz=m[3];pen=m[0]+r;
  }
  if(b.s){   /* 푹신한 것: 막지 않고 느려지기만 */
    if(!(R.soft>0)){var v=Math.hypot(R.vx,R.vy,R.vz);hurt(R,Math.max(0,v-8)*.22,"soft",v);}
    R.soft=.4;R.vx*=.985;R.vy*=.985;R.vz*=.985;return 0;
  }
  R.x+=nx*pen;R.y+=ny*pen;R.z+=nz*pen;
  if(ox||oy)R.yaw+=clamp(-ox*nz*.05,-.12,.12);
  bounce(R,nx,ny,nz,0,ny>.75);
  if(nz<-.6&&R.n>=2){   /* 정면으로 받으면 가까운 빈 쪽으로 밀어 다시 날 수 있게 */
    var ex=(R.x-bx)>=0?1:-1;if(bx+b.w>M.roomAt(R.S,bz).hw-3)ex=-1;if(bx-b.w<-M.roomAt(R.S,bz).hw+3)ex=1;
    var up=by+b.h-R.y,side=ex>0?bx+b.w-R.x:R.x-bx+b.w;
    if(up<side&&by+b.h<M.roomAt(R.S,bz).c-5)R.vy=Math.max(R.vy,10);else R.vx+=ex*9;
  }
  return 1;
}
var PTS=[[0,0,0,.75]],PTW=[[0,0,0,.7],[1.35,.1,0,.35],[-1.35,.1,0,.35]];
function step(R,ux,uy,b){
  R.ev.length=0;if(R.dead||R.clear||R.mode==="ready")return R;
  ux=Math.round(clamp(ux||0,-1,1)*8)/8;uy=Math.round(clamp(uy||0,-1,1)*8)/8;
  var S=R.S,P=SP[R.n],t=++R.f*DT,V,fl;
  if(R.mode==="slide"){   /* 널빤지: 비탈을 따라 미끄러짐 */
    R.vz+=(G*.62+P.th*.5)*DT*1.15;R.z+=R.vz*DT;R.y=S.floor(Math.min(R.z,M.LIP-.01))+1;R.vy=-R.vz*.25;
    if(R.z>=M.LIP-.5){R.mode="fly";R.vy=-R.vz*.12;R.ev.push(["launch"]);}
    return R;
  }
  /* 가속 */
  R.bon=b&&P.bo&&R.bo>0&&!R.bw?1:0;if(R.bon){R.bo-=26*DT;if(R.bo<=0){R.bo=0;R.bw=1;}}else{R.bo=Math.min(BMAX,R.bo+13*DT);if(!b||R.bo>30)R.bw=0;}
  V=Math.hypot(R.vx,R.vy,R.vz);
  var th=P.th+(R.bon?P.bo:0);
  if(R.n===3){
    var yt=ux*.72,pt=uy*(uy>0?.5:.55);
    R.yaw+=(yt-R.yaw)*Math.min(1,3.6*DT);R.pitch+=(pt-R.pitch)*Math.min(1,3.6*DT);
    var cp=Math.cos(R.pitch),dx=Math.sin(R.yaw)*cp,dy=Math.sin(R.pitch),dz=Math.cos(R.yaw)*cp;
    V=Math.max(6,V+(th-P.dr*V*V-G*.45*dy)*DT);
    var k=Math.min(1,3.4*DT),sink=V<13?(13-V)*.7:0;
    R.vx+=(dx*V-R.vx)*k;R.vy+=(dy*V-sink-R.vy)*k;R.vz+=(dz*V-R.vz)*k;
    R.roll+=(-ux*.85-R.roll)*Math.min(1,5*DT);
  }else{
    var q=Math.min(1,V/18),h=Math.hypot(R.vx,R.vz)||1;
    R.vx+=(ux*P.ax*q-R.vx*(R.n?.7:.2))*DT;
    R.vy+=(-G*(1-P.li*q)+uy*P.ay*q)*DT;
    R.vz+=th*DT;
    var dg=P.dr*V;R.vx-=R.vx*dg*DT;R.vy-=R.vy*dg*DT*.4;R.vz-=R.vz*dg*DT;
    var want=Math.atan2(R.vy,h)*(R.n?.55:.9)+uy*(R.n?.25:.06);
    R.pitch+=(want-R.pitch)*Math.min(1,(R.n?5:3)*DT);R.yaw+=(Math.atan2(R.vx,Math.max(4,R.vz))-R.yaw)*Math.min(1,5*DT);
    R.roll+=((R.n?-ux*.35:Math.sin(t*2.6)*.5*(R.hits?1.6:.5))-R.roll)*Math.min(1,4*DT);
  }
  /* 바람·김 */
  R.wind=0;S.zones.forEach(function(zn){if(R.z>zn.z0&&R.z<zn.z1&&R.x>zn.x0&&R.x<zn.x1&&(zn.y1==null||R.y<zn.y1)){R.vx+=zn.fx*DT;R.vy+=zn.fy*DT;R.vz+=zn.fz*DT;R.wind=1;}});
  R.x+=R.vx*DT;R.y+=R.vy*DT;R.z+=R.vz*DT;
  if(R.inv>0)R.inv-=DT;if(R.soft>0)R.soft-=DT;
  /* 가구·벽 */
  var pts=R.n===3?PTW:PTS,cr=Math.cos(R.roll),sr=Math.sin(R.roll),i,j,L=S.grid[Math.floor(R.z/10)]||[];
  for(j=0;j<pts.length&&!R.dead;j++){var p=pts[j],ox=p[0]*cr,oy=p[0]*sr+p[1];
    for(i=0;i<L.length&&!R.dead;i++){var bx=S.bx[L[i]];if(Math.abs(bx.z-R.z)>bx.d+2||Math.abs(bx.x-R.x)>bx.w+3||Math.abs(bx.y-R.y)>bx.h+3)continue;sphere(R,ox,oy,0,p[3],bx,bx.x,bx.y,bx.z);}
    for(i=0;i<S.dyn.length&&!R.dead;i++){var it=S.dyn[i];if(Math.abs(it.z-R.z)>it.rz+2)continue;var o=M.off(it,t);for(var q2=0;q2<it.b.length&&!R.dead;q2++){var bb=it.b[q2];sphere(R,ox,oy,0,p[3],bb,it.x+o[0]+bb.x,it.by+o[1]+bb.y,it.z+bb.z);}}
  }
  if(R.dead)return R;
  /* 방 벽·천장·바닥 */
  var rm=M.roomAt(S,R.z),rr=R.n===3?1.3:.75;fl=S.floor(R.z);
  if(R.x>rm.hw-rr){R.x=rm.hw-rr;bounce(R,-1,0,0,0);}if(R.x<-rm.hw+rr){R.x=-rm.hw+rr;bounce(R,1,0,0,0);}
  if(R.y>rm.c-.8){R.y=rm.c-.8;if(S.out)R.vy=Math.min(0,R.vy);else bounce(R,0,-1,0,0);}
  R.gnd=0;
  if(R.y<fl+.75){R.y=fl+.75;R.gnd=1;var v0=-R.vy;
    if(v0>2.5)bounce(R,0,1,0,0,1);else{R.vy=0;R.vx*=1-1.2*DT;R.vz*=1-(R.n>=2?.25:1.2)*DT;}
    if(!R.dead){R.hp-=(R.n===3?9:15)*DT;R.scr=1;if(R.hp<=0){R.hp=0;hurt(R,0,"hit",3);}}
  }else R.scr=0;
  if(R.dead)return R;
  /* 멈추면 금방 닳음(오도 가도 못하는 일이 없게) */
  if(R.vz<2.5){R.still+=DT;if(R.still>1.2){R.hp-=30*DT;if(R.hp<=0){R.hp=0;hurt(R,0,"hit",3);}}}else R.still=Math.max(0,R.still-DT*2);
  if(R.z>R.best)R.best=R.z;
  if(R.z>=S.len&&!R.dead){R.clear=R.f;R.best=S.len;R.ev.push(["clear"]);}
  return R;
}
function dist(R){return Math.max(0,Math.min(R.S.len,R.best))+(R.S.i===2?900:0);}
root.PL={PARTS:PARTS,HP:HP,DT:DT,BMAX:BMAX,newRun:newRun,launch:launch,step:step,dist:dist,TOTAL:1860};
})(typeof window!=="undefined"?window:globalThis);
