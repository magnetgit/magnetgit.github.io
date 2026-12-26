/* 새 살 붙임(b) + 게임에 든 동작(a) → c */
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';await MeshoptDecoder.ready;await MeshoptEncoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const [a,b]=await Promise.all(process.argv.slice(2,4).map(f=>io.read(f)));const N=Object.fromEntries(b.getRoot().listNodes().map(n=>[n.getName(),n])),buf=b.getRoot().listBuffers()[0];
const has=new Set(a.getRoot().listAnimations().map(x=>x.getName()));b.getRoot().listAnimations().forEach(x=>{if(has.has(x.getName())){x.listChannels().forEach(c=>c.dispose());x.listSamplers().forEach(c=>c.dispose());x.dispose();}});
let n=0;for(const an of a.getRoot().listAnimations()){const o=b.createAnimation(an.getName());for(const c of an.listChannels()){const s=c.getSampler(),nm=c.getTargetNode().getName();if(!N[nm]||c.getTargetPath()==='weights'){console.log('skip',nm,c.getTargetPath());continue;}
 const I=s.getInput(),O=s.getOutput(),k=O.getElementSize(),F=new Float32Array(O.getCount()*k),e=[];for(let i=0;i<O.getCount();i++){O.getElement(i,e);for(let j=0;j<k;j++)F[i*k+j]=e[j];}const q=[];const T=Float32Array.from({length:I.getCount()},(_,i)=>I.getScalar(i));
 const S=b.createAnimationSampler().setInterpolation(s.getInterpolation()).setInput(b.createAccessor().setType('SCALAR').setArray(T).setBuffer(buf)).setOutput(b.createAccessor().setType(O.getType()).setArray(F).setBuffer(buf));o.addSampler(S).addChannel(b.createAnimationChannel().setTargetNode(N[nm]).setTargetPath(c.getTargetPath()).setSampler(S));n++;}}
await io.write(process.argv[4],b);console.log('옮긴 줄',n);
