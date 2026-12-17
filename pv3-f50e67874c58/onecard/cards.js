/* 원카드 카드 그림(앞면·뒷면). 라운지 상점의 카드 꾸미기 값(items.data)을 그대로 받아 캔버스에 그립니다.
   앞면 f={bg,ink,red,four,fx}, 뒷면 b={a,b,line,pat,fx}. 움직이거나 번쩍이는 효과는 넣지 않습니다(멈춘 그림만). */
(function(){
"use strict";
var CW=256,CH=358,R=24;
var HEX=/^#[0-9a-f]{6}$/i;function hx(x,d){return typeof x==="string"&&HEX.test(x)?x:d;}
var SUIT_D={
  S:"M50 3C44 17 7 42 7 64C7 78 18 87 30 87C38 87 44 83 48 77C47 86 43 93 35 97H65C57 93 53 86 52 77C56 83 62 87 70 87C82 87 93 78 93 64C93 42 56 17 50 3Z",
  H:"M50 93C22 70 6 52 6 33C6 18 17 8 29 8C38 8 46 13 50 22C54 13 62 8 71 8C83 8 94 18 94 33C94 52 78 70 50 93Z",
  D:"M50 3C58 20 72 37 89 50C72 63 58 80 50 97C42 80 28 63 11 50C28 37 42 20 50 3Z",
  C:"M50 3a21 21 0 1 1-.01 0ZM24 39a21 21 0 1 1-.01 0ZM76 39a21 21 0 1 1-.01 0ZM50 42a9 9 0 1 1-.01 0ZM50 56C50 72 54 88 66 97H34C46 88 50 72 50 56Z"};
var PATH={};
function suitPath(s){if(!PATH[s])PATH[s]=new Path2D(SUIT_D[s]);return PATH[s];}
function rng(s){return function(){s=(s*9301+49297)%233280;return s/233280;};}
function canvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function rr(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath();}
function suit(x,s,cx,cy,size,rot){x.save();x.translate(cx,cy);if(rot)x.rotate(rot);x.scale(size/100,size/100);x.translate(-50,-50);x.fill(suitPath(s));x.restore();}
function alpha(c,a){var n=parseInt(c.slice(1),16);return "rgba("+(n>>16&255)+","+(n>>8&255)+","+(n&255)+","+a+")";}
function dark(c){var n=parseInt(c.slice(1),16);return ((n>>16&255)*.3+(n>>8&255)*.59+(n&255)*.11)<110;}
var PIPS={2:[[0,-1],[0,1]],3:[[0,-1],[0,0],[0,1]],4:[[-1,-1],[1,-1],[-1,1],[1,1]],5:[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],
  6:[[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]],7:[[-1,-1],[1,-1],[0,-.5],[-1,0],[1,0],[-1,1],[1,1]],8:[[-1,-1],[1,-1],[0,-.5],[-1,0],[1,0],[0,.5],[-1,1],[1,1]],
  9:[[-1,-1],[1,-1],[-1,-1/3],[1,-1/3],[0,0],[-1,1/3],[1,1/3],[-1,1],[1,1]],10:[[-1,-1],[1,-1],[0,-2/3],[-1,-1/3],[1,-1/3],[-1,1/3],[1,1/3],[0,2/3],[-1,1],[1,1]]};
var FONT='"Arial Black","Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif';
var SERIF='Georgia,"Nanum Myeongjo","Noto Serif KR",serif';
/* 프리셀·스파이더 상점 물건(data.k)도 같은 그림으로: 그쪽 CSS 무늬와 같은 색으로 바꿔 그림 */
var FK={big:{big:1},retro:{bg:"#f1e4c4",ink:"#2b2418",red:"#a3301f",bd:"#9c8152",serif:1,fx:"kraft"},pastel:{bg:"#fdf6fb",ink:"#3c4a7a",red:"#e0607e",bd:"#d9c2d4"},
  ink:{bg:"#22262e",ink:"#e9ecf2",red:"#ff8c7a",bd:"#4a515e",fx:"inkk"},neon:{bg:"#121424",ink:"#7cf0ff",red:"#ff5fb4",bd:"#4ee1ff",glow:1,fx:"neonk"},gold:{fx:"gold",ink:"#3a2a08",red:"#a8231b",bd:"#b48a2c"}};
var BK={red:{a:"#b23a3a",b:"#962e2e",line:"#ffd9d0",pat:"stripe"},forest:{a:"#2f6331",b:"#1f4421",line:"#7fbf6e",pat:"leaf"},wave:{a:"#3a8bc0",b:"#2d6f9e",line:"#d6f0ff",pat:"arcs"},
  check:{a:"#2a2d34",b:"#2a2d34",line:"#e9e4d6",pat:"board"},moon:{a:"#1b2150",b:"#3a2f6e",line:"#fff4c2",pat:"moon"},gold:{a:"#2a1d08",b:"#140c02",line:"#ffd766",pat:"web",fx:"gold"}};
function nf(f){if(f&&typeof f.k==="string"){var o=FK[f.k];return o?Object.assign({},o):null;}return f;}
function nb(b){if(b&&typeof b.k==="string"){var o=BK[b.k];return o?Object.assign({},o):null;}return b;}
function fontOf(f){return f&&f.serif?SERIF:FONT;}

/* ── 앞면 ── */
function faceBg(x,f){
  var fx=f&&f.fx,bg=hx(f&&f.bg,"#fffdf8"),r=rng(11),i;
  if(fx==="gold"){var g=x.createLinearGradient(0,0,CW,CH);g.addColorStop(0,"#fff6da");g.addColorStop(.45,"#f3d98a");g.addColorStop(.6,"#fff3c9");g.addColorStop(1,"#e6c25a");x.fillStyle=g;}
  else x.fillStyle=bg;
  x.fillRect(0,0,CW,CH);
  if(fx==="kraft"){x.strokeStyle="rgba(90,60,20,.07)";x.lineWidth=1.2;for(i=0;i<160;i++){var y=r()*CH*1.3-40;x.beginPath();x.moveTo(0,y);x.lineTo(CW,y-54);x.stroke();}
    x.fillStyle="rgba(90,60,20,.13)";for(i=0;i<90;i++){x.beginPath();x.arc(r()*CW,r()*CH,1+r()*1.4,0,7);x.fill();}}
  if(fx==="holo"){var h=x.createLinearGradient(0,0,CW,CH);h.addColorStop(0,"rgba(255,0,128,.13)");h.addColorStop(.35,"rgba(0,200,255,.13)");h.addColorStop(.65,"rgba(120,255,120,.12)");h.addColorStop(1,"rgba(255,200,0,.13)");x.fillStyle=h;x.fillRect(0,0,CW,CH);}
  if(fx==="neonk"){var ng=x.createRadialGradient(CW/2,CH/2,10,CW/2,CH/2,CW*.75);ng.addColorStop(0,"rgba(78,225,255,.10)");ng.addColorStop(1,"rgba(255,95,180,.08)");x.fillStyle=ng;x.fillRect(0,0,CW,CH);
    x.strokeStyle="rgba(78,225,255,.10)";x.lineWidth=1;for(i=0;i<CH;i+=12){x.beginPath();x.moveTo(0,i);x.lineTo(CW,i);x.stroke();}}
  if(fx==="sakura"){x.fillStyle="rgba(255,159,192,.32)";for(i=0;i<26;i++)petal(x,r()*CW,r()*CH,7+r()*5,r()*6);}
  if(fx==="wave"){x.strokeStyle="rgba(40,130,200,.33)";x.lineWidth=2;for(var row=0;row<5;row++)for(var col=-1;col<12;col++){x.beginPath();x.arc(col*24+(row%2)*12,CH-row*14+6,10,Math.PI,0);x.stroke();}}
  if(fx==="night"||fx==="starnight"||fx==="abyss"||fx==="bigbang"||(dark(bg)&&fx!=="cyber"&&fx!=="neonk")){
    x.fillStyle=fx==="abyss"?"rgba(150,205,255,.55)":fx==="bigbang"?"rgba(255,214,130,.55)":"rgba(255,255,255,.55)";
    for(i=0;i<36;i++){x.beginPath();x.arc(r()*CW,r()*CH,.6+r()*1.5,0,7);x.fill();}
    if(fx==="bigbang"){var b=x.createRadialGradient(CW/2,CH/2,0,CW/2,CH/2,CW*.7);b.addColorStop(0,"rgba(255,214,130,.22)");b.addColorStop(1,"rgba(255,214,130,0)");x.fillStyle=b;x.fillRect(0,0,CW,CH);}
  }
}
function petal(x,cx,cy,s,a){x.save();x.translate(cx,cy);x.rotate(a);for(var k=0;k<5;k++){x.rotate(Math.PI*2/5);x.beginPath();x.ellipse(0,-s*.6,s*.32,s*.5,0,0,7);x.fill();}x.restore();}
function faceBorder(x,f){
  var fx=f&&f.fx;rr(x,2,2,CW-4,CH-4,R-2);
  if(fx==="cyber"){x.strokeStyle="#39f3ff";x.lineWidth=5;x.stroke();}
  else if(fx==="night"||fx==="starnight"){x.strokeStyle="rgba(207,224,255,.85)";x.lineWidth=4;x.stroke();}
  else if(fx==="abyss"){x.strokeStyle="rgba(150,205,255,.8)";x.lineWidth=4;x.stroke();}
  else if(fx==="bigbang"){x.strokeStyle="#e09a1e";x.lineWidth=5;x.stroke();}
  else if(fx==="gold"){x.strokeStyle="#b8892a";x.lineWidth=4;x.stroke();}
  else if(f&&f.bd&&HEX.test(f.bd)){x.strokeStyle=f.bd;x.lineWidth=f.glow?5:4;x.stroke();}
  else{x.strokeStyle="rgba(0,0,0,.28)";x.lineWidth=3;x.stroke();}
}
function inkOf(c,f){
  var s=c.charAt(0),ink=hx(f&&f.ink,"#1f2328"),red=hx(f&&f.red,"#c0392b");
  if(f&&f.four){if(s==="D")return "#1f6fd1";if(s==="C")return "#1d8a4a";}
  return s==="H"||s==="D"?red:ink;
}
function corner(x,rk,s,col,f){
  var big=f&&f.big;
  x.fillStyle=col;x.textAlign="center";x.textBaseline="alphabetic";
  x.font=(big?(rk==="10"?"900 56px ":"900 68px "):(rk==="10"?"900 44px ":"900 52px "))+fontOf(f);x.fillText(rk,big?42:36,big?74:62);
  suit(x,s,big?42:36,big?106:88,big?40:32);
}
function drawFace(x,c,f){
  var base=c.charAt(c.length-1)==="*"?c.slice(0,-1):c;
  f=nf(f);faceBg(x,f);
  if(base==="JB"||base==="JC"){
    var jc=base==="JC";
    x.save();x.translate(CW/2,CH/2-8);
    var g=x.createLinearGradient(-80,-80,80,80);
    if(jc){g.addColorStop(0,"#e8443a");g.addColorStop(.5,"#f2b632");g.addColorStop(1,"#2f6fd6");}else{g.addColorStop(0,"#3a3f46");g.addColorStop(1,"#0e1014");}
    x.fillStyle=g;x.beginPath();for(var i=0;i<10;i++){var a=-Math.PI/2+i*Math.PI/5,rr_=i%2?36:86;x.lineTo(Math.cos(a)*rr_,Math.sin(a)*rr_);}x.closePath();x.fill();
    x.restore();
    x.fillStyle=jc?hx(f&&f.red,"#c0392b"):hx(f&&f.ink,"#1f2328");x.font="900 30px "+FONT;x.textAlign="center";
    ["J","O","K","E","R"].forEach(function(ch,k){x.fillText(ch,28,46+k*30);});
    x.save();x.translate(CW,CH);x.rotate(Math.PI);["J","O","K","E","R"].forEach(function(ch,k){x.fillText(ch,28,46+k*30);});x.restore();
    x.font="900 26px "+FONT;x.fillText(jc?"COLOR":"BLACK",CW/2,CH-58);
  }else{
    var s=base.charAt(0),rk=base.slice(1),col=inkOf(base,f);
    if(f&&f.glow){x.shadowColor=col;x.shadowBlur=10;}
    corner(x,rk,s,col,f);x.save();x.translate(CW,CH);x.rotate(Math.PI);corner(x,rk,s,col,f);x.restore();
    x.fillStyle=col;
    if(rk==="A") suit(x,s,CW/2,CH/2,s==="S"?150:120);
    else if(rk==="J"||rk==="Q"||rk==="K"){
      rr(x,62,74,CW-124,CH-148,14);x.fillStyle=alpha(col,.08);x.fill();x.strokeStyle=alpha(col,.55);x.lineWidth=3;x.stroke();
      x.fillStyle=col;x.font="900 112px "+fontOf(f);x.textAlign="center";x.textBaseline="middle";x.fillText(rk,CW/2,CH/2-18);
      suit(x,s,CW/2,CH/2+58,48);
    }else{
      var n=+rk;(PIPS[n]||[]).forEach(function(p){suit(x,s,CW/2+p[0]*46,CH/2+p[1]*92,n>=9?40:46,p[1]>0.01?Math.PI:0);});
    }
  }
  x.shadowBlur=0;faceBorder(x,f);
}
/* ── 뒷면 ── */
function drawBack(x,b){
  b=nb(b)||{};
  var A=hx(b.a,"#9b2c2c"),B=hx(b.b,"#5e1515"),L=hx(b.line,"#ffffff"),pat=b.pat,r=rng(5),i,j;
  if(pat==="constel"){A="#0d1838";B="#1d2f66";}
  if(pat==="stormchart"){A="#0d2438";B="#0a1c2e";}
  if(pat==="blackhole"){A="#120b06";B="#050302";}
  var g=x.createLinearGradient(0,0,CW,CH);g.addColorStop(0,A);g.addColorStop(1,B);x.fillStyle=g;x.fillRect(0,0,CW,CH);
  var I=18;x.save();rr(x,I,I,CW-2*I,CH-2*I,12);x.clip();
  x.strokeStyle=alpha(L,.32);x.fillStyle=alpha(L,.32);x.lineWidth=2;
  switch(pat){
    case "diamond":for(i=-CH;i<CW+CH;i+=26){x.beginPath();x.moveTo(i,0);x.lineTo(i+CH*.7,CH);x.stroke();x.beginPath();x.moveTo(i,0);x.lineTo(i-CH*.7,CH);x.stroke();}break;
    case "check":for(i=0;i<CW;i+=24)for(j=0;j<CH;j+=24)if(((i+j)/24)%2===0)x.fillRect(i,j,24,24);break;
    case "dots":x.fillStyle=alpha(L,.5);for(i=9;i<CW;i+=18)for(j=9;j<CH;j+=18){x.beginPath();x.arc(i,j,3.2,0,7);x.fill();}break;
    case "deco":for(i=0;i<CW;i+=13)x.fillRect(i,0,2,CH);x.lineWidth=5;x.strokeStyle=alpha(L,.45);x.beginPath();x.arc(CW/2,CH/2,58,0,7);x.stroke();break;
    case "crest":x.lineWidth=1.5;for(i=-CH;i<CW;i+=12){x.beginPath();x.moveTo(i,CH);x.lineTo(i+CH,0);x.stroke();}x.fillStyle=L;crown(x,CW/2,CH/2,96);break;
    case "stars":star(x,r,60,"#ffffff");break;
    case "dragon":{var rg=x.createRadialGradient(CW/2,CH/2,0,CW/2,CH/2,CW*.6);rg.addColorStop(0,"rgba(120,30,20,.6)");rg.addColorStop(1,"rgba(120,30,20,0)");x.fillStyle=rg;x.fillRect(0,0,CW,CH);
      x.strokeStyle="#e9c24e";x.lineWidth=5;x.beginPath();x.arc(CW/2,CH/2,62,0,7);x.stroke();x.lineWidth=2;x.beginPath();x.arc(CW/2,CH/2,72,0,7);x.stroke();
      x.fillStyle="#e9c24e";x.beginPath();x.arc(CW/2,CH/2,20,0,7);x.fill();break;}
    case "petal":x.fillStyle="rgba(255,240,245,.5)";for(i=0;i<16;i++)petal(x,r()*CW,r()*CH,9,r()*6);x.fillStyle="#fff";petal(x,CW/2,CH/2,64,0);x.fillStyle="#f59cbf";x.beginPath();x.arc(CW/2,CH/2,12,0,7);x.fill();break;
    case "wave":for(j=0;j<CH+20;j+=16)for(i=-16;i<CW+16;i+=32){x.beginPath();x.arc(i+(j/16%2)*16,j,12,Math.PI,0);x.stroke();x.beginPath();x.arc(i+(j/16%2)*16,j,6,Math.PI,0);x.stroke();}break;
    case "pumpkin":for(i=10;i<CW;i+=20)for(j=10;j<CH;j+=20){x.beginPath();x.arc(i,j,2.5,0,7);x.fill();}
      x.fillStyle="#e8892b";x.beginPath();x.ellipse(CW/2,CH/2+8,62,52,0,0,7);x.fill();x.strokeStyle="rgba(120,50,0,.6)";x.lineWidth=3;
      [-30,0,30].forEach(function(o){x.beginPath();x.ellipse(CW/2+o,CH/2+8,18,52,0,0,7);x.stroke();});x.fillStyle="#3d6b2a";x.fillRect(CW/2-6,CH/2-56,12,18);break;
    case "snow":for(i=0;i<CW;i+=12)x.fillRect(i,0,1.5,CH);for(j=0;j<CH;j+=12)x.fillRect(0,j,CW,1.5);x.strokeStyle="#ffffff";x.lineWidth=5;flake(x,CW/2,CH/2,62);break;
    case "circuit":x.strokeStyle="rgba(57,243,255,.7)";x.lineWidth=2;for(i=0;i<CW;i+=48)for(j=0;j<CH;j+=48){x.beginPath();x.moveTo(i,j+12);x.lineTo(i+16,j+12);x.lineTo(i+24,j+20);x.lineTo(i+24,j+48);x.stroke();x.fillStyle="#ff2bd6";x.beginPath();x.arc(i+16,j+12,2.6,0,7);x.fill();}
      x.save();x.translate(CW/2,CH/2);x.rotate(Math.PI/4);x.strokeStyle="#39f3ff";x.lineWidth=4;x.strokeRect(-36,-36,72,72);x.restore();break;
    case "gem":x.lineWidth=1.5;for(i=-CH;i<CW+CH;i+=14){x.beginPath();x.moveTo(i,0);x.lineTo(i+CH*.58,CH);x.stroke();x.beginPath();x.moveTo(i,0);x.lineTo(i-CH*.58,CH);x.stroke();}break;
    case "gift":x.fillStyle="#f2c14e";x.fillRect(CW/2-16,0,32,CH);x.fillRect(0,CH/2-12,CW,24);x.fillStyle="#ffe9a3";x.fillRect(CW/2-4,0,8,CH);
      x.strokeStyle="#f2c14e";x.lineWidth=12;x.beginPath();x.ellipse(CW/2-26,CH/2-20,24,14,-.5,0,7);x.stroke();x.beginPath();x.ellipse(CW/2+26,CH/2-20,24,14,.5,0,7);x.stroke();break;
    case "snowman":star(x,r,30,"#ffffff");x.fillStyle="#f8fbff";x.beginPath();x.arc(CW/2,CH/2+38,52,0,7);x.fill();x.beginPath();x.arc(CW/2,CH/2-36,36,0,7);x.fill();
      x.fillStyle="#222";[[-12,-42],[12,-42]].forEach(function(p){x.beginPath();x.arc(CW/2+p[0],CH/2+p[1],4,0,7);x.fill();});x.fillStyle="#e8742b";x.beginPath();x.moveTo(CW/2,CH/2-32);x.lineTo(CW/2+22,CH/2-28);x.lineTo(CW/2,CH/2-24);x.fill();break;
    case "constel":star(x,r,70,"#ffffff");x.strokeStyle="rgba(207,224,255,.6)";x.lineWidth=1.5;x.beginPath();[[70,90],[110,70],[150,120],[190,100],[160,200],[110,240],[80,290]].forEach(function(p,k){if(k)x.lineTo(p[0],p[1]);else x.moveTo(p[0],p[1]);});x.stroke();
      x.fillStyle="#ffe9a8";[[70,90],[110,70],[150,120],[190,100],[160,200],[110,240],[80,290]].forEach(function(p){x.beginPath();x.arc(p[0],p[1],4,0,7);x.fill();});break;
    case "stormchart":x.strokeStyle="rgba(205,228,255,.32)";x.lineWidth=1.5;for(i=0;i<70;i++){var px=r()*CW*1.3,py=r()*CH;x.beginPath();x.moveTo(px,py);x.lineTo(px-8,py+30);x.stroke();}
      x.strokeStyle="rgba(255,255,255,.75)";x.lineWidth=3;x.beginPath();x.moveTo(150,60);x.lineTo(120,140);x.lineTo(146,140);x.lineTo(112,230);x.stroke();break;
    case "blackhole":{var bh=x.createRadialGradient(CW/2,CH/2,20,CW/2,CH/2,96);bh.addColorStop(0,"#000");bh.addColorStop(.42,"#000");bh.addColorStop(.5,"rgba(255,179,71,.75)");bh.addColorStop(.7,"rgba(255,90,0,.25)");bh.addColorStop(1,"rgba(255,90,0,0)");
      x.fillStyle=bh;x.fillRect(0,0,CW,CH);x.strokeStyle="rgba(255,220,170,.55)";x.lineWidth=4;x.beginPath();x.ellipse(CW/2,CH/2,104,22,-.25,0,7);x.stroke();star(x,r,24,"#ffe2b8");break;}
    case "stripe":x.fillStyle="rgba(255,255,255,.08)";x.lineWidth=0;for(i=-CH;i<CW+CH;i+=22){x.beginPath();x.moveTo(i,0);x.lineTo(i+11,0);x.lineTo(i+11+CH,CH);x.lineTo(i+CH,CH);x.closePath();x.fill();}
      x.strokeStyle=alpha(L,.55);x.lineWidth=3;rr(x,CW/2-46,CH/2-64,92,128,10);x.stroke();x.fillStyle=alpha(L,.55);suit(x,"D",CW/2,CH/2,44);break;
    case "leaf":for(i=0;i<22;i++){var lx=r()*CW,ly=r()*CH,ls=14+r()*22;x.fillStyle=i%2?"rgba(79,138,74,.75)":"rgba(63,122,60,.75)";x.beginPath();x.ellipse(lx,ly,ls,ls*.55,r()*3,0,7);x.fill();}
      x.strokeStyle=alpha(L,.6);x.lineWidth=2;for(i=0;i<22;i++){x.beginPath();x.moveTo(r()*CW,r()*CH);x.lineTo(r()*CW,r()*CH);x.stroke();}break;
    case "arcs":for(i=0;i<14;i++){x.lineWidth=5;x.strokeStyle=i%2?"rgba(214,240,255,.18)":"rgba(255,255,255,.06)";x.beginPath();x.arc(CW/2,CH*1.2,20+i*20,Math.PI,0);x.stroke();}break;
    case "board":for(i=0;i<CW;i+=22)for(j=0;j<CH;j+=22)if(((i+j)/22)%2===0){x.fillStyle="#e9e4d6";x.fillRect(i,j,22,22);}break;
    case "moon":star(x,r,40,"#fff4c2");x.fillStyle="#fff4c2";x.beginPath();x.arc(CW*.6,CH*.34,40,0,7);x.fill();x.fillStyle="#232a5e";x.beginPath();x.arc(CW*.53,CH*.3,38,0,7);x.fill();
      x.fillStyle="rgba(255,244,194,.25)";for(i=0;i<3;i++){x.beginPath();x.ellipse(CW*.3+i*60,CH*.8,50,12,0,0,7);x.fill();}break;
    case "web":x.strokeStyle="rgba(255,215,102,.55)";x.lineWidth=1.6;for(i=0;i<12;i++){var wa=i*Math.PI/6;x.beginPath();x.moveTo(CW/2,CH/2);x.lineTo(CW/2+Math.cos(wa)*220,CH/2+Math.sin(wa)*220);x.stroke();}
      for(j=1;j<9;j++){x.beginPath();for(i=0;i<=12;i++){var wb=i*Math.PI/6,rd=j*16;if(i)x.lineTo(CW/2+Math.cos(wb)*rd,CH/2+Math.sin(wb)*rd);else x.moveTo(CW/2+rd,CH/2);}x.stroke();}break;
    default:x.lineWidth=1.2;for(i=-CH;i<CW;i+=16){x.beginPath();x.moveTo(i,CH);x.lineTo(i+CH,0);x.stroke();}
  }
  if(b.fx==="sheen"||b.fx==="gold"){var s=x.createLinearGradient(0,0,CW,CH);s.addColorStop(.38,"rgba(255,240,200,0)");s.addColorStop(.5,"rgba(255,240,200,.22)");s.addColorStop(.62,"rgba(255,240,200,0)");x.fillStyle=s;x.fillRect(0,0,CW,CH);}
  if(b.fx==="sparkle"||b.fx==="stars") star(x,rng(9),14,"#ffffff");
  x.restore();
  rr(x,I,I,CW-2*I,CH-2*I,12);x.strokeStyle=alpha(L,.6);x.lineWidth=3;x.stroke();
  rr(x,2,2,CW-4,CH-4,R-2);x.strokeStyle="rgba(0,0,0,.45)";x.lineWidth=3;x.stroke();
}
function star(x,r,n,c){x.fillStyle=c;for(var i=0;i<n;i++){x.globalAlpha=.35+r()*.6;x.beginPath();x.arc(r()*CW,r()*CH,.7+r()*1.8,0,7);x.fill();}x.globalAlpha=1;}
function crown(x,cx,cy,w){x.beginPath();x.moveTo(cx-w/2,cy+w*.3);x.lineTo(cx-w/2,cy-w*.25);x.lineTo(cx-w/4,cy);x.lineTo(cx,cy-w*.35);x.lineTo(cx+w/4,cy);x.lineTo(cx+w/2,cy-w*.25);x.lineTo(cx+w/2,cy+w*.3);x.closePath();x.fill();}
function flake(x,cx,cy,s){for(var k=0;k<6;k++){x.save();x.translate(cx,cy);x.rotate(k*Math.PI/3);x.beginPath();x.moveTo(0,0);x.lineTo(0,-s);x.moveTo(0,-s*.6);x.lineTo(-s*.2,-s*.8);x.moveTo(0,-s*.6);x.lineTo(s*.2,-s*.8);x.stroke();x.restore();}}
function cut(x){x.globalCompositeOperation="destination-in";rr(x,0,0,CW,CH,R);x.fill();x.globalCompositeOperation="source-over";}
var cache={};
function key(o){if(!o)return "-";var a=[],k;for(k in o)if(typeof o[k]!=="object")a.push(k+":"+o[k]);return a.sort().join(",");}
/* 그림 캔버스(같은 꾸미기는 한 번만 그림) */
function face(c,f){var b=c.charAt(c.length-1)==="*"?c.slice(0,-1):c,k="f|"+b+"|"+key(f);if(!cache[k]){var cv=canvas(CW,CH),x=cv.getContext("2d");drawFace(x,b,f);cut(x);cache[k]=cv;}return cache[k];}
function back(b){var k="b|"+key(b);if(!cache[k]){var cv=canvas(CW,CH),x=cv.getContext("2d");drawBack(x,b);cut(x);cache[k]=cv;}return cache[k];}
/* 상점 목록에 쓰는 작은 그림 */
function thumb(kind,d){
  var c=canvas(120,84),x=c.getContext("2d");
  if(kind==="cback"||kind==="back"||kind==="spback"){x.save();x.translate(30,8);x.rotate(-.12);x.drawImage(back(d),0,0,50,70);x.restore();x.save();x.translate(46,6);x.rotate(.1);x.drawImage(back(d),0,0,50,70);x.restore();}
  else ((d&&d.four)?["HA","DQ","CK"]:["HA","SK","JC"]).forEach(function(cc,i){x.save();x.translate(18+i*24,10+Math.abs(i-1)*3);x.rotate((i-1)*.14);x.drawImage(face(cc,d),0,0,48,67);x.restore();});
  return c.toDataURL();
}
/* 글자 없이 바탕(색·무늬·테두리)만: 프리셀·스파이더처럼 카드를 글자로 그리는 게임이 배경으로 씀 */
function plain(f){var k="p|"+key(f);if(!cache[k]){var cv=canvas(CW,CH),x=cv.getContext("2d"),g=nf(f);faceBg(x,g);faceBorder(x,g);cut(x);cache[k]=cv;}return cache[k];}
/* 카드를 글자로 그리는 게임이 쓰는 색 {bg,ink,red,four,serif,big,glow,dark} */
function colors(f){var g=nf(f)||{};return {bg:hx(g.bg,"#fffdf8"),ink:hx(g.ink,"#1f2328"),red:hx(g.red,"#c0392b"),four:!!g.four,serif:!!g.serif,big:!!g.big,glow:!!g.glow,dark:dark(hx(g.bg,"#fffdf8"))&&g.fx!=="gold"};}
window.OCARD={W:CW,H:CH,face:face,back:back,thumb:thumb,plain:plain,colors:colors,suit:function(x,s,cx,cy,size){suit(x,s,cx,cy,size);}};
})();
