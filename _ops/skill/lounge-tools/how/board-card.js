// 털뭉치 보더즈 첫 화면 카드 그림(900x480). 게임 화면(?nodb&debug)의 솔숲에 보더 셋을 세워 찍음. 모델이 바뀌면 그대로 다시 실행
//   PORT=8765 node board-card.js out.png     BASE 로 주소를, CARD 로 값(JSON)을 바꿀 수 있음
let pw;try{pw=require('playwright');}catch(e){pw=require(process.env.PLAYWRIGHT);}
const out=process.argv[2]||'card.png',V=Object.assign({S:772,cam:[776.6,1.5,5.0],look:[768,2.25,4.9],fov:41,mt:-210,mr:-1.35,sun:[-46,60]},JSON.parse(process.env.CARD||'{}'));
(async()=>{const b=await pw.chromium.launch({...(process.env.CHANNEL?{channel:process.env.CHANNEL}:{}),args:['--mute-audio','--ignore-gpu-blocklist',...(process.platform==='win32'?['--use-angle=d3d11']:[])]});
const p=await b.newPage({viewport:{width:900,height:480},deviceScaleFactor:2});p.on('pageerror',e=>console.log('PAGE',e.message.slice(0,300)));
await p.route(/supabase\.co/,r=>r.abort());await p.route(/pvgate\.js/,r=>r.fulfill({contentType:'text/javascript',body:'window.G3PVLOCK=false;'}));
await p.goto((process.env.BASE||`http://localhost:${process.env.PORT||8765}`)+'/pv3-f50e67874c58/board/?nodb&debug&nohow&q=3');
await p.waitForSelector('#bSolo',{state:'visible',timeout:60000});await p.waitForTimeout(2000);await p.evaluate(()=>BDV.open('pine'));await p.waitForTimeout(3500);
const u=await p.evaluate(async V=>{const T=await import('three'),sc=BDV.scene(),cam=BDV.cam(),MP=BDMAP,M=MP.build('pine'),S=V.S,Y=new T.Vector3(0,1,0);
 const P=(s,u,h,k)=>{const o=MP.world(M,s,u,(k?BD.surf(M,s,u,1e9):MP.terr(M,s,u))+(h||0));return new T.Vector3(o.x,o.y,o.z);};
 BDV.demo();BDV.demoAt(S-14);for(let i=0;i<4;i++)BDV.draw(.016);const mt=sc.children.find(o=>Math.abs(o.position.x-cam.position.x)<1e-6&&Math.abs(o.position.y-cam.position.y+20)<1e-6);
 const th=MP.at(M,M.TH,S),fw=new T.Vector3(Math.sin(th),0,-Math.cos(th)),rt=new T.Vector3(Math.cos(th),0,Math.sin(th)),F=[];
 for(const r of V.riders){const q=new BDR.Rider(r.ch,{hat:r.hat||'none',suit:'classic',deck:r.deck||'classic'});sc.add(q.root);F.push([q,r]);}
 await new Promise(r=>setTimeout(r,2500));BDV.demoAt(S-14);BDV.draw(.001);M.flake.forEach(()=>0);
 cam.fov=V.fov;cam.position.copy(P(V.cam[0],V.cam[2],V.cam[1]));cam.lookAt(P(V.look[0],V.look[2],V.look[1]));cam.updateProjectionMatrix();cam.updateMatrixWorld();
 for(const [q,r] of F){for(let i=0;i<80;i++){q.bl=9;q.t=2+i*.001;q.pose(r.st,.03);}
  q.root.position.copy(P(r.at[0],r.at[1],r.at[2],r.top));const g=P(r.at[0]+.5,r.at[1],0,r.top).sub(P(r.at[0]-.8,r.at[1],0,r.top)).normalize(),pit=r.at[2]>.3?0:Math.asin(g.y);
  q.root.quaternion.setFromAxisAngle(Y,-th).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),pit));
  const e=r.rot||[0,0,0],rq=new T.Quaternion().setFromEuler(new T.Euler(e[0],e[1],e[2],'YXZ'));q.turn.quaternion.copy(rq);q.turn.position.set(0,.72,0).sub(new T.Vector3(0,.72,0).applyQuaternion(rq));
  q.root.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=o.name!=='outline';}});q.root.updateMatrixWorld(true);
  /* 고개를 카메라 쪽으로 */
  if(r.face!=null){const h=q.b.head,hp=h.getWorldPosition(new T.Vector3()),d=cam.position.clone().sub(hp);const yaw=Math.atan2(d.x,d.z)+(r.face||0),tr=new T.Quaternion().setFromEuler(new T.Euler(r.nod||0,yaw,r.tilt||0,'YXZ'));const cur=h.getWorldQuaternion(new T.Quaternion()).slerp(tr,r.turn==null?1:r.turn);h.quaternion.copy(h.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(cur));q.root.updateMatrixWorld(true);}
  q.mm.forEach(m=>{const D=m.morphTargetDictionary;for(const k in D)if(k!=='hat')m.morphTargetInfluences[D[k]]=k===r.ex?(r.exk||1):0;});
  /* 눈보라 */
  const n=r.snow||0,c=new T.Color(.86,.93,1),bp=P(r.at[0],r.at[1],r.at[2],r.top);for(let i=0;i<n;i++){const a=Math.random(),sd=r.side*(1+Math.random()*7),v=rt.clone().multiplyScalar(sd).addScaledVector(fw,-2-Math.random()*5*a);BDX.puff(bp.x-fw.x*a*1.6,bp.y+.05,bp.z-fw.z*a*1.6,v.x,1+Math.random()*5.5*Math.random()+Math.random()*1.5,v.z,1.6,(.07+Math.random()*.16)*(r.sz||1),.9,.8,7,1,c);}}
 for(let i=0;i<20;i++)BDX.stepParts(.02,0,0);
 if(mt){mt.position.copy(cam.position).y-=V.mt==null?20:V.mt;mt.rotation.y=V.mr||0;}
 const sa=fw.clone().multiplyScalar(V.sun[0]).addScaledVector(rt,V.sun[1]);sc.traverse(o=>{if(o.isDirectionalLight&&o.castShadow){o.target.position.copy(P(S-3,2));o.target.updateMatrixWorld();o.position.copy(o.target.position).add(sa).add(new T.Vector3(0,V.sunY||62,0));}});
 sc.updateMatrixWorld(true);BDX.render(0);BDX.render(0);return BDV.ren().domElement.toDataURL('image/png');},Object.assign({riders:[
  /* at: [앞으로 간 거리, 옆, 눈에서 뜬 높이] */
  {ch:'fox',hat:'goggle',at:[772.9,3.45,1.55],st:{md:'air',gr:5,v:24},rot:[.15,.35,.35],face:.2,turn:.8,nod:.08,ex:'happy'},
  {ch:'bear',hat:'beanie',at:[769.8,7.9,.02],st:{md:'gnd',v:24,edge:-.7,ch:.25},rot:[0,.35,-.22],face:.1,turn:.75,ex:'happy',snow:380,sz:1,side:.8},
  {ch:'rabbit',at:[767.6,6.35,.02],st:{md:'gnd',v:24,edge:.7,ch:.2},rot:[0,.25,.2],face:0,turn:.75,ex:'happy',exk:.9,snow:260,sz:1,side:-.7}]},V));
require('fs').writeFileSync(out,Buffer.from(u.split(',')[1],'base64'));await b.close();console.log('찍음',out);})().catch(e=>{console.log('ERR',e.message.slice(0,900));process.exit(1);});
