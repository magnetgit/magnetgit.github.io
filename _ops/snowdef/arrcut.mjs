import fs from 'fs';import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});const d=await io.read(process.argv[2]);
const H=JSON.parse(fs.readFileSync(process.argv[3])).hit.attack,O=['01','06','11','04','07','10','02','09','12','03','05','08'];
const a=d.getRoot().listAnimations().find(a=>a.getName()==='attack');let n=0;
for(const c of a.listChannels()){const i=O.indexOf((/^arr(\d\d)$/.exec(c.getTargetNode().getName())||[])[1]);if(i<0||c.getTargetPath()!=='scale')continue;const s=c.getSampler(),t=s.getInput().getArray(),o=s.getOutput().clone(),b=o.getArray().slice();
 for(let k=0;k<t.length;k++)if(t[k]>H[i]+.105&&t[k]<H[i]+.3){b[k*3]=b[k*3+1]=b[k*3+2]=0;n++;}o.setArray(b);s.setOutput(o);}
await io.write(process.argv[4],d);console.log('바꾼 열쇠',n);
