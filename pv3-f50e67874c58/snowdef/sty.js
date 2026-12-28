/* 눈고개 수비대 · 새 유닛마다 다른 공격의 모습(보이기만). engine.js 의 E({e:"sty"|"leap"}) 를 받아 그림. view.js 가 씀.
   작은 물건(도토리·깃털·기러기·짐·화살·가시·눈덩이…)은 종류마다 한 번에 그리고, 한 번 만든 것을 돌려 씀. 번쩍임 없음 */
(function(){
"use strict";
window.SDSTY=function(T,h){
  var sc=h.scene,LOW=h.low,FX=h.fx,V3=T.Vector3,IT=[],UP=[],G={},Mx=new T.Matrix4(),P=new V3(),Q=new T.Quaternion(),S=new V3(),D=new V3(),Z=new V3(0,0,1),Eu=new T.Euler(0,0,0,"YXZ"),W=["#fff3dc","#e39a4a"],EM=["#ffd089","#c8541f"];
  function R(){return Math.random();}function rn(a){return (R()-.5)*2*a;}
  /* 여러 조각을 색 입혀 하나로 */
  function mg(L){var p=[],n=[],c=[],col=new T.Color();L.forEach(function(q){var g=q[0].index?q[0].toNonIndexed():q[0];if(q[2])g.applyMatrix4(q[2]);if(q[3])g.computeVertexNormals();col.set(q[1]);var a=g.attributes.position.array,b=g.attributes.normal.array;for(var i=0;i<a.length;i++){p.push(a[i]);n.push(b[i]);}for(i=0;i<a.length/3;i++)c.push(col.r,col.g,col.b);});
    var o=new T.BufferGeometry();o.setAttribute("position",new T.Float32BufferAttribute(p,3));o.setAttribute("normal",new T.Float32BufferAttribute(n,3));o.setAttribute("color",new T.Float32BufferAttribute(c,3));return o;}
  function M(x,y,z,rx,ry,rz,sx,sy,sz){return new T.Matrix4().compose(new V3(x||0,y||0,z||0),new T.Quaternion().setFromEuler(new T.Euler(rx||0,ry||0,rz||0)),new V3(sx||1,sy||sx||1,sz||sx||1));}
  function sph(r,a,b){return new T.SphereGeometry(r,a||10,b||8);}function cyl(a,b,l,n){return new T.CylinderGeometry(a,b,l,n||8);}function cone(r,l,n){return new T.ConeGeometry(r,l,n||6);}
  /* 앞은 +z */
  var GEO={
    seed:function(){return mg([[sph(.1,8,6),"#b9793a",M(0,0,.02,0,0,0,1,1,1.35)],[sph(.112,8,4),"#6a4223",M(0,0,-.05,0,0,0,1,1,.8)],[cyl(.012,.018,.08,5),"#4a2f1a",M(0,0,-.16,Math.PI/2)]]);},
    talon:function(){var L=[];[-.32,0,.32].forEach(function(x){L.push([new T.TorusGeometry(.42,.05,6,10,2),"#aeb8c6",M(x,0,0,0,Math.PI/2,0)],[cone(.05,.24,6),"#f3f7ff",M(x,.42*Math.sin(2)-.1,.42*.42+.02,.9)]);});L.push([cyl(.07,.07,.9,8),"#5b4030",M(0,0,-.42,0,0,Math.PI/2)]);return mg(L);},
    pouch:function(){return mg([[sph(.16,10,8),"#e8853a",M(0,0,0,0,0,0,1,1.1,1)],[cyl(.05,.09,.1,8),"#7a4a24",M(0,.19,0)],[new T.TorusGeometry(.06,.018,5,10),"#ffd27a",M(0,.17,0,Math.PI/2)]]);},
    ember:function(){return mg([[new T.IcosahedronGeometry(.13,1),"#ffb45a"],[new T.IcosahedronGeometry(.09,0),"#ffe9bd",M(0,.05,.04)]]);},
    lamp:function(){return mg([[cyl(.16,.13,.26,8),"#ffd68a"],[cone(.2,.13,8),"#7a4a24",M(0,.19,0)],[cyl(.15,.11,.05,8),"#7a4a24",M(0,-.15,0)],[new T.TorusGeometry(.06,.014,5,10),"#caa24a",M(0,.29,0)],[cone(.035,.16,5),"#d8553a",M(0,-.26,0,Math.PI)]]);},
    goose:function(){var w=function(k){return [new T.BufferGeometry().setAttribute("position",new T.Float32BufferAttribute([0,.05,.2, k*.95,.34,-.04, 0,.05,-.2,  0,.05,-.2, k*.95,.34,-.04, 0,.05,.2,  k*.55,.21,.13, k*.95,.34,-.04, k*.5,.2,-.14],3)).setAttribute("normal",new T.Float32BufferAttribute(new Array(27).fill(0).map(function(_,i){return i%3===1?1:0;}),3)),"#cfd6e2"];};
      return mg([[sph(.17,10,8),"#f2efe8",M(0,0,0,0,0,0,.85,.8,1.7)],[cyl(.045,.07,.34,7),"#4c5566",M(0,.09,.38,1.15)],[sph(.075,8,6),"#39414f",M(0,.17,.55)],[cone(.035,.13,6),"#f09a3a",M(0,.16,.66,Math.PI/2)],[cone(.1,.22,6),"#dfe4ec",M(0,.02,-.34,-Math.PI/2)],w(1),w(-1)]);},
    parcel:function(){return mg([[new T.BoxGeometry(.34,.26,.3),"#c98a4a"],[new T.BoxGeometry(.36,.28,.07),"#e2503a"],[new T.BoxGeometry(.07,.28,.32),"#e2503a"],[new T.TorusGeometry(.06,.022,5,10),"#ffd27a",M(.05,.17,0,0,.5,.5)],[new T.TorusGeometry(.06,.022,5,10),"#ffd27a",M(-.05,.17,0,0,-.5,-.5)]]);},
    plume:function(){var L=[[cyl(.012,.02,1,5),"#fff0d0",M(0,0,0,Math.PI/2)]];for(var i=0;i<7;i++){var f=i/6,w=.17*Math.sin((f*.86+.14)*Math.PI)+.03;[-1,1].forEach(function(k){L.push([new T.BoxGeometry(w,.012,.15),i%2?"#f0913a":"#ffc06a",M(k*w*.5,0,-.36+f*.8,0,k*.45,k*.25)]);});}return mg(L);},
    missile:function(){return mg([[cyl(.1,.1,.62,8),"#e9e2d8",M(0,0,0,Math.PI/2)],[cone(.1,.26,8),"#e8782f",M(0,0,.44,Math.PI/2)],[cyl(.105,.105,.07,8),"#e8782f",M(0,0,.16,Math.PI/2)],[cyl(.07,.1,.1,8),"#4a4650",M(0,0,-.36,Math.PI/2)],[new T.BoxGeometry(.36,.02,.2),"#5a5560",M(0,0,-.26)],[new T.BoxGeometry(.02,.36,.2),"#5a5560",M(0,0,-.26)]]);},
    arrow:function(){return mg([[cyl(.018,.018,.8,5),"#b98a54",M(0,0,0,Math.PI/2)],[cone(.045,.16,4),"#eef4ff",M(0,0,.46,Math.PI/2)],[new T.BoxGeometry(.13,.01,.17),"#ff9a4a",M(0,0,-.34)],[new T.BoxGeometry(.01,.13,.17),"#ff9a4a",M(0,0,-.34)]]);},
    spike:function(){return mg([[cone(.055,.62,6),"#fff0d8",M(0,0,.12,Math.PI/2)],[cyl(.055,.045,.22,6),"#5a3a28",M(0,0,-.28,Math.PI/2)]]);},
    chunk:function(){return mg([[new T.IcosahedronGeometry(.42,1),"#f7fbff"],[new T.IcosahedronGeometry(.3,1),"#dfeaff",M(.22,-.1,.12)]]);},
    mound:function(){return mg([[sph(1,14,7),"#f4f9ff",M(0,0,0,0,0,0,1,.36,.8)],[sph(.6,12,6),"#e4eeff",M(.62,0,.3,0,0,0,1,.4,.9)],[sph(.5,12,6),"#eef5ff",M(-.6,0,-.25,0,0,0,1,.42,1)]]);},
    ball:function(){var L=[[sph(.72,18,14),"#6b4a30"]],n=54;for(var i=0;i<n;i++){var y=1-2*(i+.5)/n,r=Math.sqrt(1-y*y),a=i*2.39996,v=new V3(Math.cos(a)*r,y,Math.sin(a)*r),g=new T.ConeGeometry(.2,.12,5,1),q=new T.Quaternion().setFromUnitVectors(new V3(0,1,0),v);L.push([g,i%3?"#c98f4c":"#e6b56a",new T.Matrix4().compose(v.multiplyScalar(.74),q,new V3(1,1,1)),1]);}return mg(L);},
    /* 전설부터(미리보기 78) */
    blade:function(){var L=[[cyl(.03,.045,.3,6),"#5b4030",M(0,0,-.62,Math.PI/2)]];for(var i=0;i<7;i++){var f=i/6,w=.26*Math.sin((f*.8+.2)*Math.PI)+.05;L.push([new T.BoxGeometry(w,.03,.2),i%2?"#5a5560":"#403c46",M(.18*f*f,0,-.45+f*1.05,0,.3*f)],[new T.BoxGeometry(.05,.045,.2),"#ff9f3a",M(.18*f*f-w*.45,0,-.45+f*1.05,0,.3*f)]);}return mg(L);},
    trunk:function(){var L=[[new T.CylinderGeometry(.92,.96,3,14),"#7a5542",M(0,0,0,0,0,Math.PI/2)]],i;for(i=0;i<9;i++)L.push([new T.BoxGeometry(2.9,.1,.16),i%2?"#65463a":"#8c6550",M(0,Math.cos(i*.7)*.93,Math.sin(i*.7)*.93,i*.7)]);[-1,1].forEach(function(k){L.push([new T.CylinderGeometry(.86,.86,.05,14),"#efcd96",M(k*1.52,0,0,0,0,Math.PI/2)],[new T.TorusGeometry(.5,.035,5,16),"#b98248",M(k*1.55,0,0,0,Math.PI/2,0)],[new T.TorusGeometry(.22,.03,5,12),"#b98248",M(k*1.55,0,0,0,Math.PI/2,0)],[new T.TorusGeometry(.98,.09,6,18),"#8d8f98",M(k*1.05,0,0,0,Math.PI/2,0)]);});L.push([sph(.3,8,5),"#f4f9ff",M(.4,.86,.2,0,0,0,1.8,.5,1)]);return mg(L);},
    mace:function(){var L=[[sph(.42,12,9),"#6d7686"],[new T.TorusGeometry(.43,.06,6,16),"#e09a3c",M(0,0,0,Math.PI/2)]],n=16,i;for(i=0;i<n;i++){var y=1-2*(i+.5)/n,r=Math.sqrt(1-y*y),a=i*2.39996,v=new V3(Math.cos(a)*r,y,Math.sin(a)*r),q=new T.Quaternion().setFromUnitVectors(new V3(0,1,0),v);L.push([cone(.1,.32,6),"#dfe6f0",new T.Matrix4().compose(v.multiplyScalar(.52),q,new V3(1,1,1))]);}return mg(L);},
    stake:function(){return mg([[cone(.17,2.1,7),"#fff0d8",M(0,1.35,0)],[cyl(.17,.2,.55,7),"#5a3a28",M(0,.28,0)],[new T.TorusGeometry(.19,.045,5,12),"#e09a3c",M(0,.56,0,Math.PI/2)]]);},
    arm:function(){var N=26,K=8,p=[],ix=[],L=[],C=[],i,j;for(i=0;i<=N;i++){var f=i/N,a=f*5.2,r=.98*(1-f*.5);C.push([Math.sin(a)*r,-.25+f*2.05+.12*Math.sin(f*9),Math.cos(a)*r,.2*Math.pow(1-f,.75)+.025]);}
      for(i=0;i<=N;i++){var c=C[i],q=C[Math.min(N,i+1)],b=C[Math.max(0,i-1)],t=new V3(q[0]-b[0],q[1]-b[1],q[2]-b[2]).normalize(),u=new V3(c[0],0,c[2]).normalize(),v=new V3().crossVectors(t,u).normalize();u.crossVectors(v,t);for(j=0;j<K;j++){var g=j/K*6.283;p.push(c[0]+(u.x*Math.cos(g)+v.x*Math.sin(g))*c[3],c[1]+(u.y*Math.cos(g)+v.y*Math.sin(g))*c[3],c[2]+(u.z*Math.cos(g)+v.z*Math.sin(g))*c[3]);}
        if(i%2===0&&i<N-2)L.push([sph(c[3]*.42,6,5),"#ffe2bd",M(c[0]-u.x*c[3]*.88,c[1]-u.y*c[3]*.88,c[2]-u.z*c[3]*.88)]);}
      for(i=0;i<N;i++)for(j=0;j<K;j++){var A=i*K+j,B=i*K+(j+1)%K;ix.push(A,B,A+K,B,B+K,A+K);}
      var o=new T.BufferGeometry();o.setAttribute("position",new T.Float32BufferAttribute(p,3));o.setIndex(ix);o.computeVertexNormals();L.push([o,"#a8503a"]);var e=C[N];L.push([cone(.09,.4,6),"#f0b25a",M(e[0],e[1]+.05,e[2],.4,0,1.1)]);return mg(L);},
    column:function(){var L=[[cyl(.52,.62,2.3,7),"#9a8f86",M(0,1.1,0)],[cyl(.66,.6,.26,7),"#b9ada2",M(0,2.3,0)],[new T.BoxGeometry(.5,.34,.5),"#d9a24a",M(0,2.58,0,0,.6)],[new T.TorusGeometry(.57,.07,6,14),"#d9a24a",M(0,1.75,0,Math.PI/2)],[sph(.62,9,4),"#f4f9ff",M(0,2.42,0,0,0,0,1,.16,1)]];for(var i=0;i<4;i++)L.push([new T.BoxGeometry(.1,1.1,.06),"#756a62",M(Math.sin(i*1.57+.4)*.55,1,Math.cos(i*1.57+.4)*.55,0,i*1.57+.4)]);return mg(L);},
    sunn:function(){var L=[[new T.IcosahedronGeometry(.82,2),"#ffc65a"]],i;for(i=0;i<10;i++){var a=i/10*6.283;L.push([cone(.16,.5,4),i%2?"#ff9a3a":"#ffe2a0",M(Math.sin(a)*1.08,Math.cos(a)*1.08,0,0,0,-a)]);}return mg(L);},
    tub:function(){var L=[[new T.CylinderGeometry(1.5,1.5,.14,24),"#5fb4bd",M(0,.1,0)],[new T.CylinderGeometry(1.05,1.05,.16,20),"#9fdedd",M(0,.105,0)]],i;for(i=0;i<13;i++){var a=i/13*6.283;L.push([new T.IcosahedronGeometry(.3,0),i%3?"#6f6b78":"#8d8894",M(Math.sin(a)*1.62,.16,Math.cos(a)*1.62,i,i*2,0,1.15,.8,1)]);if(i%3===0)L.push([sph(.2,7,4),"#f4f9ff",M(Math.sin(a)*1.62,.36,Math.cos(a)*1.62,0,0,0,1,.45,1)]);}return mg(L);},
    towel:function(){return mg([[new T.BoxGeometry(.42,.1,.28),"#ffffff"],[new T.BoxGeometry(.43,.07,.07),"#f08a5a",M(0,.03,.05)],[new T.BoxGeometry(.38,.09,.24),"#f2ece2",M(0,.09,0)]]);},
    lance:function(){return mg([[cyl(.07,.09,2.4,8),"#6a4223",M(0,0,-.5,Math.PI/2)],[cone(.26,1.1,8),"#f3f6fb",M(0,0,1.2,Math.PI/2)],[new T.TorusGeometry(.2,.06,6,14),"#ff9f3a",M(0,0,.66)],[new T.BoxGeometry(.5,.03,.5),"#ffb45a",M(0,0,-1.4)],[new T.BoxGeometry(.03,.5,.5),"#ffb45a",M(0,0,-1.4)]]);},
    eyem:function(){return mg([[cone(.3,.62,10),"#3f8a72",M(0,-.2,0,Math.PI,0,0,1,1,.3)],[sph(.3,12,8),"#58ad8c",M(0,.14,0,0,0,0,1,1,.3)],[sph(.2,12,8),"#ffb84a",M(0,.14,.06,0,0,0,1,1,.3)],[sph(.11,10,7),"#6a2f1a",M(0,.14,.12,0,0,0,1,1,.3)]]);},
    plate:function(){return mg([[new T.CylinderGeometry(.3,.36,.1,6),"#8f98a8",M(0,0,0,Math.PI/2)],[new T.CylinderGeometry(.2,.24,.12,6),"#c6cedb",M(0,0,.02,Math.PI/2)],[sph(.06,6,5),"#ff9f3a",M(0,0,.1)]]);},
    tn0:function(){return mg([[new T.BoxGeometry(.12,.34,.1),"#ffd27a",M(0,-.1,0)],[cone(.2,.26,4),"#ffd27a",M(0,.2,0,0,.785)]]);},
    tn1:function(){var L=[];[-.13,.13].forEach(function(x){L.push([new T.BoxGeometry(.1,.3,.1),"#ff9a4a",M(x,.09,0,0,0,.7)],[new T.BoxGeometry(.1,.3,.1),"#ff9a4a",M(x,-.09,0,0,0,-.7)]);});return mg(L);},
    tn2:function(){return mg([[new T.BoxGeometry(.13,.42,.1),"#8fe0a0"],[new T.BoxGeometry(.42,.13,.1),"#8fe0a0"]]);},
    tn3:function(){return mg([[new T.BoxGeometry(.13,.4,.1),"#fff3dc",M(-.12,0,0)],[new T.BoxGeometry(.13,.4,.1),"#fff3dc",M(.12,0,0)]]);},
    gatem:function(){var L=[];[-1.25,1.25].forEach(function(x){L.push([cyl(.2,.26,2.5,9),"#b4432f",M(x,1.25,0)],[cyl(.32,.36,.3,9),"#8f8791",M(x,.15,0)],[new T.BoxGeometry(.5,.16,.5),"#d9a24a",M(x,2.42,0)]);});L.push([new T.BoxGeometry(3.1,.24,.32),"#3f7a68",M(0,2.32,0)],[new T.BoxGeometry(3.7,.12,1.15),"#4a5266",M(0,2.74,0)],[new T.BoxGeometry(3.1,.22,.8),"#5b6680",M(0,2.9,0)],[new T.BoxGeometry(2.5,.16,.4),"#707c98",M(0,3.08,0)],[new T.BoxGeometry(2.6,.1,.12),"#f4f9ff",M(0,3.2,0)],[sph(.16,8,6),"#ffc65a",M(0,2.52,.3)]);
      for(var i=-3;i<4;i++)L.push([new T.BoxGeometry(.1,1.9,.1),i%2?"#7a4a24":"#93602f",M(i*.32,1.1,0)]);L.push([new T.BoxGeometry(2.3,.12,.14),"#d9a24a",M(0,.75,0)],[new T.BoxGeometry(2.3,.12,.14),"#d9a24a",M(0,1.55,0)]);return mg(L);},
    snowb:function(){var L=[[new T.IcosahedronGeometry(1,2),"#f7fbff"]];for(var i=0;i<11;i++){var y=1-2*(i+.5)/11,r=Math.sqrt(1-y*y),a=i*2.4;L.push([new T.IcosahedronGeometry(.34,1),i%2?"#e3edff":"#ffffff",M(Math.cos(a)*r*.82,y*.82,Math.sin(a)*r*.82)]);}return mg(L);},
    coin:function(){return mg([[new T.CylinderGeometry(.17,.17,.05,14),"#ffc94a",M(0,0,0,Math.PI/2)],[new T.TorusGeometry(.15,.025,6,14),"#e09a2c",M(0,0,.02)],[new T.BoxGeometry(.09,.09,.06),"#e09a2c",M(0,0,0,0,0,.785)]]);},
    shade:function(){return mg([[new T.CircleGeometry(1,20),"#26335c",M(0,0,0,-Math.PI/2)]]);}
  };
  var CAP={snowb:4,gatem:8,coin:26,seed:30,arrow:48,missile:26,spike:20,shade:24,plume:18,goose:12,chunk:14,mound:12,ember:20,blade:18,stake:36,arm:18,column:22,towel:24,eyem:26,plate:16,trunk:4,sunn:3,tub:4,mace:3,lance:6};
  function kind(k){var g=G[k];if(g)return g;var tr=k==="shade",gl=k==="ember"||k==="lamp"||k==="pouch"||k==="sunn"||/^tn/.test(k),m=new T.InstancedMesh(GEO[k](),tr?new T.MeshBasicMaterial({color:"#26335c",transparent:true,opacity:.2,depthWrite:false}):new T.MeshLambertMaterial({vertexColors:true,side:k==="goose"?T.DoubleSide:T.FrontSide,emissive:gl?"#ff8a30":"#000000",emissiveIntensity:gl?.55:0}),CAP[k]||8);
    m.count=0;m.visible=false;m.frustumCulled=false;m.castShadow=!LOW&&!tr;if(tr)m.renderOrder=2;m.instanceMatrix.setUsage(T.DynamicDrawUsage);sc.add(m);return G[k]={m:m,n:0,c:CAP[k]||8};}
  function put(k,x,y,z,sx,q,sy,sz){var g=kind(k);if(g.n>=g.c)return;Mx.compose(P.set(x,y,z),q||Q.identity(),S.set(sx,sy==null?sx:sy,sz==null?sx:sz));g.m.setMatrixAt(g.n++,Mx);}
  /* 모델에 붙은 조각(칼깃·보따리)을 그대로 떼어 날림. fq: 조각의 앞을 +z 로 돌리는 값 */
  function bit(id,k,bn,fq,c){if(G[k])return k;var a=h.who(id),f=a&&a.m&&a.m.g&&h.faces&&h.faces(a.m.g,bn);if(!f)return null;if(fq)f.g.applyQuaternion(new T.Quaternion(fq[0],fq[1],fq[2],fq[3]).normalize());else f.g.center();
    var m=new T.InstancedMesh(f.g,h.mat(f.m,k+"_fly"),c);m.count=0;m.visible=false;m.frustumCulled=false;m.castShadow=!LOW;m.instanceMatrix.setUsage(T.DynamicDrawUsage);sc.add(m);G[k]={m:m,n:0,c:c};return k;}
  function look(dx,dy,dz){D.set(dx,dy,dz);if(D.lengthSq()<1e-8)return Q.identity();var y=Math.atan2(D.x,D.z),x=-Math.atan2(D.y,Math.hypot(D.x,D.z));return Q.setFromEuler(Eu.set(x,y,0));}
  /* 물건 하나의 길: f(때 0~1) 가 자리를 돌려줌. end: 닿은 순간, stay: 박혀 있는 시간 */
  function fly(k,w,l,f,o){if(IT.length>150)IT.shift();o=o||{};o.k=k;o.t=-w;o.l=l;o.f=f;IT.push(o);}
  function arc(a,b,h){return function(f){return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f+Math.sin(f*Math.PI)*h,a[2]+(b[2]-a[2])*f];};}
  function muz(id,y){var a=h.who(id);if(!a)return null;a.sock("sock_muzzle",P,.6,.5);var r=[P.x,P.y,P.z];if(y)r[1]+=y;return r;}
  var HV=null;
  function head(id){var a=h.who(id),k=a&&a.n==="tw_crnb"&&a.b&&a.b.getObjectByName("sock_head");if(k){k.getWorldPosition(HV||(HV=new V3()));return [HV.x,HV.y-.6,HV.z];}return a?[a.o.position.x,a.o.position.y+(a.h||1.6)*1.05,a.o.position.z]:null;}
  function mobP(id,x,z){var m=h.who(id);return m?[m.o.position.x,h.mid(m),m.o.position.z]:[x,.7,z];}
  function run(w,l,f){UP.push({t:-w,l:l,f:f});}
  function dust(x,z,n,v,c,w){for(var i=0;i<n;i++){var a=i/n*6.28+rn(.3),q=v*(.6+R()*.6);if(FX)FX.flip("puff",x+Math.cos(a)*.3,.35,z+Math.sin(a)*.3,.75+R()*.5,.5+R()*.2,{vx:Math.cos(a)*q,vz:Math.sin(a)*q,vy:.5,a:.8,w:w||0,c:c&&c[0],s:c&&c[1]});else if(!w)h.puff(x,.3,z,Math.cos(a)*q,.6,Math.sin(a)*q,.3,.6,.5,"#ffffff",.7);}}
  function chips(x,y,z,n,dx,dz,v,up,s,c){if(FX)for(var i=0;i<n;i++)FX.chip(x,y,z,dx*v*R()+rn(v*.5),up*(.5+R()*.8),dz*v*R()+rn(v*.5),s*(.7+R()*.6),.7+R()*.3,c&&c[0],c&&c[1]);}
  function flip(k,x,y,z,s,l,q){if(FX)FX.flip(k,x,y,z,s,l,q);}
  function mark(k,x,z,s,r,l,q){if(FX)FX.mark(k,x,z,s,r,l,q);}
  function warm(o){o=o||{};o.c=W[0];o.s=W[1];return o;}

  function along2(p,f){var n=p.length-1,q=Math.max(0,Math.min(1,f))*n,i=Math.min(Math.max(0,n-1),Math.floor(q)),k=q-i,A=p[i],B=p[Math.min(n,i+1)];return [A[0]+(B[0]-A[0])*k,A[1]+(B[1]-A[1])*k];}
  /* 송골매 전설의 칼깃: [뼈, 떠나는 때, 꽂히는 때, 길이 배, 제자리에 맞추는 회전] */
  var BLD=[["blade1R",.52,1.98,.961,.664,.2431,.2431,-.664],["blade2R",.553,1.84,1,.6206,.339,.339,-.6206],["blade3R",.586,1.7,.727,-.5581,-.4342,-.4342,.5581],["blade4R",.62,1.56,.833,-.5681,.421,.421,.5681],
    ["blade1L",.92,2.05,.961,.2431,.664,.664,-.2431],["blade2L",.953,1.91,1,-.339,-.6206,-.6206,.339],["blade3L",.986,1.77,.727,-.4342,-.5581,-.5581,.4342],["blade4L",1.02,1.63,.833,-.421,.5681,.5681,.421]];
  /* 일각고래: 때(초)에 따라 떼 쪽으로 간 만큼(0 제자리, 1 떼 밑). 눈 밑에 있는 동안만 움직임 */
  function SWM(t){return t<1.08?0:t<2.2?ease((t-1.08)/1.12):t<3.14?1:t<3.64?1-ease((t-3.14)/.5):0;}
  /* 해태의 방울: 부드러운 소리 고리 셋 */
  function bell(a,w){[0,.16,.32].forEach(function(d){run(w+d,.01,function(){a.sock("sock_bell",P,.7,.8);flip("ring",P.x,P.y,P.z,1+d*3,.6,{a:.45,c:"#fff3d6",s:"#e9bd6c"});});});}
  /* 금두꺼비 배 속의 종: 배에서 부드러운 고리가 겹겹이 퍼지고, 땅으로도 물결이 한 번 번짐 */
  function gong(a,w,r){for(var i=0;i<3;i++)(function(i){run(w+i*.17,.01,function(){var b=a.b&&a.b.getObjectByName("bell");if(b)b.getWorldPosition(P);else a.sock("sock_hit",P,.5,.8);flip("ring",P.x,P.y,P.z,2.2+i*1.1,.85,{a:.5,c:"#fff0cc",s:"#e9b45c"});h.ring(a.o.position.x,a.o.position.z,1,r*(.5+i*.25),1.1,i%2?"#fff0d0":"#ffc25a",.6);});})(i);}
  var Y={
    toll:function(e){var a=h.who(e.id);if(!a)return;gong(a,1.4,6);gong(a,2.8,8);},
    /* 연발 석궁: 도토리 여섯 발이 제 시각에 석궁 끝에서 나가 길을 따라 한 줄로 꽂힘. 낮고 곧게 날며 빙글 돌고, 꽂힌 자리에서 눈이 길 쪽으로 튐 */
    strafe:function(e){var n=6,fl=.3,dx=e.x-e.x0,dz=e.z-e.z0,L=Math.hypot(dx,dz)||1;dx/=L;dz/=L;
      for(var i=0;i<n;i++){(function(i){var f=i/(n-1),s=i%2?.14:-.14,x=e.x0+(e.x-e.x0)*f-dz*s,z=e.z0+(e.z-e.z0)*f+dx*s;
        var go=0;run(Math.max(0,e.w+f*e.l-fl),.02,function(){if(go++)return;var a=muz(e.id);if(!a)return;var bx=x-a[0],by=.12-a[1],bz=z-a[2],d=Math.hypot(bx,by,bz)||1;bx/=d;by/=d;bz/=d;
          flip("spray",a[0]+bx*.25,a[1]+by*.25,a[2]+bz*.25,.75,.16,{d:[bx,by,bz],c:"#fff0d0",s:"#e39a4a"});flip("ring",a[0]+bx*.15,a[1]+by*.15,a[2]+bz*.15,.6,.16,{c:"#ffdf9e",s:"#e39a4a",a:.7});
          fly("seed",0,fl,arc(a,[x,.12,z],.25),{s:2,stay:1.3,tl:[.13,"#ffb04e",.65,.22,.06],end:function(){chips(x,.15,z,LOW?3:6,dx,dz,2.4,2.6,.055);flip("burst",x,.35,z,1.15,.26,{c:"#fff3dc",s:"#e39a4a"});flip("spray",x,.3,z,1.1,.3,{d:[dx*.5,.85,dz*.5]});mark("dent",x,z,.75,0,2);}});});})(i);}},
    rake:function(e){var dx=e.x-e.x0,dz=e.z-e.z0,L=Math.hypot(dx,dz)||1,yaw=Math.atan2(dx,dz),n=LOW?4:6;dx/=L;dz/=L;
      for(var i=0;i<n;i++){var f=(i+.5)/n,x=e.x0+(e.x-e.x0)*f,z=e.z0+(e.z-e.z0)*f,w=e.w+f*e.l;[-.42,0,.42].forEach(function(s){mark("drag",x-dz*s,z+dx*s,L/n*1.35,yaw,3.2,{w:w,c:"#dfe9ff",s:"#6f86c8"});});
        flip("spray",x,.45,z,1.5,.32,{w:w,d:[dx*.8,.5,dz*.8]});(function(x,z,w){run(w,.01,function(){chips(x,.2,z,LOW?3:6,dx,dz,4,3,.07);});})(x,z,w);}},
    stick:function(e){var a=null;if(!muz(e.id))return;fly("pouch",e.w,e.fl,function(f){a=a||muz(e.id)||[e.x,2,e.z];var b=mobP(e.to,e.x,e.z);return arc(a,b,1.4)(f);},{s:1.4,tl:[.12,"#ff9a4a",.5,.2,.05]});
      var l0=e.l-.02,b=null;run(e.w+e.fl,l0,function(f,t){var m=h.who(e.to);if(m)b=mobP(e.to);if(!b)return;var k=1.1+f*.5+Math.sin(t*(4+f*5))*.07*f;put("pouch",b[0]+.18,b[1]+.32,b[2]+.22,k);if(R()<.12+f*.3)h.puff(b[0]+.18,b[1]+.6,b[2]+.22,rn(.2),.9,rn(.2),.1,.1,.4,"#ffb45a",.8);});},
    lamp:function(e){var a=muz(e.id,.3);if(!a)return;var o=Math.random()*6;fly("lamp",e.w,e.fl,function(f){var b=mobP(e.to,e.x,e.z),q=f*f*(3-2*f),y=arc(a,b,1.3)(q);y[1]+=Math.sin(f*9+o)*.18*(1-f);y[0]+=Math.cos(f*7+o)*.25*(1-f);return y;},{s:1.2,up:1,tr:function(x,y,z){if(R()<.4)h.puff(x,y-.2,z,rn(.2),-.2,rn(.2),.14,.1,.5,"#ffd68a",.7);},end:function(x,y,z){flip("ring",x,y,z,1.3,.4,warm({a:.8}));flip("burst",x,y,z,1.2,.36,warm());chips(x,y,z,4,0,0,2,2,.05,W);}});},
    vee:function(e){var a=h.who(e.id);if(!a)return;var y0=a.o.rotation.y,dx=Math.sin(y0),dz=Math.cos(y0),n=e.r+5,l=1.7;if(a.n.indexOf("tw_goose")===0&&GS)brood(e,a,y0,n,l);else [[0,0],[-1,-1],[1,-1],[-2,-2],[2,-2]].forEach(function(o,i){var ox=dz*o[0]*1.05+dx*o[1]*.95,oz=-dx*o[0]*1.05+dz*o[1]*.95;
        fly("goose",e.w,l,function(f){var q=(f-.5)*2*n;return [e.x+ox+dx*q,4.1+Math.sin(f*6+i)*.12,e.z+oz+dz*q];},{s:1.05,flap:i*.9,sh:.75,fd:[dx,0,dz],tr:function(x,y,z){if(R()<.05)h.puff(x,y,z,rn(.3),-.7,rn(.3),.1,.02,1.2,"#ffffff",.85,.2);}});});
      (e.to||[]).forEach(function(id){run(e.w+l*.45,.01,function(){var b=h.who(id);if(!b)return;h.ring(b.o.position.x,b.o.position.z,.5,1.4,.6,"#ffc878",.75);for(var i=0;i<4;i++)flip("spray",b.o.position.x+rn(.5),.9,b.o.position.z+rn(.5),.9,.5,warm({d:[0,1,0],vy:1.4,w:i*.06,a:.8}));});});},
    parcel:function(e){var w=h.who(e.id),a=null,own=bit(e.id,"wparcel","prop",null,6),s=1.45;if(!w)return;if(own){w.o.updateWorldMatrix(true,true);var bs=w.b&&w.b.getObjectByName("prop");s=bs&&bs.parent?bs.parent.getWorldScale(P).x*1.25:1.4;}fly(own||"parcel",e.w,e.fl,function(f){if(!a)a=muz(e.id,own?0:.2)||[w.o.position.x,1.6,w.o.position.z];return arc(a,head(e.to)||[e.x,1.6,e.z],1.9)(f);},{s:s,spin:5,tl:[.16,"#ffc878",.45,.26,.06],end:function(x,y,z){flip("burst",x,y-.3,z,1.5,.4,warm());chips(x,y-.2,z,6,0,0,2,2.4,.06,["#e2503a","#8a2a1c"]);h.ring(e.x,e.z,.4,1.3,.6,"#ffc878",.75);}});},
    /* 시조새: 등에 멘 깃 셋을 차례로 뽑아 던짐(모델의 깃은 그때부터 숨음). 깃촉이 앞으로 가며 제 축으로 돌고, 우리 편 머리맡에 꽂혀 1초쯤 은은하게 밝아짐 */
    plume:function(e){var o=h.who(e.id);if(o&&o.b&&o.b.getObjectByName("quill1")){var k=bit(e.id,"aquill","quill2",[-.7071,0,0,.7071],12)||"plume";(e.to||[]).forEach(function(id,i){var go=0;run(e.w+i*.9,.02,function(){if(go++)return;var b=o.b.getObjectByName("quill"+(i+1)),v=new V3(),s=1.4,p,t=head(id);if(!b||!t)return;b.getWorldPosition(v);p=[v.x,v.y,v.z];if(k==="aquill"){b.parent.getWorldScale(v);s=v.x*1.25;}
        chips(p[0],p[1],p[2],LOW?1:3,0,0,1.2,1.2,.045,W);fly(k,0,.55,function(f){t=head(id)||t;return arc(p,[t[0]+.3,t[1]+.1,t[2]],1.1)(f);},{s:s,roll:7,r0:0,tl:[.16,"#ffb648",.6,.34,.05],end:function(x,y,z){flip("ring",x,y,z,1.3,.5,warm({a:.7}));chips(x,y,z,LOW?2:5,0,0,1.8,1.8,.05,EM);h.puff(x,y,z,0,.12,0,.45,.35,1.1,"#ffd27a",.5,.1);}});});});return;}
      var a=muz(e.id,.4);if(!a)return;(e.to||[]).forEach(function(id,i){fly("plume",e.w+i*.1,.55,function(f){return arc(a,head(id)||a,1.8)(f);},{s:1.4,tl:[.12,"#ffb648",.5,.28,.04],end:function(x,y,z){flip("ring",x,y,z,1.2,.4,warm({a:.8}));chips(x,y,z,3,0,0,1.6,1.6,.05,EM);}});});},
    fan:function(e){var o=h.who(e.id),PB=o&&o.b&&[o.b.getObjectByName("propR"),o.b.getObjectByName("propL")];
      if(PB&&PB[0]&&PB[1]){run(e.w,.01,function(){if(this.g)return;this.g=1;var v=new V3(),s;o.b.parent.getWorldScale(v);s=v.x;   /* 두 방패의 포구 여덟: 방패가 벌어진 쪽으로 나감 */
          PB.forEach(function(b,j){var k=j?1:-1,sa=e.a+k*.45,fx=Math.sin(sa),fz=Math.cos(sa);b.getWorldPosition(v);for(var i=0;i<4;i++)(function(i){
            var q=e.a+k*(.09+i*.185),sx=Math.sin(q),sz=Math.cos(q),r=e.r*(.92+R()*.12),l=(i%2?.098:-.098)-k*.042,X=v.x+(fx*.26+fz*l)*s,Y=v.y+(i<2?.09:-.185)*s,Z=v.z+(fz*.26-fx*l)*s,x1=e.x+sx*r,z1=e.z+sz*r;
            h.puff(X,Y,Z,fx*1.6,.3,fz*1.6,.26,.5,.35,"#ffe6c0",.8);
            fly("spike",(i%2)*.03,.3,function(f){return [X+(x1-X)*f,Y+(.12-Y)*f*f,Z+(z1-Z)*f];},{s:1.7,stay:.9,tl:[.11,"#ffbe6a",.6,.15,.045],end:function(x,yy,z){chips(x,.15,z,2,sx,sz,1.5,1.8,.045);}});})(i);});});return;}
      var a=muz(e.id)||[e.x,1,e.z],y=Math.min(a[1],1.1);for(var i=0;i<8;i++){(function(i){var q=e.a+(i-3.5)*.185,sx=Math.sin(q),sz=Math.cos(q),r=e.r*(.92+R()*.12);fly("spike",e.w+(i%2)*.03,.3,function(f){return [e.x+sx*(.7+(r-.7)*f),y+(.12-y)*f*f,e.z+sz*(.7+(r-.7)*f)];},{s:1.7,stay:.9,tl:[.11,"#ffbe6a",.6,.15,.045],end:function(x,yy,z){chips(x,.15,z,2,sx,sz,1.5,1.8,.045);}});})(i);}
      var X=Math.sin(e.a),Z_=Math.cos(e.a);flip("spray",e.x+X*1.1,y,e.z+Z_*1.1,2.1,.32,warm({w:e.w,d:[X,.05,Z_]}));},
    /* 스라소니의 그물(fx/lynx_net.glb): 뭉치로 나와 날며 펼쳐지고, 덮은 뒤 줄을 세 번 당길 때마다 오므라듦 */
    gather:function(e){needNet();var fl=e.fl||.3,A=null,X=e.x,Z=e.z,ids=null,n_=0,s=e.r*1.02,TG=[1.52,1.84,2.16].map(function(x){return x-.6-fl;}),L_=fl+TG[2]+.75;
      run(e.w-fl,L_,function(f,t){var a=h.who(e.id);if(!LN||!a)return;var m=this.m||(this.m=LN.L.filter(function(x){return !x.u_;})[0]);if(!m){if(LN.L.length>3)return;m=this.m=LN.g.clone();m.traverse(function(o){if(o.isMesh){o.morphTargetInfluences=[0,0,0];o.frustumCulled=false;o.castShadow=!LOW;}});sc.add(m);LN.L.push(m);}
        m.u_=LNn;m.visible=true;var M=muz(e.id),k,p=0,c=0,q=0,i,u=t-fl,y;if(!A){A=M;if(FX&&M)FX.blast(M[0],M[1],M[2],.5,{smoke:LOW?1:2,snow:0,c:"#d8d2d0"});}
        if(u<0){k=t/fl;var x=A[0]+(X-A[0])*k,z=A[2]+(Z-A[2])*k;y=A[1]+(1.1-A[1])*k+Math.sin(k*Math.PI)*.9;q=1-ease(k*1.7);m.position.set(x,y,z);m.quaternion.copy(look(X-A[0],(1.1-A[1])*.6+Math.cos(k*Math.PI)*1.6,Z-A[2]));m.quaternion.multiply(QR.setFromEuler(Eu.set(0,0,k*1.6)));k=s*(.24+.76*ease(k*1.25));m.scale.set(k,k,k);}
        else{if(!ids){ids=(h.mobs?h.mobs():[]).filter(function(o){return o.hp>0&&Math.hypot(o.x-X,o.z-Z)<e.r*1.05;}).map(function(o){return o.id;});if(FX){FX.wave(X,Z,.4,e.r*1.25,.7,{h:.45,b:1.2});for(i=0;i<(LOW?3:7);i++){k=i/7*6.28;FX.snow(X+Math.cos(k)*e.r*.8,.3,Z+Math.sin(k)*e.r*.8,.6+R()*.5,.6,Math.cos(k)*2,.8,Math.sin(k)*2);}}else{dust(X,Z,LOW?4:8,2.6);h.ring(X,Z,.4,e.r,.5,"#e8c98a",.6);}}
          var cx=0,cz=0,n=0;ids.forEach(function(id){var o=h.who(id);if(o&&o.o.visible){cx+=o.o.position.x;cz+=o.o.position.z;n++;NOV[id]=DT2;}});if(n){k=Math.min(1,DT_*6);X+=(cx/n-X)*k;Z+=(cz/n-Z)*k;}
          for(i=0;i<3;i++)p+=ease((u-TG[i]+.14)/.24)/3;if(n_<3&&u>=TG[n_]){n_++;ids.forEach(function(id){var o=h.who(id);if(o&&o.kick)o.kick(X-o.o.position.x,Z-o.o.position.z,.45);});if(FX)for(i=0;i<(LOW?2:5);i++){k=R()*6.28;FX.snow(X+Math.cos(k)*e.r*.7,.35,Z+Math.sin(k)*e.r*.7,.5+R()*.4,.5,-Math.cos(k)*2,.9,-Math.sin(k)*2);}else dust(X,Z,LOW?3:6,1.6);h.gust(X,Z,e.r,1.2);}
          c=ease(u/.16)*(1-p);q=0;m.quaternion.slerp(Q.identity(),Math.min(1,DT_*16));var w=1-ease((t-L_+.25)/.25);k=s*(1-.22*p)*Math.max(.02,w);y=k*(.62+.1*p);m.position.set(X,1.1*(1-ease(u/.12))+.03,Z);m.scale.set(k*(1+.03*Math.sin(u*17)),y*(1+.05*Math.sin(u*21)),k*(1+.03*Math.cos(u*15)));}
        m.traverse(function(o){if(o.isMesh){var g=o.morphTargetInfluences;g[0]=c;g[1]=p*(u<0?0:1);g[2]=q;}});
        if(h.rope&&M&&t<L_-.3){k=u<0?.25:Math.max(.02,.5*(1-p)-.1);y=u<0?m.position.y:m.scale.y*(.75+.25*p);h.rope(M[0],M[1],M[2],m.position.x,y,m.position.z,k,1);}});
      run(e.w,.75,function(f){if(LN)return;var k=1-f*f*.78,n=LOW?8:12,r=e.r*k,y=.2+Math.sin(f*Math.PI)*.5,i;for(i=0;i<n;i++){var a=i/n*6.283,b=(i+1)/n*6.283,x=e.x+Math.cos(a)*r,z=e.z+Math.sin(a)*r;h.rib(x,y*.4,z,e.x+Math.cos(b)*r,y*.4,e.z+Math.sin(b)*r,.09,"#c9a25c",.95,0);h.rib(x,y*.4,z,e.x,y+.9*f+.35,e.z,.05,"#a8824a",.85,0);}});},
    swell:function(e){var a=h.who(e.id);if(a&&a.n.indexOf("tw_bela")===0){a.sock("sock_muzzle",P,1.1,.6);e.y=P.y;e.gp=.28;for(var j=0;j<3;j++){wall(e,j);run(e.w+j*.28,.01,function(){a.sock("sock_muzzle",P,1.1,.6);flip("ring",P.x,P.y,P.z,1.1,.6,{a:.4,c:"#fff6e4",s:"#e8d8b8"});});}return;}
      for(var i=0;i<(LOW?2:4);i++)wall(e,i);},
    dump:function(e){var n=LOW?4:6,i,w=e.w;for(i=0;i<n;i++){(function(i){var a=i*2.4,q=i?e.r*.5*(.5+R()*.5):0,x=e.x+Math.cos(a)*q,z=e.z+Math.sin(a)*q,d=w+.2+i*.07,s=i?.75+R()*.4:1.35;
        fly("chunk",d,.42,function(f){return [e.x+(x-e.x)*Math.min(1,f*1.3),.35+3*(1-f*f),e.z+(z-e.z)*Math.min(1,f*1.3)];},{s:s,spin:3,sh:.9*s,end:function(){flip("puff",x,.7,z,1.9*s,.6,{vy:.5});chips(x,.4,z,LOW?3:6,0,0,3,3.4,.1);if(!i)h.quake&&h.quake(.12);}});})(i);}
      fly("mound",w+.68,.16,function(){return [e.x,0,e.z];},{s:e.r*.55,grow:1,stay:1.7,up:1});mark("splat",e.x,e.z,e.r*2.3,R()*6,3,{w:w+.7});
      [-1,1].forEach(function(k){var x=e.x+e.dx*2.5*k,z=e.z+e.dz*2.5*k;fly("mound",w+.8,.4,function(f){return [e.x+(x-e.x)*(.4+.6*f),0,e.z+(z-e.z)*(.4+.6*f)];},{s:e.r*.36,grow:1,stay:1.6,up:1});for(var i=0;i<(LOW?3:6);i++)flip("puff",e.x+e.dx*k*(.8+R()*.8)+rn(.7),.45,e.z+e.dz*k*(.8+R()*.8)+rn(.7),1.1+R()*.5,.62,{w:w+.78+R()*.15,vx:e.dx*k*4,vz:e.dz*k*4,a:.85});});},
    ember:function(e){var a=e.id?null:[e.x0,.9,e.z0];if(e.id&&!muz(e.id))return;fly("ember",e.w,e.fl,function(f){a=a||muz(e.id)||[e.x,2,e.z];return arc(a,mobP(e.to,e.x,e.z),e.id?1.2:.9)(f);},{s:e.id?2.3:1.5,spin:6,tl:[e.id?.3:.18,"#ff8a3a",.5,.2,e.id?.12:.07],tr:function(x,y,z){if(e.id&&FX&&(this.fq=(this.fq||0)+DT_)>.045){this.fq=0;flip("fire",x,y,z,.95+R()*.3,.26,{c:"#ffe0a0",s:"#e2602a",vy:.3});}h.puff(x+rn(.08),y+rn(.08),z+rn(.08),rn(.35),.5,rn(.35),e.id?.2:.15,-.1,.38,R()<.5?"#ff8a3a":"#ffc05a",.8);},end:function(x,y,z){flip("fire",x,y+.25,z,e.id?1.9:1.3,.6,{c:"#ffe0a0",s:"#e2602a",rot:0});flip("ring",x,y-.2,z,e.id?1.6:1,.34,warm({a:.7}));chips(x,y,z,e.id&&!LOW?6:3,0,0,2.6,2.6,.06,EM);}});},
    rain:function(e){var a=muz(e.id),i,n=LOW?14:26,w=e.w,U=h.who(e.id);
      if(U&&U.b&&U.n.indexOf("tw_horse")===0){HM.forEach(function(g,i){var o=null;fly("arrow",w,.62,function(f){if(!o){P.set(g[0],g[1],g[2]);U.b.localToWorld(P);o=[P.x,P.y,P.z];P.set(g[0]+g[3],g[1]+g[4],g[2]+g[5]);U.b.localToWorld(P);var d=[P.x-o[0],P.y-o[1],P.z-o[2]],q=Math.hypot(d[0],d[1],d[2])||1;o=o.concat(d.map(function(v){return v/q;}));}
            var k=f*(1.25-.25*f),r=10*k;return [o[0]+o[3]*(r-.5)*.62,o[1]+o[4]*(r-.5)+k*2,o[2]+o[5]*(r-.5)*.62];},{s:1.45,tl:[.1,"#ffb04e",.55,.24,.04]});});
        run(w,.01,function(){U.sock("sock_muzzle",P,.8,.4);h.gust(P.x,P.z,1.6,1.4);flip("ring",P.x,P.y,P.z,1.6,.35,warm({a:.55}));});}
      else if(a)for(i=0;i<(LOW?4:8);i++)(function(i){var x=a[0]+rn(.4),z=a[2]+rn(.4);fly("arrow",w+i*.03,.4,function(f){return [x+(e.x-x)*f*.12,a[1]+f*9,z+(e.z-z)*f*.12];},{s:1.5,tl:[.1,"#ffb04e",.55,.2,.04]});})(i);
      run(w,1.05,function(f){h.rim(e.x,e.z,e.r*(.55+.45*Math.min(1,f*2)),"#ffb45a",.55*Math.min(1,f*4));});
      for(i=0;i<n;i++)(function(i){var q=Math.sqrt((i+.5)/n)*e.r*.95,b=i*2.4,x=e.x+Math.cos(b)*q,z=e.z+Math.sin(b)*q;fly("arrow",w+.78+R()*.55,.24,function(f){return [x-1.3*(1-f),.22+7*(1-f),z-.5*(1-f)];},{s:1.5,stay:.8+R()*.5,tl:[.09,"#ffb45a",.6,.12],end:function(){chips(x,.12,z,2,0,0,1.4,1.8,.045);if(i%3===0)flip("puff",x,.3,z,.7,.36,{vy:.4,a:.75});}});})(i);},
    quake:function(e){var q=h.who(e.id);if(q&&q.n==="tw_musk"&&e.a!=null){var L_=1.1*(q.sc||1)*(q.b?q.b.scale.x:1),sx=Math.sin(e.a),sz=Math.cos(e.a),hx=e.x+sx*L_-sz*.14,hz=e.z+sz*L_+sx*.14;flip("burst",hx,.5,hz,1.7,.3,warm({w:e.w}));dust(hx,hz,LOW?4:8,2.4,null,e.w);run(e.w,.01,function(){chips(hx,.3,hz,LOW?4:10,sx,sz,3.6,3.8,.09);});e={x:hx,z:hz,r:e.r,w:e.w};}   /* 고리는 철퇴 머리가 닿은 자리에서 */
      run(e.w,.01,function(){h.ring(e.x,e.z,.4,e.r*1.1,.7,"#ffb866",.85);h.ring(e.x,e.z,.2,e.r*.75,.55,"#fff0d0",.8);mark("crack",e.x,e.z,e.r*1.5,R()*6.28,2.8);h.quake&&h.quake(.14);h.gust(e.x,e.z,e.r*1.4,2.4);});var n=LOW?7:12;for(var i=0;i<n;i++){var a=i/n*6.283;flip("puff",e.x+Math.cos(a)*e.r*.35,.4,e.z+Math.sin(a)*e.r*.35,1,.55,warm({w:e.w,vx:Math.cos(a)*e.r*1.3,vz:Math.sin(a)*e.r*1.3,vy:.5,a:.75}));if(FX&&i%2===0)FX.spire(e.x+Math.cos(a)*e.r*.72,e.z+Math.sin(a)*e.r*.72,.55+R()*.3,.7,a,.25,e.w+.12,.8,"#e8d6bf","#8a6f5a");}},
    quilt:function(e){dome(e);},
    /* ── 전설 ── */
    /* 칼깃 여덟 장: 오른 날개 넷, 왼 날개 넷이 조금씩 시간차로 떠나 끝부터 뻗고, 돌면서 크게 휘고, 뿌리부터 제 날개 자리로 돌아와 꽂힘.
       때(out·back)는 모델 동작 그대로: 그 사이 모델의 깃은 숨어 있음 */
    feath:function(e){var a0=h.who(e.id),own=bit(e.id,"wblade","blade2R",[-.6206,-.339,-.339,-.6206],24),t0=.52;
      BLD.forEach(function(B,n){var i=n%4,lf=n>3,a=e.a[lf?1:0],sd=(i%2?-1:1)*(lf?1:-1),l=B[2]-B[1],r=e.r*(1-.11*i),sx=Math.sin(a),sz=Math.cos(a),side=sd*(1.4+.5*i),yM=.8+.12*i,tn=2+i%2,
          bone=own&&a0.b&&a0.b.getObjectByName(B[0]),fq=new T.Quaternion(B[4],B[5],B[6],B[7]),HP=new V3(),HQ=new T.Quaternion(),S0=new V3(),SQ=new T.Quaternion(),sc0=1,A=null,tq=null,cut={},p=new V3(),q=new T.Quaternion(),v=new V3(),tp=new V3(),lp=null,lt=null,f0=0;
        function home(){if(bone&&bone.parent){bone.getWorldPosition(HP);bone.parent.getWorldScale(v);sc0=v.x*B[3];bone.getWorldQuaternion(HQ).multiply(fq);return;}
          var o=a0?a0.o.position:{x:e.x,y:.6,z:e.z},w=1+.28*i;HP.set(o.x+sz*sd*w,o.y+1.7+.12*i,o.z-sx*sd*w);HQ.setFromEuler(Eu.set(-.6,a,0));}
        function way(f,o){var u=(1-Math.cos(f*6.2832))/2*r,s=Math.sin(f*6.2832)*side,g=ease(Math.min(1,f/.2)),b=ease(Math.min(1,(1-f)/.24));o.set(e.x+sx*u+sz*s,yM,e.z+sz*u-sx*s);
          if(g<1)o.lerpVectors(S0,o,g);if(b<1)o.lerpVectors(HP,o,b);return o;}
        run(e.w+B[1]-t0,l,function(f){home();if(!A){A=1;if(FX)tq=FX.trail(.4,.3,"#ffc266","#e8752c");S0.copy(HP);SQ.copy(HQ);chips(HP.x,HP.y,HP.z,LOW?1:3,sx,sz,1.6,1,.05,W);}
          way(Math.max(0,f-.012),v);way(f,p);D.subVectors(p,v);if(f>=1)p.copy(HP);
          var y=Math.atan2(D.x,D.z),x=-Math.atan2(D.y,Math.hypot(D.x,D.z)),k=ease((f-.16)/.72);
          q.setFromEuler(Eu.set(x*(1-k),y,0)).multiply(QR.setFromEuler(Eu.set(0,sd*(tn*2+1)*Math.PI*k,sd*.42*Math.sin(Math.PI*k))));
          k=ease(f/.13);if(k<1)q.slerpQuaternions(SQ,q.clone(),k);k=ease((f-.84)/.16);if(k>0)q.slerp(HQ,k);
          var big=sc0*(1+.8*Math.sin(Math.PI*Math.min(1,f))),L=.62*big;put(own?"wblade":"blade",p.x,p.y,p.z,own?big:1.2,q);
          tp.set(0,0,L).applyQuaternion(q).add(p);
          if(tq)tq.at(p.x,p.y,p.z);else if(lp){for(var j=1,J=LOW?2:3;j<=J;j++){if(j<J)way(f0+(f-f0)*j/J,v);else v.copy(p);h.rib(lp.x,lp.y,lp.z,v.x,v.y,v.z,.075,"#ffb648",.6,.36);if(!LOW)h.rib(lp.x,lp.y,lp.z,v.x,v.y,v.z,.03,"#fff1cf",.8,.2);lp.copy(v);}if(!LOW&&f<.6)h.rib(lt.x,lt.y,lt.z,tp.x,tp.y,tp.z,.03,"#ffe2a6",.6,.22);lt.copy(tp);}else{lp=p.clone();lt=tp.clone();}
          f0=f;if(LOW)put("shade",p.x,.09,p.z,.35,Q.identity());
          if(f>.1&&f<.9&&h.mobs)h.mobs().forEach(function(m){if(m.hp<=0||cut[m.id]&&cut[m.id]>DT2-.4)return;var b=h.who(m.id);if(!b)return;var mx=b.o.position.x,mz=b.o.position.z;if(Math.hypot(mx-p.x,mz-p.z)>.95)return;cut[m.id]=DT2;var my=h.mid(b);
            flip("cut",mx,my,mz,1.45,.24,warm({rot:rn(1.2)}));chips(mx,my,mz,LOW?2:5,D.x*20,D.z*20,2.4,2.4,.07);flip("puff",mx,my,mz,.7,.4,{vy:.5,a:.7});if(m.kick)m.kick(D.x,D.z,.4);});
          if(f>=1){flip("burst",p.x,p.y,p.z,.75,.26,warm());chips(p.x,p.y,p.z,LOW?1:3,-sx,-sz,1.2,1.4,.045,W);}});});},
    /* 신화 고유 스킬 */
    roar:function(e){var a=h.who(e.id);[0,.16,.32].forEach(function(w,i){run(w,.01,function(){h.ring(e.x,e.z,1,16,1.1,i%2?"#ffe2b0":"#ffb45a",.55-.1*i,1);});});h.quake&&h.quake(.14);h.gust(e.x,e.z,14,3);
      run(.3,.01,function(){(h.mobs?h.mobs():[]).slice(0,LOW?14:34).forEach(function(m){var b=h.who(m.id);if(b&&m.hp>0)chips(b.o.position.x,h.mid(b),b.o.position.z,LOW?2:4,0,0,2.6,3.4,.1);});});
      for(var i=0;i<6;i++)(function(i){run(e.w+i*.17,.01,function(){var m=h.who(e.to);if(!m)return;var x=m.o.position.x,y=h.mid(m),z=m.o.position.z;flip("cut",x,y,z,2.6,.28,warm({rot:(i%2?1:-1)*(.5+.25*(i%3))}));chips(x,y,z,LOW?3:7,rn(1),rn(1),3.6,3.4,.09);if(m.kick)m.kick(rn(1),rn(1),.5);});})(i);},
    stoop:function(e){run(.35,e.w-.35,function(f){h.rim(e.x,e.z,e.r*(1.15-.15*f),"#ffb45a",.25+.55*f);put("shade",e.x,.1,e.z,e.r*(.2+.7*f*f),Q.identity());});run(e.w,.01,function(){slam(e.x,e.z,e.r);slam(e.x,e.z,e.r*.6);h.quake&&h.quake(.3);for(var i=0;i<(LOW?6:14);i++){var a=i/14*6.283;flip("spray",e.x+Math.sin(a)*1.2,.6,e.z+Math.cos(a)*1.2,2.2,.5,{d:[Math.sin(a)*.8,.6,Math.cos(a)*.8]});}});},
    firerain:function(e){flame(e.id,e.w,e.l,function(f,b,y){return [b[0]+Math.sin(y)*4.6,Math.max(.3,b[1]-4.4),b[2]+Math.cos(y)*4.6];});
      run(e.w,e.l,function(f){if(!e.p.length)return;var n=LOW?1:2;while(n--)if(R()<DT_*17){var q=e.p[Math.floor(R()*e.p.length)],x=q[0]+rn(.9),z=q[1]+rn(.9),y=9+R()*3,dx=rn(1.6);fly("ember",0,.62,function(f){return [x+dx*(1-f),y*(1-f*f)+.15,z-1.5*(1-f)];},{s:1.7,tr:function(x,y,z){if(R()<.75)h.puff(x,y+.2,z,rn(.2),.6,rn(.2),.24,.02,.4,"#ff9a3a",.85);},end:function(x,y,z){flip("fire",x,.6,z,1.5+R()*.6,.55,{c:"#ffe0a0",s:"#e2602a",vy:.4});mark("scorch",x,z,1.3,R()*6.28,2.4);h.puff(x,.3,z,0,.9,0,.4,.5,.8,"#fbeee2",.5);}});}});},
    /* 봉황의 고유 기술: 가슴에 빛을 모아 품다가(3.3초에 날개를 다 폄) 꼬리 다섯에서 깃이 내려앉음 */
    hug:function(e){run(.7,e.w-.7,function(f){var a=h.who(e.id);if(!a||R()>DT_*(LOW?18:46))return;a.sock("sock_muzzle",P,1.6,.6);var g=R()*6.283,r=1.5*(1-f*.4),y=rn(.8);h.puff(P.x+Math.cos(g)*r,P.y+y,P.z+Math.sin(g)*r,-Math.cos(g)*r*1.7,-y*1.7,-Math.sin(g)*r*1.7,.2,.3+.25*f,.55,R()<.5?"#ffe2a8":"#ffc070",.85);});},
    egg:function(e){var k=e.w||0;h.ring(e.x,e.z,.4,2.4,1.2,"#ffc65a",.55);
      run(k+2.2,2.6,function(f){if(R()<DT_*(LOW?8:18)){var g=R()*6.283;h.puff(e.x+Math.cos(g)*1.3,.4+R()*.8,e.z+Math.sin(g)*1.3,-Math.cos(g)*.5,.7,-Math.sin(g)*.5,.16,.04,1.1,"#ffd9a0",.6);}});
      run(k+5.1,.01,function(){Y.risen({id:e.id,x:e.x,z:e.z});});},
    rise:function(e){var a_=h.who(e.id);if(a_&&a_.n.indexOf("tw_phnx")===0)for(var j=0;j<(LOW?5:15);j++)(function(j){a_.sock("sock_tail"+j%5,P,2,-1);var x=P.x,y=P.y,z=P.z,g=R()*6.283,r=1.5+R()*3;fly("plume",j*.07,2.2,function(f){return [x+Math.cos(g)*r*f+Math.sin(f*6+g)*.4,y*(1-f*f)+.12,z+Math.sin(g)*r*f+Math.cos(f*5+g)*.4];},{s:.85,stay:.9});})(j);[0,.25,.5].forEach(function(w){run(w,.01,function(){h.ring(e.x,e.z,1,18,1.4,"#ffb45a",.5,.2);});});},
    risen:function(e){run(0,1.3,function(f){var b=h.who(e.id);if(!b)return;for(var i=0;i<2;i++){var a=f*11+i*3.14,y=f*2.6;h.puff(e.x+Math.sin(a)*(1-f*.4),.2+y,e.z+Math.cos(a)*(1-f*.4),0,.5,0,.3,.05,.6,i?"#ffd27a":"#ff9a4a",.9);}});h.ring(e.x,e.z,.3,2.2,.8,"#ffd27a",.8);for(var i=0;i<5;i++)(function(i){fly("plume",i*.08,1.4,function(f){var a=i*1.26+f*5;return [e.x+Math.sin(a)*1.1,.3+f*3,e.z+Math.cos(a)*1.1];},{s:.7});})(i);},
    mega:function(e){var a=muz(e.id,.4);if(!a)return;for(var i=0;i<8;i++)(function(i){var g=i/8*6.283;fly("chunk",e.w+i*.03,.38,function(f){return [a[0]+Math.sin(g)*2.4*(1-f),a[1]+1+Math.cos(g)*1.6*(1-f),a[2]];},{s:.55});})(i);
      fly("snowb",e.w+.36,e.fl-.36,function(f){var b=mobP(e.to,e.x,e.z);b[1]=.6;return arc([a[0],a[1]+1,a[2]],b,6)(f);},{s:1.5,sh:1.5,spin:6,tr:function(x,y,z){if(R()<.8)h.puff(x+rn(.6),y+rn(.6),z+rn(.6),rn(.3),-.2,rn(.3),.5,.3,.7,"#ffffff",.75);},end:function(x,y,z){slam(x,z,3.4);h.quake&&h.quake(.32);for(var i=0;i<(LOW?5:11);i++){var g=R()*6.28,v=2+R()*2.4,s=.35+R()*.4;(function(g,v,s){fly("chunk",0,.75+R()*.3,function(f){return [x+Math.sin(g)*v*f*1.5,.3+Math.sin(f*Math.PI)*(1.2+v*.3),z+Math.cos(g)*v*f*1.5];},{s:s,spin:9,stay:.6});})(g,v,s);}}});},
    gate:function(e){var a_=h.who(e.id);if(a_&&a_.n.indexOf("tw_haet")===0){["sock_muzzle","sock_pawL"].forEach(function(k){a_.sock(k,P,.1,1);dust(P.x,P.z,LOW?4:8,2.8,W);mark("crack",P.x,P.z,2.8,R()*6,3.4);});bell(a_,1.26);}e.p.forEach(function(p){dust(p[0],p[1],LOW?5:10,2.8);mark("crack",p[0],p[1],3.4,R()*6,4);h.ring(p[0],p[1],.5,2.6,.6,"#ffd27a",.7);});h.quake&&h.quake(.2);},
    tide:function(e){for(var i=0;i<3;i++)(function(i){run(i*.16,.01,function(){h.ring(e.x,e.z,1.5,17,1.3,i%2?"#ffffff":"#bfe9f2",.6-.12*i,.3);});})(i);h.gust(e.x,e.z,17,3);
      /* 밀려 나가는 눈 물마루 */
      for(var j=0;j<(LOW?5:9);j++)(function(j){run(.06+j*(LOW?.17:.1),.01,function(){var n=(LOW?6:9)+j*(LOW?1:2),r=2.2+j*(LOW?2.5:1.45);for(var i=0;i<n;i++){var a=(i+j*.5)/n*6.283,x=Math.cos(a),z=Math.sin(a);flip("spray",e.x+x*r,.55,e.z+z*r,1.7+j*.07,.55,{d:[x*.8,.55,z*.8],a:.85});}});})(j);
      e.p.forEach(function(p){var d=Math.hypot(p[0]-e.x,p[1]-e.z)||1,dx=(p[0]-e.x)/d,dz=(p[1]-e.z)/d,w=d*.045;for(var i=0;i<(LOW?1:3);i++)flip("spray",p[0]-dx*.6+rn(.7),.65,p[1]-dz*.6+rn(.7),2.1,.6,{w:w+i*.09,d:[dx*.8,.6,dz*.8]});run(w,.01,function(){chips(p[0],.4,p[1],LOW?2:5,dx,dz,4,3.4,.09);h.puff(p[0],.6,p[1],dx*3,1,dz*3,.7,.9,.7,"#ffffff",.8);});});},
    gold:function(e){var a_=h.who(e.id);if(a_&&a_.n.indexOf("tw_toad")===0&&a_.b){GOLD=e.l;h.ring(e.x,e.z,.6,9,1.4,"#ffd27a",.6);
      /* 벌린 입에서 동전이 하나씩 떠올라 둥글게 퍼짐. 입 자리는 모델 json 의 mouth */
      for(var j=0;j<(LOW?9:22);j++)(function(j){var o=null,g=(j*2.4)%2.4-1.2+rn(.3),r=2.6+R()*3.4,y=1.8+R()*1.6,s=1+R()*.5;
        fly("coin",j*.045,1.25+R()*.3,function(f){if(!o){P.set(0,1.02,.8);a_.b.localToWorld(P);o=[P.x,P.y,P.z,a_.o.rotation.y+g];}var k=1-(1-f)*(1-f);return [o[0]+Math.sin(o[3])*r*k,o[1]+Math.sin(f*Math.PI*.72)*y-f*f*(o[1]-.2),o[2]+Math.cos(o[3])*r*k];},{s:s*1.5,spin:7,stay:.5});})(j);return;}
      h.ring(e.x,e.z,.6,9,1.2,"#ffd27a",.6);for(var i=0;i<(LOW?8:18);i++)(function(i){var a=i*2.4,r=1+R()*2.4,y=3+R()*1.6;fly("coin",i*.05,1.1,function(f){return [e.x+Math.sin(a)*r*f,1.6+Math.sin(f*Math.PI*.8)*y-f*1.2,e.z+Math.cos(a)*r*f];},{s:1.5,spin:9});})(i);GOLD=e.l;},
    snatch:function(e){run(e.w,.01,function(){dust(e.x0,e.z0,LOW?5:9,2.6);});run(e.w,e.l,function(f){var k=.35+f*f*.65;h.rim(e.x,e.z,e.r*k,"#ffb45a",.35+.5*f);put("shade",e.x,.1,e.z,e.r*k,Q.identity());});run(e.w+e.l,.01,function(){slam(e.x,e.z,e.r);});},
    bowl:function(e){var m=null,o0=h.who(e.id),C=[],an=o0&&o0.b&&o0.b.getObjectByName("w_anchor"),pr=an&&o0.b.getObjectByName("prop"),A=new V3(),B=new V3(),hx=e.x,hz=e.z,done={},bt=FX&&FX.trail(.75,.2,"#ffd08a","#d9772e");
      if(an){for(var i=0;i<18;i++){var c=o0.b.getObjectByName("w_chain"+(i<10?"0":"")+i);if(c)C.push(c);}C.push(an);bit(e.id,"wanchor","w_anchor",[.7071,0,0,.7071],3);
        /* 던질 때(.58~1초)는 모델의 닻을 잠깐 감추고 같은 모양의 닻을 몹까지 보냄. 무거운 몹은 1.8초에 한 번 더 내려침 */
        run(0,e.l,function(f){var t=f*e.l,u=-1,q=h.who(e.to),on;if(q&&t<(e.hv?9:1)){hx=q.o.position.x;hz=q.o.position.z;}
          if(t>.58&&t<1)u=e.hv?(t<.84?(t-.58)/.26:1-(t-.84)/.16):Math.min(1,(t-.58)/.26);else if(e.hv&&t>1.62&&t<2.1)u=t<1.8?(t-1.62)/.18:1-(t-1.8)/.3;
          on=u<0;C.forEach(function(b){b.scale.setScalar(on?1:.001);});
          if(!on&&hx!=null){pr.getWorldPosition(A);B.set(hx,e.hv?.5:q?h.mid(q):.7,hz);u=Math.max(0,Math.min(1,u));if(t<1&&t>.84&&!e.hv)u=1;P.copy(A).lerp(B,u);if(u<1)P.y+=Math.sin(u*Math.PI)*.35;h.iron(A.x,A.y,A.z,P.x,P.y,P.z,.1*(1-u));if(bt&&(t<.84||t>1.62&&t<1.8))bt.at(P.x,P.y,P.z);
            B.sub(A);put(G.wanchor?"wanchor":"mace",P.x,P.y,P.z,1.5,Q.setFromEuler(Eu.set(0,Math.atan2(B.x,B.z),0)));}
          [.84].concat(e.hv?[1.8]:[]).forEach(function(w){if(t>=w&&!done[w]){done[w]=1;if(e.hv)slam(hx,hz,1.7);else{if(FX){FX.wave(hx,hz,.3,1.7,.55,{h:.35,b:.9});for(var y_=0;y_<(LOW?2:5);y_++)FX.snow(hx+rn(.3),.6+R()*.4,hz+rn(.3),.55+R()*.4,.5+R()*.3,rn(2),1+R(),rn(2));}else h.ring(hx,hz,.2,1.3,.4,"#ffd9a0",.8);chips(hx,.8,hz,5,0,0,2,2.4,.06);}}});
          if(!e.hv&&t>1&&t<1.8&&q&&R()<.7)h.puff(q.o.position.x,h.mid(q),q.o.position.z,rn(.5),.2,rn(.5),.3,.3,.4,"#ffffff",.6);});
        if(!e.hv)run(e.l,.01,function(){slam(e.x,e.z,e.r);});return;}
      if(e.hv)return;run(0,e.l,function(f){m=h.who(e.to);var a=h.who(e.id);if(!m||!a||f>.99)return;if(f<.62){a.sock("sock_muzzle",P,.6,.5);h.rib(P.x,P.y,P.z,m.o.position.x,h.mid(m),m.o.position.z,.09,"#caa24a",.95,0);}if(R()<.7)h.puff(m.o.position.x,h.mid(m),m.o.position.z,rn(.5),.2,rn(.5),.3,.3,.4,"#ffffff",.6);});
      run(e.l*.6,e.l*.4,function(f){h.rim(e.x,e.z,e.r,"#ffb45a",.3+.5*f);});run(e.l,.01,function(){slam(e.x,e.z,e.r);flip("cut",e.x,.9,e.z,2.6,.34,warm());});},
    /* 통나무: 포 입에서 나온 작은 통나무(모델 안의 것)를 이어받아, 날면서 커지고 옆으로 돌아누워 구르기 시작 */
    /* 멧돼지의 쇠구슬(fx/boar_ball.glb): 포 입에서 낮게 나와 길 위를 세 번 튕김. 튕기는 때는 모델이 고개로 세는 때(1.24·1.60·1.96초)와 같음 */
    skip:function(e){needSkip();var st_=FX&&FX.trail(.5,.24,"#ffc873","#e8752c"),A=null,m=null,l=null,n=-1,N=e.p.length,T_=e.l+e.s*(N-1);
      run(e.w,.01,function(){var a=muz(e.id);if(!a)return;if(FX){FX.blast(a[0],a[1],a[2],.55,{smoke:LOW?1:2,snow:0,c:"#cfc4ba"});h.gust(a[0],a[2],1.6,1.6);return;}flip("burst",a[0],a[1],a[2],1.1,.26,warm());for(var i=0;i<3;i++)flip("puff",a[0]+rn(.2),a[1]+rn(.15),a[2]+rn(.2),.8+R()*.4,.55,{vx:rn(1),vz:rn(1),vy:.5,a:.75,c:"#cfc4ba",s:"#8f847c"});h.gust(a[0],a[2],1.6,1.6);});
      run(e.w,T_+.3,function(f,t){if(!A)A=muz(e.id)||[e.p[0][0],1,e.p[0][1]];if(!SB)return;if(!m){m=SB.L.filter(function(o){return !o.u_;})[0];if(!m){m=SB.g.clone();m.traverse(function(o){if(o.isMesh)o.castShadow=!LOW;});sc.add(m);SB.L.push(m);}}m.u_=SBn;m.visible=true;
        var i=t<e.l?0:Math.min(N,1+Math.floor((t-e.l)/e.s+1e-4)),a,b,k,x,y,z,r=.07+.13*Math.min(1,t/.3),w=1;
        if(i<N){a=i?[e.p[i-1][0],r,e.p[i-1][1]]:A;b=e.p[i];k=i?(t-e.l-(i-1)*e.s)/e.s:t/e.l;x=a[0]+(b[0]-a[0])*k;z=a[2]+(b[1]-a[2])*k;y=a[1]+(r-a[1])*k+Math.sin(k*3.1416)*(i?1-.25*i:.12);}
        else{a=e.p[N-1];b=e.p[N-2]||[A[0],A[2]];k=(t-T_)/.3;w=1-k*k;x=a[0]+(a[0]-b[0])*.3*k;z=a[1]+(a[1]-b[1])*.3*k;y=r*w;}
        if(i-1>n){n=i-1;b=e.p[Math.min(n,N-1)];a=l||[b[0],0,b[1]];var dx=b[0]-a[0],dz=b[1]-a[2],q=Math.hypot(dx,dz)||1;dx/=q;dz/=q;q=1.2-.18*n;if(FX){for(var y_=0;y_<(LOW?3:7);y_++){var g_=(y_/6-.5)*2.2,c_=Math.cos(g_),s_=Math.sin(g_),v_=(1.6+R()*2)*q;FX.snow(b[0],.25,b[1],(.45+R()*.45)*q,.5+R()*.35,(dx*c_-dz*s_)*v_,1.4+R()*1.6,(dz*c_+dx*s_)*v_);}FX.wave(b[0],b[1],.2,1.5*q,.55,{h:.3,b:.8});}else{flip("spray",b[0],.35,b[1],1.7*q,.36,{d:[dx*.7,.75,dz*.7]});dust(b[0],b[1],LOW?2:3,1.3*q);}chips(b[0],.2,b[1],LOW?3:6,dx,dz,2.8,2.6,.07);FX||h.ring(b[0],b[1],.2,1.3*q,.4,"#ffe2b0",.6);mark("dent",b[0],b[1],.8*q,0,2.4);}
        if(st_){if(w>.3)st_.at(x,y,z);}else if(l&&w>.3){h.rib(l[0],l[1],l[2],x,y,z,.26,"#ffb45c",.5*w,.24);h.rib(l[0],l[1],l[2],x,y,z,.1,"#fff0d0",.65*w,.16);}l=[x,y,z];m.position.set(x,y,z);m.rotation.x+=DT_*16;m.scale.setScalar(Math.max(.01,r/.044*w));});},
    log:function(e){var l=e.fl||.3,g=.12,A=null,y0=0,s0=.25;dust(e.x,e.z,LOW?4:8,2.4,null,e.w+l);run(e.w+l,.01,function(){h.quake&&h.quake(.12);});
      run(e.w,.01,function(){var m=muz(e.id);if(!m)return;for(var i=0;i<(LOW?3:6);i++)flip("puff",m[0]+rn(.3),m[1]+rn(.2),m[2]+rn(.3),1.1+R()*.5,.7,{vx:rn(1.2),vz:rn(1.2),vy:.7,a:.8,c:"#cfc4ba",s:"#8f847c"});flip("burst",m[0],m[1],m[2],1.3,.26,warm());h.gust(m[0],m[2],2.6,2);});
      run(e.w+g,l-g,function(f){var a=h.who(e.id);if(!A){if(!a)return;var b=a.b&&a.b.getObjectByName("log");if(b){b.getWorldPosition(P);A=[P.x,P.y,P.z];}else A=muz(e.id)||[e.x,1,e.z];y0=Math.atan2(e.x-A[0],e.z-A[2])+Math.PI/2;s0=b?.147*(a.sc||1)*(a.b.scale.x||1):.25;var d=e.a-y0;d=Math.atan2(Math.sin(d),Math.cos(d));this.d=Math.abs(d)>1.571?d-Math.sign(d)*Math.PI:d;}
        var k=f*f*(3-2*f),s=s0+(1.02-s0)*k;put("trunk",A[0]+(e.x-A[0])*f,A[1]+(.98-A[1])*f+Math.sin(f*Math.PI)*1.1,A[2]+(e.z-A[2])*f,s,Q.setFromEuler(Eu.set(f*3,y0+(this.d||0)*k,0)));});},
    /* 코끼리물범의 화차: 화살은 0.1초까지 모델의 뼈(arr..)가 밀어내고, 그 자리에서 이어받아 불꼬리를 끌며 갈라져 쫓음(arrcut.mjs 가 뼈 화살을 그때 숨김) */
    swarm:function(e){var a=muz(e.id,.3),u=h.who(e.id),bo=function(n){return u.b&&u.b.getObjectByName(n);};if(!a)return;
      if(bo("arr01")&&(e.to||[]).length){var OR=["01","06","11","04","07","10","02","09","12","03","05","08"],wp=function(n){var b=bo(n);if(!b)return null;b.getWorldPosition(P);return [P.x,P.y,P.z];};
        run(Math.max(0,e.w-.65),.65,function(){var p=R()<.35&&wp("spark");if(p)h.puff(p[0],p[1],p[2],rn(.5),.5,rn(.5),.09,.12,.3,"#ffc070",.9);});
        OR.forEach(function(n,i){var j=i%e.to.length,A=null,D=null,o=i*2.4,w=1.2+R(),b0=null;
          run(e.w+i*.08,.1,function(){var p=wp("arr"+n);if(!p)return;if(!b0){b0=p;h.puff(p[0],p[1],p[2],rn(.3),.5,rn(.3),.5,.4,.8,"#cfc4ba",.6);flip("puff",p[0],p[1],p[2],.8,.45,{vy:.5,a:.6,c:"#d8cec4",s:"#93887f"});}});
          fly("arrow",e.w+i*.08+.1,.86,function(f){var b=mobP(e.to[j],e.p[j][0],e.p[j][1]);if(!A){A=wp("arr"+n)||a;var g=b0||a,l;D=[A[0]-g[0],A[1]-g[1],A[2]-g[2]];l=Math.hypot(D[0],D[1],D[2])||1;D=D.map(function(v){return v/l*2.6;});}
            var k=f*(.62+.38*f),q=1-k,c=q*q*q,d=3*q*q*k,g2=3*q*k*k,z=k*k*k,cx=b[0]+Math.cos(o)*w*1.5,cy=b[1]+2.8+(i%4)*.5,cz=b[2]+Math.sin(o)*w*1.5;
            return [c*A[0]+d*(A[0]+D[0])+g2*cx+z*b[0],c*A[1]+d*(A[1]+D[1]+.6)+g2*cy+z*b[1],c*A[2]+d*(A[2]+D[2])+g2*cz+z*b[2]];},
            {s:1.5,tl:[.11,"#ffa23f",.5,.22],tr:function(x,y,z){var l=this.lp_||[x,y,z],m,r;for(m=0;m<(LOW?1:3);m++){r=(m+R())/3;h.puff(l[0]+(x-l[0])*r+rn(.05),l[1]+(y-l[1])*r+rn(.05),l[2]+(z-l[2])*r+rn(.05),rn(.2),.2,rn(.2),m?.2:.15,m?.42:.16,m?.75:.3,m?"#e4dcd4":"#ffa850",m?.4:.75);}this.lp_=[x,y,z];},end:function(x,y,z){if(FX){FX.blast(x+rn(.25),y+.1,z+rn(.25),.6+R()*.45,{smoke:i%3?0:1,snow:i%2,c:"#cbc3c4"});return;}flip("fire",x,y+.1,z,1.3,.5,{c:"#ffe0a0",s:"#e2602a",rot:0});chips(x,y,z,3,0,0,2,2,.05,EM);}});});return;}
      (e.to||[]).forEach(function(id,i){var o=i*2.4,w=1.1+R()*.9;fly("arrow",e.w+i*.06,e.fl,function(f){var b=mobP(id,e.p[i][0],e.p[i][1]),q=arc(a,b,3.2+(i%4)*.5)(f*f*(1.6-.6*f)),s=Math.sin(f*Math.PI)*w;q[0]+=Math.cos(o)*s;q[2]+=Math.sin(o)*s;return q;},{s:1.7,tl:[.1,"#ffa23f",.5,.18],tr:function(x,y,z){h.puff(x,y,z,rn(.15),.15,rn(.15),.17,.25,.6,R()<.5?"#ffb060":"#e9e2dc",.65);},end:function(x,y,z){if(FX){FX.blast(x+rn(.25),y+.1,z+rn(.25),.6+R()*.45,{smoke:i%3?0:1,snow:i%2,c:"#cbc3c4"});return;}flip("fire",x,y+.1,z,1.3,.5,{c:"#ffe0a0",s:"#e2602a",rot:0});chips(x,y,z,3,0,0,2,2,.05,EM);}});});},
    /* 용 기사의 전탄 발사: 열린 덮개의 발사구 26곳(모델 json 의 missiles: 때, 몸 기준 자리와 방향)에서 차례로 나가 저마다 크게 휘어 내리꽂힘.
       규칙이 맞히는 열 발은 정해진 때에 닿고, 나머지는 같은 몹 둘레에 떨어지는 보이기만 하는 발 */
    volley:function(e){var a=h.who(e.id);if(!a||!e.to.length)return;var ML=a.m&&a.m.L&&a.m.L.missiles,N=ML&&ML.length||e.to.length,n=e.to.length,T0=ML&&ML.length?ML[0].t:0,used={},SH=[],i,k;
      function pod(q){if(!ML||!a.b)return null;var m0=ML[q],v0;P.fromArray(m0.pos);a.b.localToWorld(P);v0=[P.x,P.y,P.z];D.fromArray(m0.dir).transformDirection(a.b.matrixWorld);v0.d=[D.x,D.y,D.z];return v0;}
      function side(i){var r=a.o.rotation.y,k=i%2?-1:1,m=muz(e.id,.9)||[a.o.position.x,3,a.o.position.z];return [m[0]+Math.cos(r)*k,m[1],m[2]-Math.sin(r)*k];}
      for(i=0;i<n;i++){k=Math.floor(i*N/n);used[k]=1;SH.push({q:k,i:i,t1:e.w+e.fl+i*.06,ox:0,oz:0});}
      if(ML&&!LOW)for(k=0,i=0;k<N;k++)if(!used[k]){var g=k*2.4;SH.push({q:k,i:i%n,x:1,t1:e.w+e.fl+.05+i*.045,ox:Math.cos(g)*(.8+k%3*.4),oz:Math.sin(g)*(.8+k%3*.4)});i++;}
      kit("mecha_missile",26);var ms=KT.mecha_missile&&KT.mecha_missile.length?1:0;SH.forEach(function(o,i){var A=null,id=e.to[o.i],d0=e.w+(ML?ML[o.q].t-T0:o.i*.06),yw=0,sd=(i%2?-1:1)*(1.2+(i%5)*.55),up=2.6+(i%3)*.8;
        run(d0,.05,function(){if(A)return;A=pod(o.q)||side(i);yw=a.o.rotation.y;var q=A.d||[0,.4,0];flip("puff",A[0],A[1],A[2],.9,.5,{vy:.3,a:.6,c:"#e6ded6",s:"#8d8580"});for(var j=0;j<(LOW?1:2);j++)h.puff(A[0],A[1],A[2],q[0]*1.4+rn(.5),q[1]*1.4+rn(.4),q[2]*1.4+rn(.5),.32,.7,.7,"#d8d0ca",.55);});
        fly(ms?"mecha_missile0":"missile",d0+.02,o.t1-d0-.02,function(f){if(!A){A=pod(o.q)||side(i);yw=a.o.rotation.y;}var b=mobP(id,e.p[o.i][0],e.p[o.i][1]);b=[b[0]+o.ox,o.x?.15:b[1],b[2]+o.oz];
          var k=f*(.45+.55*f),q=1-k,c=q*q*q,u=3*q*q*k,v=3*q*k*k,z=k*k*k,X=Math.cos(yw),Z=-Math.sin(yw),
            c1=A.d?[A[0]+A.d[0]*3+X*sd*.35,A[1]+A.d[1]*3+up*.45,A[2]+A.d[2]*3+Z*sd*.35]:[A[0]+X*sd,A[1]+up,A[2]+Z*sd],c2=[b[0]+X*sd*1.5,b[1]+up+1.4,b[2]+Z*sd*1.5];
          return [c*A[0]+u*c1[0]+v*c2[0]+z*b[0],c*A[1]+u*c1[1]+v*c2[1]+z*b[1],c*A[2]+u*c1[2]+v*c2[2]+z*b[2]];},
          {s:ms?(o.x?2.5:3):1,sh:.3,tl:[.2,"#ff9f45",.5,.16],tr:function(x,y,z){var l=this.lp_||[x,y,z],n=LOW?1:3,m,r;for(m=0;m<n;m++){r=(m+R())/n;h.puff(l[0]+(x-l[0])*r,l[1]+(y-l[1])*r,l[2]+(z-l[2])*r,rn(.25),.15,rn(.25),.26,.62,.75,"#ddd6d0",.5);}this.lp_=[x,y,z];},
           end:function(x,y,z){if(o.x){if(FX)FX.blast(x,y+.2,z,.6+R()*.35,{smoke:0,c:"#d6d0d0"});return;}if(FX){FX.blast(x+rn(.3),y+.25,z+rn(.3),1.05+R()*.75,{smoke:i%2?0:LOW?1:2,c:i%4?"#d6d0d0":"#b5aeb2"});h.gust(x,z,1.7,1.4);mark("scorch",x,z,1.5+R()*.6,R()*6,2.5);return;}flip("fire",x,y+.2,z,2,.55,{c:"#ffe2ac",s:"#d9622c",rot:0});flip("puff",x,y+.5,z,2.1,.8,{vy:.9,a:.7,c:"#d8d0cb",s:"#80787a"});chips(x,y,z,LOW?3:7,0,0,3,3.4,.08,EM);h.gust(x,z,1.7,1.4);mark("scorch",x,z,1.7,R()*6,2.5);}});});},
    /* 용심포 준비: 겨눈 쪽으로 돌고 가슴에 하늘색 빛이 천천히 모임 */
    gath:function(e){var a=h.who(e.id);if(!a)return;if(e.a!=null)run(0,e.w+.1,function(){h.face&&h.face(a,e.a);});if(!FX)return;
      run(.5,e.w-.4,function(f){var q=muz(e.id);if(!q)return;var g=f*f*(3-2*f);FX.glow(q[0],q[1],q[2],.4+1.7*g,.75*g);if(R()<dtN()*(LOW?14:30)){var u=rn(1.3),v=rn(1.1),w=rn(1.3),k=2.6;h.puff(q[0]+u,q[1]+v,q[2]+w,-u*k,-v*k,-w*k,.12,-.05,.36,R()<.5?"#d8f5ff":"#7fd6ff",.85,0);}});},
    /* 용심포: 가슴에 빛이 모이고, 빛기둥 끝이 가까운 땅에서 먼 끝까지 훑음. 지나간 자리에 달아오른 띠 */
    lance:function(e){var a=h.who(e.id);if(!a)return;var X=Math.sin(e.a),Z=Math.cos(e.a),n=0,sm=function(f){return f<.12?f/.12:f>.9?(1-f)/.1:1;};
      
      if(FX){   /* 모이는 빛 → 빛기둥 → 녹은 길. 끝이 닿는 곳에서 얼음 조각과 김이 튐 */
        var T0=e.st+.25,sc_=0,cp=0,pp=0;run(e.w,T0+.3,function(f,t){if(!sc_){sc_=1;FX.scar(e.x+X*.6,e.z+Z*.6,e.a,e.l+.6,2.5,e.st,4.2);}
          var g=Math.min(1,t/e.st),r=1+g*(e.l-1),x=e.x+X*r,z=e.z+Z*r,q=muz(e.id),o=Math.min(1,t/.16)*Math.max(0,Math.min(1,(T0+.3-t)/.4));if(!q)return;a.o.rotation.y=a.ry=e.a;o=o*o*(3-2*o);
          FX.beam(q[0],q[1],q[2],x,.15,z,1.5+1.5*o,o);FX.glow(q[0]+X*.15,q[1],q[2]+Z*.15,2.5+.12*Math.sin(t*9),.95*o);FX.glow(x,.45,z,3.4+.2*Math.sin(t*11),.8*o);
          if(g<1&&t>cp){cp=t+(LOW?.09:.045);chips(x,.3,z,LOW?1:3,X,Z,4.4,4.6,.085,["#eaf6ff","#6fa4ee"]);flip("spray",x+rn(.4),.5,z+rn(.4),1.3+R()*.9,.26+R()*.14,{d:[X*.5+rn(.7),.9,Z*.5+rn(.7)],c:"#ffffff",s:"#8fc8f6"});}
          if(t>pp&&t<e.st+.2){pp=t+(LOW?.12:.06);var b=Math.max(.6,r-R()*3.5);flip("puff",e.x+X*b+rn(.8),.5,e.z+Z*b+rn(.8),.9+R()*.9,.9+R()*.6,{vy:1.3+R()*.8,vx:rn(.5),vz:rn(.5),gs:.8,a:.5,c:"#ffffff",s:"#b9cdf0"});}});
        for(var j=0;j<(LOW?5:12);j++)(function(j){run(e.w+e.st*(.2+j/12)+.5+R()*.5,.01,function(){var b=1+R()*(e.l-1)*Math.min(1,j/8+.2);flip("puff",e.x+X*b+rn(1),.4,e.z+Z*b+rn(1),.7+R()*.6,1.1+R()*.5,{vy:.8+R()*.5,gs:.7,a:.34,c:"#ffffff",s:"#c3d3f2"});});})(j);
        run(e.w,.01,function(){h.quake&&h.quake(.12);});return;}
      run(e.w,e.st+.25,function(f,t){var g=Math.min(1,t/e.st),r=1+g*(e.l-1),x=e.x+X*r,z=e.z+Z*r,o=sm(f),q=muz(e.id);if(!q)return;a.o.rotation.y=a.ry=e.a;
        h.rib(q[0],q[1],q[2],x,.2,z,1.62,"#ffb765",.3*o,0);h.rib(q[0],q[1],q[2],x,.2,z,1.12,"#3fc3ff",.72*o,0);h.rib(q[0],q[1],q[2],x,.2,z,.72,"#a6e8ff",.8*o,0);h.rib(q[0],q[1],q[2],x,.2,z,.36,"#ffffff",.97*o,0);h.rim(x,z,1.5,"#7fd8ff",.7*o);
        for(;n<r&&g<1;n+=LOW?1.7:1.15){mark("melt",e.x+X*n,e.z+Z*n,2.7,R()*6.28,3.2,{a:.85,c:"#ffb866",s:"#b5481c",y:.05});flip("fire",e.x+X*n+rn(.5),.7,e.z+Z*n+rn(.5),1.6+R()*.6,.6,{c:"#fff0c0",s:"#ff7a2a",rot:0});chips(e.x+X*n,.3,e.z+Z*n,LOW?1:3,X,Z,3,3.6,.07,EM);}});
      run(e.w,.01,function(){h.quake&&h.quake(.12);});},
    maul:function(e){var U=h.who(e.id),bl=U&&U.b&&U.b.getObjectByName("ball");
      /* 모델의 철퇴를 그대로 따라감: 쇠공 뒤로 부드러운 꼬리, 바깥으로 밀려나는 눈보라, 땅에 떨어질 때 한 번 쿵 */
      if(bl&&U.n.indexOf("tw_bulga")===0){var l=null,lo=null,q1=FX&&FX.trail(.6,.17,"#ffcf8a","#dd7428"),q2=FX&&FX.trail(1.7,.42,"#ffffff","#93aeea",2);run(e.w-.27,.76,function(f){if(!bl.parent)return;bl.getWorldPosition(P);var x=P.x,y=P.y,z=P.z,g=Math.atan2(x-e.x,z-e.z),r=Math.hypot(x-e.x,z-e.z),R_=Math.max(r,e.r*.94),o=[e.x+Math.sin(g)*R_,e.z+Math.cos(g)*R_],k=Math.sin(Math.min(1,f*1.1)*3.1416);
          if(FX){if(k>.05){q1.at(x,y,z,Math.min(1,k*1.6));q2.at(o[0],.5,o[1],Math.min(1,k*1.3));}}else if(l&&k>0){h.rib(l[0],l[1],l[2],x,y,z,.46,"#ffcf8e",.36*k,.24);h.rib(l[0],l[1],l[2],x,y,z,.2,"#fff3dc",.6*k,.16);h.rib(lo[0],.35,lo[1],o[0],.35,o[1],.9,"#eef4ff",.4*k,.3);}
          l=[x,y,z];lo=o;for(var i=0;i<(LOW?1:2);i++)if(R()<dtN()*40){var q=r+(R_-r)*R();if(FX){FX.snow(e.x+Math.sin(g)*q,.35,e.z+Math.cos(g)*q,.6+R()*.5,.6,Math.sin(g)*2.2,.7,Math.cos(g)*2.2);continue;}flip("puff",e.x+Math.sin(g)*q,.35,e.z+Math.cos(g)*q,.8+R()*.5,.45,{vx:Math.sin(g)*1.6,vz:Math.cos(g)*1.6,vy:.5,a:.8*k});}if(R()<dtN()*24)chips(o[0],.25,o[1],2,Math.sin(g),Math.cos(g),2.4,2.2,.07);});
        run(e.w+.51,.01,function(){bl.getWorldPosition(P);var x=P.x,z=P.z;dust(x,z,LOW?4:8,1.6);mark("dent",x,z,1.2,0,3);h.quake&&h.quake(.1);});return;}
      var L0=null;run(e.w-.1>0?e.w-.1:0,e.l+.15,function(f,t){var a=h.who(e.id);if(!a)return;var g=e.a+f*6.283;a.o.rotation.y=a.ry+Math.sin(Math.min(1,f*1.02)*1.5708)*6.283;var r=e.r*(.55+.45*Math.sin(Math.min(1,f*3)*1.57))*.86,x=e.x+Math.sin(g)*r,z=e.z+Math.cos(g)*r,y=.75+Math.sin(f*Math.PI)*.35,i;a.sock("sock_muzzle",P,.6,.5);var px=P.x,py=P.y,pz=P.z;for(i=0;i<9;i++){var q=i/9,p=(i+1)/9;h.rib(px+(x-px)*q,py+(y-py)*q-Math.sin(q*3.14)*.25,pz+(z-pz)*q,px+(x-px)*p,py+(y-py)*p-Math.sin(p*3.14)*.25,pz+(z-pz)*p,i%2?.26:.14,i%2?"#e8b45a":"#4a4f60",1,0);}
        put("mace",x,y,z,1.45,Q.setFromEuler(Eu.set(t*9,g,0)));if(L0)h.rib(L0[0],y,L0[1],x,y,z,.7,"#ffd9a0",.45,.22);L0=[x,z];if(R()<dtN()*30)flip("puff",x,.4,z,1,.45,{vy:.5,a:.8});});},
    eat:function(e){run(e.w,.55,function(f){var a=h.who(e.id),m=h.who(e.to);if(!a||!m)return;var x=m.o.position.x,y=h.mid(m),z=m.o.position.z,X=a.o.position.x,Y_=1.2,Z_=a.o.position.z;for(var i=0;i<2;i++){var q=R();h.puff(x+rn(.4),y+rn(.4),z+rn(.4),(X-x)*2.2,(Y_-y)*2.2,(Z_-z)*2.2,.2,-.1,.42,q<.5?"#cfe6ff":"#ffd08a",.9);}});},
    repay:function(e){var sx=Math.sin(e.a),sz=Math.cos(e.a);fly("lance",e.w,.34,function(f){return [e.x+sx*(1+(e.r-1)*f),2-f,e.z+sz*(1+(e.r-1)*f)];},{s:1.5,stay:.7,tr:function(x,y,z){h.puff(x,y,z,rn(.4),.3,rn(.4),.35,.5,.4,"#ffe6c0",.7);},end:function(x,y,z){slam(x,z,1.2);}});for(var i=1;i<6;i++)flip("spray",e.x+sx*e.r*i/6,.7,e.z+sz*e.r*i/6,1.5,.3,warm({w:e.w+i*.05,d:[sx,.35,sz]}));for(i=1;i<8;i++)mark("drag",e.x+sx*e.r*i/7.5,e.z+sz*e.r*i/7.5,2.1,e.a,2.4,{w:e.w+i*.04});},
    fence:function(e){var a_=h.who(e.id);if(a_&&FN&&a_.n.indexOf("tw_porb")===0){
        /* 가시 요새: 발사대 셋에서 가시가 하나씩 날아가 꽂히고, 그 자리에서 울타리로 벌어짐 */
        e.p.forEach(function(o,j){var m=null,s0=null,F_=e.fl,v=new V3(),dn=new V3(0,-1,0),mz=PMZ[j%3],hit=0,br=0;
          run(e.w+j*.18,F_+e.l+1,function(f,t){if(!m){m=fenOf();if(!m)return;}m.u_=FNn;m.o.visible=true;
            if(!s0){var c=Math.cos(a_.o.rotation.y),d=Math.sin(a_.o.rotation.y),k=a_.o.scale.x;s0=[a_.o.position.x+(mz[0]*c+mz[2]*d)*k,a_.o.position.y+mz[1]*k,a_.o.position.z+(mz[2]*c-mz[0]*d)*k];flip("puff",s0[0],s0[1],s0[2],.9,.5,{vy:.8,a:.7});}
            if(t<F_){var g=t/F_,H=4.2,x=s0[0]+(o[0]-s0[0])*g,y=s0[1]*(1-g)+Math.sin(g*Math.PI)*H,z=s0[2]+(o[1]-s0[2])*g;v.set(o[0]-s0[0],-s0[1]+Math.cos(g*Math.PI)*Math.PI*H,o[1]-s0[2]).normalize();m.o.quaternion.setFromUnitVectors(dn,v);m.o.position.set(x,y,z);m.o.scale.setScalar(1.5);fenAt(m,"plant",0);if(R()<DT_*40)h.puff(x,y,z,rn(.2),.2,rn(.2),.2,.05,.5,"#f2e6d4",.6);return;}
            t-=F_;m.o.position.set(o[0],0,o[1]);m.o.rotation.set(0,o[2]||0,0);
            if(!hit){hit=1;dust(o[0],o[1],LOW?5:9,2.6);chips(o[0],.3,o[1],LOW?4:9,0,0,2.8,3.2,.09);mark("crack",o[0],o[1],2.8,R()*6,3);h.gust(o[0],o[1],3,1.8);}
            if(t<1.2)fenAt(m,"plant",t);else if(t<e.l)fenAt(m,"stand",(t-1.2)%3);else{if(!br){br=1;chips(o[0],.6,o[1],LOW?4:9,0,0,2.4,2.6,.1,["#e9d9c2","#8a6a4c"]);dust(o[0],o[1],LOW?3:6,1.8);}fenAt(m,"break",Math.min(.99,t-e.l));}});});return;}
      var a=muz(e.id,.3);if(!a)return;e.p.forEach(function(o,j){for(var i=0;i<(LOW?6:9);i++)(function(i){var g=i/(LOW?6:9)*6.283+j,r=i?1.25:0,x=o[0]+Math.sin(g)*r,z=o[1]+Math.cos(g)*r;fly("stake",e.w+j*.15+R()*.08,e.fl,function(f){return [a[0]+(x-a[0])*f,Math.max(-.1,a[1]*(1-f)+Math.sin(f*Math.PI)*4.4-.1*f),a[2]+(z-a[2])*f];},{s:.8+R()*.3,up:1,stay:e.l,end:function(){chips(x,.3,z,3,0,0,2.4,2.6,.07);flip("puff",x,.4,z,.9,.45,{vy:.4,a:.8});}});})(i);});},
    arms:function(e){var B_=h.who(e.id);if(KA&&B_&&B_.n.indexOf("tw_krak")===0){reach(e);return;}(e.to||[]).forEach(function(id,i){var x=e.p[i][0],z=e.p[i][1],o=i*1.7;run(e.w+i*.05,e.l,function(f,t){var m=h.who(id);if(m&&m.o){x=m.o.position.x;z=m.o.position.z;}var g=Math.min(1,t/.22)*Math.min(1,(e.l-t)/.3),q=1+.07*Math.sin(t*11.4);put("arm",x,.02,z,(.72+(m?Math.min(.9,m.h*.24):0))/q,Q.setFromEuler(Eu.set(0,o+t*.5,0)),Math.max(.05,g)*1.1*q);if(t<.05){dust(x,z,3,1.6);mark("crack",x,z,2.4,o,2.4);}});});},
    spring:function(e){var o_=h.who(e.id);if(o_&&o_.n.indexOf("tw_monk")===0){
        /* 온천 지기: 삽날 물구멍에서 따뜻한 물줄기가 0.64초 동안 길로 뻗어 웅덩이를 채움 */
        var mz=null,st=.4;run(e.w,1.06,function(f,t){if(t<.66||!mz){o_.sock("sock_muzzle",P,.2,.6);if(!mz)mark("ripple",P.x,P.z,1.2,R()*6,1.6,{a:.7});mz=[P.x,P.y,P.z];}var n=LOW?7:12,g1=Math.min(1,t/st),g0=Math.max(0,(t-.64)/st),A=arc(mz,[e.x,.18,e.z],1.9),p=A(g0),q,i;
          if(FX){var L_=[];for(i=0;i<=8;i++)L_.push(A(g0+(g1-g0)*i/8));FX.ribbon(L_,.72,1,"#8fe0e6","#2f9fb4",1,1);}else for(i=1;i<=n;i++){q=A(g0+(g1-g0)*i/n);h.rib(p[0],p[1],p[2],q[0],q[1],q[2],.34,"#63c3cf",.55,0);h.rib(p[0],p[1],p[2],q[0],q[1],q[2],.16,"#eafcff",.9,0);p=q;}
          if(t<.64&&R()<DT_*30){flip("puff",mz[0]+rn(.2),mz[1]+.15,mz[2]+rn(.2),.5,.6,{vy:1.1,a:.45});}q=A((g0+g1)*.5+rn(.3)*(g1-g0));if(R()<DT_*26)h.puff(q[0],q[1]+.2,q[2],rn(.2),.9,rn(.2),.22,.3,.8,"#ffffff",.45);
          if(FX&&g1>=1&&R()<DT_*30)FX.snow(e.x+rn(.7),.4,e.z+rn(.7),.7+R()*.5,.7,rn(1.4),1.5+R(),rn(1.4),"#eefcff");if(g1>=1&&R()<DT_*34){flip("drop",e.x+rn(.7),.5,e.z+rn(.7),.9,.34,{c:"#f2feff",s:"#6cc4d0",rot:0});flip("puff",e.x+rn(.9),.5,e.z+rn(.9),1,.7,{vy:1.3,a:.6});}});
        run(e.w+st,.01,function(){flip("spray",e.x,.6,e.z,2.6,.5,{d:[0,1,0]});FX?FX.wave(e.x,e.z,.3,e.r*1.5,.8,{h:.35,c:"#a8ecf0",b:1}):h.ring(e.x,e.z,.3,e.r*1.3,.7,"#ffe6bd",.7);});
        [0,.35,.7].forEach(function(w){run(3+w*.6,.01,function(){h.ring(e.x,e.z,e.r*1.9,e.r*.8,.6,"#ffd9a0",.4);});});return;}
      var a=muz(e.id);if(!a)return;fly("ember",e.w,e.fl,arc(a,[e.x,.2,e.z],1.6),{s:2,end:function(){flip("spray",e.x,.6,e.z,2.6,.5,warm({d:[0,1,0]}));dust(e.x,e.z,6,2,W);}});},
    organ:function(e){var a=h.who(e.id);if(a&&a.n.indexOf("tw_orga")===0){run(e.w,.01,function(){a.orT=0;h.gust(e.x,e.z,e.r,1.6);h.quake&&h.quake(.1);});
        for(var j=0;j<(LOW?3:4);j++)(function(j){run(e.w+j*.2,.01,function(){h.ring(e.x,e.z,1,e.r*(1-j*.06),1.7,j%2?"#ffe9c4":"#fff6e4",.8-j*.12);});})(j);run(e.w,.01,function(){for(var i=0;i<(LOW?6:12);i++){var q=i/(LOW?6:12)*6.283;dust(e.x+Math.cos(q)*2.1,e.z+Math.sin(q)*2.1,1,1.8);}});return;}
      for(var i=0;i<3;i++)(function(i){run(e.w+i*.16,.01,function(){h.ring(e.x,e.z,.6,e.r,1.1,i%2?"#ffd9a0":"#ffb45a",.75);});})(i);run(e.w,.01,function(){h.gust(e.x,e.z,e.r,1.6);h.quake&&h.quake(.1);});},
    tempo:function(e){var C=["#ffd27a","#ff9a4a","#8fe0a0","#fff3dc"][e.n],o=h.who(e.id),bq=FX&&FX.trail(.34,.5,C,C);
      if(o&&o.n==="tw_crnb"&&o.seg){var B=[[0,.62,.84,1],[.95,1.1,1.9,2.08],[2,2.15,3.05,3.3],[3.2,3.42,4.05,4.6]][e.n],px=null;o.seg("attack",B[0],B[3]);   /* 박자마다 지휘 동작의 그 토막만. 지휘봉 끝이 부드러운 빛줄을 남김 */
        run(B[1]-B[0],B[2]-B[1],function(){var a=muz(e.id);if(!a)return;if(bq){bq.at(a[0],a[1],a[2]);FX.glow(a[0],a[1],a[2],.7,.6,C);}else if(px)h.rib(px[0],px[1],px[2],a[0],a[1],a[2],.11,C,.8,.45);px=a;if(R()<.5)h.puff(a[0],a[1],a[2],rn(.3),.3,rn(.3),.16,.05,.6,C,.8);});}FX?FX.wave(e.x,e.z,.5,e.r,1.1,{h:.4,c:C,b:1.5}):h.ring(e.x,e.z,.5,e.r,.9,C,.7);if(e.n===2)for(var i=0;i<10;i++)h.puff(e.x+rn(e.r*.7),.4,e.z+rn(e.r*.7),0,1.1,0,.16,.05,1,"#a8f0b8",.85);},
    eyes:function(e){h.ring(e.x,e.z,.5,e.r,1.2,"#ffd27a",.6);var a=muz(e.id,.8);if(a)(e.to||[]).forEach(function(id,i){var W_=e.on?e.on[i]:e.w+i*.05,A=null,GB=e.on&&h.who(e.id),gb=GB&&GB.b&&GB.b.getObjectByName("g"+[7,8,6,9,5,10,4,11][i]);fly("eyem",W_,.5,function(f){if(gb&&!A){gb.getWorldPosition(P);A=a=[P.x,P.y,P.z];}var m=h.who(id),b=m?[m.o.position.x,m.o.position.y+m.h*1.25+.35,m.o.position.z]:a;return arc(A||a,b,A?.8:1.6)(f);},{s:1.1,up:1,tl:A||gb?[.1,"#ffd27a",.4,.25]:null});run(W_+.5,e.l-.6,function(f,t){var m=h.who(id);if(m)put("eyem",m.o.position.x,m.o.position.y+m.h*1.25+.35+Math.sin(t*2.4+i)*.05,m.o.position.z,1.1*Math.min(1,(1-f)*6),Q.setFromEuler(Eu.set(-.5,Math.sin(t*1.3+i)*.35,0)));});});},
    /* ── 신화와 히든 ── */
    strip:function(e){var n=Math.max(1,e.p.length-1);e.p.forEach(function(o,i){var w=e.w+i/n*e.fl;if(i%2===0){if(FX){mark("melt",o[0],o[1],3,R()*6.28,e.l,{w:w,a:.72,c:"#8d6f86",s:"#4a3f66",y:.05});FX.blast(o[0],.5,o[1],1.3,{w:w,smoke:1,snow:LOW?0:1});return;}mark("melt",o[0],o[1],3.2,R()*6.28,e.l,{w:w,a:.85,c:"#ffb866",s:"#b5481c",y:.05});flip("fire",o[0],.9,o[1],2.4,.8,{w:w+.05,c:"#ffe6b0",s:"#e2602a",rot:0,vy:.5});}});
      /* 꼬리 분사구에서 땅까지 이어지는 불길: 굵은 띠가 아래로 흐르며 번지고, 닿은 자리에서 불꽃과 불티가 옆으로 퍼짐 */
      var a=h.who(e.id),lx=null,lz,ly;run(e.w,e.fl,function(f){if(!a)return;a.sock("sock_nozzle",P,.9,-.6);var x=P.x,y=P.y,z=P.z,o=along2(e.p,f),d=Math.hypot(o[0]-x,o[1]-z)||1;
        if(FX){var L_=[],i_,k_;for(i_=0;i_<7;i_++){k_=i_/6;L_.push([x+(o[0]-x)*k_,y+(.2-y)*k_*(.55+.45*k_),z+(o[1]-z)*k_]);}FX.ribbon(L_,2,1,null,null,3,5);FX.glow(x,y,z,.9,.7,"#ffb14a");for(i_=0;i_<(LOW?1:2);i_++)if(R()<DT_*50)FX.lobe(o[0]+rn(.6),.5+R()*.4,o[1]+rn(.6),.7+R()*.7,.4+R()*.3,{h:1,vx:rn(2.4),vy:1.4+R(),vz:rn(2.4),gs:.8});if(R()<.7)chips(o[0],.3,o[1],LOW?1:3,rn(1),rn(1),2.6,2.8,.06,EM);return;}
        for(var j=0;j<(LOW?2:5);j++){var k=R(),q=k*k*.4+k*.6;flip("fire",x+(o[0]-x)*q+rn(.12+.3*k),y+(.3-y)*q+rn(.1),z+(o[1]-z)*q+rn(.12+.3*k),.55+1.25*k,.24+.2*k,{c:k<.35?"#fff0c8":"#ffd08a",s:"#e2602a",vx:(o[0]-x)/d*2.2,vz:(o[1]-z)/d*2.2,vy:-1.4*(1-k)});}
        h.rib(x,y,z,o[0],.25,o[1],.24,"#ff9a3c",.42,.1);h.rib(x,y,z,o[0],.25,o[1],.09,"#fff0c8",.7,.08);
        if(lx!=null){h.rib(lx,.2,lz,o[0],.2,o[1],.34,"#ff8a34",.5,.7);h.rib(lx,ly,lz,x,y,z,.05,"#ffb648",.6,.4);}lx=o[0];lz=o[1];ly=y;
        if(R()<.7)chips(o[0],.3,o[1],LOW?1:3,rn(1),rn(1),2.6,2.8,.06,EM);if(R()<.35)flip("puff",o[0]+rn(.5),.7,o[1]+rn(.5),1,.8,{c:"#d9cfd8",s:"#8b7f92",vy:1.2,a:.5});});},
    breath:function(e){flame(e.id,e.w,e.l,function(f){var g=e.a+e.d*Math.min(1,f*1.04);return [e.x+Math.sin(g)*e.r*.92,.25,e.z+Math.cos(g)*e.r*.92];});
      run(e.w,e.l,function(f){var a=h.who(e.id);if(!a)return;var g=e.a+e.d*Math.min(1,f*1.04),sx=Math.sin(g),sz=Math.cos(g),o=mouth(a),b=o||muz(e.id)||[e.x,1.4,e.z],i,n=LOW?2:4;if(o&&DF){n=0;for(i=0;i<(LOW?1:2);i++)if(R()<.6){var u=e.r*(.55+R()*.42);flip("fire",e.x+sx*u+rn(.9),.6+R()*.5,e.z+sz*u+rn(.9),1.3+R()*.9,.5,{c:"#fff0c0",s:R()<.5?"#ff8a30":"#d8481c",vy:.9,rot:0});}}   /* 불길이 닿는 땅에서만 불꽃이 피어남 */
        for(i=0;i<n;i++){var q=R(),v=e.r/.62*(.75+R()*.3);flip("fire",b[0]+sx*.5,b[1],b[2]+sz*.5,.8+R()*.5,.62,{d:null,vx:sx*v+sz*rn(1.6),vz:sz*v-sx*rn(1.6),vy:-b[1]/.7,gs:2.2,c:q<.5?"#fff0c0":"#ffd080",s:q<.5?"#ff8a30":"#d8481c"});}
        if(R()<.5){var r=e.r*(.35+R()*.6);h.puff(e.x+sx*r,.3,e.z+sz*r,rn(.4),1.2,rn(.4),.5,.6,1,"#f4ece6",.45);if(R()<.4)mark("melt",e.x+sx*r,e.z+sz*r,2.6,R()*6,4,{a:.7,c:"#ffb866",s:"#b5481c",y:.05});}});},
    orbit:function(e){run(e.w,e.l,function(f){var a=h.who(e.id);if(!a)return;var x=a.o.position.x,y=a.o.position.y+.8,z=a.o.position.z;if(a.n.indexOf("tw_phnx")===0){for(var j=0;j<(LOW?2:5);j++)if(LOW||R()<DT_*45){a.sock("sock_tail"+(LOW?Math.floor(R()*5):j),P,1.6,-1.5);h.puff(P.x+rn(.12),P.y+rn(.12),P.z+rn(.12),rn(.25),-.7,rn(.25),.17+R()*.1,.01,1.7,R()<.6?"#ffd27a":"#ffa45a",.85,.1);}if(R()<DT_*6){a.sock("sock_tail"+Math.floor(R()*5),P,1.6,-1.5);x=P.x;y=P.y;z=P.z;fly("plume",0,1.8,function(x,y,z,o){return function(f){return [x+Math.sin(f*5+o)*.5,y*(1-f)+.1,z+Math.cos(f*4+o)*.4];};}(x,y,z,R()*6),{s:.8,stay:.8});}return;}for(var i=0;i<(LOW?1:3);i++)h.puff(x+rn(.7),y+rn(.4),z+rn(.7),rn(.4),-1.1,rn(.4),.2+R()*.12,.02,1.9,R()<.5?"#ffd27a":"#ff8a4a",.95,.1);if(R()<.18)fly("plume",0,1.6,function(x,y,z,o){return function(f){return [x+Math.sin(f*5+o)*.5,y*(1-f)+.1,z+Math.cos(f*4+o)*.4];};}(x,y,z,R()*6),{s:.9,stay:.8});});},
    wave:function(e){var g=h.who(e.id);
      if(g&&g.b&&g.b.getObjectByName("sock_m8")){e.p.forEach(function(o,i){run(e.w+i*.15,.01,function(){if(this.g)return;this.g=1;var s=g.b.getObjectByName("sock_m"+(i+1)),v=new V3(),dx=o[0]-e.x,dz=o[1]-e.z,l=Math.hypot(dx,dz)||1;s.getWorldPosition(v);flip("burst",v.x,v.y,v.z,1.1,.26,warm());flip("puff",v.x+dx/l*.4,v.y+.2,v.z+dz/l*.4,1.1,.7,{vx:dx/l*2,vz:dz/l*2,vy:.8,a:.8});h.quake&&h.quake(.05);});});return;}
      var a=muz(e.id)||[e.x,1.6,e.z];e.p.forEach(function(o,i){var dx=o[0]-e.x,dz=o[1]-e.z,l=Math.hypot(dx,dz)||1;flip("burst",a[0]+dx/l*.6,a[1]+.2,a[2]+dz/l*.6,1.5,.26,warm({w:e.w+i*.13}));flip("puff",a[0]+dx/l,a[1]+.4,a[2]+dz/l,1.3,.6,{w:e.w+i*.13,vx:dx/l*2,vz:dz/l*2,vy:.8,a:.8});});},
    six:function(e){e.p.forEach(function(o,i){var q=e.q[i],b=i?e.q[i-1]:[2*o[0]-q[0],2*o[1]-q[1]],yaw=Math.atan2(q[0]-b[0],q[1]-b[1]),dx=Math.sin(yaw),dz=Math.cos(yaw),w=e.w+i*e.dt;mark("drag",o[0],o[1],4.2,yaw,4,{w:w+.05,c:"#fff0dc",s:"#8d5a3c"});flip("cut",o[0],.8,o[1],3,.3,warm({w:w}));flip("spray",o[0],.6,o[1],2.2,.34,{w:w,d:[dx,.5,dz]});run(w,.01,function(){chips(o[0],.3,o[1],LOW?4:9,dx,dz,5,3.4,.09);});});},
    pillar:function(e){var a_=h.who(e.id);if(a_&&a_.n.indexOf("tw_haet")===0){run(e.w-.06,.01,function(){a_.sock("sock_muzzle",P,.1,1);var x=P.x,z=P.z;dust(x,z,LOW?5:9,2.6,W);mark("crack",x,z,2.6,R()*6,3);chips(x,.3,z,LOW?4:9,0,0,2.6,3.4,.1,["#d8ccc0","#7a6f66"]);});bell(a_,.1);}run(e.w-.1,.01,function(){h.quake&&h.quake(.16);h.ring(e.x,e.z,.5,3,.6,"#ffb866",.8);});e.p.forEach(function(o,i){var w=e.w+.05+i*e.dt,g=i*1.3;run(w,1.7,function(f,t){var k=Math.min(1,t/.16)*Math.min(1,(1.7-t)/.4),u=k*k*(3-2*k);if(!kput("haet_pillar",o[0],-2.5*(1-u),o[1],2.3,g))put("column",o[0],-2.7*(1-u),o[1],1.02,Q.setFromEuler(Eu.set(.06*Math.sin(g),g,.06*Math.cos(g))));});run(w,.01,function(){dust(o[0],o[1],LOW?4:7,2.6);chips(o[0],.4,o[1],LOW?4:8,0,0,3,4,.11,["#d8ccc0","#7a6f66"]);mark("crack",o[0],o[1],3,g,3);});});},
    whirl:function(e){
      if(FX){run(e.w,e.l,function(f,t){var k=ease(t/.7)*ease((e.l-t)/.6);FX.vortex(e.x,e.z,e.r*1.05,5.2*(.35+.65*k),k,t);if(R()<DT_*(LOW?9:20)){var a=R()*6.28,r=e.r*(.35+R()*.6);FX.snow(e.x+Math.cos(a)*r,.4,e.z+Math.sin(a)*r,.6+R()*.6,.8,-Math.cos(a)*r*.8+Math.sin(a)*3.4,.5,-Math.sin(a)*r*.8-Math.cos(a)*3.4);}
          if(R()<DT_*(LOW?6:16)){a=R()*6.28;r=1+R()*1.5;chips(e.x+Math.cos(a)*r,1+R()*3,e.z+Math.sin(a)*r,1,Math.sin(a),-Math.cos(a),4,2.5,.07);}});return;}
      /* 가운데의 눈기둥: 띠 세 줄이 감아 오르고 바깥 눈이 빨려 들어가 솟음 */
      run(e.w+.2,e.l-.2,function(f,t){var k=Math.min(1,t*1.4)*Math.min(1,(e.l-.2-t)*1.6),n=LOW?2:3,m=LOW?12:26,H=4.4*k,i,j;for(i=0;i<n;i++)for(j=0;j<m;j++){var u=j/m,v=(j+1)/m,ra=.5+u*u*1.7,rb=.5+v*v*1.7,g=-t*6.2+i/n*6.283-u*9,q=-t*6.2+i/n*6.283-v*9;h.rib(e.x+Math.cos(g)*ra,.25+u*H,e.z+Math.sin(g)*ra,e.x+Math.cos(q)*rb,.25+v*H,e.z+Math.sin(q)*rb,.16+u*.12,i===1?"#ffe2b8":"#ffffff",k*.7*(1-u*u*.9),0);}});
      for(var c=0;c<(LOW?7:16);c++)(function(c){run(e.w+.2+c*(e.l-.9)/(LOW?7:16),.01,function(){var a=c*2.4,x=Math.cos(a),z=Math.sin(a);flip("puff",e.x+x*1.3,.4,e.z+z*1.3,1.25,.8,{vy:2.6,a:.75});flip("spray",e.x+x*3.4,.5,e.z+z*3.4,1.5,.6,{d:[-x*.8-z*.5,.35,-z*.8+x*.5]});});})(c);run(e.w,e.l,function(f,t){var k=Math.min(1,t*2)*Math.min(1,(e.l-t)*2),n=LOW?4:7,i,j;for(i=0;i<n;i++)for(j=0;j<14;j++){var r0=e.r*(1-j/14.6),r1=e.r*(1-(j+1)/14.6),g=-t*3.4+i/n*6.283+j*.27,g1=g+.27;h.rib(e.x+Math.cos(g)*r0,.2+j*j*.008,e.z+Math.sin(g)*r0,e.x+Math.cos(g1)*r1,.2+(j+1)*(j+1)*.008,e.z+Math.sin(g1)*r1,.32,i%2?"#ffffff":"#ffe2b8",k*(.35+.035*j),0);}
        for(i=0;i<2;i++){var a=R()*6.28,r=e.r*(.5+R()*.5);h.puff(e.x+Math.cos(a)*r,.4,e.z+Math.sin(a)*r,-Math.cos(a)*r*.9+Math.sin(a)*3,.4,-Math.sin(a)*r*.9-Math.cos(a)*3,.4,.1,.9,"#ffffff",.75);}});},
    echo:function(e){var a_=h.who(e.id);if(a_&&a_.n.indexOf("tw_toad")===0)gong(a_,e.w,5);for(var i=0;i<4;i++)(function(i){run(e.w+i*.28,.01,function(){h.ring(e.x,e.z,.8,Math.min(e.r,11),1.2,i%2?"#fff0d0":"#ffc25a",.7);});})(i);run(e.w,.01,function(){h.gust(e.x,e.z,e.r,1.8);});(e.to||[]).forEach(function(id){run(e.w+.4,.01,function(){var b=h.who(id);if(b)h.ring(b.o.position.x,b.o.position.z,.4,1.3,.6,"#ffd27a",.8);});});},
    sun:function(e){var a_=h.who(e.id);if(a_&&a_.n.indexOf("tw_samj")===0){needSun();var k0=a_.sc*.27,B1=e.w+e.fl+e.l,bk=1.1,me=a_.sunE=e,p1=null,L=e.p[e.p.length-1];
        run(e.w,e.fl,function(f){a_.sock("sock_sun",P,1.4,1);var g=ease(f),k=k0+(SUNR-k0)*g;sunAt(e.id,P.x+(e.x-P.x)*g,P.y+(2.9-P.y)*g+Math.sin(f*3.14)*.9,P.z+(e.z-P.z)*g,k,1);});
        /* 해가 떠 있는 동안 부채질(4.2~5.8초)을 되풀이하고, 돌아오는 해에 맞춰 받기 동작으로 이음 */
        run(4,e.l+e.fl+e.w+bk-4,function(f,t){var c=a_.cur;if(a_.sunE!==me||a_.down||a_.oc!=="attack"||!(a_.one>0)||!c||c.getClip().name!=="attack")return;var left=B1+bk-4-t;if(c.time>=5.8&&left>3.2-(c.time-5.8)-.8)c.time-=1.6;c.timeScale=c.time>5.8&&left>.05?Math.max(.7,Math.min(1.6,(7.4-c.time)/left)):1;a_.one=Math.max(.1,c.getClip().duration-c.time-.12);});
        run(B1,bk,function(f){if(a_.sunE!==me||a_.down)return;var g=ease(f);if(!p1)p1=SUNP[e.id]||[L[0],2.9,L[1]];a_.sock("sock_sun",P,1.4,1);sunAt(e.id,p1[0]+(P.x-p1[0])*g,p1[1]+(P.y-p1[1])*g+Math.sin(f*3.14)*1.2,p1[2]+(P.z-p1[2])*g,SUNR+(k0-SUNR)*g,1);if(R()<DT_*14)h.puff(P.x*g+p1[0]*(1-g),2.9,P.z*g+p1[2]*(1-g),rn(.3),.3,rn(.3),.14,.03,.7,"#ffd27a",.8);});return;}
      var a=muz(e.id,.5)||[e.x,3,e.z];fly("sunn",e.w,e.fl,function(f){return arc(a,[e.x,2.9,e.z],1.4)(f);},{s:1,up:1,grow:1});},
    ray:function(e){run(e.w,.01,function(){dust(e.x,e.z,7,2.4,W);});},
    spear:function(e){var sx=Math.sin(e.a),sz=Math.cos(e.a),a_=h.who(e.id);if(a_&&a_.n.indexOf("tw_sabr")===0){
        /* 산군: 창끝에서 한 줄로 뻗는 찌르기 */
        /* 연속찌르기면 앞의 두 번은 가늘게, 마지막은 굵게. 빛은 날 끝에 붙은 채 몹까지 뻗었다가 창을 거둘 때 끝에서부터 사그라듦 */
        var N_=e.st||[e.w],eL=N_[N_.length-1];N_.forEach(function(w_,j_){var last=j_===N_.length-1,k_=last?1:.6;var t0=null;run(w_-.12,.62*k_,function(f,t){if(!t0||t<.14){a_.sock("sock_muzzle",P,.6,2);t0=[P.x,Math.max(.6,P.y),P.z];}var g=Math.min(1,t/(.16*k_)),q=Math.max(0,(t-.18*k_)/(.44*k_)),x0=t0[0],z0=t0[2],y=t0[1],D=Math.max(1,(last?e.r:e.r*.88)-Math.hypot(x0-e.x,z0-e.z)),h0=D*Math.pow(q,4),h1=D*(1-(1-g)*(1-g)),k=Math.max(0,1-q);
          if(FX){var L_=[],i_;for(i_=0;i_<6;i_++){var u_=h0+(h1-h0)*i_/5;L_.push([x0+sx*u_,y+(.7-y)*u_/D,z0+sz*u_]);}FX.ribbon(L_,(1.5*k+.2)*(last?1.1:.7),Math.min(1,k*1.6),"#ffc266","#ee6f22",4,3);if(t<.2)FX.glow(x0+sx*h1,y*.6,z0+sz*h1,1.5,.7*(1-t/.2),"#ffb14a");return;}h.rib(x0+sx*h0,y,z0+sz*h0,x0+sx*h1,y*.5,z0+sz*h1,.6*k+.04,"#ff9a3a",.4*k,0);h.rib(x0+sx*h0,y,z0+sz*h0,x0+sx*h1,y*.5,z0+sz*h1,.26*k+.02,"#ffe7bd",.85*k,0);});
          if(!last)run(w_,.01,function(){h.ring(e.x+sx*2.6,e.z+sz*2.6,.2,1.1,.3,"#ffd7a0",.4);if(FX)FX.snow(e.x+sx*3,.5,e.z+sz*3,.5,.4,sx*3+rn(1),.8,sz*3+rn(1));});});
        for(var i=1;i<(LOW?5:9);i++)(function(i){var u=i/(LOW?5:9),x=e.x+sx*(2.2+(e.r-2.2)*u),z=e.z+sz*(2.2+(e.r-2.2)*u);run(eL-.06+i*.022,.01,function(){[-1,1].forEach(function(k){if(FX){FX.snow(x,.4,z,.75+R()*.5,.5+R()*.35,-sz*k*(2+R())+sx*1.5,.9+R(),sx*k*(2+R())+sz*1.5);return;}flip("puff",x,.4,z,.8+R()*.3,.5,{vx:-sz*k*2.2+sx,vz:sx*k*2.2+sz,vy:.7,a:.75});});chips(x,.5,z,LOW?1:3,sx,sz,3.4,2.6,.09);});mark("drag",x,z,1.3,e.a,2.8,{w:eL+i*.02,a:.8});})(i);
        run(eL,.01,function(){h.ring(e.x+sx*3,e.z+sz*3,.3,2,.45,"#ffd7a0",.6);h.gust(e.x+sx*e.r*.5,e.z+sz*e.r*.5,e.r*.6,2.2);h.quake&&h.quake(.1);});
        /* 포효: 바닥 눈이 둥글게 밀려나는 물결 넷 */
        for(i=0;i<4;i++)(function(i){run((e.st?eL+.8:2.1)+i*.15,.01,function(){if(FX){if(i<3)FX.wave(e.x,e.z,.8,e.R*1.08,1,{h:.6-.12*i,c:"#ffb45a",b:3.2});}else h.ring(e.x,e.z,.8,e.R*1.05,.85,i%2?"#fff0d0":"#ffa94a",.45);a_.sock("sock_head",P,1,.3);for(var j=0;j<(LOW?2:4);j++)if(FX)FX.snow(P.x+sx*.9,P.y-.35,P.z+sz*.9,.4+R()*.3,.5,sx*3.4+rn(1.2),.4,sz*3.4+rn(1.2));else flip("puff",P.x+sx*.9,P.y-.35,P.z+sz*.9,.55+R()*.3,.5,{vx:sx*3.4+rn(1.2),vz:sz*3.4+rn(1.2),vy:.5,a:.6});if(!(i%2)){dust(e.x,e.z,LOW?7:14,e.R*1.1);h.gust(e.x,e.z,e.R*1.1,2.6);h.quake&&h.quake(.12);}});})(i);return;}
      var l=.5;fly("lance",Math.max(0,e.w-.1),l,function(f){var u=f<.45?f/.45:1-(f-.45)/.55;return [e.x+sx*(.8+(e.r-1.6)*u),1,e.z+sz*(.8+(e.r-1.6)*u)];},{s:1.45,fd:[sx,0,sz]});for(var i=1;i<6;i++)flip("spray",e.x+sx*e.r*i/6,.8,e.z+sz*e.r*i/6,1.4,.3,warm({w:e.w+i*.04,d:[sx,.2,sz]}));
      run(e.w+.7,.6,function(f){if(R()<.8)h.gust(e.x,e.z,e.R,.5);});for(i=0;i<4;i++)(function(i){run(e.w+.7+i*.12,.01,function(){h.ring(e.x,e.z,.6,e.R*1.05,.75,i%2?"#fff0d0":"#ffa94a",.8);});})(i);},
    dive:function(e){var dx=e.x-e.x0,dz=e.z-e.z0,D=Math.hypot(dx,dz)||1,yw=Math.atan2(dx,dz),K=[0,0],lx=e.x0,lz=e.z0,n=LOW?5:9;dx/=D;dz/=D;
      function hole(x,z,w,k){run(w,.01,function(){dust(x,z,Math.round(n*k),2.2*k);chips(x,.3,z,Math.round(n*k),0,0,2.2*k,3.2*k,.11);h.gust(x,z,2.6*k,1.6);});}
      hole(e.x0,e.z0,.96,1);hole(e.x,e.z,3.06,1);hole(e.x0,e.z0,3.68,.9);
      /* 가르고 가는 동안: 뿔 양옆으로 갈라지는 눈과 등이 지나간 골 */
      run(1.16,1.04,function(f){var g=SWM(1.16+f*1.04),x=e.x0+(e.x-e.x0)*g,z=e.z0+(e.z-e.z0)*g;if(Math.hypot(x-lx,z-lz)<.42)return;lx=x;lz=z;
        [-1,1].forEach(function(s){flip("puff",x-dz*s*.45+dx*.5,.32,z+dx*s*.45+dz*.5,.95+R()*.3,.55,{vx:-dz*s*1.5,vz:dx*s*1.5,vy:.9,a:.85});if(!LOW)chips(x-dz*s*.3+dx*.6,.3,z+dx*s*.3+dz*.6,2,-dz*s,dx*s,2.2,2.8,.09);});
        mark("drag",x,z,1.5,yw,4.2,{a:.95});mark("drag",x-dz*.5,z+dx*.5,.8,yw+.35,3.6,{a:.6});mark("drag",x+dz*.5,z-dx*.5,.8,yw-.35,3.6,{a:.6});});
      run(1.7,.6,function(f){h.rim(e.x,e.z,e.r*(.3+.7*f),"#ffb45a",.6);});
      /* 솟구침: 눈기둥이 따라 오르고 둘레로 눈보라가 한 바퀴 돌며 가라앉음 */
      run(e.w-.1,.01,function(){dust(e.x,e.z,LOW?8:15,e.r*1.7);h.ring(e.x,e.z,.5,e.r*1.25,.7,"#ffe0b4",.8);mark("crack",e.x,e.z,e.r*1.35,R()*6.28,3.2);chips(e.x,.5,e.z,LOW?8:22,0,0,4,6.4,.13);h.gust(e.x,e.z,e.r*1.9,3);h.quake&&h.quake(.17);
        for(var i=0;i<(LOW?6:12);i++){var a=i*2.4;flip("puff",e.x+Math.cos(a)*.55,.5+i*.12,e.z+Math.sin(a)*.55,1.5+R()*.5,.75+R()*.25,{vx:Math.cos(a)*.7,vz:Math.sin(a)*.7,vy:4.6-i*.15,a:.8,w:i*.018});}});
      run(e.w+.05,1.25,function(f){var m=LOW?1:2;while(m--){var i=K[1]++;if(i>(LOW?18:42))return;var a=i*.62,q=e.r*(.45+.55*f);flip("puff",e.x+Math.cos(a)*q,.5+2.4*(1-f)*R(),e.z+Math.sin(a)*q,.8+R()*.5,.6,{vx:-Math.sin(a)*3.4,vz:Math.cos(a)*3.4,vy:-.3,a:.5*(1-f*.6)});}});},
    /* 난쟁이가 머리 위로 던지는 다 큰 눈덩이(적) */
    heave:function(e){fly("chunk",e.w,e.fl,arc([e.x0,2.4,e.z0],[e.x,.8,e.z],2.6),{s:1.2+e.s*.45,spin:4,sh:1,end:function(x,y,z){dust(x,z,LOW?6:11,3.2);chips(x,y,z,LOW?6:14,0,0,3.6,4,.12);h.quake&&h.quake(.14);}});}
  };
  function slam(x,z,r){dust(x,z,LOW?6:11,r*1.5);h.ring(x,z,.4,r*1.15,.55,"#ffe0b4",.8);mark("crack",x,z,r*1.5,R()*6.28,3);chips(x,.4,z,LOW?5:12,0,0,3.6,4,.1);h.gust(x,z,r*1.6,2.4);h.quake&&h.quake(.13);}
  var DT_=.03,DT2=0,QR=new T.Quaternion();function dtN(){return DT_;}
  /* 길을 따라 움직이거나 남아 있는 것 */
  function zones(Z,dt,time){(Z||[]).forEach(function(z){var a=Math.min(1,z.t*2),i,q;
    if(z.k==="gate"){q=Math.min(1,(z.m-z.t)*2.6);q=q*q*(3-2*q)*Math.min(1,z.t*3);var g_=z.m-z.t,dn=ease(z.t/1.3),up=function(a,b){return ease((g_-a)/(b-a));};if(!kput("haet_gate",z.x,0,z.z,1.6,z.f,function(p){return p==="roof"?-2.2*(1-up(.3,.8)*dn):/^pillar/.test(p)?-1.9*(1-up(0,.38)*dn):-1.7*(1-up(.14,.55)*dn);}))put("gatem",z.x,-2.6*(1-q),z.z,1.25,Q.setFromEuler(Eu.set(0,z.f,0)));if(q<.95||z.t<1.2&&z.t>.2&&R()<dt*30)flip("puff",z.x+rn(1.3),.3,z.z+rn(1.3),1.2,.5,{vy:.8,a:.85});if(R()<dt*5)h.puff(z.x+rn(1),.6+R()*2,z.z+rn(1),0,.6,0,.12,.03,.8,"#ffd27a",.8);return;}
    if(z.k==="log"){var p=z.v_=z.v_||[z.x,z.z],dx=z.x-p[0],dz=z.z-p[1];if(Math.hypot(dx,dz)>.02){z.y_=Math.atan2(dx,dz);z.v_=[z.x,z.z];}put("trunk",z.x,.98,z.z,1.02,Q.setFromEuler(Eu.set(z.n/.95,z.y_||0,0)));if(R()<dt*28)flip("puff",z.x+rn(1.2),.4,z.z+rn(1.2),1.1,.5,{vy:.7,a:.85});if((z.q_=(z.q_||0)+dt)>.14){z.q_=0;mark("drag",z.x,z.z,2.2,z.y_||0,2.6);chips(z.x,.3,z.z,2,0,0,2.4,2.4,.08);}}
    else if(z.k==="sun"){q=h.who(z.by);if(q&&q.n.indexOf("tw_samj")===0){q=2.9+Math.sin(time*1.6)*.14;SUNP[z.by]=[z.x,q,z.z];sunAt(z.by,z.x,q,z.z,SUNR,1);}else put("sunn",z.x,2.9+Math.sin(time*1.6)*.14,z.z,1.15*Math.min(1,a),Q.setFromEuler(Eu.set(-.75,0,time*.35)));h.rim(z.x,z.z,z.r,"#ffb45a",.5*a);if(R()<dt*16){q=R()*6.28;h.puff(z.x+Math.sin(q)*z.r*.7*R(),.3,z.z+Math.cos(q)*z.r*.7,0,1.3,0,.42,.5,1.1,"#fbeee2",.5);}if(R()<dt*8)h.puff(z.x+rn(.7),2.9+rn(.7),z.z+rn(.7),rn(.5),.7,rn(.5),.16,.05,.7,"#ffd27a",.9);if((z.q_=(z.q_||0)+dt)>.9){z.q_=0;mark("melt",z.x,z.z,z.r*1.7,R()*6.28,5,{a:.55,c:"#ffc98a",s:"#b5602c",y:.05});}}
    else if(z.k==="ray"){q=h.who(z.by);if(q){RAYP[z.by]=[z.x,z.z];q.sock("sock_muzzle",P,.7,.55);var X=P.x,Y0=P.y,Z0=P.z,w=.5+.06*Math.sin(time*7);if(FX){FX.beam(X,Y0,Z0,z.x,.2,z.z,1.5,a,"#ffcf6e","#f07a22");FX.glow(X,Y0,Z0,1.7,.8*a,"#ffb14a");FX.glow(z.x,.45,z.z,2.6,.7*a,"#ffb14a");}else{h.rib(X,Y0,Z0,z.x,.25,z.z,w*1.7,"#ff9a3a",.4*a,0);h.rib(X,Y0,Z0,z.x,.25,z.z,w,"#ffd27a",.8*a,0);h.rib(X,Y0,Z0,z.x,.25,z.z,w*.4,"#fff6e0",.95*a,0);}}h.rim(z.x,z.z,z.r,"#ffb45a",.8*a);if(R()<dt*26)flip("fire",z.x+rn(.7),.7,z.z+rn(.7),1.5+R()*.6,.5,{c:"#fff0c0",s:"#ff7a2a",rot:0});if(R()<dt*24)chips(z.x,.3,z.z,2,0,0,3,4,.06,EM);if((z.q_=(z.q_||0)+dt)>.2){z.q_=0;mark("splat",z.x,z.z,2.4+R()*.7,R()*6.28,4,{a:.8,c:"#7f8fc6",s:"#5363a0",y:.05});mark("melt",z.x,z.z,1.9+R()*.5,R()*6.28,1.3,{a:.8,c:"#ffb866",s:"#c4602a",y:.052});}}
    else if(z.k==="strip"){for(i=0;i<z.p.length;i++)if(FX){if(R()<dt*(LOW?1.6:3.4)*a)FX.lobe(z.p[i][0]+rn(.8),.45,z.p[i][1]+rn(.8),.55+R()*.5,.55+R()*.35,{h:.95,vy:1.5+R(),vx:rn(.3),gs:-.35});}else if(R()<dt*(LOW?2:4.6)*a)flip("fire",z.p[i][0]+rn(.8),.6,z.p[i][1]+rn(.8),1+R()*.7,.6,{c:"#ffe0a0",s:"#e2602a",rot:0,vy:.4});i=Math.floor(R()*z.p.length);if(R()<dt*9)h.puff(z.p[i][0]+rn(.8),.8,z.p[i][1]+rn(.8),rn(.3),1.4,rn(.3),.12,.02,.9,"#ffb45a",.9);}
    else if(z.k==="spring"){if((z.q_=(z.q_||0)+dt)>.7){z.q_=0;mark("ripple",z.x+rn(.4),z.z+rn(.4),1.5+R()*.5,R()*6,1.5,{a:.6,y:.24,c:"#f2ffff",s:"#7fd0d4"});}q=Math.min(1,(z.m-z.t)*3)*a;put("tub",z.x,-.1*(1-q),z.z,z.r/1.75*Math.max(.05,q),Q.identity());if(R()<dt*15)h.puff(z.x+rn(1.1),.35,z.z+rn(1.1),rn(.15),1,rn(.15),.45,.45,1.4,"#ffffff",.5*a);}
    else if(z.k==="fence")h.rim(z.x,z.z,z.r,"#e8b06a",.35*a);
  });}
  /* 천천히 나아가는 굽은 소리 벽 */
  var WL=[],WG=null;
  function wall(e,i){if(!WG){WG=new T.CylinderGeometry(1,1,1,LOW?14:24,1,true,-.95,1.9);var u=WG.attributes.uv.array,c=new Float32Array(u.length/2*4);for(var j=0;j<u.length/2;j++){var s=Math.sin(u[j*2]*Math.PI);c[j*4]=1;c[j*4+1]=.66;c[j*4+2]=.24;c[j*4+3]=(u[j*2+1]>.5?.12:.95)*Math.pow(s,.6);}WG.setAttribute("color",new T.BufferAttribute(c,4));}
    var m=WL.filter(function(q){return !q.on;})[0];if(!m){m={m:new T.Mesh(WG,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}))};m.m.renderOrder=6;m.m.frustumCulled=false;sc.add(m.m);WL.push(m);}
    m.on=1;m.t=-e.w-i*(e.gp||.13);m.l=e.l;m.e=e;m.i=i;m.m.visible=false;m.m.material.color.set(i%2?"#ffd9a0":"#fff6e4");if(e.gp)m.m.material.color.setRGB(1,1.36,3.1);}
  /* 누비 담요: 위에서 내려앉아 둘레를 덮음 */
  var DM=null;
  function dome(e){if(!DM){var g=new T.SphereGeometry(1,LOW?16:28,LOW?6:10,0,6.283,0,Math.PI/2).toNonIndexed(),p=g.attributes.position.array,c=new Float32Array(p.length/3*3),C=["#e8a24e","#f6e3bd","#c9583c","#f0c476"].map(function(x){return new T.Color(x);});
      for(var f=0;f<p.length/9;f++){var x=(p[f*9]+p[f*9+3]+p[f*9+6])/3,z=(p[f*9+2]+p[f*9+5]+p[f*9+8])/3,q=C[(((Math.floor((x+2)*3.2)+Math.floor((z+2)*3.2)*2)%4)+4)%4];for(var j=0;j<3;j++){c[f*9+j*3]=q.r;c[f*9+j*3+1]=q.g;c[f*9+j*3+2]=q.b;}}
      g.setAttribute("color",new T.BufferAttribute(c,3));DM={m:new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}))};DM.m.renderOrder=5;sc.add(DM.m);}
    DM.t=-e.w;DM.l=e.l+.5;DM.e=e;DM.m.visible=false;}

  /* 천산갑: 모델이 공으로 말린 자리에서 같은 공(fx/pango_ball.glb)이 이어받아 길을 굴러 갔다 돌아오면, 모델이 펴지는 때(2.54초)로 이어 감 */
  function ballGo(a,L,e,t,bx,by,bz,n){var b=a.b&&a.b.getObjectByName("w_ball"),tt=n*e.dt,f,i,A,B,x,z,k,s,l,m=L.bm;if(!L.p0){if(b)b.getWorldPosition(P);L.p0=b?[P.x,P.z]:[bx,bz];L.sc=(a.sc||1)*(a.b.scale.x||1);}
    if(!m){m=L.bm=PB.L.filter(function(o){return !o.u_;})[0];if(!m){m=PB.g.clone();m.traverse(function(o){if(o.isMesh)o.castShadow=!LOW;});m.rotation.order="YXZ";sc.add(m);PB.L.push(m);}m.u_=PBn;}
    if(t>=tt*2){a.lp=null;m.u_=0;m.visible=false;a.o.visible=true;if(a.cur&&a.cur.getClip().name==="attack")a.cur.time=2.54;dust(bx,bz,LOW?3:7,1.8);return;}
    f=t<tt?t/e.dt:(tt*2-t)/e.dt;f=Math.min(n-1e-4,Math.max(0,f));i=Math.floor(f);A=i?e.p[i-1]:t<tt?L.p0:[bx,bz];B=e.p[i];k=f-i;x=A[0]+(B[0]-A[0])*k;z=A[1]+(B[1]-A[1])*k;s=L.sc*(1+.22*Math.sin(Math.min(1,f/n)*1.571));
    var w=Math.atan2(B[0]-A[0],B[1]-A[1]),y=L.y==null?a.o.rotation.y:L.y,d=w-y;d=Math.atan2(Math.sin(d),Math.cos(d));L.y=y+d*Math.min(1,DT_*14);l=L.x==null?0:Math.hypot(x-L.x,z-L.z)/(.4167*s);L.r=(L.r||0)+(t<tt?1:-1)*l;L.x=x;L.z=z;
    a.o.visible=false;m.u_=PBn;m.visible=true;m.scale.setScalar(s);m.position.set(x,.4167*s+Math.abs(Math.sin(t*9))*.07,z);m.rotation.set(L.r,L.y,0);
    if(R()<DT_*34){flip("puff",x,.3,z,.9,.45,{vy:.5,a:.8});chips(x,.2,z,1,0,0,2,2,.07);}if((L.m=(L.m||0)+DT_)>.1){L.m=0;mark("drag",x,z,1.5,L.y,2.4);}}
  /* 몸이 뛰거나 굴러감: 자리와 보는 쪽만 잠깐 바꿈 */
  function leap(e,a){a.lp={e:e,t:-e.w,i:-1};if(e.y==="roll"&&a.n.indexOf("tw_pango")===0){needBall();return;}if(e.y==="roll"&&FX)flip("puff",a.o.position.x,.6,a.o.position.z,1.6,.4,{});}
  function pose(a,dt){var L=a.lp,e=L.e,n=e.p.length,bx=a.o.position.x,by=a.o.position.y,bz=a.o.position.z,t,i,f,A,B,h_=e.h,go=n*e.dt,st=e.st||0,bk=.38;L.t+=dt;t=L.t;if(t<0)return;
    if(e.y==="roll"&&a.n.indexOf("tw_pango")===0&&PB){ballGo(a,L,e,t,bx,by,bz,n);return;}
    if(e.y==="roll"){var tt=n*e.dt;if(t>tt*2+.15){a.lp=null;a.o.visible=true;flip("puff",bx,.7,bz,1.5,.4,{});return;}f=Math.min(n,t<tt?t/e.dt:Math.max(0,(tt*2-t)/e.dt));i=Math.min(n-1,Math.floor(f));A=i?e.p[i-1]:[bx,bz];B=e.p[i];f-=i;var x=A[0]+(B[0]-A[0])*f,z=A[1]+(B[1]-A[1])*f;a.o.visible=false;L.r=(L.r||0)+(t<tt?1:-1)*dt*12;put("ball",x,.8,z,1.05,Q.setFromEuler(Eu.set(L.r,Math.atan2(B[0]-A[0],B[1]-A[1]),0)));
      if(R()<dt*40){flip("puff",x,.35,z,.9,.45,{vy:.5,a:.8});chips(x,.2,z,1,0,0,2,2,.07);}if((L.m=(L.m||0)+dt)>.1){L.m=0;mark("drag",x,z,1.5,Math.atan2(B[0]-A[0],B[1]-A[1]),2.4);}return;}
    if(e.y==="hop"&&e.to&&t<go)for(i=Math.floor(t/e.dt);i<n;i++){f=h.who(e.to[i]);if(f&&f.o&&f.o.visible)e.p[i]=[f.o.position.x,f.o.position.z];}
    if(e.y==="hop"&&a.n==="tw_badg"&&a.mx&&e.dt>.5){axes(a,L,e,t,bx,by,bz,n);return;}
    if(D2[e.y]){D2[e.y](a,L,e,t,bx,by,bz);return;}
    if(t<go){i=Math.floor(t/e.dt);f=t/e.dt-i;A=i?e.p[i-1]:[bx,bz];B=e.p[i];}
    else if(t<go+st){i=n;A=B=e.p[n-1];f=1;h_=0;}
    else if(t<go+st+bk){i=n+1;f=(t-go-st)/bk;A=e.p[n-1];B=[bx,bz];}
    else{a.lp=null;h.puff(bx,.2,bz,0,.4,0,.4,.6,.4,"#ffffff",.7);return;}
    var dx=B[0]-A[0],dz=B[1]-A[1],d=Math.hypot(dx,dz),k=i<n&&d>1?Math.max(0,1-.75/d):1;if(i===n&&d<.01){var q0=e.p[n-1],ux=q0[0]-bx,uz=q0[1]-bz,ul=Math.hypot(ux,uz)||1;A=B=[q0[0]-ux/ul*.75,q0[1]-uz/ul*.75];dx=dz=0;}
    a.o.position.set(A[0]+dx*f*k,by*(i<n||i===n?1-Math.min(1,i===0?f:1):f)+Math.sin(f*Math.PI)*h_,A[1]+dz*f*k);if(d>.1&&i<n){a.o.rotation.y=Math.atan2(dx,dz);L.y=a.o.rotation.y;}else if(L.y!=null&&i<=n)a.o.rotation.y=L.y;
    if(i!==L.i){L.i=i;if(i>0&&i<=n){var c=e.p[i-1],m=e.to&&h.who(e.to[i-1]),y=m?h.mid(m):.4;flip("burst",c[0],y+.2,c[1],e.y==="saw"?2.4:1.5,.36,warm());flip("cut",c[0],y+.25,c[1],1.9,.3);chips(c[0],y,c[1],e.y==="saw"?12:6,0,0,3.4,3.4,.08);h.gust(c[0],c[1],2.6,1.8);if(e.y==="saw"){mark("crack",c[0],c[1],3.6,R()*6.28,3);dust(c[0],c[1],7,3.4);h.quake&&h.quake(.12);}}}
    if(i===n&&st&&(L.c=(L.c||0)+dt)>.05){L.c=0;var S0=e.p[n-1],sx=Math.sin(L.y||0),sz=Math.cos(L.y||0);chips(S0[0]+sx*.3,.3,S0[1]+sz*.3,LOW?2:4,sx,sz,6,3.2,.075);if(R()<.4)flip("spray",S0[0]+sx*.8,.5,S0[1]+sz*.8,1.5,.24,{d:[sx*.8,.55,sz*.8]});}
  }

  /* 오소리 쌍도끼: 뛰고 찍는 몸은 동작에 있음(.5 뜀, 1.0 찍음, 1.36 물러남, 1.66 제자리, 앞으로 .55). 뜀에서 찍음까지를 몹마다 되풀이하고 자리만 옮김.
     몸이 앞으로 나간 만큼은 되풀이할 때 자리로 옮겨 적어 이어 붙임 */
  function axes(a,L,e,t,bx,by,bz,n){var s=(a.sc||1.2)*(a.b.scale.x||1),R0=1.12*s,FW=.55*s,X=.05,go=.5+(n-1)*e.dt,i,f,o,g,ct,A,B,u,d;
    if(!L.o){L.o=[[bx,bz]];L.a=[];}
    if(t>=go+.8){a.lp=null;return;}
    i=t<.5+X?0:Math.min(n-1,1+Math.floor((t-.5-X)/e.dt));                 /* 몇째 몹 */
    while(L.a.length<=i){o=L.o[L.o.length-1];if(L.a.length){g=L.a[L.a.length-1];u=L.E||o;o=[u[0]+Math.sin(g)*FW,u[1]+Math.cos(g)*FW];L.o[L.a.length]=o;}L.a.push(0);L.E=null;}
    if(L.i!==i){L.i=i;L.hit=0;if(i&&a.one>0&&a.cur)a.again("attack",.5,.5/(e.dt-X-.02),.07);}
    o=L.o[i];B=e.p[i];f=i?t-.5-X-(i-1)*e.dt:t;var T_=i?e.dt-X:.5;
    if(f<=T_||!L.E){d=Math.hypot(B[0]-o[0],B[1]-o[1]);if(d>.25)L.a[i]=Math.atan2(B[0]-o[0],B[1]-o[1]);u=[B[0]-Math.sin(L.a[i])*R0,B[1]-Math.cos(L.a[i])*R0];if(f>T_-.12&&L.u)u=L.u;L.u=f>T_-.12?u:null;L.E=u;}
    if(t<go+X){g=ease(f/T_);a.o.position.set(o[0]+(L.E[0]-o[0])*g,by*(i?0:1-g)+Math.sin(Math.min(1,f/T_)*Math.PI)*.45,o[1]+(L.E[1]-o[1])*g);}
    else{g=ease((t-go-.3)/.45);a.o.position.set(L.E[0]+(bx-L.E[0])*g,by*g+Math.sin(g*Math.PI)*.5,L.E[1]+(bz-L.E[1])*g);}
    L.y=L.y==null?a.o.rotation.y:L.y;L.y+=Math.atan2(Math.sin(L.a[i]-L.y),Math.cos(L.a[i]-L.y))*Math.min(1,DT_*(i?20:14));a.o.rotation.y=L.y;
    if(!L.hit&&f>=T_){L.hit=1;var c=B,m=e.to&&h.who(e.to[i]),y=m?h.mid(m):.4;flip("burst",c[0],y+.2,c[1],1.9,.36,warm());flip("cut",c[0],y+.25,c[1],2.1,.3,{rot:.7});flip("cut",c[0],y+.25,c[1],2.1,.3,{rot:-.7});chips(c[0],y,c[1],LOW?4:8,0,0,3.6,3.6,.08);mark("crack",c[0],c[1],1.9,R()*6.28,2.4);h.gust(c[0],c[1],2.6,1.8);}
  }

  /* 용의 불숨: 불길 모양(fx/dragon_fire.glb, 길이 3.1, 앞이 +z)을 입에 대고 무늬를 흘림. to: 불길 끝 자리 */
  var DF=null,DFl=0,DFn=0;
  function needFire(){if(DFl||!h.glb)return;DFl=1;h.glb("fx/dragon_fire.glb",function(g){var q=null;g.traverse(function(o){if(o.isMesh)q=o;});if(!q)return;var tx=q.material.map||q.material.emissiveMap;if(tx){tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.needsUpdate=true;}
      DF={g:q.geometry,tx:tx,L:[]};});}
  function mouth(a){var k=a&&a.b&&/^tw_drgn/.test(a.n)&&a.b.getObjectByName("sock_mouth");if(!k)return null;k.getWorldPosition(P);return [P.x,P.y,P.z];}
  function flame(id,w,l,to){needFire();run(w,l,function(f,t){var a=h.who(id),b=mouth(a);if(!b||!DF)return;var m=DF.L.filter(function(x){return x.u!==DFn;})[0];if(!m){if(DF.L.length>2)return;m=new T.Mesh(DF.g,new T.MeshBasicMaterial({map:DF.tx,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,color:"#ffd9b0"}));m.frustumCulled=false;m.renderOrder=6;var m2=new T.Mesh(DF.g,m.material);m2.frustumCulled=false;m2.renderOrder=7;m2.scale.set(.5,.5,.96);m2.rotation.z=2.1;m.add(m2);sc.add(m);DF.L.push(m);}
    var e=to(f,b,a.o.rotation.y),dx=e[0]-b[0],dy=e[1]-b[1],dz=e[2]-b[2],d=Math.hypot(dx,dy,dz)||1,k=ease(t/.3),z=d/3.1*(.25+.75*k),wv=1+.05*Math.sin(t*9);
    m.u=DFn;m.visible=true;m.position.set(b[0],b[1],b[2]);m.quaternion.copy(look(dx,dy,dz));m.scale.set(z*.72*wv,z*.72/wv,z);m.material.opacity=k*ease((l-t)/.4);});}
  /* 기러기 새끼 다섯(fx/gosling.glb, 자리·늦춤·색은 모델 쪽 설계값): 깃발이 가리키면 어미 머리 위를 V자로 지나감. 맨 뒤 하나는 허둥대며 따라붙음 */
  var GS=null,GSl=0,GSF=[[0,0,0,0,"#b33a33"],[.42,.02,.4,.06,"#2f8f86"],[-.42,.02,.4,.12,"#e0a33a"],[.84,.04,.8,.18,"#7a5aa6"],[-.84,.04,1.35,.24,"#5f9a45",1]];
  function needGos(){if(GSl||!h.glb||!h.skin)return;GSl=1;h.glb("fx/gosling.glb",function(g,c){GS={g:g,c:c||[],L:[]};});}
  function gosOf(i){var m=GS.L.filter(function(o){return !o.u_&&o.i===i;})[0];if(m)return m;var o=h.skin(GS.g),x=new T.AnimationMixer(o),n=GSF[i][5]?"late":"fly",c=GS.c.filter(function(c){return c.name===n;})[0]||GS.c[0];
    o.traverse(function(q){if(q.isMesh){q.frustumCulled=false;q.castShadow=!LOW;if(q.material.name==="string"){q.material=q.material.clone();q.material.color.set(GSF[i][4]);}}});if(c)x.clipAction(c).play();sc.add(o);m={i:i,o:o,x:x};GS.L.push(m);return m;}
  function brood(e,a,y0,n,l){var dx=Math.sin(y0),dz=Math.cos(y0),s=(a.sc||1)*(a.b.scale.x||1)*1.7,Y=0;
    GSF.forEach(function(o,i){var m=null,lx=null;run(e.w-.1,l,function(f){if(!m){m=gosOf(i);m.x.setTime(o[3]+i*.05);}if(!Y){a.sock("sock_head",P,1,0);Y=P.y+.75;}m.u_=GSn;
      var q=(f-.5)*2*n-(o[5]?.62+.38*Math.cos(f*3.14):1)*o[2]*s*1.15,r=o[0]*s*1.1+(o[5]?Math.sin(f*11)*.22:0),y=Y+o[1]*s+Math.sin(f*7+i)*.12-Math.sin(f*Math.PI)*.35,g=Math.min(1,f*7,(1-f)*7),x=e.x+dx*q-dz*r,z=e.z+dz*q+dx*r;g=s*Math.max(.01,g*g*(3-2*g));
      m.o.visible=true;m.o.position.set(x,y,z);m.o.rotation.set(0,y0,0);m.o.rotation.z=o[5]?Math.sin(f*11)*.25:Math.sin(f*5+i)*.08;m.o.scale.setScalar(g);m.x.update(DT_);
      if(lx&&h.rib)h.rib(lx[0],lx[1],lx[2],x,y,z,.07,"#fff4e0",.3,.3);lx=[x,y,z];if(R()<.05)h.puff(x,y,z,rn(.3),-.7,rn(.3),.1,.02,1.2,"#ffffff",.85,.2);});});}
  var GSn=1;
  /* 털말 활틀의 화살촉 아홉 자리와 방향(horse_v1.json 의 muzzle 을 three 축으로) */
  var HM=[[-0.343,1.303,0.335,-0.453,0.726,0.517],[-0.258,1.401,0.201,-0.343,0.896,0.281],[-0.162,1.297,0.402,-0.206,0.711,0.672],[-0.082,1.432,0.178,-0.105,0.968,0.23],[0.001,1.367,0.322,0.0,0.872,0.49],[0.084,1.336,0.363,0.106,0.747,0.656],[0.165,1.398,0.221,0.207,0.944,0.257],[0.26,1.353,0.301,0.343,0.786,0.515],[0.345,1.344,0.261,0.454,0.819,0.351]];
  /* 크라켄의 솟는 팔(fx/kraken_arm.glb): 잡힌 몹마다 발밑에 하나. 몸의 공격과 같은 때에 시작해 1.52초에 솟고 3.98초에 들어감 */
  var KA=null,KAl=0,KAn=1;
  function needArm(){if(KAl||!h.glb||!h.skin||h.soft)return;KAl=1;h.glb("fx/kraken_arm.glb",function(g,c){KA={g:g,c:c||[],L:[]};});}
  function armOf(){var m=KA.L.filter(function(o){return !o.u_;})[0];if(m)return m;if(KA.L.length>15)return null;var o=h.skin(KA.g),x=new T.AnimationMixer(o),c=KA.c.filter(function(c){return c.name==="attack";})[0];
    o.traverse(function(q){if(q.isMesh){q.frustumCulled=false;q.castShadow=!LOW;}});if(c)x.clipAction(c).play();sc.add(o);m={o:o,x:x};KA.L.push(m);return m;}
  function reach(e){var B=h.who(e.id);if(!B)return;var ex=B.o.position.x,ez=B.o.position.z;(e.to||[]).forEach(function(id,i){var x=e.p[i][0],z=e.p[i][1],m=null,k=1.6,y0=Math.atan2(ex-x,ez-z),d=e.w-1.55+i*.05;
    run(d+1.4,2.65,function(f,t){var b=h.who(id);if(b&&b.o&&t<2.1){x=b.o.position.x;z=b.o.position.z;k=Math.max(1.35,Math.min(3.4,.75+b.h*(b.sc||1)*.55));}if(!m){m=armOf();if(!m)return;}m.u_=KAn;m.o.visible=true;m.o.position.set(x,0,z);m.o.rotation.y=y0;m.o.scale.setScalar(k);m.x.setTime(Math.min(4.05,t+1.4));});
    run(d+1.52,.01,function(){dust(x,z,LOW?2:4,1.6);mark("crack",x,z,1.6,i*1.7,2);chips(x,.2,z,LOW?3:6,0,0,2.4,3,.08);});run(d+3.9,.01,function(){flip("puff",x,.3,z,1.1,.5,{vy:.4,a:.8});});});
    (e.p||[]).forEach(function(p,i){for(var j=0;j<4;j++)(function(j){run(Math.max(0,e.w-.5)+j*.12,.01,function(){var f=(j+1)/5;flip("puff",ex+(p[0]-ex)*f,.25,ez+(p[1]-ez)*f,.8,.5,{vy:.3,a:.7});});})(j);});}
  /* 가시 요새의 울타리(fx/porb_fence.glb): plant 꽂혀 벌어짐, stand 서 있음, break 부서짐 */
  var FN=null,FNl=0,FNn=1,PMZ=[[-.902,1.175,.417],[-.845,1.345,-.239],[.92,1.284,.039]];
  function needFence(){if(FNl||!h.glb||!h.skin||h.soft)return;FNl=1;h.glb("fx/porb_fence.glb",function(g,c){FN={g:g,c:c||[],L:[]};});}
  function fenOf(){var m=FN.L.filter(function(o){return !o.u_;})[0];if(m)return m;if(FN.L.length>8)return null;var o=h.skin(FN.g),x=new T.AnimationMixer(o),A={};o.traverse(function(q){if(q.isMesh){q.frustumCulled=false;q.castShadow=!LOW;}});FN.c.forEach(function(c){var k=A[c.name]=x.clipAction(c);k.play();k.setEffectiveWeight(0);});sc.add(o);m={o:o,x:x,A:A};FN.L.push(m);return m;}
  function fenAt(m,n,t){for(var k in m.A){m.A[k].setEffectiveWeight(k===n?1:0);m.A[k].time=k===n?t:0;}m.x.update(0);}
  var SB=null,SBl=0,SBn=1;
  function needSkip(){if(SBl||!h.glb)return;SBl=1;h.glb("fx/boar_ball.glb",function(g){SB={g:g,L:[]};});}
  /* 여러 개 서는 glb 를 조각마다 묶어 그림: 조각 이름(맨 위 마디)과 재질로 나눠 담고 kput 으로 놓음 */
  var KT={},RAYP={};
  function kit(n,cap){if(KT[n]||!h.glb)return;KT[n]=[];h.glb("fx/"+n+".glb",function(g){g.updateMatrixWorld(true);var L=[];g.traverse(function(o){if(!o.isMesh)return;var p=o;while(p.parent&&p.parent!==g)p=p.parent;var q=o.geometry.clone();q.applyMatrix4(new T.Matrix4().copy(p.matrixWorld).invert().multiply(o.matrixWorld));var k=n+L.length,m=new T.InstancedMesh(q,h.mat?h.mat(o.material,k):o.material,cap);
      m.count=0;m.visible=false;m.frustumCulled=false;m.castShadow=!LOW;m.instanceMatrix.setUsage(T.DynamicDrawUsage);sc.add(m);G[k]={m:m,n:0,c:cap};L.push({k:k,p:p.name,x:p.position.x,y:p.position.y});});KT[n]=L;});}
  function kput(n,x,y,z,s,f,lift){var L=KT[n],i,p,c=Math.cos(f),d=Math.sin(f);if(!L||!L.length)return false;for(i=0;i<L.length;i++){p=L[i];put(p.k,x+p.x*s*c,y+(p.y+(lift?lift(p.p):0))*s,z-p.x*s*d,s,Q.setFromEuler(Eu.set(0,f,0)));}return true;}
  /* 삼족오의 해: 몸의 해와 같은 모델을 띄움. 빛무리는 지름의 1.5배까지 */
  var SU=null,SUl=0,SUn=1,SUNR=.86,SUNP={};
  function needSun(){if(SUl||!h.glb)return;SUl=1;h.glb("fx/sam_sun.glb",function(g){SU={g:g,L:[]};});}
  function sunAt(id,x,y,z,r,o){if(!SU){put("sunn",x,y,z,r/.82,Q.setFromEuler(Eu.set(-.75,0,DT2*.35)));return;}
    var m=SU.L.filter(function(q){return q.u_===SUn&&q.i_===id;})[0]||SU.L.filter(function(q){return q.i_===id;})[0]||SU.L.filter(function(q){return !q.u_;})[0];if(!m){m=new T.Group();m.b=SU.g.clone();m.b.traverse(function(q){if(q.isMesh)q.castShadow=false;});m.add(m.b);if(h.halo)m.add(m.h=h.halo());sc.add(m);SU.L.push(m);}
    m.i_=id;m.u_=SUn;m.visible=true;m.position.set(x,y,z);m.scale.setScalar(r/.27);m.b.rotation.set(-.35,DT2*.5,Math.sin(DT2*.8)*.12);if(m.h)m.h.material.opacity=.34+.05*Math.sin(DT2*1.5);}
  var PB=null,PBl=0,PBn=1;
  function needBall(){if(PBl||!h.glb)return;PBl=1;h.glb("fx/pango_ball.glb",function(g){PB={g:g,L:[]};});}
  var LN=null,LNl=0,LNn=0,NOV={};
  function needNet(){if(LNl||!h.glb)return;LNl=1;h.glb("fx/lynx_net.glb",function(g){LN={g:g,L:[]};});}
  function ease(f){f=Math.max(0,Math.min(1,f));return f*f*(3-2*f);}
  /* 전설부터의 큰 몸놀림: 규칙의 자리는 그대로, 보이는 몸만 움직임 */
  var GOLD=0;
  var D2={
    /* 칼깃을 뿌리는 몸짓: 뒤로 젖혔다가 앞으로 휘두르고, 돌아오는 깃을 받으며 다시 젖힘 */
    fling:function(a,L,e,t,bx,by,bz){if(t>=e.dt){a.lp=null;a.flg=0;return;}var k=t<.3?-ease(t/.3)*.42:t<.44?-.42+ease((t-.3)/.14)*1.02:t<.9?.6*(1-ease((t-.44)/.46)):t>e.dt-.5?-.26*Math.sin((t-e.dt+.5)/.5*Math.PI):0;a.flg=k;a.o.rotation.x=k;a.o.position.set(bx-Math.sin(e.a)*k*-.7,by+Math.abs(k)*.3,bz-Math.cos(e.a)*k*-.7);a.o.rotation.y=a.ry=e.a+Math.sin(Math.min(1,t/.44)*Math.PI*2)*.35;},
    /* 구름 위로 솟았다가 내리꽂힘 */
    stoop:function(a,L,e,t,bx,by,bz){var p=e.p[0],T1=e.dt*.62,T2=e.dt,st=.35,bk=.7,f,lo=a.m&&a.m.L.fly?-(a.m.L.fly*a.m.s*a.sc)+.5:.1;if(t>=T2+st+bk){a.lp=null;a.o.rotation.x=0;return;}
      if(t<T1){f=ease(t/T1);a.o.position.set(bx+(p[0]-bx)*f*f,by+e.h*f,bz+(p[1]-bz)*f*f);a.o.rotation.x=-.5*Math.sin(f*Math.PI);}else if(t<T2){f=(t-T1)/(T2-T1);f=f*f;a.o.position.set(p[0],by+e.h+(lo-by-e.h)*f,p[1]);a.o.rotation.x=1.25*Math.min(1,f*3);for(var i=0;i<2;i++)h.puff(p[0]+rn(.5),a.o.position.y+1.5,p[1]+rn(.5),0,1,0,.3,.2,.4,"#ffd9a8",.7);}
      else if(t<T2+st){a.o.position.set(p[0],lo,p[1]);a.o.rotation.x=.3;}else{f=ease((t-T2-st)/bk);a.o.position.set(p[0]+(bx-p[0])*f,lo+(by-lo)*f+Math.sin(f*Math.PI)*1.6,p[1]+(bz-p[1])*f);a.o.rotation.x=.3*(1-f);a.o.rotation.y=a.ry=Math.atan2(bx-p[0],bz-p[1]);}
      put("shade",a.o.position.x,.1,a.o.position.z,Math.max(.4,1.3-a.o.position.y*.06),Q.identity());},
    /* 점들을 이어 달리거나 낮게 날고 제자리로 */
    dash:function(a,L,e,t,bx,by,bz){var n=e.p.length,go=n*e.dt,bk=.5,i,f,A,B;if(t>=go+bk){a.lp=null;h.puff(bx,.2,bz,0,.4,0,.4,.6,.4,"#ffffff",.7);return;}
      if(t<go){i=Math.floor(t/e.dt);f=t/e.dt-i;A=i?e.p[i-1]:[bx,bz];B=e.p[i];}else{A=e.p[n-1];B=[bx,bz];f=ease((t-go)/bk);}
      var x=A[0]+(B[0]-A[0])*f,z=A[1]+(B[1]-A[1])*f,hh=e.h*Math.min(1,t/.35)*Math.min(1,(go+bk-t)/.45),C=t<go&&i<n-1?e.p[i+1]:B,y=Math.atan2(B[0]-A[0]+(C[0]-B[0])*f*.6,B[1]-A[1]+(C[1]-B[1])*f*.6);
      a.o.position.set(x,by*(1-Math.min(1,t*4))+hh+(e.h?Math.sin(t*5)*.1:0),z);L.y=L.y==null?y:L.y+Math.atan2(Math.sin(y-L.y),Math.cos(y-L.y))*Math.min(1,DT_*(e.h?4:16));a.o.rotation.y=L.y;
      if(a.m&&a.n.indexOf("tw_phnx")===0&&a.one>0&&a.cur){var c_=a.cur;if(a.oc==="attack"){if(c_.time>=3.2&&go-t>1.25)c_.time-=1.6;a.one=Math.max(.05,c_.getClip().duration-c_.time-.12);}}   /* 봉황: 솟은 뒤 도는 부분(1.6~3.2초)을 되풀이하다 끝에서 내려옴 */
      else if(a.m&&a.m.L.fly){a.one=0;a.loop("move",1.2);}else if(e.cl&&a.m&&a.m.clips[e.cl]){a.one=0;a.loop(e.cl,e.cl==="rush"?1.3:1);}
      if(e.h){put("shade",x,.1,z,1.1,Q.identity());if(R()<DT_*20)h.puff(x-Math.sin(L.y)*.6,a.o.position.y+.5,z-Math.cos(L.y)*.6,rn(.2),-.2,rn(.2),.3,.4,.5,"#ffd9a8",.7);}else if(R()<DT_*40)flip("puff",x,.4,z,1.1,.45,{vy:.5,a:.8});},
    /* 하늘에서 내리꽂혀 길을 훑고 되돌아 솟음. 나는 모델은 위아래가 동작에 들어 있어 더 띄운 높이만 줄임 */
    swoop:function(a,L,e,t,bx,by,bz){var p=e.p[0],q=e.p[1],T1=e.dt,T2=e.l,bk=.55,lo=a.m&&a.m.L.fly?0:e.h,f,x,y,z,yw;if(t>=T1+T2+bk){a.lp=null;return;}
      if(t<T1){f=t/T1;f=f*f*(1.6-.6*f);x=bx+(p[0]-bx)*f;z=bz+(p[1]-bz)*f;y=by+(lo-by)*f;yw=Math.atan2(p[0]-bx,p[1]-bz);if(t>T1*.6)yw=Math.atan2(q[0]-p[0],q[1]-p[1]);}
      else if(t<T1+T2){f=(t-T1)/T2;x=p[0]+(q[0]-p[0])*f;z=p[1]+(q[1]-p[1])*f;y=lo;yw=Math.atan2(q[0]-p[0],q[1]-p[1]);}
      else{f=ease((t-T1-T2)/bk);x=q[0]+(bx-q[0])*f;z=q[1]+(bz-q[1])*f;y=lo+(by-lo)*f;yw=Math.atan2(bx-q[0],bz-q[1]);}
      if(L.y==null)L.y=a.o.rotation.y;L.y+=Math.atan2(Math.sin(yw-L.y),Math.cos(yw-L.y))*Math.min(1,DT_*13);a.o.position.set(x,y,z);a.o.rotation.y=a.ry=L.y;put("shade",x,.1,z,1.1,Q.identity());},
    /* 폭격: 높이를 지킨 채 몹 떼 위로 날아가 머물며 쏟고, 크게 돌아 제자리로 */
    /* 송골매 신화: 내려꽂히듯 길머리로 가서(0.58~dt) 길을 따라 낮게 지나며 불길을 깔고(l) 크게 돌아 제자리로. 높낮이와 몸짓은 모델 동작에 들어 있음 */
    strafe:function(a,L,e,t,bx,by,bz){var T0=.5,T1=e.dt,T2=T1+e.l,T3=T2+.85,s=(a.m&&a.m.s||1)*a.sc,bk=1.9*s,f,x,z,y=by,A,B,yw,ux,uz,l;if(t>=T3){a.lp=null;a.o.rotation.z=0;return;}
      function at(q){A=along2(e.p,q-.08);B=along2(e.p,q+.08);ux=B[0]-A[0];uz=B[1]-A[1];l=Math.hypot(ux,uz)||1;ux/=l;uz/=l;A=along2(e.p,q);x=A[0]+ux*bk;z=A[1]+uz*bk;yw=Math.atan2(ux,uz);}
      function turn(b,k){var d=((b-L.y+9.4248)%6.2832)-3.1416;L.y+=d*k;return d;}
      if(L.y==null)L.y=a.o.rotation.y;var d=0,k=1-Math.exp(-dtN()*11);
      if(t<T0){d=turn(Math.atan2(e.p[0][0]-bx,e.p[0][1]-bz),k*.6);x=bx;z=bz;}
      else if(t<T1){f=(t-T0)/(T1-T0);f=f*f*(3-2*f);at(0);d=turn(yw,k*(.4+.8*f));x=bx+(x-bx)*f;z=bz+(z-bz)*f;y=by*(1-f);}
      else if(t<T2){at((t-T1)/e.l);d=turn(yw,k);y=0;}
      else{f=ease((t-T2)/(T3-T2));at(1);var hx=x+ux*3.2,hz=z+uz*3.2,g=1-f;x=g*g*x+2*g*f*hx+f*f*bx;z=g*g*z+2*g*f*hz+f*f*bz;y=by*f+Math.sin(f*Math.PI)*.9;d=turn(f<.45?yw:Math.atan2(bx-x,bz-z),k*.5);}
      a.o.position.set(x,y,z);a.o.rotation.y=a.ry=L.y;L.z=(L.z||0)+((t>=T0?Math.max(-.5,Math.min(.5,-d*.9)):0)-(L.z||0))*k*.6;a.o.rotation.z=L.z;},
    bomber:function(a,L,e,t,bx,by,bz){var p=e.p[0],T1=e.dt,T2=e.l,bk=.95,dx=p[0]-bx,dz=p[1]-bz,f,x,z,y=by,yw=Math.atan2(dx,dz),rx=0,rz=0;if(t>=T1+T2+bk){a.lp=null;a.o.rotation.x=0;return;}
      if(t<T1){f=ease(t/T1);x=bx+dx*f;z=bz+dz*f;rx=.38*Math.sin(f*Math.PI);}else if(t<T1+T2){f=(t-T1)/T2;x=p[0];z=p[1];y=by+.45*Math.sin(f*Math.PI);rx=-.2*Math.sin(f*Math.PI);}
      else{f=ease((t-T1-T2)/bk);var s=Math.sin(f*Math.PI)*.28;x=p[0]-dx*f+dz*s;z=p[1]-dz*f-dx*s;yw+=Math.PI*Math.min(1,f*1.6);rz=-.4*Math.sin(f*Math.PI);rx=.25*Math.sin(f*Math.PI);}
      if(L.y==null)L.y=a.o.rotation.y;L.y+=Math.atan2(Math.sin(yw-L.y),Math.cos(yw-L.y))*Math.min(1,DT_*9);a.o.position.set(x,y,z);a.o.rotation.y=a.ry=L.y;a.o.rotation.x=rx;a.o.rotation.z=rz;put("shade",x,.1,z,1.1,Q.identity());},
    /* 낚아채기: 몹에게 날아가 붙들고 높이 올랐다가 떨어뜨리고 돌아옴 */
    claw:function(a,L,e,t,bx,by,bz){var p=e.p[0],q=e.p[1],T1=e.dt,T2=e.d2,bk=.55,f,x,z,y;
      if(a.n==="tw_wyvr"&&a.mx){   /* 와이번: 내리꽂히고 솟는 높이와 발놀림은 동작에 있으므로 자리만 옮김. 발(sock_grab)은 몸 앞 1.08 에서 챔 */
        var s_=(a.sc||1.5)*(a.b.scale.x||1),dx_=p[0]-bx,dz_=p[1]-bz,d_=Math.hypot(dx_,dz_)||1,ux=dx_/d_,uz=dz_/d_,A=[p[0]-ux*1.08*s_,p[1]-uz*1.08*s_],vx=q[0]-A[0],vz=q[1]-A[1],v_=Math.hypot(vx,vz)||1,go_=Math.max(0,v_-3),B=[A[0]+vx/v_*go_,A[1]+vz/v_*go_],T3=1,yw;bk=.7;
        if(t>=T1+T3+bk){a.lp=null;return;}
        if(t<T1){f=ease(t/T1);x=bx+(A[0]-bx)*f;z=bz+(A[1]-bz)*f;y=by*(1-f);yw=Math.atan2(ux,uz);}else if(t<T1+T3){f=ease((t-T1)/T3);x=A[0]+(B[0]-A[0])*f;z=A[1]+(B[1]-A[1])*f;y=Math.sin(f*Math.PI*.5)*1.1;yw=t<T1+.12?Math.atan2(ux,uz):Math.atan2(vx,vz);}else{f=ease((t-T1-T3)/bk);x=B[0]+(bx-B[0])*f;z=B[1]+(bz-B[1])*f;y=1.1*(1-f)+by*f;yw=Math.atan2(vx,vz);}
        L.y=L.y==null?a.o.rotation.y:L.y;L.y+=Math.atan2(Math.sin(yw-L.y),Math.cos(yw-L.y))*Math.min(1,DT_*(t<T1?16:7));a.o.position.set(x,y,z);a.o.rotation.y=L.y;put("shade",x,.1,z,1.3,Q.identity());return;}
if(t>=T1+T2+bk){a.lp=null;return;}
      if(t<T1){f=ease(t/T1);x=bx+(p[0]-bx)*f;z=bz+(p[1]-bz)*f;y=Math.sin(f*Math.PI)*1.6+1.5*f;}else if(t<T1+T2){f=(t-T1)/T2;x=p[0]+(q[0]-p[0])*f;z=p[1]+(q[1]-p[1])*f;y=1.5+Math.sin(Math.min(1,f*1.35)*Math.PI*.5)*e.h;}else{f=ease((t-T1-T2)/bk);x=q[0]+(bx-q[0])*f;z=q[1]+(bz-q[1])*f;y=(1.5+e.h)*(1-f);}
      var dx=x-(L.px==null?bx:L.px),dz=z-(L.pz==null?bz:L.pz);L.px=x;L.pz=z;if(Math.hypot(dx,dz)>.01)L.y=Math.atan2(dx,dz);a.o.position.set(x,Math.max(by*(1-Math.min(1,t*3)),y),z);if(L.y!=null)a.o.rotation.y=L.y;put("shade",x,.1,z,1+.12*y,Q.identity());},
    /* 내려앉아 버티기 */
    land:function(a,L,e,t,bx,by,bz){var p=e.p[0],T1=e.dt,bk=.5,f;if(a.n.indexOf("tw_mdrg")===0){
        /* 메카 드래곤: 내려앉는 높이는 동작에 들어 있음. 자리만 옮기고, 빛기둥이 나가는 부분(4.3~7.1초)을 규칙의 길이만큼 늘여 몸을 돌려 겨눔 */
        var c=a.cur,on=c&&c.getClip().name==="attack"&&a.oc==="attack",ct,g,w_,q,k;if(!on||t>T1+e.st+3){a.lp=null;return;}ct=c.time;a.ss=null;
        c.timeScale=ct<4.3?Math.max(.8,Math.min(2,(4.3-ct)/Math.max(.05,T1-t))):ct<7.1?2.8/Math.max(1,e.st):1;a.one=Math.max(.1,ct<7.1?1:c.getClip().duration-ct-.12);
        g=ct<8.5?ease((ct-.3)/1.4):1-ease((ct-8.5)/1.4);a.o.position.set(bx+(p[0]-bx)*g,by*(1-g),bz+(p[1]-bz)*g);
        q=RAYP[e.id];k=Math.max(0,Math.min(1,(ct-4.3)/2.8));w_=ct>4.2&&ct<7.2&&q?Math.atan2(q[0]-p[0],q[1]-p[1])+(ct<7.1?Math.cos(Math.PI*k)*.36:0):e.a;L.y=L.y==null?a.o.rotation.y:L.y+Math.atan2(Math.sin(w_-L.y),Math.cos(w_-L.y))*Math.min(1,DT_*(ct<4?3.5:9));a.o.rotation.y=L.y;
        function at(s_,f_){if(!(L[s_])&&ct>=f_){L[s_]=1;return true;}}var sy=Math.sin(L.y),cy=Math.cos(L.y);
        if(at("s1",1.35)){dust(p[0]-sy*1.2,p[1]-cy*1.2,LOW?5:9,2.6);mark("crack",p[0]-sy,p[1]-cy,2.8,R()*6,3);}
        if(at("s2",1.75)){dust(p[0]+sy*1.2,p[1]+cy*1.2,LOW?6:12,3.2);mark("crack",p[0]+sy,p[1]+cy,3.4,R()*6,3);chips(p[0],.3,p[1],LOW?5:12,0,0,3,3.6,.1);h.gust(p[0],p[1],5,2.4);h.quake&&h.quake(.15);}
        if(at("s3",8.45)){dust(p[0],p[1],LOW?7:14,4);h.gust(p[0],p[1],6,3);}
        if(ct>7.2&&ct<8.4&&R()<DT_*(LOW?14:34)){a.sock("sock_vent",P,.8,-.6);flip("puff",P.x,P.y,P.z,.7+R()*.4,.8,{vx:-sy*1.6+rn(.6),vz:-cy*1.6+rn(.6),vy:1.5,a:.65});}
        return;}if(t>=T1+e.st+bk){a.lp=null;return;}if(t<T1)f=ease(t/T1);else if(t<T1+e.st)f=1;else f=1-ease((t-T1-e.st)/bk);var s=Math.sin(Math.min(1,f)*Math.PI)*e.h;a.o.position.set(bx+(p[0]-bx)*f,by*(1-f)+s,bz+(p[1]-bz)*f);var y=f<1?Math.atan2(p[0]-bx,p[1]-bz)+(t>T1?Math.PI:0):e.a;L.y=L.y==null?y:L.y+Math.atan2(Math.sin(y-L.y),Math.cos(y-L.y))*Math.min(1,DT_*7);a.o.rotation.y=L.y;if(!L.d&&t>=T1){L.d=1;dust(p[0],p[1],LOW?6:10,3);mark("crack",p[0],p[1],3.4,R()*6,3);h.quake&&h.quake(.14);}},
    /* 눈 밑으로 들어갔다 솟구침 */
    dive:function(a,L,e,t,bx,by,bz){var p=e.p[0],f;function vis(v){if(a.bl)a.bl.visible=v;if(a.gR)a.gR.visible=v;}
      if(t>=4.6||a.down){vis(true);a.lp=null;return;}f=SWM(t);vis(t<1.02||t>2.24&&t<3.1||t>3.7);
      a.o.position.set(bx+(p[0]-bx)*f,by*(1-f),bz+(p[1]-bz)*f);L.y0=L.y0==null?a.o.rotation.y:L.y0;var y=Math.atan2(p[0]-bx,p[1]-bz),k=ease(Math.min(1,t/.5));a.o.rotation.y=L.y0+Math.atan2(Math.sin(y-L.y0),Math.cos(y-L.y0))*k;},
    dive2:function(a,L,e,t,bx,by,bz){var p=e.p[0],T1=e.dt,bk=.45,f,d=Math.hypot(p[0]-bx,p[1]-bz)||1,k=Math.max(0,1-1/d);if(t>=T1+bk){a.lp=null;return;}f=t<T1?t/T1:1-ease((t-T1)/bk);a.o.position.set(bx+(p[0]-bx)*f*k,Math.sin((t<T1?f:1-f)*Math.PI)*(t<T1?e.h:1.4)+by*(1-f),bz+(p[1]-bz)*f*k);a.o.rotation.y=Math.atan2(p[0]-bx,p[1]-bz);if(!L.d&&t>=T1){L.d=1;slam(p[0],p[1],1.8);}},
    /* 뛰어들어 발톱으로 긁고 팔칼로 엇갈려 벰 */
    xcut:function(a,L,e,t,bx,by,bz){var p=e.p[0],T1=e.dt,bk=.36,f,d=Math.hypot(p[0]-bx,p[1]-bz)||1,ux=(p[0]-bx)/d,uz=(p[1]-bz)/d,X=p[0]-ux*.9,Z_=p[1]-uz*.9;if(t>=T1+e.st+bk){a.lp=null;return;}
      f=t<T1?t/T1:t<T1+e.st?1:1-ease((t-T1-e.st)/bk);a.o.position.set(bx+(X-bx)*f,by*(1-f)+(f<1?Math.sin(f*Math.PI)*e.h:0),bz+(Z_-bz)*f);a.o.rotation.y=Math.atan2(ux,uz);
      if(L.n==null)L.n=0;[0,.3].forEach(function(w,i){if(L.n>i||t<T1+w)return;L.n=i+1;var y=Math.atan2(ux,uz)+(i?.75:-.75);mark("drag",p[0],p[1],i?3.6:2.6,y,3,{c:"#fff0dc",s:"#8d5a3c"});flip("cut",p[0],.95,p[1],i?3.6:2.4,.32,warm({rot:i?.8:-.8}));flip("burst",p[0],.8,p[1],i?2.4:1.6,.34,warm());chips(p[0],.7,p[1],LOW?4:i?11:6,ux,uz,4,3.2,.08);if(i){dust(p[0],p[1],6,2.6);h.gust(p[0],p[1],3,2);}});}
  };
  function upd(dt,L,time,Zs){var i,q,f,p,k;if(GOLD>0){GOLD-=dt;if(R()<dt*9&&h.mobs){var gm=h.mobs();gm=gm[Math.floor(R()*gm.length)];gm=gm&&h.who(gm.id);if(gm)fly("coin",0,.8,(function(x,y,z){return function(f){return [x,y+f*1.5,z];};})(gm.o.position.x,h.mid(gm)+.7,gm.o.position.z),{s:.9,up:1});}}
DT_=dt;DT2=time;zones(Zs,dt,time);
    /* 받은 도움: 꽂힌 깃털, 따뜻한 짐, 두 배가 될 다음 발 */
    (L||[]).forEach(function(t){if(!t.v||t.dn>0||!(t.hp>0))return;
      if(t.v==="crnB"&&t.bm!=null){var c=head(t.id);if(c)for(var j=0;j<4;j++){var on=j===t.bm;put("tn"+j,c[0]+(j-1.5)*.62,c[1]+1.75+(on?.16+Math.sin(time*3)*.05:0),c[2],on?1.9:.95,Q.setFromEuler(Eu.set(-.5,0,0)));}}
      if(t.ey>0){var b=h.who(t.id);if(b&&!/^tw_peac/.test(b.n)){/* 진짜 공작 모델은 제 꼬리를 폄. 이 임시 부채는 모델이 없을 때만 */f=Math.min(1,(8-t.ey)*1.6)*Math.min(1,t.ey*1.5);var y0=b.o.rotation.y;for(j=0;j<11;j++){var g=(j-5)*.27*f;Q.setFromEuler(Eu.set(-.22,y0,-g));D.set(0,1.75,0).applyQuaternion(Q);put("eyem",b.o.position.x-Math.sin(y0)*.55+D.x,b.o.position.y+.55+D.y,b.o.position.z-Math.cos(y0)*.55+D.z,1.15*Math.max(.1,f),Q);D.set(0,1,0).applyQuaternion(Q);h.rib(b.o.position.x-Math.sin(y0)*.5,b.o.position.y+.7,b.o.position.z-Math.cos(y0)*.5,b.o.position.x-Math.sin(y0)*.55+D.x*1.6,b.o.position.y+.55+D.y*1.6,b.o.position.z-Math.cos(y0)*.55+D.z*1.6,.05,"#58ad8c",.9*f,0);}}}
      if(t.v==="bulg"&&(b=h.who(t.id))&&b.n&&b.n.indexOf("tw_bulga")===0){b.fat=t.fat||0;}else if(t.fat>0){b=h.who(t.id);if(b){y0=b.o.rotation.y;for(j=0;j<t.fat;j++){g=y0+Math.PI+(j%3-1)*.75;Q.setFromEuler(Eu.set(-.15,g,0));put("plate",b.o.position.x+Math.sin(g)*.62,b.o.position.y+(b.h||1.8)*(j<3?.62:.36),b.o.position.z+Math.cos(g)*.62,.95,Q);}}}
      if(t.en>0){b=h.who(t.id);if(b){y0=b.o.rotation.y;var sx=Math.sin(y0),sz=Math.cos(y0),Y1=b.o.position.y+(b.h||1.9)*1.12,k0=.1+.75*t.en,x=b.o.position.x,z=b.o.position.z;[-1,1].forEach(function(s){h.rib(x+sx*.5,Y1,z+sz*.5,x+sx*.15+sz*s*.95,Y1,z+sz*.15-sx*s*.95,.12,"#7a4a24",1,0);h.rib(x+sx*.15+sz*s*.95,Y1,z+sz*.15-sx*s*.95,x-sx*k0,Y1,z-sz*k0,.045,"#fff0d0",1,0);});put("lance",x+sx*(1-k0),Y1,z+sz*(1-k0),.55,look(sx,0,sz));}}
      if(t.ec>0&&R()<dt*3)h.puff(t.x+rn(.5),1.9,t.z+rn(.5),0,.8,0,.13,.02,.8,"#ffd27a",.9);
      if(t.v==="belB"&&(t.q_=(t.q_||0)+dt)>1.5){t.q_=0;h.ring(t.x,t.z,1,7.5,2.2,"#ffd9a0",.22);}});
    (L||[]).forEach(function(t){if(!(t.fea>0||t.prc>0||t.nx>0))return;var b=head(t.id);if(!b)return;
      if(t.fea>0&&t.fea<=10){f=Math.min(1,t.fea*2);put("plume",b[0]+.34,b[1]-.12+Math.sin(time*1.7)*.03,b[2]-.1,1.05*f,Q.setFromEuler(Eu.set(-1.25,.6+Math.sin(time*1.3)*.12,.25)));}
      if(t.prc>0&&R()<dt*5)h.puff(b[0]+rn(.4),b[1]-.6,b[2]+rn(.4),rn(.1),.8,rn(.1),.16,.25,.8,"#ffd9a8",.6);
      if(t.nx>0&&R()<dt*5)h.puff(b[0]+rn(.4),b[1]-.2,b[2]+rn(.4),rn(.15),.5,rn(.15),.1,.02,.7,"#ffc05a",.9);});
    if(!FNl&&(L||[]).some(function(t){return t.v==="porB";}))needFence();FNn++;if(!KT.haet_gate&&(L||[]).some(function(t){return t.v==="haet";})){kit("haet_gate",4);kit("haet_pillar",12);}if(!SUl&&(L||[]).some(function(t){return t.v==="samj";}))needSun();if(!LNl&&(L||[]).some(function(t){return t.v==="lynx";}))needNet();LNn++;PBn++;GSn++;SBn++;KAn++;if(!KAl&&(L||[]).some(function(t){return t.v==="krak";}))needArm();if(!SBl&&(L||[]).some(function(t){return t.v==="boaA";}))needSkip();if(!GSl&&(L||[]).some(function(t){return t.v==="goos";}))needGos();if(!PBl&&(L||[]).some(function(t){return t.v==="pang";}))needBall();if(!DFl&&(L||[]).some(function(t){return t.v==="drgn";}))needFire();DFn++;if(DF&&DF.tx)DF.tx.offset.y=(DF.tx.offset.y-dt*1.5)%1;
    for(i=UP.length-1;i>=0;i--){q=UP[i];q.t+=dt;if(q.t<0)continue;try{q.f(Math.min(1,q.t/q.l),q.t);}catch(er){console.error("효과",er);UP.splice(i,1);continue;}if(q.t>=q.l)UP.splice(i,1);}
    if(DF)DF.L.forEach(function(m){if(m.u!==DFn)m.visible=false;});if(KA)KA.L.forEach(function(m){if(m.u_&&KAn-m.u_>1){m.u_=0;m.o.visible=false;}});if(SB)SB.L.forEach(function(m){if(m.u_&&SBn-m.u_>1){m.u_=0;m.visible=false;}});if(GS)GS.L.forEach(function(m){if(m.u_&&GSn-m.u_>1){m.u_=0;m.o.visible=false;}});if(FN)FN.L.forEach(function(m){if(m.u_&&FNn-m.u_>1){m.u_=0;m.o.visible=false;}});if(SU){SU.L.forEach(function(m){if(m.u_&&SUn-m.u_>1){m.u_=0;m.i_=null;m.visible=false;}});SUn++;}if(PB)PB.L.forEach(function(m){if(m.u_&&PBn-m.u_>2){m.u_=0;m.visible=false;}});if(LN)LN.L.forEach(function(m){if(m.u_&&m.u_!==LNn){m.u_=0;m.visible=false;}});
    for(i=IT.length-1;i>=0;i--){q=IT[i];q.t+=dt;if(q.t<0)continue;var g=1;
      if(q.t>=q.l){if(!q.dn){q.dn=1;p=q.f(1);q.x=p[0];q.y=p[1];q.z=p[2];if(q.end)q.end(p[0],p[1],p[2]);if(!q.stay){IT.splice(i,1);continue;}}f=(q.t-q.l)/q.stay;if(f>=1){IT.splice(i,1);continue;}g=f>.7?(1-f)/.3:1;}
      else{f=q.t/q.l;p=q.f(f);if(q.x!=null&&!q.up){D.set(p[0]-q.x,p[1]-q.y,p[2]-q.z);if(D.lengthSq()>1e-7)q.d=[D.x,D.y,D.z];}else if(!q.up){var p1=q.f(Math.min(1,f+.02));q.d=[p1[0]-p[0],p1[1]-p[1],p1[2]-p[2]];}q.x=p[0];q.y=p[1];q.z=p[2];if(q.tl){if(q.lx!=null){h.rib(q.lx,q.ly,q.lz,q.x,q.y,q.z,q.tl[0],q.tl[1],q.tl[2],q.tl[3]);if(q.tl[4]&&!LOW)h.rib(q.lx,q.ly,q.lz,q.x,q.y,q.z,q.tl[4],"#fff1cf",q.tl[2]*1.25,q.tl[3]*.55);}q.lx=q.x;q.ly=q.y;q.lz=q.z;}if(q.tr)q.tr(q.x,q.y,q.z);if(q.grow)g=.25+.75*f;}
      var s=q.s*g;if(q.spin)Q.setFromEuler(Eu.set(q.t*q.spin,q.t*q.spin*.7,0));else if(q.fd)look(q.fd[0],q.fd[1],q.fd[2]);else if(q.d&&!q.up){look(q.d[0],q.d[1],q.d[2]);if(q.roll)Q.multiply(QR.setFromAxisAngle(Z,q.r0+q.t*q.roll));}else Q.identity();
      put(q.k,q.x,q.y,q.z,s,Q,q.flap!=null?s*(.15+1.5*Math.sin(q.t*13+q.flap)):q.grow&&g<1&&q.dn?s*g:null);if(LOW&&q.sh&&q.y>.4){k=q.sh*Math.max(.35,1-q.y*.09);put("shade",q.x,.09,q.z,k,Q.identity());}}
    WL.forEach(function(w){if(!w.on)return;w.t+=dt;if(w.t<0)return;var f=w.t/w.l;if(f>=1){w.on=0;w.m.visible=false;return;}var r=.8+(w.e.r-.8)*f;w.m.visible=true;w.m.position.set(w.e.x,w.e.y?w.e.y+(.75-w.e.y)*Math.min(1,f*1.6):.5+f*.25,w.e.z);w.m.rotation.y=w.e.a;w.m.scale.set(r,.9+f*.7,r);w.m.material.opacity=(.92-w.i*.1)*Math.min(1,f*6)*(1-f*f)*(w.e.gp?1.15:1);});
    if(DM&&DM.e){DM.t+=dt;if(DM.t>=0){f=DM.t/DM.l;if(f>=1){DM.e=null;DM.m.visible=false;}else{var a=Math.min(1,DM.t/.45),o=Math.min(1,(DM.l-DM.t)/.6);a=1-(1-a)*(1-a);DM.m.visible=true;DM.m.position.set(DM.e.x,(1-a)*3.5+.1,DM.e.z);DM.m.scale.set(DM.e.r*(.5+.5*a),2.5+Math.sin(time*2.2)*.12,DM.e.r*(.5+.5*a));DM.m.material.opacity=.42*a*o;}}}
    for(k in G){q=G[k];q.m.count=q.n;q.m.visible=q.n>0;if(q.n)q.m.instanceMatrix.needsUpdate=true;q.n=0;}
  }
  function clear(){IT.length=UP.length=0;NOV={};if(KA)KA.L.forEach(function(m){m.u_=0;m.o.visible=false;});if(SB)SB.L.forEach(function(m){m.u_=0;m.visible=false;});if(GS)GS.L.forEach(function(m){m.u_=0;m.o.visible=false;});if(PB)PB.L.forEach(function(m){m.u_=0;m.visible=false;});if(SU)SU.L.forEach(function(m){m.u_=0;m.i_=null;m.visible=false;});if(FN)FN.L.forEach(function(m){m.u_=0;m.o.visible=false;});if(LN)LN.L.forEach(function(m){m.u_=0;m.visible=false;});if(DF)DF.L.forEach(function(m){m.visible=false;});WL.forEach(function(w){w.on=0;w.m.visible=false;});if(DM){DM.e=null;DM.m.visible=false;}for(var k in G){G[k].n=0;G[k].m.visible=false;}}
  /* 빌린 모습의 하늘 유닛이 등에 메는 천 날개: 나무 살에 천을 댄 두 마디 */
  var WGM=null,WGG=null;
  function wing(){if(!WGG){var part=function(P,ribs,c1,c2){var L=[],i,g;for(i=1;i<P.length-1;i++){g=new T.BufferGeometry();var a=P[0],b=P[i],c=P[i+1],m=[(b[0]+c[0])/2*.93+a[0]*.07,(b[1]+c[1])/2*.93+a[1]*.07,0];
          g.setAttribute("position",new T.Float32BufferAttribute([a[0],a[1],0,b[0],b[1],0,m[0],m[1],.03, a[0],a[1],0,m[0],m[1],.03,c[0],c[1],0],3));L.push([g,i%2?c1:c2,null,1]);}
        ribs.forEach(function(r){var A=P[r[0]],B=P[r[1]],dx=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dx,dy);L.push([cyl(.012,.03,l,5),"#7a4a24",M((A[0]+B[0])/2,(A[1]+B[1])/2,-.012,0,0,-Math.atan2(dx,dy))]);});return mg(L);};
      WGG=[part([[0,.06],[.02,-.42],[.4,-.5],[.78,-.34],[.8,.3]],[[0,4],[0,2],[0,3]],"#f3e3c2","#e9b872"),part([[0,0],[-.02,-.64],[.42,-.6],[.8,-.34],[1.02,.12]],[[0,4],[0,3],[0,2],[0,1]],"#e9b872","#f3e3c2"),mg([[cyl(.1,.1,.12,10),"#7a4a24",M(0,0,0,Math.PI/2)],[new T.TorusGeometry(.1,.025,6,14),"#ffc65a",M(0,0,-.07)]])];
      WGM=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});}
    var g=new T.Group(),W_=[];g.add(new T.Mesh(WGG[2],WGM));[1,-1].forEach(function(s){var r=new T.Group(),i=new T.Mesh(WGG[0],WGM),o=new T.Mesh(WGG[1],WGM);r.position.set(s*.07,.02,-.03);r.rotation.order="YZX";r.rotation.y=s*.38;i.scale.x=s;o.scale.x=s;o.position.set(s*.8,.3,0);i.castShadow=o.castShadow=!LOW;r.add(i);var h_=new T.Group();h_.position.set(s*.8,.3,0);o.position.set(0,0,0);h_.add(o);r.add(h_);r.userData.o=h_;g.add(r);W_.push(r);});g.userData.w=W_;return g;}
  return {wing:wing,sty:function(e){var f=Y[e.y];if(f)f(e);},leap:leap,pose:pose,upd:upd,over:function(id){return NOV[id]!=null&&DT2-NOV[id]<.08;},put:function(k,x,y,z,s){put(k,x,y,z,s,Q.identity());},clear:clear,kinds:function(){for(var k in GEO)kind(k);}};
};
})();
