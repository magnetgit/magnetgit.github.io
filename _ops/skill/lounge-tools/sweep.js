// 모든 페이지 빠른 화면 점검: PC 1280·휴대폰 390 세로·가로(844x390)에서 첫 화면과 혼자 하기 화면을 찍고 JS 오류·화면 밖 넘침·단추 겹침을 찾는다.
//   먼저 `npm run serve`, 그다음  node sweep.js <게임|home> [pv]   (pv 를 붙이면 미리보기판)
//   21개 한꺼번에: echo home yacht ... | tr " " "\n" | xargs -P3 -I{} node sweep.js {}
//   스크린숏: lounge-tools/shots/<게임>/{pc,m,ml}-{home,play}.png   (클라우드에서는 swiftshader 로 3D 를 그림)
const {chromium,devices}=require('playwright');const fs=require('fs');const path=require('path');
const [g,pv]=process.argv.slice(2);const PORT=8765;
const T=path.join(__dirname,'node_modules','three'),C=fs.readFileSync(path.join(__dirname,'node_modules','cannon-es','dist','cannon-es.js'));
const out=path.join(__dirname,'shots',(pv?'pv-':'')+g);fs.mkdirSync(out,{recursive:true});
const base=`http://localhost:${PORT}/${pv?'pv3-f50e67874c58/':''}${g==='home'?'':g+'/'}`;
const url=base+'?nodb&nohow&noperf&hard3d';
const bad=[];
const KINDS={pc:{viewport:{width:1280,height:800}},m:{...devices['iPhone 13'],deviceScaleFactor:1},ml:{...devices['iPhone 13 landscape'],deviceScaleFactor:1}};
async function ctx(b,k){const c=await b.newContext(KINDS[k]);
 await c.route(/cdn\.jsdelivr\.net\/npm\/three@0\.160\.0\//,r=>{const f=T+'/'+new URL(r.request().url()).pathname.split('three@0.160.0/')[1];r.fulfill({contentType:'text/javascript',body:fs.readFileSync(f)});});
 await c.route(/cdn\.jsdelivr\.net\/npm\/cannon-es/,r=>r.fulfill({contentType:'text/javascript',body:C}));
 await c.route(/supabase|unpkg\.com|jsdelivr\.net\/gh/,r=>r.abort());
 await c.route(/pvgate\.js/,r=>r.fulfill({contentType:'text/javascript',body:'window.G3PVLOCK=false;'}));
 return c;}
function watch(p,t){p.on('pageerror',e=>bad.push(`[${t}] JS 오류: ${e.message.slice(0,200)}`));
 p.on('console',m=>{if(m.type()==='error'&&!/supabase|ERR_FAILED|net::|Failed to load resource/i.test(m.text()))bad.push(`[${t}] 콘솔: ${m.text().slice(0,200)}`);});
 p.on('response',r=>{if(r.status()>=400&&r.url().includes('localhost'))bad.push(`[${t}] ${r.status()} ${r.url()}`);});}
async function ov(p){return p.evaluate(()=>{const W=innerWidth,H=innerHeight,o=[];document.querySelectorAll('button,h1,h2,.btn,label,a,input,select').forEach(e=>{const r=e.getBoundingClientRect();const cs=getComputedStyle(e);if(!r.width||!e.offsetParent||cs.visibility==='hidden')return;
 if(r.right>W+1||r.left<-1)o.push('넘침 '+(e.id||String(e.className).slice(0,20)||e.tagName)+':'+(e.textContent||'').trim().slice(0,12));});
 // overlap of visible fixed buttons
 const top=e=>{const r=e.getBoundingClientRect();const x=e.ownerDocument.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return x&&(e.contains(x)||x.contains(e));};const bs=[...document.querySelectorAll('button,a.btn,.btn')].filter(e=>{const r=e.getBoundingClientRect();return top(e)&& r.width>4&&r.height>4&&e.offsetParent&&getComputedStyle(e).visibility!=='hidden'&&r.bottom>0&&r.top<H&&r.right>0&&r.left<W;});
 for(let i=0;i<bs.length;i++)for(let j=i+1;j<bs.length;j++){const a=bs[i],b=bs[j];if(a.contains(b)||b.contains(a))continue;const A=a.getBoundingClientRect(),B=b.getBoundingClientRect();const w=Math.min(A.right,B.right)-Math.max(A.left,B.left),h=Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top);
  if(w>6&&h>6){const ea=document.elementFromPoint((Math.max(A.left,B.left)+Math.min(A.right,B.right))/2,(Math.max(A.top,B.top)+Math.min(A.bottom,B.bottom))/2);if(ea&&(a.contains(ea)||b.contains(ea)))o.push('겹침 '+(a.id||String(a.className).slice(0,16))+'/'+(b.id||String(b.className).slice(0,16)));}}
 return [...new Set(o)].slice(0,12);});}
(async()=>{const b=await chromium.launch({args:['--mute-audio','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const k of Object.keys(KINDS)){const c=await ctx(b,k),p=await c.newPage();watch(p,k);
  await p.goto(url);await p.waitForTimeout(3000);await p.screenshot({path:`${out}/${k}-home.png`});
  const o=await ov(p);if(o.length)bad.push(`[${k}] 첫 화면: ${o.join(', ')}`);
  const s=await p.$('#bSolo');if(s&&await s.isVisible()){await s.click();await p.waitForTimeout(1500);
   // some games open a solo dialog: click a start-like button if present
   const st=p.locator('button:visible').filter({hasText:/^\s*(시작|게임 시작|봇과 시작|혼자 시작|시작하기)/});if(await st.count()){await st.first().click({timeout:3000}).catch(()=>{});}
   await p.waitForTimeout(4000);await p.screenshot({path:`${out}/${k}-play.png`});
   const o2=await ov(p);if(o2.length)bad.push(`[${k}] 게임 화면: ${o2.join(', ')}`);}
  await c.close();}
 await b.close();console.log(`== ${pv?'pv/':''}${g}: `+(bad.length?`문제 ${bad.length}\n- `+bad.join('\n- '):'문제 없음'));})();
