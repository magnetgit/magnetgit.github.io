/* 골프 코스 9홀. 땅 모양·표면·나무를 정합니다(화면 모름, node 에서도 돔). 전부 직접 지은 홀입니다.
   단위 m. 티는 (0,0) 근처, 홀은 -z 쪽. 물은 "땅 높이가 0보다 낮은 곳"입니다. */
(function(root){
"use strict";
var ROUGH=0,FAIR=1,FRINGE=2,GREEN=3,SAND=4,WATER=5,TEE=6,OB=7,CELL=2;
var SURFN=["러프","페어웨이","그린 가장자리","그린","모래","물","티","코스 밖"];
/* g 그린 [x,z,rx,rz,기울기x,기울기z], path 페어웨이 길, fw 길 너비, b 모래, l 물, hl 언덕 [x,z,높이,반지름] */
var H=[
 {n:"첫 인사",th:"meadow",par:4,w:62,g:[0,-272,13,11,.015,.012],path:[[0,-62],[9,-160],[0,-250]],fw:30,b:[[-19,-258,6,5],[17,-284,6,4],[27,-176,6,10]],l:[],hl:[[-40,-130,7,32],[45,-250,8,30],[0,-300,4,40]]},
 {n:"연못 건너기",th:"meadow",par:3,w:56,g:[4,-136,12,10,-.012,.018],path:[],fw:0,b:[[21,-139,5,6],[-11,-151,5,4]],l:[[-2,-92,26,17]],hl:[[0,0,3,24],[-40,-150,8,30],[40,-60,5,25]]},
 {n:"두 번 굽은 길",th:"meadow",par:5,w:74,g:[6,-432,13,11,.01,-.014],path:[[0,-62],[-24,-170],[18,-295],[4,-408]],fw:30,b:[[-46,-205,7,10],[22,-422,6,5],[-12,-440,5,5],[38,-310,6,9]],l:[[30,-186,17,30]],hl:[[-50,-320,10,40],[55,-400,9,35],[0,-100,4,40]]},
 {n:"바닷길",th:"coast",par:4,w:72,g:[-12,-306,12,11,.016,.01],path:[[2,-62],[20,-160],[2,-282]],fw:28,b:[[5,-298,5,6],[42,-190,7,10],[-8,-326,6,4]],l:[[-92,-170,62,300]],hl:[[60,-120,9,35],[50,-280,10,40]]},
 {n:"섬 그린",th:"coast",par:3,w:66,g:[0,-118,13,12,-.01,.012],path:[],fw:0,b:[[15,-128,4,4]],l:[[0,-112,120,58]],hl:[[0,0,5,26],[0,-195,9,35]]},
 {n:"지름길의 유혹",th:"coast",par:4,w:74,g:[34,-226,12,11,-.018,.008],path:[[-6,-55],[-26,-130],[-12,-200],[10,-222]],fw:26,b:[[48,-236,5,5],[-42,-160,6,9]],l:[[34,-150,32,46]],hl:[[-60,-60,8,30],[-30,-250,8,35]]},
 {n:"내리막 단풍골",th:"autumn",par:3,w:58,g:[-4,-162,13,11,.014,.02],path:[],fw:0,b:[[-21,-160,5,7],[12,-176,6,4],[13,-150,4,4]],l:[],hl:[[0,6,15,55],[-45,-120,9,28],[45,-140,9,28]]},
 {n:"모퉁이 숲",th:"autumn",par:4,w:78,g:[-38,-296,12,11,.012,-.016],path:[[0,-62],[16,-175],[-14,-262],[-30,-284]],fw:28,b:[[34,-196,7,8],[-54,-290,5,6],[-24,-306,5,4]],l:[],hl:[[-45,-160,12,38],[60,-240,9,35],[0,-110,-3,30]]},
 {n:"마지막 언덕",th:"autumn",par:5,w:72,g:[8,-452,14,12,-.012,.016],path:[[0,-62],[16,-190],[-18,-310],[4,-428]],fw:30,b:[[-8,-440,6,5],[27,-446,5,6],[40,-220,7,11],[-42,-330,6,10]],l:[[-40,-240,18,24]],hl:[[0,-460,9,90],[50,-120,9,35],[-50,-100,8,35],[55,-360,9,35]]}
];
var PINS=[[-.35,.2],[.3,-.3],[.1,.45]];
var COURSES={meadow:[0,1,2],coast:[3,4,5],autumn:[6,7,8],all:[0,1,2,3,4,5,6,7,8]};
var COURSEN={meadow:"초원 3홀",coast:"바닷가 3홀",autumn:"단풍 3홀",all:"전체 9홀"};
function ss(a,b,x){var t=(x-a)/(b-a);t=t<0?0:t>1?1:t;return t*t*(3-2*t);}
function rng(s){s=s||1;return function(){s=(s*16807)%2147483647;return (s-1)/2147483646;};}
function ell(e,x,z){var dx=(x-e[0])/e[2],dz=(z-e[1])/e[3];return Math.sqrt(dx*dx+dz*dz);}
function segd(p,x,z){
  var m=1e9;
  for(var i=1;i<p.length;i++){var ax=p[i-1][0],az=p[i-1][1],bx=p[i][0]-ax,bz=p[i][1]-az,t=((x-ax)*bx+(z-az)*bz)/(bx*bx+bz*bz);t=t<0?0:t>1?1:t;m=Math.min(m,Math.hypot(x-ax-bx*t,z-az-bz*t));}
  return m;
}
var cache={};
function make(i,pin){
  var key=i+":"+pin;if(cache[key])return cache[key];
  var d=H[i],C={i:i,d:d,par:d.par,name:d.n,th:d.th,x0:-d.w,x1:d.w,z0:d.g[1]-52,z1:34,tee:{x:0,z:0}},g=d.g,k;
  var pq=PINS[pin%3];C.pin={x:g[0]+pq[0]*g[2],z:g[1]+pq[1]*g[3]};
  function base(x,z){
    var h=2.6+.45*Math.sin(x*.07+i)+.4*Math.sin(z*.05+i*2)+.25*Math.sin((x+z)*.11);
    for(var q=0;q<d.hl.length;q++){var t=d.hl[q],r=((x-t[0])*(x-t[0])+(z-t[1])*(z-t[1]))/(t[3]*t[3]);if(r<9)h+=t[2]*Math.exp(-r);}
    return Math.max(.7,h);
  }
  var gh=base(g[0],g[1]),th=base(0,0)+.3;
  function raw(x,z){
    var h=base(x,z),q,e,t;
    for(q=0;q<d.l.length;q++){e=(ell(d.l[q],x,z)-1)*Math.min(d.l[q][2],d.l[q][3]);h+=(-1.8-h)*ss(3.5,-3.5,e);}
    for(q=0;q<d.b.length;q++){e=ell(d.b[q],x,z);h-=.75*ss(1.15,.4,e);}
    t=ss(16,7,Math.hypot(x,z));h+=(th-h)*t;
    e=ell(g,x,z);t=ss(1.8,1.12,e);
    if(t>0){var gz=gh+(x-g[0])*g[4]+(z-g[1])*g[5]+.12*Math.sin((x-g[0])*.22+i)*Math.cos((z-g[1])*.2);h+=(gz-h)*t;
      if(e>1.1)for(q=0;q<d.b.length;q++)h-=.6*t*ss(1.1,.4,ell(d.b[q],x,z));}
    return h;
  }
  var nx=C.nx=Math.round((C.x1-C.x0)/CELL)+1,nz=C.nz=Math.round((C.z1-C.z0)/CELL)+1,A=C.grid=new Float32Array(nx*nz);
  for(var b=0;b<nz;b++)for(var a=0;a<nx;a++)A[b*nx+a]=raw(C.x0+a*CELL,C.z0+b*CELL);
  C.h=function(x,z){
    var u=(x-C.x0)/CELL,v=(z-C.z0)/CELL;u=u<0?0:u>nx-1.001?nx-1.001:u;v=v<0?0:v>nz-1.001?nz-1.001:v;
    var ui=u|0,vi=v|0,fu=u-ui,fv=v-vi,o=vi*nx+ui;
    /* 화면의 삼각형과 같은 꼴로 채웁니다(공이 땅에 묻히거나 뜨지 않게) */
    var p=A[o],q=A[o+1],r=A[o+nx],s=A[o+nx+1];
    return fu+fv<=1?p+(q-p)*fu+(r-p)*fv:s+(r-s)*(1-fu)+(q-s)*(1-fv);
  };
  /* 기울기: 0.9m 간격으로 재서 부드럽게 */
  C.grad=function(x,z){var e=.9;return [(C.h(x+e,z)-C.h(x-e,z))/(2*e),(C.h(x,z+e)-C.h(x,z-e))/(2*e)];};
  C.out=function(x,z){return x<C.x0+3||x>C.x1-3||z<C.z0+3||z>C.z1-3;};
  C.surf=function(x,z){
    if(C.out(x,z)) return OB;
    var e=ell(g,x,z),q;
    if(e<1) return GREEN;
    if(C.h(x,z)<0) return WATER;
    for(q=0;q<d.b.length;q++) if(ell(d.b[q],x,z)<1) return SAND;
    if(e<1.18) return FRINGE;
    if(Math.abs(x)<4&&Math.abs(z)<5) return TEE;
    if(d.path.length&&segd(d.path,x,z)<d.fw/2) return FAIR;
    return ROUGH;
  };
  /* 나무: 칠 길(티→길→그린)에서 떨어진 자리에 정해진 순서로 */
  var R=rng(77+i*13),line=[[0,0]].concat(d.path.length?d.path:[]).concat([[g[0],g[1]]]),gap=d.path.length?d.fw/2+7:19,want=Math.round((C.x1-C.x0)*(C.z1-C.z0)/330),tries=0;
  C.trees=[];C.bk={};
  while(C.trees.length<want&&tries++<want*8){
    var x=C.x0+R()*(C.x1-C.x0),z=C.z0+R()*(C.z1-C.z0),s=.8+R()*.75,kd=R();
    var near=segd(line,x,z);
    if(near<gap||Math.hypot(x,z)<15||(z>2&&Math.abs(x)<14)||ell(g,x,z)<1.95||C.h(x,z)<.6) continue;
    if(near>gap+14&&R()<.25) continue;
    var bad=false;for(k=0;k<d.b.length;k++)if(ell(d.b[k],x,z)<1.5)bad=true;
    if(bad) continue;
    if(d.th==="coast"&&R()<.45) continue;
    var tr={x:x,z:z,s:s,k:kd,y:C.h(x,z),id:C.trees.length};C.trees.push(tr);
  }
  C.trees.forEach(function(t){for(var u=-1;u<=1;u++)for(var v=-1;v<=1;v++){var kk=(Math.floor(t.x/8)+u+512)*1024+Math.floor(t.z/8)+v+512;(C.bk[kk]=C.bk[kk]||[]).push(t);}});
  C.near=function(x,z){return C.bk[(Math.floor(x/8)+512)*1024+Math.floor(z/8)+512];};
  return cache[key]=C;
}
var API={H:H,PINS:PINS,COURSES:COURSES,COURSEN:COURSEN,SURFN:SURFN,CELL:CELL,ROUGH:ROUGH,FAIR:FAIR,FRINGE:FRINGE,GREEN:GREEN,SAND:SAND,WATER:WATER,TEE:TEE,OB:OB,make:make,ell:ell,segd:segd,rng:rng,ss:ss};
if(typeof module!=="undefined"&&module.exports)module.exports=API;
root.GCOURSE=API;
})(typeof window!=="undefined"?window:globalThis);
