/* 눈고개 수비대(가칭) · 규칙 엔진. 그림·소리·서버를 전혀 모릅니다(node 에서도 그대로 돌아감).
   - 상태 S 는 통째로 JSON 이라 언제든 저장하고 이어 할 수 있음(전투 중에도).
   - 무작위는 S.r(난수 상태)만 씀 → 같은 상태에서 같은 입력이면 늘 같은 결과(관전 화면은 받은 S 를 제 기기에서 이어 돌림).
   - act(S,a): 사람의 입력, step(S): 1/30초 진행. 일어난 일은 SD.ev 에 쌓이고 화면이 꺼내 감.
   사용자가 정한 것: 문이 부서져야 기지 체력이 줄어듦, 길이 아닌 땅은 모두 네모 칸이고 어느 동물이든 놓을 수 있음(길목은 막는 동물·벽·덫만), 마릿수에 한도,
   강화는 모두에게 함께, 상위 타워는 합쳐서, 놓은 타워는 다음 웨이브에도 남음, 5웨이브마다 공격, 공격에 지면 처음부터, 방어 때 주인공은 공격받지 않음. */
(function(root){
"use strict";
var U_=typeof module!=="undefined"&&module.exports?require("./units.js"):root.SDU,UN=U_.UN,CL=U_.CL,STY=U_.STY,SKL=U_.SKL;
var DT=1/30,C=2;                                   /* 한 걸음, 한 칸(m) */

/* ───── 타워 표 (설계표 문서의 초안 수치). r·min·ao 는 칸, iv 는 초 ─────
   ty: bolt 한 발 / shell 포탄(땅 자리) / beam 계속 / pulse 둘레 울림 / melee 근접 / aura 늘 켜짐 / chain 튐 / cone 부채꼴 / pool 웅덩이 / hook 끌어내림 */
var TK={
 peng:{n:"펭귄 석궁수",cost:100,ty:"bolt",r:5,iv:1,d:10,air:1,gnd:1,hp:110,job:"멀리 있는 하나를 정확히",bad:"눈토끼 떼와 골렘에 약해요",
  a:{n:"고드름 저격수",r:8,iv:2.2,d:30,pierce:1,heal1st:1,job:"사거리 {r}걸음, 한 줄로 선 몹을 꿰뚫어요. 치유하는 몹을 먼저 노려요",lose:"공격 간격이 2.2초로 느려져요"},
  b:{n:"쌍발 연노수",r:4,two:1,airx:1.5,job:"두 몹을 함께 쏘고, 나는 몹에게 피해 1.5배",lose:"사거리가 {r}걸음으로 줄어요"}},
 squ:{n:"다람쥐 연발수",cost:100,ty:"bolt",r:3,iv:.25,d:3,air:1,gnd:1,hp:100,job:"가까운 하나를 아주 빠르게",bad:"골렘의 갑옷에 튕겨요",
  a:{n:"도토리 회전포",ramp:1,job:"쏠수록 빨라져 0.1초 간격까지 올라가요",lose:"돌기 시작하는 1초 동안 약해요"},
  b:{n:"밤송이 사수",iv:.6,d:9,ao:1,job:"맞은 곳에서 가시가 퍼져 둘레 1걸음에 피해",lose:"공격 간격이 0.6초로 느려져요"}},
 beav:{n:"비버 포수",cost:150,ty:"shell",r:6,min:2,iv:2.5,d:14,ao:1.5,gnd:1,hp:120,bx:2,job:"뭉친 무리를 한 번에",bad:"나는 몹과 바로 앞 2걸음은 못 쏴요",
  a:{n:"눈사태 박격포",r:9,min:4,iv:4,d:30,ao:2.5,job:"사거리 {r}걸음, 반경 2.5걸음의 큰 폭발",lose:"가까운 4걸음은 못 쏘고 간격이 4초로 늘어요"},
  b:{n:"폭죽 대포",ao:1,air:1,d:16,job:"공중에서 터져 나는 몹과 지상을 함께 맞혀요",lose:"폭발 반경이 1걸음으로 줄어요"}},
 deer:{n:"순록 연금술사",cost:175,ty:"beam",r:2.5,iv:.2,d:6,d2:18,gnd:1,hp:140,melt:1.6,job:"한 몹에 계속 부어 얼음 갑옷을 녹여요",bad:"떼와 나는 몹에 약해요",
  a:{n:"용암 코코아",ty:"pool",iv:3,d:9,ao:1.1,dur:5,job:"길에 5초 남는 웅덩이. 밟는 몹의 갑옷이 녹아요",lose:"한 몹에게 주는 피해는 줄어요"},
  b:{n:"증기 압력솥",ty:"cone",iv:1.2,d:10,air:1,melt:.4,push:.6,job:"부채꼴 증기로 나는 몹도 맞히고 작은 몹을 밀어내요",lose:"갑옷을 녹이는 힘이 약해져요"}},
 racc:{n:"너구리 전령",cost:125,ty:"pulse",r:3,iv:3,d:2,sl:.3,sd:3,air:1,gnd:1,hp:120,job:"둘레 몹을 3초 동안 {sl}% 느리게",bad:"혼자서는 아무도 못 잡아요",
  a:{n:"저음 우퍼",sl:.5,air:0,sixth:1,job:"{sl}% 느리게, 여섯 번째 울림마다 1초 멈춤",lose:"나는 몹에는 안 통해요"},
  b:{n:"메아리 스피커",ty:"chain",iv:1.5,d:14,sl:.15,sd:2,job:"소리가 네 마리까지 튀며 피해, 튈 때마다 25%씩 약해져요",lose:"느리게 하는 힘이 {sl}%로 줄어요"}},
 wal:{n:"바다코끼리 수문장",cost:150,ty:"melee",road:2,r:1.2,iv:1.2,d:8,gnd:1,hp:320,cap:3,job:"길 위에 서면 길을 막고 세 마리까지 붙잡아요. 길가에 서면 옆을 지나는 몹을 때려요",bad:"나는 몹과 설인 대장은 못 막아요",
  a:{n:"얼음 방패 수문장",d:4,hp:640,cap:5,big:1,taunt:1,job:"다섯 마리까지 막고 설인 대장도 3초 붙잡아요. 막힌 몹은 피해 20%를 더 받아요",lose:"때리는 힘이 약해져요"},
  b:{n:"슬랩샷 선수",ty:"bolt",r:4,iv:2,d:22,cap:1,push:1,wx:2,job:"{r}걸음 밖을 맞히고 몹을 뒤로 밀어내요",lose:"한 마리만 막아요"}},
 ott:{n:"수달 작살꾼",cost:125,ty:"hook",r:4.5,iv:1.8,d:16,air:1,gt:4,hp:110,job:"나는 몹을 4초 동안 땅으로 끌어내려요. 내려온 몹은 피해 25%를 더 받아요",bad:"지상 몹은 못 건드려요",
  a:{n:"그물 던지기",iv:3,d:2,ao:1.5,gt:5,sl:.3,sd:5,job:"반경 1.5걸음 안의 나는 몹을 모두 5초 동안 끌어내려요",lose:"피해가 거의 없어요"},
  b:{n:"작살 릴",iv:3,d:48,gt:999,reel:2,job:"맞은 몹은 다시 날지 못해요. 큰 지상 몹은 2걸음 뒤로 끌어당겨요",lose:"간격이 3초로 느려지고 한 마리만 노려요"}},
 alp:{n:"알파카 기수",cost:150,ty:"aura",r:3,iv:1,d:0,as:.15,nh:.5,hp:120,job:"둘레 타워의 공격 속도 {as}% 증가, 범위 안 몹은 치유를 절반만 받아요",bad:"혼자서는 아무도 못 잡아요",
  a:{n:"털실 응원단",r:4,shout:8,nh:0,job:"8초마다 함성: 범위 안 타워의 공격 속도가 3초 동안 2배",lose:"치유 방해가 사라져요"},
  b:{n:"담요 보급대",r:3.5,as:0,nh:1,rep:4,job:"성문을 천천히 고치고, 범위 안 몹은 치유를 못 받아요",lose:"공격 속도 증가가 사라져요"}}
};
/* ───── 장치 표(초안, 쉽게 바꾸게 숫자는 여기만). 방어 때만 쓰고 웨이브가 끝나면 치워짐. grow·dgrow: 웨이브마다 체력·피해가 느는 비율, edge: 길가에 섬,
   use: 쓸 수 있는 횟수(다 쓰면 사라짐. 몹이 부수지 않는 장치), u: 돈을 더 내고 그 장치 하나만 강화한 모습(uc 값, 한 단계). 가시 벽은 통나무 벽의 강화 모습(사용자 2026-12-26) ───── */
var DV={
 log:{n:"통나무 벽",cost:60,ty:"none",road:1,dev:1,r:.6,iv:0,d:0,hp:260,grow:.13,cap:99,big:1,job:"길을 막아 몹을 세워요. 몹이 부수면 사라져요",bad:"나는 몹은 넘어가고, 뿔 산양은 2.5배로 빨리 부숴요",
  uc:60,u:{n:"가시 벽",hp:420,prk:1,d:7,dgrow:.1,job:"더 튼튼해지고, 벽을 때리는 몹이 가시에 찔려 다쳐요"}},
 flame:{n:"화염 방사기",cost:140,ty:"cone",road:1,dev:1,four:1,r:2.4,iv:.4,d:3,gnd:1,hp:100,melt:0,wide:.79,dgrow:.09,burn:2.5,bp:.8,job:"길 한가운데에서 네 방향으로 불을 뿜어요. 몹은 양옆으로 비켜 지나가며, 붙은 불은 벗어나도 2.5초 동안 피해를 줘요. 벽 바로 앞이나 교차로에서 가장 세요",bad:"길을 막지 못하고 아주 가까이만 닿아요. 얼음 갑옷과 나는 몹에 약해요",
  uc:110,u:{n:"푸른 불 방사기",d:5.2,hotb:1,job:"푸른 불이 얼음 갑옷을 뚫고 제 피해를 모두 줘요"}},
 aa:{n:"공중 요격 터렛",cost:90,ty:"bolt",road:1,dev:1,edge:1,r:6,iv:.6,d:13,air:1,gnd:0,hp:100,dgrow:.1,job:"나는 몹만 멀리서 빠르게 쏘아 떨어뜨려요",bad:"땅 위의 몹은 전혀 못 쏴요",
  uc:60,u:{n:"여덟 발 터렛",multi:4,job:"나는 몹 네 마리를 한꺼번에 쏴요"}},
 ice:{n:"빙판",cost:50,ty:"none",road:1,dev:1,r:.8,iv:0,d:0,gnd:1,hp:100,pad:1,use:34,sl:.45,sd:2.2,job:"밟은 몹이 미끄러져 2.2초 동안 45% 느려져요. 서른네 마리가 지나면 깨져요",bad:"나는 몹은 밟지 않아요. 피해는 주지 않아요",
  uc:60,u:{n:"얼음 가시",d:26,dgrow:.1,sl:.5,job:"미끄러지면서 얼음 가시에 찔려 다쳐요"}},
 net:{n:"그물 덫",cost:60,ty:"none",road:1,dev:1,r:.8,iv:4,d:0,gnd:1,hp:100,trap:5,use:9,hold:3.5,job:"밟으면 그물이 솟아 작은 몹을 다섯 마리까지 3.5초 동안 묶어요. 아홉 번 쓸 수 있어요",bad:"골렘과 설인 대장 같은 큰 몹과 나는 몹은 못 묶어요. 다시 펴는 데 4초 걸려요",
  uc:50,u:{n:"서리 그물",hold:5,mk:.6,job:"5초 동안 묶고, 묶인 몹은 피해를 60% 더 받아요"}},
 roll:{n:"눈덩이 굴림대",cost:120,ty:"none",road:1,dev:1,r:7,iv:7,d:42,gnd:1,hp:100,ball:.75,use:8,dgrow:.1,job:"몹이 오는 쪽으로 눈덩이를 굴려 길 위의 몹을 모두 치어요. 여덟 번 굴려요",bad:"나는 몹은 못 맞히고, 한 번 굴리면 7초를 기다려요",
  uc:90,u:{n:"터지는 눈덩이",d:60,ball:1,bst:1.5,job:"더 큰 눈덩이가 굴러가고, 끝에서 터져 둘레의 몹을 날려요"}}
};
/* 함정 조합(사용자 2026-12-26, 함정-조합표). 같은 함정 둘 = 고급(위의 u). 특수·고대는 정해진 재료를 모아 만들고, 준비 때만 합침.
   g 등급, wl 벽(몹이 때림), on 언제나 켜짐. 부서져도 그 웨이브만 쉬고 다음 준비 때 돌아옴. 숫자는 초안 */
var DV2={
 swing:{n:"흔들 통나무 추",g:2,ty:"none",iv:3,d:58,dgrow:.05,gnd:1,ps:1.3,job:"매달린 통나무가 그네처럼 흔들려 길 위의 몹을 한꺼번에 떠밀어요",bad:"나는 몹은 못 맞히고, 큰 몹은 밀리지 않아요"},
 steam:{n:"온천 김 바닥",g:2,ty:"none",iv:0,d:9,dgrow:.05,gnd:1,on:1,job:"따뜻한 김이 얼음 갑옷을 녹이고, 지나간 몹은 4초 동안 피해를 25% 더 받아요",bad:"스스로 주는 피해는 작고, 나는 몹에는 닿지 않아요"},
 skynet:{n:"하늘 그물 포",g:2,ty:"none",iv:5,d:26,dgrow:.05,air:1,gnd:0,r:6,up:3,job:"둥근 그물을 쏘아 나는 몹 셋을 싸서 5초 동안 땅으로 끌어내려요",bad:"땅 위의 몹은 못 쏴요"},
 fixwall:{n:"비버 땜장이 벽",g:2,ty:"none",iv:0,d:0,hp:560,grow:.13,cap:99,big:1,wl:1,job:"3초 동안 맞지 않으면 벽을 스스로 고치고, 옆 두 칸의 함정도 다시 채워요",bad:"계속 맞으면 고치지 못해요"},
 firegate:{n:"화로 여닫이문",g:3,ty:"none",iv:9,d:17,dgrow:.06,gnd:1,hp:820,grow:.13,cap:99,big:1,wl:1,job:"문을 6초 닫아 몹을 모으고, 3초 열면서 두 기둥의 불길로 태워요",bad:"문이 열린 3초 동안은 몹이 지나가요"},
 turn:{n:"수달 얼음 회전판",g:3,ty:"none",iv:7,d:40,dgrow:.05,gnd:1,ride:6,job:"수달이 판을 돌려, 올라선 몹 여섯까지 온 길로 되돌려 보내요",bad:"큰 몹은 느려지기만 해요. 나는 몹은 밟지 않아요"},
 flak:{n:"다람쥐 눈구름 대공포",g:3,ty:"none",iv:6,d:30,dgrow:.06,air:1,gnd:0,r:7,ao:1.7,dur:5,job:"하늘에 눈구름을 5초 남겨요. 지나는 나는 몹이 다치고 느려지고, 밑의 몹도 조금 느려져요",bad:"땅 위의 몹은 다치지 않아요"},
 /* 전설·신화: 곧은 길 두 칸(two)을 차지하고 길은 막지 않음. 한 판에 종류마다 하나 */
 sluice:{n:"바다코끼리 빙하 수문",g:4,span:1,ty:"none",iv:16,d:120,dgrow:.06,gnd:1,len:6,job:"문을 들면 녹은 물결이 길을 따라 여섯 칸을 내려가며, 만나는 몹을 모두 끝까지 떠밀어요",bad:"물을 모으는 동안은 비어 있어요. 보스는 한 칸만 밀려요"},
 maker:{n:"알파카 눈사람 공방",g:4,span:1,ty:"none",iv:8,d:70,dgrow:.06,gnd:1,hp:240,grow:.13,men:3,job:"눈사람을 하나씩 내보내요. 눈사람은 몹을 끌어안고 버티다가, 무너지며 눈더미로 길을 느리게 해요",bad:"나는 몹은 못 잡고, 길 위에 셋까지만 나가요"},
 heart:{n:"태엽 심장 대관문",g:5,span:1,ty:"none",iv:14,d:90,dgrow:.06,gnd:1,ao:2,job:"14초마다 온 맵의 함정이 한 번 더 움직여요. 이때는 사용 횟수가 줄지 않아요",bad:"다른 함정이 적으면 약해요. 스스로 길을 막지는 않아요"}};
/* [개수, 등급, 무엇]. "#" 이 붙으면 함정(등급 1 은 고급, #* 아무 함정, #~ 서로 다른 함정), 없으면 일반 동물 */
var TRX=[["swing",[[1,0,"#log"],[1,0,"#roll"]]],["steam",[[1,0,"#flame"],[1,0,"#ice"]]],["skynet",[[1,0,"#aa"],[1,0,"#net"]]],["fixwall",[[1,0,"#log"],[1,0,"beav"]]],
 ["firegate",[[1,1,"#log"],[2,0,"#flame"]]],["turn",[[1,1,"#ice"],[1,0,"#net"],[2,0,"ott"]]],["flak",[[1,2,"#skynet"],[1,1,"#aa"],[2,0,"squ"]]],
 ["sluice",[[1,3,"#turn"],[1,1,"#log"],[3,0,"wal"]]],["maker",[[1,2,"#fixwall"],[2,1,"#roll"],[3,0,"alp"]]],["heart",[[1,4,"#*"],[1,3,"#firegate"],[3,1,"#~"]]]].map(function(q){return {r:q[0],m:q[1],dev:1};});
var TFEE=[0,0,80,300,1800];
function tfee(k,w){return TFEE[TK[k].g]||w*300;}
/* 한 판에서 타워가 열리는 웨이브(사용자 2026-12-26). 기술은 1·3·5·7웨이브라 되도록 그 사이에.
   나는 몹(3)은 펭귄·다람쥐가, 떼(2)는 비버, 갑옷(4)은 순록, 들이받기(5)는 바다코끼리, 치유(6)는 알파카가 먼저 열려 있음 */
var OPEN={peng:1,squ:1,wal:1,beav:2,deer:4,alp:6,racc:8,ott:9,aa:2,ice:3,net:5,roll:7};
function isOpen(S,k){return S.w>=(OPEN[k]||1);}
/* 비버 열기구: 공격 준비에서 돈을 내고 그 공격에만 부름. 벽과 길을 넘어 찍은 곳 사이를 곧게 날고 땅 위의 것만 맞힘. 상대는 대공(air) 탑과 나는 수비병만 맞힐 수 있음. 비버의 강화가 그대로 이어짐 */
TK.loon={n:"비버 열기구",cost:200,ty:"bomb",r:.5,iv:3.2,d:40,ao:1.5,gnd:1,hp:320,bx:2,fly:1,veh:1,sp:1.7,job:"벽과 길을 넘어 곧게 날아가 모인 건물 위에 눈 폭탄을 떨어뜨려요. 비버의 강화가 그대로 이어져요",bad:"첨탑, 등대, 번개탑, 돌풍 종과 부엉이에게 맞아요. 나는 적은 못 맞혀요"};
var LOONW=15,LOONM=2;
function loons(S){return S.off?S.off.U.filter(function(u){return u.k==="loon";}).length:0;}
var DL=Object.keys(DV),TL=Object.keys(OPEN).filter(function(k){return !DV[k];});DL.forEach(function(k){TK[k]=DV[k];});
for(var d2 in DV2){TK[d2]=DV2[d2];TK[d2].dev=1;TK[d2].road=1;if(!TK[d2].hp)TK[d2].hp=100;if(!TK[d2].r)TK[d2].r=1;TK[d2].cost=0;}
/* 공용 강화(사용자 2026-12-26: 포탑마다 하지 않고 모두에게 함께). x 한 단계에 느는 비율, c 단계마다 값. 함정에도 들고(막는 것은 체력도), 사거리는 쏘는 함정에만 */
var SUP={a:{n:"공격력",ic:"rage",x:.05,c:[150,240,380,610,980,1570],job:"모든 타워의 피해가 {p}% 늘어요. 고치는 양과 응원도 함께 늘어요"},
 s:{n:"공격 속도",ic:"up",x:.05,c:[150,240,380,610,980,1570],job:"모든 타워가 {p}% 더 자주 공격해요"},
 r:{n:"사거리",ic:"eye",x:.05,c:[600,1200,2400],job:"모든 타워가 {p}% 더 멀리 닿아요"}};
function supOf(S,k){return S&&S.sup&&S.sup[k]||0;}
/* 타워 조합(사용자 2026-12-26, 설계표 6판). 길은 둘:
   더하기: 타워마다 든 순정 수(qOf)를 더해 등급이 정해지고, 병과는 두 재료의 것 가운데 고름(sums).
   전용 조합식: 유닛마다 정해진 재료 2~7마리를 모음(plan). 표는 units.js.
   MGD·MGH: 고급(변종)의 피해·체력에 곱하는 수. SELL: 지난 웨이브에 산 것을 팔 때 돌려받는 비율. BUD·BUH: 힘을 보탤 때마다(고급 / 그 위 등급) */
var BUD=.55,BUH=.4,BUD2=.25,BUH2=.2,BUM=3;
function keyOf(t){return t.k+(t.v?"_"+t.v:"");}
function gOf(t){if(TK[t.k].dev)return TK[t.k].g||(t.u?1:0);return t.v?UN[t.v]?UN[t.v].g:1:0;}
function qOf(t){return t.v?UN[t.v]?UN[t.v].q:2:1;}
function clsOf(t){return t.v&&UN[t.v]?[UN[t.v].c]:U_.KC[t.k]||[];}
/* k 의 갈래 v 자료(이름·설명), 놓을 수 있는 길목(1 길목만, 2 둘 다, 0 땅만) */
function vt(k,v){return v?UN[v]||TK[k][v]:TK[k];}
function roadOf(k,v){return v&&UN[v]?UN[v].c==="grd"&&!UN[v].big?2:0:TK[k].road||0;}
function trOf(k,v){return v&&UN[v]?U_.TRU:TR[k];}
/* 전설부터는 종류마다 하나. not: 이번에 재료로 쓰일 것들 */
function taken(S,v,not){if(TK[v]&&TK[v].span)return S.T.some(function(t){return t.k===v;});return UN[v]&&UN[v].g>=4&&S.T.concat(S.bn||[]).some(function(t){return t.v===v&&(not||[]).indexOf(t.id)<0;});}
/* t 에 a 를 더하면 나올 수 있는 것: [{r 열쇠, fee, up 힘 보태기, b 처음부터 열린 특성 수}] */
function sums(S,t,a){
  var o=[],gt=gOf(t),ga=gOf(a),q=qOf(t)+qOf(a),same=keyOf(t)===keyOf(a),C_,g,qq,not=[t.id,a.id];if(TK[t.k].dev||TK[a.k].dev)return o;
  if(!gt&&!ga&&same)return ["a","b"].map(function(v){return {r:t.k+"_"+v,fee:U_.FEE.add[1]};});
  if(gt>=4||ga>=4){if(gt>=ga&&ga>=3&&(t.b||0)<BUM)o.push({r:keyOf(t),fee:0,up:1});return o;}
  g=q<4?2:q<5?3:4;qq=q<4?q:g===3?4:5;C_=clsOf(t).concat(clsOf(a));
  function has(l,c){return l.indexOf(c)>=0;}
  var A=clsOf(t),B=clsOf(a);if(has(A,"far")&&has(B,"far"))C_.push("air");if(has(A,"far")&&has(B,"sup")||has(A,"sup")&&has(B,"far"))C_.push("asup");
  if(g>=Math.max(gt,ga)&&qq>Math.max(qOf(t),qOf(a)))for(var v in UN){var u=UN[v];if(u.g===g&&u.q===qq&&has(C_,u.c)&&!taken(S,v,not))o.push({r:u.key,fee:U_.FEE.add[g],b:q>=6?1:0});}
  if(same&&(t.b||0)<BUM)o.push({r:keyOf(t),fee:0,up:1});
  return o;
}
/* 특수를 만드는 재료 [[개수, 등급, 무엇], …]: sums() 에 일반 여덟(과 그 고급)을 하나씩 넣어 보고 나온 것에서 뽑음. 규칙을 바꾸면 책도 저절로 따라감 */
var MIX=null;
function mixes(id){
  if(!MIX){MIX={};var Z={T:[]},K=Object.keys(U_.KC),P={};
    K.forEach(function(a){K.forEach(function(b){[0,1].forEach(function(h){if(a===b)return;sums(Z,{id:"1",k:a,v:h?"a":""},{id:"2",k:b}).forEach(function(q){var v=q.r.split("_")[1];if(!q.up&&UN[v])(P[v]=P[v]||[]).push([a,b,h]);});});});});
    for(var v in P){var L=P[v],hi=L[0][2],cl=null,k2;
      /* 병과 하나만 있으면 되나, 두 병과가 함께 있어야 하나 */
      function one(x){return K.every(function(a){return K.every(function(b){return a===b||(U_.KC[a].concat(U_.KC[b]).indexOf(x)>=0)===L.some(function(p){return p[0]===a&&p[1]===b;});});});}
      function two(x,y){return K.every(function(a){return K.every(function(b){var A=U_.KC[a],B=U_.KC[b];return a===b||(A.indexOf(x)>=0&&B.indexOf(y)>=0||A.indexOf(y)>=0&&B.indexOf(x)>=0)===L.some(function(p){return p[0]===a&&p[1]===b;});});});}
      var C1=["far","near","grd","pull","sup"];C1.forEach(function(x){if(!cl&&one(x))cl=[x,"*"];});C1.forEach(function(x,i){for(k2=i;k2<C1.length;k2++)if(!cl&&two(x,C1[k2]))cl=[x,C1[k2]];});
      MIX[v]=cl?[[1,hi,cl[0]],[1,0,cl[1]]]:[[1,hi,L[0][0]],[1,0,L[0][1]]];}}
  return MIX[id]||null;}
/* 전용 조합식: 재료가 맞나 */
function fits(t,m){var w=m[2];if(w.charAt(0)==="#")return !!TK[t.k].dev&&gOf(t)===m[1]&&(w==="#*"||w==="#~"||t.k===w.slice(1));return !TK[t.k].dev&& gOf(t)===m[1]&&(w==="*"||w==="~"||(UN[w]?t.v===w:CL[w]?clsOf(t).indexOf(w)>=0:t.k===w&&!UN[t.v]));}
/* 가진 것으로 채워 봄: use [{t, at "T"|"hd"|"bn", m 몇 번째 재료}], miss [재료마다 모자란 수], n 모자란 수를 모두 더한 것. 좁은 재료부터, 싼 것부터 */
function plan(S,id){
  var X=RXO[id],u=UN[id],use=[],miss=X.m.map(function(){return 0;}),L=[],n=0;
  if(S.hd&&!TK[S.hd.k].dev)L.push({t:S.hd,at:"hd"});
  S.T.forEach(function(t){if((X.dev||!TK[t.k].dev)&&!noMat(S,t))L.push({t:t,at:"T"});});
  (S.bn||[]).forEach(function(t){L.push({t:t,at:"bn"});});
  L.sort(function(a,b){return (a.t.b||0)-(b.t.b||0)||(a.t.paid||0)-(b.t.paid||0);});
  function wide(m){return m[2]==="#~"?1:m[2].charAt(0)==="#"?0:m[2]==="*"?2:m[2]==="~"?3:CL[m[2]]?1:0;}
  X.m.map(function(m,i){return i;}).sort(function(a,b){return wide(X.m[a])-wide(X.m[b])||a-b;}).forEach(function(i){var m=X.m[i],kk=[];
    for(var c=0;c<m[0];c++){var j=-1;for(var q=0;q<L.length;q++)if(L[q]&&fits(L[q].t,m)&&(m[2]!=="~"&&m[2]!=="#~"||kk.indexOf(L[q].t.k)<0)){j=q;break;}
      if(j<0){miss[i]++;n++;continue;}use.push({t:L[j].t,at:L[j].at,m:i});kk.push(L[j].t.k);L[j]=null;}});
  return planSum(S,id,use,miss,n);
}
/* 지금 재료로 쓸 수 없는 것: 방어 중에 쓰러졌거나 달려가는 타워, 다 쓴 함정 */
function noMat(S,t){return S.ph!=="def"?false:TK[t.k].dev?!!(t.gone||t.hp<=0):!!mergeNo(S,t);}
function planSum(S,id,use,miss,n){
  var X=RXO[id],fee=X.dev?tfee(id,S.w):U_.feeRx(id,S.w),tk=taken(S,id),nr=0;if(!n&&!tk&&X.dev&&TK[id].span)nr=room2(S,id,use.filter(function(q){return q.at==="T";}).map(function(q){return q.t;}),use[0].t)==null?1:0;return {r:id,nr:nr,use:use,miss:miss,n:n,all:X.m.reduce(function(a,m){return a+m[0];},0),fee:fee,taken:tk,ok:!n&&!tk&&!nr&&S.money>=fee};
}
/* 사람이 칸마다 고른 재료(A: [[몇 번째 재료, 타워 id | "@" 손에 든 것 | "bn0" 기다리는 전설], …])로 채움. 맞지 않으면 null */
function refOf(S,q){var L=q==="@"?S.hd&&{t:S.hd,at:"hd"}:/^bn\d/.test(q)?{t:(S.bn||[])[+q.slice(2)],at:"bn"}:{t:byId(S.T,q),at:"T"};return L&&L.t?L:null;}
function picked(S,id,A){
  var X=RXO[id],use=[],c=X?X.m.map(function(){return 0;}):[],bad=!X;
  if(!bad)A.forEach(function(a){var q=refOf(S,a[1]),m=X.m[a[0]];if(!q||!m||q.at==="T"&&noMat(S,q.t)||!fits(q.t,m)||use.some(function(u){return u.t===q.t||u.m===a[0]&&/~$/.test(m[2])&&u.t.k===q.t.k;})){bad=true;return;}c[a[0]]++;use.push({t:q.t,at:q.at,m:a[0]});});
  return bad||X.m.some(function(m,i){return c[i]!==m[0];})?null:planSum(S,id,use,c.map(function(){return 0;}),0);
}
/* 두 칸 함정이 설 곳: 재료가 빠진 뒤에 비는 자리까지 쳐서, 재료들이 서 있던 데서 가장 가까운 곧은 두 칸 */
function room2(S,k,on,t){var D={T:S.T.filter(function(q){return on.indexOf(q)<0;}),w:S.w},b=null,bd=1e9;SPOT.forEach(function(q){if(q.nx==null||!pair(D,q.i,""))return;var x=(q.x+SPOT[q.nx].x)/2,z=(q.z+SPOT[q.nx].z)/2,d=Math.hypot(x-t.x,z-t.z);if(d<bd){var p=pair(D,q.i,"");if(p[0]===q.i){bd=d;b=q.i;}}});return b;}
var RXO={};U_.RX.concat(TRX).forEach(function(q){RXO[q.r]=q;});
/* 고급의 조합(도감에 셈): 같은 순정 둘 → 두 갈래 */
var RCP=[];["peng","squ","wal","beav","deer","alp","racc","ott"].forEach(function(k){["a","b"].forEach(function(v){RCP.push(k+"_"+v);});});for(var ui_ in UN)RCP.push(UN[ui_].key);
/* 뽑기 두 가지: c 값, p [고급, 특수, 고대]가 나올 확률(나머지 일반). PITY 번 동안 특수 이상이 없으면 다음은 특수. 무엇이 나올지는 판 번호와 뽑은 횟수로 정해짐. 뽑은 것은 S.hd(손)에 */
var DR=[{c:90,p:[.095,.022,.003]},{c:160,p:[.34,.052,.008]}],DRAW=90,PITY=30,SWAPC=45;
/* 골드: 타워가 남으므로 웨이브마다 버는 돈을 예전보다 줄임. 예전 벌이(대략 560+180w)를 GA+GB*w 쯤으로 */
var GA=330,GB=16;function inc(w){return (GA+GB*w)/(560+180*w);}
/* 잡는 돈(사용자, 12-28: 몹을 잡을 때마다 돈이 들어오게): 초반과 중반에 KMUL 배. 막아 낸 보상은 그대로. 벌이가 는 만큼 방어 몹의 체력을 KHP 배로(봇으로 맞춤). [웨이브, 배수] 사이는 고르게 */
var KMUL=[[1,1.5],[5,2],[10,2.4],[20,2.1],[60,1]],KHP=[[2,1],[10,1.15],[25,1.22],[60,1.13],[100,1.05]];
function ramp(L,w){for(var i=1;i<L.length;i++)if(w<=L[i][0]){var a=L[i-1],b=L[i];return a[1]+(b[1]-a[1])*Math.max(0,w-a[0])/(b[0]-a[0]);}return L[L.length-1][1];}
function bounty(S,x){var n=gain(S,S.ph==="def"?x*ramp(KMUL,S.w):x);S.ek=(S.ek||0)+n;return n;}
function gain(S,x){if(S.ph==="def"&&S.gx>S.t)x*=2;var q=x*inc(S.w)*(chOf(S).g||1)+(S.mf||0),n=Math.floor(q);S.mf=q-n;S.money+=n;S.earn=(S.earn||0)+n;return n;}
/* 타워가 쌓이는 만큼 적도 더 단단하게: 방어 몹 체력, 상대 진영 체력·피해 */
var GR={d:.022,o:.02,o2:.001,m:.03};
var MGD={peng:1.5,squ:1.5,beav:1.5,deer:1.5,racc:1.5,wal:1.5,ott:1.5,alp:1},MGH=1.8,SELL=.7,FIX=.6;
/* ───── 특성 카드(사용자 2026-12-26). 똑같은 상위 타워끼리 힘을 보탤 때마다 그 타워에 하나, 모두 셋까지. v: 그 갈래에서만. f: 능력표에 더해지는 값 ─────
   하늘의 적을 막는 것 같은 꼭 필요한 능력은 넣지 않음 */
var TR={
 peng:{p1:{n:"얼음 화살촉",ic:"flake",f:{nx:3,nst:.8},job:"세 번째 화살마다 맞은 몹이 0.8초 얼어요"},
  p2:{n:"튕기는 화살",ic:"hop",f:{ric:1,rim:.6},job:"맞힌 화살이 옆의 몹 하나로 튀어 피해 60%를 줘요"},
  p3:{n:"사냥꾼의 표식",ic:"aim",f:{mk:.2,mkt:4},job:"맞은 몹은 4초 동안 모두에게 피해 20%를 더 받아요"},
  p4:{n:"마무리 화살",ic:"fin",f:{fin:.18},job:"체력이 18%도 안 남은 몹을 바로 쓰러뜨려요 (대장 제외)"},
  pa:{v:"a",n:"서릿길",ic:"flake",f:{trail:1},job:"화살이 지나간 줄에 3초 동안 서리가 남아 몹이 30% 느려져요"},
  pb:{v:"b",n:"세 갈래 화살",ic:"multi",f:{multi:3},job:"세 마리를 함께 쏴요"}},
 squ:{s1:{n:"송진 도토리",ic:"drop",f:{stk:.05},job:"맞을 때마다 5%씩, 40%까지 느려져요"},
  s2:{n:"튀는 도토리",ic:"hop",f:{nsp:6},job:"여섯 번째 도토리마다 옆의 몹 셋으로 튀어요"},
  s3:{n:"갑옷 쪼기",ic:"crack",f:{chip:.12},job:"맞힐 때마다 얼음 갑옷이 조금씩 깎여요"},
  s4:{n:"신난 다람쥐",ic:"rage",f:{frz:3},job:"몹을 잡으면 3초 동안 1.6배 빨리 쏴요"},
  sa:{v:"a",n:"달궈진 포신",ic:"rage",f:{hot_:1},job:"끝까지 돌면 도토리에 불이 붙어요"},
  sb:{v:"b",n:"가시밭",ic:"thorn",f:{thorn:5},job:"터진 자리에 2.5초 동안 가시가 남아 밟는 몹이 다쳐요"}},
 beav:{b1:{n:"빙판 포탄",ic:"flake",f:{icez:.35},job:"떨어진 자리에 3초 동안 빙판이 남아 몹이 35% 느려져요"},
  b2:{n:"흩어지는 포탄",ic:"multi",f:{clus:.35},job:"터진 뒤 작은 눈덩이 셋이 둘레로 튀어 또 터져요"},
  b3:{n:"눈에 파묻기",ic:"sleep",f:{bury:.9},job:"폭발 한가운데 있던 몹이 0.9초 멈춰요"},
  b4:{n:"밀어내는 폭발",ic:"push",f:{psm:1.3},job:"작은 몹이 1.3걸음 뒤로 밀려나요"},
  ba:{v:"a",n:"이어 치기",ic:"multi",f:{again:2},job:"두 번째 포격마다 같은 자리에 한 발 더 떨어져요"},
  bb:{v:"b",n:"불꽃 비",ic:"rage",f:{brn:3,brm:.22},job:"맞은 몹에 3초 동안 불이 붙어요"}},
 deer:{d1:{n:"달콤한 향",ic:"up",f:{nas:.2},job:"2.5걸음 안의 다른 타워가 20% 빨리 공격해요"},
  d2:{n:"금 간 갑옷",ic:"crack",f:{brk:.25},job:"얼음 갑옷이 다 녹은 몹은 피해 25%를 더 받아요"},
  d3:{n:"데인 자리",ic:"rage",f:{brn:3,brm:.45},job:"코코아에서 벗어나도 3초 동안 피해를 입어요"},
  d4:{n:"끈적한 코코아",ic:"drop",f:{dsl:.25},job:"맞는 동안 25% 느려져요"},
  da:{v:"a",n:"코코아 냇물",ic:"multi",f:{stream:1},job:"웅덩이가 길을 따라 하나 더 생겨요"},
  db:{v:"b",n:"압력 폭발",ic:"ring",f:{full:4},job:"네 번째 증기는 사방으로 터져요"}},
 racc:{r1:{n:"박자 맞추기",ic:"up",f:{beat:.7},job:"소리를 낼 때마다 둘레 타워의 다음 공격이 0.7초 빨라져요"},
  r2:{n:"겁주기",ic:"push",f:{scare:1.2},job:"세 번째 소리마다 작은 몹이 1.2걸음 뒤로 물러나요"},
  r3:{n:"드러내는 소리",ic:"aim",f:{mk:.15,mkt:3},job:"소리를 들은 몹은 3초 동안 피해 15%를 더 받아요"},
  r4:{n:"힘 빠지는 소리",ic:"guard",f:{weak:.35},job:"소리를 들은 몹은 문과 벽을 35% 약하게 때려요"},
  ra:{v:"a",n:"지진",ic:"ring",f:{quake:34},job:"몹이 멈추는 여섯 번째 울림에 큰 피해가 더해져요"},
  rb:{v:"b",n:"끝소리",ic:"ring",f:{endb:.8},job:"마지막 몹에서 소리가 터져 둘레 1.2걸음도 다쳐요"}},
 wal:{w1:{n:"가시 갑옷",ic:"thorn",f:{thn:.8},job:"때린 몹이 그 피해의 80%를 되돌려받아요"},
  w2:{n:"얼어붙은 길목",ic:"flake",f:{frost:.25},job:"둘레 1.8걸음의 길이 얼어 몹이 25% 느려져요"},
  w3:{n:"다시 일어서기",ic:"back",f:{rez:.8},job:"전투마다 한 번, 쓰러지는 순간 체력 80%로 일어나요"},
  w4:{n:"크게 휘두르기",ic:"ring",f:{sweep:4},job:"네 번째 공격은 둘레 모두를 때리고 밀어내요"},
  wa:{v:"a",n:"버티는 힘",ic:"guard",f:{hold:.01},job:"막고 있는 몹 하나마다 1초에 체력 1%를 되찾아요"},
  wb:{v:"b",n:"튀는 퍽",ic:"hop",f:{ric:2,rim:.65},job:"퍽이 옆의 몹 둘에게 차례로 튀어요"}},
 ott:{o1:{n:"젖은 날개",ic:"drop",f:{gsl:.4},job:"끌려 내려온 몹이 땅에서 40% 더 느려져요"},
  o2:{n:"줄 당기기",ic:"push",f:{yank:2},job:"끌어내리면서 2걸음 뒤로 당겨요"},
  o3:{n:"철퍼덕",ic:"ring",f:{slam:16},job:"떨어지면서 둘레 1.2걸음의 몹도 다쳐요"},
  o4:{n:"월척",ic:"coin",f:{coin:6},job:"끌어내린 몹을 잡으면 골드 6을 더 받아요"},
  oa:{v:"a",n:"엉킨 그물",ic:"sleep",f:{gst:1.5},job:"그물에 걸린 몹이 1.5초 못 움직여요"},
  ob:{v:"b",n:"두 줄 작살",ic:"multi",f:{multi:2},job:"두 마리를 함께 노려요"}},
 alp:{a1:{n:"따스한 깃발",ic:"rage",f:{thaw:.4},job:"범위 안 몹의 얼음 갑옷이 천천히 녹아요"},
  a2:{n:"길잡이 깃발",ic:"eye",f:{far:.5},job:"범위 안 타워가 0.5걸음 더 멀리 닿아요"},
  a3:{n:"기운 나는 노래",ic:"guard",f:{care:.02},job:"범위 안 바다코끼리와 통나무 벽이 1초에 체력 2%를 되찾아요"},
  a4:{n:"저기 있다!",ic:"aim",f:{spot:6,mk:.15,mkt:3},job:"6초마다 범위 안 몹에 표식을 남겨 3초 동안 피해 15%를 더 받게 해요"},
  aa:{v:"a",n:"앙코르",ic:"up",f:{encore:1},job:"함성을 지르면 범위 안 타워가 바로 한 번 더 공격해요"},
  ab:{v:"b",n:"보급 상자",ic:"coin",f:{crate:25},job:"웨이브를 막아 내면 알파카 한 마리마다 골드 25를 받아요"}}
};
/* 어느 타워에나 나오는 카드 */
var TRG={g1:{n:"홀로서기",ic:"eye",f:{lone:1},job:"2걸음 안에 다른 타워가 없으면 1걸음 더 멀리 닿아요"},g2:{n:"마지막 힘",ic:"rage",f:{last:.5},job:"성문 체력이 절반 아래면 1.5배 빨리 공격해요"},g3:{n:"짝꿍",ic:"up",f:{pal:.25},job:"3걸음 안에 같은 종류가 있으면 25% 빨리 공격해요"}};
Object.keys(TR).forEach(function(k){for(var i in TRG)if(k!=="alp"||i==="g1")TR[k][i]=TRG[i];});
var RRC=40;                                        /* 다시 뽑기(그 칸에서 거듭할수록 +40) */
/* 지금 고를 카드 석 장(힘을 보탠 횟수 t.b 만큼 칸이 열림). 판 번호·타워 번호·칸·다시 뽑은 횟수로만 정해져, 되돌렸다 다시 합쳐도 이어 해도 같음 */
function cards(S,t){
  var k=t&&t.k,n,i,L,o=[],r,T=t&&t.tr||[],id;var TX=k&&trOf(k,t.v);if(!t||!TX||!t.v)return null;n=Math.min(BUM,t.b||0);for(i=0;i<n&&T[i];i++);if(i>=n)return null;
  L=Object.keys(TX).filter(function(q){return (!TX[q].v||TX[q].v===t.v)&&!(TX[q].no&&UN[t.v].s.ty===TX[q].no)&&T.indexOf(q)<0;});var m=L.length,c=(t.rr||[])[i]||0;id=+t.id.slice(1);
  function deal(r){var P=L.slice(),R=rng(S.seed*131+id*9176+k.charCodeAt(2)*337+i*5003+r*7919),q=[];rnd(R);while(q.length<3&&P.length)q.push(P.splice(Math.floor(rnd(R)*P.length),1)[0]);return {c:q,p:P};}
  /* 다시 뽑으면 적어도 한 장은 바뀜: 바로 앞과 같은 세 장이면 첫 장을 남은 카드로 */
  for(r=0;r<=c;r++){var d=deal(r);if(r&&d.p.length&&d.c.every(function(q){return o.indexOf(q)>=0;}))d.c[0]=d.p[0];o=d.c;}
  return {i:i,c:o,cost:m>3?S.rf>0?0:RRC*(1+c):0,full:m>3?RRC*(1+c):0};
}
/* 고를 카드가 남은 타워 */
function pend(S){for(var i=0;i<S.T.length;i++)if(cards(S,S.T[i]))return S.T[i];return null;}
function cnt(S,k){var n=0;S.T.forEach(function(t){if(t.k===k)n++;});return n;}
/* 마릿수 한도(사용자 2026-12-26): 동물은 2026-12-28 부터 한도 없음, 함정은 일곱 개에서 하나씩 */
/* 도전(미리보기 87): 20웨이브짜리 짧은 판. 규칙 하나가 다름. S.ch=열쇠. cap·dcap 타워와 함정 한도, sp·hp 몹 빠르기와 체력, m0 처음 금화, g 버는 금화, hd·td 방어 때 주인공과 타워의 피해 */
var CHW=20,CHL=[
  {k:"snow",ic:"flake",n:"눈보라 고개",job:"모든 웨이브에 눈보라가 불어요. 하늘 유닛 곁에는 따뜻한 유닛을 두세요. 몹 체력도 30% 많아요",hp:1.3},
  {k:"fast",ic:"hop",n:"빠른 발",job:"몹이 50% 빨라요. 대신 체력이 10% 적어요",sp:1.5,hp:.9},
  {k:"few",ic:"guard",n:"작은 산장",job:"타워를 12대까지만 놓아요. 대신 금화를 30% 더 받아요",cap:12,g:1.3},
  {k:"trap",ic:"up",n:"함정 골목",job:"타워는 14대까지, 함정은 14개까지 놓아요. 대신 금화를 30% 더 받아요",cap:14,dcap:14,g:1.3},
  {k:"hero",ic:"glaive",n:"앞장서는 수비대장",job:"방어할 때 수비대장이 세 배로 세요. 대신 타워는 45% 약해요",hd:3,td:.55},
  {k:"rich",ic:"coin",n:"두둑한 주머니",job:"금화 1,500으로 시작해요. 대신 버는 금화가 50% 적어요",m0:1500,g:.5}];
var CHM={};CHL.forEach(function(c){CHM[c.k]=c;});
function chOf(S){return S.ch&&CHM[S.ch]||{};}
/* 한국 날짜로 하루에 하나씩 돌아가는 오늘의 도전. 같은 날에는 누구나 같은 길과 같은 몹 */
function today(ms){var d=Math.floor((ms+324e5)/864e5);return {d:d,k:CHL[d%CHL.length].k,seed:1+(d*7919+13)%999983};}
function capD(w){if(w&&w.sup)return chOf(w).dcap||capD(w.w);return LANDS.reduce(function(c,l,i){return w>=l.w?7+i:c;},0);}
function capU(S){return chOf(S).cap||Infinity;}   /* 타워 수에는 제한이 없음(사용자 2026-12-28). 작은 산장 도전만 규칙으로 12 */
function heads(S){var n=0;S.T.forEach(function(t){if(!TK[t.k].dev)n++;});return n;}
function devs(S){return S.T.length-heads(S)+(S.bq||[]).length;}
/* 첫 출전: 새로 열린 타워는 그 웨이브(방어와 공격) 동안 힘이 넘침 */
var DEB={d:2,r:1.2,as:3.4,sl:2};
function deb(S,k){var w=SPOTW[S.w];return !!w&&w.k===k;}
/* k 의 능력. v 갈래(장치는 "u" 강화), n 힘을 보탠 횟수, tr 고른 특성 */
function stat(S,k,v,n,tr){
  var b=TK[k],o={},q,m,h,un;v=v||"";n=n||0;un=UN[v];
  for(q in b)if(q!=="a"&&q!=="b"&&q!=="u")o[q]=b[q];
  if(un)for(q in un.s)o[q]=un.s[q];else if(v)for(q in b[v])o[q]=b[v][q];
  if(v&&!b.dev&&!un){var md=MGD[k]||1;o.d*=md;if(o.d2)o.d2*=md;if(o.rep)o.rep*=md;o.hp=Math.round(o.hp*(o.hp===b.hp?MGH:1));}
  if(tr)tr.forEach(function(t){var X=trOf(k,v),T=t&&X&&X[t];if(T&&(!T.v||T.v===v))for(q in T.f)o[q]=T.f[q];});
  o.k=k;o.v=v;o.lv=un?un.mv:v;o.n=n;o.sx=1;
  if(!b.dev){h=1+SUP.a.x*supOf(S,"a");m=(1+(un?BUD2:BUD)*n)*h*(o.xd||1);["thorn","quake","slam"].forEach(function(z){if(o[z])o[z]*=m;});o.d*=m;if(o.d2)o.d2*=m;if(o.rep)o.rep*=m;o.r*=1+SUP.r.x*supOf(S,"r");o.hp=Math.round(o.hp*(1+(un?BUH2:BUH)*n)*h*(o.xh||1));if(o.xr)o.r*=o.xr;
    if(o.as)o.as*=(1+.2*n)*h*(o.xd||1);if(o.sl)o.sl=Math.min(.7,o.sl*(1+.08*n));o.sx=(1+SUP.s.x*supOf(S,"s"))*(o.xs||1);}
  if(b.dev&&S){h=1+SUP.a.x*supOf(S,"a");o.d*=h;o.hp=Math.round(o.hp*h);o.sx=1+SUP.s.x*supOf(S,"s");if(k==="aa"||k==="flame"||b.r>2&&k!=="roll")o.r*=1+SUP.r.x*supOf(S,"r");}
  if(S&&o.grow)o.hp=Math.round(o.hp*(1+o.grow*(S.w-1)));if(S&&o.dgrow)o.d*=1+o.dgrow*(S.w-1);
  if(S&&!un&&deb(S,k)){o.deb=1;o.d*=DEB.d;if(o.d2)o.d2*=DEB.d;o.r*=DEB.r;if(o.as)o.as*=DEB.as;if(o.nh)o.nh=1;if(o.sl)o.sl=Math.min(.7,o.sl*DEB.sl);}
  o.R=o.r*C;o.MIN=(o.min||0)*C;o.AO=(o.ao||0)*C;return o;
}
/* 놓인 것 하나의 능력: 장치는 하나씩 따로 강화(t.u). 길가에 선 수문장은 막지 않는 대신 길까지 닿음 */
/* 눈보라(미리보기 85): 26웨이브부터 5웨이브마다. 하늘 유닛은 사거리가 한 칸 줄고(따뜻한 지원·화염 방사기가 3칸 안이면 그대로), 몹은 조금 느림 */
var WXS=.9;
function wxOf(w){return w>25&&w%5===3?"bliz":"";}
function wxNow(S){return S.ch==="snow"?"bliz":S.ch?"":wxOf(S.w)&&hellW(S.w)?"ash":wxOf(S.w);}
/* 인페르노(101웨이브부터). 끄고 견줄 때는 window.SDHELL=0, node 에서는 SDHELL=0 */
var HELL=typeof window!=="undefined"?window.SDHELL!==0:!(typeof process!=="undefined"&&process.env.SDHELL==="0");
function hellW(w){return HELL&&w>FIN;}
function hellOf(S){return !S.ch&&hellW(S.w);}
/* 재바람: 길을 막는 유닛이나 벽이 3칸 안에 있으면 하늘 유닛이 그 뒤에 숨어 괜찮음 */
function guarded(S,t){return S.T.some(function(q){return q!==t&&!(q.dn>0)&&!q.gone&&q.hp>0&&(TK[q.k].cap||UN[q.v]&&UN[q.v].c==="grd")&&dist(q,t)<=3*C+.01;});}
function warm(S,t){return S.T.some(function(q){return q!==t&&!(q.dn>0)&&!q.gone&&(q.k==="flame"||UN[q.v]?q.k==="flame"||UN[q.v].c==="sup":q.k==="alp")&&dist(q,t)<=3*C+.01;});}
function sOf(S,t){if(TK[t.k].dev)return stat(S,t.k,t.u?"u":"");var s=stat(S,t.k,t.v,t.b,t.tr);if(t.k==="wal"&&SPOT[t.sp]&&!SPOT[t.sp].road&&!(UN[t.v]&&(UN[t.v].c!=="grd"||UN[t.v].big))){s.cap=0;s.R+=1.7;}if(t.wnd>0&&S.ph==="def"&&!warm(S,t)){s.R=Math.max(1.5*C,s.R-C);s.cold=1;}if(wxNow(S)&&S.ph!=="off"&&UN[t.v]&&/^a/.test(UN[t.v].c)&&!(hellOf(S)?guarded:warm)(S,t)){s.R=Math.max(2*C,s.R-C);s.cold=1;}return s;}
/* ───── 몹 표. sp 이동(m/s), ht 때리는 순간(초), al 공격 길이 ───── */
var MK={
 imp:{n:"서리꼬마",hp:42,sp:2.2,d:6,iv:1.3,ht:.36,al:.8,b:6,c:10,h:1,job:"기본 몹. 수가 많아요",ans:["squ","beav"]},
 hare:{n:"눈토끼 떼",hp:18,sp:4,d:3,iv:1.1,ht:.28,al:.6,b:3,c:5,h:.55,pack:6,job:"빠르고 작게 뭉쳐 와요",ans:["beav","racc"]},
 owl:{n:"눈보라 부엉이",hp:62,sp:2.6,d:8,iv:1.6,ht:.5,al:1,b:10,c:17,h:2.4,fly:1,job:"날아서 길을 무시하고 성문으로 가요",ans:["ott","peng","aa"]},
 golem:{n:"얼음 골렘",hp:230,sp:.8,d:22,iv:2.4,ht:.85,al:1.6,b:22,c:44,h:2.4,ar:5,big:1,job:"얼음 갑옷이 약한 공격을 튕겨요",ans:["deer"]},
 ram:{n:"뿔 산양",hp:130,sp:1.6,d:14,iv:1.8,ht:.55,al:1.2,b:14,c:27,h:1.2,job:"성문이 가까워지면 돌진해 크게 들이받아요",ans:["wal","racc"]},
 spirit:{n:"눈꽃 정령",hp:80,sp:1.4,d:5,iv:2.4,ht:.7,al:1.4,b:14,c:26,h:1.5,heal:14,job:"뒤에서 다른 몹을 치유해요",ans:["peng","alp"]},
 gnome:{n:"큰발 난쟁이",hp:170,sp:1.3,d:16,iv:2,ht:.7,al:1.3,b:17,c:32,h:1.6,big:1,job:"굴릴수록 눈덩이가 커져 문을 세게 부숴요",ans:["deer"]},
 yeti:{n:"설인 대장",hp:1250,sp:1,d:60,iv:2.6,ht:1,al:1.9,b:100,c:190,h:3.2,ar:3,big:2,job:"체력이 아주 많은 대장",ans:["deer","peng"]}
};
/* 보스: 5웨이브마다 마지막에 혼자. of 바탕 몹(모델·소리), sc 크기, ask 막는 법 한 줄, tip 준비 화면에 보이는 막는 법 셋 */
MK.bram={n:"돌뿔 대장",of:"ram",boss:1,sc:2.1,hp:1000,sp:1.3,d:20,iv:2.2,ht:.55,al:1.2,b:30,c:200,h:2.5,big:2,job:"앞발로 눈을 긁은 뒤 길을 따라 돌진해요. 막지 못하면 둘레 타워가 잠깐 기절해요",ans:["wal"],
 tip:["돌진할 길에 통나무 벽이나 빙판을 놓아요","바다코끼리가 몸으로 받아 세워요","눈을 긁을 때 수비대장이 두 번 맞히면 짧게 달려요"]};
MK.bowl={n:"서리 종 부엉이",of:"owl",boss:1,sc:1.9,hp:950,sp:1.15,d:24,iv:2,ht:.5,al:1,b:40,c:200,h:4,fly:1,big:2,job:"타워가 모인 곳 위에서 종을 울려 타워들을 얼려요",ans:["ott","peng","aa"],
 tip:["종이 흔들릴 때 쏘면 종이 먼저 떨어져요","수달이 끌어내리면 종을 못 울려요","타워를 넓게 놓거나 화염 방사기를 곁에 둬요"]};
MK.bgol={n:"걷는 요새",of:"golem",boss:1,sc:1.75,hp:1300,sp:1,d:34,iv:2.6,ht:.85,al:1.6,b:50,c:200,h:4.2,ar:5,big:2,job:"등에서 서리꼬마를 내리고, 땅을 내리쳐 앞쪽 함정을 멈추고 타워를 느리게 해요",ans:["deer","beav"],
 tip:["순록 코코아나 푸른 불로 갑옷을 녹이면 무릎을 꿇어요","비버 포탄이나 굴림대가 여러 번 맞으면 망루가 무너져요","두 팔을 들었을 때 수비대장이 세 번 맞히면 멈춰요"]};
MK.bking={n:"설인 왕",of:"yeti",boss:1,sc:1.2,hp:1650,sp:.95,d:60,iv:2.6,ht:1,al:1.9,b:80,c:200,h:4,ar:3,big:2,job:"포효로 몹을 재촉하고 사복검을 길게 휩쓸어 타워들을 멈춰 세워요. 지치면 타워 하나를 휘감아 당기거나 큰 눈덩이로 파묻어요",ans:["deer","peng"],
 tip:["들어 올린 눈덩이를 쏘아 부수면 비틀거려요","화염 방사기 곁에서는 눈덩이가 녹아요","너구리 소리와 알파카 응원이 포효를 반으로 줄여요"]};
/* 100웨이브의 최종 보스 녹타리스. GLON 이 0 이면 나오지 않고 설인 왕이 옴. 견주는 시험은 window.SDGL=0, node 에서 SDGL=0.
   처음(S.gl.ph 1): 산 너머의 두 손이 길을 내리치고(GL.cast 초 예고) GL.rest 초 동안 놓여 있는 손을 때림. 그다음(ph 2): 몸이 북쪽 길로 걸어옴.
   몸은 두 페이즈: 체력 절반(m.p2)에서 무릎 4초(m.kn) → 변신 tf 초(m.tf, 싸움이 통째로 멈춤) → 가면 차례 웃음(beck)·화남(palm 둘)·울음(winter), 공격 뒤 가면을 바꾸는 mask 초가 약점. gv 장갑 네 짝의 체력. 숫자는 봇으로 잰 값(_ops/snowdef/gloom.js) */
var GLON=typeof window!=="undefined"?window.SDGL===0?0:1:typeof process!=="undefined"&&process.env.SDGL==="0"?0:1;
var GL={w:100,army:.9,hand:.12,body:2,T:90,iv:12,cast:3,rest:5,more:2,r:2.5,stun:4,cross:4,adds:24,addN:5,addT:9,gate:4,tf:5,melt:4,bare:8,cut:2,mask:2,glove:.02,p2iv:7,pr:1.5,pst:3,prest:4};
/* 설인 왕의 사복검 공격 둘(길게 휩쓸기 whip, 감아 당기기 coil) */
var KWON=1,KWP={r:3.5,w:1.047,n:4,zz:2.5,open:2,hook:3,hold:4,near:2,wall:.25};
MK.gloom={n:"마왕",of:"yeti",boss:1,sc:1.4,hp:2000,sp:.95,d:60,iv:2.6,ht:1,al:1.9,b:160,c:400,h:5.6,ar:3,big:2,job:"먼저 산 너머에서 두 손으로 길을 내리쳐요. 두 손을 꺾으면 직접 걸어와요",ans:["deer","peng"],
 tip:["길에 놓인 손을 모두 함께 때려요","수비대장이 손바닥을 세 번 맞히면 손이 더 오래 머물러요","길 한쪽에만 몰아 세우지 않아요"]};
MK.ghand={n:"마왕의 손",of:"golem",boss:1,sc:1.35,hp:500,sp:0,d:0,iv:9,ht:.5,al:1,b:0,c:0,h:2.2,ar:2,big:2,job:"길을 내리쳐요",ans:[]};
/* 마왕의 장군 셋(40, 60, 80웨이브). 모델이 온 장군만 GNOK 에 적어 켬. 없는 웨이브는 예전처럼 설인 왕이 옴. 셋 모두 켜 보는 시험은 window.SDGN=1, node 에서 SDGN=1.
   sh 장군의 체력(웨이브 몹 체력 합의 몇 배, 나머지 몹은 그 0.8배), at 나오는 때(마지막 몹이 나오는 때의 몇 배). 숫자는 봇으로 잼(_ops/snowdef/gen.js) */
var GNON=typeof window!=="undefined"?window.SDGN?1:0:typeof process!=="undefined"&&process.env.SDGN?1:0,GNOK={moth:1,weas:1,beet:1};
var GN={40:"moth",60:"weas",80:"beet"},GNP={moth:{sh:.34,at:.3,iv:12,iv2:9,T:3,r:5,n:6,hp:.4,life:22,hard:3,hit:.011,open:4},
 weas:{sh:.32,at:.15,line:.035,iv:12,T:2.5,len:9,w:1,wind:6,fall:10,up:2,cut:2,stop:.55,wait:40},
 beet:{sh:.42,at:.12,wall:3,trap:8,plow:3,flip:.028,open:6,hold:.45,lane:.25,t1:75,t2:110}};
MK.moth={n:"장군 하나",of:"spirit",boss:1,sc:.98,hp:1400,sp:.95,d:40,iv:2.4,ht:.7,al:1.4,b:90,c:300,h:4.2,ar:2,big:2,job:"몹이 쓰러진 자리에 눈무덤이 남아요. 하프를 켜면 가까운 눈무덤에서 다시 일어나요",ans:["beav","racc"],
 tip:["눈무덤은 넓은 공격이나 불에 닿으면 사라져요","너구리 북소리나 수비대장 공격 세 번이 하프를 멈춰요","세게 맞을 때마다 옷에 단 요람이 떨어져 덜 깨워요"]};
MK.weas={n:"장군 둘",of:"owl",boss:1,sc:.72,hp:1400,sp:1.1,d:40,iv:2.2,ht:.5,al:1,b:100,c:300,h:4.6,fly:1,big:2,job:"연을 타고 높이 떠서 바람길을 불어요. 세 길로 걸어오는 얼레꾼이 연줄을 잡고 있어요",ans:["peng","ott","wal"],
 tip:["얼레꾼을 쓰러뜨리면 줄이 끊겨 연이 낮아져요","줄이 모두 끊기면 땅에 떨어져 10초 동안 약해져요","수달 갈고리는 줄 하나를 바로 끊어요. 한 판에 두 번까지예요"]};
MK.reel={n:"얼레꾼",of:"imp",hp:100,sp:1.35,d:14,iv:1.5,ht:.36,al:.8,b:20,c:40,h:1.5,job:"연줄을 잡고 걸어와요",ans:["squ","wal"]};
MK.beet={n:"장군 셋",of:"golem",boss:1,sc:.64,hp:1700,sp:.8,d:70,iv:2.8,ht:.85,al:1.6,b:130,c:300,h:4.4,ar:5,big:2,job:"벽을 밀고 지나가고, 지나온 길의 함정을 멈춰요. 쟁기를 박아 쉬던 길을 뚫어요",ans:["deer","log"],
 tip:["쟁기를 박은 3초 동안 몰아 때리면 뒤집혀요","벽을 미는 동안 배가 드러나 1.25배로 다쳐요. 벽을 두세 겹 세워요","순록 코코아나 불로 갑옷을 녹여요"]};
var BOSS=["bram","bowl","bgol","bking"],TRAIT={ice:{n:"두꺼운 얼음",job:"갑옷이 3 더 두꺼워요. 녹이면 약점이 두 배로 길어요"},esc:{n:"부하와 함께",job:"서리꼬마 열이 둘레를 지켜요"},rush:{n:"서두름",job:"특별한 공격을 더 자주 해요"},hesc:{n:"부하와 함께",job:"구멍탄 꼬마 열이 둘레를 지켜요"}};
/* ───── 인페르노 몹 ─────
   hl 지옥 몹, sh 단단한 껍질이 막는 몫(식으면 HLP.cold 로), fh 불이 듣는 몫. nmd 이름 있는 정예(작은 보스 대신), ne 정예로 뽑지 않음 */
MK.briq={n:"구멍탄 꼬마",of:"imp",hl:1,hp:42,sp:2.2,d:6,iv:1.3,ht:.36,al:.8,b:6,c:10,h:1.05,job:"떼로 몰려와요. 머리 구멍에서 연기가 나요",ans:["beav","squ"]};
MK.flea={n:"재벼룩",of:"hare",hl:1,hp:30,sp:3.6,d:4,iv:1.1,ht:.28,al:.6,b:5,c:9,h:.8,pack:4,job:"길에 놓인 함정 한 칸을 뛰어넘어요. 함정 둘을 이어 놓으면 못 넘어요",ans:["wal","racc"]};
MK.crab={n:"화로 게",of:"golem",hl:1,hp:190,sp:1,d:20,iv:2.2,ht:.8,al:1.5,b:22,c:44,h:1.5,big:1,sh:.45,fh:.5,job:"달궈진 껍질이 공격을 막아요. 수비대장이 맞히거나 얼리면 식어서 약해져요. 불은 절반만 들어요",ans:["wal","peng"]};
MK.bat={n:"그을음 박쥐",of:"owl",hl:1,hp:56,sp:2.8,d:8,iv:1.6,ht:.5,al:1,b:11,c:19,h:2.4,fly:1,job:"함정 위를 맴돌며 그을음을 뿌려 잠깐 멈추게 해요",ans:["peng","aa","ott"]};
MK.kett={n:"가마솥 거인",of:"yeti",hl:1,hp:800,sp:.95,d:50,iv:2.6,ht:1,al:1.9,b:80,c:150,h:3,big:2,fh:.5,ne:1,pack:1,job:"쓰러진 자리에 용암을 쏟아요. 길을 막는 우리 편에게서 먼 곳에서 쓰러뜨리세요. 불은 절반만 들어요",ans:["peng","beav"]};
MK.xbriq={n:"큰 구멍탄",of:"imp",hl:1,nmd:1,boss:1,ds:"이름 있는 정예",hp:900,sp:1.4,d:26,iv:2,ht:.36,al:.8,b:60,c:200,h:2.4,big:2,job:"쓰러지면 속에서 구멍탄 꼬마 여섯이 굴러 나와요",ans:["beav","peng"],tip:["성문에서 먼 곳에서 쓰러뜨려요","굴러 나온 꼬마는 넓은 공격으로 한 번에 잡아요","수비대장 기술을 마지막 순간에 아껴 둬요"]};
MK.xcrab={n:"무쇠 게",of:"golem",hl:1,nmd:1,boss:1,ds:"이름 있는 정예",hp:1000,sp:.95,d:34,iv:2.4,ht:.8,al:1.5,b:70,c:200,h:2.6,big:2,sh:.6,fh:.5,job:"무쇠 껍질이 공격을 절반 넘게 막아요. 식히거나 달군 뒤 깨뜨려야 해요",ans:["deer","peng"],tip:["수비대장이 맞히면 5초 동안 껍질이 식어요","불로 4초 달군 다음 수비대장이 맞히면 껍질이 깨져요","껍질이 깨진 6초에 공격을 몰아요"]};
MK.xkett={n:"쌍둥이 솥",of:"yeti",hl:1,nmd:1,boss:1,ds:"이름 있는 정예",hp:1200,sp:.9,d:44,iv:2.6,ht:1,al:1.9,b:50,c:200,h:3.6,big:2,fh:.5,job:"둘이 서로 다른 길로 와요. 쓰러진 자리에 큰 용암 웅덩이가 생겨요",ans:["peng","beav"],tip:["두 길을 고르게 지켜요","벽이나 막는 유닛 앞이 아니라 멀리서 쓰러뜨려요","불보다 화살과 포탄이 잘 들어요"]};
MK.chal={n:"칼리베아",of:"yeti",hl:1,boss:1,ds:"네 팔의 대장장이",hp:2000,sp:.9,d:60,iv:2.6,ht:1,al:1.9,b:160,c:400,h:4.6,big:2,job:"멀리 있으면 쇳물을 뿌리고 가까이 있으면 망치를 휘둘러요. 몹을 모루에 올려 4초 동안 두드려 갑옷도 입혀요",ans:["peng","beav"],tip:["두드리는 4초에 몰아 때리면 망치를 놓치고 1.5배로 다쳐요","쇳물이나 망치를 들었을 때 수비대장이 두 번 맞히면 맞는 자리가 줄어요","하늘 유닛은 쇳물과 망치에 맞지 않아요"]};
var HLL=["briq","flea","crab","bat","kett"],HBOSS={5:"xbriq",10:"xcrab",15:"xkett",0:"chal"};
/* 지옥의 숫자. heat 달아오르기까지(초), shat 깨진 시간, cool 식은 시간, cold 식었을 때 막는 몫, big 깨뜨리는 큰 한 방(체력 몫), frz 얼리는 시간 배수
   chal: sh 체력 몫, at 나오는 때, iv 두드리는 간격(iv2 체력 절반부터), T 두드리는 시간, hit 망치를 놓치는 피해(체력 몫), open 약점, ar 갑옷이 막는 몫, sp 빨라지는 배수
         av 쇳물·망치 사이(av2 체력 절반부터), nr 이 안에 우리 유닛이 있으면 망치. sm 망치: T 예고, rc 닿는 거리, r 반지름, d 막는 유닛이 잃는 체력 몫, n 멈춤(초)
         pr 쇳물: T 예고, fl 날아가는 시간, far 닿는 거리, r 반지름, t 불길(초), x 곁의 유닛이 느려지는 몫
   lava: at 넘치는 때(부터, 폭), up 부푸는 시간, on 덮는 시간, n 식히는 횟수, w0 담금질 터가 열리는 웨이브, buf 담금질 터의 덤 */
var HLP={heat:4,shat:6,cool:5,cold:.1,big:.06,frz:.8,batN:3,batR:3,batT:3.5,chal:{sh:.3,at:.35,iv:12,iv2:9,T:4,hit:.055,open:4,ar:.5,sp:1.25,r:5,
  at0:4,av:7,av2:5,nr:3.2,sm:{T:1.3,rc:2.6,r:2.5,d:.4,n:2.5},pr:{T:1.6,fl:.7,far:14,r:2.3,t:5,x:.45}},
 lava:{at:7,rd:8,up:4,on:12,n:5,w0:109,buf:.1},pool:{t:6,r:1.9,d:.05}};
/* w 웨이브의 보스: {k, lap 몇 바퀴째, x 덧붙는 성질} */
function bossOf(seed,w){if(w%5)return null;if(hellW(w)){var hl_=Math.floor((w-FIN-1)/20);return {k:HBOSS[w%20],lap:hl_,x:hl_?rnd(rng(seed*17+w*911))<.5?"hesc":"rush":""};}if(GLON&&w===GL.w)return {k:"gloom",lap:4,x:""};if(GN[w]&&(GNON||GNOK[GN[w]]))return {k:GN[w],lap:1,x:""};var i=w/5-1,l=Math.floor(i/4);return {k:BOSS[i%4],lap:l,x:l?Object.keys(TRAIT)[Math.floor(rnd(rng(seed*17+w*911))*3)]:""};}
function mbase(k){return (MK[k]||{}).of||k;}
/* 변종 몹: w 웨이브부터 바탕 몹 가운데 일부 대신 나옴 */
MK.shimp={n:"방패 서리꼬마",of:"imp",w:11,hp:62,sp:2,d:7,iv:1.3,ht:.36,al:.8,b:8,c:16,h:1,job:"앞에서 오는 화살과 눈덩이를 방패로 막아 피해를 절반만 받아요. 터지는 공격은 못 막아요",ans:["beav","racc"]};
MK.share={n:"썰매 눈토끼",of:"hare",w:13,hp:26,sp:5.2,d:4,iv:1.1,ht:.28,al:.6,b:4,c:8,h:.55,pack:5,job:"썰매를 타고 아주 빠르게 달려요. 빙판에서는 느려지지 않고 더 빨라져요",ans:["squ","wal"]};
MK.lgnome={n:"등불 난쟁이",of:"gnome",w:17,hp:180,sp:1.3,d:16,iv:2,ht:.7,al:1.3,b:22,c:44,h:1.6,big:1,job:"등불 둘레의 몹은 얼지 않고 덜 느려져요. 수비대장이 세 번 맞히면 등불이 꺼져요",ans:["deer","squ"]};
MK.twin={n:"쌍둥이 정령",of:"spirit",w:19,hp:84,sp:1.4,d:5,iv:2.4,ht:.7,al:1.4,b:12,c:38,h:1.5,heal:14,job:"쓰러지면 작은 정령 둘로 갈라져요. 둘 다 다른 몹을 치유해요",ans:["beav","peng"]};
/* 새 얼음 몹 여섯(설계표: snow-defense/mobs2/새얼음몹-설계표.md). 처음 나오는 때는 60웨이브까지만(사용자 2026-12-27).
   ICE 는 켜 둔 것의 이름: 새 모델이 온 것부터 하나씩 넣음. 비어 있으면 예전과 똑같음. 시험은 window.SDICE="all", node 에서 SDICE=all (또는 mole,vole)
   n0 처음 나올 때의 수, n1 100웨이브쯤의 수 */
MK.mole={n:"눈밑 두더지",of:"imp",w:22,n0:4,n1:10,pack:2,hp:92,sp:1.9,d:14,iv:1.6,ht:.4,al:.9,b:14,c:30,h:1.1,job:"벽 밑으로 지나가요. 벽 뒤에도 친구를 세워 두세요",ans:["beav","racc"]};
MK.vole={n:"사다리 들쥐 짝",of:"imp",w:27,n0:2,n1:5,pack:1,hp:152,sp:2.1,d:8,iv:1.3,ht:.36,al:.8,b:12,c:24,h:1,job:"벽에 사다리를 걸어요. 벽에 닿기 전에 잡으세요",ans:["squ","peng"]};
MK.koala={n:"서리 코알라",of:"imp",w:31,n0:3,n1:8,pack:1,hp:109,sp:1.3,d:10,iv:1.6,ht:.4,al:.9,b:16,c:34,h:1.2,job:"외로워서 껴안아요. 곁의 친구가 떼어 줄 수 있어요",ans:["wal","squ"]};
MK.mush={n:"우산 버섯",of:"spirit",w:42,n0:2,n1:5,pack:1,hp:147,sp:1.2,d:14,iv:2,ht:.6,al:1.2,b:24,c:50,h:1.8,big:1,job:"갓이 화살을 막아요. 갓 안쪽을 때리세요",ans:["wal","log"]};
MK.clump={n:"뭉치는 눈방울",of:"hare",w:47,n0:12,n1:24,pack:6,hp:30,sp:2.2,d:5,iv:1.2,ht:.28,al:.6,b:5,c:9,h:.7,job:"둘이 만나면 커져요. 작을 때 흩어 놓으세요",ans:["beav","racc"]};
MK.magpie={n:"태엽 도둑 까치",of:"owl",w:54,n0:2,n1:5,pack:1,hp:67,sp:3,d:8,iv:1.6,ht:.5,al:1,b:16,c:34,h:2.4,fly:1,job:"함정의 태엽을 훔쳐요. 앉은 순간을 노리세요",ans:["peng","ott"]};
var ICEL=["mole","vole","koala","mush","clump","magpie"],ICE=(function(v){if(v==null)v="all";return v==="all"?ICEL.slice():ICEL.filter(function(k){return v.split(",").indexOf(k)>=0;});})(typeof window!=="undefined"?window.SDICE:typeof process!=="undefined"&&process.env.SDICE);
/* 뜻이 있는 짝(57웨이브부터). 41~56 은 하나씩, 81부터는 셋을 섞음 */
var ICP=[["vole","ram"],["mush","clump"],["mole","magpie"],["koala","owl"],["mush","lgnome"],["mole","vole"]],
 IC={fall:1.3,dig:2,digT:1.5,rise:1,len:5,ugs:1.3,ugd:.3,lad:2,ladT:10,reach:3,hugT:1.5,hugL:12,hugN:3,cap:.72,capR:2,capX:.3,far:2.5,mer:1.5,merR:2.2,merH:1.2,sit:2,stN:2,stR:6};
var VAR=["shimp","share","lgnome","twin"],LAMP=2.5;
function lit(S,m){return S.M.some(function(q){return q.k==="lgnome"&&q.hp>0&&!(q.lo>=3)&&dist(q,m)<LAMP*C;});}
/* 방패: 때린 쪽이 앞(양옆 70도 안)에 있으면 참 */
function shielded(S,m,o){if(m.k!=="shimp"||o.pure||o.ao||m.stn>0)return false;var a=o.src==="hero"?S.h:o.by&&byId(S.T,o.by);if(!a)return false;var x=a.x-m.x,z=a.z-m.z,l=Math.hypot(x,z)||1;return (x*Math.sin(m.f)+z*Math.cos(m.f))/l>.34;}
var ORDER=["imp","hare","owl","golem","ram","spirit","gnome","yeti"];
/* ───── 상대 건물 표. r 칸 ───── */
var BK={
 spire:{n:"고드름 첨탑",hp:260,r:6,iv:2.4,d:34,ht:.5,h:4.2,rad:1,air:1,job:"멀리서 하나를 세게 저격해요",ans:"얼음 방패를 앞세우거나 저격수·박격포로"},
 cata:{n:"눈사태 투석대",hp:320,r:6,min:2,iv:3.6,d:24,ao:1.6,ht:.58,h:3,rad:1.3,job:"느린 광역 포격. 가까운 곳은 못 쏴요",ans:"바짝 붙어서 부숴요"},
 beacon:{n:"한기 등대",hp:260,r:3,iv:1,d:0,h:3.8,rad:1.2,air:1,sl:.4,rep:.018,job:"둘레를 느리게 하고 가까운 탑을 천천히 고쳐요",ans:"먼저 부숴야 해요"},
 bolt:{n:"서리 번개탑",hp:240,r:4,iv:1.7,d:15,chain:4,ht:.6,h:4,rad:1,air:1,job:"여럿에게 튀는 번개",ans:"뭉치지 않게 조를 나눠요"},
 nest:{n:"수정 둥지",hp:300,r:0,iv:7,d:0,h:2.8,rad:1.4,job:"지상 수비병과 나는 수비병을 계속 내보내요",ans:"먼저 부숴야 해요"},
 bell:{n:"돌풍 종",hp:280,r:2.4,iv:4.2,d:12,push:3.6,ht:.45,h:3.6,rad:1.1,air:1,job:"가까이 온 우리 편을 한꺼번에 밀어내요",ans:"펭귄이나 비버로 멀리서 부숴요"},
 wall:{n:"빙벽 관문",hp:420,r:0,iv:0,d:0,h:3,rad:1.2,ar:4,job:"길을 막는 단단한 벽",ans:"순록이 녹이고 슬랩샷이 부숴요"},
 citadel:{n:"얼음 성채",hp:900,r:0,iv:0,d:0,h:9,rad:3.4,ar:2,job:"마지막 목표",ans:"비버가 건물에 강해요"},
 /* 목표물(obj): 안 부숴도 이기지만 부수면 얻는 것이 있음. 공격하지 않음 */
 store:{n:"보급 창고",obj:1,hp:150,r:0,iv:0,d:0,h:2,rad:1.2,job:"부수면 돈을 더 받아요",ans:"길에 넣으면 지나가며 부숴요"},
 cage:{n:"포로 우리",obj:1,hp:170,r:0,iv:0,d:0,h:2.4,rad:1.2,job:"부수면 쓰러진 우리 편 하나가 다시 일어나고 모두 조금 회복해요",ans:"싸움이 거세지기 전후에 들르면 좋아요"},
 altar:{n:"서리 제단",obj:1,hp:200,r:0,iv:0,d:0,h:2.8,rad:1.2,boost:.3,job:"서 있는 동안 상대 탑의 공격이 30% 세져요",ans:"먼저 부수면 남은 싸움이 쉬워져요"},
 keg:{n:"얼음 화약고",obj:1,hp:130,r:0,iv:0,d:0,h:2,rad:1.1,ao:4,bl:.5,job:"부수면 크게 터져 둘레 4걸음의 상대 건물이 체력 절반을 잃어요",ans:"옆에 탑이 많을 때 먼저 터뜨려요"}
};
var OBJ=["store","cage","altar","keg"];
/* 인페르노의 상대 건물: 하는 일은 같고 이름과 모습이 다름. 눈에 띄게 다른 것은 가마 포탑(떨어진 자리에 3초 용암)과 숯가마 굴(구멍탄 꼬마와 그을음 박쥐) */
var HB={spire:{n:"송곳 굴뚝",job:"멀리서 하나를 세게 저격해요"},cata:{n:"가마 포탑",job:"느린 광역 포격. 떨어진 자리에 3초 동안 용암이 남아요",ans:"맞은 자리에서 바로 비켜서고, 바짝 붙어서 부숴요"},
 beacon:{n:"그을음 등대",job:"연기로 둘레를 느리게 하고 가까운 탑을 천천히 고쳐요"},bolt:{n:"집게 번개탑"},nest:{n:"숯가마 굴",job:"구멍탄 꼬마와 그을음 박쥐를 계속 내보내요"},bell:{n:"풀무 종",ans:"펭귄이나 비버로 멀리서 부숴요"},
 wall:{n:"갈비 관문",job:"길을 막는 커다란 뼈 문",ans:"슬랩샷과 비버 포탄이 부숴요"},citadel:{n:"거꾸로 선 성채",job:"사슬에 매달려 거꾸로 선 마지막 목표"},
 store:{n:"훔친 짐더미"},cage:{n:"쇠사슬 우리"},altar:{n:"재 제단"},keg:{n:"화약 단지"}};
function bkOf(k,w){var o={},q;for(q in BK[k])o[q]=BK[k][q];if(hellW(w))for(q in HB[k])o[q]=HB[k][q];return o;}
/* ───── 주인공 무기 ───── */
var WP={
 ball:{n:"룬 눈구슬",r:4.5,iv:1.3,d:22,bx:.5,air:1,gnd:1,ht:.74,job:"가까운 하나를 묵직하게 맞혀요",rl:"펭귄이 모자랄 때, 단단한 몹 하나"},
 sling:{c:300,n:"서리 새총",r:7,iv:.95,d:11,airx:1.5,af:1,bx:.4,air:1,gnd:1,ht:.4,job:"멀리서 나는 몹을 먼저 노리고 50% 더 아프게 맞혀요",rl:"펭귄·수달이 모자랄 때, 나는 몹"},
 glaive:{c:400,n:"제설 글레이브",r:2.2,iv:1.15,d:14,push:.25,air:1,airx:.6,gnd:1,arc:1,bx:.6,ht:.45,job:"가까운 여럿을 쓸며 살짝 밀어내요 (나는 몹은 피해 60%)",rl:"바다코끼리가 모자랄 때, 앞줄 막기"},
 blaster:{c:500,n:"눈보라 블래스터",r:4.5,iv:1.25,d:11,ao:1,air:1,airx:.6,gnd:1,bx:.6,ht:.3,job:"느리지만 터지는 큰 눈덩이 (나는 몹은 피해 60%)",rl:"비버가 모자랄 때, 몰려오는 떼"},
 staff:{c:600,n:"빙정 지팡이",r:5,iv:1.4,d:8,ao:1.4,sl:.35,sd:2.5,air:1,airx:.6,gnd:1,bx:.5,ht:.5,job:"바닥을 얼려 느리게 (나는 몹은 피해 60%)",rl:"순록·너구리가 모자랄 때, 발 묶기"}
};
/* 수비대장 무기도 타워와 같은 돈으로 삼(사용자 2026-12-28: 눈꽃을 없애고 일반 재화 하나로).
   KEEP: 산 무기는 판이 끝나도 이 기기에 남음 */
var KEEP=true;
/* ───── 오펜스 지원 기술: 온기(mp)를 함께 씀. c 드는 온기, u 한 전투 횟수, w 열리는 웨이브 ───── */
var MP={max:100,start:60,rg:1.5,bld:12,obj:20,gap:.35};
var SK=[
 {k:"guard",n:"보온막",w:1,c:35,u:3,r:2.2,dur:3.5,job:"이 자리의 우리 편은 3.5초 동안 다치지 않아요"},
 {k:"crack",n:"금 가는 서리",w:5,c:30,u:3,r:2.4,dur:7,job:"이 자리의 상대 건물은 7초 동안 피해를 1.5배 받아요"},
 {k:"sleep",n:"눈 덮기",w:10,c:40,u:2,r:1.8,dur:5,job:"이 자리의 상대 탑이 5초 동안 멈춰요"},
 {k:"rage",n:"화롯불 함성",w:20,c:45,u:2,r:2.4,dur:6,job:"이 자리의 우리 편은 6초 동안 공격이 1.6배"}
];
/* 방어 때 쓰는 주인공 기술: 든 무기마다 하나. 온기 S.hw 는 몹이 쓰러지거나 연계가 터질 때 차오름(HW). m 주인공 한 번 피해의 몇 배, r 칸 */
var HW={start:40,rg:.8,kill:.11,cb:2,gap:1};
var HS={
 ball:{n:"큰 눈덩이",c:40,r:2,m:3.4,psm:.6,job:"커다란 눈덩이를 던져 한데 모인 몹을 납작하게 눌러요"},
 sling:{n:"별똥 새총",c:35,r:2.6,m:1.7,job:"별 조각 여섯이 쏟아져요. 나는 몹도 그대로 맞아요"},
 glaive:{n:"눈 회오리",c:40,r:2,m:.7,dur:3,job:"3초 동안 도는 회오리가 몹을 붙잡고 깎아요"},
 blaster:{n:"눈사태 포",c:45,r:2.4,m:3,push:1.6,sl:.3,sd:2,job:"크게 터지며 몹을 뒤로 밀어내요"},
 staff:{n:"얼음 정원",c:45,r:2.4,m:1.6,stm:2,job:"2초 동안 얼려요. 언 몹을 비버나 바다코끼리가 치면 와장창 깨져요"}
};
function hsNo(S){var K=HS[S.h.wp];return S.ph!=="def"?"lock":!((S.hw||0)>=K.c)?"mp":S.hgp>0?"gap":"";}
/* 쓸 수 없는 까닭: lock 아직 안 열림 / use 다 씀 / mp 온기 모자람 / gap 방금 씀 */
function skNo(S,i){var K=SK[i],O=S.off;return !K||!O?"lock":S.w<K.w?"lock":O.us[i]>=K.u?"use":O.mp<K.c?"mp":O.gp>0?"gap":"";}

/* ───── 디펜스 맵 "눈고개". 성문 (0,9), 기지 (0,15.5) ───── */
var GATE={x:0,z:9},BASE={x:0,z:15.5},GATEHP=420,BASEHP=300;
/* 땅(사용자 2026-12-26: 맵을 격자 칸으로, 웨이브가 지나면 새 땅과 길이 열림). rect [왼, 오른, 위, 아래]. 새 땅은 여기와 RP 에 더함 */
var LANDS=[{w:1,rect:[-21.33,21.33,-32.67,7.33]},{w:21,rect:[21.33,40,-32.67,7.33]},{w:41,rect:[-40,-21.33,-32.67,7.33]},{w:61,rect:[-21.33,21.33,-59.33,-32.67]}],CELL=8/3;
/* 네모 눈길: 입구 셋이 교차로에서 만나고 몇 번씩 꺾어 돌아옴(사용자 2026-12-25). 0 은 처음부터, 1·2 는 웨이브가 오르면 열림.
   3 은 21웨이브(오른쪽 땅), 4·5 는 41웨이브(왼쪽 땅), 6·7 은 61웨이브(위쪽 땅). 4 가 열리면 1 이, 6·7 이 열리면 0·2 가 그 길의 뒷부분이 됨 */
var RP=[
 [[-4,-35],[-4,-26],[4,-26],[4,-18],[-4,-18],[-4,-2],[4,-2],[4,3.33],[0,3.33],[0,9]],
 [[-23,-18],[-12,-18],[-12,-10],[12,-10],[12,-2],[4,-2],[4,3.33],[0,3.33],[0,9]],
 [[20,-35],[20,-26],[12,-26],[12,-18],[4,-18],[4,3.33],[0,3.33],[0,9]],
 [[41.5,-18],[28,-18],[28,-10],[20,-10],[20,-2],[4,-2],[4,3.33],[0,3.33],[0,9]],
 [[-41.5,-26],[-28,-26],[-28,-18],[-12,-18],[-12,-10],[12,-10],[12,-2],[4,-2],[4,3.33],[0,3.33],[0,9]],
 [[-41.5,-2],[-20,-2],[-20,-10],[12,-10],[12,-2],[4,-2],[4,3.33],[0,3.33],[0,9]],
 [[4,-61],[4,-50],[-12,-50],[-12,-42],[-4,-42],[-4,-26],[4,-26],[4,-18],[-4,-18],[-4,-2],[4,-2],[4,3.33],[0,3.33],[0,9]],
 [[20,-61],[20,-50],[12,-50],[12,-42],[20,-42],[20,-26],[12,-26],[12,-18],[4,-18],[4,3.33],[0,3.33],[0,9]]
],RL=[0,0,0,1,2,2,3,3],NE=RP.length;
/* 격자 갈림길(사용자 2026-12-27: 몹이 올 길을 격자로 더 깔고, 몹은 정해진 루트로만 옴). 입구마다 둘씩 더: [입구, 옛 길의 앞 몇 점을 그대로 쓰나, 그 뒤의 점들].
   길이는 원래 길과 같거나 비슷하게, 모두 8m 격자 위로만(칸 번호가 그대로라 저장된 판이 안 깨짐). 번호는 NE(입구 수)부터 */
var END=[[4,-2],[4,3.33],[0,3.33],[0,9]],ALT=[
 [0,2,[[-12,-26],[-12,-18],[-4,-18],[-4,-10],[4,-10]]],[0,2,[[12,-26],[12,-18],[12,-10],[4,-10]]],
 [1,3,[[-12,-2],[-4,-2],[-4,-10],[4,-10]]],[1,2,[[-12,-26],[-4,-26],[-4,-18],[-4,-10],[-4,-2]]],
 [2,3,[[4,-26],[4,-18],[4,-10]]],[2,4,[[12,-10],[12,-2]]],
 [3,4,[[12,-10],[12,-2]]],[3,4,[[12,-10],[4,-10]]],
 [4,4,[[-12,-10],[-12,-2],[-4,-2],[-4,-10],[4,-10]]],[4,4,[[-12,-26],[-4,-26],[-4,-18],[-4,-10],[-4,-2]]],
 [5,3,[[-12,-10],[-12,-18],[-4,-18],[-4,-10],[-4,-2]]],[5,3,[[-12,-10],[-12,-2],[-4,-2],[-4,-10],[4,-10]]],
 [6,6,[[-12,-26],[-12,-18],[-4,-18],[-4,-10],[4,-10]]],[6,6,[[12,-26],[12,-18],[12,-10],[4,-10]]],
 [7,7,[[4,-26],[4,-18],[4,-10]]],[7,8,[[12,-10],[12,-2]]]
],EN=RP.map(function(P,i){return i;});
ALT.forEach(function(a){RP.push(RP[a[0]].slice(0,a[1]).concat(a[2],END));RL.push(RL[a[0]]);EN.push(a[0]);});
var NR=RP.length,PACE=1.45;                                        /* 길이 길어진 만큼 방어 때 몹 걸음을 빠르게 */
function rnOf(w){return w<3?1:w<5?2:3;}
var RN=["가운데 길","왼쪽 길","오른쪽 길","동쪽 길","서쪽 윗길","서쪽 아랫길","북쪽 길","북동쪽 길"];ALT.forEach(function(a){RN.push(RN[a[0]]);});
/* w 웨이브에 열려 있는 입구 */
function opens(w){return w<21?[0,1,2].slice(0,rnOf(w)):w<41?[0,1,2,3]:w<61?[0,2,3,4,5]:[3,4,5,6,7];}
/* 그 가운데 이번 웨이브에 몹이 오는 길: 셋까지. 새 땅이 열린 웨이브에는 새 길을 꼭 넣음 */
function gates(seed,w){var A=opens(w);if(A.length<=3)return A;var R=rng(seed*53+w*6007),o=[],l=landNo(w);rnd(R);if(LANDS[l].w===w)o=A.filter(function(r){return RL[r]===l;});A=A.filter(function(r){return o.indexOf(r)<0;});while(o.length<3)o.push(A.splice(Math.floor(rnd(R)*A.length),1)[0]);return o;}
/* 입구 e 로 들어온 몹이 이번 웨이브에 걷는 루트. 처음 다섯 웨이브는 원래 길, 그 뒤로는 공격을 마칠 때마다(5웨이브마다) 바뀌고 다섯 웨이브 동안 그대로 */
function rtOf(seed,w,e){var n=Math.floor((w-1)/5),V=[],k=0,i;if(n<1)return e;EN.forEach(function(q,r){if(q===e)V.push(r);});for(i=1;i<=n;i++)k=(k+1+Math.floor(rnd(rng(seed*97+i*3301+e*577))*(V.length-1)))%V.length;return V[k];}
/* 지난 웨이브와 견주어 몹이 걷는 길이 바뀐 웨이브인가 */
function turned(seed,w){return w>1&&gates(seed,w).some(function(e){return opens(w-1).indexOf(e)>=0&&rtOf(seed,w,e)!==rtOf(seed,w-1,e);});}
function lanes(seed,w){return gates(seed,w).map(function(e){return rtOf(seed,w,e);});}
/* w 웨이브에 땅에 그려진 길 모두 */
function ways(w){var A=opens(w);return RP.map(function(P,r){return r;}).filter(function(r){return A.indexOf(EN[r])>=0;});}
function landNo(w){var l=0;LANDS.forEach(function(q,i){if(w>=q.w)l=i;});return l;}
function curve(P,c){                               /* 모서리만 둥글린 길, 0.4m 마다. c: 모서리 둥글기 */
  var a=[],i,j,q=[P[0].slice()];
  for(i=1;i<P.length-1;i++){var A=P[i-1],B=P[i],D=P[i+1],la=Math.hypot(B[0]-A[0],B[1]-A[1]),lb=Math.hypot(D[0]-B[0],D[1]-B[1]),k=Math.min(c||0,la/2,lb/2);
    if(!k){q.push(B.slice());continue;}
    var s0=[B[0]+(A[0]-B[0])/la*k,B[1]+(A[1]-B[1])/la*k],s1=[B[0]+(D[0]-B[0])/lb*k,B[1]+(D[1]-B[1])/lb*k];
    for(j=0;j<=8;j++){var t=j/8,u=1-t;q.push([u*u*s0[0]+2*u*t*B[0]+t*t*s1[0],u*u*s0[1]+2*u*t*B[1]+t*t*s1[1]]);}}
  q.push(P[P.length-1].slice());
  var L=0,st=.4,next=0;
  for(i=0;i<q.length-1;i++){var dx=q[i+1][0]-q[i][0],dz=q[i+1][1]-q[i][1],d=Math.hypot(dx,dz);if(!d)continue;
    while(next<=L+d){var f=(next-L)/d;a.push([q[i][0]+dx*f,q[i][1]+dz*f]);next+=st;}L+=d;}
  a.push(P[P.length-1].slice());a.push(P[P.length-1].slice());
  return {p:a,st:st,L:L};
}
var RT=RP.map(function(P){return curve(P,1.9);}).concat(RP.map(function(P){return curve([P[0],[P[0][0]*.5+GATE.x*.5,P[0][1]*.5+GATE.z*.5],[0,9]]);}));   /* NR 번부터: 나는 몹의 곧은 길 */
/* 새 땅은 미끄러운 내리막: 처음 nx 만큼은 두 배로 빨리 지나감 */
var SLIP=2;RT.forEach(function(R){var q=LANDS[0].rect,n=0;while(n<R.p.length&&(R.p[n][0]<q[0]-2||R.p[n][0]>q[1]+2||R.p[n][1]<q[2]-3))n++;R.nx=n*R.st;});
function pos(r,s){var R=RT[r],q=Math.max(0,Math.min(s,R.L-.01))/R.st,i=Math.floor(q),f=q-i,a=R.p[i],b=R.p[Math.min(i+1,R.p.length-1)],dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz)||1;return {x:a[0]+dx*f,z:a[1]+dz*f,dx:dx/d,dz:dz/d};}
/* 자리: 길이 아닌 땅의 모든 칸과, 길 위의 칸(road: 막는 동물·장치만). 길가에 걸쳐 어중간한 칸, 성문 앞, 한가운데 넷(큰 전설 자리)은 비움.
   길 위 칸은 지나는 길마다의 위치 rs=[[길, s]…] 를 가짐. 저장된 판의 자리 번호가 바뀌지 않게 새 땅의 칸은 맨 뒤에 붙임 */
var SPOT=[];
LANDS.forEach(function(ld,li){if(!ld.rect)return;var q=ld.rect,i,j;
  for(j=-14;j<16;j++)for(i=-16;i<20;i++){var x=-4+i*CELL,z=-26+j*CELL,d=1e9;if(x<q[0]||x>q[1]||z<q[2]||z>q[3]||Math.abs(x)<2&&z>3.4||Math.abs(x)<2.6&&z>-16.6&&z<-11.4)continue;
    var dl=li;RP.forEach(function(P,r){if(RL[r]>li)return;for(var a=1;a<P.length;a++)d=Math.min(d,segD({x:P[a-1][0],z:P[a-1][1]},{x:P[a][0],z:P[a][1]},x,z));});
    /* 나중에 길이 날 칸: 그 땅이 열릴 때까지 비워 둠(ld 를 뒤 땅으로) */
    if(d>1.4)RP.forEach(function(P,r){if(RL[r]<=li||d<.1)return;for(var a=1;a<P.length;a++)if(segD({x:P[a-1][0],z:P[a-1][1]},{x:P[a][0],z:P[a][1]},x,z)<.1){d=0;dl=RL[r];}});
    if(d>.1&&d<1.4)continue;var o={i:SPOT.length,x:+x.toFixed(3),z:+z.toFixed(3),ld:dl};
    if(d<=.1){o.road=1;o.rs=[];RT.slice(0,NR).forEach(function(R,r){var b=0,bd=1e9;R.p.forEach(function(p,n){var e=Math.hypot(p[0]-x,p[1]-z);if(e<bd){bd=e;b=n;}});if(bd<1.1)o.rs.push([r,b*R.st]);});
      var p=pos(o.rs[0][0],o.rs[0][1]),sd=-1;o.r=o.rs[0][0];o.s=o.rs[0][1];o.dx=p.dx;o.dz=p.dz;
      /* 길가 장치가 설 쪽: 다른 길에서 먼 쪽 */
      [-1,1].forEach(function(k){var X=x-p.dz*1.3*k,Z=z+p.dx*1.3*k,m=1e9;RT.slice(0,NR).forEach(function(R){R.p.forEach(function(a){m=Math.min(m,Math.hypot(a[0]-X,a[1]-Z));});});if(m>sd+.05){sd=m;o.ex=X;o.ez=Z;}});}
    SPOT.push(o);}});
/* 한가운데 큰 자리(네 칸 몫): 번호는 -1 이라 목록을 돌 때는 나오지 않음 */
var MID=-1;SPOT[MID]={i:MID,x:0,z:-14,ld:0,mid:1};
function openSp(S,sp){return !!sp&&S.w>=LANDS[sp.ld].w;}
/* 놓을 수 없는 까닭: occ 이미 있음, road 길목에는 막는 것만, land 이 장치는 길목에만, near 막는 것끼리 너무 가까움, cap 마릿수가 참, dev 장치가 참. id: 이미 놓인 것을 옮길 때 */
var BLKD=CELL*1.9;
/* 곧은 길 두 칸: nx 는 몹이 가는 쪽의 다음 칸. 두 칸을 지나는 길이 모두 같은 쪽으로 곧을 때만(굽이·갈림길 빼고) */
SPOT.forEach(function(a){if(!a.road)return;function dirs(o){return o.rs.every(function(q){return [-.7,0,.7].every(function(e){var p=pos(q[0],q[1]+e);return p.dx*o.dx+p.dz*o.dz>.94;});});}
  if(!dirs(a))return;SPOT.forEach(function(b){if(b!==a&&b.road&&Math.hypot(b.x-a.x-a.dx*CELL,b.z-a.z-a.dz*CELL)<.2&&a.dx*b.dx+a.dz*b.dz>.97&&dirs(b)&&a.rs.map(function(q){return q[0];}).join()===b.rs.map(function(q){return q[0];}).join()){a.nx=b.i;b.pv=a.i;}});});
function at_(q,i){return q.sp===i||q.s2===i||!!q.mg&&q.mg.o.os===i;}   /* os: 다른 칸에서 합치는 중인 타워가 돌아올 자리 */
/* i 를 품는 두 칸 [앞, 뒤]. 없으면 null */
function pair(S,i,id){function ok(a,b){return a!=null&&b!=null&&openSp(S,SPOT[a])&&openSp(S,SPOT[b])&&!S.T.some(function(q){return q.id!==id&&(at_(q,a)||at_(q,b));});}var o=SPOT[i];return !o||!o.road?null:ok(i,o.nx)?[i,o.nx]:ok(o.pv,i)?[o.pv,i]:null;}
/* 함정을 i 에 앉힘(두 칸이면 가운데에) */
function sit(S,t,i){var q;if(TK[t.k].span){q=pair(S,i,t.id);t.sp=q[0];t.s2=q[1];t.x=(SPOT[q[0]].x+SPOT[q[1]].x)/2;t.z=(SPOT[q[0]].z+SPOT[q[1]].z)/2;}else{q=seat(t.k,SPOT[i]);t.sp=i;delete t.s2;t.x=q.x;t.z=q.z;}}
function placeNo(S,k,i,id,v){
  var sp=SPOT[i],K=TK[k],me=id&&byId(S.T,id);if(me)v=me.v;var rd=roadOf(k,v),cp=v&&UN[v]?rd:K.cap;if(!sp||!K||!openSp(S,sp))return "no";if(!!sp.mid!==!!(v&&UN[v]&&UN[v].big))return sp.mid?"no":"mid";if(sp.road&&!rd)return "road";if(!sp.road&&rd===1)return "land";
  if(S.T.some(function(q){return at_(q,i)&&q.id!==id;})||(S.bq||[]).some(function(q){return q.sp===i;}))return "occ";
  if(K.span&&!pair(S,i,id))return "two";
  if(!id&&(K.dev?devs(S)>=capD(S):heads(S)>=capU(S)))return K.dev?"dev":"cap";
  if(sp.road&&cp&&S.T.some(function(q){return q.id!==id&&(TK[q.k].cap||0)&&SPOT[q.sp].road&&Math.hypot(SPOT[q.sp].x-sp.x,SPOT[q.sp].z-sp.z)<BLKD;}))return "near";
  return "";
}
function seat(k,sp){return TK[k].edge&&sp.road?{x:sp.ex,z:sp.ez}:{x:sp.x,z:sp.z};}
/* ───── 난수·작은 도구 ───── */
function rnd(S){var t=S.r=(S.r+0x6D2B79F5)|0;t=Math.imul(t^t>>>15,1|t);t^=t+Math.imul(t^t>>>7,61|t);return ((t^t>>>14)>>>0)/4294967296;}
function rng(seed){return {r:seed|0};}
function dist(a,b){return Math.hypot(a.x-b.x,a.z-b.z);}
function gap(a,b){return Math.max(0,dist(a,b)-(b.b?BK[b.k].rad:0));}
var ev=[];
function E(o){if(ev.length<600)ev.push(o);}
/* 방어 중에 산 함정(S.bq): BLDT 초 뒤에 섬. 그때 몹이 그 칸에 있으면 지나갈 때까지 기다림. 웨이브가 끝나면 남은 것은 바로 섬 */
var BLDT=2.5,BLDR=1.6;
function nearMob(S,p){return !!p&&S.M.some(function(m){return m.hp>0&&!(MK[m.k].fly&&!(m.gr>0))&&Math.hypot(m.x-p.x,m.z-p.z)<BLDR*CELL;});}
function bqStep(S,all){var L=S.bq;if(!L||!L.length)return;S.bq=L.filter(function(b){b.t-=DT;var p=SPOT[b.sp];if(!all&&(b.t>0||nearMob(S,p)))return true;var t=born(S,b.k,"",b.sp,b.pa);t.fr=0;fresh(S,t);E({e:"bqx",id:t.id,x:p.x,z:p.z});return false;});}
function byId(L,id){for(var i=0;i<L.length;i++)if(L[i].id===id)return L[i];return null;}

/* ───── 새 판 ───── */
function newRun(seed,hero,ch){
  var S={v:2,nr:NR,seed:seed|0,r:seed|0,w:1,money:460,ph:"place",sup:{a:0,s:0,r:0},vs:[],gate:GATEHP,base:BASEHP,T:[],M:[],P:[],Z:[],Q:[],t:0,nid:1,
    h:{an:hero&&hero.an||"fox",wp:hero&&hero.wp||"ball",x:0,z:4,tx:0,tz:4,cd:0,f:Math.PI},st:{kill:0,built:0,spent:0,best:0},off:null,play:0,
    own:hero&&hero.own?hero.own.slice():["ball"],hist:[],cb:hero&&hero.cb?hero.cb.slice():[],rc:hero&&hero.rc?hero.rc.slice():[],tc:hero&&hero.tc?hero.tc.slice():[],dw:0,hd:null,cbn:0,bn:[],pt:0,sw:0};
  if(S.own.indexOf(S.h.wp)<0)S.h.wp="ball";
  if(CHM[ch]){S.ch=ch;S.money=CHM[ch].m0||S.money;}
  prepWave(S);return S;
}
/* 웨이브 구성: 새 몹은 웨이브마다 하나씩, 여덟째부터 대장. 같은 판(seed)이면 늘 같음 */
/* 특성 카드가 쌓이는 뒤쪽 웨이브는 그만큼 더 단단하게 */
function late(w){return 1+Math.max(0,w-9)*.018;}
/* 새 타워가 열리는 웨이브는 그 타워가 빛나게 짬: k 타워, m 많이 나올 몹, sh 몹 예산에서 차지하는 몫, x 그 몹을 덤으로 더 내보내는 배수, ar 갑옷·heal 치유·sp 빠르기 배수(그 타워가 없으면 까다롭게) */
var SPOTW={2:{k:"beav",m:"hare",sh:.7,x:1.8},4:{k:"deer",m:"golem",sh:.62,x:1.6,ar:2.4},6:{k:"alp",m:"spirit",sh:.5,x:2,heal:2.5},8:{k:"racc",m:"hare",sh:.55,x:1.4,sp:1.3},9:{k:"ott",m:"owl",sh:.5,x:1.25}};
/* 한 판은 FIN 웨이브까지, 그 뒤는 무한 모드. NMAX 한 웨이브 마릿수, ELH 정예 체력 배수, ELD 정예 피해 배수, BSH 보스가 차지하는 체력 몫.
   HPC.h 는 20웨이브 몹 체력의 합, g 는 100웨이브까지 몇 배가 되나, d 는 10~20웨이브에서 한 웨이브마다 덜어 내는 몫(수가 줄고 단단해진 만큼), e 는 무한 모드에서 한 웨이브에 느는 몫 */
var FIN=100,NMAX=60,ELH=4,ELD=1.6,BSH=.19,HPC={h:35500,g:15,e:.035,d:.042};
/* 16웨이브에서 갑자기 단단해지던 곳을 여러 웨이브에 나눠 오르게 함(미리보기 73) */
var HPS={16:.74,17:.8,18:.86,19:.9,20:.94};
function hpOf(w){return HPC.h*Math.pow(HPC.g,(Math.min(w,FIN)-20)/80)*Math.pow(1+HPC.e,Math.max(0,w-FIN));}
var DEFT=22,DEFH=.85;   /* 몰려나오는 만큼 몹 체력은 조금 낮춤 */
var MIDL={};
function midLen(r){if(MIDL[r]!=null)return MIDL[r];var q=SPOT[MID],i=r+NR,n=0,s,p;for(s=0;RT[i]&&s<RT[i].L;s+=.5){p=pos(i,s);if(Math.hypot(p.x-q.x,p.z-q.z)<13)n++;}return MIDL[r]=n;}
function waveOf(seed,w){
  var R=rng(seed*31+w*7919),L=[],bw=Math.min(w,20),bud=95+46*(bw-1)+4.2*(bw-1)*(bw-1),open=ORDER.slice(0,Math.min(w,8)),fresh=w<=8?ORDER[w-1]:null,rl=lanes(seed,w),rn=rl.length,i,k;
  var hm=(1+.05*(w-1)+.0085*(w-1)*(w-1))*late(w)*(1+GR.d*(w-1))*(w>2?DEFH:1),G=[];
  var bs=bossOf(seed,w),sw=SPOTW[w];if(bs)bud*=.65;
  if(w>=8&&w%4===0&&!bs){var ny=1+Math.floor((w-8)/8);G.push({k:"yeti",n:ny});bud-=ny*MK.yeti.c*.75;}
  if(fresh&&fresh!=="yeti"){var nf=Math.max(fresh==="hare"?12:fresh==="imp"?9:2,Math.round(bud*(sw?sw.sh:.42)/MK[fresh].c));G.push({k:fresh,n:sw?Math.round(nf*sw.x):nf});bud-=nf*MK[fresh].c;}
  if(sw&&sw.m!==fresh){var ns=Math.round(bud*sw.sh/MK[sw.m].c);G.push({k:sw.m,n:Math.round(ns*sw.x)});bud-=ns*MK[sw.m].c;}
  var pool=open.filter(function(q){return q!=="yeti"&&q!==fresh&&!(sw&&q===sw.m);}),kinds=[];
  for(i=0;i<Math.min(pool.length,w<4?1:w<7?2:3);i++){k=pool[Math.floor(rnd(R)*pool.length)];if(kinds.indexOf(k)<0)kinds.push(k);}
  if(bud>0&&w>1&&kinds.indexOf("imp")<0&&fresh!=="imp")kinds.push("imp");
  kinds.forEach(function(q,j){var part=bud*(j===kinds.length-1?1:.3+rnd(R)*.35),n=Math.max(1,Math.round(part/MK[q].c));if(part<=0)return;G.push({k:q,n:n});bud-=n*MK[q].c;});
  /* 변종: 처음 나오는 웨이브에는 꼭, 그 뒤로는 바탕 몹 묶음의 절반을 바꿈 */
  if(!bs)VAR.forEach(function(v){var K=MK[v],g=G.filter(function(q){return q.k===K.of;})[0],b=95+46*(bw-1)+4.2*(bw-1)*(bw-1);
    if(w===K.w){var n=Math.max(2,Math.round(b*.2/K.c));if(g)g.n=Math.max(1,Math.round(g.n-n*K.c/MK[K.of].c));G.push({k:v,n:n});}
    else if(w>K.w&&g){var m=Math.round(g.n*.5*MK[K.of].c/K.c);if(m>0){g.n=Math.max(1,Math.round(g.n*.5));G.push({k:v,n:m});}}});
  /* 새 얼음 몹: 처음에는 서리꼬마하고만, 그 뒤로는 섞여서. 수는 그대로 두고(fx) 체력은 웨이브의 합 안에서 나눔 */
  if(!bs&&ICE.length&&w>20&&w<=FIN+60&&!hellW(w)){var nw=ICE.filter(function(k){return MK[k].w===w;})[0],A_=ICE.filter(function(k){return MK[k].w<w;}),PI=[],R2=rng(seed*67+w*4801),ex=null;
    if(nw){G=[{k:"imp",n:60}];PI=[nw];}
    else if(A_.length&&rnd(R2)<(w<57?.6:w<81?.75:.9)){
      if(w>=81){A_=A_.slice();while(PI.length<3&&A_.length)PI.push(A_.splice(Math.floor(rnd(R2)*A_.length),1)[0]);}
      else if(w>=57){var pp=ICP.filter(function(p){return A_.indexOf(p[0])>=0&&(ICEL.indexOf(p[1])<0||A_.indexOf(p[1])>=0);}),pr=pp[Math.floor(rnd(R2)*pp.length)];if(pr)pr.forEach(function(k){if(ICEL.indexOf(k)>=0)PI.push(k);else ex=k;});}
      else PI=[A_[Math.floor(rnd(R2)*A_.length)]];}
    if(ex&&!G.some(function(g){return g.k===ex;}))G.push({k:ex,n:Math.max(4,Math.round(G.reduce(function(a,g){return a+g.n;},0)*.12))});
    PI.forEach(function(k){var K=MK[k],n=nw?K.n0:Math.round(K.n0+(K.n1-K.n0)*Math.min(1,(w-K.w)/(100-K.w)));G.push({k:k,n:n,fx:1});});}
  if(hellW(w))G=hellG(seed,w,bs);
  /* 100웨이브까지의 곡선: 한 웨이브에 NMAX 마리까지만 오고, 넘치는 몫은 정예(체력 ELH 배)와 몹 하나하나의 체력으로 옮김. 20웨이브 뒤의 체력 합은 hpOf 를 따름 */
  var sumN=0,sumH=0,sumB=0,dq=1,bm=1,el=0;var fxn=0;G.forEach(function(g){if(g.fx)fxn+=g.n;sumN+=g.n;sumH+=g.n*MK[g.k].hp;sumB+=g.n*MK[g.k].b;});
  if(w>=10&&w<=20)hm*=1-(w-9)*HPC.d;hm*=HPS[w]||1;
  if(w>=10&&(w>20||sumN>NMAX)){
    var T0=w>20?hpOf(w)*(bs?bs.k==="gloom"?GL.army:1-(GNP[bs.k]?.2:bs.k==="chal"?HLP.chal.sh:BSH):1):sumH*hm,nm=Math.min(bs&&bs.k==="gloom"?48:NMAX,w>20?46+(w-20)*.18:NMAX),B0=w>20?975+105*(w-20):sumB,n1=0,h1=0,b1=0;
    G.forEach(function(g){if(!g.fx)g.n=Math.max(1,Math.floor(g.n*(nm-fxn)/Math.max(1,sumN-fxn)));n1+=g.n;h1+=g.n*MK[g.k].hp;b1+=g.n*MK[g.k].b;});
    el=Math.round(n1*(w>20?.1+Math.min(1,(w-20)/80)*.12:.08));var ek=G.filter(function(g){return g.k!=="yeti"&&!MK[g.k].ne&&(!g.fx||w>60&&g.k!=="clump");}).sort(function(a,b){return MK[b.k].hp-MK[a.k].hp;});
    ek.forEach(function(g){g.e=0;});for(i=0;i<el&&ek.length;i++){var gg=ek[i%ek.length];if(gg.e<gg.n){gg.e++;h1+=MK[gg.k].hp*(ELH-1);b1+=MK[gg.k].b*2;}}
    hm=T0/h1;bm=B0/b1;dq=Math.sqrt(Math.max(1,sumN/n1));
  }
  hm*=ramp(KHP,w);
  /* 묶음으로 나눠 길을 정하고 차례로 내보냄 */
  var Q=[],sum=[],grp=[],xl=-1;
  G.forEach(function(g){var pack=MK[g.k].pack||(mbase(g.k)==="imp"?5:g.k==="yeti"?1:3),n=g.n;while(n>0){var m=Math.min(n,pack);grp.push({k:g.k,n:m,e:0,r:rl[g.k==="yeti"?0:Math.floor(rnd(R)*rn)]});n-=m;}var my=grp.filter(function(q){return q.k===g.k;});for(i=0;i<(g.e||0);i++)my[i%my.length].e++;});   /* 정예는 묶음마다 고르게, 묶음 맨 앞에 */
  if(w===3||w===5)grp.forEach(function(g,j){if(j%2)g.r=rn-1;});
  for(i=grp.length-1;i>0;i--){var j=Math.floor(rnd(R)*(i+1)),t=grp[i];grp[i]=grp[j];grp[j]=t;}
  grp.sort(function(a,b){return (a.k==="yeti")-(b.k==="yeti");});
  var span=26+Math.min(26,w*2),T=1;
  grp.forEach(function(g,gi){var sp={hare:.22,imp:.65,golem:2.2,yeti:3}[MK[g.k].n0&&g.k!=="clump"?"":mbase(g.k)]||1.1;
    for(var a=0;a<g.n;a++){var q={t:+(T+a*sp).toFixed(2),k:g.k,r:g.r};if(a<g.e){q.e=1;q.hx=ELH;}Q.push(q);}
    T+=span/grp.length*(.8+rnd(R)*.4);
    var s=null;sum.forEach(function(x){if(x.k===g.k&&x.r===g.r)s=x;});if(s){s.n+=g.n;s.e+=g.e;}else sum.push({k:g.k,r:g.r,n:g.n,e:g.e});});
  Q.sort(function(a,b){return a.t-b.t;});if(w===8)Q.forEach(function(q){if(q.k==="yeti")q.hx=.8;});   /* 처음 만나는 설인 대장은 조금 약하게 */
  var qe=Q.length?Q[Q.length-1].t:0,qf=qe>DEFT?DEFT/qe:1;if(qf<1)Q.forEach(function(q){q.t=+(q.t*qf).toFixed(2);});   /* 마지막 몹이 DEFT 초 안에 나오게 줄임 */
  if(bs&&(bs.k==="bowl"||bs.k==="weas")&&w>20)rl=rl.slice().sort(function(a,b){return midLen(b)-midLen(a);});   /* 부엉이 대장은 중앙의 큰 유닛이 닿는 하늘길로 옴(미리보기 85) */
  if(bs&&bs.k==="gloom"){   /* 군대는 세 번에 나눠 오고, 몸은 두 손 뒤에 북쪽 길로(gloomStep) */
    var gn=Q.length;Q.forEach(function(q,i){var g=Math.floor(i*3/gn);q.t=+(q.t*.8+g*(DEFT*.2+4)+g*2).toFixed(2);});var gr=rl[0];rl.forEach(function(r){if(RL[r]===3&&(RL[gr]!==3||RT[r].L>RT[gr].L))gr=r;});sum.push({k:"gloom",r:gr,n:1,e:0});
  }else if(bs&&GNP[bs.k])xl=genWave(seed,w,bs.k,Q,sum,rl,hm);
  else if(bs&&MK[bs.k].hl)hellBossQ(seed,w,bs,Q,sum,rl,hm);
  else if(bs){var bt=+((Q.length?Q[Q.length-1].t:0)+5).toFixed(2);Q.push({t:bt,k:bs.k,r:rl[0],x:bs.x,hx:w>20?+(hpOf(w)*BSH/(MK[bs.k].hp*hm)).toFixed(3):1});sum.push({k:bs.k,r:rl[0],n:1,e:0});if(bs.x==="esc")for(i=0;i<10;i++)Q.push({t:+(bt+.3+i*.35).toFixed(2),k:"imp",r:rl[0]});}
  return {Q:Q,sum:sum,hm:hm,dm:(1+.05*(w-1))*dq,bm:bm,rl:rl,el:el,boss:bs,xl:xl};
}
/* 지옥의 한 웨이브. 처음 나오는 몹은 구멍탄하고만, 그 뒤로는 둘이나 셋을 섞음. 수는 비율이고, 마릿수와 체력은 waveOf 가 맞춤 */
var HLW={flea:102,crab:104,bat:106,kett:107},HLN={flea:20,crab:9,bat:11,kett:3};
function hellG(seed,w,bs){
  var R=rng(seed*71+w*5501),A=[],G=[],nw="",n=60,k;
  Object.keys(HLW).forEach(function(k){if(HLW[k]===w)nw=k;else if(HLW[k]<w)A.push(k);});
  if(nw)G.push({k:nw,n:HLN[nw]});
  else for(var i=0,m=bs?Math.min(2,A.length):Math.min(A.length,w<111?2:3);i<m;i++){k=A.splice(Math.floor(rnd(R)*A.length),1)[0];if(bs&&bs.k==="xkett"&&k==="kett")continue;G.push({k:k,n:Math.max(2,Math.round(HLN[k]*(.8+rnd(R)*.5+Math.min(.5,(w-101)*.012))))});}
  G.forEach(function(g){n-=g.n;});G.unshift({k:"briq",n:Math.max(18,n)});return G;}
/* 이름 있는 정예는 맨 마지막에, 칼리베아는 몹 사이에 섞여 와서 두드릴 몹이 곁에 있게 */
function hellBossQ(seed,w,bs,Q,sum,rl,hm){
  var e=Q.length?Q[Q.length-1].t:0,K=MK[bs.k],ch=bs.k==="chal",tw=bs.k==="xkett",t=+(ch?e*HLP.chal.at+2:e+4).toFixed(2),i,n=tw?2:1;
  for(i=0;i<n;i++){var r_=rl[i%rl.length];Q.push({t:+(t+i*1.5).toFixed(2),k:bs.k,r:r_,x:bs.x,hx:+(hpOf(w)*(ch?HLP.chal.sh:BSH)/n/(K.hp*hm)).toFixed(3)});sum.push({k:bs.k,r:r_,n:1,e:0});}
  if(ch||bs.x==="hesc"){var m=(ch?6:0)+(bs.x==="hesc"?10:0),s=null;for(i=0;i<m;i++)Q.push({t:+(t+.4+i*.45).toFixed(2),k:"briq",r:rl[0]});sum.forEach(function(x){if(x.k==="briq"&&x.r===rl[0])s=x;});if(s)s.n+=m;else sum.push({k:"briq",r:rl[0],n:m,e:0});}
  Q.sort(function(a,b){return a.t-b.t;});}
/* 용암 넘침: 웨이브마다 정해진 한 곳(길 옆 땅 네 칸). 타워가 가장 많이 서는 가운데 땅에서만 고름. 준비 화면과 싸움이 같은 답을 씀 */
var LVC={};
function lavaOf(seed,w){
  if(!hellW(w))return null;var key=seed+":"+w;if(LVC.k===key)return LVC.v;
  var R=rng(seed*73+w*977),ln=landNo(w),rl=lanes(seed,w),B=[],by={};
  SPOT.forEach(function(q){by[Math.round(q.x*10)+"_"+Math.round(q.z*10)]=q;});
  function at(x,z){for(var a=-1;a<2;a++)for(var b=-1;b<2;b++){var q=by[(Math.round(x*10)+a)+"_"+(Math.round(z*10)+b)];if(q)return q;}return null;}
  SPOT.forEach(function(q){if(q.road||q.ld||q.z>5)return;var c=[q,at(q.x+CELL,q.z),at(q.x,q.z+CELL),at(q.x+CELL,q.z+CELL)];if(!c.every(function(o){return o&&!o.road&&o.ld<=ln;}))return;
    var x=q.x+CELL/2,z=q.z+CELL/2,d=1e9;rl.forEach(function(r){RT[r].p.forEach(function(p,i){if(i%4===0)d=Math.min(d,Math.hypot(p[0]-x,p[1]-z));});});
    if(d<4.6)B.push({x:+x.toFixed(2),z:+z.toFixed(2),c:c.map(function(o){return o.i;})});});
  LVC={k:key,v:null};if(!B.length)return null;var o=B[Math.floor(rnd(R)*B.length)];o.t=+(HLP.lava.at+rnd(R)*HLP.lava.rd).toFixed(1);return LVC.v=o;}
/* 싸우는 동안의 용암 S.lv: st 0 기다림, 1 부풂, 2 덮음, 3 검은 돌, 4 빠짐. n 식힌 횟수 */
function lavaStep(S){
  var L=S.lv,P=HLP.lava,o;if(!L){o=hellOf(S)&&lavaOf(S.seed,S.w);if(!o)return;L=S.lv={x:o.x,z:o.z,c:o.c.slice(),st:0,t:o.t,n:0};}
  if(L.st>2)return;L.t-=DT;
  if(L.st&&S.T.some(function(t){return (t.k==="steam"||t.k==="sluice"||t.k==="ice")&&!t.gone&&dist(t,L)<5.2;}))lavaCool(S,DT*(P.n/8));
  if(L.st>2||L.t>0)return;
  if(L.st===0){L.st=1;L.t=P.up;E({e:"lava",s:1,x:L.x,z:L.z,T:P.up});}
  else if(L.st===1){L.st=2;L.t=P.on;E({e:"lava",s:2,x:L.x,z:L.z,T:P.on});}
  else{L.st=4;S.h.cl=0;E({e:"lava",s:4,x:L.x,z:L.z});}}
function lavaCool(S,n){var L=S.lv;if(!L||L.st!==1&&L.st!==2)return;L.n+=n;if(L.n<HLP.lava.n)return;L.st=3;S.h.cl=0;S.st.cool=(S.st.cool||0)+1;E({e:"lava",s:3,x:L.x,z:L.z,b:S.w>=HLP.lava.w0?1:0});}
function onLava(S,t){return !!S.lv&&S.lv.st===2&&!TK[t.k].dev&&S.lv.c.indexOf(t.sp)>=0;}
function onStone(S,t){return !!S.lv&&S.lv.st===3&&S.w>=HLP.lava.w0&&S.lv.c.indexOf(t.sp)>=0;}
/* 장군 웨이브: 장군은 몹 사이에 섞여 오고, 스카라곤은 뒤쪽 몹을 두 묶음으로 남겨 길을 뚫을 때(q.hd) 내보냄. 뚫릴 수 있는 길을 돌려줌 */
function genWave(seed,w,k,Q,sum,rl,hm){
  var P=GNP[k],H=hpOf(w),e=Q.length?Q[Q.length-1].t:0,t=+(e*P.at+2).toFixed(2),i,n=Q.length,xl=-1;
  if(k==="weas")rl.forEach(function(r,j){Q.push({t:+(1+j*.4).toFixed(2),k:"reel",r:r,hx:+(H*P.line/(MK.reel.hp*hm)).toFixed(3)});sum.push({k:"reel",r:r,n:1,e:0});});
  if(k==="beet"){var A=opens(w).filter(function(e){return !rl.some(function(r){return EN[r]===e;});}).map(function(e){return rtOf(seed,w,e);}),h=Math.floor(n*P.hold);if(A.length)xl=A[Math.floor(rnd(rng(seed*41+w*337))*A.length)];
    for(i=n-h;i<n;i++){Q[i].hd=i<n-h/2?1:2;Q[i].t=9000+i;}}
  if(k==="moth")Q.forEach(function(q){q.t=+(q.t*1.35).toFixed(2);});
  Q.push({t:t,k:k,r:rl[0],hx:+(H*P.sh/(MK[k].hp*hm)).toFixed(3)});sum.push({k:k,r:rl[0],n:1,e:0});Q.sort(function(a,b){return a.t-b.t;});return xl;}
/* 남은 타워: 쓰러진 것도 다시 일어나 체력을 채움. 장치는 남은 체력·횟수가 이어짐 */
function stay(t){var o={};for(var q in t)if(q.charAt(0)!=="_")o[q]=t[q];if(!TK[t.k].dev||TK[t.k].g){o.hp=o.mh=1;delete o.op;delete o.fc;}else o.kp=1;o.dn=0;o.fr=0;o.fz=0;o.cd=.3;o.rz=0;delete o.go;delete o.mg;delete o.mb;delete o.ag;delete o.fre;delete o.ldr;if(o.stl||o.hug)o.zz=0;delete o.stl;delete o.hug;delete o.wnd;delete o.ov;return o;}
function refund(t){return Math.round((t.fr||0)+(t.paid-(t.fr||0))*SELL*(TK[t.k].dev?worn(t):1));}
/* 장치에 남은 몫(0~1): 벽은 체력, 덫은 횟수 */
function worn(t){if(!t.kp)return 1;var s=stat(null,t.k,t.u?"u":"");return s.use?t.n/s.use:t.k==="log"&&t.mh>0?Math.min(1,t.hp/t.mh):1;}
function isWall(k){return k==="log"||!!TK[k].wl;}
function fixCost(t){return TK[t.k].dev?Math.ceil(t.paid*(1-worn(t))*FIX/5)*5:0;}
/* 웨이브 사이 대기 시간(초). 첫 웨이브는 없음(null). 보스나 새 것이 열리는 웨이브 앞은 길게. 줄이는 것은 화면(game.js)이 함: 멈춤·창이 떠 있을 때는 안 줄어듦 */
var WAIT=30,WAITL=45;
function waitOf(S){if(S.w<2)return null;return bossOf(S.seed,S.w)||Object.keys(OPEN).some(function(k){return OPEN[k]===S.w;})?WAITL:WAIT;}
/* 바로 시작하면 남은 시간만큼 받는 골드 */
function early(S){return S.po||!(S.wt>1)?0:Math.round(S.wt*(.35+.01*Math.min(S.w,40)));}
/* 새로 난 길 위에 서 있던 타워는 가까운 빈 칸으로 */
function offRoad(S){
  S.T.forEach(function(t){var a=SPOT[t.sp],b=null,bd=1e9;if(!a||!a.road||(TK[t.k].dev?TK[t.k].road:roadOf(t.k,t.v)))return;SPOT.forEach(function(q){var d=Math.hypot(q.x-a.x,q.z-a.z);if(d<bd&&!q.road&&!placeNo(S,t.k,q.i,t.id)){bd=d;b=q;}});if(b){t.sp=b.i;t.x=b.x;t.z=b.z;}});
}
function prepWave(S){
  S.po=0;S.wt=waitOf(S);S.ph="place";S.T=(S.K||[]).map(stay);S.K=null;S.bq=[];S.M=[];S.P=[];S.Z=[];S.RB=[];S.MN=[];S.off=null;S.t=0;S.gate=GATEHP;S.hist=[];
  S.h.x=S.h.tx=0;S.h.z=S.h.tz=4;S.h.cd=0;heroUp(S);
  LANDS.forEach(function(l,i){if(i&&l.w===S.w)E({e:"land",i:i});});
  offRoad(S);
}
/* 그 자리에 설 수 없게 된 타워(길목에 서 있던 바다코끼리가 다른 병과가 된 때, 큰 전설)를 맞는 칸으로 */
function reseat(S,t){var a=SPOT[t.sp]||t,b=null,bd=1e9;if(t.v&&UN[t.v]&&UN[t.v].big){S.T.slice().forEach(function(q){if(q!==t&&q.sp===MID){S.T.splice(S.T.indexOf(q),1);if(!S.bn)S.bn=[];q=stay(q);S.bn.push(q);}});b=SPOT[MID];}
  else{if(SPOT[t.sp]&&!placeNo(S,t.k,t.sp,t.id))return true;b=freeBy(S,t.k,t.v,a,t.id);}
  if(!b)return false;t.sp=b.i;if(S.ph==="def")t.go=runWay(S,t,{x:b.x,z:b.z});else{t.x=b.x;t.z=b.z;}return true;}
function freeBy(S,k,v,a,id){var b=null,bd=1e9;SPOT.forEach(function(q){if(q.road)return;var d=Math.hypot(q.x-a.x,q.z-a.z);if(d<bd&&!placeNo(S,k,q.i,id||"x",v)){bd=d;b=q;}});return b;}
/* 완주한 뒤 무한 모드로 가지 않고 마침 */
function finish(S){if(!S.fin||S.w!==FIN+1||S.ph!=="place")return false;over(S,"fin");return true;}
/* 상대 진영: 그물 모양 갈림길(가로 3 × 세로 5, 휴대폰 세로 화면에 맞춘 좁고 긴 꼴)과 건물. 판 번호와 웨이브로 정해짐. 0 = 출발, 마지막 = 성채 앞 */
/* 상대 건물의 피해를 키우는 배수: 5웨이브 1.16, 20웨이브 1.76, 100웨이브 5.3. 전에는 봇이 공격을 모두 이기고 유닛 여덟 할이 남아 긴장이 없었음 */
function campX(w){return (1+.04*(Math.min(w,20)-1))*Math.pow(1.0138,Math.max(0,w-20));}
function campOf(seed,w){
  var R=rng(seed*17+w*104729),N=[{x:0,z:17}],Ed=[],i,j,cx=[-9.8,0,9.8],rz=[11.2,5,-1.2,-7.4,-13.6],B=[];
  for(i=0;i<5;i++)for(j=0;j<3;j++)N.push({x:cx[j]+(rnd(R)-.5)*2.4,z:rz[i]+(rnd(R)-.5)*1.1});
  var end=N.length;N.push({x:0,z:-19,end:1});
  function id(r,c){return 1+r*3+c;}
  function deg(n){return Ed.filter(function(e){return e[0]===n||e[1]===n;}).length;}
  Ed.push([0,id(0,0)],[0,id(0,1)],[0,id(0,2)],[id(4,0),end],[id(4,1),end],[id(4,2),end]);
  for(i=0;i<5;i++)for(j=0;j<3;j++){if(j<2)Ed.push([id(i,j),id(i,j+1)]);if(i<4)Ed.push([id(i,j),id(i+1,j)]);}
  /* 길 몇 개를 빼서 판마다 다르게: 막다른 곳이 없고 모든 갈림길이 이어져 있을 때만 */
  var cut=3+Math.floor(rnd(R)*3);
  for(var g=0;g<40&&cut>0;g++){var k=6+Math.floor(rnd(R)*(Ed.length-6)),e0=Ed[k];if(deg(e0[0])<3||deg(e0[1])<3)continue;Ed.splice(k,1);
    if(reach({N:N,E:Ed})===N.length)cut--;else Ed.splice(k,0,e0);}
  function free(x,z,m){for(var q=0;q<B.length;q++)if(Math.hypot(B[q].x-x,B[q].z-z)<m)return false;return Math.abs(x)<14.5&&z<13&&z>-20&&Math.hypot(x,z+25)>7.5;}
  function road(x,z,q){var m=1e9;Ed.forEach(function(e){if(e!==q)m=Math.min(m,segD(N[e[0]],N[e[1]],x,z));});return m;}
  var b=Math.min(w,20),hm=(.62+.1*(b-1)+.011*(b-1)*(b-1))*late(b)*(1+GR.o*(b-1)+GR.o2*(b-1)*(b-1))*(w>20?hpOf(w)/HPC.h*Math.pow(.8,(w-20)/80):1);
  B.push({k:"citadel",x:0,z:-25});
  /* 탑: 공격할 때마다 새 종류가 둘씩. 공격이 드문 만큼 한 번이 큼 */
  var oi=Math.ceil(w/OFFE),order=["spire","bolt","wall","nest","bell","cata","beacon"],av=Math.min(7,1+oi*2),kinds=order.slice(oi>1?av-2:0,av),n=Math.min(14,2+Math.floor(w*.8));if(oi>3)kinds=["nest","beacon"];
  while(kinds.length<n)kinds.push(order[Math.floor(rnd(R)*av)]);
  var nn=0,nb=0;kinds=kinds.filter(function(k){if(k==="nest"||k==="beacon"){nn++;return nn<=1+Math.floor(w/3);}if(k==="bell")return ++nb<=1+Math.floor(w/5);return true;});
  /* 목표물: 첫 공격 둘(창고, 우리), 그다음부터 제단과 화약고가 하나씩 더 */
  var no=Math.min(4,1+oi),op=OBJ.slice(0,no),ob=[];
  while(ob.length<no){var ok_=op.filter(function(q){return ob.indexOf(q)<0;});if(!ok_.length)ok_=["store"];ob.push(ok_[Math.floor(rnd(R)*ok_.length)]);}
  kinds.concat(ob).forEach(function(k){
    for(var t=0;t<120;t++){var e=Ed[Math.floor(rnd(R)*Ed.length)],a=N[e[0]],b=N[e[1]],f=.3+rnd(R)*.4,x=a.x+(b.x-a.x)*f,z=a.z+(b.z-a.z)*f,ang=Math.atan2(b.x-a.x,b.z-a.z);
      if(k==="wall"){if(e[0]===0||e[1]===end||Math.abs(a.z-b.z)<4.5||!free(x,z,4.2))continue;B.push({k:k,x:x,z:z,a:ang});return;}
      var sd=(rnd(R)<.5?-1:1)*(2.6+rnd(R)*.7);x+=Math.cos(ang)*sd;z-=Math.sin(ang)*sd;
      if(BK[k].obj&&Math.abs(x)<5&&t<60)continue;          /* 목표물은 되도록 곧은 길에서 벗어난 곳에 */
      if(k==="keg"&&t<80&&!B.some(function(q){return must(q)&&q.k!=="citadel"&&Math.hypot(q.x-x,q.z-z)<7.5;}))continue;
      if(!free(x,z,3.9)||road(x,z,e)<BK[k].rad+1.35)continue;B.push({k:k,x:x,z:z,a:0});return;}
  });
  B.forEach(function(b,i){b.id="b"+i;b.b=1;b.x=+b.x.toFixed(2);b.z=+b.z.toFixed(2);b.mh=b.hp=Math.round(BK[b.k].hp*hm);b.ar=BK[b.k].ar||0;b.cd=1.5+i*.23%1.5;b.a=+(b.a||0).toFixed(3);});
  N.forEach(function(q){q.x=+q.x.toFixed(2);q.z=+q.z.toFixed(2);});
  return {N:N,E:Ed,B:B,dm:(.62+.07*(b-1))*(1+GR.m*(b-1))*Math.pow(1.0125,w-b)*campX(w),hm:hm};
}
function segD(a,c,x,z){var dx=c.x-a.x,dz=c.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)));return Math.hypot(a.x+dx*t-x,a.z+dz*t-z);}
function reach(o){var seen=[0],i=0;while(i<seen.length){var c=seen[i++];o.E.forEach(function(e){var q=e[0]===c?e[1]:e[1]===c?e[0]:-1;if(q>=0&&seen.indexOf(q)<0)seen.push(q);});}return seen.length;}
/* ───── 찍은 곳을 차례로 지나는 길. 찍는 곳은 갈림길 번호이거나 건물 id(그 건물 앞을 지남) ───── */
function short(o,a,b){                              /* a → b 가장 짧은 길(갈림길 번호 줄). 빙벽이 선 길은 돌아감 */
  var D=[],P=[],Q=[],i,w=o.B.filter(function(q){return q.k==="wall"&&q.hp>0;});for(i=0;i<o.N.length;i++){D[i]=1e9;Q.push(i);}D[a]=0;
  while(Q.length){Q.sort(function(x,y){return D[x]-D[y];});var c=Q.shift();if(c===b||D[c]>=1e9)break;
    o.E.forEach(function(e){var q=e[0]===c?e[1]:e[1]===c?e[0]:-1;if(q<0||Q.indexOf(q)<0)return;var A=o.N[c],Z=o.N[q],l=D[c]+dist(A,Z)+(w.some(function(m){return segD(A,Z,m.x,m.z)<.6;})?14:0);if(l<D[q]-1e-6){D[q]=l;P[q]=c;}});}
  if(D[b]>=1e9)return null;var r=[b];while(r[0]!==a)r.unshift(P[r[0]]);return {p:r,l:D[b]};
}
function edgeOf(o,b){var m=1e9,r=null;o.E.forEach(function(e){var d=segD(o.N[e[0]],o.N[e[1]],b.x,b.z);if(d<m){m=d;r=e;}});return r;}
function route(o,pin){
  var P=[0],last=o.N.length-1;function add(q){if(q)P=P.concat(q.p.slice(1));}
  pin.forEach(function(q){var c=P[P.length-1];if(typeof q==="number"){add(short(o,c,q));return;}
    var b=byId(o.B,q);if(!b)return;var e=edgeOf(o,b),n=P.length;if(n>1&&(P[n-2]===e[0]&&c===e[1]||P[n-2]===e[1]&&c===e[0]))return;
    var A=short(o,c,e[0]),Z=short(o,c,e[1]);if(!A||!Z)return;if(A.l<=Z.l){add(A);P.push(e[1]);}else{add(Z);P.push(e[0]);}});
  if(P[P.length-1]!==last)add(short(o,P[P.length-1],last));
  return P;
}
function pinOk(o,q){if(typeof q==="number")return q>0&&q<o.N.length-1&&q%1===0;var b=byId(o.B,q);return !!b&&b.k!=="citadel";}
function pinAt(o,q){var b=typeof q==="number"?o.N[q]:byId(o.B,q);return {x:b.x,z:b.z};}
/* 갈 곳들: 땅은 길을 따라, 나는 우리 편(TK.fly, 앞으로 들어올 비행체)은 찍은 곳 사이를 곧게 */
function way(O,u){return TK[u.k].fly?O.pin[u.g].map(function(q){return pinAt(O,q);}).concat([O.N[O.N.length-1]]):O.path[u.g].map(function(i){return O.N[i];});}
function must(b){return !BK[b.k].obj;}               /* 이기려면 부숴야 하는 건물 */
function linked(off,a,b){return off.E.some(function(e){return e[0]===a&&e[1]===b||e[0]===b&&e[1]===a;});}
/* 길이 닿지 않는 건물(미리 보기) */
function uncovered(off){
  var used=[0,1].filter(function(g){return off.U.some(function(u){return u.g===g;});}).map(function(g){return off.path[g];});if(!used.length)used=[off.path[0]];
  return off.B.filter(function(b){return !used.some(function(p){for(var i=0;i<p.length-1;i++){var a=off.N[p[i]],c=off.N[p[i+1]],dx=c.x-a.x,dz=c.z-a.z,t=Math.max(0,Math.min(1,((b.x-a.x)*dx+(b.z-a.z)*dz)/(dx*dx+dz*dz)));if(Math.hypot(a.x+dx*t-b.x,a.z+dz*t-b.z)<(must(b)?ENG:OBJR))return true;}return false;});}).map(function(b){return b.id;});
}
var ENG=7,OBJR=4;                                        /* 길에서 이만큼 안에 있는 건물은 부수고 감. 목표물(OBJR)은 바로 옆을 지날 때만 */
function pathDone(off,g){var p=off.path[g];return off.N[p[p.length-1]].end===1;}

/* ───── 사람의 입력 ───── */
function costOf(k){return TK[k].cost;}
/* 되돌리기: 전투를 시작하기 전까지 한 일을 하나씩 무름. S.hist 는 [무엇, …되돌릴 값] 줄, 시작하면 비움 */
function log(S,h){if(S.ph!=="place"&&S.ph!=="plan")return;S.hist.push(h);if(S.hist.length>200)S.hist.shift();}
function undo(S){
  var h=S.hist.pop(),t;if(!h)return false;S.ud=null;
  switch(h[0]){
   case "place":t=byId(S.T,h[1]);if(t){if(h[3]){S.hd={k:t.k,paid:t.paid};if(t.v)S.hd.v=t.v;}else S.money+=t.paid;S.T.splice(S.T.indexOf(t),1);}break;
   case "move":t=byId(S.T,h[1]);if(t)sit(S,t,h[2]);break;
   case "sell":S.T.splice(h[2],0,h[1]);S.money-=h[4];break;
   case "sup":S.sup[h[1]]--;S.money+=h[2];break;
   case "snap":back(S,h[2]);break;
   case "fix":t=byId(S.T,h[1]);if(t){t.hp=h[2];t.n=h[3];S.money+=h[4];}break;
   case "trait":t=byId(S.T,h[1]);if(t)t.tr[h[2]]="";break;
   case "loon":t=byId(S.off.U,h[1]);if(t){S.off.U.splice(S.off.U.indexOf(t),1);S.money+=h[2];}break;
   case "arm":S.own.splice(S.own.indexOf(h[1]),1);S.money+=h[2];S.h.wp=h[3];break;
  }
  return h;
}
/* 합치기·뽑기처럼 여러 가지가 한꺼번에 바뀌는 일을 무르려고 남기는 것: 타워 차례와 바뀔 타워(ids)의 앞 모습 */
function snap(S,ids){function cp(x){return x==null?null:JSON.parse(JSON.stringify(x,function(k,v){return k.charAt(0)==="_"?undefined:v;}));}
  return {o:S.T.map(function(t){return t.id;}),c:S.T.filter(function(t){return ids.indexOf(t.id)>=0;}).map(cp),hd:cp(S.hd),m:S.money,bn:cp(S.bn||[]),sw:S.sw||0,vs:S.vs.length,bag:(S.bag||[]).slice(),bk:(S.bk||[]).slice(),dw:S.dw||0,pt:S.pt||0};}
function back(S,h){var M={};S.T.forEach(function(t){M[t.id]=t;});h.c.forEach(function(t){M[t.id]=t;});S.T=h.o.map(function(i){return M[i];}).filter(Boolean);S.hd=h.hd;S.money=h.m;S.bn=h.bn;S.sw=h.sw;S.vs.length=Math.min(S.vs.length,h.vs);S.bag=h.bag;S.bk=h.bk;S.dw=h.dw;S.pt=h.pt;}
/* 뽑기 주머니: 열린 종류를 하나씩 넣고 섞어 차례로 꺼냄(다 꺼내면 다시 채움). 새로 열린 종류는 맨 앞에.
   놓을 자리도 합칠 짝도 없는 것은 건너뛰고, 처음 둘은 때리는 타워, 돕는 타워는 때리는 타워가 셋 있을 때부터 */
function drawOf(S){
  var A=S.T.filter(function(t){return !TK[t.k].dev;}),hit=A.filter(function(t){return !/^(alp|ott|racc|wal)$/.test(t.k);}).length,O=TL.filter(function(k){return isOpen(S,k);}),B=(S.bag||[]).slice(),K=(S.bk||[]).slice(),R=rng(S.seed*61+(S.dw||0)*6367+977),i,j,q,n;
  function ok(k){return (A.length>0||A.length<capU(S))&&!(hit<2&&/^(alp|ott|racc|wal)$/.test(k))&&!(hit<3&&/^(alp|ott)$/.test(k));}
  rnd(R);O.forEach(function(k){if(K.indexOf(k)<0){K.push(k);if(S.w>1)B.unshift(k);}});
  /* 새 타워가 열린 웨이브의 첫 뽑기는 꼭 그 타워 */
  var sw=SPOTW[S.w];if(sw&&B[0]===sw.k&&(S.bk||[]).indexOf(sw.k)<0){S.bag=B.slice(1);S.bk=K;return sw.k;}
  for(n=0;n<2;n++){for(i=0;i<B.length;i++)if(ok(B[i])){q=B.splice(i,1)[0];S.bag=B;S.bk=K;return q;}
    q=O.slice();for(i=q.length-1;i>0;i--){j=Math.floor(rnd(R)*(i+1));var z=q[i];q[i]=q[j];q[j]=z;}B=B.concat(q);}
  return null;
}
/* 이번 뽑기의 등급. 새 타워가 열린 웨이브의 첫 뽑기는 꼭 그 타워 */
function drawG(S,h){var R=rng(S.seed*83+(S.dw||0)*7907+(h?31:0)+5),x,p=DR[h].p,sw=SPOTW[S.w];rnd(R);rnd(R);x=rnd(R);if(sw&&isOpen(S,sw.k)&&(S.bk||[]).indexOf(sw.k)<0||(S.dw||0)<2)return [0,R];
  return [(S.pt||0)>=PITY-1?2:x<p[2]?3:x<p[2]+p[1]?2:x<p[2]+p[1]+p[0]?1:0,R];}
/* 조합 책: 한 번 얻은 것(합치든 뽑든)은 재료가 보임. 얻은 것은 S.rc 에 열쇠로 남고 다음 판에도 이어짐 */
function learn(S,t){if(!t||!t.v||TK[t.k].dev)return;var q=keyOf(t);if(!S.rc)S.rc=[];if(S.rc.indexOf(q)>=0)return;S.rc.push(q);(S.nrc=S.nrc||[]).push(q);}
function drawIt(S,h){var g=drawG(S,h),R=g[1],L,q;g=g[0];
  if(!g){q=drawOf(S);return q?{k:q}:null;}
  if(g===1){L=TL.filter(function(k){return isOpen(S,k);});q=L[Math.floor(rnd(R)*L.length)];return {k:q,v:rnd(R)<.5?"a":"b"};}
  L=Object.keys(UN).filter(function(v){return UN[v].g===g&&(g===3||UN[v].q===2);});q=L[Math.floor(rnd(R)*L.length)];return {k:UN[q].k,v:q};}
function born(S,k,v,sp,pa){var q=seat(k,SPOT[sp]),t={id:"t"+S.nid++,k:k,sp:sp,x:q.x,z:q.z,paid:pa,fr:pa,cd:.3,f:0,hp:1,mh:1};if(v){t.v=v;t.b=0;t.tr=[];t.rr=[];}S.T.push(t);return t;}
function act(S,a){
  var t,i,u,sp;
  switch(a.t){
   case "place":                                     /* 방어 중에는 함정을 짓는 데 BLDT 초가 걸리고, 몹이 가까이 있는 칸에는 못 지음 */
    if(a.hand&&S.hd)a.k=S.hd.k;var hv=a.hand&&S.hd?S.hd.v||"":"";
    if(S.ph!=="place"&&S.ph!=="def"||!TK[a.k]||S.ph==="def"&&TK[a.k].dev&&nearMob(S,SPOT[a.sp])||!hv&&!isOpen(S,a.k)||placeNo(S,a.k,a.sp,"",hv)||(a.hand?!S.hd:S.money<costOf(a.k)))return false;
    u=a.hand?S.hd.paid:costOf(a.k);if(a.hand)S.hd=null;else S.money-=u;
    if(S.ph==="def"&&TK[a.k].dev){(S.bq=S.bq||[]).push({id:"q"+S.nid++,k:a.k,sp:a.sp,t:BLDT,pa:u});S.st.built++;S.st.spent+=u;E({e:"bq",x:SPOT[a.sp].x,z:SPOT[a.sp].z});return true;}
    t=born(S,a.k,hv,a.sp,u);
    if(S.ph==="def"){S.st.built++;S.st.spent+=u;t.fr=0;fresh(S,t);t.cd=.8;}log(S,["place",t.id,a.k,a.hand?1:0]);return true;
   case "undo":return (S.ph==="place"||S.ph==="plan")&&undo(S);
   case "move":
    t=byId(S.T,a.id);sp=SPOT[a.sp];if(S.ph!=="place"||!t||t.sp===a.sp||placeNo(S,t.k,a.sp,t.id))return false;
    if(TK[t.k].span&&pair(S,a.sp,t.id)[0]===t.sp)return false;log(S,["move",t.id,t.sp,t.k]);sit(S,t,a.sp);return true;
   case "unshift":                                  /* 잘못 옮긴 것 되돌리기: 달려가는 중에도 됨 */
    t=byId(S.T,a.id);if(!backOk(S,t))return false;t.sp=t.os.sp;delete t.os;t.go=runWay(S,t,seat(t.k,SPOT[t.sp]));t.dt=0;t.foc="";E({e:"run",id:t.id,x:t.x,z:t.z});return true;
   case "shift":
    t=byId(S.T,a.id);sp=SPOT[a.sp];if(S.ph!=="def"||shiftNo(S,t)||t.sp===a.sp||placeNo(S,t.k,a.sp,t.id))return false;
    t.os={sp:t.sp,at:S.t,w:S.w};t.sp=a.sp;t.go=runWay(S,t,seat(t.k,sp));t.dt=0;t.foc="";S.st.mv=(S.st.mv||0)+1;E({e:"run",id:t.id,x:t.x,z:t.z});return true;
   case "sell":
    t=byId(S.T,a.id);if(S.ph!=="place"||!t)return false;u=refund(t);S.money+=u;i=S.T.indexOf(t);S.T.splice(i,1);log(S,["sell",t,i,t.k,u]);return true;
   case "go":
    if(S.ph!=="place"||!S.T.some(function(q){return !TK[q.k].dev;}))return false;
    if(S.po){S.T.forEach(function(q){if(q.fr>0){S.st.built++;S.st.spent+=q.fr;}q.fr=0;});toPlan(S);return true;}
    S.money+=early(S);S.wt=null;S.hw=HW.start;S.hgp=0;var W=waveOf(S.seed,S.w);S.Q=W.Q;S.hm=W.hm;S.dm=W.dm;S.bm=W.bm;S.ph="def";S.t=0;delete S.gl;delete S.gn;delete S.lv;S.h.cl=0;if(W.boss&&W.boss.k==="gloom")gloomOn(S,W);if(W.boss&&GNP[W.boss.k])S.gn={k:W.boss.k,G:[],xl:W.xl,rl:W.rl.slice(),N:W.Q.length,o:0,c:0};S.gx=0;S.cbn=0;S.earn=0;S.ek=0;S.hist=[];S.T.forEach(function(q){if(q.fr>0){S.st.built++;S.st.spent+=q.fr;}q.fr=0;fresh(S,q);});return true;
   case "dup":                                       /* 같은 함정 둘 = 고급. id 가 있으면 놓인 것끼리, 없으면 하나를 새로 사서 */
    t=byId(S.T,a.to||a.id);sp=a.to?byId(S.T,a.id):null;if(S.ph!=="place"&&S.ph!=="def"||!t||!DV[t.k]||t.u||a.to&&(!sp||sp===t||sp.k!==t.k||sp.u)||noMat(S,t)||sp&&noMat(S,sp)||S.ph==="def"&&nearMob(S,t))return false;u=sp?0:TK[t.k].cost;if(S.money<u)return false;
    i=snap(S,[t.id,sp?sp.id:""]);S.money-=u;t.paid+=u||sp.paid;t.fr=(t.fr||0)+(u||sp.fr||0);if(sp)S.T.splice(S.T.indexOf(sp),1);t.u=1;delete t.kp;t.n=TK[t.k].use;if(S.ph==="def"){t.fr=0;fresh(S,t);}log(S,["snap","dup",i,t.k,"u"]);E({e:"dup",id:t.id,from:sp?{x:sp.x,z:sp.z}:null});return true;
   case "sup":                                       /* 공용 강화 */
    i=SUP[a.k];if(!/^(place|plan|def|off)$/.test(S.ph)||!i||supOf(S,a.k)>=i.c.length||S.money<(u=i.c[S.sup[a.k]]))return false;S.money-=u;S.sup[a.k]++;log(S,["sup",a.k,u]);
    if(S.ph==="off"&&a.k==="a")S.off.U.forEach(function(q){if(q.hp<=0)return;var h=Math.round(stat(S,q.k,q.v,q.b,q.tr).hp*(TK[q.k].veh?S.off.dm:1));if(h>q.mh){q.hp*=h/q.mh;q.mh=h;}});   /* 공격 중 공격력 강화: 지금 부대의 체력도 같은 몫으로 */E({e:"sup",k:a.k});return true;
   case "draw":                                      /* h: 1 좋은 뽑기 */
    var dh=a.h?1:0;if(S.ph!=="place"&&S.ph!=="def"||S.hd||S.money<DR[dh].c)return false;i=snap(S,[]);if(!(u=drawIt(S,dh)))return false;
    S.money-=DR[dh].c;S.dw=(S.dw||0)+1;S.hd=u;u.paid=DR[dh].c;S.pt=gOf(u)>=2?0:(S.pt||0)+1;learn(S,u);log(S,["snap","draw",i]);E({e:"draw",g:gOf(u),k:u.k,v:u.v||""});return true;
   case "merge":                                     /* 더하기. 놓인 것(id), 손에 든 것(hand), 둘 다 없으면 같은 순정 하나를 새로 사서. r 결과, up 힘 보태기. 방어 중에는 걸어와서 합치는 동안(MGT 초 이상) 둘 다 쉼 */
    t=byId(S.T,a.to);sp=a.id?byId(S.T,a.id):null;
    if(S.ph!=="place"&&S.ph!=="def"||!t||TK[t.k].dev||sp===t||a.id&&!sp||a.hand&&!S.hd||!a.id&&!a.hand&&t.v)return false;
    var src=sp||(a.hand?S.hd:{k:t.k,paid:costOf(t.k)}),buy=!sp&&!a.hand?src.paid:0,z=sums(S,t,src).filter(function(q){return q.r===a.r&&!!q.up===!!a.up;})[0];
    if(!z||S.money<z.fee+buy)return false;if(S.ph==="def"&&(mergeNo(S,t)||sp&&mergeNo(S,sp)))return false;
    i=snap(S,[t.id,sp?sp.id:""]);S.money-=z.fee+buy;if(a.hand)S.hd=null;
    join(S,t,sp?[sp]:[],{r:a.r,up:z.up?1:0,b:z.b||0,pa:src.paid+z.fee-(sp?sp.paid:0),fee:z.fee+buy,hd:a.hand?src:null,xb:src.b||0,xt:src.tr||[]},i);return true;
   case "craft":                                     /* 전용 조합식. to: 합쳐진 뒤 설 타워(없으면 등급이 가장 높은 재료) */
    if(S.ph!=="place"&&S.ph!=="def"||!RXO[a.r])return false;var pl=a.use?picked(S,a.r,a.use):plan(S,a.r);if(!pl||!pl.ok)return false;
    var on=pl.use.filter(function(q){return q.at==="T";}).map(function(q){return q.t;}),off_=pl.use.filter(function(q){return q.at!=="T";}),pa=pl.fee;
    t=on.filter(function(q){return q.id===a.to;})[0]||on.slice().sort(function(x,y){return gOf(y)-gOf(x)||(y.paid||0)-(x.paid||0);})[0];
    i=snap(S,on.map(function(q){return q.id;}).concat(midIds(S,!RXO[a.r].dev&&UN[a.r].big)));
    if(RXO[a.r].dev){                                /* 함정: 등급이 가장 높은 함정 재료의 자리에 섬 */
      t=on.filter(function(q){return TK[q.k].dev;}).sort(function(x,y){return gOf(y)-gOf(x);});t=t.filter(function(q){return q.id===a.to;})[0]||t.filter(function(q){return isWall(q.k);})[0]||t[0];if(!t)return false;var at2=null;if(TK[a.r].span&&(at2=room2(S,a.r,on,t))==null)return false;if(S.ph==="def"&&(nearMob(S,SPOT[at2==null?t.sp:at2])||at2!=null&&nearMob(S,SPOT[SPOT[at2].nx])))return false;
      if(pl.use.some(function(q){return q.at==="hd";})){pa+=S.hd.paid;S.hd=null;}on.forEach(function(q){if(q===t)return;pa+=q.paid;t.fr=(t.fr||0)+(q.fr||0);S.T.splice(S.T.indexOf(q),1);});
      var fr_=on.filter(function(q){return q!==t;}).map(function(q){return {x:q.x,z:q.z};});S.money-=pl.fee;t.k=a.r;t.v="";t.u=0;delete t.kp;delete t.n;t.paid+=pa;t.fr=(t.fr||0)+pl.fee;sit(S,t,at2==null?t.sp:at2);if(S.ph==="def"){t.fr=0;fresh(S,t);}
      if(!S.tc)S.tc=[];u=S.tc.indexOf(a.r)<0;if(u)S.tc.push(a.r);log(S,["snap","merge",i,t.k,""]);E({e:"merge",id:t.id,k:t.k,v:"",x:t.x,z:t.z,from:fr_[0]||null,fr:fr_.length>1?fr_:null,nw:u?1:0,up:0,g:gOf(t)});return true;}
    if(!t){sp=UN[a.r].big?null:freeBy(S,UN[a.r].k,a.r,{x:0,z:-8},"");if(!UN[a.r].big&&(!sp||heads(S)>=capU(S)))return false;}
    off_.forEach(function(q){pa+=q.t.paid||0;if(q.at==="hd")S.hd=null;else if(q.at==="bn")S.bn.splice(S.bn.indexOf(q.t),1);});S.money-=pl.fee;
    if(!t){t=born(S,UN[a.r].k,a.r,sp?sp.i:MID,0);t.fr=0;if(S.ph==="def")fresh(S,t);}
    join(S,t,on.filter(function(q){return q!==t;}),{r:UN[a.r].key,b:1,pa:pa,fee:pl.fee,rx:a.r,bk:S.ph==="def"?off_.map(function(q){return q.t;}):null},i);return true;
   case "make":return makeIt(S,a);
   case "unmake":return unmake(S);
   case "swap":                                      /* 한 마리 바꾸기: 웨이브마다 한 번, 순정 하나를 다른 순정으로 */
    t=byId(S.T,a.id);if(S.ph!=="place"&&S.ph!=="def"||!t||t.v||S.ph==="def"&&mergeNo(S,t)||TK[t.k].dev||!OPEN[a.k]||TK[a.k].dev||a.k===t.k||!isOpen(S,a.k)||S.sw===S.w||S.money<SWAPC)return false;
    i=snap(S,[t.id]);S.money-=SWAPC;S.sw=S.w;u=t.k;t.k=a.k;t.paid+=SWAPC;if(!reseat(S,t)){back(S,i);return false;}if(S.ph==="def"){fresh(S,t);t.cd=1;t.fr=0;}log(S,["snap","swap",i,u,""]);E({e:"swap",id:t.id});return true;
   case "bench":                                     /* 기다리는 큰 전설을 가운데로 */
    t=(S.bn||[])[a.i];if(S.ph!=="place"||!t)return false;i=snap(S,S.T.filter(function(q){return q.sp===MID;}).map(function(q){return q.id;}));S.bn.splice(a.i,1);S.T.push(t);reseat(S,t);log(S,["snap","bench",i,t.k,t.v]);return true;
   case "fix":                                       /* 닳은 장치 고치기 */
    t=byId(S.T,a.id);if(S.ph!=="place"&&S.ph!=="def"||!t||!(i=fixCost(S.ph==="def"?Object.assign({},t,{kp:1}):t))||S.money<i||S.ph==="def"&&(noMat(S,t)||nearMob(S,t)))return false;S.money-=i;log(S,["fix",t.id,t.hp,t.n,i,t.k]);t.hp=t.mh;if(t.n!=null)t.n=stat(null,t.k,t.u?"u":"").use;return true;
   case "trait":                                     /* 카드 고르기 */
    t=byId(S.T,a.id);if(S.ph!=="place"&&S.ph!=="def"||!(sp=cards(S,t))||sp.c.indexOf(a.c)<0)return false;t.tr[sp.i]=a.c;log(S,["trait",t.id,sp.i,a.c]);return true;
   case "reroll":                                    /* 다시 뽑기: 무를 수 없음(새 카드를 이미 봤으므로) */
    t=byId(S.T,a.id);if(S.ph!=="place"&&S.ph!=="def"||!(sp=cards(S,t))||!sp.full||S.money<sp.cost)return false;S.money-=sp.cost;if(!sp.cost)S.rf--;t.rr[sp.i]=(t.rr[sp.i]||0)+1;return true;
   case "arm":                                       /* 주인공 무기 사기: 사면 바로 듦 */
    if(!/^(place|plan|def)$/.test(S.ph)||!WP[a.k]||S.own.indexOf(a.k)>=0||S.money<WP[a.k].c)return false;
    log(S,["arm",a.k,WP[a.k].c,S.h.wp]);S.money-=WP[a.k].c;S.own.push(a.k);S.h.wp=a.k;if(S.ph==="def"){S.h.cd=Math.max(S.h.cd,.6);S.h.at=0;}return true;
   case "gskip":S.M.forEach(function(q){if(q.tf>(a.v||1))q.tf=a.v||1;});return true;
   case "hero":
    if(S.ph!=="def"&&S.ph!=="off")return false;var hl=S.ph==="def"?landNo(S.w):0;S.h.tx=Math.max(hl>1?-39:-20,Math.min(hl>0?39:20,+a.x||0));S.h.tz=Math.max(hl>2?-56:-28,Math.min(18,+a.z||0));S.h.cl=0;if(S.ph==="off"){if(S.h.dn)return false;S.h.od=HOLD;}return true;
   case "cool":                                      /* 용암에 눈덩이를 던져 굳힘 */
    if(S.ph!=="def"||!S.lv||S.lv.st!==1&&S.lv.st!==2)return false;S.h.cl=S.h.cl&&!a.on?0:1;return true;
   case "wp":
    if(!WP[a.k]||S.h.wp===a.k||S.own.indexOf(a.k)<0)return false;S.h.wp=a.k;S.h.cd=Math.max(S.h.cd,.6);S.h.at=0;return true;
   case "pin":                                       /* 갈 곳 차례(통째로 바꿈). 사이 길은 저절로 이어짐 */
    if(S.ph!=="plan"||!Array.isArray(a.p)||a.p.length>PINS||(a.g!==0&&a.g!==1)||!a.p.every(function(q,i){return pinOk(S.off,q)&&a.p.indexOf(q)===i;}))return false;
    S.off.pin[a.g]=a.p.slice();S.off.path[a.g]=route(S.off,a.p);return true;
   case "grp":
    if(S.ph!=="plan"||!(u=byId(S.off.U,a.id)))return false;u.g=u.g?0:1;return true;
   case "loon":
    if(S.ph!=="plan"||S.w<LOONW||loons(S)>=LOONM||S.money<TK.loon.cost)return false;S.money-=TK.loon.cost;
    t={id:"v"+S.nid++,k:"loon",g:a.g?1:0,x:0,z:0,hp:1,mh:1};S.off.U.push(t);log(S,["loon",t.id,TK.loon.cost]);return true;
   case "back":                                      /* 공격 준비에서 돌아가 타워를 더 뽑고 합침. 부른 열기구 값은 돌려받음 */
    if(S.ph!=="plan")return false;S.money+=loons(S)*TK.loon.cost;S.T=(S.K||[]).map(stay);S.K=null;S.off=null;S.ph="place";S.po=1;S.wt=null;S.hist=[];return true;
   case "goOff":
    if(S.ph!=="plan")return false;
    for(i=0;i<2;i++)if(S.off.U.some(function(q){return q.g===i;})&&!pathDone(S.off,i))return false;
    S.ph="off";S.t=0;S.P=[];S.Z=[];S.off.mp=MP.start;S.off.us=[0,0,0,0];S.off.gp=0;S.off.left=OFFT;S.earn=0;S.hist=[];
    [0,1].forEach(function(g){var L=S.off.U.filter(function(q){return q.g===g;}).sort(function(p,q){return RK(p.k)-RK(q.k);}),n0=S.off.N[0];
      L.forEach(function(q,j){var s=stat(S,q.k,q.v,q.b,q.tr);q.x=n0.x+(g?3:-3)*(S.off.U.some(function(z){return z.g!==g;})?1:0)+(j%3-1)*1.3;q.z=n0.z+Math.floor(j/3)*1.4;q.hp=q.mh=Math.round(s.hp*(s.veh?S.off.dm:1));q.wi=TK[q.k].fly?0:1;q.pb=0;q.f=Math.PI;fresh(S,q);});});
    heroUp(S);S.h.mh=S.h.hp=HHP*S.off.dm;S.h.x=S.h.tx=4;S.h.z=S.h.tz=20;return true;
   case "hskill":
    if(hsNo(S)||!isFinite(a.x)||!isFinite(a.z))return false;var H=HS[S.h.wp],h=S.h,W=WP[h.wp],D=W.d*(1+.09*(S.w-1))*H.m,ht=.35,fl=Math.min(.6,.25+dist(h,a)*.02),i;S.hw-=H.c;S.hgp=HW.gap;h.at=.7;h.cd=Math.max(h.cd,.8);h.tx=h.x;h.tz=h.z;h.f=Math.atan2(a.x-h.x,a.z-h.z);
    E({e:"hskill",k:h.wp,x:+a.x,z:+a.z,r:H.r*C,w:ht,fl:fl});if(S.lv&&Math.hypot(S.lv.x-a.x,S.lv.z-a.z)<H.r*C+1.5)later(S,ht+fl,{ty:"cool",n:3});
    if(h.wp==="sling")for(i=0;i<6;i++){var g=i*2.4+rnd(S),q=(i?.35+.6*rnd(S):0)*H.r*C;later(S,ht+fl+i*.12,{x:+a.x+Math.cos(g)*q,z:+a.z+Math.sin(g)*q,ao:1.1*C,d:D,gnd:1,air:1,src:"hero",hh:1,fx:"star"});}
    else if(H.dur)later(S,ht+fl,{ty:"s",x:+a.x,z:+a.z,r:H.r*C,d:D,dur:H.dur});
    else later(S,ht+fl,{x:+a.x,z:+a.z,ao:H.r*C,d:D,gnd:1,air:1,src:"hero",hh:3,fx:"hs_"+h.wp,psm:H.psm,push:H.push,sl:H.sl,sd:H.sd,stm:H.stm});
    return true;
   case "skill":
    if(S.ph!=="off"||skNo(S,a.i))return false;var K=SK[a.i];S.off.mp-=K.c;S.off.us[a.i]++;S.off.gp=MP.gap;
    S.Z.push({k:K.k,x:+a.x,z:+a.z,r:K.r*C,t:K.dur,m:K.dur});E({e:"skill",k:K.k,x:+a.x,z:+a.z,r:K.r*C});return true;
  }
  return false;
}
/* ───── 합치기 ───── */
var MGT=3;
/* 방어 중에 합칠 수 없는 까닭: dn 쓰러짐, zz 얼거나 기절, go 옮기는 중, mg 이미 합치는 중 */
function mergeNo(S,t){return !t||TK[t.k].dev?"no":t.mg||t.mb?"mg":t.dn>0||t.hp<=0?"dn":t.zz>0?"zz":t.go?"go":"";}
/* t 가 중심, by 는 사라질 타워들. 준비 때는 바로, 방어 중에는 모두 걸어와 만난 뒤 */
function join(S,t,by,o,sn){
  if(S.ph!=="def"){fuse(S,t,by,o,sn);return;}
  var c=t;if(o.at!=null){c=SPOT[o.at];t.sp=o.at;t.go=runWay(S,t,{x:c.x,z:c.z});t.dt=0;t.foc="";}t.mg={o:o,by:by.map(function(q){return q.id;}),t:MGT,T:MGT};
  by.forEach(function(sp,n){sp.mb=t.id;var i=dist(sp,c)||1,x=(sp.x-c.x)/i,z=(sp.z-c.z)/i;sp.go=runWay(S,sp,{x:c.x+x*(1.2+n*.25),z:c.z+z*(1.2+n*.25)});});
  E({e:"mgo",id:t.id,by:by[0]?by[0].id:"",x:t.x,z:t.z});
}
function fuse(S,t,by,o,sn){
  var k=o.r.split("_"),fr=by.map(function(q){return {x:q.x,z:q.z};}),q,b=o.xb||0,T=(o.xt||[]).slice();
  by.forEach(function(sp){S.T.splice(S.T.indexOf(sp),1);t.paid+=sp.paid;t.fr=(t.fr||0)+(sp.fr||0);if(o.up){b=keyOf(sp)===o.r?sp.b||0:0;T=sp.tr||[];}});
  if(o.up){q=(t.tr||[]).filter(Boolean);T.forEach(function(c){if(c&&q.indexOf(c)<0&&trOf(t.k,t.v)[c])q.push(c);});t.b=Math.min(BUM,(t.b||0)+(o.r===keyOf(t)?b:0)+1);t.tr=q.slice(0,t.b);if(!t.rr)t.rr=[];}
  else{t.k=k[0];t.v=k[1]||"";t.b=o.b||0;t.tr=[];t.rr=[];}
  t.paid+=o.pa;if(!S.rc)S.rc=[];var nr=S.rc.indexOf(o.r)<0,nv=S.vs.indexOf(o.r)<0;if(nr){S.rc.push(o.r);(S.nrc=S.nrc||[]).push(o.r);}if(nv)S.vs.push(o.r);S.st.mg=(S.st.mg||0)+1;S.st.g=Math.max(S.st.g||0,gOf(t));
  reseat(S,t);log(S,["snap",o.up?"up":"merge",sn,t.k,t.v]);E({e:"merge",id:t.id,k:t.k,v:t.v,x:t.x,z:t.z,from:fr[0]||null,fr:fr.length>1?fr:null,nw:nr?1:0,up:o.up?t.b:0,g:gOf(t)});
}
/* 방어 중 합치기: 모두 걸어와 만나면 끝. 그사이 하나라도 쓰러지거나 얼면 그만두고 제자리로 */
function mergeStep(S){S.T.slice().forEach(function(t){var g=t.mg,L;if(!g)return;L=g.by.map(function(i){return byId(S.T,i);});
  if(t.dn>0||t.zz>0||L.some(function(q){return !q||q.dn>0||q.zz>0;})){delete t.mg;L.forEach(function(q){if(q){delete q.mb;q.go=runWay(S,q,seat(q.k,SPOT[q.sp]));}});if(g.o.os!=null){t.sp=g.o.os;t.go=runWay(S,t,seat(t.k,SPOT[t.sp]));}if(S.ud&&S.ud.id===t.id)S.ud=null;S.money+=g.o.fee||0;if(g.o.hd&&!S.hd)S.hd=g.o.hd;else if(g.o.hd)S.money+=g.o.hd.paid;
    (g.o.bk||[]).forEach(function(q){putBack(S,q);});if(!t.paid)S.T.splice(S.T.indexOf(t),1);E({e:"mgx",id:t.id,x:t.x,z:t.z});return;}
  if(g.t>0)g.t-=DT;if(g.t>0||t.go||L.some(function(q){return q.go;}))return;mergeEnd(S,t);});}
function mergeEnd(S,t){var g=t.mg,L=g.by.map(function(i){return byId(S.T,i);}).filter(Boolean);delete t.mg;if(g.o.at!=null){sit(S,t,g.o.at);delete t.go;}fuse(S,t,L,g.o,null);var s=sOf(S,t);t.mh=s.hp;t.hp=s.hp;t.cd=.5;t.fx=0;t.foc="";t.pn=0;t.sh=2;if(S.ud&&S.ud.id===t.id)S.ud.at=S.t;}
/* ───── 한 번에 조합하기(사용자 2026-12-28, 셈은 make.js): 재료를 저절로 고르고 모자란 것은 골드로 채워 고른 칸에 세움 ─────
   a {r 만들 것, sp 칸(없으면 homeOf), pk 칸마다 사람이 정한 것, me 꼭 넣을 타워}. S.ud: 방어 중에 되돌리려고 남기는 것(다 합친 뒤 UNT 초까지) */
var UNT=10;
function homeOf(S,x,C,me){var on=x.use.filter(function(q){return q.at==="T"&&C.indexOf(q.t.sp)>=0;}).map(function(q){return q.t;}).sort(function(a,b){return (b.id===me)-(a.id===me)||gOf(b)-gOf(a)||(b.paid||0)-(a.paid||0);})[0];if(on)return on.sp;
  var b=C[0],bd=1e9;C.forEach(function(i){var q=SPOT[i],d=Math.hypot(q.x,q.z+8)+(q.road&&!x.dev?6:0);if(d<bd){bd=d;b=i;}});return b;}
/* 큰 전설을 만들면 한가운데에 있던 것이 기다리는 줄로 가니, 되돌릴 때 함께 돌려놓음 */
function midIds(S,big){return big?S.T.filter(function(q){return q.sp===MID;}).map(function(q){return q.id;}):[];}
function makeIt(S,a){
  if(S.ph!=="place"&&S.ph!=="def")return false;var x=MK_.plan(S,a.r,a.pk,a.me);if(!x||!x.ok)return false;var C=cellsOf(S,x),sp=a.sp==null?homeOf(S,x,C,a.me):a.sp,df=S.ph==="def";if(C.indexOf(sp)<0)return false;
  var on=x.use.filter(function(q){return q.at==="T";}).map(function(q){return q.t;}),off_=x.use.filter(function(q){return q.at!=="T";}).map(function(q){return q.t;}),pa=x.gold,sn=snap(S,on.map(function(q){return q.id;}).concat(midIds(S,x.big))),hd=x.use.some(function(q){return q.at==="hd";}),t,u,by,old;
  off_.forEach(function(q){pa+=q.paid||0;if(q===S.hd)S.hd=null;else S.bn.splice(S.bn.indexOf(q),1);});S.money-=x.gold;
  (function L(n){n.S.forEach(function(s){if(s.p&&!s.p.leaf){learn(S,s.p);if(!s.p.buy1)L(s.p);}});})(x);
  var ud={r:a.r,w:S.w,at:df?S.t:null,sn:sn,gold:x.gold,hd:hd?1:0};
  if(x.dev){
    var fr=0,P=on.map(function(q){pa+=q.paid;fr+=q.fr||0;S.T.splice(S.T.indexOf(q),1);return {x:q.x,z:q.z};});t=born(S,x.k,"",sp,pa);if(x.u)t.u=1;sit(S,t,sp);t.fr=df?0:fr+x.gold;if(df)fresh(S,t);
    if(!x.u){if(!S.tc)S.tc=[];u=S.tc.indexOf(x.k)<0;if(u)S.tc.push(x.k);}log(S,["snap","merge",sn,t.k,x.u?"u":""]);ud.id=t.id;S.ud=ud;
    E(x.u?{e:"dup",id:t.id,from:P[0]||null}:{e:"merge",id:t.id,k:t.k,v:"",x:t.x,z:t.z,from:P[0]||null,fr:P.length>1?P:null,nw:u?1:0,up:0,g:gOf(t)});return true;}
  t=on.filter(function(q){return !TK[q.k].dev;}).sort(function(p,q){return (q.sp===sp?1:0)-(p.sp===sp?1:0)||gOf(q)-gOf(p)||(q.paid||0)-(p.paid||0);})[0];
  if(!t){t=born(S,x.k,x.v,sp,0);t.fr=0;if(df)fresh(S,t);}
  by=on.filter(function(q){return q!==t;});old=t.sp;ud.id=t.id;S.ud=ud;
  if(!df)sit(S,t,sp);
  join(S,t,by,{r:x.k+"_"+x.v,b:x.g>2?1:0,pa:pa,fee:x.gold,rx:a.r,bk:df?off_:null,os:df&&old!==sp?old:null,at:df&&old!==sp?sp:null},sn);return true;
}
/* 방어 중 되돌리기: 만든 것을 없애고 쓴 타워를 있던 자리에, 든 골드를 그대로 돌려줌. 그사이 자리가 찼으면 가까운 빈칸 */
function unNo(S){var u=S.ud,t=u&&byId(S.T,u.id);return !t||S.ph!=="def"||u.w!==S.w||!t.mg&&S.t-(u.at||0)>UNT||t.mb||t.dn>0||t.hp<=0||(t.mg?t.mg.o.rx!==u.r:MK_.rkey(t)!==u.r||(t.tr||[]).some(Boolean));}
function unmake(S){if(unNo(S))return false;var u=S.ud,ids=u.sn.c.map(function(q){return q.id;}).concat(u.id);S.ud=null;S.T=S.T.filter(function(q){return ids.indexOf(q.id)<0;});S.bn=S.bn.filter(function(q){return ids.indexOf(q.id)<0;});S.money+=u.gold;
  u.sn.c.forEach(function(q){["go","mg","mb","os"].forEach(function(k){delete q[k];});if(!S.T.some(function(o){return at_(o,q.sp)||q.s2!=null&&at_(o,q.s2);}))S.T.push(q);else putBack(S,q);});
  if(u.hd){if(S.hd)putBack(S,u.sn.hd);else S.hd=u.sn.hd;}
  u.sn.bn.forEach(function(q){if(!S.bn.some(function(o){return o.id===q.id;})&&!S.T.some(function(o){return o.id===q.id;}))S.bn.push(q);});
  if(S.st.mg>0)S.st.mg--;E({e:"unmk"});return true;}
/* 공격은 OFFE 웨이브마다, 보스를 막아 낸 뒤 한 번(사용자 2026-12-26). 그 사이에는 방어만 이어짐 */
var OFFE=5;function offAt(w){return w%OFFE===0;}function nextOff(w){return Math.ceil(w/OFFE)*OFFE;}
var OFFT=200,PINS=10;
/* 막판: OFFT 가 지나도 지지 않음. 성채와 남은 탑이 초마다 조금씩 무너지고(LSB + LSG×지난 초), 상대 공격은 초마다 LSD 씩 세짐.
   JOG: 둘레 JOGR 안에 상대가 없는 조는 달려감 */
var LSB=.005,LSG=.0004,LSD=.05,JOG=1.9,JOGR=9;
function RK(k){return {wal:0,squ:1,deer:2,racc:3,peng:4,alp:5,ott:6,beav:7,loon:8}[k];}
function fresh(S,t){var s=sOf(S,t);if(s.use&&!t.kp)t.n=s.use;var kp=t.kp&&t.mh>0?t.hp/t.mh:1;t.dt=0;t.cd=.4+rnd(S)*.4;t.fx=0;t.foc="";t.pn=0;t.sh=4;t.dn=0;t.stn=0;t.hy=0;t.rz=0;t.sq=0;t.zz=0;t.lz=0;t.zi=0;t.ey=t.ob=t.en=t.fat=t.ec=t.er=t.wt=0;t.sw=null;t.rb=0;t.sc=0;t.sk=SKL[t.v]?.45:0;if(S.ph!=="off"){t.mh=s.hp;t.hp=s.hp*kp;}}

/* 밀어내기는 같은 몹에게 되풀이할수록 약해지고, 치유는 한 몹이 2초에 한 번만 받음(끝나지 않는 판 막기) */
/* ───── 피해 ───── */
function vulnOf(S,m){
  var v=1;if(m.vu>0)v*=1.25;if(m.mkt>0)v*=1+m.mk;if(m.brk&&!(m.ar>0)&&((m.b?BK[m.k].ar:MK[m.k].ar)>0))v*=1+m.brk;if(m.bs)v*=1.2;
  if(m.opn>0||m.cs&&m.cs.k==="step")v*=1.5;if(m.psh>0)v*=1.25;
  if(m.b){if(m.stn>0)v*=m.jx||JAMV[0];for(var i=0;i<S.Z.length;i++){var z=S.Z[i];if(z.k==="crack"&&dist(z,m)<z.r+BK[m.k].rad)v*=1.5;else if(z.k==="pool"&&dist(z,m)<z.r+BK[m.k].rad)v*=1.4;}}
  return v;
}
function hurt(S,m,d,o){
  if(m.hp<=0||m.tf>0)return;o=o||{};if(S.ch&&S.ph==="def"){var c_=chOf(S);if(o.src==="hero")d*=c_.hd||1;else if(o.by)d*=c_.td||1;}
  if(m.b&&o.bx)d*=o.bx;if(m.k==="wall"&&o.wx)d*=o.wx;if(o.airx&&m.fly&&!(m.gr>0))d*=o.airx;
  var a=o.pure?0:(m.ar||0);d=Math.max(d*.15,d-a)*vulnOf(S,m);
  if(shielded(S,m,o)){d*=.5;if(!o.quiet)E({e:"clank",id:m.id});}if(m.k==="lgnome"&&o.src==="hero"&&!(m.lo>=3)){m.lo=(m.lo||0)+(o.hh||1);if(m.lo>=3)E({e:"lampo",id:m.id});}
  if(ICE.length&&S.ph==="def")d=iceHurt(S,m,d,o);if(MK[m.k]&&MK[m.k].hl)d=hellHurt(S,m,d,o);
  if(m.k==="ghand"&&o.src==="hero")m.hh=(m.hh||0)+(o.hh||1);if(m.co&&o.src==="hero"){m.hh=(m.hh||0)+(o.hh||1);if(m.hh>=3){coilFree(S,m);opened(S,m,2,"coil");}}if(m.cs)d=bossHurt(S,m,d,o);else if(m.k==="bgol"&&!m.nt2)tower3(S,m,o);if(m.k==="moth"&&d>=m.mh*GNP.moth.hit&&!(m.hq>S.t)&&!((m.cr==null?6:m.cr)<1)){m.hq=S.t+1.5;m.cr=(m.cr==null?6:m.cr)-1;E({e:"cradle",id:m.id,n:m.cr});}
  if(m.k==="gloom"){if(o.src==="hero"&&m.nm&&m.opn>0&&!m.mx3){m.hh=(m.hh||0)+(o.hh||1);if(m.hh>=3){m.mx3=1;m.opn+=1;E({e:"ghold",id:m.id});}}if(!m.p2||m.kn)d=Math.max(0,Math.min(d,m.hp-m.mh*(m.kn?.1:.4)));}   /* 한 방에 몰아 때려도 변신은 꼭 나옴 */
  tally(S,o,Math.min(d,m.hp));m.hp-=d;if(m.sm)S.M.forEach(function(q){if(q.k==="gloom"&&q.hp>0&&!(q.tf>0)){q.hp-=d*.5;if(q.hp<=0)die(S,q);}});if(o.src)m.ls=o.src;if(o.by)m.lb=o.by;
  if(!o.quiet)E({e:"hit",id:m.id,d:d});
  if(m.hp<=0)die(S,m);
}
/* 끝 화면에 보여 줄 몫: 누가 피해를 얼마나 줬나(방어 때). 종류로 모음 */
function tally(S,o,d){if(S.ph!=="def"||!(d>0))return;var k="",t;if(o.src==="hero")k="hero";else if(o.by&&(t=byId(S.T,o.by)))k=t.k+":"+(t.v||"");if(!k)return;if(!S.dl)S.dl={};S.dl[k]=(S.dl[k]||0)+d;}
function team(S){return S.ph==="off"?S.off.U.filter(function(u){return u.hp>0;}):S.T;}
function tr(k,o){o.e="tr";o.k=k;E(o);}            /* 특성이 드러나는 순간(보이는 데만 씀) */
function die(S,m){
  if(m.sm){m.hp=0;S.gl.gv[m.hi]=0;E({e:"mdie",id:m.id,k:m.k,x:m.x,z:m.z,b:0,sm:1});return;}
  if(m.k==="gloom")S.M.forEach(function(q){if(q.sm&&q.hp>0){q.hp=0;E({e:"glift",id:q.id,x:q.x,z:q.z,sm:1});}});if(m.co)coilFree(S,m);
  if(m.k==="ghand"){m.hp=0;S.gl.h[m.hi].hp=0;S.gl.br=(S.gl.br||0)+1;S.hw=Math.min(100,(S.hw||0)+20);E({e:"mdie",id:m.id,k:m.k,x:m.x,z:m.z,b:bounty(S,60)});return;}
  m.hp=0;var kl=m.lb&&byId(S.ph==="off"?S.off.U:S.T,m.lb);if(kl&&kl._s&&kl._s.frz){if(!(kl.hy>0))tr("s4",{id:kl.id});kl.hy=kl._s.frz;}
  if(m.cn&&!m.guard&&!m.b){var cg=gain(S,m.cn);if(cg)tr("o4",{x:m.x,z:m.z,n:cg});}
  if(m.b){S.st.bld=(S.st.bld||0)+1;m.pz=gain(S,bb(S,m));if(S.off)S.off.mp=Math.min(MP.max,S.off.mp+(must(m)?MP.bld:MP.obj));E({e:"bdie",id:m.id,k:m.k,x:m.x,z:m.z});if(!must(m))prize(S,m);return;}
  if(m.guard){E({e:"mdie",id:m.id,k:m.k,x:m.x,z:m.z});return;}
  if(S.ph==="def")S.hw=Math.min(100,(S.hw||0)+MK[m.k].c*HW.kill);
  if(m.tw){S.st.kill++;E({e:"mdie",id:m.id,k:m.k,x:m.x,z:m.z,b:bounty(S,3)});return;}
  if(m.k==="twin")for(var ti=0;ti<2;ti++){spawn(S,{k:"twin",r:m.r});var tq=S.M[S.M.length-1],tp;tq.tw=1;tq.hp=tq.mh=Math.round(m.mh*.38);tq.s=Math.max(0,m.s+(ti?-.7:.5));tq.o=ti?.7:-.7;tp=pos(tq.r,tq.s);tq.x=tp.x-tp.dz*tq.o;tq.z=tp.z+tp.dx*tq.o;tq.f=m.f;}
  if(MK[m.k].hl)hellDie(S,m);if(S.gn)genDie(S,m);if(m.k==="koala"||m.k==="magpie")iceFree(S,m);if(m.k==="vole"&&m.lk){var lb_=byId(S.T,m.lt);if(lb_&&lb_.ldr>0){lb_.ldr=0;E({e:"ladx",id:lb_.id,x:lb_.x,z:lb_.z});}}
  var b=m.rv?0:bounty(S,MK[m.k].b*(S.bm||1)*(m.el?3:1)*(1<<(m.tier||0)));S.st.kill++;if(m.k==="yeti"){S.st.boss=(S.st.boss||0)+1;}
  if(MK[m.k].boss){S.st.boss=(S.st.boss||0)+1;S.rf=(S.rf||0)+1;}
  E({e:"mdie",id:m.id,k:m.k,x:m.x,z:m.z,b:b});
}
function bb(S,m){return m.k==="citadel"?60:m.k==="store"?50+9*S.w:14+S.w;}
/* 목표물을 부순 덕 */
function prize(S,m){
  var O=S.off,K=BK[m.k],o={e:"prize",k:m.k,x:m.x,z:m.z,n:m.pz};
  if(m.k==="cage"){var d=O.U.filter(function(u){return u.hp<=0&&!TK[u.k].veh;})[0],L=O.U.filter(function(u){return u.hp>0;}).sort(function(a,b){return dist(a,m)-dist(b,m);})[0];
    O.U.forEach(function(u){if(u.hp>0)u.hp=Math.min(u.mh,u.hp+u.mh*.3);});if(!S.h.dn)S.h.hp=Math.min(S.h.mh,S.h.hp+S.h.mh*.3);
    if(d&&L){d.hp=d.mh*.6;d.x=m.x;d.z=m.z+.5;d.g=L.g;d.wi=L.wi;d.pb=0;d.cd=.6;o.up=d.id;E({e:"urise",id:d.id});}}
  if(m.k==="keg"){O.B.forEach(function(q){if(q.hp>0&&q!==m&&gap(m,q)<=K.ao*C)hurt(S,q,q.mh*(q.k==="citadel"?.12:K.bl),{pure:1});});E({e:"boom",x:m.x,z:m.z,r:K.ao*C*.75,k:"ecata"});}
  E(o);
}
function slow(m,a,d){if(!a)return;if(!(m.st>0)||a>=m.sl){m.sl=a;m.st=Math.max(m.st||0,d);}}
function pushBack(m,cells){if(m.b||MK[m.k].big===2)return;if(m.guard){m.kb=cells*C;return;}cells=back_(m,cells);if(cells<=0)return;m.s=Math.max(0,m.s-cells*C);m.bk="";m.ph="walk";}
/* 한 마리가 되밀린 거리를 모두 더해 세 칸까지는 그대로, 여섯 칸까지 60%, 여덟 칸까지 30%, 그 뒤로는 안 밀림(함정과 미는 타워로 영영 막는 일이 없게) */
function back_(m,c){var p=m.pu||0;c*=p<3?1:p<6?.6:p<8?.3:0;m.pu=p+c;return c;}
/* gw·gb: 무엇에 끌려 내려왔나(n 그물, h 갈고리, s 작살)와 던진 타워. 보이는 데만 씀 */
function ground(S,m,t,p){if(!m.fly||m.b)return;if(m.k==="weas"){if(p.by&&p.gw&&S.gn&&S.gn.c<GNP.weas.cut&&!(m.gr>0)&&!(m.ctq>S.t)){var rl_=S.M.filter(function(q){return q.k==="reel"&&!q.cut&&q.hp>0;});if(rl_.length){S.gn.c++;m.ctq=S.t+3;rl_[0].cut=1;E({e:"kcut",id:rl_[0].id,to:m.id});}}return;}var nw=!(m.gr>0);
  if(p.gsl)m.gsl=p.gsl;if(p.coin)m.cn=p.coin;if(p.gst){m.stn=Math.max(m.stn||0,MK[m.k].big===2?.4:p.gst);tr("oa",{id:m.id});}
  if(nw&&p.yank){pushBack(m,p.yank);tr("o2",{id:m.id,by:p.by});}if(nw&&p.slam){later(S,.3,{x:m.x,z:m.z,ao:1.2*C,gnd:1,d:p.slam,src:"ott",by:p.by,fx:"slam"});}if(p.gw&&!(m.gr>900)){m.gw=p.gw;m.gb=p.by;}m.gr=Math.max(m.gr||0,t);m.vu=Math.max(m.vu||0,Math.min(t,999));E({e:"ground",id:m.id,by:p.by,gw:p.gw});}
/* ───── 연계(미리보기 64): 앞선 공격이 남긴 상태를 다른 공격이 터뜨림. 상태 = 막힘(bk) 불(bu) 코코아(wet) 얼음(frz)·그물(nt) 끌려 내려옴(gr) ─────
   몹 하나에 같은 연계는 CBQ 초에 한 번. 피해는 몹 체력 배수(hm)를 따라 뒤 웨이브에도 값이 있음 */
var CB={bash:{n:"벽치기",ic:"wall",a:"벽이나 바다코끼리에 막힌 몹",b:"비버 포탄",job:"벽에 세게 부딪혀 더 다치고 잠깐 못 움직여요",w:2},
 steam:{n:"김 터짐",ic:"steam",a:"불붙은 몹",b:"수비대장 공격이나 빙판",job:"뜨거운 김이 터져 둘레까지 다치고 얼음 갑옷이 녹아요",w:1},
 snap:{n:"꽁꽁",ic:"flake",a:"코코아에 젖은 몹",b:"수비대장 공격이나 빙판",job:"젖은 몸이 그대로 얼어붙어 움직이지 못해요",w:4},
 crack:{n:"와장창",ic:"crack",a:"얼거나 그물에 묶인 몹",b:"비버, 바다코끼리, 굴림대, 수비대장 눈구슬과 글레이브",job:"얼음이 깨지며 크게 다치고 파편이 둘레로 튀어요",w:4},
 dizzy:{n:"어질어질",ic:"dizzy",a:"펭귄이나 요격 터렛에 맞은 나는 몹, 끌려 내려온 몹",b:"수비대장 새총이나 너구리 소리",job:"어지러워 땅으로 떨어지고, 날아오르지 못한 채 잠깐 멈춰요",w:3}};
var CBQ=4,CBS=30;                                  /* 되풀이 간격(초), 처음 찾아냈을 때 받는 돈 */
function ready(S,m,k,q){if(!m.cq)m.cq={};if(m.cq[k]>S.t-(q||CBQ)&&m.cq[k]<=S.t)return false;m.cq[k]=S.t;return true;}
function did(S,m,k,o){
  if(!S.st.cb)S.st.cb={};S.st.cb[k]=(S.st.cb[k]||0)+1;S.cbn=(S.cbn||0)+1;if(S.ph==="def")S.hw=Math.min(100,(S.hw||0)+HW.cb);var nw=0;if(!S.cb)S.cb=[];if(S.cb.indexOf(k)<0){S.cb.push(k);nw=1;S.money+=CBS;}
  var e={e:"combo",k:k,id:m.id,x:m.x,z:m.z,nw:nw};for(var i in o)e[i]=o[i];E(e);
}
function shardAt(S,m,r,d,o){foes(S).forEach(function(q){if(q===m||q.hp<=0||q.b||dist(q,m)>r)return;hurt(S,q,d,o);});}
/* cold: 주인공 공격(모두 눈과 얼음)·빙판. heavy: 묵직한 공격 */
function combo(S,m,p){
  if(m.b||m.hp<=0)return;var big=MK[m.k].big===2,hero=p.src==="hero",cold=hero||p.cold,heavy=p.src==="beav"||p.src==="wal"||p.src==="roll"||hero&&(S.h.wp==="glaive"||S.h.wp==="ball"),hm=S.hm||1;
  if(m.fly&&!(m.gr>0)){if(p.src==="peng"||p.src==="aa")m.sg=S.t+2;else if(hero&&S.h.wp==="sling"&&m.sg>S.t&&!(m.cq&&m.cq.dizzy>S.t-5&&m.cq.dizzy<=S.t)){m.sg=0;ground(S,m,1.5,{});}}
  if(hero&&S.h.wp==="sling")dizzy(S,m);
  if(heavy&&(m.frz>0||m.nt&&m.stn>0)&&ready(S,m,"crack")){var fz=m.frz>0;if(fz){m.frz=0;m.stn=Math.min(m.stn||0,.25);}did(S,m,"crack",{r:1.4*C});shardAt(S,m,1.4*C,12*hm,{src:p.src,by:p.by});hurt(S,m,m.mh*(big?.03:MK[m.k].big?.08:.2),{pure:1,src:p.src,by:p.by});return;}
  if(p.src==="beav"&&m.bk&&!m.fly&&ready(S,m,"bash")){m.stn=Math.max(m.stn||0,big?.3:.9);did(S,m,"bash");hurt(S,m,(p.d||0)*.4+5*hm,{src:"beav",by:p.by});return;}
  if(cold&&m.bu>0&&ready(S,m,"steam")){m.bu=0;m.bd=0;m.bh=0;did(S,m,"steam",{r:1.5*C});m.ar=Math.max(0,(m.ar||0)-2);shardAt(S,m,1.5*C,11*hm,{pure:1,src:p.src});hurt(S,m,14*hm,{pure:1,src:p.src});return;}
  if(cold&&m.wet>0&&!lit(S,m)&&ready(S,m,"snap",5)){m.wet=0;m.frz=(big?.5:1.6)*(MK[m.k].hl?HLP.frz:1);m.stn=Math.max(m.stn||0,m.frz);did(S,m,"snap",{t:m.frz});}
}
function dizzy(S,m){if(m.b||m.hp<=0||!m.fly||!(m.gr>0)||!ready(S,m,"dizzy",5))return;m.stn=Math.max(m.stn||0,1.3);if(m.gr<900){m.gr+=2.5;m.vu=Math.max(m.vu||0,m.gr);}did(S,m,"dizzy",{t:1.3});}
/* 한 대상에 효과 묶음 적용 */
function apply(S,m,p){
  if(!m||m.hp<=0)return;
  if(p.gt)ground(S,m,p.gt,p);
  var lt=(p.sl||p.stm)&&!m.b&&S.ph==="def"&&lit(S,m);
  if(p.sl)slow(m,p.sl*(lt?.5:1),p.sd||2);
  if(p.push)pushBack(m,p.push);
  if(p.reel&&!m.fly&&!m.b&&(MK[m.k].big||p.all)&&!MK[m.k].boss){if(!m.guard){m.s=Math.max(0,m.s-back_(m,p.reel)*C);m.bk="";m.ph="walk";}m.g=1;E({e:"reel",id:m.id,by:p.by});}
  if(p.stn&&m.b)jam(S,m,p.stn);if(p.sl&&m.b&&p.src==="racc")dragB(m,p.sl,p.sd||2);
  if(p.hd)hold(m,p.hd);if(p.lh&&!m.b){if(m.guard)hold(m,1);else if(!m.lf&&(!(m.fly)||m.gr>0))lift(S,m,.9,p.lh);}
  /* 특성 */
  if(p.stm&&!m.b&&!lt){m.stn=Math.max(m.stn||0,(MK[m.k].big===2?p.stm*.35:p.stm)*(MK[m.k].hl?HLP.frz:1));m.frz=Math.max(m.frz||0,m.stn);tr("ice",{id:m.id});}
  if(p.mk){if(!(m.mkt>0))tr("aim",{id:m.id});m.mk=Math.max(m.mkt>0?m.mk:0,p.mk);m.mkt=p.mkt;}
  if(p.stk&&!m.b){m.sk=Math.min(.4,(m.st>0?m.sk||0:0)+p.stk);slow(m,m.sk,1.5);}
  if(p.chip&&m.ar>0){m.ar=Math.max(0,m.ar-p.chip);if(!m.ar)tr("s3",{id:m.id});}
  if(p.brn)burn(m,p.brn,p.bd);if(p.weak){m.wk=p.weak;m.wkt=3.5;}
  if(p.psm&&!m.b&&!MK[m.k].big)pushBack(m,p.psm);
  if(p.d)hurt(S,m,p.d,p);if(!m.b&&m.hp>0&&p.fx!=="clus"&&p.fx!=="slam")combo(S,m,p);if(p.dz)dizzy(S,m);
  if(p.fin&&m.hp>0&&!m.b&&MK[m.k].big!==2&&m.hp<m.mh*p.fin){tr("p4",{id:m.id});m.lb=p.by;die(S,m);}
}
function burn(m,t,d){m.bu=Math.max(m.bu||0,t);m.bd=Math.max(m.bd||0,d);}
/* 바닥에 남는 것(빙판·가시). 가까운 데 이미 있으면 새로 만들지 않고 이어 줌 */
function lay(S,k,x,z,r,t,o){for(var i=0;i<S.Z.length;i++){var q=S.Z[i];if(q.k===k&&Math.hypot(q.x-x,q.z-z)<r*.7){q.t=Math.max(q.t,t);return;}}
  if(S.Z.length>40)return;var n={k:k,x:x,z:z,r:r,t:t,m:t};for(i in o)n[i]=o[i];S.Z.push(n);}
/* 맞은 몹에서 옆 몹으로 튐 */
function rico(S,p,L){var a=byId(L,p.id)||{x:p.lx,z:p.lz,id:p.id},hs=(p.hs||[]).concat(p.id),b=null,bd=p.rr||2.5*C;if(a.x==null)return;L.forEach(function(m){if(m.hp<=0||hs.indexOf(m.id)>=0||!okT(p,m))return;var d=dist(a,m);if(d<bd){bd=d;b=m;}});if(!b)return;
  var q={};for(var i in p)q[i]=p[i];q.id=b.id;q.ric=p.ric-1;q.d=p.d*p.rim;q.hs=hs;q.pierce=0;q.stm=0;q.push=0;q.lx=b.x;q.lz=b.z;later(S,p.rdl||.14,q);if(p.rk){E({e:"sty",y:p.rk,x0:a.x,z0:a.z,to:b.id,x:b.x,z:b.z,w:0,fl:p.rdl});return;}E({e:"hop",x0:a.x,z0:a.z,from:a.id,to:b.id,x:b.x,z:b.z,k:p.src,fl:.14});}
/* 땅에 떨어지는 효과: P 목록(때가 되면 적용). 모두 JSON 값 */
function later(S,t,o){o.t=t;S.P.push(o);}
function tick_P(S,L){
  var due=[],i,p;S.P=S.P.filter(function(q){if(q.ty==="z")return true;if(q.ty==="on"){var on_=byId(L,q.id);if(on_&&on_.hp>0){q.x=on_.x;q.z=on_.z;}}q.t-=DT;if(q.t>0)return true;due.push(q);return false;});
  for(i=0;i<due.length;i++){p=due[i];if(S.ph==="over")return;
    if(p.ty==="u"){hitUnit(S,p);continue;}
    if(p.ty==="zn"){zone(S,p.o);continue;}
    if(p.ty==="cool"){lavaCool(S,p.n||1);continue;}
    if(p.ty==="lf"||p.ty==="eat"||p.ty==="flee"){var pm_=byId(L,p.id);if(!pm_||pm_.hp<=0)continue;if(p.ty==="lf")lift(S,pm_,p.T,p.h,S.ph==="def"?p.s:null,p.sp);if(p.gb&&pm_.lf)pm_.lf.gb=p.gb;
      else if(p.ty==="flee"){var fb=back_(pm_,3)*C;if(fb>0&&light(pm_)){pm_.bw=fb;pm_.bk="";pm_.hs=1.6;pm_.hx=1.7;}}
      else{var et=byId(team(S),p.by);if(et&&pm_.hp<pm_.mh*.5){et.fat=Math.min(6,(et.fat||0)+1);et.hp=Math.min(et.mh,et.hp+et.mh*.08);pm_.lb=p.by;die(S,pm_);}}continue;}
    if(p.ty==="rain"){L.forEach(function(m){if(m.hp>0&&!m.lf&&(m.ph==="walk"||m.b||m.guard)){hurt(S,m,p.d,{pure:1,src:"deer",by:p.by,quiet:1});burn(m,1.5,p.d*.5);}});continue;}
    if(p.ty==="rise"){S.T.forEach(function(t){if(!(t.dn>0)||t.gone)return;t.dn=0;t.hp=t.mh*.7;t.zz=t.stn=0;E({e:"sty",y:"risen",id:t.id,x:t.x,z:t.z});});continue;}
    if(p.ty==="jam"){var jb=byId(L,p.id);if(jam(S,jb,p.jt,p.g)){E({e:"jam",id:p.id,by:p.by,t:jb.stn});if(p.d)hurt(S,jb,p.d,{src:p.src,by:p.by});}continue;}
    if(p.ty==="g"){hitGate(S,p);continue;}
    if(p.ty==="mn"){if(S.MN)S.MN.push(p.o);continue;}
    if(p.ty==="n"){S.T.forEach(function(t){if(Math.hypot(t.x-p.x,t.z-p.z)<=p.r)numb(S,t,p.k,p.sec);});continue;}
    if(p.ty==="melt"){meltIn(S,p);continue;}
    if(p.ty==="s"){S.Z.push({k:"spin",x:p.x,z:p.z,r:p.r,t:p.dur,m:p.dur,d:p.d,n:0});continue;}
    if(p.ty==="c"){S.Z.push({k:"cloud",x:p.x,z:p.z,r:p.r,t:p.dur,m:p.dur,d:p.d,by:p.by});E({e:"cloud",x:p.x,z:p.z,r:p.r,t:p.dur});continue;}
    if(p.ty==="l"){lay(S,"ice",p.x,p.z,1.5,3,{sl:.3});continue;}
    if(p.ao){if(p.fx!=="none")E({e:"boom",x:p.x,z:p.z,r:p.ao,k:p.fx,hi:p.hi});boomAt(S,p,L);
      if(p.icez)lay(S,"ice",p.x,p.z,p.ao*.85,3,{sl:p.icez});if(p.thorn)lay(S,"thorn",p.x,p.z,p.ao*.9,2.5,{d:p.thorn});
      if(p.clus){var a0=rnd(S)*6.28;for(var j=0;j<3;j++){var an=a0+j*2.094,cx=p.x+Math.cos(an)*p.ao*.95,cz=p.z+Math.sin(an)*p.ao*.95;later(S,.4,{x:cx,z:cz,ao:.8*C,d:p.d*p.clus,gnd:p.gnd,air:p.air,src:p.src,by:p.by,fx:"clus"});E({e:"hop",x0:p.x,z0:p.z,x:cx,z:cz,k:"clus",fl:.4,arc:1});}}}
    else if(p.pierce){pierceAt(S,p,L);if(p.ric)rico(S,p,L);}
    else{apply(S,byId(L,p.id),p);if(p.ric)rico(S,p,L);}
  }
}
function pierceAt(S,p,L){var dx=p.x-p.x0,dz=p.z-p.z0,l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
  L.forEach(function(m){if(m.hp<=0)return;var a=(m.x-p.x0)*dx+(m.z-p.z0)*dz,b=Math.abs((m.x-p.x0)*dz-(m.z-p.z0)*dx);if(m.id===p.id||okT(p,m)&&a>0&&a<p.R&&b<.8+(m.b?BK[m.k].rad*.6:0))apply(S,m,p);});}
function boomAt(S,p,L){if(S.gn&&S.gn.G.length)sweep(S,p.x,p.z,p.ao);if(S.ldn>0)S.T.forEach(function(t){if(t.ldr>0&&Math.hypot(t.x-p.x,t.z-p.z)<=p.ao+.6){t.ldh-=p.d||0;if(t.ldh<=0||p.src==="flame"){t.ldr=0;E({e:"ladx",id:t.id,x:t.x,z:t.z});}}});L.forEach(function(m){if(m.hp<=0||!okT(p,m)||Math.hypot(m.x-p.x,m.z-p.z)-(m.b?BK[m.k].rad:0)>p.ao)return;if(p.bury&&!m.b&&Math.hypot(m.x-p.x,m.z-p.z)<p.ao*.5){m.stn=Math.max(m.stn||0,MK[m.k].big===2?.3:p.bury);tr("b3",{id:m.id});}if(p.cs!=null&&!m.b&&!m.guard&&m.r===p.cr&&m.s>p.cs&&MK[m.k].big!==2&&!MK[m.k].boss)m.cw=Math.max(m.cw||0,back_(m,(m.s-p.cs)/C)*C),m.cwd=.4;apply(S,m,p);});}
function okT(s,m){var f=m.fly&&!(m.gr>0);if(f&&m.hi>1&&s.R!=null&&!s.arc&&!(s.v&&UN[s.v]&&/^a/.test(UN[s.v].c))&&s.R<(m.hi>2?5:4)*C)return false;return f?!!s.air:!!s.gnd;}

/* ───── 타워 한 대의 공격 (디펜스·오펜스 함께). L 은 노릴 것 목록 ───── */
function prog(m){return (m.hg?-1e3:0)+m.b?0:m.guard?0:RT[m.r].L-m.s;}       /* 남은 거리: 작을수록 급함 */
function pick(S,t,s,L,n){
  var best=[],off=S.ph==="off",i,m,d,sc;
  for(i=0;i<L.length;i++){m=L[i];if(m.hp<=0)continue;
    if(s.ty==="hook"){if(!(m.fly&&!(m.gr>0))){if(!s.pl&&!(s.reel&&!m.b&&!m.fly&&MK[m.k].big))continue;}}
    else if(!okT(s,m))continue;
    d=gap(t,m);if(d>s.R||d<s.MIN)continue;
    if(off){sc=d;if(m.guard&&(t.k==="peng"||t.k==="squ"))sc-=4;if(m.b&&s.bx)sc-=6;if(s.heal1st&&m.k==="beacon")sc-=50;if(m.k==="citadel")sc+=6;}
    else{sc=m.k==="ghand"?-400:prog(m);if(s.heal1st&&mbase(m.k)==="spirit")sc-=1000;if(s.ty==="hook"&&!m.fly&&!s.pl)sc+=500;}
    if(s.af&&m.fly&&!(m.gr>0))sc-=500;
    if(t.foc===m.id&&(s.ty==="beam"||s.ramp))sc-=300;
    best.push([sc,m]);}
  best.sort(function(a,b){return a[0]-b[0]||(a[1].id<b[1].id?-1:1);});
  return best.slice(0,n||1).map(function(q){return q[1];});
}
function lead(m,t){if(m.b||m.guard||m.ph!=="walk"||m.bk)return {x:m.x,z:m.z};var p=pos(m.r,m.s+spd(m)*t);return {x:p.x+(m.x-pos(m.r,m.s).x),z:p.z+(m.z-pos(m.r,m.s).z)};}
/* ───── 새 유닛마다 다른 공격(미리보기 77) ─────
   보이는 것은 E({e:"sty",y:갈래,…}) 와 E({e:"leap",…}) 하나씩. 몸이 뛰거나 구르는 것은 보이기만 하고 규칙의 자리는 그대로 */
function wayOf(S,t,m){if(!m.b&&!m.guard&&S.ph==="def"){var p=pos(m.r,m.s);return {x:-p.dx,z:-p.dz};}var x=m.x-t.x,z=m.z-t.z,l=Math.hypot(x,z)||1;return {x:x/l,z:z/l};}
/* 그 몹에서 길을 따라 뒤로 d 만큼(건물이면 쏜 쪽에서 곧게) */
function backAt(S,t,m,d){if(!m.b&&!m.guard&&S.ph==="def")return pos(m.r,Math.max(0,m.s-d));var w=wayOf(S,t,m);return {x:m.x+w.x*d,z:m.z+w.z*d};}
function inR(S,t,s,L,x){return L.filter(function(q){return q.hp>0&&okT(s,q)&&gap(t,q)<=s.R+(x||0);});}
function top_(A,f){var b=null,v=-1e9;A.forEach(function(q){var c=f(q);if(c>v){v=c;b=q;}});return b;}
function thick(S,L,A,r){return top_(A,function(q){var n=0;L.forEach(function(z){if(z.hp>0&&dist(z,q)<r)n++;});return n-(q.b?0:prog(q)*.01);});}
function onLine(L,s,c,w,l,h,fn){L.forEach(function(q){if(q.hp<=0||!okT(s,q))return;var x=q.x-c.x,z=q.z-c.z,a=x*w.x+z*w.z,b=Math.abs(x*w.z-z*w.x)-(q.b?BK[q.k].rad:0);if(Math.abs(a)<=l+(q.b?BK[q.k].rad:0)&&b<=h)fn(q,a);});}
function ang(a,b){return Math.abs(((a-b+Math.PI*3)%(Math.PI*2))-Math.PI);}
function style(S,t,s,L,m,wd,D,mk){
  if(UN[s.v].g>3){great(S,t,s,L,m,wd,D,mk);return;}
  var f=STY[s.v].f,A,c,w,l,p,i,r,P;
  function look(q){t.f=Math.atan2(q.x-t.x,q.z-t.z);}
  if(f==="strafe"||f==="rake"){if(f==="rake")m=top_(inR(S,t,s,L),function(q){return q.hp;})||m;look(m);c=lead(m,f==="rake"?.4:.7);w=wayOf(S,t,m);l=f==="rake"?3.4:4.4;var go=f==="rake"?.22:.666,sw=wd+(f==="rake"?.25:.3);
    onLine(L,s,c,w,l+.4,f==="rake"?1.2:1.05,function(q,a){later(S,sw+Math.max(0,Math.min(1,(l-a)/(2*l)))*go,mk({id:q.id}));});
    if(f==="rake"){var h0=[c.x+w.x*l,c.z+w.z*l];E({e:"leap",id:t.id,y:"swoop",p:[h0,[c.x-w.x*l,c.z-w.z*l]],w:Math.max(0,sw-.35),dt:.35,l:go,h:.5});}   /* 몸이 직접 내리꽂혀 길을 훑음 */
    E({e:"sty",y:f,id:t.id,x0:c.x+w.x*l,z0:c.z+w.z*l,x:c.x-w.x*l,z:c.z-w.z*l,w:sw,l:go});return;}
  if(f==="stick"){m=top_(inR(S,t,s,L),function(q){return q.hp*(q.st>0?1.5:1)-(q.stk_>S.t?1e6:0);})||m;look(m);l=.45+dist(t,m)*.03;m.stk_=S.t+wd+l+2;later(S,wd+l+2,mk({ty:"on",id:m.id,x:m.x,z:m.z,ao:s.AO,fx:"fw"}));E({e:"sty",y:"stick",id:t.id,to:m.id,x:m.x,z:m.z,w:wd,fl:l,l:2});return;}
  if(f==="skip"){l=.36;c=lead(m,wd+l);P=[c];for(i=1;i<3;i++){r=null;A=9;if(!m.b&&!m.guard)L.forEach(function(q){var g=q.r===m.r&&!q.b?m.s-q.s-2.2*i:9;if(q.hp>0&&q!==m&&Math.abs(g)<Math.min(1.2,A)){A=Math.abs(g);r=q;}});P.push(r?lead(r,wd+l+.36*i):backAt(S,t,{b:m.b,guard:m.guard,x:m.x,z:m.z,r:m.r,s:(m.s||0)+(m.b||m.guard?0:spd(m)*(wd+l+.36*i))},2.2*i));}P.forEach(function(q,i){later(S,wd+l+.36*i,mk({x:q.x,z:q.z,ao:s.AO*(1-.12*i),d:D*[1,.8,.6][i],clus:0,fx:"shell"}));});
    t.f=Math.atan2(c.x-t.x,c.z-t.z);t.af=wd+.2;E({e:"sty",y:"skip",id:t.id,p:P.map(function(q){return [q.x,q.z];}),w:wd,l:l,s:.36});return;}
  if(f==="hop"){A=inR(S,t,s,L,1.6).sort(function(a,b){return (a.b?1:0)-(b.b?1:0)||a.hp-b.hp;}).slice(0,1);if(!A.length)A=[m];while(A.length<3){r=null;p=5;inR(S,t,s,L,2.6).forEach(function(q){if(A.indexOf(q)>=0)return;var d=dist(q,A[A.length-1])+q.hp/q.mh;if(d<p){p=d;r=q;}});if(!r)break;A.push(r);}
    look(A[0]);A.forEach(function(q,i){later(S,wd+.05+(s.v==="badg"?.55:.34)*i,mk({id:q.id,ric:0,d:D*[1,.9,.8][i]}));});E({e:"leap",id:t.id,y:"hop",p:A.map(function(q){return [q.x,q.z];}),to:A.map(function(q){return q.id;}),w:s.v==="badg"?.5:Math.max(0,wd-.29),dt:s.v==="badg"?.55:.34,h:1.3});return;}
  if(f==="fan"){r=s.R*1.5;L.forEach(function(q){if(q.hp>0&&okT(s,q)&&gap(t,q)<=r&&(q===m||ang(Math.atan2(q.x-t.x,q.z-t.z),t.f)<.72))later(S,wd+gap(t,q)*.04,mk({id:q.id}));});E({e:"sty",y:"fan",id:t.id,x:t.x,z:t.z,a:t.f,r:r,w:wd});return;}
  if(f==="roll"){var s0=m.b||m.guard||S.ph!=="def"?null:Math.min(RT[m.r].L-1,m.s+dist(t,m));P=[];for(i=1;i<=5;i++)P.push(s0==null?{x:t.x+Math.sin(t.f)*i,z:t.z+Math.cos(t.f)*i}:pos(m.r,Math.max(0,s0-i*1.15)));
    inR(S,t,s,L,6).forEach(function(q){var n=-1,b=1.35+(q.b?BK[q.k].rad:0);P.forEach(function(z,i){var d=Math.hypot(z.x-q.x,z.z-q.z);if(d<b){b=d;n=i;}});if(n<0&&dist(q,t)<1.7)n=0;if(n>=0)later(S,wd+.15*(n+1),mk({id:q.id,cap:0}));});
    t.rwt=wd;E({e:"leap",id:t.id,y:"roll",p:P.map(function(q){return [q.x,q.z];}),w:wd,dt:.15,h:0});return;}
  if(f==="gather"){m=thick(S,L,inR(S,t,s,L),s.AO)||m;look(m);l=Math.min(.45,dist(t,m)*.05);c=lead(m,wd+l);later(S,wd+l,mk({x:c.x,z:c.z,ao:s.AO*1.15,gt:s.gt,gw:"n",fx:"net",gnd:1,air:1,cs:m.b||m.guard?null:m.s,cr:m.r}));E({e:"sty",y:"gather",id:t.id,x:c.x,z:c.z,r:s.AO*1.15,w:wd+l,fl:l});return;}
  if(f==="swell"){r=s.R*1.3;L.forEach(function(q){if(q.hp>0&&okT(s,q)&&gap(t,q)<=r&&(q===m||ang(Math.atan2(q.x-t.x,q.z-t.z),t.f)<.95)){if(q.b)dragB(q,s.sl,s.sd+1);later(S,wd+gap(t,q)/5.5,mk({id:q.id,sl:q.b?0:s.sl,sd:4,gt:q.fly?2.6:0,gw:"w",dz:1}));}});E({e:"sty",y:"swell",id:t.id,x:t.x,z:t.z,a:t.f,r:r,w:wd,l:r/5.5});return;}
  if(f==="dump"){m=thick(S,L,inR(S,t,s,L),s.AO)||m;look(m);c=lead(m,wd+.6);w=wayOf(S,t,m);later(S,wd+.7,mk({x:c.x,z:c.z,ao:s.AO*.85,d:D*.8,fx:"none"}));[-1,1].forEach(function(k){later(S,wd+1.05,mk({x:c.x+w.x*2.6*k,z:c.z+w.z*2.6*k,ao:s.AO*.7,d:D*.3,sl:.45,sd:2.2,fx:"none"}));});E({e:"leap",id:t.id,y:"bomber",p:[[c.x,c.z]],w:0,dt:wd+.15,l:.55});E({e:"sty",y:"dump",id:t.id,x:c.x,z:c.z,dx:w.x,dz:w.z,r:s.AO*.85,w:wd});return;}
  if(f==="ember"){m=thick(S,L,inR(S,t,s,L),3.4)||m;look(m);l=.4+dist(t,m)*.03;later(S,wd+l,mk({id:m.id,ric:7,rim:.93,rdl:.26,rr:1.8*C,rk:"ember",clus:0}));E({e:"sty",y:"ember",id:t.id,to:m.id,x:m.x,z:m.z,w:wd,fl:l});return;}
  if(f==="rain"){m=thick(S,L,inR(S,t,s,L),s.AO)||m;look(m);c=lead(m,wd+1);t.f=Math.atan2(c.x-t.x,c.z-t.z);t.af=wd+.2;r=s.AO*1.15;for(i=0;i<3;i++)later(S,wd+1+.22*i,mk({x:c.x,z:c.z,ao:r,d:D*.4,fx:"none"}));E({e:"sty",y:"rain",id:t.id,x:c.x,z:c.z,r:r,w:wd,l:1});return;}
  if(f==="saw"){m=top_(inR(S,t,s,L,1.6),function(q){return q.hp;})||m;look(m);r=1.35*C*.75;c=lead(m,wd+.05);later(S,wd+.05,mk({x:c.x,z:c.z,ao:r,d:D*.55,sl:.6,sd:.45,fx:"none"}));for(i=1;i<=5;i++)later(S,wd+.05+.2*i,mk({x:c.x,z:c.z,ao:r,d:D*.13,sl:.6,sd:.45,fx:"none"}));E({e:"leap",id:t.id,y:"saw",p:[[c.x,c.z]],w:Math.max(0,wd-.33),dt:.38,h:1.7,st:1.05,a:t.f});return;}
  if(f==="quake"){look(m);inR(S,t,s,L).forEach(function(q){later(S,wd+gap(t,q)*.05,mk({id:q.id,stm:s.stm}));});team(S).forEach(function(q){if(q.hp>0&&!(q.dn>0)&&q.mh&&q.hp<q.mh&&dist(q,t)<=3*C)q.hp=Math.min(q.mh,q.hp+q.mh*.06);});E({e:"sty",y:"quake",id:t.id,x:t.x,z:t.z,r:s.R,w:wd,a:t.f});}
}
/* 공격 대신 챙겨 주는 유닛: a 초마다 한 번 */
/* ───── 전설·신화·히든의 공격(미리보기 78). 길을 따라 움직이는 것은 S.Z 의 {p:점들, v:빠르기} 로, 몹을 드는 것은 m.lf 로 ───── */
function along(S,t,m,a,b,g){var P=[],d,w,rt=!m.b&&!m.guard&&S.ph==="def"&&!m.fly,p;for(d=a;d>=b;d-=g){if(rt){if(m.s+d<0)break;p=pos(m.r,Math.min(RT[m.r].L-1,m.s+d));}else{w=wayOf(S,t,m);p={x:m.x-w.x*d,z:m.z-w.z*d};}P.push([+p.x.toFixed(2),+p.z.toFixed(2)]);}return P.length?P:[[m.x,m.z]];}
function atLen(p,n){for(var i=1;i<p.length;i++){var dx=p[i][0]-p[i-1][0],dz=p[i][1]-p[i-1][1],l=Math.hypot(dx,dz);if(n<=l)return [p[i-1][0]+dx*(l?n/l:0),p[i-1][1]+dz*(l?n/l:0)];n-=l;}return p[p.length-1];}
function lenOf(p){for(var i=1,n=0;i<p.length;i++)n+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return n;}
function light(m){return !m.b&&!m.guard&&MK[m.k].big!==2&&!MK[m.k].boss&&!m.cs;}
function hold(m,x){if(!m.b)m.stn=Math.max(m.stn||0,light(m)||m.guard?x:x*.3);}
/* 들어 올림. s1: 내려놓을 길 자리(없으면 그 자리), sp: 도는 가운데와 반지름 */
function lift(S,m,T,h,s1,sp){if(!light(m)){hold(m,T*.5);return;}var p=s1==null?null:pos(m.r,s1);m.lf={t:0,T:T,h:h,x0:m.x,z0:m.z,x1:p?p.x:m.x,z1:p?p.z:m.z,s:s1==null?m.s:s1,sp:sp||0};m.stn=.2;m.bk="";m.cw=0;if(p)m.ph="walk";}
function aloft(S,m){var q=m.lf,f;q.t+=DT;f=Math.min(1,q.t/q.T);if(q.sp&&f<.6){var a=q.sp[3]+f/.6*Math.PI*(q.sp[4]?-2:3),r=q.sp[2];m.x=q.sp[0]+Math.sin(a)*r;m.z=q.sp[1]+Math.cos(a)*r;if(!(f+DT/q.T<.6)){q.x0=m.x;q.z0=m.z;}}else{if(q.sp)f=(f-.6)/.4;m.x=q.x0+(q.x1-q.x0)*f;m.z=q.z0+(q.z1-q.z0)*f;}m.f+=DT*5;if(q.t>=q.T){m.s=q.s;m.lf=null;m.stn=.35;if(m.fly){m.gr=Math.max(m.gr||0,4);m.vu=Math.max(m.vu||0,4);}}}
/* 같은 길에서 뒤따라오는 가장 붐비는 자리 */
function behind(S,m,L,far){var b=null,bn=1;L.forEach(function(q){if(q===m||q.hp<=0||q.b||q.guard||q.r!==m.r||q.s>m.s+2.5||m.s-q.s>far)return;var n=0;L.forEach(function(z){if(z.hp>0&&z!==m&&dist(z,q)<2.6)n++;});if(n>=bn){bn=n;b=q;}});return b?b.s:Math.max(0,m.s-2.6);}
function zone(S,o){if(S.Z.length>60)return;o.m=o.t;if(o.p){o.n=0;o.x=o.p[0][0];o.z=o.p[0][1];}S.Z.push(o);}
var ZG={gate:1,brth:1,log:1,fence:1,spring:1,whirl:1,strip:1,sun:1,ray:1};
function zoneStep(S,z,L){
  if(z.w>0){z.w-=DT;z.t+=DT;return;}
  if(z.v){z.n+=z.v*DT;var c=atLen(z.p,z.n);z.x=c[0];z.z=c[1];}
  z.c=(z.c||0)-DT;var tk=z.c<=0,K=z.k;if(tk)z.c=z.iv||.25;
  if(K==="gate"){L.forEach(function(m){if(m.hp<=0||m.b||m.guard||m.r!==z.rt||m.lf||m.fly&&!(m.gr>0)||m.s>z.s||z.s-m.s>.95)return;if(MK[m.k].boss)slow(m,.85,.3);else m.stn=Math.max(m.stn||0,.15);});return;}
  L.forEach(function(m){if(m.hp<=0||m.lf)return;var up=m.fly&&!(m.gr>0),rd=z.r+(m.b?BK[m.k].rad:0),d;
    if(up&&!z.air)return;
    if(K==="strip"){d=99;z.p.forEach(function(p){d=Math.min(d,Math.hypot(p[0]-m.x,p[1]-m.z));});}else d=dist(m,z);
    if(d>rd)return;
    if(K==="brth"){if(z.h.indexOf(m.id)>=0||ang(Math.atan2(m.x-z.x,m.z-z.z),z.a+z.da*Math.min(1,(z.m-z.t)/1.9))>.24)return;z.h.push(m.id);apply(S,m,{d:z.d,chip:99,pure:1,brn:z.brn,bd:z.d*z.bp,src:"deer",by:z.by});}
    else if(K==="log"){if(z.h.indexOf(m.id)>=0)return;z.h.push(m.id);apply(S,m,{d:z.d,psm:.7,src:"beav",by:z.by});}
    else if(K==="fence"){slow(m,light(m)?.88:.4,.3);if(tk)hurt(S,m,z.d,{pure:1,src:"wal",by:z.by,quiet:1});}
    else if(K==="spring"){if(!m.b){m.wet=3;if(z.m-z.t>.75&&(light(m)&&!MK[m.k].big||m.fly)&&!(m.spt>S.t)){m.spt=S.t+14;hold(m,4.5);m.sit=4.5;}else slow(m,.4,.3);}if(tk)hurt(S,m,z.d,{pure:1,src:"deer",by:z.by,quiet:1});}
    else if(K==="whirl"){if(!m.b&&!m.guard){slow(m,.75,.3);if(tk&&light(m)){if(m.fly)m.gr=Math.max(m.gr||0,1);else if(z.r1===m.r&&m.s>z.s1)m.cw=Math.max(m.cw||0,Math.min(m.s-z.s1,back_(m,.5)*C));}}if(tk)hurt(S,m,z.d,{src:"ott",by:z.by,quiet:1});}
    else{m.ar=Math.max(0,(m.ar||0)-(z.melt||3)*DT);if(tk){hurt(S,m,z.d,{pure:1,src:K==="ray"?"deer":"beav",by:z.by,quiet:1,bx:z.bx});if(z.brn)burn(m,z.brn,z.d*.5);if(K==="ray"&&light(m)){m.s=Math.max(0,m.s-back_(m,.06)*C);}}}
  });
  if(K==="sun"||K==="ray")S.Z.forEach(function(q){if(q.k==="chill"&&dist(q,z)<z.r+1)q.t=Math.min(q.t,.05);});
}
function great(S,t,s,L,m,wd,D,mk){
  var f=STY[s.v].f,A=inR(S,t,s,L),c,p,i,r,q,l,P;
  function look(q){t.f=Math.atan2(q.x-t.x,q.z-t.z);}
  function ids(a){return a.map(function(q){return q.id;});}
  if(f==="feath"){m=thick(S,L,A,2.6)||m;look(lead(m,wd+.45));r=t.f;q=top_(A.filter(function(z){return ang(Math.atan2(z.x-t.x,z.z-t.z),r)>.5;}),function(z){return -dist(z,t);});if(q)q=lead(q,wd+.5);c=lead(m,wd+1.9);i=((Math.atan2(c.x-t.x,c.z-t.z)-r+9.425)%6.283)-3.1416;P=[r,q?Math.atan2(q.x-t.x,q.z-t.z):r+(i<0?-1:1)*Math.min(.45,Math.max(.22,Math.abs(i)))];l=s.R*1.1;
    P.forEach(function(a,k){L.forEach(function(z){if(z.hp<=0||!okT(s,z))return;var o=lead(z,wd+.4*k+.45),x=o.x-t.x,y=o.z-t.z,u=x*Math.sin(a)+y*Math.cos(a),v=Math.abs(x*Math.cos(a)-y*Math.sin(a));if(u<0||u>l+1||v>1.5+(z.b?BK[z.k].rad:0))return;o=Math.acos(1-2*Math.min(1,u/l))/6.2832*(k?1.13:1.46);later(S,wd+.4*k+o,mk({id:z.id}));later(S,wd+.4*k+(k?1.13:1.46)-o,mk({id:z.id}));});});
    if(S.ph==="def")E({e:"leap",id:t.id,y:"fling",p:[[t.x,t.z]],w:Math.max(0,wd-.36),dt:2.4,a:P[0]});E({e:"sty",y:"feath",id:t.id,x:t.x,z:t.z,a:P,r:l,w:wd});return;}
  if(f==="snatch"||f==="bowl"){r=1;A.forEach(function(z){r=Math.max(r,z.hp);});q=top_(A.filter(function(z){return light(z)&&!(f==="bowl"&&MK[z.k].big);}),function(z){var n=0;L.forEach(function(o){if(o!==z&&o.hp>0&&o.r===z.r&&o.s<z.s+2.5&&z.s-o.s<9)n++;});return z.hp/r+Math.min(5,n)*.35+(f==="bowl"&&z.fly?3:0);});if(!q&&f==="bowl"){look(m);[.84,1.8].forEach(function(w,i){var o=lead(m,w);later(S,w,mk({x:o.x,z:o.z,ao:2,d:D*(i?.6:.4),fx:"none"}));});E({e:"sty",y:"bowl",id:t.id,to:m.id,hv:1,l:2.3});return;}   /* 무거운 몹은 들지 않고 닻으로 두 번 내려침 */
    if(!q){look(m);later(S,wd+.3,mk({x:m.x,z:m.z,ao:s.AO||2,fx:"none"}));E({e:"leap",id:t.id,y:"dive2",p:[[m.x,m.z]],w:wd,dt:.4,h:3.4});return;}
    look(q);var s1=behind(S,q,L,9),T=f==="bowl"?1.6:1.5;if(f==="bowl"&&S.ph==="def")s1=Math.min(q.s,s1+dist(q,lead(q,2)));p=S.ph==="def"?pos(q.r,s1):q;r=f==="bowl"?1.7*C*.75:1.6*C*.75;
    if(f==="bowl")later(S,.84,{ty:"lf",id:q.id,T:T,h:1.6,s:s1,sp:[t.x,t.z,2.4,t.f,t.id]});else{q.stn=Math.max(q.stn||0,wd+.35);later(S,wd+.35,{ty:"lf",id:q.id,T:T,h:4.2,s:s1,gb:t.id});}
    var at=f==="bowl"?.84+T:wd+.35+T;later(S,at,mk({x:p.x,z:p.z,ao:r,stm:f==="bowl"?.9:.4,psm:f==="bowl"?0:.6,gt:f==="bowl"?3:0,fx:"none"}));later(S,at,mk({id:q.id,d:D*1.4,gt:q.fly?999:0,gw:"h"}));
    if(f==="snatch")E({e:"leap",id:t.id,y:"claw",p:[[q.x,q.z],[p.x,p.z]],w:wd,dt:.35,d2:T,h:4.2});E({e:"sty",y:f,id:t.id,to:q.id,x0:q.x,z0:q.z,x:p.x,z:p.z,r:r,w:f==="bowl"?0:wd+.35,l:f==="bowl"?.84+T:T});return;}
  if(f==="log"){m=top_(A,function(z){return -prog(z);})||m;look(m);P=along(S,t,m,1.5,-17,1.1);later(S,wd+.6,{ty:"zn",o:{k:"log",p:P,v:5.4,r:1.45,t:lenOf(P)/5.4+.1,d:D,h:[],by:t.id}});c=P[1]||P[0];E({e:"sty",y:"log",id:t.id,x:P[0][0],z:P[0][1],a:Math.atan2(c[0]-P[0][0],c[1]-P[0][1]),w:wd,fl:.6});return;}
  if(f==="swarm"){A.sort(function(a,b){return b.hp-a.hp;});P=[];for(i=0;i<12&&A.length;i++){q=A[i%A.length];if(i>=A.length*2)break;P.push(q);later(S,wd+(s.v==="esea"?.96+i*.08:.7+i*.06),mk({ty:"on",id:q.id,x:q.x,z:q.z}));}look(m);E({e:"sty",y:"swarm",id:t.id,to:ids(P),p:P.map(function(q){return [q.x,q.z];}),w:wd,fl:.7});return;}
  if(f==="xcut"){m=thick(S,L,inR(S,t,s,L,1.6),2.4)||m;look(m);c=lead(m,wd);r=1.5*C*.75;[.45,.85].forEach(function(k,i){later(S,wd+.05+i*.3,mk({x:c.x,z:c.z,ao:r,d:D*k,fx:"none"}));});E({e:"leap",id:t.id,y:"xcut",p:[[c.x,c.z]],w:Math.max(0,wd-.28),dt:.33,h:1.4,st:.55,a:t.f});return;}
  if(f==="maul"){D*=1+.09*(t.fat||0);A.forEach(function(z){var a=(Math.atan2(z.x-t.x,z.z-t.z)-t.f+12.566)%6.283;if(a>3.75)a-=6.283;later(S,wd+(a<0?a/9.9:a/12),mk({id:z.id,d:D,psm:.5}));});q=top_(L.filter(function(z){return light(z)&&z.hp>0&&okT(s,z)&&z.hp<z.mh*.35&&gap(t,z)<=s.R;}),function(z){return z.hp;});
    if(q){later(S,wd+.65,{ty:"eat",id:q.id,by:t.id});E({e:"sty",y:"eat",id:t.id,to:q.id,x:q.x,z:q.z,w:wd+.2});}E({e:"sty",y:"maul",id:t.id,x:t.x,z:t.z,a:t.f,r:Math.min(s.R,5.2),w:wd,l:.8});return;}
  if(f==="repay"){t.en=0;look(m);r=s.R*2.6;onLine(L,s,{x:t.x+Math.sin(t.f)*r/2,z:t.z+Math.cos(t.f)*r/2},{x:Math.sin(t.f),z:Math.cos(t.f)},r/2,1.2,function(z){later(S,wd+dist(z,t)*.03,mk({id:z.id,psm:1.2}));});E({e:"sty",y:"repay",id:t.id,x:t.x,z:t.z,a:t.f,r:r,w:wd});return;}
  if(f==="fence"){P=[];A.slice().forEach(function(){if(P.length>2)return;q=thick(S,L,A.filter(function(z){return !P.some(function(o){return Math.hypot(o[0]-z.x,o[1]-z.z)<4;});}),2.6);if(!q)return;i=1.2+(q.b||q.guard?0:spd(q)*(wd+.7));c=along(S,t,q,i,i-.6,.5);P.push([c[0][0],c[0][1],c[1]?+Math.atan2(c[0][0]-c[1][0],c[0][1]-c[1][1]).toFixed(2):0]);});P.forEach(function(o,i){later(S,wd+.7+i*.18,mk({x:o[0],z:o[1],ao:1.7,fx:"none"}));later(S,wd+.7+i*.18,{ty:"zn",o:{k:"fence",x:o[0],z:o[1],r:1.55,t:7,d:D*.06,iv:.5,by:t.id}});});look(m);E({e:"sty",y:"fence",id:t.id,p:P,w:wd,fl:.7,l:7});return;}
  if(f==="arms"){P=A.sort(function(a,b){return b.hp-a.hp;}).slice(0,8);P.forEach(function(z,i){var w=wd+.3+i*.05;later(S,w,mk({id:z.id,d:D*.25,gt:z.fly?5:0,gw:"h",stn:2.2,hd:2.2}));for(var k=1;k<4;k++)later(S,w+.55*k,mk({id:z.id,d:D*.25,gt:0}));});look(m);E({e:"sty",y:"arms",id:t.id,to:ids(P),p:P.map(function(z){return [z.x,z.z];}),w:wd+.15,l:2.3});return;}
  if(f==="spring"){m=thick(S,L,A,2.6)||m;look(m);i=1.6+(m.b||m.guard?0:spd(m)*(wd+.4));c=along(S,t,m,i,i-.1,1)[0];later(S,wd+.4,{ty:"zn",o:{k:"spring",x:c[0],z:c[1],r:1.75,t:8,d:D*.12,iv:.5,air:1,by:t.id}});E({e:"sty",y:"spring",id:t.id,x:c[0],z:c[1],r:1.75,w:wd,fl:.4});return;}
  if(f==="organ"){A.forEach(function(z){later(S,wd+gap(t,z)*.04,mk({id:z.id,hd:2,sl:0}));if(z.b)jam(S,z,1.2,UN[t.v].g);});E({e:"sty",y:"organ",id:t.id,x:t.x,z:t.z,r:s.R,w:wd,l:2});return;}
  if(f==="strip"){m=top_(A,function(z){var n=0;L.forEach(function(o){if(o.hp>0&&o.r===z.r)n++;});return n*10-prog(z)*.01;})||m;look(m);m=m.fly?A.filter(function(z){return !z.fly;})[0]||m:m;P=along(S,t,m,m.b||m.guard?2:1+spd(m)*1.05,-17,1.15);later(S,wd+.4,{ty:"zn",o:{k:"strip",p:P,x:0,z:0,r:1.35,t:13,d:D*.1,iv:.5,melt:2,brn:2,by:t.id}});P.forEach(function(o,i){if(i%2===0)later(S,wd+.05+i/Math.max(1,P.length-1)*.76,mk({x:o[0],z:o[1],ao:1.6,d:D*.6,fx:"none"}));});
    E({e:"leap",id:t.id,y:"strafe",p:P,w:0,dt:wd,l:.76});E({e:"sty",y:"strip",id:t.id,p:P,w:wd,l:13,fl:.76});return;}
  if(f==="breath"){m=thick(S,L,A,3)||m;var a0=Math.atan2(m.x-t.x,m.z-t.z);q=top_(A.filter(function(z){return ang(Math.atan2(z.x-t.x,z.z-t.z),a0)>.6;}),function(z){return -ang(Math.atan2(z.x-t.x,z.z-t.z),a0)*3-dist(z,t)*.2;});var a1=q?Math.atan2(q.x-t.x,q.z-t.z):(c=lead(m,1.6),a0+((((Math.atan2(c.x-t.x,c.z-t.z)-a0+9.425)%6.283)-3.1416)<0?-.7:.7)),da=((a1-a0+9.425)%6.283)-3.1416;a0-=Math.sign(da)*.45;da+=Math.sign(da)*.9;r=s.R*1.15;
    if(!q&&da){a1=lead(m,wd+.8);a0=Math.atan2(a1.x-t.x,a1.z-t.z)+Math.sign(da)*.35;da=-Math.sign(da)*1.3;}   /* 한 떼뿐이면 앞에서부터 거슬러 훑음 */
    later(S,wd+.3,{ty:"zn",o:{k:"brth",x:t.x,z:t.z,r:r,a:a0,da:da,t:2.1,d:D,h:[],air:1,brn:s.brn,bp:s.brm,by:t.id}});t.f=a0-(s.v==="drgn"?.43:0);t.sw={t:0,T:2.2+wd,a:t.f,d:da+(s.v==="drgn"?.86:0),w:wd+.2};   /* 용은 목이 스스로 도는 만큼 몸은 달리 돌림 */
    E({e:"sty",y:"breath",id:t.id,x:t.x,z:t.z,a:a0,d:da,r:r,w:wd+.2,l:2});return;}
  if(f==="wave"){m=top_(A,function(z){return -prog(z);})||m;look(m);P=along(S,t,m,.6,-12.5,1.7).slice(0,8);P.forEach(function(o,i){later(S,wd+.55+i*.15,mk({x:o[0],z:o[1],ao:s.AO*.75,fx:"shell"}));E({e:"hop",x0:t.x,z0:t.z,x:o[0],z:o[1],k:"beav",w:wd+i*.15,fl:.55,arc:1,by:t.id,sk:"sock_m"+(i+1)});});E({e:"sty",y:"wave",id:t.id,p:P,w:wd,x:t.x,z:t.z});return;}
  if(f==="six"){m=top_(A,function(z){return -prog(z);})||m;look(m);P=along(S,t,m,.5,-10.5,1.8).slice(0,6);while(P.length<6)P.push(P[P.length-1]);var Q=P.map(function(o,i){var n=P[Math.min(5,i+1)],b=P[Math.max(0,i-1)],x=n[0]-b[0],z=n[1]-b[1],l=Math.hypot(x,z)||1,k=(i%2?1:-1)*2.1;return [+(o[0]-z/l*k).toFixed(2),+(o[1]+x/l*k).toFixed(2)];});
    P.forEach(function(o,i){later(S,wd+.15+i*.2,mk({x:o[0],z:o[1],ao:1.9,fx:"none"}));});t.rol=wd+1.6;E({e:"leap",id:t.id,y:"dash",p:Q,w:Math.max(0,wd-.2),dt:.2,h:0,cl:"rush"});E({e:"sty",y:"six",id:t.id,p:P,q:Q,w:wd+.1,dt:.2});return;}
  if(f==="pillar"){m=top_(A,function(z){return -prog(z);})||m;look(m);P=along(S,t,m,1,-14,1.6);P.forEach(function(o,i){var w=wd+.11+i*.15;later(S,w,mk({x:o[0],z:o[1],ao:1.15,fx:"none",lh:1.5}));});E({e:"sty",y:"pillar",id:t.id,p:P,w:wd+.01,dt:.15,x:t.x,z:t.z});return;}
  if(f==="whirl"){m=thick(S,L,A.filter(function(z){return !z.fly;}),4)||m;look(m);later(S,wd+.2,{ty:"zn",o:{k:"whirl",x:m.x,z:m.z,r:6.5,t:3.6,d:D*.25,iv:.4,air:1,r1:m.b||m.guard||m.fly?-1:m.r,s1:m.s||0,by:t.id}});E({e:"sty",y:"whirl",id:t.id,x:m.x,z:m.z,r:6.5,w:wd,l:3.6});return;}
  if(f==="echo"){A.forEach(function(z){if(z.b)dragB(z,s.sl,8);later(S,wd+gap(t,z)*.03,mk({id:z.id}));});q=team(S).filter(function(z){return z!==t&&z._s&&!TK[z.k].dev&&!(z.dn>0)&&z.hp>0&&z._s.ty!=="aura";});q.forEach(function(z){z.ec=8;z.er=0;});E({e:"sty",y:"echo",id:t.id,x:t.x,z:t.z,r:s.R,to:ids(q),w:wd,l:8});return;}
  if(f==="sun"){m=thick(S,L,A,4)||m;look(m);P=along(S,t,m.fly?A.filter(function(z){return !z.fly;})[0]||m:m,6+(m.b||m.fly?0:spd(m)*3),-20,1.2);later(S,wd+.9,{ty:"zn",o:{k:"sun",p:P,v:1.05,r:3,t:Math.min(26,lenOf(P)/1.05+1),d:D,iv:.5,melt:4,air:1,bx:1.5,by:t.id}});E({e:"sty",y:"sun",id:t.id,x:P[0][0],z:P[0][1],w:wd,fl:.9,l:Math.min(26,lenOf(P)/1.05+1),p:P});return;}
  if(f==="volley"){A.sort(function(a,b){return b.hp-a.hp;});P=[];for(i=0;i<10&&A.length;i++){if(i>=A.length*3)break;P.push(A[i%A.length]);later(S,wd+1.1+i*.06,mk({ty:"on",id:P[i].id,x:P[i].x,z:P[i].z,ao:1.1,fx:"none"}));}look(m);E({e:"sty",y:"volley",id:t.id,to:ids(P),p:P.map(function(q){return [q.x,q.z];}),w:wd,fl:1.1});return;}
  if(f==="ray"){m=top_(A,function(z){return -prog(z);})||m;look(m);var ld_=m.b||m.fly||m.guard?0:spd(m)*(wd-.3);if(S.ph==="def"&&!m.fly&&!m.b&&RT[m.r])ld_=Math.min(ld_,RT[m.r].L-m.s-10);P=along(S,t,m,2.5+ld_,-16,1.2);l=lenOf(P);t.cd=Math.max(t.cd,wd+l/3+2.8);later(S,wd,{ty:"zn",o:{k:"ray",p:P,v:3,r:1.35,t:l/3+.2,d:D,iv:.25,melt:12,brn:3,air:1,bx:1.5,by:t.id}});c=along(S,t,m,4.6+ld_,4.5+ld_,1)[0];E({e:"leap",id:t.id,y:"land",p:[c],w:0,dt:wd,st:l/3+.2,a:Math.atan2(P[0][0]-c[0],P[0][1]-c[1])});E({e:"sty",y:"ray",id:t.id,x:P[0][0],z:P[0][1],w:wd,l:l/3});return;}
  if(f==="spear"){look(m);r=s.R*1.3;var sT=STY.smil.st||[wd],sX=STY.smil.st?STY.smil.sx:[1],rT=(STY.smil.st?sT[sT.length-1]+.8:2.15);onLine(L,s,{x:t.x+Math.sin(t.f)*r/2,z:t.z+Math.cos(t.f)*r/2},{x:Math.sin(t.f),z:Math.cos(t.f)},r/2,1.15,function(z){sT.forEach(function(w,j){later(S,w+dist(z,t)*.02,mk({id:z.id,d:D*(sX[j]||0)}));});});A.forEach(function(z){if(light(z)&&S.ph==="def"&&!z.fly&&z.ph==="walk")later(S,rT,{ty:"flee",id:z.id});else if(z.guard)later(S,rT,{id:z.id,psm:1.5});});E({e:"sty",y:"spear",id:t.id,x:t.x,z:t.z,a:t.f,r:r,R:s.R,w:wd,st:STY.smil.st||0});return;}
  if(f==="dive"){m=thick(S,L,A,s.AO)||m;look(m);l=0;c=lead(m,wd);r=s.AO*.8;later(S,wd+l,mk({x:c.x,z:c.z,ao:r,gt:3,gw:"h",lh:2.6,fx:"none"}));E({e:"leap",id:t.id,y:"dive",p:[[c.x,c.z]],w:0,dt:wd,st:.76});E({e:"sty",y:"dive",id:t.id,x0:t.x,z0:t.z,x:c.x,z:c.z,r:r,w:wd,l:l});return;}
}
/* ───── 전설은 공격받아요: 부엉이 다섯 중 둘, 굴린 눈덩이가 커진 난쟁이, 5웨이브 보스 가운데 부엉이와 설인 왕 ───── */
function sky(t){var u=UN[t.v];return !!u&&(u.c==="air"||u.c==="asup");}   /* 하늘 유닛은 등급과 상관없이 맞음 */
function legs(S,big){return S.T.filter(function(t){var u=UN[t.v];return u&&(u.g>3||sky(t))&&(!big||u.big||sky(t))&&t.hp>0&&!(t.dn>0)&&!t.go&&!t.mg&&!t.mb;});}
function nearLeg(S,m,far,big){return top_(legs(S,big).filter(function(t){return dist(t,m)<=far;}),function(t){return (UN[t.v].big?5:0)-dist(t,m);});}
function legHit(S,t,f){return !UN[t.v]?0:f*UN[t.v].s.hp*(1+.012*S.w)*(UN[t.v].g>4?.4:1);}   /* 신화부터는 덜 다침: 웨이브 내내 쓰러져 있으면 재료 값을 못 함(미리보기 82) */
function aimers(S){var n=0;S.M.forEach(function(q){if(q.hp>0&&(q.tg||q.aim))n++;});return n;}
function letGo(m){if(m.tg){var p=pos(m.r,m.s);m.jx=m.x-(p.x-p.dz*m.o*1.9);m.jz=m.z-(p.z+p.dx*m.o*1.9);}m.tg="";m.aim=null;m.hu=0;}
function hunt(S,m,K){
  if(m.gr>0||m.ph!=="walk"){if(m.tg)letGo(m);return false;}
  var t=m.tg&&byId(S.T,m.tg);if(m.tg&&(!t||!UN[t.v]||t.hp<=0||t.dn>0||t.go||m.pk>2)){letGo(m);return false;}
  if(!t){if(aimers(S)>2)return false;t=nearLeg(S,m,9);if(!t)return false;m.tg=t.id;m.pk=0;}
  var dx=t.x-m.x,dz=t.z-m.z,d=Math.hypot(dx,dz)||1,v=spd(m)*1.25*DT;
  if(!m.aim&&d>1.7){m.x+=dx/d*v;m.z+=dz/d*v;m.f=Math.atan2(dx,dz);return true;}
  if(!m.aim){m.aim={x:t.x,z:t.z,r:UN[t.v].big?2.5:1.7,t:0,T:1.5,a:Math.atan2(-dx,-dz)};if(!m.pk)E({e:"lwarn",id:m.id,to:t.id,k:"owl"});}
  var A=m.aim;A.t+=DT;var a=A.a+A.t/A.T*6.283;m.x=t.x+Math.sin(a)*1.6;m.z=t.z+Math.cos(a)*1.6;m.f=a+Math.PI/2;
  if(A.t>=A.T){m.f=Math.atan2(t.x-m.x,t.z-m.z);E({e:"matk",id:m.id,w:.2});later(S,.2,{ty:"g",bid:t.id,mid:m.id,d:legHit(S,t,.1)});m.pk++;m.aim=null;}
  return true;
}
function heave(S,m){
  var A=m.aim,t;if(!A){if(m.ph!=="walk"||m.bk||aimers(S)>2)return false;t=nearLeg(S,m,5*C,1);if(!t)return false;m.aim=A={x:t.x,z:t.z,r:2.6,t:0,T:2,id:t.id};E({e:"lwarn",id:m.id,to:t.id,k:"gnome"});}
  A.t+=DT;m.f=Math.atan2(A.x-m.x,A.z-m.z);if(A.t<A.T)return true;
  t=byId(S.T,A.id);E({e:"matk",id:m.id,w:.1});E({e:"sty",y:"heave",x0:m.x,z0:m.z,x:A.x,z:A.z,s:m.g||1.5,w:0,fl:.7});if(t&&t.hp>0)later(S,.7,{ty:"g",bid:t.id,mid:m.id,d:legHit(S,t,.22)});m.aim=null;m.thr=1;m.g=1;return true;
}
var PEY=[2.05,2.41,2.41,2.77,2.77,3.13,3.13,3.49];   /* 공작: 꼬리의 눈무늬가 가운데부터 밝아지는 때. 그때 눈이 날아가 표식이 붙음 */
function gift(S,t,s){
  var Y=STY[s.v],F=foes(S).filter(function(q){return q.hp>0;}),A,q;if(t.ey>0)t.ey-=DT;if(t.ob>0)t.ob-=DT;if(t.vt>0){t.vt-=DT;if(t.vt<=0)team(S).filter(on).forEach(function(q){q.nx=2;});}t.gf=(t.gf==null?1:t.gf)-DT;if(t.gf>0)return;t.gf=.3;if(!F.length)return;
  function near(q){var b=99;F.forEach(function(m){b=Math.min(b,gap(q,m));});return b;}
  function on(q){return q!==t&&q._s&&q._s.ty!=="aura"&&q._s.ty!=="none"&&!TK[q.k].dev&&!(q.dn>0)&&q.hp>0&&dist(q,t)<=s.R;}
  function act(o){t.gf=Y.a;o.e="sty";o.y=Y.f;o.id=t.id;E({e:"atk",id:t.id,k:"alp",v:s.lv,w:o.w||.3});E(o);}
  if(Y.f==="lamp"){q=top_(F.filter(function(m){return gap(t,m)<=s.R*1.5;}),function(m){return (m.fly&&!(m.gr>0)?100:0)-prog(m)*.1-gap(t,m);});if(!q)return;var fl=.7+dist(t,q)*.16;later(S,.3+fl,{id:q.id,d:16*(1+SUP.a.x*supOf(S,"a")),air:1,gnd:1,src:t.k,by:t.id});act({to:q.id,x:q.x,z:q.z,w:.3,fl:fl});return;}
  if(Y.f==="tempo"){t.bm=((t.bm==null?3:t.bm)+1)%4;if(t.bm===2){S.gate=S.ph==="def"&&S.gate>0?Math.min(GATEHP,S.gate+s.rep*6):S.gate;team(S).forEach(function(q){if(q.hp>0&&!(q.dn>0)&&q.mh&&dist(q,t)<=s.R)q.hp=Math.min(q.mh,q.hp+q.mh*.08);});if(S.ph==="off")E({e:"heal",id:t.id,to:team(S).filter(function(q){return q.hp>0&&q.mh&&dist(q,t)<=s.R;}).map(function(q){return q.id;})});}
    if(t.bm===3)F.forEach(function(m){if(gap(t,m)<=s.R)hold(m,.9);});act({x:t.x,z:t.z,r:s.R,n:t.bm,w:.3});return;}
  if(Y.f==="eyes"){A=F.filter(function(m){return gap(t,m)<=s.R*1.4;});if(!A.length)return;A=A.sort(function(a,b){return b.hp-a.hp;}).slice(0,8);t.ey=8;A.forEach(function(m,i){later(S,PEY[i]+.5,{id:m.id,mk:s.mk*1.4,mkt:8});});act({x:t.x,z:t.z,r:s.R*1.4,to:A.map(function(m){return m.id;}),w:2.05,on:PEY,l:8});return;}
  if(Y.f==="orbit"){if(F.length<3&&!F.some(function(m){return !light(m);}))return;t.ob=12;var P=[],i,X=0,Z=0,N=team(S);N.forEach(function(q){X+=q.x/N.length;Z+=q.z/N.length;});for(i=1;i<=16;i++){var g=i/16*6.283;P.push([+(X+Math.sin(g)*13).toFixed(1),+(Z+Math.cos(g)*10).toFixed(1)]);}E({e:"leap",id:t.id,y:"dash",p:P,w:1.25,dt:.69,h:4.4,cl:"move"});act({p:P,w:1.25,l:11});return;}
  A=team(S).filter(on);if(!A.length)return;
  if(Y.f==="vee"){A=A.filter(function(q){return near(q)<=q._s.R+3;});if(!A.length)return;t.vt=2.6;act({x:t.x,z:t.z,r:s.R,to:A.map(function(q){return q.id;}),w:1.85});return;}
  if(Y.f==="parcel"){q=top_(A.filter(function(q){return !(q.prc>1);}),function(q){return -near(q)-(q.prc||0);});if(!q||near(q)>q._s.R+3)return;q.prc=6;act({to:q.id,x:q.x,z:q.z,w:.6,fl:.6});return;}
  if(Y.f==="plume"){A=A.sort(function(a,b){return dpsOf(b._s)-dpsOf(a._s);}).slice(0,3);i=t.v==="arch";A.forEach(function(q,n){q.fea=i?11.07+.9*n:10;});act({to:A.map(function(q){return q.id;}),w:i?.52:.3});return;}
  if(Y.f==="quilt"){A=team(S).filter(function(q){return q.hp>0&&!(q.dn>0)&&dist(q,t)<=s.R;});if(!A.some(function(q){return near(q)<4||q.zz>0;}))return;A.forEach(function(q){q.blk=3.6;if(q.zz>.05)q.zz=.05;if(q.stn>0)q.stn=0;});act({x:t.x,z:t.z,r:s.R,w:.8,l:3});}
}
function fire(S,t,s,L,asm,dmgm){
  if(t.prc>0)t.prc-=DT;if(t.fea>0)t.fea-=DT;if(t.blk>0)t.blk-=DT;if(t.rol>0)t.rol-=DT;if(t.af>0)t.af-=DT;if(t.rwt>0){t.rwt-=DT;if(t.rwt<=0)t.rol=1.5;}
  if(t.stn>0){t.stn-=DT;return;}
  if(t.ec>0){t.ec-=DT;if(s.ty==="beam")dmgm*=1.5;else if(t.er>0&&(t.er-=DT)<=0){var c_=t.cd;t.cd=0;t.er=0;t.e2=1;E({e:"echo",id:t.id});fire(S,t,s,L,1,dmgm*.5);t.e2=0;t.cd=c_;}}
  if(s.v==="rhin")t.en=Math.min(1,(t.en||0)+DT*.09);if(t.sw){var W_=t.sw;W_.t+=DT;t.f=W_.a+W_.d*Math.min(1,Math.max(0,W_.t-(W_.w||.5))/1.9);if(W_.t>=W_.T)t.sw=null;}
  if(t.hy>0){t.hy-=DT;asm*=1.6;}t.cd-=DT*asm;if(t.hot>0)t.hot-=DT;else if(t.fx>0)t.fx=Math.max(0,t.fx-DT*2);
  if(SKL[s.v]&&S.ph==="def")skill(S,t,s);
  if(s.ty==="none")return;if(s.ty==="aura"){aura(S,t,s);return;}if(t.fea>0)dmgm*=1.25;if(t.nx>0&&t.cd<=0&&s.ty!=="beam")dmgm*=2;
  if(t.cd>0)return;
  var i,T=pick(S,t,s,L,s.multi||(s.two?2:1)),m=T[0],wd=s.ty==="bomb"?.6:s.v==="falC"?.52:s.v==="falD"?.96:s.v==="eagl"?.467:s.v==="wolv"?1.8:s.v==="porA"?.6:s.v==="mamm"?.92:s.v==="rhin"?1.5:s.v==="fliz"?.5:s.v==="moos"?.9:s.v==="drak"?.833:s.v==="turt"?.567:s.v==="wyvr"?.45:s.v==="badg"?1:s.v==="boaB"?1.2:s.v==="drgn"?1.1:s.v==="lynx"?.6:s.v==="esea"?1.8:s.v==="pang"?1.02:s.v==="bulg"?1:s.v==="boaA"?.88:s.v==="hors"?.98:s.v==="krak"?1.4:s.v==="belA"?1:s.v==="belB"?.98:s.v==="hyun"?1.7:s.v==="narw"?2.36:s.v==="smil"?STY.smil.st?STY.smil.st[0]:.72:s.v==="monk"?1.86:s.v==="samj"?3.4:s.v==="haet"?.9:s.v==="porB"?1.5:s.v==="mdrg"?1.4:s.v==="musk"?.92:s.v==="toad"?1.2:Math.min(.35,s.iv*.4),D=s.d*dmgm,fl,p,o;
  if(s.ty==="pulse"&&!(STY[s.v]&&STY[s.v].f)){
    var near=L.filter(function(q){return q.hp>0&&okT(s,q)&&gap(t,q)<=s.R;});if(!near.length)return;
    t.cd=s.iv;t.pn=(t.pn||0)+1;var big=s.sixth&&t.pn%6===0;E({e:"atk",id:t.id,k:t.k,v:s.lv,w:.2});E({e:"pulse",id:t.id,v:s.lv,x:t.x,z:t.z,r:s.R,big:big?1:0,w:.2});
    if(S.ph==="off"&&big){var nb=near.filter(function(q){return q.b&&BK[q.k].iv;}).sort(function(a,b){return gap(t,a)-gap(t,b);})[0];if(nb)jam(S,nb,1);}
    near.forEach(function(q){if(q.b)dragB(q,s.sl,s.sd);else{slow(q,s.sl,s.sd);if(big)q.stn=1;}
      apply(S,q,{mk:s.mk,mkt:s.mkt,weak:s.weak,psm:s.scare&&t.pn%3===0?s.scare:0});hurt(S,q,D+(big&&s.quake||0)*dmgm,{src:t.k,by:t.id,quiet:1});dizzy(S,q);});
    if(big&&s.quake)tr("ra",{x:t.x,z:t.z,r:s.R});if(s.scare&&t.pn%3===0)tr("r2",{x:t.x,z:t.z,r:s.R});beat(S,t,s);return;}
  if(!m){t.foc="";if(s.ty==="beam")t.hot=0;return;}
  if(s.v==="rhin"&&!(t.en>=1)&&!t.e2)return;
  /* 오래 쉬는 큰 공격은 몹이 모이거나 큰 몹이 올 때까지 잠깐 기다림 */
  var yq=s.v&&STY[s.v]&&STY[s.v].q;if(yq&&S.ph==="def"&&!t.e2){var iq=inR(S,t,s,L);if(iq.length<yq&&!iq.some(function(q){return !light(q);})&&(t.wt=(t.wt||0)+DT)<4)return;t.wt=0;}
  if(!t.sw)t.f=Math.atan2(m.x-t.x,m.z-t.z);
  if(s.ty==="beam"){
    t.cd=s.iv;if(t.foc!==m.id){t.foc=m.id;t.fx=0;}t.fx=Math.min(4,t.fx+s.iv*asm);t.hot=s.iv*1.6;
    var dps=(s.d+(s.d2-s.d)*t.fx/4)*dmgm;m.ar=Math.max(0,(m.ar||0)-s.melt*s.iv);if(mbase(m.k)==="gnome")m.g=Math.max(1,(m.g||1)-.12*s.iv);
    if(s.brk)m.brk=s.brk;if(!m.b)m.wet=3;if(s.dsl)slow(m,s.dsl,.5);if(s.brn)burn(m,s.brn,dps*s.brm);
    hurt(S,m,dps*s.iv,{pure:1,src:t.k,by:t.id,quiet:1});E({e:"beam",id:t.id,to:m.id});return;}
  if(s.ramp){if(t.foc!==m.id&&!(t.hot>0))t.fx=0;t.foc=m.id;t.hot=.6;t.fx=Math.min(3.5,t.fx+DT);var k=Math.min(1,Math.max(0,t.fx-.4)/2.4);t.cd=.5-.4*k;t.fx=Math.min(3.5,t.fx+t.cd*.95);wd=.03;}
  else t.cd=s.iv;
  E({e:"atk",id:t.id,k:t.k,v:s.lv,w:s.v==="wyvr"?1.8:s.v==="drgn"?1.3:s.v==="krak"?1.7:wd,to:m.id});
  t.sq=(t.sq||0)+1;if(t.nx>0)t.nx--;if(t.ec>0&&!t.e2)t.er=.4;
  if(s.sweep&&t.sq%s.sweep===0){tr("w4",{id:t.id,x:t.x,z:t.z,r:1.8*C,w:wd});L.forEach(function(q){if(q.hp>0&&!(q.fly&&!(q.gr>0))&&gap(t,q)<1.8*C)later(S,wd,{id:q.id,d:D*.8,src:t.k,by:t.id,psm:.7,gnd:1});});}
  o={by:t.id,mk:s.mk,mkt:s.mkt,fin:s.fin,stk:s.stk,chip:s.chip,ric:s.ric,rim:s.rim,icez:s.icez,thorn:s.thorn,clus:s.clus,bury:s.bury,psm:s.psm,weak:s.weak,brn:s.brn,bd:s.brn?D*(s.brm||.3):null,src:t.k,d:D,air:s.air?1:0,gnd:s.gnd?1:0,sl:s.sl,sd:s.sd,push:s.push,bx:s.bx,wx:s.wx,airx:s.airx};
  function mk(x){var q={};for(var i in o)if(o[i]!=null)q[i]=o[i];for(i in x)q[i]=x[i];return q;}
  if(s.v&&STY[s.v]&&STY[s.v].f){style(S,t,s,L,m,wd,D,mk);return;}
  if(s.ty==="bomb"){wd=.6;fl=.55;p={x:t.x+Math.max(-1,Math.min(1,m.x-t.x)),z:t.z+Math.max(-1,Math.min(1,m.z-t.z))};later(S,wd+fl,mk({x:p.x,z:p.z,ao:s.AO,fx:"shell"}));E({e:"shot",id:t.id,k:"loon",x:p.x,z:p.z,w:wd,fl:fl});return;}
  if(s.ty==="slash"){var sa=t.f;if(s.dbl){D/=2;E({e:"slash",id:t.id,a:sa,wd:.5,r:s.R*1.05,w:wd+s.dbl/asm,g:s.v&&UN[s.v]?UN[s.v].g:0});}E({e:"slash",id:t.id,a:sa,wd:s.wide,r:s.R,w:wd,g:s.v&&UN[s.v]?UN[s.v].g:0});L.forEach(function(q){if(q.hp<=0||!okT(s,q)||gap(t,q)>s.R)return;var da=Math.abs(((Math.atan2(q.x-t.x,q.z-t.z)-sa+Math.PI*3)%(Math.PI*2))-Math.PI);if(da<=s.wide||q===m){later(S,wd,mk({id:q.id,d:s.dbl?D:o.d,stm:s.stm}));if(s.dbl&&(da<=.5||q===m))later(S,wd+s.dbl/asm,mk({id:q.id,d:D,stm:s.stm}));}});return;}
  if(s.ty==="melee"){later(S,wd,mk({id:m.id}));return;}
  if(s.ty==="shell"){fl=.5+dist(t,m)*.05;p=lead(m,wd+fl);later(S,wd+fl,mk({x:p.x,z:p.z,ao:s.AO,fx:s.lv==="b"?"fw":"shell"}));if(s.again&&t.sq%s.again===0){later(S,wd+fl+.55,mk({x:p.x,z:p.z,d:D*.6,ao:s.AO*.85,fx:"shell"}));E({e:"shot",id:t.id,k:"beav"+(s.lv||""),x:p.x,z:p.z,w:wd+.55,fl:fl,arc:1});}E({e:"shot",id:t.id,k:"beav"+(s.lv||""),x:p.x,z:p.z,w:wd,fl:fl,arc:1});return;}
  if(s.ty==="pool"){p=lead(m,wd+.4);later(S,wd+.4,{ty:"z",x:p.x,z:p.z,r:s.AO,dur:s.dur,d:D,t:0,brk:s.brk,dsl:s.dsl,brn:s.brn,brm:s.brm});S.P[S.P.length-1].ty="z";
    if(s.stream){var b2=m.b||m.guard?{x:p.x+(t.x-p.x)*.35,z:p.z+(t.z-p.z)*.35}:pos(m.r,Math.max(0,m.s-3));later(S,wd+.65,{ty:"z",x:b2.x,z:b2.z,r:s.AO*.9,dur:s.dur,d:D,t:0,brk:s.brk,dsl:s.dsl,brn:s.brn,brm:s.brm});S.P[S.P.length-1].ty="z";S.P[S.P.length-1].t=wd+.65;E({e:"hop",x0:p.x,z0:p.z,x:b2.x,z:b2.z,k:"pool",w:wd+.4,fl:.25,arc:1});}E({e:"shot",id:t.id,k:"pool",x:p.x,z:p.z,w:wd,fl:.4,arc:1});return;}
  if(s.ty==="cone"){var a0=t.f,fu=s.full&&t.sq%s.full===0;if(s.dev)wd=.05;if(fu)tr("db",{id:t.id,x:t.x,z:t.z,r:s.R,w:wd});if(s.four)a0=0;E({e:"cone",id:t.id,k:t.k,u:t.u,a:a0,r:s.R,w:wd});L.forEach(function(q){if(q.hp<=0||!okT(s,q)||gap(t,q)>s.R)return;var da=Math.abs(((Math.atan2(q.x-t.x,q.z-t.z)-a0+Math.PI*3)%(Math.PI*2))-Math.PI);if(s.four){da%=Math.PI/2;da=gap(t,q)<1.8?0:Math.min(da,Math.PI/2-da);}if(da>(fu?9:s.wide||.6))return;if(s.brk)q.brk=s.brk;if(s.dsl)slow(q,s.dsl,1.3);q.ar=Math.max(0,(q.ar||0)-s.melt);if(s.burn){q.bu=s.burn;q.bd=Math.max(q.bd||0,D*s.bp);if(s.hotb)q.bh=1;}later(S,wd,mk({id:q.id,pure:s.hotb,push:q.b||MK[q.k].big?0:s.push}));});
    if(S.ph==="off")S.Z=S.Z.filter(function(z){return z.k!=="chill"||dist(z,t)>s.R;});return;}
  if(s.ty==="chain"){var hit=[m],cur=m,dd=D;while(hit.length<4){var nx=null,bd=3.2*C;L.forEach(function(q){if(q.hp<=0||hit.indexOf(q)>=0||!okT(s,q))return;var g=gap(cur,q);if(g<bd){bd=g;nx=q;}});if(!nx)break;hit.push(nx);cur=nx;}
    hit.forEach(function(q,i){later(S,wd+.1*i,mk({id:q.id,d:dd,dz:1}));dd*=.75;if(s.scare&&t.sq%3===0)later(S,wd+.1*i,{id:q.id,psm:s.scare});});beat(S,t,s);if(s.endb)later(S,wd+.1*hit.length,{x:cur.x,z:cur.z,ao:1.2*C,d:D*s.endb,air:1,gnd:1,src:t.k,by:t.id,fx:"echo"});E({e:"chain",id:t.id,to:hit.map(function(q){return q.id;}),w:wd});return;}
  if(s.ty==="hook"){Object.assign(o,{gsl:s.gsl,coin:s.coin,yank:s.yank,slam:s.slam?s.slam*dmgm:null,gst:s.gst});fl=Math.min(.35,dist(t,m)*.035);
    T.slice(1).forEach(function(q,n){later(S,wd+fl+.15*(1+n%2),mk({id:q.id,gt:q.fly?s.gt:0,gw:s.gt>900?"s":"h",by:t.id,reel:s.reel,all:s.pl,d:q.fly||s.pl?D:D*.4}));E({e:"shot",id:t.id,k:"hook"+(s.lv||""),to:q.id,x:q.x,z:q.z,w:wd+.15*(1+n%2),fl:fl});});
    if(s.ao)later(S,wd+fl,mk({x:m.x,z:m.z,ao:s.AO,gt:s.gt,gw:"n",by:t.id,fx:"net",gnd:s.pl?1:0,air:1,stn:0,reel:s.pl?s.reel:0,all:s.pl}));else later(S,wd+fl,mk({id:m.id,gt:m.fly?s.gt:0,gw:s.gt>900?"s":"h",by:t.id,reel:s.reel,all:s.pl,d:m.fly||s.pl?D:D*.4}));
    E({e:"shot",id:t.id,k:"hook"+(s.lv||""),to:m.id,x:m.x,z:m.z,w:wd,fl:fl});return;}
  if(s.nsp&&t.sq%s.nsp===0){var ns=L.filter(function(q){return q.hp>0&&q!==m&&okT(s,q)&&dist(q,m)<2*C;}).sort(function(a,b){return dist(a,m)-dist(b,m);}).slice(0,3);fl=wd+Math.min(.4,dist(t,m)*.03);ns.forEach(function(q){later(S,fl+.15,mk({id:q.id,d:D*1.5,thorn:0}));E({e:"hop",x0:m.x,z0:m.z,from:m.id,to:q.id,x:q.x,z:q.z,k:"squ",w:fl,fl:.15});});}
  if(s.hot_&&k>=.98){o.brn=2;o.bd=8*(1+BUD*s.n);if(t.sq%8===0)tr("sa",{id:t.id});}
  if(s.trail){var tn=Math.max(1,Math.round(s.R/3)),dx=m.x-t.x,dz=m.z-t.z,dl=Math.hypot(dx,dz)||1;for(i=1;i<=tn;i++)later(S,wd+.1+i*.03,{ty:"l",x:t.x+dx/dl*(i*3-1),z:t.z+dz/dl*(i*3-1)});}
  T.forEach(function(q,i){fl=Math.min(.4,dist(t,q)*.03);if(s.nx){t.pn=(t.pn||0)+1;o.stm=t.pn%s.nx===0?s.nst:0;}E({e:"shot",id:t.id,k:t.k+(s.lv||""),to:q.id,x:q.x,z:q.z,w:wd+i*.17,fl:fl,h2:i});
    if(s.pierce||t.fea>0&&!s.ao)later(S,wd+fl,mk({id:q.id,pierce:1,x0:t.x,z0:t.z,x:q.x,z:q.z,R:s.R}));
    else if(s.ao)later(S,wd+fl,mk({x:q.x,z:q.z,ao:s.AO,fx:"burr"}));
    else later(S,wd+fl+i*.17,mk({id:q.id}));});
}
/* ───── 신화의 고유 스킬: 다 차면 쓸 만한 때까지 기다렸다가 1초 준비하고 씀. 무작위 없음 ───── */
function walking(S){return S.M.filter(function(m){return m.hp>0&&!m.lf&&m.ph==="walk";});}
function skill(S,t,s){
  var K=SKL[s.v],L;if(t.sc>0){t.sc-=DT;if(t.sc<=0){t.sc=0;cast(S,t,s,K);}return;}
  if((t.sk=Math.min(1,(t.sk||0)+DT/K.t))<1)return;t.skw=(t.skw||0)-DT;if(t.skw>0)return;t.skw=.5;
  if(K.f==="rise"){if(!S.T.some(function(q){return q.dn>0&&!q.gone;}))return;}
  else{L=walking(S);if(!L.length||L.length<(K.f==="gold"?8:4)&&!L.some(function(m){return MK[m.k].big||MK[m.k].boss;}))return;}
  t.sk=0;t.sc=K.w||1;if(K.f==="lance"){t.f=t.la=lanceAim(t,L,t.sc+.1);t.cd=Math.max(t.cd,t.sc+.2);}E({e:"skl",id:t.id,v:s.v,y:K.f,w:t.sc,a:t.la});   /* 준비 1초. 동작이 긴 것만 K.w */
}
/* 24칸 길이의 곧은 띠에 몹이 가장 많이 드는 쪽. 빛이 닿을 때(w 초 뒤부터) 몹이 가 있을 자리로 겨눔 */
var LANCE=24,LST=1.6;
function lanceAim(t,L,w){var bn=-1,ba=0,F=L.map(function(z){return lead(z,w+Math.min(LANCE,dist(t,z))/LANCE*LST);});
  F.forEach(function(m){var a=Math.atan2(m.x-t.x,m.z-t.z),X=Math.sin(a),Z=Math.cos(a),n=0;L.forEach(function(z,j){var dx=F[j].x-t.x,dz=F[j].z-t.z,u=dx*X+dz*Z;if(u>0&&u<LANCE&&Math.abs(dx*Z-dz*X)<1.5)n+=MK[z.k].boss?8:MK[z.k].big?2:1;});if(n>bn){bn=n;ba=a;}});return ba;}
function cast(S,t,s,K){
  var L=walking(S),D=s.d*K.d,f=K.f,q,P=[],c,rs={},o={src:t.k,by:t.id,air:1,gnd:1};
  function mk(x){var r={},i;for(i in o)r[i]=o[i];for(i in x)r[i]=x[i];return r;}
  function big(){return top_(L,function(m){return m.hp*(MK[m.k].boss?50:1);});}
  if(f==="gold"){S.gx=S.t+10;E({e:"sty",y:"gold",id:t.id,x:t.x,z:t.z,l:10});return;}
  if(f==="rise"){later(S,.5,{ty:"rise"});E({e:"sty",y:"rise",id:t.id,x:t.x,z:t.z});return;}
  if(!L.length){t.sk=.9;return;}
  if(f==="roar"){L.forEach(function(m){m.ar=0;slow(m,.4,1.5);});q=big();t.f=Math.atan2(q.x-t.x,q.z-t.z);for(var i=0;i<6;i++)later(S,.75+i*.17,mk({id:q.id,d:D,chip:99}));t.rol=2.4;
    E({e:"leap",id:t.id,y:"hop",p:[[q.x,q.z]],to:[q.id],w:.15,dt:.5,h:2,st:1.1});E({e:"sty",y:"roar",id:t.id,to:q.id,x:t.x,z:t.z,w:.75});return;}
  if(f==="stoop"){q=thick(S,L,L,3)||L[0];c=lead(q,1.5);later(S,1.5,mk({x:c.x,z:c.z,ao:3.6,d:D,stm:1,fx:"none"}));E({e:"leap",id:t.id,y:"stoop",p:[[c.x,c.z]],w:0,dt:1.5,h:13});E({e:"sty",y:"stoop",id:t.id,x:c.x,z:c.z,r:3.6,w:1.5});return;}
  if(f==="rain"){for(i=0;i<12;i++)later(S,.9+i*.42,{ty:"rain",d:D,by:t.id});L.forEach(function(m){rs[m.r]=1;});for(i in rs){var R=RT[i];for(c=1;c<R.L-1;c+=2.2){q=pos(+i,c);if(!P.some(function(z){return Math.hypot(z[0]-q.x,z[1]-q.z)<1.4;}))P.push([+q.x.toFixed(1),+q.z.toFixed(1)]);}}
    for(i=1,c=[];i<=12;i++)c.push([+(Math.sin(i/12*6.283)*10).toFixed(1),+(Math.cos(i/12*6.283)*9-2).toFixed(1)]);E({e:"leap",id:t.id,y:"dash",p:c,w:0,dt:.46,h:5});E({e:"sty",y:"firerain",id:t.id,p:P,w:.6,l:5.3});return;}
  if(f==="mega"){q=big();t.f=Math.atan2(q.x-t.x,q.z-t.z);later(S,1.5,mk({ty:"on",id:q.id,x:q.x,z:q.z,ao:3,d:D,stm:1.2,fx:"none"}));E({e:"sty",y:"mega",id:t.id,to:q.id,x:q.x,z:q.z,w:.1,fl:1.4});return;}
  /* 용심포: 준비를 시작할 때 고른 쪽(lanceAim)으로 가까운 데서 끝까지 LST 초에 훑음 */
  if(f==="lance"){var ba=t.la==null?lanceAim(t,L,.1):t.la;delete t.la;
    t.f=ba;for(i=0;i<14;i++)later(S,.1+i*LST/14,mk({x:t.x+Math.sin(ba)*(1+i*1.75),z:t.z+Math.cos(ba)*(1+i*1.75),ao:1.6,d:D,chip:99,fx:"none"}));t.cd=Math.max(t.cd,3.4);E({e:"sty",y:"lance",id:t.id,x:t.x,z:t.z,a:+ba.toFixed(3),l:LANCE,w:.1,st:LST});return;}
  if(f==="gate"){L.forEach(function(m){if(m.fly)return;if(rs[m.r]==null||m.s>rs[m.r])rs[m.r]=m.s;});for(i in rs){c=Math.min(RT[i].L-1.5,rs[i]+2.4);q=pos(+i,c);zone(S,{k:"gate",rt:+i,s:c,x:q.x,z:q.z,r:1,t:5.4,f:Math.atan2(q.dx,q.dz),by:t.id});P.push([+q.x.toFixed(2),+q.z.toFixed(2)]);}E({e:"sty",y:"gate",id:t.id,p:P});return;}
  if(f==="tide"){L.forEach(function(m){if(m.fly&&!(m.gr>0))return;P.push([+m.x.toFixed(1),+m.z.toFixed(1)]);later(S,.5,mk({id:m.id,d:D}));m.cw=Math.max(m.cw||0,(MK[m.k].boss?.8:back_(m,3))*C);slow(m,.35,3);});E({e:"sty",y:"tide",id:t.id,x:t.x,z:t.z,p:P.slice(0,24)});return;}
}
/* 둘레 타워의 다음 공격을 앞당김 */
function beat(S,t,s){if(!s.beat)return;var n=0;team(S).forEach(function(q){if(q===t||!q._s||q._s.ty==="aura"||q._s.ty==="none"||q.k==="racc"||q.dn>0||dist(q,t)>s.R)return;q.cd-=s.beat;n++;tr("beat",{id:q.id});});}
function aura(S,t,s){
  if(t.rb>0){t.rb-=DT;return;}
  if(STY[s.v]&&STY[s.v].a)gift(S,t,s);
  if(s.spot){t.sq=(t.sq||0)+DT;if(t.sq>=s.spot){var sp_=foes(S).filter(function(m){return m.hp>0&&!m.b&&dist(m,t)<=s.R;});if(sp_.length){t.sq=0;tr("a4",{x:t.x,z:t.z,r:s.R});sp_.forEach(function(m){apply(S,m,{mk:s.mk,mkt:s.mkt});});}}}
  if(s.shout){t.sh-=DT;if(t.sh<=0){t.sh=s.shout;t.on=3;if(s.encore)team(S).forEach(function(q){if(q!==t&&q._s&&q._s.ty!=="aura"&&dist(q,t)<=s.R){q.cd=0;tr("beat",{id:q.id});}});E({e:"atk",id:t.id,k:"alp",v:"a",w:.2});E({e:"pulse",id:t.id,x:t.x,z:t.z,r:s.R,cheer:1,w:.2});}if(t.on>0)t.on-=DT;}
  else if(t.cd<=0&&!(STY[s.v]&&STY[s.v].a)){t.cd=4;E({e:"atk",id:t.id,k:"alp",v:s.lv,w:.2});}
  if(s.rep&&S.ph==="def"&&S.gate>0)S.gate=Math.min(GATEHP,S.gate+s.rep*DT);
}
/* 응원 받는 정도 */
function foes(S){return S.ph==="off"?S.off.G:S.M;}
/* 걸음마다 켜져 있는 특성: 사거리(길잡이·홀로서기), 얼어붙은 길목, 녹이는 깃발, 되찾는 체력 */
var ASL=[],NAL=[];
function prep(S,L){
  L.forEach(function(t){var s=t._s;if(!s||t.dn>0||t.hp<=0||!s.v)return;
    if(s.v==="crnB"){s.far=t.bm===0?1.6:.4;s.as=t.bm===1?.75:.2;}else if(s.v==="peac")s.far=t.ey>0?3:1.3;else if(s.v==="phnx"){if(t.ob>0){s.far=3;s.as*=1.3;s.R=99;}else{s.far=1;s.as*=.7;}}
    else if(s.v==="belB")foes(S).forEach(function(m){if(m.hp>0&&gap(t,m)<=s.R){if(m.b)dragB(m,s.sl*.8,.3);else slow(m,s.sl*.8,.3);}});});
  /* 타워가 많아도 가볍게: 남에게 영향을 주는 타워만 골라 두고 그것들하고만 견줌(asMul 도 같은 목록을 씀) */
  var FR=L.filter(function(q){return q._s&&q._s.far&&!(q.dn>0);});ASL=L.filter(function(q){return q._s&&(q._s.as||q._s.ty==="aura"||q.on>0);});NAL=L.filter(function(q){return q._s&&q._s.nas;});
  L.forEach(function(t){var s=t._s;if(!s||t.dn>0)return;
    if(s.ty!=="none")FR.forEach(function(q){if(q!==t&&dist(q,t)<=q._s.R)t._f=Math.max(t._f||0,q._s.far*C);});
    if(s.lone&&!L.some(function(q){return q!==t&&!TK[q.k].dev&&dist(q,t)<2*C;}))t._f=(t._f||0)+C;});
  L.forEach(function(t){if(t.fea>0&&t._s)t._f=(t._f||0)+C;if(t._f){t._s.R+=t._f;t._f=0;}});
  L.forEach(function(t){var s=t._s;if(!s||t.dn>0||t.hp<=0)return;
    if(s.frost)foes(S).forEach(function(m){if(!(m.fly&&!(m.gr>0))&&dist(m,t)<1.8*C)slow(m,s.frost,.3);});
    if(s.thaw)foes(S).forEach(function(m){if(m.ar>0&&dist(m,t)<=s.R)m.ar=Math.max(0,m.ar-s.thaw*DT);});
    if(s.care)L.forEach(function(q){if((q.k==="wal"||isWall(q.k))&&q.hp>0&&!(q.dn>0)&&q.hp<q.mh&&dist(q,t)<=s.R)q.hp=Math.min(q.mh,q.hp+q.mh*s.care*DT);});
    if(s.hold&&t._n>0)t.hp=Math.min(t.mh,t.hp+t.mh*s.hold*t._n*DT);});
}
function asMul(S,t,L){var a=0,x=t._s.sx||1,ch=1,ts=t._s;
  if(ts.last&&(S.ph==="off"?t.hp<t.mh*.5:S.gate<GATEHP*.5))x*=1+ts.last;
  if(ts.pal&&L.some(function(q){return q!==t&&q.k===t.k&&!(q.dn>0)&&dist(q,t)<3*C;}))x*=1+ts.pal;
  if(NAL.some(function(q){return q!==t&&!(q.dn>0)&&dist(q,t)<=2.5*C;}))x*=1.2;
  ASL.forEach(function(q){var s=q._s;if(!s||!s.as&&!(q.on>0)||q.hp<=0||q===t||dist(q,t)>s.R)return;a=Math.max(a,s.as||0);if(q.on>0)ch=2;});if(t.prc>0)a=Math.max(a,.55);return (1+a)*x*ch;}

/* ───── 몹 ───── */
function spd(m){var K=MK[m.k],v=K.sp*(m.guard?1:PACE*(m.s<RT[m.r].nx?SLIP:1));if(m.wx)v*=WXS;if(m.vx)v*=m.vx;if(m.k==="ram"&&m.chg)v=5;if(m.fly&&m.gr>0)v*=.35*(1-(m.gsl||0));if(m.st>0)v*=1-m.sl*(K.boss?.5:1);if(m.hs>0)v*=m.hx;if(m.fg)v*=HLP.chal.sp;if(m.ug>0)v*=IC.ugs;return m.stn>0||m.opn>0?0:v;}
function spawn(S,q){var K=MK[q.k],m={id:"m"+S.nid++,k:q.k,r:K.fly?q.r+NR:q.r,s:0,o:+((rnd(S)-.5)*(K.big?.5:1.7)).toFixed(2),x:0,z:0,hp:0,mh:0,ar:K.ar||0,cd:K.iv,ph:"walk",f:0},ch=chOf(S);if(wxNow(S))m.wx=1;if(ch.sp)m.vx=ch.sp;
  var sw=SPOTW[S.w];if(sw&&q.k===sw.m){if(sw.ar)m.ar*=sw.ar;if(sw.sp){m.hs=999;m.hx=sw.sp;}}
  if(K.fly&&!K.boss&&legs(S).length){S.oq=(S.oq||0)+1;if(S.oq%5===1||S.oq%5===3)m.hu=1;}
  if(q.e)m.el=1;if(q.x==="ice"){m.x3=1;m.ar+=3;}if(q.x)m.xk=q.x;if(K.boss)m.o=0;
  m.hp=m.mh=Math.round(K.hp*S.hm*(q.hx||1)*(ch.hp||1));if(K.fly)m.fly=1;if(mbase(q.k)==="gnome")m.g=1;var p=pos(m.r,0);m.x=p.x-p.dz*m.o;m.z=p.z+p.dx*m.o;if(q.k==="mush")m.cp=m.cpm=Math.round(m.hp*IC.cap);S.M.push(m);}
var RBT=8;   /* 봉황: 체력은 바로 돌아오고, 알에서 다시 날아오르는 동안(보이는 동작)은 돌기와 고유 기술을 시작하지 않음 */
function hitGate(S,p){
  if(p.bid){var w=byId(S.T,p.bid);if(w&&w.hp>0){if(w.blk>0)return;w.hp-=p.d;if(w.v==="rhin")w.en=Math.min(1,(w.en||0)+.22);w.lh=S.t;E({e:"thit",id:w.id});var ws=w._s||{};if(ws.prk){var pm=byId(S.M,p.mid);if(pm&&pm.hp>0){E({e:"prick",id:w.id,to:pm.id});hurt(S,pm,ws.d,{src:"log",quiet:1});}}var am=ws.thn&&byId(S.M,p.mid);if(am&&am.hp>0){tr("w1",{id:am.id,by:w.id});hurt(S,am,p.d*ws.thn,{pure:1,src:"wal",by:w.id});}
    if(w.hp<=0&&ws.rez&&!w.rz){w.rz=1;w.hp=w.mh*ws.rez;if(w.v==="phnx"){w.rb=RBT;E({e:"egg",id:w.id,x:w.x,z:w.z});}else tr("w3",{id:w.id});}
    if(w.hp<=0){w.hp=0;w.dn=TK[w.k].g||UN[w.v]&&UN[w.v].g>3?1e6:12;E({e:"tdown",id:w.id,k:w.k,v:w.v,x:w.x,z:w.z});if(TK[w.k].dev&&!TK[w.k].g)S.T.splice(S.T.indexOf(w),1);}}return;}
  if(S.gate>0&&!p.b){S.gate-=p.d;E({e:"ghit",d:p.d});if(S.gate<=0){S.gate=0;E({e:"gbreak"});S.M.forEach(function(m){if(m.ph==="gate"){m.ph="in";m.it=0;}});}}
  else if(S.gate<=0){S.base-=p.d;if(p.mk){if(!S.bh)S.bh={};S.bh[p.mk]=(S.bh[p.mk]||0)+p.d;}E({e:"bhit",d:p.d});if(S.base<=0){S.base=0;over(S,"def");}}
}
/* 벽 앞의 화: 막힌 시간이 모두 15초가 되면 부수는 힘이 두 배, 그 뒤 10초마다 다시 두 배. 방어가 90초를 넘기면 그것도 천천히 오름 */
function rageOf(S,m){return (m.wr>=15?Math.pow(2,Math.min(6,1+Math.floor((m.wr-15)/10))):1)*(1+Math.max(0,S.t-90)/60);}
/* 길 가운데의 화염 방사기: 길을 막지 않으므로 몹이 다가가며 천천히 옆으로 비켜 지나감. 나는 몹은 그대로 */
function aside(S,m,p,o){if(m.fly&&!(m.gr>0))return o;
  for(var i=0;i<S.T.length;i++){var t=S.T[i];if(t.k!=="flame"||t.dn>0)continue;var d=Math.hypot(t.x-p.x,t.z-p.z);if(d>=3)continue;var k=Math.min(1,(3-d)/1.6);k=k*k*(3-2*k);var g=(m.o||(m.id.charCodeAt(m.id.length-1)%2?1:-1))<0?-1:1;var c=(t.x-p.x)*-p.dz+(t.z-p.z)*p.dx,w=g*Math.max(g*(o-c),1.25)+c;return o+(w-o)*k;}   /* c: 모퉁이에서는 길이 칸 가운데를 비껴 지나므로 화염방사기 자리를 기준으로 비켜 감 */
  return o;}
function mobStep(S){
  var i,m,K,p,j;
  for(i=0;i<S.M.length;i++){m=S.M[i];if(m.hp<=0)continue;K=MK[m.k];if(m.k==="ghand"){m.cw=m.stn=m.gr=m.st=0;m.lf=null;m.bk="";if(m.vu>0)m.vu-=DT;if(m.mkt>0)m.mkt-=DT;continue;}
    if(m.bu>0){m.bu-=DT;if(m.bu<=0)m.bh=0;hurt(S,m,m.bd*DT*(m.ar>0&&!m.bh?.5:1),{pure:1,quiet:1,src:"flame"});if(m.hp<=0)continue;}   /* 불: 꺼질 때까지 조금씩, 얼음 갑옷이 남아 있으면 절반 */
    if(m.wet>0)m.wet-=DT;if(m.frz>0)m.frz-=DT;if(m.st>0)m.st-=DT;if(m.vu>0)m.vu-=DT;if(m.mkt>0)m.mkt-=DT;if(m.wkt>0)m.wkt-=DT;if(m.hs>0)m.hs-=DT;if(K.boss)bossEase(S,m);if(K.hl)heatStep(S,m,K);if(m.gr>0&&m.gr<900)m.gr-=DT;if(m.lf){aloft(S,m);continue;}if(m.cwd>0)m.cwd-=DT;else if(m.cw>0){var cd_=Math.min(m.cw,WSP*DT);m.cw-=cd_;m.s=Math.max(0,m.s-cd_);if(m.s<=0)m.cw=0;p=pos(m.r,m.s);m.x=p.x-p.dz*m.o*1.9;m.z=p.z+p.dx*m.o*1.9;m.bk="";continue;}if(m.k==="gloom"&&gloomHalf(S,m))continue;if(m.opn>0){m.opn-=DT;continue;}if(m.stn>0){m.stn-=DT;m.aim=null;if(m.sit>0)m.sit-=DT;if(m.rd)ride(S,m);continue;}m.rd=null;
    if(K.boss&&bossStep(S,m))continue;
    if(mbase(m.k)==="spirit"){m.hc=(m.hc==null?1.5:m.hc)-DT;if(m.hc<=0){var any=false;
      S.M.forEach(function(q){if(q===m||q.hp<=0||q.hp>=q.mh||q.ht>S.t||dist(q,m)>3*C)return;var c=1-(q.nh||0);if(c<=0)return;q.hp=Math.min(q.mh,q.hp+K.heal*(SPOTW[S.w]&&SPOTW[S.w].heal||1)*S.hm*c);q.ht=S.t+2;any=true;E({e:"heal",id:q.id});});
      m.hc=any?2.8:.5;if(any)E({e:"matk",id:m.id,w:K.ht});}}
    /* 길목을 막는 수문장 */
    var bl=null;
    if(MK[m.k].n0&&iceStep(S,m,K)||K.hl&&hellStep(S,m,K))continue;
    if(!(m.fly&&!(m.gr>0))&&m.ph==="walk"&&!(m.ug>0)){
      for(j=0;j<S.T.length;j++){var t=S.T[j];var s=t._s;if(!s||!s.cap||t.hp<=0||t.dn>0||t.op>0||t.rol>0)continue;
        if(m.bk===t.id&&!(t.ldr>0&&K.big!==2)){bl=t;break;}
        if(t.ldr>0&&K.big!==2||m.k==="beet"||m.nb===t.id||t._n>=s.cap||MK[m.k].big===2&&!s.big)continue;
        if(Math.hypot(t.x-m.x,t.z-m.z)<(t.k==="log"?1.65:1.15)+(K.big?.5:0)){bl=t;t._n++;m.bk=t.id;m.cd=Math.min(m.cd,.4);if(K.big===2&&!s.dev)m.hold=3;break;}}
      if(bl&&m.hold>0){m.hold-=DT;if(m.hold<=0){m.nb=bl.id;m.bk="";bl=null;}}
      if(!bl)m.bk="";
      m.bs=bl&&bl._s.v==="a"?1:0;if(bl){m.wr=(m.wr||0)+DT;if(m.wr>=15&&!m.wrg){m.wrg=1;E({e:"rage",id:m.id});}}
    }
    if((m.hu||m.tg)&&hunt(S,m,K))continue;if(m.k==="gnome"&&!m.thr&&m.g>=1.5&&heave(S,m))continue;m.sit=0;
    if(m.ph==="walk"&&!bl){
      if(m.k==="ram"&&!m.chg&&RT[m.r].L-m.s<14){m.chg=1;E({e:"charge",id:m.id});}
      var v=spd(m),bw=m.bw>0;if(bw){v*=1.15;m.bw-=v*DT;m.s=Math.max(0,m.s-v*DT);if(m.s<=0)m.bw=0;}else m.s+=v*DT;if(mbase(m.k)==="gnome")m.g=Math.min(2.2,(m.g||1)+v*DT*.022);
      p=pos(m.r,m.s);var ed=Math.min(1,(RT[m.r].L-m.s)/4),o=aside(S,m,p,m.o*(1+(1-ed)*.9));m.x=p.x-p.dz*o;m.z=p.z+p.dx*o;m.f=Math.atan2(p.dx,p.dz)+(bw?Math.PI:0);if(m.jx||m.jz){var jl=Math.hypot(m.jx,m.jz),jk=Math.max(0,1-3*DT/(jl||1));m.jx*=jk;m.jz*=jk;if(jl<.1)m.jx=m.jz=0;m.x+=m.jx;m.z+=m.jz;}
      if(RT[m.r].L-m.s<1.3){came(S,m);if(S.gate>0){m.ph="gate";m.cd=.2;}else{m.ph="in";m.it=0;}}
    }else if(m.ph==="in"){                         /* 부서진 문을 지나 기지로 */
      var tx=m.o*1.2,tz=BASE.z-2.9,dx=tx-m.x,dz=tz-m.z,d=Math.hypot(dx,dz),v2=spd(m)*DT;
      if(d<.3){m.ph="base";m.cd=.2;m.f=0;}else{m.x+=dx/d*Math.min(v2,d);m.z+=dz/d*Math.min(v2,d);m.f=Math.atan2(dx,dz);}
    }else{                                          /* 때리기: 수문장·성문·기지 */
      if(bl)m.f=Math.atan2(bl.x-m.x,bl.z-m.z);else if(m.ph==="gate")m.f=Math.atan2(-m.x*.3,1);
      m.cd-=DT;if(m.cd<=0){m.cd=K.iv/(m.st>0?1-m.sl*.6:1);var dm=K.d*S.dm*(m.el?ELD:1)*(mbase(m.k)==="gnome"?m.g||1:1)*(m.chg&&!bl?3:1)*(bl&&isWall(bl.k)&&mbase(m.k)==="ram"?2.5:1)*(bl?rageOf(S,m):1)*(m.wkt>0?1-m.wk:1);if(m.k==="gloom"&&!bl&&m.ph==="gate")dm=GATEHP/GL.gate;if(m.chg&&!bl)m.chg=0;
        E({e:"matk",id:m.id,w:K.ht});var q={ty:"g",d:dm,mk:m.k};if(bl){q.bid=bl.id;q.mid=m.id;}later(S,K.ht,q);}
    }
  }
}
/* ───── 보스의 특별 공격 ─────
   m.bc 다음 공격까지, m.cs 예고 중인 공격 {k,t,T,…}, m.opn 약점이 열린 시간(받는 피해 1.5배, 움직이지 못함), m.pb 따로 부서지는 부품(종·눈덩이)의 체력.
   타워가 걸리는 것은 numb(멈춤)·drag(공격이 느려짐). 막아 내면 걸리지 않고, 풀린 뒤 ZGAP 초 동안은 다시 멈추지 않으며, 느려짐은 겹치지 않고 센 쪽만 */
var ZGAP=6,SPQ={bram:8,bowl:11,bgol:12,bking:13,gloom:11};
function numb(S,t,k,sec){if(TK[t.k].dev&&k!=="slam"||t.dn>0||t.gone||t.go||t.zz>0||t.prc>0||t.blk>0||t.zi>S.t&&t.zi-S.t<60)return false;if(S.T.some(function(q){return q._s&&q._s.brave&&!(q.dn>0)&&dist(q,t)<=q._s.R;}))sec*=.4;t.zz=t.zm=sec;t.zk=k;t.zi=S.t+sec+ZGAP;E({e:"numb",id:t.id,k:k,t:sec});return true;}
function drag(S,t,x,sec){if(t.dn>0||TK[t.k].dev||t.gone)return;if(t.lz>0&&t.lx>x)return;if(!(t.lz>0))E({e:"drag",id:t.id,t:sec});t.lz=t.lm=sec;t.lx=x;}
function opened(S,m,sec,why){m.cs=null;m.dash=0;m.opn=sec*(m.x3&&why==="melt"?2:1);m.bk="";E({e:"bopen",id:m.id,k:m.k,why:why,t:m.opn});}
/* 멈춤은 3분의 1만, 6초에 한 번. 끌려 내려와도 5초까지 */
function bossEase(S,m){
  var o=m.sp0||0;if(m.stn>o+.05){if(S.t<(m.sq||0)){m.stn=o;m.frz=Math.min(m.frz||0,o);}else{m.stn=Math.max(o,m.stn/3);m.frz=Math.min(m.frz||0,m.stn);m.sq=S.t+6;}}m.sp0=Math.max(0,(m.stn||0)-DT);
  if(m.gr>5&&m.k!=="weas")m.gr=5;if(m.fly&&m.gr>0&&m.cs){m.cs=null;m.bc=5;E({e:"bstop",id:m.id});}
}
function hub(S,m,far,r){var b=null,bn=0;S.T.forEach(function(t){if(TK[t.k].dev||t.dn>0||t.go||dist(t,m)>far)return;var n=0,x=0,z=0;S.T.forEach(function(q){if(!TK[q.k].dev&&!(q.dn>0)&&dist(q,t)<r){n++;x+=q.x;z+=q.z;}});if(n>bn){bn=n;b={x:x/n,z:z/n,n:n};}});return b;}
function near2(S,x,z,k,R,f){return S.T.some(function(t){return t.k===k&&t.hp>0&&!(t.dn>0)&&!t.go&&!(t.zz>0)&&(!f||f(t))&&Math.hypot(t.x-x,t.z-z)<=(R||t._s&&t._s.R||0);});}
/* 예고 중에 맞음: 부품이 먼저 부서지거나 공격이 끊김 */
function bossHurt(S,m,d,o){
  var c=m.cs,he=o.src==="hero";if(c.k==="pour"||c.k==="smash"){if(he){c.hh=(c.hh||0)+(o.hh||1);if(c.hh>=2&&!c.cut){c.cut=1;c.r*=.65;E({e:"bcut",id:m.id});}}return d;}if(c.k==="forge"){c.dm=(c.dm||0)+d;if(c.dm>=m.mh*HLP.chal.hit){forgeOff(S,m,1);}return d;}if(c.k==="plow"){c.dm=(c.dm||0)+d;if(c.dm>=c.nd){opened(S,m,GNP.beet.open,"flip");m.bc=4;if(S.gn)sendOut(S,m.pn,0);return d;}}if(he)c.hh=Math.min(3,(c.hh||0)+(o.hh||1));
  if(c.k==="paw"&&he&&c.hh===2&&!c.cut){c.cut=1;c.s1=c.s0+(c.s1-c.s0)*.5;E({e:"bcut",id:m.id});}
  if(c.k==="lift"&&he&&c.hh===3){opened(S,m,2,"arm");m.bc=SPQ.bgol;return d;}
  if(c.k==="ball"&&he)d*=1.5;
  if(c.k==="whip"&&he&&c.hh===3&&!c.cut){c.cut=1;c.w*=.5;E({e:"bcut",id:m.id});}
  if(c.k==="harp"&&(he&&c.hh===3||!he&&loud(S,o))){opened(S,m,GNP.moth.open,"harp");m.bc=GNP.moth.iv*.7;return d;}
  if((c.k==="bell"||c.k==="ball"&&c.t>.8)&&m.pb>0){m.pb-=d*(he&&(c.k==="ball"||S.h.wp==="sling")?2:1);if(m.pb<=0){m.pb=0;if(c.k==="bell"){m.nb1=1;tire(S,m);}m.bc=SPQ[m.k];opened(S,m,c.k==="bell"?3:4,c.k);}}
  if(m.k==="bgol"&&!m.nt2)tower3(S,m,o);
  return d;
}
function loud(S,o){if(o.src==="racc")return true;var t=o.by&&byId(S.T,o.by);return !!t&&(t.k==="racc"&&!UN[t.v]||/^(peac|belA|belB|crnB)$/.test(t.v));}
function tower3(S,m,o){if((o.src==="beav"||o.src==="roll")&&o.d>0&&!(m.th>S.t)){m.th=S.t+1;m.tn=(m.tn||0)+1;if(m.tn>=5){m.nt2=1;opened(S,m,2.5,"tower");m.bc=SPQ.bgol;}}}
/* 종을 치고 나면 지친 부엉이 대장이 5초 동안 땅에 내려앉음: 땅만 때리는 타워도 이때는 맞힘(미리보기 85) */
var REST=5;
function tire(S,m){m.gr=Math.max(m.gr||0,REST);m.gsl=0;E({e:"ground",id:m.id,rest:1});}
function bossCast(S,m,k,T,o){m.cs={k:k,t:0,T:T};for(var i in o)m.cs[i]=o[i];var e={e:"bcast",id:m.id,k:k,T:T};for(i in o)e[i]=o[i];E(e);}
/* 참이면 이번에는 걷거나 때리지 않음 */
function bossStep(S,m){
  if(MK[m.k].hl)return hellBoss(S,m,MK[m.k]);
  var c=m.cs,K=MK[m.k],L=RT[m.r].L,p,i,q=SPQ[m.k]*(m.xk==="rush"?.75:1);
  if(m.bc==null)m.bc=m.k==="bram"?6:m.k==="bking"?9:7;
  if(m.dash){                                       /* 돌진 */
    m.s+=9.5*DT;p=pos(m.r,m.s);m.x=p.x;m.z=p.z;m.f=Math.atan2(p.dx,p.dz);
    for(i=0;i<S.T.length;i++){var t=S.T[i],s=t._s;if(!s||t.dn>0||t.hp<=0||t.gone||Math.hypot(t.x-m.x,t.z-m.z)>1.7)continue;
      if(s.pad){devUse(S,t);opened(S,m,2.5,"slip");return true;}
      if(s.cap&&!(t.op>0)){m.s-=.5;var w=isWall(t.k);later(S,.01,{ty:"g",bid:t.id,mid:m.id,d:t.mh*(w?.6:.35)});opened(S,m,w?(t.u||TK[t.k].g?4:3):2.5,w?"wall":"wal");return true;}}
    if(m.s>=m.dash||L-m.s<1.3){m.dash=0;m.bc=q;E({e:"bland",id:m.id,k:"dash",x:m.x,z:m.z,r:1.6*C});S.T.forEach(function(t){if(dist(t,m)<1.6*C)numb(S,t,"stun",1.5);});if(L-m.s<1.3&&S.gate>0)later(S,.01,{ty:"g",d:K.d*2*S.dm,mk:m.k});}
    return true;}
  if(m.k==="bgol"){
    if(!m.nt2){m.ic=(m.ic==null?3:m.ic)-DT;if(m.ic<=0){m.ic=6;var n=S.M.filter(function(x){return x.bb&&x.hp>0;}).length;for(i=0;i<2&&n+i<8;i++){spawn(S,{k:"imp",r:m.r});var im=S.M[S.M.length-1];im.s=Math.max(0,m.s-1.2-i*.8);im.bb=1;im.o=i?.9:-.9;p=pos(im.r,im.s);im.x=p.x;im.z=p.z;}E({e:"bdrop",id:m.id});}}
    if(m.aq>0){m.aq-=DT;if(m.aq<=0)m.ar=K.ar+(m.x3?3:0);}
    else{if(m.wet>0||m.bu>0&&m.bh)m.mt=(m.mt||0)+DT;if(m.mt>=4||!(m.ar>0)){m.mt=0;m.ar=0;m.aq=14;opened(S,m,4,"melt");m.bc=Math.max(m.bc,5);return true;}}}
  if(GNP[m.k])return genBoss(S,m,K,L);
  if(m.k==="gloom")gloomAdds(S,m);
  if(m.co)return coilStep(S,m);
  if(m.k==="bking"&&!m.p2&&m.hp<m.mh*.5){m.p2=1;m.ci=1;opened(S,m,2,"half");m.bc=4;return true;}   /* 일어나면 감아 당기기부터: 뒤에 두면 거의 못 보고 끝남 */
  if(c){c.t+=DT;
    if(c.t<c.T)return true;
    m.cs=null;m.bc=q;
    if(m.k==="gloom"){gloomLand(S,m,c);return true;}
    if(c.k==="whip"){whipLand(S,m,c);return true;}if(c.k==="coil"){coilLand(S,m,c);return true;}
    if(c.k==="paw"){m.dash=Math.min(c.s1,L-1.2);E({e:"charge",id:m.id});}
    else if(c.k==="bell"){E({e:"bland",id:m.id,k:"bell",x:c.x,z:c.z,r:c.r});S.T.forEach(function(t){if(Math.hypot(t.x-c.x,t.z-c.z)>c.r)return;if(UN[t.v]&&UN[t.v].g>3)later(S,.05,{ty:"g",bid:t.id,mid:m.id,d:legHit(S,t,.25)});numb(S,t,"ice",near2(S,t.x,t.z,"flame",1.8*C)?1:near2(S,t.x,t.z,"deer",0,function(d){return d!==t;})?2:4);});tire(S,m);}
    else if(c.k==="lift"){E({e:"bland",id:m.id,k:"slam",x:c.x,z:c.z,r:c.r});S.T.slice().forEach(function(t){var dx=t.x-m.x,dz=t.z-m.z,d=Math.hypot(dx,dz);if(d>c.r||d>1&&(dx*Math.sin(m.f)+dz*Math.cos(m.f))/d<.2)return;if(TK[t.k].dev){if(isWall(t.k))later(S,.01,{ty:"g",bid:t.id,mid:"",d:t.mh*.4});else numb(S,t,"slam",5);}else drag(S,t,.3,5);});}
    else if(c.k==="breath"){var h=S.T.some(function(t){return (t.k==="racc"||t.k==="alp")&&t._s&&!(t.dn>0)&&dist(t,m)<=t._s.R;})?.5:1;E({e:"bland",id:m.id,k:"roar",x:m.x,z:m.z,r:c.r,h:h});S.M.forEach(function(x){if(x!==m&&dist(x,m)<c.r){x.hs=5;x.hx=1+.3*h;}});S.T.forEach(function(t){if(dist(t,m)<c.r)drag(S,t,.25*h,5);});}
    else if(c.k==="ball"){if(m.bk){opened(S,m,2,"wal");return true;}var me=near2(S,m.x,m.z,"flame",2.2*C)?near2(S,m.x,m.z,"flame",2.2*C,function(f){return f.u;})?0:.5:1;E({e:"bland",id:m.id,k:"ball",x:c.x,z:c.z,r:c.r,w:.75,h:me});if(me)legs(S).forEach(function(t){if(Math.hypot(t.x-c.x,t.z-c.z)<=c.r)later(S,.75,{ty:"g",bid:t.id,mid:m.id,d:legHit(S,t,.35*me)});});if(me)later(S,.75,{ty:"n",x:c.x,z:c.z,r:c.r,k:"snow",sec:4*me});}
    if(m.k!=="bowl")m.rs=c.k==="lift"?.92:c.k==="ball"?.86:.7;return true;}
  if(m.rs>0){m.rs-=DT;if(m.rs<=0&&m.nx){opened(S,m,m.nx==="cut"?GL.cut:GL.mask,m.nx);if(m.nx==="mask"){m.nm=1;m.hh=0;m.mx3=0;}m.nx="";}return true;}   /* 크게 친 뒤 잠깐 숨 고르기 */
  m.bc-=DT;if(m.k==="gloom"&&m.ph==="walk"&&gloomWall(S,m))return true;if(m.bc>0||m.ph!=="walk")return false;
  if(m.k==="gloom")return gloomCast(S,m);
  if(m.k==="bram"){if(m.bk||L-m.s<5){return false;}bossCast(S,m,"paw",2,{s0:m.s,s1:Math.min(m.s+6*C,L-1.2),r:m.r});}
  else if(m.k==="bowl"){if(m.gr>0)return false;var b=m.nb1?null:nearLeg(S,m,5*C,1)||hub(S,m,5*C,2*C);if(!b){m.bc=1;if(m.nb1||(m.mi=(m.mi||0)+1)>5){m.mi=0;tire(S,m);m.bc=q;}return false;}m.mi=0;m.pb=m.pm=m.mh*.25;bossCast(S,m,"bell",2.5,{x:b.x,z:b.z,r:2*C});}
  else if(m.k==="bgol"){if(!S.T.some(function(t){return dist(t,m)<2.8*C;})){m.bc=1;return false;}bossCast(S,m,"lift",2.38,{x:m.x+Math.sin(m.f)*1.4*C,z:m.z+Math.cos(m.f)*1.4*C,r:2.7*C});}
  else if(KWON&&(m.ci=(m.ci||0)+1)%2===0&&(m.p2?coilCast:whipCast)(S,m))return true;
  else if(!m.p2)bossCast(S,m,"breath",2,{x:m.x,z:m.z,r:8*C});
  else{var g=nearLeg(S,m,7*C,1)||hub(S,m,7*C,1.8*C);if(!g){m.bc=1;return false;}m.pb=m.pm=m.mh*.08;m.f=Math.atan2(g.x-m.x,g.z-m.z);bossCast(S,m,"ball",3.34,{x:g.x,z:g.z,r:1.8*C});}
  return true;
}
/* 오펜스의 주인공: 따로 시키지 않으면 조의 뒤를 따라가고, 사거리가 짧은 무기는 맞힐 것에 다가감.
   부대가 모두 쓰러지면 지므로 혼자서는 이길 수 없음. 체력이 다하면 그 공격에서만 빠지고 다음 웨이브에 일어남 */
var HHP=110,HOLD=6;
function heroUp(S){S.h.dn=0;S.h.od=0;S.h.pb=0;}
function heroLead(S,L){
  var h=S.h,O=S.off,U=O.U.filter(function(u){return u.hp>0;}),n=[0,0],g,cx=0,cz=0,k=0,R=WP[h.wp].r*C,t=null,bd=1e9;
  if(h.od>0){if(Math.hypot(h.tx-h.x,h.tz-h.z)<.3)h.od-=DT;return 4.6;}
  if(!U.length)return 0;U.forEach(function(u){n[u.g]++;});g=h.g!=null&&n[h.g]?h.g:n[0]>=n[1]?0:1;h.g=g;
  U.forEach(function(u){if(u.g===g){cx+=u.x;cz+=u.z;k++;}});cx/=k;cz/=k;
  L.forEach(function(m){if(m.hp<=0)return;var d=gap(h,m);if(d<bd&&Math.hypot(m.x-cx,m.z-cz)-(m.b?BK[m.k].rad:0)<9){bd=d;t=m;}});
  if(t){if(bd<=R*.92){h.tx=h.x;h.tz=h.z;return 0;}h.tx=t.x;h.tz=t.z;return 3.2;}
  var dx=h.x-cx,dz=h.z-cz,d=Math.hypot(dx,dz)||1;if(d<=3.2){h.tx=h.x;h.tz=h.z;return 0;}
  h.tx=cx+dx/d*2.8;h.tz=cz+dz/d*2.8;return Math.min(5.2,1.4+(d-2.8)*1.6);
}
function heroStep(S,L){
  var off=S.ph==="off",h=S.h;if(off&&h.dn){h.mv=0;return;}
  if(h.cl&&!off&&coolStep(S,h))return;
  var spd=off?heroLead(S,L):4.6,dx=h.tx-h.x,dz=h.tz-h.z,d=Math.hypot(dx,dz),W=WP[h.wp],mv=false;
  if(h.pb>0){var k=Math.min(h.pb,9*DT);h.pb-=k;h.x=Math.max(-21,Math.min(21,h.x+h.px*k));h.z=Math.min(20,h.z+h.pz*k);}
  else if(d>.08&&spd>0&&!(h.at>0)){var v=Math.min(d,spd*DT);h.x+=dx/d*v;h.z+=dz/d*v;h.f=Math.atan2(dx,dz);mv=true;}
  if(off)S.off.B.forEach(function(b){if(b.hp<=0)return;var r=BK[b.k].rad+.5,x=h.x-b.x,z=h.z-b.z,q=Math.hypot(x,z)||.01;if(q<r){h.x=b.x+x/q*r;h.z=b.z+z/q*r;}});
  h.mv=mv?1:0;if(h.at>0)h.at-=DT;h.cd-=DT;
  if(h.cd>0||mv&&h.wp!=="ball"&&d>1.2&&h.cd>-.35)return;
  var s={R:W.r*C,MIN:0,air:W.air,gnd:W.gnd,ty:"bolt",af:W.af},m=pick(S,h,s,L,1)[0];if(!m)return;
  var D=W.d*(1+.09*(S.w-1)),fl=Math.min(.45,dist(h,m)*.035);h.cd=W.iv;h.at=mv?0:.3;h.f=Math.atan2(m.x-h.x,m.z-h.z);
  E({e:"hatk",w:W.ht,k:h.wp,to:m.id});
  if(W.arc){L.forEach(function(q){if(q.hp>0&&okT(s,q)&&gap(h,q)<=s.R+.3){var da=Math.abs(((Math.atan2(q.x-h.x,q.z-h.z)-h.f+Math.PI*3)%(Math.PI*2))-Math.PI);if(da<1.35)later(S,W.ht,{id:q.id,d:D,bx:W.bx,push:q.b?0:W.push,airx:W.airx,src:"hero"});}});return;}
  if(W.ao){var p=lead(m,W.ht+fl),hi=m.fly&&!(m.gr>0)?m.id:undefined;   /* hi: 나는 몹을 노림(그 높이에서 터짐, 보이는 데만 씀) */
    later(S,W.ht+fl,{x:p.x,z:p.z,ao:W.ao*C,d:D,gnd:1,air:W.air,airx:W.airx,bx:W.bx,sl:W.sl,sd:W.sd,src:"hero",fx:h.wp,hi:hi});E({e:"shot",id:"hero",k:"h_"+h.wp,x:p.x,z:p.z,hi:hi,w:W.ht,fl:fl,arc:h.wp==="blaster"?1:0});}
  else{later(S,W.ht+fl,{id:m.id,d:D,airx:W.airx,bx:W.bx,src:"hero"});E({e:"shot",id:"hero",k:"h_"+h.wp,to:m.id,x:m.x,z:m.z,w:W.ht,fl:fl});}
}
function zones(S,L){
  for(var i=S.Z.length-1;i>=0;i--){var z=S.Z[i];z.t-=DT;if(ZG[z.k])zoneStep(S,z,L);
    if(z.k==="pool")L.forEach(function(m){if(m.hp<=0||m.b||m.fly&&!(m.gr>0)||dist(m,z)>z.r)return;m.ar=Math.max(0,(m.ar||0)-1.2*DT);if(mbase(m.k)==="gnome")m.g=Math.max(1,(m.g||1)-.1*DT);m.wet=3;hurt(S,m,z.d*DT,{pure:1,src:"deer",quiet:1});});
    if(z.k==="pool")L.forEach(function(m){if(m.b&&m.hp>0&&dist(m,z)<z.r+BK[m.k].rad){m.ar=Math.max(0,m.ar-DT);hurt(S,m,z.d*DT,{pure:1,quiet:1});}});
    if(z.k==="pool"&&(z.brk||z.dsl||z.brn))L.forEach(function(m){if(m.hp<=0||m.fly&&!(m.gr>0)||dist(m,z)>z.r+(m.b?BK[m.k].rad:0))return;if(z.brk)m.brk=z.brk;if(m.b)return;if(z.dsl)slow(m,z.dsl,.4);if(z.brn)burn(m,z.brn,z.d*z.brm);});
    if(z.k==="ice"||z.k==="thorn")L.forEach(function(m){if(m.hp<=0||m.fly&&!(m.gr>0)||dist(m,z)>z.r+(m.b?BK[m.k].rad:0))return;if(z.k==="thorn")hurt(S,m,z.d*DT,{pure:1,src:"squ",quiet:1});else if(!m.b)slow(m,z.sl,.3);});
    if(z.k==="cloud")L.forEach(function(m){if(m.hp<=0||m.b||dist(m,z)>z.r)return;if(m.fly&&!(m.gr>0)){slow(m,.35,.3);hurt(S,m,z.d*DT,{src:"aa",by:z.by,pure:1,quiet:1});}else slow(m,.15,.3);});
    if(z.k==="lava")lavaPool(S,z);
    if(z.k==="spin"){z.n-=DT;var zh=z.n<=0;if(zh)z.n=.3;L.forEach(function(m){if(m.hp<=0||m.b||dist(m,z)>z.r)return;slow(m,.7,.35);if(zh)apply(S,m,{d:z.d,src:"hero",hh:1,ao:1});});}
    if(z.t<=0)S.Z.splice(i,1);}
  /* 웅덩이는 P 에서 때가 되면 Z 로 */
}
function pools(S){for(var i=S.P.length-1;i>=0;i--){var p=S.P[i];if(p.ty!=="z")continue;p.t-=DT;if(p.t<=0){S.P.splice(i,1);S.Z.push({k:"pool",x:p.x,z:p.z,r:p.r,t:p.dur,m:p.dur,d:p.d,brk:p.brk,dsl:p.dsl,brn:p.brn,brm:p.brm});}}}

/* 몹이 부수지 않는 장치: 빙판(밟으면 느려짐), 그물 덫, 눈덩이 굴림대. 굴러가는 눈덩이는 S.RB */
function onRoad(m){return m.hp>0&&!(m.fly&&!(m.gr>0))&&m.ph==="walk";}
function devUse(S,t){if(t.fre>0)return;t.n--;if(t.n<=0){t.gone=1;t.dt=t.k==="net"?t._s.hold+.4:t.k==="roll"?1.6:.2;}}
/* 특수·고대 함정. t.cd 는 fire() 가 줄임(공용 강화의 속도까지) */
function ride(S,m){if(m.stn>1.6)return;var q=m.rd,a=Math.min(Math.PI,q.a+Math.PI/1.6*DT),k=a-q.a,c=Math.cos(k),n=Math.sin(k),x=m.x-q.x,z=m.z-q.z;q.a=a;m.x=q.x+x*c+z*n;m.z=q.z-x*n+z*c;m.f+=k;}
/* 녹은 물결의 빠르기, 눈사람의 걸음 */
var WSP=8,MSP=1.5,MHOLD=6;
/* 눈사람 S.MN: st 0 태어남 1 걷기 2 끌어안기 3 무너짐. 길 r 의 s 를 거슬러 걷다가 닿는 몹을 붙듦. 붙드는 시간도 그물처럼 되풀이하면 줄어듦 */
function menStep(S){var L=S.MN||(S.MN=[]),i,n,m,p,s;
  for(i=L.length-1;i>=0;i--){n=L[i];n.t+=DT;
    if(n.st===3){if(n.t>=2.4)L.splice(i,1);continue;}
    if(n.st===0){if(n.t>=.8){n.st=1;n.t=0;}continue;}
    if(n.st===1){m=null;S.M.forEach(function(q){if(!onRoad(q)||q.r!==n.r||q.hg&&q.hg!==n.id||q.bk||q.cw>0||(q.nh_||0)>=3||q.s>n.s+1.5)return;if(!m||q.s>m.s)m=q;});
      if(m){var g=.93+(MK[m.k].big?.6:0);if(n.s-m.s<=g&&Math.hypot(m.x-n.x,m.z-n.z)<g+1.6){n.st=2;n.t=0;n.to=m.id;m.hg=n.id;n.T=MHOLD*[1,.6,.3][m.nh_||0]*(MK[m.k].boss?.3:1);m.nh_=(m.nh_||0)+1;n.f=Math.atan2(m.x-n.x,m.z-n.z);E({e:"hug",id:n.id,to:m.id});continue;}
        if(n.s-m.s>g*.8){n.s-=MSP*DT;n.o+=(m.o*1.9-n.o)*Math.min(1,DT*1.5);}}
      else if(n.s>n.s0-3*C)n.s-=MSP*DT;
      p=pos(n.r,Math.max(0,n.s));n.x=p.x-p.dz*n.o;n.z=p.z+p.dx*n.o;n.f=Math.atan2(-p.dx,-p.dz);if(n.t>40||n.s<=0)n.hp=0;}
    else{m=byId(S.M,n.to);s=m&&MK[m.k];if(m&&m.hp>0&&m.ph==="walk"&&!(m.cw>0)&&n.t<n.T){m.stn=Math.max(m.stn||0,.12);m.sp0=9;n.hp-=s.d/s.iv*S.dm*DT;}else n.hp=0;}
    if(n.hp<=0){m=n.to&&byId(S.M,n.to);if(m){m.hg="";m.sp0=0;}n.st=3;n.t=0;E({e:"mfall",id:n.id,x:n.x,z:n.z});boomAt(S,{x:n.x,z:n.z,ao:1.9,d:n.d,gnd:1,src:"roll",by:n.by},S.M);lay(S,"ice",n.x,n.z,1.9,5,{sl:.45,sn:1});}
  }}
/* 태엽 심장: 함정 하나를 한 번 더. 0.1초씩 어긋나게 */
function again(S,t){var s=t._s;if(!s||t.gone||t.dn>0)return;t.fre=1;E({e:"again",id:t.id});
  if(t.k==="flame"||t.k==="steam")t.ov=2;else if(t.k==="firegate"){if(!(t.op>0))t.fc=6;}else if(isWall(t.k))t.hp=Math.min(t.mh,t.hp+t.mh*.12);else if(t.k==="ice")S.M.forEach(function(m){if(onRoad(m)&&Math.hypot(m.x-t.x,m.z-t.z)<1.9)m.ice="";});else t.cd=0;}
function trapStep(S){
  menStep(S);
  S.T.forEach(function(t){var K=TK[t.k],s=t._s,L,i;if(!K.g&&K.dev){if(t.fre>0)t.fre-=DT;if(t.ov>0)t.ov-=DT;if(t.ag>0){t.ag-=DT;if(t.ag<=0)again(S,t);}}if(!K.g||!s||t.dn>0||t.hp<=0)return;
    function on(r){return S.M.filter(function(m){return onRoad(m)&&Math.hypot(m.x-t.x,m.z-t.z)<r;});}
    if(t.fre>0)t.fre-=DT;if(t.ag>0){t.ag-=DT;if(t.ag<=0)again(S,t);}
    if(t.k==="sluice"){if(t.cd>0)return;L=[];SPOT[t.s2].rs.forEach(function(q){var n=S.M.filter(function(m){return onRoad(m)&&m.r===q[0]&&m.s<q[1]+1&&m.s>q[1]-(s.len*.8+1)*CELL;}).length;if(n)L.push(q);});if(!L.length)return;t.cd=s.iv;E({e:"sluice",id:t.id});var hs=[];
      SPOT[t.sp].rs.forEach(function(q){if(L.some(function(o){return o[0]===q[0];}))S.RB.push({id:"b"+S.nid++,wv:1,r:q[0],s:q[1]+CELL*.6,s1:Math.max(0,q[1]-s.len*CELL),w:.8,rad:1.5,d:s.d,by:t.id,h:hs});});}
    else if(t.k==="maker"){if(t.cd>0||(S.MN||[]).filter(function(q){return q.by===t.id&&q.st<3;}).length>=s.men)return;var mr=null;S.M.forEach(function(m){if(!onRoad(m))return;SPOT[t.sp].rs.forEach(function(q){if(q[0]===m.r&&m.s<q[1]-1.5&&(!mr||q[1]-m.s<mr.d))mr={d:q[1]-m.s,r:q[0],s:q[1]};});});if(!mr)return;t.cd=s.iv;E({e:"make",id:t.id,v:(S.nid+1)%2});
      later(S,1.98,{ty:"mn",o:{id:"b"+S.nid++,by:t.id,r:mr.r,s:mr.s,s0:mr.s,o:0,x:t.x,z:t.z,f:Math.atan2(-SPOT[t.sp].dx,-SPOT[t.sp].dz),hp:s.hp,d:s.d,st:0,t:0,v:S.nid%2}});}
    else if(t.k==="heart"){if(t.cd>0||!S.M.length)return;t.cd=s.iv;E({e:"heart",id:t.id});later(S,.8,{x:t.x,z:t.z,ao:s.AO,gnd:1,d:s.d,src:"roll",by:t.id});i=0;S.T.forEach(function(q){if(q!==t&&TK[q.k].dev&&!q.gone&&!(q.dn>0))q.ag=.8+.1*i++;});}
    else if(t.k==="swing"){if(t.cd<=0&&on(2.5).length){t.cd=s.iv;E({e:"swing",id:t.id,w:.55});later(S,.55,{x:t.x,z:t.z,ao:2.7,gnd:1,d:s.d,psm:s.ps,src:"roll",by:t.id,fx:"swing"});}}
    else if(t.k==="steam"){L=on(2.2);L.forEach(function(m){m.ar=Math.max(0,(m.ar||0)-1.6*DT);m.mk=Math.max(m.mkt>0?m.mk:0,.25);m.mkt=4;hurt(S,m,s.d*DT*(t.ov>0?3:1),{pure:1,src:"flame",by:t.id,quiet:1});});if(t.ov>0)t.ov-=DT;t.fx=0;if(L.length&&!(t.sh>0)){t.sh=1.3;E({e:"steam",id:t.id});}if(t.sh>0)t.sh-=DT;}
    else if(t.k==="skynet"){if(t.cd>0)return;L=S.M.filter(function(m){return m.hp>0&&m.fly&&!(m.gr>0)&&dist(m,t)<=s.R;}).sort(function(a,b){return prog(a)-prog(b);}).slice(0,s.up);if(!L.length)return;t.cd=s.iv;t.f=Math.atan2(L[0].x-t.x,L[0].z-t.z);
      L.forEach(function(m,n){var fl=.12+.25+Math.min(.35,dist(m,t)*.03);later(S,fl+n*.05,{id:m.id,gt:5,gw:"n",d:s.d,air:1,gnd:1,src:"aa",by:t.id});E({e:"shot",id:t.id,k:"skynet",to:m.id,x:m.x,z:m.z,w:.12+n*.05,fl:fl-.12});});}
    else if(t.k==="fixwall"){if(S.t-(t.lh||-9)<3)return;var need=t.hp<t.mh;t.hp=Math.min(t.mh,t.hp+t.mh*.06*DT);
      S.T.forEach(function(q){if(q===t||!TK[q.k].dev||q.gone||q.dn>0||dist(q,t)>2.2*C)return;if(isWall(q.k)&&q.hp<q.mh&&S.t-(q.lh||-9)>3){q.hp=Math.min(q.mh,q.hp+q.mh*.03*DT);need=true;}});
      if(!(t.sh>0)){t.sh=5;L=S.T.filter(function(q){return q._s&&q._s.use&&!q.gone&&q.n<q._s.use&&dist(q,t)<=2.2*C;}).sort(function(a,b){return a.n/a._s.use-b.n/b._s.use;})[0];if(L){L.n=Math.min(L._s.use,L.n+(L.k==="ice"?3:1));need=true;E({e:"refill",id:L.id});}if(need)E({e:"fix",id:t.id});}t.sh-=DT;}
    else if(t.k==="firegate"){if(t.op>0){t.op-=DT;t.fx=(t.fx||0);t.sq=(t.sq||0)-DT;if(t.sq<=0){t.sq=.4;on(3.6).forEach(function(m){burn(m,2.5,s.d*.7);hurt(S,m,s.d,{src:"flame",by:t.id,ao:1});});}if(t.op<=0){t.op=0;t.fc=0;E({e:"gclose",id:t.id});}return;}
      if(t._n>0||t.fc>0)t.fc=(t.fc||0)+DT*s.sx;if(t.fc>=6){t.op=3;t.sq=.35;E({e:"gopen",id:t.id});S.M.forEach(function(m){if(m.bk===t.id){m.bk="";m.nb=t.id;}});}}
    else if(t.k==="turn"){if(t.cd>0||!on(1).length)return;L=on(1.75).filter(function(m){return !m.rd&&!(m.bw>0);});var R=L.filter(function(m){return !MK[m.k].big&&(m.pu||0)<8;}).sort(function(a,b){return dist(a,t)-dist(b,t);}).slice(0,s.ride);if(!R.length&&!L.length)return;t.cd=s.iv;
      L.forEach(function(m){if(R.indexOf(m)<0){slow(m,.5,2);return;}var sp=null;SPOT[t.sp].rs.forEach(function(q){if(q[0]===m.r&&(!sp||Math.abs(q[1]-m.s)<Math.abs(sp[1]-m.s)))sp=q;});if(!sp)return;
        m.stn=2;m.rd={x:t.x,z:t.z,a:0};m.s=Math.max(0,2*sp[1]-m.s);m.o=-m.o;m.bk="";m.bw=back_(m,3)*C;hurt(S,m,s.d,{src:"ice",by:t.id});});E({e:"turn",id:t.id,to:R.map(function(m){return m.id;})});}
    else if(t.k==="flak"){if(t.cd>0)return;L=S.M.filter(function(m){return m.hp>0&&m.fly&&!(m.gr>0)&&dist(m,t)<=s.R;});if(!L.length)return;var b=null,bn=-1;L.forEach(function(m){var n=L.filter(function(q){return dist(m,q)<s.AO;}).length-prog(m)*.02;if(n>bn){bn=n;b=m;}});t.cd=s.iv;var g=lead(b,1);t.f=Math.atan2(g.x-t.x,g.z-t.z);
      later(S,.75,{ty:"c",x:g.x,z:g.z,r:s.AO,dur:s.dur,d:s.d,by:t.id});E({e:"shot",id:t.id,k:"flak",x:g.x,z:g.z,w:.12,fl:.6,arc:0,hi:1});E({e:"shot",id:t.id,k:"flak",x:g.x+.8,z:g.z+.5,w:.3,fl:.45,h2:1,hi:1});}
  });
}
function devStep(S){
  var i,b;for(i=S.T.length-1;i>=0;i--){var t=S.T[i],s=t._s;if(!s||!s.use)continue;
    if(t.gone){t.dt-=DT;if(t.dt<=0){S.T.splice(i,1);E({e:"tdown",id:t.id,k:t.k,x:t.x,z:t.z});}continue;}
    if(s.pad)S.M.forEach(function(m){if(t.gone||!onRoad(m)||Math.hypot(m.x-t.x,m.z-t.z)>1.35)return;if(m.k==="share"){m.hs=2;m.hx=1.35;return;}slow(m,s.sl,s.sd);
      if(m.ice!==t.id){m.ice=t.id;E({e:"slip",id:t.id,to:m.id});if(s.d)hurt(S,m,s.d,{src:"ice"});combo(S,m,{cold:1,src:"ice"});devUse(S,t);}});
    else if(s.trap&&t.cd<=0){var L=S.M.filter(function(m){return onRoad(m)&&!MK[m.k].big&&!(m.stn>0)&&!((m.nh_||0)>=3)&&Math.hypot(m.x-t.x,m.z-t.z)<1.5;});
      if(L.some(function(m){return Math.hypot(m.x-t.x,m.z-t.z)<.7;})){L=L.sort(function(p,q){return dist(p,t)-dist(q,t);}).slice(0,s.trap);t.cd=s.iv+s.hold;
        L.forEach(function(m){m.stn=s.hold*[1,.6,.3][m.nh_||0];m.nh_=(m.nh_||0)+1;m.bk="";m.nt=t.id;if(s.mk){m.mk=Math.max(m.mkt>0?m.mk:0,s.mk);m.mkt=s.hold;}});E({e:"net",id:t.id,to:L.map(function(m){return m.id;}),w:s.hold});devUse(S,t);}}
    else if(s.ball&&t.cd<=0){var sp=null,bn=0;SPOT[t.sp].rs.forEach(function(q){var n=S.M.filter(function(m){return onRoad(m)&&m.r===q[0]&&m.s<q[1]-1.5&&m.s>q[1]-s.r*C*.8;}).length;if(n>bn){bn=n;sp={r:q[0],s:q[1]};}});if(sp){t.cd=s.iv;
      S.RB.push({id:"b"+S.nid++,r:sp.r,s:sp.s,s1:Math.max(0,sp.s-s.r*C),w:.75,rad:s.ball,d:s.d,bst:s.bst||0,by:t.id,h:[]});E({e:"roll",id:t.id,w:.75});devUse(S,t);}}
  }
  for(i=S.RB.length-1;i>=0;i--){b=S.RB[i];if(b.w>0){b.w-=DT;continue;}b.s-=(b.wv?WSP:7.5)*DT;var p=pos(b.r,Math.max(0,b.s));b.x=p.x;b.z=p.z;
    S.M.forEach(function(m){if(!onRoad(m)||b.h.indexOf(m.id)>=0||Math.hypot(m.x-b.x,m.z-b.z)>b.rad+.55)return;b.h.push(m.id);if(b.wv){hurt(S,m,b.d,{src:"ice",by:b.by});m.bu=0;if(m.hp>0){m.cw=MK[m.k].boss?back_(m,1)*C:back_(m,Math.max(2,(b.s-b.s1)/C))*C;slow(m,.35,3);}return;}apply(S,m,{d:b.d,psm:.6,src:"roll"});});
    if(b.s<=b.s1){S.RB.splice(i,1);E({e:b.wv?"wend":"rend",id:b.id,x:b.x,z:b.z,r:(b.bst||0)*C});if(b.bst)boomAt(S,{x:b.x,z:b.z,ao:b.bst*C,d:b.d,gnd:1,psm:1.2,src:"roll"},S.M);}}
}
/* 전투 중에 옮기기: 고른 빈자리로 달려감. 달리는 동안(t.go)은 쏘거나 막거나 돕지 못하고, 닿으면 바로 다시 옮길 수 있음(사용자, 12-28: 값 없이 옮기기. SHCD 는 다시 옮기기까지의 초). 옮긴 지 BKT 초 안에는 원래 칸으로 되돌림 */
var SHCD=0,BKT=8,RUN={squ:4.6,ott:4,racc:3.8,peng:3.4,deer:3.6,alp:3.6,wal:2.7,beav:2.6};
/* 다른 타워와 장치를 비켜 가는 길: 곧은 줄에 걸리는 것마다 옆으로 도는 점을 하나씩 */
function runWay(S,t,g){
  var O=S.T.filter(function(q){return q!==t&&!q.go&&!q.gone;}),P=[g];
  function cut(a,b,n){if(n>3)return [b];var dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz)||1,h=null,hu=1e9;dx/=L;dz/=L;
    O.forEach(function(o){var u=(o.x-a.x)*dx+(o.z-a.z)*dz,s=(o.x-a.x)*-dz+(o.z-a.z)*dx;if(u>.4&&u<L-.4&&Math.abs(s)<1.15&&u<hu){hu=u;h={o:o,s:s};}});
    if(!h)return [b];var k=h.s>0?-1.5:1.5,m={x:h.o.x-dz*k,z:h.o.z+dx*k};return cut(a,m,n+2).concat(cut(m,b,n+1));}
  P=cut({x:t.x,z:t.z},g,0);return P.map(function(p){return [+p.x.toFixed(2),+p.z.toFixed(2)];});
}
function shiftNo(S,t){return !t||TK[t.k].dev?"no":t.mg||t.mb?"mg":t.dn>0||t.hp<=0?"dn":t.zz>0?"zz":t.go?"go":t.mc>0?"cd":"";}
function backOk(S,t){var o=t&&t.os;return !!o&&S.ph==="def"&&o.w===S.w&&S.t-o.at<BKT&&!t.mg&&!t.mb&&!(t.dn>0||t.zz>0)&&t.hp>0&&!placeNo(S,t.k,o.sp,t.id);}
function runStep(S,t){
  if(t.mc>0)t.mc=Math.max(0,t.mc-DT);if(!t.go)return;
  var g=t.go[0],dx=g[0]-t.x,dz=g[1]-t.z,d=Math.hypot(dx,dz),v=RUN[t.k]*(t.mb||t.mg?2.2:1)*DT;if(d>.01)t.f=Math.atan2(dx,dz);
  if(d<=v){t.x=g[0];t.z=g[1];t.go.shift();if(!t.go.length){delete t.go;if(t.mb||t.mg)return;if(SHCD)t.mc=SHCD;else delete t.mc;t.cd=Math.max(t.cd||0,.4);E({e:"stand",id:t.id,x:t.x,z:t.z});}}else{t.x+=dx/d*v;t.z+=dz/d*v;}
}
function defStep(S){
  for(var g_=0;S.gl&&g_<S.M.length;g_++)if(S.M[g_].tf>0){gloomTurn(S,S.M[g_]);return;}
  S.hw=Math.min(100,(S.hw==null?HW.start:S.hw)+HW.rg*DT);if(S.hgp>0)S.hgp-=DT;
  S.t+=DT;bqStep(S);lavaStep(S);
  while(S.Q.length&&S.Q[0].t<=S.t)spawn(S,S.Q.shift());
  mergeStep(S);S.T.forEach(function(t){runStep(S,t);if(t.zz>0){t.zz-=DT;if(t.zz<=0){t.zz=0;E({e:"wake",id:t.id});}}if(t.lz>0)t.lz-=DT;if(t.wnd>0)t.wnd-=DT;if(t.ldr>0){t.ldr-=DT;if(t.ldr<=0){t.ldr=0;E({e:"ladx",id:t.id,x:t.x,z:t.z});}}t._s=t.go||t.mg||t.mb||onLava(S,t)||t.zz>0&&!TK[t.k].cap&&!t.gone?null:sOf(S,t);t._n=0;if(t.dn>0){t.dn-=DT;if(t.dn<=0){t.dn=0;t.hp=t.mh*.6;E({e:"tup",id:t.id});}}});
  S.M.forEach(function(m){m.nh=0;if(m.bk){var t=byId(S.T,m.bk);if(t)t._n++;}});
  S.T.forEach(function(t){if(t.k==="alp"&&t._s&&t._s.nh)S.M.forEach(function(m){if(dist(m,t)<=t._s.R)m.nh=Math.max(m.nh,t._s.nh);});});
  if(S.gl)gloomStep(S);if(S.gn)genStep(S);S.ldn=0;if(ICE.length)S.T.forEach(function(t){if(t.ldr>0)S.ldn++;});
  prep(S,S.T);mobStep(S);if(S.ph!=="def")return;
  S.T.forEach(function(t){if(t.dn>0||t.hp<=0||t.go||t.mg||t.mb||t.zz>0||!t._s)return;fire(S,t,t._s,S.M,asMul(S,t,S.T)*(onStone(S,t)?1+HLP.lava.buf:1)*(t.lz>0?1-t.lx:1),t.ov>0?1.8:1);});
  trapStep(S);devStep(S);heroStep(S,S.M);pools(S);tick_P(S,S.M);if(S.ph!=="def")return;zones(S,S.M);
  S.M=S.M.filter(function(m){return m.hp>0;});
  if(!S.Q.length&&!S.M.length&&!(S.gl&&S.gl.ph<2))defWin(S);
}
function defWin(S){
  bqStep(S,1);
  var bonus=435+91*S.w,cr;S.T.slice().forEach(function(t){if(t.mg)mergeEnd(S,t);});S.T.forEach(function(t){if(t.k==="alp"&&(cr=sOf(S,t).crate)){cr=gain(S,cr*2);tr("ab",{x:t.x,z:t.z,n:cr});}});bonus=gain(S,bonus);if(S.gate>=GATEHP)S.st.cl=(S.st.cl||0)+1;E({e:"defwin",earn:S.earn,bonus:bonus});
  waveLog(S);S.last={earn:S.earn,kill:S.ek||0,bonus:bonus,gate:S.gate,base:S.base};S.base=Math.min(BASEHP,S.base+BASEHP*.12);
  S.P=[];S.Z=[];S.RB=[];S.MN=[];S.T=S.T.filter(function(t){var q;if(t.go){delete t.go;q=seat(t.k,SPOT[t.sp]);t.x=q.x;t.z=q.z;}t.mc=0;return !t.gone;});S.M=[];
  if(offAt(S.w)){toPlan(S);return;}
  S.K=S.T;S.st.best=S.w;S.w++;prepWave(S);
}
/* 공격 준비로: 놓인 타워가 부대가 됨 */
function toPlan(S){
  var c=campOf(S.seed,S.w);S.off={N:c.N,E:c.E,B:c.B,dm:S.ch?c.dm/campX(S.w):c.dm,U:S.T.filter(function(t){return !TK[t.k].dev;}).map(function(t){return {id:"u"+t.id.slice(1),k:t.k,v:t.v||"",b:t.b||0,tr:(t.tr||[]).slice(),g:0,x:0,z:0,hp:1,mh:1};}),G:[],pin:[[],[]],path:[route(c,[]),route(c,[])],mp:MP.start,us:[0,0,0,0],gp:0,left:OFFT};
  S.K=S.T;S.T=[];S.po=0;S.ph="plan";S.t=0;S.hist=[];
}

/* ───── 전투력: 공격 때 우리 부대와 상대 진영의 세기. 초당 피해 합과 체력 합을 곱한 것의 제곱근. 둘이 같으면 반반보다 조금 유리하게 PWF 로 맞춤(봇으로 잼) ───── */
var PWF=3.487,PWA=.55,PWE=.3962;
function dpsOf(s){return (s.ty==="beam"?s.d2:s.iv?s.d/s.iv*U_.many(s):0)*(s.bx?1.25:1);}
function power(S,L){
  var d=0,h=0,as=0;(L||S.T).forEach(function(t){if(TK[t.k].dev)return;var s=stat(S,t.k,t.v,t.b,t.tr);d+=dpsOf(s)*s.sx;h+=s.hp;if(s.as)as+=s.as;});
  if(!d)return 0;var W=WP[S.h.wp];d+=W.d*(1+.09*(S.w-1))/W.iv;h+=HHP;return Math.round(Math.pow(d*(1+Math.min(.6,as))*h,PWA));
}
function foePower(seed,w,ch){
  var c=campOf(seed,w),d=0,h=0;if(ch)c.dm/=campX(w);c.B.forEach(function(b){if(!must(b))return;var K=BK[b.k];h+=b.hp*(1+(K.ar||0)*.08);d+=K.iv&&K.d?K.d*c.dm/K.iv*(1+(K.ao||0)*.6+(K.chain?.8:0)):b.k==="nest"?9*c.dm:0;});
  return Math.round(Math.pow(d*h,PWE)*PWF);
}
/* 세기 견주기: 0 위험, 1 비슷, 2 여유. 봇이 이긴 비율은 0.85배에서 두셋 가운데 하나, 같을 때 여섯 할, 1.45배부터 아홉 할 */
function odds(p,f){return p<f*.9?0:p<f*1.45?1:2;}
/* ───── 오펜스 ───── */
/* 공격하러 갈 때의 역할(사용자 결정 12-27). 방어에는 쓰지 않음.
   JAM 끌어당기기 유닛이 상대 탑을 멈춤: t 멈추는 초, iv 다시 던지기까지, n 한 번에 몇 탑. 멈췄던 탑은 JAMR 초 동안 다시 안 멈추고, 성채는 JAMC 배만. 멈춘 탑은 모두에게 JAMV[건 유닛의 등급] 배로 다침. 너구리 계열이 탑을 느리게 하는 힘은 DRGX 배
   HEAL 지원 유닛의 치유: r 1초에 되찾는 최대 체력의 몫, n 2초마다 가장 많이 다친 몇 명(0 은 범위 안 모두). 겹치면 가장 센 것만 */
var JAM={ott:{t:1.6,iv:4,n:1},ott_a:{t:2.8,iv:4.5,n:1},ott_b:{t:1.8,iv:4,n:1},orcA:{t:2.4,iv:4,n:1},lynx:{t:3,iv:5,n:2},turt:{t:3,iv:6,n:3},wolv:{t:4,iv:5,n:3},krak:{t:4,iv:7,n:5},hyun:{t:4.5,iv:9,n:6},narw:{t:4.5,iv:7,n:5}},JAMR=3,JAMC=.4,JAMV=[1.3,1.3,1.4,1.4,1.5,1.6,1.6],DRGX=1.35;
var HEAL={alp_b:{r:.036,n:0},cmlA:{r:.045,n:2},slot:{r:.055,n:3},phnx:{r:.07,n:5}},HEALT=2;
function roleOf(T,u){return T[UN[u.v]?u.v:u.v?u.k+"_"+u.v:u.k];}
function jam(S,b,sec,g){if(!b||b.hp<=0||b.jr>S.t)return false;sec*=b.k==="citadel"?JAMC:1;b.stn=Math.max(b.stn||0,sec);b.jr=S.t+sec+JAMR;b.jx=JAMV[g||0];return true;}
/* 상대 건물을 느리게. 방어 때 타워를 느리게 하는 drag 와 이름이 같아 그쪽이 듣지 않던 것을 나눔(미리보기 153) */
function dragB(b,x,sec){x=Math.min(.7,x*DRGX);b.as=Math.max(b.ast>0?b.as||0:0,x);b.ast=Math.max(b.ast||0,sec);}
/* 갈고리: 사거리 안에서 아직 안 멈춘 탑 가운데 가까운 것부터. 쏘는 탑을 먼저, 벽과 성채는 나중에 */
function jamStep(S,O,u,s){
  var J=roleOf(JAM,u),fl;if(!J)return;u.jc=(u.jc==null?.6:u.jc)-DT;if(u.jc>0||u.stn>0)return;
  var A=O.B.filter(function(b){return b.hp>0&&must(b)&&!(b.jr>S.t)&&!(b.stn>.3)&&gap(u,b)<=s.R+C;}).sort(function(a,b){return gap(u,a)+(BK[a.k].iv?0:a.k==="citadel"?60:30)-gap(u,b)-(BK[b.k].iv?0:b.k==="citadel"?60:30);}).slice(0,J.n);
  if(!A.length){u.jc=.25;return;}u.jc=J.iv;u.f=Math.atan2(A[0].x-u.x,A[0].z-u.z);if(!(u.cd>.6)){E({e:"atk",id:u.id,k:u.k,v:s.lv,w:.3,to:A[0].id});u.cd=Math.max(u.cd||0,.7);}
  A.forEach(function(b,i){fl=Math.min(.45,dist(u,b)*.04);later(S,.3+.1*i+fl,{ty:"jam",id:b.id,by:u.id,jt:J.t,g:UN[u.v]?UN[u.v].g:0,d:s.d*(UN[u.v]&&UN[u.v].g>4?.5:1),bx:s.bx,src:u.k});E({e:"shot",id:u.id,k:"hook"+(u.k==="ott"&&!UN[u.v]?s.lv||"":""),to:b.id,x:b.x,z:b.z,w:.3+.1*i,fl:fl});});
}
function healStep(S,live){
  var all=foesOf(S,live);
  live.forEach(function(u){var H=roleOf(HEAL,u),A;if(!H)return;u.hc=(u.hc==null?.5:u.hc)-DT;if(u.hc>0)return;
    A=all.filter(function(q){return q.hp<q.mh*.995&&dist(q,u)<=u._s.R&&!(q.hl>.1&&q.hr>=H.r);}).sort(function(a,b){return a.hp/a.mh-b.hp/b.mh;});if(H.n)A=A.slice(0,H.n);if(!A.length){u.hc=.25;return;}
    u.hc=HEALT;A.forEach(function(q){q.hr=H.r;q.hl=HEALT+.05;});E({e:"heal",id:u.id,to:A.map(function(q){return idOf(S,q);})});});
  all.forEach(function(q){if(q.hl>0){q.hl-=DT;if(q.hp>0)q.hp=Math.min(q.mh,q.hp+q.mh*q.hr*DT);}});
}
/* 상대가 노릴 수 있는 우리 편: 부대 + 서 있는 주인공 */
function foesOf(S,U){return S.h.dn||!(S.h.hp>0)?U:U.concat([S.h]);}
function flies(u){return !!(TK[u.k]||{}).fly;}
function idOf(S,u){return u===S.h?"hero":u.id;}
function hitUnit(S,p){
  var O=S.off;
  function one(u,d){if(!u||u.hp<=0||u.blk>0)return;for(var i=0;i<S.Z.length;i++)if(S.Z[i].k==="guard"&&dist(S.Z[i],u)<S.Z[i].r)return;
    if(u._s&&u._s.taunt)d*=.5;else if(u.k==="wal")d*=.75;u.hp-=d;E({e:"uhit",id:u===S.h?"hero":u.id});if(u.hp<=0&&u._s&&u._s.rez&&!u.rz){u.rz=1;u.hp=u.mh*u._s.rez;tr("w3",{id:u.id});}if(u.hp<=0){u.hp=0;if(u===S.h){u.dn=1;u.mv=0;}E({e:"udown",id:u===S.h?"hero":u.id,k:u.k});}}
  if(p.ao){E({e:"boom",x:p.x,z:p.z,r:p.ao,k:"ecata"});foesOf(S,O.U).forEach(function(u){if(!(p.gnd&&flies(u))&&Math.hypot(u.x-p.x,u.z-p.z)<p.ao)one(u,p.d);});}
  else{var u=p.id==="hero"?S.h:byId(O.U,p.id);one(u,p.d);if(p.push&&u&&u.hp>0&&!S.Z.some(function(z){return z.k==="guard"&&dist(z,u)<z.r;})){var dx=u.x-p.fx,dz=u.z-p.fz,d=Math.hypot(dx,dz)||1;u.px=dx/d;u.pz=dz/d;u.pb=p.push*(u.k==="wal"?.5:1);}}
}
function offStep(S){
  var O=S.off,U=O.U,L,i;S.t+=DT;O.left-=DT;
  O.mp=Math.min(MP.max,O.mp+MP.rg*DT);if(O.gp>0)O.gp-=DT;
  U.forEach(function(u){u._s=stat(S,u.k,u.v,u.b,u.tr);});
  var live=U.filter(function(u){return u.hp>0;});
  if(!live.length){O.lost=lostOf(O);over(S,"off");return;}
  /* 때릴 수 있는 이가 없어 15초 동안 아무 일도 없으면 막판을 앞당김 */
  var sm=0;O.B.concat(O.G).forEach(function(b){if(b.hp>0)sm+=b.hp;});O.qt=sm<(O.qs||1e9)?0:(O.qt||0)+DT*(live.some(function(u){return u.mv;})?.5:1);O.qs=sm;if(O.qt>15&&S.t>30)O.left=Math.min(O.left,0);
  if(O.left<=0){if(!O.ot)E({e:"last"});O.ot=(O.ot||0)+DT;O.B.forEach(function(b){if(b.hp>0&&must(b))hurt(S,b,b.mh*(LSB+LSG*O.ot)*DT,{pure:1,quiet:1});});}
  O.jog=[0,1].map(function(g){return !live.some(function(u){return u.g===g&&(O.B.some(function(b){return b.hp>0&&(must(b)||dist(u,b)<OBJR+BK[b.k].rad+1)&&dist(u,b)<JOGR+BK[b.k].rad;})||O.G.some(function(q){return q.hp>0&&dist(u,q)<JOGR;}));});});
  prep(S,live);O.B.forEach(function(b){if(b.hp>0&&b.bu>0){b.bu-=DT;hurt(S,b,b.bd*DT*.5,{pure:1,quiet:1});}if(b.mkt>0)b.mkt-=DT;});
  L=O.B.filter(function(b){return b.hp>0;}).concat(O.G.filter(function(g){return g.hp>0;}));
  bldStep(S,O,live);guardStep(S,O,live);
  live.forEach(function(u){unitStep(S,O,u,live,L);});healStep(S,live);
  /* 서로 겹치지 않게 */
  for(i=0;i<live.length;i++)for(var j=i+1;j<live.length;j++){var a=live[i],b=live[j];if(flies(a)!==flies(b))continue;var dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)||.01,w=flies(a)?3.2:1;if(d<w){var q=(w-d)*(w>1?.06:.25);a.x-=dx/d*q;a.z-=dz/d*q;b.x+=dx/d*q;b.z+=dz/d*q;}}
  live.forEach(function(u){if(!flies(u))O.B.forEach(function(b){if(b.hp<=0)return;var r=BK[b.k].rad+.45,dx=u.x-b.x,dz=u.z-b.z,d=Math.hypot(dx,dz)||.01;if(d<r){u.x=b.x+dx/d*r;u.z=b.z+dz/d*r;}});});
  heroStep(S,L);pools(S);tick_P(S,L);if(S.ph!=="off")return;zones(S,L);
  O.G=O.G.filter(function(g){return g.hp>0;});
  if(!O.B.some(function(b){return b.hp>0&&must(b);}))offWin(S);
}
/* 졌을 때 남은 것: 성채 체력(%)과 남은 탑 수 */
function lostOf(O){var c=O.B.filter(function(b){return b.k==="citadel";})[0];return {c:c&&c.hp>0?Math.max(1,Math.ceil(c.hp/c.mh*100)):0,n:O.B.filter(function(b){return b.hp>0&&must(b)&&b.k!=="citadel";}).length,ot:O.ot>0?1:0};}
function inZone(S,k,u){return S.Z.some(function(z){return z.k===k&&dist(z,u)<z.r;});}
function unitStep(S,O,u,live,L){
  var s=u._s,as=asMul(S,u,live),chill=O.B.some(function(b){return b.k==="beacon"&&b.hp>0&&!(b.stn>0)&&dist(b,u)<BK.beacon.r*C+1;}),steam=chill&&live.some(function(q){return q.k==="deer"&&q._s.v==="b"&&dist(q,u)<q._s.R;}),ch=chill&&!steam;
  u.ch=ch?1:0;if(ch)as*=.8;jamStep(S,O,u,s);
  var esc=s.ty==="aura"||s.ty==="hook"&&!s.reel||s.ty==="hook"||s.ty==="pulse",tgt=null,i,d,bd=1e9,mv=null;
  /* 가까운 건물이나 수비병이 있으면 사거리까지 다가가 싸우고, 없으면 정한 길로 */
  if(!esc){L.forEach(function(m){if(!okT(s,m))return;d=gap(u,m);var sc=d+(m.k==="citadel"?5:0)+(m.k==="wall"?-1:0);if(s.ty==="bomb"&&m.b)O.B.forEach(function(q){if(q!==m&&q.hp>0&&gap(m,q)<s.AO)sc-=2;});if(d<(m.b&&!must(m)?OBJR:Math.max(s.R,ENG))&&sc<bd){bd=sc;tgt=m;}});}
  if(esc){var lead=null,lw=-1;live.forEach(function(q){if(q.g!==u.g||q._s.ty==="aura"||q._s.ty==="hook"||q._s.ty==="pulse")return;var w=q.wi*100-dist(q,way(O,q)[Math.min(q.wi,way(O,q).length-1)]||q);if(w>lw){lw=w;lead=q;}});
    if(lead){d=dist(u,lead);
      /* 응원·치유·갈고리 유닛은 싸우는 곳 바로 뒤에 섬: 앞장선 유닛에서 가장 가까운 탑의 반대쪽으로 세 걸음 */
      var nf=s.ty!=="pulse"&&top_(O.B.filter(function(b){return b.hp>0&&must(b)&&gap(lead,b)<14;}),function(b){return -gap(lead,b);}),nd=nf?dist(lead,nf)||1:0;
      if(nf){var bk={x:lead.x+(lead.x-nf.x)/nd*3,z:lead.z+(lead.z-nf.z)/nd*3};if(dist(u,bk)>1)mv=bk;}else if(s.ty==="pulse"&&(nf=top_(O.B.filter(function(b){return b.hp>0&&must(b)&&gap(lead,b)<14;}),function(b){return -gap(u,b);}))){if(gap(u,nf)>s.R*.85)mv={x:nf.x,z:nf.z};}   /* 북과 나팔은 소리가 탑에 닿는 데까지 다가감 */
      else if(d>2.4)mv={x:lead.x,z:lead.z};}else esc=false;}
  if(!esc&&!mv){
    if(tgt){d=gap(u,tgt);var want=s.ty==="melee"?.7:s.R*.9;if(s.ty==="bomb"){if(dist(u,tgt)>1.7)mv={x:tgt.x,z:tgt.z};}else if(d>want)mv={x:tgt.x,z:tgt.z};else if(s.MIN&&d<s.MIN)mv={x:2*u.x-tgt.x,z:2*u.z-tgt.z};}
    else{var P=way(O,u);while(u.wi<P.length&&dist(u,P[u.wi])<1.6)u.wi++;
      if(u.wi<P.length)mv=P[u.wi];
      else{var nb=null;bd=1e9;O.B.forEach(function(b){if(b.hp>0&&must(b)&&(d=dist(u,b))<bd){bd=d;nb=b;}});if(nb&&bd>3.5)mv=nb;}}
  }
  u.mv=0;if(u.kt>0)u.kt-=DT;
  if(u.pb>0){var k=Math.min(u.pb,9*DT);u.pb-=k;u.x=Math.max(-21,Math.min(21,u.x+u.px*k));u.z=Math.min(20,u.z+u.pz*k);}   /* 돌풍 종에 밀리는 동안은 걷지 않음 */
  else if(mv){var dx=mv.x-u.x,dz=mv.z-u.z;d=Math.hypot(dx,dz)||1;var sp=(s.sp||(u.k==="wal"?2.3:2))*(ch?1-BK.beacon.sl:1)*(live.some(function(q){return (q.on>0||q._s.as)&&dist(q,u)<q._s.R;})?1.2:1);u.jg=O.jog[u.g]?1:0;if(u.jg)sp*=JOG;u.x+=dx/d*Math.min(d,sp*DT);u.z+=dz/d*Math.min(d,sp*DT);u.f=Math.atan2(dx,dz);u.mv=1;}
  fire(S,u,s,L,as,inZone(S,"rage",u)?1.6:1);
}
function bldStep(S,O,live){
  var bo=1,all=foesOf(S,live);O.B.forEach(function(b){if(b.k==="altar"&&b.hp>0&&!(b.stn>0))bo=1+BK.altar.boost;});var DM=O.dm*bo*(1+LSD*(O.ot||0));O.bo=bo>1?1:0;
  O.B.forEach(function(b){if(b.hp<=0)return;var K=BK[b.k];
    if(b.ast>0){b.ast-=DT;if(b.ast<=0)b.as=0;}
    if(inZoneB(S,"sleep",b))b.stn=Math.max(b.stn||0,.1);
    if(b.stn>0){b.stn-=DT;return;}
    if(!K.iv)return;b.cd-=DT*(1-(b.as||0));
    if(b.k==="beacon"){if(b.cd<=0){b.cd=1;var no=live.some(function(u){return u.k==="alp"&&u._s.v==="b"&&dist(u,b)<u._s.R+4;});if(!no)O.B.forEach(function(q){if(q!==b&&q.hp>0&&q.hp<q.mh&&dist(q,b)<9)q.hp=Math.min(q.mh,q.hp+q.mh*K.rep);});}return;}
    if(b.k==="nest"){if(b.cd<=0){b.cd=K.iv;if(live.some(function(u){return dist(u,b)<17;})&&O.G.filter(function(g){return g.o===b.id;}).length<3){b.n=(b.n||0)+1;var k=hellOf(S)?b.n%2?"briq":"bat":b.n%2?"imp":"owl",M=MK[k],g={id:"g"+S.nid++,guard:1,k:k,o:b.id,x:b.x+1.6,z:b.z+1.6,hp:M.hp*O.dm,mh:M.hp*O.dm,ar:0,cd:.5,f:0};if(M.fly)g.fly=1;O.G.push(g);E({e:"nest",id:b.id});}}return;}
    if(b.cd>0)return;
    var T=all.filter(function(u){if(flies(u)&&!K.air)return false;var d=dist(u,b)-K.rad;return d<=K.r*C&&d>=(K.min||0)*C;});if(!T.length)return;
    var ta=T.filter(function(u){return u._s&&u._s.taunt&&dist(u,b)<=3*C+K.rad;});if(ta.length)T=ta;
    /* 주인공은 뒤에 있어 덜 노려짐. 저격하는 첨탑만 네 발에 한 번 주인공을 먼저 노림 */
    b.sn=(b.sn||0)+1;var hp_=b.k==="spire"&&b.sn%4===0?-99:4;T.sort(function(p,q){return dist(p,b)+(p===S.h?hp_:0)-dist(q,b)-(q===S.h?hp_:0);});var t=T[0];b.cd=K.iv;b.f=Math.atan2(t.x-b.x,t.z-b.z);
    E({e:"batk",id:b.id,k:b.k,w:K.ht});
    if(b.k==="cata"){var fl=.9;later(S,K.ht+fl,{ty:"u",x:t.x,z:t.z,ao:K.ao*C,d:K.d*DM,gnd:1});if(hellOf(S))later(S,K.ht+fl,{ty:"zn",o:{k:"lava",x:t.x,z:t.z,r:K.ao*C*.85,t:3}});E({e:"shot",id:b.id,k:"e_cata",x:t.x,z:t.z,w:K.ht,fl:fl,arc:1});E({e:"warn",x:t.x,z:t.z,r:K.ao*C,t:K.ht+fl});}
    else if(b.k==="bolt"){var H=[t],c=t,dd=K.d*DM;while(H.length<K.chain){var n=null,bd=2.4*C;all.forEach(function(u){if(H.indexOf(u)>=0)return;var g=dist(u,c);if(g<bd){bd=g;n=u;}});if(!n)break;H.push(n);c=n;}
      H.forEach(function(u,i){later(S,K.ht+.08*i,{ty:"u",id:idOf(S,u),d:dd});dd*=.85;});E({e:"chain",id:b.id,to:H.map(function(u){return idOf(S,u);}),w:K.ht,foe:1});}
    else if(b.k==="bell"){T.forEach(function(u){later(S,K.ht,{ty:"u",id:idOf(S,u),d:K.d*DM,push:K.push,fx:b.x,fz:b.z});});E({e:"gale",id:b.id,x:b.x,z:b.z,r:K.r*C+K.rad,w:K.ht});}
    else{later(S,K.ht+.25,{ty:"u",id:idOf(S,t),d:K.d*DM});E({e:"shot",id:b.id,k:"e_spire",to:idOf(S,t),x:t.x,z:t.z,w:K.ht,fl:.25});}
  });
}
function inZoneB(S,k,b){return S.Z.some(function(z){return z.k===k&&dist(z,b)<z.r+BK[b.k].rad;});}
function guardStep(S,O,live){
  O.G.forEach(function(g){if(g.hp<=0)return;var K=MK[g.k],t=null,bd=1e9;if(g.bu>0){g.bu-=DT;hurt(S,g,g.bd*DT,{pure:1,quiet:1});if(g.hp<=0)return;}if(g.mkt>0)g.mkt-=DT;if(g.st>0)g.st-=DT;if(g.wet>0)g.wet-=DT;if(g.frz>0)g.frz-=DT;if(g.vu>0)g.vu-=DT;if(g.gr>0&&g.gr<900)g.gr-=DT;if(g.stn>0){g.stn-=DT;return;}
    foesOf(S,live).forEach(function(u){if(flies(u)&&!g.fly)return;var d=dist(u,g)-(u.k==="wal"?2:0)+(u===S.h?2.5:0);if(d<bd){bd=d;t=u;}});if(!t)return;
    var dx=t.x-g.x,dz=t.z-g.z,d=Math.hypot(dx,dz)||1;g.f=Math.atan2(dx,dz);g.mv=0;
    if(g.kb>0){var k=Math.min(g.kb,8*DT);g.kb-=k;g.x-=dx/d*k;g.z-=dz/d*k;return;}
    if(d>1.2){var v=K.sp*(g.fly&&g.gr>0?.35:1)*(g.st>0?1-g.sl:1)*DT;g.x+=dx/d*v;g.z+=dz/d*v;g.mv=1;}
    else{g.cd-=DT;if(g.cd<=0){g.cd=K.iv;E({e:"matk",id:g.id,w:K.ht});later(S,K.ht,{ty:"u",id:idOf(S,t),d:K.d*O.dm*(1+LSD*(O.ot||0))});}}});
}
function offWin(S){
  var up_=S.off.U.filter(function(u){return u.hp>0;}).length,bonus=300+66*S.w+up_*12;bonus=gain(S,bonus);
  S.last={earn:S.earn,bonus:bonus,alive:up_,of:S.off.U.length};S.st.best=S.w;E({e:"offwin",earn:S.earn,w:S.w});
  if(S.ch&&S.w>=CHW){S.w++;over(S,"fin");return;}
  if(S.w===FIN){S.fin=1;E({e:"fin"});}   /* 완주. 화면이 여기서 마칠지 무한 모드로 갈지 물음 */
  S.base=Math.min(BASEHP,S.base+BASEHP*.4);S.w++;prepWave(S);
}
/* 판 기록: 웨이브마다 성문까지 온 몹을 길과 종류로 세어 짧은 글 한 줄로. 아무도 못 온 웨이브는 적지 않음. 싸움에는 영향이 없음 */
function came(S,m){var a=S.av||(S.av={r:{},k:{}});a.r[m.r]=(a.r[m.r]||0)+1;a.k[m.k]=(a.k[m.k]||0)+1;}
function waveLog(S){var a=S.av;delete S.av;if(!a)return;function f(o){return Object.keys(o).map(function(k){return k+":"+o[k];}).join(",");}
  (S.wl=S.wl||[]).push([S.w,Math.round(100*S.gate/GATEHP),Math.round(100*S.base/BASEHP),f(a.r),f(a.k)].join("|"));if(S.wl.length>120)S.wl.shift();}
function report(S){return {v:1,n:NR,w:cleared(S),y:S.why,s:Math.min(999999,Math.round(S.play||0)),l:(S.wl||[]).slice(),t:(S.K||S.T).slice(0,60).map(function(t){var p=SPOT[t.sp]||t;return (t.v?t.k+"_"+t.v:t.k)+"@"+Math.round(p.x)+","+Math.round(p.z);})};}
function over(S,why){if(why==="def")waveLog(S);S.ph="over";S.why=why;S.P=[];E({e:"over",why:why});}
function step(S){if(S.ph==="def"){S.play+=DT;defStep(S);}else if(S.ph==="off"){S.play+=DT;offStep(S);}}
/* 점수: 모두 이긴 웨이브가 먼저, 같으면 디펜스까지 버틴 것, 그다음 잡은 몹 */
function cleared(S){return S.w-1;}
/* 저장: 밑줄로 시작하는 임시 값은 빼고, 소수는 줄임 */
function pack(S){return JSON.stringify(S,function(k,v){return k.charAt(0)==="_"?undefined:typeof v==="number"&&v%1?Math.round(v*1000)/1000:v;});}
/* 맵 밖에 있던 타워를 빈칸에 세움. 한가운데에만 서는 큰 전설은 기다리는 줄로 */
function putBack(S,t){var L=S.K&&S.ph!=="place"&&S.ph!=="def"?S.K:S.T,D={T:L,w:S.w,seed:S.seed,bq:[]},sp;if(!t.id)t.id="t"+S.nid++;if(t.v&&UN[t.v]&&UN[t.v].big){S.bn.push(t);return;}
  sp=freeBy(D,t.k,t.v,t.x!=null?t:{x:0,z:-8},"");if(!sp){S.money+=t.paid||0;return;}t=Object.assign({cd:.3,f:0,hp:1,mh:1,fr:0},t);sit(S,t,sp.i);L.push(t);}
function mend(S){if(S.nr!==NR){(S.M||[]).concat(S.Q||[]).forEach(function(m){var o=S.nr||3;if(m.r>=o&&(m.mh||S.nr))m.r+=NR-o;});S.nr=NR;}(S.M||[]).forEach(function(m){if(m.tf>0)m.tf=.01;});if(S.gl&&!S.gl.gv)S.gl.gv=[0,1,2,3].map(function(){return Math.round(hpOf(S.w)*GL.glove);});if(!S.bn)S.bn=[];S.T.forEach(function(t){if(t.k==="flame"&&t.sp!=null&&SPOT[t.sp]){t.x=SPOT[t.sp].x;t.z=SPOT[t.sp].z;}if(t.mg&&typeof t.mg.by==="string")delete t.mg;if(t.mb&&!S.T.some(function(q){return q.id===t.mb&&q.mg;}))delete t.mb;});S.hist=(S.hist||[]).filter(function(h){return h[0]!=="merge"&&h[0]!=="draw";});if(!S.RB)S.RB=[];if(!Array.isArray(S.hist))S.hist=[];if(S.ph==="place")offRoad(S);
  if(S.dp||S.hist.some(function(h){return h[2]&&h[2].dp;})){S.hist=[];(S.dp?S.dp.L:[]).forEach(function(t){putBack(S,t);});delete S.dp;}   /* 예전 "미리 넣기"로 맡긴 타워는 맵으로 */
  var nrc=S.nrc;S.nrc=[];S.T.concat(S.bn,S.hd||[],S.K||[]).forEach(function(t){learn(S,t);});S.nrc=nrc;if(!nrc)delete S.nrc;return S;}
function unpack(s){try{var S=typeof s==="string"?JSON.parse(s):s;return S&&S.v===2&&S.sup&&S.h?mend(S):null;}catch(e){return null;}}
/* 규칙이 바뀌기 전(v 1)에 저장된 판인가: 이어 할 수 없어 화면이 까닭을 알려 줌 */
function oldRun(s){try{var S=typeof s==="string"?JSON.parse(s):s;return S&&S.v===1&&S.h?{w:S.w}:null;}catch(e){return null;}}
/* 사거리 원이 덮는 길 토막(배치 화면) */
function cover(x,z,R,MIN,rl){var o=[];for(var n=0;n<rl.length;n++){var r=rl[n],P=RT[r].p,c=null;for(var i=0;i<P.length;i++){var d=Math.hypot(P[i][0]-x,P[i][1]-z),on=d<=R&&d>=MIN;if(on){if(!c){c={r:r,a:i,b:i};o.push(c);}c.b=i;}else c=null;}}return o;}
/* ───── 최종 보스 ───── */
/* S.gl: ph 1 손 | 1.5 산을 넘는 중 | 2 몸, t 이 단계에 든 뒤 시간, nx 다음 내리치기까지, sd 다음에 쓸 손, h 두 손의 남은 체력, c 내리치기 예고, on 길에 놓인 손, rs 그 손이 머물 시간, r 북쪽 길 */
function gloomOn(S,W){var H=hpOf(S.w)*(chOf(S).hp||1),h=Math.round(H*GL.hand),r=W.sum.filter(function(x){return x.k==="gloom";})[0].r;S.gl={ph:1,t:0,nx:7,sd:0,h:[{hp:h,mh:h},{hp:h,mh:h}],bh:Math.round(H*GL.body),gv:[0,1,2,3].map(function(){return Math.round(H*GL.glove);}),r:r,rl:W.rl.slice(),lx:99,lz:99,n:0};}
/* 손이 내려올 자리: 타워가 가장 많이 닿는 길 위. 바로 앞의 자리는 피함 */
function palmAt(S){var g=S.gl,b=null,bv=-1;g.rl.forEach(function(r){for(var s=8;s<RT[r].L-6;s+=2){var p=pos(r,s),v=0;if(Math.hypot(p.x-g.lx,p.z-g.lz)<5)continue;S.T.forEach(function(t){var q=t._s;if(!q||TK[t.k].dev||t.dn>0||!q.gnd)return;if(Math.hypot(t.x-p.x,t.z-p.z)<=q.R)v+=1;});v+=rnd(S)*2-Math.max(0,-p.z-16)*.2;if(v>bv){bv=v;b={x:p.x,z:p.z,r:r,s:s,f:Math.atan2(p.dx,p.dz)};}}});return b;}
function gloomStep(S){
  var g=S.gl,m,h,i;g.t+=DT;if(g.ph===2)S.M.forEach(function(q){if(!q.sm||q.hp<=0)return;q.rl-=DT;if(q.rl<=0){g.gv[q.hi]=q.hp;q.hp=0;E({e:"glift",id:q.id,x:q.x,z:q.z,sm:1});}});
  if(g.ph===1){
    if(g.c){g.c.t+=DT;if(g.c.t>=g.c.T){palmHit(S,g.c);g.c=null;}}
    else if(g.on){m=byId(S.M,g.on);h=g.h[g.hd];
      if(!m||m.hp<=0){g.on="";g.nx=4;}
      else{if(!g.mo&&m.hh>=3){g.mo=1;g.rs+=GL.more;E({e:"ghold",id:m.id});}g.rs-=DT;if(g.rs<=0){h.hp=m.hp;m.hp=0;g.on="";g.nx=GL.iv-GL.cast-GL.rest;E({e:"glift",id:m.id,x:m.x,z:m.z});}}}
    else if(g.h[0].hp<=0&&g.h[1].hp<=0||g.t>=GL.T){
      g.ph=1.5;g.t=0;g.bh+=Math.round((Math.max(0,g.h[0].hp)+Math.max(0,g.h[1].hp))*.5);E({e:"gcross",r:g.r});}
    else{g.nx-=DT;if(g.nx<=0){i=g.sd%2;if(g.h[i].hp<=0)i=1-i;g.sd=i+1;var p=palmAt(S);if(!p){g.nx=2;return;}g.lx=p.x;g.lz=p.z;g.hd=i;g.n++;g.c={x:p.x,z:p.z,r:GL.r*C,rt:p.r,s:p.s,f:p.f,t:0,T:GL.cast,i:i};E({e:"gcast",x:p.x,z:p.z,r:GL.r*C,T:GL.cast,i:i});}}
  }else if(g.ph===1.5){
    S.M.forEach(function(m){m.stn=Math.max(m.stn||0,.1);});
    if(g.t>=GL.cross){g.ph=2;g.t=0;spawn(S,{k:"gloom",r:g.r});m=S.M[S.M.length-1];m.hp=m.mh=g.bh;}}
}
/* 2페이즈의 작은 장갑: 길에 놓여 있는 동안 받은 피해의 절반이 몸에도 들어감 */
function palmSmall(S,c){var g=S.gl,i=-1;g.gv.forEach(function(h,j){if(h>0&&!S.M.some(function(q){return q.sm&&q.hi===j&&q.hp>0;})&&(i<0||h>g.gv[i]))i=j;});if(i<0)return;
  E({e:"bland",id:"",k:"palm",x:c.x,z:c.z,r:c.r});
  S.T.slice().forEach(function(t){if(Math.hypot(t.x-c.x,t.z-c.z)>c.r)return;if(TK[t.k].dev){if(isWall(t.k))later(S,.01,{ty:"g",bid:t.id,mid:"",d:t.mh/3});return;}numb(S,t,"palm",GL.pst);});
  spawn(S,{k:"ghand",r:c.r_});var m=S.M[S.M.length-1];m.sm=1;m.s=c.s;m.o=0;m.x=c.x;m.z=c.z;m.f=c.f;m.hi=i;m.hp=g.gv[i];m.mh=Math.round(hpOf(S.w)*(chOf(S).hp||1)*GL.glove);m.rl=GL.prest;}
function palmHit(S,c){
  E({e:"bland",id:"",k:"palm",x:c.x,z:c.z,r:c.r});
  S.T.slice().forEach(function(t){if(Math.hypot(t.x-c.x,t.z-c.z)>c.r)return;if(TK[t.k].dev){if(isWall(t.k))later(S,.01,{ty:"g",bid:t.id,mid:"",d:t.mh*.5});return;}
    if(UN[t.v]&&UN[t.v].g>3)later(S,.05,{ty:"g",bid:t.id,mid:"",d:legHit(S,t,.25)});numb(S,t,"palm",GL.stun);});
  spawn(S,{k:"ghand",r:c.rt});var m=S.M[S.M.length-1],g=S.gl;m.s=c.s;m.o=0;m.x=c.x;m.z=c.z;m.f=c.f;m.hi=c.i;m.hp=g.h[c.i].hp;m.mh=g.h[c.i].mh;g.on=m.id;g.rs=GL.rest;g.mo=0;}
/* 걸어오는 동안 뒤따르는 부하 */
function gloomAdds(S,m){m.ad=(m.ad==null?4:m.ad)-DT;if(m.ad>0)return;m.ad=GL.addT;var n=S.M.length-1,k=["imp","hare","ram","shimp"][Math.floor(rnd(S)*4)],r=S.gl.rl[Math.floor(rnd(S)*S.gl.rl.length)];if(n+GL.addN>GL.adds)return;
  for(var i=0;i<GL.addN;i++){spawn(S,{k:k,r:r});var q=S.M[S.M.length-1],p;q.s=Math.max(0,4-i*.9);p=pos(q.r,q.s);q.x=p.x-p.dz*q.o;q.z=p.z+p.dx*q.o;}E({e:"bdrop",id:m.id});}
function gloomWall(S,m){if(m.cs||!m.bk)return false;var t=byId(S.T,m.bk);if(!t||!isWall(t.k)||t.hp<=0)return false;bossCast(S,m,"step",2,{b:t.id,x:t.x,z:t.z,r:1.4});return true;}
/* 절반이 되는 순간과 갑옷 녹이기. 참이면 이번에는 다른 일을 하지 않음 */
function gloomHalf(S,m){
  if(!m.p2&&m.hp<m.mh*.5){m.p2=m.kn=1;m.nx="";m.rs=0;m.stn=0;opened(S,m,4,"half");return true;}
  if(m.kn&&!(m.opn>0)){m.kn=0;m.tf=GL.tf;m.cs=null;m.bk="";m.ar=0;m.bu=m.st=m.wet=m.frz=0;S.P=[];E({e:"gturn",id:m.id,T:GL.tf});return true;}
  if(!m.p2){if(m.aq>0){m.aq-=DT;if(m.aq<=0)m.ar=MK.gloom.ar;}else{m.mt=m.wet>0||m.bu>0&&m.bh?(m.mt||0)+DT:0;if(m.mt>=GL.melt){m.mt=0;m.ar=0;m.aq=GL.bare;E({e:"gmelt",id:m.id,t:GL.bare});}}}
  return false;}
/* 변신하는 동안에는 싸움과 시계가 통째로 멈추고, 뽑기·합치기·옮기기만 됨. act gskip 으로 1초만 남김 */
function gloomTurn(S,m){m.tf-=DT;mergeStep(S);heroStep(S,[]);if(m.tf<=0){m.tf=0;m.ci=0;m.fa=0;m.bc=2;m.ph=m.ph||"walk";E({e:"gtwo",id:m.id});}}
function gloves(S){return S.gl.gv.filter(function(h){return h>0;}).length;}
/* 1페이즈: 길 가르기와 손짓을 번갈아. 2페이즈: 가면 차례(m.fa 0 웃음 beck, 1 화남 palm, 2 울음 winter) */
function gloomCast(S,m){var near=S.T.filter(function(t){return !TK[t.k].dev&&!(t.dn>0)&&dist(t,m)<5*C;}),k,X=Math.sin(m.f),Z=Math.cos(m.f);
  if(m.p2){m.nm=0;k=["beck","palm","winter"][m.fa||0];
    if(k==="palm"){var n=Math.min(2,gloves(S)),L=[],g=S.gl,i;if(!n){m.fa=2;opened(S,m,4,"glove");m.nm=1;m.hh=0;m.mx3=0;m.bc=GL.p2iv;return true;}
      for(i=0;i<n;i++){var p=palmAt(S);if(!p)break;g.lx=p.x;g.lz=p.z;p.r_=p.r;p.r=GL.pr*C;L.push(p);}
      if(L.length>1&&Math.hypot(L[0].x-L[1].x,L[0].z-L[1].z)<GL.pr*2*C)L.pop();
      if(L.length){bossCast(S,m,"palm",3,{x:m.x,z:m.z,r:1,L:L});return true;}k="winter";}
    if(k==="winter")bossCast(S,m,"winter",3,{x:m.x,z:m.z,a:m.f,r:5.5*C,w:.85});else bossCast(S,m,"beck",1.5,{x:m.x,z:m.z,r:2});return true;}
  m.ci=(m.ci||0)+1;k=m.ci%2?"cut":"beck";if(!near.length)k="beck";
  if(k==="beck"&&!S.M.some(function(q){return q!==m&&q.hp>0&&!MK[q.k].boss;})){if(!near.length){m.bc=1.5;return false;}k="cut";}
  if(k==="cut"){var hl=(m.bk?2.2:4.4)*C;bossCast(S,m,"cut",2.5,{x:m.x+X*1.5*C,z:m.z+Z*1.5*C,a:m.f,l:hl,w:1.1*C});}
  else bossCast(S,m,"beck",1.5,{x:m.x,z:m.z,r:2});return true;}
/* ───── 설인 왕의 사복검 ───── */
function foot(t){return !TK[t.k].dev&&!(t.dn>0)&&!sky(t)&&!t.go&&!t.mg&&!t.mb;}
function whipCast(S,m){var R=KWP.r*C,t=top_(S.T.filter(function(q){return foot(q)&&dist(q,m)<=R;}),function(q){return -dist(q,m);});if(!t)return false;m.f=Math.atan2(t.x-m.x,t.z-m.z);bossCast(S,m,"whip",2.1,{x:m.x,z:m.z,a:m.f,r:R,w:KWP.w});return true;}
function whipLand(S,m,c){
  var In=function(t){var x=t.x-c.x,z=t.z-c.z,d=Math.hypot(x,z);return d<=c.r&&(d<1||Math.abs(ang(Math.atan2(x,z),c.a))<=c.w);},W=S.T.filter(function(t){return t.hp>0&&!(t.dn>0)&&(isWall(t.k)||t.k==="wal"&&t._s&&t._s.cap)&&In(t);}),n=0;
  E({e:"bland",id:m.id,k:"whip",x:c.x,z:c.z,r:c.r,a:c.a,w:c.w,h:W.length});
  W.forEach(function(t){if(isWall(t.k))later(S,.01,{ty:"g",bid:t.id,mid:m.id,d:t.mh*KWP.wall});});
  S.T.filter(function(t){return foot(t)&&In(t)&&!W.some(function(q){return q===t||dist(q,c)<dist(t,c)&&Math.abs(ang(Math.atan2(q.x-c.x,q.z-c.z),Math.atan2(t.x-c.x,t.z-c.z)))<.5;});}).sort(function(a,b){return dist(a,m)-dist(b,m);}).slice(0,KWP.n).forEach(function(t){n++;if(UN[t.v]&&UN[t.v].g>3)later(S,.05,{ty:"g",bid:t.id,mid:m.id,d:legHit(S,t,.2)});numb(S,t,"whip",KWP.zz);});
  opened(S,m,W.length?KWP.hook:KWP.open,"whip");}
function coilCast(S,m){var t=top_(S.T.filter(function(q){return foot(q)&&!(q.zz>0)&&!(q.zi>S.t)&&dist(q,m)<=KWP.r*C;}),function(q){return -dist(q,m);});if(!t)return false;m.f=Math.atan2(t.x-m.x,t.z-m.z);bossCast(S,m,"coil",1.8,{x:t.x,z:t.z,r:1.9,b:t.id});return true;}
function coilLand(S,m,c){var t=byId(S.T,c.b);if(!t||!foot(t)){m.rs=.8;return;}
  if(UN[t.v]&&UN[t.v].g>3){E({e:"bland",id:m.id,k:"tug",x:t.x,z:t.z,r:1});opened(S,m,1,"tug");return;}
  var pal=S.T.some(function(q){return q!==t&&foot(q)&&!(q.zz>0)&&q._s&&q._s.ty==="melee"&&dist(q,t)<=CELL*1.5;}),sec=pal?KWP.near:KWP.hold;
  E({e:"bland",id:m.id,k:"coil",x:t.x,z:t.z,r:1,to:t.id});if(!numb(S,t,"coil",sec)){m.rs=.8;return;}m.co={b:t.id,t:t.zz,T:t.zz};m.hh=0;}
function coilStep(S,m){var o=m.co,t=byId(S.T,o.b);o.t-=DT;if(o.t<=0||!t||t.dn>0||!(t.zz>0)){m.co=null;m.rs=m.wet>0||m.bu>0?1.6:.8;}return true;}
function coilFree(S,m){var t=m.co&&byId(S.T,m.co.b);if(t&&t.zz>0)t.zz=.05;m.co=null;}
function gloomLand(S,m,c){E({e:"bland",id:m.id,k:c.k,x:c.x,z:c.z,r:c.r||1,a:c.a,l:c.l,w:c.w});
  if(c.k==="step"){var b=byId(S.T,c.b);m.bk="";if(b)later(S,.01,{ty:"g",bid:b.id,mid:"",d:b.mh*9});m.bc=Math.max(m.bc,3);m.rs=.8;return;}
  if(m.p2){m.rs=c.k==="palm"?GL.prest:c.k==="beck"?.5:.8;m.nx="mask";m.fa=((m.fa||0)+1)%3;m.bc=GL.p2iv;}else{m.rs=.4;if(c.k==="cut")m.nx="cut";}
  if(c.k==="palm"){c.L.forEach(function(p){palmSmall(S,p);});return;}
  if(c.k==="cut"){var s=Math.sin(c.a),z=Math.cos(c.a);S.T.filter(function(t){if(TK[t.k].dev)return false;var x=t.x-c.x,y=t.z-c.z;return Math.abs(x*s+y*z)<c.w&&Math.abs(x*z-y*s)<c.l;}).sort(function(a,b){return dist(a,m)-dist(b,m);}).slice(0,5).forEach(function(t){if(UN[t.v]&&UN[t.v].g>3)later(S,.05,{ty:"g",bid:t.id,mid:m.id,d:legHit(S,t,.2)});numb(S,t,"cut",3);});}
  else if(c.k==="winter"){var h=S.T.some(function(t){return (t.k==="racc"||t.k==="alp")&&t._s&&!(t.dn>0)&&dist(t,m)<=t._s.R;})?.5:1;S.T.forEach(function(t){var x=t.x-c.x,y=t.z-c.z,d=Math.hypot(x,y);if(d>c.r||d>1&&Math.abs(ang(Math.atan2(x,y),c.a))>c.w)return;if(near2(S,t.x,t.z,"flame",1.8*C)||near2(S,t.x,t.z,"deer",2.5*C))return;drag(S,t,.35*h,5);});}
  else S.M.filter(function(q){return q!==m&&q.hp>0&&!MK[q.k].boss;}).sort(function(a,b){return b.s-a.s;}).slice(0,10).forEach(function(q){q.hs=5;q.hx=1.35;});
}
/* ───── 새 얼음 몹 ─────
   두더지 dgt 파고드는 중, up_ 솟아오르는 중, ug 땅속에서 더 갈 거리. 들쥐는 한 짝이 한 몸. ld 사다리 거는 중, lk 붙잡고 있는 중(벽의 ldr 사다리가 걸린 시간, ldh 사다리 체력, ldb 잡고 있는 짝). 거는 동안 체력의 1/3을 잃으면 놓침. 코알라 tl 고개 갸웃, hg 껴안은 타워, hh 주인공에게 맞은 수.
   버섯 cp 갓의 체력. 눈방울 tier 크기, cl 합칠 짝, ct 남은 시간. 까치 tp 노리는 함정, si 앉은 시간, fl 태엽을 들고 달아나는 중(함정의 stl) */
function iceHurt(S,m,d,o){
  var t=o.by&&byId(S.T,o.by),src=o.src==="hero"?S.h:t,far=src&&dist(src,m)>IC.far*C;
  if(m.ug>0){if(o.src==="roll"||t&&(/^(beav|racc)$/.test(t.k)&&/^[ab]?$/.test(t.v||"")||/^(mamm|boaB|toad|crnB)$/.test(t.v||""))){m.ug=0;m.up_=IC.rise+.5;E({e:"digup",id:m.id,x:m.x,z:m.z,hit:1});}else d*=IC.ugd;}
  if(far&&!o.pure&&!(t&&UN[t.v]&&UN[t.v].c==="grd"))for(var i=0;i<S.M.length;i++){var q=S.M[i];if(q.k!=="mush"||!(q.cp>0)||q.hp<=0||q!==m&&dist(q,m)>IC.capR*C)continue;var b=d*(1-IC.capX);d-=b;q.cp-=b*(q===m?1:.5);E({e:"capt",id:q.id});if(q.cp<=0){q.cp=0;E({e:"capo",id:q.id,x:q.x,z:q.z});}break;}
  if(m.ct>0)d*=1.5;
  if(m.k==="koala"&&o.src==="hero"&&(m.hg||m.tl>0)){m.hh=(m.hh||0)+(o.hh||1);if(m.hh>=2)iceFree(S,m);}
  return d;
}
function iceFree(S,m){var t,p;if(m.hg){t=byId(S.T,m.hg);if(t){t.zz=Math.min(t.zz||0,.05);t.hug="";}E({e:"unhug",id:m.id,to:m.hg});m.hg="";if(m.hp>0){m.fa_=IC.fall;if(t){m.x=t.x+Math.sin(m.ha)*1.3;m.z=t.z+Math.cos(m.ha)*1.3;}}}
  if(m.k==="koala"){m.tl=0;m.go_=0;m.dn_=1;p=pos(m.r,m.s);m.jx=m.x-(p.x-p.dz*m.o*1.9);m.jz=m.z-(p.z+p.dx*m.o*1.9);}
  if(m.fl){t=byId(S.T,m.tp);if(t){t.zz=.05;t.stl="";}m.fl=0;E({e:"spring",id:m.tp,x:m.x,z:m.z});}}
function icy(S,m){return S.T.some(function(t){return t.k==="ice"&&dist(t,m)<2.2;})||S.Z.some(function(z){return (z.k==="pool"||z.k==="ice"||z.k==="spring")&&dist(z,m)<(z.r||1)+.6;});}
/* 참이면 이번에는 걷거나 때리지 않음 */
function iceStep(S,m,K){
  var i,t,b,q,p,dx,dz,d,v;
  if(m.k==="mole"){
    if(m.ug>0){m.ug-=spd(m)*DT;if(m.ug<=0||m.ph!=="walk"||icy(S,m)){m.ug=0;m.up_=IC.rise;E({e:"digup",id:m.id,x:m.x,z:m.z});return true;}return false;}
    if(m.up_>0){m.up_-=DT;return true;}
    if(m.dgt>0){m.dgt-=DT;if(m.dgt<=0){m.ug=IC.len*C;m.bk="";}return true;}
    if(m.ph!=="walk")return false;p=pos(m.r,m.s);
    for(i=0;i<S.T.length;i++){t=S.T[i];if(!t._s||!t._s.cap||t.hp<=0||t.dn>0||t.op>0||m.nd===t.id||t.ldr>0)continue;dx=t.x-m.x;dz=t.z-m.z;d=Math.hypot(dx,dz);if(d>IC.dig*C||dx*p.dx+dz*p.dz<0||icy(S,m))continue;m.nd=t.id;m.dgt=IC.digT;m.bk="";E({e:"dig",id:m.id,x:m.x,z:m.z});return true;}
    return false;}
  if(m.k==="vole"){
    b=m.lt&&byId(S.T,m.lt);
    if(m.ld>0){if(!b||b.hp<=0||b.dn>0||m.stn>0||m.l0-m.hp>m.mh/3){m.ld=0;m.no_=S.t+3;E({e:"ladno",id:m.id});return false;}m.ld-=DT;if(m.ld<=0){m.lk=1;b.ldr=IC.ladT;b.ldh=m.mh*.6;b.ldb=m.id;E({e:"lad",id:b.id,x:b.x,z:b.z,by:m.id});}return true;}
    if(m.lk){if(b&&b.hp>0&&b.ldr>0)return true;m.lk=0;m.bk="";m.no_=S.t+3;}
    if(m.bk&&!(m.no_>S.t)&&m.ph==="walk"){b=byId(S.T,m.bk);if(b&&isWall(b.k)&&!(b.ldr>0)&&!S.M.some(function(z){return z!==m&&z.k==="vole"&&z.ld>0&&z.lt===b.id;})){m.ld=IC.lad;m.lt=b.id;m.l0=m.hp;E({e:"ladw",id:m.id,to:b.id});return true;}}
    return false;}
  if(m.k==="koala"){
    if(m.fa_>0){m.fa_-=DT;return true;}   /* 떼이면 엉덩방아를 찧고 일어남 */
    if(m.hg){t=byId(S.T,m.hg);m.ht_=(m.ht_||0)+DT;if(!t||t.hp<=0||t.dn>0||t.go||t.mg||t.mb||m.ht_>IC.hugL){iceFree(S,m);return true;}
      if(UN[t.v]&&UN[t.v].g>3)drag(S,t,.5,.3);else{t.zz=.25;t.zm=IC.hugL;t.zk="ice";}m.x=t.x+Math.sin(m.ha)*.75;m.z=t.z+Math.cos(m.ha)*.75;m.f=m.ha+Math.PI;return true;}
    if(m.go_||m.tl>0){t=byId(S.T,m.tp);if(!t||t.hp<=0||t.dn>0||t.go||t.hug&&t.hug!==m.id){iceFree(S,m);return true;}dx=t.x-m.x;dz=t.z-m.z;d=Math.hypot(dx,dz)||1;m.f=Math.atan2(dx,dz);
      if(m.tl>0){m.tl-=DT;if(m.tl<=0){m.tl=0;m.go_=1;}return true;}v=spd(m)*1.5*DT;if(d>.9){m.x+=dx/d*Math.min(v,d);m.z+=dz/d*Math.min(v,d);return true;}m.hg=t.id;m.go_=0;m.ht_=0;m.ha=Math.atan2(-dx,-dz);m.hh=0;t.hug=m.id;E({e:"hug",id:m.id,to:t.id});return true;}
    if(m.dn_||m.ph!=="walk"||m.bk)return false;var n=0;S.M.forEach(function(q){if(q.k==="koala"&&q.hp>0&&(q.hg||q.go_||q.tl>0))n++;});if(n>=IC.hugN)return false;
    b=null;d=IC.reach*C;S.T.forEach(function(q){if(TK[q.k].dev||q.dn>0||q.hp<=0||q.go||q.mg||q.mb||q.zz>0||q.hug||q.prc>0||q._s&&q._s.cap||q.k==="deer"&&!q.v||q.k==="alp"||UN[q.v]&&(UN[q.v].c==="sup"||UN[q.v].big||/^a/.test(UN[q.v].c)))return;if(S.M.some(function(z){return z.k==="koala"&&z!==m&&z.tp===q.id&&z.hp>0;}))return;var e=dist(q,m);if(e<d){d=e;b=q;}});
    if(!b)return false;m.tp=b.id;m.tl=IC.hugT;m.hh=0;E({e:"tilt",id:m.id,to:b.id});return true;}
  if(m.k==="clump"){
    if(m.cl){q=byId(S.M,m.cl);if(!q||q.hp<=0||q.cl!==m.id||dist(q,m)>3.4||m.bk||q.bk){m.cl="";m.ct=0;return false;}m.ct-=DT;if(m.ct<=0){m.cl=q.cl="";m.ct=q.ct=0;m.tier=(m.tier||0)+1;m.mh=Math.round((m.mh+q.mh)*IC.merH);m.hp=Math.min(m.mh,Math.round((m.hp+q.hp)*IC.merH));q.hp=0;q.eaten=1;E({e:"merge2",id:m.id,by:q.id,x:m.x,z:m.z,n:m.tier});}return true;}
    if((m.tier||0)>=2||m.ph!=="walk"||m.bk||m.s<6)return false;for(i=0;i<S.M.length;i++){q=S.M[i];if(q===m||q.k!=="clump"||q.hp<=0||q.cl||(q.tier||0)!==(m.tier||0)||q.ph!=="walk"||q.bk||q.stn>0||dist(q,m)>IC.merR)continue;m.cl=q.id;q.cl=m.id;m.ct=q.ct=IC.mer;return true;}
    return false;}
  if(m.k==="magpie"){
    if(m.fl){v=spd(m)*1.1*DT;p=pos(m.r,Math.max(0,m.s-4));m.s=Math.max(0,m.s-v);dx=p.x-m.x;dz=p.z-m.z;d=Math.hypot(dx,dz)||1;m.x+=dx/d*v;m.z+=dz/d*v;m.f=Math.atan2(dx,dz);if(m.s<=0){m.hp=0;m.eaten=1;E({e:"thief",id:m.id});}return true;}
    if(m.si>0){t=byId(S.T,m.tp);if(!t||t.gone||t.dn>0){m.si=0;m.gr=0;m.tp="";return false;}m.gr=.12;m.gw="";m.si-=DT;m.x=t.x;m.z=t.z;if(m.si<=0){m.gr=0;m.fl=1;t.stl=m.id;t.zz=999;t.zm=999;t.zk="slam";E({e:"steal",id:m.id,to:t.id});}return true;}
    if(m.gr>0||m.ph!=="walk")return false;
    if(m.go_){t=byId(S.T,m.tp);if(!t||t.gone||t.stl||t.zz>0){m.go_=0;m.tp="";m.no_=S.t+4;p=pos(m.r,m.s);m.jx=m.x-(p.x-p.dz*m.o*1.9);m.jz=m.z-(p.z+p.dx*m.o*1.9);return false;}dx=t.x-m.x;dz=t.z-m.z;d=Math.hypot(dx,dz)||1;v=spd(m)*DT;m.f=Math.atan2(dx,dz);if(d>v+.1){m.x+=dx/d*v;m.z+=dz/d*v;return true;}m.go_=0;m.si=IC.sit;E({e:"perch",id:m.id,to:t.id});return true;}
    if(m.no_>S.t)return false;var st=0;S.T.forEach(function(q){if(q.stl)st++;});S.M.forEach(function(q){if(q!==m&&q.k==="magpie"&&q.hp>0&&!q.fl&&(q.go_||q.si>0))st++;});if(st>=IC.stN)return false;b=null;d=IC.stR*C;
    S.T.forEach(function(q){if(!TK[q.k].dev||isWall(q.k)||q.gone||q.stl||q.zz>0||q.dn>0||S.M.some(function(z){return z!==m&&z.k==="magpie"&&z.tp===q.id&&z.hp>0;}))return;var e=dist(q,m);if(e<d){d=e;b=q;}});if(!b)return false;m.tp=b.id;m.go_=1;return true;}
  return false;
}
/* ───── 지옥 몹의 움직임 ─────
   he 달아오른 정도(초), hot 달아오름, fq 불에 닿아 있는 때까지, cq_ 식은 때까지, sb 껍질이 깨진 시간. hop 뛰는 중 {t,T,s0,s1}, cr_ 웅크린 시간. 박쥐 tp 노리는 함정, hv 맴도는 시간. fg 칼리베아가 입힌 갑옷 */
function hellHurt(S,m,d,o){
  var K=MK[m.k],fire=o.src==="flame"||o.src==="deer"||o.brn>0,cold=o.src==="hero"||o.cold||o.stm>0||m.frz>0;
  if(m.fg)d*=1-HLP.chal.ar;
  if(!K.fh&&!K.sh)return d;
  if(fire){d*=K.fh||1;m.fq=S.t+.6;}
  if(m.hot&&!fire&&(cold||d>=m.mh*HLP.big)){m.hot=0;m.he=0;m.sb=HLP.shat;E({e:"shat",id:m.id,x:m.x,z:m.z});}
  if(cold&&K.sh&&!(m.sb>0)){if(!(m.cq_>S.t))E({e:"chill",id:m.id});m.cq_=S.t+HLP.cool;}
  if(m.sb>0)return d*1.5;
  if(K.sh)d*=1-(m.cq_>S.t&&m.cq_<S.t+60?HLP.cold:K.sh);
  return d;}
function heatStep(S,m,K){
  if(m.sb>0)m.sb-=DT;if(!K.fh)return;
  if(m.fq>S.t&&m.fq<S.t+60||m.bu>0){if(!m.hot&&!(m.sb>0)){m.he=(m.he||0)+DT;if(m.he>=HLP.heat){m.hot=1;E({e:"hot",id:m.id});}}}
  else if(m.he>0){m.he=Math.max(0,m.he-DT*.5);if(!m.he)m.hot=0;}}
function lavaPool(S,z){z.n=(z.n||0)-DT;if(z.n>0)return;z.n=.5;
  if(S.ph==="off"){S.off.U.forEach(function(u){if(u.hp>0&&!flies(u)&&dist(u,z)<=z.r+.3)hitUnit(S,{id:u.id,d:u.mh*HLP.pool.d*.5});});return;}
  S.T.slice().forEach(function(t){var s=t._s;if(!s||!(s.cap||isWall(t.k))||t.hp<=0||t.dn>0||dist(t,z)>z.r+.8)return;later(S,.01,{ty:"g",bid:t.id,mid:"",d:t.mh*HLP.pool.d*(UN[t.v]&&UN[t.v].g>3||TK[t.k].g>3?.5:1)});});}
function hellDie(S,m){var i,q,p,P=HLP.pool;
  if(m.k==="kett"||m.k==="xkett"){zone(S,{k:"lava",x:m.x,z:m.z,r:P.r*(m.k==="xkett"?1.4:1),t:P.t});E({e:"spill",x:m.x,z:m.z});}
  if(m.k==="xbriq")for(i=0;i<6;i++){spawn(S,{k:"briq",r:m.r});q=S.M[S.M.length-1];q.rv=1;q.s=Math.max(0,m.s-1.6+i*.6);q.o=i%2?.8:-.8;p=pos(q.r,q.s);q.x=p.x-p.dz*q.o;q.z=p.z+p.dx*q.o;q.f=m.f;q.stn=.6;}
  if(m.k==="chal"&&m.cs)forgeOff(S,m,0);}
function hopSp(t){return TK[t.k].dev&&!TK[t.k].edge&&!TK[t.k].span&&!t.gone&&!(t.dn>0)&&SPOT[t.sp]&&SPOT[t.sp].road;}
/* 참이면 이번에는 걷거나 때리지 않음 */
function hellStep(S,m,K){
  var i,t,p,q,dx,dz,d,v,b;
  if(m.k==="flea"){
    if(m.hop){q=m.hop;q.t+=DT;d=Math.min(1,q.t/q.T);m.s=q.s0+(q.s1-q.s0)*d;p=pos(m.r,m.s);m.x=p.x-p.dz*m.o;m.z=p.z+p.dx*m.o;m.f=Math.atan2(p.dx,p.dz);m.bk="";if(d>=1){m.hop=null;m.no_=S.t+3;}return true;}
    if(m.ph!=="walk")return false;
    if(m.cr_>0){m.cr_-=DT;if(m.cr_<=0){m.hop={t:0,T:.5,s0:m.s,s1:m.s2};E({e:"hopf",id:m.id});}return true;}
    if(m.no_>S.t&&m.no_<S.t+60)return false;
    p=pos(m.r,m.s);
    for(i=0;i<S.T.length;i++){t=S.T[i];if(!hopSp(t)||m.nh_===t.id)continue;dx=t.x-m.x;dz=t.z-m.z;d=Math.hypot(dx,dz);if(d>2.1||dx*p.dx+dz*p.dz<.2)continue;
      v=m.s+d+CELL*.62;if(v>RT[m.r].L-1.6)return false;q=pos(m.r,v);
      if(S.T.some(function(z){return z!==t&&(hopSp(z)||z._s&&z._s.cap&&!(z.dn>0)&&z.hp>0)&&Math.hypot(z.x-q.x,z.z-q.z)<CELL*.75;})){m.nh_=t.id;return false;}   /* 내려설 자리에도 함정이나 막는 유닛이 있으면 못 넘음 */
      m.cr_=.6;m.s2=v;m.bk="";E({e:"crouch",id:m.id});return true;}
    return false;}
  if(m.k==="bat"){
    if(m.gr>0||m.ph!=="walk"||m.dn_)return false;
    if(m.tp){t=byId(S.T,m.tp);if(!t||t.gone||t.dn>0||t.zz>0&&!(m.hv>0)){m.tp="";m.hv=0;m.dn_=1;batBack(m);return false;}
      if(m.hv>0){m.hv-=DT;v=S.t*3;m.x=t.x+Math.sin(v)*.5;m.z=t.z+Math.cos(v)*.5;m.f=v+Math.PI/2;if(m.hv<=0){numb(S,t,"slam",HLP.batT);E({e:"soot",id:m.id,to:t.id,x:t.x,z:t.z});m.tp="";m.dn_=1;batBack(m);}return true;}
      dx=t.x-m.x;dz=t.z-m.z;d=Math.hypot(dx,dz)||1;v=spd(m)*1.2*DT;m.f=Math.atan2(dx,dz);if(d>v+.4){m.x+=dx/d*v;m.z+=dz/d*v;}else m.hv=1;return true;}
    if(S.M.reduce(function(a,q){return a+(q.k==="bat"&&q.tp&&q.hp>0?1:0);},0)>=HLP.batN)return false;b=null;d=HLP.batR*C;
    S.T.forEach(function(q){if(!TK[q.k].dev||isWall(q.k)||q.gone||q.zz>0||q.dn>0||q.zi>S.t&&q.zi<S.t+60||S.M.some(function(z){return z!==m&&z.tp===q.id&&z.hp>0;}))return;var e=dist(q,m);if(e<d){d=e;b=q;}});
    if(b){m.tp=b.id;return true;}}
  return false;}
function batBack(m){var p=pos(m.r,m.s);m.jx=m.x-(p.x-p.dz*m.o*1.9);m.jz=m.z-(p.z+p.dx*m.o*1.9);}
/* 칼리베아: 몹 하나를 모루에 올려 두드림. 이름 있는 정예는 특별 공격 없이 걸어옴 */
function forgeOff(S,m,op){var c=m.cs,q=c&&byId(S.M,c.to);if(q){q.hd_=0;q.stn=op?.8:0;batBack(q);}m.cs=null;m.bc=(m.hp<m.mh*.5?HLP.chal.iv2:HLP.chal.iv)*(m.xk==="rush"?.75:1);if(op)opened(S,m,HLP.chal.open,"hammer");}
function hellBoss(S,m,K){
  var P=HLP.chal,c=m.cs,q,b,bd;if(m.k!=="chal")return false;
  if(m.bc==null)m.bc=5;
  if(c&&c.k!=="forge")return hellHit(S,m,c);
  if(c){q=byId(S.M,c.to);if(!q||q.hp<=0){m.cs=null;m.bc=P.iv*.6;E({e:"bstop",id:m.id});return true;}
    c.t+=DT;q.hd_=1;q.stn=.2;q.bk="";q.x=m.x+Math.sin(m.f)*2.1;q.z=m.z+Math.cos(m.f)*2.1;
    if(c.t>=c.T){q.fg=1;q.stn=0;q.hd_=0;batBack(q);m.cs=null;m.bc=(m.hp<m.mh*.5?P.iv2:P.iv)*(m.xk==="rush"?.75:1);m.rs=.6;E({e:"bland",id:m.id,k:"forge",x:q.x,z:q.z,r:1.2,to:q.id});}
    return true;}
  if(m.rs>0){m.rs-=DT;return true;}
  m.bc-=DT;m.ac=(m.ac==null?P.at0:m.ac)-DT;if(m.ac<=0&&m.ph==="walk"&&hellAim(S,m))return true;
  if(m.bc>0||m.ph!=="walk"||m.bk)return false;
  b=null;bd=-1;S.M.forEach(function(q){if(q===m||q.hp<=0||q.fly||q.fg||q.hop||q.lf||q.ph!=="walk"||q.bk||MK[q.k].boss||dist(q,m)>P.r*C)return;var v=q.mh*(q.hp/q.mh);if(v>bd){bd=v;b=q;}});
  if(!b){m.bc=1;return false;}
  bossCast(S,m,"forge",P.T,{to:b.id,x:m.x+Math.sin(m.f)*2.1,z:m.z+Math.cos(m.f)*2.1,r:1.2});return true;}
/* 멀면 쇳물, 가까우면 망치(사용자 12-28). 나는 유닛과 도로 장치는 맞지 않음. 맞을 자리는 예고 동안 바닥에 보이고 그대로 떨어짐 */
function hellAt(t){return t.hp>0&&!(t.dn>0)&&!t.go&&!t.gone&&!(TK[t.k].dev&&!isWall(t.k))&&!(UN[t.v]&&/^a/.test(UN[t.v].c||""));}
function hellAim(S,m){var P=HLP.chal,A=P.sm,b=null,bd=P.nr,d,k,q;
  S.T.forEach(function(t){if(!hellAt(t))return;d=dist(t,m);if(d<bd){bd=d;b=t;}});
  if(b){k=Math.min(1,A.rc/(bd||1));m.f=Math.atan2(b.x-m.x,b.z-m.z);bossCast(S,m,"smash",A.T,{x:m.x+(b.x-m.x)*k,z:m.z+(b.z-m.z)*k,r:A.r});return true;}
  A=P.pr;bd=0;
  S.T.forEach(function(t){if(!hellAt(t)||dist(t,m)>A.far)return;var n=0,x=0,z=0;S.T.forEach(function(q){if(hellAt(q)&&dist(q,t)<A.r){var w=q._s&&q._s.cap||isWall(q.k)?2:1;n+=w;x+=q.x*w;z+=q.z*w;}});if(n>bd){bd=n;b={x:x/n,z:z/n};}});
  if(!b){m.ac=1;return false;}
  m.f=Math.atan2(b.x-m.x,b.z-m.z);bossCast(S,m,"pour",A.T,{x:b.x,z:b.z,r:A.r});return true;}
function hellHit(S,m,c){var P=HLP.chal,A;
  c.t+=DT;if(c.t<c.T)return true;m.cs=null;m.ac=(m.hp<m.mh*.5?P.av2:P.av)*(m.xk==="rush"?.75:1);m.rs=.5;
  if(c.k==="pour"){A=P.pr;E({e:"bland",id:m.id,k:"pour",x:c.x,z:c.z,r:c.r,fl:A.fl});later(S,A.fl,{ty:"melt",x:c.x,z:c.z,r:c.r});return true;}
  A=P.sm;E({e:"bland",id:m.id,k:"smash",x:c.x,z:c.z,r:c.r});
  S.T.slice().forEach(function(t){if(!hellAt(t)||dist(t,c)>c.r+.5)return;var s=t._s;
    if(s&&s.cap||isWall(t.k))later(S,.01,{ty:"g",bid:t.id,mid:"",d:t.mh*A.d*(UN[t.v]&&UN[t.v].g>3||TK[t.k].g>3?.5:1)});else numb(S,t,"smash",A.n);});
  return true;}
function meltIn(S,p){var A=HLP.chal.pr;zone(S,{k:"lava",x:p.x,z:p.z,r:p.r,t:A.t});E({e:"spill",x:p.x,z:p.z,r:p.r});S.T.forEach(function(t){if(hellAt(t)&&!isWall(t.k)&&dist(t,p)<=p.r+.5)drag(S,t,A.x,A.t);});}
/* 수비대장이 용암에 눈덩이를 던짐. 멀면 다가감 */
function coolStep(S,h){var L=S.lv;if(!L||L.st!==1&&L.st!==2){h.cl=0;return false;}
  var dx=L.x-h.x,dz=L.z-h.z,d=Math.hypot(dx,dz)||1;h.cd-=DT;if(h.at>0)h.at-=DT;h.mv=0;h.tx=h.x;h.tz=h.z;h.f=Math.atan2(dx,dz);
  if(d>10){var v=4.6*DT;h.x+=dx/d*v;h.z+=dz/d*v;h.tx=h.x;h.tz=h.z;h.mv=1;return true;}
  if(h.cd>0)return true;var W=WP[h.wp],fl=Math.min(.6,.2+d*.03);h.cd=.75;h.at=.3;E({e:"hatk",w:W.ht,k:h.wp});E({e:"shot",id:"hero",k:"h_ball",x:L.x+(rnd(S)-.5)*2.4,z:L.z+(rnd(S)-.5)*2.4,w:W.ht,fl:fl,arc:1});later(S,W.ht+fl,{ty:"cool",n:1});return true;}
/* ───── 장군 셋 ─────
   S.gn: k 장군, G 눈무덤 [{x,z,r,s,o,k,hp,t}], xl 뚫릴 수 있는 길, xo 뚫린 길, N 처음 몹 수, o 새 길로 보낸 수, c 갈고리로 끊은 줄 */
function genOf(S){return S.M.filter(function(m){return m.hp>0&&GNP[m.k];})[0];}
function sweep(S,x,z,r){S.gn.G=S.gn.G.filter(function(g){if(g.t>GNP.moth.life-GNP.moth.hard||Math.hypot(g.x-x,g.z-z)>r+.4)return true;E({e:"grave",x:g.x,z:g.z,off:1});return false;});}
function genDie(S,m){var g=S.gn,K=MK[m.k];
  if(m.k==="reel"&&!m.cut){E({e:"kcut",id:m.id,to:(genOf(S)||{}).id});return;}
  if(m.k==="beet"){sendOut(S,1,0);sendOut(S,2,0);return;}
  if(m.k==="moth"){g.G=[];return;}
  if(g.k!=="moth"||m.rv||m.tw||m.el||K.big||K.boss||m.fly||m.ph!=="walk"||g.G.length>=30)return;var b=genOf(S);if(!b&&!S.Q.some(function(q){return q.k==="moth";}))return;
  if(S.T.some(function(t){return TK[t.k].dev&&!isWall(t.k)&&dist(t,m)<1.6||t.k==="flame"&&dist(t,m)<2.2*C;})||m.bu>0)return;
  g.G.push({x:+m.x.toFixed(2),z:+m.z.toFixed(2),r:m.r,s:m.s,o:m.o,k:m.k,hp:m.mh,t:GNP.moth.life});E({e:"grave",x:m.x,z:m.z});}
/* 남겨 둔 몹 묶음을 내보냄. x 이면 뚫린 길로(모두 합쳐 처음 몹의 GNP.beet.lane 까지) */
function sendOut(S,n,x){var g=S.gn,i=0;S.Q.forEach(function(q){if(q.hd!==n)return;q.t=+(S.t+.5+i*.4).toFixed(2);q.hd=0;i++;if(x&&g.xl>=0&&g.o<g.N*GNP.beet.lane){q.r=g.xl;g.o++;}});S.Q.sort(function(a,b){return a.t-b.t;});}
function genStep(S){
  var g=S.gn,i,z;for(i=g.G.length-1;i>=0;i--){g.G[i].t-=DT;if(g.G[i].t<=0)g.G.splice(i,1);}
  if(g.G.length)for(i=0;i<S.Z.length;i++){z=S.Z[i];if(/^(brth|strip|sun|ray|pool)$/.test(z.k))sweep(S,z.x,z.z,z.r||1);}
  if(g.k==="beet"){if(S.t>GNP.beet.t1)sendOut(S,1,0);if(S.t>GNP.beet.t2)sendOut(S,2,0);}
}
/* 지금 줄을 잡고 있는 얼레꾼 */
function lines(S){return S.M.filter(function(q){return q.k==="reel"&&q.hp>0&&!q.cut;}).length;}
function genBoss(S,m,K,L){
  var P=GNP[m.k],c=m.cs,g=S.gn,i,p,q;if(!g)return false;
  if(m.bc==null)m.bc=m.k==="beet"?99:m.k==="weas"?5:6;
  if(m.k==="weas"){
    if(m.fal&&!(m.gr>.1)){m.fal=0;m.gr=0;rise(S,m);return false;}   /* 떨어져 있는 동안 기절해 있었어도 꼭 다시 떠오름 */
    if(m.gr>0){m.hi=0;if(m.gr<900)return false;}
    else{m.hi=lines(S);if(!m.hi&&S.t>3){m.cs=null;m.up=m.up||0;m.gsl=0;if(m.up>=P.up){m.gr=999;opened(S,m,P.fall,"fall");}else{m.gr=P.fall;m.fal=1;opened(S,m,P.fall-.2,"fall");}E({e:"ground",id:m.id,rest:1});return true;}}}
  if(m.k==="beet"){
    S.T.forEach(function(t){if(TK[t.k].dev&&!isWall(t.k)&&m.ph==="walk"&&dist(t,m)<1.5&&!(t.zz>0))numb(S,t,"slam",P.trap);});
    if(m.psh>0){m.psh-=DT;var w=byId(S.T,m.pt);if(!w||w.hp<=0||w.dn>0)m.psh=0;else{m.f=Math.atan2(w.x-m.x,w.z-m.z);if(m.psh<=0){m.np=(m.np||[]).concat(m.pt);if(isWall(w.k)){later(S,.01,{ty:"g",bid:w.id,mid:"",d:w.mh*(TK[w.k].g?.35:2)});}else drag(S,w,.4,4);E({e:"bland",id:m.id,k:"push",x:w.x,z:w.z,r:1.6});}}if(m.psh>0)return true;}
    if(!c&&m.ph==="walk")for(i=0;i<S.T.length;i++){q=S.T[i];if(!q._s||!q._s.cap||q.hp<=0||q.dn>0||q.op>0||q.rol>0||(m.np||[]).indexOf(q.id)>=0||dist(q,m)>1.9)continue;m.psh=P.wall;m.pt=q.id;E({e:"bcast",id:m.id,k:"push",T:P.wall,x:q.x,z:q.z,r:1.6});return true;}
    i=m.hp<m.mh*.45?2:m.hp<m.mh*.75?1:0;if(!c&&i>(m.pn||0)&&m.ph==="walk"&&L-m.s>4){m.pn=(m.pn||0)+1;bossCast(S,m,"plow",P.plow,{x:m.x+Math.sin(m.f)*1.6,z:m.z+Math.cos(m.f)*1.6,r:1.8,nd:hpOf(S.w)*(chOf(S).hp||1)*P.flip});return true;}}
  if(c){c.t+=DT;if(c.t<c.T)return true;m.cs=null;m.bc=m.k==="moth"?(m.hp<m.mh*.5?P.iv2:P.iv)-P.T:P.iv-P.T;m.rs=.6;
    if(c.k==="harp"){var n=Math.min(m.cr==null?P.n:m.cr,P.n),up=0;g.G.sort(function(a,b){return dist(a,m)-dist(b,m);});g.G=g.G.filter(function(z){if(up>=n||dist(z,m)>P.r*C)return true;up++;spawn(S,{k:z.k,r:z.r});q=S.M[S.M.length-1];q.rv=1;q.s=z.s;q.o=z.o;q.hp=q.mh=Math.max(1,Math.round(z.hp*P.hp));p=pos(q.r,q.s);q.x=p.x-p.dz*q.o;q.z=p.z+p.dx*q.o;q.stn=.7;E({e:"wakeup",id:q.id,x:q.x,z:q.z});return false;});E({e:"bland",id:m.id,k:"harp",x:m.x,z:m.z,r:P.r*C,n:up});}
    else if(c.k==="wind"){var X=Math.sin(c.a),Z=Math.cos(c.a);S.T.forEach(function(t){if(TK[t.k].dev||t.dn>0)return;var dx=t.x-m.x,dz=t.z-m.z,u=dx*X+dz*Z;if(u<-.5||u>P.len*C||Math.abs(dx*Z-dz*X)>P.w*C)return;if(warm(S,t))return;t.wnd=P.wind;E({e:"drag",id:t.id,t:P.wind});});E({e:"bland",id:m.id,k:"wind",x:c.x,z:c.z,r:1,a:c.a,l:c.l,w:c.w});}
    else if(c.k==="plow"){if(g.xl>=0)g.xo=1;sendOut(S,m.pn,1);E({e:"bland",id:m.id,k:"plow",x:c.x,z:c.z,r:2.4,l:g.xl});}
    return true;}
  if(m.rs>0){m.rs-=DT;return true;}
  m.bc-=DT;
  if(m.k==="moth"){if(m.bc>0||m.ph!=="walk")return false;if(!g.G.some(function(z){return dist(z,m)<=P.r*C;})){m.bc=.5;return false;}bossCast(S,m,"harp",P.T,{x:m.x,z:m.z,r:P.r*C});return true;}
  if(m.k==="weas"&&!(m.gr>0)){
    if(m.bc<=0&&m.ph==="walk"){q=hub(S,m,P.len*C,1.6*C);if(q)m.f=Math.atan2(q.x-m.x,q.z-m.z);var l=P.len*C/2;bossCast(S,m,"wind",P.T,{x:m.x+Math.sin(m.f)*l,z:m.z+Math.cos(m.f)*l,r:1,a:m.f,l:l,w:P.w*C});return true;}
    if(m.hi>0&&m.ph==="walk"&&m.s>=L*P.stop&&(m.wt=(m.wt||0)+DT)<P.wait)return true;}
  return false;
}
/* 다시 떠오름: 새 얼레꾼 둘과 함께 */
function rise(S,m){m.up=(m.up||0)+1;m.wt=0;m.hi=2;m.bc=5;var rl=S.gn.rl;for(var i=0;i<2;i++){spawn(S,{k:"reel",r:rl[(m.up+i)%rl.length]});var q=S.M[S.M.length-1],p;q.hp=q.mh=Math.round(hpOf(S.w)*(chOf(S).hp||1)*GNP.weas.line);q.s=RT[q.r].L*.3;p=pos(q.r,q.s);q.x=p.x;q.z=p.z;}E({e:"krise",id:m.id});}
var SD={picked:picked,refOf:refOf,noMat:noMat,nearMob:nearMob,BLDT:BLDT,KMUL:KMUL,KHP:KHP,toPlan:toPlan,JAM:JAM,JAMR:JAMR,HEAL:HEAL,roleOf:roleOf,report:report,iceFree:iceFree,KWON:KWON,KWP:KWP,GN:GN,GNP:GNP,GNON:GNON,GNOK:GNOK,GL:GL,GLON:GLON,campX:campX,wxOf:wxOf,wxNow:wxNow,CHL:CHL,CHM:CHM,CHW:CHW,today:today,STY:STY,SKL:SKL,ZG:ZG,FIN:FIN,NMAX:NMAX,ELH:ELH,HPC:HPC,hpOf:hpOf,opens:opens,lanes:lanes,turned:turned,landNo:landNo,RL:RL,finish:finish,VAR:VAR,HS:HS,HW:HW,hsNo:hsNo,mobs:ORDER.concat(VAR,ICEL,"reel",HLL),HELL:HELL,HLL:HLL,HLP:HLP,HB:HB,bkOf:bkOf,hellW:hellW,hellOf:hellOf,lavaOf:lavaOf,onLava:onLava,onStone:onStone,ICE:ICE,ICEL:ICEL,IC:IC,BOSS:BOSS,TRAIT:TRAIT,bossOf:bossOf,mbase:mbase,GR:GR,SHCD:SHCD,backOk:backOk,RUN:RUN,shiftNo:shiftNo,LSD:LSD,JOG:JOG,CB:CB,CBS:CBS,TR:TR,RRC:RRC,SUP:SUP,supOf:supOf,BUM:BUM,BUD:BUD,cards:cards,pend:pend,cnt:cnt,capU:capU,heads:heads,devs:devs,capD:capD,TRX:TRX,pair:pair,DV2:DV2,TFEE:TFEE,isWall:isWall,LANDS:LANDS,CELL:CELL,NR:NR,NE:NE,EN:EN,ways:ways,openSp:openSp,placeNo:placeNo,GD:U_.GD,CL:CL,UN:UN,RX:U_.RX,HINT:U_.HINT,DR:DR,PITY:PITY,SWAPC:SWAPC,MID:MID,gOf:gOf,qOf:qOf,clsOf:clsOf,KC:U_.KC,mixes:mixes,vt:vt,roadOf:roadOf,trOf:trOf,sums:sums,plan:plan,fits:fits,taken:taken,mergeNo:mergeNo,MGT:MGT,oldRun:oldRun,DT:DT,C:C,OPEN:OPEN,SPOTW:SPOTW,OFFE:OFFE,offAt:offAt,nextOff:nextOff,waitOf:waitOf,early:early,power:power,foePower:foePower,odds:odds,DEB:DEB,deb:deb,isOpen:isOpen,TK:TK,TL:TL,DL:DL,rnOf:rnOf,seat:seat,PACE:PACE,spd:spd,MK:MK,ORDER:ORDER,BK:BK,WP:WP,SK:SK,MP:MP,skNo:skNo,KEEP:KEEP,sOf:sOf,LOONW:LOONW,LOONM:LOONM,loons:loons,OBJR:OBJR,PINS:PINS,must:must,pinAt:pinAt,pinOk:pinOk,route:route,MGD:MGD,RCP:RCP,keyOf:keyOf,DRAW:DRAW,inc:inc,refund:refund,worn:worn,fixCost:fixCost,GATE:GATE,BASE:BASE,GATEHP:GATEHP,BASEHP:BASEHP,RT:RT,RN:RN,SPOT:SPOT,ENG:ENG,OFFT:OFFT,
  newRun:newRun,act:act,step:step,stat:stat,waveOf:waveOf,campOf:campOf,uncovered:uncovered,linked:linked,pathDone:pathDone,pos:pos,cover:cover,cleared:cleared,pack:pack,unpack:unpack,
  take:function(){var e=ev;ev=[];return e;}};
/* 한 번에 조합하기(make.js): 놓을 수 있는 칸은 재료가 빠진 뒤의 맵에서 셈 */
function cellsOf(S,x,one){var use=x.use.filter(function(q){return q.at==="T";}).map(function(q){return q.t;}),D=Object.assign({},S,{T:S.T.filter(function(q){return use.indexOf(q)<0;})}),L=[];if(x.big)return [MID];
  SPOT.some(function(q){if(placeNo(D,x.k,q.i,"",x.v)||S.ph==="def"&&x.dev&&nearMob(S,q))return;if(x.dev&&TK[x.k].span){var p=pair(D,q.i,"");if(!p||p[0]!==q.i||S.ph==="def"&&nearMob(S,SPOT[p[1]]))return;}L.push(q.i);return one;});return L;}   /* one: 한 칸이라도 있는지만 볼 때 */
var MK_=(typeof module!=="undefined"&&module.exports?require("./make.js"):root.SDK).init({TK:TK,UN:UN,CL:CL,RXO:RXO,FEE:U_.FEE,feeRx:U_.feeRx,tfee:tfee,mixes:mixes,fits:fits,taken:taken,noMat:noMat,isOpen:isOpen,TL:TL,DL:DL,cellsOf:cellsOf});
SD.mk=MK_;SD.cellsOf=cellsOf;SD.homeOf=homeOf;SD.unNo=unNo;SD.UNT=UNT;
if(typeof module!=="undefined"&&module.exports)module.exports=SD;else root.SD=SD;
})(typeof window!=="undefined"?window:this);
