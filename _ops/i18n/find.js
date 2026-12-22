// 영어 사전에 빠진 한국어 글 찾기.  쓰는 법은 _handoff/i18n.md
//   npm i acorn   (한 번만, 저장소 밖 폴더에서 하고 NODE_PATH 로 알려 줘도 됨)
//   node _ops/i18n/find.js            → 미리보기 / --live 는 루트
//   나온 줄(게임|파일|한국어)을 g3kit/i18n/en-<게임>.js 에 "한국어":"영어" 로 더하고 i18n.js?v 를 올리면 됩니다.
//   화면에 안 나오는 글(검사용 오류 이름 등)은 _ops/i18n/skip.txt 에 적어 두면 다시 나오지 않습니다.
const acorn=require('acorn'),fs=require('fs'),path=require('path');const H=/[가-힣]/;const LIVE=process.argv.includes('--live'),R=path.join(__dirname,'../..',LIVE?'':'pv3-f50e67874c58')+'/';
const seen=new Map();const P='\u0001';
function norm(s){return s.replace(/&nbsp;/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/\s+/g,' ').replace(/\u0001(\s*\u0001)*/g,P).trim();}
function add(s,f){s=norm(s);if(!H.test(s))return;let i=0;s=s.replace(/\u0001/g,()=>'{'+(i++)+'}');if(/^\{0\}$/.test(s)||/^(적용|유닛)$/.test(s))return;if(!seen.has(s))seen.set(s,f);}
function runs(x,f){x=x.replace(/^(\s|<br>|\u0001)+(?=<(b|i|em|small|kbd|u|strong)>)/,'');
 const bare=x.replace(/<[^>]*>/g,'\u0002').split('\u0002').map(s=>s.trim()).filter(s=>s&&s!==P);
 const bal=t=>{const st=[];for(const m of x.matchAll(/<(\/?)(\w+)\s*>/g)){if(m[2]==='br')continue;if(m[1]){if(st.pop()!==m[2])return false;}else st.push(m[2]);}return !st.length;};
 if(/<br/.test(x)){x.split(/<br\s*\/?>/).forEach(y=>runs(y,f));return;}
 if(bare.length<2||!bal()||/^\s*<(\w+)>[^<]*<\/\1>\s*$/.test(x)){x.split(/<[^>]*>/).forEach(y=>add(y,f));return;}
 add(x,f);}
function txt(s,f){ if(/<[a-zA-Z\/!]/.test(s)){for(const m of s.matchAll(/(?:placeholder|title|aria-label|alt)=\\?["']([^"'<>]*)["']/g))add(m[1],f);
  s.replace(/<style[\s\S]*?<\/style>/g,'').replace(/<!--[\s\S]*?-->/g,'').split(/<(?!\/?(?:b|i|em|small|kbd|br|u|strong)\s*\/?>)[a-zA-Z\/!][^>]*>/).forEach(x=>runs(x,f));}
 else if(/^[^<]*>/.test(s)&&/="/.test(s)){s.split('>').forEach(x=>add(x,f))} else add(s,f);}
function flat(n){if(n.type==='Literal')return typeof n.value==='string'?n.value:typeof n.value==='number'?String(n.value):P;
 if(n.type==='TemplateLiteral'){let o='';n.quasis.forEach((q,i)=>{o+=q.value.cooked;if(i<n.expressions.length)o+=flat2(n.expressions[i]);});return o;}
 if(n.type==='BinaryExpression'&&n.operator==='+')return flat2(n.left)+flat2(n.right);return P;}
function flat2(n){if(n.type==='Literal'||n.type==='TemplateLiteral'||(n.type==='BinaryExpression'&&n.operator==='+'))return flat(n);return P;}
function isS(n){return n&&(n.type==='TemplateLiteral'||(n.type==='BinaryExpression'&&n.operator==='+')||(n.type==='Literal'&&typeof n.value==='string'));}
function walk(n,f,inS){if(!n||typeof n!=='object')return;if(Array.isArray(n)){n.forEach(x=>walk(x,f,false));return;}if(!n.type)return;
 if(isS(n)&&!inS)txt(flat(n),f);const s=isS(n);
 for(const k in n){if(k==='type'||k==='start'||k==='end')continue;const v=n[k];if(k==='key'&&n.type==='Property'&&!n.computed&&v.type==='Literal'){add(v.value+'',f);continue;}
  if(Array.isArray(v))v.forEach(x=>walk(x,f,s&&isS(x)));else if(v&&v.type)walk(v,f,s&&isS(v));}}
function js(t,f){let a;try{a=acorn.parse(t,{ecmaVersion:2023,sourceType:'script',allowReturnOutsideFunction:true})}catch(e){try{a=acorn.parse(t,{ecmaVersion:2023,sourceType:'module'})}catch(e2){console.error('ERR',f,e2.message);return}}walk(a,f);}
function html(t,f){t=t.replace(/<!--[\s\S]*?-->/g,'').replace(/<style[\s\S]*?<\/style>/g,'');t=t.replace(/<script([^>]*)>([\s\S]*?)<\/script>/g,(m,a,b)=>{if(!/importmap/.test(a)&&b.trim())js(b,f);return '<i>';});txt(t,f);}

const D={},I=R+'g3kit/i18n/';for(const f of fs.readdirSync(I))new Function('G3I18N',fs.readFileSync(I+f,'utf8'))({add:o=>Object.assign(D,o)});
const fix=k=>k.replace(/\{(\d)\}1(?!\d)/g,'{$1}'),skip=new Set(fs.readFileSync(path.join(__dirname,'skip.txt'),'utf8').split('\n'));
const NO=/^(g3kit|assets|home|lounge|tablekit|titles-compare|blackjack|holdem|raid|_.*|\..*|pv.*|node_modules)$/;
const groups={common:['g3kit',LIVE?'index.html':'lounge/index.html','tablekit']};
for(const d of fs.readdirSync(R))if(fs.statSync(R+d).isDirectory()&&!NO.test(d))groups[d]=[d];
function files(p){const a=R+p;if(fs.statSync(a).isFile())return[a];let o=[];for(const x of fs.readdirSync(a)){if(/^i18n(\.js)?$/.test(x))continue;const q=p+'/'+x;if(fs.statSync(R+q).isDirectory())o=o.concat(files(q));else if(/\.(js|html)$/.test(x)&&!/^app\.|^old\.|^bank\.js|theme-src|^fx-table/.test(x))o.push(R+q);}return o;}
let n=0;const done=new Set();
for(const g in groups){seen.clear();groups[g].flatMap(files).forEach(f=>{const t=fs.readFileSync(f,'utf8');/html$/.test(f)?html(t,path.basename(f)):js(t,path.basename(f));});
  for(const [k,f] of seen){const x=fix(k);if(D[x]==null&&!(f==='chat.js'&&/^[가-힣]{1,3}$/.test(x))&&!skip.has(x)&&!done.has(x)){done.add(x);n++;console.log(g+'|'+f+'|'+x);}}}
console.log(n?'빠진 글 '+n+'개':'빠진 글 없음');
