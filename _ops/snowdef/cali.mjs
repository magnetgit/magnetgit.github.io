// 칼리베아(120웨이브 보스): PC 에서 온 세 파일을 압축만 해서 미리보기 자산에 넣음. 면과 그림은 줄이지 않음
// 쓰기(gltf-transform 이 깔린 폴더에 복사해서): node cali.mjs <받은 폴더> <미리보기 assets/snowdef 폴더>
import fs from 'fs';
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {resample,meshopt,dedup} from '@gltf-transform/functions';import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';
await MeshoptDecoder.ready;await MeshoptEncoder.ready;
const [src,out]=process.argv.slice(2),io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const J=JSON.parse(fs.readFileSync(src+'/mb_calibea.json')),LF=out+'/3d/list.json';fs.mkdirSync(out+'/3d',{recursive:true});
const L=fs.existsSync(LF)?JSON.parse(fs.readFileSync(LF)):{models:{},sfx:{}},NM={walk:'move',kneel:'down'};
const S=+(J.boss.scale/1.5).toFixed(3);   /* 게임이 캐릭터를 1.5배로 그리므로 나눠 둠 */
for(const [a,b] of [['mb_calibea','mb_chal'],['mb_calibea_lo','mb_chal_lo'],['mb_calibea_xs','mb_chal_xs']]){
  const doc=await io.read(src+'/'+a+'.glb'),R=doc.getRoot(),c={};
  for(const n of R.listAnimations()){n.setName(NM[n.getName()]||n.getName());c[n.getName()]=J.len[Object.keys(NM).find(k=>NM[k]===n.getName())||n.getName()];}
  await doc.transform(dedup(),resample(),meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:14,quantizationVolume:'scene',quantizeNormal:10,quantizeTexcoord:14}));
  const bin=await io.writeBinary(doc),tri=R.listMeshes().reduce((s,m)=>s+m.listPrimitives().reduce((q,p)=>q+p.getIndices().getCount()/3,0),0),kb=Math.round(bin.length/1024);
  fs.writeFileSync(out+'/3d/'+b+'.glb',bin);L.models[b]={c,tri,kb,socks:['sock_ladle'],hit:{pour:J.hit.pour,smash:J.hit.smash,forge:J.hit.forge},scale:S,h:+(J.h*S).toFixed(2),speed:{move:.55},r:((L.models[b]||{}).r||0)+1};
  console.log(b,tri+'면',kb+'KB');}
fs.writeFileSync(LF,JSON.stringify(L));
