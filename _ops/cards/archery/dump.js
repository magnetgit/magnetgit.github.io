// 정식판 양궁을 창 없이 열어 선수 둘(조준 자세)·활·양궁장 모양을 파일로 꺼냄
const fs=require('fs'),W=process.env.CARD_TMP||'/tmp/archery-card';
require('./serve.js')(900,480,1,async p=>{
 const r=await p.evaluate(()=>{const X=AV.X(),T=X.T;window.__hold=1;
  X.archers.forEach((a,i)=>{const on=i===3||i===2;X.lanes[i].on=on;a.g.visible=on;if(!on)return;X.setChar(a,i===3?0:1);a.shirt.color.set(i===3?'#f07828':'#2fa58e');X.playA(a,'aim',0);a.mix.update(.3);X.strA(a);});
  X.scene.updateMatrixWorld(true);
  const out=[],tex={},v=new T.Vector3();let info=[];
  const b64=f=>{const u=new Uint8Array(f.buffer,f.byteOffset,f.byteLength);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s);};
  const vis=n=>{for(;n;n=n.parent)if(!n.visible)return false;return true;};
  const own=n=>{for(;n;n=n.parent){const i=X.archers.findIndex(a=>a.g===n);if(i>=0)return 'A'+i;const l=X.lanes.findIndex(a=>a.g===n);if(l>=0)return 'L'+l;}return 'S';};
  X.scene.traverse(n=>{if(!n.geometry||!vis(n))return;const g=n.geometry,P=g.attributes.position;if(!P)return;const m=n.material,mt=Array.isArray(m)?m[0]:m;
   const e={name:n.name,own:own(n),type:n.type,mat:mt.name,mtype:mt.type,color:mt.color?mt.color.toArray():null,rough:mt.roughness,metal:mt.metalness,op:mt.opacity,tr:mt.transparent,at:mt.alphaTest,side:mt.side,n:P.count,attrs:Object.keys(g.attributes).join('/'),inst:n.isInstancedMesh?n.count:0,vc:!!mt.vertexColors,cs:mt.map&&mt.map.colorSpace};
   if(!n.isMesh&&!n.isLine){info.push(e);return;}
   if(n.isInstancedMesh&&P.count*n.count>400000){info.push(e);return;}
   let mats=[n.matrixWorld];if(n.isInstancedMesh){mats=[];for(let i=0;i<n.count;i++){const q=new T.Matrix4();n.getMatrixAt(i,q);mats.push(q.premultiply(n.matrixWorld));}}
   const N=P.count,pos=new Float32Array(N*3*mats.length);
   mats.forEach((M,k)=>{for(let i=0;i<N;i++){if(n.isSkinnedMesh||n.morphTargetInfluences)n.getVertexPosition(i,v);else v.fromBufferAttribute(P,i);v.applyMatrix4(M);v.toArray(pos,(k*N+i)*3);}});
   e.pos=b64(pos);
   const ix=g.index?g.index.array:Uint32Array.from({length:N},(_,i)=>i),I=new Uint32Array(ix.length*mats.length);mats.forEach((_,k)=>{for(let i=0;i<ix.length;i++)I[k*ix.length+i]=ix[i]+k*N;});e.idx=b64(I);
   e.reps=mats.length;
   if(g.attributes.uv){const U=new Float32Array(N*2);for(let i=0;i<N;i++){U[i*2]=g.attributes.uv.getX(i);U[i*2+1]=g.attributes.uv.getY(i);}e.uv=b64(U);}
   if(g.attributes.color){const c=g.attributes.color,C=new Float32Array(N*4),J=g.attributes._jm,tint=e.own[0]==='A'?X.archers[+e.own[1]].tintC:null,ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);};
    for(let i=0;i<N;i++){let q=[c.getX(i),c.getY(i),c.getZ(i)];const al=c.itemSize>3?c.getW(i):1;if(mt.color)q=q.map((z,k)=>z*e.color[k]);
     if(J&&tint){const jk=Math.min(1,Math.max(0,q[0]-q[2]))*ss(.55,.95,J.getX(i))*(1-ss(.46,.58,q[2]/Math.max(q[0],.001)));q=[Math.max(q[0]-jk*1.105,0)+tint.r*Math.min(.85,jk),Math.max(q[1]-jk*.347,0)+tint.g*Math.min(.85,jk),Math.max(q[2]-jk*.105,0)+tint.b*Math.min(.85,jk)];}
     C.set([...q,al],i*4);}e.col=b64(C);}
   if(mt.map&&mt.map.image){const id=mt.map.uuid;e.tex=id;e.rep=mt.map.repeat.toArray();e.flipY=mt.map.flipY;if(!tex[id]){const im=mt.map.image,c=document.createElement('canvas');c.width=im.width;c.height=im.height;c.getContext('2d').drawImage(im,0,0);tex[id]=c.toDataURL('image/png');}}
   out.push(e);});
  const lights=[];X.scene.traverse(n=>{if(n.isLight)lights.push([n.type,n.color.getHexString(),n.intensity,n.position.toArray()]);});
  return {out,tex,info,lights,o:[X.LX(3)+X.ARX,X.ARZ]};});
 if(!r)return;
 for(const k in r.tex)fs.writeFileSync(W+'/tex_'+k+'.png',Buffer.from(r.tex[k].split(',')[1],'base64'));delete r.tex;
 fs.writeFileSync(W+'/dump.json',JSON.stringify(r));
 console.log(r.o,JSON.stringify(r.lights));for(const e of r.out)console.log([e.own,e.name,e.type,e.mat,e.mtype,e.n,e.reps,e.tex?.slice(0,4),e.vc?'vc':'',e.color?.map(x=>x.toFixed(2)),e.rough,e.op,e.at].join(' '));console.log('skip',JSON.stringify(r.info).slice(0,1500));
});
