/* 눈고개 수비대: 인페르노(101웨이브부터)의 모습. 규칙은 engine.js 의 HLP, 여기서는 그리기만 함.
   몹과 상대 건물은 아직 임시 모양(코드 도형)이고, 같은 이름의 glb(mb_briq, eh_spire …)가 목록에 생기면 그쪽을 씀.
   색 약속: 몹과 건물은 숯·자주·어두운 핏빛에 위쪽만 옅은 재, 예고는 상아색, 주황과 호박색은 우리 편과 용암에만. 번쩍임 없이 천천히만 바뀜 */
(function(){
"use strict";
var CH="#3b3444",CH2="#4d4558",PU="#5a4a74",PU2="#74629a",CR="#6a2c40",CR2="#8a3a50",AS="#cfc6d4",AS2="#b5abbd",IV="#f4ead6",BR="#a9714a",DK="#241f2c";
/* 땅과 하늘 */
var SKY={bg:"#7d6f9c",fogA:62,fogB:140,n:0,hs:"#d8c6e6",hg:"#8a7490",hi:1.5,sun:"#ffcfa6",si:2.35},ICE={bg:"#93a4d4",fogA:70,fogB:150,hs:"#c3d0ff",hg:"#8d86c8",hi:1.45,sun:"#ffd9a6",si:2.5};
window.SDHV=function(T,A){
  var at=A.at,H=Math.PI/2,sp=new T.SphereGeometry(1,14,10),cy=new T.CylinderGeometry(1,1,1,12),hx=new T.CylinderGeometry(1,1,1,6),co=new T.ConeGeometry(1,1,8),bx=new T.BoxGeometry(1,1,1),to=new T.TorusGeometry(1,.14,6,18),ic=new T.IcosahedronGeometry(1,0),tp=new T.CylinderGeometry(.72,1,1,10);
  function eyes(P,x,y,z,r){[-1,1].forEach(function(k){P.push([sp,IV,at(k*x,y,z,0,0,0,[r,r*1.25,r*.6])],[sp,DK,at(k*x,y,z+r*.42,0,0,0,[r*.5,r*.7,r*.4])]);});}
  var RDS=8,sl=new T.SphereGeometry(1,7,5);   /* 배경 물건은 면을 적게 */
  function rod(P,c,a,b,r,r2){var U=new T.Vector3(a[0],a[1],a[2]),V=new T.Vector3(b[0],b[1],b[2]),d=V.clone().sub(U),l=d.length();P.push([new T.CylinderGeometry(r2==null?r:r2,r,l,RDS),c,new T.Matrix4().compose(U.add(V).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()),new T.Vector3(1,1,1))]);}
  /* ───── 몹 ───── {h 키, lift 떠 있는 높이, b 몸, k 따로 움직이는 조각 {이름:[붙는 곳, 도형들]}} */
  var M={};
  /* 구멍탄 꼬마: 구멍이 숭숭 난 연탄 몸, 위에 재가 앉음 */
  function briq(s,c1,c2){var P=[],i,g;P.push([cy,c1,at(0,.82,0,0,0,0,[.52,.86,.52])],[cy,c2,at(0,.46,0,0,0,0,[.54,.1,.54])],[cy,c2,at(0,1.18,0,0,0,0,[.54,.1,.54])],[cy,AS2,at(0,1.27,0,0,0,0,[.5,.06,.5])]);
    for(i=0;i<7;i++){g=i?i/6*6.283:0;P.push([cy,DK,at(i?Math.sin(g)*.31:0,1.305,i?Math.cos(g)*.31:0,0,0,0,[.08,.03,.08])]);}
    eyes(P,.2,.92,.49,.1);P.push([bx,CR2,at(0,.68,.52,0,0,0,[.2,.05,.04])]);
    return {b:P,k:{lgL:[[-.24,.42,0],[[cy,c2,at(0,-.2,0,0,0,0,[.12,.4,.12])],[sp,DK,at(0,-.38,.06,0,0,0,[.15,.09,.2])]]],lgR:[[.24,.42,0],[[cy,c2,at(0,-.2,0,0,0,0,[.12,.4,.12])],[sp,DK,at(0,-.38,.06,0,0,0,[.15,.09,.2])]]],
      amL:[[-.52,.95,0],[[cy,c2,at(-.08,-.2,.04,0,0,-.3,[.09,.44,.09])],[sp,CR,at(-.15,-.42,.05,0,0,0,.13)]]],amR:[[.52,.95,0],[[cy,c2,at(.08,-.2,.04,0,0,.3,[.09,.44,.09])],[sp,CR,at(.15,-.42,.05,0,0,0,.13)]]]}};}
  M.mb_briq=Object.assign(briq(1,CH2,CH),{h:1.4});
  M.mb_xbriq=(function(){var o=briq(1,CH,PU),i,g;for(i=0;i<4;i++){g=i/4*6.283+.5;o.b.push([ic,CR2,at(Math.sin(g)*.5,.75+i%2*.25,Math.cos(g)*.5,i,i,0,.1)]);}o.b.push([to,BR,at(0,.82,0,H,0,0,[.55,.55,.5])]);o.h=1.4;o.z=1.9;return o;})();
  /* 재벼룩: 숯덩이 몸에 접힌 뒷다리 */
  M.mb_flea=(function(){var P=[[sp,PU,at(0,.55,-.05,.2,0,0,[.4,.36,.55])],[sp,AS,at(0,.74,-.12,.2,0,0,[.3,.2,.42])],[sp,CH,at(0,.5,.5,0,0,0,[.25,.24,.25])]];eyes(P,.13,.58,.68,.085);[-1,1].forEach(function(k){rod(P,CH,[k*.08,.68,.6],[k*.2,.98,.85],.025);rod(P,CH2,[k*.25,.45,.25],[k*.45,.02,.45],.05,.03);});
    function leg(k){var L=[];rod(L,PU2,[0,0,0],[k*.18,.42,-.2],.08);rod(L,CH2,[k*.18,.42,-.2],[k*.26,-.45,-.05],.055,.035);return L;}
    return {h:1.05,b:P,k:{lgL:[[-.3,.48,-.2],leg(-1)],lgR:[[.3,.48,-.2],leg(1)]}};})();
  /* 화로 게: 등에 화로 뚜껑을 진 게 */
  function crab(sh,rim){var P=[[sp,CR,at(0,.55,0,0,0,0,[.95,.42,.72])],[sp,sh,at(0,.78,-.05,0,0,0,[.86,.5,.68])],[to,rim,at(0,.68,-.05,H,0,0,[.88,.7,.6])],[cy,CH,at(0,1.24,-.05,0,0,0,[.34,.12,.3])],[cy,AS2,at(0,1.31,-.05,0,0,0,[.26,.05,.22])]],i;
    [-1,1].forEach(function(k){rod(P,CR2,[k*.2,.72,.6],[k*.26,1.05,.75],.05);for(i=0;i<3;i++)rod(P,CR,[k*.75,.5,-.35+i*.3],[k*1.25,.02,-.5+i*.42],.08,.04);});eyes(P,.26,1.08,.78,.11);
    function claw(k){var L=[];rod(L,CR,[0,0,0],[k*.2,.02,.42],.11);L.push([sp,CR2,at(k*.22,.06,.62,0,0,0,[.24,.2,.28])],[co,sh,at(k*.12,.06,.96,H,0,0,[.1,.4,.12])],[co,sh,at(k*.34,.06,.93,H,0,0,[.1,.36,.12])]);return L;}
    return {h:1.45,b:P,k:{amL:[[-.72,.5,.4],claw(-1)],amR:[[.72,.5,.4],claw(1)]}};}
  M.mb_crab=crab(CH2,PU2);M.mb_xcrab=crab("#6d6a80","#8f8ba6");M.mb_xcrab.z=1.6;[-.5,0,.5].forEach(function(x){M.mb_xcrab.b.push([co,"#8f8ba6",at(x,1.28-Math.abs(x)*.25,-.25,-.3,0,-x*.8,[.12,.5,.12])]);});
  /* 그을음 박쥐 */
  M.mb_bat=(function(){var P=[[sp,CH,at(0,.55,0,0,0,0,[.3,.36,.28])],[sp,PU,at(0,.9,.08,0,0,0,[.27,.25,.25])],[co,PU2,at(-.17,1.2,.05,0,0,.2,[.1,.34,.07])],[co,PU2,at(.17,1.2,.05,0,0,-.2,[.1,.34,.07])],[sp,AS,at(0,.72,.2,0,0,0,[.24,.12,.12])],[sp,DK,at(0,.12,0,0,0,0,[.2,.16,.2])]];eyes(P,.12,.94,.3,.08);
    function wing(k){return [[bx,PU,at(k*.42,.06,0,0,0,k*.2,[.8,.04,.4])],[bx,CR,at(k*.98,.04,-.06,0,k*.25,k*-.25,[.5,.035,.32])],[cy,CH,at(k*.5,.12,.18,0,0,H,[.035,1,.035])]];}
    return {h:1.3,lift:1.6,b:P,k:{wgL:[[-.24,.66,0],wing(-1)],wgR:[[.24,.66,0],wing(1)]}};})();
  /* 가마솥 거인: 큰 솥이 몸, 굵은 팔다리 */
  function kett(c1,c2,horn){var P=[[sp,c1,at(0,1.55,0,0,0,0,[1.05,.95,.95])],[cy,c2,at(0,2.12,0,0,0,0,[1.02,.2,.92])],[to,PU2,at(0,2.22,0,H,0,0,[1,.9,.9])],[cy,CR,at(0,2.24,0,0,0,0,[.86,.05,.78])],[cy,BR,at(0,1.75,0,0,0,0,[1.07,.1,.98])]];
    eyes(P,.34,1.62,.88,.15);P.push([bx,DK,at(0,1.22,.86,-.2,0,0,[.62,.14,.12])]);[-1,1].forEach(function(k){P.push([to,CH,at(k*1.02,2.02,0,0,H,0,[.26,.26,.7])]);if(horn)P.push([co,IV,at(k*.7,2.5,.2,0,0,-k*.5,[.13,.55,.13])]);});
    function limb(k,l,c){return [[cy,c,at(k*.08,-l*.45,0,0,0,k*.12,[.22,l,.22])],[sp,CH2,at(k*.14,-l*.95,.05,0,0,0,[.3,.26,.32])]];}
    return {h:2.7,b:P,k:{lgL:[[-.45,.85,0],limb(-1,.78,c2)],lgR:[[.45,.85,0],limb(1,.78,c2)],amL:[[-1,1.7,.1],limb(-1,1.05,c2)],amR:[[1,1.7,.1],limb(1,1.05,c2)],lid:[[0,2.3,0],[[cy,CH2,at(0,.04,0,0,0,0,[.8,.08,.72])],[sp,AS,at(0,.1,0,0,0,0,[.62,.1,.56])],[sp,PU2,at(0,.24,0,0,0,0,.12)]]]}};}
  M.mb_kett=kett(CH,CH2,0);M.mb_xkett=kett("#4a3350",CR,1);M.mb_xkett.z=1.12;
  /* 칼리베아: 네 팔의 대장장이. 앞에 모루를 끌고 다님 */
  M.mb_chal=(function(){var P=[[tp,CR,at(0,.85,0,0,0,0,[.95,1.5,.75])],[sp,CH,at(0,2,0,0,0,0,[.92,.75,.62])],[bx,PU,at(0,1.35,.62,.06,0,0,[1,1.5,.1])],[bx,BR,at(0,2.02,.6,0,0,0,[1.1,.12,.12])],[sp,PU2,at(0,2.95,.1,0,0,0,[.42,.48,.4])],[bx,CH2,at(0,3.02,.36,0,0,0,[.7,.24,.24])],[sp,AS,at(0,3.32,-.02,0,0,0,[.44,.18,.42])]],i;
    for(i=-2;i<3;i++)rod(P,AS2,[i*.16,3.25,-.2],[i*.34,2.2+Math.abs(i)*.1,-.62],.09,.04);eyes(P,.17,3.02,.5,.08);
    P.push([bx,CH2,at(0,.62,1.55,0,0,0,[.95,.3,.5])],[co,CH2,at(.62,.66,1.55,0,0,-H,[.16,.5,.2])],[bx,CH,at(0,.32,1.55,0,0,0,[.4,.4,.34])],[bx,CH2,at(0,.08,1.55,0,0,0,[.7,.16,.5])]);
    function arm(k,ham){var L=[];rod(L,PU2,[0,0,0],[k*.45,-.4,.2],.17,.14);rod(L,PU2,[k*.45,-.4,.2],[k*.32,-.5,.95],.13,.11);L.push([sp,CR2,at(k*.32,-.5,1.02,0,0,0,.17)],[to,BR,at(k*.4,-.45,.55,0,0,0,[.17,.17,.4])]);
      if(ham){rod(L,"#6b4a3a",[k*.32,-.75,1.05],[k*.32,.75,1.1],.06);L.push([bx,"#77728c",at(k*.32,.82,1.1,0,0,0,[.42,.36,.66])],[bx,AS2,at(k*.32,.82,1.45,0,0,0,[.46,.4,.06])]);}
      else{rod(L,"#77728c",[k*.32,-.5,1],[k*.14,-.55,1.55],.045);rod(L,"#77728c",[k*.32,-.42,1],[k*.2,-.45,1.58],.045);}return L;}
    return {h:3.45,z:1.12,b:P,k:{amL:[[-.82,2.35,.05],arm(-1,1)],amR:[[.82,2.35,.05],arm(1,1)],bmL:[[-.8,1.75,.05],arm(-1,0)],bmR:[[.8,1.75,.05],arm(1,0)]}};})();
  /* ───── 상대 건물 ───── 구리 띠와 여섯모 돌은 산장의 온기 장치와 같은 솜씨 */
  function base(P,r,c){P.push([hx,CH,at(0,.18,0,0,.3,0,[r,.36,r])],[hx,c||CH2,at(0,.46,0,0,0,0,[r*.84,.3,r*.84])]);}
  function band(P,y,r){P.push([cy,BR,at(0,y,0,0,0,0,[r,.1,r])]);}
  function pile(P,n,r,c,s){for(var i=0;i<n;i++){var g=i*2.4,d=r*Math.sqrt(i/n);P.push([ic,c[i%c.length],at(Math.sin(g)*d,s*(1.1-d/r*.7)*.6,Math.cos(g)*d,i,i*2,0,s*(.7+(i*7%5)*.1))]);}}
  M.eh_spire=(function(){var P=[],i;base(P,1.15);for(i=0;i<5;i++)P.push([hx,i%2?PU:CH2,at(0,1+i*.72,0,0,i*.2,0,[.66-i*.1,.74,.66-i*.1])]);band(P,1.35,.7);band(P,2.8,.48);P.push([cy,DK,at(0,4.3,0,0,0,0,[.3,.12,.3])]);for(i=0;i<4;i++){var g=i*H;P.push([co,AS2,at(Math.sin(g)*.42,4.2,Math.cos(g)*.42,Math.cos(g)*.4,0,-Math.sin(g)*.4,[.09,.8,.09])]);}return {h:4.6,b:P};})();
  M.eh_cata=(function(){var P=[],i;base(P,1.45);P.push([sp,CR,at(0,1.35,0,0,0,0,[1.15,1.1,1.1])],[sp,AS2,at(0,2.1,-.1,0,0,0,[.8,.36,.75])],[cy,DK,at(0,1.2,1.05,H,0,0,[.42,.2,.42])]);band(P,1.2,1.2);rod(P,CH2,[0,1.7,.4],[0,2.8,1.35],.42,.34);P.push([to,BR,at(0,2.72,1.28,.72,0,0,[.4,.4,.8])]);for(i=0;i<3;i++){var g=i/3*6.283+.5;rod(P,CH,[Math.sin(g)*.9,.7,Math.cos(g)*.9],[Math.sin(g)*1.4,.05,Math.cos(g)*1.4],.14);}return {h:3.1,b:P};})();
  M.eh_beacon=(function(){var P=[],i,g;base(P,1.1);P.push([tp,PU,at(0,1.75,0,0,0,0,[.78,2.4,.78])],[hx,CH,at(0,3.02,0,0,0,0,[.86,.16,.86])],[sp,DK,at(0,3.5,0,0,0,0,[.42,.42,.42])],[co,CH2,at(0,4.15,0,0,0,0,[.85,.6,.85])],[sp,AS,at(0,4.4,0,0,0,0,[.35,.14,.35])]);band(P,1.4,.82);for(i=0;i<6;i++){g=i/6*6.283;rod(P,BR,[Math.sin(g)*.62,3.08,Math.cos(g)*.62],[Math.sin(g)*.62,3.9,Math.cos(g)*.62],.05);}return {h:4.4,b:P};})();
  M.eh_bolt=(function(){var P=[];base(P,1.15);P.push([hx,CH2,at(0,1.4,0,0,0,0,[.55,1.7,.55])],[sp,CR,at(0,2.4,0,0,0,0,.5)]);band(P,1.9,.6);[-1,1].forEach(function(k){rod(P,"#77728c",[k*.3,2.5,0],[k*1.05,3.35,.1],.16,.13);rod(P,"#77728c",[k*1.05,3.35,.1],[k*.28,4.3,.2],.13,.06);});P.push([sp,PU2,at(0,3.4,.1,0,0,0,.3)]);return {h:4.3,b:P};})();
  M.eh_nest=(function(){var P=[],i,g;pile(P,9,1.5,[CH,CH2],.7);P.push([sp,CH2,at(0,.7,0,0,0,0,[1.5,1.7,1.4])],[sp,AS2,at(0,2,-.1,0,0,0,[.9,.45,.85])],[sp,DK,at(0,.75,1.05,0,0,0,[.62,.72,.5])],[to,BR,at(0,.75,1.3,0,0,0,[.62,.7,.6])],[cy,CH,at(.4,2.5,-.2,0,0,-.1,[.26,.9,.26])]);for(i=0;i<5;i++){g=i/5*6.283;rod(P,"#5a4238",[Math.sin(g)*1.5,.05,Math.cos(g)*1.4],[Math.sin(g)*.5,2.1,Math.cos(g)*.5],.08);}return {h:3,b:P};})();
  M.eh_bell=(function(){var P=[],i;base(P,1.3);[-1,1].forEach(function(k){rod(P,"#5a4238",[k*1,.4,0],[k*.8,3.1,0],.14);});rod(P,"#5a4238",[-1.05,3.05,0],[1.05,3.05,0],.14);P.push([tp,BR,at(0,2.15,0,0,0,0,[.62,.95,.62])],[cy,CH,at(0,1.66,0,0,0,0,[.68,.1,.68])]);for(i=0;i<4;i++)P.push([bx,i%2?CR:PU,at(0,.75+i*.16,.95,0,0,0,[1.1-i*.05,.12,.8])]);return {h:3.4,b:P};})();
  M.eh_wall=(function(){var P=[],i;P.push([bx,CH,at(0,.3,0,0,0,0,[5,.6,.9])]);for(i=-2;i<3;i++){rod(P,IV,[i*.95,.5,0],[i*.95+(i>0?-.1:i<0?.1:0),2.6-Math.abs(i)*.2,.3],.2,.16);rod(P,IV,[i*.95,2.6-Math.abs(i)*.2,.3],[i*.75,3.4-Math.abs(i)*.3,-.1],.16,.05);}P.push([bx,CH2,at(0,1.5,0,0,0,0,[4.7,.24,.3])],[bx,BR,at(0,1.5,.17,0,0,0,[.5,.4,.08])]);[-1,1].forEach(function(k){P.push([sp,AS2,at(k*2.3,.62,0,0,0,0,[.4,.16,.5])]);});return {h:3.3,b:P};})();
  /* 거꾸로 선 성채: 사슬 넷에 매달림 */
  M.eh_citadel=(function(){var P=[],i,g,x,z;P.push([hx,CH,at(0,.2,0,0,0,0,[4,.4,4])]);pile(P,10,3.2,[CH,CH2,PU],.7);
    for(i=0;i<4;i++){g=i*H+H/2;x=Math.sin(g)*3.6;z=Math.cos(g)*3.6;P.push([hx,CH2,at(x,3.9,z,0,0,0,[.6,7.6,.6])],[cy,BR,at(x,2.4,z,0,0,0,[.68,.18,.68])],[cy,BR,at(x,6.6,z,0,0,0,[.68,.18,.68])],[co,AS2,at(x,8.2,z,0,0,0,[.7,1.1,.7])]);for(var j=0;j<7;j++)P.push([to,"#77728c",at(x*(.9-j*.1),7.4-j*.18,z*(.9-j*.1),j%2*H,g,0,[.22,.22,.5])]);}
    P.push([hx,PU,at(0,6.7,0,0,0,0,[2,.8,2])],[hx,CR,at(0,5.5,0,0,.3,0,[1.6,1.7,1.6])],[hx,BR,at(0,6.2,0,0,0,0,[2.05,.16,2.05])],[co,PU2,at(0,3.5,0,Math.PI,0,0,[1.35,2.6,1.35])],[co,IV,at(0,1.95,0,Math.PI,0,0,[.3,.9,.3])]);for(i=0;i<6;i++){g=i/6*6.283;P.push([co,CH2,at(Math.sin(g)*1.65,4.9,Math.cos(g)*1.65,Math.PI,0,0,[.36,1.5,.36])],[bx,DK,at(Math.sin(g)*1.5,5.7,Math.cos(g)*1.5,0,g,0,[.36,.6,.2])]);}return {h:8.8,b:P};})();
  M.eh_store=(function(){var P=[];[[-.6,.45,.2],[.55,.45,.1],[0,.45,-.6],[-.05,1.2,-.1]].forEach(function(p,i){P.push([bx,i%2?"#7a5a44":"#8a6a50",at(p[0],p[1],p[2],0,i*.5,0,.8)],[bx,BR,at(p[0],p[1],p[2],0,i*.5,0,[.84,.12,.84])]);});P.push([sp,"#b98a5a",at(.75,.35,.85,0,0,0,[.42,.4,.42])]);return {h:1.9,b:P};})();
  M.eh_cage=(function(){var P=[],i,g;P.push([hx,CH,at(0,.15,0,0,0,0,[1.2,.3,1.2])],[co,CH2,at(0,2.55,0,0,0,0,[1.2,.6,1.2])]);for(i=0;i<8;i++){g=i/8*6.283;rod(P,"#77728c",[Math.sin(g),.2,Math.cos(g)],[Math.sin(g),2.35,Math.cos(g)],.07);}[.9,1.7].forEach(function(y){P.push([to,"#77728c",at(0,y,0,H,0,0,[1.02,1.02,.6])]);});return {h:2.8,b:P};})();
  M.eh_altar=(function(){var P=[],i,g;base(P,1.4,PU);P.push([hx,CH2,at(0,1.05,0,0,0,0,[.7,.9,.7])],[cy,CH,at(0,1.6,0,0,0,0,[1,.2,1])],[sp,AS,at(0,1.75,0,0,0,0,[.8,.3,.8])]);for(i=0;i<3;i++){g=i/3*6.283;P.push([co,PU2,at(Math.sin(g)*1.15,1.5,Math.cos(g)*1.15,0,0,0,[.2,1.9,.2])]);}return {h:2.7,b:P};})();
  M.eh_keg=(function(){var P=[];P.push([sp,CR,at(0,.9,0,0,0,0,[.9,.9,.9])],[cy,CH,at(0,1.75,0,0,0,0,[.42,.3,.42])],[cy,IV,at(0,1.98,0,0,0,0,[.34,.16,.34])],[sp,PU,at(-1,.5,.4,0,0,0,.5)],[cy,CH,at(-1,.98,.4,0,0,0,[.24,.18,.24])]);P.push([cy,BR,at(0,.9,0,0,0,0,[.92,.12,.92])]);return {h:2.3,b:P};})();

  /* 모델 표에 올리기: 몸 한 덩이 + 따로 움직이는 조각들 */
  /* 몹은 조각마다 따로 그리지 않고, 조각을 뼈 하나씩에 묶은 한 몸으로 만듦(한 마리에 한 번만 그림). 뼈 이름은 조각 이름 그대로라 move 는 같음 */
  function skin(d){var g=new T.Group(),L=[["body",[0,0,0],d.b]],B=[],P=[],N=[],C=[],I=[],W=[],k;for(k in d.k)L.push([k,d.k[k][0],d.k[k][1]]);
    L.forEach(function(q,j){var o=new T.Bone(),e=A.merged(q[2]),p=e.attributes.position,n=e.attributes.normal,c=e.attributes.color,i;o.name=q[0];o.position.set(q[1][0],q[1][1],q[1][2]);g.add(o);B.push(o);
      for(i=0;i<p.count;i++){P.push(p.getX(i)+q[1][0],p.getY(i)+q[1][1],p.getZ(i)+q[1][2]);N.push(n.getX(i),n.getY(i),n.getZ(i));C.push(c.getX(i),c.getY(i),c.getZ(i));I.push(j,0,0,0);W.push(1,0,0,0);}});
    var o=new T.BufferGeometry(),m;o.setAttribute("position",new T.Float32BufferAttribute(P,3));o.setAttribute("normal",new T.Float32BufferAttribute(N,3));o.setAttribute("color",new T.Float32BufferAttribute(C,3));o.setAttribute("skinIndex",new T.Uint16BufferAttribute(I,4));o.setAttribute("skinWeight",new T.Float32BufferAttribute(W,4));
    m=new T.SkinnedMesh(o,A.VC());m.name="skin";m.castShadow=!A.SOFT;m.frustumCulled=false;g.updateMatrixWorld(true);g.add(m);m.bind(new T.Skeleton(B));m.computeBoundingSphere();return g;}
  function make(n){if(/^mb_/.test(n)){var e=M[n],f=(e.z||1)/A.BIG*(A.BIG>1?1.22:1);return {g:skin(e),s:f,h:e.h*f,clips:{},L:{},lift:e.lift||0,hv:1};}
    var d=M[n],g=new T.Group(),m=new T.Mesh(A.merged(d.b),A.VC()),k,q,bl=/^mb_/.test(n)?A.BIG:1,z=d.z||1;m.castShadow=!A.SOFT;m.frustumCulled=false;m.name="body";g.add(m);
    for(k in d.k){q=new T.Group();q.name=k;q.position.set(d.k[k][0][0],d.k[k][0][1],d.k[k][0][2]);m=new T.Mesh(A.merged(d.k[k][1]),A.VC());m.castShadow=!A.SOFT;m.frustumCulled=false;q.add(m);g.add(q);}
    return {g:g,s:z/bl*(bl>1?1.22:1),h:d.h*z/bl*(bl>1?1.22:1),clips:{},L:{},lift:d.lift||0,hv:1};}
  function names(){return Object.keys(M);}

  /* 움직임 흉내: 걷기는 다리와 팔을 번갈아, 공격은 앞으로 숙임. q 는 규칙의 몹 상태(없을 수도 있음) */
  function bit(a,n){a.hb=a.hb||{};if(a.hbO!==a.b){a.hbO=a.b;a.hb={};}if(!(n in a.hb))a.hb[n]=a.b.getObjectByName(n)||null;return a.hb[n];}
  function mix(a,b,k){return a+(b-a)*k;}
  function tint(a,q,dt){
    if(!q||!/^mb_x?(crab|kett)$/.test(a.n)&&!q.fg)return;
    if(a.hmB!==a.b){a.hmB=a.b;a.hm=A.VC().clone();a.b.traverse(function(o){if(o.isMesh)o.material=a.hm;});a.hc=[1,1,1,0];}
    var w=q.sb>0?[1.7,1.6,1.65,0]:q.hot?[1.15,.8,.85,.55]:q.he>.3?[1.05,.92,.95,.18*Math.min(1,q.he/4)]:q.cq_>A.now()&&q.cq_<A.now()+60?[.82,1.05,1.35,0]:[1,1,1,0],c=a.hc,k=Math.min(1,dt*4);
    for(var i=0;i<4;i++)c[i]=mix(c[i],w[i],k);if(a.hm.color)a.hm.color.setRGB(c[0],c[1],c[2]);if(a.hm.emissive)a.hm.emissive.setRGB(.42*c[3],.05*c[3],.1*c[3]);
    if(q.fg&&!a.arm_){a.arm_=1;var P=[[tp,"#8f8ba6",at(0,a.h*.55,0,0,0,0,[a.h*.42,a.h*.34,a.h*.42])],[cy,BR,at(0,a.h*.4,0,0,0,0,[a.h*.45,a.h*.05,a.h*.45])],[co,"#8f8ba6",at(-a.h*.42,a.h*.72,0,0,0,.6,[a.h*.1,a.h*.3,a.h*.1])],[co,"#8f8ba6",at(a.h*.42,a.h*.72,0,0,0,-.6,[a.h*.1,a.h*.3,a.h*.1])]],m=new T.Mesh(A.merged(P),A.VC());m.castShadow=!A.SOFT;a.o.add(m);}}
  function move(a,dt){
    var q=a.hq,b=a.b,n=a.n,k,w,mv=a.base==="move"||a.base==="charge",L=bit(a,"lgL"),R=bit(a,"lgR"),l=bit(a,"amL"),r=bit(a,"amR"),W1,W2;
    if(/^eh_/.test(n)){a.wob=Math.max(0,a.wob-dt*2.5);a.sq=Math.max(0,a.sq-dt*5);
      if(a.brk){a.hk=a.rubNow?1:Math.min(1,(a.hk||0)+dt*.8);w=a.hk*a.hk;k=a.o.position.x>0?-1:1;b.position.y=-a.h*.66*w;b.rotation.z=k*.22*w;b.rotation.x=.1*w;return;}
      b.scale.y=b.scale.x*(1+Math.sin(a.wob*Math.PI)*.05);b.rotation.z=Math.sin(a.sq*20)*a.sq*.015;return;}
    a.ht_=(a.ht_||a.t*1.7)+dt*(mv?(n==="mb_flea"?11:/kett|chal|crab/.test(n)?4.6:8.5):1.8);w=a.ht_;tint(a,q,dt);
    if(a.down){return;}
    a.wob=Math.max(0,a.wob-dt*2.4);a.sq=Math.max(0,a.sq-dt*4);var at_=Math.sin(a.wob*Math.PI),s=mv?Math.sin(w):0,lf=a.m.lift;
    b.rotation.x=mix(b.rotation.x,at_*.38,Math.min(1,dt*14));b.rotation.z=(mv?s*.06:0)-a.sq*.09*Math.sin(a.sq*18);
    var y=mv?Math.abs(Math.cos(w))*(n==="mb_flea"?.22:.07):Math.sin(w)*.015;
    if(L){L.rotation.x=s*.75;R.rotation.x=-s*.75;}
    if(l&&n!=="mb_chal"){l.rotation.x=/crab/.test(n)?-.15+Math.sin(w)*.12-at_*.7:-s*.6-at_*1.7;r.rotation.x=/crab/.test(n)?-.15-Math.sin(w)*.12-at_*.7:s*.6-at_*1.7;}
    if((k=bit(a,"lid"))){k.position.y=2.3+Math.abs(Math.sin(w*1.3))*.05;k.rotation.z=Math.sin(w*1.3)*.05;if(Math.random()<dt*2.4)A.puff(a.o.position.x+A.rnd(.8),a.h*a.sc,a.o.position.z+A.rnd(.6),A.rnd(.2),.9,0,.3,.35,1.3,"#8d8298",.42);}
    if(n==="mb_flea"&&q){if(q.cr_>0){b.scale.y=b.scale.x*.62;}else b.scale.y=mix(b.scale.y,b.scale.x,Math.min(1,dt*12));if(q.hop){k=Math.min(1,q.hop.t/q.hop.T);y=Math.sin(k*Math.PI)*1.5;b.rotation.x=.5*(k-.5);if(L)L.rotation.x=R.rotation.x=.9*Math.sin(k*Math.PI);}}
    if((W1=bit(a,"wgL"))){W2=bit(a,"wgR");k=Math.sin(a.t*(q&&q.hv>0?13:9));W1.rotation.z=-.15-k*.6;W2.rotation.z=.15+k*.6;y=lf*(1+(a.lf||0))+Math.sin(a.t*2.4)*.1;b.position.y=y;if(q&&q.hv>0&&Math.random()<dt*16)A.puff(a.o.position.x+A.rnd(.8),1.9,a.o.position.z+A.rnd(.8),0,-1.3,0,.22,.12,1,"#3a3342",.7,0);return;}
    if(/briq/.test(n)&&Math.random()<dt*(n==="mb_briq"?.9:4))A.puff(a.o.position.x+A.rnd(.3),a.h*a.sc,a.o.position.z+A.rnd(.3),A.rnd(.15),.8,0,n==="mb_briq"?.16:.34,.3,1.2,"#8d8298",.4);
    if(n==="mb_chal"){var c=q&&q.cs,B=bit(a,"bmL"),D=bit(a,"bmR"),f;if(c&&c.k==="forge"){f=c.t*2.2;W1=Math.max(0,Math.sin(f*Math.PI));W2=Math.max(0,Math.sin((f+1)*Math.PI));l.rotation.x=mix(l.rotation.x,.35-1.5*W1,Math.min(1,dt*14));r.rotation.x=mix(r.rotation.x,.35-1.5*W2,Math.min(1,dt*14));B.rotation.x=D.rotation.x=.12;
          k=Math.floor(f);if(a.fgk!==k){a.fgk=k;A.burst(c.x,1.35,c.z,5,"#ffd9a0",2.2,.12,.4,-6);A.sound("anvil");}}
        else if(c&&(c.k==="pour"||c.k==="smash")){a.fk=c.k;a.fkt=0;f=Math.min(1,c.t/c.T);f=f*f*(3-2*f);k=Math.min(1,dt*9);   /* 쇳물: 아래 두 팔이 배의 용광로에서 떠 뒤로 젖힘. 망치: 위 두 팔을 머리 위로 */
          if(c.k==="pour"){B.rotation.x=D.rotation.x=mix(B.rotation.x,.55-2.5*f,k);l.rotation.x=mix(l.rotation.x,.1,k);r.rotation.x=mix(r.rotation.x,.1,k);b.rotation.x=.16-.34*f;if(Math.random()<dt*14)A.puff(a.o.position.x+Math.sin(a.ry)*1.1+A.rnd(.7),1.2+f*2.2,a.o.position.z+Math.cos(a.ry)*1.1+A.rnd(.7),0,.7,0,.24,.12,.7,"#ffa050",.7,-1);}
          else{l.rotation.x=mix(l.rotation.x,-2.5*f,k);r.rotation.x=mix(r.rotation.x,-2.5*f,k);B.rotation.x=D.rotation.x=.2;b.rotation.x=-.26*f;}}
        else if(a.fk&&(a.fkt+=dt)<.5){f=Math.min(1,a.fkt/.13);k=a.fkt>.3?(a.fkt-.3)/.2:0;   /* 내뿌리고 내려친 뒤 제자리로 */
          if(a.fk==="pour"){B.rotation.x=D.rotation.x=mix(mix(-1.95,.5,f),0,k);b.rotation.x=mix(-.18,.3*(1-k),f);}
          else{l.rotation.x=r.rotation.x=mix(mix(-2.5,.62,f),-.25,k);b.rotation.x=mix(-.26,.42*(1-k),f);}}
        else if(q&&q.opn>0){l.rotation.x=mix(l.rotation.x,.9,Math.min(1,dt*6));r.rotation.x=mix(r.rotation.x,.8,Math.min(1,dt*6));b.rotation.x=.28+Math.sin(a.t*3)*.03;}
        else{l.rotation.x=mix(l.rotation.x,-.25+s*.12-at_*1.5,Math.min(1,dt*10));r.rotation.x=mix(r.rotation.x,-.25-s*.12-at_*1.5,Math.min(1,dt*10));B.rotation.x=-s*.2;D.rotation.x=s*.2;}}
    b.position.y=y;}

  /* ───── 땅 ───── 깊어질수록 지옥의 특징이 하나씩 드러남(사용자 12-28)
     0 녹는 땅(101~): 눈이 얼룩으로 남고 재 땅이 갈라짐, 땅 끝은 용암 바다   1 불의 강(108~): 눈이 다 녹고 돌판 사이로 불빛, 돌기둥과 불티
     2 뼈의 들(121~): 갈비뼈, 해골, 사슬                                    3 지옥문 앞(141~): 뿔 기둥과 뿔 문, 타는 화로, 가장 짙은 핏빛 */
  var STG=[
    {bg:"#4a2230",hs:"#dcaea8",hg:"#b85c48",hi:1.42,sun:"#ffb890",si:2.25,g:["#54434e","#3e2f3a","#6a5661"],rd:["#8c7a80","#32252d","#83737a","#998990","#a7989e"],sn:1,sm:.8,gr:.32,lv:.62,em:.5},
    {bg:"#451a22",hs:"#e0a79c",hg:"#c25438",hi:1.4,sun:"#ffad80",si:2.25,g:["#4d3f49","#3a2e38","#625058"],rd:["#8a7478","#2c2028","#7f6c71","#948085","#a29095"],sn:0,sm:.85,gr:.68,lv:.78,em:.75},
    {bg:"#40101a",hs:"#e6b0a2",hg:"#b8503c",hi:1.4,sun:"#ff9c70",si:2.25,g:["#46343c","#34252c","#5e464a"],rd:["#a08c80","#2a1a1e","#8d786f","#a59286","#b5a497"],sn:0,sm:1,gr:.75,lv:.85,em:1},
    {bg:"#320810",hs:"#e8aa9c",hg:"#b84632",hi:1.42,sun:"#ffa07c",si:2.3,g:["#3a2830","#291a21","#523439"],rd:["#6e4a48","#1c0c10","#8e7e76","#a69790","#b8aaa2"],sn:0,sm:1.1,gr:1,lv:.95,em:1.3}],ST=0,LVY=-1.35;
  function stageOf(w){return w<108?0:w<121?1:w<141?2:3;}
  function stage(w){var n=stageOf(w),q=STG[n];if(ST!==n||SKY.bg!==q.bg){ST=n;["bg","hs","hg","hi","sun","si"].forEach(function(k){SKY[k]=q[k];});SKY.n=n+1;}return n;}
  /* 다음 구간의 그림을 미리 만들 때만 잠깐 그 구간인 것처럼 */
  function as(n,f){var o=ST;ST=n;try{return f();}finally{ST=o;}}
  function warmUp(){treeG();rockG();if(ST>1){gx("rib",ribG);gx("skull",skullG);gx("bone",boneG);gx("chn",chainG);}if(ST>2){gx("horn",hornG);gx("braz",brazG);gx("gate",gateG);}}
  /* 이어 붙는 돌판 무늬: r 갈라진 틈까지의 거리, g 구름, b 돌판마다 다른 밝기 */
  var TL=null;
  function tile(){if(TL)return TL;var n=A.MOB||A.SOFT?256:512,N=8,R=A.mulb(31),P=[],i,j,x,y,a,b,D=new Uint8Array(n*n*4),V=[];
    for(i=0;i<N*N;i++)P.push([R(),R(),R()]);for(i=0;i<256;i++)V.push(R());
    function vn(u,v,p){var x0=Math.floor(u),y0=Math.floor(v),f=u-x0,g=v-y0;f=f*f*(3-2*f);g=g*g*(3-2*g);function h(q,r){return V[((q%p+p)%p*17+(r%p+p)%p*31)&255];}return mix(mix(h(x0,y0),h(x0+1,y0),f),mix(h(x0,y0+1),h(x0+1,y0+1),f),g);}
    for(y=0;y<n;y++)for(x=0;x<n;x++){var u=x/n*N,v=y/n*N,w=vn(x/n*16,y/n*16,16)-.5,cx,cy_,d1=9,d2=9,id=0;u+=w*.45;v+=(vn(x/n*16+5,y/n*16+9,16)-.5)*.45;cx=Math.floor(u);cy_=Math.floor(v);
      for(j=-1;j<2;j++)for(i=-1;i<2;i++){a=cx+i;b=cy_+j;var q=P[((b%N+N)%N)*N+(a%N+N)%N],dx=a+q[0]-u,dy=b+q[1]-v,d=Math.sqrt(dx*dx+dy*dy);if(d<d1){d2=d1;d1=d;id=q[2];}else if(d<d2)d2=d;}
      i=(y*n+x)*4;D[i]=Math.min(255,(d2-d1)*400);D[i+1]=(vn(x/n*4,y/n*4,4)*.6+vn(x/n*8,y/n*8,8)*.4)*255;D[i+2]=id*255;D[i+3]=255;}
    var t=new T.DataTexture(D,n,n,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=A.SOFT?1:A.MOB?2:4;t.needsUpdate=true;
    function cv(f){var c=document.createElement("canvas"),g,I,k,o;c.width=c.height=n;g=c.getContext("2d");I=g.createImageData(n,n);for(k=0;k<n*n;k++){o=f(D[k*4]/255,D[k*4+1]/255,D[k*4+2]/255);I.data[k*4]=o[0];I.data[k*4+1]=o[1];I.data[k*4+2]=o[2];I.data[k*4+3]=o[3]*255;}g.putImageData(I,0,0);return c;}
    function ss(a,b,x){x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x);}
    return TL={t:t,dark:cv(function(r,g,b){var e=1-ss(.05,.2,r);return e>.02?[24,12,18,e*.72]:b<.5?[20,10,18,(.5-b)*.42]:[196,160,160,(b-.5)*.2];}),
      glow:cv(function(r,g){var e=1-ss(.03,.15,r),h=1-ss(0,.4,r),k=ss(.34,.62,g);return [255,mix(58,168,e*k),mix(14,70,e*k*k),(e*.95+h*.3)*k];})};}
  function pat(g,n,GS,c,m,a){var s=m/GS*n/c.width,p=g.createPattern(c,"repeat");g.save();g.globalAlpha=a;g.scale(s,s);g.fillStyle=p;g.fillRect(0,0,n/s,n/s);g.restore();}
  function ash(seed,GS,dark){
    var n=Math.round((A.SOFT||A.MOB?1024:2048)*Math.min(1.25,GS/100)),c=document.createElement("canvas"),g,R=A.mulb(seed),q=STG[ST],i,x,y,r,w;c.width=c.height=n;g=c.getContext("2d");
    g.fillStyle=q.g[0];g.fillRect(0,0,n,n);
    for(i=0;i<170;i++){x=R()*n;y=R()*n;r=n*(.03+R()*.08);w=g.createRadialGradient(x,y,0,x,y,r);g.globalAlpha=.5;w.addColorStop(0,q.g[i%3?1:2]);w.addColorStop(1,q.g[i%3?1:2]+"00");g.fillStyle=w;g.fillRect(x-r,y-r,r*2,r*2);}g.globalAlpha=1;
    pat(g,n,GS,tile().dark,22,.9);
    for(i=0;i<2600;i++){g.fillStyle=(R()<.4?"rgba(214,186,188,":"rgba(24,12,18,")+(.1+R()*.2)+")";g.fillRect(R()*n,R()*n,1.8,1.8);}
    /* 남은 눈: 처음에는 군데군데, 그다음부터는 산장 곁에만 */
    return {c:c,g:g,n:n,R:R,hell:1,st:ST,rd:q.rd,GS:GS,snow:function(X,Z,near){var L=[],k,j;if(q.sn)for(k=0;k<95;k++)L.push([(R()-.5)*92,-60+R()*72,.6+R()*1.5]);if(near)for(k=0;k<(q.sn?26:12-ST*3);k++)L.push([(R()-.5)*18,10.5+R()*9,1.2+R()*2]);
      L.forEach(function(p){for(j=0;j<7;j++){var a=j*.9+R(),d=p[2]*.55*R(),x=X(p[0]+Math.cos(a)*d)*n,y=Z(p[1]+Math.sin(a)*d*.7)*n,r=p[2]*(.35+R()*.4)/GS*n;g.fillStyle="rgba(178,172,204,.34)";g.beginPath();g.ellipse(x,y+r*.1,r*1.08,r*.74,a,0,7);g.fill();}for(j=0;j<5;j++){var a2=j*1.3+R(),d2=p[2]*.4*R();g.fillStyle="rgba(226,222,238,.42)";g.beginPath();g.ellipse(X(p[0]+Math.cos(a2)*d2)*n,Z(p[1]+Math.sin(a2)*d2*.7)*n,p[2]*.34/GS*n,p[2]*.24/GS*n,a2,0,7);g.fill();}});}};}
  /* 틈으로 새는 불빛(emissiveMap). o={X,Z 자리→0~1, spots 놓을 수 있는 칸, cell, roads:[[점들,폭]…], flat(x,z) 노는 땅인가} */
  function ember(K,o){
    var n=A.SOFT||A.MOB?1024:2048,c=document.createElement("canvas"),g,q=STG[ST],s=n/K.GS,R=K.R,i,j,h=o.cell/2-.1;c.width=c.height=n;g=c.getContext("2d");g.fillStyle="#000";g.fillRect(0,0,n,n);
    pat(g,n,K.GS,tile().glow,22,Math.min(1,q.sm));
    /* 칸 안은 어둡게 덮고, 돌판 사이의 틈만 군데군데 빛남 */
    o.spots.forEach(function(p){var x=o.X(p.x-h)*n,y=o.Z(p.z-h)*n;g.fillStyle="rgba(0,0,0,"+(ST?.72:.62)+")";g.fillRect(x,y,h*2*s,h*2*s);});
    g.lineCap="round";o.spots.forEach(function(p){for(j=0;j<2;j++){var v=R();if(v>q.gr)continue;var x=o.X(p.x-h-.1)*n,y=o.Z(p.z-h-.1)*n,l=(h*2+.1)*s,a=j?[x,y+l*.06,x,y+l*.94]:[x+l*.06,y,x+l*.94,y];
      var wb=[0,(R()-.5)*.34,(R()-.5)*.34,(R()-.5)*.34],wk=[1,1.35,1.35,1.6][ST];[["#5a1408",.3*wk],["#c8421a",.14*wk],["#ff9a48",.05*wk]].forEach(function(w){g.globalAlpha=.35+.6*(1-v/q.gr);g.strokeStyle=w[0];g.lineWidth=w[1]*s;g.beginPath();g.moveTo(a[0],a[1]);for(i=1;i<4;i++)g.lineTo(a[0]+(a[2]-a[0])*i/4+(j?1:0)*wb[i]*s,a[1]+(a[3]-a[1])*i/4+(j?0:1)*wb[i]*s);g.lineTo(a[2],a[3]);g.stroke();});}});g.globalAlpha=1;
    /* 용암에 닿은 벼랑: 아래로 갈수록 붉게 */
    var m=A.SOFT||A.MOB?100:150,H2=document.createElement("canvas"),k,I;H2.width=H2.height=m;k=H2.getContext("2d");I=k.createImageData(m,m);
    for(j=0;j<m;j++)for(i=0;i<m;i++){var wx=((i+.5)/m-.5)*K.GS,wz=((j+.5)/m-.5)*K.GS+(o.gz||0),y=A.hgt(wx,wz),e=Math.max(0,Math.min(1,(-y-.1)/1.2));I.data[(j*m+i)*4]=255;I.data[(j*m+i)*4+1]=54+50*e;I.data[(j*m+i)*4+2]=20;I.data[(j*m+i)*4+3]=e*e*150;}
    k.putImageData(I,0,0);g.imageSmoothingEnabled=true;g.drawImage(H2,0,0,n,n);
    /* 길은 불빛 없이: 몹이 잘 보이게. 마지막 구간만 길섶에 가는 불씨 */
    g.lineCap=g.lineJoin="round";[[2,"#000"]].concat(ST>2?[[1.9,"#7a1408"],[1.62,"#e0481a"],[1.45,"#000"]]:[]).forEach(function(w){o.roads.forEach(function(r){g.strokeStyle=w[1];g.lineWidth=(r[1]+w[0])*s;g.beginPath();r[0].forEach(function(p,i){g[i?"lineTo":"moveTo"](o.X(p[0])*n,o.Z(p[1])*n);});g.stroke();});});
    /* 지옥문 앞: 가운데 둥근 터에 붉은 문양 */
    if(ST>2&&o.home){g.save();g.translate(o.X(0)*n,o.Z(-14)*n);g.fillStyle="#000";g.beginPath();g.arc(0,0,3*s,0,7);g.fill();[["#6a1206",.34],["#f0521e",.13]].forEach(function(w){g.strokeStyle=w[0];g.lineWidth=w[1]*s;g.beginPath();g.arc(0,0,2.75*s,0,7);g.stroke();g.beginPath();g.arc(0,0,2.2*s,0,7);g.stroke();g.beginPath();for(i=0;i<8;i++){var a=i*3*Math.PI/4-H;g[i?"lineTo":"moveTo"](Math.cos(a)*2.2*s,Math.sin(a)*2.2*s);}g.closePath();g.stroke();});g.restore();}
    if(o.home){var x0=o.X(0)*n,y0=o.Z(16)*n,r0=13*s,a0=g.createRadialGradient(x0,y0,r0*.5,x0,y0,r0);a0.addColorStop(0,"#000");a0.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=a0;g.fillRect(x0-r0,y0-r0,r0*2,r0*2);}
    var tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=A.SOFT?1:4;return tx;}
  /* 용암 바다: 땅 끝 아래에 깔림. 식은 딱지가 천천히 떠다니고 틈이 밝음 */
  var SM=null;
  function sea(grp,z){
    if(!SM)SM=new T.ShaderMaterial({uniforms:{t:{value:0},m:{value:tile().t},l:{value:1},fc:{value:new T.Color()},fn:{value:60},ff:{value:150}},
      vertexShader:"varying vec2 w;varying float d;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xz;vec4 v=viewMatrix*p;d=-v.z;gl_Position=projectionMatrix*v;}",
      fragmentShader:"uniform sampler2D m;uniform float t,l,fn,ff;uniform vec3 fc;varying vec2 w;varying float d;void main(){vec3 b=texture2D(m,w*.021+vec2(t*.0032,-t*.0021)).rgb;vec2 o=vec2(b.g,b.b*.0+b.g)*.16;vec3 a=texture2D(m,w*.026+o+vec2(-t*.0040,t*.0052)).rgb;"+
        "float h=smoothstep(.40,.66,b.g*.8+a.g*.2+.05*sin(t*.4+w.x*.08)),s=1.-smoothstep(.0,mix(.13,.75,h),a.r);vec3 c=mix(vec3(.030,.006,.009),vec3(.075,.012,.012),a.b);c=mix(c,vec3(.62,.065,.012),h*.72);c=mix(c,vec3(.88,.17,.022),s*(.5+.4*h));c=mix(c,vec3(1.,.40,.075),s*s*h*.7);"+
        "c*=l;c=mix(c,fc,smoothstep(fn,ff,d)*.85);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}"});
    SM.uniforms.l.value=STG[ST].lv;var g=new T.Mesh(seaGeo(z||0),SM);g.position.y=LVY;g.frustumCulled=false;g.name="sea";g.renderOrder=1;grp.add(g);}
  /* 땅에 가려지는 곳은 그리지 않음(태블릿에서 화면을 두 번 칠하던 것). 땅이 용암보다 낮아지는 칸만, 줄마다 이어 붙여 네모로 */
  function seaGeo(z0){var C=5,N=30,P=[],I=[],Y=[],i,j,a,b,n=N*2+1;for(j=0;j<=n;j++)for(i=0;i<=n;i++)Y.push(A.hgt((i-N)*C,z0+(j-N)*C));
    function open(i,j){var x=(i-N)*C,z=z0+(j-N)*C;for(a=0;a<2;a++)for(b=0;b<2;b++)if(Y[(j+b)*(n+1)+i+a]<LVY+.3)return true;for(a=1;a<5;a++)for(b=1;b<5;b++)if(A.hgt(x+a*C/5,z+b*C/5)<LVY+.3)return true;return false;}
    for(j=0;j<N*2;j++)for(i=0;i<N*2;i++){if(!open(i,j))continue;a=i;while(i+1<N*2&&open(i+1,j))i++;var x0=(a-i-1)*C,x1=(i+1-N)*C,z1=z0+(j-N)*C,k=P.length/3;x0+=x1;P.push(x0,0,z1,x0,0,z1+C,x1,0,z1+C,x1,0,z1);I.push(k,k+1,k+2,k,k+2,k+3);}
    var g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(P,3));g.setIndex(I);return g;}
  /* 불티: 용암에서 천천히 올라와 사라짐 */
  var EM=null,EMN=A.SOFT?40:A.MOB?44:240;
  function embers(par,time,cam,k){if(!EM){var g=new T.BufferGeometry(),p=new Float32Array(EMN*3),i;for(i=0;i<EMN*3;i++)p[i]=Math.random();g.setAttribute("position",new T.BufferAttribute(p,3));
      EM=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:{value:0},c:{value:new T.Vector3()},k:{value:0},s:{value:1}},
        vertexShader:"uniform float t,k,s;uniform vec3 c;varying float a;void main(){vec3 q=position;float h=fract(q.y+t*(.035+q.x*.03)),W=c.z*1.5;vec3 p=vec3(q.x*W+sin(t*.6+q.z*40.)*1.3+t*.5,h*13.-.8,q.z*W+cos(t*.45+q.x*30.)*1.1);p.x=mod(p.x-c.x,W)-W*.5+c.x;p.z=mod(p.z-c.y,W)-W*.5+c.y;a=smoothstep(0.,.12,h)*(1.-smoothstep(.45,1.,h))*step(q.y,k*.77);vec4 v=viewMatrix*vec4(p,1.);gl_PointSize=s*(.5+q.x*.9)*(1.-h*.5)/-v.z;gl_Position=projectionMatrix*v;}",
        fragmentShader:"varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,.42,.12,a*smoothstep(1.,.1,d)*.8);}"}));EM.frustumCulled=false;EM.renderOrder=3;par.add(EM);}
    EM.visible=k>.02;if(!EM.visible)return;var u=EM.material.uniforms;u.t.value=time;u.k.value=k*STG[ST].em;u.c.value.set(cam.x,cam.z,Math.max(24,cam.d));u.s.value=(cam.h||720)*.5;}
  /* ───── 물건 ───── */
  var TG={},RG={},BO="#b8a694",BO2="#8f7c6e",OB="#2a1c26",OB2="#3d2934",EMB="#ff7a30";
  function lowEnd(P){RDS=8;return A.merged(P);}
  function treeG(){if(TG[ST])return TG[ST];function one(s){RDS=5;var P=[],R=A.mulb(s),i,g,y,l,c=ST?["#2b1f27","#372730","#231820"]:["#3a2c36","#483842","#30242d"],top=ST?EMB:AS2;rod(P,c[0],[0,-.1,0],[.3*(R()-.5),2.9,.3*(R()-.5)],.22,.05);for(i=0;i<5;i++){g=i*2.3+R();y=1+i*.38;l=1.05-i*.13;var tx=Math.sin(g)*l,tz=Math.cos(g)*l,ty=y+.45+R()*.3;rod(P,i%2?c[1]:c[2],[0,y,0],[tx,ty,tz],.08,.025);if(ST<2)P.push([sl,ST?"#4a3238":"#a898a4",at(tx*.6,y+.36,tz*.6,0,0,0,[.15,.05,.15])]);if(i%2===0&&(ST||i===2))P.push([ic,EMB,at(tx,ty,tz,0,0,0,.06+ST*.012)]);if(ST>1)rod(P,c[2],[tx,ty,tz],[tx*1.15,ty-.32,tz*1.15],.03,.006);}
      P.push([sl,ST?"#4a343c":"#a898a4",at(0,.02,0,0,0,0,[.5,.13,.5])]);return lowEnd(P);}return TG[ST]=[one(5),one(11),one(23)];}
  function rockG(){if(RG[ST])return RG[ST];var P=[],i,g,c=ST?["#40303a","#4d3a44"]:["#4a3c48","#584853"];for(i=0;i<5;i++){g=i*2.4;var h=[1.15,.8,.62,.95,.45][i],x=i?Math.sin(g)*.52:0,z=i?Math.cos(g)*.5:0;P.push([hx,c[i%2],at(x,h/2-.05,z,0,.2,0,[.33,h,.33])],[hx,ST?"#6b545c":"#a898a4",at(x,h-.03,z,0,.2,0,[.34,.07,.34])]);}return RG[ST]=A.merged(P);}
  function skullG(){RDS=5;var P=[[sl,BO,at(0,.42,0,0,0,0,[.42,.38,.46])],[bx,BO2,at(0,.16,.26,0,0,0,[.42,.2,.36])]];[-1,1].forEach(function(k){P.push([sl,"#1c1014",at(k*.16,.42,.36,0,0,0,[.11,.12,.12])]);rod(P,BO2,[k*.3,.62,-.05],[k*.78,.86,.1],.11,.07);rod(P,BO,[k*.78,.86,.1],[k*.92,1.35,.22],.07,.01);});for(var i=-1;i<2;i++)P.push([bx,BO,at(i*.12,.05,.4,0,0,0,[.08,.12,.05])]);return lowEnd(P);}
  function boneG(){RDS=5;var P=[];rod(P,BO,[-.7,.12,.1],[.6,.16,-.2],.09,.07);rod(P,BO2,[-.4,.1,-.4],[.35,.26,.45],.07,.06);[[-.7,.12,.1],[.6,.16,-.2],[-.4,.1,-.4],[.35,.26,.45]].forEach(function(p){P.push([sl,BO,at(p[0],p[1],p[2]-.06,0,0,0,.12)],[sl,BO,at(p[0],p[1],p[2]+.07,0,0,0,.12)]);});return lowEnd(P);}
  function ribG(){RDS=5;var P=[],i,k,a;rod(P,BO2,[0,.1,-3.6],[0,.5,3.4],.34,.2);for(i=0;i<6;i++){var z=-3+i*1.15,s=1-Math.abs(i-2)*.13;for(k=-1;k<2;k+=2){var p=[0,.3,z];for(a=1;a<6;a++){var t=a/5*2.35,q=[k*Math.sin(t)*2.1*s,.3+(1-Math.cos(t))*2.05*s,z+a*.1];rod(P,a%2?BO:"#a8968a",p,q,.23-a*.03,.2-a*.032);p=q;}}}return lowEnd(P);}
  function spireG(s){var P=[],R=A.mulb(s),i;for(i=0;i<9;i++){var g=i*2.4,d=.75*Math.sqrt(i),h=(7.5-i*.62)*(.75+R()*.4),w=.62-i*.025;P.push([hx,i%2?"#3a2a34":"#30222b",at(Math.sin(g)*d,h/2-2,Math.cos(g)*d,0,.3,0,[w,h,w])],[hx,"#6d5259",at(Math.sin(g)*d,h-1.97,Math.cos(g)*d,0,.3,0,[w*.98,.08,w*.98])]);}return lowEnd(P);}
  function hornG(){var P=[],k,i,p=[0,-2,0],c;for(i=1;i<8;i++){var t=i/7,q=[Math.sin(t*1.5)*2.2,-2+t*9.2,Math.sin(t*2)*.5],r=1.05*(1-t)+.03;rod(P,i%2?OB:OB2,p,q,r+.14,r);if(i<6)P.push([to,"#5a3a40",at(p[0],p[1]+.1,p[2],H,0,0,[r+.16,r+.16,.6])]);p=q;}return lowEnd(P);}
  function chainG(){var P=[],i,n=17;for(i=0;i<n;i++){var t=i/(n-1),x=(t-.5)*20,y=-2.2+Math.sin(t*Math.PI)*0+Math.pow(Math.abs(t-.5)*2,2)*8.5;P.push([to,i%2?"#4c3e46":"#3c3038",at(x,y,0,i%2?H:0,0,(t-.5)*1.5,[.86,.52,1.1])]);}return lowEnd(P);}
  function brazG(){RDS=5;var P=[],i,g;for(i=0;i<3;i++){g=i*2.1;rod(P,OB2,[Math.sin(g)*.6,0,Math.cos(g)*.6],[Math.sin(g)*.18,1.1,Math.cos(g)*.18],.07);}P.push([new T.CylinderGeometry(.62,.34,.46,8),OB,at(0,1.28,0)],[ic,"#ff6a24",at(0,1.55,0,0,0,0,[.42,.24,.42])],[ic,"#ffb45a",at(.05,1.72,0,1,0,0,[.22,.2,.22])]);for(i=0;i<4;i++){g=i*H;P.push([co,OB2,at(Math.sin(g)*.62,1.66,Math.cos(g)*.62,Math.cos(g)*.3,0,-Math.sin(g)*.3,[.08,.44,.08])]);}return lowEnd(P);}
  /* 뿔 문: 땅 끝 용암 위에 선 커다란 문. 가운데에 검붉은 빛 */
  function gateG(){var P=[],k,i;[-1,1].forEach(function(k){for(i=0;i<5;i++)P.push([hx,i%2?OB2:OB,at(k*(4-i*.12),-1+i*1.9,0,0,i*.2,0,[1.25-i*.1,1.95,1.25-i*.1])]);var p=[k*3.6,8,0];for(i=1;i<7;i++){var t=i/6,q=[k*(3.6+Math.sin(t*2.4)*2.3),8+t*5,.2*i];rod(P,i%2?BO2:"#6e5a52",p,q,.78*(1-t)+.12,.66*(1-t)+.03);p=q;}P.push([sl,BO,at(k*4,6.2,1.05,0,0,0,[.55,.6,.5])],[sl,"#1c1014",at(k*4-.2,6.25,1.5,0,0,0,.15)],[sl,"#1c1014",at(k*4+.2,6.25,1.5,0,0,0,.15)]);});
    P.push([bx,OB,at(0,8.1,0,0,0,0,[8.6,1.3,1.7])],[bx,OB2,at(0,8.9,0,0,0,0,[6.4,.5,1.3])]);for(i=-3;i<4;i++)P.push([co,BO,at(i*.95,7.05,.3,Math.PI,0,0,[.24,1.3-Math.abs(i)*.12,.24])]);P.push([sl,BO,at(0,8.5,.9,0,0,0,[.95,.9,.7])],[sl,"#1c1014",at(-.36,8.6,1.5,0,0,0,[.24,.28,.2])],[sl,"#1c1014",at(.36,8.6,1.5,0,0,0,[.24,.28,.2])]);return lowEnd(P);}
  var GX={};function gx(n,f){return GX[n]||(GX[n]=f());}
  var FM=null;function fireM(){return FM||(FM=(function(){var m=A.VC().clone();m.onBeforeCompile=function(s){s.fragmentShader=s.fragmentShader.replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*smoothstep(.45,.95,vColor.r-vColor.b)*1.1;");};m.customProgramCacheKey=function(){return "hlF";};return m;})());}
  function inst(grp,g,L,deco){L=L.filter(function(p){return p[6]||A.hgt(p[0],p[1])>-.35;});if(!L.length)return;var im=new T.InstancedMesh(g,fireM(),L.length);L.forEach(function(p,i){var m=at(p[0],p[6]?p[6]-1:A.hgt(p[0],p[1])-.05,p[1],0,p[3]||0,0,p[2]||1);im.setMatrixAt(i,m);if(p[5]!=null&&deco)(deco[p[5]]=deco[p[5]]||[]).push([im,i,m]);});im.castShadow=!A.SOFT&&!(A.MOB&&L[0][6]);im.frustumCulled=false;grp.add(im);}
  function trees(grp,L,deco){var W=[[],[],[]],B=[],N=[];L.forEach(function(p,i){var q=p.slice();if(ST>1&&i%5===1){q[2]=p[2]*.34;B.push(q);}else if(ST>2&&i%5<4&&i%5>1){q[2]=p[2]*.42;N.push(q);}else W[i%3].push(p);});W.forEach(function(l,i){inst(grp,treeG()[i],l,deco);});inst(grp,ST>1&&gx("rib",ribG),B,deco);inst(grp,ST>2&&gx("horn",hornG),N,deco);}
  function rocks(grp,L,deco){var W=[[],[],[],[]];L.forEach(function(p,i){W[ST>1?(i%5<2?1:i%5<3?2:ST>2&&p[5]!=null?3:0):0].push(p);});if(ST>2)inst(grp,gx("braz",brazG),W[3].map(function(p){p=p.slice();p[2]=.95;return p;}),deco);inst(grp,rockG(),W[0],deco);inst(grp,gx("skull",skullG),W[1].map(function(p){p=p.slice();p[3]=(p[3]%1.6)-.8;p[2]*=1.6;return p;}),deco);inst(grp,gx("bone",boneG),W[2].map(function(p){p=p.slice();p[2]*=1.5;return p;}),deco);}
  /* 땅 끝과 용암 위의 큰 물건. L=[[x,z]…] 용암 자리, B 화로 자리 */
  function big(grp,L,B,gate){var S0=[],S1=[],RB=[],CN=[],HO=[],i,R=A.mulb(913);L.forEach(function(p,i){var s=.7+R()*.6,r=R()*6.28,k=i%6;
      if(ST>1&&k===1)RB.push([p[0],p[1],.9+R()*.5,r,null,null,LVY+1.1]);else if(ST>1&&k===3)CN.push([p[0],p[1],.8+R()*.3,r,null,null,1]);else if(ST>2&&(k===0||k===4))HO.push([p[0],p[1],.7+R()*.45,r,null,null,1]);else if(ST||i%2)(i%2?S0:S1).push([p[0],p[1],s*(ST?1:.62),r,null,null,1]);});
    inst(grp,gx("sp1",function(){return spireG(7);}),S0);inst(grp,gx("sp2",function(){return spireG(19);}),S1);if(RB.length)inst(grp,gx("rib",ribG),RB);if(CN.length)inst(grp,gx("chn",chainG),CN);if(HO.length)inst(grp,gx("horn",hornG),HO);
    if(ST>2){inst(grp,gx("braz",brazG),B);if(gate)inst(grp,gx("gate",gateG),gate.map(function(q){return [q[0],q[1],q[2],q[3]||0,null,null,1];}));}}

  /* ───── 바뀌는 장면 ───── 떨어진 자리에서부터 눈이 녹아 잿빛 땅이 드러남. 옛 땅은 원 안쪽을, 새 땅은 원 바깥쪽을 그리지 않음 */
  var U={r:{value:1e6},c:{value:new T.Vector2()}};
  function edge(root,inner){root.traverse(function(o){if(!o.isMesh||o.userData.eg)return;o.userData.eg=1;var f=function(m0){
      var m=m0.clone(),p=m0.onBeforeCompile,k=m0.customProgramCacheKey?m0.customProgramCacheKey():"";m.onBeforeCompile=function(s,r){if(p)p.call(m0,s,r);s.uniforms.hU=U.r;s.uniforms.hC=U.c;
        s.vertexShader="varying vec2 vHx;\n"+s.vertexShader.replace("#include <project_vertex>","#include <project_vertex>\n{vec4 hw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nhw=instanceMatrix*hw;\n#endif\nvHx=(modelMatrix*hw).xz;}");
        s.fragmentShader="varying vec2 vHx;uniform float hU;uniform vec2 hC;\n"+s.fragmentShader.replace("#include <clipping_planes_fragment>","#include <clipping_planes_fragment>\nfloat hD=length(vHx-hC)+sin(vHx.x*1.3+vHx.y*.7)*.7+sin(vHx.y*2.1-vHx.x*.6)*.45-hU;if(hD"+(inner?"<":">")+"0.)discard;").replace("#include <opaque_fragment>","#include <opaque_fragment>\n"+(inner?"gl_FragColor.rgb*=1.-.45*smoothstep(2.6,0.,hD);":"gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.95,.40,.14),.62*smoothstep(-1.8,-.1,hD));"));};
      m.customProgramCacheKey=function(){return k+(inner?"hI":"hO");};return m;};
    o.material=Array.isArray(o.material)?o.material.map(f):f(o.material);});}

  /* ───── 용암 넘침 ───── */
  var LV=null;
  function lvMake(){var g=new T.PlaneGeometry(2,2,1,1).rotateX(-H),mt=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},k:{value:0},s:{value:0},b:{value:0}},
      vertexShader:"varying vec2 p;varying vec3 w;void main(){p=uv*2.-1.;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}",
      fragmentShader:"varying vec2 p;varying vec3 w;uniform float t,k,s,b;float h(vec2 q){return fract(sin(dot(q,vec2(41.3,289.1)))*4375.5);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}"+
        "void main(){vec2 q=abs(p);float d=length(max(q-.62,0.))/.38+min(max(q.x,q.y)-.62,0.);d+=(n(w.xz*1.7)-.5)*.34;float e=k*1.15;if(d>e)discard;float a=n(w.xz*1.1+vec2(t*.10,-t*.07)),c=n(w.xz*2.6-vec2(t*.06,t*.09)),v=smoothstep(.30,.72,a*.65+c*.35);"+
        "vec3 l=mix(vec3(.36,.07,.05),vec3(.98,.46,.14),v);l=mix(l,vec3(1.,.74,.34),smoothstep(.72,.95,v)*.6);l=mix(l,vec3(.22,.12,.14),smoothstep(e-.16,e,d)*.7);"+
        "vec2 g=fract(w.xz*.9)-.5;float ln=smoothstep(.05,.0,abs(n(w.xz*1.5)-.5));vec3 o=mix(vec3(.17,.15,.20),vec3(.30,.27,.34),c);o+=ln*mix(vec3(-.05),vec3(.62,.34,.12),b)*.8;vec3 z=mix(l,o,s);gl_FragColor=vec4(z,.97);\n#include <colorspace_fragment>\n}"});
    var m=new T.Mesh(g,mt);m.frustumCulled=false;m.renderOrder=2;var dg=new T.SphereGeometry(1,22,8,0,6.284,0,1.57),dm=new T.Mesh(dg,A.lam(new T.MeshStandardMaterial({color:"#6f5f78",roughness:.9,flatShading:true,emissive:"#8a2c10",emissiveIntensity:0})));dm.castShadow=!A.SOFT;
    A.DYN().add(m,dm);return LV={m:m,d:dm,u:mt.uniforms,k:0,s:0,h:0};}
  /* v: {x,z,st,t,n} 싸우는 중의 상태, 없으면 감춤 */
  function lava(v,dt,time,temper){
    if(!v||v.st<1||v.st>3&&LV&&LV.k<=.01){if(LV&&(LV.k>0||LV.h>0)){LV.k=LV.h=0;}if(LV)LV.m.visible=LV.d.visible=false;return;}
    var L=LV||lvMake(),k=Math.min(1,dt*2.2);if(L.m.parent!==A.DYN())A.DYN().add(L.m,L.d);if(L.id!==v.x+"_"+v.z){L.id=v.x+"_"+v.z;L.k=L.s=L.h=0;}
    var sw=v.st===1?1-Math.max(0,v.t)/A.P.lava.up:0;
    L.h=v.st===1?sw:Math.max(0,L.h-dt*2);L.k=v.st===4?Math.max(0,L.k-dt*.7):mix(L.k,v.st===1?.34*sw:1,k);L.s=mix(L.s,v.st===3?1:0,Math.min(1,dt*1.6));
    L.m.visible=L.k>.01;L.m.position.set(v.x,.085,v.z);L.m.scale.setScalar(A.CELL*1.12);L.u.t.value=time;L.u.k.value=L.k;L.u.s.value=L.s;L.u.b.value=temper?1:0;
    L.d.visible=L.h>.02;L.d.position.set(v.x,0,v.z);L.d.scale.set(A.CELL*.92*(.5+.5*L.h),.75*L.h+.01,A.CELL*.92*(.5+.5*L.h));L.d.material.emissiveIntensity=.5*L.h;
    if(v.st===2&&Math.random()<dt*7)A.puff(v.x+A.rnd(3),.2,v.z+A.rnd(3),0,.9,0,.12,.03,1,"#ffb06a",.8,0);if(v.st===1&&Math.random()<dt*8*sw)A.puff(v.x+A.rnd(2),.7*sw,v.z+A.rnd(2),A.rnd(.4),1.1,A.rnd(.4),.35,.5,1.2,"#a79bb0",.5);}
  return {as:as,warmUp:warmUp,make:make,names:names,move:move,ash:ash,ember:ember,sea:sea,embers:embers,big:big,stage:stage,stageOf:stageOf,seaMat:function(){return SM;},trees:trees,rocks:rocks,edge:edge,U:U,lava:lava,SKY:SKY,ICE:ICE,has:function(n){return !!M[n];}};
};
window.SDHN=["mb_briq","mb_flea","mb_crab","mb_bat","mb_kett","mb_xbriq","mb_xcrab","mb_xkett","mb_chal","eh_spire","eh_cata","eh_beacon","eh_bolt","eh_nest","eh_bell","eh_wall","eh_citadel","eh_store","eh_cage","eh_altar","eh_keg"];
})();
