// 눈고개 수비대 조작 시험(실제 누르기·끌기). node play.js [pc|m] : 저장소 옆 h.js(서버+Playwright) 필요
const H=require(process.env.H||'/tmp/w/h.js');const dv=process.argv[2]||'pc',touch=dv==='m';let bad=0;
const ok=(n,v)=>{console.log((v?'  좋음 ':'** 문제 ')+n);if(!v)bad++;};
(async()=>{const {s,port}=await H.serve();const {b,c}=await H.open({vp:touch?{width:390,height:844}:{width:1280,height:720},touch});
const U=`http://localhost:${port}/${H.PV}/snowdef/?net=bc&nodb&debug&soft3d&nohow&t=61d58755bacb3758&cid=`;
const err=[];const p=await H.page(c,U+'aa',m=>{err.push(m);console.log(m);});
const ready=async q=>q.waitForFunction(()=>document.getElementById('load').classList.contains('off'),null,{timeout:40000});await ready(p);
await p.evaluate(()=>{SV.pauseDraw=true;setInterval(()=>SV.draw(.05),50);const m=document.querySelector('#g3how');if(m)m.hidden=true;});
const cdp=touch?await c.newCDPSession(p):null;
const T=async(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
const tap=async(x,y)=>touch?p.touchscreen.tap(x,y):p.mouse.click(x,y);
const drag=async(a,b2)=>{if(touch){await T('touchStart',a.x,a.y);for(let i=1;i<=10;i++)await T('touchMove',a.x+(b2.x-a.x)*i/10,a.y+(b2.y-a.y)*i/10);await T('touchEnd');}else{await p.mouse.move(a.x,a.y);await p.mouse.down();await p.mouse.move(b2.x,b2.y,{steps:10});await p.mouse.up();}await p.waitForTimeout(450);};
const mid=async q=>{const r=await p.locator(q).first().boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2};};
const spot=i=>p.evaluate(i=>{const q=SD.SPOT[i],r=SV.proj(q.x,.3,q.z);return {x:r.x,y:r.y};},i);
const st=()=>p.evaluate(()=>JSON.parse(SD.pack(__sd.S())));
await p.click('#bSolo');await p.click('#mSolo');await p.waitForTimeout(2600);
let S=await st();ok('새 판 시작, 배치 단계',S.ph==='place'&&S.w===1);
// 카드 끌어 놓기 (휴대폰은 손가락 위로 58px)
let to=await spot(8);await drag(await mid('.tc[data-k=peng]'),{x:to.x,y:to.y+(touch?58:6)});S=await st();ok('끌어서 사고 세우기',S.T.length===1&&S.T[0].sp===8&&S.money===360);
// 카드 누르고 자리 누르기
await p.click('.tc[data-k=squ]');await p.waitForTimeout(200);to=await spot(11);await tap(to.x,to.y);await p.waitForTimeout(300);S=await st();ok('눌러서 사고 세우기',S.T.length===2&&S.T[1].sp===11);
await p.keyboard.press('Escape');await p.waitForTimeout(200);
// 타워 끌어 옮기기
let a=await spot(8);to=await spot(10);await drag({x:a.x,y:a.y-14},{x:to.x,y:to.y+(touch?58:6)});S=await st();ok('세운 타워 끌어 옮기기',S.T[0].sp===10&&S.money===260);
// 눌러서 고르고 돌려놓기
a=await spot(11);await tap(a.x,a.y-14);await p.waitForTimeout(300);ok('타워 정보 열림',await p.locator('#info').isVisible());await p.click('#info [data-a=sell]');S=await st();ok('돌려놓으면 돈이 그대로 돌아옴',S.T.length===1&&S.money===360);
// 빈 곳 끌면 시점 이동
const c0=await p.evaluate(()=>SV.cam.tx);await drag({x:touch?200:560,y:touch?300:260},{x:touch?300:660,y:touch?300:260});ok('바탕을 끌면 시점 이동',Math.abs(await p.evaluate(()=>SV.cam.tx)-c0)>1);
S=await st();ok('시점 이동이 타워를 건드리지 않음',S.T.length===1);
// 적 정보·강화
if(touch){await p.click('#iBtn');await p.waitForTimeout(250);}
await p.click('#intel .mb');await p.waitForTimeout(250);ok('적 정보 펼침',await p.locator('.mbd').isVisible());await p.click('#intel [data-t=camp]');await p.waitForTimeout(250);ok('공격할 성채 보기',await p.locator('#intel .mb').count()>=1);if(touch)await p.click('#iBtn');
await p.click('#tray [data-a=forge]');await p.click('.fl[data-k=peng]');await p.click('#forge [data-a=up]');S=await st();ok('강화',S.up.peng.l===1&&S.money===280);
await p.evaluate(()=>{__sd.S().money=2000;__sd.forge('peng');});for(let i=0;i<2;i++)await p.click('#forge [data-a=up]');await p.click('#forge [data-v=b]');await p.click('#ask [data-y="0"]');S=await st();ok('갈래 확인에서 그만두면 안 바뀜',!S.up.peng.v);
await p.click('#forge [data-v=b]');await p.click('#ask [data-y="1"]');S=await st();ok('갈래 고르기',S.up.peng.v==='b');ok('고른 뒤 다시 고르는 단추 없음',await p.locator('#forge [data-v]').count()===0);await p.click('#forge [data-a=close]');
// 관전
const q=await H.page(c,U+'bb',m=>{err.push(m);console.log('관전',m);});await ready(q);await q.waitForSelector('[data-code]',{timeout:9000}).catch(()=>{});ok('방 목록에 보임',await q.locator('#rooms [data-code]').count()===1);
await q.click('#rooms [data-code]');await q.waitForFunction(()=>__sd.S()&&__sd.S().T.length===1&&!document.getElementById('play').hidden,null,{timeout:9000}).catch(()=>{});
ok('관전 화면에 같은 판',await q.evaluate(()=>__sd.S().T.length===1&&__sd.S().up.peng.v==='b'&&document.getElementById('tray').hidden));
await p.bringToFront();
// 시작
await p.click('#tray .go');await p.click('#ask [data-y="1"]');await p.waitForTimeout(1500);S=await st();ok('배치 완료 뒤 방어 시작',S.ph==='def');
await p.click('.wp[data-w=glaive]');const g=await p.evaluate(()=>{const r=SV.proj(3,0,2);return {x:r.x,y:r.y}});await tap(g.x,g.y);await p.waitForTimeout(700);S=await st();ok('무기 바꾸기와 주인공 이동',S.h.wp==='glaive'&&Math.hypot(S.h.tx-3,S.h.tz-2)<.6&&S.h.x>.3);
await p.click('#bSpd');await p.click('#bPause');const t0=(await st()).t;await p.waitForTimeout(500);ok('잠시 멈춤',(await st()).t===t0&&await p.locator('#stopv').isVisible());await p.click('#stopv');await p.waitForTimeout(400);ok('이어서',(await st()).t>t0);
ok('관전도 전투로 넘어감',await q.evaluate(()=>__sd.S().ph==='def'));
if(process.env.SHOT){await q.screenshot({path:'/tmp/w/shots/'+dv+'-watch.jpg',type:'jpeg'});}
// 나갔다가 이어 하기
const before=await st();await p.click('#bQuit');await p.click('#ask [data-y="1"]');await p.waitForTimeout(400);ok('첫 화면에 이어서 하기',/이어서/.test(await p.textContent('#bSolo')));
await p.waitForTimeout(300);await p.reload();await ready(p);await p.evaluate(()=>{SV.pauseDraw=true;setInterval(()=>SV.draw(.05),50);});await p.click('#bSolo');await p.click('#mSolo');await p.waitForTimeout(500);S=await st();ok('새로고침 뒤 전투 중이던 판 이어짐',S.ph==='def'&&S.t>=before.t-.01&&S.up.peng.v==='b');
// 공격까지
await p.evaluate(()=>{const S=__sd.S();let i=0;while(S.ph==='def'&&i++<4e4){S.M.forEach(m=>m.hp=Math.min(m.hp,1));S.gate=420;SD.step(S);}SD.take();});await p.waitForTimeout(3600);S=await st();ok('방어 성공 뒤 공격 준비',S.ph==='plan'&&await p.locator('#plan').isVisible());
await p.click('#plan [data-a=redo]');await p.waitForTimeout(250);ok('길이 안 이어지면 시작 못 함',await p.locator('#plan .go').isDisabled());
const nd=await p.evaluate(()=>{const o=__sd.S().off,n=o.N[10],r=SV.proj(n.x,0,n.z);return {x:r.x,y:r.y}});await tap(nd.x,nd.y);await p.waitForTimeout(300);S=await st();ok('갈림길 눌러 길 잇기',S.off.path[0].slice(-1)[0]===10);
await p.click('#plan .go');await p.waitForTimeout(1900);S=await st();ok('공격 시작',S.ph==='off');
await p.click('.sk[data-s="1"]');await tap(touch?195:640,touch?500:420);await p.waitForTimeout(250);S=await st();ok('기술 쓰기',S.off.sk[1]>10);
await p.evaluate(()=>{const S=__sd.S();S.off.U.forEach(u=>u.hp=.01);S.off.left=.05;});await p.waitForTimeout(3600);ok('지면 결과 화면',await p.locator('#end').isVisible());ok('지면 저장이 지워짐',await p.evaluate(()=>!localStorage.getItem('sd-run')));
await p.click('#end [data-a=again]');await p.waitForTimeout(700);S=await st();ok('다시 시작하면 1웨이브, 강화 초기화',S.w===1&&S.ph==='place'&&!S.up.peng);
ok('콘솔 오류 없음',!err.filter(x=>!/WebGL|ws|supabase/i.test(x)).length);
console.log(bad?'문제 '+bad+'개':'모두 통과');await b.close();s.close();process.exit(bad?1:0);})().catch(e=>{console.error(e.message.slice(0,900));process.exit(1);});
