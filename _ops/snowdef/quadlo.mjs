// 눈고개 수비대: 네 방향 장치(quad.mjs)의 가벼운 판. 각진 모델은 면을 줄이면 찢어지므로, 떨어져 있는 조각(못, 밧줄, 눈 부스러기)을 크기에 비해 면이 많은 것부터 뺀다
// 쓰기: node quadlo.mjs <import.mjs 가 넣은 폴더(3d/list.json 이 있는 곳)>
import fs from 'fs';import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {prune,meshopt} from '@gltf-transform/functions';
import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';
const out=process.argv[2];await MeshoptDecoder.ready;await MeshoptEncoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const LF=out+'/3d/list.json',L=JSON.parse(fs.readFileSync(LF)),GOAL={tw_log:[7000,4600],tw_log_up:[11500,7500],tw_flame:[6200,6200],tw_flame_up:[9800,9800]};
for(const n in GOAL)for(const [i,x] of ['_lo','_xs'].entries()){
  const doc=await io.read(out+'/3d/'+n+'.glb'),C=[];let all=0;
  for(const m of doc.getRoot().listMeshes())for(const p of m.listPrimitives()){
    const A=p.getAttribute('POSITION'),I=[...p.getIndices().getArray()],id=new Map(),up=[],v=[],f=a=>{while(up[a]!==a)a=up[a]=up[up[a]];return a;};all+=I.length/3;
    const key=[];for(let q=0;q<A.getCount();q++){const e=A.getElement(q,[]);v.push(e);const k=e.map(z=>z.toFixed(4)).join();if(!id.has(k)){id.set(k,up.length);up.push(up.length);}key.push(id.get(k));}
    for(let q=0;q<I.length;q+=3){const a=f(key[I[q]]);up[f(key[I[q+1]])]=a;up[f(key[I[q+2]])]=f(a);}
    const G=new Map();for(let q=0;q<I.length;q+=3){const r=f(key[I[q]]);let g=G.get(r);if(!g)G.set(r,g={p,t:[],lo:[1e9,1e9,1e9],hi:[-1e9,-1e9,-1e9]});g.t.push(I[q],I[q+1],I[q+2]);for(let e=0;e<3;e++)for(let z=0;z<3;z++){const u=v[I[q+e]][z];g.lo[z]=Math.min(g.lo[z],u);g.hi[z]=Math.max(g.hi[z],u);}}
    for(const g of G.values()){const d=[0,1,2].map(z=>g.hi[z]-g.lo[z]).sort((a,b)=>b-a);g.d=d[0]*d[1]/g.t.length*(d[0]>.3?3:1)*(/flame/.test(n)&&g.t.length>900?1e3:1);g.mid=(g.lo[2]+g.hi[2])/2;C.push(g);}}
  /* 같은 크기의 조각은 한꺼번에(한 줄의 못이 반만 남지 않게) */
  C.sort((a,b)=>a.d-b.d);let t=all,k=0,last=0;while(k<C.length&&t>GOAL[n][i]){last=C[k].d;while(k<C.length&&C[k].d<=last*1.03){t-=C[k].t.length/3;k++;}}
  const keep=new Map();for(const g of C.slice(k)){if(!keep.has(g.p))keep.set(g.p,[]);keep.get(g.p).push(...g.t);}
  for(const m of doc.getRoot().listMeshes())for(const p of m.listPrimitives()){const a=keep.get(p);if(!a){m.removePrimitive(p);p.dispose();continue;}p.setIndices(doc.createAccessor().setType('SCALAR').setBuffer(doc.getRoot().listBuffers()[0]).setArray(new Uint32Array(a)));}
  await doc.transform(prune({keepLeaves:true}),d=>{for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives()){const I=p.getIndices().getArray(),u=[...new Set(I)],mp=new Map(u.map((q,j)=>[q,j]));p.setIndices(d.createAccessor().setType('SCALAR').setBuffer(d.getRoot().listBuffers()[0]).setArray(new (u.length>65535?Uint32Array:Uint16Array)(Array.from(I,q=>mp.get(q)))));
    for(const s of p.listSemantics()){const a=p.getAttribute(s),z=a.getElementSize(),o=a.getArray(),b=new o.constructor(u.length*z);u.forEach((q,j)=>{for(let e=0;e<z;e++)b[j*z+e]=o[q*z+e];});p.setAttribute(s,d.createAccessor().setType(a.getType()).setNormalized(a.getNormalized()).setBuffer(d.getRoot().listBuffers()[0]).setArray(b));}}},prune({keepLeaves:true}),meshopt({encoder:MeshoptEncoder,level:'medium'}));
  const bin=await io.writeBinary(doc);fs.writeFileSync(out+'/3d/'+n+x+'.glb',bin);L.models[n+x]={...L.models[n],tri:Math.round(t),kb:Math.round(bin.length/1024),r:1};console.log(n+x,all+' → '+t,'뺀 조각',k+'/'+C.length,'남은 가장 작은',C[k].d.toFixed(5),L.models[n+x].kb+'KB');}
fs.writeFileSync(LF,JSON.stringify(L));
