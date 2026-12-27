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
};
const HE=['fox','rabbit','bear','husky','leopard','redpanda'],LOD=['','_lo','_xs'],H2=['','_xs'];
const cy=(s0,v0,h0=172,h1=216)=>(r,g,b)=>{const[h,s,v]=hsv(r,g,b);return h>h0&&h<h1&&s>s0&&v>v0;};
const ice=(on,o={})=>({on,dim:.55,sat:1.9,k:.85,...o});                       // 수정: 바탕의 면 무늬를 살린 채 푸르게
const one=(mat,rules,o={})=>({f:LOD,mat,size:256,rules,...o});
for(const h of HE){
 UNITS[`hr_${h}_staff`]=one(/^w_staff/,[{on:(r,g,b)=>{const[h,s,v]=hsv(r,g,b);return h>185&&h<215&&s>.3&&v>.6;},dim:.4,tint:[45,155,255],k:.95}],{f:H2});
 UNITS[`hr_${h}_blaster`]=one(/^w_gun/,[{on:(r,g,b)=>r>225&&g>150&&b<165&&r-b>85,dim:.45,sat:2,k:.9}],{f:H2});
 UNITS[`hr_${h}_ball`]=one(/^w_ball/,[{on:amber,dim:.8,sat:1.6,k:.35}],{f:H2});
}
Object.assign(UNITS,{
 tw_alp_b:one(/^w_alpB/,[{at:[.572,.08,.608,.79],on:(r,g,b)=>r>200&&g>140&&r-b>70,dim:.45,sat:1.8,k:.95}]),
 tw_toad:one(/^gear/,[{at:[.688,.375,.875,.531],on:()=>true,dim:.4,sat:1.8,k:.95},{at:[0,.469,.187,.625],on:()=>true,dim:.4,sat:1.6,k:.95}]),
 tw_deer:one(/^w_deer0/,[{on:(r,g,b)=>r>235&&g>130&&g<205&&b<125,dim:.4,sat:1.8,k:.9}]),
 tw_racc:one(/^w_racc0/,[{on:(r,g,b)=>r>215&&g>110&&g<195&&b<115,dim:.6,sat:1.8,k:.6}],{size:512}),
 tw_arch:one(/^feather/,[],{ex:1.7}),
 mb_yeti:one(/^Material_0/,[ice(cy(.45,.8,172,199),{at:[0,.25,.75,1]}),ice(cy(.45,.7,172,212),{at:[.75,.75,1,1]})],{size:512}),
 mb_bking:one(/^Material_0/,[ice(cy(.45,.8,172,199),{at:[0,.25,.75,1]}),ice(cy(.45,.7,172,212),{at:[.75,.75,1,1]})],{size:512}),
 mb_ram:one(/^Material_0/,[ice(cy(.33,.8))]),mb_bram:one(/^Material_0/,[ice(cy(.33,.8))]),
 mb_owl:one(/^Material_0/,[ice(cy(.75,.85,176,198))]),mb_bowl:one(/^Material_0/,[ice(cy(.75,.85,176,198))]),
 mb_spirit:one(/^Material_0/,[ice(cy(.5,.8),{at:[.75,.5,1,.875],dim:.72}),ice(cy(.5,.85),{at:[0,.25,.75,1],dim:.72})]),
 mb_hare:one(/^Material_0/,[ice(cy(.6,.7,178,205),{dim:.75,sat:1.6,k:.95})]),
 // 낮추기: 있는 빛의 세기만 바꿈
 tw_hyun:{f:LOD,mat:/^glow/,set:{f:.65}},tw_sabr:{f:LOD,mat:/^armor/,set:{f:.75}},
 eb_altar:{f:LOD,mat:/^eye_glow/,set:{e:[.03,.12,.2],name:'soft_light'}},eb_keg:{f:LOD,mat:/^eye_glow/,set:{e:[.03,.14,.22],name:'soft_light'}},
});
export const GAIN=+(process.env.GAIN||1);              // 모든 빛의 세기를 한꺼번에: GAIN=.8 이면 80%
const find=(src,u)=>fs.readFileSync([path.dirname(src),A].map(d=>path.join(d,u)).find(f=>fs.existsSync(f)));
function save(dst,j,B){
 let J=Buffer.from(JSON.stringify(j));J=Buffer.concat([J,Buffer.alloc((4-J.length%4)%4,32)]);const hd=Buffer.alloc(20),h2=Buffer.alloc(8);
 hd.write('glTF');hd.writeUInt32LE(2,4);hd.writeUInt32LE(28+J.length+B.length,8);hd.writeUInt32LE(J.length,12);hd.write('JSON',16);h2.writeUInt32LE(B.length);h2.write('BIN\0',4);
 fs.writeFileSync(dst,Buffer.concat([hd,J,h2,B]));
}
export async function add(src,dst,u){
 const b=fs.readFileSync(src),jl=b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,20+jl));let bin=b.subarray(20+jl+8,20+jl+8+b.readUInt32LE(20+jl));
 const mi=j.materials.map((m,i)=>i).filter(i=>u.mat.test(j.materials[i].name));if(!mi.length&&u.opt)return;
 if(u.set){for(const i of mi){const m=j.materials[i];m.emissiveFactor=(u.set.e||[u.set.f,u.set.f,u.set.f]).map(v=>v*GAIN);if(u.set.name)m.name=u.set.name;if(m.extensions){delete m.extensions.KHR_materials_emissive_strength;if(!Object.keys(m.extensions).length)delete m.extensions;}}save(dst,j,bin);console.log(path.basename(dst),'세기만');return;}
 if(!mi.length){console.log('재질 없음',path.basename(src),j.materials.map(m=>m.name).join());if(src!==dst)fs.copyFileSync(src,dst);return;};
 const t=j.textures[j.materials[mi[0]].pbrMetallicRoughness.baseColorTexture.index],im=j.images[t.extensions?.EXT_texture_webp?.source??t.source];
 let raw;if(im.uri)raw=find(src,im.uri);else{const v=j.bufferViews[im.bufferView];raw=bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);}
 const {data,info}=await sharp(raw).removeAlpha().raw().toBuffer({resolveWithObject:true}),W=info.width,H=info.height;let o=Buffer.alloc(W*H*3),n=0;
 const et=j.materials[mi[0]].emissiveTexture;                // 이미 있는 빛 지도는 남기고 더함
 if(et&&et.index!==j.materials[mi[0]].pbrMetallicRoughness.baseColorTexture.index){const q=j.textures[et.index],e=j.images[q.extensions?.EXT_texture_webp?.source??q.source];let r;if(e.uri)r=find(src,e.uri);else{const v=j.bufferViews[e.bufferView];r=bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);}
  o=await sharp(r).removeAlpha().toColourspace('srgb').resize(W,H,{fit:'fill'}).linear(u.ex||1,0).raw().toBuffer();}
 const hit=new Uint8Array(W*H);                       // 규칙 번호. grow 는 지정한 픽셀만큼 가장자리를 넓힘(경계의 옅은 테 없애기, 까만 테두리는 남김)
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*3,fx=x/W,fy=y/H;
  for(const [k,R] of u.rules.entries()){if(R.at&&(fx<R.at[0]||fy<R.at[1]||fx>R.at[2]||fy>R.at[3])||!R.on(data[i],data[i+1],data[i+2]))continue;hit[y*W+x]=k+1;break;}}
 for(const [k,R] of u.rules.entries())for(let t=0;t<Math.round((R.grow||0)*W/1024);t++){const was=hit.slice();for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const p=y*W+x;if(!was[p]&&Math.max(data[p*3],data[p*3+1],data[p*3+2])>70&&[p-1,p+1,p-W,p+W].some(q=>was[q]===k+1))hit[p]=k+1;}}
 for(let p=0;p<W*H;p++)if(hit[p]){const R=u.rules[hit[p]-1],i=p*3,c=R.tint||[0,1,2].map(k=>255*(data[i+k]/255)**(R.sat||1));for(let k=0;k<3;k++){o[i+k]=Math.min(255,c[k]*R.k*GAIN);data[i+k]*=R.dim;}n++;}
 const w=Math.min(u.size,W),h=Math.round(w*H/W),img=await sharp(o,{raw:{width:W,height:H,channels:3}}).resize(w,h,{kernel:'cubic'})[W<64?'clone':'blur'](...(W<64?[]:[.5])).webp({quality:82}).toBuffer();
 // 바탕 그림에서 빛나는 자리만 어둡게: 밝은 낮 조명이 빛 색을 하얗게 덮지 않게. 다른 유닛과 함께 쓰는 원본 파일은 두고 새 이름으로 낸다
 const base=await sharp(data,{raw:{width:W,height:H,channels:3}}).webp({quality:90}).toBuffer();
 if(n&&im.uri){const nm=im.uri.slice(0,4)+crypto.createHash('sha1').update(base).digest('hex').slice(0,10)+'.webp',to=path.dirname(dst)+'/'+nm;fs.mkdirSync(path.dirname(to),{recursive:true});fs.writeFileSync(to,base);
  if(nm.startsWith('t/h-'))await sharp(base).resize(W>>1).webp({quality:88}).toFile(to.replace('.webp','_m.webp'));   // 휴대폰은 영웅 그림을 반 크기(_m)로 부름
  im.uri=nm;}
 const nb=j.buffers.findIndex(q=>!q.uri&&!q.extensions?.EXT_meshopt_compression?.fallback),keep=im.bufferView;
 if(n&&keep!=null){const v=j.bufferViews[keep],a=v.byteOffset||0,len=(v.byteLength+3)&~3;                  // 품은 옛 바탕 그림을 들어내고 그 자리를 메움
  bin=Buffer.concat([bin.subarray(0,a),bin.subarray(a+len)]);for(const q of j.bufferViews)for(const z of [q,q.extensions?.EXT_meshopt_compression])if(z&&z.buffer===nb&&(z.byteOffset||0)>a)z.byteOffset-=len;}
 const pad=Buffer.alloc((4-bin.length%4)%4),off=bin.length+pad.length,tail=[img,Buffer.alloc((4-img.length%4)%4)];
 j.bufferViews.push({buffer:nb,byteOffset:off,byteLength:img.length});j.images.push({mimeType:'image/webp',bufferView:j.bufferViews.length-1,name:'glow'});
 j.textures.push({...(t.sampler!=null?{sampler:t.sampler}:{}),extensions:{EXT_texture_webp:{source:j.images.length-1}}});
 if(n&&keep!=null){j.bufferViews[keep]={buffer:nb,byteOffset:off+tail[0].length+tail[1].length,byteLength:base.length};tail.push(base,Buffer.alloc((4-base.length%4)%4));}
 for(const i of mi){j.materials[i].emissiveFactor=[1,1,1];j.materials[i].emissiveTexture={index:j.textures.length-1};}
 const B=Buffer.concat([bin,pad,...tail]);j.buffers[nb].byteLength=B.length;
 save(dst,j,B);
 console.log(path.basename(dst),j.materials[mi[0]].name,`${w}x${h}`,(n/W/H*100).toFixed(2)+'%',`+${((fs.statSync(dst).size-b.length)/1024).toFixed(1)}KB`,`+${(w*h*4*1.33/1048576).toFixed(2)}MB 그래픽`);
 if(process.env.DBG)await sharp(img).png().toFile(dst.replace('.glb','_glow.png'));
}
const [,,A,O,...L]=process.argv;fs.mkdirSync(O,{recursive:true});
for(const k of L.length?L:Object.keys(UNITS))for(const s of UNITS[k].f){if(!fs.existsSync(`${A}/${k}${s}.glb`))continue;const o=`${O}/${k}${s}.glb`;await add(`${A}/${k}${s}.glb`,o,UNITS[k]);for(const q of UNITS[k].also||[])await add(o,o,q);}
