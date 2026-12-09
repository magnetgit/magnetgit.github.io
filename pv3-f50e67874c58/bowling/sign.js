/* 볼링장 간판(핀 위 가림판)의 움직이는 그림. 전부 코드로 직접 그린 것입니다(그림 파일 없음, 번쩍임 없음).
   BSIGN.paint(ctx, 열쇠, 초, 기분, 기분이 시작된 뒤 초)  기분: "" | "yay"(스트라이크·스페어) | "aww"(0핀)
   가볍게: 움직이지 않는 배경은 한 번만 그려 두고, 그때그때는 캐릭터만 그립니다. 얼마나 자주 그릴지는 view.js 가 정합니다. */
(function(){
"use strict";
var W=640,H=234,TAU=Math.PI*2,bg={};
function el(x,X,Y,rx,ry,c,r){x.fillStyle=c;x.beginPath();x.ellipse(X,Y,rx,ry,r||0,0,TAU);x.fill();}
function poly(x,c,p){x.fillStyle=c;x.beginPath();x.moveTo(p[0],p[1]);for(var i=2;i<p.length;i+=2)x.lineTo(p[i],p[i+1]);x.closePath();x.fill();}
function line(x,c,w,p){x.strokeStyle=c;x.lineWidth=w;x.lineCap="round";x.lineJoin="round";x.beginPath();x.moveTo(p[0],p[1]);for(var i=2;i<p.length;i+=2)x.lineTo(p[i],p[i+1]);x.stroke();}
function curve(x,c,w,a){x.strokeStyle=c;x.lineWidth=w;x.lineCap="round";x.beginPath();x.moveTo(a[0],a[1]);x.quadraticCurveTo(a[2],a[3],a[4],a[5]);x.stroke();}
function sky(x,s){var g=x.createLinearGradient(0,0,0,H);s.forEach(function(c,i){g.addColorStop(i/(s.length-1),c);});x.fillStyle=g;x.fillRect(0,0,W,H);}
function rnd(s){return function(){s=(s*16807)%2147483647;return s/2147483647;};}
function stars(x,n,y,seed){var r=rnd(seed);x.fillStyle="rgba(255,255,255,.75)";for(var i=0;i<n;i++){var s=.6+r()*1.3;x.beginPath();x.arc(r()*W,r()*y,s,0,TAU);x.fill();}}
function at(x,X,Y,sx,sy,r,f){x.save();x.translate(X,Y);if(r)x.rotate(r);x.scale(sx,sy);f();x.restore();}
/* 간판은 같은 그림을 옆으로 이어 붙이므로, 가장자리에 걸친 캐릭터는 반대쪽에도 그려 끊기지 않게 합니다 */
function tor(X,half,f){X=((X%W)+W)%W;f(X);if(X<half)f(X+W);if(X>W-half)f(X-W);return X;}
function fr(v){return v-Math.floor(v);}
function sm(t){t=t<0?0:t>1?1:t;return t*t*(3-2*t);}
/* 기쁠 때 폴짝. i 는 캐릭터 번호(조금씩 엇갈리게) */
function hop(m,mt,i){if(m!=="yay"||mt>2.2)return 0;var u=mt*2.1-i*.16;return u<0?0:-Math.abs(Math.sin(u*Math.PI))*24*Math.max(0,1-mt/2.2);}
function blink(t,i){return fr((t+i*1.7)/4.1)<.035;}
function eye(x,X,Y,r,shut,c){if(shut){line(x,c||"#2b2320",r*.7,[X-r,Y,X+r,Y]);}else{el(x,X,Y,r,r*1.15,c||"#2b2320");el(x,X+r*.3,Y-r*.4,r*.36,r*.36,"#fff");}}
function smile(x,X,Y,r,c,sad){x.strokeStyle=c||"#2b2320";x.lineWidth=Math.max(1.6,r*.32);x.lineCap="round";x.beginPath();if(sad)x.arc(X,Y+r,r,Math.PI*1.2,Math.PI*1.8);else x.arc(X,Y-r*.2,r,Math.PI*.15,Math.PI*.85);x.stroke();}
function heart(x,X,Y,s,c,a){x.save();x.globalAlpha=a;x.translate(X,Y);x.scale(s,s);x.fillStyle=c;x.beginPath();x.moveTo(0,7);x.bezierCurveTo(-14,-4,-6,-13,0,-5);x.bezierCurveTo(6,-13,14,-4,0,7);x.fill();x.restore();}
/* 기분 덧그림: 기쁘면 하트가 천천히 떠오르고, 아쉬우면 땀방울 */
function mood(x,m,mt,list){
  if(m==="yay"&&mt<2.4) list.forEach(function(p,i){for(var k=0;k<2;k++){var u=mt/2.2-i*.07-k*.22;if(u>0&&u<1)heart(x,p[0]+Math.sin(u*6+i+k*2)*9+(k?16:-12),p[1]-u*62,1+.25*k,["#ff8fb3","#ffd06a","#9fd8ff"][(i+k)%3],Math.min(1,u*5)*(1-u));}});
  else if(m==="aww"&&mt<2) list.forEach(function(p){var u=mt/2;x.globalAlpha=1-u;x.fillStyle="#9fd8ff";x.beginPath();x.moveTo(p[0]+22,p[1]-8+u*12);x.quadraticCurveTo(p[0]+30,p[1]+6+u*12,p[0]+22,p[1]+8+u*12);x.quadraticCurveTo(p[0]+14,p[1]+6+u*12,p[0]+22,p[1]-8+u*12);x.fill();x.globalAlpha=1;});
}

/* ── 1. 고양이 지붕: 두 마리가 털실로 장난치다가 서로 쫓아다님 ── */
function catHead(x,c,c2,t,i,sad){
  poly(x,c,[-23,-10,-21,-34,-5,-21]);poly(x,c,[23,-10,21,-34,5,-21]);poly(x,"#ffb3b8",[-19,-14,-18,-27,-9,-20]);poly(x,"#ffb3b8",[19,-14,18,-27,9,-20]);
  el(x,0,0,25,22,c);el(x,0,9,12,9,c2);
  line(x,"rgba(0,0,0,.25)",2.5,[-5,-20,-5,-13]);line(x,"rgba(0,0,0,.25)",2.5,[0,-21,0,-12]);line(x,"rgba(0,0,0,.25)",2.5,[5,-20,5,-13]);
  eye(x,-10,-2,4.2,blink(t,i));eye(x,10,-2,4.2,blink(t,i));poly(x,"#e8848c",[-3,5,3,5,0,8.5]);
  if(sad)smile(x,0,11,4,null,true);else{smile(x,-3.2,9,3.2);smile(x,3.2,9,3.2);}
  line(x,"rgba(255,255,255,.7)",1.2,[-14,7,-29,4]);line(x,"rgba(255,255,255,.7)",1.2,[-14,10,-28,12]);line(x,"rgba(255,255,255,.7)",1.2,[14,7,29,4]);line(x,"rgba(255,255,255,.7)",1.2,[14,10,28,12]);
}
function catSit(x,X,Y,d,c,c2,t,i,paw,sad){at(x,X,Y,d*.95,.95,0,function(){
  var w=Math.sin(t*2.2+i*2)*14;curve(x,c,10,[-24,-10,-58,-6,-52+w*.3,-46+w]);
  el(x,0,-32,27,34,c);el(x,9,-26,15,24,c2);el(x,-12,-4,17,8,c);
  line(x,c,11,[12,-30,13,-5]);el(x,14,-4,9,6,c2);
  at(x,10,-76,1,1,Math.sin(t*1.3+i)*.06,function(){catHead(x,c,c2,t,i,sad);});
  var a=paw;line(x,c,11,[14,-40,26+a*18,-30-a*16]);el(x,28+a*19,-30-a*17,8,7,c2);
});}
function catRun(x,X,Y,d,c,c2,t,i){at(x,X,Y+-Math.abs(Math.sin(t*9+i))*9,d*.95,.95,-.05,function(){
  var s=Math.sin(t*9+i);curve(x,c,9,[-38,-42,-70,-50,-74,-76+s*6]);
  line(x,c,10,[-28,-30,-28-s*20,-4]);line(x,c,10,[-18,-30,-18+s*20,-4]);line(x,c,10,[24,-30,24+s*20,-4]);line(x,c,10,[32,-30,32-s*20,-4]);
  el(x,0,-38,42,19,c);el(x,4,-30,30,10,c2);at(x,46,-56,.92,.92,0,function(){catHead(x,c,c2,t,i);});
});}
var S={};
S.cats={bg:function(x){sky(x,["#1a1d4a","#443a86","#c9738f"]);stars(x,60,120,7);el(x,520,52,26,26,"#ffeec2");
    x.fillStyle="#2b2350";for(var i=0;i<9;i++)x.fillRect(i*78-10,120+(i*37%40),52,120);x.fillStyle="#ffd98a";for(i=0;i<16;i++)x.fillRect(i*43+(i%3)*9,150+(i*29%34),7,9);
    x.fillStyle="#8c4a4f";x.fillRect(0,196,W,38);x.fillStyle="#a85a5c";for(i=-1;i<22;i++){x.beginPath();x.arc(i*32+16,198,17,0,Math.PI);x.fill();}x.fillStyle="#713b45";x.fillRect(0,194,W,5);},
  fg:function(x,t,m,mt){
    var u=t%15,o="#f0a04b",ow="#ffe9cf",g="#8f96a8",gw="#f1f2f6",sad=m==="aww"&&mt<2;
    if(u<9||m==="yay"&&mt<2.2||sad){
      var b=Math.sin(u*1.25),bx=320+b*36,v=Math.cos(u*1.25);
      curve(x,"#e85d6a",2.5,[bx,188,bx-30*v,196,bx-70*v,193]);
      at(x,bx,178,1,1,b*5,function(){el(x,0,0,16,16,"#e85d6a");for(var k=0;k<3;k++){x.strokeStyle="#ff9aa2";x.lineWidth=2;x.beginPath();x.arc(0,0,5+k*4,k,k+2.2);x.stroke();}});
      catSit(x,236,196+hop(m,mt,0),1,o,ow,t,0,sm((-b-.45)*2.2),sad);catSit(x,404,196+hop(m,mt,1),-1,g,gw,t,1,sm((b-.45)*2.2),sad);
      mood(x,m,mt,[[246,100],[394,100]]);
    }else{
      /* 쫓아다니기: 오른쪽으로 달려 나갔다가 왼쪽에서 돌아옴 */
      var q=(u-9)/6;
      [[236,o,ow],[404,g,gw]].forEach(function(p,i){
        tor(p[0]+sm(q)*W,100,function(X){if(q>.94||q<.03)catSit(x,X,196,i?-1:1,p[1],p[2],t,i,0);else catRun(x,X,196,1,p[1],p[2],t,i*1.4);});
      });
    }}};

/* ── 2. 오리 가족: 엄마 오리를 따라 줄지어 산책. 막내는 늘 늦어서 종종걸음 ── */
function duck(x,X,Y,s,t,i,baby,sad){at(x,X,Y,s,s,Math.sin(t*(baby?9:6)+i)*.06,function(){
  var f=Math.sin(t*(baby?9:6)+i)*7,c=baby?"#ffd95c":"#ffffff";
  line(x,"#f08a2c",5,[-6,-10,-6+f,0]);line(x,"#f08a2c",5,[8,-10,8-f,0]);
  poly(x,c,[-30,-36,-52,-48,-34,-20]);el(x,0,-28,34,22,c);el(x,-4,-28,18,12,baby?"#f4c53c":"#e6eaf2",.15+Math.sin(t*3+i)*.06);
  el(x,28,-58,18,18,c);line(x,c,baby?16:18,[20,-34,27,-54]);
  x.fillStyle="#f08a2c";x.beginPath();x.ellipse(47,-55,12,5.5,.05,0,TAU);x.fill();eye(x,33,-62,3.4,blink(t,i));if(!baby){el(x,30,-78,11,5,"#ff8fb3",-.3);el(x,20,-76,8,5,"#ff8fb3",.4);}
  if(sad)line(x,"#2b2320",2,[28,-70,36,-68]);
});}
S.ducks={bg:function(x){sky(x,["#8fd3f4","#cdeefd","#fff2d6"]);[[90,50,1],[300,36,.8],[520,60,1.1]].forEach(function(c){at(x,c[0],c[1],c[2],c[2],0,function(){el(x,0,0,34,16,"#fff");el(x,-26,5,22,11,"#fff");el(x,28,5,24,12,"#fff");});});
    x.fillStyle="#9ed08a";x.beginPath();x.moveTo(0,146);for(var i=0;i<=W;i+=16)x.lineTo(i,146+Math.sin(i*TAU/W)*14);x.lineTo(W,H);x.lineTo(0,H);x.fill();
    x.fillStyle="#7abf6a";x.fillRect(0,182,W,60);el(x,330,226,260,22,"#8ccbe8");el(x,330,228,236,16,"#a9dcf2");
    var r=rnd(11);for(i=0;i<34;i++){var X=r()*W,Y=186+r()*14;[["#fff"],["#ffd0de"],["#fff2a8"]].slice(i%3,i%3+1).forEach(function(c){el(x,X,Y,3.6,3.6,c[0]);el(x,X,Y,1.4,1.4,"#f0a83c");});}},
  fg:function(x,t,m,mt){
    var sad=m==="aww"&&mt<2,X=t*46,pts=[];
    pts.push([tor(X,80,function(q){duck(x,q,196+hop(m,mt,0),1.1,t,0,false,sad);})+30,110]);
    for(var i=1;i<=4;i++){var lag=i===4?18+Math.sin(t*.7)*26+26:0,xx=X-66-i*46-lag;pts.push([tor(xx,50,function(q){duck(x,q,196+hop(m,mt,i),.62,t*(i===4?1.4:1),i*1.3,true,sad);})+16,146]);}
    mood(x,m,mt,pts);
  }};

/* ── 3. 펭귄 볼링: 배로 미끄러져 얼음 핀을 쓰러뜨림 ── */
function pengStand(x,X,Y,s,t,i,flap,sad){at(x,X,Y,s,s,Math.sin(t*3+i)*.04,function(){
  el(x,-10,-2,10,5,"#f2a33c");el(x,10,-2,10,5,"#f2a33c");el(x,0,-38,28,38,"#2f3a56");el(x,0,-32,20,31,"#fff");
  el(x,-27,-38,7,20,"#2f3a56",.35+flap);el(x,27,-38,7,20,"#2f3a56",-.35-flap);
  el(x,0,-70,23,20,"#2f3a56");el(x,-8,-66,10,11,"#fff");el(x,8,-66,10,11,"#fff");eye(x,-7,-68,3.2,blink(t,i));eye(x,7,-68,3.2,blink(t,i));
  poly(x,"#f2a33c",[-6,-62,6,-62,0,-55]);el(x,-15,-59,4,2.6,"#ffb3b8");el(x,15,-59,4,2.6,"#ffb3b8");
  line(x,"#e0566a",8,[-18,-53,18,-53]);line(x,"#e0566a",7,[14,-52,18,-36]);if(sad)line(x,"#2b2320",2,[-12,-76,-4,-74]);
});}
function pengSlide(x,X,Y,s,t){at(x,X,Y,s,s,0,function(){
  el(x,0,-20,44,20,"#2f3a56");el(x,2,-13,38,13,"#fff");el(x,-12,-34,18,6,"#2f3a56",-.5+Math.sin(t*9)*.1);poly(x,"#f2a33c",[-42,-22,-58,-30,-52,-18]);
  el(x,42,-28,20,18,"#2f3a56");el(x,47,-25,12,11,"#fff");eye(x,48,-29,3.2,false);poly(x,"#f2a33c",[60,-27,60,-19,72,-22]);line(x,"#e0566a",7,[26,-36,28,-10]);
});}
S.penguins={bg:function(x){sky(x,["#0f2547","#1f4a7a","#8fd0e0"]);stars(x,40,90,21);
    x.globalAlpha=.35;[["#7dffc4",40],["#9fb8ff",62]].forEach(function(a,k){x.strokeStyle=a[0];x.lineWidth=26;x.beginPath();for(var i=-20;i<=W+20;i+=20)x.lineTo(i,a[1]+Math.sin(i*TAU/W*(1+k)+k*2)*16);x.stroke();});x.globalAlpha=1;
    poly(x,"#cfe9f5",[0,156,90,108,180,168,260,122,350,172,470,104,560,160,W,156,W,H,0,H]);poly(x,"#e8f6fc",[90,108,120,128,96,132,70,126]);poly(x,"#fff",[470,104,506,128,470,130,440,124]);
    x.fillStyle="#eaf7fd";x.fillRect(0,176,W,60);x.fillStyle="rgba(120,180,215,.3)";[[60,206,90],[250,214,140],[470,204,110]].forEach(function(a){x.fillRect(a[0],a[1],a[2],3);});},
  fg:function(x,t,m,mt){
    var u=t%9,sad=m==="aww"&&mt<2,px,hit=3.2,done=sm((u-hit)/.5);
    /* 얼음 핀 셋 */
    [[352,0],[376,1],[400,2]].forEach(function(p,i){var k=sm((u-hit-i*.08)/.5)*(1-sm((u-7.6)/.6));at(x,p[0]+k*14,196,1,1,k*1.45,function(){el(x,0,-14,10,15,"#9fdcf2");el(x,0,-34,6.5,9,"#c9eefa");line(x,"#e0566a",3.5,[-5,-26,5,-26]);el(x,-3,-16,2.4,7,"rgba(255,255,255,.8)");});});
    pengStand(x,462,198+hop(m,mt,1)-(u>hit&&u<hit+2?Math.abs(Math.sin((u-hit)*6))*10:0),.92,t,1,u>hit&&u<hit+2?Math.abs(Math.sin(u*9))*.7:0,sad);
    if(m==="yay"&&mt<2.2) pengStand(x,268,198+hop(m,mt,0),1,t,0,Math.abs(Math.sin(mt*8))*.8);
    else if(u<1.6){px=-60+u*130;pengStand(x,px,198-Math.abs(Math.sin(t*8))*3,1,t*2,0,.1,sad);}
    else if(u<hit+.9){var q=(u-1.6);px=148+q*118-(u>hit?(u-hit)*80:0);pengSlide(x,px,198,1,t);}
    else{px=371-sm((u-hit-.9)/4.4)*440;pengStand(x,px,198-Math.abs(Math.sin(t*8))*3,1,t*2,0,.1,sad);}
    mood(x,m,mt,[[268,110],[462,116]]);
  }};

/* ── 4. 달토끼: 커다란 달 앞에서 둘이 번갈아 떡방아 ── */
function bunny(x,X,Y,d,t,i,arm,sad,c){at(x,X,Y,d,1,0,function(){
  el(x,-24,-12,9,9,"#fff");el(x,0,-28,25,29,c);el(x,5,-22,15,20,"#fff");el(x,-8,-3,14,6,"#fff");el(x,12,-3,14,6,"#fff");
  var w=Math.sin(t*2+i)*.06+arm*.1;el(x,-4,-96,7.5,24,c,-.16+w);el(x,-4,-95,4,17,"#ffc4d0",-.16+w);el(x,14,-95,7.5,24,c,.2+w);el(x,14,-94,4,17,"#ffc4d0",.2+w);
  el(x,6,-65,24,21,c);eye(x,2,-67,3.6,blink(t,i));eye(x,18,-67,3.6,blink(t,i));el(x,-4,-58,5,3,"#ffb3b8");el(x,23,-58,5,3,"#ffb3b8");poly(x,"#e8848c",[8,-61,13,-61,10.5,-58]);smile(x,10.5,-56,3,null,sad);
  /* 절굿공이 */
  at(x,14,-38,1,1,-.95+arm*1.15,function(){line(x,"#b07a45",7,[0,0,52,0]);x.fillStyle="#8a5a30";x.beginPath();x.roundRect?x.roundRect(46,-17,20,34,6):x.rect(46,-17,20,34);x.fill();});
  line(x,c,10,[6,-36,24,-40-(1-arm)*16]);
});}
S.rabbits={bg:function(x){sky(x,["#0f1136","#2a2566","#5a3f8c"]);stars(x,90,200,5);el(x,320,126,112,112,"rgba(255,240,200,.16)");el(x,320,126,98,98,"#ffeec2");[[280,86,16],[366,108,11],[352,64,8],[262,138,10]].forEach(function(c){el(x,c[0],c[1],c[2],c[2]*.85,"#f6dda0");});
    x.fillStyle="#f2d58e";x.beginPath();x.moveTo(0,206);x.quadraticCurveTo(320,180,W,206);x.lineTo(W,H);x.lineTo(0,H);x.fill();[[80,216,20],[200,222,13],[470,220,16],[580,216,11]].forEach(function(c){el(x,c[0],c[1],c[2],c[2]*.3,"#dfbd72");});},
  fg:function(x,t,m,mt){
    var sad=m==="aww"&&mt<2,u=fr(t/1.7),yay=m==="yay"&&mt<2.2,a=yay?0:sm(u<.5?(u<.22?u/.22:1-(u-.22)/.2):0),b=yay?0:sm(u>=.5?(u<.72?(u-.5)/.22:1-(u-.72)/.2):0),sq=Math.max(a,b);
    bunny(x,240,200+hop(m,mt,0),1,t,0,a,sad,"#f7f3f0");bunny(x,400,200+hop(m,mt,1),-1,t,1,b,sad,"#e9d3bd");
    el(x,320,200,46,9,"rgba(90,60,30,.25)");poly(x,"#9b6b3d",[282,162,358,162,346,200,294,200]);el(x,320,162,38,10,"#b98350");el(x,320,160-(1-sq)*2,28+sq*4,9-sq*4+3,"#fffaf2");if(!yay&&sq<.5)el(x,320,154-(.5-sq)*8,12,7,"#fffaf2");
    mood(x,m,mt,[[246,96],[394,96]]);
  }};

/* ── 5. 바닷속: 물고기·해파리·거북이 ── */
function fish(x,X,Y,s,d,t,i,c,c2){at(x,X,Y+Math.sin(t*1.4+i)*7,s*d,s,Math.sin(t*1.4+i)*.07,function(){
  var f=Math.sin(t*6+i)*8;poly(x,c2,[-24,0,-46,-16+f,-40,0,-46,16+f]);el(x,0,0,31,20,c);x.save();x.beginPath();x.ellipse(0,0,31,20,0,0,TAU);x.clip();x.fillStyle=c2;x.fillRect(-12,-24,8,48);x.fillRect(5,-24,8,48);x.restore();
  poly(x,c2,[-6,-17,8,-30,12,-16]);el(x,0,7,9,5,c2,.5+Math.sin(t*4+i)*.3);eye(x,19,-5,4.4,blink(t,i));smile(x,25,3,4);
});}
function jelly(x,X,Y,s,t,i){at(x,X,Y+Math.sin(t*.9+i)*14,s,s,0,function(){
  var p=Math.sin(t*1.8+i);for(var k=-2;k<=2;k++)curve(x,"rgba(255,200,240,.7)",4,[k*9,4,k*9+Math.sin(t*2+k+i)*10,26,k*9+Math.sin(t*2+k+i+1)*8,46]);
  x.fillStyle="rgba(255,176,226,.9)";x.beginPath();x.ellipse(0,6,27+p*2.5,30-p*3,0,Math.PI,TAU);x.quadraticCurveTo(14,13,0,8);x.quadraticCurveTo(-14,13,-27-p*2.5,6);x.fill();eye(x,-8,-7,3.2,blink(t,i));eye(x,8,-7,3.2,blink(t,i));smile(x,0,-2,3);
});}
S.sea={bg:function(x){sky(x,["#3fb8d8","#1c7fb8","#0f4a86"]);x.globalAlpha=.12;x.fillStyle="#fff";for(var i=0;i<6;i++)poly(x,"#fff",[i*130-20,0,i*130+36,0,i*130-70,H,i*130-160,H]);x.globalAlpha=1;
    x.fillStyle="#e6cf98";x.beginPath();x.moveTo(0,214);for(i=0;i<=W;i+=20)x.lineTo(i,212+Math.sin(i*TAU/W*2)*5);x.lineTo(W,H);x.lineTo(0,H);x.fill();
    [[90,"#ff8f8f"],[550,"#ffb36b"],[300,"#c99bff"]].forEach(function(c){for(var k=-2;k<=2;k++)line(x,c[1],8,[c[0],214,c[0]+k*13,186-Math.abs(2-Math.abs(k))*9]);});},
  fg:function(x,t,m,mt){
    for(var k=0;k<5;k++){var X=[50,150,400,480,600][k];x.strokeStyle=k%2?"#3fa66a":"#2f8f5a";x.lineWidth=9;x.lineCap="round";x.beginPath();x.moveTo(X,222);x.bezierCurveTo(X+Math.sin(t*1.2+k)*14,190,X-Math.sin(t*1.2+k)*14,170,X+Math.sin(t*1.2+k+1)*18,140-k%3*12);x.stroke();}
    var h=hop(m,mt,0),sp=m==="yay"&&mt<2.2?Math.sin(mt/2.2*Math.PI)*36:0;
    /* 거북이: 가끔 지나감 */
    tor(t*26,80,function(q){at(x,q,70+Math.sin(t*.8)*8,.9,.9,Math.sin(t*.8)*.06,function(){var f=Math.sin(t*2.2)*.4;el(x,20,14,22,8,"#8fc98a",.7+f);el(x,-24,12,15,6,"#8fc98a",2.4-f);el(x,44,-2,15,12,"#a5d99f");eye(x,49,-4,2.8,blink(t,3));smile(x,53,2,3);el(x,0,0,38,22,"#5f8f5a");el(x,0,-3,28,15,"#7fb070");line(x,"#5f8f5a",3,[-12,-14,-8,10]);line(x,"#5f8f5a",3,[10,-15,8,10]);});});
    jelly(x,150,120+h,1,t,0);jelly(x,520,104+h,.8,t,2);
    [[0,112,1.05,44,1,"#ff9a3c","#fff3e0"],[240,160,.9,36,-1,"#ffd84f","#3f7fd0"],[420,134,.72,52,1,"#ff7fa8","#ffe0ec"],[120,186,.62,40,-1,"#8fe0a8","#2f8f6a"]].forEach(function(f,i){var xx=(f[0]+t*f[3]+(i?0:sp))*f[4];tor(xx,60,function(X){fish(x,X,f[1]+hop(m,mt,i)*.8,f[2],f[4],t*(m==="yay"&&mt<2.2?1.6:1),i,f[5],f[6]);});});
    for(k=0;k<9;k++){var u=fr(t*.11+k*.37);x.strokeStyle="rgba(255,255,255,.55)";x.lineWidth=1.6;x.beginPath();x.arc(60+k*66+Math.sin(u*9+k)*8,220-u*220,2.5+k%3*1.6,0,TAU);x.stroke();}
    mood(x,m,mt,[[150,90],[320,110],[520,80]]);
  }};

/* ── 6. 꼬마 유령 숨바꼭질: 호박과 상자 뒤에서 빼꼼 ── */
function ghost(x,X,Y,s,t,i,c,sad){at(x,X,Y,s,s,Math.sin(t*1.6+i)*.07,function(){
  x.fillStyle=c;x.beginPath();x.arc(0,-46,28,Math.PI,0);x.lineTo(28,-8);for(var k=0;k<4;k++)x.quadraticCurveTo(21-k*14,(k%2?-14:4)+Math.sin(t*4+k+i)*3,14-k*14,-8);x.closePath();x.fill();
  el(x,-28,-34,8,6,c,-.6+Math.sin(t*5+i)*.4);el(x,28,-34,8,6,c,.6-Math.sin(t*5+i)*.4);
  eye(x,-9,-48,4.4,blink(t,i),"#3b3560");eye(x,9,-48,4.4,blink(t,i),"#3b3560");el(x,-17,-39,5,3,"#ffc1d4");el(x,17,-39,5,3,"#ffc1d4");if(sad)smile(x,0,-38,4,"#3b3560",true);else{el(x,0,-37,4,4.6,"#3b3560");}
});}
function pumpkin(x,X,Y,s,t,face){at(x,X,Y,s,s,0,function(){line(x,"#5d8a4a",8,[0,-56,6,-68]);el(x,-22,-28,22,27,"#e07f2c");el(x,22,-28,22,27,"#e07f2c");el(x,-9,-28,22,29,"#f09040");el(x,9,-28,22,29,"#f09040");if(face){poly(x,"#ffe08a",[-18,-32,-6,-32,-12,-43]);poly(x,"#ffe08a",[18,-32,6,-32,12,-43]);x.fillStyle="#ffe08a";x.beginPath();x.arc(0,-24,13,.1,Math.PI-.1);x.fill();}});}
S.ghosts={bg:function(x){sky(x,["#241a4a","#4b2f72","#8a4f7a"]);stars(x,50,120,33);el(x,90,50,26,26,"#ffe2a8");
    x.fillStyle="#1d1538";x.beginPath();x.moveTo(400,200);x.lineTo(400,96);x.lineTo(450,50);x.lineTo(500,96);x.lineTo(500,120);x.lineTo(560,120);x.lineTo(560,200);x.fill();x.fillStyle="#ffcf7a";[[428,112],[462,112],[524,140]].forEach(function(c){x.fillRect(c[0],c[1],14,20);});
    line(x,"#1d1538",10,[40,200,52,120]);line(x,"#1d1538",6,[50,140,86,108]);line(x,"#1d1538",6,[48,150,16,118]);x.fillStyle="#2f2350";x.fillRect(0,194,W,40);},
  fg:function(x,t,m,mt){
    var sad=m==="aww"&&mt<2,yay=m==="yay"&&mt<2.4,C=["#ffffff","#dfe9ff","#ffe6f0","#e8ffe9"],pts=[];
    [190,284,376,470].forEach(function(X,i){
      var u=fr(t/8+[0,.5,.25,.75][i]),up=yay?1:sm(u<.12?u/.12:u<.34?1:1-(u-.34)/.12)*(u<.46?1:0);
      if(up>.02){x.save();x.beginPath();x.rect(0,0,W,204);x.clip();ghost(x,X+Math.sin(t*1.2+i)*6*up,200+60-up*96+(yay?hop(m,mt,i)*1.4:0),.95,t,i,C[i],sad);x.restore();pts.push([X,200-up*110]);}
    });
    [190,284,376,470].forEach(function(X,i){if(i%2){x.fillStyle="#8a5f3c";x.fillRect(X-38,152,76,58);x.strokeStyle="#6b472b";x.lineWidth=5;x.strokeRect(X-36,154,72,54);line(x,"#6b472b",5,[X-34,156,X+34,206]);}else pumpkin(x,X,210,1.02,t,true);});
    /* 날아다니는 막내 */
    var q=tor(t*38,40,function(q){ghost(x,q,96+Math.sin(t*1.7)*18,.5,t,5,"#fff8d8",sad);});
    mood(x,m,mt,pts.concat([[q,60]]));
  }};

window.BSIGN={W:W,H:H,keys:Object.keys(S),has:function(k){return !!S[k];},
  paint:function(x,k,t,m,mt){
    var s=S[k];if(!s) return;
    var c=x.canvas,key=k+c.width,b=bg[key];
    if(!b){b=document.createElement("canvas");b.width=c.width;b.height=c.height;var y=b.getContext("2d");y.scale(c.width/W,c.height/H);s.bg(y);bg={};bg[key]=b;}   /* 배경은 지금 쓰는 간판 하나만 기억 */
    x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.drawImage(b,0,0);
    x.setTransform(c.width/W,0,0,c.height/H,0,0);s.fg(x,t,m||"",mt||0);
  }};
})();
