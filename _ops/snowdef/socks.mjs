// 휴대폰용 모델에 빠진 소켓(sock_…)을 본 모델에서 옮겨 옴: node socks.mjs <본 모델.glb> <가벼운 판.glb>
import fs from 'fs';
const [a,b]=process.argv.slice(2),rd=f=>{const d=fs.readFileSync(f),n=d.readUInt32LE(12);return {j:JSON.parse(d.subarray(20,20+n)),r:d.subarray(20+n)};};
const A=rd(a),B=rd(b),pa=(j,i)=>j.nodes.findIndex(n=>(n.children||[]).includes(i));let k=0;
A.j.nodes.forEach((n,i)=>{if(!/^sock_/.test(n.name||'')||B.j.nodes.some(q=>q.name===n.name))return;const p=A.j.nodes[pa(A.j,i)],t=B.j.nodes.find(q=>q.name===p?.name);if(!t){console.log('부모 없음',n.name,p?.name);return;}
  const c={...n};delete c.children;delete c.mesh;delete c.skin;B.j.nodes.push(c);(t.children=t.children||[]).push(B.j.nodes.length-1);k++;console.log('옮김',n.name,'←',p.name);});
if(k){let s=Buffer.from(JSON.stringify(B.j));s=Buffer.concat([s,Buffer.alloc((4-s.length%4)%4,32)]);const h=Buffer.alloc(20);h.write('glTF',0);h.writeUInt32LE(2,4);h.writeUInt32LE(20+s.length+B.r.length,8);h.writeUInt32LE(s.length,12);h.write('JSON',16);fs.writeFileSync(b,Buffer.concat([h,s,B.r]));}
