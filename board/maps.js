/* 털뭉치 보더즈: 산(맵) 다섯 곳. 길은 "앞으로 간 거리 s, 길 가운데에서 오른쪽으로 u" 로 적고, 곡선을 따라 휘어 실제 자리로 바뀝니다.
   - 땅 높이 terr(s,u) 하나를 그림(view.js)과 규칙(engine.js)이 같이 씁니다. 그래서 보이는 대로 부딪힙니다.
   - 맵마다 장치가 겹치지 않습니다: 솔숲(와이어·강·반원통), 빙하(크레바스·얼음 동굴·얼음벽), 산골 마을(지붕·큰 북·눈덩이·등 고리),
     눈보라(눈사태·옆바람·출렁다리·눈처마), 화산 온천(간헐천·물수제비·기둥 바위·대나무 물길).
   단위 m. 곡률 k 는 +가 오른쪽으로 굽음, 내리막 g 는 1m 갈 때 내려가는 높이. */
(function(){
"use strict";
function sm(t){t=t<0?0:t>1?1:t;return t*t*(3-2*t);}
function key(a,s){   /* [[s,값],...] 사이를 부드럽게 */
  if(s<=a[0][0])return a[0][1];var n=a.length;if(s>=a[n-1][0])return a[n-1][1];
  var i=0,j=n-1;while(j-i>1){var m=(i+j)>>1;if(a[m][0]<=s)i=m;else j=m;}
  return a[i][1]+(a[j][1]-a[i][1])*sm((s-a[i][0])/(a[j][0]-a[i][0]));
}
function hs(x,y,z){var n=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(z|0,1274126177);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;}
function noise(x,y,sd){var i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);var a=hs(i,j,sd),b=hs(i+1,j,sd),c=hs(i,j+1,sd),d=hs(i+1,j+1,sd);return (a+(b-a)*f+(c-a)*g+(a-b-c+d)*f*g)*2-1;}
function rng(s){return function(){s=(s*16807)%2147483647;return s/2147483647;};}
var C={};

/* ───────── 맵 다섯 곳 ─────────
   feat t: kick 점프대 · rail 타는 것 · gap 끊긴 곳 · plat 올라탈 수 있는 것 · chan 샛길 · ob 부딪히는 것 · flake 눈꽃 줄 · 그 밖은 맵 전용 */
C.pine={n:"솔숲 스키장",sub:"햇살 드는 아침 스키장",d:1,len:2520,seed:11,
  k:[[0,0],[180,0],[260,.005],[440,.005],[520,-.0055],[680,-.0055],[760,0],[900,0],[960,.006],[1210,.006],[1290,0],[1500,0],[1570,-.0055],[1790,-.0055],[1870,.0045],[2080,.0045],[2170,0],[2520,0]],
  g:[[0,.3],[120,.24],[420,.26],[700,.25],[880,.2],[960,.27],[1230,.25],[1300,.22],[1480,.24],[1640,.27],[1900,.24],[2150,.3],[2330,.24],[2430,.14],[2520,.08]],
  w:[[0,15],[200,17],[700,20],[930,21],[1000,14],[1200,14],[1290,17],[1490,19],[1600,18],[1820,24],[2050,20],[2300,19],[2520,20]],
  side:[[0,1],[2520,1]],
  f:[
    {t:"gate",a:[[70,-5],[105,6],[140,-6],[175,6],[210,-4]]},
    {t:"flake",s:250,e:300,u:4},
    {t:"kick",s:318,u:-7,w:6,len:7,h:1.6,k:"snow"},{t:"rail",k:"rainbow",p:[[334,-7,1.5],[346,-7,1.5],[358,-7,2.4],[374,-7,1.2]]},
    {t:"ob",k:"pine2",s:356,u:9},{t:"ob",k:"snowman",s:392,u:-2},{t:"ob",k:"pine3",s:420,u:3},
    {t:"rail",k:"fence",p:[[500,14,1.05],[540,14.5,1.05],[590,15,1.05],[640,15.5,1.05]],lead:1},{t:"flake",s:470,e:498,u:13},
    {t:"rail",k:"fence",p:[[560,-14,1.05],[610,-14.5,1.05],[660,-15,1.05]],lead:1},
    {t:"ob",k:"pine1",s:575,u:-2},{t:"ob",k:"pine2",s:618,u:5},
    {t:"kick",s:752,u:0,w:13,len:10,h:2.6,k:"snow"},{t:"mound",s:792,u:0,rs:26,ru:13,h:2.2},{t:"flake",s:764,e:796,u:0,h:6},
    {t:"plat",k:"groomer",s:846,u:-10,l:6,w:4,h:2.6,ramp:9},
    /* 지름길: 리프트 와이어. 안쪽 골짜기를 줄 타고 건넘. 끝까지 못 가면 골짜기로 떨어짐 */
    {t:"chan",id:"wire",p:[[880,20,0],[925,34,0],[960,41,0],[1190,41,0],[1230,33,0],[1275,15,0]],w:6},
    {t:"sign",s:872,u:15,n:"와이어 지름길",r:1},{t:"flake",s:885,e:935,u:28,u2:37},
    {t:"kick",s:944,u:41,w:7,len:8,h:1.6,k:"wood"},
    {t:"gap",k:"ravine",s:962,e:1186,u0:30,u1:60,h:26},
    {t:"rail",k:"wire",p:[[952,41,2.9],[1000,41,4.4],[1070,41,3.6],[1140,41,4.2],[1194,41,2.2]],goal:500},
    {t:"ob",k:"pine2",s:1040,u:-4},{t:"ob",k:"pine1",s:1088,u:4},{t:"ob",k:"pine3",s:1130,u:-6},{t:"flake",s:1050,e:1100,u:-9},
    {t:"pipe",s:1300,e:1480,r:15,h:5.2},{t:"flake",s:1330,e:1350,u:-11},{t:"flake",s:1380,e:1400,u:11},{t:"flake",s:1430,e:1450,u:-11},
    /* 강: 속도를 붙여 뛰어야 건넘 */
    {t:"sign",s:1540,u:-15,n:"강! 속도를 붙여 점프"},{t:"kick",s:1640,u:0,w:36,len:11,h:2.6,k:"snow"},
    {t:"gap",k:"river",s:1652,e:1677,h:9},{t:"flake",s:1590,e:1636,u:0},
    {t:"plat",k:"chalet",s:1850,u:-12,l:12,w:9,h:4.4,ramp:15,h2:3.6},{t:"flake",s:1862,e:1884,u:-12,h:7},
    {t:"rail",k:"rainbow",p:[[1900,6,1.2],[1916,6,1.4],[1930,6,1.4],[1948,6,.9]],lead:1},
    {t:"ob",k:"snowman",s:1978,u:-4},{t:"ob",k:"pine2",s:2010,u:7},{t:"ob",k:"pine2",s:2042,u:-6},
    {t:"rail",k:"fence",p:[[2060,-13,1.05],[2110,-13,1.05],[2150,-13,1.05]],lead:1},
    {t:"flake",s:2170,e:2230,u:0},{t:"kick",s:2246,u:0,w:16,len:13,h:4,k:"snow"},{t:"flake",s:2268,e:2304,u:0,h:9},
    {t:"kick",s:2392,u:6,w:7,len:8,h:2,k:"snow"},{t:"rail",k:"rainbow",p:[[2404,-6,1.1],[2424,-6,1.1],[2440,-6,.8]],lead:1}
  ],
  sc:{k:["pine1","pine2","pine1","pine3"],n:.0135,near:5},deco:[["lifttower",905,49],["lifttower",1010,58],["lifttower",1120,58],["lifttower",1225,49],["chalet",36,-32,.6],["chalet",2470,-34,-.4],["snowman",2490,24],["groomer",1262,-26,.5]]};

C.glacier={n:"푸른 빙하",sub:"얼음 동굴과 갈라진 틈",d:2,len:2560,seed:23,
  k:[[0,0],[160,0],[240,-.005],[430,-.005],[520,.0045],[700,.0045],[780,-.004],[960,-.004],[1050,0],[1180,.003],[1420,-.003],[1500,0],[1570,.006],[1840,.006],[1930,-.004],[2110,-.004],[2200,0],[2560,0]],
  g:[[0,.32],[140,.25],[500,.26],[900,.27],[1060,.24],[1450,.26],[1560,.25],[1850,.26],[2160,.31],[2360,.23],[2470,.13],[2560,.08]],
  w:[[0,16],[300,20],[700,18],[1040,15],[1120,11],[1440,11],[1520,18],[1900,17],[2200,22],[2560,20]],
  side:[[0,.8],[2560,.9]],
  f:[
    {t:"ice",s:150,e:290},{t:"flake",s:120,e:170,u:-6},
    {t:"rail",k:"ridge",p:[[300,8,1],[330,9,1.7],[362,10,1.5],[392,9,1]],lead:1},
    {t:"ob",k:"spire2",s:346,u:-6},{t:"ob",k:"spire1",s:410,u:3},{t:"ob",k:"spire2",s:455,u:-9},
    {t:"kick",s:500,u:0,w:14,len:10,h:2.4,k:"ice"},{t:"gap",k:"crevasse",s:514,e:527,h:30},{t:"flake",s:506,e:532,u:0,h:6},
    /* 고래 뼈: 등뼈를 타거나 갈비 아래로 지나감 */
    {t:"kick",s:628,u:0,w:4,len:9,h:2.6,k:"ice"},{t:"rail",k:"bone",p:[[640,0,3.6],[652,0,6.6],[668,0,7.2],[684,0,6],[700,0,3.4]]},{t:"arch",k:"whale",s:670,u:0,l:46},
    {t:"ob",k:"spire1",s:742,u:-8},{t:"ob",k:"spire2",s:760,u:8},{t:"ice",s:790,e:900},{t:"flake",s:800,e:880,u:8,u2:-8},
    {t:"kick",s:926,u:-6,w:8,len:8,h:2.2,k:"ice"},{t:"kick",s:926,u:7,w:7,len:7,h:1.6,k:"ice"},{t:"gap",k:"crevasse",s:1000,e:1010,h:30},{t:"kick",s:986,u:0,w:30,len:9,h:1.7,k:"ice"},
    /* 얼음 동굴: 벽을 타고 도는 통로, 천장 고드름 */
    {t:"tube",s:1110,e:1450,r:12.5},{t:"icicle",a:[[1180,-3],[1215,4],[1250,0],[1288,-5],[1320,3],[1356,-1],[1392,5]]},{t:"flake",s:1150,e:1175,u:7},{t:"flake",s:1230,e:1255,u:-7},{t:"flake",s:1330,e:1350,u:7},{t:"kick",s:1408,u:0,w:6,len:7,h:1.4,k:"ice"},
    /* 지름길: 빠르게 부딪혀야 깨지는 얼음벽 */
    {t:"chan",id:"wall",p:[[1530,15,0],[1575,30,0],[1610,38,0],[1800,38,-1],[1850,28,0],[1895,12,0]],w:7},{t:"sign",s:1522,u:13,n:"얼음벽: 아주 빠르게!",r:1},
    {t:"smash",s:1600,u:36,w:16,need:25},{t:"flake",s:1540,e:1590,u:19,u2:33},{t:"rail",k:"ridge",p:[[1660,38,1],[1690,38,1.6],[1730,38,1]],lead:1},{t:"kick",s:1770,u:38,w:9,len:8,h:2,k:"ice"},
    {t:"ob",k:"spire2",s:1640,u:-5},{t:"ob",k:"spire1",s:1690,u:6},{t:"ob",k:"spire2",s:1740,u:-7},{t:"kick",s:1790,u:-4,w:9,len:9,h:2.2,k:"ice"},
    {t:"ice",s:1940,e:2080},{t:"rail",k:"ridge",p:[[1980,-9,1],[2020,-10,1.8],[2060,-9,1]],lead:1},{t:"ob",k:"igloo",s:2110,u:-12},
    {t:"flake",s:2140,e:2196,u:0},{t:"kick",s:2210,u:0,w:17,len:13,h:3.8,k:"ice"},{t:"gap",k:"crevasse",s:2227,e:2246,h:30},{t:"flake",s:2226,e:2256,u:0,h:9},
    {t:"kick",s:2400,u:-6,w:8,len:8,h:2,k:"ice"},{t:"rail",k:"ridge",p:[[2380,8,1],[2410,8,1.5],[2440,8,.9]],lead:1}
  ],
  sc:{k:["spire1","spire2","spire2"],n:.0125,near:9},deco:[["igloo",40,-28,.7],["igloo",56,30,-.5],["igloo",2480,30,-.9]]};

C.town={n:"달밤 산골 마을",sub:"등불 켜진 기와 지붕 위로",d:3,len:2480,seed:37,
  k:[[0,0],[150,0],[230,.0055],[420,.0055],[500,-.005],[690,-.005],[780,0],[930,.004],[1080,.004],[1150,-.006],[1430,-.006],[1510,0],[1640,.005],[1830,.005],[1910,-.0045],[2080,-.0045],[2170,0],[2480,0]],
  g:[[0,.29],[150,.24],[450,.26],[780,.22],[1000,.26],[1150,.25],[1440,.27],[1650,.24],[1900,.27],[2120,.29],[2300,.22],[2390,.13],[2480,.08]],
  w:[[0,14],[300,15],[600,14],[800,19],[1000,16],[1140,17],[1420,14],[1530,18],[1850,15],[2150,18],[2480,19]],
  side:[[0,.7],[2480,.7]],
  f:[
    {t:"flake",s:90,e:140,u:5},{t:"plat",k:"hanok",s:232,u:-9,l:12,w:8,h:4,ramp:14,h2:4,gable:1},{t:"plat",k:"hanok",s:250.5,u:-9.5,l:13,w:8,h:4,gable:1},{t:"flake",s:234,e:275,u:-9,h:5.6},
    {t:"rail",k:"hand",p:[[330,10,1],[352,10,1],[374,10.4,1],[398,10.8,1]],lead:1},{t:"ob",k:"stonelamp",s:320,u:2},{t:"ob",k:"stonelamp",s:410,u:-3},{t:"ob",k:"persim",s:452,u:4},
    {t:"hoop",s:482,u:0,h:6,r:3.2},{t:"kick",s:454,u:-1,w:7,len:8,h:2.2,k:"cart"},
    {t:"rail",k:"wallt",p:[[520,-11,1.2],[570,-11,1.2],[620,-11.5,1.2]],lead:1},{t:"ball",s:540,e:760,u:5,r:1.7,per:9,ph:0},{t:"ball",s:540,e:760,u:-3,r:1.4,per:9,ph:4.5},
    {t:"ob",k:"jang",s:600,u:0},{t:"ob",k:"jang",s:690,u:7},
    /* 장터: 큰 북을 밟으면 높이 튀어 오름 */
    {t:"drum",s:826,u:0,r:3.2,v:15},{t:"drum",s:826,u:-11,r:2.4,v:12},{t:"hoop",s:850,u:0,h:14,r:3.6},{t:"flake",s:836,e:872,u:0,h:12},{t:"ob",k:"stall",s:852,u:13},{t:"ob",k:"stall",s:884,u:-13},{t:"ob",k:"stall",s:916,u:12},
    {t:"plat",k:"hanok",s:960,u:8,l:13,w:9,h:4.4,ramp:15,h2:4.4,gable:1},{t:"kick",s:1040,u:-6,w:7,len:8,h:2,k:"cart"},{t:"hoop",s:1062,u:-6,h:5.4,r:3},
    /* 지름길: 지붕에서 지붕으로 이어지는 안쪽 길 */
    {t:"chan",id:"roof",p:[[1120,-14,0],[1160,-27,0],[1200,-35,-1.5],[1380,-35,-1.5],[1425,-26,0],[1465,-12,0]],w:7},{t:"sign",s:1112,u:-12,n:"지붕 샛길",r:-1},
    {t:"plat",k:"hanok",s:1212,u:-35,l:13,w:10,h:4.2,ramp:14,h2:4.2,gable:1},{t:"plat",k:"hanok",s:1231,u:-35,l:13,w:10,h:4.2,gable:1},{t:"plat",k:"hanok",s:1250,u:-35,l:13,w:10,h:4.2,gable:1},{t:"rail",k:"rope",p:[[1259,-35,4.9],[1300,-35,4.4],[1346,-35,2.6]]},{t:"flake",s:1205,e:1258,u:-35,h:6},
    {t:"rail",k:"hand",p:[[1230,8,1],[1270,8,1],[1310,8,1]],lead:1},{t:"ob",k:"stonelamp",s:1200,u:0},{t:"ob",k:"persim",s:1340,u:-3},{t:"ob",k:"jang",s:1385,u:5},
    {t:"ball",s:1540,e:1780,u:0,r:2,per:8,ph:1},{t:"ball",s:1540,e:1780,u:-8,r:1.5,per:8,ph:4},{t:"ball",s:1540,e:1780,u:8,r:1.5,per:8,ph:6.5},
    {t:"rail",k:"wallt",p:[[1600,12,1.2],[1660,12.5,1.2],[1710,12,1.2]],lead:1},{t:"kick",s:1800,u:0,w:9,len:9,h:2.4,k:"cart"},{t:"hoop",s:1826,u:0,h:7,r:3.2},
    {t:"plat",k:"hanok",s:1930,u:-8,l:13,w:9,h:4.2,ramp:14,h2:4.2,gable:1},{t:"plat",k:"hanok",s:1949,u:-8,l:13,w:9,h:4.2,gable:1},{t:"ob",k:"persim",s:1950,u:8},
    {t:"rail",k:"hand",p:[[2060,-9,1],[2090,-9,1],[2120,-9,1]],lead:1},
    {t:"flake",s:2150,e:2200,u:0},{t:"drum",s:2222,u:0,r:3.6,v:16},{t:"hoop",s:2250,u:0,h:15,r:3.8},{t:"flake",s:2232,e:2276,u:0,h:13},{t:"kick",s:2214,u:-11,w:7,len:9,h:2.6,k:"cart"},{t:"kick",s:2214,u:11,w:7,len:9,h:2.6,k:"cart"}
  ],
  sc:{k:["persim","stonelamp","hanok1","hanok2","hanok2","persim"],n:.011,near:7},deco:[["mill",745,-27,1.5],["hanok1",36,-27,1.3],["hanok1",60,28,-1.4],["stall",800,-26,1.5],["stall",820,27,-1.5],["hanok1",2440,-30,1.5],["hanok1",2450,31,-1.5]]};

C.storm={n:"눈보라 능선",sub:"뒤에서 눈사태가 쫓아온다",d:4,len:2620,seed:53,
  k:[[0,0],[140,0],[220,-.0055],[430,-.0055],[510,.005],[700,.005],[800,0],[960,-.003],[1120,.003],[1250,0],[1400,0],[1470,.006],[1750,.006],[1830,-.0045],[2050,-.0045],[2150,0],[2620,0]],
  g:[[0,.34],[140,.28],[480,.3],[760,.27],[820,.3],[1200,.33],[1330,.27],[1500,.28],[1800,.27],[2100,.34],[2340,.27],[2500,.14],[2620,.08]],
  w:[[0,14],[260,15],[600,14],[820,20],[1230,20],[1330,15],[1500,15],[1900,14],[2150,18],[2620,20]],
  side:[[0,1],[200,-1],[480,-1],[560,1],[800,1.2],[1240,1.2],[1300,-.5],[1420,-.5],[1500,1],[1900,-1],[2060,-1],[2140,1],[2620,1]],
  f:[
    {t:"kick",s:120,u:0,w:12,len:9,h:2,k:"rock"},{t:"wind",s:240,e:440,d:1,p:5},{t:"rail",k:"log",p:[[260,-6,.9],[276,-6,1.3],[292,-6,1.1]],lead:1},{t:"ob",k:"boulder1",s:316,u:3},{t:"ob",k:"cairn",s:352,u:-6},{t:"ob",k:"boulder1",s:398,u:6},
    {t:"cornice",s:470,h:5},{t:"flake",s:474,e:500,u:0,h:3},{t:"ob",k:"deadtree",s:560,u:-4},{t:"ob",k:"boulder1",s:590,u:6},{t:"rail",k:"log",p:[[620,4,.9],[640,3,1.4],[660,2,1]],lead:1},{t:"ob",k:"sled",s:690,u:-5},
    /* 눈사태: 들어서면 뒤에서 쫓아옴. 오두막 고개를 넘으면 벗어남 */
    {t:"aval",s:830,e:1240,v:21.5,gap:62},{t:"sign",s:806,u:-14,n:"눈사태! 달아나요"},{t:"flake",s:850,e:910,u:-7},{t:"ob",k:"boulder2",s:930,u:4},{t:"flake",s:950,e:1000,u:9},{t:"ob",k:"deadtree",s:1000,u:-3},{t:"kick",s:1030,u:7,w:8,len:9,h:2.4,k:"rock"},{t:"ob",k:"boulder1",s:1070,u:-8},{t:"rail",k:"log",p:[[1080,2,.9],[1100,1,1.6],[1122,0,1]],lead:1},{t:"ob",k:"boulder2",s:1160,u:-3},{t:"flake",s:1170,e:1230,u:8},
    /* 출렁다리: 가운데로 건너거나, 난간 밧줄을 타거나, 뛰어넘음 */
    {t:"gap",k:"gorge",s:1330,e:1378,h:40,br:3.2},{t:"kick",s:1318,u:-10,w:7,len:10,h:3.6,k:"rock"},{t:"rail",k:"brope",p:[[1329,3.3,1.3],[1342,3.3,.8],[1354,3.3,.7],[1366,3.3,.8],[1379,3.3,1.3]],lead:1},{t:"rail",k:"brope",p:[[1329,-3.3,1.3],[1342,-3.3,.8],[1354,-3.3,.7],[1366,-3.3,.8],[1379,-3.3,1.3]],lead:1},{t:"flake",s:1290,e:1326,u:0},
    /* 지름길: 절벽에 난 좁은 샛길. 한쪽이 낭떠러지 */
    {t:"chan",id:"ledge",p:[[1440,13,0],[1485,27,1],[1520,37,2],[1720,37,2],[1765,26,.5],[1805,11,0]],w:3.6},{t:"sign",s:1430,u:12,n:"벼랑 샛길: 좁아요",r:1},{t:"gap",k:"cliff",s:1520,e:1722,u0:42.5,u1:80,h:34},{t:"flake",s:1530,e:1600,u:37},{t:"kick",s:1640,u:37,w:7,len:7,h:1.4,k:"rock"},{t:"flake",s:1660,e:1710,u:37},
    {t:"ob",k:"boulder1",s:1540,u:-4},{t:"ob",k:"deadtree",s:1590,u:5},{t:"ob",k:"boulder2",s:1650,u:-6},{t:"rail",k:"log",p:[[1680,6,.9],[1700,6,1.4],[1720,6,1]],lead:1},
    {t:"wind",s:1850,e:2070,d:-1,p:6},{t:"ob",k:"cairn",s:1880,u:4},{t:"ob",k:"boulder1",s:1930,u:-4},{t:"kick",s:1966,u:4,w:8,len:9,h:2.2,k:"rock"},{t:"ob",k:"sled",s:2036,u:-3},
    {t:"cornice",s:2180,h:8},{t:"flake",s:2130,e:2176,u:0},{t:"flake",s:2186,e:2224,u:0,h:4},{t:"kick",s:2380,u:0,w:12,len:10,h:2.6,k:"rock"},{t:"rail",k:"log",p:[[2430,-7,.9],[2450,-7,1.3],[2468,-7,.9]],lead:1}
  ],
  sc:{k:["deadtree","boulder1","boulder2","deadtree","cairn"],n:.014,near:5},deco:[["station",40,-30,.8],["hut",1262,-26,.9],["hut",2540,30,-1],["station",2560,-34,.6]]};

C.onsen={n:"노을 화산 온천",sub:"김 나는 물 위를 스치며",d:3,len:2540,seed:71,
  k:[[0,0],[170,0],[250,.005],[430,.005],[520,-.0055],[720,-.0055],[800,0],[960,.0035],[1130,-.0035],[1240,0],[1310,-.006],[1600,-.006],[1690,.0045],[1890,.0045],[1980,-.003],[2110,0],[2540,0]],
  g:[[0,.31],[150,.25],[500,.27],[826,.23],[850,.03],[901,.03],[915,.22],[929,.03],[986,.03],[1010,.27],[1060,.27],[1300,.26],[1620,.26],[1776,.26],[1800,.03],[1851,.03],[1872,.27],[2000,.27],[2160,.31],[2340,.24],[2450,.13],[2540,.08]],
  w:[[0,15],[300,17],[700,16],[840,20],[1000,20],[1150,16],[1300,19],[1420,15],[1620,16],[1800,19],[2150,18],[2540,20]],
  side:[[0,.9],[2540,.9]],
  f:[
    {t:"flake",s:100,e:150,u:-4},{t:"rail",k:"bamboo",p:[[220,7,1],[246,7,1.8],[272,8,1.4],[300,8,1.9],[326,8,1]],lead:1},{t:"ob",k:"basalt1",s:290,u:-5},{t:"ob",k:"maple",s:340,u:-9},{t:"ob",k:"vent",s:384,u:2},
    {t:"geyser",s:470,u:-5,r:3,per:6,on:3.6,ph:0,v:17},{t:"geyser",s:470,u:6,r:3,per:6,on:3.6,ph:3,v:17},{t:"flake",s:480,e:516,u:-5,h:13},{t:"flake",s:480,e:516,u:6,h:13},
    /* 육각 기둥 바위: 계단처럼 건너뜀 */
    {t:"plat",k:"hex",s:600,u:-6,l:9,w:8,h:1.8,ramp:7,h2:1.8},{t:"plat",k:"hex",s:614,u:-6.4,l:9,w:8,h:2.6},{t:"plat",k:"hex",s:628,u:-6,l:10,w:8,h:3},{t:"flake",s:600,e:634,u:-6.4,h:4.6},{t:"ob",k:"basalt1",s:640,u:6},{t:"ob",k:"maple",s:700,u:4},
    /* 온천탕: 빠르면 물 위를 스치고, 느리면 빠져서 느려짐 */
    {t:"pool",s:850,e:900,u0:-15,u1:15},{t:"pool",s:930,e:985,u0:-15,u1:15},{t:"flake",s:800,e:846,u:0},{t:"sign",s:832,u:-16,n:"물수제비: 빠르게!"},{t:"kick",s:906,u:-8,w:8,len:8,h:2,k:"plank"},{t:"rail",k:"bamboo",p:[[912,10,1],[930,10,1.7],[956,10,1.7],[988,10,1]],lead:1},
    {t:"ob",k:"vent",s:1050,u:-4},{t:"ob",k:"basalt2",s:1100,u:6},{t:"kick",s:1140,u:-3,w:9,len:9,h:2.4,k:"plank"},{t:"ob",k:"maple",s:1200,u:-7},
    /* 지름길: 간헐천을 타고 올라야 닿는 위쪽 길 */
    {t:"chan",id:"upper",p:[[1348,-26,9],[1385,-36,9.5],[1560,-36,8],[1610,-26,5],[1655,-13,0]],w:7,cliff:1},{t:"sign",s:1290,u:-14,n:"간헐천 지름길",r:-1},{t:"geyser",s:1326,u:-13,r:4,per:4.4,on:3.2,ph:0,v:21,du:-7.5},{t:"flake",s:1300,e:1322,u:-13},{t:"flake",s:1400,e:1470,u:-36},{t:"rail",k:"bamboo",p:[[1480,-36,1],[1506,-36,1.8],[1534,-36,1]],lead:1},
    {t:"ob",k:"basalt1",s:1400,u:4},{t:"ob",k:"vent",s:1450,u:-4},{t:"ob",k:"basalt1",s:1500,u:6},{t:"kick",s:1540,u:0,w:8,len:8,h:2,k:"plank"},
    {t:"geyser",s:1720,u:0,r:3.2,per:5,on:3.2,ph:1,v:17},{t:"flake",s:1730,e:1768,u:0,h:13},{t:"pool",s:1800,e:1850,u0:-14,u1:14},{t:"ob",k:"basalt1",s:1880,u:-6},
    {t:"plat",k:"hex",s:1930,u:7,l:9,w:8,h:2,ramp:8,h2:2},{t:"plat",k:"hex",s:1944.5,u:7,l:10,w:8,h:2.8},{t:"rail",k:"bamboo",p:[[1952,7,3.3],[1984,7,2.4],[2014,7,1]]},{t:"ob",k:"maple",s:2050,u:-5},
    {t:"flake",s:2120,e:2170,u:0},{t:"geyser",s:2192,u:-9,r:3,per:5,on:3.4,ph:0,v:18},{t:"geyser",s:2192,u:9,r:3,per:5,on:3.4,ph:2.5,v:18},{t:"kick",s:2190,u:0,w:9,len:12,h:3.6,k:"plank"},{t:"flake",s:2210,e:2244,u:0,h:8},{t:"kick",s:2390,u:0,w:12,len:9,h:2.2,k:"plank"}
  ],
  sc:{k:["maple","basalt1","basalt2","maple","basalt1"],n:.017,near:5},deco:[["bath",868,-29,1.5],["bath",955,30,-1.5],["monkey",862,-19,1.4],["monkey",940,19.5,-1.5],["monkey",970,-19.5,1.6],["spout",884,20,-1.5],["bath",44,-29,1.2],["bath",2480,31,-1.3]]};

/* 물건 크기: [반지름, 높이] 부딪힘. 0 이면 지나감 */
var OB={pine1:[.75,9],pine2:[.6,7],pine3:[.6,4.4],snowman:[.8,2.2],spire1:[1.9,11],spire2:[2.6,6],igloo:[3,3.4],stonelamp:[.5,2.1],persim:[.5,6],jang:[1.7,1.5],stall:[2.4,3.8],boulder1:[2.2,3.6],boulder2:[3.4,6.4],deadtree:[.5,7],cairn:[.8,2.1],sled:[1.2,1.3],basalt1:[2.2,5.6],basalt2:[3.1,9.5],maple:[.6,7],vent:[1.5,1.3],hanok1:[6,6],hanok2:[4.6,5.4],chalet:[5,8],groomer:[2.6,3],station:[5,9],hut:[3.6,5],bath:[4.4,5],monkey:[.5,1],spout:[.7,1.5],mill:[3,7],lifttower:[.7,14]};

/* ───────── 빈 구간 채우기 ─────────
   손으로 놓은 장치 사이가 길게 비면 점프할 지형을 번갈아 놓음: 그 산의 점프대(작은 것) → 눈 둔덕 두 개(물결 타기) → 옆 둔덕.
   자리는 산마다 정해진 씨앗으로 계산(모두 같은 자리). 손으로 놓은 것과 18m 안으로는 겹치지 않음 */
var FILLK={pine:"snow",glacier:"ice",town:"cart",storm:"rock",onsen:"plank"};
function fill(id){
  var D=C[id];if(D._fill)return;D._fill=1;var R=rng(D.seed*131+5),busy=[],i,add=[];
  function b(a,e){busy.push([a-18,e+18]);}
  D.f.forEach(function(f){var t=f.t;if(t==="flake"||t==="sign"||t==="chan"||t==="ice"||t==="wind"||t==="aval")return;
    if(f.a){f.a.forEach(function(q){b(q[0],q[0]);});return;}
    if(f.p){b(f.p[0][0]-(f.lead||0),f.p[f.p.length-1][0]);return;}
    if(t==="ob"){busy.push([f.s-9,f.s+9]);return;}
    if(t==="plat"){b(f.s-f.l/2-(f.ramp||0),f.s+f.l/2);return;}
    if(t==="mound"){b(f.s-f.rs,f.s+f.rs);return;}
    if(t==="kick"){b(f.s,f.s+f.len+22);return;}
    if(f.s!=null)b(f.s,f.e!=null?f.e:f.s+(f.len||f.l||0));});
  busy.push([-1e9,170],[D.len-190,1e9]);busy.sort(function(x,y){return x[0]-y[0];});
  var free=[],end=-1e9;busy.forEach(function(q){if(q[0]-end>=46)free.push([end,q[0]]);if(q[1]>end)end=q[1];});
  var n=0;free.forEach(function(fr){var s=fr[0]+6;while(fr[1]-s>=40){var W=key(D.w,s+10),side=(n%2?1:-1)*(R()<.5?1:.55),u=side*Math.min(8,W*.36),k=n%3;
      if(k===0){var h=1.4+R()*.7;add.push({t:"kick",s:s+8,u:u,w:7,len:6.5,h:+h.toFixed(2),k:FILLK[id],auto:1},{t:"flake",s:s+20,e:s+32,u:u,h:3.2+h});s+=64;}
      else if(k===1&&fr[1]-s>=58){add.push({t:"mound",s:s+14,u:u*.5,rs:11,ru:11,h:1.5,auto:1},{t:"mound",s:s+38,u:u*.5,rs:11,ru:11,h:1.7,auto:1},{t:"flake",s:s+22,e:s+30,u:u*.5,h:4});s+=74;}
      else{add.push({t:"mound",s:s+14,u:-u*1.15,rs:13,ru:7,h:2.1,auto:1},{t:"flake",s:s+22,e:s+28,u:-u*1.15,h:4.4});s+=52;}
      n++;}});
  D.f=D.f.concat(add);D.auto=n;
}

/* ───────── 계산 ───────── */
var cache={};
function build(id){
  if(cache[id])return cache[id];fill(id);var D=C[id],L=D.len+120,n=L+1,M={id:id,D:D,n:D.n,len:D.len,L:L,X:new Float64Array(n+1),Z:new Float64Array(n+1),TH:new Float64Array(n+1),K:new Float64Array(n+1),Y:new Float64Array(n+1),W:new Float64Array(n+1),SD:new Float64Array(n+1),kick:[],rail:[],gap:[],plat:[],chan:[],ob:[],flake:[],mound:[],zone:[],dyn:[],sign:[],gate:[],hoop:[],deco:[],corn:[],smash:[],all:D.f};
  var i,x=0,z=0,th=0,y=0;
  for(i=0;i<=n;i++){var s=i,k=key(D.k,s);M.X[i]=x;M.Z[i]=z;M.TH[i]=th;M.K[i]=k;M.Y[i]=y;M.W[i]=key(D.w,s);M.SD[i]=key(D.side,s);var tm=th+k/2;x+=Math.sin(tm);z-=Math.cos(tm);th+=k;y-=s>D.len?.04:key(D.g,s);}
  D.f.forEach(function(f){var t=f.t;
    if(t==="kick")M.kick.push(f);else if(t==="gap")M.gap.push(f);else if(t==="chan")M.chan.push(f);else if(t==="mound")M.mound.push(f);else if(t==="cornice")M.corn.push(f);
    else if(t==="pipe"||t==="tube"||t==="ice"||t==="wind"||t==="aval"||t==="pool")M.zone.push(f);
  });
  M.chan.forEach(function(c){c.pu=c.p.map(function(q){return [q[0],q[1]];});c.ph=c.p.map(function(q){return [q[0],q[2]];});c.s=c.p[0][0];c.e=c.p[c.p.length-1][0];});
  M.terr=function(s,u){return terr(M,s,u);};
  M.gap.forEach(function(g){g.y0=terr0(M,g.s-.5,(g.u0==null?0:(g.u0+g.u1)/2));g.y1=terr0(M,g.e+.5,(g.u0==null?0:(g.u0+g.u1)/2));g.wy=Math.min(g.y0,g.y1)-g.h*.45;});
  D.f.forEach(function(f){var t=f.t;
    if(t==="plat"){f.s0=f.s-f.l/2;f.s1=f.s+f.l/2;f.y0=terr(M,f.s0,f.u)+f.h;f.y1=terr(M,f.s1,f.u)+(f.h2||f.h);M.plat.push(f);if(f.ramp)M.kick.push({t:"kick",s:f.s0-f.ramp,u:f.u,w:Math.min(5.5,f.w-1),len:f.ramp-.6,h:0,to:f.y0+.35,k:f.k==="hanok"?"cart":f.k==="hex"?"plank":"snow",lift:1});}
  });
  M.kick.forEach(function(k){k.e=k.s+k.len;if(k.to!=null)k.h=k.to-terr(M,k.e,k.u);});
  D.f.forEach(function(f){var t=f.t;
    if(t==="rail")M.rail.push(mkRail(M,f,M.rail.length));
    else if(t==="ob"){var o=OB[f.k];M.ob.push({k:f.k,s:f.s,u:f.u,r:o[0],h:o[1],y:terr(M,f.s,f.u),ry:f.ry==null?hs(f.s,f.u*10,5)*6.28:f.ry,sc:1,on:1});}
    else if(t==="flake"){var m=Math.max(2,Math.round((f.e-f.s)/7)),j;for(j=0;j<=m;j++){var q=j/m,ss=f.s+(f.e-f.s)*q,uu=f.u+((f.u2==null?f.u:f.u2)-f.u)*q;M.flake.push({s:ss,u:uu,y:terr(M,ss,uu)+1.1+(f.h?f.h*Math.sin(Math.PI*(.2+.65*q)):0)});}}
    else if(t==="sign")M.sign.push({s:f.s,u:f.u,n:f.n,r:f.r||0,y:terr(M,f.s,f.u)});
    else if(t==="gate")f.a.forEach(function(g,i){M.gate.push({s:g[0],u:g[1],w:3.2,i:i,y:terr(M,g[0],g[1])});});
    else if(t==="hoop")M.hoop.push({s:f.s,u:f.u,r:f.r,y:terr(M,f.s,f.u)+f.h});
    else if(t==="smash")M.smash.push({s:f.s,u:f.u,w:f.w,need:f.need,y:terr(M,f.s,f.u)});
    else if(t==="ball"||t==="geyser"||t==="drum")M.dyn.push(Object.assign({y:terr(M,f.s,f.u)},f));
    else if(t==="icicle")f.a.forEach(function(g,i){M.dyn.push({t:"icicle",s:g[0],u:g[1],y:terr(M,g[0],g[1]),per:4.2,ph:(i*1.7)%4.2});});
    else if(t==="arch")M.deco.push({k:f.k,s:f.s,u:f.u,ry:0,y:terr(M,f.s,f.u),sc:f.l/22});
  });
  D.deco.forEach(function(d){var o=OB[d[0]]||[1,3];M.ob.push({k:d[0],s:d[1],u:d[2],r:o[0],h:o[1],y:terr(M,d[1],d[2]),ry:d[3]||0,sc:1});});
  scatter(M);
  M.ob.sort(function(a,b){return a.s-b.s;});M.flake.sort(function(a,b){return a.s-b.s;});M.flake.forEach(function(f,i){f.i=i;});
  M.obI=bucket(M.ob,L);M.flI=bucket(M.flake,L);
  M.pts=null;return cache[id]=M;
}
function bucket(a,L){var b=[],i;for(i=0;i<=L/20+1;i++)b.push([]);a.forEach(function(o){b[Math.max(0,Math.floor(o.s/20))].push(o);});return b;}
function at(M,A,s){if(s<0)s=0;if(s>M.L-1)s=M.L-1;var i=s|0,f=s-i;return A[i]+(A[i+1]-A[i])*f;}
/* 끊긴 곳·점프대를 뺀 땅 */
function terr0(M,s,u){
  var y=at(M,M.Y,s),k=at(M,M.K,s),w=at(M,M.W,s),a=Math.abs(u),sd=M.D.seed,i,q,z,c;
  if(s<0)y-=s*.05;
  var uu=u>w+4?w+4:u<-w-4?-w-4:u,hh=-k*uu*24+uu*uu*.0014;
  hh+=noise(s/21,u/16,sd)*.42*sm(s/60)*(1-sm((s-M.len+40)/40))+noise(s/7,u/6,sd+1)*.07;
  if(a>w-1){var d=a-w+1,S=at(M,M.SD,s);
    if(S>=0)hh+=1.9*sm(d/7)+Math.max(0,d-7)*(.34+.22*noise(s/60,u<0?3:9,sd+2))*S+sm((d-6)/20)*(noise(s/17,u/13,sd+3)*2.2+noise(s/48,u/40,sd+4)*7*sm((d-14)/40));
    else{var side=u*(k||.0001)<0?1:0;   /* 낭떠러지: 바깥쪽만 떨어지고 안쪽은 산 */
      if(side)hh+=1.1*sm(d/3)*(1-sm((d-4)/3))-Math.max(0,d-5.5)*1.5*-S-noise(s/12,u/9,sd+3)*sm((d-8)/12)*3;
      else hh+=(1.9*sm(d/6)+Math.max(0,d-6)*.75+noise(s/15,u/12,sd+3)*sm((d-8)/16)*3)*-S;}
  }
  for(i=0;i<M.zone.length;i++){z=M.zone[i];if(s<z.s-14||s>z.e+14)continue;
    if(z.t==="pipe"||z.t==="tube"){q=sm((s-z.s+14)/14)*(1-sm((s-z.e)/14));var r=z.r,b=Math.min(a,r*1.25)/r,wal=z.t==="tube"?(b<1?1-Math.sqrt(1-b*b*.86):.63+(b-1)*2.6)*r*.62:(b>.45?Math.pow((b-.45)/.55,2):0)*z.h;
      if(b>1&&z.t==="pipe")wal=z.h;hh=hh*(1-q*(a<r*1.3?1:0))+(a<r*1.3?wal*q:z.t==="pipe"?Math.max(0,z.h*(1-(a-r*1.3)/9))*q:sm((a-r)/3)*7*q);}
    else if(z.t==="pool"&&u>z.u0-3&&u<z.u1+3){q=sm((s-z.s+2)/4)*(1-sm((s-z.e-2+4)/4))*sm((u-z.u0+3)/3)*(1-sm((u-z.u1)/3));if(q>0){var py=pooly(M,z)-y;hh=hh*(1-q)+(py-.55)*q;}}
  }
  for(i=0;i<M.chan.length;i++){c=M.chan[i];if(s<c.s-8||s>c.e+8)continue;
    var uc=key(c.pu,s),dy=key(c.ph,s),dd=Math.abs(u-uc)-c.w;q=(1-sm(dd/(c.cliff?2.2:6)))*sm((s-c.s+8)/8)*(1-sm((s-c.e)/8));
    if(q>0){var away=sm((Math.abs(uc)-w+4)/8);q*=c.cliff?1:away;hh=hh*(1-q)+(dy+noise(s/19,u/9,sd+8)*.25+(u-uc)*(u-uc)*.004)*q;}}
  for(i=0;i<M.mound.length;i++){c=M.mound[i];q=1-((s-c.s)*(s-c.s)/(c.rs*c.rs)+(u-c.u)*(u-c.u)/(c.ru*c.ru));if(q>0)hh+=c.h*q*q*(3-2*q);}
  for(i=0;i<M.corn.length;i++){c=M.corn[i];if(s>c.s-70&&s<c.s+90)hh+=s<c.s?c.h*.55*sm((s-c.s+70)/70):-c.h*.45*(1-sm((s-c.s-20)/70));}
  return y+hh;
}
/* 온천물 높이: 탕 둘레에서 가장 낮은 곳에 맞춘 수평면 두 단(길이 내려가므로 조금씩 낮아짐) */
function pooly(M,z){if(z.wy==null){z.wy=1;z.wy=at(M,M.Y,z.e)+.1;}return z.wy;}
function gapd(g,s,u){   /* 끊긴 곳 깊이 비율 0~1 */
  if(s<g.s||s>g.e)return 0;if(g.u0!=null){if(u<g.u0||u>g.u1)return 0;var e=Math.min((u-g.u0),(g.u1-u))/2.5;e=e>1?1:e;var q=Math.min(s-g.s,g.e-s)/1.6;return sm(e)*sm(q);}
  if(g.br&&Math.abs(u)<g.br)return 0;
  return sm(Math.min(s-g.s,g.e-s)/1.6);
}
function terr(M,s,u){
  var y=terr0(M,s,u),i,g,q;
  for(i=0;i<M.gap.length;i++){g=M.gap[i];if(s<g.s||s>g.e)continue;q=gapd(g,s,u);
    if(g.br&&Math.abs(u)<g.br){var t=(s-g.s)/(g.e-g.s);y=g.y0+(g.y1-g.y0)*t-Math.sin(Math.PI*t)*1.4;}   /* 출렁다리 */
    else if(q>0)y=y*(1-q)+Math.min(y,(g.k==="river"?g.wy-2.5:Math.min(g.y0,g.y1)-g.h+noise(s/9,u/9,5)*3))*q;}
  return y;
}
function kickd(k,s,u){if(s<k.s||s>k.e||Math.abs(u-k.u)>k.w/2)return 0;var t=(s-k.s)/k.len;return k.h*(k.lift?t:t*t*(.62+.38*t));}
function mkRail(M,f,id){
  var p=f.p,r={id:id,k:f.k,goal:f.goal||0,S:[],U:[],Y:[],Q:[0],lead:f.lead},s0=p[0][0],s1=p[p.length-1][0],n=Math.max(2,Math.round((s1-s0)/1.5)),i,pu=p.map(function(q){return [q[0],q[1]];}),ph=p.map(function(q){return [q[0],q[2]];}),wire=f.k==="wire"||f.k==="brope"||f.k==="rope",ya=wire?terr0(M,s0,p[0][1]):0,yb=wire?terr0(M,s1,p[p.length-1][1]):0;
  for(i=0;i<=n;i++){var t=i/n,s=s0+(s1-s0)*t,u=key(pu,s),b=f.k==="bone"||f.k==="bamboo"?terr0(M,s0,u)+(terr0(M,s1,u)-terr0(M,s0,u))*t:wire?ya+(yb-ya)*t:terr0(M,s,u);r.S.push(s);r.U.push(u);r.Y.push(b+key(ph,s));}
  for(i=1;i<=n;i++){var a=world(M,r.S[i-1],r.U[i-1],r.Y[i-1]),c=world(M,r.S[i],r.U[i],r.Y[i]);r.Q.push(r.Q[i-1]+Math.hypot(a.x-c.x,a.y-c.y,a.z-c.z));}
  r.len=r.Q[n];r.s0=s0;r.s1=s1;return r;
}
function world(M,s,u,y,o){o=o||{};var S=s<0?0:s>M.L-1?M.L-1:s,th=at(M,M.TH,S),e=s-S;o.x=at(M,M.X,S)+u*Math.cos(th)+e*Math.sin(th);o.z=at(M,M.Z,S)+u*Math.sin(th)-e*Math.cos(th);o.y=y;o.th=th;return o;}
function scatter(M){
  var D=M.D,R=rng(D.seed*971+7),s,side,sc=D.sc;
  function free(s,u,r){var w=at(M,M.W,s),i,c;if(Math.abs(u)<w+sc.near)return false;
    for(i=0;i<M.chan.length;i++){c=M.chan[i];if(s>c.s-10&&s<c.e+10&&Math.abs(u-key(c.pu,s))<c.w+3+r*.6)return false;}
    for(i=0;i<M.gap.length;i++){c=M.gap[i];if(s>c.s-5&&s<c.e+5&&(c.u0==null||(u>c.u0-3&&u<c.u1+3)))return false;}
    for(i=0;i<M.zone.length;i++){c=M.zone[i];if((c.t==="pipe"||c.t==="tube")&&s>c.s-16&&s<c.e+16&&Math.abs(u)<c.r*1.3+9)return false;}
    for(i=0;i<M.ob.length;i++){c=M.ob[i];if(Math.abs(c.s-s)+Math.abs(c.u-u)<c.r+r+2.5)return false;}
    for(i=0;i<M.sign.length;i++){c=M.sign[i];if(Math.abs(c.s-s)<8&&Math.abs(c.u-u)<4)return false;}
    return true;}
  for(s=8;s<M.L-6;s+=5)for(side=-1;side<2;side+=2){var w=at(M,M.W,s),n=sc.n*5*78,k;n=Math.floor(n)+(R()<n%1?1:0);
    for(k=0;k<n;k++){var q=R(),u=side*(w+sc.near+q*q*78),ss=s+R()*5,kd=sc.k[Math.floor(R()*sc.k.length)],o=OB[kd],z=.75+R()*.55;if(Math.abs(u)>96||Math.abs(at(M,M.K,s)*u)>.8)continue;
      if(!free(ss,u,o[0]*z))continue;if(o[0]>4&&Math.abs(u)<w+12)continue;var y=terr(M,ss,u);if(Math.abs(terr(M,ss,u+1.5)-terr(M,ss,u-1.5))>4.2)continue;
      M.ob.push({k:kd,s:ss,u:u,r:o[0]*z,h:o[1]*z,y:y,ry:/hanok/.test(kd)?-side*1.57+(R()-.5)*.6:R()*6.28,sc:z,far:Math.abs(u)>w+26});}}
}
window.BDMAP={LIST:["pine","glacier","town","storm","onsen"],D:C,OB:OB,build:build,terr:terr,terr0:terr0,at:at,key:key,sm:sm,noise:noise,rng:rng,hs:hs,world:world,kickd:kickd,gapd:gapd,pooly:pooly};
if(typeof module!=="undefined")module.exports=window.BDMAP;
})();
