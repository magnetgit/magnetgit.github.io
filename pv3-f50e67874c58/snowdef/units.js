/* 눈고개 수비대 · 등급과 조합 표(순수 자료, node 에서도 씀). 설계표 6판(2026-12-26).
   새 유닛은 몸(k)이 지금 있는 동물이고 갈래(v)가 유닛 이름표인 타워로 다룸: 모델이 나오기 전까지 mv 의 모습을 빌림. 모델이 오면 m 에 파일 이름만 적으면 됨. */
(function(root){
"use strict";
/* 등급 0~6. c 어두운 창의 글자 색, d 눈 배경의 글자 색 */
var GD=[{n:"일반",c:"#F2F5F8",d:"#4A5563"},{n:"고급",c:"#6FD38A",d:"#1E7A3C"},{n:"특수",c:"#6DB3FF",d:"#1F62B8"},{n:"고대",c:"#C39BFF",d:"#7440C4"},{n:"전설",c:"#FFC94A",d:"#8A5A00"},{n:"신화",c:"#FF8A75",d:"#B5301C"},{n:"히든",c:"#5FE0CF",d:"#0B7468"}];
/* 병과 */
var CL={air:"공중 광역",asup:"공중 지원",far:"원거리",near:"근거리",grd:"방어",pull:"끌어당기기",sup:"지원"};
var KC={peng:["far"],squ:["far"],beav:["far"],deer:["near"],wal:["grd","near"],ott:["pull"],alp:["sup"],racc:["sup"]};
/* id: n 이름, g 등급, c 병과, q 더하기 숫자(6 은 전용 조합식으로만), k 몸, mv 빌린 모습, big 중앙에만, p 힘(하위 하나 = 1), s 능력. 피해 d 는 p 와 공격 꼴에서 셈 */
function U(n,g,c,q,k,mv,p,s,big){return {n:n,g:g,c:c,q:q,k:k,mv:mv,p:p,s:s,big:big?1:0};}
var UN={
 eagl:U("독수리 연발 석궁수",2,"air",2,"peng","b",2.9,{ty:"bolt",r:5.5,iv:3,multi:3,air:1,gnd:1}),
 falA:U("송골매 강습병",2,"air",3,"beav","b",4.6,{ty:"shell",r:7,iv:5,ao:1.6,min:0,air:1,gnd:1}),
 fliz:U("날도마뱀 불씨 투척병",2,"air",3,"beav","b",4.2,{ty:"shell",r:6,iv:3,ao:1.1,min:0,brn:3,brm:.25,air:1,gnd:1}),
 crnA:U("두루미 등불 길잡이",2,"asup",2,"alp","",1,{ty:"aura",r:3.5,as:.1,far:.8,nh:0}),
 goos:U("기러기 편대장",2,"asup",3,"alp","a",1,{ty:"aura",r:4.5,as:.1,v9:8,nh:0}),
 moos:U("말코손바닥사슴 코코아 포병",2,"far",2,"deer","a",2.9,{ty:"pool",r:6.5,iv:3,ao:1.4,dur:4,gnd:1}),
 boaA:U("멧돼지 물수제비 포수",2,"far",3,"beav","",4.6,{ty:"shell",r:6.5,iv:2.5,ao:1.2,min:1.5,clus:.4,gnd:1}),
 tigA:U("백두산호랑이 의수 검객",2,"near",2,"wal","",2.9,{ty:"slash",r:2.5,iv:1.6,wide:1.4,gnd:1}),
 badg:U("오소리 쌍도끼 돌격병",2,"near",3,"wal","b",4.6,{ty:"bolt",r:3.2,iv:3.2,ric:2,rim:.8,push:0,gnd:1}),
 porA:U("호저 가시 방패병",2,"grd",2,"wal","a",2.4,{ty:"slash",r:2.4,iv:2.4,wide:.8,cap:4,gnd:1,taunt:0}),
 pang:U("천산갑 굴림 방벽",2,"grd",3,"wal","a",3,{ty:"slash",r:2,iv:6,wide:1.2,cap:5,big:1,psm:1.2,gnd:1}),
 orcA:U("범고래 닻 사슬꾼",2,"pull",2,"ott","b",2.4,{ty:"hook",r:5,iv:2.4,pl:1,reel:1.5,gt:5,air:1,gnd:1}),
 lynx:U("스라소니 그물 포수",2,"pull",3,"ott","a",2.6,{ty:"hook",r:5,iv:5,pl:1,ao:1.7,gt:5,sl:.35,sd:4,air:1,gnd:1}),
 cmlA:U("쌍봉낙타 온기 배달부",2,"sup",2,"alp","",1,{ty:"aura",r:3.5,as:.08,brave:1,nh:.5}),
 belA:U("흰고래 메아리 나팔수",2,"sup",3,"racc","a",1.2,{ty:"pulse",r:4,iv:5.5,sl:.42,sd:3,air:1,gnd:1,sixth:0}),
 falB:U("송골매 눈폭탄 편대",3,"air",4,"beav","a",9,{ty:"shell",r:8,iv:6,ao:2.4,min:0,air:1,gnd:1}),
 drak:U("드레이크 불씨 지기",3,"air",4,"beav","b",9,{ty:"shell",r:7,iv:5,ao:1.4,min:0,brn:4,brm:.3,clus:.35,air:1,gnd:1}),
 arch:U("시조새 깃털 표식수",3,"asup",4,"alp","",1,{ty:"aura",r:4.5,as:.15,far:.4,nh:0}),
 hors:U("털말 화살비 궁수",3,"far",4,"squ","b",9,{ty:"bolt",r:7.5,iv:4.2,ao:1.8,air:1,gnd:1}),
 tigB:U("백두산호랑이 톱니 대검",3,"near",4,"wal","",9,{ty:"slash",r:2.9,iv:3.4,wide:1.1,chip:2,gnd:1}),
 musk:U("사향소 철벽 대장",3,"grd",4,"wal","a",6,{ty:"slash",r:2.4,iv:4.4,wide:1.6,cap:7,big:1,stm:.5,care:.02,gnd:1}),
 turt:U("바다거북 네 닻 항구",3,"pull",4,"ott","",7,{ty:"hook",r:5.5,iv:2.6,multi:4,pl:1,reel:1.5,gt:5,air:1,gnd:1}),
 slot:U("땅늘보 담요 거인",3,"sup",4,"alp","b",1,{ty:"aura",r:4.5,as:.25,brave:1,rep:6,care:.02,nh:1}),
 falC:U("송골매 칼깃 대장",4,"air",5,"peng","a",19,{mn:9,ty:"bolt",r:8.5,iv:5,air:1,gnd:1}),
 wyvr:U("와이번 하늘 낚아채기",4,"air",6,"beav","b",30,{mn:5,ty:"shell",r:8,iv:5,ao:1.8,min:0,bury:1,psm:1,air:1,gnd:1}),
 crnB:U("두루미 겨울 지휘자",4,"asup",5,"alp","a",1,{ty:"aura",r:5,as:.3,far:.6,rep:3,nh:0}),
 peac:U("공작 천 개의 눈",4,"asup",6,"alp","",1,{ty:"aura",r:7,as:.2,far:1.8,spot:5,mk:.35,mkt:5,nh:0}),
 boaB:U("멧돼지 통나무 거포",4,"far",5,"beav","a",19,{mn:6,ty:"shell",r:9,iv:9,ao:1.8,min:2,gnd:1}),
 esea:U("코끼리물범 신기전 화차",4,"far",6,"peng","b",30,{mn:9,ty:"bolt",r:9.5,iv:6,brn:2,brm:.2,air:1,gnd:1},1),
 tigC:U("백두산호랑이 팔칼 대장",4,"near",5,"wal","",36,{mn:4,ty:"slash",r:3.2,iv:1.5,wide:1.5,chip:2,gnd:1}),
 bulg:U("불가사리 쇠먹보",4,"near",6,"wal","",30,{mn:4,ty:"slash",r:5,iv:4,wide:3.2,chip:5,gnd:1},1),
 rhin:U("털코뿔소 되받는 성벽",4,"grd",5,"wal","a",12,{mn:4,ty:"slash",r:3,iv:4,wide:1,cap:9,big:1,thn:1.2,gnd:1}),
 porB:U("호저 가시 요새",4,"grd",6,"wal","a",24,{mn:9,ty:"bolt",r:8,iv:12,cap:0,stk:.1,push:0,gnd:1},1),
 wolv:U("울버린 하늘 사냥꾼",4,"pull",5,"ott","b",16,{mn:5,ty:"hook",r:6.5,iv:5,pl:1,reel:2,gt:999,slam:40,air:1,gnd:1}),
 krak:U("크라켄 여덟 팔",4,"pull",6,"ott","",26,{mn:9,ty:"hook",r:8.5,iv:8,pl:1,reel:1.5,gt:5,gst:1,air:1,gnd:1},1),
 monk:U("눈원숭이 온천 지기",4,"sup",5,"deer","a",10,{mn:4,ty:"pool",r:6,iv:11,ao:1.8,dur:5,as:.3,gnd:1}),
 belB:U("흰고래 산울림 오르간",4,"sup",6,"racc","a",8,{mn:8,ty:"pulse",r:8,iv:12,sl:.55,sd:3,sixth:1,air:1,gnd:1,as:.3},1),
 falD:U("기계 송골매 강습기",5,"air",10,"beav","b",110,{mn:9,ty:"shell",r:11,iv:12,ao:2.6,min:0,brn:5,brm:.2,air:1,gnd:1}),
 drgn:U("눈고개의 용",5,"air",10,"deer","b",110,{mn:7,ty:"cone",r:7,iv:10,wide:.8,melt:4,push:0,brn:4,brm:.2,air:1,gnd:1}),
 phnx:U("봉황 하늘 길잡이",5,"asup",10,"alp","a",1,{ty:"aura",r:12,as:.55,far:1.5,shout:9,rep:10,rez:.5,nh:1}),
 mamm:U("매머드 이동 포대",5,"far",10,"beav","a",110,{mn:7,ty:"shell",r:12,iv:4,ao:2.2,min:3,gnd:1},1),
 tigD:U("기계 호랑이 대장군",5,"near",10,"wal","",175,{mn:8,ty:"slash",r:6.5,iv:8,wide:3.2,chip:6,gnd:1},1),
 haet:U("해태 산문 수호자",5,"grd",10,"wal","a",340,{mn:7,ty:"slash",r:6.5,iv:9,wide:3.2,cap:0,care:.03,gnd:1},1),
 hyun:U("현무 소용돌이",5,"pull",10,"ott","a",230,{mn:12,ty:"hook",r:10,iv:14,pl:1,ao:3.4,reel:3,gt:5,sl:.5,sd:3,air:1,gnd:1},1),
 toad:U("금두꺼비 큰 종",5,"sup",10,"racc","",40,{mn:10,ty:"pulse",r:12,iv:20,sl:.4,sd:3,air:1,gnd:1,as:.8,brave:1},1),
 samj:U("삼족오 해 나르는 새",6,"air",12,"beav","b",900,{mn:90,ty:"shell",r:14,iv:20,ao:3.2,min:0,chip:12,brn:4,brm:.2,air:1,gnd:1}),
 mdrg:U("메카 드래곤",6,"air",12,"deer","",600,{mn:50,ty:"shell",r:9,ao:1,iv:14,melt:12,air:1,gnd:1,brn:3,brm:.3}),
 smil:U("검치호랑이 산군",6,"near",12,"wal","b",360,{mn:6,ty:"slash",r:7,iv:6,wide:.5,psm:1.5,chip:4,push:0,gnd:1}),
 narw:U("일각고래 별바다",6,"pull",12,"ott","b",330,{mn:7,ty:"hook",r:9,iv:8,pl:1,ao:2.8,reel:2,gt:5,gst:1,air:1,gnd:1})
};
/* 한 번에 여럿을 맞히는 꼴을 하나 몫으로 바꾸는 배수(전투력 셈과 같이 씀) */
function many(s){if(s.mn)return s.mn;var a=1+(s.ao||0)*.6;if(s.multi)a*=1+(s.multi-1)*.6;else if(s.two)a*=2;if(s.ty==="slash")a*=1+Math.min(1.8,s.wide)*.55;else if(s.ty==="cone")a*=2;else if(s.ty==="pulse")a*=2;else if(s.ty==="pool")a*=Math.max(1,(s.dur||1)*.5);if(s.ric)a*=1+s.ric*.4;if(s.pierce)a*=1.5;if(s.clus)a*=1+s.clus*1.1;if(s.brn)a*=1+(s.brm||0);return a;}
/* 3D 모델이 온 유닛의 모델 이름. 호랑이 줄의 윗등급은 제 모델이 올 때까지 특수 호랑이의 모습 */
var MD={falA:"tw_fala",falB:"tw_falb",falC:"tw_falc",falD:"tw_fald",crnA:"tw_crna",crnB:"tw_crnb",mamm:"tw_mamm",tigA:"tw_tiga",orcA:"tw_orca",eagl:"tw_eagl",arch:"tw_arch",wolv:"tw_wolv",porA:"tw_pora",rhin:"tw_rhin",fliz:"tw_fliz",moos:"tw_moos",turt:"tw_turt",slot:"tw_slot",drak:"tw_drak",wyvr:"tw_wyvr",badg:"tw_badg",boaB:"tw_boar",drgn:"tw_drgn",lynx:"tw_lynx",esea:"tw_eseal",pang:"tw_pango",goos:"tw_goose",boaA:"tw_boara",krak:"tw_krak",belA:"tw_bela",belB:"tw_orga",narw:"tw_narw",hyun:"tw_hyun",phnx:"tw_phnx",peac:"tw_peac",hors:"tw_horse",bulg:"tw_bulga",musk:"tw_musk",cmlA:"tw_cmla",tigB:"tw_tigb",tigC:"tw_tigc",tigD:"tw_tigd",smil:"tw_sabr",monk:"tw_monk",samj:"tw_samj",haet:"tw_haet",mdrg:"tw_mdrg",porB:"tw_porb",toad:"tw_toad"};
var HPG=[0,0,420,900,1900,5200,6000];
for(var id in UN){var u=UN[id],s=u.s;if(u.g>4&&u.p>1)u.p=Math.round(u.p*1.7);   /* 신화를 세운 판이 더 쉬워지게(시험 봇 완주 14판 가운데 9 → 12) */
  s.d=s.ty==="aura"?0:+(u.p*10*(s.ty==="beam"?1:s.iv)/many(s)).toFixed(2);if(s.ty==="beam"){s.d2=s.d*1.4;s.d*=.6;}
  s.hp=Math.round(HPG[u.g]*(u.c==="grd"?2.6:u.c==="near"?1.4:1));if(s.big==null)s.big=0;if(u.c!=="grd")s.cap=0;s.v=id;u.key=u.k+"_"+id;if(MD[id])u.md=MD[id];
  /* 몸에서 물려받지 않을 것 */
  ["two","multi","ao","push","wx","bx","gt","reel","sixth","shout","rep","min","melt","airx","ramp","pierce","heal1st","as","nh","sl","sd"].forEach(function(q){if(s[q]==null)s[q]=0;});if(u.c==="far"||u.c==="air")s.bx=1.5;}
/* 새 유닛의 특성(어느 공격 꼴에나 듦) */
var TRU={u1:{n:"무거운 한 방",ic:"rage",f:{xd:1.25},job:"피해와 응원이 25% 늘어요"},u2:{n:"빠른 손놀림",ic:"up",f:{xs:1.2},job:"20% 더 자주 공격해요"},u3:{n:"넓은 눈",ic:"eye",f:{xr:1.15},job:"15% 더 멀리 닿아요"},
 u4:{n:"사냥꾼의 표식",ic:"aim",f:{mk:.2,mkt:4},job:"맞은 몹은 4초 동안 모두에게 피해 20%를 더 받아요",no:"aura"},u5:{n:"마무리",ic:"fin",f:{fin:.1},job:"체력이 10%도 안 남은 몹을 바로 쓰러뜨려요 (대장 제외)",no:"aura"},
 u6:{n:"갑옷 부수기",ic:"crack",f:{chip:3},job:"맞힐 때마다 얼음 갑옷이 크게 깎여요",no:"aura"},u7:{n:"튼튼한 몸",ic:"guard",f:{xh:1.6},job:"체력이 60% 늘어요"},
 u8:{n:"마지막 힘",ic:"rage",f:{last:.5},job:"성문 체력이 절반 아래면 1.5배 빨리 공격해요",no:"aura"},u9:{n:"기운 나는 자리",ic:"up",f:{nas:.2},job:"2.5걸음 안의 다른 타워가 20% 빨리 공격해요"}};
/* 새 유닛마다 다른 공격. f 는 engine.js 의 style()·gift() 갈래 이름(특수·고대는 미리보기 77, 전설부터는 78), a 는 챙겨 주는 간격, q 는 몹이 이만큼 모일 때까지 잠깐 기다림, j 는 정보 창의 한 줄.
   s.mn 은 한 번 공격이 하는 일의 몫(맞히는 수와 되풀이를 합친 값). 있으면 many() 가 이것을 씀 */
var STY={
 eagl:{f:"strafe",j:"도토리를 길을 따라 한 줄로 흩뿌려요. 줄지어 오는 몹에 좋아요"},
 falA:{f:"rake",j:"가장 튼튼한 몹이 있는 길을 쇠 발톱으로 길게 긁어요"},
 fliz:{f:"stick",j:"끈끈한 불씨를 붙여요. 2초 뒤에 터져 둘레까지 태워요"},
 crnA:{f:"lamp",a:3,j:"둘레 타워가 더 멀리 봐요. 3초마다 등불 하나가 나는 몹부터 따라가요"},
 goos:{f:"vee",a:8,j:"8초마다 새끼 기러기 다섯이 지나가요. 둘레 타워의 다음 두 발이 두 배로 세져요"},
 boaA:{f:"skip",j:"포탄이 길을 따라 세 번 튕기며 나아가요"},
 badg:{f:"hop",j:"약한 몹 셋을 차례로 뛰어다니며 찍어요"},
 porA:{f:"fan",j:"앞을 막고 가시 여덟 개를 부채꼴로 한꺼번에 쏴요"},
 pang:{f:"roll",j:"공처럼 말려 길을 굴러 갔다 돌아오며 몹을 밀어내요. 구르는 동안은 길이 비어요"},
 lynx:{f:"gather",j:"넓은 그물로 덮고 끈을 당겨 앞선 몹을 뒤로 모아요"},
 cmlA:{f:"parcel",a:3,j:"3초마다 바쁜 타워에 따뜻한 짐을 던져요. 받은 타워는 6초 동안 빨라지고 얼지 않아요"},
 belA:{f:"swell",j:"앞으로 소리 벽을 천천히 밀어 보내요. 닿은 몹은 느려지고 나는 몹은 내려앉아요"},
 falB:{f:"dump",j:"가장 붐비는 곳에 눈폭탄을 쏟아요. 눈더미가 길 앞뒤로 흘러내려 발을 묶어요"},
 drak:{f:"ember",j:"불씨 하나가 가까운 몹으로 옮겨붙으며 여덟까지 번져요"},
 arch:{f:"plume",a:10,j:"10초마다 센 타워 셋에 깃털을 꽂아요. 더 멀리, 더 세게 쏘고 한 발이 뒤까지 뚫어요"},
 hors:{f:"rain",j:"하늘로 쏜 화살이 1초 뒤 넓은 자리에 비처럼 내려요"},
 tigB:{f:"saw",j:"가장 튼튼한 몹에게 뛰어올라 대검을 내리찍고, 박힌 톱니가 1초 동안 돌아요"},
 musk:{f:"quake",j:"철퇴로 땅을 울려요. 둘레 몹은 멈추고 둘레 벽과 타워는 고쳐져요"},
 slot:{f:"quilt",a:14,j:"둘레 타워가 빨라져요. 14초마다 큰 담요를 덮어 3초 동안 다치지도 멈추지도 않아요"},
 falC:{f:"feath",j:"칼깃 여덟 장이 크게 휘어 나갔다 돌아오며 두 갈래의 몹을 두 번 베어요"},
 wyvr:{f:"snatch",j:"가장 튼튼한 몹을 낚아채 높이 들었다가 뒤에 오는 떼 위로 떨어뜨려요"},
 crnB:{f:"tempo",a:3,j:"네 박자를 차례로 지휘해요. 멀리, 빠르게, 고치기, 멈추기가 3초씩 돌아가요"},
 peac:{f:"eyes",a:12,j:"둘레 타워가 더 멀리 봐요. 12초마다 꼬리를 펴 큰 몹의 약점에 표식을 붙여요"},
 boaB:{f:"log",q:4,j:"거대한 통나무를 굴려요. 굽이도 따라 돌며 길에 있는 몹을 모두 깔고 가요"},
 esea:{f:"swarm",q:4,j:"불화살 열두 발이 저마다 다른 몹을 골라 쫓아가요"},
 tigC:{f:"xcut",j:"몰린 곳에 뛰어들어 발톱으로 긁고 팔칼로 엇갈려 베어요"},
 bulg:{f:"maul",j:"사슬 철퇴로 둘레를 한 바퀴 쓸어요. 약해진 몹은 삼켜서 몸이 커지고 더 세져요"},
 rhin:{f:"repay",j:"길을 막고 맞을수록 쇠뇌가 당겨져요. 가득 차면 앞을 한 줄로 꿰뚫어요"},
 porB:{f:"fence",q:4,j:"가시 기둥을 쏘아 올려 붐비는 길목 셋에 울타리를 세워요"},
 wolv:{f:"bowl",j:"한 마리를 잡아 빙 돌린 뒤 뒤에 오는 몹들에게 던져요. 맞은 몹은 볼링 핀처럼 쓰러져요"},
 krak:{f:"arms",q:4,j:"눈 밑으로 여덟 팔을 뻗어 가장 센 몹 여덟을 붙잡고 조여요"},
 monk:{f:"spring",j:"길에 온천을 파요. 작은 몹과 나는 몹은 들어가 앉아 쉬느라 멈춰요"},
 belB:{f:"organ",j:"낮은 음으로 둘레 몹을 늘 느리게 하고, 12초마다 한꺼번에 멈춰 세워요"},
 falD:{f:"strip",q:3,j:"하늘을 가로지르며 길에 불길 띠를 길게 깔아요. 불길은 13초 동안 남아요"},
 drgn:{f:"breath",q:3,j:"머리를 천천히 돌리며 긴 불숨으로 훑어요. 훑은 몹은 얼음 갑옷이 사라져요"},
 phnx:{f:"orbit",a:25,j:"25초마다 지도를 한 바퀴 돌아요. 도는 동안 모두가 훨씬 멀리, 빠르게 쏴요. 쓰러지면 한 번 되살아나요"},
 mamm:{f:"wave",j:"포 여덟 문이 앞에서 뒤로 차례로 쏘아 폭발이 파도처럼 길을 훑어요"},
 tigD:{f:"six",q:3,j:"양팔 발톱을 펴고 길을 여섯 번 가로질러 달리며 모두 긁어요"},
 haet:{f:"pillar",q:3,j:"땅을 찍으면 돌기둥이 길을 따라 차례로 솟아 몹을 띄우고 막아요"},
 hyun:{f:"whirl",q:6,j:"눈 소용돌이를 일으켜 지도 절반의 몹을 한 점으로 빨아들여요"},
 toad:{f:"echo",q:3,j:"20초마다 배 속의 종을 울려요. 8초 동안 우리 편의 모든 공격이 한 번 더 나가요"},
 samj:{f:"sun",q:3,j:"작은 해가 길 위를 천천히 떠가며 몹과 얼음 갑옷을 녹여요"},
 mdrg:{f:"ray",q:3,j:"길에 내려앉아 뜨거운 빛기둥을 길을 따라 천천히 밀고 가요"},
 /* st: 연속찌르기의 맞는 시각들(새 모델 json 의 hit.attack), sx: 찌를 때마다 나눈 피해(합 1). st 를 지우면 한 번 찌르기 */
 smil:{f:"spear",st:null,sx:[.25,.25,.5],j:"창으로 한 줄을 꿰뚫고 크게 울부짖어요. 놀란 몹이 뒤로 달아나요"},
 narw:{f:"dive",q:3,j:"눈 밑으로 잠수했다가 가장 붐비는 곳에서 솟구쳐 모두를 띄워 올려요"},
 moos:{j:"높이 쏜 코코아가 떨어져 뜨거운 웅덩이를 남겨요"},
 tigA:{j:"의수로 대검을 끌어올려 앞을 한 번에 넓게 베어요"},
 orcA:{j:"닻을 곧게 던져 앞선 몹 하나를 제 앞으로 끌어와요"},
 turt:{j:"닻줄 넷을 한꺼번에 던져 걸린 몹 넷을 감아 들여요"}};
/* 전용 조합식. [개수, 등급, 무엇]: 유닛 id | 동물 | 병과 | "*" 아무 | "~" 서로 다른 */
var RX=[
 ["falB",[[1,2,"falA"],[2,0,"beav"]]],["drak",[[1,2,"fliz"],[1,0,"deer"],[1,0,"*"]]],["arch",[[1,2,"asup"],[2,0,"peng"]]],["hors",[[1,1,"deer"],[3,0,"peng"]]],
 ["tigB",[[1,2,"tigA"],[1,0,"wal"],[1,0,"deer"]]],["musk",[[1,1,"wal"],[2,0,"alp"]]],["turt",[[3,0,"ott"],[1,0,"wal"]]],["slot",[[1,1,"alp"],[1,1,"*"],[1,0,"*"]]],
 ["falC",[[1,3,"falB"],[2,0,"squ"]]],["wyvr",[[1,3,"drak"],[1,1,"*"],[1,0,"deer"]]],["crnB",[[1,2,"crnA"],[3,0,"racc"]]],["peac",[[1,3,"arch"],[1,2,"*"]]],
 ["boaB",[[1,2,"boaA"],[1,1,"beav"],[1,0,"*"]]],["esea",[[1,2,"far"],[2,2,"*"]]],["tigC",[[1,3,"tigB"],[1,2,"near"]]],["bulg",[[2,1,"wal"],[3,0,"deer"]]],
 ["rhin",[[2,2,"grd"],[1,0,"peng"]]],["porB",[[1,2,"porA"],[4,0,"squ"],[1,0,"wal"]]],["wolv",[[1,2,"pull"],[1,1,"beav"],[1,0,"ott"]]],["krak",[[1,3,"turt"],[4,0,"ott"]]],
 ["monk",[[3,0,"deer"],[2,0,"ott"]]],["belB",[[1,2,"belA"],[2,1,"racc"]]],
 ["falD",[[1,4,"falC"],[1,3,"air"],[2,1,"beav"]]],["drgn",[[1,4,"wyvr"],[1,3,"drak"],[1,2,"fliz"],[2,0,"deer"]]],["phnx",[[1,4,"asup"],[1,3,"*"],[2,0,"alp"],[2,0,"peng"]]],
 ["mamm",[[1,4,"far"],[4,1,"beav"]]],["tigD",[[1,4,"tigC"],[1,3,"grd"],[2,2,"*"],[3,0,"*"]]],["haet",[[1,4,"grd"],[1,3,"musk"],[3,0,"wal"]]],["hyun",[[1,4,"pull"],[2,3,"turt"]]],["toad",[[1,4,"sup"],[1,3,"slot"],[5,0,"~"]]],
 ["mdrg",[[1,4,"falC"],[1,4,"wyvr"],[1,0,"beav"]]],["samj",[[1,4,"falC"],[3,2,"asup"]]],["smil",[[1,4,"tigC"],[5,0,"alp"]]],["narw",[[1,4,"belB"],[2,1,"peng"],[2,0,"ott"]]]
].map(function(q){return {r:q[0],m:q[1]};});
/* 히든의 귀띔 */
var HINT={smil:"산의 임금은 따뜻한 이불 다섯을 좋아해요",samj:"가장 빠른 날개와 하늘의 등불 셋",mdrg:"같은 하늘을 나는 쇠와 비늘, 그리고 땜장이 하나",narw:"바다의 노래를 들으러 온 얼음 바다 친구들"};
/* 합치는 값: 더하기 / 전용 */
var FEE={add:[0,30,80,500,2800],rx:[0,0,0,400,2400]};
function feeRx(id,w){var u=UN[id];return u.g===6?440*w:u.g===5?350*w:u.g===4&&u.q===6?4200:FEE.rx[u.g];}
/* 신화의 고유 스킬: 평소 공격과 따로 t 초마다 차오르고, 1초 준비한 뒤 저절로 나감. f 는 engine.js 의 cast() 갈래, d 는 한 번 공격(s.d)의 몇 배인가 */
var SKL={
 tigD:{n:"산울림 포효",f:"roar",t:40,d:2.2,j:"포효로 모든 몹의 얼음 갑옷을 깨고, 가장 센 몹을 여섯 번 이어 베어요"},
 falD:{n:"구름 꿰뚫기",f:"stoop",t:40,d:4,j:"구름 위로 솟았다가 가장 붐비는 곳에 내리꽂혀요"},
 drgn:{n:"불비",f:"rain",t:40,d:.22,j:"하늘을 돌며 모든 길에 5초 동안 불비를 내려요"},
 phnx:{n:"되살리는 불꽃",f:"rise",t:40,w:2.8,d:0,j:"쓰러진 우리 편을 모두 일으켜 세워요"},
 mamm:{n:"초대형 눈덩이",f:"mega",t:40,d:8,j:"포 여덟 문을 모아 보스나 가장 센 몹에게 큰 눈덩이 한 발을 쏴요"},
 haet:{n:"산문 세우기",f:"gate",w:1.74,t:40,d:0,j:"몹이 오는 길마다 산문을 세워 5초 동안 막아요"},
 hyun:{n:"큰 물결",f:"tide",t:40,w:2,d:.6,j:"큰 물결로 길 위의 모든 몹을 뒤로 밀어내요. 보스는 조금만 밀려요"},
 toad:{n:"복 주머니",f:"gold",t:40,w:3.25,d:0,j:"10초 동안 쓰러뜨린 몹이 금화를 두 배로 줘요"}
};
/* 메카 용 기사(준비): 두 발로 선 새 모델이 들어오면 KN 을 1 로. 그때까지 게임은 지금 메카 드래곤 그대로이고, 시험은 SDKN=1(node) 이나 window.SDKN 으로 켬 */
var KN=0;
if(KN||(typeof window!=="undefined"?window.SDKN:typeof process!=="undefined"&&process.env.SDKN)){
  (function(z){z.d=+(z.d*.45).toFixed(1);z.iv=7;z.r=10;z.ao=1;z.brn=2;z.brm=.2;delete z.melt;})(UN.mdrg.s);
  STY.mdrg={f:"volley",q:3,j:"등과 어깨의 발사대를 모두 열어 미사일 열 발을 한꺼번에 쏴요. 저마다 다른 몹을 쫓아가요"};
  SKL.mdrg={n:"용심포",f:"lance",t:40,w:1.2,d:3,j:"가슴의 포를 열어 가장 붐비는 쪽으로 일직선을 끝까지 꿰뚫어요"};
}
var o={KN:KN,SKL:SKL,GD:GD,CL:CL,KC:KC,UN:UN,TRU:TRU,RX:RX,HINT:HINT,STY:STY,FEE:FEE,feeRx:feeRx,many:many};
if(typeof module!=="undefined"&&module.exports)module.exports=o;else root.SDU=o;
})(typeof window!=="undefined"?window:this);
