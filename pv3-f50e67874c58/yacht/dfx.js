/* 예전 요트 다이스(라운지)의 주사위 효과를 그대로 옮긴 것: 던질 때 꼬리, 멈출 때 터짐, 멈춰 있을 때 은은한 기운.
   주사위 상품 data.fx 로 고릅니다. 코드는 라운지 번들에서 가져왔고, 번쩍이는 부분(섬광, 깜빡임)만 덜어 냈습니다.
   화면 좌표(px)로 그리는 2D 캔버스 한 장을 3D 화면 위에 겹쳐 씁니다. view.js 가 주사위 위치를 화면으로 바꿔 넘겨 줍니다. */
(function(){
"use strict";
var reduced=false;try{reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(e){}
const SKIN={
  ink:{trail:["ink","ink","inkdrop"],land:"ink"},
  ruby:{trail:["spark"],col:["#ff5a6e","#ffd0d6","#ff9aa8"],land:"gem",glint:1},
  mint:{trail:["leaf","spark"],col:["#8ff0c8","#e8fff6"],land:"leaf"},
  sakura:{trail:["petal","petal"],land:"petal"},
  ocean:{trail:["bubble","drop"],land:"splash"},
  pumpkin:{trail:["smoke","bat"],land:"spook"},
  xmas:{trail:["snow","snow","spark"],col:["#ffe08a","#ff6b6b","#7be08f"],land:"snow"},
  marble:{trail:["dust"],land:"dust"},
  pearl:{trail:["pearl","spark"],col:["#ffffff","#ffd6ec","#d6ecff"],land:"pearl",glint:1},
  cyber:{trail:["glitch","zap"],land:"zap",aura:"zap"},
  emerald:{trail:["gem","spark"],col:["#5fe0a8","#d9fff0","#13c27a"],land:"gem",glint:1},
  sapphire:{trail:["gem","spark"],col:["#7fb2ff","#e1ecff","#3a7bff"],land:"gem",glint:1},
  gold:{trail:["gold","spark"],col:["#ffe08a","#fff6d0","#e3b440"],land:"gold",aura:"glint"},
  stars:{trail:["meteor","star"],col:["#ffffff","#e3d7ff","#9fd0ff","#ff9ae6"],land:"star",aura:"twinkle"},
  fire:{trail:["flame","flame","ember"],land:"fire",aura:"flame"},
  starlight:{trail:["node","sdust","sdust"],col:["#ffffff","#cfe0ff","#9fd0ff","#ffe9a8"],land:"constel",aura:"orbit"},
  nova:{trail:["plasma","warp","shard","shard"],col:["#fff3c4","#ff9a5c","#ff5fa8","#ffffff"],land:"nova",aura:"corona"}
};
const skinOf=v=>{const d=v&&v.look&&v.look.dice;return d&&SKIN[d.fx]?d.fx:null};
const FXP={max:420,run:0,last:0,layers:new Set()};
const fxReduced=()=>typeof reduced!=="undefined"&&reduced;
// soft round sprites, made once per color (much cheaper than gradients per particle)
const fxSpr=new Map();
function fxSprite(col){
  let c=fxSpr.get(col);if(c)return c;
  c=document.createElement("canvas");c.width=c.height=64;const x=c.getContext("2d"),g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,col);g.addColorStop(.35,col.replace(/[\d.]+\)$/,m=>(parseFloat(m)*.55)+")"));g.addColorStop(1,col.replace(/[\d.]+\)$/,"0)"));
  x.fillStyle=g;x.fillRect(0,0,64,64);fxSpr.set(col,c);return c;
}
function fxLayer(host){
  let L=host.__fx;if(L&&L.cv.parentNode===host)return L;
  const cv=document.createElement("canvas");cv.className="fxc";host.appendChild(cv);
  L={host,cv,ctx:cv.getContext("2d"),ps:[],rb:new Map(),W:0,H:0,pr:Math.min(2,window.devicePixelRatio||1),aura:null,d:40};
  host.__fx=L;FXP.layers.add(L);fxFit(L);return L;
}
function fxFit(L){
  const W=L.host.clientWidth,H=L.host.clientHeight;
  if(W!==L.W||H!==L.H){L.W=W;L.H=H;L.cv.width=Math.max(1,Math.round(W*L.pr));L.cv.height=Math.max(1,Math.round(H*L.pr))}
}
function fxGo(){if(!FXP.run)FXP.run=requestAnimationFrame(fxFrame)}
const fxR=(a,b)=>a+Math.random()*(b-a),fxPick=a=>a[Math.floor(Math.random()*a.length)];
let fxCount=0;
function fxAdd(L,p){if(fxCount>=FXP.max)return;p.t=0;p.vr=p.vr||0;p.rot=p.rot||0;L.ps.push(p);fxCount++}
/* one particle of a kind at x,y (px), moving roughly along vx,vy (px/s); s = die size in px */
function fxSpawn(L,kind,x,y,vx,vy,s,col){
  const k=s/40,c=col||[];
  switch(kind){
  case"petal":return fxAdd(L,{k:"petal",x,y,vx:vx*.15+fxR(-40,40)*k,vy:vy*.15+fxR(-30,20)*k,ay:28*k,dr:1.6,life:fxR(1.1,1.8),sz:fxR(4,6.5)*k,rot:fxR(0,6.3),vr:fxR(-6,6),sw:fxR(0,6.3),col:fxPick(["#ffd3e2","#ffb7cf","#fff0f5","#ff9fc0"])});
  case"leaf":return fxAdd(L,{k:"leaf",x,y,vx:vx*.12+fxR(-30,30)*k,vy:vy*.12+fxR(-30,20)*k,ay:22*k,dr:1.8,life:fxR(.9,1.4),sz:fxR(4,6)*k,rot:fxR(0,6.3),vr:fxR(-5,5),sw:fxR(0,6.3),col:fxPick(["#5fd39a","#8ff0c8","#3fb07c"])});
  case"bubble":return fxAdd(L,{k:"bubble",x:x+fxR(-.3,.3)*s,y:y+fxR(-.3,.3)*s,vx:vx*.08+fxR(-12,12)*k,vy:-fxR(20,55)*k+vy*.05,dr:1.2,life:fxR(.8,1.4),sz:fxR(2,5)*k,sw:fxR(0,6.3)});
  case"drop":return fxAdd(L,{k:"dot",x,y,vx:-vx*.1+fxR(-60,60)*k,vy:-vy*.1+fxR(-70,10)*k,ay:220*k,dr:.6,life:fxR(.35,.6),sz:fxR(1.2,2.4)*k,col:fxPick(["rgba(190,235,255,.95)","rgba(120,200,255,.9)","rgba(255,255,255,.95)"])});
  case"ink":return fxAdd(L,{k:"blob",x:x+fxR(-.25,.25)*s,y:y+fxR(-.25,.25)*s,vx:vx*.05,vy:vy*.05,dr:2.5,grow:fxR(18,30)*k,life:fxR(.8,1.3),sz:fxR(5,9)*k,a:.62,col:"rgba(8,8,12,1)"});
  case"inkdrop":return fxAdd(L,{k:"dot",x,y,vx:vx*.12+fxR(-40,40)*k,vy:vy*.12+fxR(-40,20)*k,ay:160*k,dr:.8,life:fxR(.4,.7),sz:fxR(1.4,2.6)*k,col:"rgba(10,10,14,.95)"});
  case"smoke":return fxAdd(L,{k:"blob",x:x+fxR(-.2,.2)*s,y:y+fxR(-.2,.2)*s,vx:vx*.06+fxR(-10,10)*k,vy:vy*.06-fxR(5,18)*k,dr:1.5,grow:fxR(16,26)*k,life:fxR(.8,1.3),sz:fxR(4,7)*k,a:.5,col:fxPick(["rgba(130,60,190,1)","rgba(255,140,40,1)","rgba(255,110,20,1)","rgba(60,30,80,1)"])});
  case"bat":if(Math.random()<.6)return;return fxAdd(L,{k:"bat",x,y,vx:fxR(-80,80)*k,vy:-fxR(50,100)*k,dr:.4,life:fxR(1,1.5),sz:fxR(8,11)*k,sw:fxR(0,6.3)});
  case"snow":return fxAdd(L,{k:"snow",x:x+fxR(-.3,.3)*s,y:y+fxR(-.3,.3)*s,vx:vx*.1+fxR(-20,20)*k,vy:vy*.1+fxR(-20,10)*k,ay:18*k,dr:1.8,life:fxR(1,1.6),sz:fxR(1.8,3.6)*k,sw:fxR(0,6.3),rot:fxR(0,1),vr:fxR(-2,2)});
  case"dust":return fxAdd(L,{k:"dot",x:x+fxR(-.3,.3)*s,y:y+fxR(-.3,.3)*s,vx:vx*.08+fxR(-15,15)*k,vy:vy*.08+fxR(-15,15)*k,dr:2,life:fxR(.4,.8),sz:fxR(.8,1.8)*k,col:fxPick(["rgba(235,232,225,.9)","rgba(190,186,180,.8)","rgba(214,180,110,.8)"])});
  case"pearl":return fxAdd(L,{k:"pearl",x:x+fxR(-.3,.3)*s,y:y+fxR(-.3,.3)*s,vx:vx*.08+fxR(-12,12)*k,vy:vy*.08-fxR(5,25)*k,dr:1.2,life:fxR(.7,1.2),sz:fxR(1.8,3.6)*k});
  case"spark":return fxAdd(L,{k:"spark",x:x+fxR(-.35,.35)*s,y:y+fxR(-.35,.35)*s,vx:vx*.1+fxR(-25,25)*k,vy:vy*.1+fxR(-25,25)*k,dr:2,life:fxR(.3,.6),sz:fxR(2.5,5)*k,col:fxPick(c.length?c:["#fff"]),rot:fxR(0,.8)});
  case"gem":return fxAdd(L,{k:"gem",x:x+fxR(-.3,.3)*s,y:y+fxR(-.3,.3)*s,vx:vx*.12+fxR(-40,40)*k,vy:vy*.12+fxR(-40,40)*k,ay:60*k,dr:1.4,life:fxR(.45,.8),sz:fxR(2.4,4.2)*k,rot:fxR(0,6.3),vr:fxR(-10,10),col:fxPick(c.length?c:["#fff"])});
  case"gold":return fxAdd(L,{k:"dot",x:x+fxR(-.35,.35)*s,y:y+fxR(-.35,.35)*s,vx:vx*.1+fxR(-20,20)*k,vy:vy*.1+fxR(-20,20)*k,ay:40*k,dr:1.5,life:fxR(.5,.9),sz:fxR(1,2.2)*k,col:fxPick(["rgba(255,224,138,1)","rgba(255,246,208,1)","rgba(227,180,64,1)"]),glow:1});
  case"star":return fxAdd(L,{k:"star",x:x+fxR(-.4,.4)*s,y:y+fxR(-.4,.4)*s,vx:vx*.12+fxR(-20,20)*k,vy:vy*.12+fxR(-20,20)*k,dr:1.6,life:fxR(.5,1),sz:fxR(2.5,4.5)*k,col:fxPick(c.length?c:["#fff"]),rot:fxR(0,6.3),vr:fxR(-3,3)});
  case"flame":return fxAdd(L,{k:"flame",x:x+fxR(-.32,.32)*s,y:y+fxR(-.32,.32)*s,vx:vx*.12+fxR(-12,12)*k,vy:vy*.12-fxR(40,90)*k,dr:1.5,life:fxR(.4,.7),sz:fxR(10,17)*k});
  case"ember":return fxAdd(L,{k:"dot",x:x+fxR(-.3,.3)*s,y:y+fxR(-.3,.3)*s,vx:vx*.15+fxR(-30,30)*k,vy:vy*.1-fxR(40,90)*k,dr:.8,life:fxR(.5,1),sz:fxR(.9,1.8)*k,col:fxPick(["rgba(255,210,90,1)","rgba(255,140,40,1)","rgba(255,90,30,1)"]),glow:1,flick:1});
  case"glitch":if(Math.random()<.45)return;return fxAdd(L,{k:"glitch",x:x+fxR(-.6,.6)*s,y:y+fxR(-.5,.5)*s,vx:0,vy:0,life:fxR(.25,.4),w:fxR(.3,1.1)*s,h:fxR(.06,.18)*s,col:fxPick(["rgba(57,243,255,.75)","rgba(255,43,214,.7)","rgba(240,255,255,.6)"])});
  case"zap":if(Math.random()<.3)return;{const a=fxR(0,6.3),r1=fxR(.35,.55)*s,r2=r1+fxR(.5,1)*s;return fxAdd(L,{k:"zap",x,y,vx:vx*.6,vy:vy*.6,dr:4,life:fxR(.25,.4),x1:Math.cos(a)*r1,y1:Math.sin(a)*r1,x2:Math.cos(a+fxR(-.8,.8))*r2,y2:Math.sin(a+fxR(-.8,.8))*r2,col:fxPick(["#7ff8ff","#ff7ae6","#e9ffff"])})}
  case"sdust":return fxAdd(L,{k:"dot",x:x+fxR(-.4,.4)*s,y:y+fxR(-.4,.4)*s,vx:vx*.05+fxR(-10,10)*k,vy:vy*.05+fxR(-10,10)*k,dr:2,life:fxR(.5,1.1),sz:fxR(.7,1.5)*k,col:fxPick(["rgba(255,255,255,1)","rgba(190,215,255,1)","rgba(255,233,168,1)"]),glow:1,flick:1});
  case"plasma":if(Math.random()<.45)return;{const a=fxR(0,6.3),r1=fxR(.2,.45)*s,r2=r1+fxR(.6,1.2)*s;return fxAdd(L,{k:"plasma",x,y,vx:vx*.3,vy:vy*.3,dr:5,life:fxR(.14,.26),x1:Math.cos(a)*r1,y1:Math.sin(a)*r1,x2:Math.cos(a+fxR(-.6,.6))*r2,y2:Math.sin(a+fxR(-.6,.6))*r2,bow:fxR(-.3,.3),j:4*k})}
  case"warp":if(Math.random()<.6)return;return fxAdd(L,{k:"warp",x,y,vx:0,vy:0,life:fxR(.35,.55),sz:fxR(.5,.75)*s});
  case"shard":return fxAdd(L,{k:"shard",x:x+fxR(-.2,.2)*s,y:y+fxR(-.2,.2)*s,vx:vx*.5+fxR(-90,90)*k,vy:vy*.5+fxR(-90,90)*k,dr:1.6,life:fxR(.35,.7),sz:fxR(1.2,2.4)*k,col:fxPick(["rgba(255,240,200,.95)","rgba(255,160,90,.9)","rgba(255,110,190,.9)"])});
  case"ring":return fxAdd(L,{k:"ring",x,y,vx:0,vy:0,life:.55,sz:.45*s,grow:1.4*s,col:col&&col[0]||"rgba(255,255,255,.7)"});
  }
}
// a die moved from (x0,y0) to (x,y) this frame: leave its skin's trail behind it
function fxTrail(L,fx,id,x,y,x0,y0,dt,s){
  const sk=SKIN[fx];if(!sk||dt<=0)return;
  const dx=x-x0,dy=y-y0,dist=Math.hypot(dx,dy),vx=dx/dt,vy=dy/dt;
  if(sk.trail.includes("meteor")){let rb=L.rb.get(id);if(!rb){rb=[];L.rb.set(id,rb)}rb.push({x,y,t:performance.now(),s})}
  // starlight: a star is set down every half die-width and joined to the one before it
  if(sk.trail.includes("node")){const cn=L.cn||(L.cn=new Map()),o=cn.get(id),nw=performance.now();if(!o||Math.hypot(x-o.x,y-o.y)>s*.5){const near=o&&nw-o.t<400;fxAdd(L,{k:"node",x,y,vx:0,vy:0,life:.75,sz:fxR(3,4.6)*s/40,col:fxPick(sk.col),rot:fxR(0,6),vr:1.5,lx:near?o.x:undefined,ly:near?o.y:undefined});cn.set(id,{x,y,t:nw});fxGo()}}
  if(dist<.4)return;
  const n=Math.min(6,dist/(s*.12));let acc=n;
  while(acc>0){if(acc<1&&Math.random()>acc)break;acc--;const f=Math.random(),kind=fxPick(sk.trail);if(kind!=="meteor"&&kind!=="node")fxSpawn(L,kind,x0+dx*f,y0+dy*f,vx,vy,s,sk.col)}
}
// a die came to rest at x,y
function fxBurst(L,fx,x,y,s){
  const sk=SKIN[fx];if(!sk)return;const c=sk.col;
  const burst=(kind,m,spd)=>{for(let i=0;i<m;i++){const a=i/m*6.28+fxR(-.3,.3),sp=fxR(.6,1.2)*(spd||90)*s/40;fxSpawn(L,kind,x+Math.cos(a)*s*.3,y+Math.sin(a)*s*.3,Math.cos(a)*sp*6,Math.sin(a)*sp*6,s,c)}};
  switch(sk.land){
  case"petal":burst("petal",9,70);break;
  case"leaf":burst("leaf",6,60);burst("spark",4);break;
  case"splash":fxSpawn(L,"ring",x,y,0,0,s,["rgba(200,240,255,.85)"]);burst("drop",10,70);burst("bubble",4);break;
  case"spook":burst("smoke",6,30);fxSpawn(L,"bat",x,y,0,0,s);fxSpawn(L,"bat",x,y,0,0,s);break;
  case"snow":burst("snow",10,50);break;
  case"dust":burst("dust",10,50);fxSpawn(L,"ring",x,y,0,0,s,["rgba(235,230,220,.45)"]);break;
  case"pearl":burst("pearl",7,40);fxSpawn(L,"ring",x,y,0,0,s,["rgba(255,235,250,.6)"]);break;
  case"zap":for(let i=0;i<5;i++)fxSpawn(L,"zap",x,y,0,0,s);for(let i=0;i<4;i++)fxSpawn(L,"glitch",x,y,0,0,s);fxSpawn(L,"ring",x,y,0,0,s,["rgba(57,243,255,.8)"]);break;
  case"gem":burst("gem",8,80);burst("spark",4);break;
  case"gold":burst("gold",12,70);burst("spark",5);break;
  case"star":burst("star",8,70);fxSpawn(L,"ring",x,y,0,0,s,["rgba(200,180,255,.6)"]);break;
  case"fire":burst("flame",8,30);burst("ember",10,60);break;
  case"constel":{const nw=performance.now(),ld=L.lands||(L.lands=[]);for(const o of ld)if(nw-o.t<1500)fxAdd(L,{k:"link",x,y,vx:0,vy:0,life:1.1,x2:o.x,y2:o.y,sz:5*s/40});ld.push({x,y,t:nw});if(ld.length>6)ld.shift();
    fxAdd(L,{k:"halo",x,y,vx:0,vy:0,life:.9,sz:.5*s,grow:.75*s,rot:fxR(0,6)});
    for(let i=0;i<8;i++){const a=i/8*6.283;fxAdd(L,{k:"node",x:x+Math.cos(a)*s*.5,y:y+Math.sin(a)*s*.5,vx:Math.cos(a)*70*s/40,vy:Math.sin(a)*70*s/40,dr:2.2,life:fxR(.6,.95),sz:fxR(3,5)*s/40,col:fxPick(c),rot:fxR(0,6),vr:3})}
    burst("sdust",10,60);break}
  case"nova":fxAdd(L,{k:"shock",x,y,vx:0,vy:0,life:.6,sz:.4*s,grow:1.7*s});fxAdd(L,{k:"shock",x,y,vx:0,vy:0,life:.85,sz:.3*s,grow:1.1*s});
    for(let i=0;i<14;i++)fxAdd(L,{k:"ray",x,y,vx:0,vy:0,life:fxR(.3,.5),a:i/14*6.283+fxR(-.1,.1),r0:.45*s,grow:.7*s,len:fxR(.5,1.1)*s,sz:fxR(1.6,3.2)*s/40});
    burst("shard",14,120);for(let i=0;i<3;i++)fxSpawn(L,"plasma",x,y,0,0,s);break;
  case"ink":burst("ink",5,20);break;
  }
  fxGo();
}
// resting dice of premium skins keep a little life: flames, twinkles, sparks, glints
function fxAuraTick(L,dt){
  const a=L.aura;if(!a)return;
  if(document.hidden)return;
  const r0=L.host.getBoundingClientRect();if(r0.bottom<0||r0.top>innerHeight)return;
  a.acc=(a.acc||0)+dt;
  const rate={flame:34,twinkle:3.5,zap:3.5,glint:1.6,orbit:.0001,corona:.7}[a.kind]||2;
  for(const el of a.els()){
    if(!el.isConnected||el.style.visibility==="hidden"||el.parentNode!==L.host)continue;
    const s=el.offsetWidth;if(!s)continue;
    const x=el.offsetLeft,y=el.offsetTop;   // the flat die is centered on its left/top
    let n=rate*dt;
    while(n>0){if(n<1&&Math.random()>n)break;n--;
      if(a.kind==="flame"){const ang=fxR(0,6.3),rr=s*.5;fxSpawn(L,Math.random()<.8?"flame":"ember",x+Math.cos(ang)*rr,y+Math.sin(ang)*rr*.7,0,0,s*.75)}
      else if(a.kind==="twinkle"){const ang=fxR(0,6.3),rr=fxR(.55,.95)*s;fxAdd(L,{k:"star",x:x+Math.cos(ang)*rr,y:y+Math.sin(ang)*rr,vx:0,vy:0,life:fxR(.6,1.2),sz:fxR(2,3.6)*s/40,col:fxPick(SKIN.stars.col),rot:fxR(0,6),vr:fxR(-1,1),tw:1})}
      else if(a.kind==="zap"){fxSpawn(L,"zap",x,y,0,0,s);if(Math.random()<.4)fxSpawn(L,"glitch",x,y,0,0,s)}
      else if(a.kind==="corona"){const els=[...a.els()].filter(e=>e!==el&&e.isConnected&&e.parentNode===L.host&&e.style.visibility!=="hidden");
        if(els.length&&Math.random()<.7){const o=fxPick(els);fxAdd(L,{k:"plasma",x,y,vx:0,vy:0,life:fxR(.16,.3),x1:0,y1:0,x2:o.offsetLeft-x,y2:o.offsetTop-y,bow:fxR(-.25,.25),j:5*s/40})}else{fxSpawn(L,"plasma",x,y,0,0,s);fxSpawn(L,"plasma",x,y,0,0,s)}}
      else if(a.kind==="glint"){const cx=x+fxR(-.38,.38)*s,cy=y+fxR(-.38,.38)*s;fxAdd(L,{k:"spark",x:cx,y:cy,vx:0,vy:0,life:.5,sz:fxR(4,6.5)*s/40,col:a.col||"#fff",rot:fxR(0,.8),tw:1})}
    }
  }
}
// auras that are drawn rather than spawned: stars circling a die (starlight), a spinning corona (nova)
function fxAuraDraw(L,x,now){
  const a=L.aura,t=now/1000;x.save();x.globalCompositeOperation="lighter";
  for(const el of a.els()){
    if(!el.isConnected||el.style.visibility==="hidden"||el.parentNode!==L.host)continue;const s=el.offsetWidth;if(!s)continue;const cx=el.offsetLeft,cy=el.offsetTop,ph=cx*.013+cy*.007;
    if(a.kind==="orbit"){
      for(let k=0;k<2;k++){const rx=s*(.8+k*.15),ry=s*(.3+k*.09),tilt=(k?-.5:.45)+Math.sin(t*.3+ph)*.1,sp=k?-1.1:1.5;
        x.save();x.translate(cx,cy);x.rotate(tilt);x.strokeStyle=`rgba(170,205,255,${.3+.1*Math.sin(t*2+k+ph)})`;x.lineWidth=1.2;x.beginPath();x.ellipse(0,0,rx,ry,0,0,7);x.stroke();
        for(let j=0;j<2;j++){const ang=t*sp+j*Math.PI+ph+k,px=Math.cos(ang)*rx,py=Math.sin(ang)*ry,r=s*.1*(1+.3*Math.sin(ang));
          x.strokeStyle="rgba(215,235,255,.8)";x.lineWidth=2;x.beginPath();x.ellipse(0,0,rx,ry,0,ang-Math.sign(sp)*.8,ang,sp<0);x.stroke();
          x.drawImage(fxSprite("rgba(190,215,255,.8)"),px-r*2.4,py-r*2.4,r*4.8,r*4.8);x.fillStyle=j?"#ffe9a8":"#ffffff";x.save();x.translate(px,py);x.rotate(t*2);fxStarPath(x,r,4,.35);x.fill();x.restore()}
        x.restore()}
    }else{
      const pul=1+.12*Math.sin(t*5+ph),n=14,r0=s*.56;x.save();x.translate(cx,cy);x.rotate(t*.5+ph);
      for(let i=0;i<n;i++){const ang=i/n*6.283,len=s*(i%2?.34:.62)*pul*(.8+.2*Math.sin(t*7+i*1.7)),c0=Math.cos(ang),s0=Math.sin(ang);
        const g=x.createLinearGradient(c0*r0,s0*r0,c0*(r0+len),s0*(r0+len));g.addColorStop(0,"rgba(255,240,200,.75)");g.addColorStop(.4,"rgba(255,150,90,.4)");g.addColorStop(1,"rgba(255,80,170,0)");x.fillStyle=g;
        x.beginPath();x.moveTo(Math.cos(ang-.11)*r0,Math.sin(ang-.11)*r0);x.lineTo(c0*(r0+len),s0*(r0+len));x.lineTo(Math.cos(ang+.11)*r0,Math.sin(ang+.11)*r0);x.fill()}
      x.restore();const hr=s*(1.05+.08*Math.sin(t*5+ph));x.drawImage(fxSprite("rgba(255,170,110,.35)"),cx-hr,cy-hr,hr*2,hr*2);
    }
  }
  x.restore();
}
function fxFrame(now){
  FXP.run=0;const dt=Math.min(.05,Math.max(0,(now-(FXP.last||now))/1000));FXP.last=now;
  for(const L of FXP.layers){
    if(!L.host.isConnected){FXP.layers.delete(L);fxCount-=L.ps.length;continue}
    fxFit(L);fxAuraTick(L,dt);
    const x=L.ctx;x.setTransform(L.pr,0,0,L.pr,0,0);x.clearRect(0,0,L.W,L.H);
    // comet tails (galaxy dice)
    for(const [id,rb] of L.rb){while(rb.length&&now-rb[0].t>320)rb.shift();if(!rb.length){L.rb.delete(id);continue}fxTail(x,rb,now)}
    const keep=[];
    for(const p of L.ps){
      p.t+=dt;if(p.t>=p.life){fxCount--;continue}
      const dr=p.dr?Math.exp(-p.dr*dt):1;p.vx*=dr;p.vy*=dr;p.vy+=(p.ay||0)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;
      if(p.sw!==undefined){p.sw+=dt*4;p.x+=Math.sin(p.sw)*8*dt*(p.sz/4)}
      fxDraw(x,p);keep.push(p);
    }
    L.ps=keep;
    if(L.aura&&(L.aura.kind==="orbit"||L.aura.kind==="corona"))fxAuraDraw(L,x,now);
    if(!L.ps.length&&!L.rb.size&&!L.aura){x.clearRect(0,0,L.W,L.H);L.cv.remove();FXP.layers.delete(L);L.host.__fx=null}
  }
  if(FXP.layers.size)FXP.run=requestAnimationFrame(fxFrame);else FXP.last=0;
}
function fxTail(x,rb,now){
  x.save();x.globalCompositeOperation="lighter";x.lineCap="round";
  for(let i=1;i<rb.length;i++){const a=rb[i-1],b=rb[i],f=1-(now-b.t)/320;if(f<=0)continue;
    x.strokeStyle=`rgba(${Math.round(170+80*f)},${Math.round(150+90*f)},255,${.55*f})`;x.lineWidth=b.s*.32*f;x.beginPath();x.moveTo(a.x,a.y);x.lineTo(b.x,b.y);x.stroke();
    x.strokeStyle=`rgba(255,255,255,${.7*f})`;x.lineWidth=b.s*.08*f;x.stroke()}
  x.restore();
}
function fxStarPath(x,r,n,inner){x.beginPath();for(let i=0;i<n*2;i++){const a=i/(n*2)*Math.PI*2-Math.PI/2,rr=i%2?r*inner:r;x.lineTo(Math.cos(a)*rr,Math.sin(a)*rr)}x.closePath()}
function fxDraw(x,p){
  const f=p.t/p.life,fade=f<.15?f/.15:1-(f-.15)/.85;
  x.save();x.translate(p.x,p.y);
  switch(p.k){
  case"petal":x.rotate(p.rot);x.globalAlpha=fade*.95;x.fillStyle=p.col;x.beginPath();x.ellipse(0,0,p.sz,p.sz*.62,0,0,7);x.fill();
    x.fillStyle="rgba(255,255,255,.55)";x.beginPath();x.ellipse(-p.sz*.25,-p.sz*.15,p.sz*.35,p.sz*.2,0,0,7);x.fill();break;
  case"leaf":x.rotate(p.rot);x.globalAlpha=fade;x.fillStyle=p.col;x.beginPath();x.moveTo(-p.sz,0);x.quadraticCurveTo(0,-p.sz*.7,p.sz,0);x.quadraticCurveTo(0,p.sz*.7,-p.sz,0);x.fill();
    x.strokeStyle="rgba(255,255,255,.6)";x.lineWidth=.8;x.beginPath();x.moveTo(-p.sz*.8,0);x.lineTo(p.sz*.8,0);x.stroke();break;
  case"bubble":x.globalAlpha=fade*.9;x.strokeStyle="rgba(220,245,255,.9)";x.lineWidth=Math.max(.8,p.sz*.25);x.beginPath();x.arc(0,0,p.sz,0,7);x.stroke();
    x.fillStyle="rgba(255,255,255,.8)";x.beginPath();x.arc(-p.sz*.35,-p.sz*.35,p.sz*.28,0,7);x.fill();break;
  case"dot":x.globalAlpha=fade*(p.flick?.8+.2*Math.sin(p.t*9):1);if(p.glow){x.globalCompositeOperation="lighter";x.drawImage(fxSprite(p.col.replace(/,1\)$/,",.8)")),-p.sz*4,-p.sz*4,p.sz*8,p.sz*8)}
    x.fillStyle=p.col;x.beginPath();x.arc(0,0,p.sz,0,7);x.fill();break;
  case"blob":{const r=p.sz+(p.grow||0)*f;x.globalAlpha=fade*(p.a||.4);x.drawImage(fxSprite(p.col.replace(/,1\)$/,",.9)")),-r,-r,r*2,r*2);break}
  case"bat":{const fl=Math.sin(p.t*28)*.6;x.globalAlpha=fade;x.fillStyle="#140a1c";x.scale(1,1);x.beginPath();
    x.moveTo(0,0);x.quadraticCurveTo(-p.sz*.6,-p.sz*fl,-p.sz*1.4,-p.sz*.2*fl);x.quadraticCurveTo(-p.sz*.9,p.sz*.1,-p.sz*.5,p.sz*.35);x.quadraticCurveTo(-p.sz*.2,p.sz*.15,0,p.sz*.35);
    x.quadraticCurveTo(p.sz*.2,p.sz*.15,p.sz*.5,p.sz*.35);x.quadraticCurveTo(p.sz*.9,p.sz*.1,p.sz*1.4,-p.sz*.2*fl);x.quadraticCurveTo(p.sz*.6,-p.sz*fl,0,0);x.fill();
    x.fillStyle="#ffb347";x.fillRect(-p.sz*.18,-p.sz*.02,p.sz*.1,p.sz*.1);x.fillRect(p.sz*.08,-p.sz*.02,p.sz*.1,p.sz*.1);break}
  case"snow":x.rotate(p.rot);x.globalAlpha=fade;x.strokeStyle="rgba(255,255,255,.95)";x.lineWidth=Math.max(.7,p.sz*.28);x.beginPath();
    for(let i=0;i<3;i++){const a=i*Math.PI/3;x.moveTo(Math.cos(a)*p.sz,Math.sin(a)*p.sz);x.lineTo(-Math.cos(a)*p.sz,-Math.sin(a)*p.sz)}x.stroke();break;
  case"pearl":{x.globalAlpha=fade;const g=x.createRadialGradient(-p.sz*.35,-p.sz*.35,0,0,0,p.sz);g.addColorStop(0,"#fff");g.addColorStop(.5,"#ffe3f3");g.addColorStop(1,"#bcd8ff");x.fillStyle=g;x.beginPath();x.arc(0,0,p.sz,0,7);x.fill();break}
  case"spark":{x.globalCompositeOperation="lighter";const tw=p.tw?Math.sin(f*Math.PI):fade;x.globalAlpha=tw;x.rotate(p.rot);x.fillStyle=p.col;
    x.beginPath();x.moveTo(0,-p.sz);x.lineTo(p.sz*.18,-p.sz*.18);x.lineTo(p.sz,0);x.lineTo(p.sz*.18,p.sz*.18);x.lineTo(0,p.sz);x.lineTo(-p.sz*.18,p.sz*.18);x.lineTo(-p.sz,0);x.lineTo(-p.sz*.18,-p.sz*.18);x.closePath();x.fill();
    x.drawImage(fxSprite("rgba(255,255,255,.7)"),-p.sz*.7,-p.sz*.7,p.sz*1.4,p.sz*1.4);break}
  case"gem":x.globalAlpha=fade;x.rotate(p.rot);x.fillStyle=p.col;x.beginPath();x.moveTo(0,-p.sz);x.lineTo(p.sz*.7,0);x.lineTo(0,p.sz);x.lineTo(-p.sz*.7,0);x.closePath();x.fill();
    x.fillStyle="rgba(255,255,255,.75)";x.beginPath();x.moveTo(0,-p.sz);x.lineTo(p.sz*.35,-p.sz*.1);x.lineTo(-p.sz*.1,-p.sz*.1);x.closePath();x.fill();break;
  case"star":{x.globalCompositeOperation="lighter";x.globalAlpha=p.tw?Math.sin(f*Math.PI):fade;x.drawImage(fxSprite("rgba(200,180,255,.55)"),-p.sz*2,-p.sz*2,p.sz*4,p.sz*4);x.rotate(p.rot);x.fillStyle=p.col;fxStarPath(x,p.sz,5,.45);x.fill();break}
  case"flame":{x.globalCompositeOperation="lighter";const r=p.sz*(1-f*.6);x.globalAlpha=fade*.85;
    x.drawImage(fxSprite(f<.35?"rgba(255,225,120,.95)":f<.7?"rgba(255,130,40,.9)":"rgba(200,50,20,.75)"),-r,-r*1.3,r*2,r*2.6);break}
  case"glitch":x.globalCompositeOperation="lighter";x.globalAlpha=.6*(1-f);x.fillStyle=p.col;x.fillRect(-p.w/2,-p.h/2,p.w,p.h);
    x.fillStyle="rgba(255,43,214,.5)";x.fillRect(-p.w/2+3,-p.h/2+1,p.w*.6,p.h*.5);break;
  case"zap":{x.globalCompositeOperation="lighter";x.globalAlpha=.8*(1-f);const seg=5;let px=p.x1,py=p.y1;x.beginPath();x.moveTo(px,py);
    for(let i=1;i<=seg;i++){const t=i/seg,jj=p.jj||(p.jj=Array.from({length:16},()=>fxR(-1,1))),jx=i<seg?jj[i*2]*5:0,jy=i<seg?jj[i*2+1]*5:0;px=p.x1+(p.x2-p.x1)*t+jx;py=p.y1+(p.y2-p.y1)*t+jy;x.lineTo(px,py)}
    x.strokeStyle=p.col;x.lineWidth=3.2;const ga=x.globalAlpha;x.globalAlpha=ga*.35;x.stroke();x.globalAlpha=ga;x.lineWidth=1.2;x.strokeStyle="#fff";x.stroke();break}
  case"node":{x.globalCompositeOperation="lighter";if(p.lx!==undefined){x.strokeStyle=`rgba(190,215,255,${.75*fade})`;x.lineWidth=1.3;x.beginPath();x.moveTo(0,0);x.lineTo(p.lx-p.x,p.ly-p.y);x.stroke()}
    x.globalAlpha=fade;x.drawImage(fxSprite("rgba(170,200,255,.7)"),-p.sz*2.6,-p.sz*2.6,p.sz*5.2,p.sz*5.2);x.rotate(p.rot);x.fillStyle=p.col;fxStarPath(x,p.sz*(1+.25*Math.sin(p.t*14)),4,.3);x.fill();break}
  case"link":{x.globalCompositeOperation="lighter";const dx=p.x2-p.x,dy=p.y2-p.y,q=Math.min(1,f*2.2);x.strokeStyle=`rgba(200,222,255,${.8*(1-f)})`;x.lineWidth=1.4;x.setLineDash([4,3]);x.beginPath();x.moveTo(0,0);x.lineTo(dx*q,dy*q);x.stroke();x.setLineDash([]);
    x.globalAlpha=1-f;x.drawImage(fxSprite("rgba(255,255,255,.9)"),dx*q-p.sz,dy*q-p.sz,p.sz*2,p.sz*2);break}
  case"halo":{x.globalCompositeOperation="lighter";const r=p.sz+p.grow*f,al=1-f;x.rotate(p.rot+f*1.5);x.strokeStyle=`rgba(200,222,255,${.8*al})`;x.lineWidth=1.4;x.beginPath();x.arc(0,0,r,0,7);x.stroke();x.beginPath();x.arc(0,0,r*.78,0,7);x.stroke();
    x.lineWidth=1.2;for(let i=0;i<12;i++){const an=i*Math.PI/6;x.beginPath();x.moveTo(Math.cos(an)*r*.82,Math.sin(an)*r*.82);x.lineTo(Math.cos(an)*r*.96,Math.sin(an)*r*.96);x.stroke()}
    x.fillStyle=`rgba(255,240,190,${al})`;for(let i=0;i<4;i++){const an=i*Math.PI/2;x.save();x.translate(Math.cos(an)*r,Math.sin(an)*r);fxStarPath(x,p.sz*.16,4,.3);x.fill();x.restore()}break}
  case"plasma":{x.globalCompositeOperation="lighter";x.globalAlpha=(1-f)*.85;const seg=7;x.beginPath();x.moveTo(p.x1,p.y1);
    for(let i=1;i<=seg;i++){const q=i/seg,bow=Math.sin(q*Math.PI)*p.bow,jj=p.jj||(p.jj=Array.from({length:16},()=>fxR(-1,1))),jx=i<seg?jj[i*2]*p.j:0,jy=i<seg?jj[i*2+1]*p.j:0;x.lineTo(p.x1+(p.x2-p.x1)*q-(p.y2-p.y1)*bow+jx,p.y1+(p.y2-p.y1)*q+(p.x2-p.x1)*bow+jy)}
    x.lineCap="round";x.lineJoin="round";x.strokeStyle="rgba(255,90,190,.5)";x.lineWidth=6;x.stroke();x.strokeStyle="rgba(255,200,120,.8)";x.lineWidth=2.6;x.stroke();x.strokeStyle="#fff";x.lineWidth=1;x.stroke();break}
  case"warp":{x.globalCompositeOperation="lighter";const r=p.sz*(1-f*.85),al=1-f;x.lineWidth=2;x.strokeStyle=`rgba(255,120,200,${.6*al})`;x.beginPath();x.arc(1.5,0,r,0,7);x.stroke();x.strokeStyle=`rgba(255,220,140,${.7*al})`;x.beginPath();x.arc(-1.5,0,r,0,7);x.stroke();
    x.strokeStyle=`rgba(255,255,255,${.5*al})`;x.lineWidth=1;x.beginPath();x.arc(0,0,r*.8,0,7);x.stroke();break}
  case"shard":{x.globalCompositeOperation="lighter";x.globalAlpha=fade;x.strokeStyle=p.col;x.lineWidth=p.sz;x.lineCap="round";x.beginPath();x.moveTo(0,0);x.lineTo(-p.vx*.045,-p.vy*.045);x.stroke();x.drawImage(fxSprite("rgba(255,240,200,.9)"),-p.sz*2,-p.sz*2,p.sz*4,p.sz*4);break}
  case"ray":{x.globalCompositeOperation="lighter";const r0=p.r0+p.grow*f,r1=r0+p.len*(1-f*.5),c0=Math.cos(p.a),s0=Math.sin(p.a),g=x.createLinearGradient(c0*r0,s0*r0,c0*r1,s0*r1);g.addColorStop(0,`rgba(255,250,225,${.9*(1-f)})`);g.addColorStop(1,"rgba(255,120,190,0)");
    x.strokeStyle=g;x.lineWidth=p.sz*(1-f*.6);x.lineCap="round";x.beginPath();x.moveTo(c0*r0,s0*r0);x.lineTo(c0*r1,s0*r1);x.stroke();break}
  case"shock":{x.globalCompositeOperation="lighter";const r=p.sz+p.grow*(1-Math.pow(1-f,3)),al=1-f;
    for(const [dx,col,lw] of [[2.5,`rgba(255,90,190,${.7*al})`,5*al+1],[-2.5,`rgba(255,215,130,${.8*al})`,5*al+1],[0,`rgba(255,255,255,${al})`,2*al+.6]]){x.strokeStyle=col;x.lineWidth=lw;x.beginPath();x.arc(dx,0,r,0,7);x.stroke()}break}
  case"flash":{x.globalCompositeOperation="lighter";const r=p.sz*(.4+f*1.4);x.globalAlpha=(1-f)*(1-f);x.drawImage(fxSprite("rgba(255,250,235,1)"),-r,-r,r*2,r*2);x.fillStyle="#fff";x.fillRect(-r*1.6,-1,r*3.2,2);x.fillRect(-1,-r*1.1,2,r*2.2);break}
  case"ring":x.globalAlpha=(1-f)*.9;x.strokeStyle=p.col;x.lineWidth=2.2*(1-f)+.6;x.beginPath();x.arc(0,0,p.sz+p.grow*f,0,7);x.stroke();break;
  }
  x.restore();
}
Object.assign(SKIN,{
  // 블랙홀: 빛이 휘돌며 빨려 든다 / 빅뱅: 한 점에서 물질이 퍼져 나가며 식는다 (아래 "주사위 전용 효과")
  blackhole:{trail:["bhin","bhin","bhvoid"],col:["#ffcf8a","#ff7a1a","#ffffff"],land:"implode",aura:"accrete"},
  bigbang:{trail:["bbmat","bbmat","bbwave"],col:["#ffffff","#ffe9a8","#ffb347"],land:"bang",aura:"expand"},
  // 해적 금화: 금화가 뒤집히며 튄다 / 멈춘 자리에 보물 지도의 X 표시, 금화가 솟았다 떨어진다
  doubloon:{trail:["coin","gold","spark"],col:["#fff3b0","#f4cf4a","#d29a1e"],land:"treasure",aura:"booty"},
  // 용 비늘: 색이 도는 용의 불 (주황 → 금 → 초록 → 파랑 → 보라 → 진홍), 비늘 조각이 튄다
  tusk:{trail:["dflame","dflame","dember","dscale"],land:"dbreath",aura:"dflame"}});
if(typeof fxDraw==="function"&&typeof fxSpawn==="function"&&typeof fxBurst==="function"&&typeof fxAuraTick==="function"){
  // 용의 불 색: u 가 0→1 로 가는 동안 한 바퀴. 같은 때 나온 불꽃은 같은 색이라, 불 전체가 색을 바꾸는 것처럼 보인다
  const DFIRE=[[255,96,24],[255,196,48],[96,232,96],[56,170,255],[170,96,255],[255,60,120]];
  const dfCol=u=>{u=((u%1)+1)%1*DFIRE.length;const i=Math.floor(u),f=u-i,a=DFIRE[i],b=DFIRE[(i+1)%DFIRE.length];return[0,1,2].map(k=>Math.min(255,Math.round((a[k]+(b[k]-a[k])*f)/16)*16))};   // steps of 16: few sprites to keep
  const dfNow=()=>performance.now()/5200;
  const RW2_DRAW={
    // a tongue of dragon fire: a colored body with a white-hot heart, and a dark core underneath so it shows on a pale felt
    dflame(x,p,f){const al=f<.15?f/.15:1-(f-.15)/.85,r=p.sz*(1-f*.55),c=dfCol(p.u+f*.08);x.translate(p.x,p.y);
      x.globalAlpha=al*.4;x.fillStyle=`rgb(${c[0]>>2},${c[1]>>2},${c[2]>>2})`;x.beginPath();x.ellipse(0,0,r*.42,r*.7,0,0,7);x.fill();
      x.globalCompositeOperation="lighter";x.globalAlpha=al*.9;x.drawImage(fxSprite(`rgba(${c[0]},${c[1]},${c[2]},.9)`),-r,-r*1.35,r*2,r*2.7);
      if(f<.5){const q=r*.42;x.globalAlpha=al*.85*(1-f*2);x.drawImage(fxSprite("rgba(255,250,225,.95)"),-q,-q*.8,q*2,q*2.2)}},
    // a ring of fire that opens where the die stops
    dring(x,p,f){const e=1-(1-f)*(1-f),r=p.sz+p.grow*e,c=dfCol(p.u+f*.22);x.translate(p.x,p.y);
      x.strokeStyle=`rgba(${c[0]>>1},${c[1]>>1},${c[2]>>1},${(1-f)*.55})`;x.lineWidth=p.w+2;x.beginPath();x.arc(0,0,r,0,7);x.stroke();
      x.globalCompositeOperation="lighter";x.strokeStyle=`rgba(${c[0]},${c[1]},${c[2]},${(1-f)*.9})`;x.lineWidth=p.w*(1-.5*f);x.beginPath();x.arc(0,0,r,0,7);x.stroke()},
    // a scale knocked loose: dark red, its edge lit by the fire
    dscale(x,p,f){const al=f<.1?f/.1:1-(f-.1)/.9,s=p.sz,c=dfCol(p.u);x.translate(p.x,p.y);x.rotate(p.rot);x.globalAlpha=al;
      x.beginPath();x.moveTo(-s*.7,-s*.6);x.lineTo(s*.7,-s*.6);x.bezierCurveTo(s*.7,s*.2,s*.25,s*.8,0,s);x.bezierCurveTo(-s*.25,s*.8,-s*.7,s*.2,-s*.7,-s*.6);
      x.fillStyle="#5a0d10";x.fill();x.strokeStyle=`rgba(${c[0]},${c[1]},${c[2]},.95)`;x.lineWidth=Math.max(.8,s*.24);x.stroke();
      x.fillStyle="rgba(255,190,150,.55)";x.beginPath();x.ellipse(-s*.2,-s*.22,s*.24,s*.12,-.5,0,7);x.fill()},
    // a gold coin turning over in the air: it narrows to its edge and flashes when it faces us
    coin(x,p,f){const al=f>.8?(1-f)/.2:Math.min(1,f*8),w=Math.cos(p.t*p.sp+p.ph),a=Math.abs(w),s=p.sz;x.translate(p.x,p.y);x.rotate(p.rot);x.globalAlpha=al;x.scale(Math.max(.14,a),1);
      x.fillStyle="#7a4c0c";x.beginPath();x.arc(0,s*.16,s,0,7);x.fill();
      x.fillStyle=w>0?"#f6d04a":"#e0b030";x.beginPath();x.arc(0,0,s,0,7);x.fill();
      x.strokeStyle="rgba(120,70,10,.75)";x.lineWidth=Math.max(.6,s*.17);x.beginPath();x.arc(0,0,s*.64,0,7);x.stroke();
      x.fillStyle="rgba(255,252,225,.85)";x.beginPath();x.ellipse(-s*.3,-s*.34,s*.3,s*.16,-.6,0,7);x.fill();
      if(a>.9){x.globalCompositeOperation="lighter";x.globalAlpha=al*(a-.9)*3;x.drawImage(fxSprite("rgba(255,246,200,.9)"),-s*2,-s*2,s*4,s*4)}},
    // "X marks the spot": the red cross of a treasure map, stamped under the die and fading
    xmark(x,p,f){const al=f<.1?f/.1:1-(f-.1)/.9,s=p.sz*(f<.1?1.5-f*5:1);x.translate(p.x,p.y);x.rotate(p.rot);x.globalAlpha=al*.9;x.lineCap="round";
      for(const[c,w]of[["rgba(50,8,4,.6)",s*.3],["#c8281c",s*.19],["rgba(255,150,120,.7)",s*.05]]){x.strokeStyle=c;x.lineWidth=w;x.beginPath();x.moveTo(-s,-s*.92);x.lineTo(s,s*.92);x.moveTo(s,-s*.92);x.lineTo(-s,s*.92);x.stroke()}},
    // a streak of light circling in toward (cx,cy): slow and orange far out, fast and white near the hole
    bhin(x,p,f){const at=q=>{const r=p.r1+(p.r0-p.r1)*Math.pow(1-q,1.5),a=p.a+p.w*q*(1+1.6*q);return[p.cx+Math.cos(a)*r,p.cy+Math.sin(a)*r*p.fl]};
      const A=at(f),B=at(Math.max(0,f-.07)),C=at(Math.max(0,f-.14)),al=Math.min(1,f*6)*(p.r1?Math.min(1,(1-f)*4):1);
      x.globalCompositeOperation="lighter";x.lineCap="round";x.strokeStyle=`rgba(255,${Math.round(140+105*f)},${Math.round(40+190*f)},${al})`;x.lineWidth=p.sz*(1-.4*f);
      x.beginPath();x.moveTo(C[0],C[1]);x.quadraticCurveTo(B[0],B[1],A[0],A[1]);x.stroke();
      const g=p.sz*2.2;x.globalAlpha=al*.8;x.drawImage(fxSprite("rgba(255,190,110,.8)"),A[0]-g,A[1]-g,g*2,g*2)},
    // a ring that closes instead of opening
    bhring(x,p,f){const r=p.sz+(p.end-p.sz)*f*f,al=f<.15?f/.15:1;x.translate(p.x,p.y);x.globalCompositeOperation="lighter";
      x.strokeStyle=`rgba(255,${Math.round(150+90*f)},${Math.round(50+150*f)},${al*.85})`;x.lineWidth=1+3*f;x.beginPath();x.ellipse(0,0,r,r*.62,p.rot,0,7);x.stroke()},
    // the hole itself for a moment: a dark disc with a thin bright rim
    bhdisc(x,p,f){const k=Math.sin(Math.PI*Math.min(1,f*1.15)),r=p.sz*(.45+.55*k);x.translate(p.x,p.y);
      const g=x.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,`rgba(0,0,0,${.9*k})`);g.addColorStop(.62,`rgba(0,0,0,${.75*k})`);g.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=g;x.beginPath();x.arc(0,0,r,0,7);x.fill();
      x.globalCompositeOperation="lighter";x.strokeStyle=`rgba(255,205,140,${.8*k})`;x.lineWidth=1.3;x.beginPath();x.arc(0,0,r*.64,0,7);x.stroke()},
    // a wave that cools as it spreads: white, then gold, then a dull red
    bbwave(x,p,f){const e=1-(1-f)*(1-f),r=p.sz+p.grow*e,c=f<.3?[255,255,255-Math.round(f*300)]:f<.7?[255,Math.round(230-(f-.3)*200),Math.round(165-(f-.3)*250)]:[Math.round(255-(f-.7)*250),Math.round(150-(f-.7)*300),65];
      x.translate(p.x,p.y);
      // (on a pale felt, light added to light does not show: a dark amber line goes underneath first)
      x.strokeStyle=`rgba(150,62,0,${(1-f)*.6})`;x.lineWidth=p.w*(1-.6*f)+1.6;x.beginPath();x.arc(0,0,r,0,7);x.stroke();
      x.globalCompositeOperation="lighter";x.strokeStyle=`rgba(${c[0]},${c[1]},${c[2]},${(1-f)*.85})`;x.lineWidth=p.w*(1-.6*f);x.beginPath();x.arc(0,0,r,0,7);x.stroke()},
    // matter thrown out: a white-hot point that turns gold, then settles into a small blue-white star
    bbmat(x,p,f){const al=f<.1?f/.1:1-(f-.1)/.9,col=f<.25?"rgba(255,255,255,1)":f<.6?"rgba(255,214,120,1)":"rgba(185,210,255,1)",r=p.sz*(1+.5*f);
      x.translate(p.x,p.y);x.globalAlpha=al*.75;x.fillStyle=f<.6?"rgba(196,88,0,1)":"rgba(40,70,170,1)";x.beginPath();x.arc(0,0,r*1.7,0,7);x.fill();   // dark body under the glow (shows on a pale felt)
      x.globalCompositeOperation="lighter";x.globalAlpha=al;x.drawImage(fxSprite(col.replace(",1)",",.8)")),-r*3.4,-r*3.4,r*6.8,r*6.8);x.fillStyle=col;
      if(f>.6){x.rotate(p.rot);fxStarPath(x,r*1.9,4,.32);x.fill()}else{x.beginPath();x.arc(0,0,r,0,7);x.fill()}}};
  const bhIn=(L,cx,cy,s,o)=>fxAdd(L,Object.assign({k:"bhin",x:cx,y:cy,vx:0,vy:0,cx,cy,a:fxR(0,6.283),w:fxR(3.2,5)*(Math.random()<.5?1:1),r0:fxR(.8,1.25)*s,r1:0,fl:.6,life:fxR(.45,.75),sz:fxR(1.2,2.2)*s/40},o));
  {const base=fxDraw;fxDraw=function(x,p){const d=RW2_DRAW[p.k];if(!d)return base(x,p);x.save();try{d(x,p,p.t/p.life)}finally{x.restore()}}}
  {const base=fxSpawn;fxSpawn=function(L,kind,x,y,vx,vy,s,col){const k=s/40;
    switch(kind){
    case"bhin":return bhIn(L,x,y,s,{});
    case"bhvoid":if(Math.random()<.5)return;return fxAdd(L,{k:"blob",x:x+fxR(-.15,.15)*s,y:y+fxR(-.15,.15)*s,vx:vx*.04,vy:vy*.04,dr:3,grow:fxR(8,16)*k,life:fxR(.5,.9),sz:fxR(9,14)*k,a:.6,col:"rgba(0,0,0,1)"});
    case"bbmat":return fxAdd(L,{k:"bbmat",x:x+fxR(-.2,.2)*s,y:y+fxR(-.2,.2)*s,vx:vx*.1+fxR(-110,110)*k,vy:vy*.1+fxR(-110,110)*k,dr:2.4,life:fxR(.6,1.1),sz:fxR(.9,1.8)*k,rot:fxR(0,6.283),vr:fxR(-2,2)});
    case"dflame":return fxAdd(L,{k:"dflame",x:x+fxR(-.32,.32)*s,y:y+fxR(-.32,.32)*s,vx:vx*.12+fxR(-14,14)*k,vy:vy*.12-fxR(45,95)*k,dr:1.5,life:fxR(.45,.75),sz:fxR(10,17)*k,u:dfNow()+fxR(-.03,.03)});
    case"dember":{const c=dfCol(dfNow()+fxR(-.05,.05));return fxAdd(L,{k:"dot",x:x+fxR(-.3,.3)*s,y:y+fxR(-.3,.3)*s,vx:vx*.15+fxR(-30,30)*k,vy:vy*.1-fxR(40,95)*k,dr:.8,life:fxR(.5,1),sz:fxR(.9,1.8)*k,col:`rgba(${c[0]},${c[1]},${c[2]},1)`,glow:1,flick:1})}
    case"dscale":if(Math.random()<.72)return;return fxAdd(L,{k:"dscale",x,y,vx:vx*.2+fxR(-70,70)*k,vy:vy*.2+fxR(-90,10)*k,ay:240*k,dr:.8,life:fxR(.5,.9),sz:fxR(2.6,4.2)*k,rot:fxR(0,6.283),vr:fxR(-9,9),u:dfNow()});
    case"coin":if(Math.random()<.55)return;return fxAdd(L,{k:"coin",x:x+fxR(-.25,.25)*s,y:y+fxR(-.25,.25)*s,vx:vx*.18+fxR(-45,45)*k,vy:vy*.18-fxR(30,110)*k,ay:380*k,dr:.6,life:fxR(.55,.95),sz:fxR(2.6,4)*k,rot:fxR(-.5,.5),vr:fxR(-2,2),sp:fxR(9,16),ph:fxR(0,6.283)});
    case"bbwave":if(Math.random()<.65)return;return fxAdd(L,{k:"bbwave",x,y,vx:0,vy:0,life:fxR(.45,.7),sz:.2*s,grow:fxR(.45,.7)*s,w:1.6});
    }
    return base(L,kind,x,y,vx,vy,s,col)}}
  {const base=fxBurst;fxBurst=function(L,fx,x,y,s){const sk=SKIN[fx],k=s/40;
    if(sk&&sk.land==="implode"){
      fxAdd(L,{k:"bhring",x,y,vx:0,vy:0,life:.45,sz:1.7*s,end:.42*s,rot:fxR(-.5,.5)});fxAdd(L,{k:"bhring",x,y,vx:0,vy:0,life:.62,sz:1.25*s,end:.36*s,rot:fxR(-.5,.5)});
      for(let i=0;i<18;i++)bhIn(L,x,y,s,{a:i/18*6.283+fxR(-.15,.15),r0:fxR(1.1,1.8)*s,life:fxR(.5,.8),sz:fxR(1.4,2.6)*k});
      fxAdd(L,{k:"bhdisc",x,y,vx:0,vy:0,life:.75,sz:1.05*s});return fxGo()}
    if(sk&&sk.land==="bang"){
      
      fxAdd(L,{k:"bbwave",x,y,vx:0,vy:0,life:.7,sz:.2*s,grow:1.9*s,w:3.4});fxAdd(L,{k:"bbwave",x,y,vx:0,vy:0,life:.95,sz:.15*s,grow:1.3*s,w:2.4});fxAdd(L,{k:"bbwave",x,y,vx:0,vy:0,life:1.2,sz:.1*s,grow:.8*s,w:1.6});
      for(let i=0;i<26;i++){const a=i/26*6.283+fxR(-.12,.12),sp=fxR(130,300)*k;fxAdd(L,{k:"bbmat",x:x+Math.cos(a)*s*.2,y:y+Math.sin(a)*s*.2,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,dr:2.3,life:fxR(.7,1.25),sz:fxR(1,2.1)*k,rot:fxR(0,6.283),vr:fxR(-2,2)})}
      return fxGo()}
    if(sk&&sk.land==="dbreath"){const u=dfNow();
      fxAdd(L,{k:"dring",x,y,vx:0,vy:0,life:.65,sz:.3*s,grow:1.5*s,w:1+4.5*k,u});fxAdd(L,{k:"dring",x,y,vx:0,vy:0,life:.95,sz:.2*s,grow:1*s,w:1+3*k,u:u+.17});
      for(let i=0;i<16;i++){const a=i/16*6.283+fxR(-.15,.15),sp=fxR(90,190)*k;fxAdd(L,{k:"dflame",x:x+Math.cos(a)*s*.35,y:y+Math.sin(a)*s*.35,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-30*k,dr:2.6,life:fxR(.5,.85),sz:fxR(12,19)*k,u:u+i/16*.34})}   // around the ring the fire runs through a third of its colors
      for(let i=0;i<7;i++){const a=fxR(0,6.283),sp=fxR(120,230)*k;fxAdd(L,{k:"dscale",x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-80*k,ay:300*k,dr:.7,life:fxR(.6,1),sz:fxR(3,4.8)*k,rot:fxR(0,6.283),vr:fxR(-10,10),u:u+fxR(0,.3)})}
      for(let i=0;i<10;i++)fxSpawn(L,"dember",x,y,fxR(-300,300),fxR(-300,300),s);
      return fxGo()}
    if(sk&&sk.land==="treasure"){
      {const pv=L.aura&&L.aura.kind==="pv";if(!pv||Math.random()<.4)fxAdd(L,{k:"xmark",x,y,vx:0,vy:0,life:pv?.7:1.6,sz:.8*s,rot:fxR(-.12,.12)})}   // (the shop preview lands again and again: fewer, shorter crosses there)
      fxSpawn(L,"ring",x,y,0,0,s,["rgba(255,224,138,.85)"]);
      for(let i=0;i<11;i++){const a=-Math.PI/2+fxR(-1.25,1.25),sp=fxR(150,290)*k;fxAdd(L,{k:"coin",x:x+fxR(-.2,.2)*s,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,ay:560*k,dr:.5,life:fxR(.8,1.25),sz:fxR(3,4.6)*k,rot:fxR(-.5,.5),vr:fxR(-2,2),sp:fxR(9,16),ph:fxR(0,6.283)})}
      for(let i=0;i<8;i++)fxSpawn(L,"spark",x,y,fxR(-200,200),fxR(-200,200),s,sk.col);
      return fxGo()}
    return base(L,fx,x,y,s)}}
  {const base=fxAuraTick;fxAuraTick=function(L,dt){base(L,dt);const a=L.aura;if(!a||!["accrete","expand","dflame","booty"].includes(a.kind)||document.hidden)return;
    const r0=L.host.getBoundingClientRect();if(r0.bottom<0||r0.top>innerHeight)return;
    for(const el of a.els()){if(!el.isConnected||el.style.visibility==="hidden"||el.parentNode!==L.host)continue;const s=el.offsetWidth;if(!s)continue;const x=el.offsetLeft,y=el.offsetTop;
      let n=({accrete:7,dflame:24,booty:1.7}[a.kind]||.9)*dt;
      while(n>0){if(n<1&&Math.random()>n)break;n--;
        if(a.kind==="dflame"){const g=fxR(0,6.283),rr=s*.5;fxSpawn(L,Math.random()<.85?"dflame":"dember",x+Math.cos(g)*rr,y+Math.sin(g)*rr*.7,0,0,s*.75)}   // the die keeps burning, and the fire keeps changing color
        else if(a.kind==="booty"){if(Math.random()<.3)fxAdd(L,{k:"coin",x:x+fxR(-.3,.3)*s,y:y-s*.3,vx:fxR(-40,40)*s/40,vy:-fxR(130,190)*s/40,ay:430*s/40,dr:.4,life:fxR(.7,.95),sz:fxR(2.6,3.6)*s/40,rot:fxR(-.4,.4),vr:fxR(-2,2),sp:fxR(10,15),ph:fxR(0,6.283)});   // now and then a coin is flipped
          else fxAdd(L,{k:"spark",x:x+fxR(-.38,.38)*s,y:y+fxR(-.38,.38)*s,vx:0,vy:0,life:.5,sz:fxR(4,6.5)*s/40,col:"#fff6d0",rot:fxR(0,.8),tw:1})}
        else if(a.kind==="accrete")bhIn(L,x,y,s,{r0:fxR(.78,1)*s,r1:.56*s,fl:.5,w:fxR(2.2,3.2),life:fxR(1,1.6),sz:fxR(1,1.7)*s/40});   // light held in orbit at the die's edge
        else if(a.kind==="expand"){fxAdd(L,{k:"bbwave",x,y,vx:0,vy:0,life:1,sz:.5*s,grow:.5*s,w:1.5});
          for(let i=0;i<2;i++){const g=fxR(0,6.283);fxAdd(L,{k:"bbmat",x:x+Math.cos(g)*s*.5,y:y+Math.sin(g)*s*.5,vx:Math.cos(g)*fxR(25,55)*s/40,vy:Math.sin(g)*fxR(25,55)*s/40,dr:1.2,life:fxR(.9,1.5),sz:fxR(.8,1.5)*s/40,rot:fxR(0,6.283),vr:fxR(-1.5,1.5)})}}
      }}}}
}
window.YDFX={
  has:function(fx){return !!(fx&&SKIN[fx]);},
  trail:function(host,fx,id,x,y,x0,y0,dt,s){if(!SKIN[fx]||reduced)return;fxTrail(fxLayer(host),fx,id,x,y,x0,y0,dt,s);fxGo();},
  burst:function(host,fx,x,y,s){if(!SKIN[fx]||reduced)return;fxBurst(fxLayer(host),fx,x,y,s);fxGo();},
  /* 멈춘 주사위의 기운: els() 는 {offsetLeft,offsetTop,offsetWidth} 처럼 생긴 것들을 돌려줌 */
  aura:function(host,fx,els){var sk=fx&&SKIN[fx],kind=sk&&(sk.aura||(sk.glint?"glint":null));
    if(!kind||reduced){if(host.__fx)host.__fx.aura=null;return;}
    var L=fxLayer(host);if(!L.aura||L.aura.kind!==kind||L.aura.fx!==fx)L.aura={kind:kind,fx:fx,col:sk.col&&sk.col[1],els:els};else L.aura.els=els;fxGo();},
  stop:function(host){if(host.__fx){host.__fx.aura=null;}}
};
})();
