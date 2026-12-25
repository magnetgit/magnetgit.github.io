// 눈고개 수비대: PC 에서 온 완성 모델을 검사하고 게임에 넣는다. 규격 = 공유 폴더 snow-defense/handoff/모델-교체-규격.md
// 준비: npm i @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer sharp  (저장소 밖 폴더에서 하고 NODE_PATH 대신 그 폴더로 복사해 돌린다)
// 쓰기: node import.mjs <받은 폴더> <저장소 assets/snowdef 폴더> [--tmp]     --tmp: 임시 모델(이미 완성 모델이 있으면 건너뜀)
import fs from 'fs';import path from 'path';
import {NodeIO,PropertyType} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {dedup,prune,join,meshopt,textureCompress,resample,weld,simplify} from '@gltf-transform/functions';
import {MeshoptDecoder,MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer';import sharp from 'sharp';import {foldFingers} from './hand.mjs';
const [src,out]=process.argv.slice(2),TMP=process.argv.includes('--tmp');
await MeshoptDecoder.ready;await MeshoptEncoder.ready;await MeshoptSimplifier.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
fs.mkdirSync(out+'/3d',{recursive:true});fs.mkdirSync(out+'/sfx',{recursive:true});
const LF=out+'/3d/list.json',L=fs.existsSync(LF)?JSON.parse(fs.readFileSync(LF)):{models:{},sfx:{}};
const need=n=>/^(mb_golem|eb_|ob_).*_break$|_break$/.test(n)?[]:n==='tw_log'?['idle','dmg1','dmg2','break']:n==='tw_flame'?['idle','fire']:/^ob_(gate|base)$/.test(n)?['idle','dmg1','dmg2','break']:/^mb_/.test(n)?['idle','move','attack','hit',...(n==='mb_golem'?[]:['down'])]:/^tw_/.test(n)?['idle','move','attack','hit','down']:/^hr_/.test(n)?['idle','move','attack']:/^eb_/.test(n)?['idle','break']:[];
const NAME=/^(mb|tw|eb|ob|pr|hr)_[a-z0-9_]+$/;
/* 색판(pal) 재질이 둘째 좌표를 쓰는데 무기 점에는 둘째 좌표가 비어(0,1) 한 색이나 얼룩으로 보이는 파일(비버 기본): 그 점만 첫째 좌표의 색칸을 씀 */
function palUV(doc){let c=0;for(const m of doc.getRoot().listMeshes())for(const p of m.listPrimitives()){const M=p.getMaterial(),t=M&&M.getName()==='pal'&&M.getBaseColorTextureInfo(),a=p.getAttribute('TEXCOORD_0'),b=p.getAttribute('TEXCOORD_1');if(!t||t.getTexCoord()!==1||!a||!b)continue;
  for(let i=0;i<b.getCount();i++){const v=b.getElement(i,[]);if(v[0]<.001&&v[1]>.999){b.setElement(i,a.getElement(i,[]));c++;}}}return c;}
/* 같은 메시에서 재질이 같은 조각을 하나로(그리기 횟수 줄이기). 표정 모양까지 그대로 이어 붙임. 점의 꼴이 다르면 그대로 둠 */
function fuse(doc){let a=0,b=0;for(const m of doc.getRoot().listMeshes()){const G=new Map();a+=m.listPrimitives().length;
  for(const p of m.listPrimitives()){const sg=q=>q.listSemantics().sort().map(k=>{const x=q.getAttribute(k);return k+x.getType()+x.getComponentType()+x.getNormalized();}).join();if(p.getMode()!==4||!p.getIndices())continue;const k=doc.getRoot().listMaterials().indexOf(p.getMaterial())+'|'+sg(p)+'|'+p.listTargets().map(sg).join(';');(G.get(k)||G.set(k,[]).get(k)).push(p);}
  for(const L of G.values()){if(L.length<2)continue;const buf=doc.getRoot().listBuffers()[0],cat=X=>{const x=X[0],n=X.reduce((s,q)=>s+q.getArray().length,0),o=new (x.getArray().constructor)(n);let i=0;X.forEach(q=>{o.set(q.getArray(),i);i+=q.getArray().length;});return doc.createAccessor().setType(x.getType()).setNormalized(x.getNormalized()).setArray(o).setBuffer(buf);};
    const q=doc.createPrimitive().setMaterial(L[0].getMaterial()).setMode(4),n=L.map(p=>p.getAttribute('POSITION').getCount()),ix=new Uint32Array(L.reduce((s,p)=>s+p.getIndices().getCount(),0));let o=0,v=0;L.forEach((p,i)=>{const I=p.getIndices().getArray();for(let j=0;j<I.length;j++)ix[o+j]=I[j]+v;o+=I.length;v+=n[i];});
    q.setIndices(doc.createAccessor().setType('SCALAR').setArray(ix).setBuffer(buf));for(const k of L[0].listSemantics())q.setAttribute(k,cat(L.map(p=>p.getAttribute(k))));
    L[0].listTargets().forEach((t,i)=>{const T=doc.createPrimitiveTarget(t.getName());for(const k of t.listSemantics())T.setAttribute(k,cat(L.map(p=>p.listTargets()[i].getAttribute(k))));q.addTarget(T);});
    L.forEach(p=>{m.removePrimitive(p);p.dispose();});m.addPrimitive(q);}
  b+=m.listPrimitives().length;}return [a,b];}
const AMMO=/^w_(ammo|ball|bolt|shard|round|harpoon|hook)/;let warn=0;
for(const f of fs.readdirSync(src).filter(f=>f.endsWith('.glb')).sort()){
  const n=f.slice(0,-4);if(!NAME.test(n)){console.log('이름이 규격과 달라 건너뜀:',f);warn++;continue;}
  if(TMP&&L.models[n]&&!L.models[n].tmp)continue;
  const doc=await io.read(path.join(src,f)),R=doc.getRoot(),W=[];
  if(palUV(doc))console.log(n,'무기 색 좌표를 되돌림');
  {const [a,b]=fuse(doc);if(b<a){await doc.transform(prune({keepAttributes:true,keepLeaves:true,keepSolidTextures:true}));console.log(n,'재질이 같은 조각을 합침',a+' → '+b);}}
  const jf=path.join(src,n+'.json'),J=fs.existsSync(jf)?JSON.parse(fs.readFileSync(jf)):{};
  if(/_lo$/.test(n)&&!fs.existsSync(jf)&&L.models[n.slice(0,-3)]){const b=L.models[n.slice(0,-3)];for(const k of ['hit','speed','scale','h'])if(b[k]!=null)J[k]=b[k];}   /* 따로 온 가벼운 판은 본 모델의 값을 씀 */
  const MT=d=>d.getRoot().listMeshes().map(m=>[(m.getExtras().targetNames||[]).join(),Math.max(0,...m.listPrimitives().map(p=>p.listTargets().length))]).filter(x=>x[1]).map(x=>x.join(':')).sort().join('|'),MT0=MT(doc);
  const tri=()=>R.listMeshes().reduce((a,m)=>a+m.listPrimitives().reduce((b,p)=>b+(p.getIndices()?p.getIndices().getCount():p.getAttribute('POSITION').getCount())/3,0),0);
  const clips={};R.listAnimations().forEach(a=>{let d=0;a.listSamplers().forEach(s=>{d=Math.max(d,s.getInput().getMax([])[0]);});clips[a.getName()]=+d.toFixed(2);});
  need(n).forEach(c=>{if(!clips[c])W.push('동작 '+c+' 없음');});
  if(TMP){ /* 임시 모델: 재질 색을 정점 색에 구워 빛나는 것과 아닌 것 둘로 합침(그리기 횟수 줄이기) */
    const buf=R.listBuffers()[0],base=doc.createMaterial('body').setRoughnessFactor(.75).setMetallicFactor(0),glow=doc.createMaterial('eye_glow').setRoughnessFactor(.4).setMetallicFactor(0).setEmissiveFactor([.25,.55,.6]);
    R.listMeshes().forEach(m=>m.listPrimitives().forEach(p=>{const mt=p.getMaterial(),c=mt?mt.getBaseColorFactor():[1,1,1,1],n0=p.getAttribute('POSITION').getCount(),o=p.getAttribute('COLOR_0'),a=new Float32Array(n0*4);
      for(let i=0;i<n0;i++){const e=o?o.getElement(i,[]):[1,1,1,1];a[i*4]=e[0]*c[0];a[i*4+1]=e[1]*c[1];a[i*4+2]=e[2]*c[2];a[i*4+3]=1;}
      p.setAttribute('COLOR_0',doc.createAccessor().setType('VEC4').setArray(a).setBuffer(buf));p.setAttribute('TEXCOORD_0',null);p.setMaterial(mt&&mt.getName()==='glow'?glow:base);}));
    await doc.transform(prune(),join({keepNamed:false}));
  }
  const t0=tri(),lo=/_lo$/.test(n),big=/^mb_yeti/.test(n),lim=lo?10000:/^(eb|ob|pr)_/.test(n)?12000:big?24000:/^tw_/.test(n)?35000:/^hr_/.test(n)?30000:20500;
  if(t0>lim)W.push('삼각형 '+Math.round(t0)+' > '+lim);
  const had=R.listExtensionsUsed().some(e=>e.extensionName==='EXT_meshopt_compression');
  await doc.transform(dedup({propertyTypes:[PropertyType.ACCESSOR,PropertyType.TEXTURE]}),textureCompress({encoder:sharp,targetFormat:'webp',resize:lo?[512,512]:[1024,1024],quality:86}));
  if(!had)await doc.transform(resample(),meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:14,quantizeNormal:10}));
  const bin=await io.writeBinary(doc),kb=Math.round(bin.length/1024);
  if(kb>(lo?600:/^(eb|ob|pr)_/.test(n)?900:2100))W.push('크기 '+kb+'KB');
  fs.writeFileSync(out+'/3d/'+n+'.glb',bin);
  const socks=R.listNodes().map(q=>q.getName()).filter(q=>/^sock_/.test(q)),old=L.models[n];
  if(/^(tw|hr)_/.test(n)&&n!=='tw_log'&&!socks.includes('sock_muzzle')&&!R.listNodes().some(q=>q.getName()==='w_muzzle'))W.push('sock_muzzle 없음');
  if(MT(await io.readBinary(bin))!==MT0)W.push('표정 모양이 빠졌거나 이름이 바뀜');
  if(J.eye){const N=R.listNodes().map(q=>q.getName()),b=J.eye.bones||['eye.L','eye.R'],z=x=>x.replace(/[.\s]/g,'');b.forEach(x=>{if(!N.some(y=>z(y)===z(x)))W.push('안구 뼈 '+x+' 없음');});
    const T_=R.listMeshes().flatMap(m=>m.getExtras().targetNames||[]);if(!T_.some(x=>/^blink(_?[LR])?$/.test(x)))W.push('blink 표정 없음');}
  /* 게임이 쓰는 뼈와 얼굴 동작이 다 왔는지: 있음·없음을 한 줄로. 없어도 돌아가므로 '확인 필요'가 아니라 '빠짐'으로만 알림 */
  if(/^(tw|hr|mb)_/.test(n)&&!lo&&n!=='tw_log'&&n!=='tw_flame'&&!/_break$/.test(n)){const z=x=>x.replace(/[.\s]/g,''),N=new Set(R.listNodes().map(q=>z(q.getName()))),miss=[];
    for(const b of ['chest','eyeL','eyeR','jaw'])if(!N.has(b))miss.push('뼈 '+b);if(!/^mb_/.test(n)&&!N.has('w_muzzle'))miss.push('뼈 w_muzzle');
    const TN=[...new Set(R.listMeshes().flatMap(m=>m.getExtras().targetNames||[]))],mv=[],no=[];if(!TN.some(x=>/^blink(_?[LR])?$/.test(x)))miss.push('blink 표정');
    for(const a of R.listAnimations()){let v=0;for(const c of a.listChannels())if(c.getTargetPath()==='weights'){const o=c.getSampler().getOutput(),A=o.getArray(),k=o.getNormalized()?A.constructor===Int8Array?127:A.constructor===Uint8Array?255:A.constructor===Int16Array?32767:65535:1;for(const x of A)v=Math.max(v,x/k);}(v>.05?mv:no).push(a.getName());}
    if(TN.length&&no.length)miss.push('표정 값이 없는 동작 '+no.join('/'));const bn=Math.max(0,...R.listSkins().map(k=>k.listJoints().length)),mt=R.listMaterials().length;
    console.log('  얼굴·뼈 '+n+': 표정 '+TN.length+'개, 뼈 '+bn+'개, 재질 '+mt+'개'+(mt>6?' (6개 넘음)':'')+(miss.length?' | 빠짐: '+miss.join(', '):' | 빠진 것 없음'));}
  /* 무기 안의 탄(w_ammo·w_ball·w_bolt …)이 사라지는 순간(크기가 0 에 가까워짐)과 게임 탄이 나가는 순간(json 의 hit)이 같아야 함. hit 가 없으면 사라지는 순간을 씀 */
  for(const a of R.listAnimations())if(/^(attack2?|cast|fire)$/.test(a.getName())){const t=[],who=[];
    for(const c of a.listChannels()){const q=c.getTargetNode().getName();if(!AMMO.test(q)||c.getTargetPath()!=='scale')continue;who.push(q);
      const I=c.getSampler().getInput(),O=c.getSampler().getOutput();for(let i=1;i<I.getCount();i++){const p=Math.max(...O.getElement(i-1,[])),s=Math.max(...O.getElement(i,[]));if(p>.3&&s<=.3)t.push(+I.getElement(i,[])[0].toFixed(3));}}
    if(!who.length)continue;t.sort((x,y)=>x-y);const k=a.getName(),h=[].concat((J.hit||{})[k]??[]);if(!t.length){W.push(k+' 에서 사라지는 탄이 없음');continue;}   /* 탄이 여럿이면(탄창) 쏘는 것만 사라지면 됨 */
    if(!h.length){J.hit={...J.hit,[k]:t.length>1?t:t[0]};console.log(n,k,'hit 를 탄이 사라지는 순간으로:',t.join(' '));}
    else for(const x of h)if(!t.some(y=>Math.abs(x-y)<=.05))W.push(k+' hit '+x+' ≠ 탄 사라짐 '+t.join(' '));}
  const e={c:clips,tri:Math.round(t0),kb,socks};for(const k of ['hit','speed','scale','h','fall','eye','face'])if(J[k]!=null){if(k!=='face'||typeof J[k]==='string')e[k]=J[k];}else if(!fs.existsSync(jf)&&old&&old[k]!=null)e[k]=old[k];   /* json 없이 모델만 다시 오면 전 값을 그대로 씀 */
  if(TMP)e.tmp=1;e.r=(old&&old.r||0)+1;
  L.models[n]=e;if(W.length)warn++;
  console.log((W.length?'확인 필요 ':'통과 ')+n,Math.round(t0)+'면',kb+'KB','재질 '+R.listMaterials().length,Object.keys(clips).join('/'),W.length?'← '+W.join(', '):'');
}
/* 휴대폰·그래픽 가속 꺼짐용 가벼운 판(_lo)이 따로 오지 않은 동물·몹은 원본을 줄여 만든다 */
const LO=5200;
for(const f of TMP?[]:fs.readdirSync(src).filter(f=>/^(tw|mb)_[a-z0-9_]+\.glb$/.test(f)&&!/_(lo|break)\.glb$/.test(f)&&!fs.existsSync(path.join(src,f.slice(0,-4)+'_lo.glb')))){
  const n=f.slice(0,-4),b=L.models[n];if(!b||b.tri<8000)continue;
  const doc=await io.read(path.join(src,f)),R=doc.getRoot();foldFingers(doc);palUV(doc);
  await doc.transform(dedup({propertyTypes:[PropertyType.ACCESSOR,PropertyType.TEXTURE]}),weld(),simplify({simplifier:MeshoptSimplifier,ratio:LO/b.tri,error:.02,lockBorder:false}),textureCompress({encoder:sharp,targetFormat:'webp',resize:[512,512],quality:84}),resample(),meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:14,quantizeNormal:10}));
  const t=Math.round(R.listMeshes().reduce((a,m)=>a+m.listPrimitives().reduce((q,p)=>q+p.getIndices().getCount()/3,0),0)),bin=await io.writeBinary(doc),old=L.models[n+'_lo'];
  if(t>b.tri*.7){console.log('줄지 않아 가벼운 판을 만들지 않음',n,t);continue;}   /* 면이 각진 모델은 점이 갈라져 있어 안 줄어듦: PC 에서 _lo 를 만들어 보냄 */
  fs.writeFileSync(out+'/3d/'+n+'_lo.glb',bin);L.models[n+'_lo']={...b,tri:t,kb:Math.round(bin.length/1024),r:(old&&old.r||0)+1};
  console.log('가벼운 판 '+n+'_lo',t+'면',L.models[n+'_lo'].kb+'KB');
}
const S=path.join(src,'sfx');
if(fs.existsSync(S))for(const f of fs.readdirSync(S)){const m=/^((?:mb|tw|eb|ob|hr)_[a-z0-9_]+?)_(\d+)\.mp3$/.exec(f);if(!m){if(/\.mp3$/.test(f)){console.log('소리 이름 확인:',f);warn++;}continue;}
  fs.copyFileSync(path.join(S,f),path.join(out,'sfx',f));L.sfx[m[1]]=Math.max(L.sfx[m[1]]||0,+m[2]);}
fs.writeFileSync(LF,JSON.stringify(L));
console.log('모델',Object.keys(L.models).length,'소리',Object.keys(L.sfx).length,'확인할 것',warn);
/* 팔·무기가 몸과 옷을 뚫는지 저절로 잼(pierce 폴더를 이 파일 옆에 함께 복사해 둠, gcc·python3·numpy 필요). --no-pierce 로 건너뜀 */
const PC=path.join(path.dirname(new URL(import.meta.url).pathname),'pierce/check.py');
const PN=TMP||process.argv.includes('--no-pierce')?[]:fs.readdirSync(src).filter(f=>/^(tw|hr|mb)_.*\.glb$/.test(f)&&!/_(lo|xs|break)\.glb$/.test(f)).map(f=>f.slice(0,-4)).filter(n=>L.models[n]&&L.models[n].c&&L.models[n].c.attack);
if(PN.length&&fs.existsSync(PC)){const {spawnSync}=await import('child_process');const r=spawnSync('python3',[PC,out+'/3d',...PN],{stdio:'inherit'});if(r.status)console.log('뚫림 재기는 못 함(gcc, python3, numpy 확인)');}
else if(PN.length)console.log('뚫림 재기 건너뜀: pierce 폴더가 없음');
