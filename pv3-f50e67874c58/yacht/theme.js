/* 라운지 사이트 테마(배경 장면·색)를 3D 요트에서도 쓰기. 장면 그림·움직임 코드는 라운지 번들에서 그대로 가져왔습니다
   (라운지에서 산·받은 테마가 똑같이 보이도록). 장면 테마는 3D 판 뒤 배경으로, 색 테마는 화면 색과 기본 펠트 색으로 씁니다.
   쓰는 법: YTHEME.apply("sakura") / YTHEME.apply("") 끄기. YTHEME.info(key) → {n, scene, bgm, felt:[a,b]} */
(function(){
"use strict";
/* ---------- 사이트 테마 (배경) ----------
   Color themes only change the page colors. Scene themes draw an animated background on a canvas behind
   everything (the panels turn slightly see-through). The scene runs at most 30 frames a second, 15 during a
   game, stops while the tab is hidden, and draws one still frame for people who turn motion down. */
const SITE_TH={
  lavender:{n:"라벤더",col:{l:{bg:"#efeaf6",bg2:"#e6dff1",accent:"#7b55c7",accent2:"#6440ad",brass:"#8a63c9",brass2:"#b598e6",felt:"#4b3a7a",felt2:"#2f2453"},d:{bg:"#120f1b",bg2:"#181424",accent:"#b292ff",accent2:"#9a78f0",brass:"#c3a6ff",brass2:"#dcc8ff",felt:"#3a2d63",felt2:"#221a3d"}}},
  mint:{n:"민트",col:{l:{bg:"#e8f4ef",bg2:"#dcefe6",accent:"#1f9e7a",accent2:"#178263",brass:"#2b9c84",brass2:"#6fcfb6",felt:"#16695a",felt2:"#0d4439"},d:{bg:"#0b1513",bg2:"#0f1d1a",accent:"#47d6ab",accent2:"#33bd94",brass:"#5fd9bd",brass2:"#9cebd6",felt:"#11564a",felt2:"#08332c"}}},
  coral:{n:"코랄",col:{l:{bg:"#f8ece7",bg2:"#f3e0d8",accent:"#e2573f",accent2:"#c4442e",brass:"#d9744f",brass2:"#f0a587",felt:"#8a3b2e",felt2:"#5a2219"},d:{bg:"#170f0d",bg2:"#1f1412",accent:"#ff7d63",accent2:"#f06549",brass:"#ff9a79",brass2:"#ffc1aa",felt:"#5e2a21",felt2:"#3a1913"}}},
  midnight:{n:"미드나잇",col:{l:{bg:"#e9edf6",bg2:"#dde3f1",accent:"#3d5bd9",accent2:"#2c47bd",brass:"#4f6fd6",brass2:"#8ea6f0",felt:"#1f3270",felt2:"#132049"},d:{bg:"#0a0e1a",bg2:"#0e1424",accent:"#6f8cff",accent2:"#5574f2",brass:"#8ba3ff",brass2:"#b9c8ff",felt:"#1b2a5e",felt2:"#0f193b"}}},
  mocha:{n:"모카",col:{l:{bg:"#f1ebe4",bg2:"#e8dfd4",accent:"#9a5b34",accent2:"#7e4826",brass:"#a8783f",brass2:"#d1aa76",felt:"#4f3424",felt2:"#331f14"},d:{bg:"#14100d",bg2:"#1b1611",accent:"#d38b5c",accent2:"#bf7646",brass:"#d9a86a",brass2:"#ecc89a",felt:"#3f2a1c",felt2:"#261810"}}},
  spring:{n:"봄 들판",scene:"spring",bgm:"spring"},summer:{n:"한여름 바다",scene:"summer",bgm:"bossa"},
  autumn:{n:"가을 단풍",scene:"autumn",bgm:"autumn"},winter:{n:"겨울 눈밤",scene:"winter",bgm:"winter"},
  halloween:{n:"할로윈 밤",scene:"halloween",bgm:"spooky"},ocean:{n:"파도치는 바다",scene:"ocean",bgm:"ocean"},
  cave:{n:"수정 동굴",scene:"cave",bgm:"cave"},casino:{n:"로열 카지노",scene:"casino",bgm:"casino"},
  deep:{n:"햇살 비치는 바닷속",scene:"deep",bgm:"ocean"},sakura:{n:"벚꽃 바람",scene:"sakura",bgm:"sakura"},
  resort:{n:"열대 휴양지",scene:"resort",bgm:"bossa"},steam:{n:"태엽 공방",scene:"steam",bgm:"steam"},starobs:{n:"별빛 천문대",scene:"starobs",bgm:"starsong"},nova:{n:"초신성",scene:"nova",bgm:"starsong"},noir:{n:"카드 느와르",scene:"noir",bgm:"casino"}};
const ST={key:"",scene:null,cv:null,ctx:null,raf:0,last:0,w:0,h:0,dpr:1,t:0};
const rr=(a,b)=>a+Math.random()*(b-a);
// ----- scenes: each has init(w,h) and draw(c,t,dt,w,h) -----
function skyGrad(c,h,stops){const g=c.createLinearGradient(0,0,0,h);stops.forEach(([o,col])=>g.addColorStop(o,col));return g}
function hill(c,w,h,y,amp,len,col,ph){c.fillStyle=col;c.beginPath();c.moveTo(0,h);for(let x=0;x<=w+20;x+=20)c.lineTo(x,y+Math.sin(x/len+ph)*amp+Math.sin(x/(len*.37)+ph*2)*amp*.3);c.lineTo(w,h);c.closePath();c.fill()}
function petal(c,x,y,s,rot,col){c.save();c.translate(x,y);c.rotate(rot);c.fillStyle=col;c.beginPath();c.ellipse(0,0,s,s*.62,0,0,Math.PI*2);c.fill();c.fillStyle="rgba(255,255,255,.35)";c.beginPath();c.ellipse(-s*.25,-s*.15,s*.4,s*.2,0,0,Math.PI*2);c.fill();c.restore()}
function leaf(c,x,y,s,rot,col){c.save();c.translate(x,y);c.rotate(rot);c.fillStyle=col;c.beginPath();
  for(let i=0;i<5;i++){const a=-Math.PI/2+i*Math.PI*2/5,a2=a+Math.PI/5;c.lineTo(Math.cos(a)*s,Math.sin(a)*s);c.lineTo(Math.cos(a2)*s*.45,Math.sin(a2)*s*.45)}c.closePath();c.fill();
  c.strokeStyle="rgba(80,30,0,.35)";c.lineWidth=.8;c.beginPath();c.moveTo(0,0);c.lineTo(0,s*1.3);c.stroke();c.restore()}
function many(n,f){const a=[];for(let i=0;i<n;i++)a.push(f(i));return a}
const area=(w,h)=>Math.max(.35,Math.min(1.6,w*h/(1280*800)));
const SCENES={
  spring:{init(w,h){this.p=many(Math.round(46*area(w,h)),()=>({x:rr(0,w),y:rr(-h,h),s:rr(3,6.5),v:rr(18,42),sw:rr(.6,1.6),ph:rr(0,6),r:rr(0,6),vr:rr(-1.5,1.5)}));this.bf=many(3,()=>({x:rr(0,w),y:rr(h*.35,h*.7),ph:rr(0,6),v:rr(20,35),c:["#ffd84d","#ff9ec7","#9fd7ff"][Math.floor(rr(0,3))]}))},
    draw(c,t,dt,w,h){c.fillStyle=skyGrad(c,h,[[0,"#bfe6ff"],[.6,"#e9f7ff"],[1,"#fff6e8"]]);c.fillRect(0,0,w,h);
      c.fillStyle="rgba(255,255,255,.8)";for(let i=0;i<4;i++){const x=((t*8+i*w/3)%(w+300))-150,y=h*(.12+i*.07);c.beginPath();c.ellipse(x,y,90,24,0,0,7);c.ellipse(x+50,y-12,60,22,0,0,7);c.fill()}
      hill(c,w,h,h*.72,18,260,"#a8d98a",.5);hill(c,w,h,h*.8,14,180,"#86c76c",2);hill(c,w,h,h*.88,10,130,"#6bb457",4);
      for(let i=0;i<40;i++){const x=(i*97.3)%w,y=h*.86+((i*53)%40);c.fillStyle=["#fff","#ffd6e8","#fff3a8"][i%3];c.beginPath();c.arc(x,y,2.6,0,7);c.fill()}
      for(const b of this.bf){b.x+=b.v*dt;if(b.x>w+30)b.x=-30;const y=b.y+Math.sin(t*1.3+b.ph)*30,fl=Math.abs(Math.sin(t*12+b.ph));c.fillStyle=b.c;c.beginPath();c.ellipse(b.x-4*fl,y,6*fl+1,4,-.4,0,7);c.ellipse(b.x+4*fl,y,6*fl+1,4,.4,0,7);c.fill()}
      for(const p of this.p){p.y+=p.v*dt;p.x+=Math.sin(t*p.sw+p.ph)*20*dt+10*dt;p.r+=p.vr*dt;if(p.y>h+10){p.y=-10;p.x=rr(0,w)}petal(c,p.x%w,p.y,p.s,p.r,"#ffc2d8")}}},
  summer:{init(w,h){this.g=many(4,i=>({x:rr(0,w),y:rr(h*.1,h*.35),v:rr(25,45),ph:rr(0,6)}))},
    draw(c,t,dt,w,h){c.fillStyle=skyGrad(c,h,[[0,"#4fb3ff"],[.55,"#a9e0ff"],[.56,"#1ea0c9"],[1,"#0b6f9c"]]);c.fillRect(0,0,w,h);
      const sx=w*.78,sy=h*.18;const sg=c.createRadialGradient(sx,sy,10,sx,sy,160);sg.addColorStop(0,"rgba(255,250,210,1)");sg.addColorStop(.25,"rgba(255,240,170,.8)");sg.addColorStop(1,"rgba(255,240,170,0)");c.fillStyle=sg;c.fillRect(sx-160,sy-160,320,320);
      for(let i=0;i<14;i++){const y=h*.57+i*i*2.6+((t*12)%10),a=.25-i*.012;c.strokeStyle=`rgba(255,255,255,${Math.max(.03,a)})`;c.lineWidth=1.5;c.beginPath();for(let x=0;x<=w;x+=16)c.lineTo(x,y+Math.sin(x/60+t*1.4+i)*2.2);c.stroke()}
      for(let i=0;i<26;i++){const x=sx+Math.sin(i*7.1+t*.7)*60+(i-13)*6,y=h*.6+i*7;c.fillStyle=`rgba(255,250,220,${.5-i*.015})`;c.fillRect(x,y,20-i*.5,2)}
      for(const g of this.g){g.x+=g.v*dt;if(g.x>w+40)g.x=-40;const y=g.y+Math.sin(t+g.ph)*8,fl=Math.sin(t*6+g.ph)*5;c.strokeStyle="#33475a";c.lineWidth=2;c.beginPath();c.moveTo(g.x-10,y+fl);c.quadraticCurveTo(g.x-5,y-4,g.x,y);c.quadraticCurveTo(g.x+5,y-4,g.x+10,y+fl);c.stroke()}}},
  autumn:{init(w,h){this.l=many(Math.round(34*area(w,h)),()=>({x:rr(0,w),y:rr(-h,h),s:rr(6,11),v:rr(25,55),ph:rr(0,6),r:rr(0,6),vr:rr(-2,2),c:["#e8572a","#f29b30","#c93a1f","#f5c143","#a8431c"][Math.floor(rr(0,5))]}))},
    draw(c,t,dt,w,h){c.fillStyle=skyGrad(c,h,[[0,"#f7c98f"],[.5,"#f7e2c0"],[1,"#e9b98a"]]);c.fillRect(0,0,w,h);
      for(let i=0;i<9;i++){const x=(i+.5)*w/9,y=h*.72;c.fillStyle=["#c1522a","#d9862e","#b0401f"][i%3];c.beginPath();c.arc(x,y-50,48+(i%3)*10,0,7);c.fill();c.fillStyle="#6b3b1f";c.fillRect(x-5,y-10,10,60)}
      hill(c,w,h,h*.8,10,200,"#b9783c",1);hill(c,w,h,h*.88,8,150,"#8f5a2c",3);
      for(const p of this.l){p.y+=p.v*dt;p.x+=(Math.sin(t*.9+p.ph)*30+15)*dt;p.r+=p.vr*dt;if(p.y>h+12){p.y=-12;p.x=rr(-50,w)}leaf(c,(p.x%(w+40)+w+40)%(w+40)-20,p.y,p.s,p.r,p.c)}}},
  winter:{init(w,h){this.s=many(Math.round(120*area(w,h)),()=>({x:rr(0,w),y:rr(0,h),z:rr(.3,1),ph:rr(0,6)}))},
    draw(c,t,dt,w,h){c.fillStyle=skyGrad(c,h,[[0,"#0d1b3a"],[.6,"#25406e"],[1,"#5d7fae"]]);c.fillRect(0,0,w,h);
      c.fillStyle="#fffbe6";c.beginPath();c.arc(w*.18,h*.17,30,0,7);c.fill();c.fillStyle="#25406e";c.beginPath();c.arc(w*.18+12,h*.17-6,27,0,7);c.fill();
      hill(c,w,h,h*.74,22,300,"#cfe0f2",.3);
      for(let i=0;i<11;i++){const x=(i*137)%w,y=h*.78+(i%3)*12,s=34+(i%4)*10;c.fillStyle="#1c3a3a";for(let k=0;k<3;k++){c.beginPath();c.moveTo(x,y-s*(1.2-k*.3)-s*.4);c.lineTo(x-s*(.55-k*.08),y-s*(.4-k*.3)+s*.1);c.lineTo(x+s*(.55-k*.08),y-s*(.4-k*.3)+s*.1);c.fill()}c.fillStyle="#f4f9ff";c.beginPath();c.moveTo(x,y-s*1.6);c.lineTo(x-s*.18,y-s*1.25);c.lineTo(x+s*.18,y-s*1.25);c.fill()}
      hill(c,w,h,h*.86,12,200,"#eef5ff",2.2);
      for(let i=0;i<6;i++){const x=w*(.1+i*.16),y=h*.83;c.fillStyle=`rgba(255,214,120,${.55+.25*Math.sin(t*2+i)})`;c.fillRect(x,y,8,6)}
      for(const p of this.s){p.y+=(20+40*p.z)*dt;p.x+=Math.sin(t*.8+p.ph)*12*dt*p.z;if(p.y>h+4){p.y=-4;p.x=rr(0,w)}c.fillStyle=`rgba(255,255,255,${.45+.5*p.z})`;c.beginPath();c.arc(p.x,p.y,1+2.2*p.z,0,7);c.fill()}}},
  halloween:{init(w,h){this.b=many(7,()=>({x:rr(0,w),y:rr(h*.1,h*.5),v:rr(40,90),ph:rr(0,6),s:rr(.6,1.2)}));this.f=many(5,()=>({x:rr(0,w),v:rr(8,18),y:rr(h*.7,h*.9)}))},
    draw(c,t,dt,w,h){c.fillStyle=skyGrad(c,h,[[0,"#1a0b2e"],[.6,"#3b1650"],[1,"#5a2240"]]);c.fillRect(0,0,w,h);
      const mx=w*.75,my=h*.24;const mg=c.createRadialGradient(mx,my,40,mx,my,170);mg.addColorStop(0,"rgba(255,220,150,.35)");mg.addColorStop(1,"rgba(255,220,150,0)");c.fillStyle=mg;c.fillRect(mx-170,my-170,340,340);c.fillStyle="#ffe6a8";c.beginPath();c.arc(mx,my,56,0,7);c.fill();
      c.fillStyle="#0d0614";c.beginPath();c.moveTo(w*.06,h*.8);c.lineTo(w*.08,h*.45);c.lineTo(w*.1,h*.8);c.fill();c.lineWidth=4;c.strokeStyle="#0d0614";c.beginPath();c.moveTo(w*.08,h*.55);c.lineTo(w*.03,h*.48);c.moveTo(w*.08,h*.6);c.lineTo(w*.14,h*.5);c.stroke();
      hill(c,w,h,h*.82,14,170,"#160a20",1);
      for(let i=0;i<5;i++){const x=w*(.18+i*.16),y=h*.88;const gl=.6+.4*Math.sin(t*3+i*1.7);c.fillStyle="#ff8a1c";c.beginPath();c.ellipse(x,y,22,17,0,0,7);c.fill();c.fillStyle=`rgba(255,230,90,${gl})`;c.beginPath();c.moveTo(x-10,y-4);c.lineTo(x-5,y-10);c.lineTo(x,y-4);c.moveTo(x+10,y-4);c.lineTo(x+5,y-10);c.lineTo(x,y-4);c.fill();c.fillRect(x-9,y+3,18,4);c.fillStyle="#3c6b2a";c.fillRect(x-2,y-22,4,7)}
      for(const f of this.f){f.x+=f.v*dt;if(f.x>w+200)f.x=-200;const g=c.createRadialGradient(f.x,f.y,10,f.x,f.y,180);g.addColorStop(0,"rgba(200,180,230,.12)");g.addColorStop(1,"rgba(200,180,230,0)");c.fillStyle=g;c.fillRect(f.x-180,f.y-180,360,360)}
      for(const b of this.b){b.x+=b.v*dt;if(b.x>w+40){b.x=-40;b.y=rr(h*.1,h*.5)}const y=b.y+Math.sin(t*2+b.ph)*14,fl=Math.sin(t*14+b.ph),s=b.s*12;c.fillStyle="#0a0410";c.beginPath();c.moveTo(b.x,y);c.quadraticCurveTo(b.x-s,y-s*fl,b.x-s*1.8,y+s*.2*fl);c.quadraticCurveTo(b.x-s,y+s*.3,b.x,y+s*.25);c.quadraticCurveTo(b.x+s,y+s*.3,b.x+s*1.8,y+s*.2*fl);c.quadraticCurveTo(b.x+s,y-s*fl,b.x,y);c.fill()}}},
  ocean:{init(){},draw(c,t,dt,w,h){c.fillStyle=skyGrad(c,h,[[0,"#ffcf9e"],[.38,"#ffe6c4"],[.4,"#2f86b8"],[1,"#0b3a5c"]]);c.fillRect(0,0,w,h);
      c.fillStyle="rgba(255,240,200,.9)";c.beginPath();c.arc(w*.5,h*.38,40,Math.PI,0);c.fill();
      for(let L=0;L<6;L++){const y=h*(.42+L*.1),amp=6+L*4,sp=.5+L*.25,col=`rgba(${20+L*6},${110-L*10},${160-L*12},.85)`;c.fillStyle=col;c.beginPath();c.moveTo(0,h);for(let x=0;x<=w+20;x+=14)c.lineTo(x,y+Math.sin(x/(90+L*20)+t*sp+L)*amp);c.lineTo(w,h);c.fill();
        c.strokeStyle=`rgba(255,255,255,${.12+L*.04})`;c.lineWidth=1.6;c.beginPath();for(let x=0;x<=w+20;x+=14)c.lineTo(x,y+Math.sin(x/(90+L*20)+t*sp+L)*amp);c.stroke()}
      const bx=((t*14)%(w+120))-60,by=h*.47+Math.sin(t*1.2)*3;c.fillStyle="#fff";c.beginPath();c.moveTo(bx,by-30);c.lineTo(bx,by);c.lineTo(bx+22,by);c.fill();c.fillStyle="#7a4b2a";c.beginPath();c.moveTo(bx-16,by);c.lineTo(bx+26,by);c.lineTo(bx+18,by+7);c.lineTo(bx-10,by+7);c.fill()}},
  cave:{init(w,h){this.ff=many(Math.round(26*area(w,h)),()=>({x:rr(0,w),y:rr(h*.2,h*.9),ph:rr(0,6),v:rr(.2,.6)}));this.dr=many(4,()=>({x:rr(.1,.9),y:0,t:rr(0,3)}));this.rp=[]},
    draw(c,t,dt,w,h){c.fillStyle=skyGrad(c,h,[[0,"#0b0d14"],[.6,"#141a26"],[1,"#0d1018"]]);c.fillRect(0,0,w,h);
      c.fillStyle="#05070b";c.beginPath();c.moveTo(0,0);for(let x=0;x<=w;x+=w/18){const d=40+((x*13)%70);c.lineTo(x,d*.4);c.lineTo(x+w/36,d)}c.lineTo(w,0);c.fill();
      c.beginPath();c.moveTo(0,h);for(let x=0;x<=w;x+=w/14){c.lineTo(x,h-30-((x*7)%50));}c.lineTo(w,h);c.fill();
      const cr=[[.12,.82,"#7af0ff"],[.3,.88,"#c38bff"],[.7,.84,"#7af0ff"],[.86,.9,"#ff8bd8"],[.52,.9,"#9effa8"]];
      for(const [fx,fy,col] of cr){const x=w*fx,y=h*fy,gl=.5+.5*Math.sin(t*1.5+fx*9);const g=c.createRadialGradient(x,y-20,4,x,y-20,90);g.addColorStop(0,col+"55");g.addColorStop(1,col+"00");c.fillStyle=g;c.fillRect(x-90,y-110,180,180);
        c.globalAlpha=.65+.35*gl;c.fillStyle=col;for(let k=-1;k<=1;k++){c.beginPath();c.moveTo(x+k*12,y);c.lineTo(x+k*12-6,y-20-(k===0?20:0));c.lineTo(x+k*12,y-36-(k===0?18:0));c.lineTo(x+k*12+6,y-20-(k===0?20:0));c.fill()}c.globalAlpha=1}
      for(const d of this.dr){d.t+=dt;const x=w*d.x;if(d.t>3){d.t=0;this.rp.push({x,y:h*.93,r:0})}const y=40+Math.max(0,d.t-1.5)*d.t*h*.3;if(d.t>1.5&&y<h*.93){c.fillStyle="#9fd8ff";c.beginPath();c.ellipse(x,y,2,4,0,0,7);c.fill()}}
      this.rp=this.rp.filter(r=>(r.r+=30*dt)<40);for(const r of this.rp){c.strokeStyle=`rgba(160,220,255,${1-r.r/40})`;c.lineWidth=1;c.beginPath();c.ellipse(r.x,r.y,r.r,r.r*.25,0,0,7);c.stroke()}
      for(const f of this.ff){const x=f.x+Math.sin(t*f.v+f.ph)*30,y=f.y+Math.cos(t*f.v*1.3+f.ph)*20,a=.4+.6*Math.abs(Math.sin(t*2+f.ph));c.fillStyle=`rgba(220,255,150,${a})`;c.beginPath();c.arc(x,y,1.8,0,7);c.fill();c.fillStyle=`rgba(220,255,150,${a*.2})`;c.beginPath();c.arc(x,y,6,0,7);c.fill()}}},
  casino:{init(w,h){this.it=many(Math.round(14*area(w,h)),()=>({x:rr(0,w),y:rr(0,h),v:rr(8,20),r:rr(0,6),vr:rr(-.4,.4),k:Math.random()<.5?"chip":"card",c:["#d63b3b","#2c6fd6","#1f9e5a","#e9b32a","#222"][Math.floor(rr(0,5))]}))},
    draw(c,t,dt,w,h){c.fillStyle=skyGrad(c,h,[[0,"#1a0508"],[.5,"#3a0c14"],[1,"#140306"]]);c.fillRect(0,0,w,h);
      c.globalAlpha=.08;c.strokeStyle="#ffd77a";c.lineWidth=1;for(let x=-h;x<w;x+=36){c.beginPath();c.moveTo(x,0);c.lineTo(x+h,h);c.stroke();c.beginPath();c.moveTo(x+h,0);c.lineTo(x,h);c.stroke()}c.globalAlpha=1;
      for(let i=0;i<2;i++){const a=Math.sin(t*.35+i*2.2)*.5,x=w*(i?.8:.2);const g=c.createLinearGradient(x,0,x+Math.sin(a)*h,h);g.addColorStop(0,"rgba(255,230,160,.22)");g.addColorStop(1,"rgba(255,230,160,0)");c.fillStyle=g;c.beginPath();c.moveTo(x-10,0);c.lineTo(x+10,0);c.lineTo(x+Math.sin(a)*h+180,h);c.lineTo(x+Math.sin(a)*h-180,h);c.fill()}
      const nx=w/2,ny=h*.1,fl=Math.random()<.02?.4:1;c.font=`900 ${Math.max(26,w*.04)}px "Black Han Sans",sans-serif`;c.textAlign="center";c.shadowColor="#ff3d6e";c.shadowBlur=18*fl;c.fillStyle=`rgba(255,120,160,${.9*fl})`;c.fillText("ROYAL LOUNGE",nx,ny+20);c.shadowBlur=0;
      for(const p of this.it){p.y+=p.v*dt;p.r+=p.vr*dt;if(p.y>h+40){p.y=-40;p.x=rr(0,w)}c.save();c.translate(p.x,p.y);c.rotate(p.r);
        if(p.k==="chip"){c.fillStyle=p.c;c.beginPath();c.arc(0,0,14,0,7);c.fill();c.strokeStyle="#fff";c.setLineDash([4,4]);c.lineWidth=3;c.beginPath();c.arc(0,0,11,0,7);c.stroke();c.setLineDash([])}
        else{c.fillStyle="#fbf7ee";c.fillRect(-11,-16,22,32);c.fillStyle=p.c==="#222"||p.c==="#2c6fd6"?"#222":"#c62828";c.font="bold 12px serif";c.fillText(["♠","♥","♦","♣"][Math.floor(p.x)%4],0,4)}c.restore()}
      for(let i=0;i<20;i++){const x=(i*173+t*20)%w,y=(i*97)%h,a=Math.max(0,Math.sin(t*3+i));c.fillStyle=`rgba(255,215,120,${a*.8})`;c.fillRect(x,y,2,2)}}},
  deep:{init(w,h){this.fish=many(Math.round(9*area(w,h)),()=>({x:rr(0,w),y:rr(h*.3,h*.8),v:rr(20,50)*(Math.random()<.5?-1:1),s:rr(.6,1.3),c:["#ffb547","#ff7a5c","#7fd6ff","#ffe36e"][Math.floor(rr(0,4))],ph:rr(0,6)}));this.bub=many(Math.round(30*area(w,h)),()=>({x:rr(0,w),y:rr(0,h),r:rr(1.5,5),v:rr(20,50),ph:rr(0,6)}));this.dust=many(60,()=>({x:rr(0,w),y:rr(0,h),r:rr(.5,1.4)}))},
    draw(c,t,dt,w,h){c.fillStyle=skyGrad(c,h,[[0,"#5fd0ee"],[.25,"#1b8fbf"],[.7,"#0b4f7a"],[1,"#062d4a"]]);c.fillRect(0,0,w,h);
      c.strokeStyle="rgba(255,255,255,.35)";c.lineWidth=2;for(let k=0;k<3;k++){c.beginPath();for(let x=0;x<=w;x+=12)c.lineTo(x,8+k*7+Math.sin(x/40+t*2+k)*3);c.stroke()}
      c.save();c.globalCompositeOperation="lighter";for(let i=0;i<7;i++){const x0=w*(.05+i*.15)+Math.sin(t*.4+i)*40,a=.06+.04*Math.sin(t*.9+i*1.3);const g=c.createLinearGradient(0,0,0,h*.9);g.addColorStop(0,`rgba(255,255,220,${a*2})`);g.addColorStop(1,"rgba(255,255,220,0)");c.fillStyle=g;c.beginPath();c.moveTo(x0,0);c.lineTo(x0+40,0);c.lineTo(x0+40+h*.35,h*.9);c.lineTo(x0-20+h*.35,h*.9);c.fill()}c.restore();
      for(const d of this.dust){c.fillStyle="rgba(255,255,255,.25)";c.fillRect((d.x+t*3)%w,(d.y+Math.sin(t+d.x)*4)%h,d.r,d.r)}
      c.fillStyle="#d9c08a";c.beginPath();c.moveTo(0,h);for(let x=0;x<=w+20;x+=20)c.lineTo(x,h*.9+Math.sin(x/120)*10);c.lineTo(w,h);c.fill();
      for(let i=0;i<14;i++){const x=(i*91.7)%w,base=h*.92,len=60+(i%4)*30;c.strokeStyle=i%2?"#2e8b57":"#3fa66a";c.lineWidth=5;c.beginPath();c.moveTo(x,base);for(let k=1;k<=8;k++)c.lineTo(x+Math.sin(t*1.2+k*.6+i)*k*1.6,base-len*k/8);c.stroke()}
      for(let i=0;i<5;i++){const x=(i*233)%w+30,y=h*.93;c.fillStyle=["#ff7a9c","#ffb35c","#c68bff"][i%3];for(let k=0;k<5;k++){c.beginPath();c.arc(x+k*6-12,y-6-Math.abs(k-2)*6,6,0,7);c.fill()}}
      for(const f of this.fish){f.x+=f.v*dt;if(f.x>w+60)f.x=-60;if(f.x<-60)f.x=w+60;const y=f.y+Math.sin(t*1.5+f.ph)*10,d=f.v>0?1:-1,s=f.s*14,wg=Math.sin(t*10+f.ph)*.3;c.save();c.translate(f.x,y);c.scale(d,1);c.fillStyle=f.c;c.beginPath();c.ellipse(0,0,s,s*.55,0,0,7);c.fill();c.beginPath();c.moveTo(-s*.8,0);c.lineTo(-s*1.5,-s*.5+wg*s);c.lineTo(-s*1.5,s*.5+wg*s);c.fill();c.fillStyle="#fff";c.beginPath();c.arc(s*.5,-s*.12,s*.16,0,7);c.fill();c.fillStyle="#123";c.beginPath();c.arc(s*.55,-s*.12,s*.08,0,7);c.fill();c.restore()}
      for(const b of this.bub){b.y-=b.v*dt;if(b.y<10){b.y=h;b.x=rr(0,w)}c.strokeStyle="rgba(255,255,255,.55)";c.lineWidth=1;c.beginPath();c.arc(b.x+Math.sin(t*2+b.ph)*4,b.y,b.r,0,7);c.stroke()}}},
  sakura:{init(w,h){this.p=many(Math.round(70*area(w,h)),()=>this.np(w,h,true));this.gust=0;this.nextG=4;this.ground=many(Math.round(60*area(w,h)),()=>({x:rr(0,w),y:rr(h*.9,h),r:rr(0,6),s:rr(3,5)}))},
    np(w,h,scatter){const tx=w*.22,ty=h*.32;return{x:scatter?rr(0,w):tx+rr(-w*.18,w*.2),y:scatter?rr(0,h):ty+rr(-h*.15,h*.12),s:rr(3,6.5),vx:rr(10,30),vy:rr(20,40),r:rr(0,6),vr:rr(-2,2),ph:rr(0,6)}},
    draw(c,t,dt,w,h){c.fillStyle=skyGrad(c,h,[[0,"#cfe8ff"],[.65,"#f6e9f2"],[1,"#f3d9e4"]]);c.fillRect(0,0,w,h);
      hill(c,w,h,h*.86,8,240,"#cfe5b8",1);c.fillStyle="#f7c9d9";for(const g of this.ground)petal(c,g.x,g.y,g.s,g.r,"#f8b8cf");
      // the tree: trunk and branches, then blossom clusters that sway with the wind
      this.nextG-=dt;if(this.nextG<=0){this.gust=1;this.nextG=rr(5,9)}this.gust=Math.max(0,this.gust-dt*.35);
      const sway=Math.sin(t*.8)*.02+this.gust*.05,tx=w*.2,base=h*.95;c.fillStyle="#5b3a2c";c.beginPath();c.moveTo(tx-26,base);c.quadraticCurveTo(tx-10,h*.6,tx-4,h*.45);c.lineTo(tx+14,h*.45);c.quadraticCurveTo(tx+10,h*.65,tx+30,base);c.fill();
      c.strokeStyle="#5b3a2c";c.lineCap="round";const br=[[tx,h*.48,tx-w*.14,h*.3,10],[tx+6,h*.47,tx+w*.18,h*.28,9],[tx+4,h*.5,tx+w*.1,h*.42,6],[tx,h*.47,tx-w*.04,h*.2,8]];
      for(const [x1,y1,x2,y2,lw] of br){c.lineWidth=lw;c.beginPath();c.moveTo(x1,y1);c.quadraticCurveTo((x1+x2)/2,y1-30,x2+Math.sin(t)*3,y2);c.stroke()}
      const cl=[[-.16,.27,70],[-.06,.18,80],[.06,.17,85],[.18,.25,75],[.1,.36,60],[-.12,.38,55],[0,.29,70],[.24,.34,50]];
      for(const [dx,dy,r] of cl){const x=tx+w*dx+Math.sin(t*.9+dx*9)*6*(1+this.gust*3),y=h*dy;for(let k=0;k<3;k++){c.fillStyle=["#ffc9dc","#ffb3cd","#ffe0ea"][k];c.beginPath();c.arc(x+(k-1)*r*.35,y+(k%2)*r*.2,r*(.85-k*.12),0,7);c.fill()}}
      // petals: more come loose in a gust and stream across
      const emit=(this.gust>.2?40:4)*dt*area(w,h);for(let i=0;i<emit;i++)if(this.p.length<220)this.p.push(this.np(w,h,false));
      this.p=this.p.filter(p=>p.x<w+20&&p.y<h+20);
      for(const p of this.p){p.x+=(p.vx+this.gust*140+Math.sin(t*1.7+p.ph)*20)*dt;p.y+=(p.vy+Math.cos(t*1.3+p.ph)*10)*dt;p.r+=p.vr*dt*(1+this.gust*2);petal(c,p.x,p.y,p.s,p.r,"#ffb8d0")}
      if(this.p.length<40)for(let i=0;i<5;i++)this.p.push(this.np(w,h,false));}},
  resort:{init(w,h){const u=Math.max(.7,Math.min(1.5,h/760));this.u=u;
      this.sw=[{x:.34,y:.63,k:"ring",c:"#ff6b6b",ph:0},{x:.47,y:.67,k:"swim",ph:1.3},{x:.62,y:.64,k:"ring",c:"#ffd23f",ph:2.2},{x:.73,y:.69,k:"swim",ph:3.1},{x:.85,y:.65,k:"wave",ph:4}];
      this.plane={x:-200,t:0};this.jumpers=[];this.pg={x:w*.68,y:h*.2}},
    // a small person: head, hair, body, arms and legs in a pose
    man(c,x,y,s,o){const sk=o.skin||"#f2c9a0",L=(x1,y1,x2,y2,col,lw)=>{c.strokeStyle=col;c.lineWidth=lw;c.lineCap="round";c.beginPath();c.moveTo(x+x1*s,y+y1*s);c.lineTo(x+x2*s,y+y2*s);c.stroke()};
      const a=o.arm||0,g=o.leg||0;
      if(o.pose==="free"){   // belly to earth: arms and legs spread
        L(-2,0,-9,-7+a*3,sk,2.4*s);L(2,0,9,-7-a*3,sk,2.4*s);L(-2,6,-7,14+g*2,o.pants,2.8*s);L(2,6,7,14-g*2,o.pants,2.8*s);
        c.fillStyle=o.shirt;c.beginPath();c.ellipse(x,y+3*s,4.2*s,5.5*s,0,0,7);c.fill();c.fillStyle="#333";c.fillRect(x-2.5*s,y+.5*s,5*s,5*s);
      }else if(o.pose==="hang"){   // under a canopy, hands on the risers, legs dangling
        L(-2,0,-5,-9,sk,2.2*s);L(2,0,5,-9,sk,2.2*s);L(-1.5,7,-3+g,15,o.pants,2.8*s);L(1.5,7,3+g,15,o.pants,2.8*s);
        c.fillStyle=o.shirt;c.beginPath();c.ellipse(x,y+3.5*s,3.8*s,5*s,0,0,7);c.fill();
      }else if(o.pose==="stand"){
        L(-2.5,1,-7,5-a*6,sk,2.2*s);L(2.5,1,7,5+a*6-(o.up?12:0),sk,2.2*s);if(!o.wet){L(-1.5,8,-2.5,17,sk,2.6*s);L(1.5,8,2.5,17,sk,2.6*s)}
        c.fillStyle=o.shirt;c.beginPath();if(o.wet)c.ellipse(x,y+3*s,3.8*s,4*s,0,Math.PI,0);else c.ellipse(x,y+4*s,3.8*s,5*s,0,0,7);c.fill();if(!o.wet){c.fillStyle=o.pants;c.fillRect(x-3.6*s,y+6.5*s,7.2*s,4*s)}
      }
      c.fillStyle=sk;c.beginPath();c.arc(x,y-5*s,3.6*s,0,7);c.fill();c.fillStyle=o.hair||"#3a2a1c";c.beginPath();c.arc(x,y-6*s,3.7*s,Math.PI,0);c.fill();
      if(o.long){c.fillRect(x-3.7*s,y-6*s,1.6*s,6*s);c.fillRect(x+2.1*s,y-6*s,1.6*s,6*s)}},
    draw(c,t,dt,w,h){const u=this.u,M=this.man;
      if(this.BG)this.bg(c,t,w,h);else{c.fillStyle=skyGrad(c,h,[[0,"#41b8ff"],[.45,"#bfeaff"],[.46,"#38d6d0"],[.62,"#1fb5c4"],[.7,"#7de6d9"],[.74,"#f7e7c1"],[1,"#f2d9a3"]]);c.fillRect(0,0,w,h);
      c.fillStyle="rgba(255,255,255,.85)";for(let i=0;i<3;i++){const x=((t*6+i*w/2.5)%(w+260))-130,y=h*(.1+i*.08);c.beginPath();c.ellipse(x,y,80,20,0,0,7);c.ellipse(x+40,y-10,50,18,0,0,7);c.fill()}}
      // far island and a sailboat on the horizon
      c.fillStyle="#3f9d7a";c.beginPath();c.ellipse(w*.16,h*.46,w*.09,h*.035,0,Math.PI,0);c.fill();
      const sbx=w*.8+Math.sin(t*.05)*w*.05;c.fillStyle="#fff";c.beginPath();c.moveTo(sbx,h*.455);c.lineTo(sbx,h*.42);c.lineTo(sbx+14*u,h*.455);c.fill();c.fillStyle="#b5533c";c.fillRect(sbx-8*u,h*.455,24*u,3*u);
      // the jump plane: every lap three skydivers leave it one after another, fall spread out, then open their canopies
      const P=this.plane;P.x+=90*u*dt;if(P.x>w+220){P.x=-220;P.t=0}const py=h*.11;
      const cols=[["#ff5a5a","#fff"],["#ffd23f","#2f6fd6"],["#7be08f","#ff7ad9"]];
      if(P.x>w*.22+P.t*70*u&&P.t<3){const k=cols[P.t];this.jumpers.push({x:P.x-10*u,y:py+8*u,vy:20,open:0,c:k[0],c2:k[1],ph:P.t*2,suit:["#e23b3b","#2f6fd6","#7a3fd6"][P.t]});P.t++}
      c.save();c.translate(P.x,py);c.scale(u,u);c.fillStyle="#fff";c.beginPath();c.ellipse(0,0,34,8,0,0,7);c.fill();c.fillStyle="#e24a4a";c.beginPath();c.moveTo(-34,0);c.lineTo(-44,-14);c.lineTo(-30,-4);c.fill();c.fillRect(-8,-3,16,3);c.fillStyle="#e24a4a";c.fillRect(-14,-9,30,4);c.fillStyle="#9cd0ff";c.fillRect(14,-5,10,4);c.fillStyle="#222";c.fillRect(-6,6,5,7);
      c.strokeStyle="rgba(80,80,80,.5)";c.lineWidth=2;c.beginPath();c.ellipse(36,0,2,10*Math.abs(Math.sin(t*40)),0,0,7);c.stroke();c.restore();
      this.jumpers=this.jumpers.filter(j=>j.y<h*.6);
      for(const j of this.jumpers){const s=1.5*u;j.open=Math.min(1,j.open+(j.y>py+h*.13?dt*1.2:0));j.vy=j.open>0?Math.max(22*u,j.vy-dt*160*u):Math.min(150*u,j.vy+dt*110*u);j.y+=j.vy*dt;j.x+=(j.open?10+Math.sin(t+j.ph)*14:38)*u*dt;
        if(j.open>0){const o=j.open,cw=30*s*o,cy=j.y-34*s*o;   // a ram-air canopy with cells
          c.strokeStyle="rgba(40,40,40,.45)";c.lineWidth=.8;for(const k of [-1,-.5,0,.5,1]){c.beginPath();c.moveTo(j.x+k*cw*.9,cy+3*s);c.lineTo(j.x+(k<0?-2:2)*s,j.y-9*s);c.stroke()}
          c.fillStyle=j.c;c.beginPath();c.moveTo(j.x-cw,cy+4*s);c.quadraticCurveTo(j.x,cy-10*s*o,j.x+cw,cy+4*s);c.quadraticCurveTo(j.x,cy-2*s,j.x-cw,cy+4*s);c.fill();
          c.fillStyle=j.c2;for(const k of [-.6,-.2,.2,.6]){c.beginPath();c.ellipse(j.x+k*cw,cy-1.5*s*o,cw*.09,3.2*s*o,k*.3,0,7);c.fill()}
          M(c,j.x,j.y,s,{pose:"hang",shirt:j.suit,pants:"#2b3442",leg:Math.sin(t*2+j.ph)*1.5});
        }else{c.save();c.translate(j.x,j.y);c.rotate(Math.sin(t*3+j.ph)*.25);M(c,0,0,s,{pose:"free",shirt:j.suit,pants:"#2b3442",arm:Math.sin(t*6+j.ph)*.4,leg:Math.sin(t*5+j.ph)});c.restore()}}
      // a paraglider circling slowly, the pilot sitting in the harness
      const G=this.pg,gx=G.x+Math.sin(t*.12)*w*.2,gy=G.y+Math.sin(t*.25)*22,tilt=Math.cos(t*.12)*.18,gs=1.5*u;c.save();c.translate(gx,gy);c.rotate(tilt);
      c.strokeStyle="rgba(40,40,40,.4)";c.lineWidth=.8;for(const k of [-1,-.5,0,.5,1]){c.beginPath();c.moveTo(k*40*gs,0);c.lineTo(k*3*gs,34*gs);c.stroke()}
      c.fillStyle="#ff8a2c";c.beginPath();c.moveTo(-44*gs,2*gs);c.quadraticCurveTo(0,-20*gs,44*gs,2*gs);c.quadraticCurveTo(0,-8*gs,-44*gs,2*gs);c.fill();c.fillStyle="#2f6fd6";for(const k of [-.66,-.33,0,.33,.66]){c.beginPath();c.ellipse(k*40*gs,-6*gs+Math.abs(k)*6*gs,2.6*gs,4.5*gs,k*.5,0,7);c.fill()}
      this.man(c,0,42*gs,gs,{pose:"hang",shirt:"#1f9e7a",pants:"#333",leg:3});c.restore();
      // lagoon shine and the shoreline
      for(let i=0;i<10;i++){const y=h*(.48+i*.025);c.strokeStyle=`rgba(255,255,255,${.25-i*.02})`;c.lineWidth=1.2;c.beginPath();for(let x=0;x<=w;x+=18)c.lineTo(x,y+Math.sin(x/50+t*1.2+i)*1.6);c.stroke()}
      // people in the water: tube riders waving, swimmers doing the crawl, one just splashing about
      for(const s of this.sw){const x=w*s.x+Math.sin(t*.3+s.ph)*18*u,y=h*s.y+Math.sin(t*1.5+s.ph)*2.5*u,z=1.7*u;
        c.strokeStyle="rgba(255,255,255,.7)";c.lineWidth=1.2;c.beginPath();c.ellipse(x,y+7*z,15*z,3.2*z,0,0,7);c.stroke();
        if(s.k==="ring"){c.fillStyle=s.c;c.beginPath();c.ellipse(x,y+5*z,12*z,5*z,0,0,7);c.fill();c.fillStyle="#fff";for(const a of [-.9,0,.9]){c.beginPath();c.ellipse(x+Math.sin(a)*9*z,y+5*z-Math.cos(a)*1*z,2*z,4.4*z,a,0,7);c.fill()}
          M(c,x,y+2*z,z,{pose:"stand",wet:1,shirt:"#ffb3c7",pants:s.c,arm:.2+Math.sin(t*5+s.ph)*.5,up:1,long:s.ph>1,hair:s.ph>1?"#6b3b1f":"#2a1c12"});c.fillStyle=s.c;c.beginPath();c.ellipse(x,y+8*z,12.5*z,4*z,0,0,Math.PI);c.fill()}
        else if(s.k==="swim"){const st=Math.sin(t*4+s.ph);c.strokeStyle="#f2c9a0";c.lineWidth=2.4*z;c.lineCap="round";c.beginPath();c.moveTo(x+2*z,y+4*z);c.quadraticCurveTo(x+9*z,y-8*z*Math.max(0,st),x+15*z,y+4*z);c.stroke();
          c.fillStyle="#f2c9a0";c.beginPath();c.arc(x,y+1*z,3.6*z,0,7);c.fill();c.fillStyle="#2a1c12";c.beginPath();c.arc(x,y,3.7*z,Math.PI,0);c.fill();c.fillStyle="#38b6d6";c.fillRect(x-3*z,y-.5*z,6*z,1.6*z);
          c.fillStyle="rgba(255,255,255,.85)";for(let k=0;k<3;k++){c.beginPath();c.arc(x-9*z-k*4*z,y+5*z-Math.abs(Math.sin(t*8+k))*3*z,1.3*z,0,7);c.fill()}}
        else{M(c,x,y+3*z,z,{pose:"stand",wet:1,shirt:"#7bd3ff",pants:"#1f6fd6",arm:Math.sin(t*6)*.8,up:1});c.fillStyle="rgba(255,255,255,.85)";for(let k=0;k<5;k++){const a=k*1.3+t*5;c.beginPath();c.arc(x+Math.cos(a)*11*z,y+6*z-Math.abs(Math.sin(a*1.7))*7*z,1.4*z,0,7);c.fill()}}}
      c.strokeStyle="rgba(255,255,255,.85)";c.lineWidth=3;c.beginPath();for(let x=0;x<=w;x+=12)c.lineTo(x,h*.735+Math.sin(x/40+t*1.6)*3);c.stroke();
      // on the sand: two kids tossing a beach ball, a sandcastle, someone resting under a parasol
      const k1=w*.5,k2=w*.6,ky=h*.83,ks=2*u,ph=(t*.55)%2,f=ph<1?ph:2-ph,bx=k1+(k2-k1)*f,by=ky-14*ks-Math.sin(f*Math.PI)*46*u;
      M(c,k1,ky,ks,{pose:"stand",shirt:"#ffd23f",pants:"#e2573f",up:f<.25,arm:.3,hair:"#3a2a1c"});M(c,k2,ky,ks,{pose:"stand",shirt:"#7be08f",pants:"#2f6fd6",up:f>.75,arm:-.3,long:1,hair:"#6b3b1f"});
      c.fillStyle="#fff";c.beginPath();c.arc(bx,by,7*u,0,7);c.fill();for(const [a,col] of [[0,"#ff4d4d"],[2.1,"#3c8cff"],[4.2,"#ffd23f"]]){c.fillStyle=col;c.beginPath();c.moveTo(bx,by);c.arc(bx,by,7*u,a+t*3,a+t*3+1);c.fill()}
      const cx=w*.72,cy=h*.9;c.fillStyle="#e6c88a";c.fillRect(cx-22*u,cy-16*u,44*u,16*u);c.fillRect(cx-9*u,cy-30*u,18*u,14*u);for(const k of [-22,-10,2,14])c.fillRect(cx+k*u,cy-21*u,7*u,6*u);c.fillStyle="#e23b3b";c.beginPath();c.moveTo(cx,cy-30*u);c.lineTo(cx,cy-44*u);c.lineTo(cx+10*u,cy-39*u);c.lineTo(cx,cy-35*u);c.fill();c.fillStyle="#8a6a3a";c.fillRect(cx-3*u,cy-8*u,6*u,8*u);
      const px=w*.3,pyy=h*.9;c.fillStyle="#3aa0e8";c.fillRect(px-46*u,pyy-4*u,92*u,10*u);c.fillStyle="#fff";for(const k of [-30,-10,10,30])c.fillRect(px+k*u,pyy-4*u,8*u,10*u);
      c.save();c.translate(px-8*u,pyy-6*u);c.rotate(-Math.PI/2);M(c,0,0,2*u,{pose:"stand",shirt:"#ff8fb0",pants:"#7a3fd6",arm:.1,long:1,hair:"#2a1c12"});c.restore();
      c.strokeStyle="#8a5a3c";c.lineWidth=4*u;c.beginPath();c.moveTo(px+30*u,pyy+4*u);c.lineTo(px+22*u,pyy-76*u);c.stroke();c.fillStyle="#e85d75";c.beginPath();c.moveTo(px-34*u,pyy-64*u);c.quadraticCurveTo(px+22*u,pyy-118*u,px+78*u,pyy-64*u);c.fill();c.fillStyle="#fff";for(const k of [-18,22,62]){c.beginPath();c.moveTo(px+k*u-10*u,pyy-64*u);c.quadraticCurveTo(px+22*u,pyy-112*u,px+k*u+10*u,pyy-64*u);c.quadraticCurveTo(px+22*u,pyy-100*u,px+k*u-10*u,pyy-64*u);c.fill()}
      const palm=(x,y,s,lean)=>{c.strokeStyle="#7a5232";c.lineWidth=7*s;c.lineCap="round";c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+lean*40*s,y-90*s,x+lean*70*s,y-170*s);c.stroke();const tx=x+lean*70*s,ty=y-170*s;
        for(let k=0;k<7;k++){const a=-Math.PI/2+(k-3)*.5+Math.sin(t*1.1+k)*.06;c.strokeStyle=k%2?"#2f9e4a":"#3dbb5a";c.lineWidth=6*s;c.beginPath();c.moveTo(tx,ty);c.quadraticCurveTo(tx+Math.cos(a)*50*s,ty+Math.sin(a)*50*s-20*s,tx+Math.cos(a)*95*s,ty+Math.sin(a)*60*s+35*s);c.stroke()}
        c.fillStyle="#6b4a2a";c.beginPath();c.arc(tx+4,ty+6,5*s,0,7);c.arc(tx-5,ty+8,5*s,0,7);c.fill()};
      palm(w*.06,h*.98,1.1*u,.6);palm(w*.93,h*.99,u,-.7);palm(w*.86,h*.96,.75*u,-.3)}}};
/* ---------- detailed scenes (second pass) ----------
   Everything that never moves is painted once into an off-screen layer when the scene starts (or the window
   changes size); each frame then draws that layer and only the moving things on top. */
function stLayer(w,h,fn){const d=ST.dpr||1,cv=document.createElement("canvas");cv.width=Math.max(1,Math.round(w*d));cv.height=Math.max(1,Math.round(h*d));const x=cv.getContext("2d");x.setTransform(d,0,0,d,0,0);try{fn(x)}catch(e){}return cv}
function stRand(seed){let s=seed>>>0;return(a,b)=>{s=(s*1664525+1013904223)>>>0;const v=s/4294967296;return a===undefined?v:a+v*(b-a)}}
const uOf=h=>Math.max(.55,Math.min(1.5,h/760));
function rrect(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function stBranch(c,R,x,y,a,len,wd,dep,tips,bend){
  const x2=x+Math.cos(a)*len,y2=y+Math.sin(a)*len,mx=(x+x2)/2+Math.cos(a+1.57)*len*bend,my=(y+y2)/2+Math.sin(a+1.57)*len*bend;
  c.lineWidth=wd;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(mx,my,x2,y2);c.stroke();
  if(dep<=0||len<5){tips.push([x2,y2,dep]);return}
  if(dep<=2)tips.push([mx,my,dep]);
  const n=dep>3?2:2+(R()<.5?1:0);for(let i=0;i<n;i++)stBranch(c,R,x2,y2,a+R(-.7,.7)+(i-(n-1)/2)*.4,len*R(.62,.8),Math.max(1,wd*.66),dep-1,tips,R(-.25,.25));
}
const MLF=[[0,-1],[.13,-.6],[.36,-.74],[.3,-.4],[.66,-.52],[.52,-.2],[.96,-.1],[.62,.1],[.74,.34],[.4,.28],[.3,.56],[.08,.36]];
function mleaf(c,x,y,s,rot,col,flip){
  c.save();c.translate(x,y);c.rotate(rot);c.scale(s*(flip===undefined?1:flip)||.001,s);c.fillStyle=col;c.beginPath();c.moveTo(0,-1);for(const p of MLF)c.lineTo(p[0],p[1]);
  c.lineTo(.04,.4);c.lineTo(.04,.95);c.lineTo(-.04,.95);c.lineTo(-.04,.4);for(let i=MLF.length-1;i>=0;i--)c.lineTo(-MLF[i][0],MLF[i][1]);c.closePath();c.fill();
  if(s>5){c.strokeStyle="rgba(90,30,0,.38)";c.lineWidth=.06;c.beginPath();c.moveTo(0,.4);c.lineTo(0,-.8);c.moveTo(0,.3);c.lineTo(.7,-.12);c.moveTo(0,.3);c.lineTo(-.7,-.12);c.moveTo(0,.1);c.lineTo(.45,-.45);c.moveTo(0,.1);c.lineTo(-.45,-.45);c.stroke()}
  c.restore();
}
function gleaf(c,x,y,s,rot,col,flip){
  c.save();c.translate(x,y);c.rotate(rot);c.scale(s*(flip===undefined?1:flip)||.001,s);c.fillStyle=col;c.beginPath();c.moveTo(0,.9);c.quadraticCurveTo(-.95,.1,-.8,-.5);c.quadraticCurveTo(-.4,-.9,-.06,-.55);c.lineTo(0,-.25);c.lineTo(.06,-.55);
  c.quadraticCurveTo(.4,-.9,.8,-.5);c.quadraticCurveTo(.95,.1,0,.9);c.fill();c.restore();
}
// a cherry petal: a soft heart with a small notch at the tip
function spetal(c,x,y,s,rot,col,flip){
  c.save();c.translate(x,y);c.rotate(rot);c.scale(s*(flip===undefined?1:flip)||.001,s);c.fillStyle=col;c.beginPath();c.moveTo(0,1);c.bezierCurveTo(-1.1,.3,-.8,-.9,-.15,-.75);c.lineTo(0,-.5);c.lineTo(.15,-.75);c.bezierCurveTo(.8,-.9,1.1,.3,0,1);c.fill();c.restore();
}
// a four-legged animal seen from the side (deer, reindeer, fox): legs swing with the gait
function quad(c,x,y,s,dir,ph,o){
  c.save();c.translate(x,y);c.scale(dir*s,s);c.lineCap="round";c.lineJoin="round";
  const g=o.gait||.5,sw=Math.sin(ph)*g,sw2=Math.sin(ph+Math.PI)*g,leg=(lx,a)=>{c.beginPath();c.moveTo(lx,-12);const kx=lx+Math.sin(a)*7,ky=-12+Math.cos(a)*7;c.lineTo(kx,ky);c.lineTo(kx+Math.sin(a*.4-.15)*7,ky+Math.cos(a*.4)*7);c.stroke()};
  c.strokeStyle=o.dark;c.lineWidth=2.6;leg(-9,sw2);leg(8,sw);
  c.fillStyle=o.col;c.beginPath();c.ellipse(0,-17,14,6.5,0,0,7);c.fill();
  if(o.tail==="fox"){c.beginPath();c.moveTo(-12,-18);c.quadraticCurveTo(-26,-26,-30,-14);c.quadraticCurveTo(-22,-12,-12,-15);c.fill();c.fillStyle="#fff";c.beginPath();c.ellipse(-28,-16,3.4,3,0,0,7);c.fill()}
  else{c.fillStyle="#fff";c.beginPath();c.ellipse(-14,-19,2.6,3,0,0,7);c.fill()}
  c.strokeStyle=o.col;c.lineWidth=5.5;c.beginPath();c.moveTo(11,-19);c.lineTo(17,-28);c.stroke();
  c.fillStyle=o.col;c.beginPath();c.ellipse(20,-30,5.6,3.8,-.25,0,7);c.fill();
  c.beginPath();c.moveTo(16,-33);c.lineTo(14,-39);c.lineTo(19,-34);c.fill();
  if(o.antler){c.strokeStyle=o.antler;c.lineWidth=1.4;c.beginPath();c.moveTo(17,-33);c.lineTo(15,-44);c.moveTo(16,-39);c.lineTo(11,-43);c.moveTo(15.5,-42);c.lineTo(19,-47);c.moveTo(18,-33);c.lineTo(21,-43);c.moveTo(20,-39);c.lineTo(24,-42);c.stroke()}
  c.fillStyle="#1a1210";c.beginPath();c.arc(21.5,-31,.9,0,7);c.fill();
  if(o.nose){const gr=c.createRadialGradient(25.5,-29.5,0,25.5,-29.5,9);gr.addColorStop(0,"rgba(255,80,60,.9)");gr.addColorStop(1,"rgba(255,80,60,0)");c.fillStyle=gr;c.fillRect(16,-39,19,19);c.fillStyle="#ff3b2e";c.beginPath();c.arc(25.5,-29.5,1.9,0,7);c.fill()}
  else{c.fillStyle="#1a1210";c.beginPath();c.arc(25.3,-29.6,1,0,7);c.fill()}
  c.strokeStyle=o.col;c.lineWidth=2.8;leg(-7,sw);leg(10,sw2);
  c.restore();
}
/* ===== 할로윈 밤: haunted house, graveyard, odd pumpkins, a skeleton, ghosts, a scarecrow, a witch on a broom ===== */
SCENES.halloween={
  init(w,h){
    const u=this.u=uOf(h),R=stRand(31);
    this.b=many(7,()=>({x:rr(0,w),y:rr(h*.08,h*.45),v:rr(40,90),ph:rr(0,6),s:rr(.6,1.2)}));this.f=many(5,()=>({x:rr(0,w),v:rr(8,18),y:rr(h*.72,h*.94)}));
    this.gh=many(w<700?2:3,i=>({x:w*(.3+i*.22)+rr(-30,30),y:h*(.5+((i*37)%20)/100),ph:rr(0,6),s:rr(.8,1.15)}));
    // pumpkins: every one a different shape and face
    const pn=Math.max(4,Math.round(w/(210*u)));this.pk=many(pn,i=>({x:w*(i+.5)/pn+R(-30,30)*u,y:h*(.9+R(0,.06)),rx:R(17,34)*u,ry:R(14,27)*u,tilt:R(-.18,.18),face:i%5,hue:R(18,34),ph:R(0,6),tall:R()<.3}));
    for(const p of this.pk)if(p.tall){const k=p.rx;p.rx=p.ry*.82;p.ry=k*.95}
    this.sk={x:w*(w<700?.8:.63),y:h*.9};this.mx=w*.74;this.my=h*.22;this.mr=Math.min(86*u,w*.13);this.win=[];
    this.L=stLayer(w,h,c=>{
      c.fillStyle=skyGrad(c,h,[[0,"#120822"],[.45,"#34134a"],[.8,"#5a2240"],[1,"#3a1630"]]);c.fillRect(0,0,w,h);
      for(let i=0;i<70;i++){c.fillStyle=`rgba(255,240,220,${R(.2,.8)})`;c.fillRect(R(0,w),R(0,h*.55),R(.8,1.8),R(.8,1.8))}
      const mx=this.mx,my=this.my,mr=this.mr;let g=c.createRadialGradient(mx,my,mr*.6,mx,my,mr*2.6);g.addColorStop(0,"rgba(255,220,150,.38)");g.addColorStop(1,"rgba(255,220,150,0)");c.fillStyle=g;c.fillRect(mx-mr*2.6,my-mr*2.6,mr*5.2,mr*5.2);
      g=c.createRadialGradient(mx-mr*.3,my-mr*.3,mr*.1,mx,my,mr);g.addColorStop(0,"#fff3cf");g.addColorStop(1,"#f1cf86");c.fillStyle=g;c.beginPath();c.arc(mx,my,mr,0,7);c.fill();
      c.fillStyle="rgba(190,150,90,.35)";for(const [dx,dy,r] of [[-.3,-.2,.2],[.25,.1,.26],[-.1,.4,.14],[.4,-.4,.1],[-.5,.25,.09]]){c.beginPath();c.arc(mx+dx*mr,my+dy*mr,r*mr,0,7);c.fill()}
      for(let i=0;i<5;i++)stCloud(c,R(0,w),R(h*.08,h*.42),R(60,130)*u,R,i%2?"120,96,160":"92,70,130","18,8,32");
      // far hill with the haunted house
      {const mg=c.createLinearGradient(0,h*.5,0,h*.72);mg.addColorStop(0,"rgba(150,110,190,0)");mg.addColorStop(1,"rgba(150,110,190,.3)");c.fillStyle=mg;c.fillRect(0,h*.5,w,h*.22)}stHill(c,w,h,h*.7,22,240,"#342050","#140a20",.8);
      {const s=u*Math.min(1,w/900+.35),x=w*.24,y=h*.7;c.fillStyle="#0f0618";c.fillRect(x-60*s,y-90*s,120*s,96*s);c.fillRect(x-86*s,y-64*s,30*s,70*s);c.fillRect(x+52*s,y-120*s,34*s,126*s);
        c.beginPath();c.moveTo(x-70*s,y-90*s);c.lineTo(x,y-140*s);c.lineTo(x+70*s,y-90*s);c.fill();c.beginPath();c.moveTo(x-92*s,y-64*s);c.lineTo(x-71*s,y-104*s);c.lineTo(x-50*s,y-64*s);c.fill();c.beginPath();c.moveTo(x+46*s,y-120*s);c.lineTo(x+69*s,y-176*s);c.lineTo(x+92*s,y-120*s);c.fill();
        c.fillRect(x+20*s,y-150*s,10*s,30*s);c.strokeStyle="#0f0618";c.lineWidth=2*s;c.beginPath();c.moveTo(x+69*s,y-176*s);c.lineTo(x+69*s,y-192*s);c.stroke();c.beginPath();c.moveTo(x+69*s,y-190*s);c.lineTo(x+80*s,y-186*s);c.lineTo(x+69*s,y-182*s);c.fill();
        this.win=[[x-36*s,y-70*s],[x+8*s,y-70*s],[x-36*s,y-36*s],[x+62*s,y-100*s],[x-76*s,y-44*s],[x-6*s,y-112*s]].map(([a,b],i)=>({x:a,y:b,w:(i===5?12:14)*s,h:(i===5?12:20)*s,ph:i*1.9}));
        c.fillStyle="#1a0c22";c.fillRect(x-8*s,y-26*s,18*s,32*s)}
      // crooked fence along the hill
      c.strokeStyle="#0d0614";c.lineCap="round";for(let x=w*.42;x<w*1.02;x+=22*u){const y=h*.7+Math.sin(x/240+.8)*22+Math.sin(x/88.8+1.6)*6.6,l=R(-.12,.12);c.lineWidth=4*u;c.beginPath();c.moveTo(x,y+12*u);c.lineTo(x+l*30*u,y-22*u-R(0,8)*u);c.stroke()}
      // a dead tree
      c.strokeStyle="#0d0614";c.lineCap="round";stBranch(c,stRand(5),w*.07,h*.86,-1.52,h*.2,13*u,5,[],.12);
      // graveyard ground
      stHill(c,w,h,h*.8,14,170,"#2a183c","#0e0616",1);{const ml=c.createRadialGradient(w*.74,h*.8,10,w*.74,h*.8,w*.45);ml.addColorStop(0,"rgba(255,220,160,.12)");ml.addColorStop(1,"rgba(255,220,160,0)");c.fillStyle=ml;c.fillRect(0,h*.74,w,h*.26)}
      const tn=Math.max(3,Math.round(w/(250*u)));for(let i=0;i<tn;i++){const x=w*(.14+.8*i/tn)+R(-20,20)*u,y=h*.83+R(0,12)*u,s=R(.8,1.25)*u,tilt=R(-.14,.14);c.save();c.translate(x,y);c.rotate(tilt);
        if(i%3===2){c.fillStyle="#463a52";c.fillRect(-5*s,-52*s,10*s,56*s);c.fillRect(-18*s,-40*s,36*s,9*s)}
        else{const tg=c.createLinearGradient(-18*s,0,18*s,0);tg.addColorStop(0,"#5a4d68");tg.addColorStop(1,"#352b42");c.fillStyle=tg;c.beginPath();c.moveTo(-18*s,4*s);c.lineTo(-18*s,-30*s);c.arc(0,-30*s,18*s,Math.PI,0);c.lineTo(18*s,4*s);c.fill();
          c.fillStyle="rgba(20,10,30,.7)";c.font=`bold ${11*s}px serif`;c.textAlign="center";c.fillText("RIP",0,-24*s);c.strokeStyle="rgba(20,10,30,.6)";c.lineWidth=1;c.beginPath();c.moveTo(-9*s,-14*s);c.lineTo(9*s,-14*s);c.moveTo(-7*s,-8*s);c.lineTo(7*s,-8*s);c.moveTo(6*s,-44*s);c.lineTo(2*s,-36*s);c.lineTo(8*s,-30*s);c.stroke()}
        c.restore()}
      // the scarecrow
      {const s=u*1.05,x=w*(w<700?.2:.36),y=h*.9;c.strokeStyle="#3a2414";c.lineWidth=5*s;c.lineCap="round";c.beginPath();c.moveTo(x,y+6*s);c.lineTo(x,y-104*s);c.moveTo(x-46*s,y-78*s);c.lineTo(x+46*s,y-74*s);c.stroke();
        c.fillStyle="#6b3a1c";c.beginPath();c.moveTo(x-22*s,y-84*s);c.lineTo(x+22*s,y-82*s);c.lineTo(x+18*s,y-30*s);c.lineTo(x-18*s,y-30*s);c.fill();c.fillStyle="#8a4a22";c.fillRect(x-44*s,y-84*s,24*s,11*s);c.fillRect(x+20*s,y-82*s,24*s,11*s);
        c.fillStyle="#b34a1e";c.fillRect(x-8*s,y-70*s,7*s,7*s);c.fillStyle="#3f5a2a";c.fillRect(x+3*s,y-52*s,8*s,8*s);
        c.strokeStyle="#e0b54a";c.lineWidth=1.6*s;for(let k=0;k<6;k++){c.beginPath();c.moveTo(x-46*s,y-78*s);c.lineTo(x-56*s-R(0,4)*s,y-86*s+k*4*s);c.moveTo(x+46*s,y-74*s);c.lineTo(x+56*s+R(0,4)*s,y-82*s+k*4*s);c.moveTo(x-14*s+k*5.6*s,y-30*s);c.lineTo(x-16*s+k*6*s,y-18*s);c.stroke()}
        c.fillStyle="#d9b77a";c.beginPath();c.arc(x,y-104*s,15*s,0,7);c.fill();c.fillStyle="#1a0c12";c.beginPath();c.moveTo(x-9*s,y-108*s);c.lineTo(x-3*s,y-108*s);c.lineTo(x-6*s,y-102*s);c.fill();c.beginPath();c.moveTo(x+3*s,y-108*s);c.lineTo(x+9*s,y-108*s);c.lineTo(x+6*s,y-102*s);c.fill();
        c.strokeStyle="#1a0c12";c.lineWidth=1.4*s;c.beginPath();c.moveTo(x-8*s,y-96*s);c.quadraticCurveTo(x,y-90*s,x+8*s,y-96*s);for(let k=-2;k<=2;k++){c.moveTo(x+k*3.4*s,y-95*s);c.lineTo(x+k*3.4*s,y-91*s)}c.stroke();
        c.fillStyle="#2a1a10";c.beginPath();c.ellipse(x,y-116*s,24*s,4.5*s,-.06,0,7);c.fill();c.beginPath();c.moveTo(x-13*s,y-117*s);c.lineTo(x+4*s,y-150*s);c.lineTo(x+14*s,y-116*s);c.fill();
        c.fillStyle="#08040c";c.beginPath();c.ellipse(x+34*s,y-84*s,9*s,5.5*s,-.2,0,7);c.fill();c.beginPath();c.arc(x+42*s,y-90*s,4*s,0,7);c.fill();c.beginPath();c.moveTo(x+45*s,y-91*s);c.lineTo(x+52*s,y-89*s);c.lineTo(x+45*s,y-88*s);c.fill();c.beginPath();c.moveTo(x+26*s,y-84*s);c.lineTo(x+16*s,y-80*s);c.lineTo(x+27*s,y-80*s);c.fill()}
      // front ground and the pumpkins' bodies
      stHill(c,w,h,h*.9,8,130,"#1c1028","#07030c",3);
      for(const p of this.pk){c.save();c.translate(p.x,p.y);c.rotate(p.tilt);c.fillStyle="rgba(0,0,0,.4)";c.beginPath();c.ellipse(0,p.ry*.95,p.rx*1.1,p.ry*.2,0,0,7);c.fill();
        for(const k of [-2,2,-1,1,0]){const a=Math.abs(k),pg=c.createRadialGradient(k*p.rx*.34,-p.ry*.3,1,k*p.rx*.34,0,p.ry*1.1);pg.addColorStop(0,`hsl(${p.hue+4},95%,${58-a*7}%)`);pg.addColorStop(1,`hsl(${p.hue-6},90%,${36-a*6}%)`);c.fillStyle=pg;c.beginPath();c.ellipse(k*p.rx*.36,a*p.ry*.03,p.rx*(.46-a*.07),p.ry*(1-a*.09),0,0,7);c.fill()}
        c.strokeStyle="#3d5a1e";c.lineWidth=Math.max(3,p.rx*.2);c.lineCap="round";c.beginPath();c.moveTo(0,-p.ry*.92);c.quadraticCurveTo(p.rx*.1,-p.ry*1.3,p.rx*.34*(p.face%2?1:-1),-p.ry*1.34);c.stroke();
        if(p.face%2){c.strokeStyle="#4f7a2a";c.lineWidth=1.6*u;c.beginPath();c.moveTo(0,-p.ry*.95);c.bezierCurveTo(-p.rx*.6,-p.ry*1.4,-p.rx*.9,-p.ry*.7,-p.rx*.6,-p.ry*1.05);c.stroke()}c.restore()}
    });
  },
  draw(c,t,dt,w,h){
    const u=this.u;c.drawImage(this.L,0,0,w,h);
    // windows of the house flicker
    for(const k of this.win){const a=.55+.35*Math.sin(t*(2.3+k.ph*.3)+k.ph)*(Math.sin(t*.7+k.ph)>-.6?1:.2);c.fillStyle=`rgba(255,196,84,${Math.max(.12,a)})`;c.fillRect(k.x,k.y,k.w,k.h);c.strokeStyle="#0f0618";c.lineWidth=1.4;c.beginPath();c.moveTo(k.x+k.w/2,k.y);c.lineTo(k.x+k.w/2,k.y+k.h);c.moveTo(k.x,k.y+k.h/2);c.lineTo(k.x+k.w,k.y+k.h/2);c.stroke()}
    // the witch crosses the moon
    {const per=19,p=(t%per)/per,x=-160*u+p*(w+320*u),y=this.my+Math.sin(p*Math.PI*2)*this.mr*.5+Math.sin(t*2)*6*u,s=u*1.15,fl=Math.sin(t*9);c.save();c.translate(x,y);c.rotate(-.08+Math.sin(t*1.3)*.05);c.fillStyle="#0a0410";c.strokeStyle="#0a0410";c.lineCap="round";
      c.lineWidth=3*s;c.beginPath();c.moveTo(-58*s,6*s);c.lineTo(46*s,-2*s);c.stroke();c.beginPath();c.moveTo(-58*s,6*s);c.lineTo(-88*s,-2*s+fl*2*s);c.lineTo(-90*s,8*s);c.lineTo(-86*s,16*s-fl*2*s);c.closePath();c.fill();
      c.beginPath();c.moveTo(-6*s,2*s);c.quadraticCurveTo(-4*s,-28*s,12*s,-30*s);c.lineTo(20*s,-2*s);c.closePath();c.fill();
      c.beginPath();c.moveTo(2*s,-26*s);c.quadraticCurveTo(-30*s,-22*s+fl*5*s,-52*s,-8*s+fl*8*s);c.quadraticCurveTo(-26*s,-6*s,-4*s,0);c.closePath();c.fill();
      c.beginPath();c.arc(15*s,-35*s,7*s,0,7);c.fill();c.beginPath();c.moveTo(20*s,-34*s);c.lineTo(27*s,-31*s);c.lineTo(20*s,-30*s);c.fill();
      c.beginPath();c.ellipse(14*s,-41*s,14*s,3*s,-.2,0,7);c.fill();c.beginPath();c.moveTo(5*s,-41*s);c.quadraticCurveTo(8*s,-62*s,-4*s,-66*s);c.quadraticCurveTo(14*s,-62*s,22*s,-43*s);c.fill();
      c.lineWidth=3.4*s;c.beginPath();c.moveTo(12*s,-20*s);c.lineTo(30*s,-10*s);c.lineTo(34*s,-3*s);c.moveTo(8*s,0);c.lineTo(16*s,14*s);c.lineTo(24*s,13*s);c.stroke();c.restore()}
    for(const f of this.f){f.x+=f.v*dt;if(f.x>w+200)f.x=-200;const g=c.createRadialGradient(f.x,f.y,10,f.x,f.y,180);g.addColorStop(0,"rgba(200,180,230,.13)");g.addColorStop(1,"rgba(200,180,230,0)");c.fillStyle=g;c.fillRect(f.x-180,f.y-60,360,120)}
    // ghosts
    for(const g of this.gh){const s=g.s*u,x=g.x+Math.sin(t*.5+g.ph)*40*u,y=g.y+Math.sin(t*1.1+g.ph)*16*u;const gl=c.createRadialGradient(x,y,6,x,y,70*s);gl.addColorStop(0,"rgba(210,225,255,.2)");gl.addColorStop(1,"rgba(210,225,255,0)");c.fillStyle=gl;c.fillRect(x-70*s,y-70*s,140*s,140*s);
      c.fillStyle="rgba(240,244,255,.82)";c.beginPath();c.moveTo(x-20*s,y+26*s);c.lineTo(x-20*s,y-8*s);c.arc(x,y-8*s,20*s,Math.PI,0);c.lineTo(x+20*s,y+26*s);for(let k=0;k<4;k++){const xx=x+20*s-k*10*s;c.quadraticCurveTo(xx-5*s,y+20*s+(k%2?-8:8)*s*Math.sin(t*4+g.ph+k),xx-10*s,y+26*s)}c.fill();
      c.beginPath();c.ellipse(x-24*s,y+2*s+Math.sin(t*3+g.ph)*3*s,7*s,4*s,-.5,0,7);c.ellipse(x+24*s,y+2*s-Math.sin(t*3+g.ph)*3*s,7*s,4*s,.5,0,7);c.fill();
      c.fillStyle="#1c1030";c.beginPath();c.ellipse(x-7*s,y-10*s,3.6*s,5.4*s,0,0,7);c.ellipse(x+7*s,y-10*s,3.6*s,5.4*s,0,0,7);c.ellipse(x,y+3*s,4.5*s,(4+2*Math.sin(t*2+g.ph))*s,0,0,7);c.fill()}
    // the skeleton waves
    {const s=u*1.1,x=this.sk.x,y=this.sk.y,B="#e9e4d6";c.strokeStyle=B;c.fillStyle=B;c.lineCap="round";c.lineJoin="round";c.lineWidth=3.2*s;const sway=Math.sin(t*1.6)*2*s;
      c.beginPath();c.moveTo(x-6*s,y-44*s);c.lineTo(x-10*s,y-22*s);c.lineTo(x-8*s,y);c.lineTo(x-15*s,y+1*s);c.moveTo(x+6*s,y-44*s);c.lineTo(x+10*s,y-22*s);c.lineTo(x+8*s,y);c.lineTo(x+15*s,y+1*s);c.stroke();
      c.beginPath();c.moveTo(x-10*s,y-46*s);c.lineTo(x+10*s,y-46*s);c.lineTo(x+6*s,y-40*s);c.lineTo(x-6*s,y-40*s);c.closePath();c.fill();
      c.beginPath();c.moveTo(x+sway*.3,y-46*s);c.lineTo(x+sway,y-86*s);c.stroke();c.lineWidth=2.2*s;for(let k=0;k<4;k++){const ry=y-80*s+k*7*s,rw=(13-k*1.4)*s;c.beginPath();c.moveTo(x+sway-rw,ry+3*s);c.quadraticCurveTo(x+sway,ry-4*s,x+sway+rw,ry+3*s);c.stroke()}
      c.lineWidth=3*s;c.beginPath();c.moveTo(x+sway-14*s,y-84*s);c.lineTo(x+sway-19*s,y-64*s);c.lineTo(x+sway-16*s,y-46*s);c.stroke();
      const a1=-.9+Math.sin(t*1.2)*.12,a2=a1-1.0+Math.sin(t*5)*.45,ex=x+sway+14*s+Math.cos(a1)*20*s,ey=y-84*s+Math.sin(a1)*20*s,hx=ex+Math.cos(a2)*19*s,hy=ey+Math.sin(a2)*19*s;c.beginPath();c.moveTo(x+sway+14*s,y-84*s);c.lineTo(ex,ey);c.lineTo(hx,hy);c.stroke();
      c.lineWidth=1.6*s;for(let k=-1;k<=1;k++){c.beginPath();c.moveTo(hx,hy);c.lineTo(hx+Math.cos(a2+k*.45)*7*s,hy+Math.sin(a2+k*.45)*7*s);c.stroke()}
      c.beginPath();c.arc(x+sway,y-99*s,12*s,0,7);c.fill();rrect(c,x+sway-7*s,y-92*s,14*s,9*s,2*s);c.fill();
      c.fillStyle="#160a20";c.beginPath();c.ellipse(x+sway-4.6*s,y-100*s,3.2*s,3.8*s,0,0,7);c.ellipse(x+sway+4.6*s,y-100*s,3.2*s,3.8*s,0,0,7);c.fill();c.beginPath();c.moveTo(x+sway,y-96*s);c.lineTo(x+sway-1.6*s,y-92.5*s);c.lineTo(x+sway+1.6*s,y-92.5*s);c.fill();
      c.strokeStyle="#160a20";c.lineWidth=1*s;c.beginPath();c.moveTo(x+sway-6*s,y-88*s);c.lineTo(x+sway+6*s,y-88*s);for(let k=-2;k<=2;k++){c.moveTo(x+sway+k*2.4*s,y-90*s);c.lineTo(x+sway+k*2.4*s,y-86*s)}c.stroke()}
    // pumpkin faces: candle light flickering inside
    for(const p of this.pk){const gl=.62+.3*Math.sin(t*5+p.ph)+.08*Math.sin(t*17+p.ph*2),rx=p.rx,ry=p.ry;c.save();c.translate(p.x,p.y);c.rotate(p.tilt);
      const g=c.createRadialGradient(0,0,2,0,0,rx*2.2);g.addColorStop(0,`rgba(255,170,40,${.22*gl})`);g.addColorStop(1,"rgba(255,170,40,0)");c.fillStyle=g;c.fillRect(-rx*2.2,-rx*2.2,rx*4.4,rx*4.4);
      c.fillStyle=`rgba(255,${Math.round(205+30*gl)},90,${Math.min(1,gl+.15)})`;const ex=rx*.36,ey=-ry*.22,es=rx*.2;c.beginPath();
      if(p.face===0){c.moveTo(-ex-es,ey+es*.7);c.lineTo(-ex,ey-es);c.lineTo(-ex+es,ey+es*.7);c.moveTo(ex-es,ey+es*.7);c.lineTo(ex,ey-es);c.lineTo(ex+es,ey+es*.7);c.moveTo(-rx*.55,ry*.2);for(let k=0;k<=6;k++)c.lineTo(-rx*.55+k*rx*.183,ry*.2+(k%2?ry*.24:0)+ry*.12*Math.sin(k/6*Math.PI));c.lineTo(rx*.4,ry*.56);c.lineTo(-rx*.4,ry*.56)}
      else if(p.face===1){c.ellipse(-ex,ey,es*.8,es,0,0,7);c.moveTo(ex+es*.8,ey);c.ellipse(ex,ey,es*.8,es,0,0,7);c.moveTo(rx*.2,ry*.38);c.ellipse(0,ry*.38,rx*.2,ry*.24,0,0,7)}
      else if(p.face===2){c.moveTo(-ex-es,ey-es*.8);c.lineTo(-ex+es,ey);c.lineTo(-ex-es*.6,ey+es*.6);c.moveTo(ex+es,ey-es*.8);c.lineTo(ex-es,ey);c.lineTo(ex+es*.6,ey+es*.6);c.moveTo(-rx*.5,ry*.3);c.lineTo(rx*.5,ry*.3);c.lineTo(rx*.36,ry*.55);c.lineTo(-rx*.36,ry*.55)}
      else if(p.face===3){c.moveTo(-ex-es,ey);c.lineTo(-ex+es,ey-es*.3);c.lineTo(-ex+es,ey+es*.3);c.moveTo(ex+es*1.2,ey);c.arc(ex,ey,es*1.2,0,7);c.moveTo(-rx*.45,ry*.28);c.quadraticCurveTo(0,ry*.82,rx*.55,ry*.14);c.quadraticCurveTo(0,ry*.5,-rx*.45,ry*.28)}
      else{c.moveTo(-ex,ey-es);c.lineTo(-ex+es,ey);c.lineTo(-ex,ey+es);c.lineTo(-ex-es,ey);c.moveTo(ex,ey-es);c.lineTo(ex+es,ey);c.lineTo(ex,ey+es);c.lineTo(ex-es,ey);c.moveTo(-rx*.5,ry*.26);c.quadraticCurveTo(0,ry*.7,rx*.5,ry*.26);c.quadraticCurveTo(0,ry*.44,-rx*.5,ry*.26)}
      c.fill();c.beginPath();c.moveTo(0,-ry*.05);c.lineTo(-es*.5,ry*.12);c.lineTo(es*.5,ry*.12);c.fill();
      if(p.face===2){c.fillStyle=`hsl(${p.hue},90%,40%)`;for(let k=-1;k<=1;k++)c.fillRect(k*rx*.22-rx*.05,ry*.3,rx*.1,ry*.1)}c.restore()}
    // bats
    for(const b of this.b){b.x+=b.v*dt;if(b.x>w+40){b.x=-40;b.y=rr(h*.08,h*.45)}const y=b.y+Math.sin(t*2+b.ph)*14,fl=Math.sin(t*14+b.ph),s=b.s*12*u;c.fillStyle="#0a0410";c.beginPath();c.moveTo(b.x,y);c.quadraticCurveTo(b.x-s,y-s*(.6+fl*.5),b.x-s*2,y+fl*4);c.quadraticCurveTo(b.x-s*1.4,y+s*.1,b.x-s,y+s*.35);c.quadraticCurveTo(b.x-s*.5,y+s*.1,b.x,y+s*.4);c.quadraticCurveTo(b.x+s*.5,y+s*.1,b.x+s,y+s*.35);c.quadraticCurveTo(b.x+s*1.4,y+s*.1,b.x+s*2,y+fl*4);c.quadraticCurveTo(b.x+s,y-s*(.6+fl*.5),b.x,y);c.fill();c.beginPath();c.moveTo(b.x-s*.2,y);c.lineTo(b.x-s*.2,y-s*.4);c.lineTo(b.x,y-s*.1);c.lineTo(b.x+s*.2,y-s*.4);c.lineTo(b.x+s*.2,y);c.fill()}
  }};
/* ===== 가을 단풍: layered mountains, a maple wood, leaf piles, real leaf shapes tumbling down ===== */
SCENES.autumn={
  init(w,h){
    const u=this.u=uOf(h),R=stRand(71),PAL=["#e8572a","#f29b30","#c93a1f","#f5c143","#a8431c","#d9702a","#b8321a"];this.PAL=PAL;
    this.l=many(Math.round(30*area(w,h)),()=>({x:rr(0,w),y:rr(-h,h),s:rr(7,13),v:rr(26,58),ph:rr(0,6),r:rr(0,6),vr:rr(-2,2),fs:rr(1.5,3.5),g:Math.random()<.28,c:PAL[Math.floor(rr(0,PAL.length))]}));
    this.sk=many(5,()=>({x:rr(0,w),v:rr(40,90),ph:rr(0,6),s:rr(6,9),c:PAL[Math.floor(rr(0,PAL.length))]}));
    this.piles=(w<700?[.3,.78]:[.2,.5,.83]).map((f,i)=>({x:w*f,y:h*(.93+(i%2)*.03),rx:(70+i*14)*u,ry:(26+i*4)*u}));
    this.L=stLayer(w,h,c=>{
      c.fillStyle=skyGrad(c,h,[[0,"#f2a65a"],[.4,"#f9cf96"],[.7,"#fde6c4"],[1,"#f3c592"]]);c.fillRect(0,0,w,h);
      const sx=w*.7,sy=h*.34;let g=c.createRadialGradient(sx,sy,8,sx,sy,260*u);g.addColorStop(0,"rgba(255,244,214,.95)");g.addColorStop(.18,"rgba(255,226,160,.7)");g.addColorStop(1,"rgba(255,226,160,0)");c.fillStyle=g;c.fillRect(0,0,w,h);
      for(let i=0;i<5;i++)stCloud(c,R(0,w),R(h*.06,h*.28),R(50,105)*u,R,"255,240,220","226,160,120");
      // mountains fading into the haze
      stHill(c,w,h,h*.47,46,330,"#f0c8a4","#e2ac86",.4);stHill(c,w,h,h*.53,36,230,"#e3a67c","#cf8a5c",2);stHill(c,w,h,h*.59,24,180,"#cf8552","#b56a3c",3.4);{const mg=c.createLinearGradient(0,h*.5,0,h*.66);mg.addColorStop(0,"rgba(255,226,190,0)");mg.addColorStop(1,"rgba(255,226,190,.5)");c.fillStyle=mg;c.fillRect(0,h*.5,w,h*.16)}
      // the wood: rows of trees, each a cluster of leaf clumps
      const tree=(x,y,s,kind)=>{c.fillStyle="#4a2a18";c.beginPath();c.moveTo(x-3*s,y);c.lineTo(x-1.5*s,y-34*s);c.lineTo(x+1.5*s,y-34*s);c.lineTo(x+3*s,y);c.fill();
        if(kind===2){for(let k=0;k<4;k++){c.fillStyle=["#2f4a2a","#365632","#2a4226","#3d5e36"][k];c.beginPath();c.moveTo(x,y-70*s+k*12*s);c.lineTo(x-(9+k*5)*s,y-34*s+k*10*s);c.lineTo(x+(9+k*5)*s,y-34*s+k*10*s);c.fill()}return}
        const base=kind===1?[46,90,58]:[R(8,30),88,50];for(let k=0;k<9;k++){const a=R(0,6.28),d=R(0,17)*s,r=R(9,16)*s;c.fillStyle=`hsl(${base[0]+R(-7,7)},${base[1]}%,${base[2]+R(-11,9)-(Math.sin(a)>0?6:0)}%)`;c.beginPath();c.arc(x+Math.cos(a)*d,y-46*s+Math.sin(a)*d*.75,r,0,7);c.fill()}
        c.fillStyle="rgba(255,236,170,.35)";for(let k=0;k<5;k++){c.beginPath();c.arc(x+R(-14,10)*s,y-54*s+R(-10,6)*s,R(3,5)*s,0,7);c.fill()}};
      for(let row=0;row<2;row++){const y0=h*(.66+row*.05),s=(.8+row*.35)*u,step=(44+row*14)*u;for(let x=-20+row*17;x<w+30;x+=step*R(.75,1.2)){const k=R();tree(x,y0+Math.sin(x/170+row)*8+R(-4,4)*u,s*R(.85,1.2),k<.14?2:k<.34?1:0)}
        if(row===0)stHill(c,w,h,h*.69,8,210,"#c98248","#a05c2c",.6)}
      stHill(c,w,h,h*.76,10,200,"#d2954e","#a86a30",1);
      // a path winding into the wood, a bench beside it
      c.fillStyle="#e2c08a";c.beginPath();c.moveTo(w*.38,h);c.quadraticCurveTo(w*.5,h*.86,w*.47,h*.8);c.quadraticCurveTo(w*.45,h*.775,w*.49,h*.762);c.lineTo(w*.505,h*.762);c.quadraticCurveTo(w*.5,h*.78,w*.55,h*.8);c.quadraticCurveTo(w*.66,h*.86,w*.62,h);c.fill();
      stHill(c,w,h,h*.9,7,150,"rgba(170,108,52,.94)","rgba(110,64,28,.96)",3);
      {const s=u,x=w*.66,y=h*.86;c.fillStyle="#5a3418";c.fillRect(x-30*s,y-12*s,60*s,4.5*s);c.fillRect(x-30*s,y-26*s,60*s,4*s);c.fillRect(x-30*s,y-19*s,60*s,3.5*s);c.fillRect(x-26*s,y-26*s,3.5*s,26*s);c.fillRect(x+22.5*s,y-26*s,3.5*s,26*s);c.fillStyle="rgba(0,0,0,.2)";c.beginPath();c.ellipse(x,y+1*s,36*s,4*s,0,0,7);c.fill()}
      // leaves lying on the ground
      for(let i=0;i<Math.round(120*area(w,h));i++){const y=R(h*.78,h),x=R(0,w),s=(4+(y-h*.78)/(h*.22)*7)*u;(R()<.25?gleaf:mleaf)(c,x,y,s,R(0,6.28),PAL[Math.floor(R(0,PAL.length))],R(.4,1))}
      // leaf piles: a mound, then leaves heaped on it
      for(const p of this.piles){c.fillStyle="rgba(0,0,0,.2)";c.beginPath();c.ellipse(p.x,p.y+3*u,p.rx*1.08,p.ry*.3,0,0,7);c.fill();c.fillStyle="#9c4a1c";c.beginPath();c.ellipse(p.x,p.y,p.rx,p.ry,0,Math.PI,0);c.fill();
        for(let i=0;i<110;i++){const a=R(0,Math.PI),d=Math.sqrt(R()),x=p.x+Math.cos(a)*p.rx*d*1.04,y=p.y-Math.sin(a)*p.ry*d*1.05+R(0,4)*u;(R()<.22?gleaf:mleaf)(c,x,y,R(7,11)*u,R(0,6.28),PAL[Math.floor(R(0,PAL.length))],R(.5,1))}}
      // the big maple in front: trunk, boughs, then masses of real leaf shapes
      {const tips=[],bx=w*(w<700?.9:.88),by=h*1.02;c.strokeStyle="#3d2112";c.lineCap="round";stBranch(c,stRand(9),bx,by,-1.72,h*.3,26*u,5,tips,.1);
        c.strokeStyle="rgba(255,220,170,.16)";c.lineWidth=3*u;c.beginPath();c.moveTo(bx-6*u,by);c.quadraticCurveTo(bx-12*u,h*.86,bx-22*u,h*.74);c.stroke();
        for(const [tx,ty] of tips){for(let k=0;k<3;k++){c.fillStyle=`hsla(${R(8,26)},86%,${R(38,50)}%,.5)`;c.beginPath();c.arc(tx+R(-22,22)*u,ty+R(-18,18)*u,R(14,24)*u,0,7);c.fill()}}
        for(const [tx,ty] of tips)for(let k=0;k<9;k++)mleaf(c,tx+R(-34,34)*u,ty+R(-28,28)*u,R(8,13)*u,R(0,6.28),PAL[Math.floor(R(0,PAL.length))],R(.55,1))}
      // a ginkgo on the left
      {const tips=[],bx=w*.05,by=h*1.02;c.strokeStyle="#4a3520";c.lineCap="round";stBranch(c,stRand(23),bx,by,-1.45,h*.24,18*u,4,tips,-.08);
        for(const [tx,ty] of tips){c.fillStyle="rgba(240,190,50,.5)";c.beginPath();c.arc(tx,ty,22*u,0,7);c.fill()}
        for(const [tx,ty] of tips)for(let k=0;k<8;k++)gleaf(c,tx+R(-28,28)*u,ty+R(-24,24)*u,R(7,11)*u,R(0,6.28),["#f5c143","#f2d25a","#e8ae2a"][Math.floor(R(0,3))],R(.6,1))}
    });
  },
  draw(c,t,dt,w,h){
    const u=this.u;c.drawImage(this.L,0,0,w,h);
    {c.save();c.globalCompositeOperation="lighter";const sx=w*.7,sy=h*.36;for(let k=0;k<6;k++){const a=1.75+k*.2+Math.sin(t*.2+k)*.03,len=h*1.1,wd=.045+.02*Math.sin(t*.5+k*1.7);const g=c.createLinearGradient(sx,sy,sx+Math.cos(a)*len,sy+Math.sin(a)*len);g.addColorStop(0,"rgba(255,226,160,.1)");g.addColorStop(1,"rgba(255,226,160,0)");c.fillStyle=g;c.beginPath();c.moveTo(sx,sy);c.lineTo(sx+Math.cos(a-wd)*len,sy+Math.sin(a-wd)*len);c.lineTo(sx+Math.cos(a+wd)*len,sy+Math.sin(a+wd)*len);c.fill()}c.restore()}
    // geese going south
    {const gx=((t*16)%(w+500))-250,gy=h*.14+Math.sin(t*.3)*10;c.strokeStyle="rgba(70,45,30,.75)";c.lineWidth=1.8*u;c.lineCap="round";for(let i=0;i<7;i++){const k=Math.ceil(i/2)*(i%2?1:-1),x=gx-Math.abs(k)*24*u,y=gy+k*11*u,fl=Math.sin(t*5+i)*4*u;c.beginPath();c.moveTo(x-8*u,y-fl);c.lineTo(x,y);c.lineTo(x-8*u,y+3*u+fl*.4);c.stroke()}}
    // a gust now and then
    const gust=Math.max(0,Math.sin(t*.23)*1.6-.9);
    for(const p of this.l){p.y+=p.v*dt*(1-gust*.3);p.x+=(Math.sin(t*.9+p.ph)*30+18+gust*170)*dt;p.r+=p.vr*dt*(1+gust*2);if(p.y>h+14){p.y=-14;p.x=rr(-80,w)}if(p.x>w+30)p.x-=w+60;
      (p.g?gleaf:mleaf)(c,p.x,p.y,p.s*u,p.r,p.c,Math.cos(t*p.fs+p.ph))}
    // leaves skittering along the ground
    for(const k of this.sk){k.x+=(k.v+gust*220)*dt;if(k.x>w+20)k.x=-20;const hop=Math.abs(Math.sin(t*3+k.ph))*10*u*(1+gust);mleaf(c,k.x,h*.95-hop+Math.sin(k.ph)*20*u,k.s*u,t*4+k.ph,k.c,Math.cos(t*5+k.ph))}
    // light dust in the sun
    for(let i=0;i<14;i++){const x=(i*211+t*9)%w,y=h*.3+((i*97+t*5)%(h*.5)),a=.25+.25*Math.sin(t*1.7+i);c.fillStyle=`rgba(255,240,200,${a})`;c.beginPath();c.arc(x,y,1.4,0,7);c.fill()}
  }};
/* ===== 겨울 눈밤: snowy peaks, a cabin, pines under snow, Santa's sleigh, animals crossing the snow ===== */
SCENES.winter={
  init(w,h){
    const u=this.u=uOf(h),R=stRand(53);
    this.s=many(Math.round(130*area(w,h)),()=>({x:rr(0,w),y:rr(0,h),z:rr(.3,1),ph:rr(0,6)}));this.fl=many(7,()=>({x:rr(0,w),y:rr(0,h),v:rr(18,32),ph:rr(0,6),s:rr(5,9)}));
    this.cab={x:w*(w<700?.7:.72),y:h*.84,s:u*(w<700?.8:1)};
    this.L=stLayer(w,h,c=>{
      c.fillStyle=skyGrad(c,h,[[0,"#081430"],[.5,"#1c3766"],[.8,"#4a6da0"],[1,"#6f8fbb"]]);c.fillRect(0,0,w,h);
      for(let i=0;i<110;i++){const a=R(.25,.95),r=R(.5,1.5);c.fillStyle=`rgba(255,255,255,${a})`;c.beginPath();c.arc(R(0,w),R(0,h*.6),r,0,7);c.fill()}
      // aurora
      for(let k=0;k<3;k++){const g=c.createLinearGradient(0,h*.08,0,h*.42);g.addColorStop(0,"rgba(110,255,190,0)");g.addColorStop(.5,`rgba(${k===1?150:110},255,${k===2?230:190},.09)`);g.addColorStop(1,"rgba(110,255,190,0)");c.fillStyle=g;c.beginPath();c.moveTo(0,h*.42);for(let x=0;x<=w;x+=30)c.lineTo(x,h*(.12+k*.04)+Math.sin(x/190+k*2)*h*.05);c.lineTo(w,h*.42);c.fill()}
      const mx=w*.16,my=h*.16,mr=34*u;let g=c.createRadialGradient(mx,my,mr*.5,mx,my,mr*4);g.addColorStop(0,"rgba(255,250,220,.3)");g.addColorStop(1,"rgba(255,250,220,0)");c.fillStyle=g;c.fillRect(mx-mr*4,my-mr*4,mr*8,mr*8);
      c.save();c.translate(mx,my);c.rotate(-.35);c.fillStyle="#fffbe6";c.beginPath();c.moveTo(0,-mr);c.arc(0,0,mr,-Math.PI/2,Math.PI/2,true);c.quadraticCurveTo(-mr*.62,0,0,-mr);c.fill();c.restore();
      // snowy peaks
      const pk=[[.08,.3,.2],[.3,.24,.26],[.52,.33,.2],[.74,.22,.28],[.95,.31,.2]];for(const [fx,fy,fw] of pk){const x=w*fx,y=h*fy,hw=w*fw,by=h*.74;{let mg=c.createLinearGradient(x-hw,y,x+hw*.3,by);mg.addColorStop(0,"#5878b4");mg.addColorStop(.5,"#34508a");mg.addColorStop(1,"#22386a");c.fillStyle=mg;c.beginPath();c.moveTo(x-hw,by);c.lineTo(x,y);c.lineTo(x+hw,by);c.fill();mg=c.createLinearGradient(x,y,x+hw,by);mg.addColorStop(0,"#1c2f5c");mg.addColorStop(1,"#16264c");c.fillStyle=mg;c.beginPath();c.moveTo(x,y);c.lineTo(x+hw,by);c.lineTo(x+hw*.25,by);c.fill();c.strokeStyle="rgba(190,215,255,.12)";c.lineWidth=1;for(let q=0;q<7;q++){const qx=x-hw*(.15+q*.11),qy=y+(by-y)*(.3+q*.09);c.beginPath();c.moveTo(qx,qy);c.lineTo(qx-hw*.08,qy+(by-y)*.16);c.stroke()}}
        const ch=(by-y)*.34;{const sg=c.createLinearGradient(x-hw*.3,y,x+hw*.3,y+ch);sg.addColorStop(0,"#ffffff");sg.addColorStop(.55,"#dbe7fa");sg.addColorStop(1,"#9fb6dc");c.fillStyle=sg}c.beginPath();c.moveTo(x,y);c.lineTo(x-hw*.34,y+ch);c.lineTo(x-hw*.2,y+ch*.8);c.lineTo(x-hw*.08,y+ch*1.12);c.lineTo(x+hw*.04,y+ch*.82);c.lineTo(x+hw*.16,y+ch*1.08);c.lineTo(x+hw*.34,y+ch);c.fill()}
      {const mg=c.createLinearGradient(0,h*.56,0,h*.76);mg.addColorStop(0,"rgba(170,195,235,0)");mg.addColorStop(1,"rgba(170,195,235,.55)");c.fillStyle=mg;c.fillRect(0,h*.56,w,h*.2)}
      stHill(c,w,h,h*.72,22,300,"#dbe7f8","#9fb6d8",.3);
      // pines with snow on every bough
      const pine=(x,y,s)=>{c.fillStyle="#3a2416";c.fillRect(x-2.5*s,y-8*s,5*s,12*s);for(let k=0;k<4;k++){const ty=y-66*s+k*15*s,hw=(11+k*6.5)*s,by=ty+24*s;c.fillStyle=k%2?"#1d4038":"#17352f";c.beginPath();c.moveTo(x,ty);c.lineTo(x-hw,by);c.lineTo(x+hw,by);c.fill();
          c.fillStyle="#f2f7ff";c.beginPath();c.moveTo(x,ty-1*s);c.lineTo(x-hw*.62,ty+15*s);c.quadraticCurveTo(x-hw*.36,ty+10*s,x-hw*.16,ty+15*s);c.quadraticCurveTo(x,ty+9*s,x+hw*.2,ty+14*s);c.quadraticCurveTo(x+hw*.4,ty+9*s,x+hw*.6,ty+15*s);c.fill()}};
      for(let x=10;x<w+30;x+=R(44,74)*u){if(Math.abs(x-this.cab.x)<92*this.cab.s)continue;pine(x,h*.79+R(-6,10)*u,R(.75,1.25)*u)}
      stHill(c,w,h,h*.84,12,200,"#f4f8ff","#b9cbe6",2.2);
      // the cabin
      {const s=this.cab.s,x=this.cab.x,y=this.cab.y;g=c.createRadialGradient(x-18*s,y+10*s,4,x-18*s,y+14*s,120*s);g.addColorStop(0,"rgba(255,214,120,.38)");g.addColorStop(1,"rgba(255,214,120,0)");c.fillStyle=g;c.fillRect(x-140*s,y-30*s,260*s,100*s);
        c.fillStyle="#6b4226";c.fillRect(x-56*s,y-46*s,112*s,48*s);c.strokeStyle="rgba(40,20,8,.55)";c.lineWidth=1.2*s;for(let k=1;k<6;k++){c.beginPath();c.moveTo(x-56*s,y-46*s+k*8*s);c.lineTo(x+56*s,y-46*s+k*8*s);c.stroke()}
        c.fillStyle="#4a2c18";c.beginPath();c.moveTo(x-66*s,y-44*s);c.lineTo(x,y-90*s);c.lineTo(x+66*s,y-44*s);c.fill();
        c.fillStyle="#f4f8ff";c.beginPath();c.moveTo(x-70*s,y-42*s);c.lineTo(x,y-96*s);c.lineTo(x+70*s,y-42*s);c.lineTo(x+62*s,y-40*s);c.quadraticCurveTo(x+40*s,y-58*s,x+30*s,y-58*s);c.lineTo(x,y-82*s);c.lineTo(x-30*s,y-58*s);c.quadraticCurveTo(x-44*s,y-52*s,x-62*s,y-40*s);c.fill();
        c.fillStyle="#5a3a22";c.fillRect(x+26*s,y-98*s,14*s,30*s);c.fillStyle="#f4f8ff";rrect(c,x+23*s,y-103*s,20*s,7*s,3*s);c.fill();
        c.fillStyle="#3a2010";c.fillRect(x+12*s,y-30*s,20*s,32*s);c.fillStyle="#e2b24a";c.beginPath();c.arc(x+28*s,y-13*s,1.6*s,0,7);c.fill();
        c.fillStyle="#1f7a3a";c.beginPath();c.arc(x+22*s,y-22*s,5.5*s,0,7);c.fill();c.fillStyle="#3a2010";c.beginPath();c.arc(x+22*s,y-22*s,2.6*s,0,7);c.fill();c.fillStyle="#e3263e";c.beginPath();c.arc(x+22*s,y-27*s,1.5*s,0,7);c.fill();
        this.wn=[[x-44*s,y-34*s],[x-16*s,y-34*s]].map(([a,b])=>({x:a,y:b,w:20*s,h:20*s}));
        c.fillStyle="#f4f8ff";c.beginPath();c.ellipse(x,y+4*s,74*s,7*s,0,0,7);c.fill()}
      // a snowman
      {const s=u*1.25,x=w*(w<700?.24:.42),y=h*.905;c.fillStyle="rgba(120,150,200,.3)";c.beginPath();c.ellipse(x+6*s,y+2*s,26*s,5*s,0,0,7);c.fill();
        for(const [dy,r] of [[-16,18],[-43,13],[-63,9.5]]){g=c.createRadialGradient(x-r*.3*s,y+dy*s-r*.3*s,1,x,y+dy*s,r*s);g.addColorStop(0,"#fff");g.addColorStop(.7,"#dfe9f8");g.addColorStop(1,"#a9bfe0");c.fillStyle=g;c.beginPath();c.arc(x,y+dy*s,r*s,0,7);c.fill();c.strokeStyle="rgba(110,140,190,.55)";c.lineWidth=1.2*s;c.stroke()}
        c.strokeStyle="#4a2c18";c.lineWidth=2*s;c.lineCap="round";c.beginPath();c.moveTo(x-11*s,y-46*s);c.lineTo(x-30*s,y-58*s);c.moveTo(x-25*s,y-55*s);c.lineTo(x-29*s,y-48*s);c.moveTo(x+11*s,y-46*s);c.lineTo(x+30*s,y-54*s);c.moveTo(x+24*s,y-52*s);c.lineTo(x+30*s,y-46*s);c.stroke();
        c.fillStyle="#d8263c";c.fillRect(x-10*s,y-55*s,20*s,5*s);c.fillRect(x+3*s,y-52*s,5*s,14*s);c.fillStyle="#1a1a22";c.fillRect(x-9*s,y-78*s,18*s,3*s);c.fillRect(x-6*s,y-90*s,12*s,13*s);
        c.beginPath();c.arc(x-3.2*s,y-65*s,1.2*s,0,7);c.arc(x+3.2*s,y-65*s,1.2*s,0,7);c.arc(x,y-46*s,1.3*s,0,7);c.arc(x,y-39*s,1.3*s,0,7);c.arc(x,y-20*s,1.4*s,0,7);c.fill();c.fillStyle="#f08a1e";c.beginPath();c.moveTo(x,y-63*s);c.lineTo(x+9*s,y-61*s);c.lineTo(x,y-60*s);c.fill()}
      stHill(c,w,h,h*.92,8,160,"#ffffff","#c6d6ee",4);
      {const ml=c.createRadialGradient(w*.2,h*.9,10,w*.2,h*.9,w*.5);ml.addColorStop(0,"rgba(255,252,230,.2)");ml.addColorStop(1,"rgba(255,252,230,0)");c.fillStyle=ml;c.fillRect(0,h*.78,w,h*.22)}
      c.fillStyle="rgba(150,180,225,.22)";for(let i=0;i<7;i++){c.beginPath();c.ellipse(R(0,w),R(h*.9,h),R(60,130)*u,R(5,10)*u,0,0,7);c.fill()}
    });
  },
  draw(c,t,dt,w,h){
    const u=this.u;c.drawImage(this.L,0,0,w,h);
    // Santa's sleigh arcs across the sky, Rudolph leading
    {const per=24,p=(t%per)/per;if(p<.62){const q=p/.62,s=u*(w<700?.8:1.05),x=-220*s+q*(w+440*s),y=h*.26-Math.sin(q*Math.PI)*h*.1,tilt=-Math.cos(q*Math.PI)*.16;c.save();c.translate(x,y);c.rotate(tilt);
        for(let i=0;i<12;i++){const a=Math.max(0,Math.sin(t*7+i*1.3)),tx=-70*s-i*17*s,ty=10*s+Math.sin(i*1.9+t*2)*8*s+i*1.5*s;c.fillStyle=`rgba(255,236,160,${a*(1-i/13)})`;c.fillRect(tx-.9,ty-4*a,1.8,8*a);c.fillRect(tx-4*a,ty-.9,8*a,1.8)}
        c.strokeStyle="rgba(240,220,160,.8)";c.lineWidth=1*s;c.beginPath();c.moveTo(-26*s,-10*s);c.lineTo(22*s,-16*s);c.lineTo(66*s,-20*s);c.lineTo(112*s,-25*s);c.stroke();
        for(let i=0;i<3;i++)quad(c,34*s+i*42*s,10*s-i*4*s,s*.9,1,t*11+i*1.4,{col:"#8a5a34",dark:"#5a3820",antler:"#d9c3a0",gait:.95,nose:i===2});
        // the sleigh
        c.strokeStyle="#e2b24a";c.lineWidth=2.4*s;c.lineCap="round";c.beginPath();c.moveTo(-74*s,14*s);c.quadraticCurveTo(-80*s,22*s,-66*s,22*s);c.lineTo(-10*s,22*s);c.quadraticCurveTo(4*s,22*s,4*s,10*s);c.stroke();c.beginPath();c.moveTo(-58*s,22*s);c.lineTo(-56*s,12*s);c.moveTo(-22*s,22*s);c.lineTo(-22*s,12*s);c.stroke();
        c.fillStyle="#c81e32";c.beginPath();c.moveTo(-74*s,-6*s);c.quadraticCurveTo(-76*s,14*s,-60*s,14*s);c.lineTo(-14*s,14*s);c.quadraticCurveTo(0,12*s,-2*s,-8*s);c.quadraticCurveTo(-10*s,0,-24*s,0);c.lineTo(-58*s,0);c.quadraticCurveTo(-68*s,-2*s,-74*s,-6*s);c.fill();c.strokeStyle="#f2d27a";c.lineWidth=1.4*s;c.beginPath();c.moveTo(-70*s,6*s);c.lineTo(-6*s,6*s);c.stroke();
        c.fillStyle="#7a5a2e";c.beginPath();c.ellipse(-58*s,-10*s,13*s,12*s,-.2,0,7);c.fill();c.fillStyle="#2f8a4a";c.fillRect(-52*s,-20*s,7*s,7*s);c.fillStyle="#3d7fd6";c.fillRect(-64*s,-22*s,6*s,6*s);
        c.fillStyle="#c81e32";c.beginPath();c.ellipse(-30*s,-8*s,10*s,11*s,0,0,7);c.fill();c.fillStyle="#fff";c.fillRect(-40*s,-3*s,20*s,3*s);c.fillStyle="#f2c9a0";c.beginPath();c.arc(-26*s,-22*s,6*s,0,7);c.fill();
        c.fillStyle="#fff";c.beginPath();c.ellipse(-24*s,-18*s,6*s,5*s,0,0,3.3);c.fill();c.fillStyle="#c81e32";c.beginPath();c.moveTo(-32*s,-24*s);c.quadraticCurveTo(-30*s,-36*s,-40*s,-30*s+Math.sin(t*6)*2*s);c.lineTo(-21*s,-25*s);c.fill();c.fillStyle="#fff";c.beginPath();c.arc(-40*s,-30*s+Math.sin(t*6)*2*s,2.4*s,0,7);c.fill();c.fillRect(-33*s,-27*s,13*s,3*s);
        c.strokeStyle="#c81e32";c.lineWidth=3.5*s;c.beginPath();c.moveTo(-26*s,-10*s);c.lineTo(-14*s,-12*s);c.stroke();c.restore()}}
    // cabin windows and chimney smoke
    for(const k of this.wn||[]){const a=.78+.16*Math.sin(t*3.1+k.x)+.05*Math.sin(t*11);c.fillStyle=`rgba(255,206,110,${a})`;c.fillRect(k.x,k.y,k.w,k.h);c.strokeStyle="#3a2010";c.lineWidth=2*this.cab.s;c.strokeRect(k.x,k.y,k.w,k.h);c.beginPath();c.moveTo(k.x+k.w/2,k.y);c.lineTo(k.x+k.w/2,k.y+k.h);c.moveTo(k.x,k.y+k.h/2);c.lineTo(k.x+k.w,k.y+k.h/2);c.stroke();c.fillStyle="#f4f8ff";c.fillRect(k.x-2,k.y+k.h,k.w+4,3*this.cab.s)}
    {const s=this.cab.s,x=this.cab.x+33*s,y=this.cab.y-104*s;for(let i=0;i<6;i++){const p=((t*.22+i/6)%1),r=(5+p*16)*s;c.fillStyle=`rgba(220,228,245,${.34*(1-p)})`;c.beginPath();c.arc(x+Math.sin(p*5+i)*10*s+p*26*s,y-p*80*s,r,0,7);c.fill()}}
    // animals on the snow: a fox trots past the trees, a deer walks in front, a rabbit hops the other way
    {const p=(t%33)/33,x=w+60*u-p*(w+120*u);quad(c,x,h*.86,u*.8,-1,t*9,{col:"#d9702a",dark:"#8a3f14",tail:"fox",gait:.7})}
    {const p=((t+9)%41)/41,x=-70*u+p*(w+140*u),stop=Math.sin(t*.5)>.86;quad(c,x,h*.94,u*1.5,1,stop?0:t*5,{col:"#9a6a40",dark:"#5f3d22",antler:"#e6d2ae",gait:stop?0:.5})}
    {const p=((t+4)%23)/23,x=w+40*u-p*(w+80*u),hop=Math.abs(Math.sin(t*4.2)),y=h*.97-hop*16*u,s=u*1.1;c.fillStyle="#d8ccc0";c.beginPath();c.ellipse(x,y-8*s,10*s,7*s,0,0,7);c.fill();c.beginPath();c.arc(x-9*s,y-13*s,5*s,0,7);c.fill();
      c.beginPath();c.ellipse(x-7*s,y-23*s,1.8*s,6.5*s,.25-hop*.3,0,7);c.ellipse(x-10*s,y-23*s,1.8*s,6.5*s,-.05-hop*.3,0,7);c.fill();c.fillStyle="#fff";c.beginPath();c.arc(x+10*s,y-9*s,3*s,0,7);c.fill();c.fillStyle="#2a1a14";c.beginPath();c.arc(x-11*s,y-14*s,.9*s,0,7);c.fill();
      c.strokeStyle="#d8ccc0";c.lineWidth=3*s;c.lineCap="round";c.beginPath();c.moveTo(x+5*s,y-4*s);c.lineTo(x+9*s+hop*5*s,y);c.moveTo(x-5*s,y-4*s);c.lineTo(x-9*s-hop*4*s,y);c.stroke()}
    // frost glinting on the snow field
    for(let i=0;i<18;i++){const a=Math.max(0,Math.sin(t*2.2+i*1.7)),x=(i*211+53)%w,y=h*.86+((i*67)%Math.round(h*.13));c.fillStyle=`rgba(255,255,255,${a*.9})`;c.fillRect(x-.7,y-3*a,1.4,6*a);c.fillRect(x-3*a,y-.7,6*a,1.4)}
    // snow, with a few big crystals
    for(const p of this.s){p.y+=(20+40*p.z)*dt;p.x+=Math.sin(t*.8+p.ph)*12*dt*p.z;if(p.y>h+4){p.y=-4;p.x=rr(0,w)}c.fillStyle=`rgba(255,255,255,${.45+.5*p.z})`;c.beginPath();c.arc(p.x,p.y,1+2.2*p.z,0,7);c.fill()}
    c.strokeStyle="rgba(255,255,255,.85)";c.lineWidth=1.2;c.lineCap="round";for(const f of this.fl){f.y+=f.v*dt;if(f.y>h+12){f.y=-12;f.x=rr(0,w)}const x=f.x+Math.sin(t*.6+f.ph)*26,r=f.s*u,a0=t*.5+f.ph;c.beginPath();for(let k=0;k<6;k++){const a=a0+k*Math.PI/3,cx=Math.cos(a),sy=Math.sin(a);c.moveTo(x,f.y);c.lineTo(x+cx*r,f.y+sy*r);c.moveTo(x+cx*r*.55,f.y+sy*r*.55);c.lineTo(x+Math.cos(a+.6)*r*.82,f.y+Math.sin(a+.6)*r*.82);c.moveTo(x+cx*r*.55,f.y+sy*r*.55);c.lineTo(x+Math.cos(a-.6)*r*.82,f.y+Math.sin(a-.6)*r*.82)}c.stroke()}    for(let i=0;i<7;i++){const sp=40+i*9,x=((i*197+t*14)%(w+80))-40,y=((i*131+t*sp)%(h+80))-40,r=(9+i%3*5)*u,g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,"rgba(255,255,255,.34)");g.addColorStop(1,"rgba(255,255,255,0)");c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
  }};
/* ===== 파도치는 바다: sunset, layered swells with sharp crests and foam, rocks with spray, a lighthouse ===== */
SCENES.ocean={
  init(w,h){
    const u=this.u=uOf(h),R=stRand(17);this.hz=h*.4;
    this.gl=many(4,()=>({x:rr(0,w),y:rr(h*.08,h*.3),v:rr(22,40),ph:rr(0,6)}));this.sp=[];
    this.L=stLayer(w,h,c=>{
      c.fillStyle=skyGrad(c,h,[[0,"#3b4f8a"],[.14,"#8a6aa0"],[.27,"#f08d6c"],[.36,"#ffc98e"],[.4,"#ffe2b4"],[.401,"#2a7fae"],[1,"#0a3454"]]);c.fillRect(0,0,w,h);
      const sx=w*.5,sy=this.hz;let g=c.createRadialGradient(sx,sy,10,sx,sy,330*u);g.addColorStop(0,"rgba(255,246,214,.95)");g.addColorStop(.2,"rgba(255,214,150,.55)");g.addColorStop(1,"rgba(255,190,120,0)");c.fillStyle=g;c.fillRect(0,0,w,this.hz);
      c.fillStyle="#fff3cf";c.beginPath();c.arc(sx,sy,46*u,Math.PI,0);c.fill();
      // clouds lit from below
      for(let i=0;i<6;i++)stCloud(c,R(0,w),R(h*.07,h*.3),R(55,120)*u,R,i%2?"255,196,150":"255,222,190","104,78,130");
      {const hg=c.createLinearGradient(0,this.hz-h*.1,0,this.hz);hg.addColorStop(0,"rgba(255,214,170,0)");hg.addColorStop(1,"rgba(255,214,170,.5)");c.fillStyle=hg;c.fillRect(0,this.hz-h*.1,w,h*.1)}
      // an island with a lighthouse on the horizon
      {const x=w*.84,y=this.hz,s=u;c.fillStyle="#2a2f52";c.beginPath();c.moveTo(x-90*s,y);c.quadraticCurveTo(x-50*s,y-26*s,x-10*s,y-22*s);c.quadraticCurveTo(x+40*s,y-34*s,x+100*s,y);c.fill();
        c.fillStyle="#e9e4d8";c.beginPath();c.moveTo(x+26*s,y-28*s);c.lineTo(x+30*s,y-74*s);c.lineTo(x+40*s,y-74*s);c.lineTo(x+44*s,y-28*s);c.fill();c.fillStyle="#c8323e";c.fillRect(x+28.4*s,y-56*s,13.2*s,8*s);c.fillRect(x+27.2*s,y-40*s,15.6*s,7*s);
        c.fillStyle="#2a2f52";c.fillRect(x+28*s,y-82*s,14*s,8*s);c.beginPath();c.moveTo(x+26*s,y-82*s);c.lineTo(x+35*s,y-92*s);c.lineTo(x+44*s,y-82*s);c.fill();this.lh={x:x+35*s,y:y-78*s}}
    });
  },
  draw(c,t,dt,w,h){
    const u=this.u,hz=this.hz;c.drawImage(this.L,0,0,w,h);
    // the lighthouse beam
    {const a=t*.7,k=Math.cos(a);if(Math.abs(k)>.15){const len=(260+120*Math.abs(k))*u,dir=k>0?1:-1;const g=c.createLinearGradient(this.lh.x,0,this.lh.x+dir*len,0);g.addColorStop(0,`rgba(255,246,200,${.5*Math.abs(k)})`);g.addColorStop(1,"rgba(255,246,200,0)");c.fillStyle=g;c.beginPath();c.moveTo(this.lh.x,this.lh.y);c.lineTo(this.lh.x+dir*len,this.lh.y-26*u);c.lineTo(this.lh.x+dir*len,this.lh.y+26*u);c.fill()}
      c.fillStyle=`rgba(255,250,210,${.6+.4*Math.abs(k)})`;c.beginPath();c.arc(this.lh.x,this.lh.y,3.4*u,0,7);c.fill()}
    // gulls
    for(const g of this.gl){g.x+=g.v*dt;if(g.x>w+40)g.x=-40;const y=g.y+Math.sin(t+g.ph)*8,fl=Math.sin(t*6+g.ph)*5*u;c.strokeStyle="rgba(40,40,70,.8)";c.lineWidth=2*u;c.lineCap="round";c.beginPath();c.moveTo(g.x-11*u,y+fl);c.quadraticCurveTo(g.x-5*u,y-5*u,g.x,y);c.quadraticCurveTo(g.x+5*u,y-5*u,g.x+11*u,y+fl);c.stroke()}
    // the sun's glitter on the water
    for(let i=0;i<34;i++){const yy=hz+4+i*i*.42*u,x=w*.5+Math.sin(i*7.1+t*.9)*(14+i*3.2)*u,wd=(26-i*.4)*u*(.6+.4*Math.sin(t*3+i*2.1));if(yy>h)break;c.fillStyle=`rgba(255,238,190,${Math.max(.06,.6-i*.016)})`;c.fillRect(x-wd/2,yy,wd,1.6+i*.05)}
    // a sailboat far out
    {const bx=((t*11)%(w+160))-80,by=hz+h*.035+Math.sin(t*1.2)*2*u,s=u*.9,tl=Math.sin(t*1.1)*.05;c.save();c.translate(bx,by);c.rotate(tl);c.fillStyle="#5a3520";c.beginPath();c.moveTo(-22*s,0);c.lineTo(24*s,0);c.lineTo(16*s,9*s);c.lineTo(-16*s,9*s);c.fill();c.strokeStyle="#3a2414";c.lineWidth=1.6*s;c.beginPath();c.moveTo(0,0);c.lineTo(0,-42*s);c.stroke();c.fillStyle="#fff7ea";c.beginPath();c.moveTo(2*s,-40*s);c.quadraticCurveTo(26*s,-22*s,22*s,-3*s);c.lineTo(2*s,-3*s);c.fill();c.fillStyle="#f0d9c0";c.beginPath();c.moveTo(-2*s,-36*s);c.lineTo(-16*s,-3*s);c.lineTo(-2*s,-3*s);c.fill();c.restore()}
    // swells: each crest is sharpened, lit along the top and capped with foam where it peaks
    const NL=7;
    for(let L=0;L<NL;L++){const y0=hz+h*(.03+L*L*.0122+L*.02),A=(3.5+L*L*1.4)*u,len=(24+L*13)*u,sp=.7+L*.22,off=L*1.9,pts=[];
      // sharp crests, long flat troughs; sets of bigger and smaller waves along each line
      for(let x=-12;x<=w+12;x+=8){const th=x/len-t*sp+off+Math.sin(x/(len*4.3)+L*1.3)*1.1,s=Math.sin(th),env=.5+.5*Math.sin(x/(len*5.7)+t*.21+L*2.2),cr=s>0?Math.pow(s,1.9):s*.3;pts.push([x,y0-A*cr*(.35+.65*env)+Math.sin(x/(len*2.9)+t*.3+L*2)*A*.25,s*(.4+.6*env)])}
      const g=c.createLinearGradient(0,y0-A,0,y0+A*1.6+46*u);g.addColorStop(0,`hsl(${188+L*2},${62+L*2}%,${60-L*3.4}%)`);g.addColorStop(.3,`hsl(${197+L*2},66%,${42-L*2.6}%)`);g.addColorStop(1,`hsl(${207+L},72%,${25-L*1.6}%)`);
      c.fillStyle=g;c.beginPath();c.moveTo(-12,h);for(const p of pts)c.lineTo(p[0],p[1]);c.lineTo(w+12,h);c.fill();
      c.strokeStyle=`rgba(210,245,255,${.2+L*.035})`;c.lineWidth=1+L*.25;c.beginPath();for(const p of pts)c.lineTo(p[0],p[1]);c.stroke();
      // foam: a ragged white cap on each crest
      c.fillStyle=`rgba(255,255,255,${.66+L*.045})`;let seg=null;const flush=()=>{if(seg&&seg.length>1){c.beginPath();c.moveTo(seg[0][0],seg[0][1]);for(const p of seg)c.lineTo(p[0],p[1]-1);for(let i=seg.length-1;i>=0;i--){const p=seg[i],k=i/(seg.length-1);c.lineTo(p[0],p[1]+(1.6+L*1.5)*u*Math.sin(k*Math.PI)*(.65+.5*Math.sin(p[0]*.37+L+t*2)))}c.fill()}seg=null};
      for(const p of pts){if(p[2]>.55)(seg=seg||[]).push(p);else flush()}flush();
      // streaks of foam sliding down the back of the swell
      if(L>=1){c.fillStyle=`rgba(255,255,255,${.14+L*.03})`;const n=8+L*4;for(let i=0;i<n;i++){const x=((i*131.7+L*57+t*(8+L*5))%(w+40))-20,p=pts[Math.max(0,Math.min(pts.length-1,Math.round((x+12)/8)))];c.beginPath();c.ellipse(x,p[1]+(5+((i*7)%5)*3.2+L*2.2)*u,(5+L*2.4)*u*(.6+((i*13)%7)/9),(.8+L*.22)*u,0,0,7);c.fill()}}
      // rocks stand in the fifth swell and throw spray when a crest hits them
      if(L===4){const rx=w*(w<700?.14:.12),ry=y0+10*u,s=u*1.1;const hit=Math.sin(rx/len-t*sp+off+.4);
        if(hit>.9&&this.sp.length<70)for(let k=0;k<5;k++)this.sp.push({x:rx+rr(-34,24)*s,y:ry-rr(8,30)*s,vx:rr(-50,50)*s,vy:rr(-170,-70)*s,l:1});
        c.fillStyle="#262c44";c.beginPath();c.moveTo(rx-70*s,ry+30*s);c.lineTo(rx-52*s,ry-18*s);c.lineTo(rx-26*s,ry-44*s);c.lineTo(rx+4*s,ry-30*s);c.lineTo(rx+22*s,ry-52*s);c.lineTo(rx+50*s,ry-14*s);c.lineTo(rx+72*s,ry+30*s);c.fill();
        c.fillStyle="#3a4466";c.beginPath();c.moveTo(rx-26*s,ry-44*s);c.lineTo(rx+4*s,ry-30*s);c.lineTo(rx-8*s,ry+6*s);c.lineTo(rx-40*s,ry-6*s);c.fill();c.beginPath();c.moveTo(rx+22*s,ry-52*s);c.lineTo(rx+50*s,ry-14*s);c.lineTo(rx+28*s,ry-8*s);c.fill();
        c.fillStyle="rgba(255,255,255,.75)";for(let k=0;k<9;k++){c.beginPath();c.ellipse(rx-66*s+k*17*s,ry+22*s+Math.sin(t*3+k)*3*s,11*s,4*s,0,0,7);c.fill()}
        this.sp=this.sp.filter(p=>(p.l-=dt*.9)>0);for(const p of this.sp){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=260*s*dt;c.fillStyle=`rgba(255,255,255,${p.l*.85})`;c.beginPath();c.arc(p.x,p.y,(1.4+p.l*2.2)*s,0,7);c.fill()}}
    }
  }};
/* ===== 햇살 비치는 바닷속: a sunken ship, corals of many kinds, a turtle, jellyfish, a ray, a shark, schools of fish ===== */
SCENES.deep={
  init(w,h){
    const u=this.u=uOf(h),R=stRand(97),A=area(w,h);
    this.bub=many(Math.round(26*A),()=>({x:rr(0,w),y:rr(0,h),r:rr(1.5,5),v:rr(20,50),ph:rr(0,6)}));this.dust=many(60,()=>({x:rr(0,w),y:rr(0,h),r:rr(.5,1.4)}));
    const kinds=["clown","tang","angel","butter","clown","tang","angel","butter"];this.fish=many(Math.round(7*A)+3,i=>({k:kinds[i%8],x:rr(0,w),y:rr(h*.28,h*.78),v:rr(18,44)*(Math.random()<.5?-1:1),s:rr(.75,1.25),ph:rr(0,6)}));
    this.school=many(16,i=>({dx:rr(-70,70),dy:rr(-26,26),ph:rr(0,6)}));
    this.jel=many(w<700?2:3,i=>({x:w*(.16+i*.3)+rr(-30,30),y:rr(h*.2,h*.5),ph:rr(0,6),s:rr(.8,1.2),c:["255,150,200","190,160,255","150,220,255"][i%3]}));
    this.kelp=many(Math.max(5,Math.round(w/(150*u))),i=>({x:R(0,w),len:R(120,260)*u,ph:R(0,6),c:i%2?"#2e8b57":"#3a9c5f"}));
    this.ship={x:w*(w<700?.62:.63),y:h*.9,s:u*(w<700?.72:1.15)};this.an=[{x:w*.22,y:h*.93},{x:w*.9,y:h*.94}];
    this.L=stLayer(w,h,c=>{
      c.fillStyle=skyGrad(c,h,[[0,"#6fd8f2"],[.2,"#1f97c6"],[.62,"#0b547f"],[1,"#052a45"]]);c.fillRect(0,0,w,h);
      // far rocks in the blue
      c.fillStyle="rgba(8,50,80,.55)";c.beginPath();c.moveTo(0,h);for(let x=0;x<=w+40;x+=40)c.lineTo(x,h*.72-Math.abs(Math.sin(x/170+1))*h*.14-Math.sin(x/53)*10);c.lineTo(w,h);c.fill();
      c.fillStyle="rgba(6,40,66,.7)";c.beginPath();c.moveTo(0,h);for(let x=0;x<=w+40;x+=30)c.lineTo(x,h*.8-Math.abs(Math.sin(x/120+2.4))*h*.08-Math.sin(x/37)*6);c.lineTo(w,h);c.fill();
      {const dg=c.createLinearGradient(0,h*.35,0,h);dg.addColorStop(0,"rgba(4,30,56,0)");dg.addColorStop(1,"rgba(4,30,56,.38)");c.fillStyle=dg;c.fillRect(0,h*.35,w,h*.65)}
      // sand with ripples
      const sg=c.createLinearGradient(0,h*.86,0,h);sg.addColorStop(0,"#d9c08a");sg.addColorStop(1,"#a88f5e");c.fillStyle=sg;c.beginPath();c.moveTo(0,h);for(let x=0;x<=w+20;x+=20)c.lineTo(x,h*.9+Math.sin(x/120)*10);c.lineTo(w,h);c.fill();
      c.strokeStyle="rgba(120,95,50,.35)";c.lineWidth=1.2;for(let r=0;r<5;r++){c.beginPath();for(let x=0;x<=w;x+=14)c.lineTo(x,h*.925+r*h*.016+Math.sin(x/46+r*1.7)*3);c.stroke()}
      // the sunken ship, heeled over and half buried
      {const s=this.ship.s,x=this.ship.x,y=this.ship.y;c.save();c.translate(x,y);c.rotate(-.13);
        c.strokeStyle="#3a2414";c.lineWidth=7*s;c.lineCap="round";c.beginPath();c.moveTo(-30*s,-70*s);c.lineTo(-52*s,-200*s);c.stroke();c.lineWidth=4*s;c.beginPath();c.moveTo(-70*s,-150*s);c.lineTo(-22*s,-166*s);c.stroke();
        c.beginPath();c.moveTo(70*s,-66*s);c.lineTo(84*s,-128*s);c.lineTo(112*s,-104*s);c.stroke();
        c.fillStyle="rgba(214,200,170,.5)";c.beginPath();c.moveTo(-68*s,-150*s);c.quadraticCurveTo(-58*s,-120*s,-74*s,-96*s);c.lineTo(-60*s,-100*s);c.quadraticCurveTo(-48*s,-112*s,-40*s,-98*s);c.lineTo(-30*s,-158*s);c.fill();
        c.fillStyle="#3a2414";c.fillRect(-64*s,-214*s,24*s,12*s);
        const hg=c.createLinearGradient(0,-80*s,0,20*s);hg.addColorStop(0,"#6b4426");hg.addColorStop(1,"#3a2212");c.fillStyle=hg;c.beginPath();c.moveTo(-170*s,-78*s);c.lineTo(-128*s,-70*s);c.lineTo(-110*s,-58*s);c.lineTo(-84*s,-72*s);c.lineTo(-20*s,-70*s);c.lineTo(0,-52*s);c.lineTo(24*s,-68*s);c.lineTo(118*s,-70*s);c.lineTo(170*s,-104*s);c.lineTo(184*s,-100*s);c.quadraticCurveTo(160*s,-10*s,96*s,14*s);c.lineTo(-104*s,14*s);c.quadraticCurveTo(-158*s,0,-170*s,-78*s);c.fill();
        c.strokeStyle="rgba(30,16,6,.6)";c.lineWidth=1.3*s;for(let k=1;k<6;k++){c.beginPath();c.moveTo(-164*s+k*5*s,-70*s+k*14*s);c.quadraticCurveTo(0,-62*s+k*17*s,170*s-k*14*s,-92*s+k*17*s);c.stroke()}
        for(let k=0;k<9;k++){c.beginPath();c.moveTo(-140*s+k*36*s,-70*s);c.lineTo(-136*s+k*34*s,10*s);c.stroke()}
        // a hole with the ribs showing
        c.fillStyle="#150b05";c.beginPath();c.moveTo(-12*s,-42*s);c.lineTo(34*s,-48*s);c.lineTo(54*s,-22*s);c.lineTo(30*s,-2*s);c.lineTo(-6*s,-8*s);c.lineTo(-22*s,-24*s);c.fill();c.strokeStyle="#7d5230";c.lineWidth=3*s;for(let k=0;k<4;k++){c.beginPath();c.moveTo(-6*s+k*14*s,-44*s);c.quadraticCurveTo(-12*s+k*14*s,-24*s,-2*s+k*13*s,-5*s);c.stroke()}
        for(let k=0;k<3;k++){const px=-120*s+k*34*s,py=-40*s+k*3*s;c.fillStyle="#150b05";c.beginPath();c.arc(px,py,7*s,0,7);c.fill();c.strokeStyle="#b08a3a";c.lineWidth=2*s;c.stroke()}
        c.fillStyle="#7d5230";c.fillRect(120*s,-108*s,60*s,7*s);c.strokeStyle="#7d5230";c.lineWidth=3*s;for(let k=0;k<5;k++){c.beginPath();c.moveTo(126*s+k*12*s,-104*s);c.lineTo(124*s+k*12*s,-86*s);c.stroke()}
        // weed and barnacles on the planks
        for(let k=0;k<26;k++){const px=R(-150,150)*s,py=R(-60,6)*s;c.fillStyle=`rgba(${R(40,70)},${R(120,160)},${R(70,100)},.55)`;c.beginPath();c.ellipse(px,py,R(4,12)*s,R(2,5)*s,R(0,3),0,7);c.fill()}
        c.restore();
        // anchor and chain, a chest of gold
        const ax=x-190*s,ay=y+2*s;c.strokeStyle="#5d6470";c.lineWidth=5*s;c.lineCap="round";c.beginPath();c.moveTo(ax,ay-58*s);c.lineTo(ax+8*s,ay-4*s);c.moveTo(ax-18*s,ay-22*s);c.quadraticCurveTo(ax+10*s,ay+12*s,ax+34*s,ay-16*s);c.moveTo(ax-10*s,ay-46*s);c.lineTo(ax+10*s,ay-48*s);c.stroke();c.lineWidth=2.4*s;c.beginPath();c.arc(ax-1*s,ay-64*s,6*s,0,7);c.stroke();
        c.setLineDash([5*s,4*s]);c.beginPath();c.moveTo(ax+2*s,ay-70*s);c.quadraticCurveTo(ax+50*s,ay-110*s,x-150*s,y-66*s);c.stroke();c.setLineDash([]);
        const cx=x+150*s,cy=y+16*s;this.chest={x:cx,y:cy-22*s,s};c.fillStyle="#f2c744";for(let k=0;k<14;k++){c.beginPath();c.ellipse(cx+R(-30,30)*s,cy-20*s+R(-6,6)*s,5*s,2.4*s,0,0,7);c.fill()}
        c.fillStyle="#6b3d1c";c.fillRect(cx-26*s,cy-20*s,52*s,24*s);c.fillStyle="#b08a3a";c.fillRect(cx-26*s,cy-12*s,52*s,3*s);c.fillRect(cx-3*s,cy-20*s,6*s,24*s);
        c.save();c.translate(cx-26*s,cy-20*s);c.rotate(-.75);c.fillStyle="#7d4a24";c.beginPath();c.moveTo(0,0);c.lineTo(52*s,0);c.quadraticCurveTo(52*s,-18*s,26*s,-18*s);c.quadraticCurveTo(0,-18*s,0,0);c.fill();c.fillStyle="#b08a3a";c.fillRect(22*s,-18*s,6*s,18*s);c.restore();
        for(let k=0;k<9;k++){c.fillStyle=k%3===0?"#ff6b9a":k%3===1?"#7fe0ff":"#f6dc6a";c.beginPath();c.arc(cx-20*s+k*5*s,cy-23*s-Math.sin(k*1.3)*3*s,2.4*s,0,7);c.fill()}}
      // rocks
      for(let i=0;i<7;i++){const x=R(0,w),y=h*.93+R(0,30)*u,r=R(12,30)*u;c.fillStyle=`rgb(${Math.round(R(60,90))},${Math.round(R(80,105))},${Math.round(R(110,130))})`;c.beginPath();c.ellipse(x,y,r*1.4,r*.8,0,Math.PI,0);c.fill()}
      // corals: branching, brain, tubes, fans
      const N=Math.max(6,Math.round(w/(130*u)));for(let i=0;i<N;i++){const x=w*(i+.5)/N+R(-30,30)*u,y=h*.94+R(-6,16)*u,s=R(.8,1.3)*u,k=i%4;if(Math.abs(x-this.ship.x)<150*this.ship.s&&k!==1)continue;
        if(k===0){c.strokeStyle=["#ff7a9c","#ff9a5c","#ffd25c"][i%3];c.lineCap="round";stBranch(c,stRand(100+i),x,y,-1.57,30*s,7*s,4,[],.1)}
        else if(k===1){const g=c.createRadialGradient(x-6*s,y-18*s,2,x,y-8*s,30*s);g.addColorStop(0,"#ffb3c6");g.addColorStop(1,"#c85a7c");c.fillStyle=g;c.beginPath();c.ellipse(x,y,30*s,24*s,0,Math.PI,0);c.fill();c.strokeStyle="rgba(120,30,60,.5)";c.lineWidth=1.5*s;for(let r=0;r<4;r++){c.beginPath();for(let q=0;q<=10;q++){const a=Math.PI+q/10*Math.PI,rr2=(26-r*6)*s+Math.sin(q*2.6+r)*2.4*s;c.lineTo(x+Math.cos(a)*rr2,y+Math.sin(a)*rr2*.8)}c.stroke()}}
        else if(k===2){for(let q=0;q<5;q++){const tx=x+(q-2)*9*s,th=(26+((q*7)%5)*9)*s,col=["#b07aff","#ffd25c","#7fe0c8"][i%3];c.fillStyle=col;rrect(c,tx-4.5*s,y-th,9*s,th,4*s);c.fill();c.fillStyle="rgba(20,10,40,.55)";c.beginPath();c.ellipse(tx,y-th+2*s,3.2*s,1.8*s,0,0,7);c.fill()}}
        else{c.strokeStyle="#e0484e";c.lineWidth=1.3*s;c.lineCap="round";for(let q=0;q<13;q++){const a=-Math.PI*.9+q/12*Math.PI*.8;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(a)*20*s,y+Math.sin(a)*26*s,x+Math.cos(a)*36*s,y+Math.sin(a)*48*s);c.stroke()}c.strokeStyle="rgba(224,72,78,.5)";for(let r=1;r<4;r++){c.beginPath();c.arc(x,y,r*13*s,-Math.PI*.9,-Math.PI*.1);c.stroke()}}}
      // starfish and shells
      for(let i=0;i<5;i++){const x=R(0,w),y=h*.955+R(0,24)*u,s=R(6,10)*u,rot=R(0,6);c.fillStyle=i%2?"#ff8a5c":"#ffb35c";c.beginPath();for(let k=0;k<10;k++){const a=rot+k*Math.PI/5,r=k%2?s*.42:s;c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r*.7)}c.fill()}
      for(let i=0;i<4;i++){const x=R(0,w),y=h*.965+R(0,18)*u,s=R(5,8)*u;c.fillStyle="#f6e6d2";c.beginPath();c.arc(x,y,s,Math.PI,0);c.fill();c.strokeStyle="rgba(150,110,80,.6)";c.lineWidth=.8;for(let k=1;k<5;k++){c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(Math.PI+k*Math.PI/5)*s,y+Math.sin(Math.PI+k*Math.PI/5)*s);c.stroke()}}
    });
  },
  fishDraw(c,k,s,t,ph){
    const wg=Math.sin(t*10+ph)*.3;
    if(k==="clown"){c.fillStyle="#ff7a1c";c.beginPath();c.ellipse(0,0,15*s,8.5*s,0,0,7);c.fill();c.beginPath();c.moveTo(-12*s,0);c.lineTo(-22*s,-8*s+wg*8*s);c.lineTo(-22*s,8*s+wg*8*s);c.fill();c.fillStyle="#fff";for(const x of [-7,1.5,9]){c.beginPath();c.ellipse(x*s,0,1.9*s,(8-Math.abs(x)*.28)*s,0,0,7);c.fill()}c.fillStyle="#ff7a1c";c.beginPath();c.ellipse(-1*s,-8*s,6*s,3*s,0,Math.PI,0);c.fill()}
    else if(k==="tang"){c.fillStyle="#2a6fe0";c.beginPath();c.ellipse(0,0,16*s,10*s,0,0,7);c.fill();c.fillStyle="#122a66";c.beginPath();c.moveTo(8*s,-5*s);c.quadraticCurveTo(-6*s,-9*s,-12*s,-2*s);c.quadraticCurveTo(-2*s,-3*s,4*s,2*s);c.fill();c.fillStyle="#ffd43a";c.beginPath();c.moveTo(-13*s,0);c.lineTo(-23*s,-8*s+wg*8*s);c.lineTo(-23*s,8*s+wg*8*s);c.fill()}
    else if(k==="angel"){c.fillStyle="#ffd95a";c.beginPath();c.moveTo(14*s,0);c.quadraticCurveTo(2*s,-10*s,-4*s,-24*s);c.quadraticCurveTo(-6*s,-8*s,-12*s,0);c.quadraticCurveTo(-6*s,8*s,-4*s,24*s);c.quadraticCurveTo(2*s,10*s,14*s,0);c.fill();c.fillStyle="#1c1c2a";for(const x of [6,0,-6]){c.fillRect(x*s-1*s,-9*s,2*s,18*s)}c.fillStyle="#ffd95a";c.beginPath();c.moveTo(-11*s,0);c.lineTo(-19*s,-6*s+wg*6*s);c.lineTo(-19*s,6*s+wg*6*s);c.fill()}
    else{c.fillStyle="#fff2a8";c.beginPath();c.ellipse(0,0,13*s,10*s,0,0,7);c.fill();c.fillStyle="#f29b1c";c.beginPath();c.ellipse(-3*s,0,5*s,9.4*s,0,0,7);c.fill();c.fillStyle="#1c1c2a";c.fillRect(6*s,-7*s,2.4*s,14*s);c.fillStyle="#fff2a8";c.beginPath();c.moveTo(-11*s,0);c.lineTo(-19*s,-6*s+wg*6*s);c.lineTo(-19*s,6*s+wg*6*s);c.fill()}
    c.fillStyle="#fff";c.beginPath();c.arc(9.5*s,-2.4*s,2.2*s,0,7);c.fill();c.fillStyle="#12202e";c.beginPath();c.arc(10*s,-2.4*s,1.1*s,0,7);c.fill();
  },
  draw(c,t,dt,w,h){
    const u=this.u;c.drawImage(this.L,0,0,w,h);
    c.strokeStyle="rgba(255,255,255,.35)";c.lineWidth=2;for(let k=0;k<3;k++){c.beginPath();for(let x=0;x<=w;x+=12)c.lineTo(x,8+k*7+Math.sin(x/40+t*2+k)*3);c.stroke()}
    // far away: a shark and a ray, only shapes in the blue
    {const p=(t%47)/47,x=w+200*u-p*(w+400*u),y=h*.3+Math.sin(t*.4)*20*u,s=u*1.5,wg=Math.sin(t*3)*6*s;c.fillStyle="rgba(6,40,70,.42)";c.beginPath();c.moveTo(x-70*s,y);c.quadraticCurveTo(x-30*s,y-17*s,x+40*s,y-6*s);c.lineTo(x+78*s,y-22*s+wg);c.lineTo(x+66*s,y+wg*.4);c.lineTo(x+80*s,y+16*s+wg);c.lineTo(x+40*s,y+5*s);c.quadraticCurveTo(x-30*s,y+13*s,x-70*s,y);c.fill();c.beginPath();c.moveTo(x-14*s,y-13*s);c.lineTo(x+2*s,y-36*s);c.lineTo(x+12*s,y-11*s);c.fill();c.beginPath();c.moveTo(x-26*s,y+8*s);c.lineTo(x-12*s,y+26*s);c.lineTo(x-4*s,y+9*s);c.fill()}
    {const p=((t+20)%58)/58,x=-220*u+p*(w+440*u),y=h*.2+Math.sin(t*.5+2)*26*u,s=u*1.3,fl=Math.sin(t*1.8)*18*s;c.fillStyle="rgba(8,46,78,.4)";c.beginPath();c.moveTo(x+46*s,y);c.quadraticCurveTo(x+10*s,y-14*s,x-10*s,y-46*s+fl);c.quadraticCurveTo(x-22*s,y-8*s,x-44*s,y);c.quadraticCurveTo(x-22*s,y+8*s,x-10*s,y+46*s-fl);c.quadraticCurveTo(x+10*s,y+14*s,x+46*s,y);c.fill();c.strokeStyle="rgba(8,46,78,.4)";c.lineWidth=2*s;c.beginPath();c.moveTo(x-44*s,y);c.quadraticCurveTo(x-80*s,y+Math.sin(t*2)*8*s,x-112*s,y+Math.sin(t*2+1)*12*s);c.stroke()}
    {c.save();c.globalCompositeOperation="lighter";c.lineWidth=1.6;for(let k=0;k<7;k++){const y=h*(.9+k*.016);c.strokeStyle=`rgba(210,245,255,${.1+.05*Math.sin(t*1.3+k)})`;c.beginPath();for(let x=0;x<=w;x+=14)c.lineTo(x,y+Math.sin(x/38+t*1.4+k*1.9)*4+Math.sin(x/17-t*.9+k)*2);c.stroke()}c.restore()}
    // shafts of sunlight
    c.save();c.globalCompositeOperation="lighter";for(let i=0;i<7;i++){const x0=w*(.05+i*.15)+Math.sin(t*.4+i)*40,a=.06+.04*Math.sin(t*.9+i*1.3);const g=c.createLinearGradient(0,0,0,h*.9);g.addColorStop(0,`rgba(255,255,220,${a*2})`);g.addColorStop(1,"rgba(255,255,220,0)");c.fillStyle=g;c.beginPath();c.moveTo(x0,0);c.lineTo(x0+50,0);c.lineTo(x0+170+Math.sin(t*.3+i)*30,h*.9);c.lineTo(x0+40+Math.sin(t*.3+i)*30,h*.9);c.fill()}c.restore();
    for(const d of this.dust){c.fillStyle="rgba(255,255,255,.25)";c.fillRect((d.x+t*3)%w,(d.y+Math.sin(t+d.x)*4)%h,d.r,d.r)}
    // kelp with blades
    for(const k of this.kelp){const base=h*.95,n=10;c.strokeStyle=k.c;c.lineWidth=4*u;c.lineCap="round";c.beginPath();c.moveTo(k.x,base);const pts=[];for(let i=1;i<=n;i++){const px=k.x+Math.sin(t*1.1+i*.55+k.ph)*i*2.4*u,py=base-k.len*i/n;pts.push([px,py]);c.lineTo(px,py)}c.stroke();c.fillStyle=k.c;for(let i=1;i<pts.length;i+=1){const [px,py]=pts[i],d=i%2?1:-1,a=Math.sin(t*1.3+i+k.ph)*.3;c.save();c.translate(px,py);c.rotate(d*(.9+a));c.beginPath();c.ellipse(0,-11*u,3.4*u,12*u,0,0,7);c.fill();c.restore()}}
    // anemones with a clownfish each
    for(const a of this.an){for(let k=0;k<11;k++){const ang=-Math.PI/2+(k-5)*.2+Math.sin(t*1.6+k)*.14,len=(26+(k%3)*6)*u;c.strokeStyle=k%2?"#ff8fb8":"#ffb3d0";c.lineWidth=4.5*u;c.lineCap="round";c.beginPath();c.moveTo(a.x+(k-5)*3*u,a.y);c.quadraticCurveTo(a.x+(k-5)*4*u+Math.cos(ang)*len*.5,a.y+Math.sin(ang)*len*.6,a.x+(k-5)*3*u+Math.cos(ang)*len,a.y+Math.sin(ang)*len);c.stroke();c.fillStyle="#fff0f6";c.beginPath();c.arc(a.x+(k-5)*3*u+Math.cos(ang)*len,a.y+Math.sin(ang)*len,2.4*u,0,7);c.fill()}
      const fx=a.x+Math.sin(t*.9+a.x)*26*u,fy=a.y-46*u+Math.sin(t*1.7+a.x)*8*u,d=Math.cos(t*.9+a.x)>0?1:-1;c.save();c.translate(fx,fy);c.scale(d,1);this.fishDraw(c,"clown",u*.8,t,a.x);c.restore()}
    // a school keeps together and turns as one
    {const cx=w*.5+Math.sin(t*.21)*w*.36,cy=h*.42+Math.sin(t*.33+1)*h*.13,d=Math.cos(t*.21)>0?1:-1;for(const f of this.school){const x=cx+f.dx*u+Math.sin(t*1.4+f.ph)*8*u,y=cy+f.dy*u+Math.cos(t*1.7+f.ph)*5*u,s=u*.5,wg=Math.sin(t*12+f.ph)*3*s;c.fillStyle="#bfe9ff";c.beginPath();c.ellipse(x,y,11*s,4*s,0,0,7);c.fill();c.beginPath();c.moveTo(x-d*9*s,y);c.lineTo(x-d*17*s,y-5*s+wg);c.lineTo(x-d*17*s,y+5*s+wg);c.fill();c.fillStyle="rgba(20,60,100,.7)";c.fillRect(x+d*5*s,y-1.6*s,1.8*s,1.8*s)}}
    for(const f of this.fish){f.x+=f.v*dt;if(f.x>w+60)f.x=-60;if(f.x<-60)f.x=w+60;const y=f.y+Math.sin(t*1.5+f.ph)*10;c.save();c.translate(f.x,y);c.scale(f.v>0?1:-1,1);this.fishDraw(c,f.k,f.s*u,t,f.ph);c.restore()}
    // the turtle
    {const p=((t+6)%52)/52,x=-120*u+p*(w+240*u),y=h*.34+Math.sin(t*.6)*30*u,s=u*1.25,fl=Math.sin(t*2.2);c.save();c.translate(x,y);c.rotate(Math.sin(t*.6)*.08);
      c.fillStyle="#6fae5a";c.save();c.translate(16*s,-8*s);c.rotate(-.7+fl*.5);c.beginPath();c.ellipse(10*s,0,20*s,6*s,0,0,7);c.fill();c.restore();c.save();c.translate(14*s,8*s);c.rotate(.6-fl*.4);c.beginPath();c.ellipse(9*s,0,17*s,5.5*s,0,0,7);c.fill();c.restore();
      c.save();c.translate(-20*s,6*s);c.rotate(2.5+fl*.3);c.beginPath();c.ellipse(6*s,0,11*s,4.5*s,0,0,7);c.fill();c.restore();c.beginPath();c.ellipse(36*s,-2*s,9.5*s,7*s,0,0,7);c.fill();c.fillStyle="#1c2a1c";c.beginPath();c.arc(40*s,-4*s,1.5*s,0,7);c.fill();
      const g=c.createRadialGradient(-2*s,-6*s,2,0,0,30*s);g.addColorStop(0,"#5f8f3a");g.addColorStop(1,"#2f5a26");c.fillStyle=g;c.beginPath();c.ellipse(0,0,29*s,19*s,0,0,7);c.fill();
      c.strokeStyle="rgba(210,235,160,.55)";c.lineWidth=1.3*s;c.beginPath();c.ellipse(0,0,13*s,8*s,0,0,7);c.stroke();for(let k=0;k<6;k++){const a=k*Math.PI/3;c.beginPath();c.moveTo(Math.cos(a)*13*s,Math.sin(a)*8*s);c.lineTo(Math.cos(a)*28*s,Math.sin(a)*18*s);c.stroke()}c.restore()}
    // jellyfish
    for(const j of this.jel){const pulse=.5+.5*Math.sin(t*2+j.ph),s=j.s*u,x=j.x+Math.sin(t*.3+j.ph)*30*u,y=j.y+Math.sin(t*.45+j.ph)*h*.12-pulse*6*u,bw=(26-pulse*4)*s,bh=(20+pulse*4)*s;
      const g=c.createRadialGradient(x,y,2,x,y,bw*2.4);g.addColorStop(0,`rgba(${j.c},.22)`);g.addColorStop(1,`rgba(${j.c},0)`);c.fillStyle=g;c.fillRect(x-bw*2.4,y-bw*2.4,bw*4.8,bw*4.8);
      c.strokeStyle=`rgba(${j.c},.55)`;c.lineWidth=1.5*s;c.lineCap="round";for(let k=0;k<7;k++){const tx=x+(k-3)*bw*.26;c.beginPath();c.moveTo(tx,y);for(let q=1;q<=8;q++)c.lineTo(tx+Math.sin(t*2.4+q*.8+k+j.ph)*(3+q*.7)*s,y+q*(7+pulse*2)*s);c.stroke()}
      c.fillStyle=`rgba(${j.c},.62)`;c.beginPath();c.moveTo(x-bw,y);c.quadraticCurveTo(x-bw,y-bh*1.5,x,y-bh*1.5);c.quadraticCurveTo(x+bw,y-bh*1.5,x+bw,y);for(let k=0;k<5;k++){const xx=x+bw-k*bw*.4;c.quadraticCurveTo(xx-bw*.2,y+5*s,xx-bw*.4,y)}c.fill();
      c.fillStyle="rgba(255,255,255,.45)";c.beginPath();c.ellipse(x-bw*.3,y-bh*.9,bw*.26,bh*.34,-.4,0,7);c.fill()}
    // a crab on the sand
    {const p=(t%30)/30,x=p<.5?w*.1+p*2*w*.5:w*.6-(p-.5)*2*w*.5,y=h*.965,s=u,st=Math.sin(t*12);c.strokeStyle="#c8322a";c.lineWidth=2.2*s;c.lineCap="round";for(let k=0;k<3;k++)for(const d of [-1,1]){c.beginPath();c.moveTo(x+d*8*s,y);c.lineTo(x+d*(15+k*3)*s,y-4*s+(k%2?st:-st)*2*s);c.lineTo(x+d*(19+k*3)*s,y+5*s);c.stroke()}
      c.fillStyle="#e0483a";c.beginPath();c.ellipse(x,y-2*s,12*s,7.5*s,0,0,7);c.fill();for(const d of [-1,1]){c.beginPath();c.moveTo(x+d*9*s,y-6*s);c.lineTo(x+d*17*s,y-13*s);c.stroke();c.beginPath();c.arc(x+d*19*s,y-15*s,4*s,0,7);c.fill();c.fillStyle="#fff";c.beginPath();c.arc(x+d*4*s,y-10*s,2.2*s,0,7);c.fill();c.fillStyle="#1a1a1a";c.beginPath();c.arc(x+d*4*s,y-10.4*s,1*s,0,7);c.fill();c.fillStyle="#e0483a"}}
    // gold glints, and bubbles (a steady stream from the chest)
    if(this.chest)for(let i=0;i<5;i++){const a=Math.max(0,Math.sin(t*3.3+i*1.7)),x=this.chest.x+(i-2)*11*this.chest.s,y=this.chest.y-Math.sin(i*2)*4*this.chest.s;c.fillStyle=`rgba(255,250,200,${a})`;c.fillRect(x-.8,y-5*a,1.6,10*a);c.fillRect(x-5*a,y-.8,10*a,1.6)}
    c.strokeStyle="rgba(255,255,255,.55)";c.lineWidth=1;
    if(this.chest)for(let i=0;i<6;i++){const p=((t*.35+i/6)%1),x=this.chest.x+Math.sin(p*9+i)*8*u,y=this.chest.y-p*h*.5;c.globalAlpha=1-p;c.beginPath();c.arc(x,y,(1.5+p*4)*u,0,7);c.stroke()}c.globalAlpha=1;
    for(const b of this.bub){b.y-=b.v*dt;if(b.y<10){b.y=h;b.x=rr(0,w)}c.beginPath();c.arc(b.x+Math.sin(t*2+b.ph)*4,b.y,b.r,0,7);c.stroke()}
  }};
/* ===== 벚꽃 바람: one great old cherry tree spreading over the whole view, petals streaming in the wind ===== */
SCENES.sakura={
  init(w,h){
    const u=this.u=uOf(h),R=stRand(203);
    this.p=many(Math.round(70*area(w,h)),()=>this.np(w,h,true));this.gust=0;this.nextG=4;
    // behind the tree: sky, hills, a far row of cherry trees, a pond, the grass
    this.L=stLayer(w,h,c=>{
      c.fillStyle=skyGrad(c,h,[[0,"#a9d4f7"],[.5,"#dcecfb"],[.72,"#f8e6ef"],[1,"#f3d3e0"]]);c.fillRect(0,0,w,h);
      {const sx=w*.84,sy=h*.12,sg=c.createRadialGradient(sx,sy,6,sx,sy,300*u);sg.addColorStop(0,"rgba(255,253,235,.95)");sg.addColorStop(.1,"rgba(255,246,215,.6)");sg.addColorStop(1,"rgba(255,246,215,0)");c.fillStyle=sg;c.fillRect(0,0,w,h*.7)}
      for(let i=0;i<5;i++)stCloud(c,R(0,w),R(h*.05,h*.3),R(55,110)*u,R,"255,255,255","186,180,214");
      stHill(c,w,h,h*.62,26,330,"#dbe8f2","#bcd0e0",.6);stHill(c,w,h,h*.68,20,240,"#cfe6d0","#a6cdb0",2.2);{const mg=c.createLinearGradient(0,h*.56,0,h*.72);mg.addColorStop(0,"rgba(246,232,240,0)");mg.addColorStop(1,"rgba(246,232,240,.6)");c.fillStyle=mg;c.fillRect(0,h*.56,w,h*.16)}
      // far cherry trees in bloom along the hill
      for(let x=-10;x<w+40;x+=R(34,60)*u){const y=h*.71+Math.sin(x/240+2.2)*14,s=R(.7,1.2)*u;c.fillStyle="#6b4a3a";c.fillRect(x-1.5*s,y-14*s,3*s,16*s);for(let k=0;k<6;k++){c.fillStyle=["#ffd3e2","#ffbcd3","#ffe4ee","#f7a9c4"][Math.floor(R(0,4))];c.beginPath();c.arc(x+R(-13,13)*s,y-22*s+R(-9,9)*s,R(7,12)*s,0,7);c.fill()}}
      stHill(c,w,h,h*.76,10,260,"#d2ecb8","#a2cf88",1);
      // a pond that mirrors the pink
      {const x=w*.66,y=h*.84,rx=w*.22,ry=h*.035;const g=c.createLinearGradient(0,y-ry,0,y+ry);g.addColorStop(0,"#bfe2f5");g.addColorStop(1,"#f6cfe0");c.fillStyle=g;c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);c.fill();c.strokeStyle="rgba(255,255,255,.7)";c.lineWidth=1;for(let k=0;k<5;k++){c.beginPath();c.ellipse(x+R(-.6,.6)*rx,y+R(-.5,.5)*ry,R(14,40)*u,2*u,0,0,7);c.stroke()}this.pond={x,y,rx,ry}}
      stHill(c,w,h,h*.88,8,240,"#bfe29e","#7fba62",1);
      {const bx=w*(w<700?.42:.36);c.fillStyle="rgba(40,80,40,.22)";c.beginPath();c.ellipse(bx+40*u,h*.975,Math.min(w*.42,430*u),30*u,0,0,7);c.fill()}
      for(let i=0;i<Math.round(260*area(w,h));i++){const y=R(h*.86,h),x=R(0,w),near=1-Math.min(1,Math.hypot((x-w*.3)/(w*.5),(y-h*.96)/(h*.12)));if(R()>.25+near*.75)continue;spetal(c,x,y,R(3,5.5)*u,R(0,6.28),["#fbc4d6","#ffd8e5","#f5a9c2"][Math.floor(R(0,3))],R(.5,1))}
      for(let i=0;i<60;i++){const x=R(0,w),y=R(h*.88,h);c.strokeStyle="rgba(90,150,70,.5)";c.lineWidth=1.2;c.beginPath();c.moveTo(x,y);c.lineTo(x+R(-3,3)*u,y-R(5,11)*u);c.stroke()}
    });
    // the tree itself (it sways a little, so it is its own layer)
    this.T=stLayer(w,h,c=>{
      const bx=w*(w<700?.42:.36),by=h*1.0,tips=[];c.lineCap="round";
      // roots and the thick, twisted trunk
      const tg=c.createLinearGradient(bx-50*u,0,bx+50*u,0);tg.addColorStop(0,"#2f1c16");tg.addColorStop(.45,"#5d3d30");tg.addColorStop(1,"#33201a");c.fillStyle=tg;
      c.beginPath();c.moveTo(bx-74*u,by);c.quadraticCurveTo(bx-38*u,by-22*u,bx-34*u,by-70*u);c.quadraticCurveTo(bx-40*u,by-150*u,bx-22*u,by-220*u);c.lineTo(bx+34*u,by-226*u);c.quadraticCurveTo(bx+22*u,by-140*u,bx+40*u,by-70*u);c.quadraticCurveTo(bx+46*u,by-22*u,bx+86*u,by);c.fill();
      c.strokeStyle="rgba(20,10,8,.45)";c.lineWidth=2*u;for(let k=0;k<7;k++){const ox=(k-3)*9*u;c.beginPath();c.moveTo(bx+ox*1.6,by-6*u);c.bezierCurveTo(bx+ox+R(-8,8)*u,by-70*u,bx+ox*.6+R(-8,8)*u,by-140*u,bx+ox*.5+6*u,by-216*u);c.stroke()}
      c.fillStyle="rgba(20,10,8,.5)";c.beginPath();c.ellipse(bx+4*u,by-120*u,7*u,12*u,.2,0,7);c.fill();c.fillStyle="rgba(255,225,200,.14)";c.beginPath();c.ellipse(bx-16*u,by-120*u,7*u,80*u,.05,0,7);c.fill();
      // boughs reaching wide to both sides and up
      c.strokeStyle="#3a241c";const RB=stRand(77),top=by-218*u;
      for(const [a,len,wd,bend] of [[-2.86,h*.15,20,-.2],[-2.35,h*.16,24,.1],[-1.85,h*.16,22,-.08],[-1.35,h*.16,22,.08],[-.85,h*.17,24,-.12],[-.4,h*.17,22,-.2],[-.12,h*.14,16,-.25]])stBranch(c,RB,bx+(Math.cos(a)*14+6)*u,top+10*u,a,len,wd*u,5,tips,bend);
      this.tips=tips;
      // blossom: deep shade first, then the body of the clouds, then sunlit tops
      const RC=stRand(11),cl=[];for(const [tx,ty,dep] of tips){const n=dep<=0?9:5;for(let k=0;k<n;k++){const a=RC(0,6.28),d=Math.sqrt(RC())*46*u;cl.push([tx+Math.cos(a)*d,ty+Math.sin(a)*d*.72,RC(9,21)*u])}}
      c.fillStyle="rgba(214,110,150,.5)";for(const [x,y,r] of cl){c.beginPath();c.arc(x+3*u,y+7*u,r*1.02,0,7);c.fill()}
      for(const [x,y,r] of cl){c.fillStyle=["#f9a8c4","#fbb6ce","#f79dbd"][Math.floor(RC(0,3))];c.beginPath();c.arc(x,y,r,0,7);c.fill()}
      for(const [x,y,r] of cl){c.fillStyle=["#ffd0e0","#ffdce8","#ffc5d9"][Math.floor(RC(0,3))];c.beginPath();c.arc(x-r*.22,y-r*.3,r*.68,0,7);c.fill()}
      for(const [x,y,r] of cl)if(RC()<.6){c.fillStyle="rgba(255,246,250,.85)";c.beginPath();c.arc(x-r*.34,y-r*.46,r*.3,0,7);c.fill()}
      // single five-petal flowers scattered over the clouds, a few dark twigs showing through
      const flower=(x,y,s)=>{for(let k=0;k<5;k++){const a=k*1.2566;spetal(c,x+Math.cos(a)*s*.9,y+Math.sin(a)*s*.9,s*.75,a+Math.PI/2,"#fff0f5")}c.fillStyle="#e86a9a";c.beginPath();c.arc(x,y,s*.3,0,7);c.fill()};
      for(const [x,y,r] of cl)if(RC()<.2)flower(x+RC(-r,r)*.6,y+RC(-r,r)*.6,RC(3,5)*u);
      // sprays of blossom drooping from the lower edge of the crown
      for(const [tx,ty,dep] of tips)if(dep<=0&&RC()<.035){const n=5+Math.floor(RC(0,5));for(let k=0;k<n;k++){const r=(9-k*.7)*u;c.fillStyle=k%2?"#ffc5d9":"#f9a8c4";c.beginPath();c.arc(tx+Math.sin(k*.9)*5*u,ty+k*11*u,r,0,7);c.fill()}}
    });
    // a bough hanging into the top-right corner, close to the eye
    this.F=stLayer(w,h,c=>{
      const RF=stRand(5),tips=[];c.strokeStyle="#33201a";c.lineCap="round";stBranch(c,RF,w*1.02,h*.04,2.7,h*.13,7*u,3,tips,.12);
      for(const [tx,ty] of tips)for(let k=0;k<5;k++){const x=tx+RF(-22,22)*u,y=ty+RF(-16,20)*u,s=RF(6,9)*u;for(let q=0;q<5;q++){const a=q*1.2566+k;spetal(c,x+Math.cos(a)*s*.9,y+Math.sin(a)*s*.9,s*.78,a+Math.PI/2,q%2?"#ffd3e2":"#ffe6ee")}c.fillStyle="#e2578c";c.beginPath();c.arc(x,y,s*.3,0,7);c.fill();c.fillStyle="#ffe58a";for(let q=0;q<5;q++){c.beginPath();c.arc(x+Math.cos(q*1.2566)*s*.42,y+Math.sin(q*1.2566)*s*.42,s*.07,0,7);c.fill()}}
    });
  },
  np(w,h,scatter){const t=this.tips&&this.tips.length?this.tips[Math.floor(Math.random()*this.tips.length)]:[w*.3,h*.3];return{x:scatter?rr(0,w):t[0]+rr(-40,40),y:scatter?rr(0,h):t[1]+rr(-20,30),s:rr(3.2,6.5),vx:rr(10,30),vy:rr(20,42),r:rr(0,6),vr:rr(-2,2),ph:rr(0,6),fs:rr(1.5,4)}},
  draw(c,t,dt,w,h){
    const u=this.u;c.drawImage(this.L,0,0,w,h);
    // ripples on the pond
    if(this.pond){const p=this.pond;c.strokeStyle="rgba(255,255,255,.55)";c.lineWidth=1;for(let k=0;k<3;k++){const q=((t*.25+k/3)%1);c.globalAlpha=1-q;c.beginPath();c.ellipse(p.x-p.rx*.3+k*p.rx*.3,p.y,q*46*u,q*9*u,0,0,7);c.stroke()}c.globalAlpha=1}
    this.nextG-=dt;if(this.nextG<=0){this.gust=1;this.nextG=rr(5,9)}this.gust=Math.max(0,this.gust-dt*.35);
    // the tree leans a touch with the wind
    const sw=Math.sin(t*.8)*1.6*u+this.gust*5*u;c.drawImage(this.T,sw*.5,Math.sin(t*.6)*.6*u,w,h);
    // petals: more come loose in a gust and stream across
    const emit=(this.gust>.2?46:5)*dt*area(w,h);for(let i=0;i<emit;i++)if(this.p.length<240)this.p.push(this.np(w,h,false));
    this.p=this.p.filter(p=>p.x<w+20&&p.y<h+20);
    for(const p of this.p){p.x+=(p.vx+this.gust*150+Math.sin(t*1.7+p.ph)*20)*dt;p.y+=(p.vy+Math.cos(t*1.3+p.ph)*10)*dt;p.r+=p.vr*dt*(1+this.gust*2);spetal(c,p.x,p.y,p.s*u,p.r,p.ph>3?"#ffc2d6":"#ffdbe7",Math.cos(t*p.fs+p.ph))}
    if(this.p.length<40)for(let i=0;i<5;i++)this.p.push(this.np(w,h,false));
    c.drawImage(this.F,-sw*1.4,Math.sin(t*.9)*1.5*u,w,h);
  }};
/* ===== 태엽 공방 (steampunk): meshing brass gear trains, a skeleton clock that shows the real time,
   the beating balance wheel of an automatic watch, pipes, gauges and steam ===== */
function stMetal(c,x,y,cols,a0){if(!c.createConicGradient){const g=c.createLinearGradient(x-100,y-100,x+100,y+100);cols.forEach((k,i)=>g.addColorStop(i/(cols.length-1),k));return g}const g=c.createConicGradient(a0||0,x,y);cols.forEach((k,i)=>g.addColorStop(i/(cols.length-1),k));return g}
function stGear(c,x,y,r,n,rot,o){
  // r is the pitch radius; teeth stand out by `th` and sink in by the same
  const th=o.th||Math.max(3,r*.11),ro=r+th*.55,ri=r-th*.6,st=Math.PI*2/n;
  c.save();c.translate(x,y);c.rotate(rot);c.globalAlpha=o.a===undefined?1:o.a;
  c.beginPath();for(let i=0;i<n;i++){const a=i*st;c.lineTo(Math.cos(a-st*.3)*ri,Math.sin(a-st*.3)*ri);c.lineTo(Math.cos(a-st*.16)*ro,Math.sin(a-st*.16)*ro);c.lineTo(Math.cos(a+st*.16)*ro,Math.sin(a+st*.16)*ro);c.lineTo(Math.cos(a+st*.3)*ri,Math.sin(a+st*.3)*ri)}c.closePath();
  // cut-outs between the spokes
  const sp=o.sp||5,rin=ri-r*.14,hub=Math.max(r*.2,5);
  if(r>16)for(let i=0;i<sp;i++){const a0=i*Math.PI*2/sp+.22,a1=(i+1)*Math.PI*2/sp-.22;c.moveTo(Math.cos(a0)*rin,Math.sin(a0)*rin);c.arc(0,0,rin,a0,a1);c.lineTo(Math.cos(a1-.1)*(hub+r*.1),Math.sin(a1-.1)*(hub+r*.1));c.arc(0,0,hub+r*.1,a1-.1,a0+.1,true);c.closePath()}
  const g=c.createRadialGradient(-r*.3,-r*.3,r*.1,0,0,ro);g.addColorStop(0,o.c0);g.addColorStop(.6,o.c1);g.addColorStop(1,o.c2);c.fillStyle=g;c.fill("evenodd");
  c.strokeStyle=o.edge||"rgba(40,22,8,.7)";c.lineWidth=Math.max(1,r*.025);c.stroke();
  c.beginPath();c.arc(0,0,ri-r*.05,0,7);c.strokeStyle="rgba(255,235,170,.28)";c.lineWidth=Math.max(.8,r*.02);c.stroke();
  c.fillStyle=o.c2;c.beginPath();c.arc(0,0,hub,0,7);c.fill();c.stroke();c.fillStyle="#1a0f08";c.beginPath();c.arc(0,0,hub*.42,0,7);c.fill();
  if(r>30){c.fillStyle="rgba(255,240,190,.5)";for(let i=0;i<sp;i++){const a=i*Math.PI*2/sp;c.beginPath();c.arc(Math.cos(a)*hub*.72,Math.sin(a)*hub*.72,Math.max(1,r*.025),0,7);c.fill()}}
  c.restore();
}
// a gear painted once as a picture: lathe-turned metal, a raised rim and hub, chamfered teeth, bolts.
// Each frame only turns the picture; a fixed light and a soft shadow are laid over it so the shine does not spin.
function stGearSprite(r,n,o){
  const th=o.th||Math.max(3,r*.11),ro=r+th*.55,S=Math.ceil(ro*2+6),ri=r-th*.6,st=Math.PI*2/n,sp=o.sp||5,rin=ri-r*.14,hub=Math.max(r*.2,5);
  const cv=stLayer(S,S,c=>{c.translate(S/2,S/2);
    const path=()=>{c.beginPath();for(let i=0;i<n;i++){const a=i*st;c.lineTo(Math.cos(a-st*.3)*ri,Math.sin(a-st*.3)*ri);c.lineTo(Math.cos(a-st*.16)*ro,Math.sin(a-st*.16)*ro);c.lineTo(Math.cos(a+st*.16)*ro,Math.sin(a+st*.16)*ro);c.lineTo(Math.cos(a+st*.3)*ri,Math.sin(a+st*.3)*ri)}c.closePath();
      if(r>16)for(let i=0;i<sp;i++){const a0=i*Math.PI*2/sp+.22,a1=(i+1)*Math.PI*2/sp-.22;c.moveTo(Math.cos(a0)*rin,Math.sin(a0)*rin);c.arc(0,0,rin,a0,a1);c.lineTo(Math.cos(a1-.1)*(hub+r*.1),Math.sin(a1-.1)*(hub+r*.1));c.arc(0,0,hub+r*.1,a1-.1,a0+.1,true);c.closePath()}};
    const cols=[];for(let i=0;i<=28;i++)cols.push(i%2?o.c1:(i%4?o.c0:o.c2));
    path();c.fillStyle=stMetal(c,0,0,cols,.3);c.fill("evenodd");
    c.save();path();c.clip("evenodd");
    // lathe rings, then the step up to the rim and the step down from it
    c.lineWidth=.7;for(let q=hub;q<ro;q+=Math.max(1.4,r*.028)){c.strokeStyle=(Math.round(q*3)%2)?"rgba(255,255,255,.09)":"rgba(0,0,0,.09)";c.beginPath();c.arc(0,0,q,0,7);c.stroke()}
    c.strokeStyle="rgba(0,0,0,.4)";c.lineWidth=Math.max(1,r*.03);c.beginPath();c.arc(0,0,ri-r*.01,0,7);c.stroke();c.strokeStyle="rgba(255,255,255,.4)";c.lineWidth=Math.max(.8,r*.018);c.beginPath();c.arc(0,0,ri-r*.045,0,7);c.stroke();
    if(r>16){c.strokeStyle="rgba(255,255,255,.3)";c.lineWidth=Math.max(.8,r*.02);c.beginPath();c.arc(0,0,rin+r*.03,0,7);c.stroke()}
    c.restore();
    // chamfer: a bright line inside a dark outline
    path();c.strokeStyle="rgba(255,250,230,.5)";c.lineWidth=Math.max(1.2,r*.035);c.lineJoin="round";c.stroke();path();c.strokeStyle=o.edge||"rgba(26,14,5,.9)";c.lineWidth=Math.max(.8,r*.013);c.stroke();
    // hub boss, bolts, axle
    c.fillStyle="rgba(0,0,0,.35)";c.beginPath();c.arc(hub*.06,hub*.1,hub*1.08,0,7);c.fill();
    const hg=c.createRadialGradient(-hub*.35,-hub*.35,hub*.08,0,0,hub);hg.addColorStop(0,o.c0);hg.addColorStop(.65,o.c1);hg.addColorStop(1,o.c2);c.fillStyle=hg;c.beginPath();c.arc(0,0,hub,0,7);c.fill();c.strokeStyle="rgba(20,10,4,.75)";c.lineWidth=Math.max(.8,r*.014);c.stroke();
    if(r>30)for(let i=0;i<sp;i++){const a=i*Math.PI*2/sp+.6,bx=Math.cos(a)*hub*.7,by=Math.sin(a)*hub*.7,br=Math.max(1.2,r*.03);c.fillStyle="rgba(0,0,0,.45)";c.beginPath();c.arc(bx+br*.2,by+br*.3,br*1.1,0,7);c.fill();const bg=c.createRadialGradient(bx-br*.3,by-br*.3,br*.1,bx,by,br);bg.addColorStop(0,"#fff8e0");bg.addColorStop(1,o.c2);c.fillStyle=bg;c.beginPath();c.arc(bx,by,br,0,7);c.fill()}
    c.fillStyle="#120a05";c.beginPath();c.arc(0,0,hub*.44,0,7);c.fill();const ag=c.createRadialGradient(-hub*.1,-hub*.1,hub*.03,0,0,hub*.32);ag.addColorStop(0,"#f1f3f6");ag.addColorStop(1,"#4a4f58");c.fillStyle=ag;c.beginPath();c.arc(0,0,hub*.3,0,7);c.fill();
  });
  return{cv,S};
}
const ST_MET={brass:{c0:"#f6dc8c",c1:"#c9973a",c2:"#7a5416"},copper:{c0:"#f0b08a",c1:"#b5653a",c2:"#6a3216"},steel:{c0:"#d9dee6",c1:"#8a909a",c2:"#4a4f58"},bronze:{c0:"#c9a06a",c1:"#8a6230",c2:"#4a3010"},gold:{c0:"#fff0b0",c1:"#e0b04a",c2:"#96701c"}};
SCENES.steam={
  // a train of gears that really mesh: each one is placed against the last and turns at the right speed
  train(x,y,list,u,sp0){
    const out=[];let px=x,py=y,pr=0,pn=0,prot0=0,pw=sp0;
    list.forEach((g,i)=>{const r=g.r*u,n=Math.max(8,Math.round(g.r/4.2));
      if(i===0)out.push({x:px,y:py,r,n,w:pw,rot0:0,m:g.m,sp:g.sp});
      else{const cx=px+Math.cos(g.a)*(pr+r),cy=py+Math.sin(g.a)*(pr+r),w=-pw*pn/n,rot0=-prot0*pn/n+g.a*(1+pn/n)+Math.PI/n;out.push({x:cx,y:cy,r,n,w,rot0,m:g.m,sp:g.sp});px=cx;py=cy;pw=w;prot0=rot0}
      pr=r;pn=n;if(i===0){prot0=0}});
    return out;
  },
  init(w,h){
    const u=this.u=uOf(h),R=stRand(141),sm=w<700;
    // side margins beside the page (wide monitors): the clock and the balance wheel go there, where nothing covers them
    const m=Math.max(0,(w-1440)/2),wide=m>=150;
    // gear trains: big and small wheels all over, each train really meshing
    const T=(x,y,l,sp)=>this.train(x,y,l,u,sp);
    this.gears=[].concat(
      T(w*(sm?.16:.13),h*.78,[{r:118,m:"brass",sp:6},{r:52,a:-.5,m:"copper"},{r:84,a:-1.15,m:"bronze",sp:5},{r:34,a:-.2,m:"steel"},{r:60,a:.75,m:"brass"},{r:22,a:-.3,m:"copper"},{r:40,a:.9,m:"steel"}],.22),
      T(w*.9,h*.2,[{r:96,m:"bronze",sp:6},{r:44,a:2.3,m:"brass"},{r:70,a:1.5,m:"copper",sp:5},{r:30,a:2.9,m:"steel"},{r:18,a:1.9,m:"gold"},{r:50,a:2.6,m:"bronze"}],-.3),
      sm?[]:T(w*.5,h*.94,[{r:72,m:"copper",sp:5},{r:40,a:-.35,m:"steel"},{r:92,a:.25,m:"brass",sp:6},{r:26,a:-.9,m:"gold"},{r:46,a:-.2,m:"bronze"}],.34),
      // small fast wheels: a cluster top left, one top middle, one low on the right
      T(w*.22,h*.12,[{r:38,m:"steel"},{r:16,a:.5,m:"gold"},{r:28,a:1.3,m:"copper"},{r:14,a:.2,m:"brass"},{r:22,a:-.6,m:"steel"}],.9),
      sm?[]:T(w*.6,h*.3,[{r:30,m:"gold"},{r:14,a:2.4,m:"steel"},{r:44,a:.4,m:"copper",sp:5},{r:18,a:-.8,m:"brass"}],-.7),
      T(w*.84,h*.9,[{r:56,m:"brass",sp:5},{r:20,a:-2.2,m:"steel"},{r:34,a:-2.9,m:"copper"},{r:14,a:-1.6,m:"gold"},{r:26,a:-2.2,m:"bronze"}],.5),
      T(w*.06,h*.5,[{r:44,m:"copper",sp:5},{r:18,a:-.9,m:"gold"},{r:30,a:.9,m:"steel"}],-.6),
      // wide monitors: columns of wheels down both margins
      wide?T(m*.5,h*.86,[{r:Math.min(110,m*.3/u),m:"brass",sp:6},{r:36,a:-1.2,m:"copper"},{r:60,a:-1.9,m:"bronze",sp:5},{r:22,a:-1.1,m:"gold"}],.3):[],
      wide?T(w-m*.5,h*.86,[{r:Math.min(100,m*.28/u),m:"copper",sp:6},{r:30,a:-1.9,m:"steel"},{r:54,a:-1.3,m:"brass",sp:5},{r:20,a:-2.1,m:"gold"}],-.3):[],
      wide?T(m*.3,h*.1,[{r:50,m:"bronze",sp:5},{r:20,a:.4,m:"steel"},{r:32,a:1.2,m:"gold"}],.6):[],
      wide?T(w-m*.3,h*.1,[{r:46,m:"steel",sp:5},{r:18,a:2.7,m:"gold"},{r:30,a:1.9,m:"copper"}],-.6):[]);
    this.back=[{x:w*.3,y:h*.2,r:210*u,n:46,w:.05,m:"bronze"},{x:w*.74,y:h*.74,r:250*u,n:54,w:-.04,m:"bronze"},{x:w*.02,y:h*.98,r:170*u,n:38,w:.07,m:"bronze"}];
    {const sc=new Map(),spr=g=>{const k=[Math.round(g.r),g.n,g.m,g.sp||5].join();if(!sc.has(k))sc.set(k,stGearSprite(g.r,g.n,Object.assign({sp:g.sp||5},ST_MET[g.m])));return sc.get(k)};
      for(const g of this.gears)g.spr=spr(g);for(const g of this.back){g.sp=8;g.spr=spr(g)}
      this.shd=stLayer(128,128,c=>{const g=c.createRadialGradient(64,64,26,64,64,64);g.addColorStop(0,"rgba(0,0,0,.62)");g.addColorStop(.72,"rgba(0,0,0,.5)");g.addColorStop(1,"rgba(0,0,0,0)");c.fillStyle=g;c.fillRect(0,0,128,128)});
      this.lit=stLayer(128,128,c=>{c.beginPath();c.arc(64,64,64,0,7);c.clip();const g=c.createLinearGradient(22,8,106,120);g.addColorStop(0,"rgba(255,255,255,.95)");g.addColorStop(.5,"rgba(128,128,128,0)");g.addColorStop(1,"rgba(0,0,0,.95)");c.fillStyle=g;c.fillRect(0,0,128,128)})}
    this.clock=wide?{x:m*.5,y:h*.4,r:Math.min(150*u,m*.4)}:{x:w*(sm?.5:.36),y:h*(sm?.26:.3),r:(sm?92:118)*u};
    this.bal=wide?{x:w-m*.5,y:h*.42,r:Math.min(92*u,m*.26)}:{x:w*(sm?.52:.67),y:h*(sm?.6:.52),r:(sm?64:84)*u};
    // the watch movement: everything that does not move is painted once, in two layers (under and over the wheels)
    {const M=this.bal.r*1.45,S=Math.ceil(M*2.6),B=ST_MET.brass,jewel=(c,x,y,r)=>{c.fillStyle="rgba(20,22,28,.45)";c.beginPath();c.arc(x+r*.12,y+r*.18,r*1.75,0,7);c.fill();c.fillStyle=stMetal(c,x,y,["#fff3c0","#b98a2a","#ffe9a0","#8a6414","#fff3c0"],.6);c.beginPath();c.arc(x,y,r*1.55,0,7);c.fill();c.strokeStyle="rgba(70,46,8,.8)";c.lineWidth=M*.005;c.stroke();c.fillStyle="rgba(60,10,20,.55)";c.beginPath();c.arc(x,y,r*1.08,0,7);c.fill();const g=c.createRadialGradient(x-r*.3,y-r*.3,r*.1,x,y,r);g.addColorStop(0,"#ff9db4");g.addColorStop(.5,"#d81f4a");g.addColorStop(1,"#7a0c26");c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,7);c.fill();c.fillStyle="rgba(255,255,255,.75)";c.beginPath();c.arc(x-r*.35,y-r*.35,r*.22,0,7);c.fill()},
      screw=(c,x,y,r,a)=>{const g=c.createRadialGradient(x-r*.3,y-r*.3,r*.1,x,y,r);g.addColorStop(0,"#8fb4ff");g.addColorStop(.6,"#2f4fb0");g.addColorStop(1,"#16254a");c.fillStyle="rgba(15,18,24,.5)";c.beginPath();c.arc(x+r*.1,y+r*.16,r*1.12,0,7);c.fill();c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,7);c.fill();c.strokeStyle="rgba(200,220,255,.55)";c.lineWidth=r*.1;c.beginPath();c.arc(x,y,r*.92,Math.PI*1.05,Math.PI*1.75);c.stroke();c.strokeStyle="rgba(190,210,255,.5)";c.lineWidth=r*.34;c.beginPath();c.moveTo(x-Math.cos(a)*r*.8+r*.05,y-Math.sin(a)*r*.8+r*.07);c.lineTo(x+Math.cos(a)*r*.8+r*.05,y+Math.sin(a)*r*.8+r*.07);c.stroke();c.strokeStyle="rgba(6,10,28,.95)";c.lineWidth=r*.26;c.beginPath();c.moveTo(x-Math.cos(a)*r*.8,y-Math.sin(a)*r*.8);c.lineTo(x+Math.cos(a)*r*.8,y+Math.sin(a)*r*.8);c.stroke()};
      this.mvM=M;this.mvS=S;this.mvJ=jewel;this.mvSc=screw;
      // a bridge: brushed steel with Geneva stripes and a polished bevel
      const bridge=(c,path)=>{c.save();c.shadowColor="rgba(0,0,0,.6)";c.shadowBlur=M*.07;c.shadowOffsetX=M*.015;c.shadowOffsetY=M*.03;path();c.fillStyle="#9aa0aa";c.fill();c.restore();c.save();path();c.clip();const g=c.createLinearGradient(-M,-M,M,M);g.addColorStop(0,"#eef0f4");g.addColorStop(.5,"#aeb4be");g.addColorStop(1,"#d6dae0");c.fillStyle=g;c.fillRect(-M,-M,2*M,2*M);
        for(let k=-14;k<=14;k++){const x0=k*M*.13,sg=c.createLinearGradient(x0-M*.065,0,x0+M*.065,0);sg.addColorStop(0,"rgba(30,36,48,.2)");sg.addColorStop(.5,"rgba(255,255,255,.34)");sg.addColorStop(1,"rgba(30,36,48,.2)");c.save();c.rotate(-.7);c.fillStyle=sg;c.fillRect(x0-M*.065,-M*2,M*.13,M*4);c.restore()}const lf=c.createLinearGradient(-M,-M,M,M);lf.addColorStop(0,"rgba(255,255,255,.3)");lf.addColorStop(.6,"rgba(0,0,0,0)");lf.addColorStop(1,"rgba(0,0,10,.3)");c.fillStyle=lf;c.fillRect(-M,-M,2*M,2*M);c.restore();
        path();c.strokeStyle=stMetal(c,0,0,["#ffffff","#8d939d","#f4f6f9","#6f7580","#ffffff"],-.8);c.lineWidth=M*.034;c.lineJoin="round";c.stroke();path();c.strokeStyle="rgba(30,34,44,.7)";c.lineWidth=M*.006;c.stroke()};
      this.mv0=stLayer(S,S,c=>{c.translate(S/2,S/2);
        c.fillStyle="rgba(8,5,3,.5)";c.beginPath();c.arc(M*.05,M*.07,M*1.18,0,7);c.fill();
        // case: polished steel with a knurled edge and a crown
        let g=c.createLinearGradient(-M,-M,M,M);g.addColorStop(0,"#f4f6f9");g.addColorStop(.45,"#8a909b");g.addColorStop(.7,"#d6dae0");g.addColorStop(1,"#6f7580");
        c.fillStyle=g;rrect(c,M*1.1,-M*.1,M*.16,M*.2,M*.03);c.fill();c.strokeStyle="rgba(30,34,40,.6)";c.lineWidth=1;for(let k=0;k<5;k++){c.beginPath();c.moveTo(M*1.17,-M*.08+k*M*.04);c.lineTo(M*1.25,-M*.08+k*M*.04);c.stroke()}
        c.fillStyle=stMetal(c,0,0,["#f8fafc","#7a808b","#e6e9ee","#5a606a","#f1f3f6","#8a909b","#ffffff","#6f7580","#f8fafc"],.4);c.beginPath();c.arc(0,0,M*1.15,0,7);c.fill();c.strokeStyle="rgba(30,34,40,.45)";c.lineWidth=M*.008;for(let k=0;k<120;k++){const a=k*Math.PI/60;c.beginPath();c.moveTo(Math.cos(a)*M*1.1,Math.sin(a)*M*1.1);c.lineTo(Math.cos(a)*M*1.15,Math.sin(a)*M*1.15);c.stroke()}
        c.strokeStyle="#262a32";c.lineWidth=M*.03;c.beginPath();c.arc(0,0,M*1.035,0,7);c.stroke();c.strokeStyle="#d9a93a";c.lineWidth=M*.012;c.beginPath();c.arc(0,0,M*1.01,0,7);c.stroke();
        // main plate with perlage (overlapping polished circles)
        c.save();c.beginPath();c.arc(0,0,M,0,7);c.clip();c.fillStyle="#8f95a0";c.fillRect(-M,-M,2*M,2*M);const st=M*.078;c.lineWidth=M*.011;
        for(let y=-M,r=0;y<=M;y+=st*.82,r++)for(let x=-M+(r%2?st/2:0);x<=M;x+=st){c.strokeStyle="rgba(255,255,255,.3)";c.beginPath();c.arc(x,y,st*.6,Math.PI*.9,Math.PI*1.9);c.stroke();c.strokeStyle="rgba(30,36,48,.26)";c.beginPath();c.arc(x,y,st*.6,-.1*Math.PI,.9*Math.PI);c.stroke()}
        const sh=c.createRadialGradient(-M*.3,-M*.4,M*.1,0,0,M);sh.addColorStop(0,"rgba(255,255,255,.22)");sh.addColorStop(1,"rgba(0,0,0,.3)");c.fillStyle=sh;c.fillRect(-M,-M,2*M,2*M);const rc=c.createRadialGradient(0,0,M*.8,0,0,M);rc.addColorStop(0,"rgba(0,0,0,0)");rc.addColorStop(1,"rgba(0,0,0,.5)");c.fillStyle=rc;c.fillRect(-M,-M,2*M,2*M);c.restore();c.shadowColor="rgba(0,0,0,.55)";c.shadowBlur=M*.05;c.shadowOffsetY=M*.02;
        // the mainspring barrel and its ratchet wheel
        stGear(c,-M*.42,-M*.36,M*.36,64,.2,Object.assign({sp:6,th:M*.022},B));stGear(c,-M*.42,-M*.36,M*.2,36,.1,Object.assign({sp:3,th:M*.02},ST_MET.steel));
      });
      this.mv1=stLayer(S,S,c=>{c.translate(S/2,S/2);
        // barrel bridge (upper left) and train bridge (upper right)
        bridge(c,()=>{c.beginPath();c.arc(0,0,M*.965,Math.PI*.99,Math.PI*1.7);c.quadraticCurveTo(-M*.1,-M*.5,-M*.12,-M*.2);c.quadraticCurveTo(-M*.36,M*.06,-M*.7,-M*.04);c.closePath()});
        bridge(c,()=>{c.beginPath();c.arc(0,0,M*.965,-Math.PI*.46,Math.PI*.1);c.quadraticCurveTo(M*.5,M*.34,M*.26,M*.2);c.quadraticCurveTo(M*.04,-M*.06,M*.06,-M*.5);c.closePath()});
        const eng=(tx)=>{c.fillStyle="rgba(20,24,32,.75)";c.fillText(tx,M*.004,M*.006);c.fillStyle="#b8902e";c.fillText(tx,0,0)};c.textAlign="center";c.textBaseline="middle";
        c.save();c.translate(-M*.56,-M*.62);c.rotate(-.72);c.font=`600 ${M*.082}px Georgia,serif`;eng("AUTOMATIC");c.restore();
        c.save();c.translate(M*.6,-M*.5);c.rotate(.82);c.font=`600 ${M*.064}px Georgia,serif`;eng("TWENTY-FIVE JEWELS");c.restore();
        c.save();c.translate(M*.42,-M*.12);c.rotate(.5);c.font=`italic 600 ${M*.058}px Georgia,serif`;eng("Swiss made");c.restore();
        for(const [x,y,r] of [[.36,-.34,.036],[.56,.04,.034],[.2,-.62,.03]])jewel(c,x*M,y*M,r*M);
        c.fillStyle="#c9ced6";c.beginPath();c.arc(-M*.42,-M*.36,M*.07,0,7);c.fill();c.strokeStyle="rgba(40,44,54,.7)";c.lineWidth=M*.008;c.stroke();screw(c,-M*.42,-M*.36,M*.04,.6);
        [[-.8,-.3,.3],[-.22,-.84,1.2],[-.2,-.12,2.1],[.78,-.44,.9],[.18,-.86,2.5],[.74,.2,.2],[.16,-.18,1.7]].forEach(([x,y,a])=>screw(c,x*M,y*M,M*.04,a));
      });
      // the balance cock, drawn over the balance wheel
      this.mv2=stLayer(S,S,c=>{c.translate(S/2,S/2);const bx=-M*.3,by=M*.44;
        bridge(c,()=>{c.beginPath();c.arc(0,0,M*.965,Math.PI*.6,Math.PI*.8);c.quadraticCurveTo(-M*.52,M*.36,bx-M*.02,by-M*.1);c.arc(bx,by,M*.1,-Math.PI*.6,Math.PI*.5);c.quadraticCurveTo(-M*.44,M*.62,-M*.56,M*.78);c.closePath()});
        // regulator: a scale, the pointer, a swan-neck spring
        c.strokeStyle="rgba(36,40,50,.75)";c.lineWidth=M*.007;for(let k=0;k<9;k++){const a=Math.PI*.86+k*.045;c.beginPath();c.moveTo(bx+Math.cos(a)*M*.2,by+Math.sin(a)*M*.2);c.lineTo(bx+Math.cos(a)*M*(k%4?.225:.24),by+Math.sin(a)*M*(k%4?.225:.24));c.stroke()}
        c.fillStyle="rgba(36,40,50,.8)";c.font=`700 ${M*.07}px Georgia,serif`;c.textAlign="center";c.textBaseline="middle";c.fillText("+",bx-M*.27,by-M*.02);c.fillText("−",bx-M*.21,by+M*.2);
        c.strokeStyle="#e8ebf0";c.lineWidth=M*.022;c.lineCap="round";c.beginPath();c.moveTo(bx,by);c.lineTo(bx-M*.2,by+M*.07);c.stroke();c.strokeStyle="rgba(40,44,54,.6)";c.lineWidth=M*.006;c.stroke();
        c.strokeStyle="#dfe3e9";c.lineWidth=M*.014;c.beginPath();c.moveTo(-M*.72,M*.52);c.bezierCurveTo(-M*.6,M*.4,-M*.62,M*.3,-M*.5,M*.34);c.bezierCurveTo(-M*.42,M*.38,-M*.5,M*.5,-M*.56,M*.46);c.stroke();
        jewel(c,bx,by,M*.04);screw(c,bx+M*.07,by-M*.055,M*.02,.4);screw(c,bx-M*.06,by+M*.06,M*.02,1.9);screw(c,-M*.7,M*.6,M*.042,1.1);
      });
    }
    const px=this.px=wide?Math.min(this.clock.x+this.clock.r*1.3,m-24*u):w*.04;this.vents=[{x:px,y:h*.36},{x:w*(sm?.96:.57),y:h*.1},{x:w*.955,y:h*.62}];this.puffs=[];
    this.gauges=[{x:Math.max(px,30*u),y:h*.2,r:24*u,ph:1},{x:Math.min(w*.955,w-30*u),y:h*.8,r:24*u,ph:4}];
    this.bulbs=(sm?[.2,.8]:[.2,.5,.8]).map((f,i)=>({x:w*f,y:h*.02,len:(50+i%2*26)*u,ph:i*2.1}));
    this.L=stLayer(w,h,c=>{
      c.fillStyle=skyGrad(c,h,[[0,"#1c120b"],[.5,"#2e1d10"],[1,"#150c07"]]);c.fillRect(0,0,w,h);
      // riveted iron plates
      const pw=170*u,ph=120*u;for(let y=0,row=0;y<h;y+=ph,row++)for(let x=-(row%2)*pw/2;x<w;x+=pw){const g=c.createLinearGradient(x,y,x+pw,y+ph);g.addColorStop(0,"rgba(120,82,44,.16)");g.addColorStop(1,"rgba(20,10,4,.2)");c.fillStyle=g;c.fillRect(x+1.5,y+1.5,pw-3,ph-3);
        c.strokeStyle="rgba(255,220,170,.035)";c.lineWidth=1;for(let q=3;q<ph-3;q+=2.2){c.beginPath();c.moveTo(x+3,y+q);c.lineTo(x+pw-3,y+q+R(-.6,.6));c.stroke()}
        c.strokeStyle="rgba(0,0,0,.6)";c.lineWidth=2.4;c.strokeRect(x+1,y+1,pw-2,ph-2);c.strokeStyle="rgba(255,210,150,.16)";c.lineWidth=1;c.beginPath();c.moveTo(x+3,y+ph-3);c.lineTo(x+3,y+3);c.lineTo(x+pw-3,y+3);c.stroke();c.strokeStyle="rgba(0,0,0,.4)";c.beginPath();c.moveTo(x+pw-3,y+3);c.lineTo(x+pw-3,y+ph-3);c.lineTo(x+3,y+ph-3);c.stroke();
        for(const [dx,dy] of [[10,10],[pw-10,10],[10,ph-10],[pw-10,ph-10],[pw/2,10],[pw/2,ph-10]]){const rx=x+dx,ry=y+dy,rr2=3.2*u;const rg=c.createLinearGradient(rx,ry,rx,ry+26*u);rg.addColorStop(0,"rgba(120,50,14,.35)");rg.addColorStop(1,"rgba(120,50,14,0)");c.fillStyle=rg;c.fillRect(rx-2*u,ry,4*u,26*u);
          c.fillStyle="rgba(0,0,0,.55)";c.beginPath();c.arc(rx+rr2*.25,ry+rr2*.4,rr2*1.15,0,7);c.fill();const g2=c.createRadialGradient(rx-rr2*.35,ry-rr2*.35,rr2*.1,rx,ry,rr2);g2.addColorStop(0,"#e9c493");g2.addColorStop(.6,"#8a5a2c");g2.addColorStop(1,"#3a2010");c.fillStyle=g2;c.beginPath();c.arc(rx,ry,rr2,0,7);c.fill()}}
      for(let i=0;i<26;i++){c.fillStyle=`rgba(${R(60,110)},${R(30,50)},10,.08)`;c.beginPath();c.ellipse(R(0,w),R(0,h),R(20,90)*u,R(10,40)*u,R(0,3),0,7);c.fill()}
      // pipes with flanges and valve wheels
      const pipe=(pts,wd)=>{c.lineCap="round";c.lineJoin="round";const tr=(dx,dy)=>{c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0]+dx,p[1]+dy):c.moveTo(p[0]+dx,p[1]+dy))};
        tr(wd*.25,wd*.45);c.strokeStyle="rgba(0,0,0,.45)";c.lineWidth=wd*1.25;c.stroke();
        tr(0,0);c.strokeStyle="#2a1508";c.lineWidth=wd+3*u;c.stroke();
        [["#6a3a1c",1],["#9a5a30",.82],["#c07a48",.6],["#e0a070",.34],["#f6cfa0",.12]].forEach(([col,k],i)=>{tr(-wd*.09*i,-wd*.09*i);c.strokeStyle=col;c.lineWidth=wd*k;c.stroke()});
        c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));
        for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,ang=Math.atan2(b[1]-a[1],b[0]-a[0]);c.save();c.translate(mx,my);c.rotate(ang);const fg=c.createLinearGradient(0,-wd*.8,0,wd*.8);fg.addColorStop(0,"#f0c090");fg.addColorStop(.35,"#b0703c");fg.addColorStop(1,"#4a2810");c.fillStyle=fg;c.fillRect(-5.5*u,-wd*.8,11*u,wd*1.6);c.strokeStyle="#201005";c.lineWidth=1.2;c.strokeRect(-5.5*u,-wd*.8,11*u,wd*1.6);c.fillStyle="#3a2010";for(const q of [-.55,.55]){c.beginPath();c.arc(0,wd*q,1.6*u,0,7);c.fill()}c.restore()}};
      pipe([[0,h*.36],[px,h*.36],[px,h*.06],[w*.6,h*.06]],16*u);pipe([[w,h*.62],[w*.955,h*.62],[w*.955,h*.98]],13*u);if(!sm)pipe([[w*.57,h*.06],[w*.57,h*.1]],11*u);
      // a thinner line low on the wall, and one feeding the right riser
      pipe([[0,h*.93],[w*.3,h*.93],[w*.3,h*.985],[w*.62,h*.985]],9*u);if(!sm)pipe([[w*.955,h*.3],[w*.955,h*.5],[w,h*.5]],9*u);
      // hand-wheel valves: a red cast wheel on a stem, bolted to the pipe
      const valve=(x,y,r)=>{c.fillStyle="rgba(0,0,0,.45)";c.beginPath();c.arc(x+r*.12,y+r*.2,r*1.1,0,7);c.fill();const bg=c.createLinearGradient(x-r*.4,0,x+r*.4,0);bg.addColorStop(0,"#f0c090");bg.addColorStop(1,"#5a3418");c.fillStyle=bg;c.fillRect(x-r*.34,y-r*.5,r*.68,r);c.strokeStyle="#201005";c.lineWidth=1;c.strokeRect(x-r*.34,y-r*.5,r*.68,r);
        c.strokeStyle="#5a0c10";c.lineWidth=r*.26;c.beginPath();c.arc(x,y,r*.86,0,7);c.stroke();c.strokeStyle=stMetal(c,x,y,["#ff7a6a","#a81c22","#ff5a4e","#7a1016","#ff7a6a"],.5);c.lineWidth=r*.18;c.beginPath();c.arc(x,y,r*.86,0,7);c.stroke();
        c.lineWidth=r*.13;c.lineCap="butt";for(let k=0;k<5;k++){const a=k*Math.PI*2/5+.3;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*r*.8,y+Math.sin(a)*r*.8);c.stroke()}
        const ng=c.createRadialGradient(x-r*.08,y-r*.08,r*.02,x,y,r*.24);ng.addColorStop(0,"#f6dc8c");ng.addColorStop(1,"#7a5416");c.fillStyle=ng;c.beginPath();c.arc(x,y,r*.22,0,7);c.fill();c.strokeStyle="rgba(40,22,8,.8)";c.lineWidth=1;c.stroke()};
      valve(px,h*.27,15*u);valve(w*.34,h*.06,15*u);valve(w*.955,h*.72,13*u);valve(w*.16,h*.93,11*u);if(!sm)valve(w*.955,h*.4,11*u);
      for(const v of this.vents){c.fillStyle="#2a1508";c.beginPath();c.arc(v.x,v.y,10*u,0,7);c.fill();const ng=c.createRadialGradient(v.x-3*u,v.y-3*u,1,v.x,v.y,9*u);ng.addColorStop(0,"#f6dc8c");ng.addColorStop(.6,"#b0803a");ng.addColorStop(1,"#5a3a10");c.fillStyle=ng;c.beginPath();c.arc(v.x,v.y,8*u,0,7);c.fill();c.fillStyle="#120a05";c.beginPath();c.arc(v.x+1.5*u,v.y-1.5*u,3.4*u,0,7);c.fill()}
      // gauge bodies
      for(const gg of this.gauges){c.fillStyle="#3a2010";c.beginPath();c.arc(gg.x,gg.y,gg.r*1.18,0,7);c.fill();const g=c.createRadialGradient(gg.x-gg.r*.3,gg.y-gg.r*.3,2,gg.x,gg.y,gg.r*1.15);g.addColorStop(0,"#f6dc8c");g.addColorStop(1,"#8a5a1c");c.fillStyle=g;c.beginPath();c.arc(gg.x,gg.y,gg.r*1.1,0,7);c.fill();
        c.fillStyle="#f3ead2";c.beginPath();c.arc(gg.x,gg.y,gg.r*.88,0,7);c.fill();c.strokeStyle="#3a2414";c.lineWidth=1.2;for(let k=0;k<=10;k++){const a=Math.PI*.8+k*Math.PI*1.4/10;c.beginPath();c.moveTo(gg.x+Math.cos(a)*gg.r*.7,gg.y+Math.sin(a)*gg.r*.7);c.lineTo(gg.x+Math.cos(a)*gg.r*.84,gg.y+Math.sin(a)*gg.r*.84);c.stroke()}
        c.strokeStyle="#c8322a";c.lineWidth=3*u;c.beginPath();c.arc(gg.x,gg.y,gg.r*.78,Math.PI*1.95,Math.PI*2.2);c.stroke()}
      // lamp cords
      for(const b of this.bulbs){c.strokeStyle="#1a0f08";c.lineWidth=2*u;c.beginPath();c.moveTo(b.x,0);c.lineTo(b.x,b.y+b.len);c.stroke();c.fillStyle="#7a5416";c.fillRect(b.x-5*u,b.y+b.len-2*u,10*u,9*u)}
    });
  },
  draw(c,t,dt,w,h){
    const u=this.u;c.drawImage(this.L,0,0,w,h);
    // great dim wheels far behind
    const dg=(g,rot,a)=>{const q=g.spr,ro=q.S/2;c.globalAlpha=a*.85;c.drawImage(this.shd,g.x-ro*1.14+ro*.06,g.y-ro*1.14+ro*.11,ro*2.28,ro*2.28);c.globalAlpha=a;c.save();c.translate(g.x,g.y);c.rotate(rot);c.drawImage(q.cv,-ro,-ro,q.S,q.S);c.restore();
      c.globalCompositeOperation="overlay";c.globalAlpha=a*.42;c.drawImage(this.lit,g.x-ro,g.y-ro,ro*2,ro*2);c.globalCompositeOperation="source-over";c.globalAlpha=1};
    for(const g of this.back)dg(g,t*g.w,.18);
    // the working trains (big wheels first, so small ones sit on top of them)
    for(const g of this.gears)dg(g,g.rot0+t*g.w,1);
    // the skeleton clock: its own wheels show through the dial, and the hands tell the real time
    {const k=this.clock,x=k.x,y=k.y,r=k.r,d=new Date(),sec=d.getSeconds()+d.getMilliseconds()/1000,mn=d.getMinutes()+sec/60,hr=(d.getHours()%12)+mn/60;
      c.fillStyle="rgba(10,6,3,.55)";c.beginPath();c.arc(x+5*u,y+7*u,r*1.12,0,7);c.fill();
      c.fillStyle="#1d130b";c.beginPath();c.arc(x,y,r*1.02,0,7);c.fill();
      stGear(c,x-r*.34,y+r*.26,r*.36,22,t*.5,Object.assign({sp:5},ST_MET.brass));stGear(c,x+r*.3,y+r*.2,r*.28,18,-t*.5*22/18+.3,Object.assign({sp:4},ST_MET.copper));stGear(c,x+r*.02,y-r*.36,r*.3,20,t*.3,Object.assign({sp:5},ST_MET.steel));
      const g=stMetal(c,x,y,["#fff6c8","#a8761a","#ffe9a0","#7a5416","#f6dc8c","#96700f","#fff6c8","#7a5416","#fff6c8"],.5);c.strokeStyle=g;c.lineWidth=r*.13;c.beginPath();c.arc(x,y,r*1.04,0,7);c.stroke();c.strokeStyle="rgba(40,22,8,.8)";c.lineWidth=1.4;c.beginPath();c.arc(x,y,r*1.105,0,7);c.stroke();c.beginPath();c.arc(x,y,r*.975,0,7);c.stroke();
      c.strokeStyle="rgba(255,236,170,.9)";c.lineWidth=r*.035;c.beginPath();c.arc(x,y,r*.8,0,7);c.stroke();
      const RN=["XII","I","II","III","IV","V","VI","VII","VIII","IX","X","XI"];c.fillStyle="#fff0c4";c.font=`700 ${r*.15}px Georgia,serif`;c.textAlign="center";c.textBaseline="middle";
      for(let i=0;i<12;i++){const a=i*Math.PI/6-Math.PI/2;c.save();c.translate(x+Math.cos(a)*r*.88,y+Math.sin(a)*r*.88);c.rotate(a+Math.PI/2);c.fillText(RN[i],0,0);c.restore()}
      c.strokeStyle="rgba(255,236,170,.8)";c.lineWidth=1;for(let i=0;i<60;i++){const a=i*Math.PI/30;c.beginPath();c.moveTo(x+Math.cos(a)*r*.77,y+Math.sin(a)*r*.77);c.lineTo(x+Math.cos(a)*r*(i%5?.74:.7),y+Math.sin(a)*r*(i%5?.74:.7));c.stroke()}
      const hand=(a,len,wd,col,tail)=>{c.save();c.translate(x,y);c.shadowColor="rgba(0,0,0,.6)";c.shadowBlur=r*.05;c.shadowOffsetX=r*.02;c.shadowOffsetY=r*.035;c.rotate(a);c.fillStyle=col;c.strokeStyle="rgba(20,10,4,.7)";c.lineWidth=1;c.beginPath();c.moveTo(-wd,tail);c.lineTo(-wd*1.6,-len*.55);c.lineTo(0,-len);c.lineTo(wd*1.6,-len*.55);c.lineTo(wd,tail);c.closePath();c.fill();c.stroke();c.restore()};
      hand(hr*Math.PI/6,r*.5,r*.03,"#f6dc8c",r*.1);hand(mn*Math.PI/30,r*.72,r*.022,"#f6dc8c",r*.12);
      c.save();c.translate(x,y);c.rotate(Math.floor(sec)*Math.PI/30+Math.min(1,(sec%1)*8)*Math.PI/30-Math.PI/30);c.strokeStyle="#e0483a";c.lineWidth=1.6*u;c.beginPath();c.moveTo(0,r*.16);c.lineTo(0,-r*.76);c.stroke();c.fillStyle="#e0483a";c.beginPath();c.arc(0,r*.1,r*.03,0,7);c.fill();c.restore();
      c.fillStyle="#7a5416";c.beginPath();c.arc(x,y,r*.05,0,7);c.fill();c.fillStyle="#fff0b0";c.beginPath();c.arc(x,y,r*.022,0,7);c.fill();c.save();c.beginPath();c.arc(x,y,r*.97,0,7);c.clip();const gl=c.createLinearGradient(x-r,y-r,x+r,y+r);gl.addColorStop(0,"rgba(255,255,255,.2)");gl.addColorStop(.3,"rgba(255,255,255,.02)");gl.addColorStop(.44,"rgba(255,255,255,.12)");gl.addColorStop(.52,"rgba(255,255,255,0)");gl.addColorStop(1,"rgba(0,0,10,.2)");c.fillStyle=gl;c.fillRect(x-r,y-r,2*r,2*r);c.restore();c.textBaseline="alphabetic"}
    // the automatic movement: train wheels turn under the bridges, the escape wheel ticks, the pallet fork rocks,
    // the balance swings on its breathing hairspring, and the rotor sways over it all
    {const b=this.bal,x=b.x,y=b.y,M=this.mvM,S=this.mvS,beat=t*Math.PI*2*2.5,sw=Math.sin(beat)*1.3,G=ST_MET.gold;
      c.drawImage(this.mv0,x-S/2,y-S/2,S,S);
      c.save();c.shadowColor="rgba(0,0,0,.5)";c.shadowBlur=M*.04;c.shadowOffsetY=M*.02;
      stGear(c,x+M*.02,y-M*.02,M*.3,48,t*.05,Object.assign({sp:5,th:M*.018},G));stGear(c,x+M*.36,y-M*.34,M*.2,40,-t*.12,Object.assign({sp:5,th:M*.016},G));stGear(c,x+M*.56,y+M*.04,M*.19,38,t*Math.PI/30,Object.assign({sp:5,th:M*.016},G));c.restore();
      c.drawImage(this.mv1,x-S/2,y-S/2,S,S);this.mvJ(c,x+M*.02,y-M*.02,M*.036);
      // escape wheel: club teeth, moving one half-tooth per beat
      {const ex=x+M*.36,ey=y+M*.5,r=M*.15,tk=Math.floor(t*5)*(Math.PI/15)+Math.min(1,(t*5%1)*6)*(Math.PI/15);c.save();c.translate(ex,ey);c.rotate(tk);
        c.fillStyle="#e6c15a";c.strokeStyle="rgba(60,40,8,.8)";c.lineWidth=M*.006;c.beginPath();for(let i=0;i<15;i++){const a=i*Math.PI*2/15;c.lineTo(Math.cos(a)*r*.62,Math.sin(a)*r*.62);c.lineTo(Math.cos(a+.2)*r*.98,Math.sin(a+.2)*r*.98);c.lineTo(Math.cos(a+.3)*r,Math.sin(a+.3)*r);c.lineTo(Math.cos(a+.27)*r*.62,Math.sin(a+.27)*r*.62)}c.closePath();
        for(let i=0;i<5;i++){const a0=i*Math.PI*2/5+.3,a1=(i+1)*Math.PI*2/5-.3;c.moveTo(Math.cos(a0)*r*.5,Math.sin(a0)*r*.5);c.arc(0,0,r*.5,a0,a1);c.lineTo(Math.cos(a1-.1)*r*.2,Math.sin(a1-.1)*r*.2);c.arc(0,0,r*.2,a1-.1,a0+.1,true);c.closePath()}
        c.fill("evenodd");c.stroke();c.restore();this.mvJ(c,ex,ey,M*.024)}
      // pallet fork with its two ruby pallets
      {const px=x+M*.08,py=y+M*.47,a=Math.sin(beat)*.16;c.save();c.translate(px,py);c.rotate(a);c.strokeStyle="#c9ced6";c.lineCap="round";c.lineWidth=M*.03;c.beginPath();c.moveTo(-M*.2,0);c.lineTo(M*.1,0);c.moveTo(M*.1,0);c.lineTo(M*.2,-M*.09);c.moveTo(M*.1,0);c.lineTo(M*.2,M*.1);c.stroke();
        c.strokeStyle="rgba(40,44,54,.6)";c.lineWidth=M*.006;c.beginPath();c.moveTo(-M*.2,0);c.lineTo(M*.1,0);c.stroke();c.strokeStyle="#c9ced6";c.lineWidth=M*.02;c.beginPath();c.moveTo(-M*.2,-M*.035);c.lineTo(-M*.24,-M*.035);c.moveTo(-M*.2,M*.035);c.lineTo(-M*.24,M*.035);c.stroke();
        c.fillStyle="#d81f4a";c.fillRect(M*.18,-M*.115,M*.045,M*.03);c.fillRect(M*.18,M*.085,M*.045,M*.03);c.restore();this.mvJ(c,px,py,M*.022)}
      // hairspring (blued) and balance wheel with timing screws
      {const bx=x-M*.3,by=y+M*.44,r=M*.34;
        c.strokeStyle="rgba(52,84,170,.95)";c.lineWidth=M*.007;c.beginPath();const turns=9,br=1+Math.sin(beat)*.05;for(let a=0;a<turns*Math.PI*2;a+=.16){const q=M*.04+a/(turns*Math.PI*2)*M*.2*br;c.lineTo(bx+Math.cos(a+sw)*q,by+Math.sin(a+sw)*q)}c.stroke();
        c.save();c.translate(bx,by);c.shadowColor="rgba(0,0,0,.5)";c.shadowBlur=M*.045;c.shadowOffsetY=M*.022;c.rotate(sw);const g=c.createLinearGradient(-r,-r,r,r);g.addColorStop(0,"#fff0b0");g.addColorStop(.5,"#d9a93a");g.addColorStop(1,"#9a7016");
        c.strokeStyle=g;c.lineWidth=r*.11;c.beginPath();c.arc(0,0,r*.9,0,7);c.stroke();c.strokeStyle="rgba(60,40,8,.8)";c.lineWidth=M*.005;c.beginPath();c.arc(0,0,r*.955,0,7);c.stroke();c.beginPath();c.arc(0,0,r*.845,0,7);c.stroke();
        c.strokeStyle=g;c.lineWidth=r*.07;c.lineCap="butt";for(let i=0;i<3;i++){const a=i*Math.PI*2/3+.5;c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a)*r*.86,Math.sin(a)*r*.86);c.stroke()}
        for(let i=0;i<12;i++){const a=i*Math.PI/6+.26;c.fillStyle="#f6dc8c";c.beginPath();c.arc(Math.cos(a)*r*1.0,Math.sin(a)*r*1.0,r*.05,0,7);c.fill();c.strokeStyle="rgba(60,40,8,.8)";c.lineWidth=M*.004;c.stroke();c.beginPath();c.moveTo(Math.cos(a)*r*.96,Math.sin(a)*r*.96);c.lineTo(Math.cos(a)*r*1.04,Math.sin(a)*r*1.04);c.stroke()}
        c.fillStyle="#d81f4a";c.beginPath();c.arc(Math.cos(-.2)*r*.2,Math.sin(-.2)*r*.2,r*.035,0,7);c.fill();c.fillStyle="#d9a93a";c.beginPath();c.arc(0,0,r*.1,0,7);c.fill();c.restore()}
      c.drawImage(this.mv2,x-S/2,y-S/2,S,S);
      // the rotor: a skeleton half-ring that swings as if the watch were on a wrist
      {const ph=-Math.PI/2+Math.sin(t*.55)*1.25+Math.sin(t*1.7)*.12,h=1.35;c.save();c.translate(x,y);c.rotate(ph);
        const g=stMetal(c,0,0,["#fff3c0","#b98a2a","#ffe9a0","#8a6414","#f6dc8c","#a87c20","#fff3c0","#8a6414","#ffe9a0","#b98a2a","#fff3c0"],0);
        c.shadowColor="rgba(0,0,0,.6)";c.shadowBlur=M*.09;c.shadowOffsetX=M*.02;c.shadowOffsetY=M*.045;c.fillStyle=g;c.strokeStyle="rgba(60,40,8,.75)";c.lineWidth=M*.008;c.beginPath();c.arc(0,0,M*.96,-h,h);c.arc(0,0,M*.76,h,-h,true);c.closePath();c.fill();c.stroke();
        c.save();c.beginPath();c.arc(0,0,M*.96,-h,h);c.arc(0,0,M*.76,h,-h,true);c.closePath();c.clip();c.shadowColor="transparent";c.strokeStyle="rgba(255,255,255,.16)";c.lineWidth=M*.006;for(let k=-60;k<=60;k++){const a=k*.0233;c.beginPath();c.moveTo(Math.cos(a)*M*.76,Math.sin(a)*M*.76);c.lineTo(Math.cos(a)*M*.96,Math.sin(a)*M*.96);c.stroke()}c.restore();
        c.beginPath();c.moveTo(Math.cos(-h+.12)*M*.77,Math.sin(-h+.12)*M*.77);c.quadraticCurveTo(M*.2,-M*.1,M*.1,-M*.07);c.lineTo(M*.1,M*.07);c.quadraticCurveTo(M*.2,M*.1,Math.cos(h-.12)*M*.77,Math.sin(h-.12)*M*.77);c.lineTo(Math.cos(h-.32)*M*.77,Math.sin(h-.32)*M*.77);c.quadraticCurveTo(M*.34,0,Math.cos(-h+.32)*M*.77,Math.sin(-h+.32)*M*.77);c.closePath();c.fillStyle=g;c.fill();c.stroke();
        c.fillStyle=g;c.beginPath();c.arc(0,0,M*.13,0,7);c.fill();c.stroke();c.shadowColor="transparent";c.strokeStyle="rgba(255,250,220,.75)";c.lineWidth=M*.012;c.beginPath();c.arc(0,0,M*.772,-h+.03,h-.03);c.stroke();c.fillStyle="rgba(60,40,8,.75)";c.font=`700 ${M*.07}px Georgia,serif`;c.textAlign="center";c.textBaseline="middle";c.save();c.rotate(Math.PI/2);c.fillText("21K",0,-M*.86);c.restore();c.restore();
        this.mvSc(c,x,y,M*.05,ph)}
      // a soft reflection on the crystal
      c.save();c.beginPath();c.arc(x,y,M,0,7);c.clip();const gl=c.createLinearGradient(x-M,y-M,x+M,y+M);gl.addColorStop(0,"rgba(255,255,255,.16)");gl.addColorStop(.28,"rgba(255,255,255,.02)");gl.addColorStop(.42,"rgba(255,255,255,.13)");gl.addColorStop(.5,"rgba(255,255,255,0)");gl.addColorStop(1,"rgba(0,0,20,.14)");c.fillStyle=gl;c.fillRect(x-M,y-M,2*M,2*M);c.restore();c.textBaseline="alphabetic"}
    // gauge needles tremble
    for(const g of this.gauges){const a=Math.PI*.8+(.55+.18*Math.sin(t*.7+g.ph)+.03*Math.sin(t*19+g.ph))*Math.PI*1.4;c.strokeStyle="#1a0f08";c.lineWidth=2*u;c.lineCap="round";c.beginPath();c.moveTo(g.x-Math.cos(a)*g.r*.16,g.y-Math.sin(a)*g.r*.16);c.lineTo(g.x+Math.cos(a)*g.r*.72,g.y+Math.sin(a)*g.r*.72);c.stroke();c.fillStyle="#7a5416";c.beginPath();c.arc(g.x,g.y,g.r*.1,0,7);c.fill();
      c.fillStyle="rgba(255,255,255,.18)";c.beginPath();c.ellipse(g.x-g.r*.25,g.y-g.r*.35,g.r*.42,g.r*.2,-.6,0,7);c.fill()}
    // lamps with glowing filaments
    for(const b of this.bulbs){const sway=Math.sin(t*.9+b.ph)*.05,gl=.82+.12*Math.sin(t*7+b.ph)+.06*Math.sin(t*23+b.ph),bx=b.x+Math.sin(sway)*b.len,by=b.y+b.len+20*u;
      const g=c.createRadialGradient(bx,by,2,bx,by,150*u);g.addColorStop(0,`rgba(255,190,90,${.36*gl})`);g.addColorStop(1,"rgba(255,190,90,0)");c.fillStyle=g;c.fillRect(bx-150*u,by-150*u,300*u,300*u);
      c.fillStyle=`rgba(255,226,150,${.28*gl})`;c.strokeStyle="rgba(255,236,190,.55)";c.lineWidth=1.2;c.beginPath();c.moveTo(bx-5*u,by-14*u);c.bezierCurveTo(bx-18*u,by-4*u,bx-15*u,by+18*u,bx,by+19*u);c.bezierCurveTo(bx+15*u,by+18*u,bx+18*u,by-4*u,bx+5*u,by-14*u);c.closePath();c.fill();c.stroke();
      c.strokeStyle=`rgba(255,${Math.round(190+50*gl)},110,${gl})`;c.lineWidth=1.8*u;c.beginPath();c.moveTo(bx-4*u,by-10*u);for(let k=0;k<=6;k++)c.lineTo(bx-5*u+k*1.7*u,by+(k%2?8:-2)*u);c.lineTo(bx+4*u,by-10*u);c.stroke()}
    // steam from the valves
    for(const v of this.vents){const on=Math.sin(t*.6+v.x)>.2;if(on&&this.puffs.length<46&&Math.random()<.5)this.puffs.push({x:v.x,y:v.y,vx:rr(18,46)*u,vy:rr(-34,-12)*u,r:rr(5,9)*u,l:1})}
    this.puffs=this.puffs.filter(p=>(p.l-=dt*.5)>0);for(const p of this.puffs){p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=16*u*dt;c.fillStyle=`rgba(235,225,210,${p.l*.26})`;c.beginPath();c.arc(p.x,p.y,p.r,0,7);c.fill()}
    // dust in the lamplight
    for(let i=0;i<16;i++){const x=(i*197+t*7)%w,y=(i*131+t*4+Math.sin(t+i)*8)%h,a=.2+.2*Math.sin(t*1.3+i);c.fillStyle=`rgba(255,220,160,${a})`;c.beginPath();c.arc(x,y,1.3,0,7);c.fill()}
  }};
/* ===== level rewards: 별빛 천문대 (Lv 40) and 초신성 (Lv 50) ===== */
SCENES.starobs={
  init(w,h){
    const u=this.u=uOf(h),R=stRand(404);
    this.tw=many(Math.round(46*area(w,h)),()=>({x:rr(0,w),y:rr(0,h*.62),s:rr(.8,2),ph:rr(0,6),sp:rr(1,3)}));this.sh=[];this.next=2;
    this.ff=many(Math.round(14*area(w,h)),()=>({x:rr(0,w),y:rr(h*.66,h*.95),ph:rr(0,6),v:rr(.2,.6)}));
    this.obs={x:w*(w<700?.72:.76),y:h*.66,s:u*(w<700?.8:1.15)};
    this.L=stLayer(w,h,c=>{
      c.fillStyle=skyGrad(c,h,[[0,"#03040f"],[.35,"#0a1233"],[.6,"#172a5c"],[.72,"#2b4a7a"],[.78,"#3f6a8c"]]);c.fillRect(0,0,w,h);
      // the Milky Way: a soft band of dust with thousands of faint stars, running up to the right
      c.save();c.translate(w*.45,h*.3);c.rotate(-.5);for(let i=0;i<60;i++){const x=R(-w*.7,w*.7),y=R(-1,1)*R(0,1)*h*.11,r=R(60,170)*u;const g=c.createRadialGradient(x,y,0,x,y,r);const col=["190,170,255","255,210,180","150,190,255","255,255,255"][Math.floor(R(0,4))];g.addColorStop(0,`rgba(${col},${R(.03,.075)})`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
      for(let i=0;i<Math.round(1500*area(w,h));i++){const x=R(-w*.75,w*.75),y=R(-1,1)*R(0,1)*h*.12;c.fillStyle=`rgba(255,255,255,${R(.15,.75)})`;c.fillRect(x,y,R(.5,1.3),R(.5,1.3))}
      c.fillStyle="rgba(4,6,20,.35)";for(let i=0;i<9;i++){c.beginPath();c.ellipse(R(-w*.6,w*.6),R(-.03,.03)*h,R(50,150)*u,R(6,14)*u,R(-.2,.2),0,7);c.fill()}c.restore();
      // stars: many small, some bright with a glow and a tint
      for(let i=0;i<Math.round(520*area(w,h));i++){c.fillStyle=`rgba(255,255,255,${R(.25,.9)})`;const s=R(.5,1.5);c.fillRect(R(0,w),R(0,h*.7),s,s)}
      for(let i=0;i<26;i++){const x=R(0,w),y=R(0,h*.6),r=R(1.2,2.4)*u,col=["255,255,255","190,215,255","255,225,190"][i%3];const g=c.createRadialGradient(x,y,0,x,y,r*6);g.addColorStop(0,`rgba(${col},.55)`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.fillRect(x-r*6,y-r*6,r*12,r*12);c.fillStyle=`rgb(${col})`;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
      // a constellation drawn in faint lines
      {const P=[[.14,.2],[.19,.28],[.25,.25],[.3,.33],[.27,.42],[.19,.4]].map(([a,b])=>[w*a,h*b]);c.strokeStyle="rgba(170,200,255,.28)";c.lineWidth=1;c.beginPath();P.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.lineTo(P[1][0],P[1][1]);c.stroke();for(const p of P){c.fillStyle="#eaf2ff";c.beginPath();c.arc(p[0],p[1],2.2*u,0,7);c.fill()}}
      // glow along the horizon, mountain ranges fading with distance
      const hg=c.createLinearGradient(0,h*.55,0,h*.8);hg.addColorStop(0,"rgba(90,160,200,0)");hg.addColorStop(1,"rgba(110,190,210,.3)");c.fillStyle=hg;c.fillRect(0,h*.55,w,h*.25);
      const range=(y,amp,len,col,seed)=>{const Q=stRand(seed);c.fillStyle=col;c.beginPath();c.moveTo(0,h);let yy=y;for(let x=0;x<=w+len;x+=len){yy=y-Q(.2,1)*amp;c.lineTo(x,yy);c.lineTo(x+len*.5,y-Q(0,.5)*amp)}c.lineTo(w,h);c.fill()};
      range(h*.72,h*.13,w/7,"#1b2f55",3);range(h*.76,h*.1,w/9,"#13233f",5);range(h*.8,h*.07,w/6,"#0c1830",8);
      // the lake: the sky upside down, dimmer, with a band of light
      const lg=c.createLinearGradient(0,h*.8,0,h);lg.addColorStop(0,"#1c355c");lg.addColorStop(.4,"#0c1a36");lg.addColorStop(1,"#050a18");c.fillStyle=lg;c.fillRect(0,h*.8,w,h*.2);
      for(let i=0;i<Math.round(120*area(w,h));i++){c.fillStyle=`rgba(255,255,255,${R(.08,.35)})`;c.fillRect(R(0,w),R(h*.81,h),R(1,5),1)}
      // the hill with the observatory
      {const o=this.obs,s=o.s,x=o.x,y=o.y;c.fillStyle="#070d1e";c.beginPath();c.moveTo(x-330*s,h*.86);c.quadraticCurveTo(x-150*s,y+10*s,x,y+18*s);c.quadraticCurveTo(x+170*s,y+12*s,x+340*s,h*.88);c.lineTo(x+340*s,h);c.lineTo(x-330*s,h);c.fill();
        for(let i=0;i<9;i++){const tx=x-250*s+i*62*s+R(-10,10)*s,ty=y+34*s+Math.abs(i-4)*7*s,ts=R(.7,1.2)*s;c.fillStyle="#050a16";for(let k=0;k<3;k++){c.beginPath();c.moveTo(tx,ty-46*ts+k*11*ts);c.lineTo(tx-(8+k*5)*ts,ty-18*ts+k*10*ts);c.lineTo(tx+(8+k*5)*ts,ty-18*ts+k*10*ts);c.fill()}}
        // building and dome, lit from the upper left by starlight
        let g=c.createLinearGradient(x-46*s,0,x+46*s,0);g.addColorStop(0,"#9fb0c8");g.addColorStop(.5,"#5f6f8a");g.addColorStop(1,"#27324a");c.fillStyle=g;c.fillRect(x-46*s,y-22*s,92*s,42*s);
        c.fillStyle="#1a2338";c.fillRect(x-50*s,y-26*s,100*s,6*s);
        g=c.createRadialGradient(x-18*s,y-62*s,4*s,x,y-26*s,56*s);g.addColorStop(0,"#f1f5fb");g.addColorStop(.5,"#a9b7cc");g.addColorStop(1,"#39465f");c.fillStyle=g;c.beginPath();c.arc(x,y-26*s,46*s,Math.PI,0);c.fill();
        c.strokeStyle="rgba(20,28,46,.5)";c.lineWidth=1;for(let k=1;k<6;k++){c.beginPath();c.ellipse(x,y-26*s,46*s*Math.abs(Math.cos(k*.52)),46*s,0,Math.PI,0);c.stroke()}
        c.fillStyle="#060a16";c.beginPath();c.moveTo(x+6*s,y-26*s);c.lineTo(x+10*s,y-71*s);c.lineTo(x+24*s,y-66*s);c.lineTo(x+22*s,y-26*s);c.fill();
        // the telescope looking out of the slit
        c.save();c.translate(x+15*s,y-52*s);c.rotate(-1.05);g=c.createLinearGradient(0,-6*s,0,6*s);g.addColorStop(0,"#e8edf5");g.addColorStop(1,"#5a6880");c.fillStyle=g;c.fillRect(-6*s,-5*s,44*s,10*s);c.fillStyle="#2a3550";c.fillRect(36*s,-6.500*s,6*s,13*s);c.restore();
        this.win=[[x-30*s,y-10*s],[x-8*s,y-10*s],[x+16*s,y-10*s]].map(([a,b])=>({x:a,y:b,w:12*s,h:16*s}));c.fillStyle="#121a2e";c.fillRect(x-6*s,y+2*s,12*s,18*s)}
    });
  },
  draw(c,t,dt,w,h){
    const u=this.u;c.drawImage(this.L,0,0,w,h);
    // faint aurora curtains low in the sky
    c.save();c.globalCompositeOperation="lighter";for(let k=0;k<3;k++){const g=c.createLinearGradient(0,h*.42,0,h*.72);g.addColorStop(0,"rgba(80,255,190,0)");g.addColorStop(.6,`rgba(${k===1?120:70},255,${k===2?240:180},.07)`);g.addColorStop(1,"rgba(80,255,190,0)");c.fillStyle=g;c.beginPath();c.moveTo(0,h*.74);for(let x=0;x<=w;x+=28)c.lineTo(x,h*(.5+k*.03)+Math.sin(x/210+t*.25+k*2)*h*.04);c.lineTo(w,h*.74);c.fill()}c.restore();
    // twinkling
    for(const s of this.tw){const a=.35+.65*Math.abs(Math.sin(t*s.sp+s.ph)),r=s.s*u;c.fillStyle=`rgba(255,255,255,${a})`;c.fillRect(s.x-.6,s.y-r*2.2*a,1.2,r*4.4*a);c.fillRect(s.x-r*2.2*a,s.y-.6,r*4.4*a,1.2);c.beginPath();c.arc(s.x,s.y,r*.8,0,7);c.fill()}
    // shooting stars
    this.next-=dt;if(this.next<=0){this.next=rr(2.5,7);this.sh.push({x:rr(w*.1,w*.9),y:rr(0,h*.3),vx:rr(-520,-260)*u,vy:rr(160,300)*u,l:1})}
    this.sh=this.sh.filter(s=>(s.l-=dt*1.1)>0);for(const s of this.sh){s.x+=s.vx*dt;s.y+=s.vy*dt;const g=c.createLinearGradient(s.x,s.y,s.x-s.vx*.16,s.y-s.vy*.16);g.addColorStop(0,`rgba(255,255,255,${s.l})`);g.addColorStop(1,"rgba(255,255,255,0)");c.strokeStyle=g;c.lineWidth=2*u;c.lineCap="round";c.beginPath();c.moveTo(s.x,s.y);c.lineTo(s.x-s.vx*.16,s.y-s.vy*.16);c.stroke()}
    // observatory windows, a light sweeping from the dome now and then
    for(const k of this.win||[]){c.fillStyle=`rgba(255,214,130,${.75+.15*Math.sin(t*2+k.x)})`;c.fillRect(k.x,k.y,k.w,k.h)}
    {const o=this.obs,s=o.s,x=o.x+15*s,y=o.y-52*s,a=-1.05;c.save();c.translate(x,y);c.rotate(a);const g=c.createLinearGradient(40*s,0,420*s,0);g.addColorStop(0,`rgba(190,220,255,${.16+.06*Math.sin(t*.8)})`);g.addColorStop(1,"rgba(190,220,255,0)");c.fillStyle=g;c.beginPath();c.moveTo(40*s,-6*s);c.lineTo(420*s,-46*s);c.lineTo(420*s,46*s);c.lineTo(40*s,6*s);c.fill();c.restore()}
    // lake shimmer and fireflies
    for(let i=0;i<22;i++){const x=(i*173+t*9)%w,y=h*.82+((i*61)%Math.round(h*.16)),a=.12+.2*Math.abs(Math.sin(t*1.7+i));c.fillStyle=`rgba(200,225,255,${a})`;c.fillRect(x,y,(8+i%5*4)*u,1.2)}
    for(const f of this.ff){const x=f.x+Math.sin(t*f.v+f.ph)*30,y=f.y+Math.cos(t*f.v*1.3+f.ph)*14,a=.3+.7*Math.abs(Math.sin(t*2+f.ph));c.fillStyle=`rgba(220,255,160,${a})`;c.beginPath();c.arc(x,y,1.7,0,7);c.fill()}
  }};
SCENES.nova={
  init(w,h){
    const u=this.u=uOf(h),R=stRand(909);this.cx=w*(w<700?.5:.62);this.cy=h*(w<700?.34:.42);
    this.pt=many(Math.round(90*area(w,h)),()=>({a:rr(0,6.283),d:rr(0,1),v:rr(.05,.22),s:rr(.8,2.4),c:["255,240,200","255,170,110","255,120,190","170,190,255"][Math.floor(rr(0,4))]}));
    this.L=stLayer(w,h,c=>{
      c.fillStyle="#02020a";c.fillRect(0,0,w,h);
      // nebula: layers of coloured gas around the blast
      for(let i=0;i<90;i++){const a=R(0,6.283),d=Math.pow(R(0,1),.7)*Math.max(w,h)*.55,x=this.cx+Math.cos(a)*d,y=this.cy+Math.sin(a)*d*.8,r=R(60,220)*u,col=["255,90,140","255,150,70","120,90,255","60,170,220","255,210,150"][Math.floor(R(0,5))];const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${col},${R(.04,.11)})`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
      for(let i=0;i<Math.round(700*area(w,h));i++){c.fillStyle=`rgba(255,255,255,${R(.2,.9)})`;const s=R(.5,1.6);c.fillRect(R(0,w),R(0,h),s,s)}
      // filaments thrown out by the explosion
      c.save();c.translate(this.cx,this.cy);c.globalCompositeOperation="lighter";c.lineCap="round";
      for(let i=0;i<120;i++){const a=R(0,6.283),r0=R(40,120)*u,r1=r0+R(60,330)*u,bend=R(-.25,.25),col=["255,150,90","255,90,150","255,220,160","150,130,255"][Math.floor(R(0,4))];
        c.strokeStyle=`rgba(${col},${R(.05,.2)})`;c.lineWidth=R(.8,2.6)*u;c.beginPath();c.moveTo(Math.cos(a)*r0,Math.sin(a)*r0*.85);c.quadraticCurveTo(Math.cos(a+bend)*(r0+r1)/2,Math.sin(a+bend)*(r0+r1)/2*.85,Math.cos(a+bend*1.6)*r1,Math.sin(a+bend*1.6)*r1*.85);c.stroke()}
      c.restore();
      // a dark planet and its moon in front
      {const x=w*.14,y=h*.86,r=150*u;let g=c.createRadialGradient(x+r*.5,y-r*.6,r*.1,x,y,r);g.addColorStop(0,"#5a3550");g.addColorStop(.5,"#231428");g.addColorStop(1,"#05030a");c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,7);c.fill();
        c.strokeStyle="rgba(255,170,120,.45)";c.lineWidth=2*u;c.beginPath();c.arc(x,y,r,-1.5,-.05);c.stroke();
        const mx=w*.3,my=h*.74,mr=20*u;g=c.createRadialGradient(mx+mr*.4,my-mr*.5,1,mx,my,mr);g.addColorStop(0,"#d9b8b0");g.addColorStop(1,"#1a1016");c.fillStyle=g;c.beginPath();c.arc(mx,my,mr,0,7);c.fill()}
    });
    // the rays of the core, turned slowly each frame
    const S=Math.ceil(Math.min(w,h)*.9);this.rs=S;this.rays=stLayer(S,S,c=>{c.translate(S/2,S/2);for(let i=0;i<46;i++){const a=R(0,6.283),len=R(.18,.5)*S,wd=R(.006,.03);const g=c.createLinearGradient(0,0,Math.cos(a)*len,Math.sin(a)*len);g.addColorStop(0,"rgba(255,245,220,.5)");g.addColorStop(1,"rgba(255,180,120,0)");c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a-wd)*len,Math.sin(a-wd)*len);c.lineTo(Math.cos(a+wd)*len,Math.sin(a+wd)*len);c.fill()}});
  },
  draw(c,t,dt,w,h){
    const u=this.u,x=this.cx,y=this.cy;c.drawImage(this.L,0,0,w,h);
    c.save();c.globalCompositeOperation="lighter";
    // shock waves rolling outward
    for(let k=0;k<3;k++){const p=((t*.09+k/3)%1),r=(40+p*520)*u,a=(1-p)*.5;c.strokeStyle=`rgba(255,${Math.round(200-p*90)},${Math.round(150+p*80)},${a})`;c.lineWidth=(10-p*8)*u;c.beginPath();c.ellipse(x,y,r,r*.85,0,0,7);c.stroke();c.strokeStyle=`rgba(255,255,255,${a*.6})`;c.lineWidth=1.5*u;c.beginPath();c.ellipse(x,y,r+7*u,(r+7*u)*.85,0,0,7);c.stroke()}
    // rays, two layers turning opposite ways
    const pul=1+.06*Math.sin(t*2.2),S=this.rs;c.save();c.translate(x,y);c.rotate(t*.03);c.globalAlpha=.8;c.drawImage(this.rays,-S/2*pul,-S/2*pul,S*pul,S*pul);c.rotate(-t*.07+1);c.globalAlpha=.5;c.drawImage(this.rays,-S*.36,-S*.36,S*.72,S*.72);c.restore();c.globalAlpha=1;
    // matter streaming away
    for(const p of this.pt){p.d+=p.v*dt;if(p.d>1){p.d=0;p.a=rr(0,6.283)}const r=(30+p.d*p.d*620)*u,px=x+Math.cos(p.a)*r,py=y+Math.sin(p.a)*r*.85,a=(1-p.d)*.9;c.fillStyle=`rgba(${p.c},${a})`;c.beginPath();c.arc(px,py,p.s*u*(1+p.d),0,7);c.fill()}
    // the core: white heart, golden and rose halos, a lens streak
    const core=(r,col,a)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${col},${a})`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)};
    core(300*u*pul,"255,120,170",.2);core(170*u*pul,"255,190,110",.45);core(80*u*pul,"255,240,200",.9);core(34*u*pul,"255,255,255",1);
    const fl=c.createLinearGradient(x-420*u,0,x+420*u,0);fl.addColorStop(0,"rgba(180,200,255,0)");fl.addColorStop(.5,`rgba(220,230,255,${.5+.2*Math.sin(t*3)})`);fl.addColorStop(1,"rgba(180,200,255,0)");c.fillStyle=fl;c.fillRect(x-420*u,y-2*u,840*u,4*u);
    c.restore();
    for(let i=0;i<18;i++){const sx=(i*197)%w,sy=(i*131)%h,a=Math.max(0,Math.sin(t*2.3+i*1.7));c.fillStyle=`rgba(255,255,255,${a})`;c.fillRect(sx-.7,sy-4*a,1.4,8*a);c.fillRect(sx-4*a,sy-.7,8*a,1.4)}
  }};
/* ===== 로열 카지노 (third build): one room in one-point perspective. Everything is placed in metres and projected
   through a single camera, so walls, tables, machines and people all shrink with distance the same way.
   Slot machines stand along the walls (never in front of the tables); people have real proportions. ===== */
SCENES.casino={
  init(w,h){
    const R=stRand(77),F=this.F=Math.min(h,w*1.7),cx=w/2,hy=h*.36,EY=this.EY=2.3,ZW=13,CH=4.3;
    const P=this.P=(X,Y,Z)=>[cx+X*F/Z,hy+(EY-Y)*F/Z],pm=Z=>F/Z;
    const XW=Math.max(3.4,Math.min(7.5,(w/2)/pm(ZW)*.56)),bw=Math.min(2.6,XW-2.3);
    const poly=(c,p)=>{c.beginPath();for(let i=0;i<p.length;i++)i?c.lineTo(p[i][0],p[i][1]):c.moveTo(p[i][0],p[i][1]);c.closePath()};
    const ell=(c,X,Y,Z,rx,rz)=>{c.beginPath();for(let i=0;i<=28;i++){const a=i/28*Math.PI*2,p=P(X+Math.cos(a)*rx,Y,Z+Math.sin(a)*rz);i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])}c.closePath()};
    const lg=(c,x0,y0,x1,y1,st)=>{const g=c.createLinearGradient(x0,y0,x1,y1);for(const s of st)g.addColorStop(s[0],s[1]);return g};
    const rg=(c,x,y,r,st)=>{const g=c.createRadialGradient(x,y,0,x,y,r);for(const s of st)g.addColorStop(s[0],s[1]);return g};
    const fr=(X0,Y1,X1,Y0,Z)=>{const a=P(X0,Y1,Z),b=P(X1,Y0,Z);return[a[0],a[1],b[0]-a[0],b[1]-a[1]]};   // screen rect of a rectangle facing the camera
    const glow=(c,x,y,r,col,a)=>{c.save();c.globalCompositeOperation="lighter";c.fillStyle=rg(c,x,y,r,[[0,`rgba(${col},${a})`],[1,`rgba(${col},0)`]]);c.fillRect(x-r,y-r,2*r,2*r);c.restore()};
    const shadow=(c,X,Z,rx,rz)=>{for(let i=0;i<3;i++){ell(c,X,0,Z,rx*(1-i*.22),rz*(1-i*.22));c.fillStyle="rgba(0,0,0,.2)";c.fill()}};

    /* ---------- people (drawn in metres, y up, origin at the feet) ---------- */
    const head=(c,cy,o,back)=>{const y=v=>cy+v,f=o.sex==="f";
      c.fillStyle=o.skin2;c.fillRect(-.043,cy-.06,.086,.1);
      if(!back){c.fillStyle="rgba(0,0,0,.3)";c.beginPath();c.ellipse(0,cy-.012,.05,.02,0,0,7);c.fill()}
      c.fillStyle=o.skin2;c.beginPath();c.ellipse(-.082,y(.122),.012,.024,0,0,7);c.ellipse(.082,y(.122),.012,.024,0,0,7);c.fill();
      c.fillStyle=lg(c,0,y(.24),0,cy,[[0,o.skin],[.55,o.skin],[1,o.skin2]]);
      c.beginPath();c.moveTo(0,cy);c.bezierCurveTo(-.056,cy,-.079,y(.06),-.08,y(.13));c.bezierCurveTo(-.081,y(.205),-.045,y(.232),0,y(.232));c.bezierCurveTo(.045,y(.232),.081,y(.205),.08,y(.13));c.bezierCurveTo(.079,y(.06),.056,cy,0,cy);c.fill();
      if(!back){
        c.fillStyle="rgba(35,18,10,.3)";c.beginPath();c.ellipse(-.033,y(.128),.022,.012,0,0,7);c.ellipse(.033,y(.128),.022,.012,0,0,7);c.fill();
        c.fillStyle="rgba(20,10,6,.6)";c.beginPath();c.ellipse(-.033,y(.124),.011,.005,0,0,7);c.ellipse(.033,y(.124),.011,.005,0,0,7);c.fill();
        c.strokeStyle="rgba(35,18,10,.5)";c.lineWidth=.007;c.beginPath();c.moveTo(-.052,y(.146));c.lineTo(-.016,y(.149));c.moveTo(.016,y(.149));c.lineTo(.052,y(.146));c.stroke();
        c.strokeStyle="rgba(60,25,12,.3)";c.lineWidth=.008;c.beginPath();c.moveTo(.004,y(.122));c.lineTo(.011,y(.084));c.lineTo(-.005,y(.079));c.stroke();
        c.strokeStyle="rgba(110,40,35,.6)";c.lineWidth=.008;c.beginPath();c.moveTo(-.022,y(.05));c.quadraticCurveTo(0,y(.046),.022,y(.05));c.stroke()}
      c.fillStyle=lg(c,0,y(.26),0,y(.08),[[0,o.hair2],[.5,o.hair],[1,o.hair]]);c.beginPath();
      if(back){c.moveTo(-.084,y(.1));c.bezierCurveTo(-.097,y(.23),-.045,y(.26),0,y(.26));c.bezierCurveTo(.045,y(.26),.097,y(.23),.084,y(.1));
        if(f&&o.long){c.quadraticCurveTo(.115,cy-.08,.085,cy-.24);c.lineTo(-.085,cy-.24);c.quadraticCurveTo(-.115,cy-.08,-.084,y(.1))}else{c.quadraticCurveTo(.07,y(.035),0,y(.025));c.quadraticCurveTo(-.07,y(.035),-.084,y(.1))}c.fill();
        if(f&&!o.long){c.beginPath();c.ellipse(0,y(.215),.052,.05,0,0,7);c.fill()}}
      else{c.moveTo(-.084,y(.12));c.bezierCurveTo(-.097,y(.23),-.045,y(.26),0,y(.26));c.bezierCurveTo(.045,y(.26),.097,y(.23),.084,y(.12));c.quadraticCurveTo(.076,y(.19),.03,y(.202));c.quadraticCurveTo(-.04,y(.214),-.084,y(.12));c.fill()}};
    const torso=(c,o,sw,wa,hw,ny,by,wy)=>{
      c.beginPath();c.moveTo(-.05,ny);c.quadraticCurveTo(-sw+.03,ny-.005,-sw,ny-.075);c.quadraticCurveTo(-sw+.03,(ny+wy)/2,-wa,wy);c.lineTo(-hw,by);c.lineTo(hw,by);c.lineTo(wa,wy);c.quadraticCurveTo(sw-.03,(ny+wy)/2,sw,ny-.075);c.quadraticCurveTo(sw-.03,ny-.005,.05,ny);c.closePath();
      c.fillStyle=lg(c,-sw,0,sw,0,[[0,o.top],[.55,o.top],[1,o.top2]]);c.fill();c.fillStyle=lg(c,0,ny,0,by,[[0,"rgba(0,0,0,0)"],[1,"rgba(0,0,0,.4)"]]);c.fill();
      if(o.back){
        if(o.fit==="dress"){c.fillStyle=o.skin;c.beginPath();c.moveTo(-sw+.03,ny-.05);c.quadraticCurveTo(-.06,ny,-.05,ny);c.lineTo(.05,ny);c.quadraticCurveTo(.06,ny,sw-.03,ny-.05);c.quadraticCurveTo(0,ny-.3,-sw+.03,ny-.05);c.fill();c.strokeStyle="rgba(60,25,12,.22)";c.lineWidth=.007;c.beginPath();c.moveTo(0,ny-.02);c.lineTo(0,ny-.17);c.stroke()}
        else{c.strokeStyle="rgba(0,0,0,.28)";c.lineWidth=.008;c.beginPath();c.moveTo(0,ny-.04);c.lineTo(0,by+.02);c.stroke();c.strokeStyle=o.top2;c.lineWidth=.022;c.beginPath();c.moveTo(-.06,ny-.004);c.quadraticCurveTo(0,ny-.03,.06,ny-.004);c.stroke()}}
      else if(o.fit==="vest"){
        c.fillStyle=lg(c,-sw,0,sw,0,[[0,"#26262e"],[1,"#0b0b0f"]]);c.beginPath();c.moveTo(-sw+.04,ny-.06);c.lineTo(-.055,ny-.006);c.lineTo(0,ny-.3);c.lineTo(.055,ny-.006);c.lineTo(sw-.04,ny-.06);c.quadraticCurveTo(sw-.05,(ny+wy)/2,wa,wy);c.lineTo(hw,by);c.lineTo(-hw,by);c.lineTo(-wa,wy);c.quadraticCurveTo(-sw+.05,(ny+wy)/2,-sw+.04,ny-.06);c.fill();
        c.fillStyle="#0b0b0f";c.beginPath();c.moveTo(0,ny-.032);c.lineTo(-.046,ny-.01);c.lineTo(-.046,ny-.054);c.closePath();c.moveTo(0,ny-.032);c.lineTo(.046,ny-.01);c.lineTo(.046,ny-.054);c.closePath();c.fill();
        c.fillStyle="rgba(214,184,116,.75)";for(let i=0;i<3;i++){c.beginPath();c.arc(0,ny-.34-i*.065,.008,0,7);c.fill()}}
      else if(o.fit==="suit"){
        c.fillStyle="#dcdce2";c.beginPath();c.moveTo(-.04,ny-.004);c.lineTo(0,ny-.21);c.lineTo(.04,ny-.004);c.fill();
        c.fillStyle=o.tie||"#4a0e16";c.beginPath();c.moveTo(-.012,ny-.02);c.lineTo(.012,ny-.02);c.lineTo(.017,ny-.17);c.lineTo(0,ny-.205);c.lineTo(-.017,ny-.17);c.fill();
        c.strokeStyle="rgba(0,0,0,.4)";c.lineWidth=.008;c.beginPath();c.moveTo(-.05,ny-.01);c.lineTo(-.088,ny-.1);c.lineTo(0,ny-.225);c.lineTo(.088,ny-.1);c.lineTo(.05,ny-.01);c.stroke()}
      else if(o.fit==="dress"){c.fillStyle=o.skin;c.beginPath();c.moveTo(-sw+.03,ny-.05);c.quadraticCurveTo(-.06,ny,-.05,ny);c.lineTo(.05,ny);c.quadraticCurveTo(.06,ny,sw-.03,ny-.05);c.quadraticCurveTo(0,ny-.24,-sw+.03,ny-.05);c.fill()}};
    const rim=(c,sw,ny,cy)=>{c.save();c.globalCompositeOperation="lighter";c.strokeStyle="rgba(255,214,150,.22)";c.lineWidth=.014;c.beginPath();c.moveTo(-sw+.012,ny-.07);c.quadraticCurveTo(-sw+.04,ny-.01,-.06,ny-.006);c.moveTo(sw-.012,ny-.07);c.quadraticCurveTo(sw-.04,ny-.01,.06,ny-.006);c.stroke();c.beginPath();c.ellipse(0,cy+.135,.08,.118,0,Math.PI*.18,Math.PI*.82);c.stroke();c.restore()};
    const sleeves=o=>o.fit==="dress"?[o.skin,o.skin2,.066]:[o.sleeve||o.top,o.sleeve2||o.top2,.086];
    const stand=(c,X,Z,o)=>{const k=pm(Z)*(o.h||1),g=P(X,0,Z),f=o.sex==="f",sw=f?.185:.215,wa=f?.125:.155,hw=f?.175:.165,sl=sleeves(o);
      shadow(c,X,Z,.36,.2);c.save();c.translate(g[0],g[1]);c.scale(o.flip?-k:k,-k);c.lineCap="round";c.lineJoin="round";
      if(f&&o.long&&!o.back){c.fillStyle=o.hair;c.beginPath();c.moveTo(-.095,1.7);c.quadraticCurveTo(-.13,1.5,-.1,1.36);c.lineTo(.1,1.36);c.quadraticCurveTo(.13,1.5,.095,1.7);c.fill()}
      if(f){c.fillStyle=o.skin2;c.beginPath();c.moveTo(-.12,.45);c.lineTo(-.085,.06);c.lineTo(-.045,.06);c.lineTo(-.03,.45);c.closePath();c.moveTo(.03,.45);c.lineTo(.045,.06);c.lineTo(.085,.06);c.lineTo(.12,.45);c.closePath();c.fill();
        c.fillStyle="#0d0a0c";c.beginPath();c.ellipse(-.065,.035,.04,.035,0,0,7);c.ellipse(.065,.035,.04,.035,0,0,7);c.fill();
        c.fillStyle=lg(c,-.2,0,.2,0,[[0,o.top],[.5,o.top],[1,o.top2]]);c.beginPath();c.moveTo(-wa,1.08);c.quadraticCurveTo(-hw-.035,.92,-hw-.01,.42);c.lineTo(hw+.01,.42);c.quadraticCurveTo(hw+.035,.92,wa,1.08);c.fill();c.fillStyle=lg(c,0,1.08,0,.42,[[0,"rgba(0,0,0,.25)"],[1,"rgba(0,0,0,.5)"]]);c.fill()}
      else{c.fillStyle=lg(c,-.2,0,.2,0,[[0,o.bot||"#1c1c22"],[1,"#09090c"]]);c.beginPath();c.moveTo(-hw,1);c.lineTo(-hw+.005,.5);c.lineTo(-.15,.05);c.lineTo(-.045,.05);c.lineTo(-.012,.5);c.lineTo(0,.84);c.lineTo(.012,.5);c.lineTo(.045,.05);c.lineTo(.15,.05);c.lineTo(hw-.005,.5);c.lineTo(hw,1);c.fill();
        c.fillStyle="#070709";c.beginPath();c.ellipse(-.1,.03,.065,.035,0,0,7);c.ellipse(.1,.03,.065,.035,0,0,7);c.fill()}
      if(o.arms!==false)for(const d of[-1,1]){c.strokeStyle=d<0?sl[0]:sl[1];c.lineWidth=sl[2];c.beginPath();c.moveTo(d*(sw-.02),1.41);c.lineTo(d*(sw+.035),1.13);c.lineTo(d*(sw+.02),.9);c.stroke();c.fillStyle=o.skin2;c.beginPath();c.ellipse(d*(sw+.02),.84,.034,.052,0,0,7);c.fill()}
      torso(c,o,sw,wa,hw,1.5,.94,1.08);head(c,1.535,o,o.back);rim(c,sw,1.5,1.535);c.restore()};
    const stool=(c,X,Z)=>{const k=pm(Z),a=P(X,0,Z),b=P(X,.68,Z);shadow(c,X,Z,.3,.3);ell(c,X,.02,Z,.2,.2);c.fillStyle="#141012";c.fill();
      c.strokeStyle=lg(c,a[0]-.03*k,0,a[0]+.03*k,0,[[0,"#3a3a40"],[.4,"#b9bcc6"],[1,"#2a2a30"]]);c.lineWidth=.05*k;c.lineCap="butt";c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke();
      ell(c,X,.26,Z,.16,.16);c.strokeStyle="#8d7848";c.lineWidth=Math.max(1,.02*k);c.stroke();
      const l=P(X-.2,.67,Z),r=P(X+.2,.74,Z);ell(c,X,.67,Z,.2,.2);c.fillStyle="#1a0c0e";c.fill();c.fillRect(l[0],r[1],r[0]-l[0],l[1]-r[1]);ell(c,X,.74,Z,.2,.2);c.fillStyle=lg(c,l[0],0,r[0],0,[[0,"#6a1f28"],[1,"#3a0e14"]]);c.fill()};
    const sit=(c,X,Z,o)=>{const k=pm(Z)*(o.h||1),g=P(X,0,Z),f=o.sex==="f",sw=f?.185:.215,sl=sleeves(o),T=()=>{c.save();c.translate(g[0],g[1]);c.scale(o.flip?-k:k,-k);c.lineCap="round";c.lineJoin="round"};
      stool(c,X,Z);T();
      for(const d of[-1,1]){c.fillStyle=f?lg(c,d*.05,0,d*.22,0,[[0,o.skin2],[1,o.skin]]):lg(c,d*.05,0,d*.22,0,[[0,"#0a0a0d"],[1,"#1d1d24"]]);c.beginPath();c.moveTo(d*.085,.72);c.lineTo(d*.095,.31);c.lineTo(d*.16,.31);c.lineTo(d*.2,.72);c.fill()}
      c.fillStyle="#070709";c.beginPath();c.ellipse(-.125,.285,.055,.04,0,0,7);c.ellipse(.125,.285,.055,.04,0,0,7);c.fill();
      for(const d of[-1,1]){c.strokeStyle=d<0?sl[0]:sl[1];c.lineWidth=sl[2];c.beginPath();c.moveTo(d*(sw-.02),1.3);c.lineTo(d*(sw+.06),1.05);c.lineTo(d*(sw-.04),1.01);c.stroke()}
      c.fillStyle=f?o.top2:"#0e0e12";c.beginPath();c.ellipse(0,.78,.2,.055,0,0,7);c.fill();
      torso(c,o,sw,f?.14:.165,.19,1.375,.77,.98);head(c,1.41,o,true);rim(c,sw,1.375,1.41);c.restore()};
    const arm=this.arm=(c,S,E,H,c1,c2,skin)=>{const a=P(S[0],S[1],S[2]),b=P(E[0],E[1],E[2]),d=P(H[0],H[1],H[2]),k=pm(H[2]);c.lineCap="round";c.lineJoin="round";
      c.strokeStyle=c2;c.lineWidth=.09*k;c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.lineTo(d[0],d[1]);c.stroke();c.strokeStyle=c1;c.lineWidth=.07*k;c.stroke();
      c.fillStyle=skin;c.beginPath();c.ellipse(d[0],d[1],.045*k,.032*k,0,0,7);c.fill()};
    const SK=[["#e3b592","#ae7a56"],["#d1a07a","#986846"],["#96623f","#603b25"],["#efcbae","#bd8d6b"]];
    const per=(sex,sk,hair,hair2,top,top2,fit,x)=>Object.assign({sex,skin:SK[sk][0],skin2:SK[sk][1],hair,hair2,top,top2,fit},x||{});
    const DEAL=x=>per("m",0,"#1c1410","#4a3628","#ecebf0","#b4b7c2","vest",x);

    /* ---------- slot machine: a cabinet whose front is the surface S(u,v) (metres across, metres down) ---------- */
    const HUE=[["#f3d28a","#a8721a","#1e1104"],["#e79ab8","#8a2456","#1c0612"],["#93cfe6","#1c6388","#04121a"],["#b4dc9c","#35783a","#071a0a"],["#bfa6e6","#55349a","#100722"]];
    const SYM=this.SYM=["7","★","♦","♣","♥","$"],SCOL=this.SCOL=["#c81d30","#c98a10","#c81d30","#1b1b1f","#c81d30","#1a7a43"];
    const mat=(S,u0,v0,u1,v1,lw,lh)=>{const o=S(u0,v0),a=S(u1,v0),b=S(u0,v1);return[(a[0]-o[0])/lw,(a[1]-o[1])/lw,(b[0]-o[0])/lh,(b[1]-o[1])/lh,o[0],o[1]]};
    this.slots=[];
    const slotDraw=(c,S,i,act)=>{const W=.62,H=1.9,hue=HUE[i%5],q=(u0,v0,u1,v1)=>[S(u0,v0),S(u1,v0),S(u1,v1),S(u0,v1)],a=S(0,0),b=S(W,H);
      poly(c,q(0,0,W,H));c.fillStyle=lg(c,a[0],0,b[0],0,[[0,"#26262e"],[.5,"#16161c"],[1,"#0a0a0e"]]);c.fill();c.strokeStyle="rgba(190,195,215,.4)";c.lineWidth=1;c.stroke();
      const t0=S(.04,.05),t1=S(.04,.36);poly(c,q(.04,.05,W-.04,.36));c.fillStyle=lg(c,0,t0[1],0,t1[1],[[0,hue[0]],[1,hue[1]]]);c.fill();
      poly(c,q(.05,.42,W-.05,.98));c.fillStyle="#04050a";c.fill();
      const r0=S(0,.46)[1],r1=S(0,.94)[1];for(let r=0;r<3;r++){poly(c,q(.075+r*.16,.46,.225+r*.16,.94));c.fillStyle=lg(c,0,r0,0,r1,[[0,"#7d7a70"],[.5,"#f1ede0"],[1,"#7d7a70"]]);c.fill()}
      const d0=S(0,1.02)[1],d1=S(0,1.15)[1];poly(c,q(-.015,1.02,W+.015,1.15));c.fillStyle=lg(c,0,d0,0,d1,[[0,"#5a5d68"],[1,"#1c1d24"]]);c.fill();
      ["#e0b23a","#3aa3d0","#d0507c","#5cba6c"].forEach((col,j)=>{poly(c,q(.08+j*.125,1.06,.165+j*.125,1.11));c.fillStyle=col;c.fill()});
      const p0=S(0,1.22)[1],p1=S(0,1.72)[1];poly(c,q(.06,1.22,W-.06,1.72));c.fillStyle=lg(c,0,p0,0,p1,[[0,hue[1]],[1,hue[2]]]);c.fill();
      poly(c,[S(W/2,1.3),S(W-.15,1.47),S(W/2,1.64),S(.15,1.47)]);c.fillStyle="rgba(255,255,255,.16)";c.fill();
      poly(c,q(0,1.78,W,H));c.fillStyle="#07070a";c.fill();
      c.save();c.transform.apply(c,mat(S,.04,.05,W-.04,.36,100,56));c.textAlign="center";c.textBaseline="middle";c.font='900 30px "Black Han Sans",sans-serif';c.fillStyle="rgba(40,14,4,.85)";c.fillText(["LUCKY","777","BAR","GOLD","WILD"][i%5],50,30);c.restore();
      const m=mat(S,.075,.46,.545,.94,94,96);
      if(!act){c.save();c.transform.apply(c,m);c.textAlign="center";c.textBaseline="middle";c.font='900 34px "Black Han Sans",sans-serif';for(let r=0;r<3;r++){const s=(i*3+r*5+2)%6;c.fillStyle=SCOL[s];c.fillText(SYM[s],15+r*32,50)}c.restore()}
      const g=S(W/2,.7);glow(c,g[0],g[1],(b[1]-a[1])*.55,"255,236,190",.1);
      this.slots.push({m,tq:q(.04,.05,W-.04,.36),sq:q(.05,.42,W-.05,.98),act,ph:i*1.7,g,gr:(b[1]-a[1])*.7})};

    this.ch=[];
    this.L=stLayer(w,h,c=>{c.lineJoin="round";
      /* ---------- the room ---------- */
      c.fillStyle="#080304";c.fillRect(0,0,w,h);const NZ=1.2,wb=P(0,0,ZW)[1],wt=P(0,CH,ZW)[1],kw=pm(ZW);
      poly(c,[P(-XW,CH,ZW),P(XW,CH,ZW),P(XW,CH,NZ),P(-XW,CH,NZ)]);c.fillStyle=lg(c,0,0,0,wt,[[0,"#060203"],[1,"#1d0a0d"]]);c.fill();
      {const n=Math.max(2,Math.round(2*XW/1.7)),sx=2*XW/n;c.strokeStyle="rgba(214,170,90,.2)";c.lineWidth=1.2;
        for(let i=0;i<=n;i++){const a=P(-XW+i*sx,CH,ZW),b=P(-XW+i*sx,CH,NZ);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()}
        for(let Z=ZW;Z>2.4;Z-=1.7){const a=P(-XW,CH,Z),b=P(XW,CH,Z);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()}
        for(let Z=ZW-.85;Z>3.4;Z-=1.7)for(let i=0;i<n;i++){const X=-XW+(i+.5)*sx,p=P(X,CH,Z);ell(c,X,CH,Z,.11,.11);c.fillStyle="#ffe9bd";c.fill();glow(c,p[0],p[1],.7*pm(Z),"255,214,150",.3)}}
      poly(c,[P(-XW,0,ZW),P(XW,0,ZW),P(XW,0,NZ),P(-XW,0,NZ)]);c.fillStyle=lg(c,0,wb,0,h,[[0,"#1c070b"],[.35,"#3b0e17"],[1,"#2c0a11"]]);c.fill();
      for(let Z=ZW-.6,zi=0;Z>3.2;Z-=1.1,zi++)for(let X=-XW+.55+(zi%2)*.55;X<XW;X+=1.1){poly(c,[P(X,0,Z+.3),P(X+.3,0,Z),P(X,0,Z-.3),P(X-.3,0,Z)]);c.fillStyle="rgba(214,170,90,.09)";c.fill();ell(c,X,0,Z,.1,.1);c.fillStyle="rgba(18,4,8,.35)";c.fill()}
      this.lamps=[];
      for(const d of[-1,1]){const xc=P(d*XW,0,ZW)[0];poly(c,[P(d*XW,0,ZW),P(d*XW,CH,ZW),P(d*XW,CH,NZ),P(d*XW,0,NZ)]);c.fillStyle=lg(c,xc,0,xc+d*w*.45,0,[[0,"#2e0c14"],[1,"#12050a"]]);c.fill();
        poly(c,[P(d*XW,0,ZW),P(d*XW,1,ZW),P(d*XW,1,NZ),P(d*XW,0,NZ)]);c.fillStyle="rgba(0,0,0,.3)";c.fill();
        for(const Y of[1,CH-.14]){const a=P(d*XW,Y,ZW),b=P(d*XW,Y,NZ);c.strokeStyle="rgba(214,170,90,.45)";c.lineWidth=1.4;c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()}
        for(let Z=ZW-1.7;Z>2.5;Z-=1.7){const a=P(d*XW,0,Z),b=P(d*XW,CH,Z);c.strokeStyle="rgba(201,160,80,.5)";c.lineWidth=Math.max(1.5,.1*pm(Z)*.35);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke();
          const l=P(d*XW,2.85,Z+.85);c.fillStyle="#f6e3b4";c.beginPath();c.ellipse(l[0],l[1],.05*pm(Z+.85),.12*pm(Z+.85),0,0,7);c.fill();glow(c,l[0],l[1],1.1*pm(Z+.85),"255,200,130",.3)}}
      c.fillStyle=lg(c,0,wt,0,wb,[[0,"#1a070b"],[.3,"#3c1119"],[1,"#2a0b12"]]);c.fillRect.apply(c,fr(-XW,CH,XW,0,ZW));
      {const n=Math.max(2,Math.round(2*XW/1.9)),pw=2*XW/n;
        for(let i=0;i<n;i++){const X0=-XW+i*pw,r=fr(X0+.24,3.7,X0+pw-.24,1.36,ZW);c.fillStyle="rgba(255,170,110,.045)";c.fillRect.apply(c,r);c.strokeStyle="rgba(214,170,90,.34)";c.lineWidth=1.2;c.strokeRect.apply(c,r)}
        c.fillStyle="rgba(8,2,3,.5)";c.fillRect.apply(c,fr(-XW,1.1,XW,0,ZW));c.fillStyle="#b08a3e";c.fillRect.apply(c,fr(-XW,1.13,XW,1.08,ZW));
        for(let i=0;i<=n;i++){const X0=-XW+i*pw,r=fr(X0-.07,CH,X0+.07,0,ZW);c.fillStyle=lg(c,r[0],0,r[0]+r[2],0,[[0,"#4a300c"],[.4,"#cfa856"],[1,"#5a3c10"]]);c.fillRect.apply(c,r);
          if(Math.abs(X0)>bw+.4&&i>0&&i<n){const l=P(X0,2.9,ZW);c.fillStyle="#f6e3b4";c.beginPath();c.ellipse(l[0],l[1],.07*kw,.13*kw,0,0,7);c.fill();glow(c,l[0],l[1],1.2*kw,"255,200,130",.34)}}
        const r=fr(-XW,CH,XW,CH-.17,ZW);c.fillStyle=lg(c,0,r[1],0,r[1]+r[3],[[0,"#6b4a12"],[.5,"#e9c97a"],[1,"#5a3c10"]]);c.fillRect.apply(c,r)}

      /* ---------- the bar on the back wall ---------- */
      {const ZC=ZW-1;c.fillStyle="#110506";c.fillRect.apply(c,fr(-bw,3.1,bw,0,ZW));c.strokeStyle="#8d6c2c";c.lineWidth=1.5;c.strokeRect.apply(c,fr(-bw,3.1,bw,0,ZW));
        const gl=fr(-bw+.15,2.9,bw-.15,1.2,ZW);c.fillStyle=lg(c,0,gl[1],0,gl[1]+gl[3],[[0,"rgba(255,198,112,.8)"],[1,"rgba(204,104,48,.5)"]]);c.fillRect.apply(c,gl);
        const BC=["#1f4a30","#5a3210","#8a6420","#4a1018","#1c3550","#b9b3a0","#26262a"];
        for(const Y of[1.25,1.8,2.35]){c.fillStyle="#2a1208";c.fillRect.apply(c,fr(-bw+.15,Y+.035,bw-.15,Y,ZW));for(let X=-bw+.26;X<bw-.24;X+=R(.1,.15)){const bh=R(.2,.34);c.fillStyle=BC[Math.floor(R(0,7))];c.fillRect.apply(c,fr(X-.034,Y+.035+bh,X+.034,Y+.035,ZW));c.fillRect.apply(c,fr(X-.012,Y+.035+bh+.09,X+.012,Y+.035+bh,ZW));c.fillStyle="rgba(255,255,255,.3)";c.fillRect.apply(c,fr(X-.026,Y+.02+bh,X-.012,Y+.06,ZW))}}
        {const p=P(0,3.52,ZW);c.textAlign="center";c.textBaseline="middle";c.font=`700 ${.36*kw}px Georgia,"Times New Roman",serif`;glow(c,p[0],p[1],1.6*kw,"255,200,120",.22);c.fillStyle="#f0d38a";c.fillText("R O Y A L",p[0],p[1]);c.textBaseline="alphabetic"}
        stand(c,bw*.3,ZW-.45,DEAL({sex:"f",long:1,hair:"#3a2014",hair2:"#6a3c22",h:.95}));
        const cf=fr(-bw-.25,1.1,bw+.25,0,ZC);c.fillStyle=lg(c,0,cf[1],0,cf[1]+cf[3],[[0,"#5c3218"],[.15,"#3a1c0e"],[1,"#130805"]]);c.fillRect.apply(c,cf);
        for(let X=-bw-.1;X<bw;X+=.78){c.strokeStyle="rgba(0,0,0,.4)";c.lineWidth=1;c.strokeRect.apply(c,fr(X,.95,X+.66,.3,ZC))}
        {const a=P(-bw-.3,.18,ZC-.12),b=P(bw+.3,.18,ZC-.12);c.strokeStyle="#b08a3e";c.lineWidth=Math.max(1.2,.035*pm(ZC));c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()}
        poly(c,[P(-bw-.3,1.12,ZC-.05),P(bw+.3,1.12,ZC-.05),P(bw+.3,1.12,ZC+.4),P(-bw-.3,1.12,ZC+.4)]);c.fillStyle=lg(c,0,P(0,1.12,ZC+.4)[1],0,P(0,1.12,ZC-.05)[1],[[0,"#a8703c"],[1,"#6a3c1c"]]);c.fill();
        for(let X=-bw+.2;X<bw;X+=R(.5,.9)){c.fillStyle="rgba(235,240,250,.5)";c.fillRect.apply(c,fr(X,1.26,X+.05,1.13,ZC+.15));c.fillStyle="rgba(214,140,60,.7)";c.fillRect.apply(c,fr(X+.006,1.2,X+.044,1.135,ZC+.15))}
        const PT=[per("m",1,"#15110f","#3a2c24","#3d434c","#16181c"),per("f",3,"#b5925a","#e2c88c","#7a1f3c","#330a18","dress",{long:1}),per("m",2,"#101012","#2c2c34","#1f2a4e","#0c1126")];
        for(let X=-bw+.45,i=0;X<bw;X+=.72,i++){if(i%3===1)stool(c,X,ZC-.5);else sit(c,X,ZC-.5,Object.assign({back:1,flip:i%2},PT[i%3]))}}

      /* ---------- slot machines: a bank on the back wall, a row down each side wall ---------- */
      {const ZS=ZW-.62;let n=0;const xs=[];for(let X=bw+.78;X<=XW-1.25;X+=.68)xs.push(X);
        for(const d of[-1,1])for(let j=xs.length-1;j>=0;j--){const xc=d*xs[j],x0=xc-.31,x1=xc+.31,xi=xc-d*.31;
          poly(c,[P(xi,0,ZS),P(xi,1.9,ZS),P(xi,1.9,ZW),P(xi,0,ZW)]);c.fillStyle="#0b0b0f";c.fill();poly(c,[P(x0,1.9,ZS),P(x1,1.9,ZS),P(x1,1.9,ZW),P(x0,1.9,ZW)]);c.fillStyle="#1c1c22";c.fill();
          slotDraw(c,(u,v)=>P(x0+u,1.9-v,ZS),n++,j===0);
          if((j+(d>0?1:0))%2===0)sit(c,xc,ZS-.5,Object.assign({back:1},d<0?per("f",0,"#5a2f14","#8a5226","#2f5a4a","#12261e",0,{long:0}):per("m",1,"#77777c","#a9a9ae","#4a3a2a","#1e160e")));else stool(c,xc,ZS-.5)}
        for(const d of[-1,1]){let first=null;for(let z=ZW-1.6;z>=6.2;z-=.68){const z0=z-.62,xf=d*(XW-.6);
          poly(c,[P(d*XW,1.9,z0),P(xf,1.9,z0),P(xf,1.9,z),P(d*XW,1.9,z)]);c.fillStyle="#1c1c22";c.fill();
          poly(c,[P(d*XW,0,z0),P(d*XW,1.9,z0),P(xf,1.9,z0),P(xf,0,z0)]);c.fillStyle=lg(c,P(d*XW,0,z0)[0],0,P(xf,0,z0)[0],0,[[0,"#08080b"],[1,"#1a1a20"]]);c.fill();
          slotDraw(c,d<0?(u,v)=>P(xf,1.9-v,z0+u):(u,v)=>P(xf,1.9-v,z-u),n++,false);first=this.slots[this.slots.length-1];
          if(Math.round(z*3)%2)stool(c,d*(XW-1.1),z-.31)}
          if(first)first.act=2}}      // the nearest machine of each row spins too (its printed symbols are covered by the live reels)

      /* ---------- mid floor: roulette on the left, guests on the right ---------- */
      if(XW>=5){const RX=-Math.min(3.1,XW-2.5),RZ=8.9,Y=.92,k=pm(RZ),top=(m,y)=>[P(RX-1.3+m,y,RZ+.62-m),P(RX+1.3-m,y,RZ+.62-m),P(RX+1.3-m,y,RZ-.62+m),P(RX-1.3+m,y,RZ-.62+m)];
        stand(c,RX-.1,RZ+.95,DEAL({arms:false,hair:"#2a1a12"}));shadow(c,RX,RZ,1.6,.9);
        poly(c,[P(RX-1.2,.86,RZ-.55),P(RX+1.2,.86,RZ-.55),P(RX+1.02,0,RZ-.4),P(RX-1.02,0,RZ-.4)]);c.fillStyle=lg(c,0,P(0,.86,RZ)[1],0,P(0,0,RZ)[1],[[0,"#3a1c0e"],[1,"#0e0503"]]);c.fill();
        poly(c,top(0,.85));c.fillStyle="#120704";c.strokeStyle="#120704";c.lineWidth=.07*k;c.fill();c.stroke();
        poly(c,top(0,Y));c.fillStyle=c.strokeStyle=lg(c,0,P(0,Y,RZ+.62)[1],0,P(0,Y,RZ-.62)[1],[[0,"#5a2c12"],[1,"#8a4f24"]]);c.fill();c.stroke();
        poly(c,top(.1,Y+.005));c.fillStyle=lg(c,0,P(0,Y,RZ+.62)[1],0,P(0,Y,RZ-.62)[1],[[0,"#0b4a2e"],[1,"#157048"]]);c.fill();
        for(let i=0;i<12;i++)for(let j=0;j<3;j++){const x0=RX-.2+i*.108,z0=RZ-.3+j*.2;poly(c,[P(x0,Y+.006,z0+.2),P(x0+.108,Y+.006,z0+.2),P(x0+.108,Y+.006,z0),P(x0,Y+.006,z0)]);c.fillStyle=(i+j)%2?"rgba(150,24,34,.9)":"rgba(16,16,18,.85)";c.fill();c.strokeStyle="rgba(255,240,200,.4)";c.lineWidth=.6;c.stroke()}
        ell(c,RX-.72,Y+.01,RZ,.47,.47);c.fillStyle="#2a1208";c.fill();c.strokeStyle="#c9a043";c.lineWidth=Math.max(1,.02*k);c.stroke();this.wheel={X:RX-.72,Y:Y+.03,Z:RZ};
        ["#c9982a","#b03030","#2c5fb0","#e6e6e6"].forEach((col,i)=>{for(let j=0;j<3+i%3;j++){ell(c,RX+.1+i*.26,Y+.01+j*.012,RZ+.38-(i%2)*.1,.034,.034);c.fillStyle=col;c.fill();c.strokeStyle="rgba(0,0,0,.45)";c.lineWidth=.5;c.stroke()}});
        arm(c,[RX+.1,1.42,RZ+.95],[RX+.22,1.14,RZ+.85],[RX+.3,Y+.05,RZ+.45],"#ecebf0","#b4b7c2","#e3b592");arm(c,[RX-.3,1.42,RZ+.95],[RX-.42,1.14,RZ+.85],[RX-.36,Y+.05,RZ+.52],"#ecebf0","#b4b7c2","#e3b592");
        stand(c,RX-.5,RZ-1.05,per("m",1,"#16110f","#3c2e26","#2b2f38","#0e1014",0,{back:1,h:1.02}));stand(c,RX+.45,RZ-.98,per("f",3,"#2a1610","#5a3220","#7d1730","#3a0814","dress",{back:1,long:1,h:.94}));
        const GX=Math.min(3.2,XW-2.4);stand(c,GX+.32,9.7,per("m",2,"#0f0f11","#2c2c34","#3a3f4a","#14161c","suit",{h:1.03}));stand(c,GX-.26,9.3,per("f",0,"#b5925a","#e2c88c","#16463a","#081f1a","dress",{back:1,h:.95,flip:1}))}

      /* ---------- chandeliers ---------- */
      for(const X of(XW>=5?[-2.6,2.6]:[0])){const Z=XW>=5?8.6:4.2,k=pm(Z),a=P(X,CH,Z),b=P(X,3.55,Z);c.strokeStyle="#8a6a2a";c.lineWidth=Math.max(1,.04*k);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke();
        {const p=P(X,3.3,Z);c.fillStyle=rg(c,p[0],p[1],.5*k,[[0,"rgba(255,236,190,.55)"],[1,"rgba(255,236,190,0)"]]);c.fillRect(p[0]-.5*k,p[1]-.5*k,k,k)}
        const TI=[[3.62,.2,8],[3.42,.62,20],[3.25,.46,15],[3.1,.27,10],[2.98,.09,5]];
        TI.forEach((q,ti)=>{if(!ti)return;const u=TI[ti-1];c.strokeStyle="rgba(255,240,205,.3)";c.lineWidth=Math.max(.6,.008*k);for(let i=0;i<12;i++){const an=i/12*6.283,a=P(X+Math.cos(an)*u[1],u[0],Z+Math.sin(an)*u[1]),b=P(X+Math.cos(an)*q[1],q[0],Z+Math.sin(an)*q[1]);c.beginPath();c.moveTo(a[0],a[1]);c.quadraticCurveTo((a[0]+b[0])/2,Math.max(a[1],b[1])+.05*k,b[0],b[1]);c.stroke()}});
        TI.forEach((q,ti)=>{const Y=q[0],r=q[1],n=q[2];ell(c,X,Y,Z,r,r);c.strokeStyle=lg(c,b[0]-r*k,0,b[0]+r*k,0,[[0,"#6b4a12"],[.4,"#f1d489"],[1,"#5a3a10"]]);c.lineWidth=Math.max(1,.03*k);c.stroke();
          for(let i=0;i<n;i++){const an=i/n*6.283+ti,p=P(X+Math.cos(an)*r,Y,Z+Math.sin(an)*r),L=(.1+.05*((i+ti)%2))*k;c.strokeStyle="rgba(255,244,214,.55)";c.lineWidth=Math.max(.6,.008*k);c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(p[0],p[1]+L);c.stroke();
            c.fillStyle="rgba(232,242,255,.85)";c.beginPath();c.moveTo(p[0],p[1]+L);c.lineTo(p[0]+.014*k,p[1]+L+.03*k);c.lineTo(p[0],p[1]+L+.07*k);c.lineTo(p[0]-.014*k,p[1]+L+.03*k);c.fill();
            if(ti===1){c.fillStyle="#fff1c9";c.beginPath();c.ellipse(p[0],p[1]-.05*k,.012*k,.035*k,0,0,7);c.fill()}}});
        const m=P(X,3.3,Z),f=P(X,0,Z);this.ch.push({x:m[0],y:m[1],r:2.6*k,k});glow(c,f[0],f[1],3.2*k,"255,206,140",.1)}

      /* ---------- the blackjack table ---------- */
      {const ZT=6.2,hv=(w/2)/pm(5.5),big=hv>=2.3,rx=big?1.45:Math.max(.9,Math.min(1.25,hv*.68)),rz=1.05,Y=.97,k=pm(ZT);
        const tp=(y,m,zo)=>{c.beginPath();for(let i=0;i<=32;i++){const a=Math.PI*i/32,p=P((rx-m)*Math.cos(a),y,ZT-(zo||0)-(rz-m)*Math.sin(a));i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])}c.closePath()};
        stand(c,0,ZT+.32,DEAL({arms:false}));
        shadow(c,0,ZT-.45,rx+.15,rz*.8);
        c.beginPath();for(let i=0;i<=32;i++){const a=Math.PI*i/32,p=P((rx-.06)*Math.cos(a),.88,ZT-(rz-.06)*Math.sin(a));i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])}for(let i=32;i>=0;i--){const a=Math.PI*i/32,p=P(rx*.5*Math.cos(a),.02,ZT-.3-rz*.42*Math.sin(a));c.lineTo(p[0],p[1])}c.closePath();c.fillStyle=lg(c,0,P(0,.88,ZT-rz)[1],0,P(0,0,ZT-rz)[1],[[0,"#2e170c"],[1,"#0b0403"]]);c.fill();
        tp(.9,0);c.fillStyle="#0e0604";c.fill();
        tp(Y,0);c.fillStyle=lg(c,0,P(0,Y,ZT)[1],0,P(0,Y,ZT-rz)[1],[[0,"#2a1510"],[.55,"#4a2a1c"],[1,"#1e0e0a"]]);c.fill();
        {const hl=P(0,Y,ZT-rz+.03);c.save();tp(Y,.02);c.clip();c.strokeStyle="rgba(255,220,180,.2)";c.lineWidth=.035*pm(ZT-rz);c.beginPath();c.ellipse(hl[0],P(0,Y,ZT)[1],(rx-.05)*pm(ZT-rz*.5),hl[1]-P(0,Y,ZT)[1],0,.5,Math.PI-.5);c.stroke();c.restore()}
        tp(Y+.004,.14,.02);{const p=P(0,Y,ZT-.5);c.fillStyle=rg(c,p[0],p[1],rx*k*1.05,[[0,"#1f8a58"],[.6,"#0f603c"],[1,"#083a25"]]);c.fill()}
        c.strokeStyle="rgba(255,232,170,.5)";c.lineWidth=1.3;c.beginPath();for(let i=0;i<=24;i++){const a=Math.PI*(.14+.72*i/24),p=P(rx*.74*Math.cos(a),Y+.005,ZT-.1-rz*.6*Math.sin(a));i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])}c.stroke();
        const SA=(big?[22,56,90,124,158]:[40,90,140]).map(v=>v*Math.PI/180),occ=big?[0,1,3,4]:[0,2];
        const spots=this.spots=SA.map(a=>[rx*.66*Math.cos(a),ZT-.08-rz*.7*Math.sin(a)]);
        for(const s of spots){ell(c,s[0],Y+.005,s[1],.085,.085);c.strokeStyle="rgba(255,232,170,.6)";c.lineWidth=1.2;c.stroke()}
        // chip tray, shoe
        poly(c,[P(-.34,Y+.01,ZT-.07),P(.34,Y+.01,ZT-.07),P(.34,Y+.01,ZT-.22),P(-.34,Y+.01,ZT-.22)]);c.fillStyle="#08060a";c.fill();c.strokeStyle="#a88838";c.lineWidth=1;c.stroke();
        ["#b03030","#c9982a","#2c5fb0","#1f8a50","#e6e6e6","#222226"].forEach((col,i)=>{for(let j=0;j<3;j++){ell(c,-.27+i*.108,Y+.02,ZT-.11-j*.04,.036,.022);c.fillStyle=col;c.fill();c.strokeStyle="rgba(0,0,0,.5)";c.lineWidth=.5;c.stroke()}});
        {const x0=-.82,x1=-.6,z0=ZT-.42,z1=ZT-.12;poly(c,[P(x0,Y,z0),P(x1,Y,z0),P(x1,Y+.13,z0+.06),P(x0,Y+.13,z0+.06)]);c.fillStyle="#2c3038";c.fill();poly(c,[P(x0,Y+.13,z0+.06),P(x1,Y+.13,z0+.06),P(x1,Y+.13,z1),P(x0,Y+.13,z1)]);c.fillStyle="#3c414c";c.fill();poly(c,[P(x0+.03,Y+.01,z0),P(x1-.03,Y+.01,z0),P(x1-.03,Y+.07,z0+.03),P(x0+.03,Y+.07,z0+.03)]);c.fillStyle="#f4f0e4";c.fill();this.shoe=[-.71,ZT-.42]}
        const card=this.card=(c,X,y,Z,rot,face,red)=>{const cw=.05,cd=.07,cs=Math.cos(rot),sn=Math.sin(rot),q=[[-cw,-cd],[cw,-cd],[cw,cd],[-cw,cd]].map(v=>P(X+v[0]*cs-v[1]*sn,y,Z+v[0]*sn+v[1]*cs));
          c.beginPath();q.forEach((p,i)=>i?c.lineTo(p[0],p[1]+1.5):c.moveTo(p[0],p[1]+1.5));c.closePath();c.fillStyle="rgba(0,0,0,.35)";c.fill();
          c.beginPath();q.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fillStyle=face?"#f6f2e6":"#1b3a7c";c.fill();c.strokeStyle=face?"rgba(0,0,0,.3)":"rgba(255,255,255,.4)";c.lineWidth=.6;c.stroke();
          if(face){const m=P(X,y,Z);c.fillStyle=red?"#b8242c":"#18181c";c.beginPath();c.ellipse(m[0],m[1],.016*pm(Z),.008*pm(Z),0,0,7);c.fill()}};
        card(c,-.07,Y+.008,ZT-.42,-.08,1,1);card(c,.07,Y+.008,ZT-.42,.07,0);
        for(const i of occ){const s=spots[i],dz=.17;card(c,s[0]-.05,Y+.008,s[1]+dz,-.14,1,i%2===0);card(c,s[0]+.06,Y+.008,s[1]+dz+.01,.1,1,i%2===1);
          for(let j=0;j<3+i%3;j++){ell(c,s[0],Y+.01+j*.012,s[1],.034,.034);c.fillStyle=["#b03030","#c9982a","#2c5fb0"][i%3];c.fill();c.strokeStyle="rgba(0,0,0,.45)";c.lineWidth=.5;c.stroke()}}
        // the dealer's left arm rests on the table (the right one deals, drawn each frame)
        arm(c,[.2,1.42,ZT+.32],[.31,1.13,ZT+.2],[.24,Y+.05,ZT-.3],"#ecebf0","#b4b7c2","#e3b592");
        this.D={S:[-.2,1.42,ZT+.32],rest:[-.24,Y+.05,ZT-.3],Y,occ,k};
        // seats: far ones first
        const LOOK=[per("m",0,"#15110f","#3a2c24","#2c3a5e","#0e1630"),per("f",3,"#4a2412","#8a4c26","#8a1c2c","#3c0812","dress",{long:1}),null,per("m",2,"#18181c","#3a3a44","#5a5e66","#22252a"),per("f",1,"#0f0f12","#30303a","#3b2458","#160c24",0,{long:0})];
        SA.map((a,i)=>({i,X:(rx+.36)*Math.cos(a),Z:ZT-(rz+.42)*Math.sin(a)})).sort((a,b)=>b.Z-a.Z).forEach(s=>{const L=big?LOOK[s.i]:[LOOK[0],null,LOOK[1]][s.i];if(L)sit(c,s.X,s.Z,Object.assign({back:1,flip:s.X>0},L));else stool(c,s.X,s.Z)});
        const p=P(0,Y,ZT-.5);this.T={x:p[0],y:p[1],r:rx*k*1.7}}

      /* ---------- air: a little haze toward the back, darker corners ---------- */
      c.fillStyle=lg(c,0,wt,0,wb+.2*kw*3,[[0,"rgba(255,170,100,0)"],[.6,"rgba(255,170,100,.05)"],[1,"rgba(255,170,100,0)"]]);c.fillRect(0,wt,w,wb-wt+.6*kw);
      const vr=Math.hypot(w,h)*.62;c.fillStyle=c.createRadialGradient(cx,h*.56,vr*.45,cx,h*.56,vr);c.fillStyle.addColorStop(0,"rgba(0,0,0,0)");c.fillStyle.addColorStop(1,"rgba(0,0,0,.55)");c.fillRect(0,0,w,h);
    });
  },
  draw(c,t,dt,w,h){
    const P=this.P,F=this.F;c.drawImage(this.L,0,0,w,h);
    c.save();c.globalCompositeOperation="lighter";
    for(const k of this.ch){const g=c.createRadialGradient(k.x,k.y,2,k.x,k.y,k.r);g.addColorStop(0,`rgba(255,226,160,${.3+.035*Math.sin(t*2+k.x)})`);g.addColorStop(1,"rgba(255,226,160,0)");c.fillStyle=g;c.fillRect(k.x-k.r,k.y-k.r,2*k.r,2*k.r)}
    {const T=this.T,g=c.createRadialGradient(T.x,T.y,4,T.x,T.y,T.r);g.addColorStop(0,"rgba(255,244,210,.15)");g.addColorStop(1,"rgba(255,244,210,0)");c.fillStyle=g;c.fillRect(T.x-T.r,T.y-T.r,2*T.r,2*T.r)}
    c.restore();
    for(const k of this.ch)for(let i=0;i<7;i++){const a=Math.max(0,Math.sin(t*3.1+i*1.9+k.x)),px=k.x+Math.cos(i*2.4)*(.55-i*.05)*k.k,py=k.y+((i%3)-1)*.2*k.k,s=.045*k.k;c.fillStyle=`rgba(255,255,255,${a*.9})`;c.fillRect(px-.7,py-s*a,1.4,2*s*a);c.fillRect(px-s*a,py-.7,2*s*a,1.4)}
    // roulette wheel turning
    if(this.wheel){const k=this.wheel,p=P(k.X,k.Y,k.Z),r=.4*F/k.Z,a0=t*1.2;c.save();c.translate(p[0],p[1]);c.scale(1,(this.EY-k.Y)/k.Z);
      for(let i=0;i<18;i++){c.fillStyle=i===0?"#1f8a50":i%2?"#a81c28":"#141414";c.beginPath();c.moveTo(0,0);c.arc(0,0,r,a0+i*Math.PI/9,a0+(i+1)*Math.PI/9);c.fill()}
      c.strokeStyle="#c9a043";c.lineWidth=Math.max(1,r*.05);c.beginPath();c.arc(0,0,r,0,7);c.stroke();c.fillStyle="#4a2410";c.beginPath();c.arc(0,0,r*.6,0,7);c.fill();c.stroke();for(let i=0;i<4;i++){c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a0+i*1.571)*r*.5,Math.sin(a0+i*1.571)*r*.5);c.stroke()}
      c.fillStyle="#e6c878";c.beginPath();c.arc(0,0,r*.16,0,7);c.fill();const ba=-t*2;c.fillStyle="#fff";c.beginPath();c.arc(Math.cos(ba)*r*.82,Math.sin(ba)*r*.82,Math.max(1,r*.07),0,7);c.fill();c.restore()}
    // the dealer's right arm: takes a card from the shoe, slides it toward a seat, comes back to rest
    {const D=this.D,n=D.occ.length,cyc=(t*.45)%(n+2),i=Math.floor(cyc),f=cyc-i,sp=i<n?this.spots[D.occ[i]]:null,e=q=>q<.5?2*q*q:1-Math.pow(-2*q+2,2)/2,mix=(a,b,q)=>[a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q,a[2]+(b[2]-a[2])*q];
      let H=D.rest,cd=null;
      if(sp){const sh=[this.shoe[0]+.14,D.Y+.06,this.shoe[1]+.02],tg=[sp[0],D.Y+.01,sp[1]+.17],toss=mix(sh,[tg[0],D.Y+.07,tg[2]],.34);
        if(f<.25)H=mix(D.rest,sh,e(f/.25));
        else if(f<.5){const q=e((f-.25)/.25);H=mix(sh,toss,q);cd={p:[H[0]+.03,H[1]-.03,H[2]-.03],r:q*.6}}
        else{H=mix(toss,D.rest,e((f-.5)/.5));const q=Math.min(1,(f-.5)/.3),qq=1-Math.pow(1-q,3);if(q<1)cd={p:mix([toss[0]+.03,toss[1]-.03,toss[2]-.03],tg,qq),r:.6+qq*2.4}}}
      if(cd)this.card(c,cd.p[0],cd.p[1],cd.p[2],cd.r,0);
      const E=[(D.S[0]+H[0])/2-.1,(D.S[1]+H[1])/2-.06,(D.S[2]+H[2])/2+.04];this.arm(c,D.S,E,H,"#ecebf0","#b4b7c2","#e3b592")}
    // slot machines: sign lights, live reels on a few of them, a flash on a win
    c.textAlign="center";c.textBaseline="middle";
    for(const m of this.slots){const cyc=(t+m.ph*2)%7,n=Math.floor((t+m.ph*2)/7),jack=(n+Math.floor(m.ph))%3===0,win=m.act&&jack&&cyc>2.7&&cyc<5.6;
      c.fillStyle=`rgba(255,255,255,${win?.2+.2*Math.sin(t*18):.05+.05*Math.sin(t*2.2+m.ph)})`;c.beginPath();m.tq.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.fill();
      if(m.act){c.save();c.transform(m.m[0],m.m[1],m.m[2],m.m[3],m.m[4],m.m[5]);c.font='900 34px "Black Han Sans",sans-serif';
        if(m.act===2){c.fillStyle="#f1ede0";for(let r=0;r<3;r++)c.fillRect(1+r*32,22,28,56)}
        for(let r=0;r<3;r++){const stop=1.2+r*.7,spin=cyc<stop,idx=spin?Math.floor(t*14+r*3+m.ph*5)%6:jack?0:(n*7+r*(3+Math.floor(m.ph))+Math.floor(m.ph*3))%6;c.fillStyle=this.SCOL[idx];c.globalAlpha=spin?.45:1;c.fillText(this.SYM[idx],15+r*32,50+(spin?Math.sin(t*40+r)*7:0))}
        c.restore();
        if(win){c.save();c.globalCompositeOperation="lighter";const g=c.createRadialGradient(m.g[0],m.g[1],2,m.g[0],m.g[1],m.gr);g.addColorStop(0,`rgba(255,236,170,${.2+.1*Math.sin(t*18)})`);g.addColorStop(1,"rgba(255,236,170,0)");c.fillStyle=g;c.fillRect(m.g[0]-m.gr,m.g[1]-m.gr,2*m.gr,2*m.gr);c.restore()}}}
    c.textBaseline="alphabetic";c.textAlign="start";
  }};
/* ===== realistic pass, part 1: 봄 들판 · 한여름 바다 · 수정 동굴 ===== */
// a cumulus cloud: a soft grey-blue underside, bright tops lit from above
function stCloud(c,x,y,s,R,lit,shade){lit=lit||"255,255,255";shade=shade||"150,172,205";
  const n=9,pf=[];for(let i=0;i<n;i++){const a=i/(n-1),k=Math.sin(a*Math.PI);pf.push([x+(a-.5)*s*2.3+R(-.1,.1)*s,y-k*s*.42+R(-.07,.07)*s,s*(.36+k*.3)])}
  for(const [px,py,r] of pf){const g=c.createRadialGradient(px,py+r*.3,r*.1,px,py+r*.3,r*1.1);g.addColorStop(0,`rgba(${shade},.5)`);g.addColorStop(1,`rgba(${shade},0)`);c.fillStyle=g;c.fillRect(px-r*1.2,py-r,r*2.4,r*2.4)}
  for(const [px,py,r] of pf){const g=c.createRadialGradient(px-r*.2,py-r*.3,r*.05,px,py-r*.1,r);g.addColorStop(0,`rgba(${lit},.98)`);g.addColorStop(.6,`rgba(${lit},.7)`);g.addColorStop(1,`rgba(${lit},0)`);c.fillStyle=g;c.fillRect(px-r,py-r*1.2,r*2,r*2.2)}
}
// a hill with light on its crest and shade lower down
function stHill(c,w,h,y,amp,len,top,bot,ph){
  const g=c.createLinearGradient(0,y-amp,0,Math.min(h,y+amp*8+60));g.addColorStop(0,top);g.addColorStop(1,bot);c.fillStyle=g;c.beginPath();c.moveTo(0,h);for(let x=0;x<=w+20;x+=16)c.lineTo(x,y+Math.sin(x/len+ph)*amp+Math.sin(x/(len*.37)+ph*2)*amp*.3);c.lineTo(w,h);c.closePath();c.fill();
}
SCENES.spring={
  init(w,h){
    const u=this.u=uOf(h),R=stRand(21),A=area(w,h);
    this.p=many(Math.round(34*A),()=>({x:rr(0,w),y:rr(-h,h),s:rr(3,6),v:rr(16,38),ph:rr(0,6),r:rr(0,6),vr:rr(-1.5,1.5),fs:rr(1.5,4)}));
    this.bf=many(4,i=>({x:rr(0,w),y:rr(h*.45,h*.78),v:rr(18,36),ph:rr(0,6),c:["#ffb347","#ff7aa8","#7ab8ff","#fff27a"][i%4]}));
    this.sd=many(Math.round(12*A),()=>({x:rr(0,w),y:rr(h*.2,h*.8),ph:rr(0,6),v:rr(8,18)}));
    this.tf=many(Math.round(w/(26*u)),i=>({x:i*26*u+rr(-8,8)*u,h:rr(26,54)*u,ph:rr(0,6),c:["#3f8a2e","#4c9a34","#5aa83c","#2f7a28"][i%4]}));
    this.CL=stLayer(w,Math.ceil(h*.5),c=>{for(let i=0;i<6;i++)stCloud(c,R(0,w),R(h*.07,h*.3),R(50,100)*u,R)});
    this.L=stLayer(w,h,c=>{
      c.fillStyle=skyGrad(c,h,[[0,"#4d9fe6"],[.4,"#9ccdf3"],[.66,"#dff0fb"],[.7,"#eef7fc"]]);c.fillRect(0,0,w,h);
      const sx=w*.82,sy=h*.14;let g=c.createRadialGradient(sx,sy,6,sx,sy,300*u);g.addColorStop(0,"rgba(255,253,235,1)");g.addColorStop(.08,"rgba(255,248,210,.85)");g.addColorStop(.3,"rgba(255,244,200,.25)");g.addColorStop(1,"rgba(255,244,200,0)");c.fillStyle=g;c.fillRect(0,0,w,h*.8);
      // mountains in the haze, each nearer range darker and warmer
      const range=(y,amp,len,col,seed)=>{const Q=stRand(seed);c.fillStyle=col;c.beginPath();c.moveTo(0,h);for(let x=0;x<=w+len;x+=len){c.lineTo(x,y-Q(.2,1)*amp);c.lineTo(x+len*.5,y-Q(0,.45)*amp)}c.lineTo(w,h);c.fill()};
      range(h*.6,h*.16,w/6,"#a9c6e2",4);range(h*.63,h*.11,w/8,"#8fb4d2",9);
      g=c.createLinearGradient(0,h*.5,0,h*.68);g.addColorStop(0,"rgba(235,245,252,0)");g.addColorStop(1,"rgba(235,245,252,.75)");c.fillStyle=g;c.fillRect(0,h*.5,w,h*.18);
      stHill(c,w,h,h*.66,16,300,"#9fd07e","#6faa58",.5);
      // far woods and a village of tiny roofs
      for(let x=0;x<w;x+=R(14,26)*u){const y=h*.66+Math.sin(x/300+.5)*16+R(-2,4)*u,r=R(6,11)*u;c.fillStyle=`hsl(${R(95,125)},${R(34,48)}%,${R(30,42)}%)`;c.beginPath();c.arc(x,y-r*.6,r,0,7);c.fill()}
      stHill(c,w,h,h*.72,14,210,"#a6da7c","#5e9e48",2);
      // a stream winding down from the hills
      c.save();c.beginPath();c.moveTo(w*.6,h*.72);c.bezierCurveTo(w*.5,h*.78,w*.72,h*.84,w*.46,h*.92);c.lineTo(w*.2,h);c.lineTo(w*.5,h);c.bezierCurveTo(w*.82,h*.86,w*.58,h*.78,w*.62,h*.72);c.closePath();g=c.createLinearGradient(0,h*.72,0,h);g.addColorStop(0,"#bfe3f5");g.addColorStop(1,"#5aa9d6");c.fillStyle=g;c.fill();c.clip();c.strokeStyle="rgba(255,255,255,.5)";c.lineWidth=1.2;for(let i=0;i<40;i++){const y=R(h*.74,h),x=R(w*.2,w*.8);c.beginPath();c.moveTo(x,y);c.lineTo(x+R(10,40)*u,y+R(-1,1));c.stroke()}c.restore();
      stHill(c,w,h,h*.8,10,150,"#8fd062","#4a8e3a",4);
      // the old tree on the left: bark, boughs, leaves in three tones, blossom
      {const tips=[],bx=w*(w<700?.16:.14),by=h*.86;c.fillStyle="rgba(20,50,20,.3)";c.beginPath();c.ellipse(bx+60*u,by+8*u,150*u,16*u,0,0,7);c.fill();
        c.strokeStyle="#4a3324";c.lineCap="round";stBranch(c,stRand(31),bx,by,-1.5,h*.17,22*u,4,tips,.08);c.strokeStyle="rgba(255,230,190,.2)";c.lineWidth=3*u;c.beginPath();c.moveTo(bx-6*u,by);c.lineTo(bx-4*u,by-h*.14);c.stroke();
        const Q=stRand(8),cl=[];for(const [tx,ty] of tips)for(let k=0;k<14;k++){const a=Q(0,6.28),d=Math.sqrt(Q())*50*u;cl.push([tx+Math.cos(a)*d,ty+Math.sin(a)*d*.8,Q(8,16)*u])}
        for(const [x,y,r] of cl){c.fillStyle="rgba(30,80,30,.55)";c.beginPath();c.arc(x+3*u,y+6*u,r,0,7);c.fill()}
        for(const [x,y,r] of cl){const lg=c.createRadialGradient(x-r*.3,y-r*.4,r*.1,x,y,r);lg.addColorStop(0,"#7cc552");lg.addColorStop(.7,"#4f9a36");lg.addColorStop(1,"rgba(53,120,42,.85)");c.fillStyle=lg;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
        for(const [x,y,r] of cl)for(let k=0;k<5;k++){c.fillStyle=`hsla(${Q(88,118)},${Q(50,68)}%,${Q(34,62)}%,.9)`;c.beginPath();c.ellipse(x+Q(-r,r),y+Q(-r,r),Q(1.6,3.4)*u,Q(1,2)*u,Q(0,3),0,7);c.fill()}
        for(const [x,y,r] of cl)if(Q()<.4)for(let k=0;k<2;k++){c.fillStyle=k?"#ffffff":"#ffd9ea";c.beginPath();c.arc(x+Q(-r,r)*.7,y+Q(-r,r)*.7,Q(1.4,2.6)*u,0,7);c.fill()}}
      // flowers: small and many far away, larger with petals close by
      for(let i=0;i<Math.round(500*A);i++){const y=R(h*.74,h*.86),x=R(0,w);c.fillStyle=["#ffffff","#ffd6e8","#fff3a8","#ff9bb8","#c9b6ff"][Math.floor(R(0,5))];c.beginPath();c.arc(x,y,R(.8,1.8)*u,0,7);c.fill()}
      const flower=(x,y,s,kind)=>{c.strokeStyle="#3d7a2c";c.lineWidth=1.6*s;c.lineCap="round";c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+R(-6,6)*s,y+12*s,x+R(-3,3)*s,y+26*s);c.stroke();c.fillStyle="#4c9a34";c.beginPath();c.ellipse(x+5*s,y+16*s,6*s,2.2*s,-.6,0,7);c.fill();
        const col=[["#ffffff","#ffd84a"],["#ff5a4e","#3a1a10"],["#ff8fc0","#ffe27a"],["#7fa8ff","#f4f0ff"],["#ffe14a","#c98a10"]][kind],n=kind===2?6:kind===1?5:9;
        for(let k=0;k<n;k++){const a=k*Math.PI*2/n;c.save();c.translate(x,y);c.rotate(a);const pg=c.createLinearGradient(0,0,0,-8*s);pg.addColorStop(0,col[0]);pg.addColorStop(1,"#fff");c.fillStyle=kind===1?col[0]:pg;c.beginPath();c.ellipse(0,-5*s,kind===1?3.6*s:2.2*s,5*s,0,0,7);c.fill();c.restore()}
        c.fillStyle=col[1];c.beginPath();c.arc(x,y,2.4*s,0,7);c.fill()};
      for(let i=0;i<Math.round(70*A);i++){const y=R(h*.84,h*.99),s=(.5+(y-h*.84)/(h*.15)*.9)*u;flower(R(0,w),y-26*s,s,Math.floor(R(0,5)))}
      // grass: thousands of blades, darker at the root
      for(let i=0;i<Math.round(1400*A);i++){const y=R(h*.8,h),x=R(0,w),l=(6+(y-h*.8)/(h*.2)*20)*u;c.strokeStyle=`hsla(${R(92,122)},${R(45,62)}%,${R(28,48)}%,.85)`;c.lineWidth=1.1;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+R(-4,4)*u,y-l*.6,x+R(-7,7)*u,y-l);c.stroke()}
    });
  },
  draw(c,t,dt,w,h){
    const u=this.u;c.drawImage(this.L,0,0,w,h);
    // clouds drift across; their shadows slide over the meadow
    const off=(t*7)%w;c.drawImage(this.CL,-off,0,w,h*.5);c.drawImage(this.CL,w-off,0,w,h*.5);
    c.fillStyle="rgba(30,70,40,.07)";for(let i=0;i<3;i++){const x=((t*14+i*w*.4)%(w+500))-250;c.beginPath();c.ellipse(x,h*(.76+i*.07),220*u,26*u,0,0,7);c.fill()}
    // the stream glitters
    for(let i=0;i<16;i++){const a=Math.max(0,Math.sin(t*3+i*1.7)),x=w*(.36+((i*37)%30)/100),y=h*(.76+((i*53)%22)/100);c.fillStyle=`rgba(255,255,255,${a*.8})`;c.fillRect(x,y,(6+i%4*3)*u,1.4)}
    // butterflies
    for(const b of this.bf){b.x+=b.v*dt;if(b.x>w+30)b.x=-30;const y=b.y+Math.sin(t*1.3+b.ph)*30,fl=Math.abs(Math.sin(t*11+b.ph)),s=u;c.save();c.translate(b.x,y);c.rotate(Math.sin(t*2+b.ph)*.3);
      for(const d of [-1,1]){c.fillStyle=b.c;c.beginPath();c.ellipse(d*5*s*fl,-2*s,6*s*fl+1,5*s,d*.5,0,7);c.ellipse(d*4*s*fl,4*s,4*s*fl+1,3.5*s,d*-.4,0,7);c.fill();c.fillStyle="rgba(255,255,255,.5)";c.beginPath();c.arc(d*5*s*fl,-2*s,1.6*s,0,7);c.fill()}
      c.fillStyle="#2a1a10";c.fillRect(-.9*s,-5*s,1.8*s,10*s);c.restore()}
    // petals and dandelion seeds on the breeze
    for(const p of this.p){p.y+=p.v*dt;p.x+=(Math.sin(t*.9+p.ph)*20+12)*dt;p.r+=p.vr*dt;if(p.y>h+10){p.y=-10;p.x=rr(0,w)}spetal(c,((p.x%w)+w)%w,p.y,p.s*u,p.r,p.ph>3?"#ffd0e2":"#ffffff",Math.cos(t*p.fs+p.ph))}
    c.strokeStyle="rgba(255,255,255,.85)";c.lineWidth=1;for(const s of this.sd){s.x+=s.v*dt;if(s.x>w+10)s.x=-10;const y=s.y+Math.sin(t*.7+s.ph)*24;for(let k=0;k<6;k++){const a=k*Math.PI/3+t*.5;c.beginPath();c.moveTo(s.x,y);c.lineTo(s.x+Math.cos(a)*4*u,y+Math.sin(a)*4*u);c.stroke()}}
    // tall grass at the very front sways
    c.lineCap="round";for(const g of this.tf){const sw=Math.sin(t*1.4+g.ph)*8*u+Math.sin(t*.5+g.x/200)*5*u;for(let k=-2;k<=2;k++){c.strokeStyle=g.c;c.lineWidth=2.2*u;c.beginPath();c.moveTo(g.x+k*4*u,h+2);c.quadraticCurveTo(g.x+k*5*u+sw*.4,h-g.h*.6,g.x+k*8*u+sw,h-g.h*(1-Math.abs(k)*.14));c.stroke()}}
  }};
SCENES.summer={
  init(w,h){
    const u=this.u=uOf(h),R=stRand(57),A=area(w,h),hz=this.hz=h*.42,sy=this.sy=h*.67;
    this.g=many(4,()=>({x:rr(0,w),y:rr(h*.08,h*.3),v:rr(25,45),ph:rr(0,6)}));
    this.CL=stLayer(w,Math.ceil(h*.42),c=>{for(let i=0;i<5;i++)stCloud(c,R(0,w),R(h*.1,h*.34),R(60,120)*u,R)});
    this.L=stLayer(w,h,c=>{
      c.fillStyle=skyGrad(c,h,[[0,"#1f7fe0"],[.25,"#56a8f0"],[.42,"#bfe2fb"]]);c.fillRect(0,0,w,hz);
      const sx=w*.2,syy=h*.12;let g=c.createRadialGradient(sx,syy,5,sx,syy,340*u);g.addColorStop(0,"rgba(255,255,245,1)");g.addColorStop(.06,"rgba(255,250,220,.9)");g.addColorStop(.3,"rgba(255,246,205,.28)");g.addColorStop(1,"rgba(255,246,205,0)");c.fillStyle=g;c.fillRect(0,0,w,hz);
      // sea: deep at the horizon, turquoise, then pale over the sand
      g=c.createLinearGradient(0,hz,0,sy+10*u);g.addColorStop(0,"#0f5fae");g.addColorStop(.35,"#1689c2");g.addColorStop(.7,"#2fc2cf");g.addColorStop(.92,"#9fe6dc");g.addColorStop(1,"#e9f7e6");c.fillStyle=g;c.fillRect(0,hz,w,sy-hz+12*u);
      c.fillStyle="rgba(255,255,255,.35)";c.fillRect(0,hz,w,1.2);
      // an island on the horizon, a sailing boat
      c.fillStyle="#3f6f8a";c.beginPath();c.moveTo(w*.6,hz);c.quadraticCurveTo(w*.66,hz-26*u,w*.72,hz-12*u);c.quadraticCurveTo(w*.78,hz-30*u,w*.86,hz);c.fill();c.fillStyle="#2f5f4a";c.beginPath();c.moveTo(w*.64,hz-10*u);c.quadraticCurveTo(w*.7,hz-34*u,w*.8,hz-12*u);c.quadraticCurveTo(w*.72,hz-18*u,w*.64,hz-10*u);c.fill();
      // sand: warm, with grain, ripples, a wet band by the water
      g=c.createLinearGradient(0,sy,0,h);g.addColorStop(0,"#d9c196");g.addColorStop(.12,"#f2dfb2");g.addColorStop(1,"#e3c68f");c.fillStyle=g;c.fillRect(0,sy,w,h-sy);
      for(let i=0;i<Math.round(5000*A);i++){c.fillStyle=`rgba(${R()<.5?"120,90,50":"255,250,230"},${R(.08,.3)})`;c.fillRect(R(0,w),R(sy,h),1.2,1.2)}
      c.strokeStyle="rgba(150,110,60,.14)";c.lineWidth=1.4;for(let r=0;r<9;r++){c.beginPath();for(let x=0;x<=w;x+=18)c.lineTo(x,sy+h*.07+r*h*.03+Math.sin(x/70+r*1.3)*5*u);c.stroke()}
      // parasol, towel, ball, bucket: each with its shadow
      {const x=w*(w<700?.7:.72),y=h*.9,s=u*1.15;c.fillStyle="rgba(90,60,20,.28)";c.beginPath();c.ellipse(x+70*s,y+6*s,120*s,18*s,0,0,7);c.fill();
        c.save();c.translate(x-26*s,y-8*s);c.rotate(-.08);for(let k=0;k<7;k++){c.fillStyle=k%2?"#ffffff":"#2f8fd6";c.fillRect(k*14*s,0,14*s,44*s)}c.strokeStyle="rgba(0,0,0,.12)";c.strokeRect(0,0,98*s,44*s);c.restore();
        c.strokeStyle="#c9ced6";c.lineWidth=4*s;c.lineCap="round";c.beginPath();c.moveTo(x-20*s,y+4*s);c.lineTo(x+4*s,y-150*s);c.stroke();
        c.save();c.translate(x+4*s,y-150*s);c.rotate(.16);for(let k=0;k<8;k++){const a0=Math.PI+k*Math.PI/8,a1=a0+Math.PI/8;g=c.createRadialGradient(0,0,4*s,0,0,96*s);g.addColorStop(0,k%2?"#ffffff":"#ff6a5a");g.addColorStop(1,k%2?"#d9d9d9":"#c8362c");c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.arc(0,0,96*s,a0,a1);c.fill()}
        c.fillStyle="rgba(0,0,0,.14)";c.beginPath();c.ellipse(0,0,96*s,10*s,0,0,Math.PI);c.fill();c.restore();
        const bx=x-90*s,byy=y-2*s,br=17*s;c.fillStyle="rgba(90,60,20,.3)";c.beginPath();c.ellipse(bx+8*s,byy+br,br*1.1,br*.3,0,0,7);c.fill();["#ff5a4e","#ffffff","#2f8fd6","#ffd84a","#ffffff","#3fbf6a"].forEach((col,i)=>{c.fillStyle=col;c.beginPath();c.moveTo(bx,byy);c.arc(bx,byy,br,i*Math.PI/3,(i+1)*Math.PI/3);c.fill()});
        g=c.createRadialGradient(bx-br*.4,byy-br*.4,br*.1,bx,byy,br);g.addColorStop(0,"rgba(255,255,255,.55)");g.addColorStop(.6,"rgba(255,255,255,0)");g.addColorStop(1,"rgba(0,0,0,.25)");c.fillStyle=g;c.beginPath();c.arc(bx,byy,br,0,7);c.fill()}
      for(let i=0;i<5;i++){const x=R(0,w*.6),y=R(sy+h*.1,h*.98),s=R(5,9)*u,rot=R(0,6);c.fillStyle=i%2?"#ff8a5c":"#f6e6d2";c.beginPath();for(let k=0;k<10;k++){const a=rot+k*Math.PI/5,r=k%2?s*.42:s;c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r*.6)}c.fill()}
      // palm fronds reaching in from the top-right corner
      const frond=(x,y,a,len)=>{c.save();c.translate(x,y);c.rotate(a);const fg=c.createLinearGradient(0,0,len,0);fg.addColorStop(0,"#1f6a2e");fg.addColorStop(1,"#3da548");c.strokeStyle="#1a4a22";c.lineWidth=3*u;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(len*.5,-len*.14,len,len*.1);c.stroke();
        for(let k=1;k<24;k++){const q=k/24,px=len*q,py=-len*.14*4*q*(1-q)*.5+len*.1*q*q,ll=len*.24*Math.sin(q*Math.PI)+8*u;c.fillStyle=fg;for(const d of [-1,1]){c.beginPath();c.moveTo(px,py);c.quadraticCurveTo(px+ll*.5,py+d*ll*.4,px+ll*.9,py+d*ll);c.quadraticCurveTo(px+ll*.3,py+d*ll*.3,px,py);c.fill()}}c.restore()};
      frond(w*1.02,-10*u,2.5,300*u);frond(w*1.03,20*u,2.85,260*u);frond(w*.96,-20*u,2.1,240*u);frond(w*1.04,60*u,3.1,220*u);
    });
  },
  draw(c,t,dt,w,h){
    const u=this.u,hz=this.hz,sy=this.sy;c.drawImage(this.L,0,0,w,h);
    const off=(t*5)%w;c.drawImage(this.CL,-off,0,w,h*.42);c.drawImage(this.CL,w-off,0,w,h*.42);
    // swell lines out at sea, sun glitter near the horizon
    for(let i=0;i<10;i++){const y=hz+6*u+i*i*2.4*u+((t*6)%8),a=.22-i*.016;c.strokeStyle=`rgba(255,255,255,${Math.max(.03,a)})`;c.lineWidth=1.3;c.beginPath();for(let x=0;x<=w;x+=18)c.lineTo(x,y+Math.sin(x/(50+i*10)+t*.9+i)*2.2);c.stroke()}
    for(let i=0;i<30;i++){const y=hz+3+i*i*.3*u,x=w*.2+Math.sin(i*7.1+t*.8)*(16+i*3)*u,wd=(24-i*.5)*u*(.5+.5*Math.sin(t*3+i*2.1));c.fillStyle=`rgba(255,252,225,${Math.max(.05,.55-i*.016)})`;c.fillRect(x-wd/2,y,wd,1.5)}
    // boat
    {const bx=((t*9)%(w+140))-70,by=hz+h*.02+Math.sin(t*1.1)*1.5*u,s=u*.8;c.fillStyle="#f4f4f4";c.beginPath();c.moveTo(bx-18*s,by);c.lineTo(bx+20*s,by);c.lineTo(bx+13*s,by+7*s);c.lineTo(bx-13*s,by+7*s);c.fill();c.fillStyle="#fff";c.beginPath();c.moveTo(bx+1*s,by-34*s);c.lineTo(bx+18*s,by-2*s);c.lineTo(bx+1*s,by-2*s);c.fill();c.fillStyle="#ffd3c2";c.beginPath();c.moveTo(bx-2*s,by-30*s);c.lineTo(bx-14*s,by-2*s);c.lineTo(bx-2*s,by-2*s);c.fill()}
    for(const g of this.g){g.x+=g.v*dt;if(g.x>w+40)g.x=-40;const y=g.y+Math.sin(t+g.ph)*8,fl=Math.sin(t*6+g.ph)*5*u;c.strokeStyle="rgba(255,255,255,.95)";c.lineWidth=2.2*u;c.lineCap="round";c.beginPath();c.moveTo(g.x-11*u,y+fl);c.quadraticCurveTo(g.x-5*u,y-5*u,g.x,y);c.quadraticCurveTo(g.x+5*u,y-5*u,g.x+11*u,y+fl);c.stroke()}
    // surf: three waves run up the sand and slide back, leaving a wet shine and a line of foam
    for(let k=0;k<3;k++){const ph=t*.5+k*2.1,run=(Math.sin(ph)+1)/2,y0=sy-6*u+run*(34+k*10)*u,pts=[];for(let x=-10;x<=w+10;x+=14)pts.push([x,y0+Math.sin(x/90+k*1.7+t*.4)*6*u+Math.sin(x/37+k)*2.5*u]);
      c.fillStyle=`rgba(190,235,230,${.22-k*.05})`;c.beginPath();c.moveTo(-10,sy-10*u);for(const p of pts)c.lineTo(p[0],p[1]);c.lineTo(w+10,sy-10*u);c.fill();
      c.strokeStyle=`rgba(255,255,255,${.85-k*.2})`;c.lineWidth=(3.4-k*.7)*u;c.lineCap="round";c.beginPath();for(const p of pts)c.lineTo(p[0],p[1]);c.stroke();
      c.fillStyle=`rgba(255,255,255,${.5-k*.12})`;for(let i=0;i<pts.length;i+=2){c.beginPath();c.arc(pts[i][0]+((i*13+k*7)%9),pts[i][1]-(3+(i*7)%5)*u,(1.2+(i%3)*.6)*u,0,7);c.fill()}}
  }};
/* ===== realistic pass, part 2: a painted backdrop for 열대 휴양지 (the people and props keep their own code) ===== */
{const ri=SCENES.resort.init;
SCENES.resort.init=function(w,h){ri.call(this,w,h);const u=this.u,R=stRand(88),A=area(w,h),hz=h*.46,sh=h*.72;
  this.CL=stLayer(w,Math.ceil(h*.46),c=>{for(let i=0;i<5;i++)stCloud(c,R(0,w),R(h*.07,h*.32),R(60,120)*u,R)});
  this.BG=stLayer(w,h,c=>{
    c.fillStyle=skyGrad(c,h,[[0,"#1c86e2"],[.28,"#62b8f6"],[.46,"#d2effd"]]);c.fillRect(0,0,w,hz);
    const sx=w*.86,sy=h*.1;let g=c.createRadialGradient(sx,sy,5,sx,sy,340*u);g.addColorStop(0,"rgba(255,255,245,1)");g.addColorStop(.06,"rgba(255,250,220,.9)");g.addColorStop(.3,"rgba(255,246,205,.26)");g.addColorStop(1,"rgba(255,246,205,0)");c.fillStyle=g;c.fillRect(0,0,w,hz);
    // the lagoon: deep blue far out, turquoise, then clear water over pale sand
    g=c.createLinearGradient(0,hz,0,sh+h*.03);g.addColorStop(0,"#0e62b0");g.addColorStop(.3,"#149ac6");g.addColorStop(.62,"#2fd0cc");g.addColorStop(.88,"#a6ecdc");g.addColorStop(1,"#eaf6df");c.fillStyle=g;c.fillRect(0,hz,w,sh-hz+h*.03);
    c.fillStyle="rgba(255,255,255,.4)";c.fillRect(0,hz,w,1.2);
    // darker patches where the reef lies under the water
    for(let i=0;i<14;i++){const x=R(0,w),y=R(hz+h*.05,sh-h*.04),rx=R(60,180)*u;g=c.createRadialGradient(x,y,2,x,y,rx);g.addColorStop(0,"rgba(10,90,120,.2)");g.addColorStop(1,"rgba(10,90,120,0)");c.fillStyle=g;c.fillRect(x-rx,y-rx*.3,rx*2,rx*.6)}
    // sand with grain and wind ripples; damp near the water
    g=c.createLinearGradient(0,sh,0,h);g.addColorStop(0,"#dcc79c");g.addColorStop(.14,"#f6e6bc");g.addColorStop(1,"#e9cf9a");c.fillStyle=g;c.fillRect(0,sh+h*.02,w,h-sh);
    for(let i=0;i<Math.round(4200*A);i++){c.fillStyle=`rgba(${R()<.5?"125,95,55":"255,250,232"},${R(.07,.28)})`;c.fillRect(R(0,w),R(sh+h*.02,h),1.2,1.2)}
    c.strokeStyle="rgba(150,112,62,.13)";c.lineWidth=1.3;for(let r=0;r<8;r++){c.beginPath();for(let x=0;x<=w;x+=18)c.lineTo(x,sh+h*.07+r*h*.027+Math.sin(x/70+r*1.3)*5*u);c.stroke()}
  })};
SCENES.resort.bg=function(c,t,w,h){
  const u=this.u,hz=h*.46,sh=h*.72;c.drawImage(this.BG,0,0,w,h);
  const off=(t*5)%w;c.drawImage(this.CL,-off,0,w,h*.46);c.drawImage(this.CL,w-off,0,w,h*.46);
  for(let i=0;i<9;i++){const y=hz+6*u+i*i*2.6*u+((t*6)%8),a=.2-i*.016;c.strokeStyle=`rgba(255,255,255,${Math.max(.03,a)})`;c.lineWidth=1.3;c.beginPath();for(let x=0;x<=w;x+=18)c.lineTo(x,y+Math.sin(x/(50+i*10)+t*.9+i)*2.2);c.stroke()}
  for(let i=0;i<26;i++){const y=hz+3+i*i*.34*u,x=w*.86+Math.sin(i*7.1+t*.8)*(14+i*3)*u,wd=(22-i*.5)*u*(.5+.5*Math.sin(t*3+i*2.1));c.fillStyle=`rgba(255,252,225,${Math.max(.05,.5-i*.017)})`;c.fillRect(x-wd/2,y,wd,1.5)}
  // small waves lapping at the beach
  for(let k=0;k<2;k++){const run=(Math.sin(t*.55+k*2.4)+1)/2,y0=sh+h*.012+run*(14+k*8)*u;c.strokeStyle=`rgba(255,255,255,${.8-k*.25})`;c.lineWidth=(3-k*.8)*u;c.lineCap="round";c.beginPath();for(let x=-10;x<=w+10;x+=14)c.lineTo(x,y0+Math.sin(x/90+k*1.7+t*.4)*5*u);c.stroke()}
}}
/* ===== 수정 동굴 (recomposed): a passage running back to a far opening, rock walls on both sides, an uneven
   floor with a winding pool. Crystals grow out of the rock wherever a seam lets them: one large cluster, a few
   middling ones on walls and ceiling, and many small ones along the cracks. ===== */
SCENES.cave={
  init(w,h){
    const u=this.u=uOf(h),R=stRand(271),A=area(w,h),sm=w<700;
    this.ff=many(Math.round(18*A),()=>({x:rr(0,w),y:rr(h*.25,h*.85),ph:rr(0,6),v:rr(.2,.6)}));this.dr=many(3,()=>({x:rr(.3,.6),t:rr(0,3)}));this.rp=[];this.cr=[];this.mo=many(Math.round(36*A),()=>({x:rr(0,1),y:rr(0,1),ph:rr(0,6)}));
    const ox=this.ox=w*(sm?.5:.56),oy=this.oy=h*.4;                         // the far opening
    // one prism: a lit face, a shaded face, a bright cap and edge. It grows from (x,y) along `ang`.
    const prism=(c,x,y,len,wd,ang,hue,sat,al)=>{c.save();c.translate(x,y);c.rotate(ang+Math.PI/2);const tip=wd*1.1;c.globalAlpha=al===undefined?1:al;
      let g=c.createLinearGradient(0,0,0,-len);g.addColorStop(0,`hsla(${hue},${sat}%,34%,.95)`);g.addColorStop(.5,`hsla(${hue},${sat}%,66%,.95)`);g.addColorStop(1,`hsla(${hue},${sat}%,86%,.98)`);c.fillStyle=g;c.beginPath();c.moveTo(-wd,0);c.lineTo(-wd,-len+tip);c.lineTo(0,-len);c.lineTo(0,0);c.fill();
      g=c.createLinearGradient(0,0,0,-len);g.addColorStop(0,`hsla(${hue},${sat}%,18%,.95)`);g.addColorStop(1,`hsla(${hue},${sat}%,52%,.95)`);c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.lineTo(0,-len);c.lineTo(wd,-len+tip);c.lineTo(wd,0);c.fill();
      c.fillStyle=`hsla(${hue},${sat}%,92%,.5)`;c.beginPath();c.moveTo(-wd,-len+tip);c.lineTo(0,-len);c.lineTo(wd,-len+tip);c.lineTo(0,-len+tip*1.8);c.fill();
      c.strokeStyle="rgba(255,255,255,.7)";c.lineWidth=Math.max(.7,wd*.09);c.beginPath();c.moveTo(0,-2);c.lineTo(0,-len);c.stroke();c.restore()};
    // a cluster: prisms fanned around a growth direction, the middle ones longest, with rubble at the root
    const cluster=(c,x,y,dir,sc,hue,n,sat)=>{const Q=stRand(Math.round(x*7+y*13));this.cr.push({x:x+Math.cos(dir)*30*sc,y:y+Math.sin(dir)*30*sc,hue,r:(60+n*9)*sc});
      const g=c.createRadialGradient(x,y,2,x,y,(70+n*10)*sc);g.addColorStop(0,`hsla(${hue},90%,60%,.22)`);g.addColorStop(1,`hsla(${hue},90%,60%,0)`);c.fillStyle=g;c.fillRect(x-200*sc,y-200*sc,400*sc,400*sc);
      const list=[];for(let k=0;k<n;k++){const q=n>1?k/(n-1)-.5:0,a=dir+q*Q(1.2,1.9)+Q(-.12,.12);list.push({a,len:(Q(.55,1)*(1-Math.abs(q)*1.1)+.25)*78*sc,wd:Q(4.5,9.5)*sc,off:q*Q(20,34)*sc,h:hue+Q(-10,10)})}
      list.sort((p,q)=>p.len-q.len);for(const p of list)prism(c,x+Math.cos(dir+1.571)*p.off,y+Math.sin(dir+1.571)*p.off,p.len,p.wd,p.a,p.h,sat||85);
      for(let k=0;k<6;k++){const rx=x+Math.cos(dir+1.571)*Q(-30,30)*sc-Math.cos(dir)*Q(0,6)*sc,ry=y+Math.sin(dir+1.571)*Q(-30,30)*sc-Math.sin(dir)*Q(0,6)*sc,rr2=Q(5,10)*sc,gg=c.createLinearGradient(rx-rr2,ry-rr2,rx+rr2,ry+rr2);gg.addColorStop(0,"hsl(214,20%,24%)");gg.addColorStop(1,"hsl(220,24%,9%)");c.fillStyle=gg;c.beginPath();c.ellipse(rx,ry,rr2,rr2*.72,Q(0,3),0,7);c.fill()}};
    this.L=stLayer(w,h,c=>{
      c.fillStyle="#04060a";c.fillRect(0,0,w,h);
      // daylight far down the passage, fading through the damp air
      let g=c.createRadialGradient(ox,oy,4,ox,oy,h*.75);g.addColorStop(0,"rgba(205,232,250,.95)");g.addColorStop(.08,"rgba(150,200,235,.6)");g.addColorStop(.3,"rgba(60,110,150,.3)");g.addColorStop(1,"rgba(10,20,34,0)");c.fillStyle=g;c.fillRect(0,0,w,h);
      // a rock: an irregular block with a lit upper-left plane and a few facet lines
      const rock=(x,y,r,l,tone)=>{const n=8,pts=[];for(let i=0;i<n;i++){const a=i/n*6.283+R(-.25,.25),d=r*R(.72,1.12);pts.push([x+Math.cos(a)*d,y+Math.sin(a)*d*.82])}const gg=c.createLinearGradient(x-r,y-r,x+r,y+r);gg.addColorStop(0,`hsl(${tone},20%,${l+10}%)`);gg.addColorStop(.45,`hsl(${tone},22%,${l}%)`);gg.addColorStop(1,`hsl(${tone+6},26%,${Math.max(1,l-8)}%)`);c.fillStyle=gg;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fill();
        c.strokeStyle="rgba(180,210,240,.08)";c.lineWidth=1;c.beginPath();c.moveTo(pts[4][0],pts[4][1]);c.lineTo(pts[5][0],pts[5][1]);c.lineTo(pts[6][0],pts[6][1]);c.moveTo(x,y);c.lineTo(pts[5][0],pts[5][1]);c.stroke()};
      // the passage: rings of rock closing toward the opening; nearer rings are darker and larger
      for(let ring=0;ring<6;ring++){const k=ring/5,rad=h*(.2+k*.62),l=20-k*14,cnt=Math.round((10+ring*5)*(sm?.7:1));for(let i=0;i<cnt;i++){const a=i/cnt*6.283+R(-.15,.15)+ring;const ex=ox+(w/2-ox)*k,ey=oy+(h*.5-oy)*k,x=ex+Math.cos(a)*rad*(w/h)*.72,y=ey+Math.sin(a)*rad*.86;if(Math.sin(a)>.45&&Math.abs(Math.cos(a))<.55)continue;rock(x,y,(40+k*90)*u*R(.8,1.25),l,214)}}
      // the floor: slabs stepping down toward us, and a pool that follows the low ground
      for(let i=0;i<Math.round(46*A);i++){const y=R(h*.62,h*1.02),k=(y-h*.62)/(h*.4);rock(R(-40,w+40),y,(30+k*80)*u*R(.8,1.3),13-k*7,220)}
      const pool=q=>{q.beginPath();q.moveTo(ox-10*u,h*.6);q.bezierCurveTo(ox-90*u,h*.66,ox-10*u,h*.7,ox-150*u,h*.76);q.bezierCurveTo(ox-330*u,h*.84,ox-150*u,h*.9,ox-420*u,h*1.02);q.lineTo(ox+90*u,h*1.02);q.bezierCurveTo(ox+190*u,h*.9,ox-20*u,h*.84,ox+60*u,h*.76);q.bezierCurveTo(ox+110*u,h*.7,ox+20*u,h*.66,ox+16*u,h*.6);q.closePath()};
      this.pool=pool;c.save();pool(c);c.clip();g=c.createLinearGradient(0,h*.6,0,h);g.addColorStop(0,"#9fd3ee");g.addColorStop(.12,"#3f86aa");g.addColorStop(.45,"#103a52");g.addColorStop(1,"#041420");c.fillStyle=g;c.fillRect(0,h*.58,w,h*.44);
      g=c.createLinearGradient(ox-20*u,0,ox+20*u,0);g.addColorStop(0,"rgba(220,240,255,0)");g.addColorStop(.5,"rgba(220,240,255,.22)");g.addColorStop(1,"rgba(220,240,255,0)");c.fillStyle=g;c.fillRect(ox-60*u,h*.6,120*u,h*.22);c.restore();
      c.strokeStyle="rgba(190,225,245,.3)";c.lineWidth=1.4;pool(c);c.stroke();
      // stones along the water's edge
      for(let i=0;i<Math.round(22*A);i++){const t=R(0,1),y=h*(.62+t*.4),x=ox+(R()<.5?-1:1)*(40+t*230)*u+R(-30,30)*u;rock(x,y,(10+t*26)*u,9-t*4,222)}
      // ceiling: hanging rock and stalactites, long ones in groups
      const spike=(x,y,wd,len,up)=>{const d=up?-1:1,gg=c.createLinearGradient(x-wd,0,x+wd,0);gg.addColorStop(0,"#32405a");gg.addColorStop(.45,"#141c28");gg.addColorStop(1,"#04070b");c.fillStyle=gg;c.beginPath();c.moveTo(x-wd,y);c.quadraticCurveTo(x-wd*.3,y+d*len*.5,x,y+d*len);c.quadraticCurveTo(x+wd*.3,y+d*len*.5,x+wd,y);c.fill();c.strokeStyle="rgba(170,205,240,.16)";c.lineWidth=1;c.beginPath();c.moveTo(x-wd*.6,y+d*2);c.quadraticCurveTo(x-wd*.25,y+d*len*.5,x-1,y+d*len*.92);c.stroke()};
      for(let i=0;i<Math.round(16*A);i++)rock(R(0,w),R(-20,h*.1),R(60,130)*u,6,220);
      for(let gI=0;gI<(sm?4:7);gI++){const gx=R(.04,.96)*w,n=3+Math.floor(R(0,5));if(Math.abs(gx-ox)<w*.07)continue;for(let k=0;k<n;k++)spike(gx+(k-n/2)*R(14,26)*u,h*.06+R(0,h*.05),R(7,18)*u,R(30,150)*u*(1-Math.abs(k-n/2)/n),false)}
      // --- crystals ---
      // the large cluster on a rise beside the pool, leaning a little toward the light
      const hx=w*(sm?.74:.72),hy=h*.83;rock(hx,hy+26*u,80*u,9,220);cluster(c,hx,hy,-1.45,1.9*u,188,13,88);
      // its reflection in the pool
      c.save();this.pool(c);c.clip();c.globalAlpha=.22;c.translate(0,2*(hy+34*u));c.scale(1,-1);cluster(c,hx-20*u,hy,-1.45,1.6*u,188,9,80);c.restore();this.cr.pop();
      // middling clusters: from the left wall, from the ceiling, low on the right, across the pool
      cluster(c,w*(sm?.1:.13),h*.56,-.55,1.25*u,278,8,70);cluster(c,w*(sm?.3:.34),h*.13,1.35,1.05*u,190,7,85);cluster(c,w*.93,h*.6,-2.5,1.15*u,318,7,72);cluster(c,w*(sm?.2:.27),h*.9,-1.75,1.2*u,170,8,80);
      if(!sm){cluster(c,w*.84,h*.2,1.9,.9*u,268,6,68);cluster(c,w*.05,h*.86,-1.2,1.0*u,196,6,84)}
      // small crystals along seams in the rock: singles and pairs, pointing every which way
      for(let i=0;i<Math.round(46*A);i++){const x=R(0,w),y=R(h*.1,h*.98);if(Math.hypot(x-ox,(y-oy)*1.2)<h*.2)continue;const dir=y<h*.3?R(.9,2.2):y>h*.7?R(-2.4,-.7):(x<w/2?R(-1.2,.2):R(2.9,4.3)),hue=[188,196,176,280,318][Math.floor(R(0,5)*R(0,1)+.2)],n=1+Math.floor(R(0,3));for(let k=0;k<n;k++)prism(c,x+k*5*u,y+R(-3,3)*u,R(9,24)*u,R(2.2,4.4)*u,dir+R(-.5,.5),hue,78,.92);if(R()<.35)this.cr.push({x,y,hue,r:34*u})}
      // rock in the very front, left and right, framing the view
      c.fillStyle="#020306";c.beginPath();c.moveTo(0,h);c.lineTo(0,h*.3);c.quadraticCurveTo(w*.07,h*.5,w*.03,h*.72);c.quadraticCurveTo(w*.12,h*.9,w*.2,h);c.fill();c.beginPath();c.moveTo(w,h);c.lineTo(w,h*.36);c.quadraticCurveTo(w*.94,h*.56,w*.975,h*.76);c.quadraticCurveTo(w*.9,h*.93,w*.82,h);c.fill();
      for(let i=0;i<Math.round(7*A)+3;i++)spike(R(0,w),h+R(0,6)*u,R(10,26)*u,R(24,90)*u,true);
    });
  },
  draw(c,t,dt,w,h){
    const u=this.u;c.drawImage(this.L,0,0,w,h);
    c.save();c.globalCompositeOperation="lighter";
    // crystals breathe with light and throw it on the rock around them; glints run along their edges
    for(const k of this.cr){const a=.08+.07*Math.sin(t*1.2+k.x*.013+k.y*.007),g=c.createRadialGradient(k.x,k.y,2,k.x,k.y,k.r*1.6);g.addColorStop(0,`hsla(${k.hue},95%,68%,${a})`);g.addColorStop(1,`hsla(${k.hue},95%,68%,0)`);c.fillStyle=g;c.fillRect(k.x-k.r*1.6,k.y-k.r*1.6,k.r*3.2,k.r*3.2);
      if(k.r>50*u)for(let i=0;i<4;i++){const tw=Math.max(0,Math.sin(t*2.4+i*1.9+k.x)),x=k.x+Math.cos(i*2.3+k.hue)*k.r*.45,y=k.y+Math.sin(i*1.7+k.hue)*k.r*.4;c.fillStyle=`rgba(255,255,255,${tw})`;c.fillRect(x-.8,y-5*tw,1.6,10*tw);c.fillRect(x-5*tw,y-.8,10*tw,1.6)}}
    // dust drifting in the light from the opening
    for(const m of this.mo){const a0=m.ph,d=((m.y+t*.015)%1),x=this.ox+Math.cos(a0)*d*w*.4,y=this.oy+Math.sin(a0)*d*h*.36+Math.sin(t*.6+m.ph)*6*u,al=(.15+.3*Math.abs(Math.sin(t*1.4+m.ph)))*(1-d);c.fillStyle=`rgba(220,238,255,${al})`;c.beginPath();c.arc(x,y,1.3,0,7);c.fill()}
    // the pool: daylight and crystal light wavering on the surface
    c.save();this.pool(c);c.clip();for(let i=0;i<9;i++){const y=h*(.63+i*.04),wd=(30+i*16)*u*(.6+.4*Math.sin(t*1.6+i)),x=this.ox-i*10*u+Math.sin(t*.9+i*1.3)*10*u;c.fillStyle=`rgba(200,232,250,${.22-i*.02})`;c.fillRect(x-wd/2,y,wd,1.6)}
    for(let i=0;i<6;i++){const y=h*(.86+i*.022),wd=(70-i*8)*u*(.7+.3*Math.sin(t*1.8+i)),x=w*.68+Math.sin(t*1.2+i*1.4)*8*u;c.fillStyle=`hsla(188,90%,70%,${.14-i*.02})`;c.fillRect(x-wd/2,y,wd,2)}c.restore();
    c.restore();
    // drops fall from the ceiling into the pool
    for(const d of this.dr){d.t+=dt;const x=w*d.x,py=h*.8;if(d.t>3.4){d.t=0;this.rp.push({x,y:py,r:0})}const y=h*.12+Math.max(0,d.t-1.8)*d.t*h*.28;if(d.t>1.8&&y<py){c.fillStyle="#cfeeff";c.beginPath();c.ellipse(x,y,1.6*u,4*u,0,0,7);c.fill()}}
    this.rp=this.rp.filter(r=>(r.r+=34*dt)<60);for(const r of this.rp){c.strokeStyle=`rgba(190,230,255,${(1-r.r/60)*.8})`;c.lineWidth=1.2;c.beginPath();c.ellipse(r.x,r.y,r.r*u,r.r*.22*u,0,0,7);c.stroke()}
    for(const f of this.ff){const x=f.x+Math.sin(t*f.v+f.ph)*30,y=f.y+Math.cos(t*f.v*1.3+f.ph)*20,a=.35+.6*Math.abs(Math.sin(t*2+f.ph));c.fillStyle=`rgba(200,250,255,${a})`;c.beginPath();c.arc(x,y,1.6,0,7);c.fill()}
  }};
/* ===== 카드 느와르: a casino drawn the way a film's opening titles might be: flat paper-cut shapes in crimson,
   black, cream and gold. A roulette wheel turning in one corner, rings of card suits turning in another, a figure in
   silhouette flicking cards across the screen, hard shadows, slow sweeping light. (Original artwork.) ===== */
function nrSuit(c,k,x,y,s,rot){
  c.save();c.translate(x,y);if(rot)c.rotate(rot);c.beginPath();
  if(k===0){c.moveTo(0,-s);c.bezierCurveTo(s*1.35,-s*.05,s*.62,s*.95,0,s*.3);c.bezierCurveTo(-s*.62,s*.95,-s*1.35,-s*.05,0,-s);c.moveTo(0,s*.15);c.lineTo(s*.34,s);c.lineTo(-s*.34,s);c.closePath()}       // spade
  else if(k===1){c.moveTo(0,s*.92);c.bezierCurveTo(-s*1.35,-s*.05,-s*.62,-s*1.1,0,-s*.38);c.bezierCurveTo(s*.62,-s*1.1,s*1.35,-s*.05,0,s*.92)}                                                        // heart
  else if(k===2){c.moveTo(0,-s);c.lineTo(s*.72,0);c.lineTo(0,s);c.lineTo(-s*.72,0);c.closePath()}                                                                                                   // diamond
  else{c.arc(0,-s*.46,s*.42,0,7);c.moveTo(-s*.04,s*.16);c.arc(-s*.46,s*.16,s*.42,0,7);c.moveTo(s*.88,s*.16);c.arc(s*.46,s*.16,s*.42,0,7);c.moveTo(0,s*.1);c.lineTo(s*.32,s);c.lineTo(-s*.32,s);c.closePath()} // club
  c.fill();c.restore();
}
// the standing figure, as one flat shape (feet at 0,0; about 305 units tall)
function nrFigure(c,col){
  c.fillStyle=col;c.strokeStyle=col;c.lineCap="round";c.lineJoin="round";
  c.beginPath();c.moveTo(-25,0);c.lineTo(-7,0);c.lineTo(-2,-142);c.lineTo(-21,-152);c.closePath();c.fill();
  c.beginPath();c.moveTo(7,0);c.lineTo(25,0);c.lineTo(21,-152);c.lineTo(2,-142);c.closePath();c.fill();
  c.beginPath();c.ellipse(-19,-1,13,4.5,0,0,7);c.ellipse(19,-1,13,4.5,0,0,7);c.fill();
  c.beginPath();c.moveTo(-22,-148);c.lineTo(22,-148);c.lineTo(27,-200);c.lineTo(36,-250);c.quadraticCurveTo(30,-264,14,-266);c.lineTo(-14,-266);c.quadraticCurveTo(-30,-264,-36,-250);c.lineTo(-27,-200);c.closePath();c.fill();
  c.beginPath();c.moveTo(-36,-252);c.quadraticCurveTo(-47,-215,-43,-178);c.lineTo(-33,-150);c.lineTo(-23,-156);c.lineTo(-31,-190);c.lineTo(-26,-236);c.closePath();c.fill();   // arm, hand in the pocket
  c.lineWidth=14;c.beginPath();c.moveTo(31,-250);c.lineTo(56,-218);c.lineTo(67,-270);c.stroke();                                                                          // arm raised
  c.fillRect(-6,-276,12,14);c.beginPath();c.arc(0,-288,17,0,7);c.fill();
  c.beginPath();c.moveTo(-17,-292);c.quadraticCurveTo(-14,-310,4,-307);c.quadraticCurveTo(18,-304,17,-290);c.quadraticCurveTo(6,-299,-17,-292);c.fill();                   // hair
}
SCENES.noir={
  init(w,h){
    const u=this.u=uOf(h),R=stRand(1953),sm=this.sm=w<700,CR="#f2e6cf",BK="#0c0a0b",GD="#d9a441",RD="#b3202c";
    this.wheel={x:w*(sm?.92:.9),y:h*(sm?.93:.92),r:(sm?.26:.4)*h};
    this.man={x:w*(sm?.14:.1),y:h*.985,s:u*(sm?.62:.95)};
    this.md={x:w*(sm?.08:.07),y:h*(sm?.1:.12),r:u*(sm?120:190)};
    // roulette wheel, painted once and spun as a picture
    {const r=this.wheel.r,S=Math.ceil(r*2+8);this.wSpr=stLayer(S,S,c=>{c.translate(S/2,S/2);
      c.fillStyle=BK;c.beginPath();c.arc(0,0,r,0,7);c.fill();c.fillStyle=GD;c.beginPath();c.arc(0,0,r*.965,0,7);c.fill();c.fillStyle=BK;c.beginPath();c.arc(0,0,r*.945,0,7);c.fill();
      const n=24;for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832;c.fillStyle=i===0?"#1d7a4a":i%2?RD:"#161214";c.beginPath();c.arc(0,0,r*.93,a,b);c.arc(0,0,r*.66,b,a,true);c.closePath();c.fill();
        c.fillStyle=CR;c.save();c.rotate((a+b)/2);c.beginPath();c.arc(r*.86,0,r*.012,0,7);c.fill();c.restore()}
      c.strokeStyle=CR;c.lineWidth=Math.max(1,r*.006);for(let i=0;i<n;i++){const a=i/n*6.2832;c.beginPath();c.moveTo(Math.cos(a)*r*.66,Math.sin(a)*r*.66);c.lineTo(Math.cos(a)*r*.93,Math.sin(a)*r*.93);c.stroke()}
      c.beginPath();c.arc(0,0,r*.795,0,7);c.stroke();
      c.fillStyle=CR;c.beginPath();c.arc(0,0,r*.66,0,7);c.fill();c.fillStyle=RD;c.beginPath();c.arc(0,0,r*.6,0,7);c.fill();
      c.fillStyle=BK;for(let i=0;i<12;i++){c.save();c.rotate(i/12*6.2832);c.beginPath();c.moveTo(r*.2,0);c.lineTo(r*.58,-r*.05);c.lineTo(r*.58,r*.05);c.closePath();c.fill();c.restore()}
      c.fillStyle=GD;c.beginPath();c.arc(0,0,r*.2,0,7);c.fill();c.strokeStyle=GD;c.lineWidth=r*.035;c.lineCap="round";for(let i=0;i<4;i++){const a=i*1.5708;c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a)*r*.36,Math.sin(a)*r*.36);c.stroke();c.fillStyle=GD;c.beginPath();c.arc(Math.cos(a)*r*.36,Math.sin(a)*r*.36,r*.035,0,7);c.fill()}
      c.fillStyle=BK;c.beginPath();c.arc(0,0,r*.09,0,7);c.fill();c.fillStyle=CR;c.beginPath();c.arc(0,0,r*.035,0,7);c.fill()})}
    // rings of suits, each a picture of its own
    this.rings=[[1,10,.2,CR,.2],[.7,8,.24,BK,-.3],[.42,6,.3,GD,.45]].map(([f,n,sz,col,sp],j)=>{const r=this.md.r*f,s=this.md.r*sz*.5,S=Math.ceil((r+s*1.2)*2);
      return{sp,S,spr:stLayer(S,S,c=>{c.translate(S/2,S/2);c.fillStyle=col;for(let i=0;i<n;i++){const a=i/n*6.2832;nrSuit(c,(i+j)%4,Math.cos(a)*r,Math.sin(a)*r,s,a+1.5708)}c.strokeStyle=col;c.globalAlpha=.5;c.lineWidth=1.2*u;c.beginPath();c.arc(0,0,r-s*1.25,0,7);c.stroke()})}});
    this.drift=many(sm?5:9,i=>({x:rr(.05,.95)*w,y:rr(0,h),k:i%4,s:rr(26,70)*u,v:rr(6,16)*u,r:rr(0,6),vr:rr(-.12,.12),a:rr(.05,.12),c:i%3?BK:CR}));
    this.cards=many(sm?6:10,i=>({o:i/(sm?6:10),k:i%4,sp:rr(2.2,3.6),ph:rr(0,6)}));
    this.L=stLayer(w,h,c=>{
      const g=c.createRadialGradient(w*.42,h*.38,0,w*.42,h*.38,Math.hypot(w,h)*.75);g.addColorStop(0,"#9c1626");g.addColorStop(.45,"#6a0d18");g.addColorStop(1,"#1e0407");c.fillStyle=g;c.fillRect(0,0,w,h);
      // halftone: dots that shrink away from the top-right corner
      c.fillStyle="rgba(12,10,11,.5)";const st=13*u;for(let y=-st;y<h*.75;y+=st)for(let x=w*.45+((y/st)&1)*st*.5;x<w+st;x+=st){const d=Math.hypot(w-x,y)/(Math.min(w,h)*.85),r=st*.46*(1-d);if(r>.5){c.beginPath();c.arc(x,y,r,0,7);c.fill()}}
      // gold quarter rings in the top-right, like a rising sun cut from foil
      c.strokeStyle=GD;for(let i=0;i<5;i++){c.globalAlpha=.75-i*.13;c.lineWidth=(5-i*.8)*u;c.beginPath();c.arc(w,0,(70+i*34)*u,1.5708,3.1416);c.stroke()}c.globalAlpha=1;
      c.fillStyle=GD;c.beginPath();c.moveTo(w,0);c.arc(w,0,46*u,1.5708,3.1416);c.closePath();c.fill();
      // black paper band along the bottom: the floor everything stands on
      c.fillStyle=BK;c.beginPath();c.moveTo(0,h);c.lineTo(0,h*.93);c.lineTo(w*.34,h*.965);c.lineTo(w,h*.985);c.lineTo(w,h);c.closePath();c.fill();
      // the figure: a long shadow thrown up the wall behind, then the cut-out itself
      const m=this.man;c.save();c.translate(m.x,m.y);c.transform(m.s*1.5,0,-m.s*1.1,m.s*1.5,0,0);c.globalAlpha=.33;nrFigure(c,"#150205");c.restore();
      c.save();c.translate(m.x,m.y);c.scale(m.s,m.s);nrFigure(c,BK);
      c.fillStyle=CR;c.beginPath();c.moveTo(-8,-266);c.lineTo(8,-266);c.lineTo(0,-226);c.closePath();c.fill();                                   // shirt front
      c.fillStyle=BK;c.beginPath();c.moveTo(0,-262);c.lineTo(-9,-268);c.lineTo(-9,-256);c.closePath();c.moveTo(0,-262);c.lineTo(9,-268);c.lineTo(9,-256);c.closePath();c.fill();
      c.strokeStyle=CR;c.lineWidth=1.4;c.beginPath();c.moveTo(-8,-266);c.lineTo(-3,-205);c.moveTo(8,-266);c.lineTo(3,-205);c.stroke();
      c.fillStyle=RD;c.beginPath();c.moveTo(-26,-236);c.lineTo(-17,-238);c.lineTo(-20,-229);c.closePath();c.fill();                                // pocket square
      c.restore();
      // chips stacked on the floor beside him
      const stack=(x,y,n,col)=>{const cw=17*u*(sm?.7:1),ch=5*u*(sm?.7:1);for(let i=0;i<n;i++){const yy=y-i*ch;c.fillStyle=i%2?col:CR;c.fillRect(x-cw,yy-ch,cw*2,ch);c.fillStyle=i%2?CR:col;c.fillRect(x-cw*.35,yy-ch,cw*.7,ch)}c.fillStyle=col;c.beginPath();c.ellipse(x,y-n*ch,cw,cw*.3,0,0,7);c.fill();c.strokeStyle=CR;c.lineWidth=1.2*u;c.beginPath();c.ellipse(x,y-n*ch,cw*.62,cw*.18,0,0,7);c.stroke()};
      const bx=m.x+70*m.s,by=h*.975;stack(bx,by,7,RD);stack(bx+38*u*(sm?.7:1),by+3*u,4,GD);stack(bx+19*u*(sm?.7:1),by+7*u,2,"#1d7a4a");
      // grain, so the flat colours read as printed paper
      for(let i=0;i<Math.round(2600*area(w,h));i++){c.fillStyle=R()<.5?"rgba(255,240,220,.05)":"rgba(0,0,0,.09)";c.fillRect(R(0,w),R(0,h),R(.6,1.8),R(.6,1.8))}
      const v=c.createRadialGradient(w/2,h/2,Math.min(w,h)*.45,w/2,h/2,Math.hypot(w,h)*.62);v.addColorStop(0,"rgba(0,0,0,0)");v.addColorStop(1,"rgba(0,0,0,.5)");c.fillStyle=v;c.fillRect(0,0,w,h)});
  },
  draw(c,t,dt,w,h){
    const u=this.u,sm=this.sm,CR="#f2e6cf",BK="#0c0a0b",GD="#d9a441",RD="#b3202c";c.drawImage(this.L,0,0,w,h);
    // rays turning slowly behind everything, from the wheel's hub
    const W=this.wheel;c.save();c.translate(W.x,W.y);c.rotate(t*.03);c.fillStyle="rgba(12,10,11,.1)";const far=Math.hypot(w,h);for(let i=0;i<18;i++){const a=i/18*6.2832;c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a)*far,Math.sin(a)*far);c.lineTo(Math.cos(a+.09)*far,Math.sin(a+.09)*far);c.closePath();c.fill()}c.restore();
    // big suits drifting down, far away
    for(const d of this.drift){d.y+=d.v*dt;d.r+=d.vr*dt;if(d.y>h+d.s*1.5){d.y=-d.s*1.5;d.x=rr(.05,.95)*w}c.globalAlpha=d.a;c.fillStyle=d.c;nrSuit(c,d.k,d.x,d.y,d.s,d.r)}c.globalAlpha=1;
    // rings of suits
    const M=this.md;for(const r of this.rings){c.save();c.translate(M.x,M.y);c.rotate(t*r.sp*.35);c.drawImage(r.spr,-r.S/2,-r.S/2,r.S,r.S);c.restore()}
    c.fillStyle=GD;c.beginPath();c.arc(M.x,M.y,M.r*.13,0,7);c.fill();c.fillStyle=BK;nrSuit(c,0,M.x,M.y,M.r*.075,0);
    // the wheel, its hard shadow first; the ball runs the other way round
    const S=this.wSpr,ws=W.r*2+8;c.fillStyle="rgba(10,2,4,.4)";c.beginPath();c.arc(W.x-W.r*.05,W.y+W.r*.05,W.r*1.01,0,7);c.fill();
    c.save();c.translate(W.x,W.y);c.rotate(t*.22);c.drawImage(S,-ws/2,-ws/2,ws,ws);c.restore();
    {const a=-t*.9,rb=W.r*(.795+.02*Math.sin(t*2.3));c.fillStyle="rgba(0,0,0,.45)";c.beginPath();c.arc(W.x+Math.cos(a)*rb-2*u,W.y+Math.sin(a)*rb+2*u,W.r*.03,0,7);c.fill();c.fillStyle="#fffaf0";c.beginPath();c.arc(W.x+Math.cos(a)*rb,W.y+Math.sin(a)*rb,W.r*.028,0,7);c.fill()}
    // the card in his hand, and the cards he has flicked: they leave the hand, turn over as they fly, and grow as they come
    const m=this.man,hx=m.x+68*m.s,hy=m.y-282*m.s,ex=w*(sm?.95:.8),ey=-h*.12,qx=w*(sm?.5:.42),qy=h*(sm?.2:.06);
    const card=(x,y,s,rot,flip,k,al)=>{c.save();c.translate(x,y);c.rotate(rot);c.scale(Math.max(.06,Math.abs(flip)),1);c.globalAlpha=al;
      c.fillStyle="rgba(10,2,4,.35)";rrect(c,-s*.5+s*.1,-s*.7+s*.12,s,s*1.4,s*.09);c.fill();
      if(flip>0){c.fillStyle=CR;rrect(c,-s*.5,-s*.7,s,s*1.4,s*.09);c.fill();c.fillStyle=k%2?RD:BK;nrSuit(c,k,0,0,s*.26,0);nrSuit(c,k,-s*.32,-s*.5,s*.09,0);nrSuit(c,k,s*.32,s*.5,s*.09,3.1416)}
      else{c.fillStyle=BK;rrect(c,-s*.5,-s*.7,s,s*1.4,s*.09);c.fill();c.strokeStyle=GD;c.lineWidth=Math.max(1,s*.04);rrect(c,-s*.38,-s*.58,s*.76,s*1.16,s*.05);c.stroke();c.fillStyle=GD;nrSuit(c,2,0,0,s*.2,0)}
      c.restore()};
    for(const k of this.cards){const p=(t*.085+k.o)%1,q=1-p,x=q*q*hx+2*q*p*qx+p*p*ex,y=q*q*hy+2*q*p*qy+p*p*ey,s=(16+p*p*74)*u*(sm?.7:1);
      card(x,y,s,k.ph+p*5,Math.cos(t*k.sp+k.ph),k.k,Math.min(1,p*9,(1-p)*5))}
    card(hx,hy-8*m.s,30*m.s,.3+.05*Math.sin(t*1.7),1,0,1);
    // two bands of light crossing slowly
    c.save();c.globalCompositeOperation="lighter";for(let i=0;i<2;i++){const x=((t*(i?26:17)*u+i*w*.6)%(w*1.7))-w*.35,bw=(i?90:150)*u;const g=c.createLinearGradient(x,0,x+bw,0);g.addColorStop(0,"rgba(255,230,200,0)");g.addColorStop(.5,"rgba(255,230,200,.055)");g.addColorStop(1,"rgba(255,230,200,0)");c.fillStyle=g;c.save();c.transform(1,0,-.35,1,0,0);c.fillRect(x,0,bw,h);c.restore()}c.restore();
  }
};
// ----- runner -----
function stSize(){const c=ST.cv;if(!c)return;ST.dpr=Math.min(1.5,devicePixelRatio||1);ST.w=innerWidth;ST.h=innerHeight;c.width=Math.round(ST.w*ST.dpr);c.height=Math.round(ST.h*ST.dpr);ST.ctx.setTransform(ST.dpr,0,0,ST.dpr,0,0);if(ST.scene)ST.scene.init(ST.w,ST.h)}
function stLoop(now){
  ST.raf=0;if(!ST.scene||document.hidden)return;
  const playing=document.body.classList.contains("playing"),step=playing?(innerWidth<=700?1500:1000/15):1000/30;
  if(now-ST.last>=step-2){const dt=Math.min(.1,(now-ST.last)/1000||.033);ST.last=now;ST.t+=dt;try{ST.scene.draw(ST.ctx,ST.t,dt,ST.w,ST.h)}catch(e){}}
  if(!matchMedia("(prefers-reduced-motion: reduce)").matches)ST.raf=requestAnimationFrame(stLoop);
}
function stKick(){if(!ST.raf&&ST.scene&&!document.hidden){ST.last=performance.now()-40;ST.raf=requestAnimationFrame(stLoop)}}
document.addEventListener("visibilitychange",stKick);
addEventListener("resize",()=>{clearTimeout(ST.rz);ST.rz=setTimeout(()=>{stSize();stKick()},150)});
// apply a theme key ("" = the normal look)
/* ---------- 달성 보상: 항해(요트 로그라이크) · 블랙홀 · 빅뱅 ----------
   rw-src/rw.js (붙이기: python rw-src/paste.py). 그림은 전부 여기서 도형으로 직접 그린다.
   배경 장면 4개(대항해 범선, 검은 해적선, 블랙홀, 빅뱅) + 이름 등록 + 항해 보상 받기(claim_rogue_rewards). */
// ----- 비, 번개, 너울, 배: 두 바다 장면이 같이 쓴다 -----
function rwBoltPath(x,y0,y1,u){const p=[[x,y0]];let cx=x,cy=y0;while(cy<y1){cy+=rr(14,34)*u;cx+=rr(-24,24)*u;p.push([cx,cy])}return p}
function rwStorm(S,c,dt,w,h,u,o){
  S.bt=(S.bt===undefined?rr(1.5,3):S.bt)-dt;
  if(S.bt<=0){S.bt=rr(o.min,o.max);const x=rr(w*.08,w*.92);S.bolt={p:rwBoltPath(x,o.top,o.bot,u),l:1,br:Math.random()<.65?rwBoltPath(x+rr(-30,30)*u,o.top+(o.bot-o.top)*.4,o.bot*.92,u):null}}
  const b=S.bolt;if(!b||b.l<=0)return 0;b.l-=dt*2.4;const a=Math.max(0,b.l),fl=a>.8||(a>.42&&a<.58)?1:a*.45;
  c.fillStyle=`rgba(${o.col},${.26*fl*o.flash})`;c.fillRect(0,0,w,h);
  c.save();c.lineJoin="round";c.lineCap="round";c.shadowColor=`rgba(${o.col},1)`;c.shadowBlur=18*u;
  for(const [pp,lw] of [[b.p,3.2],[b.br,1.6]]){if(!pp)continue;c.strokeStyle=`rgba(255,255,255,${Math.min(1,a*1.5)})`;c.lineWidth=lw*u;c.beginPath();pp.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.stroke()}
  c.restore();return fl;
}
function rwRain(S,c,dt,w,h,u,n,a,sl){
  if(!S.rn)S.rn=many(n,()=>({x:rr(-w*.25,w*1.05),y:rr(-h,h),v:rr(700,1100),l:rr(10,24)}));
  c.strokeStyle=`rgba(205,228,255,${a})`;c.lineWidth=1.1*u;c.beginPath();
  for(const d of S.rn){d.y+=d.v*u*dt;d.x+=d.v*u*dt*sl;if(d.y>h){d.y=rr(-80,-10);d.x=rr(-w*.3,w*1.05)}c.moveTo(d.x,d.y);c.lineTo(d.x-d.l*u*sl,d.y-d.l*u)}c.stroke();
}
// one swell line; returns y(x) so things can float on it
function rwSwell(c,t,w,h,L,hz,u,pal,rough){
  const y0=hz+h*(.03+L*L*.0125+L*.022),A=(3+L*L*1.5)*u*rough,len=(26+L*14)*u,sp=.8+L*.24,off=L*1.9,pts=[];
  for(let x=-12;x<=w+12;x+=10){const s=Math.sin(x/len-t*sp+off+Math.sin(x/(len*4.3)+L*1.3)*1.1),env=.5+.5*Math.sin(x/(len*5.7)+t*.21+L*2.2),cr=s>0?Math.pow(s,1.8):s*.3;pts.push([x,y0-A*cr*(.35+.65*env)+Math.sin(x/(len*2.9)+t*.3+L*2)*A*.3,s*(.4+.6*env)])}
  const g=c.createLinearGradient(0,y0-A,0,y0+A*1.6+50*u);g.addColorStop(0,pal(L,0));g.addColorStop(.35,pal(L,1));g.addColorStop(1,pal(L,2));
  c.fillStyle=g;c.beginPath();c.moveTo(-12,h);for(const p of pts)c.lineTo(p[0],p[1]);c.lineTo(w+12,h);c.fill();
  c.fillStyle=pal(L,3);for(const p of pts)if(p[2]>.6){c.beginPath();c.ellipse(p[0],p[1]+1.5*u,8*u,(1.1+L*.5)*u*(p[2]-.4)*2,0,0,7);c.fill()}
  return x=>pts[Math.max(0,Math.min(pts.length-1,Math.round((x+12)/10)))][1];
}
// a three-masted ship seen from the side, bow to the right. o: colours, tat (torn sails), lamp, skull
function rwShip(c,x,y,s,tilt,o,t){
  c.save();c.translate(x,y);c.rotate(tilt);c.lineJoin="round";c.lineCap="round";
  const P=(a,b)=>[a*s,b*s];
  // masts and yards
  const M=[[-34,-92,34,3],[2,-112,42,3],[36,-88,32,2]];
  c.strokeStyle=o.mast;c.lineWidth=3*s;c.beginPath();for(const m of M){c.moveTo(m[0]*s,-14*s);c.lineTo(m[0]*s,m[1]*s)}c.moveTo(56*s,-18*s);c.lineTo(104*s,-40*s);c.stroke();
  // rigging
  c.strokeStyle=o.rope;c.lineWidth=.8*s;c.beginPath();for(const m of M){c.moveTo(m[0]*s,m[1]*s);c.lineTo((m[0]-16)*s,-14*s);c.moveTo(m[0]*s,m[1]*s);c.lineTo((m[0]+16)*s,-14*s)}c.moveTo(36*s,-88*s);c.lineTo(104*s,-40*s);c.moveTo(-34*s,-92*s);c.lineTo(-66*s,-32*s);c.stroke();
  // jibs
  const sg=(x0,x1)=>{const g=c.createLinearGradient(x0*s,0,x1*s,0);g.addColorStop(0,o.sail2);g.addColorStop(.6,o.sail);g.addColorStop(1,o.sail2);return g};
  c.fillStyle=sg(40,100);c.beginPath();c.moveTo(...P(40,-84));c.quadraticCurveTo(...P(74,-50),...P(98,-39));c.lineTo(...P(44,-24));c.fill();
  // square sails: a top edge on the yard, a belly blown towards the bow, a bottom edge that is torn when o.tat
  const sail=(mx,top,wd,ht,seed)=>{const b=wd*.2+Math.sin(t*1.3+seed)*wd*.03,l=mx-wd/2,r=mx+wd/2;
    c.fillStyle=sg(l,r+b);c.beginPath();c.moveTo(...P(l,top));c.lineTo(...P(r,top));c.quadraticCurveTo(...P(r+b*1.5,top+ht*.5),...P(r+b*.5,top+ht));
    if(o.tat){const n=7;for(let i=1;i<=n;i++){const k=i/n,xx=r+b*.5-(wd+b*.2)*k,up=((seed*7+i*5)%4)*ht*.11;c.lineTo(...P(xx+wd/n*.5,top+ht-up-ht*.06));c.lineTo(...P(xx,top+ht-(i%2?ht*.02:ht*.16)))}}
    else c.quadraticCurveTo(...P(mx+b,top+ht*.86),...P(l+b*.3,top+ht));
    c.quadraticCurveTo(...P(l+b*.9,top+ht*.5),...P(l,top));c.fill();
    c.strokeStyle=o.mast;c.lineWidth=2*s;c.beginPath();c.moveTo(...P(l-2,top));c.lineTo(...P(r+2,top));c.stroke();
    if(o.cross&&ht>24){c.fillStyle=o.cross;c.fillRect((mx+b*.6-2)*s,(top+ht*.22)*s,4*s,ht*.56*s);c.fillRect((mx+b*.6-ht*.2)*s,(top+ht*.42)*s,ht*.4*s,4*s)}};
  M.forEach((m,i)=>{const top=m[1]+6,n=m[3],H=(-20-top),hs=[.44,.32,.22];let yy=-22;for(let k=0;k<n;k++){const ht=H*hs[k]*(n===2?1.3:1),wd=m[2]*(1-k*.22);sail(m[0],yy-ht,wd,ht-2,i*3+k);yy-=ht}});
  // flags
  const flag=(mx,my,col,len)=>{c.fillStyle=col;c.beginPath();c.moveTo(...P(mx,my));for(let i=0;i<=6;i++)c.lineTo(...P(mx-len*i/6,my+Math.sin(t*5+i*.9)*1.6*i/3));for(let i=6;i>=0;i--)c.lineTo(...P(mx-len*i/6,my+7+Math.sin(t*5+i*.9+.5)*1.6*i/3));c.fill()};
  flag(2,-118,o.flag,22);flag(-34,-97,o.flag2||o.flag,14);
  if(o.skull){c.fillStyle="#e8e8e8";c.beginPath();c.arc(-9*s,-114.5*s,2.3*s,0,7);c.fill();c.fillRect(-10.3*s,-113*s,2.6*s,2.2*s)}
  // hull: high stern castle on the left, the bow sweeping up on the right
  const hg=c.createLinearGradient(0,-34*s,0,18*s);hg.addColorStop(0,o.hull2);hg.addColorStop(1,o.hull);c.fillStyle=hg;
  c.beginPath();c.moveTo(...P(-70,-36));c.lineTo(...P(-40,-36));c.lineTo(...P(-38,-22));c.lineTo(...P(-46,-14));c.lineTo(...P(42,-14));c.quadraticCurveTo(...P(62,-15),...P(80,-26));c.quadraticCurveTo(...P(70,2),...P(52,14));c.quadraticCurveTo(...P(44,18),...P(30,18));c.lineTo(...P(-50,18));c.quadraticCurveTo(...P(-64,10),...P(-70,-36));c.fill();
  c.fillStyle=o.trim;c.fillRect(-72*s,-38*s,34*s,3*s);c.fillRect(-48*s,-15*s,92*s,2.4*s);c.fillRect(-60*s,-2*s,124*s,1.8*s);
  c.fillStyle=o.port;for(let i=0;i<7;i++)c.fillRect((-40+i*13)*s,-9*s,4.5*s,4.5*s);
  c.fillStyle=o.win;for(let i=0;i<3;i++)c.fillRect((-66+i*8)*s,-30*s,4.5*s,5*s);
  if(o.lamp){const g=c.createRadialGradient(-72*s,-44*s,0,-72*s,-44*s,30*s);g.addColorStop(0,"rgba(255,214,120,.95)");g.addColorStop(.25,"rgba(255,170,60,.4)");g.addColorStop(1,"rgba(255,150,40,0)");c.fillStyle=g;c.fillRect(-104*s,-76*s,64*s,64*s);c.fillStyle="#fff2c0";c.beginPath();c.arc(-72*s,-44*s,2.4*s,0,7);c.fill()}
  c.restore();
}
// a tentacle that rises from (x,y), tapers and curls; drawn as overlapping discs
function rwTent(c,x,y,len,th,t,ph,dir,col,lit){
  const n=26;let px=x,py=y,a=-Math.PI/2+dir*.12;
  for(let i=0;i<n;i++){const k=i/n,r=th*(1-k*.86)+1;
    a+=dir*(.035+k*k*.2)+Math.sin(t*1.1+ph+i*.32)*.055*(.4+k);px+=Math.cos(a)*len/n;py+=Math.sin(a)*len/n;
    c.fillStyle=col;c.beginPath();c.arc(px,py,r,0,7);c.fill();
    if(i%2===0){c.fillStyle=lit;c.beginPath();c.arc(px+Math.cos(a+dir*1.5)*r*.62,py+Math.sin(a+dir*1.5)*r*.62,r*.26,0,7);c.fill()}}
}
// ----- 대항해 범선: 소나기가 지나가는 낮 바다를 범선이 가른다 -----
SCENES.galleon={
  init(w,h){
    const u=this.u=uOf(h),R=stRand(1492);this.hz=h*.42;this.rn=null;this.bolt=null;this.bt=undefined;
    this.gl=many(3,()=>({x:rr(0,w),y:rr(h*.1,h*.28),v:rr(20,36),ph:rr(0,6)}));
    this.L=stLayer(w,h,c=>{
      c.fillStyle=skyGrad(c,h,[[0,"#3c5f86"],[.2,"#6f9bbd"],[.34,"#f1d9a6"],[.42,"#ffeccc"],[.421,"#2c88a8"],[1,"#0d3f5c"]]);c.fillRect(0,0,w,h);
      // the sun breaking through on the right
      const sx=w*.74,sy=this.hz-h*.1;let g=c.createRadialGradient(sx,sy,6,sx,sy,300*u);g.addColorStop(0,"rgba(255,250,224,.95)");g.addColorStop(.25,"rgba(255,226,160,.5)");g.addColorStop(1,"rgba(255,210,140,0)");c.fillStyle=g;c.fillRect(0,0,w,this.hz);
      c.save();c.beginPath();c.rect(0,0,w,this.hz);c.clip();c.globalAlpha=.16;c.fillStyle="#fff6d8";for(let i=0;i<6;i++){const a=.55+i*.22;c.beginPath();c.moveTo(sx,sy);c.lineTo(sx+Math.cos(a)*h,sy+Math.sin(a)*h);c.lineTo(sx+Math.cos(a+.07)*h,sy+Math.sin(a+.07)*h);c.fill()}c.restore();
      // fair clouds on the right, a dark squall on the left
      for(let i=0;i<5;i++)stCloud(c,R(w*.45,w),R(h*.06,h*.26),R(50,110)*u,R,"255,244,222","150,160,190");
      for(let i=0;i<8;i++)stCloud(c,R(-w*.05,w*.5),R(h*.02,h*.2),R(80,150)*u,R,"120,134,160","52,62,88");
      // rain hanging under the squall, far away
      for(let i=0;i<30;i++){const x=R(w*.0,w*.42),wd=R(10,34)*u,y0=h*R(.14,.2),g=c.createLinearGradient(0,y0,0,this.hz);g.addColorStop(0,"rgba(62,78,108,0)");g.addColorStop(.3,`rgba(62,78,108,${R(.1,.24)})`);g.addColorStop(1,"rgba(62,78,108,0)");c.fillStyle=g;c.beginPath();c.moveTo(x,y0);c.lineTo(x+wd,y0);c.lineTo(x+wd-w*.07,this.hz);c.lineTo(x-w*.07,this.hz);c.fill()}
      // a far coast with a fort
      {const x=w*.9,y=this.hz;c.fillStyle="#4a6f86";c.beginPath();c.moveTo(x-140*u,y);c.quadraticCurveTo(x-60*u,y-30*u,x,y-22*u);c.quadraticCurveTo(x+60*u,y-36*u,x+150*u,y);c.fill();c.fillStyle="#3c5c72";c.fillRect(x-14*u,y-38*u,20*u,16*u);for(let i=0;i<3;i++)c.fillRect(x-14*u+i*8*u,y-42*u,4*u,4*u)}
    });
  },
  draw(c,t,dt,w,h){
    const u=this.u,hz=this.hz;c.drawImage(this.L,0,0,w,h);
    rwStorm(this,c,dt,w,h,u,{min:5,max:10,top:h*.1,bot:hz,col:"255,246,210",flash:.55});
    if(this.bolt&&this.bolt.l>0&&this.bolt.p[0][0]>w*.5){this.bolt.p.forEach(q=>q[0]*=.45);if(this.bolt.br)this.bolt.br.forEach(q=>q[0]*=.45)}
    for(const g of this.gl){g.x+=g.v*dt;if(g.x>w+40)g.x=-40;const y=g.y+Math.sin(t+g.ph)*8,fl=Math.sin(t*6+g.ph)*5*u;c.strokeStyle="rgba(40,48,70,.8)";c.lineWidth=2*u;c.lineCap="round";c.beginPath();c.moveTo(g.x-11*u,y+fl);c.quadraticCurveTo(g.x-5*u,y-5*u,g.x,y);c.quadraticCurveTo(g.x+5*u,y-5*u,g.x+11*u,y+fl);c.stroke()}
    for(let i=0;i<26;i++){const yy=hz+4+i*i*.5*u,x=w*.74+Math.sin(i*7.1+t*.9)*(14+i*3.4)*u,wd=(24-i*.4)*u*(.6+.4*Math.sin(t*3+i*2.1));if(yy>h)break;c.fillStyle=`rgba(255,244,200,${Math.max(.05,.5-i*.018)})`;c.fillRect(x-wd/2,yy,wd,1.6+i*.05)}
    const pal=(L,k)=>k===3?`rgba(255,255,255,${.5+L*.05})`:`hsl(${186+L*3+k*6},${56+L*2}%,${[58,42,24][k]-L*3}%)`;
    const sm=w<700,sx=w*(sm?.6:.58),sc=u*(sm?1.05:1.9);let fy=null;
    for(let L=0;L<7;L++){const f=rwSwell(c,t,w,h,L,hz,u,pal,1);
      // a second ship far away
      if(L===0){const bx=((t*7)%(w+200))-100;rwShip(c,bx,f(bx)+3*u,u*.26,Math.sin(t*.9)*.03,this.O,t)}
      if(L===3){const y=f(sx),tl=(f(sx+40*u)-f(sx-40*u))/(80*u)*.5;rwShip(c,sx,y+6*sc,sc,tl+Math.sin(t*.8)*.02,this.O,t);
        // bow wave
        c.fillStyle="rgba(255,255,255,.8)";for(let k=0;k<7;k++){c.beginPath();c.ellipse(sx+(62+k*6)*sc+Math.sin(t*4+k)*2,y+(12-k*.6)*sc,(9-k)*sc,(3.2-k*.3)*sc,0,0,7);c.fill()}}}
    rwRain(this,c,dt,w,h,u,Math.round(90*area(w,h)),.3,.28);
  },
  O:{hull:"#4a2c18",hull2:"#7a4a26",trim:"#e3b54a",port:"#22140a",win:"#ffe08a",mast:"#3a2414",rope:"rgba(50,34,20,.6)",sail:"#fff6e2",sail2:"#d8c7a2",flag:"#c8323e",flag2:"#e3b54a",cross:"rgba(200,50,62,.75)"}
};
// ----- 검은 해적선: 폭풍우 치는 밤바다, 번개, 크라켄 -----
SCENES.pirate={
  init(w,h){
    const u=this.u=uOf(h),R=stRand(1717);this.hz=h*.4;this.rn=null;this.bolt=null;this.bt=undefined;this.fl=0;
    this.L=stLayer(w,h,c=>{
      c.fillStyle=skyGrad(c,h,[[0,"#05070f"],[.2,"#0d1424"],[.34,"#1c2a3e"],[.4,"#2c4052"],[.401,"#12303e"],[1,"#03080e"]]);c.fillRect(0,0,w,h);
      // the moon behind torn clouds
      const mx=w*.24,my=h*.14;let g=c.createRadialGradient(mx,my,4,mx,my,190*u);g.addColorStop(0,"rgba(214,230,255,.75)");g.addColorStop(.2,"rgba(150,180,230,.3)");g.addColorStop(1,"rgba(120,150,210,0)");c.fillStyle=g;c.fillRect(0,0,w,this.hz);
      c.fillStyle="#e4ecff";c.beginPath();c.arc(mx,my,26*u,0,7);c.fill();c.fillStyle="rgba(150,170,210,.5)";for(const q of[[-8,-6,6],[9,4,4],[-2,10,3]]){c.beginPath();c.arc(mx+q[0]*u,my+q[1]*u,q[2]*u,0,7);c.fill()}
      for(let i=0;i<16;i++)stCloud(c,R(-w*.05,w*1.05),R(h*.0,h*.27),R(80,170)*u,R,"62,74,100","10,14,26");
      // jagged rocks on the horizon
      c.fillStyle="#070b14";for(const q of[[.06,60],[.12,34],[.93,74],[.87,40]]){const x=w*q[0],s=q[1]*u;c.beginPath();c.moveTo(x-s*.7,this.hz+2);c.lineTo(x-s*.2,this.hz-s*.6);c.lineTo(x,this.hz-s);c.lineTo(x+s*.25,this.hz-s*.5);c.lineTo(x+s*.7,this.hz+2);c.fill()}
    });
  },
  draw(c,t,dt,w,h){
    const u=this.u,hz=this.hz;c.drawImage(this.L,0,0,w,h);
    const fl=rwStorm(this,c,dt,w,h,u,{min:2.6,max:6.5,top:0,bot:hz+h*.04,col:"200,220,255",flash:1});this.fl=fl;
    // the moon's path on the water
    for(let i=0;i<22;i++){const yy=hz+4+i*i*.55*u,x=w*.24+Math.sin(i*7.1+t*.9)*(12+i*3)*u,wd=(20-i*.4)*u*(.6+.4*Math.sin(t*3+i*2.1));if(yy>h)break;c.fillStyle=`rgba(190,214,255,${Math.max(.04,.34-i*.014)})`;c.fillRect(x-wd/2,yy,wd,1.6)}
    const k=fl*.22,pal=(L,i)=>i===3?`rgba(220,236,255,${.42+L*.05+k})`:`hsl(${200+L*2+i*5},${40+L*2}%,${[30,17,6][i]-L*1.6+fl*10}%)`;
    const sm=w<700,sx=w*(sm?.4:.36),sc=u*(sm?1.05:1.9),kx=w*(sm?.8:.76);
    const TC="#3a1746",TL="rgba(214,150,235,.75)";
    for(let L=0;L<7;L++){const f=rwSwell(c,t,w,h,L,hz,u,pal,1.45);
      if(L===1){ // the kraken's head: a dark dome with two burning eyes, far off
        const y=f(kx)+6*u,s=u*(sm?.8:1.25),bob=Math.sin(t*.7)*4*u;c.fillStyle="#2a1034";c.beginPath();c.ellipse(kx,y+bob,46*s,40*s,0,Math.PI,0);c.fill();c.fillStyle="#3d1a4c";c.beginPath();c.ellipse(kx-10*s,y+bob-18*s,22*s,14*s,-.3,0,7);c.fill();
        const bl=Math.sin(t*.9)>.96?.1:1;for(const dx of[-17,17]){const g=c.createRadialGradient(kx+dx*s,y+bob-12*s,0,kx+dx*s,y+bob-12*s,16*s);g.addColorStop(0,"rgba(255,230,120,1)");g.addColorStop(.3,"rgba(255,120,30,.7)");g.addColorStop(1,"rgba(255,80,20,0)");c.fillStyle=g;c.fillRect(kx+dx*s-16*s,y+bob-28*s,32*s,32*s);c.fillStyle="#1a0508";c.beginPath();c.ellipse(kx+dx*s,y+bob-12*s,1.6*s,5*s*bl,0,0,7);c.fill()}
        rwTent(c,kx-70*s,y+8*u,120*s,9*s,t,1,-1,TC,TL);rwTent(c,kx+74*s,y+8*u,130*s,9*s,t,2.4,1,TC,TL)}
      if(L===2){const y=f(sx),tl=(f(sx+40*u)-f(sx-40*u))/(80*u)*.6;rwShip(c,sx,y+7*sc,sc,tl+Math.sin(t*.9)*.035,this.O,t);
        c.fillStyle="rgba(230,240,255,.7)";for(let i=0;i<7;i++){c.beginPath();c.ellipse(sx+(62+i*6)*sc+Math.sin(t*4+i)*2,y+(13-i*.6)*sc,(9-i)*sc,(3.2-i*.3)*sc,0,0,7);c.fill()}}
      if(L===3){const s=u*(sm?.9:1.5);rwTent(c,kx-10*s,f(kx)+14*u,170*s,13*s,t,.3,-1,TC,TL);rwTent(c,kx+96*s,f(kx+96*s)+14*u,150*s,12*s,t,3.1,1,TC,TL)}
      if(L===5){const s=u*(sm?1:1.7);rwTent(c,w*(sm?.08:.1),f(w*.1)+18*u,150*s,15*s,t,4.4,1,"#2c1036",TL);if(!sm)rwTent(c,w*.93,f(w*.93)+18*u,170*s,16*s,t,5.2,-1,"#2c1036",TL)}}
    rwRain(this,c,dt,w,h,u,Math.round(210*area(w,h)),.42,.42);
    // spray blown off the crests
    c.fillStyle="rgba(210,228,255,.1)";c.fillRect(0,hz-6*u,w,h-hz+6*u);
  },
  O:{hull:"#07070a",hull2:"#1c1a1e",trim:"#5a4a2a",port:"#b23a1e",win:"#ffb84a",mast:"#0a0a0c",rope:"rgba(10,10,14,.7)",sail:"#2a2c33",sail2:"#0d0e12",flag:"#0a0a0c",tat:1,lamp:1,skull:1}
};
// ----- 블랙홀: 검은 그림자, 그 둘레로 휘어 도는 빛의 고리, 가로지르는 원반 -----
SCENES.blackhole={
  init(w,h){
    const u=this.u=uOf(h),R=stRand(2015),sm=w<700;this.cx=w*.5;this.cy=h*(sm?.36:.42);this.R=Math.min(w,h)*(sm?.15:.125);
    this.st=many(Math.round(46*area(w,h)),()=>({a:rr(0,6.28),r:rr(1.6,7),v:rr(.03,.09),s:rr(.6,1.6)}));
    this.bl=many(90,i=>({a:rr(0,6.28),f:rr(1.25,4.3),s:rr(.5,1.4),l:rr(.25,.8),hot:Math.random()}));
    this.L=stLayer(w,h,c=>{
      c.fillStyle="#020207";c.fillRect(0,0,w,h);
      for(let i=0;i<14;i++){const x=R(0,w),y=R(0,h),r=R(120,340)*u,g=c.createRadialGradient(x,y,0,x,y,r),col=["60,40,110","30,50,110","90,40,60","20,60,80"][i%4];g.addColorStop(0,`rgba(${col},.2)`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
      for(let i=0;i<Math.round(900*area(w,h));i++){c.fillStyle=`rgba(255,255,255,${R(.12,.8)})`;const s=R(.5,1.5);c.fillRect(R(0,w),R(0,h),s,s)}
      for(let i=0;i<26;i++){const x=R(0,w),y=R(0,h),r=R(1.2,2.4)*u;c.fillStyle=["#cfe0ff","#ffe9c4","#ffffff"][i%3];c.beginPath();c.arc(x,y,r,0,7);c.fill()}
    });
  },
  draw(c,t,dt,w,h){
    const u=this.u,cx=this.cx,cy=this.cy,R=this.R,dy=cy+R*.1,RY=.105;c.drawImage(this.L,0,0,w,h);
    // stars pulled slowly round and inward
    c.fillStyle="rgba(255,244,220,.85)";for(const s of this.st){s.a+=s.v*dt*(8/(s.r*s.r));s.r-=dt*.012;if(s.r<1.5){s.r=rr(5,7);s.a=rr(0,6.28)}const x=cx+Math.cos(s.a)*s.r*R,y=cy+Math.sin(s.a)*s.r*R*.62;c.globalAlpha=Math.min(1,(s.r-1.5)*.5);c.fillRect(x,y,s.s*u,s.s*u)}c.globalAlpha=1;
    // the wide glow
    let g=c.createRadialGradient(cx,cy,R*.9,cx,cy,R*4.4);g.addColorStop(0,"rgba(255,150,50,.34)");g.addColorStop(.4,"rgba(255,96,20,.1)");g.addColorStop(1,"rgba(255,80,10,0)");c.fillStyle=g;c.fillRect(cx-R*4.5,cy-R*4.5,R*9,R*9);
    const disk=(front)=>{c.save();if(front){c.beginPath();c.rect(cx-R*6,dy,R*12,R*2);c.clip()}
      const dg=c.createLinearGradient(cx-R*4.6,0,cx+R*4.6,0);dg.addColorStop(0,"rgba(255,90,0,0)");dg.addColorStop(.14,"rgba(255,130,30,.75)");dg.addColorStop(.36,"rgba(255,226,160,1)");dg.addColorStop(.47,"rgba(255,255,255,1)");dg.addColorStop(.62,"rgba(255,196,110,.95)");dg.addColorStop(.86,"rgba(255,110,24,.6)");dg.addColorStop(1,"rgba(255,90,0,0)");
      c.shadowColor="rgba(255,150,50,.9)";c.shadowBlur=16*u;c.fillStyle=dg;c.beginPath();c.ellipse(cx,dy,R*4.6,R*4.6*RY,0,0,7);c.ellipse(cx,dy,R*1.12,R*1.12*RY*.5,0,0,7,true);c.fill("evenodd");c.shadowBlur=0;
      // brighter knots streaming round the disk; the side coming towards us (left) is brighter
      for(const b of this.bl){const s=Math.sin(b.a);if((s>0)!==front)continue;const co=Math.cos(b.a),x=cx+co*b.f*R,y=dy+s*b.f*R*RY,al=(.3+.5*b.hot)*(1-co*.45)*(1-(b.f-1.25)/3.4);c.fillStyle=b.hot>.6?`rgba(255,255,255,${al})`:`rgba(255,214,150,${al})`;c.beginPath();c.ellipse(x,y,R*b.l*.5*Math.abs(s)+R*b.l*.12,1.3*u*b.s,0,0,7);c.fill()}
      c.restore()};
    for(const b of this.bl)b.a+=dt*.9/Math.pow(b.f,1.5);
    disk(false);
    // the far side of the disk, bent up and over (and under) the shadow: the ring of light
    c.save();c.shadowColor="rgba(255,160,60,1)";c.shadowBlur=22*u;
    g=c.createRadialGradient(cx,cy,R*.98,cx,cy,R*1.72);g.addColorStop(0,"rgba(255,255,255,1)");g.addColorStop(.16,"rgba(255,238,186,1)");g.addColorStop(.44,"rgba(255,160,60,.82)");g.addColorStop(.8,"rgba(255,96,16,.22)");g.addColorStop(1,"rgba(255,80,10,0)");
    c.fillStyle=g;c.beginPath();c.ellipse(cx,cy,R*1.72,R*1.64,0,0,7);c.fill();c.restore();
    // a shimmer running round the ring
    c.save();c.lineCap="round";for(let i=0;i<3;i++){const a=t*(.5+i*.17)+i*2.1;c.strokeStyle=`rgba(255,255,255,${.3+.2*Math.sin(t*1.7+i)})`;c.lineWidth=(2.4-i*.5)*u;c.beginPath();c.ellipse(cx,cy,R*(1.14+i*.09),R*(1.11+i*.085),0,a,a+1.1);c.stroke()}c.restore();
    // the shadow, and the thin ring of light right at its edge
    c.fillStyle="#000";c.beginPath();c.arc(cx,cy,R,0,7);c.fill();
    c.strokeStyle="rgba(255,244,214,.95)";c.lineWidth=1.6*u;c.beginPath();c.arc(cx,cy,R*1.012,0,7);c.stroke();
    disk(true);
  }
};
// ----- 빅뱅: 공간 전체가 생겨나 늘어난다. 금빛 격자가 계속 벌어지고 그 위의 은하들이 서로 멀어진다 (가운데 별 없음) -----
const bbMottle=(w,h,seed,cols,n)=>stLayer(w,h,c=>{const R=stRand(seed);for(let i=0;i<n;i++){const x=R(0,w),y=R(0,h),r=R(.03,.11)*Math.max(w,h),col=cols[Math.floor(R(0,cols.length))],g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${col},${R(.10,.26)})`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}});
const bbGal=(S,hue)=>stLayer(S,S,c=>{c.translate(S/2,S/2);c.scale(1,.5);const g=c.createRadialGradient(0,0,0,0,0,S/2);g.addColorStop(0,`hsla(${hue},100%,94%,.95)`);g.addColorStop(.25,`hsla(${hue},95%,70%,.4)`);g.addColorStop(1,`hsla(${hue},90%,55%,0)`);c.fillStyle=g;c.fillRect(-S/2,-S/2,S,S);c.strokeStyle=`hsla(${hue},100%,86%,.55)`;c.lineWidth=Math.max(1,S*.03);for(let arm=0;arm<2;arm++){c.beginPath();for(let i=0;i<16;i++){const a=arm*Math.PI+i*.33,r=S*(.05+i*.027);c.lineTo(Math.cos(a)*r,Math.sin(a)*r)}c.stroke()}});
const bbHash=(a,b)=>{let x=Math.imul(a*73856093^b*19349663,2654435761)>>>0;x^=x>>>15;x=Math.imul(x,2246822519)>>>0;x^=x>>>13;return(x>>>0)/4294967296};
SCENES.bigbang={
  init(w,h){const u=this.u=uOf(h);this.sp=Math.max(w,h)/9;
    this.L=stLayer(w,h,c=>{const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,"#4a2203");g.addColorStop(.45,"#1f0d03");g.addColorStop(1,"#070302");c.fillStyle=g;c.fillRect(0,0,w,h);
      c.globalAlpha=.45;c.drawImage(bbMottle(w,h,71,["255,190,90","255,140,50","230,100,40","255,225,160"],26),0,0);c.globalAlpha=1;
      c.globalAlpha=.26;c.drawImage(bbMottle(w,h,93,["200,110,255","110,170,255","255,120,190"],16),0,0);c.globalAlpha=1;   // cooler clouds in the warm glow: depth, so the scene is not one flat brown
      {const g2=c.createRadialGradient(w*.12,h*.1,0,w*.12,h*.1,Math.max(w,h)*.9);g2.addColorStop(0,"rgba(255,214,140,.34)");g2.addColorStop(.4,"rgba(255,150,60,.10)");g2.addColorStop(1,"rgba(255,120,40,0)");c.fillStyle=g2;c.fillRect(0,0,w,h)}
      const R=stRand(72);for(let i=0;i<Math.round(520*area(w,h));i++){c.fillStyle=`rgba(255,235,190,${R(.12,.7)})`;const s=R(.5,1.3);c.fillRect(R(0,w),R(0,h),s,s)}});
    this.gal=[40,26,50,16].map(hh=>bbGal(Math.round(96*u),hh))},
  draw(c,t,dt,w,h){const u=this.u,cx=w/2,cy=h/2,f=(t/16)%1,s=Math.pow(2,f),sp=this.sp*s;c.drawImage(this.L,0,0,w,h);
    c.save();c.globalCompositeOperation="lighter";
    // the light that fills all of space at once: a slow warm breath, no centre
    c.fillStyle=`rgba(255,200,120,${.05+.035*Math.sin(t*.4)})`;c.fillRect(0,0,w,h);
    // the grid of space, stretching; new lines fade in between the old ones
    const nx=Math.ceil(w/2/sp)+1,ny=Math.ceil(h/2/sp)+1;c.lineWidth=1.2*u;
    for(let k=-nx;k<=nx;k++){const a=(k&1?f:1)*.34;c.strokeStyle=`rgba(255,205,120,${a})`;c.beginPath();c.moveTo(cx+k*sp,0);c.lineTo(cx+k*sp,h);c.stroke()}
    for(let j=-ny;j<=ny;j++){const a=(j&1?f:1)*.34;c.strokeStyle=`rgba(255,205,120,${a})`;c.beginPath();c.moveTo(0,cy+j*sp);c.lineTo(w,cy+j*sp);c.stroke()}
    // galaxies ride on the grid and drift apart with it
    for(let k=-nx;k<=nx;k++)for(let j=-ny;j<=ny;j++){if(!k&&!j)continue;let a=k,b=j;while(!(a&1)&&!(b&1)){a>>=1;b>>=1}const hv=bbHash(a,b);if(hv>.5)continue;
      const al=((k&1)||(j&1))?f:1,x=cx+(k+(bbHash(a+7,b)-.5)*.5)*sp,y=cy+(j+(bbHash(a,b+7)-.5)*.5)*sp,im=this.gal[Math.floor(hv*13.3)%4],S=im.width/ST.dpr*(.95+bbHash(a+3,b+3)*1.0);
      c.globalAlpha=al*(.88+.12*Math.sin(t*1.3+hv*40));c.save();c.translate(x,y);c.rotate(hv*20+t*.05);c.drawImage(im,-S/2,-S/2,S,S);c.restore()}
    c.globalAlpha=1;c.restore()}};
// ----- 이름 등록 -----
Object.assign(SITE_TH,{galleon:{n:"대항해 범선",scene:"galleon",bgm:"voyage"},pirate:{n:"검은 해적선",scene:"pirate",bgm:"blackflag"},blackhole:{n:"블랙홀",scene:"blackhole",bgm:"horizon"},bigbang:{n:"빅뱅",scene:"bigbang",bgm:"genesis"}});
function g3wGlow(c,x,y,r,col,a){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${col},${a})`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
// a hanging lamp: cord, shade, warm pool of light under it
function g3wLamp(c,x,y,u,s,shade){c.strokeStyle="rgba(20,14,10,.8)";c.lineWidth=1.4*u;c.beginPath();c.moveTo(x,0);c.lineTo(x,y-14*u*s);c.stroke();
  c.fillStyle=shade;c.beginPath();c.moveTo(x-30*u*s,y);c.quadraticCurveTo(x,y-26*u*s,x+30*u*s,y);c.closePath();c.fill();c.fillStyle="#ffe7b0";c.beginPath();c.ellipse(x,y,22*u*s,4*u*s,0,0,7);c.fill()}

// ----- 다트: 선술집의 밤. 벽돌 벽, 과녁, 등불 셋이 천천히 숨 쉼, 창밖에 눈 -----
SCENES.g3pub={
  init(w,h){const u=this.u=uOf(h),R=stRand(180),nar=w<700;this.bx=w*(nar?.5:.66);this.by=h*.42;this.br=(nar?84:118)*u;
    this.lamps=[w*.16,w*.5,w*.84].map((x,i)=>({x,y:h*.16+i%2*14*u,ph:i*2.1}));
    this.sn=many(Math.round(40*area(w,h)),()=>({x:rr(0,1),y:rr(0,1),v:rr(.03,.07),s:rr(1,2.4)}));
    this.wx=w*(nar?.08:.12);this.wy=h*.3;this.ww=(nar?90:150)*u;this.wh=(nar?120:170)*u;
    this.L=stLayer(w,h,c=>{
      c.fillStyle="#3a1f17";c.fillRect(0,0,w,h);
      // bricks
      const bw=46*u,bh=20*u;for(let y=0,r=0;y<h*.78;y+=bh,r++)for(let x=-(r%2)*bw/2;x<w;x+=bw){const k=R(.75,1.1);c.fillStyle=`rgb(${92*k|0},${46*k|0},${32*k|0})`;c.fillRect(x+1.2*u,y+1.2*u,bw-2.4*u,bh-2.4*u)}
      // window with the night outside
      c.fillStyle="#0e1630";c.fillRect(this.wx,this.wy,this.ww,this.wh);c.strokeStyle="#5a3520";c.lineWidth=7*u;c.strokeRect(this.wx,this.wy,this.ww,this.wh);c.lineWidth=3*u;c.beginPath();c.moveTo(this.wx+this.ww/2,this.wy);c.lineTo(this.wx+this.ww/2,this.wy+this.wh);c.moveTo(this.wx,this.wy+this.wh/2);c.lineTo(this.wx+this.ww,this.wy+this.wh/2);c.stroke();
      // the board: cabinet, rings and wedges drawn plainly
      const bx=this.bx,by=this.by,br=this.br;c.fillStyle="#2a160d";c.fillRect(bx-br*1.45,by-br*1.35,br*2.9,br*2.7);c.fillStyle="#140b07";c.beginPath();c.arc(bx,by,br*1.12,0,7);c.fill();
      for(let i=0;i<20;i++){const a0=(i-.5)*Math.PI/10-Math.PI/2,a1=a0+Math.PI/10;for(const[r0,r1,ca,cb]of[[.1,.58,"#f1e3c2","#1b1410"],[.58,.64,"#2f7d4a","#b8322b"],[.64,.94,"#f1e3c2","#1b1410"],[.94,1,"#2f7d4a","#b8322b"]]){c.fillStyle=i%2?ca:cb;c.beginPath();c.arc(bx,by,br*r1,a0,a1);c.arc(bx,by,br*r0,a1,a0,true);c.fill()}}
      c.fillStyle="#2f7d4a";c.beginPath();c.arc(bx,by,br*.1,0,7);c.fill();c.fillStyle="#b8322b";c.beginPath();c.arc(bx,by,br*.045,0,7);c.fill();
      // three darts in the board
      for(const[dx,dy,a]of[[.05,-.12,-.5],[-.3,.22,-.7],[.4,.05,-.35]]){const x=bx+dx*br,y=by+dy*br;c.strokeStyle="#c9ced6";c.lineWidth=2*u;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*30*u,y+Math.sin(a)*30*u);c.stroke();c.fillStyle="#d84a3a";c.beginPath();c.moveTo(x+Math.cos(a)*30*u,y+Math.sin(a)*30*u);c.lineTo(x+Math.cos(a-.5)*44*u,y+Math.sin(a-.5)*44*u);c.lineTo(x+Math.cos(a+.3)*46*u,y+Math.sin(a+.3)*46*u);c.fill()}
      // bar counter at the bottom
      let g=c.createLinearGradient(0,h*.78,0,h);g.addColorStop(0,"#6b3a1e");g.addColorStop(.08,"#4a2512");g.addColorStop(1,"#1e0e07");c.fillStyle=g;c.fillRect(0,h*.78,w,h*.22);c.fillStyle="rgba(255,210,150,.18)";c.fillRect(0,h*.78,w,2*u);
      // glasses on the counter
      for(let i=0;i<5;i++){const x=R(w*.05,w*.95),y=h*.78;c.fillStyle="rgba(255,200,90,.55)";c.fillRect(x-7*u,y-24*u,14*u,22*u);c.fillStyle="rgba(255,250,230,.7)";c.fillRect(x-7*u,y-27*u,14*u,4*u)}
    });},
  draw(c,t,dt,w,h){const u=this.u;c.drawImage(this.L,0,0,w,h);
    // slow snow in the window
    c.save();c.beginPath();c.rect(this.wx,this.wy,this.ww,this.wh);c.clip();c.fillStyle="rgba(235,240,255,.8)";
    for(const s of this.sn){s.y+=s.v*dt;if(s.y>1)s.y-=1;const x=this.wx+((s.x+Math.sin(t*.4+s.y*6)*.03)%1)*this.ww,y=this.wy+s.y*this.wh;c.beginPath();c.arc(x,y,s.s*u,0,7);c.fill()}c.restore();
    // lamps: a warm pool that breathes very slowly (no flicker)
    for(const L of this.lamps){const b=.85+.15*Math.sin(t*.5+L.ph);g3wGlow(c,L.x,L.y+60*u,220*u,"255,190,110",.22*b);g3wLamp(c,L.x,L.y,u,1,"#7a3b1f")}
    g3wGlow(c,this.bx,this.by,this.br*1.6,"255,200,140",.08);
  }};

// ----- 볼링: 달밤 볼링장. 레인 셋이 멀리 이어지고, 레인 불빛이 천천히 흘러감, 창밖 달 -----
SCENES.g3alley={
  init(w,h){const u=this.u=uOf(h),R=stRand(300);this.vx=w*.5;this.vy=h*.36;
    this.L=stLayer(w,h,c=>{
      let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,"#160f33");g.addColorStop(.36,"#3b2a6b");g.addColorStop(.37,"#20183f");g.addColorStop(1,"#0b0818");c.fillStyle=g;c.fillRect(0,0,w,h);
      // moon and stars over the pin deck
      for(let i=0;i<80;i++){c.fillStyle=`rgba(255,255,255,${R(.2,.7)})`;c.fillRect(R(0,w),R(0,h*.3),1.4*u,1.4*u)}
      c.fillStyle="#ffe9b8";c.beginPath();c.arc(w*.8,h*.12,24*u,0,7);c.fill();
      // hills on the masking panel
      for(const[yy,col]of[[h*.3,"#3a2b66"],[h*.33,"#241c48"]]){c.fillStyle=col;c.beginPath();c.moveTo(0,h*.37);for(let x=0;x<=w;x+=8*u)c.lineTo(x,yy+Math.sin(x*.01/u+yy)*8*u);c.lineTo(w,h*.37);c.fill()}
      // three lanes in perspective
      const vx=this.vx,vy=this.vy;for(let k=-1;k<=1;k++){const tw=w*.07,bw=w*.34,x0=vx+k*tw*1.4,x1=vx+k*bw*1.25;
        g=c.createLinearGradient(0,vy,0,h);g.addColorStop(0,"#8a6a44");g.addColorStop(1,"#d9a868");c.fillStyle=g;c.beginPath();c.moveTo(x0-tw/2,vy);c.lineTo(x0+tw/2,vy);c.lineTo(x1+bw/2,h);c.lineTo(x1-bw/2,h);c.fill();
        c.strokeStyle="rgba(90,53,23,.35)";c.lineWidth=1;for(let i=1;i<14;i++){const f=i/14;c.beginPath();c.moveTo(x0-tw/2+tw*f,vy);c.lineTo(x1-bw/2+bw*f,h);c.stroke()}
        // arrows
        c.fillStyle="#5a3517";for(let i=-3;i<=3;i++){const f=.62,ax=(x0+(x1-x0)*f)+i*bw*(.1+.9*f)*.11,ay=vy+(h-vy)*f;c.beginPath();c.moveTo(ax,ay-10*u);c.lineTo(ax+3*u,ay);c.lineTo(ax-3*u,ay);c.fill()}
        // pins far away
        for(let r=0;r<4;r++)for(let i=0;i<=r;i++){const px=x0+(i-r/2)*tw*.18,py=vy-2*u-r*2.2*u;c.fillStyle="#f6f3ea";c.fillRect(px-1.6*u,py-7*u,3.2*u,7*u);c.fillStyle="#c8322b";c.fillRect(px-1.6*u,py-5.5*u,3.2*u,1*u)}
        // gutters
        c.fillStyle="#2a2c38";for(const s of[-1,1]){c.beginPath();c.moveTo(x0+s*tw/2,vy);c.lineTo(x0+s*tw*.62,vy);c.lineTo(x1+s*bw*.62,h);c.lineTo(x1+s*bw/2,h);c.fill()}}
    });},
  draw(c,t,dt,w,h){const u=this.u;c.drawImage(this.L,0,0,w,h);
    // soft bands of light gliding down the lanes toward the pins, then a calm glow on the pins
    c.save();c.globalCompositeOperation="lighter";for(let k=-1;k<=1;k++){const f=((t*.12+k*.33)%1+1)%1,y=h-(h-this.vy)*f,x=this.vx+k*(w*.34*1.25*(1-f)+w*.07*1.4*f),r=(80*(1-f)+16*f)*u;g3wGlow(c,x,y,r,"160,140,255",.14*(1-f*.6))}
    g3wGlow(c,this.vx,this.vy,w*.3,"255,120,180",.06+.03*Math.sin(t*.4));c.restore();
  }};

// ----- 골프: 바람 언덕. 겹친 언덕, 깃발이 바람에 흔들리고 구름이 흘러감 -----
SCENES.g3hill={
  init(w,h){const u=this.u=uOf(h),R=stRand(918);this.cl=many(6,()=>({x:rr(0,w),y:rr(h*.06,h*.3),s:rr(.7,1.4),v:rr(6,14)}));this.fx=w*.68;this.fy=h*.56;
    this.L=stLayer(w,h,c=>{
      let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,"#3f97e0");g.addColorStop(.5,"#d8efff");g.addColorStop(.5,"#9bd36a");g.addColorStop(1,"#4e8a3c");c.fillStyle=g;c.fillRect(0,0,w,h);
      const hill=(y,amp,col,ph)=>{c.fillStyle=col;c.beginPath();c.moveTo(0,h);for(let x=0;x<=w;x+=6*u)c.lineTo(x,y+Math.sin(x/w*3.2+ph)*amp*u+Math.sin(x/w*7+ph*2)*amp*.3*u);c.lineTo(w,h);c.fill()};
      hill(h*.46,18,"#9cc7a0",0);hill(h*.52,22,"#7fbf5e",1.3);
      // fairway band and the green with the flag
      hill(h*.6,16,"#6aab46",2.4);c.fillStyle="#92d868";c.beginPath();c.ellipse(this.fx,this.fy+8*u,80*u,18*u,0,0,7);c.fill();c.fillStyle="#1d2a14";c.beginPath();c.ellipse(this.fx,this.fy+8*u,5*u,2*u,0,0,7);c.fill();
      // sand bunker and pond
      c.fillStyle="#ecdcaa";c.beginPath();c.ellipse(this.fx-130*u,this.fy+40*u,46*u,12*u,0,0,7);c.fill();c.fillStyle="#2f88bd";c.beginPath();c.ellipse(w*.22,h*.74,90*u,20*u,0,0,7);c.fill();
      hill(h*.78,12,"#4e8a3c",4);
      // a few round trees
      for(let i=0;i<9;i++){const x=R(0,w),y=h*R(.48,.6),r=R(10,20)*u;c.fillStyle="#2f6b33";c.beginPath();c.arc(x,y-r,r,0,7);c.fill();c.fillStyle="#3c7d3a";c.beginPath();c.arc(x-r*.3,y-r*1.2,r*.6,0,7);c.fill()}
    });},
  draw(c,t,dt,w,h){const u=this.u;
    // clouds sit behind the hills, so draw sky first: the base layer already has the sky; clouds go on top but only above the horizon
    c.drawImage(this.L,0,0,w,h);c.save();c.beginPath();c.rect(0,0,w,h*.46);c.clip();
    for(const k of this.cl){k.x+=k.v*dt;if(k.x>w+120*u)k.x=-120*u;for(let i=0;i<4;i++)g3wGlow(c,k.x+(i-1.5)*30*u*k.s,k.y+Math.sin(i*1.7)*6*u,40*u*k.s,"255,255,255",.55)}c.restore();
    // flag on the pin, waving slowly
    const x=this.fx,y=this.fy+8*u;c.strokeStyle="#f2f2f2";c.lineWidth=2*u;c.beginPath();c.moveTo(x,y);c.lineTo(x,y-70*u);c.stroke();
    c.fillStyle="#e8604c";c.beginPath();c.moveTo(x,y-70*u);for(let i=0;i<=10;i++){const f=i/10;c.lineTo(x+f*34*u,y-70*u+Math.sin(t*2.2-f*4)*3*u*f)}for(let i=10;i>=0;i--){const f=i/10;c.lineTo(x+f*34*u,y-52*u+Math.sin(t*2.2-f*4)*3*u*f-f*4*u)}c.fill();
  }};

// ----- 포켓볼: 늦은 당구장. 초록 천 위 낮은 등 하나, 공 몇 개, 연기가 천천히 피어오름 -----
SCENES.g3pool={
  init(w,h){const u=this.u=uOf(h),R=stRand(808),nar=w<700;this.cx=w*.5;this.cy=h*.62;this.tw=(nar?.92:.7)*w;this.th=this.tw*.34;
    this.sm=many(9,(i)=>({k:i/9,o:rr(-1,1),s:rr(.7,1.3)}));
    this.L=stLayer(w,h,c=>{
      c.fillStyle="#120c0a";c.fillRect(0,0,w,h);
      // wood panel wall
      for(let x=0;x<w;x+=60*u){c.fillStyle=`rgb(${38+R(0,10)|0},${24+R(0,6)|0},${18})`;c.fillRect(x+2*u,0,56*u,h*.5)}
      const cx=this.cx,cy=this.cy,tw=this.tw,th=this.th;
      // table: rail, cloth, pockets, a few balls
      c.fillStyle="#3a2112";c.beginPath();c.ellipse(cx,cy,tw/2+26*u,th/2+20*u,0,0,7);c.fill();
      c.fillStyle="#5a331c";c.fillRect(cx-tw/2-14*u,cy-th/2-14*u,tw+28*u,th+28*u);
      let g=c.createRadialGradient(cx,cy,0,cx,cy,tw*.6);g.addColorStop(0,"#2a9a68");g.addColorStop(1,"#155a3c");c.fillStyle=g;c.fillRect(cx-tw/2,cy-th/2,tw,th);
      c.fillStyle="#0a0806";for(const px of[-1,0,1])for(const py of[-1,1]){c.beginPath();c.arc(cx+px*tw/2,cy+py*th/2,9*u,0,7);c.fill()}
      const BC=["#f4f1e6","#f0c02c","#2456b8","#d2312c","#5c3a92","#ee7b22","#1d1d20"];
      for(let i=0;i<7;i++){const x=cx+R(-.4,.4)*tw,y=cy+R(-.35,.35)*th,r=7*u;c.fillStyle="rgba(0,0,0,.35)";c.beginPath();c.ellipse(x+2*u,y+3*u,r,r*.6,0,0,7);c.fill();c.fillStyle=BC[i];c.beginPath();c.arc(x,y,r,0,7);c.fill();c.fillStyle="rgba(255,255,255,.5)";c.beginPath();c.arc(x-2.5*u,y-2.5*u,2*u,0,7);c.fill()}
      // cue lying across the rail
      c.strokeStyle="#e3c796";c.lineWidth=4*u;c.lineCap="round";c.beginPath();c.moveTo(cx-tw*.45,cy+th/2+30*u);c.lineTo(cx+tw*.1,cy+th/2+6*u);c.stroke();c.strokeStyle="#6b3a1e";c.lineWidth=6*u;c.beginPath();c.moveTo(cx-tw*.45,cy+th/2+30*u);c.lineTo(cx-tw*.25,cy+th/2+21*u);c.stroke();
    });},
  draw(c,t,dt,w,h){const u=this.u;c.drawImage(this.L,0,0,w,h);
    // the lamp light breathes very slowly
    const b=.9+.1*Math.sin(t*.35);c.save();c.globalCompositeOperation="lighter";g3wGlow(c,this.cx,this.cy,this.tw*.55,"255,230,170",.12*b);c.restore();g3wLamp(c,this.cx,this.cy-this.th*.95,u,1.8,"#1f5a3c");
    // smoke rising and curling
    for(const s of this.sm){const k=(s.k+t*.025)%1,x=this.cx+this.tw*.3+(s.o*12+Math.sin(k*5+s.o)*30*k)*u,y=this.cy-k*h*.6,r=(10+k*60)*u*s.s;g3wGlow(c,x,y,r,"200,200,210",(1-k)*.12*Math.min(1,k*6))}
  }};

// ----- 루도: 거실의 오후. 창으로 드는 햇살, 탁자 위 말판, 찻잔 김이 천천히 오름 -----
SCENES.g3room={
  init(w,h){const u=this.u=uOf(h),R=stRand(44),nar=w<700;this.bx=w*.5;this.by=h*.66;this.bs=(nar?.46:.3)*w;
    this.dust=many(Math.round(30*area(w,h)),()=>({x:rr(0,1),y:rr(0,1),v:rr(.01,.03),s:rr(.8,1.8),ph:rr(0,6)}));
    this.L=stLayer(w,h,c=>{
      c.fillStyle="#f0dcc0";c.fillRect(0,0,w,h*.55);
      // wallpaper stripes and a window
      for(let x=0;x<w;x+=34*u){c.fillStyle="rgba(200,150,110,.12)";c.fillRect(x,0,12*u,h*.55)}
      const wx=w*.08,wy=h*.08,ww=w*.3,wh=h*.34;c.fillStyle="#bfe6ff";c.fillRect(wx,wy,ww,wh);c.fillStyle="#d8f0ff";c.fillRect(wx,wy+wh*.6,ww,wh*.4);c.fillStyle="#9bd36a";c.fillRect(wx,wy+wh*.78,ww,wh*.22);
      c.strokeStyle="#fffaf0";c.lineWidth=8*u;c.strokeRect(wx,wy,ww,wh);c.lineWidth=4*u;c.beginPath();c.moveTo(wx+ww/2,wy);c.lineTo(wx+ww/2,wy+wh);c.stroke();
      // floor
      let g=c.createLinearGradient(0,h*.55,0,h);g.addColorStop(0,"#8a5a3a");g.addColorStop(1,"#5a3b28");c.fillStyle=g;c.fillRect(0,h*.55,w,h*.45);
      for(let y=h*.55;y<h;y+=22*u){c.fillStyle="rgba(0,0,0,.12)";c.fillRect(0,y,w,1.2*u)}
      // round rug and low table
      c.fillStyle="#3f6a66";c.beginPath();c.ellipse(this.bx,this.by+20*u,this.bs*.95,this.bs*.32,0,0,7);c.fill();c.strokeStyle="#f0d9ae";c.lineWidth=4*u;c.beginPath();c.ellipse(this.bx,this.by+20*u,this.bs*.85,this.bs*.27,0,0,7);c.stroke();
      // the board, seen at a slant: four colour corners and the cross
      const s=this.bs*.62,bx=this.bx,by=this.by;c.save();c.translate(bx,by);c.scale(1,.42);c.rotate(.2);
      c.fillStyle="#6b4226";c.fillRect(-s/2-8*u,-s/2-8*u,s+16*u,s+16*u);c.fillStyle="#fffaf0";c.fillRect(-s/2,-s/2,s,s);
      const COL=["#e8604c","#f0b429","#2fa58e","#6a6fd8"];[[-1,1],[-1,-1],[1,-1],[1,1]].forEach((q,i)=>{c.fillStyle=COL[i];c.beginPath();c.arc(q[0]*s*.3,q[1]*s*.3,s*.16,0,7);c.fill()});
      c.fillStyle="rgba(176,138,90,.5)";c.fillRect(-s*.09,-s/2,s*.18,s);c.fillRect(-s/2,-s*.09,s,s*.18);c.restore();
      // a few tokens standing on it
      [[-.2,-.05,0],[.15,.02,2],[.02,.1,3]].forEach(p=>{const x=bx+p[0]*s,y=by+p[1]*s,col=["#e8604c","#f0b429","#2fa58e","#6a6fd8"][p[2]];c.fillStyle="rgba(0,0,0,.25)";c.beginPath();c.ellipse(x,y+2*u,8*u,3*u,0,0,7);c.fill();c.fillStyle=col;c.beginPath();c.moveTo(x-7*u,y);c.lineTo(x-3*u,y-16*u);c.lineTo(x+3*u,y-16*u);c.lineTo(x+7*u,y);c.fill();c.beginPath();c.arc(x,y-19*u,5*u,0,7);c.fill()});
      // tea cup
      this.tx=bx+s*.75;this.ty=by-4*u;c.fillStyle="#f2ead9";c.beginPath();c.ellipse(this.tx,this.ty,16*u,6*u,0,0,7);c.fill();c.fillRect(this.tx-14*u,this.ty-18*u,28*u,18*u);c.fillStyle="#8a4b22";c.beginPath();c.ellipse(this.tx,this.ty-18*u,14*u,4*u,0,0,7);c.fill();
    });},
  draw(c,t,dt,w,h){const u=this.u;c.drawImage(this.L,0,0,w,h);
    // sunbeam from the window and slow dust in it
    c.save();c.globalCompositeOperation="lighter";c.fillStyle=`rgba(255,236,190,${.07+.02*Math.sin(t*.3)})`;c.beginPath();c.moveTo(w*.08,h*.08);c.lineTo(w*.38,h*.08);c.lineTo(w*.78,h*.95);c.lineTo(w*.38,h*.95);c.fill();
    c.fillStyle="rgba(255,245,215,.6)";for(const d of this.dust){d.y-=d.v*dt;if(d.y<0)d.y+=1;const k=d.y,x=w*(.08+.3*d.x+.4*(1-k)),y=h*(.08+.87*(1-k))+Math.sin(t*.5+d.ph)*6*u;c.beginPath();c.arc(x,y,d.s*u,0,7);c.fill()}c.restore();
    // steam over the tea
    for(let i=0;i<3;i++){const k=((t*.18+i/3)%1);c.strokeStyle=`rgba(255,255,255,${(1-k)*.35})`;c.lineWidth=2*u;c.beginPath();for(let j=0;j<=8;j++){const f=j/8,y=this.ty-22*u-k*40*u-f*20*u,x=this.tx+(i-1)*6*u+Math.sin(f*5+t*1.2+i)*4*u;j?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()}
  }};

// ----- 이름 등록 -----
Object.assign(SITE_TH,{g3pub:{n:"선술집의 밤",scene:"g3pub",bgm:"autumn"},g3alley:{n:"달밤 볼링장",scene:"g3alley",bgm:"bossa"},g3hill:{n:"바람 언덕",scene:"g3hill",bgm:"spring"},g3pool:{n:"늦은 당구장",scene:"g3pool",bgm:"jazz"},g3room:{n:"거실의 오후",scene:"g3room",bgm:"sakura"}});
// ----- 에어하키: 네온 오락실. 벽의 네온 줄이 천천히 숨 쉬고, 탁자 위 퍽이 오가며, 공기 방울이 떠오름 -----
SCENES.g3rink={
  init(w,h){const u=this.u=uOf(h),R=stRand(3131),nar=w<700;this.cx=w*.5;this.cy=h*.68;this.tw=(nar?.86:.6)*w;this.th=this.tw*.36;
    this.air=many(Math.round(24*area(w,h)),()=>({x:rr(-.45,.45),y:rr(-.4,.4),v:rr(.02,.06),ph:rr(0,6)}));
    this.L=stLayer(w,h,c=>{
      let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,"#0d0a26");g.addColorStop(.6,"#160f33");g.addColorStop(1,"#07051a");c.fillStyle=g;c.fillRect(0,0,w,h);
      // back wall panels and arcade cabinets as dark silhouettes
      for(let x=0;x<w;x+=90*u){c.fillStyle=`rgba(${30+R(0,14)|0},${24+R(0,10)|0},${60+R(0,20)|0},.55)`;c.fillRect(x+4*u,h*.12,82*u,h*.42)}
      for(let i=0;i<5;i++){const x=w*(.06+i*.22),y=h*.3,bw=60*u,bh=h*.28;c.fillStyle="#0a0818";rrect(c,x,y,bw,bh,8*u);c.fill();c.fillStyle=["#3ef0ff","#ff4fd8","#ffd766","#7fe0ff","#ff9f43"][i];c.globalAlpha=.35;c.fillRect(x+8*u,y+10*u,bw-16*u,bh*.32);c.globalAlpha=1}
      // floor
      g=c.createLinearGradient(0,h*.56,0,h);g.addColorStop(0,"#1b1438");g.addColorStop(1,"#0a0718");c.fillStyle=g;c.fillRect(0,h*.56,w,h*.44);
      // the table: body, rail, white top, lines and goals
      const cx=this.cx,cy=this.cy,tw=this.tw,th=this.th;
      c.fillStyle="rgba(0,0,0,.45)";c.beginPath();c.ellipse(cx,cy+th*.62,tw*.56,th*.26,0,0,7);c.fill();
      c.fillStyle="#22283a";c.fillRect(cx-tw/2-10*u,cy-th/2-10*u,tw+20*u,th+34*u);
      c.fillStyle="#2a3a52";rrect(c,cx-tw/2-10*u,cy-th/2-10*u,tw+20*u,th+20*u,10*u);c.fill();
      g=c.createLinearGradient(0,cy-th/2,0,cy+th/2);g.addColorStop(0,"#e6eef6");g.addColorStop(1,"#f6fafd");c.fillStyle=g;c.fillRect(cx-tw/2,cy-th/2,tw,th);
      c.fillStyle="rgba(60,90,120,.18)";for(let x=cx-tw/2+8*u;x<cx+tw/2;x+=14*u)for(let y=cy-th/2+6*u;y<cy+th/2;y+=10*u){c.fillRect(x,y,1.6*u,1.6*u)}
      c.strokeStyle="#d23c3c";c.lineWidth=3*u;c.beginPath();c.moveTo(cx,cy-th/2);c.lineTo(cx,cy+th/2);c.stroke();c.beginPath();c.ellipse(cx,cy,th*.22,th*.22,0,0,7);c.stroke();
      c.strokeStyle="#2f6fd0";for(const k of[-.25,.25]){c.beginPath();c.moveTo(cx+k*tw,cy-th/2);c.lineTo(cx+k*tw,cy+th/2);c.stroke()}
      c.fillStyle="#05070c";for(const s of[-1,1])c.fillRect(cx+s*(tw/2+2*u)-(s>0?0:8*u),cy-th*.16,8*u,th*.32);
    });},
  draw(c,t,dt,w,h){const u=this.u,cx=this.cx,cy=this.cy,tw=this.tw,th=this.th;c.drawImage(this.L,0,0,w,h);
    // neon tubes on the wall: slow breathing, never flashing
    c.save();c.globalCompositeOperation="lighter";
    const tubes=[[.08,.08,.34,"255,79,216"],[.58,.06,.34,"62,240,255"],[.3,.2,.4,"255,215,102"]];
    for(let i=0;i<3;i++){const p=tubes[i],b=.75+.25*Math.sin(t*.4+i*2),x=w*p[0],y=h*p[1],l=w*p[2];c.strokeStyle=`rgba(${p[3]},${.75*b})`;c.lineWidth=4*u;c.lineCap="round";c.beginPath();c.moveTo(x,y);c.lineTo(x+l,y);c.stroke();g3wGlow(c,x+l/2,y,l*.45,p[3],.08*b)}
    // air rising off the table
    for(const a of this.air){a.y-=a.v*dt;if(a.y<-.5)a.y+=1;const x=cx+a.x*tw,y=cy+a.y*th-((a.y+.5)%1)*0;c.fillStyle=`rgba(200,235,255,${.18+.1*Math.sin(t+a.ph)})`;c.beginPath();c.arc(x,y,1.4*u,0,7);c.fill()}
    c.restore();
    // a puck gliding slowly between the two mallets
    const k=(Math.sin(t*.55)+1)/2,px=cx-tw*.36+k*tw*.72,py=cy+Math.sin(t*1.1)*th*.25;
    for(const s of[-1,1]){const mx=cx+s*tw*.4,my=cy+Math.sin(t*.55+(s>0?Math.PI:0))*th*.18,col=s<0?"#e8484a":"#2f7de1";c.fillStyle="rgba(0,0,0,.25)";c.beginPath();c.ellipse(mx+2*u,my+3*u,14*u,9*u,0,0,7);c.fill();c.fillStyle=col;c.beginPath();c.ellipse(mx,my,14*u,9*u,0,0,7);c.fill();c.fillStyle="rgba(255,255,255,.35)";c.beginPath();c.ellipse(mx,my-3*u,6*u,4*u,0,0,7);c.fill()}
    c.fillStyle="rgba(0,0,0,.25)";c.beginPath();c.ellipse(px+2*u,py+2*u,8*u,5*u,0,0,7);c.fill();c.fillStyle="#1b1e26";c.beginPath();c.ellipse(px,py,8*u,5*u,0,0,7);c.fill();c.fillStyle="#ffd766";c.beginPath();c.ellipse(px,py,4*u,2.5*u,0,0,7);c.fill();
  }};

// ----- 탁구: 오후의 체육관. 높은 창의 햇살, 나무 바닥, 탁구대 위로 공이 느리게 오감 -----
SCENES.g3gym={
  init(w,h){const u=this.u=uOf(h),R=stRand(2727),nar=w<700;this.cx=w*.5;this.cy=h*.7;this.tw=(nar?.84:.56)*w;this.th=this.tw*.3;
    this.dust=many(Math.round(26*area(w,h)),()=>({x:rr(0,1),y:rr(0,1),v:rr(.008,.025),s:rr(.7,1.6),ph:rr(0,6)}));
    this.L=stLayer(w,h,c=>{
      let g=c.createLinearGradient(0,0,0,h*.58);g.addColorStop(0,"#2a3b55");g.addColorStop(1,"#3d5576");c.fillStyle=g;c.fillRect(0,0,w,h*.58);
      // high windows
      for(let i=0;i<6;i++){const x=w*(.04+i*.165),y=h*.05,ww=w*.12,wh=h*.16;c.fillStyle="#cfe9ff";c.fillRect(x,y,ww,wh);c.fillStyle="#e8f5ff";c.fillRect(x,y,ww,wh*.45);c.strokeStyle="#22324a";c.lineWidth=3*u;c.strokeRect(x,y,ww,wh);c.beginPath();c.moveTo(x+ww/2,y);c.lineTo(x+ww/2,y+wh);c.stroke()}
      // padded wall band and blue barriers
      c.fillStyle="#1f5fa8";c.fillRect(0,h*.46,w,h*.12);for(let x=0;x<w;x+=70*u){c.fillStyle="rgba(0,0,0,.15)";c.fillRect(x,h*.46,2*u,h*.12)}
      // wooden floor with court lines
      g=c.createLinearGradient(0,h*.58,0,h);g.addColorStop(0,"#b98552");g.addColorStop(1,"#8a5a34");c.fillStyle=g;c.fillRect(0,h*.58,w,h*.42);
      for(let y=h*.58;y<h;y+=18*u){c.fillStyle="rgba(0,0,0,.09)";c.fillRect(0,y,w,1.2*u)}
      c.strokeStyle="rgba(255,240,200,.55)";c.lineWidth=3*u;c.beginPath();c.moveTo(0,h*.92);c.lineTo(w,h*.86);c.stroke();
      // the table: legs, blue top with white edges and centre line, net
      const cx=this.cx,cy=this.cy,tw=this.tw,th=this.th;
      c.fillStyle="rgba(0,0,0,.3)";c.beginPath();c.ellipse(cx,cy+th*.9,tw*.55,th*.3,0,0,7);c.fill();
      c.fillStyle="#2c2f36";for(const s of[-1,1])for(const q of[0,1]){c.fillRect(cx+s*tw*.4-3*u,cy+(q?th*.35:-th*.2),6*u,th*.6)}
      c.fillStyle="#1b2a3a";c.fillRect(cx-tw/2,cy+th/2,tw,6*u);
      c.fillStyle="#1f5fa8";c.beginPath();c.moveTo(cx-tw*.42,cy-th/2);c.lineTo(cx+tw*.42,cy-th/2);c.lineTo(cx+tw/2,cy+th/2);c.lineTo(cx-tw/2,cy+th/2);c.closePath();c.fill();
      c.strokeStyle="#fff";c.lineWidth=3*u;c.stroke();c.lineWidth=1.5*u;c.beginPath();c.moveTo(cx-tw*.46,cy);c.lineTo(cx+tw*.46,cy);c.stroke();
      c.fillStyle="rgba(240,244,248,.75)";c.fillRect(cx-1.5*u,cy-th/2-12*u,3*u,th+12*u);
      c.fillStyle="rgba(240,244,248,.5)";c.fillRect(cx-2*u,cy-th*.55,4*u,th*1.05);
    });},
  draw(c,t,dt,w,h){const u=this.u,cx=this.cx,cy=this.cy,tw=this.tw,th=this.th;c.drawImage(this.L,0,0,w,h);
    // sunbeams from the windows, dust floating in them
    c.save();c.globalCompositeOperation="lighter";c.fillStyle=`rgba(255,240,200,${.05+.015*Math.sin(t*.3)})`;
    for(let i=0;i<3;i++){const x=w*(.04+i*.33);c.beginPath();c.moveTo(x,h*.05);c.lineTo(x+w*.12,h*.05);c.lineTo(x+w*.32,h*.95);c.lineTo(x+w*.2,h*.95);c.fill()}
    c.fillStyle="rgba(255,248,225,.55)";for(const d of this.dust){d.y-=d.v*dt;if(d.y<0)d.y+=1;const x=w*d.x+Math.sin(t*.4+d.ph)*8*u,y=h*(.1+.8*d.y);c.beginPath();c.arc(x,y,d.s*u,0,7);c.fill()}
    c.restore();
    // paddles at each end and a ball arcing slowly across (one bounce on each side)
    const k=(t*.35)%2,dir=k<1?1:-1,f=k<1?k:k-1,x=cx+dir*(-.5+f)*tw*.92,hop=Math.abs(Math.sin(f*Math.PI*2))*th*.9,y=cy-hop-th*.08;
    for(const s of[-1,1]){const px=cx+s*tw*.56,py=cy-th*.25+Math.sin(t*.7+s)*4*u;c.fillStyle="#c9925a";c.fillRect(px-2*u,py,4*u,16*u);c.fillStyle=s<0?"#d8282d":"#1a1a1a";c.beginPath();c.ellipse(px,py,11*u,13*u,0,0,7);c.fill()}
    c.fillStyle="rgba(0,0,0,.22)";c.beginPath();c.ellipse(x,cy-th*.05,6*u,2.5*u,0,0,7);c.fill();
    c.fillStyle="#fff6e8";c.beginPath();c.arc(x,y,5*u,0,7);c.fill();
  }};
Object.assign(SITE_TH,{g3rink:{n:"네온 오락실",scene:"g3rink",bgm:"casino"},g3gym:{n:"오후의 체육관",scene:"g3gym",bgm:"spring"}});
/*UIK-JS-BEGIN*/
// 테마별 UI 한 벌의 제목 글꼴: 그 테마를 쓸 때만 받아 온다 (skins/uikit_gen.py 가 만든 블록)
const UIK_FONT={"lavender": "Gowun+Dodum", "mint": "Jua", "coral": "Bagel+Fat+One", "midnight": "Orbit", "mocha": "Gowun+Batang", "spring": "Gaegu", "summer": "Jua", "autumn": "Song+Myung", "winter": "Hi+Melody", "halloween": "Kirang+Haerang", "ocean": "Do+Hyeon", "cave": "Gugi", "deep": "Sunflower:wght@500", "sakura": "Yeon+Sung", "resort": "Bagel+Fat+One", "steam": "Stylish", "starobs": "Orbit", "nova": "Gugi", "noir": "Black+And+White+Picture", "galleon": "Song+Myung", "pirate": "Black+And+White+Picture", "blackhole": "Orbit", "bigbang": "Gugi"};
function uikFont(k){const f=UIK_FONT[k];if(!f||document.getElementById("uikf-"+k))return;try{const l=document.createElement("link");l.id="uikf-"+k;l.rel="stylesheet";l.href="https://fonts.googleapis.com/css2?family="+f+"&display=swap";document.head.appendChild(l)}catch(e){}}
/*UIK-JS-END*/
Object.assign(SITE_TH,{volcano:{n:"용의 화산",scene:"volcano",bgm:"rdmarch"}});
try{UIK_FONT.volcano="Black+Han+Sans"}catch(e){}
// ----- 배경 장면: 용의 화산. 분화구의 불빛, 흘러내리는 용암, 올라가는 불티, 가끔 지나가는 용 -----
SCENES.volcano={
  init(w,h){
    const u=this.u=uOf(h),R=stRand(4242),nar=w<700,vx=this.vx=w*(nar?.5:.64),by=this.by=h*.8,py=this.py=h*.36,hw=(nar?230:330)*u,cw=40*u;
    const side=(dir)=>{const p=[];for(let i=0;i<=9;i++){const k=i/9;p.push([vx+dir*(cw+(hw-cw)*Math.pow(k,1.25))+R(-7,7)*u*(i&&i<9?1:0),py+(by-py)*k+R(-4,4)*u*(i&&i<9?1:0)])}return p};
    const Lf=side(-1),Rt=side(1);
    // three rivers of lava from the rim down the slope
    this.rv=[-.55,.1,.7].map(o=>{const p=[[vx+o*cw*.8,py+3*u]];let x=p[0][0],y=p[0][1];const dir=o+R(-.15,.15);while(y<by-6*u){y+=R(16,30)*u;x+=(dir*R(8,22)+R(-9,9))*u;p.push([x,y])}return p});
    this.em=many(Math.round(70*area(w,h)),()=>({x:0,y:0,v:0,l:0,s:0,ph:rr(0,6.283)}));
    this.sm=many(12,(i)=>({k:i/12,s:rr(.7,1.3),o:rr(-1,1)}));
    this.L=stLayer(w,h,c=>{
      let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,"#0d0408");g.addColorStop(.45,"#3a0d10");g.addColorStop(.8,"#7a2412");g.addColorStop(1,"#1a0806");c.fillStyle=g;c.fillRect(0,0,w,h);
      // the glow the crater throws on the sky, then the ash clouds
      g=c.createRadialGradient(vx,py,0,vx,py,520*u);g.addColorStop(0,"rgba(255,130,40,.42)");g.addColorStop(.4,"rgba(200,60,20,.16)");g.addColorStop(1,"rgba(120,20,10,0)");c.fillStyle=g;c.fillRect(0,0,w,h);
      for(let i=0;i<70;i++){const x=R(-60,w+60),y=R(-20,h*.42),r=R(70,210)*u;const q=c.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(16,6,9,${R(.1,.24)})`);q.addColorStop(1,"rgba(16,6,9,0)");c.fillStyle=q;c.fillRect(x-r,y-r,2*r,2*r)}
      // far ridges
      for(const[yy,col,amp]of[[h*.66,"#2a0c0e",46],[h*.73,"#1c080a",34]]){c.fillStyle=col;c.beginPath();c.moveTo(0,h);let x=0;c.lineTo(0,yy);while(x<w){x+=R(30,80)*u;c.lineTo(x,yy-R(0,amp)*u)}c.lineTo(w,h);c.fill()}
      // the mountain
      g=c.createLinearGradient(0,py,0,by);g.addColorStop(0,"#34141a");g.addColorStop(.5,"#1a090c");g.addColorStop(1,"#0b0405");c.fillStyle=g;
      c.beginPath();c.moveTo(Lf[9][0],by+2);for(let i=9;i>=0;i--)c.lineTo(Lf[i][0],Lf[i][1]);c.lineTo(vx-cw*.4,py+9*u);c.lineTo(vx+cw*.3,py+7*u);for(const p of Rt)c.lineTo(p[0],p[1]);c.lineTo(Rt[9][0],by+2);c.fill();
      // ribs of rock on the slope, lit from the crater
      c.lineCap="round";for(let i=0;i<26;i++){const k=R(.08,.95),d=R(-1,1),x0=vx+d*(cw+(hw-cw)*Math.pow(k,1.25))*.9,y0=py+(by-py)*k;c.strokeStyle=`rgba(255,${Math.round(R(90,150))},60,${(1-k)*.22})`;c.lineWidth=R(.8,2)*u;c.beginPath();c.moveTo(x0,y0);c.lineTo(x0+d*R(8,26)*u,y0+R(14,40)*u);c.stroke()}
      // the rivers: a wide dull glow under a bright thread
      for(const[lw,col]of[[16,"rgba(255,80,20,.16)"],[7,"rgba(255,110,30,.5)"],[2.4,"rgba(255,220,130,.9)"]]){c.strokeStyle=col;c.lineWidth=lw*u;c.lineJoin="round";for(const p of this.rv){c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.stroke()}}
      // the lake of lava at the foot and the black rocks in front
      g=c.createLinearGradient(0,by-4*u,0,h);g.addColorStop(0,"rgba(255,140,40,.75)");g.addColorStop(.25,"rgba(190,50,15,.7)");g.addColorStop(1,"rgba(40,8,6,.9)");c.fillStyle=g;c.fillRect(0,by-4*u,w,h-by+4*u);
      for(let i=0;i<40;i++){c.fillStyle=`rgba(20,6,6,${R(.25,.55)})`;c.beginPath();c.ellipse(R(0,w),R(by+4*u,h),R(18,70)*u,R(2,6)*u,0,0,7);c.fill()}
      c.fillStyle="#070203";c.beginPath();c.moveTo(0,h);let x=0;c.lineTo(0,h*.9);while(x<w){x+=R(18,60)*u;c.lineTo(x,h*(.93)-R(0,nar?26:54)*u*(x<w*.32||x>w*.86?1.6:.5))}c.lineTo(w,h);c.fill();
    });
  },
  draw(c,t,dt,w,h){
    const u=this.u,vx=this.vx,py=this.py,by=this.by;c.drawImage(this.L,0,0,w,h);
    // smoke climbing out of the crater and leaning with the wind
    for(const s of this.sm){const k=(s.k+t*.035)%1,x=vx+(s.o*18+k*k*150)*u,y=py-k*h*.42,r=(22+k*90)*u*s.s,a=(1-k)*.34*Math.min(1,k*8);const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(40,22,26,${a})`);g.addColorStop(1,"rgba(40,22,26,0)");c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
    c.save();c.globalCompositeOperation="lighter";
    // the breathing crater
    const pul=.75+.25*Math.sin(t*1.3)+.08*Math.sin(t*5.1);let g=c.createRadialGradient(vx,py,0,vx,py,150*u);g.addColorStop(0,`rgba(255,210,120,${.6*pul})`);g.addColorStop(.3,`rgba(255,110,30,${.3*pul})`);g.addColorStop(1,"rgba(255,60,10,0)");c.fillStyle=g;c.fillRect(vx-150*u,py-150*u,300*u,300*u);
    // bright beads running down the rivers
    this.rv.forEach((p,ri)=>{for(let k=0;k<5;k++){const f=((t*.07+k/5+ri*.13)%1)*(p.length-1),i=Math.floor(f),q=p[i],q2=p[Math.min(p.length-1,i+1)],x=q[0]+(q2[0]-q[0])*(f-i),y=q[1]+(q2[1]-q[1])*(f-i);c.fillStyle="rgba(255,240,180,.8)";c.beginPath();c.ellipse(x,y,3.2*u,5*u,0,0,7);c.fill()}});
    // the lake shimmers
    for(let k=0;k<7;k++){const x=((k*.151+t*.012*(k%2?1:-1))%1+1)%1*w,y=by+(6+k*9)*u,a=.1+.08*Math.sin(t*1.7+k);c.fillStyle=`rgba(255,180,80,${a})`;c.beginPath();c.ellipse(x,y,(60+k*14)*u,2.4*u,0,0,7);c.fill()}
    // sparks
    for(const e of this.em){e.l-=dt;if(e.l<=0){const fromRim=Math.random()<.6;e.x=fromRim?vx+rr(-34,34)*u:rr(0,w);e.y=fromRim?py+rr(-4,8)*u:by+rr(0,30)*u;e.v=rr(30,fromRim?150:70)*u;e.l=e.m=rr(1.6,4.2);e.s=rr(.9,2.3)}
      e.y-=e.v*dt;e.x+=(Math.sin(t*2+e.ph)*14+22)*u*dt;const a=Math.min(1,e.l/e.m*1.6);c.fillStyle=`rgba(255,${Math.round(140+80*a)},60,${a})`;c.fillRect(e.x,e.y,e.s*u,e.s*u)}
    c.restore();
    // the dragon: a shadow that crosses the sky now and then
    const p=(t/27)%1;if(p<.3){const k=p/.3,x=-90*u+k*(w+180*u),y=h*.17+Math.sin(k*5)*h*.04,f=Math.sin(t*6.5),s=u*1.9;
      c.save();c.translate(x,y);c.rotate(-.06+Math.cos(k*5)*.08);c.scale(s,s);c.fillStyle="#080304";
      c.beginPath();c.moveTo(46,0);c.quadraticCurveTo(30,-7,8,-5);c.quadraticCurveTo(-22,-4,-46,3);c.quadraticCurveTo(-62,9,-78,4);c.lineTo(-70,11);c.quadraticCurveTo(-50,13,-30,8);c.quadraticCurveTo(0,10,24,7);c.quadraticCurveTo(38,7,46,4);c.fill();   // body and tail
      c.beginPath();c.moveTo(46,0);c.lineTo(60,-4);c.lineTo(70,2);c.lineTo(58,6);c.lineTo(46,4);c.fill();c.beginPath();c.moveTo(56,-3);c.lineTo(52,-11);c.lineTo(61,-4);c.fill();                                                                              // head and horn
      for(const z of[.75,1]){const ty=-34*f*z-(f>0?6:-2);c.beginPath();c.moveTo(22,-3);c.quadraticCurveTo(14,ty*.7,4*z,ty);c.lineTo(-8,ty*.62);c.lineTo(-16*z,ty*.8);c.lineTo(-20,ty*.4);c.lineTo(-30*z,ty*.5);c.quadraticCurveTo(-20,0,-8,2);c.fill()}   // wings: far, near
      c.restore()}
  }
};
/* 테마 이름 맞추기: 3D 게임 보상 테마는 아이템 id 가 th_g3_pub 처럼 밑줄이 있어(장면 이름은 g3pub),
   th_ 를 뗀 값에 없으면 밑줄을 빼고 한 번 더 찾습니다(받은 사람 데이터는 그대로) */
function thKey(k){k=String(k||"");if(SITE_TH[k])return k;var j=k.replace(/_/g,"");return SITE_TH[j]?j:k;}
function applyTheme(key,o){   /* o.noScene: 3D 풍경(g3kit/pano3d.js)이 그릴 때 2D 장면은 만들지 않고 색·글꼴만 */
  key=thKey(key);var th=SITE_TH[key]||null;ST.key=th?key:"";
  var root=document.documentElement;
  ["--acc","--acc2"].forEach(function(v){root.style.removeProperty(v);});
  if(th&&th.col){var c=th.col.d;root.style.setProperty("--acc",c.accent);root.style.setProperty("--acc2",c.accent2);}
  if(th&&th.scene&&SCENES[th.scene]&&!(o&&o.noScene)){
    if(!ST.cv){ST.cv=document.createElement("canvas");ST.cv.id="siteBg";ST.cv.setAttribute("aria-hidden","true");ST.cv.style.cssText="position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none";document.body.prepend(ST.cv);ST.ctx=ST.cv.getContext("2d");}
    ST.scene=Object.create(SCENES[th.scene]);ST.t=0;stSize();try{ST.scene.draw(ST.ctx,0,.016,ST.w,ST.h);}catch(e){}stKick();
  }else{ST.scene=null;if(ST.cv){ST.cv.remove();ST.cv=null;}}
  try{uikFont(ST.key);}catch(e){}
  return !!ST.scene;
}
window.YTHEME={apply:applyTheme,
  info:function(k){var th=SITE_TH[thKey(k)];if(!th)return null;return {n:th.n,scene:!!(th.scene&&SCENES[th.scene]),bgm:th.bgm||null,felt:th.col?[th.col.d.felt,th.col.d.felt2]:null,col:th.col||null};},
  keys:function(){return Object.keys(SITE_TH);}};
})();
