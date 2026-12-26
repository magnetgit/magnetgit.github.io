// 눈고개 수비대: 그림(색·노멀·거칠기와 금속)을 알맞은 크기의 WebP 로 줄이고, 캐릭터의 큰 그림은 glb 밖 3d/t/ 에 둬서 아종·무기끼리 한 파일을 같이 씀
// 이름 = 내용의 지문. 주인공(h-)은 휴대폰이 받는 반 크기(_m)도 함께 만든다(타워는 _lo 가 따로 있음)
import fs from 'fs';import crypto from 'crypto';import sharp from 'sharp';
const CAP={hr:{c:2048,n:2048,r:1024},tw:{c:1024,n:1024,r:512},lo:{c:512,n:512,r:256},etc:{c:1024,n:1024,r:512}};
const enc=(b,k,w,h)=>{let s=sharp(b);if(w)s=s.resize(w,h,{kernel:'lanczos3'});return s.webp({quality:k==='c'?86:k==='n'?88:80,smartSubsample:true,effort:5}).toBuffer();};
const mb=(w,h)=>w*h*4*1.333/1048576;
export async function tex(doc,n,lo,W){
  const M=new Map();for(const m of doc.getRoot().listMaterials()){const N=m.getNormalTexture(),R=m.getMetallicRoughnessTexture(),C=[m.getBaseColorTexture(),m.getEmissiveTexture()],O=m.getOcclusionTexture();
    if(N)M.set(N,'n');if(O&&O!==R)W.push(m.getName()+' 의 AO 는 거칠기 그림의 빨강에 합칠 것');if(R)M.set(R,'r');else if(O)M.set(O,'r');C.forEach(t=>t&&M.set(t,'c'));
    if(N&&m.getName()==='pal'&&m.getBaseColorTexture()&&m.getBaseColorTexture().getSize()[0]<=256)W.push('노멀이 있는 재질의 색이 작은 색판임');}
  const cap=CAP[lo?'lo':/^hr_/.test(n)?'hr':/^tw_/.test(n)?'tw':'etc'],o=[];let gpu=0,kb=0;
  for(const [t,k] of M){const [w0,h0]=t.getSize(),z=Math.min(1,cap[k]/Math.max(w0,h0)),w=Math.round(w0*z),h=Math.round(h0*z);
    if(z<1||t.getMimeType()!=='image/webp'){t.setImage(new Uint8Array(await enc(Buffer.from(t.getImage()),k,z<1?w:0,h))).setMimeType('image/webp');if(t.getURI())t.setURI('');}
    gpu+=mb(w,h);kb+=t.getImage().length/1024;if(w>64)o.push({c:'색',n:'노멀',r:'거칠기'}[k]+' '+w+'x'+h+' '+Math.round(t.getImage().length/1024)+'KB');}
  if(gpu>(lo?6:/^hr_/.test(n)?64:20))W.push('그림이 그래픽 메모리 '+gpu.toFixed(0)+'MB 를 씀');
  return o.length?o.join(', ')+' | 그래픽 메모리 '+gpu.toFixed(1)+'MB':'';
}
/* 완성된 glb 에서 8KB 넘는 그림을 떼어 밖에 씀. 그림 자리(bufferView)를 빼고 번호를 다시 매김 */
export function apart(bin,n,dir){
  if(!/^(tw|hr)_/.test(n))return bin;
  const b=Buffer.from(bin),jl=b.readUInt32LE(12),J=JSON.parse(b.subarray(20,20+jl)),B=b.subarray(28+jl),gone=new Set();
  for(const i of J.images||[]){const v=J.bufferViews[i.bufferView],d=B.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);if(d.length<8192||i.mimeType!=='image/webp')continue;
    const id=(/^hr_/.test(n)?'h-':'t-')+crypto.createHash('sha1').update(d).digest('hex').slice(0,10);fs.mkdirSync(dir+'/t',{recursive:true});fs.writeFileSync(dir+'/t/'+id+'.webp',d);
    gone.add(i.bufferView);delete i.bufferView;delete i.name;i.uri='t/'+id+'.webp';}
  if(!gone.size)return bin;for(const t of J.textures||[])delete t.name;
  const map=[],V=[],out=[];let at=0;J.bufferViews.forEach((v,i)=>{if(gone.has(i))return;map[i]=V.length;V.push(v);const x=v.extensions&&(v.extensions.EXT_meshopt_compression||v.extensions.KHR_meshopt_compression),q=x||v;if((q.buffer||0)!==0)return;
    const d=B.subarray(q.byteOffset||0,(q.byteOffset||0)+q.byteLength);out.push(d);q.byteOffset=at;at+=d.length;const pad=(4-at%4)%4;if(pad){out.push(Buffer.alloc(pad));at+=pad;}});
  const fix=o=>{if(o&&typeof o==='object')for(const k in o)if(k==='bufferView'&&typeof o[k]==='number')o[k]=map[o[k]];else fix(o[k]);};fix(J.accessors);fix(J.images);J.bufferViews=V;J.buffers[0].byteLength=at;
  let j=Buffer.from(JSON.stringify(J));j=Buffer.concat([j,Buffer.alloc((4-j.length%4)%4,32)]);const h=Buffer.alloc(20),c=Buffer.alloc(8);h.write('glTF',0);h.writeUInt32LE(2,4);h.writeUInt32LE(28+j.length+at,8);h.writeUInt32LE(j.length,12);h.write('JSON',16);c.writeUInt32LE(at,0);c.write('BIN\0',4);
  return Buffer.concat([h,j,c,...out]);
}
/* 주인공의 반 크기 그림(휴대폰). 이미 있으면 건너뜀. 쓰지 않는 그림은 지움 */
export async function tidy(dir){
  const D=dir+'/t';if(!fs.existsSync(D))return;const use=new Set();
  for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.glb'))){const b=fs.readFileSync(dir+'/'+f);for(const i of JSON.parse(b.subarray(20,20+b.readUInt32LE(12))).images||[])if(i.uri)use.add(i.uri.slice(2));}
  let mk=0,rm=0;for(const f of fs.readdirSync(D)){if(!use.has(f.replace('_m.webp','.webp'))){fs.unlinkSync(D+'/'+f);rm++;continue;}
    if(/^h-\w+(?<!_m)\.webp$/.test(f)&&!fs.existsSync(D+'/'+f.replace('.webp','_m.webp'))){const s=await sharp(D+'/'+f).metadata();fs.writeFileSync(D+'/'+f.replace('.webp','_m.webp'),await sharp(D+'/'+f).resize(s.width>>1||1,s.height>>1||1).webp({quality:86,smartSubsample:true}).toBuffer());mk++;}}
  console.log('밖에 둔 그림',use.size,'휴대폰용 새로 만듦',mk,'안 쓰는 것 지움',rm);
}
