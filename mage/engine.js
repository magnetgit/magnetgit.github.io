/* 견습 냥법사의 할로윈 밤 · 규칙(로그라이크 생존). 그림·소리 없이 계산만 합니다. window.SV
   ── 판 하나(R) ──
   끝없는 들판 위에서 고양이 견습생(1~4명)이 움직이면, 마법은 저절로 나갑니다. 적은 둘레 바깥에서 계속 몰려오고,
   쓰러진 적이 떨군 사탕(경험치)을 모으면 다 같이 레벨이 오르고, 레벨마다 카드 3장(라떼는 4장) 중 하나를 고릅니다.
   정한 시간(5분·10분)을 버티면 이깁니다. 같이 하기에서는 쓰러진 동료 곁에 3초 서 있으면 다시 일으킵니다.
   ── 마법 ──
   속성 5개(불·얼음·바람·별·숲) × 기본 마법 3개 = 일반 15종. 마법 칸은 4개, 도구 칸은 4개.
   조합: 재료 마법이 필요한 레벨(일반 Lv3 · 고급 Lv2 · 희귀부터 Lv1, 슈크림은 1 낮음) 이상이면 레벨 업 카드에 '조합' 카드가 나오고, 고르면 재료가 합쳐져 한 칸으로 줄어듭니다.
     같은 속성 둘 → 희귀, 다른 속성 둘 → 영웅, 희귀 + 같은 속성 남은 하나 → 전설, 전설 둘 → 신화.
   같은 속성 마법을 2개 이상 가지면 그 속성 마법 피해 +15%(속성 보너스).
   같이 하기에서는 방장 기기만 이 계산을 돌리고, 각 견습생의 위치는 그 사람 기기가 정해 보냅니다. */
(function(){
"use strict";
var TAU=Math.PI*2;
var EL={fire:{n:"불",ic:"🔥",c:"#ff8a3d"},ice:{n:"얼음",ic:"❄️",c:"#8fdcff"},wind:{n:"바람",ic:"🌀",c:"#a9f0cf"},star:{n:"별",ic:"⭐",c:"#ffe27a"},leaf:{n:"숲",ic:"🌿",c:"#8fe07a"}};
var TIER=[{n:"일반",c:"#c9c3d8"},{n:"고급",c:"#7fe0a0"},{n:"희귀",c:"#6fb8ff"},{n:"영웅",c:"#c58bff"},{n:"전설",c:"#ffb347"},{n:"신화",c:"#ff7fb0"},{n:"고대",c:"#e0c080"},{n:"천상",c:"#9ff0ff"},{n:"태초",c:"#ffd0f0"},{n:"초월",c:"#fff4b0"}];
/* 레벨에 따라 커지는 값: a 에서 시작해 레벨마다 g 배(곱) */
function up(a,l,g){return a*Math.pow(g||1.22,l-1);}
function dn(a,l,g){return a*Math.pow(g||.93,l-1);}
function nstep(a,l,every){return a+Math.floor((l-1)/(every||2));}
/* ── 마법 표 ──
   t 종류: shot 쏘기 · homing 따라가기 · boomer 돌아오는 칼날 · tornado 회오리 · orbit 둘레 돌기 · nova 둘레로 퍼짐 · aura 둘레 장판
           trail 발자국 장판 · rain 떨어지기(자리 표시 뒤) · chain 줄줄이 튀기 · roots 적 발밑 장판
   상태: burn 불붙음(초당) · slow 느려짐(배율) · frz 얼어붙음(초) · mark 별 표식(받는 피해 +25%) · pois 독(초당, 쌓임) · kb 밀어내기 */
function basep(l){return {cd:1.0,dmg:6+2.2*(l-1),n:1,sp:12,pierce:1,life:.85};}
var SP={
 /* 일반 · 불 */
 fb:{n:"불꽃 화살",el:["fire"],tier:0,d:"가장 가까운 적에게 불꽃을 쏴요. 맞으면 불이 붙어요",t:"shot",v:"bolt",p:function(l){return {cd:dn(.85,l),dmg:up(11,l),n:nstep(1,l),sp:13,pierce:1,life:1.1,burn:3+l};}},
 fr:{n:"불씨 비",el:["fire"],tier:0,d:"적 머리 위로 불씨가 떨어져 둘레에 불을 붙여요",t:"rain",p:function(l){return {cd:dn(2.2,l),n:nstep(1,l),r:1.3+.1*l,dmg:up(15,l),burn:4+l,delay:.6};}},
 fc:{n:"불 망토",el:["fire"],tier:0,d:"내 둘레가 뜨거워져 가까이 온 적이 타요",t:"aura",p:function(l){return {r:1.5+.15*l,dps:up(7,l),burn:2};}},
 /* 일반 · 얼음 */
 is:{n:"얼음 가시",el:["ice"],tier:0,d:"적을 뚫고 지나가는 얼음 가시. 맞은 적은 느려져요",t:"shot",v:"bolt",p:function(l){return {cd:dn(1.05,l),dmg:up(10,l),n:nstep(1,l,3),sp:11,pierce:2+Math.floor(l/2),life:1.3,slow:.55,st:1.6};}},
 it:{n:"얼음 발자국",el:["ice"],tier:0,d:"지나간 자리에 얼음이 남아 적을 다치게 하고 느리게 해요",t:"trail",p:function(l){return {every:.5,life:2.4+.3*l,r:.9+.12*l,dps:up(11,l),slow:.6};}},
 ib:{n:"서리 숨결",el:["ice"],tier:0,d:"잠깐마다 둘레로 찬바람이 퍼져 적을 얼려요",t:"nova",p:function(l){return {cd:dn(3,l),r:2.5+.25*l,dmg:up(9,l),slow:.5,st:2,frz:l>=4?.6:0};}},
 /* 일반 · 바람 */
 wr:{n:"바람 고리",el:["wind"],tier:0,d:"잠깐마다 둘레로 바람이 퍼져 적을 밀어내요",t:"nova",p:function(l){return {cd:dn(2.6,l,.92),r:2.5+.3*l,dmg:up(13,l),kb:2.2};}},
 wp:{n:"종이새",el:["wind"],tier:0,d:"적을 따라 날아가는 종이새를 접어 날려요",t:"homing",v:"swarm",p:function(l){return {cd:dn(1.4,l),n:nstep(2,l),dmg:up(8,l),sp:7.2,life:3};}},
 wt:{n:"회오리",el:["wind"],tier:0,d:"적 사이를 휘젓고 다니는 작은 회오리를 만들어요",t:"tornado",v:"swarm",p:function(l){return {cd:dn(3,l),n:nstep(1,l,3),dmg:up(6,l),sp:2.6,life:3+.3*l,hit:.4,size:1.4};}},
 /* 일반 · 별 */
 so:{n:"별 구슬",el:["star"],tier:0,d:"내 둘레를 도는 별이 닿은 적을 쳐요",t:"orbit",p:function(l){return {n:nstep(2,l),r:1.7+.1*l,dmg:up(7,l),w:2.6+.2*l,hit:.45};}},
 sm:{n:"별똥별",el:["star"],tier:0,d:"커다란 별똥별이 떨어져 넓게 쳐요",t:"rain",p:function(l){return {cd:dn(3.2,l),n:1,r:2.1+.1*l,dmg:up(34,l),delay:.8,kb:1.5};}},
 sc:{n:"체인 라이트닝",el:["star"],tier:0,d:"번개가 적에서 적으로 줄줄이 튀며 표식을 남겨요(표식: 받는 피해 +25%)",t:"chain",p:function(l){return {cd:dn(1.6,l),dmg:up(11,l),jumps:2+l,range:4,mark:3};}},
 /* 일반 · 숲 */
 lv:{n:"가시 덩굴",el:["leaf"],tier:0,d:"적 발밑에서 가시 덩굴이 솟아 붙잡고 찔러요",t:"roots",p:function(l){return {cd:dn(2.6,l),n:nstep(1,l,3),r:1.1+.1*l,dps:up(10,l),life:2.5,frz:.7};}},
 lp:{n:"독버섯 포자",el:["leaf"],tier:0,d:"맞은 자리에 독 안개를 남기는 포자를 던져요",t:"shot",v:"swarm",p:function(l){return {cd:dn(1.5,l),dmg:up(6,l),n:nstep(1,l,3),sp:8,pierce:1,life:1.4,spore:{r:1+.1*l,dps:up(6,l),life:2.6,pois:2}};}},
 ll:{n:"나뭇잎 칼날",el:["leaf"],tier:0,d:"날아갔다 돌아오는 나뭇잎 칼날. 오가며 여러 번 베요",t:"boomer",v:"swarm",p:function(l){return {cd:dn(1.4,l),dmg:up(9,l),n:nstep(1,l),sp:10,life:1.6,hit:.35};}},
/* 기본 마법탄: 모든 고양이가 칸 없이 늘 쏘는 원거리 공격(내 속성 색). 레벨 5마다 세짐 */
 b_fire:{n:"기본 마법탄",el:["fire"],tier:0,base:1,d:"모든 고양이가 늘 쏘는 기본 공격",t:"shot",v:"bolt",p:basep},
 b_ice:{n:"기본 마법탄",el:["ice"],tier:0,base:1,d:"모든 고양이가 늘 쏘는 기본 공격",t:"shot",v:"bolt",p:basep},
 b_wind:{n:"기본 마법탄",el:["wind"],tier:0,base:1,d:"모든 고양이가 늘 쏘는 기본 공격",t:"shot",v:"bolt",p:basep},
 b_star:{n:"기본 마법탄",el:["star"],tier:0,base:1,d:"모든 고양이가 늘 쏘는 기본 공격",t:"shot",v:"bolt",p:basep},
 b_leaf:{n:"기본 마법탄",el:["leaf"],tier:0,base:1,d:"모든 고양이가 늘 쏘는 기본 공격",t:"shot",v:"bolt",p:basep},
 /* 역할 마법: 누구나 배울 수 있지만, 그 역할 고양이가 쓰면 추가 옵션(rd)이 붙어요 */
 rm1:{n:"발톱 휘두르기",el:["fire"],tier:1,role:"melee",d:"둘레를 크게 할퀴어 가까운 적에게 큰 피해",rd:"근거리 특화: 맞은 적에 불이 붙고 넉백 2배",nr:function(o){o.kb=1.2;delete o.burn;},t:"nova",p:function(l){return {cd:dn(1.3,l),r:2.1+.12*l,dmg:up(26,l),kb:2.4,burn:4};}},
 rm2:{n:"꼬리 회오리",el:["wind"],tier:1,role:"melee",d:"꼬리를 휘둘러 바로 곁을 빠르게 도는 바람 칼날",rd:"근거리 특화: 칼날 +1, 맞은 적 느려짐",nr:function(o){o.n=Math.max(1,o.n-1);delete o.slow;},t:"orbit",p:function(l){return {n:nstep(2,l)+1,r:1.25,dmg:up(14,l),w:5.5,hit:.3,slow:.6,st:.8};}},
 rr1:{n:"저격 별화살",el:["star"],tier:1,role:"range",d:"멀리 있는 적까지 꿰뚫는 굵은 별화살",rd:"원거리 특화: 화살 +1, 표식(받는 피해 +25%)",nr:function(o){o.n=Math.max(1,o.n-1);delete o.mark;},t:"shot",v:"bolt",p:function(l){return {cd:dn(1.6,l),dmg:up(38,l),n:nstep(1,l,3),sp:20,pierce:4+l,life:1.2,mark:2,size:1.6};}},
 rr2:{n:"포격 마법진",el:["star"],tier:1,role:"range",d:"멀리 적 무리에 마법 포탄을 떨어뜨려요",rd:"원거리 특화: 포탄 +2",nr:function(o){o.n=Math.max(1,o.n-2);},t:"rain",p:function(l){return {cd:dn(2.2,l),n:nstep(2,l)+2,r:1.8,dmg:up(30,l),delay:.6,kb:1};}},
 rh1:{n:"치유의 빛",el:["ice"],tier:1,role:"heal",d:"빛이 퍼져 둘레 친구와 나의 체력을 채워요",rd:"치유 특화: 적에게도 피해를 주고 느리게 해요",nr:function(o){o.dmg=0;delete o.slow;},t:"nova",p:function(l){return {cd:dn(2.4,l),r:3+.2*l,dmg:up(16,l),healAll:4+2*l,slow:.6,st:1.2};}},
 rh2:{n:"생명의 꽃밭",el:["leaf"],tier:1,role:"heal",d:"내 둘레에 꽃이 피어 친구를 계속 치유해요",rd:"치유 특화: 꽃이 적을 깎고 독을 묻혀요",nr:function(o){o.dps=0;delete o.pois;},t:"aura",p:function(l){return {r:2.6+.2*l,dps:up(10,l),pois:1,healAll:.8+.3*l};}},
 rt1:{n:"가시 털",el:["leaf"],tier:1,role:"tank",d:"곁에 붙은 적이 가시에 찔려요",rd:"방어 특화: 최대 체력이 클수록 아파요",nr:function(o){o.hpScale=0;},t:"aura",p:function(l){return {r:1.5+.1*l,dps:up(6,l),hpScale:.06+.015*l};}},
 rt2:{n:"땅울림",el:["star"],tier:1,role:"tank",d:"땅을 굴러 둘레 적을 멀리 밀쳐요",rd:"방어 특화: 적을 잠깐 묶고, 최대 체력이 클수록 세요",nr:function(o){o.hpScale=0;o.frz=0;},t:"nova",p:function(l){return {cd:dn(3.4,l),r:3+.25*l,dmg:up(12,l),kb:3.2,frz:.5,hpScale:.12+.03*l};}},
 /* 희귀 (같은 속성 둘) */
 fx1:{n:"불꽃 폭죽",el:["fire"],tier:1,d:"맞으면 펑 터져 둘레에 불을 붙이는 불꽃",t:"shot",v:"bolt",p:function(l){return {cd:dn(.8,l),dmg:up(18,l),n:nstep(2,l),sp:13,pierce:1,life:1.1,burn:6+l,boom:1.6};}},
 ix1:{n:"고드름 폭풍",el:["ice"],tier:1,d:"찬바람과 함께 고드름이 사방으로 날아가요",t:"nova",p:function(l){return {cd:dn(2.6,l),r:3+.25*l,dmg:up(14,l),slow:.45,st:2.2,frz:.5,shards:6+l,sdmg:up(10,l)};}},
 wx1:{n:"돌개바람",el:["wind"],tier:1,d:"적을 끌어당기는 큰 회오리 둘",t:"tornado",v:"swarm",p:function(l){return {cd:dn(2.6,l),n:2,dmg:up(10,l),sp:2.8,life:4+.3*l,hit:.35,pull:1.2,size:2};}},
 sx1:{n:"별자리",el:["star"],tier:1,d:"별 구슬이 별자리처럼 이어져 돌며 표식을 남겨요",t:"orbit",p:function(l){return {n:nstep(4,l),r:2.1+.1*l,dmg:up(12,l),w:2.8+.2*l,hit:.4,mark:2.5};}},
 lx1:{n:"독가시 덩굴",el:["leaf"],tier:1,d:"독이 밴 덩굴이 여러 곳에서 솟아요",t:"roots",p:function(l){return {cd:dn(2.3,l),n:nstep(2,l),r:1.3+.1*l,dps:up(14,l),life:3,frz:.8,pois:3};}},
 /* 영웅 (다른 속성 둘) */
 h_fw:{n:"불바람",el:["fire","wind"],tier:2,d:"불붙은 바람이 퍼지며 적을 밀어내고 태워요",t:"nova",p:function(l){return {cd:dn(2.2,l),r:3.2+.3*l,dmg:up(22,l),kb:2.6,burn:7+l};}},
 h_is:{n:"얼음별",el:["ice","star"],tier:2,d:"닿은 적을 얼려 버리는 차가운 별들이 돌아요",t:"orbit",p:function(l){return {n:nstep(3,l),r:2+.1*l,dmg:up(14,l),w:3,hit:.4,frz:.6,slow:.5,st:1.5};}},
 h_wf:{n:"불새 떼",el:["wind","fire"],tier:2,d:"적을 따라가 펑 터지는 불새들",t:"homing",v:"swarm",p:function(l){return {cd:dn(1.3,l),n:nstep(3,l),dmg:up(14,l),sp:8,life:3,boom:1.4,burn:6};}},
 h_wl:{n:"가시 폭풍",el:["wind","leaf"],tier:2,d:"가시를 품은 회오리가 독을 뿌리며 돌아다녀요",t:"tornado",v:"swarm",p:function(l){return {cd:dn(2.6,l),n:2,dmg:up(11,l),sp:3,life:4.5,hit:.35,pois:3,size:1.8};}},
 h_si:{n:"얼음 운석",el:["star","ice"],tier:2,d:"얼음 운석이 떨어져 넓게 얼려요",t:"rain",p:function(l){return {cd:dn(2.8,l),n:nstep(1,l),r:2.6+.1*l,dmg:up(44,l),delay:.8,frz:1.2,slow:.5,st:2};}},
 h_lw:{n:"독안개",el:["leaf","wind"],tier:2,d:"내 둘레에 독안개가 퍼져 적을 약하게 해요",t:"aura",p:function(l){return {r:2.6+.2*l,dps:up(10,l),pois:2,slow:.75};}},
 h_fi:{n:"김 서린 길",el:["fire","ice"],tier:2,d:"뜨겁고 차가운 김이 지나간 자리를 덮어요",t:"trail",p:function(l){return {every:.4,life:3.4,r:1.4+.12*l,dps:up(18,l),slow:.55,burn:4};}},
 h_sw:{n:"번개 새",el:["star","wind"],tier:2,d:"종이새가 별빛 번개를 품어 맞은 적 둘레로 튀어요",t:"homing",v:"swarm",p:function(l){return {cd:dn(1.3,l),n:nstep(2,l),dmg:up(12,l),sp:8,life:3,chain:3,mark:2};}},
 h_ls:{n:"꽃잎 별무리",el:["leaf","star"],tier:2,d:"꽃잎과 별이 넓게 돌며 적을 베어요",t:"orbit",p:function(l){return {n:nstep(6,l),r:2.6+.15*l,dmg:up(11,l),w:2.2,hit:.35,pois:1};}},
 h_if:{n:"증기 화살",el:["ice","fire"],tier:2,d:"얼음과 불이 섞인 화살이 꿰뚫으며 태우고 느리게 해요",t:"shot",v:"bolt",p:function(l){return {cd:dn(.75,l),dmg:up(16,l),n:nstep(2,l),sp:14,pierce:3,life:1.2,burn:5,slow:.6,st:1.5};}},
 /* 전설 (희귀 + 같은 속성 남은 하나) */
 L_fire:{n:"불사조",el:["fire"],tier:3,d:"모든 적을 꿰뚫으며 날아다니는 불사조",t:"homing",v:"bolt",p:function(l){return {cd:dn(1.8,l),n:nstep(1,l),dmg:up(40,l),sp:9,life:3.5,pierce:99,hit:.3,burn:12+2*l,size:2.4};}},
 L_ice:{n:"눈보라",el:["ice"],tier:3,d:"넓은 눈보라가 나를 감싸 적을 얼리고 깎아요",t:"aura",p:function(l){return {r:4+.3*l,dps:up(22,l),slow:.4,frzEvery:3,frz:.8};}},
 L_wind:{n:"큰 회오리",el:["wind"],tier:3,d:"거대한 회오리 셋이 적을 끌어모아요",t:"tornado",v:"swarm",p:function(l){return {cd:dn(3,l),n:3,dmg:up(20,l),sp:3,life:5,hit:.3,pull:2,size:3};}},
 L_star:{n:"유성우",el:["star"],tier:3,d:"별똥별이 비처럼 쏟아져요",t:"rain",p:function(l){return {cd:dn(2.6,l),n:5+l,r:2.2,dmg:up(48,l),delay:.7,mark:3,kb:1};}},
 L_leaf:{n:"세계수",el:["leaf"],tier:3,d:"내 둘레에 숲이 자라 나를 치유하고 적을 붙잡아요",t:"aura",p:function(l){return {r:3.2+.2*l,dps:up(16,l),pois:3,heal:1+.3*l,frzEvery:4,frz:1};}},
 /* 신화 (전설 둘) */
 M_dragon:{n:"서리불 용",el:["fire","ice"],tier:4,d:"불과 얼음을 함께 내뿜는 용이 날아다녀요",t:"homing",v:"bolt",p:function(l){return {cd:dn(1.4,l),n:2,dmg:up(80,l),sp:10,life:3.5,pierce:99,hit:.25,burn:18,frz:.6,slow:.5,st:2,size:3};}},
 M_storm:{n:"별 폭풍",el:["star","wind"],tier:4,d:"회오리에 실린 별똥별이 쉬지 않고 쏟아져요",t:"rain",p:function(l){return {cd:dn(1.6,l),n:8,r:2.6,dmg:up(70,l),delay:.6,kb:2,mark:3};}},
 M_grove:{n:"별빛 숲",el:["leaf","star"],tier:4,d:"별빛이 내린 숲이 넓게 퍼져 치유하고 적을 줄줄이 쳐요",t:"aura",p:function(l){return {r:5,dps:up(30,l),pois:4,heal:2.5,mark:2,frzEvery:3,frz:1};}},
 /* 신화~초월 (깊은 조합) */
 S5_sun:{n:"태양 불새",el:["fire","star"],tier:5,d:"태양처럼 타오르는 불새 떼가 적을 따라가 크게 터져요",t:"homing",v:"bolt",p:function(l){return {cd:dn(1.1,l),n:4,dmg:up(110,l),sp:10,life:3.5,boom:2.4,burn:25,size:2};}},
 S5_comet:{n:"혜성 폭풍",el:["star","wind","ice"],tier:5,d:"얼음 혜성이 바람을 타고 쉬지 않고 쏟아져요",t:"rain",p:function(l){return {cd:dn(1.2,l),n:10,r:3,dmg:up(105,l),delay:.5,kb:2,frz:.8,mark:3};}},
 S5_wild:{n:"야생의 숲",el:["leaf","wind","star"],tier:5,d:"넓은 숲이 나를 따라다니며 적을 묶고 친구를 치유해요",t:"aura",p:function(l){return {r:6,dps:up(48,l),pois:6,healAll:3,frzEvery:2.5,frz:1.2,mark:2};}},
 S6_star:{n:"별의 심장",el:["fire","star","ice","wind"],tier:6,d:"별의 심장이 고동칠 때마다 화면 가득 별빛이 퍼져요",t:"nova",p:function(l){return {cd:dn(1.4,l),r:8,dmg:up(160,l),kb:2.5,mark:4,burn:20,frz:.6};}},
 S6_winter:{n:"고대 겨울숲",el:["leaf","ice"],tier:6,d:"얼어붙은 고대 숲이 둘레를 덮어 적을 멈추게 해요",t:"aura",p:function(l){return {r:7,dps:up(70,l),slow:.3,frzEvery:2,frz:1.4,pois:8,healAll:3};}},
 S7_halo:{n:"천상의 고리",el:["star","fire","ice","wind"],tier:7,d:"빛나는 고리 여덟 개가 넓게 돌며 모두 쓸어요",t:"orbit",p:function(l){return {n:8,r:3.4,dmg:up(220,l),w:3.2,hit:.25,mark:3,burn:20};}},
 S7_mist:{n:"천상의 안개",el:["leaf","ice","fire"],tier:7,d:"지나간 자리마다 하늘빛 안개가 오래 남아요",t:"trail",p:function(l){return {every:.25,life:6,r:2.6,dps:up(200,l),slow:.35,burn:12,pois:8};}},
 S8_origin:{n:"태초의 빛",el:["star","leaf","ice","fire","wind"],tier:8,d:"세상이 처음 밝던 빛. 퍼질 때마다 적을 쓸고 모두를 치유해요",t:"nova",p:function(l){return {cd:dn(1.2,l),r:10,dmg:up(320,l),kb:3,healAll:20,mark:4,frz:.8};}},
 S9_dawn:{n:"할로윈의 새벽",el:["fire","ice","wind","star","leaf"],tier:9,d:"새벽빛이 비처럼 쏟아져 밤의 모든 저주를 걷어 내요",t:"rain",p:function(l){return {cd:.7,n:14,r:3.4,dmg:440,delay:.4,kb:2,mark:4,burn:30,frz:1};}},
 /* ── 새 상위 마법(2026-12-21): 여러 속성을 섞는 조합, 새 모양 ──
    beam 광선(맵 끝까지, 지형 벽에 막힘) · vortex 블랙홀(끌어당김, 끝에 터짐) · cone 부채꼴 숨결 · wave 해일(밀어냄) · sentry 마법 탑(제자리에서 쏨)
    mine 지뢰(밟으면 터짐) · spiral 나선 탄막 · bounce 벽에 튕기는 구슬 · clock 시간 멈춤 장판 · shot+split 터지며 갈라짐 */
 N_prism:{n:"프리즘 광선",el:["star","fire"],tier:3,d:"맵 끝까지 뻗는 빛줄기로 길 위 적을 모두 태워요. 벽에는 막혀요",t:"beam",p:function(l){return {cd:dn(2.6,l),dur:1.2,w:.45,dps:up(70,l),n:1,turn:2.2,burn:6};}},
 N_hole:{n:"작은 블랙홀",el:["star","wind"],tier:3,d:"적 무리 한가운데 블랙홀을 열어 끌어당기고, 닫힐 때 터져요",t:"vortex",p:function(l){return {cd:dn(4.2,l),life:3.2,pr:6,pull:4.5,r:2,dps:up(65,l),end:up(90,l),er:3.4};}},
 N_breath:{n:"용의 숨결",el:["fire","wind"],tier:3,d:"앞쪽 부채꼴로 불길을 내뿜어 태워요",t:"cone",p:function(l){return {cd:dn(3.2,l),dur:1.6,rng:5,ang:.55,dps:up(55,l),burn:8};}},
 N_tide:{n:"얼음 해일",el:["ice","wind"],tier:3,d:"얼음 물결이 줄지어 밀려가 적을 밀어내고 느리게 해요",t:"wave",p:function(l){return {cd:dn(3.6,l),n:5,sp:7,life:1.6,dmg:up(30,l),slow:.5,st:2,kbm:2.5,hit:.3,size:3};}},
 N_tower:{n:"얼음 수정탑",el:["ice","star"],tier:3,d:"내 자리에 수정탑을 세워 가까운 적을 쏘고 느리게 해요(최대 2개)",t:"sentry",p:function(l){return {cd:dn(6.5,l),life:8,int:.4,rng:9.5,dmg:up(36,l),slow:.6,st:1.2,max:2,sp:13};}},
 N_mine:{n:"호박 지뢰",el:["fire","leaf"],tier:3,d:"둘레에 호박 지뢰를 묻어요. 적이 밟으면 펑 터지며 불과 독을 남겨요",t:"mine",p:function(l){return {cd:dn(2.8,l),n:3,life:14,r:2.2,dmg:up(60,l),burn:6,pois:3};}},
 N_spiral:{n:"꽃잎 소용돌이",el:["leaf","wind"],tier:3,d:"꽃잎 탄이 나선을 그리며 사방으로 흩날려요",t:"spiral",p:function(l){return {cd:dn(3.2,l),n:18,dur:1.2,sp:9,dmg:up(20,l),pois:2,life:1.4,pierce:2};}},
 N_bounce:{n:"튕기는 별 구슬",el:["ice","star"],tier:3,d:"벽과 맵 끝에 튕기며 오래 굴러다니는 차가운 구슬",t:"bounce",p:function(l){return {cd:dn(2.4,l),n:2,sp:11,life:4,dmg:up(28,l),bn:6,hit:.35,size:1.6,frz:.3};}},
 N_fwork:{n:"불꽃놀이",el:["fire","star"],tier:3,d:"맞은 자리에서 여러 갈래 불꽃으로 터져 퍼져요",t:"shot",v:"bolt",p:function(l){return {cd:dn(1.6,l),n:2,sp:12,dmg:up(30,l),pierce:1,life:1.1,split:8,sdmg:up(14,l),burn:5};}},
 N_clock:{n:"멈춘 시계",el:["star","ice"],tier:3,d:"적 무리 위에 시계 장판을 펼쳐 안의 시간을 멈춰요",t:"clock",p:function(l){return {cd:dn(6,l),life:3.5,r:3.2,dps:up(20,l),frz:.5};}},
 N_rainbow:{n:"무지개 광선",el:["star","fire","ice"],tier:4,d:"세 갈래 무지개 빛줄기가 맵 끝까지 뻗어 태우고 얼려요",t:"beam",p:function(l){return {cd:dn(2.2,l),dur:1.4,w:.55,dps:up(105,l),n:3,spread:.35,turn:2,burn:8,slow:.6,st:1};}},
 N_horizon:{n:"사건의 지평선",el:["star","wind","ice"],tier:4,d:"커다란 블랙홀이 넓게 끌어당기다 닫히며 크게 터지고 얼려요",t:"vortex",p:function(l){return {cd:dn(3.8,l),life:4,pr:8.5,pull:6,r:2.6,dps:up(105,l),end:up(170,l),er:5,efrz:.8};}},
 N_frostfire:{n:"서리불 숨결",el:["fire","ice","wind"],tier:4,d:"불과 서리가 번갈아 섞인 넓은 숨결",t:"cone",p:function(l){return {cd:dn(2.6,l),dur:2,rng:6.5,ang:.7,dps:up(85,l),burn:10,slow:.5,st:1.5};}},
 N_lighthouse:{n:"별의 등대",el:["star","fire"],tier:4,d:"등대를 세워 먼 적까지 빛줄기를 쏘아 꿰뚫어요(최대 2개)",t:"sentry",p:function(l){return {cd:dn(6.5,l),life:9,int:1.2,rng:11,dmg:up(60,l),beam:1,w:.4,max:2,burn:6};}},
 N_tsunami:{n:"대해일",el:["ice","wind","leaf"],tier:4,d:"넓은 해일이 밀려가며 적을 쓸고 독을 묻혀요",t:"wave",p:function(l){return {cd:dn(3.2,l),n:9,sp:7.5,life:2,dmg:up(48,l),slow:.45,st:2,pois:3,kbm:3,hit:.3,size:3.4};}},
 N_cage:{n:"가시 감옥",el:["leaf","star","ice"],tier:4,d:"별빛 가시 울타리가 적을 가두고 천천히 조여요",t:"vortex",p:function(l){return {cd:dn(4.4,l),life:4,pr:4.5,pull:2.2,r:3.6,dps:up(80,l),pois:4,slow:.5,st:1};}},
 N_galaxy:{n:"은하 소용돌이",el:["star","wind","leaf"],tier:5,d:"별가루 탄이 은하처럼 두 겹 나선으로 쏟아져요",t:"spiral",p:function(l){return {cd:dn(2.4,l),n:36,arms:2,dur:1.5,sp:10,dmg:up(60,l),pierce:4,life:1.8,mark:2};}},
 N_singular:{n:"특이점",el:["star","wind","ice","fire"],tier:6,d:"화면을 휘게 하는 블랙홀. 멀리서도 끌어당기고 마지막에 모두 부숴요",t:"vortex",p:function(l){return {cd:dn(4.6,l),life:5,pr:12,pull:8,r:3.2,dps:up(200,l),end:up(380,l),er:7.5,mark:4};}},
 N_fortress:{n:"프리즘 성채",el:["star","fire","ice","wind","leaf"],tier:7,d:"빛의 탑 셋이 둘레를 지키며 무지개 빛줄기를 쏘아요",t:"sentry",p:function(l){return {cd:dn(8,l),life:10,int:.9,rng:13,dmg:up(160,l),beam:1,w:.5,max:3,n:3,burn:10,slow:.6,st:1};}},
 Hn_eclipse:{n:"일식",el:["star","fire","wind","ice","leaf"],tier:8,hid:1,d:"검은 해 둘레로 빛줄기 넷이 천천히 돌며 맵 끝까지 쓸어요",t:"beam",p:function(l){return {cd:dn(4.5,l),dur:3,w:.8,dps:up(300,l),n:4,sweep:1.6,mark:4,burn:20};}},
 Hn_jack:{n:"잭오랜턴 융단폭격",el:["fire","leaf","star"],tier:5,hid:1,d:"웃는 호박 지뢰가 적 쪽으로 줄지어 깔려 차례로 터져요",t:"mine",p:function(l){return {cd:dn(2.2,l),n:8,line:1,life:12,r:2.8,dmg:up(120,l),burn:14};}},
 Hn_moon:{n:"달토끼 공",el:["star","ice","leaf"],tier:4,hid:1,d:"달토끼가 찬 공이 벽에 열 번 튕기며 적을 얼려요",t:"bounce",p:function(l){return {cd:dn(2,l),n:4,sp:12,life:5,dmg:up(55,l),bn:10,hit:.3,size:2,frz:.4};}},
 /* 숨은 조합(높은 등급 · 도감에 안 보이다가 한 번 만들면 보임) */
 Hx_candy:{n:"별사탕 폭풍",el:["star","leaf"],tier:4,hid:1,d:"별 구슬이 별사탕으로 변해 넓게 돌며 적을 두드려요",t:"orbit",p:function(l){return {n:nstep(7,l),r:2.8,dmg:up(60,l),w:3.4,hit:.3,mark:3,pois:2};}},
 Hx_shroom:{n:"구운 버섯 비",el:["leaf","fire","wind"],tier:4,hid:1,d:"불새가 구운 독버섯이 비처럼 쏟아져요",t:"rain",p:function(l){return {cd:dn(1.2,l),n:nstep(5,l),r:2.2,dmg:up(62,l),delay:.6,burn:14,pois:6};}},
 Hx_snow:{n:"눈사람 회오리",el:["ice","wind"],tier:4,hid:1,d:"큰 회오리가 눈을 뭉쳐 굴러다니며 적을 얼려요",t:"tornado",v:"swarm",p:function(l){return {cd:dn(2,l),n:3,dmg:up(40,l),sp:2.8,life:5,hit:.3,frz:.8,slow:.4,st:2,pull:1.5,size:2.6};}},
 Hx_maple:{n:"단풍 종이비행기",el:["leaf","wind"],tier:4,hid:1,d:"단풍잎 비행기 떼가 줄지어 날며 적을 베어요",t:"homing",v:"swarm",p:function(l){return {cd:dn(.8,l),n:nstep(6,l),dmg:up(44,l),sp:9,life:3,pois:4,pierce:4};}},
 Hx_snipe:{n:"별자리 저격",el:["star"],tier:5,hid:1,role:"range",d:"별자리를 이어 그린 화살이 화면 끝까지 꿰뚫어요",rd:"원거리 특화: 화살 3개(아니면 1개)",nr:function(o){o.n=1;},t:"shot",v:"bolt",p:function(l){return {cd:dn(1,l),dmg:up(130,l),n:3,sp:24,pierce:99,hit:.5,life:1.4,mark:4,size:2.2};}},
 Hx_spring:{n:"봄의 기적",el:["leaf","ice"],tier:5,hid:1,role:"heal",d:"한겨울에 봄이 피어 모두를 크게 치유하고 적을 묶어요",rd:"치유 특화: 적에게도 큰 피해와 독",nr:function(o){o.dps=0;o.pois=0;},t:"aura",p:function(l){return {r:6,dps:up(70,l),healAll:6+2*l,frzEvery:2.5,frz:1.2,pois:6};}},
 Hx_quake:{n:"별 떨어지는 땅울림",el:["star","leaf"],tier:5,hid:1,role:"tank",d:"땅을 구르면 별이 떨어져 둘레를 부숴요. 체력이 클수록 세요",rd:"방어 특화: 체력이 클수록 세요",nr:function(o){o.hpScale=0;},t:"nova",p:function(l){return {cd:dn(1.8,l),r:5.5,dmg:up(90,l),kb:3.5,frz:1,mark:3,hpScale:.5};}},
 Hx_claw:{n:"불사조 발톱",el:["fire"],tier:5,hid:1,role:"melee",d:"불사조의 발톱으로 둘레를 할퀴어 모두 태워요",rd:"근거리 특화: 30초 동안 타는 불",nr:function(o){o.burn=0;},t:"nova",p:function(l){return {cd:dn(.8,l),r:3.6,dmg:up(140,l),kb:1.5,burn:30};}},
 Hx_witch:{n:"대마녀의 비술",el:["star","leaf","fire"],tier:7,hid:1,d:"밤의 대마녀에게 배운 비밀 주문. 별빛 덩굴이 사방에서 솟아요",t:"roots",p:function(l){return {cd:dn(.9,l),n:8,r:2.6,dps:up(180,l),life:3,frz:1,pois:10};}}
};
/* 조합 레시피: 재료 a, b → 결과 */
var RC=[
 {a:"fb",b:"fr",o:"fx1"},{a:"is",b:"ib",o:"ix1"},{a:"wr",b:"wt",o:"wx1"},{a:"so",b:"sc",o:"sx1"},{a:"lv",b:"lp",o:"lx1"},
 {a:"fb",b:"wr",o:"h_fw"},{a:"is",b:"so",o:"h_is"},{a:"wp",b:"fr",o:"h_wf"},{a:"wt",b:"lv",o:"h_wl"},{a:"sm",b:"ib",o:"h_si"},
 {a:"lp",b:"wr",o:"h_lw"},{a:"fc",b:"it",o:"h_fi"},{a:"sc",b:"wp",o:"h_sw"},{a:"ll",b:"so",o:"h_ls"},{a:"is",b:"fb",o:"h_if"},
 {a:"fx1",b:"fc",o:"L_fire"},{a:"ix1",b:"it",o:"L_ice"},{a:"wx1",b:"wp",o:"L_wind"},{a:"sx1",b:"sm",o:"L_star"},{a:"lx1",b:"ll",o:"L_leaf"},
 {a:"L_fire",b:"L_ice",o:"M_dragon"},{a:"L_star",b:"L_wind",o:"M_storm"},{a:"L_leaf",b:"L_star",o:"M_grove"},
 {a:"M_dragon",b:"h_wf",o:"S5_sun"},{a:"M_storm",b:"h_si",o:"S5_comet"},{a:"M_grove",b:"h_lw",o:"S5_wild"},
 {a:"S5_sun",b:"S5_comet",o:"S6_star"},{a:"S5_wild",b:"L_ice",o:"S6_winter"},
 {a:"S6_star",b:"sx1",o:"S7_halo"},{a:"S6_winter",b:"h_fi",o:"S7_mist"},
 {a:"S7_halo",b:"S7_mist",o:"S8_origin"},
 {a:"S8_origin",b:"L_fire",o:"S9_dawn",hid:1},
 {a:"L_star",b:"h_ls",o:"Hx_candy",hid:1},{a:"L_leaf",b:"h_wf",o:"Hx_shroom",hid:1},{a:"L_ice",b:"wx1",o:"Hx_snow",hid:1},{a:"L_wind",b:"lx1",o:"Hx_maple",hid:1},
 {a:"rr1",b:"L_star",o:"Hx_snipe",hid:1},{a:"rh1",b:"M_grove",o:"Hx_spring",hid:1},{a:"rt2",b:"M_storm",o:"Hx_quake",hid:1},{a:"rm1",b:"M_dragon",o:"Hx_claw",hid:1},
 {a:"S6_star",b:"L_leaf",o:"Hx_witch",hid:1},
 /* 새 상위 마법: 다른 속성끼리 섞기 */
 {a:"fx1",b:"sx1",o:"N_prism"},{a:"wx1",b:"sx1",o:"N_hole"},{a:"h_fw",b:"fx1",o:"N_breath"},{a:"ix1",b:"wx1",o:"N_tide"},{a:"h_is",b:"ix1",o:"N_tower"},
 {a:"lx1",b:"fx1",o:"N_mine"},{a:"h_wl",b:"lx1",o:"N_spiral"},{a:"h_is",b:"sx1",o:"N_bounce"},{a:"fx1",b:"sm",o:"N_fwork"},{a:"h_si",b:"ix1",o:"N_clock"},
 {a:"N_prism",b:"L_ice",o:"N_rainbow"},{a:"N_hole",b:"L_wind",o:"N_horizon"},{a:"N_breath",b:"h_fi",o:"N_frostfire"},{a:"N_tower",b:"L_fire",o:"N_lighthouse"},
 {a:"N_tide",b:"L_leaf",o:"N_tsunami"},{a:"N_clock",b:"lx1",o:"N_cage"},{a:"N_spiral",b:"L_star",o:"N_galaxy"},
 {a:"N_horizon",b:"N_rainbow",o:"N_singular"},{a:"N_lighthouse",b:"N_tsunami",o:"N_fortress"},
 {a:"N_singular",b:"S7_halo",o:"Hn_eclipse",hid:1},{a:"N_mine",b:"L_star",o:"Hn_jack",hid:1},{a:"N_bounce",b:"h_ls",o:"Hn_moon",hid:1},
 /* 태초로 가는 지름길(2027-01-01): 천상 둘을 다 만들지 않아도 됨. 도감 번호가 밀리지 않게 맨 끝에 더함 */
 {a:"S7_mist",b:"L_star",o:"S8_origin"},{a:"S7_halo",b:"L_leaf",o:"S8_origin"}
];
var MAXLV=[5,5,5,5,4,3,3,3,2,1];
var PASS={
  might:{n:"반짝 지팡이",d:"모든 마법 피해 +12%",max:5},
  haste:{n:"모래시계",d:"마법 대기 시간 −8%",max:5},
  swift:{n:"빗자루 신발",d:"이동 속도 +8%",max:5},
  vigor:{n:"따뜻한 수프",d:"최대 체력 +20, 그만큼 회복",max:5},
  magnet:{n:"사탕 자석",d:"사탕 줍는 거리 +30%",max:5},
  regen:{n:"허브차",d:"초당 체력 +0.4",max:5},
  armor:{n:"두꺼운 망토",d:"받는 피해 −8%",max:5}
};
var MAXW=4,MAXPS=4;
/* 고양이 견습생 8: 처음 마법·특성·해금(견습 등급) */
var CATS=[
 {n:"호떡",af:0,slots:4,br:"코숏 치즈태비",el:"fire",w:"fc",role:"melee",un:0,tr:"열혈",td:"최대 체력 +20, 불 마법 피해 +15%",hp:20,elb:{fire:.15},look:{fur:"#f2a65a",str:"#d9772f",belly:"#fff3e0",eye:"#e8a02a",blaze:true}},
 {n:"단추",af:1,slots:4,br:"턱시도",el:"wind",w:"wr",role:"melee",un:0,tr:"번개 발",td:"이동 속도 +12%, 바람 마법 대기 시간 −10%",spd:.12,elc:{wind:.9},look:{fur:"#25222b",belly:"#ffffff",paws:"#ffffff",eye:"#7fd36b"}},
 {n:"서리",af:2,slots:5,br:"러시안블루",el:"ice",w:"is",role:"heal",un:2,tr:"소심한 천재",td:"받는 피해 −10%, 둔화·얼림 시간 +50%",arm:.9,stx:1.5,look:{fur:"#8a9bb3",eye:"#7fd36b"}},
 {n:"라떼",af:3,slots:4,br:"샴",el:"star",w:"sc",role:"range",un:3,tr:"별 보는 눈",td:"레벨 업 카드를 4장 보고 골라요",cards:4,look:{fur:"#f3e6cf",point:"#6b4a35",eye:"#5aa8ff",mono:true}},
 {n:"찹쌀",af:4,slots:5,br:"스코티시폴드",el:"leaf",w:"lp",role:"tank",un:4,tr:"잠꾸러기 고수",td:"초당 체력 +0.6, 사탕 줍는 거리 +30%",regen:.6,pick:.3,look:{fur:"#e9e4dc",str:"#b9b0a6",eye:"#f0a030",fold:true}},
 {n:"밤송이",af:5,slots:3,br:"메인쿤",el:"leaf",w:"lv",role:"tank",un:6,tr:"다정한 거인",td:"최대 체력 +50, 이동 −8%, 받는 피해 −10%",hp:50,spd:-.08,arm:.9,look:{fur:"#8a5a34",str:"#5a3a22",belly:"#e8d2b0",eye:"#d9b23a",big:true,tuft:true}},
 {n:"슈크림",af:6,slots:5,br:"페르시안",el:"wind",w:"wp",role:"heal",un:8,tr:"우아한 전략가",td:"조합 재료 레벨이 1 낮아도 조합할 수 있어요",combo:2,look:{fur:"#fbf8f4",eye:"#d9813a",long:true,flat:true}},
 {n:"그믐",af:7,slots:4,br:"검은 고양이",el:"fire",w:"fr",role:"range",un:10,tr:"아홉 목숨",td:"한 판에 한 번, 쓰러질 때 체력 50%로 버텨요. 모든 마법 피해 +10%",nine:1,dmg:.1,look:{fur:"#16131c",eye:"#ffd23a"}}
];
/* 잘 맞는 마법: 고양이 속성과 같은 속성 마법은 피해 +15% 에 고양이마다 추가 옵션이 붙어요 */
var AFF=[
 {n:"불씨 번짐",d:"불이 4초 더 오래 타고, 범위가 15% 넓어져요",f:function(o){o.burn=(o.burn||0)+4;if(o.r)o.r*=1.15;}},
 {n:"질풍",d:"대기 시간 −15%, 밀어내기 +50%, 따라가는 마법 빠르기 +20%",f:function(o){if(o.cd)o.cd*=.85;if(o.kb)o.kb*=1.5;if(o.sp)o.sp*=1.2;}},
 {n:"꽁꽁",d:"맞은 적이 0.4초 얼어붙어요",f:function(o){o.frz=Math.max(o.frz||0,.4);}},
 {n:"꿰뚫는 별빛",d:"꿰뚫기 +1, 별빛 튐 +1, 도는 별 +1",f:function(o,t){if(t==="shot")o.pierce=(o.pierce||1)+1;if(o.jumps)o.jumps++;if(t==="orbit")o.n++;}},
 {n:"독 가득",d:"맞은 적에 독 3초, 장판이 30% 더 오래 남아요",f:function(o){o.pois=(o.pois||0)+3;if(o.life&&o.dps)o.life*=1.3;}},
 {n:"가시 갑옷",d:"최대 체력의 4% 만큼 피해가 더해져요",f:function(o){o.hpScale=(o.hpScale||0)+.04;}},
 {n:"치유 바람",d:"바람 마법을 쓸 때마다 둘레 친구 체력 +3",f:function(o){o.windHeal=3;}},
 {n:"그림자 불꽃",d:"불꽃이 1개 더 나가요",f:function(o,t){if(o.n&&t!=="orbit")o.n++;else if(t==="aura")o.dps*=1.25;}}
];
/* 역할 4: 같이 하기 4명을 생각해 둘씩 */
var ROLE={
  melee:{n:"근거리 마법 특화",ic:"⚔️",d:"가까이 쓰는 마법(망토·고리·구슬·발자국·칼날·퍼짐) 피해 +30%, 범위 +15%, 최대 체력 +10",t:{aura:1,nova:1,orbit:1,trail:1,boomer:1},rb:.15,mb:.3},
  range:{n:"원거리 마법 특화",ic:"🏹",d:"멀리 쓰는 마법(쏘기·따라가기·떨어지기·줄기) 피해 +20%, 사거리 +15%, 기본 마법탄이 1발 더",t:{shot:1,homing:1,rain:1,chain:1},mb:.2},
  heal:{n:"치유·지원",ic:"💚",d:"둘레 4.5 안 친구 체력을 초당 1.2 채워요(나는 0.6). 치유 마법 효과 +40%. 쓰러진 친구를 두 배 빨리 일으켜요",t:{}},
  tank:{n:"방어·몹몰이",ic:"🛡️",d:"받는 피해 −15%, 최대 체력 +30. 둘레 몹이 나를 먼저 노려요",t:{}}
};
/* 견습 등급(이 기기에 쌓이는 별가루): 판마다 점수/5 */
function rankNeed(L){return 50*L*(L-1);}               /* L 등급이 되는 데 필요한 누적 별가루 */
function rankOf(xp){var L=1;while(L<30&&xp>=rankNeed(L+1))L++;return L;}

/* ── 적 ──
   r 반지름, hp, sp 속도, dm 닿으면 초당 피해, xp, b 행동 */
var FOE={
  a:{n:"호박 꼬마",ai:"flank",r:.45,hp:8,sp:2.0,dm:10,xp:1,b:"chase"},
  b:{n:"박쥐",ai:"weak",r:.35,hp:6,sp:3.3,dm:7,xp:1,b:"zig"},
  c:{n:"허수아비",r:.75,hp:46,sp:1.35,dm:16,xp:4,b:"sweep"},
  d:{n:"해골 병정",ai:"flank",ret:1,r:.45,hp:14,sp:2.2,dm:11,xp:2,b:"lunge"},
  x:{n:"해골 궁수",ret:1,r:.45,hp:12,sp:2.0,dm:8,xp:2,b:"archer"},
  h:{n:"꼬마 마녀",ret:1,ai:"weak",r:.45,hp:16,sp:2.1,dm:8,xp:2,b:"hexer"},
  p:{n:"호박 폭탄병",ret:1,r:.5,hp:18,sp:1.7,dm:9,xp:2,b:"bomber"},
  g:{n:"꼬마 유령",r:.42,hp:10,sp:2.4,dm:9,xp:1,b:"blink"},
  j:{n:"젤리 슬라임",ai:"flank",r:.55,hp:18,sp:1.8,dm:10,xp:1,b:"chase",split:"j2"},
  j2:{n:"꼬마 젤리",ai:"flank",r:.32,hp:6,sp:2.4,dm:6,xp:1,b:"chase"},
  s:{n:"거미",ret:1,r:.5,hp:16,sp:2.0,dm:8,xp:2,b:"ranged"},
  w:{n:"빗자루",r:.45,hp:12,sp:2.2,dm:12,xp:2,b:"dash"},
  m:{n:"붕대 미라",r:.55,hp:28,sp:1.5,dm:14,xp:3,b:"chase",revive:1,grab:1},
  f:{n:"날아다니는 책",ai:"weak",r:.38,hp:7,sp:3.0,dm:6,xp:1,b:"zig"},
  k:{n:"마녀 솥",r:.8,hp:140,sp:.5,dm:10,xp:12,b:"spawner"},
  e:{n:"유령 대장",r:1.1,hp:420,sp:1.8,dm:22,xp:30,b:"ghost"},
  z1:{n:"호박 대왕",r:1.7,hp:3600,sp:1.9,dm:30,xp:0,b:"boss",boss:1},
  z2:{n:"심술 마녀",r:1.5,hp:3400,sp:2.1,dm:28,xp:0,b:"boss",boss:1},
  z3:{n:"묘지기 유령",r:1.6,hp:3800,sp:1.8,dm:30,xp:0,b:"boss",boss:1},
  z4:{n:"밤의 대마녀",r:1.7,hp:4600,sp:2.2,dm:34,xp:0,b:"boss",boss:1}
};
FOE.z=FOE.z2;   /* 화면(view.js) 호환: 옛 이름 z = 우두머리 그림 */
/* 맵: 몹 섞임(시간이 지나며 뒤쪽이 열림)과 우두머리. un 해금 = 앞 맵을 이기거나 견습 등급 */
var MAPS=[
 {n:"호박밭",d:"달빛 아래 호박등이 켜진 들판",mix:["a","b","j","p","c","k"],boss:"z1",un:{win:-1,rank:1}},
 {n:"마녀의 숲",d:"보라 안개 속 버섯과 물약 웅덩이",mix:["a","b","s","h","w","j","k"],boss:"z2",un:{win:0,rank:3}},
 {n:"달빛 묘지",d:"묘비 사이로 푸른 안개가 흐르는 곳",mix:["d","g","x","b","m","c"],boss:"z3",un:{win:1,rank:5}},
 {n:"마법학교 뒤뜰",d:"촛불이 떠다니는 무너진 학교 마당",mix:["f","a","d","x","h","s","w","g","m","p","k"],boss:"z4",un:{win:2,rank:8}}
];
var DIFF={1:{hp:.75,n:.8,dm:.7},2:{hp:1,n:1,dm:1},3:{hp:1.35,n:1.25,dm:1.3}};
var HERO_R=.45,HP0=100,SPD0=4.4,PICK0=2.3,MAXE=230,MAXX=320;

function rnd(R){R.sd=(R.sd*1664525+1013904223)>>>0;return R.sd/4294967296;}
function need(lv){return Math.floor(4+lv*2.4+Math.pow(lv,1.38));}

/* 새 판. P: [{id,name,bot,hero}], o: {min 시간(분), lv 난이도, map, seed} */
function rhp(c){return c.role==='melee'?10:c.role==='tank'?30:0;}
function newRun(P,o){
  o=o||{};
  var R={t:0,end:(o.min||10)*60,lv:DIFF[o.lv]?o.lv:2,map:MAPS[o.map]?+o.map:0,ff:!!o.ff,PL:places(MAPS[o.map]?+o.map:0,o.seed|0),got:{},sd:(o.seed>>>0)||12345,
    H:[],E:[],B:[],BM:[],EB:[],Z:[],X:[],W:[],eid:1,bid:1,spawnAcc:0,xp:0,tlv:1,need:need(1),kills:0,over:false,win:false,elites:{},boss:false,ev:[]};
  P.forEach(function(p,i){
    var a=i/Math.max(1,P.length)*TAU,c=CATS[p.hero]||CATS[0];
    var h={id:p.id,name:p.name,bot:p.bot||0,cat:CATS[p.hero]?+p.hero:0,x:Math.cos(a)*1.2,y:Math.sin(a)*1.2,mx:0,my:0,fx:1,fy:0,
      hp:HP0+(c.hp||0)+rhp(c),mhp:HP0+(c.hp||0)+rhp(c),down:false,rev:0,W:{},Ps:{},cd:{},pend:0,offer:null,kills:0,dmg:0,inv:0,trailAcc:{},hurtT:0,gone:false,nine:c.nine||0,slowT:0,fz:{},made:[]};
    h.W[c.w]=1;
    R.H.push(h);
  });
  return R;
}

/* 견습생 능력치 */
function cat(h){return CATS[h.cat]||CATS[0];}
function stat(h,k){
  var p=h.Ps,c=cat(h);
  switch(k){
    case "dmg":return (1+.12*(p.might||0))*(1+(c.dmg||0))*(h.rel&&h.rel.bell?1.08:1);
    case "cd":return Math.pow(.92,p.haste||0);
    case "spd":return SPD0*(1+.08*(p.swift||0)+(c.spd||0)+(h.rel&&h.rel.broom?.08:0))*(h.slowT>0?.6:1);
    case "pick":return PICK0*(1+.3*(p.magnet||0)+(c.pick||0)+(h.rel&&h.rel.glass?.3:0));
    case "regen":return .4*(p.regen||0)+(c.regen||0);
    case "arm":return Math.pow(.92,p.armor||0)*(c.arm||1)*(c.role==="tank"?.85:1);
  }
  return 1;
}
/* 속성 보너스: 같은 속성 마법 2개 이상이면 +15% */
function elCount(h){var o={};Object.keys(h.W).forEach(function(k){SP[k].el.forEach(function(e){o[e]=(o[e]||0)+1;});});return o;}
function spellMul(h,k){
  var c=cat(h),ec=elCount(h),m=stat(h,"dmg");
  SP[k].el.forEach(function(e){if(ec[e]>=2)m*=1.15;if(c.elb&&c.elb[e])m*=1+c.elb[e];});
  if(isAff(c,k))m*=1.15;
  if(c.role&&ROLE[c.role].t[SP[k].t])m*=1+(ROLE[c.role].mb||.2);
  return m;
}
function isAff(c,k){return SP[k].el.indexOf(c.el)>=0;}
function roleFit(c,k){return !!(c.role&&(SP[k].role?SP[k].role===c.role:ROLE[c.role].t[SP[k].t]));}
function spellCd(h,k){var c=cat(h),m=stat(h,"cd");SP[k].el.forEach(function(e){if(c.elc&&c.elc[e])m*=c.elc[e];});return m;}


/* ── 맵 물체(부딪힘) ──
   들판을 12칸 크기 구역으로 나누고, 구역마다 (맵, 구역 x, 구역 y) 로 정해지는 수(해시)로 물체 0~3개를 놓습니다.
   같은 맵이면 어느 기기에서나 같은 자리에 같은 물체가 생겨서 같이 하기에서도 따로 주고받을 필요가 없습니다.
   물체 하나: {k:종류, x, y, r:부딪히는 반지름, a:돌린 각도(그림용), s:크기(그림용)}. 출발점 둘레(반지름 5)는 비워 둡니다. */
var PCH=12,PROPK=[
  [["pumpkin",.65],["hay",.85],["lantern",.35],["scarecrowpost",.4]],   /* 호박밭: 큰 호박·건초 더미·호박등 기둥·허수아비 말뚝 */
  [["tree",.7],["mushroom",.55],["cauldron",.6],["stump",.5]],          /* 마녀의 숲: 나무·큰 버섯·물약 솥·그루터기 */
  [["tomb",.55],["deadtree",.6],["statue",.7],["crypt",1.1]],           /* 달빛 묘지: 묘비·마른 나무·천사 석상·작은 납골당 */
  [["pillar",.6],["well",.95],["tree",.7],["bookpile",.55]]             /* 학교 뒤뜰: 부서진 기둥·우물·나무·책 더미 */
],pcache={};
function hash3(a,b,c){var h=(a*73856093)^(b*19349663)^(c*83492791);h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return h>>>0;}
function chunk(map,cx,cy){
  var key=map+":"+cx+":"+cy,c=pcache[key];if(c)return c;
  var sd=hash3(map+1,cx,cy)||1,r=function(){sd=(sd*1664525+1013904223)>>>0;return sd/4294967296;},K=PROPK[map]||PROPK[0];
  c=[];var n=Math.floor(r()*3.2);
  for(var i=0;i<n;i++){var t=K[Math.floor(r()*K.length)],x=(cx+.12+r()*.76)*PCH,y=(cy+.12+r()*.76)*PCH,sc=.85+r()*.35;
    if(x*x+y*y<25||Math.abs(x)>MAPHALF-1.5||Math.abs(y)>MAPHALF-1.5)continue;
    if(placeSpots(map).some(function(p){return Math.hypot(p.x-x,p.y-y)<p.r+2.4;})||Math.hypot(x,y+9)<5)continue;
    if(c.some(function(o){return Math.hypot(o.x-x,o.y-y)<o.r+t[1]*sc+1.6;}))continue;
    if(terrBusy(map,x,y,t[1]*sc+.4))continue;                    /* 지형지물(담·시내·분수·계단…) 위에는 두지 않음 */
    c.push({k:t[0],x:Math.round(x*10)/10,y:Math.round(y*10)/10,r:Math.round(t[1]*sc*100)/100,a:Math.round(r()*628)/100,s:Math.round(sc*100)/100});}
  var ks=Object.keys(pcache);if(ks.length>600)pcache={};
  return pcache[key]=c;
}
/* (x,y) 둘레 w 안의 물체들(그림용) */
function props(map,x,y,w){
  var o=[],c0=Math.floor((x-w)/PCH),c1=Math.floor((x+w)/PCH),d0=Math.floor((y-w)/PCH),d1=Math.floor((y+w)/PCH);
  for(var i=c0;i<=c1;i++)for(var j=d0;j<=d1;j++)Array.prototype.push.apply(o,chunk(map,i,j));
  var L=landmark(map);if(Math.abs(L.x-x)<w+3&&Math.abs(L.y-y)<w+3)o.push(L);
  return o;
}
/* 반지름 r 짜리가 물체와 겹치면 밖으로 밀어냄. 고친 자리를 o 에 씀 */
function solid(map,o,r){
  var cx=Math.floor(o.x/PCH),cy=Math.floor(o.y/PCH),hit=false;
  for(var i=cx-1;i<=cx+1;i++)for(var j=cy-1;j<=cy+1;j++){var a=chunk(map,i,j);
    for(var q=0;q<a.length;q++){var p=a[q],dx=o.x-p.x,dy=o.y-p.y,rr=p.r+r;
      if(dx*dx+dy*dy<rr*rr){var d=Math.sqrt(dx*dx+dy*dy)||.01;o.x=p.x+dx/d*rr;o.y=p.y+dy/d*rr;hit=true;}}}
  var L=landmark(map),lx=o.x-L.x,ly=o.y-L.y,lr=L.r+r;if(lx*lx+ly*ly<lr*lr){var ld=Math.sqrt(lx*lx+ly*ly)||.01;o.x=L.x+lx/ld*lr;o.y=L.y+ly/ld*lr;hit=true;}
  if(terrPush(map,o,r))hit=true;
  clampMap(o);
  return hit;
}

/* ── 들어갈 수 있는 곳(오두막·납골당 등) ──
   판마다(씨앗 seed) 맵마다 정해지는 자리 7곳. 둥근 벽(반지름 r)에 문 하나(각도 door, 폭 ±0.55)가 있고, 견습생도 몹도 문으로 드나듭니다.
   안 가운데에 숨은 것 하나: chest 보물 상자(그 자리에서 카드 한 번 더) · page 이야기 쪽지(모으면 도감에 남음) · relic 유물(이번 판 동안 작은 힘) · pile 사탕 더미
   같이 하기: 방장과 손님이 같은 씨앗(판 번호)으로 같은 자리를 만들고, 누가 무엇을 주웠는지는 방장이 알려 줍니다. */
var PLACEK=[["hut","barn"],["hollow","witchhut"],["crypthouse","chapel"],["classroom","greenhouse"]];
var RELIC={bell:{n:"은방울",d:"마법 피해 +8%"},broom:{n:"낡은 빗자루",d:"이동 속도 +8%"},cookie:{n:"마녀 쿠키",d:"최대 체력 +25"},glass:{n:"별 돋보기",d:"사탕 줍는 거리 +30%"}};
var MAPHALF=90,LANDK=["lanterntower","bigcauldron","belltower","clocktower"];
/* 자리(건물 7곳)는 맵마다 늘 같고(지도), 안에 든 것은 판마다(seed) 섞입니다 */
var placeCache={};
function placeSpots(map){
  if(placeCache[map])return placeCache[map];
  var sd=hash3(map+7,4242,99)||3,r=function(){sd=(sd*1664525+1013904223)>>>0;return sd/4294967296;},K=PLACEK[map]||PLACEK[0],o=[];
  for(var i=0;i<10;i++){var a=i/10*TAU*3.1+r()*.6,d=16+i*6.2+r()*6;
    o.push({id:i,k:K[i%K.length],x:Math.round(Math.cos(a)*d*10)/10,y:Math.round(Math.sin(a)*d*10)/10,r:2.6,door:Math.round((a+Math.PI+(r()-.5)*1.2)*100)/100});}
  return placeCache[map]=o;
}
function places(map,seed){
  var sd=hash3(map+11,seed|0,7)||5,r=function(){sd=(sd*1664525+1013904223)>>>0;return sd/4294967296;};
  var loot=["page","page","chest","chest","chest","relic","relic","pile","pile","pile"],rk=Object.keys(RELIC);
  for(var i=loot.length-1;i>0;i--){var j=Math.floor(r()*(i+1)),t=loot[i];loot[i]=loot[j];loot[j]=t;}
  var pi=0;
  return placeSpots(map).map(function(p,i){var it=loot[i];return {id:p.id,k:p.k,x:p.x,y:p.y,r:p.r,door:p.door,it:it,rel:it==="relic"?rk[Math.floor(r()*rk.length)]:null,pg:it==="page"?map*2+(pi++):null};});
}
/* 맵 한가운데 큰 표지물(부딪힘 있음) */
function landmark(map){return {k:LANDK[map]||LANDK[0],x:0,y:-9,r:2.2,a:0,s:1};}
function clampMap(o){var m=MAPHALF-.6;if(o.x>m)o.x=m;else if(o.x<-m)o.x=-m;if(o.y>m)o.y=m;else if(o.y<-m)o.y=-m;}
function wallPush(P,o,rad){
  if(!P)return false;var hit=false;
  for(var i=0;i<P.length;i++){var p=P[i],dx=o.x-p.x,dy=o.y-p.y,d=Math.sqrt(dx*dx+dy*dy)||.01;
    if(d>p.r+rad+.3||d<p.r-rad-.3)continue;
    var a=Math.atan2(dy,dx),da=Math.atan2(Math.sin(a-p.door),Math.cos(a-p.door));if(Math.abs(da)<.55)continue;   /* 문 */
    var w=.25+rad;if(d<p.r){if(d>p.r-w){o.x=p.x+dx/d*(p.r-w);o.y=p.y+dy/d*(p.r-w);hit=true;}}else if(d<p.r+w){o.x=p.x+dx/d*(p.r+w);o.y=p.y+dy/d*(p.r+w);hit=true;}}
  return hit;
}
/* ── 지형지물(맵마다 늘 같은 자리, 지도에도 나옴) ──
   조각 하나: {k:종류, x, y, a:돌린 각도(라디안, 조각의 길이 방향 = 자기 x 축), s:크기 배율}. 그림은 assets/mage/3d/t_<k>.glb(바닥 0 높이, 가운데 맞춤, s=1 일 때 아래 TRK 크기).
   하는 일(fx): wall 못 지나감 · water 걷는 것은 못 지나감(나는 몹은 넘어감, 다리 위는 지나감) · bridge 물 위 길 · slow 느려짐(m 몹, h 견습생 배율) · fast 견습생 빨라짐 · deco 꾸밈만
   모양(sh): c 원(반지름 r) · b 네모(길이 l × 폭 w) */
var TRK={
  pond:{sh:"c",r:4.5,fx:"water"},bridge:{sh:"b",l:12,w:2.2,fx:"bridge"},rocks:{sh:"c",r:1.4,fx:"wall"},hill:{sh:"c",r:5,fx:"slow",m:.75,h:1},
  path:{sh:"b",l:6,w:2.4,fx:"fast",h:1.15},cornrow:{sh:"b",l:6,w:1,fx:"wall"},pumpkinpatch:{sh:"c",r:3.5,fx:"slow",m:.7,h:.9},
  stream:{sh:"b",l:6,w:3,fx:"water"},logbridge:{sh:"b",l:7,w:1.6,fx:"bridge"},bush:{sh:"c",r:1.6,fx:"slow",m:.65,h:.85},shroomring:{sh:"c",r:2.8,fx:"slow",m:.6,h:1},bigroot:{sh:"b",l:7,w:1.2,fx:"wall"},
  gravemound:{sh:"c",r:1.5,fx:"wall"},irongate:{sh:"b",l:4,w:.6,fx:"deco"},stonewall:{sh:"b",l:4,w:.7,fx:"wall"},deadbush:{sh:"c",r:1.3,fx:"slow",m:.65,h:.85},
  river:{sh:"b",l:12,w:9,fx:"water"},riverbend:{sh:"c",r:4.5,fx:"water"},
  fountain:{sh:"c",r:3.5,fx:"water"},stairs:{sh:"b",l:4,w:3,fx:"deco"},hedge:{sh:"b",l:4,w:1,fx:"wall"},brokenwall:{sh:"b",l:3,w:.7,fx:"wall"}
};
var TRN={pond:"연못",bridge:"다리",rocks:"바위",hill:"언덕",path:"흙길",cornrow:"옥수수 줄",pumpkinpatch:"호박 덩굴",stream:"시냇물",logbridge:"통나무 다리",bush:"덤불",shroomring:"버섯 고리",bigroot:"큰 뿌리",
  gravemound:"무덤 흙더미",irongate:"철문",stonewall:"돌담",deadbush:"마른 덤불",fountain:"분수",stairs:"돌계단",hedge:"산울타리",brokenwall:"무너진 벽",river:"강",riverbend:"강"};
var terrCache={};
function trDim(p){var T=TRK[p.k],s=p.s||1;return T.sh==="c"?{r:T.r*s,e:T.r*s}:{l:T.l*s/2,w:T.w*s/2,e:Math.hypot(T.l,T.w)*s/2};}
function terrain0(map){
  if(terrCache[map])return terrCache[map];
  var sd=hash3(map+31,777,13)||9,r=function(){sd=(sd*1664525+1013904223)>>>0;return sd/4294967296;},L=[],H=MAPHALF-6,SP_=placeSpots(map),LM=landmark(map);
  function free(x,y,e,pad){if(Math.abs(x)>H||Math.abs(y)>H||Math.hypot(x,y)<12+e||Math.hypot(x-LM.x,y-LM.y)<LM.r+e+3)return false;
    for(var i=0;i<SP_.length;i++)if(Math.hypot(SP_[i].x-x,SP_[i].y-y)<SP_[i].r+e+3.5)return false;
    for(i=0;i<L.length;i++){var q=L[i];if(Math.hypot(q.x-x,q.y-y)<trDim(q).e+e+(pad==null?1.5:pad))return false;}return true;}
  function add(k,x,y,a,s){var p={k:k,x:Math.round(x*100)/100,y:Math.round(y*100)/100,a:Math.round((a||0)*1000)/1000,s:Math.round((s||1)*100)/100};L.push(p);return p;}
  function spot(e,tries){for(var t=0;t<(tries||60);t++){var x=(r()*2-1)*H,y=(r()*2-1)*H;if(free(x,y,e))return {x:x,y:y};}return null;}
  /* 길게 이어지는 줄(담·울타리·옥수수·시내·길): n 조각, 조금씩 휘어짐. gap 번째 조각은 다른 종류(문 등) */
  function chain(k,n,turn,gapK,gapAt,pad){var T=TRK[k],len=T.l;
    for(var t=0;t<40;t++){var o=spot(len+2);if(!o)return null;var a=r()*TAU,pts=[],x=o.x-Math.cos(a)*len*n/2,y=o.y-Math.sin(a)*len*n/2,ok=true,aa=a;
      for(var i=0;i<n;i++){var cx=x+Math.cos(aa)*len/2,cy=y+Math.sin(aa)*len/2;if(!free(cx,cy,len/2+.5,pad)){ok=false;break;}pts.push([cx,cy,aa]);x+=Math.cos(aa)*len;y+=Math.sin(aa)*len;aa+=(r()-.5)*turn;}
      if(!ok)continue;return pts.map(function(q,i){return add(gapK&&gapAt&&gapAt.indexOf(i)>=0?gapK:k,q[0],q[1],q[2],1);});}
    return null;}
  function blob(k,n,s0,s1){for(var i=0;i<n;i++){var s=s0+r()*(s1-s0),o=spot(TRK[k].r*s);if(o)add(k,o.x,o.y,r()*TAU,s);}}
  function cluster(k,n,m,rad){for(var i=0;i<n;i++){var o=spot(rad);if(!o)continue;for(var j=0;j<m;j++){var a=r()*TAU,d=r()*rad,s=.8+r()*.5,x=o.x+Math.cos(a)*d,y=o.y+Math.sin(a)*d;if(free(x,y,TRK[k].r*s,.3))add(k,x,y,r()*TAU,s);}}}
  /* 강: 맵 한쪽 끝에서 반대쪽 끝까지 12칸짜리 곧은 조각을 이어 붙임(이음매마다 0.25라디안 안쪽으로 꺾임, 꺾인 자리에 둥근 물판).
     건물 자리·가운데 시작 자리·표지물은 비켜 가는 줄을 여러 번 그어 보고 고름. 다리 4개(s 1.25)를 강에 직각으로 */
  function river(){var T=TRK.river,len=T.l,hw=T.w/2+1;
    for(var t=0;t<300;t++){var side=Math.floor(r()*4),off=(r()*2-1)*(MAPHALF-45),a0=side*Math.PI/2,x=-Math.cos(a0)*(MAPHALF+4)-Math.sin(a0)*off,y=-Math.sin(a0)*(MAPHALF+4)+Math.cos(a0)*off,aa=a0+(r()-.5)*.4,pts=[],ok=true;
      for(var i=0;i<20;i++){var cx=x+Math.cos(aa)*len/2,cy=y+Math.sin(aa)*len/2;
        if(Math.abs(cx)>MAPHALF+6||Math.abs(cy)>MAPHALF+6)break;
        if(Math.hypot(cx,cy)<14+hw||Math.hypot(cx-LM.x,cy-LM.y)<LM.r+hw+3){ok=false;break;}
        for(var j=0;j<SP_.length;j++)if(Math.hypot(SP_[j].x-cx,SP_[j].y-cy)<SP_[j].r+len/2+2){ok=false;break;}if(!ok)break;
        pts.push([cx,cy,aa]);x+=Math.cos(aa)*len;y+=Math.sin(aa)*len;aa+=(r()-.5)*.56;}
      if(!ok||pts.length<11)continue;
      /* 다리: 맵 안쪽(가장자리 9 안) 조각 가운데 고르게 4개 */
      var inn=pts.filter(function(q){return Math.abs(q[0])<MAPHALF-9&&Math.abs(q[1])<MAPHALF-9;}),m=inn.length;if(m<6)continue;
      pts.forEach(function(q,i){add("river",q[0],q[1],q[2],1);if(i)add("riverbend",q[0]-Math.cos(q[2])*len/2,q[1]-Math.sin(q[2])*len/2,0,1);});
      [.1,.37,.63,.9].forEach(function(f){var q=inn[Math.min(m-1,Math.round(f*(m-1)))];add("bridge",q[0],q[1],q[2]+Math.PI/2,1.25);});return true;}
    return false;}
  if(map===0){
    /* 맵을 가로지르는 강 한 줄(사용자 2026-12-21: 다리로 건너는 의미가 있게). 걷는 몹·견습생은 다리로만 건넘, 나는 몹은 넘어감 */
    river();
    for(var i=0;i<2;i++){var o=spot(4);if(!o)continue;add("pond",o.x,o.y,r()*TAU,.6+r()*.15);}
    for(i=0;i<5;i++){var rows=r()<.5?3:4,o2=spot(12);if(!o2)continue;var a=r()*TAU,nx=-Math.sin(a),ny=Math.cos(a),len=2+Math.floor(r()*2);
      for(var w=0;w<rows;w++)for(var j=0;j<len;j++){var cx=o2.x+nx*(w-rows/2)*3.2+Math.cos(a)*(j-len/2+.5)*6,cy=o2.y+ny*(w-rows/2)*3.2+Math.sin(a)*(j-len/2+.5)*6;add("cornrow",cx,cy,a,1);}}
    blob("hill",4,.9,1.3);blob("pumpkinpatch",7,.8,1.2);cluster("rocks",6,4,4);
    for(i=0;i<3;i++)chain("path",6+Math.floor(r()*4),.5,null,null,.3);
  }else if(map===1){
    for(i=0;i<2;i++){var st=chain("stream",10+Math.floor(r()*4),.45,null,null,2);if(st){[2,Math.floor(st.length/2),st.length-3].forEach(function(b){var q=st[b];add("logbridge",q.x,q.y,q.a+Math.PI/2,1);});}}
    cluster("bush",9,5,5);blob("shroomring",5,.9,1.2);for(i=0;i<8;i++){var o3=spot(4);if(o3)add("bigroot",o3.x,o3.y,r()*TAU,.9+r()*.3);}
  }else if(map===2){
    for(i=0;i<7;i++){var n=4+Math.floor(r()*4);chain("stonewall",n,.35,"irongate",[Math.floor(n/2)],.8);}
    cluster("gravemound",7,4,5);cluster("deadbush",7,4,5);
  }else{
    for(i=0;i<3;i++){var o4=spot(5);if(o4)add("fountain",o4.x,o4.y,0,1);}
    for(i=0;i<9;i++){var hn=3+Math.floor(r()*4),hc=chain("hedge",hn,r()<.5?0:1.57,null,null,.8);if(hc&&r()<.6){var e0=hc[0];add("stairs",e0.x-Math.cos(e0.a)*4.2,e0.y-Math.sin(e0.a)*4.2,e0.a,1);}}
    for(i=0;i<10;i++){var o5=spot(2.5);if(o5)add("brokenwall",o5.x,o5.y,r()*TAU,.9+r()*.3);}
  }
  var G={};L.forEach(function(p,i){p.i=i;var e=trDim(p).e,c0=Math.floor((p.x-e)/PCH),c1=Math.floor((p.x+e)/PCH),d0=Math.floor((p.y-e)/PCH),d1=Math.floor((p.y+e)/PCH);
    for(var a=c0;a<=c1;a++)for(var b=d0;b<=d1;b++)(G[a+":"+b]=G[a+":"+b]||[]).push(p);});
  return terrCache[map]={L:L,G:G};
}
function trNear(map,x,y){var c=terrain0(map).G[Math.floor(x/PCH)+":"+Math.floor(y/PCH)];return c||[];}
/* 점 (x,y) 를 조각 p 의 자기 좌표로 */
function trLoc(p,x,y){var dx=x-p.x,dy=y-p.y,c=Math.cos(p.a),s=Math.sin(p.a);return {u:dx*c+dy*s,v:-dx*s+dy*c};}
function trIn(p,x,y,pad){var d=trDim(p);if(d.r!=null)return Math.hypot(x-p.x,y-p.y)<d.r+pad;var q=trLoc(p,x,y);return Math.abs(q.u)<d.l+pad&&Math.abs(q.v)<d.w+pad;}
/* 밀어내기: 막힌 곳이면 밖으로. 마지막으로 밀린 방향은 TN 에(몹이 벽을 따라 돌아가게) */
var TN={x:0,y:0,on:false};
function trOut(p,o,pad){var d=trDim(p);
  if(d.r!=null){var dx=o.x-p.x,dy=o.y-p.y,l=Math.hypot(dx,dy),rr=d.r+pad;if(l>=rr)return false;l=l||.01;o.x=p.x+dx/l*rr;o.y=p.y+dy/l*rr;TN.x=dx/l;TN.y=dy/l;TN.on=true;return true;}
  var q=trLoc(p,o.x,o.y),eu=d.l+pad-Math.abs(q.u),ev=d.w+pad-Math.abs(q.v);if(eu<=0||ev<=0)return false;
  var c=Math.cos(p.a),s=Math.sin(p.a),nu=0,nv=0;if(eu<ev){nu=q.u<0?-1:1;q.u+=nu*eu;}else{nv=q.v<0?-1:1;q.v+=nv*ev;}
  o.x=p.x+q.u*c-q.v*s;o.y=p.y+q.u*s+q.v*c;TN.x=nu*c-nv*s;TN.y=nu*s+nv*c;TN.on=true;return true;}
function terrPush(map,o,r){
  var A=trNear(map,o.x,o.y),hit=false,onB=null;TN.on=false;
  for(var i=0;i<A.length;i++){var p=A[i],f=TRK[p.k].fx;if(f==="bridge"&&trIn(p,o.x,o.y,0)){onB=p;break;}}
  for(i=0;i<A.length;i++){p=A[i];f=TRK[p.k].fx;
    if(f==="wall")hit=trOut(p,o,r)||hit;
    else if(f==="water"&&!onB)hit=trOut(p,o,r*.6)||hit;}
  if(onB){var d=trDim(onB),q=trLoc(onB,o.x,o.y),lim=Math.max(.1,d.w-r*.5);   /* 다리 위: 난간 밖으로 떨어지지 않게 */
    var inW=false;for(i=0;i<A.length;i++){p=A[i];if(TRK[p.k].fx==="water"&&trIn(p,o.x,o.y,r))inW=true;}
    if(inW&&Math.abs(q.v)>lim){q.v=q.v<0?-lim:lim;var c=Math.cos(onB.a),s=Math.sin(onB.a);o.x=onB.x+q.u*c-q.v*s;o.y=onB.y+q.u*s+q.v*c;hit=true;}}
  return hit;
}
/* 이동 속도 배율: 견습생 hero=true */
function terrSpd(map,x,y,hero){var A=trNear(map,x,y),m=1,f=1;
  for(var i=0;i<A.length;i++){var p=A[i],T=TRK[p.k];if((T.fx==="slow"||T.fx==="fast")&&trIn(p,x,y,0)){var v=hero?(T.h||1):(T.m||1);if(v<1)m=Math.min(m,v);else f=Math.max(f,v);}}
  return m<1?m:f;}
/* 물 위인지(사탕 떨어질 자리 고치기용) */
function terrWet(map,x,y){var A=trNear(map,x,y),w=false;for(var i=0;i<A.length;i++){var T=TRK[A[i].k];if(T.fx==="bridge"&&trIn(A[i],x,y,0))return false;if(T.fx==="water"&&trIn(A[i],x,y,0))w=true;}return w;}
/* 다리 찾기(걷는 몹 길 찾기): 선분이 물을 지나는지, 가장 짧은 다리 두 끝 */
var bridgeCache={};
function bridges(map){if(bridgeCache[map])return bridgeCache[map];var o=[];terrain0(map).L.forEach(function(p){if(TRK[p.k].fx!=="bridge")return;var h=TRK[p.k].l*(p.s||1)/2-1,c=Math.cos(p.a),s=Math.sin(p.a);o.push({x1:p.x-c*h,y1:p.y-s*h,x2:p.x+c*h,y2:p.y+s*h});});return bridgeCache[map]=o;}
function hasBridge(map){return bridges(map).length>0;}
function segWet(map,ax,ay,bx,by){var d=Math.hypot(bx-ax,by-ay),n=Math.min(40,Math.ceil(d/1.2));for(var i=1;i<n;i++){var t=i/n;if(terrWet(map,ax+(bx-ax)*t,ay+(by-ay)*t))return true;}return false;}
function bridgeVia(map,x,y,tx,ty){var B=bridges(map),best=null,bc=1e9;
  for(var i=0;i<B.length;i++){var b=B[i],f=Math.hypot(b.x1-x,b.y1-y)<=Math.hypot(b.x2-x,b.y2-y),ax=f?b.x1:b.x2,ay=f?b.y1:b.y2,bx=f?b.x2:b.x1,by=f?b.y2:b.y1,c=Math.hypot(ax-x,ay-y)+Math.hypot(tx-bx,ty-by);
    if(c<bc){bc=c;best={ax:ax,ay:ay,bx:bx,by:by,st:0};}}
  return best;}
/* 다리 위면 다리 판 높이(0.28 × 배율), 아니면 0. 그림에서 다리 위 고양이·몹·탄을 올려 그릴 때 씀 */
function deckH(map,x,y){var A=trNear(map,x,y);for(var i=0;i<A.length;i++){var p=A[i],f=TRK[p.k].fx;if(f==="bridge"&&trIn(p,x,y,0))return .28*(p.s||1);}return 0;}
/* (x,y) 가 지형지물 위(둘레 pad 포함)인지. 언덕은 위에 물체가 있어도 됨. 물체·장식 자리 고를 때 씀 */
function terrBusy(map,x,y,pad){var L=terrain0(map).L;for(var i=0;i<L.length;i++){var p=L[i];if(p.k==="hill")continue;var e=trDim(p).e;if(Math.abs(p.x-x)>e+pad||Math.abs(p.y-y)>e+pad)continue;if(trIn(p,x,y,pad))return true;}return false;}
/* (x,y) 둘레 w 안의 조각들(그림용) */
function terrain(map,x,y,w){var L=terrain0(map).L,o=[];for(var i=0;i<L.length;i++){var p=L[i],e=trDim(p).e;if(Math.abs(p.x-x)<w+e&&Math.abs(p.y-y)<w+e)o.push(p);}return o;}
/* 블랙홀이 견습생에게 미치는 힘(사용자 규칙 2026-12-21): 가까우면(안쪽 고리) 끌려가고, 조금 멀면(바깥 고리) 느려짐.
   블랙홀을 등지고 걸을 때만 덜 느려져서 벗어날 수 있음. 가시 감옥(N_cage)은 견습생에게 힘이 없음.
   Z: 장판 목록(방장은 R.Z, 손님은 받은 모습), o: 움직이는 견습생, mx·my: 걷는 방향. 돌려주는 값 = 이동 속도 배율 */
function vortexHero(Z,o,mx,my,dt){var f=1,ml=Math.hypot(mx,my);
  for(var i=0;i<Z.length;i++){var z=Z[i],S=SP[z.sp];if(!S||S.t!=="vortex"||z.sp==="N_cage")continue;
    var P=z.pr?z:S.p(1),pr=P.pr||5,dx=z.x-o.x,dy=z.y-o.y,d=Math.hypot(dx,dy);if(d>=pr||d<.05)continue;
    var ri=Math.min(pr*.6,(z.r||1.5)+1.4),ux=dx/d,uy=dy/d,away=ml>.05?-(mx*ux+my*uy)/ml:0;   /* away 1 = 블랙홀을 정확히 등짐 */
    var inner=d<ri,pull=inner?2.6:1.3*(1-.5*(d-ri)/(pr-ri)),k=away>.6?(inner?.9:.85):(inner?.5:.3);
    f=Math.min(f,k);var p=Math.min(d,pull*dt);o.x+=ux*p;o.y+=uy*p;}
  return f;}
/* 견습생끼리 겹치지 않게 서로 밀어냄(쓰러진 친구는 그대로 두고 선 사람만 비켜남) */
var SEP=HERO_R*2;
function heroSep(R){var H=R.H;
  for(var i=0;i<H.length;i++)for(var j=i+1;j<H.length;j++){var a=H[i],b=H[j];if(a.gone||b.gone||(a.down&&b.down))continue;
    var dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d>=SEP)continue;if(d<.001){dx=(i-j)||1;dy=.3;d=Math.hypot(dx,dy);}
    var ov=SEP-d,wa=a.down?0:b.down?1:.5,wb=1-wa;a.x-=dx/d*ov*wa;a.y-=dy/d*ov*wa;b.x+=dx/d*ov*wb;b.y+=dy/d*ov*wb;
    if(wa)solid(R.map,a,HERO_R);if(wb)solid(R.map,b,HERO_R);}
}
/* 내 화면에서 움직이는 나(o)를 다른 견습생들(H, s 는 내 자리)에게서 떼어 놓음 */
function sepFrom(map,o,H,s){for(var j=0;j<H.length;j++){if(j===s)continue;var b=H[j];if(!b||b.gone)continue;var dx=o.x-b.x,dy=o.y-b.y,d=Math.hypot(dx,dy);if(d>=SEP)continue;if(d<.001){dx=1;dy=0;d=1;}o.x=b.x+dx/d*SEP;o.y=b.y+dy/d*SEP;solid(map,o,HERO_R);}}
var RNG={s:1,x:1,h:1,p:1};
var FLY={b:1,f:1,g:1,e:1,w:1,h:1,z2:1,z4:1};   /* 날거나 떠다녀서 물체를 넘는 몹 */
/* 팀킬(방 옵션): 견습생 마법이 다른 견습생에게도 맞음(피해 25%, 같은 사람에게 0.5초에 한 번) */
var FFM=.25;
function ffHit(R,x,y,r,s,d){
  if(!R.ff||!(d>0))return false;var any=false;
  R.H.forEach(function(h,i){if(i===s||h.down||h.gone||h.inv>0||(h.ffT||0)>R.t)return;
    if(Math.hypot(h.x-x,h.y-y)<r+HERO_R){h.ffT=R.t+.5;ouch(R,h,i,d*FFM);R.ev.push({k:"ff",s:i,by:s});any=true;}});
  return any;
}

/* ── 격자: 적 찾기를 빠르게 ── */
var CELL=2;
function grid(R){var g={};R.E.forEach(function(e){var k=Math.floor(e.x/CELL)+","+Math.floor(e.y/CELL);(g[k]||(g[k]=[])).push(e);});R.grid=g;}
function near(R,x,y,r,f){
  var g=R.grid,x0=Math.floor((x-r-1.7)/CELL),x1=Math.floor((x+r+1.7)/CELL),y0=Math.floor((y-r-1.7)/CELL),y1=Math.floor((y+r+1.7)/CELL),i,j,k,a,e;
  for(i=x0;i<=x1;i++)for(j=y0;j<=y1;j++){a=g[i+","+j];if(!a)continue;for(k=0;k<a.length;k++){e=a[k];if(e.hp>0){var dx=e.x-x,dy=e.y-y,rr=r+e.r;if(dx*dx+dy*dy<=rr*rr)f(e);}}}
}
function nearest(R,x,y,max,skip){
  var best=null,bd=max*max;
  R.E.forEach(function(e){if(e.hp<=0||(skip&&skip[e.id]))return;var dx=e.x-x,dy=e.y-y,d=dx*dx+dy*dy;if(d<bd){bd=d;best=e;}});
  return best;
}
/* 상태 걸기. o: 마법 수치, s: 견습생 자리 */
function status(R,e,o,s){
  var h=R.H[s],sx=h?(cat(h).stx||1):1;
  if(o.burn){e.burn=Math.max(e.burn||0,o.burn*(h?spellMulCache(h):1));e.burnT=2.5;e.burnS=s;}
  if(o.pois){e.pois=Math.min((e.pois||0)+o.pois*(h?spellMulCache(h):1),40);e.poisT=3;e.poisS=s;}
  if(o.slow){e.slow=Math.min(e.slow||1,o.slow);e.slowT=Math.max(e.slowT||0,(o.st||1.5)*sx);}
  if(o.frz&&!FOE[e.k].boss){e.frz=Math.max(e.frz||0,o.frz*sx);}
  if(o.mark){e.mark=Math.max(e.mark||0,o.mark);}
}
function spellMulCache(h){return stat(h,"dmg");}
function hurt(R,e,d,s,kx,ky){
  if(e.hp<=0)return;
  if(e.mark>0)d*=1.25;
  e.hp-=d;e.hf=.18;
  var h=R.H[s];if(h)h.dmg+=d;
  if(kx||ky){var m=FOE[e.k].boss?.15:FOE[e.k].r>1?.25:1;e.kx=(e.kx||0)+kx*m;e.ky=(e.ky||0)+ky*m;}
  if(e.hp<=0){
    var F=FOE[e.k];
    if(F.revive&&!e.rv){e.rv=1;e.hp=e.mhp*.5;e.frz=1;R.ev.push({k:"rise",x:e.x,y:e.y});return;}
    R.kills++;if(h)h.kills++;
    R.ev.push({k:"die",x:e.x,y:e.y,t:e.k});
    if(F.xp)dropXP(R,e.x,e.y,F.xp);
    if(F.split){for(var q=0;q<2;q++){var a=rnd(R)*TAU;R.E.push(mkFoe(R,F.split,e.x+Math.cos(a)*.4,e.y+Math.sin(a)*.4,e.mhp/F.hp));}}
    if(F.boss){R.ev.push({k:"boss"});R.bossDown=true;}
  }
}
/* 바닥 사탕이 가득 차면 견습생에게서 가장 먼 사탕을 그 곁 사탕에 합쳐 자리를 비움(값은 그대로).
   새 사탕을 합치면 두고 온 먼 사탕에 값이 붙어, 눈앞에서 쓰러뜨려도 사탕이 안 나옴 */
function packXP(R){
  var X=R.X,L=alive(R),f=0,fd=-1,n=-1,nd=1e18,i;if(!L.length)L=R.H;
  for(i=0;i<X.length;i++){var g=X[i],m=1e18;for(var j=0;j<L.length;j++){var dx=L[j].x-g.x,dy=L[j].y-g.y,d=dx*dx+dy*dy;if(d<m)m=d;}if(m>fd){fd=m;f=i;}}
  var a=X[f];
  for(i=0;i<X.length;i++){if(i===f)continue;var ex=X[i].x-a.x,ey=X[i].y-a.y,e=ex*ex+ey*ey;if(e<nd){nd=e;n=i;}}
  X[n].v+=a.v;X.splice(f,1);
}
function dropXP(R,x,y,v){
  if(R.X.length>=MAXX)packXP(R);
  if(terrWet(R.map,x,y)){var o={x:x,y:y};terrPush(R.map,o,.3);x=o.x;y=o.y;}   /* 물에 떨어진 사탕은 물가로 */
  R.X.push({x:x,y:y,v:v,m:0,c:Math.floor(Math.abs(Math.sin(x*12.9898+y*78.233)*43758.5453)%1*5)});   /* c: 사탕 색(떨어질 때 정해 끝까지 그대로) */
}
function alive(R){return R.H.filter(function(h){return !h.down&&!h.gone;});}

/* ── 적 나오기 ── */
function mkFoe(R,k,x,y,hpm){var F=FOE[k];return {id:R.eid++,k:k,x:x,y:y,hp:F.hp*hpm,mhp:F.hp*hpm,r:F.r,kx:0,ky:0,hf:0,oh:{},ph:rnd(R)*TAU,st:0,t:0};}
function spawn(R,dt){
  var t=R.t,D=DIFF[R.lv],live=alive(R);if(!live.length)return;
  var np=R.H.filter(function(h){return !h.gone;}).length,mul=D.n*(1+.55*(np-1));
  var rate=(.9+t/40+Math.pow(t/60,1.7)*.22)*mul;
  R.spawnAcc+=rate*dt;
  var hpm=D.hp*(1+t/170+Math.pow(t/300,2)*.6)*(1+.3*(np-1)),mx=MAPS[R.map].mix;
  /* 시간에 따라 열리는 몹: 앞쪽부터, 끝 몹(솥 등)은 1/2 지점 뒤 */
  var open=Math.min(mx.length,1+Math.floor(t/(R.end/(mx.length+1))));
  while(R.spawnAcc>=1){
    R.spawnAcc-=1;if(R.E.length>=MAXE)break;
    var r=rnd(R),k=mx[Math.min(open-1,Math.floor(Math.pow(r,1.6)*open))];
    if(k==="k"&&R.E.filter(function(e){return e.k==="k";}).length>=2)k=mx[0];
    if(RNG[k]&&R.E.filter(function(e){return RNG[e.k];}).length>=14+4*np)k=mx[0];   /* 원거리 몹은 너무 많아지지 않게 */
    put(R,k,live[Math.floor(rnd(R)*live.length)],hpm);
  }
  /* 둘러싸기 물결: 1분마다 한 번 꼬마 몹이 둥글게 */
  if(t>45&&Math.floor(t/60)!==Math.floor((t-dt)/60)){var h=live[0],kk=mx[0];for(var i=0;i<14&&R.E.length<MAXE;i++){var a=i/14*TAU,re=mkFoe(R,kk,h.x+Math.cos(a)*13,h.y+Math.sin(a)*13,hpm);clampMap(re);R.E.push(re);}R.ev.push({k:"ring"});}
  [1/3,2/3].forEach(function(f,i){var at=Math.floor(R.end*f);if(t>=at&&!R.elites[i]){R.elites[i]=1;put(R,"e",live[0],hpm);R.ev.push({k:"elite"});}});
  /* 라운드: 판을 5토막으로 나눠, 새 토막마다 모두에게 "마법 3개 중 하나 고르기" */
  var rn=Math.min(5,1+Math.floor(t/(R.end/5)));
  if(rn>(R.rnd||1)){R.rnd=rn;R.ev.push({k:"round",n:rn});R.H.forEach(function(h){if(h.gone)return;h.spq=(h.spq||0)+1;h.pend++;if(!h.offer)h.offer=offer(R,h);});}
  if(!R.boss&&t>=R.end-90){R.boss=true;put(R,MAPS[R.map].boss,live[0],D.hp*(1+.5*(np-1)));R.ev.push({k:"bossin",b:MAPS[R.map].boss});}
}
function put(R,k,h,hpm){var a=rnd(R)*TAU,d=15+rnd(R)*3,e=mkFoe(R,k,h.x+Math.cos(a)*d,h.y+Math.sin(a)*d,hpm);clampMap(e);R.E.push(e);}

/* ── 적 움직임 ── */
function foeMove(R,e,dt,live){
  var F=FOE[e.k],tg=null,bd=1e9;
  /* 행동 원칙: 노릴 견습생은 0.4~0.7초마다 다시 고름(가벼움).
     기본 = 가까운 쪽(방어 고양이가 가까우면 그쪽) · weak = 체력이 적은 쪽이나 치유 고양이를 괴롭힘 */
  e.tgT=(e.tgT||0)-dt;
  if(e.tgT<=0||!e.tg||e.tg.down||e.tg.gone){e.tgT=.4+rnd(R)*.3;e.tg=null;var bw=1e9;
    live.forEach(function(h){var d=(h.x-e.x)*(h.x-e.x)+(h.y-e.y)*(h.y-e.y),w;
      if(F.ai==="weak"&&d<196)w=(h.hp/h.mhp)*40+Math.sqrt(d)*.8-(cat(h).role==="heal"?6:0);
      else w=cat(h).role==="tank"&&d<49?d*.3:d;
      if(w<bw){bw=w;e.tg=h;}});}
  tg=e.tg;if(tg)bd=(tg.x-e.x)*(tg.x-e.x)+(tg.y-e.y)*(tg.y-e.y);
  e.t+=dt;
  if(e.frz>0){e.frz-=dt;return;}
  if(e.slowT>0){e.slowT-=dt;if(e.slowT<=0)e.slow=1;}
  var sp=F.sp*(e.slow||1)*(e.hf>0?.6:1)*(FLY[e.k]?1:terrSpd(R.map,e.x,e.y,false));
  if(!tg)return;
  var dx=tg.x-e.x,dy=tg.y-e.y,d=Math.sqrt(bd)||1,ux=dx/d,uy=dy/d;
  /* 체력이 1/4 아래로 떨어지면 한 번 2초 물러남 */
  if(F.ret&&!e.fled&&e.hp<e.mhp*.25){e.fled=1;e.flee=2;}
  if(e.flee>0){e.flee-=dt;e.x-=ux*sp*1.1*dt;e.y-=uy*sp*1.1*dt;return;}
  /* 둘러싸기: 멀리서는 옆으로 비껴 다가와 에워쌈 */
  /* 물 건너 목표면 가까운 다리로 돌아감(걷는 몹만). 0.5초마다 다시 봄 */
  if(!FLY[e.k]&&hasBridge(R.map)){e.vT=(e.vT||0)-dt;
    if(e.vT<=0){e.vT=.45+(e.id%7)*.03;if(!e.via||e.via.st===0)e.via=segWet(R.map,e.x,e.y,tg.x,tg.y)?bridgeVia(R.map,e.x,e.y,tg.x,tg.y):null;}
    if(e.via){var vx_=e.via.st?e.via.bx:e.via.ax,vy_=e.via.st?e.via.by:e.via.ay,vd=Math.hypot(vx_-e.x,vy_-e.y);
      if(vd<1.1){if(e.via.st)e.via=null;else e.via.st=1;}
      else if(e.via.st&&!deckH(R.map,e.x,e.y)){var da_=Math.hypot(e.via.ax-e.x,e.via.ay-e.y);if(da_>2.2){if(da_>vd)e.via=null;else e.via.st=0;}}   /* 다리에서 밀려 떨어지면 다시 */
      if(e.via){vx_=e.via.st?e.via.bx:e.via.ax;vy_=e.via.st?e.via.by:e.via.ay;vd=Math.hypot(vx_-e.x,vy_-e.y)||1;ux=(vx_-e.x)/vd;uy=(vy_-e.y)/vd;}}}
  if(F.ai==="flank"&&d>2.2){var fa=Math.sin(e.ph*3)*.75*Math.min(1,(d-2)/6),ca=Math.cos(fa),sa=Math.sin(fa),nx=ux*ca-uy*sa;uy=ux*sa+uy*ca;ux=nx;}
  switch(F.b){
    case "zig":var z=Math.sin(e.t*4+e.ph)*.9;e.x+=(ux-uy*z)*sp*dt;e.y+=(uy+ux*z)*sp*dt;break;
    case "ranged":
      if(d>6)e.x+=ux*sp*dt,e.y+=uy*sp*dt;else if(d<4.5)e.x-=ux*sp*.7*dt,e.y-=uy*sp*.7*dt;
      e.st-=dt;if(e.st<=0&&d<9){e.st=2.6+rnd(R);R.EB.push({id:R.bid++,x:e.x,y:e.y,vx:ux*6,vy:uy*6,life:1.8,dmg:8,slow:1,k:"web"});}
      break;
    case "archer":                               /* 해골 궁수: 거리 두고 빠른 뼈 화살 */
      if(d>7.5)e.x+=ux*sp*dt,e.y+=uy*sp*dt;else if(d<5.5)e.x-=ux*sp*(d<3?1.25:.8)*dt,e.y-=uy*sp*(d<3?1.25:.8)*dt;
      e.st-=dt;if(e.st<=0&&d<11){e.st=2.2+rnd(R)*.8;R.EB.push({id:R.bid++,x:e.x,y:e.y,vx:ux*9,vy:uy*9,life:1.6,dmg:7,k:"bone"});}
      break;
    case "hexer":                                /* 꼬마 마녀: 세 갈래 저주 구슬 */
      if(d>6.5)e.x+=ux*sp*dt,e.y+=uy*sp*dt;else if(d<4.5)e.x-=ux*sp*.7*dt,e.y-=uy*sp*.7*dt;
      e.st-=dt;if(e.st<=0&&d<9){e.st=3.2+rnd(R);var a0=Math.atan2(uy,ux);for(var hq=-1;hq<=1;hq++){var ha=a0+hq*.3;R.EB.push({id:R.bid++,x:e.x,y:e.y,vx:Math.cos(ha)*4.6,vy:Math.sin(ha)*4.6,life:2.4,dmg:7,k:"hex"});}}
      break;
    case "bomber":                               /* 호박 폭탄병: 발밑을 노려 던지고(표시 뒤) 펑 */
      if(d>7)e.x+=ux*sp*dt,e.y+=uy*sp*dt;else if(d<5)e.x-=ux*sp*.6*dt,e.y-=uy*sp*.6*dt;
      e.st-=dt;if(e.st<=0&&d<10&&R.EB.filter(function(q){return q.k==="bomb";}).length<4){e.st=5+rnd(R)*1.5;R.EB.push({id:R.bid++,x:e.x,y:e.y,sx:e.x,sy:e.y,tx:tg.x+(tg.mx||0)*1.2,ty:tg.y+(tg.my||0)*1.2,vx:0,vy:0,life:1.1,max:1.1,dmg:10,r:1.4,k:"bomb"});}
      break;
    case "lunge":                                /* 해골 병정: 가까우면 잠깐 멈췄다 휙 찌르기 */
      if(e.dash>0){e.dash-=dt;e.x+=e.dvx*dt;e.y+=e.dvy*dt;}
      else if(e.wind>0){e.wind-=dt;if(e.wind<=0){e.dash=.25;e.dvx=ux*sp*4.5;e.dvy=uy*sp*4.5;}}
      else if(d<2.6&&e.st<=0){e.wind=.4;e.st=2.4;}
      else{e.st-=dt;e.x+=ux*sp*dt;e.y+=uy*sp*dt;}
      break;
    case "sweep":                                /* 허수아비: 가까우면 낫을 휘둘러 둘레를 침(표시 뒤) */
      if(e.wind>0){e.wind-=dt;if(e.wind<=0){live.forEach(function(h){if(Math.hypot(h.x-e.x,h.y-e.y)<2+HERO_R)ouch(R,h,R.H.indexOf(h),11*DIFF[R.lv].dm);});R.ev.push({k:"swing",x:e.x,y:e.y,r:2});}}
      else if(d<2.2&&e.st<=0){e.wind=.7;e.st=3;R.ev.push({k:"warn",x:e.x,y:e.y,r:2,t:.7});}
      else{e.st-=dt;e.x+=ux*sp*dt;e.y+=uy*sp*dt;}
      break;
    case "blink":                                /* 꼬마 유령: 부끄럼쟁이. 노리는 견습생이 바라보면 얼굴을 가리고 멈추고, 등을 보이면 따라옴. 멀면 사라졌다가 곁에 나타남 */
      e.st-=dt;
      var look=-(tg.fx*ux+tg.fy*uy);e.shy=look>.45&&d<10?1:0;
      if(e.shy)break;
      sp*=1.3;
      if(e.st<=0&&d>3&&d<14){e.st=4+rnd(R)*2;var ba=rnd(R)*TAU;R.ev.push({k:"blink",x:e.x,y:e.y});e.x=tg.x+Math.cos(ba)*2.6;e.y=tg.y+Math.sin(ba)*2.6;e.frz=.35;R.ev.push({k:"blink",x:e.x,y:e.y});}
      else{e.x+=ux*sp*dt;e.y+=uy*sp*dt;}
      break;
    case "dash":
      if(e.dash>0){e.dash-=dt;e.x+=e.dvx*dt;e.y+=e.dvy*dt;}
      else if(e.wind>0){e.wind-=dt;if(e.wind<=0)e.dash=1;}
      else if(d<7&&e.st<=0){e.wind=.7;e.st=3;e.dvx=ux*sp*4;e.dvy=uy*sp*4;   /* 방향은 멈칫할 때 정해짐: 그 길을 빨간 띠로 미리 보여 줌 */
        R.ev.push({k:"warn",x:e.x,y:e.y});R.ev.push({k:"lane",x:e.x,y:e.y,a:Math.atan2(uy,ux),l:sp*4,w:F.r+.3,d:.7});}
      else{e.st-=dt;e.x+=ux*sp*dt;e.y+=uy*sp*dt;}
      break;
    case "spawner":
      if(d>9)e.x+=ux*sp*dt,e.y+=uy*sp*dt;else if(d<7)e.x-=ux*sp*dt,e.y-=uy*sp*dt;   /* 뒤에 숨어서 */
      e.st-=dt;
      if(e.st<=0&&R.E.length<MAXE){e.st=3;var a=rnd(R)*TAU;R.E.push(mkFoe(R,"a",e.x+Math.cos(a)*1.2,e.y+Math.sin(a)*1.2,e.mhp/FOE.k.hp*.6));R.ev.push({k:"brew",x:e.x,y:e.y});}
      break;
    case "boss":
      if(e.wnd>0){e.wnd-=dt;if(e.wnd<=0){e.kx=e.wx*7;e.ky=e.wy*7;}break;}   /* 굴러 돌진 전 멈칫(빨간 길) */
      e.x+=ux*sp*dt;e.y+=uy*sp*dt;e.st-=dt;
      if(e.st<=0){e.st=4.2;
        if(e.k==="z1"){e.wnd=.6;e.wx=ux;e.wy=uy;R.ev.push({k:"warn",x:e.x,y:e.y});R.ev.push({k:"lane",x:e.x,y:e.y,a:Math.atan2(uy,ux),l:5.6,w:F.r*.9,d:.6});}                      /* 굴러 돌진 */
        else{var n=e.k==="z4"?14:10;for(var i=0;i<n;i++){var b=i/n*TAU+e.t;R.EB.push({id:R.bid++,x:e.x,y:e.y,vx:Math.cos(b)*4.5,vy:Math.sin(b)*4.5,life:3.2,dmg:14,k:"hex"});}}
        if(e.k==="z3"||e.k==="z4"){for(var q=0;q<4&&R.E.length<MAXE;q++){var c=rnd(R)*TAU;R.E.push(mkFoe(R,e.k==="z3"?"d":"b",e.x+Math.cos(c)*2,e.y+Math.sin(c)*2,e.mhp/FOE[e.k].hp*.5));}}
      }
      break;
    default:e.x+=ux*sp*dt;e.y+=uy*sp*dt;
  }
  if(d>26&&!F.boss&&e.k!=="e"&&e.k!=="k"){var an=Math.atan2(tg.my||dy,tg.mx||dx)+(rnd(R)-.5)*1.4;e.x=tg.x+Math.cos(an)*15;e.y=tg.y+Math.sin(an)*15;clampMap(e);}
}

/* ── 한 걸음 ── */
function step(R,dt){
  if(R.over)return R.ev;
  R.t+=dt;var D=DIFF[R.lv],i,j;
  R.H.forEach(function(h){
    if(h.gone)return;
    if(h.inv>0)h.inv-=dt;if(h.hurtT>0)h.hurtT-=dt;if(h.slowT>0)h.slowT-=dt;
    if(h.down)return;
    var l=Math.hypot(h.mx,h.my);
    var vf=R.Z.length?vortexHero(R.Z,h,l>.05?h.mx:0,l>.05?h.my:0,dt):1;
    if(l>.05){var k=Math.min(1,l)/l,sp=stat(h,"spd")*terrSpd(R.map,h.x,h.y,true)*vf;h.x+=h.mx*k*sp*dt;h.y+=h.my*k*sp*dt;h.fx=h.mx/l;h.fy=h.my/l;}
    if(l>.05||vf<1){solid(R.map,h,HERO_R);wallPush(R.PL,h,HERO_R);}
    var rg=stat(h,"regen");if(rg)h.hp=Math.min(h.mhp,h.hp+rg*dt);
  });
  heroSep(R);
  R.H.forEach(function(h){if(h.down||h.gone||cat(h).role!=="heal")return;R.H.forEach(function(o){if(o.down||o.gone)return;if(o===h)o.hp=Math.min(o.mhp,o.hp+.6*dt);else if(Math.hypot(o.x-h.x,o.y-h.y)<4.5)o.hp=Math.min(o.mhp,o.hp+1.2*dt);});});
  spawn(R,dt);
  grid(R);
  var live=alive(R);
  R.E.forEach(function(e){if(e.hp<=0)return;foeMove(R,e,dt,live);
    if(e.kx||e.ky){e.x+=e.kx*dt*6;e.y+=e.ky*dt*6;var f=Math.exp(-dt*8);e.kx*=f;e.ky*=f;if(Math.abs(e.kx)<.01)e.kx=0;if(Math.abs(e.ky)<.01)e.ky=0;}
    if(e.hf>0)e.hf-=dt;if(e.mark>0)e.mark-=dt;
    /* 불·독: 0.25초마다 */
    e.tk=(e.tk||0)-dt;if(e.tk<=0){e.tk=.25;
      if(e.burnT>0){e.burnT-=.25;hurt(R,e,e.burn*.25,e.burnS,0,0);if(e.burnT<=0)e.burn=0;}
      if(e.poisT>0&&e.hp>0){e.poisT-=.25;hurt(R,e,e.pois*.25,e.poisS,0,0);if(e.poisT<=0)e.pois=0;}}
  });
  /* 밀어내기 (유령은 통과) */
  R.E.forEach(function(e){
    if(e.hp<=0||FOE[e.k].b==="ghost"||FOE[e.k].b==="blink")return;
    near(R,e.x,e.y,e.r,function(o){
      if(o===e||FOE[o.k].b==="ghost"||FOE[o.k].b==="blink")return;var dx=e.x-o.x,dy=e.y-o.y,d=Math.hypot(dx,dy)||.01,ov=e.r+o.r-d;
      if(ov>0){var w=FOE[o.k].r/(FOE[o.k].r+FOE[e.k].r)*.5;e.x+=dx/d*ov*w;e.y+=dy/d*ov*w;}
    });
  });
  /* 맵 물체에 부딪힘(나는 몹은 넘어감) */
  R.E.forEach(function(e){if(e.hp<=0)return;if(!FLY[e.k]){solid(R.map,e,e.r*.8);
    /* 지형에 막히면 벽·물가를 따라 옆으로 돌아감(몹마다 도는 쪽이 정해짐) */
    if(TN.on){var sd_=(e.id&1)?1:-1,tsp=FOE[e.k].sp*.55*dt;e.x+=-TN.y*sd_*tsp;e.y+=TN.x*sd_*tsp;solid(R.map,e,e.r*.8);}
    wallPush(R.PL,e,e.r*.8);}else clampMap(e);});
  /* 숨은 것 줍기 */
  R.PL.forEach(function(p){if(R.got[p.id])return;for(var j=0;j<live.length;j++){var h=live[j];if(Math.hypot(h.x-p.x,h.y-p.y)<1.1){loot(R,h,R.H.indexOf(h),p);break;}}});
  /* 적이 닿으면 피해 */
  live.forEach(function(h){
    var s=R.H.indexOf(h),tot=0;
    near(R,h.x,h.y,HERO_R,function(e){if(!(e.frz>0)){tot+=FOE[e.k].dm;if(FOE[e.k].grab)h.slowT=Math.max(h.slowT,.8);}});
    if(tot>0)ouch(R,h,s,tot*dt*D.dm);
  });
  /* 적 탄 */
  for(i=R.EB.length-1;i>=0;i--){var q=R.EB[i];
    if(q.k==="bomb"){q.life-=dt;var f=1-Math.max(0,q.life)/q.max;q.x=q.sx+(q.tx-q.sx)*f;q.y=q.sy+(q.ty-q.sy)*f;
      if(q.life<=0){live.forEach(function(h){if(Math.hypot(h.x-q.tx,h.y-q.ty)<q.r+HERO_R)ouch(R,h,R.H.indexOf(h),q.dmg*D.dm);});R.ev.push({k:"bomb",x:q.tx,y:q.ty,r:q.r});R.EB.splice(i,1);}
      continue;}
    q.x+=q.vx*dt;q.y+=q.vy*dt;q.life-=dt;
    for(j=0;j<live.length;j++){var hh=live[j];if(Math.hypot(hh.x-q.x,hh.y-q.y)<HERO_R+.2){ouch(R,hh,R.H.indexOf(hh),q.dmg*D.dm);if(q.slow)hh.slowT=1.6;q.life=0;break;}}
    if(q.life<=0)R.EB.splice(i,1);}
  /* 마법 */
  R.H.forEach(function(h,s){if(!h.down&&!h.gone)cast(R,h,s,dt);});
  spiralStep(R,dt);
  moveShots(R,dt);
  beamStep(R,dt);
  /* 떨어질 자리(별똥별 등) */
  for(i=R.W.length-1;i>=0;i--){var w=R.W[i];w.t-=dt;if(w.t<=0){R.W.splice(i,1);boom(R,w.x,w.y,w.r,w.o,w.s,w.kb);R.ev.push({k:"impact",x:w.x,y:w.y,r:w.r,sp:w.sp});}}
  /* 장판 */
  for(i=R.Z.length-1;i>=0;i--){
    var z=R.Z[i];z.life-=dt;
    if(z.z&&zoneSpecial(R,z,dt)){if(z.life<=0)R.Z.splice(i,1);continue;}
    z.tick-=dt;
    if(z.tick<=0){z.tick=.25;near(R,z.x,z.y,z.r,function(e){hurt(R,e,z.dps*.25,z.s,0,0);status(R,e,z.o,z.s);});}
    if(z.life<=0)R.Z.splice(i,1);
  }
  if(R.E.some(function(e){return e.hp<=0;}))R.E=R.E.filter(function(e){return e.hp>0;});
  /* 사탕 */
  for(i=R.X.length-1;i>=0;i--){
    var g=R.X[i],got=false;
    for(j=0;j<live.length;j++){
      var h=live[j],dx=h.x-g.x,dy=h.y-g.y,d=Math.hypot(dx,dy),pk=stat(h,"pick");
      if(d<pk||g.m){g.m=1;var v=Math.min(d,(9+d*3)*dt);g.x+=dx/(d||1)*v;g.y+=dy/(d||1)*v;}
      if(d<HERO_R+.25){got=true;break;}
    }
    if(got){R.X.splice(i,1);gainXP(R,g.v);}
  }
  /* 일으키기 */
  R.H.forEach(function(h,s){
    if(!h.down||h.gone)return;
    var by=0;live.forEach(function(o){if(Math.hypot(o.x-h.x,o.y-h.y)<1.6)by=Math.max(by,cat(o).role==="heal"?2:1);});
    h.rev=by?h.rev+dt*by:Math.max(0,h.rev-dt*.5);
    if(h.rev>=3){h.down=false;h.hp=h.mhp*.4;h.inv=2;h.rev=0;R.ev.push({k:"up",s:s});}
  });
  if(!alive(R).length){R.over=true;R.win=false;R.ev.push({k:"over"});}
  else if(R.t>=R.end){R.over=true;R.win=true;R.ev.push({k:"over"});}
  return R.ev;
}
function loot(R,h,s,p){
  R.got[p.id]=s+1;
  if(p.it==="chest"){h.pend++;if(!h.offer)h.offer=offer(R,h);}
  else if(p.it==="relic"){h.rel=h.rel||{};h.rel[p.rel]=1;if(p.rel==="cookie"){h.mhp+=25;h.hp+=25;}}
  else if(p.it==="pile"){gainXP(R,8+Math.floor(R.tlv*1.5));}
  R.ev.push({k:"loot",s:s,id:p.id,it:p.it,rel:p.rel,pg:p.pg,x:p.x,y:p.y});
}
function ouch(R,h,s,d){
  if(h.inv>0||h.down)return;
  h.hp-=d*stat(h,"arm");if(h.hurtT<=0){h.hurtT=.35;R.ev.push({k:"hurt",s:s});}
  if(h.hp<=0){
    if(h.nine>0){h.nine--;h.hp=h.mhp*.5;h.inv=2;R.ev.push({k:"nine",s:s});return;}
    h.hp=0;h.down=true;h.rev=0;R.ev.push({k:"down",s:s});
  }
}
function gainXP(R,v){
  R.xp+=v;
  while(R.xp>=R.need){
    R.xp-=R.need;R.tlv++;R.need=need(R.tlv);
    R.H.forEach(function(h){if(!h.gone){h.pend++;if(!h.offer)h.offer=offer(R,h);}});
    R.ev.push({k:"lv"});
  }
}
/* 터지기: 둘레 r 안 적에게 피해 + 상태 */
function boom(R,x,y,r,o,s,kb){
  ffHit(R,x,y,r,s,o.dmg);
  near(R,x,y,r,function(e){var dx=e.x-x,dy=e.y-y,d=Math.hypot(dx,dy)||1;hurt(R,e,o.dmg,s,kb?dx/d*kb:0,kb?dy/d*kb:0);status(R,e,o,s);});
}
function shoot(R,h,s,k,o,dx,dy,extra){
  var d=Math.hypot(dx,dy)||1,b={id:R.bid++,k:k,v:SP[k].v||"bolt",x:h.x,y:h.y,vx:dx/d*o.sp,vy:dy/d*o.sp,dmg:o.dmg,o:o,pierce:o.pierce||1,life:o.life||1.2,max:o.life||1.2,s:s,hit:{},size:o.size||1};
  if(extra)for(var q in extra)b[q]=extra[q];
  R.B.push(b);return b;
}
/* ── 같은 마법을 또 골라 레벨이 오르면: 피해만이 아니라 눈에 보이게 강해짐(다른 뱀서류처럼 레벨마다 한 가지씩).
   종류(t)마다 Lv2·3·4·5 에 붙는 것. 정수 값(n·pierce·bn·jumps·max·arms)은 더하고, 나머지는 비율(+25% = .25, 쿨·간격은 - 로 줄임).
   stat = 상태 이상(불·독·얼림·느림 시간·표식) 시간 늘림. 마지막 레벨은 "각성": 크기·범위가 한 번 더 커짐 ── */
var LVG={
  shot:[{n:1},{size:.25,sp:.2},{pierce:1},{n:1}],
  homing:[{sp:.25},{n:1},{life:.3,stat:.3},{size:.25}],
  boomer:[{size:.25},{n:1},{sp:.2},{n:1}],
  tornado:[{life:.25},{size:.25,pull:.3},{n:1},{sp:.2,size:.15}],
  nova:[{r:.1},{stat:.3,kb:.3},{cd:-.1},{r:.12}],
  aura:[{r:.1},{stat:.3},{r:.08,frzEvery:-.15},{r:.1}],
  rain:[{n:1},{r:.15},{n:1},{r:.15}],
  orbit:[{w:.2},{n:1},{r:.12},{n:1}],
  trail:[{life:.25},{r:.15},{every:-.15},{r:.15}],
  sentry:[{life:.2},{max:1},{int:-.15},{rng:.15}],
  roots:[{n:1},{r:.15},{life:.25},{n:1}],
  beam:[{w:.25},{dur:.25},{n:1},{w:.2}],
  cone:[{ang:.15},{rng:.15},{dur:.2},{rng:.15,ang:.1}],
  vortex:[{r:.1},{life:.2},{stat:.3},{r:.1}],
  clock:[{r:.1},{life:.2},{stat:.3},{r:.1}],
  wave:[{size:.2},{n:1},{sp:.15},{n:1}],
  spiral:[{n:4},{sp:.15},{pierce:1},{arms:1}],
  mine:[{n:1},{r:.15},{n:1},{r:.12}],
  chain:[{jumps:1},{range:.15},{jumps:1},{stat:.3}],
  bounce:[{bn:2},{n:1},{size:.2},{bn:2}]
};
var LVADD={n:1,pierce:1,bn:1,jumps:1,max:1,arms:1},LVDEF={size:1},LVST=["burn","pois","frz","st","mark"];
var LVN={n:"갈래",size:"크기",sp:"빠르기",pierce:"관통",life:"지속",dur:"지속",r:"범위",kb:"밀치기",cd:"쿨타임",frzEvery:"얼림 간격",pull:"끌어당김",w:"굵기",
  every:"남기는 간격",max:"탑 수",int:"공격 간격",rng:"사거리",ang:"부채 폭",arms:"갈래 팔",range:"튀는 거리",jumps:"연쇄",bn:"튕김",stat:"상태 이상 시간"};
var LVNT={orbit:{n:"구슬",w:"회전 빠르기"},rain:{n:"떨어지는 수"},roots:{n:"덩굴 수"},mine:{n:"지뢰 수"},spiral:{n:"탄 수"},sentry:{rng:"사거리"},tornado:{n:"회오리 수"},boomer:{n:"부메랑 수"},homing:{n:"수"},wave:{n:"물결 수"}};
function lvSteps(k,l){var S=SP[k];if(!S||S.base||!LVG[S.t])return [];var mx=MAXLV[S.tier],L=LVG[S.t],a=[];
  for(var v=2;v<=Math.min(l,mx);v++)a.push(v===mx?"awk":L[Math.min(v-2,L.length-1)]);return a;}
function lvHas(o,q){if(q==="stat"){for(var i=0;i<LVST.length;i++)if(o[LVST[i]])return true;return false;}return o[q]!=null||LVDEF[q]!=null;}
function lvApply(k,o,l){var S=SP[k],st=lvSteps(k,l);
  st.forEach(function(g){
    if(g==="awk"){o.awk=1;if(S.t==="orbit"||S.t==="rain"||S.t==="nova"||S.t==="aura"||S.t==="trail"||S.t==="roots"||S.t==="mine"||S.t==="vortex"||S.t==="clock"){if(o.r)o.r*=1.15;}
      else if(S.t==="beam"){o.w*=1.25;}else if(S.t==="cone"){o.rng*=1.12;o.ang*=1.12;}else if(S.t==="chain"){o.jumps=(o.jumps||0)+1;}else if(S.t==="sentry"){o.life*=1.2;}
      else o.size=(o.size||1)*1.25;return;}
    for(var q in g){if(!lvHas(o,q))continue;var v=g[q];
      if(q==="stat")LVST.forEach(function(z){if(o[z])o[z]*=1+v;});
      else if(LVADD[q])o[q]=(o[q]||0)+v;
      else o[q]=(o[q]!=null?o[q]:LVDEF[q])*(1+v);}});
  if(S.t==="beam"&&o.n>1&&!o.spread&&!o.sweep)o.spread=.3;
  return o;}
/* 카드에 쓰는 글: 이 레벨에 붙는 것 */
function lvNote(k,l){var S=SP[k];if(!S||S.base||l<2)return "";var mx=MAXLV[S.tier],o=S.p(l);if(l>mx)return "";
  if(l===mx)return "✨ 각성: "+(S.t==="beam"?"굵기":S.t==="cone"?"사거리·부채 폭":S.t==="chain"?"연쇄 +1":S.t==="sentry"?"지속":/^(orbit|rain|nova|aura|trail|roots|mine|vortex|clock)$/.test(S.t)?"범위":"크기")+(S.t==="chain"?"":" 크게")+" · 피해 ↑";
  var L=LVG[S.t];if(!L)return "피해 ↑";var g=L[Math.min(l-2,L.length-1)],a=[],nt=LVNT[S.t]||{};
  for(var q in g){if(!lvHas(o,q))continue;var v=g[q],nm=nt[q]||LVN[q]||q;
    a.push(LVADD[q]?nm+" +"+v:q==="cd"||q==="every"||q==="int"||q==="frzEvery"?nm+" -"+Math.round(-v*100)+"%":nm+" +"+Math.round(v*100)+"%");}
  a.push("피해 ↑");return a.join(" · ");}
/* 마법 쓰기 */
function spellOpt(h,k,l){
  var S=SP[k],o=lvApply(k,S.p(l),l),c=cat(h),rl=ROLE[c.role]||{};
  if(S.role&&S.role!==c.role&&S.nr)S.nr(o);
  if(isAff(c,k)&&AFF[c.af])AFF[c.af].f(o,S.t);
  if(rl.rb&&rl.t[S.t]&&o.r)o.r*=1+rl.rb;
  if(c.role==="heal"){if(o.heal)o.heal*=1.4;if(o.healAll)o.healAll*=1.4;}
  if(S.base&&c.role==="range")o.n=(o.n||1)+1;
  return o;
}
function baseKey(h){return "b_"+cat(h).el;}
function castKeys(R,h){var a=Object.keys(h.W);a.push(baseKey(h));return a;}
function cast(R,h,s,dt){
  castKeys(R,h).forEach(function(k){
    var S=SP[k],l=S.base?Math.min(6,1+Math.floor((R.tlv-1)/5)):h.W[k],o=spellOpt(h,k,l),m=spellMul(h,k);
    if(o.hpScale){o.dmg=(o.dmg||0)+h.mhp*o.hpScale;if(o.dps)o.dps+=h.mhp*o.hpScale;}
    o.dmg=(o.dmg||0)*m;if(o.dps)o.dps*=m;if(o.sdmg)o.sdmg*=m;
    var cd=(o.cd||0)*spellCd(h,k);
    switch(S.t){
      case "orbit":
        var a0=R.t*o.w;
        for(var i=0;i<o.n;i++){
          var a=a0+i/o.n*TAU,ox=h.x+Math.cos(a)*o.r,oy=h.y+Math.sin(a)*o.r;
          near(R,ox,oy,.35,function(e){var key=s+k,last=e.oh[key]||-9;if(R.t-last>=o.hit){e.oh[key]=R.t;hurt(R,e,o.dmg,s,(e.x-h.x)*.15,(e.y-h.y)*.15);status(R,e,o,s);R.ev.push({k:"hit",x:ox,y:oy});}});
        }
        return;
      case "aura":
        h.cd[k]=(h.cd[k]||0)-dt;
        if(h.cd[k]<=0){h.cd[k]=.25;near(R,h.x,h.y,o.r,function(e){hurt(R,e,o.dps*.25,s,0,0);status(R,e,{burn:o.burn,pois:o.pois,slow:o.slow,st:.6,mark:o.mark},s);});
          if(o.heal)h.hp=Math.min(h.mhp,h.hp+o.heal*.25);
          if(o.healAll)healNear(R,h,o.r+1,o.healAll*.25);}
        if(o.frzEvery){h.fz[k]=(h.fz[k]||0)-dt;if(h.fz[k]<=0){h.fz[k]=o.frzEvery;near(R,h.x,h.y,o.r,function(e){status(R,e,{frz:o.frz},s);});R.ev.push({k:"pulse",x:h.x,y:h.y,r:o.r,s:s,sp:k});}}
        return;
      case "trail":
        h.trailAcc[k]=(h.trailAcc[k]||0)+dt;
        if(h.trailAcc[k]>=o.every){h.trailAcc[k]=0;R.Z.push({x:h.x,y:h.y,r:o.r,dps:o.dps,life:o.life,max:o.life,tick:0,s:s,sp:k,o:{slow:o.slow,st:1,burn:o.burn,pois:o.pois}});}
        return;
    }
    h.cd[k]=(h.cd[k]||0)-dt;
    if(h.cd[k]>0)return;
    var e,n,q;
    switch(S.t){
      case "shot":
        var skip={},shot=0,rng=cat(h).role==="range"?1.15:1;o.life*=rng;
        for(n=0;n<o.n;n++){e=nearest(R,h.x,h.y,12*rng,skip);if(!e){if(n===0&&R.E.length){shoot(R,h,s,k,o,h.fx,h.fy);shot++;}break;}skip[e.id]=1;shoot(R,h,s,k,o,e.x-h.x,e.y-h.y);shot++;}
        h.cd[k]=shot?cd:.2;break;
      case "homing":
        if(!R.E.length){h.cd[k]=.3;return;}
        for(n=0;n<o.n;n++){var a1=rnd(R)*TAU;shoot(R,h,s,k,o,Math.cos(a1),Math.sin(a1),{home:1,vx:Math.cos(a1)*4,vy:Math.sin(a1)*4});}
        h.cd[k]=cd;break;
      case "boomer":
        if(!R.E.length){h.cd[k]=.3;return;}
        for(n=0;n<o.n;n++){e=nearest(R,h.x,h.y,10)||{x:h.x+h.fx,y:h.y+h.fy};var aa=Math.atan2(e.y-h.y,e.x-h.x)+(n-(o.n-1)/2)*.5;shoot(R,h,s,k,o,Math.cos(aa),Math.sin(aa),{ret:1,pierce:99});}
        h.cd[k]=cd;break;
      case "tornado":
        if(!R.E.length){h.cd[k]=.3;return;}
        for(n=0;n<o.n;n++){var a2=rnd(R)*TAU;shoot(R,h,s,k,o,Math.cos(a2),Math.sin(a2),{wander:1,pierce:99});}
        h.cd[k]=cd;break;
      case "nova":
        if(!nearest(R,h.x,h.y,o.r+1)){h.cd[k]=.25;return;}
        boom(R,h.x,h.y,o.r,o,s,o.kb);if(o.healAll)healNear(R,h,o.r,o.healAll);
        if(o.shards)for(n=0;n<o.shards;n++){var a3=n/o.shards*TAU+R.t;shoot(R,h,s,"is",{sp:11,dmg:o.sdmg,pierce:2,life:1,slow:.5,st:1.5},Math.cos(a3),Math.sin(a3));}
        R.ev.push({k:"pulse",x:h.x,y:h.y,r:o.r,s:s,sp:k});
        h.cd[k]=cd;break;
      case "rain":
        if(!R.E.length){h.cd[k]=.3;return;}
        var cand=R.E.filter(function(x){return Math.abs(x.x-h.x)<11&&Math.abs(x.y-h.y)<9;});if(!cand.length){h.cd[k]=.3;return;}
        for(n=0;n<o.n;n++){q=cand[Math.floor(rnd(R)*cand.length)];R.W.push({x:q.x+(rnd(R)-.5),y:q.y+(rnd(R)-.5),r:o.r,t:o.delay,max:o.delay,o:o,s:s,kb:o.kb,sp:k});}
        h.cd[k]=cd;break;
      case "chain":
        e=nearest(R,h.x,h.y,9);if(!e){h.cd[k]=.25;return;}
        chain(R,h.x,h.y,e,o,s,o.jumps,k);h.cd[k]=cd;break;
      case "beam":
        e=nearest(R,h.x,h.y,14);if(!e&&!o.sweep){h.cd[k]=.3;return;}
        var ba=e?Math.atan2(e.y-h.y,e.x-h.x):Math.atan2(h.fy,h.fx);
        for(n=0;n<o.n;n++){var off=o.sweep?n/o.n*TAU:(n-(o.n-1)/2)*(o.spread||0);R.BM.push({id:R.bid++,s:s,sp:k,x:h.x,y:h.y,a:ba+off,off:off,len:0,w:o.w,life:o.dur,max:o.dur,tick:0,o:o,lt:0});}
        h.cd[k]=cd;break;
      case "cone":
        e=nearest(R,h.x,h.y,o.rng+1.5);if(!e){h.cd[k]=.3;return;}
        R.BM.push({id:R.bid++,s:s,sp:k,cone:1,x:h.x,y:h.y,a:Math.atan2(e.y-h.y,e.x-h.x),len:o.rng,w:o.ang,life:o.dur,max:o.dur,tick:0,o:o});
        h.cd[k]=cd;break;
      case "vortex":case "clock":
        var dz=densest(R,h.x,h.y,11);if(!dz){h.cd[k]=.3;return;}
        R.Z.push({x:dz.x,y:dz.y,r:S.t==="clock"?o.r:o.r,pr:o.pr||0,dps:o.dps,life:o.life,max:o.life,tick:0,s:s,sp:k,z:S.t,q:o,o:o.st?{slow:o.slow,st:o.st,pois:o.pois,mark:o.mark}:{frz:o.frz,pois:o.pois,mark:o.mark}});
        h.cd[k]=cd;break;
      case "sentry":
        var mine_=R.Z.filter(function(z){return z.z==="tower"&&z.s===s&&z.sp===k;});
        var nt=o.n||1;for(n=0;n<nt;n++){if(mine_.length>=o.max){var old=mine_.shift();old.life=0;}
          var ta=n/nt*TAU+R.t,tx=h.x+(nt>1?Math.cos(ta)*2.2:0),ty=h.y+(nt>1?Math.sin(ta)*2.2:0),tz={x:tx,y:ty,r:.7,dps:0,life:o.life,max:o.life,tick:o.int*rnd(R),s:s,sp:k,z:"tower",o:o};
          solid(R.map,tz,.6);R.Z.push(tz);mine_.push(tz);}
        h.cd[k]=cd;break;
      case "mine":
        if(!R.E.length){h.cd[k]=.3;return;}
        var me2=nearest(R,h.x,h.y,12),la=me2?Math.atan2(me2.y-h.y,me2.x-h.x):rnd(R)*TAU;
        for(n=0;n<o.n;n++){var mx,my;if(o.line){mx=h.x+Math.cos(la)*(1.6+n*1.5);my=h.y+Math.sin(la)*(1.6+n*1.5);}else{var a4=rnd(R)*TAU,d4=2+rnd(R)*4;mx=h.x+Math.cos(a4)*d4;my=h.y+Math.sin(a4)*d4;}
          var mz={x:mx,y:my,r:.6,dps:0,life:o.life,max:o.life,tick:.5+(o.line?n*.12:0),s:s,sp:k,z:"mine",o:o};solid(R.map,mz,.3);R.Z.push(mz);}
        h.cd[k]=cd;break;
      case "spiral":
        if(!nearest(R,h.x,h.y,10)){h.cd[k]=.3;return;}
        (h.spr=h.spr||{})[k]={t:0,done:0,a:rnd(R)*TAU,o:o};
        h.cd[k]=cd;break;
      case "wave":
        e=nearest(R,h.x,h.y,10);if(!e){h.cd[k]=.3;return;}
        var wa=Math.atan2(e.y-h.y,e.x-h.x),px=-Math.sin(wa),py=Math.cos(wa);
        for(n=0;n<o.n;n++){var sx_=(n-(o.n-1)/2)*1.15;shoot(R,{x:h.x+px*sx_,y:h.y+py*sx_},s,k,o,Math.cos(wa),Math.sin(wa),{pierce:99,wave:1});}
        h.cd[k]=cd;break;
      case "bounce":
        if(!R.E.length){h.cd[k]=.3;return;}
        for(n=0;n<o.n;n++){e=nearest(R,h.x,h.y,12);var ab=(e?Math.atan2(e.y-h.y,e.x-h.x):rnd(R)*TAU)+(n-(o.n-1)/2)*.6;shoot(R,h,s,k,o,Math.cos(ab),Math.sin(ab),{pierce:99,bn:o.bn});}
        h.cd[k]=cd;break;
      case "roots":
        if(!R.E.length){h.cd[k]=.3;return;}
        var c2=R.E.filter(function(x){return Math.abs(x.x-h.x)<10&&Math.abs(x.y-h.y)<8;});if(!c2.length){h.cd[k]=.3;return;}
        for(n=0;n<o.n;n++){q=c2[Math.floor(rnd(R)*c2.length)];R.Z.push({x:q.x,y:q.y,r:o.r,dps:o.dps,life:o.life,max:o.life,tick:0,s:s,sp:k,o:{frz:o.frz,pois:o.pois}});}
        h.cd[k]=cd;break;
    }
    if(cd>.05&&h.cd[k]>=cd*.99){R.ev.push({k:"cast",s:s,sp:k});if(o.windHeal&&cd>.5)healNear(R,h,4.5,o.windHeal);}
  });
}

/* 적이 가장 많이 모인 자리(둘레 maxd 안 적 몇 마리를 견줘 봄) */
function densest(R,x,y,maxd){var c=R.E.filter(function(e){return e.hp>0&&Math.abs(e.x-x)<maxd&&Math.abs(e.y-y)<maxd*.8;});if(!c.length)return null;
  var best=c[0],bn=-1;for(var i=0;i<Math.min(16,c.length);i++){var q=c[Math.floor(rnd(R)*c.length)],nn=0;for(var j=0;j<c.length;j++)if(Math.abs(c[j].x-q.x)<2.6&&Math.abs(c[j].y-q.y)<2.6)nn++;if(nn>bn){bn=nn;best=q;}}
  return {x:best.x,y:best.y};}
/* 광선 길이: 지형 벽(담·울타리·바위 등)이나 맵 끝까지. 물은 넘어감 */
function rayLen(map,x,y,a,max){var c=Math.cos(a),s=Math.sin(a),H=MAPHALF;
  for(var d=.5;d<max;d+=.4){var px=x+c*d,py=y+s*d;if(Math.abs(px)>H||Math.abs(py)>H)return d;var A=trNear(map,px,py);
    for(var i=0;i<A.length;i++)if(TRK[A[i].k].fx==="wall"&&trIn(A[i],px,py,0))return d;}
  return max;}
/* 선분(광선) 둘레 w 안 적 */
function nearSeg(R,x,y,a,len,w,f){var c=Math.cos(a),s=Math.sin(a);R.E.forEach(function(e){if(e.hp<=0)return;var dx=e.x-x,dy=e.y-y,u=dx*c+dy*s;if(u<0||u>len)return;var v=Math.abs(-dx*s+dy*c);if(v<w+e.r)f(e);});}
/* 광선·숨결 움직이기 */
function beamStep(R,dt){
  for(var i=R.BM.length-1;i>=0;i--){var b=R.BM[i],h=R.H[b.s];b.life-=dt;
    if(b.life<=0||!h||h.down||h.gone){R.BM.splice(i,1);continue;}
    b.x=h.x;b.y=h.y;var o=b.o;
    if(o.sweep)b.a+=o.sweep*dt;
    else{var e=nearest(R,h.x,h.y,b.cone?o.rng+2:14);if(e){var ta=Math.atan2(e.y-h.y,e.x-h.x)+(b.off||0),da=Math.atan2(Math.sin(ta-b.a),Math.cos(ta-b.a)),tr=(o.turn||2.5)*dt;b.a+=Math.max(-tr,Math.min(tr,da));}}
    if(!b.cone){b.lt-=dt;if(b.lt<=0){b.lt=.1;b.len=rayLen(R.map,b.x,b.y,b.a,130);}}
    b.tick-=dt;if(b.tick>0)continue;b.tick=.15;
    var dmg=o.dps*.15;
    if(b.cone){near(R,b.x,b.y,o.rng,function(e){var a=Math.atan2(e.y-b.y,e.x-b.x),d=Math.abs(Math.atan2(Math.sin(a-b.a),Math.cos(a-b.a)));if(d<=o.ang){hurt(R,e,dmg,b.s,0,0);status(R,e,o,b.s);}});}
    else nearSeg(R,b.x,b.y,b.a,b.len,b.w,function(e){hurt(R,e,dmg,b.s,0,0);status(R,e,o,b.s);});
  }
}
/* 나선 탄막: 정해진 시간 동안 조금씩 쏨 */
function spiralStep(R,dt){R.H.forEach(function(h,s){if(!h.spr)return;Object.keys(h.spr).forEach(function(k){var q=h.spr[k],o=q.o;q.t+=dt;
  var want=Math.min(o.n,Math.floor(q.t/o.dur*o.n)),arms=o.arms||1;
  while(q.done<want){var a=q.a+q.done*(TAU/o.n)*2.2;for(var m=0;m<arms;m++){var aa=a+m*TAU/arms;shoot(R,h,s,k,o,Math.cos(aa),Math.sin(aa));}q.done++;}
  if(q.done>=o.n||h.down||h.gone)delete h.spr[k];});});}
/* 블랙홀·마법 탑·지뢰 */
function zoneSpecial(R,z,dt){var o=z.q||z.o;
  if(z.z==="vortex"){near(R,z.x,z.y,z.pr,function(e){if(FOE[e.k].boss)return;var dx=z.x-e.x,dy=z.y-e.y,d=Math.hypot(dx,dy)||1;if(d<.3)return;var p=Math.min(d,o.pull*dt*(1+1.5*(1-d/z.pr)));e.x+=dx/d*p;e.y+=dy/d*p;});
    if(z.life<=dt&&o.end){boom(R,z.x,z.y,o.er,{dmg:o.end*spellMul(R.H[z.s],z.sp),frz:o.efrz,mark:o.mark},z.s,1.5);R.ev.push({k:"impact",x:z.x,y:z.y,r:o.er,sp:z.sp});}}
  else if(z.z==="tower"){z.tick-=dt;if(z.tick>0)return true;z.tick=o.int;var e=nearest(R,z.x,z.y,o.rng);if(!e)return true;var m=1,a=Math.atan2(e.y-z.y,e.x-z.x);
    if(o.beam){var ln=Math.min(o.rng+2,rayLen(R.map,z.x,z.y,a,o.rng+2));nearSeg(R,z.x,z.y,a,ln,o.w,function(q){hurt(R,q,o.dmg*m,z.s,0,0);status(R,q,o,z.s);});R.ev.push({k:"zap",x:r1(z.x),y:r1(z.y),a:Math.round(a*100)/100,l:r1(ln),sp:z.sp});}
    else shoot(R,z,z.s,z.sp,{sp:o.sp||13,dmg:o.dmg*m,pierce:1,life:1,slow:o.slow,st:o.st,burn:o.burn},e.x-z.x,e.y-z.y);
    return true;}
  else if(z.z==="mine"){z.tick-=dt;if(z.tick>0)return true;var hit=false;near(R,z.x,z.y,.9,function(){hit=true;});
    if(hit){boom(R,z.x,z.y,o.r,{dmg:o.dmg,burn:o.burn,pois:o.pois},z.s,1.2);R.ev.push({k:"impact",x:z.x,y:z.y,r:o.r,sp:z.sp});z.life=0;}
    return true;}
  return false;}
function healNear(R,h,r,v){R.H.forEach(function(o){if(o.down||o.gone)return;if(o===h||Math.hypot(o.x-h.x,o.y-h.y)<r)o.hp=Math.min(o.mhp,o.hp+v);});}
function chain(R,x0,y0,e,o,s,jumps,k){
  var pts=[[r1(x0),r1(y0)]],seen={},cur=e;
  for(var j=0;j<=jumps&&cur;j++){
    seen[cur.id]=1;pts.push([r1(cur.x),r1(cur.y)]);hurt(R,cur,o.dmg,s,0,0);status(R,cur,{mark:o.mark,burn:o.burn,slow:o.slow,st:o.st},s);
    var nx=null,bd=(o.range||4)*(o.range||4);R.E.forEach(function(q){if(q.hp<=0||seen[q.id])return;var d=(q.x-cur.x)*(q.x-cur.x)+(q.y-cur.y)*(q.y-cur.y);if(d<bd){bd=d;nx=q;}});cur=nx;
  }
  R.ev.push({k:"line",pts:pts,sp:k});
}
function r1(v){return Math.round(v*10)/10;}
function moveShots(R,dt){
  for(var i=R.B.length-1;i>=0;i--){
    var b=R.B[i],h=R.H[b.s];b.life-=dt;
    if(b.home){var tg=b.tg&&b.tg.hp>0?b.tg:(b.tg=nearest(R,b.x,b.y,9));
      if(tg){var ax=tg.x-b.x,ay=tg.y-b.y,al=Math.hypot(ax,ay)||1;b.vx+=(ax/al*b.o.sp-b.vx)*Math.min(1,dt*5);b.vy+=(ay/al*b.o.sp-b.vy)*Math.min(1,dt*5);}}
    else if(b.ret&&h&&b.life<b.max/2){var rx=h.x-b.x,ry=h.y-b.y,rl=Math.hypot(rx,ry)||1;b.vx=rx/rl*b.o.sp*1.1;b.vy=ry/rl*b.o.sp*1.1;if(rl<.5)b.life=0;}
    else if(b.wander){var wa=Math.atan2(b.vy,b.vx)+(rnd(R)-.5)*dt*5,tg2=nearest(R,b.x,b.y,6);if(tg2){var ta=Math.atan2(tg2.y-b.y,tg2.x-b.x);wa+=Math.sin(ta-wa)*dt*1.5;}b.vx=Math.cos(wa)*b.o.sp;b.vy=Math.sin(wa)*b.o.sp;
      if(b.o.pull)near(R,b.x,b.y,b.o.size*1.2,function(e){if(FOE[e.k].boss)return;var dx=b.x-e.x,dy=b.y-e.y,d=Math.hypot(dx,dy)||1;e.x+=dx/d*b.o.pull*dt;e.y+=dy/d*b.o.pull*dt;});}
    b.x+=b.vx*dt;b.y+=b.vy*dt;
    if(b.bn){var bo={x:b.x,y:b.y};var bh=terrPush(R.map,bo,.25*b.size)||wallPush(R.PL,bo,.25*b.size);   /* 튕기는 구슬: 지형 벽·건물 벽·맵 끝에서 튕김 */
      var nx_=0,ny_=0;if(bh){nx_=bo.x-b.x;ny_=bo.y-b.y;var nl=Math.hypot(nx_,ny_)||1;nx_/=nl;ny_/=nl;b.x=bo.x;b.y=bo.y;}
      var HM=MAPHALF-.5;if(Math.abs(b.x)>HM){nx_=b.x>0?-1:1;ny_=0;b.x=Math.max(-HM,Math.min(HM,b.x));bh=true;}if(Math.abs(b.y)>HM){ny_=b.y>0?-1:1;nx_=0;b.y=Math.max(-HM,Math.min(HM,b.y));bh=true;}
      if(bh){var dv=b.vx*nx_+b.vy*ny_;if(dv<0){b.vx-=2*dv*nx_;b.vy-=2*dv*ny_;b.bn--;R.ev.push({k:"hit",x:b.x,y:b.y});}if(b.bn<=0)b.life=0;}}
    var multi=b.pierce>=99,rr=.25*b.size;
    if(multi){near(R,b.x,b.y,rr,function(e){var last=e.oh["b"+b.id]||-9;if(R.t-last>=(b.o.hit||.4)){e.oh["b"+b.id]=R.t;var kq=b.o.kbm?.08*b.o.kbm:.03;hurt(R,e,b.dmg,b.s,b.vx*kq,b.vy*kq);status(R,e,b.o,b.s);}});}
    else{
      if(R.ff&&b.life<b.max-.12&&ffHit(R,b.x,b.y,rr,b.s,b.dmg)){b.life=0;}
      var hitOne=null;near(R,b.x,b.y,rr,function(e){if(!hitOne&&!b.hit[e.id])hitOne=e;});
      if(hitOne){b.hit[hitOne.id]=1;var bl=Math.hypot(b.vx,b.vy)||1;hurt(R,hitOne,b.dmg,b.s,b.vx/bl*.6,b.vy/bl*.6);status(R,hitOne,b.o,b.s);R.ev.push({k:"hit",x:b.x,y:b.y,sp:b.k});b.pierce--;
        if(b.o.boom){boom(R,b.x,b.y,b.o.boom,{dmg:b.dmg*.6,burn:b.o.burn},b.s,0);R.ev.push({k:"pop",x:b.x,y:b.y,r:b.o.boom,sp:b.k});}
        if(b.o.spore){var sp=b.o.spore;R.Z.push({x:b.x,y:b.y,r:sp.r,dps:sp.dps*spellMul(R.H[b.s],b.k),life:sp.life,max:sp.life,tick:0,s:b.s,sp:b.k,o:{pois:sp.pois}});}
        if(b.o.split){for(var sq=0;sq<b.o.split;sq++){var sa=sq/b.o.split*TAU+R.t;shoot(R,b,b.s,b.k,{sp:9,dmg:b.o.sdmg,pierce:1,life:.55,burn:b.o.burn},Math.cos(sa),Math.sin(sa),{shard:1,size:.6,hit:{}}).hit[hitOne.id]=1;}}
        if(b.o.chain)chain(R,b.x,b.y,hitOne,{dmg:b.dmg*.6,mark:b.o.mark,range:3.5},b.s,b.o.chain,b.k);}
    }
    if(b.life<=0||b.pierce<=0)R.B.splice(i,1);
  }
}

/* ── 레벨 업 카드 ──
   조합 카드(c:레시피 번호)가 가능하면 맨 앞에 하나 넣습니다. 그다음 새 마법·마법 올리기·도구 */
/* 재료가 되려면 필요한 레벨: 재료 등급마다 다름(높은 등급일수록 낮음). 슈크림은 1 낮음 */
var MIXLV=[3,2,1,1,1,1,1,1,1,1],LEARN=[1,2,3,3,3];
function mixLv(h,k){return Math.max(1,Math.min(MIXLV[SP[k].tier],MAXLV[SP[k].tier])-(cat(h).combo?1:0));}
/* 새로 배우는 마법의 시작 레벨: 라운드가 뒤로 갈수록 높음 */
function learnLv(R){return LEARN[Math.max(0,Math.min(4,Math.floor(R.t/(R.end/5))))];}
/* 조합하면 새 마법 카드를 한 번 더 고름(라운드 마법과 같은 카드) */
function bonusPick(h){h.spq=(h.spq||0)+1;h.pend++;}
/* 언제든 조합(레벨 업을 기다리지 않음). 재료 둘이 사라지고 상위 마법 하나 */
function combine(R,s,ri){
  var h=R.H[s],r=RC[ri];if(!h||!r||h.down||h.gone)return false;if(combos(h).indexOf("c:"+ri)<0)return false;
  delete h.W[r.a];delete h.W[r.b];h.W[r.o]=1;h.made.push(+ri);R.ev.push({k:"combo",s:s,r:+ri,o:r.o,hid:r.hid?1:0});
  bonusPick(h);h.offer=offer(R,h);
  return true;
}
/* 재료는 둘 다 있는데 레벨이 모자란 조합: [번호, 모자란 재료 키들] */
function nearCombos(h){
  var out=[];
  RC.forEach(function(r,i){if(!h.W[r.a]||!h.W[r.b])return;var na=mixLv(h,r.a),nb=mixLv(h,r.b);
    if(h.W[r.a]<na||h.W[r.b]<nb)out.push([i,na,nb]);});
  return out;
}
function combos(h){
  var out=[];
  RC.forEach(function(r,i){
    if((h.W[r.a]||0)>=mixLv(h,r.a)&&(h.W[r.b]||0)>=mixLv(h,r.b))out.push("c:"+i);
  });
  return out;
}
/* 길잡이 카드: 가진 마법 가운데 등급이 가장 높은 것의 다음 조합에 아직 모자란 재료(일반·역할 마법).
   이미 만든 중간 재료는 건너뜀. 숨은 조합은 다른 길이 없을 때만 */
function isFull(h){return Object.keys(h.W).length>=(cat(h).slots||MAXW);}
function canLearn(k,h){return !h.W[k]&&!SP[k].base&&!SP[k].hid&&(SP[k].tier===0||!!SP[k].role&&SP[k].tier===1);}
var SWAPP=.85,MADE={};RC.forEach(function(r){(MADE[r.o]=MADE[r.o]||[]).push(r);});
function lack(k,h,out,d){
  if(h.W[k]||d>12)return;
  if(!MADE[k]){if(canLearn(k,h)&&out.indexOf(k)<0)out.push(k);return;}
  var r=MADE[k][0];lack(r.a,h,out,d+1);lack(r.b,h,out,d+1);
}
function guide(h){
  var top=-1,out=[];Object.keys(h.W).forEach(function(k){top=Math.max(top,SP[k].tier);});
  for(var hid=0;hid<2&&!out.length;hid++)RC.forEach(function(r){if(!hid===!!r.hid)return;
    [[r.a,r.b],[r.b,r.a]].forEach(function(p){if(h.W[p[0]]&&SP[p[0]].tier===top)lack(p[1],h,out,0);});});
  return out;
}
/* 새 마법 카드 한 장: 열에 여덟아홉은 길잡이, 나머지는 아무 새 마법. 칸이 꽉 찼으면 '바꾸기' 카드가 됨 */
function newCard(R,h){
  var g=guide(h),a=g.length&&rnd(R)<SWAPP?g:Object.keys(SP).filter(function(k){return canLearn(k,h);});
  return a.length?"w:"+a[Math.floor(rnd(R)*a.length)]:"";
}
/* 이 카드를 고르면 마법 하나를 내놓아야 하는가 */
function needDrop(id,h){return !!h&&id.slice(0,2)==="w:"&&!h.W[id.slice(2)]&&isFull(h);}
/* 라운드 마법 고르기: 칸이 남으면 새 마법 위주, 칸이 다 찼으면 가진 마법 올리기·조합 */
function spellOffer(R,h,ncard){
  var nw=Object.keys(h.W).length,MW=cat(h).slots||MAXW,nu=[],upg=[],out=[],cb=combos(h);
  if(nw<MW)Object.keys(SP).forEach(function(k){if((SP[k].role?!SP[k].hid&&SP[k].tier===1:SP[k].tier===0&&!SP[k].base)&&!h.W[k])nu.push("w:"+k);});
  Object.keys(h.W).forEach(function(k){if(h.W[k]<MAXLV[SP[k].tier])upg.push("w:"+k);});
  if(cb.length)out.push(cb[Math.floor(rnd(R)*cb.length)]);
  var sw=newCard(R,h);if(sw&&out.length<ncard){out.push(sw);nu=nu.filter(function(x){return x!==sw;});}
  var src=nu.length?nu:upg;
  while(out.length<ncard&&src.length)out.push(src.splice(Math.floor(rnd(R)*src.length),1)[0]);
  while(out.length<ncard&&upg.length){var u=upg.splice(Math.floor(rnd(R)*upg.length),1)[0];if(out.indexOf(u)<0)out.push(u);}
  for(var z=0;z<40&&out.length&&out.length<ncard-1;z++){var sw2=newCard(R,h);if(!sw2)break;if(out.indexOf(sw2)<0)out.push(sw2);}
  if(out.length&&out.length<ncard)out.push("x:heal");
  return out;
}
function offer(R,h){
  var pool=[],nw=Object.keys(h.W).length,MW=cat(h).slots||MAXW,np=Object.keys(h.Ps).length,ncard=cat(h).cards||3;
  if(h.spq>0){var sp=spellOffer(R,h,ncard);if(sp.length)return sp;}
  Object.keys(h.W).forEach(function(k){if(h.W[k]<MAXLV[SP[k].tier])pool.push("w:"+k);});
  if(nw<MW)Object.keys(SP).forEach(function(k){if((SP[k].role?!SP[k].hid&&SP[k].tier===1:SP[k].tier===0&&!SP[k].base)&&!h.W[k])pool.push("w:"+k);});
  Object.keys(PASS).forEach(function(k){var l=h.Ps[k]||0;if(l?l<PASS[k].max:np<MAXPS)pool.push("p:"+k);});
  var out=[],cb=combos(h);
  if(cb.length)out.push(cb[Math.floor(rnd(R)*cb.length)]);
  var sw=isFull(h)||rnd(R)<.5?newCard(R,h):"";if(sw&&out.length<ncard){out.push(sw);pool=pool.filter(function(x){return x!==sw;});}
  /* 가진 마법 올리기를 조금 더 자주 */
  while(out.length<ncard&&pool.length){
    var i=Math.floor(rnd(R)*pool.length);
    if(pool[i].slice(0,2)==="w:"&&!h.W[pool[i].slice(2)]&&rnd(R)<.35&&pool.some(function(x){return x.slice(0,2)==="w:"&&h.W[x.slice(2)];}))continue;
    out.push(pool.splice(i,1)[0]);
  }
  /* 올릴 것이 없으면 새 마법(바꾸기) 카드로 채우고, 바꾸기 싫을 때를 위해 한 장만 호박 파이 */
  for(var z=0;z<40&&out.length<ncard-1;z++){var sw2=newCard(R,h);if(!sw2)break;if(out.indexOf(sw2)<0)out.push(sw2);}
  while(out.length<ncard)out.push(out.indexOf("x:heal")<0?"x:heal":"x:gold");
  return out;
}
function pick(R,s,id,drop){
  var h=R.H[s];if(!h||!h.offer||h.offer.indexOf(id)<0)return false;
  var p=id.split(":");
  if(needDrop(id,h)){if(typeof drop!=="string"||!Object.prototype.hasOwnProperty.call(h.W,drop))return false;delete h.W[drop];R.ev.push({k:"swap",s:s,a:drop,b:p[1]});}
  if(p[0]==="w")h.W[p[1]]=h.W[p[1]]?h.W[p[1]]+1:learnLv(R);
  else if(p[0]==="c"){var r=RC[+p[1]];if(!r||!h.W[r.a]||!h.W[r.b])return false;delete h.W[r.a];delete h.W[r.b];h.W[r.o]=1;h.made.push(+p[1]);R.ev.push({k:"combo",s:s,r:+p[1],o:r.o,hid:r.hid?1:0});}
  else if(p[0]==="p"){h.Ps[p[1]]=(h.Ps[p[1]]||0)+1;if(p[1]==="vigor"){h.mhp+=20;h.hp+=20;}}
  else if(p[1]==="heal")h.hp=Math.min(h.mhp,h.hp+h.mhp*.3);
  else if(p[1]==="gold")h.bonus=(h.bonus||0)+25;
  if(h.spq>0)h.spq--;
  h.pend--;if(p[0]==="c")bonusPick(h);h.offer=h.pend>0?offer(R,h):null;
  return true;
}
function cardInfo(id,h,nl){
  var p=id.split(":");
  var cc=h?cat(h):null;
  if(p[0]==="c"){var r=RC[+p[1]],o=SP[r.o];return {kind:"c",aff:cc&&isAff(cc,r.o)?AFF[cc.af].n:"",fit:cc&&roleFit(cc,r.o),hid:!!r.hid,n:o.n,d:SP[r.a].n+" + "+SP[r.b].n+" → "+o.d,tier:o.tier,key:r.o,el:o.el,lv:1,isNew:true};}
  if(p[0]==="w"){var S=SP[p[1]],cur=h?h.W[p[1]]||0:0;return {kind:"w",aff:cc&&isAff(cc,p[1])?AFF[cc.af].n:"",fit:cc&&roleFit(cc,p[1]),n:S.n,d:cur?lvNote(p[1],cur+1)||S.d:S.d,tier:S.tier,key:p[1],el:S.el,lv:cur?cur+1:nl||1,max:MAXLV[S.tier],isNew:!cur};}
  if(p[0]==="p"){var P=PASS[p[1]],c2=h?h.Ps[p[1]]||0:0;return {kind:"p",n:P.n,d:P.d,key:p[1],lv:c2+1,max:P.max,isNew:!c2};}
  return p[1]==="heal"?{kind:"x",key:"heal",n:"호박 파이",d:"체력 30% 회복",lv:0}:{kind:"x",key:"gold",n:"사탕 주머니",d:"점수 +25",lv:0};
}
/* 봇 견습생: 적 무리에서 떨어지고 사탕 쪽으로, 동료 곁으로 */
function botMove(R,h){
  var ax=0,ay=0;
  var rl=cat(h).role,close=rl==="melee"||rl==="tank",rr=close?(h.hp<h.mhp*.35?16:5):36;
  R.E.forEach(function(e){var dx=h.x-e.x,dy=h.y-e.y,d2=dx*dx+dy*dy;if(d2<rr){var w=1/(d2+.3);ax+=dx*w;ay+=dy*w;}});
  if(close&&h.hp>h.mhp*.35){var ne=nearest(R,h.x,h.y,9);if(ne){var nd=Math.hypot(ne.x-h.x,ne.y-h.y)||1;if(nd>1.6){ax+=(ne.x-h.x)/nd*.8;ay+=(ne.y-h.y)/nd*.8;}}}
  var g=null,bd=196;R.X.forEach(function(x){var d=(x.x-h.x)*(x.x-h.x)+(x.y-h.y)*(x.y-h.y);if(d<bd){bd=d;g=x;}});
  if(g){var gd=Math.sqrt(bd)||1;ax+=(g.x-h.x)/gd*1.1;ay+=(g.y-h.y)/gd*1.1;}
  R.EB.forEach(function(q){var tx=q.k==="bomb"?q.tx:q.x,ty=q.k==="bomb"?q.ty:q.y,dx=h.x-tx,dy=h.y-ty,d2=dx*dx+dy*dy,rr=q.k==="bomb"?4.5:2.5;if(d2<rr*rr){var w=3/(d2+.4);ax+=dx*w;ay+=dy*w;}});
  var down=R.H.filter(function(o){return o.down&&!o.gone;})[0];
  if(down){var dd=Math.hypot(down.x-h.x,down.y-h.y)||1;ax+=(down.x-h.x)/dd*1.2;ay+=(down.y-h.y)/dd*1.2;}
  var mates=R.H.filter(function(o){return o!==h&&!o.gone&&!o.down&&!o.bot;});
  if(mates.length){var cx=0,cy=0;mates.forEach(function(o){cx+=o.x;cy+=o.y;});cx/=mates.length;cy/=mates.length;var md=Math.hypot(cx-h.x,cy-h.y);if(md>5){ax+=(cx-h.x)/md*(md-5)*.3;ay+=(cy-h.y)/md*(md-5)*.3;}}
  var em=MAPHALF-8;if(h.x>em)ax-=(h.x-em)*.5;if(h.x<-em)ax+=(-em-h.x)*.5;if(h.y>em)ay-=(h.y-em)*.5;if(h.y<-em)ay+=(-em-h.y)*.5;
  var l=Math.hypot(ax,ay);
  if(l<.05){var t=R.t*.4+R.H.indexOf(h);ax=Math.cos(t);ay=Math.sin(t);l=1;}
  /* 방향을 부드럽게(매 걸음 홱홱 돌지 않게) */
  h.bvx=(h.bvx||0)*.86+ax/l*.14;h.bvy=(h.bvy||0)*.86+ay/l*.14;
  var bl=Math.hypot(h.bvx,h.bvy);
  if(bl<.25){h.mx=0;h.my=0;}else{h.mx=h.bvx/bl*Math.min(1,bl*1.4);h.my=h.bvy/bl*Math.min(1,bl*1.4);}
}
/* 봇의 카드 고르기: 조합 > 가진 마법 올리기 > 새 마법 > 나머지 */
function botPick(R,s){
  var h=R.H[s];if(!h||!h.offer)return;
  /* 봇은 바꾸기 카드를 고르지 않음 */
  var o=h.offer.filter(function(x){return !needDrop(x,h);}),c=o.filter(function(x){return x[0]==="c";})[0]||o.filter(function(x){return x[0]==="w"&&h.W[x.slice(2)];})[0]||o.filter(function(x){return x[0]==="w";})[0]||o[0];
  pick(R,s,c);
}
function score(R,s){var h=R.H[s];return Math.round(h.kills+Math.min(R.t,R.end)/2+R.tlv*10+(R.win?200:0)+(R.bossDown?300:0)+(h.bonus||0)+h.made.length*20);}
function ranking(R){
  var a=R.H.map(function(h,s){return {s:s,sc:score(R,s)};}).sort(function(x,y){return y.sc-x.sc;});
  a.forEach(function(r,i){r.rank=i&&a[i-1].sc===r.sc?a[i-1].rank:i+1;});return a;
}
/* 화면용: 별 구슬 자리 */
function orbs(R){
  var o=[];R.H.forEach(function(h){if(h.down||h.gone)return;Object.keys(h.W).forEach(function(k){var S=SP[k];if(S.t!=="orbit")return;var v=spellOpt(h,k,h.W[k]),a0=R.t*v.w;for(var i=0;i<v.n;i++){var a=a0+i/v.n*TAU;o.push([h.x+Math.cos(a)*v.r,h.y+Math.sin(a)*v.r,k]);}});});
  return o;
}
/* 화면용: 둘레 장판(불 망토·눈보라 등) */
function auras(R){var o=[];R.H.forEach(function(h,s){if(h.down||h.gone)return;Object.keys(h.W).forEach(function(k){if(SP[k].t==="aura")o.push({s:s,x:h.x,y:h.y,r:spellOpt(h,k,h.W[k]).r,sp:k});});});return o;}
function spellColor(k){var S=SP[k];return S?EL[S.el[0]].c:"#ffffff";}
window.SV={lvNote:lvNote,lvSteps:lvSteps,LVG:LVG,deckH:deckH,terrBusy:terrBusy,places:places,placeSpots:placeSpots,landmark:landmark,MAPHALF:MAPHALF,clampMap:clampMap,wallPush:wallPush,RELIC:RELIC,PLACEK:PLACEK,MAXW:MAXW,ROLE:ROLE,EL:EL,TIER:TIER,SP:SP,RC:RC,MAXLV:MAXLV,PASS:PASS,FOE:FOE,MAPS:MAPS,CATS:CATS,DIFF:DIFF,HERO_R:HERO_R,
  WEAP:SP,  /* 예전 이름 */
  newRun:newRun,step:step,pick:pick,botPick:botPick,offer:offer,cardInfo:cardInfo,combos:combos,combine:combine,needDrop:needDrop,mixLv:mixLv,learnLv:learnLv,nearCombos:nearCombos,botMove:botMove,score:score,ranking:ranking,
  stat:stat,need:need,props:props,solid:solid,sepFrom:sepFrom,vortexHero:vortexHero,terrain:terrain,terrAll:function(m){return terrain0(m).L;},terrSpd:terrSpd,terrWet:terrWet,TRK:TRK,TRN:TRN,PCH:PCH,FFM:FFM,orbs:orbs,auras:auras,AFF:AFF,isAff:isAff,roleFit:roleFit,spellOpt:spellOpt,spellColor:spellColor,elCount:elCount,rankOf:rankOf,rankNeed:rankNeed};
})();
