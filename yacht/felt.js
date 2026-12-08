/* 3D 요트 펠트: 라운지 상점의 펠트 상품(data {a,b,fx})을 3D 판에 맞게 새로 그린 것.
   펠트마다 주제에 맞는 느린 움직임이 있습니다(항해 지도는 배가 항로를 따라 감 등). 번쩍임·깜빡임은 없습니다:
   빛나는 것은 모두 몇 초에 걸쳐 천천히 밝아졌다 어두워집니다.
   쓰는 법: var F=YFELT.make(THREE, 펠트data); 재질.map=F.tex; 매 프레임 F.tick(초) 가 true 면 다시 그림. */
(function(){
"use strict";
var S=1024,H=Math.round(S*8.2/12.4),FPS=15;
function hex(v,d){return typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v)?v:d;}
function rng(s){return function(){s=(s*9301+49297)%233280;return s/233280;};}
function cv(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function rr(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath();}
function rgba(h,a){var n=parseInt(h.slice(1),16);return "rgba("+(n>>16&255)+","+(n>>8&255)+","+(n&255)+","+a+")";}
function glow(x,X,Y,r,col,a){var g=x.createRadialGradient(X,Y,0,X,Y,r);g.addColorStop(0,col.replace("A",a));g.addColorStop(1,col.replace("A",0));x.fillStyle=g;x.fillRect(X-r,Y-r,r*2,r*2);}
function star(x,X,Y,r,n,inner,rot){x.beginPath();for(var i=0;i<n*2;i++){var a=i/(n*2)*Math.PI*2+(rot||0),q=i%2?r*inner:r;x.lineTo(X+Math.cos(a)*q,Y+Math.sin(a)*q);}x.closePath();}
/* 0→1→0 로 천천히 (주기 p 초) */
function breathe(t,p,ph){return .5-.5*Math.cos((t/p+(ph||0))*Math.PI*2);}
var PLAIN={"#1f3c7a":"navy","#7a1f33":"wine","#4d2a80":"violet"};
function fxOf(f){if(!f)return "";if(typeof f.fx==="string"&&f.fx)return f.fx;return PLAIN[String(f.a||"").toLowerCase()]||"";}

/* ── 바탕: 색 그라데이션 + 천결 + 가장자리 그늘 ── */
function cloth(x,a,b,seed){
  var g=x.createRadialGradient(S/2,H/2,40,S/2,H/2,S*.62);g.addColorStop(0,a);g.addColorStop(1,b);x.fillStyle=g;x.fillRect(0,0,S,H);
  var r=rng(seed||11);for(var i=0;i<9000;i++){x.fillStyle=r()<.5?"rgba(255,255,255,.03)":"rgba(0,0,0,.05)";x.fillRect(r()*S,r()*H,1.5,1.5);}
}
function vignette(x,k){var g=x.createRadialGradient(S/2,H/2,H*.35,S/2,H/2,S*.72);g.addColorStop(0,"rgba(0,0,0,0)");g.addColorStop(1,"rgba(0,0,0,"+(k||.35)+")");x.fillStyle=g;x.fillRect(0,0,S,H);}
function frame(x,col,inset){x.strokeStyle=col;x.lineWidth=4;rr(x,inset,inset,S-inset*2,H-inset*2,34);x.stroke();x.lineWidth=1.5;rr(x,inset+14,inset+14,S-inset*2-28,H-inset*2-28,26);x.stroke();}

/* ── 장면: base(x,r) 는 한 번, anim(x,t) 는 매번(없으면 멈춘 그림) ── */
var SC={};

/* 기본·색 펠트: 가운데 문장, 천천히 지나가는 은은한 윤기 */
function emblem(x,col){
  x.save();x.translate(S/2,H/2);x.strokeStyle=col;x.lineWidth=3;
  x.beginPath();x.arc(0,0,H*.27,0,7);x.stroke();x.lineWidth=1.5;x.beginPath();x.arc(0,0,H*.23,0,7);x.stroke();
  for(var i=0;i<24;i++){var a=i/24*Math.PI*2;x.beginPath();x.moveTo(Math.cos(a)*H*.235,Math.sin(a)*H*.235);x.lineTo(Math.cos(a)*H*.26,Math.sin(a)*H*.26);x.stroke();}
  x.fillStyle=col;star(x,0,0,H*.07,4,.28,-Math.PI/2);x.fill();x.restore();
}
function sheen(x,t,per,al){var u=((t/per)%1)*1.6-.3,g=x.createLinearGradient(S*u-300,0,S*u+300,H);g.addColorStop(0,"rgba(255,255,255,0)");g.addColorStop(.5,"rgba(255,255,255,"+al+")");g.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=g;x.fillRect(0,0,S,H);}
SC[""]={base:function(x){vignette(x,.3);}};
["navy","wine","violet","black"].forEach(function(k){SC[k]={base:function(x){emblem(x,"rgba(233,241,255,.13)");vignette(x,.35);},anim:function(x,t){sheen(x,t,9,.045);}};});
SC.velvet={base:function(x){frame(x,"rgba(255,215,120,.22)",28);vignette(x,.45);},anim:function(x,t){sheen(x,t,10,.05);}};

/* 벚꽃: 구석의 가지, 바람에 비스듬히 날리는 꽃잎 */
SC.sakura={
  base:function(x,r){
    var branch=function(X,Y,ang,len,w,d){if(d>5||len<14)return;var X2=X+Math.cos(ang)*len,Y2=Y+Math.sin(ang)*len;x.strokeStyle="rgba(60,25,30,.55)";x.lineWidth=w;x.lineCap="round";x.beginPath();x.moveTo(X,Y);x.quadraticCurveTo((X+X2)/2+(r()-.5)*20,(Y+Y2)/2+(r()-.5)*20,X2,Y2);x.stroke();
      for(var k=0;k<3;k++){var bx=X+(X2-X)*r(),by=Y+(Y2-Y)*r();flower(x,bx,by,6+r()*7,r()*6,.55+r()*.35);}
      branch(X2,Y2,ang-.45+(r()-.5)*.3,len*.72,w*.68,d+1);branch(X2,Y2,ang+.4+(r()-.5)*.3,len*.65,w*.66,d+1);};
    branch(-10,-10,.55,170,16,0);branch(S+10,H+10,Math.PI+.5,150,14,0);
    var g=x.createRadialGradient(S*.2,H*.15,10,S*.2,H*.15,S*.5);g.addColorStop(0,"rgba(255,230,240,.12)");g.addColorStop(1,"rgba(255,230,240,0)");x.fillStyle=g;x.fillRect(0,0,S,H);vignette(x,.3);
  },
  init:function(r){var a=[];for(var i=0;i<34;i++)a.push({x:r()*S,y:r()*H,s:5+r()*6,v:22+r()*26,ph:r()*6.3,sp:.6+r()*1.2,c:r()<.3?"#ff9fc0":"#ffd6e4"});return a;},
  anim:function(x,t,P){P.forEach(function(p){var X=(p.x+t*p.v*1.3)%(S+60)-30,Y=(p.y+t*p.v*.7+Math.sin(t*p.sp+p.ph)*14)%(H+40)-20,rot=t*p.sp+p.ph,sx=Math.abs(Math.cos(t*p.sp*1.3+p.ph));
    x.save();x.translate(X,Y);x.rotate(rot);x.scale(.35+.65*sx,1);x.fillStyle=p.c;x.globalAlpha=.8;x.beginPath();x.ellipse(0,0,p.s,p.s*.62,0,0,7);x.fill();x.fillStyle="rgba(255,255,255,.5)";x.beginPath();x.ellipse(-p.s*.25,-p.s*.15,p.s*.35,p.s*.2,0,0,7);x.fill();x.restore();});}
};
function flower(x,X,Y,r,rot,a){x.save();x.translate(X,Y);x.rotate(rot);x.globalAlpha=a;for(var i=0;i<5;i++){x.rotate(Math.PI*2/5);x.fillStyle="#ffe6ef";x.beginPath();x.ellipse(0,-r*.55,r*.36,r*.55,0,0,7);x.fill();}x.fillStyle="#ff8fb5";x.beginPath();x.arc(0,0,r*.2,0,7);x.fill();x.restore();}

/* 바다: 바닥에 일렁이는 물빛, 천천히 헤엄치는 물고기 그림자, 올라가는 거품 */
SC.ocean={
  base:function(x,r){for(var i=0;i<14;i++){x.fillStyle="rgba(255,236,190,"+(.03+r()*.04)+")";x.beginPath();x.ellipse(r()*S,H*(.55+r()*.45),40+r()*80,10+r()*20,0,0,7);x.fill();}
    for(i=0;i<5;i++){var X=r()*S,Y=H*(.6+r()*.35);x.strokeStyle="rgba(30,90,70,.35)";x.lineWidth=5;x.lineCap="round";x.beginPath();x.moveTo(X,Y);for(var k=1;k<6;k++)x.lineTo(X+Math.sin(k)*8,Y-k*14);x.stroke();}
    vignette(x,.4);},
  init:function(r){var f=[],b=[];for(var i=0;i<5;i++)f.push({y:H*(.15+r()*.7),v:(r()<.5?1:-1)*(25+r()*25),o:r()*S,s:16+r()*10,ph:r()*6});for(i=0;i<16;i++)b.push({x:r()*S,o:r()*H,v:18+r()*20,s:2+r()*4,ph:r()*6});return {f:f,b:b};},
  anim:function(x,t,P){
    x.globalCompositeOperation="lighter";x.strokeStyle="rgba(200,240,255,.07)";x.lineWidth=3;
    for(var i=0;i<11;i++){x.beginPath();var y0=i*H/10;for(var k=0;k<=S;k+=24){var y=y0+Math.sin(k/70+t*.8+i)*10+Math.sin(k/33-t*.6+i*2)*5;k?x.lineTo(k,y):x.moveTo(k,y);}x.stroke();}
    x.globalCompositeOperation="source-over";
    P.f.forEach(function(p){var X=((p.o+t*p.v)%(S+120)+S+120)%(S+120)-60,Y=p.y+Math.sin(t*.7+p.ph)*10,d=p.v>0?1:-1,w=Math.sin(t*6+p.ph)*.25;
      x.save();x.translate(X,Y);x.scale(d,1);x.fillStyle="rgba(0,20,40,.22)";x.beginPath();x.ellipse(0,0,p.s,p.s*.42,0,0,7);x.fill();x.beginPath();x.moveTo(-p.s*.8,0);x.lineTo(-p.s*1.5,-p.s*.4+w*p.s);x.lineTo(-p.s*1.5,p.s*.4+w*p.s);x.closePath();x.fill();x.restore();});
    P.b.forEach(function(p){var Y=((p.o-t*p.v)%H+H)%H,X=p.x+Math.sin(t*1.5+p.ph)*6;x.strokeStyle="rgba(220,245,255,.45)";x.lineWidth=1.5;x.beginPath();x.arc(X,Y,p.s,0,7);x.stroke();x.fillStyle="rgba(255,255,255,.5)";x.beginPath();x.arc(X-p.s*.35,Y-p.s*.35,p.s*.28,0,7);x.fill();});
  }
};

/* 할로윈: 달, 거미줄, 천천히 흐르는 안개, 은은하게 숨 쉬는 호박 등불, 날아가는 박쥐 */
SC.halloween={
  base:function(x,r){glow(x,S*.85,H*.2,H*.32,"rgba(255,236,180,A)",.25);x.fillStyle="#fff1c4";x.beginPath();x.arc(S*.85,H*.2,H*.09,0,7);x.fill();x.fillStyle="rgba(0,0,0,.12)";x.beginPath();x.arc(S*.85+12,H*.2-8,H*.03,0,7);x.fill();
    x.strokeStyle="rgba(230,230,240,.22)";x.lineWidth=1.2;for(var i=0;i<7;i++){var a=i/6*Math.PI/2;x.beginPath();x.moveTo(0,0);x.lineTo(Math.cos(a)*190,Math.sin(a)*190);x.stroke();}
    for(var k=1;k<6;k++){x.beginPath();for(i=0;i<7;i++){var a2=i/6*Math.PI/2,q=k*34+Math.sin(i*2)*4;i?x.lineTo(Math.cos(a2)*q,Math.sin(a2)*q):x.moveTo(Math.cos(a2)*q,Math.sin(a2)*q);}x.stroke();}
    vignette(x,.45);},
  init:function(r){var b=[];for(var i=0;i<4;i++)b.push({o:r(),v:.035+r()*.03,y:H*(.12+r()*.5),s:12+r()*8,ph:r()*6});return {b:b,pk:[[S*.12,H*.84],[S*.9,H*.82],[S*.5,H*.92]]};},
  anim:function(x,t,P){
    for(var i=0;i<3;i++){var X=((t*(14+i*6)+i*300)%(S+500))-250;var g=x.createRadialGradient(X,H*(.55+i*.15),0,X,H*(.55+i*.15),260);g.addColorStop(0,"rgba(190,170,220,.10)");g.addColorStop(1,"rgba(190,170,220,0)");x.fillStyle=g;x.fillRect(0,0,S,H);}
    P.pk.forEach(function(p,i){var k=.5+.5*breathe(t,4,i*.3);glow(x,p[0],p[1],70,"rgba(255,150,40,A)",.28*k);x.fillStyle="#e3791c";x.beginPath();x.ellipse(p[0],p[1],26,20,0,0,7);x.fill();x.strokeStyle="rgba(120,50,0,.6)";x.lineWidth=2;for(var j=-1;j<=1;j++){x.beginPath();x.ellipse(p[0]+j*9,p[1],8,20,0,0,7);x.stroke();}
      x.fillStyle="rgba(255,"+Math.round(200+40*k)+",90,"+(.6+.35*k)+")";x.beginPath();x.moveTo(p[0]-11,p[1]-4);x.lineTo(p[0]-5,p[1]-10);x.lineTo(p[0]-1,p[1]-3);x.fill();x.beginPath();x.moveTo(p[0]+11,p[1]-4);x.lineTo(p[0]+5,p[1]-10);x.lineTo(p[0]+1,p[1]-3);x.fill();x.fillRect(p[0]-9,p[1]+5,18,4);
      x.fillStyle="#3a6b2a";x.fillRect(p[0]-2,p[1]-26,4,8);});
    P.b.forEach(function(b){var u=((t*b.v+b.o)%1),X=u*(S+120)-60,Y=b.y+Math.sin(u*12+b.ph)*24,fl=Math.sin(t*9+b.ph)*.6,s=b.s;
      x.save();x.translate(X,Y);x.fillStyle="rgba(20,10,28,.85)";x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(-s*.6,-s*fl,-s*1.4,-s*.2*fl);x.quadraticCurveTo(-s*.9,s*.1,-s*.5,s*.35);x.quadraticCurveTo(-s*.2,s*.15,0,s*.35);x.quadraticCurveTo(s*.2,s*.15,s*.5,s*.35);x.quadraticCurveTo(s*.9,s*.1,s*1.4,-s*.2*fl);x.quadraticCurveTo(s*.6,-s*fl,0,0);x.fill();x.restore();});
  }
};
SC.pumpkin=SC.halloween;

/* 크리스마스: 내리는 눈, 바닥에 쌓인 눈, 구석의 호랑가시, 천천히 색이 바뀌는 전구 줄 */
SC.xmas={
  base:function(x,r){
    var holly=function(X,Y,rot){x.save();x.translate(X,Y);x.rotate(rot);x.fillStyle="#1f7a3f";[-1,1].forEach(function(s){x.beginPath();x.ellipse(s*26,0,28,12,s*.3,0,7);x.fill();});x.fillStyle="#d42a2a";[[0,-8],[-8,5],[8,5]].forEach(function(b){x.beginPath();x.arc(b[0],b[1],8,0,7);x.fill();});x.restore();};
    holly(60,60,-.6);holly(S-60,H-60,2.5);
    x.fillStyle="rgba(255,255,255,.85)";x.beginPath();x.moveTo(0,H);for(var k=0;k<=S;k+=16)x.lineTo(k,H-14-Math.sin(k/60)*6-Math.sin(k/23)*3);x.lineTo(S,H);x.fill();vignette(x,.35);},
  init:function(r){var a=[];for(var i=0;i<70;i++)a.push({x:r()*S,o:r()*H,v:16+r()*22,s:1.5+r()*3,ph:r()*6});return a;},
  anim:function(x,t,P){
    var cols=[[255,90,90],[255,210,90],[110,230,130],[120,170,255]];
    x.strokeStyle="rgba(30,40,30,.6)";x.lineWidth=2;x.beginPath();for(var k=0;k<=S;k+=8)x.lineTo(k,26+Math.sin(k/S*Math.PI*3)*16);x.stroke();
    for(var i=0;i<18;i++){var X=(i+.5)/18*S,Y=26+Math.sin(X/S*Math.PI*3)*16+8,c=cols[(i+Math.floor(t/3))%4],c2=cols[(i+Math.floor(t/3)+1)%4],u=(t/3)%1,m=u<.8?0:(u-.8)/.2;
      var R=Math.round(c[0]+(c2[0]-c[0])*m),G=Math.round(c[1]+(c2[1]-c[1])*m),B=Math.round(c[2]+(c2[2]-c[2])*m);glow(x,X,Y,18,"rgba("+R+","+G+","+B+",A)",.35);x.fillStyle="rgb("+R+","+G+","+B+")";x.beginPath();x.ellipse(X,Y,5,7,0,0,7);x.fill();}
    P.forEach(function(p){var Y=(p.o+t*p.v)%(H+10)-5,X=p.x+Math.sin(t*.8+p.ph)*12;x.fillStyle="rgba(255,255,255,.8)";x.beginPath();x.arc(X,Y,p.s,0,7);x.fill();});
  }
};

/* 사이버: 지평선으로 흘러가는 네온 격자, 줄무늬 해 */
SC.cyber={
  base:function(x){var hz=H*.38,g=x.createLinearGradient(0,0,0,hz);g.addColorStop(0,"rgba(20,8,40,.9)");g.addColorStop(1,"rgba(120,30,110,.55)");x.fillStyle=g;x.fillRect(0,0,S,hz);
    var sx=S/2,sy=hz,sr=H*.22;x.save();x.beginPath();x.rect(0,0,S,hz);x.clip();var sg=x.createLinearGradient(0,sy-sr,0,sy);sg.addColorStop(0,"#ffd36a");sg.addColorStop(1,"#ff2bd6");x.fillStyle=sg;x.beginPath();x.arc(sx,sy,sr,0,7);x.fill();
    x.fillStyle="rgba(20,8,40,.9)";for(var i=0;i<6;i++){var y=sy-sr*.08-i*sr*.15;x.fillRect(sx-sr,y,sr*2,3+i*1.2);}x.restore();
    x.strokeStyle="rgba(57,243,255,.6)";x.lineWidth=2;x.beginPath();x.moveTo(0,hz);x.lineTo(S,hz);x.stroke();},
  anim:function(x,t){var hz=H*.38;x.strokeStyle="rgba(255,43,214,.45)";x.lineWidth=2;
    for(var i=-12;i<=12;i++){x.beginPath();x.moveTo(S/2+i*14,hz);x.lineTo(S/2+i*140,H);x.stroke();}
    x.strokeStyle="rgba(57,243,255,.5)";for(i=0;i<10;i++){var u=((i+t*.35)%10)/10,y=hz+(H-hz)*u*u;x.globalAlpha=.25+.75*u;x.lineWidth=1+2*u;x.beginPath();x.moveTo(0,y);x.lineTo(S,y);x.stroke();}x.globalAlpha=1;}
};

/* 왕실: 금테, 가운데 왕관 문장, 천천히 떠다니는 금가루 */
SC.royal={
  base:function(x){frame(x,"rgba(255,215,120,.45)",26);
    x.save();x.translate(S/2,H/2);x.strokeStyle="rgba(255,215,120,.28)";x.lineWidth=3;x.beginPath();x.arc(0,0,H*.25,0,7);x.stroke();
    x.fillStyle="rgba(255,215,120,.3)";x.beginPath();x.moveTo(-60,25);x.lineTo(-60,-15);x.lineTo(-30,10);x.lineTo(0,-35);x.lineTo(30,10);x.lineTo(60,-15);x.lineTo(60,25);x.closePath();x.fill();[-60,0,60].forEach(function(X){x.beginPath();x.arc(X,X?-20:-40,6,0,7);x.fill();});x.restore();vignette(x,.45);},
  init:function(r){var a=[];for(var i=0;i<26;i++)a.push({x:r()*S,y:r()*H,ph:r()*6,v:4+r()*6});return a;},
  anim:function(x,t,P){P.forEach(function(p){var X=p.x+Math.sin(t*.2+p.ph)*30,Y=(p.y-t*p.v+H*4)%H,k=breathe(t,5,p.ph/6);glow(x,X,Y,8,"rgba(255,225,140,A)",.5*k);x.fillStyle="rgba(255,236,170,"+(.4+.5*k)+")";x.beginPath();x.arc(X,Y,1.8,0,7);x.fill();});}
};

/* 금: 천천히 도는 햇살 무늬, 차례로 피었다 지는 금빛 별 */
SC.gold={
  base:function(x){frame(x,"rgba(217,178,90,.5)",22);vignette(x,.4);},
  init:function(r){var a=[];for(var i=0;i<12;i++)a.push({x:S*(.06+r()*.88),y:H*(.08+r()*.84),ph:r(),s:7+r()*6});return a;},
  anim:function(x,t,P){x.save();x.translate(S/2,H/2);x.rotate(t*.05);x.fillStyle="rgba(217,178,90,.08)";for(var i=0;i<36;i++){x.beginPath();x.moveTo(0,0);x.arc(0,0,S*.7,i/36*Math.PI*2,(i+.4)/36*Math.PI*2);x.closePath();x.fill();}x.restore();
    P.forEach(function(p){var k=breathe(t,4.5,p.ph);glow(x,p.x,p.y,p.s*2.5,"rgba(255,220,130,A)",.35*k);x.fillStyle="rgba(255,236,170,"+(.15+.7*k)+")";star(x,p.x,p.y,p.s*(.6+.4*k),4,.22,t*.2);x.fill();});}
};

/* 보석 벨벳: 보석들이 천천히 빛을 머금었다 놓음 */
SC.jewel={
  base:function(x){frame(x,"rgba(190,230,255,.3)",26);vignette(x,.45);},
  init:function(r){var a=[],c=["#9be7ff","#5fe0a8","#ff7aa8","#ffd36a","#c69bff"];for(var i=0;i<11;i++)a.push({x:S*(.08+r()*.84),y:H*(.1+r()*.8),c:c[i%5],s:9+r()*7,ph:r(),rot:r()*3});return a;},
  anim:function(x,t,P){P.forEach(function(p){var k=breathe(t,5,p.ph);x.save();x.translate(p.x,p.y);x.rotate(p.rot);glow(x,0,0,p.s*3,rgba(p.c,"A").replace("A","A"),.3*k);
    x.fillStyle=p.c;x.globalAlpha=.55+.35*k;x.beginPath();x.moveTo(0,-p.s);x.lineTo(p.s*.75,0);x.lineTo(0,p.s);x.lineTo(-p.s*.75,0);x.closePath();x.fill();x.fillStyle="rgba(255,255,255,.7)";x.beginPath();x.moveTo(0,-p.s);x.lineTo(p.s*.35,-p.s*.1);x.lineTo(-p.s*.1,-p.s*.1);x.closePath();x.fill();x.restore();});}
};
function rgbaA(h){var n=parseInt(h.slice(1),16);return "rgba("+(n>>16&255)+","+(n>>8&255)+","+(n&255)+",A)";}

/* 은하: 성운, 천천히 도는 은하수, 숨 쉬듯 반짝이는 별, 가끔 느리게 지나가는 별똥별 */
SC.stars={
  base:function(x,r){[[.3,.35,.45,"rgba(170,90,255,A)"],[.72,.65,.4,"rgba(70,150,255,A)"],[.6,.25,.25,"rgba(255,120,210,A)"]].forEach(function(n){glow(x,n[0]*S,n[1]*H,n[2]*S,n[3],.22);});vignette(x,.4);},
  init:function(r){var s=[],m=[];for(var i=0;i<120;i++)s.push({x:r()*S,y:r()*H,r:.6+r()*1.6,ph:r(),p:3+r()*5});for(i=0;i<260;i++){var a=r()*Math.PI*2,d=Math.pow(r(),.6)*S*.38;m.push({a:a,d:d,arm:i%2,s:.6+r()*1.4});}return {s:s,m:m};},
  anim:function(x,t,P){x.save();x.translate(S/2,H/2);x.scale(1,.55);x.rotate(t*.02);
    P.m.forEach(function(p){var a=p.a+p.d/90+(p.arm?Math.PI:0);x.fillStyle="rgba(230,215,255,"+(.5*(1-p.d/(S*.4)))+")";x.beginPath();x.arc(Math.cos(a)*p.d,Math.sin(a)*p.d,p.s,0,7);x.fill();});x.restore();
    P.s.forEach(function(p){var k=breathe(t,p.p,p.ph);x.fillStyle="rgba(255,255,255,"+(.25+.6*k)+")";x.beginPath();x.arc(p.x,p.y,p.r,0,7);x.fill();});
    var u=(t%11)/11;if(u<.25){var q=u/.25,X=S*(.1+.7*q),Y=H*(.12+.3*q),al=Math.sin(q*Math.PI)*.55,g=x.createLinearGradient(X-120,Y-50,X,Y);g.addColorStop(0,"rgba(255,255,255,0)");g.addColorStop(1,"rgba(255,255,255,"+al+")");x.strokeStyle=g;x.lineWidth=2;x.beginPath();x.moveTo(X-120,Y-50);x.lineTo(X,Y);x.stroke();}}
};
SC.galaxy=SC.stars;

/* 초신성: 천천히 도는 빛살, 숨 쉬는 중심, 느리게 퍼지는 고리 */
SC.nova={
  base:function(x,r){for(var i=0;i<40;i++){x.fillStyle="rgba(255,255,255,"+(.3+r()*.5)+")";x.beginPath();x.arc(r()*S,r()*H,.8+r()*1.4,0,7);x.fill();}vignette(x,.45);},
  anim:function(x,t){var cx=S/2,cy=H/2;x.save();x.translate(cx,cy);x.rotate(t*.04);for(var i=0;i<28;i++){var a=i/28*Math.PI*2;x.fillStyle=i%2?"rgba(255,225,170,.09)":"rgba(255,150,190,.06)";x.beginPath();x.moveTo(0,0);x.arc(0,0,S*.75,a,a+.06);x.closePath();x.fill();}x.restore();
    for(var k=0;k<3;k++){var u=((t/7)+k/3)%1;x.strokeStyle="rgba(255,205,160,"+(.3*(1-u))+")";x.lineWidth=2.5;x.beginPath();x.ellipse(cx,cy,H*(.1+.55*u)*1.25,H*(.1+.55*u),0,0,7);x.stroke();}
    var b=breathe(t,4);glow(x,cx,cy,H*(.26+.04*b),"rgba(255,205,120,A)",.38+.12*b);glow(x,cx,cy,H*.08,"rgba(255,255,240,A)",.6);}
};

/* 블랙홀: 기울어진 강착 원반이 돌고, 빛 알갱이가 휘감기며 빨려 듦 */
SC.blackhole={
  base:function(x,r){for(var i=0;i<60;i++){x.fillStyle="rgba(255,"+(220+r()*35|0)+",200,"+(.25+r()*.5)+")";x.beginPath();x.arc(r()*S,r()*H,.7+r()*1.3,0,7);x.fill();}glow(x,S/2,H/2,H*.7,"rgba(255,120,30,A)",.16);vignette(x,.5);},
  init:function(r){var a=[];for(var i=0;i<40;i++)a.push({a:r()*6.3,o:r(),v:.08+r()*.06});return a;},
  anim:function(x,t,P){var cx=S/2,cy=H/2,cols=["#ffe7b0","#ff9a2e","#b8480c","#ffcf8a","#ff7a1a","#7a2c06"];
    x.save();x.translate(cx,cy);x.rotate(-.24);x.scale(1,.3);for(var i=0;i<48;i++){x.strokeStyle=cols[i%6];x.globalAlpha=.55;x.lineWidth=H*.2;var a0=i/48*Math.PI*2+t*.35;x.beginPath();x.arc(0,0,H*.44,a0,a0+Math.PI*2/48+.01);x.stroke();}x.restore();x.globalAlpha=1;
    P.forEach(function(p){var u=(t*p.v+p.o)%1,rad=H*(.75-.6*u),a=p.a+u*7;x.fillStyle="rgba(255,"+Math.round(170+80*u)+","+Math.round(90+150*u)+","+(.7*Math.sin(u*Math.PI))+")";x.beginPath();x.arc(cx+Math.cos(a)*rad*1.3,cy+Math.sin(a)*rad*.45,1.5+u*1.5,0,7);x.fill();});
    x.fillStyle="#000";x.beginPath();x.arc(cx,cy,H*.15,0,7);x.fill();x.strokeStyle="rgba(255,214,150,.8)";x.lineWidth=3;x.stroke();
    x.save();x.translate(cx,cy);x.strokeStyle="rgba(255,170,80,.55)";x.lineWidth=H*.03;x.beginPath();x.arc(0,0,H*.19,Math.PI*1.08-.24,Math.PI*1.92-.24);x.stroke();x.restore();}
};

/* 빅뱅: 가운데에서 알갱이가 천천히 퍼져 나가며 식음(흰색 → 금색 → 푸른 별) */
SC.bigbang={
  base:function(x){vignette(x,.45);},
  init:function(r){var a=[];for(var i=0;i<90;i++)a.push({a:r()*6.3,o:r(),v:.05+r()*.05,s:1+r()*2});return a;},
  anim:function(x,t,P){var cx=S/2,cy=H/2;x.save();x.translate(cx,cy);x.rotate(-t*.03);for(var i=0;i<40;i++){var a=i/40*Math.PI*2;x.fillStyle=i%2?"rgba(255,236,170,.08)":"rgba(255,170,70,.06)";x.beginPath();x.moveTo(0,0);x.arc(0,0,S*.8,a,a+.05);x.closePath();x.fill();}x.restore();
    P.forEach(function(p){var u=(t*p.v+p.o)%1,d=S*.6*u,col=u<.3?"255,250,235":u<.65?"255,214,120":"185,210,255";x.fillStyle="rgba("+col+","+(.85*Math.sin(Math.min(1,u*1.4)*Math.PI*.5+.0)*(1-u*.6))+")";x.beginPath();x.arc(cx+Math.cos(p.a)*d,cy+Math.sin(p.a)*d*.7,p.s*(1+u),0,7);x.fill();});
    var b=breathe(t,3.5);glow(x,cx,cy,H*(.2+.03*b),"rgba(255,236,170,A)",.45);glow(x,cx,cy,H*.06,"rgba(255,255,255,A)",.7);}
};

/* 항해 지도: 섬, 점선 항로를 따라 가는 배(뒤로 물살), 흔들리는 나침반 바늘, 잔물결 */
var ROUTE=[[.07,.82],[.2,.62],[.33,.7],[.45,.48],[.6,.55],[.72,.36],[.86,.3],[.93,.16]];
function routeAt(u){var n=ROUTE.length-1,f=u*n,i=Math.min(n-1,Math.floor(f)),q=f-i,p0=ROUTE[Math.max(0,i-1)],p1=ROUTE[i],p2=ROUTE[i+1],p3=ROUTE[Math.min(n,i+2)];
  var cr=function(a,b,c,d){return .5*((2*b)+(-a+c)*q+(2*a-5*b+4*c-d)*q*q+(-a+3*b-3*c+d)*q*q*q);};return [cr(p0[0],p1[0],p2[0],p3[0])*S,cr(p0[1],p1[1],p2[1],p3[1])*H];}
SC.chart={
  base:function(x,r){
    x.strokeStyle="rgba(190,230,240,.12)";x.lineWidth=1.5;for(var i=0;i<=S;i+=H/4){x.beginPath();x.moveTo(i,0);x.lineTo(i,H);x.stroke();}for(i=0;i<=H;i+=H/4){x.beginPath();x.moveTo(0,i);x.lineTo(S,i);x.stroke();}
    var isl=function(cx,cy,rad){var pts=[];for(var k=0;k<14;k++){var a=k/14*6.283,q=rad*(.75+r()*.45);pts.push([cx+Math.cos(a)*q*1.4,cy+Math.sin(a)*q]);}
      [[1.25,"rgba(190,230,240,.18)"],[1,"rgba(217,160,90,.32)"]].forEach(function(L){x.beginPath();pts.forEach(function(p,j){var X=cx+(p[0]-cx)*L[0],Y=cy+(p[1]-cy)*L[0];j?x.lineTo(X,Y):x.moveTo(X,Y);});x.closePath();x.fillStyle=L[1];x.fill();});
      x.strokeStyle="rgba(240,214,160,.65)";x.lineWidth=2;x.beginPath();pts.forEach(function(p,j){j?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]);});x.closePath();x.stroke();
      x.fillStyle="rgba(60,110,60,.5)";for(var k2=0;k2<3;k2++){x.beginPath();x.arc(cx+(r()-.5)*rad,cy+(r()-.5)*rad*.6,rad*.18,0,7);x.fill();}};
    isl(S*.16,H*.28,H*.08);isl(S*.55,H*.78,H*.07);isl(S*.8,H*.62,H*.055);isl(S*.42,H*.2,H*.05);
    x.setLineDash([12,10]);x.strokeStyle="rgba(255,243,176,.55)";x.lineWidth=3;x.beginPath();for(var u=0;u<=1.0001;u+=.01){var p=routeAt(u);u?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]);}x.stroke();x.setLineDash([]);
    var e=routeAt(1);x.strokeStyle="rgba(224,83,61,.9)";x.lineWidth=5;x.lineCap="round";x.beginPath();x.moveTo(e[0]-12,e[1]-12);x.lineTo(e[0]+12,e[1]+12);x.moveTo(e[0]+12,e[1]-12);x.lineTo(e[0]-12,e[1]+12);x.stroke();
    var px=S-H*.2,py=H*.82,pr=H*.13;x.strokeStyle="#d9a05a";x.lineWidth=2;x.beginPath();x.arc(px,py,pr,0,7);x.stroke();x.beginPath();x.arc(px,py,pr*.86,0,7);x.stroke();
    for(i=0;i<16;i++){var a=i/16*Math.PI*2,l=i%4?pr*.1:pr*.2;x.beginPath();x.moveTo(px+Math.cos(a)*pr*.86,py+Math.sin(a)*pr*.86);x.lineTo(px+Math.cos(a)*(pr*.86-l),py+Math.sin(a)*(pr*.86-l));x.stroke();}
    x.strokeStyle="rgba(217,160,90,.5)";x.lineWidth=2;rr(x,14,14,S-28,H-28,14);x.stroke();vignette(x,.4);},
  init:function(r){var w=[];for(var i=0;i<26;i++)w.push({x:r()*S,y:r()*H,ph:r()*6});return w;},
  anim:function(x,t,P){
    P.forEach(function(p){var k=breathe(t,4,p.ph/6);x.strokeStyle="rgba(220,240,250,"+(.25*k)+")";x.lineWidth=1.5;x.beginPath();x.arc(p.x,p.y,10,Math.PI*1.15,Math.PI*1.85);x.stroke();x.beginPath();x.arc(p.x+18,p.y,10,Math.PI*1.15,Math.PI*1.85);x.stroke();});
    /* 배: 항로를 30초에 한 번 지나감, 끝에서 잠깐 쉬었다 다시 */
    var T=34,u=Math.min(1,((t%T)/(T-4))),q=u*u*(3-2*u),p=routeAt(q),p2=routeAt(Math.min(1,q+.01)),ang=Math.atan2(p2[1]-p[1],p2[0]-p[0]),al=u>=1?Math.max(0,1-((t%T)-(T-4))/2):Math.min(1,(t%T)/1.5);
    for(var i=1;i<9;i++){var w=routeAt(Math.max(0,q-i*.008));x.fillStyle="rgba(230,245,255,"+(.28*al*(1-i/9))+")";x.beginPath();x.arc(w[0],w[1],3+i*.8,0,7);x.fill();}
    x.save();x.globalAlpha=al;x.translate(p[0],p[1]+Math.sin(t*2)*1.5);x.rotate(ang+Math.sin(t*1.6)*.06);x.scale(1.6,1.6);
    x.fillStyle="#6b3e1c";x.beginPath();x.moveTo(-20,-7);x.lineTo(18,-7);x.lineTo(26,0);x.lineTo(18,7);x.lineTo(-20,7);x.closePath();x.fill();x.strokeStyle="#3a1f0c";x.lineWidth=2;x.stroke();
    x.fillStyle="#f3ead2";x.beginPath();x.moveTo(-4,-5);x.quadraticCurveTo(8,0,-4,5);x.lineTo(-10,5);x.quadraticCurveTo(-2,0,-10,-5);x.closePath();x.fill();x.beginPath();x.moveTo(10,-4);x.quadraticCurveTo(18,0,10,4);x.lineTo(6,4);x.quadraticCurveTo(12,0,6,-4);x.closePath();x.fill();
    x.fillStyle="#e0533d";x.fillRect(-2,-9,6,3);x.restore();
    var px=S-H*.2,py=H*.82,pr=H*.13,na=Math.sin(t*.7)*.18+Math.sin(t*1.9)*.05;x.save();x.translate(px,py);x.rotate(na);x.fillStyle="#e0533d";x.beginPath();x.moveTo(0,-pr*.75);x.lineTo(7,0);x.lineTo(-7,0);x.fill();x.fillStyle="#efe6cf";x.beginPath();x.moveTo(0,pr*.75);x.lineTo(7,0);x.lineTo(-7,0);x.fill();x.fillStyle="#3a2a14";x.beginPath();x.arc(0,0,3,0,7);x.fill();x.restore();}
};

/* 숲: 달, 두 겹 나무 그림자, 흐르는 안개, 천천히 떠다니며 숨 쉬는 반딧불 */
SC.forest={
  base:function(x,r){var mx=S-H*.2,my=H*.18;glow(x,mx,my,H*.4,"rgba(240,236,190,A)",.28);x.fillStyle="#f5f0cc";x.beginPath();x.arc(mx,my,H*.08,0,7);x.fill();
    var trees=function(base,ht,al,sh){x.fillStyle="rgba(6,20,15,"+al+")";x.beginPath();x.moveTo(0,H);for(var k=-1;k<=S/44+1;k++){var tx=k*44+sh,th=ht*(.6+r()*.5);x.lineTo(tx,base);for(var j=0;j<3;j++){x.lineTo(tx+22-11+j*1.5-(3-j)*6,base-th*(j+1)/3+th*.12);x.lineTo(tx+22,base-th*(j+1)/3);x.lineTo(tx+22+11-j*1.5+(3-j)*6,base-th*(j+1)/3+th*.12);}x.lineTo(tx+44,base);}x.lineTo(S,H);x.closePath();x.fill();};
    trees(H*.78,H*.38,.32,20);trees(H*.97,H*.3,.85,0);vignette(x,.4);},
  init:function(r){var a=[];for(var i=0;i<22;i++)a.push({x:r()*S,y:H*(.3+r()*.55),ph:r()*6,p:3+r()*3,rx:20+r()*40,ry:10+r()*20});return a;},
  anim:function(x,t,P){for(var i=0;i<2;i++){var X=((t*(10+i*5)+i*400)%(S+600))-300,g=x.createRadialGradient(X,H*.85,0,X,H*.85,320);g.addColorStop(0,"rgba(170,220,195,.12)");g.addColorStop(1,"rgba(170,220,195,0)");x.fillStyle=g;x.fillRect(0,0,S,H);}
    P.forEach(function(p){var X=p.x+Math.sin(t*.3+p.ph)*p.rx,Y=p.y+Math.sin(t*.45+p.ph*1.3)*p.ry,k=breathe(t,p.p,p.ph/6);glow(x,X,Y,14,"rgba(210,255,140,A)",.5*k);x.fillStyle="rgba(240,255,170,"+(.25+.7*k)+")";x.beginPath();x.arc(X,Y,2.2,0,7);x.fill();});}
};

function make(T,f){
  f=f||{};var fx=fxOf(f),sc=SC[fx]||SC[""];
  var a=hex(f.a,"#165a4d"),b=hex(f.b,"#0c3a32");
  var base=cv(S,H),bx=base.getContext("2d");cloth(bx,a,b,11);var r=rng(7);sc.base(bx,r);
  var out=cv(S,H),ox=out.getContext("2d");ox.drawImage(base,0,0);
  var st=sc.init?sc.init(rng(23)):null;
  var tex=new T.CanvasTexture(out);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
  var last=-1;
  function draw(t){ox.globalAlpha=1;ox.globalCompositeOperation="source-over";ox.drawImage(base,0,0);ox.save();sc.anim(ox,t,st);ox.restore();tex.needsUpdate=true;}
  if(sc.anim)draw(0);
  return {tex:tex,fx:fx,anim:!!sc.anim,
    rim:fx==="royal"||fx==="gold"||fx==="chart"?"#4a2a14":fx==="cyber"?"#1d2630":fx==="forest"?"#3a2a18":"#5c3d22",
    tick:function(t){if(!sc.anim)return false;if(t-last<1/FPS)return false;last=t;draw(t);return true;},
    dispose:function(){tex.dispose();}};
}
window.YFELT={make:make,fxOf:fxOf};
})();
