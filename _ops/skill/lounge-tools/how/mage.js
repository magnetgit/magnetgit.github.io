const {chromium}=require('playwright');const fs=require('fs');const TDIR=process.env.THREE_DIR||require('path').join(__dirname,'../node_modules/three');
const OUT=process.env.OUT||require('path').join(__dirname,'../shots/how/mage');fs.mkdirSync(OUT,{recursive:true});
(async()=>{
 const b=await chromium.launch({args:['--mute-audio','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const kind of ['m','pc']){
  const c=await b.newContext(kind==='m'?{viewport:{width:390,height:780},isMobile:true,hasTouch:true,deviceScaleFactor:2}:{viewport:{width:1280,height:760},deviceScaleFactor:1});
  await c.route(/cdn\.jsdelivr\.net\/npm\/three@0\.160\.0\//,r=>{const f=TDIR+'/'+new URL(r.request().url()).pathname.split('three@0.160.0/')[1];r.fulfill({contentType:'text/javascript',body:fs.readFileSync(f)});});
  await c.route(/supabase\.co|jsdelivr\.net\/npm\/@supabase/,r=>r.abort());
  await c.route(/pvgate\.js/,r=>r.fulfill({contentType:'text/javascript',body:'window.G3PVLOCK=false;'}));
  const p=await c.newPage();p.on('dialog',d=>d.accept());
  const note=async(html)=>p.evaluate(h=>{let d=document.getElementById('hwn');if(!d){d=document.createElement('div');d.id='hwn';d.style.cssText='position:fixed;inset:0;z-index:2147483000;pointer-events:none;font:700 15px system-ui,sans-serif;color:#fff';document.body.appendChild(d);}d.innerHTML=h;},html);
  const tag=(x,y,t,w)=>`<div style="position:absolute;left:${x}px;top:${y}px;max-width:${w||240}px;background:#ff9b3d;color:#2a1203;padding:6px 10px;border-radius:10px;box-shadow:0 3px 10px #0008">${t}</div>`;
  const ring=(x,y,r)=>`<div style="position:absolute;left:${x-r}px;top:${y-r}px;width:${2*r}px;height:${2*r}px;border:3px solid #ffcf5a;border-radius:50%;box-shadow:0 0 0 2000px rgba(0,0,0,.28)"></div>`;
  const box=(el,pad)=>p.evaluate(([s,pad])=>{const r=document.querySelector(s).getBoundingClientRect();return {x:r.left-pad,y:r.top-pad,w:r.width+2*pad,h:r.height+2*pad};},[el,pad||4]);
  const skip=async()=>{if(kind==='pc')await p.mouse.move(3,H0/2);for(let i=0;i<12;i++){const v=await p.$('#vn:not([hidden])');if(!v)break;await p.evaluate(()=>{const b=document.querySelector('#vn .vnSkip');if(b)b.click();else document.querySelector('#vn').click();});await p.waitForTimeout(200);}};
  const H0=kind==='m'?780:760;
  const hl=b=>`<div style="position:absolute;left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;border:3px solid #ffcf5a;border-radius:12px;box-shadow:0 0 0 2000px rgba(0,0,0,.35)"></div>`;
  await p.goto('http://localhost:8765/pv3-f50e67874c58/mage/?nodb&nohow&noperf&debug&net=bc&cid=zzhow'+kind);await p.waitForTimeout(2500);
  await p.addStyleTag({content:'#tip{display:none!important}'});await p.click('#bSolo');await p.click('#mSolo');await p.waitForTimeout(500);
  await p.evaluate(()=>{const R=__g3.L().R,S=SV;while(R.t<70){R.H.forEach((h,s)=>{S.botMove(R,h);while(h.offer)S.botPick(R,s);});R.ev=[];S.step(R,1/30);}R.H[0].hp=R.H[0].mhp;R.H[0].offer=null;R.H[0].pend=0;});
  await p.waitForTimeout(2200);await skip();
  // 1: move (레벨 업 카드가 떠 있으면 하나 골라 닫고, 사탕 줄을 비워 찍는 동안 새 카드가 안 뜨게)
  for(let i=0;i<6;i++){if(!await p.$('#cards:not([hidden])'))break;await p.click('#cList button');await p.waitForTimeout(300);}
  await p.evaluate(()=>{const R=__g3.L().R;R.xp=0;R.H.forEach(h=>{h.offer=null;h.pend=0;});});await p.waitForTimeout(300);
  const W=kind==='m'?390:1280,H=kind==='m'?780:760;
  if(kind==='m'){
    await p.touchscreen.tap(1,1);
    const cx=W/2,cy=H*0.72;
    await p.evaluate(([x,y])=>{const cv=document.getElementById('cv');const ev=(t,X,Y)=>cv.dispatchEvent(new PointerEvent(t,{pointerId:7,clientX:X,clientY:Y,pointerType:'touch',bubbles:true}));ev('pointerdown',x,y);ev('pointermove',x+40,y-25);},[cx,cy]);
    await p.waitForTimeout(900);
    await note(ring(cx+20,cy-12,70)+tag(20,cy-150,'누른 채 끌면 그쪽으로 걸어요 · 손을 떼면 멈춰요',260)+`<div style="position:absolute;left:${cx+48}px;top:${cy+30}px;font-size:46px">👆</div>`);
  }else{
    await p.keyboard.down('KeyD');await p.waitForTimeout(900);
    await note(tag(40,H-190,'<b>W A S D</b> 또는 <b>← → ↑ ↓</b> 로 걸어요',300)+`<div style="position:absolute;left:40px;top:${H-140}px;display:grid;grid-template-columns:repeat(3,46px);gap:6px">`+['','W','','A','S','D'].map(k=>`<span style="height:46px;border-radius:9px;${k?'background:#fff;color:#222;box-shadow:0 3px 0 #999':''};display:flex;align-items:center;justify-content:center;font-size:20px">${k}</span>`).join('')+'</div>'+ring(W/2,H/2+30,90));
  }
  await p.waitForTimeout(300);await skip();await p.screenshot({path:`${OUT}/${kind}-1.png`});
  if(kind==='pc')await p.keyboard.up('KeyD');
  await p.evaluate(()=>{const cv=document.getElementById('cv');cv.dispatchEvent(new PointerEvent('pointerup',{pointerId:7,bubbles:true}));});
  await note('');
  // 2: level up cards
  await p.evaluate(()=>{const R=__g3.L().R;R.xp=R.need;R.X.push({x:R.H[0].x,y:R.H[0].y,v:0});});
  await p.waitForTimeout(900);
  const cb=await box('#cList',6),xb=await box('#xpBar',3);
  await note(hl(cb)+`<div style="position:absolute;left:${xb.x}px;top:${xb.y}px;width:${xb.w}px;height:${xb.h}px;border:3px solid #ffcf5a;border-radius:10px"></div>`+tag(Math.min(xb.x+10,W-270),xb.y+xb.h+8,'사탕이 다 차면 레벨 업!',260)+tag(cb.x+6,cb.y-86,kind==='m'?'카드 하나를 톡 눌러 새 마법을 배워요':'카드를 누르거나 1 2 3 키로 골라요',300));
  await p.waitForTimeout(200);await skip();await p.screenshot({path:`${OUT}/${kind}-2.png`});await note('');
  // 3: slots + combine
  await p.evaluate(()=>{const L=__g3.L(),R=L.R,h=R.H[0];h.offer=null;h.pend=0;if(typeof SV.pick==='function'){}document.getElementById('cards').hidden=true;
    const K_=window.MAGE||window.MG||null;const RC=(K_&&K_.RC)||null;});
  await p.evaluate(()=>{const R=__g3.L().R,h=R.H[0],K_=window.SV;const r=K_.RC.find(x=>!x.hid);const W={};W[r.a]=3;W[r.b]=3;h.W=W;h.offer=null;h.pend=0;});
  await skip();await p.waitForTimeout(900);
  const sb=await box('#bMix',4),hb=await box('#hSp',6);
  await note((hb?hl(hb):'')+`<div style="position:absolute;left:${sb.x}px;top:${sb.y}px;width:${sb.w}px;height:${sb.h}px;border:3px solid #ffcf5a;border-radius:12px"></div>`+tag(16,(hb?hb.y:H-120)-96,kind==='m'?'아래 칸이 내 마법 · 재료 둘이 필요한 레벨이 되면 ⚗️ 단추가 빛나요':'아래 칸이 내 마법 · 재료 둘이 필요한 레벨이 되면 ⚗️ 단추(C)가 빛나요',320));
  await p.waitForTimeout(200);await skip();await p.screenshot({path:`${OUT}/${kind}-3.png`});await note('');
  await p.evaluate(()=>document.getElementById('bMix').click());await p.waitForTimeout(600);
  const mb=await box('#mixB',6);
  await note(hl(mb)+tag(Math.max(8,mb.x),Math.max(8,mb.y-60),'조합을 누르면 재료 둘이 더 센 마법 하나가 돼요',300));
  await p.waitForTimeout(200);await skip();await p.screenshot({path:`${OUT}/${kind}-4.png`});await note('');
  await p.evaluate(()=>document.getElementById('mixX').click());
  // 5: co-op
  await p.click('#bQuit');await p.waitForTimeout(800);
  await p.click('#bMake');await p.waitForTimeout(1000);await p.click('#bBot');await p.waitForTimeout(400);await p.click('#bStart');await p.waitForTimeout(600);
  await p.evaluate(()=>{const R=__g3.L().R,S=SV;while(R.t<50){R.H.forEach((h,s)=>{S.botMove(R,h);while(h.offer)S.botPick(R,s);});R.ev=[];S.step(R,1/30);}
    setInterval(()=>{const a=R.H[0],b=R.H[1];b.x=a.x+1.3;b.y=a.y+.4;b.down=true;b.hp=0;b.rev=1.6;a.offer=null;a.pend=0;a.hp=a.mhp;R.xp=0;},30);});
  await p.waitForTimeout(2300);
  const pos=await p.evaluate(()=>{const R=__g3.L().R;return MV.screen(R.H[1].x,R.H[1].y,0);});
  await note(ring(pos.x,pos.y,60)+tag(16,pos.y+80,'쓰러진 친구 곁에 3초 서 있으면 다시 일으켜요 · 사탕과 레벨은 다 같이',300));
  await p.waitForTimeout(200);await skip();await p.screenshot({path:`${OUT}/${kind}-5.png`});
  await c.close();
 }
 await b.close();
})();
