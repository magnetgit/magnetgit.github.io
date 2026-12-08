/* 요트 다이스 3D 물리: cannon-es 로 컵 안 흔들기와 쏟기를 계산합니다(눈 결정은 하지 않음).
   좌표: 펠트 윗면이 y=0, 판 가운데가 (0,0), 주사위 한 변 = 1. 컵 자세 = 바닥 가운데 위치 + z축 기울기 a + x축 기울기 b.
   던질 때는 끝까지 미리 계산해 한 장면씩 기록하고, 화면은 그 기록을 그대로 틀어 줍니다.
   멈춘 주사위의 윗면은 그리는 쪽에서 정해진 눈으로 바꿔 그립니다(주사위 그림을 돌려 붙이는 방식). */
(function(){
"use strict";
var K={
  DS:1, TW:12.4, TD:8.2, G:-42, DT:1/60,
  CUPR:1.9, CUPT:.14, CUPH:2.7,
  CUP:{x:3.95,z:-1.45}
};
K.CUPRO=K.CUPR+K.CUPT;
K.REST={x:K.CUP.x,y:0,z:K.CUP.z,a:0,b:0};                          /* 판 위에 세워 둔 컵 */
K.LIE={x:K.CUP.x+K.CUPH/2,y:K.CUPRO,z:K.CUP.z,a:Math.PI/2,b:0};     /* 쏟고 나서 옆으로 누운 컵(입구가 왼쪽) */
K.SHK={x:K.CUP.x-.3,y:1.3,z:K.CUP.z+.2,a:0,b:0};                    /* 들고 흔드는 자리 */
/* 컵 안 주사위 자리(컵 기준): 아래 3개, 위 2개 */
K.SLOT=[[1.0,.52,0,0],[0,.52,1.0,1.571],[-1.0,.52,0,3.142],[0,.52,-1.0,4.712],[0,1.56,0,.6]];
/* 흔들 때 컵 움직임(시간 t 초): 0초에 SHK 와 같음 */
K.shakePose=function(t){
  var w=2*Math.PI;
  var j=Math.abs(Math.sin(w*2.6*t));return {x:K.SHK.x+.38*Math.sin(w*3.3*t),y:K.SHK.y+.32*j*j,z:K.SHK.z+.26*Math.sin(w*2.2*t+.4)-.26*Math.sin(.4),a:.16*Math.sin(w*3.3*t),b:.13*Math.sin(w*2.2*t)};
};
function lerp(a,b,u){return a+(b-a)*u;}
function ease(u){return u*u*(3-2*u);}
K.lerpPose=function(p,q,u){return {x:lerp(p.x,q.x,u),y:lerp(p.y,q.y,u),z:lerp(p.z,q.z,u),a:lerp(p.a,q.a,u),b:lerp(p.b,q.b,u)};};
/* 던지기: 시작 자세 p0 에서 τ 초 뒤 컵 자세. j = 이번 던지기의 흔들림 값 */
K.throwPose=function(p0,tau,j){
  var A=.3,H=.36,B=.8;
  var tip={x:p0.x-.55,y:2.7,z:p0.z+j.z,a:1.76,b:0};
  if(tau<=A) return K.lerpPose(p0,tip,ease(tau/A));
  if(tau<=A+H) return tip;
  if(tau<=A+H+B){var u=ease((tau-A-H)/B);return K.lerpPose(tip,K.LIE,u);}
  return K.LIE;
};
K.PUSH_AT=.22;
K.PUSH_END=.3+.36;
K.THROW_CUP_MS=(.3+.36+.8)*1000;

function make(C){
  var cupQ=new C.Quaternion(),qa=new C.Quaternion(),qb=new C.Quaternion(),Z=new C.Vec3(0,0,1),X=new C.Vec3(1,0,0);
  function poseQ(p,out){qa.setFromAxisAngle(Z,p.a);qb.setFromAxisAngle(X,p.b);qa.mult(qb,out);return out;}
  K.poseQ=poseQ;
  function World(){
    var w=new C.World({gravity:new C.Vec3(0,K.G,0)});
    w.allowSleep=false;w.solver.iterations=8;
    var mDie=new C.Material("die"),mFelt=new C.Material("felt"),mCup=new C.Material("cup"),mWall=new C.Material("wall");
    w.addContactMaterial(new C.ContactMaterial(mDie,mDie,{friction:.25,restitution:.35}));
    w.addContactMaterial(new C.ContactMaterial(mDie,mFelt,{friction:.42,restitution:.32}));
    w.addContactMaterial(new C.ContactMaterial(mDie,mCup,{friction:.18,restitution:.3}));
    w.addContactMaterial(new C.ContactMaterial(mDie,mWall,{friction:.2,restitution:.5}));
    var floor=new C.Body({mass:0,material:mFelt});floor.addShape(new C.Plane());floor.quaternion.setFromAxisAngle(X,-Math.PI/2);w.addBody(floor);
    var hw=K.TW/2,hd=K.TD/2;
    [[hw+.5,0,.5,hd+1],[-hw-.5,0,.5,hd+1],[0,hd+.5,hw+1,.5],[0,-hd-.5,hw+1,.5]].forEach(function(r){
      var b=new C.Body({mass:0,material:mWall});b.addShape(new C.Box(new C.Vec3(r[2],4,r[3])));b.position.set(r[0],4,r[1]);w.addBody(b);
    });
    /* 컵: 바닥 원판 + 둘레 판 16장. 뚜껑(흔들 때 손바닥)은 따로 */
    var cup=new C.Body({mass:0,type:C.Body.KINEMATIC,material:mCup}),N=16,R=K.CUPR+K.CUPT/2,half=(K.CUPRO)*Math.tan(Math.PI/N)+.03;
    cup.addShape(new C.Cylinder(K.CUPRO,K.CUPRO,.14,16),new C.Vec3(0,.07,0));
    for(var i=0;i<N;i++){
      var f=i/N*Math.PI*2,q=new C.Quaternion();q.setFromAxisAngle(new C.Vec3(0,1,0),-f);
      cup.addShape(new C.Box(new C.Vec3(K.CUPT/2,K.CUPH/2,half)),new C.Vec3(R*Math.cos(f),K.CUPH/2,R*Math.sin(f)),q);
    }
    w.addBody(cup);
    var lid=new C.Body({mass:0,type:C.Body.KINEMATIC,material:mCup});lid.addShape(new C.Cylinder(K.CUPRO,K.CUPRO,.2,16),new C.Vec3(0,K.CUPH+.1,0));
    var lidOn=false;
    var dice=[];   /* {i:주사위 번호, b:Body} */
    var self={w:w,cup:cup,dice:dice,pose:K.REST,t:0};
    function setPose(body,p,dt){
      var tq=poseQ(p,new C.Quaternion());
      if(dt){
        body.velocity.set((p.x-body.position.x)/dt,(p.y-body.position.y)/dt,(p.z-body.position.z)/dt);
        var cinv=body.quaternion.conjugate(),d=tq.mult(cinv);if(d.w<0){d.x=-d.x;d.y=-d.y;d.z=-d.z;d.w=-d.w;}
        var s=Math.sqrt(1-Math.min(1,d.w*d.w)),ang=2*Math.acos(Math.min(1,d.w));
        if(s>1e-6)body.angularVelocity.set(d.x/s*ang/dt,d.y/s*ang/dt,d.z/s*ang/dt);else body.angularVelocity.set(0,0,0);
      }else{body.velocity.set(0,0,0);body.angularVelocity.set(0,0,0);}
      body.position.set(p.x,p.y,p.z);body.quaternion.copy(tq);
    }
    self.cupTo=function(p,dt){self.pose=p;setPose(cup,p,dt);setPose(lid,p,dt);};
    self.lid=function(on){if(on&&!lidOn)w.addBody(lid);if(!on&&lidOn)w.removeBody(lid);lidOn=on;};
    self.clear=function(){dice.forEach(function(d){w.removeBody(d.b);});dice.length=0;};
    self.add=function(i,pos,q,vel){
      var b=new C.Body({mass:1,material:mDie,linearDamping:.08,angularDamping:.12});b.addShape(new C.Box(new C.Vec3(.5,.5,.5)));
      b.position.set(pos[0],pos[1],pos[2]);if(q)b.quaternion.set(q[0],q[1],q[2],q[3]);if(vel)b.velocity.set(vel[0],vel[1],vel[2]);
      w.addBody(b);dice.push({i:i,b:b});return b;
    };
    /* 컵 안 자리 → 세상 좌표 */
    self.cupPoint=function(p,l){var q=poseQ(p,new C.Quaternion()),v=q.vmult(new C.Vec3(l[0],l[1],l[2]));return [v.x+p.x,v.y+p.y,v.z+p.z];};
    self.inCup=function(p,v){var q=poseQ(p,new C.Quaternion()),l=q.conjugate().vmult(new C.Vec3(v[0]-p.x,v[1]-p.y,v[2]-p.z));return Math.hypot(l.x,l.z)<K.CUPRO+.15&&l.y>-.3&&l.y<K.CUPH+.3;};
    /* 컵에 주사위 넣고 흔들기 시작(자리 순서대로) */
    self.fill=function(list){   /* list: [{i, q:[x,y,z,w]}] */
      self.clear();self.t=0;self.cupTo(K.SHK);self.lid(true);
      list.forEach(function(d,k){var p=self.cupPoint(K.SHK,K.SLOT[k]);self.add(d.i,p,d.q);});
    };
    var hits=0;
    w.addEventListener("postStep",function(){});
    self.shakeStep=function(dt){
      self.t+=dt;self.kick=(self.kick||0)+dt;if(self.kick>.16){self.kick=0;dice.forEach(function(d){var b=d.b;if(b.position.y-self.pose.y<1.1&&Math.random()<.7){b.velocity.y+=3+Math.random()*3;b.angularVelocity.set((Math.random()-.5)*26,(Math.random()-.5)*26,(Math.random()-.5)*26);}});}
      self.cupTo(K.shakePose(self.t),dt);w.step(dt);self.cupTo(K.shakePose(self.t),0);
      /* 덜그럭 소리용: 컵 벽에 세게 닿은 수 */
      var n=0;for(var k=0;k<w.contacts.length;k++){var c=w.contacts[k];if((c.bi===cup||c.bj===cup)){var o=c.bi===cup?c.bj:c.bi;if(o.velocity.length()>2.2)n++;}}
      return n;
    };
    self.snap=function(){return {t:self.t,pose:self.pose,d:dice.map(function(d){var b=d.b;return {i:d.i,p:[b.position.x,b.position.y,b.position.z],q:[b.quaternion.x,b.quaternion.y,b.quaternion.z,b.quaternion.w],v:[b.velocity.x,b.velocity.y,b.velocity.z],av:[b.angularVelocity.x,b.angularVelocity.y,b.angularVelocity.z]};})};};
    self.restore=function(s){
      self.clear();self.t=s.t;self.cupTo(s.pose);self.lid(true);
      s.d.forEach(function(d){var b=self.add(d.i,d.p,d.q,d.v);b.angularVelocity.set(d.av[0],d.av[1],d.av[2]);});
    };
    /* 던지기를 끝까지 계산해 기록. 실패(겹침·기울어 멈춤·컵에 남음)면 다시. 돌려주는 것:
       {n, F: 장면 수, D: Float32Array(F*n*7), P: Float32Array(F*5) 컵 자세, ok, hit:[장면 번호…](바닥에 닿는 소리)} */
    self.record=function(tries){
      var s0=self.snap(),best=null;
      for(var tr=0;tr<(tries||6);tr++){
        self.restore(s0);
        var j={z:(Math.random()-.5)*.9,push:5.4+Math.random()*3.2,side:(Math.random()-.5)*3.2},p0=s0.pose;
        var dt=K.DT,F=[],P=[],hit=[],calm=0,tau=0,pushed=false,n=dice.length,maxF=420,f,k,b;
        self.lid(false);
        for(f=0;f<maxF;f++){
          var p=K.throwPose(p0,tau+dt,j);
          if(tau>K.PUSH_AT&&tau<K.PUSH_END){var ax=-Math.sin(self.pose.a),ay=Math.cos(self.pose.a);dice.forEach(function(d){var b=d.b;if(!self.inCup(self.pose,[b.position.x,b.position.y,b.position.z]))return;
            var vs=b.velocity.x*ax+b.velocity.y*ay,want=j.push;if(vs<want){b.velocity.x+=ax*(want-vs);b.velocity.y+=ay*(want-vs);}
            if(!d.kick){d.kick=1;b.velocity.z+=j.side+(Math.random()-.5)*1.4;b.angularVelocity.set((Math.random()-.5)*20,(Math.random()-.5)*20,(Math.random()-.5)*20);}});}
          self.cupTo(p,dt);w.step(dt);self.cupTo(p,0);tau+=dt;
          for(k=0;k<n;k++){b=dice[k].b;F.push(b.position.x,b.position.y,b.position.z,b.quaternion.x,b.quaternion.y,b.quaternion.z,b.quaternion.w);}
          P.push(p.x,p.y,p.z,p.a,p.b);
          for(k=0;k<w.contacts.length;k++){var c=w.contacts[k];var o=c.bi===floor?c.bj:c.bj===floor?c.bi:null;if(o&&o.velocity.y<-4){hit.push(f);break;}}
          var still=dice.every(function(d){return d.b.velocity.length()<.07&&d.b.angularVelocity.length()<.12;});
          calm=still?calm+1:0;
          if(tau*1000>K.THROW_CUP_MS+150&&calm>=12)break;
        }
        var ok=dice.every(function(d){
          var b=d.b,up=b.quaternion.conjugate().vmult(new C.Vec3(0,1,0));
          var flat=Math.max(Math.abs(up.x),Math.abs(up.y),Math.abs(up.z))>.985;
          return flat&&b.position.y<.62&&Math.abs(b.position.x)<K.TW/2-.45&&Math.abs(b.position.z)<K.TD/2-.45&&!self.inCup(K.LIE,[b.position.x,b.position.y,b.position.z]);
        });
        var rec={n:n,idx:dice.map(function(d){return d.i;}),F:F.length/(7*Math.max(1,n)),D:new Float32Array(F),P:new Float32Array(P),ok:ok,hit:hit};
        best=rec;if(ok)break;
      }
      return best;
    };
    /* 시작 자리 없이(구경하는 판에서 흔드는 걸 못 봤을 때) 컵에 넣고 잠깐 흔든 뒤 던지기 */
    self.quick=function(list,shakeSec){
      self.fill(list);var t=0;while(t<(shakeSec||.5)){self.shakeStep(K.DT);t+=K.DT;}
      return self.record(6);
    };
    return self;
  }
  return {World:World};
}
/* 놓인 주사위의 윗면 번호(몸 기준 축 0..5 = +x -x +y -y +z -z) */
K.upAxis=function(q){   /* q = [x,y,z,w] : 몸→세상. 세상 위(0,1,0)를 몸 기준으로 돌려 봄 */
  var px=-q[0],py=-q[1],pz=-q[2],pw=q[3];
  /* t = 2 p×v, v' = v + w t + p×t   (v=(0,1,0)) */
  var tx=2*(-pz),ty=0,tz=2*(px);
  var ux=0+pw*tx+(py*tz-pz*ty),uy=1+pw*ty+(pz*tx-px*tz),uz=0+pw*tz+(px*ty-py*tx);
  var a=[ux,-ux,uy,-uy,uz,-uz],m=0;for(var k=1;k<6;k++)if(a[k]>a[m])m=k;return m;
};
K.make=make;
window.YPHYS=K;
})();
