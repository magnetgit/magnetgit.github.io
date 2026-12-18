const {chromium,devices}=require('playwright');const fs=require('fs');
const path=require('path');
/* three·cannon-es 는 lounge-tools/node_modules 에서 읽음(setup 스크립트가 받아 둠). CDN 이 막힌 곳에서도 돌게 */
const TDIR=path.join(__dirname,'..','node_modules','three');
const CANNON=fs.readFileSync(path.join(__dirname,'..','node_modules','cannon-es','dist','cannon-es.js'));
const PORT=process.env.PORT||8765;
exports.ctx=async(b,kind)=>{
 const ctx=await b.newContext(kind==='m'?{...devices['iPhone 13'],deviceScaleFactor:2}:{viewport:{width:1280,height:800},deviceScaleFactor:1.5});
 await ctx.route(/cdn\.jsdelivr|unpkg|esm\.sh/,r=>{if(!/supabase/.test(r.request().url()))console.log('blocked',r.request().url());r.abort();});
 await ctx.route(/supabase\.co/,r=>r.abort());
 await ctx.route(/cdn\.jsdelivr\.net\/npm\/three@0\.160\.0\//,r=>{const u=new URL(r.request().url());const f=TDIR+'/'+u.pathname.split('three@0.160.0/')[1];r.fulfill({contentType:'text/javascript',body:fs.readFileSync(f)});});
 await ctx.route(/cdn\.jsdelivr\.net\/npm\/cannon-es/,r=>r.fulfill({contentType:'text/javascript',body:CANNON}));
 await ctx.route(/pvgate\.js/,r=>r.fulfill({contentType:'text/javascript',body:'window.G3PVLOCK=false;'}));
 await ctx.addInitScript(()=>{try{localStorage.setItem('g3how-darts','1');['bowling','pool','golf','ludo','yacht','onecard'].forEach(g=>localStorage.setItem('g3how-'+g,'1'));}catch(e){}});
 return ctx;
};
exports.open=async(ctx,g,qs='')=>{const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
 await p.goto(`http://localhost:${PORT}/${process.env.LIVE?"":"pv3-f50e67874c58/"}${g}/?hard3d&nohow${qs}`);await p.waitForTimeout(2500);return p;};
exports.chromium=chromium;
