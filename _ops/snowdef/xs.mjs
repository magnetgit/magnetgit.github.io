// 눈고개 수비대: 그래픽 가속이 꺼진 컴퓨터용 아주 가벼운 판(_xs)을 게임에 들어 있는 모델에서 만든다. 준비는 import.mjs 와 같음
// 쓰기: node xs.mjs <저장소 assets/snowdef 폴더> [이름 앞글자 …]     import.mjs 로 모델을 바꾼 뒤 그 이름으로 한 번 더 돌린다
import fs from 'fs';import {NodeIO,PropertyType} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {dedup,prune,meshopt,textureCompress,weld} from '@gltf-transform/functions';
import {MeshoptDecoder,MeshoptEncoder,MeshoptSimplifier as S} from 'meshoptimizer';import sharp from 'sharp';
const [out,...only]=process.argv.slice(2);await MeshoptDecoder.ready;await MeshoptEncoder.ready;await S.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const W=+(process.env.W||3);const LF=out+'/3d/list.json',L=JSON.parse(fs.readFileSync(LF));
const goal=n=>/^mb_(imp|hare)/.test(n)?1000:/^mb_yeti/.test(n)?2400:/^mb_/.test(n)?1700:/^tw_(log|flame)/.test(n)?0:/^tw_/.test(n)?2200:/^hr_/.test(n)?3000:n==='eb_citadel'?3600:/^eb_/.test(n)?1800:n==='ob_base'?6400:/^ob_/.test(n)?3600:0;
for(const n of Object.keys(L.models)){
  const g=goal(n),b=L.models[n];if(!g||/_(lo|xs)$/.test(n)||b.tmp||only.length&&!only.some(o=>n.startsWith(o)))continue;
  const doc=await io.read(out+'/3d/'+n+'.glb');await doc.transform(dedup({propertyTypes:[PropertyType.ACCESSOR]}),weld());
  const P=[];for(const m of doc.getRoot().listMeshes())for(const p of m.listPrimitives())P.push(p);
  const all=P.reduce((a,p)=>a+p.getIndices().getCount()/3,0);let t=0;S.useExperimentalFeatures=true;
  for(const p of P){const ix=p.getIndices(),pos=p.getAttribute('POSITION'),nV=pos.getCount(),v=new Float32Array(nV*3),e=[];for(let i=0;i<nV;i++){pos.getElement(i,e);v.set(e,i*3);}
    const I=Uint32Array.from(ix.getArray()),want=Math.max(3,Math.round(I.length/3*g/all)*3),uv=p.getAttribute('TEXCOORD_0'),A=new Float32Array(nV*2);
    if(uv)for(let i=0;i<nV;i++){uv.getElement(i,e);A[i*2]=e[0];A[i*2+1]=e[1];}   /* 그림이 어긋나지 않게 그림 자리도 함께 지킴 */
    const [R]=S.simplifyWithAttributes(I,v,3,A,2,[W,W],null,want,1,['Permissive']);
    p.setIndices(doc.createAccessor().setType('SCALAR').setBuffer(doc.getRoot().listBuffers()[0]).setArray(nV>65535?R:Uint16Array.from(R)));t+=R.length/3;}
  await doc.transform(prune({keepLeaves:true,keepAttributes:true}),textureCompress({encoder:sharp,targetFormat:'webp',resize:[256,256],quality:82}),meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:14,quantizeNormal:10}));
  const bin=await io.writeBinary(doc),old=L.models[n+'_xs'];fs.writeFileSync(out+'/3d/'+n+'_xs.glb',bin);
  L.models[n+'_xs']={...b,tri:Math.round(t),kb:Math.round(bin.length/1024),r:(old&&old.r||0)+1};console.log(n+'_xs',all+' → '+Math.round(t)+'면',L.models[n+'_xs'].kb+'KB');
}
fs.writeFileSync(LF,JSON.stringify(L));
