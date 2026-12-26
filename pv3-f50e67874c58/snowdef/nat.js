/* 눈고개 수비대 · 몸에 달린 것의 흔들림(귀·꼬리·망토·옷자락·끈)과 얼굴 그늘 다듬기. view.js 가 씀.
   - 구운 동작의 자세를 "돌아갈 자리"로 삼는 스프링이라, 가만히 있으면 구운 모습 그대로이고 움직이거나 바람을 받을 때만 늦게 따라감.
   - 몸통·머리·팔다리에는 모델의 살 두께를 재서 만든 캡슐이 있고, 흔들림 때문에 구운 자세보다 더 파고드는 일은 없음.
   - 뼈 이름 규칙은 _handoff/snowdef-game.md "흔들림 뼈". */
(function(){
"use strict";
/* [이름, 1초에 흔들리는 횟수, 줄어드는 정도(1이면 안 출렁임), 가장 많이 꺾이는 각도(도), 바람을 받는 정도] */
var KIND=[
  [/^(ear|eart)[LR]?\d*$/,4.2,.34,20,.55],[/^tuft\d*$|^(hair|bang|beard)[LRFB]?\d*$/,3.6,.4,22,.8],[/^tail\d*$/,2.5,.42,17,.7],
  [/^(scarf|strap|string|ribbon)[FB]?\d*[LRM]?\d*$/,1.7,.5,26,1],[/^(cape|capeS|mantle|cloak)[FB]?\d*[LRM]?\d*$|^c[LMR]\d$/,2.3,.46,24,1.25],[/^(coat|skirt|tabard|lc)[FBb]?\d*[LRM]?\d*$/,2.7,.5,22,1],
  [/^(back|side)\d[LR]$|^[cw]\d[ab]$/,2,.45,16,1]                /* 눈꽃 정령의 옷자락과 리본 */
],BODY=/^(hips|spine\d?|chest|head|thigh[LR]|shin[LR]|(uarm|upperarm|upper_arm)[LR]|(farm|forearm)[LR])$/i,D2R=Math.PI/180;
/* 옷의 무게: 1 = 두꺼운 외투, 작을수록 가벼워 잘 날림. 모델 json 의 cloth 가 있으면 그 값 */
var HEAVY={coat:1,skirt:.9,tabard:.9,lc:.9,cape:.5,capeS:.5,mantle:.7,cloak:.7,scarf:.6,strap:.5,string:.6,ribbon:.6};
/* 눈 산의 바람: 약하게 늘 불고, 센 바람이 10여 초에 한 번 왼쪽에서 오른쪽으로 지나감(자리마다 닿는 때가 다름). 내리는 눈도 같은 값을 씀. o = {x,z} 빠르기 */
var GALE=0;   /* 눈보라의 세기 0~1 */
function wind(x,z,t,o){var u=t-(x*.9+z*.35)/7,g=Math.max(0,Math.sin(u*.52)+.35*Math.sin(u*.23+1.7)-.62);g=Math.min(1,g*1.9);g=g*g*(3-2*g);var v=.9+.35*Math.sin(u*1.3)+.2*Math.sin(u*2.9+x)+4.2*g+2.4*GALE,a=.38+.25*Math.sin(u*.31);o.x=v*Math.cos(a);o.z=v*Math.sin(a);return o;}
function kind(n){for(var i=0;i<KIND.length;i++)if(KIND[i][0].test(n))return KIND[i];return null;}

window.SDNAT=function(T,opt){
  var LOW=opt&&opt.low;   /* 휴대폰: 옷과 꼬리만, 한 줄에 두 마디까지, 막는 살은 다리와 허리만 */
  var V=new T.Vector3(),M=new T.Matrix4(),Qx=new T.Quaternion(),Ax=new T.Vector3();
  /* 뼈마다 그 뼈를 따라가는 살의 점들(뼈 기준 자리) */
  function flesh(root){
    var B={};root.traverse(function(q){if(!q.isSkinnedMesh)return;var g=q.geometry,p=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,n=p.count,st=Math.max(1,Math.floor(n/5000)),mt=q.skeleton.boneInverses.map(function(b){return new T.Matrix4().multiplyMatrices(b,q.bindMatrix);});
      for(var i=0;i<n;i+=st)for(var k=0;k<4;k++)if(sw.getComponent(i,k)>.5){var j=si.getComponent(i,k),b=q.skeleton.bones[j];V.fromBufferAttribute(p,i).applyMatrix4(mt[j]);(B[b.name]=B[b.name]||[]).push(V.x,V.y,V.z);break;}});
    return B;
  }
  function segD(x,y,z,b){var l=b.x*b.x+b.y*b.y+b.z*b.z,t=l>1e-9?Math.max(0,Math.min(1,(x*b.x+y*b.y+z*b.z)/l)):0;x-=b.x*t;y-=b.y*t;z-=b.z*t;return Math.sqrt(x*x+y*y+z*z);}
  /* 모델 하나에 한 번: 흔들 뼈, 끝점, 몸 캡슐 */
  function prep(root,cloth){
    var S=[],C=[],need=new Set(),F=null,ord=[];
    root.traverse(function(q){if(!q.isBone||!kind(q.name))return;if(LOW&&(!/^(coat|skirt|tabard|cape|cloak|mantle|scarf|tail)/.test(q.name)||/[3-9][LMR]?$/.test(q.name)))return;S.push(q);});if(!S.length)return null;F=flesh(root);
    function up(q){while(q&&q!==root){need.add(q);q=q.parent;}}
    var out=S.map(function(q){var c=q.children.filter(function(x){return x.isBone;})[0],t=new T.Vector3(),P=F[q.name],i,k=kind(q.name),m;
      if(c)t.copy(c.position);
      else if(P){for(i=0;i<P.length;i+=3)t.add(V.set(P[i],P[i+1],P[i+2]));t.multiplyScalar(3/P.length);var l=t.length();if(l>1e-4){t.divideScalar(l);m=0;for(i=0;i<P.length;i+=3)m=Math.max(m,P[i]*t.x+P[i+1]*t.y+P[i+2]*t.z);t.multiplyScalar(Math.max(l,m*.9));}}
      if(t.length()<.02)t.set(0,.12,0);
      up(q);return {n:q.name,t:t,w:k[1]*Math.PI*2,z:k[2],m:k[3]*D2R,g:k[4],c:k===KIND[3]||k===KIND[4]||k===KIND[5]};});
    out.forEach(function(d,i){if(!d.c)return;var pn=S[i].parent&&S[i].parent.name,a=/^[a-zA-Z]+?(?=[FBb]?\d*[LRM]?\d*$)/.exec(d.n)[0],u=out.filter(function(e){return e.n===pn&&e.c;})[0];
      d.st=u?u.st+1:1;d.hv=cloth&&cloth[a]||HEAVY[a]||.8;d.ph=u?u.ph-1.15:(/R\d*$/.test(d.n)?1.3:/L\d*$/.test(d.n)?0:.6)+(/^[a-z]+B/.test(d.n)?.8:0);
      d.w*=Math.pow(.84,d.st-1)*(1.12-.12*d.hv)/(.6+.4*Math.sqrt(d.hv));d.z*=.72+.28*d.hv;d.m*=1+.3*(d.st-1);d.scf=/^(scarf|strap|ribbon|string)/.test(d.n);d.kd=3.4*(1+.45*(d.st-1))/(.35+.65*d.hv);});   /* 아래 마디일수록 늦게 따라오고 더 꺾이며, 가벼울수록 바람을 더 탐 */
    root.traverse(function(q){if(!q.isBone||!BODY.test(q.name)||!F[q.name]||LOW&&!/^(hips|thigh|shin)/i.test(q.name))return;var P=F[q.name],b=new T.Vector3(),a=new T.Vector3(),c=q.children.filter(function(x){return x.isBone&&(BODY.test(x.name)||/^(neck|hand|foot)/i.test(x.name));})[0],D=[],i;
      if(/^head$/i.test(q.name)){for(i=0;i<P.length;i+=3)a.add(V.set(P[i],P[i+1],P[i+2]));a.multiplyScalar(3/P.length);}else if(c)b.copy(c.position);
      for(i=0;i<P.length;i+=3)D.push(segD(P[i]-a.x,P[i+1]-a.y,P[i+2]-a.z,b));D.sort(function(x,y){return x-y;});
      up(q);C.push({n:q.name,a:a,b:b.add(a),r:D[Math.floor(D.length*.6)],R:D[Math.floor(D.length*.85)],leg:/^(thigh|shin)/i.test(q.name)});});
    /* 옷: 몸 바깥쪽(ox,oz)과, 처음 자세에서 다리와 떨어진 거리(gap: 뼈 가운데·끝). 이보다 가까워지면 다리가 자락을 밖으로 밀어냄 */
    root.updateMatrixWorld(true);var inv=new T.Matrix4().copy(root.matrixWorld).invert(),hip=new T.Vector3();root.traverse(function(q){if(/^hips$/i.test(q.name)){hip.setFromMatrixPosition(q.matrixWorld).applyMatrix4(inv);}});
    var CP=C.map(function(c){var q=root.getObjectByName(c.n);M.multiplyMatrices(inv,q.matrixWorld);var a=c.a.clone().applyMatrix4(M),b=c.b.clone().applyMatrix4(M);return {ax:a.x,ay:a.y,az:a.z,bx:b.x,by:b.y,bz:b.z};});
    out.forEach(function(d,i){if(!d.c)return;M.multiplyMatrices(inv,S[i].matrixWorld);var h=new T.Vector3().setFromMatrixPosition(M),e=d.t.clone().applyMatrix4(M),x=(e.x-hip.x)*.5,z=e.z-hip.z,l=Math.hypot(x,z)||1;if(d.st>1){var u=out.filter(function(o){return S[i].parent.name===o.n;})[0];if(u){x=u.ox;z=u.oz;l=1;}}d.ox=x/l;d.oz=z/l;
      d.gap=C.map(function(c,j){if(!c.leg)return null;return [.55,1].map(function(k){return Math.min(c.R*1.02,capD(CP[j],h.x+(e.x-h.x)*k,h.y+(e.y-h.y)*k,h.z+(e.z-h.z)*k,O));});});});

    root.traverse(function(q){if(need.has(q))ord.push(q.name);});
    return {S:out,C:C,ord:ord,kn:!!cloth};   /* kn: 무릎이 자락을 미는 모습까지 구워져 온 새 파일(json 에 cloth) */
  }
  function Rig(p,b){
    this.p=p;this.w=0;this.cw=1;this.sd=Math.random()*20;this.t=0;this.wx=this.wz=0;this.gx=this.gy=this.gz=0;var by={};b.traverse(function(q){by[q.name]=by[q.name]||q;});this.root=b;
    this.ord=p.ord.map(function(n){return by[n];});var s=this.S=p.S.map(function(d){var q=by[d.n];return {d:d,q:q,raw:q.quaternion.clone(),x:0,y:0,z:0,vx:0,vy:0,vz:0,tx:0,ty:0,tz:0,lm:d.m,rx:0,ry:0,rz:0};});
    this.is=this.ord.map(function(q){for(var i=0;i<s.length;i++)if(s[i].q===q)return s[i];return null;});
    this.C=p.C.map(function(d){return {d:d,q:by[d.n],ax:0,ay:0,az:0,bx:0,by:0,bz:0,r:0};});this.live=false;
  }
  /* 동작 계산 앞: 흔들리기 전 자세로 되돌림(동작 계산은 값이 바뀔 때만 다시 쓰기 때문) */
  Rig.prototype.pre=function(){if(!this.live)return;for(var i=0;i<this.S.length;i++)this.S[i].q.quaternion.copy(this.S[i].raw);};
  /* 바람·충격. 세계 방향의 빠르기 */
  Rig.prototype.push=function(x,y,z){this.gx+=x;this.gy+=y;this.gz+=z;};
  function capD(c,x,y,z,o){var ux=c.bx-c.ax,uy=c.by-c.ay,uz=c.bz-c.az,l=ux*ux+uy*uy+uz*uz,t=l>1e-9?((x-c.ax)*ux+(y-c.ay)*uy+(z-c.az)*uz)/l:0;t=t<0?0:t>1?1:t;o.x=x-c.ax-ux*t;o.y=y-c.ay-uy*t;o.z=z-c.az-uz*t;return Math.sqrt(o.x*o.x+o.y*o.y+o.z*o.z);}
  var O={x:0,y:0,z:0};
  /* 동작 계산 뒤. on: 지금 흔들지, amt: 섞는 비율(쓰러지는 동작처럼 크게 구르는 때는 낮춤) */
  Rig.prototype.post=function(dt,on,amt,dn){
    this.t+=dt;
    this.cw+=((dn?0:1)-this.cw)*Math.min(1,dt*(dn?9:3));   /* 쓰러지는 동작은 자락이 다리와 바닥에 걸친 모습까지 구워져 있어 옷은 그대로 둠 */
    this.w+=((on?amt:0)-this.w)*Math.min(1,dt*6);if(!on&&this.w<.02){this.w=0;this.live=false;return;}
    var fresh=!this.live,i,j,k,s,q,e,R=this.root,n=Math.max(1,Math.ceil(dt*90)),h=dt/n,sc;this.live=true;
    R.parent.updateMatrix();R.parent.matrixWorld.multiplyMatrices(R.parent.parent?R.parent.parent.matrixWorld:M.identity(),R.parent.matrix);R.updateMatrix();R.matrixWorld.multiplyMatrices(R.parent.matrixWorld,R.matrix);
    e=R.matrixWorld.elements;sc=Math.hypot(e[0],e[1],e[2]);
    var rl=Math.hypot(e[0],e[2])||1,r0=e[0]/rl,r2=e[2]/rl;   /* 모델의 오른쪽. 앞은 (-r2,r0) */
    /* 몸부터 */
    for(i=0;i<this.ord.length;i++){if(this.is[i])continue;q=this.ord[i];q.updateMatrix();q.matrixWorld.multiplyMatrices(q.parent.matrixWorld,q.matrix);}
    for(i=0;i<this.C.length;i++){var c=this.C[i];V.copy(c.d.a).applyMatrix4(c.q.matrixWorld);c.ax=V.x;c.ay=V.y;c.az=V.z;V.copy(c.d.b).applyMatrix4(c.q.matrixWorld);c.bx=V.x;c.by=V.y;c.bz=V.z;c.r=c.d.r*sc;}
    for(i=0;i<this.S.length;i++){
      s=this.S[i];q=s.q;s.raw.copy(q.quaternion);q.updateMatrix();q.matrixWorld.multiplyMatrices(q.parent.matrixWorld,q.matrix);e=q.matrixWorld.elements;
      var hx=e[12],hy=e[13],hz=e[14];V.copy(s.d.t).applyMatrix4(q.matrixWorld);var tx=V.x,ty=V.y,tz=V.z,ax=tx-hx,ay=ty-hy,az=tz-hz,L=Math.sqrt(ax*ax+ay*ay+az*az)||1e-6;
      var jump=Math.abs(tx-s.tx)+Math.abs(ty-s.ty)+Math.abs(tz-s.tz);
      if(fresh||jump>2.5){s.x=tx;s.y=ty;s.z=tz;s.vx=s.vy=s.vz=0;}
      else if(dt>0){
        var W=s.d.w,z2=2*s.d.z*W,ux=(tx-s.tx)/dt,uy=(ty-s.ty)/dt,uz=(tz-s.tz)/dt;
        s.vx+=this.gx*s.d.g;s.vy+=this.gy*s.d.g;s.vz+=this.gz*s.d.g;
        /* 옷은 공기를 밀고 나감: 바람과 제 빠르기의 차이만큼 밀리고, 셀수록 마디를 따라 물결이 내려가며 펄럭임 */
        var fx=0,fy=0,fz=0,lim=s.d.m;
        if(s.d.c){var gx=r0*s.d.ox-r2*s.d.oz,gz=r2*s.d.ox+r0*s.d.oz,wi=this.wx*gx+this.wz*gz,wk=wi<0?-wi*.85:0,rx=this.wx+gx*wk-ux*.85,ry=-uy*.5,rz=this.wz+gz*wk-uz*.85,sp=Math.sqrt(rx*rx+rz*rz),q1=Math.min(1,sp/6),om=(5.2+Math.min(9,sp*1.5))/(.7+.3*s.d.hv),pa=(s.pa=(s.pa==null?this.sd:s.pa)+om*dt)+s.d.ph,b=(.28+.5*q1)*Math.sin(pa),k1=s.d.kd*Math.max(.8,Math.min(2.6,L/.34))*Math.min(1,9/(sp+.01));   /* 긴 자락도 짧은 자락과 같은 각도로 */
          
          fx=k1*(rx*(1+b)-rz*.34*Math.sin(pa*.73+1));fz=k1*(rz*(1+b)+rx*.34*Math.sin(pa*.73+1));fy=k1*(ry+sp*.22*q1*(1+Math.sin(pa+.9)));lim*=1+(s.d.hv<.65&&!/^cape/.test(s.d.n)?.3:.75)*q1;}   /* 몸 쪽으로 미는 바람은 몸이 막아 줌 */
        s.lm+=((lim||s.d.m)-s.lm)*Math.min(1,dt*5);
        for(k=1;k<=n;k++){var f=k/n-1;                                    /* 돌아갈 자리도 한 장 사이에서 고르게 옮겨 가며 셈 */
          s.vx+=(W*W*(tx+ux*dt*f-s.x)+z2*(ux*.6-s.vx)+fx)*h;s.vy+=(W*W*(ty+uy*dt*f-s.y)+z2*(uy*.6-s.vy)+fy)*h;s.vz+=(W*W*(tz+uz*dt*f-s.z)+z2*(uz*.6-s.vz)+fz)*h;
          s.x+=s.vx*h;s.y+=s.vy*h;s.z+=s.vz*h;}
      }
      s.tx=tx;s.ty=ty;s.tz=tz;ax/=L;ay/=L;az/=L;
      var dx=s.x-hx,dy=s.y-hy,dz=s.z-hz,l=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-6;dx/=l;dy/=l;dz/=l;
      /* 꺾이는 각도는 부드럽게 한도에 다가감 */
      var cx=ay*dz-az*dy,cy=az*dx-ax*dz,cz=ax*dy-ay*dx,sn=Math.sqrt(cx*cx+cy*cy+cz*cz),cs=ax*dx+ay*dy+az*dz,an=Math.atan2(sn,cs);
      if(sn<1e-5){cx=1;cy=cz=0;sn=1;an=0;}
      an=s.lm*Math.tanh(an/s.lm);cx/=sn;cy/=sn;cz/=sn;
      var ca=Math.cos(an),sa=Math.sin(an);dx=ax*ca+(cy*az-cz*ay)*sa;dy=ay*ca+(cz*ax-cx*az)*sa;dz=az*ca+(cx*ay-cy*ax)*sa;
      if(s.d.c){
        /* 자락은 몸 안쪽으로 못 들어가고, 옆으로 쏠리면 그만큼 살짝 떠서 다리를 넘어감. 무릎이 나오면 밖으로 밀림 */
        var bx=r0*s.d.ox-r2*s.d.oz,bz=r2*s.d.ox+r0*s.d.oz,mx=(dx-ax)*L,mz=(dz-az)*L,io=mx*bx+mz*bz,la=Math.abs(mx*bz-mz*bx),up=.3*la-io,X=hx+dx*L,Y=hy+dy*L,Z=hz+dz*L;
        if(up>0){X+=bx*up;Z+=bz*up;}
        for(k=0;k<2;k++)for(j=0;j<this.C.length;j++){var gp=s.d.gap[j];if(!gp)continue;for(var kk=0;kk<2;kk++){var fr=kk?1:.55,dd=capD(this.C[j],hx+(X-hx)*fr,hy+(Y-hy)*fr,hz+(Z-hz)*fr,O),nd=gp[kk]*sc-dd;if(nd<=.002)continue;if(this.p.kn){nd=Math.min(gp[kk]*sc,capD(this.C[j],hx+(tx-hx)*fr,hy+(ty-hy)*fr,hz+(tz-hz)*fr,O))-dd;if(nd<=.002)continue;}nd=Math.min(nd,.25*sc)/fr;X+=bx*nd;Z+=bz*nd;}}
        l=Math.sqrt((X-hx)*(X-hx)+(Y-hy)*(Y-hy)+(Z-hz)*(Z-hz))||1e-6;dx=(X-hx)/l;dy=(Y-hy)/l;dz=(Z-hz)/l;}
      /* 몸에 닿으면 바깥으로. 구운 자세가 이미 가까우면 그 자세만큼까지만 */
      for(j=0;j<this.C.length;j++){var C=this.C[j],px=hx+dx*L,py=hy+dy*L,pz=hz+dz*L,d=capD(C,px,py,pz,O);if(d>=C.r||d<1e-5)continue;var ox=O.x,oy=O.y,oz=O.z,d0=Math.min(C.r,capD(C,tx,ty,tz,O));if(d>=d0)continue;
        k=(d0-d)/d;px+=ox*k-hx;py+=oy*k-hy;pz+=oz*k-hz;l=Math.sqrt(px*px+py*py+pz*pz)||1e-6;dx=px/l;dy=py/l;dz=pz/l;}
      s.x=hx+dx*L;s.y=hy+dy*L;s.z=hz+dz*L;var vr=s.vx*dx+s.vy*dy+s.vz*dz;s.vx-=vr*dx*.5;s.vy-=vr*dy*.5;s.vz-=vr*dz*.5;
      cx=ay*dz-az*dy;cy=az*dx-ax*dz;cz=ax*dy-ay*dx;sn=Math.sqrt(cx*cx+cy*cy+cz*cz);an=sn<1e-5?0:Math.atan2(sn,ax*dx+ay*dy+az*dz);
      e=q.parent.matrixWorld.elements;Ax.set(e[0]*cx+e[1]*cy+e[2]*cz,e[4]*cx+e[5]*cy+e[6]*cz,e[8]*cx+e[9]*cy+e[10]*cz);if(an)Ax.normalize().multiplyScalar(an);else Ax.set(0,0,0);
      /* 한 번에 꺾이는 빠르기의 상한 */
      if(s.d.c&&!fresh){var qx=Ax.x-s.rx,qy=Ax.y-s.ry,qz=Ax.z-s.rz,ql=Math.sqrt(qx*qx+qy*qy+qz*qz),qm=(s.d.scf?150:300)*D2R*dt;if(ql>qm){ql=qm/ql;Ax.set(s.rx+qx*ql,s.ry+qy*ql,s.rz+qz*ql);}}
      s.rx=Ax.x;s.ry=Ax.y;s.rz=Ax.z;an=Ax.length();if(an<1e-5)continue;Ax.divideScalar(an);an*=this.w*(s.d.c?this.cw:1);
      q.quaternion.premultiply(Qx.setFromAxisAngle(Ax,an));q.updateMatrix();q.matrixWorld.multiplyMatrices(q.parent.matrixWorld,q.matrix);
    }
    this.gx=this.gy=this.gz=0;
  };
  /* 얼굴 그늘 다듬기(모델을 받을 때 한 번, 그릴 때 드는 셈은 없음): 머리에 붙은 면의 법선만 고름.
     같은 자리의 쪼개진 점을 합치고, 이웃끼리 고르게 하고(모서리는 그대로), 털 얼굴은 둥근 타원의 법선을 섞어 각진 얼룩을 없앰 */
  function face(root,o){
    o=o||{};var it=o.it==null?4:o.it,mix=o.mix==null?.4:o.mix;
    root.traverse(function(q){
      if(!q.isSkinnedMesh)return;var nm=(q.material&&q.material.name)||"";if(/eye|glow|lid|lash|nose|pal|inner|tongue|tooth/i.test(nm))return;
      var hi=-1;q.skeleton.bones.forEach(function(b,i){if(/^head$/i.test(b.name))hi=i;});if(hi<0)return;
      var g=q.geometry,p=g.attributes.position,N=g.attributes.normal,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,ix=g.index,n=p.count,hw=new Float32Array(n),i,j,k,cnt=0;if(!N||!ix||g.userData.fs)return;g.userData.fs=1;
      for(i=0;i<n;i++){for(k=0;k<4;k++)if(si.getComponent(i,k)===hi)hw[i]+=sw.getComponent(i,k);if(hw[i]>.3)cnt++;}
      if(cnt<60)return;
      var P=new Float32Array(n*3),A=new Float32Array(n*3),mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];
      for(i=0;i<n;i++){P[i*3]=p.getX(i);P[i*3+1]=p.getY(i);P[i*3+2]=p.getZ(i);A[i*3]=N.getX(i);A[i*3+1]=N.getY(i);A[i*3+2]=N.getZ(i);if(hw[i]>.8)for(k=0;k<3;k++){mn[k]=Math.min(mn[k],P[i*3+k]);mx[k]=Math.max(mx[k],P[i*3+k]);}}
      var sz=Math.max(mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2])||1,q4=sz*2e-4,mp=new Map(),id=new Int32Array(n).fill(-1),nb=[],i3,j3,d;
      /* 자리마다 번호, 같은 자리라도 45도 넘게 꺾인 면은 따로 */
      for(i=0;i<n;i++){if(hw[i]<=.3)continue;i3=i*3;var key=Math.round(P[i3]/q4)+","+Math.round(P[i3+1]/q4)+","+Math.round(P[i3+2]/q4),L=mp.get(key);if(!L)mp.set(key,L=[]);
        for(j=0;j<L.length;j++){var G=nb[L[j]],l=Math.hypot(G.x,G.y,G.z)||1;if((G.x*A[i3]+G.y*A[i3+1]+G.z*A[i3+2])/l>.7)break;}
        if(j===L.length){L.push(nb.length);nb.push({x:0,y:0,z:0,e:new Set()});}
        G=nb[L[j]];G.x+=A[i3];G.y+=A[i3+1];G.z+=A[i3+2];id[i]=L[j];}
      for(i=0;i<ix.count;i+=3){var t=[id[ix.getX(i)],id[ix.getX(i+1)],id[ix.getX(i+2)]];if(t[0]<0||t[1]<0||t[2]<0)continue;for(j=0;j<3;j++)for(k=0;k<3;k++)if(t[j]!==t[k])nb[t[j]].e.add(t[k]);}
      nb.forEach(function(G){d=Math.hypot(G.x,G.y,G.z)||1;G.x/=d;G.y/=d;G.z/=d;G.e=Array.from(G.e);});
      for(k=0;k<it;k++){var R=nb.map(function(G){var x=G.x*1.5,y=G.y*1.5,z=G.z*1.5;for(var a=0;a<G.e.length;a++){var E=nb[G.e[a]],c=G.x*E.x+G.y*E.y+G.z*E.z;if(c>.6){c=(c-.6)*2.5;x+=E.x*c;y+=E.y*c;z+=E.z*c;}}c=Math.hypot(x,y,z)||1;return [x/c,y/c,z/c];});nb.forEach(function(G,a){G.x=R[a][0];G.y=R[a][1];G.z=R[a][2];});}
      var fur=/fur/i.test(nm),O=new Int16Array(n*4),cx=(mn[0]+mx[0])/2,cy=(mn[1]+mx[1])/2,cz=(mn[2]+mx[2])/2;
      for(i=0;i<n;i++){i3=i*3;var x=A[i3],y=A[i3+1],z=A[i3+2];
        if(id[i]>=0){var B=nb[id[i]],w=Math.min(1,(hw[i]-.3)/.4);x+=(B.x-x)*w;y+=(B.y-y)*w;z+=(B.z-z)*w;
          if(fur&&mix){var ex=(P[i3]-cx)/Math.pow(mx[0]-mn[0],2),ey=(P[i3+1]-cy)/Math.pow(mx[1]-mn[1],2),ez=(P[i3+2]-cz)/Math.pow(mx[2]-mn[2],2);d=Math.hypot(ex,ey,ez)||1;w*=mix*Math.max(0,Math.min(1,(x*ex+y*ey+z*ez)/d*2));x+=(ex/d-x)*w;y+=(ey/d-y)*w;z+=(ez/d-z)*w;}}
        d=Math.hypot(x,y,z)||1;O[i*4]=x/d*32767;O[i*4+1]=y/d*32767;O[i*4+2]=z/d*32767;}
      g.setAttribute("normal",new T.InterleavedBufferAttribute(new T.InterleavedBuffer(O,4),3,0,true));
    });
  }
  return {wind:wind,gale:function(k){GALE=k;},face:face,prep:prep,rig:function(p,b){return p?new Rig(p,b):null;},kind:kind};
};
})();
