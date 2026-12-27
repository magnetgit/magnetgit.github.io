// 눈고개 수비대: 그래픽 가속이 꺼진 컴퓨터용 아주 가벼운 판(_xs)을 게임에 들어 있는 모델에서 만든다. 준비는 import.mjs 와 같음
// 쓰기: node xs.mjs <저장소 assets/snowdef 폴더> [이름 앞글자 …]     import.mjs 로 모델을 바꾼 뒤 그 이름으로 한 번 더 돌린다
import fs from 'fs';import {NodeIO,PropertyType} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {dedup,prune,meshopt,textureCompress,weld} from '@gltf-transform/functions';
import {MeshoptDecoder,MeshoptEncoder,MeshoptSimplifier as S} from 'meshoptimizer';import sharp from 'sharp';import {foldFingers} from './hand.mjs';
const [out,...only]=process.argv.slice(2);await MeshoptDecoder.ready;await MeshoptEncoder.ready;await S.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const W=+(process.env.W||3);const LF=out+'/3d/list.json',L=JSON.parse(fs.readFileSync(LF));
const goal=n=>/^mb_(imp|hare)/.test(n)?1000:/^mb_yeti/.test(n)?2400:/^mb_/.test(n)?1700:/^tw_(log|flame)/.test(n)?0:/^tw_(tigd|mdrg)/.test(n)?6500:/^tw_(sabr|hyun|phnx)/.test(n)?9000:/^tw_/.test(n)?2200:/^hr_/.test(n)?5500:/^vh_/.test(n)?2200:n==='eb_citadel'?3600:/^eb_/.test(n)?1800:n==='ob_base'?6400:/^ob_/.test(n)?3600:0;
const acc=(doc,type,a)=>doc.createAccessor().setType(type).setBuffer(doc.getRoot().listBuffers()[0]).setArray(a);
/* 면을 많이 줄이면 그림의 서로 다른 조각에 걸친 면이 생겨 줄무늬로 늘어남 → 그런 면은 꼭짓점을 따로 떼어 한 가지 색(첫 꼭짓점의 색)으로 칠함 */
function flat(doc,p,R,v,A){
  const len=(a,i,j,k)=>{let s=0;for(let q=0;q<k;q++)s+=(a[i*k+q]-a[j*k+q])**2;return Math.sqrt(s);},T=[];
  for(let i=0;i<R.length;i+=3){let m=0;for(const [x,y] of [[0,1],[1,2],[2,0]])m=Math.max(m,len(A,R[i+x],R[i+y],2)/(len(v,R[i+x],R[i+y],3)+1e-3));T.push(m);}
  const md=[...T].sort((a,b)=>a-b)[T.length>>1],bad=T.map(x=>x>md*+(process.env.F||1.6)),src=[],own=[];let nV=v.length/3;
  for(let i=0;i<R.length;i+=3)if(bad[i/3]){const u=R[i];for(let q=0;q<3;q++){src.push(R[i+q]);own.push(u);R[i+q]=nV++;}}
  const grow=(a,uv)=>{const k=a.getElementSize(),o=a.getArray(),d=new o.constructor(o.length+src.length*k);d.set(o);src.forEach((x,i)=>{const w=uv?own[i]:x;for(let q=0;q<k;q++)d[o.length+i*k+q]=o[w*k+q];});return acc(doc,a.getType(),d).setNormalized(a.getNormalized());};
  for(const n of p.listSemantics())p.setAttribute(n,grow(p.getAttribute(n),/^TEXCOORD/.test(n)));
  for(const t of p.listTargets())for(const n of t.listSemantics())t.setAttribute(n,grow(t.getAttribute(n)));
  p.setIndices(acc(doc,'SCALAR',nV>65535?R:Uint16Array.from(R)));
}
for(const n of Object.keys(L.models)){
  const g=goal(n),b=L.models[n];if(!g||/_(lo|xs)$/.test(n)||b.tmp||only.length&&!only.some(o=>n.startsWith(o)))continue;
  const doc=await io.read(out+'/3d/'+n+'.glb');foldFingers(doc);await doc.transform(dedup({propertyTypes:[PropertyType.ACCESSOR]}),weld());
  const P=[];for(const m of doc.getRoot().listMeshes())for(const p of m.listPrimitives())P.push(p);
  const all=P.reduce((a,p)=>a+p.getIndices().getCount()/3,0);let t=0;S.useExperimentalFeatures=true;
  for(const p of P){const ix=p.getIndices(),pos=p.getAttribute('POSITION'),nV=pos.getCount(),v=new Float32Array(nV*3),e=[];for(let i=0;i<nV;i++){pos.getElement(i,e);v.set(e,i*3);}
    const I=Uint32Array.from(ix.getArray()),want=Math.max(3,Math.round(I.length/3*g/all)*3),uv=p.getAttribute('TEXCOORD_0'),A=new Float32Array(nV*2);
    if(uv)for(let i=0;i<nV;i++){uv.getElement(i,e);A[i*2]=e[0];A[i*2+1]=e[1];}   /* 그림이 어긋나지 않게 그림 자리도 함께 지킴 */
    const [R]=S.simplifyWithAttributes(I,v,3,A,2,[W,W],null,want,1,['Permissive']);
    if(uv)flat(doc,p,R,v,A);else p.setIndices(acc(doc,'SCALAR',R));t+=R.length/3;}
  for(const m of doc.getRoot().listMaterials()){if(m.getMetallicRoughnessTexture())m.setMetallicFactor(0);m.setNormalTexture(null).setMetallicRoughnessTexture(null).setOcclusionTexture(null);}   /* 결 그림은 아주 가벼운 판에서 뺌 */
  await doc.transform(prune({keepLeaves:true,keepAttributes:true}),textureCompress({encoder:sharp,targetFormat:'webp',resize:[256,256],quality:82}),meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:14,quantizeNormal:10}));
  const bin=await io.writeBinary(doc),old=L.models[n+'_xs'];fs.writeFileSync(out+'/3d/'+n+'_xs.glb',bin);
  L.models[n+'_xs']={...b,tri:Math.round(t),kb:Math.round(bin.length/1024),r:(old&&old.r||0)+1};console.log(n+'_xs',all+' → '+Math.round(t)+'면',L.models[n+'_xs'].kb+'KB');
}
fs.writeFileSync(LF,JSON.stringify(L));
