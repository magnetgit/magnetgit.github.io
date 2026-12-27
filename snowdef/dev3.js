/* 눈고개 수비대: 새 도로 장치 넷의 임시 모델(코드 도형, 정점 색). 같은 이름의 glb(tw_aa, tw_ice, tw_net, tw_roll 과 _up)가 목록에 생기면 그쪽을 씀.
   치수는 디펜스-장치-제작안내의 미터 그대로. 앞 = +z(몹이 오는 쪽) */
(function(){
"use strict";
window.SDV=function(T,at){
  var cy=new T.CylinderGeometry(1,1,1,12),co=new T.ConeGeometry(1,1,8),bx=new T.BoxGeometry(1,1,1),sp=new T.SphereGeometry(1,20,14),to=new T.TorusGeometry(1,.12,6,20),oc=new T.OctahedronGeometry(1,0),H=Math.PI/2,O={};
  var LOG="#8f4a30",LOG2="#a4583a",CUT="#e8c08c",ST="#3b4358",GO="#c98f2e",RED="#c8342e",AM="#ffb24a",SN="#f4f8ff",ICE="#9fd4f2",ICED="#4f9bd8",ROPE="#cdb083",FR="#bfeaff";
  /* 두 점을 잇는 막대 */
  function rod(P,c,a,b,r,r2){var A=new T.Vector3(a[0],a[1],a[2]),B=new T.Vector3(b[0],b[1],b[2]),d=B.clone().sub(A),l=d.length(),m=new T.Matrix4().compose(A.add(B).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()),new T.Vector3(1,1,1));P.push([new T.CylinderGeometry(r2==null?r:r2,r,l,10),c,m]);}
  function flag(P,x,z,h,f){rod(P,LOG,[x,0,z],[x,h,z],.045);rod(P,LOG2,[x-.05,h-.06,z],[x+.42,h-.06,z],.028);P.push([sp,GO,at(x,h+.03,z,0,0,0,.07)],[bx,RED,at(x+.22,h-.36,z,0,0,0,[.36,.52,.03])],[bx,RED,at(x+.22,h-.6,z,0,0,H/2,[.25,.25,.03])]);f(P,x+.22,h-.36,z+.02);}
  function lamp(P,x,y,z){P.push([bx,AM,at(x,y,z,0,0,0,[.11,.16,.11])],[co,ST,at(x,y+.13,z,0,0,0,[.11,.09,.11])],[bx,ST,at(x,y-.1,z,0,0,0,[.14,.03,.14])]);}
  function snow(P,r,s){P.push([sp,SN,at(0,0,0,0,0,0,[r,.05,s||r])]);}
  /* 공중 요격 터렛 */
  function aa(u){var P=[],i,a,t=.75,S=Math.sin(t),C=Math.cos(t);snow(P,.95);
    for(i=0;i<4;i++){a=i*H+H/2;rod(P,i%2?LOG:LOG2,[Math.sin(a)*.66,0,Math.cos(a)*.66],[Math.sin(a)*.24,.86,Math.cos(a)*.24],.09);P.push([cy,ST,at(Math.sin(a)*.64,.05,Math.cos(a)*.64,0,0,0,[.12,.12,.12])]);
      if(u){P.push([cy,GO,at(Math.sin(a)*.5,.36,Math.cos(a)*.5,Math.cos(a)*-.45,0,Math.sin(a)*.45,[.105,.07,.105])]);var b=a+H;rod(P,ST,[Math.sin(a)*.52,.32,Math.cos(a)*.52],[Math.sin(b)*.52,.32,Math.cos(b)*.52],.025);}}
    P.push([cy,ST,at(0,.91,0,0,0,0,[.36,.2,.36])],[to,GO,at(0,1,0,H,0,0,[.36,.36,.36])]);if(u)P.push([to,GO,at(0,.84,0,H,0,0,[.37,.37,.37])]);
    P.push([bx,ST,at(-.24,1.24,0,0,0,0,[.08,.5,.3])],[bx,ST,at(.24,1.24,0,0,0,0,[.08,.5,.3])],[cy,GO,at(0,1.48,0,0,0,H,[.1,.62,.1])]);
    function tube(x,y){function q(l,k){return [x,1.48+S*l+C*k,C*l-S*k];}rod(P,ST,q(-.3,y),q(.7,y),.09);rod(P,GO,q(.6,y),q(.71,y),.105);rod(P,ST,q(.7,y),q(.72,y),.07);rod(P,"#dfe6f2",q(.71,y),q(.96,y),.055,0);rod(P,GO,q(-.3,y),q(-.24,y),.1);}
    [-.1,.1].forEach(function(x){tube(x,-.1);tube(x,.1);});if(u)[-.56,.56].forEach(function(x){tube(x,-.1);tube(x,.1);P.push([bx,ST,at(x,1.48,0,-t,0,0,[.24,.24,.44])],[bx,GO,at(x,1.56,.08,-t,0,0,[.26,.42,.09])],[cy,ST,at(x*.6,1.48,0,0,0,H,[.05,.4,.05])]);});
    P.push([to,GO,at(0,1.48+S*.1+C*.4,C*.1-S*.4,0,0,0,.17)],[to,GO,at(.36+(u?.36:0),1.2,-.05,0,H,0,.15)],[cy,LOG,at(-.3,1.05,-.4,0,0,0,[.12,.5,.12])]);for(i=0;i<4;i++)P.push([co,RED,at(-.36+i*.04,1.4,-.44+i%2*.08,0,0,0,[.04,.16,.04])]);
    flag(P,-.95,-.5,1.95,function(P,x,y,z){P.push([co,AM,at(x,y+.08,z,0,0,0,[.12,.16,.02])],[bx,AM,at(x,y-.08,z,0,0,0,[.08,.18,.03])]);});return P;}
  /* 빙판 */
  function ice(u){var P=[],i,x=1.22,z=1;P.push([bx,u?ICED:ICE,at(0,.06,0,0,0,0,[2.3,.1,1.9])],[bx,u?"#6fb6e6":"#cdeeff",at(-.25,.113,.1,0,.3,0,[1.3,.004,.5])]);
    [[-.7,.3,.5,.9],[.3,-.4,-.4,1.1],[.6,.4,.8,.8],[-.2,-.2,1.2,.7],[-.5,-.6,-.2,.6]].forEach(function(q){P.push([bx,"#eefaff",at(q[0],.116,q[1],0,q[2],0,[q[3],.004,.03])]);});
    [-1,1].forEach(function(k){rod(P,LOG,[-x-.12,.1,k*z],[x+.12,.1,k*z],.085);rod(P,LOG2,[k*x,.12,-z-.1],[k*x,.12,z+.1],.085);P.push([cy,ST,at(0,.1,k*z,0,0,H,[.095,.08,.095])]);[-1,1].forEach(function(j){P.push([cy,LOG,at(k*x,.18,j*z,0,0,0,[.1,.36,.1])],[cy,GO,at(k*x,.34,j*z,0,0,0,[.11,.05,.11])]);if(u)lamp(P,k*x,.48,j*z);});});
    P.push([cy,LOG2,at(-1.05,.42,-1.22,0,0,0,[.27,.8,.27])],[cy,ST,at(-1.05,.2,-1.22,0,0,0,[.28,.06,.28])],[cy,ST,at(-1.05,.64,-1.22,0,0,0,[.28,.06,.28])],[cy,SN,at(-1.05,.84,-1.22,0,0,0,[.25,.05,.25])]);rod(P,GO,[-1,.42,-1],[-.98,.36,-.82],.05);rod(P,FR,[-.98,.36,-.82],[-.96,.1,-.76],.04);
    flag(P,1.02,-1.18,1.42,function(P,x,y,z){for(var j=0;j<3;j++)P.push([bx,AM,at(x,y,z,0,0,j*1.047,[.24,.035,.03])]);});
    if(u){[[-.95,-.55],[-.95,.05],[-.9,.62],[-.42,-.72],[-.5,.72],[0,-.78],[.05,.78],[.45,-.7],[.5,.74],[.95,-.3],[.92,.4]].forEach(function(q,n){for(i=0;i<4;i++){var a=i*1.7+n,r=i?.13:0,h=(i?.26:.5)+(n*7%5)*.03;P.push([co,i%2?"#d9f4ff":"#a8dcff",at(q[0]+Math.sin(a)*r,.1+h/2,q[1]+Math.cos(a)*r,Math.cos(a)*(i?.35:.05),a,-Math.sin(a)*(i?.35:.05),[.075,h,.075])]);}});
      for(i=0;i<5;i++)[-1,1].forEach(function(k){rod(P,"#cfd8e6",[-.9+i*.45,.12,k*1.06],[-.9+i*.45,.2,k*1.3],.035,0);});}
    return P;}
  /* 그물 덫: 바닥에 편 그물과 휜 기둥 넷. up=1 이면 기둥이 안으로 모인 모습 */
  function net(u,up){var P=[],i,j,c=u?FR:ROPE,k=.95;
    if(!up){for(i=0;i<=12;i++){var v=-k+i*k/6,y=.05+.02*Math.sin(i*2);P.push([bx,c,at(v,y,0,0,0,0,[.026,.03,k*2])],[bx,c,at(0,y+.01,v,0,0,0,[k*2,.03,.026])]);}P.push([cy,LOG2,at(0,.07,0,0,0,0,[.18,.06,.18])],[to,GO,at(0,.1,0,H,0,0,.16)]);}
    for(i=0;i<4;i++){var sx=i%2?1:-1,sz=i<2?1:-1,L=up?[[.98,0],[1.02,.8],[.8,1.5],[.32,1.95]]:[[.98,0],[.98,.45],[1.12,.85],[1.42,1.12]];for(j=0;j<3;j++)rod(P,j%2?LOG:LOG2,[L[j][0]*sx,L[j][1],L[j][0]*sz],[L[j+1][0]*sx,L[j+1][1],L[j+1][0]*sz],.075-j*.012,.062-j*.012);
      P.push([oc,"#8b93a6",at(.98*sx,.06,.98*sz,0,i,0,[.2,.14,.2])],[cy,GO,at(.98*sx,.2,.98*sz,0,0,0,[.095,.07,.095])],[sp,GO,at(L[3][0]*sx,L[3][1],L[3][0]*sz,0,0,0,.075)]);
      if(u){P.push([cy,ST,at(L[1][0]*sx,L[1][1]-.08,L[1][0]*sz,0,0,0,[.09,.06,.09])]);for(j=0;j<4;j++)P.push([co,j%2?FR:"#8fd0f5",at((.98+Math.sin(j*1.6)*.16)*sx,.14,(.98+Math.cos(j*1.6)*.16)*sz,.3*Math.cos(j*1.6),0,-.3*Math.sin(j*1.6),[.06,.3+j%2*.12,.06])]);}}
    flag(P,.1,-1.25,1.5,function(P,x,y,z){for(j=-1;j<2;j++)P.push([bx,AM,at(x+j*.08,y,z,0,0,.5,[.025,.3,.03])],[bx,AM,at(x,y+j*.08,z,0,0,.5,[.3,.025,.03])]);});return P;}
  /* 매달린 그물 자루(몹을 감쌈). 가운데가 원점 */
  function bag(u){var P=[],i,c=u?FR:ROPE,t=new T.TorusGeometry(1,.028,5,24);for(i=0;i<8;i++)P.push([t,c,at(0,0,0,0,i*Math.PI/8,0,[.95,.95,.95])]);for(i=-3;i<=3;i++){var y=i*.25,r=Math.sqrt(Math.max(.02,.9-y*y));P.push([t,c,at(0,y,0,H,0,0,[r,r,1])]);}
    P.push([cy,GO,at(0,1,0,0,0,0,[.12,.12,.12])]);[-1,1].forEach(function(x){[-1,1].forEach(function(z){rod(P,c,[0,1,0],[x*.32,1.18,z*.32],.03);});});if(u)for(i=0;i<9;i++){var a=i*.7;P.push([co,"#dff6ff",at(Math.sin(a)*.6,-.85-(i%3)*.05,Math.cos(a)*.6,Math.PI,0,0,[.05,.28,.05])]);}return P;}
  /* 굴림대 */
  function roll(u){var P=[],i,y0=1.36,y1=.2,z0=-1.2,z1=1.35;snow(P,1.1,1.6);
    for(i=0;i<9;i++){var f=(i+.5)/9;P.push([bx,i%2?LOG:LOG2,at(0,y0+(y1-y0)*f,z0+(z1-z0)*f,.425,0,0,[1.16,.07,.3])]);}
    [-1,1].forEach(function(k){rod(P,LOG2,[k*.62,y0+.16,z0-.1],[k*.62,y1+.14,z1+.05],.09);P.push([sp,GO,at(k*.62,y1+.14,z1+.08,0,0,0,.09)]);rod(P,LOG,[k*.68,0,z0+.12],[k*.68,2.1,z0+.12],.09);rod(P,LOG,[k*.6,0,.1],[k*.6,.78,.1],.08);P.push([sp,SN,at(k*.68,2.14,z0+.12,0,0,0,[.13,.08,.13])]);if(u){rod(P,ST,[k*.5,y0+.24,z0],[k*.5,y1+.2,z1],.05);for(i=0;i<4;i++)P.push([cy,GO,at(k*.62,y0+.16+(y1-y0)*(.12+i*.25),z0+(z1-z0)*(.12+i*.25),2,0,0,[.1,.07,.1])]);}});
    rod(P,LOG2,[-.8,1.98,z0+.12],[.8,1.98,z0+.12],.08);P.push([to,GO,at(.86,1.6,z0+.12,0,H,0,.2)]);lamp(P,-.86,1.72,z0+.12);rod(P,ST,[-.6,1.2,-.42],[.6,1.2,-.42],.04);
    if(u)for(i=1;i<4;i++)P.push([bx,ST,at(0,y0+(y1-y0)*(.3+i*.18)+.05,z0+(z1-z0)*(.3+i*.18),.425,0,0,[1.1,.04,.09])]);
    P.push([sp,SN,at(-1.02,.28,-.6,0,0,0,.3)],[sp,"#e6eefc",at(-1.1,.24,-.02,0,0,0,.25)]);
    if(u)[[-.98,.72],[-1.18,1.05]].forEach(function(q){P.push([cy,RED,at(q[0],.2,q[1],0,0,0,[.17,.4,.17])],[cy,GO,at(q[0],.1,q[1],0,0,0,[.178,.05,.178])],[cy,GO,at(q[0],.32,q[1],0,0,0,[.178,.05,.178])]);rod(P,ROPE,[q[0],.4,q[1]],[q[0]+.05,.52,q[1]],.02);});
    ball(u).forEach(function(q){P.push([q[0],q[1],at(0,u?1.72:1.58,-.72,.4,.3,0,u?.54:.4).multiply(q[2])]);});
    flag(P,.95,-.75,1.7,function(P,x,y,z){P.push([cy,AM,at(x,y,z,H,0,0,[.12,.03,.12])]);});return P;}
  /* 구르는 눈덩이: 반지름 1 */
  function ball(u){var P=[[new T.IcosahedronGeometry(1,3),SN,at(0,0,0)]],i;for(i=0;i<9;i++){var a=i*2.4,y=-.8+i*.2,r=Math.sqrt(1-y*y);P.push([sp,i%2?"#d6e4fb":"#e8f0ff",at(Math.sin(a)*r*.86,y*.86,Math.cos(a)*r*.86,0,0,0,.24)]);}
    if(u){P.push([to,ST,at(0,0,0,0,0,0,[1.02,1.02,.7])],[to,ST,at(0,0,0,0,H,0,[1.02,1.02,.7])]);[[0,1,0],[0,-1,0],[.72,.3,.72],[-.72,.3,.72],[.72,-.3,-.72],[-.72,.3,-.72]].forEach(function(q){P.push([sp,RED,at(q[0],q[1],q[2],0,0,0,.17)],[sp,AM,at(q[0]*1.13,q[1]*1.13,q[2]*1.13,0,0,0,.08)]);});}return P;}
  [["",0],["_up",1]].forEach(function(q){var u=q[1];O["tw_aa"+q[0]]=[aa(u),2.1];O["tw_ice"+q[0]]=[ice(u),1.4];O["tw_net"+q[0]]=[net(u),1.5];O["tw_net"+q[0]+"_on"]=[net(u,1),2.1];O["tw_roll"+q[0]]=[roll(u),2.1];O["xx_bag"+q[0]]=[bag(u),1];O["tw_roll_ball"+q[0]]=[ball(u),1];});
  return O;
};
})();
