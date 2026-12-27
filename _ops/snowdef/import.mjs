// 눈고개 수비대: PC 에서 온 완성 모델을 검사하고 게임에 넣는다. 규격 = 공유 폴더 snow-defense/handoff/모델-교체-규격.md
// 준비: npm i @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer sharp  (저장소 밖 폴더에서 하고 NODE_PATH 대신 그 폴더로 복사해 돌린다)
// 쓰기: node import.mjs <받은 폴더> <저장소 assets/snowdef 폴더> [--tmp]     --tmp: 임시 모델(이미 완성 모델이 있으면 건너뜀)
import fs from 'fs';import path from 'path';
import {NodeIO,PropertyType} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {dedup,prune,join,meshopt,resample,weld,simplify} from '@gltf-transform/functions';
import {MeshoptDecoder,MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer';import sharp from 'sharp';import {foldFingers} from './hand.mjs';import {fit} from './fit.mjs';import {tex,apart,tidy} from './tex.mjs';
const [src,out]=process.argv.slice(2),TMP=process.argv.includes('--tmp');
await MeshoptDecoder.ready;await MeshoptEncoder.ready;await MeshoptSimplifier.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
fs.mkdirSync(out+'/3d',{recursive:true});fs.mkdirSync(out+'/sfx',{recursive:true});
const LF=out+'/3d/list.json',L=fs.existsSync(LF)?JSON.parse(fs.readFileSync(LF)):{models:{},sfx:{}};
const need=n=>/^vh_/.test(n)?['idle','move','attack','hit','down','cheer']:/^(mb_golem|eb_|ob_).*_break$|_break$/.test(n)?[]:n==='tw_log'?['idle','dmg1','dmg2','break']:n==='tw_flame'?['idle','fire']:/^ob_(gate|base)$/.test(n)?['idle','dmg1','dmg2','break']:/^mb_/.test(n)?['idle','move','attack','hit',...(n==='mb_golem'?[]:['down'])]:/^tw_/.test(n)?['idle','move','attack','hit','down']:/^hr_/.test(n)?['idle','move','attack']:/^eb_/.test(n)?['idle','break']:[];
const NAME=/^(mb|tw|eb|ob|pr|hr|vh)_[a-z0-9_]+$/;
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
/* 얼굴(face)과 머리(head2)가 다른 메시라 맞닿은 가장자리가 벌어지면(점 자리 반올림, 가벼운 판에서 따로 줄인 면) 입 둘레에 검은 점선이 보임.
   얼굴 가까이에 있는 머리의 열린 모서리마다 같은 색의 좁은 띠를 얼굴 밑으로 밀어 넣어 틈을 가림. 나간 거리 7mm, 깊이 1.5mm */
function skirt(doc){const N=doc.getRoot().listNodes().filter(q=>q.getMesh()&&q.getSkin()),own=q=>q.getMesh().listPrimitives().find(p=>p.getMaterial()&&p.getMaterial().getName()==='head2'&&p.getIndices()),hn=N.find(q=>/^head2/.test(q.getName())&&own(q)),fn=N.find(q=>/^face/.test(q.getName())&&own(q));if(!hn||!fn||hn===fn)return 0;
  const open=p=>{const A=p.getAttribute('POSITION'),I=p.getIndices().getArray(),id=i=>A.getElement(i,[]).map(x=>x.toFixed(5)).join(),E=new Map();for(let i=0;i<I.length;i+=3)for(let e=0;e<3;e++){const a=I[i+e],b=I[i+(e+1)%3],x=id(a),y=id(b);if(x===y)continue;const k=x<y?x+'|'+y:y+'|'+x,q=E.get(k);if(q)q.n++;else E.set(k,{n:1,a,b,c:I[i+(e+2)%3]});}return [...E.values()].filter(q=>q.n===1);};
  const H=own(hn),F=own(fn),P=H.getAttribute('POSITION'),V=i=>P.getElement(i,[]),FA=F.getAttribute('POSITION'),fp=[...new Set(open(F).flatMap(q=>[q.a,q.b]))].map(i=>FA.getElement(i,[]));if(H.listTargets().length)return 0;
  const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(...a)||1,near=v=>fp.some(q=>len(sub(q,v))<.012),O=open(H).filter(q=>near(V(q.a))&&near(V(q.b)));if(!O.length)return 0;
  const id=i=>V(i).map(x=>x.toFixed(5)).join(),D=new Map();for(const q of O){const a=V(q.a),b=V(q.b),e=sub(b,a),l=len(e),c=sub(V(q.c),a),t=dot(c,e)/l/l,o=e.map((x,i)=>x*t-c[i]),m=len(o);for(const i of [q.a,q.b]){const k=id(i),d=D.get(k)||[0,0,0];D.set(k,d.map((x,j)=>x+o[j]/m));}}
  const src=[],mk=new Map(),n0=P.getCount(),NR=H.getAttribute('NORMAL'),dup=i=>{if(!mk.has(i)){mk.set(i,n0+src.length);src.push(i);}return mk.get(i);},ix=[...H.getIndices().getArray()];for(const q of O){const a=dup(q.a),b=dup(q.b);ix.push(q.b,q.a,a,q.b,a,b);}
  const buf=doc.getRoot().listBuffers()[0];for(const k of H.listSemantics()){const A=H.getAttribute(k),s=A.getElementSize(),R=A.getArray(),o=new (R.constructor)(R.length+src.length*s);o.set(R);src.forEach((i,j)=>{for(let c=0;c<s;c++)o[(n0+j)*s+c]=R[i*s+c];if(k==='POSITION'){const d=D.get(id(i)),l=len(d),n=NR.getElement(i,[]);for(let c=0;c<3;c++)o[(n0+j)*3+c]+=d[c]/l*.007-n[c]*.0015;}});H.setAttribute(k,doc.createAccessor().setType(A.getType()).setNormalized(A.getNormalized()).setArray(o).setBuffer(buf));}
  H.setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(ix)).setBuffer(buf));return O.length;}
/* 몸 비율이 바뀐 모델: 키(배율), 걷는 빠르기, 머리 위 표시 높이를 모델에서 재서 맞춤. json 이 배율(scale)을 주면 그대로 쓰고 다르면 알리기만 함. 배율이 없으면 json 이 함께 와도 전과 같은 키 */
async function prev(n){const ok=k=>L.models[k]&&!L.models[k].tmp&&fs.existsSync(out+'/3d/'+k+'.glb'),a=/^hr_[a-z0-9]+_/.exec(n);
  const k=ok(n)?n:a&&Object.keys(L.models).find(k=>k.startsWith(a[0])&&!/_(lo|xs)$/.test(k)&&ok(k));   /* 처음 오는 무기는 같은 동물의 다른 무기 모델과 같은 키로 */
  return k?{...fit(await io.read(out+'/3d/'+k+'.glb')),k,s:L.models[k].scale||1}:null;}
const TALL={rabbit:1.8};   /* 견줄 모델이 없는 주인공의 키(귀 포함, 미터). 총괄이 정한 값, 화면에서 어색하면 바꿔도 됨 */
function bodyFit(n,doc,J,own,W,was){const f=fit(doc),old=L.models[n]||{},r=x=>+x.toFixed(3),o=[];
  if(/_lo$/.test(n)){const b=L.models[n.slice(0,-3)];if(b)for(const k of ['speed','scale','h'])if(b[k]!=null)J[k]=b[k];return b?'본 모델의 값을 씀':'';}
  const h0=was?was.body*was.s:TALL[(/^hr_([a-z0-9]+)_/.exec(n)||[])[1]];let s=J.scale??(was?was.s:old.scale)??1;if(was&&was.k!==n)o.push('견준 모델 '+was.k);if(!h0&&/^hr_/.test(n)&&J.scale==null)W.push('같은 동물이 없어 키를 못 맞춤(키를 물어볼 것)');
  if(h0&&J.scale==null&&Math.abs(f.body*s/h0-1)>.02){s=h0/f.body;o.push('배율 '+(was?was.s:1)+' → '+r(s)+(was?'(전과 같은 키)':'(정한 키)'));}
  if(s!==1||J.scale!=null)J.scale=r(s);const H=f.body*s;o.push('키 '+H.toFixed(2)+(h0?' (전 '+h0.toFixed(2)+')':''),'다리 '+(f.leg?(f.leg/f.body*100).toFixed(0)+'%'+(was&&was.leg?' (전 '+(was.leg/was.body*100).toFixed(0)+'%)':''):'?'));
  if(h0&&Math.abs(H/h0-1)>.06)W.push('키가 전과 '+((H/h0-1)*100).toFixed(0)+'% 다름');if(f.low*s<-.05)W.push('기본 자세(동작 아님)에서 땅 밑 '+(-f.low*s*100).toFixed(0)+'cm');
  const hh=J.h??(own?null:old.h);if(hh!=null&&!/owl|imp/.test(n)&&Math.abs(hh/H-1)>.06){o.push('h '+hh+' → '+r(H));J.h=r(H);}
  if(f.move&&!J.fly&&!/^mb_(hare|owl|ram|spirit)/.test(n)){const v=f.move*s,d=(J.speed||(own?{}:old.speed)||{});if(!d.move||Math.abs(d.move/v-1)>.05){o.push('걷는 빠르기 '+(d.move??'없음')+' → '+r(v));J.speed={...d,move:r(v)};}else o.push('걷는 빠르기 맞음');}
  return o.join(', ');}
const AMMO=/^w_(ammo|ball|bolt|shard|round|harpoon|hook)/;let warn=0;
for(const f of fs.readdirSync(src).filter(f=>f.endsWith('.glb')).sort()){
  const n=f.slice(0,-4);if(!NAME.test(n)){console.log('이름이 규격과 달라 건너뜀:',f);warn++;continue;}
  if(TMP&&L.models[n]&&!L.models[n].tmp)continue;
  const doc=await io.read(path.join(src,f)),R=doc.getRoot(),W=[];
  if(palUV(doc))console.log(n,'무기 색 좌표를 되돌림');
  {const [a,b]=fuse(doc);if(b<a){await doc.transform(prune({keepAttributes:true,keepLeaves:true,keepSolidTextures:true}));console.log(n,'재질이 같은 조각을 합침',a+' → '+b);}}
  {const k=skirt(doc);if(k)console.log(n,'얼굴 둘레 틈을 가림: 모서리',k);}
  const jf=path.join(src,n+'.json'),J=fs.existsSync(jf)?JSON.parse(fs.readFileSync(jf)):{};
  if(/_xs$/.test(n)&&!J.hit){const b=path.join(src,n.replace(/_xs$/,'.json'));if(fs.existsSync(b))J.hit=JSON.parse(fs.readFileSync(b)).hit;}   /* _xs 는 json 이 따로 없으니 본 모델의 hit 를 씀 */
  if(/_lo$/.test(n)&&!fs.existsSync(jf)&&L.models[n.slice(0,-3)]){const b=L.models[n.slice(0,-3)];for(const k of ['hit','speed','scale','h','fly','dive','stand','yaw','shots','pitch','throw','missiles','tail'])if(b[k]!=null)J[k]=b[k];}   /* 따로 온 가벼운 판은 본 모델의 값을 씀 */
  const FIT=/^(tw|hr|mb)_/.test(n)&&!/^tw_(log|flame)|_break$/.test(n)?bodyFit(n,doc,J,fs.existsSync(jf),W,await prev(n)):null;if(FIT)console.log('  몸 비율 '+n+': '+FIT);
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
  const t0=tri(),lo=/_(lo|xs)$/.test(n),big=/^mb_(yeti|bking)/.test(n),lim=lo?10500:/^vh_/.test(n)?15000:/^(eb|ob|pr)_/.test(n)?12000:big?24000:/^(tw|hr)_/.test(n)?35000:20500;
  if(t0>lim)W.push('삼각형 '+Math.round(t0)+' > '+lim);
  const had=R.listExtensionsUsed().some(e=>e.extensionName==='EXT_meshopt_compression');
  await doc.transform(dedup({propertyTypes:[PropertyType.ACCESSOR,PropertyType.TEXTURE]}));const TX=await tex(doc,n,lo,W);if(TX)console.log('  그림 '+n+': '+TX);
  if(!had)await doc.transform(resample(),meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:14,quantizationVolume:'scene',quantizeNormal:10,quantizeTexcoord:14}));
  const bin=apart(await io.writeBinary(doc),n,out+'/3d'),kb=Math.round(bin.length/1024);
  if(kb>(lo?600:/^(eb|ob|pr)_/.test(n)?900:2100))W.push('크기 '+kb+'KB');
  fs.writeFileSync(out+'/3d/'+n+'.glb',bin);
  const socks=R.listNodes().map(q=>q.getName()).filter(q=>/^sock_/.test(q)),old=L.models[n];
  if(/^(tw|hr)_/.test(n)&&n!=='tw_log'&&!socks.includes('sock_muzzle')&&!R.listNodes().some(q=>q.getName()==='w_muzzle'))W.push('sock_muzzle 없음');
  if(MT(await io.read(out+'/3d/'+n+'.glb'))!==MT0)W.push('표정 모양이 빠졌거나 이름이 바뀜');
  if(J.eye){const N=R.listNodes().map(q=>q.getName()),b=J.eye.bones||['eye.L','eye.R'],z=x=>x.replace(/[.\s]/g,'');b.forEach(x=>{if(!N.some(y=>z(y)===z(x)))W.push('안구 뼈 '+x+' 없음');});
    const T_=R.listMeshes().flatMap(m=>m.getExtras().targetNames||[]);if(!T_.some(x=>/^blink(_?[LR])?$/.test(x)))W.push('blink 표정 없음');}
  /* 게임이 쓰는 뼈와 얼굴 동작이 다 왔는지: 있음·없음을 한 줄로. 없어도 돌아가므로 '확인 필요'가 아니라 '빠짐'으로만 알림 */
  if(/^(tw|hr|mb)_/.test(n)&&!lo&&!/^tw_(log|flame|aa|ice|net|roll)/.test(n)&&!/_break$/.test(n)){const z=x=>x.replace(/[.\s]/g,''),N=new Set(R.listNodes().map(q=>z(q.getName()))),miss=[];
    for(const b of ['chest','eyeL','eyeR','jaw'])if(!N.has(b))miss.push('뼈 '+b);if(!/^mb_/.test(n)&&!N.has('w_muzzle'))miss.push('뼈 w_muzzle');
    const TN=[...new Set(R.listMeshes().flatMap(m=>m.getExtras().targetNames||[]))],mv=[],no=[];if(!TN.some(x=>/^blink(_?[LR])?$/.test(x)))miss.push('blink 표정');
    /* 묶는 과정에서 표정이 통째로 빠져 온 적이 있음(여우 t5): 주인공은 일곱, 타워는 셋이 꼭 있어야 하고 없으면 '확인 필요' */
    {const lost=(/^hr_/.test(n)?['happy','hurt','effort','angry','wide','laugh']:/^tw_/.test(n)?['happy','hurt']:[]).filter(e=>!TN.some(x=>x.toLowerCase().startsWith(e)));if(lost.length)W.push('표정이 빠졌음: '+lost.join(', '));}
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
  const e={c:clips,tri:Math.round(t0),kb,socks};for(const k of ['hit','speed','scale','h','fall','eye','face','cloth','end','fly','dive','stand','yaw','shots','pitch','throw','missiles','tail'])if(J[k]!=null){if(k!=='face'||typeof J[k]==='string')e[k]=J[k];}else if(!fs.existsSync(jf)&&old&&old[k]!=null)e[k]=old[k];   /* json 없이 모델만 다시 오면 전 값을 그대로 씀 */
  if(TMP)e.tmp=1;e.r=(old&&old.r||0)+1;
  L.models[n]=e;if(W.length)warn++;
  console.log((W.length?'확인 필요 ':'통과 ')+n,Math.round(t0)+'면',kb+'KB','재질 '+R.listMaterials().length,Object.keys(clips).join('/'),W.length?'← '+W.join(', '):'');
}
/* 휴대폰·그래픽 가속 꺼짐용 가벼운 판(_lo)이 따로 오지 않은 동물·몹은 원본을 줄여 만든다 */
const LO=5200;
for(const f of TMP?[]:fs.readdirSync(src).filter(f=>/^(tw|mb)_[a-z0-9_]+\.glb$/.test(f)&&!/_(lo|xs|break)\.glb$/.test(f)&&!fs.existsSync(path.join(src,f.slice(0,-4)+'_lo.glb')))){
  const n=f.slice(0,-4),b=L.models[n];if(!b||b.tri<8000)continue;
  const doc=await io.read(path.join(src,f)),R=doc.getRoot();foldFingers(doc);palUV(doc);
  await doc.transform(dedup({propertyTypes:[PropertyType.ACCESSOR,PropertyType.TEXTURE]}),weld(),simplify({simplifier:MeshoptSimplifier,ratio:LO/b.tri,error:.02,lockBorder:false}),resample());await tex(doc,n,true,[]);await doc.transform(meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:14,quantizationVolume:'scene',quantizeNormal:10,quantizeTexcoord:14}));
  const t=Math.round(R.listMeshes().reduce((a,m)=>a+m.listPrimitives().reduce((q,p)=>q+p.getIndices().getCount()/3,0),0)),bin=apart(await io.writeBinary(doc),n,out+'/3d'),old=L.models[n+'_lo'];
  if(t>b.tri*.7){console.log('줄지 않아 가벼운 판을 만들지 않음',n,t);continue;}   /* 면이 각진 모델은 점이 갈라져 있어 안 줄어듦: PC 에서 _lo 를 만들어 보냄 */
  fs.writeFileSync(out+'/3d/'+n+'_lo.glb',bin);L.models[n+'_lo']={...b,tri:t,kb:Math.round(bin.length/1024),r:(old&&old.r||0)+1};
  console.log('가벼운 판 '+n+'_lo',t+'면',L.models[n+'_lo'].kb+'KB');
}
const S=path.join(src,'sfx');
if(fs.existsSync(S))for(const f of fs.readdirSync(S)){const m=/^((?:mb|tw|eb|ob|hr)_[a-z0-9_]+?)_(\d+)\.mp3$/.exec(f);if(!m){if(/\.mp3$/.test(f)){console.log('소리 이름 확인:',f);warn++;}continue;}
  fs.copyFileSync(path.join(S,f),path.join(out,'sfx',f));L.sfx[m[1]]=Math.max(L.sfx[m[1]]||0,+m[2]);}
await tidy(out+'/3d');
fs.writeFileSync(LF,JSON.stringify(L));
console.log('모델',Object.keys(L.models).length,'소리',Object.keys(L.sfx).length,'확인할 것',warn);
/* 팔·무기가 몸과 옷을 뚫는지 저절로 잼(pierce 폴더를 이 파일 옆에 함께 복사해 둠, gcc·python3·numpy 필요). --no-pierce 로 건너뜀 */
const PC=path.join(path.dirname(new URL(import.meta.url).pathname),'pierce/check.py');
const PN=TMP||process.argv.includes('--no-pierce')?[]:fs.readdirSync(src).filter(f=>/^(tw|hr|mb)_.*\.glb$/.test(f)&&!/_(lo|xs|break)\.glb$/.test(f)).map(f=>f.slice(0,-4)).filter(n=>L.models[n]&&L.models[n].c&&L.models[n].c.attack);
if(PN.length&&fs.existsSync(PC)){const {spawnSync}=await import('child_process');const r=spawnSync('python3',[PC,out+'/3d',...PN],{stdio:'inherit',timeout:120000});if(r.status)console.log('뚫림 재기는 못 함(gcc, python3, numpy 확인)');}
else if(PN.length)console.log('뚫림 재기 건너뜀: pierce 폴더가 없음');
/* 목록과 소개 카드의 그림을 새 모델로 다시 찍음(바뀐 것만). --no-cuts 로 건너뜀. 올리기 전에 node _ops/snowdef/cuts.mjs --check 로 확인 */
const CU=path.join(out,'../../../_ops/snowdef/cuts.mjs');
if(!process.argv.includes('--no-cuts')&&fs.existsSync(CU)){const {spawnSync}=await import('child_process');const r=spawnSync('node',[path.resolve(CU)],{stdio:'inherit'});if(r.status)console.log('그림 찍기는 못 함(Playwright 확인): node _ops/snowdef/cuts.mjs 를 따로 돌릴 것');}
