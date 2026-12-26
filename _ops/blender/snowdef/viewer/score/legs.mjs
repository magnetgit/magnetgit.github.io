// 다리·발끝·팔 재기: node legs.mjs all (three 와 미리보기 폴더 경로는 아래를 고쳐 씀)
import * as T from '/tmp/sc/node_modules/three/build/three.module.js';
import {GLTFLoader} from '/tmp/sc/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '/tmp/sc/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';
import fs from 'fs';
globalThis.self=globalThis;globalThis.ProgressEvent=class{};
await MeshoptDecoder.ready;
const D='/tmp/g51/pv3-f50e67874c58/',S=D+'assets/snowdef/3d/',P='/mnt/project-files/';
export async function load(p){const b=fs.readFileSync(p),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n).toString());
  delete j.textures;delete j.images;delete j.samplers;j.materials=(j.materials||[]).map(m=>({name:m.name}));j.extensionsUsed=(j.extensionsUsed||[]).filter(e=>/meshopt|quant/.test(e));
  j.extensionsRequired=(j.extensionsRequired||[]).filter(e=>/meshopt|quant/.test(e));
  let s=Buffer.from(JSON.stringify(j));while(s.length%4)s=Buffer.concat([s,Buffer.from(' ')]);const rest=b.subarray(20+n),h=Buffer.alloc(20);h.writeUInt32LE(0x46546C67,0);h.writeUInt32LE(2,4);h.writeUInt32LE(20+s.length+rest.length,8);h.writeUInt32LE(s.length,12);h.write('JSON',16);
  const o=Buffer.concat([h,s,rest]);const l=new GLTFLoader();l.setMeshoptDecoder(MeshoptDecoder);return l.parseAsync(o.buffer.slice(o.byteOffset,o.byteOffset+o.length),'');}
const A={th:['thighL','thiL'],sh:['shinL','shiL'],ft:['footL','fooL'],ua:['uarmL','uarL'],fa:['farmL','farL'],ha:['handL','hanL']};
const deg=180/Math.PI,V=()=>new T.Vector3();
export function measure(g,clips){const root=g.scene,B={};root.traverse(o=>{if(o.isBone||/^(hips|chest)$/.test(o.name))B[o.name]=o;});
  const f=(k,s)=>{for(const n of A[k]){const q=B[n.replace(/L$/,s)];if(q)return q;}};const L={},sd=['L','R'];sd.forEach(s=>{L[s]={};for(const k in A)L[s][k]=f(k,s);});
  if(!L.L.ft||!L.L.sh)return {err:'다리 뼈 없음'};
  const mx=new T.AnimationMixer(root),idle=clips.idle;mx.clipAction(idle).play();mx.setTime(0);root.updateMatrixWorld(true);
  const wp=o=>o.getWorldPosition(V());const leg=wp(L.L.th).distanceTo(wp(L.L.sh))+wp(L.L.sh).distanceTo(wp(L.L.ft));
  const foot={};for(const s of sd){const bo=L[s].ft,pts=[];root.traverse(m=>{if(!m.isSkinnedMesh)return;const i=m.skeleton.bones.indexOf(bo);if(i<0)return;const geo=m.geometry,I=geo.attributes.skinIndex,W=geo.attributes.skinWeight,po=geo.attributes.position,M=m.skeleton.boneInverses[i].clone().multiply(m.bindMatrix);
      for(let v=0;v<po.count;v++)for(let c=0;c<4;c++)if(I.getComponent(v,c)===i&&W.getComponent(v,c)>.6)pts.push(new T.Vector3().fromBufferAttribute(po,v).applyMatrix4(M));});
    if(pts.length<8){foot[s]=null;continue;}
    const w=pts.map(p=>p.clone().applyMatrix4(bo.matrixWorld)),y0=Math.min(...w.map(p=>p.y)),y1=Math.max(...w.map(p=>p.y)),lo=w.map((p,i)=>[p,i]).filter(q=>q[0].y<y0+(y1-y0)*.35);
    let mx_=0,mz=0;lo.forEach(q=>{mx_+=q[0].x;mz+=q[0].z;});mx_/=lo.length;mz/=lo.length;const an=wp(bo);
    const wd=t=>{const c=Math.cos(t),s=Math.sin(t);let a=1e9,b=-1e9;for(const q of lo){const v=q[0].x*c-q[0].z*s;if(v<a)a=v;if(v>b)b=v;}return b-a;};let bt=0,bw=1e9,lw=0;for(let i=-90;i<90;i++){const w=wd(i/deg);if(w<bw){bw=w;bt=i/deg;}}lw=wd(bt+Math.PI/2);const asp=lw/bw;let dx=Math.sin(bt),dz=Math.cos(bt);
    /* 발끝 쪽: 발목에서 더 멀리 나간 쪽 */{let f=0,k=0;for(const q of lo){const v=(q[0].x-an.x)*dx+(q[0].z-an.z)*dz;if(v>f)f=v;if(-v>k)k=-v;}if(k>f){dx=-dx;dz=-dz;}}
    const pr=lo.map(q=>[(q[0].x-mx_)*dx+(q[0].z-mz)*dz,q[1]]).sort((p,q)=>p[0]-q[0]),k=Math.max(2,Math.round(pr.length*.06)),av=r=>{const v=V();r.forEach(q=>v.add(pts[q[1]]));return v.multiplyScalar(1/r.length);};
    foot[s]={asp,heel:av(pr.slice(0,k)),toe:av(pr.slice(-k)),sole:lo.filter((q,i)=>i%Math.ceil(lo.length/60)===0).map(q=>pts[q[1]])};}
  function run(c,N){mx.stopAllAction();const ac=mx.clipAction(c);ac.reset().play();const R=[];for(let i=0;i<N;i++){mx.setTime(Math.min(c.duration*i/N,c.duration-1e-3));root.updateMatrixWorld(true);const r={t:c.duration*i/N};
      const hL=wp(L.L.th),hR=wp(L.R.th),mid=hL.clone().add(hR).multiplyScalar(.5);r.hipY=Math.atan2(hR.z-hL.z,hL.x-hR.x)*deg;r.hy=mid.y;r.mx=mid.x;r.mz=mid.z;
      if(L.L.ua){const a=wp(L.L.ua),b=wp(L.R.ua);r.shY=Math.atan2(b.z-a.z,a.x-b.x)*deg;const cm=a.add(b).multiplyScalar(.5).sub(mid);r.lean=Math.atan2(cm.z,cm.y)*deg;}
      for(const s of sd){const o=s==='L'?1:-1,q=r[s]={},h=wp(L[s].th),k=wp(L[s].sh),a=wp(L[s].ft),u=k.clone().sub(h).normalize(),l=a.clone().sub(k).normalize();q.x=(a.x)*o;q.z=a.z;q.y=a.y;q.rx=(a.x-mid.x)*o;q.rz=a.z-mid.z;q.hip=Math.atan2(u.z,-u.y)*deg;q.kn=u.angleTo(l)*deg;
        const m=k.clone().sub(h.clone().add(a).multiplyScalar(.5));q.ky=Math.atan2(m.x*o,m.z)*deg;
        if(foot[s]){const M=L[s].ft.matrixWorld,he=foot[s].heel.clone().applyMatrix4(M),to=foot[s].toe.clone().applyMatrix4(M),d=to.clone().sub(he).normalize();q.toe=Math.atan2(d.x*o,d.z)*deg;q.pit=Math.asin(d.y)*deg;q.an=l.angleTo(d)*deg;q.min=Math.min(...foot[s].sole.map(p=>p.clone().applyMatrix4(M).y));q.hh=he.y;q.th=to.y;}
        if(L[s].ua){const A0=wp(L[s].ua),A1=wp(L[s].fa),A2=wp(L[s].ha),v=A1.clone().sub(A0).normalize();q.arm=Math.atan2(v.z,-v.y)*deg;q.lat=Math.asin(v.x*o)*deg;q.el=v.angleTo(A2.clone().sub(A1).normalize())*deg;q.hz=(A2.z-mid.z);q.hx=(A2.x-mid.x)*o;}}
      R.push(r);}return R;}
  return {leg,asp:foot.L&&foot.L.asp,toeBone:Object.keys(B).some(n=>/^toe/i.test(n)),run};}
export async function hero(an){const g=await load(D+'assets/board/chr2/'+an+'.glb'),j=JSON.parse(fs.readFileSync(D+'assets/snowdef/hero/'+an+'.json')),cl={};for(const n in j.clips){const c=j.clips[n],t=Float32Array.from(c.i,i=>i/(c.n-1)*c.dur),tr=[];for(const b in c.q)tr.push(new T.QuaternionKeyframeTrack(b+'.quaternion',c.q[b].length===4?[0]:t,c.q[b]));if(c.hips)tr.push(new T.VectorKeyframeTrack('hips.position',t,c.hips));cl[n]=new T.AnimationClip(n,c.dur,tr);cl[n].rel=c.rel;}return [g,cl];}
const mm=(a)=>[Math.min(...a),Math.max(...a)],avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
export function sum(M,cl,mv,at){const N=48,o={leg:M.leg,asp:M.asp,toeBone:M.toeBone},I=M.run(cl.idle,12),LG=M.leg;o.idW=avg(I.map(r=>r.L.x+r.R.x))/LG*100;o.idT=['L','R'].map(s=>avg(I.map(r=>r[s].toe)));
  if(mv){const R=M.run(mv,N),g=Math.min(...R.flatMap(r=>[r.L.min,r.R.min])),ct={L:[],R:[]};for(const s of ['L','R'])ct[s]=R.filter(r=>r[s].min<g+.05*LG);
    o.dur=mv.duration;o.mvW=(avg(ct.L.map(r=>r.L.rx))+avg(ct.R.map(r=>r.R.rx)))/LG*100;o.mvT=['L','R'].map(s=>avg(ct[s].map(r=>r[s].toe)));o.stance=(ct.L.length+ct.R.length)/2/N*100;
    o.fz=mm(R.flatMap(r=>[r.L.rz,r.R.rz])).map(v=>v/LG*100);o.fz.push((o.fz[0]+o.fz[1])/2);o.ank=['L','R'].map(s=>{const q=mm(R.map(r=>r[s].an));return q[1]-q[0];});o.kn=mm(R.map(r=>r.L.kn));o.hip=mm(R.map(r=>r.L.hip));
    o.kyaw=['L','R'].map(s=>{const b=R.reduce((p,r)=>r[s].kn>p[s].kn?r:p);return b[s].ky;});o.lean=avg(R.map(r=>r.lean||0));o.heel=Math.max(...R.map(r=>r.L.hh-g))/LG*100;
    if(R[0].L.el!=null){o.el=['L','R'].map(s=>mm(R.map(r=>r[s].el)));o.arm=['L','R'].map(s=>mm(R.map(r=>r[s].arm)));o.lat=['L','R'].map(s=>mm(R.map(r=>r[s].lat)));o.shr=mm(R.map(r=>r.shY));}o.hpr=mm(R.map(r=>r.hipY));}
  o.at={};for(const n in at){const R=M.run(at[n],60),i0=R[0],x={};x.mv=['L','R'].map(s=>Math.max(...R.map(r=>Math.hypot(r[s].x-i0[s].x,r[s].z-i0[s].z)))/LG*100);x.lift=['L','R'].map(s=>Math.max(...R.map(r=>r[s].min-i0[s].min))/LG*100);x.heel=['L','R'].map(s=>Math.max(...R.map(r=>(r[s].hh-r[s].th)-(i0[s].hh-i0[s].th)))/LG*100);
    x.trot=['L','R'].map(s=>{const q=mm(R.map(r=>r[s].toe));return q[1]-q[0];});x.toe=['L','R'].map(s=>avg(R.map(r=>r[s].toe)));x.W=mm(R.map(r=>(r.L.x+r.R.x)/LG*100));x.dz=mm(R.map(r=>(r.L.z-r.R.z)/LG*100));x.kn=['L','R'].map(s=>{const q=mm(R.map(r=>r[s].kn));return q[1]-q[0];});x.hp=mm(R.map(r=>r.hipY));x.sh=mm(R.map(r=>r.shY||0));x.hy=(m=>(m[1]-m[0])/LG*100)(mm(R.map(r=>r.hy)));x.dur=at[n].duration;o.at[n]=x;}
  return o;}
if(process.argv[2]==='all'){const out={},I3=fs.readdirSync(S).filter(f=>/^(hr_|mb_|tw_)/.test(f)&&!/_(lo|xs|break)\.glb|tw_log|tw_flame/.test(f)).map(f=>[f.replace('.glb',''),S+f]);
  for(const q of ['ott','ott_a','ott_b','alp','alp_a','alp_b','racc','racc_a','racc_b','wal','wal_a','wal_b'])I3.push(['tw_'+q+'(v4)',P+'tw_'+q+'_v4.glb']);I3.push(['hr_fox_ball(v3)',P+'hr_fox_ball_v3.glb']);
  for(const [n,p] of I3)try{const g=await load(p),c={};g.animations.forEach(a=>c[a.name]=a);const M=measure(g,c);if(M.err){out[n]=M;continue;}const at={};for(const k of ['attack','attack2','charge','fire'])if(c[k])at[k]=c[k];out[n]=sum(M,c,c.move,at);}catch(e){out[n]={err:e.message};}
  for(const an of ['fox','bear','rabbit','panda','leopard','husky']){const [g,c]=await hero(an);for(const w of ['ball','sling','glaive','blaster','staff']){const M=measure(g,{idle:c['idle_'+w]});out['임시 '+an+' '+w]=sum(M,{idle:c['idle_'+w]},c['run_'+w],{attack:c['atk_'+w]});}}
  fs.writeFileSync('/tmp/sc/leg/out.json',JSON.stringify(out));}
