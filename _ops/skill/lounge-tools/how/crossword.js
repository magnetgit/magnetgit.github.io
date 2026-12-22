// 십자말풀이 설명서 그림: 실제 게임을 띄워 장면마다 멈추고 찍음
module.exports=async(p,K,shot)=>{
 const m=K.m,W=K.W,H=K.Hh;
 const rc=s=>p.evaluate(s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height];},s);
 const word=()=>p.evaluate(()=>{const e=[...document.querySelectorAll('#bd .on')].map(x=>x.getBoundingClientRect());const x=Math.min(...e.map(r=>r.left)),y=Math.min(...e.map(r=>r.top));return [x,y,Math.max(...e.map(r=>r.right))-x,Math.max(...e.map(r=>r.bottom))-y];});
 const hole=(r,g=3)=>({r:[(r[0]-g)/W,(r[1]-g)/H,(r[2]+g*2)/W,(r[3]+g*2)/H],round:8});
 const ic=(x,y,t)=>m?{touch:[[x,y]]}:{cursor:[[x,y,t]]};
 const solve=async n=>{for(let i=0;i<n;i++){await p.fill('#ans',await p.evaluate(()=>__g3.word()));await p.waitForTimeout(40);}await p.waitForTimeout(1700);};
 const center=()=>p.evaluate(()=>{const g=__g3.state().g,A=document.querySelector('#area').getBoundingClientRect();let b=0,bv=1e9;g.own.forEach((o,k)=>{if(o!==-1||g.W[k][3]!==0)return;__g3.pick(k,null,1);const e=[...document.querySelectorAll('#bd .on')].map(x=>x.getBoundingClientRect()),d=Math.abs((e[0].left+e[e.length-1].right)/2-A.x-A.width/2)+Math.abs(e[0].top-A.y-A.height*.42);if(e.length>=3&&d<bv){bv=d;b=k;}});__g3.pick(b,null,1);});
 await p.click('#bSolo');await p.click('#sSz [data-v="m"]');await p.click('#mSolo');await p.waitForTimeout(900);
 await solve(4);await center();await p.waitForTimeout(400);
 let w=await word(),c=await rc('#clue');
 await shot(1,Object.assign({dim:.5,holes:[hole(w),hole([c[0],c[1],c[2],c[3]],2)],labels:[[m?195:Math.max(520,w[0]+w[2]/2),w[1]+w[3]+(m?52:44),m?'칸을 누르면 낱말이 골라지고\n아래에 뜻풀이가 나와요':'칸을 클릭하면 낱말이 골라지고 아래에 뜻풀이가 나와요\n만나는 칸은 한 번 더 클릭하면 방향이 바뀌어요','c']]},ic(w[0]+w[3]/2,w[1]+w[3]/2,'클릭')));
 const t=await p.evaluate(()=>__g3.word());await p.fill('#ans',t.slice(0,-1));await p.waitForTimeout(200);w=await word();const a=await rc('#ansRow');
 await shot(2,Object.assign({dim:.5,holes:[hole(w),hole(a,4)],labels:[[m?195:a[0]+a[2]/2,a[1]-(m?92:120),m?'뜻풀이를 보고 답을 써요\n열린 글자는 빼고 써도 돼요':'그냥 글자를 치면 돼요. 맞는 순간 바로 채워져요\n엔터 = 확인, 탭 = 다음 낱말','c']]},ic(a[0]+a[2]*.4,a[1]+a[3]/2,'입력')));
 await p.fill('#ans','');
 const z=await rc('#zoom'),l=await rc(m?'#bList':'#list');
 await shot(3,Object.assign({dim:.5,holes:[hole(z,4),hole(l,m?4:-2)],labels:m?[[195,l[1]+l[3]+90,'목록: 뜻풀이를 한꺼번에','c'],[z[0]-14,z[1]+z[3]/2-60,'크게 · 작게\n(두 손가락도 돼요)','r']]:[[l[0]+l[2]+24,l[1]+130,'뜻풀이를 눌러 바로 가요','l'],[z[0]-20,z[1]-20,'마우스 바퀴나 + · − 로 크기를 바꿔요\n끌면 판이 움직여요','r']]},ic(z[0]+z[2]/2,z[1]+z[3]*.25,'클릭')));
 await p.evaluate(()=>document.querySelector('#bQuit').click());await p.waitForTimeout(300);
 await p.click('#bSolo');await p.click('#sMd [data-v="bot"]');await p.click('#sBsz [data-v="b"]');await p.click('#sN [data-v="3"]');await p.click('#mSolo');await p.waitForTimeout(700);
 for(let i=0;i<9;i++){await p.evaluate(i=>{const G=__g3.state(),R=__g3.room();if(i%3){G.g.P[1+i%3].nx=0;R._tick();}},i);if(i%3===0)await p.fill('#ans',await p.evaluate(()=>__g3.word()));await p.waitForTimeout(60);}
 await p.waitForTimeout(1800);const h=await rc('#hChips'),r=await rc('#area');
 await shot(4,{dim:.38,holes:[hole(h,2),hole(m?[r[0]+4,r[1]+4,r[2]-8,r[3]*.62]:[r[0]+120,r[1]+8,r[2]-240,r[3]*.72],0)],labels:[[m?195:r[0]+r[2]/2,r[1]+r[3]*(m?.76:.84),m?'먼저 맞힌 사람의 색으로 칠해지고\n10점을 얻어요':'먼저 맞힌 사람의 색으로 칠해지고 10점을 얻어요\n다 풀리면 점수가 가장 많은 사람이 1등','c']]});
};
