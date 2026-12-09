/* 골프 꾸미기 모양: 채 머리·장식, 공의 움직임과 장식, 타격 이펙트. 전부 코드로 직접 만든 도형입니다.
   움직임은 모두 느리고 부드럽게(깜빡임·섬광 없음). 공의 크기·거리·방향에는 영향이 없습니다. */
(function(){
"use strict";
var T=null,UT={value:0};
function std(c,o){return new T.MeshStandardMaterial(Object.assign({color:c,roughness:.4},o||{}));}
function mesh(g,m,x,y,z){var q=new T.Mesh(g,m);q.position.set(x||0,y||0,z||0);return q;}
function leafGeo(len,w,th){
  var s=new T.Shape();s.moveTo(0,0);s.quadraticCurveTo(w,len*.4,0,len);s.quadraticCurveTo(-w,len*.4,0,0);
  var g=new T.ExtrudeGeometry(s,{depth:th,bevelEnabled:true,bevelSize:th*.35,bevelThickness:th*.35,bevelSegments:1,curveSegments:8});g.translate(0,0,-th/2);return g;
}
/* ── 채 ── hm 머리 재질, L 대 길이. 돌려주는 것 {head, deco(대에 붙는 장식), anim(t)} */
function club(k,putt,hm,L){
  var head=new T.Group(),deco=new T.Group(),an=[],i,q,m;
  function add(g){head.add(g);return g;}
  function ball(){q=add(mesh(new T.SphereGeometry(.07,20,14),hm));q.scale.set(1.15,.62,.85);return q;}
  function face(mat,w,h,z){return add(mesh(new T.BoxGeometry(w||.11,h||.05,.012),mat,0,0,z==null?-.056:z));}
  if(k==="walnut"){                                  /* 옛날 나무채: 통통한 머리, 놋쇠 판, 실 감기, 가죽 술 */
    var br=std("#d9b15a",{metalness:.5});
    if(putt){add(mesh(new T.CylinderGeometry(.085,.085,.045,22,1,false,-Math.PI/2,Math.PI),hm,0,0,-.01));face(br,.17,.045,-.014);}
    else{q=add(mesh(new T.SphereGeometry(.085,22,16),hm,0,.005,.015));q.scale.set(1.15,.68,1.05);face(br,.12,.055,-.072);add(mesh(new T.CylinderGeometry(.018,.026,.05,12),br,-.03,.055,0));}
    m=std("#c9a06a",{roughness:.9});for(i=0;i<7;i++){q=mesh(new T.TorusGeometry(.0125,.0045,6,14),m,0,-.34-i*.013,0);q.rotation.x=Math.PI/2;deco.add(q);}
    var ts=new T.Group();ts.position.set(.012,-.325,0);m=std("#8a3b1f",{roughness:.9});for(i=-1;i<=1;i++){q=mesh(new T.CylinderGeometry(.003,.005,.12,6),m,i*.006,-.06,i*.004);ts.add(q);}deco.add(ts);
    an.push(function(t){ts.rotation.z=.35+Math.sin(t*1.7)*.16;ts.rotation.x=Math.sin(t*1.3)*.12;});
  }else if(k==="mint"){                              /* 풀잎채: 잎 세 장짜리 머리, 덩굴이 대를 감음 */
    var lm=std("#3fc79b",{roughness:.55}),lv=[];
    for(i=-1;i<=1;i++){q=mesh(leafGeo(putt?.13:.19,putt?.05:.075,.016),i?lm:hm,i*.012,i?0:.014,-.04);q.rotation.set(Math.PI/2-.12,0,-i*.62);q.userData.r=q.rotation.x;add(q);lv.push(q);}
    face(hm,putt?.14:.1,.045,-.052);q=add(mesh(new T.SphereGeometry(.014,12,10),std("#eafff6",{roughness:.1}),0,.036,.0));
    var pts=[];for(i=0;i<=60;i++){var a=i/60*Math.PI*7;pts.push(new T.Vector3(Math.cos(a)*.02,-.3-i/60*.66,Math.sin(a)*.02));}
    deco.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),90,.0045,5),std("#1f8a66",{roughness:.8})));
    var sm=[];for(i=0;i<6;i++){q=new T.Mesh(leafGeo(.06,.026,.005),lm);q.position.set(0,-.36-i*.1,0);q.rotation.set(0,i*2.2,-1.1);deco.add(q);sm.push(q);}
    an.push(function(t){sm.forEach(function(x,j){x.rotation.z=-1.1+Math.sin(t*1.5+j)*.18;});lv.forEach(function(x,j){x.rotation.x=x.userData.r+Math.sin(t*1.2+j*1.4)*.06;});});
  }else if(k==="coral"){                             /* 산호채: 조개 머리와 진주, 산호 가지, 오르는 물방울 */
    for(i=-3;i<=3;i++){q=mesh(new T.CylinderGeometry(putt?.014:.019,.006,putt?.1:.14,7),hm);q.position.set(Math.sin(i*.34)*.05,0,-.03+Math.cos(i*.34)*.06);q.rotation.set(Math.PI/2,0,-i*.34);q.scale.z=.7;add(q);}
    face(hm,putt?.14:.1,.045,-.05);add(mesh(new T.SphereGeometry(putt?.02:.027,18,14),std("#fff6f0",{roughness:.12,metalness:.1}),0,.035,-.012));
    m=std("#ff8a78",{roughness:.7});for(i=0;i<8;i++){var br2=new T.Group();br2.position.y=-.42-i*.065;br2.rotation.y=i*2.1;q=mesh(new T.CylinderGeometry(.003,.0075,.06,6),m,.022,.02,0);q.rotation.z=-.95;br2.add(q);q=mesh(new T.SphereGeometry(.007,8,6),m,.048,.038,0);br2.add(q);deco.add(br2);}
    var bb=[],bm=std("#d8f4ff",{transparent:true,opacity:.55,roughness:.05});for(i=0;i<5;i++){q=mesh(new T.SphereGeometry(.011+i%3*.004,10,8),bm);deco.add(q);bb.push(q);}
    an.push(function(t){bb.forEach(function(x,j){var u=(t*.13+j/5)%1,e=Math.sin(u*Math.PI);x.position.set(Math.sin(t*1.1+j*2)*.04,-.98+u*.75,Math.cos(t*.9+j*2)*.04);x.scale.setScalar(.15+.85*e);});});
  }else if(k==="ice"){                               /* 얼음채: 결정 머리, 도는 얼음 조각, 고드름 */
    var im=std("#bfe9ff",{transparent:true,opacity:.86,roughness:.08,flatShading:true}),sh=new T.Group();
    if(putt){q=add(mesh(new T.CylinderGeometry(.034,.034,.17,6),hm));q.rotation.z=Math.PI/2;}
    else{q=add(mesh(new T.OctahedronGeometry(.088),hm));q.scale.set(1.1,.62,.9);}
    [[-.05,.03,.04,.4],[.045,.035,.03,-.35],[0,.05,.05,.1]].forEach(function(p,j){q=add(mesh(new T.OctahedronGeometry(.034-j*.004),im,p[0],p[1],p[2]));q.scale.y=1.9;q.rotation.z=p[3];});
    for(i=0;i<4;i++){q=mesh(new T.OctahedronGeometry(.017),im,Math.cos(i*1.571)*.13,.03+i%2*.03,Math.sin(i*1.571)*.13);q.scale.y=1.6;sh.add(q);}add(sh);
    for(i=0;i<7;i++){var ic=new T.Group();ic.position.y=-.36-i*.08;ic.rotation.y=i*2.4;q=mesh(new T.ConeGeometry(.0085,.06,6),im,.017,-.02,0);q.rotation.z=Math.PI+.25;ic.add(q);deco.add(ic);}
    an.push(function(t){sh.rotation.y=t*.5;sh.position.y=Math.sin(t*1.1)*.01;});
  }else if(k==="gold"){                              /* 황금 날개채 */
    var gm=std("#f0c04a",{metalness:.35,roughness:.3}),wl=new T.Group(),wr=new T.Group();
    if(putt)add(mesh(new T.BoxGeometry(.15,.045,.05),hm));else{ball();face(gm,.11,.05);}
    [wl,wr].forEach(function(w,s){w.position.set(s?.07:-.07,.02,.01);for(i=0;i<3;i++){q=new T.Mesh(leafGeo(.2-i*.04,.058,.008),i?gm:hm);q.rotation.set(0,0,(s?-1:1)*(.35+i*.4));q.position.set(0,0,i*.012);w.add(q);}w.rotation.x=.22;add(w);});
    q=add(mesh(new T.TorusGeometry(.05,.0055,8,30),gm,-.02,.1,0));var halo=q;
    for(i=0;i<3;i++){q=mesh(new T.TorusGeometry(.014,.004,6,18),gm,0,-.33-i*.16,0);q.rotation.x=Math.PI/2;deco.add(q);}
    an.push(function(t){var f=Math.sin(t*1.6)*.2;wl.rotation.z=f;wr.rotation.z=-f;halo.rotation.set(Math.PI/2+Math.sin(t*.8)*.18,Math.cos(t*.8)*.18,0);});
  }else{
    if(putt)add(mesh(new T.BoxGeometry(.14,.04,.035),hm));else{ball();face(std("#8f98a3",{metalness:.5}));}
  }
  return {head:head,deco:deco,anim:an.length?function(t){for(var j=0;j<an.length;j++)an[j](t);}:null};
}
/* ── 공 ── 겉면 움직임(셰이더) */
var VS={
  peach:"float pw=sin(uT*2.1);transformed.y*=1.+.075*pw;transformed.xz*=1.-.04*pw;",
  melon:"transformed*=1.+.028*sin(atan(position.z,position.x)*8.+uT*.8);",
  ocean:"transformed*=1.+.035*sin(position.x*95.+uT*2.)+.03*sin(position.z*85.-uT*1.7+position.y*60.);",
  ember:"transformed*=1.+.03*sin(position.x*110.+uT*1.2)*sin(position.y*120.-uT*.9);",
  night:"",gold:"transformed*=1.+.012*sin(uT*1.4);"
};
var UV={peach:"vMapUv",melon:"vMapUv+vec2(uT*.025+.012*sin(vMapUv.y*18.+uT),0.)",ocean:"vMapUv+vec2(uT*.03+.02*sin(vMapUv.y*16.+uT*1.3),.012*sin(vMapUv.x*24.+uT))",ember:"vMapUv+vec2(uT*.012,0.)",night:"vMapUv+vec2(uT*.02,0.)",gold:"vMapUv"};
var FS={
  peach:"diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.5,.42),.28*(.5+.5*sin(vMapUv.y*6.-uT*.9)));",
  melon:"",
  ocean:"float fo=sin(vMapUv.y*26.+sin(vMapUv.x*19.+uT)*2.2-uT*1.1);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.97,1.),.5*smoothstep(.72,.98,fo));",
  ember:"float la=sin(vMapUv.x*25.13+sin(vMapUv.y*17.+uT*.5)*2.)+sin(vMapUv.y*21.-uT*.7+sin(vMapUv.x*18.85)*1.6);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.42,.1),.75*smoothstep(.7,1.6,la));",
  night:"float au=sin(vMapUv.y*9.+sin(vMapUv.x*12.566+uT*.6)*1.3-uT*.4);diffuseColor.rgb+=vec3(.12,.3,.42)*smoothstep(.45,1.,au);",
  gold:"float sw=sin(vMapUv.x*6.2832+vMapUv.y*3.-uT*.9);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.93,.68),.4*smoothstep(.55,1.,sw));"
};
function moves(k){return VS[k]!=null;}
function patch(m,k){
  if(!moves(k)){m.onBeforeCompile=function(){};m.customProgramCacheKey=function(){return "gb-plain";};return;}
  m.customProgramCacheKey=function(){return "gb-"+k;};
  m.onBeforeCompile=function(s){
    s.uniforms.uT=UT;
    s.vertexShader="uniform float uT;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n"+VS[k]);
    s.fragmentShader="uniform float uT;\n"+s.fragmentShader.replace("#include <map_fragment>","#ifdef USE_MAP\ndiffuseColor*=texture2D(map,"+UV[k]+");\n"+FS[k]+"\n#endif");
  };
}
/* 공 곁의 장식. 공 반지름 .05 기준 */
function acc(k){
  var g=new T.Group(),q,i,a=[];
  if(k==="peach"||k==="melon"){
    var gr=std(k==="peach"?"#5fae4e":"#2f7a3a",{roughness:.7}),st=mesh(new T.CylinderGeometry(.003,.005,.028,6),std("#6b4a2a"),0,.06,0);g.add(st);
    var top=new T.Group();top.position.y=.062;g.add(top);
    if(k==="peach"){q=new T.Mesh(leafGeo(.055,.026,.004),gr);q.rotation.set(0,.4,-1.1);top.add(q);a.push(function(t){q.rotation.z=-1.05+Math.sin(t*2.1)*.22;});}
    else{var p=[];for(i=0;i<=40;i++){var u=i/40;p.push(new T.Vector3(Math.cos(u*13)*.016*(1-u*.5),.004+u*.045,Math.sin(u*13)*.016*(1-u*.5)+u*.02));}
      var vine=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p),50,.0028,5),gr);top.add(vine);var lf=new T.Mesh(leafGeo(.045,.024,.004),gr);lf.rotation.z=1.15;top.add(lf);a.push(function(t){top.rotation.y=Math.sin(t*.9)*.5;vine.scale.y=1+Math.sin(t*1.8)*.14;});}
  }else if(k==="ocean"){                             /* 맴도는 물고기 두 마리 */
    var fs=[];[["#ff9b5a",0],["#ffd76a",Math.PI]].forEach(function(c){
      var o=new T.Group(),f=new T.Group(),m=std(c[0]),b=mesh(new T.SphereGeometry(.0125,12,8),m);b.scale.set(1.5,.85,.6);f.add(b);
      var tl=mesh(new T.ConeGeometry(.0105,.017,4),m,-.023,0,0);tl.rotation.z=-Math.PI/2;tl.scale.z=.4;f.add(tl);f.add(mesh(new T.SphereGeometry(.0022,6,5),std("#222"),.012,.003,.0068));
      f.position.set(0,0,.084);o.add(f);g.add(o);fs.push([o,f,tl,c[1]]);});
    a.push(function(t){fs.forEach(function(x){x[0].rotation.y=t*.9+x[3];x[0].rotation.z=.28;x[1].position.y=Math.sin(t*1.7+x[3])*.009;x[2].rotation.y=Math.sin(t*5+x[3])*.45;});});
  }else if(k==="ember"){                             /* 위로 일렁이는 불꽃 */
    var fl=[],m1=new T.MeshBasicMaterial({color:"#ff8a3a",transparent:true,opacity:.55,depthWrite:false}),m2=new T.MeshBasicMaterial({color:"#ffc46a",transparent:true,opacity:.5,depthWrite:false}),cg=new T.ConeGeometry(.018,.065,9);cg.translate(0,.0325,0);
    for(i=0;i<6;i++){q=mesh(cg,i%2?m2:m1,i<5?Math.cos(i*1.257)*.029:0,i<5?.033:.044,i<5?Math.sin(i*1.257)*.029:0);g.add(q);fl.push(q);}
    a.push(function(t){fl.forEach(function(x,j){x.scale.set(1,.75+.3*Math.sin(t*2+j*1.7),1);x.rotation.set(Math.sin(t*1.3+j)*.16,0,Math.cos(t*1.1+j*2)*.16);});});
  }else if(k==="night"){                             /* 행성 고리와 달 */
    var rg=mesh(new T.RingGeometry(.066,.094,48),new T.MeshBasicMaterial({color:"#b9a8ff",transparent:true,opacity:.6,side:T.DoubleSide,depthWrite:false,forceSinglePass:true}));rg.rotation.x=Math.PI/2;var tilt=new T.Group();tilt.rotation.set(.35,0,.3);tilt.add(rg);g.add(tilt);
    var mo=new T.Group();mo.add(mesh(new T.SphereGeometry(.0125,14,10),std("#fff0c2"),.112,0,0));tilt.add(mo);
    a.push(function(t){mo.rotation.y=t*.7;tilt.rotation.x=.35+Math.sin(t*.6)*.1;});
  }else if(k==="gold"){                              /* 작은 날개 */
    var gm=std("#ffdf8a",{metalness:.2}),w=[];[-1,1].forEach(function(s){var o=new T.Group();o.position.set(s*.044,.015,0);for(i=0;i<3;i++){q=new T.Mesh(leafGeo(.075-i*.014,.019,.004),gm);q.rotation.z=-s*(.75+i*.4);q.position.z=i*.004;o.add(q);}g.add(o);w.push([o,s]);});
    a.push(function(t){w.forEach(function(x){x[0].rotation.y=x[1]*Math.sin(t*2.2)*.5;});});
  }else return null;
  g.userData.anim=function(t){for(var j=0;j<a.length;j++)a[j](t);};
  return g;
}
/* ── 이펙트 알갱이 그림 (흰색으로 그리고 색을 입힘) ── */
var tex={};
function pic(n){
  if(tex[n]) return tex[n];
  var c=document.createElement("canvas"),x,i;c.width=c.height=64;x=c.getContext("2d");x.translate(32,32);x.fillStyle=x.strokeStyle="#fff";x.lineCap="round";
  if(n==="leaf"){x.beginPath();x.moveTo(0,-28);x.quadraticCurveTo(22,-4,0,28);x.quadraticCurveTo(-22,-4,0,-28);x.fill();x.globalCompositeOperation="destination-out";x.lineWidth=2;x.beginPath();x.moveTo(0,-20);x.lineTo(0,24);x.stroke();}
  else if(n==="bubble"){x.globalAlpha=.28;x.beginPath();x.arc(0,0,25,0,7);x.fill();x.globalAlpha=1;x.lineWidth=3;x.beginPath();x.arc(0,0,25,0,7);x.stroke();x.beginPath();x.ellipse(-9,-10,6,4,-.8,0,7);x.fill();}
  else if(n==="snow"){x.lineWidth=4;for(i=0;i<6;i++){x.rotate(Math.PI/3);x.beginPath();x.moveTo(0,0);x.lineTo(0,-26);x.moveTo(0,-15);x.lineTo(8,-22);x.moveTo(0,-15);x.lineTo(-8,-22);x.stroke();}}
  else if(n==="feather"){x.beginPath();x.moveTo(0,-30);x.quadraticCurveTo(15,-8,3,26);x.lineTo(-3,26);x.quadraticCurveTo(-13,-6,0,-30);x.fill();x.globalCompositeOperation="destination-out";x.lineWidth=1.6;for(i=-2;i<3;i++){x.beginPath();x.moveTo(0,i*9);x.lineTo(13,i*9-8);x.stroke();}}
  else if(n==="blade"){x.beginPath();x.moveTo(-4,26);x.quadraticCurveTo(-8,-6,6,-28);x.quadraticCurveTo(6,0,4,26);x.fill();}
  var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return tex[n]=t;
}
/* p 그림, c 색들, n 개수, g 떨어지는 힘(음수면 떠오름), up 처음 위로, out 옆으로, sw 흔들림, sz 크기, arc 휘두른 자국 색 */
var FX={
  classic:{p:"blade",c:["#5f9a45","#79b357"],n:6,g:5,up:2.1,out:.8,sw:.1,sz:.06,arc:["#ffffff","#dfe8f0"]},
  walnut:{p:"leaf",c:["#b5652b","#d9912f","#8a4a22","#c9a03a"],n:11,g:1.1,up:1.5,out:.9,sw:.5,sz:.1,arc:["#e6c48c","#8a5a34"],ring:1},
  mint:{p:"leaf",c:["#3fc79b","#8fe8c4","#2a9a72"],n:12,g:.2,up:.75,out:.55,sw:.35,sz:.085,spin:2.6,arc:["#9ff5d8","#2fae8a"],ring:1},
  coral:{p:"bubble",c:["#ffd0c4","#bfeaff","#ffffff"],n:13,g:-.5,up:.35,out:.5,sw:.25,sz:.095,arc:["#ffc4b5","#ff6f5e"],ring:1},
  ice:{p:"snow",c:["#e8f8ff","#a9dcff","#ffffff"],n:13,g:.6,up:1.1,out:1.1,sw:.2,sz:.095,arc:["#e2f6ff","#7fc8f5"],ring:1},
  gold:{p:"feather",c:["#ffdf8a","#f0c04a","#fff0c2"],n:10,g:.5,up:1.2,out:.8,sw:.55,sz:.12,arc:["#ffe9a8","#e0a52e"],ring:1}
};
window.GSKIN={init:function(t){T=t;},time:UT,club:club,moves:moves,patch:patch,acc:acc,pic:pic,FX:FX};
})();
