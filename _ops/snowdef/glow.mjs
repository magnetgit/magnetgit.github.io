// 발광 지도만 더하는 도구: 모양·뼈·동작·바탕 그림은 그대로 두고 glb 끝에 작은 지도를 붙인다.
// node glow.mjs <3d 폴더> <낼 폴더> [유닛 ...]
import fs from 'fs';import path from 'path';import crypto from 'crypto';import sharp from 'sharp';
const hsv=(r,g,b)=>{const M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m;let h=0;if(d)h=M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4;return[h*60,M?d/M:0,M/255];};
const amber=(r,g,b)=>{const[h,s,v]=hsv(r,g,b);return h>15&&h<50&&s>.35&&v>.75;};
// rule: at=[x0,y0,x1,y1](0~1, 그림 왼쪽 위 기준), on=고르는 색, tint=빛 색(없으면 바탕색), k=세기
export const UNITS={
 tw_bulga:{f:['','_lo','_xs'],mat:/^gear/,size:256,rules:[{at:[0,.56,.25,.813],on:()=>true,dim:.35,sat:2.2,k:.95},{at:[.905,.498,1,.596],on:amber,dim:.3,tint:[255,125,20],k:.9}]},
 mb_imp:{f:['','_lo','_xs'],mat:/^Material_0/,size:512,rules:[
  {on:(r,g,b)=>{const[h,s,v]=hsv(r,g,b);return h>160&&h<190&&s>.75&&v>.6;},grow:1,dim:.05,tint:[0,225,255],k:1},
  {on:(r,g,b)=>{const[h,s,v]=hsv(r,g,b);return h>200&&h<232&&s>.84&&v<.72&&v>.2;},dim:.8,tint:[10,160,240],k:.8}]},
 tw_deer_a:{f:['','_lo','_xs'],mat:/^w_deerA$/,size:256,also:[{mat:/^body$/,size:256,opt:1,rules:[{at:[.61,.23,.7,.33],on:(r,g,b)=>r>150&&g>60&&r>b*1.8,dim:.35,tint:[255,120,28],k:.8}]}],rules:[{at:[.45,.35,.655,.56],on:(r,g,b)=>r>90&&r>b*2.5,dim:.4,tint:[255,95,18],k:.75},{at:[.22,.22,.37,.365],on:amber,dim:.5,sat:1.6,k:.7}]},
 hr_leopard_staff:{f:['','_xs'],mat:/^w_staff/,size:256,rules:[{on:(r,g,b)=>{const[h,s,v]=hsv(r,g,b);return h>185&&h<215&&s>.3&&v>.6;},dim:.4,tint:[45,155,255],k:.95}]},
};
export async function add(src,dst,u){
 const b=fs.readFileSync(src),jl=b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,20+jl)),bin=b.subarray(20+jl+8,20+jl+8+b.readUInt32LE(20+jl));
 const mi=j.materials.map((m,i)=>i).filter(i=>u.mat.test(j.materials[i].name));if(!mi.length&&u.opt)return;if(!mi.length)throw Error(src+': 재질 없음');
 const t=j.textures[j.materials[mi[0]].pbrMetallicRoughness.baseColorTexture.index],im=j.images[t.extensions?.EXT_texture_webp?.source??t.source];
 let raw;if(im.uri)raw=fs.readFileSync([path.dirname(src),A].map(d=>path.join(d,im.uri)).find(f=>fs.existsSync(f)));else{const v=j.bufferViews[im.bufferView];raw=bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);}
 const {data,info}=await sharp(raw).removeAlpha().raw().toBuffer({resolveWithObject:true}),W=info.width,H=info.height,o=Buffer.alloc(W*H*3);let n=0;
 const hit=new Uint8Array(W*H);                       // 규칙 번호. grow 는 지정한 픽셀만큼 가장자리를 넓힘(경계의 옅은 테 없애기, 까만 테두리는 남김)
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*3,fx=x/W,fy=y/H;
  for(const [k,R] of u.rules.entries()){if(R.at&&(fx<R.at[0]||fy<R.at[1]||fx>R.at[2]||fy>R.at[3])||!R.on(data[i],data[i+1],data[i+2]))continue;hit[y*W+x]=k+1;break;}}
 for(const [k,R] of u.rules.entries())for(let t=0;t<Math.round((R.grow||0)*W/1024);t++){const was=hit.slice();for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const p=y*W+x;if(!was[p]&&Math.max(data[p*3],data[p*3+1],data[p*3+2])>70&&[p-1,p+1,p-W,p+W].some(q=>was[q]===k+1))hit[p]=k+1;}}
 for(let p=0;p<W*H;p++)if(hit[p]){const R=u.rules[hit[p]-1],i=p*3,c=R.tint||[0,1,2].map(k=>255*(data[i+k]/255)**(R.sat||1));for(let k=0;k<3;k++){o[i+k]=c[k]*R.k;data[i+k]*=R.dim;}n++;}
 const w=Math.min(u.size,W),h=Math.round(w*H/W),img=await sharp(o,{raw:{width:W,height:H,channels:3}}).resize(w,h,{kernel:'cubic'}).blur(.5).webp({quality:82}).toBuffer();
 // 바탕 그림에서 빛나는 자리만 어둡게: 밝은 낮 조명이 빛 색을 하얗게 덮지 않게. 다른 유닛과 함께 쓰는 원본 파일은 두고 새 이름으로 낸다
 const base=await sharp(data,{raw:{width:W,height:H,channels:3}}).webp({quality:90}).toBuffer();
 if(im.uri){const nm='t/g-'+crypto.createHash('sha1').update(base).digest('hex').slice(0,10)+'.webp';fs.mkdirSync(path.dirname(dst)+'/t',{recursive:true});fs.writeFileSync(path.dirname(dst)+'/'+nm,base);im.uri=nm;}
 const nb=j.buffers.findIndex(q=>!q.uri&&!q.extensions?.EXT_meshopt_compression?.fallback),pad=Buffer.alloc((4-bin.length%4)%4),off=bin.length+pad.length,tail=[img,Buffer.alloc((4-img.length%4)%4)];
 j.bufferViews.push({buffer:nb,byteOffset:off,byteLength:img.length});j.images.push({mimeType:'image/webp',bufferView:j.bufferViews.length-1,name:'glow'});
 j.textures.push({...(t.sampler!=null?{sampler:t.sampler}:{}),extensions:{EXT_texture_webp:{source:j.images.length-1}}});
 if(!im.uri){j.bufferViews.push({buffer:nb,byteOffset:off+tail[0].length+tail[1].length,byteLength:base.length});im.bufferView=j.bufferViews.length-1;tail.push(base,Buffer.alloc((4-base.length%4)%4));}
 for(const i of mi){j.materials[i].emissiveFactor=[1,1,1];j.materials[i].emissiveTexture={index:j.textures.length-1};}
 const B=Buffer.concat([bin,pad,...tail]);j.buffers[nb].byteLength=B.length;
 let J=Buffer.from(JSON.stringify(j));J=Buffer.concat([J,Buffer.alloc((4-J.length%4)%4,32)]);const hd=Buffer.alloc(20),h2=Buffer.alloc(8);
 hd.write('glTF');hd.writeUInt32LE(2,4);hd.writeUInt32LE(28+J.length+B.length,8);hd.writeUInt32LE(J.length,12);hd.write('JSON',16);h2.writeUInt32LE(B.length);h2.write('BIN\0',4);
 fs.writeFileSync(dst,Buffer.concat([hd,J,h2,B]));
 console.log(path.basename(dst),j.materials[mi[0]].name,`${w}x${h}`,(n/W/H*100).toFixed(2)+'%',`+${((fs.statSync(dst).size-b.length)/1024).toFixed(1)}KB`,`+${(w*h*4*1.33/1048576).toFixed(2)}MB 그래픽`);
 if(process.env.DBG)await sharp(img).png().toFile(dst.replace('.glb','_glow.png'));
}
const [,,A,O,...L]=process.argv;fs.mkdirSync(O,{recursive:true});
for(const k of L.length?L:Object.keys(UNITS))for(const s of UNITS[k].f){const o=`${O}/${k}${s}.glb`;await add(`${A}/${k}${s}.glb`,o,UNITS[k]);for(const q of UNITS[k].also||[])await add(o,o,q);}
