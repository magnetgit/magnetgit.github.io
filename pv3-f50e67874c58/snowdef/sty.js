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
    arrow:function(){return mg([[cyl(.018,.018,.8,5),"#b98a54",M(0,0,0,Math.PI/2)],[cone(.045,.16,4),"#eef4ff",M(0,0,.46,Math.PI/2)],[new T.BoxGeometry(.13,.01,.17),"#ff9a4a",M(0,0,-.34)],[new T.BoxGeometry(.01,.13,.17),"#ff9a4a",M(0,0,-.34)]]);},
    spike:function(){return mg([[cone(.055,.62,6),"#fff0d8",M(0,0,.12,Math.PI/2)],[cyl(.055,.045,.22,6),"#5a3a28",M(0,0,-.28,Math.PI/2)]]);},
    chunk:function(){return mg([[new T.IcosahedronGeometry(.42,1),"#f7fbff"],[new T.IcosahedronGeometry(.3,1),"#dfeaff",M(.22,-.1,.12)]]);},
    mound:function(){return mg([[sph(1,14,7),"#f4f9ff",M(0,0,0,0,0,0,1,.36,.8)],[sph(.6,12,6),"#e4eeff",M(.62,0,.3,0,0,0,1,.4,.9)],[sph(.5,12,6),"#eef5ff",M(-.6,0,-.25,0,0,0,1,.42,1)]]);},
    ball:function(){var L=[[sph(.72,18,14),"#6b4a30"]],n=54;for(var i=0;i<n;i++){var y=1-2*(i+.5)/n,r=Math.sqrt(1-y*y),a=i*2.39996,v=new V3(Math.cos(a)*r,y,Math.sin(a)*r),g=new T.ConeGeometry(.2,.12,5,1),q=new T.Quaternion().setFromUnitVectors(new V3(0,1,0),v);L.push([g,i%3?"#c98f4c":"#e6b56a",new T.Matrix4().compose(v.multiplyScalar(.74),q,new V3(1,1,1)),1]);}return mg(L);},
    shade:function(){return mg([[new T.CircleGeometry(1,20),"#26335c",M(0,0,0,-Math.PI/2)]]);}
  };
  var CAP={seed:30,arrow:48,spike:20,shade:24,plume:18,goose:12,chunk:14,mound:12,ember:20};
  function kind(k){var g=G[k];if(g)return g;var tr=k==="shade",gl=k==="ember"||k==="lamp"||k==="pouch",m=new T.InstancedMesh(GEO[k](),tr?new T.MeshBasicMaterial({color:"#26335c",transparent:true,opacity:.2,depthWrite:false}):new T.MeshLambertMaterial({vertexColors:true,side:k==="goose"?T.DoubleSide:T.FrontSide,emissive:gl?"#ff8a30":"#000000",emissiveIntensity:gl?.55:0}),CAP[k]||8);
    m.count=0;m.visible=false;m.frustumCulled=false;m.castShadow=!LOW&&!tr;if(tr)m.renderOrder=2;m.instanceMatrix.setUsage(T.DynamicDrawUsage);sc.add(m);return G[k]={m:m,n:0,c:CAP[k]||8};}
  function put(k,x,y,z,sx,q,sy,sz){var g=kind(k);if(g.n>=g.c)return;Mx.compose(P.set(x,y,z),q||Q.identity(),S.set(sx,sy==null?sx:sy,sz==null?sx:sz));g.m.setMatrixAt(g.n++,Mx);}
  function look(dx,dy,dz){D.set(dx,dy,dz);if(D.lengthSq()<1e-8)return Q.identity();var y=Math.atan2(D.x,D.z),x=-Math.atan2(D.y,Math.hypot(D.x,D.z));return Q.setFromEuler(Eu.set(x,y,0));}
  /* 물건 하나의 길: f(때 0~1) 가 자리를 돌려줌. end: 닿은 순간, stay: 박혀 있는 시간 */
  function fly(k,w,l,f,o){if(IT.length>150)IT.shift();o=o||{};o.k=k;o.t=-w;o.l=l;o.f=f;IT.push(o);}
  function arc(a,b,h){return function(f){return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f+Math.sin(f*Math.PI)*h,a[2]+(b[2]-a[2])*f];};}
  function muz(id,y){var a=h.who(id);if(!a)return null;a.sock("sock_muzzle",P,.6,.5);var r=[P.x,P.y,P.z];if(y)r[1]+=y;return r;}
  function head(id){var a=h.who(id);return a?[a.o.position.x,a.o.position.y+(a.h||1.6)*1.05,a.o.position.z]:null;}
  function mobP(id,x,z){var m=h.who(id);return m?[m.o.position.x,h.mid(m),m.o.position.z]:[x,.7,z];}
  function run(w,l,f){UP.push({t:-w,l:l,f:f});}
  function dust(x,z,n,v,c,w){for(var i=0;i<n;i++){var a=i/n*6.28+rn(.3),q=v*(.6+R()*.6);if(FX)FX.flip("puff",x+Math.cos(a)*.3,.35,z+Math.sin(a)*.3,.75+R()*.5,.5+R()*.2,{vx:Math.cos(a)*q,vz:Math.sin(a)*q,vy:.5,a:.8,w:w||0,c:c&&c[0],s:c&&c[1]});else if(!w)h.puff(x,.3,z,Math.cos(a)*q,.6,Math.sin(a)*q,.3,.6,.5,"#ffffff",.7);}}
  function chips(x,y,z,n,dx,dz,v,up,s,c){if(FX)for(var i=0;i<n;i++)FX.chip(x,y,z,dx*v*R()+rn(v*.5),up*(.5+R()*.8),dz*v*R()+rn(v*.5),s*(.7+R()*.6),.7+R()*.3,c&&c[0],c&&c[1]);}
  function flip(k,x,y,z,s,l,q){if(FX)FX.flip(k,x,y,z,s,l,q);}
  function mark(k,x,z,s,r,l,q){if(FX)FX.mark(k,x,z,s,r,l,q);}
  function warm(o){o=o||{};o.c=W[0];o.s=W[1];return o;}

  var Y={
    strafe:function(e){var n=LOW?8:12,a=muz(e.id);if(!a)return;var dx=e.x-e.x0,dz=e.z-e.z0,L=Math.hypot(dx,dz)||1;dx/=L;dz/=L;
      for(var i=0;i<n;i++){(function(i){var f=i/(n-1),s=i%2?.16:-.16,x=e.x0+(e.x-e.x0)*f-dz*s,z=e.z0+(e.z-e.z0)*f+dx*s,w=e.w+f*e.l,fl=.34;
        fly("seed",Math.max(0,w-fl),fl,arc(a,[x,.12,z],1.5),{s:1.35,stay:1.1,end:function(){chips(x,.15,z,3,dx,dz,1.6,2,.045);if(i%2===0)flip("spray",x,.3,z,.7,.26,{d:[dx*.4,.9,dz*.4]});mark("dent",x,z,.5,0,1.6);}});})(i);}},
    rake:function(e){var dx=e.x-e.x0,dz=e.z-e.z0,L=Math.hypot(dx,dz)||1,yaw=Math.atan2(dx,dz),n=LOW?4:6;dx/=L;dz/=L;
      fly("talon",Math.max(0,e.w-.3),e.l+.75,function(f){var t=f*(e.l+.75)-.3,q;if(t<0){q=-t/.3;return [e.x0-dx*q*3,.35+q*q*5,e.z0-dz*q*3];}if(t<e.l){q=t/e.l;return [e.x0+(e.x-e.x0)*q,.35,e.z0+(e.z-e.z0)*q];}q=(t-e.l)/.45;return [e.x+dx*q*3.4,.35+q*q*5.5,e.z+dz*q*3.4];},{s:1.5,sh:1.1});
      for(var i=0;i<n;i++){var f=(i+.5)/n,x=e.x0+(e.x-e.x0)*f,z=e.z0+(e.z-e.z0)*f,w=e.w+f*e.l;[-.42,0,.42].forEach(function(s){mark("drag",x-dz*s,z+dx*s,L/n*1.35,yaw,3.2,{w:w,c:"#dfe9ff",s:"#6f86c8"});});
        flip("spray",x,.45,z,1.5,.32,{w:w,d:[dx*.8,.5,dz*.8]});(function(x,z,w){run(w,.01,function(){chips(x,.2,z,LOW?3:6,dx,dz,4,3,.07);});})(x,z,w);}},
    stick:function(e){var a=muz(e.id);if(!a)return;fly("pouch",e.w,e.fl,function(f){var b=mobP(e.to,e.x,e.z);return arc(a,b,1.4)(f);},{s:1.1});
      var l0=e.l-.02,b=null;run(e.w+e.fl,l0,function(f,t){var m=h.who(e.to);if(m)b=mobP(e.to);if(!b)return;var k=1.1+f*.5+Math.sin(t*(4+f*5))*.07*f;put("pouch",b[0]+.18,b[1]+.32,b[2]+.22,k);if(R()<.12+f*.3)h.puff(b[0]+.18,b[1]+.6,b[2]+.22,rn(.2),.9,rn(.2),.1,.1,.4,"#ffb45a",.8);});},
    lamp:function(e){var a=muz(e.id,.3);if(!a)return;var o=Math.random()*6;fly("lamp",e.w,e.fl,function(f){var b=mobP(e.to,e.x,e.z),q=f*f*(3-2*f),y=arc(a,b,1.3)(q);y[1]+=Math.sin(f*9+o)*.18*(1-f);y[0]+=Math.cos(f*7+o)*.25*(1-f);return y;},{s:1.2,up:1,tr:function(x,y,z){if(R()<.4)h.puff(x,y-.2,z,rn(.2),-.2,rn(.2),.14,.1,.5,"#ffd68a",.7);},end:function(x,y,z){flip("ring",x,y,z,1.3,.4,warm({a:.8}));flip("burst",x,y,z,1.2,.36,warm());chips(x,y,z,4,0,0,2,2,.05,W);}});},
    vee:function(e){var a=h.who(e.id);if(!a)return;var y0=a.o.rotation.y,dx=Math.sin(y0),dz=Math.cos(y0),n=e.r+5,l=1.7;[[0,0],[-1,-1],[1,-1],[-2,-2],[2,-2]].forEach(function(o,i){var ox=dz*o[0]*1.05+dx*o[1]*.95,oz=-dx*o[0]*1.05+dz*o[1]*.95;
        fly("goose",e.w,l,function(f){var q=(f-.5)*2*n;return [e.x+ox+dx*q,4.1+Math.sin(f*6+i)*.12,e.z+oz+dz*q];},{s:1.05,flap:i*.9,sh:.75,fd:[dx,0,dz],tr:function(x,y,z){if(R()<.05)h.puff(x,y,z,rn(.3),-.7,rn(.3),.1,.02,1.2,"#ffffff",.85,.2);}});});
      (e.to||[]).forEach(function(id){run(e.w+l*.45,.01,function(){var b=h.who(id);if(!b)return;h.ring(b.o.position.x,b.o.position.z,.5,1.4,.6,"#ffc878",.75);for(var i=0;i<4;i++)flip("spray",b.o.position.x+rn(.5),.9,b.o.position.z+rn(.5),.9,.5,warm({d:[0,1,0],vy:1.4,w:i*.06,a:.8}));});});},
    parcel:function(e){var a=muz(e.id,.2);if(!a)return;fly("parcel",e.w,e.fl,function(f){return arc(a,head(e.to)||[e.x,1.6,e.z],1.9)(f);},{s:1.15,spin:5,end:function(x,y,z){flip("burst",x,y-.3,z,1.5,.4,warm());chips(x,y-.2,z,6,0,0,2,2.4,.06,["#e2503a","#8a2a1c"]);h.ring(e.x,e.z,.4,1.3,.6,"#ffc878",.75);}});},
    plume:function(e){var a=muz(e.id,.4);if(!a)return;(e.to||[]).forEach(function(id,i){fly("plume",e.w+i*.1,.55,function(f){return arc(a,head(id)||a,1.8)(f);},{s:1.25,end:function(x,y,z){flip("ring",x,y,z,1.2,.4,warm({a:.8}));chips(x,y,z,3,0,0,1.6,1.6,.05,EM);}});});},
    fan:function(e){var a=muz(e.id)||[e.x,1,e.z],y=Math.min(a[1],1.1);for(var i=0;i<8;i++){(function(i){var q=e.a+(i-3.5)*.185,sx=Math.sin(q),sz=Math.cos(q),r=e.r*(.92+R()*.12);fly("spike",e.w+(i%2)*.03,.3,function(f){return [e.x+sx*(.7+(r-.7)*f),y+(.12-y)*f*f,e.z+sz*(.7+(r-.7)*f)];},{s:1.25,stay:.9,end:function(x,yy,z){chips(x,.15,z,2,sx,sz,1.5,1.8,.045);}});})(i);}
      var X=Math.sin(e.a),Z_=Math.cos(e.a);flip("spray",e.x+X*1.1,y,e.z+Z_*1.1,2.1,.32,warm({w:e.w,d:[X,.05,Z_]}));},
    gather:function(e){run(e.w,.75,function(f){var k=1-f*f*.78,n=LOW?8:12,r=e.r*k,y=.2+Math.sin(f*Math.PI)*.5,i;for(i=0;i<n;i++){var a=i/n*6.283,b=(i+1)/n*6.283,x=e.x+Math.cos(a)*r,z=e.z+Math.sin(a)*r;h.rib(x,y*.4,z,e.x+Math.cos(b)*r,y*.4,e.z+Math.sin(b)*r,.09,"#c9a25c",.95,0);h.rib(x,y*.4,z,e.x,y+.9*f+.35,e.z,.05,"#a8824a",.85,0);}});},
    swell:function(e){for(var i=0;i<(LOW?2:4);i++)wall(e,i);},
    dump:function(e){var n=LOW?4:6,i,w=e.w;for(i=0;i<n;i++){(function(i){var a=i*2.4,q=i?e.r*.5*(.5+R()*.5):0,x=e.x+Math.cos(a)*q,z=e.z+Math.sin(a)*q,d=w+.2+i*.07,s=i?.75+R()*.4:1.35;
        fly("chunk",d,.42,function(f){return [x+.8*(1-f),.35+6.2*(1-f*f),z-.6*(1-f)];},{s:s,spin:3,sh:.9*s,end:function(){flip("puff",x,.7,z,1.9*s,.6,{vy:.5});chips(x,.4,z,LOW?3:6,0,0,3,3.4,.1);if(!i)h.quake&&h.quake(.12);}});})(i);}
      fly("mound",w+.68,.16,function(){return [e.x,0,e.z];},{s:e.r*.55,grow:1,stay:1.7,up:1});mark("splat",e.x,e.z,e.r*2.3,R()*6,3,{w:w+.7});
      [-1,1].forEach(function(k){var x=e.x+e.dx*2.5*k,z=e.z+e.dz*2.5*k;fly("mound",w+.8,.4,function(f){return [e.x+(x-e.x)*(.4+.6*f),0,e.z+(z-e.z)*(.4+.6*f)];},{s:e.r*.36,grow:1,stay:1.6,up:1});for(var i=0;i<(LOW?3:6);i++)flip("puff",e.x+e.dx*k*(.8+R()*.8)+rn(.7),.45,e.z+e.dz*k*(.8+R()*.8)+rn(.7),1.1+R()*.5,.62,{w:w+.78+R()*.15,vx:e.dx*k*4,vz:e.dz*k*4,a:.85});});},
    ember:function(e){var a=e.id?muz(e.id):[e.x0,.9,e.z0];if(!a)return;fly("ember",e.w,e.fl,function(f){return arc(a,mobP(e.to,e.x,e.z),e.id?1.2:.9)(f);},{s:e.id?1.4:1.1,spin:6,tr:function(x,y,z){h.puff(x,y,z,rn(.2),.4,rn(.2),.13,.05,.35,"#ff9a4a",.75);},end:function(x,y,z){flip("fire",x,y+.15,z,1.3,.6,{c:"#ffe0a0",s:"#e2602a",rot:0});flip("ring",x,y-.2,z,1,.3,warm({a:.7}));}});},
    rain:function(e){var a=muz(e.id),i,n=LOW?14:26,w=e.w;if(a)for(i=0;i<(LOW?4:8);i++)(function(i){var x=a[0]+rn(.4),z=a[2]+rn(.4);fly("arrow",w+i*.03,.4,function(f){return [x+(e.x-x)*f*.12,a[1]+f*9,z+(e.z-z)*f*.12];},{s:1.05});})(i);
      run(w,1.05,function(f){h.rim(e.x,e.z,e.r*(.55+.45*Math.min(1,f*2)),"#ffb45a",.55*Math.min(1,f*4));});
      for(i=0;i<n;i++)(function(i){var q=Math.sqrt((i+.5)/n)*e.r*.95,b=i*2.4,x=e.x+Math.cos(b)*q,z=e.z+Math.sin(b)*q;fly("arrow",w+.78+R()*.55,.24,function(f){return [x-1.3*(1-f),.22+7*(1-f),z-.5*(1-f)];},{s:1.05,stay:.8+R()*.5,end:function(){chips(x,.12,z,2,0,0,1.4,1.8,.045);if(i%3===0)flip("puff",x,.3,z,.7,.36,{vy:.4,a:.75});}});})(i);},
    quake:function(e){run(e.w,.01,function(){h.ring(e.x,e.z,.4,e.r*1.1,.7,"#ffb866",.85);h.ring(e.x,e.z,.2,e.r*.75,.55,"#fff0d0",.8);mark("crack",e.x,e.z,e.r*1.5,R()*6.28,2.8);h.quake&&h.quake(.14);h.gust(e.x,e.z,e.r*1.4,2.4);});var n=LOW?7:12;for(var i=0;i<n;i++){var a=i/n*6.283;flip("puff",e.x+Math.cos(a)*e.r*.35,.4,e.z+Math.sin(a)*e.r*.35,1,.55,warm({w:e.w,vx:Math.cos(a)*e.r*1.3,vz:Math.sin(a)*e.r*1.3,vy:.5,a:.75}));if(FX&&i%2===0)FX.spire(e.x+Math.cos(a)*e.r*.72,e.z+Math.sin(a)*e.r*.72,.55+R()*.3,.7,a,.25,e.w+.12,.8,"#e8d6bf","#8a6f5a");}},
    quilt:function(e){dome(e);}
  };
  /* 천천히 나아가는 굽은 소리 벽 */
  var WL=[],WG=null;
  function wall(e,i){if(!WG){WG=new T.CylinderGeometry(1,1,1,LOW?14:24,1,true,-.95,1.9);var u=WG.attributes.uv.array,c=new Float32Array(u.length/2*4);for(var j=0;j<u.length/2;j++){var s=Math.sin(u[j*2]*Math.PI);c[j*4]=1;c[j*4+1]=.66;c[j*4+2]=.24;c[j*4+3]=(u[j*2+1]>.5?.12:.95)*Math.pow(s,.6);}WG.setAttribute("color",new T.BufferAttribute(c,4));}
    var m=WL.filter(function(q){return !q.on;})[0];if(!m){m={m:new T.Mesh(WG,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}))};m.m.renderOrder=6;m.m.frustumCulled=false;sc.add(m.m);WL.push(m);}
    m.on=1;m.t=-e.w-i*.13;m.l=e.l;m.e=e;m.i=i;m.m.visible=false;m.m.material.color.set(i%2?"#ffd9a0":"#fff6e4");}
  /* 누비 담요: 위에서 내려앉아 둘레를 덮음 */
  var DM=null;
  function dome(e){if(!DM){var g=new T.SphereGeometry(1,LOW?16:28,LOW?6:10,0,6.283,0,Math.PI/2).toNonIndexed(),p=g.attributes.position.array,c=new Float32Array(p.length/3*3),C=["#e8a24e","#f6e3bd","#c9583c","#f0c476"].map(function(x){return new T.Color(x);});
      for(var f=0;f<p.length/9;f++){var x=(p[f*9]+p[f*9+3]+p[f*9+6])/3,z=(p[f*9+2]+p[f*9+5]+p[f*9+8])/3,q=C[(((Math.floor((x+2)*3.2)+Math.floor((z+2)*3.2)*2)%4)+4)%4];for(var j=0;j<3;j++){c[f*9+j*3]=q.r;c[f*9+j*3+1]=q.g;c[f*9+j*3+2]=q.b;}}
      g.setAttribute("color",new T.BufferAttribute(c,3));DM={m:new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}))};DM.m.renderOrder=5;sc.add(DM.m);}
    DM.t=-e.w;DM.l=e.l+.5;DM.e=e;DM.m.visible=false;}

  /* 몸이 뛰거나 굴러감: 자리와 보는 쪽만 잠깐 바꿈 */
  function leap(e,a){a.lp={e:e,t:-e.w,i:-1};if(e.y==="roll"&&FX)flip("puff",a.o.position.x,.6,a.o.position.z,1.6,.4,{});}
  function pose(a,dt){var L=a.lp,e=L.e,n=e.p.length,bx=a.o.position.x,by=a.o.position.y,bz=a.o.position.z,t,i,f,A,B,h_=e.h,go=n*e.dt,st=e.st||0,bk=.38;L.t+=dt;t=L.t;if(t<0)return;
    if(e.y==="roll"){var tt=n*e.dt;if(t>tt*2+.15){a.lp=null;a.o.visible=true;flip("puff",bx,.7,bz,1.5,.4,{});return;}f=Math.min(n,t<tt?t/e.dt:Math.max(0,(tt*2-t)/e.dt));i=Math.min(n-1,Math.floor(f));A=i?e.p[i-1]:[bx,bz];B=e.p[i];f-=i;var x=A[0]+(B[0]-A[0])*f,z=A[1]+(B[1]-A[1])*f;a.o.visible=false;L.r=(L.r||0)+(t<tt?1:-1)*dt*12;put("ball",x,.8,z,1.05,Q.setFromEuler(Eu.set(L.r,Math.atan2(B[0]-A[0],B[1]-A[1]),0)));
      if(R()<dt*40){flip("puff",x,.35,z,.9,.45,{vy:.5,a:.8});chips(x,.2,z,1,0,0,2,2,.07);}if((L.m=(L.m||0)+dt)>.1){L.m=0;mark("drag",x,z,1.5,Math.atan2(B[0]-A[0],B[1]-A[1]),2.4);}return;}
    if(e.y==="hop"&&e.to&&t<go)for(i=Math.floor(t/e.dt);i<n;i++){f=h.who(e.to[i]);if(f&&f.o&&f.o.visible)e.p[i]=[f.o.position.x,f.o.position.z];}
    if(t<go){i=Math.floor(t/e.dt);f=t/e.dt-i;A=i?e.p[i-1]:[bx,bz];B=e.p[i];}
    else if(t<go+st){i=n;A=B=e.p[n-1];f=1;h_=0;}
    else if(t<go+st+bk){i=n+1;f=(t-go-st)/bk;A=e.p[n-1];B=[bx,bz];}
    else{a.lp=null;h.puff(bx,.2,bz,0,.4,0,.4,.6,.4,"#ffffff",.7);return;}
    var dx=B[0]-A[0],dz=B[1]-A[1],d=Math.hypot(dx,dz),k=i<n&&d>1?Math.max(0,1-.75/d):1;if(i===n&&d<.01){var q0=e.p[n-1],ux=q0[0]-bx,uz=q0[1]-bz,ul=Math.hypot(ux,uz)||1;A=B=[q0[0]-ux/ul*.75,q0[1]-uz/ul*.75];dx=dz=0;}
    a.o.position.set(A[0]+dx*f*k,by*(i<n||i===n?1-Math.min(1,i===0?f:1):f)+Math.sin(f*Math.PI)*h_,A[1]+dz*f*k);if(d>.1&&i<n){a.o.rotation.y=Math.atan2(dx,dz);L.y=a.o.rotation.y;}else if(L.y!=null&&i<=n)a.o.rotation.y=L.y;
    if(i!==L.i){L.i=i;if(i>0&&i<=n){var c=e.p[i-1],m=e.to&&h.who(e.to[i-1]),y=m?h.mid(m):.4;flip("burst",c[0],y+.2,c[1],e.y==="saw"?2.4:1.5,.36,warm());flip("cut",c[0],y+.25,c[1],1.9,.3);chips(c[0],y,c[1],e.y==="saw"?12:6,0,0,3.4,3.4,.08);h.gust(c[0],c[1],2.6,1.8);if(e.y==="saw"){mark("crack",c[0],c[1],3.6,R()*6.28,3);dust(c[0],c[1],7,3.4);h.quake&&h.quake(.12);}}}
    if(i===n&&st&&(L.c=(L.c||0)+dt)>.05){L.c=0;var S0=e.p[n-1],sx=Math.sin(L.y||0),sz=Math.cos(L.y||0);chips(S0[0]+sx*.3,.3,S0[1]+sz*.3,LOW?2:4,sx,sz,6,3.2,.075);if(R()<.4)flip("spray",S0[0]+sx*.8,.5,S0[1]+sz*.8,1.5,.24,{d:[sx*.8,.55,sz*.8]});}
  }

  function upd(dt,L,time){var i,q,f,p,k;
    /* 받은 도움: 꽂힌 깃털, 따뜻한 짐, 두 배가 될 다음 발 */
    (L||[]).forEach(function(t){if(!(t.fea>0||t.prc>0||t.nx>0))return;var b=head(t.id);if(!b)return;
      if(t.fea>0){f=Math.min(1,t.fea*2);put("plume",b[0]+.34,b[1]-.12+Math.sin(time*1.7)*.03,b[2]-.1,1.05*f,Q.setFromEuler(Eu.set(-1.25,.6+Math.sin(time*1.3)*.12,.25)));}
      if(t.prc>0&&R()<dt*5)h.puff(b[0]+rn(.4),b[1]-.6,b[2]+rn(.4),rn(.1),.8,rn(.1),.16,.25,.8,"#ffd9a8",.6);
      if(t.nx>0&&R()<dt*5)h.puff(b[0]+rn(.4),b[1]-.2,b[2]+rn(.4),rn(.15),.5,rn(.15),.1,.02,.7,"#ffc05a",.9);});
    for(i=UP.length-1;i>=0;i--){q=UP[i];q.t+=dt;if(q.t<0)continue;q.f(Math.min(1,q.t/q.l),q.t);if(q.t>=q.l)UP.splice(i,1);}
    for(i=IT.length-1;i>=0;i--){q=IT[i];q.t+=dt;if(q.t<0)continue;var g=1;
      if(q.t>=q.l){if(!q.dn){q.dn=1;p=q.f(1);q.x=p[0];q.y=p[1];q.z=p[2];if(q.end)q.end(p[0],p[1],p[2]);if(!q.stay){IT.splice(i,1);continue;}}f=(q.t-q.l)/q.stay;if(f>=1){IT.splice(i,1);continue;}g=f>.7?(1-f)/.3:1;}
      else{f=q.t/q.l;p=q.f(f);if(q.x!=null&&!q.up){D.set(p[0]-q.x,p[1]-q.y,p[2]-q.z);if(D.lengthSq()>1e-7)q.d=[D.x,D.y,D.z];}else if(!q.up){var p1=q.f(Math.min(1,f+.02));q.d=[p1[0]-p[0],p1[1]-p[1],p1[2]-p[2]];}q.x=p[0];q.y=p[1];q.z=p[2];if(q.tr)q.tr(q.x,q.y,q.z);if(q.grow)g=.25+.75*f;}
      var s=q.s*g;if(q.spin)Q.setFromEuler(Eu.set(q.t*q.spin,q.t*q.spin*.7,0));else if(q.fd)look(q.fd[0],q.fd[1],q.fd[2]);else if(q.d&&!q.up)look(q.d[0],q.d[1],q.d[2]);else Q.identity();
      put(q.k,q.x,q.y,q.z,s,Q,q.flap!=null?s*(.15+1.5*Math.sin(q.t*13+q.flap)):q.grow&&g<1&&q.dn?s*g:null);if(LOW&&q.sh&&q.y>.4){k=q.sh*Math.max(.35,1-q.y*.09);put("shade",q.x,.09,q.z,k,Q.identity());}}
    WL.forEach(function(w){if(!w.on)return;w.t+=dt;if(w.t<0)return;var f=w.t/w.l;if(f>=1){w.on=0;w.m.visible=false;return;}var r=.8+(w.e.r-.8)*f;w.m.visible=true;w.m.position.set(w.e.x,.5+f*.25,w.e.z);w.m.rotation.y=w.e.a;w.m.scale.set(r,.9+f*.7,r);w.m.material.opacity=(.92-w.i*.1)*Math.min(1,f*6)*(1-f*f);});
    if(DM&&DM.e){DM.t+=dt;if(DM.t>=0){f=DM.t/DM.l;if(f>=1){DM.e=null;DM.m.visible=false;}else{var a=Math.min(1,DM.t/.45),o=Math.min(1,(DM.l-DM.t)/.6);a=1-(1-a)*(1-a);DM.m.visible=true;DM.m.position.set(DM.e.x,(1-a)*3.5+.1,DM.e.z);DM.m.scale.set(DM.e.r*(.5+.5*a),2.5+Math.sin(time*2.2)*.12,DM.e.r*(.5+.5*a));DM.m.material.opacity=.42*a*o;}}}
    for(k in G){q=G[k];q.m.count=q.n;q.m.visible=q.n>0;if(q.n)q.m.instanceMatrix.needsUpdate=true;q.n=0;}
  }
  function clear(){IT.length=UP.length=0;WL.forEach(function(w){w.on=0;w.m.visible=false;});if(DM){DM.e=null;DM.m.visible=false;}for(var k in G){G[k].n=0;G[k].m.visible=false;}}
  return {sty:function(e){var f=Y[e.y];if(f)f(e);},leap:leap,pose:pose,upd:upd,clear:clear,kinds:function(){for(var k in GEO)kind(k);}};
};
})();
