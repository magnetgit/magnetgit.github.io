// 눈고개 수비대: 한쪽만 보던 길 장치를 네 방향 모양으로 조립함(사용자 2026-12-27: 네모난 방벽, 네 방향 가시, 네 방향 화염방사기)
// 쓰기: node quad.mjs <3d 폴더> <나올 폴더>     tw_log → tw_logq, tw_log_up → tw_logq_up, tw_flame → tw_flameq, tw_flame_up → tw_flameq_up. 나온 것은 import.mjs 로 넣음
// 뼈대를 네 벌 만들어 90도씩 돌려 놓고, 재질마다 메시 하나로 합침. 동작은 네 벌이 똑같이 움직임. 깃발과 등은 한 벌에만 남김
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {prune,dedup,dequantize} from '@gltf-transform/functions';import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';
const [src,out]=process.argv.slice(2);await MeshoptDecoder.ready;await MeshoptEncoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const copy=(d,q)=>d.createNode(q.getName()).setTranslation(q.getTranslation()).setRotation(q.getRotation()).setScale(q.getScale());
const qy=a=>[0,Math.sin(a/2),0,Math.cos(a/2)];
const SPEC={
 // off: 가운데에서 밖으로 미는 거리, sc: 크기, one: 첫 벌에만 남길 뼈, no: 모두 뺄 뼈, base: 눈 받침을 안으로 당기는 거리
 tw_log:{off:1.08,sc:[.86,.8,.86],base:-.6,no:/^st\d$/,one:/^(pole|fg\d|post|lamp)$/},tw_log_up:{off:1.08,sc:[.86,.8,.86],base:-.6,one:/^(pole|fg\d|post|lamp)$/},
 tw_flame:{off:-.13,sc:[.9,.9,.9],one:/^(base|body|tank|fg\d)$/},tw_flame_up:{off:-.13,sc:[.9,.9,.9],one:/^(base|body|tank|fg\d|hs[LR]|tk[LR])$/}};
for(const [n,P] of Object.entries(SPEC)){
  const d=await io.read(`${src}/${n}.glb`);await d.transform(dequantize());const R=d.getRoot(),B=R.listBuffers()[0],sc=R.listScenes()[0],rig=sc.listChildren()[0],mn=rig.listChildren().find(q=>q.getMesh()),rt=rig.listChildren().find(q=>!q.getMesh()),sk=mn.getSkin(),J=sk.listJoints(),ibm=sk.getInverseBindMatrices(),nJ=J.length;
  const maps=[new Map()];const walk=(q,m,c)=>{m.set(q,c);q.listChildren().forEach(k=>{const t=copy(d,k);c.addChild(t);walk(k,m,t);});};
  const all=[];rt.traverse(q=>all.push(q));all.forEach(q=>maps[0].set(q,q));
  const wraps=[];for(let i=1;i<4;i++){const m=new Map(),c=copy(d,rt);walk(rt,m,c);maps.push(m);m.forEach((c,q)=>{if(/^sock_/.test(q.getName()))c.dispose();else c.setName(q.getName()+'_'+i);});}
  for(let i=0;i<4;i++){const a=i*Math.PI/2,w=d.createNode(n+'_side'+i).setRotation(qy(a)).setTranslation([Math.sin(a)*P.off,0,Math.cos(a)*P.off]).setScale(P.sc);w.addChild(maps[i].get(rt));rig.addChild(w);wraps.push(w);}
  if(P.base)maps.forEach(m=>{const b=m.get(J.find(j=>j.getName()==='base')),t=b.getTranslation();b.setTranslation([t[0],t[1],t[2]+P.base]);});   // 눈 받침을 안쪽으로 당겨 가운데 구멍을 덮음
  // 동작: 네 벌에 같은 채널
  R.listAnimations().forEach(A=>A.listChannels().slice().forEach(ch=>{const t=ch.getTargetNode();for(let i=1;i<4;i++){const c=maps[i].get(t);if(c&&!c.isDisposed())A.addChannel(d.createAnimationChannel().setTargetNode(c).setTargetPath(ch.getTargetPath()).setSampler(ch.getSampler()));}}));
  // 뼈 목록과 메시
  const M=[],I=ibm.getArray();for(let i=1;i<4;i++)J.forEach((j,k)=>{let c=maps[i].get(j);if(c.isDisposed())c=J[k];sk.addJoint(c);});
  const nb=new Float32Array(I.length*4);for(let i=0;i<4;i++)nb.set(I,i*I.length);sk.setInverseBindMatrices(d.createAccessor().setType('MAT4').setArray(nb).setBuffer(B));
  let tri=0;for(const p of mn.getMesh().listPrimitives()){
    const j=p.getAttribute('JOINTS_0'),w=p.getAttribute('WEIGHTS_0'),nV=j.getCount(),e=[],f=[],dom=[];for(let v=0;v<nV;v++){j.getElement(v,e);w.getElement(v,f);let b=0;for(let q=1;q<4;q++)if(f[q]>f[b])b=q;dom.push(J[e[b]].getName());}
    const ix=p.getIndices().getArray(),N=[];for(let i=0;i<4;i++)for(let t=0;t<ix.length;t+=3){const b=dom[ix[t]];if(P.no&&P.no.test(b)||i&&P.one.test(b))continue;N.push(ix[t]+i*nV,ix[t+1]+i*nV,ix[t+2]+i*nV);}
    for(const s of p.listSemantics()){const a=p.getAttribute(s),o=a.getArray(),k=a.getElementSize(),z=s==='JOINTS_0'?new Uint16Array(o.length*4):new o.constructor(o.length*4);for(let i=0;i<4;i++)for(let q=0;q<o.length;q++)z[i*o.length+q]=s==='JOINTS_0'?o[q]+i*nJ:o[q];p.setAttribute(s,d.createAccessor().setType(a.getType()).setNormalized(a.getNormalized()).setArray(z).setBuffer(B));}
    p.setIndices(d.createAccessor().setType('SCALAR').setArray(nV*4>65535?Uint32Array.from(N):Uint16Array.from(N)).setBuffer(B));tri+=N.length/3;}
  await d.transform(prune({keepLeaves:true}),dedup());const o=n.replace(/^(tw_(?:log|flame))/,'$1q');await io.write(`${out}/${o}.glb`,d);console.log(o,tri+'면');
}
