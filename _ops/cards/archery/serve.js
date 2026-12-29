const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),http=require('http');
const R=path.resolve(__dirname,'../../..'),W=process.env.CARD_TMP||'/tmp/archery-card';
const srv=http.createServer((q,s)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';let f=path.join(R,p);if(!fs.existsSync(f)){s.writeHead(404);return s.end();}
 const t={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png'}[path.extname(f)]||'application/octet-stream';
 let b=fs.readFileSync(f);
 if(p==='/archery/view.js')b=b.toString().replace('var off=Math.round((S.pb-S.pt)/2)','if(window.__cam)window.__cam(cam,LX,ARX,ARZ);var off=Math.round((S.pb-S.pt)/2)').replace('var AV=window.AV={frames:0,','var AV=window.AV={X:function(){return {T:T,ren:ren,scene:scene,cam:cam,archers:archers,lanes:lanes,S:S,playA:playA,strA:strA,setChar:setChar,LX:LX,ARX:ARX,ARZ:ARZ};},frames:0,').replace('function stepModel(a,L,dt){','function stepModel(a,L,dt){if(window.__hold)return;');
 if(p==='/archery/view.js')b=b.replace('if(GP.go(now)){ren.render','if(window.__rend&&GP.go(now)){ren.render');
 s.writeHead(200,{'content-type':t});s.end(b);});
module.exports=async(w,h,dpr,fn)=>{await new Promise(r=>srv.listen(0,r));const port=srv.address().port;
 const b=await chromium.launch({args:['--mute-audio','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:dpr});
 p.on('console',m=>{if(m.type()=='error'||m.type()=='warning')console.log(m.text().slice(0,200))});p.on('pageerror',e=>console.log('PE',e.message));
 await p.route('**cdn.jsdelivr.net/**',r=>{const m=/three@0\.160\.0\/(.*?)(\?|$)/.exec(r.request().url());const f=m&&W+'/three/package/'+m[1];if(f&&fs.existsSync(f))return r.fulfill({body:fs.readFileSync(f),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}});r.abort();});
 await p.goto(`http://localhost:${port}/archery/?nodb&debug&gfx=hi&hard3d`);
 try{await p.waitForFunction(()=>window.AV&&AV.ready()&&AV.X().archers.filter(a=>a.mix).length>=8&&AV.info().range,null,{timeout:40000});}catch(e){console.log(await p.evaluate(()=>JSON.stringify([!!window.AV,AV.ready(),AV.ready()&&AV.X().archers.length,AV.ready()&&AV.X().archers.map(a=>!!a.mix),AV.info()])));await b.close();srv.close();return;}
 await p.waitForTimeout(300);
 try{await fn(p);}finally{await b.close();srv.close();}};
