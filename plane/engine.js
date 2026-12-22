/* 집 안 비행기 규칙 엔진(그림 없음). 고정 걸음(1/60초), 무작위 없음: 같은 조작이면 늘 같은 결과.
   - 부품 단계 n: 0 동체만, 1 +미익, 2 +프로펠러, 3 +주익(완성). 터질 때마다 하나씩 붙고(game.js), 완성 뒤에는 더 강해지지 않음.
   - 힘으로 움직임: 중력, 추력, 공기 저항(속도 제곱), 양력(속도 제곱 × 받음각), 옆으로 기울이면 양력이 옆으로 당겨 돎.
     날개가 없으면 던진 물건처럼 떨어지고, 미익이 없으면 기수가 제멋대로 돎. 날개가 있어도 느려지면 양력이 모자라 가라앉음.
   - 부딪히면 충격량과 마찰로 튕기고, 가벼운 물건은 무게에 맞게 밀리거나 넘어짐(phys.js). 가벼운 것일수록 덜 다침.
   - 부딪힌 세기만큼 내구도가 줄고 0 이면 폭발. 바닥에 끌리거나 멈춰도 계속 닳음. */
(function(root){
"use strict";
var M=root.PLMAP,F=root.PLPHY,H=root.PLHUNT,DT=1/60,G=14,HP=100,BMAX=100;
var PARTS=[{k:"body",n:"동체"},{k:"tail",n:"미익",d:"이제 기수를 좌우, 위아래로 움직일 수 있어요."},{k:"prop",n:"프로펠러",d:"스스로 앞으로 밀고 나가요. 가속도 쓸 수 있어요."},{k:"wing",n:"주익",d:"완성! 떨어지지 않고 마음대로 날 수 있어요."}];
/* m 무게, th 추력 가속, bo 가속 단추로 더하는 추력, cd 공기 저항, cn 몸통·미익이 받음각으로 받는 힘, st 바람개비 안정성(음수면 제멋대로 돎), ct 조종 힘, in 기본 받음각, sd 옆 조종 */
var SP=[{m:1.2,th:0,bo:0,cd:.0125,cn:.012,st:-1.5,ct:2,in:0,sd:4},{m:1.5,th:0,bo:0,cd:.0042,cn:.026,st:38,ct:11,in:.05,sd:13},{m:2.2,th:9,bo:9,cd:.0155,cn:.021,st:38,ct:12,in:.2,sd:14},{m:2.8,th:9,bo:9,cd:.0178}];
var PUSH=16;   /* 출발할 때 등을 떠미는 속도 */
var CLM=.125,KI=1.5;   /* 완성 비행기: 낼 수 있는 가장 큰 양력(×속도²), 양력을 크게 낼 때 생기는 저항 */
function clamp(v,a,b){return v<a?a:v>b?b:v;}
function newRun(stage,parts){
  var S=stage&&stage.bx?stage:M.build(),z=S.start;
  return {h:H.init(S),S:S,n:parts|0,f:0,x:0,y:S.floor(z)+1,z:z,vx:0,vy:0,vz:0,yaw:0,pitch:Math.atan(M.rampS(z)),roll:0,hp:HP,bo:BMAX,bon:0,mode:"ready",out:0,inv:0,still:0,best:0,hits:0,spd:0,dead:0,clear:0,soft:0,pr:0,yr:0,rr:0,ld:1,ob:{},sw:{},ev:[]};
}
function launch(R){if(R.mode!=="ready")return false;R.mode="slide";R.spd=PUSH;R.vz=PUSH;R.ev.push(["slide"]);return true;}
function hurt(R,d,kind,vn){R.hp-=d;R.hits++;R.ev.push([kind,vn,d]);if(R.hp<=0){R.hp=0;R.dead=R.f||1;R.mode="boom";burst(R);R.ev.push(["boom"]);}}
/* 터지면 붙어 있던 부품이 저마다 떨어져 나감(동체, 미익, 프로펠러, 주익). 그 뒤는 phys.js 가 굴림 */
var PCS=[[.45,.45,1.2,0,.9],[.6,.36,.25,1.04,.3],[.35,.35,.1,-1.27,.4],[1.42,.1,.34,-.0,.8]];
function burst(R){
  var c=Math.cos(R.yaw),s=Math.sin(R.yaw);R.pc=[];
  for(var i=0;i<=R.n;i++){var p=PCS[i],a=i*2.4+R.z*.7,o=F.make({id:-1-i,k:"part",mass:p[4],hx:p[0],hy:p[1],hz:p[2],bot:-p[1],top:p[1],cy:0},R.x-s*p[3],R.y+(i===1?.3:.1),R.z-c*p[3]);
    o.q=[0,Math.sin(R.yaw/2),0,Math.cos(R.yaw/2)];o.v=[R.vx*.45+Math.cos(a)*4.5,Math.abs(R.vy)*.2+5+i*1.3,R.vz*.45+Math.sin(a)*4];o.w=[Math.sin(a)*6,Math.cos(a)*4,5-i*3];R.pc.push(o);}
}
/* 터진 뒤에도 조각과 물건은 멈출 때까지 움직임 */
function after(R){F.step(R);H.step(R,HF);(R.pc||[]).forEach(function(o){if(!o.slp)F.one(R,o);});}
function harm(R,vn,soft,floor){
  if(vn<=2.5||(R.inv>0&&!floor))return;
  hurt(R,soft?Math.max(0,vn-6)*.35:Math.max(0,vn-2.5)*(floor?1.35:1.3),soft?"soft":"hit",vn);if(!floor)R.inv=.35;
}
/* 붙박이에 부딪힘: 법선 (nx,ny,nz) 방향 충격량 + 마찰(누르는 힘에 비례). (ox,oy) 는 닿은 자리라 몸이 돎 */
function bounce(R,nx,ny,nz,soft,floor,ox,oy,ms){
  var vn=-(R.vx*nx+R.vy*ny+R.vz*nz);if(vn<=0)return;
  var e=soft?.05:floor?.4:.32,mu=floor?.32:.34,j=(1+e)*vn*(ms||1),tx=R.vx+nx*vn,ty=R.vy+ny*vn,tz=R.vz+nz*vn,tl=Math.hypot(tx,ty,tz),k=tl>1e-4?Math.min(mu*j,tl)/tl:0;
  R.vx+=nx*j-tx*k;R.vy+=ny*j-ty*k;R.vz+=nz*j-tz*k;
  spin(R,nx*j,ny*j,nz*j,ox||0,oy||0);harm(R,vn*(ms||1),soft,floor);
}
/* 충격이 몸을 돌림 */
function spin(R,jx,jy,jz,ox,oy){
  R.yr=clamp(R.yr+jx*.07-ox*jz*.12,-7,7);R.pr=clamp(R.pr+jy*.1+oy*jz*.05,-8,8);R.rr=clamp(R.rr+ox*jy*.25-jx*.12,-9,9);
}
/* 가벼운 물건에 부딪힘: 둘의 무게로 충격을 나눔 */
function knock(R,it,ox,oy,r){
  var id=it.id,o=R.ob[id],x=it.x,y=it.by;if(!o){if(it.m){var a=M.off(it,R.f*DT);x+=a[0];y+=a[1];}}
  if(Math.abs((o?o.z:it.z+it.cz)-R.z)>it.hz+it.hy+3||Math.abs((o?o.x:x+it.cx)-R.x)>it.hx+it.hy+4)return;
  var h=F.touch(o||F.make(it,x+it.cx,y+it.cy,it.z+it.cz),it,R.x+ox,R.y+oy,R.z,r);if(!h)return;
  var n=h.n,m=SP[R.n].m,V=Math.hypot(R.vx,R.vy,R.vz);
  o=F.wake(R,it);
  if(h.b.s){   /* 잎·옷처럼 푹신한 곳: 느려지면서 밀고 지나감 */
    if(!(R.soft>0)){hurt(R,Math.max(0,V-8)*.22,"soft",V);if(R.dead)return;}R.soft=.4;var g=.02;F.push(o,h.c,[R.vx*m*g,R.vy*m*g,R.vz*m*g]);R.vx*=1-g;R.vy*=1-g;R.vz*=1-g;return;}
  var vo=F.velAt(o,h.c),vn=-((R.vx-vo[0])*n[0]+(R.vy-vo[1])*n[1]+(R.vz-vo[2])*n[2]);
  var s=o.m/(o.m+m);R.x+=n[0]*h.pen*s;R.y+=n[1]*h.pen*s;R.z+=n[2]*h.pen*s;o.x-=n[0]*h.pen*(1-s);o.z-=n[2]*h.pen*(1-s);
  if(vn<=0)return;
  var j=1.3*vn/(1/m+F.im(o,h.c,n)),d=j/m;
  F.push(o,h.c,[-n[0]*j,-n[1]*j,-n[2]*j]);R.vx+=n[0]*d;R.vy+=n[1]*d;R.vz+=n[2]*d;spin(R,n[0]*d,n[1]*d,n[2]*d,ox,oy);
  if(vn>3)R.ev.push(["knock",vn,it.k]);harm(R,d/1.3,0,n[1]>.75);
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
    if(!(R.soft>0)){var v=Math.hypot(R.vx,R.vy,R.vz);hurt(R,Math.max(0,v-8)*.22,"soft",v);if(R.dead)return 1;}
    if(b.it)F.swing(R,b.it,R.vx*DT*4,R.vz*DT*4);
    R.soft=.4;R.vx*=.985;R.vy*=.985;R.vz*=.985;return 0;
  }
  R.x+=nx*pen;R.y+=ny*pen;R.z+=nz*pen;
  if(b.it){   /* 매달린 등: 무게를 나눠 흔들림 */
    var hm=b.it.k==="chandelier"?7:2.2,sm=SP[R.n].m,q=hm/(hm+sm),v1=-(R.vx*nx+R.vy*ny+R.vz*nz);if(v1>0)F.swing(R,b.it,-nx*v1*1.3*q*sm*3,-nz*v1*1.3*q*sm*3);
    bounce(R,nx,ny,nz,0,0,ox,oy,q);return 1;
  }
  bounce(R,nx,ny,nz,0,ny>.75,ox,oy);
  if(nz<-.6&&R.n>=2&&!R.dead){   /* 정면으로 받으면 가까운 빈 쪽으로 밀어 다시 날 수 있게 */
    var ex=(R.x-bx)>=0?1:-1;if(bx+b.w>M.roomAt(R.S,bz).hw-3)ex=-1;if(bx-b.w<-M.roomAt(R.S,bz).hw+3)ex=1;
    var up=by+b.h-R.y,side=ex>0?bx+b.w-R.x:R.x-bx+b.w;
    if(up<side&&by+b.h<M.roomAt(R.S,bz).c-5)R.vy=Math.max(R.vy,10);else R.vx+=ex*9;
  }
  return 1;
}
var HF={hurt:hurt,spin:spin};   /* 방해꾼(hunt.js)이 쓰는 것 */
var PTS=[[0,0,0,.75]],PTW=[[0,0,0,.7],[1.35,.1,0,.35],[-1.35,.1,0,.35]];
function step(R,ux,uy,b){
  R.ev.length=0;if(R.dead||R.clear||R.mode==="ready")return R;
  ux=Math.round(clamp(ux||0,-1,1)*8)/8;uy=Math.round(clamp(uy||0,-1,1)*8)/8;
  var S=R.S,P=SP[R.n],t=++R.f*DT,V,fl;
  if(R.mode==="slide"){   /* 널빤지: 비탈을 따라 미끄러짐 */
    /* 점프대 곡선을 따라: 중력의 비탈 성분 + 프로펠러 추력. 끝에서는 그 방향 그대로 날아오름 */
    var a0=Math.atan(M.rampS(R.z));R.spd+=(-G*Math.sin(a0)+P.th*.55)*DT;R.z+=R.spd*Math.cos(a0)*DT;var a1=Math.atan(M.rampS(R.z));
    R.y=S.floor(Math.min(R.z,M.LIP-.01))+1;R.vy=R.spd*Math.sin(a1);R.vz=R.spd*Math.cos(a1);R.pitch=a1;
    if(R.z>=M.LIP-.5){R.mode="fly";R.ev.push(["launch"]);}
    return R;
  }
  /* 가속 */
  R.bon=b&&P.bo&&R.bo>0&&!R.bw?1:0;if(R.bon){R.bo-=26*DT;if(R.bo<=0){R.bo=0;R.bw=1;}}else{R.bo=Math.min(BMAX,R.bo+13*DT);if(!b||R.bo>30)R.bw=0;}
  V=Math.max(.01,Math.hypot(R.vx,R.vy,R.vz));
  var th=P.th+(R.bon?P.bo:0),hz=Math.max(.01,Math.hypot(R.vx,R.vz)),ga=Math.atan2(R.vy,hz),hd=Math.atan2(R.vx,R.vz||.01),V2=V*V,gc=Math.cos(ga),gs=Math.sin(ga),hc=Math.cos(hd),hs=Math.sin(hd);
  if(Math.abs(hd)>1.6){hd=clamp(hd,-1.6,1.6);}
  R.pitch+=R.pr*DT;R.yaw+=R.yr*DT;R.roll+=R.rr*DT;
  if(R.n===3){
    /* 조종간은 가고 싶은 방향을 정하고, 비행기는 기울여서 양력으로 돎 */
    var bk=clamp((ux*.74-hd)*2.6,-1.12,1.12),gt=uy*(uy>0?.52:.58),cb=Math.max(.25,Math.cos(R.roll)),Lm=Math.min(CLM*V2,G*4.2),
        L=clamp((G*gc+(gt-ga)*4.6*V)/cb,-Lm*.7,Lm),sb=-Math.sin(R.roll),al=L/Math.max(60,V2)*2.1;
    R.ld=L/G;R.stall=V2*CLM<G*1.05?1:0;
    var D=P.cd*V2+KI*L*L/Math.max(90,V2),up=L*Math.cos(R.roll),sd=L*sb+(ux*.74-hd)*V*.75;
    var cx=Math.sin(R.yaw)*Math.cos(R.pitch-al),cy=Math.sin(R.pitch-al),cz=Math.cos(R.yaw)*Math.cos(R.pitch-al);
    R.vx+=(cx*th-R.vx/V*D+hc*sd-hs*gs*up)*DT;R.vy+=(cy*th-R.vy/V*D+gc*up-G)*DT;R.vz+=(cz*th-R.vz/V*D-hs*sd-hc*gs*up)*DT;
    R.rr+=((-bk-R.roll)*62-R.rr*13)*DT;R.pr+=((ga+al-R.pitch)*70-R.pr*14)*DT;R.yr+=((hd-R.yaw)*60-R.yr*13)*DT;
  }else{
    var a=clamp(R.pitch-ga,-1.6,1.6),be=clamp(R.yaw-hd,-1.6,1.6),q=Math.min(1.6,V2/324),N=P.cn*V2*Math.sin(2*(a+P.in))*.5,B=P.cn*V2*Math.sin(2*be)*.5,DR=(P.cd+.006*(a*a+be*be))*V;
    R.vx+=(Math.sin(R.yaw)*Math.cos(R.pitch)*th-R.vx*DR+hc*B-hs*gs*N+ux*P.sd*Math.min(1,q)-R.vx*(R.n?.55:.2))*DT;
    R.vy+=(Math.sin(R.pitch)*th*.5-R.vy*DR*.5+gc*N-G)*DT;
    R.vz+=(Math.cos(R.yaw)*Math.cos(R.pitch)*th-R.vz*DR-hc*gs*N-hs*B)*DT;
    R.pr+=(-P.st*q*a+uy*P.ct*q-R.pr*(R.n?6:.6)+(R.n?0:Math.sin(t*2.1)*1.2))*DT;R.yr+=(-P.st*q*be+ux*P.ct*q*.6-R.yr*(R.n?6:.6))*DT;
    /* 프로펠러가 도는 반대쪽으로 몸이 기움. 미익이 붙잡아 줌 */
    R.rr+=(((R.n===2?.3:0)-ux*.4-R.roll)*(R.n?26:3)-R.rr*(R.n?7:1))*DT;
    if(!R.n){R.pitch=clamp(R.pitch,-9,9);}
  }
  /* 바람·김 */
  R.wind=0;S.zones.forEach(function(zn){if(R.z>zn.z0&&R.z<zn.z1&&R.x>zn.x0&&R.x<zn.x1&&(zn.y1==null||R.y<zn.y1)){R.vx+=zn.fx*DT;R.vy+=zn.fy*DT;R.vz+=zn.fz*DT;R.wind=1;}});
  R.x+=R.vx*DT;R.y+=R.vy*DT;R.z+=R.vz*DT;
  if(R.inv>0)R.inv-=DT;if(R.soft>0)R.soft-=DT;
  /* 가구·벽 */
  var pts=R.n===3?PTW:PTS,cr=Math.cos(R.roll),sr=Math.sin(R.roll),i,j,L=S.grid[Math.floor(R.z/10)]||[];
  for(j=0;j<pts.length&&!R.dead;j++){var p=pts[j],ox=p[0]*cr,oy=p[0]*sr+p[1];
    for(i=0;i<L.length&&!R.dead;i++){var bx=S.bx[L[i]];if(Math.abs(bx.z-R.z)>bx.d+2||Math.abs(bx.x-R.x)>bx.w+3||Math.abs(bx.y-R.y)>bx.h+3)continue;sphere(R,ox,oy,0,p[3],bx,bx.x,bx.y,bx.z);}
    var K=S.mgrid[Math.floor(R.z/10)]||[];for(i=0;i<K.length&&!R.dead;i++)if(!R.ob[K[i].id])knock(R,K[i],ox,oy,p[3]);
    for(i in R.ob){if(R.dead)break;if(Math.abs(R.ob[i].z-R.z)<14)knock(R,S.it[i],ox,oy,p[3]);}
    for(i=0;i<S.dyn.length&&!R.dead;i++){var it=S.dyn[i];if(it.h)continue;if(it.mass){if(!R.ob[it.id])knock(R,it,ox,oy,p[3]);continue;}if(Math.abs(it.z-R.z)>it.rz+2)continue;var o=M.off(it,t);for(var q2=0;q2<it.b.length&&!R.dead;q2++){var bb=it.b[q2];sphere(R,ox,oy,0,p[3],bb,it.x+o[0]+bb.x,it.by+o[1]+bb.y,it.z+bb.z);}}
  }
  F.step(R);if(!R.dead)H.step(R,HF);
  if(R.dead)return R;
  /* 방 벽·천장·바닥 */
  var rm=M.roomAt(S,R.z),rr=R.n===3?1.3:.75;fl=S.floor(R.z);
  if(R.x>rm.hw-rr){R.x=rm.hw-rr;bounce(R,-1,0,0,0);}if(R.x<-rm.hw+rr){R.x=-rm.hw+rr;bounce(R,1,0,0,0);}
  if(R.y>rm.c-.8){R.y=rm.c-.8;if(rm.o)R.vy=Math.min(0,R.vy);else bounce(R,0,-1,0,0);}
  R.gnd=0;
  if(R.y<fl+.75){R.y=fl+.75;R.gnd=1;
    /* 계단은 비탈처럼 밀어 줘서 굴러 내려감 */
    var st=R.z>M.LIP&&R.z<M.ST_END,ny=st?.89:1,nz=st?.456:0,v0=-(R.vy*ny+R.vz*nz);
    if(v0>2.5)bounce(R,0,ny,nz,0,1);else if(st){var vt=R.vz*ny-R.vy*nz;if(v0>0){R.vy+=ny*v0;R.vz+=nz*v0;}vt=.22*G*ny*DT*Math.sign(vt);R.vz-=vt*ny;R.vy+=vt*nz;}else{R.vy=0;R.vx*=1-1.2*DT;R.vz*=1-(R.n>=2?.25:1.2)*DT;}
    if(!R.dead){R.hp-=(R.n===3?9:15)*DT;R.scr=1;if(R.hp<=0){R.hp=0;hurt(R,0,"hit",3);}}
    if(R.n<3){R.pr*=.9;R.pitch*=.96;}
  }else R.scr=0;
  if(R.dead)return R;
  /* 멈추면 금방 닳음(오도 가도 못하는 일이 없게) */
  if(R.vz<2.5){R.still+=DT;if(R.still>1.2){R.hp-=30*DT;if(R.hp<=0){R.hp=0;hurt(R,0,"hit",3);}}}else R.still=Math.max(0,R.still-DT*2);
  if(R.z>R.best)R.best=R.z;
  /* 현관문을 지나면 멈춤 없이 집 밖으로 이어지고, 내구도와 가속이 다시 가득 참 */
  if(!R.out&&R.z>=S.door){R.out=R.f;R.hp=HP;R.bo=BMAX;R.ev.push(["door"]);}
  if(R.z>=S.len&&!R.dead){R.clear=R.f;R.best=S.len;R.ev.push(["clear"]);}
  return R;
}
function dist(R){return Math.max(0,Math.min(R.S.len,R.best));}
root.PL={PARTS:PARTS,HP:HP,DT:DT,BMAX:BMAX,newRun:newRun,launch:launch,step:step,after:after,SP:SP,dist:dist,TOTAL:1860};
})(typeof window!=="undefined"?window:globalThis);
