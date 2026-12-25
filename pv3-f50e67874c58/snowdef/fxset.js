/* 눈고개 수비대 · 무기마다 쓰는 효과 묶음(보이기만). 그리는 부품은 fx.js, 부르는 곳은 view.js. 표: _handoff/snowdef-효과표.md
   pre 쏘기 전 · shot 나갈 때 · fly 날아갈 때 · hit 맞을 때 · boom 터질 때. 참을 돌려주면 예전 효과를 대신함
   자주 쏘는 타워는 그림을 아끼고, 화면에 그림이 많으면(busy) 덧붙이는 그림부터 뺌 */
(function(){
"use strict";
window.SDFXS=function(T,FX,h){
  var rnd=h.rnd,puff=h.puff,who=h.who,mid=h.mid,R=Math.random,v3=new T.Vector3(),flip=FX.flip,mark=FX.mark,chip=FX.chip;
  /* 색: [밝은 쪽, 그늘] */
  var SNOW=["#ffffff","#86a6ea"],ICE=["#dff6ff","#5f9df0"],RUNE=["#c9fff4","#38b6c8"],WATER=["#e2f6ff","#3f8fdc"],COCOA=["#c98a58","#6e3f2a"],LAVA=["#ffb45a","#c2452a"],STEAM=["#fffaf2","#c9b6b8"],WARM=["#fff0cc","#eea24e"],SOUND=["#efe4ff","#8a63e6"],BASS=["#d5dbff","#5358d8"],SHELL=["#e2b074","#8a5a34"],BURR=["#d2dc88","#6f7a35"],PAPER=["#ff8f8f","#ffd25e","#7fd6a0","#7fb8ff","#d79bff"];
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

  var A={}; /* 무기별 */
  A.h_sling={
    shot:function(s,d,x,y,z){flip("ring",x+d[0]*.35,y+d[1]*.35,z+d[2]*.35,.85,.24,{a:.9});flip("spray",x+d[0]*.65,y+d[1]*.65,z+d[2]*.65,1.05,.28,{d:d});chips(4,x,y,z,d[0],d[2],3,1.6,.06,.5,SNOW);},
    w:.42,L:2.6,p:["#ffffff","#8fb4ff"],dust:15,
    hit:function(s,x,y,z,dx,dz){flip("burst",x,y,z,1.75,.38);flip("spray",x+dx*.8,y+.25,z+dz*.8,1.6,.36,{d:[dx*.92,.38,dz*.92],w:.03});if(!busy())flip("puff",x+dx*.4,y-.1,z+dz*.4,1.15,.5,{w:.14,vy:.5,vx:dx*.9,vz:dz*.9,a:.75});chips(10,x,y,z,dx,dz,4,3,.09,.75,SNOW,ICE);mark("splat",x+dx*.6,z+dz*.6,1.7+R()*.5,R()*6.28,3.2,{w:.12});}};
  A.h_ball={
    shot:function(s,d,x,y,z){flip("spray",x+d[0]*.5,y+d[1]*.5,z+d[2]*.5,1.1,.28,{d:d});chips(4,x,y,z,d[0],d[2],3,1.4,.05,.45,RUNE);},
    w:.5,L:2,p:["#ffffff","#5cc6d4"],dust:22,dc:RUNE,
    hit:function(s,x,y,z,dx,dz){flip("burst",x,y,z,2,.42);flip("ring",x,y,z,2.1,.42,c({w:.06,a:.85},RUNE));flip("spray",x+dx*.7,y+.2,z+dz*.7,1.5,.36,{d:[dx*.92,.38,dz*.92],w:.03});chips(10,x,y,z,dx,dz,4,3.2,.09,.8,SNOW,RUNE);mark("rune",x+dx*.3,z+dz*.3,3,R()*6.28,2.6,{w:.1,c:"#e6fffb",s:"#4cc3d0"});}};
  A.h_blaster={
    shot:function(s,d,x,y,z){flip("ring",x+d[0]*.3,y+d[1]*.3,z+d[2]*.3,1.5,.3);flip("spray",x+d[0]*.95,y+d[1]*.95,z+d[2]*.95,2,.34,{d:d});for(var i=-1;i<2;i+=2)flip("puff",x-d[2]*.35*i,y+.1,z+d[0]*.35*i,.8,.5,{vx:-d[2]*2*i,vz:d[0]*2*i,vy:.7,a:.8});chips(6,x,y,z,d[0],d[2],4,2,.08,.6,SNOW);},
    w:.85,L:2.4,p:["#ffffff","#8fb4ff"],dust:30};
  A.h_staff={
    shot:function(s,d,x,y,z){flip("ice",x,y,z,1.3,.34,c({},ICE));flip("ring",x+d[0]*.2,y+d[1]*.2,z+d[2]*.2,1,.28,c({a:.8},ICE));},
    w:.34,L:3,p:["#f2fdff","#58b4f2"],dust:34,dc:ICE};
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
  A.squ={
    shot:function(s,d,x,y,z){puff(x+d[0]*.2,y,z+d[2]*.2,d[0]*1.2,.3,d[2]*1.2,.2,.35,.22,"#fff0d8",.6);chip(x-d[0]*.3,y+.1,z-d[2]*.3,-d[2]*2+rnd(.8),2+R(),d[0]*2+rnd(.8),.06,.55,SHELL[0],SHELL[1]);},
    w:.13,L:1.1,p:["#f0c890","#a86a38"],dust:0,
    hit:function(s,x,y,z,dx,dz){chips(2,x,y,z,-dx,-dz,2,2.2,.05,.45,SHELL);if(++nq%3===0&&!busy())flip("burst",x,y,z,.7,.24,c({},["#fff3de","#c79a62"]));}};
  A.squa=A.squ;
  A.squb={
    shot:function(s,d,x,y,z){puff(x,y,z,d[0],.4,d[2],.26,.5,.3,"#eef0c8",.6);},w:.24,L:1.6,p:["#e2e8a6","#77833c"],dust:0,hit:function(){}};
  A.beav={
    shot:function(s,d,x,y,z){flip("ring",x+d[0]*.3,y+d[1]*.3,z+d[2]*.3,1.4,.3);flip("spray",x+d[0]*.9,y+d[1]*.9,z+d[2]*.9,1.9,.34,{d:d});flip("puff",x,y+.2,z,1.3,.6,{vx:d[0]*1.4,vy:1,vz:d[2]*1.4,a:.8,w:.05});},
    w:.75,L:2.6,p:["#ffffff","#8fb4ff"],dust:24};
  A.beava=Object.assign({},A.beav,{w:1.05,L:3.4,pre:1});
  A.beavb=Object.assign({},A.beav,{w:.4,L:2.4,p:["#fff0c0","#ff9a4a"],dust:26,dc:WARM});
  A.pool={
    shot:function(s,d,x,y,z){flip("drop",x,y+.25,z,1.5,.34,c({rot:0},LAVA));},w:.5,L:1.7,p:LAVA,dust:26,dc:LAVA,
    hit:function(s,x,y,z){flip("drop",x,.75,z,3.4,.44,c({rot:0},LAVA));flip("puff",x,.7,z,1.8,.8,c({vy:1.1,w:.1,a:.75},STEAM));around(8,x,.3,z,2.6,3.6,.09,.7,LAVA,COCOA);}};
  A.walb={
    shot:function(s,d,x,y,z){var g=.35;flip("spray",x+d[0]*.7,g+.2,z+d[2]*.7,1.8,.34,{d:[d[0],.2,d[2]]});flip("ring",x+d[0]*.3,y,z+d[2]*.3,1,.26);},w:.5,L:2.4,p:["#ffffff","#8fb4ff"],dust:44,low:1,
    hit:function(s,x,y,z,dx,dz){flip("burst",x,y,z,1.9,.38);flip("spray",x+dx*.8,y+.2,z+dz*.8,1.7,.34,{d:[dx*.95,.25,dz*.95],w:.03});chips(8,x,y,z,dx,dz,4.4,3,.1,.75,SNOW,ICE);mark("splat",x+dx*.5,z+dz*.5,1.7,R()*6.28,2.8,{w:.1});}};
  A.hook={
    shot:function(s,d,x,y,z){flip("ring",x+d[0]*.3,y+d[1]*.3,z+d[2]*.3,.9,.26,c({},WATER));chips(4,x,y,z,d[0],d[2],2.6,1.6,.05,.5,WATER);},w:.2,L:1.4,p:WATER,dust:30,dc:WATER,
    hit:function(s,x,y,z,dx,dz){flip("drop",x,y+.3,z,2.3,.4,c({rot:0},WATER));flip("burst",x,y,z,1.1,.3);chips(6,x,y,z,dx,dz,3,3,.07,.7,WATER,SNOW);}};
  A.hooka=Object.assign({},A.hook,{w:0,dust:14,hit:function(){}});
  A.hookb=Object.assign({},A.hook,{w:.32,L:2.2});

  function shot(s){var q=A[s.k];if(!q)return false;s.sd=R()*9;q.shot(s,dir(s),s.x0,s.y0,s.z0);return true;}
  function fly(s,x,y,z,dt){var q=A[s.k];if(!q)return false;
    if(q.w){var dx=x-s.px,dy=y-s.py,dz=z-s.pz,l=Math.hypot(dx,dy,dz);if(l>1e-4){dx/=l;dy/=l;dz/=l;var L=Math.min(q.L,Math.hypot(x-s.x0,y-s.y0,z-s.z0));FX.comet(x+dx*.12,y+dy*.12,z+dz*.12,x-dx*L,y-dy*L,z-dz*L,q.w,s.sd||0,q.p[0],q.p[1]);}}
    if(q.dust&&R()<dt*q.dust){var p=q.dc||SNOW;chip(x+rnd(.25),q.low?.2:y+rnd(.25),z+rnd(.25),rnd(1),q.low?1.5+R():rnd(1),rnd(1),.04+R()*.04,.4,p[0],p[1]);}
    return true;}
  function hit(s,dx,dz){var q=A[s.k];if(!q)return false;var l=Math.hypot(dx,dz)||1;if(q.hit)q.hit(s,s.px,s.py,s.pz,dx/l,dz/l);return true;}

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
  function boom(e,y){var f=B[e.k];if(!f)return false;f(e,y,e.r);return true;}

  /* 눈삽: 들어 올릴 때 발치의 눈이 끌려 올라옴 → 날이 지난 길 그대로의 휜 면(view.js swing) → 벤 자국 → 쓸린 호와 솟는 얼음. 얼음은 몹을 가리지 않게 닿는 끝과 양옆에 세우고 빨리 낮춤 */
  function lift(){var q=h.hero();if(!q||!q.wg)return;q.wg.getWorldPosition(v3);for(var i=0;i<2;i++)flip("puff",v3.x+rnd(.6),.3+i*.2,v3.z+rnd(.6),.75+R()*.25,.42,{w:i*.05,vy:.9,a:.75});}
  function sweep(x,z,g,r){var i,a;mark("arc",x,z,r*2.1,g+Math.PI,2.6,{w:.04});
    for(i=0;i<4;i++){a=g-.9+i*.6;var S=Math.sin(a),C=Math.cos(a);flip("puff",x+S*r*.7,.3,z+C*r*.7,.75+R()*.25,.36+R()*.08,{w:.02,vx:S*3.6,vy:.2,vz:C*3.6,a:.8});}
    [-1.15,-.8,-.42,0,.42,.8,1.15].forEach(function(o,i){a=g+o+rnd(.1);var e=Math.abs(o),q=r*(1.16-e*.16+R()*.06);FX.spire(x+Math.sin(a)*q,z+Math.cos(a)*q,.5+R()*.15,.75+e*.6+R()*.3,Math.atan2(-Math.cos(a),Math.sin(a)),-.3-R()*.2,.03+(1.15-e)*.05,.5+R()*.12);});
    for(i=0;i<8;i++){a=g+rnd(1.9);chip(x+Math.sin(a)*r*.8,.2,z+Math.cos(a)*r*.8,Math.sin(a)*3,2+R()*3,Math.cos(a)*3,.06+R()*.07,.7,i%2?"#ffffff":"#bfe9ff");}}
  function cut(m,x,z){var y=mid(m),p=m.o.position,dx=p.x-x,dz=p.z-z,l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;var bx=p.x-dx*.45,bz=p.z-dz*.45;
    flip("cut",bx,y,bz,2.3,.28,{rot:-.5+rnd(.5)});flip("burst",bx,y,bz,1.15,.28,{w:.03});chips(5,bx,y,bz,dx,dz,3,2.6,.08,.65,ICE);}

  /* 근접·울림·김·줄 */
  function maul(a,m,v){var p=m.o.position,q=a.o.position,y=mid(m),dx=p.x-q.x,dz=p.z-q.z,l=Math.hypot(dx,dz)||1,P=v==="a"?ICE:SNOW;dx/=l;dz/=l;var x=p.x-dx*.35,z=p.z-dz*.35;
    flip(v==="a"?"ice":"burst",x,y,z,2,.38,c({},P));flip("ring",x,.4,z,1.8,.34,c({a:.8,w:.03},P));chips(9,x,y*.7,z,dx,dz,3.6,3.6,.11,.8,P,ICE);mark("crack",p.x,p.z,2.2,R()*6.28,2.6,{w:.05,c:"#f1f7ff",s:"#7d95d6"});}
  /* 무기가 지난 길의 휜 면: 망치는 눈빛, 깃발은 따뜻한 색 */
  function atk(e,a){var K=e.k==="wal"&&e.v!=="b"?1:e.k==="alp"?2:0;if(!K||!a.mx||!a.m||!a.m.g)return;
    var w=h.toolPath(a.m,K===2?.3:.2,K===2?.12:.04);if(w.p.length>3){var g=w.geo||(w.geo=FX.arcGeo(w.p.map(function(q){return [q[0],q[0].clone().lerp(q[2],K===2?2.4:1.7)];}))),sp=Math.max(1,Math.min(2.5,w.ht/Math.max(.05,e.w))),ts=(w.p.length-1)*w.st/sp;
      h.later(Math.max(.01,e.w-(w.ht-w.t0)/sp),function(){if(!a.dead&&!a.down)FX.arc(g,a.o,a.o.rotation.y,ts,ts+.3,K===2?{c:"#fff1cf",s:"#f3a64e"}:null);});}
    if(K===2)h.later(e.w,function(){if(a.dead||a.down)return;var p=a.o.position,n=0;if(e.v!=="a")mark("ripple",p.x,p.z,3,R()*6,1.5,{a:.6,c:"#ffe9bd",s:"#efa64f"});h.towers(function(q){var o=q.o.position,d=Math.hypot(o.x-p.x,o.z-p.z);if(q===a||q.down||d>4.6||n>=4)return;n++;flip("ring",o.x,.7,o.z,1.7,.5,c({w:d*.05,a:.6,vy:1.2},WARM));});});}
  function pulse(e,p,y){var i,a,n=6;if(e.cheer){for(i=0;i<5;i++){a=i/5*6.28;flip("puff",e.x+Math.cos(a)*1.2,.7,e.z+Math.sin(a)*1.2,.9,.6,c({vx:Math.cos(a)*e.r*.8,vz:Math.sin(a)*e.r*.8,vy:.4,a:.7},WARM));}mark("ripple",e.x,e.z,e.r*1.2,R()*6,1.6,{a:.55,c:"#ffe9bd",s:"#efa64f"});return;}
    var bass=e.v==="a",P=bass?BASS:SOUND;mark("ripple",e.x,e.z,e.r*(bass?1.2:.85),R()*6,bass?1.7:1.3,{w:.1,a:bass?.6:.5,c:"#eceffd",s:bass?"#6a72dd":"#9a83e6"});flip("ring",e.x,y+.1,e.z,1.5,.32,c({a:.85},P));
    if(bass)for(i=0;i<n;i++){a=i/n*6.28+R()*.4;flip("puff",e.x+Math.cos(a)*1.3,.35,e.z+Math.sin(a)*1.3,e.big?1.2:.85,.6,{w:.05,vx:Math.cos(a)*e.r*1.1,vz:Math.sin(a)*e.r*1.1,vy:.2,a:.75});}
    for(i=0;i<5;i++)chip(e.x+rnd(.5),y,e.z+rnd(.5),rnd(2),2+R()*1.5,rnd(2),.05,.5,"#ffffff");}
  function echo(x,y,z){flip("ring",x,y,z,1.7,.34,c({},SOUND));flip("burst",x,y,z,1,.26,c({},SOUND));}
  function cone(e,x,y,z){for(var i=0;i<7;i++){var a=e.a+(i/6-.5)*1.1,v=e.r*(1.1+R()*.5),S=Math.sin(a),C=Math.cos(a);flip("puff",x+S*.4,y,z+C*.4,1.1+R()*.5,.55+R()*.2,c({w:i%3*.04,vx:S*v,vy:-.4+R()*.5,vz:C*v,a:.8},STEAM));}
    flip("spray",x+Math.sin(e.a)*.9,y,z+Math.cos(e.a)*.9,2,.36,c({d:[Math.sin(e.a),-.05,Math.cos(e.a)]},STEAM));mark("melt",x+Math.sin(e.a)*e.r*.62,z+Math.cos(e.a)*e.r*.62,2.2,R()*6.28,2.2,{w:.25,c:"#eef4ff",s:"#8298cf"});}
  function pour(b,x,y,z,dt){b.a=(b.a||0)-dt;b.g=(b.g||.3)-dt;if(b.a<=0){b.a=.2+R()*.08;flip("drop",x,y+.35,z+.2,2,.32,c({rot:0},COCOA));if(!busy())flip("puff",x+rnd(.6),y+.6,z,1.05,.7,c({vy:1.4,a:.65},STEAM));}if(b.g<=0){b.g=1.3;mark("melt",x,z,1.7,R()*6.28,2.4,{c:"#f0e2d6",s:"#a9745a"});}
    if(R()<dt*9)chip(x,y,z,rnd(3),1.5+R()*2,rnd(3),.06,.5,COCOA[0],COCOA[1]);}
  function wet(a){var p=a.o.position;flip("drop",p.x,1.3,p.z,2,.4,c({rot:0},WATER));mark("splat",p.x,p.z,1.9,R()*6.28,2.8,{w:.3,c:"#e9f5ff",s:"#5f9fe0"});around(6,p.x,1.2,p.z,2,2.4,.06,.6,WATER);return true;}
  function drag(a,by){if(!by)return;var p=a.o.position,g=Math.atan2(by.o.position.x-p.x,by.o.position.z-p.z);mark("drag",p.x,p.z,3.4,g,3,{w:.25});}
  return {pre:pre,shot:shot,fly:fly,hit:hit,boom:boom,lift:lift,sweep:sweep,cut:cut,maul:maul,atk:atk,pulse:pulse,echo:echo,cone:cone,pour:pour,wet:wet,drag:drag};
};
})();
