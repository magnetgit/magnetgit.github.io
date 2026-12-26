/* 새 몸 비율에 맞추기: 모델 안의 뼈와 점으로 키, 다리 길이, 걷는 빠르기를 잼(이름표 json 의 옛 값에 기대지 않게).
   body = 무기·손을 뺀 몸의 꼭대기, leg = 허벅지 뼈 높이, move/charge = 디딘 발이 뒤로 가는 빠르기(모두 배율 곱하기 전)
   따로 돌리기: node fit.mjs <assets/snowdef 폴더> [이름…]  → 지금 들어 있는 값과 견줌 */
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const at=(o,t,n)=>{let i=0;while(i<o.t.length-1&&o.t[i+1]<=t)i++;const j=Math.min(i+1,o.t.length-1),a=o.v.getElement(i,Array(n)),b=o.v.getElement(j,Array(n)),u=j>i?Math.max(0,Math.min(1,(t-o.t[i])/(o.t[j]-o.t[i]))):0;let s=1;if(n===4&&a.reduce((q,x,k)=>q+x*b[k],0)<0)s=-1;const r=a.map((x,k)=>x+(s*b[k]-x)*u),l=n===4?Math.hypot(...r)||1:1;return r.map(x=>x/l);};
const qr=(q,v)=>{const [x,y,z,w]=q,c=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],t=c([x,y,z],v).map(k=>2*k),u=c([x,y,z],t);return v.map((k,i)=>k+w*t[i]+u[i]);};
const mul=(m,p)=>[0,1,2].map(i=>m[i]*p[0]+m[4+i]*p[1]+m[8+i]*p[2]+m[12+i]);
const NOTBODY=/^(w_|sock_|prop|ball$|hand|finger|thumb|index|middle|ring|pinky|f_)/i;
export function fit(doc){const R=doc.getRoot(),o={};
  let top=-1e9,all=-1e9,low=1e9;
  for(const n of R.listNodes()){const m=n.getMesh(),s=n.getSkin();if(!m)continue;const J=s?s.listJoints():[],I=s&&s.getInverseBindMatrices(),jm=J.map((j,i)=>[j.getWorldMatrix(),I.getElement(i,[])]),bad=J.map(j=>{for(let q=j;q&&q.getName;q=q.getParentNode())if(NOTBODY.test(q.getName()))return true;return false;}),nw=n.getWorldMatrix(),held=(()=>{for(let q=n;q&&q.getName;q=q.getParentNode())if(NOTBODY.test(q.getName()))return true;return false;})();
    for(const p of m.listPrimitives()){const P=p.getAttribute('POSITION'),A=p.getAttribute('JOINTS_0'),W=p.getAttribute('WEIGHTS_0');for(let i=0;i<P.getCount();i++){let v=P.getElement(i,[]),y,b=held;if(s&&A){const a=A.getElement(i,[]),w=W.getElement(i,[]);let t=0,k=0,q=0;y=0;a.forEach((j,e)=>{if(!w[e])return;y+=w[e]*mul(jm[j][0],mul(jm[j][1],v))[1];t+=w[e];if(bad[j])q+=w[e];});y/=t||1;b=q>.3*t;}else y=mul(nw,v)[1];
      all=Math.max(all,y);low=Math.min(low,y);if(!b)top=Math.max(top,y);}}}
  o.all=all;o.body=top;o.low=low;
  const T=R.listNodes().find(n=>/^(thigh|upleg|legU|upperleg|leg)[._]?L$/i.test(n.getName()));if(T)o.leg=T.getWorldTranslation()[1];
  for(const an of ['move','charge']){const a=R.listAnimations().find(a=>a.getName()===an);if(!a)continue;const tr={};let D=0,S=9;for(const c of a.listChannels()){const n=c.getTargetNode();if(!n)continue;const t=c.getSampler().getInput().getArray();tr[n.getName()+'.'+c.getTargetPath()]={t,v:c.getSampler().getOutput()};D=Math.max(D,t.at(-1));S=Math.min(S,t[0]);}
    const W=(n,t)=>{let p=[0,0,0];for(;n&&n.getTranslation;n=n.getParentNode()){const N=n.getName(),s=tr[N+'.scale'],r=tr[N+'.rotation'],q=tr[N+'.translation'];p=qr(r?at(r,t,4):n.getRotation(),p.map((x,i)=>x*(s?at(s,t,3):n.getScale())[i])).map((x,i)=>x+(q?at(q,t,3):n.getTranslation())[i]);}return p;};
    const F=R.listNodes().filter(n=>/^(foot|paw)[._]?[LR]$|^leg[FB]3/i.test(n.getName())),V=[],N=90;for(const n of F){const P=[];for(let i=0;i<=N;i++)P.push(W(n,S+(D-S)*i/N));const y=P.map(p=>p[1]),lo=Math.min(...y),hi=Math.max(...y);if(hi-lo<.01)continue;for(let i=1;i<=N;i++)if(y[i]<lo+(hi-lo)*.12&&y[i-1]<lo+(hi-lo)*.12)V.push(-(P[i][2]-P[i-1][2])/(D-S)*N);}
    if(V.length){V.sort((x,y)=>x-y);o[an]=V[V.length>>1];}}
  return o;}
if(process.argv[1]===fileURLToPath(import.meta.url)){const {NodeIO}=await import('@gltf-transform/core'),{ALL_EXTENSIONS}=await import('@gltf-transform/extensions'),{MeshoptDecoder}=await import('meshoptimizer');await MeshoptDecoder.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
  const dir=process.argv[2]+'/3d',L=JSON.parse(fs.readFileSync(dir+'/list.json')).models,N=process.argv.slice(3);for(const n of N.length?N:Object.keys(L).filter(n=>/^(tw|mb|hr)_/.test(n)&&L[n].c.move)){if(/_(lo|xs)$/.test(n)&&!N.length)continue;const f=fit(await io.read(path.join(dir,n+'.glb'))),s=L[n].scale||1,x=v=>v==null?'-':(v*s).toFixed(2),sp=L[n].speed||{};
    console.log(n.padEnd(20),'몸',x(f.body),'전체',x(f.all),'다리',x(f.leg),'적힌 h',L[n].h??'-','| 걷기 잼',f.move==null?'-':f.move.toFixed(2),x(f.move),'적힘',sp.move??'-',sp.charge?'| 돌진 잼 '+f.charge?.toFixed(2)+' 적힘 '+sp.charge:'');}}
