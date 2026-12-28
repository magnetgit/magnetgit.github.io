/* 눈고개 수비대: 인페르노(101웨이브부터)의 모습. 규칙은 engine.js 의 HLP, 여기서는 그리기만 함.
   몹과 상대 건물은 아직 임시 모양(코드 도형)이고, 같은 이름의 glb(mb_briq, eh_spire …)가 목록에 생기면 그쪽을 씀.
   색 약속: 몹과 건물은 숯·자주·어두운 핏빛에 위쪽만 옅은 재, 예고는 상아색, 주황과 호박색은 우리 편과 용암에만. 번쩍임 없이 천천히만 바뀜 */
(function(){
"use strict";
var CH="#3b3444",CH2="#4d4558",PU="#5a4a74",PU2="#74629a",CR="#6a2c40",CR2="#8a3a50",AS="#cfc6d4",AS2="#b5abbd",IV="#f4ead6",BR="#a9714a",DK="#241f2c";
/* 땅과 하늘 */
var SKY={bg:"#7d6f9c",fogA:62,fogB:140,hs:"#d8c6e6",hg:"#8a7490",hi:1.5,sun:"#ffcfa6",si:2.35},ICE={bg:"#93a4d4",fogA:70,fogB:150,hs:"#c3d0ff",hg:"#8d86c8",hi:1.45,sun:"#ffd9a6",si:2.5};
window.SDHV=function(T,A){
  var at=A.at,H=Math.PI/2,sp=new T.SphereGeometry(1,14,10),cy=new T.CylinderGeometry(1,1,1,12),hx=new T.CylinderGeometry(1,1,1,6),co=new T.ConeGeometry(1,1,8),bx=new T.BoxGeometry(1,1,1),to=new T.TorusGeometry(1,.14,6,18),ic=new T.IcosahedronGeometry(1,0),tp=new T.CylinderGeometry(.72,1,1,10);
  function eyes(P,x,y,z,r){[-1,1].forEach(function(k){P.push([sp,IV,at(k*x,y,z,0,0,0,[r,r*1.25,r*.6])],[sp,DK,at(k*x,y,z+r*.42,0,0,0,[r*.5,r*.7,r*.4])]);});}
  function rod(P,c,a,b,r,r2){var U=new T.Vector3(a[0],a[1],a[2]),V=new T.Vector3(b[0],b[1],b[2]),d=V.clone().sub(U),l=d.length();P.push([new T.CylinderGeometry(r2==null?r:r2,r,l,8),c,new T.Matrix4().compose(U.add(V).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()),new T.Vector3(1,1,1))]);}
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
  function make(n){var d=M[n],g=new T.Group(),m=new T.Mesh(A.merged(d.b),A.VC()),k,q,bl=/^mb_/.test(n)?A.BIG:1,z=d.z||1;m.castShadow=!A.SOFT;m.frustumCulled=false;m.name="body";g.add(m);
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
        else if(q&&q.opn>0){l.rotation.x=mix(l.rotation.x,.9,Math.min(1,dt*6));r.rotation.x=mix(r.rotation.x,.8,Math.min(1,dt*6));b.rotation.x=.28+Math.sin(a.t*3)*.03;}
        else{l.rotation.x=mix(l.rotation.x,-.25+s*.12-at_*1.5,Math.min(1,dt*10));r.rotation.x=mix(r.rotation.x,-.25-s*.12-at_*1.5,Math.min(1,dt*10));B.rotation.x=-s*.2;D.rotation.x=s*.2;}}
    b.position.y=y;}

  /* ───── 땅 ───── */
  function ash(seed,GS,dark){
    var n=Math.round((A.SOFT||A.MOB?1024:2048)*Math.min(1.25,GS/100)),c=document.createElement("canvas"),g,R=A.mulb(seed),i,x,y,r,q;c.width=c.height=n;g=c.getContext("2d");
    g.fillStyle=dark?"#6f6585":"#7a6f90";g.fillRect(0,0,n,n);
    for(i=0;i<150;i++){x=R()*n;y=R()*n;r=n*(.03+R()*.08);q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,i%3?"rgba(84,72,108,.42)":"rgba(186,174,196,.34)");q.addColorStop(1,i%3?"rgba(84,72,108,0)":"rgba(186,174,196,0)");g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2);}
    /* 재가 쌓인 결 */
    g.lineCap="round";for(i=0;i<380;i++){x=R()*n;y=R()*n;r=n*(.012+R()*.035);g.lineWidth=n*(.0012+R()*.0022);g.strokeStyle=i%2?"rgba(76,64,100,.4)":"rgba(206,196,214,.4)";g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+r*.5,y-r*.22,x+r,y+r*.05);g.stroke();}
    for(i=0;i<2600;i++){g.fillStyle="rgba("+(R()<.5?"222,212,228":"70,58,92")+","+(.12+R()*.22)+")";g.fillRect(R()*n,R()*n,1.6,1.6);}
    return {c:c,g:g,n:n,R:R,hell:1};}
  /* 갈라진 틈: 길에서 떨어진 땅에만. 빛은 따로 그려(emissiveMap) 4초에 한 번 숨 쉬듯 밝아졌다 어두워짐 */
  function cracks(K,X,Z,far,sz){
    var n=1024,c=document.createElement("canvas"),g,R=K.R,i,j,k=0,t=0;c.width=c.height=n;g=c.getContext("2d");g.fillStyle="#000";g.fillRect(0,0,n,n);g.lineCap=g.lineJoin=K.g.lineCap=K.g.lineJoin="round";
    while(k<sz&&t++<900){var u=(R()-.5)*2,v=(R()-.5)*2,P=[],a=R()*6.283,x=u*50,z=v*50-8,ok=true;for(j=0;j<7&&ok;j++){if(!far(x,z))ok=false;P.push([x,z]);a+=(R()-.5)*1.5;x+=Math.sin(a)*1.1;z+=Math.cos(a)*1.1;}if(!ok&&P.length<4)continue;if(!ok)P.pop();k++;
      [[K.g,K.n,[["#3a2f48",.42],["#5e3440",.2]]],[g,n,[["#4a1608",.36],["#c8501c",.17],["#ffae5a",.06]]]].forEach(function(q){q[2].forEach(function(w){q[0].strokeStyle=w[0];q[0].beginPath();P.forEach(function(p,i){q[0][i?"lineTo":"moveTo"](X(p[0])*q[1],Z(p[1])*q[1]);});q[0].lineWidth=w[1]*q[1]/K.GS;q[0].stroke();});});}
    var tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;return tx;}
  /* 숯이 된 나무와 여섯모 돌기둥 */
  var TG=null,RG=null;
  function treeG(){if(TG)return TG;function one(s){var P=[],R=A.mulb(s),i,g,y,l;rod(P,"#4a4054",[0,-.1,0],[.1*(R()-.5),2.9,.12*(R()-.5)],.2,.05);for(i=0;i<5;i++){g=i*2.3+R();y=1+i*.38;l=1-i*.13;rod(P,i%2?"#544a60":"#43394e",[0,y,0],[Math.sin(g)*l,y+.45+R()*.3,Math.cos(g)*l],.075,.02);P.push([sp,AS2,at(Math.sin(g)*l*.6,y+.36,Math.cos(g)*l*.6,0,0,0,[.17,.05,.17])]);}P.push([sp,AS2,at(0,.02,0,0,0,0,[.55,.16,.55])]);return A.merged(P);}return TG=[one(5),one(11),one(23)];}
  function rockG(){if(RG)return RG;var P=[],i,g;for(i=0;i<5;i++){g=i*2.4;var h=[1.15,.8,.62,.95,.45][i],x=i?Math.sin(g)*.52:0,z=i?Math.cos(g)*.5:0;P.push([hx,i%2?"#5d5470":"#6b617e",at(x,h/2-.05,z,0,.2,0,[.33,h,.33])],[hx,AS2,at(x,h-.03,z,0,.2,0,[.34,.07,.34])]);}return RG=A.merged(P);}
  function inst(grp,g,L,deco){if(!L.length)return;var im=new T.InstancedMesh(g,A.VC(),L.length);L.forEach(function(p,i){var m=at(p[0],A.hgt(p[0],p[1])-.05,p[1],0,p[3]||0,0,p[2]||1);im.setMatrixAt(i,m);if(p[5]!=null&&deco)(deco[p[5]]=deco[p[5]]||[]).push([im,i,m]);});im.castShadow=!A.SOFT;im.frustumCulled=false;grp.add(im);}
  function trees(grp,L,deco){var W=[[],[],[]];L.forEach(function(p,i){W[i%3].push(p);});W.forEach(function(l,i){inst(grp,treeG()[i],l,deco);});}
  function rocks(grp,L,deco){inst(grp,rockG(),L,deco);}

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
  return {make:make,names:names,move:move,ash:ash,cracks:cracks,trees:trees,rocks:rocks,edge:edge,U:U,lava:lava,SKY:SKY,ICE:ICE,has:function(n){return !!M[n];}};
};
window.SDHN=["mb_briq","mb_flea","mb_crab","mb_bat","mb_kett","mb_xbriq","mb_xcrab","mb_xkett","mb_chal","eh_spire","eh_cata","eh_beacon","eh_bolt","eh_nest","eh_bell","eh_wall","eh_citadel","eh_store","eh_cage","eh_altar","eh_keg"];
})();
