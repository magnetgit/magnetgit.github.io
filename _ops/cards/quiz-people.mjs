// 퀴즈쇼 카드용: 게임 속 참가자(quiz/people.js)를 자세를 잡은 채 점·면·색으로 뽑는다.
// 쓰는 법: (three@0.160.0 을 깐 폴더에서) node <저장소>/_ops/cards/quiz-people.mjs <결과.json>
import fs from "fs";import path from "path";import {createRequire} from "module";import {fileURLToPath,pathToFileURL} from "url";
const REPO=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"../..");
const T=await import(pathToFileURL(createRequire(path.join(process.cwd(),"x.js")).resolve("three")).href);
globalThis.window=globalThis;
const bin=fs.readFileSync(REPO+"/assets/quiz/3d/people.bin");
globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.length)});
(0,eval)(fs.readFileSync(REPO+"/quiz/people.js","utf8"));
await QZP.load(T,"x");
const {ARM,KI}=QZP;
const arm=(a,s,n,d=[])=>{ARM[n].forEach((v,i)=>a[KI[s+"x"]+i]=v+(d[i]||0));};
const set=(a,o)=>{for(const k in o)a[KI[k]]=o[k];};
// 누르는 사람: 오른손(화면 왼쪽)을 펴서 버저 위에, 왼손은 주먹 쥐고 신나게
const POSE={
 press(a){arm(a,"l","fist",[.07,.2,-.04]);set(a,{rx:.02,ry:-.17,rz:.4,rex:.9,rey:.35,rez:-.3,rpx:0,rpy:-1,rpz:.1,rb:-.45,rc:.16});set(a,{sm:1,mo:.9,bw:.9,sp:.2,np:-.26,ny:.0,nr:.06,sy:.1});},
 think(a){arm(a,"r","chin");arm(a,"l","crossu",[-.02,-.02,.03]);set(a,{np:.02,nr:-.1,ny:.38,sy:.12,bw:-.3,sm:-.3});},
 oops(a){arm(a,"l","temple");arm(a,"r","desk");set(a,{np:.0,nr:.1,ny:-.4,sy:-.12,bw:.5,sm:-.4,mo:.35});}
};
const out={};
for(const [name,li,pose] of [["mid",14,"press"],["left",1,"think"],["right",2,"oops"]]){
 const m=QZP.Man(li,3),a=m.cur;a.fill(0);arm(a,"l","down");arm(a,"r","down");POSE[pose](a);m.apply(a);
 if(pose==="press")for(const [k,s] of [["BrowL",1],["BrowR",-1]]){const b=m.b.find(b=>b.name===k);b.quaternion.setFromAxisAngle(new T.Vector3(0,0,1),s*-.02);b.position.y+=.004;}   /* 눈썹을 펴서 밝은 얼굴로 */
 m.o.updateMatrixWorld(true);m.mesh.skeleton.update();
 const g=m.mesh.geometry,n=g.attributes.position.count,v=new T.Vector3(),P=[],C=[];
 for(let i=0;i<n;i++){v.fromBufferAttribute(g.attributes.position,i);m.mesh.applyBoneTransform(i,v);P.push([v.x,-v.z,v.y].map(x=>+x.toFixed(5)));const c=g.attributes.color.array;C.push([c[i*4],c[i*4+1],c[i*4+2]]);}
 const w=k=>{const q=m.b.find(b=>b.name===k).getWorldPosition(new T.Vector3());return [q.x,-q.z,q.y];};
 out[name]={p:P,c:C,i:Array.from(g.index.array),hand:w("Fing.R"),head:w("Head")};console.log(name,n,out[name].hand,out[name].head);
}
fs.writeFileSync(process.argv[2],JSON.stringify(out));
