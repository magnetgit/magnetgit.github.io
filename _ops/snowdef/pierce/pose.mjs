// node pose.mjs <모델.glb> <나올.bin> : 모든 동작을 초당 30장으로 세운 겉면 점(주인공은 달리며 쏘는 섞인 자세도)
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptDecoder} from 'meshoptimizer';import * as T from 'three';import fs from 'fs';
await MeshoptDecoder.ready;const [,,f,out]=process.argv;
const r=(await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder}).read(f)).getRoot();
const M=new Map(),bone={};const mk=n=>{const o=new T.Object3D();o.name=n.getName();o.position.fromArray(n.getTranslation());o.quaternion.fromArray(n.getRotation());o.scale.fromArray(n.getScale());M.set(n,o);bone[o.name]=o;n.listChildren().forEach(c=>o.add(mk(c)));return o;};
const root=new T.Object3D();r.listScenes()[0].listChildren().forEach(n=>root.add(mk(n)));
const rest=[...M.values()].map(o=>[o,o.position.clone(),o.quaternion.clone(),o.scale.clone()]);
const V=[],F=[],names=[];const id=n=>{let i=names.indexOf(n);if(i<0){names.push(n);i=names.length-1;}return i;};
for(const n of r.listNodes()){const m=n.getMesh();if(!m)continue;const sk=n.getSkin(),J=sk.listJoints().map(j=>M.get(j)),ib=sk.getInverseBindMatrices(),IB=J.map((_,i)=>new T.Matrix4().fromArray(ib.getElement(i,[])));
 for(const p of m.listPrimitives()){const P=p.getAttribute('POSITION'),A=p.getAttribute('JOINTS_0'),W=p.getAttribute('WEIGHTS_0'),I=p.getIndices(),key=new Map(),mp=[];
  for(let i=0;i<P.getCount();i++){const q=P.getElement(i,[]),j=A.getElement(i,[]),w=W.getElement(i,[]);let b=0;for(let k=1;k<4;k++)if(w[k]>w[b])b=k;const kk=q.map(x=>x.toFixed(4)).join()+'|'+J[j[b]].name;if(!key.has(kk)){key.set(kk,V.length);V.push({q:new T.Vector3(...q),j:j.map(x=>J[x]),ib:j.map(x=>IB[x]),w,b:id(J[j[b]].name)});}mp.push(key.get(kk));}
  const c=I?I.getCount():P.getCount();for(let i=0;i<c;i+=3){const t=[0,1,2].map(k=>mp[I?I.getScalar(i+k):i+k]);if(t[0]!==t[1]&&t[1]!==t[2]&&t[0]!==t[2])F.push(t);}}}
// 위팔은 팔꿈치 쪽 절반만 잼
const bindW=(n)=>{for(const v of V)for(let k=0;k<4;k++)if(v.j[k]===bone[n]&&v.w[k]>0)return v.ib[k].clone().invert();return null;};
const up={};for(const s of ['L','R']){const a=bindW('uarm.'+s),b=bindW('farm.'+s);if(a&&b){const p=new T.Vector3().setFromMatrixPosition(a),e=new T.Vector3().setFromMatrixPosition(b).sub(p);up[id('uarm.'+s)]=[p,e];}}
const u=V.map(v=>{const q=up[v.b];if(!q)return 1;return v.q.clone().sub(q[0]).dot(q[1])/q[1].lengthSq();});
const clips={};for(const a of r.listAnimations()){const tr=[];let D=0,mi=1/30;for(const c of a.listChannels()){const t=c.getSampler().getInput().getArray(),v=c.getSampler().getOutput(),pa=c.getTargetPath();const n=M.get(c.getTargetNode());if(!n||pa==='weights')continue;const arr=[];for(let i=0;i<v.getCount();i++)arr.push(...v.getElement(i,[]));const C=pa==='rotation'?T.QuaternionLinearInterpolant:T.LinearInterpolant;tr.push([n,pa==='rotation'?'quaternion':pa==='translation'?'position':'scale',new C(Float32Array.from(t),Float32Array.from(arr),pa==='rotation'?4:3)]);D=Math.max(D,t.at(-1));}clips[a.getName()]={tr,D};}
const LEG=/^(hips|thigh|shin|foot|toe)/;const set=(c,t,g)=>{for(const [n,p,I] of c.tr)if(!g||g(n.name))n[p].fromArray(I.evaluate(t));};
const reset=()=>rest.forEach(([o,p,q,s])=>{o.position.copy(p);o.quaternion.copy(q);o.scale.copy(s);});
const fr=[],buf=[];const mt=new T.Matrix4(),x=new T.Vector3(),y=new T.Vector3();
const SC=Math.cbrt(Math.abs(V[0].ib[0].determinant()));   /* 눌러 담은 자리 → 미터 */
const emit=(n,t,bind)=>{root.updateMatrixWorld(true);const a=new Float32Array(V.length*3);V.forEach((v,i)=>{if(bind){y.copy(v.q).multiplyScalar(SC);}else{y.set(0,0,0);for(let k=0;k<4;k++)if(v.w[k]>0){x.copy(v.q).applyMatrix4(v.ib[k]).applyMatrix4(v.j[k].matrixWorld);y.addScaledVector(x,v.w[k]);}}y.toArray(a,i*3);});fr.push([n,+t.toFixed(3)]);buf.push(Buffer.from(a.buffer));};
emit('bind',0,true);
for(const n in clips){const c=clips[n],N=Math.round(c.D*30);for(let i=0;i<=N;i++){reset();set(c,i/30);emit(n,i/30);}}
if(/hr_/.test(f)&&clips.move&&clips.attack){const c=clips.attack,N=Math.round(c.D*30);for(let ph=0;ph<4;ph++)for(let i=0;i<=N;i+=2){reset();set(clips.move,(ph/4*clips.move.D+i/30)%clips.move.D,s=>LEG.test(s));set(c,i/30,s=>!LEG.test(s));emit('move+attack',i/30);}}
// 역바인드 자리와 정점 자리가 같은 틀이 되게 크기를 잼
const inHand=n=>{for(let o=bone[n];o;o=o.parent){if(/^(wpn|prop|mace|sock)/.test(o.name))return false;if(/^hand/.test(o.name))return true;}return false;};
const G=names.map(n=>inHand(n)?1:/^(hand|farm|uarm)\./.test(n)?1:/^(wpn|prop|mace)/.test(n)?2:/^(tail|sock|ear|eart|tuft|cheek)/.test(n)?0:/^(cape|coat|mantle|scarf|lc|c[LMR]\d|c\d[ab]|w\d[ab]|side|back|under|beard|hair)/.test(n)?4:/^(neck|head|brow|eye|jaw|mc|halo)/.test(n)?5:/^(thigh|shin|foot|leg|cannon|hoof)/.test(n)?6:3);
const hd=Buffer.from(Int32Array.from([V.length,F.length,fr.length]).buffer);
fs.writeFileSync(out,Buffer.concat([hd,Buffer.from(Int32Array.from(V.map(v=>v.b)).buffer),Buffer.from(Int32Array.from(V.map((v,i)=>{const g=G[v.b];return g===1&&u[i]<.5?7:g;})).buffer),Buffer.from(Int32Array.from(F.flat()).buffer),...buf]));
fs.writeFileSync(out+'.json',JSON.stringify({names:names.map(n=>{if(!inHand(n))return n;let o=bone[n];while(!/^hand/.test(o.name))o=o.parent;return o.name;}),fr}));
