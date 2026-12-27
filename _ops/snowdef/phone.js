// H=<h.js> node _ops/snowdef/phone.js <저장파일> [n초] : 휴대폰 크기에서 웨이브 하나를 처음부터 끝까지 돌리며 메모리(실제로 올린 바이트)와 시간을 잼
const H=require(process.env.H||'./h.js'),fs=require('fs');const [,,F,LIM='400']=process.argv;(async()=>{const st=JSON.parse(fs.readFileSync(F));const {s,port}=await H.serve();const {b,c}=await H.open({vp:{width:390,height:844},dpr:2,touch:1});
await c.addInitScript(()=>{const P=WebGL2RenderingContext.prototype,G=window.GM={t:0,b:0,r:0,pk:0,by:new Map()},bnd={};const sz={};const add=(k,o,v)=>{if(!o)return;const m=G.by,p=m.get(o)||0;m.set(o,v);G[k]+=v-p;const n=G.t+G.b+G.r;if(n>G.pk)G.pk=n;};let act=0;
 const w=(n,f)=>{const q=P[n];P[n]=function(...a){const r=q.apply(this,a);f(a,this);return r;};};
 const bpp=f=>({0x8229:1,0x822B:2,0x8814:16,0x881A:8,0x8C3A:4,0x8F97:4,0x81A5:2,0x81A6:4,0x8CAC:4,0x8D62:2}[f]||4);
 w('activeTexture',a=>act=a[0]);w('bindTexture',a=>{bnd[act+'_'+a[0]]=a[1];bnd.last=a[1];});const T=(g,t)=>{return bnd.last;};
 w('texStorage2D',a=>{let v=0;for(let i=0;i<a[1];i++)v+=Math.max(1,a[3]>>i)*Math.max(1,a[4]>>i)*bpp(a[2]);if(a[0]===0x8513)v*=6;add('t',T(0,a[0]),v);});
 w('texStorage3D',a=>{let v=0;for(let i=0;i<a[1];i++)v+=Math.max(1,a[3]>>i)*Math.max(1,a[4]>>i)*a[5]*bpp(a[2]);add('t',T(0,a[0]),v);});
 w('texImage2D',a=>{if(a[1]!==0)return;let wd,h;if(a.length>=9){wd=a[3];h=a[4];}else{const i=a[5]||{};wd=i.width||0;h=i.height||0;}add('t',T(0,a[0]),wd*h*bpp(a[2])*(a[0]>=0x8515&&a[0]<=0x851A?6:1));});
 w('generateMipmap',a=>{const o=T();if(o&&!o._mp){o._mp=1;add('t',o,(G.by.get(o)||0)*1.33);}});
 w('deleteTexture',a=>{if(a[0]){add('t',a[0],0);G.by.delete(a[0]);}});
 let bb={};w('bindBuffer',a=>{bb[a[0]]=a[1];});w('bufferData',a=>{const o=bb[a[0]];add('b',o,typeof a[1]==='number'?a[1]:a[1]?a[1].byteLength:0);});w('deleteBuffer',a=>{if(a[0]){add('b',a[0],0);G.by.delete(a[0]);}});
 let rb;w('bindRenderbuffer',a=>rb=a[1]);w('renderbufferStorage',a=>add('r',rb,a[2]*a[3]*bpp(a[1])));w('renderbufferStorageMultisample',a=>add('r',rb,a[1]*a[3]*a[4]*bpp(a[2])));w('deleteRenderbuffer',a=>{if(a[0]){add('r',a[0],0);G.by.delete(a[0]);}});});
const p=await H.page(c,`http://localhost:${port}/${H.PV}/snowdef/?nodb&debug&nohow&notint&hard3d&t=61d58755bacb3758`,x=>console.log('ERR',String(x).slice(0,300)));await p.waitForFunction(()=>window.G3LOAD&&!G3LOAD.busy(),null,{timeout:80000});
await p.click('#bSolo');await p.click('#mSolo');await p.waitForTimeout(1000);
const wait=async()=>{for(let i=0;i<500&&await p.evaluate(()=>{SV.tick(.03,true);return !document.getElementById('wait').hidden;});i++)await p.waitForTimeout(80);};
const snap=(tag)=>p.evaluate(async(tag)=>{const S=__sd.S();let js=[],e=0;const st=SD.step;SD.step=function(){const a=performance.now();st.apply(this,arguments);e+=performance.now()-a;};const {ren}=SV.dbg(),R=ren.render;let rt=0;ren.render=function(){const a=performance.now();R.apply(this,arguments);rt+=performance.now()-a;};
 for(let i=0;i<14;i++){const a=performance.now();SV.tick(1/30);js.push(performance.now()-a);await new Promise(r=>setTimeout(r,0));}SD.step=st;ren.render=R;const q=SV.stat(),M=x=>+(x/1048576).toFixed(0);js.sort((a,b)=>a-b);
 return [tag,'w'+S.w,'적'+S.M.length,'타워'+S.T.length,'| 메모리MB 그림',M(GM.t),'도형',M(GM.b),'화면',M(GM.r),'최고',M(GM.pk),'| js힙',M(performance.memory.usedJSHeapSize),'| 한장ms 전체',js[7].toFixed(1),'규칙',(e/14).toFixed(1),'그리기명령',(rt/14).toFixed(1),'| 그리기',q.calls,'면',q.tris,'그림수',q.tex,'도형수',q.geo,'프로그램',ren.info.programs.length].join(' ');},tag);
await p.evaluate(j=>{SV.pauseDraw=true;const S=SD.unpack(j);__sd.run(S);},st);await wait();for(let i=0;i<20;i++){await p.evaluate(()=>{for(let k=0;k<6;k++)SV.tick(1/60);});await p.waitForTimeout(60);}console.log(await snap('준비'));
await p.evaluate(()=>{SD.act(__sd.S(),{t:'go'});});await wait();
const B={40:'moth',60:'weas',100:'gloom'};let done=0,ph='',mx=0;const T0=Date.now();for(let t=0;t<+LIM;t+=2){const r=await p.evaluate(()=>{const S=__sd.S();for(let i=0;i<30;i++)SV.tick(1/15,true);SV.tick(1/60);const m=S.M.find(q=>SD.MK[q.k]&&SD.MK[q.k].boss);return {ph:S.ph,b:m&&m.k+(m.p2?'2':''),hp:m&&(m.hp/m.mh).toFixed(2),n:S.M.length,over:S.over,g:S.gate|0};});await p.waitForTimeout(30);
 const k=r.b||'';if(k!==ph||(r.n>mx+12)){mx=Math.max(mx,r.n);ph=k;await p.waitForTimeout(800);console.log(t+'초',k||'-',await snap(''));}
 if(r.ph!=='def'||r.over){console.log('끝',t,JSON.stringify(r));break;}}
await wait();console.log(await snap('끝난 뒤'));
if(process.env.TOP)console.log(await p.evaluate(()=>{const g=new Map(),by={};SV.dbg().ren.properties;const {sc,ren}=SV.dbg();const seen=new Set();sc.traverse(o=>{if(!o.isMesh)return;let r=o,n='';while(r&&!n){n=(r.userData&&r.userData.nm)||r.name&&/^(tw|mb|hr|bd|pr|eb)_/.test(r.name)&&r.name||'';r=r.parent;}[].concat(o.material).forEach(t=>{for(const k in t){const x=t[k];if(x&&x.isTexture&&x.image&&x.image.width&&!seen.has(x.source.uuid)){seen.add(x.source.uuid);const z=x.image.width+' '+k+' '+(x.source.data.src||n||o.name||'?').slice(-40);by[z]=(by[z]||0)+x.image.width*x.image.height*5.3/1048576;}}});});return Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,40).map(a=>a[1].toFixed(1)+' '+a[0]).join('\n');}));
await b.close();s.close();})().catch(e=>{console.error(e.message.slice(0,900));process.exit(1)});
