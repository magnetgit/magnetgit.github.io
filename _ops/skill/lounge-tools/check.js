// 게임 하나 빠른 점검: 오류·404·화면 크기·혼자 하기 시작·FPS·메모리.  먼저 다른 창에서 `npm run serve` (옆 폴더 magnetgit.github.io 를 8765 로 띄움)
//   node check.js <게임폴더> [--live] [--soft] [--loops 6]
//   예) node check.js ludo           → pv3-f50e67874c58/ludo/ 점검
//       node check.js ludo --live    → 루트 ludo/ 점검
//       node check.js ludo --soft    → 그래픽 가속 꺼진 PC 흉내(SwiftShader + ?soft3d)
// 결과: 콘솔에 요약, 스크린숏은 lounge-tools/shots/check/<게임>/
const {chromium,devices}=require('playwright');const fs=require('fs');const path=require('path');
const a=process.argv.slice(2);if(!a[0]||a[0]==='--help'){console.log(fs.readFileSync(__filename,'utf8').split('\n').slice(0,6).join('\n'));process.exit(0);}
const g=a[0],LIVE=a.includes('--live'),SOFT=a.includes('--soft'),LOOPS=+(a[a.indexOf('--loops')+1]||6)||6,PORT=process.env.PORT||8765;
const TDIR=path.join(__dirname,'node_modules','three'),CANNON=fs.readFileSync(path.join(__dirname,'node_modules','cannon-es','dist','cannon-es.js'));
const out=path.join(__dirname,'shots','check',g);fs.mkdirSync(out,{recursive:true});
const url=`http://localhost:${PORT}/${LIVE?'':'pv3-f50e67874c58/'}${g}/?nodb&nohow&noperf&${SOFT?'soft3d':'hard3d'}`;
const bad=[];
async function ctxOf(b,kind){
  const c=await b.newContext(kind==='m'?{...devices['iPhone 13'],deviceScaleFactor:1}:{viewport:{width:1280,height:800}});
  await c.route(/cdn\.jsdelivr\.net\/npm\/three@0\.160\.0\//,r=>{const f=TDIR+'/'+new URL(r.request().url()).pathname.split('three@0.160.0/')[1];r.fulfill({contentType:'text/javascript',body:fs.readFileSync(f)});});
  await c.route(/cdn\.jsdelivr\.net\/npm\/cannon-es/,r=>r.fulfill({contentType:'text/javascript',body:CANNON}));
  await c.route(/supabase\.co/,r=>r.abort());
  await c.route(/pvgate\.js/,r=>r.fulfill({contentType:'text/javascript',body:'window.G3PVLOCK=false;'}));
  return c;
}
function watch(p,tag){
  p.on('pageerror',e=>bad.push(`[${tag}] JS 오류: ${e.message}`));
  p.on('console',m=>{if(m.type()==='error'&&!/supabase|ERR_FAILED|net::/i.test(m.text()))bad.push(`[${tag}] 콘솔: ${m.text().slice(0,200)}`);});
  p.on('response',r=>{if(r.status()>=400&&r.url().includes('localhost'))bad.push(`[${tag}] ${r.status()} ${r.url()}`);});
}
async function fps(p,ms){return p.evaluate(ms=>new Promise(res=>{let n=0,t0=performance.now();(function f(){n++;if(performance.now()-t0<ms)requestAnimationFrame(f);else res(Math.round(n*1000/(performance.now()-t0)));})();}),ms);}
async function overflow(p){return p.evaluate(()=>{const W=innerWidth,o=[];document.querySelectorAll('button,h1,h2,.btn,label,a').forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&e.offsetParent&&(r.right>W+1||r.left<-1||e.scrollWidth>e.clientWidth+2))o.push((e.id||e.className||e.tagName)+':'+(e.textContent||'').trim().slice(0,12));});return o.slice(0,10);});}
(async()=>{
  const args=SOFT?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:[];
  const b=await chromium.launch({args,...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})});
  for(const kind of ['m','pc']){
    const c=await ctxOf(b,kind),p=await c.newPage();watch(p,kind);
    await p.goto(url);await p.waitForTimeout(2500);
    await p.screenshot({path:`${out}/${kind}-home.png`});
    const ov=await overflow(p);if(ov.length)bad.push(`[${kind}] 첫 화면 넘침/잘림: ${ov.join(', ')}`);
    for(const id of ['acctBar','bSolo','bMake','bRec','bLook','nick'])if(!(await p.$('#'+id)))bad.push(`[${kind}] #${id} 없음 (버튼 배치 규칙)`);
    const f0=await fps(p,2000);
    const solo=await p.$('#bSolo');
    if(solo){await solo.click();await p.waitForTimeout(4000);await p.screenshot({path:`${out}/${kind}-play.png`});
      const f1=await fps(p,4000);console.log(`[${kind}] FPS 첫 화면 ${f0} / 게임 ${f1}${SOFT?' (soft, 목표 25~30)':''}`);
      if(f1<(SOFT?20:45))bad.push(`[${kind}] 게임 중 FPS 낮음: ${f1}`);
      const ov2=await overflow(p);if(ov2.length)bad.push(`[${kind}] 게임 화면 넘침/잘림: ${ov2.join(', ')}`);
    }
    if(kind==='pc'&&solo){ // 시작·나가기 반복 → 메모리 늘어나는지
      const heap=async()=>p.evaluate(()=>performance.memory?performance.memory.usedJSHeapSize:0);
      const cdp=await c.newCDPSession(p);const gc=()=>cdp.send('HeapProfiler.collectGarbage');
      await gc();const h0=await heap();
      for(let i=0;i<LOOPS;i++){await p.goto(url);await p.waitForTimeout(1500);const s=await p.$('#bSolo');if(s){await s.click();await p.waitForTimeout(2500);}}
      await gc();const h1=await heap();const mb=x=>(x/1048576).toFixed(1);
      console.log(`[pc] 힙 ${mb(h0)}MB → ${LOOPS}번 반복 뒤 ${mb(h1)}MB`);
    }
    await c.close();
  }
  await b.close();
  console.log(bad.length?`\n문제 ${bad.length}개:\n- `+bad.join('\n- '):'\n문제 없음');
  console.log(`스크린숏: ${out}`);process.exit(bad.length?1:0);
})();
