// 눈고개 수비대 조작 시험(실제 누르기·끌기). node play.js [pc|m] : 저장소 옆 h.js(서버+Playwright) 필요
const H=require(process.env.H||'/tmp/w/h.js');const dv=process.argv[2]||'pc',touch=dv==='m';let bad=0;
const ok=(n,v)=>{console.log((v?'  좋음 ':'** 문제 ')+n);if(!v)bad++;};
(async()=>{const {s,port}=await H.serve();const {b,c}=await H.open({vp:touch?{width:390,height:844}:{width:1280,height:720},touch});
const U=`http://localhost:${port}/${H.PV==="."?"":H.PV+"/"}snowdef/?net=bc&nodb&debug&soft3d&nohow&t=61d58755bacb3758&cid=`;
const err=[];const p=await H.page(c,U+'aa',m=>{err.push(m);console.log(m);});
const ready=async q=>q.waitForFunction(()=>window.G3LOAD&&!G3LOAD.busy(),null,{timeout:40000});await ready(p);
await p.evaluate(()=>{SV.pauseDraw=true;setInterval(()=>SV.draw(.05),50);const m=document.querySelector('#g3how');if(m)m.hidden=true;});
const cdp=touch?await c.newCDPSession(p):null;
const T=async(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
const tap=async(x,y)=>touch?p.touchscreen.tap(x,y):p.mouse.click(x,y);
const drag=async(a,b2)=>{if(touch){await T('touchStart',a.x,a.y);for(let i=1;i<=10;i++)await T('touchMove',a.x+(b2.x-a.x)*i/10,a.y+(b2.y-a.y)*i/10);await T('touchEnd');}else{await p.mouse.move(a.x,a.y);await p.mouse.down();await p.mouse.move(b2.x,b2.y,{steps:10});await p.mouse.up();}await p.waitForTimeout(450);};
const mid=async q=>{const r=await p.locator(q).first().boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2};};
/* 시험에 쓰는 칸 셋(격자): 길에 둘러싸인 가운데, 왼쪽 아래, 오른쪽 */
const A3=148,A5=196,A7=166;
const spot=i=>p.evaluate(i=>{const q=SD.SPOT[i],r=SV.proj(q.x,.3,q.z);return {x:r.x,y:r.y};},i);
const st=()=>p.evaluate(()=>JSON.parse(SD.pack(__sd.S())));
await p.click('#bSolo');await p.click('#mSolo');await p.waitForFunction(()=>!document.getElementById('tint').hidden,null,{timeout:9000}).catch(()=>{});
ok('처음 타워 소개가 뜸',await p.locator('#tint .tiB').isVisible());await p.waitForTimeout(1500);ok('소개 카드에 3D 모습',await p.evaluate(()=>{const c=document.getElementById('tiC'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,k=new Set();for(let i=0;i<d.length;i+=388)k.add((d[i]>>4)+','+(d[i+1]>>4)+','+(d[i+2]>>4));return k.size>12;}));
for(let i=0;i<3;i++)await p.click('#tint .go');ok('세 장을 넘기면 닫힘',!(await p.locator('#tint .tiB').count()));await p.waitForTimeout(900);
ok('아직 안 열린 타워는 살 수 없음',await p.evaluate(()=>!__sd.act({t:'place',k:'beav',sp:148})&&__sd.S().T.length===0));await p.locator('.tc[data-k=beav]').scrollIntoViewIfNeeded();await p.click('.tc[data-k=beav]');ok('잠긴 타워를 누르면 소개',/2웨이브에 열려요/.test(await p.textContent('#tint')));await p.click('#tint [data-a=x]');await p.locator('.tc[data-k=peng]').scrollIntoViewIfNeeded();
let S=await st();ok('새 판 시작, 배치 단계',S.ph==='place'&&S.w===1);
// 카드 끌어 놓기 (휴대폰은 손가락 위로 58px)
let to=await spot(A3);await drag(await mid('.tc[data-k=peng]'),{x:to.x,y:to.y+(touch?58:6)});S=await st();ok('끌어서 사고 세우기',S.T.length===1&&S.T[0].sp===A3&&S.money===360);
// 카드 누르고 자리 누르기
await p.click('.tc[data-k=squ]');await p.waitForTimeout(200);to=await spot(A5);await tap(to.x,to.y);await p.waitForTimeout(300);S=await st();ok('눌러서 사고 세우기',S.T.length===2&&S.T[1].sp===A5);
await p.keyboard.press('Escape');await p.waitForTimeout(200);
// 타워 끌어 옮기기
let a=await spot(A3);to=await spot(A7);await drag({x:a.x,y:a.y-14},{x:to.x,y:to.y+(touch?58:6)});S=await st();ok('세운 타워 끌어 옮기기',S.T[0].sp===A7&&S.money===260);
// 눌러서 고르고 돌려놓기
a=await spot(A5);await tap(a.x,a.y-14);await p.waitForTimeout(300);ok('타워 정보 열림',await p.locator('#info').isVisible());await p.click('#info [data-a=sell]');S=await st();ok('돌려놓으면 돈이 그대로 돌아옴',S.T.length===1&&S.money===360);
// 빈 곳 끌면 시점 이동
const c0=await p.evaluate(()=>SV.cam.tx);await drag({x:touch?200:560,y:touch?300:260},{x:touch?300:660,y:touch?300:260});ok('바탕을 끌면 시점 이동',Math.abs(await p.evaluate(()=>SV.cam.tx)-c0)>1);
S=await st();ok('시점 이동이 타워를 건드리지 않음',S.T.length===1);
// 적 정보·강화
if(touch){await p.click('#iBtn');await p.waitForTimeout(250);}
await p.click('#intel .mb');await p.waitForTimeout(250);ok('적 정보 펼침',await p.locator('.mbd').isVisible());await p.click('#intel [data-t=camp]');await p.waitForTimeout(250);ok('공격할 성채 보기',await p.locator('#intel .mb').count()>=1);if(touch)await p.click('#iBtn');
await p.click('#tray [data-a=forge]');await p.click('#forge .fl[data-k=sup]');await p.click('#forge [data-up=a]');S=await st();ok('공용 강화',S.sup.a===1&&S.money===210);
// 되돌리기: 강화 하나, 돌려놓기 하나씩 물리면 돈과 타워가 그대로
await p.click('#forge [data-a=close]');await p.click('#undo');S=await st();ok('되돌리기: 강화 취소와 전액 환불',S.sup.a===0&&S.money===360);await p.click('#undo');S=await st();ok('되돌리기: 돌려놓은 타워가 다시 섬',S.T.length===2&&S.money===260);
a=await spot(A5);await p.keyboard.press('Escape');await tap(a.x,a.y-14);await p.waitForTimeout(300);await p.click('#info [data-a=sell]');
// 주인공 무기 사기
await p.evaluate(()=>{__sd.S().money=570;__sd.forge('hero');});ok('못 사는 무기는 단추가 눌리지 않음',await p.locator('#forge [data-b=staff]').isDisabled());await p.click('#forge [data-b=glaive]');S=await st();ok('돈으로 무기 사기',S.own.includes('glaive')&&S.money===170);await p.click('#forge [data-a=close]');await p.click('#undo');S=await st();ok('되돌리기: 무기 값 환불',!S.own.includes('glaive')&&S.money===570);
await p.evaluate(()=>__sd.forge('hero'));await p.click('#forge [data-b=glaive]');
await p.click('#forge .fl[data-k=book]');ok('연계 책: 다섯 줄, 못 찾은 것은 가림',await p.locator('#forge .cbR').count()===5&&await p.locator('#forge .cbR.nf').count()===5-(await st()).cb.length);
await p.click('#forge [data-a=close]');await p.evaluate(()=>{__sd.S().money=2000;});
ok('타워 수 제한 없음(도전만 12), 길 위에는 막는 것만',await p.evaluate(()=>{const S=SD.newRun(9,{an:'fox',wp:'ball'}),L=SD.SPOT.filter(q=>!q.road),r=SD.SPOT.find(q=>q.road).i;S.money=9e4;let n=0;L.forEach(q=>{if(SD.act(S,{t:'place',k:'peng',sp:q.i}))n++;});S.T.pop();const C=SD.newRun(9,{an:'fox',wp:'ball'},'few');return n===L.filter(q=>q.ld===0&&!q.mid).length&&n>100&&SD.capU(C)===12&&!SD.placeNo(S,'peng',L.filter(q=>q.ld===0&&!q.mid).pop().i)&&SD.placeNo(S,'log',L.filter(q=>q.ld===0&&!q.mid).pop().i)==='land'&&SD.placeNo(S,'squ',r)==='road'&&!SD.placeNo(S,'log',r);}));
// 뽑기: 되돌리고 다시 뽑아도 같은 것, 자리를 누르면 세워짐
await p.evaluate(x=>{SV.cam.x=SV.cam.tx=x;},c0);await p.waitForTimeout(200);await p.keyboard.press('Escape');await p.locator('.tc.dr.d0').scrollIntoViewIfNeeded();await p.click('.tc.dr.d0');await p.waitForTimeout(350);S=await st();const dk=S.hd&&S.hd.k;ok('뽑으면 손에 듦',!!dk&&await p.locator('.tc.hd').isVisible());await p.click('#undo');await p.waitForTimeout(350);ok('되돌리면 손이 빔',!(await st()).hd);await p.click('.tc.dr.d0');await p.waitForTimeout(700);S=await st();ok('다시 뽑아도 같은 것',S.hd.k===dk);
to=await spot(A3);await tap(to.x,to.y);await p.waitForTimeout(300);S=await st();ok('뽑은 타워 세우기',!S.hd&&S.T.length===2&&S.T[1].k===dk&&S.T[1].sp===A3);await p.keyboard.press('Escape');await p.waitForTimeout(250);
// 합치기: 정보 칸의 합치기를 누르고 다른 타워를 누름, 닫으면 그대로, 고르면 하나로
a=await spot(A3);await tap(a.x,a.y-14);await p.waitForTimeout(300);await p.click('#info [data-a=sell]');await p.evaluate(sp=>{__sd.act({t:'place',k:'peng',sp});__sd.paint();},A3);await p.waitForTimeout(500);
const mrg=async()=>{await p.keyboard.press('Escape');let a=await spot(A7);await tap(a.x,a.y-14);await p.waitForTimeout(300);const id=await p.evaluate(sp=>{const S=__sd.S(),t=S.T.find(t=>t.sp===sp);return SU.combos(S,t).find(e=>e.k==='peng'&&e.v==='b').id;},A7);await p.click('#info [data-ce="'+id+'"]');await p.waitForTimeout(400);a=await spot(A3);await tap(a.x,a.y-14);await p.waitForTimeout(300);};
await mrg();ok('재료 칸 둘 다 참',await p.locator('#kx .kxo.f').count()===2);await p.click('#kx [data-ka=x]');S=await st();ok('닫으면 그대로',S.T.length===2&&!S.T.some(t=>t.v));
{const m0=S.money,SDFEE=30;/* 고급으로 합치는 값 */await mrg();await p.click('#kx [data-ka=go]');S=await st();ok('누른 타워 자리에서 하나로 합쳐짐',S.T.length===1&&S.T[0].v==='b'&&S.T[0].sp===A7&&S.money===m0-SDFEE);await p.keyboard.press('Escape');
await p.evaluate(()=>{for(const sp of [196,148])__sd.act({t:'place',k:'squ',sp});__sd.paint();});await p.waitForTimeout(500);a=await spot(A3);to=await spot(A5);await drag({x:a.x,y:a.y-14},{x:to.x,y:to.y-14+(touch?58:6)});ok('같은 타워 위에 끌어 놓으면 합치기 창',await p.locator('#mrg .vc').count()===2);await p.click('#mrg [data-r=squ_a]');S=await st();ok('끌어서 합치기',S.T.length===2&&S.T[1].k==='squ'&&S.T[1].v==='a'&&S.T[1].sp===A5);
/* 힘 보태기: 똑같은 것 둘이 하나로, 특성 카드 석 장. 되돌렸다 다시 해도 같은 카드 */
{await p.keyboard.press('Escape');await p.evaluate(()=>{const S=__sd.S();S.money=5000;for(const q of SD.SPOT.filter(q=>!SD.placeNo(S,'squ',q.i)).slice(0,2))__sd.act({t:'place',k:'squ',sp:q.i});const L=S.T.filter(t=>t.k==='squ'&&!t.v);__sd.act({t:'merge',to:L[0].id,id:L[1].id,r:'squ_a'});const M=S.T.filter(t=>t.v==='a'&&t.k==='squ');__sd.merge({to:M[0].id,id:M[1].id});});
const cards=()=>p.$$eval('#mrg .tk b',e=>e.map(x=>x.textContent).join());await p.click('#mrg [data-r=squ_a]');const c1=await cards();S=await st();ok('힘 보태기: 특성 카드 세 장',c1.split(',').length===3&&S.T.some(t=>t.b===1));await p.click('#mrg [data-a=x]');await p.click('#undo');await p.waitForTimeout(200);await p.evaluate(()=>{const M=__sd.S().T.filter(t=>t.v==='a'&&t.k==='squ');__sd.merge({to:M[0].id,id:M[1].id});});await p.click('#mrg [data-r=squ_a]');ok('되돌렸다 다시 해도 같은 카드',await cards()===c1);await p.click('#mrg [data-a=reroll]');ok('다시 뽑으면 다른 카드',await cards()!==c1);await p.click('#mrg [data-tr="0"]');S=await st();ok('특성 고르기',S.T.some(t=>t.tr&&t.tr.length===1&&t.tr[0])&&!(await p.locator('#mrg').isVisible()));
await p.evaluate(()=>{const S=__sd.S();while(S.hist.length&&!(S.T.length===2&&S.T.every(t=>t.v)&&S.T[1].b===0||S.T.length<2))__sd.act({t:'undo'});__sd.paint();});await p.keyboard.press('Escape');await p.waitForTimeout(300);}
await p.click('#undo');S=await st();ok('합치기 되돌리기',S.T.filter(t=>t.k==='squ'&&!t.v).length===2);await p.click('#undo');await p.click('#undo');await p.keyboard.press('Escape');}
await p.evaluate(()=>__sd.forge('rcp'));ok('조합 책 줄 수(전용 44 + 고급·특수 31), 신화부터는 이름을 가림',await p.locator('#forge .rx').count()===75&&await p.locator('#forge .rx .hnt').count()>0);await p.click('#forge [data-a=close]');
// 관전
const q=await H.page(c,U+'bb',m=>{err.push(m);console.log('관전',m);});await ready(q);await q.waitForSelector('[data-code]',{timeout:9000}).catch(()=>{});ok('방 목록에 보임',await q.locator('#rooms [data-code]').count()===1);
await q.click('#rooms [data-code]');await q.waitForFunction(()=>__sd.S()&&__sd.S().T.length===1&&!document.getElementById('play').hidden,null,{timeout:9000}).catch(()=>{});
ok('관전 화면에 같은 판',await q.evaluate(()=>__sd.S().T.length===1&&__sd.S().T[0].v==='b'&&document.getElementById('tray').hidden));
await p.bringToFront();
// 시작
/* 함정: 열린 웨이브에만 살 수 있고, 하나 더 사서 합치고, 되돌리면 합치기만 물러나고, 조합식으로 새 함정이 됨 */
{const r=await p.evaluate(()=>{const S=__sd.S(),w=S.w,m=S.money,n=S.hist.length,R=SD.SPOT.filter(s=>s.road&&!S.T.some(t=>t.sp===s.i)),o=[];o.push(!SD.act(S,{t:'place',k:'roll',sp:R[0].i}));S.w=7;S.money=5000;SD.DL.forEach((k,i)=>{if(!SD.act(S,{t:'place',k,sp:R[i].i})||!SD.act(S,{t:'dup',id:S.T[S.T.length-1].id}))o.push(k);});const t=S.T[S.T.length-1];o.push(t.u===1&&!SD.act(S,{t:'dup',id:t.id}));SD.act(S,{t:'undo'});{const z=S.T.find(x=>x.id===t.id);o.push(!!z&&!z.u);}SD.act(S,{t:'place',k:'log',sp:R[SD.DL.length].i});o.push(SD.act(S,{t:'craft',r:'swing'})&&S.T.some(x=>x.k==='swing'));while(S.hist.length>n)SD.act(S,{t:'undo'});o.push(S.money===5000);S.w=w;S.money=m;return o;});ok('함정 여섯 가지 놓기, 합치기, 되돌리기, 조합식 '+JSON.stringify(r),r.length===5&&r.every(x=>x===true));}
await p.click('#tray .go');await p.click('#ask [data-y="1"]');await p.waitForTimeout(1500);S=await st();ok('배치 완료 뒤 방어 시작',S.ph==='def');ok('전투가 시작되면 되돌리기 없음',!(await p.locator('#undo').isVisible()));ok('없는 무기는 단추가 없음',await p.locator('.wp[data-w=staff]').count()===0);
await p.click('.wp[data-w=glaive]');const g=await p.evaluate(()=>{const r=SV.proj(3,0,2);return {x:r.x,y:r.y}});await tap(g.x,g.y);await p.waitForTimeout(700);S=await st();ok('무기 바꾸기와 주인공 이동',S.h.wp==='glaive'&&Math.hypot(S.h.tx-3,S.h.tz-2)<.6&&S.h.x>.3);
// 전투 중 옮기기: 타워를 누르고 빈자리를 누르면 달려가 서고, 바로는 다시 못 옮김
{const q=await p.evaluate(()=>{const S=__sd.S(),t=S.T.find(t=>!SD.TK[t.k].dev&&!SD.TK[t.k].road);S.M.forEach(m=>m.hp=m.mh=9e3);SV.cam.tx=SV.cam.x=t.x;SV.cam.tz=SV.cam.z=t.z;return t.id;});await p.waitForTimeout(500);
const P=await p.evaluate(id=>{const S=__sd.S(),t=S.T.find(t=>t.id===id),f=SD.SPOT.filter(s=>!s.road&&Math.hypot(s.x-t.x,s.z-t.z)>4&&!S.T.some(o=>o.sp===s.i)).sort((a,b)=>Math.hypot(a.x-t.x,a.z-t.z)-Math.hypot(b.x-t.x,b.z-t.z))[0];return [SV.proj(t.x,.9,t.z),SV.proj(f.x,.3,f.z),f.i];},q);
await tap(P[0].x,P[0].y);await p.waitForTimeout(250);await p.locator('#kx [data-ka="mv"]').click();await p.waitForTimeout(250);await tap(P[1].x,P[1].y);await p.waitForTimeout(250);const g1=await p.evaluate(id=>{const t=__sd.S().T.find(t=>t.id===id);return [t.sp,!!t.go];},q);ok('전투 중 타워가 빈자리로 달려감',g1[0]===P[2]&&g1[1]);
const g2=await p.evaluate(id=>{const S=__sd.S();for(let i=0;i<150;i++){S.gate=420;SD.step(S);}const t=S.T.find(t=>t.id===id);return [t.go?1:0,t.mc>0,SD.act(S,{t:'shift',id,sp:SD.SPOT.find(s=>!s.road&&!S.T.some(o=>o.sp===s.i)).i})];},q);ok('도착하면 바로 다시 옮길 수 있음',!g2[0]&&!g2[1]&&g2[2]);}
// 방어 중 뽑기, 세우기, 합치기: 창이 떠 있으면 시간이 멈추고, 3초쯤 뒤에 하나가 됨
{await p.evaluate(()=>{__sd.S().money=500;});await p.waitForTimeout(250);await p.click('#fBuy [data-y=draw][data-h="0"]');await p.waitForTimeout(250);const f=await p.evaluate(()=>{const S=__sd.S(),c=SV.cam,q=SD.SPOT.filter(q=>!SD.placeNo(S,S.hd.k,q.i)&&!S.T.some(t=>Math.hypot(t.x-q.x,t.z-q.z)<5)).sort((a,b)=>Math.hypot(a.x-c.tx,a.z-c.tz)-Math.hypot(b.x-c.tx,b.z-c.tz))[0],r=SV.proj(q.x,.3,q.z);return {x:r.x,y:r.y,n:S.T.length,i:q.i};});await tap(f.x,f.y);await p.waitForTimeout(250);S=await st();ok('방어 중 뽑아서 세우기',!S.hd&&S.T.length===f.n+1&&S.T[f.n].sp===f.i);
await p.evaluate(()=>{const S=__sd.S();S.money=900;const L=SD.SPOT.filter(q=>!SD.placeNo(S,'peng',q.i)).slice(-2);S.hd={k:'peng',paid:90};SD.act(S,{t:'place',k:'peng',sp:L[0].i,hand:1});S.hd={k:'peng',paid:90};const t=S.T[S.T.length-1];__sd.merge({to:t.id,hand:1});window.mt=t.id;});const w0=(await st()).t;await p.waitForTimeout(500);ok('합치기 창이 떠 있으면 시간이 멈춤',(await st()).t===w0);await p.click('#mrg [data-r=peng_a]');await p.waitForTimeout(300);ok('합치는 동안 쉼',await p.evaluate(()=>!!__sd.S().T.find(t=>t.id===mt).mg));for(let i=0;i<30&&await p.evaluate(()=>!!__sd.S().T.find(t=>t.id===mt).mg);i++)await p.waitForTimeout(400);await p.waitForTimeout(300);ok('방어 중 합치기',await p.evaluate(()=>{const t=__sd.S().T.find(t=>t.id===mt);return t.v==='a'&&!t.mg;}));
await p.click('#fBuy [data-y=sup]');ok('방어 중 공용 강화',await p.locator('#forge [data-up=a]').isVisible());await p.click('#forge [data-up=a]');ok('강화가 오름',(await st()).sup.a>=1);await p.click('#forge [data-a=close]');}
await p.click('#bSpd');await p.click('#bPause');const t0=(await st()).t;await p.waitForTimeout(500);ok('잠시 멈춤',(await st()).t===t0&&await p.locator('#stopv').isVisible());await p.click('#stopv p');await p.waitForTimeout(400);ok('이어서',(await st()).t>t0);
ok('관전도 전투로 넘어감',await q.evaluate(()=>__sd.S().ph==='def'));
if(process.env.SHOT){await q.screenshot({path:'/tmp/w/shots/'+dv+'-watch.jpg',type:'jpeg'});}
// 나갔다가 이어 하기
const before=await st();await p.click('#bQuit');await p.click('#ask [data-y="1"]');await p.waitForTimeout(400);ok('첫 화면에 이어서 하기',/이어서/.test(await p.textContent('#bSolo')));
await p.waitForTimeout(300);await p.reload();await ready(p);await p.evaluate(()=>{SV.pauseDraw=true;setInterval(()=>SV.draw(.05),50);});await p.click('#bSolo');await p.click('#mSolo');await p.waitForTimeout(500);S=await st();ok('새로고침 뒤 전투 중이던 판 이어짐',S.ph==='def'&&S.t>=before.t-.01&&S.T[0].v==='b');
// 공격까지
await p.evaluate(()=>{const S=__sd.S();let i=0;while(S.ph==='def'&&i++<4e4){S.M.forEach(m=>m.hp=Math.min(m.hp,1));S.gate=420;SD.step(S);}SD.take();});await p.waitForTimeout(3600);S=await st();ok('방어 성공 뒤 다음 웨이브 준비',S.ph==='place'&&S.w===2&&await p.locator('#tray').isVisible()&&S.T.length>0);
// 대기 시간: 줄어들고, 멈출 수 있고, 창이 떠 있으면 안 줄고, 다 되면 저절로 시작
{for(let k=0;k<12;k++){const g=p.locator('#tint .go');if(await g.isVisible())await g.click();await p.waitForTimeout(200);}const wt=async()=>(await st()).wt;const a0=await wt();await p.waitForTimeout(900);const a1=await wt();ok('대기 시간이 줄어듦',a0>30&&a1<a0);await p.click('#bPause');const a2=await wt();await p.waitForTimeout(500);ok('대기 시간 멈추기',await wt()===a2);await p.click('#bPause');await p.click('#tray [data-a=forge]');const a3=await wt();await p.waitForTimeout(500);ok('강화 창이 떠 있으면 안 줄어듦',await wt()===a3);await p.click('#forge [data-a=close]');
ok('전투력이 보임',/\d/.test(await p.textContent('#hPw'))&&await p.evaluate(()=>SD.power(__sd.S())>0));
ok('바로 시작하면 돈을 더 받음',await p.evaluate(()=>{const S=SD.unpack(SD.pack(__sd.S())),m=S.money,e=SD.early(S);return e>0&&SD.act(S,{t:'go'})&&S.money===m+e;}));
await p.evaluate(()=>{__sd.S().wt=.4;});await p.waitForTimeout(1500);S=await st();ok('시간이 다 되면 저절로 시작',S.ph==='def'&&S.w===2);}
await p.evaluate(()=>{const S=__sd.S();S.w=5;S.Q=[];S.M=[];SD.step(S);SD.take();});await p.waitForTimeout(3600);S=await st();ok('5웨이브를 막으면 공격 준비',S.ph==='plan'&&await p.locator('#plan').isVisible());
await p.click('#plan [data-a=back]');await p.waitForTimeout(500);S=await st();ok('돌아가 더 준비',S.ph==='place'&&S.po===1&&S.w===5&&S.wt==null&&S.T.length>0);for(let k=0;k<4;k++){const g=p.locator('#tint .go');if(await g.isVisible())await g.click();await p.waitForTimeout(200);}await p.click('#tray .go');await p.waitForTimeout(700);S=await st();ok('다시 공격 준비로',S.ph==='plan'&&S.off.U.length>0);
const nodeAt=i=>p.evaluate(i=>{const o=__sd.S().off,n=o.N[i],r=SV.proj(n.x,0,n.z);return {x:r.x,y:r.y}},i),pins=async()=>(await st()).off.pin[0];
const joined=async()=>p.evaluate(()=>{const o=__sd.S().off,q=o.path[0];return q[0]===0&&q[q.length-1]===o.N.length-1;});
ok('찍지 않아도 성채까지 길이 있음',await joined()&&!(await p.locator('#plan .go').isDisabled()));
if(!touch){const m=await p.evaluate(()=>{const o=__sd.S().off,P=document.querySelector('#plan').getBoundingClientRect();return o.N.filter(n=>{const r=SV.proj(n.x,0,n.z);return r.x<8||r.x>innerWidth-8||r.y<70||r.y>innerHeight-4&&n.z<16||(r.x>P.left&&r.x<P.right&&r.y>P.top&&r.y<P.bottom);}).length;});ok('갈림길이 판에 가리지 않음',m===0);}
for(const i of [7,12,9]){const n=await nodeAt(i);await tap(n.x,n.y);await p.waitForTimeout(260);}ok('갈림길을 차례로 찍기',JSON.stringify(await pins())==='[7,12,9]'&&await joined());
await p.click('#plan [data-p="2"]');await p.click('#plan [data-m="-1"]');ok('순서 앞으로',JSON.stringify(await pins())==='[7,9,12]'&&await joined());
{const n=await nodeAt(9);await tap(n.x,n.y);await p.waitForTimeout(260);}ok('다시 누르면 빠짐',JSON.stringify(await pins())==='[7,12]'&&await joined());
const obj=await p.evaluate(()=>{const o=__sd.S().off,b=o.B.find(b=>SD.BK[b.k].obj);if(!b)return null;const r=SV.proj(b.x,.8,b.z);return {x:r.x,y:r.y,id:b.id};});if(obj){await tap(obj.x,obj.y);await p.waitForTimeout(260);ok('목표물 찍기',(await pins()).length===3&&await joined());}
{const dg=await p.evaluate(()=>{const S=__sd.S();return SD.odds(SD.power(S,S.off.U),SD.foePower(S.seed,S.w))<=0;});await p.click('#plan .go');await p.waitForTimeout(300);ok('위험하면 한 번 더 물어봄',dg===await p.locator('#ask').isVisible());if(dg)await p.click('#ask [data-y="1"]');}await p.waitForTimeout(1900);S=await st();ok('공격 시작',S.ph==='off');
ok('첫 공격에는 기술 둘이 열림',await p.evaluate(()=>[0,1,2,3].filter(i=>SD.skNo(__sd.S(),i)!=='lock').length===2));
const mp0=(await st()).off.mp;await p.click('.sk[data-s="0"]');await tap(touch?195:640,touch?500:420);await p.waitForTimeout(250);S=await st();ok('기술 쓰기: 온기와 횟수가 줄어듦',S.off.us[0]===1&&S.off.mp<mp0-20);
{const h0=await p.evaluate(()=>{const S=__sd.S();S.off.U.forEach(u=>u.hp=u.mh=9999);return [S.h.x,S.h.z];});await p.waitForTimeout(2500);S=await st();ok('공격: 주인공이 부대를 따라감',S.off.U.some(u=>Math.hypot(S.h.x-u.x,S.h.z-u.z)<9)&&Math.hypot(S.h.x-4,S.h.z-20)>.5&&await p.locator('.hhp').isVisible());
await tap(touch?195:640,touch?420:360);await p.waitForTimeout(300);S=await st();ok('공격: 바닥을 눌러 주인공을 보냄',S.h.od>0);
await p.evaluate(()=>{const S=__sd.S();S.Z=S.Z.filter(z=>z.k!=='guard');S.P.push({ty:'u',id:'hero',d:9999,t:.01});});await p.waitForSelector('.hhp.dn',{timeout:6000}).catch(()=>0);S=await st();{const v=await p.locator('.hhp.dn').isVisible();if(!(S.h.dn===1&&S.ph==='off'&&v))console.log('상태',S.h.dn,S.h.hp,S.ph,v,S.off&&S.off.left,JSON.stringify(S.P).slice(0,200));ok('공격: 주인공만 쓰러지고 싸움은 이어짐',S.h.dn===1&&S.ph==='off'&&v);}}
await p.evaluate(()=>{const S=__sd.S();S.off.left=.05;});await p.waitForTimeout(700);ok('시간이 끝나면 지지 않고 막판',await p.evaluate(()=>__sd.S().ph==='off'&&__sd.S().off.ot>0));await p.evaluate(()=>{__sd.S().off.U.forEach(u=>u.hp=0);});await p.waitForTimeout(3600);ok('지면 결과 화면',await p.locator('#end').isVisible());ok('지면 저장이 지워짐',await p.evaluate(()=>!localStorage.getItem('sd-run')));
await p.click('#end [data-a=again]');await p.waitForTimeout(700);S=await st();ok('다시 시작하면 1웨이브, 강화 초기화',S.w===1&&S.ph==='place'&&!S.sup.a);
ok('새 타워 웨이브: 첫 뽑기는 그 타워, 첫 출전 힘',await p.evaluate(()=>Object.keys(SD.SPOTW).every(w=>{const q=SD.SPOTW[w],S=SD.newRun(77,{an:'fox',wp:'ball'});S.w=+w;S.money=900;SD.act(S,{t:'draw'});return S.hd&&S.hd.k===q.k&&SD.stat(S,q.k).deb===1&&SD.waveOf(S.seed,+w).sum.some(x=>x.k===q.m);})));
await p.evaluate(()=>{const S=SD.newRun(5,{an:'fox',wp:'ball'});S.w=5;S.money=9000;SD.act(S,{t:'place',k:'peng',sp:SD.SPOT.filter(q=>!q.road)[0].i});__sd.run(S);});await p.waitForTimeout(1800);
for(let i=0;i<14;i++){if(await p.locator('#tint .go').isVisible().catch(()=>0))await p.click('#tint .go');await p.waitForTimeout(150);}
ok('보스 웨이브: 준비 화면에 이름과 막는 법 셋',await p.evaluate(()=>{const b=document.querySelector('.bsC');return !!b&&/돌뿔 대장/.test(b.textContent)&&b.querySelectorAll('li').length===3;}));
await p.evaluate(()=>{const S=__sd.S();SD.act(S,{t:'go'});S.Q=S.Q.filter(q=>SD.MK[q.k].boss);S.t=S.Q[0].t-.1;});
ok('보스가 나오면 체력 줄',await p.waitForSelector('#hBs:not([hidden])',{timeout:15000}).then(()=>1,()=>0));
ok('예고 때 막는 법 글',await p.waitForFunction(()=>/돌진/.test(document.getElementById('hBt').textContent),null,{timeout:25000}).then(()=>1,()=>0));
await p.evaluate(()=>{const S=__sd.S();S.hw=100;S.hgp=0;__sd.paint();});await p.waitForTimeout(300);{const g=await p.evaluate(()=>{const S=__sd.S(),m=S.M[0],r=SV.proj(m.x,.3,m.z+2);return {x:r.x,y:Math.max(r.y,150)};});await p.click('#fSk .sk');ok('방어 기술: 단추를 누르면 겨눔',await p.evaluate(()=>__sd.ui.sk===0));await tap(g.x,g.y);await p.waitForTimeout(250);ok('방어 기술: 누른 곳에 던지고 온기를 씀',await p.evaluate(()=>__sd.S().hw<75&&__sd.ui.sk<0));}
await p.evaluate(()=>{const S=__sd.S(),t=S.T[0];t.zz=t.zm=1.5;t.zk='ice';});await p.waitForTimeout(400);ok('멈춘 타워는 못 옮김',await p.evaluate(()=>SD.shiftNo(__sd.S(),__sd.S().T[0])==='zz'));
ok('콘솔 오류 없음',!err.filter(x=>!/WebGL|ws|supabase/i.test(x)).length);
console.log(bad?'문제 '+bad+'개':'모두 통과');await b.close();s.close();process.exit(bad?1:0);})().catch(e=>{console.error(e.message.slice(0,900));process.exit(1);});
