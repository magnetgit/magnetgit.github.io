// 눈고개 수비대: 목록·카드에 쓰는 그림(cut/<이름>.webp)을 게임 모델로 찍는다. 모델을 들여오면(import.mjs) 바뀐 것만 저절로 다시 찍힘
// 쓰기: H=<h.js> node _ops/snowdef/cuts.mjs [이름 …|all] [--check] [--to 폴더]     이름이 없으면 모델이 바뀐 것만. --check: 옛 그림이 남은 이름만 알려 줌
import {createRequire} from 'module';import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';import {execSync} from 'child_process';
const require=createRequire(process.env.NODE_PATH?process.env.NODE_PATH.split(':')[0]+'/x.js':execSync('npm root -g').toString().trim()+'/x.js');
const A=path.join(path.dirname(fileURLToPath(import.meta.url)),'../../../snowdef-assets/assets/snowdef'),M=JSON.parse(fs.readFileSync(A+'/3d/list.json')).models,RF=A+'/cut/r.json',R=fs.existsSync(RF)?JSON.parse(fs.readFileSync(RF)):{};
const arg=process.argv.slice(2),ti=arg.indexOf('--to'),TO=ti<0?A+'/cut':arg[ti+1],nm=arg.filter((a,i)=>!a.startsWith('--')&&(ti<0||i!==ti+1));
/* 아직 임시 모델(dev3.js)인 장치: 이름을 적으면 찍음 */
const TMP=['aa','ice','net','roll'].flatMap(k=>['tw_'+k,'tw_'+k+'_up']).filter(k=>!M[k]);TMP.forEach(k=>{M[k]={r:'tmp',kb:0};});
const ALL=Object.keys(M).filter(k=>/^(tw|mb|eb|vh)_/.test(k)&&!/_(lo|xs|break)$|_man_[ab]$|^tw_(fixwall_beav|turn_ott|flak_squ|sluice_wal|maker_alp)$/.test(k)),sig=k=>M[k].r+'-'+M[k].kb;
const L=nm[0]==='all'?ALL:nm.length?nm.filter(k=>ALL.includes(k)):ALL.filter(k=>R[k]!==sig(k)&&!(TMP.includes(k)&&R[k])),HF=['fox','bear','husky','leopard','redpanda','rabbit'].filter(h=>['ball','sling','glaive','blaster','staff'].every(w=>M['hr_'+h+'_'+w])&&R['hr_'+h+'_ball']!==sig('hr_'+h+'_ball'));
if(arg.includes('--check')){console.log(L.length+HF.length?'옛 그림: '+L.concat(HF).join(' '):'그림이 모두 지금 모델과 같음');process.exit(L.length+HF.length?1:0);}
if(!L.length&&!HF.length){console.log('다시 찍을 그림 없음');process.exit(0);}
/* 자세: 얼굴과 쥔 무기가 함께 잘 보이는 때. [동작, 때(초), 도는 각도(도)] */
const POSE={};
const pose=k=>process.env.POSE?JSON.parse(process.env.POSE):POSE[k]||POSE[k.replace(/_[ab]$/,'')]||(/^eb_/.test(k)?['idle',.2,-28]:['idle',.4,-28]);
const H=require(process.env.H||'/tmp/w/h.js');let sharp=null;try{sharp=require('sharp');}catch(e){try{sharp=createRequire('/tmp/w/nd/x.js')('sharp');}catch(e2){}}
const {s,port}=await H.serve();const {b,c}=await H.open({vp:{width:640,height:480}});const p=await H.page(c,`http://localhost:${port}/${H.PV}/snowdef/?nodb&debug&hard3d&nohow&t=61d58755bacb3758`,m=>console.log(m));
await p.waitForFunction(()=>window.SV&&SV.ready,null,{timeout:60000});await p.evaluate(()=>{SV.pauseDraw=true;});fs.mkdirSync(TO,{recursive:true});
for(const k of L){const [cl,t,ry]=pose(k),u=await p.evaluate(([k,o])=>SV.snap(k,o),[k,{c:cl,t,ry,h:1024}]);
  await sharp(Buffer.from(u.split(',')[1],'base64')).trim({threshold:4}).resize({height:512,width:512,fit:'inside'}).webp({quality:86,alphaQuality:90}).toFile(TO+'/'+k+'.webp');if(ti<0)R[k]=sig(k);}
/* 주인공 얼굴(face/<동물>.webp): 다섯 무기가 모두 새 모델로 온 동물만. 덜 온 동물은 게임에서도 예전 몸이 나오므로 그대로 둠 */
const FD=TO===A+'/cut'?A+'/face':TO;for(const [a,h] of [['fox','fox'],['bear','bear'],['husky','husky'],['leopard','leopard'],['panda','redpanda'],['rabbit','rabbit']]){const W=['ball','sling','glaive','blaster','staff'].map(w=>'hr_'+h+'_'+w),k=W[0];if(!W.every(x=>M[x])||(ti<0&&R[k]===sig(k)&&nm[0]!=='all'))continue;
  const u=await p.evaluate(([k])=>SV.snap(k,{c:'idle',t:.4,ry:-14,h:512,head:.3,hy:-.03}),[k]);await sharp(Buffer.from(u.split(',')[1],'base64')).flatten({background:'#7f92cc'}).resize(256,256).webp({quality:86}).toFile(FD+'/'+a+'.webp');if(ti<0)R[k]=sig(k);}
if(ti<0)fs.writeFileSync(RF,JSON.stringify(R));console.log('찍음',L.length);await b.close();s.close();
