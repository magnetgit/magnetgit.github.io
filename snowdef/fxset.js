/* 눈고개 수비대 · 무기마다 쓰는 효과 묶음(보이기만). 그리는 부품은 fx.js, 부르는 곳은 view.js. 표: _handoff/snowdef-효과표.md
   pre 쏘기 전 · shot 나갈 때 · fly 날아갈 때 · hit 맞을 때 · boom 터질 때. 참을 돌려주면 예전 효과를 대신함
   자주 쏘는 타워는 그림을 아끼고, 화면에 그림이 많으면(busy) 덧붙이는 그림부터 뺌 */
(function(){
"use strict";
window.SDFXS=function(T,FX,h){
  var rnd=h.rnd,puff=h.puff,who=h.who,mid=h.mid,R=Math.random,v3=new T.Vector3(),v4=new T.Vector3(),mark=FX.mark,chip=FX.chip;
  /* 색: [밝은 쪽, 그늘] */
  var SNOW=["#ffffff","#86a6ea"],ICE=["#dff6ff","#5f9df0"],RUNE=["#c9fff4","#38b6c8"],WATER=["#e2f6ff","#3f8fdc"],COCOA=["#c98a58","#6e3f2a"],LAVA=["#ffb45a","#c2452a"],STEAM=["#fffaf2","#c9b6b8"],WARM=["#fff0cc","#eea24e"],SOUND=["#efe4ff","#8a63e6"],BASS=["#d5dbff","#5358d8"],SHELL=["#e2b074","#8a5a34"],BURR=["#d2dc88","#6f7a35"],FIRE=["#ffcf66","#ea5c24"],SMOKE=["#8d8794","#55505f"],EMBER=["#ffb04a","#d8481c"],FROST=["#dbf5ff","#4f86ee"],VIO=["#e4d8ff","#6b52d6"],COLD=["#e6f1ff","#8f9ff0"],BFIRE=["#c4f4ff","#3f7df0"],WOOD=["#d29a62","#7a4d30"],PAPER=["#ff8f8f","#ffd25e","#7fd6a0","#7fb8ff","#d79bff"];
  /* 몸에서 터지는 그림은 맞은 몹이 움찔하는 모습을 가리지 않게: 크기를 줄이고(SZ), 쏜 쪽 몸 가장자리에, 살짝 뒤로 놓고(BK), 짧게(LF) */
  var SZ=1,BK=0,LF=1;
  function flip(k,x,y,z,s,l,q){if(SZ===1)return FX.flip(k,x,y,z,s,l,q);var side=k==="spray"||k==="cut";return FX.flip(k,x,y,side?z:z-BK,s*(side?.8:SZ),l*LF,q);}
  function onBody(f){SZ=.7;BK=.12;LF=.8;try{return f();}finally{SZ=1;BK=0;LF=1;}}
  function c(q,p){q=q||{};q.c=p[0];q.s=p[1];return q;}
  function busy(){return FX.load()>.55;}
  function dir(s){var x=s.x-s.x0,y=(s.y||.8)-s.y0,z=s.z-s.z0;if(s.arc)y=Math.hypot(x,z)*.7;var l=Math.hypot(x,y,z)||1;return [x/l,y/l,z/l];}
  function chips(n,x,y,z,dx,dz,sp,up,sz,l,p,p2){for(var i=0;i<n;i++){var v=sp*(.5+R()*.8),a=rnd(1.9),C=Math.cos(a),S=Math.sin(a);chip(x,y,z,(dx*C+dz*S)*v,up*(.4+R()),(dz*C-dx*S)*v,sz*(.7+R()*.7),l*(.8+R()*.3),i%3||!p2?p[0]:p2[0],p[1]);}}
  function around(n,x,y,z,sp,up,sz,l,p,p2){for(var i=0;i<n;i++){var a=i/n*6.28+R(),v=sp*(.5+R()*.7);chip(x,y,z,Math.cos(a)*v,up*(.4+R()),Math.sin(a)*v,sz*(.7+R()*.7),l*(.8+R()*.3),i%3||!p2?p[0]:p2[0],p[1]);}}
  /* 쏘기 전: 둘레의 가루가 끝으로 빨려 듦 */
  function gather(x,y,z,r,col,sz){var a=R()*6.28,e=R()*2-1,l=.2,X=Math.cos(a)*r,Z=Math.sin(a)*r,Y=e*r*.7;puff(x+X,y+Y,z+Z,-X/l,-Y/l,-Z/l,sz||.13,-.3,l,col,.95);}
  function tip(s){var a=who(s.id);if(!a)return null;if(s.k==="h_sling"){var b=a.b&&(a.pch||(a.pch=a.b.getObjectByName("w_pouch")));if(b)return b.getWorldPosition(v3);}if(!a.sock)return null;a.sock(s.h2?"sock_muzzle2":"sock_muzzle",v3,.62,.55);return v3;}
  var PRE={h_sling:[.3,.55,"#ffffff",30],h_ball:[.42,.5,"#8ff0e6",34],h_blaster:[.24,.8,"#ffffff",40],h_staff:[.4,.75,"#a8ecff",38],penga:[.45,.6,"#a8ecff",26]};
  function pre(s,dt){var q=PRE[s.k];if(!q||s.w>q[0]||R()>dt*q[3])return;var p=tip(s);if(p)gather(p.x,p.y,p.z,q[1],q[2]);}

  /* 큰 총의 연기. 화면 쪽으로 쏠 때(d[2]>0)는 연기가 얼굴 앞에 겹치므로 그만큼 작게, 낮게, 앞으로 보냄 */
  function blast(x,y,z,d,k){var f=Math.max(0,d[2]),m=k*(1-.42*f),o=.95+.2*f,l=1-.3*f,i;y-=.5*f;
    flip("ring",x+d[0]*(.3+.5*f),y+d[1]*.3,z+d[2]*(.3+.5*f),1.45*m,.3*l);flip("spray",x+d[0]*o,y+d[1]*.95,z+d[2]*o,1.95*m,.34*l,{d:d});
    for(i=-1;i<2;i+=2)flip("puff",x-d[2]*.3*i+d[0]*.5,y+.05,z+d[0]*.3*i+d[2]*.5,.78*m,.46*l,{vx:-d[2]*1.3*i+d[0]*1.9,vz:d[0]*1.3*i+d[2]*1.9,vy:.5*(1-f),a:.8});}
  var A={}; /* 무기별 */
  A.h_sling={
    shot:function(s,d,x,y,z){flip("ring",x+d[0]*1,y+d[1]*1,z+d[2]*1,.5,.2,{a:.75});flip("spray",x+d[0]*1.15,y+d[1]*1.15,z+d[2]*1.15,.75,.24,{d:d});chips(4,x+d[0]*.9,y+d[1]*.9,z+d[2]*.9,d[0],d[2],3.6,1.2,.04,.4,SNOW);},
    w:.42,L:2.6,p:["#ffffff","#8fb4ff"],dust:15,
    hit:function(s,x,y,z,dx,dz){flip("burst",x,y,z,1.75,.38);flip("spray",x+dx*.8,y+.25,z+dz*.8,1.6,.36,{d:[dx*.92,.38,dz*.92],w:.03});if(!busy())flip("puff",x+dx*.4,y-.1,z+dz*.4,1.15,.5,{w:.14,vy:.5,vx:dx*.9,vz:dz*.9,a:.75});chips(10,x,y,z,dx,dz,4,3,.09,.75,SNOW,ICE);mark("splat",x+dx*.6,z+dz*.6,1.7+R()*.5,R()*6.28,3.2,{w:.12});}};
  A.h_ball={
    shot:function(s,d,x,y,z){flip("spray",x+d[0]*.5,y+d[1]*.5,z+d[2]*.5,.85,.26,{d:d});chips(4,x,y,z,d[0],d[2],3,1.4,.05,.45,RUNE);},
    w:.5,L:2,p:["#ffffff","#5cc6d4"],dust:22,dc:RUNE,
    hit:function(s,x,y,z,dx,dz){flip("burst",x,y,z,2,.42);flip("ring",x,y,z,2.1,.42,c({w:.06,a:.85},RUNE));flip("spray",x+dx*.7,y+.2,z+dz*.7,1.5,.36,{d:[dx*.92,.38,dz*.92],w:.03});chips(10,x,y,z,dx,dz,4,3.2,.09,.8,SNOW,RUNE);mark("rune",x+dx*.3,z+dz*.3,3,R()*6.28,2.6,{w:.1,c:"#e6fffb",s:"#4cc3d0"});}};
  A.h_blaster={
    shot:function(s,d,x,y,z){blast(x,y,z,d,1);chips(6,x,y,z,d[0],d[2],4,2,.08,.6,SNOW);},
    w:.85,L:2.4,p:["#ffffff","#8fb4ff"],dust:30};
  A.h_staff={
    shot:function(s,d,x,y,z){flip("ice",x-d[0]*.1,y-d[1]*.1,z-d[2]*.1,.75,.24,c({a:.85},ICE));},
    w:.2,L:1.4,p:["#f2fdff","#58b4f2"],dust:26,dc:ICE};
  A.peng={
    shot:function(s,d,x,y,z){flip("ring",x+d[0]*.3,y+d[1]*.3,z+d[2]*.3,.6,.2,{a:.8});chips(2,x,y,z,d[0],d[2],1.6,1.2,.04,.4,SNOW);},
    w:.22,L:2.6,p:["#fff6e4","#c9a06a"],dust:0,
    hit:function(s,x,y,z,dx,dz){flip("spray",x+dx*.5,y+.1,z+dz*.5,1.1,.3,{d:[dx*.95,.25,dz*.95]});chips(4,x,y,z,dx,dz,3.4,2.2,.06,.55,SNOW,SHELL);}};
  A.pengb={shot:function(s,d,x,y,z){chips(2,x,y,z,d[0],d[2],1.6,1.2,.04,.4,SNOW);},w:.17,L:1.8,p:A.peng.p,dust:0,hit:function(s,x,y,z,dx,dz){flip("spray",x+dx*.4,y+.1,z+dz*.4,.8,.26,{d:[dx*.95,.25,dz*.95]});chips(2,x,y,z,dx,dz,3,2,.05,.5,SNOW,SHELL);}};
  A.penga={
    shot:function(s,d,x,y,z){flip("ring",x+d[0]*.4,y+d[1]*.4,z+d[2]*.4,1.1,.28,c({},ICE));flip("spray",x+d[0]*.8,y+d[1]*.8,z+d[2]*.8,1.2,.3,c({d:d},ICE));},
    w:.42,L:5,p:["#f2fdff","#4fb0f4"],dust:30,dc:ICE,
    hit:function(s,x,y,z,dx,dz){flip("ice",x-dx*.7,y+.1,z-dz*.7,1.9,.36,c({},ICE));flip("spray",x+dx*.9,y+.1,z+dz*.9,1.8,.34,c({d:[dx,.12,dz],w:.02},ICE));chips(7,x,y,z,dx,dz,5,2.4,.09,.7,ICE);mark("crack",x+dx*.8,z+dz*.8,2,R()*6.28,2.8,{w:.08,c:"#eafaff",s:"#5f9df0"});}};
  /* 다람쥐: 1초에 네 발이 넘으므로 조각 위주. 세 발에 한 번만 작은 터짐 */
  var nq=0;
  /* 총구 연기: 앞으로 짧게 뿜고 위로 풀리는 또렷한 뭉치. 밝게 번쩍이지 않음 */
  function smoke(x,y,z,d,k){flip("spray",x+d[0]*.2*k,y+d[1]*.2*k,z+d[2]*.2*k,.85*k,.18,{d:d,a:.9});flip("puff",x+d[0]*.12,y+.08,z+d[2]*.12,.62*k,.36,{vx:d[0]*.7,vy:.7,vz:d[2]*.7,gs:.9,a:.9});}
  A.squ={
    shot:function(s,d,x,y,z){smoke(x,y,z,d,.95);var a=who(s.id),q=a&&a.sk&&a.sk.w_drum;if(q)q.getWorldPosition(v3);else v3.set(x-d[0]*.3,y,z-d[2]*.3);chip(v3.x-d[2]*.12,v3.y+.1,v3.z+d[0]*.12,-d[2]*2+rnd(.8),2+R(),d[0]*2+rnd(.8),.06,.55,SHELL[0],SHELL[1]);},
    w:.13,L:1.1,p:["#f0c890","#a86a38"],dust:0,
    hit:function(s,x,y,z,dx,dz){chips(2,x,y,z,-dx,-dz,2,2.2,.05,.45,SHELL);if(++nq%3===0&&!busy())flip("burst",x,y,z,.7,.24,c({},["#fff3de","#c79a62"]));}};
  A.squa=A.squ;
  A.squb={
    shot:function(s,d,x,y,z){smoke(x,y,z,d,1.35);},w:.24,L:1.6,p:["#e2e8a6","#77833c"],dust:0,hit:function(){}};
  A.beav={
    shot:function(s,d,x,y,z){blast(x,y,z,d,1);},
    w:.75,L:2.6,p:["#ffffff","#8fb4ff"],dust:24};
  A.beava=Object.assign({},A.beav,{w:1.05,L:3.4,pre:1});
  A.beavb=Object.assign({},A.beav,{shot:function(s,d,x,y,z){if(s.cz)flip("puff",x+d[0]*1.1,y+d[1]*.6,z+d[2]*1.1,.42,.26,{vx:d[0]*3,vy:.3,vz:d[2]*3,a:.5});else blast(x+d[0]*.35,y,z+d[2]*.35,d,s.cap?.62:1);},hit:function(s,x,y,z){if(s.cz){flip("burst",x,y,z,1.1,.3,c({},["#fff0c0","#ff9a4a"]));chips(3,x,y,z,0,0,2.4,2,.06,.5,WARM);}},w:.4,L:2.4,p:["#fff0c0","#ff9a4a"],dust:26,dc:WARM});
  A.pool={
    shot:function(s,d,x,y,z){flip("drop",x+d[0]*.15,y+.05,z+d[2]*.15,.8,.26,c({rot:0},LAVA));},w:.3,L:1.7,p:LAVA,dust:26,dc:LAVA,
    hit:function(s,x,y,z){flip("drop",x,.75,z,3.4,.44,c({rot:0},LAVA));flip("puff",x,.7,z,1.8,.8,c({vy:1.1,w:.1,a:.75},STEAM));around(8,x,.3,z,2.6,3.6,.09,.7,LAVA,COCOA);}};
  A.walb={
    shot:function(s,d,x,y,z){var g=.35;flip("spray",x+d[0]*.7,g+.2,z+d[2]*.7,1.8,.34,{d:[d[0],.2,d[2]]});flip("ring",x+d[0]*.3,y,z+d[2]*.3,1,.26);},w:.34,L:2.2,p:["#ffffff","#8fb4ff"],dust:44,low:1,
    hit:function(s,x,y,z,dx,dz){flip("burst",x,y,z,1.9,.38);flip("spray",x+dx*.8,y+.2,z+dz*.8,1.7,.34,{d:[dx*.95,.25,dz*.95],w:.03});chips(8,x,y,z,dx,dz,4.4,3,.1,.75,SNOW,ICE);mark("splat",x+dx*.5,z+dz*.5,1.7,R()*6.28,2.8,{w:.1});}};
  A.hook={
    shot:function(s,d,x,y,z){flip("ring",x+d[0]*.3,y+d[1]*.3,z+d[2]*.3,.9,.26,c({},WATER));chips(4,x,y,z,d[0],d[2],2.6,1.6,.05,.5,WATER);},w:.2,L:1.4,p:WATER,dust:30,dc:WATER,
    hit:function(s,x,y,z,dx,dz){flip("drop",x,y+.3,z,2.3,.4,c({rot:0},WATER));flip("burst",x,y,z,1.1,.3);chips(6,x,y,z,dx,dz,3,3,.07,.7,WATER,SNOW);}};
  A.hooka=Object.assign({},A.hook,{w:0,dust:14,hit:function(){}});
  A.hookb=Object.assign({},A.hook,{w:.32,L:2.2});

  /* 상대 탑의 탄: 푸른 얼음과 보라 */
  A.e_spire={
    shot:function(s,d,x,y,z){flip("ice",x,y,z,1.8,.36,c({},VIO));flip("ring",x+d[0]*.4,y+d[1]*.4,z+d[2]*.4,1.5,.32,c({},FROST));chips(5,x,y,z,d[0],d[2],3,1.6,.08,.6,FROST,VIO);},
    w:.5,L:5.5,p:["#e2f6ff","#6a58dc"],dust:40,dc:VIO,
    hit:function(s,x,y,z,dx,dz){flip("ice",x-dx*.2,y+.1,z-dz*.2,2.1,.42,c({},FROST));flip("spray",x+dx*.8,y+.1,z+dz*.8,1.6,.34,c({d:[dx*.95,.2,dz*.95],w:.02},VIO));chips(8,x,y,z,dx,dz,4,3,.1,.8,FROST,VIO);mark("crack",x+dx*.4,z+dz*.4,2.3,R()*6.28,2.8,{w:.06,c:"#e6f3ff",s:"#6f6be0"});}};
  A.e_cata={
    shot:function(s,d,x,y,z){flip("puff",x,y,z,1.9,.6,c({vx:d[0]*2,vy:1,vz:d[2]*2,a:.85},COLD));flip("spray",x+d[0],y+d[1],z+d[2],2,.36,c({d:d},COLD));chips(6,x,y,z,d[0],d[2],3,2,.1,.7,FROST);},
    w:1.1,L:3.6,p:["#eaf4ff","#7f86e8"],dust:34,dc:FROST};
  A.aa=A.aau=A.pengb||A.peng;
  function shot(s){var q=A[s.k];if(!q)return false;s.sd=R()*9;q.shot(s,dir(s),s.x0,s.y0,s.z0);return true;}
  function fly(s,x,y,z,dt){var q=A[s.k];if(!q)return false;
    if(q.w&&!s.mt){var dx=x-s.px,dy=y-s.py,dz=z-s.pz,l=Math.hypot(dx,dy,dz);if(l>1e-4){dx/=l;dy/=l;dz/=l;var L=Math.min(q.L,Math.hypot(x-s.x0,y-s.y0,z-s.z0));FX.comet(x+dx*.12,y+dy*.12,z+dz*.12,x-dx*L,y-dy*L,z-dz*L,s.cap?q.w*.6:q.w,s.sd||0,q.p[0],q.p[1]);}}
    if(q.dust&&R()<dt*q.dust){var p=q.dc||SNOW;chip(x+rnd(.25),q.low?.2:y+rnd(.25),z+rnd(.25),rnd(1),q.low?1.5+R():rnd(1),rnd(1),.04+R()*.04,.4,p[0],p[1]);}
    return true;}
  function hit(s,dx,dz){var q=A[s.k];if(!q)return false;var l=Math.hypot(dx,dz)||1;if(q.hit)onBody(function(){q.hit(s,s.px-dx/l*.4,s.py+.1,s.pz-dz/l*.4,dx/l,dz/l);});return true;}

  /* 넓게 터지는 것. e.r 은 터지는 반지름 */
  var B={
    shell:function(e,y,r){var big=r>4,n=big?6:4,i,a;flip("burst",e.x,y+.7,e.z,r*(big?.85:1.15),.38);for(i=0;i<n;i++){a=i/n*6.28+.4;flip("puff",e.x+Math.cos(a)*r*.5,.6,e.z+Math.sin(a)*r*.5,r*(big?.32:.4),.42+R()*.12,{w:.05,vx:Math.cos(a)*r*.7,vz:Math.sin(a)*r*.7,vy:.5,a:.85});}
      around(big?18:11,e.x,.5,e.z,r*1.1,big?7:5,big?.17:.12,1,SNOW,ICE);mark("dent",e.x,e.z,r*(big?1.05:1.2),R()*6.28,2.4,{w:.06,a:.6});if(big)h.quake(1);},
    fw:function(e,y,r){y=Math.max(y,1.6);flip("burst",e.x,y,e.z,r*1.5,.46,c({},WARM));flip("ring",e.x,y,e.z,r*1.6,.44,c({w:.05,a:.8},WARM));for(var i=0;i<16;i++){var a=R()*6.28,v=r*(.6+R()*1.1);chip(e.x,y,e.z,Math.cos(a)*v,2+R()*3.5,Math.sin(a)*v,.09,1.5+R()*.5,PAPER[i%5],PAPER[(i+3)%5]);}},
    burr:function(e,y,r){flip("ice",e.x,Math.max(y,.7),e.z,r*1.15,.34,c({},BURR));around(7,e.x,.7,e.z,r*1.5,2.6,.07,1.2,BURR,SHELL);},
    net:function(e,y,r){flip("ring",e.x,Math.max(1.4,y),e.z,r*1.3,.36,c({a:.8},WATER));around(8,e.x,1.8,e.z,r*.9,2,.06,.7,WATER);},
    blaster:function(e,y,r){flip("burst",e.x,y+.4,e.z,r*1.45,.4);for(var i=0;i<4;i++){var a=i/4*6.28+R();flip("puff",e.x+Math.cos(a)*r*.6,.5,e.z+Math.sin(a)*r*.6,r*.48,.42,{w:.05,vx:Math.cos(a)*r*.9,vz:Math.sin(a)*r*.9,vy:.6,a:.85});}around(12,e.x,y+.3,e.z,r*1.5,5,.12,.9,SNOW,ICE);if(!e.hi)mark("dent",e.x,e.z,r*1.5,R()*6.28,2.2,{w:.06,a:.65});},
    staff:function(e,y,r){flip("ice",e.x,y+.8,e.z,r*1.05,.44,c({},ICE));flip("ring",e.x,.5,e.z,r*1.3,.4,c({a:.7,w:.03},ICE));around(8,e.x,.6,e.z,r*.9,4,.09,.8,ICE);if(e.hi)return;
      for(var i=0;i<8;i++){var a=i/8*6.28+rnd(.3),q=r*(.6+R()*.25);FX.spire(e.x+Math.cos(a)*q,e.z+Math.sin(a)*q,.5+R()*.2,.7+R()*.7,Math.atan2(-Math.sin(a),Math.cos(a)),-.45-R()*.2,.03+i%3*.03,.65+R()*.2);}mark("crack",e.x,e.z,r*2,R()*6.28,2.6,{w:.05,c:"#eafaff",s:"#5f9df0"});}
  };
  /* 특성: 작은 눈덩이, 끌려 떨어질 때의 눈보라, 끝소리 */
  B.clus=function(e,y,r){flip("burst",e.x,y+.4,e.z,r*1.5,.34);around(5,e.x,.5,e.z,r*1.2,3.4,.1,.7,SNOW,ICE);mark("dent",e.x,e.z,r*1.4,R()*6.28,1.8,{a:.5});};
  B.slam=function(e,y,r){flip("ring",e.x,.35,e.z,r*1.9,.4,c({a:.85},WATER));for(var i=0;i<5;i++){var a=i/5*6.28;flip("puff",e.x+Math.cos(a)*r*.4,.4,e.z+Math.sin(a)*r*.4,r*.5,.45,{vx:Math.cos(a)*r,vz:Math.sin(a)*r,vy:.4,a:.8});}mark("dent",e.x,e.z,r*1.4,R()*6.28,2,{a:.6});};
  B.echo=function(e,y,r){flip("ring",e.x,Math.max(.8,y),e.z,r*2,.42,c({a:.9},VIO));flip("ring",e.x,Math.max(.8,y),e.z,r*1.3,.34,c({w:.06,a:.8},VIO));};
  B.ecata=function(e,y,r){var i,a;flip("burst",e.x,1,e.z,r*1.15,.42,c({},COLD));flip("ice",e.x,1,e.z,r*.95,.4,c({w:.03},FROST));for(i=0;i<5;i++){a=i/5*6.28+R();flip("puff",e.x+Math.cos(a)*r*.55,.55,e.z+Math.sin(a)*r*.55,r*.42,.5,c({w:.05,vx:Math.cos(a)*r*.8,vz:Math.sin(a)*r*.8,vy:.4,a:.8},COLD));}
      for(i=0;i<7;i++){a=i/7*6.28+rnd(.3);FX.spire(e.x+Math.cos(a)*r*.8,e.z+Math.sin(a)*r*.8,.5+R()*.2,.7+R()*.6,Math.atan2(-Math.sin(a),Math.cos(a)),-.5-R()*.2,.03+i%3*.03,.6+R()*.2,i%2?"#c4b8ff":"#bfe4ff",i%2?"#6b52d6":"#5f8fe6");}
      around(12,e.x,.5,e.z,r*1.2,5,.14,.95,FROST,VIO);mark("dent",e.x,e.z,r*1.5,R()*6.28,2.6,{w:.06,a:.65,s:"#7476d8"});};
  function boom(e,y){var f=B[e.k];if(!f)return false;if(e.k==="ecata"||e.k==="net")f(e,y,e.r);else onBody(function(){f(e,y,e.r);});return true;}

  /* 눈삽: 들어 올릴 때 발치의 눈이 끌려 올라옴 → 날이 지난 길 그대로의 휜 면(view.js swing) → 벤 자국 → 쓸린 호와 솟는 얼음. 얼음은 몹을 가리지 않게 닿는 끝과 양옆에 세우고 빨리 낮춤 */
  /* 눈삽 날이 닿는 순간부터 날 끝을 따라 눈이 튐 (i: 0 닿는 순간, 1·2 지나가며) */
  function tip(g,i){var q=h.hero();if(!q||!q.wg)return;q.wg.getWorldPosition(v3);var hb=q.b&&q.b.getObjectByName("handL");if(hb){hb.getWorldPosition(v4);v3.sub(v4).multiplyScalar(/^fox/.test(q.an)?1.2:1).add(v4);}var x=v3.x,y=Math.max(.2,Math.min(1.6,v3.y)),z=v3.z,S=Math.sin(g),C=Math.cos(g),k;flip("puff",x,y,z,.95-i*.15,.34,{vx:S*2.2,vy:.5,vz:C*2.2,a:.85-i*.15});
    for(k=0;k<6-i*2;k++)chip(x,y,z,S*3+rnd(3),1.6+R()*2.4,C*3+rnd(3),.06+R()*.07,.6,k%2?"#ffffff":"#bfe9ff");}
  function sweep(x,z,g,r){var i,a;mark("arc",x,z,r*2.1,g+Math.PI,2.6,{w:.04});
    for(i=0;i<4;i++){a=g-.9+i*.6;var S=Math.sin(a),C=Math.cos(a);flip("puff",x+S*r*.7,.3,z+C*r*.7,.75+R()*.25,.36+R()*.08,{w:.02,vx:S*3.6,vy:.2,vz:C*3.6,a:.8});}
    [-1.15,-.8,-.42,0,.42,.8,1.15].forEach(function(o,i){a=g+o+rnd(.1);var e=Math.abs(o),q=r*(1.16-e*.16+R()*.06);FX.spire(x+Math.sin(a)*q,z+Math.cos(a)*q,.5+R()*.15,.75+e*.6+R()*.3,Math.atan2(-Math.cos(a),Math.sin(a)),-.3-R()*.2,.03+(1.15-e)*.05,.5+R()*.12);});
    for(i=0;i<8;i++){a=g+rnd(1.9);chip(x+Math.sin(a)*r*.8,.2,z+Math.cos(a)*r*.8,Math.sin(a)*3,2+R()*3,Math.cos(a)*3,.06+R()*.07,.7,i%2?"#ffffff":"#bfe9ff");}}
  function cut(m,x,z){onBody(function(){cut_(m,x,z);});}
  function cut_(m,x,z){var y=mid(m),p=m.o.position,dx=p.x-x,dz=p.z-z,l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;var bx=p.x-dx*.45,bz=p.z-dz*.45;
    flip("cut",bx,y,bz,2.3,.28,{rot:-.5+rnd(.5)});flip("burst",bx,y,bz,1.15,.28,{w:.03});chips(5,bx,y,bz,dx,dz,3,2.6,.08,.65,ICE);}

  /* 근접·울림·김·줄 */
  function maul(a,m,v){onBody(function(){maul_(a,m,v);});}
  function maul_(a,m,v){var p=m.o.position,q=a.o.position,y=mid(m),dx=p.x-q.x,dz=p.z-q.z,l=Math.hypot(dx,dz)||1,P=v==="a"?ICE:SNOW;dx/=l;dz/=l;var x=p.x-dx*.35,z=p.z-dz*.35;
    flip(v==="a"?"ice":"burst",x,y,z,2,.38,c({},P));flip("ring",x,.4,z,1.8,.34,c({a:.8,w:.03},P));chips(9,x,y*.7,z,dx,dz,3.6,3.6,.11,.8,P,ICE);mark("crack",p.x,p.z,2.2,R()*6.28,2.6,{w:.05,c:"#f1f7ff",s:"#7d95d6"});}
  /* 무기가 지난 길의 휜 면: 우리 편은 따뜻한 색. K 1 망치, 2 깃발, 3 새 근접 유닛 */
  function atk(e,a){var un=e.v&&window.SD&&SD.UN[e.v],K=e.k==="wal"&&!e.v&&!/^tw_tig/.test(a.n)?1:e.k==="alp"&&!un?2:un&&un.c==="near"?3:0;if(!K||!a.mx||!a.m||!a.m.g)return;
    var w=h.toolPath(a.m,K===2?.3:.2,K===2?.12:.04);if(w.p.length>3){var g=w.geo||(w.geo=FX.arcGeo(w.p.map(function(q){return [q[0],q[0].clone().lerp(q[2],K===2?2.4:1.7)];}))),sp=Math.max(1,Math.min(2.5,w.ht/Math.max(.05,e.w))),ts=(w.p.length-1)*w.st/sp;
      h.later(Math.max(.01,e.w-(w.ht-w.t0)/sp),function(){if(!a.dead&&!a.down)FX.arc(g,a.o,a.o.rotation.y,ts,ts+.3,{c:"#fff1cf",s:"#f3a64e"});});}
    if(K===2)h.later(e.w,function(){if(a.dead||a.down)return;var p=a.o.position,n=0;a.sock(e.v?"sock_muzzle":"w_foot",v3,.4,.9);var fx=v3.x,fy=v3.y,fz=v3.z;   /* 깃대는 꽂힌 자리, 망치는 치는 면에서 퍼짐 */
      if(e.v==="b"){flip("burst",fx,fy,fz,.8,.26,c({},WARM));chips(5,fx,fy,fz,Math.sin(a.ry),Math.cos(a.ry),2,2.2,.045,.5,WARM);}else if(!e.v){flip("puff",fx,.45,fz,.8,.45,{vy:.6,a:.8});chips(6,fx,.4,fz,0,0,2.4,2.4,.06,.55,SNOW);}
      if(e.v!=="a")mark("ripple",fx,fz,3,R()*6,1.5,{a:.6,c:"#ffe9bd",s:"#efa64f"});h.towers(function(q){var o=q.o.position,d=Math.hypot(o.x-p.x,o.z-p.z);if(q===a||q.down||d>4.6||n>=4)return;n++;flip("ring",o.x,.7,o.z,1.7,.5,c({w:d*.05,a:.6,vy:1.2},WARM));});});}
  /* 나팔 입구에서 앞으로 나가는 소리 고리 */
  function shout(p,q){var S=Math.sin(p.ry),C=Math.cos(p.ry);flip("ring",q.x+S*.25,q.y,q.z+C*.25,1,.34,c({a:.85,vx:S*1.6,vz:C*1.6},WARM));flip("ring",q.x+S*.6,q.y,q.z+C*.6,1.6,.42,c({w:.09,a:.6,vx:S*1.6,vz:C*1.6},WARM));}
  function pulse(e,p,y,q){var i,a,n=6;if(e.cheer){if(p)shout(p,{x:q.x,y:y,z:q.z});for(i=0;i<5;i++){a=i/5*6.28;flip("puff",e.x+Math.cos(a)*1.2,.7,e.z+Math.sin(a)*1.2,.9,.6,c({vx:Math.cos(a)*e.r*.8,vz:Math.sin(a)*e.r*.8,vy:.4,a:.7},WARM));}mark("ripple",e.x,e.z,e.r*1.2,R()*6,1.6,{a:.55,c:"#ffe9bd",s:"#efa64f"});return;}
    var bass=e.v==="a",P=bass?BASS:SOUND;mark("ripple",e.x,e.z,e.r*(bass?1.2:.85),R()*6,bass?1.7:1.3,{w:.1,a:bass?.6:.5,c:"#eceffd",s:bass?"#6a72dd":"#9a83e6"});flip("ring",q?q.x:e.x,y+.1,q?q.z:e.z,1.5,.32,c({a:.85},P));
    if(bass)for(i=0;i<n;i++){a=i/n*6.28+R()*.4;flip("puff",e.x+Math.cos(a)*1.3,.35,e.z+Math.sin(a)*1.3,e.big?1.2:.85,.6,{w:.05,vx:Math.cos(a)*e.r*1.1,vz:Math.sin(a)*e.r*1.1,vy:.2,a:.75});}
    for(i=0;i<5;i++)chip((q?q.x:e.x)+rnd(.5),y,(q?q.z:e.z)+rnd(.5),rnd(2),2+R()*1.5,rnd(2),.05,.5,"#ffffff");}
  function echo(x,y,z){flip("ring",x,y,z,1.7,.34,c({},SOUND));flip("burst",x,y,z,1,.26,c({},SOUND));}
  /* 증기: 나팔 입에서는 작고 촘촘하게, 멀어질수록 크고 넓게. 몸 쪽으로는 퍼지지 않음 */
  function cone(e,x,y,z){var i,j,D=[.2,.34,.56,.8];for(j=0;j<4;j++)for(i=0;i<[2,2,3,3][j];i++){var a=e.a+(j<2?(i-.5)*.3*j+rnd(.1):(i/2-.5)*.8+rnd(.12)),q=e.r*D[j]*(j?1:.6),S=Math.sin(a),C=Math.cos(a),v=e.r*(.62-j*.1);flip("puff",x+S*q,Math.max(.35,y*(1-D[j]*.55)),z+C*q,.7+j*.42+R()*.2,.42+j*.09,c({w:j*.045,vx:S*v,vy:.15,vz:C*v,a:.85-j*.07},STEAM));}
    flip("spray",x+Math.sin(e.a)*.75,y,z+Math.cos(e.a)*.75,1.3,.3,c({d:[Math.sin(e.a),-.05,Math.cos(e.a)]},STEAM));mark("melt",x+Math.sin(e.a)*e.r*.62,z+Math.cos(e.a)*e.r*.62,2.2,R()*6.28,2.2,{w:.25,c:"#eef4ff",s:"#8298cf"});}
  function pour(b,x,y,z,dt){b.a=(b.a||0)-dt;b.g=(b.g||.3)-dt;if(b.a<=0){b.a=.2+R()*.08;flip("drop",x,y+.35,z+.2,2,.32,c({rot:0},COCOA));if(!busy())flip("puff",x+rnd(.6),y+.6,z,1.05,.7,c({vy:1.4,a:.65},STEAM));}if(b.g<=0){b.g=1.3;mark("melt",x,z,1.7,R()*6.28,2.4,{c:"#f0e2d6",s:"#a9745a"});}
    if(R()<dt*9)chip(x,y,z,rnd(3),1.5+R()*2,rnd(3),.06,.5,COCOA[0],COCOA[1]);}
  function wet(a){var p=a.o.position;flip("drop",p.x,1.3,p.z,2,.4,c({rot:0},WATER));mark("splat",p.x,p.z,1.9,R()*6.28,2.8,{w:.3,c:"#e9f5ff",s:"#5f9fe0"});around(6,p.x,1.2,p.z,2,2.4,.06,.6,WATER);return true;}
  function drag(a,by){if(!by)return;var p=a.o.position,g=Math.atan2(by.o.position.x-p.x,by.o.position.z-p.z);mark("drag",p.x,p.z,3.4,g,3,{w:.25});}

  /* ───── 화염 방사기 ─────
     불길은 노즐에서 가늘게 나와 가면서 부풀고, 끝에서 찢어지며 연기로. 0.4초마다 한 번 오므로 그 사이를 이어 가게 나눠 놓음 */
  function flame(e,id){var n=busy()?8:12,i,FI=e.u?BFIRE:FIRE;for(i=0;i<n;i++)(function(i){h.later(.01+i*.4/n,function(){var p=who(id);if(!p||p.down||p.dead)return;p.sock("sock_muzzle",v3,.5,1.1);var a0=e.a+i%4*Math.PI/2,a=a0+rnd(.4),S=Math.sin(a),C=Math.cos(a),mz=Math.hypot(v3.x-p.o.position.x,v3.z-p.o.position.z);v3.x=p.o.position.x+Math.sin(a0)*mz;v3.z=p.o.position.z+Math.cos(a0)*mz;var v=e.r*(1.3+R()*.3),l=.5+R()*.1;
      flip("fire",v3.x+S*.15,v3.y,v3.z+C*.15,.8,l,c({rot:rnd(.7),vx:S*v,vy:.15+R()*.5,vz:C*v,gs:3.1,a:.96},FI));
      if(i<4){flip("spray",v3.x+S*.55,v3.y+.02,v3.z+C*.55,1.15,.2,c({d:[S,.02,C]},FI));chip(v3.x+S,v3.y+.2,v3.z+C,S*v*.8+rnd(1),2+R()*2,C*v*.8+rnd(1),.05,.6,(e.u?FI:EMBER)[0],(e.u?FI:EMBER)[1]);}
      if(i>9&&!busy())flip("puff",v3.x+S*e.r*.85,v3.y+.7,v3.z+C*e.r*.85,.9,.8,c({w:.18,vx:S*.8,vy:1.3,vz:C*.8,gs:.5,a:.5},SMOKE));});})(i);}
  /* 부서져 가는 건물의 불. 우리: 주황 불과 회색 연기, 상대: 푸른 불과 흰 냉기 */
  function blaze(x,y,z,foe){flip("fire",x,y+.45,z+.25,.95+R()*.4,.75,c({rot:rnd(.3),vy:.55,gs:.35,a:.92},foe?BFIRE:FIRE));if(!busy())flip("puff",x,y+1.1,z,.9,1.3,c({w:.2,vy:.9,vx:rnd(.4),gs:.45,a:foe?.6:.5},foe?COLD:SMOKE));}

  /* ───── 몹의 공격 ───── x,z 닿는 자리(몸 앞) · S,C 앞쪽 · g 눈덩이 배율 */
  var M={};
  M.imp=function(x,y,z,S,C){flip("claw",x,y+.1,z,1.35,.3,c({rot:-.7+rnd(.3)},FROST));chips(4,x,y,z,-S,-C,2.4,2.2,.06,.55,FROST,VIO);};
  M.hare=function(x,y,z,S,C){flip("claw",x,y,z,.85,.24,c({rot:.6+rnd(.8)},VIO));chips(2,x,y,z,-S,-C,2,2,.045,.45,FROST);};
  M.owl=function(x,y,z,S,C){flip("claw",x,y,z,1.8,.32,c({rot:-.9+rnd(.3)},VIO));for(var i=-1;i<2;i+=2)flip("puff",x-S*.9+C*i*.8,y,z-C*.9-S*i*.8,.8,.5,c({vx:S*3+C*i,vy:-.6,vz:C*3-S*i,a:.7},COLD));chips(4,x,y,z,S,C,2.4,1.6,.06,.7,VIO,FROST);};
  M.golem=function(x,y,z,S,C){flip("burst",x,y*.6,z,2.5,.42,c({},COLD));flip("ring",x,.4,z,2.7,.42,c({w:.03,a:.8},FROST));mark("crack",x,z,3,R()*6.28,3,{w:.03,c:"#e6f3ff",s:"#6f7be0"});for(var i=-2;i<3;i++){var a=Math.atan2(S,C)+i*.55;FX.spire(x+Math.sin(a)*1.05,z+Math.cos(a)*1.05,.5,.7+R()*.4,Math.atan2(-Math.cos(a),Math.sin(a)),-.4,.03+Math.abs(i)*.03,.6);}chips(9,x,.5,z,-S,-C,3,4,.13,.9,FROST,ICE);};
  M.ram=function(x,y,z,S,C,g,ch){flip("burst",x,y,z,ch?2.6:1.7,.38,c({},COLD));flip("ring",x-S*.2,y,z-C*.2,ch?2.8:1.6,.36,c({w:.02,a:.85},VIO));for(var i=-1;i<2;i+=2)flip("spray",x+C*i*.7,y,z-S*i*.7,ch?1.9:1.2,.32,c({d:[C*i,.3,-S*i],w:.02},FROST));chips(ch?10:5,x,y,z,-S,-C,3.4,3,.09,.8,FROST,VIO);if(ch)mark("crack",x,z,2.4,R()*6.28,2.8,{w:.04,c:"#e6f3ff",s:"#6f7be0"});};
  M.spirit=function(x,y,z,S,C){flip("ice",x,y,z,1.3,.36,c({},VIO));flip("ring",x,y,z,1.2,.34,c({w:.03,a:.75},FROST));chips(4,x,y,z,S,C,1.8,1.8,.06,.7,FROST,VIO);};
  M.gnome=function(x,y,z,S,C,g){var k=.7+.22*(g||1);flip("burst",x,y,z,2.2*k,.42);flip("puff",x-S*.3,.5,z-C*.3,1.5*k,.6,{w:.05,vy:.8,a:.8});for(var i=-1;i<2;i+=2)flip("spray",x+C*i*.7,y*.8,z-S*i*.7,1.5*k,.34,{d:[C*i,.35,-S*i],w:.02});chips(10,x,y,z,-S,-C,3.6,3.6,.12*k,.9,SNOW,ICE);mark("splat",x-S*.5,z-C*.5,2*k,R()*6.28,2.8,{w:.08});};
  M.yeti=function(x,y,z,S,C){var i,a;flip("burst",x,1,z,4.2,.46,c({},COLD));flip("ice",x,1.2,z,3.4,.44,c({w:.03},VIO));flip("ring",x,.4,z,4.6,.48,c({w:.04,a:.85},FROST));mark("crack",x,z,5,R()*6.28,3.2,{w:.03,c:"#e6f3ff",s:"#6a5fe0"});for(i=0;i<9;i++){a=i/9*6.28;FX.spire(x+Math.sin(a)*1.9,z+Math.cos(a)*1.9,.6+R()*.2,.9+R()*.6,Math.atan2(-Math.cos(a),Math.sin(a)),-.45,.04+i%3*.03,.7,i%3?"#bfe4ff":"#c4b8ff",i%3?"#5f8fe6":"#6b52d6");}
    for(i=0;i<5;i++){a=i/5*6.28+.3;flip("puff",x+Math.sin(a)*1.4,.5,z+Math.cos(a)*1.4,1.5,.55,c({w:.06,vx:Math.sin(a)*4,vz:Math.cos(a)*4,vy:.4,a:.8},COLD));}around(14,x,.6,z,4,5.5,.16,1,FROST,VIO);};
  var RCH={imp:[.7,.6],hare:[.5,.35],owl:[.7,.5],golem:[1.5,.9],ram:[1.1,.8],spirit:[1.1,1.1],gnome:[1.3,.9],yeti:[2.2,1.2]};
  function matk(a,w,g,ch){var k=a.n.slice(3),f=M[k];if(!f)return;h.later(w,function(){if(a.dead||a.down)return;if(k==="hare"&&(busy()||R()<.4))return;var r=RCH[k],p=a.o.position,S=Math.sin(a.ry),C=Math.cos(a.ry),q=(a.sc||1)/1.5;f(p.x+S*r[0]*(q||1),k==="owl"?Math.max(.6,mid(a)-.3):r[1],p.z+C*r[0]*(q||1),S,C,g,ch);});}
  /* 산양 돌진: 뿔 앞에 갈라지는 눈바람과 발밑 눈 */
  function rush(a,dt){a.ru=(a.ru||0)-dt;if(a.ru>0)return;a.ru=.09;var p=a.o.position,S=Math.sin(a.ry),C=Math.cos(a.ry),i=a.rs=-(a.rs||1);flip("puff",p.x-S*.7+C*i*.4,.3,p.z-C*.7-S*i*.4,.8,.45,c({vx:-S*1.5+C*i,vy:.6,vz:-C*1.5-S*i,a:.75},COLD));if(i>0)flip("spray",p.x+S*.6,.9,p.z+C*.6,1.4,.22,c({d:[-S,.05,-C],a:.8},VIO));}
  /* 정령의 치유: 받는 몹 발밑에 눈꽃 고리, 몸을 감아 오르는 눈꽃 */
  function heal(a){var p=a.o.position,i;mark("rune",p.x,p.z,1.9,R()*6.28,1.3,{a:.8,c:"#e4fff6",s:"#58bfae"});for(i=0;i<5;i++){var g=i/5*6.28;puff(p.x+Math.cos(g)*.6,.3+i*.15,p.z+Math.sin(g)*.6,-Math.sin(g)*.9,1.3,Math.cos(g)*.9,.17,-.05,.8,"#a6f5dc",.9);}flip("ring",p.x,mid(a),p.z,1.3,.45,c({vy:.8,a:.65},["#e4fff6","#58bfae"]));}
  function cast(a){a.sock("sock_muzzle",v3,.8,.4);flip("ice",v3.x,v3.y,v3.z,1.1,.4,c({},["#e4fff6","#58bfae"]));}

  /* ───── 상대 탑 ───── */
  function charge(a,w){a.sock("sock_muzzle",v3,.85,.3);var x=v3.x,y=v3.y,z=v3.z;for(var i=0;i<9;i++)h.later(i*w/12,function(){gather(x,y,z,1,R()<.5?"#8fdcff":"#a58cff",.18);});}
  function bolt(e){var p=who(e.id);if(!p)return;p.sock("sock_muzzle",v3,.85,.4);var x=v3.x,y=v3.y,z=v3.z;flip("ice",x,y,z,1.7,.34,c({},VIO));(e.to||[]).forEach(function(id,i){var q=who(id);if(!q)return;var o=q.o.position,x1=o.x,y1=o.y+q.h*(q.sc||1)*.5,z1=o.z,dx=x1-x,dy=y1-y,dz=z1-z,l=Math.hypot(dx,dy,dz)||1,w=i*.08,X=x,Y=y,Z=z;
      flip("bolt",x+dx/2,y+dy/2,z+dz/2,l*1.02,.36,c({w:w,d:[dx/l,dy/l,dz/l]},i%2?VIO:["#d2f3ff","#5a62e6"]));h.later(w,function(){flip("ice",x1,y1,z1,1.5,.34,c({},FROST));chips(5,x1,y1,z1,(x1-X)/l,(z1-Z)/l,2.4,2.4,.07,.6,FROST,VIO);mark("crack",x1,z1,1.5,R()*6.28,2,{c:"#e6f3ff",s:"#7a6be6"});});x=x1;y=y1;z=z1;});}
  function nest(a,g){var p=a.o.position,x=p.x+1.6,z=p.z+1.6,i;mark("rune",x,z,3,R()*6.28,2,{c:"#efe6ff",s:"#7a5fe0"});flip("ice",x,.9,z,2.2,.44,c({w:.1},VIO));flip("puff",x,.7,z,1.7,.7,c({w:.08,vy:.8,a:.75},COLD));for(i=0;i<5;i++){g=i/5*6.28;FX.spire(x+Math.cos(g)*.95,z+Math.sin(g)*.95,.5,.7+R()*.4,Math.atan2(-Math.sin(g),Math.cos(g)),-.4,i*.03,.7,"#c4b8ff","#6b52d6");}around(6,x,.5,z,2,3,.09,.8,VIO,FROST);}
  /* 돌풍 종: 종에서 터져 나가는 둥근 바람과 밀려나는 눈 */
  function gale(x,z,r){var i,g;flip("ring",x,1.5,z,r*1.1,.4,c({a:.9},FROST));flip("ring",x,.5,z,r*2.1,.5,c({w:.06,a:.85},VIO));mark("ripple",x,z,r*2.2,R()*6,1.2,{a:.7,c:"#eef4ff",s:"#8f8cf0"});
    for(i=0;i<10;i++){g=i/10*6.28+R()*.3;flip("puff",x+Math.cos(g)*r*.45,.5,z+Math.sin(g)*r*.45,1.6,.6,c({w:i%2*.05,vx:Math.cos(g)*r*1.3,vz:Math.sin(g)*r*1.3,vy:.3,gs:.6,a:.75},COLD));}around(10,x,.5,z,r*1.6,2.4,.09,.7,FROST,SNOW);}
  /* 한기 등대: 둘레로 천천히 퍼지는 냉기 / 고치는 탑에는 눈꽃 고리 */
  function chill(a,r){var p=a.o.position,i,g;a.sock("sock_muzzle",v3,.9,0);flip("ring",v3.x,v3.y,v3.z,1.9,.6,c({a:.8},FROST));mark("ripple",p.x,p.z,r*2,R()*6,2.4,{a:.5,c:"#e6f3ff",s:"#7f8cf0"});for(i=0;i<8;i++){g=i/8*6.28+R()*.4;flip("puff",p.x+Math.cos(g)*r*.4,.4,p.z+Math.sin(g)*r*.4,1.2,1.1,c({w:i%2*.1,vx:Math.cos(g)*r*.5,vz:Math.sin(g)*r*.5,vy:.05,gs:.5,a:.6},COLD));}}
  function mend(a,r){var p=a.o.position;mark("rune",p.x,p.z,r*2.6,R()*6.28,1.8,{a:.7,c:"#e4fff6",s:"#58bfae"});for(var i=0;i<6;i++){var g=i/6*6.28;puff(p.x+Math.cos(g)*r,.3+i*.2,p.z+Math.sin(g)*r,-Math.sin(g),1.6,Math.cos(g),.2,-.05,1,"#a6f5dc",.85);}}
  /* 무너질 때: 둘레로 밀려나는 눈먼지와 얼음 조각 */
  function fall(x,z,r,big,o){var L=o&&o.m&&o.m.L,F=L&&!big&&L.fall||[0,0],g=o?o.o.rotation.y+(o.tr||0):0,X=x+(F[0]*Math.cos(g)+F[1]*Math.sin(g))*.7,Z=z+(F[1]*Math.cos(g)-F[0]*Math.sin(g))*.7,land=((L&&L.c||{})["break"]||1.4)*(big?.43:.55),P=function(x,z,k,w){var n=big?10:6,i,a;flip("burst",x,1+k*.4,z,r*(1.3+k*.9),.5,c({w:w},COLD));for(i=0;i<n*k;i++){a=i/(n*k)*6.28+R()*.3;flip("puff",x+Math.cos(a)*r*.7,.7,z+Math.sin(a)*r*.7,r*(big?.8:1)*(.6+k*.4),.9,c({w:w+.05+R()*.1,vx:Math.cos(a)*r*1.4*k,vz:Math.sin(a)*r*1.4*k,vy:.4,gs:.4,a:.85},COLD));}};
    around(big?12:7,x,1.4,z,r*1.4,5,big?.2:.14,1,FROST,VIO);P(x,z,.5,0);h.later(land,function(){P(X,Z,1,0);around(big?24:12,X,.8,Z,r*2,6,big?.26:.17,1.2,FROST,VIO);mark("dent",X,Z,r*3.2,R()*6.28,4,{a:.55,s:"#7476d8"});});}
  /* 우리 문·벽·기지가 맞을 때: 나뭇조각 */
  function wood(x,y,z,n){around(n,x,y,z,2.2,3,.08,.75,WOOD,SNOW);}
  return {pre:pre,shot:shot,fly:fly,hit:hit,boom:boom,tip:tip,sweep:sweep,cut:cut,maul:maul,atk:atk,pulse:pulse,shout:shout,echo:echo,cone:cone,pour:pour,wet:wet,drag:drag,flame:flame,blaze:blaze,matk:matk,rush:rush,heal:heal,cast:cast,charge:charge,bolt:bolt,nest:nest,gale:gale,chill:chill,mend:mend,fall:fall,wood:wood};
};
})();
