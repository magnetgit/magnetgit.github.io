/* 예전 요트 다이스(라운지)의 3D 주사위 겉모양을 그대로 옮긴 것.
   주사위 상품 data({bg,pip,red,fx})로 면 6장 재질을 만듭니다. 그림·재질 코드는 라운지 번들에서 그대로 가져왔습니다
   (라운지에서 산 주사위가 3D 요트에서도 똑같이 보이도록). 쓰는 법: YDSKIN.mats(THREE, 주사위data, 펠트data) → [null, 면1..면6] */
(function(){
"use strict";
function hex(v,d){return typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v)?v:d;}
var PIPS={1:[[2,2]],2:[[1,3],[3,1]],3:[[1,3],[2,2],[3,1]],4:[[1,1],[1,3],[3,1],[3,3]],5:[[1,1],[1,3],[2,2],[3,1],[3,3]],6:[[1,1],[2,1],[3,1],[1,3],[2,3],[3,3]]};
var PIP_RING=new Set(["xmas","ocean","marble","sakura","pumpkin","ruby","emerald","sapphire","gold","pearl","mint"]);
function pipRing(d){if(!d||!PIP_RING.has(d.fx))return null;var n=parseInt(hex(d.pip,"#1c2422").slice(1),16),l=(.2126*(n>>16&255)+.7152*(n>>8&255)+.0722*(n&255))/255;return l>.55?"rgba(8,18,40,.6)":"rgba(255,255,255,.85)";}
var DEF={die:"#fbf8f1",pip:"#1c2422",red:"#c33f2b",felt:"#165a4d",felt2:"#0c3a32"};
const sRand=seed=>{let sd=seed;return()=>(sd=(sd*9301+49297)%233280)/233280};
function glowCanvas(N){const c=document.createElement("canvas");c.width=c.height=N;const g=c.getContext("2d");g.fillStyle="#000";g.fillRect(0,0,N,N);return c}
function gemFacets(x,N,r,dark,lite){
  // a cut stone seen from above: a table in the middle, rings of triangles around it
  const c=N/2,pts=8,ring=(rad,off)=>Array.from({length:pts},(_,i)=>{const a=(i+off)/pts*Math.PI*2;return[c+Math.cos(a)*rad,c+Math.sin(a)*rad]});
  const inner=ring(N*.2,.5),mid=ring(N*.42,0),out=[[0,0],[c,0],[N,0],[N,c],[N,N],[c,N],[0,N],[0,c]];
  const tri=(a,b,d,al)=>{x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.lineTo(d[0],d[1]);x.closePath();x.fillStyle=al>0?`rgba(255,255,255,${al})`:`rgba(0,0,0,${-al})`;x.fill()};
  for(let i=0;i<pts;i++){const j=(i+1)%pts;
    tri(inner[i],inner[j],mid[j],(r()-.45)*lite);tri(inner[i],mid[i],mid[j],(r()-.5)*dark);
    tri(mid[i],mid[j],out[j],(r()-.55)*dark);tri(mid[i],out[i],out[j],(r()-.4)*lite)}
  x.beginPath();inner.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fillStyle="rgba(255,255,255,.07)";x.fill();
  x.strokeStyle="rgba(255,255,255,.2)";x.lineWidth=1.2;
  for(let i=0;i<pts;i++){x.beginPath();x.moveTo(inner[i][0],inner[i][1]);x.lineTo(mid[i][0],mid[i][1]);x.lineTo(out[i][0],out[i][1]);x.stroke()}
  const sh=x.createRadialGradient(N*.3,N*.26,0,N*.3,N*.26,N*.35);sh.addColorStop(0,"rgba(255,255,255,.32)");sh.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=sh;x.fillRect(0,0,N,N);
}
function sakuraFlower(x,cx,cy,r,rot,a){
  x.save();x.translate(cx,cy);x.rotate(rot);x.globalAlpha=a;
  for(let i=0;i<5;i++){x.rotate(Math.PI*2/5);x.fillStyle="#fff7fa";x.beginPath();x.ellipse(0,-r*.55,r*.36,r*.55,0,0,7);x.fill();
    x.fillStyle="rgba(255,150,190,.55)";x.beginPath();x.ellipse(0,-r*.95,r*.1,r*.12,0,0,7);x.fill()}
  x.fillStyle="#ff8fb5";x.beginPath();x.arc(0,0,r*.18,0,7);x.fill();x.restore();
}
const DTEX={
  ink(x,v,N){const r=sRand(v*71);x.lineCap="round";
    for(let k=0;k<4;k++){x.strokeStyle=`rgba(${150+r()*60|0},${155+r()*60|0},${165+r()*60|0},${.12+r()*.14})`;x.lineWidth=18+r()*34;x.beginPath();const y0=N*r();x.moveTo(-10,y0);x.bezierCurveTo(N*.3,y0+(r()-.5)*N,N*.7,y0+(r()-.5)*N,N+10,N*r());x.stroke()}
    for(let k=0;k<14;k++){x.fillStyle=`rgba(200,205,215,${.12+r()*.2})`;x.beginPath();x.arc(N*r(),N*r(),1+r()*5,0,7);x.fill()}},
  ruby(x,v,N){gemFacets(x,N,sRand(v*13),.7,.28)},
  emerald(x,v,N){gemFacets(x,N,sRand(v*17),.7,.28)},
  sapphire(x,v,N){gemFacets(x,N,sRand(v*19),.7,.28)},
  mint(x,v,N){const r=sRand(v*29);
    for(let k=0;k<7;k++){x.save();x.translate(N*r(),N*r());x.rotate(r()*6.3);const s=14+r()*14;x.fillStyle="rgba(255,255,255,.32)";x.beginPath();x.moveTo(-s,0);x.quadraticCurveTo(0,-s*.7,s,0);x.quadraticCurveTo(0,s*.7,-s,0);x.fill();
      x.strokeStyle="rgba(40,140,100,.35)";x.lineWidth=1.5;x.beginPath();x.moveTo(-s*.8,0);x.lineTo(s*.8,0);x.stroke();x.restore()}},
  sakura(x,v,N){const r=sRand(v*37);
    for(let k=0;k<5;k++)sakuraFlower(x,N*r(),N*r(),22+r()*20,r()*6.3,.55+r()*.3);
    for(let k=0;k<10;k++){x.save();x.translate(N*r(),N*r());x.rotate(r()*6.3);x.fillStyle="rgba(255,255,255,.6)";x.beginPath();x.ellipse(0,0,6,3.6,0,0,7);x.fill();x.restore()}},
  ocean(x,v,N){const r=sRand(v*41);
    for(let k=0;k<5;k++){const y0=N*(.1+k*.2)+r()*10,A=6+r()*8,kk=.02+r()*.015,ph=r()*6;
      x.beginPath();x.moveTo(0,N);for(let px=0;px<=N;px+=4)x.lineTo(px,y0+Math.sin(px*kk+ph)*A);x.lineTo(N,N);x.closePath();x.fillStyle="rgba(0,40,90,.12)";x.fill();
      x.beginPath();for(let px=0;px<=N;px+=4)px?x.lineTo(px,y0+Math.sin(px*kk+ph)*A):x.moveTo(px,y0+Math.sin(ph)*A);x.strokeStyle="rgba(255,255,255,.55)";x.lineWidth=3;x.stroke()}
    for(let k=0;k<16;k++){x.fillStyle="rgba(255,255,255,.5)";x.beginPath();x.arc(N*r(),N*r(),1+r()*2.5,0,7);x.fill()}},
  pumpkin(x,v,N){
    for(let k=-3;k<=3;k++){const cx=N/2+k*N*.17;x.strokeStyle="rgba(110,35,0,.38)";x.lineWidth=5;x.beginPath();x.moveTo(cx,0);x.quadraticCurveTo(cx+k*N*.07,N/2,cx,N);x.stroke();
      x.strokeStyle="rgba(255,220,150,.22)";x.lineWidth=3;x.beginPath();x.moveTo(cx+10,0);x.quadraticCurveTo(cx+10+k*N*.07,N/2,cx+10,N);x.stroke()}
    const g=x.createRadialGradient(N/2,N/2,N*.1,N/2,N/2,N*.75);g.addColorStop(0,"rgba(255,240,150,.2)");g.addColorStop(1,"rgba(80,20,0,.35)");x.fillStyle=g;x.fillRect(0,0,N,N)},
  xmas(x,v,N){x.save();x.beginPath();x.rect(0,0,N,N);x.rect(22,22,N-44,N-44);x.clip("evenodd");
    x.fillStyle="#fff";x.fillRect(0,0,N,N);x.fillStyle="#d42a2a";for(let k=-N;k<N*2;k+=26){x.beginPath();x.moveTo(k,0);x.lineTo(k+13,0);x.lineTo(k+13-N,N);x.lineTo(k-N,N);x.closePath();x.fill()}x.restore();
    x.strokeStyle="rgba(31,122,63,.5)";x.lineWidth=2;x.strokeRect(22,22,N-44,N-44);
    const holly=(cx,cy,rot)=>{x.save();x.translate(cx,cy);x.rotate(rot);x.fillStyle="#1f7a3f";for(const s of[-1,1]){x.beginPath();x.ellipse(s*14,0,15,7,s*.3,0,7);x.fill()}x.fillStyle="#d42a2a";for(const [bx,by] of[[0,-5],[-5,3],[5,3]]){x.beginPath();x.arc(bx,by,4.5,0,7);x.fill()}x.restore()};
    holly(48,48,-.6);holly(N-48,N-48,2.5)},
  cyber(x,v,N){const r=sRand(v*53),em=glowCanvas(N),g=em.getContext("2d");
    x.strokeStyle="rgba(150,110,255,.1)";x.lineWidth=1;for(let k=0;k<=N;k+=32){x.beginPath();x.moveTo(k,0);x.lineTo(k,N);x.moveTo(0,k);x.lineTo(N,k);x.stroke()}
    const trace=(ctx,col,w)=>{ctx.strokeStyle=col;ctx.lineWidth=w;ctx.lineJoin="round"};
    const paths=[];for(let k=0;k<7;k++){let px=Math.round(r()*8)*32,py=Math.round(r()*8)*32;const pts=[[px,py]];for(let s=0;s<4;s++){if(r()<.5)px+=(r()<.5?-1:1)*32*(1+Math.floor(r()*3));else py+=(r()<.5?-1:1)*32*(1+Math.floor(r()*3));pts.push([px,py])}paths.push([pts,r()<.35?"rgba(255,43,214,.5)":"rgba(132,96,255,.5)"])}
    // traces in violet/pink, thin, with small pads: only the pips are cyan, so they read at a glance
    for(const ctx of[x,g])for(const [pts,col] of paths){ctx.globalAlpha=ctx===g?.45:1;trace(ctx,col,2);ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke();ctx.fillStyle=col;for(const p of[pts[0],pts[pts.length-1]]){ctx.beginPath();ctx.arc(p[0],p[1],2.5,0,7);ctx.fill()}ctx.globalAlpha=1}
    for(const ctx of[x,g]){ctx.strokeStyle="#ff2bd6";ctx.lineWidth=5;ctx.strokeRect(6,6,N-12,N-12);ctx.strokeStyle="#39f3ff";ctx.lineWidth=2;ctx.strokeRect(14,14,N-28,N-28)}
    return em},
  fire(x,v,N){const r=sRand(v*61),em=glowCanvas(N),g=em.getContext("2d");
    // dark cooled rock with molten light in the seams and a hot glow from the edges
    for(let k=0;k<14;k++){x.fillStyle=`rgba(${20+r()*30|0},${8+r()*10|0},4,${.35+r()*.3})`;x.beginPath();x.arc(N*r(),N*r(),18+r()*40,0,7);x.fill()}
    for(const ctx of[x,g]){const eg=ctx.createRadialGradient(N/2,N/2,N*.3,N/2,N/2,N*.75);eg.addColorStop(0,"rgba(255,90,10,0)");eg.addColorStop(1,ctx===g?"rgba(255,90,10,.55)":"rgba(255,90,10,.4)");ctx.fillStyle=eg;ctx.fillRect(0,0,N,N)}
    const cracks=[];for(let k=0;k<4;k++){let px=r()*N,py=r()*N,a=r()*6.3;const pts=[[px,py]];for(let s=0;s<7;s++){a+=(r()-.5)*1.8;px+=Math.cos(a)*16;py+=Math.sin(a)*16;pts.push([px,py])}cracks.push(pts)}
    for(const ctx of[x,g])for(const [w,col] of[[7,"rgba(255,70,10,.35)"],[3.5,"#ff7a1a"],[1.3,"#ffe27a"]]){ctx.strokeStyle=col;ctx.lineWidth=w;ctx.lineCap=ctx.lineJoin="round";for(const pts of cracks){ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke()}}
    return em},
  stars(x,v,N){const em=glowCanvas(N),g=em.getContext("2d"),r=sRand(v*97+3);for(let k=0;k<26;k++){const px=r()*N,py=r()*N,s=.8+r()*2.2;g.fillStyle=`rgba(255,255,255,${.4+r()*.6})`;g.beginPath();g.arc(px,py,s,0,7);g.fill()}
    // a little spiral galaxy on one corner
    const cx=N*(.2+r()*.6),cy=N*(.2+r()*.6);for(let k=0;k<120;k++){const t=k/120*9,rad=t*5,arm=k%2?Math.PI:0;const px=cx+Math.cos(t+arm)*rad,py=cy+Math.sin(t+arm)*rad*.6;x.fillStyle=`rgba(230,210,255,${.5*(1-k/120)})`;x.beginPath();x.arc(px,py,1.6,0,7);x.fill();g.fillStyle=`rgba(255,240,255,${.6*(1-k/120)})`;g.beginPath();g.arc(px,py,1.4,0,7);g.fill()}
    return em},
  starlight(x,v,N){const em=glowCanvas(N),g=em.getContext("2d"),r=sRand(v*131+7),st=[],P=[];
    // a constellation on every face: bright stars joined by thin lines over a dusting of small ones
    for(let k=0;k<44;k++)st.push([r()*N,r()*N,.6+r()*1.6,.35+r()*.5]);for(let k=0;k<5;k++)P.push([N*(.15+r()*.7),N*(.15+r()*.7)]);
    for(const c2 of[x,g]){for(const [px,py,s,a] of st){c2.fillStyle=`rgba(255,255,255,${a})`;c2.beginPath();c2.arc(px,py,s,0,7);c2.fill()}
      c2.strokeStyle="rgba(190,215,255,.6)";c2.lineWidth=1.6;c2.beginPath();P.forEach((p,i)=>i?c2.lineTo(p[0],p[1]):c2.moveTo(p[0],p[1]));c2.stroke();
      for(const p of P){const gr=c2.createRadialGradient(p[0],p[1],0,p[0],p[1],13);gr.addColorStop(0,"rgba(255,255,255,1)");gr.addColorStop(.3,"rgba(190,215,255,.6)");gr.addColorStop(1,"rgba(190,215,255,0)");c2.fillStyle=gr;c2.fillRect(p[0]-13,p[1]-13,26,26)}}
    return em},
  nova(x,v,N){const em=glowCanvas(N),g=em.getContext("2d"),r=sRand(v*211+5),cx=N*(.35+r()*.3),cy=N*(.35+r()*.3),rays=[];
    // the blast: a white-hot heart, gold and rose shells, rays thrown outward
    for(let k=0;k<28;k++)rays.push([r()*6.283,N*(.2+r()*.5),1+r()*3,200+r()*55|0,150+r()*80|0,.25+r()*.45]);
    for(const c2 of[x,g]){const gr=c2.createRadialGradient(cx,cy,0,cx,cy,N*.75);gr.addColorStop(0,"rgba(255,255,240,.95)");gr.addColorStop(.18,"rgba(255,200,110,.7)");gr.addColorStop(.5,"rgba(255,90,150,.35)");gr.addColorStop(1,"rgba(120,40,160,0)");c2.fillStyle=gr;c2.fillRect(0,0,N,N);
      c2.lineCap="round";for(const [a,l,wd,gg,bb,al] of rays){c2.strokeStyle=`rgba(255,${gg},${bb},${al})`;c2.lineWidth=wd;c2.beginPath();c2.moveTo(cx+Math.cos(a)*N*.06,cy+Math.sin(a)*N*.06);c2.lineTo(cx+Math.cos(a)*l,cy+Math.sin(a)*l);c2.stroke()}}
    return em},
  gold(x,v,N){x.strokeStyle="rgba(120,80,10,.45)";x.lineWidth=3;x.strokeRect(18,18,N-36,N-36);x.strokeStyle="rgba(255,250,215,.5)";x.lineWidth=1.5;x.strokeRect(22,22,N-44,N-44);
    x.fillStyle="rgba(120,80,10,.4)";for(const [cx,cy] of[[18,18],[N-18,18],[18,N-18],[N-18,N-18]]){x.beginPath();x.moveTo(cx,cy-9);x.lineTo(cx+9,cy);x.lineTo(cx,cy+9);x.lineTo(cx-9,cy);x.closePath();x.fill()}}
};
// how each skin's surface feels in light
function skinMat(T3,fx,t,em){
  if(fx==="ruby"||fx==="emerald"||fx==="sapphire")return new T3.MeshPhysicalMaterial({map:t,roughness:.18,metalness:.05,clearcoat:.8,clearcoatRoughness:.06,iridescence:.12,iridescenceIOR:1.6});
  if(fx==="cyber")return new T3.MeshStandardMaterial({map:t,roughness:.3,metalness:.35,emissiveMap:em,emissive:0xffffff,emissiveIntensity:1.25});
  if(fx==="fire"||fx==="nova")return new T3.MeshStandardMaterial({map:t,roughness:.75,metalness:.05,emissiveMap:em,emissive:0xffffff,emissiveIntensity:1.5});
  if(fx==="stars"||fx==="starlight")return new T3.MeshPhysicalMaterial({map:t,roughness:.3,clearcoat:.45,clearcoatRoughness:.2,emissiveMap:em,emissive:0xffffff,emissiveIntensity:.9});
  if(fx==="pearl"||fx==="gold"||fx==="marble")return new T3.MeshPhysicalMaterial({map:t,roughness:fx==="gold"?.28:.35,metalness:fx==="gold"?.35:0,clearcoat:1,clearcoatRoughness:.12,iridescence:fx==="pearl"?1:0,iridescenceIOR:1.6,emissive:fx==="gold"?0x2a1a00:0x000000});
  if(fx==="ocean"||fx==="xmas"||fx==="sakura")return new T3.MeshPhysicalMaterial({map:t,roughness:.32,clearcoat:.6,clearcoatRoughness:.2});
  return new T3.MeshStandardMaterial({map:t,roughness:fx==="sheen"?.3:fx==="ink"?.7:.55,metalness:0});
}
if(typeof DTEX!=="undefined")Object.assign(DTEX,{   // 카드 게임 페이지에는 3D 주사위가 없다
  // 블랙홀: 별이 박힌 검은 면, 기울어진 강착 원반, 한가운데 검은 구멍
  blackhole(x,v,N){const em=glowCanvas(N),g=em.getContext("2d"),r=sRand(v*311+7),cx=N*(.5+(r()-.5)*.16),cy=N*(.5+(r()-.5)*.16),tilt=-.5+r();
    for(let k=0;k<26;k++){x.fillStyle=`rgba(255,${220+r()*35|0},${190+r()*60|0},${.25+r()*.5})`;const s=1+r()*2.2;x.fillRect(N*r(),N*r(),s,s)}
    for(const c of[x,g]){c.save();c.translate(cx,cy);c.rotate(tilt);c.scale(1,.36);
      for(let k=0;k<7;k++){c.strokeStyle=`rgba(255,${130+k*18},${30+k*26},${c===g?.5-k*.04:.6-k*.05})`;c.lineWidth=N*(.03-k*.002);c.beginPath();c.arc(0,0,N*(.42-k*.026),0,7);c.stroke()}
      c.restore()}
    for(const c of[x,g]){c.fillStyle="#000";c.beginPath();c.arc(cx,cy,N*.15,0,7);c.fill()}
    for(const c of[x,g]){c.strokeStyle="rgba(255,214,150,.9)";c.lineWidth=N*.012;c.beginPath();c.arc(cx,cy,N*.158,0,7);c.stroke();
      c.strokeStyle="rgba(255,170,80,.75)";c.lineWidth=N*.02;c.beginPath();c.arc(cx,cy,N*.19,Math.PI*1.08+tilt,Math.PI*1.92+tilt);c.stroke()}   // the far side of the disc, bent over the top
    return em},
  // 빅뱅: 한 점에서 뻗는 빛살, 퍼져 나가는 고리, 튀어 나간 알갱이
  bigbang(x,v,N){const em=glowCanvas(N),g=em.getContext("2d"),r=sRand(v*173+3),cx=N*(.5+(r()-.5)*.24),cy=N*(.5+(r()-.5)*.24);
    for(let k=0;k<44;k++){const a=r()*6.283,len=N*(.3+r()*.6),wd=.012+r()*.03;x.fillStyle=`rgba(255,255,${200+r()*55|0},${.14+r()*.22})`;x.beginPath();x.moveTo(cx,cy);x.lineTo(cx+Math.cos(a-wd)*len,cy+Math.sin(a-wd)*len);x.lineTo(cx+Math.cos(a+wd)*len,cy+Math.sin(a+wd)*len);x.fill()}
    for(let k=0;k<3;k++){x.strokeStyle=`rgba(150,60,0,${.22-k*.05})`;x.lineWidth=N*.012;x.beginPath();x.arc(cx,cy,N*(.2+k*.17),0,7);x.stroke()}
    for(let k=0;k<30;k++){const a=r()*6.283,d=N*(.12+r()*.55);x.fillStyle=`rgba(${120+r()*60|0},40,0,${.3+r()*.35})`;x.beginPath();x.arc(cx+Math.cos(a)*d,cy+Math.sin(a)*d,1+r()*2.4,0,7);x.fill()}
    const q=g.createRadialGradient(cx,cy,0,cx,cy,N*.34);q.addColorStop(0,"rgba(255,255,255,.95)");q.addColorStop(.3,"rgba(255,220,130,.5)");q.addColorStop(1,"rgba(255,160,40,0)");g.fillStyle=q;g.fillRect(0,0,N,N);
    const w=x.createRadialGradient(cx,cy,0,cx,cy,N*.2);w.addColorStop(0,"rgba(255,255,255,.95)");w.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=w;x.fillRect(0,0,N,N);
    return em},
  // 해적 금화: 톱니 테두리, 두 겹 테, 구슬 띠, 가운데에 도드라진 해골과 엇갈린 뼈, 긁힌 자국
  doubloon(x,v,N){const r=sRand(v*97+11),c=N/2;
    const vg=x.createRadialGradient(c,c,N*.3,c,c,N*.74);vg.addColorStop(0,"rgba(120,70,8,0)");vg.addColorStop(1,"rgba(90,48,4,.5)");x.fillStyle=vg;x.fillRect(0,0,N,N);   // worn, darker toward the corners
    x.strokeStyle="rgba(90,50,5,.5)";x.lineWidth=N*.012;for(let k=0;k<56;k++){const a=k/56*6.283;x.beginPath();x.moveTo(c+Math.cos(a)*N*.445,c+Math.sin(a)*N*.445);x.lineTo(c+Math.cos(a)*N*.48,c+Math.sin(a)*N*.48);x.stroke()}
    x.strokeStyle="rgba(90,50,5,.55)";x.lineWidth=N*.022;x.beginPath();x.arc(c,c,N*.43,0,7);x.stroke();
    x.strokeStyle="rgba(255,246,200,.7)";x.lineWidth=N*.01;x.beginPath();x.arc(c,c,N*.41,0,7);x.stroke();
    for(let k=0;k<44;k++){const a=k/44*6.283,bx=c+Math.cos(a)*N*.378,by=c+Math.sin(a)*N*.378;x.fillStyle="rgba(90,50,5,.45)";x.beginPath();x.arc(bx+N*.003,by+N*.004,N*.011,0,7);x.fill();x.fillStyle="rgba(255,248,205,.8)";x.beginPath();x.arc(bx,by,N*.008,0,7);x.fill()}   // beading
    // crossed bones, then the skull over them: raised (pale) with a dark edge, so the pips still read on top
    const R=N*.215,lift="rgba(255,248,214,.62)",edge="rgba(74,38,2,.62)";x.lineCap="round";
    for(const sg of[1,-1]){const ax=c-R*1.25,ay=c-R*1.05*sg,bx=c+R*1.25,by=c+R*1.05*sg;
      for(const[col,w]of[[edge,N*.07],[lift,N*.05]]){x.strokeStyle=col;x.lineWidth=w;x.beginPath();x.moveTo(ax,ay);x.lineTo(bx,by);x.stroke()}
      for(const[px,py]of[[ax,ay],[bx,by]])for(const d of[-1,1]){const kx=px+d*N*.022*sg,ky=py-d*N*.022;x.fillStyle=edge;x.beginPath();x.arc(kx,ky,N*.034,0,7);x.fill();x.fillStyle="rgba(255,246,205,.5)";x.beginPath();x.arc(kx,ky,N*.024,0,7);x.fill()}}
    x.lineCap="butt";x.beginPath();x.arc(c,c-R*.18,R*.78,0,7);x.rect(c-R*.42,c+R*.32,R*.84,R*.56);x.fillStyle="rgba(226,178,70,1)";x.fill();x.fillStyle=lift;x.fill();
    x.strokeStyle=edge;x.lineWidth=N*.016;x.beginPath();x.arc(c,c-R*.18,R*.78,Math.PI*.8,Math.PI*2.2);x.stroke();x.strokeRect(c-R*.42,c+R*.4,R*.84,R*.48);
    x.fillStyle="rgba(58,28,2,.88)";for(const d of[-1,1]){x.beginPath();x.ellipse(c+d*R*.31,c-R*.12,R*.21,R*.25,d*.25,0,7);x.fill()}
    x.beginPath();x.moveTo(c,c+R*.1);x.lineTo(c-R*.1,c+R*.32);x.lineTo(c+R*.1,c+R*.32);x.fill();
    x.strokeStyle="rgba(74,40,4,.5)";x.lineWidth=N*.008;for(const d of[-1,0,1]){x.beginPath();x.moveTo(c+d*R*.2,c+R*.5);x.lineTo(c+d*R*.2,c+R*.86);x.stroke()}
    x.strokeStyle="rgba(255,250,215,.55)";x.lineWidth=N*.03;x.lineCap="round";x.beginPath();x.arc(c,c,N*.39,3.5,4.6);x.stroke();
    x.lineCap="butt";for(let k=0;k<9;k++){x.strokeStyle=`rgba(${r()<.5?"70,40,0":"255,250,220"},${.12+r()*.16})`;x.lineWidth=1+r()*1.4;const px=N*(.18+r()*.64),py=N*(.18+r()*.64),a=r()*3.14,l=N*(.04+r()*.1);x.beginPath();x.moveTo(px,py);x.lineTo(px+Math.cos(a)*l,py+Math.sin(a)*l);x.stroke()}},
  // 용 비늘 (서버의 fx 이름은 예전 그대로 "tusk"): 검붉은 비늘이 기와처럼 겹치고, 비늘 틈으로 불빛이 샌다
  tusk(x,v,N){const em=glowCanvas(N),g=em.getContext("2d"),r=sRand(v*53+19),w=N/4,h=w*.96,st=h*.6;
    const bc=document.createElement("canvas");bc.width=bc.height=N;const bq=bc.getContext("2d");bq.fillStyle="#000";bq.fillRect(0,0,N,N);em.__bump=bc;   // height map: each scale rises toward its tip
    const bg=x.createLinearGradient(0,0,N,N);bg.addColorStop(0,"#7a1612");bg.addColorStop(.55,"#3d090b");bg.addColorStop(1,"#170304");x.fillStyle=bg;x.fillRect(0,0,N,N);
    for(let row=Math.ceil(N/st)+1;row>=-1;row--){const y=row*st,off=(row&1)?w/2:0;   // from the bottom up: each row lies over the one below it
      for(let c=-1;c<=4;c++){const cx=c*w+off+w/2,t=r(),hot=r()<.22;
        const path=q=>{q.beginPath();q.moveTo(cx-w*.5,y);q.lineTo(cx+w*.5,y);q.bezierCurveTo(cx+w*.5,y+h*.62,cx+w*.2,y+h*.94,cx,y+h);q.bezierCurveTo(cx-w*.2,y+h*.94,cx-w*.5,y+h*.62,cx-w*.5,y)};
        // the scale throws a shadow on the row under it
        x.save();x.shadowColor="rgba(0,0,0,.85)";x.shadowBlur=N*.035;x.shadowOffsetX=N*.008;x.shadowOffsetY=N*.03;path(x);x.fillStyle="#2a0607";x.fill();x.restore();
        // a domed body: lit from the upper left, falling to near black at the lower right edge
        const q=x.createRadialGradient(cx-w*.16,y+h*.3,w*.03,cx,y+h*.42,w*.72);q.addColorStop(0,`hsl(${8+t*10} 86% ${58+t*10}%)`);q.addColorStop(.3,`hsl(${3+t*8} 82% ${40+t*8}%)`);q.addColorStop(.72,`hsl(${358+t*5} 80% ${20+t*5}%)`);q.addColorStop(1,"hsl(354 76% 7%)");
        path(x);x.fillStyle=q;x.fill();
        x.save();path(x);x.clip();
        const sh=x.createLinearGradient(0,y,0,y+h*.4);sh.addColorStop(0,"rgba(0,0,0,.6)");sh.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=sh;x.fillRect(cx-w*.5,y,w,h*.4);   // tucked under the scale above
        x.strokeStyle="rgba(0,0,0,.6)";x.lineWidth=N*.03;x.beginPath();x.moveTo(cx+w*.5,y+h*.1);x.bezierCurveTo(cx+w*.5,y+h*.62,cx+w*.2,y+h*.94,cx,y+h);x.stroke();                // the dark side of the rim
        x.strokeStyle="rgba(255,196,150,.6)";x.lineWidth=N*.016;x.beginPath();x.moveTo(cx-w*.46,y+h*.3);x.bezierCurveTo(cx-w*.44,y+h*.64,cx-w*.2,y+h*.9,cx-w*.02,y+h*.97);x.stroke(); // the lit side of the rim
        x.restore();
        x.strokeStyle="rgba(255,205,170,.5)";x.lineWidth=N*.008;x.beginPath();x.moveTo(cx-w*.03,y+h*.3);x.lineTo(cx-w*.03,y+h*.88);x.stroke();                                         // the keel: a lit line with its shadow beside it
        x.strokeStyle="rgba(0,0,0,.4)";x.lineWidth=N*.01;x.beginPath();x.moveTo(cx+w*.035,y+h*.3);x.lineTo(cx+w*.035,y+h*.9);x.stroke();
        x.fillStyle="rgba(255,236,214,.55)";x.beginPath();x.ellipse(cx-w*.2,y+h*.36,w*.09,h*.05,-.6,0,7);x.fill();                                                                     // a glint
        path(x);x.strokeStyle="rgba(6,0,0,.9)";x.lineWidth=N*.012;x.stroke();
        const bh=bq.createLinearGradient(0,y,0,y+h);bh.addColorStop(0,"#3a3a3a");bh.addColorStop(.75,"#e8e8e8");bh.addColorStop(1,"#ffffff");path(bq);bq.fillStyle=bh;bq.fill();bq.strokeStyle="#000";bq.lineWidth=N*.014;bq.stroke();
        bq.strokeStyle="rgba(255,255,255,.5)";bq.lineWidth=N*.012;bq.beginPath();bq.moveTo(cx,y+h*.3);bq.lineTo(cx,y+h*.9);bq.stroke();
        path(g);g.fillStyle="#000";g.fill();g.strokeStyle=hot?"rgba(255,170,60,.95)":"rgba(255,96,24,.5)";g.lineWidth=N*(hot?.016:.01);g.stroke()}}                 // glowing seams (the scale itself stays dark)
    return em}
});
const DICE_RECOL={tusk:{bg:["#7a1612","#3d090b","#170304"],pip:"#ffe2a0",red:"#ff9a2e"}};
if(typeof skinMat==="function"){const base=skinMat;
  skinMat=function(T3,fx,t,em){
    if(fx==="blackhole")return new T3.MeshStandardMaterial({map:t,roughness:.35,metalness:.3,emissiveMap:em,emissive:0xffffff,emissiveIntensity:1.4});
    if(fx==="bigbang")return new T3.MeshStandardMaterial({map:t,roughness:.6,metalness:.05,emissiveMap:em,emissive:0xffffff,emissiveIntensity:1.05});
    if(fx==="doubloon")return new T3.MeshPhysicalMaterial({map:t,roughness:.26,metalness:.55,clearcoat:1,clearcoatRoughness:.15,emissive:0x2a1a00});
    if(fx==="tusk"){const m=new T3.MeshPhysicalMaterial({map:t,roughness:.36,metalness:.25,clearcoat:.8,clearcoatRoughness:.18,emissiveMap:em,emissive:0xffffff,emissiveIntensity:1.05});
      try{const bc=em&&em.image&&em.image.__bump;if(bc){m.bumpMap=new T3.CanvasTexture(bc);m.bumpScale=typeof DSCALE_BUMP==="number"?DSCALE_BUMP:2.2}}catch(e){}   // real relief under the light
      return m}
    return base(T3,fx,t,em)}}

function lumL(h){var n=parseInt(h.slice(1),16),c=[n>>16&255,n>>8&255,n&255].map(function(x){x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4);});return .2126*c[0]+.7152*c[1]+.0722*c[2];}
function outlineFor(d,f){
  var ds=d?d.bg.map(function(x){return hex(x,null);}).filter(Boolean):[DEF.die];if(!ds.length)ds=[DEF.die];
  var fs=f&&hex(f.a,null)&&hex(f.b,null)?[f.a,f.b]:[DEF.felt,DEF.felt2];
  var L1=ds.reduce(function(s,x){return s+lumL(x);},0)/ds.length,L2=fs.reduce(function(s,x){return s+lumL(x);},0)/fs.length;
  var ratio=(Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05);
  return ratio<2.6?(L1<.3?"l":"d"):"";
}
function norm(d){
  if(!d)return null;
  var c=DICE_RECOL[d.fx];if(c)d=Object.assign({},d,c);
  if(!Array.isArray(d.bg))return null;
  var st=d.bg.map(function(x){return hex(x,null);}).filter(Boolean);return st.length?d:null;
}
var cache=new Map();
function mats(T3,dIn,f){
  var dl=norm(dIn),stops=dl?dl.bg.map(function(x){return hex(x,null);}).filter(Boolean):[DEF.die],pip=dl?hex(dl.pip,DEF.pip):DEF.pip,red=dl?hex(dl.red,DEF.red):DEF.red,fx=dl&&typeof dl.fx==="string"?dl.fx:null,ring=dl?pipRing(dl):null,ol=outlineFor(dl,f);
  var key=[stops.join(","),pip,red,fx,ol,ring].join("|");if(cache.has(key))return cache.get(key);
  var out=[null];if(cache.size>24)cache.delete(cache.keys().next().value);cache.set(key,out);
  var N=256,cell=.58/3;
  for(var v=1;v<=6;v++){
    var c=document.createElement("canvas");c.width=c.height=N;var x=c.getContext("2d");
    var gr=x.createLinearGradient(0,0,N,N);stops.forEach(function(cc,i){gr.addColorStop(stops.length>1?i/(stops.length-1):0,cc);});
    x.fillStyle=gr;x.fillRect(0,0,N,N);
    if(fx==="stars"){for(const [gx,gy,gr,col] of [[.3,.35,.45,"rgba(170,90,255,.55)"],[.72,.65,.4,"rgba(70,150,255,.45)"],[.6,.25,.25,"rgba(255,120,210,.35)"]]){const rg=x.createRadialGradient(gx*N,gy*N,0,gx*N,gy*N,gr*N);rg.addColorStop(0,col);rg.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=rg;x.fillRect(0,0,N,N)}
      let sd=v*97;const r=()=>(sd=(sd*9301+49297)%233280)/233280;for(let k=0;k<40;k++){x.fillStyle=`rgba(255,255,255,${.35+r()*.6})`;x.beginPath();x.arc(r()*N,r()*N,.6+r()*1.8,0,7);x.fill()}}
    else if(fx==="marble"){let sd=v*53;const r=()=>(sd=(sd*9301+49297)%233280)/233280;
      for(let k=0;k<5;k++){x.strokeStyle=k===4?"rgba(184,134,43,.55)":`rgba(80,84,98,${.45+r()*.25})`;x.lineWidth=k===4?3:3+r()*5;x.beginPath();const y0=N*r();x.moveTo(0,y0);x.bezierCurveTo(N*.3,y0+N*(r()-.5)*.8,N*.65,y0+N*(r()-.5)*.8,N,N*r());x.stroke()}}
    else if(fx==="pearl"){const ir=x.createLinearGradient(0,N,N,0);ir.addColorStop(0,"rgba(255,150,210,.42)");ir.addColorStop(.35,"rgba(150,200,255,.42)");ir.addColorStop(.65,"rgba(170,255,210,.38)");ir.addColorStop(1,"rgba(255,215,160,.38)");x.fillStyle=ir;x.fillRect(0,0,N,N);
      const sh=x.createRadialGradient(N*.32,N*.3,0,N*.32,N*.3,N*.6);sh.addColorStop(0,"rgba(255,255,255,.75)");sh.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=sh;x.fillRect(0,0,N,N)}
    else if(fx==="sheen"||fx==="gold"){const sh=x.createLinearGradient(0,0,N,N);sh.addColorStop(.35,"rgba(255,255,255,0)");sh.addColorStop(.47,"rgba(255,255,255,.6)");sh.addColorStop(.58,"rgba(255,255,255,0)");x.fillStyle=sh;x.fillRect(0,0,N,N)}

    var em=fx&&DTEX[fx]?DTEX[fx](x,v,N):null,eg=em&&em.getContext("2d");
    PIPS[v].forEach(function(p){var rr=p[0],cc=p[1];
      var cx=(.16+(cc-1)*(cell+.05)+cell/2)*N,cy=(.16+(rr-1)*(cell+.05)+cell/2)*N,rad=cell/2*N*(v===1?1.35:1);
      if(ring){x.fillStyle=ring;x.beginPath();x.arc(cx,cy,rad+N*.022,0,Math.PI*2);x.fill();}
      x.fillStyle=v===1?red:pip;x.beginPath();x.arc(cx,cy,rad,0,Math.PI*2);x.fill();
      if(eg){eg.fillStyle=v===1?red:pip;eg.beginPath();eg.arc(cx,cy,rad,0,Math.PI*2);eg.fill();}
    });
    if(ol){x.strokeStyle=ol==="l"?"rgba(255,255,255,.95)":"rgba(20,20,20,.9)";x.lineWidth=16;x.strokeRect(8,8,N-16,N-16);}
    var t=new T3.CanvasTexture(c);t.colorSpace=T3.SRGBColorSpace;t.anisotropy=4;
    var te=null;if(em){te=new T3.CanvasTexture(em);te.colorSpace=T3.SRGBColorSpace;}
    out.push(skinMat(T3,fx,t,te));
  }
  return out;
}
window.YDSKIN={mats:mats,recolor:norm,has:function(fx){return !!DTEX[fx];}};
})();
