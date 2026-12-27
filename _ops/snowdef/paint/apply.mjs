// node apply.mjs <고친 3d 폴더> <저장소 assets/snowdef 폴더> : 색과 작은 모양만 고친 glb 를 그대로 넣고 list.json 의 크기와 판 번호를 올린다. 동작, 때리는 순간, 면 수는 그대로다
import fs from 'fs';import {tidy} from '../tex.mjs';
const [src,dst]=process.argv.slice(2),lf=dst+'/3d/list.json',L=JSON.parse(fs.readFileSync(lf,'utf8'));let n=0;
for(const f of fs.readdirSync(src).filter(f=>f.endsWith('.glb'))){const k=f.slice(0,-4),e=L.models[k];if(!e){console.log('목록에 없음',k);continue;}
  fs.copyFileSync(src+'/'+f,dst+'/3d/'+f);e.kb=Math.round(fs.statSync(src+'/'+f).size/1024);e.r=(e.r||0)+1;n++;}
for(const f of fs.readdirSync(src+'/t'))fs.copyFileSync(src+'/t/'+f,dst+'/3d/t/'+f);
fs.writeFileSync(lf,JSON.stringify(L));console.log('넣은 모델',n);await tidy(dst+'/3d');
