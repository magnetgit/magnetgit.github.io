// node art.mjs <지금 3d 폴더> <낼 폴더> 이름… : rules.mjs 의 규칙으로 원래, _lo, _xs 를 함께 만든다
import fs from 'fs';import {run} from './artlib.mjs';import {RULES} from './rules.mjs';
const [src,out,...L]=process.argv.slice(2);fs.mkdirSync(out+'/t',{recursive:true});
for(const n of L.length?L:Object.keys(RULES)){const c=new Map();for(const s of ['','_lo','_xs'])if(fs.existsSync(`${src}/${n}${s}.glb`))await run(`${src}/${n}${s}.glb`,`${out}/${n}${s}.glb`,n+s,RULES[n],c);}
