// 한방 야구 첫 화면 카드 그림(900x480). 맞힌 순간을 찍음. 모델이 바뀌면 다시 실행한 뒤 webp 로 저장
//   node baseball-card.js out.png '{"sw":{"dt":0,"x":0.05,"y":0.77,"pw":1},"t":4,"after":0.02,"fov":35,"cam":[3.1,0.85,1.1],"look":[-3.7,1.6,-3]}'
//   (lib.js = 시험 브라우저 띄우기: launch 는 chromium.launch, ctx 는 three 를 로컬 파일로 주고 pvgate 를 끈 컨텍스트, B 는 미리보기 주소)
const L=require('./lib.js'),fs=require('fs');const out=process.argv[2],V=JSON.parse(process.argv[3]);
(async()=>{const b=await L.launch();const c=await L.ctx(b,{viewport:{width:900,height:480},deviceScaleFactor:+(process.argv[4]||1)});const p=await c.newPage();L.watch(p,'card');
await p.goto(L.B+'?nodb&nohow&debug&q=3');await p.waitForFunction(()=>window.BV&&BV.ready(),null,{timeout:60000});await p.waitForTimeout(1200);
await p.evaluate(()=>{document.querySelectorAll('body>*:not(canvas):not(script)').forEach(e=>e.style.display='none');});
const u=await p.evaluate(async V=>{window.TT=0;BV.clock=()=>TT;BV.setPad(0,0);const g=BB.newGame([{id:'a',name:'a'},{id:'b',name:'b'}],{inn:3});g.on=V.on||[0,0,0];BV.scene(V.d||0,V.d?0:1,g.on,{lead:[0,0,0],p:0,b:V.b||0,bl:V.bl||0,p:V.p||0},Math.random());BV.mode(V.mode||'bat');BV.board(g);
 BB.throwIt(g,{k:'fast',x:.05,y:.8,q:0},V.sd||5);BV.pitch(g.pit);if(V.sw){BB.swingIt(g,V.sw,V.sd||5);BV.result(g.play);}
 const D=1/60;while(TT<V.t){TT+=D;BV.step_(D);if(V.after!=null&&!window._h&&BV.live()&&BV.live().hit){window._h=TT;V.t=TT+V.after;}}
 const X=BV._(),cam=X.cam,r=X.ren,sc=X.scene;if(!V.keep)sc.traverse(o=>{if(o.isMesh&&o.renderOrder>5&&V.hideUI)o.visible=false;});BV.draw(0);r.setPixelRatio(1);r.setSize(1800,960,false);cam.aspect=1.875;cam.fov=V.fov;cam.position.set(...V.cam);cam.lookAt(...V.look);cam.updateProjectionMatrix();cam.updateMatrixWorld();r.render(sc,cam);return JSON.stringify(BV.balls().toArray())+'|'+r.domElement.toDataURL('image/png');},V);
const [m,d]=u.split('|');console.log(m);fs.writeFileSync(out,Buffer.from(d.split(',')[1],'base64'));await b.close();})().catch(e=>{console.log('ERR',e.message.slice(0,500));process.exit(1)});
