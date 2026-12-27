// 색 그림과 작은 모양을 규칙으로 고치는 도구. 뼈, 동작, 이름은 그대로 둔다. 쓰는 법은 art.mjs
import fs from 'fs';import path from 'path';import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';import sharp from 'sharp';import {apart} from '../tex.mjs';
await MeshoptDecoder.ready;await MeshoptEncoder.ready;
export const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
io.setVertexLayout('separate');   // three 의 섞인 꼭짓점 배열은 게임 코드가 못 읽음
const mul=(a,b)=>{const o=new Float64Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s;}return o;};
const inv3=m=>{const[a,b,c,,d,e,f,,g,h,i]=m,A=e*i-f*h,B=c*h-b*i,C=b*f-c*e,D=1/(a*A+d*B+g*C);return[A*D,B*D,C*D,(f*g-d*i)*D,(a*i-c*g)*D,(c*d-a*f)*D,(d*h-e*g)*D,(b*g-a*h)*D,(a*e-b*d)*D];};
export const hsv=(r,g,b)=>{const M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m;let h=0;if(d)h=M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4;return[h*60,M?d/M:0,M];};
export const L=o=>.3*o.r+.59*o.g+.11*o.b;
export const mix=(o,c,k)=>{o.r+=(c[0]-o.r)*k;o.g+=(c[1]-o.g)*k;o.b+=(c[2]-o.b)*k;};
export const hex=s=>[1,3,5].map(i=>parseInt(s.substr(i,2),16)/255);
export const tint=(o,c,ref,k=1,g=1)=>{const q=(Math.max(.02,L(o))/ref)**g;mix(o,c.map(v=>Math.min(1,v*q)),k);};   // 무늬(밝기)는 살리고 색만 바꿈
export const gain=(o,k)=>{o.r*=k;o.g*=k;o.b*=k;};
export const sat=(o,k)=>{const l=L(o);o.r=l+(o.r-l)*k;o.g=l+(o.g-l)*k;o.b=l+(o.b-l)*k;};
export const st=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);};
/* 한 기본도형의 꼭짓점: 묶음 자세(서 있는 처음 모양) 좌표와 가장 센 뼈 */
export function verts(node,p){
  const P=p.getAttribute('POSITION'),N=p.getAttribute('NORMAL'),U=p.getAttribute('TEXCOORD_0'),J=p.getAttribute('JOINTS_0'),W=p.getAttribute('WEIGHTS_0'),sk=node.getSkin(),n=P.getCount(),V=[];
  let M=null,names=[];if(sk){const js=sk.listJoints(),I=sk.getInverseBindMatrices(),e=[];names=js.map(j=>j.getName());M=js.map((j,i)=>mul(j.getWorldMatrix(),I.getElement(i,e)));}else M=[node.getWorldMatrix()];
  const a=[],b=[],u=[],j=[],w=[];
  for(let i=0;i<n;i++){P.getElement(i,a);N.getElement(i,b);U&&U.getElement(i,u);const m=new Float64Array(16);let bi=0,bw=-1,T=0;if(sk){J.getElement(i,j);W.getElement(i,w);for(let k=0;k<4;k++){if(!w[k])continue;T+=w[k];if(w[k]>bw){bw=w[k];bi=j[k];}for(let q=0;q<16;q++)m[q]+=M[j[k]][q]*w[k];}for(let q=0;q<16;q++)m[q]/=T||1;}else m.set(M[0]);
    const t=(c,v)=>m[c]*v[0]+m[4+c]*v[1]+m[8+c]*v[2],nx=t(0,b),ny=t(1,b),nz=t(2,b),l=Math.hypot(nx,ny,nz)||1;
    V.push({x:t(0,a)+m[12],y:t(1,a)+m[13],z:t(2,a)+m[14],nx:nx/l,ny:ny/l,nz:nz/l,u:u[0],v:u[1],bone:names[bi]||node.getName(),m,i});}
  return V;
}
/* 고친 좌표를 되돌려 적음 */
function put(p,V){const P=p.getAttribute('POSITION'),F=new Float32Array(V.length*3);let k=0;V.forEach((v,i)=>{const d=inv3(v.m),x=v.x-v.m[12],y=v.y-v.m[13],z=v.z-v.m[14];F[i*3]=d[0]*x+d[3]*y+d[6]*z;F[i*3+1]=d[1]*x+d[4]*y+d[7]*z;F[i*3+2]=d[2]*x+d[5]*y+d[8]*z;});
  const o=[];let lim=1;if(P.getNormalized())for(const q of F)lim=Math.max(lim,Math.abs(q));
  if(P.getNormalized()&&lim<=1){const q=P.clone();for(let i=0;i<V.length;i++)q.setElement(i,[F[i*3],F[i*3+1],F[i*3+2]]);p.setAttribute('POSITION',q);}else{const q=P.clone().setNormalized(false).setArray(F);p.setAttribute('POSITION',q);}
  // 모양이 바뀐 자리의 법선은 그대로 둔다(크게 바꾸지 않음)
}
/* 텍셀마다 표면 좌표를 구해 fn 을 부름 */
async function paint(img,prims,fn,q){
  const {data,info}=await sharp(Buffer.from(img)).ensureAlpha().raw().toBuffer({resolveWithObject:true}),w=info.width,h=info.height,D=Float32Array.from(data,v=>v/255),A=new Array(w*h);
  for(const {V,I,mat} of prims)for(let t=0;t<I.length;t+=3){const a=V[I[t]],b=V[I[t+1]],c=V[I[t+2]];if(!Number.isFinite(a.u))continue;const f=v=>v-Math.floor(Math.min(a[v],b[v],c[v])+1e-4),U=k=>(k.u-Math.floor(Math.min(a.u,b.u,c.u)+1e-4))*w-.5,Y=k=>(k.v-Math.floor(Math.min(a.v,b.v,c.v)+1e-4))*h-.5;
    const x0=U(a),y0=Y(a),x1=U(b),y1=Y(b),x2=U(c),y2=Y(c),d=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0),lx=Math.max(0,Math.floor(Math.min(x0,x1,x2))),hx=Math.min(w-1,Math.ceil(Math.max(x0,x1,x2))),ly=Math.max(0,Math.floor(Math.min(y0,y1,y2))),hy=Math.min(h-1,Math.ceil(Math.max(y0,y1,y2)));if((hx-lx)*(hy-ly)>w*h*.5)continue;
    for(let y=ly;y<=hy;y++)for(let x=lx;x<=hx;x++){let s=0,r=0;if(Math.abs(d)>1e-9){s=((x-x0)*(y2-y0)-(x2-x0)*(y-y0))/d;r=((x1-x0)*(y-y0)-(x-x0)*(y1-y0))/d;}const e=.6/Math.max(1,Math.sqrt(Math.abs(d)));if(s<-e||r<-e||s+r>1+e)continue;const i=y*w+x,o=1-s-r,inside=s>=0&&r>=0&&s+r<=1;if(A[i]&&(A[i].in||!inside))continue;
      A[i]={in:inside,mat,bone:o>=s&&o>=r?a.bone:s>=r?b.bone:c.bone,x:a.x*o+b.x*s+c.x*r,y:a.y*o+b.y*s+c.y*r,z:a.z*o+b.z*s+c.z*r,nx:a.nx*o+b.nx*s+c.nx*r,ny:a.ny*o+b.ny*s+c.ny*r,nz:a.nz*o+b.nz*s+c.nz*r};}}
  let F=[];for(let i=0;i<A.length;i++)if(A[i])F.push(i);                                 // 가장자리 여백까지 같은 규칙으로
  for(let k=0;k<10&&F.length;k++){const G=[];for(const i of F){const x=i%w,y=i/w|0;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Y=y+b,j=Y*w+X;if(X<0||Y<0||X>=w||Y>=h||A[j])continue;A[j]=A[i];G.push(j);}}F=G;}
  let n=0;const o={};for(let i=0;i<A.length;i++){const s=A[i];if(!s)continue;const k=i*4;o.r=D[k];o.g=D[k+1];o.b=D[k+2];const[hh,ss,vv]=hsv(o.r,o.g,o.b);o.h=hh;o.s=ss;o.v=vv;o.x=s.x;o.y=s.y;o.z=s.z;o.nx=s.nx;o.ny=s.ny;o.nz=s.nz;o.bone=s.bone;o.mat=s.mat;o.tu=(i%w)/w;o.tv=(i/w|0)/h;const a=o.r,b=o.g,c=o.b;fn(o);if(o.r!==a||o.g!==b||o.b!==c)n++;for(const[z,c]of[[0,o.r],[1,o.g],[2,o.b]])data[k+z]=Math.max(0,Math.min(255,Math.round(c*255)));}
  let s=sharp(data,{raw:{width:w,height:h,channels:4}});if(info.channels<4||!q.alpha)s=s.removeAlpha();return {n:n/A.length,b:await s.webp({quality:q.q||90,smartSubsample:true,effort:4}).toBuffer(),w,h};
}
/* r: {col:{재질정규식:fn}, orm:{…}, emi:{…}, geo:[fn(점들,재질,v)], set:fn(doc)} */
export async function run(src,dst,name,r,cache){
  const doc=await io.read(src),R=doc.getRoot(),by=new Map();
  for(const n of R.listNodes()){const m=n.getMesh();if(!m)continue;m.listPrimitives().forEach(p=>{const mt=p.getMaterial(),V=verts(n,p),I=p.getIndices()?p.getIndices().getArray():V.map((_,i)=>i);if(!by.has(mt))by.set(mt,[]);by.get(mt).push({p,V,I,mat:mt.getName(),mesh:n.getName()});});}
  const all=[...by.values()].flat();
  // 그림은 고치기 전 모양의 좌표로 칠한다
  const TX=new Map();for(const [k,get] of [['col','getBaseColorTexture'],['orm','getMetallicRoughnessTexture'],['emi','getEmissiveTexture']])for(const [re,fn] of Object.entries(r[k]||{}))for(const [mt,ps] of by)if(new RegExp(re).test(mt.getName())&&mt[get]()){const t=mt[get]();const e=TX.get(t)||{fn,k,ps:[]};e.ps.push(...ps);TX.set(t,e);}
  const log=[];for(const [t,e] of TX){const key=e.k+(t.getURI()||'')+(t.getURI()?'':'#'+name+R.listTextures().indexOf(t));let q=cache.get(key);if(!q){q=await paint(t.getImage(),e.ps,e.fn,{q:e.k==='orm'?84:90,alpha:[...by.keys()].some(m=>m.getBaseColorTexture()===t&&m.getAlphaMode()!=='OPAQUE')});cache.set(key,q);}t.setImage(new Uint8Array(q.b)).setMimeType('image/webp').setURI('');log.push(`${e.k} ${(q.n*100).toFixed(0)}%`);}
  if(r.geo){const ch=new Set();r.geo(all,ch);for(const g of all)if(ch.has(g))put(g.p,g.V);log.push('모양 '+ch.size);}
  r.set&&r.set(doc);
  for(const g of all)for(const s of g.p.listSemantics())g.p.getAttribute(s).setSparse(false);R.listTextures().forEach(t=>t.setURI(''));const wx=ALL_EXTENSIONS.find(e=>e.EXTENSION_NAME==='EXT_texture_webp');if(TX.size&&wx)doc.createExtension(wx).setRequired(true);let bin=Buffer.from(await io.writeBinary(doc));if(r.apart!==false&&!/_xs/.test(dst))bin=apart(bin,path.basename(dst).replace(/_xs\.glb$/,'').replace('.glb',''),path.dirname(dst));
  fs.writeFileSync(dst,bin);console.log(path.basename(dst),fs.statSync(src).size>>10,'→',bin.length>>10,'KB',log.join(' '));
}
/* 고르는 점들을 가운데에서 키움 */
export function grow(all,ch,on,k,at){const pts=[];for(const g of all)for(const v of g.V)if(on(v,g))pts.push([g,v]);if(!pts.length)return;const c=at||['x','y','z'].map(a=>{let lo=1e9,hi=-1e9;for(const[,v]of pts){lo=Math.min(lo,v[a]);hi=Math.max(hi,v[a]);}return(lo+hi)/2;});const K=typeof k==='number'?[k,k,k]:k;for(const[g,v]of pts){v.x=c[0]+(v.x-c[0])*K[0];v.y=c[1]+(v.y-c[1])*K[1];v.z=c[2]+(v.z-c[2])*K[2];ch.add(g);}return[pts.length,c];}
export function puff(all,ch,f){const M=new Map(),key=v=>[v.x,v.y,v.z].map(q=>Math.round(q*4000)).join();   // 같은 자리에 겹친 점은 같은 쪽으로 밀어 틈이 벌어지지 않게 함
  for(const g of all)for(const v of g.V){v.k=key(v);const m=M.get(v.k)||[0,0,0,0,0];m[0]+=v.nx;m[1]+=v.ny;m[2]+=v.nz;m[3]+=f(v,g);m[4]++;M.set(v.k,m);}
  for(const g of all){let k=0;for(const v of g.V){const m=M.get(v.k),d=m[3]/m[4],l=Math.hypot(m[0],m[1],m[2]);if(d&&l>.05*m[4]){v.x+=m[0]/l*d;v.y+=m[1]/l*d;v.z+=m[2]/l*d;k++;}}if(k)ch.add(g);}}
/* 이어진 덩어리(귀걸이, 보석, 이빨처럼 따로 떨어진 조각)로 나눔 → [{g,v:[점],c:[가운데],s:[크기]}] */
export function isles(all){const out=[];for(const g of all){const n=g.V.length,P=[...Array(n).keys()],f=i=>{while(P[i]!==i)i=P[i]=P[P[i]];return i;},K=new Map();g.V.forEach((v,i)=>{const k=[v.x,v.y,v.z].map(q=>Math.round(q*2000)).join();if(K.has(k))P[f(i)]=f(K.get(k));else K.set(k,i);});for(let t=0;t<g.I.length;t+=3){P[f(g.I[t])]=f(g.I[t+1]);P[f(g.I[t+2])]=f(g.I[t+1]);}
  const M=new Map();g.V.forEach((v,i)=>{const r=f(i);if(!M.has(r))M.set(r,[]);M.get(r).push(v);});for(const v of M.values()){const lo=[9,9,9],hi=[-9,-9,-9];for(const q of v)['x','y','z'].forEach((a,i)=>{lo[i]=Math.min(lo[i],q[a]);hi[i]=Math.max(hi[i],q[a]);});out.push({g,v,c:lo.map((a,i)=>(a+hi[i])/2),s:lo.map((a,i)=>hi[i]-a),bone:v[0].bone});}}return out;}
export function big(ch,L,k,at){for(const e of L){const c=at||e.c,K=typeof k==='number'?[k,k,k]:k;for(const v of e.v){v.x=c[0]+(v.x-c[0])*K[0];v.y=c[1]+(v.y-c[1])*K[1];v.z=c[2]+(v.z-c[2])*K[2];}ch.add(e.g);}}
