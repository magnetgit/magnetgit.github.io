// 눈고개 수비대: 그래픽 가속이 꺼진 컴퓨터용 아주 가벼운 판(_xs)을 게임에 들어 있는 모델에서 만든다. 준비는 import.mjs 와 같음
// 쓰기: node xs.mjs <저장소 assets/snowdef 폴더> [이름 앞글자 …]     import.mjs 로 모델을 바꾼 뒤 그 이름으로 한 번 더 돌린다
import fs from 'fs';import {NodeIO,PropertyType} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {dedup,prune,meshopt,textureCompress,weld} from '@gltf-transform/functions';
import {MeshoptDecoder,MeshoptEncoder,MeshoptSimplifier as S} from 'meshoptimizer';import sharp from 'sharp';import {foldFingers} from './hand.mjs';
const [out,...only]=process.argv.slice(2);await MeshoptDecoder.ready;await MeshoptEncoder.ready;await S.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
/* LO=6000 처럼 주면 _xs 대신 휴대폰용 가벼운 판(_lo)을 그 면 수로 만듦(각진 모델이라 import.mjs 가 못 줄인 것): 결 그림을 남기고 그림은 512 */
const LO=+(process.env.LO||0),X=LO?'_lo':'_xs';
const W=+(process.env.W||3);const LF=out+'/3d/list.json',L=JSON.parse(fs.readFileSync(LF));
const goal=n=>/^mb_(imp|hare)/.test(n)?1000:/^mb_yeti/.test(n)?2400:/^mb_/.test(n)?1700:/^tw_(log|flame)/.test(n)?0:/^tw_(tigd|mdrg)/.test(n)?6500:/^tw_(sabr|hyun|phnx)/.test(n)?9000:/^tw_(peng|squ_a$|racc$)/.test(n)?3300:/^tw_/.test(n)?2200:/^hr_/.test(n)?5500:/^vh_/.test(n)?2200:n==='eb_citadel'?3600:/^eb_/.test(n)?1800:n==='ob_base'?6400:/^ob_/.test(n)?3600:0;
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
/* 망토처럼 겉감과 안감이 얇게 맞붙은 곳은 면을 줄이면 안감이 겉으로 비침 → 줄이기 전에 두 겹을 조금 벌려 둠 */
const THIN=/^tw_peng(_a)?$/;
function part(v,N){
  const n=v.length/3,lo=[1/0,1/0,1/0],hi=[-1/0,-1/0,-1/0];for(let i=0;i<v.length;i++){lo[i%3]=Math.min(lo[i%3],v[i]);hi[i%3]=Math.max(hi[i%3],v[i]);}
  const H=Math.max(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2]),r=H*.022,d=H*.013,G=new Map(),c=i=>[0,1,2].map(q=>Math.floor((v[i*3+q]-lo[q])/r)),o=new Float32Array(v);let k=0;
  for(let i=0;i<n;i++){const s=c(i).join();G.has(s)?G.get(s).push(i):G.set(s,[i]);}
  for(let i=0;i<n;i++){const [x,y,z]=c(i);let hit=false;
    for(let a=-1;a<2&&!hit;a++)for(let b=-1;b<2&&!hit;b++)for(let e=-1;e<2&&!hit;e++)for(const j of G.get([x+a,y+b,z+e].join())||[]){
      if(N[i*3]*N[j*3]+N[i*3+1]*N[j*3+1]+N[i*3+2]*N[j*3+2]>-.7)continue;let s=0,w=0;for(let q=0;q<3;q++){const u=v[j*3+q]-v[i*3+q];s+=u*u;w+=u*N[i*3+q];}
      if(s<r*r&&w<=0){hit=true;break;}}   /* 반대쪽 겹이 등 뒤에 있을 때만 */
    if(hit){k++;for(let q=0;q<3;q++)o[i*3+q]+=N[i*3+q]*d;}}
  return [o,k];}
for(const n of Object.keys(L.models)){
  const g=LO||goal(n),b=L.models[n];if(!g||/_(lo|xs)$/.test(n)||b.tmp||only.length&&!only.some(o=>o.endsWith('=')?n+'='===o:n.startsWith(o)))continue;
  const doc=await io.read(out+'/3d/'+n+'.glb');foldFingers(doc);await doc.transform(dedup({propertyTypes:[PropertyType.ACCESSOR]}),weld());
  const P=[];for(const m of doc.getRoot().listMeshes())for(const p of m.listPrimitives())P.push(p);
  const all=P.reduce((a,p)=>a+p.getIndices().getCount()/3,0);let t=0;S.useExperimentalFeatures=true;
  for(const p of P){const ix=p.getIndices();if(ix.getCount()<=120){t+=ix.getCount()/3;continue;}   /* 화살촉처럼 아주 작은 조각은 줄이면 통째로 사라져 그대로 둠 */
    const pos=p.getAttribute('POSITION'),nV=pos.getCount(),v=new Float32Array(nV*3),e=[];for(let i=0;i<nV;i++){pos.getElement(i,e);v.set(e,i*3);}
    if(THIN.test(n)&&p.getMaterial().getName()==='body'){const a=p.getAttribute('NORMAL'),N=new Float32Array(nV*3);for(let i=0;i<nV;i++){a.getElement(i,e);N.set(e,i*3);}const [o,k]=part(v,N);v.set(o);p.setAttribute('POSITION',acc(doc,'VEC3',o));console.log(n,'얇은 겹 벌림',k+'/'+nV);}
    if(n==='tw_peng_a'&&p.getMaterial().getName()==='head2'&&!p.listTargets().length){let lo=1/0,hi=-1/0;for(let i=0;i<nV;i++){lo=Math.min(lo,v[i*3+2]);hi=Math.max(hi,v[i*3+2]);}   /* 두건에 가려진 뒤통수는 뺌(두건을 뚫고 비침) */
      const o=ix.getArray(),q=[],c=lo+(hi-lo)*.6;for(let i=0;i<o.length;i+=3)if((v[o[i]*3+2]+v[o[i+1]*3+2]+v[o[i+2]*3+2])/3>c)q.push(o[i],o[i+1],o[i+2]);ix.setArray(Uint16Array.from(q));}
    const I=Uint32Array.from(ix.getArray()),want=Math.max(3,Math.round(I.length/3*g/all)*3),uv=p.getAttribute('TEXCOORD_0'),A=new Float32Array(nV*2);
    if(uv)for(let i=0;i<nV;i++){uv.getElement(i,e);A[i*2]=e[0];A[i*2+1]=e[1];}   /* 그림이 어긋나지 않게 그림 자리도 함께 지킴 */
    const [R]=S.simplifyWithAttributes(I,v,3,A,2,[W,W],null,want,1,['Permissive']);
    if(uv)flat(doc,p,R,v,A);else p.setIndices(acc(doc,'SCALAR',R));t+=R.length/3;}
  if(!LO)for(const m of doc.getRoot().listMaterials()){if(m.getMetallicRoughnessTexture())m.setMetallicFactor(0);m.setNormalTexture(null).setMetallicRoughnessTexture(null).setOcclusionTexture(null);}   /* 결 그림은 아주 가벼운 판에서 뺌 */
  await doc.transform(prune({keepLeaves:true,keepAttributes:true}),textureCompress({encoder:sharp,targetFormat:'webp',resize:LO?[512,512]:[256,256],quality:82}),meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:14,quantizeNormal:10}));
  const bin=await io.writeBinary(doc),old=L.models[n+X];fs.writeFileSync(out+'/3d/'+n+X+'.glb',bin);
  L.models[n+X]={...b,tri:Math.round(t),kb:Math.round(bin.length/1024),r:(old&&old.r||0)+1};console.log(n+X,all+' → '+Math.round(t)+'면',L.models[n+X].kb+'KB');
}
fs.writeFileSync(LF,JSON.stringify(L));
