/* 털뭉치 보더즈 3D 화면. 땅은 maps.js 의 terr() 를 40m 조각으로 그려 규칙과 똑같은 높이입니다.
   - 조각은 앞쪽 것만 보이고, 물건은 조각마다 종류별로 묶어 그립니다(멀면 그림판).
   - 그림 단계 BDX.q: 0 가벼움(그래픽 가속 없음) 1 휴대폰 2 후처리 3 구석 그늘. 느리면 스스로 내려갑니다.
   좌표: 길의 (s,u,y) 를 BDMAP.world 로 실제 자리로 바꿈. 앞은 -z 에서 시작해 굽은 만큼 돌아감. */
(function(){
"use strict";
var T,V3,M4,ren,scene,cam,cv,W=1,H=1,MP=window.BDMAP,EN=window.BD,PR=window.BDP,FX=window.BDX,GP=window.G3GPU||{ratio:function(){return Math.min(devicePixelRatio||1,2);},opts:function(o){return o;},tune:function(r){return r;},shadow:function(n){return n;},go:function(){return true;},soft:false};
var AS="../assets/board/",AV="",M=null,L=null,root=null,CH=[],sun,hemi,sunT,TX={},gl=null,mode="demo",cb=null,last=0,tm=0,prK=1,fpsN=0,fpsT=0,cs=null,shake=0,Q0=1,LSTN={glb:[],tex:[]},RD={},ready=false,dyn=null,lookR=null,lookY=0,opt={};
/* 맵마다 다른 하늘·빛·눈 색 */
var LOOK={
  pine:{top:"#1f6fd0",mid:"#6db6ee",hor:"#dcecf8",sun:"#fff0d2",sd:[-.62,.62],si:3.1,h1:"#a9ccf5",h2:"#e9f0fa",hi:.95,snow:"#f7faff",sh:"#8fb0dd",rock:"rock",fn:110,ff:560,cl:.5,cc:"#ffffff",st:0,ex:1.0,ei:.55,sat:1.12,lo:[.96,1,1.05],hi_:[1.03,1.01,.98],bl:[.16,.6,1.15],mr:"#5b6b85",mh:1,w:{k:.35,s:.05,c:"#ffffff",v:[.6,-1.1,.3]},pc:"#e8663f",line:"#2f74c8"},
  glacier:{top:"#0f5fa8",mid:"#58b9e0",hor:"#cdeef6",sun:"#fff6e6",sd:[.75,.7],si:3.0,h1:"#8fd6f2",h2:"#dff3fb",hi:1.0,snow:"#f1fafe",sh:"#78bfe0",rock:"ice",fn:90,ff:520,cl:.32,cc:"#f3fbff",st:0,ex:1.0,ei:.6,sat:1.15,lo:[.92,1.01,1.07],hi_:[1.01,1.01,1],bl:[.2,.7,1.1],mr:"#4f86a8",mh:1.15,w:{k:.2,s:.045,c:"#ffffff",v:[1.2,-.8,.2]},pc:"#16b0c4",line:"#f28a3a"},
  town:{top:"#0a1440",mid:"#20357a",hor:"#5868a6",sun:"#bcd0ff",sd:[-.5,.75],si:1.55,h1:"#5872c0",h2:"#8d92c4",hi:.95,snow:"#e9efff",sh:"#5569b0",rock:"rock",fn:70,ff:430,cl:.38,cc:"#7f8cc4",st:1,ex:1.12,ei:.5,sat:1.1,lo:[.92,.96,1.12],hi_:[1.05,1,.94],bl:[.42,.75,.86],mr:"#2c386b",mh:.8,w:{k:.7,s:.055,c:"#e8eeff",v:[.4,-1.2,.2]},pc:"#c8453b",line:"#ffb04a",em:1.7},
  storm:{top:"#5d6e85",mid:"#93a3b8",hor:"#c3cdd9",sun:"#e9eef8",sd:[.4,.8],si:1.5,h1:"#b3c2d6",h2:"#dfe5ee",hi:1.25,snow:"#eef3fa",sh:"#8596ad",rock:"rock",fn:18,ff:270,cl:1,cc:"#aebaca",st:0,ex:.98,ei:.6,sat:.94,lo:[.95,.99,1.06],hi_:[1.01,1.01,1.02],bl:[.12,.7,1.2],mr:"#66738a",mh:1.3,w:{k:1,s:.075,c:"#f4f8ff",v:[11,-3.2,3]},pc:"#f0a92e",line:"#e4572e"},
  onsen:{top:"#4a3a86",mid:"#e0796f",hor:"#ffc58a",sun:"#ffc27a",sd:[.95,.3],si:3.3,h1:"#c39ad6",h2:"#f7c9b0",hi:.85,snow:"#fff1ea",sh:"#a08cc8",rock:"basalt",fn:80,ff:480,cl:.6,cc:"#ffb39a",st:.25,ex:1.0,ei:.5,sat:1.12,lo:[1,.95,1.08],hi_:[1.04,1,.95],bl:[.26,.75,1.0],mr:"#5e4460",mh:1,w:{k:.25,s:.05,c:"#ffe9dc",v:[.4,-.7,.3]},pc:"#8b4fc0",line:"#ffd25e",em:1.3}};
function C(c){return new T.Color(c);}
function P(s,u,y){var o=MP.world(M,s,u,y==null?MP.terr(M,s,u):y);return new V3(o.x,o.y,o.z);}
function th(s){return MP.at(M,M.TH,s);}
function G(s,u){return MP.terr(M,s,u);}
/* 눈보라 고개: 코스 밖(가운데에서 46m 너머) 높은 비탈이 칼로 자른 산처럼 보이지 않게, 그릴 때만 앞뒤 높이를 완만히 잇고, 24m 위를 낮추고 능선을 울퉁불퉁하게. 달리는 땅 계산은 그대로 */
function GV(s,u){var y=G(s,u),a=Math.abs(u);if(!M||M.th!=="storm"||a<46)return y;var Y=MP.at(M,M.Y,s),h=y-Y,q=MP.sm((a-58)/40);if(q>0){var i,m=0;for(i=-3;i<=3;i++){var z=Math.max(0,Math.min(M.L-1,s+i*24));m+=(G(z,u)-MP.at(M,M.Y,z))*(4-Math.abs(i));}h+=(m/16-h)*q;y=Y+h;}if(h<=24)return y;var k=MP.sm((a-46)/16),t=MP.sm((h-24)/22);
  return y-k*((h-24)*.52+t*((MP.noise(s/23,u/19,71)-.5)*15+(MP.noise(s/9,u/8,72)-.5)*5));}
/* 카메라가 점프대 속으로 들어가 속이 뚫려 보이지 않게: 땅 + 점프대 높이 */
function camG(s,u){s=Math.max(-3,s);var h=MP.terr(M,s,u),b=h,i,k;for(i=0;i<M.kick.length;i++){k=M.kick[i];if(s>=k.s-1&&s<=k.e+.6)b=Math.max(b,h+MP.kickd(k,Math.max(k.s,Math.min(k.e,s)),Math.max(k.u-k.w/2,Math.min(k.u+k.w/2,u))));}return b;}

/* ── 그림 ── */
function img(k,srgb){if(TX[k])return TX[k];var t=new T.Texture();t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=GP.soft?1:Math.min(8,ren.capabilities.getMaxAnisotropy());var c=document.createElement("canvas");c.width=c.height=4;var x=c.getContext("2d");x.fillStyle=srgb?({ice:"#7cc0e4",rock:"#5c677c",basalt:"#5d3a34",wood:"#8f6c4c",roof:"#3c4960"}[k]||"#f2f6fb"):"#8080ff";x.fillRect(0,0,4,4);t.image=c;t.needsUpdate=true;TX[k]=t;
  if(LSTN.tex.indexOf(k.replace(/-n$/,""))>=0){var im=new Image();im.onload=function(){var n=FX.q>1?1024:512,s=im;if(im.width>n){s=document.createElement("canvas");s.width=s.height=n;s.getContext("2d").drawImage(im,0,0,n,n);}t.dispose();t.image=s;t.needsUpdate=true;};im.src=AS+"tex/"+k+".webp"+AV;}return t;}

/* ── 땅 재질: 갓 내린 눈, 다진 골, 얼음, 바위를 자리마다 섞음 ── */
var TU=null,TM={};
function terrMat(side){
  if(TM[side])return TM[side];TU=TU||{tS:{value:null},tSn:{value:null},tG:{value:null},tGn:{value:null},tI:{value:null},tR:{value:null},tRn:{value:null},cS:{value:C("#fff")},cSh:{value:C("#99b")},cP:{value:C("#f60")},cR:{value:C("#fff")},rI:{value:0},rF:{value:0},rB:{value:0}};
  var m=new T.MeshStandardMaterial({roughness:.9,side:side});
  m.onBeforeCompile=function(s){Object.assign(s.uniforms,TU);
    s.vertexShader="attribute vec4 aM;attribute float aT;varying vec4 vM;varying vec2 vQ;varying vec3 vW,vN;varying vec3 vT;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvM=aM;vQ=uv;vW=(modelMatrix*vec4(position,1.)).xyz;vN=objectNormal;vT=vec3(cos(aT),0.,sin(aT));");
    s.fragmentShader="#define NTR "+(GP.soft||LOW?2:5)+"\nvarying vec4 vM;varying vec2 vQ;varying vec3 vW,vN;varying vec3 vT;uniform sampler2D tS,tSn,tG,tGn,tI,tR,tRn;uniform vec3 cS,cSh,cP,cR;uniform float rI,rF,rB;vec3 nW;float kI,kR,kD;\n"+PR.NZ+"vec2 lay(float a,float y){float w=n2(vec2(a*.11,y*.13))*3.;return vec2(n2(vec2(a*.13,(y+w)*.62))*.62+n2(vec2(a*.5,(y+w)*1.7))*.38,n2(vec2(a*.42+y*.12,(y+w)*.22)));}\n"+s.fragmentShader
      .replace("#include <map_fragment>",`{
        vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 Tu=normalize(vT-N*dot(vT,N)),Bs=cross(Tu,N);
        float n1=n2(vW.xz*.09+vW.y*.05),n3=n2(vW.xz*.55+vec2(vW.y*.37,-vW.y*.31)),n4=n2(vW.xz*2.7+vW.y);
        float dist=length(cameraPosition-vW),nr=smoothstep(130.,12.,dist);
        kR=smoothstep(.79,.62,N.y+(n3-.5)*.20+(n4-.5)*.10+vM.w*.6)*(1.-vM.y);{float dp=clamp(vM.z-1.,0.,1.),dr=n2(vec2(vQ.x*.55+vQ.y*.1,3.))*.6+n2(vec2(vQ.x*.95,9.))*.13;kD=dp*rF;kR=max(kR,min(1.,vM.z)*(vM.z>0.&&rF>0.?smoothstep(dr*.34,dr*.34+.05,vM.z*.5):1.));}kI=min(1.,vM.y)*smoothstep(.12,.55,vM.y*.62+n3*.34+(n4-.5)*.12);
        vec3 rI_=vec3(0.);float g=vM.x*(1.-kI)*(1.-kR)*smoothstep(.12,.4,n1+.22);
        vec3 col=mix(texture2D(tS,vQ/6.).rgb,texture2D(tG,vQ/4.6).rgb,g*.7*(.35+.65*nr))*(.93+.1*n1);col=mix(col,col*mix(vec3(1.),cSh*1.35,.5),(1.-n3)*.16*(1.-g*.5));col*=cS;
        float hl=n2(vQ*vec2(.045,.028)+7.),wr=smoothstep(.34,.66,n2(vQ*vec2(.16,.035)+3.)*.65+n2(vQ*vec2(.5,.09))*.35);g*=mix(1.,.18,wr*.85);
        float tr=0.,te=0.;{for(int i=0;i<NTR;i++){float q=float(i),x0=(h2(vec2(q,3.))-.5)*17.,am=1.4+3.4*h2(vec2(q,5.)),fr=.045+.05*h2(vec2(q,9.)),sg=floor(vQ.y/95.+h2(vec2(q,1.))),x=x0+am*sin(vQ.y*fr+q*2.1)+.9*sin(vQ.y*fr*2.3+q),d=vQ.x-x,on=step(.35,h2(vec2(sg,q+11.)))*smoothstep(0.,.12,fract(vQ.y/95.+h2(vec2(q,1.))))*smoothstep(1.,.88,fract(vQ.y/95.+h2(vec2(q,1.))));float wd=.085+.03*sin(vQ.y*fr+q*2.1);on*=smoothstep(.0,.03,fwidth(vQ.x)<.2?1.:0.);tr=max(tr,on*smoothstep(wd,wd*.55,abs(d)));te+=on*(smoothstep(wd*2.1,wd*1.1,abs(d))*step(0.,abs(d)-wd*.7))*sign(d);}}
        tr*=(1.-kI)*(1.-kR)*step(abs(vQ.x),16.);te*=(1.-kI)*(1.-kR)*step(abs(vQ.x),16.);
        col=mix(col,col*mix(vec3(1.),cSh*1.18,.62),smoothstep(.55,.15,hl)*.42);col=mix(col,min(col*1.05+vec3(.012,.008,0.),vec3(1.)),smoothstep(.55,.9,hl)*.6);
        col=mix(col,col*mix(vec3(1.),cSh*1.1,.75),tr*.42);
        float rp=sin((vQ.y*1.9+vQ.x*.75)+n2(vQ*vec2(.35,.22))*7.)*smoothstep(.25,.7,n2(vQ*.07+21.))*(1.-vM.x)*(1.-kI)*(1.-kR);col*=1.+rp*.022;
        vec3 ic=cS;
        if(kI>.003){ic=texture2D(tI,vQ/9.).rgb*.75+texture2D(tI,vQ/23.+.3).rgb*.35;}
        if(rI>0.){float sp=max(smoothstep(.72,.45,N.y),kR);if(sp>0.){float bi=step(.5,abs(N.x)<abs(N.z)?1.:0.);vec2 pi=mix(vW.zy,vW.xy,bi);vec3 iw=texture2D(tI,pi/vec2(13.,17.)).rgb*.7+texture2D(tI,pi/31.+.3).rgb*.4;vec2 il=lay(pi.x*.6,pi.y*.8);float dI=clamp(vM.y-1.,0.,1.);
          iw*=.9+.2*smoothstep(.36,.42,il.x)-.13*smoothstep(.52,.56,il.x);iw=mix(iw,vec3(.86,.96,1.),.5*smoothstep(.70,.73,il.x));iw=mix(iw,iw*vec3(.22,.50,.74),smoothstep(.05,.95,dI));ic=mix(ic,iw,sp);rI_=iw;}}col=mix(col,mix(ic,cS,(.22*n4+.08)*smoothstep(.3,.7,N.y)+.03),kI);
        vec3 aN=abs(N);float wz=aN.z/(aN.x+aN.z+.001);vec2 p1=vW.zy/7.,p2=vW.xy/7.;vec3 rk=cR;if(kR>.003){rk=mix(texture2D(tR,p1).rgb,texture2D(tR,p2).rgb,smoothstep(.35,.65,wz));if(rF>0.){float bw=smoothstep(.35,.65,wz);vec2 ly=mix(lay(vW.z,vW.y),lay(vW.x+37.,vW.y),bw);float st=ly.x,cr=ly.y;vec3 rb=mix(texture2D(tR,p1,7.).rgb,texture2D(tR,p2,7.).rgb,smoothstep(.35,.65,wz));float to=.62+.16*smoothstep(.36,.39,st)+.18*smoothstep(.54,.57,st);to*=mix(.86,1.,smoothstep(.02,.10,abs(cr-.5)));rb*=to*(.94+.12*n4);rb*=mix(1.,.6,smoothstep(.5,1.,kD));rk=mix(rk,rb,.9);rk=mix(rk,cS*.97/max(cR,vec3(.2)),smoothstep(.70,.72,st)*(1.-smoothstep(.45,.7,kD)));}}
        if(rB>0.&&kR>0.){float a=(wz>.5?vW.x:vW.z)/2.3;a+=.22*sin(a*2.7);float id=floor(a),f=fract(a),h=h2(vec2(id,7.)),fa=smoothstep(.55,.12,fwidth(a)),jy=vW.y/4.6+h*5.,j=fract(jy),h3=h2(vec2(id,floor(jy)));vec3 bb=mix(texture2D(tR,p1,6.).rgb,texture2D(tR,p2,6.).rgb,step(.5,wz));
          float sh=(.78+.5*h)*(.9+.2*h3)*(.72+.42*smoothstep(0.,.45,f)*smoothstep(1.02,.6,f))*mix(.45,1.,smoothstep(0.,.07,min(f,1.-f)))*mix(.66,1.,smoothstep(0.,.03,min(j,1.-j)));vec3 bc=bb*mix(1.,sh,fa)*1.75*vec3(.74,.88,.95)+vec3(.04,.03,.045);bc*=mix(1.,.55,smoothstep(.1,1.,vM.z-1.));
          rk=mix(rk,bc,smoothstep(.75,.5,N.y));}
        if(rI>0.)rk=rI_/cR;
        col=mix(col,rk*cR*(.8+.4*n1),kR);
        col=mix(col,cP,step(.5,vM.w)*.85*(1.-smoothstep(.0,.12,abs(vM.w-1.)-.4)));
        vec3 t1=mix(texture2D(tSn,vQ/2.6).xyz,texture2D(tGn,vQ/4.6).xyz,g)*2.-1.,t2=texture2D(tSn,vQ/11.+.37).xyz*2.-1.;vec2 e=(t1.xy*mix(.62,.85,g)*nr+t2.xy*.6*(1.-g*.6))*(1.-kI*.86);
        vec3 rn=(mix(texture2D(tRn,p1).xyz,texture2D(tRn,p2).xyz,smoothstep(.35,.65,wz))*2.-1.);e.y+=rp*.17*nr;e.x+=te*.55*nr;e=mix(e,rn.xy*1.15,kR);
        nW=normalize(N+Tu*e.x+Bs*e.y);
        vec3 ve=normalize(cameraPosition-vW);vec2 sc=floor(vW.xz*26.);float sp=h2(sc);sp=step(.985,sp)*pow(max(0.,dot(normalize(vec3(h2(sc+3.)-.5,1.2,h2(sc+7.)-.5)),normalize(ve+vec3(.3,.8,.2)))),18.)*smoothstep(26.,5.,dist)*(1.-kI)*(1.-kR);
        diffuseColor.rgb=col+sp*.22;
      }`)
      .replace("#include <roughnessmap_fragment>","float roughnessFactor=mix(mix(.93,.24+.25*n2(vW.xz*3.),kI),.92,kR);")
      .replace("#include <normal_fragment_maps>","normal=normalize((viewMatrix*vec4(nW,0.)).xyz);")
      .replace("#include <emissivemap_fragment>","{float w=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);totalEmissiveRadiance+=cSh*(.035+.10*w)*(1.-kR)+vec3(.02,.09,.13)*kI*rI;}");
  };return TM[side]=m;
}
/* ── 땅 조각 ── */
var STEP=40,UC=null;
function cols(){if(UC)return UC;var a=[0],x=0,d=GP.soft?1.5:FX.q>1?.7:1;while(x<118){x+=d;if(x>46)d=Math.min(9,d*1.16);else if(x>24&&!GP.soft)d=1;a.push(x);}UC=a.slice(1).reverse().map(function(v){return -v;}).concat(a);return UC;}
function mask(s,u,o){var w=MP.at(M,M.W,s),i,z,g=1-MP.sm((Math.abs(u)-w+2.5)/3),ic=0,k;
  for(i=0;i<M.zone.length;i++){z=M.zone[i];if(z.t==="ice"&&s>z.s-8&&s<z.e+8)ic=Math.max(ic,MP.sm((s-z.s+8)/12)*(1-MP.sm((s-z.e+4)/12))*(1-MP.sm((Math.abs(u)-w-1)/4)));if(z.t==="tube"&&s>z.s-14&&s<z.e+14)ic=Math.max(ic,MP.sm((s-z.s+14)/14)*(1-MP.sm((s-z.e)/14))*(1-MP.sm((Math.abs(u)-z.r*1.3)/3)));}
  for(i=0;i<M.zone.length;i++){z=M.zone[i];if(z.t==="pool"&&s>z.s-2&&s<z.e+2&&u>z.u0-2.5&&u<z.u1+2.5)g=0;}   /* 온천물 바닥에는 다짐 줄무늬 없음 */
  var rk=0;for(i=0;i<M.gap.length;i++){z=M.gap[i];if(s>=z.s&&s<=z.e){k=MP.gapd(z,s,u);if(k>.02)g*=1-Math.min(1,k*3);if(z.road){var er=Math.min(u-z.u0,z.u1-u)/5;if(er<=0||er>=1)k=0;}if(k>.02&&k<.999||k>=.999&&z.k!=="river"&&!z.road)rk=Math.max(rk,Math.min(1,k*6)+Math.max(0,k-.1667)*1.2);}}
  if(M.th==="glacier"&&rk){ic=Math.max(ic,rk);rk=0;g*=1-ic;}
  o[0]=g;o[1]=ic;o[2]=rk;o[3]=0;return o;}
function rows(s0,s1){var a=[],s,d=GP.soft?2:1,i,g;for(s=s0;s<s1-.01;s+=d)a.push(s);a.push(s1);M.gap.forEach(function(g){[g.s,g.e].forEach(function(q){for(i=-1;i<=4;i++){var v=q===g.s?q+i*.45:q-i*.45;if(v>s0&&v<s1)a.push(v);}});});a.sort(function(x,y){return x-y;});return a.filter(function(v,i){return !i||v-a[i-1]>.12;});}
function wu(u,s){for(var i=0;i<M.chan.length;i++){var c=M.chan[i];if(!c.cliff||s<c.s-34||s>c.e+34)continue;var uc=MP.key(c.pu,s),sg=uc<0?-1:1,r=24.5*sg,a=u*sg,e=c.w+3.4,x=a<=0?0:a<24.5-e?a/(24.5-e):a<24.5+e?1:a<74?(74-a)/(49.5-e):0;
    if(x>0)return u+(uc-r)*x*MP.sm((s-c.s+34)/26)*(1-MP.sm((s-c.e-8)/26));}return u;}
function grid(R,U,fy,mk,side){var wp=mk===mask&&M.chan.some(function(c){return c.cliff&&R[R.length-1]>c.s-34&&R[0]<c.e+34;}),UU=wp?new Float32Array(R.length*U.length):null;   /* s 줄 R, u 줄 U, 높이 fy(s,u) */
  var nr=R.length,nc=U.length,o=P(R[nr>>1],0),ps=new Float32Array(nr*nc*3),nn=new Float32Array(nr*nc*3),uv=new Float32Array(nr*nc*2),am=new Float32Array(nr*nc*4),at=new Float32Array(nr*nc),i,j,k=0,q={},m=[0,0,0,0],Y=new Float32Array((nr+2)*(nc+2));
  for(i=0;i<nr;i++){var s=R[i],t=th(s),kp=MP.at(M,M.K,s);for(j=0;j<nc;j++){var u=wp?UU[i*nc+j]=wu(U[j],s):U[j],y=fy(s,u),e=.4;MP.world(M,s,u,y,q);k=i*nc+j;ps[k*3]=q.x-o.x;ps[k*3+1]=y-o.y;ps[k*3+2]=q.z-o.z;
      Y[k]=y;uv[k*2]=u;uv[k*2+1]=s;at[k]=t;mk(s,u,m);am.set(m,k*4);}}
  for(i=0;i<nr;i++){t=th(R[i]);kp=MP.at(M,M.K,R[i]);for(j=0;j<nc;j++){k=i*nc+j;var i0=i?i-1:0,i1=i<nr-1?i+1:i,j0=j?j-1:0,j1=j<nc-1?j+1:j,gs,gu=(Y[i*nc+j1]-Y[i*nc+j0])/(wp?UU[i*nc+j1]-UU[i*nc+j0]:U[j1]-U[j0]);
      if(i&&i<nr-1)gs=(Y[i1*nc+j]-Y[i0*nc+j]-(wp?gu*(UU[i1*nc+j]-UU[i0*nc+j]):0))/(R[i1]-R[i0]);else{var ee=.6,ue=wp?UU[k]:U[j];gs=(fy(R[i]+ee,ue)-fy(R[i]-ee,ue))/(2*ee);}gs/=Math.max(.25,1-kp*(wp?UU[k]:U[j]));
      var x=-gs*Math.sin(t)-gu*Math.cos(t),z=gs*Math.cos(t)-gu*Math.sin(t),l=1/Math.hypot(x,1,z);nn[k*3]=x*l;nn[k*3+1]=l;nn[k*3+2]=z*l;}}
  var ix=new Uint32Array((nr-1)*(nc-1)*6),p=0;for(i=0;i<nr-1;i++)for(j=0;j<nc-1;j++){var a=i*nc+j,b=a+1,c=a+nc,d=c+1;ix[p++]=a;ix[p++]=b;ix[p++]=c;ix[p++]=b;ix[p++]=d;ix[p++]=c;}
  var g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(ps,3));g.setAttribute("normal",new T.BufferAttribute(nn,3));g.setAttribute("uv",new T.BufferAttribute(uv,2));g.setAttribute("aM",new T.BufferAttribute(am,4));g.setAttribute("aT",new T.BufferAttribute(at,1));g.setIndex(new T.BufferAttribute(ix,1));g.computeBoundingSphere();
  var me=new T.Mesh(g,terrMat(side||T.FrontSide));me.position.copy(o);me.receiveShadow=true;return me;
}
var FLAT=/^(hanok|chalet|station|hut|bath|stall|mill|igloo)/;
function seat(o){   /* 비탈에 놓인 물건: 바위·나무는 낮은 쪽까지 묻고, 집은 높은 쪽에 맞춰 올린 뒤 축대로 받침. o.dy=그릴 높이 차, o.fd=축대 깊이 */
  if(o.dy!=null)return;var mn=1e9,mx=-1e9,i,r=o.r*(FLAT.test(o.k)?1:.8);for(i=0;i<8;i++){var y=G(o.s+Math.cos(i*.7854)*r,o.u+Math.sin(i*.7854)*r);if(y<mn)mn=y;if(y>mx)mx=y;}
  var lo=Math.max(0,o.y-mn),hi=Math.max(0,mx-o.y);o.fd=0;
  if(FLAT.test(o.k)){o.dy=hi>.3?Math.min(hi*.62,2.6):0;if(lo+o.dy>.3)o.fd=Math.min(lo+o.dy+.4,8);}
  else o.dy=-Math.min(lo*.92,o.h*.45);
  o.dy+=GV(o.s,o.u)-G(o.s,o.u);}
function footing(a){   /* 집 밑 축대: 돌을 두세 단 쌓고 윗면에 눈 */
  a=a.filter(function(o){return o.fd;});if(!a.length)return null;var b=new PR.B(),O=P(a[0].s,0),town=M.th==="town",C0=town?["#8f8a86","#a09a94","#7f7b7a"]:M.th==="glacier"?["#8fc9e6","#a9d9ef","#7ab9dc"]:M.th==="onsen"?["#6f5a56","#7f6862","#5f4c4a"]:["#7a8494","#8a94a3","#6b7586"];
  a.forEach(function(o){var bx=foot(o.k),w=(bx[1]-bx[0])*o.sc,l=(bx[3]-bx[2])*o.sc,cx=(bx[0]+bx[1])/2*o.sc,cz=(bx[2]+bx[3])/2*o.sc,n=Math.max(1,Math.ceil(o.fd/.75)),h=o.fd/n,i,j,e,p=P(o.s,o.u,o.y+o.dy-.1),R=MP.rng(Math.round(o.s*13+o.u*7));
    p.sub(O);b.m.compose(p,new T.Quaternion().setFromEuler(new T.Euler(0,-th(o.s)+o.ry,0)),new V3(1,1,1));
    b.set(0);b.add(PR.box(),"#eef4fb",cx,-.03,cz,0,0,0,w+.5,.16,l+.5);
    for(i=0;i<n;i++){var g=.12+i*.16,y=-.1-h*(i+.5);b.add(PR.box(),C0[o.far?i%2:2],cx,y,cz,0,0,0,w+g*2-.16,h,l+g*2-.16);
      if(!o.far)for(e=0;e<4;e++){var L=(e<2?w:l)+g*2,N=Math.max(2,Math.round(L/1.15)),x=-L/2;for(j=0;j<N;j++){var d=j===N-1?L/2-x:L/N*(.8+R()*.4),q=x+d/2,s=e%2?1:-1;x+=d;
        b.add(PR.box(),C0[Math.floor(R()*3)],e<2?cx+q:cx+s*(w/2+g-.1),y,e<2?cz+s*(l/2+g-.1):cz+q,0,0,0,(e<2?d-.05:.26+R()*.08),h-.05,(e<2?.26+R()*.08:d-.05));}}}
    b.m.identity();});
  var m=mesh(b);m.position.copy(O);m.castShadow=m.receiveShadow=true;return m;}
var FOOT={};
function foot(k){if(FOOT[k])return FOOT[k];var q=[1e9,-1e9,1e9,-1e9];PR.part(k).parts.forEach(function(p){var a=p.ge.attributes.position;for(var i=0;i<a.count;i++)if(a.getY(i)<.7){var x=a.getX(i),z=a.getZ(i);q[0]=Math.min(q[0],x);q[1]=Math.max(q[1],x);q[2]=Math.min(q[2],z);q[3]=Math.max(q[3],z);}});return FOOT[k]=q;}
function chunk(i){   /* 땅 한 조각 + 그 위의 물건 */
  var s0=i*STEP-STEP,s1=s0+STEP,g=new T.Group(),k={g:g,s0:s0,s1:s1,near:[],far:[],on:null};root.add(g);CH[i]=k;if(s0>=M.L-1)return k;s1=Math.min(s1,M.L);
  g.add(grid(rows(s0,s1),cols(),GV,mask));
  /* 물건: 종류별로 묶음 */
  var by={};M.ob.forEach(function(o){if(o.s>=s0&&o.s<s1){seat(o);(by[o.k]=by[o.k]||[]).push(o);}});
  Object.keys(by).forEach(function(n){var a=by[n],r=PR.part(n);if(!r)return;var ms=a.map(function(o){var m=new M4(),q=new T.Quaternion().setFromEuler(new T.Euler(0,-th(o.s)+o.ry,0));return m.compose(P(o.s,o.u,o.y+o.dy-.12),q,new V3(o.sc,o.sc,o.sc));});
    r.parts.forEach(function(p){var im=new T.InstancedMesh(p.ge,p.mt,a.length);ms.forEach(function(m,i){im.setMatrixAt(i,m);});im.castShadow=true;im.receiveShadow=true;im.computeBoundingSphere();g.add(im);k.near.push(im);});
    var ip=PR.impostor(n,ren,LIT),im=new T.InstancedMesh(ip.ge,ip.mt,a.length);ms.forEach(function(m,i){im.setMatrixAt(i,m);});im.computeBoundingSphere();im.visible=false;im.layers.set(1);g.add(im);k.far.push(im);});
  var fm=[];Object.keys(by).forEach(function(n){if(FLAT.test(n)&&PR.part(n))fm=fm.concat(by[n]);});fm=footing(fm);if(fm)g.add(fm);
  var mo=[];M.ob.forEach(function(o){if(o.s>=s0&&o.s<s1&&/^(pine|deadtree|boulder|cairn|basalt|maple|spire|persim|stonelamp|jang)/.test(o.k))mo.push(o);});
  if(mo.length&&!GP.soft){if(!TU.mg){var q=new T.BufferGeometry(),ps=[],cl=[],ix=[],NA=LOW?16:40,NR=LOW?5:12,ja,jr;for(jr=0;jr<=NR;jr++)for(ja=0;ja<=NA;ja++){var an=ja/NA*6.28318,rr=jr/NR,f=1+.10*Math.sin(an*3+1)+.06*Math.sin(an*5+2),al=1-Math.max(0,Math.min(1,(rr-.40)/.58));al=al*al*(3-2*al);ps.push(Math.sin(an)*rr*f,Math.exp(-rr*rr*3.1)-.045,Math.cos(an)*rr*f);cl.push(1,1,1,al);}
        for(jr=0;jr<NR;jr++)for(ja=0;ja<NA;ja++){var z0=jr*(NA+1)+ja;ix.push(z0,z0+NA+1,z0+1,z0+1,z0+NA+1,z0+NA+2);}q.setAttribute("position",new T.Float32BufferAttribute(ps,3));q.setAttribute("color",new T.Float32BufferAttribute(cl,4));q.setIndex(ix);q.computeVertexNormals();TU.mg=q;TU.mm=new T.MeshStandardMaterial({color:C(L.snow),roughness:.93,vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6,emissive:C(L.sh),emissiveIntensity:.05});TU.mm.userData.keep=1;}
    TU.mm.color.set(L.snow).multiplyScalar(.97);TU.mm.emissive.set(L.sh);
    var im1=new T.InstancedMesh(TU.mg,TU.mm,mo.length);mo.forEach(function(o,i){var R=MP.rng(Math.round(o.s*7+o.u*3)+9),n=nrm(o.s,o.u),q=new T.Quaternion().setFromUnitVectors(new V3(0,1,0),n).multiply(new T.Quaternion().setFromEuler(new T.Euler(0,R()*6.28,0))),tree=/pine|tree|maple|persim/.test(o.k),w=Math.max(.5,o.r*(tree?1.15:1.18)),p=P(o.s,o.u,o.y);
      im1.setMatrixAt(i,new M4().compose(p.clone().addScaledVector(n,-.06),q,new V3(w*1.75*(1+R()*.2),Math.min(1.05,.42+w*.3),w*1.75*(1+R()*.2))));});
    im1.receiveShadow=true;im1.computeBoundingSphere();im1.renderOrder=1;g.add(im1);k.near.push(im1);}
  return k;
}
var LIT=null;

/* ── 하늘(한 번 그려 둠)과 먼 산 ── */
var SKY=`varying vec2 u;uniform vec3 top,mid,hor,sc,cc;uniform vec3 sd;uniform float cl,st;`;
function sky(){
  var U={top:{value:C(L.top)},mid:{value:C(L.mid)},hor:{value:C(L.hor)},sc:{value:C(L.sun)},cc:{value:C(L.cc)},sd:{value:sd()},cl:{value:L.cl},st:{value:L.st}};
  var rt=new T.WebGLRenderTarget(FX.q>1?2048:1024,FX.q>1?1024:512,{type:T.HalfFloatType,minFilter:T.LinearFilter,wrapS:T.RepeatWrapping,generateMipmaps:false});rt.texture.mapping=T.EquirectangularReflectionMapping;
  var m=new T.ShaderMaterial({uniforms:U,depthTest:false,vertexShader:"varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}",fragmentShader:SKY+PR.NZ+`
    float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n2(p);p=p*2.03+vec2(3.1,1.7);a*=.5;}return s;}
    void main(){float a=(u.x-.5)*6.28318,e=(u.y-.5)*3.14159;vec3 d=vec3(cos(e)*cos(a),sin(e),cos(e)*sin(a));float y=max(0.,d.y);
     vec3 c=mix(hor,mid,smoothstep(0.,.26,y));c=mix(c,top,smoothstep(.16,.85,y));float s=max(0.,dot(d,sd));
     c+=sc*(pow(s,6.)*.10+pow(s,40.)*.22);
     if(st>0.){vec2 g=vec2(a*70.,e*90.),i=floor(g);float r=h2(i);vec2 o=fract(g)-.5-(vec2(h2(i+3.),h2(i+5.))-.5)*.7;c+=st*vec3(.85,.9,1.)*smoothstep(.10+.08*h2(i+8.),0.,length(o*vec2(cos(e),1.)))*step(.86,r)*smoothstep(.05,.3,y)*1.3;}
     vec2 q=d.xz/(y+.16)*1.15;float f=fb(q*1.2+fb(q*.7)*.9),k=smoothstep(1.-cl*.72,1.18-cl*.42,f+.22)*smoothstep(.01,.16,y);float f2=fb((q+sd.xz*.12)*1.2+fb(q*.7)*.9);vec3 cw=cc*(.86+.5*clamp((f-f2)*2.6+.15,-.5,1.))+sc*pow(s,8.)*.35;c=mix(c,cw,k*.9);
     float dk=smoothstep(.99935,.9996,s);if(st>.5){dk=smoothstep(.9982,.9985,s);vec3 mc=vec3(1.05,1.05,.98)*(.86+.2*n2(d.xy*60.));c=mix(c,mc*1.35,dk);}else c+=sc*dk*9.*(1.-k*.8);
     if(d.y<0.)c=mix(c,hor,smoothstep(0.,-.03,d.y));gl_FragColor=vec4(c,1.);}`});
  var q=new T.Mesh(new T.PlaneGeometry(2,2),m),sc=new T.Scene(),cm=new T.OrthographicCamera(-1,1,1,-1,0,1);sc.add(q);var tone=ren.toneMapping;ren.toneMapping=T.NoToneMapping;ren.setRenderTarget(rt);ren.render(sc,cm);ren.setRenderTarget(null);ren.toneMapping=tone;q.geometry.dispose();m.dispose();
  var pm=new T.PMREMGenerator(ren),env=pm.fromEquirectangular(rt.texture);pm.dispose();
  var dome=new T.Mesh(new T.SphereGeometry(1900,48,24),new T.ShaderMaterial({uniforms:{t:{value:rt.texture}},side:T.BackSide,depthWrite:false,vertexShader:"varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p;}",fragmentShader:"uniform sampler2D t;varying vec3 d;void main(){vec3 n=normalize(d);vec2 u=vec2(atan(n.z,n.x)*.15915494+.5,asin(clamp(n.y,-1.,1.))*.31830989+.5);gl_FragColor=vec4(texture2D(t,u).rgb,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}"}));dome.renderOrder=-10;dome.layers.set(1);dome.frustumCulled=false;
  return {dome:dome,rt:rt,env:env};
}
function sd(){var a=L.sd[0],e=L.sd[1];return new V3(Math.sin(a)*Math.cos(e)*1,Math.sin(e),-Math.cos(a)*Math.cos(e)).normalize();}
function bgRing(k){var o=new T.Group();PR.part(k).parts.forEach(function(p){p.mt.fog=false;if(!p.mt.userData.up){p.mt.userData.up=1;var hz={value:C(L.hor)},sh={value:C(L.sh)},rk={value:C(L.mr)},sn={value:C(L.snow)};p.mt.onBeforeCompile=function(s){s.uniforms.hzU=hz;s.uniforms.shU=sh;s.uniforms.rkU=rk;s.uniforms.snU=sn;
    s.vertexShader="varying vec3 vPm,vNm;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvPm=(modelMatrix*vec4(position,1.)).xyz-(modelMatrix*vec4(0.,0.,0.,1.)).xyz;vNm=normalize(mat3(modelMatrix)*normal);");
    s.fragmentShader="varying vec3 vPm,vNm;uniform vec3 hzU,shU,rkU,snU;\n"+PR.NZ+"float fb(vec2 p){return n2(p)*.5+n2(p*2.1+3.)*.27+n2(p*4.3+7.)*.15+n2(p*8.7+1.)*.08;}\n"+s.fragmentShader.replace("#include <map_fragment>","#include <map_fragment>\n{vec3 N=normalize(vNm);float az=atan(vPm.x,vPm.z)*640.,a=fb(vec2(az*.030,vPm.y*.018)),b=fb(vec2(az*.09+vPm.y*.05,vPm.y*.055+a*3.)),rg=abs(n2(vec2(az*.055+b*2.,vPm.y*.012))*2.-1.);float up=smoothstep(20.,190.,vPm.y);float s=smoothstep(.40,.58,N.y*.62+(a-.5)*.75+(b-.5)*.55+up*.16+.12);vec3 rock=mix(mix(rkU*.6,shU*.62,.45),mix(rkU*1.15,shU*.95,.5),b)*(.74+.4*smoothstep(.1,.5,rg));vec3 snow=mix(shU*1.12,snU,smoothstep(.12,.55,rg*.7+a*.45));vec3 m=mix(rock,snow,s);diffuseColor.rgb=mix(diffuseColor.rgb,m,.80);}").replace("#include <opaque_fragment>","outgoingLight=mix(outgoingLight,hzU*.92,clamp(smoothstep(95.,-40.,vPm.y)*.55+.06,0.,1.));\n#include <opaque_fragment>");};p.mt.needsUpdate=true;}var c=new T.Mesh(p.ge,p.mt);c.frustumCulled=false;o.add(c);});o.scale.y=.7;return o;}   /* 블렌더로 만든 먼 산 고리(안개는 받지 않음) */
function mountains(){   /* 카메라를 따라다니는 먼 산줄기 두 겹 */
  var n=FX.q?260:140,R=FX.q?20:12,ps=[],ix=[],i,j,seed=M.D.seed;
  for(j=0;j<=R;j++)for(i=0;i<=n;i++){var a=i/n*6.28318,t=j/R,r=680+t*900,bk=Math.max(0,Math.cos(a)),x=Math.sin(a)*r,z=Math.cos(a)*r,ca=Math.cos(a)*5,sa=Math.sin(a)*5;
    var rg=0,am=1,f=1,k;for(k=0;k<5;k++){var nv=1-Math.abs(MP.noise(ca*f+t*2.2*f+k*9+20,sa*f+t*1.7*f+20,seed+k));rg+=nv*nv*am;am*=.46;f*=2.05;}
    var pk=Math.exp(-Math.pow((t-.34)/.16,2))*.62+Math.exp(-Math.pow((t-.78)/.17,2)),y=(rg/1.85)*pk*(250+190*bk)*L.mh-55-90*(1-pk);ps.push(x,y,z);}
  for(j=0;j<R;j++)for(i=0;i<n;i++){var p=j*(n+1)+i;ix.push(p,p+1,p+n+1,p+1,p+n+2,p+n+1);}
  var g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(ps,3));g.setIndex(ix);g.computeVertexNormals();
  var m=new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{sd:{value:sd()},sc:{value:C(L.sun).multiplyScalar(Math.min(1,L.si*.36))},am:{value:C(L.h1).multiplyScalar(.55)},rk:{value:C(L.mr)},sn:{value:C(L.snow)},hz:{value:C(L.hor)}},vertexShader:"varying vec3 p,n;void main(){p=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:"varying vec3 p,n;uniform vec3 sd,sc,am,rk,sn,hz;\n"+PR.NZ+"void main(){vec3 N=normalize(n);if(N.y<0.)N=-N;float a=n2(p.xz*.045+p.y*.03),b=n2(p.xz*.16+p.y*.11);N=normalize(N+vec3(a-.5,0.,b-.5)*.55);float s=smoothstep(.42,.6,N.y+(a-.5)*.3+(b-.5)*.2);vec3 c=mix(rk,sn,s)*(am+sc*max(0.,dot(N,sd)));float r=length(p.xz),h=smoothstep(210.,-20.,p.y);c=mix(c,hz,clamp(.26+(r-680.)*.00042+h*.62,0.,1.));gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}"}));
  m.frustumCulled=false;m.renderOrder=-9;m.layers.set(1);return m;
}

/* ── 맵 전용 구조물 ── */
function mesh(b,sh){var m=new T.Mesh(b.done(),PR.MAT);m.castShadow=sh!==false;m.receiveShadow=true;return m;}
function put(b,s,u,y,ry){b.m.compose(P(s,u,y),new T.Quaternion().setFromEuler(new T.Euler(0,-th(s)+(ry||0),0)),new V3(1,1,1));return b;}
/* 큰 좌표에서 떨리지 않게 묶음의 기준점을 옮겨 둠 */
function group(s,f){var o=P(s,0),b=new PR.B(),r=f(b),m;for(var i=0;i<b.p.length;i+=3){b.p[i]-=o.x;b.p[i+1]-=o.y;b.p[i+2]-=o.z;}m=mesh(b);m.position.copy(o);m.userData.s=s;root.add(m);dyn.st.push(m);return m;}
/* 점프대 모델(폭 6 높이 2 길이 8)을 자리에 맞게 휨: 옆 테두리는 제 크기로 두고 가운데만 늘림. 윗면은 규칙의 점프 높이, 밑은 땅을 따라감 */
function bendKick(k){
  var hw=k.w/2,ed=Math.min(1,k.w/6),O=P(k.s+k.len/2,k.u),cut=[],i,n=k.w>7?Math.ceil(k.w/1.5):0;for(i=1;i<n;i++)cut.push(-2+4*i/n);
  function f(x,y,z,o){var a=Math.abs(x),t=Math.max(0,Math.min(.9995,z/8+.5)),u=k.u+(x<0?-1:1)*(a>2?hw-ed*(3-a):a/2*(hw-ed)),s=k.s+k.len*(z/8+.5),q=2*t*t*(.62+.38*t),d=MP.kickd(k,k.s+k.len*t,k.u),h=y>=q?d+(y-q)*Math.min(1,ed*1.2):d*(q>.001?y/q:0);
    MP.world(M,s,u,G(Math.min(s,k.e),u)+h-(/cart|plank|wood/.test(k.k)?.03:.1)-.4*Math.max(0,1-y/.12),o);return o;}
  PR.part(XKK[k.k]).parts.forEach(function(p){var g=p.ge,A=g.attributes,nm=Object.keys(A),tri=[],X=g.index,c=X?X.count:A.position.count,j,vs=[];   /* 같은 꼭짓점은 한 번만 계산 */
    function rd(i){if(X)i=X.getX(i);if(vs[i])return vs[i];var o=vs[i]={};nm.forEach(function(q){var a=A[q],e=[],l;for(l=0;l<a.itemSize;l++)e.push(a.isInterleavedBufferAttribute?a.data.array[i*a.data.stride+a.offset+l]:a.array[i*a.itemSize+l]);o[q]=e;});return o;}
    function mix(a,b,t){var o={};nm.forEach(function(q){o[q]=a[q].map(function(w,l){return w+(b[q][l]-w)*t;});});return o;}
    for(i=0;i<c;i+=3)tri.push([rd(i),rd(i+1),rd(i+2)]);
    cut.forEach(function(X){var out=[];tri.forEach(function(t){var lo=0,hi=0;t.forEach(function(q){if(q.position[0]<X-1e-4)lo++;else if(q.position[0]>X+1e-4)hi++;});if(!lo||!hi){out.push(t);return;}
      [-1,1].forEach(function(sg){var poly=[];for(j=0;j<3;j++){var a=t[j],b=t[(j+1)%3],da=(a.position[0]-X)*sg,db=(b.position[0]-X)*sg;if(da>=0)poly.push(a);if(da*db<0)poly.push(mix(a,b,da/(da-db)));}for(j=1;j<poly.length-1;j++)out.push([poly[0],poly[j],poly[j+1]]);});});tri=out;});
    var ge=new T.BufferGeometry(),arr={},ix=[],cnt=0;nm.forEach(function(q){arr[q]=[];});var o={},ox={},oy={},oz={},ex=new V3(),ey=new V3(),ez=new V3(),N=new V3(),w=new V3(),e=.02;
    tri.forEach(function(t){t.forEach(function(q){if(q.i!=null){ix.push(q.i);return;}ix.push(q.i=cnt++);var x=q.position[0],y=q.position[1],z=q.position[2],m=q.normal;f(x,y,z,o);
      if(m){f(x+(x>0?-e:e),y,z,ox);f(x,y+(y<1.9?e:-e),z,oy);f(x,y,z+(z>0?-e:e),oz);ex.set(ox.x-o.x,ox.y-o.y,ox.z-o.z).multiplyScalar(x>0?-1:1);ey.set(oy.x-o.x,oy.y-o.y,oy.z-o.z).multiplyScalar(y<1.9?1:-1);ez.set(oz.x-o.x,oz.y-o.y,oz.z-o.z).multiplyScalar(z>0?-1:1);
        N.set(0,0,0).addScaledVector(w.crossVectors(ey,ez),m[0]).addScaledVector(w.crossVectors(ez,ex),m[1]).addScaledVector(w.crossVectors(ex,ey),m[2]).normalize();}
      nm.forEach(function(n){var a=q[n];if(n==="position")a=[o.x-O.x,o.y-O.y,o.z-O.z];else if(n==="normal")a=[N.x,N.y,N.z];for(var l=0;l<a.length;l++)arr[n].push(a[l]);});});});
    nm.forEach(function(q){ge.setAttribute(q,new T.Float32BufferAttribute(arr[q],A[q].itemSize));});ge.setIndex(ix);ge.computeBoundingSphere();
    var me=new T.Mesh(ge,p.mt);me.position.copy(O);me.castShadow=me.receiveShadow=true;me.userData.s=k.s;root.add(me);dyn.st.push(me);});
}
function kicker(k){   /* 점프대: 윗면은 땅 재질(다진 눈), 옆면과 입술 줄 */
  var n=Math.max(8,Math.round(k.len*1.6)),nu=Math.max(4,Math.round(k.w)),R=[],U=[],i;for(i=0;i<=n;i++)R.push(k.s+k.len*Math.min(.9995,i/n));for(i=0;i<=nu;i++)U.push(k.u+k.w*(i/nu-.5)*.9998);
  var ice=k.k==="ice",wood=k.k==="wood"||k.k==="cart"||k.k==="plank",top=grid(R,U,function(s,u){return G(s,u)+MP.kickd(k,Math.max(k.s,Math.min(k.e,s)),Math.max(k.u-k.w/2,Math.min(k.u+k.w/2,u)))+.012;},function(s,u,o){var t=(s-k.s)/k.len;o[0]=1;o[1]=ice?.75:0;o[2]=0;o[3]=!wood&&t>.93?1:0;return o;});
  if(!wood)root.add(top),dyn.st.push(top),top.userData.s=k.s,top.castShadow=true;else top.geometry.dispose();
  var XK=XKK[k.k]&&PR.has(XKK[k.k])&&!(k.lift&&k.k==="snow");if(XK)bendKick(k);
  group(k.s,function(b){var c=ice?"#8ccbea":k.k==="rock"?"#77828f":wood?"#7a5540":"#dfe9f6",cp=L.pc,s,a,q,i;b.set(0,0,ice?.2:.9);
    if(!XK||k.k==='snow'||ice)[-1,1].forEach(function(d){for(i=0;i<n;i++){var s0=R[i],s1=R[i+1],u=k.u+d*(k.w/2-(XK?(ice?1.2:.3):0)),h0=G(s0,u),h1=G(s1,u),A=P(s0,u,h0-.3),B=P(s1,u,h1-.3),D=P(s1,u,h1+MP.kickd(k,s1,u*.99999+k.u*.00001)),E=P(s0,u,h0+MP.kickd(k,s0,u*.99999+k.u*.00001));if(d>0)b.quad(A,B,D,E,c);else b.quad(B,A,E,D,c);}});
    if(!XK||k.k==='snow'||ice)for(i=0;i<nu;i++){var is=XK?(ice?1.2:.3):.006,iw=XK?1-is*2/k.w:1,u0=k.u+(U[i]-k.u)*iw,u1=k.u+(U[i+1]-k.u)*iw,e=k.e-is,y0=G(k.e,u0),y1=G(k.e,u1),h=k.h;b.quad(P(k.e,u1,y1-.4),P(k.e,u0,y0-.4),P(k.e,u0,y0+MP.kickd(k,e,u0)),P(k.e,u1,y1+MP.kickd(k,e,u1)),c);}
    if(k.lift&&k.k==="snow"){var LR=MP.rng(Math.round(k.s));[-1,1].forEach(function(d){for(var y=0,row=0;y<k.h;y+=.62,row++){var s=k.s+k.len*Math.min(1,(y+.2)/k.h)+LR()*.3;while(s<k.e-.15){var l=Math.min(k.e-s,.95+LR()*.5),u=k.u+d*(k.w/2-.02),sm=s+l/2,top=MP.kickd(k,s+l*.1,k.u)-.06,h=Math.min(.58,top-y);if(h>.16){put(b,sm,u,G(sm,u)+y+h/2-.04);b.set(.3);b.add(PR.box(),["#dfe9f6","#d3e0f1","#e9f1fa"][Math.floor(LR()*3)],0,0,0,Math.atan2(G(s+l,u)-G(s,u),l),0,0,.2,h-.05,l-.06);b.m.identity();}s+=l;}}   /* 눈 벽돌 */
      var pt=[],q;for(q=0;q<=12;q++){var ss=k.s+k.len*Math.min(.999,.06+.94*q/12),uu=k.u+d*(k.w/2-.03);pt.push(P(ss,uu,G(ss,uu)+MP.kickd(k,ss,k.u)-.05));}b.set(0);b.tube(pt,function(t){return .13+.03*Math.sin(t*23+d);},"#f4f8fd",7);});}
    if(wood){for(i=0;i<n;i++){b.set(0);(function(){var uL=k.u-k.w/2+.04,uR=k.u+k.w/2-.04,f=function(s,u){return P(s,u,G(s,u)+MP.kickd(k,s,u)-.05);};b.quad(f(R[i],uL),f(R[i],uR),f(R[i+1],uR),f(R[i+1],uL),"#4a3628");})();var x0=R[i],x1=R[i]+(R[i+1]-R[i])*.94,uL=k.u-k.w/2,uR=k.u+k.w/2,f=function(s,u){return P(s,u,G(s,u)+MP.kickd(k,s,Math.max(k.u-k.w/2+.001,Math.min(k.u+k.w/2-.001,u)))+.03);};b.quad(f(x0,uL),f(x0,uR),f(x1,uR),f(x1,uL),i===n-1?cp:["#a47a55","#96704e","#b18660"][i%3]);}}
    /* 양옆 깃대 */
    b.set(0);[-1,1].forEach(function(d){var u=k.u+d*(k.w/2+.5),y=G(k.e-1,u);put(b,k.e-1,u,y);b.add(PR.cyl(1,1,6),"#e8ecf3",0,(k.h+1.8)/2,0,0,0,0,.045,k.h+1.8,.045);b.add(PR.box(),cp,-.36*d,k.h+1.5,0,0,0,0,.72,.5,.03);b.m.identity();});});
}
/* 블렌더 모델(assets/board/3d)로 바꿔 끼우는 것들: 없으면 아래 코드 모양 그대로 */
var XR={bone:"rail-bone",fence:"rail-fence",rainbow:"rail-rainbow",hand:"rail-hand",wallt:"rail-wallt",log:"rail-log",bamboo:"rail-bamboo",ridge:"rail-ridge"},XKK={wood:"kick-wood",cart:"kick-cart",plank:"kick-plank",snow:"kick-snow",ice:"kick-ice",rock:"kick-rock"};
function xkinds(m){var s={};m.rail.forEach(function(r){if(XR[r.k])s[XR[r.k]]=1;if(r.k==="wire")s["wire-post"]=1;});m.kick.forEach(function(k){if(XKK[k.k])s[XKK[k.k]]=1;});if(m.gate.length)s.gate=s["gate-b"]=1;if(m.hoop.length)s.hoop=1;if(m.sign.length)s.sign=1;if(m.smash.length)s.icewall=1;s.arch=1;s["bg-"+m.th]=1;m.dyn.forEach(function(d){s[d.t==="ball"?"snowball":d.t==="geyser"?"geyser-rim":d.t]=1;});m.gap.forEach(function(g){if(g.br)s.bridge=1;});return Object.keys(s);}
function seg(A,B,sx,sy,L){var o=new T.Object3D();o.position.copy(A);o.lookAt(B);o.scale.set(sx,sy,A.distanceTo(B)/L);o.updateMatrix();return o.matrix.clone();}
function at(s,u,y,ry,sx,sy,sz){return new M4().compose(P(s,u,y),new T.Quaternion().setFromEuler(new T.Euler(0,-th(s)+(ry||0),0)),new V3(sx||1,sy||sx||1,sz||sx||1));}
function inst(k,ms,s){PR.part(k).parts.forEach(function(p){var im=new T.InstancedMesh(p.ge,p.mt,ms.length);ms.forEach(function(m,i){im.setMatrixAt(i,m);});im.castShadow=im.receiveShadow=true;im.computeBoundingSphere();im.userData.s=s;root.add(im);dyn.st.push(im);});}
function solo(k){var o=new T.Group();PR.part(k).parts.forEach(function(p){var c=new T.Mesh(p.ge,p.mt);c.castShadow=c.receiveShadow=true;o.add(c);});return o;}
function railGLB(r,key,L){var pts=railPts(r),n=pts.length,i,j=0,cum=[0],q=[];for(i=1;i<n;i++)cum.push(cum[i-1]+pts[i].distanceTo(pts[i-1]));var tot=cum[n-1],N=Math.max(1,Math.round(tot/L));
  for(i=0;i<=N;i++){var d=tot*i/N;while(j<n-2&&cum[j+1]<d)j++;q.push([new V3().lerpVectors(pts[j],pts[j+1],Math.min(1,(d-cum[j])/Math.max(1e-6,cum[j+1]-cum[j]))),r.S[j]]);}
  for(i=0;i<N;i+=10){var ms=[];for(j=i;j<Math.min(N,i+10);j++)ms.push(seg(q[j][0],q[j+1][0],1,1,L));inst(key,ms,q[i][1]);}}
function railPts(r,dy){return r.S.map(function(s,i){return P(s,r.U[i],r.Y[i]+(dy||0));});}
function railMesh(r){
  var pts=railPts(r),n=pts.length,i,k=r.k,X=XR[k]&&PR.has(XR[k]);if(X){railGLB(r,XR[k],k==="log"?6:4);if(k!=="hand")return;}
  if(k==="wire"&&PR.has("wire-post"))inst("wire-post",[0,n-1].map(function(i){return at(r.S[i],r.U[i],G(r.S[i],r.U[i])-.1,0,1,(r.Y[i]-G(r.S[i],r.U[i])+.35)/5.6,1);}),r.s0);
  group((r.s0+r.s1)/2,function(b){
    function post(i,w,c,cap,dy){var y0=G(r.S[i],r.U[i])-.3,p=pts[i],h=p.y-y0-(dy||0);if(h<.2)return;b.m.identity();b.set(cap||0);b.add(PR.box(),c,p.x,y0+h/2,p.z,0,-th(r.S[i]),0,w,h,w);}
    var rgb=["#e5484d","#f08a3c","#f2c94c","#4fb477","#3f8fd6","#8b5fd0"];
    if(k==="fence"){b.set(0);b.sweep(pts,[[-.09,0],[.09,0],[.07,-.17],[-.07,-.17]],"#a77a50");b.sweep(railPts(r,-.5),[[-.05,0],[.05,0],[.05,-.12],[-.05,-.12]],"#8b6442");for(i=0;i<n;i+=2)post(i,.13,"#6f4d34",1,.04);}
    else if(k==="rainbow"){b.set(0,.12,.3);var q=pts;for(i=0;i<n-1;i++)b.sweep([q[i],q[i+1]],[[-.16,0],[.16,0],[.16,-.12],[-.16,-.12]],rgb[Math.floor(i/n*18)%6]);for(i=0;i<n;i+=3)post(i,.1,"#6b7688",0,.1);}
    else if(k==="wire"){b.set(0,0,.35);b.tube(pts,.055,"#39414f",7);b.set(.7,0,.4);if(!PR.has("wire-post"))[0,n-1].forEach(function(i){var s=r.S[i],u=r.U[i];put(b,s,u,G(s,u));[-1,1].forEach(function(d){b.add(PR.cyl(.8,1,8),"#3d6f9e",d*2.4,2.6,0,0,0,0,.2,5.6,.2);});b.add(PR.box(),"#3d6f9e",0,5.3,0,0,0,0,5.6,.3,.3);b.add(PR.cyl(1,1,16),"#e0a63a",0,r.Y[i]-G(s,u)-.05,0,0,0,1.57,.34,.16,.34);b.m.identity();});b.set(0);for(i=4;i<n-4;i+=5){var p=pts[i],d=(i/5|0)%3;b.tri(new V3(p.x-.28,p.y-.05,p.z),new V3(p.x+.28,p.y-.05,p.z),new V3(p.x,p.y-.6,p.z),rgb[d*2]);b.tri(new V3(p.x+.28,p.y-.05,p.z),new V3(p.x-.28,p.y-.05,p.z),new V3(p.x,p.y-.6,p.z),rgb[d*2]);}}
    else if(k==="ridge"){b.set(.25,.06,.14);b.sweep(pts,[[-.13,0],[.13,0],[.75,-2.2],[-.75,-2.2]],function(i,j){return j===0?"#e3f6fe":j===2?"#4a93c0":(i%3?"#9bd6f2":"#83c6ea");});}
    else if(k==="bone"){b.set(.3,0,.5);b.tube(railPts(r,-.2),.2,"#efe6d2",9);for(i=0;i<n;i++){var a=pts[i],c=pts[Math.min(n-1,i+1)],e=Math.atan2(c.y-a.y,1.5);put(b,r.S[i],r.U[i],r.Y[i]-.24);b.add(PR.sph(10),"#f4ecda",0,0,0,-e,0,0,.42,.27,.36);b.add(PR.box(),"#e6dcc6",0,-.35,0,-e,0,0,.1,.5,.4);b.m.identity();}[0,n-1].forEach(function(i){post(i,.5,"#e6dcc6",1,.3);});}
    else if(k==="hand"){b.set(0,0,.5);if(!X){b.sweep(pts,[[-.08,0],[.08,0],[.1,-.13],[-.1,-.13]],"#7d3f33");for(i=0;i<n;i+=3){post(i,.26,"#9095a0",1,.12);}}b.set(1);for(i=0;i<n-1;i+=1){var s=r.S[i],u=r.U[i]+1.5;put(b,s+.7,u,G(s+.7,u));b.add(PR.box(),i%2?"#8d929d":"#9ba0aa",0,.02,0,0,0,0,2.3,.26,.8);b.m.identity();}}
    else if(k==="wallt"){b.set(0);b.sweep(pts,[[-.3,-.22],[.3,-.22],[.34,-1.9],[-.34,-1.9]],function(i){return i%2?"#a59a8c":"#b3a898";});b.set(.55);b.sweep(pts,[[-.13,0],[.13,0],[.55,-.28],[-.55,-.28]],function(i,j){return i%2?"#39465c":"#465570";});}
    else if(k==="rope"||k==="brope"){b.set(0);b.tube(pts,k==="rope"?.06:.085,k==="rope"?"#5b4032":"#c9a26a",7);if(k==="rope"){for(i=2;i<n-1;i+=3)dyn.lan.push([pts[i].x,pts[i].y-.04,pts[i].z,.8]);[0,n-1].forEach(function(i){post(i,.24,"#6a4a36",1,.04);});}else for(i=1;i<n-1;i++){var y=G(r.S[i],0)+.02,p=pts[i];if(r.S[i]>1330&&r.S[i]<1378)b.tube([new V3(p.x,y,p.z),p],.025,"#b08d5c",4);}[0,n-1].forEach(function(i){post(i,.3,"#6d5a4c",1,-.4);});}
    else if(k==="log"){b.set(.55);b.tube(railPts(r,-.26),function(t){return .27-.07*t;},function(i,j){return j%2?"#7b6252":"#6c5547";},9);for(i=2;i<n;i+=4){var g=pts[i];b.tube([new V3(g.x,g.y-.3,g.z),new V3(g.x+(i%8?.7:-.7),g.y-.1,g.z+.2)],.07,"#6c5547",5);}[2,n-3].forEach(function(i){put(b,r.S[i],r.U[i],G(r.S[i],r.U[i]));var h=r.Y[i]-G(r.S[i],r.U[i])-.5;if(h>.1){b.set(1);b.add(PR.flat(PR.ico(1)),"#7d8796",0,h*.4,0,0,i,0,.6,h*.75+.2,.5);}b.m.identity();});}
    else if(k==="bamboo"){b.set(0,0,.4);b.sweep(pts,[[-.2,0],[-.12,-.13],[.12,-.13],[.2,0],[.24,-.02],[.15,-.21],[-.15,-.21],[-.24,-.02]],function(i,j){return j<3?"#cfe0a0":i%4===3?"#5f7d3c":"#86a658";});for(i=0;i<n;i+=4){var h=pts[i].y-G(r.S[i],r.U[i]);put(b,r.S[i],r.U[i],G(r.S[i],r.U[i]));[-1,1].forEach(function(d){b.add(PR.cyl(1,1,6),"#6f8f4a",d*.28,h*.5,0,0,0,d*.3,.05,h+.6,.05);});b.m.identity();}}
  });
}
function plats(p){   /* 올라탈 수 있는 지붕·기둥·차 */
  group(p.s,function(b){
    var hw=p.w/2,n=14,i,j,U=[],top=function(s,u){var t=(s-p.s0)/p.l;return p.y0+(p.y1-p.y0)*t+(p.gable?-Math.abs(u-p.u)*.34+.5:0);},F=function(q,r,d){return P(p.s0+p.l*q,p.u+hw*r,top(p.s0+p.l*q,p.u+hw*r)+(d||0));},gy=Math.min(G(p.s0,p.u),G(p.s1,p.u),G(p.s,p.u-hw),G(p.s,p.u+hw))-.5;
    if(p.k==="hanok"){   /* 기와지붕 길: 타는 면 높이는 그대로. 수키와 골, 용마루, 막새, 서까래, 돌 기단 */
      var nr=Math.max(8,Math.round(p.l/.62)),hs=[-1,1],q,LG2=["#3b4a64","#44546f","#3f4e69"],R0=MP.rng(Math.round(p.s*5));
      for(i=0;i<8;i++)hs.forEach(function(e){b.set(.25);var A=F(i/8,0,0),B=F(i/8,e,0),C1=F((i+1)/8,e,0),D=F((i+1)/8,0,0);if(e>0)b.quad(A,B,C1,D,"#33415a");else b.quad(D,C1,B,A,"#33415a");});
      for(i=0;i<nr;i++){q=(i+.5)/nr;hs.forEach(function(e){b.set(.3);b.tube([F(q,0,-.05),F(q,e*.992,-.05)],.115,LG2[i%3],5);b.set(0);var c=F(q,e,-.05);b.add(PR.cyl(1,1,6),"#5b6d8c",c.x,c.y,c.z,Math.PI/2,-th(p.s)+Math.PI/2,0,.13,.06,.13);});}
      b.set(0);b.tube([F(0,0,.02),F(.5,0,.02),F(1,0,.02)],.17,"#2c374b",8);b.set(0);
      [0,1].forEach(function(e){b.add(PR.box(),"#2c374b",F(e,0,.12).x,F(e,0,.12).y,F(e,0,.12).z,0,-th(p.s),0,.42,.42,.42);});
      hs.forEach(function(e){var pt=[],m=Math.round(p.l/1.1),j;for(j=0;j<=m;j++)pt.push(F(Math.min(.99,Math.max(.01,j/m)),e*.93,-.02));var sd=R0()*9;b.set(0);b.tube(pt,function(t){return .1+.055*Math.sin(t*m*1.1+sd);},"#f1f5fd",7);
        b.quad(F(0,e,-.04),F(1,e,-.04),F(1,e,-.3),F(0,e,-.3),"#5a3e2e");b.quad(F(1,e,-.04),F(0,e,-.04),F(0,e,-.3),F(1,e,-.3),"#5a3e2e");
        for(j=0;j<nr;j+=2){q=(j+1)/nr;b.tube([F(q,e*.74,-.36),F(q,e*.985,-.36)],.085,"#8a6244",4);}});
      b.quad(F(0,1,-.29),F(0,-1,-.29),F(1,-1,-.29),F(1,1,-.29),"#4d3527");b.quad(F(0,-1,-.29),F(0,1,-.29),F(1,1,-.29),F(1,-1,-.29),"#4d3527");
      [0,1].forEach(function(e){hs.forEach(function(r){var A=F(e,0,.0),B=F(e,r,.0),D=F(e,r,-.32),E=F(e,0,-.42);b.quad(A,B,D,E,"#6a4631");b.quad(B,A,E,D,"#6a4631");});});
      [(1-.82)/2,1-(1-.82)/2].forEach(function(q,e){var A=F(q,-.82,-.2),B=F(q,.82,-.2),C1=F(q,0,-.24),N=new V3().subVectors(F(e,0,0),F(.5,0,0)).setY(0).normalize();b.set(0);b.tri(A,B,C1,"#e9e0cf",N);b.tri(B,A,C1,"#e9e0cf",N);var o=N.clone().multiplyScalar(.04),lo=F(q,0,-.24).y-.62;b.tube([F(q,0,-.3).add(o),F(q,0,-.24).setY(A.y).add(o)],.1,"#6a4a36",6);[-1,1].forEach(function(r){var m=F(q,r*.3,0).add(o);b.tube([m.clone().setY(F(q,r*.3,-.3).y),m.clone().setY(A.y)],.07,"#6a4a36",6);});});
      body(.82,"#e9e0cf",1);
      var kk=.82,ee=(1-kk)/2,cs=[[ee,-kk],[1-ee,-kk],[1-ee,kk],[ee,kk]];
      for(i=0;i<4;i++){var a=cs[i],d=cs[(i+1)%4],LL=(i%2?p.w:p.l)*kk,ns=Math.max(3,Math.round(LL/1.05)),bt=[],tp=[];
        for(j=0;j<=6;j++){var t=j/6,qq=a[0]+(d[0]-a[0])*t,rr=a[1]+(d[1]-a[1])*t,g0=G(p.s0+p.l*qq,p.u+hw*rr);bt.push(P(p.s0+p.l*qq,p.u+hw*rr,Math.min(g0+.62,F(qq,rr,-.5).y)));tp.push(F(qq,rr,-.55));}
        b.set(.4);b.tube(bt,.12,"#6a4a36",6);b.set(0);b.tube(tp,.12,"#6a4a36",6);
        for(j=0;j<ns;j++){var t=(j+.5)/ns,qq=a[0]+(d[0]-a[0])*t,rr=(a[1]+(d[1]-a[1])*t)*1.04,g0=P(p.s0+p.l*qq,p.u+hw*rr,G(p.s0+p.l*qq,p.u+hw*rr)+.12);b.set(.8);PR.rock(b,1,j+i*17,.2,["#8f8a86","#a09a94","#7f7b7a"][(j+i)%3],g0.x,g0.y,g0.z,.62,.4,.42,j*1.7);}}
      }
    else if(p.k==="hex"){var g=PR.flat(PR.cyl(1,1,6)),R=MP.rng(Math.round(p.s*7)),q=[],x,z;b.set(1,0,.7);for(x=-Math.ceil(hw/1.36);x<=hw/1.36+1;x++)for(z=-Math.ceil(p.l/3.1)-1;z<=p.l/3.1+1;z++){var uu=p.u+x*1.36,ss=p.s+(z+(x&1)*.5)*1.55;if(Math.abs(uu-p.u)>hw+.15||ss<p.s0-.1||ss>p.s1+.1)continue;var y=top(ss,uu)-.04-R()*.1,h=y-gy;put(b,ss,uu,gy);b.add(g,["#57484c","#655354","#4c4349"][Math.floor(R()*3)],0,h/2,0,0,.5236,0,.9,h,.9,function(v,c){c.multiplyScalar(.72+.42*(v.y+.5));});b.m.identity();}
      b.set(1);for(i=0;i<9;i++){var w=i/9*6.28;PR.rock(b,2,i+80,.16,"#5d4a48",P(p.s+Math.cos(w)*p.l*.56,p.u+Math.sin(w)*hw*1.1).x,G(p.s+Math.cos(w)*p.l*.56,p.u+Math.sin(w)*hw*1.1)+.2,P(p.s+Math.cos(w)*p.l*.56,p.u+Math.sin(w)*hw*1.1).z,.8,.7,.8,w);}
      }
    else if(p.k==="chalet"){   /* 통나무 산장: 윗면은 타는 면 그대로(널판), 가장자리에 눈 */
      var CR=MP.rng(Math.round(p.s*3)),LG=["#9a6a45","#8a5d3c","#a5734c","#7f5536"],k0=.86,q0=(1-k0)/2,LI=function(a,b,t){return a+(b-a)*t;},gq=function(q,r){return G(p.s0+p.l*q,p.u+hw*r);},cor=[[q0,-k0],[1-q0,-k0],[1-q0,k0],[q0,k0]];
      for(i=0;i<16;i++){b.set(0);b.quad(F(i/16,-.93,.01),F(i/16,.93,.01),F((i+.93)/16,.93,.01),F((i+.93)/16,-.93,.01),["#a9774f","#9b6b46","#b28158"][i%3]);}b.quad(F(0,-1,-.03),F(0,1,-.03),F(1,1,-.03),F(1,-1,-.03),"#6b4a35");
      skirt(1,"#7a5238",.3);b.quad(F(0,1,-.3),F(0,-1,-.3),F(1,-1,-.3),F(1,1,-.3),"#5a3e2e");
      [[0,-1,1,-1],[1,-1,1,1],[1,1,0,1],[0,1,0,-1]].forEach(function(e,w){var L=w%2?p.w:p.l,n=Math.round(L/.9),pt=[],m;for(m=0;m<=n;m++){var t=m/n,q=LI(e[0],e[2],t),r=LI(e[1],e[3],t);pt.push(F(Math.min(.994,Math.max(.006,q)),Math.min(.985,Math.max(-.985,r)),-.05));}var sd=CR()*9;b.set(0);b.tube(pt,function(t){return .15+.05*Math.sin(t*n*1.3+sd);},"#f4f8fd",7);
        for(m=1;m<n*2;m++){if(CR()<.45)continue;var t=m/n/2,h=.25+CR()*.55,a=F(LI(e[0],e[2],t),LI(e[1],e[3],t),-.3);b.set(0,.05,.75);b.add(PR.cyl(1,.05,5),"#cfe8f8",a.x,a.y-h/2,a.z,Math.PI,0,0,.055,h,.055);}});
      for(i=0;i<4;i++){var a=cor[i],d=cor[(i+1)%4],LL=(i%2?p.w:p.l)*k0,A0=P(p.s0+p.l*a[0],p.u+hw*a[1],gq(a[0],a[1])-.25),B0=P(p.s0+p.l*d[0],p.u+hw*d[1],gq(d[0],d[1])-.25),A1=F(a[0],a[1],-.32),B1=F(d[0],d[1],-.32),nn=Math.round((A1.y-A0.y)/.43),off=i%2?.5:0,ex=.42/LL,N=new V3().subVectors(B0,A0).cross(new V3(0,1,0)).normalize(),mid=F(.5,0,0);if(new V3().subVectors(A1,mid).dot(N)<0)N.negate();
        for(j=0;j<nn;j++){var t=Math.min(1,(j+.5+off)/nn),l=new V3().lerpVectors(A0,A1,t),r=new V3().lerpVectors(B0,B1,t),a2=new V3().lerpVectors(l,r,-ex),b2=new V3().lerpVectors(l,r,1+ex);b.set(.25);b.tube([a2,l,new V3().lerpVectors(l,r,.5),r,b2],.235,LG[(j*3+i)%4],8);b.set(0);[a2,b2].forEach(function(q,z){b.add(PR.cyl(1,1,8),"#c99b6c",q.x,q.y,q.z,Math.PI/2,-Math.atan2(r.z-l.z,r.x-l.x)+Math.PI/2,0,.2,.05,.2);});}
        b.set(.7);var ns=Math.round(LL/.8);for(j=0;j<ns;j++){var t=(j+.5)/ns,q=new V3().lerpVectors(A0,B0,t).addScaledVector(N,.18);PR.rock(b,1,j+i*31,.3,["#8d97a8","#7b8697","#9aa4b3"][j%3],q.x,q.y+.35,q.z,.5,.42,.36,j);}
        var door=i===1,wn=i%2?2:3;for(j=0;j<wn;j++){var t=(j+.5)/wn,W=.62,q=new V3().lerpVectors(A0,B0,t),y1=LI(A1.y,B1.y,t),y0=q.y,H=y1-y0,dr=door&&j===1,h=dr?2.15:1.15,cy=dr?y0+.35+h/2:y0+H*.56,T1=new V3().subVectors(B0,A0).setY(0).normalize(),ry=-Math.atan2(T1.z,T1.x);q.addScaledVector(N,.2);q.y=cy;
          var bx=function(x,y,z,sx,sy,sz,c){b.add(PR.box(),c,q.x+T1.x*x+N.x*z,q.y+y,q.z+T1.z*x+N.z*z,0,ry,0,sx,sy,sz);};b.set(0);
          bx(0,0,.05,W*2+.3,h+.3,.16,"#5b3b28");if(dr){b.set(0);bx(0,0,.12,W*2,h,.12,"#a8432f");for(var z=-1;z<2;z++)bx(z*.4,0,.19,.05,h-.1,.03,"#8a3323");bx(.42,0,.24,.1,.1,.1,"#e0b04a");b.set(0,1.2,0);bx(1.05,.65,.25,.24,.34,.24,"#ffcf78");b.set(1);bx(1.05,.87,.25,.34,.1,.34,"#3a2c26");b.set(1);bx(0,-h/2-.12,.55,W*2+.9,.22,.9,"#8a94a3");}
          else{b.set(0,1,0);bx(0,0,.12,W*2,h,.06,"#ffc56e");b.set(0);bx(0,0,.17,.07,h,.06,"#5b3b28");bx(0,.05,.17,W*2,.07,.06,"#5b3b28");[-1,1].forEach(function(e){bx(e*(W+.42),0,.09,.46,h+.1,.09,"#2f7a5c");bx(e*(W+.42),.25,.15,.34,.07,.03,"#256349");bx(e*(W+.42),-.25,.15,.34,.07,.03,"#256349");});b.set(1);bx(0,-h/2-.2,.2,W*2+.5,.12,.34,"#6d4a33");b.set(0);bx(0,-h/2-.1,.2,W*2+.44,.12,.3,"#f4f8fd");}}}
      for(i=0;i<3;i++)for(j=0;j<7-i;j++){var q=P(p.s+(j+i*.5-3)*.42,p.u+hw*(p.u>0?1:-1)*.98,0);q.y=G(p.s+(j-3)*.42,p.u+hw*(p.u>0?1:-1)*.98)+.18+i*.35;b.set(.5);b.add(PR.cyl(1,1,8),["#b98a5e","#a87a50"][j%2],q.x,q.y,q.z,Math.PI/2,-th(p.s)+Math.PI/2,0,.2,.8,.2);}}
    else{   /* 정설차: 경사에 맞춰 기울임. 윗면(지붕)은 타는 면 그대로 */
      var c=F(.5,0,0),f=new V3().subVectors(F(1,0,0),F(0,0,0)),L=f.length();f.normalize();var x=new V3(Math.cos(th(p.s)),0,Math.sin(th(p.s))),y=new V3().crossVectors(x,f).normalize();if(y.y<0)y.negate();var z=f.clone().negate(),H=p.h,W=p.w;b.m.makeBasis(x,y,z).setPosition(c);
      var bx=function(X,Y,Z,sx,sy,sz,c,rx){b.add(PR.box(),c,X,Y,Z,rx||0,0,0,sx,sy,sz);},RED="#d8433a",DK="#2b2f3a";
      b.set(0);bx(0,-.05,0,W,.1,L,RED);[-1,1].forEach(function(d){bx(d*(W/2-.09),-.16,0,.18,.22,L,"#b2352d");bx(0,-.16,d*(L/2-.09),W,.22,.18,"#b2352d");});for(i=0;i<9;i++)bx(0,.012,(i-4)*L*.108,W-.9,.02,L*.05,"#b93a32");
      /* 운전실: 앞(내리막)은 큰 유리 */
      b.set(0);bx(0,-1.35,.9,W-1.5,.62,L-2.6,RED);bx(0,-.75,1.25,W-1.7,1.05,L-3.6,RED);b.set(0,.12,.85);bx(0,-.72,-L/2+1.12,W-1.0,.92,1.5,"#9fd2ee");[-1,1].forEach(function(d){bx(d*(W/2-.82),-.72,.55,.06,.72,1.5,"#9fd2ee");});b.set(0);
      [-1,1].forEach(function(d){bx(d*(W/2-.5),-.72,-L/2+.4,.12,1.0,.12,DK);bx(d*(W/2-.5),-.72,-L/2+1.9,.14,1.0,.14,DK);bx(d*(W/2-.5),-.72,L/2-.5,.12,1.05,.12,DK);});bx(0,-1.3,-L/2+1.15,W-.9,.42,1.7,RED);bx(0,-1.3,-L/2+.28,W-1.4,.2,.06,"#f4f8fd");
      /* 무한궤도: 둥근 앞뒤, 바퀴, 발판 */
      var ty=-H+.62;[-1,1].forEach(function(d){var X=d*(W/2-.45),q=[],n=46,R=.5,Z=L/2-.75,per=4*Z+2*Math.PI*R;b.set(0);for(i=0;i<n;i++){var s=i/n*per,py,pz,a;if(s<2*Z){py=R;pz=-Z+s;a=0;}else if(s<2*Z+Math.PI*R){a=(s-2*Z)/R;pz=Z+Math.sin(a)*R;py=Math.cos(a)*R;}else if(s<4*Z+Math.PI*R){pz=Z-(s-2*Z-Math.PI*R);py=-R;a=Math.PI;}else{a=(s-4*Z-Math.PI*R)/R+Math.PI;pz=-Z+Math.sin(a)*R;py=Math.cos(a)*R;}
          bx(X,ty+py,pz,.82,.1,per/n*.98,i%2?"#353a47":"#2b2f3a",a);bx(X,ty+py*1.12,pz+(Math.abs(pz)>Z?Math.sin(a)*.06:0),.9,.07,.07,"#59606f",a);}
        b.set(0,0,.3);for(i=0;i<5;i++){b.add(PR.cyl(1,1,14),"#4b5261",X,ty,-Z+i*Z/2,0,0,Math.PI/2,.4,.7,.4);b.add(PR.cyl(1,1,10),"#e0a63a",X,ty,-Z+i*Z/2,0,0,Math.PI/2,.16,.86,.16);}b.set(.8);bx(X,ty+.68,.1,.95,.08,L-1.0,"#b2352d");});
      b.set(0);bx(0,ty+.1,0,W-1.7,.7,L-1.3,"#3a404e");
      /* 앞 삽날과 뒤 눈 다지개 */
      b.set(0,0,.25);for(i=0;i<5;i++){var a=(i-2)*.34;bx(0,ty-.05+Math.sin(a)*.62,-L/2-.62+Math.cos(a)*.28-.2,W+.5,.24,.08,i===0?"#c9ced8":"#e0a63a",a*.9);}[-1,1].forEach(function(d){bx(d*.8,ty,-L/2-.15,.16,.18,.9,DK);});
      b.set(.4);bx(0,ty-.2,L/2+.28,W+.2,.42,.55,"#59606f");for(i=0;i<16;i++)bx((i-7.5)*(W/16.5),ty-.44,L/2+.55,.1,.16,.3,"#2b2f3a");
      /* 등 */
      [-1,1].forEach(function(d){b.set(0,1.1,0);bx(d*(W/2-.75),-1.28,-L/2+.27,.32,.2,.08,"#fff0b8");b.set(0,.8,0);bx(d*(W/2-.55),-.42,L/2-.02,.16,.12,.06,"#ff8a4a");});b.m.identity();}
    function skirt(k,c,h){[[0,-1,1,-1],[1,-1,1,1],[1,1,0,1],[0,1,0,-1]].forEach(function(e){b.quad(F(e[0],e[1]*k),F(e[2],e[3]*k),F(e[2],e[3]*k,-h),F(e[0],e[1]*k,-h),c);b.quad(F(e[2],e[3]*k),F(e[0],e[1]*k),F(e[0],e[1]*k,-h),F(e[2],e[3]*k,-h),c);});}
    function body(k,c,win,y0){var e=(1-k)/2,E=[[e,-k],[1-e,-k],[1-e,k],[e,k]],i;y0=y0?gy+y0:gy;for(i=0;i<4;i++){var a=E[i],d=E[(i+1)%4],A=F(a[0],a[1],-.2),B=F(d[0],d[1],-.2),a0=A.clone().setY(y0),b0=B.clone().setY(y0);b.set(0);
        b.quad(b0,a0,A,B,c);b.quad(a0,b0,B,A,c);var nW=win===1?3:win===2?2:1,q,N=new V3().subVectors(B,A).cross(new V3(0,1,0)).normalize(),mid=F(.5,0,0);if(new V3().subVectors(A,mid).dot(N)<0)N.negate();
        for(q=0;q<nW;q++){var t0=(q+.2)/nW,t1=(q+.8)/nW,g=function(t,h){var v=new V3().lerpVectors(A,B,t),low=Math.max(y0,v.y-3.1);v.y=low+(v.y-low)*h;return v.addScaledVector(N,.05);},w0=win===3?.15:.32,w1=win===3?.8:.78;b.set(0,win===3?.15:1,win===3?.15:0);var col=win===3?"#8fc4e6":"#ffb95e",a1=g(t0,w0),b1=g(t1,w0),c1=g(t1,w1),d1=g(t0,w1);b.quad(a1,b1,c1,d1,col,N);b.quad(b1,a1,d1,c1,col,N);b.set(0);if(win!==3)for(var z=0;z<4;z++){var l=t0+(t1-t0)*z/3;b.tube([g(l,w0),g(l,w1)],.05,"#5a3e2e",4);if(z<3)b.tube([g(t0,w0+(w1-w0)*z/2),g(t1,w0+(w1-w0)*z/2)],.05,"#5a3e2e",4);}}
        if(win<3)b.tube([a0,A],.13,win===1?"#6a4a36":"#5e4231",6);}}
  });
}
function water(s0,s1,u0,u1,y,hot,seg){   /* 강·온천 물 */
  var g=new T.BufferGeometry(),ps=[],uv=[],ix=[],n=Math.max(2,Math.round((s1-s0)/3)),m=seg||12,i,j,o=P((s0+s1)/2,(u0+u1)/2,y);for(i=0;i<=n;i++)for(j=0;j<=m;j++){var q=P(s0+(s1-s0)*i/n,u0+(u1-u0)*j/m,y);ps.push(q.x-o.x,0,q.z-o.z);uv.push(u0+(u1-u0)*j/m,s0+(s1-s0)*i/n);}
  for(i=0;i<n;i++)for(j=0;j<m;j++){var a=i*(m+1)+j;ix.push(a,a+1,a+m+1,a+1,a+m+2,a+m+1);}g.setAttribute("position",new T.Float32BufferAttribute(ps,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
  var mt=new T.MeshStandardMaterial({color:hot?"#3fb6b4":"#1f6f9e",roughness:.06,metalness:.05,transparent:true,opacity:hot?.82:.94,envMapIntensity:1.5});mt.onBeforeCompile=function(s){s.uniforms.t=dyn.t;s.vertexShader="varying vec2 q;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nq=uv;");s.fragmentShader="varying vec2 q;uniform float t;\n"+PR.NZ+s.fragmentShader.replace("#include <normal_fragment_maps>",hot?"{vec2 a=q*1.1+vec2(t*.25,t*.18),b=q*2.3-vec2(t*.3,-t*.2);normal=normalize(normal+vec3(n2(a)-n2(a+.2),0.,n2(b)-n2(b+.2))*.9);}":"{vec2 a=vec2(q.x*.5-t*2.2,q.y*1.5),b=vec2(q.x*1.2-t*3.4,q.y*2.6);normal=normalize(normal+vec3(n2(a)-n2(a+.3),0.,n2(b)-n2(b+.3))*mix(1.,.12,smoothstep(8.,60.,length(vViewPosition))));}").replace("#include <color_fragment>",hot?"diffuseColor.rgb*=.8+.4*n2(q*.6+t*.1);":"{float f=smoothstep(.72,.86,n2(vec2(q.x*.45-t*2.2,q.y*1.7))*.7+n2(vec2(q.x*1.6-t*3.,q.y*4.))*.3);float dv=length(vViewPosition),fa=1.-smoothstep(12.,60.,dv);diffuseColor.rgb=mix(diffuseColor.rgb*(.82+.4*n2(vec2(q.x*.12-t*.8,q.y*.35))),vec3(.82,.93,1.),f*(.08+.55*fa));}");};
  var me=new T.Mesh(g,mt);me.position.copy(o);me.receiveShadow=true;me.layers.set(1);me.renderOrder=2;me.userData.s=(s0+s1)/2;root.add(me);dyn.st.push(me);return me;
}
function label(t,w,h,bg,fg,font){return FX.cv(w,h,function(x){x.fillStyle=bg;x.fillRect(0,0,w,h);x.strokeStyle=fg;x.lineWidth=h*.05;x.strokeRect(h*.06,h*.06,w-h*.12,h-h*.12);x.fillStyle=fg;x.textAlign="center";x.textBaseline="middle";var z=h*.5;do{x.font="800 "+z+"px "+(font||"system-ui,'Malgun Gothic','Noto Sans CJK KR',sans-serif");z*=.94;}while(x.measureText(t).width>w*.86);x.fillText(t,w/2,h/2+h*.02);});}
var DICT=function(t){return window.G3I18N&&window.G3I18N.t?window.G3I18N.t(t):t;};
function signs(){
  M.sign.forEach(function(g){if(PR.has("sign"))inst("sign",[at(g.s,g.u,G(g.s,g.u)-.1,0,1)],g.s);else group(g.s,function(b){put(b,g.s,g.u,G(g.s,g.u));b.set(1);[-1,1].forEach(function(d){b.add(PR.cyl(1,1,7),"#6a4a36",d*1.3,1.3,0,0,0,0,.09,3,.09);});b.set(.6);b.add(PR.box(),"#6a4a36",0,2.3,-.02,0,0,0,3.9,1.1,.12);b.m.identity();});
    var m=new T.Mesh(new T.PlaneGeometry(3.7,.92),new T.MeshStandardMaterial({map:label((g.r<0?"◀ ":"")+DICT(g.n)+(g.r>0?" ▶":""),1024,256,"#fff6e2","#3b2a20"),roughness:.7,emissive:"#fff",emissiveIntensity:M.th==="town"?.35:.05}));m.material.emissiveMap=m.material.map;var p=P(g.s,g.u,G(g.s,g.u)+2.3);m.position.copy(p);m.rotation.y=-th(g.s);m.translateZ(PR.has("sign")?.34:.06);m.userData.s=g.s;root.add(m);dyn.st.push(m);});
}
function arch(s,t,c){   /* 출발·도착 문 */
  var w=Math.min(13,MP.at(M,M.W,s)+1.5),y=G(s,0);if(PR.has("arch"))inst("arch",[at(s,0,Math.min(G(s,-w),G(s,w),y)-.3,0,w/13,1.02,1)],s);else group(s,function(b){var pts=[],i;for(i=0;i<=22;i++){var a=i/22*Math.PI,x=-Math.cos(a)*w,h=Math.pow(Math.sin(a),.42)*7.2;pts.push(P(s,x,Math.max(G(s,x)-.4,y+h-.6)));}b.set(.35,0,.5);b.tube(pts,.72,function(i){return i%4<2?c:"#ffffff";},12);});
  var ge=new T.PlaneGeometry(9,1.9),mt=new T.MeshStandardMaterial({map:label(DICT(t),1024,216,c,"#ffffff"),roughness:.7});
  [0,1].forEach(function(e){var m=new T.Mesh(ge,mt);m.position.copy(P(s-.9+e*.05,0,y+5.0));m.rotation.y=-th(s)+e*Math.PI;m.userData.s=s;m.castShadow=!e;root.add(m);dyn.st.push(m);});   /* 앞뒤 두 장: 뒤에서도 글자가 바로 보임 */
}
/* 길 가장자리 표시: 맵마다 다름 */
function border(){
  var a=[],s,b=new PR.B(),k=M.id,gap=k==="town"?16:11;
  for(s=6;s<M.len+20;s+=gap)[-1,1].forEach(function(d){var w=MP.at(M,M.W,s)+1.6,u=d*w,bad=false;M.gap.forEach(function(g){if(s>g.s-4&&s<g.e+4&&g.u0==null)bad=true;});M.zone.forEach(function(z){if((z.t==="tube"||z.t==="pipe")&&s>z.s-14&&s<z.e+14)bad=true;});M.chan.forEach(function(c){if(s>c.s-2&&s<c.e+2&&Math.abs(MP.key(c.pu,s)-u)<c.w+3)bad=true;});M.zone.forEach(function(z){if(z.t==="pool"&&s>z.s-3&&s<z.e+3)bad=true;});if(!bad)a.push([s,u,d]);});
  b.set(0);
  if(k==="pine"){b.add(PR.cyl(1,1,7),"#e8663f",0,.8,0,0,0,0,.055,1.7,.055);b.set(0,.0);b.add(PR.box(),"#fff",0,1.45,0,0,0,0,.125,.16,.125);}
  else if(k==="glacier"){b.add(PR.cyl(1,1,6),"#3b4a5c",0,.7,0,0,0,0,.035,1.6,.035);b.tri(new V3(0,1.5,0),new V3(0,.95,0),new V3(.62,1.22,.1),"#ff7a3c");b.tri(new V3(0,1.5,0),new V3(.62,1.22,.1),new V3(0,.95,0),"#ff7a3c");}
  else if(k==="town"){b.add(PR.cyl(1,1.2,7),"#5a3e2e",0,1.3,0,0,0,0,.07,2.8,.07);b.add(PR.box(),"#5a3e2e",.3,2.6,0,0,0,0,.8,.08,.08);b.set(1);b.add(PR.sph(8),"#f4f8ff",0,0,0,0,0,0,.4,.16,.4);}
  else if(k==="storm"){b.set(.8);b.add(PR.box(),"#5e4d41",0,.7,0,.06,.3,.1,.14,1.7,.14);b.set(0);b.add(PR.box(),"#f0a92e",0,1.15,0,.06,.3,.1,.155,.22,.155);}
  else{b.add(PR.cyl(1,1,7),"#7d9a4e",0,.6,0,0,0,0,.075,1.4,.075);b.set(0,1.2);b.add(PR.cyl(1,1,8),"#ffb35a",0,1.36,0,0,0,0,.14,.26,.14);b.set(1);b.add(PR.cyl(.3,1,8),"#4a3a34",0,1.58,0,0,0,0,.22,.16,.22);}
  var im=new T.InstancedMesh(b.done(),PR.MAT,a.length),m=new M4();BORD={im:im,a:a,gap:gap,f:[],line:null,vi:[]};a.forEach(function(q,i){var p=P(q[0],q[1]);m.compose(p,new T.Quaternion().setFromEuler(new T.Euler(0,-th(q[0])+(q[2]>0?Math.PI:0),0)),new V3(1,1,1));im.setMatrixAt(i,m);if(k==="town"){var v=new V3(.62,2.55,0).applyMatrix4(m);dyn.lan.push([v.x,v.y,v.z,.85]);}else if(k==="onsen"&&i%2)dyn.glow.push([p.x,p.y+1.35,p.z,1.5]);});im.castShadow=true;im.frustumCulled=false;root.add(im);
  if(k==="storm"||k==="pine"){   /* 밧줄로 이음 */
    var lp=[],vi=BORD.vi;[-1,1].forEach(function(d){var pr=null;a.forEach(function(q,qi){if(q[2]!==d)return;var p=P(q[0],q[1]);p.y+=1.2;if(pr&&q[0]-pr[1]<gap*1.5){var mid=new V3().lerpVectors(pr[0],p,.5);mid.y-=.22;(vi[pr[2]]=vi[pr[2]]||[]).push(lp.length,-(lp.length+1)-1,-(lp.length+2)-1);(vi[qi]=vi[qi]||[]).push(lp.length+3,-(lp.length+1)-1,-(lp.length+2)-1);lp.push(pr[0],mid,mid,p);}pr=[p,q[0],qi];});});var g=new T.BufferGeometry().setFromPoints(lp),l=new T.LineSegments(g,new T.LineBasicMaterial({color:k==="pine"?"#e8864f":"#c0a070"}));l.frustumCulled=false;l.layers.set(1);root.add(l);BORD.line=l;BORD.p0=Float32Array.from(g.attributes.position.array);}
}
/* 울타리 넘어뜨리기: 보더가 가장자리를 넘으면(R.fx) 가까운 기둥이 바깥으로 쓰러짐. 새 판에서 다시 섬 */
var BORD=null;
function bordHit(d,s){if(!BORD)return;BORD.a.forEach(function(q,i){if(q[2]===d&&Math.abs(q[0]-s)<=BORD.gap*.75&&!BORD.f[i])BORD.f[i]={t:0,on:1};});}
function bordStep(dt){if(!BORD)return;var ch=false,m=new M4(),B=BORD;B.f.forEach(function(f,i){if(!f||!f.on)return;f.t=Math.min(1,f.t+dt*3.2);if(f.t>=1)f.on=0;ch=true;
    var q=B.a[i],p=P(q[0],q[1]),fw=P(q[0]+1,q[1]).sub(p).normalize(),e=1-Math.pow(1-f.t,2),ang=e*1.42*q[2],Q=new T.Quaternion().setFromAxisAngle(fw,ang).multiply(new T.Quaternion().setFromEuler(new T.Euler(0,-th(q[0])+(q[2]>0?Math.PI:0),0)));
    m.compose(p,Q,new V3(1,1,1));B.im.setMatrixAt(i,m);
    if(B.line&&B.vi[i]){var top=new V3(0,1.2,0).applyQuaternion(new T.Quaternion().setFromAxisAngle(fw,ang)).add(p),ar=B.line.geometry.attributes.position;B.vi[i].forEach(function(k){if(k>=0)ar.setXYZ(k,top.x,top.y,top.z);});B.vi[i].forEach(function(k){if(k<0){k=-k-1;var s0=k%4===1?k-1:k-2,s1=s0+3;ar.setXYZ(k,(ar.getX(s0)+ar.getX(s1))/2,(ar.getY(s0)+ar.getY(s1))/2-.12,(ar.getZ(s0)+ar.getZ(s1))/2);}});ar.needsUpdate=true;}});
  if(ch)B.im.instanceMatrix.needsUpdate=true;}
function bordReset(){if(!BORD||!BORD.f.length)return;var m=new M4(),B=BORD;B.f.forEach(function(f,i){if(!f)return;var q=B.a[i];m.compose(P(q[0],q[1]),new T.Quaternion().setFromEuler(new T.Euler(0,-th(q[0])+(q[2]>0?Math.PI:0),0)),new V3(1,1,1));B.im.setMatrixAt(i,m);});B.f=[];B.im.instanceMatrix.needsUpdate=true;if(B.line){B.line.geometry.attributes.position.array.set(B.p0);B.line.geometry.attributes.position.needsUpdate=true;}}
function town(){   /* 길 위를 가로지르는 등불 줄 */
  for(var s=60;s<M.len;s+=64){var w=MP.at(M,M.W,s)+1.6,bad=false;M.dyn.forEach(function(d){if((d.t==="drum")&&Math.abs(d.s-s)<34)bad=true;});M.kick.forEach(function(k){if(s>k.s-2&&s<k.e+26)bad=true;});M.plat.forEach(function(k){if(Math.abs(k.s-s)<16)bad=true;});if(bad)continue;
    (function(s,w){group(s,function(b){var pts=[],i;b.set(1);[-1,1].forEach(function(d){put(b,s,d*w,G(s,d*w));b.add(PR.cyl(1,1.2,8),"#5a3e2e",0,3.7,0,0,0,0,.12,7.8,.12);b.m.identity();});for(i=0;i<=16;i++){var u=-w+2*w*i/16,t=i/16;pts.push(P(s,u,G(s,-w)*(1-t)+G(s,w)*t+7.3-Math.sin(t*Math.PI)*1.5));}b.set(0);b.tube(pts,.03,"#3a2c26",4);for(i=1;i<16;i++)dyn.lan.push([pts[i].x,pts[i].y,pts[i].z,.95]);});})(s,w);}
}
function crowd(){   /* 도착점 응원단 */
  var b=new PR.B();b.set(0);b.add(PR.sph(10),"#ffffff",0,.5,0,0,0,0,.32,.5,.26);b.add(PR.sph(12),"#ffe9d6",0,1.18,0,0,0,0,.27);b.set(.4);b.add(PR.sph(10),"#ffffff",0,1.33,-.02,-.2,0,0,.285,.2,.285);b.set(0);[-.1,.1].forEach(function(x){b.add(PR.sph(6),"#22252e",x,1.2,.245,0,0,0,.03);});[-.17,.17].forEach(function(x){b.add(PR.sph(6),"#ffe9d6",x,1.45,0,0,0,0,.09,.12,.05);});
  var n=GP.soft?24:72,im=new T.InstancedMesh(b.done(),PR.MAT,n),R=MP.rng(9),i,col=["#e2483d","#3fb8a0","#f2b43c","#4a86d8","#d94a7b","#8b5fd0","#ffffff"];dyn.cr={m:im,a:[]};for(i=0;i<n;i++){var s=M.len-6+R()*34,d=i%2?1:-1,u=d*(MP.at(M,M.W,s)+3+R()*5);dyn.cr.a.push({p:P(s,u),r:-th(s)-d*Math.PI/2+(R()-.5)*.7,f:R()*6,k:.85+R()*.35});im.setColorAt(i,C(col[Math.floor(R()*7)]));}im.castShadow=true;im.frustumCulled=false;root.add(im);
}
function structures(){
  M.kick.forEach(kicker);M.rail.forEach(railMesh);M.plat.forEach(plats);signs();M.gap.forEach(function(g){if(!g.br||!PR.has("bridge"))return;var N=Math.round((g.e-g.s)/4),ms=[],i;for(i=0;i<N;i++){var s0=g.s+(g.e-g.s)*i/N,s1=g.s+(g.e-g.s)*(i+1)/N;ms.push(seg(P(s0,0,G(s0,0)-.27),P(s1,0,G(s1,0)-.27),g.br/3.25,1,4));}inst("bridge",ms,g.s);});arch(8,"출발",L.pc);arch(M.len,"도착",L.pc);border();crowd();if(M.id==="town")town();
  M.deco.forEach(function(d){var r=PR.part(d.k);r.parts.forEach(function(p){var o=new T.Mesh(p.ge,p.mt),k=PR.has(d.k)?1:1;o.position.copy(P(d.s,d.u,d.y-.1));o.rotation.y=-th(d.s);if(d.k==="whale")o.scale.set(1.25,1.12,2.1);o.castShadow=o.receiveShadow=true;o.userData.s=d.s;root.add(o);dyn.st.push(o);});});
  M.gap.forEach(function(g){if(g.k==="river")water(g.s,g.e,-116,116,g.wy,0,40);
    if(g.k==="gorge")group(g.s+24,function(b){for(var s=g.s-.6,i=0;s<g.e+.6;s+=.62,i++){var y=G(Math.max(g.s+.01,Math.min(g.e-.01,s)),0);put(b,s,0,y-.07);b.set(.35);b.add(PR.box(),["#8a6a4e","#7a5c44","#97755a"][i%3],MP.hs(i,3,1)*.2-.1,0,0,0,(MP.hs(i,1,1)-.5)*.06,0,6.5,.12,.5);}b.m.identity();[-3,3].forEach(function(u){var q=[];for(var s=g.s;s<=g.e;s+=3)q.push(P(s,u,G(Math.max(g.s+.01,Math.min(g.e-.01,s)),0)-.18));b.set(0);b.tube(q,.07,"#c9a26a",5);});});});
  M.zone.forEach(function(z){if(z.t==="pool"){water(z.s-1,z.e+1,z.u0-2.6,z.u1+2.6,MP.pooly(M,z),1,14);group((z.s+z.e)/2,function(b){b.set(1);var i,R=MP.rng(Math.round(z.s));for(i=0;i<34;i++){var sd=i%2?1:-1,s=z.s+(z.e-z.s)*R(),u=sd>0?z.u1+2.6+R()*.8:z.u0-2.6-R()*.8,p=P(s,u,Math.max(G(s,u),MP.pooly(M,z)));PR.rock(b,2,i+200,.16,i%3?"#6a5557":"#7d6a68",p.x,p.y+.02,p.z,.7+R()*.7,.5+R()*.5,.7+R()*.6,R()*6);}});}
    if(z.t==="tube")tube(z);});
  if(M.id==="pine")lift();
}
function tube(z){   /* 얼음 동굴 천장: 군데군데 하늘이 보이는 틈 */
  var R=[],A=[],i,s;for(s=z.s-2;s<=z.e+2;s+=3.2)R.push(s);for(i=0;i<=22;i++)A.push(i/22*Math.PI);var w=z.r*1.27,seg=[],st=0;
  for(i=0;i<R.length;i++){if(i%14===11){seg.push(R.slice(st,i+1));st=i+1;}}seg.push(R.slice(st));
  seg.forEach(function(Rs){if(Rs.length<2)return;var o=P(Rs[0],0),ps=[],nn=[],uv=[],am=[],at=[],ix=[],n=A.length,i,j;Rs.forEach(function(s,i){A.forEach(function(a,j){var k=1+MP.noise(s/6,a*3,4)*.09,u=-Math.cos(a)*w*k,base=G(s,Math.sign(u||1)*w*.985)-.6,y=G(s,0)+z.r*.72+Math.pow(Math.sin(a),.8)*6.4*k;y=Math.max(y,j===0||j===n-1?base:y);if(j===0||j===n-1)y=base;var p=P(s,u,y);ps.push(p.x-o.x,p.y-o.y,p.z-o.z);uv.push(a*w,s);am.push(0,1,0,0);at.push(th(s));});});
    for(i=0;i<Rs.length-1;i++)for(j=0;j<n-1;j++){var a=i*n+j;ix.push(a,a+1,a+n,a+1,a+n+1,a+n);}var g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(ps,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setAttribute("aM",new T.Float32BufferAttribute(am,4));g.setAttribute("aT",new T.Float32BufferAttribute(at,1));g.setIndex(ix);g.computeVertexNormals();var m=new T.Mesh(g,terrMat(T.DoubleSide));m.position.copy(o);m.userData.s=Rs[Rs.length>>1];root.add(m);dyn.st.push(m);});
}
function lift(){   /* 리프트 줄과 의자(천천히 올라감) */
  var t=M.ob.filter(function(o){return o.k==="lifttower";}).sort(function(a,b){return a.s-b.s;});if(t.length<2)return;[-2.6,2.6].forEach(function(d){var pts=t.map(function(o){return P(o.s,o.u+d,o.y+13.2);}),c=new T.CatmullRomCurve3(pts),q=c.getPoints(60),b=new PR.B(),o=q[30].clone();b.set(0);b.tube(q.map(function(v){return v.clone().sub(o);}),.05,"#39414f",5);var m=mesh(b);m.position.copy(o);m.userData.s=1060;root.add(m);dyn.st.push(m);dyn.ch.push({c:c,d:d});});
  var r=PR.part("chair");dyn.chm=r.parts.map(function(p){var im=new T.InstancedMesh(p.ge,p.mt,16);im.castShadow=true;im.frustumCulled=false;root.add(im);return im;});
}
/* 움직이는 장치 */
function dynInit(){
  dyn={t:dyn&&dyn.t||{value:0},st:[],lan:[],glow:[],ch:[],chm:null,cr:null,it:[],fl:null,av:null,sh:[]};
}
function dynBuild(){
  var i,m=new M4();
  /* 등: 한 묶음 + 둘레 은은한 빛 */
  if(dyn.lan.length){var r=PR.part("lantern");r.parts.forEach(function(p){if(p.mt.emissive&&p.mt!==PR.MAT)p.mt.emissiveIntensity=1.5;var im=new T.InstancedMesh(p.ge,p.mt,dyn.lan.length);dyn.lan.forEach(function(q,i){im.setMatrixAt(i,m.makeScale(q[3],q[3],q[3]).setPosition(q[0],q[1],q[2]));});im.frustumCulled=false;root.add(im);});dyn.lan.forEach(function(q){dyn.glow.push([q[0],q[1]-.6*q[3],q[2],3.0]);});}
  M.ob.forEach(function(o){if(o.k==="stonelamp"&&Math.abs(o.u)<40){seat(o);var p=P(o.s,o.u,o.y+o.dy+1.55*o.sc);dyn.glow.push([p.x,p.y,p.z,2.6]);}});
  if(dyn.glow.length){var g=new T.BufferGeometry(),a=new Float32Array(dyn.glow.length*3),z=new Float32Array(dyn.glow.length);dyn.glow.forEach(function(q,i){a[i*3]=q[0];a[i*3+1]=q[1];a[i*3+2]=q[2];z[i]=q[3];});g.setAttribute("position",new T.BufferAttribute(a,3));g.setAttribute("z",new T.BufferAttribute(z,1));
    dyn.gm=new T.ShaderMaterial({uniforms:{map:{value:FX.rad},H:{value:800}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:"attribute float z;uniform float H;varying float a;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(z*H/max(1.,-p.z),400.);a=smoothstep(260.,60.,-p.z)*smoothstep(1.5,6.,-p.z);}",fragmentShader:"uniform sampler2D map;varying float a;void main(){float m=texture2D(map,gl_PointCoord).a;gl_FragColor=vec4(vec3(1.,.55,.22)*m*m*a*.42,1.);\n#include <colorspace_fragment>\n}"});var pt=new T.Points(g,dyn.gm);pt.frustumCulled=false;pt.layers.set(1);pt.renderOrder=5;root.add(pt);
    /* 눈밭에 번지는 빛 */
    var lp=[];M.th==="town"&&dyn.lan.forEach(function(q,i){if(q[3]===.85)lp.push(q);});M.ob.forEach(function(o){if(/stonelamp|stall|hanok/.test(o.k)&&Math.abs(o.u)<36){seat(o);var p=P(o.s,o.u,o.y+(o.fd?0:o.dy));lp.push([p.x,p.y,p.z,/hanok/.test(o.k)?2.6:1.2]);}});
    /* 평평한 판은 비탈에 파묻혀 각지게 잘리므로, 땅 높이를 따라 굽은 그물로 깖 */
    if(lp.length){var dn=8,dv=(dn+1)*(dn+1),lps=new Float32Array(lp.length*dv*3),luv=new Float32Array(lp.length*dv*2),lix=[],lg=new T.BufferGeometry();
      lp.forEach(function(q,i){var k=nearS(q[0],q[2]),e=q[3]===.85?8:7*q[3],a,b,o=i*dv;for(a=0;a<=dn;a++)for(b=0;b<=dn;b++){var v=o+a*(dn+1)+b,ds=(a/dn-.5)*e,du=(b/dn-.5)*e,pp=P(k.s+ds,k.u+du,G(k.s+ds,k.u+du)+.10);lps[v*3]=pp.x;lps[v*3+1]=pp.y;lps[v*3+2]=pp.z;luv[v*2]=b/dn;luv[v*2+1]=a/dn;if(a<dn&&b<dn)lix.push(v,v+1,v+dn+1,v+1,v+dn+2,v+dn+1);}});
      lg.setAttribute("position",new T.BufferAttribute(lps,3));lg.setAttribute("uv",new T.BufferAttribute(luv,2));lg.setIndex(lix);
      var im=new T.Mesh(lg,new T.MeshBasicMaterial({map:FX.rad,color:C("#ff9a4a").multiplyScalar(.36),transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-12}));im.frustumCulled=false;im.layers.set(1);im.renderOrder=3;root.add(im);}}
  /* 눈꽃 */
  var b=new PR.B();b.set(0,.75,.25);for(i=0;i<3;i++){b.add(PR.box(),"#ffc93c",0,0,0,0,0,i*Math.PI/3,.16,1.0,.13);}for(i=0;i<6;i++){var w=i*Math.PI/3;b.add(PR.box(),"#ff9f2e",Math.sin(w)*.31,Math.cos(w)*.31,0,0,0,-w+.8,.09,.3,.11);b.add(PR.box(),"#ff9f2e",Math.sin(w)*.31,Math.cos(w)*.31,0,0,0,-w-.8,.09,.3,.11);}b.add(PR.flat(PR.cyl(1,1,6)),"#fff0b8",0,0,0,1.57,0,0,.2,.18,.2);
  dyn.fl=new T.InstancedMesh(b.done(),PR.MAT,Math.max(1,M.flake.length));dyn.fl.frustumCulled=false;root.add(dyn.fl);dyn.fp=M.flake.map(function(f){return P(f.s,f.u,f.y);});m.makeScale(0,0,0);for(i=0;i<M.flake.length;i++)dyn.fl.setMatrixAt(i,m);
  /* 깃발 문 */
  if(PR.has("gate")&&PR.has("gate-b")){[0,1].forEach(function(c){var ms=[];M.gate.forEach(function(g,i){if(i%2===c)[-1,1].forEach(function(d){var u=g.u+d*g.w;ms.push(at(g.s,u,G(g.s,u)-.05,d>0?0:Math.PI,1));});});if(ms.length){PR.part(c?"gate-b":"gate").parts.forEach(function(p){var im=new T.InstancedMesh(p.ge,p.mt,ms.length);ms.forEach(function(m,i){im.setMatrixAt(i,m);});im.castShadow=true;im.frustumCulled=false;root.add(im);});}});}
  else M.gate.forEach(function(g,i){group(g.s,function(b){[-1,1].forEach(function(d){var u=g.u+d*g.w;put(b,g.s,u,G(g.s,u));b.set(0);b.add(PR.cyl(1,1,7),"#eef2f8",0,1.1,0,0,0,0,.05,2.4,.05);b.add(PR.box(),i%2?"#2f74c8":"#e5484d",d*.45,1.6,0,0,0,0,.9,.95,.04);b.m.identity();});});});
  M.hoop.forEach(function(h){if(PR.has("hoop")){inst("hoop",[at(h.s,h.u,h.y,0,h.r/3.42)],h.s);return;}group(h.s,function(b){put(b,h.s,h.u,h.y);b.set(0,.9);b.add(new T.TorusGeometry(h.r,.16,10,40),"#ff9a3c",0,0,0);b.set(0,1.3);for(var i=0;i<10;i++){var a=i/10*6.283;b.add(PR.sph(8),"#ffcf6a",Math.cos(a)*h.r,Math.sin(a)*h.r,0,0,0,0,.27);}b.m.identity();});var p=P(h.s,h.u,h.y);});
  M.smash.forEach(function(g,i){var o;if(PR.has("icewall")){o=solo("icewall");o.position.copy(P(g.s,g.u,g.y-.1));o.rotation.y=-th(g.s);o.scale.set(g.w/15,1.1,1);root.add(o);dyn.it.push({t:"smash",i:i,o:o,d:g});return;}o=group(g.s,function(b){put(b,g.s,g.u,g.y);b.set(.3,.1,.12);var R=MP.rng(31);for(var x=0;x<9;x++)for(var y=0;y<5;y++)b.add(PR.flat(PR.ico(1)),["#8fd0f0","#a9dcf5","#74bfe6"][(x+y)%3],(x-4)*g.w/9,.5+y*1.25,(R()-.5)*.5,R()*3,R()*3,0,1.15,1.05,.7);b.m.identity();});dyn.it.push({t:"smash",i:i,o:o,d:g});});
  M.dyn.forEach(function(d,i){var o,p=P(d.s,d.u,d.y);
    if(d.t==="drum"&&PR.has("drum")){o=new T.Group();var dm=solo("drum");dm.scale.set(d.r/3.2,1.06/1.1,d.r/3.2);o.add(dm);o.position.copy(p);o.rotation.y=-th(d.s);root.add(o);dyn.it.push({t:"drum",i:i,o:o,d:d,k:0});}
    else if(d.t==="drum"){b=new PR.B();b.set(0);b.add(PR.cyl(1,1.05,28),"#7a3a2c",0,.45,0,0,0,0,d.r,1.1,d.r);b.add(new T.TorusGeometry(d.r,.13,8,36),"#d9483b",0,1,0,1.57,0,0);b.set(0,.12);b.add(PR.cyl(1,1,28),"#f3e3c0",0,1.0,0,0,0,0,d.r*.97,.1,d.r*.97);b.set(0,.3);b.add(PR.cyl(1,1,24),"#d9483b",0,1.06,0,0,0,0,d.r*.42,.03,d.r*.42);b.add(PR.cyl(1,1,24),"#2f62a8",0,1.075,0,0,0,0,d.r*.22,.03,d.r*.22);b.set(0);for(var j=0;j<16;j++){var a=j/16*6.283;b.add(PR.sph(6),"#e0a63a",Math.cos(a)*d.r*1.02,.75,Math.sin(a)*d.r*1.02,0,0,0,.09);}o=mesh(b);o.position.copy(p);o.rotation.y=-th(d.s);root.add(o);dyn.it.push({t:"drum",i:i,o:o,d:d,k:0});}
    else if(d.t==="ball"&&PR.has("snowball")){o=new T.Group();var sb0=solo("snowball");sb0.scale.setScalar(d.r);o.add(sb0);root.add(o);dyn.it.push({t:"ball",i:i,o:o,d:d,ps:null});}
    else if(d.t==="ball"){var g=new T.IcosahedronGeometry(1,4),ps=g.attributes.position,v=new V3();for(var j2=0;j2<ps.count;j2++){v.fromBufferAttribute(ps,j2);v.multiplyScalar(1+.09*MP.noise(v.x*3+9,v.y*3+v.z*2,8)+.04*MP.noise(v.x*8,v.y*8+v.z*6,3));ps.setXYZ(j2,v.x,v.y,v.z);}g.computeVertexNormals();o=new T.Mesh(g,new T.MeshStandardMaterial({color:"#eef3ff",roughness:.95,normalMap:img("snow-n"),normalScale:new T.Vector2(1.6,1.6)}));o.scale.setScalar(d.r);o.castShadow=o.receiveShadow=true;root.add(o);dyn.it.push({t:"ball",i:i,o:o,d:d,ps:null});}
    else if(d.t==="icicle"){var r=PR.part("icicle"),h=G(d.s,0)+15.4-d.y;o=new T.Group();r.parts.forEach(function(q){var c=new T.Mesh(q.ge,q.mt);c.castShadow=true;o.add(c);});o.position.copy(p);root.add(o);var rg=ring(1.4,"#ff6a4a");rg.position.copy(p);lay(rg,d.s,d.u);root.add(rg);dyn.it.push({t:"icicle",i:i,o:o,d:d,y:p.y,h:h,rg:rg});}
    else if(d.t==="geyser"){o=new T.Group();var cg=new T.CylinderGeometry(.55,1,1,20,8,true);cg.translate(0,.5,0);var cm=new T.ShaderMaterial({uniforms:{t:dyn.t,k:{value:0},c:{value:C("#dff6fa")},c2:{value:C("#8fd4de")}},transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:"varying vec2 q;varying vec3 n,e;void main(){q=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}",fragmentShader:"varying vec2 q;varying vec3 n,e;uniform float t,k;uniform vec3 c,c2;\n"+PR.NZ+"void main(){float f=n2(vec2(q.x*18.,q.y*5.-t*7.))*.6+n2(vec2(q.x*40.,q.y*12.-t*12.))*.4;float r=abs(dot(normalize(n),normalize(e)));float a=k*(.35+.6*f)*smoothstep(1.,.55,q.y)*smoothstep(0.,.35,r);gl_FragColor=vec4(mix(c2,c,f),a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}"}),cl=new T.Mesh(cg,cm);cl.layers.set(1);cl.renderOrder=4;o.add(cl);o.position.copy(p);root.add(o);b=new PR.B();if(PR.has("geyser-rim")){var gr=solo("geyser-rim");gr.scale.set(d.r/2.45,1,d.r/2.45);lay(gr,d.s,d.u);gr.position.copy(p);gr.position.y-=.12;gr.userData.s=d.s;root.add(gr);dyn.st.push(gr);}else{b.set(.6);for(j=0;j<14;j++){a=j/14*6.283;PR.rock(b,1,j+90,.35,j%2?"#7a5a55":"#8c6a60",Math.cos(a)*d.r,.05,Math.sin(a)*d.r,.5,.34,.5,a);}}b.set(0,.25,.1);b.add(PR.cyl(1,1,24),"#58c4c6",0,.0,0,0,0,0,d.r*.94,.12,d.r*.94);var s=mesh(b);lay(s,d.s,d.u);s.position.copy(p);root.add(s);dyn.it.push({t:"geyser",i:i,o:cl,d:d,p:p,cm:cm});}
  });
  M.zone.forEach(function(z){if(z.t!=="aval")return;var g=new T.IcosahedronGeometry(1,2),n=GP.soft?70:190,im=new T.InstancedMesh(g,new T.MeshStandardMaterial({color:L.snow,roughness:1}),n),R=MP.rng(4),a=[];for(i=0;i<n;i++)a.push({u:(R()*2-1)*40,s:-R()*R()*16,y:R(),r:.9+R()*2.6,f:R()*6,v:1+R()*2});im.frustumCulled=false;im.visible=false;im.castShadow=true;root.add(im);dyn.av={m:im,a:a,z:z};});
  /* 깨진 얼음 조각 */
  dyn.shm=new T.InstancedMesh(PR.flat(PR.ico(0)),new T.MeshStandardMaterial({color:"#a9dcf5",roughness:.15,emissive:"#2f7fa8",emissiveIntensity:.15}),60);dyn.shm.frustumCulled=false;dyn.shm.visible=false;root.add(dyn.shm);
}
function ring(r,c){var m=new T.Mesh(new T.RingGeometry(r*.72,r,28).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:c,transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-10}));m.layers.set(1);m.renderOrder=3;return m;}
function nrm(s,u){var e=.5,gs=(G(s+e,u)-G(s-e,u))/(2*e),gu=(G(s,u+e)-G(s,u-e))/(2*e),t=th(s);return new V3(-gs*Math.sin(t)-gu*Math.cos(t),1,gs*Math.cos(t)-gu*Math.sin(t)).normalize();}
function lay(o,s,u){o.quaternion.setFromUnitVectors(new V3(0,1,0),nrm(s,u));}
function nearS(x,z){var b=0,bd=1e18,i,d;for(i=0;i<M.L;i+=20){d=(M.X[i]-x)*(M.X[i]-x)+(M.Z[i]-z)*(M.Z[i]-z);if(d<bd){bd=d;b=i;}}var s=b,k;for(k=0;k<8;k++){var t=th(s),dx=x-MP.at(M,M.X,s),dz=z-MP.at(M,M.Z,s),f=dx*Math.sin(t)-dz*Math.cos(t);s=Math.max(0,Math.min(M.L-1,s+f*.8));}t=th(s);return {s:s,u:(x-MP.at(M,M.X,s))*Math.cos(t)+(z-MP.at(M,M.Z,s))*Math.sin(t)};}

/* ── 맵 열기 ── */
var skyO=null,mtn=null,opening=0,bi=0;
function wipe(){if(root){scene.remove(root);root.traverse(function(o){if(o.isInstancedMesh)o.dispose();var g=o.geometry;if(g&&!shared(g))g.dispose();var m=o.material;if(m&&m!==PR.MAT&&!m.userData.keep&&m!==TM[T.FrontSide]&&m!==TM[T.DoubleSide]&&!isPart(m)){if(m.map&&m.map.isCanvasTexture&&m.map!==FX.rad)m.map.dispose();m.dispose();}});}
  if(skyO){scene.remove(skyO.dome);skyO.dome.geometry.dispose();skyO.dome.material.dispose();skyO.rt.dispose();skyO.env.dispose();}if(mtn){scene.remove(mtn);if(mtn.geometry){mtn.geometry.dispose();mtn.material.dispose();}}PR.clearImp();CH=[];clearRiders();FX.reset();}
var PG=new Set(),PMt=new Set();function shared(g){return PG.has(g);}function isPart(m){return PMt.has(m);}
function note(k){var r=PR.part(k);if(r)r.parts.forEach(function(p){PG.add(p.ge);PMt.add(p.mt);});}
function kinds(m){var s={};m.ob.forEach(function(o){s[o.k]=1;});m.deco.forEach(function(o){s[o.k]=1;});if(m.th==="town")s.lantern=1;if(m.th==="glacier")s.icicle=1;if(m.th==="pine")s.chair=1;xkinds(m).forEach(function(k){if(LSTN.glb.indexOf(k)>=0)s[k]=1;});return Object.keys(s);}
var want=null,GB={};
function open(id,prog){   /* 맵을 열고 앞쪽 조각을 만든 뒤 풀림 */
  want=id;return boot.then(function(){if(M&&M.id===id&&ready)return;ready=false;var m=MP.build(id),ks=kinds(m).filter(function(k){return LSTN.glb.indexOf(k)>=0;});var d=0;
    return Promise.all(ks.map(function(k){return GB[k]||(GB[k]=gl.loadAsync(AS+"3d/"+k+".glb"+AV).then(function(g){PR.fromGLB(k,g);},function(){}));}).map(function(p){return p.then(function(){d++;prog&&prog(d/(ks.length+6));});})).then(function(){
      if(want!==id)return;wipe();M=m;L=LOOK[m.th];light();kinds(m).forEach(note);root=new T.Group();scene.add(root);dynInit();
      return new Promise(function(ok){var st=0;(function nx(){if(want!==id){ok();return;}
        if(st===0){structures();dynBuild();}else if(st<14)chunk(st-1);else{bi=13;ready=true;ren.compile(scene,cam);prog&&prog(1);ok();return;}
        st++;prog&&prog((ks.length+st*.4)/(ks.length+6));setTimeout(nx,0);})();});});});
}
function light(){
  skyO=sky();scene.add(skyO.dome);mtn=PR.has("bg-"+M.th)?bgRing("bg-"+M.th):mountains();scene.add(mtn);scene.environment=skyO.env.texture;scene.environmentIntensity=L.ei;envI(L.ei);
  scene.fog=new T.Fog(L.hor,L.fn,L.ff*(GP.soft?.7:1));scene.background=C(L.hor);sun.color.set(L.sun);sun.intensity=L.si;hemi.color.set(L.h1);hemi.groundColor.set(L.h2);hemi.intensity=L.hi;ren.toneMappingExposure=L.ex;
  terrMat(T.FrontSide);terrMat(T.DoubleSide);TU.tS.value=img("snow",1);TU.tSn.value=img("snow-n");TU.tG.value=img("groom",1);TU.tGn.value=img("groom-n");TU.tI.value=img("ice",1);var rk=L.rock==="ice"?"ice":L.rock;TU.tR.value=img(rk,1);TU.tRn.value=img(rk+"-n");TU.cS.value.set(L.snow);TU.cSh.value.set(L.sh);TU.cP.value.set(L.pc);TU.cR.value.set(L.rock==="ice"?"#d5e6ef":"#ffffff");TU.rF.value=L.rock==="rock"?1:0;TU.rB.value=L.rock==="basalt"?1:0;TU.rI.value=M.th==="glacier"?1:0;
  PR.UN.uSnow.value.set(L.snow);PR.UN.uEm.value=L.em||1;LIT={id:M.id,env:skyO.env.texture,ei:L.ei,sun:L.sun,si:L.si,h1:L.h1,h2:L.h2,hi:L.hi};
  FX.look({lo:L.lo,hi:L.hi_,bl:L.bl,fog:L.hor,fn:L.fn,ff:L.ff});FX.weather(L.w);
}
/* three 0.160 에는 장면 전체 반사 세기가 없어 재질마다 정함 */
function envI(v){[PR.MAT,TM[T.FrontSide],TM[T.DoubleSide]].forEach(function(m){if(m)m.envMapIntensity=v;});}

/* ── 보더들 ── */
function clearRiders(){Object.keys(RD).forEach(drop);RD={};}
function drop(k){var r=RD[k];r.v.dispose();r.tr.dispose();if(r.sh){scene.remove(r.sh);}delete RD[k];}
function rider(k,e){var sig=e.ch+"|"+JSON.stringify(e.o||{}),r=RD[k];
  if(!r){r=RD[k]={v:new BDR.Rider(e.ch,e.o),tr:new FX.Trail(M,C(L.snow).lerp(C(L.sh),.3).getStyle()),sig:sig,md:"",ld:0,N:new V3(0,1,0),af:0,dn:0,dnT:0};scene.add(r.v.root);
  }
  else if(r.sig!==sig){r.v.set(e.ch,e.o);r.sig=sig;}
  return r;}
var a1=null,PW=null;
function place(r,e,dt){
  var R=e.R,v=r.v,p=P(R.s,R.u,R.y),t=th(R.s),air=R.md==="air",n,h=R.h+R.sp+-(R.wa||0)*1.5708+(R.sw?Math.PI:0),spd=Math.hypot(R.vs,R.vu),N=r.N,Q=1-Math.exp(-dt*(air?3:16)),fw=new V3(Math.sin(t),0,-Math.cos(t)),rt=new V3(Math.cos(t),0,Math.sin(t));a1=a1||new T.Quaternion();
  if(R.md==="rail"&&R.rail){var q=EN.railPos(R.rail,Math.min(R.q,R.rail.len));n=new V3().copy(fw).multiplyScalar(-q.gy).add(new V3(0,1,0)).normalize();}
  else if(air){var pt=Math.max(-.55,Math.min(.35,Math.atan2(R.vy,Math.max(6,R.vs))*.55));n=new V3().copy(fw).multiplyScalar(-Math.sin(pt)).add(new V3(0,Math.cos(pt),0)).normalize();}
  else{var g=EN.grad(M,R.s,R.u,R.y,MP.at(M,M.K,R.s));n=new V3(0,1,0).addScaledVector(fw,-g[0]).addScaledVector(rt,-g[1]).normalize();}
  N.lerp(n,Q).normalize();
  if(R.md==="back"&&R.cr>.5&&!r.bk){r.bk=1;N.copy(n);}if(R.md!=="back")r.bk=0;
  if(R.md==="rail"&&R.rail)p.addScaledVector(rt,(R.bal||0)*.55*(R.rail.k==="wire"?(R.wa||0):Math.abs(Math.sin(R.sp||0))));   /* 넓게 탈 때 보드가 와이어 위에서 좌우로 미끄러짐 */
  v.root.position.copy(p);
  var yaw=-(t+h),up=new T.Quaternion().setFromUnitVectors(new V3(0,1,0),N);
  /* 진행 방향 기준 축에서 공중제비 → 회전 순서 */
  var tY=new T.Quaternion().setFromAxisAngle(new V3(0,1,0),-(t+R.h)),fl=new T.Quaternion().setFromAxisAngle(new V3(1,0,0),R.fl||0),sp=new T.Quaternion().setFromAxisAngle(new V3(0,1,0),-(R.sp+-(R.wa||0)*1.5708+(R.sw?Math.PI:0)));
  v.root.quaternion.copy(up).multiply(tY);
  var ed=air||R.md==="rail"?0:R.edge||0;r.ed=(r.ed||0)+(ed-(r.ed||0))*Math.min(1,dt*10);
  var c=.72,rq=fl.clone().multiply(sp),sg=R.sg>0&&R.sg<1?R.sg:0;if(sg){var a=v.spin(sg);rq.multiply(new T.Quaternion().setFromEuler(new T.Euler(a[0],a[1],a[2])));}var cmv=R.md==="air"&&R.cm?R.cm:0;if(cmv){var a2=v.combo(cmv,R.ct||0);rq.multiply(new T.Quaternion().setFromEuler(new T.Euler(a2[0],a2[1],a2[2],"YXZ")));}
  var lean=new T.Quaternion().setFromAxisAngle(new V3(0,0,1),-r.ed*.36*Math.min(1,spd/9)-(R.md==="rail"?(R.bal||0)*.55:0));
  var tum=0;if(R.md==="crash"){r.tu=(r.tu||0);var ct=Math.min(1,R.cr/Math.max(.6,(R.crT||1.6)-.45)),e2=1-Math.pow(1-ct,2);r.tu=e2;rq=new T.Quaternion().setFromEuler(new T.Euler(-e2*Math.PI*2*Math.max(1,Math.round(Math.min(22,r.cv||12)/11)),Math.sin(e2*9)*.6*(1-ct),Math.sin(e2*7)*.8*(1-ct)-1.25*Math.sin(Math.min(1,ct*1.3)*Math.PI)));}
  if(air||sg||R.md==="crash"){v.turn.quaternion.copy(rq);v.turn.position.set(0,c,0).sub(new V3(0,c,0).applyQuaternion(rq));if(R.md==="crash")v.turn.position.y=Math.max(-.1,v.turn.position.y*.42+Math.abs(Math.sin(r.tu*9))*.25*(1-r.tu));}
  else{v.turn.quaternion.copy(lean).multiply(sp);v.turn.position.set(0,0,0);}
  /* 착지 눌림 */
  if(r.md==="air"&&R.md==="gnd"){r.ld=1;}r.ld=Math.max(0,r.ld-dt*2.6);
  var st=r.st||(r.st={});st.md=R.md==="back"||R.md==="sink"?"gnd":R.md;st.v=spd;st.edge=ed;st.ch=R.ch;st.up=e.up||0;st.gr=R.gr;st.sg=R.sg;st.cm=R.md==="air"?R.cm||0:0;st.ct=R.ct||0;st.sv=R.sv;st.vy=R.vy;st.bal=R.bal;st.wa=R.md!=="rail"?0:R.rail&&R.rail.k==="wire"?(R.wa||0)*(1-Math.min(1,Math.abs(R.sp||0))):Math.max(0,-Math.sin(R.sp||0)*(R.sw?-1:1));st.wb=R.md==="rail"&&!(R.rail&&R.rail.k==="wire")?Math.max(0,Math.sin(R.sp||0)*(R.sw?-1:1)):0;st.wob=R.wob;st.brake=(e.up||0)<-.3;st.land=r.ld;st.sw=R.sw;st.idle=e.idle||0;st.pod=e.pod||0;st.vm=e.vm||"";st.win=!!R.fin&&spd<4?1:0;
  /* 반응(표정·몸짓): 넘어짐 → 어질어질, 부딪힘, 거친 착지, 물에 빠짐, 큰 점수 */
  var re=st.re;if(re)re.t+=dt;if(R.rx&&R.rx[2]!==r.rxn){if(r.rxn!=null){var rk=R.rx[0],ra=R.rx[1];if(rk==="bump"&&ra>2.5)st.re={k:"bump",t:0};else if(rk==="land"&&ra===0)st.re={k:"wob",t:0};else if(rk==="land"&&ra===3||rk==="bank"&&ra>=600||rk==="special")st.re={k:"yay",t:0};}r.rxn=R.rx[2];}
  if(r.md==="crash"&&R.md!=="crash"&&R.md!=="sink")st.re={k:"dizzy",t:0};
  if(R.fx&&R.fx[2]!==r.fxn){if(r.fxn!=null||R.fx[2]===1){bordHit(R.fx[0],R.fx[1]);st.re={k:"bump",t:0};}r.fxn=R.fx[2];}
  st.cp=R.md==="crash"?Math.min(1,R.cr/Math.max(.6,(R.crT||1.6)-.45)):0;st.sink=R.md==="sink"?1:0;st.boost=st.bon=R.bon?1:0;v.pose(st,dt);
  v.U.ghost.value=0;v.root.visible=!(R.md==="back"&&R.cr>.3&&R.cr<.6)&&!(R.md==="sink"&&R.cr>.9);
  return {p:p,N:N,fw:fw,rt:rt,spd:spd,t:t,h:h};
}
/* 자국·눈가루·넘어진 자리 */
function marks(r,e,o,dt){
  var R=e.R,gd=(R.md==="gnd"||R.md==="crash")&&(Math.abs(R.y-EN.surf(M,R.s,R.u,R.y+.3))<.1),H=R.h+R.sp+-(R.wa||0)*1.5708,ang=o.t+H,bx=new V3(Math.sin(ang),0,-Math.cos(ang)),mv=new V3().copy(o.fw).multiplyScalar(R.vs).addScaledVector(o.rt,R.vu);
  var ice=false,wet=false,i,z;for(i=0;i<M.zone.length;i++){z=M.zone[i];if((z.t==="ice"||z.t==="tube")&&R.s>z.s&&R.s<z.e)ice=true;if(z.t==="pool"&&R.s>z.s&&R.s<z.e&&R.u>z.u0&&R.u<z.u1)wet=true;}
  var onP=R.y-G(R.s,R.u)>.9||M.gap.some(function(q){return q.br&&R.s>q.s&&R.s<q.e;}),far=e.d>150;
  if(o.spd>.3){var dr=mv.clone().normalize(),rs=new V3().crossVectors(dr,o.N).normalize(),sk=Math.abs(dr.x*bx.z-dr.z*bx.x),w=R.md==="crash"?.42:.135+.62*sk*.75,d=R.md==="crash"?.9:Math.min(1,.35+Math.abs(R.edge||0)*.5+sk*.5);
    r.tr.step(o.p,rs,o.N,w,d,ice?.45:1,gd&&!wet&&!onP,e.me?.32:.6);}
  if(far)return;
  var c=L._pc||(L._pc=C(L.snow).multiplyScalar(M.th==="town"?.62:.97)),q=FX.q>1?1:FX.q?.6:.35,n,k,s=o.spd,rnd=Math.random;
  if(!e.me)q*=.45;
  function pf(a,b,life,sz,gw,al,g){FX.puff(o.p.x+a.x,o.p.y+a.y+.05,o.p.z+a.z,b.x,b.y,b.z,life,sz,gw,al,g,2,c);}
  if(gd&&!wet&&s>3){n=(s*.5+(R.skid||0)*s*3.4+(R.bon?26:0))*q*(ice?.35:1)*dt+(r.pa||0);k=Math.floor(n);r.pa=n-k;var sd=(R.edge||0)>0?-1:1;
    for(i=0;i<k;i++){var j=(rnd()-.5)*1.2,a=bx.clone().multiplyScalar(j),b=mv.clone().multiplyScalar(.45+rnd()*.25).addScaledVector(o.rt,sd*(R.skid||0)*(2+rnd()*5.5)).add(new V3((rnd()-.5)*1.4,.6+rnd()*(1+2.8*(R.skid||0)),(rnd()-.5)*1.4));pf(a,b,.45+rnd()*.6,.14+rnd()*.2,2.4,.55,5);}}
  if(wet&&s>3&&R.md==="gnd"){for(i=0;i<3*q;i++){pf(bx.clone().multiplyScalar((rnd()-.5)*1.2),mv.clone().multiplyScalar(.4).add(new V3((rnd()-.5)*3,1.5+rnd()*3.4,(rnd()-.5)*3)),.6,.12,1.2,.6,9);}}
  if(R.md==="rail"&&R.rail&&s>3&&rnd()<.6*q){var ic=R.rail.k==="ridge";for(i=0;i<2;i++)FX.puff(o.p.x,o.p.y+.02,o.p.z,-mv.x*.1+(rnd()-.5)*2,.8+rnd()*1.6,-mv.z*.1+(rnd()-.5)*2,.4,.07,.5,.8,6,1,ic?c:(L._sp||(L._sp=C("#ffcf80"))));}
  if(r.md!==R.md){
    if(r.md==="air"&&(R.md==="gnd"||R.md==="crash")){var im=Math.min(1,Math.max(.15,(r.vy0||0)/-16));for(i=0;i<(10+38*im)*q;i++){var w2=rnd()*6.283,v2=1.5+rnd()*5*im;pf(new V3(Math.cos(w2)*.5,0,Math.sin(w2)*.5),mv.clone().multiplyScalar(.5).add(new V3(Math.cos(w2)*v2,.8+rnd()*3*im,Math.sin(w2)*v2)),.6+rnd()*.7,.22+rnd()*.25,2.6,.6,4);}if(e.me)shake=Math.max(shake,im*.5);}
    if(R.md==="crash"){r.cv=s;for(i=0;i<46*q;i++){w2=rnd()*6.283;v2=2+rnd()*5;pf(new V3(0,.2,0),mv.clone().multiplyScalar(.55).add(new V3(Math.cos(w2)*v2,1+rnd()*4.5,Math.sin(w2)*v2)),.8+rnd()*.8,.3+rnd()*.4,2.4,.7,4.5);}if(e.me)shake=.9;r.dnT=0;r.dn=0;}
    if(R.md==="sink"){var wc=L._wc||(L._wc=C("#dff1fb"));for(i=0;i<60*q;i++){w2=rnd()*6.283;v2=1+rnd()*4;FX.puff(o.p.x,o.p.y+.2,o.p.z,Math.cos(w2)*v2,3+rnd()*6,Math.sin(w2)*v2,1.1,.16+rnd()*.2,1,.8,10,1,wc);}}
  }
  if(R.md==="crash"){if(gd&&rnd()<.7*q)pf(new V3(0,.1,0),mv.clone().multiplyScalar(.5).add(new V3((rnd()-.5)*4,1+rnd()*3,(rnd()-.5)*4)),.8,.35,2.2,.55,4);
    r.dnT+=dt;if(gd&&(r.dn===0||r.dn===1&&R.cr>(R.crT||1.5)-.35)&&!onP&&!wet){r.dn++;r.tr.dent(o.p,o.rt,o.fw,o.N,r.dn===1?1.5:1.9,rnd()*6);}}
  r.vy0=R.vy;
}

/* ── 카메라 ── */
function chase(e,o,dt){
  var R=e.R,sp=o.spd,air=R.md==="air",q=cs&&cs.k===e.k?cs:(cs={k:e.k,s:R.s-9,u:R.u,y:R.y+4,lu:R.u,ly:R.y+1,d:7.2,f:60,o:0,z:0}),pz=H>W?1.25:1,d=(6.2+sp*.055+(air?1.6:0)+(R.bon?.7:0))*pz;
  if(R.fin&&R.md!=="air"&&R.md!=="crash"&&sp<7){q.o=Math.min(1,q.o+dt*.5);}else q.o=0;
  if(e.idle){q.o=0;}
  var k=1-Math.exp(-dt*5),kf=1-Math.exp(-dt*9),drift=R.vs>4?Math.max(-.6,Math.min(.6,R.vu/R.vs)):0;q.d+=(d-q.d)*(1-Math.exp(-dt*2.5));
  if(Math.abs(R.s-q.ls)>30||q.ls==null){q.u=R.u;q.y=R.y+4;q.ly=R.y+1;q.lu=R.u;}q.ls=R.s;
  q.u+=(R.u-drift*q.d*.7-q.u)*kf;q.lu+=(R.u+drift*4-q.lu)*kf;
  var sc=R.s-q.d,bg=Math.max(camG(sc,q.u),camG(sc+1.2,q.u)),ty=Math.max(R.y+1.75+(air?-.1:0)+q.d*.2,bg+1.35);
  var grd=(MP.at(M,M.Y,Math.max(0,R.s-4))-MP.at(M,M.Y,R.s+4))/8;ty=Math.max(ty,R.y+1.35+q.d*(.10+grd*.75));q.y+=(ty-q.y)*(1-Math.exp(-dt*(ty>q.y?9:6.5)));q.y=Math.max(q.y,bg+.9);
  for(var z=0;z<M.zone.length;z++){var tb=M.zone[z];if(tb.t==="tube"&&sc>tb.s-4&&sc<tb.e+4)q.y=Math.min(q.y,G(sc,0)+9.5);}
  q.ly+=(R.y+.95-q.ly)*(1-Math.exp(-dt*12));
  var p=P(sc,q.u,q.y),l=P(R.s+3.5,q.lu,q.ly-grd*3.5+(air?-.1:.12));
  if(q.o>0){var w=tm*.35+1.2,oo=MP.sm(q.o),op=o.p.clone().add(new V3(Math.sin(w)*4.4,1.5,Math.cos(w)*4.4));op.y=Math.max(op.y,o.p.y+1.0);p.lerp(op,oo);l.lerp(o.p.clone().add(new V3(0,.95,0)),oo);}
  if(e.idle){var wi=(e.k0||0)+tm*.22;p=o.p.clone().addScaledVector(o.fw,Math.cos(wi)*6.4).addScaledVector(o.rt,Math.sin(wi)*5.4);p.y=Math.max(o.p.y+2.1,p.y+2.2);l=o.p.clone().add(new V3(0,1,0));if(e.idle===3){var kk=MP.sm(e.kq||0);p.lerp(P(R.s-7*pz,R.u,R.y+3.6),kk);l.lerp(P(R.s+3.5,R.u,R.y+.3),kk);}}
  /* 특기 때 살짝 다가가 자세와 표정이 보이게 함. 끝나기 전에, 그리고 땅이 가까우면 먼저 제자리로 돌아옴. 움직임 줄이기 설정이면 쓰지 않음 */
  var sg0=R.sg>0&&R.sg<1?R.sg:R.cm>=13?Math.min(.999,R.ct||0):0,sg=air&&sg0>0&&!e.idle&&!opt.rm?sg0:0,zt=sg?MP.sm(Math.min(1,sg/.3))*(1-MP.sm(Math.max(0,Math.min(1,(sg-.6)/.3)))):0;if(zt){var gh=R.y-G(R.s,R.u),tl=(R.vy+Math.sqrt(Math.max(0,R.vy*R.vy+2*EN.G*Math.max(0,gh))))/EN.G;zt*=Math.max(0,Math.min(1,(tl-.35)/.4));}
  q.z=q.z||0;q.z+=(zt-q.z)*(1-Math.exp(-dt*9));if(q.z>.002){var zc=o.p.clone().add(new V3(0,.75,0)),zp=zc.clone().add(p.clone().sub(zc).multiplyScalar(.5)).addScaledVector(o.rt,.9);zp.y=Math.max(zp.y,o.p.y+.9);p.lerp(zp,q.z);l.lerp(zc.addScaledVector(o.fw,1.2),q.z*.6);}
  shake=Math.max(0,shake-dt*2.2);if(shake>0&&!opt.rm){p.x+=Math.sin(tm*47)*.09*shake;p.y+=Math.sin(tm*61)*.09*shake;}
  cam.position.copy(p);cam.lookAt(l);
  var f=(H>W?70:58)+Math.min(16,sp*.42)+(R.bon?6:0);q.f+=(f-q.f)*(1-Math.exp(-dt*2.6));if(Math.abs(cam.fov-q.f)>.05){cam.fov=q.f;cam.updateProjectionMatrix();}
  return {s:R.s,p:o.p};
}
/* ── 매 장 ── */
var VS=0;
function cull(s,p){   /* 앞쪽 조각만 보이게, 가까우면 진짜 모양 */
  var i0=Math.max(0,Math.floor((s-46)/STEP)+1),far=GP.soft?260:FX.q>1?600:430,i1=Math.min(Math.ceil((M.L+STEP)/STEP),Math.floor((s+far)/STEP)+1),i,nr=GP.soft?55:FX.q>1?150:LOW?60:85,sr=sun.shadow.camera.right+(mode==="demo"?50:12);if(L.ff<far)i1=Math.min(i1,Math.floor((s+L.ff+20)/STEP)+1);
  for(i=i0;i<=i1;i++)if(!CH[i]){chunk(i);if(ready)break;}
  CH.forEach(function(c,i){if(!c)return;var v=i>=i0&&i<=i1;c.g.visible=v;if(!v)return;if(LOW){var sh=c.s1>s-sr&&c.s0<s+sr;if(c.sh!==sh){c.sh=sh;c.near.forEach(function(m){if(m.material!==TU.mm)m.castShadow=sh;});}}   /* 그림자 네모 밖의 나무는 그림자 계산에서 뺌(보이는 것은 같음) */
    var n=c.s0-s<nr;if(c.on!==n){c.on=n;c.near.forEach(function(m){m.visible=n;});c.far.forEach(function(m){m.visible=!n;});}});
  dyn.st.forEach(function(m){var d=m.userData.s-s;m.visible=d>-90&&d<Math.min(far,L.ff);});
}
function dynStep(e,dt,t,s){
  var R=e&&e.R,m=PW||(PW=new M4()),i,q;dyn.t.value=tm;
  /* 눈꽃 */
  for(i=0;i<M.flake.length;i++){var f=M.flake[i],d=f.s-s;if(d<-12||d>190){if(f._on){f._on=0;dyn.fl.setMatrixAt(i,m.makeScale(0,0,0));}continue;}var gone=R&&R.got&&R.got[i];if(gone){if(f._on){f._on=0;var fp=dyn.fp[i],yc=L._yc||(L._yc=C("#ffd76a"));if(d<4)for(q=0;q<7;q++)FX.puff(fp.x,fp.y,fp.z,(Math.random()-.5)*4+(R.vs||0)*.2,Math.random()*3,(Math.random()-.5)*4,.5,.13,.3,.8,3,1,yc);dyn.fl.setMatrixAt(i,m.makeScale(0,0,0));}continue;}f._on=1;var p=dyn.fp[i];m.makeRotationY(tm*1.8+i*.5);m.setPosition(p.x,p.y+Math.sin(tm*2+i)*.1,p.z);dyn.fl.setMatrixAt(i,m);}dyn.fl.instanceMatrix.needsUpdate=true;
  dyn.it.forEach(function(o){var g=o.d;if(Math.abs(g.s-s)>260&&!(g.t==="ball"&&s>g.s-200&&s<g.e+60)){if(o.t!=="smash")o.o.visible=false;return;}
    if(o.t==="smash"){var bk=R&&R.brk&&R.brk[o.i];if(bk&&o.o.visible&&!o.b){o.b=1;shatter(P(g.s,g.u,g.y),R);}if(!bk)o.b=0;if(bk)o.o.visible=false;}
    else if(o.t==="drum"){o.o.visible=true;if(R&&R.md==="air"&&R.air<.1&&R.vy>8&&Math.hypot(R.s-g.s,R.u-g.u)<g.r+1)o.k=1;o.k=Math.max(0,o.k-dt*1.6);o.o.scale.y=1-Math.sin(o.k*18)*.16*o.k;}
    else if(o.t==="ball"){var bs=EN.ballS(g,t);o.o.visible=bs!=null;if(bs!=null){var u=EN.ballU(g,bs),pp=P(bs,u);pp.y+=g.r*.86;if(o.ps){var ax=new V3(pp.z-o.ps.z,0,-(pp.x-o.ps.x)),l=ax.length();if(l>.001&&l<3)o.o.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(ax.multiplyScalar(1/l),l/g.r));}o.ps=pp.clone();o.o.position.copy(pp);if(Math.random()<.6*(FX.q?1:.3)){var c=L._pc||C(L.snow);FX.puff(pp.x+(Math.random()-.5)*g.r,pp.y-g.r*.8,pp.z+(Math.random()-.5)*g.r,(Math.random()-.5)*3,1+Math.random()*2,(Math.random()-.5)*3,.7,.4,2,.45,3,2,c);}}else o.ps=null;}
    else if(o.t==="icicle"){var c2=EN.ici(g,t);o.o.visible=true;var y=o.h;if(c2.p<.45)y=o.h*(1-c2.fall*c2.fall)+4*c2.fall;else if(c2.p<1.4)y=4-Math.max(0,c2.p-1)*8;else if(c2.p<2)y=-99;var gr=c2.p>=2?Math.min(1,(c2.p-2)/1.1):1;if(c2.p>=2)y=o.h;o.o.scale.setScalar(Math.max(.01,gr)*1.15);o.o.position.y=o.y+y;o.o.position.x+=0;o.o.rotation.z=c2.warn>0?Math.sin(tm*40)*.03*c2.warn:0;o.rg.material.opacity=c2.warn>0?.65*c2.warn:c2.p<.45?.65:0;if(o.pp>c2.p||o.pp<.44&&c2.p>=.44){if(c2.p>=.44&&c2.p<1){for(q=0;q<14*(FX.q?1:.4);q++){var ww=Math.random()*6.28;FX.puff(o.o.position.x,o.y+.3,o.o.position.z,Math.cos(ww)*3,1+Math.random()*3,Math.sin(ww)*3,.7,.16,1,.8,8,1,L._pc||C(L.snow));}}}o.pp=c2.p;}
    else if(o.t==="geyser"){var k=EN.gey(g,t),w=EN.gsoon(g,t);o.o.visible=k>.01;var hh=g.v*g.v/23*.82;o.o.scale.set(g.r*.55*(.6+.4*k),hh*k+.01,g.r*.55*(.6+.4*k));o.cm.uniforms.k.value=k;var rate=(k*1.4+w*.5+.06)*(FX.q>1?1:FX.q?.6:.25),wc=L._st||(L._st=C(L.snow).lerp(C(L.hor),.35));while(rate>Math.random()){rate-=1;var y0=k>.1?Math.random()*hh*k:0,r2=g.r*.6;FX.puff(o.p.x+(Math.random()-.5)*r2,o.p.y+y0,o.p.z+(Math.random()-.5)*r2,(Math.random()-.5)*2,(k>.1?6*k:1.2)+Math.random()*2,(Math.random()-.5)*2,1.5+Math.random(),.9+Math.random()*.9,1.8,.26,-1,1,wc);}}
  });
  /* 온천 김 */
  if(FX.q)M.zone.forEach(function(z){if(z.t==="pool"&&z.e>s-20&&z.s<s+130&&Math.random()<.55){var pq=P(z.s+Math.random()*(z.e-z.s),z.u0+Math.random()*(z.u1-z.u0),MP.pooly(M,z));FX.puff(pq.x,pq.y+.2,pq.z,(Math.random()-.5),.6+Math.random()*.6,(Math.random()-.5),3.2,1.6+Math.random()*1.6,1.4,.15,-.1,1,L._st||(L._st=C(L.snow)));}});
  /* 눈사태 */
  if(dyn.av){var on=R&&R.av!=null;dyn.av.m.visible=!!on;if(on){var A=dyn.av,qt=new T.Quaternion(),sc=new V3();A.a.forEach(function(b,i){var ph=tm*b.v*2+b.f,ss=Math.max(0,R.av+b.s+Math.sin(ph)*1.6),uu=b.u,p=P(ss,uu);p.y+=(b.y*5.2*(1-Math.min(1,Math.abs(b.u)/46)*.5))*(.6+.4*Math.sin(ph*.7))+.4;qt.setFromEuler(new T.Euler(-ph,b.f,0));sc.setScalar(b.r);m.compose(p,qt,sc);A.m.setMatrixAt(i,m);});A.m.instanceMatrix.needsUpdate=true;
      var cc=L._pc||C(L.snow);for(i=0;i<(FX.q>1?9:FX.q?5:2);i++){var uu=(Math.random()*2-1)*34,pp2=P(Math.max(0,R.av+3-Math.random()*8),uu);FX.puff(pp2.x,pp2.y+Math.random()*5,pp2.z,(Math.random()-.5)*6,2+Math.random()*4,(Math.random()-.5)*6-6,1.5,2.6+Math.random()*2.5,1.5,.38,1,1,cc);}
      if(R.s-R.av<45)shake=Math.max(shake,.35*(1-(R.s-R.av)/45));}}
  /* 리프트, 응원단 */
  if(dyn.chm&&s>560&&s<1340){for(i=0;i<16;i++){var L2=dyn.ch[i%2],tt=((i>>1)/8+tm*.006*(i%2?1:1))%1;if(i%2)tt=1-tt;var pc=L2.c.getPoint(tt);m.makeRotationY(-th(1060)+(i%2?Math.PI:0));m.setPosition(pc);dyn.chm.forEach(function(x){x.setMatrixAt(i,m);});}dyn.chm.forEach(function(x){x.instanceMatrix.needsUpdate=true;x.visible=true;});}else if(dyn.chm)dyn.chm.forEach(function(x){x.visible=false;});
  if(dyn.cr){var cv_=s>M.len-420;dyn.cr.m.visible=cv_;if(cv_){var eu=new T.Euler(),q3=new T.Quaternion(),s3=new V3(),p3=new V3();dyn.cr.a.forEach(function(c,i){var j=Math.abs(Math.sin(tm*5+c.f))*.22;eu.set(0,c.r,Math.sin(tm*4+c.f)*.09);m.compose(p3.set(c.p.x,c.p.y+j,c.p.z),q3.setFromEuler(eu),s3.setScalar(c.k));dyn.cr.m.setMatrixAt(i,m);});dyn.cr.m.instanceMatrix.needsUpdate=true;}}
  /* 조각 */
  if(dyn.sh.length){dyn.sh.forEach(function(b,i){b.l-=dt;b.v.y-=12*dt;b.p.addScaledVector(b.v,dt);if(b.p.y<b.f){b.p.y=b.f;b.v.multiplyScalar(.5);b.v.y=Math.abs(b.v.y)*.3;}b.r+=dt*b.w;m.compose(b.p,new T.Quaternion().setFromEuler(new T.Euler(b.r,b.r*.7,0)),new V3(b.k,b.k*.8,b.k*.5).multiplyScalar(Math.min(1,Math.max(.001,b.l))));dyn.shm.setMatrixAt(i,m);});dyn.shm.instanceMatrix.needsUpdate=true;if(dyn.sh[0].l<=0){dyn.sh=[];dyn.shm.visible=false;}}
}
function shatter(p,R){dyn.sh=[];var t=th(R.s),f=new V3(Math.sin(t),0,-Math.cos(t)),i;for(i=0;i<60;i++){var a=(Math.random()-.5)*12;dyn.sh.push({p:new V3(p.x+Math.cos(t)*a,p.y+Math.random()*5,p.z+Math.sin(t)*a),v:f.clone().multiplyScalar(R.vs*(.3+Math.random()*.7)).add(new V3((Math.random()-.5)*7,2+Math.random()*6,(Math.random()-.5)*7)),f:p.y-4,r:Math.random()*6,w:3+Math.random()*7,k:.3+Math.random()*.6,l:2.6});}dyn.shm.visible=true;shake=.8;
  for(i=0;i<50*(FX.q?1:.4);i++)FX.puff(p.x+(Math.random()-.5)*8,p.y+Math.random()*4,p.z+(Math.random()-.5)*8,f.x*8+(Math.random()-.5)*6,2+Math.random()*3,f.z*8+(Math.random()-.5)*6,1.2,.7,2,.5,2,1,L._pc||C(L.snow));}
/* z: 그림자를 계산하는 네모의 반지름. 첫 화면처럼 멀리까지 보이는 장면은 넓게 잡아야 카메라가 다가갈 때 그림자가 갑자기 생기지 않음 */
function sunAt(p,z){var d=sd(),k=FX.q>1?34:24,c=sun.shadow.camera;z=z||(FX.q>1?40:24);if(c.right!==z){c.left=c.bottom=-z;c.right=c.top=z;c.updateProjectionMatrix();}sunT.position.copy(p);var x=Math.round(p.x*2)/2;sun.position.copy(p).addScaledVector(d,120);sunT.updateMatrixWorld();}
function draw(dt){
  var V=mode==="play"&&cb?cb(dt):null,s,p,main=null,i;bordStep(dt);
  if(V&&V.rs){if(!M||V.map!==M.id||!ready){return;}
    var keep={};V.rs.forEach(function(e){keep[e.k]=1;e.d=Math.abs(e.R.s-VS);var r=rider(e.k,e),o=place(r,e,dt);marks(r,e,o,dt);r.md=e.R.md;if(e===V.rs[V.cam]){main=[e,o];}
      e._o=o;});
    Object.keys(RD).forEach(function(k){if(!keep[k])drop(k);});
    if(!main)return;if(LOW)BDR.light(RD[main[0].k].v,false,false);var c=chase(main[0],main[1],dt);s=c.s;p=c.p;
    V.rs.forEach(function(e){if(e===main[0])return;var r=RD[e.k],d=r.v.root.position.distanceTo(cam.position),near=r.v.root.position.distanceTo(p);r.v.U.ghost.value=d<4.2||near<1.1?.6:0;r.v.root.visible=r.v.root.visible&&e.d<(FX.q>1?260:140);if(LOW)BDR.light(r.v,d>13,d>26);});
    VS=s;dynStep(main[0],dt,V.t||0,s);tagStep(V,main[0]);ballStep(V);FX.sp=opt.rm?0:Math.max(0,(main[1].spd-20)/22)+(main[0].R.bon?.6:0);
  }else if(mode==="podium"&&pod){podStep(dt);return;}
  else if(mode==="look"&&lookR){lookStep(dt);return;}
  else{if(!M||!ready)return;clearRiders();demoS+=dt*11;if(demoS>M.len-160)demoS=30;s=demoS;var dy=G(s,0);p=P(s,0,dy);var u=Math.sin(tm*.13)*5,cp=P(s,u,Math.max(G(s,u)+4.6,at0(s)+4.6)),lk=P(s+26,u*.4,at0(s+26)+1.5);cam.position.copy(cp);if(cam.fov!==58){cam.fov=58;cam.updateProjectionMatrix();}cam.lookAt(lk);VS=s;dynStep(null,dt,tm,s);FX.sp=0;}
  cull(s,p);if(V&&V.rs)sunAt(p);else sunAt(P(s+38,0,G(s+38,0)),FX.q>1?70:52);skyO.dome.position.copy(cam.position);mtn.position.set(cam.position.x,cam.position.y-20,cam.position.z);
  FX.stepParts(dt,L.w.v[0]*.6,L.w.v[2]*.6);FX.stepSnow(dt,tm);if(dyn.gm)dyn.gm.uniforms.H.value=H*ren.getPixelRatio()*.5/Math.tan(cam.fov*Math.PI/360);FX.render(FX.sp);
}
/* 머리 위 이름표 자리(화면 좌표)와 나와의 거리: 글자는 game.js 가 HTML 로 그림 */
var TAGS=[],tv=null;
function tagStep(V,me){
  TAGS.length=0;tv=tv||new V3();cam.updateMatrixWorld();
  V.rs.forEach(function(e){if(e===me)return;var r=RD[e.k];if(!r||!r.v.root.visible||e.d>95)return;tv.copy(r.v.root.position);tv.y+=1.95;var dc=tv.distanceTo(cam.position);tv.project(cam);if(tv.z>1||tv.z<-1||Math.abs(tv.x)>1.05||Math.abs(tv.y)>1.05)return;
    TAGS.push({k:e.k,x:(tv.x+1)*.5*W,y:(1-tv.y)*.5*H,d:e.R.s-me.R.s,c:e.c||"#fff",a:dc>75?Math.max(0,(95-dc)/20).toFixed(2):1});});
}
/* 눈덩이(손에 든 것, 날아가는 것, 겨눌 때 길) */
var SB=null,SBL={balls:[],arc:null};
function ballStep(V){
  if(!SB){SB=new T.InstancedMesh(new T.IcosahedronGeometry(1,2),new T.MeshStandardMaterial({color:"#f6fbff",roughness:.85}),72);SB.frustumCulled=false;SB.castShadow=true;scene.add(SB);}
  var n=0,m=PW||(PW=new M4()),i,p,k;
  V.rs.forEach(function(e){if(!e.hold||!e._o)return;var o=e._o,r=RD[e.k];if(!r||!r.v.root.visible)return;k=.13*Math.min(1,e.hold);p=o.p.clone().addScaledVector(o.N,.92).addScaledVector(o.rt,.36).addScaledVector(o.fw,.12);m.makeScale(k,k,k);m.setPosition(p);SB.setMatrixAt(n++,m);});
  for(i=0;i<SBL.balls.length&&n<40;i++){var b=SBL.balls[i];p=P(b.s,b.u,b.y);m.makeScale(.15,.15,.15);m.setPosition(p);SB.setMatrixAt(n++,m);if(FX.q&&Math.random()<.5)FX.puff(p.x,p.y,p.z,0,.3,0,.35,.07,.4,.5,1,1,L._pc||C(L.snow));}
  if(SBL.arc)for(i=0;i<SBL.arc.length&&n<72;i++){var a=SBL.arc[i];p=P(a.s,a.u,a.y);k=i===SBL.arc.length-1?.16:.05;m.makeScale(k,k,k);m.setPosition(p);SB.setMatrixAt(n++,m);}
  SB.count=n;SB.instanceMatrix.needsUpdate=true;SB.visible=n>0;
}
function splat(s,u,y){var p=P(s,u,y),i,c=L._pc||C(L.snow);for(i=0;i<(FX.q?22:8);i++){var w=Math.random()*6.283,v=1+Math.random()*3.5;FX.puff(p.x,p.y,p.z,Math.cos(w)*v,.5+Math.random()*3,Math.sin(w)*v,.6,.14+Math.random()*.16,1.6,.7,5,1,c);}}
function at0(s){var y=0,i;for(i=-3;i<=3;i++)y+=EN.surf(M,Math.max(0,s+i*3),0,1e9);return y/7;}
var demoS=40;
/* 상점: 눈밭 위에 선 보더를 돌려 봄 */
var LKS=70,LKM=null;
/* 고르기 화면 자리: 둘레 9m 안에 깃발·기둥·소품이 없는 곳(카메라가 돌다가 가려지지 않게) */
function lookSpot(){if(LKM===M.id)return;LKM=M.id;var pts=[],s,i;M.gate.forEach(function(g){pts.push([g.s,g.u-g.w],[g.s,g.u+g.w]);});M.ob.concat(M.deco,M.sign,M.dyn,M.hoop,M.flake,M.smash).forEach(function(o){pts.push([o.s,o.u||0]);});M.rail.forEach(function(r){for(i=0;i<r.S.length;i+=2)pts.push([r.S[i],r.U[i]]);});M.kick.forEach(function(k){for(s=k.s-2;s<=k.e+2;s+=3)pts.push([s,k.u]);});
  var best=70,bd=-1;for(s=26;s<=200;s+=2){if(MP.at(M,M.W,s)<10)continue;var d=1e9;for(i=0;i<pts.length;i++)d=Math.min(d,Math.hypot(pts[i][0]-s,pts[i][1]));d=Math.min(d,s-12);if(d>=9){best=s;bd=d;break;}if(d>bd){bd=d;best=s;}}LKS=best;}
var LKV=null;
function lookStep(dt){
  if(!M||!ready)return;lookSpot();var k="look",e={k:k,ch:lookR.ch,o:lookR.o,me:1,idle:lookR.win?1:lookR.fr?2:1,pod:lookR.win?1:0,vm:lookR.win||"",R:{s:LKS,u:0,y:G(LKS,0),vs:0,vu:0,vy:0,h:Math.PI*.5,sp:0,fl:0,md:"gnd",sw:0,edge:0,ch:0,sg:0,sv:0,gr:lookR.gr||0}},r;
  Object.keys(RD).forEach(function(q){if(q!==k)drop(q);});if(lookR.gr){e.R.md="air";e.R.y+=.45+.12*Math.sin(tm*2);}r=rider(k,e);var o=place(r,e,dt);r.md=e.R.md;
  var w=(lookR.t=(lookR.t||0)+dt)*.45+lookY,q=o.p.clone(),D=H>W?4.6:4.3;cam.position.set(q.x+Math.sin(w)*D,q.y+1.35,q.z+Math.cos(w)*D);var sh=H>W?.35:.3;cam.position.y=Math.max(cam.position.y,q.y+1);cam.lookAt(q.x,q.y+.62-sh*.35,q.z);if(cam.fov!==40){cam.fov=40;cam.updateProjectionMatrix();}
  if(r.v.b&&r.v.b.head){LKV=LKV||new T.Vector3();r.v.b.head.getWorldDirection(LKV);var fd=LKV.x*Math.sin(w)+LKV.z*Math.cos(w);lookR.fr=fd>(lookR.fr?.2:.45)?1:0;}   /* 얼굴이 카메라 쪽일 때만 손을 흔듦 */
  VS=LKS;dynStep(null,dt,tm,LKS);cull(LKS,q);sunAt(q);skyO.dome.position.copy(cam.position);mtn.position.set(cam.position.x,cam.position.y-20,cam.position.z);FX.stepParts(dt,0,0);FX.stepSnow(dt,tm);FX.render(0);
}
/* 시상식: 도착선 아래 단상. 1·2·3등은 단상 위에서 승리 모션, 나머지는 앞줄에서 슬퍼하거나 분해함 */
var pod=null,podO=null;
function podEnd(){if(podO){scene.remove(podO.g);podO.g.traverse(function(o){if(o.geometry)o.geometry.dispose();[].concat(o.material||[]).forEach(function(m){if(m.map)m.map.dispose();m.dispose();});});podO=null;}pod=null;}
function podTex(txt,w,h,font,fill,bg,cy){var c=document.createElement("canvas");c.width=w;c.height=h;var x=c.getContext("2d");if(bg){x.fillStyle=bg;x.fillRect(0,0,w,h);}x.font=font;x.textAlign="center";x.textBaseline="middle";x.lineJoin="round";if(!bg){x.lineWidth=7;x.strokeStyle="rgba(10,20,40,.85)";x.strokeText(txt,w/2,h/2,w-12);}x.fillStyle=fill;x.fillText(txt,w/2,cy||h/2,w-12);var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
var PODH=[1,.68,.44],PODU=[0,1.75,-1.75],PODC=["#f2c230","#c9d3df","#d58a4e"];
function podMake(){var s0=Math.min(M.L-24,M.len+44),t=th(s0),g=new T.Group(),i;scene.add(g);podO={g:g,s:s0,lab:{}};
  for(i=0;i<3;i++){var h=PODH[i],y=G(s0,PODU[i]),b=new T.Mesh(new T.BoxGeometry(1.7,h+.5,1.5),[0,1,2,3,4,5].map(function(f){return new T.MeshStandardMaterial(f===4||f===5?{map:podTex(String(i+1),170,Math.round((h+.5)*100),"900 "+Math.round(Math.min(78,h*100*.78))+"px system-ui,sans-serif","#fff",PODC[i],h*100*.5-2),roughness:.7}:{color:f===2?"#ffffff":PODC[i],roughness:.75});}));
    b.position.copy(P(s0,PODU[i],y+h/2-.25+.1));b.rotation.y=-t;b.castShadow=b.receiveShadow=true;g.add(b);}
  /* 뒤 가림막: 글자 없는 무늬 판(도착 문 뒷면 글자가 뒤집혀 보이지 않게) */
  var c=document.createElement("canvas");c.width=512;c.height=256;var x=c.getContext("2d"),gr=x.createLinearGradient(0,0,0,256);gr.addColorStop(0,"#3a5c93");gr.addColorStop(1,"#7fa9d8");x.fillStyle=gr;x.fillRect(0,0,512,256);x.strokeStyle="rgba(255,255,255,.5)";x.lineWidth=3;
  for(i=0;i<14;i++){var cx=22+(i*149)%470,cy=26+(i*83)%200,r=9+(i%3)*5,k;x.beginPath();for(k=0;k<3;k++){var a2=k*Math.PI/3;x.moveTo(cx-Math.cos(a2)*r,cy-Math.sin(a2)*r);x.lineTo(cx+Math.cos(a2)*r,cy+Math.sin(a2)*r);}x.stroke();}
  x.fillStyle="#f2c230";x.fillRect(0,0,512,12);x.fillRect(0,244,512,12);
  var bt=new T.CanvasTexture(c);bt.colorSpace=T.SRGBColorSpace;var sb=s0-2.6,bw=8.6,bh=6.4,bd=new T.Mesh(new T.PlaneGeometry(bw,bh),new T.MeshStandardMaterial({map:bt,roughness:.85,side:T.DoubleSide}));
  bd.position.copy(P(sb,0,G(sb,0)+bh/2+.5));bd.rotation.y=Math.PI-th(sb);bd.castShadow=true;g.add(bd);
  [-1,1].forEach(function(sd){var u=sd*(bw/2),pm=new T.Mesh(new T.CylinderGeometry(.09,.09,bh+1.2,8),new T.MeshStandardMaterial({color:"#dfe6ee",roughness:.6}));pm.position.copy(P(sb,u,G(sb,u)+(bh+1.2)/2-.3));pm.castShadow=true;g.add(pm);});
}
function podStep(dt){
  if(!M||!ready)return;if(!podO)podMake();var s0=podO.s,keep={},L3=pod.list,n4=L3.filter(function(a){return a.rk>3;}).length,k4=0;
  L3.forEach(function(a,i){var top=a.rk<=3,j4=top?0:k4++,wd=W>H*1.15,u=top?PODU[a.rk-1]+(a.dup||0)*.5:wd?(j4%2?-1:1)*(3.5+1.5*(j4>>1)):(j4-(n4-1)/2)*1.45,s=top?s0:wd?s0+1+.5*(j4>>1):s0+4.7+(j4%2)*.5,y=G(s,u)+(top?PODH[a.rk-1]+.1:0)-.1,k="pod"+i;keep[k]=1;
    var e={k:k,ch:a.ch,o:a.o,me:0,idle:1,pod:top?1:a.fin&&i%2?3:2,vm:a.vm,R:{s:s,u:u,y:y,vs:0,vu:0,vy:0,h:-Math.PI/2,sp:0,fl:0,md:"gnd",sw:0,edge:0,ch:0,sg:0,sv:0,gr:0}},r=rider(k,e),o=place(r,e,dt);r.md="gnd";
    var lb=podO.lab[k];if(!lb){lb=podO.lab[k]=new T.Sprite(new T.SpriteMaterial({map:podTex(a.name||"",320,64,"800 34px system-ui,sans-serif",a.me?"#ffe27a":"#ffffff"),depthTest:false,transparent:true,fog:false,toneMapped:false}));lb.scale.set(1.5,.3,1);lb.renderOrder=9;lb.layers.set(1);podO.g.add(lb);   /* 이름판은 그늘 효과 계산에서 뺌(기울어진 어두운 판으로 보이던 것) */}
    lb.position.copy(o.p);lb.position.y+=1.72;});
  Object.keys(RD).forEach(function(q){if(!keep[q])drop(q);});
  pod.t+=dt;var wide=Math.max(3,n4,3)*1.1,wd2=W>H*1.15,D=wd2?7.2+(n4?1.8:0)+Math.max(0,n4-2)*1.05:15+Math.max(0,n4-3)*1.2,sw=Math.sin(pod.t*.35)*1.6,e0=Math.min(1,pod.t/1.6),ez=1-Math.pow(1-e0,3),yb=G(s0,0);
  var cp=P(s0+D+4*(1-ez),sw,yb+(wd2?1.7:4.6)+1.6*(1-ez)),lk=P(s0+(wd2?.4:1.6),0,yb+(wd2?1.25:1.1));cam.position.copy(cp);if(cam.fov!==42){cam.fov=42;cam.updateProjectionMatrix();}cam.lookAt(lk);
  VS=s0;dynStep(null,dt,tm,s0);cull(s0,lk);sunAt(lk);skyO.dome.position.copy(cam.position);mtn.position.set(cam.position.x,cam.position.y-20,cam.position.z);FX.sp=0;FX.stepParts(dt,0,0);FX.stepSnow(dt,tm);FX.render(0);
}
function loop(now){
  requestAnimationFrame(loop);if(document.hidden||opt.stop)return;if(!GP.go(now))return;if(mode==="demo"&&GP.soft&&now-last<90)return;
  var dt=Math.min(.1,(now-last)/1000||0);last=now;tm+=dt;draw(dt);
  if(!GP.soft&&ready){if(mode!==fpsM){fpsM=mode;fpsN=0;fpsT=-.8;}fpsN+=fpsT>=0?1:0;fpsT+=dt;if(fpsT>2.5){var f=fpsN/fpsT;if(f<44&&!FX.slower()&&prK>.55){prK=Math.max(.55,prK*.85);size();}fpsN=0;fpsT=0;}}
}
function size(){W=innerWidth;H=innerHeight;var pr=GP.ratio(W,H,FX.q>1?1.75:1.6);if(LOW&&!GP.soft)pr=Math.max(1,Math.min(pr,Math.sqrt(1.4e6/(W*H))));   /* 태블릿처럼 큰 화면은 그리는 점을 140만 개까지만 */
  ren.setPixelRatio(pr*prK);ren.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();FX.size();}
/* 휴대폰·태블릿인지: 태블릿은 데스크톱 사이트로 열려 PC 처럼 보일 때가 많아, 손가락이 주된 입력이거나 그래픽 칩이 휴대 기기용이면 가벼운 그림을 씀. 마우스가 주인 터치 노트북은 PC */
function handheld(){return matchMedia("(pointer: coarse)").matches||/Android|iPhone|iPad|Mobi/i.test(navigator.userAgent)||navigator.maxTouchPoints>1&&/Adreno|Mali|PowerVR|Xclipse|Immortalis|Apple GPU/i.test(GP.renderer||"");}
var LOW=false,fpsM="";
var bootOk,boot=new Promise(function(r){bootOk=r;});
function init(){
  cv=document.getElementById("cv");
  var B="https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/";AV=opt.v||"";if(opt.as)AS=opt.as;
  return import("three").then(function(t){T=t;V3=T.Vector3;M4=T.Matrix4;
    ren=new T.WebGLRenderer(GP.opts({canvas:cv,antialias:true,powerPreference:"high-performance"}));ren.toneMapping=T.ACESFilmicToneMapping;ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;GP.tune(ren,T);
    scene=new T.Scene();cam=new T.PerspectiveCamera(58,1,.3,2600);cam.layers.enable(1);try{opt.rm=matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(e){}
    var q=GP.soft?0:handheld()?1:3,m=/[?&]q=(\d)/.exec(location.search);if(m)q=Math.min(3,+m[1]);LOW=q<2;
    PR.init(T);FX.init(T,ren,scene,cam,q);
    sun=new T.DirectionalLight("#fff",3);sunT=new T.Object3D();scene.add(sun,sunT);sun.target=sunT;sun.castShadow=true;var z=q>1?30:22;sun.shadow.camera.left=sun.shadow.camera.bottom=-z;sun.shadow.camera.right=sun.shadow.camera.top=z*1.0;sun.shadow.camera.near=20;sun.shadow.camera.far=260;sun.shadow.mapSize.setScalar(GP.shadow(q>1?2048:1024));sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;sun.layers.enable(1);
    hemi=new T.HemisphereLight("#fff","#fff",1);hemi.layers.enable(1);scene.add(hemi);size();addEventListener("resize",size);
    return Promise.all([import(B+"loaders/GLTFLoader.js"),fetch(AS+"list.json"+AV).then(function(r){return r.ok?r.json():LSTN;},function(){return LSTN;})]);
  }).then(function(a){LSTN=a[1];LSTN.glb=LSTN.glb.filter(function(k){return k!=="deadtree";});window.BDLIST=LSTN;gl=new a[0].GLTFLoader();BDR.init(T,gl);return BDR.load(AS,AV);}).then(function(){bootOk();requestAnimationFrame(loop);});
}
window.BDV={tags:TAGS,sb:SBL,splat:splat,init:init,boot:boot,open:open,ready:function(id){return ready&&M&&M.id===id;},
  play:function(f){podEnd();mode="play";cb=f;},demo:function(){podEnd();mode="demo";cb=null;lookR=null;cs=null;},look:function(o){podEnd();mode="look";lookR=Object.assign(lookR||{t:0},o);},podium:function(list){podEnd();clearRiders();FX.reset();TAGS.length=0;mode="podium";pod={list:list,t:0};},podOn:function(){return mode==="podium"&&!!pod;},turn:function(d){lookY+=d;},
  clear:function(){clearRiders();bordReset();FX.reset();cs=null;SBL.balls=[];SBL.arc=null;if(SB)SB.count=0;TAGS.length=0;if(dyn)dyn.it.forEach(function(o){o.b=0;if(o.t==="smash")o.o.visible=true;});if(M)M.flake.forEach(function(f){f._on=0;});},
  opt:opt,draw:function(dt){tm+=dt;draw(dt);},cam:function(){return cam;},info:function(){return ren.info;},shot:function(){return cv.toDataURL("image/jpeg",.9);},demoAt:function(s){demoS=s;},scene:function(){return scene;},ren:function(){return ren;}};
})();
