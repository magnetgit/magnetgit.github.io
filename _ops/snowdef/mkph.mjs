// 임시 건물 모델(돌풍 종, 보급 창고, 포로 우리, 서리 제단, 얼음 화약고): 각진 도형을 모아 glb 로. PC 모델이 오면 같은 이름으로 바꿔 넣음
//   node mkph.mjs <나올 폴더>  → import.mjs 로 넣기
import fs from 'fs';import * as T from 'three';import {Document,NodeIO} from '@gltf-transform/core';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
const G={box:(x,y,z)=>new T.BoxGeometry(x,y,z),cyl:(a,b,h,n=8,o=false)=>new T.CylinderGeometry(a,b,h,n,1,o),cone:(r,h,n=6)=>new T.ConeGeometry(r,h,n),oct:r=>new T.OctahedronGeometry(r,0),ico:(r,d=0)=>new T.IcosahedronGeometry(r,d),tor:(R,r,a=6,b=16,c)=>new T.TorusGeometry(R,r,a,b,c),lathe:(p,n=12)=>new T.LatheGeometry(p.map(q=>new T.Vector2(...q)),n),sph:(r,a=12,b=8,...q)=>new T.SphereGeometry(r,a,b,...q)};
const NAVY='#2a3468',NAVY2='#3c4a8c',ICE='#8fd2ff',ICE2='#5f8fe6',PALE='#dff2ff',VIO='#7a5fe0',VIO2='#b9a2ff',SNOW='#f3f8ff',IRON='#4a5482',WOOD='#6b6f9c',WOOD2='#535a88',GOLD='#e8b84e',CY='#7ff2ff',WARM='#ff9c4a';
class M{constructor(n){this.n=n;this.p=[];}
 /* 조각: 이름, [도형, 색, 자리, 돌림, 크기, 빛남] 줄, 기준점, 무너질 때 {to:[x,y,z], r:[..], t} */
 add(name,L,piv=[0,0,0],br=null){this.p.push({name,L,piv,br});return this;}}
const at=(p=[0,0,0],r=[0,0,0],s=[1,1,1])=>new T.Matrix4().compose(new T.Vector3(...p),new T.Quaternion().setFromEuler(new T.Euler(...r)),new T.Vector3(...(typeof s==='number'?[s,s,s]:s)));
const R=(s=>()=>{s=(s*16807)%2147483647;return s/2147483647;})(77);
function bake(m,extra){const d=new Document(),b=d.createBuffer(),sc=d.createScene('s'),root=d.createNode('root');sc.addChild(root);d.getRoot().setDefaultScene(sc);
 const mat={body:d.createMaterial('body').setRoughnessFactor(.72).setMetallicFactor(0),glow:d.createMaterial('eye_glow').setRoughnessFactor(.35).setMetallicFactor(0).setEmissiveFactor([.22,.45,.6])};
 const N={};
 for(const p of m.p){const n=N[p.name]=d.createNode(p.name).setTranslation(p.piv);root.addChild(n);const by={body:[],glow:[]};
  for(const [g,c,pos,rot,sca,gl] of p.L){let q=g.clone();q=q.index?q.toNonIndexed():q;q.applyMatrix4(at(pos,rot,sca));q.translate(-p.piv[0],-p.piv[1],-p.piv[2]);q.computeVertexNormals();q.deleteAttribute('uv');
   const k=new T.Color(c),v=q.attributes.position.count,a=new Float32Array(v*4),P=q.attributes.position,No=q.attributes.normal;for(let i=0;i<v;i++){const y=P.getY(i)+p.piv[1],sh=.8+.2*Math.min(1,Math.max(0,y/1.4))+.05*No.getY(i),j=.97+.06*((Math.floor(i/3)*37%11)/11);a.set([Math.min(1,k.r*sh*j),Math.min(1,k.g*sh*j),Math.min(1,k.b*sh*j),1],i*4);}
   q.setAttribute('color',new T.BufferAttribute(a,4));by[gl?'glow':'body'].push(q);}
  const mesh=d.createMesh(p.name);for(const k of ['body','glow'])if(by[k].length){const q=mergeGeometries(by[k]),A=(t,x)=>d.createAccessor().setType(t).setArray(x).setBuffer(b),c=q.attributes.position.count;
   mesh.addPrimitive(d.createPrimitive().setMaterial(mat[k]).setIndices(A('SCALAR',new Uint16Array([...Array(c).keys()]))).setAttribute('POSITION',A('VEC3',new Float32Array(q.attributes.position.array))).setAttribute('NORMAL',A('VEC3',new Float32Array(q.attributes.normal.array))).setAttribute('COLOR_0',A('VEC4',q.attributes.color.array)));}
  n.setMesh(mesh);}
 for(const [k,y,z] of [['sock_muzzle',extra.mz||extra.h*.7,.2],['sock_head',extra.h,0],['sock_hit',extra.h*.5,.4],['sock_fire1',extra.h*.3,.3],['sock_fire2',extra.h*.5,-.2],['sock_fire3',.3,.5]])root.addChild(d.createNode(k).setTranslation([0,y,z]));
 function clip(name,len,tr){const a=d.createAnimation(name);for(const [part,path,f] of tr){const n=N[part],K=Math.round(len*15)+1,t=new Float32Array(K),v=[];for(let i=0;i<K;i++){t[i]=i*len/(K-1);v.push(...f(t[i],t[i]/len));}
   const s=d.createAnimationSampler().setInput(d.createAccessor().setType('SCALAR').setArray(t).setBuffer(b)).setOutput(d.createAccessor().setType(path==='rotation'?'VEC4':'VEC3').setArray(new Float32Array(v)).setBuffer(b)).setInterpolation('LINEAR');a.addSampler(s).addChannel(d.createAnimationChannel().setSampler(s).setTargetNode(n).setTargetPath(path));}}
 const qt=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z)).toArray();
 extra.clips(clip,qt,N);
 clip('break',1.9,m.p.filter(p=>p.br).flatMap(p=>{const B=p.br,t0=B.t||0,D=B.d||.75,e=t=>{const x=Math.max(0,Math.min(1,(t-t0)/D));return x*x*(1+.0*x);},bo=t=>{const x=(t-t0-D)/.3;return x>0&&x<1?Math.sin(x*Math.PI)*.12:0;};
  return [[p.name,'translation',t=>{const k=e(t);return [p.piv[0]+(B.to[0]-p.piv[0])*k,p.piv[1]+(B.to[1]-p.piv[1])*k+Math.sin(Math.PI*Math.min(1,k))*(B.up||.1)+bo(t),p.piv[2]+(B.to[2]-p.piv[2])*k];}],[p.name,'rotation',t=>{const k=e(t);return qt(B.r[0]*k,B.r[1]*k,B.r[2]*k);}]];}));
 return new NodeIO().write(out+'/'+m.n+'.glb',d).then(()=>fs.writeFileSync(out+'/'+m.n+'.json',JSON.stringify({h:extra.h,fall:extra.fall||[0,1.6],hit:extra.hit||{}})));}
const still=(c,q)=>c('idle',4,[[Object.keys(q)[0],'translation',()=>q[Object.keys(q)[0]].getTranslation()]]);
const snowcap=(x,y,z,r,s=.35)=>[G.sph(r,8,5,0,6.3,0,1.6),SNOW,[x,y,z],[0,0,0],[1,s,1]];
/* 돌풍 종 */
{const m=new M('eb_bell'),pil=s=>[[G.cyl(.2,.32,2.7,6),NAVY2,[s*1.02,1.75,0],[0,.3,0]],[G.cone(.26,.9,5),ICE,[s*1.02,3.4,0]],[G.cone(.15,.55,5),ICE2,[s*1.26,2.95,.05],[0,0,-s*.5]],[G.tor(.3,.06,5,8),IRON,[s*1.02,1.1,0],[1.57,0,0]],[G.tor(.27,.06,5,8),IRON,[s*1.02,2.3,0],[1.57,0,0]]];
 m.add('base',[[G.cyl(1.2,1.42,.42,8),NAVY,[0,.21,0]],[G.cyl(1.02,1.15,.22,8),NAVY2,[0,.5,0]],[G.tor(1.12,.12,5,14),SNOW,[0,.43,0],[1.57,0,0]],[G.tor(.62,.035,4,18),CY,[0,.62,0],[1.57,0,0],1,1]]);
 m.add('pl',pil(-1),[-1.02,.5,0],{to:[-1.05,.35,.1],r:[.2,0,1.35],t:.15});m.add('pr',pil(1),[1.02,.5,0],{to:[1.05,.35,-.1],r:[-.3,.2,-1.3],t:.3});
 m.add('beam',[[G.box(2.5,.3,.36),IRON,[0,3.02,0]],[G.box(2.2,.1,.44),SNOW,[0,3.2,0]],[G.oct(.2),CY,[0,3.02,.22],[0,0,0],[1,1.3,.6],1]],[0,3,0],{to:[.2,.9,.7],r:[.4,.3,.35],t:.1});
 m.add('bell',[[G.lathe([[.02,0],[.2,-.02],[.34,-.14],[.4,-.42],[.46,-.85],[.6,-1.16],[.74,-1.3],[.7,-1.36],[.5,-1.2],[.02,-1.1]].reverse(),14),VIO,[0,2.78,0]],[G.tor(.715,.055,6,18),CY,[0,1.47,0],[1.57,0,0],1,1],[G.tor(.45,.04,5,16),VIO2,[0,2.1,0],[1.57,0,0]],[G.tor(.13,.045,5,10),IRON,[0,2.84,0]],[G.sph(.17,8,6),PALE,[0,1.42,0],[0,0,0],1,1]],[0,2.85,0],{to:[-.15,.98,1.25],r:[1.5,0,.5],t:0,up:.25,d:.6});
 await bake(m,{h:3.6,mz:1.7,fall:[0,1.4],hit:{attack:.45},clips:(c,q)=>{c('idle',4,[['bell','rotation',(t,u)=>q(Math.sin(u*Math.PI*2)*.07,0,Math.sin(u*Math.PI*4)*.02)]]);c('attack',1.6,[['bell','rotation',t=>q(t<.3?-.62*Math.sin(t/.3*1.57):Math.cos((t-.3)*7.2)*-.62*Math.exp(-(t-.3)*2.3)*(1-Math.max(0,(t-1.3)/.3)),0,0)]]);}});}
/* 보급 창고: 상자 더미와 금빛 표식 */
{const m=new M('eb_store'),cr=(s,c=WOOD)=>{const o=[[G.box(s,s,s),c,[0,s/2,0]]];for(const y of [.09,s-.09])o.push([G.box(s+.05,.14,s+.05),WOOD2,[0,y,0]]);for(const [x,z] of [[1,1],[1,-1],[-1,1],[-1,-1]])o.push([G.box(.13,s,.13),WOOD2,[x*(s/2-.03),s/2,z*(s/2-.03)]]);return o;},mv=(L,p,ry)=>L.map(([g,c,q,r,s,e])=>{const v=new T.Vector3(...q).applyAxisAngle(new T.Vector3(0,1,0),ry);return [g,c,[v.x+p[0],v.y+p[1],v.z+p[2]],[r?r[0]:0,(r?r[1]:0)+ry,r?r[2]:0],s,e];});
 const coin=[[G.cyl(.23,.23,.09,14),GOLD,[0,.5,.53],[1.57,0,0]],[G.cyl(.14,.14,.11,12),'#fff0bd',[0,.5,.535],[1.57,0,0]]];
 m.add('base',[[G.cyl(1.35,1.5,.14,9),NAVY,[0,.07,0]],[G.tor(1.32,.12,5,12),SNOW,[0,.1,0],[1.57,0,0]]]);
 m.add('c1',mv([...cr(1),...coin],[-.55,.14,.1],.22),[-.55,.14,.1],{to:[-.75,.16,.25],r:[0,.3,.35],t:.1,d:.4});m.add('c2',mv([...cr(.92,'#7a7fae')],[.55,.14,-.15],-.18),[.55,.14,-.15],{to:[.95,.2,-.2],r:[0,-.4,-.6],t:.2,d:.4});
 m.add('c3',mv([...cr(.8),...coin.map(q=>[q[0],q[1],[0,.4,.43],q[3]])],[-.02,1.12,0],.05),[0,1.12,0],{to:[.2,.16,1.15],r:[1.4,.4,.3],t:0,up:.35,d:.6});
 m.add('tarp',[[G.cone(.72,.42,4),VIO,[-.02,2.1,0],[0,.83,0]],[G.box(.9,.07,.9),VIO2,[-.02,1.93,0],[0,.05,0]],snowcap(-.02,2.2,0,.26,.5)],[0,1.93,0],{to:[-.9,.55,.9],r:[.4,.3,.9],t:.05,up:.5,d:.7});
 m.add('sack',[[G.sph(.3,8,6),'#a9b2dd',[.35,.4,.75],[0,0,0],[1,1.05,.9]],[G.cone(.13,.22,6),'#a9b2dd',[.35,.76,.75]],[G.tor(.09,.035,5,8),GOLD,[.35,.67,.75],[1.57,0,0]]],[.35,.14,.75],{to:[.6,.14,1.2],r:[.9,0,-.4],t:.15,d:.4});
 await bake(m,{h:2.4,clips:(c,q,N)=>still(c,{tarp:N.tarp})});}
/* 포로 우리: 창살 안에 우리 편 목도리 깃발 */
{const m=new M('eb_cage'),bars=[];for(let i=0;i<10;i++){const a=i/10*Math.PI*2+.31;bars.push([G.cyl(.055,.055,1.55,5),IRON,[Math.cos(a)*.86,1.05,Math.sin(a)*.86]]);}
 m.add('base',[[G.cyl(1.05,1.2,.3,10),NAVY,[0,.15,0]],[G.tor(1.08,.1,5,14),SNOW,[0,.28,0],[1.57,0,0]],[G.cyl(.7,.75,.12,8),'#c9a36b',[0,.35,0]]]);
 m.add('bars',[...bars.filter((_,i)=>i%2),[G.tor(.86,.07,5,16),IRON,[0,1.05,0],[1.57,0,0]]],[0,.3,0],{to:[-.5,.25,-.3],r:[-.35,.2,.9],t:.1});m.add('bars2',bars.filter((_,i)=>!(i%2)),[0,.3,0],{to:[.45,.25,.1],r:[.3,-.3,-.85],t:.2});
 m.add('roof',[[G.cone(1.06,.62,10),NAVY2,[0,2.14,0]],[G.tor(.95,.09,5,16),IRON,[0,1.85,0],[1.57,0,0]],[G.sph(.75,10,5,0,6.3,0,1.5),SNOW,[0,2.12,0],[0,0,0],[1,.42,1]],[G.tor(.14,.04,5,10),IRON,[0,2.62,0]]],[0,1.85,0],{to:[.55,.45,1.1],r:[1.1,.2,.4],t:0,up:.3,d:.65});
 m.add('lock',[[G.box(.34,.36,.16),GOLD,[0,1.05,.95]],[G.tor(.12,.035,5,10),IRON,[0,1.26,.95]],[G.box(.06,.13,.03),NAVY,[0,1.03,1.04]]],[0,1.05,.95],{to:[.1,.2,1.5],r:[1.4,.5,0],t:0,d:.5});
 m.add('flag',[[G.cyl(.035,.035,1.15,5),'#c9a36b',[0,.95,0]],[G.box(.52,.3,.05),WARM,[.27,1.34,0]],[G.box(.52,.07,.06),'#fff0d8',[.27,1.27,0]],[G.sph(.2,8,6),'#fff0d8',[0,.52,0],[0,0,0],[1.3,.8,1.3]]],[0,.4,0]);
 await bake(m,{h:2.7,clips:(c,q)=>c('idle',4,[['flag','rotation',(t,u)=>q(0,Math.sin(u*Math.PI*2)*.25,Math.sin(u*Math.PI*4)*.04)]])});}
/* 서리 제단 */
{const m=new M('eb_altar');m.add('base',[[G.cyl(1.25,1.42,.3,6),NAVY,[0,.15,0]],[G.cyl(.95,1.1,.3,6),NAVY2,[0,.45,0],[0,.52,0]],[G.tor(1.25,.1,5,12),SNOW,[0,.31,0],[1.57,0,0]],[G.tor(.72,.04,4,18),VIO2,[0,.62,0],[1.57,0,0],1,1]]);
 for(let i=0;i<4;i++){const a=i*Math.PI/2+.78,x=Math.cos(a)*1.02,z=Math.sin(a)*1.02;m.add('h'+i,[[G.cone(.22,1.25,5),i%2?ICE2:NAVY2,[x,.95,z],[Math.sin(a)*-.22,0,Math.cos(a)*.22]],[G.cone(.1,.5,5),VIO2,[x*.98,1.52,z*.98],[Math.sin(a)*-.22,0,Math.cos(a)*.22],1,1]],[x,.4,z],{to:[x*1.35,.2,z*1.35],r:[Math.sin(a)*1.3,0,-Math.cos(a)*1.3],t:.2+i*.06});}
 m.add('gem',[[G.oct(.5),VIO,[0,1.95,0],[0,0,0],[.85,1.75,.85],1],[G.oct(.24),PALE,[0,1.95,0],[0,.7,0],[.9,3,.9],1]],[0,1.95,0],{to:[.35,.75,.95],r:[1.2,.4,.7],t:0,up:.3,d:.6});
 m.add('ring',[0,1,2].map(i=>{const a=i*2.094;return [G.oct(.15),CY,[Math.cos(a)*.82,1.9,Math.sin(a)*.82],[0,a,0],[.8,1.5,.8],1];}),[0,1.9,0],{to:[0,.2,.2],r:[.1,1.5,.05],t:.05});
 await bake(m,{h:3,mz:1.95,clips:(c,q)=>c('idle',4,[['gem','translation',(t,u)=>[0,1.95+Math.sin(u*6.283)*.1,0]],['gem','rotation',(t,u)=>q(0,u*Math.PI/2,0)],['ring','rotation',(t,u)=>q(0,-u*2.0944,0)]])});}
/* 얼음 화약고: 통 셋과 심지 수정 */
{const m=new M('eb_keg'),bar=[[G.lathe([[.02,0],[.36,0],[.46,.3],[.48,.5],[.46,.7],[.36,1],[.02,1]],12),'#4b6fc4',[0,0,0]],[G.tor(.425,.05,5,14),NAVY,[0,.2,0],[1.57,0,0]],[G.tor(.425,.05,5,14),NAVY,[0,.8,0],[1.57,0,0]],[G.tor(.485,.05,5,14),CY,[0,.5,0],[1.57,0,0],1,1],[G.cyl(.3,.3,.03,10),PALE,[0,1.01,0]]],mv=(p)=>bar.map(([g,c,q,r,s,e])=>[g,c,q.map((v,i)=>v+p[i]),r,s,e]);
 m.add('base',[[G.box(2.2,.16,1.5),WOOD2,[0,.2,0]],[G.box(2.5,.12,.2),IRON,[0,.07,.55]],[G.box(2.5,.12,.2),IRON,[0,.07,-.55]],[G.tor(1.1,.1,5,12),SNOW,[0,.26,0],[1.57,0,0],[1,.68,1]]]);
 m.add('b1',mv([-.52,.28,.02]),[-.52,.28,0],{to:[-1.25,.45,.3],r:[1.3,0,.9],t:0,up:.7,d:.5});m.add('b2',mv([.52,.28,-.02]),[.52,.28,0],{to:[1.3,.45,-.2],r:[-1.1,.3,-1],t:0,up:.8,d:.5});m.add('b3',mv([0,1.28,0]),[0,1.28,0],{to:[.15,.45,1.4],r:[1.5,.2,2.2],t:0,up:1.4,d:.65});
 m.add('fuse',[[G.oct(.2),'#bff8ff',[0,2.5,0],[0,0,0],[.8,1.5,.8],1],[G.cone(.1,.3,5),IRON,[0,2.34,0]]],[0,2.3,0],{to:[-.4,.2,1.1],r:[1.5,0,1],t:0,up:1.2,d:.7});
 await bake(m,{h:2.7,clips:(c,q)=>c('idle',4,[['fuse','rotation',(t,u)=>q(0,u*Math.PI/2,0)]])});}
